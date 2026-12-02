"""Tier 4 Real-World End-to-End Application Scenarios (S1 through S5)."""

from __future__ import annotations

import math
from pathlib import Path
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
from suites import execute_test_case, wait_server_ticks, wait_ticks
from visual_qa import run_visual_qa_pipeline


def run_tier4_suite(
    *,
    use_real_client: bool = True,
    analyze_only: bool = False,
    skip_vlm: bool = False,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
    tmp_dir: Path | None = None,
) -> list[dict[str, Any]]:
    """Run all 5 Tier 4 real-world end-to-end scenarios (S1-S5)."""
    results: list[dict[str, Any]] = []
    stage_dir = tmp_dir or TMP_SERVER_DIR

    # ---- Shared Clean Server for S1 -> S3 -> S4 (zero state pollution, eliminates 2 redundant cold server boots) ----
    with MockUpdateServer(version="0.38.1") as shared_mock_srv:
        shared_srv = IsolatedServerManager(tmp_dir=stage_dir, server_port=server_port, rcon_port=rcon_port)
        shared_srv.stage_clone(
            clean_world=True,
            build_meta_override={"version": "0.22.1", "manifest_url": shared_mock_srv.manifest_url},
            extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
        )
        try:
            shared_srv.start(extra_jvm_flags=["-Dstarfall.update.allowLocalhost=true"])

            def s1_full_match() -> tuple[bool, str]:
                run_probe(shared_srv, f"spawn_fake {TEST_PLAYER_P1}")
                run_probe(shared_srv, f"give_starter {TEST_PLAYER_P1}")
                wait_ticks(16)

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

                run_probe(shared_srv, f"miner_call {TEST_PLAYER_P1} R1_N true")
                run_probe(shared_srv, "set_daytime 14500")
                shared_srv.rcon_command("bastion triwave")
                wait_ticks(20)
                tri = run_probe(shared_srv, "count_entities sb_tri_mob")
                assert tri["count"] > 0, "Night triwave did not spawn mobs"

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

            results.append(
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
                run_probe(shared_srv, "set_daytime 4000")
                run_probe(shared_srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
                wait_server_ticks(shared_srv, 45)
                br = run_probe(shared_srv, "check_bridge_along_lane center")
                lp0 = run_probe(shared_srv, "lane_progress")
                if lp0["count"] < 6:
                    wait_server_ticks(shared_srv, 45)
                    lp0 = run_probe(shared_srv, "lane_progress")
                wait_server_ticks(shared_srv, 60)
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

            results.append(
                execute_test_case(
                    "S3",
                    feature_ids=["F8", "F10"],
                    tier="T4",
                    area="Scenario",
                    description="Warfront procedural river/cliff bridge & NPC traversal without cliff stalls",
                    fn=s3_warfront_bridge,
                )
            )

            def s4_r3_update() -> tuple[bool, str]:
                d_before = snapshot_d_server()
                wait_until_update_idle(shared_srv)
                r = run_probe(shared_srv, f"update_url_test {shared_mock_srv.manifest_url}")
                if not r["started"]:
                    d_after = verify_d_server_untouched(d_before)
                    assert d_after["ok"], f"D:\\server mutated: {d_after}"
                    return False, f"StarfallUpdateBridge rejected mock localhost URL ({shared_mock_srv.manifest_url})"
                run_probe(shared_srv, "update_poll")
                wait_until_update_idle(shared_srv)
                run_probe(shared_srv, f"set_update_meta_url {shared_mock_srv.manifest_url} reset")
                cursor_upd = shared_srv.log_cursor()
                upd_resp = shared_srv.rcon_command("bastion update check")
                time.sleep(1.5)
                wait_server_ticks(shared_srv, 45)
                wait_until_update_idle(shared_srv)
                ust = run_probe(shared_srv, "update_state")
                banner_line = shared_srv.wait_for_log(r"星殞雲端更新|0\.26\.1", timeout=2.0, since_cursor=cursor_upd)
                detected_update = (
                    bool(ust["hasUpdate"])
                    and ust["announcedVersion"] == "0.38.1"
                    and ((banner_line is not None) or ("0.38.1" in upd_resp) or ust["remoteVersion"] == "0.38.1")
                )
                shared_srv.rcon_command("bastion update now")
                rc = shared_srv.wait_for_clean_exit(timeout_sec=35.0)
                markers = shared_srv.read_pending_update_marker()
                d_after = verify_d_server_untouched(d_before)
                ok = (
                    detected_update
                    and rc == 0
                    and markers["update"] == "v0.38.1"
                    and bool(d_after["ok"])
                    and (not is_file(PROTECTED_LIVE_SERVER_DIR / ".sb_pending_update"))
                )
                return ok, f"rc={rc}, announcedVersion={ust['announcedVersion']}, mock_hits={len(shared_mock_srv.requests)}, markers={markers}, d_server_ok={d_after['ok']}"

            results.append(
                execute_test_case(
                    "S4",
                    feature_ids=["F2", "F15"],
                    tier="T4",
                    area="Scenario",
                    description="R3 Server Update-Available Notification & isolated .sb_pending_update (D:\\server untouched)",
                    fn=s4_r3_update,
                )
            )
        finally:
            shared_srv.stop()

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

            # 1. Mid-wave disconnect -> empty pause -> reconnect
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "set_daytime 14500")
            client.stop_client(wait_seconds=2.0)
            wait_server_ticks(srv, 45)
            st_empty = run_probe(srv, "state")
            assert bool(st_empty["sb_empty_paused"]), f"Empty-server auto-pause failed: empty_paused={st_empty['sb_empty_paused']}"
            cursor2 = srv.log_cursor()
            client.launch()
            rejoined = client.wait_for_server_join(srv, since_cursor=cursor2, timeout_sec=180.0)
            assert rejoined, "Real Prism client failed to reconnect in S2"
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            wait_ticks(12)

            # 2. Prep-pause 112m tether teleport on real connected player
            run_probe(srv, "set_daytime 4000")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            st_t0 = run_probe(srv, "state")
            cx, cy, cz = st_t0["sb_core_x"], st_t0["sb_core_y"], st_t0["sb_core_z"]
            run_probe(srv, f"tp {TEST_PLAYER_P1} {cx + 120} {cy + 2} {cz}")
            wait_server_ticks(srv, 45)
            pl_t = run_probe(srv, f"player {TEST_PLAYER_P1}")
            tether_ok = abs(pl_t["x"] - cx) < 15

            # 3. PlayerRevive bleedout + solo /bastion selfrevive (-15 copper)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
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

            # 4. Solo party wipe settlement (dawn reset + -20 copper + respawn at core)
            run_probe(srv, "set_daytime 18000")
            srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            p_w0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            cursor_w = srv.log_cursor()
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 14)
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 55)
            logs_w = "\n".join(srv.get_logs_since(cursor_w))
            st_w = run_probe(srv, "state")
            p_w1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            wipe_ok = (
                ("全隊陣亡" in logs_w)
                and ((int(st_w["dayTime"]) % 24000) < 2000)
                and bool(st_w["sb_paused"])
                and (p_w1["virtualCopper"] == p_w0["virtualCopper"] - 20)
                and (not bool(p_w1["dead"]))
                and (abs(p_w1["x"] - cx) < 15)
            )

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
                f"core0_structured={core0_ok}, bleed_ok={bleed_ok}, wipe_ok={wipe_ok}, "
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

    # ---- S5: 4090 Visual QA Sweep & Log/Asset Gate ----
    def s5_visual_qa() -> tuple[bool, str]:
        d_before = snapshot_d_server()
        qa = run_visual_qa_pipeline(
            analyze_only=analyze_only,
            skip_vlm=skip_vlm,
            server_port=server_port,
            rcon_port=rcon_port,
            tmp_dir=stage_dir,
        )
        d_after = verify_d_server_untouched(d_before)
        ok = bool(qa["ok"]) and bool(d_after["ok"])
        return ok, (
            f"shots={qa['captured_shots']}/{qa['total_expected_shots']}, "
            f"shots_ok={qa['shots_ok']}, gl_65539={qa['log_audit']['gl_65539_invalid_key_count']}, "
            f"missing_assets={qa['log_audit']['missing_asset_count']}, d_server_ok={d_after['ok']}"
        )

    results.append(
        execute_test_case(
            "S5",
            feature_ids=["F1", "F9", "F11", "F12", "F14", "F15"],
            tier="T4",
            area="Scenario",
            description="4090 Visual QA 6-category sweep + client GL/asset log gate + D:\\server integrity",
            fn=s5_visual_qa,
        )
    )

    return results
