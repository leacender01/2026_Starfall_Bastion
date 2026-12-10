"""Ephemeral opaque-box KubeJS server & client probe script generator (used ONLY in _tmp_server & temporary Prism runs)."""

from __future__ import annotations

import json
import re
import time
from typing import Any, Optional

from pathlib import Path

from safety import is_file, read_json_utf8, read_text_utf8
from server_manager import IsolatedServerManager

PROBE_SRV_FILENAME = "_e2e_probe_srv.js"
PROBE_CLI_FILENAME = "_e2e_probe_cli.js"
PROBES_DIR = Path(__file__).resolve().parent / "probes"


def build_server_probe_js() -> str:
    """Return ephemeral server_scripts/_e2e_probe_srv.js (source: tests_e2e/probes/server_probe.js)."""
    return read_text_utf8(PROBES_DIR / "server_probe.js")


def build_client_probe_js(
    *,
    capture_visual_qa: bool = False,
    shot_ids: list[str] | set[str] | None = None,
) -> str:
    """Return ephemeral client_scripts/_e2e_probe_cli.js (source: tests_e2e/probes/client_probe.js)."""
    cap_flag = "true" if capture_visual_qa else "false"
    body = read_text_utf8(PROBES_DIR / "client_probe.js")
    if shot_ids:
        wanted = sorted({str(s).strip() for s in shot_ids if str(s).strip()})
        body += (
            "\n// Targeted --shots filter\n"
            f"var _E2E_SHOT_FILTER = {json.dumps(wanted)};\n"
            "_E2E_SHOTS = _E2E_SHOTS.filter(s => _E2E_SHOT_FILTER.indexOf(s.id) !== -1);\n"
        )
    return (
        "// Ephemeral E2E client probe (auto-restored in finally)\n"
        f"let _e2e_captureEnabled = {cap_flag};\n"
        + body
    )


def parse_probe_json(raw_text: str) -> dict[str, Any]:
    """Extract JSON payload from [E2E_JSON]{...} or [E2E_PROBE_RES] {...} output."""
    for marker in ("[E2E_JSON]", "[E2E_PROBE_RES]"):
        idx = raw_text.rfind(marker)
        if idx >= 0:
            candidate = raw_text[idx + len(marker) :].strip()
            line = candidate.splitlines()[0].strip()
            return dict(json.loads(line))
    raise ValueError(f"Probe JSON marker not found in output: {raw_text!r}")


def run_probe(server: IsolatedServerManager, subcmd: str, *, log_wait_sec: float = 4.0) -> dict[str, Any]:
    """Run `/e2e_probe <subcmd>` via RCON and parse the JSON response reliably."""
    t0 = time.monotonic()
    cursor = server.log_cursor()
    resp = server.rcon_command(f"e2e_probe {subcmd}")
    rcon_dt = float(getattr(server, "_e2e_last_rcon_dt", 0.0) or 0.0)
    if "[E2E_JSON]" in resp:
        return parse_probe_json(resp)
    # Fallback to server stdout [E2E_PROBE_RES]
    matched: Optional[str] = server.wait_for_log(r"\[E2E_PROBE_RES\]", timeout=log_wait_sec, since_cursor=cursor)
    if matched is not None:
        extra_dt = max(0.0, (time.monotonic() - t0) - rcon_dt)
        if subcmd.strip() != "state" and extra_dt >= 1.5 and hasattr(server, "record_overload_work"):
            server.record_overload_work(extra_dt)
        return parse_probe_json(matched)
    raise RuntimeError(f"e2e_probe '{subcmd}' returned no JSON marker (rcon={resp!r})")


def _load_domain_checks_map() -> dict[str, list[str]]:
    src = read_text_utf8(PROBES_DIR / "server_probe.js")
    m = re.search(
        r"// ==== E2E_DOMAIN_CHECKS (?:BEGIN|START)[^\n]*\s*(?:var|const|let)\s+_E2E_DOMAIN_CHECKS\s*=\s*(\{.*?\});\s*// ==== E2E_DOMAIN_CHECKS END ====",
        src,
        flags=re.DOTALL,
    )
    if not m:
        return {}
    parsed = json.loads(m.group(1))
    return {str(k): [str(x) for x in v] for k, v in parsed.items() if isinstance(v, list)}


def cancel_chunky_pregen(server: Any) -> None:
    """Cancel any active Chunky background pregen so heavy probes/upgrades aren't starved."""
    for cmd in ("chunky cancel", "chunky confirm"):
        try:
            server.rcon_command(cmd)
        except Exception:
            pass


def wait_overload_breather(
    server: Any,
    *,
    min_ticks: int = 610,
    timeout_sec: float = 120.0,
    force: bool = False,
    debt_threshold_sec: float = 20.0,
) -> None:
    """Drain any catch-up tick burst and advance >=610 steady-pace ticks (>=29.5s) when Watchdog overload debt reaches threshold."""
    debt = float(getattr(server, "_e2e_overload_debt_sec", 0.0) or 0.0)
    last_heavy_t = float(getattr(server, "_e2e_last_heavy_t", 0.0) or 0.0)
    if not force:
        if debt <= 0.0:
            _wait_step_ticks(server, min_ticks=4, timeout_sec=6.0)
            return
        # If >=45s of wall-clock has elapsed since the last heavy tick, verify ticks advance cleanly and clear debt
        if last_heavy_t > 0.0 and (time.monotonic() - last_heavy_t) >= 45.0:
            _wait_step_ticks(server, min_ticks=8, timeout_sec=8.0)
            if hasattr(server, "reset_overload_debt"):
                server.reset_overload_debt()
            return
        if debt < debt_threshold_sec:
            _wait_step_ticks(server, min_ticks=4, timeout_sec=6.0)
            return

    min_steady_sec = max(2.0, (min_ticks * 0.05) - 1.0)
    deadline = time.monotonic() + max(timeout_sec, min_steady_sec + 50.0)
    try:
        prev_t = time.monotonic()
        prev_tick = int(run_probe(server, "state", log_wait_sec=15.0).get("tickCount") or 0)
    except Exception:
        time.sleep(2.0)
        if hasattr(server, "reset_overload_debt"):
            server.reset_overload_debt()
        return

    steady_start_t = prev_t
    steady_start_tick = prev_tick
    while time.monotonic() < deadline:
        time.sleep(1.0)
        try:
            now_t = time.monotonic()
            cur_tick = int(run_probe(server, "state", log_wait_sec=15.0).get("tickCount") or 0)
        except Exception:
            continue
        dt = max(0.05, now_t - prev_t)
        d_ticks = cur_tick - prev_tick
        prev_t = now_t
        prev_tick = cur_tick
        # If server is burning off catch-up backlog (>22 excess ticks above 20 TPS), reset steady anchor
        if d_ticks > (dt * 20.0 + 22.0):
            steady_start_t = now_t
            steady_start_tick = cur_tick
            continue
        if (cur_tick - steady_start_tick) >= min_ticks and (now_t - steady_start_t) >= min_steady_sec:
            break
    if hasattr(server, "reset_overload_debt"):
        server.reset_overload_debt()


def _wait_step_ticks(server: Any, min_ticks: int = 4, timeout_sec: float = 8.0) -> None:
    try:
        t0 = int(run_probe(server, "state", log_wait_sec=6.0).get("tickCount") or 0)
        deadline = time.monotonic() + timeout_sec
        while time.monotonic() < deadline:
            time.sleep(0.2)
            cur = int(run_probe(server, "state", log_wait_sec=6.0).get("tickCount") or 0)
            if cur >= t0 + min_ticks:
                break
    except Exception:
        time.sleep(0.5)


def run_wf5_phase0_stepped(
    server: Any,
    player_name: str,
    *,
    log_wait_sec: float = 90.0,
) -> dict[str, Any]:
    """Run wf5_phase0_rerolls_relocate_verify in single-plan_ms steps with 610-tick overload breathers."""
    wait_overload_breather(server, min_ticks=610, timeout_sec=90.0)
    last_res: dict[str, Any] = {"ok": False, "err": "not_started"}
    completed_clean = False
    steps = ("step_1", "step_2a", "step_2b", "step_3a", "step_3b", "step_4a", "step_4b", "step_5", "step_6")
    heavy_steps = {"step_2a", "step_2b", "step_3a", "step_3b", "step_4a", "step_4b", "step_5"}
    try:
        for step in steps:
            if step in heavy_steps:
                _wait_step_ticks(server, min_ticks=4, timeout_sec=8.0)
            last_res = run_probe(
                server,
                f"wf5_phase0_rerolls_relocate_verify {player_name} {step}",
                log_wait_sec=max(90.0, log_wait_sec),
            )
            if step == "step_6":
                completed_clean = True
            elif not isinstance(last_res, dict) or (last_res.get("step") is None and not last_res.get("ok")):
                break
            elif step in heavy_steps:
                wait_overload_breather(server, min_ticks=610, timeout_sec=90.0)
    finally:
        if not completed_clean:
            try:
                run_probe(server, f"wf5_phase0_rerolls_relocate_verify {player_name} abort", log_wait_sec=20.0)
            except Exception:
                pass
    wait_overload_breather(server, min_ticks=610, timeout_sec=90.0)
    return last_res


def run_v2_road_continuity_stepped(
    server: Any,
    player_name: str,
    *,
    log_wait_sec: float = 45.0,
) -> dict[str, Any]:
    """Run v2_road_continuity_verify in <=10-pass steps so single ticks never stall near 30s KeepAlive timeout."""
    for _ in range(14):
        step_res = run_probe(
            server,
            f"v2_road_continuity_verify {player_name} step",
            log_wait_sec=log_wait_sec,
        )
        _wait_step_ticks(server, min_ticks=4, timeout_sec=10.0)
        if isinstance(step_res, dict) and bool(step_res.get("done")):
            break
    return run_probe(
        server,
        f"v2_road_continuity_verify {player_name} verify",
        log_wait_sec=log_wait_sec,
    )


def run_wf5_boot_pregen_stepped(
    server: Any,
    player_name: str,
    *,
    log_wait_sec: float = 45.0,
) -> dict[str, Any]:
    """Run wf5_boot_pregen_sliced_verify across multi-tick slice batches so ticks stay bounded."""
    run_probe(server, f"wf5_boot_pregen_sliced_verify {player_name} start", log_wait_sec=log_wait_sec)
    for _ in range(36):
        step_res = run_probe(
            server,
            f"wf5_boot_pregen_sliced_verify {player_name} step",
            log_wait_sec=log_wait_sec,
        )
        _wait_step_ticks(server, min_ticks=2, timeout_sec=10.0)
        if isinstance(step_res, dict) and bool(step_res.get("done")):
            break
    return run_probe(
        server,
        f"wf5_boot_pregen_sliced_verify {player_name} verify",
        log_wait_sec=log_wait_sec,
    )


def run_domain_probe(
    server: Any,
    domain_name: str,
    player_name: str,
    *,
    log_wait_sec: float = 120.0,
) -> dict[str, Any]:
    """Run a domain verify probe; split heavy domains across ticks with 610-tick breathers to avoid 120s Watchdog starvation."""
    clean_domain = domain_name.strip().split()[0]
    if clean_domain in ("verify_base_defense", "verify_industry_logistics", "verify_warfront_expedition"):
        cancel_chunky_pregen(server)
    if clean_domain == "verify_warfront_expedition":
        domain_map = _load_domain_checks_map()
        subprobes = domain_map.get(clean_domain) or []
        if subprobes:
            checks: dict[str, Any] = {}
            failed: list[str] = []
            for sub in subprobes:
                if sub in ("r5_outpost_topology_roads_verify", "wf5_3d_roads_clearance_verify"):
                    cancel_chunky_pregen(server)
                    wait_overload_breather(server, min_ticks=610, timeout_sec=90.0)
                if sub == "wf5_phase0_rerolls_relocate_verify":
                    res = run_wf5_phase0_stepped(server, player_name, log_wait_sec=max(60.0, log_wait_sec))
                elif sub == "v2_road_continuity_verify":
                    res = run_v2_road_continuity_stepped(server, player_name, log_wait_sec=max(45.0, log_wait_sec))
                elif sub == "wf5_boot_pregen_sliced_verify":
                    res = run_wf5_boot_pregen_stepped(server, player_name, log_wait_sec=max(45.0, log_wait_sec))
                elif sub == "wf5_3d_roads_clearance_verify":
                    run_probe(server, f"{sub} {player_name} prep", log_wait_sec=log_wait_sec)
                    _wait_step_ticks(server, min_ticks=2, timeout_sec=10.0)
                    res = run_probe(server, f"{sub} {player_name}", log_wait_sec=log_wait_sec)
                else:
                    if sub == "v2_outpost_clean_upgrade_verify":
                        cancel_chunky_pregen(server)
                    res = run_probe(server, f"{sub} {player_name}", log_wait_sec=log_wait_sec)
                ok = bool(res.get("ok")) if isinstance(res, dict) else False
                if ok:
                    checks[sub] = True
                else:
                    checks[sub] = res
                    failed.append(sub)
                if sub in ("r5_outpost_topology_roads_verify", "v2_outpost_clean_upgrade_verify"):
                    wait_overload_breather(server, min_ticks=610, timeout_sec=90.0)
                else:
                    time.sleep(0.15)
            return {
                "ok": len(failed) == 0,
                "domain": clean_domain,
                "total": len(subprobes),
                "failed": failed,
                "checks": checks,
            }
    if clean_domain == "verify_industry_logistics":
        domain_map = _load_domain_checks_map()
        subprobes = domain_map.get(clean_domain) or []
        if subprobes:
            wait_overload_breather(server, min_ticks=610, timeout_sec=90.0)
            checks = {}
            failed = []
            for sub in subprobes:
                cancel_chunky_pregen(server)
                res = run_probe(server, f"{sub} {player_name}", log_wait_sec=log_wait_sec)
                ok = bool(res.get("ok")) if isinstance(res, dict) else False
                if ok:
                    checks[sub] = True
                else:
                    checks[sub] = res
                    failed.append(sub)
                if sub == "r5_outpost_depots_verify":
                    wait_overload_breather(server, min_ticks=610, timeout_sec=90.0)
                else:
                    _wait_step_ticks(server, min_ticks=4, timeout_sec=8.0)
            return {
                "ok": len(failed) == 0,
                "domain": clean_domain,
                "total": len(subprobes),
                "failed": failed,
                "checks": checks,
            }
    cmd = f"{domain_name} {player_name}" if " " not in domain_name.strip() else domain_name.strip()
    return run_probe(server, cmd, log_wait_sec=log_wait_sec)


def run_probe_batch(
    server: IsolatedServerManager,
    subcmds: list[str],
    *,
    log_wait_sec: float = 30.0,
) -> list[dict[str, Any]]:
    """Execute multiple probe subcommands in a single RCON round-trip via `e2e_probe batch`."""
    cleaned = [c.strip() for c in subcmds if c and c.strip()]
    if not cleaned:
        return []
    joined = "|".join(cleaned)
    # RCON max packet payload is ~1446 bytes; chunk into safe <=1100-char batches automatically
    results: list[dict[str, Any]] = []
    if len(joined.encode("utf-8")) <= 1100 and all("|" not in c for c in cleaned):
        res = run_probe(server, f"batch {joined}", log_wait_sec=log_wait_sec)
        items = res.get("results")
        if isinstance(items, list) and len(items) == len(cleaned):
            return [dict(x) if isinstance(x, dict) else {"ok": False, "raw": x} for x in items]
        raise RuntimeError(f"e2e_probe batch count mismatch: expected {len(cleaned)}, got {res}")

    cur_chunk: list[str] = []
    cur_bytes = 0
    for cmd in cleaned:
        if "|" in cmd:
            if cur_chunk:
                results.extend(run_probe_batch(server, cur_chunk, log_wait_sec=log_wait_sec))
                cur_chunk = []
                cur_bytes = 0
            results.append(run_probe(server, cmd, log_wait_sec=log_wait_sec))
            continue
        b_len = len(cmd.encode("utf-8")) + 1
        if cur_chunk and (cur_bytes + b_len > 1100):
            results.extend(run_probe_batch(server, cur_chunk, log_wait_sec=log_wait_sec))
            cur_chunk = []
            cur_bytes = 0
        cur_chunk.append(cmd)
        cur_bytes += b_len
    if cur_chunk:
        results.extend(run_probe_batch(server, cur_chunk, log_wait_sec=log_wait_sec))
    return results


def read_playerrevive_config(server: IsolatedServerManager) -> dict[str, Any]:
    """Read config/playerrevive.json from isolated _tmp_server safely."""
    pr_path = server.tmp_dir / "config" / "playerrevive.json"
    cfg = read_json_utf8(pr_path) if is_file(pr_path) else {}
    bleeding = cfg.get("bleeding", {}) if isinstance(cfg, dict) else {}
    revive = cfg.get("revive", {}) if isinstance(cfg, dict) else {}
    self_rev = revive.get("selfRevive", {}) if isinstance(revive, dict) else {}
    return {
        "selfReviveEnabled": bool(isinstance(self_rev, dict) and self_rev.get("enabled")),
        "bleedTime": int(bleeding.get("bleedTime", 0)) if isinstance(bleeding, dict) else 0,
    }


def check_rules_file_exists(server: IsolatedServerManager) -> bool:
    """Check whether config/starfall_rules.json or defaultconfigs/starfall_rules.json exists in _tmp_server."""
    return is_file(server.tmp_dir / "config" / "starfall_rules.json") or is_file(server.tmp_dir / "defaultconfigs" / "starfall_rules.json")


def get_local_build_version(server: IsolatedServerManager) -> str:
    """Read local starfall_build_meta.json version from isolated _tmp_server."""
    meta_p = server.tmp_dir / "config" / "starfall_build_meta.json"
    if not is_file(meta_p):
        return "0.22.0"
    data = read_json_utf8(meta_p)
    return str(data.get("version", "0.22.0")) if isinstance(data, dict) else "0.22.0"


def wait_until_update_idle(server: IsolatedServerManager, timeout_sec: float = 12.0) -> None:
    """Wait until StarfallUpdateBridge.isChecking() and _sb_updateState.checking are false without consuming RESULT."""
    deadline = time.monotonic() + timeout_sec
    while time.monotonic() < deadline:
        st = run_probe(server, "update_state")
        if (not bool(st.get("checking"))) and (not bool(st.get("scriptChecking"))):
            return
        time.sleep(0.4)
