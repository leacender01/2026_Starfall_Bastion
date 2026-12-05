"""Shared test runner helpers and result classification for Tiers 1-4."""

from __future__ import annotations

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


def set_case_filter(include_ids: set[str] | None = None, exclude_ids: set[str] | None = None) -> None:
    """Restrict execute_test_case() for targeted Phase 2 / Phase 3 re-runs."""
    global _ACTIVE_INCLUDE_CASES, _ACTIVE_EXCLUDE_CASES
    _ACTIVE_INCLUDE_CASES = {str(x).strip().upper() for x in include_ids if str(x).strip()} if include_ids else None
    _ACTIVE_EXCLUDE_CASES = {str(x).strip().upper() for x in exclude_ids if str(x).strip()} if exclude_ids else None


def is_case_selected(test_id: str) -> bool:
    tid = str(test_id).strip().upper()
    if _ACTIVE_INCLUDE_CASES is not None and tid not in _ACTIVE_INCLUDE_CASES:
        return False
    if _ACTIVE_EXCLUDE_CASES is not None and tid in _ACTIVE_EXCLUDE_CASES:
        return False
    return True


def get_cached_ci_check_result(force_refresh: bool = False) -> tuple[bool, str]:
    """Run tools/ci_check.py once per process and cache result across T1-I1 and T3-P12."""
    global _CI_CHECK_CACHE
    if _CI_CHECK_CACHE is not None and not force_refresh:
        return _CI_CHECK_CACHE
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
    return res


def reset_shared_server_state(
    server: Any,
    player_name: str,
    mock_update_url: str | None = None,
    mock_update_srv: Any = None,
) -> None:
    """Cleanly isolate shared server state between merged T1 -> T2 -> T3 -> S2 suites."""
    from probe_bridge import run_probe, wait_until_update_idle

    wait_until_update_idle(server, timeout_sec=12.0)
    if mock_update_srv is not None:
        try:
            mock_update_srv.configure(version="0.22.0", status_code=200)
            mock_update_srv.requests.clear()
        except Exception:
            pass
    if mock_update_url:
        try:
            run_probe(server, f"set_update_meta_url {mock_update_url} reset")
        except Exception:
            pass
    try:
        server.rcon_command("bastion campaign reset")
    except Exception:
        pass
    wait_server_ticks(server, 6)
    try:
        run_probe(server, "set_test_topo_seed 20260101")
    except Exception:
        pass
    try:
        server.rcon_command(f"effect clear {player_name}")
        server.rcon_command(f"effect give {player_name} minecraft:resistance 1200 4 true")
    except Exception:
        pass
    try:
        run_probe(server, f"reset_player_cds {player_name}")
    except Exception:
        pass
    try:
        p_chk = run_probe(server, f"player {player_name}")
        for _ in range(16):
            if p_chk.get("alive", False) is True and not p_chk.get("dead", False):
                break
            time.sleep(0.5)
            p_chk = run_probe(server, f"player {player_name}")
    except Exception:
        pass
    run_probe(server, f"clear_inv {player_name}")
    run_probe(server, f"give_starter {player_name}")
    run_probe(server, f"set_gamemode {player_name} survival")
    run_probe(server, "set_daytime 4000")
    run_probe(server, "set_test_players 0")
    run_probe(server, f"tp_rel {player_name} 0 1 0 180 0")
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
    if not is_case_selected(test_id):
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
