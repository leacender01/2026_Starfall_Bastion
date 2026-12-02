"""CLI runner for Starfall Bastion isolated E2E test suite & 4090 visual QA."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
import sys
import time
from pathlib import Path
from typing import Any, Sequence

TESTS_ROOT = Path(__file__).resolve().parent
if str(TESTS_ROOT) not in sys.path:
    sys.path.insert(0, str(TESTS_ROOT))

from config import (
    ARTIFACTS_DIR,
    E2E_REPORT_PATH,
    TEST_PLAYER_P1,
    TEST_RCON_PORT,
    TEST_SERVER_PORT,
    TMP_SERVER_DIR,
    VISUAL_QA_REPORT_PATH,
)
from probe_bridge import PROBE_SRV_FILENAME, build_server_probe_js, run_probe
from safety import (
    ensure_dir,
    is_file,
    path_exists,
    rmtree_long,
    run_static_gate,
    snapshot_d_server,
    verify_d_server_untouched,
    write_json_utf8,
)
from server_manager import IsolatedServerManager, ensure_clean_world_snapshot
from suites import execute_test_case, wait_ticks
from suites.tier1_features import run_tier1_suite
from suites.tier2_boundaries import run_tier2_suite
from suites.tier3_pairwise import run_tier3_suite
from suites.tier4_scenarios import run_tier4_suite
from visual_qa import run_visual_qa_pipeline


def _configure_utf8() -> None:
    for stream in (sys.stdout, sys.stderr):
        reconf = getattr(stream, "reconfigure", None)
        if callable(reconf):
            reconf(encoding="utf-8", errors="replace")


def _write_live_status(phase: str, step_idx: int, step_total: int, label: str, detail: str, started_ts: float) -> None:
    try:
        ensure_dir(ARTIFACTS_DIR)
        write_json_utf8(
            ARTIFACTS_DIR / "live_status.json",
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

        def sm_miner_econ() -> tuple[bool, str]:
            run_probe(srv, f"miner_call {TEST_PLAYER_P1} R1_N true")
            info = run_probe(srv, "miner_info R1_N")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 120")
            pl = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = info["lv"] == 1 and info["machineBlock"] == "oritech:pump_block" and pl["virtualCopper"] >= 120
            return ok, f"miner={info['machineBlock']}, copper={pl['virtualCopper']}"

        def sm_r3_mock() -> tuple[bool, str]:
            with MockUpdateServer(version="0.22.1") as mock_srv:
                r = run_probe(srv, f"update_url_test {mock_srv.manifest_url}")
                d_clean = not is_file(PROTECTED_LIVE_SERVER_DIR / ".sb_pending_update")
                if not r["started"]:
                    return False, f"allowLocalhost missing in v0.22.0; d_server_clean={d_clean}"
                return d_clean, f"r3_started={r['started']}, d_server_clean={d_clean}"

        for tid, fids, desc, fn in [
            ("SMOKE-BOOT", ["F4", "F6"], "Isolated _tmp_server boot & T0 core monument", sm_boot),
            ("SMOKE-START", ["F6", "F11"], "/bastion start & starter kit verification", sm_start_kit),
            ("SMOKE-GATE", ["F3", "F8"], "Lv1 wall upgrade & gate_test HP check", sm_upgrade_gate),
            ("SMOKE-MINER", ["F7"], "R1_N miner deploy & virtual copper sync", sm_miner_econ),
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


def main(argv: Sequence[str] | None = None) -> int:
    _configure_utf8()
    parser = argparse.ArgumentParser(description="Starfall Bastion Isolated E2E & 4090 Visual QA Runner")
    parser.add_argument(
        "--mode",
        choices=("static", "smoke", "tier1", "tier2", "tier3", "tier4", "visual_qa", "full"),
        default="smoke",
        help="Execution mode",
    )
    parser.add_argument(
        "--baseline-policy",
        choices=("warn", "fail"),
        default="warn",
        help="'warn' allows known v0.22.0 baseline defects (M1-M3); 'fail' requires 100% pass",
    )
    parser.add_argument("--no-real-client", action="store_true", help="Skip launching real Prism client (causes real-player checks to fail as FAIL_HARNESS)")
    parser.add_argument("--analyze-only", action="store_true", help="Analyze existing screenshots without launching Prism")
    parser.add_argument("--skip-vlm", action="store_true", help="Skip Ollama qwen2.5vl:7b VLM inference")
    parser.add_argument("--port", type=int, default=TEST_SERVER_PORT, help="Isolated Minecraft server port (default 25577)")
    parser.add_argument("--rcon-port", type=int, default=TEST_RCON_PORT, help="Isolated RCON port (default 25587)")
    parser.add_argument("--tmp-dir", default=str(TMP_SERVER_DIR), help="Isolated staging directory (default tests_e2e/_tmp_server)")
    parser.add_argument("--clean-tmp", action="store_true", help="Remove --tmp-dir after run completes")
    parser.add_argument("--report-path", default="", help="Override JSON report output path (default: e2e_report.json for full, e2e_<mode>_report.json for other modes)")
    args = parser.parse_args(argv)

    tmp_dir_arg = Path(args.tmp_dir)
    if not tmp_dir_arg.is_absolute():
        tmp_dir_arg = TESTS_ROOT / tmp_dir_arg

    if args.report_path:
        report_path = Path(args.report_path)
        if not report_path.is_absolute():
            report_path = TESTS_ROOT / report_path
    elif args.mode == "full":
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

    # 2. Pre-run D:\server baseline snapshot
    d_before = snapshot_d_server()
    print(
        f"[D:\\server SNAPSHOT] exists={d_before['exists']} immutable_files={len(d_before['immutable'])} "
        f"pid_2068_alive={d_before['pid_2068_alive']} isolated_port={args.port}/{args.rcon_port}"
    )

    all_results: list[dict[str, Any]] = []
    vqa_report: dict[str, Any] | None = None
    started_ts = time.time()
    _write_live_status("init", 0, 5, "靜態檢查與世界快照就緒", f"mode={args.mode}", started_ts)

    if args.mode in ("tier1", "tier2", "tier3", "tier4", "visual_qa", "full") and not (args.analyze_only and args.mode == "visual_qa"):
        ensure_clean_world_snapshot(
            tmp_dir=tmp_dir_arg,
            server_port=args.port,
            rcon_port=args.rcon_port,
        )

    try:
        if args.mode == "smoke":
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
            _write_live_status("visual_qa", 1, 2, "1080p 截圖與 4090 視覺審查中", "15 場景", started_ts)
            vqa_report = run_visual_qa_pipeline(
                analyze_only=args.analyze_only,
                skip_vlm=args.skip_vlm,
                server_port=args.port,
                rcon_port=args.rcon_port,
                tmp_dir=tmp_dir_arg,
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
            # Run Tier 4 (S1-S5) first so S5 refreshes visual_qa_report.json & screenshots before T1-H6/T1-J5/T2-H5
            _write_live_status("tier4", 1, 5, "T4 情境與 1080p 4090 視覺驗收", "Prism + 4090 VLM", started_ts)
            t4_results = run_tier4_suite(
                use_real_client=not args.no_real_client,
                analyze_only=args.analyze_only,
                skip_vlm=args.skip_vlm,
                server_port=args.port,
                rcon_port=args.rcon_port,
                tmp_dir=tmp_dir_arg,
            )
            _write_live_status("tier1", 2, 5, "T1 核心功能驗收", f"T4完成({len(t4_results)}) -> T1執行中", started_ts)
            t1_results = run_tier1_suite(
                use_real_client=not args.no_real_client,
                server_port=args.port,
                rcon_port=args.rcon_port,
                tmp_dir=tmp_dir_arg,
            )
            _write_live_status("tier2", 3, 5, "T2 邊界防呆驗收", f"T1完成({len(t1_results)}) -> T2執行中", started_ts)
            t2_results = run_tier2_suite(
                use_real_client=not args.no_real_client,
                server_port=args.port,
                rcon_port=args.rcon_port,
                tmp_dir=tmp_dir_arg,
            )
            _write_live_status("tier3", 4, 5, "T3 重連與交叉壓力測試", f"T2完成({len(t2_results)}) -> T3執行中", started_ts)
            t3_results = run_tier3_suite(
                use_real_client=not args.no_real_client,
                server_port=args.port,
                rcon_port=args.rcon_port,
                tmp_dir=tmp_dir_arg,
            )
            all_results.extend(t1_results)
            all_results.extend(t2_results)
            all_results.extend(t3_results)
            all_results.extend(t4_results)
    finally:
        if args.clean_tmp and path_exists(tmp_dir_arg):
            rmtree_long(tmp_dir_arg)

    d_verify = verify_d_server_untouched(d_before)
    summary = summarize_results(all_results, args.baseline_policy)
    if not d_verify["ok"]:
        summary["ok"] = False
    _write_live_status("complete", 5, 5, "驗收完成", f"PASS={summary['counts'].get('PASS', 0)}/{summary['total']} ok={summary['ok']}", started_ts)

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "mode": args.mode,
        "report_path": str(report_path),
        "static_gate": static_res,
        "d_server_integrity": d_verify,
        "summary": summary,
        "visual_qa_report_path": str(VISUAL_QA_REPORT_PATH) if (vqa_report is not None or is_file(VISUAL_QA_REPORT_PATH)) else None,
        "results": all_results,
    }
    ensure_dir(report_path.parent)
    write_json_utf8(report_path, report)

    for r in all_results:
        tag = r["status"]
        owner = f" [{r['baseline_owner']}]" if r.get("baseline_owner") else ""
        print(f"  [{tag}{owner}] {r['test_id']}: {r['description']} -> {r['detail']}")

    print(
        f"\n[SUMMARY] mode={args.mode} ok={summary['ok']} total={summary['total']} "
        f"counts={json.dumps(summary['counts'])} d_server_ok={d_verify['ok']}"
    )
    return 0 if summary["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
