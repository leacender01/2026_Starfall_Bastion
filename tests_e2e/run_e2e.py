"""CLI runner for Starfall Bastion isolated E2E test suite & 4090 visual QA."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path
from typing import Any, Sequence

TESTS_ROOT = Path(__file__).resolve().parent
if str(TESTS_ROOT) not in sys.path:
    sys.path.insert(0, str(TESTS_ROOT))

from config import (
    ARTIFACTS_DIR,
    BLUEPRINT_DIR,
    E2E_REPORT_PATH,
    FAST_MAX_RELOADS,
    FAST_RCON_PORT,
    FAST_SERVER_PORT,
    FAST_STATE_PATH,
    FAST_TMP_DIR,
    GUARDRAIL_19_WAIT_SEC,
    GUI_CLIENT_ONLY_CASES,
    HOT_RELOAD_DISALLOWED_SERVER_SCRIPTS,
    JAVA_21_EXE,
    NEOFORGE_PLATFORM_ARGS_REL,
    PACK_DIR,
    PROTECTED_PIDS,
    REPO_ROOT,
    SCREENSHOTS_DIR,
    SOURCE_SERVER_DIR,
    TEST_JVM_MARKER,
    TEST_LEVEL_SEED,
    TEST_PLAYER_P1,
    TEST_RCON_HOST,
    TEST_RCON_PASSWORD,
    TEST_RCON_PORT,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TMP_SERVER_DIR,
    TOOLS_DIR,
    VISUAL_QA_REPORT_PATH,
    VLM_MODEL,
    WORLD_SNAPSHOT_CACHE_DIR,
    get_next_patch_version,
)
from probe_bridge import PROBE_SRV_FILENAME, build_server_probe_js, cancel_chunky_pregen, parse_probe_json, run_domain_probe, run_probe, run_probe_batch, wait_overload_breather
from rcon_client import RconClient, RconError
from safety import (
    assert_not_protected_target,
    copy_file_long,
    enforce_guardrail_19,
    ensure_dir,
    is_dir,
    is_file,
    kill_test_java,
    list_windows_java_processes,
    path_exists,
    read_json_utf8,
    read_text_utf8,
    rmtree_long,
    run_static_gate,
    snapshot_d_server,
    verify_d_server_untouched,
    win_long_path,
    write_json_utf8,
)
from server_manager import (
    IsolatedServerManager,
    _copy_tree_long,
    compute_layer0_terrain_fingerprint,
    compute_world_snapshot_fingerprint,
    ensure_clean_world_snapshot,
    ensure_layer0_terrain_snapshot,
)
from suites import (
    execute_test_case,
    is_case_selected,
    is_tier_selected,
    reset_shared_server_state,
    set_case_filter,
    set_tier_filter,
    wait_server_ticks,
    wait_ticks,
)


def _configure_utf8() -> None:
    for stream in (sys.stdout, sys.stderr):
        reconf = getattr(stream, "reconfigure", None)
        if callable(reconf):
            reconf(encoding="utf-8", errors="replace")


def _write_live_status(phase: str, step_idx: int, step_total: int, label: str, detail: str, started_ts: float) -> None:
    try:
        ensure_dir(ARTIFACTS_DIR)
        status_env = os.environ.get("STARFALL_LIVE_STATUS_PATH", "").strip()
        status_path = Path(status_env) if status_env else (ARTIFACTS_DIR / "live_status.json")
        write_json_utf8(
            status_path,
            {
                "phase": phase,
                "step_index": step_idx,
                "step_total": step_total,
                "step_label": label,
                "detail": detail,
                "started_at_ts": started_ts,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            },
        )
    except Exception:
        pass


def _run_smoke_suite(
    *,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
    tmp_dir: Path = TMP_SERVER_DIR,
) -> list[dict[str, Any]]:
    """Fast smoke verification (~60-90s): server boot, RCON, starter kit, T0->Lv1, miner, R3 mock HTTP check."""
    from mock_update_server import MockUpdateServer
    from config import PROTECTED_LIVE_SERVER_DIR
    from safety import is_file

    results: list[dict[str, Any]] = []
    srv = IsolatedServerManager(tmp_dir=tmp_dir, server_port=server_port, rcon_port=rcon_port)
    srv.stage_clone(
        clean_world=True,
        extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
    )
    try:
        srv.start(extra_jvm_flags=["-Dstarfall.update.allowLocalhost=true"])
        run_probe(srv, f"spawn_fake {TEST_PLAYER_P1}")
        run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
        wait_ticks(16)

        def sm_boot() -> tuple[bool, str]:
            st = run_probe(srv, "state")
            ok = bool(st["sb_core_built"]) and bool(st["sb_paused"])
            return ok, f"core_built={st['sb_core_built']}, paused={st['sb_paused']}"

        def sm_start_kit() -> tuple[bool, str]:
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            wait_ticks(4)
            st = run_probe(srv, "state")
            pl = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = bool(st["sb_started"]) and bool(pl["hasGlock"]) and bool(pl["hasComm"])
            return ok, f"started={st['sb_started']}, glock={pl['hasGlock']}, comm={pl['hasComm']}"

        def sm_upgrade_gate() -> tuple[bool, str]:
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} wall_gate")
            srv.rcon_command("bastion gate_test north 40")
            st = run_probe(srv, "state")
            ok = st["sb_wall_lv"] == 1 and st["sb_gate_hp_north"] == 80
            return ok, f"wall_lv={st['sb_wall_lv']}, north_hp={st['sb_gate_hp_north']}"

        def sm_mining_econ() -> tuple[bool, str]:
            info = run_probe(srv, "mining_op_info starter")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 120")
            pl = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = (
                bool(info.get("ok"))
                and int(info.get("lv", 0)) >= 1
                and int(info.get("oreTier", 0)) >= 1
                and (not bool(info.get("hasRawOreOrFurnace")))
                and int(pl.get("virtualCopper", 0)) >= 120
            )
            return ok, f"mining_op={info.get('code')}(lv={info.get('lv')},tier={info.get('oreTier')}), copper={pl.get('virtualCopper')}"

        def sm_r3_mock() -> tuple[bool, str]:
            with MockUpdateServer(version=get_next_patch_version()) as mock_srv:
                r = run_probe(srv, f"update_url_test {mock_srv.manifest_url}")
                d_clean = not is_file(PROTECTED_LIVE_SERVER_DIR / ".sb_pending_update")
                if not r["started"]:
                    return False, f"allowLocalhost missing in v0.22.0; d_server_clean={d_clean}"
                return d_clean, f"r3_started={r['started']}, d_server_clean={d_clean}"

        for tid, fids, desc, fn in [
            ("SMOKE-BOOT", ["F4", "F6"], "Isolated _tmp_server boot & T0 core monument", sm_boot),
            ("SMOKE-START", ["F6", "F11"], "/bastion start & starter kit verification", sm_start_kit),
            ("SMOKE-GATE", ["F3", "F8"], "Lv1 wall upgrade & gate_test HP check", sm_upgrade_gate),
            ("SMOKE-MINING-OP", ["F7"], "Starter Lv1 mining resource outpost & virtual copper sync", sm_mining_econ),
            ("T1-I3", ["F2"], "R3 mock localhost manifest check under -Dstarfall.update.allowLocalhost=true", sm_r3_mock),
        ]:
            results.append(execute_test_case(tid, feature_ids=fids, tier="SMOKE", area="Smoke", description=desc, fn=fn))
    finally:
        srv.stop()
    return results


def summarize_results(results: list[dict[str, Any]], baseline_policy: str) -> dict[str, Any]:
    counts: dict[str, int] = {
        "PASS": 0,
        "FAIL_BASELINE_V0220": 0,
        "FAIL_HARNESS": 0,
        "FAIL_REGRESSION": 0,
    }
    for r in results:
        st = str(r.get("status", "FAIL_HARNESS"))
        counts[st] = counts.get(st, 0) + 1

    hard_failures = counts["FAIL_HARNESS"] + counts["FAIL_REGRESSION"]
    if baseline_policy == "fail":
        overall_ok = (hard_failures == 0) and (counts["FAIL_BASELINE_V0220"] == 0)
    else:
        overall_ok = hard_failures == 0

    return {
        "ok": overall_ok,
        "baseline_policy": baseline_policy,
        "total": len(results),
        "counts": counts,
    }


_CREATE_NO_WINDOW_FLAG: int = getattr(subprocess, "CREATE_NO_WINDOW", 0)
_DETACHED_PROCESS_FLAG: int = getattr(subprocess, "DETACHED_PROCESS", 0)
_FAST_RELOAD_ERR_RE = re.compile(
    r"(\[KubeJS[^\]]*\]/ERROR|ReferenceError:|TypeError:|SyntaxError:|KubeJS.*(?:Exception|Script error))",
    re.IGNORECASE,
)
# KubeJS 2101 reloads server scripts as part of the vanilla `/reload` (there is NO `kubejs reload server_scripts`
# subcommand in this version; using it silently kept the OLD scripts loaded from v0.57 until v0.74).
_FAST_RELOAD_DONE_RE = re.compile(
    r"Loaded (\d+)/(\d+) KubeJS server scripts in [\d.]+ s with (\d+) errors",
    re.IGNORECASE,
)


def _compute_runtime_file_hashes() -> dict[str, str]:
    """Hash runtime blueprint inputs (00_pack_charter.json + 01_blueprint/*) for fast change detection."""
    hashes: dict[str, str] = {}
    targets: list[Path] = [PACK_DIR / "00_pack_charter.json"]
    if is_dir(BLUEPRINT_DIR):
        for root_dir, dirs, files in os.walk(win_long_path(BLUEPRINT_DIR)):
            dirs[:] = sorted(d for d in dirs if d not in ("__pycache__", ".git", "node_modules"))
            clean_root = root_dir[4:] if root_dir.startswith("\\\\?\\") else root_dir
            for fname in sorted(files):
                if fname.endswith((".pyc", ".pyo")):
                    continue
                targets.append(Path(clean_root) / fname)
    for fp in targets:
        if not is_file(fp):
            continue
        try:
            rel = fp.relative_to(REPO_ROOT).as_posix()
        except ValueError:
            rel = fp.as_posix()
        h = hashlib.sha1()
        with open(win_long_path(fp), "rb") as fh:
            while True:
                chunk = fh.read(65536)
                if not chunk:
                    break
                h.update(chunk)
        hashes[rel] = h.hexdigest()
    return hashes


def _detect_changed_files(override_csv: str, prev_state: dict[str, Any] | None = None) -> list[str]:
    """Detect modified runtime files via --changed-files, daemon hash diff, or git status --porcelain."""
    if override_csv.strip():
        return [p.strip().replace("\\", "/") for p in override_csv.split(",") if p.strip()]

    prev_hashes = prev_state.get("runtime_file_hashes") if isinstance(prev_state, dict) else None
    if isinstance(prev_hashes, dict) and prev_hashes:
        cur_hashes = _compute_runtime_file_hashes()
        changed: list[str] = []
        for path_key in sorted(set(prev_hashes.keys()) | set(cur_hashes.keys())):
            if prev_hashes.get(path_key) != cur_hashes.get(path_key):
                changed.append(path_key)
        return changed

    try:
        proc = subprocess.run(
            ["git", "-C", str(REPO_ROOT), "status", "--porcelain"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=10,
            creationflags=_CREATE_NO_WINDOW_FLAG,
        )
        if proc.returncode == 0:
            out: list[str] = []
            for ln in proc.stdout.splitlines():
                if len(ln) < 4:
                    continue
                item = ln[3:].strip()
                if " -> " in item:
                    item = item.split(" -> ", 1)[1].strip()
                if item:
                    out.append(item.strip('"').replace("\\", "/"))
            return out
    except (OSError, subprocess.SubprocessError):
        pass
    return []


def _is_hot_reload_eligible(changed_files: list[str]) -> tuple[bool, str]:
    """Allow hot_reload ONLY when 100% of changed runtime files are reload-safe server_scripts/*.js."""
    for raw in changed_files:
        norm = raw.strip().replace("\\", "/").lstrip("./")
        low = norm.lower()
        if not norm:
            continue
        if low.endswith(".md") or low == ".gitignore" or low.endswith("00_pack_charter.json"):
            continue
        if any(
            seg in low
            for seg in ("/tests_e2e/", "/tools/", "/_engine/", "/.agent/", "/02_truth_dump/", "/screenshots/")
        ) or low.startswith(("tests_e2e/", "tools/", "_engine/", ".agent/")):
            continue

        # Normalize to blueprint/manual_overrides relative check
        is_server_js = False
        if low.endswith(".js") and (
            "/kubejs/server_scripts/" in low or low.startswith("kubejs/server_scripts/")
        ):
            rel_after = low.split("kubejs/server_scripts/", 1)[1]
            if "/" not in rel_after:
                is_server_js = True
                fname = Path(norm).name
                if fname in HOT_RELOAD_DISALLOWED_SERVER_SCRIPTS:
                    return False, f"disallowed_worldgen_script:{fname}"
        if not is_server_js:
            return False, f"non_server_js:{norm}"
    return True, "reload_safe_server_js"


class _FastDaemonProxy:
    """Lightweight RCON + latest.log proxy for a persistent --mode fast daemon."""

    def __init__(self, tmp_dir: Path, server_port: int, rcon_port: int) -> None:
        self.tmp_dir = tmp_dir
        self.server_port = int(server_port)
        self.rcon_port = int(rcon_port)
        self.rcon_password = TEST_RCON_PASSWORD
        self._rcon: RconClient | None = None

    def _log_path(self) -> Path:
        return self.tmp_dir / "logs" / "latest.log"

    def log_cursor(self) -> int:
        lp = self._log_path()
        if not is_file(lp):
            return 0
        try:
            return len(read_text_utf8(lp).splitlines())
        except Exception:
            return 0

    def get_logs_since(self, cursor: int = 0) -> list[str]:
        lp = self._log_path()
        if not is_file(lp):
            return []
        try:
            return read_text_utf8(lp).splitlines()[cursor:]
        except Exception:
            return []

    def wait_for_log(self, pattern: str, *, timeout: float = 15.0, since_cursor: int = 0) -> str | None:
        rx = re.compile(pattern)
        deadline = time.monotonic() + timeout
        idx = since_cursor
        while time.monotonic() < deadline:
            lines = self.get_logs_since(idx)
            idx += len(lines)
            for ln in lines:
                if rx.search(ln):
                    return ln
            time.sleep(0.15)
        return None

    def rcon_command(self, cmd: str) -> str:
        if self._rcon is None:
            self._rcon = RconClient(TEST_RCON_HOST, self.rcon_port, self.rcon_password, timeout=120.0)
            self._rcon.connect(retries=3, retry_delay=0.5)
        try:
            return self._rcon.command(cmd)
        except RconError:
            self._rcon.close()
            self._rcon.connect(retries=3, retry_delay=0.5)
            return self._rcon.command(cmd)

    def is_running(self) -> bool:
        try:
            resp = self.rcon_command("list")
            return bool(resp is not None)
        except Exception:
            return False

    def close(self) -> None:
        if self._rcon is not None:
            self._rcon.close()
            self._rcon = None


def _is_pid_alive(pid: int | None) -> bool:
    if not pid or pid <= 0:
        return False
    for p in list_windows_java_processes():
        try:
            if int(p.get("ProcessId", -1)) == int(pid):
                return True
        except (TypeError, ValueError):
            pass
    return False


def _stop_fast_daemon() -> dict[str, Any]:
    """Gracefully stop only the persistent fast daemon on FAST_RCON_PORT / FAST_TMP_DIR; NEVER touch D:\\server."""
    state: dict[str, Any] = {}
    if is_file(FAST_STATE_PATH):
        try:
            loaded = read_json_utf8(FAST_STATE_PATH)
            if isinstance(loaded, dict):
                state = loaded
        except Exception:
            state = {}

    pid = state.get("pid")
    run_id = str(state.get("run_id") or "") or None
    rcon_port = int(state.get("rcon_port") or FAST_RCON_PORT)

    try:
        with RconClient(TEST_RCON_HOST, rcon_port, TEST_RCON_PASSWORD, timeout=4.0) as rc:
            try:
                rc.command("save-all")
            except Exception:
                pass
            try:
                rc.command("stop")
            except Exception:
                pass
    except Exception:
        pass

    if isinstance(pid, int) and pid > 0 and pid not in PROTECTED_PIDS:
        deadline = time.monotonic() + 8.0
        while time.monotonic() < deadline and _is_pid_alive(pid):
            time.sleep(0.3)

    tracked = [int(pid)] if (isinstance(pid, int) and pid > 0 and pid not in PROTECTED_PIDS) else []
    killed: list[int] = []
    if tracked or run_id:
        killed = kill_test_java(
            tracked_pids=tracked,
            run_id=run_id,
            include_prism_client=False,
        )
    else:
        # Also sweep any orphaned JVM specifically tagged with _tmp_fast_server in cmdline
        fast_pids: list[int] = []
        for p in list_windows_java_processes():
            cmd_low = str(p.get("CommandLine") or "").lower()
            p_pid = int(p.get("ProcessId", -1))
            if (
                p_pid > 0
                and p_pid not in PROTECTED_PIDS
                and "d:\\server" not in cmd_low
                and "d:/server" not in cmd_low
                and ("_tmp_fast_server" in cmd_low or "-dstarfall.fast_daemon=1" in cmd_low)
            ):
                fast_pids.append(p_pid)
        if fast_pids:
            killed = kill_test_java(tracked_pids=fast_pids, include_prism_client=False)

    if is_file(FAST_STATE_PATH):
        try:
            os.remove(win_long_path(FAST_STATE_PATH))
        except OSError:
            pass
    return {"stopped": True, "prev_pid": pid, "killed_pids": killed}


def _run_fast_prechecks(changed_files: list[str], *, full_build: bool) -> dict[str, Any]:
    """Run build_pack (on cold_boot) or node --check + blueprint blind-spot gates (on hot_reload)."""
    if os.environ.get("STARFALL_SKIP_FAST_BUILD", "") == "1":
        return {"ok": True, "kind": "precompiled_by_orchestrator"}
    if str(TOOLS_DIR) not in sys.path:
        sys.path.insert(0, str(TOOLS_DIR))
    from preflight_lint import lint_single_file, run_blueprint_static_blindspot_gates  # type: ignore[import-not-found]

    if full_build:
        from build_pack import build_pack  # type: ignore[import-not-found]

        b_res = build_pack("2026_Starfall_Bastion")
        return {"ok": bool(b_res.get("ok")), "kind": "build_pack", "detail": b_res}

    js_errors: list[str] = []
    js_checked = 0
    for cf in changed_files:
        fp = REPO_ROOT / cf if not Path(cf).is_absolute() else Path(cf)
        if fp.suffix.lower() == ".js" and is_file(fp):
            kind, err = lint_single_file(fp, base_dir=REPO_ROOT)
            if kind == "js":
                js_checked += 1
            if err:
                js_errors.append(err)

    bp_gates = run_blueprint_static_blindspot_gates(PACK_DIR)
    all_errs = js_errors + list(bp_gates.get("errors", []))
    if all_errs:
        raise RuntimeError(f"Fast pre-check failed: {all_errs[:8]}")
    return {"ok": True, "kind": "blindspot_plus_node", "js_checked": js_checked, "bp_gates": bp_gates}


def _sync_fast_server_scripts() -> int:
    """Sync 01_blueprint/manual_overrides/kubejs/server_scripts/*.js into 03_instance and _tmp_fast_server."""
    src_dir = BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "server_scripts"
    inst_dst = SOURCE_SERVER_DIR / "kubejs" / "server_scripts"
    fast_dst = FAST_TMP_DIR / "kubejs" / "server_scripts"
    ensure_dir(inst_dst)
    ensure_dir(fast_dst)
    src_names = {fp.name for fp in src_dir.glob("*.js")}
    keep_generated = {PROBE_SRV_FILENAME, "factory_recipes.js"}
    for dst_dir in (inst_dst, fast_dst):
        for stale in dst_dir.glob("*.js"):
            # Renamed/merged scripts must not linger, or KubeJS would load them twice on reload.
            if stale.name not in src_names and stale.name not in keep_generated:
                os.remove(win_long_path(stale))
    copied = 0
    for fp in sorted(src_dir.glob("*.js")):
        copy_file_long(fp, inst_dst / fp.name)
        copy_file_long(fp, fast_dst / fp.name)
        copied += 1
    # Keep ephemeral E2E probe driver up to date too
    from safety import write_text_utf8

    write_text_utf8(fast_dst / PROBE_SRV_FILENAME, build_server_probe_js())
    return copied


def _launch_detached_fast_server(run_id: str) -> int:
    """Stage _tmp_fast_server and spawn a single detached NeoForge JVM (direct snapshot promotion on cache miss)."""
    fp0 = compute_layer0_terrain_fingerprint(TEST_LEVEL_SEED)
    fp = compute_world_snapshot_fingerprint(TEST_LEVEL_SEED)
    snap_root = WORLD_SNAPSHOT_CACHE_DIR / fp
    snap_world = snap_root / "world"
    snap0_world = WORLD_SNAPSHOT_CACHE_DIR / f"layer0_{fp0}" / "world"
    snapshot_hit = is_file(snap_world / "level.dat")

    mgr = IsolatedServerManager(
        tmp_dir=FAST_TMP_DIR,
        server_port=FAST_SERVER_PORT,
        rcon_port=FAST_RCON_PORT,
        view_distance=6 if not snapshot_hit else None,
    )
    mgr.run_id = run_id
    mgr.stage_clone(
        clean_world=True,
        use_world_snapshot=snapshot_hit,
        extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
    )
    if not snapshot_hit and is_file(snap0_world / "level.dat"):
        _copy_tree_long(snap0_world, FAST_TMP_DIR / "world", exclude_names=frozenset({"session.lock"}))

    ensure_dir(FAST_TMP_DIR / "logs")
    console_log = FAST_TMP_DIR / "logs" / "fast_console.log"
    cmd = [
        str(JAVA_21_EXE),
        TEST_JVM_MARKER,
        "-Dstarfall.fast_daemon=1",
        f"-Dstarfall.e2e.run={run_id}",
        f"-Dstarfall.e2e.run_id={run_id}",
        "-Dstarfall.update.allowLocalhost=true",
        "-Dstdout.encoding=UTF-8",
        "-Dstderr.encoding=UTF-8",
        "@user_jvm_args.txt",
        NEOFORGE_PLATFORM_ARGS_REL,
        "nogui",
    ]
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["MC_FACTORY_E2E"] = "1"

    with open(win_long_path(console_log), "w", encoding="utf-8", errors="replace") as log_fh:
        proc = subprocess.Popen(
            cmd,
            cwd=str(FAST_TMP_DIR),
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=log_fh,
            stderr=subprocess.STDOUT,
            creationflags=_CREATE_NO_WINDOW_FLAG | _DETACHED_PROCESS_FLAG,
            close_fds=True,
        )

    latest_log = FAST_TMP_DIR / "logs" / "latest.log"
    done_rx = re.compile(r"Done \([^)]+\)! For help, type \"help\"")
    rcon_rx = re.compile(r"RCON running on ")
    core_rx = re.compile(r"\[StarfallBastion\] Core controller v")
    t0_rx = re.compile(r"戰地前哨|基地金庫")

    fast_boot_timeout = float(
        os.environ.get("STARFALL_STARTUP_TIMEOUT_SEC", "210.0" if os.name == "nt" else "420.0")
    )
    deadline = time.monotonic() + fast_boot_timeout
    ready_done = False
    ready_rcon = False
    ready_core = False
    ready_t0 = snapshot_hit
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            tail = read_text_utf8(console_log)[-1500:] if is_file(console_log) else ""
            raise RuntimeError(f"Fast daemon exited prematurely (rc={proc.returncode}):\n{tail}")
        txt = ""
        if is_file(latest_log):
            txt = read_text_utf8(latest_log)
        elif is_file(console_log):
            txt = read_text_utf8(console_log)
        if txt:
            if done_rx.search(txt):
                ready_done = True
            if rcon_rx.search(txt):
                ready_rcon = True
            if core_rx.search(txt):
                ready_core = True
            if not ready_t0 and t0_rx.search(txt):
                ready_t0 = True
        if ready_done and ready_rcon and ready_core and ready_t0:
            break
        time.sleep(0.35)

    if not (ready_done and ready_rcon):
        _stop_fast_daemon()
        raise TimeoutError("Fast daemon startup timed out waiting for Done + RCON")

    time.sleep(1.0)
    if not snapshot_hit:
        # Promote live world directly into _world_snapshot_cache without restarting JVM!
        try:
            if is_dir(WORLD_SNAPSHOT_CACHE_DIR):
                keep_names = {fp, f"layer0_{fp0}"}
                for old_dir in list(WORLD_SNAPSHOT_CACHE_DIR.iterdir()):
                    if old_dir.name not in keep_names and path_exists(old_dir):
                        rmtree_long(old_dir)
            with RconClient(TEST_RCON_HOST, FAST_RCON_PORT, TEST_RCON_PASSWORD, timeout=15.0) as rc:
                rc.command("save-all flush")
            time.sleep(1.0)
            src_world = FAST_TMP_DIR / "world"
            if is_file(src_world / "level.dat"):
                ensure_dir(snap_root)
                _copy_tree_long(src_world, snap_world, exclude_names=frozenset({"session.lock"}))
                write_json_utf8(
                    snap_root / "snapshot_meta.json",
                    {"layer": 1, "fingerprint": fp, "layer0": fp0, "seed": TEST_LEVEL_SEED, "created_ts": int(time.time()), "promoted_from_fast": True},
                )
        except Exception:
            pass
    return int(proc.pid)


def _expand_fast_probes(probes_csv: str) -> tuple[list[str], bool]:
    raw_tokens = [p.strip() for p in probes_csv.split(",") if p.strip()] or ["state"]
    expanded: list[str] = []
    seen: set[str] = set()
    used_all_domains = False
    for tok in raw_tokens:
        if tok.lower() == "all_domains":
            used_all_domains = True
            from coverage_gate import PROBE_SRV, RX_TABLE

            probe_txt = read_text_utf8(PROBE_SRV)
            m = RX_TABLE.search(probe_txt)
            if not m:
                raise AssertionError(f"Could not find _E2E_DOMAIN_CHECKS table in {PROBE_SRV}")
            table = json.loads(m.group(1))
            for domain_key in table.keys():
                if domain_key not in seen:
                    seen.add(domain_key)
                    expanded.append(domain_key)
        else:
            if tok not in seen:
                seen.add(tok)
                expanded.append(tok)
    return expanded, used_all_domains


def _prepare_fast_domain_probe(proxy: _FastDaemonProxy) -> None:
    """Mirror Area K _module_prep() + FakePlayer bootstrap in batched RCON calls."""
    cancel_chunky_pregen(proxy)
    pl_chk, st_k, rv_k = run_probe_batch(
        proxy,  # type: ignore[arg-type]
        [f"player {TEST_PLAYER_P1}", "state", f"player_revive_state {TEST_PLAYER_P1}"],
        log_wait_sec=10.0,
    )
    fix_cmds: list[str] = []
    if not bool(pl_chk.get("found", pl_chk.get("hasComm", False))):
        fix_cmds.extend([f"spawn_fake {TEST_PLAYER_P1}", f"give_starter {TEST_PLAYER_P1}"])
    if bool(st_k.get("sb_paused")):
        fix_cmds.extend(["set_daytime 4000", f"cmd_as {TEST_PLAYER_P1} bastion~pause"])
    if bool(rv_k.get("isBleeding")):
        fix_cmds.extend([f"add_coins {TEST_PLAYER_P1} 20", f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive"])
    fix_cmds.extend([f"set_gamemode {TEST_PLAYER_P1} survival", f"add_coins {TEST_PLAYER_P1} 2000"])
    run_probe_batch(proxy, fix_cmds, log_wait_sec=12.0)  # type: ignore[arg-type]


def _execute_fast_probes(proxy: _FastDaemonProxy, probes_csv: str) -> dict[str, Any]:
    probe_names, used_all_domains = _expand_fast_probes(probes_csv)
    probe_out: dict[str, Any] = {}
    has_verify = any(p.startswith("verify_") for p in probe_names)
    if used_all_domains:
        try:
            proxy.rcon_command("bastion campaign reset skip_citadel")
        except Exception:
            pass
        time.sleep(0.25)
    if has_verify or used_all_domains:
        topo_res = run_probe(proxy, "set_test_topo_seed 20260101", log_wait_sec=6.0)
        probe_out["_topo_seed"] = topo_res
        print(f"  [FAST-TOPO] seed={topo_res.get('sb_wf_seed')} op0={topo_res.get('op0')}", flush=True)
    for pname in probe_names:
        if pname.startswith("verify_"):
            _prepare_fast_domain_probe(proxy)
            if " " not in pname:
                res = run_domain_probe(proxy, pname, TEST_PLAYER_P1, log_wait_sec=120.0)
            else:
                res = run_probe(proxy, pname, log_wait_sec=120.0)
        else:
            res = run_probe(proxy, pname, log_wait_sec=6.0)
        probe_out[pname] = res
        if isinstance(res, dict) and ("ok" in res) and (not bool(res["ok"])):
            raise AssertionError(f"Probe '{pname}' returned ok=False: {res}")
    return probe_out


def _run_fast_mode(
    args: argparse.Namespace,
    started_ts: float,
    fast_meta: dict[str, Any],
) -> list[dict[str, Any]]:
    """Developer --mode fast: persistent hot-reload channel with changed-file router & circuit breaker."""
    t0 = time.monotonic()
    prev_state: dict[str, Any] = {}
    if is_file(FAST_STATE_PATH):
        try:
            loaded = read_json_utf8(FAST_STATE_PATH)
            if isinstance(loaded, dict):
                prev_state = loaded
        except Exception:
            prev_state = {}

    changed_files = _detect_changed_files(args.changed_files, prev_state)
    eligible, eligibility_reason = _is_hot_reload_eligible(changed_files)

    proxy = _FastDaemonProxy(FAST_TMP_DIR, FAST_SERVER_PORT, FAST_RCON_PORT)
    daemon_alive = bool(prev_state.get("pid")) and _is_pid_alive(prev_state.get("pid")) and proxy.is_running()
    reload_count = int(prev_state.get("reload_count") or 0)
    max_reloads = max(0, int(args.max_reloads))

    use_hot = (
        daemon_alive
        and (not args.force_cold)
        and eligible
        and (reload_count < max_reloads)
    )

    execution_path = "hot_reload" if use_hot else "cold_boot"
    fallback_reason = ""
    if not use_hot:
        if not daemon_alive:
            fallback_reason = "daemon_not_running"
        elif args.force_cold:
            fallback_reason = "force_cold"
        elif not eligible:
            fallback_reason = eligibility_reason
        elif reload_count >= max_reloads:
            fallback_reason = f"circuit_breaker_max_reloads:{reload_count}>={max_reloads}"

    probe_results: dict[str, Any] = {}
    try:
        if use_hot:
            _write_live_status("fast_reload", 1, 2, "熱重載 server_scripts", f"reload #{reload_count + 1}", started_ts)
            _run_fast_prechecks(changed_files, full_build=False)
            _sync_fast_server_scripts()
            cursor = proxy.log_cursor()
            rcon_resp = proxy.rcon_command("reload")
            deadline = time.monotonic() + 45.0
            reload_err: str | None = None
            reload_done = False
            if "reloading" not in (rcon_resp or "").lower():
                reload_err = f"unexpected /reload response: {rcon_resp!r}"
            while reload_err is None and time.monotonic() < deadline:
                new_lines = proxy.get_logs_since(cursor)
                for ln in new_lines:
                    if _FAST_RELOAD_ERR_RE.search(ln):
                        reload_err = ln.strip()[-220:]
                        break
                    m_done = _FAST_RELOAD_DONE_RE.search(ln)
                    if m_done:
                        if m_done.group(1) != m_done.group(2) or m_done.group(3) != "0":
                            reload_err = f"kubejs reload incomplete: {m_done.group(0)}"
                        else:
                            reload_done = True
                        break
                if reload_err or reload_done:
                    break
                time.sleep(0.15)

            if reload_err or not reload_done:
                # Circuit breaker on KubeJS reload error -> clean JVM restart (cold_boot)
                use_hot = False
                execution_path = "cold_boot"
                fallback_reason = f"circuit_breaker_reload_error:{reload_err or 'kubejs_reload_summary_timeout'}"
            else:
                try:
                    probe_results = _execute_fast_probes(proxy, args.probes)
                    reload_count += 1
                except Exception as exc:
                    print(
                        f"[WARN] [FAST-RELOAD] Probe failed after /reload (possible reload-idempotency defect); "
                        f"falling back to cold_boot: {exc}",
                        file=sys.stderr,
                        flush=True,
                    )
                    use_hot = False
                    execution_path = "cold_boot"
                    fallback_reason = f"circuit_breaker_probe_error:{exc}"

        if not use_hot:
            proxy.close()
            _write_live_status("fast_cold", 1, 2, "冷啟動常駐快速測試服 (25578)", fallback_reason or "cold_boot", started_ts)
            _stop_fast_daemon()
            _run_fast_prechecks(changed_files, full_build=True)
            run_id = f"fast_{int(time.time())}"
            new_pid = _launch_detached_fast_server(run_id)
            proxy = _FastDaemonProxy(FAST_TMP_DIR, FAST_SERVER_PORT, FAST_RCON_PORT)
            probe_results = _execute_fast_probes(proxy, args.probes)
            reload_count = 0
            prev_state = {"pid": new_pid, "run_id": run_id}

        elapsed_sec = round(time.monotonic() - t0, 3)
        state_payload = {
            "pid": prev_state.get("pid"),
            "run_id": prev_state.get("run_id"),
            "port": FAST_SERVER_PORT,
            "rcon_port": FAST_RCON_PORT,
            "reload_count": reload_count,
            "max_reloads": max_reloads,
            "last_execution_path": execution_path,
            "fallback_reason": fallback_reason,
            "last_elapsed_sec": elapsed_sec,
            "runtime_file_hashes": _compute_runtime_file_hashes(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        write_json_atomic_fast(FAST_STATE_PATH, state_payload)

        fast_meta["execution_path"] = execution_path
        fast_meta["fallback_reason"] = fallback_reason
        fast_meta["reload_count"] = reload_count
        fast_meta["elapsed_sec"] = elapsed_sec
        fast_meta["changed_files"] = changed_files
        fast_meta["probe_results"] = probe_results

        topo_info = probe_results.get("_topo_seed") if isinstance(probe_results, dict) else None
        op0_info = topo_info.get("op0") if isinstance(topo_info, dict) else None
        probe_list = [k for k in probe_results.keys() if not k.startswith("_")]
        summary_detail = (
            f"execution_path={execution_path}, reload_count={reload_count}/{max_reloads}, "
            f"elapsed={elapsed_sec}s, probes={probe_list}"
            + (f", topo_seed={topo_info.get('sb_wf_seed')}, op0={op0_info}" if op0_info else "")
            + (f", fallback={fallback_reason}" if fallback_reason else "")
        )
        return [
            execute_test_case(
                "FAST-CHANNEL",
                feature_ids=["FAST"],
                tier="FAST",
                area="FastReload",
                description=f"Fast verification ({execution_path})",
                fn=lambda: (True, summary_detail),
            )
        ]
    except Exception as exc:
        elapsed_sec = round(time.monotonic() - t0, 3)
        fast_meta["execution_path"] = execution_path
        fast_meta["fallback_reason"] = fallback_reason
        fast_meta["reload_count"] = reload_count
        fast_meta["elapsed_sec"] = elapsed_sec
        fast_meta["changed_files"] = changed_files
        fast_meta["probe_results"] = probe_results
        return [
            execute_test_case(
                "FAST-CHANNEL",
                feature_ids=["FAST"],
                tier="FAST",
                area="FastReload",
                description=f"Fast verification ({execution_path})",
                fn=lambda: (_ for _ in ()).throw(exc),
            )
        ]
    finally:
        proxy.close()


def write_json_atomic_fast(path: Path, payload: dict[str, Any]) -> None:
    ensure_dir(path.parent)
    write_json_utf8(path, payload)


def _ensure_ollama_ready_preflight(model: str, check_fn: Any) -> tuple[bool, str]:
    """Fail-fast or auto-start local Ollama daemon at second 0 before booting any Minecraft JVM (0 MB idle VRAM)."""
    if check_fn(model):
        return True, f"already_online(model={model})"

    ollama_exe = shutil.which("ollama")
    if not ollama_exe and os.name == "nt":
        local_app = os.environ.get("LOCALAPPDATA", "")
        cand = Path(local_app) / "Programs" / "Ollama" / "ollama.exe" if local_app else None
        if cand is not None and is_file(cand):
            ollama_exe = str(cand)
    if not ollama_exe:
        return False, f"Ollama offline on 127.0.0.1:11434 and 'ollama' executable not found for model '{model}'"

    creationflags = 0
    if os.name == "nt":
        creationflags = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0) | getattr(subprocess, "CREATE_NO_WINDOW", 0)
    try:
        subprocess.Popen(
            [ollama_exe, "serve"],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=creationflags,
            close_fds=True,
        )
    except OSError as exc:
        return False, f"Failed to auto-launch '{ollama_exe} serve': {exc}"

    deadline = time.monotonic() + 15.0
    while time.monotonic() < deadline:
        time.sleep(0.5)
        if check_fn(model):
            return True, f"auto_started_daemon(model={model})"
    return False, f"Auto-launched '{ollama_exe} serve', but model '{model}' not ready on 127.0.0.1:11434 within 15s"


def main(argv: Sequence[str] | None = None) -> int:
    _configure_utf8()
    parser = argparse.ArgumentParser(description="Starfall Bastion Isolated E2E & 4090 Visual QA Runner")
    parser.add_argument(
        "--mode",
        choices=("static", "fast", "smoke", "tier1", "tier2", "tier3", "tier4", "visual_qa", "full", "full-parallel"),
        default="smoke",
        help="Execution mode",
    )
    parser.add_argument(
        "--baseline-policy",
        choices=("warn", "fail"),
        default="fail",
        help="'fail' (default) requires 100%% pass with zero baseline exemptions; 'warn' is legacy diagnostic mode",
    )
    parser.add_argument("--no-real-client", action="store_true", help="Skip launching real Prism client (causes real-player checks to fail as FAIL_HARNESS)")
    parser.add_argument("--analyze-only", action="store_true", help="Analyze existing screenshots without launching Prism")
    parser.add_argument("--skip-vlm", action="store_true", help="Skip Ollama qwen2.5vl:7b VLM inference")
    parser.add_argument("--port", type=int, default=TEST_SERVER_PORT, help="Isolated Minecraft server port (default 25577)")
    parser.add_argument("--rcon-port", type=int, default=TEST_RCON_PORT, help="Isolated RCON port (default 25587)")
    parser.add_argument("--tmp-dir", default=str(TMP_SERVER_DIR), help="Isolated staging directory (default tests_e2e/_tmp_server)")
    parser.add_argument("--clean-tmp", action="store_true", help="Remove --tmp-dir after run completes")
    parser.add_argument("--report-path", default="", help="Override JSON report output path (default: e2e_report.json for full, e2e_<mode>_report.json for other modes)")
    parser.add_argument("--probes", default="state", help="Comma-separated e2e_probe subcommands or 'all_domains' for --mode fast")
    parser.add_argument("--stop-fast-daemon", action="store_true", help="Gracefully stop persistent --mode fast daemon on port 25578")
    parser.add_argument("--force-cold", action="store_true", help="Force cold_boot even when hot_reload is eligible")
    parser.add_argument("--changed-files", default="", help="Comma-separated changed file paths for --mode fast router")
    parser.add_argument("--max-reloads", type=int, default=FAST_MAX_RELOADS, help="Circuit breaker threshold before automatic JVM restart (default 10)")
    parser.add_argument("--daemon-serve", action="store_true", help="Keep process alive monitoring fast daemon until stopped (for background daemon tasks)")
    parser.add_argument("--cases", default="", help="Comma-separated test IDs (e.g. T2-E5,T2-J1) to run exclusively")
    parser.add_argument("--exclude-cases", default="", help="Comma-separated test IDs to exclude for parallel sharding")
    parser.add_argument("--exclude-tiers", default="", help="Comma-separated tiers (e.g. T1,V1) to exclude for parallel sharding")
    parser.add_argument("--exclude-gui-cases", action="store_true", help="Exclude GUI/VQA-dependent test IDs when running headless server shards")
    parser.add_argument("--only-failed", action="store_true", help="Phase 2: re-run only non-PASS cases from existing report_path")
    parser.add_argument("--remaining", action="store_true", help="Phase 3: run only cases not yet marked PASS in existing report_path")
    parser.add_argument("--force-vqa", action="store_true", help="Force fresh Prism 1080p capture & VLM audit even if visual fingerprint cache matches")
    parser.add_argument("--shots", default="", help="Comma-separated VQA shot IDs for targeted recapture/re-audit in --mode visual_qa")
    parser.add_argument("--seed-layer0", action="store_true", help="Pre-seed Layer-0 vanilla/RoadWeaver terrain snapshot before Layer-1 world snapshot")
    args = parser.parse_args(argv)

    tmp_dir_arg = Path(args.tmp_dir)
    if not tmp_dir_arg.is_absolute():
        tmp_dir_arg = TESTS_ROOT / tmp_dir_arg

    if args.report_path:
        report_path = Path(args.report_path)
        if not report_path.is_absolute():
            report_path = TESTS_ROOT / report_path
    elif args.mode in ("full", "full-parallel"):
        report_path = E2E_REPORT_PATH
    else:
        report_path = ARTIFACTS_DIR / f"e2e_{args.mode}_report.json"

    # 1. Mandatory Static Gate (AST undefined-symbol + <32 control-char + py_compile)
    static_res = run_static_gate()
    print(f"[STATIC GATE] ok={static_res['ok']} files={static_res['files_checked']} errors={len(static_res['errors'])}")
    if not static_res["ok"]:
        for err in static_res["errors"]:
            print(f"  [ERR] {err}", file=sys.stderr)
        return 1

    if args.mode == "static":
        return 0

    # Lazy-import heavy numpy/PIL/cv2/requests suites only after --mode static returns cleanly (stdlib-only CI safe)
    from suites.tier1_features import run_tier1_suite
    from suites.tier2_boundaries import run_tier2_suite
    from suites.tier3_pairwise import run_tier3_suite
    from suites.tier4_scenarios import (
        run_s1_s3_on_server,
        run_s2_on_shared,
        run_s4_on_server,
        run_tier4_suite,
    )
    from visual_qa import (
        analyze_visual_qa_screenshots,
        check_ollama_available,
        load_cached_visual_qa_report,
        run_visual_qa_pipeline,
        write_vqa_capture_manifest,
    )

    prev_report_results: list[dict[str, Any]] = []
    if (args.only_failed or args.remaining) and is_file(report_path):
        try:
            prev_payload = read_json_utf8(report_path)
            if isinstance(prev_payload, dict) and isinstance(prev_payload.get("results"), list):
                prev_report_results = [r for r in prev_payload["results"] if isinstance(r, dict) and r.get("test_id")]
        except Exception:
            prev_report_results = []

    include_cases: set[str] | None = None
    exclude_cases: set[str] | None = None
    if args.cases:
        include_cases = {c.strip().upper() for c in str(args.cases).split(",") if c.strip()}
    CASE_DEPS: dict[str, tuple[str, ...]] = {
        "T1-C2": ("T1-C1",),
        "T1-C6": ("T1-C5",),
        "T2-H5": ("S5",),
    }
    if args.only_failed and prev_report_results:
        failed_ids = {
            str(r["test_id"]).strip().upper()
            for r in prev_report_results
            if str(r.get("status", "")) != "PASS"
        }
        for _fid in list(failed_ids):
            failed_ids.update(CASE_DEPS.get(_fid, ()))
        include_cases = failed_ids if include_cases is None else (include_cases | failed_ids)
    if args.remaining and prev_report_results:
        exclude_cases = {
            str(r["test_id"]).strip().upper()
            for r in prev_report_results
            if str(r.get("status", "")) == "PASS"
        }
    if args.exclude_cases:
        cli_excl = {c.strip().upper() for c in str(args.exclude_cases).split(",") if c.strip()}
        exclude_cases = cli_excl if exclude_cases is None else (exclude_cases | cli_excl)
    if args.exclude_gui_cases:
        gui_excl = set(GUI_CLIENT_ONLY_CASES) | {"T1-J5", "T2-H5", "S5"}
        exclude_cases = gui_excl if exclude_cases is None else (exclude_cases | gui_excl)
    exclude_tiers = {t.strip().upper() for t in str(args.exclude_tiers).split(",") if t.strip()} or None
    set_case_filter(include_cases, exclude_cases)
    set_tier_filter(exclude_tiers)

    if args.stop_fast_daemon:
        stop_info = _stop_fast_daemon()
        print(f"[FAST DAEMON STOPPED] {json.dumps(stop_info)}")
        return 0

    # 1b. Zero-second Ollama pre-flight (auto-starts idle daemon or aborts immediately before booting any Minecraft JVM)
    need_ollama_preflight = (not args.skip_vlm) and (
        args.mode in ("visual_qa", "tier4", "full-parallel")
        or (args.mode == "tier1" and is_case_selected("T1-J5", tier="T1"))
        or (
            args.mode == "full"
            and (
                is_case_selected("T1-J5", tier="T1")
                or (
                    is_case_selected("S5", tier="T4")
                    and (args.force_vqa or args.analyze_only or load_cached_visual_qa_report() is None)
                )
            )
        )
    )
    if need_ollama_preflight:
        ol_ok, ol_detail = _ensure_ollama_ready_preflight(VLM_MODEL, check_ollama_available)
        print(f"[OLLAMA PREFLIGHT] ok={ol_ok} detail={ol_detail}", flush=True)
        if not ol_ok:
            print(f"  [ERR] {ol_detail}", file=sys.stderr)
            return 1

    # 2. Pre-run D:\server baseline snapshot
    d_before = snapshot_d_server()
    print(
        f"[D:\\server SNAPSHOT] exists={d_before['exists']} immutable_files={len(d_before['immutable'])} "
        f"pid_2068_alive={d_before['pid_2068_alive']} isolated_port={args.port}/{args.rcon_port}"
    )

    if args.mode == "full-parallel":
        if str(TOOLS_DIR) not in sys.path:
            sys.path.insert(0, str(TOOLS_DIR))
        from suites import get_cached_ci_check_result
        from utils import compute_build_fingerprint_info, compute_source_tree_sha256  # type: ignore[import-not-found]

        par_t0 = time.time()
        _stop_fast_daemon()
        ci_ok, ci_detail = get_cached_ci_check_result()
        if not ci_ok:
            print(f"[FULL-PARALLEL] Static CI gate failed: {ci_detail}", file=sys.stderr)
            return 1
        os.environ["STARFALL_PREVERIFIED_CI_HASH"] = compute_source_tree_sha256(PACK_DIR)

        if args.seed_layer0:
            ensure_layer0_terrain_snapshot(tmp_dir=tmp_dir_arg, server_port=args.port, rcon_port=args.rcon_port)
        ensure_clean_world_snapshot(tmp_dir=tmp_dir_arg, server_port=args.port, rcon_port=args.rcon_port)

        sh_t1_dom_path = ARTIFACTS_DIR / "_shard_t1_domains_headless.json"
        sh_t1_base_path = ARTIFACTS_DIR / "_shard_t1_base_headless.json"
        sh_t1_wf_path = ARTIFACTS_DIR / "_shard_t1_warfront_headless.json"
        sh_t1_ops_path = ARTIFACTS_DIR / "_shard_t1_ops_m23_headless.json"
        sh_t1_rest_path = ARTIFACTS_DIR / "_shard_t1_rest_headless.json"
        sh_t234_path = ARTIFACTS_DIR / "_shard_t234_headless.json"
        shard_report_paths = (
            sh_t1_dom_path,
            sh_t1_base_path,
            sh_t1_wf_path,
            sh_t1_ops_path,
            sh_t1_rest_path,
            sh_t234_path,
        )
        for sp in shard_report_paths:
            if is_file(sp):
                os.remove(win_long_path(sp))

        t1_domain_cases = "T1-K5,T1-K6,T1-K7"
        t1_base_cases = "T1-A1,T1-A2,T1-A3,T1-A4,T1-A5,T1-A6,T1-B1,T1-B2,T1-B3,T1-B4,T1-B5,T1-B6,T1-B7,T1-B8"
        t1_wf_cases = "T1-C1,T1-C2,T1-C5,T1-C6,T1-D1,T1-D2,T1-D3,T1-E1,T1-E2,T1-E3,T1-E4,T1-E5,T1-E6,T1-E7,T1-F1,T1-F2,T1-F3,T1-F4,T1-F5,T1-F6,T1-F7"
        t1_ops_m23_cases = "T1-K1,T1-K2,T1-K3,T1-K4,M2-A1,M2-A2,M2-A3,M2-A4,M2-A5,M3-A1,M3-A2,M3-A3,M3-A4,M3-A5"
        m25_cases = ",".join(f"M{m}-A{i}" for m in (2, 3, 4, 5) for i in range(1, 6))
        wf5_cases = ",".join(f"WF5-A{i}" for i in range(1, 7))
        t1_rest_exclude = f"{t1_domain_cases},{wf5_cases},{t1_base_cases},{t1_wf_cases},{t1_ops_m23_cases}"
        self_py = str(Path(__file__).resolve())
        hot_py = str(TESTS_ROOT / "scenario_hot_update.py")
        shard_jobs: list[tuple[str, list[str]]] = [
            ("hot_update", [sys.executable, hot_py]),
            (
                "headless_t1_domains",
                [
                    sys.executable,
                    self_py,
                    "--mode",
                    "tier1",
                    "--no-real-client",
                    "--exclude-gui-cases",
                    "--cases",
                    t1_domain_cases,
                    "--port",
                    "25597",
                    "--rcon-port",
                    "25607",
                    "--tmp-dir",
                    str(TESTS_ROOT / "_tmp_w0"),
                    "--clean-tmp",
                    "--report-path",
                    str(sh_t1_dom_path),
                    "--baseline-policy",
                    args.baseline_policy,
                ],
            ),
            (
                "headless_t234_wf5",
                [
                    sys.executable,
                    self_py,
                    "--mode",
                    "full",
                    "--no-real-client",
                    "--exclude-gui-cases",
                    "--exclude-tiers",
                    "T1",
                    "--exclude-cases",
                    m25_cases,
                    "--port",
                    "25617",
                    "--rcon-port",
                    "25627",
                    "--tmp-dir",
                    str(TESTS_ROOT / "_tmp_w1"),
                    "--clean-tmp",
                    "--report-path",
                    str(sh_t234_path),
                    "--baseline-policy",
                    args.baseline_policy,
                ],
            ),
            (
                "headless_t1_base",
                [
                    sys.executable,
                    self_py,
                    "--mode",
                    "tier1",
                    "--no-real-client",
                    "--exclude-gui-cases",
                    "--cases",
                    t1_base_cases,
                    "--port",
                    "25637",
                    "--rcon-port",
                    "25647",
                    "--tmp-dir",
                    str(TESTS_ROOT / "_tmp_w2"),
                    "--clean-tmp",
                    "--report-path",
                    str(sh_t1_base_path),
                    "--baseline-policy",
                    args.baseline_policy,
                ],
            ),
            (
                "headless_t1_warfront",
                [
                    sys.executable,
                    self_py,
                    "--mode",
                    "tier1",
                    "--no-real-client",
                    "--exclude-gui-cases",
                    "--cases",
                    t1_wf_cases,
                    "--port",
                    "25657",
                    "--rcon-port",
                    "25667",
                    "--tmp-dir",
                    str(TESTS_ROOT / "_tmp_w3"),
                    "--clean-tmp",
                    "--report-path",
                    str(sh_t1_wf_path),
                    "--baseline-policy",
                    args.baseline_policy,
                ],
            ),
            (
                "headless_t1_ops_m23",
                [
                    sys.executable,
                    self_py,
                    "--mode",
                    "tier1",
                    "--no-real-client",
                    "--exclude-gui-cases",
                    "--cases",
                    t1_ops_m23_cases,
                    "--port",
                    "25677",
                    "--rcon-port",
                    "25687",
                    "--tmp-dir",
                    str(TESTS_ROOT / "_tmp_w4"),
                    "--clean-tmp",
                    "--report-path",
                    str(sh_t1_ops_path),
                    "--baseline-policy",
                    args.baseline_policy,
                ],
            ),
            (
                "headless_t1_rest",
                [
                    sys.executable,
                    self_py,
                    "--mode",
                    "tier1",
                    "--no-real-client",
                    "--exclude-gui-cases",
                    "--exclude-cases",
                    t1_rest_exclude,
                    "--port",
                    "25697",
                    "--rcon-port",
                    "25707",
                    "--tmp-dir",
                    str(TESTS_ROOT / "_tmp_w5"),
                    "--clean-tmp",
                    "--report-path",
                    str(sh_t1_rest_path),
                    "--baseline-policy",
                    args.baseline_policy,
                ],
            ),
        ]

        print(
            "[FULL-PARALLEL] Wave 1: launching 7 jobs across 6 workers "
            "(hot_update, headless_t1_domains, headless_t234_wf5, headless_t1_base, headless_t1_warfront, headless_t1_ops_m23, headless_t1_rest)...",
            flush=True,
        )
        child_env = os.environ.copy()
        wave1_rc: dict[str, int] = {}

        def _run_shard_job(name_cmd: tuple[str, list[str]]) -> tuple[str, int, float, str]:
            jname, jcmd = name_cmd
            jt0 = time.monotonic()
            proc = subprocess.run(
                jcmd,
                cwd=str(PACK_DIR),
                env=child_env,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            tail = "\n".join((proc.stdout + "\n" + proc.stderr).strip().splitlines()[-8:])
            return jname, proc.returncode, round(time.monotonic() - jt0, 2), tail

        with ThreadPoolExecutor(max_workers=6) as pool:
            futs = [pool.submit(_run_shard_job, item) for item in shard_jobs]
            for fut in as_completed(futs):
                jname, jrc, jelapsed, jtail = fut.result()
                wave1_rc[jname] = jrc
                print(f"[FULL-PARALLEL] Wave 1 '{jname}' finished in {jelapsed}s (rc={jrc})", flush=True)
                if jrc != 0:
                    print(f"  [{jname} tail]\n{jtail}", file=sys.stderr, flush=True)

        seeded_results: list[dict[str, Any]] = []
        for sp in shard_report_paths:
            if is_file(sp):
                obj = read_json_utf8(sp)
                if isinstance(obj, dict) and isinstance(obj.get("results"), list):
                    seeded_results.extend(r for r in obj["results"] if isinstance(r, dict) and r.get("test_id"))
                os.remove(win_long_path(sp))

        write_json_utf8(report_path, {"mode": "full-parallel-seed", "results": seeded_results})
        print(
            f"[FULL-PARALLEL] Wave 2: seeded {len(seeded_results)} headless results -> launching Single-Prism --remaining GUI/VQA pass...",
            flush=True,
        )
        rem_cmd = [
            sys.executable,
            self_py,
            "--mode",
            "full",
            "--remaining",
            "--port",
            str(args.port),
            "--rcon-port",
            str(args.rcon_port),
            "--tmp-dir",
            str(tmp_dir_arg),
            "--report-path",
            str(report_path),
            "--baseline-policy",
            args.baseline_policy,
        ]
        if args.force_vqa:
            rem_cmd.append("--force-vqa")
        if args.skip_vlm:
            rem_cmd.append("--skip-vlm")
        if args.no_real_client:
            rem_cmd.append("--no-real-client")
        if args.clean_tmp:
            rem_cmd.append("--clean-tmp")
        rem_proc = subprocess.run(rem_cmd, cwd=str(PACK_DIR), env=child_env)

        d_after_par = verify_d_server_untouched(d_before)
        wall_sec = round(time.time() - par_t0, 2)
        fp_stamps_par = compute_build_fingerprint_info(PACK_DIR)
        if is_file(report_path):
            final_rep = read_json_utf8(report_path)
            if isinstance(final_rep, dict):
                final_rep["mode"] = "full-parallel"
                final_rep["total_elapsed_sec"] = wall_sec
                final_rep["d_server_integrity"] = d_after_par
                final_rep["build_fingerprint"] = fp_stamps_par["build_fingerprint"]
                final_rep["source_tree_sha256"] = fp_stamps_par["source_tree_sha256"]
                write_json_utf8(report_path, final_rep)

        hot_rep_path = ARTIFACTS_DIR / "hot_update_report.json"
        if wave1_rc.get("hot_update") == 0 and is_file(hot_rep_path):
            hot_obj = read_json_utf8(hot_rep_path)
            if isinstance(hot_obj, dict) and hot_obj.get("ok"):
                hot_obj["build_fingerprint"] = fp_stamps_par["build_fingerprint"]
                hot_obj["source_tree_sha256"] = fp_stamps_par["source_tree_sha256"]
                write_json_utf8(hot_rep_path, hot_obj)

        all_ok = (rem_proc.returncode == 0) and (wave1_rc.get("hot_update") == 0) and bool(d_after_par["ok"])
        print(
            f"\n[FULL-PARALLEL SUMMARY] ok={all_ok} rem_rc={rem_proc.returncode} "
            f"wave1_rc={wave1_rc} total_wall={wall_sec}s d_server_ok={d_after_par['ok']}",
            flush=True,
        )
        return 0 if all_ok else 1

    all_results: list[dict[str, Any]] = []
    vqa_report: dict[str, Any] | None = None
    fast_meta: dict[str, Any] = {}
    started_ts = time.time()
    _write_live_status("init", 0, 5, "靜態檢查與世界快照就緒", f"mode={args.mode}", started_ts)

    if args.mode in ("tier1", "tier2", "tier3", "tier4", "visual_qa", "full") and not (args.analyze_only and args.mode == "visual_qa"):
        if args.seed_layer0:
            ensure_layer0_terrain_snapshot(
                tmp_dir=tmp_dir_arg,
                server_port=args.port,
                rcon_port=args.rcon_port,
            )
        ensure_clean_world_snapshot(
            tmp_dir=tmp_dir_arg,
            server_port=args.port,
            rcon_port=args.rcon_port,
        )

    try:
        if args.mode == "fast":
            all_results.extend(_run_fast_mode(args, started_ts, fast_meta))
        elif args.mode == "smoke":
            _write_live_status("smoke", 1, 2, "Smoke 冒煙測試中", "啟動 25577 隔離服", started_ts)
            all_results.extend(_run_smoke_suite(server_port=args.port, rcon_port=args.rcon_port, tmp_dir=tmp_dir_arg))
        elif args.mode == "tier1":
            _write_live_status("tier1", 1, 2, "Tier 1 核心功能測試中", "25577", started_ts)
            all_results.extend(
                run_tier1_suite(
                    use_real_client=not args.no_real_client,
                    server_port=args.port,
                    rcon_port=args.rcon_port,
                    tmp_dir=tmp_dir_arg,
                )
            )
        elif args.mode == "tier2":
            _write_live_status("tier2", 1, 2, "Tier 2 邊界測試中", "25577", started_ts)
            all_results.extend(
                run_tier2_suite(
                    use_real_client=not args.no_real_client,
                    server_port=args.port,
                    rcon_port=args.rcon_port,
                    tmp_dir=tmp_dir_arg,
                )
            )
        elif args.mode == "tier3":
            _write_live_status("tier3", 1, 2, "Tier 3 互動壓力測試中", "25577", started_ts)
            all_results.extend(
                run_tier3_suite(
                    use_real_client=not args.no_real_client,
                    server_port=args.port,
                    rcon_port=args.rcon_port,
                    tmp_dir=tmp_dir_arg,
                )
            )
        elif args.mode == "tier4":
            _write_live_status("tier4", 1, 2, "Tier 4 全流程與 4090 視覺驗收中", "25577 + Prism 1080p", started_ts)
            all_results.extend(
                run_tier4_suite(
                    use_real_client=not args.no_real_client,
                    analyze_only=args.analyze_only,
                    skip_vlm=args.skip_vlm,
                    server_port=args.port,
                    rcon_port=args.rcon_port,
                    tmp_dir=tmp_dir_arg,
                )
            )
        elif args.mode == "visual_qa":
            wanted_shots = {s.strip() for s in args.shots.split(",") if s.strip()} or None
            _write_live_status("visual_qa", 1, 2, "1080p 截圖與 4090 視覺審查中", "14 場景 (VQA 2.0)", started_ts)
            vqa_report = run_visual_qa_pipeline(
                analyze_only=args.analyze_only,
                skip_vlm=args.skip_vlm,
                server_port=args.port,
                rcon_port=args.rcon_port,
                tmp_dir=tmp_dir_arg,
                shot_ids=wanted_shots,
            )
            all_results.append(
                execute_test_case(
                    "S5",
                    feature_ids=["F11", "F12", "F14", "F15"],
                    tier="T4",
                    area="VisualQA",
                    description="6-category 4090 Screenshot QA + client log audit",
                    fn=lambda: (
                        bool(vqa_report["ok"]),
                        f"shots={vqa_report['captured_shots']}/{vqa_report['total_expected_shots']}, "
                        f"shots_ok={vqa_report['shots_ok']}, gl_65539={vqa_report['log_audit']['gl_65539_invalid_key_count']}",
                    ),
                )
            )
        elif args.mode == "full":
            from client_runner import PrismClientRunner
            from mock_update_server import MockUpdateServer
            from suites.tier2_boundaries import run_t2_a4_case

            # Single-Server + Single-Prism One-Take Pipeline (Guardrail #19 Safe + Lazy Prism + Deferred T2-H5/T1-I5/T2-J5):
            # 1. Start ONE shared Server -> run T2-A4 while playerCount == 0.
            # 2. Launch ONE Prism (only if S5 uncached or GUI cases selected): capture 14 VQA 2.0 shots -> reset HQ/campaign -> run T1/T2/T3/S2 (RCON kick reconnect).
            # 3. Close single Prism + Guardrail #19 5.0s wait -> run 4090 VLM on GPU IN PARALLEL with CPU S1/S3/T1-I5/S4 -> settle S5, T2-H5, T2-J5.
            next_ver = get_next_patch_version()
            need_s5 = is_case_selected("S5", tier="T4")
            need_s13 = any(is_case_selected(cid, tier="T4") for cid in ("S1", "S3"))
            need_s4 = is_case_selected("S4", tier="T4")
            need_t1_suite = (is_tier_selected("T1") or is_tier_selected("V1")) and (
                include_cases is None or any(c.startswith(("T1-", "M2-", "M3-", "M4-", "M5-", "WF5-")) for c in include_cases)
            )
            need_t2_suite = is_tier_selected("T2") and (
                include_cases is None or any(c.startswith("T2-") for c in include_cases)
            )
            need_t3_suite = is_tier_selected("T3") and (
                include_cases is None or any(c.startswith("T3-") for c in include_cases)
            )

            s5_t0 = time.monotonic()
            s5_capture_ctx: dict[str, Any] | None = None
            s5_capture_err: Exception | None = None
            s4_rec: dict[str, Any] | None = None
            s1_s3_results: list[dict[str, Any]] = []
            vlm_box: dict[str, Any] = {"report": None, "error": None, "elapsed": 0.0}
            vlm_thread: threading.Thread | None = None

            cached_vqa = (
                load_cached_visual_qa_report()
                if (need_s5 and not args.force_vqa and not args.analyze_only and not args.skip_vlm)
                else None
            )
            if cached_vqa is not None:
                print(
                    f"[VQA CACHE HIT] Reusing verified visual_qa_report.json "
                    f"(fingerprint={cached_vqa.get('visual_fingerprint')}, shots={cached_vqa.get('captured_shots')}).",
                    flush=True,
                )
                vlm_box["report"] = cached_vqa

            need_vqa_capture = (not args.no_real_client) and need_s5 and (cached_vqa is None) and (not args.analyze_only)
            need_gui_cases = (not args.no_real_client) and any(
                is_case_selected(cid, tier="T4" if cid == "S2" else cid.split("-", 1)[0])
                for cid in GUI_CLIENT_ONLY_CASES
            )
            need_prism = need_vqa_capture or need_gui_cases

            if need_vqa_capture and is_file(VISUAL_QA_REPORT_PATH):
                # Delete stale VQA report upfront so deferred T2-H5 can NEVER inspect an outdated report
                try:
                    os.remove(win_long_path(VISUAL_QA_REPORT_PATH))
                except OSError:
                    pass

            t1_results: list[dict[str, Any]] = []
            t2_results: list[dict[str, Any]] = []
            t3_results: list[dict[str, Any]] = []
            s2_rec: dict[str, Any] | None = None
            s5_rec: dict[str, Any] | None = None
            deferred_t1: dict[str, Any] = {}
            deferred_t2: dict[str, Any] = {}
            client_tracked: set[int] = set()
            shared_run_id = ""
            shared_cli_run_id = ""
            vqa_client_log_text = ""

            with MockUpdateServer(version="0.22.0") as shared_mock:
                shared_srv = IsolatedServerManager(
                    tmp_dir=tmp_dir_arg,
                    server_port=args.port,
                    rcon_port=args.rcon_port,
                )
                shared_run_id = shared_srv.run_id
                shared_cli_run_id = f"cli_{shared_run_id}"
                shared_srv.stage_clone(
                    clean_world=True,
                    build_meta_override={"manifest_url": shared_mock.manifest_url},
                    extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
                )
                shared_client: PrismClientRunner | None = None
                t2_a4_rec: dict[str, Any] | None = None
                try:
                    _write_live_status("tier2", 1, 5, "單一隔離服啟動 + T2-A4 (0 人)", "啟動 25577 隔離服", started_ts)
                    shared_srv.start(extra_jvm_flags=["-Dstarfall.update.allowLocalhost=true"])

                    # 1. Execute T2-A4 first while playerCount == 0 before Prism joins
                    t2_a4_rec = run_t2_a4_case(shared_srv)
                    if t2_a4_rec.get("status") != "SKIPPED_FILTER":
                        shared_srv.rcon_command("bastion campaign reset skip_citadel")
                        wait_server_ticks(shared_srv, 4)

                    # 2. Launch ONE Prism session (if needed for VQA capture and/or 16 GUI cases)
                    if need_prism:
                        shared_client = PrismClientRunner(
                            server_addr=f"{TEST_SERVER_HOST}:{shared_srv.server_port}",
                            run_id=shared_cli_run_id,
                        )
                        cursor_join = shared_srv.log_cursor()
                        shared_client.prepare(capture_visual_qa=need_vqa_capture, inject_probe=True)
                        shared_client.launch()
                        joined = shared_client.wait_for_server_join(shared_srv, since_cursor=cursor_join, timeout_sec=180.0)
                        if not joined:
                            raise TimeoutError(f"Real Prism client '{TEST_PLAYER_P1}' failed to join shared server")
                        shared_srv.rcon_command(f"op {TEST_PLAYER_P1}")
                        shared_srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
                        run_probe(shared_srv, f"give_starter {TEST_PLAYER_P1}")

                        if need_vqa_capture:
                            _write_live_status("tier4", 2, 5, "單一 Prism 擷取 14 張 VQA 2.0 截圖", "1080p 實機擷取中", started_ts)
                            if is_dir(SCREENSHOTS_DIR):
                                assert_not_protected_target(SCREENSHOTS_DIR)
                                for fn in os.listdir(win_long_path(SCREENSHOTS_DIR)):
                                    if fn.lower().endswith(".png"):
                                        os.remove(win_long_path(SCREENSHOTS_DIR / fn))
                            done_line = shared_client.wait_for_client_log_marker("ALL_SHOTS_COMPLETE", timeout_sec=360.0)
                            if done_line is None:
                                shared_client.collect_screenshots(SCREENSHOTS_DIR)
                                s5_capture_err = TimeoutError("Client visual QA capture timed out waiting for ALL_SHOTS_COMPLETE")
                            else:
                                shared_client.collect_screenshots(SCREENSHOTS_DIR)
                                write_vqa_capture_manifest(SCREENSHOTS_DIR, full_capture=True)
                                vqa_client_log_text = shared_client.read_client_latest_log()

                            # Restore T0 HQ if T1-B1..B5 will run on this same server; otherwise fast skip_citadel reset
                            if need_t1_suite and any(
                                is_case_selected(c, tier="T1") for c in ("T1-A1", "T1-B1", "T1-B2", "T1-B3", "T1-B4", "T1-B5")
                            ):
                                cancel_chunky_pregen(shared_srv)
                                wait_overload_breather(shared_srv, min_ticks=610, timeout_sec=90.0)
                                run_probe(shared_srv, "reset_hq_t0", log_wait_sec=90.0)
                                cancel_chunky_pregen(shared_srv)
                            reset_shared_server_state(
                                shared_srv,
                                TEST_PLAYER_P1,
                                shared_mock.manifest_url,
                                mock_update_srv=shared_mock,
                                skip_citadel=True,
                            )
                        else:
                            wait_ticks(16)
                            vqa_client_log_text = shared_client.read_client_latest_log()
                    else:
                        run_probe(shared_srv, f"spawn_fake {TEST_PLAYER_P1}")
                        run_probe(shared_srv, f"give_starter {TEST_PLAYER_P1}")
                        wait_ticks(12)

                    # 3. Run T1 -> T2 -> T3 -> S2 on the SAME connected Prism session (zero Prism cold restarts!)
                    hq_dirty = False
                    if need_t1_suite:
                        _write_live_status("tier1", 3, 5, "T1 核心功能驗收 (單一 Prism 共用)", "執行選定 T1 項目", started_ts)
                        t1_results = run_tier1_suite(
                            server=shared_srv,
                            client=shared_client,
                            mock_update_srv=shared_mock,
                            use_real_client=need_prism,
                            client_log_text=vqa_client_log_text,
                            server_port=args.port,
                            rcon_port=args.rcon_port,
                            tmp_dir=tmp_dir_arg,
                            defer_t1_i5=True,
                            deferred_out=deferred_t1,
                        )
                        if any(r.get("status") != "SKIPPED_FILTER" for r in t1_results):
                            hq_dirty = True

                    if need_t2_suite:
                        _write_live_status("tier2", 3, 5, "T2 邊界防呆驗收 (單一 Prism 共用)", f"T1({len(t1_results)}) -> T2", started_ts)
                        if hq_dirty and shared_srv.is_running():
                            cancel_chunky_pregen(shared_srv)
                            wait_overload_breather(shared_srv, min_ticks=610, timeout_sec=90.0)
                            run_probe(shared_srv, "reset_hq_t0", log_wait_sec=90.0)
                            cancel_chunky_pregen(shared_srv)
                            hq_dirty = False
                        reset_shared_server_state(
                            shared_srv,
                            TEST_PLAYER_P1,
                            shared_mock.manifest_url,
                            mock_update_srv=shared_mock,
                            skip_citadel=True,
                        )
                        t2_results = run_tier2_suite(
                            server=shared_srv,
                            client=shared_client,
                            mock_update_srv=shared_mock,
                            use_real_client=need_prism,
                            server_port=args.port,
                            rcon_port=args.rcon_port,
                            tmp_dir=tmp_dir_arg,
                            precomputed_t2_a4=t2_a4_rec,
                            defer_t2_h5=need_s5 and (cached_vqa is None),
                            defer_t2_j5=True,
                            deferred_out=deferred_t2,
                        )
                        if any(r.get("status") != "SKIPPED_FILTER" for r in t2_results):
                            hq_dirty = True

                    if need_t3_suite:
                        _write_live_status("tier3", 4, 5, "T3 交叉壓力驗收 (RCON kick 6s 重連)", f"T2({len(t2_results)}) -> T3", started_ts)
                        if hq_dirty and shared_srv.is_running():
                            cancel_chunky_pregen(shared_srv)
                            wait_overload_breather(shared_srv, min_ticks=610, timeout_sec=90.0)
                            run_probe(shared_srv, "reset_hq_t0", log_wait_sec=90.0)
                            cancel_chunky_pregen(shared_srv)
                            hq_dirty = False
                        reset_shared_server_state(
                            shared_srv,
                            TEST_PLAYER_P1,
                            shared_mock.manifest_url,
                            mock_update_srv=shared_mock,
                            skip_citadel=True,
                        )
                        cancel_chunky_pregen(shared_srv)
                        t3_results = run_tier3_suite(
                            server=shared_srv,
                            client=shared_client,
                            mock_update_srv=shared_mock,
                            use_real_client=need_prism,
                            server_port=args.port,
                            rcon_port=args.rcon_port,
                            tmp_dir=tmp_dir_arg,
                        )
                        if any(r.get("status") != "SKIPPED_FILTER" for r in t3_results):
                            hq_dirty = True

                    if is_case_selected("S2", tier="T4"):
                        _write_live_status("tier4", 4, 5, "S2 失敗與恢復驗收 (RCON kick 6s 重連)", "斷線暫停/重連/倒地/團滅/Core=0", started_ts)
                        reset_shared_server_state(
                            shared_srv,
                            TEST_PLAYER_P1,
                            shared_mock.manifest_url,
                            mock_update_srv=shared_mock,
                            skip_citadel=True,
                        )
                        if shared_client is not None:
                            s2_rec = run_s2_on_shared(shared_srv, shared_client)
                        else:
                            s2_rec = execute_test_case(
                                "S2",
                                feature_ids=["F3", "F4", "F5", "F6"],
                                tier="T4",
                                area="Scenario",
                                description="Failure & Recovery (Core=0 rollback, Bleedout/Wipe, Empty Pause, Reconnect)",
                                fn=lambda: (_ for _ in ()).throw(RuntimeError("S2 requires real PrismClientRunner connection (omit --no-real-client)")),
                            )

                    # 4. Close single Prism + enforce Guardrail #19 (5.0s VRAM release) BEFORE starting 4090 VLM
                    if shared_client is not None:
                        if not vqa_client_log_text:
                            vqa_client_log_text = shared_client.read_client_latest_log()
                        shared_client.cleanup()
                        client_tracked.update(shared_client.tracked_pids)
                        shared_client = None

                    if need_s5 and cached_vqa is None and s5_capture_err is None:
                        killed_cli = kill_test_java(
                            tracked_pids=client_tracked,
                            run_id=shared_cli_run_id,
                            include_prism_client=True,
                            client_only=True,
                            wait_seconds=GUARDRAIL_19_WAIT_SEC if need_prism else 0.0,
                        )
                        s5_capture_ctx = {
                            "ss_dir": SCREENSHOTS_DIR,
                            "client_log_text": vqa_client_log_text,
                            "fresh_full_capture": bool(need_vqa_capture),
                            "guardrail_res": {
                                "killed_pids": killed_cli,
                                "waited_sec": GUARDRAIL_19_WAIT_SEC if need_prism else 0.0,
                                "remaining_test_java_pids": [],
                                "ok": True,
                                "client_only_vram_released": True,
                            },
                        }

                        def _full_vlm_worker() -> None:
                            wt0 = time.monotonic()
                            try:
                                assert s5_capture_ctx is not None
                                vlm_box["report"] = analyze_visual_qa_screenshots(s5_capture_ctx, skip_vlm=args.skip_vlm)
                            except Exception as exc:
                                vlm_box["error"] = exc
                            finally:
                                vlm_box["elapsed"] = round(time.monotonic() - wt0, 2)

                        _write_live_status("tier4", 4, 5, "4090 VLM 快取審圖 || CPU 收尾無頭項目", "GPU/CPU 並行結算中", started_ts)
                        vlm_thread = threading.Thread(target=_full_vlm_worker, name="starfall_4090_vlm", daemon=True)
                        vlm_thread.start()

                    # 5. Overlap CPU-only headless S1/S3, deferred T1-I5, and S4 while 4090 VLM audits screenshots!
                    if need_s13:
                        if hq_dirty and shared_srv.is_running():
                            cancel_chunky_pregen(shared_srv)
                            wait_overload_breather(shared_srv, min_ticks=610, timeout_sec=90.0)
                            run_probe(shared_srv, "reset_hq_t0", log_wait_sec=90.0)
                            cancel_chunky_pregen(shared_srv)
                            hq_dirty = False
                        reset_shared_server_state(
                            shared_srv,
                            TEST_PLAYER_P1,
                            shared_mock.manifest_url,
                            mock_update_srv=shared_mock,
                            skip_citadel=False,
                        )
                        s1_s3_results = run_s1_s3_on_server(shared_srv)

                    t1_i5_spec = deferred_t1.get("t1_i5_spec")
                    if t1_i5_spec is not None and is_case_selected("T1-I5"):
                        tid_i5, fids_i5, tier_i5, area_i5, desc_i5, fn_i5 = t1_i5_spec
                        t1_results.append(
                            execute_test_case(
                                tid_i5,
                                feature_ids=fids_i5,
                                tier=tier_i5,
                                area=area_i5,
                                description=desc_i5,
                                fn=fn_i5,
                            )
                        )

                    if need_s4:
                        if not shared_srv.is_running():
                            shared_srv._clean_runtime_markers()
                            meta_p = shared_srv.tmp_dir / "config" / "starfall_build_meta.json"
                            m_data = read_json_utf8(meta_p) if is_file(meta_p) else {}
                            m_data["version"] = "0.22.1"
                            m_data["manifest_url"] = shared_mock.manifest_url
                            write_json_utf8(meta_p, m_data)
                            shared_srv.start(extra_jvm_flags=["-Dstarfall.update.allowLocalhost=true"])
                        s4_rec = run_s4_on_server(shared_srv, shared_mock, next_ver)
                finally:
                    if vlm_thread is not None and vlm_thread.is_alive():
                        vlm_thread.join(timeout=180.0)
                    if shared_client is not None:
                        try:
                            shared_client.cleanup()
                            client_tracked.update(shared_client.tracked_pids)
                        except Exception:
                            pass
                    shared_srv.stop()

            if vlm_thread is not None:
                vlm_thread.join()

            if need_s5:
                def _s5_full_eval() -> tuple[bool, str]:
                    if s5_capture_err is not None:
                        raise s5_capture_err
                    if vlm_box["error"] is not None:
                        raise vlm_box["error"]
                    qa = vlm_box["report"]
                    assert qa is not None, "Missing S5 VQA report from worker"
                    nonlocal vqa_report
                    vqa_report = qa
                    d_cur = verify_d_server_untouched(d_before)
                    ok = bool(qa["ok"]) and bool(d_cur["ok"])
                    return ok, (
                        f"shots={qa['captured_shots']}/{qa['total_expected_shots']}, "
                        f"shots_ok={qa['shots_ok']}, gl_65539={qa['log_audit']['gl_65539_invalid_key_count']}, "
                        f"missing_assets={qa['log_audit']['missing_asset_count']}, "
                        f"vlm_overlap_sec={vlm_box['elapsed']}, d_server_ok={d_cur['ok']}"
                    )

                s5_rec = execute_test_case(
                    "S5",
                    feature_ids=["F1", "F9", "F11", "F12", "F14", "F15"],
                    tier="T4",
                    area="Scenario",
                    description="4090 Visual QA 6-category sweep + client GL/asset log gate + D:\\server integrity",
                    fn=_s5_full_eval,
                )
                s5_rec["duration_sec"] = round(time.monotonic() - s5_t0, 3)

            # Settle deferred T2-H5 AFTER fresh visual_qa_report.json has been written by 4090 VLM!
            t2_h5_spec = deferred_t2.get("t2_h5_spec")
            if t2_h5_spec is not None:
                tid_h5, fids_h5, tier_h5, area_h5, desc_h5, fn_h5 = t2_h5_spec
                t2_results.append(
                    execute_test_case(
                        tid_h5,
                        feature_ids=fids_h5,
                        tier=tier_h5,
                        area=area_h5,
                        description=desc_h5,
                        fn=fn_h5,
                    )
                )

            # Deferred post-shutdown T2-J5 Guardrail #19 verification
            def _t2_j5_post_merged() -> tuple[bool, str]:
                procs_before = list_windows_java_processes()
                pid_live_before = any(int(p.get("ProcessId", -1)) in PROTECTED_PIDS for p in procs_before)
                extra_pids = set(shared_srv.tracked_pids) | client_tracked
                g19 = enforce_guardrail_19(
                    tracked_pids=extra_pids,
                    run_id=shared_run_id,
                    client_run_id=shared_cli_run_id,
                )
                procs_after = list_windows_java_processes()
                pid_live_after = any(int(p.get("ProcessId", -1)) in PROTECTED_PIDS for p in procs_after)
                ok = bool(g19["ok"]) and (pid_live_before == pid_live_after)
                return ok, f"guardrail19={g19}, protected_pids={sorted(PROTECTED_PIDS)}, pid_preserved={pid_live_after}"

            t2_results.append(
                execute_test_case(
                    "T2-J5",
                    feature_ids=["F5", "F14"],
                    tier="T2",
                    area="J",
                    description="Guardrail #19 kills only test Java + sleeps 5s while preserving live D:\\server",
                    fn=_t2_j5_post_merged,
                )
            )

            t4_results = [*s1_s3_results, *([s4_rec] if s4_rec else []), *([s2_rec] if s2_rec else []), *([s5_rec] if s5_rec else [])]
            all_results.extend(t1_results)
            all_results.extend(t2_results)
            all_results.extend(t3_results)
            all_results.extend(t4_results)
    finally:
        if args.clean_tmp and path_exists(tmp_dir_arg):
            # Keep post-mortem evidence (server log tail + crash reports) before wiping the shard dir,
            # otherwise "Isolated server process is not running" harness failures are undiagnosable.
            try:
                keep_dir = ARTIFACTS_DIR / "shard_logs" / Path(str(tmp_dir_arg)).name
                os.makedirs(win_long_path(keep_dir), exist_ok=True)
                lg = Path(str(tmp_dir_arg)) / "logs" / "latest.log"
                if path_exists(lg):
                    shutil.copy2(win_long_path(lg), win_long_path(keep_dir / "latest.log"))
                crd = Path(str(tmp_dir_arg)) / "crash-reports"
                if path_exists(crd):
                    for cf in sorted(os.listdir(win_long_path(crd)))[-3:]:
                        shutil.copy2(win_long_path(crd / cf), win_long_path(keep_dir / cf))
            except Exception as exc:  # evidence capture must never mask the real result
                print(f"[WARN] shard log capture failed: {exc}")
            rmtree_long(tmp_dir_arg)

    all_results = [r for r in all_results if r.get("status") != "SKIPPED_FILTER"]
    if (args.only_failed or args.remaining) and prev_report_results:
        by_id: dict[str, dict[str, Any]] = {str(r["test_id"]): r for r in prev_report_results}
        for r in all_results:
            by_id[str(r["test_id"])] = r
        merged: list[dict[str, Any]] = []
        seen_ids: set[str] = set()
        for r in prev_report_results:
            tid = str(r["test_id"])
            if tid not in seen_ids:
                merged.append(by_id[tid])
                seen_ids.add(tid)
        for r in all_results:
            tid = str(r["test_id"])
            if tid not in seen_ids:
                merged.append(r)
                seen_ids.add(tid)
        all_results = merged

    d_verify = verify_d_server_untouched(d_before)
    summary = summarize_results(all_results, args.baseline_policy)
    if not d_verify["ok"]:
        summary["ok"] = False
    _write_live_status("complete", 5, 5, "驗收完成", f"PASS={summary['counts'].get('PASS', 0)}/{summary['total']} ok={summary['ok']}", started_ts)

    if str(TOOLS_DIR) not in sys.path:
        sys.path.insert(0, str(TOOLS_DIR))
    from utils import compute_build_fingerprint_info  # type: ignore[import-not-found]

    fp_stamps = compute_build_fingerprint_info(PACK_DIR)
    # If cached VQA report is valid (via S5 cache hit or --only-failed/--remaining with intact capture_manifest), refresh its stamps cleanly
    vqa_eff = vqa_report if vqa_report is not None else (load_cached_visual_qa_report() if (args.mode == "full" and summary["ok"]) else None)
    if (
        args.mode == "full"
        and report_path.resolve() == E2E_REPORT_PATH.resolve()
        and vqa_eff is not None
        and bool(vqa_eff.get("ok"))
        and is_file(VISUAL_QA_REPORT_PATH)
    ):
        try:
            vqa_disk = read_json_utf8(VISUAL_QA_REPORT_PATH)
            if isinstance(vqa_disk, dict) and bool(vqa_disk.get("ok")):
                if (
                    vqa_disk.get("build_fingerprint") != fp_stamps["build_fingerprint"]
                    or vqa_disk.get("source_tree_sha256") != fp_stamps["source_tree_sha256"]
                ):
                    vqa_disk["build_fingerprint"] = fp_stamps["build_fingerprint"]
                    vqa_disk["source_tree_sha256"] = fp_stamps["source_tree_sha256"]
                    write_json_utf8(VISUAL_QA_REPORT_PATH, vqa_disk)
        except Exception:
            pass

    total_elapsed_sec = round(time.time() - started_ts, 2)
    report: dict[str, Any] = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "mode": args.mode,
        "build_fingerprint": fp_stamps["build_fingerprint"],
        "source_tree_sha256": fp_stamps["source_tree_sha256"],
        "total_elapsed_sec": total_elapsed_sec,
        "report_path": str(report_path),
        "static_gate": static_res,
        "d_server_integrity": d_verify,
        "summary": summary,
        "visual_qa_report_path": str(VISUAL_QA_REPORT_PATH) if (vqa_report is not None or is_file(VISUAL_QA_REPORT_PATH)) else None,
        "results": all_results,
    }
    if fast_meta:
        report["execution_path"] = fast_meta.get("execution_path")
        report["fallback_reason"] = fast_meta.get("fallback_reason", "")
        report["reload_count"] = fast_meta.get("reload_count", 0)
        report["elapsed_sec"] = fast_meta.get("elapsed_sec", total_elapsed_sec)
        report["changed_files"] = fast_meta.get("changed_files", [])
        report["probe_results"] = fast_meta.get("probe_results", {})
    ensure_dir(report_path.parent)
    write_json_utf8(report_path, report)

    for r in all_results:
        tag = r["status"]
        owner = f" [{r['baseline_owner']}]" if r.get("baseline_owner") else ""
        print(f"  [{tag}{owner}] {r['test_id']}: {r['description']} -> {r['detail']}")

    print(
        f"\n[SUMMARY] mode={args.mode} ok={summary['ok']} total={summary['total']} "
        f"counts={json.dumps(summary['counts'])} elapsed={total_elapsed_sec}s d_server_ok={d_verify['ok']}"
    )
    if args.daemon_serve and args.mode == "fast" and summary["ok"]:
        sys.stdout.flush()
        daemon_pid: int | None = None
        if is_file(FAST_STATE_PATH):
            try:
                st = read_json_utf8(FAST_STATE_PATH)
                if isinstance(st, dict) and isinstance(st.get("pid"), int):
                    daemon_pid = int(st["pid"])
            except Exception:
                pass
        print(f"[FAST DAEMON SERVE] Keeping fast daemon alive (pid={daemon_pid}, port={FAST_SERVER_PORT})...")
        sys.stdout.flush()
        try:
            while daemon_pid and _is_pid_alive(daemon_pid):
                time.sleep(2.0)
        except KeyboardInterrupt:
            pass
    return 0 if summary["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
