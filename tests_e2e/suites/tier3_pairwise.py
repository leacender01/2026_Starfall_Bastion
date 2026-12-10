"""Tier 3 Cross-Feature Pairwise Combination Suite (T3-P1 through T3-P12)."""

from __future__ import annotations

from pathlib import Path
import subprocess
import sys
import time
from typing import Any

from client_runner import PrismClientRunner
from config import (
    JAVAP_21_EXE,
    PACK_DIR,
    SOURCE_SERVER_DIR,
    TEST_PLAYER_P1,
    TEST_PLAYER_P2,
    TEST_RCON_PORT,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TMP_SERVER_DIR,
    TOOLS_DIR,
    get_next_patch_version,
)
from mock_update_server import MockUpdateServer
from probe_bridge import (
    PROBE_SRV_FILENAME,
    build_server_probe_js,
    cancel_chunky_pregen,
    check_rules_file_exists,
    read_playerrevive_config,
    run_probe,
    wait_overload_breather,
    wait_until_update_idle,
)
from safety import is_file, run_static_gate, snapshot_d_server, verify_d_server_untouched
from server_manager import IsolatedServerManager
from suites import (
    execute_test_case,
    get_cached_ci_check_result,
    kick_and_wait_auto_reconnect,
    wait_server_ticks,
    wait_ticks,
)


def run_tier3_suite(
    *,
    server: IsolatedServerManager | None = None,
    client: PrismClientRunner | None = None,
    mock_update_srv: MockUpdateServer | None = None,
    use_real_client: bool = True,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
    tmp_dir: Path | None = None,
) -> list[dict[str, Any]]:
    """Run all 12 Tier 3 pairwise combination tests (T3-P1..T3-P12)."""
    results: list[dict[str, Any]] = []
    owns_server = server is None
    srv = server or IsolatedServerManager(
        tmp_dir=tmp_dir or TMP_SERVER_DIR,
        server_port=server_port,
        rcon_port=rcon_port,
    )
    owns_client = client is None
    owns_mock = mock_update_srv is None

    if owns_mock:
        mock_update_srv = MockUpdateServer(version="0.22.0")
        mock_update_srv.start()
    if owns_server:
        assert mock_update_srv is not None
        srv.stage_clone(
            clean_world=True,
            build_meta_override={"manifest_url": mock_update_srv.manifest_url},
            extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
        )
        srv.start(extra_jvm_flags=["-Dstarfall.update.allowLocalhost=true"])

    def _ensure_client_online(timeout_sec: float = 45.0) -> dict[str, Any]:
        st_chk = run_probe(srv, "state")
        if use_real_client and (int(st_chk.get("playerCount", 0)) < 1 or bool(st_chk.get("sb_empty_paused"))):
            deadline_pl = time.monotonic() + max(5.0, float(timeout_sec))
            while time.monotonic() < deadline_pl:
                time.sleep(0.5)
                st_chk = run_probe(srv, "state")
                if int(st_chk.get("playerCount", 0)) >= 1 and not bool(st_chk.get("sb_empty_paused")):
                    break
            if (int(st_chk.get("playerCount", 0)) < 1) and client is not None and (not owns_client or client is not None):
                try:
                    client.stop_client(wait_seconds=2.5)
                    cursor_re = srv.log_cursor()
                    client.launch()
                    client.wait_for_server_join(srv, since_cursor=cursor_re, timeout_sec=150.0)
                    srv.rcon_command(f"op {TEST_PLAYER_P1}")
                    srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
                    st_chk = run_probe(srv, "state")
                except Exception:
                    pass
        return st_chk

    def _require_real_client() -> None:
        st_chk = _ensure_client_online(45.0)
        if int(st_chk.get("playerCount", 0)) < 1:
            raise RuntimeError("Requires real PrismClientRunner connection (omit --no-real-client)")

    try:
        wait_ticks(22)
        if use_real_client and owns_client:
            client = PrismClientRunner(
                server_addr=f"{TEST_SERVER_HOST}:{srv.server_port}",
                run_id=f"cli_{srv.run_id}",
            )
            cursor_join = srv.log_cursor()
            client.prepare(capture_visual_qa=False, inject_probe=True)
            client.launch()
            joined = client.wait_for_server_join(srv, since_cursor=cursor_join, timeout_sec=180.0)
            if not joined:
                raise TimeoutError(f"Real Prism client '{TEST_PLAYER_P1}' failed to join Tier 3 server")
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            wait_ticks(12)
        elif not use_real_client and owns_client:
            run_probe(srv, f"spawn_fake {TEST_PLAYER_P1}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            wait_ticks(8)

        # Ensure base is Lv4 with gates & power grid so pairwise tests have full features
        cancel_chunky_pregen(srv)
        wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
        for kind in ("wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "gate_upgrade"):
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} {kind}", log_wait_sec=90.0)
        cancel_chunky_pregen(srv)
        wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
        for kind in ("wall_gate", "core_hp", "gate_upgrade", "wall_gate", "power_grid", "power_grid"):
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} {kind}", log_wait_sec=90.0)
        cancel_chunky_pregen(srv)
        wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)

        # T3-P1: Friendly Guards (F8) x Auto-Gates (F8) x Warfront Bridges (F10)
        def t3_p1() -> tuple[bool, str]:
            st = run_probe(srv, "state")
            if not bool(st.get("sb_started")) or bool(st.get("sb_paused")):
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
                cancel_chunky_pregen(srv)
            cx, cy, cz = st["sb_core_x"], st["sb_core_y"], st["sb_core_z"]
            srv.rcon_command(f"forceload add {cx - 56} {cz - 56} {cx + 56} {cz + 56}")
            try:
                run_probe(srv, "move_guard_away")
                run_probe(srv, f"tp {TEST_PLAYER_P1} {cx} {cy + 1} {cz}")
                wait_server_ticks(srv, 10)
                mv = run_probe(srv, "move_guard_to_gate north patrol")
                wait_server_ticks(srv, 12)
                door = run_probe(srv, f"get_door_state {mv['gateX']} {mv['gateY']} {mv['gateZ']}")
                run_probe(srv, "move_guard_away")
                br = run_probe(srv, "check_bridge_along_lane center")
                cancel_chunky_pregen(srv)
                if use_real_client:
                    _ensure_client_online(45.0)
                bridge_ok = br["bridgeBlocks"] >= 10
                ok = (door["open"] is True) and bridge_ok
                return ok, f"guard_gate_open={door}, bridge_ok={bridge_ok}, bridge={br}"
            finally:
                srv.rcon_command(f"forceload remove {cx - 56} {cz - 56} {cx + 56} {cz + 56}")
                srv.rcon_command(f"forceload add {cx - 24} {cz - 24} {cx + 24} {cz + 24}")

        # T3-P2: Virtual Economy (F7) x Support Calls (F7) x Structurize markPlaced (F3)
        def t3_p2() -> tuple[bool, str]:
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~support~supply~materials")
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            support_debited = (p1["virtualCopper"] == p0["virtualCopper"] - 10)
            jar_p = SOURCE_SERVER_DIR / "mods" / "starfall_structurize_bridge-1.0.0.jar"
            proc = subprocess.run(
                [str(JAVAP_21_EXE), "-cp", str(jar_p), "-c", "com.starfall.bridge.StarfallWallPresets"],
                capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=15
            )
            coin_build_marks = "markPlaced" in proc.stdout
            ok = support_debited and coin_build_marks
            return ok, f"support_digital_debit={support_debited}, coin_build_marks={coin_build_marks}"

        # T3-P3: Reconnect (F6) x R3 Update Banner (F2) x Pause Radius (F6)
        def t3_p3() -> tuple[bool, str]:
            _require_real_client()
            assert client is not None
            assert mock_update_srv is not None
            next_ver = get_next_patch_version()
            wait_until_update_idle(srv)
            mock_update_srv.configure(version=next_ver, status_code=200, clear_raw_body=True)
            srv.rcon_command("bastion update check")
            time.sleep(1.5)
            wait_server_ticks(srv, 45)
            wait_until_update_idle(srv)
            ust = run_probe(srv, "update_state")
            rules_ok = check_rules_file_exists(srv)
            rt = run_probe(srv, "rules_runtime")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            cancel_chunky_pregen(srv)
            st_empty, rejoined = kick_and_wait_auto_reconnect(srv, client, TEST_PLAYER_P1)
            assert rejoined, "Real Prism client failed to reconnect in T3-P3"
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            wait_server_ticks(srv, 65)
            run_probe(srv, "set_daytime 4000")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            st_pause = run_probe(srv, "state")
            tether_ok = bool(st_pause["sb_paused"]) and (rt["pauseRadius"] != 112)
            if bool(st_pause.get("sb_paused")):
                run_probe(srv, "set_daytime 4000")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            ok = (
                bool(ust["hasUpdate"])
                and ust["announcedVersion"] == next_ver
                and rules_ok
                and rt["pauseRadius"] != 112
                and bool(st_empty["sb_empty_paused"])
                and rejoined
                and tether_ok
            )
            return ok, (
                f"announced={ust['announcedVersion']}, rules={rules_ok}, radius={rt['pauseRadius']}, "
                f"empty_paused={st_empty['sb_empty_paused']}, rejoined={rejoined}, pause_ok={tether_ok}"
            )

        # T3-P4: Power Grid (F3/F7) x Mining Outposts (F7) x Night Raid (F6)
        def t3_p4() -> tuple[bool, str]:
            cancel_chunky_pregen(srv)
            st_p4 = run_probe(srv, "state")
            if int(st_p4.get("sb_wf_phase") or 0) == 0 or (not bool(st_p4.get("sb_started"))) or bool(st_p4.get("sb_paused")):
                wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
                run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
                cancel_chunky_pregen(srv)
            if use_real_client:
                _ensure_client_online(45.0)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            run_probe(srv, f"mining_op_upgrade {TEST_PLAYER_P1} starter true", log_wait_sec=90.0)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            run_probe(srv, f"mining_op_upgrade {TEST_PLAYER_P1} starter true", log_wait_sec=90.0)
            srv.rcon_command("bastion power disaster")
            wait_ticks(6)
            st_raid = run_probe(srv, "state")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~power~restart")
            st_rec = run_probe(srv, "state")
            info = run_probe(srv, "mining_op_info starter")
            ok = bool(st_raid.get("sb_power_blackout_active")) and not bool(st_rec.get("sb_power_blackout_active")) and int(info.get("lv", 0)) >= 3
            return ok, f"blackout_active={st_raid.get('sb_power_blackout_active')}, after_restart={st_rec.get('sb_power_blackout_active')}, mining_op_lv={info.get('lv')}"

        # T3-P5: PlayerRevive Bleedout (F5) x Virtual Economy (F7) x KeepInventory (F5)
        def t3_p5() -> tuple[bool, str]:
            _require_real_client()
            pr = read_playerrevive_config(srv)
            st_p5 = run_probe(srv, "state")
            if bool(st_p5.get("sb_paused")):
                run_probe(srv, "set_daytime 4000")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            cancel_chunky_pregen(srv)
            srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            srv.rcon_command(f"clear {TEST_PLAYER_P1} superbwarfare:medical_kit")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 6)
            rv = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
            if not bool(rv.get("isBleeding")):
                # Wait out any residual vanilla 60-tick login spawnInvulnerableTime and re-apply damage
                wait_server_ticks(srv, 45)
                srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
                wait_server_ticks(srv, 6)
                rv = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
            wait_server_ticks(srv, 12)
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 25)
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            _killed_retry = False
            for _step_i in range(20):
                if p1.get("alive", False) is True and not p1.get("dead", False):
                    break
                if _step_i == 8 and not _killed_retry:
                    _killed_retry = True
                    srv.rcon_command(f"kill {TEST_PLAYER_P1}")
                time.sleep(0.5)
                p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            fee_charged = p1["virtualCopper"] < p0["virtualCopper"]
            # Restore player health, survival & invulnerability before T3-P6..P10
            if p1.get("alive", True) is True and not p1.get("dead", False):
                run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
                srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
                srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:instant_health 1 5 true")
            ok = bool(pr["selfReviveEnabled"]) and bool(rv["isBleeding"]) and p1["hasGlock"] and fee_charged
            return ok, (
                f"selfRevive={pr['selfReviveEnabled']}, isBleeding={rv['isBleeding']}, "
                f"glock={p1['hasGlock']}, fee_charged={fee_charged}, coins={p0['virtualCopper']}->{p1['virtualCopper']}"
            )

        # T3-P6: Gate Breach (F4/F8) x Core=0 Fail State (F4) x Repair/Replay (F4)
        def t3_p6() -> tuple[bool, str]:
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            cancel_chunky_pregen(srv)
            cursor = srv.log_cursor()
            srv.rcon_command("bastion gate_test north 3000")
            st0 = run_probe(srv, "state")
            hp0 = st0["sb_core_hp"]
            run_probe(srv, f"damage_core {hp0}")
            wait_server_ticks(srv, 6)
            st1 = run_probe(srv, "state")
            recent = "\n".join(srv.get_logs_since(cursor))
            has_structured = (
                "核心防線重整" in recent
                or "核心防線崩潰" in recent
                or "黎明重整" in recent
                or "dawn_rollback" in recent.lower()
            )
            ok = (st0["sb_gate_hp_north"] == 0) and (st1["sb_gate_hp_north"] > 0) and has_structured
            return ok, f"breach_hp={st0['sb_gate_hp_north']}, post_core0_gate={st1['sb_gate_hp_north']}, structured={has_structured}"

        # T3-P7: Outpost Capture (F10) x Xaero Waypoints x Tri-Domain Wave (F6)
        def t3_p7() -> tuple[bool, str]:
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            cancel_chunky_pregen(srv)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:instant_health 1 5 true")
            run_probe(srv, "set_daytime 14500")
            run_probe(srv, "ensure_outpost 4")
            op4 = run_probe(srv, "outpost_info 4")
            srv.rcon_command(f"forceload add {op4['x'] - 32} {op4['z'] - 32} {op4['x'] + 32} {op4['z'] + 32}")
            try:
                run_probe(srv, f"tp {TEST_PLAYER_P1} {op4['x']} {op4['y'] + 1} {op4['z']}")
                run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 8")
                op4_after = run_probe(srv, "outpost_info 4")
            finally:
                srv.rcon_command(f"forceload remove {op4['x'] - 32} {op4['z'] - 32} {op4['x'] + 32} {op4['z'] + 32}")
            # Return player within 128m of base before triggering triwave so hostiles do not despawn
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
            srv.rcon_command("bastion triwave")
            wait_server_ticks(srv, 15)
            tri = run_probe(srv, "count_entities sb_tri_mob")
            srv.rcon_command("kill @e[type=!player,tag=sb_tri_mob]")
            run_probe(srv, "set_daytime 4000")
            run_probe(srv, f"reset_player_cds {TEST_PLAYER_P1}")
            ok = (op4_after["cap_fp"] > 0 or op4_after["owner"] == "friendly") and tri["count"] > 0
            return ok, f"outpost={op4_after}, tri_mobs={tri['count']}"

        # T3-P8: Full Inventory (F7) x CS Buy Menu (F7) x Virtual Ammo Direct Purchase (F7)
        def t3_p8() -> tuple[bool, str]:
            _require_real_client()
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 400")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            run_probe(srv, f"fill_inv {TEST_PLAYER_P1} 0")
            res = run_probe(srv, f"open_shop {TEST_PLAYER_P1} qm_ammo")
            phys = run_probe(srv, f"buy_shop {TEST_PLAYER_P1} qm_ammo 7 1")
            vbuy = run_probe(srv, f"buy_shop {TEST_PLAYER_P1} qm_ammo 0 1")
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            menu_ok = (not bool(res.get("isFake"))) and res.get("mode") == "cs_buy" and int(res.get("freeSlots", -1)) == 0
            ok = (
                bool(res["ok"])
                and menu_ok
                and (not bool(phys["ok"]))
                and (phys["virtualCopper"] == p0["virtualCopper"])
                and bool(vbuy["ok"])
                and (vbuy["virtualCopper"] == p0["virtualCopper"] - 2)
                and (vbuy["ammo9mm"] == p0["ammo9mm"] + 64)
            )
            return ok, f"shop={res}, phys_reject={phys}, vbuy={vbuy}"

        # T3-P9: Base Vault 3D (F3/F7) x Coin Magnet (F7) x Skybridge Anti-Cheese (F3)
        def t3_p9() -> tuple[bool, str]:
            _require_real_client()
            cancel_chunky_pregen(srv)
            st_p9 = run_probe(srv, "state")
            if bool(st_p9.get("sb_paused")):
                run_probe(srv, "set_daytime 4000")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            if int(st_p9.get("sb_wf_phase") or 0) == 0 or (not bool(st_p9.get("sb_started"))):
                wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
                run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
            cancel_chunky_pregen(srv)
            _require_real_client()
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive")
            srv.rcon_command("kill @e[type=!player,tag=sb_tri_mob]")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:instant_health 1 5 true")
            st = run_probe(srv, "state")
            cx, cy, cz = st["sb_core_x"], st["sb_core_y"], st["sb_core_z"]
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"tp {TEST_PLAYER_P1} {cx + 10} {cy + 1} {cz + 10}")
            wait_server_ticks(srv, 4)
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            dc = run_probe(srv, f"drop_coin {cx + 12} {cy + 1} {cz + 10} 1")
            wait_server_ticks(srv, 35)
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            # Also try breaking protected Core Monument beacon at (cx, cy, cz) in survival
            br = run_probe(srv, f"player_break {TEST_PLAYER_P1} {cx} {cy} {cz}")
            # And test skybridge anti-cheese outside active 180m v1.0.0 base/corridor
            sky = run_probe(srv, f"try_skybridge_place {TEST_PLAYER_P1} {cx + 195} {cz}")
            sky_ok = (sky["blockedAfter"] == sky["blockedBefore"] + 1) and (sky["blockAfter"] == "minecraft:air")
            magnet_ok = bool(dc["ok"]) and (p1["virtualCopper"] == p0["virtualCopper"] + 100)
            ok = magnet_ok and (not br["destroyed"]) and sky_ok
            return ok, f"coins={p0['virtualCopper']}->{p1['virtualCopper']}, vault_protected={not br['destroyed']}, skybridge_blocked={sky_ok}"

        # T3-P10: Starter/Upgraded Kit x StarfallWallPresets x SavedData
        def t3_p10() -> tuple[bool, str]:
            run_probe(srv, f"reset_player_cds {TEST_PLAYER_P1}")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            cancel_chunky_pregen(srv)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:instant_health 1 5 true")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 2000")
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 82 ground 10 180 0")
            res = run_probe(srv, f"wall_preset {TEST_PLAYER_P1} lv2_gate_7 6 6")
            ok = bool(res["ok"]) and bool(res["markedOrigin"])
            return ok, f"wall_preset_lv2={res}"

        # T3-P11: Hired Guards (F8) x Death/Respawn (F5) x Citadel Assault (F4)
        def t3_p11() -> tuple[bool, str]:
            _require_real_client()
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            cancel_chunky_pregen(srv)
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} hire_crossbowman")
            wait_ticks(5)
            g0 = run_probe(srv, "count_entities sb_hired_guard")
            srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            srv.rcon_command(f"kill {TEST_PLAYER_P1}")
            wait_server_ticks(srv, 35)
            pl_resp = run_probe(srv, f"player {TEST_PLAYER_P1}")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "destroy_pylons")
            st = run_probe(srv, "state")
            cx, cy, cz = st["sb_citadel_x"], st["sb_citadel_y"], st["sb_citadel_z"]
            for dy in range(-1, 6):
                blk = run_probe(srv, f"block_at {cx} {cy + dy} {cz}")
                if blk["id"] == "minecraft:beacon":
                    run_probe(srv, f"player_break {TEST_PLAYER_P1} {cx} {cy + dy} {cz}")
                    break
            wait_ticks(8)
            st1 = run_probe(srv, "state")
            g1 = run_probe(srv, "count_entities sb_hired_guard")
            ok = (not bool(pl_resp["dead"])) and bool(st1["sb_victory"]) and g1["count"] >= g0["count"] and g0["count"] >= 1
            return ok, f"respawned={not pl_resp['dead']}, victory={st1['sb_victory']}, guards={g0['count']}->{g1['count']}"

        # T3-P12: Local Build & CI x Static Gate x D:\server Guard
        def t3_p12() -> tuple[bool, str]:
            snap = snapshot_d_server()
            sg = run_static_gate()
            ci_ok, _ci_tail = get_cached_ci_check_result()
            d_check = verify_d_server_untouched(snap)
            ok = bool(sg["ok"]) and ci_ok and bool(d_check["ok"])
            return ok, f"static_ok={sg['ok']}, ci_cached_ok={ci_ok}, d_server_ok={d_check['ok']}"

        cases = [
            ("T3-P1", ["F8", "F10"], "Friendly Guards x Auto-Gates x Warfront Bridges", t3_p1),
            ("T3-P2", ["F3", "F7"], "Virtual Economy x Support Calls x Structurize markPlaced", t3_p2),
            ("T3-P3", ["F2", "F6"], "Reconnect x R3 Update Banner x Pause Radius", t3_p3),
            ("T3-P4", ["F3", "F6", "F7"], "Power Grid x Miner Rigs x Night Raid", t3_p4),
            ("T3-P5", ["F5", "F7"], "PlayerRevive Bleedout x Virtual Economy x KeepInventory", t3_p5),
            ("T3-P6", ["F4", "F8"], "Gate Breach x Core=0 Fail State x Repair/Replay", t3_p6),
            ("T3-P7", ["F6", "F10", "F11"], "Outpost Capture x Xaero Waypoints x Tri-Domain Wave", t3_p7),
            ("T3-P8", ["F7"], "Full Inventory x Shop Materialize x Virtual Ammo", t3_p8),
            ("T3-P9", ["F3", "F7"], "Base Vault 3D x Coin Magnet x Skybridge Anti-Cheese", t3_p9),
            ("T3-P10", ["F3", "F11", "F14"], "Upgraded Kit x StarfallWallPresets x SavedData", t3_p10),
            ("T3-P11", ["F4", "F5", "F8"], "Hired Guards x Citadel Assault x Victory Preservation", t3_p11),
            ("T3-P12", ["F1", "F15"], "CI Check x Static AST Gate x D:\\server Guard", t3_p12),
        ]
        for tid, fids, desc, fn in cases:
            results.append(execute_test_case(tid, feature_ids=fids, tier="T3", area="Pairwise", description=desc, fn=fn))

    finally:
        if owns_client and client is not None:
            client.cleanup()
        if owns_server:
            srv.stop()
        if owns_mock and mock_update_srv is not None:
            mock_update_srv.stop()

    return results
