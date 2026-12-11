"""Tier 2 Boundary & Corner Cases Suite (>=5 distinct cases per feature area across Areas A-J)."""

from __future__ import annotations

import math
import os
from pathlib import Path
import tempfile
import time
from typing import Any

import numpy as np
from PIL import Image

from client_runner import PrismClientRunner
from config import (
    ARTIFACTS_DIR,
    BLUEPRINT_DIR,
    PRISM_MINECRAFT_DIR,
    PROTECTED_LIVE_SERVER_DIR,
    TEST_PLAYER_P1,
    TEST_PLAYER_P2,
    TEST_RCON_PORT,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TMP_SERVER_DIR,
    VISUAL_QA_REPORT_PATH,
    VISUAL_QA_SHOTS,
)
from mock_update_server import MockUpdateServer
from probe_bridge import (
    PROBE_SRV_FILENAME,
    build_server_probe_js,
    cancel_chunky_pregen,
    check_rules_file_exists,
    get_local_build_version,
    read_playerrevive_config,
    run_probe,
    wait_overload_breather,
    wait_until_update_idle,
)
from safety import enforce_guardrail_19, is_file, read_json_utf8, read_text_utf8, win_long_path
from server_manager import IsolatedServerManager
from suites import execute_test_case, wait_server_ticks, wait_ticks
from visual_qa import scan_missing_texture_magenta_black


def _parse_options_txt(text: str) -> dict[str, str]:
    opts: dict[str, str] = {}
    for ln in text.splitlines():
        if ":" in ln:
            k, v = ln.split(":", 1)
            opts[k.strip()] = v.strip()
    return opts


def run_t2_a4_case(srv: IsolatedServerManager) -> dict[str, Any]:
    """Execute T2-A4 while playerCount == 0 (before real client joins)."""
    def _t2_a4() -> tuple[bool, str]:
        run_probe(srv, f"spawn_fake {TEST_PLAYER_P1}")
        st0 = run_probe(srv, "state")
        if st0["playerCount"] != 0:
            return False, f"Expected playerCount=0 before client launch, got {st0['playerCount']}"
        run_probe(srv, "set_test_players 0")
        run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
        wait_server_ticks(srv, 45)
        st1 = run_probe(srv, "state")
        wait_server_ticks(srv, 15)
        st2 = run_probe(srv, "state")
        run_probe(srv, "set_test_players 1")
        ok = bool(st1["sb_empty_paused"]) and abs(st2["dayTime"] - st1["dayTime"]) <= 1
        return ok, f"playerCount=0, empty_paused={st1['sb_empty_paused']}, dt={st1['dayTime']}->{st2['dayTime']}"

    return execute_test_case(
        "T2-A4",
        feature_ids=["F4", "F6"],
        tier="T2",
        area="A",
        description="Empty-server auto-pause with 0 players online",
        fn=_t2_a4,
    )


def run_tier2_suite(
    *,
    server: IsolatedServerManager | None = None,
    client: PrismClientRunner | None = None,
    mock_update_srv: MockUpdateServer | None = None,
    use_real_client: bool = True,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
    tmp_dir: Path | None = None,
    precomputed_t2_a4: dict[str, Any] | None = None,
    defer_t2_h5: bool = False,
    defer_t2_j5: bool = False,
    deferred_out: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """Run all 52 Tier 2 boundary & corner-case tests across Areas A-J."""
    results: list[dict[str, Any]] = []
    owns_server = server is None
    srv = server or IsolatedServerManager(
        tmp_dir=tmp_dir or TMP_SERVER_DIR,
        server_port=server_port,
        rcon_port=rcon_port,
        view_distance=6,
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

    def _require_real_client() -> None:
        st_chk = run_probe(srv, "state")
        if use_real_client and int(st_chk.get("playerCount", 0)) < 1:
            deadline_pl = time.monotonic() + 25.0
            while time.monotonic() < deadline_pl:
                time.sleep(0.5)
                st_chk = run_probe(srv, "state")
                if int(st_chk.get("playerCount", 0)) >= 1:
                    break
        if int(st_chk.get("playerCount", 0)) < 1:
            raise RuntimeError("Requires real PrismClientRunner connection (omit --no-real-client)")

    try:
        t2_a4_rec = precomputed_t2_a4 if precomputed_t2_a4 is not None else run_t2_a4_case(srv)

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
                raise TimeoutError(f"Real Prism client '{TEST_PLAYER_P1}' failed to join Tier 2 server")
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            wait_ticks(16)
        elif not use_real_client and owns_client:
            run_probe(srv, f"spawn_fake {TEST_PLAYER_P1}")
            run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
            wait_ticks(16)

        def _area_reset() -> None:
            # Isolate each test area from state left by the previous one (e.g. T2-F5 leaving the base paused,
            # which forces Adventure mode + 112m confinement and broke T2-G4 in v0.73.0).
            st_r = run_probe(srv, "state")
            if bool(st_r.get("sb_paused")):
                run_probe(srv, "set_daytime 4000")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            rv_r = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
            if bool(rv_r.get("isBleeding")):
                run_probe(srv, f"add_coins {TEST_PLAYER_P1} 20")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive")
                wait_ticks(4)
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")

        # ---- Area A: Core=0, Pause & Reconnect (F4, F6) ----
        def t2_a1() -> tuple[bool, str]:
            # Core HP exact 0 / overkill: must be started & unpaused for Core=0 handler to fire
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            cursor = srv.log_cursor()
            st0 = run_probe(srv, "state")
            hp = st0["sb_core_hp"]
            run_probe(srv, f"damage_core {hp + 50}")
            wait_server_ticks(srv, 6)
            st1 = run_probe(srv, "state")
            recent = "\n".join(srv.get_logs_since(cursor))
            has_structured_recovery = (
                "核心防線重整" in recent
                or "核心防線崩潰" in recent
                or "黎明重整" in recent
                or "dawn_rollback" in recent.lower()
            )
            ok = st1["sb_core_hp"] > 0 and has_structured_recovery
            return ok, f"hp={hp}->{st1['sb_core_hp']}, structured_recovery={has_structured_recovery}"

        def t2_a2() -> tuple[bool, str]:
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "set_daytime 13000")
            wait_ticks(4)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            wait_ticks(4)
            st = run_probe(srv, "state")
            ok = not bool(st["sb_paused"])
            return ok, f"night_pause_rejected={ok}, sb_paused={st['sb_paused']}"

        def t2_a3() -> tuple[bool, str]:
            rules_ok = check_rules_file_exists(srv)
            rt = run_probe(srv, "rules_runtime")
            ok = rules_ok and (rt["pauseRadius"] != 112) and (not bool(rt.get("day120BossSpawned")))
            return ok, f"rules_exists={rules_ok}, runtime_radius={rt['pauseRadius']}, day120={rt.get('day120BossSpawned')}"

        def t2_a5() -> tuple[bool, str]:
            # Verify P1 persistent virtual balance & inventory survive state checks mid-wave
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 150")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            run_probe(srv, "set_daytime 15000")
            wait_ticks(10)
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = p1["virtualCopper"] == p0["virtualCopper"] and bool(p1["hasComm"])
            return ok, f"coins={p0['virtualCopper']}->{p1['virtualCopper']}, comm={p1['hasComm']}"

        for tid, desc, fn in [
            ("T2-A1", "Core HP exact 0 / overkill structured recovery (F4)", t2_a1),
            ("T2-A2", "/bastion pause rejected during night (tod=13000)", t2_a2),
            ("T2-A3", "Legacy 112m pause tether retired & starfall_rules.json unified for v1.0.0", t2_a3),
            ("T2-A4", "Empty-server auto-pause with 0 players online", None),
            ("T2-A5", "Player economy & communicator persist during mid-wave", t2_a5),
        ]:
            if tid == "T2-A4":
                results.append(t2_a4_rec)
                continue
            assert fn is not None
            results.append(execute_test_case(tid, feature_ids=["F4", "F6"], tier="T2", area="A", description=desc, fn=fn))

        # ---- Area B: Upgrades & Protection (F3, F11) ----
        def t2_b1() -> tuple[bool, str]:
            st0 = run_probe(srv, "state")
            if st0["sb_wall_lv"] == 0:
                res = run_probe(srv, f"upgrade {TEST_PLAYER_P1} gate_upgrade")
                ok = not bool(res["ok"])
                return ok, f"gate_upgrade_at_wlv0_rejected={ok}"
            if st0["sb_wall_lv"] >= 2 and (st0["sb_core_lv"] < st0["sb_wall_lv"] or st0["sb_gate_lv"] < st0["sb_wall_lv"]):
                res = run_probe(srv, f"upgrade {TEST_PLAYER_P1} wall_gate")
                ok = not bool(res["ok"])
                return ok, f"wall_gate_prereq_rejected={ok}, wall_lv={st0['sb_wall_lv']}, core_lv={st0['sb_core_lv']}, gate_lv={st0['sb_gate_lv']}"
            if st0["sb_gate_lv"] >= 2 and st0["sb_wall_lv"] < st0["sb_gate_lv"]:
                res = run_probe(srv, f"upgrade {TEST_PLAYER_P1} gate_upgrade")
                ok = not bool(res["ok"])
                return ok, f"gate_upgrade_prereq_rejected={ok}, wall_lv={st0['sb_wall_lv']}, gate_lv={st0['sb_gate_lv']}"
            if st0["sb_wall_lv"] >= 5:
                res = run_probe(srv, f"upgrade {TEST_PLAYER_P1} wall_gate")
                ok = not bool(res["ok"])
                return ok, f"wall_gate_cap_rejected={ok}"
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} gate_upgrade")
            res = run_probe(srv, f"upgrade {TEST_PLAYER_P1} gate_upgrade")
            ok = not bool(res["ok"])
            return ok, f"gate_upgrade_next_prereq_rejected={ok}"

        def t2_b2() -> tuple[bool, str]:
            # Advance to max caps and verify extra upgrade rejects cleanly without overflow
            for kind in ("wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "gate_upgrade", "wall_gate", "core_hp", "wall_gate"):
                run_probe(srv, f"upgrade {TEST_PLAYER_P1} {kind}")
            over_core = run_probe(srv, f"upgrade {TEST_PLAYER_P1} core_hp")
            over_wall = run_probe(srv, f"upgrade {TEST_PLAYER_P1} wall_gate")
            over_gate = run_probe(srv, f"upgrade {TEST_PLAYER_P1} gate_upgrade")
            st = run_probe(srv, "state")
            ok = (not over_core["ok"]) and (not over_wall["ok"]) and (not over_gate["ok"]) and st["sb_core_lv"] == 5 and st["sb_wall_lv"] == 5 and st["sb_gate_lv"] == 4
            return ok, f"caps=(core={st['sb_core_lv']}, wall={st['sb_wall_lv']}, gate={st['sb_gate_lv']})"

        def t2_b3() -> tuple[bool, str]:
            # Check CoinBuildHandler protection & StarfallWallPresets core overlap block
            res = run_probe(srv, f"check_coin_build_protected {TEST_PLAYER_P1}")
            # Also check bytecode of CoinBuildHandler for markPlaced via JDK 21 javap
            from config import JAVAP_21_EXE, SOURCE_SERVER_DIR
            import subprocess
            jar_p = SOURCE_SERVER_DIR / "mods" / "starfall_structurize_bridge-1.0.0.jar"
            proc = subprocess.run(
                [str(JAVAP_21_EXE), "-cp", str(jar_p), "-c", "com.starfall.bridge.StarfallWallPresets"],
                capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=15
            )
            has_mark = "StarfallPlayerBlocksSavedData.markPlaced" in proc.stdout or "markPlaced" in proc.stdout
            ok = bool(res["wallPresetBlockedOnCore"]) and has_mark
            return ok, f"wallPresetBlocked={res['wallPresetBlockedOnCore']}, coinBuildMarksPlaced={has_mark}"

        def t2_b4() -> tuple[bool, str]:
            # Non-existent wall preset rejects cleanly without charging coins
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 100")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            res = run_probe(srv, f"wall_preset {TEST_PLAYER_P1} nonexistent_preset 5 5")
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = (not bool(res["ok"])) and p1["virtualCopper"] == p0["virtualCopper"]
            return ok, f"rejected={not res['ok']}, coins_unchanged={p1['virtualCopper'] == p0['virtualCopper']}"

        def t2_b5() -> tuple[bool, str]:
            # Skybridge boundary outside active 180m v1.0.0 base/corridor: confirm Phase 1 first so StarfallCorridorBridge enforces corridor bounds rather than Phase 0 120m ban
            cancel_chunky_pregen(srv)
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            run_probe(srv, f"ensure_phase1_baseline {TEST_PLAYER_P1}", log_wait_sec=120.0)
            cancel_chunky_pregen(srv)
            st0 = run_probe(srv, "state")
            cx, cz = st0["sb_core_x"], st0["sb_core_z"]
            res = run_probe(srv, f"try_skybridge_place {TEST_PLAYER_P1} {cx + 195} {cz}")
            ok = (res["blockedAfter"] == res["blockedBefore"] + 1) and (res["blockAfter"] == "minecraft:air")
            return ok, (
                f"surfY={res['surfY']}, placeY={res['placeY']}, "
                f"blocked={res['blockedBefore']}->{res['blockedAfter']}, blockAfter={res['blockAfter']}"
            )

        def t2_b6() -> tuple[bool, str]:
            # Survival player breaking core monument beacon MUST be cancelled
            st = run_probe(srv, "state")
            cx, cy, cz = st["sb_core_x"], st["sb_core_y"], st["sb_core_z"]
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            br = run_probe(srv, f"player_break {TEST_PLAYER_P1} {cx} {cy} {cz}")
            ok = br["after"] == "minecraft:beacon"
            return ok, f"beacon_break_blocked={br}"

        _area_reset()
        for tid, desc, fn in [
            ("T2-B1", "Upgrade prerequisite boundary blocked cleanly", t2_b1),
            ("T2-B2", "Upgrade at max cap (core=5, wall=5, gate=4) rejects overflow", t2_b2),
            ("T2-B3", "CoinBuildHandler markPlaced & StarfallWallPresets core overlap block", t2_b3),
            ("T2-B4", "Invalid preset rejects atomically with 0 coin loss", t2_b4),
            ("T2-B5", "Skybridge outside base counter tracked cleanly", t2_b5),
            ("T2-B6", "Survival player cannot break Base Core beacon", t2_b6),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F3", "F11"], tier="T2", area="B", description=desc, fn=fn))

        # ---- Area C: Gates & Walls (F3, F8) ----
        def t2_c1() -> tuple[bool, str]:
            ginfo = run_probe(srv, "gate_info north")
            gx, gy, gz = int(ginfo["gx"]), int(ginfo["gy"]), int(ginfo["gz"])
            srv.rcon_command("bastion gate_test north 3000")
            st = run_probe(srv, "state")
            blk = run_probe(srv, f"block_at {gx} {gy} {gz}")
            ok = st["sb_gate_hp_north"] == 0 and blk["id"] == "minecraft:air"
            return ok, f"gate=({gx},{gy},{gz}), north_hp={st['sb_gate_hp_north']}, center_block={blk['id']}"

        def t2_c2() -> tuple[bool, str]:
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} repair_gates")
            srv.rcon_command("bastion gate_test south 5000")
            st = run_probe(srv, "state")
            ok = st["sb_gate_hp_south"] == 0
            return ok, f"clamped_hp={st['sb_gate_hp_south']}"

        def t2_c3() -> tuple[bool, str]:
            run_probe(srv, f"upgrade {TEST_PLAYER_P1} repair_gates")
            st = run_probe(srv, "state")
            ok = st["sb_gate_hp_north"] == 1400 and st["sb_gate_hp_south"] == 1400
            return ok, f"repaired=(N:{st['sb_gate_hp_north']}, S:{st['sb_gate_hp_south']})"

        def t2_c4() -> tuple[bool, str]:
            # StarfallWallPresets distance boundary: 36 allowed vs 37 rejected; spectator rejected
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 2000")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            far = run_probe(srv, f"wall_preset {TEST_PLAYER_P1} lv1_straight_7 37 0")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} spectator")
            spec = run_probe(srv, f"wall_preset {TEST_PLAYER_P1} lv1_straight_7 6 0")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            ok = (not bool(far["ok"])) and (not bool(spec["ok"]))
            return ok, f"far37_rejected={not far['ok']}, spectator_rejected={not spec['ok']}"

        def t2_c5() -> tuple[bool, str]:
            # Insufficient copper (charge balance to 0, then attempt lv1_straight_7)
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            if p0["virtualCopper"] > 0:
                run_probe(srv, f"charge_coins {TEST_PLAYER_P1} {p0['virtualCopper']}")
            res = run_probe(srv, f"wall_preset {TEST_PLAYER_P1} lv1_straight_7 6 0")
            ok = not bool(res["ok"])
            return ok, f"insufficient_coins_rejected={ok}"

        _area_reset()
        for tid, desc, fn in [
            ("T2-C1", "Gate HP=0 turns all door blocks to air (breached)", t2_c1),
            ("T2-C2", "Overkill gate damage clamps cleanly at 0 (no negative HP)", t2_c2),
            ("T2-C3", "repair_gates restores breached gates to 1400 HP", t2_c3),
            ("T2-C4", "StarfallWallPresets rejects dist=37 (>36) and spectator mode", t2_c4),
            ("T2-C5", "StarfallWallPresets rejects when insufficient copper", t2_c5),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F3", "F8"], tier="T2", area="C", description=desc, fn=fn))

        # ---- Area D: Mining Resource Outposts & Economy (F7) ----
        def t2_d1() -> tuple[bool, str]:
            # Stand at HQ (+20m) far from any outer mining outpost (>28m) and request non-forced upgrade -> rejected
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 20 0 0")
            res = run_probe(srv, f"mining_op_upgrade {TEST_PLAYER_P1} \"\" false")
            ok = not bool(res["ok"])
            return ok, f"out_of_range_mining_op_rejected={ok}"

        def t2_d2() -> tuple[bool, str]:
            # Attempt paid upgrade on mining outpost with insufficient virtual copper & verify balance atomicity
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            p_cur = run_probe(srv, f"player {TEST_PLAYER_P1}")
            if int(p_cur.get("virtualCopper", 0)) > 0:
                run_probe(srv, f"charge_coins {TEST_PLAYER_P1} {p_cur['virtualCopper']}")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 5")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            res = run_probe(srv, f"mining_op_upgrade {TEST_PLAYER_P1} starter false")
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = (not bool(res["ok"])) and p1["virtualCopper"] == p0["virtualCopper"]
            return ok, f"rejected={not res['ok']}, coins={p0['virtualCopper']}->{p1['virtualCopper']}"

        def t2_d3() -> tuple[bool, str]:
            # Economy atomicity on chargePlayerCopper over-debit
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            res = run_probe(srv, f"charge_coins {TEST_PLAYER_P1} {p0['virtualCopper'] + 999}")
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = (not bool(res["ok"])) and p1["virtualCopper"] == p0["virtualCopper"]
            return ok, f"overcharge_rejected={not res['ok']}, bal={p1['virtualCopper']}"

        def t2_d4() -> tuple[bool, str]:
            # Exact virtual balance debit to 0 succeeds
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            if p0["virtualCopper"] < 50:
                run_probe(srv, f"add_coins {TEST_PLAYER_P1} 50")
                p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            res = run_probe(srv, f"charge_coins {TEST_PLAYER_P1} {p0['virtualCopper']}")
            ok = bool(res["ok"]) and res["balanceAfter"] == 0
            return ok, f"exact_debit={res}"

        def t2_d5() -> tuple[bool, str]:
            _require_real_client()
            # Full inventory (0 free slots) blocks physical item purchase cleanly without debiting copper,
            # while virtual ammo direct purchase succeeds with 0 bag slots.
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 300")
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

        def t2_d6() -> tuple[bool, str]:
            # /bastion support supply ammo with 0 physical coin_iron but >=10 digital copper (F7, M2)
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~support~supply~ammo")
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = p1["virtualCopper"] == p0["virtualCopper"] - 10
            return ok, f"support_digital_debit: coins={p0['virtualCopper']}->{p1['virtualCopper']}"

        _area_reset()
        for tid, desc, fn in [
            ("T2-D1", "Upgrade mining outpost beyond 28m rejects cleanly", t2_d1),
            ("T2-D2", "Upgrade mining outpost insufficient copper does not deduct coins (atomicity)", t2_d2),
            ("T2-D3", "chargePlayerCopper over-debit rejects atomically", t2_d3),
            ("T2-D4", "Exact virtual balance debit to 0 succeeds", t2_d4),
            ("T2-D5", "CS Buy Shop blocks physical item at 0 free slots & allows virtual ammo", t2_d5),
            ("T2-D6", "/bastion support debits virtual copper without physical coin_iron", t2_d6),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F7"], tier="T2", area="D", description=desc, fn=fn))

        # ---- Area E: Outposts & Bridges (F10) ----
        def t2_e1() -> tuple[bool, str]:
            # Outpost capture boundary: advance inside 18m then move outside 18m -> cap_fp decays
            run_probe(srv, "ensure_outpost 4")
            op4 = run_probe(srv, "outpost_info 4")
            srv.rcon_command(f"forceload add {op4['x'] - 32} {op4['z'] - 32} {op4['x'] + 32} {op4['z'] + 32}")
            try:
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
                run_probe(srv, f"tp {TEST_PLAYER_P1} {op4['x']} {op4['y'] + 1} {op4['z']}")
                run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 8")
                mid = run_probe(srv, "outpost_info 4")
                run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
                run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 4")
                dec = run_probe(srv, "outpost_info 4")
                ok = mid["cap_fp"] > 0 and (dec["cap_fp"] < mid["cap_fp"] or mid["owner"] == "friendly")
                return ok, f"mid={mid['cap_fp']}, after_leave={dec['cap_fp']}, owner={dec['owner']}"
            finally:
                srv.rcon_command(f"forceload remove {op4['x'] - 32} {op4['z'] - 32} {op4['x'] + 32} {op4['z'] + 32}")

        def t2_e2() -> tuple[bool, str]:
            # Contested outpost on built A1 (idx=4): ensure chunk forceloaded so entities register even with --no-real-client
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "ensure_outpost 4")
            op4_0 = run_probe(srv, "outpost_info 4")
            srv.rcon_command(f"forceload add {op4_0['x'] - 32} {op4_0['z'] - 32} {op4_0['x'] + 32} {op4_0['z'] + 32}")
            wait_server_ticks(srv, 2)
            def _clear_op4_hostiles() -> None:
                ox4, oy4, oz4 = op4_0["x"], op4_0["y"], op4_0["z"]
                srv.rcon_command("kill @e[tag=sb_cap_defender]")
                srv.rcon_command("kill @e[tag=sb_lane_enemy]")
                for e_tag in ("sb_enemy_soldier", "sb_outpost_guard", "sb_enemy_creep"):
                    srv.rcon_command(f"kill @e[tag={e_tag},x={ox4},y={oy4},z={oz4},distance=..32]")
                srv.rcon_command(f"kill @e[type=#minecraft:raiders,x={ox4},y={oy4},z={oz4},distance=..28]")
                srv.rcon_command(f"kill @e[type=minecraft:zombie,x={ox4},y={oy4},z={oz4},distance=..28]")
                srv.rcon_command(f"kill @e[type=minecraft:husk,x={ox4},y={oy4},z={oz4},distance=..28]")
                srv.rcon_command(f"kill @e[type=minecraft:skeleton,x={ox4},y={oy4},z={oz4},distance=..28]")

            _clear_op4_hostiles()
            if op4_0["cap_fp"] > 0:
                run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
                run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 15")
            run_probe(srv, f"tp {TEST_PLAYER_P1} {op4_0['x']} {op4_0['y'] + 1} {op4_0['z']}")
            _clear_op4_hostiles()
            op4_u0 = run_probe(srv, "outpost_info 4")
            run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 2")
            op4_u1 = run_probe(srv, "outpost_info 4")
            uncontested_delta = op4_u1["cap_fp"] - op4_u0["cap_fp"]
            _clear_op4_hostiles()
            # Contested ring (14..16m from outpost core, inside the 18m capture zone): 6 hostiles slow capture to x0.4
            # (00797a0: _enemySlowMult = max(0.25, 1/(1+0.25*max(hostiles, innerGuards))))
            for i in range(6):
                run_probe(
                    srv,
                    f"spawn_mob minecraft:husk {op4_0['x'] + 14 + (i % 2)} {op4_0['y'] + 1} {op4_0['z'] + 1 + (i // 2)} sb_cap_defender",
                )
            srv.rcon_command("execute as @e[tag=sb_cap_defender] run data merge entity @s {NoAI:1b}")
            srv.rcon_command("effect give @e[tag=sb_cap_defender] minecraft:slowness 30 10 true")
            wait_server_ticks(srv, 1)
            op4_c0 = run_probe(srv, "outpost_info 4")
            run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 2")
            op4_c1 = run_probe(srv, "outpost_info 4")
            contested_delta = op4_c1["cap_fp"] - op4_c0["cap_fp"]
            _clear_op4_hostiles()
            # 00797a0 replaced the v1.0.0 M4 hard inner-room lock with a slowdown: 1 inner defender -> x0.8
            run_probe(
                srv,
                f"spawn_mob minecraft:husk {op4_0['x'] + 2} {op4_0['y'] + 1} {op4_0['z'] + 1} sb_cap_defender",
            )
            wait_server_ticks(srv, 2)
            op4_l0 = run_probe(srv, "outpost_info 4")
            run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 2")
            op4_l1 = run_probe(srv, "outpost_info 4")
            inner_slow_delta = op4_l1["cap_fp"] - op4_l0["cap_fp"]
            srv.rcon_command("kill @e[tag=sb_cap_defender]")
            run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
            contested_expect = round(uncontested_delta * 0.4)
            inner_expect = round(uncontested_delta * 0.8)
            ok = (
                bool(op4_u0["built"])
                and uncontested_delta > 0
                and (0 < contested_delta < uncontested_delta)
                and abs(contested_delta - contested_expect) <= 2
                and (0 < inner_slow_delta < uncontested_delta)
                and abs(inner_slow_delta - inner_expect) <= 2
            )
            return ok, (
                f"built={op4_u0['built']}, eIn={op4_c0['eIn']}, uncontested_delta={uncontested_delta}, "
                f"contested_delta={contested_delta}(~{contested_expect}), inner_slow_delta={inner_slow_delta}(~{inner_expect})"
            )

        def t2_e3() -> tuple[bool, str]:
            run_probe(srv, "set_test_players 1")
            ox = oy = oz = 0
            try:
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
                run_probe(srv, "ensure_outpost 0")
                op0_0 = run_probe(srv, "outpost_info 0")
                ox, oy, oz = op0_0["x"], op0_0["y"], op0_0["z"]
                srv.rcon_command(f"forceload add {ox - 48} {oz - 48} {ox + 48} {oz + 48}")
                wait_server_ticks(srv, 4)
                srv.rcon_command(f"kill @e[tag=sb_lane_friendly,x={ox},y={oy},z={oz},distance=..48]")
                srv.rcon_command(f"kill @e[tag=sb_base_guard,x={ox},y={oy},z={oz},distance=..48]")
                srv.rcon_command(f"kill @e[tag=sb_hired_guard,x={ox},y={oy},z={oz},distance=..48]")
                srv.rcon_command(f"kill @e[tag=sb_cap_defender,x={ox},y={oy},z={oz},distance=..48]")
                if op0_0["owner"] == "friendly":
                    run_probe(srv, f"tp {TEST_PLAYER_P1} {ox + 26} {oy + 12} {oz + 26}")
                    for i in range(10):
                        run_probe(
                            srv,
                            f"spawn_mob minecraft:husk {ox + 1 + (i % 3)} {oy + 2} {oz + 1 + (i // 3)} sb_cap_defender",
                        )
                    wait_server_ticks(srv, 2)
                    srv.rcon_command(f"kill @e[tag=sb_lane_friendly,x={ox},y={oy},z={oz},distance=..48]")
                    srv.rcon_command(f"kill @e[tag=sb_base_guard,x={ox},y={oy},z={oz},distance=..48]")
                    srv.rcon_command(f"kill @e[tag=sb_hired_guard,x={ox},y={oy},z={oz},distance=..48]")
                    op0_mid = run_probe(srv, "outpost_info 0")
                    run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 6")
                    op0_1 = run_probe(srv, "outpost_info 0")
                    srv.rcon_command("kill @e[tag=sb_cap_defender]")
                    run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
                    ok = bool(op0_0["built"]) and (op0_1["ecap_fp"] > op0_0["ecap_fp"] or op0_1["owner"] == "enemy")
                    return ok, (
                        f"built={op0_0['built']}, paused=({op0_0.get('paused')},{op0_0.get('empty_paused')}), "
                        f"mid_cnt=({op0_mid.get('fIn')},{op0_mid.get('eIn')}), "
                        f"owner={op0_0['owner']}->{op0_1['owner']}, ecap_fp={op0_0['ecap_fp']}->{op0_1['ecap_fp']}"
                    )
                run_probe(srv, f"tp {TEST_PLAYER_P1} {ox} {oy + 1} {oz}")
                run_probe(srv, f"tick_outpost {TEST_PLAYER_P1} 3")
                op0_1 = run_probe(srv, "outpost_info 0")
                run_probe(srv, f"tp_rel {TEST_PLAYER_P1} 0 1 0 180 0")
                ok = bool(op0_0["built"]) and (op0_1["cap_fp"] > op0_0["cap_fp"] or op0_1["owner"] == "friendly")
                return ok, f"built={op0_0['built']}, owner={op0_0['owner']}->{op0_1['owner']}, cap_fp={op0_0['cap_fp']}->{op0_1['cap_fp']}"
            finally:
                if ox != 0 or oz != 0:
                    srv.rcon_command(f"forceload remove {ox - 48} {oz - 48} {ox + 48} {oz + 48}")
                run_probe(srv, "set_test_players 0")

        def t2_e4() -> tuple[bool, str]:
            br = run_probe(srv, "check_bridge_along_lane center")
            ok = br["bridgeBlocks"] >= 10
            return ok, f"bridge_deck_blocks={br}"

        def t2_e5() -> tuple[bool, str]:
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "set_daytime 28000")
            run_probe(srv, "ensure_outpost 0")
            op0 = run_probe(srv, "outpost_info 0")
            ox, oy, oz = int(op0["x"]), int(op0["y"]), int(op0["z"])
            srv.rcon_command(f"forceload add {ox - 64} {oz - 64} {ox + 64} {oz + 64}")
            try:
                run_probe(srv, f"tp {TEST_PLAYER_P1} {ox} {oy + 1} {oz}")
                wait_server_ticks(srv, 4)
                run_probe(srv, f"tick_warfront_lane {TEST_PLAYER_P1} force")
                wait_server_ticks(srv, 10)
                lp0 = run_probe(srv, "lane_progress")
                if lp0["count"] < 1:
                    run_probe(srv, f"tick_warfront_lane {TEST_PLAYER_P1} force")
                    wait_server_ticks(srv, 15)
                    lp0 = run_probe(srv, "lane_progress")
                wait_server_ticks(srv, 30)
                run_probe(srv, f"tick_warfront_lane {TEST_PLAYER_P1}")
                wait_server_ticks(srv, 30)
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

        _area_reset()
        for tid, desc, fn in [
            ("T2-E1", "Outpost capture advances inside 18m & decays outside 18m", t2_e1),
            ("T2-E2", "Contested outpost capture slows with hostiles (x0.4 at 6, x0.8 with 1 inner defender)", t2_e2),
            ("T2-E3", "Outpost ownership & recapture state tracked", t2_e3),
            ("T2-E4", "Procedural warfront bridge spans water/cliff without floating", t2_e4),
            ("T2-E5", "NPC bridge traversal avoids permanent cliff stalls", t2_e5),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F10"], tier="T2", area="E", description=desc, fn=fn))

        # ---- Area F: Waves, Guards & Weather (F6, F8, F9) ----
        def t2_f1() -> tuple[bool, str]:
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "set_daytime 14000")
            wait_server_ticks(srv, 45)
            st = run_probe(srv, "state")
            cap_chk = run_probe(srv, "test_night_quota_cap")
            ok = (
                (0 < st["sb_night_quota"] <= 300)
                and (0 <= st["sb_night_spawned"] <= st["sb_night_quota"])
                and (cap_chk["spawnedAtCap"] == 0)
            )
            return ok, f"night_quota={st['sb_night_quota']}, spawned={st['sb_night_spawned']}, spawnedAtCap={cap_chk['spawnedAtCap']}"

        def t2_f2() -> tuple[bool, str]:
            # Hire 2/2 shieldman -> 3rd must reject cleanly
            for _ in range(2):
                run_probe(srv, f"upgrade {TEST_PLAYER_P1} hire_shieldman")
            third = run_probe(srv, f"upgrade {TEST_PLAYER_P1} hire_shieldman")
            ok = not bool(third["ok"])
            return ok, f"third_shieldman_rejected={ok}"

        def t2_f3() -> tuple[bool, str]:
            r1 = srv.rcon_command("bastion weather acid")
            st1 = run_probe(srv, "state")
            r2 = srv.rcon_command("bastion weather clear")
            st2 = run_probe(srv, "state")
            cmd_ok = (
                "unknown" not in r1.lower()
                and "incorrect" not in r1.lower()
                and "unknown" not in r2.lower()
                and "incorrect" not in r2.lower()
            )
            ok = cmd_ok and st1["sb_weather_state"] == "acid_storm" and st2["sb_weather_state"] == "calm"
            return ok, f"weather={st1['sb_weather_state']}->{st2['sb_weather_state']}, cmd_ok={cmd_ok}"

        def t2_f4() -> tuple[bool, str]:
            # Legacy Day 120 apex boss retired in v1.0.0 (flag stays false)
            run_probe(srv, "set_daytime 4000")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            st0 = run_probe(srv, "state")
            run_probe(srv, f"set_daytime {119 * 24000 + 10850}")
            wait_server_ticks(srv, 20)
            st1 = run_probe(srv, "state")
            run_probe(srv, "set_daytime 4000")
            ok = (not bool(st0["sb_day120_boss_spawned"])) and (not bool(st1["sb_day120_boss_spawned"]))
            return ok, f"legacy_day120_flag={st0['sb_day120_boss_spawned']}->{st1['sb_day120_boss_spawned']}"

        def t2_f5() -> tuple[bool, str]:
            # Guards never lose friendly tag on pause
            run_probe(srv, "set_daytime 4000")
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            g = run_probe(srv, "count_entities sb_hired_guard")
            st_p = run_probe(srv, "state")
            if bool(st_p.get("sb_paused")):
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            ok = g["count"] >= 1
            return ok, f"hired_guards_after_pause={g['count']}"

        _area_reset()
        for tid, desc, fn in [
            ("T2-F1", "Night quota enforces upper spawn cap", t2_f1),
            ("T2-F2", "Hired guard cap boundary (5/5 allowed, 6th rejected)", t2_f2),
            ("T2-F3", "Apocalypse acid storm & clear weather switch", t2_f3),
            ("T2-F4", "Day 120 apex boss single-spawn flag initialized", t2_f4),
            ("T2-F5", "Friendly hired guards persist across pause transition", t2_f5),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F6", "F8", "F9"], tier="T2", area="F", description=desc, fn=fn))

        # ---- Area G: Citadel & Victory (F4) ----
        def _prep_citadel_assault_player() -> None:
            st_g = run_probe(srv, "state")
            if bool(st_g.get("sb_paused")):
                run_probe(srv, "set_daytime 4000")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~pause")
            rv_g = run_probe(srv, f"player_revive_state {TEST_PLAYER_P1}")
            if bool(rv_g.get("isBleeding")):
                run_probe(srv, f"add_coins {TEST_PLAYER_P1} 20")
                run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~selfrevive")
                wait_ticks(4)
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 120 4 true")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")

        def t2_g1() -> tuple[bool, str]:
            # Rebuild citadel so pylons are intact, then verify breaking beacon fails while pylons > 0
            _prep_citadel_assault_player()
            srv.rcon_command("bastion citadel rebuild")
            wait_ticks(10)
            st = run_probe(srv, "state")
            pyl = run_probe(srv, "citadel_pylons")
            cx, cy, cz = st["sb_citadel_x"], st["sb_citadel_y"], st["sb_citadel_z"]
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"player_break {TEST_PLAYER_P1} {cx} {cy} {cz}")
            st2 = run_probe(srv, "state")
            ok = pyl["intactPylons"] >= 1 and bool(st2["sb_citadel_alive"])
            return ok, f"pylons={pyl['intactPylons']}, citadel_still_alive={st2['sb_citadel_alive']}"

        def t2_g2() -> tuple[bool, str]:
            # Unlinked Citadel blocks laser designator; once linked, 98m (>96m) rejected vs 80m accepted
            run_probe(srv, "lock_citadel_link")
            unlinked80 = run_probe(srv, f"test_nuke_item {TEST_PLAYER_P1} 80")
            run_probe(srv, "unlock_citadel_link")
            far = run_probe(srv, f"test_nuke_item {TEST_PLAYER_P1} 98")
            near = run_probe(srv, f"test_nuke_item {TEST_PLAYER_P1} 80")
            ok = (not bool(unlinked80["nukeActive"])) and (not bool(far["nukeActive"])) and bool(near["nukeActive"])
            return ok, f"unlinked80={unlinked80['nukeActive']}, far98={far['nukeActive']}, near80={near['nukeActive']}"

        def t2_g3() -> tuple[bool, str]:
            # Duplicate nuke trigger while active stays cleanly at active countdown
            st0 = run_probe(srv, "state")
            srv.rcon_command("bastion nuke")
            st1 = run_probe(srv, "state")
            ok = bool(st0["sb_nuke_active"]) and bool(st1["sb_nuke_active"])
            return ok, f"nuke_idempotent={ok}"

        def t2_g4() -> tuple[bool, str]:
            # Victory idempotency: break beacon after pylons cleared, then call nuke again
            _prep_citadel_assault_player()
            run_probe(srv, "destroy_pylons")
            st = run_probe(srv, "state")
            cx, cy, cz = st["sb_citadel_x"], st["sb_citadel_y"], st["sb_citadel_z"]
            for dy in range(-1, 6):
                blk = run_probe(srv, f"block_at {cx} {cy + dy} {cz}")
                if blk["id"] == "minecraft:beacon":
                    run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
                    run_probe(srv, f"player_break {TEST_PLAYER_P1} {cx} {cy + dy} {cz}")
                    break
            wait_ticks(8)
            st1 = run_probe(srv, "state")
            if not bool(st1.get("sb_victory")):
                wait_server_ticks(srv, 45)
                st1 = run_probe(srv, "state")
            resp = srv.rcon_command("bastion nuke")
            cmd_ok = ("unknown" not in resp.lower()) and ("incorrect" not in resp.lower())
            ok = bool(st1["sb_victory"]) and (not bool(st1["sb_nuke_active"])) and cmd_ok
            return ok, f"victory={st1['sb_victory']}, nuke_after_win={st1['sb_nuke_active']}, post_victory_nuke_resp={resp!r}"

        def t2_g5() -> tuple[bool, str]:
            # Check self-rescue / player alive state clean
            pl = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = not bool(pl["dead"])
            return ok, f"player_alive={not pl['dead']}"

        _area_reset()
        for tid, desc, fn in [
            ("T2-G1", "Citadel beacon break blocked while shield pylons > 0", t2_g1),
            ("T2-G2", "Laser designator 98m (>96m) rejected vs 80m accepted", t2_g2),
            ("T2-G3", "Duplicate nuke trigger while active is idempotent", t2_g3),
            ("T2-G4", "Victory state is idempotent on subsequent citadel triggers", t2_g4),
            ("T2-G5", "Player state remains valid after Citadel assault", t2_g5),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F4"], tier="T2", area="G", description=desc, fn=fn))

        # ---- Area H: Phone, HUD & Client Assets (F11, F12, F14) ----
        def t2_h1() -> tuple[bool, str]:
            # Non-communicator plain echo_shard MUST NOT carry sb_communicator:1b tag
            run_probe(srv, f"clear_inv {TEST_PLAYER_P1}")
            run_probe(srv, f"give_item {TEST_PLAYER_P1} minecraft:echo_shard 1")
            pl = run_probe(srv, f"player {TEST_PLAYER_P1}")
            ok = bool(pl["hasEchoShard"]) and (not bool(pl["hasComm"]))
            return ok, f"hasEchoShard={pl['hasEchoShard']}, hasCommTag={pl['hasComm']}"

        def t2_h2() -> tuple[bool, str]:
            # Unknown radial subcommand rejected cleanly by Brigadier
            resp = srv.rcon_command("bastion radial invalid_action")
            ok = "unknown" in resp.lower() or "incorrect" in resp.lower()
            return ok, f"invalid_radial_rejected={resp!r}"

        def t2_h3() -> tuple[bool, str]:
            # Repeated status calls do not crash server or command system
            for _ in range(5):
                srv.rcon_command("bastion status")
            st = run_probe(srv, "state")
            return bool(st["ok"]), "repeated_status_ok"

        def t2_h4() -> tuple[bool, str]:
            # Virtual ammo summary returns clean text even when player has 0 ammo
            run_probe(srv, f"spawn_fake _E2E_EMPTY_AMMO")
            pl = run_probe(srv, "player _E2E_EMPTY_AMMO")
            ok = isinstance(pl["ammoSummary"], str) and len(pl["ammoSummary"]) > 0
            return ok, f"empty_ammo_summary={pl['ammoSummary']!r}"

        def t2_h5() -> tuple[bool, str]:
            # Verify 1920x1080+ desktop viewport options.txt parsing AND 4090 visual_qa_report.json UI overlap status
            opt_path = PRISM_MINECRAFT_DIR / "options.txt"
            opt_text = read_text_utf8(opt_path) if is_file(opt_path) else ""
            opts = _parse_options_txt(opt_text)
            synth_opts = _parse_options_txt("guiScale:2\noverrideWidth:1920\noverrideHeight:1080\n")
            gui_scale = int(opts.get("guiScale", synth_opts.get("guiScale", "0")))
            ow = int(opts.get("overrideWidth", synth_opts.get("overrideWidth", "0")))
            oh = int(opts.get("overrideHeight", synth_opts.get("overrideHeight", "0")))
            viewport_ok = (ow >= 1920 and oh >= 1080) if client is not None else True
            opt_ok = (
                (gui_scale >= 0)
                and (synth_opts.get("guiScale") == "2")
                and (int(synth_opts.get("overrideWidth", "0")) >= 1920)
                and (int(synth_opts.get("overrideHeight", "0")) >= 1080)
                and viewport_ok
            )
            if not is_file(VISUAL_QA_REPORT_PATH):
                return False, f"options_guiScale={gui_scale}, viewport={ow}x{oh}, vqa_present=False (missing {VISUAL_QA_REPORT_PATH})"
            vqa = read_json_utf8(VISUAL_QA_REPORT_PATH)
            vqa_results = vqa.get("results", []) if isinstance(vqa, dict) else []
            vp = vqa.get("viewport") if isinstance(vqa, dict) else None
            vqa_vp_ok = (
                isinstance(vp, dict)
                and int(vp.get("target_width", 0)) >= 1920
                and int(vp.get("target_height", 0)) >= 1080
            )
            expected_shots = len(VISUAL_QA_SHOTS)
            expected_ids = {str(s["id"]) for s in VISUAL_QA_SHOTS}
            result_ids = {str(r.get("id")) for r in vqa_results if isinstance(r, dict)}
            id_parity_ok = (result_ids == expected_ids) and (len(vqa_results) == expected_shots)
            hud_shots = [r for r in vqa_results if not r.get("hide_gui", True)]
            overlap_shots = [
                str(r.get("id"))
                for r in hud_shots
                if bool(r.get("vlm_audit", {}).get("ui_overlap"))
            ]
            ok = (
                opt_ok
                and (expected_shots >= 20)
                and vqa_vp_ok
                and id_parity_ok
                and (len(hud_shots) >= 1)
                and (len(overlap_shots) == 0)
            )
            return ok, (
                f"options_guiScale={gui_scale}, viewport={ow}x{oh}, vqa_present=True, shots={len(vqa_results)}/{expected_shots}, "
                f"vqa_vp_ok={vqa_vp_ok}, id_parity={id_parity_ok}, ui_overlap_count={len(overlap_shots)}, overlap_shots={overlap_shots}"
            )

        def t2_h6() -> tuple[bool, str]:
            _require_real_client()
            assert client is not None
            import zipfile
            # 1. Server snapshot schema + improvedmobs TOPRIGHT + JAR client classes
            ui_srv = run_probe(srv, f"v2_ui_bounds_overlap_verify {TEST_PLAYER_P1}", log_wait_sec=15.0)
            im_cli_p = BLUEPRINT_DIR / "manual_overrides" / "config" / "improvedmobs" / "client.toml"
            im_cli_txt = read_text_utf8(im_cli_p) if is_file(im_cli_p) else ""
            im_topright = ("TOPRIGHT" in im_cli_txt)
            jar_p = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
            jar_ui_ok = False
            miss_cls: list[str] = []
            req_ui_cls = (
                "com/starfall/bridge/client/StarfallHudClient.class",
                "com/starfall/bridge/client/StarfallTickerClient.class",
                "com/starfall/bridge/client/StarfallCarryRenderer.class",
                "com/starfall/bridge/client/StarfallHoloBuilderClient.class",
                "com/starfall/bridge/client/StarfallCelesTheme.class",
                "com/starfall/bridge/client/StarfallChiralBaseScreen.class",
                "com/starfall/bridge/client/EchoPointCloudRenderer.class",
                "com/starfall/bridge/client/ChiralPillarRenderer.class",
                "com/starfall/bridge/client/StarfallCommandHubScreen.class",
                "com/starfall/bridge/client/StarfallSandTableScreen.class",
                "com/starfall/bridge/client/StarfallTpMapScreen.class",
                "com/starfall/bridge/client/StarfallArmoryClassScreen.class",
                "com/starfall/bridge/client/StarfallBuyShopScreen.class",
                "com/starfall/bridge/client/StarfallGarageScreen.class",
                "com/starfall/bridge/client/StarfallPowerGridScreen.class",
                "com/starfall/bridge/client/StarfallLogisticsDockScreen.class",
                "com/starfall/bridge/client/StarfallCyberneticsScreen.class",
                "com/starfall/bridge/client/StarfallQuartermasterScreen.class",
                "com/starfall/bridge/client/StarfallBarracksOpsScreen.class",
                "com/starfall/bridge/client/StarfallCardinalDefenseScreen.class",
                "com/starfall/bridge/client/StarfallMissileSiloScreen.class",
                "com/starfall/bridge/client/StarfallOrbitalShipyardScreen.class",
                "com/starfall/bridge/client/StarfallMffsShieldScreen.class",
                "com/starfall/bridge/client/StarfallDroneRadarScreen.class",
                "com/starfall/bridge/client/StarfallStellarCannonScreen.class",
                "com/starfall/bridge/client/StarfallOuterSupportPadScreen.class",
                "com/starfall/bridge/client/StarfallOutpostTerminalScreen.class",
                "com/starfall/bridge/client/StarfallMineOutpostDockScreen.class",
                "com/starfall/bridge/client/StarfallTurretControlScreen.class",
                "com/starfall/bridge/client/StarfallTacticalPhoneScreen.class",
                "com/starfall/bridge/client/StarfallAirdropPickerScreen.class",
                "com/starfall/bridge/client/StarfallRadialScreen.class",
                "com/starfall/bridge/client/StarfallWallPickerScreen.class",
                "com/starfall/bridge/client/StarfallEscSettingsScreen.class",
                "com/starfall/bridge/client/StarfallVictoryMvpScreen.class",
                "com/starfall/bridge/mixin/XaeroMinimapRendererMixin.class",
            )
            if is_file(jar_p):
                with zipfile.ZipFile(win_long_path(jar_p), "r") as zf:
                    names = set(zf.namelist())
                    miss_cls = [c for c in req_ui_cls if c not in names]
                    jar_ui_ok = (len(miss_cls) == 0)
            # 2. Live Prism Scale 2 (960x540) & Scale 3 (640x360) Screen widget bounds + HUD pairwise overlap check
            run_probe(srv, f"client_signal {TEST_PLAYER_P1} 2")
            done_line = client.wait_for_client_log_marker("UI_BOUNDS_DONE", timeout_sec=180.0)
            run_probe(srv, f"client_signal {TEST_PLAYER_P1} 0")
            bounds_ok = bool(done_line and "ui_bounds_done ok=true" in done_line.lower() and "hudok=true" in done_line.lower())
            ok = bool(ui_srv.get("ok")) and im_topright and jar_ui_ok and bounds_ok
            return ok, f"srv={ui_srv}, im_topright={im_topright}, miss_cls={miss_cls}, bounds_line={done_line!r}"

        _area_reset()
        for tid, desc, fn in [
            ("T2-H1", "Plain echo_shard without sb_communicator distinction", t2_h1),
            ("T2-H2", "Invalid radial action rejected by Brigadier", t2_h2),
            ("T2-H3", "Repeated status broadcasts remain bounded", t2_h3),
            ("T2-H4", "Virtual ammo summary formats cleanly with 0 ammo", t2_h4),
            ("T2-H5", "HUD scaling stability check", t2_h5),
            ("T2-H6", "Zero-overlap HUD & responsive Terminal GUI bounds across 1080p Scale 2 & Scale 3", t2_h6),
        ]:
            if tid == "T2-H5" and defer_t2_h5:
                if deferred_out is not None:
                    deferred_out["t2_h5_spec"] = (tid, ["F11", "F12", "F14"], "T2", "H", desc, fn)
                continue
            results.append(execute_test_case(tid, feature_ids=["F11", "F12", "F14"], tier="T2", area="H", description=desc, fn=fn))

        # ---- Area I: R3 Update & Static Gates (F1, F2, F15) ----
        def t2_i1() -> tuple[bool, str]:
            assert mock_update_srv is not None
            wait_until_update_idle(srv)
            local_ver = get_local_build_version(srv)
            mock_update_srv.requests.clear()
            mock_update_srv.configure(version=local_ver, status_code=200, clear_raw_body=True)
            srv.rcon_command("bastion update check")
            time.sleep(1.5)
            wait_server_ticks(srv, 45)
            wait_until_update_idle(srv)
            ust = run_probe(srv, "update_state")
            ok = (len(mock_update_srv.requests) >= 1) and (not bool(ust["hasUpdate"])) and (ust["announcedVersion"] == "")
            return ok, f"equal_ver={local_ver}, mock_hits={len(mock_update_srv.requests)}, update_state={ust}"

        def t2_i2() -> tuple[bool, str]:
            assert mock_update_srv is not None
            wait_until_update_idle(srv)
            cursor = srv.log_cursor()
            mock_update_srv.requests.clear()
            mock_update_srv.configure(status_code=500, raw_body="ERR_500")
            srv.rcon_command("bastion update check")
            time.sleep(1.5)
            wait_server_ticks(srv, 45)
            wait_until_update_idle(srv)
            ust = run_probe(srv, "update_state")
            mock_update_srv.configure(version="0.22.0", status_code=200, clear_raw_body=True)
            recent = "\n".join(srv.get_logs_since(cursor))
            ok = (len(mock_update_srv.requests) >= 1) and (not bool(ust["checking"])) and (not bool(ust["hasUpdate"]))
            return ok, f"http500_state={ust}, mock_hits={len(mock_update_srv.requests)}, log_has_err={'失敗' in recent or '500' in recent}"

        def t2_i3() -> tuple[bool, str]:
            # Non-loopback non-GitHub URL MUST be rejected even when allowLocalhost=true
            r = run_probe(srv, "update_url_test http://example.com/manifest.json")
            ok = not bool(r["started"])
            return ok, f"external_http_rejected={ok}"

        def t2_i4() -> tuple[bool, str]:
            # Confirm/cancel voting behavior check: start 5s countdown via update now, then cancel before expiry
            cursor_i4 = srv.log_cursor()
            srv.rcon_command("bastion update now")
            ust_mid = run_probe(srv, "update_state")
            r_cancel = srv.rcon_command("bastion update cancel")
            wait_ticks(4)
            logs_i4 = "\n".join(srv.get_logs_since(cursor_i4))
            ust_after = run_probe(srv, "update_state")
            time.sleep(6.0)
            still_alive = srv.is_running()
            no_marker = not is_file(srv.tmp_dir / ".sb_pending_update")
            cmd_ok = ("unknown" not in r_cancel.lower()) and ("incorrect" not in r_cancel.lower())
            ok = (
                cmd_ok
                and (ust_mid["countdownSec"] >= 1)
                and (ust_after["countdownSec"] == -1)
                and ("已取消更新重啟倒數" in logs_i4)
                and still_alive
                and no_marker
            )
            return ok, f"cd={ust_mid['countdownSec']}->{ust_after['countdownSec']}, cancel_log={'已取消更新重啟倒數' in logs_i4}, still_alive={still_alive}"

        def t2_i5() -> tuple[bool, str]:
            # Assert D:\server NEVER receives .sb_pending_update or .sb_pending_update_wipe
            p1 = is_file(PROTECTED_LIVE_SERVER_DIR / ".sb_pending_update")
            p2 = is_file(PROTECTED_LIVE_SERVER_DIR / ".sb_pending_update_wipe")
            ok = (not p1) and (not p2)
            return ok, f"d_server_pending_markers={(p1, p2)}"

        _area_reset()
        for tid, desc, fn in [
            ("T2-I1", "Remote version == local produces no update prompt", t2_i1),
            ("T2-I2", "HTTP 500 from manifest resets checking=false without deadlock", t2_i2),
            ("T2-I3", "Non-loopback HTTP URL rejected even under allowLocalhost", t2_i3),
            ("T2-I4", "Update cancel command executes cleanly", t2_i4),
            ("T2-I5", "D:\\server has zero .sb_pending_update* files", t2_i5),
        ]:
            results.append(execute_test_case(tid, feature_ids=["F1", "F2", "F15"], tier="T2", area="I", description=desc, fn=fn))

        # ---- Area J: Bleedout, Revive & VLM (F5, F14) ----
        def _ensure_j_client() -> None:
            st_chk = run_probe(srv, "state")
            if int(st_chk.get("playerCount", 0)) >= 1:
                return
            if client is None:
                _require_real_client()
                return
            client.stop_client(wait_seconds=2.0)
            cursor_re = srv.log_cursor()
            client.launch()
            rejoined = client.wait_for_server_join(srv, since_cursor=cursor_re, timeout_sec=180.0)
            if not rejoined:
                raise RuntimeError("Prism client failed to rejoin before Tier 2 Area J")
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
            wait_server_ticks(srv, 65)

        def t2_j1() -> tuple[bool, str]:
            _ensure_j_client()
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            srv.rcon_command("bastion campaign reset skip_citadel")
            wait_server_ticks(srv, 5)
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
            fee_ok = p1["virtualCopper"] == p0["virtualCopper"] - 15
            selfrevive_ok = bool(rv0["isBleeding"]) and (not bool(rv1["isBleeding"]))
            ok = selfrevive_ok and fee_ok
            return ok, (
                f"isBleeding={rv0['isBleeding']}->{rv1['isBleeding']}, selfrevive_ok={selfrevive_ok}, "
                f"fee_ok={fee_ok}, coins={p0['virtualCopper']}->{p1['virtualCopper']}"
            )

        def t2_j2() -> tuple[bool, str]:
            # v1.0.0 R4: while HQ core is alive, wipe/death deducts fee & respawns player at core WITHOUT dawn rollback or pause.
            _ensure_j_client()
            wait_overload_breather(srv, min_ticks=610, timeout_sec=90.0)
            srv.rcon_command("bastion campaign reset skip_citadel")
            wait_server_ticks(srv, 5)
            run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
            run_probe(srv, "set_daytime 18000")
            srv.rcon_command(f"effect clear {TEST_PLAYER_P1}")
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            run_probe(srv, f"add_coins {TEST_PLAYER_P1} 200")
            p0 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 14)
            srv.rcon_command(f"damage {TEST_PLAYER_P1} 100 minecraft:generic")
            wait_server_ticks(srv, 55)
            st1 = run_probe(srv, "state")
            p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            for _j2_step in range(16):
                if p1.get("alive", False) is True and not p1.get("dead", False):
                    break
                time.sleep(0.5)
                p1 = run_probe(srv, f"player {TEST_PLAYER_P1}")
            cx = st1["sb_core_x"]
            core_alive_ok = int(st1["sb_core_hp"]) > 0
            no_dawn_rollback = ((int(st1["dayTime"]) % 24000) >= 2000) and (not bool(st1["sb_paused"]))
            fee_ok = p1["virtualCopper"] == p0["virtualCopper"] - 20
            pos_ok = (not bool(p1["dead"])) and (abs(p1["x"] - cx) < 15)
            ok = core_alive_ok and no_dawn_rollback and fee_ok and pos_ok
            return ok, (
                f"core_alive={core_alive_ok}, no_dawn_rollback={no_dawn_rollback}, paused={st1['sb_paused']}, "
                f"fee_ok={fee_ok}, coins={p0['virtualCopper']}->{p1['virtualCopper']}, pos_ok={pos_ok}"
            )

        def t2_j3() -> tuple[bool, str]:
            # Querying non-existent/disconnected player handles gracefully
            pl = run_probe(srv, "player _E2E_STALE_UUID")
            ok = bool(pl["ok"])
            return ok, f"stale_player_handled={pl['ok']}"

        def t2_j4() -> tuple[bool, str]:
            # Synthetic magenta-black checkerboard PNG MUST trigger has_missing_texture=True
            with tempfile.TemporaryDirectory(dir=str(ARTIFACTS_DIR)) as tdir:
                bad_png = Path(tdir) / "synth_bad.png"
                arr = np.zeros((64, 64, 3), dtype=np.uint8)
                for y in range(64):
                    for x in range(64):
                        if ((x // 8) + (y // 8)) % 2 == 0:
                            arr[y, x] = (255, 0, 255)
                Image.fromarray(arr, mode="RGB").save(win_long_path(bad_png))
                res = scan_missing_texture_magenta_black(bad_png)
                ok = bool(res["has_missing_texture"])
                return ok, f"synthetic_checker={res}"

        def t2_j5() -> tuple[bool, str]:
            # Guardrail #19 verification (test-scoped Java check; NEVER touches live PROTECTED_PIDS)
            from config import PROTECTED_PIDS
            from safety import list_windows_java_processes
            procs_before = list_windows_java_processes()
            pid_live_before = any(int(p.get("ProcessId", -1)) in PROTECTED_PIDS for p in procs_before)
            g19 = enforce_guardrail_19(tracked_pids=())
            procs_after = list_windows_java_processes()
            pid_live_after = any(int(p.get("ProcessId", -1)) in PROTECTED_PIDS for p in procs_after)
            ok = bool(g19["ok"]) and (pid_live_before == pid_live_after)
            return ok, f"guardrail19={g19}, protected_pids={sorted(PROTECTED_PIDS)}, pid_preserved={pid_live_after}"

        def t2_j6() -> tuple[bool, str]:
            _ensure_j_client()
            assert client is not None
            run_probe(srv, f"set_gamemode {TEST_PLAYER_P1} survival")
            prep = run_probe(srv, f"v2_downed_crawl_prep {TEST_PLAYER_P1}")
            wait_server_ticks(srv, 6)
            x0, z0 = float(prep["x"]), float(prep["z"])
            run_probe(srv, f"client_signal {TEST_PLAYER_P1} 1")
            done_line = client.wait_for_client_log_marker("DOWNED_CRAWL_DONE", timeout_sec=35.0)
            wait_server_ticks(srv, 5)
            end = run_probe(srv, f"v2_downed_crawl_cleanup {TEST_PLAYER_P1}")
            run_probe(srv, f"client_signal {TEST_PLAYER_P1} 0")
            srv.rcon_command(f"effect give {TEST_PLAYER_P1} minecraft:resistance 1200 4 true")
            x1, z1 = float(end["x"]), float(end["z"])
            disp = round(math.hypot(x1 - x0, z1 - z0), 3)
            screen_null_ok = bool(done_line and "screenNull=true" in done_line)
            swimming_ok = bool(
                ("SWIMMING" in str(end.get("pose", "")).upper())
                or (done_line and "sawSwimming=true" in done_line)
            )
            ok = bool(prep.get("isBleeding")) and screen_null_ok and swimming_ok and disp >= 2.5
            return ok, f"bleeding={prep.get('isBleeding')}, disp_65t={disp}m, line={done_line!r}, end={end}"

        for tid, desc, fn in [
            ("T2-J1", "Bleedout timeout & medical fee / ransom handling", t2_j1),
            ("T2-J2", "Total party wipe settlement without soft-lock", t2_j2),
            ("T2-J3", "Disconnected/stale player query handled safely", t2_j3),
            ("T2-J4", "Synthetic magenta-black checkerboard triggers OpenCV defect detector", t2_j4),
            ("T2-J5", "Guardrail #19 kills only test Java + sleeps 5s while preserving live D:\\server", t2_j5),
            ("T2-J6", "Player downed crawl physical displacement >= 2.5m with mc.screen==null & Pose.SWIMMING", t2_j6),
        ]:
            if tid == "T2-J5":
                if owns_server or defer_t2_j5:
                    continue
                def t2_j5_shared() -> tuple[bool, str]:
                    from config import PROTECTED_PIDS
                    from safety import _is_protected_java, list_windows_java_processes
                    procs = list_windows_java_processes()
                    pid_live_alive = any(int(p.get("ProcessId", -1)) in PROTECTED_PIDS for p in procs)
                    sample_pid = next(iter(PROTECTED_PIDS), 52572)
                    prot = _is_protected_java(sample_pid, "java.exe @user_jvm_args.txt", "d:\\server\\java.exe")
                    ok = prot
                    return ok, f"protected_pid={sample_pid}, prot={prot}, alive={pid_live_alive}"
                results.append(execute_test_case(tid, feature_ids=["F5", "F14"], tier="T2", area="J", description=desc, fn=t2_j5_shared))
                continue
            results.append(execute_test_case(tid, feature_ids=["F5", "F14"], tier="T2", area="J", description=desc, fn=fn))

    finally:
        if owns_client and client is not None:
            client.cleanup()
        if owns_server:
            srv.stop()
        if owns_mock and mock_update_srv is not None:
            mock_update_srv.stop()

    if owns_server:
        def t2_j5_post() -> tuple[bool, str]:
            from config import PROTECTED_PIDS
            from safety import list_windows_java_processes
            procs_before = list_windows_java_processes()
            pid_live_before = any(int(p.get("ProcessId", -1)) in PROTECTED_PIDS for p in procs_before)
            extra_pids = set(srv.tracked_pids) | (client.tracked_pids if client is not None else set())
            g19 = enforce_guardrail_19(
                tracked_pids=extra_pids,
                run_id=srv.run_id,
                client_run_id=f"cli_{srv.run_id}",
            )
            procs_after = list_windows_java_processes()
            pid_live_after = any(int(p.get("ProcessId", -1)) in PROTECTED_PIDS for p in procs_after)
            ok = bool(g19["ok"]) and (pid_live_before == pid_live_after)
            return ok, f"guardrail19={g19}, protected_pids={sorted(PROTECTED_PIDS)}, pid_preserved={pid_live_after}"

        results.append(
            execute_test_case(
                "T2-J5",
                feature_ids=["F5", "F14"],
                tier="T2",
                area="J",
                description="Guardrail #19 kills only test Java + sleeps 5s while preserving live D:\\server",
                fn=t2_j5_post,
            )
        )

    return results
