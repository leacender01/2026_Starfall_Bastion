"""Starfall Bastion 1.0 (v1.0.0) M2-M5 Black-Box Acceptance Suite.

Designed for Colab cloud E2E execution via suites.execute_test_case against
the observable behavioral contracts in SPEC.md sections 3-6 and ORIGINAL_REQUEST.md.
"""

from __future__ import annotations

import json
import re
from typing import Any
import zipfile

from config import BLUEPRINT_DIR, PACK_DIR, TEST_PLAYER_P1
from probe_bridge import cancel_chunky_pregen, read_playerrevive_config, run_probe, run_wf5_phase0_stepped, wait_overload_breather
from safety import is_dir, is_file, read_json_utf8, read_text_utf8, win_long_path
from suites import execute_test_case, is_case_selected, wait_server_ticks


_SIDECAR_JAR_NAME = "starfall_structurize_bridge-1.0.0.jar"


def _probe_ok(srv: Any, probe_name: str, key: str | None = None) -> tuple[bool, str]:
    res = run_probe(srv, f"{probe_name} {TEST_PLAYER_P1}", log_wait_sec=60.0)
    ok = bool(res.get("ok")) if key is None else bool(res.get(key))
    return ok, f"{probe_name}={json.dumps(res, ensure_ascii=False)[:500]}"


def _jar_has_classes(classes: tuple[str, ...]) -> tuple[bool, list[str]]:
    jar_p = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist" / _SIDECAR_JAR_NAME
    if not is_file(jar_p):
        return False, [f"missing_jar:{_SIDECAR_JAR_NAME}"]
    with zipfile.ZipFile(win_long_path(jar_p), "r") as zf:
        names = set(zf.namelist())
    missing = [c for c in classes if c not in names]
    return len(missing) == 0, missing


def _jar_class_contains_tokens(cls_rel: str, tokens: tuple[bytes, ...]) -> tuple[bool, list[str]]:
    jar_p = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist" / _SIDECAR_JAR_NAME
    if not is_file(jar_p):
        return False, [f"missing_jar:{_SIDECAR_JAR_NAME}"]
    with zipfile.ZipFile(win_long_path(jar_p), "r") as zf:
        if cls_rel not in zf.namelist():
            return False, [f"missing_cls:{cls_rel}"]
        raw = zf.read(cls_rel)
    missing = [t.decode("utf-8", errors="replace") for t in tokens if t not in raw]
    return len(missing) == 0, missing


def run_v1_acceptance_suite(srv: Any) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    v1_ids = (
        *(f"M{m}-A{i}" for m in (2, 3, 4, 5) for i in range(1, 6)),
        *(f"WF5-A{i}" for i in range(1, 7)),
    )
    if srv.is_running() and any(is_case_selected(cid, tier="V1") for cid in v1_ids):
        st_v1 = run_probe(srv, "state")
        if int(st_v1.get("sb_wf_phase") or 0) == 0 or (not bool(st_v1.get("sb_started"))) or bool(st_v1.get("sb_paused")):
            cancel_chunky_pregen(srv)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
            run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
            cancel_chunky_pregen(srv)
            wait_server_ticks(srv, 4)

    # ---- M2: Corridor, Mountain Roads, Irregular HQ & 3-Tier Destruction ----
    def m2_corridor_guard() -> tuple[bool, str]:
        ch_p = PACK_DIR / "00_pack_charter.json"
        ch = read_json_utf8(ch_p) if is_file(ch_p) else {}
        specs = ch.get("gameplay_specs") or {}
        anti_cheese = str((specs.get("v02_expansion") or {}).get("anti_cheese", ""))
        corridor_ok = (specs.get("frontline_corridor_m") == 180) or ("180m" in anti_cheese)
        dig_ok, dig_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallCorridorBridge.class",
            (b"CORRIDOR_SAFE_LIMIT", b"LOCAL_DIG_MAX_DEPTH", b"isInsideCorridor"),
        )
        ok, msg = _probe_ok(srv, "m2_corridor_sapper_verify", "corridorOk")
        return bool(corridor_ok and dig_ok and ok), f"charter_180m={corridor_ok}, dig_missing={dig_missing}, {msg}"

    def m2_sapper_construction() -> tuple[bool, str]:
        return _probe_ok(srv, "m2_corridor_sapper_verify", "sapperBuildOk")

    def m2_irregular_hq_and_roads() -> tuple[bool, str]:
        ok_hq, msg_hq = _probe_ok(srv, "m2_corridor_sapper_verify", "hqPolygonOk")
        ok_rd, msg_rd = _probe_ok(srv, "m2_corridor_sapper_verify", "roadsOk")
        topo_res = run_probe(srv, "r5_outpost_topology_roads_verify")
        return bool(ok_hq and ok_rd and topo_res.get("ok")), f"{msg_hq}; {msg_rd}; topo={topo_res.get('ok')}"

    def m2_destruction_and_holo_client() -> tuple[bool, str]:
        has_cls, missing = _jar_has_classes(
            (
                "com/starfall/bridge/StarfallCorridorBridge.class",
                "com/starfall/bridge/StarfallWallPresets.class",
                "com/starfall/bridge/client/StarfallHoloBuilderClient.class",
            )
        )
        dmg_wire_ok, dmg_wire_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/client/StarfallHoloBuilderClient.class",
            (b"setClientDamagedConsumer", b"applyDamagedGhosts"),
        )
        ok_d, msg_d = _probe_ok(srv, "v076_0_verify", "outpostOk")
        return bool(has_cls and dmg_wire_ok and ok_d), f"missing_cls={missing}, dmg_wire_missing={dmg_wire_missing}, {msg_d}"

    def m2_power_raid_guard() -> tuple[bool, str]:
        return _probe_ok(srv, "m2_corridor_sapper_verify", "powerRaidOk")

    for tid, desc, fn in [
        ("M2-A1", "180m corridor (HQ/friendly vs enemy outpost), +4/+8m skybridge & >8m dig guard w/ lab exemption", m2_corridor_guard),
        ("M2-A2", "0% pass-through fort_frame -> 1-99% scaffolding -> 100% hammer, 3s salvage & timed_c4", m2_sapper_construction),
        ("M2-A3", "Irregular polygonal HQ terrace & progressive mountain roads (Lv0-Lv3)", m2_irregular_hq_and_roads),
        ("M2-A4", "3-tier tactical destruction (AC1-AC4 zero drops) & StarfallHoloBuilderClient class", m2_destruction_and_holo_client),
        ("M2-A5", "Base power capacity (sb_power_max_kw) & 0 HQ saboteurs while team at front", m2_power_raid_guard),
    ]:
        results.append(execute_test_case(tid, feature_ids=["M2"], tier="V1", area="M2", description=desc, fn=fn))

    # ---- M3: Two-Arm Crate Carry, Upkeep, Fleet Tow & VTOL Drones ----
    def m3_heavy_crate_carry() -> tuple[bool, str]:
        has_cls, missing = _jar_has_classes(
            (
                "com/starfall/bridge/StarfallLogisticsBridge.class",
                "com/starfall/bridge/StarfallCarryState.class",
                "com/starfall/bridge/client/StarfallCarryRenderer.class",
                "com/starfall/bridge/StarfallHoloNetwork$SyncCarryStatePayload.class",
            )
        )
        carry_guards_ok, guard_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallLogisticsBridge.class",
            (b"startCarryCrate", b"clearCarryCrateState", b"onEntityMount", b"ejectHeavyCratesFromPlayerToGround"),
        )
        bleed_drop_ok, bleed_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallCarryState.class",
            (b"dropCarriedWounded", b"toggleCarry", b"isCarryingWounded"),
        )
        ok_p, msg_p = _probe_ok(srv, "m3_logistics_upkeep_verify", "carryOk")
        return bool(has_cls and carry_guards_ok and bleed_drop_ok and ok_p), f"missing={missing}, guard_missing={guard_missing}, bleed_missing={bleed_missing}, {msg_p}"

    def m3_gantry_mine_rig() -> tuple[bool, str]:
        return _probe_ok(srv, "m3_logistics_upkeep_verify", "gantryOk")

    def m3_dual_mode_convoy_and_tp_gate() -> tuple[bool, str]:
        return _probe_ok(srv, "m3_logistics_upkeep_verify", "convoyUpkeepOk")

    def m3_fleet_tow_and_vtol() -> tuple[bool, str]:
        wreck_ok, wreck_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallLogisticsBridge.class",
            (b"isWreck", b"canRemoteTowVehicle", b"extractCargoToRelicChest", b"towEmptyVehicleAcrossChunks"),
        )
        has_legacy_cargo, _ = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallLogisticsBridge.class",
            (b"HAS_CARGO",),
        )
        ok_p, msg_p = _probe_ok(srv, "m3_logistics_upkeep_verify", "fleetTowOk")
        return bool(wreck_ok and (not has_legacy_cargo) and ok_p), f"wreck_missing={wreck_missing}, legacy_has_cargo={has_legacy_cargo}, {msg_p}"

    def m3_empty_pause_freeze() -> tuple[bool, str]:
        st = run_probe(srv, "state")
        return ("sb_paused" in st and "sb_empty_paused" in st), f"pause_keys={{sb_paused:{st.get('sb_paused')},sb_empty_paused:{st.get('sb_empty_paused')}}}"

    for tid, desc, fn in [
        ("M3-A1", "Two-arm 3D carry roundtrip, VehicleContainerHandler drop, bleeding drop & maxStackSize(1) crates", m3_heavy_crate_carry),
        ("M3-A2", "Open-Pit Gantry Mine, triggerGantryCrane & hq_craft_crate/hq_forge_deposit handlers", m3_gantry_mine_rig),
        ("M3-A3", "Dual-mode convoy BFS (base_*->op_*), Lv4 upkeep & Teleport Hub heavy crate rejection", m3_dual_mode_convoy_and_tp_gate),
        ("M3-A4", "Independent !isWreck() fleet cap, empty-vehicle towing (relic chest cargo drop, OCCUPIED reject) & VTOL drones", m3_fleet_tow_and_vtol),
        ("M3-A5", "0-player/AFK pause freeze telemetry keys present", m3_empty_pause_freeze),
    ]:
        results.append(execute_test_case(tid, feature_ids=["M3"], tier="V1", area="M3", description=desc, fn=fn))

    # ---- M4: EasyNPC 5+1 AI, Creep Ecology, Inner-Room Capture & Beacons ----
    def m4_combat_turret_bridges() -> tuple[bool, str]:
        tur_p = BLUEPRINT_DIR / "manual_overrides" / "config" / "tacz_turrets-server.toml"
        tur_ok = bool(re.search(r"consumeAmmo\s*=\s*true", read_text_utf8(tur_p))) if is_file(tur_p) else False
        ok_p, msg_p = _probe_ok(srv, "m4_combat_ai_wipe_verify", "combatBridgeOk")
        return bool(tur_ok and ok_p), f"consumeAmmo={tur_ok}, {msg_p}"

    def m4_easynpc_faction_tags() -> tuple[bool, str]:
        hot_ok, hot_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallServerHotpaths.class",
            (b"sb_enemy_soldier", b"sb_allies"),
        )
        ok_p, msg_p = _probe_ok(srv, "m4_combat_ai_wipe_verify", "aiRolesOk")
        return bool(hot_ok and ok_p), f"hot_missing={hot_missing}, {msg_p}"

    def m4_downed_bleedout_and_wipe_rules() -> tuple[bool, str]:
        ch_p = PACK_DIR / "00_pack_charter.json"
        ch = read_json_utf8(ch_p) if is_file(ch_p) else {}
        specs = ch.get("gameplay_specs") or {}
        revive_specs = specs.get("revive_and_death") or {}
        charter_bleed = revive_specs.get("downed_timer_seconds", specs.get("downed_bleedout_sec"))
        pr = read_playerrevive_config(srv)
        carry_hand_ok, hand_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallLogisticsBridge.class",
            (b"MAIN_HAND",),
        )
        ok_p, msg_p = _probe_ok(srv, "m4_combat_ai_wipe_verify", "playerReviveOk")
        ok = bool(ok_p and carry_hand_ok and charter_bleed == 75 and pr.get("bleedTime") == 1500)
        return ok, f"charter_bleed={charter_bleed}, pr_bleed={pr.get('bleedTime')}, hand_missing={hand_missing}, {msg_p}"

    def m4_multiseed_and_ration_gear() -> tuple[bool, str]:
        mod_p = BLUEPRINT_DIR / "mod_list.json"
        mod_data = read_json_utf8(mod_p) if is_file(mod_p) else {}
        mods_arr = mod_data.get("mods") or []
        notes_tot = (mod_data.get("_notes") or {}).get("total_mods")
        mod_ok = (notes_tot == 117) and (len(mods_arr) == 117)
        ok_r, msg_r = _probe_ok(srv, "m4_combat_ai_wipe_verify", "cycleAndRationOk")
        return bool(mod_ok and ok_r), f"total_mods_117={mod_ok}({notes_tot}), {msg_r}"

    def m4_mixins_and_threat_curve() -> tuple[bool, str]:
        has_cls, missing = _jar_has_classes(
            (
                "com/starfall/bridge/mixin/MffsForceFieldBlockImplMixin.class",
                "com/starfall/bridge/mixin/SuperbWarfareVehicleMixin.class",
                "com/starfall/bridge/mixin/VehicleMotionUtilsMixin.class",
                "com/starfall/bridge/mixin/ReviveEventServerMixin.class",
                "com/starfall/bridge/mixin/BleedingMixin.class",
                "com/starfall/bridge/mixin/PlayerPoseMixin.class",
                "com/starfall/bridge/mixin/ClientPreventGunClickMixin.class",
                "com/starfall/bridge/mixin/AimKeyMixin.class",
                "com/starfall/bridge/mixin/XaeroMinimapRendererMixin.class",
                "com/starfall/bridge/mixin/XaeroRadarRendererMixin.class",
                "com/starfall/bridge/mixin/XaeroWaypointTeleportMixin.class",
                "com/starfall/bridge/mixin/XaeroMinimapProcessorMixin.class",
                "com/starfall/bridge/mixin/XaeroWorldMapCaveTpMixin.class",
                "com/starfall/bridge/mixin/NeatHealthBarRendererMixin.class",
            )
        )
        ch_p = PACK_DIR / "00_pack_charter.json"
        ch_txt = read_text_utf8(ch_p) if is_file(ch_p) else ""
        threat_80_20 = ("80" in ch_txt and "20" in ch_txt)
        return bool(has_cls and threat_80_20), f"b01_b06_missing={missing}, threat_80_20={threat_80_20}"

    for tid, desc, fn in [
        ("M4-A1", "EasyNPC 5+1 AI combat bridge, setWartimeLockdown & tacz-turrets consumeAmmo=true", m4_combat_turret_bridges),
        ("M4-A2", "Explicit enemy faction tags (4 tags) override easy_npc defaults", m4_easynpc_faction_tags),
        ("M4-A3", "75s bleedout, aiMedicReviveStep progress, MAIN_HAND carry guard & legacy escort retired", m4_downed_bleedout_and_wipe_rules),
        ("M4-A4", "Multi-seed [20260101,1,99999,42] r>24 road exclusion, midX/midZ & ration/field kit", m4_multiseed_and_ration_gear),
        ("M4-A5", "All B-01..B-06 mixins compiled in sidecar JAR & 80/20 charter threat curve", m4_mixins_and_threat_curve),
    ]:
        results.append(execute_test_case(tid, feature_ids=["M4"], tier="V1", area="M4", description=desc, fn=fn))

    # ---- M5: 5-Surface Native UI, Interiors & Ballistix Citadel Endgame ----
    def m5_native_ui_terminals() -> tuple[bool, str]:
        ok_u, msg_u = _probe_ok(srv, "m5_ui_citadel_verify", "uiBridgesOk")
        ok_t, msg_t = _probe_ok(srv, "m5_ui_citadel_verify", "terminalHandlersOk")
        router_cls_ok, router_cls_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallTerminalRouter.class",
            (b"sb_convoy_mode",),
        )
        srv_scripts_dir = BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "server_scripts"
        hubs_txt = read_text_utf8(srv_scripts_dir / "starfall_sys_hubs_ux.js") if is_file(srv_scripts_dir / "starfall_sys_hubs_ux.js") else ""
        ind_txt = read_text_utf8(srv_scripts_dir / "starfall_sys_industry_logistics.js") if is_file(srv_scripts_dir / "starfall_sys_industry_logistics.js") else ""
        jar_p = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist" / _SIDECAR_JAR_NAME
        router_raw = ""
        if is_file(jar_p):
            with zipfile.ZipFile(win_long_path(jar_p), "r") as zf:
                if "com/starfall/bridge/StarfallTerminalRouter.class" in zf.namelist():
                    router_raw = zf.read("com/starfall/bridge/StarfallTerminalRouter.class").decode("utf-8", errors="replace")
        combined_router_txt = router_raw + "\n" + hubs_txt + "\n" + ind_txt
        req_actions = ("medbay", "tp_ring", "spawn_scout_jeep", "upgrade_outpost", "req_c4_breach", "sb_convoy_mode")
        router_missing = [tok for tok in req_actions if tok not in combined_router_txt]
        router_ok = bool(router_cls_ok and not router_missing)
        click_hits: list[str] = []
        if is_dir(srv_scripts_dir):
            for jp in sorted(srv_scripts_dir.glob("*.js")):
                if "clickEvent" in read_text_utf8(jp):
                    click_hits.append(jp.name)
        return bool(ok_u and ok_t and router_ok and not click_hits), f"router_cls_missing={router_cls_missing}, router_missing={router_missing}, clickEvent_files={click_hits}, {msg_u}; {msg_t}"

    def m5_client_screens_and_renderers() -> tuple[bool, str]:
        has_cls, missing = _jar_has_classes(
            (
                "com/starfall/bridge/StarfallCitadelBridge.class",
                "com/starfall/bridge/StarfallTerminalRouter.class",
                "com/starfall/bridge/client/StarfallSoldierRenderer.class",
                "com/starfall/bridge/client/StarfallCalloutOverlay.class",
                "com/starfall/bridge/client/StarfallHudClient.class",
                "com/starfall/bridge/client/StarfallSandTableScreen.class",
                "com/starfall/bridge/client/StarfallOutpostTerminalScreen.class",
                "com/starfall/bridge/client/StarfallQuartermasterScreen.class",
                "com/starfall/bridge/client/StarfallGarageScreen.class",
                "com/starfall/bridge/client/StarfallTacticalPhoneScreen.class",
                "com/starfall/bridge/client/StarfallEscSettingsScreen.class",
                "com/starfall/bridge/client/StarfallVictoryMvpScreen.class",
                "com/starfall/bridge/client/StarfallArmoryClassScreen.class",
                "com/starfall/bridge/client/StarfallTpMapScreen.class",
            )
        )
        sand_ok, sand_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/client/StarfallSandTableScreen.class",
            (b"relaxed", b"standard", b"nightmare"),
        )
        return bool(has_cls and sand_ok), f"missing_ui_cls={missing}, sand_missing={sand_missing}"

    def m5_citadel_endgame_paths() -> tuple[bool, str]:
        ch_p = PACK_DIR / "00_pack_charter.json"
        ch = read_json_utf8(ch_p) if is_file(ch_p) else {}
        specs = ch.get("gameplay_specs") or {}
        endgame_txt = str((specs.get("building_defense_and_endgame") or {}).get("endgame_nuke_targeting", ""))
        holdout_ok = (specs.get("citadel_nuke_holdout_sec") == 180) or ("180s" in endgame_txt)
        bal_p = BLUEPRINT_DIR / "manual_overrides" / "config" / "ballistix-common.toml"
        bal_txt = read_text_utf8(bal_p) if is_file(bal_p) else ""
        bal_range_ok = bool(re.search(r"1[6-9]\d\d|[2-9]\d{3}", bal_txt))
        icbm_ok, icbm_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallCitadelBridge.class",
            (b"launchRealIcbm", b"hasMissile"),
        )
        mffs_ok, mffs_missing = _jar_class_contains_tokens(
            "com/starfall/bridge/StarfallMffsFilterHelper.class",
            (b"registerCitadelForceFieldZone", b"isEnemyCitadelField", b"shouldBypassCollision"),
        )
        ok_c, msg_c = _probe_ok(srv, "m5_ui_citadel_verify", "citadelBridgeOk")
        ok_v76, msg_v76 = _probe_ok(srv, "v076_0_verify", "citadelOk")
        return bool(holdout_ok and bal_range_ok and icbm_ok and mffs_ok and ok_c and ok_v76), f"holdout_ok={holdout_ok}, bal_range={bal_range_ok}, icbm_missing={icbm_missing}, mffs_missing={mffs_missing}, {msg_c}; {msg_v76}"

    def m5_ambient_crew_and_convoy_log() -> tuple[bool, str]:
        return _probe_ok(srv, "m5_ui_citadel_verify", "ambientCrewOk")

    def m5_poi_zero_beacons_gate() -> tuple[bool, str]:
        m1 = run_probe(srv, f"m1_baseline_verify {TEST_PLAYER_P1}", log_wait_sec=20.0)
        poi = run_probe(srv, "r3_loot_shop_cleanup_verify")
        ok = bool(m1.get("economyAndLootOk")) and bool(poi.get("ok"))
        return ok, f"m1_econ_loot={m1.get('economyAndLootOk')}, poi={poi.get('ok')}"

    for tid, desc, fn in [
        ("M5-A1", "5-surface TerminalRouter parity (medbay/tp_ring/actions), tactical_phone & zero clickEvent", m5_native_ui_terminals),
        ("M5-A2", "Stage-2 native UI screens (SandTable difficulties), SoldierRenderer & CalloutOverlay", m5_client_screens_and_renderers),
        ("M5-A3", "Citadel Path A 180s holdout, Path B launchRealIcbm/hasMissile/VirtualMissile & B-01 shield zones", m5_citadel_endgame_paths),
        ("M5-A4", "sb_friendly_fire, sb_ambient_crew_count, sb_power_max_kw parity & _sb_cmdConvoyLog", m5_ambient_crew_and_convoy_log),
        ("M5-A5", "All 9 POI/crater/wilderness loot tables free of beacons and legacy clutter", m5_poi_zero_beacons_gate),
    ]:
        results.append(execute_test_case(tid, feature_ids=["M5"], tier="V1", area="M5", description=desc, fn=fn))

    # ---- Warfront v5 Acceptance Suite (WF5-A1 .. WF5-A6) ----
    def wf5_schema_and_contour() -> tuple[bool, str]:
        cls_ok, missing = _jar_has_classes(
            (
                "com/starfall/bridge/StarfallWarfrontStore.class",
                "com/starfall/bridge/StarfallNoiseScanner.class",
                "com/starfall/bridge/StarfallHoloNetwork$SyncContourGridPayload.class",
                "com/starfall/bridge/StarfallHoloNetwork$SyncSandTableStatePayload.class",
                "com/starfall/bridge/StarfallHoloNetwork$SandTableActionPayload.class",
                "com/starfall/bridge/StarfallHoloNetwork$HoloSpurActionPayload.class",
                "com/starfall/bridge/StarfallHoloNetwork$SyncHoloSpursPayload.class",
            )
        )
        res = run_probe(srv, f"wf5_schema_and_contour_verify {TEST_PLAYER_P1}", log_wait_sec=20.0)
        ok = bool(cls_ok and res.get("ok"))
        return ok, f"missing={missing}, res={res}"

    def wf5_phase0_rerolls_relocate() -> tuple[bool, str]:
        res = run_wf5_phase0_stepped(srv, TEST_PLAYER_P1, log_wait_sec=60.0)
        return bool(res.get("ok")), f"phase0={res}"

    def wf5_mining_ruins_pois() -> tuple[bool, str]:
        wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
        res = run_probe(srv, f"wf5_mining_ruins_pois_verify {TEST_PLAYER_P1}", log_wait_sec=120.0)
        return bool(res.get("ok")), f"mining_ruins_pois={res}"

    def wf5_3d_roads_clearance() -> tuple[bool, str]:
        wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
        run_probe(srv, f"wf5_3d_roads_clearance_verify {TEST_PLAYER_P1} prep", log_wait_sec=90.0)
        wait_server_ticks(srv, 2)
        res = run_probe(srv, f"wf5_3d_roads_clearance_verify {TEST_PLAYER_P1}", log_wait_sec=90.0)
        return bool(res.get("ok")), f"roads_3d={res}"

    def wf5_convoys_towing_damaged() -> tuple[bool, str]:
        wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
        res = run_probe(srv, f"wf5_convoys_towing_damaged_verify {TEST_PLAYER_P1}", log_wait_sec=120.0)
        return bool(res.get("ok")), f"convoys_tow_damaged={res}"

    def wf5_holo_spur() -> tuple[bool, str]:
        jar_p = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist" / _SIDECAR_JAR_NAME
        ui_texts_p = BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "assets" / "starfall_bastion" / "ui_content" / "ui_texts.json"
        ui_hammer_txt = (
            json.dumps((read_json_utf8(ui_texts_p).get("radial") or {}).get("hammer") or {}, ensure_ascii=False)
            if is_file(ui_texts_p)
            else ""
        )
        radial_ok = False
        legacy_radial_present = True
        if is_file(jar_p):
            with zipfile.ZipFile(win_long_path(jar_p), "r") as zf:
                cname = "com/starfall/bridge/client/StarfallRadialScreen.class"
                if cname in zf.namelist():
                    raw = zf.read(cname)
                    has_spur_label = (
                        ("全息支線".encode("utf-8") in raw)
                        or ("戰術支線".encode("utf-8") in raw)
                    ) and ("戰術支線" in ui_hammer_txt)
                    radial_ok = has_spur_label and (b"TOGGLE_HOLO_SPUR" in raw)
                    legacy_radial_present = ("礦點挖機".encode("utf-8") in raw) or ("礦點挖機" in ui_hammer_txt)
        res = run_probe(srv, f"wf5_holo_spur_verify {TEST_PLAYER_P1}", log_wait_sec=25.0)
        ok = bool(radial_ok and (not legacy_radial_present) and res.get("ok"))
        return ok, f"radial_ok={radial_ok}, legacy_radial_present={legacy_radial_present}, spur={res}"

    for tid, desc, fn in [
        ("WF5-A1", "warfront_3d.json schema v5, zero legacy NBT keys, 80x80 OCEAN_FLOOR_WG GZIP < 4096B & HoloNetwork payloads", wf5_schema_and_contour),
        ("WF5-A2", "Phase 0 max(120m, outerR+18) pull-back & build ban, coop 10s CAS lock/CD, dual scale (14-18/20-26) & T1-T3 free rerolls/hot-relocate", wf5_phase0_rerolls_relocate),
        ("WF5-A3", "25-30% mining outposts + >=1 starter Lv1, 4 crate tiers, Flank POIs, ruin_lv0 restore, T1-T5 Citadel shield & Lv0->Lv3 clean widen", wf5_mining_ruins_pois),
        ("WF5-A4", "3D roads/bridges/tunnels (queryRoadDeckAt, >=6 headroom, light>=8, bedrock+3/sea+1, AC4 vault/retaining, piers, sea ladders, ice/lava)", wf5_3d_roads_clearance),
        ("WF5-A5", "Convoy 4-state FSM + 112m/128m hysteresis, empty towing across unloaded chunks (relic chest, OCCUPIED reject) & DAMAGED dawn survival + coop repair", wf5_convoys_towing_damaged),
        ("WF5-A6", "Hammer radial holo spur (zero legacy miner slice), Create-style spline constraints, 0->100% build, 100% refund & AI exclusion", wf5_holo_spur),
    ]:
        results.append(execute_test_case(tid, feature_ids=["WF5"], tier="V1", area="WF5", description=desc, fn=fn))

    return results
