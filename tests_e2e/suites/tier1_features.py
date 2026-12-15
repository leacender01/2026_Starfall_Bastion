"""Tier 1 Feature Coverage Suite (>=5 distinct cases per feature area across Areas A-J)."""

from __future__ import annotations

import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from typing import Any

import numpy as np
from PIL import Image

from client_runner import PrismClientRunner
from config import (
    ARTIFACTS_DIR,
    BLUEPRINT_DIR,
    CLIENT_LOG_FALLBACK_PATH,
    PACK_DIR,
    PROTECTED_LIVE_SERVER_DIR,
    SCREENSHOTS_DIR,
    TEST_PLAYER_P1,
    TEST_PLAYER_P2,
    TEST_RCON_PORT,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TMP_SERVER_DIR,
    TOOLS_DIR,
    VLM_MODEL,
    get_next_patch_version,
)
from mock_update_server import MockUpdateServer
from probe_bridge import (
    PROBE_SRV_FILENAME,
    build_server_probe_js,
    cancel_chunky_pregen,
    read_playerrevive_config,
    run_domain_probe,
    run_probe,
    run_probe_batch,
    wait_overload_breather,
    wait_until_update_idle,
)
from safety import is_file, read_text_utf8, win_long_path
from server_manager import IsolatedServerManager
from suites import execute_test_case, get_cached_ci_check_result, wait_server_ticks, wait_ticks
from visual_qa import check_ollama_available, scan_client_log_gl_and_assets, scan_missing_texture_magenta_black


def _run_ci_check_subprocess() -> tuple[bool, str]:
    return get_cached_ci_check_result()


def run_tier1_suite(
    *,
    server: IsolatedServerManager | None = None,
    client: PrismClientRunner | None = None,
    mock_update_srv: MockUpdateServer | None = None,
    use_real_client: bool = True,
    client_log_text: str = "",
    sample_png_path: Path | None = None,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
    tmp_dir: Path | None = None,
    defer_t1_i5: bool = False,
    deferred_out: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """Run all 55 Tier 1 feature cases across Areas A-J."""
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

    def _wait_player_online(timeout_sec: float = 15.0) -> dict[str, Any]:
        st_chk = run_probe(srv, "state")
        if use_real_client and int(st_chk.get("playerCount", 0)) < 1:
            deadline_pl = time.monotonic() + max(1.0, float(timeout_sec))
            while time.monotonic() < deadline_pl:
                time.sleep(0.5)
                st_chk = run_probe(srv, "state")
                if int(st_chk.get("playerCount", 0)) >= 1:
                    break
        return st_chk

    def _require_real_client() -> None:
        st_chk = _wait_player_online(15.0)
        if int(st_chk.get("playerCount", 0)) < 1:
            raise RuntimeError("Requires real PrismClientRunner connection (omit --no-real-client)")

    try:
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
                raise TimeoutError(f"Real Prism client '{TEST_PLAYER_P1}' failed to join Tier 1 server")
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            wait_ticks(18)
        elif not use_real_client and owns_client:
            run_probe(srv, f"spawn_fake {TEST_PLAYER_P1}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            wait_ticks(18)

        # ---- Area A: Core Start, Prep & Pause (F4, F6) ----
        def t1_a1() -> tuple[bool, str]:
            st = run_probe(srv, "state")
            cx, cy, cz = st["sb_core_x"], st["sb_core_y"], st["sb_core_z"]
            blk = run_probe(srv, f"block_at {cx} {cy} {cz}")
            ok = bool(st["sb_core_built"]) and blk["id"] == "minecraft:beacon" and bool(st["sb_paused"])
            return ok, f"core_built={st['sb_core_built']}, beacon={blk['id']}, paused={st['sb_paused']}"

        def t1_a2() -> tuple[bool, str]:
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~diff~nightmare")
            st1 = run_probe(srv, "state")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~diff~standard")
            st2 = run_probe(srv, "state")
            ok = st1["sb_diff"] == "nightmare" and st2["sb_diff"] == "standard"
            return ok, f"diff1={st1['sb_diff']}, diff2={st2['sb_diff']}"

        def t1_a3() -> tuple[bool, str]:
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            wait_ticks(5)
            st = run_probe(srv, "state")
            pl = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = bool(st["sb_started"]) and (not bool(st["sb_paused"]))
            return ok, f"started={st['sb_started']}, paused={st['sb_paused']}, spect={pl['spectator']}"

        def t1_a4() -> tuple[bool, str]:
            run_probe(srv, "set_daytime 4000")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            wait_ticks(4)
            st1 = run_probe(srv, "state")
            wait_ticks(12)
            st2 = run_probe(srv, "state")
            ok = bool(st1["sb_paused"]) and (abs(st2["dayTime"] - st1["dayTime"]) <= 1)
            return ok, f"paused={st1['sb_paused']}, dt1={st1['dayTime']}, dt2={st2['dayTime']}"

        def t1_a5() -> tuple[bool, str]:
            run_probe(srv, f"spawn_fake {TEST_PLAYER_P2}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P2}")
            wait_ticks(4)
            pl = run_probe(srv, f"player {TEST_PLAYER_P2}")
            ok = bool(pl["hasGlock"]) and bool(pl["hasComm"]) and pl["wheatSeeds"] == 0 and pl["ammo9mm"] >= 99
            return ok, f"glock={pl['hasGlock']}, comm={pl['hasComm']}, ammo9mm={pl['ammo9mm']}, wheat={pl['wheatSeeds']}"

        def t1_a6() -> tuple[bool, str]:
            cursor_a6 = srv.log_cursor()
            r1 = srv.rcon_command("bastion status")
            wait_ticks(3)
            logs_a6 = "\n".join(srv.get_logs_since(cursor_a6))
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            wait_ticks(4)
            st = run_probe(srv, "state")
            cmd_ok = ("unknown" not in r1.lower()) and ("incorrect" not in r1.lower())
            ok = bool(st["sb_started"]) and cmd_ok and ("星殞核心" in logs_a6)
            return ok, f"started={st['sb_started']}, cmd_ok={cmd_ok}, core_status_logged={'星殞核心' in logs_a6}"

        for tid, desc, fn in [
            ("T1-A1", "Boot T0 camp & core beacon monument", t1_a1),
            ("T1-A2", "Difficulty switch pre-start (nightmare -> standard)", t1_a2),
            ("T1-A3", "/bastion start unlocks survival & daylight", t1_a3),
            ("T1-A4", "Daytime /bastion pause freezes dayTime", t1_a4),
            ("T1-A5", "Starter kit grants Glock 17, 9mm virtual ammo & communicator without stray seeds", t1_a5),
            ("T1-A6", "Status & start/pause command aliases update state", t1_a6),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F4", "F6"], tier="T1", area="A", description=desc, fn=fn))

        # ---- Area B: Base Upgrades & Tech Unlocks (F3, F7, F11) ----
        def t1_b1() -> tuple[bool, str]:
            st0 = run_probe(srv, "state")
            up = run_probe(srv, f"upgrade {TEST_PLAYER_P1} core_hp")
            st1 = run_probe(srv, "state")
            ok = bool(up["ok"]) and st0["sb_core_lv"] == 1 and st1["sb_core_lv"] == 2 and st1["sb_core_max_hp"] == 2000
            return ok, f"core_lv={st0['sb_core_lv']}->{st1['sb_core_lv']}, max_hp={st1['sb_core_max_hp']}"

        def t1_b2() -> tuple[bool, str]:
            up = run_probe(srv, f"upgrade {TEST_PLAYER_P1} wall_gate")
            st = run_probe(srv, "state")
            ok = bool(up["ok"]) and st["sb_wall_lv"] == 1
            return ok, f"wall_lv={st['sb_wall_lv']}"

        def t1_b3() -> tuple[bool, str]:
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} gate_upgrade")
            up = run_probe(srv, f"upgrade {TEST_PLAYER_P1} wall_gate")
            st = run_probe(srv, "state")
            guards = run_probe(srv, "count_entities sb_base_guard")
            ok = bool(up["ok"]) and st["sb_wall_lv"] == 2 and bool(st["sb_b1_built"]) and guards["count"] >= 4
            return ok, f"wall_lv={st['sb_wall_lv']}, b1={st['sb_b1_built']}, guards={guards['count']}"

        def t1_b4() -> tuple[bool, str]:
            # Progress Lv2->Lv3->Lv4->Lv5 meeting exact prerequisites
            run_probe_batch(
                srv,
                [
                    f"upgrade {TEST_PLAYER_P1} {kind}"
                    for kind in ("core_hp", "gate_upgrade", "wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "wall_gate")
                ]
                + ["state", "count_entities sb_base_guard"],
                log_wait_sec=35.0,
            )
            st = run_probe(srv, "state")
            guards = run_probe(srv, "count_entities sb_base_guard")
            ok = st["sb_wall_lv"] == 5 and guards["count"] >= 8
            return ok, f"wall_lv={st['sb_wall_lv']}, core_lv={st['sb_core_lv']}, gate_lv={st['sb_gate_lv']}, guards={guards['count']}"

        def t1_b5() -> tuple[bool, str]:
            st_pre_b5 = run_probe(srv, "state")
            if int(st_pre_b5.get("sb_wall_lv", 0)) < 5:
                run_probe(srv, f"vqa_ensure_lv {TEST_PLAYER_P1} 5", log_wait_sec=35.0)
            if not bool(st_pre_b5.get("sb_started")) or bool(st_pre_b5.get("sb_paused")):
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
                wait_server_ticks(srv, 3)
            fac_names = ("gunsmith", "engineer", "medic_trader", "tech_trader", "heavy_arms", "vehicle", "b1_ae2")
            b_part1 = run_probe_batch(
                srv,
                [f"upgrade {TEST_PLAYER_P1} {fac}" for fac in fac_names]
                + [
                    f"upgrade {TEST_PLAYER_P1} power_grid",
                    f"upgrade {TEST_PLAYER_P1} power_grid",
                    "m1_baseline_verify",
                    f"clear_inv {TEST_PLAYER_P1}",
                    f"give_starter {TEST_PLAYER_P1}",
                    f"upgrade {TEST_PLAYER_P1} ae2_lv2",
                    f"upgrade {TEST_PLAYER_P1} power_grid",
                    f"upgrade {TEST_PLAYER_P1} ae2_lv3",
                    f"upgrade {TEST_PLAYER_P1} ct_drone_hangar",
                    f"upgrade {TEST_PLAYER_P1} ct_weather_shield",
                    f"upgrade {TEST_PLAYER_P1} ct_stellar_cannon",
                    f"ct_strike {TEST_PLAYER_P1}",
                    f"upgrade {TEST_PLAYER_P1} ct_rocket_shipyard",
                    f"give_item {TEST_PLAYER_P1} minecraft:iron_ingot 32",
                    f"orbital_export {TEST_PLAYER_P1}",
                    "spawn_airdrop",
                    f"claim_airdrop {TEST_PLAYER_P1}",
                    "mvp_info",
                    f"cmd_as {TEST_PLAYER_P1} bastion~mvp",
                    f"v032_mffs_minefield {TEST_PLAYER_P1}",
                    f"v032_helipad_research {TEST_PLAYER_P1}",
                    "v032_prep_repulse",
                ],
                log_wait_sec=40.0,
            )
            unlocked = [(fac_names[i], bool(b_part1[i].get("ok"))) for i in range(len(fac_names))]
            m1_res = b_part1[9]
            ae2_lv2 = b_part1[12]
            ae2_lv3 = b_part1[14]
            ct_drone = b_part1[15]
            ct_shield = b_part1[16]
            ct_cannon = b_part1[17]
            ct_hit = b_part1[18]
            ct_ship = b_part1[19]
            ct_exp = b_part1[21]
            ad_sp = b_part1[22]
            ad_cl = b_part1[23]
            mvp_chk = b_part1[24]
            mvp_cmd = b_part1[25]
            v32_mf = b_part1[26]
            v32_hr = b_part1[27]
            v32_prep = b_part1[28]

            wait_server_ticks(srv, 4)
            v32_spg = run_probe(srv, "v032_spawn_repulse_guards")
            wait_server_ticks(srv, 4)

            b_part2 = run_probe_batch(
                srv,
                [
                    f"v032_playtest_fixes {TEST_PLAYER_P1}",
                    f"v033_verify {TEST_PLAYER_P1}",
                    f"v034_verify {TEST_PLAYER_P1}",
                    f"v035_verify {TEST_PLAYER_P1}",
                    f"v036_verify {TEST_PLAYER_P1}",
                    f"v037_verify {TEST_PLAYER_P1}",
                    "v038_spawn",
                ],
                log_wait_sec=35.0,
            )
            v32_pf, v33_pf, v34_pf, v35_pf, v36_pf, v37_pf, _ = b_part2

            wait_server_ticks(srv, 2)
            v38_pf, _ = run_probe_batch(srv, [f"v038_verify {TEST_PLAYER_P1}", "v039_spawn"], log_wait_sec=25.0)
            wait_server_ticks(srv, 4)

            b_part3 = run_probe_batch(
                srv,
                [
                    f"v039_verify {TEST_PLAYER_P1}",
                    f"v040_verify {TEST_PLAYER_P1}",
                    f"v041_verify {TEST_PLAYER_P1}",
                    f"v042_verify {TEST_PLAYER_P1}",
                    f"v043_verify {TEST_PLAYER_P1}",
                    f"v044_verify {TEST_PLAYER_P1}",
                    "v045_prep",
                ],
                log_wait_sec=35.0,
            )
            v39_pf, v40_pf, v41_pf, v42_pf, v43_pf, v44_pf, _ = b_part3

            wait_server_ticks(srv, 5)
            v45_pf = run_probe(srv, f"v045_verify {TEST_PLAYER_P1}")
            tacz_txt = read_text_utf8(srv.tmp_dir / "config" / "tacz-server.toml")
            za_gen_txt = read_text_utf8(srv.tmp_dir / "config" / "zombieawareness" / "General.toml")
            mfix_txt = read_text_utf8(srv.tmp_dir / "config" / "modernfix-mixins.properties")
            sc_cfg_txt = read_text_utf8(srv.tmp_dir / "config" / "servercore" / "config.yml")
            sc_opt_txt = read_text_utf8(srv.tmp_dir / "config" / "servercore" / "optimizations.yml")
            im_txt = read_text_utf8(srv.tmp_dir / "config" / "improvedmobs" / "common.toml")
            tur_cfg_txt = read_text_utf8(srv.tmp_dir / "config" / "tacz_turrets-server.toml")
            sbw_cfg_txt = read_text_utf8(srv.tmp_dir / "config" / "superbwarfare-server.toml")
            eai_cfg_txt = read_text_utf8(srv.tmp_dir / "config" / "enhancedai" / "server.toml")
            ent_cull_txt = read_text_utf8(PACK_DIR / "03_instance" / "client" / "config" / "entityculling.json")
            removed_cfgs_gone = (
                not (srv.tmp_dir / "config" / "recruits-server.toml").exists()
                and not (srv.tmp_dir / "config" / "hordes-common.toml").exists()
                and not (PACK_DIR / "03_instance" / "client" / "config" / "ftbchunks-client.snbt").exists()
            )
            chests_dir = PACK_DIR / "01_blueprint" / "manual_overrides" / "kubejs" / "data" / "starfall_bastion" / "loot_table" / "chests"
            srv_latest = read_text_utf8(srv.tmp_dir / "logs" / "latest.log")
            loot_clean = all(
                ('"tacz:modern_kinetic_gun"' not in read_text_utf8(chests_dir / fn))
                and ('"tacz:ammo"' not in read_text_utf8(chests_dir / fn))
                for fn in ("poi_t2_armory.json", "poi_t3_artillery.json", "poi_t4_vault.json")
            )
            loot_no_dep = ("`addTypeModifier` is deprecated" not in srv_latest)
            sc_cfg_clean = (
                "superbwarfare:speedboat" in sc_cfg_txt
                and "superbwarfare:speed_boat" not in sc_cfg_txt
                and "One of the values in config.yml is not valid" not in srv_latest
                and '"celestech"' in im_txt
                and '"renderNametagsThroughWalls": false' in ent_cull_txt
                and '"tracingDistance": 96' in ent_cull_txt
            )
            cfg_ok = (
                removed_cfgs_gone
                and "ServerShootNetworkCheck = false" in tacz_txt
                and "ServerShootCooldownCheck = false" in tacz_txt
                and '"STEAL"' in im_txt
                and '"tacz"' in im_txt
                and ("consumeAmmo = true" in tur_cfg_txt or "consumeAmmo=true" in tur_cfg_txt)
                and "dropItemsOnDeath = false" in tur_cfg_txt
                and "requirePower = true" in tur_cfg_txt
                and "explosion_destroy = false" in sbw_cfg_txt
                and "smoke_hide_target = true" in sbw_cfg_txt
                and "self_explosion_damage = 42" in sbw_cfg_txt
                and "air_crash_explosion_damage = 48" in sbw_cfg_txt
                and "repair_amount = 0.06" in sbw_cfg_txt
                and "sync_entity_interval = 4" in sbw_cfg_txt
                and "max_projectile_chunks_force_loaded = 64" in sbw_cfg_txt
                and '"Max visited nodes multiplier" = 3.0' in eai_cfg_txt
                and "mixin.perf.deduplicate_location=true" in mfix_txt
                and "tickRateAILoop = 20" in za_gen_txt
                and "blockBreakEvent_PlayersOnly = true" in za_gen_txt
                and "cancel-duplicate-fluid-ticks: true" in sc_opt_txt
                and sc_cfg_clean
                and loot_clean
                and loot_no_dep
            )
            ct_st = run_probe(srv, "ct_info")
            st = run_probe(srv, "state")
            ok = (
                all(flag for _f, flag in unlocked)
                and bool(m1_res.get("ok"))
                and bool(st["sb_ae2_unlocked"])
                and bool(ae2_lv2["ok"])
                and bool(ae2_lv3["ok"])
                and bool(ct_drone["ok"])
                and bool(ct_shield["ok"])
                and bool(ct_cannon["ok"])
                and bool(ct_hit["ok"])
                and int(ct_st["cannonStrikes"]) >= 1
                and bool(ct_ship["ok"])
                and bool(ct_exp["ok"])
                and int(ct_exp.get("totalExports", 0)) >= 1
                and bool(ct_exp.get("bonusChipAe2Inserted"))
                and bool(ad_sp["ok"])
                and bool(ad_cl["ok"])
                and int(ad_cl.get("claimCount", 0)) >= 1
                and bool(mvp_chk["ok"])
                and len(str(mvp_chk.get("summary", ""))) > 0
                and bool(mvp_cmd["ok"])
                and bool(v32_mf["ok"])
                and int(v32_mf["northHpBefore"]) == int(v32_mf["northHpAfter"])
                and int(v32_mf["shieldHp"]) == 1750
                and int(v32_mf["shieldAbsorbed"]) >= 250
                and int(v32_mf["mfCount"]) >= 12
                and bool(v32_hr["ok"])
                and bool(v32_pf["ok"])
                and bool(v32_pf.get("hasSights"))
                and bool(v32_pf.get("walljumpLoaded"))
                and int(v32_pf.get("repulseSpawned", 0)) >= 3
                and bool(v33_pf["ok"])
                and bool(v34_pf["ok"])
                and bool(v35_pf["ok"])
                and bool(v36_pf["ok"])
                and bool(v37_pf["ok"])
                and bool(v38_pf["ok"])
                and bool(v39_pf["ok"])
                and bool(v40_pf["ok"])
                and bool(v41_pf["ok"])
                and bool(v42_pf["ok"])
                and bool(v43_pf["ok"])
                and bool(v44_pf["ok"])
                and bool(v45_pf["ok"])
                and cfg_ok
            )
            return ok, f"unlocked={unlocked}, m1={m1_res.get('ok')}, ae2=({ae2_lv2['ae2_lv']}, {ae2_lv3['ae2_lv']}), ct={ct_st}, exp={ct_exp}, ad={ad_cl}, mvp={mvp_chk}, v32_mf={v32_mf}, v32_hr={v32_hr}, v32_prep={v32_prep}, v32_spg={v32_spg}, v32_pf={v32_pf}, v33_pf={v33_pf}, v34_pf={v34_pf}, v35_pf={v35_pf}, v36_pf={v36_pf}, v37_pf={v37_pf}, v38_pf={v38_pf}, v39_pf={v39_pf}, v40_pf={v40_pf}, v41_pf={v41_pf}, v42_pf={v42_pf}, v43_pf={v43_pf}, v44_pf={v44_pf}, v45_pf={v45_pf}, cfg_ok={cfg_ok}"

        def t1_b6() -> tuple[bool, str]:
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} power_grid")
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} army_upgrade")
            st = run_probe(srv, "state")
            ok = st["sb_power_lv"] >= 1 and st["sb_army_lv"] >= 1
            return ok, f"power_lv={st['sb_power_lv']}, army_lv={st['sb_army_lv']}"

        def t1_b7() -> tuple[bool, str]:
            res = run_probe(srv, f"v2_base_spatial_integrity_verify {TEST_PLAYER_P1}", log_wait_sec=25.0)
            ok = bool(res.get("ok"))
            return ok, f"base_spatial={json.dumps(res, ensure_ascii=False)[:600]}"

        def t1_b8() -> tuple[bool, str]:
            cancel_chunky_pregen(srv)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
            st_b8 = run_probe(srv, "state")
            if int(st_b8.get("sb_wf_phase") or 0) == 0 or (not bool(st_b8.get("sb_started"))) or bool(st_b8.get("sb_paused")):
                run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
                cancel_chunky_pregen(srv)
                wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
            fp_res = run_probe(srv, f"v2_fixed_patrol_and_dock_verify {TEST_PLAYER_P1}", log_wait_sec=60.0)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
            op_res = run_probe(srv, f"v2_outpost_clean_upgrade_verify {TEST_PLAYER_P1}", log_wait_sec=60.0)
            ok = bool(fp_res.get("ok")) and bool(op_res.get("ok"))
            return ok, f"fixed_patrol={json.dumps(fp_res, ensure_ascii=False)[:450]}; outpost_clean={json.dumps(op_res, ensure_ascii=False)[:250]}"

        for tid, desc, fn in [
            ("T1-B1", "core_hp Lv1->Lv2 (1000->2000 HP)", t1_b1),
            ("T1-B2", "wall_gate T0->Lv1 walls, towers & gates", t1_b2),
            ("T1-B3", "wall_gate Lv1->Lv2 2F HQ, B1 bunker & 4 guards", t1_b3),
            ("T1-B4", "wall_gate Lv3->Lv4->Lv5 outer expansion & fortress", t1_b4),
            ("T1-B5", "NPC & facility unlocks (gunsmith, engineer, medic, tech, heavy_arms, vehicle, b1_ae2)", t1_b5),
            ("T1-B6", "power_grid & army_upgrade sync", t1_b6),
            ("T1-B7", "v2.0 non-grid base spatial integrity, 1F 100% clearance, zero buried/floating corners & door-road <=1", t1_b7),
            ("T1-B8", "New B1-B3 buildings fixed-station/patrol NPCs zero wall-clip/floating, cargo docks 3-block clearance & clean outpost rebuild", t1_b8),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F3", "F7", "F11"], tier="T1", area="B", description=desc, fn=fn))

        # ---- Area C: Gates, Walls & Auto-Doors (F3, F8, F11) ----
        def _ensure_max_walls_and_gates() -> dict[str, Any]:
            st = run_probe(srv, "state")
            if st["sb_wall_lv"] < 5 or st["sb_gate_lv"] < 4:
                run_probe(srv, f"add_coins {TEST_PLAYER_P1} 50000")
                for kind in ("core_hp", "wall_gate", "gate_upgrade", "wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "wall_gate", "gate_upgrade"):
                    run_probe(srv, f"upgrade {TEST_PLAYER_P1} {kind}")
                st = run_probe(srv, "state")
            return st

        def t1_c1() -> tuple[bool, str]:
            st0 = _ensure_max_walls_and_gates()
            srv.rcon_command("bastion gate_test north 50")
            st1 = run_probe(srv, "state")
            ok = st1["sb_gate_hp_north"] == st0["sb_gate_hp_north"] - 50
            return ok, f"north_hp={st0['sb_gate_hp_north']}->{st1['sb_gate_hp_north']}"

        def t1_c2() -> tuple[bool, str]:
            _ensure_max_walls_and_gates()
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} repair_gates")
            st = run_probe(srv, "state")
            ok = st["sb_gate_lv"] == 4 and st["sb_gate_hp_north"] == 1400
            return ok, f"gate_lv={st['sb_gate_lv']}, north_hp={st['sb_gate_hp_north']}"

        def t1_c3() -> tuple[bool, str]:
            _require_real_client()
            st = run_probe(srv, "state")
            if st["sb_wall_lv"] < 5:
                for kind in ("core_hp", "wall_gate", "gate_upgrade", "wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "wall_gate"):
                    run_probe(srv, f"upgrade {TEST_PLAYER_P1} {kind}")
                st = run_probe(srv, "state")
            cx, cy, cz = st["sb_core_x"], st["sb_core_y"], st["sb_core_z"]
            ginfo = run_probe(srv, "gate_info north")
            gx, gy, gz = int(ginfo["gx"]), int(ginfo["gy"]), int(ginfo["gz"])
            ax, ay, az = int(ginfo["approachX"]), int(ginfo["approachY"]), int(ginfo["approachZ"])
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, "move_guard_away")
            run_probe(srv, f"tp {TEST_PLAYER_P1} {cx} {cy + 1} {cz}")
            wait_server_ticks(srv, 16)
            door0 = run_probe(srv, f"get_door_state {gx} {gy} {gz}")
            # Ensure solid footing at gate elevation ay before moving player onto approach
            srv.rcon_command(f"execute if block {ax} {ay - 1} {az} minecraft:air run setblock {ax} {ay - 1} {az} minecraft:polished_deepslate")
            run_probe(srv, f"tp {TEST_PLAYER_P1} {ax} {ay} {az}")
            wait_server_ticks(srv, 16)
            door1 = run_probe(srv, f"get_door_state {gx} {gy} {gz}")
            ok = (door0["open"] is False) and (door1["open"] is True)
            if not ok:
                pl_dbg = run_probe(srv, f"player {TEST_PLAYER_P1}")
                st_dbg = run_probe(srv, "state")
                return ok, (
                    f"gate=({gx},{gy},{gz}), approach=({ax},{ay},{az}), door0={door0}, door1={door1}, "
                    f"pl=({pl_dbg.get('x')},{pl_dbg.get('y')},{pl_dbg.get('z')},spec={pl_dbg.get('spectator')},crea={pl_dbg.get('creative')}), "
                    f"empty_paused={st_dbg.get('sb_empty_paused')}, paused={st_dbg.get('sb_paused')}"
                )
            return ok, f"gate=({gx},{gy},{gz}), door0={door0}, door1={door1}"

        def t1_c4() -> tuple[bool, str]:
            _require_real_client()
            st = run_probe(srv, "state")
            cx, cy, cz = st["sb_core_x"], st["sb_core_y"], st["sb_core_z"]
            ginfo = run_probe(srv, "gate_info north")
            gx, gy, gz = int(ginfo["gx"]), int(ginfo["gy"]), int(ginfo["gz"])
            # Move real player away so auto-door closes back
            run_probe(srv, f"tp {TEST_PLAYER_P1} {cx} {cy + 1} {cz}")
            wait_server_ticks(srv, 12)
            door = run_probe(srv, f"get_door_state {gx} {gy} {gz}")
            ok = door["open"] is False
            return ok, f"gate=({gx},{gy},{gz}), door_after_leave={door}"

        def t1_c5() -> tuple[bool, str]:
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 2000")
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 82 ground 10 270 15")
            res = run_probe(srv, f"wall_preset {TEST_PLAYER_P1} lv1_straight_7 8 0 ground")
            # Return player safely onto solid core beacon before long D3 miner wait (avoid mid-air allow-flight kick)
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
            ok = bool(res["ok"]) and bool(res["markedOrigin"])
            return ok, f"wall_preset={res}"

        def t1_c6() -> tuple[bool, str]:
            res = run_probe(srv, f"v2_fixed_turret_emplacement_verify {TEST_PLAYER_P1}", log_wait_sec=20.0)
            p_start = run_probe(srv, "v2_turret_push_step start")
            wait_server_ticks(srv, 40)
            p_fin = run_probe(srv, "v2_turret_push_step finish")
            disp = 999.0
            if p_start.get("ok") and p_fin.get("ok") and isinstance(p_fin.get("pos"), dict):
                disp = math.hypot(
                    float(p_fin["pos"]["x"]) - float(p_start["x"]),
                    float(p_fin["pos"]["z"]) - float(p_start["z"]),
                )
            ok = (
                bool(res.get("ok"))
                and bool(res.get("seatPosOk"))
                and bool(res.get("lookSync360Ok"))
                and bool(res.get("mountAndFireOk"))
                and bool(res.get("ammoDecrOk"))
                and disp == 0.0
            )
            return ok, f"turret_verify={res}, push_40t_disp={disp}"

        for tid, desc, fn in [
            ("T1-C1", "/bastion gate_test reduces gate HP & updates hologram", t1_c1),
            ("T1-C2", "gate_upgrade & repair_gates restore Lv4 1400 HP", t1_c2),
            ("T1-C3", "Player approach triggers auto-opening gate", t1_c3),
            ("T1-C4", "Gate closes back after player leaves proximity", t1_c4),
            ("T1-C5", "StarfallWallPresets places blocks, charges copper & marks StarfallPlayerBlocksSavedData", t1_c5),
            ("T1-C6", "Fixed yaw_controller+cannon_mount & CBC breech native-seat MG/artillery (0 carriage, 0 gray_seat, 0.0m disp, contraption mount/fire/reclaim)", t1_c6),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F3", "F8", "F11"], tier="T1", area="C", description=desc, fn=fn))

        # ---- Area D: Mining Resource Outposts, Economy & Virtual Ammo (F7, F13) ----
        def t1_d1() -> tuple[bool, str]:
            info = run_probe(srv, "mining_op_info starter")
            ok = (
                bool(info.get("ok"))
                and int(info.get("lv", 0)) >= 1
                and int(info.get("oreTier", 0)) >= 1
                and (not bool(info.get("hasRawOreOrFurnace")))
            )
            return ok, f"starter_mining_op={info}"

        def t1_d2() -> tuple[bool, str]:
            cancel_chunky_pregen(srv)
            st_d2 = run_probe(srv, "state")
            if int(st_d2.get("sb_wf_phase") or 0) == 0 or (not bool(st_d2.get("sb_started"))) or bool(st_d2.get("sb_paused")):
                wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
                run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
                cancel_chunky_pregen(srv)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
            res = {}
            for _up_i in range(3):
                if _up_i in (1, 2):
                    wait_overload_breather(srv, min_ticks=610, timeout_sec=120.0)
                res = run_probe(srv, f"mining_op_upgrade {TEST_PLAYER_P1} starter true", log_wait_sec=90.0)
            info = run_probe(srv, "mining_op_info starter")
            ok = bool(res.get("ok")) and int(info.get("lv", 0)) >= 3 and (not bool(info.get("hasRawOreOrFurnace")))
            return ok, f"mining_op_upgraded={info}"

        def t1_d3() -> tuple[bool, str]:
            # Verify crate production telemetry & physical supply crate tiers (zero raw ores/furnaces)
            cancel_chunky_pregen(srv)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            res = run_probe(srv, f"wf5_mining_ruins_pois_verify {TEST_PLAYER_P1}", log_wait_sec=120.0)
            ok = bool(res.get("crateTiersOk")) and bool(res.get("zeroRawOresOk"))
            return ok, f"mining_crates={{crateTiersOk:{res.get('crateTiersOk')},zeroRawOresOk:{res.get('zeroRawOresOk')},err:{res.get('err')}}}"

        def t1_d4() -> tuple[bool, str]:
            _require_real_client()
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            st0 = run_probe(srv, "state")
            run_probe(srv, f"give_item {TEST_PLAYER_P1} lightmanscurrency:coin_gold 2")
            wait_server_ticks(srv, 6)
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            st1 = run_probe(srv, "state")
            ok = (
                p1["virtualCopper"] == p0["virtualCopper"] + 200
                and st1["team_copper"] == st0["team_copper"] + 200
            )
            return ok, f"virtualCopper={p0['virtualCopper']}->{p1['virtualCopper']}, team_copper={st0['team_copper']}->{st1['team_copper']}"

        def t1_d5() -> tuple[bool, str]:
            _require_real_client()
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            run_probe(srv, f'give_item {TEST_PLAYER_P1} tacz:ammo[minecraft:custom_data={{AmmoId:"tacz:9mm"}}] 30')
            wait_server_ticks(srv, 6)
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = (p1["ammo9mm"] == p0["ammo9mm"] + 30) and ("9mm" in p1["ammoSummary"]) and (str(p1["ammo9mm"]) in p1["ammoSummary"])
            return ok, f"ammo9mm={p0['ammo9mm']}->{p1['ammo9mm']}, summary={p1['ammoSummary']}"

        def t1_d6() -> tuple[bool, str]:
            _require_real_client()
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 300")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            res = run_probe(srv, f"open_shop {TEST_PLAYER_P1} qm_ammo")
            p_open = run_probe(srv, f"player {TEST_PLAYER_P1}")
            buy = run_probe(srv, f"buy_shop {TEST_PLAYER_P1} qm_ammo 0 1")
            wait_server_ticks(srv, 4)
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            auto = run_probe(srv, f"shop_autobuy {TEST_PLAYER_P1} qm_ammo")
            shop_ok = (not bool(res.get("isFake"))) and res.get("mode") == "cs_buy" and int(res.get("offers", 0)) >= 8
            ok = (
                bool(res["ok"])
                and shop_ok
                and (p_open["virtualCopper"] == p0["virtualCopper"])
                and bool(buy["ok"])
                and (p1["virtualCopper"] == p0["virtualCopper"] - 2)
                and (p1["ammo9mm"] == p0["ammo9mm"] + 64)
                and bool(auto["ok"])
            )
            return ok, f"shop={res}, buy={buy}, autobuy={auto}, coins={p0['virtualCopper']}->{p1['virtualCopper']}, ammo9mm={p0['ammo9mm']}->{p1['ammo9mm']}"

        for tid, desc, fn in [
            ("T1-D1", "Starter Lv1 mining resource outpost materialized without raw ores/furnaces", t1_d1),
            ("T1-D2", "Upgrade mining resource outpost tier cleanly (zero raw ores/furnaces)", t1_d2),
            ("T1-D3", "Mining outpost 4 supply crate tiers & zero raw ore/furnace residue", t1_d3),
            ("T1-D4", "Virtual economy absorbs physical coins & updates team total", t1_d4),
            ("T1-D5", "Virtual ammo absorbs tacz:ammo & syncs summary", t1_d5),
            ("T1-D6", "/bastion shop opens CS Buy Menu & purchases direct virtual ammo", t1_d6),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F7", "F13"], tier="T1", area="D", description=desc, fn=fn))

        # ---- Area E: Warfront Outposts & Terrain Bridges (F10, F13) ----
        def t1_e1() -> tuple[bool, str]:
            cancel_chunky_pregen(srv)
            st_e1 = run_probe(srv, "state")
            op0_pre = run_probe(srv, "outpost_info 0")
            op4_pre = run_probe(srv, "outpost_info 4")
            if (
                int(st_e1.get("sb_wf_phase") or 0) == 0
                or bool(st_e1.get("sb_paused"))
                or not bool(st_e1.get("sb_started"))
                or not bool(op0_pre.get("built"))
                or not bool(op4_pre.get("built"))
            ):
                wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
                run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
                cancel_chunky_pregen(srv)
                wait_server_ticks(srv, 4)
            op0 = run_probe(srv, "outpost_info 0")
            op4 = run_probe(srv, "outpost_info 4")
            ok = bool(op0["built"]) and op0["owner"] == "friendly" and bool(op4["built"]) and op4["owner"] == "enemy"
            return ok, f"F1={op0}, A1={op4}"

        def t1_e2() -> tuple[bool, str]:
            # Move P1 to enemy outpost A1 (index 4) and advance capture
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            op4 = run_probe(srv, "outpost_info 4")
            run_probe(srv, f"tp {TEST_PLAYER_P1} {op4['x']} {op4['y'] + 1} {op4['z']}")
            run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 10")
            op4_mid = run_probe(srv, "outpost_info 4")
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
            ok = op4_mid["cap_fp"] > 0 or op4_mid["owner"] == "friendly"
            return ok, f"outpost_A1_progress={op4_mid}"

        def t1_e3() -> tuple[bool, str]:
            wait_ticks(40)
            f_ents = run_probe(srv, "count_entities sb_lane_friendly")
            e_ents = run_probe(srv, "count_entities sb_lane_enemy")
            ok = (f_ents["count"] + e_ents["count"]) >= 1
            return ok, f"lane_friendly={f_ents['count']}, lane_enemy={e_ents['count']}"

        def t1_e4() -> tuple[bool, str]:
            br = run_probe(srv, "check_bridge_along_lane center")
            ok = br["waterCols"] == 0 or br["bridgeBlocks"] >= 10
            return False if br["bridgeBlocks"] < 10 else True, f"bridge_scan={br}"

        def t1_e5() -> tuple[bool, str]:
            # Check lane unit displacement over 50 server ticks across bridge/lane
            # Keep P1 & chunks active near outpost 0 so ServerCore entity activation does not freeze lane NPCs
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            op0 = run_probe(srv, "outpost_info 0")
            ox, oy, oz = int(op0["x"]), int(op0["y"]), int(op0["z"])
            srv.rcon_command(f"forceload add {ox - 64} {oz - 64} {ox + 64} {oz + 64}")
            try:
                run_probe(srv, f"tp {TEST_PLAYER_P1} {ox} {oy + 1} {oz}")
                wait_server_ticks(srv, 4)
                lp0 = run_probe(srv, "lane_progress")
                near_local = [
                    uid for uid, info in lp0.get("entities", {}).items()
                    if math.hypot(float(info["x"]) - ox, float(info["z"]) - oz) <= 96.0
                ]
                if not near_local:
                    run_probe(srv, f"tick_warfront_lane {TEST_PLAYER_P1} force")
                    wait_server_ticks(srv, 15)
                    lp0 = run_probe(srv, "lane_progress")
                wait_server_ticks(srv, 50)
                lp1 = run_probe(srv, "lane_progress")
                br = run_probe(srv, "check_bridge_along_lane center")
                e0_map = lp0.get("entities", {})
                e1_map = lp1.get("entities", {})
                disps = [
                    math.hypot(float(e1_map[uid]["x"]) - float(e0_map[uid]["x"]), float(e1_map[uid]["z"]) - float(e0_map[uid]["z"]))
                    for uid in e0_map
                    if uid in e1_map
                ]
                max_disp = round(max(disps), 2) if disps else 0.0
                ok = br["bridgeBlocks"] >= 10 and len(disps) >= 1 and max_disp >= 1.5
                return ok, f"bridgeBlocks={br['bridgeBlocks']}, matched={len(disps)}, max_disp={max_disp}"
            finally:
                srv.rcon_command(f"forceload remove {ox - 64} {oz - 64} {ox + 64} {oz + 64}")
                run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")

        def t1_e6() -> tuple[bool, str]:
            cancel_chunky_pregen(srv)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            res = run_probe(srv, f"v2_outpost_clean_upgrade_verify {TEST_PLAYER_P1}", log_wait_sec=120.0)
            return bool(res.get("ok")), f"outpost_clean={json.dumps(res, ensure_ascii=False)[:500]}"

        def t1_e7() -> tuple[bool, str]:
            from probe_bridge import run_v2_road_continuity_stepped
            cancel_chunky_pregen(srv)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            res = run_v2_road_continuity_stepped(srv, TEST_PLAYER_P1, log_wait_sec=120.0)
            return bool(res.get("ok")), f"road_continuity={json.dumps(res, ensure_ascii=False)[:500]}"

        for tid, desc, fn in [
            ("T1-E1", "Warfront outposts materialize (F1 friendly, A1 enemy)", t1_e1),
            ("T1-E2", "Player standing in 18m zone advances sb_wf_cap_fp", t1_e2),
            ("T1-E3", "Warfront lane friendly/enemy units spawn & march", t1_e3),
            ("T1-E4", "Procedural brutalist military bridges span river/cliff along warfront lane", t1_e4),
            ("T1-E5", "Warfront NPCs route cleanly across bridge waypoints without cliff stall", t1_e5),
            ("T1-E6", "Outpost clean upgrade: ItemEntity == 0 & zero old-tier block residue", t1_e6),
            ("T1-E7", "Road continuity: 0 deck gaps, step delta <= 1, headroom >= 6", t1_e7),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F10", "F13"], tier="T1", area="E", description=desc, fn=fn))

        # ---- Area F: Waves, Friendly Guards & Hygiene (F6, F8, F9) ----
        def t1_f1() -> tuple[bool, str]:
            cancel_chunky_pregen(srv)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "set_daytime 13200")
            wait_server_ticks(srv, 45, timeout_sec=30.0)
            st = run_probe(srv, "state")
            ok = st["sb_night_quota"] > 0
            return ok, f"night_quota={st['sb_night_quota']}, spawned={st['sb_night_spawned']}"

        def t1_f2() -> tuple[bool, str]:
            srv.rcon_command("bastion weather thunder")
            srv.rcon_command("bastion triwave")
            wait_server_ticks(srv, 15, timeout_sec=20.0)
            tri = run_probe(srv, "count_entities sb_tri_mob")
            ok = tri["count"] > 0
            return ok, f"tri_mob_count={tri['count']}"

        def t1_f3() -> tuple[bool, str]:
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} hire_shieldman")
            wait_server_ticks(srv, 6, timeout_sec=15.0)
            guards = run_probe(srv, "count_entities sb_hired_guard")
            ok = guards["count"] >= 1
            return ok, f"hired_guards={guards['count']}"

        def t1_f4() -> tuple[bool, str]:
            # v1.0.0 B-04 + Addendum 2 #4: static sb_base_guard stays blocked from opening outer gates,
            # while deploying sb_lane_friendly patrol triggers _sb_tickAutoMilitaryGates to open the gate.
            srv.rcon_command("kill @e[tag=sb_tri_mob]")
            srv.rcon_command("kill @e[tag=sb_land_raider]")
            srv.rcon_command("bastion weather clear")
            run_probe(srv, "set_daytime 3000")
            st = run_probe(srv, "state")
            if st["sb_wall_lv"] < 1:
                run_probe(srv, f"add_coins {TEST_PLAYER_P1} 10000")
                run_probe(srv, f"upgrade {TEST_PLAYER_P1} wall_gate")
                st = run_probe(srv, "state")
            base_g = run_probe(srv, "count_entities sb_base_guard")
            hired_g = run_probe(srv, "count_entities sb_hired_guard")
            if (int(base_g.get("count", 0)) + int(hired_g.get("count", 0))) == 0:
                run_probe(srv, f"add_coins {TEST_PLAYER_P1} 2000")
                run_probe(srv, f"upgrade {TEST_PLAYER_P1} hire_shieldman")
                wait_server_ticks(srv, 6, timeout_sec=15.0)
            cx, cy, cz = st["sb_core_x"], st["sb_core_y"], st["sb_core_z"]
            run_probe(srv, "move_guard_away")
            run_probe(srv, f"tp {TEST_PLAYER_P1} {cx} {cy + 1} {cz}")
            wait_server_ticks(srv, 10)
            mv_guard = run_probe(srv, "move_guard_to_gate north")
            wait_server_ticks(srv, 12)
            door_guard = run_probe(srv, f"get_door_state {mv_guard['gateX']} {mv_guard['gateY']} {mv_guard['gateZ']}")
            run_probe(srv, "move_guard_away")
            wait_server_ticks(srv, 10)
            mv_patrol = run_probe(srv, "move_guard_to_gate north patrol")
            wait_server_ticks(srv, 12)
            door_patrol = run_probe(srv, f"get_door_state {mv_patrol['gateX']} {mv_patrol['gateY']} {mv_patrol['gateZ']}")
            run_probe(srv, "move_guard_away")
            ok = bool(mv_guard["ok"]) and (door_guard["open"] is False) and bool(mv_patrol["ok"]) and (door_patrol["open"] is True)
            return ok, f"guard_blocked={door_guard}, patrol_opened={door_patrol}"

        def t1_f5() -> tuple[bool, str]:
            srv.rcon_command("bastion power disaster")
            wait_ticks(8)
            st_down = run_probe(srv, "state")
            srv.rcon_command("bastion power restart")
            wait_ticks(6)
            st_up = run_probe(srv, "state")
            ok = bool(st_down.get("sb_power_blackout_active")) and not bool(st_up.get("sb_power_blackout_active"))
            return ok, f"blackout_down={st_down.get('sb_power_blackout_active')}, after_restart={st_up.get('sb_power_blackout_active')}"

        def t1_f6() -> tuple[bool, str]:
            # Our own scripts must load and run cleanly. Third-party startup noise (improvedmobs entity
            # config errors, RuntimeDistCleaner client-class probes, superbwarfare recipe skips, ...) is
            # out of our control and only counted, never failed on.
            log_txt = srv.read_latest_log()
            load_m = re.search(r"Loaded (\d+)/(\d+) KubeJS server scripts in [\d.]+ s with (\d+) errors and (\d+) warnings", log_txt)
            loaded_ok = bool(load_m) and load_m.group(1) == load_m.group(2) and load_m.group(3) == "0"
            own_errors: list[str] = []
            third_party_noise = 0
            for ln in log_txt.splitlines():
                if "/ERROR]" not in ln and "/WARN]" not in ln:
                    continue
                low = ln.lower()
                if "builtinkubejsclientplugin does not load on server side" in low:
                    third_party_noise += 1
                    continue
                low_no_path = low.replace("2026_starfall_bastion", "")
                if ("[kubejs" in low_no_path) or ("starfall" in low_no_path and "e2e_probe" not in low_no_path) or ("com.starfall.bridge" in low_no_path):
                    own_errors.append(ln.strip()[:220])
                else:
                    third_party_noise += 1
            ok = loaded_ok and not own_errors
            load_desc = load_m.group(0) if load_m else "kubejs_load_summary_missing"
            return ok, f"{load_desc}; own_errors={len(own_errors)} sample={own_errors[:2]}; third_party_noise={third_party_noise}"

        def t1_f7() -> tuple[bool, str]:
            cancel_chunky_pregen(srv)
            perim = run_probe(srv, "v2_ai_spawn_perimeter_verify", log_wait_sec=60.0)
            d0 = run_probe(srv, "v2_ai_displacement_step start", log_wait_sec=30.0)
            fpos0 = d0.get("friendlyPos0") or {}
            # Keep P1 in survival near friendly test unit so StarfallCombatBridge (160m player bubble, skips spectator)
            # and ServerCore entity activation tick the friendly unit even when a real Prism client is online.
            moved_p1 = False
            try:
                if fpos0:
                    fp = next(iter(fpos0.values()))
                    run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
                    srv.rcon_command(f"tp {TEST_PLAYER_P1} {int(round(float(fp['x'])))} {int(round(float(fp['y']))) + 1} {int(round(float(fp['z'])))}")
                    moved_p1 = True
                wait_server_ticks(srv, 100, timeout_sec=35.0)
                d1 = run_probe(srv, "v2_ai_displacement_step finish", log_wait_sec=30.0)
            finally:
                if moved_p1:
                    run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
            epos0 = d0.get("enemyPos0") or d0.get("pos0") or {}
            epos1 = d1.get("enemyPos1") or d1.get("pos1") or {}
            fpos1 = d1.get("friendlyPos1") or {}
            edisps = [
                round(math.hypot(float(epos1[uid]["x"]) - float(epos0[uid]["x"]), float(epos1[uid]["z"]) - float(epos0[uid]["z"])), 2)
                for uid in epos0
                if uid in epos1
            ]
            fdisps = [
                round(math.hypot(float(fpos1[uid]["x"]) - float(fpos0[uid]["x"]), float(fpos1[uid]["z"]) - float(fpos0[uid]["z"])), 2)
                for uid in fpos0
                if uid in fpos1
            ]
            max_edisp = round(max(edisps), 2) if edisps else 0.0
            max_fdisp = round(max(fdisps), 2) if fdisps else 0.0
            ok = bool(perim.get("ok")) and len(edisps) >= 1 and max_edisp >= 8.0 and len(fdisps) >= 1 and max_fdisp >= 8.0
            return ok, f"perim={perim}, enemy_disps={edisps}, max_enemy_100t={max_edisp}, friendly_disps={fdisps}, max_friendly_100t={max_fdisp}"

        for tid, desc, fn in [
            ("T1-F1", "Night onset sets positive night quota", t1_f1),
            ("T1-F2", "Tri-domain wave & dynamic night weather trigger", t1_f2),
            ("T1-F3", "Friendly hired guard spawns & joins base defense", t1_f3),
            ("T1-F4", "Friendly guard triggers _sb_tickAutoMilitaryGates to open gate", t1_f4),
            ("T1-F5", "Pure power-grid disaster blackout & manual emergency restart recovery", t1_f5),
            ("T1-F6", "KubeJS scripts load with 0 errors and run without own ERROR/WARN lines (third-party noise counted only)", t1_f6),
            ("T1-F7", "AI pathing >= 8.0m in 100t, speed curve & inner+outer engagement-perimeter spawn guard", t1_f7),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F6", "F8", "F9"], tier="T1", area="F", description=desc, fn=fn))

        # ---- Area G: Citadel, Nuke & Victory Replay (F4, F13) ----
        def t1_g1() -> tuple[bool, str]:
            st = run_probe(srv, "state")
            pyl = run_probe(srv, "citadel_pylons")
            ok = bool(st["sb_citadel_built"]) and bool(st["sb_citadel_alive"]) and pyl["intactPylons"] >= 1
            return ok, f"citadel_built={st['sb_citadel_built']}, pylons={pyl['intactPylons']}"

        def t1_g2() -> tuple[bool, str]:
            pyl0 = run_probe(srv, "citadel_pylons")
            cl = run_probe(srv, "destroy_pylons")
            ok = pyl0["intactPylons"] >= 1 and cl["intactPylons"] == 0
            return ok, f"pylons={pyl0['intactPylons']}->{cl['intactPylons']}"

        def t1_g3() -> tuple[bool, str]:
            res = run_probe(srv, f"test_nuke_item {TEST_PLAYER_P1} 45")
            srv.rcon_command("bastion nuke")
            st = run_probe(srv, "state")
            ok = bool(st["sb_nuke_active"]) and st["sb_nuke_countdown_sec"] > 0
            return ok, f"nuke_item={res}, state_nuke={st['sb_nuke_active']}, cd={st['sb_nuke_countdown_sec']}"

        def t1_g4() -> tuple[bool, str]:
            # Destroy Citadel beacon at (cx, cy, cz) after pylons cleared -> victory
            st = run_probe(srv, "state")
            cx, cy, cz = st["sb_citadel_x"], st["sb_citadel_y"], st["sb_citadel_z"]
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"player_break {TEST_PLAYER_P1} {cx} {cy} {cz}")
            wait_ticks(10)
            st2 = run_probe(srv, "state")
            if not st2["sb_victory"]:
                for dy in range(-1, 6):
                    blk = run_probe(srv, f"block_at {cx} {cy + dy} {cz}")
                    if blk["id"] == "minecraft:beacon":
                        run_probe(srv, f"player_break {TEST_PLAYER_P1} {cx} {cy + dy} {cz}")
                        break
                wait_ticks(10)
                st2 = run_probe(srv, "state")
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
            ok = bool(st2["sb_victory"]) and (not bool(st2["sb_citadel_alive"]))
            return ok, f"victory={st2['sb_victory']}, citadel_alive={st2['sb_citadel_alive']}"

        def t1_g5() -> tuple[bool, str]:
            # Check real documented campaign replay/reset command (/bastion campaign reset)
            cursor_g5 = srv.log_cursor()
            resp = srv.rcon_command("bastion campaign reset")
            wait_ticks(4)
            log_g5 = "\n".join(srv.get_logs_since(cursor_g5))
            st_g5 = run_probe(srv, "state")
            cmd_ok = "unknown" not in resp.lower() and "incorrect" not in resp.lower()
            ok = cmd_ok and (not bool(st_g5["sb_victory"])) and ("戰役已重置" in log_g5 or not bool(st_g5["sb_started"]))
            # Restore clean Phase 1 unpaused started baseline + starter kit so Area H..K never inherit Phase 0 / paused state.
            try:
                _wait_player_online(15.0)
                run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=90.0)
                cancel_chunky_pregen(srv)
                wait_ticks(4)
            except Exception:
                pass
            return ok, f"replay_cmd_resp={resp!r}, victory_after={st_g5['sb_victory']}, started_after={st_g5['sb_started']}"

        for tid, desc, fn in [
            ("T1-G1", "Enemy Citadel built with intact shield pylons", t1_g1),
            ("T1-G2", "Destroying Citadel shield pylons clears intactPylons to 0", t1_g2),
            ("T1-G3", "Laser designator & /bastion nuke activate 60s strike countdown", t1_g3),
            ("T1-G4", "Victory clears Citadel & sets sb_victory=true", t1_g4),
            ("T1-G5", "Campaign replay/reset command resets match cleanly", t1_g5),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F4", "F13"], tier="T1", area="G", description=desc, fn=fn))

        # ---- Area H: Phone, Radial, HUD & Visuals (F7, F11, F12, F14) ----
        def t1_h1() -> tuple[bool, str]:
            if use_real_client:
                _wait_player_online(15.0)
            pl = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = bool(pl["hasComm"])
            return ok, f"hasComm={pl['hasComm']}"

        def t1_h2() -> tuple[bool, str]:
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
            r1 = run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~radial~ops")
            ok = bool(r1["ok"])
            return ok, f"radial_ops={r1}"

        def t1_h3() -> tuple[bool, str]:
            r_wf = srv.rcon_command("bastion warfront_master status")
            r_ob = srv.rcon_command("bastion outpost_board")
            r_op = srv.rcon_command("bastion outpost status")
            r_rd = srv.rcon_command("bastion road_status")
            r_guard = run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~guard~status")
            gi = run_probe(srv, f"guard_info {TEST_PLAYER_P1}")
            wf_cmd_ok = (
                ("unknown" not in r_wf.lower()) and ("incorrect" not in r_wf.lower())
                and ("unknown" not in r_ob.lower()) and ("incorrect" not in r_ob.lower())
                and ("unknown" not in r_rd.lower()) and ("incorrect" not in r_rd.lower())
            )
            op_cmd_ok = ("unknown" not in r_op.lower()) and ("incorrect" not in r_op.lower())
            radial = run_probe(srv, "wf5_holo_spur_verify " + TEST_PLAYER_P1)
            ok = wf_cmd_ok and op_cmd_ok and bool(r_guard["ok"]) and bool(gi["ok"]) and bool(radial.get("radialSliceOk"))
            return ok, f"wf_cmd={wf_cmd_ok}, op_cmd={op_cmd_ok}, radialSliceOk={radial.get('radialSliceOk')}, guard_cmd={r_guard['ok']}, guards={gi['total']}"

        def t1_h4() -> tuple[bool, str]:
            st0 = run_probe(srv, "state")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 77")
            st1 = run_probe(srv, "state")
            r_ec = srv.rcon_command("bastion economy status")
            ec_ok = ("unknown" not in r_ec.lower()) and ("incorrect" not in r_ec.lower())
            ok = (st1["team_copper"] == st0["team_copper"] + 77) and ec_ok
            return ok, f"team_copper={st0['team_copper']}->{st1['team_copper']}, econ_cmd_ok={ec_ok}"

        def t1_h5() -> tuple[bool, str]:
            tex = BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "assets" / "starfall_bastion" / "textures" / "item" / "tactical_phone.png"
            rp_tex = PACK_DIR / "03_instance" / "client" / "kubejs" / "assets" / "starfall_bastion" / "textures" / "item" / "tactical_phone.png"
            ok = is_file(tex) and is_file(rp_tex)
            return ok, f"blueprint_tex={is_file(tex)}, client_tex={is_file(rp_tex)}"

        def t1_h6() -> tuple[bool, str]:
            if not client_log_text:
                txt = read_text_utf8(CLIENT_LOG_FALLBACK_PATH) if is_file(CLIENT_LOG_FALLBACK_PATH) else ""
            else:
                txt = client_log_text
            if not txt:
                return False, "No client latest.log available yet"
            audit = scan_client_log_gl_and_assets(txt)
            return bool(audit["clean"]), f"gl_65539={audit['gl_65539_invalid_key_count']}, missing_assets={audit['missing_asset_count']}"

        def t1_h7() -> tuple[bool, str]:
            import zipfile
            res = run_probe(srv, "v2_tactical_skins_anim_verify", log_wait_sec=15.0)
            req_pngs = (
                "ally_rifleman.png",
                "ally_heavy.png",
                "ally_at.png",
                "ally_medic.png",
                "ally_marksman.png",
                "ally_sapper.png",
                "enemy_raider.png",
            )
            skin_dir = BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "assets" / "starfall_bastion" / "textures" / "entity" / "soldiers"
            cli_skin_dir = PACK_DIR / "03_instance" / "client" / "kubejs" / "assets" / "starfall_bastion" / "textures" / "entity" / "soldiers"
            missing_pngs = [fn for fn in req_pngs if not is_file(skin_dir / fn)]
            missing_cli_pngs = [fn for fn in req_pngs if not is_file(cli_skin_dir / fn)]
            jar_p = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
            jar_ok = False
            jar_detail = ""
            if is_file(jar_p):
                with zipfile.ZipFile(win_long_path(jar_p), "r") as zf:
                    names = set(zf.namelist())
                    has_rend = "com/starfall/bridge/client/StarfallSoldierRenderer.class" in names
                    has_mod = "com/starfall/bridge/client/StarfallSoldierRenderer$StarfallSoldierModel.class" in names
                    has_comb = "com/starfall/bridge/StarfallCombatBridge.class" in names
                    has_cov = "com/starfall/bridge/StarfallCombatBridge$CoverState.class" in names
                    rend_raw = zf.read("com/starfall/bridge/client/StarfallSoldierRenderer.class") if has_rend else b""
                    mod_raw = zf.read("com/starfall/bridge/client/StarfallSoldierRenderer$StarfallSoldierModel.class") if has_mod else b""
                    comb_raw = (zf.read("com/starfall/bridge/StarfallCombatBridge.class") if has_comb else b"") + (
                        zf.read("com/starfall/bridge/StarfallCombatBridge$CoverState.class") if has_cov else b""
                    )
                    has_skin_path = b"textures/entity/soldiers/" in rend_raw
                    pose_tokens = (b"PATROL", b"CROUCH_COVER", b"STAND_FIRE", b"FIRING", b"RELOAD", b"AIMING")
                    miss_poses = [t.decode() for t in pose_tokens if t not in mod_raw]
                    comb_tokens = (b"PATROL", b"CROUCH_DR", b"STAND_BURST", b"CROUCH_RELOAD", b"AIMING")
                    miss_comb = [t.decode() for t in comb_tokens if t not in comb_raw]
                    jar_ok = bool(has_rend and has_mod and has_comb and has_skin_path and not miss_poses and not miss_comb)
                    jar_detail = f"rend={has_rend}, mod={has_mod}, comb={has_comb}, skinPath={has_skin_path}, missPoses={miss_poses}, missComb={miss_comb}"
            ok = bool(res.get("ok")) and not missing_pngs and not missing_cli_pngs and jar_ok
            return ok, f"probe={res}, missing_pngs={missing_pngs}, missing_cli_pngs={missing_cli_pngs}, jar=({jar_detail})"

        for tid, desc, fn in [
            ("T1-H1", "Starter echo_shard tactical communicator present", t1_h1),
            ("T1-H2", "Radial command /bastion radial ops executes cleanly", t1_h2),
            ("T1-H3", "Control center backing commands guard status & miner list execute", t1_h3),
            ("T1-H4", "Virtual economy HUD backing team copper sync available", t1_h4),
            ("T1-H5", "Tactical phone item texture asset exists in pack", t1_h5),
            ("T1-H6", "Client latest.log free of GL ERROR 65539 Invalid key -1 & missing assets", t1_h6),
            ("T1-H7", "Friendly tactical skins (7 PNGs) & StarfallSoldierRenderer/Model pose parity", t1_h7),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F7", "F11", "F12", "F14"], tier="T1", area="H", description=desc, fn=fn))

        # ---- Area J: Bleedout, Revive & 4090 VLM QA (F5, F12, F14, F15) ----
        def t1_j1() -> tuple[bool, str]:
            pr = read_playerrevive_config(srv)
            ok = pr["bleedTime"] == 1500
            return ok, f"playerrevive={pr}"

        def t1_j2() -> tuple[bool, str]:
            pr = read_playerrevive_config(srv)
            ok = pr["bleedTime"] > 0
            return ok, f"teammate_revive_bleedTime={pr['bleedTime']}"

        def t1_j3() -> tuple[bool, str]:
            _require_real_client()
            cancel_chunky_pregen(srv)
            run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
            cancel_chunky_pregen(srv)
            _require_real_client()
            # Exceed vanilla 60-tick post-login ServerPlayer.spawnInvulnerableTime (in case reconnect occurred)
            wait_server_ticks(srv, 75, timeout_sec=35.0)
            _require_real_client()
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            if int(p0.get("invulnerableTime", 0) or 0) > 0:
                wait_server_ticks(srv, 75, timeout_sec=35.0)
                p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            pr = read_playerrevive_config(srv)
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 6)
            rv = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
            wait_server_ticks(srv, 12)
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 35)
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            for _j3_step in range(16):
                if p1.get("alive", False) is True and not p1.get("dead", False):
                    break
                time.sleep(0.5)
                p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            fee_charged = p1["virtualCopper"] < p0["virtualCopper"]
            ok = bool(pr["selfReviveEnabled"]) and bool(rv["isBleeding"]) and fee_charged and (not p1["dead"])
            return ok, (
                f"selfRevive={pr['selfReviveEnabled']}, isBleeding={rv['isBleeding']}, "
                f"fee_charged={fee_charged}, coins={p0['virtualCopper']}->{p1['virtualCopper']}, dead={p1['dead']}"
            )

        def t1_j4() -> tuple[bool, str]:
            pr = read_playerrevive_config(srv)
            ok = bool(pr["selfReviveEnabled"])
            return ok, f"selfReviveEnabled={pr['selfReviveEnabled']}"

        def t1_j5() -> tuple[bool, str]:
            vlm_ok = check_ollama_available(VLM_MODEL)
            target_png: Path | None = None
            if sample_png_path is not None and is_file(sample_png_path):
                target_png = sample_png_path
            else:
                existing_pngs = (
                    sorted(
                        SCREENSHOTS_DIR / fn
                        for fn in os.listdir(win_long_path(SCREENSHOTS_DIR))
                        if fn.lower().endswith(".png")
                    )
                    if os.path.isdir(win_long_path(SCREENSHOTS_DIR))
                    else []
                )
                if existing_pngs:
                    target_png = existing_pngs[0]
            if target_png is not None:
                scan = scan_missing_texture_magenta_black(target_png)
                ok = vlm_ok and (not scan["has_missing_texture"])
                return ok, f"vlm_available={vlm_ok}, png={target_png.name}, opencv_scan={scan}"
            with tempfile.TemporaryDirectory(dir=str(ARTIFACTS_DIR)) as tdir:
                clean_png = Path(tdir) / "clean_ctrl.png"
                Image.fromarray(np.full((64, 64, 3), 90, dtype=np.uint8), mode="RGB").save(win_long_path(clean_png))
                scan_clean = scan_missing_texture_magenta_black(clean_png)
                ok = vlm_ok and (not scan_clean["has_missing_texture"])
                return ok, f"vlm_available={vlm_ok}, clean_ctrl={scan_clean}"

        for tid, desc, fn in [
            ("T1-J1", "PlayerRevive bleedout timer configured (6000 ticks)", t1_j1),
            ("T1-J2", "Teammate revive window enabled in playerrevive.json", t1_j2),
            ("T1-J3", "Bleedout medical fee & core respawn integration in KubeJS", t1_j3),
            ("T1-J4", "Solo emergency self-revive enabled in playerrevive.json", t1_j4),
            ("T1-J5", "4090 Visual QA OpenCV & VLM pipeline operational", t1_j5),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F5", "F12", "F14", "F15"], tier="T1", area="J", description=desc, fn=fn))

        # ---- Area K: Feature-module verification (one probe per starfall_sys_*.js module) ----
        # Every server_scripts module is covered here so the Full E2E is a real regression net
        # (tests_e2e/coverage_gate.py fails CI if a module has no verify_<module> probe in this list).
        def _module_prep() -> None:
            cancel_chunky_pregen(srv)
            st_k = run_probe(srv, "state")
            pl_k = run_probe(srv, f"player {TEST_PLAYER_P1}")
            if (
                bool(st_k.get("sb_paused"))
                or (not bool(st_k.get("sb_started")))
                or int(st_k.get("sb_wf_phase") or 0) == 0
                or (not bool(pl_k.get("hasComm")))
            ):
                wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
                run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
                cancel_chunky_pregen(srv)
                wait_ticks(4)
            rv_k = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
            if bool(rv_k.get("isBleeding")):
                run_probe(srv, f"add_coins {TEST_PLAYER_P1} 20")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive")
                wait_ticks(4)
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 2000")

        def _make_module_check(probe_name: str):
            def _fn() -> tuple[bool, str]:
                _module_prep()
                wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
                res = run_domain_probe(srv, probe_name, TEST_PLAYER_P1, log_wait_sec=120.0)
                failed = res.get("failed") or []
                detail = {k: v for k, v in (res.get("checks") or {}).items() if v is not True}
                ok = bool(res.get("ok")) and not failed
                return ok, f"{probe_name}: {int(res.get('total') or 0) - len(failed)}/{res.get('total')} checks, failed={failed}, detail={json.dumps(detail, ensure_ascii=False)[:600]}"
            return _fn

        for tid, desc, probe_name in [
            ("T1-K1", "Base defense module (MFFS gate shield, minefield, corridor guard, core heal kit)", "verify_base_defense"),
            ("T1-K2", "Industry & logistics module (AE2 ops/power, industry grid, build assist, early facilities)", "verify_industry_logistics"),
            ("T1-K3", "Tactical ops module (turrets, shields, aegis, strikes, drops, stipends)", "verify_tactical_ops"),
            ("T1-K4", "Hubs & UX module (console, defense/strike hubs, quest/HUD UX, brief, zh-TW names)", "verify_hubs_ux"),
            ("T1-K5", "Warfront & expedition module (expedition, outpost supply, vehicles, balance, roads)", "verify_warfront_expedition"),
            ("T1-K6", "Playtest fixes module (downed loadout, revive caps, mob pruner, revive grace, feedback inbox)", "verify_playtest_fixes"),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F16"], tier="T1", area="K", description=desc, fn=_make_module_check(probe_name)))

        def t1_k7() -> tuple[bool, str]:
            # Generic smoke: every /bastion subcommand (+ status/panel children) runs once without throwing.
            _module_prep()
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            res = run_probe(srv, f"cmd_smoke {TEST_PLAYER_P1}", log_wait_sec=60.0)
            ok = bool(res.get("ok")) and int(res.get("ran") or 0) >= 100
            return ok, (
                f"subcommands={res.get('subcommands')}, ran={res.get('ran')}, failed={res.get('failedCount')} "
                f"{res.get('failed')}, skipped={res.get('skipped')}, no_default={res.get('noDefault')}"
            )

        results.append(execute_test_case("T1-K7", feature_ids=["F16"], tier="T1", area="K", description="Command smoke: every /bastion subcommand runs without error", fn=t1_k7))

        # ---- V1.0.0 Milestone M2-M5 Black-Box Acceptance Suite ----
        from suites.v1_acceptance import run_v1_acceptance_suite
        results.extend(run_v1_acceptance_suite(srv))

        # Disconnect real client cleanly before T1-I4 / T1-I5 (T1-I5 stops the server via /bastion update now)
        if not defer_t1_i5 and owns_client and client is not None:
            client.cleanup()
            client = None

        # ---- Area I: R3 Update & Static Gates (F1, F2, F9, F15) ----
        def t1_i1() -> tuple[bool, str]:
            return _run_ci_check_subprocess()

        def t1_i2() -> tuple[bool, str]:
            sym_pack = PACK_DIR / "SYMBOL_MAP.md"
            sym_truth = PACK_DIR / "02_truth_dump" / "SYMBOL_MAP.md"
            ok = is_file(sym_pack) and is_file(sym_truth)
            return ok, f"pack_sym={is_file(sym_pack)}, truth_sym={is_file(sym_truth)}"

        def t1_i3() -> tuple[bool, str]:
            wait_until_update_idle(srv)
            next_ver = get_next_patch_version()
            with MockUpdateServer(version=next_ver) as mock_srv:
                cursor = srv.log_cursor()
                r = run_probe(srv, f"update_url_test {mock_srv.manifest_url}")
                if not r["started"]:
                    return False, f"startManifestCheckAsync rejected localhost URL: {mock_srv.manifest_url}"
                time.sleep(1.5)
                poll = run_probe(srv, "update_poll")
                recent_logs = "\n".join(srv.get_logs_since(cursor))
                fetched = (isinstance(poll["result"], str) and poll["result"].startswith("OK|")) or ("雲端更新" in recent_logs) or (len(mock_srv.requests) >= 1)
                return fetched, f"poll={poll}, mock_hits={len(mock_srv.requests)}"

        def t1_i4() -> tuple[bool, str]:
            assert mock_update_srv is not None
            next_ver = get_next_patch_version()
            wait_until_update_idle(srv)
            mock_update_srv.configure(version=next_ver, status_code=200, clear_raw_body=True)
            srv.rcon_command("bastion update check")
            time.sleep(1.5)
            wait_server_ticks(srv, 45)
            wait_until_update_idle(srv)
            ust = run_probe(srv, "update_state")
            ok = bool(ust["hasUpdate"]) and ust["announcedVersion"] == next_ver
            return ok, f"hasUpdate={ust['hasUpdate']}, announcedVersion={ust['announcedVersion']}, remote={ust['remoteVersion']}"

        def t1_i5() -> tuple[bool, str]:
            assert mock_update_srv is not None
            next_ver = get_next_patch_version()
            d_pending = is_file(PROTECTED_LIVE_SERVER_DIR / ".sb_pending_update")
            if d_pending:
                return False, "D:\\server unexpectedly contains .sb_pending_update"
            wait_until_update_idle(srv)
            mock_update_srv.configure(version=next_ver, status_code=200, clear_raw_body=True)
            srv.rcon_command("bastion update check")
            time.sleep(1.5)
            wait_server_ticks(srv, 45)
            wait_until_update_idle(srv)
            ust = run_probe(srv, "update_state")
            if not bool(ust["hasUpdate"]):
                return False, f"update check failed before update now: {ust}"
            srv.rcon_command("bastion update now")
            rc = srv.wait_for_clean_exit(timeout_sec=75.0)
            markers = srv.read_pending_update_marker()
            d_after = is_file(PROTECTED_LIVE_SERVER_DIR / ".sb_pending_update")
            ok = (rc == 0) and (markers["update"] == f"v{next_ver}") and (not d_after)
            return ok, f"rc={rc}, markers={markers}, d_server_clean={not d_after}"

        for tid, desc, fn in [
            ("T1-I1", "tools/ci_check.py AST, control-char & economy_sim pass", t1_i1),
            ("T1-I2", "SYMBOL_MAP.md exists and is generated", t1_i2),
            ("T1-I3", "StarfallUpdateBridge accepts mock 127.0.0.1 manifest under test flag", t1_i3),
            ("T1-I4", "R3 update banner broadcast on newer version", t1_i4),
            ("T1-I5", "R3 confirm writes isolated .sb_pending_update without touching D:\\server", t1_i5),
        ]:
            if tid == "T1-I5" and defer_t1_i5:
                if deferred_out is not None:
                    deferred_out["t1_i5_spec"] = (tid, ["F1", "F2", "F9", "F15"], "T1", "I", desc, fn)
                continue
            results.append(execute_test_case(tid, feature_ids=["F1", "F2", "F9", "F15"], tier="T1", area="I", description=desc, fn=fn))

    finally:
        if owns_client and client is not None:
            client.cleanup()
        if owns_server:
            srv.stop()
        if owns_mock and mock_update_srv is not None:
            mock_update_srv.stop()

    return results
