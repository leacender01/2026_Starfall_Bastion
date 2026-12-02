"""Focused live verification for Starfall Bastion v0.25.0 new gameplay & speedup paths."""

from __future__ import annotations

import sys
from pathlib import Path

TESTS_ROOT = Path(__file__).resolve().parent
if str(TESTS_ROOT) not in sys.path:
    sys.path.insert(0, str(TESTS_ROOT))

from config import TEST_PLAYER_P1, TEST_RCON_PORT, TEST_SERVER_PORT, TMP_SERVER_DIR  # noqa: E402
from probe_bridge import PROBE_SRV_FILENAME, build_server_probe_js, run_probe  # noqa: E402
from safety import snapshot_d_server, verify_d_server_untouched  # noqa: E402
from server_manager import IsolatedServerManager, ensure_clean_world_snapshot  # noqa: E402
from suites import wait_server_ticks  # noqa: E402


def main() -> int:
    d_before = snapshot_d_server()
    snap_world = ensure_clean_world_snapshot(
        tmp_dir=TMP_SERVER_DIR,
        server_port=TEST_SERVER_PORT,
        rcon_port=TEST_RCON_PORT,
    )
    print(f"[v0.25.0] World snapshot ready: {snap_world}")

    srv = IsolatedServerManager(
        tmp_dir=TMP_SERVER_DIR,
        server_port=TEST_SERVER_PORT,
        rcon_port=TEST_RCON_PORT,
        view_distance=6,
    )
    srv.stage_clone(
        clean_world=True,
        use_world_snapshot=True,
        extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
    )
    try:
        srv.start()
        run_probe(srv, f"spawn_fake {TEST_PLAYER_P1}")
        run_probe(srv, f"give_starter {TEST_PLAYER_P1}")
        run_probe(srv, f"add_coins {TEST_PLAYER_P1} 2000")
        run_probe(srv, f"cmd_as {TEST_PLAYER_P1} bastion~start")
        run_probe(srv, "set_daytime 4000")

        # 1. Idea A (v0.24 base): Wall Lv1 prerequisite + Turret upgrade & mode switch
        run_probe(srv, f"upgrade {TEST_PLAYER_P1} wall_gate")
        cur = srv.log_cursor()
        srv.rcon_command("bastion turret status")
        srv.rcon_command("bastion turret upgrade")
        srv.rcon_command("bastion turret mode ap")
        wait_server_ticks(srv, 4)
        st_tur = run_probe(srv, "state")
        logs_tur = "\n".join(srv.get_logs_since(cur))
        print(f"[TURRET] lv={st_tur['sb_turret_lv']} mode={st_tur['sb_turret_mode']} logs_has_lv={('Lv1' in logs_tur)}")
        assert st_tur["sb_turret_lv"] == 1 and st_tur["sb_turret_mode"] == "ap"

        # 2. Idea A (v0.25.0): Daytime Contracts (nest_clearout -> completion, convoy_escort -> abandon)
        cur_c = srv.log_cursor()
        srv.rcon_command("bastion contract accept nest_clearout")
        wait_server_ticks(srv, 4)
        st_c1 = run_probe(srv, "state")
        c_targs = run_probe(srv, "count_entities sb_contract_target")["count"]
        print(f"[CONTRACT-1] active={st_c1['sb_contract_active']} type={st_c1['sb_contract_type']} targets={c_targs}")
        assert st_c1["sb_contract_active"] is True and st_c1["sb_contract_type"] == "nest_clearout" and c_targs >= 1
        srv.rcon_command("kill @e[tag=sb_contract_target]")
        wait_server_ticks(srv, 45)
        st_c1_done = run_probe(srv, "state")
        logs_c1 = "\n".join(srv.get_logs_since(cur_c))
        print(f"[CONTRACT-1 DONE] active={st_c1_done['sb_contract_active']} completed={st_c1_done['sb_contract_completed']}")
        assert st_c1_done["sb_contract_active"] is False and st_c1_done["sb_contract_completed"] >= 1
        assert "日間合約" in logs_c1

        srv.rcon_command("bastion contract accept convoy_escort")
        wait_server_ticks(srv, 4)
        st_c2 = run_probe(srv, "state")
        c_conv = run_probe(srv, "count_entities sb_contract_convoy")["count"]
        print(f"[CONTRACT-2] active={st_c2['sb_contract_active']} type={st_c2['sb_contract_type']} convoy={c_conv}")
        assert st_c2["sb_contract_active"] is True and st_c2["sb_contract_type"] == "convoy_escort" and c_conv >= 1
        srv.rcon_command("bastion contract abandon")
        wait_server_ticks(srv, 4)
        st_c2_ab = run_probe(srv, "state")
        assert st_c2_ab["sb_contract_active"] is False

        # 3. Idea C (v0.25.0): Blood Moon Mortar Batteries + Siege Sappers + Clear
        cur_bm = srv.log_cursor()
        srv.rcon_command("bastion bloodmoon start")
        wait_server_ticks(srv, 4)
        st_bm0 = run_probe(srv, "state")
        c_sap0 = run_probe(srv, "count_entities sb_bm_sapper")["count"]
        srv.rcon_command("bastion bloodmoon status")
        wait_server_ticks(srv, 4)
        logs_bm = "\n".join(srv.get_logs_since(cur_bm))
        print(f"[BLOODMOON START] phase={st_bm0['sb_bloodmoon_phase']} sappers={c_sap0} alive={st_bm0['sb_bm_sappers_alive']}")
        assert st_bm0["sb_bloodmoon_phase"] == 1 and c_sap0 >= 1 and "星蝕血月" in logs_bm

        srv.rcon_command("bastion bloodmoon clear")
        wait_server_ticks(srv, 4)
        st_bm1 = run_probe(srv, "state")
        c_sap1 = run_probe(srv, "count_entities sb_bm_sapper")["count"]
        print(f"[BLOODMOON CLEAR] phase={st_bm1['sb_bloodmoon_phase']} sappers={c_sap1}")
        assert st_bm1["sb_bloodmoon_phase"] == 0 and c_sap1 == 0
    finally:
        srv.stop()

    d_after = verify_d_server_untouched(d_before)
    assert d_after["ok"], f"D:\\server touched: {d_after}"
    print("[OK] verify_v025_features passed cleanly; D:\\server untouched.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
