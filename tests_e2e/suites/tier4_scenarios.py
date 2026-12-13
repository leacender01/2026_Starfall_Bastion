"""Tier 4 Real-World End-to-End Application Scenarios (S1 through S5)."""

from __future__ import annotations

import math
from pathlib import Path
import threading
import time
from typing import Any

from client_runner import PrismClientRunner
from config import (
    PROTECTED_LIVE_SERVER_DIR,
    TEST_PLAYER_P1,
    TEST_PLAYER_P2,
    TEST_RCON_PORT,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TMP_SERVER_DIR,
    get_next_patch_version,
)
from mock_update_server import MockUpdateServer
from probe_bridge import (
    PROBE_SRV_FILENAME,
    build_server_probe_js,
    read_playerrevive_config,
    run_probe,
    wait_until_update_idle,
)
from safety import is_file, snapshot_d_server, verify_d_server_untouched
from server_manager import IsolatedServerManager
from suites import (
    execute_test_case,
    is_case_selected,
    kick_and_wait_auto_reconnect,
    reset_shared_server_state,
    wait_server_ticks,
    wait_ticks,
)
from visual_qa import (
    analyze_visual_qa_screenshots,
    capture_visual_qa_screenshots,
    load_cached_visual_qa_report,
    run_visual_qa_pipeline,
)


def run_s1_s3_on_server(shared_srv: IsolatedServerManager) -> list[dict[str, Any]]:
    """Run S1 (Full Match Flow) and S3 (Warfront River/Cliff Bridges) on a live headless server."""
    out: list[dict[str, Any]] = []

    def s1_full_match() -> tuple[bool, str]:
        # Wait for any dying Prism #1 disconnect from S5 to flush from playerList before FakePlayer setup
        disconnect_deadline = time.monotonic() + 15.0
        while time.monotonic() < disconnect_deadline:
            st_pre_join = run_probe(shared_srv, "state")
            if int(st_pre_join.get("playerCount", 0)) == 0:
                break
            time.sleep(0.5)

        run_probe(shared_srv, f"spawn_fake {TEST_PLAYER_P1}")
        run_probe(shared_srv, f"give_starter {TEST_PLAYER_P1}")
        wait_ticks(16)

        st0 = run_probe(shared_srv, "state")
        pl0 = run_probe(shared_srv, f"player {TEST_PLAYER_P1}")
        if not (pl0.get("hasGlock") and pl0.get("hasComm")):
            run_probe(shared_srv, f"spawn_fake {TEST_PLAYER_P1}")
            run_probe(shared_srv, f"give_starter {TEST_PLAYER_P1}")
            wait_ticks(10)
            st0 = run_probe(shared_srv, "state")
            pl0 = run_probe(shared_srv, f"player {TEST_PLAYER_P1}")
        assert st0["sb_core_built"] and pl0["hasGlock"] and pl0["hasComm"], f"T0 boot incomplete: {st0}, {pl0}"

        run_probe(shared_srv, f"cmd_as {TEST_PLAYER_P1} bastion~diff~standard")
        run_probe(shared_srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
        wait_ticks(5)

        for kind in (
            "wall_gate",
            "core_hp",
            "gate_upgrade",
            "wall_gate",
            "core_hp",
            "gate_upgrade",
            "wall_gate",
            "core_hp",
            "gate_upgrade",
            "wall_gate",
            "core_hp",
            "wall_gate",
            "power_grid",
        ):
            run_probe(shared_srv, f"upgrade {TEST_PLAYER_P1} {kind}")

        run_probe(shared_srv, f"mining_op_upgrade {TEST_PLAYER_P1} starter true")
        st_pre = run_probe(shared_srv, "state")
        shared_srv.rcon_command(
            f"forceload add {st_pre['sb_core_x'] - 96} {st_pre['sb_core_z'] - 96} "
            f"{st_pre['sb_core_x'] + 96} {st_pre['sb_core_z'] + 96}"
        )
        run_probe(shared_srv, "set_daytime 14500")
        tri_resp = shared_srv.rcon_command("bastion triwave")
        wait_server_ticks(shared_srv, 6)
        tri = run_probe(shared_srv, "count_entities sb_tri_mob")
        assert tri["count"] > 0, (
            f"Night triwave did not spawn mobs: tri={tri}, tri_resp={tri_resp!r}, "
            f"st_pre={{paused:{st_pre.get('sb_paused')}, empty_paused:{st_pre.get('sb_empty_paused')}, "
            f"test_pls:{st_pre.get('sb_test_player_count')}, victory:{st_pre.get('sb_victory')}}}"
        )

        run_probe(shared_srv, "destroy_pylons")
        st_c = run_probe(shared_srv, "state")
        cx, cy, cz = st_c["sb_citadel_x"], st_c["sb_citadel_y"], st_c["sb_citadel_z"]
        for dy in range(-1, 6):
            blk = run_probe(shared_srv, f"block_at {cx} {cy + dy} {cz}")
            if blk["id"] == "minecraft:beacon":
                run_probe(shared_srv, f"player_break {TEST_PLAYER_P1} {cx} {cy + dy} {cz}")
                break
        wait_ticks(10)
        st_win = run_probe(shared_srv, "state")
        cursor_rep = shared_srv.log_cursor()
        replay_resp = shared_srv.rcon_command("bastion campaign reset")
        wait_ticks(4)
        log_rep = "\n".join(shared_srv.get_logs_since(cursor_rep))
        st_after = run_probe(shared_srv, "state")
        replay_ok = (
            "unknown" not in replay_resp.lower()
            and "incorrect" not in replay_resp.lower()
            and (not bool(st_after["sb_victory"]))
            and ("戰役已重置" in log_rep or not bool(st_after["sb_started"]))
        )
        ok = bool(st_win["sb_victory"]) and (not bool(st_win["sb_citadel_alive"])) and replay_ok
        return ok, (
            f"victory={st_win['sb_victory']}, wall_lv={st_win['sb_wall_lv']}, "
            f"reset_victory={st_after['sb_victory']}, reset_started={st_after['sb_started']}, replay_resp={replay_resp!r}"
        )

    out.append(
        execute_test_case(
            "S1",
            feature_ids=["F3", "F4", "F6", "F7", "F8", "F9"],
            tier="T4",
            area="Scenario",
            description="Full Match Flow (Start -> Upgrades -> Night Wave -> Citadel Victory -> Replay)",
            fn=s1_full_match,
        )
    )

    def s3_warfront_bridge() -> tuple[bool, str]:
        run_probe(shared_srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
        run_probe(shared_srv, "set_daytime 28000")
        run_probe(shared_srv, "ensure_outpost 0")
        run_probe(shared_srv, "ensure_outpost 1")
        op0 = run_probe(shared_srv, "outpost_info 0")
        ox, oy, oz = int(op0["x"]), int(op0["y"]), int(op0["z"])
        shared_srv.rcon_command(f"forceload add {ox - 64} {oz - 64} {ox + 64} {oz + 64}")
        try:
            run_probe(shared_srv, f"tp {TEST_PLAYER_P1} {ox} {oy + 1} {oz}")
            wait_server_ticks(shared_srv, 4)
            run_probe(shared_srv, f"tick_warfront_lane {TEST_PLAYER_P1} force")
            wait_server_ticks(shared_srv, 10)
            br = run_probe(shared_srv, "check_bridge_along_lane center")
            lp0 = run_probe(shared_srv, "lane_progress")
            if lp0["count"] < 1:
                run_probe(shared_srv, f"tick_warfront_lane {TEST_PLAYER_P1} force")
                wait_server_ticks(shared_srv, 15)
                lp0 = run_probe(shared_srv, "lane_progress")
            wait_server_ticks(shared_srv, 30)
            run_probe(shared_srv, f"tick_warfront_lane {TEST_PLAYER_P1}")
            wait_server_ticks(shared_srv, 30)
            lp1 = run_probe(shared_srv, "lane_progress")
            e0_map = lp0.get("entities", {})
            e1_map = lp1.get("entities", {})
            disps = [
                math.hypot(float(e1_map[uid]["x"]) - float(e0_map[uid]["x"]), float(e1_map[uid]["z"]) - float(e0_map[uid]["z"]))
                for uid in e0_map
                if uid in e1_map
            ]
            max_disp = round(max(disps), 2) if disps else 0.0
            ok = br["bridgeBlocks"] >= 10 and len(disps) >= 1 and max_disp >= 1.5
            return ok, f"bridge={br}, matched={len(disps)}, max_disp={max_disp}"
        finally:
            shared_srv.rcon_command(f"forceload remove {ox - 64} {oz - 64} {ox + 64} {oz + 64}")
            run_probe(shared_srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")

    out.append(
        execute_test_case(
            "S3",
            feature_ids=["F8", "F10"],
            tier="T4",
            area="Scenario",
            description="Warfront procedural river/cliff bridge & NPC traversal without cliff stalls",
            fn=s3_warfront_bridge,
        )
    )
    return out


def run_s4_on_server(
    srv: IsolatedServerManager,
    mock_update_srv: MockUpdateServer,
    next_ver: str,
) -> dict[str, Any]:
    """Run S4 (R3 Server Update-Available Notification & isolated .sb_pending_update) on an existing server."""
    def s4_r3_update() -> tuple[bool, str]:
        d_before = snapshot_d_server()
        wait_until_update_idle(srv)
        mock_update_srv.configure(version=next_ver, status_code=200, clear_raw_body=True)
        r = run_probe(srv, f"update_url_test {mock_update_srv.manifest_url}")
        if not r["started"]:
            d_after = verify_d_server_untouched(d_before)
            assert d_after["ok"], f"D:\\server mutated: {d_after}"
            return False, f"StarfallUpdateBridge rejected mock localhost URL ({mock_update_srv.manifest_url})"
        run_probe(srv, "update_poll")
        wait_until_update_idle(srv)
        run_probe(srv, f"set_update_meta_url {mock_update_srv.manifest_url} reset")
        cursor_upd = srv.log_cursor()
        upd_resp = ""
        ust: dict[str, Any] = {}
        for _ in range(4):
            wait_until_update_idle(srv)
            upd_resp = srv.rcon_command("bastion update check")
            time.sleep(1.0)
            wait_server_ticks(srv, 45)
            wait_until_update_idle(srv)
            ust = run_probe(srv, "update_state")
            if bool(ust.get("hasUpdate")) and ust.get("announcedVersion") == next_ver:
                break
        banner_line = srv.wait_for_log(r"星殞雲端更新|" + next_ver.replace(".", r"\."), timeout=2.0, since_cursor=cursor_upd)
        detected_update = (
            bool(ust["hasUpdate"])
            and ust["announcedVersion"] == next_ver
            and ((banner_line is not None) or (next_ver in upd_resp) or ust["remoteVersion"] == next_ver)
        )
        srv.rcon_command("bastion update now")
        rc = srv.wait_for_clean_exit(timeout_sec=90.0)
        markers = srv.read_pending_update_marker()
        d_after = verify_d_server_untouched(d_before)
        ok = (
            detected_update
            and rc == 0
            and markers["update"] == f"v{next_ver}"
            and bool(d_after["ok"])
            and (not is_file(PROTECTED_LIVE_SERVER_DIR / ".sb_pending_update"))
        )
        return ok, f"rc={rc}, announcedVersion={ust['announcedVersion']}, mock_hits={len(mock_update_srv.requests)}, markers={markers}, d_server_ok={d_after['ok']}"

    return execute_test_case(
        "S4",
        feature_ids=["F2", "F15"],
        tier="T4",
        area="Scenario",
        description="R3 Server Update-Available Notification & isolated .sb_pending_update (D:\\server untouched)",
        fn=s4_r3_update,
    )


def run_s2_on_shared(srv: IsolatedServerManager, client: PrismClientRunner) -> dict[str, Any]:
    """Run S2 (Failure & Recovery) reusing a live server and connected PrismClientRunner."""
    def s2_failures() -> tuple[bool, str]:
        srv.rcon_command(f"op {TEST_PLAYER_P1}")
        run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
        wait_ticks(12)

        # 1. Mid-wave disconnect -> empty pause -> reconnect (fast RCON kick + DisconnectedScreen auto-reconnect)
        run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
        run_probe(srv, "set_daytime 14500")
        st_empty, rejoined = kick_and_wait_auto_reconnect(srv, client, TEST_PLAYER_P1)
        assert bool(st_empty["sb_empty_paused"]), f"Empty-server auto-pause failed: empty_paused={st_empty['sb_empty_paused']}"
        assert rejoined, "Real Prism client failed to reconnect in S2"
        srv.rcon_command(f"op {TEST_PLAYER_P1}")
        for _r_step in range(30):
            _st_r = run_probe(srv, "state")
            if not bool(_st_r.get("sb_empty_paused", False)):
                break
            time.sleep(0.25)

        # 2. Prep-pause active on connected player without legacy 112m leash
        run_probe(srv, "set_daytime 4000")
        run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
        st_t0 = run_probe(srv, "state")
        cx, cy, cz = st_t0["sb_core_x"], st_t0["sb_core_y"], st_t0["sb_core_z"]
        rt_t0 = run_probe(srv, "rules_runtime")
        tether_ok = bool(st_t0["sb_paused"]) and (rt_t0["pauseRadius"] != 112)
        if bool(st_t0.get("sb_paused")):
            run_probe(srv, "set_daytime 4000")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")

        # 3. PlayerRevive bleedout + solo /bastion selfrevive (-15 copper)
        run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
        srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
        run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
        run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
        srv.rcon_command(f"clear {TEST_PLAYER_P1} superbwarfare:medical_kit")
        run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
        run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
        p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
        srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
        rv0 = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
        for _b_step in range(18):
            if bool(rv0.get("isBleeding", False)):
                break
            time.sleep(0.3)
            # Vanilla ServerPlayer grants 60-tick (3s) spawnInvulnerableTime right after reconnect;
            # re-apply damage if player is still at full health so post-reconnect grace never eats the hit.
            if float(rv0.get("health", 20.0)) >= 20.0:
                srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            rv0 = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
        run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive")
        rv1 = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
        for _b2_step in range(12):
            if not bool(rv1.get("isBleeding", True)):
                break
            time.sleep(0.2)
            rv1 = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
        p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
        bleed_ok = (
            bool(rv0["isBleeding"])
            and (not bool(rv1["isBleeding"]))
            and (p1["virtualCopper"] == p0["virtualCopper"] - 15)
        )
        bleed_detail = f"b0={rv0['isBleeding']},b1={rv1['isBleeding']},hp0={rv0.get('health')},coins={p0['virtualCopper']}->{p1['virtualCopper']}"

        # 4. Solo party wipe settlement (v1.0.0 R4: -20 copper + respawn at core without dawn rollback while HQ core alive)
        srv.rcon_command("bastion campaign reset skip_citadel")
        wait_server_ticks(srv, 5)
        run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
        run_probe(srv, "set_daytime 18000")
        srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
        run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
        run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
        p_w0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
        srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
        wait_server_ticks(srv, 14)
        srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
        wait_server_ticks(srv, 55)
        p_w1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
        for _w_step in range(16):
            if p_w1.get("alive", False) is True and not p_w1.get("dead", False):
                break
            time.sleep(0.5)
            p_w1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
        st_w = run_probe(srv, "state")
        wipe_core = int(st_w["sb_core_hp"]) > 0
        wipe_tod = (int(st_w["dayTime"]) % 24000) >= 2000
        wipe_unpaused = not bool(st_w["sb_paused"])
        wipe_fee = p_w1["virtualCopper"] == p_w0["virtualCopper"] - 20
        wipe_pos = (not bool(p_w1["dead"])) and (abs(p_w1["x"] - cx) < 15)
        wipe_ok = wipe_core and wipe_tod and wipe_unpaused and wipe_fee and wipe_pos
        wipe_detail = f"core={wipe_core},tod={int(st_w['dayTime']) % 24000},paused={st_w['sb_paused']},coins={p_w0['virtualCopper']}->{p_w1['virtualCopper']},dead={p_w1['dead']},dx={round(abs(p_w1['x'] - cx), 1)}"

        # 5. Core=0 structured recovery
        run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
        cursor_core0 = srv.log_cursor()
        st0 = run_probe(srv, "state")
        run_probe(srv, f"damage_core {st0['sb_core_hp']}")
        wait_server_ticks(srv, 6)
        recent_core0 = "\n".join(srv.get_logs_since(cursor_core0))
        core0_ok = (
            "核心防線重整" in recent_core0
            or "核心防線崩潰" in recent_core0
            or "黎明重整" in recent_core0
            or "dawn_rollback" in recent_core0.lower()
        )
        pr = read_playerrevive_config(srv)
        ok = core0_ok and bleed_ok and wipe_ok and tether_ok and bool(pr["selfReviveEnabled"]) and bool(st_empty["sb_empty_paused"])
        return ok, (
            f"core0_structured={core0_ok}, bleed_ok={bleed_ok}({bleed_detail}), wipe_ok={wipe_ok}({wipe_detail}), "
            f"tether_ok={tether_ok}, selfRevive={pr['selfReviveEnabled']}, empty_paused={st_empty['sb_empty_paused']}"
        )

    return execute_test_case(
        "S2",
        feature_ids=["F3", "F4", "F5", "F6"],
        tier="T4",
        area="Scenario",
        description="Failure & Recovery (Core=0 rollback, Bleedout/Wipe, Empty Pause, Reconnect)",
        fn=s2_failures,
    )


def run_tier4_suite(
    *,
    use_real_client: bool = True,
    analyze_only: bool = False,
    skip_vlm: bool = False,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
    tmp_dir: Path | None = None,
) -> list[dict[str, Any]]:
    """Run all 5 Tier 4 real-world end-to-end scenarios (S1-S5) with Guardrail-#19-safe VLM overlap."""
    results: list[dict[str, Any]] = []
    stage_dir = tmp_dir or TMP_SERVER_DIR

    # ---- Phase A (GPU Capture + Guardrail #19 + VQA Fingerprint Cache): capture S5 only if selected & uncached ----
    d_before_s5 = snapshot_d_server()
    s5_t0 = time.monotonic()
    s5_capture_ctx: dict[str, Any] | None = None
    s5_capture_err: Exception | None = None
    need_s5_t4 = is_case_selected("S5")
    need_s134_t4 = any(is_case_selected(cid) for cid in ("S1", "S3", "S4"))
    cached_vqa_t4 = (
        load_cached_visual_qa_report()
        if (need_s5_t4 and not analyze_only and not skip_vlm)
        else None
    )
    if need_s5_t4 and cached_vqa_t4 is None:
        try:
            s5_capture_ctx = capture_visual_qa_screenshots(
                analyze_only=analyze_only,
                server_port=server_port,
                rcon_port=rcon_port,
                tmp_dir=stage_dir,
            )
        except Exception as exc:
            s5_capture_err = exc

    # ---- Phase B (Parallel): 4090 Ollama VLM in background thread + headless S1 -> S3 -> S4 on main thread ----
    vlm_box: dict[str, Any] = {"report": cached_vqa_t4, "error": None, "elapsed": 0.0}
    vlm_thread: threading.Thread | None = None
    if s5_capture_ctx is not None:
        def _vlm_worker() -> None:
            wt0 = time.monotonic()
            try:
                vlm_box["report"] = analyze_visual_qa_screenshots(s5_capture_ctx, skip_vlm=skip_vlm)
            except Exception as exc:
                vlm_box["error"] = exc
            finally:
                vlm_box["elapsed"] = round(time.monotonic() - wt0, 2)

        vlm_thread = threading.Thread(target=_vlm_worker, name="starfall_4090_vlm", daemon=True)
        vlm_thread.start()

    # ---- Shared Clean Server for S1 -> S3 -> S4 (skipped when none of S1/S3/S4 are selected!) ----
    if need_s134_t4:
        next_ver = get_next_patch_version()
        with MockUpdateServer(version=next_ver) as shared_mock_srv:
            shared_srv = IsolatedServerManager(tmp_dir=stage_dir, server_port=server_port, rcon_port=rcon_port)
            shared_srv.stage_clone(
                clean_world=True,
                build_meta_override={"version": "0.22.1", "manifest_url": shared_mock_srv.manifest_url},
                extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
            )
            try:
                shared_srv.start(extra_jvm_flags=["-Dstarfall.update.allowLocalhost=true"])
                results.extend(run_s1_s3_on_server(shared_srv))
                results.append(run_s4_on_server(shared_srv, shared_mock_srv, next_ver))
            finally:
                shared_srv.stop()

    # Join background 4090 VLM thread BEFORE S2 launches Prism so Guardrail #19 holds strictly!
    if vlm_thread is not None:
        vlm_thread.join()

    def s5_visual_qa() -> tuple[bool, str]:
        if s5_capture_err is not None:
            raise s5_capture_err
        if vlm_box["error"] is not None:
            raise vlm_box["error"]
        qa = vlm_box["report"]
        assert qa is not None, "Missing S5 VQA report from background worker"
        d_after = verify_d_server_untouched(d_before_s5)
        ok = bool(qa["ok"]) and bool(d_after["ok"])
        return ok, (
            f"shots={qa['captured_shots']}/{qa['total_expected_shots']}, "
            f"shots_ok={qa['shots_ok']}, gl_65539={qa['log_audit']['gl_65539_invalid_key_count']}, "
            f"missing_assets={qa['log_audit']['missing_asset_count']}, "
            f"vlm_overlap_sec={vlm_box['elapsed']}, d_server_ok={d_after['ok']}"
        )

    s5_rec = execute_test_case(
        "S5",
        feature_ids=["F1", "F9", "F11", "F12", "F14", "F15"],
        tier="T4",
        area="Scenario",
        description="4090 Visual QA 6-category sweep + client GL/asset log gate + D:\\server integrity",
        fn=s5_visual_qa,
    )
    s5_rec["duration_sec"] = round(time.monotonic() - s5_t0, 3)

    # ---- S2: Failure & Recovery Scenarios ----
    def s2_failures() -> tuple[bool, str]:
        if not use_real_client:
            raise RuntimeError("S2 requires real PrismClientRunner connection (omit --no-real-client)")
        srv = IsolatedServerManager(tmp_dir=stage_dir, server_port=server_port, rcon_port=rcon_port)
        srv.stage_clone(
            clean_world=True,
            extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
        )
        client = PrismClientRunner(server_addr=f"{TEST_SERVER_HOST}:{server_port}", run_id=f"cli_{srv.run_id}")
        try:
            srv.start()
            cursor = srv.log_cursor()
            client.prepare(capture_visual_qa=False, inject_probe=True)
            client.launch()
            joined = client.wait_for_server_join(srv, since_cursor=cursor, timeout_sec=180.0)
            assert joined, "Real Prism client failed to join for S2"
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            wait_ticks(20)

            # 1. Mid-wave disconnect -> empty pause -> reconnect (fast RCON kick + DisconnectedScreen auto-reconnect)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "set_daytime 14500")
            st_empty, rejoined = kick_and_wait_auto_reconnect(srv, client, TEST_PLAYER_P1)
            assert bool(st_empty["sb_empty_paused"]), f"Empty-server auto-pause failed: empty_paused={st_empty['sb_empty_paused']}"
            assert rejoined, "Real Prism client failed to reconnect in S2"
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            wait_server_ticks(srv, 65)

            # 2. Prep-pause active on connected player without legacy 112m leash
            run_probe(srv, "set_daytime 4000")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            st_t0 = run_probe(srv, "state")
            cx, cy, cz = st_t0["sb_core_x"], st_t0["sb_core_y"], st_t0["sb_core_z"]
            rt_t0 = run_probe(srv, "rules_runtime")
            tether_ok = bool(st_t0["sb_paused"]) and (rt_t0["pauseRadius"] != 112)
            if bool(st_t0.get("sb_paused")):
                run_probe(srv, "set_daytime 4000")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")

            # 3. PlayerRevive bleedout + solo /bastion selfrevive (-15 copper)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            srv.rcon_command(f"clear {TEST_PLAYER_P1} superbwarfare:medical_kit")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 6)
            rv0 = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive")
            wait_server_ticks(srv, 6)
            rv1 = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            bleed_ok = (
                bool(rv0["isBleeding"])
                and (not bool(rv1["isBleeding"]))
                and (p1["virtualCopper"] == p0["virtualCopper"] - 15)
            )

            # 4. Solo party wipe settlement (v1.0.0 R4: -20 copper + respawn at core without dawn rollback while HQ core alive)
            srv.rcon_command("bastion campaign reset skip_citadel")
            wait_server_ticks(srv, 5)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "set_daytime 18000")
            srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
            p_w0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 14)
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 55)
            st_w = run_probe(srv, "state")
            p_w1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            for _w_step in range(16):
                if p_w1.get("alive", False) is True and not p_w1.get("dead", False):
                    break
                time.sleep(0.5)
                p_w1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            wipe_core = int(st_w["sb_core_hp"]) > 0
            wipe_tod = (int(st_w["dayTime"]) % 24000) >= 2000
            wipe_unpaused = not bool(st_w["sb_paused"])
            wipe_fee = p_w1["virtualCopper"] == p_w0["virtualCopper"] - 20
            wipe_pos = (not bool(p_w1["dead"])) and (abs(p_w1["x"] - cx) < 15)
            wipe_ok = wipe_core and wipe_tod and wipe_unpaused and wipe_fee and wipe_pos
            wipe_detail = f"core={wipe_core},tod={int(st_w['dayTime']) % 24000},paused={st_w['sb_paused']},coins={p_w0['virtualCopper']}->{p_w1['virtualCopper']},dead={p_w1['dead']},dx={round(abs(p_w1['x'] - cx), 1)}"

            # 5. Core=0 structured recovery
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            cursor_core0 = srv.log_cursor()
            st0 = run_probe(srv, "state")
            run_probe(srv, f"damage_core {st0['sb_core_hp']}")
            wait_server_ticks(srv, 6)
            recent_core0 = "\n".join(srv.get_logs_since(cursor_core0))
            core0_ok = (
                "核心防線重整" in recent_core0
                or "核心防線崩潰" in recent_core0
                or "黎明重整" in recent_core0
                or "dawn_rollback" in recent_core0.lower()
            )
            pr = read_playerrevive_config(srv)
            ok = core0_ok and bleed_ok and wipe_ok and tether_ok and bool(pr["selfReviveEnabled"]) and bool(st_empty["sb_empty_paused"])
            return ok, (
                f"core0_structured={core0_ok}, bleed_ok={bleed_ok}, wipe_ok={wipe_ok}({wipe_detail}), "
                f"tether_ok={tether_ok}, selfRevive={pr['selfReviveEnabled']}, empty_paused={st_empty['sb_empty_paused']}"
            )
        finally:
            client.cleanup()
            srv.stop()

    results.append(
        execute_test_case(
            "S2",
            feature_ids=["F3", "F4", "F5", "F6"],
            tier="T4",
            area="Scenario",
            description="Failure & Recovery (Core=0 rollback, Bleedout/Wipe, Empty Pause, Reconnect)",
            fn=s2_failures,
        )
    )

    results.append(s5_rec)

    return results
