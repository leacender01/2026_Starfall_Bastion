r"""Hot-update E2E (v0.75): in-game hot update success + automatic rollback on an isolated server.

Flow (no RCON on the live server; this drives an isolated tests_e2e/_tmp_hot_server only):
  1. Clone 03_instance/server, point build meta at a localhost mock manifest, add a marker script
     (version "pre") and a stale script that the release no longer ships.
  2. Release A (hot): marker -> "A", stale script dropped. `/bastion update check` -> staging ->
     30 s announcement -> apply -> /reload -> Java verifies "Loaded N/N ... 0 errors".
     Expect: marker A loaded with persistentData kept, meta version A, stale pruned, backup written.
  3. Release B (hot, broken): marker -> syntax error. Expect: rollback to A, meta version A,
     hot_blocked_<B> written, scripts reloaded clean, and no second hot attempt (cold fallback).
Writes artifacts/hot_update_report.json. Exit 0 only when every check passes.
"""

from __future__ import annotations

import argparse
import io
import json
import re
import sys
import time
import zipfile
from pathlib import Path
from typing import Any, Callable

HERE = Path(__file__).resolve().parent
PACK = HERE.parent
for _p in (str(HERE), str(PACK / "tools")):
    if _p not in sys.path:
        sys.path.insert(0, _p)

from config import ARTIFACTS_DIR, TESTS_E2E_DIR  # noqa: E402
from mock_update_server import MockUpdateServer  # noqa: E402
from safety import rmtree_long, snapshot_d_server, verify_d_server_untouched  # noqa: E402
from server_manager import IsolatedServerManager  # noqa: E402
from update_classes import NEOFORGE_VERSION, compute_server_update_info  # noqa: E402
from utils import compute_build_fingerprint_info, read_json_utf8, win_long_path, write_json_utf8  # noqa: E402

HOT_TMP_DIR = TESTS_E2E_DIR / "_tmp_hot_server"
HOT_PORT, HOT_RCON = 25579, 25589
MARKER = "zz_hot_e2e_marker.js"
STALE = "zz_hot_e2e_stale.js"
SCRIPTS_REL = "kubejs/server_scripts/"


def marker_js(tag: str, *, countdown_sec: int = 2) -> str:
    # Logs once on the first server tick after (re)load, proving the new script runs, persistentData
    # written at startup survived the hot /reload, and ALL _SB_TERMINAL_HANDLERS & _SB_HOOKS rebound cleanly.
    cd_line = (
        f"  event.server.persistentData.putInt(\"sb_test_hot_countdown_sec\", {int(countdown_sec)});\n"
        if countdown_sec > 0
        else ""
    )
    return (
        "// HOT_E2E marker (tests_e2e/scenario_hot_update.py)\n"
        "try {\n"
        "  if (typeof _sb_bootPregenState === \"object\" && _sb_bootPregenState) {\n"
        "    _sb_bootPregenState.done = true;\n"
        "  }\n"
        "} catch (_eHotPg0) {}\n"
        "ServerEvents.loaded(event => {\n"
        "  event.server.persistentData.putString(\"sb_test_hot_keep\", \"kept\");\n"
        + cd_line
        + "  try {\n"
        "    if (typeof _sb_bootPregenState === \"object\" && _sb_bootPregenState) {\n"
        "      _sb_bootPregenState.done = true;\n"
        "    }\n"
        "    event.server.runCommandSilent(\"chunky cancel\");\n"
        "    event.server.runCommandSilent(\"chunky confirm\");\n"
        "  } catch (_eHotPg1) {}\n"
        "});\n"
        "var _sb_hotE2eLogged = false;\n"
        "ServerEvents.tick(event => {\n"
        "  try {\n"
        "    if (typeof _sb_bootPregenState === \"object\" && _sb_bootPregenState) {\n"
        "      _sb_bootPregenState.done = true;\n"
        "    }\n"
        "  } catch (_eHotPg2) {}\n"
        + cd_line
        + "  if (_sb_hotE2eLogged) return;\n"
        "  _sb_hotE2eLogged = true;\n"
        "  let _tCnt = (typeof _SB_TERMINAL_HANDLERS === \"object\" && _SB_TERMINAL_HANDLERS) ? Object.keys(_SB_TERMINAL_HANDLERS).length : -1;\n"
        "  let _rCnt = (typeof _SB_HOOKS === \"object\" && _SB_HOOKS && Array.isArray(_SB_HOOKS.buildRoadSegment)) ? _SB_HOOKS.buildRoadSegment.length : -1;\n"
        "  let _pCnt = (typeof _SB_HOOKS === \"object\" && _SB_HOOKS && Array.isArray(_SB_HOOKS.playerTick)) ? _SB_HOOKS.playerTick.length : -1;\n"
        f"  console.info(\"[HOT_E2E] loaded v={tag} keep=\" + event.server.persistentData.getString(\"sb_test_hot_keep\") + \" terms=\" + _tCnt + \" roadHooks=\" + _rCnt + \" playerHooks=\" + _pCnt);\n"
        "});\n"
    )


BROKEN_JS = "// HOT_E2E broken release\nfunction (this is not javascript {\n"


def trigger_check(srv: IsolatedServerManager, since: int, attempts: int = 4) -> bool:
    """`/bastion update check` until Java logs a staged hot update (a check already in flight drops the request)."""
    for _ in range(attempts):
        srv.rcon_command("bastion update check")
        if srv.wait_for_log(r"hot update staged", timeout=12.0, since_cursor=since):
            return True
    return False


def build_release(
    base_files: dict[str, dict[str, str]],
    base_meta: dict[str, Any],
    version: str,
    changed: dict[str, str],
    removed: set[str],
    port: int,
    mock: MockUpdateServer,
) -> str:
    """Return manifest JSON for a hot release; serves the zip (changed files + new meta) via mock."""
    import hashlib

    files = {k: dict(v) for k, v in base_files.items() if k not in removed}
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel, text in changed.items():
            data = text.encode("utf-8")
            files[rel] = {"sha256": hashlib.sha256(data).hexdigest(), "class": "hot"}
            zf.writestr(rel, data)
        meta = {k: v for k, v in base_meta.items() if k != "_mods"}
        meta["version"] = version
        zf.writestr("config/starfall_build_meta.json", json.dumps(meta, ensure_ascii=False, indent=2))
    zip_sha = mock.set_zip(buf.getvalue())
    manifest = {
        "version": version,
        "minecraft_version": "1.21.1",
        "client_mods_fingerprint": base_meta.get("client_mods_fingerprint", ""),
        "client_fingerprint": base_meta.get("client_fingerprint", "") or "e2e_client_fp",
        "server_cold_fingerprint": base_meta["server_cold_fingerprint"],
        "server_hot_fingerprint": "e2e",
        "hot_prune_dirs": ["kubejs/server_scripts", "kubejs/data"],
        "server_mod_filenames": base_meta["_mods"],
        "server_files": files,
        "overrides_server": {"url": f"http://127.0.0.1:{port}/overrides_server.zip", "sha256": zip_sha},
        "mods": [],
    }
    return json.dumps(manifest, ensure_ascii=False)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--keep", action="store_true", help="leave _tmp_hot_server for inspection")
    ap.add_argument("--real-countdown", action="store_true", help="use production 30s hot countdown instead of 2s test override")
    args = ap.parse_args(argv)
    cd_sec = 0 if args.real_countdown else 2

    t0 = time.monotonic()
    checks: list[dict[str, Any]] = []

    def check(cid: str, desc: str, fn: Callable[[], tuple[bool, str]]) -> bool:
        try:
            ok, detail = fn()
        except Exception as exc:  # noqa: BLE001
            ok, detail = False, f"exception: {exc!r}"
        checks.append({"id": cid, "desc": desc, "ok": bool(ok), "detail": detail})
        print(f"  [{'PASS' if ok else 'FAIL'}] {cid}: {desc} -> {detail}", flush=True)
        return bool(ok)

    d_before = snapshot_d_server()
    srv = IsolatedServerManager(tmp_dir=HOT_TMP_DIR, server_port=HOT_PORT, rcon_port=HOT_RCON)
    with MockUpdateServer(version="0.0.0") as mock:
        srv.stage_clone(
            clean_world=True,
            build_meta_override={"manifest_url": mock.manifest_url},
            extra_server_scripts={MARKER: marker_js("pre", countdown_sec=cd_sec), STALE: "// HOT_E2E stale script (must be pruned)\n"},
        )
        meta_path = HOT_TMP_DIR / "config" / "starfall_build_meta.json"
        for leftover in ("_hot_backups", "_hot_staging", "tools"):
            rmtree_long(HOT_TMP_DIR / leftover)
        base_meta = read_json_utf8(meta_path)
        from_ver = str(base_meta.get("version") or "0.0.0")
        major, minor, patch = (from_ver.split(".") + ["0", "0", "0"])[:3]
        ver_a = f"{major}.{minor}.{int(patch) + 50}"
        ver_b = f"{major}.{minor}.{int(patch) + 51}"

        info = compute_server_update_info(HOT_TMP_DIR, PACK, NEOFORGE_VERSION)
        check(
            "H0",
            "clone cold fingerprint equals build meta (deterministic fingerprints)",
            lambda: (
                info["server_cold_fingerprint"] == base_meta.get("server_cold_fingerprint"),
                f"computed={info['server_cold_fingerprint'][:12]} meta={str(base_meta.get('server_cold_fingerprint'))[:12]}",
            ),
        )
        base_meta["_mods"] = info["server_mod_filenames"]
        base_files = info["server_files"]

        manifest_a = build_release(
            base_files, base_meta, ver_a,
            {SCRIPTS_REL + MARKER: marker_js("A", countdown_sec=cd_sec)}, {SCRIPTS_REL + STALE}, mock.port, mock,
        )
        mock.configure(raw_body=manifest_a)

        try:
            srv.start(extra_jvm_flags=["-Dstarfall.update.allowLocalhost=true"])
            srv.rcon_command("time set 1000")
            # The startup check (tick 200) may already start release A; the manual check is idempotent.
            trigger_check(srv, 0)
            done = srv.wait_for_log(r"熱更新完成|熱更新失敗|Hot update not possible", timeout=150.0, since_cursor=0)
            time.sleep(3)  # first tick of the reloaded scripts writes the marker line
            log_txt = srv.read_latest_log()
            check("H1", "release A applied hot (no restart)", lambda: (bool(done and "熱更新完成" in done), str(done)[:200]))
            check(
                "H2",
                "new marker script active and persistentData kept across /reload",
                lambda: ("[HOT_E2E] loaded v=A keep=kept" in log_txt, "marker A line present" if "v=A" in log_txt else "no v=A line"),
            )
            m_hooks_a = re.search(r"\[HOT_E2E\] loaded v=A keep=kept terms=(\d+) roadHooks=(\d+) playerHooks=(\d+)", log_txt)
            check(
                "H2b",
                "all 20 _SB_TERMINAL_HANDLERS and _SB_HOOKS rebound idempotently across /reload",
                lambda: (
                    bool(m_hooks_a and int(m_hooks_a.group(1)) >= 20 and int(m_hooks_a.group(2)) >= 1 and int(m_hooks_a.group(3)) >= 1),
                    m_hooks_a.group(0) if m_hooks_a else "missing hook telemetry line",
                ),
            )
            meta_now = read_json_utf8(meta_path)
            check("H3", "build meta bumped to A", lambda: (meta_now.get("version") == ver_a, f"version={meta_now.get('version')}"))
            stale_p = HOT_TMP_DIR / "kubejs" / "server_scripts" / STALE
            check("H4", "stale server script pruned", lambda: (not stale_p.exists(), f"exists={stale_p.exists()}"))
            last_p = HOT_TMP_DIR / "_hot_backups" / "LAST"
            check(
                "H5",
                "backup recorded with change list",
                lambda: (
                    last_p.exists() and (HOT_TMP_DIR / "_hot_backups" / last_p.read_text(encoding="utf-8").strip() / "changes.json").exists(),
                    last_p.read_text(encoding="utf-8").strip() if last_p.exists() else "no LAST",
                ),
            )

            # ---- Release B: broken script -> rollback
            info_b = compute_server_update_info(HOT_TMP_DIR, PACK, NEOFORGE_VERSION)
            meta_a = read_json_utf8(meta_path)
            manifest_b = build_release(
                info_b["server_files"], {**meta_a, "_mods": base_meta["_mods"]}, ver_b,
                {SCRIPTS_REL + MARKER: BROKEN_JS}, set(), mock.port, mock,
            )
            mock.configure(raw_body=manifest_b)
            cur_b = srv.log_cursor()
            trigger_check(srv, cur_b)
            fail_line = srv.wait_for_log(r"熱更新失敗|熱更新完成", timeout=150.0, since_cursor=cur_b)
            check("H6", "broken release B detected", lambda: (bool(fail_line and "熱更新失敗" in fail_line), str(fail_line)[:200]))
            reloaded = srv.wait_for_log(r"\[HOT_E2E\] loaded v=A", timeout=60.0, since_cursor=cur_b)
            m_hooks_rb = re.search(r"terms=(\d+) roadHooks=(\d+) playerHooks=(\d+)", str(reloaded or ""))
            meta_rb = read_json_utf8(meta_path)
            marker_txt = (HOT_TMP_DIR / "kubejs" / "server_scripts" / MARKER).read_text(encoding="utf-8")
            check(
                "H7",
                "rolled back to A (meta, marker script, clean reload, hooks rebound)",
                lambda: (
                    meta_rb.get("version") == ver_a
                    and "v=A" in marker_txt
                    and bool(reloaded)
                    and bool(m_hooks_rb and int(m_hooks_rb.group(1)) >= 20 and int(m_hooks_rb.group(2)) >= 1 and int(m_hooks_rb.group(3)) >= 1),
                    f"meta={meta_rb.get('version')} marker_A={'v=A' in marker_txt} reloaded={str(reloaded)[-90:] if reloaded else False}",
                ),
            )
            blocked = HOT_TMP_DIR / "_hot_backups" / f"hot_blocked_{ver_b}"
            check("H8", "release B blocked from hot (next attempt is a restart update)", lambda: (blocked.exists(), f"exists={blocked.exists()}"))
            time.sleep(8)
            restaged = [ln for ln in srv.get_logs_since(cur_b) if "hot update staged" in ln]
            check("H9", "exactly one hot attempt for B (none after rollback)", lambda: (len(restaged) == 1, f"staged_lines={len(restaged)}"))
        finally:
            srv.stop()

    d_after = verify_d_server_untouched(d_before)
    check("H10", "D:\\server untouched", lambda: (bool(d_after["ok"]), "; ".join(d_after.get("diffs", [])[:3]) or "clean"))

    ok = all(c["ok"] for c in checks)
    fp_stamps = compute_build_fingerprint_info(PACK)
    report = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "ok": ok,
        "build_fingerprint": fp_stamps["build_fingerprint"],
        "source_tree_sha256": fp_stamps["source_tree_sha256"],
        "elapsed_sec": round(time.monotonic() - t0, 1),
        "checks": checks,
    }
    write_json_utf8(ARTIFACTS_DIR / "hot_update_report.json", report)
    print(f"[SUMMARY] hot_update ok={ok} passed={sum(c['ok'] for c in checks)}/{len(checks)} elapsed={report['elapsed_sec']}s")
    if not args.keep:
        import shutil

        shutil.rmtree(win_long_path(HOT_TMP_DIR / "world"), ignore_errors=True)
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
