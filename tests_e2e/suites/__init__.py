"""Shared test runner helpers and result classification for Tiers 1-4."""

from __future__ import annotations

import os
import re
import subprocess
import sys
import time
import traceback
from typing import Any, Callable

from config import KNOWN_BASELINE_V0220, PACK_DIR, TOOLS_DIR

_CI_CHECK_CACHE: tuple[bool, str] | None = None
_ACTIVE_INCLUDE_CASES: set[str] | None = None
_ACTIVE_EXCLUDE_CASES: set[str] | None = None
_ACTIVE_EXCLUDE_TIERS: set[str] | None = None


def set_case_filter(include_ids: set[str] | None = None, exclude_ids: set[str] | None = None) -> None:
    """Restrict execute_test_case() for targeted Phase 2 / Phase 3 re-runs."""
    global _ACTIVE_INCLUDE_CASES, _ACTIVE_EXCLUDE_CASES
    _ACTIVE_INCLUDE_CASES = {str(x).strip().upper() for x in include_ids if str(x).strip()} if include_ids else None
    _ACTIVE_EXCLUDE_CASES = {str(x).strip().upper() for x in exclude_ids if str(x).strip()} if exclude_ids else None


def set_tier_filter(exclude_tiers: set[str] | None = None) -> None:
    """Exclude entire test tiers (e.g. T1,V1 for multi-shard parallel runs)."""
    global _ACTIVE_EXCLUDE_TIERS
    _ACTIVE_EXCLUDE_TIERS = {str(x).strip().upper() for x in exclude_tiers if str(x).strip()} if exclude_tiers else None


def is_tier_selected(tier: str) -> bool:
    t = str(tier).strip().upper()
    if _ACTIVE_EXCLUDE_TIERS is not None and t in _ACTIVE_EXCLUDE_TIERS:
        return False
    return True


def is_case_selected(test_id: str, tier: str | None = None) -> bool:
    if tier is not None and not is_tier_selected(tier):
        return False
    tid = str(test_id).strip().upper()
    if _ACTIVE_INCLUDE_CASES is not None and tid not in _ACTIVE_INCLUDE_CASES:
        return False
    if _ACTIVE_EXCLUDE_CASES is not None and tid in _ACTIVE_EXCLUDE_CASES:
        return False
    return True


def get_cached_ci_check_result(force_refresh: bool = False) -> tuple[bool, str]:
    """Run tools/ci_check.py once per process (or reuse STARFALL_PREVERIFIED_CI_HASH) across T1-I1 and T3-P12."""
    global _CI_CHECK_CACHE
    if _CI_CHECK_CACHE is not None and not force_refresh:
        return _CI_CHECK_CACHE

    pre_hash = os.environ.get("STARFALL_PREVERIFIED_CI_HASH", "").strip()
    if pre_hash and not force_refresh:
        if str(TOOLS_DIR) not in sys.path:
            sys.path.insert(0, str(TOOLS_DIR))
        try:
            from utils import compute_source_tree_sha256  # type: ignore[import-not-found]
            if compute_source_tree_sha256(PACK_DIR) == pre_hash:
                res = (True, f"preverified_ci_hash={pre_hash[:12]}")
                _CI_CHECK_CACHE = res
                return res
        except Exception:
            pass

    ci_script = TOOLS_DIR / "ci_check.py"
    if not ci_script.is_file():
        res = (False, f"Missing ci_check.py at {ci_script}")
        _CI_CHECK_CACHE = res
        return res
    proc = subprocess.run(
        [sys.executable, str(ci_script)],
        cwd=str(PACK_DIR),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=120,
    )
    ok = proc.returncode == 0 and "[OK] ci_check passed" in proc.stdout
    res = (ok, (proc.stdout + "\n" + proc.stderr).strip()[-300:])
    _CI_CHECK_CACHE = res
    if ok:
        if str(TOOLS_DIR) not in sys.path:
            sys.path.insert(0, str(TOOLS_DIR))
        try:
            from utils import compute_source_tree_sha256  # type: ignore[import-not-found]
            os.environ["STARFALL_PREVERIFIED_CI_HASH"] = compute_source_tree_sha256(PACK_DIR)
        except Exception:
            pass
    return res


def kick_and_wait_auto_reconnect(
    server: Any,
    client: Any,
    player_name: str,
) -> tuple[dict[str, Any], bool]:
    """Disconnect a connected Prism client via RCON kick, capture sb_empty_paused, and await DisconnectedScreen auto-rejoin."""
    from probe_bridge import run_probe

    run_probe(server, "set_test_players 0")
    cursor_kick = server.log_cursor()
    server.rcon_command(f"kick {player_name} E2E_RECONNECT_TEST")
    server.wait_for_log(
        rf"{player_name}.*(?:left the game|lost connection)",
        timeout=12.0,
        since_cursor=cursor_kick,
    )
    # Capture rejoin cursor BEFORE polling state so fast auto-reconnect can never be missed
    cursor_rejoin = server.log_cursor()
    st_empty = run_probe(server, "state")
    for _ in range(20):
        if bool(st_empty.get("sb_empty_paused")):
            break
        time.sleep(0.15)
        st_empty = run_probe(server, "state")

    rejoined = client.wait_for_server_join(server, since_cursor=cursor_rejoin, timeout_sec=35.0)
    if not rejoined:
        # Resilient fallback to cold relaunch if DisconnectedScreen auto-connect was interrupted
        client.stop_client(wait_seconds=2.5)
        cursor_rejoin = server.log_cursor()
        client.launch()
        rejoined = client.wait_for_server_join(server, since_cursor=cursor_rejoin, timeout_sec=150.0)
    return st_empty, bool(rejoined)


def reset_shared_server_state(
    server: Any,
    player_name: str,
    mock_update_url: str | None = None,
    mock_update_srv: Any = None,
    *,
    skip_citadel: bool = True,
) -> None:
    """Cleanly isolate shared server state between merged T1 -> T2 -> T3 -> S2 suites."""
    from probe_bridge import cancel_chunky_pregen, run_probe, run_probe_batch, wait_until_update_idle

    wait_until_update_idle(server, timeout_sec=12.0)
    if mock_update_srv is not None:
        try:
            mock_update_srv.configure(version="0.22.0", status_code=200, clear_raw_body=True)
            mock_update_srv.requests.clear()
        except Exception:
            pass
    if mock_update_url:
        try:
            run_probe(server, f"set_update_meta_url {mock_update_url} reset")
        except Exception:
            pass
    try:
        reset_cmd = "bastion campaign reset skip_citadel" if skip_citadel else "bastion campaign reset"
        server.rcon_command(reset_cmd)
    except Exception:
        pass
    wait_server_ticks(server, 6)
    cancel_chunky_pregen(server)
    try:
        server.rcon_command(f"effect clear {player_name}")
        server.rcon_command(f"effect give {player_name} minecraft:resistance 1200 4 true")
    except Exception:
        pass
    test_players_val = 0
    try:
        st_cur = run_probe(server, "state")
        if int(st_cur.get("playerCount", 0)) == 0:
            test_players_val = 1
        p_chk = run_probe(server, f"player {player_name}")
        for _ in range(16):
            if p_chk.get("alive", False) is True and not p_chk.get("dead", False):
                break
            time.sleep(0.5)
            p_chk = run_probe(server, f"player {player_name}")
    except Exception:
        pass
    run_probe_batch(
        server,
        [
            "set_test_topo_seed 20260101",
            f"reset_player_cds {player_name}",
            f"clear_inv {player_name}",
            f"give_starter {player_name}",
            f"set_gamemode {player_name} survival",
            "set_daytime 4000",
            f"set_test_players {test_players_val}",
            f"tp_rel {player_name} 0 1 0 180 0",
        ],
    )
    wait_ticks(4)


def classify_result(
    test_id: str,
    *,
    feature_ids: list[str],
    tier: str,
    area: str,
    description: str,
    passed: bool,
    detail: str = "",
    error: str = "",
    harness_error: bool = False,
) -> dict[str, Any]:
    """Classify test outcome into PASS, FAIL_BASELINE_V0220, FAIL_HARNESS, or FAIL_REGRESSION."""
    baseline = KNOWN_BASELINE_V0220.get(test_id)
    matched_baseline = False
    if passed:
        status = "PASS"
    elif harness_error:
        status = "FAIL_HARNESS"
    elif baseline is not None:
        patterns = baseline.get("expected_patterns") or []
        if patterns:
            haystack = f"{detail}\n{error}"
            matched_baseline = any(re.search(str(pat), haystack, re.IGNORECASE) for pat in patterns)
        else:
            matched_baseline = True
        status = "FAIL_BASELINE_V0220" if matched_baseline else "FAIL_REGRESSION"
    else:
        status = "FAIL_REGRESSION"

    record: dict[str, Any] = {
        "test_id": test_id,
        "tier": tier,
        "area": area,
        "feature_ids": feature_ids,
        "description": description,
        "status": status,
        "passed": bool(passed),
        "detail": detail,
        "error": error,
    }
    if matched_baseline and baseline is not None and not passed:
        record["baseline_owner"] = baseline["owner"]
        record["baseline_reason"] = baseline["reason"]
    return record


def execute_test_case(
    test_id: str,
    *,
    feature_ids: list[str],
    tier: str,
    area: str,
    description: str,
    fn: Callable[[], tuple[bool, str]],
) -> dict[str, Any]:
    """Run a single test callable and catch unexpected harness exceptions cleanly."""
    if not is_case_selected(test_id, tier=tier):
        return {
            "test_id": test_id,
            "tier": tier,
            "area": area,
            "feature_ids": feature_ids,
            "description": description,
            "status": "SKIPPED_FILTER",
            "passed": True,
            "detail": "Skipped by --cases/--only-failed/--remaining filter",
            "error": "",
            "duration_sec": 0.0,
        }
    t0 = time.monotonic()
    try:
        passed, detail = fn()
        rec = classify_result(
            test_id,
            feature_ids=feature_ids,
            tier=tier,
            area=area,
            description=description,
            passed=passed,
            detail=detail,
        )
    except AssertionError as exc:
        rec = classify_result(
            test_id,
            feature_ids=feature_ids,
            tier=tier,
            area=area,
            description=description,
            passed=False,
            detail=str(exc),
            error=str(exc),
            harness_error=False,
        )
    except Exception as exc:
        rec = classify_result(
            test_id,
            feature_ids=feature_ids,
            tier=tier,
            area=area,
            description=description,
            passed=False,
            detail=f"Unhandled harness exception: {exc}",
            error=traceback.format_exc(limit=4),
            harness_error=True,
        )
    rec["duration_sec"] = round(time.monotonic() - t0, 3)
    return rec


def wait_ticks(ticks: int = 10) -> None:
    """Sleep approximately `ticks / 20` seconds (+ margin) for server tick processing."""
    time.sleep(max(0.15, (ticks / 20.0) + 0.15))


def wait_server_ticks(server: Any, ticks: int = 25, timeout_sec: float = 15.0, allow_sprint: bool = True) -> int:
    """Poll server tickCount via probe until `ticks` server ticks have elapsed (uses /tick sprint when safe)."""
    from probe_bridge import run_probe

    if not server.is_running():
        raise RuntimeError("Server exited unexpectedly during wait_server_ticks")
    st0 = run_probe(server, "state")
    t0 = int(st0["tickCount"])
    target = t0 + max(1, ticks)
    sprinted = False
    if allow_sprint and ticks >= 8 and int(st0.get("playerCount", 0)) == 0:
        try:
            server.rcon_command(f"tick sprint {ticks}")
            sprinted = True
        except Exception:
            sprinted = False
    deadline = time.monotonic() + timeout_sec
    cur = t0
    while time.monotonic() < deadline:
        if not server.is_running():
            raise RuntimeError("Server exited unexpectedly during wait_server_ticks")
        cur = int(run_probe(server, "state")["tickCount"])
        if cur >= target:
            return cur
        time.sleep(0.1 if sprinted else 0.25)
    return cur
