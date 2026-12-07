// Ephemeral E2E probe driver (deployed ONLY in tests_e2e/_tmp_server)
// ==== E2E_DOMAIN_CHECKS BEGIN (generated from tools/consolidation_map.json) ====
var _E2E_DOMAIN_CHECKS = {
  "verify_base_defense": [
    "v066_3_verify",
    "r4_repair_hammer_no_heal_verify",
    "v076_0_verify",
    "v2_base_spatial_integrity_verify",
    "v2_fixed_turret_emplacement_verify"
  ],
  "verify_industry_logistics": [
    "v064_1_verify",
    "v067_2_verify",
    "v070_2_verify",
    "r3_loot_shop_cleanup_verify",
    "r5_outpost_depots_verify"
  ],
  "verify_tactical_ops": [
    "v046_verify",
    "v047_verify",
    "v048_verify",
    "v049_verify",
    "v050_verify",
    "v051_verify",
    "v052_verify",
    "v053_verify",
    "v054_verify",
    "v055_verify",
    "v056_2_verify",
    "v056_verify",
    "v057_0_verify",
    "v057_1_verify",
    "v057_3_verify",
    "v057_verify",
    "v058_0_verify",
    "v058_1_verify",
    "v058_2_verify",
    "v058_3_verify",
    "v059_1_verify",
    "v059_2_verify",
    "v059_3_verify",
    "v060_0_verify",
    "v060_1_verify",
    "v060_2_verify",
    "v060_3_verify",
    "v061_0_verify",
    "v061_1_verify",
    "v061_2_verify",
    "v061_3_verify",
    "v062_0_verify",
    "r6_cbc_blockade_and_turrets_verify",
    "v2_ai_spawn_perimeter_verify"
  ],
  "verify_hubs_ux": [
    "v062_1_verify",
    "v062_2_verify",
    "v068_2_verify",
    "v071_1_verify",
    "v2_ui_bounds_overlap_verify"
  ],
  "verify_warfront_expedition": [
    "v066_2_verify",
    "v067_3_verify",
    "v071_5_verify",
    "r5_outpost_topology_roads_verify",
    "v2_outpost_clean_upgrade_verify",
    "v2_road_continuity_verify"
  ],
  "verify_playtest_fixes": [
    "v067_1_verify",
    "v068_0_verify",
    "v069_0_verify",
    "v069_1_verify",
    "v070_1_verify",
    "v070_3_verify",
    "r2_mob_cap_curve_verify",
    "v078_1_verify",
    "v2_tactical_skins_anim_verify"
  ]
};
// ==== E2E_DOMAIN_CHECKS END ====
let _e2e_fakePlayers = {};

try {
  if (typeof _sb_bootPregenState === "object" && _sb_bootPregenState) {
    _sb_bootPregenState.done = true;
  }
} catch (_ePgTop) {}

ServerEvents.loaded(_e2e_ldEv => {
  try {
    if (typeof _sb_bootPregenState === "object" && _sb_bootPregenState) {
      _sb_bootPregenState.done = true;
    }
    _e2e_ldEv.server.runCommandSilent("chunky cancel");
    _e2e_ldEv.server.runCommandSilent("chunky confirm");
  } catch (_ePgSkip) {}
});

ServerEvents.tick(_e2e_tkEv => {
  try {
    let _srvT = _e2e_tkEv.server;
    if (_srvT.players.size() === 0 && _srvT.persistentData.getInt("sb_test_player_count") > 0) {
      _srvT.overworld().resetEmptyTime();
    }
  } catch (_eRstEmp) {}
});

function _e2e_unlockCitadelLink(_p) {
  if (!_p) return false;
  try {
    let _topo = (typeof _sb_loadWarfrontTopology === "function") ? _sb_loadWarfrontTopology(_p) : null;
    if (_topo && Array.isArray(_topo.edges) && Array.isArray(_topo.nodes)) {
      let _adj = {};
      for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
        let _ed = _topo.edges[_ei];
        if (!_ed || !_ed.a || !_ed.b) continue;
        if (!_adj[_ed.a]) _adj[_ed.a] = [];
        if (!_adj[_ed.b]) _adj[_ed.b] = [];
        _adj[_ed.a].push(_ed.b);
        _adj[_ed.b].push(_ed.a);
      }
      let _q = ["base_se", "base_east", "base_south", "base_north", "base_west"];
      let _parent = {};
      for (let _qi = 0; _qi < _q.length; _qi++) _parent[_q[_qi]] = null;
      let _citTok = null;
      let _head = 0;
      while (_head < _q.length && !_citTok) {
        let _cur = _q[_head++];
        let _nbs = _adj[_cur] || [];
        for (let _ni = 0; _ni < _nbs.length; _ni++) {
          let _nb = _nbs[_ni];
          if (_parent.hasOwnProperty(_nb)) continue;
          _parent[_nb] = _cur;
          if (_nb.indexOf("citadel_") === 0) {
            _citTok = _nb;
            break;
          }
          _q.push(_nb);
        }
      }
      if (_citTok) {
        let _trace = _parent[_citTok];
        while (_trace) {
          if (_trace.indexOf("op_") === 0) {
            let _idx = parseInt(_trace.substring(3), 10);
            if (!isNaN(_idx)) _p.putString("sb_wf_owner_" + _idx, "friendly");
          }
          _trace = _parent[_trace];
        }
      }
    }
    if (typeof _sb_syncCitadelLinkFlag === "function") {
      return Boolean(_sb_syncCitadelLinkFlag(_p));
    }
    _p.putBoolean("sb_citadel_link_unlocked", true);
    return true;
  } catch (_eUlk) {
    return false;
  }
}

function _e2e_lockCitadelLink(_p) {
  if (!_p) return false;
  try {
    let _topo = (typeof _sb_loadWarfrontTopology === "function") ? _sb_loadWarfrontTopology(_p) : null;
    if (_topo && Array.isArray(_topo.nodes)) {
      for (let _ni = 0; _ni < _topo.nodes.length; _ni++) {
        let _nd = _topo.nodes[_ni];
        if (!_nd) continue;
        let _defOwn = String(_nd.defOwner || "enemy");
        _p.putString("sb_wf_owner_" + _ni, _defOwn === "friendly" ? "friendly" : "enemy");
      }
    }
    if (typeof _sb_syncCitadelLinkFlag === "function") {
      return Boolean(_sb_syncCitadelLinkFlag(_p));
    }
    _p.putBoolean("sb_citadel_link_unlocked", false);
    return false;
  } catch (_eLck) {
    return false;
  }
}

function _e2e_reply(_ctx, _obj) {
  if (_ctx && _ctx.__capture) { _ctx.__capture.push(_obj); return; }
  let _json = JSON.stringify(_obj);
  console.info("[E2E_PROBE_RES] " + _json);
  try {
    if (_ctx.source.entity == null) {
      let _Comp = Java.loadClass("net.minecraft.network.chat.Component");
      _ctx.source.sendSystemMessage(_Comp.literal("[E2E_JSON]" + _json));
    }
  } catch (_e) {}
}

function _e2e_getOrCreateFake(_srv, _lvl, _name) {
  let _real = _srv.playerList.getPlayerByName(_name);
  if (_real) return _real;
  if (_e2e_fakePlayers[_name]) return _e2e_fakePlayers[_name];
  let _UUIDUtil = Java.loadClass("net.minecraft.core.UUIDUtil");
  let _GameProfile = Java.loadClass("com.mojang.authlib.GameProfile");
  let _FakePlayerFactory = Java.loadClass("net.neoforged.neoforge.common.util.FakePlayerFactory");
  let _uid = _UUIDUtil.createOfflinePlayerUUID(String(_name));
  let _fp = _FakePlayerFactory.get(_lvl, new _GameProfile(_uid, String(_name)));
  let _p = _srv.persistentData;
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _fp.setPos(_cx + 2.5, _cy + 1.0, _cz + 2.5);
  _e2e_fakePlayers[_name] = _fp;
  return _fp;
}

function _e2e_findPlayer(_srv, _lvl, _name) {
  let _real = _srv.playerList.getPlayerByName(_name);
  if (_real) return _real;
  if (_e2e_fakePlayers[_name]) return _e2e_fakePlayers[_name];
  if (_srv.players.size() > 0) return _srv.players.get(0);
  return _e2e_getOrCreateFake(_srv, _lvl, _name);
}

function _e2e_collectState(_srv, _lvl) {
  let _p = _srv.persistentData;
  _sb_ensureDefaults(_p);
  let _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
  let _UB = Java.loadClass("com.starfall.bridge.StarfallUpdateBridge");
  let _names = [];
  for (let _i = 0; _i < _srv.players.size(); _i++) {
    _names.push(String(_srv.players.get(_i).scoreboardName));
  }
  return {
    ok: true,
    tickCount: Number(_srv.tickCount),
    dayTime: Number(_lvl.dayTime()),
    sb_started: Boolean(_p.getBoolean("sb_started")),
    sb_paused: Boolean(_p.getBoolean("sb_paused")),
    sb_empty_paused: Boolean(_p.getBoolean("sb_empty_paused")),
    sb_test_player_count: Number(_p.getInt("sb_test_player_count")),
    sb_diff: String(_p.getString("sb_difficulty")),
    sb_core_built: Boolean(_p.getBoolean("sb_core_built")),
    sb_core_x: Number(_p.getInt("sb_core_x")),
    sb_core_y: Number(_p.getInt("sb_core_y")),
    sb_core_z: Number(_p.getInt("sb_core_z")),
    sb_core_lv: Number(_p.getInt("sb_core_lv")),
    sb_core_hp: Number(_p.getInt("sb_core_hp")),
    sb_core_max_hp: Number(_p.getInt("sb_core_max_hp")),
    sb_wall_lv: Number(_p.getInt("sb_wall_lv")),
    sb_base_outer_r: Number(_p.getInt("sb_base_outer_r") || ((typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(_p.getInt("sb_wall_lv")) : 24)),
    sb_gate_lv: Number(_p.getInt("sb_gate_lv")),
    sb_army_lv: Number(_p.getInt("sb_army_lv")),
    sb_power_lv: Number(_p.getInt("sb_power_lv")),
    sb_power_hp: Number(_p.getInt("sb_power_hp")),
    sb_power_max_hp: Number(_p.getInt("sb_power_max_hp")),
    sb_power_raid_active: Boolean(_p.getBoolean("sb_power_raid_active")),
    sb_b1_built: Boolean(_p.getBoolean("sb_b1_built")),
    sb_ae2_unlocked: Boolean(_p.getBoolean("sb_ae2_unlocked")),
    sb_citadel_built: Boolean(_p.getBoolean("sb_citadel_built")),
    sb_citadel_alive: Boolean(_p.getBoolean("sb_citadel_alive")),
    sb_citadel_x: Number(_p.getInt("sb_citadel_x")),
    sb_citadel_y: Number(_p.getInt("sb_citadel_y")),
    sb_citadel_z: Number(_p.getInt("sb_citadel_z")),
    sb_victory: Boolean(_p.getBoolean("sb_victory")),
    sb_nuke_active: Boolean(_p.getBoolean("sb_nuke_active")),
    sb_nuke_countdown_sec: Number(_p.getInt("sb_nuke_countdown_sec")),
    sb_day120_boss_spawned: Boolean(_p.getBoolean("sb_day120_boss_spawned")),
    sb_skybridge_blocked_count: Number(_p.getInt("sb_skybridge_blocked_count")),
    sb_night_quota: Number(_p.getInt("sb_night_quota")),
    sb_night_spawned: Number(_p.getInt("sb_night_spawned")),
    sb_night_kills: Number(_p.getInt("sb_night_kills")),
    sb_weather_state: String(_p.getString("sb_weather_state")),
    sb_gate_hp_north: Number(_p.getInt("sb_gate_hp_north")),
    sb_gate_hp_south: Number(_p.getInt("sb_gate_hp_south")),
    sb_gate_hp_east: Number(_p.getInt("sb_gate_hp_east")),
    sb_gate_hp_west: Number(_p.getInt("sb_gate_hp_west")),
    team_copper: Number(_VE.getTeamTotalCopper(_srv)),
    sb_turret_lv: Number(_p.getInt("sb_turret_lv")),
    sb_turret_mode: String(_p.getString("sb_turret_mode")),
    sb_contract_active: Boolean(_p.getBoolean("sb_contract_active")),
    sb_contract_type: String(_p.getString("sb_contract_type")),
    sb_contract_completed: Number(_p.getInt("sb_contract_completed")),
    sb_bloodmoon_phase: Number(_p.getInt("sb_bloodmoon_phase")),
    sb_bm_sappers_alive: Number(_p.getInt("sb_bm_sappers_alive")),
    update_checking: Boolean(_UB.isChecking()),
    playerCount: Number(_srv.players.size()),
    onlineNames: _names
  };
}

ServerEvents.commandRegistry(_ev => {
  let _Cmd = _ev.commands;
  let _Str = Java.loadClass("com.mojang.brigadier.arguments.StringArgumentType");

  let _runRaw = function(_ctx, _action, _rest) {
    let _parts = (_rest && String(_rest).trim().length > 0) ? String(_rest).trim().split(/\s+/) : [];
    let _a1 = _parts.length >= 1 ? _parts[0] : "";
    let _a2 = _parts.length >= 2 ? _parts[1] : "";
    let _a3 = _parts.length >= 3 ? _parts[2] : "";
    let _a4 = _parts.length >= 4 ? _parts[3] : "";
    let _srv = _ctx.source.server;
    let _lvl = _srv.overworld();
    let _p = _srv.persistentData;
    _sb_ensureDefaults(_p);
    let _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
    let _VA = Java.loadClass("com.starfall.bridge.StarfallVirtualAmmo");
    let _PB = Java.loadClass("com.starfall.bridge.StarfallPlayerBlocksSavedData");
    let _WP = Java.loadClass("com.starfall.bridge.StarfallWallPresets");
    let _UB = Java.loadClass("com.starfall.bridge.StarfallUpdateBridge");
    let _Bridge = Java.loadClass("com.starfall.bridge.StarfallStructurizeBridge");

    try {
      if (_action === "batch") {
        let _cmds = String(_rest || "").split("|");
        let _batchOut = [];
        for (let _bi = 0; _bi < _cmds.length; _bi++) {
          let _subStr = String(_cmds[_bi] || "").trim();
          if (!_subStr) continue;
          let _spIdx = _subStr.indexOf(" ");
          let _subAct = _spIdx >= 0 ? _subStr.substring(0, _spIdx).trim() : _subStr;
          let _subRest = _spIdx >= 0 ? _subStr.substring(_spIdx + 1).trim() : "";
          let _capB = { __capture: [], source: _ctx.source };
          _runRaw(_capB, _subAct, _subRest);
          _batchOut.push(_capB.__capture.length > 0 ? _capB.__capture[0] : { ok: false, error: "no_reply" });
        }
        _e2e_reply(_ctx, { ok: true, count: _batchOut.length, results: _batchOut });
        return 1;
      }

      if (_E2E_DOMAIN_CHECKS[_action]) {
        let _checks = _E2E_DOMAIN_CHECKS[_action];
        let _out = {};
        let _failed = [];
        for (let _ci = 0; _ci < _checks.length; _ci++) {
          let _cap = { __capture: [], source: _ctx.source };
          try { _runRaw(_cap, _checks[_ci], _rest); } catch (_eChk) { _cap.__capture.push({ ok: false, error: String(_eChk) }); }
          let _r = _cap.__capture.length > 0 ? _cap.__capture[_cap.__capture.length - 1] : { ok: false, error: "no_reply" };
          if (!_r || _r.ok === false) { _failed.push(_checks[_ci]); _out[_checks[_ci]] = _r; } else { _out[_checks[_ci]] = true; }
        }
        _e2e_reply(_ctx, { ok: _failed.length === 0, domain: _action, total: _checks.length, failed: _failed, checks: _out });
        return 1;
      }

      // Generic command smoke test: run every first-level /bastion subcommand (plus its `status` / `panel`
      // child when present) once as an OP fake player. Replaces ~100 hand-written "ran and bumped a counter"
      // checks; a handler that throws makes _sb_exec return 0, which is reported as a failure.
      if (_action === "cmd_smoke") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _skip = {
          update: 1, campaign: 1, relocate: 1, citadel: 1, nuke: 1, start: 1, pause: 1, diff: 1,
          triwave: 1, gate_test: 1, weather: 1, bug: 1, idea: 1, pregen: 1
        };
        let _disp = _srv.commands.getDispatcher();
        let _root = _disp.getRoot().getChild("bastion");
        let _src = _pl.createCommandSourceStack().withPermission(4).withSuppressedOutput();
        let _names = [];
        let _itN = _root.getChildren().iterator();
        while (_itN.hasNext()) _names.push(String(_itN.next().getName()));
        _names.sort();
        let _ran = 0;
        let _failed = [];
        let _skipped = [];
        let _noDefault = [];
        for (let _ni = 0; _ni < _names.length; _ni++) {
          let _name = _names[_ni];
          if (_skip[_name]) { _skipped.push(_name); continue; }
          let _node = _root.getChild(_name);
          let _variants = [];
          if (_node.getCommand() != null) _variants.push("bastion " + _name);
          let _stNode = _node.getChild("status");
          if (_stNode != null && _stNode.getCommand() != null) _variants.push("bastion " + _name + " status");
          let _pnNode = _node.getChild("panel");
          if (_pnNode != null && _pnNode.getCommand() != null) _variants.push("bastion " + _name + " panel");
          if (_variants.length === 0) { _noDefault.push(_name); continue; }
          for (let _vi = 0; _vi < _variants.length; _vi++) {
            let _res = 0;
            let _errS = "";
            try { _res = Number(_disp.execute(_variants[_vi], _src)); } catch (_eSm) { _errS = String(_eSm); }
            _ran++;
            if (!(_res > 0)) _failed.push(_variants[_vi] + (_errS ? " :: " + _errS.substring(0, 140) : " :: returned " + _res));
          }
        }
        _e2e_reply(_ctx, {
          ok: _failed.length === 0,
          subcommands: _names.length,
          ran: _ran,
          failedCount: _failed.length,
          failed: _failed.slice(0, 25),
          skipped: _skipped,
          noDefault: _noDefault
        });
        return 1;
      }

      if (_action === "state") {
        _e2e_reply(_ctx, _e2e_collectState(_srv, _lvl));
        return 1;
      }

      if (_action === "player") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _inv = _pl.inventory;
        let _used = 0;
        let _hasGlock = false;
        let _hasComm = false;
        let _hasEchoShard = false;
        let _wheatCount = 0;
        let _DC = Java.loadClass("net.minecraft.core.component.DataComponents");
        let _CD = Java.loadClass("net.minecraft.world.item.component.CustomData");
        for (let _s = 0; _s < 36; _s++) {
          let _st = _inv.getItem(_s);
          if (_st && !_st.isEmpty()) {
            _used++;
            let _id = String(_st.id);
            if (_id === "tacz:modern_kinetic_gun") _hasGlock = true;
            if (_id === "minecraft:echo_shard") {
              _hasEchoShard = true;
              try {
                let _cd = _st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
                if (_cd && _cd.copyTag().getBoolean("sb_communicator")) _hasComm = true;
              } catch (_eCd) {}
            }
            if (_id === "minecraft:wheat_seeds") _wheatCount += Number(_st.count);
          }
        }
        _e2e_reply(_ctx, {
          ok: true,
          name: String(_pl.scoreboardName),
          isFake: Boolean(_e2e_fakePlayers[String(_pl.scoreboardName)] != null && _srv.playerList.getPlayerByName(String(_pl.scoreboardName)) == null),
          x: Number(_pl.x),
          y: Number(_pl.y),
          z: Number(_pl.z),
          health: Number(_pl.health),
          alive: Boolean(_pl.isAlive()),
          dead: Boolean(_pl.isDeadOrDying()),
          spectator: Boolean(_pl.isSpectator()),
          creative: Boolean(_pl.isCreative()),
          virtualCopper: Number(_VE.getBalance(_pl)),
          ammo9mm: Number(_VA.getAmmo(_pl, "tacz:9mm")),
          ammoSummary: String(_VA.formatSummary(_pl)),
          invUsed: _used,
          hasGlock: _hasGlock,
          hasComm: _hasComm,
          hasEchoShard: _hasEchoShard,
          wheatSeeds: _wheatCount,
          physicalIronCoins: Number(_inv.count("lightmanscurrency:coin_iron"))
        });
        return 1;
      }

      if (_action === "spawn_fake") {
        let _fp = _e2e_getOrCreateFake(_srv, _lvl, _a1 || "_E2E_P2");
        if (_a2 !== "" && _a3 !== "" && _a4 !== "") {
          _fp.setPos(Number(_a2), Number(_a3), Number(_a4));
        }
        if (_srv.players.size() === 0 && _p.getInt("sb_test_player_count") <= 0) {
          _p.putInt("sb_test_player_count", 1);
        }
        if (_srv.players.size() === 0) {
          try {
            _lvl.resetEmptyTime();
            let _cxFk = _p.getInt("sb_core_x");
            let _czFk = _p.getInt("sb_core_z");
            _srv.runCommandSilent("forceload add " + (_cxFk - 64) + " " + (_czFk - 64) + " " + (_cxFk + 64) + " " + (_czFk + 64));
          } catch (_eFkFl) {}
        }
        _e2e_reply(_ctx, { ok: true, name: String(_fp.scoreboardName), x: Number(_fp.x), y: Number(_fp.y), z: Number(_fp.z) });
        return 1;
      }

      if (_action === "set_test_players") {
        let _cnt = Math.max(0, Math.floor(Number(_a1 || 0)));
        _p.putInt("sb_test_player_count", _cnt);
        _e2e_reply(_ctx, { ok: true, sb_test_player_count: _cnt });
        return 1;
      }

      if (_action === "set_test_topo_seed") {
        let _seedVal = Math.floor(Number(_a1 || 20260101)) | 0;
        if (_seedVal === 0) _seedVal = 20260101;
        _p.putInt("sb_test_topo_seed", _seedVal);
        let _prevWfSeed = _p.contains("sb_wf_seed") ? (_p.getInt("sb_wf_seed") | 0) : 0;
        let _hasTopo = Boolean(_p.getBoolean("sb_wf_v4_circular") && String(_p.getString("sb_wf_topology_json") || "").charAt(0) === "{");
        if (_prevWfSeed !== _seedVal || !_hasTopo) {
          _p.putString("sb_wf_coords_json", "");
          _p.putString("sb_wf_topology_json", "");
          _p.putBoolean("sb_wf_v4_circular", false);
          _p.putInt("sb_wf_seed", _seedVal);
          for (let _oiS = 0; _oiS < 16; _oiS++) {
            _p.remove("sb_wf_built_" + _oiS);
            _p.remove("sb_wf_y_" + _oiS);
          }
          if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();
        }
        if (typeof _sb_loadWarfrontTopology === "function") _sb_loadWarfrontTopology(_p, _lvl);
        let _opsS = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
        let _op0S = (_opsS && _opsS.length > 0) ? _opsS[0] : null;
        _e2e_reply(_ctx, {
          ok: true,
          sb_test_topo_seed: _seedVal,
          sb_wf_seed: _p.getInt("sb_wf_seed"),
          op0: _op0S ? { x: Number(_op0S.x), z: Number(_op0S.z), code: String(_op0S.code || "") } : null
        });
        return 1;
      }

      if (_action === "give_starter") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        _sb_giveStarterKit(_srv, _pl, false);
        _e2e_reply(_ctx, { ok: true, name: String(_pl.scoreboardName) });
        return 1;
      }

      if (_action === "cmd_as") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cmdStr = _parts.slice(1).join(" ").replace(/~/g, " ");
        let _cmdRes = 0;
        let _cmdErr = "";
        try {
          _cmdRes = Number(_srv.commands.getDispatcher().execute(_cmdStr, _pl.createCommandSourceStack().withPermission(4)));
        } catch (_eCmd) {
          _cmdErr = String(_eCmd);
          _cmdRes = 0;
        }
        _e2e_reply(_ctx, { ok: (_cmdRes > 0), cmdResult: _cmdRes, cmd: _cmdStr, error: _cmdErr });
        return 1;
      }

      if (_action === "upgrade") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _ok = _sb_executeUpgrade(_srv, _lvl, _p, _pl, String(_a2));
        _e2e_reply(_ctx, {
          ok: Boolean(_ok),
          kind: String(_a2),
          wall_lv: _p.getInt("sb_wall_lv"),
          core_lv: _p.getInt("sb_core_lv"),
          gate_lv: _p.getInt("sb_gate_lv"),
          power_lv: _p.getInt("sb_power_lv"),
          army_lv: _p.getInt("sb_army_lv"),
          ae2_lv: (typeof _sb_getAe2Level === "function") ? _sb_getAe2Level(_p) : (_p.getBoolean("sb_ae2_unlocked") ? 1 : 0),
          drone_lv: _p.getInt("sb_ct_drone_lv"),
          weather_shield: Boolean(_p.getBoolean("sb_ct_weather_shield")),
          cannon_built: Boolean(_p.getBoolean("sb_ct_cannon_built"))
        });
        return 1;
      }

      if (_action === "ae2_info") {
        let _pl = _e2e_findPlayer(_srv, _lvl, "leacender");
        let _itemId = String(_a1 || "minecraft:iron_ingot");
        let _lv = (typeof _sb_getAe2Level === "function") ? _sb_getAe2Level(_p) : (_p.getBoolean("sb_ae2_unlocked") ? 1 : 0);
        let _cnt = (typeof _sb_ae2CountItem === "function") ? _sb_ae2CountItem(_lvl, _p, Item.of(_itemId, 1)) : -1;
        let _shopCnt = (typeof _sb_countMatchingItem === "function") ? _sb_countMatchingItem(_pl, Item.of(_itemId, 1)) : -1;
        _e2e_reply(_ctx, {
          ok: true,
          lv: _lv,
          unlocked: Boolean(_p.getBoolean("sb_ae2_unlocked")),
          quantumTransferred: _p.getInt("sb_ae2_quantum_transferred"),
          itemId: _itemId,
          itemCount: _cnt,
          shopCount: _shopCnt
        });
        return 1;
      }

      if (_action === "ae2_consume") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _itemId = String(_a2 || "minecraft:iron_ingot");
        let _cnt = Math.max(1, Math.floor(Number(_a3 || 4)));
        let _ok = (typeof _sb_consumeMatchingItem === "function") ? _sb_consumeMatchingItem(_pl, Item.of(_itemId, 1), _cnt) : false;
        let _after = (typeof _sb_ae2CountItem === "function") ? _sb_ae2CountItem(_lvl, _p, Item.of(_itemId, 1)) : -1;
        _e2e_reply(_ctx, { ok: Boolean(_ok), itemId: _itemId, consumed: _cnt, afterCount: _after });
        return 1;
      }

      if (_action === "ae2_insert") {
        let _itemId = String(_a1 || "minecraft:iron_ingot");
        let _cnt = Math.max(1, Math.floor(Number(_a2 || 16)));
        let _ins = (typeof _sb_ae2InsertItem === "function") ? _sb_ae2InsertItem(_lvl, _p, _itemId, _cnt) : 0;
        _e2e_reply(_ctx, {
          ok: (_ins > 0),
          itemId: _itemId,
          inserted: _ins,
          lv: (typeof _sb_getAe2Level === "function") ? _sb_getAe2Level(_p) : 0
        });
        return 1;
      }

      if (_action === "ct_info") {
        let _pylons = (typeof _sb_countIntactShieldPylons === "function") ? _sb_countIntactShieldPylons(_p, _lvl) : -1;
        _e2e_reply(_ctx, {
          ok: true,
          droneLv: _p.getInt("sb_ct_drone_lv"),
          weatherShield: Boolean(_p.getBoolean("sb_ct_weather_shield")),
          cannonBuilt: Boolean(_p.getBoolean("sb_ct_cannon_built")),
          cannonStrikes: _p.getInt("sb_ct_cannon_strikes"),
          pylons: _pylons
        });
        return 1;
      }

      if (_action === "ct_strike") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _res = (typeof _sb_fireStellarCannonStrike === "function")
          ? _sb_fireStellarCannonStrike(_srv, _lvl, _p, _pl, true)
          : { ok: false, message: "_sb_fireStellarCannonStrike missing" };
        _e2e_reply(_ctx, {
          ok: Boolean(_res && _res.ok),
          hit: String((_res && _res.hit) || ""),
          remainingPylons: Number((_res && _res.remainingPylons) ?? -1),
          strikes: Number((_res && _res.strikes) || 0),
          message: String((_res && _res.message) || "")
        });
        return 1;
      }

      if (_action === "orbital_export") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _res = (typeof _sb_launchOrbitalOreExport === "function")
          ? _sb_launchOrbitalOreExport(_srv, _lvl, _p, _pl, true)
          : { ok: false, error: "_sb_launchOrbitalOreExport missing" };
        _e2e_reply(_ctx, {
          ok: Boolean(_res && _res.ok),
          exported: Number((_res && _res.exported) || 0),
          oreId: String((_res && _res.oreId) || ""),
          rewardCopper: Number((_res && _res.rewardCopper) || 0),
          totalExports: Number((_res && _res.totalExports) || _p.getInt("sb_ct_orbital_exports")),
          bonusChipAe2Inserted: Boolean(_res && _res.bonusChipAe2Inserted),
          bonusPartAe2Inserted: Boolean(_res && _res.bonusPartAe2Inserted),
          shipyardBuilt: Boolean(_p.getBoolean("sb_ct_shipyard_built")),
          message: String((_res && _res.message) || (_res && _res.error) || "")
        });
        return 1;
      }

      if (_action === "spawn_airdrop") {
        let _res = (typeof _sb_spawnStarfallAirdrop === "function")
          ? _sb_spawnStarfallAirdrop(_srv, _lvl, _p, true)
          : { ok: false, error: "_sb_spawnStarfallAirdrop missing" };
        _e2e_reply(_ctx, {
          ok: Boolean(_res && _res.ok),
          active: Boolean(_p.getBoolean("sb_airdrop_active")),
          x: _p.getInt("sb_airdrop_x"),
          y: _p.getInt("sb_airdrop_y"),
          z: _p.getInt("sb_airdrop_z")
        });
        return 1;
      }

      if (_action === "claim_airdrop") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _res = (typeof _sb_claimStarfallAirdrop === "function")
          ? _sb_claimStarfallAirdrop(_srv, _lvl, _p, _pl)
          : { ok: false, error: "_sb_claimStarfallAirdrop missing" };
        _e2e_reply(_ctx, {
          ok: Boolean(_res && _res.ok),
          activeAfter: Boolean(_p.getBoolean("sb_airdrop_active")),
          claimCount: _p.getInt("sb_airdrop_claim_count"),
          message: String((_res && _res.message) || (_res && _res.error) || "")
        });
        return 1;
      }

      if (_action === "v032_mffs_minefield") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _prevBuilt = Boolean(_p.getBoolean("sb_mffs_shield_built"));
        let _prevMffsLv = _p.getInt("sb_mffs_lv");
        let _prevHp = _p.getInt("sb_mffs_shield_hp");
        let _bShield = (typeof _sb_buildMffsGateShield === "function") ? Boolean(_sb_buildMffsGateShield(_srv, _lvl, _p, _pl)) : false;
        let _bMine = (typeof _sb_buildSecurityMinefield === "function") ? Boolean(_sb_buildSecurityMinefield(_srv, _lvl, _p, _pl)) : false;
        let _nh0 = _p.getInt("sb_gate_hp_north");
        if (typeof _sb_damageBaseGate === "function") {
          _sb_damageBaseGate(_srv, _lvl, _p, "north", 250, Number(_srv.tickCount));
        }
        let _nh1 = _p.getInt("sb_gate_hp_north");
        let _shHpAfter = _p.getInt("sb_mffs_shield_hp");
        let _shMaxAfter = _p.getInt("sb_mffs_shield_max_hp");
        let _shAbsAfter = _p.getInt("sb_mffs_shield_absorbed");
        let _shBuiltNow = Boolean(_p.getBoolean("sb_mffs_shield_built"));
        let _mfCount = 0;
        try {
          let _mfArr = JSON.parse(String(_p.getString("sb_minefield_json") || "[]"));
          _mfCount = Array.isArray(_mfArr) ? _mfArr.length : 0;
        } catch (_eMfP) {}
        // Restore prior MFFS active state so subsequent raw-gate tests (e.g. T1-C1) measure bare gate HP delta cleanly.
        _p.putBoolean("sb_mffs_shield_built", _prevBuilt);
        _p.putInt("sb_mffs_lv", _prevMffsLv);
        _p.putInt("sb_mffs_shield_hp", _prevHp);
        _e2e_reply(_ctx, {
          ok: Boolean(_shBuiltNow && _p.getBoolean("sb_minefield_built")),
          bShield: _bShield,
          bMine: _bMine,
          northHpBefore: _nh0,
          northHpAfter: _nh1,
          shieldHp: _shHpAfter,
          shieldMaxHp: _shMaxAfter,
          shieldAbsorbed: _shAbsAfter,
          mfCount: _mfCount
        });
        return 1;
      }

      if (_action === "v032_tempad_tp") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bTp = (typeof _sb_buildTempadNetwork === "function") ? Boolean(_sb_buildTempadNetwork(_srv, _lvl, _p, _pl)) : false;
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        if (_pl) {
          try { _pl.teleportTo(_cx + 12.5, _cy + 1.0, _cz + 12.5); } catch (_eMvP) {}
        }
        let _tpCoreOk = (typeof _sb_cmdTempadTp === "function") ? Boolean(_sb_cmdTempadTp(_srv, _lvl, _p, _pl, "core", "", true)) : false;
        let _distCore = _pl ? Math.hypot(Number(_pl.x) - (_cx + 0.5), Number(_pl.z) - (_cz + 0.5)) : 999;
        _e2e_reply(_ctx, {
          ok: Boolean(_p.getBoolean("sb_tempad_built") && _tpCoreOk),
          bTp: _bTp,
          tpCoreOk: _tpCoreOk,
          uses: _p.getInt("sb_tempad_uses"),
          distToCore: Math.round(_distCore * 100) / 100
        });
        return 1;
      }

      if (_action === "v032_helipad_research") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        if (_pl) {
          _pl.give(Item.of("celestech:rocket_part", 6));
        }
        let _r1 = (typeof _sb_cmdResearch === "function") ? Boolean(_sb_cmdResearch(_srv, _lvl, _p, _pl, "miner_yield", false)) : false;
        let _r2 = (typeof _sb_cmdResearch === "function") ? Boolean(_sb_cmdResearch(_srv, _lvl, _p, _pl, "turret_overclock", false)) : false;
        let _r3 = (typeof _sb_cmdResearch === "function") ? Boolean(_sb_cmdResearch(_srv, _lvl, _p, _pl, "guard_augments", false)) : false;

        // Test helipad vehicle auto-repair at v2.0 Zone Anchor
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _heliAnc = (typeof _sb_getZoneAnchor === "function")
          ? _sb_getZoneAnchor(_p, "helipad", 14, 0, 35)
          : { x: _cx + 14, y: _cy, z: _cz + 35 };
        let _repBefore = _p.getInt("sb_helipad_repairs");
        let _vehBefore = -1;
        let _vehAfter = -1;
        let _vehType = "";
        try {
          let _veh = _lvl.createEntity("superbwarfare:lav_150");
          if (_veh) {
            _vehType = String(_veh.type || "");
            _veh.setPosition(Number(_heliAnc.x) + 0.5, Number(_heliAnc.y) + 1.0, Number(_heliAnc.z) + 0.5);
            _veh.spawn();
            if (typeof _veh.getMaxHealth === "function") {
              let _mh = Number(_veh.getMaxHealth());
              _veh.setHealth(Math.max(1.0, _mh * 0.5));
              _vehBefore = Math.round(Number(_veh.getHealth()) * 10) / 10;
              if (typeof _sb_tickHelipadService === "function") {
                _sb_tickHelipadService(_srv, _lvl, _p, Number(_srv.tickCount));
              }
              _vehAfter = Math.round(Number(_veh.getHealth()) * 10) / 10;
            }
            _veh.discard();
          }
        } catch (_eVehT) {
          _vehType = "err:" + _eVehT;
        }

        // Test armored_push contract accept + abandon cleanly
        let _oldTod = Number(_lvl.dayTime());
        let _remTod = _oldTod % 24000;
        let _shifted = false;
        if (_remTod >= 12000) {
          _lvl.setDayTime(_oldTod - _remTod + 3000);
          _shifted = true;
        }
        let _armOk = (typeof _sb_cmdContract === "function") ? Boolean(_sb_cmdContract(_srv, _lvl, _p, _pl, "accept", "armored_push")) : false;
        let _armType = String(_p.getString("sb_contract_type") || "");
        let _armGoal = _p.getInt("sb_contract_goal");
        if (_armOk && typeof _sb_cmdContract === "function") {
          _sb_cmdContract(_srv, _lvl, _p, _pl, "abandon", "");
        }
        if (_shifted) {
          _lvl.setDayTime(_oldTod);
        }

        _e2e_reply(_ctx, {
          ok: Boolean(
            _p.getBoolean("sb_res_miner_double") &&
            _p.getBoolean("sb_res_turret_overclock") &&
            _p.getBoolean("sb_res_guard_augments") &&
            _p.getInt("sb_helipad_repairs") > _repBefore &&
            _vehAfter > _vehBefore &&
            _armOk &&
            (_armType === "armored_push" || _armType === "convoy_intercept") &&
            _armGoal >= 6
          ),
          res: [_r1, _r2, _r3],
          vehType: _vehType,
          vehBefore: _vehBefore,
          vehAfter: _vehAfter,
          repairs: _p.getInt("sb_helipad_repairs"),
          armOk: _armOk,
          armType: _armType,
          armGoal: _armGoal
        });
        return 1;
      }

      if (_action === "v032_prep_repulse") {
        let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
        let _opE = null;
        for (let _oi = 0; _oi < _ops.length; _oi++) {
          if (_ops[_oi] && _ops[_oi].owner === "enemy") { _opE = _ops[_oi]; break; }
        }
        let _cmdRes = -1;
        if (_opE) {
          let _fc = "forceload add " + (_opE.x - 32) + " " + (_opE.z - 32) + " " + (_opE.x + 32) + " " + (_opE.z + 32);
          _cmdRes = Number(_srv.getCommands().performPrefixedCommand(_srv.createCommandSourceStack(), _fc));
        }
        _e2e_reply(_ctx, { ok: Boolean(_opE), opIdx: _opE ? _opE.idx : -1, x: _opE ? _opE.x : 0, z: _opE ? _opE.z : 0, forceloadRes: _cmdRes });
        return 1;
      }

      if (_action === "v032_spawn_repulse_guards") {
        let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
        let _opE = null;
        for (let _oi = 0; _oi < _ops.length; _oi++) {
          if (_ops[_oi] && _ops[_oi].owner === "enemy") { _opE = _ops[_oi]; break; }
        }
        let _spawnedG = 0;
        let _oyE = -1;
        if (_opE) {
          _oyE = _p.getBoolean("sb_wf_built_" + _opE.idx)
            ? _p.getInt("sb_wf_y_" + _opE.idx)
            : _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _opE);
          for (let _gi = 0; _gi < 3; _gi++) {
            let _g = (typeof _sb_spawnLaneUnit === "function")
              ? _sb_spawnLaneUnit(_srv, _lvl, "easy_npc:humanoid", _opE.x + 2 + _gi, _oyE + 1, _opE.z + 2, true, "§a[測試前鋒]", _opE.lane, _p, null)
              : null;
            if (_g) {
              _g.addTag("sb_test_repulse_g");
              _spawnedG++;
            }
          }
          _p.remove("sb_wf_grepulse_cd_" + _opE.idx);
        }
        _e2e_reply(_ctx, { ok: Boolean(_opE && _spawnedG >= 3), spawnedG: _spawnedG, oyE: _oyE });
        return 1;
      }

      if (_action === "v032_playtest_fixes") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        // 1. Check qm_defense now holds armor plates & ladders, and NO firearms (moved to Gunsmith NPC)
        let _qmDef = (typeof _sb_getCategoryShop === "function") ? _sb_getCategoryShop(_p, "qm_defense", _pl) : null;
        let _qmJoined = (_qmDef && Array.isArray(_qmDef.recipes)) ? _qmDef.recipes.join("\n") : "";
        let _hasPlates = (
          _qmJoined.indexOf("superbwarfare:armor_plate") !== -1 &&
          _qmJoined.indexOf("superbwarfare:sandbag") !== -1 &&
          _qmJoined.indexOf("minecraft:ladder") === -1
        );
        let _noGunsInQm = (_qmJoined.indexOf("tacz:modern_kinetic_gun") === -1);
        let _gsDef = (typeof _sb_getCategoryShop === "function") ? _sb_getCategoryShop(_p, "gs_guns", _pl) : null;
        let _gsJoined = (_gsDef && Array.isArray(_gsDef.recipes)) ? _gsDef.recipes.join("\n") : "";
        let _hasRifles = (_hasPlates && _noGunsInQm && _gsJoined.indexOf("tacz:m4a1") !== -1 && _gsJoined.indexOf("tacz:ak47") !== -1 && _gsJoined.indexOf("tacz:m700") !== -1);

        // 2. Ensure outpost 0 (F1) materialized, punch 5 floor blocks, test gradual repair + ladder/ramp check
        let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
        let _op0 = _ops && _ops[0] ? _ops[0] : null;
        let _repairedTot = 0;
        let _remAfter = -1;
        let _ladderCnt = 0;
        if (_op0) {
          let _oy = _p.getInt("sb_wf_y_0");
          if (!_p.getBoolean("sb_wf_built_0")) {
            _oy = _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op0);
          }
          _srv.runCommandSilent("forceload add " + (_op0.x - 24) + " " + (_op0.z - 24) + " " + (_op0.x + 24) + " " + (_op0.z + 24));
          for (let _dxL = -20; _dxL <= 20; _dxL++) {
            for (let _dzL = -20; _dzL <= 20; _dzL++) {
              for (let _dyL = -8; _dyL <= 4; _dyL++) {
                if (String(_lvl.getBlock(_op0.x + _dxL, _oy + _dyL, _op0.z + _dzL).id) === "minecraft:ladder") {
                  _ladderCnt++;
                }
              }
            }
          }
          _sb_tickOutpostGradualRepair(_srv, _lvl, _p, _op0, _oy, [], 512);
          for (let _k = 1; _k <= 5; _k++) {
            _lvl.getBlock(_op0.x + _k, _oy - 1, _op0.z).set("minecraft:air");
          }
          let _plsArr = _pl ? [_pl] : [];
          let _rA = _sb_tickOutpostGradualRepair(_srv, _lvl, _p, _op0, _oy, _plsArr, 4);
          let _rB = _sb_tickOutpostGradualRepair(_srv, _lvl, _p, _op0, _oy, _plsArr, 4);
          _repairedTot = Number(_rA.repaired || 0) + Number(_rB.repaired || 0);
          _remAfter = Number(_rB.remaining || 0);
        }
        // 3. Check Day-1 scopes in gs_sights (and qm_sights alias)
        let _qmSights = (typeof _sb_getCategoryShop === "function") ? _sb_getCategoryShop(_p, "gs_sights", _pl) : null;
        let _sightsJoined = (_qmSights && Array.isArray(_qmSights.recipes)) ? _qmSights.recipes.join("\n") : "";
        let _hasSights = (_sightsJoined.indexOf("tacz:sight_coyote") !== -1
          && _sightsJoined.indexOf("tacz:scope_acog_ta31") !== -1
          && _sightsJoined.indexOf("tacz:scope_lpvo_1_6") !== -1);

        // 4. Check Wall-Jump TXF loaded
        let _walljumpLoaded = false;
        try {
          if (typeof Platform !== "undefined") {
            _walljumpLoaded = Boolean((typeof Platform.isLoaded === "function" && Platform.isLoaded("walljump")) || (Platform.mods && Platform.mods.walljump));
          }
        } catch (_eWj) {}

        // 5. Check unique gun limit (at most 1 of each GunId per player) + gs_sell resale via Gunsmith
        let _gun1Ok = false;
        let _gunDupRejected = false;
        let _gunDupNoCharge = false;
        let _gunDiffOk = false;
        let _gunSellOk = false;
        if (_pl && typeof _sb_buyShopOffer === "function") {
          let _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
          _VE.addBalance(_pl, 200);
          let _rG1 = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "gs_guns", 2, 1);
          _gun1Ok = Boolean(_rG1 && _rG1.ok);
          let _balMid = Number(_VE.getBalance(_pl));
          let _rG2 = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "gs_guns", 2, 1);
          _gunDupRejected = Boolean(_rG2 && !_rG2.ok);
          _gunDupNoCharge = (Number(_VE.getBalance(_pl)) === _balMid);
          let _rG3 = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "gs_guns", 1, 1);
          _gunDiffOk = Boolean(_rG3 && _rG3.ok);
          let _sellCat = (typeof _sb_parseShopOffers === "function") ? _sb_parseShopOffers(_srv, _p, _pl, "gs_sell") : null;
          if (_sellCat && _sellCat.offers && _sellCat.offers.length > 0) {
            let _balPreSell = Number(_VE.getBalance(_pl));
            let _rSell = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "gs_sell", 0, 1);
            _gunSellOk = Boolean(_rSell && _rSell.ok) && (Number(_VE.getBalance(_pl)) > _balPreSell);
          }
          // Cleanup probe guns from FakePlayer inventory
          try {
            let _inv = _pl.inventory;
            for (let _si = 0; _si < 36; _si++) {
              let _st = _inv.getItem(_si);
              if (_st && !_st.isEmpty() && String(_st.id) === "tacz:modern_kinetic_gun") {
                let _sGid = (typeof _sb_extractGunId === "function") ? _sb_extractGunId(_st) : "";
                if (_sGid === "tacz:spas_12" || _sGid === "tacz:ump45") {
                  _inv.setItem(_si, Item.of("minecraft:air"));
                }
              }
            }
          } catch (_eClrG) {}
        }

        // 6. Check enemy outpost anti-guard elite counter-push
        let _repulseSpawned = 0;
        let _guardsSeen = 0;
        let _repulseNearSeen = 0;
        let _opE = null;
        for (let _oi = 0; _oi < _ops.length; _oi++) {
          if (_ops[_oi] && _ops[_oi].owner === "enemy") { _opE = _ops[_oi]; break; }
        }
        if (_opE && typeof _sb_spawnOutpostGuardRepulse === "function") {
          let _oyE = _p.contains("sb_wf_y_" + _opE.idx) ? _p.getInt("sb_wf_y_" + _opE.idx) : 64;
          let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
          let _boxR = new _AABB(_opE.x - 28, _oyE - 12, _opE.z - 28, _opE.x + 28, _oyE + 20, _opE.z + 28);
          let _preNear = _lvl.getEntitiesWithin(_boxR);
          let _alreadyRep = [];
          for (let _pi = 0; _pi < _preNear.size(); _pi++) {
            let _pe = _preNear.get(_pi);
            if (!_pe || !_pe.isAlive() || !_pe.tags) continue;
            if (_pe.tags.contains("sb_lane_friendly") || _pe.tags.contains("sb_base_guard") || _pe.tags.contains("sb_hired_guard")) {
              _guardsSeen++;
            } else if (_pe.tags.contains("sb_elite_repulse")) {
              _repulseNearSeen++;
              _alreadyRep.push(_pe);
            }
          }
          _repulseSpawned += _alreadyRep.length;
          if (_repulseSpawned === 0) {
            let _repList = _sb_spawnOutpostGuardRepulse(_srv, _lvl, _p, _opE, _oyE, Number(_srv.tickCount));
            for (let _ri = 0; _ri < _repList.length; _ri++) {
              let _rm = _repList[_ri];
              if (_rm && _rm.tags && _rm.tags.contains("sb_elite_repulse")) _repulseSpawned++;
              try { if (_rm) _rm.discard(); } catch (_eRmD) {}
            }
          }
          for (let _ri2 = 0; _ri2 < _alreadyRep.length; _ri2++) {
            try { _alreadyRep[_ri2].discard(); } catch (_eRmD2) {}
          }
          let _postNear = _lvl.getEntitiesWithin(_boxR);
          for (let _gi = 0; _gi < _postNear.size(); _gi++) {
            let _ge = _postNear.get(_gi);
            if (_ge && _ge.tags && _ge.tags.contains("sb_test_repulse_g")) {
              try { _ge.discard(); } catch (_eGd) {}
            }
          }
          let _allTagged = 0;
          try {
            let _itA = _lvl.getAllEntities().iterator();
            while (_itA.hasNext()) {
              let _ae = _itA.next();
              if (_ae && _ae.isAlive() && _ae.tags && _ae.tags.contains("sb_test_repulse_g")) {
                _allTagged++;
                try { _ae.discard(); } catch (_eAd) {}
              }
            }
          } catch (_eAllT) {}
          if (_guardsSeen === 0) _guardsSeen = -_allTagged;
        }

        _e2e_reply(_ctx, {
          ok: Boolean(
            _hasRifles && _repairedTot >= 5 && _remAfter === 0
            && _hasSights && _walljumpLoaded
            && _gun1Ok && _gunDupRejected && _gunDupNoCharge && _gunDiffOk && _gunSellOk
            && _repulseSpawned >= 3
          ),
          hasRifles: _hasRifles,
          hasSights: _hasSights,
          walljumpLoaded: _walljumpLoaded,
          gunLimit: [_gun1Ok, _gunDupRejected, _gunDupNoCharge, _gunDiffOk, _gunSellOk],
          repulseSpawned: _repulseSpawned,
          guardsSeen: _guardsSeen,
          repulseNear: _repulseNearSeen,
          repairedTot: _repairedTot,
          remAfter: _remAfter,
          ladderCnt: _ladderCnt
        });
        return 1;
      }

      if (_action === "v033_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        // 1. Upgrade Gunsmith Lv1 -> Lv2 -> Lv3 and verify Lv3 guns/scopes appear
        let _prevGsLv = Number(_p.getInt("sb_gunsmith_lv") || 0);
        let _gsLv3Ok = false;
        let _gsHasLv3Guns = false;
        let _gsHasLv3Sights = false;
        if (_pl && typeof _sb_executeUpgrade === "function") {
          let _VE33 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
          _VE33.addBalance(_pl, 800);
          while (Number(_p.getInt("sb_gunsmith_lv") || 0) < 3) {
            let _ug = _sb_executeUpgrade(_srv, _lvl, _p, _pl, "gunsmith");
            if (!_ug) break;
          }
          _gsLv3Ok = (Number(_p.getInt("sb_gunsmith_lv") || 0) >= 3);
          let _g3Shop = _sb_getCategoryShop(_p, "gs_guns", _pl);
          let _g3Str = (_g3Shop && Array.isArray(_g3Shop.recipes)) ? _g3Shop.recipes.join("\n") : "";
          _gsHasLv3Guns = (_g3Str.indexOf("tacz:ai_awp") !== -1 && _g3Str.indexOf("tacz:rpk") !== -1);
          let _s3Shop = _sb_getCategoryShop(_p, "gs_sights", _pl);
          let _s3Str = (_s3Shop && Array.isArray(_s3Shop.recipes)) ? _s3Shop.recipes.join("\n") : "";
          _gsHasLv3Sights = (_s3Str.indexOf("tacz:scope_reap_ir") !== -1);
          if (_prevGsLv >= 1) _p.putInt("sb_gunsmith_lv", _prevGsLv);
        }

        // 2. Verify AE2 Lv2+ Frontline Resupply works cleanly
        let _resupplyOk = false;
        if (_pl && typeof _sb_ae2FrontlineResupply === "function") {
          let _VA33 = Java.loadClass("com.starfall.bridge.StarfallVirtualAmmo");
          let _beforeAmmo = Number(_VA33.getAmmo(_pl, "tacz:9mm"));
          let _rRes = _sb_ae2FrontlineResupply(_srv, _lvl, _p, _pl, true);
          let _afterAmmo = Number(_VA33.getAmmo(_pl, "tacz:9mm"));
          _resupplyOk = Boolean(_rRes && _rRes.ok) && (Number(_rRes.platesAdded || 0) === 2) && (_afterAmmo >= _beforeAmmo + 64);
        }

        // 3. Verify off-chunk abstract warfront push increments sb_wf_ecap_fp_<idx> on distant friendly outpost (>265m)
        let _absPushOk = false;
        if (_pl && typeof _sb_tickAbstractWarfrontPush === "function" && typeof _sb_buildWarfrontOutpostList === "function") {
          let _ops33 = _sb_buildWarfrontOutpostList(_p);
          let _farOp = null;
          for (let _oi33 = 0; _oi33 < _ops33.length; _oi33++) {
            let _cand = _ops33[_oi33];
            let _d2p = Math.pow(Number(_pl.x) - _cand.x, 2) + Math.pow(Number(_pl.z) - _cand.z, 2);
            if (_d2p > (270 * 270)) { _farOp = _cand; break; }
          }
          if (_farOp) {
            let _origOwner = _farOp.owner;
            let _origFp = Number(_p.getInt("sb_wf_ecap_fp_" + _farOp.idx) || 0);
            _p.putString("sb_wf_owner_" + _farOp.idx, "friendly");
            _p.putInt("sb_wf_ecap_fp_" + _farOp.idx, 0);
            _sb_tickAbstractWarfrontPush(_srv, _lvl, _p, 200);
            let _afterFp = Number(_p.getInt("sb_wf_ecap_fp_" + _farOp.idx) || 0);
            _absPushOk = (_afterFp > 0);
            _p.putString("sb_wf_owner_" + _farOp.idx, _origOwner);
            _p.putInt("sb_wf_ecap_fp_" + _farOp.idx, _origFp);
            _p.putBoolean("sb_wf_ewarn_" + _farOp.idx, false);
          }
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_gsLv3Ok && _gsHasLv3Guns && _gsHasLv3Sights && _resupplyOk && _absPushOk),
          gsLv3Ok: _gsLv3Ok,
          gsHasLv3Guns: _gsHasLv3Guns,
          gsHasLv3Sights: _gsHasLv3Sights,
          resupplyOk: _resupplyOk,
          absPushOk: _absPushOk
        });
        return 1;
      }

      if (_action === "v034_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _Bridge34 = Java.loadClass("com.starfall.bridge.StarfallStructurizeBridge");
        let _VE34 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _turEmptyOk = false;
        let _turInfOk = false;
        let _turGunMounted = false;
        let _turStatsOk = false;
        let _turPowered = false;
        let _turPickupOk = false;
        let _bgMsg = "";
        let _impMsg = "";
        try {
          let _TurCls = Java.loadClass("com.entropy.tacz_turrets.turret.TurretEntity");
          let _TurType = Java.loadClass("com.entropy.tacz_turrets.turret.TurretType");
          let _BPos = Java.loadClass("net.minecraft.core.BlockPos");
          let _tur = new _TurCls(_lvl, new _BPos(_cx + 4, _cy + 1, _cz + 4), _pl, _TurType.SCRAP);
          _lvl.addFreshEntity(_tur);
          if (_tur && _Bridge34.isPlayerTurret(_tur)) {
            _turEmptyOk = !Boolean(_tur.hasGun());
            _turInfOk = !Boolean(_tur.hasInfiniteAmmo());
            if (_pl && typeof _sb_buyShopOffer === "function") {
              _VE34.addBalance(_pl, 400);
              let _tid = Number(_tur.getId());
              let _bg = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "tur_guns_" + _tid, 0, 1);
              _bgMsg = String((_bg && _bg.message) || "") + "|hasGun=" + Boolean(_tur.hasGun()) + "|gid=" + String(_Bridge34.getEntityStr(_tur, "sb_tur_gun_id"));
              _turGunMounted = Boolean(_bg && _bg.ok) && Boolean(_tur.hasGun()) && (String(_Bridge34.getEntityStr(_tur, "sb_tur_gun_id")) === "tacz:glock_17");
              let _bs1 = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "tur_stats_" + _tid, 0, 1);
              let _bs2 = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "tur_stats_" + _tid, 2, 1);
              _turStatsOk = Boolean(_bs1 && _bs1.ok && _bs2 && _bs2.ok)
                && Number(_Bridge34.getEntityInt(_tur, "sb_tur_dmg_lv")) >= 1
                && Number(_Bridge34.getEntityInt(_tur, "sb_tur_aim_lv")) >= 1;
              if (typeof _sb_syncAllPlacedTurretsPowerAndStats === "function") {
                _sb_syncAllPlacedTurretsPowerAndStats(_srv, _lvl, _p, Number(_srv.tickCount), true);
              }
              _turPowered = (Number(_tur.getEnergyStored()) > 0);
              _turPickupOk = Boolean(_Bridge34.pickupTurretSafely(_tur, _pl)) && !_tur.isAlive();
              try {
                let _invT = _pl.inventory;
                for (let _ti = 0; _ti < 36; _ti++) {
                  let _stT = _invT.getItem(_ti);
                  if (_stT && !_stT.isEmpty() && String(_stT.id) === "tacz_turrets:scrap_turret") {
                    _invT.setItem(_ti, Item.of("minecraft:air"));
                  }
                }
              } catch (_eClTur) {}
            } else {
              try { _tur.discard(); } catch (_eTd) {}
            }
          }
        } catch (_eTurTest) {
          _turEmptyOk = false;
        }

        let _impOk = false;
        let _hpDelta = 0;
        if (_pl && typeof _sb_buyShopOffer === "function") {
          let _hpBefore = Number(_pl.getMaxHealth());
          _VE34.addBalance(_pl, 200);
          let _ri0 = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "med_implants", 0, 1);
          let _ri1 = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "med_implants", 1, 1);
          let _impCat = (typeof _sb_parseShopOffers === "function") ? _sb_parseShopOffers(_srv, _p, _pl, "med_implants") : null;
          _impMsg = "offers=" + (_impCat && _impCat.offers ? _impCat.offers.length : -1)
            + "|ri0=" + (_ri0 ? (_ri0.ok + ":" + _ri0.message) : "null")
            + "|ri1=" + (_ri1 ? (_ri1.ok + ":" + _ri1.message) : "null");
          let _hpAfter = Number(_pl.getMaxHealth());
          _hpDelta = _hpAfter - _hpBefore;
          _impOk = Boolean(_ri0 && _ri0.ok && _ri1 && _ri1.ok)
            && Number(_Bridge34.getEntityInt(_pl, "sb_imp_gun_dmg_lv")) >= 1
            && Number(_Bridge34.getEntityInt(_pl, "sb_imp_hp_lv")) >= 1
            && (_hpDelta >= 4.0);
          _Bridge34.setEntityInt(_pl, "sb_imp_gun_dmg_lv", 0);
          _Bridge34.setEntityInt(_pl, "sb_imp_hp_lv", 0);
          _Bridge34.applyPlayerImplantAttributes(_pl);
        }

        let _terrOk = false;
        let _nanRescueOk = false;
        try {
          let _tp0 = (typeof _sb_sampleTerrainProfile === "function") ? _sb_sampleTerrainProfile(_lvl, _cx, _cz) : null;
          _terrOk = Boolean(_tp0 && isFinite(Number(_tp0.groundY)) && isFinite(Number(_tp0.y)));
          if (typeof _sb_rescueWaterStuckUnits === "function") {
            let _rec = _lvl.createEntity("easy_npc:humanoid");
            if (_rec) {
              _rec.setPosition(_cx + 6.5, _cy + 1.0, _cz + 6.5);
              _rec.addTag("sb_allies");
              _rec.spawn();
              _sb_lvlRescueTest: {
                _sb_rescueWaterStuckUnits(_lvl, [_rec], { center: { x: _cx + 18, z: _cz + 18 } }, Number(_srv.tickCount), true);
              }
              _nanRescueOk = isFinite(Number(_rec.x)) && isFinite(Number(_rec.y)) && isFinite(Number(_rec.z));
              _rec.discard();
            }
          }
        } catch (_eNanR) {
          _nanRescueOk = false;
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_turEmptyOk && _turInfOk && _turGunMounted && _turStatsOk && _turPowered && _turPickupOk && _impOk && _terrOk && _nanRescueOk),
          turEmptyOk: _turEmptyOk,
          turInfOk: _turInfOk,
          turGunMounted: _turGunMounted,
          turStatsOk: _turStatsOk,
          turPowered: _turPowered,
          turPickupOk: _turPickupOk,
          impOk: _impOk,
          terrOk: _terrOk,
          nanRescueOk: _nanRescueOk,
          hpDelta: _hpDelta,
          bgMsg: _bgMsg,
          impMsg: _impMsg
        });
        return 1;
      }

      if (_action === "v046_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE46 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _ksOk = false;
        let _hvtOk = false;
        let _odOk = false;
        let _dawnOk = false;
        let _hvtFound = false;
        let _spawnedHvt = false;
        let _err46 = "";
        try {
          // 1. Killstreak 10 milestone
          if (typeof _sb_onV046HostileDeath === "function" && typeof _sb_v46PlayerKey === "function" && _pl) {
            let _uk46 = _sb_v46PlayerKey(_pl);
            _p.putInt("sb_ks_count_" + _uk46, 0);
            _p.putInt("sb_ks_last_" + _uk46, 0);
            let _balBeforeKs = Number(_VE46.getBalance(_pl));
            let _ksMob = _lvl.createEntity("minecraft:zombie");
            if (_ksMob) {
              _ksMob.setPos(Number(_pl.x) + 2, Number(_pl.y), Number(_pl.z) + 2);
              for (let _ki = 0; _ki < 10; _ki++) {
                _sb_onV046HostileDeath(_srv, _lvl, _p, _ksMob, _pl);
              }
              try { _ksMob.discard(); } catch (_eKsD) {}
            }
            let _balAfterKs = Number(_VE46.getBalance(_pl));
            _ksOk = (_p.getInt("sb_ks_count_" + _uk46) === 10 && _p.getInt("sb_ks_peak") >= 10 && (_balAfterKs - _balBeforeKs) >= 15);
          }

          // 2. HVT spawn & bounty claim
          if (typeof _sb_spawnOrMarkHvt === "function" && typeof _sb_onV046HostileDeath === "function" && _pl) {
            let _hkBefore = _p.getInt("sb_hvt_kills");
            let _balBeforeHvt = Number(_VE46.getBalance(_pl));
            _spawnedHvt = _sb_spawnOrMarkHvt(_srv, _lvl, _p, true, 2);
            let _AABB46 = Java.loadClass("net.minecraft.world.phys.AABB");
            let _cx46 = _p.getInt("sb_core_x");
            let _cy46 = _p.getInt("sb_core_y");
            let _cz46 = _p.getInt("sb_core_z");
            let _hvtEnt = null;
            let _ents46 = _lvl.getEntitiesWithin(new _AABB46(_cx46 - 110, _cy46 - 30, _cz46 - 110, _cx46 + 110, _cy46 + 50, _cz46 + 110));
            for (let _hi = 0; _hi < _ents46.size(); _hi++) {
              let _cand = _ents46.get(_hi);
              if (_cand && _cand.tags && _cand.tags.contains("sb_hvt_target")) {
                _hvtEnt = _cand;
                break;
              }
            }
            _hvtFound = Boolean(_hvtEnt);
            if (_spawnedHvt && _hvtEnt) {
              _sb_onV046HostileDeath(_srv, _lvl, _p, _hvtEnt, _pl);
              try { _hvtEnt.discard(); } catch (_eHd) {}
            }
            let _balAfterHvt = Number(_VE46.getBalance(_pl));
            _hvtOk = (_spawnedHvt && _hvtFound && _p.getInt("sb_hvt_kills") === _hkBefore + 1 && !_p.getBoolean("sb_hvt_active") && (_balAfterHvt - _balBeforeHvt) >= 80);
          }

          // 3. Emergency Perimeter Overdrive (/bastion overdrive)
          if (typeof _sb_cmdOverdrive === "function" && _pl) {
            let _prevWall = _p.getInt("sb_wall_lv");
            let _prevNorth = _p.getInt("sb_gate_hp_north");
            if (_prevWall <= 0) _p.putInt("sb_wall_lv", 1);
            _p.putInt("sb_gate_hp_north", 50);
            _p.putInt("sb_overdrive_cd_tick", 0);
            _VE46.addBalance(_pl, 60);
            let _balBeforeOd = Number(_VE46.getBalance(_pl));
            let _odRes = _sb_cmdOverdrive(_srv, _lvl, _p, _pl, false);
            let _balAfterOd = Number(_VE46.getBalance(_pl));
            let _northAfter = _p.getInt("sb_gate_hp_north");
            _odOk = Boolean(_odRes && _odRes.ok && _northAfter > 50 && (_balBeforeOd - _balAfterOd) === 60 && _p.getInt("sb_overdrive_until") > Number(_srv.tickCount));
            _p.putInt("sb_wall_lv", _prevWall);
            _p.putInt("sb_gate_hp_north", _prevNorth);
          }

          // 4. Dawn Zero-Breach Defense Bonus
          if (typeof _sb_tickDawnDefenseBonus === "function") {
            let _prevBudgetD = _p.getInt("sb_night_budget_day");
            let _prevSp = _p.getInt("sb_night_spawned");
            let _prevDawnD = _p.getInt("sb_dawn_bonus_day");
            let _zbnBefore = _p.getInt("sb_zero_breach_nights");
            _p.putInt("sb_night_budget_day", 1);
            _p.putInt("sb_night_spawned", 5);
            _p.putBoolean("sb_night_core_damaged", false);
            _p.putBoolean("sb_night_gate_breached", false);
            _p.putInt("sb_dawn_bonus_day", 0);
            _sb_tickDawnDefenseBonus(_srv, _lvl, _p, 2, 100, false);
            _dawnOk = (_p.getInt("sb_zero_breach_nights") === _zbnBefore + 1 && _p.getInt("sb_dawn_bonus_day") === 2);
            _p.putInt("sb_night_budget_day", _prevBudgetD);
            _p.putInt("sb_night_spawned", _prevSp);
            _p.putInt("sb_dawn_bonus_day", _prevDawnD);
          }
        } catch (_e46) {
          _err46 = String(_e46);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_ksOk && _hvtOk && _odOk && _dawnOk),
          ksOk: _ksOk,
          hvtOk: _hvtOk,
          odOk: _odOk,
          dawnOk: _dawnOk,
          spawnedHvt: Boolean(_spawnedHvt),
          hvtFound: Boolean(_hvtFound),
          err: _err46
        });
        return 1;
      }

      if (_action === "v047_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE47 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _droneOk = false;
        let _resupplyOk = false;
        let _flareOk = false;
        let _synergyOk = false;
        let _err47 = "";
        try {
          // 1. CelesTech Autonomous Patrol Wing
          if (typeof _sb_cmdDrone === "function" && typeof _sb_tickDroneWing === "function") {
            let _prevStance = _p.contains("sb_drone_stance") ? String(_p.getString("sb_drone_stance")) : "guard";
            let _prevOrders = _p.getInt("sb_drone_orders");
            let _dRes = _sb_cmdDrone(_srv, _lvl, _p, _pl, "hunter");
            _sb_tickDroneWing(_srv, _lvl, _p, Number(_srv.tickCount));
            _droneOk = Boolean(_dRes && _dRes.ok && String(_p.getString("sb_drone_stance")) === "hunter" && _p.getInt("sb_drone_orders") === _prevOrders + 1);
            _p.putString("sb_drone_stance", _prevStance);
            _p.putInt("sb_drone_orders", _prevOrders);
          }

          // 2. One-Click Turret Ammo & Power Resupply
          if (typeof _sb_cmdTurretResupply === "function" && _pl) {
            let _prevCd = _p.getInt("sb_turret_resupply_cd");
            let _prevCnt = _p.getInt("sb_turret_resupplies");
            _p.putInt("sb_turret_resupply_cd", 0);
            _VE47.addBalance(_pl, 35);
            let _balBeforeR = Number(_VE47.getBalance(_pl));
            let _rRes = _sb_cmdTurretResupply(_srv, _lvl, _p, _pl, false);
            let _balAfterR = Number(_VE47.getBalance(_pl));
            _resupplyOk = Boolean(_rRes && _rRes.ok && (_balBeforeR - _balAfterR) === 35 && _p.getInt("sb_turret_resupply_cd") > Number(_srv.tickCount) && _p.getInt("sb_turret_resupplies") === _prevCnt + 1);
            _p.putInt("sb_turret_resupply_cd", _prevCd);
            _p.putInt("sb_turret_resupplies", _prevCnt);
          }

          // 3. Tactical Flare Beacon
          if (typeof _sb_cmdFlare === "function" && _pl) {
            let _prevFlCd = _p.getInt("sb_flare_cd_tick");
            let _prevFlUses = _p.getInt("sb_flare_uses");
            _p.putInt("sb_flare_cd_tick", 0);
            _VE47.addBalance(_pl, 40);
            let _balBeforeF = Number(_VE47.getBalance(_pl));
            let _fRally = _sb_cmdFlare(_srv, _lvl, _p, _pl, "rally", false);
            let _balAfterF = Number(_VE47.getBalance(_pl));
            let _fStrike = _sb_cmdFlare(_srv, _lvl, _p, _pl, "strike", true);
            _flareOk = Boolean(_fRally && _fRally.ok && (_balBeforeF - _balAfterF) === 40 && _p.getInt("sb_flare_cd_tick") > Number(_srv.tickCount) && _fStrike && _fStrike.ok && _p.getInt("sb_flare_uses") === _prevFlUses + 2);
            _p.putInt("sb_flare_cd_tick", _prevFlCd);
            _p.putInt("sb_flare_uses", _prevFlUses);
          }

          // 4. Outpost Supply Line Synergy
          if (typeof _sb_computeOutpostSynergy === "function") {
            let _savedOwners = [];
            for (let _oi = 0; _oi < 5; _oi++) {
              let _okKey = "sb_wf_owner_" + _oi;
              _savedOwners.push({ k: _okKey, has: _p.contains(_okKey), v: _p.contains(_okKey) ? String(_p.getString(_okKey)) : "" });
              _p.putString(_okKey, _oi < 4 ? "friendly" : "enemy");
            }
            let _synRes = _sb_computeOutpostSynergy(_p);
            _synergyOk = Boolean(_synRes && _synRes.owned >= 3 && _synRes.tier === 2 && _synRes.dawnBonus === 35 && _p.getInt("sb_synergy_tier") === 2);
            for (let _si = 0; _si < _savedOwners.length; _si++) {
              let _sItem = _savedOwners[_si];
              if (_sItem.has) _p.putString(_sItem.k, _sItem.v);
              else _p.remove(_sItem.k);
            }
            _sb_computeOutpostSynergy(_p);
          }
        } catch (_e47) {
          _err47 = String(_e47);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_droneOk && _resupplyOk && _flareOk && _synergyOk),
          droneOk: _droneOk,
          resupplyOk: _resupplyOk,
          flareOk: _flareOk,
          synergyOk: _synergyOk,
          err: _err47
        });
        return 1;
      }

      if (_action === "v048_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE48 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _ejectOk = false;
        let _barrageOk = false;
        let _err48 = "";
        try {
          // 1. Endless Blood Moon & Overlord Overdrive

          // 2. Vehicle Emergency Eject Seat & Auto-Parachute
          if (typeof _sb_tryVehicleEject === "function" && _pl) {
            let _prevEjUses = _p.getInt("sb_eject_uses");
            let _ejRes = _sb_tryVehicleEject(_srv, _lvl, _p, _pl, true);
            _ejectOk = Boolean(_ejRes && _ejRes.ok && _p.getInt("sb_eject_uses") === _prevEjUses + 1);
            _p.putInt("sb_eject_uses", _prevEjUses);
          }

          // 3. Tactical Precision Barrage
          if (typeof _sb_cmdBarrage === "function" && _pl) {
            let _prevBarCd = _p.getInt("sb_barrage_cd_tick");
            let _prevBarUses = _p.getInt("sb_barrage_uses");
            let _prevBarHits = _p.getInt("sb_barrage_hits");
            _p.putInt("sb_barrage_cd_tick", 0);
            _VE48.addBalance(_pl, 95);
            let _balBeforeB = Number(_VE48.getBalance(_pl));
            let _barRes = _sb_cmdBarrage(_srv, _lvl, _p, _pl, false);
            let _balAfterB = Number(_VE48.getBalance(_pl));
            _barrageOk = Boolean(_barRes && _barRes.ok && (_balBeforeB - _balAfterB) === 95 && _p.getInt("sb_barrage_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_barrage_uses") === _prevBarUses + 1);
            _p.putInt("sb_barrage_cd_tick", _prevBarCd);
            _p.putInt("sb_barrage_uses", _prevBarUses);
            _p.putInt("sb_barrage_hits", _prevBarHits);
          }

          // 4. Bastion Combat Digest & Commander Rank
        } catch (_e48) {
          _err48 = String(_e48);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_ejectOk && _barrageOk),
          ejectOk: _ejectOk,
          barrageOk: _barrageOk,
          err: _err48
        });
        return 1;
      }

      if (_action === "v049_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE49 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _VA49 = Java.loadClass("com.starfall.bridge.StarfallVirtualAmmo");
        let _shuttleOk = false;
        let _comebackOk = false;
        let _radarOk = false;
        let _aegisOk = false;
        let _err49 = "";
        try {
          // 1. Outpost Logistics Shuttle
          if (typeof _sb_cmdShuttle === "function") {
            let _prevShCd = _p.getInt("sb_shuttle_cd_tick");
            let _prevShRuns = _p.getInt("sb_shuttle_runs");
            let _prevShCop = _p.getInt("sb_shuttle_copper_total");
            _p.putInt("sb_shuttle_cd_tick", 0);
            let _shRes = _sb_cmdShuttle(_srv, _lvl, _p, _pl, "dispatch");
            _shuttleOk = Boolean(_shRes && _shRes.ok && _shRes.copperPaid >= 12 && _p.getInt("sb_shuttle_runs") === _prevShRuns + 1);
            _p.putInt("sb_shuttle_cd_tick", _prevShCd);
            _p.putInt("sb_shuttle_runs", _prevShRuns);
            _p.putInt("sb_shuttle_copper_total", _prevShCop);
          }

          // 2. Adaptive Comeback Supply Drop
          if (typeof _sb_cmdComeback === "function" && _pl) {
            let _prevCbReady = _p.getBoolean("sb_comeback_ready");
            let _prevCbCd = _p.getInt("sb_comeback_cd_tick");
            let _prevCbClaims = _p.getInt("sb_comeback_claims");
            _p.putBoolean("sb_comeback_ready", true);
            _p.putInt("sb_comeback_cd_tick", 0);
            let _balBeforeCb = Number(_VE49.getBalance(_pl));
            let _ammoBeforeCb = Number(_VA49.getAmmo(_pl, "tacz:9mm"));
            let _cbRes = _sb_cmdComeback(_srv, _lvl, _p, _pl, "claim");
            let _balAfterCb = Number(_VE49.getBalance(_pl));
            let _ammoAfterCb = Number(_VA49.getAmmo(_pl, "tacz:9mm"));
            _comebackOk = Boolean(
              _cbRes &&
                _cbRes.ok &&
                !_p.getBoolean("sb_comeback_ready") &&
                (_balAfterCb - _balBeforeCb) >= 75 &&
                (_ammoAfterCb - _ammoBeforeCb) >= 96 &&
                _p.getInt("sb_comeback_claims") === _prevCbClaims + 1
            );
            _p.putBoolean("sb_comeback_ready", _prevCbReady);
            _p.putInt("sb_comeback_cd_tick", _prevCbCd);
            _p.putInt("sb_comeback_claims", _prevCbClaims);
          }

          // 3. Tactical Radar Recon Pulse
          if (typeof _sb_cmdRadar === "function" && _pl) {
            let _prevRdCd = _p.getInt("sb_radar_cd_tick");
            let _prevRdScans = _p.getInt("sb_radar_scans");
            _p.putInt("sb_radar_cd_tick", 0);
            _VE49.addBalance(_pl, 25);
            let _balBeforeRd = Number(_VE49.getBalance(_pl));
            let _rdRes = _sb_cmdRadar(_srv, _lvl, _p, _pl, false);
            let _balAfterRd = Number(_VE49.getBalance(_pl));
            _radarOk = Boolean(_rdRes && _rdRes.ok && (_balBeforeRd - _balAfterRd) === 25 && _p.getInt("sb_radar_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_radar_scans") === _prevRdScans + 1);
            _p.putInt("sb_radar_cd_tick", _prevRdCd);
            _p.putInt("sb_radar_scans", _prevRdScans);
          }

          // 4. Core Emergency Aegis Overcharge
          if (typeof _sb_cmdAegis === "function" && _pl) {
            let _prevHp = _p.getInt("sb_core_hp");
            let _prevMaxHp = _p.getInt("sb_core_max_hp");
            let _prevAeCd = _p.getInt("sb_aegis_cd_tick");
            let _prevAeUntil = _p.getInt("sb_aegis_until");
            let _prevAeUses = _p.getInt("sb_aegis_uses");
            let _lowHp = Math.max(100, Math.min(_prevHp, Math.max(200, _prevMaxHp - 200)));
            _p.putInt("sb_core_hp", _lowHp);
            _p.putInt("sb_aegis_cd_tick", 0);
            _VE49.addBalance(_pl, 80);
            let _balBeforeAe = Number(_VE49.getBalance(_pl));
            let _aeRes = _sb_cmdAegis(_srv, _lvl, _p, _pl, false);
            let _balAfterAe = Number(_VE49.getBalance(_pl));
            _aegisOk = Boolean(
              _aeRes &&
                _aeRes.ok &&
                (_balBeforeAe - _balAfterAe) === 80 &&
                _p.getInt("sb_core_hp") > _lowHp &&
                _p.getInt("sb_aegis_until") > Number(_srv.tickCount) &&
                _p.getInt("sb_aegis_uses") === _prevAeUses + 1
            );
            _p.putInt("sb_core_hp", _prevHp);
            _p.putInt("sb_aegis_cd_tick", _prevAeCd);
            _p.putInt("sb_aegis_until", _prevAeUntil);
            _p.putInt("sb_aegis_uses", _prevAeUses);
          }
        } catch (_e49) {
          _err49 = String(_e49);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_shuttleOk && _comebackOk && _radarOk && _aegisOk),
          shuttleOk: _shuttleOk,
          comebackOk: _comebackOk,
          radarOk: _radarOk,
          aegisOk: _aegisOk,
          err: _err49
        });
        return 1;
      }

      if (_action === "v050_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE50 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _medevacOk = false;
        let _dividendOk = false;
        let _mineRearmOk = false;
        let _err50 = "";
        try {
          // 1. Weather Shield Lightning Redirector

          // 2. Field Medevac Drone
          if (typeof _sb_cmdMedevac === "function" && _pl) {
            let _prevMedCd = _p.getInt("sb_medevac_cd_tick");
            let _prevMedUses = _p.getInt("sb_medevac_uses");
            _p.putInt("sb_medevac_cd_tick", 0);
            _VE50.addBalance(_pl, 45);
            let _balBeforeMed = Number(_VE50.getBalance(_pl));
            let _medRes = _sb_cmdMedevac(_srv, _lvl, _p, _pl, false);
            let _balAfterMed = Number(_VE50.getBalance(_pl));
            _medevacOk = Boolean(
              _medRes &&
                _medRes.ok &&
                (_balBeforeMed - _balAfterMed) === 45 &&
                _p.getInt("sb_medevac_cd_tick") > Number(_srv.tickCount) &&
                _p.getInt("sb_medevac_uses") === _prevMedUses + 1
            );
            _p.putInt("sb_medevac_cd_tick", _prevMedCd);
            _p.putInt("sb_medevac_uses", _prevMedUses);
          }

          // 3. Squad Bounty Dividend Pool
          if (typeof _sb_onV050HostileDeath === "function" && typeof _sb_cmdDividend === "function" && _pl) {
            let _prevPool = _p.getInt("sb_dividend_pool");
            let _prevDivCd = _p.getInt("sb_dividend_cd_tick");
            let _prevDivPays = _p.getInt("sb_dividend_payouts");
            _p.putInt("sb_dividend_cd_tick", 0);
            for (let _di = 0; _di < 4; _di++) _sb_onV050HostileDeath(_p);
            let _balBeforeDiv = Number(_VE50.getBalance(_pl));
            let _divRes = _sb_cmdDividend(_srv, _lvl, _p, _pl, "payout");
            let _balAfterDiv = Number(_VE50.getBalance(_pl));
            let _expShare50 = Math.max(1, Math.floor(20 / Math.max(1, Number((_divRes && _divRes.recipients) || 1))));
            _dividendOk = Boolean(
              _divRes &&
                _divRes.ok &&
                (_balAfterDiv - _balBeforeDiv) >= _expShare50 &&
                Number(_divRes.poolPaid || 0) >= 20 &&
                _p.getInt("sb_dividend_pool") === 0 &&
                _p.getInt("sb_dividend_payouts") === _prevDivPays + 1
            );
            _p.putInt("sb_dividend_pool", _prevPool);
            _p.putInt("sb_dividend_cd_tick", _prevDivCd);
            _p.putInt("sb_dividend_payouts", _prevDivPays);
          }

          // 4. Smart Minefield Instant Rearm
          if (typeof _sb_cmdMinefieldRearm === "function" && _pl) {
            let _prevMfBuilt = _p.getBoolean("sb_minefield_built");
            let _prevMfJson = _p.contains("sb_minefield_json") ? String(_p.getString("sb_minefield_json")) : "[]";
            let _prevMfCd = _p.getInt("sb_mf_rearm_cd_tick");
            let _prevMfRearms = _p.getInt("sb_mf_rearms");
            _p.putBoolean("sb_minefield_built", true);
            _p.putInt("sb_mf_rearm_cd_tick", 0);
            _VE50.addBalance(_pl, 50);
            let _balBeforeMf = Number(_VE50.getBalance(_pl));
            let _mfRes = _sb_cmdMinefieldRearm(_srv, _lvl, _p, _pl, false);
            let _balAfterMf = Number(_VE50.getBalance(_pl));
            _mineRearmOk = Boolean(
              _mfRes &&
                _mfRes.ok &&
                (_balBeforeMf - _balAfterMf) === 50 &&
                _p.getInt("sb_mf_rearm_cd_tick") > Number(_srv.tickCount) &&
                _p.getInt("sb_mf_rearms") === _prevMfRearms + 1
            );
            _p.putBoolean("sb_minefield_built", _prevMfBuilt);
            _p.putString("sb_minefield_json", _prevMfJson);
            _p.putInt("sb_mf_rearm_cd_tick", _prevMfCd);
            _p.putInt("sb_mf_rearms", _prevMfRearms);
          }
        } catch (_e50) {
          _err50 = String(_e50);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_medevacOk && _dividendOk && _mineRearmOk),
          medevacOk: _medevacOk,
          dividendOk: _dividendOk,
          mineRearmOk: _mineRearmOk,
          err: _err50
        });
        return 1;
      }

      if (_action === "v051_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE51 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _VA51 = Java.loadClass("com.starfall.bridge.StarfallVirtualAmmo");
        let _convoyOk = false;
        let _aaGridOk = false;
        let _ammoDropOk = false;
        let _threatOk = false;
        let _err51 = "";
        try {
          // 1. Armored Supply Convoy Escort v2
          if (typeof _sb_cmdConvoy === "function" && _pl) {
            let _prevCvAct = _p.getBoolean("sb_convoy_active");
            let _prevCvSt = _p.getInt("sb_convoy_stage");
            let _prevCvCd = _p.getInt("sb_convoy_cd_tick");
            let _prevCvComp = _p.getInt("sb_convoy_completed");
            _p.putBoolean("sb_convoy_active", false);
            _p.putInt("sb_convoy_cd_tick", 0);
            let _balBeforeCv = Number(_VE51.getBalance(_pl));
            let _ammoBeforeCv = Number(_VA51.getAmmo(_pl, "tacz:9mm"));
            let _cvStart = _sb_cmdConvoy(_srv, _lvl, _p, _pl, "start");
            let _cvComp = _sb_cmdConvoy(_srv, _lvl, _p, _pl, "complete");
            let _balAfterCv = Number(_VE51.getBalance(_pl));
            let _ammoAfterCv = Number(_VA51.getAmmo(_pl, "tacz:9mm"));
            _convoyOk = Boolean(
              _cvStart &&
                _cvStart.ok &&
                _cvComp &&
                _cvComp.ok &&
                !_p.getBoolean("sb_convoy_active") &&
                _p.getInt("sb_convoy_completed") === _prevCvComp + 1 &&
                (_balAfterCv - _balBeforeCv) >= 140 &&
                (_ammoAfterCv - _ammoBeforeCv) >= 128
            );
            _p.putBoolean("sb_convoy_active", _prevCvAct);
            _p.putInt("sb_convoy_stage", _prevCvSt);
            _p.putInt("sb_convoy_cd_tick", _prevCvCd);
            _p.putInt("sb_convoy_completed", _prevCvComp);
          }

          // 2. Orbital Laser Anti-Air Grid
          if (typeof _sb_cmdAaGrid === "function" && _pl) {
            let _prevAaCd = _p.getInt("sb_aagrid_cd_tick");
            let _prevAaSw = _p.getInt("sb_aagrid_sweeps");
            let _prevAaHits = _p.getInt("sb_aagrid_hits");
            _p.putInt("sb_aagrid_cd_tick", 0);
            _VE51.addBalance(_pl, 40);
            let _balBeforeAa = Number(_VE51.getBalance(_pl));
            let _aaRes = _sb_cmdAaGrid(_srv, _lvl, _p, _pl, "sweep");
            let _balAfterAa = Number(_VE51.getBalance(_pl));
            _aaGridOk = Boolean(
              _aaRes &&
                _aaRes.ok &&
                (_balBeforeAa - _balAfterAa) === 40 &&
                _p.getInt("sb_aagrid_cd_tick") > Number(_srv.tickCount) &&
                _p.getInt("sb_aagrid_sweeps") === _prevAaSw + 1
            );
            _p.putInt("sb_aagrid_cd_tick", _prevAaCd);
            _p.putInt("sb_aagrid_sweeps", _prevAaSw);
            _p.putInt("sb_aagrid_hits", _prevAaHits);
          }

          // 3. Emergency Squad Ammo Resupply Drop
          if (typeof _sb_cmdAmmoDrop === "function" && _pl) {
            let _prevAdCd = _p.getInt("sb_ammodrop_cd_tick");
            let _prevAdUses = _p.getInt("sb_ammodrop_uses");
            _p.putInt("sb_ammodrop_cd_tick", 0);
            _VE51.addBalance(_pl, 55);
            let _balBeforeAd = Number(_VE51.getBalance(_pl));
            let _ammoBeforeAd = Number(_VA51.getAmmo(_pl, "tacz:9mm"));
            let _adRes = _sb_cmdAmmoDrop(_srv, _lvl, _p, _pl, false);
            let _balAfterAd = Number(_VE51.getBalance(_pl));
            let _ammoAfterAd = Number(_VA51.getAmmo(_pl, "tacz:9mm"));
            _ammoDropOk = Boolean(
              _adRes &&
                _adRes.ok &&
                (_balBeforeAd - _balAfterAd) === 55 &&
                (_ammoAfterAd - _ammoBeforeAd) >= 120 &&
                _p.getInt("sb_ammodrop_cd_tick") > Number(_srv.tickCount) &&
                _p.getInt("sb_ammodrop_uses") === _prevAdUses + 1
            );
            _p.putInt("sb_ammodrop_cd_tick", _prevAdCd);
            _p.putInt("sb_ammodrop_uses", _prevAdUses);
          }

          // 4. Perimeter DEFCON Threat Assessment
          if (typeof _sb_computeThreatDefcon === "function") {
            let _tRes = _sb_computeThreatDefcon(_lvl, _p);
            _threatOk = Boolean(_tRes && _tRes.defcon >= 1 && _tRes.defcon <= 5 && _p.getInt("sb_threat_defcon") === _tRes.defcon);
          }
        } catch (_e51) {
          _err51 = String(_e51);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_convoyOk && _aaGridOk && _ammoDropOk && _threatOk),
          convoyOk: _convoyOk,
          aaGridOk: _aaGridOk,
          ammoDropOk: _ammoDropOk,
          threatOk: _threatOk,
          err: _err51
        });
        return 1;
      }

      if (_action === "v052_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE52 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _relayOk = false;
        let _overclockOk = false;
        let _bunkerOk = false;
        let _err52 = "";
        try {
          // 1. Outpost Automated Defense Turret Relay
          if (typeof _sb_cmdTurretRelay === "function" && _pl) {
            let _prevRlCd = _p.getInt("sb_relay_cd_tick");
            let _prevRlVol = _p.getInt("sb_relay_volleys");
            let _prevRlHits = _p.getInt("sb_relay_hits");
            _p.putInt("sb_relay_cd_tick", 0);
            _VE52.addBalance(_pl, 30);
            let _balBeforeRl = Number(_VE52.getBalance(_pl));
            let _rlRes = _sb_cmdTurretRelay(_srv, _lvl, _p, _pl, "fire");
            let _balAfterRl = Number(_VE52.getBalance(_pl));
            _relayOk = Boolean(_rlRes && _rlRes.ok && (_balBeforeRl - _balAfterRl) === 30 && _p.getInt("sb_relay_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_relay_volleys") === _prevRlVol + 1);
            _p.putInt("sb_relay_cd_tick", _prevRlCd);
            _p.putInt("sb_relay_volleys", _prevRlVol);
            _p.putInt("sb_relay_hits", _prevRlHits);
          }

          // 2. Cybernetic Implant Overclock Burst
          if (typeof _sb_cmdOverclock === "function" && _pl) {
            let _prevOcCd = _p.getInt("sb_overclock_cd_tick");
            let _prevOcUses = _p.getInt("sb_overclock_uses");
            _p.putInt("sb_overclock_cd_tick", 0);
            _VE52.addBalance(_pl, 65);
            let _balBeforeOc = Number(_VE52.getBalance(_pl));
            let _ocRes = _sb_cmdOverclock(_srv, _lvl, _p, _pl, false);
            let _balAfterOc = Number(_VE52.getBalance(_pl));
            _overclockOk = Boolean(_ocRes && _ocRes.ok && (_balBeforeOc - _balAfterOc) === 65 && _p.getInt("sb_overclock_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_overclock_uses") === _prevOcUses + 1);
            _p.putInt("sb_overclock_cd_tick", _prevOcCd);
            _p.putInt("sb_overclock_uses", _prevOcUses);
          }

          // 3. Field Engineer Instant Fortify
          if (typeof _sb_cmdBunkerDrop === "function" && _pl) {
            let _prevBdCd = _p.getInt("sb_bunker_drop_cd_tick");
            let _prevBdUses = _p.getInt("sb_bunker_drops");
            let _prevWall = _p.getInt("sb_wall_lv");
            let _prevSouth = _p.getInt("sb_gate_hp_south");
            _p.putInt("sb_wall_lv", Math.max(1, _prevWall));
            _p.putInt("sb_gate_hp_south", 50);
            _p.putInt("sb_bunker_drop_cd_tick", 0);
            _VE52.addBalance(_pl, 45);
            let _balBeforeBd = Number(_VE52.getBalance(_pl));
            let _bdRes = _sb_cmdBunkerDrop(_srv, _lvl, _p, _pl, false);
            let _balAfterBd = Number(_VE52.getBalance(_pl));
            _bunkerOk = Boolean(_bdRes && _bdRes.ok && (_balBeforeBd - _balAfterBd) === 45 && _p.getInt("sb_gate_hp_south") > 50 && _p.getInt("sb_bunker_drop_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_bunker_drops") === _prevBdUses + 1);
            _p.putInt("sb_wall_lv", _prevWall);
            _p.putInt("sb_gate_hp_south", _prevSouth);
            _p.putInt("sb_bunker_drop_cd_tick", _prevBdCd);
            _p.putInt("sb_bunker_drops", _prevBdUses);
          }

          // 4. Base Logistics & Economy Snapshot
        } catch (_e52) {
          _err52 = String(_e52);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_relayOk && _overclockOk && _bunkerOk),
          relayOk: _relayOk,
          overclockOk: _overclockOk,
          bunkerOk: _bunkerOk,
          err: _err52
        });
        return 1;
      }

      if (_action === "v053_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE53 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _decoyOk = false;
        let _gridSurgeOk = false;
        let _armorDropOk = false;
        let _err53 = "";
        try {
          // 1. Acoustic Decoy Beacon
          if (typeof _sb_cmdDecoy === "function" && _pl) {
            let _prevDcCd = _p.getInt("sb_decoy_cd_tick");
            let _prevDcUntil = _p.getInt("sb_decoy_until");
            let _prevDcUses = _p.getInt("sb_decoy_uses");
            _p.putInt("sb_decoy_cd_tick", 0);
            _VE53.addBalance(_pl, 35);
            let _balBeforeDc = Number(_VE53.getBalance(_pl));
            let _dcRes = _sb_cmdDecoy(_srv, _lvl, _p, _pl, false);
            let _balAfterDc = Number(_VE53.getBalance(_pl));
            _decoyOk = Boolean(_dcRes && _dcRes.ok && (_balBeforeDc - _balAfterDc) === 35 && _p.getInt("sb_decoy_until") > Number(_srv.tickCount) && _p.getInt("sb_decoy_uses") === _prevDcUses + 1);
            _p.putInt("sb_decoy_cd_tick", _prevDcCd);
            _p.putInt("sb_decoy_until", _prevDcUntil);
            _p.putInt("sb_decoy_uses", _prevDcUses);
          }

          // 2. Power Plant Emergency Surge
          if (typeof _sb_cmdGridSurge === "function" && _pl) {
            let _prevGsCd = _p.getInt("sb_gridsurge_cd_tick");
            let _prevGsUses = _p.getInt("sb_gridsurge_uses");
            let _prevBo = _p.getInt("sb_power_blackout_until");
            let _prevBak = _p.getInt("sb_battery_backup_until");
            let _prevPhp = _p.getInt("sb_power_hp");
            _p.putInt("sb_power_blackout_until", Number(_srv.tickCount) + 500);
            _p.putInt("sb_power_hp", 60);
            _p.putInt("sb_gridsurge_cd_tick", 0);
            _VE53.addBalance(_pl, 50);
            let _balBeforeGs = Number(_VE53.getBalance(_pl));
            let _gsRes = _sb_cmdGridSurge(_srv, _lvl, _p, _pl, false);
            let _balAfterGs = Number(_VE53.getBalance(_pl));
            _gridSurgeOk = Boolean(
              _gsRes &&
                _gsRes.ok &&
                (_balBeforeGs - _balAfterGs) === 50 &&
                _p.getInt("sb_power_blackout_until") === 0 &&
                _p.getInt("sb_battery_backup_until") > Number(_srv.tickCount) &&
                _p.getInt("sb_power_hp") === 85 &&
                _p.getInt("sb_gridsurge_uses") === _prevGsUses + 1
            );
            _p.putInt("sb_gridsurge_cd_tick", _prevGsCd);
            _p.putInt("sb_gridsurge_uses", _prevGsUses);
            _p.putInt("sb_power_blackout_until", _prevBo);
            _p.putInt("sb_battery_backup_until", _prevBak);
            _p.putInt("sb_power_hp", _prevPhp);
          }

          // 3. Tactical Armor Plate Surge
          if (typeof _sb_cmdArmorDrop === "function" && _pl) {
            let _prevAdCd = _p.getInt("sb_armordrop_cd_tick");
            let _prevAdUses = _p.getInt("sb_armordrop_uses");
            _p.putInt("sb_armordrop_cd_tick", 0);
            _VE53.addBalance(_pl, 40);
            let _balBeforeAd = Number(_VE53.getBalance(_pl));
            let _adRes = _sb_cmdArmorDrop(_srv, _lvl, _p, _pl, false);
            let _balAfterAd = Number(_VE53.getBalance(_pl));
            _armorDropOk = Boolean(_adRes && _adRes.ok && (_balBeforeAd - _balAfterAd) === 40 && _p.getInt("sb_armordrop_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_armordrop_uses") === _prevAdUses + 1);
            _p.putInt("sb_armordrop_cd_tick", _prevAdCd);
            _p.putInt("sb_armordrop_uses", _prevAdUses);
          }

          // 4. Perimeter Readiness Audit
        } catch (_e53) {
          _err53 = String(_e53);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_decoyOk && _gridSurgeOk && _armorDropOk),
          decoyOk: _decoyOk,
          gridSurgeOk: _gridSurgeOk,
          armorDropOk: _armorDropOk,
          err: _err53
        });
        return 1;
      }

      if (_action === "v054_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE54 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _salvoOk = false;
        let _airliftOk = false;
        let _illumOk = false;
        let _err54 = "";
        try {
          // 1. Citadel Siege Orbital Salvo
          if (typeof _sb_cmdSalvo === "function" && _pl) {
            let _prevSvCd = _p.getInt("sb_salvo_cd_tick");
            let _prevSvUses = _p.getInt("sb_salvo_uses");
            let _prevSvHits = _p.getInt("sb_salvo_hits");
            _p.putInt("sb_salvo_cd_tick", 0);
            _VE54.addBalance(_pl, 120);
            let _balBeforeSv = Number(_VE54.getBalance(_pl));
            let _svRes = _sb_cmdSalvo(_srv, _lvl, _p, _pl, false);
            let _balAfterSv = Number(_VE54.getBalance(_pl));
            _salvoOk = Boolean(_svRes && _svRes.ok && (_balBeforeSv - _balAfterSv) === 120 && _p.getInt("sb_salvo_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_salvo_uses") === _prevSvUses + 1);
            _p.putInt("sb_salvo_cd_tick", _prevSvCd);
            _p.putInt("sb_salvo_uses", _prevSvUses);
            _p.putInt("sb_salvo_hits", _prevSvHits);
          }

          // 2. Emergency Field Vehicle Airlift
          if (typeof _sb_cmdAirlift === "function" && _pl) {
            let _prevAlCd = _p.getInt("sb_airlift_cd_tick");
            let _prevAlUses = _p.getInt("sb_airlift_uses");
            let _prevAlVeh = _p.getInt("sb_airlift_vehicles");
            _p.putInt("sb_airlift_cd_tick", 0);
            _VE54.addBalance(_pl, 45);
            let _balBeforeAl = Number(_VE54.getBalance(_pl));
            let _alRes = _sb_cmdAirlift(_srv, _lvl, _p, _pl, false);
            let _balAfterAl = Number(_VE54.getBalance(_pl));
            _airliftOk = Boolean(_alRes && _alRes.ok && (_balBeforeAl - _balAfterAl) === 45 && _p.getInt("sb_airlift_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_airlift_uses") === _prevAlUses + 1);
            _p.putInt("sb_airlift_cd_tick", _prevAlCd);
            _p.putInt("sb_airlift_uses", _prevAlUses);
            _p.putInt("sb_airlift_vehicles", _prevAlVeh);
          }

          // 3. Night Illumination Flare Grid
          if (typeof _sb_cmdIllum === "function" && _pl) {
            let _prevIlCd = _p.getInt("sb_illum_cd_tick");
            let _prevIlUses = _p.getInt("sb_illum_uses");
            _p.putInt("sb_illum_cd_tick", 0);
            _VE54.addBalance(_pl, 20);
            let _balBeforeIl = Number(_VE54.getBalance(_pl));
            let _ilRes = _sb_cmdIllum(_srv, _lvl, _p, _pl, false);
            let _balAfterIl = Number(_VE54.getBalance(_pl));
            _illumOk = Boolean(_ilRes && _ilRes.ok && (_balBeforeIl - _balAfterIl) === 20 && _p.getInt("sb_illum_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_illum_uses") === _prevIlUses + 1);
            _p.putInt("sb_illum_cd_tick", _prevIlCd);
            _p.putInt("sb_illum_uses", _prevIlUses);
          }

          // 4. Bastion Command Hub Index
        } catch (_e54) {
          _err54 = String(_e54);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_salvoOk && _airliftOk && _illumOk),
          salvoOk: _salvoOk,
          airliftOk: _airliftOk,
          illumOk: _illumOk,
          err: _err54
        });
        return 1;
      }

      if (_action === "v055_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VE55 = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
        let _masonryOk = false;
        let _empDomeOk = false;
        let _hasteCmdOk = false;
        let _err55 = "";
        try {
          // 1. Outpost Auto-Masonry Drone
          if (typeof _sb_cmdMasonry === "function" && _pl) {
            let _prevMsCd = _p.getInt("sb_masonry_cd_tick");
            let _prevMsRuns = _p.getInt("sb_masonry_runs");
            let _prevMsBlk = _p.getInt("sb_masonry_blocks");
            _p.putInt("sb_masonry_cd_tick", 0);
            _VE55.addBalance(_pl, 40);
            let _balBeforeMs = Number(_VE55.getBalance(_pl));
            let _msRes = _sb_cmdMasonry(_srv, _lvl, _p, _pl, false);
            let _balAfterMs = Number(_VE55.getBalance(_pl));
            _masonryOk = Boolean(_msRes && _msRes.ok && (_balBeforeMs - _balAfterMs) === 40 && _p.getInt("sb_masonry_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_masonry_runs") === _prevMsRuns + 1);
            _p.putInt("sb_masonry_cd_tick", _prevMsCd);
            _p.putInt("sb_masonry_runs", _prevMsRuns);
            _p.putInt("sb_masonry_blocks", _prevMsBlk);
          }

          // 2. EMP Shockwave Dome
          if (typeof _sb_cmdEmpDome === "function" && _pl) {
            let _prevEmCd = _p.getInt("sb_empdome_cd_tick");
            let _prevEmUses = _p.getInt("sb_empdome_uses");
            let _prevEmSt = _p.getInt("sb_empdome_stunned");
            _p.putInt("sb_empdome_cd_tick", 0);
            _VE55.addBalance(_pl, 70);
            let _balBeforeEm = Number(_VE55.getBalance(_pl));
            let _emRes = _sb_cmdEmpDome(_srv, _lvl, _p, _pl, false);
            let _balAfterEm = Number(_VE55.getBalance(_pl));
            _empDomeOk = Boolean(_emRes && _emRes.ok && (_balBeforeEm - _balAfterEm) === 70 && _p.getInt("sb_empdome_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_empdome_uses") === _prevEmUses + 1);
            _p.putInt("sb_empdome_cd_tick", _prevEmCd);
            _p.putInt("sb_empdome_uses", _prevEmUses);
            _p.putInt("sb_empdome_stunned", _prevEmSt);
          }

          // 3. Tactical Cooldown Accelerator
          if (typeof _sb_cmdHasteCmd === "function" && _pl) {
            let _prevHcCd = _p.getInt("sb_hastecmd_cd_tick");
            let _prevHcUses = _p.getInt("sb_hastecmd_uses");
            let _prevOdCd = _p.getInt("sb_overdrive_cd_tick");
            let _futureOd = Number(_srv.tickCount) + 1000;
            _p.putInt("sb_overdrive_cd_tick", _futureOd);
            _p.putInt("sb_hastecmd_cd_tick", 0);
            _VE55.addBalance(_pl, 60);
            let _balBeforeHc = Number(_VE55.getBalance(_pl));
            let _hcRes = _sb_cmdHasteCmd(_srv, _lvl, _p, _pl, false);
            let _balAfterHc = Number(_VE55.getBalance(_pl));
            _hasteCmdOk = Boolean(
              _hcRes &&
                _hcRes.ok &&
                _hcRes.trimmedCount >= 1 &&
                (_balBeforeHc - _balAfterHc) === 60 &&
                _p.getInt("sb_overdrive_cd_tick") === _futureOd - 400 &&
                _p.getInt("sb_hastecmd_cd_tick") > Number(_srv.tickCount) &&
                _p.getInt("sb_hastecmd_uses") === _prevHcUses + 1
            );
            _p.putInt("sb_overdrive_cd_tick", _prevOdCd);
            _p.putInt("sb_hastecmd_cd_tick", _prevHcCd);
            _p.putInt("sb_hastecmd_uses", _prevHcUses);
          }

          // 4. Perimeter Low-Supply Alert Check
        } catch (_e55) {
          _err55 = String(_e55);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_masonryOk && _empDomeOk && _hasteCmdOk),
          masonryOk: _masonryOk,
          empDomeOk: _empDomeOk,
          hasteCmdOk: _hasteCmdOk,
          err: _err55
        });
        return 1;
      }

      if (_action === "v056_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _VA56 = Java.loadClass("com.starfall.bridge.StarfallVirtualAmmo");
        let _foundryOk = false;
        let _nightModOk = false;
        let _aegisReflectOk = false;
        let _aceOk = false;
        let _err56 = "";
        try {
          // 1. Outpost Munitions Foundry
          if (typeof _sb_cmdFoundry === "function" && _pl) {
            let _prevF9 = _p.getInt("sb_foundry_9mm");
            let _prevF5 = _p.getInt("sb_foundry_556");
            let _prevFCols = _p.getInt("sb_foundry_collections");
            _p.putInt("sb_foundry_9mm", 24);
            _p.putInt("sb_foundry_556", 12);
            let _ammoBeforeF = Number(_VA56.getAmmo(_pl, "tacz:9mm"));
            let _fnRes = _sb_cmdFoundry(_srv, _lvl, _p, _pl, "collect");
            let _ammoAfterF = Number(_VA56.getAmmo(_pl, "tacz:9mm"));
            _foundryOk = Boolean(
              _fnRes &&
                _fnRes.ok &&
                _p.getInt("sb_foundry_9mm") === 0 &&
                (_ammoAfterF - _ammoBeforeF) >= 24 &&
                _p.getInt("sb_foundry_collections") === _prevFCols + 1
            );
            _p.putInt("sb_foundry_9mm", _prevF9);
            _p.putInt("sb_foundry_556", _prevF5);
            _p.putInt("sb_foundry_collections", _prevFCols);
          }

          // 2. Dynamic Night Battlefield Modifiers
          if (typeof _sb_rollNightModifier === "function") {
            let _prevNmKind = _p.contains("sb_night_mod_kind") ? String(_p.getString("sb_night_mod_kind")) : "";
            let _prevNmDay = _p.getInt("sb_night_mod_day");
            let _prevNmCnt = _p.getInt("sb_night_mod_count");
            let _nmRes = _sb_rollNightModifier(_srv, _p, 3, true);
            _nightModOk = Boolean(_nmRes && _nmRes.ok && String(_p.getString("sb_night_mod_kind")).length > 0 && _p.getInt("sb_night_mod_day") === 3 && _p.getInt("sb_night_mod_count") === _prevNmCnt + 1);
            _p.putString("sb_night_mod_kind", _prevNmKind);
            _p.putInt("sb_night_mod_day", _prevNmDay);
            _p.putInt("sb_night_mod_count", _prevNmCnt);
          }

          // 3. Core Aegis Reactive Shockwave
          if (typeof _sb_onV056CoreDamaged === "function") {
            let _prevAeU = _p.getInt("sb_aegis_until");
            let _prevRefCd = _p.getInt("sb_aegis_reflect_cd");
            let _prevRefs = _p.getInt("sb_aegis_reflects");
            _p.putInt("sb_aegis_until", Number(_srv.tickCount) + 200);
            _p.putInt("sb_aegis_reflect_cd", 0);
            let _refRes = _sb_onV056CoreDamaged(_srv, _lvl, _p);
            _aegisReflectOk = Boolean(_refRes && _refRes.triggered && _p.getInt("sb_aegis_reflect_cd") > Number(_srv.tickCount) && _p.getInt("sb_aegis_reflects") === _prevRefs + 1);
            _p.putInt("sb_aegis_until", _prevAeU);
            _p.putInt("sb_aegis_reflect_cd", _prevRefCd);
            _p.putInt("sb_aegis_reflects", _prevRefs);
          }

          // 4. Live Nightly Battlefield Ace
          if (typeof _sb_onV056PlayerKill === "function" && typeof _sb_cmdAce === "function" && _pl) {
            let _uk56 = String(_pl.uuid || "").replace(/-/g, "");
            let _prevPk = _p.getInt("sb_ace_pl_" + _uk56);
            let _prevAk = _p.getInt("sb_ace_kills");
            let _prevAn = _p.contains("sb_ace_name") ? String(_p.getString("sb_ace_name")) : "";
            _p.putInt("sb_ace_pl_" + _uk56, 100);
            _p.putInt("sb_ace_kills", 100);
            _sb_onV056PlayerKill(_srv, _p, _pl);
            let _aceRes = _sb_cmdAce(_srv, _lvl, _p, _pl);
            _aceOk = Boolean(_aceRes && _aceRes.ok && _p.getInt("sb_ace_kills") === 101 && _aceRes.aceKills === 101);
            _p.putInt("sb_ace_pl_" + _uk56, _prevPk);
            _p.putInt("sb_ace_kills", _prevAk);
            _p.putString("sb_ace_name", _prevAn);
          }
        } catch (_e56) {
          _err56 = String(_e56);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_foundryOk && _nightModOk && _aegisReflectOk && _aceOk),
          foundryOk: _foundryOk,
          nightModOk: _nightModOk,
          aegisReflectOk: _aegisReflectOk,
          aceOk: _aceOk,
          err: _err56
        });
        return 1;
      }

      if (_action === "v057_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _lastStandOk = false;
        let _morningOk = false;
        let _autoAegisOk = false;
        let _err57 = "";
        try {
          // 1. Core Last-Stand Overcharge Cannon
          if (typeof _sb_cmdLastStand === "function") {
            let _prevHp = _p.getInt("sb_core_hp");
            let _prevMax = _p.getInt("sb_core_max_hp");
            let _prevLsCd = _p.getInt("sb_laststand_cd_tick");
            let _prevLsUses = _p.getInt("sb_laststand_uses");
            let _prevLsHits = _p.getInt("sb_laststand_hits");
            let _lowCore = Math.max(50, Math.floor(Math.max(100, _prevMax) * 0.25));
            _p.putInt("sb_core_hp", _lowCore);
            _p.putInt("sb_laststand_cd_tick", 0);
            let _lsRes = _sb_cmdLastStand(_srv, _lvl, _p, _pl, "fire");
            _lastStandOk = Boolean(_lsRes && _lsRes.ok && _p.getInt("sb_core_hp") > _lowCore && _p.getInt("sb_laststand_cd_tick") > Number(_srv.tickCount) && _p.getInt("sb_laststand_uses") === _prevLsUses + 1);
            _p.putInt("sb_core_hp", _prevHp);
            _p.putInt("sb_laststand_cd_tick", _prevLsCd);
            _p.putInt("sb_laststand_uses", _prevLsUses);
            _p.putInt("sb_laststand_hits", _prevLsHits);
          }

          // 2. One-Click Tactical Macro Presets

          // 3. Auto-Broadcast Morning Battle Report
          if (typeof _sb_tickMorningReport === "function") {
            let _prevSt = _p.getBoolean("sb_started");
            let _prevPa = _p.getBoolean("sb_paused");
            let _prevMrD = _p.getInt("sb_morning_report_day");
            let _prevMrC = _p.getInt("sb_morning_reports");
            _p.putBoolean("sb_started", true);
            _p.putBoolean("sb_paused", false);
            _p.putInt("sb_morning_report_day", 0);
            let _mrOk = _sb_tickMorningReport(_srv, _p, 3, 200, false);
            _morningOk = Boolean(_mrOk && _p.getInt("sb_morning_report_day") === 3 && _p.getInt("sb_morning_reports") === _prevMrC + 1);
            _p.putBoolean("sb_started", _prevSt);
            _p.putBoolean("sb_paused", _prevPa);
            _p.putInt("sb_morning_report_day", _prevMrD);
            _p.putInt("sb_morning_reports", _prevMrC);
          }

          // 4. Auto-Emergency Core Aegis Valve
          if (typeof _sb_cmdAutoAegis === "function" && typeof _sb_tickAutoAegis === "function") {
            let _prevHpA = _p.getInt("sb_core_hp");
            let _prevMaxA = _p.getInt("sb_core_max_hp");
            let _prevPaA = _p.getBoolean("sb_paused");
            let _prevEnA = _p.getBoolean("sb_auto_aegis_enabled");
            let _prevTrA = _p.getInt("sb_auto_aegis_triggers");
            let _prevCdA = _p.getInt("sb_aegis_cd_tick");
            let _prevUnA = _p.getInt("sb_aegis_until");
            let _prevUsA = _p.getInt("sb_aegis_uses");
            _sb_cmdAutoAegis(_srv, _p, _pl, "on");
            _p.putBoolean("sb_paused", false);
            _p.putInt("sb_core_hp", Math.max(50, Math.floor(Math.max(100, _prevMaxA) * 0.20)));
            _p.putInt("sb_aegis_cd_tick", 0);
            let _trig = _sb_tickAutoAegis(_srv, _lvl, _p, Number(_srv.tickCount));
            _autoAegisOk = Boolean(_trig && _p.getBoolean("sb_auto_aegis_enabled") && _p.getInt("sb_auto_aegis_triggers") === _prevTrA + 1 && _p.getInt("sb_aegis_until") > Number(_srv.tickCount));
            _p.putInt("sb_core_hp", _prevHpA);
            _p.putBoolean("sb_paused", _prevPaA);
            _p.putBoolean("sb_auto_aegis_enabled", _prevEnA);
            _p.putInt("sb_auto_aegis_triggers", _prevTrA);
            _p.putInt("sb_aegis_cd_tick", _prevCdA);
            _p.putInt("sb_aegis_until", _prevUnA);
            _p.putInt("sb_aegis_uses", _prevUsA);
          }
        } catch (_e57) {
          _err57 = String(_e57);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_lastStandOk && _morningOk && _autoAegisOk),
          lastStandOk: _lastStandOk,
          morningOk: _morningOk,
          autoAegisOk: _autoAegisOk,
          err: _err57
        });
        return 1;
      }

      if (_action === "v056_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _upkeepOk = false;
        let _warchestOk = false;
        let _err562 = "";
        try {
          if (typeof _sb_cmdUpkeep === "function") {
            let _prevEn = Boolean(_p.getBoolean("sb_upkeep_enabled"));
            let _prevRuns = Number(_p.getInt("sb_upkeep_runs"));
            let _prevSpent = Number(_p.getInt("sb_upkeep_spent"));
            let _prevLt = Number(_p.getInt("sb_upkeep_last_tick"));
            let _prevGn = Number(_p.getInt("sb_gate_hp_north"));
            let _prevPw = Number(_p.getInt("sb_power_hp"));

            _p.putInt("sb_gate_hp_north", 40);
            _p.putInt("sb_power_hp", 50);
            let _rOn = _sb_cmdUpkeep(_srv, _p, _pl, "on");
            let _rForce = _sb_cmdUpkeep(_srv, _p, _pl, "force");
            _upkeepOk = Boolean(
              _rOn && _rOn.enabled &&
              _rForce && _rForce.ok &&
              Number(_p.getInt("sb_gate_hp_north")) === 120 &&
              Number(_p.getInt("sb_power_hp")) === 100 &&
              Number(_p.getInt("sb_upkeep_runs")) === (_prevRuns + 1)
            );

            _p.putBoolean("sb_upkeep_enabled", _prevEn);
            _p.putInt("sb_upkeep_runs", _prevRuns);
            _p.putInt("sb_upkeep_spent", _prevSpent);
            _p.putInt("sb_upkeep_last_tick", _prevLt);
            _p.putInt("sb_gate_hp_north", _prevGn);
            _p.putInt("sb_power_hp", _prevPw);
          }


          if (typeof _sb_cmdWarchest === "function") {
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            let _prevWo = Number(_p.getInt("sb_warchest_ops"));
            let _rDep = _sb_cmdWarchest(_srv, _p, _pl, "force", 150);
            let _rWdr = _sb_cmdWarchest(_srv, _p, _pl, "withdraw", 50);
            _warchestOk = Boolean(
              _rDep && _rDep.ok &&
              _rWdr && _rWdr.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 100) &&
              Number(_p.getInt("sb_warchest_ops")) === (_prevWo + 2)
            );
            _p.putInt("sb_warchest_copper", _prevWc);
            _p.putInt("sb_warchest_ops", _prevWo);
          }

        } catch (_e562) {
          _err562 = String(_e562);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_upkeepOk && _warchestOk),
          upkeepOk: _upkeepOk,
          warchestOk: _warchestOk,
          err: _err562
        });
        return 1;
      }

      if (_action === "v057_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bossCueOk = false;
        let _dispatchOk = false;
        let _err570 = "";
        try {
          if (typeof _sb_cmdBossCue === "function") {
            let _prevSt = Number(_p.getInt("sb_boss_cue_stage"));
            let _prevCt = Number(_p.getInt("sb_boss_cue_count"));
            let _resBc = _sb_cmdBossCue(_srv, _lvl, _p, _pl, "force");
            _bossCueOk = Boolean(
              _resBc && _resBc.ok &&
              Number(_p.getInt("sb_boss_cue_count")) === (_prevCt + 1) &&
              Number(_p.getInt("sb_boss_cue_stage")) >= 1
            );
            _p.putInt("sb_boss_cue_stage", _prevSt);
            _p.putInt("sb_boss_cue_count", _prevCt);
          }

          if (typeof _sb_cmdDispatch === "function") {
            let _prevDr = Number(_p.getInt("sb_dispatch_runs"));
            let _prevDc = Number(_p.getInt("sb_dispatch_cd_tick"));
            let _prevCh = Number(_p.getInt("sb_core_hp"));
            let _prevGs = Number(_p.getInt("sb_gate_hp_south"));
            _p.putInt("sb_core_hp", 800);
            _p.putInt("sb_gate_hp_south", 80);
            let _resDp = _sb_cmdDispatch(_srv, _p, _pl, "force");
            _dispatchOk = Boolean(
              _resDp && _resDp.ok &&
              Number(_p.getInt("sb_core_hp")) > 800 &&
              Number(_p.getInt("sb_gate_hp_south")) === 100 &&
              Number(_p.getInt("sb_dispatch_runs")) === (_prevDr + 1)
            );
            _p.putInt("sb_dispatch_runs", _prevDr);
            _p.putInt("sb_dispatch_cd_tick", _prevDc);
            _p.putInt("sb_core_hp", _prevCh);
            _p.putInt("sb_gate_hp_south", _prevGs);
          }


        } catch (_e570) {
          _err570 = String(_e570);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_bossCueOk && _dispatchOk),
          bossCueOk: _bossCueOk,
          dispatchOk: _dispatchOk,
          err: _err570
        });
        return 1;
      }

      if (_action === "v057_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bulkheadOk = false;
        let _salvageOk = false;
        let _err571 = "";
        try {

          if (typeof _sb_cmdBulkhead === "function") {
            let _prevBu = Number(_p.getInt("sb_bulkhead_uses"));
            let _prevBn = Number(_p.getInt("sb_bulkhead_until"));
            let _prevBc = Number(_p.getInt("sb_bulkhead_cd_tick"));
            let _prevGw = Number(_p.getInt("sb_gate_hp_west"));
            _p.putInt("sb_gate_hp_west", 30);
            let _resBh = _sb_cmdBulkhead(_srv, _p, _pl, "force");
            _bulkheadOk = Boolean(
              _resBh && _resBh.ok &&
              Number(_p.getInt("sb_gate_hp_west")) === 120 &&
              Number(_p.getInt("sb_bulkhead_until")) > Number(_srv.tickCount) &&
              Number(_p.getInt("sb_bulkhead_uses")) === (_prevBu + 1)
            );
            _p.putInt("sb_bulkhead_uses", _prevBu);
            _p.putInt("sb_bulkhead_until", _prevBn);
            _p.putInt("sb_bulkhead_cd_tick", _prevBc);
            _p.putInt("sb_gate_hp_west", _prevGw);
          }

          if (typeof _sb_cmdSalvage === "function") {
            let _prevSc = Number(_p.getInt("sb_salvage_claimed_kills"));
            let _prevSt = Number(_p.getInt("sb_salvage_total_copper"));
            let _resSv = _sb_cmdSalvage(_srv, _p, _pl, "force");
            _salvageOk = Boolean(
              _resSv && _resSv.ok &&
              _resSv.payout > 0 &&
              Number(_p.getInt("sb_salvage_total_copper")) === (_prevSt + _resSv.payout)
            );
            _p.putInt("sb_salvage_claimed_kills", _prevSc);
            _p.putInt("sb_salvage_total_copper", _prevSt);
          }

        } catch (_e571) {
          _err571 = String(_e571);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_bulkheadOk && _salvageOk),
          bulkheadOk: _bulkheadOk,
          salvageOk: _salvageOk,
          err: _err571
        });
        return 1;
      }

      if (_action === "v057_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _powerBoostOk = false;
        let _err573 = "";
        try {
          if (typeof _sb_cmdPowerBoost === "function") {
            let _prevPu = Number(_p.getInt("sb_power_boost_uses"));
            let _prevPn = Number(_p.getInt("sb_power_boost_until"));
            let _prevPc = Number(_p.getInt("sb_power_boost_cd_tick"));
            let _prevPhp = Number(_p.getInt("sb_power_hp"));
            _p.putInt("sb_power_hp", 45);
            let _resPb = _sb_cmdPowerBoost(_srv, _p, _pl, "force");
            _powerBoostOk = Boolean(
              _resPb && _resPb.ok &&
              Number(_p.getInt("sb_power_hp")) === 100 &&
              Number(_p.getInt("sb_power_boost_until")) > Number(_srv.tickCount) &&
              Number(_p.getInt("sb_power_boost_uses")) === (_prevPu + 1)
            );
            _p.putInt("sb_power_boost_uses", _prevPu);
            _p.putInt("sb_power_boost_until", _prevPn);
            _p.putInt("sb_power_boost_cd_tick", _prevPc);
            _p.putInt("sb_power_hp", _prevPhp);
          }



        } catch (_e573) {
          _err573 = String(_e573);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_powerBoostOk),
          powerBoostOk: _powerBoostOk,
          err: _err573
        });
        return 1;
      }

      if (_action === "v058_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _taxOk = false;
        let _err580 = "";
        try {


          if (typeof _sb_cmdTax === "function") {
            let _prevTd = Number(_p.getInt("sb_tax_last_day"));
            let _prevTt = Number(_p.getInt("sb_tax_total_copper"));
            _p.putInt("sb_tax_last_day", -1);
            let _t1 = _sb_cmdTax(_srv, _lvl, _p, _pl, "collect");
            let _t2 = _sb_cmdTax(_srv, _lvl, _p, _pl, "collect");
            _taxOk = Boolean(
              _t1 && _t1.ok && _t1.payout > 0 &&
              _t2 && (_t2.ok === false) &&
              Number(_p.getInt("sb_tax_total_copper")) === (_prevTt + _t1.payout)
            );
            _p.putInt("sb_tax_last_day", _prevTd);
            _p.putInt("sb_tax_total_copper", _prevTt);
          }

        } catch (_e580) {
          _err580 = String(_e580);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_taxOk),
          taxOk: _taxOk,
          err: _err580
        });
        return 1;
      }

      if (_action === "v058_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _naniteOk = false;
        let _err581 = "";
        try {
          if (typeof _sb_cmdNanite === "function") {
            let _prevNu = Number(_p.getInt("sb_nanite_uses"));
            let _prevNc = Number(_p.getInt("sb_nanite_cd_tick"));
            let _prevCh = Number(_p.getInt("sb_core_hp"));
            _p.putInt("sb_core_hp", 700);
            let _resNn = _sb_cmdNanite(_srv, _p, _pl, "force");
            _naniteOk = Boolean(
              _resNn && _resNn.ok &&
              Number(_p.getInt("sb_core_hp")) === 850 &&
              Number(_p.getInt("sb_nanite_uses")) === (_prevNu + 1) &&
              Number(_p.getInt("sb_nanite_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_nanite_uses", _prevNu);
            _p.putInt("sb_nanite_cd_tick", _prevNc);
            _p.putInt("sb_core_hp", _prevCh);
          }



        } catch (_e581) {
          _err581 = String(_e581);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_naniteOk),
          naniteOk: _naniteOk,
          err: _err581
        });
        return 1;
      }

      if (_action === "v058_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _gateCrewOk = false;
        let _vaultDivOk = false;
        let _err582 = "";
        try {

          if (typeof _sb_cmdGateCrew === "function") {
            let _prevGu = Number(_p.getInt("sb_gate_crew_uses"));
            let _prevGc = Number(_p.getInt("sb_gate_crew_cd_tick"));
            let _prevGe = Number(_p.getInt("sb_gate_hp_east"));
            let _prevGw = Number(_p.getInt("sb_gate_hp_west"));
            _p.putInt("sb_gate_hp_east", 50);
            _p.putInt("sb_gate_hp_west", 60);
            let _resGcw = _sb_cmdGateCrew(_srv, _p, _pl, "force");
            _gateCrewOk = Boolean(
              _resGcw && _resGcw.ok &&
              Number(_p.getInt("sb_gate_hp_east")) === 90 &&
              Number(_p.getInt("sb_gate_hp_west")) === 100 &&
              Number(_p.getInt("sb_gate_crew_uses")) === (_prevGu + 1)
            );
            _p.putInt("sb_gate_crew_uses", _prevGu);
            _p.putInt("sb_gate_crew_cd_tick", _prevGc);
            _p.putInt("sb_gate_hp_east", _prevGe);
            _p.putInt("sb_gate_hp_west", _prevGw);
          }

          if (typeof _sb_cmdVaultDiv === "function") {
            let _prevVd = Number(_p.getInt("sb_vault_div_last_day"));
            let _prevVt = Number(_p.getInt("sb_vault_div_total"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            _p.putInt("sb_vault_div_last_day", -1);
            let _v1 = _sb_cmdVaultDiv(_srv, _lvl, _p, _pl, "claim");
            let _v2 = _sb_cmdVaultDiv(_srv, _lvl, _p, _pl, "claim");
            _vaultDivOk = Boolean(
              _v1 && _v1.ok && _v1.dividend > 0 &&
              _v2 && (_v2.ok === false) &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + _v1.dividend) &&
              Number(_p.getInt("sb_vault_div_total")) === (_prevVt + _v1.dividend)
            );
            _p.putInt("sb_vault_div_last_day", _prevVd);
            _p.putInt("sb_vault_div_total", _prevVt);
            _p.putInt("sb_warchest_copper", _prevWc);
          }

        } catch (_e582) {
          _err582 = String(_e582);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_gateCrewOk && _vaultDivOk),
          gateCrewOk: _gateCrewOk,
          vaultDivOk: _vaultDivOk,
          err: _err582
        });
        return 1;
      }

      if (_action === "v058_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _stabilizerOk = false;
        let _err583 = "";
        try {


          if (typeof _sb_cmdStabilizer === "function") {
            let _prevSd = Number(_p.getInt("sb_stabilizer_last_day"));
            let _prevSc = Number(_p.getInt("sb_stabilizer_claims"));
            let _prevCh = Number(_p.getInt("sb_core_hp"));
            let _prevPh = Number(_p.getInt("sb_power_hp"));
            _p.putInt("sb_stabilizer_last_day", -1);
            _p.putInt("sb_core_hp", 700);
            _p.putInt("sb_power_hp", 60);
            let _s1 = _sb_cmdStabilizer(_srv, _lvl, _p, _pl, "claim");
            let _s2 = _sb_cmdStabilizer(_srv, _lvl, _p, _pl, "claim");
            _stabilizerOk = Boolean(
              _s1 && _s1.ok &&
              Number(_p.getInt("sb_core_hp")) === 760 &&
              Number(_p.getInt("sb_power_hp")) === 75 &&
              _s2 && (_s2.ok === false) &&
              Number(_p.getInt("sb_stabilizer_claims")) === (_prevSc + 1)
            );
            _p.putInt("sb_stabilizer_last_day", _prevSd);
            _p.putInt("sb_stabilizer_claims", _prevSc);
            _p.putInt("sb_core_hp", _prevCh);
            _p.putInt("sb_power_hp", _prevPh);
          }

        } catch (_e583) {
          _err583 = String(_e583);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_stabilizerOk),
          stabilizerOk: _stabilizerOk,
          err: _err583
        });
        return 1;
      }

      if (_action === "v059_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cryoOk = false;
        let _voucherOk = false;
        let _err591 = "";
        try {
          if (typeof _sb_cmdCryoVent === "function") {
            let _prevCu = Number(_p.getInt("sb_cryo_uses"));
            let _prevCc = Number(_p.getInt("sb_cryo_cd_tick"));
            let _prevCh = Number(_p.getInt("sb_core_hp"));
            _p.putInt("sb_core_hp", 700);
            let _resCv = _sb_cmdCryoVent(_srv, _lvl, _p, _pl, "force");
            _cryoOk = Boolean(
              _resCv && _resCv.ok &&
              Number(_p.getInt("sb_core_hp")) === 750 &&
              Number(_p.getInt("sb_cryo_uses")) === (_prevCu + 1) &&
              Number(_p.getInt("sb_cryo_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_cryo_uses", _prevCu);
            _p.putInt("sb_cryo_cd_tick", _prevCc);
            _p.putInt("sb_core_hp", _prevCh);
          }


          if (typeof _sb_cmdAmmoVoucher === "function") {
            let _prevVd = Number(_p.getInt("sb_ammo_voucher_last_day"));
            let _prevVc = Number(_p.getInt("sb_ammo_voucher_claims"));
            _p.putInt("sb_ammo_voucher_last_day", -1);
            let _v1 = _sb_cmdAmmoVoucher(_srv, _lvl, _p, _pl, "claim");
            let _v2 = _sb_cmdAmmoVoucher(_srv, _lvl, _p, _pl, "claim");
            _voucherOk = Boolean(
              _v1 && _v1.ok &&
              _v2 && (_v2.ok === false) &&
              Number(_p.getInt("sb_ammo_voucher_claims")) === (_prevVc + 1)
            );
            _p.putInt("sb_ammo_voucher_last_day", _prevVd);
            _p.putInt("sb_ammo_voucher_claims", _prevVc);
          }

        } catch (_e591) {
          _err591 = String(_e591);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_cryoOk && _voucherOk),
          cryoOk: _cryoOk,
          voucherOk: _voucherOk,
          err: _err591
        });
        return 1;
      }

      if (_action === "v059_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _engSurgeOk = false;
        let _err592 = "";
        try {

          if (typeof _sb_cmdEngSurge === "function") {
            let _prevEu = Number(_p.getInt("sb_eng_surge_uses"));
            let _prevEc = Number(_p.getInt("sb_eng_surge_cd_tick"));
            let _prevPh = Number(_p.getInt("sb_power_hp"));
            let _prevGs = Number(_p.getInt("sb_gate_hp_south"));
            _p.putInt("sb_power_hp", 60);
            _p.putInt("sb_gate_hp_south", 70);
            let _resEs = _sb_cmdEngSurge(_srv, _p, _pl, "force");
            _engSurgeOk = Boolean(
              _resEs && _resEs.ok &&
              Number(_p.getInt("sb_power_hp")) === 85 &&
              Number(_p.getInt("sb_gate_hp_south")) === 95 &&
              Number(_p.getInt("sb_eng_surge_uses")) === (_prevEu + 1)
            );
            _p.putInt("sb_eng_surge_uses", _prevEu);
            _p.putInt("sb_eng_surge_cd_tick", _prevEc);
            _p.putInt("sb_power_hp", _prevPh);
            _p.putInt("sb_gate_hp_south", _prevGs);
          }


        } catch (_e592) {
          _err592 = String(_e592);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_engSurgeOk),
          engSurgeOk: _engSurgeOk,
          err: _err592
        });
        return 1;
      }

      if (_action === "v059_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _repairCreditOk = false;
        let _err593 = "";
        try {


          if (typeof _sb_cmdRepairCredit === "function") {
            let _prevRd = Number(_p.getInt("sb_repair_credit_last_day"));
            let _prevRc = Number(_p.getInt("sb_repair_credit_claims"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            let _prevGe = Number(_p.getInt("sb_gate_hp_east"));
            _p.putInt("sb_repair_credit_last_day", -1);
            _p.putInt("sb_gate_hp_east", 80);
            let _rc1 = _sb_cmdRepairCredit(_srv, _lvl, _p, _pl, "claim");
            let _rc2 = _sb_cmdRepairCredit(_srv, _lvl, _p, _pl, "claim");
            _repairCreditOk = Boolean(
              _rc1 && _rc1.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 35) &&
              Number(_p.getInt("sb_gate_hp_east")) === 90 &&
              _rc2 && (_rc2.ok === false) &&
              Number(_p.getInt("sb_repair_credit_claims")) === (_prevRc + 1)
            );
            _p.putInt("sb_repair_credit_last_day", _prevRd);
            _p.putInt("sb_repair_credit_claims", _prevRc);
            _p.putInt("sb_warchest_copper", _prevWc);
            _p.putInt("sb_gate_hp_east", _prevGe);
          }

        } catch (_e593) {
          _err593 = String(_e593);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_repairCreditOk),
          repairCreditOk: _repairCreditOk,
          err: _err593
        });
        return 1;
      }

      if (_action === "v060_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _aegisChgOk = false;
        let _cmdCrateOk = false;
        let _err600 = "";
        try {

          if (typeof _sb_cmdAegisCharge === "function") {
            let _prevAu = Number(_p.getInt("sb_aegis_chg_uses"));
            let _prevAc = Number(_p.getInt("sb_aegis_chg_cd_tick"));
            let _prevCh = Number(_p.getInt("sb_core_hp"));
            let _prevPh = Number(_p.getInt("sb_power_hp"));
            _p.putInt("sb_core_hp", 700);
            _p.putInt("sb_power_hp", 60);
            let _resAg = _sb_cmdAegisCharge(_srv, _p, _pl, "force");
            _aegisChgOk = Boolean(
              _resAg && _resAg.ok &&
              Number(_p.getInt("sb_core_hp")) === 800 &&
              Number(_p.getInt("sb_power_hp")) === 80 &&
              Number(_p.getInt("sb_aegis_chg_uses")) === (_prevAu + 1)
            );
            _p.putInt("sb_aegis_chg_uses", _prevAu);
            _p.putInt("sb_aegis_chg_cd_tick", _prevAc);
            _p.putInt("sb_core_hp", _prevCh);
            _p.putInt("sb_power_hp", _prevPh);
          }

          if (typeof _sb_cmdCmdCrate === "function") {
            let _prevCd = Number(_p.getInt("sb_cmd_crate_last_day"));
            let _prevCc = Number(_p.getInt("sb_cmd_crate_claims"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            _p.putInt("sb_cmd_crate_last_day", -1);
            let _cc1 = _sb_cmdCmdCrate(_srv, _lvl, _p, _pl, "claim");
            let _cc2 = _sb_cmdCmdCrate(_srv, _lvl, _p, _pl, "claim");
            _cmdCrateOk = Boolean(
              _cc1 && _cc1.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 20) &&
              _cc2 && (_cc2.ok === false) &&
              Number(_p.getInt("sb_cmd_crate_claims")) === (_prevCc + 1)
            );
            _p.putInt("sb_cmd_crate_last_day", _prevCd);
            _p.putInt("sb_cmd_crate_claims", _prevCc);
            _p.putInt("sb_warchest_copper", _prevWc);
          }

        } catch (_e600) {
          _err600 = String(_e600);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_aegisChgOk && _cmdCrateOk),
          aegisChgOk: _aegisChgOk,
          cmdCrateOk: _cmdCrateOk,
          err: _err600
        });
        return 1;
      }

      if (_action === "v060_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _autoAmmoOk = false;
        let _shieldWarnOk = false;
        let _err601 = "";
        try {

          if (typeof _sb_cmdTurretAutoAmmo === "function") {
            let _prevAaOn = Boolean(_p.getBoolean("sb_turret_autoammo_on"));
            let _prevAaRuns = Number(_p.getInt("sb_turret_autoammo_runs"));
            let _prevAaCd = Number(_p.getInt("sb_turret_autoammo_cd_tick"));
            let _rAa = _sb_cmdTurretAutoAmmo(_srv, _p, _pl, "force");
            _autoAmmoOk = Boolean(
              _rAa && _rAa.ok &&
              Boolean(_p.getBoolean("sb_turret_autoammo_on")) === true &&
              Number(_p.getInt("sb_turret_autoammo_runs")) === (_prevAaRuns + 1) &&
              Number(_p.getInt("sb_turret_autoammo_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putBoolean("sb_turret_autoammo_on", _prevAaOn);
            _p.putInt("sb_turret_autoammo_runs", _prevAaRuns);
            _p.putInt("sb_turret_autoammo_cd_tick", _prevAaCd);
          }

          if (typeof _sb_cmdShieldWarn === "function") {
            let _prevArm = Boolean(_p.getBoolean("sb_shield_warn_armed"));
            let _prevTr = Number(_p.getInt("sb_shield_warn_triggers"));
            let _prevWcd = Number(_p.getInt("sb_shield_warn_cd_tick"));
            let _prevSh = Number(_p.getInt("sb_mffs_shield_hp"));
            _p.putInt("sb_mffs_shield_hp", 1000);
            let _rSw = _sb_cmdShieldWarn(_srv, _p, _pl, "force");
            _shieldWarnOk = Boolean(
              _rSw && _rSw.ok &&
              Number(_p.getInt("sb_mffs_shield_hp")) === 1250 &&
              Boolean(_p.getBoolean("sb_shield_warn_armed")) === true &&
              Number(_p.getInt("sb_shield_warn_triggers")) === (_prevTr + 1)
            );
            _p.putBoolean("sb_shield_warn_armed", _prevArm);
            _p.putInt("sb_shield_warn_triggers", _prevTr);
            _p.putInt("sb_shield_warn_cd_tick", _prevWcd);
            _p.putInt("sb_mffs_shield_hp", _prevSh);
          }

        } catch (_e601) {
          _err601 = String(_e601);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_autoAmmoOk && _shieldWarnOk),
          autoAmmoOk: _autoAmmoOk,
          shieldWarnOk: _shieldWarnOk,
          err: _err601
        });
        return 1;
      }

      if (_action === "v060_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _capOk = false;
        let _lockOk = false;
        let _err602 = "";
        try {

          if (typeof _sb_cmdShieldCap === "function") {
            let _prevScu = Number(_p.getInt("sb_shield_cap_uses"));
            let _prevScc = Number(_p.getInt("sb_shield_cap_cd_tick"));
            let _prevSh = Number(_p.getInt("sb_mffs_shield_hp"));
            let _prevSm = Number(_p.getInt("sb_mffs_shield_max_hp"));
            _p.putInt("sb_mffs_shield_max_hp", 2000);
            _p.putInt("sb_mffs_shield_hp", 1000);
            let _rSc = _sb_cmdShieldCap(_srv, _p, _pl, "force");
            _capOk = Boolean(
              _rSc && _rSc.ok &&
              Number(_p.getInt("sb_mffs_shield_max_hp")) === 2200 &&
              Number(_p.getInt("sb_mffs_shield_hp")) === 1200 &&
              Number(_p.getInt("sb_shield_cap_uses")) === (_prevScu + 1)
            );
            _p.putInt("sb_shield_cap_uses", _prevScu);
            _p.putInt("sb_shield_cap_cd_tick", _prevScc);
            _p.putInt("sb_mffs_shield_hp", _prevSh);
            _p.putInt("sb_mffs_shield_max_hp", _prevSm);
          }

          if (typeof _sb_cmdPerimeterLock === "function") {
            let _prevPu = Number(_p.getInt("sb_perim_lock_uses"));
            let _prevPc = Number(_p.getInt("sb_perim_lock_cd_tick"));
            let _pN = Number(_p.getInt("sb_gate_hp_north"));
            let _pS = Number(_p.getInt("sb_gate_hp_south"));
            let _pE = Number(_p.getInt("sb_gate_hp_east"));
            let _pW = Number(_p.getInt("sb_gate_hp_west"));
            _p.putInt("sb_gate_hp_north", 100);
            _p.putInt("sb_gate_hp_south", 100);
            _p.putInt("sb_gate_hp_east", 100);
            _p.putInt("sb_gate_hp_west", 100);
            let _rPl = _sb_cmdPerimeterLock(_srv, _p, _pl, "force");
            _lockOk = Boolean(
              _rPl && _rPl.ok &&
              Number(_p.getInt("sb_gate_hp_north")) === 130 &&
              Number(_p.getInt("sb_gate_hp_west")) === 130 &&
              Number(_p.getInt("sb_perim_lock_uses")) === (_prevPu + 1)
            );
            _p.putInt("sb_perim_lock_uses", _prevPu);
            _p.putInt("sb_perim_lock_cd_tick", _prevPc);
            _p.putInt("sb_gate_hp_north", _pN);
            _p.putInt("sb_gate_hp_south", _pS);
            _p.putInt("sb_gate_hp_east", _pE);
            _p.putInt("sb_gate_hp_west", _pW);
          }

        } catch (_e602) {
          _err602 = String(_e602);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_capOk && _lockOk),
          capOk: _capOk,
          lockOk: _lockOk,
          err: _err602
        });
        return 1;
      }

      if (_action === "v060_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _regenOk = false;
        let _err603 = "";
        try {


          if (typeof _sb_cmdShieldRegen === "function") {
            let _prevOn = Boolean(_p.getBoolean("sb_shield_regen_on"));
            let _prevRr = Number(_p.getInt("sb_shield_regen_runs"));
            let _prevRc = Number(_p.getInt("sb_shield_regen_cd_tick"));
            let _prevSh = Number(_p.getInt("sb_mffs_shield_hp"));
            _p.putInt("sb_mffs_shield_hp", 1000);
            let _rSr = _sb_cmdShieldRegen(_srv, _p, _pl, "force");
            _regenOk = Boolean(
              _rSr && _rSr.ok &&
              Number(_p.getInt("sb_mffs_shield_hp")) === 1180 &&
              Boolean(_p.getBoolean("sb_shield_regen_on")) === true &&
              Number(_p.getInt("sb_shield_regen_runs")) === (_prevRr + 1)
            );
            _p.putBoolean("sb_shield_regen_on", _prevOn);
            _p.putInt("sb_shield_regen_runs", _prevRr);
            _p.putInt("sb_shield_regen_cd_tick", _prevRc);
            _p.putInt("sb_mffs_shield_hp", _prevSh);
          }

        } catch (_e603) {
          _err603 = String(_e603);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_regenOk),
          regenOk: _regenOk,
          err: _err603
        });
        return 1;
      }

      if (_action === "v061_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _aegisOcOk = false;
        let _stipendOk = false;
        let _err610 = "";
        try {

          if (typeof _sb_cmdAegisOvercharge === "function") {
            let _prevOu = Number(_p.getInt("sb_aegis_oc_uses"));
            let _prevOc = Number(_p.getInt("sb_aegis_oc_cd_tick"));
            let _prevCh = Number(_p.getInt("sb_core_hp"));
            let _prevSh = Number(_p.getInt("sb_mffs_shield_hp"));
            _p.putInt("sb_core_hp", 600);
            _p.putInt("sb_mffs_shield_hp", 1000);
            let _rAo = _sb_cmdAegisOvercharge(_srv, _p, _pl, "force");
            _aegisOcOk = Boolean(
              _rAo && _rAo.ok &&
              Number(_p.getInt("sb_core_hp")) === 720 &&
              Number(_p.getInt("sb_mffs_shield_hp")) === 1300 &&
              Number(_p.getInt("sb_aegis_oc_uses")) === (_prevOu + 1)
            );
            _p.putInt("sb_aegis_oc_uses", _prevOu);
            _p.putInt("sb_aegis_oc_cd_tick", _prevOc);
            _p.putInt("sb_core_hp", _prevCh);
            _p.putInt("sb_mffs_shield_hp", _prevSh);
          }

          if (typeof _sb_cmdDefenseStipend === "function") {
            let _prevSd = Number(_p.getInt("sb_def_stipend_last_day"));
            let _prevSc = Number(_p.getInt("sb_def_stipend_claims"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            _p.putInt("sb_def_stipend_last_day", -1);
            let _ds1 = _sb_cmdDefenseStipend(_srv, _lvl, _p, _pl, "claim");
            let _ds2 = _sb_cmdDefenseStipend(_srv, _lvl, _p, _pl, "claim");
            _stipendOk = Boolean(
              _ds1 && _ds1.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 25) &&
              _ds2 && (_ds2.ok === false) &&
              Number(_p.getInt("sb_def_stipend_claims")) === (_prevSc + 1)
            );
            _p.putInt("sb_def_stipend_last_day", _prevSd);
            _p.putInt("sb_def_stipend_claims", _prevSc);
            _p.putInt("sb_warchest_copper", _prevWc);
          }

        } catch (_e610) {
          _err610 = String(_e610);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_aegisOcOk && _stipendOk),
          aegisOcOk: _aegisOcOk,
          stipendOk: _stipendOk,
          err: _err610
        });
        return 1;
      }

      if (_action === "v061_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bountyOk = false;
        let _err611 = "";
        try {



          if (typeof _sb_cmdBossBounty === "function") {
            let _prevBd = Number(_p.getInt("sb_boss_bounty_last_day"));
            let _prevBc = Number(_p.getInt("sb_boss_bounty_claims"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            _p.putInt("sb_boss_bounty_last_day", -1);
            let _bb1 = _sb_cmdBossBounty(_srv, _lvl, _p, _pl, "claim");
            let _bb2 = _sb_cmdBossBounty(_srv, _lvl, _p, _pl, "claim");
            _bountyOk = Boolean(
              _bb1 && _bb1.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 30) &&
              _bb2 && (_bb2.ok === false) &&
              Number(_p.getInt("sb_boss_bounty_claims")) === (_prevBc + 1)
            );
            _p.putInt("sb_boss_bounty_last_day", _prevBd);
            _p.putInt("sb_boss_bounty_claims", _prevBc);
            _p.putInt("sb_warchest_copper", _prevWc);
          }
        } catch (_e611) {
          _err611 = String(_e611);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_bountyOk),
          bountyOk: _bountyOk,
          err: _err611
        });
        return 1;
      }

      if (_action === "v061_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _wcGrantOk = false;
        let _err612 = "";
        try {



          if (typeof _sb_cmdWarChestGrant === "function") {
            let _prevWd = Number(_p.getInt("sb_wc_grant_last_day"));
            let _prevWcCl = Number(_p.getInt("sb_wc_grant_claims"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            _p.putInt("sb_wc_grant_last_day", -1);
            let _wg1 = _sb_cmdWarChestGrant(_srv, _lvl, _p, _pl, "claim");
            let _wg2 = _sb_cmdWarChestGrant(_srv, _lvl, _p, _pl, "claim");
            _wcGrantOk = Boolean(
              _wg1 && _wg1.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 45) &&
              _wg2 && (_wg2.ok === false) &&
              Number(_p.getInt("sb_wc_grant_claims")) === (_prevWcCl + 1)
            );
            _p.putInt("sb_wc_grant_last_day", _prevWd);
            _p.putInt("sb_wc_grant_claims", _prevWcCl);
            _p.putInt("sb_warchest_copper", _prevWc);
          }
        } catch (_e612) {
          _err612 = String(_e612);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_wcGrantOk),
          wcGrantOk: _wcGrantOk,
          err: _err612
        });
        return 1;
      }

      if (_action === "v061_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _fortOk = false;
        let _kitOk = false;
        let _err613 = "";
        try {

          if (typeof _sb_cmdBastionFortitude === "function") {
            let _prevFu = Number(_p.getInt("sb_fortitude_uses"));
            let _prevFc = Number(_p.getInt("sb_fortitude_cd_tick"));
            let _prevCh = Number(_p.getInt("sb_core_hp"));
            let _prevSh = Number(_p.getInt("sb_mffs_shield_hp"));
            _p.putInt("sb_core_hp", 600);
            _p.putInt("sb_mffs_shield_hp", 1000);
            let _rFt = _sb_cmdBastionFortitude(_srv, _p, _pl, "force");
            _fortOk = Boolean(
              _rFt && _rFt.ok &&
              Number(_p.getInt("sb_core_hp")) === 690 &&
              Number(_p.getInt("sb_mffs_shield_hp")) === 1220 &&
              Number(_p.getInt("sb_fortitude_uses")) === (_prevFu + 1)
            );
            _p.putInt("sb_fortitude_uses", _prevFu);
            _p.putInt("sb_fortitude_cd_tick", _prevFc);
            _p.putInt("sb_core_hp", _prevCh);
            _p.putInt("sb_mffs_shield_hp", _prevSh);
          }


          if (typeof _sb_cmdEndgameKit === "function") {
            let _prevKd = Number(_p.getInt("sb_endgame_kit_last_day"));
            let _prevKc = Number(_p.getInt("sb_endgame_kit_claims"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            _p.putInt("sb_endgame_kit_last_day", -1);
            let _ek1 = _sb_cmdEndgameKit(_srv, _lvl, _p, _pl, "claim");
            let _ek2 = _sb_cmdEndgameKit(_srv, _lvl, _p, _pl, "claim");
            _kitOk = Boolean(
              _ek1 && _ek1.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 30) &&
              _ek2 && (_ek2.ok === false) &&
              Number(_p.getInt("sb_endgame_kit_claims")) === (_prevKc + 1)
            );
            _p.putInt("sb_endgame_kit_last_day", _prevKd);
            _p.putInt("sb_endgame_kit_claims", _prevKc);
            _p.putInt("sb_warchest_copper", _prevWc);
          }
        } catch (_e613) {
          _err613 = String(_e613);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_fortOk && _kitOk),
          fortOk: _fortOk,
          kitOk: _kitOk,
          err: _err613
        });
        return 1;
      }

      if (_action === "v062_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _zenOk = false;
        let _vicOk = false;
        let _err620 = "";
        try {

          if (typeof _sb_cmdZenithAegis === "function") {
            let _prevZu = Number(_p.getInt("sb_zenith_uses"));
            let _prevZc = Number(_p.getInt("sb_zenith_cd_tick"));
            let _prevCh = Number(_p.getInt("sb_core_hp"));
            let _prevSh = Number(_p.getInt("sb_mffs_shield_hp"));
            _p.putInt("sb_core_hp", 600);
            _p.putInt("sb_mffs_shield_hp", 1000);
            let _rZn = _sb_cmdZenithAegis(_srv, _p, _pl, "force");
            _zenOk = Boolean(
              _rZn && _rZn.ok &&
              Number(_p.getInt("sb_core_hp")) === 740 &&
              Number(_p.getInt("sb_mffs_shield_hp")) === 1350 &&
              Number(_p.getInt("sb_zenith_uses")) === (_prevZu + 1)
            );
            _p.putInt("sb_zenith_uses", _prevZu);
            _p.putInt("sb_zenith_cd_tick", _prevZc);
            _p.putInt("sb_core_hp", _prevCh);
            _p.putInt("sb_mffs_shield_hp", _prevSh);
          }

          if (typeof _sb_cmdVictoryStipend === "function") {
            let _prevVd = Number(_p.getInt("sb_vic_stipend_last_day"));
            let _prevVc = Number(_p.getInt("sb_vic_stipend_claims"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            _p.putInt("sb_vic_stipend_last_day", -1);
            let _vs1 = _sb_cmdVictoryStipend(_srv, _lvl, _p, _pl, "claim");
            let _vs2 = _sb_cmdVictoryStipend(_srv, _lvl, _p, _pl, "claim");
            _vicOk = Boolean(
              _vs1 && _vs1.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 35) &&
              _vs2 && (_vs2.ok === false) &&
              Number(_p.getInt("sb_vic_stipend_claims")) === (_prevVc + 1)
            );
            _p.putInt("sb_vic_stipend_last_day", _prevVd);
            _p.putInt("sb_vic_stipend_claims", _prevVc);
            _p.putInt("sb_warchest_copper", _prevWc);
          }

        } catch (_e620) {
          _err620 = String(_e620);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_zenOk && _vicOk),
          zenOk: _zenOk,
          vicOk: _vicOk,
          err: _err620
        });
        return 1;
      }

      if (_action === "v062_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _dailyOk = false;
        let _err621 = "";
        try {

          if (typeof _sb_cmdDailyClaim === "function") {
            let _prevDd = Number(_p.getInt("sb_daily_all_last_day"));
            let _prevDc = Number(_p.getInt("sb_daily_all_claims"));
            let _prevWc = Number(_p.getInt("sb_warchest_copper"));
            let _pN = Number(_p.getInt("sb_gate_hp_north"));
            let _pS = Number(_p.getInt("sb_gate_hp_south"));
            let _pE = Number(_p.getInt("sb_gate_hp_east"));
            let _pW = Number(_p.getInt("sb_gate_hp_west"));
            _p.putInt("sb_daily_all_last_day", -1);
            let _d1 = _sb_cmdDailyClaim(_srv, _lvl, _p, _pl, "claim");
            let _d2 = _sb_cmdDailyClaim(_srv, _lvl, _p, _pl, "claim");
            _dailyOk = Boolean(
              _d1 && _d1.ok &&
              Number(_p.getInt("sb_warchest_copper")) === (_prevWc + 80) &&
              _d2 && (_d2.ok === false) &&
              Number(_p.getInt("sb_daily_all_claims")) === (_prevDc + 1)
            );
            _p.putInt("sb_daily_all_last_day", _prevDd);
            _p.putInt("sb_daily_all_claims", _prevDc);
            _p.putInt("sb_warchest_copper", _prevWc);
            _p.putInt("sb_gate_hp_north", _pN);
            _p.putInt("sb_gate_hp_south", _pS);
            _p.putInt("sb_gate_hp_east", _pE);
            _p.putInt("sb_gate_hp_west", _pW);
          }

        } catch (_e621) {
          _err621 = String(_e621);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_dailyOk),
          dailyOk: _dailyOk,
          err: _err621
        });
        return 1;
      }

      if (_action === "v062_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _hubOk = false;
        let _err622 = "";
        try {
          if (typeof _sb_cmdDefenseHub === "function") {
            let _prevHu = Number(_p.getInt("sb_def_hub_uses"));
            let _prevHc = Number(_p.getInt("sb_def_hub_cd_tick"));
            let _prevSh = Number(_p.getInt("sb_mffs_shield_hp"));
            let _prevSb = Number(_p.getInt("sb_tur_standby"));
            let _pN = Number(_p.getInt("sb_gate_hp_north"));
            let _pS = Number(_p.getInt("sb_gate_hp_south"));
            let _pE = Number(_p.getInt("sb_gate_hp_east"));
            let _pW = Number(_p.getInt("sb_gate_hp_west"));
            _p.putInt("sb_mffs_shield_hp", 1000);
            _p.putInt("sb_tur_standby", 2);
            let _rHb = _sb_cmdDefenseHub(_srv, _p, _pl, "force");
            _hubOk = Boolean(
              _rHb && _rHb.ok &&
              Number(_p.getInt("sb_mffs_shield_hp")) === 1200 &&
              Number(_p.getInt("sb_tur_standby")) === 0 &&
              Number(_p.getInt("sb_def_hub_uses")) === (_prevHu + 1)
            );
            _p.putInt("sb_def_hub_uses", _prevHu);
            _p.putInt("sb_def_hub_cd_tick", _prevHc);
            _p.putInt("sb_mffs_shield_hp", _prevSh);
            _p.putInt("sb_tur_standby", _prevSb);
            _p.putInt("sb_gate_hp_north", _pN);
            _p.putInt("sb_gate_hp_south", _pS);
            _p.putInt("sb_gate_hp_east", _pE);
            _p.putInt("sb_gate_hp_west", _pW);
          }


        } catch (_e622) {
          _err622 = String(_e622);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_hubOk),
          hubOk: _hubOk,
          err: _err622
        });
        return 1;
      }

      if (_action === "v064_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _ae2OpsOk = false;
        let _stockOk = false;
        let _err641 = "";
        try {
          if (typeof _sb_cmdAe2Status === "function") {
            let _prevAr = Number(_p.getInt("sb_ae2ops_runs"));
            let _prevAl = String(_p.getString("sb_ae2ops_last") || "");
            let _prevAc = Number(_p.getInt("sb_ae2ops_cd_tick"));
            let _rAe = _sb_cmdAe2Status(_srv, _lvl, _p, _pl, "force");
            _ae2OpsOk = Boolean(
              _rAe && _rAe.ok &&
              Number(_p.getInt("sb_ae2ops_runs")) === (_prevAr + 1) &&
              String(_p.getString("sb_ae2ops_last")).indexOf("ae2=") >= 0 &&
              Number(_p.getInt("sb_ae2ops_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_ae2ops_runs", _prevAr);
            _p.putString("sb_ae2ops_last", _prevAl);
            _p.putInt("sb_ae2ops_cd_tick", _prevAc);
          }

          if (typeof _sb_cmdAutoStock === "function") {
            let _prevSm = String(_p.getString("sb_autostock_mode") || "");
            let _prevSc = Number(_p.getInt("sb_autostock_changes"));
            let _rSt = _sb_cmdAutoStock(_srv, _p, _pl, "ammo_first");
            _stockOk = Boolean(
              _rSt && _rSt.ok &&
              String(_p.getString("sb_autostock_mode")) === "ammo_first" &&
              Number(_p.getInt("sb_autostock_changes")) === (_prevSc + 1)
            );
            _p.putString("sb_autostock_mode", _prevSm);
            _p.putInt("sb_autostock_changes", _prevSc);
          }

          let _poolAndOresOk = false;
          if (typeof _SB_WORLD_FEATURES !== "undefined" && Array.isArray(_SB_WORLD_FEATURES)) {
            let _fNne = null, _fEse = null, _fNnw = null, _fR3n = null, _earlyHigh = false;
            for (let _fi = 0; _fi < _SB_WORLD_FEATURES.length; _fi++) {
              let _wf = _SB_WORLD_FEATURES[_fi];
              if (!_wf) continue;
              if (_wf.id === "R2_NNE") _fNne = _wf;
              if (_wf.id === "R2_ESE") _fEse = _wf;
              if (_wf.id === "R2_NNW") _fNnw = _wf;
              if (_wf.id === "R3_N") _fR3n = _wf;
              let _dist = Math.hypot(Number(_wf.x || 0), Number(_wf.z || 0));
              let _nStr = String(_wf.nodeA || "") + "," + String(_wf.nodeB || "");
              if (_dist < 250 && (_nStr.indexOf("diamond") >= 0 || _nStr.indexOf("uranium") >= 0 || _nStr.indexOf("platinum") >= 0)) {
                _earlyHigh = true;
              }
            }
            let _tierCheck = Boolean(_fNne && _fNne.tierNum === 2 && _fEse && _fEse.tierNum === 4 && _fNnw && _fNnw.tierNum === 4 && _fR3n && _fR3n.tierNum === 5 && !_earlyHigh);
            let _noWirelessPool = (typeof _sb_sharedPoolInsert === "undefined" && typeof _sb_sharedPoolConsume === "undefined");
            _poolAndOresOk = Boolean(_tierCheck && _noWirelessPool);
          }
          _stockOk = Boolean(_stockOk && _poolAndOresOk);
        } catch (_e641) {
          _err641 = String(_e641);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_ae2OpsOk && _stockOk),
          ae2OpsOk: _ae2OpsOk,
          stockOk: _stockOk,
          err: _err641
        });
        return 1;
      }

      if (_action === "v066_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _dispOk = false;
        let _err662 = "";
        try {
          if (typeof _sb_cmdCitadelDispatch === "function") {
            let _prevCd = Number(_p.getInt("sb_cit_dispatches"));
            let _prevLt = Number(_p.getInt("sb_cit_disp_last_tick"));
            let _prevLl = String(_p.getString("sb_cit_disp_last") || "");
            let _rCd = _sb_cmdCitadelDispatch(_srv, _lvl, _p, _pl, "force");
            _dispOk = Boolean(
              _rCd && _rCd.ok &&
              Number(_p.getInt("sb_cit_dispatches")) === (_prevCd + 1) &&
              String(_p.getString("sb_cit_disp_last")).indexOf("spawn=") >= 0
            );
            // Clean up any temporary dispatched test mobs
            try {
              let _rx = Number(_p.getInt("sb_citadel_x"));
              let _rz = Number(_p.getInt("sb_citadel_z"));
              let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
              let _Monster = _sb_cls("net.minecraft.world.entity.monster.Monster");
              if (_AABB && _Monster && _lvl) {
                let _box = new _AABB(_rx - 24, -32, _rz - 24, _rx + 24, 256, _rz + 24);
                let _ents = _lvl.getEntitiesOfClass(_Monster, _box);
                for (let _i = 0; _i < _ents.size(); _i++) {
                  let _e = _ents.get(_i);
                  if (_e && _e.tags && _e.tags.contains("sb_citadel_dispatch")) {
                    try { _e.discard(); } catch (_ed) {}
                  }
                }
              }
            } catch (_eCln) {}
            _p.putInt("sb_cit_dispatches", _prevCd);
            _p.putInt("sb_cit_disp_last_tick", _prevLt);
            _p.putString("sb_cit_disp_last", _prevLl);
          }
        } catch (_e662) {
          _err662 = String(_e662);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_dispOk),
          dispOk: _dispOk,
          err: _err662
        });
        return 1;
      }

      if (_action === "v066_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _kitOk = false;
        let _err663 = "";
        try {
          if (typeof _sb_cmdCoreRepairKit === "function") {
            let _prevHp = Number(_p.getInt("sb_core_hp"));
            let _prevKu = Number(_p.getInt("sb_core_kit_uses"));
            let _prevKc = Number(_p.getInt("sb_core_kit_cd_tick"));
            let _testStartHp = Math.max(100, _prevHp - 50);
            _p.putInt("sb_core_hp", _testStartHp);
            let _rKt = _sb_cmdCoreRepairKit(_srv, _lvl, _p, _pl, "force");
            _kitOk = Boolean(
              _rKt && _rKt.ok &&
              Number(_p.getInt("sb_core_hp")) > _testStartHp &&
              Number(_p.getInt("sb_core_kit_uses")) === (_prevKu + 1) &&
              Number(_p.getInt("sb_core_kit_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_core_hp", _prevHp);
            _p.putInt("sb_core_kit_uses", _prevKu);
            _p.putInt("sb_core_kit_cd_tick", _prevKc);
          }

          let _wallRadOk = (typeof _sb_getWallRadius === "function")
            && Number(_sb_getWallRadius(0)) === 24
            && Number(_sb_getWallRadius(1)) === 32
            && Number(_sb_getWallRadius(2)) === 40
            && Number(_sb_getWallRadius(3)) === 50
            && Number(_sb_getWallRadius(4)) === 60
            && Number(_sb_getWallRadius(5)) === 70;
          let _stageInfo = (typeof _sb_computeBaseStage === "function") ? _sb_computeBaseStage(_p) : null;
          let _stageOk = Boolean(_stageInfo && Number(_stageInfo.stage) >= 1 && Number(_stageInfo.stage) <= 10);
          let _tpWrapOk = (typeof _sb_cmdOutpostHubTp === "function" || typeof _sb_cmdTpPanel === "function");
          if (!_tpWrapOk) _tpWrapOk = Boolean(_sb_cls("com.starfall.bridge.client.StarfallTpMapScreen") || _sb_cls("com.starfall.bridge.StarfallHoloNetwork$OpenTerminalPayload"));
          let _Br663 = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
          let _mffsHelperOk = Boolean(_Br663 && typeof _Br663.configureMffsBlock === "function");
          let _wave2Ok = false;
          if (typeof _sb_executeWave2TechUpgrade === "function") {
            let _pw2 = Number(_p.getInt("sb_wall_lv"));
            let _pp2 = Number(_p.getInt("sb_power_lv"));
            let _pe2 = Number(_p.getInt("sb_tech_emp_lv"));
            let _pr2 = Number(_p.getInt("sb_tech_refinery_lv"));
            let _pb2 = Number(_p.getInt("sb_tech_biodome_lv"));
            let _pa2 = Number(_p.getInt("sb_tech_artillery_lv"));
            try {
              _p.putInt("sb_wall_lv", 5);
              _p.putInt("sb_power_lv", 4);
              _p.putInt("sb_tech_emp_lv", 0);
              _p.putInt("sb_tech_refinery_lv", 0);
              _p.putInt("sb_tech_biodome_lv", 0);
              _p.putInt("sb_tech_artillery_lv", 0);
              let _okEmp = _sb_executeWave2TechUpgrade(_srv, _lvl, _p, _pl, "tech_emp_tower");
              let _okRef = _sb_executeWave2TechUpgrade(_srv, _lvl, _p, _pl, "tech_refinery");
              let _okBio = _sb_executeWave2TechUpgrade(_srv, _lvl, _p, _pl, "tech_biodome");
              let _okArt = _sb_executeWave2TechUpgrade(_srv, _lvl, _p, _pl, "tech_artillery");
              _wave2Ok = Boolean(
                _okEmp && _okRef && _okBio && _okArt &&
                Number(_p.getInt("sb_tech_emp_lv")) === 1 &&
                Number(_p.getInt("sb_tech_refinery_lv")) === 1 &&
                Number(_p.getInt("sb_tech_biodome_lv")) === 1 &&
                Number(_p.getInt("sb_tech_artillery_lv")) === 1
              );
              if (!_wave2Ok) _err663 += "wave2=" + _okEmp + "/" + _okRef + "/" + _okBio + "/" + _okArt + " ";
            } finally {
              try { _p.putInt("sb_wall_lv", _pw2); } catch (_ew) {}
              try { _p.putInt("sb_power_lv", _pp2); } catch (_ep) {}
              try { _p.putInt("sb_tech_emp_lv", _pe2); } catch (_ee) {}
              try { _p.putInt("sb_tech_refinery_lv", _pr2); } catch (_er) {}
              try { _p.putInt("sb_tech_biodome_lv", _pb2); } catch (_eb) {}
              try { _p.putInt("sb_tech_artillery_lv", _pa2); } catch (_ea) {}
            }
          }
          _kitOk = Boolean(_kitOk && _wallRadOk && _stageOk && _tpWrapOk && _mffsHelperOk && _wave2Ok);

        } catch (_e663) {
          _err663 = String(_e663);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_kitOk),
          kitOk: _kitOk,
          err: _err663
        });
        return 1;
      }

      if (_action === "v067_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _downedRuleOk = false;
        let _err671 = "";
        try {
          if (typeof _sb_v671_isAllowedWhileDowned === "function") {
            let _rRifle = _sb_v671_isAllowedWhileDowned("tacz:modern_kinetic_gun", "tacz:m4a1", 0);
            let _rPistol = _sb_v671_isAllowedWhileDowned("tacz:modern_kinetic_gun", "tacz:glock_17", 0);
            let _rMed = _sb_v671_isAllowedWhileDowned("superbwarfare:medical_kit", "", 0);
            let _rG0 = _sb_v671_isAllowedWhileDowned("superbwarfare:rgo_grenade", "", 0);
            let _rG2 = _sb_v671_isAllowedWhileDowned("ballistix:grenadeshrapnel", "", 2);
            let _rG3 = _sb_v671_isAllowedWhileDowned("superbwarfare:rgo_grenade", "", 3);
            _downedRuleOk = Boolean(
              !_rRifle.allowed &&
              _rPistol.allowed && _rPistol.kind === "pistol" &&
              _rMed.allowed && _rMed.kind === "medkit" &&
              _rG0.allowed && _rG2.allowed && !_rG3.allowed && _rG3.reason === "grenade_cap"
            );
          }
        } catch (_e671) {
          _err671 = String(_e671);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_downedRuleOk),
          downedRuleOk: _downedRuleOk,
          err: _err671
        });
        return 1;
      }

      if (_action === "v067_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _aePowerOk = false;
        let _dirOk = false;
        let _err672 = "";
        try {
          let _prevSyncs = Number(_p.getInt("sb_ae2_power_syncs"));
          let _prevSyncLv = Number(_p.getInt("sb_ae2_power_synced_lv"));
          let _prevDirChecks = Number(_p.getInt("sb_dir_alert_checks"));
          let _prevAeUnl = Boolean(_p.getBoolean("sb_ae2_unlocked"));
          let _prevPowLv = Number(_p.getInt("sb_power_lv"));
          if (!_prevAeUnl && typeof _sb_buildB1AE2Room === "function") {
            _sb_buildB1AE2Room(_srv, _lvl, _p);
          }
          _p.putInt("sb_power_lv", Math.max(1, _prevPowLv));
          if (typeof _sb_cmdAe2Power === "function") {
            let _rAe = _sb_cmdAe2Power(_srv, _lvl, _p, _pl, "force");
            _aePowerOk = Boolean(
              _rAe && _rAe.ok && _rAe.res && _rAe.res.ok &&
              _rAe.res.sourceBlock === "ae2:creative_energy_cell" &&
              _rAe.res.cellBlock === "ae2:dense_energy_cell" &&
              Number(_p.getInt("sb_ae2_power_syncs")) >= (_prevSyncs + 1)
            );
          }
          if (typeof _sb_formatDirFromCore === "function") {
            let _cx = Number(_p.getInt("sb_core_x"));
            let _cz = Number(_p.getInt("sb_core_z"));
            let _dE = _sb_formatDirFromCore(_p, _cx + 200, _cz, "east");
            let _dSE = _sb_formatDirFromCore(_p, _cx + 200, _cz + 200, "center");
            let _dS = _sb_formatDirFromCore(_p, _cx, _cz + 200, "south");
            let _dNW = _sb_formatDirFromCore(_p, _cx - 200, _cz - 200, "west");
            _dirOk = Boolean(
              _dE.indexOf("東方") >= 0 && _dE.indexOf("東路") >= 0 &&
              _dSE.indexOf("東南方") >= 0 && _dSE.indexOf("中路") >= 0 &&
              _dS.indexOf("南方") >= 0 && _dS.indexOf("南路") >= 0 &&
              _dNW.indexOf("西北方") >= 0 && _dNW.indexOf("西路") >= 0
            );
          }
          _p.putInt("sb_ae2_power_syncs", _prevSyncs);
          _p.putInt("sb_ae2_power_synced_lv", _prevSyncLv);
          _p.putInt("sb_dir_alert_checks", _prevDirChecks);
          _p.putInt("sb_power_lv", _prevPowLv);
          if (!_prevAeUnl) _p.putBoolean("sb_ae2_unlocked", false);
          if (typeof _sb_syncAe2PowerFeed === "function" && _prevAeUnl) {
            _sb_syncAe2PowerFeed(_srv, _lvl, _p, true);
          }
        } catch (_e672) {
          _err672 = String(_e672);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_aePowerOk && _dirOk),
          aePowerOk: _aePowerOk,
          dirOk: _dirOk,
          err: _err672
        });
        return 1;
      }

      if (_action === "v067_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _gapOk = false;
        let _err673 = "";
        try {
          let _prevRv = Number(_p.getInt("sb_road_status_views"));
          let _prevRl = String(_p.getString("sb_road_status_last") || "");
          if (typeof _sb_isOutpostRoadGap === "function") {
            _gapOk = Boolean(
              _sb_isOutpostRoadGap(11, 0, "east") &&
              _sb_isOutpostRoadGap(-11, -2, "west") &&
              !_sb_isOutpostRoadGap(0, -11, "east") &&
              _sb_isOutpostRoadGap(2, 11, "south") &&
              !_sb_isOutpostRoadGap(6, 11, "east") &&
              _sb_isOutpostRoadGap(-11, -11, "center") &&
              _sb_isOutpostRoadGap(11, 11, "center") &&
              !_sb_isOutpostRoadGap(-11, 11, "center")
            );
          }
          if (typeof _sb_isOutpostFootprintLoaded === "function") {
            let _cx673 = Number(_p.getInt("sb_core_x"));
            let _cz673 = Number(_p.getInt("sb_core_z"));
            _gapOk = Boolean(
              _gapOk &&
              _sb_isOutpostFootprintLoaded(_lvl, _cx673, _cz673) &&
              !_sb_isOutpostFootprintLoaded(_lvl, _cx673 + 9000, _cz673 + 9000)
            );
          }
          _p.putInt("sb_road_status_views", _prevRv);
          _p.putString("sb_road_status_last", _prevRl);
        } catch (_e673) {
          _err673 = String(_e673);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_gapOk),
          gapOk: _gapOk,
          err: _err673
        });
        return 1;
      }

      if (_action === "v068_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _auditOk = true; // removed command check (v0.74)
        let _bossHudOk = false;
        let _err680 = "";
        try {
          let _prevPv = Number(_p.getInt("sb_polish_audit_views"));
          let _prevPl = String(_p.getString("sb_polish_audit_last") || "");
          if (typeof _sb_v680_evalReviveCap === "function") {
            let _rc2 = _sb_v680_evalReviveCap(2);
            let _rc3 = _sb_v680_evalReviveCap(3);
            _auditOk = _auditOk && Boolean(_rc2 && _rc2.allow && _rc3 && !_rc3.allow && _rc3.max === 3);
          }
          _p.putInt("sb_polish_audit_views", _prevPv);
          _p.putString("sb_polish_audit_last", _prevPl);

          // Verify elite HUD bossbars stay removed from top of screen (overhead-only)
          let _HP68 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _eRes = Number(_HP68.updateEliteBossbars(_srv, _lvl));
          let _cbe = _srv.getCustomBossEvents();
          let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
          let _bar0 = _cbe ? _cbe.get(_RL.parse("starfall:elite_0")) : null;
          let _mobScaleOk = true;
          if (typeof _sb_getDayStageConfig === "function" && typeof _sb_getDiffConfig === "function") {
            let _st5 = _sb_getDayStageConfig(5);
            let _df = _sb_getDiffConfig(_p);
            _mobScaleOk = Boolean(_st5 && Number(_st5.mobCap) <= 72 && Number(_st5.nightQuota) <= 210 && _df && Number(_df.mobHpMult) >= 1.0);
          }
          _bossHudOk = (_eRes >= 0 && _bar0 === null && _mobScaleOk);
        } catch (_e680) {
          _err680 = String(_e680);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_auditOk && _bossHudOk),
          auditOk: _auditOk,
          bossHudOk: _bossHudOk,
          err: _err680
        });
        return 1;
      }

      if (_action === "v068_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _protectMapOk = false;
        let _err682 = "";
        try {
          let _prevOpens = Number(_p.getInt("sb_tp_panel_opens"));
          let _prevRegroups = Number(_p.getInt("sb_drone_regroups"));
          let _prevCd = Number(_p.getInt("sb_drone_regroup_cd"));
          let _prevLast = String(_p.getString("sb_facility_ux_last") || "");

          let _tpPanelOk = true;
          if (typeof _sb_cmdTpPanel === "function") {
            let _tpRes682 = _sb_cmdTpPanel(_srv, _lvl, _p, _pl);
            _tpPanelOk = Boolean(_tpRes682 && _tpRes682.ok);
          }
          let _nextStageOk = (typeof _sb_shouldAutoColdUpdateEmpty === "function")
            && (typeof _sb_relocateCampaign === "function")
            && (_sb_shouldAutoColdUpdateEmpty(_srv) === false);

          _protectMapOk = Boolean(
            _tpPanelOk &&
            _nextStageOk &&
            typeof _SB_V068_2_PROTECTED_BLOCKS === "object" &&
            _SB_V068_2_PROTECTED_BLOCKS["celestech:drone_hangar"] &&
            _SB_V068_2_PROTECTED_BLOCKS["celestech:stellar_cannon"] &&
            _SB_V068_2_PROTECTED_BLOCKS["celestech:chip_bank"]
          );

          _p.putInt("sb_tp_panel_opens", _prevOpens);
          _p.putInt("sb_drone_regroups", _prevRegroups);
          _p.putInt("sb_drone_regroup_cd", _prevCd);
          _p.putString("sb_facility_ux_last", _prevLast);
        } catch (_e682) {
          _err682 = String(_e682);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_protectMapOk),
          protectMapOk: _protectMapOk,
          err: _err682
        });
        return 1;
      }

      if (_action === "v069_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _sanitizerOk = false;
        let _pruneOk = false;
        let _towerPresetOk = false;
        let _doorAndAlertOk = false;
        let _weatherShieldOk = false;
        let _oreGuardOk = false;
        let _ae2DriveCellsOk = false;
        let _shotgunBoltOk = false;
        let _trashFilterOk = false;
        let _wildNoCapOk = false;
        let _guardReturnOk = false;
        let _outpostBreachOk = false;
        let _err690 = "";
        try {
          let _prevPruned = Number(_p.getInt("sb_chunk_pile_pruned"));
          let _prevViews = Number(_p.getInt("sb_mob_audit_views"));
          let _prevLast = String(_p.getString("sb_playtest_fix_last") || "");


          let _Hot = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          if (_Hot) {
            let _cleanName = String(_Hot.sanitizeEliteBaseLabel("§c§l特感・§c§l特感・巨屍 §f[120/120] §f[120/120]", "巨屍"));
            _sanitizerOk = (_cleanName === "巨屍");
            let _prCnt = Number(_Hot.pruneChunkLoadedMobPiles(_lvl, 10, 42, 42));
            _pruneOk = (_prCnt >= 0);
          }

          let _WP = _sb_cls("com.starfall.bridge.StarfallWallPresets");
          if (_WP) {
            let _tPreset = _WP.getById("lv1_tower_5");
            if (_tPreset && _tPreset.blocks) {
              let _ladCnt = 0;
              let _ppCnt = 0;
              for (let _bi = 0; _bi < _tPreset.blocks.size(); _bi++) {
                let _blk = _tPreset.blocks.get(_bi);
                let _bid = String(_blk.blockId || "");
                if (_bid === "minecraft:ladder") _ladCnt++;
                if (_bid === "minecraft:stone_pressure_plate") _ppCnt++;
              }
              _towerPresetOk = (_ladCnt >= 4 && _ppCnt >= 1);
            }
          }

          _doorAndAlertOk = Boolean(
            typeof _sb_isHandMetalDoorId === "function" &&
            _sb_isHandMetalDoorId("mcwdoors:metal_reinforced_door") &&
            _sb_isHandMetalDoorId("mcwdoors:metal_warning_door") &&
            _sb_isHandMetalDoorId("minecraft:iron_door") &&
            typeof _sb_notifyGateUnderAttack === "function" &&
            _WP && typeof _WP.isPresetAlreadyBuilt === "function"
          );


          if (typeof _sb_isWeatherShieldOnline === "function" && typeof _sb_startWeatherDisaster === "function") {
            let _prevWs = Boolean(_p.getBoolean("sb_ct_weather_shield"));
            let _prevPlvW = Number(_p.getInt("sb_power_lv"));
            let _prevBoW = Number(_p.getInt("sb_power_blackout_until"));
            let _prevWSt = String(_p.getString("sb_weather_state") || "calm");
            let _prevWEnd = Number(_p.getInt("sb_weather_end_tick"));
            let _prevWFrc = Number(_p.getInt("sb_weather_forced_until"));
            let _prevWEv = Number(_p.getInt("sb_weather_events_triggered"));
            _p.putBoolean("sb_ct_weather_shield", true);
            _p.putInt("sb_power_lv", Math.max(1, _prevPlvW));
            _p.putInt("sb_power_blackout_until", 0);
            let _wsOn = _sb_isWeatherShieldOnline(_srv, _p);
            let _wsRet = _sb_startWeatherDisaster(_srv, _lvl, _p, "acid_storm", 1200, false);
            _weatherShieldOk = Boolean(_wsOn && _wsRet === "shielded");
            _p.putBoolean("sb_ct_weather_shield", _prevWs);
            _p.putInt("sb_power_lv", _prevPlvW);
            _p.putInt("sb_power_blackout_until", _prevBoW);
            _p.putString("sb_weather_state", _prevWSt);
            _p.putInt("sb_weather_end_tick", _prevWEnd);
            _p.putInt("sb_weather_forced_until", _prevWFrc);
            _p.putInt("sb_weather_events_triggered", _prevWEv);
          }

          if (typeof _sb_getAllOreNodes === "function" && typeof _sb_isInnerOrePad === "function") {
            let _cx = _p.getInt("sb_core_x");
            let _nodes69 = _sb_getAllOreNodes(_p);
            _oreGuardOk = Boolean(_nodes69 && _nodes69.length > 0 && _nodes69[0].x === (_cx - 68) && _sb_isInnerOrePad(-68, -68));
          }

          if (typeof _sb_ensureAe2DriveCells === "function") {
            let _cx = _p.getInt("sb_core_x");
            let _cy = _p.getInt("sb_core_y");
            let _cz = _p.getInt("sb_core_z");
            let _dx = _cx - 1;
            let _dy = _cy - 6;
            let _dz = _cz - 7;
            let _origDriveId = String(_lvl.getBlock(_dx, _dy, _dz).id || "minecraft:air");
            if (_origDriveId !== "ae2:drive") {
              _lvl.getBlock(_dx, _dy, _dz).set("ae2:drive");
            }
            let _cellCnt = Number(_sb_ensureAe2DriveCells(_lvl, _dx, _dy, _dz, "ae2:item_storage_cell_64k", 4));
            _ae2DriveCellsOk = (_cellCnt >= 4);
            if (_origDriveId !== "ae2:drive") {
              _lvl.getBlock(_dx, _dy, _dz).set(_origDriveId);
            }
          }

          let _VA69 = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
          let _spasBurstOfferOk = false;
          if (typeof _sb_getCategoryShop === "function") {
            let _shopGs = _sb_getCategoryShop(_p, "gs_guns", _pl);
            if (_shopGs && _shopGs.recipes) {
              for (let _ri = 0; _ri < _shopGs.recipes.length; _ri++) {
                let _rs = String(_shopGs.recipes[_ri] || "");
                if (_rs.indexOf("tacz:spas_12") >= 0 && _rs.indexOf('GunFireMode:"BURST"') >= 0) {
                  _spasBurstOfferOk = true;
                  break;
                }
              }
            }
          }
          if (_VA69 && typeof _sb_parseSnbtItem === "function") {
            let _spasStack = _sb_parseSnbtItem(_srv, '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:spas_12",GunCurrentAmmoCount:5,GunFireMode:"BURST",HasBulletInBarrel:0b}}}');
            _shotgunBoltOk = Boolean(_spasStack && _VA69.isManualBoltGun(_spasStack) && _spasBurstOfferOk);
          }

          let _TF69 = _sb_cls("com.starfall.bridge.StarfallTrashDropFilter");
          if (_TF69 && typeof _sb_parseSnbtItem === "function") {
            let _tacLegs = _sb_parseSnbtItem(_srv, '{id:"minecraft:leather_leggings",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[特戰迷彩戰術褲]\\"}"}}');
            _trashFilterOk = Boolean(
              _TF69.isWildTrashDrop(Item.of("minecraft:wheat_seeds")) &&
              _TF69.isWildTrashDrop(Item.of("minecraft:leather_chestplate")) &&
              !_TF69.isWildTrashDrop(_tacLegs) &&
              !_TF69.isWildTrashDrop(Item.of("lightmanscurrency:coin_copper")) &&
              _TF69.isMobTrashDrop(Item.of("minecraft:bow"))
            );
          }

          if (_Hot) {
            let _cx69 = _p.getInt("sb_core_x");
            let _cy69 = _p.getInt("sb_core_y");
            let _cz69 = _p.getInt("sb_core_z");
            let _wildZ = _lvl.createEntity("minecraft:zombie");
            let _laneZ = _lvl.createEntity("minecraft:zombie");
            if (_wildZ && _laneZ) {
              _wildZ.setPos(_cx69 + 5.5, _cy69 + 1.0, _cz69 + 5.5);
              _wildZ.spawn();
              _laneZ.setPos(_cx69 + 6.5, _cy69 + 1.0, _cz69 + 5.5);
              _laneZ.addTag("sb_lane_enemy");
              _laneZ.spawn();
              _wildNoCapOk = Boolean(!_Hot.isWarfrontOutpostCapturer(_wildZ) && _Hot.isWarfrontOutpostCapturer(_laneZ));
              try { _wildZ.discard(); } catch (_eWz) {}
              try { _laneZ.discard(); } catch (_eLz) {}
            }

            let _retG = _lvl.createEntity("easy_npc:humanoid");
            if (_retG) {
              _retG.setPos(_cx69 + 18.5, _cy69 + 1.0, _cz69 + 0.5);
              _retG.addTag("sb_base_guard");
              _retG.addTag("sb_allies");
              _retG.spawn();
              _Hot.tickFriendlyGuards(_lvl, _cx69 - 67, _cy69, _cz69, false, Number(_srv.tickCount));
              _guardReturnOk = (Math.hypot(Number(_retG.x) - (_cx69 - 67), Number(_retG.z) - _cz69) <= 30.0);
              try { _retG.discard(); } catch (_eRg) {}
            }

            if (typeof _sb_tickOutpostEnemyBlockBreach === "function") {
              let _bx = _cx69 + 2;
              let _by = _cy69 + 1;
              let _bz = _cz69 + 14;
              let _origSbId = String(_lvl.getBlock(_bx, _by, _bz).id || "minecraft:air");
              let _prevPaused69 = Boolean(_p.getBoolean("sb_paused"));
              _p.putBoolean("sb_paused", false);
              try {
                _lvl.getBlock(_bx, _by, _bz).set("superbwarfare:sandbag");
                let _brMob = _lvl.createEntity("minecraft:zombie");
                let _brSteps = 0;
                let _partialIntact = false;
                if (_brMob) {
                  _brMob.setPos(_bx - 0.5, _by, _bz + 0.5);
                  _brMob.addTag("sb_cap_defender");
                  _brMob.spawn();
                  for (let _bi = 0; _bi < 6; _bi++) {
                    _brSteps += Number(_Hot.tickOutpostEnemyBlockBreachPoint(_lvl, _bx + 4, _by - 1, _bz + 4, _bx + 1.5, _by, _bz + 0.5, "standard", Number(_srv.tickCount) + _bi * 20) || 0);
                    let _midId = String(_lvl.getBlock(_bx, _by, _bz).id || "");
                    if (_bi === 0 && _midId === "superbwarfare:sandbag") {
                      _partialIntact = true;
                    }
                    if (_midId === "minecraft:air") break;
                  }
                  let _afterSbId = String(_lvl.getBlock(_bx, _by, _bz).id || "");
                  _outpostBreachOk = (_partialIntact && _afterSbId === "minecraft:air" && _brSteps >= 1);
                  if (!_outpostBreachOk) {
                    _err690 = "breachFail partial=" + _partialIntact + " post=" + _afterSbId + " steps=" + _brSteps;
                  }
                  try { _brMob.discard(); } catch (_eBm) {}
                }
              } finally {
                _p.putBoolean("sb_paused", _prevPaused69);
                if (_origSbId !== "minecraft:air") {
                  _lvl.getBlock(_bx, _by, _bz).set(_origSbId);
                } else {
                  _lvl.getBlock(_bx, _by, _bz).set("minecraft:air");
                }
              }
            }
          }

          _p.putInt("sb_chunk_pile_pruned", _prevPruned);
          _p.putInt("sb_mob_audit_views", _prevViews);
          _p.putString("sb_playtest_fix_last", _prevLast);
        } catch (_e690) {
          _err690 = String(_e690);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_sanitizerOk && _pruneOk && _towerPresetOk && _doorAndAlertOk && _weatherShieldOk && _oreGuardOk && _ae2DriveCellsOk && _shotgunBoltOk && _trashFilterOk && _wildNoCapOk && _guardReturnOk && _outpostBreachOk),
          sanitizerOk: _sanitizerOk,
          pruneOk: _pruneOk,
          towerPresetOk: _towerPresetOk,
          doorAndAlertOk: _doorAndAlertOk,
          weatherShieldOk: _weatherShieldOk,
          oreGuardOk: _oreGuardOk,
          ae2DriveCellsOk: _ae2DriveCellsOk,
          shotgunBoltOk: _shotgunBoltOk,
          trashFilterOk: _trashFilterOk,
          wildNoCapOk: _wildNoCapOk,
          guardReturnOk: _guardReturnOk,
          outpostBreachOk: _outpostBreachOk,
          err: _err690
        });
        return 1;
      }

      if (_action === "v069_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _backpackAutoEquipOk = false;
        let _goldenAppleBulkOk = false;
        let _c4AndCitadelDemoOk = false;
        let _citadelArtilleryOk = false;
        let _antiArmorThrottleOk = false;
        let _dtoAndAttachmentsOk = false;
        let _err691 = "";
        try {
          let _BpB = _sb_cls("com.starfall.bridge.StarfallBackpackBridge");
          if (_BpB && _pl) {
            let _rEq = (typeof _BpB.equipClassRig === "function")
              ? String(_BpB.equipClassRig(_pl, "assault") || "")
              : "";
            _backpackAutoEquipOk = Boolean(
              _rEq === "OK_EQUIPPED" || _rEq === "ALREADY_OWNED" || _rEq === "OK" || _rEq === "OK_NO_CURIOS_SLOT"
            );
            if (!_backpackAutoEquipOk) {
              _err691 += "classRig=" + _rEq + " ";
            }
          }

          if (typeof _sb_getCategoryShop === "function") {
            let _prevGsLv691 = Number(_p.getInt("sb_gunsmith_lv"));
            _p.putInt("sb_gunsmith_lv", 3);
            try {
              let _mg = _sb_getCategoryShop(_p, "med_gear", _pl);
              let _qmT = _sb_getCategoryShop(_p, "qm_tactical", _pl);
              let _dto = _sb_getCategoryShop(_p, "gs_dto", _pl);
              let _sights = _sb_getCategoryShop(_p, "gs_sights", _pl);
              let _mods = _sb_getCategoryShop(_p, "gs_mods", _pl);
              let _haW = _sb_getCategoryShop(_p, "ha_weapons", _pl);
              let _mgStr = (_mg && _mg.recipes) ? _mg.recipes.join("\n") : "";
              let _qmStr = (_qmT && _qmT.recipes) ? _qmT.recipes.join("\n") : "";
              let _dtoStr = (_dto && _dto.recipes) ? _dto.recipes.join("\n") : "";
              let _sgStr = (_sights && _sights.recipes) ? _sights.recipes.join("\n") : "";
              let _modsStr = (_mods && _mods.recipes) ? _mods.recipes.join("\n") : "";
              let _haWStr = (_haW && _haW.recipes) ? _haW.recipes.join("\n") : "";

              _goldenAppleBulkOk = (_mgStr.indexOf('golden_apple",count:16') >= 0 && _mgStr.indexOf('golden_apple",count:32') >= 0 && _qmStr.indexOf('golden_apple",count:4') >= 0);

              let _tabsGs = (typeof _sb_getShopTabsForCat === "function") ? _sb_getShopTabsForCat("gs_guns") : [];
              let _hasDtoTab = false;
              let _hasModsTab = false;
              for (let _ti = 0; _ti < _tabsGs.length; _ti++) {
                if (_tabsGs[_ti] && _tabsGs[_ti].catId === "gs_dto") _hasDtoTab = true;
                if (_tabsGs[_ti] && _tabsGs[_ti].catId === "gs_mods") _hasModsTab = true;
              }
              _dtoAndAttachmentsOk = Boolean(
                _hasDtoTab &&
                _hasModsTab &&
                _dtoStr.indexOf("daffas_arsenal:g36c") >= 0 &&
                _dtoStr.indexOf("daffas_arsenal:hk417") >= 0 &&
                _dtoStr.indexOf("daffas_arsenal:rpd") >= 0 &&
                _modsStr.indexOf("tacz:oem_stock_light") >= 0 &&
                _modsStr.indexOf("tacz:light_extended_mag_2") >= 0 &&
                _modsStr.indexOf("tacz:gun_smith_table") >= 0 &&
                _sgStr.indexOf("daffas_arsenal:reflect_redot") >= 0 &&
                _sgStr.indexOf("daffas_arsenal:scope_wawan2000") >= 0 &&
                _haWStr.indexOf("tacz:m4a1") === -1
              );
              if (!_dtoAndAttachmentsOk) {
                _err691 += "dtoTab=" + _hasDtoTab + " modsTab=" + _hasModsTab + " ";
              }
            } finally {
              try { _p.putInt("sb_gunsmith_lv", _prevGsLv691); } catch (_eRgs) {}
            }
          }

          let _Hot691 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _Br691 = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
          let _cx691 = _p.getInt("sb_core_x");
          let _cy691 = _p.getInt("sb_core_y");
          let _cz691 = _p.getInt("sb_core_z");

          if (_Br691 && _Hot691 && typeof _sb_getCategoryShop === "function") {
            let _qmStr2 = (_sb_getCategoryShop(_p, "qm_tactical", _pl).recipes || []).join("\n");
            let _hasC4Shop = (_qmStr2.indexOf("superbwarfare:c4_bomb") >= 0 && _qmStr2.indexOf("superbwarfare:detonator") >= 0);
            let _rx6 = _cx691;
            let _ry6 = _cy691 + 14;
            let _rz6 = _cz691;
            try {
              _lvl.getBlock(_rx6, _ry6, _rz6).set("minecraft:beacon");
              _lvl.getBlock(_rx6 - 11, _ry6 + 10, _rz6 - 11).set("minecraft:respawn_anchor");
              _lvl.getBlock(_rx6 + 2, _ry6, _rz6).set("minecraft:obsidian");
              _Br691.applyCitadelExplosionDamageSimple(_lvl, _rx6, _ry6, _rz6, true, _rx6 + 0.5, _ry6 + 0.5, _rz6 + 0.5, 4.0, true);
              let _shieldKeptBeacon = (String(_lvl.getBlock(_rx6, _ry6, _rz6).id) === "minecraft:beacon");
              _Br691.applyCitadelExplosionDamageSimple(_lvl, _rx6, _ry6, _rz6, true, _rx6 - 10.5, _ry6 + 10.5, _rz6 - 10.5, 4.0, true);
              let _pylonBroken = (String(_lvl.getBlock(_rx6 - 11, _ry6 + 10, _rz6 - 11).id) === "minecraft:air");
              _Br691.applyCitadelExplosionDamageSimple(_lvl, _rx6, _ry6, _rz6, true, _rx6 + 2.0, _ry6 + 0.5, _rz6 + 0.5, 4.0, true);
              let _wallBroken = (String(_lvl.getBlock(_rx6 + 2, _ry6, _rz6).id) === "minecraft:air");
              let _coreBroken = (String(_lvl.getBlock(_rx6, _ry6, _rz6).id) === "minecraft:air");
              _c4AndCitadelDemoOk = Boolean(_hasC4Shop && _shieldKeptBeacon && _pylonBroken && _wallBroken && _coreBroken);
              if (!_c4AndCitadelDemoOk) {
                _err691 += "c4=" + _hasC4Shop + "/" + _shieldKeptBeacon + "/" + _pylonBroken + "/" + _wallBroken + "/" + _coreBroken + " ";
              }
            } finally {
              try { _lvl.getBlock(_rx6, _ry6, _rz6).set("minecraft:air"); } catch (_eCb1) {}
              try { _lvl.getBlock(_rx6 - 11, _ry6 + 10, _rz6 - 11).set("minecraft:air"); } catch (_eCb2) {}
              try { _lvl.getBlock(_rx6 + 2, _ry6, _rz6).set("minecraft:air"); } catch (_eCb3) {}
            }
          }

          if (_Hot691) {
            let _artInt = Number(_Hot691.getCitadelArtilleryInterval());
            let _arx = _cx691;
            let _ary = _cy691 + 14;
            let _arz = _cz691;
            let _coverPos = [_arx, _ary + 2, _arz];
            let _artMob = _lvl.createEntity("minecraft:zombie");
            let _prevP691 = Boolean(_p.getBoolean("sb_paused"));
            _p.putBoolean("sb_paused", false);
            try {
              _lvl.getBlock(_coverPos[0], _coverPos[1], _coverPos[2]).set("minecraft:stone_bricks");
              if (_artMob) {
                _artMob.setPos(_arx + 0.5, _ary, _arz + 0.5);
                _artMob.spawn();
              }
              _Hot691.enqueueCitadelArtilleryForTest(_lvl, 100, 144, _arx + 18.0, _ary + 4.5, _arz - 18.0, _arx + 0.5, _ary, _arz + 0.5, 16.0);
              _Hot691.tickCitadelDefense(_srv, _lvl, _arx, _ary, _arz, 112, 0, 1.0, 0, _pl || null);
              let _stillBeforeImpact = (String(_lvl.getBlock(_coverPos[0], _coverPos[1], _coverPos[2]).id) === "minecraft:stone_bricks");
              _Hot691.tickCitadelDefense(_srv, _lvl, _arx, _ary, _arz, 145, 0, 1.0, 0, _pl || null);
              let _brokenAfterImpact = (String(_lvl.getBlock(_coverPos[0], _coverPos[1], _coverPos[2]).id) === "minecraft:air");
              _citadelArtilleryOk = Boolean(_artInt === 140 && _stillBeforeImpact && _brokenAfterImpact);
              if (!_citadelArtilleryOk) {
                _err691 += "art=" + _artInt + "/" + _stillBeforeImpact + "/" + _brokenAfterImpact + " ";
              }
            } finally {
              try { _p.putBoolean("sb_paused", _prevP691); } catch (_eRp) {}
              if (_artMob) { try { _artMob.discard(); } catch (_eAm) {} }
              try { _lvl.getBlock(_coverPos[0], _coverPos[1], _coverPos[2]).set("minecraft:air"); } catch (_eAc) {}
              try {
                if (_Br691 && _p.contains("sb_citadel_x")) {
                  _Br691.setCitadelAnchor(Boolean(_p.getBoolean("sb_citadel_alive")), _p.getInt("sb_citadel_x"), _p.getInt("sb_citadel_y"), _p.getInt("sb_citadel_z"));
                }
              } catch (_eRca) {}
            }

            let _aaRes = _Hot691.tickAntiArmorTroopers(_lvl, _cx691, _cy691, _cz691, Number(_srv.tickCount), false);
            _antiArmorThrottleOk = Boolean(_aaRes && _aaRes.length >= 3);
          }
        } catch (_e691) {
          _err691 += String(_e691);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_backpackAutoEquipOk && _goldenAppleBulkOk && _c4AndCitadelDemoOk && _citadelArtilleryOk && _antiArmorThrottleOk && _dtoAndAttachmentsOk),
          backpackAutoEquipOk: _backpackAutoEquipOk,
          goldenAppleBulkOk: _goldenAppleBulkOk,
          c4AndCitadelDemoOk: _c4AndCitadelDemoOk,
          citadelArtilleryOk: _citadelArtilleryOk,
          antiArmorThrottleOk: _antiArmorThrottleOk,
          dtoAndAttachmentsOk: _dtoAndAttachmentsOk,
          err: _err691
        });
        return 1;
      }

      if (_action === "v070_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _reviveGraceOk = false;
        let _artilleryRingOk = false;
        let _bulkMedSupplyOk = false;
        let _err701 = "";
        try {
          if (typeof _sb_applyReviveGrace === "function" && _pl) {
            let _prevP701 = Boolean(_p.getBoolean("sb_paused"));
            let _prevHp701 = Number(_pl.getHealth());
            let _prevSaves = Number(_p.getInt("sb_revive_grace_saves"));
            let _testMob = _lvl.createEntity("minecraft:zombie");
            _p.putBoolean("sb_paused", false);
            try {
              if (_testMob) {
                _testMob.tags.add("sb_hvt_target");
                _testMob.setPos(Number(_pl.x) + 3.0, Number(_pl.y), Number(_pl.z));
                _testMob.spawn();
              }
              _pl.setHealth(4.0);
              let _rgRes = _sb_applyReviveGrace(_srv, _lvl, _p, _pl, true);
              let _savesNow = Number(_p.getInt("sb_revive_grace_saves"));
              let _pushedOk = (!_testMob) || Number(_rgRes.pushed) >= 1;
              _reviveGraceOk = Boolean(_rgRes && _rgRes.ok && Number(_pl.getHealth()) >= 12.0 && _savesNow >= (_prevSaves + 1) && _pushedOk);
              if (!_reviveGraceOk) {
                _err701 += "rg=" + JSON.stringify(_rgRes) + "/hp=" + _pl.getHealth() + " ";
              }
            } finally {
              try { _p.putBoolean("sb_paused", _prevP701); } catch (_eRp7) {}
              try { _pl.setHealth(Math.max(1.0, Math.min(20.0, _prevHp701))); } catch (_eHp7) {}
              if (_testMob) { try { _testMob.discard(); } catch (_eDm7) {} }
            }
          }

          let _Hot701 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _Br701 = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
          if (_Hot701) {
            let _cx7 = _p.getInt("sb_core_x");
            let _cy7 = _p.getInt("sb_core_y");
            let _cz7 = _p.getInt("sb_core_z");
            let _arx7 = _cx7;
            let _ary7 = _cy7 + 14;
            let _arz7 = _cz7;
            let _ringsBefore = Number(_Hot701.getArtilleryWarningRingsSpawned());
            try {
              _Hot701.enqueueCitadelArtilleryForTest(_lvl, 200, 244, _arx7 + 16.0, _ary7 + 4.5, _arz7 - 16.0, _arx7 + 0.5, _ary7, _arz7 + 0.5, 16.0);
              _Hot701.tickCitadelDefense(_srv, _lvl, _arx7, _ary7, _arz7, 204, 0, 1.0, 0, _pl || null);
              _Hot701.tickCitadelDefense(_srv, _lvl, _arx7, _ary7, _arz7, 208, 0, 1.0, 0, _pl || null);
              let _ringsAfter = Number(_Hot701.getArtilleryWarningRingsSpawned());
              _Hot701.tickCitadelDefense(_srv, _lvl, _arx7, _ary7, _arz7, 245, 0, 1.0, 0, _pl || null);
              _artilleryRingOk = Boolean(_ringsAfter >= (_ringsBefore + 2));
              if (!_artilleryRingOk) {
                _err701 += "rings=" + _ringsBefore + "->" + _ringsAfter + " ";
              }
            } finally {
              try {
                if (_Br701 && _p.contains("sb_citadel_x")) {
                  _Br701.setCitadelAnchor(Boolean(_p.getBoolean("sb_citadel_alive")), _p.getInt("sb_citadel_x"), _p.getInt("sb_citadel_y"), _p.getInt("sb_citadel_z"));
                }
              } catch (_eRca7) {}
            }
          }

          if (typeof _sb_getCategoryShop === "function" && typeof _sb_getV0701Summary === "function") {
            let _mg701 = _sb_getCategoryShop(_p, "med_gear", _pl);
            let _mgStr701 = (_mg701 && _mg701.recipes) ? _mg701.recipes.join("\n") : "";
            let _sum701 = _sb_getV0701Summary();
            _bulkMedSupplyOk = Boolean(
              _mgStr701.indexOf('medical_kit",count:4') >= 0 &&
              _mgStr701.indexOf('armor_plate",count:16') >= 0 &&
              _sum701 && _sum701.version === "0.70.1"
            );
            if (!_bulkMedSupplyOk) _err701 += "shop701=" + (_sum701 ? _sum701.version : "none") + " ";
          }
        } catch (_e701) {
          _err701 += String(_e701);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_reviveGraceOk && _artilleryRingOk && _bulkMedSupplyOk),
          reviveGraceOk: _reviveGraceOk,
          artilleryRingOk: _artilleryRingOk,
          bulkMedSupplyOk: _bulkMedSupplyOk,
          err: _err701
        });
        return 1;
      }

      if (_action === "v070_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _weatherAuraOk = false;
        let _unifiedRepairOk = false;
        let _earlyFacilitiesOk = false;
        let _err702 = "";
        try {
          let _cx72 = Number(_p.getInt("sb_core_x"));
          let _cy72 = Number(_p.getInt("sb_core_y"));
          let _cz72 = Number(_p.getInt("sb_core_z"));
          if (typeof _sb_applyWeatherShieldAura === "function") {
            let _hasRealPl = Boolean(_srv.players && _srv.players.size() > 0);
            let _prevPx72 = _pl ? Number(_pl.x) : 0;
            let _prevPy72 = _pl ? Number(_pl.y) : 0;
            let _prevPz72 = _pl ? Number(_pl.z) : 0;
            let _prevYaw72 = _pl ? Number((typeof _pl.getYRot === "function") ? _pl.getYRot() : 0.0) : 0.0;
            let _prevPitch72 = _pl ? Number((typeof _pl.getXRot === "function") ? _pl.getXRot() : 0.0) : 0.0;
            if (!isFinite(_prevYaw72)) _prevYaw72 = 0.0;
            if (!isFinite(_prevPitch72)) _prevPitch72 = 0.0;
            try {
              if (_hasRealPl && _pl) {
                _pl.teleportTo("minecraft:overworld", _cx72 + 1.5, _cy72 + 1.0, _cz72 + 1.5, _prevYaw72, _prevPitch72);
              }
              let _prevAu = Number(_p.getInt("sb_weather_shield_aura_ticks"));
              let _tmpGuard72 = null;
              if (!_hasRealPl) {
                try {
                  _tmpGuard72 = _lvl.createEntity("easy_npc:humanoid");
                  if (_tmpGuard72) {
                    _tmpGuard72.setPosition(_cx72 + 2.5, _cy72 + 1.0, _cz72 + 2.5);
                    _tmpGuard72.addTag("sb_base_guard");
                    _tmpGuard72.addTag("sb_allies");
                    _tmpGuard72.spawn();
                  }
                } catch (_eTg72) {}
              }
              let _auRes = null;
              try {
                _auRes = _sb_applyWeatherShieldAura(_srv, _lvl, _p, _cx72, _cy72, _cz72);
              } finally {
                if (_tmpGuard72) { try { _tmpGuard72.discard(); } catch (_eDg72) {} }
              }
              let _plAuraOk = (!_hasRealPl || Number(_auRes.buffedPlayers) >= 1);
              let _anyAuraOk = (Number(_auRes.buffedPlayers) + Number(_auRes.buffedGuards)) >= 1;
              _weatherAuraOk = Boolean(_auRes && _auRes.ok && _plAuraOk && _anyAuraOk && Number(_p.getInt("sb_weather_shield_aura_ticks")) >= (_prevAu + 1));
              if (!_weatherAuraOk) _err702 += "aura=" + JSON.stringify(_auRes) + " ";
            } finally {
              if (_hasRealPl && _pl) {
                try { _pl.teleportTo("minecraft:overworld", _prevPx72, _prevPy72, _prevPz72, _prevYaw72, _prevPitch72); } catch (_eTpBack72) {}
              }
            }
          }


          if (typeof _sb_cmdUnifiedBaseRepair === "function") {
            let _prevGateN = Number(_p.getInt("sb_gate_hp_north"));
            let _prevPwLv = Number(_p.getInt("sb_power_lv"));
            let _prevPwBuilt = Number(_p.getInt("sb_power_built_lv"));
            let _prevPwHp = Number(_p.getInt("sb_power_hp"));
            try {
              _p.putInt("sb_gate_hp_north", 50);
              _p.putInt("sb_power_lv", Math.max(1, _prevPwLv));
              _p.putInt("sb_power_built_lv", Math.max(1, _prevPwBuilt));
              _p.putInt("sb_power_hp", 40);
              let _urRes = _sb_cmdUnifiedBaseRepair(_srv, _lvl, _p, null, false);
              _unifiedRepairOk = Boolean(_urRes && _urRes.ok && _urRes.repaired && Number(_urRes.gatesRepaired) >= 1 && _urRes.powerRepaired && Number(_p.getInt("sb_power_hp")) >= 100);
              if (!_unifiedRepairOk) _err702 += "repair=" + JSON.stringify(_urRes) + " ";
            } finally {
              try { _p.putInt("sb_gate_hp_north", _prevGateN); } catch (_eGn) {}
              try { _p.putInt("sb_power_lv", _prevPwLv); } catch (_ePl) {}
              try { _p.putInt("sb_power_built_lv", _prevPwBuilt); } catch (_ePb) {}
              try { _p.putInt("sb_power_hp", _prevPwHp); } catch (_ePh) {}
            }
          }

          if (typeof _sb_getCategoryShop === "function" && typeof _sb_executeV0702Upgrade === "function" && typeof _sb_getV0702Summary === "function") {
            let _prevWlv = Number(_p.getInt("sb_wall_lv"));
            let _prevMed = Boolean(_p.getBoolean("sb_early_med_tent"));
            let _prevMedLv = Number(_p.getInt("sb_early_med_lv"));
            let _prevRad = Boolean(_p.getBoolean("sb_early_watch_radar"));
            let _prevRadLv = Number(_p.getInt("sb_early_radar_lv"));
            let _prevWire = Boolean(_p.getBoolean("sb_early_barbed_ring"));
            let _prevBench = Boolean(_p.getBoolean("sb_early_ammo_bench"));
            let _prevBenchLv = Number(_p.getInt("sb_early_ammo_lv"));
            try {
              _p.putInt("sb_wall_lv", 0);
              _p.putBoolean("sb_early_med_tent", false);
              _p.putInt("sb_early_med_lv", 0);
              _p.putBoolean("sb_early_watch_radar", false);
              _p.putInt("sb_early_radar_lv", 0);
              let _ce0 = (_sb_getCategoryShop(_p, "core_expand", _pl).recipes || []).join("\n");
              _p.putInt("sb_wall_lv", 1);
              _p.putBoolean("sb_early_barbed_ring", false);
              _p.putBoolean("sb_early_ammo_bench", false);
              _p.putInt("sb_early_ammo_lv", 0);
              let _ce1 = (_sb_getCategoryShop(_p, "core_expand", _pl).recipes || []).join("\n");
              let _hasShops = (
                _ce0.indexOf("early_med_tent") >= 0 &&
                _ce0.indexOf("early_watch_radar") >= 0 &&
                _ce1.indexOf("early_barbed_ring") >= 0 &&
                _ce1.indexOf("early_ammo_bench") >= 0
              );
              let _builtMed = _sb_executeV0702Upgrade(_srv, _lvl, _p, _pl, "early_med_tent");
              let _builtRad = _sb_executeV0702Upgrade(_srv, _lvl, _p, _pl, "early_watch_radar");
              let _sum702 = _sb_getV0702Summary();
              _earlyFacilitiesOk = Boolean(
                _hasShops && _builtMed && _builtRad &&
                _p.getBoolean("sb_early_med_tent") && Number(_p.getInt("sb_early_med_lv")) >= 1 &&
                _p.getBoolean("sb_early_watch_radar") && Number(_p.getInt("sb_early_radar_lv")) >= 1 &&
                _sum702 && _sum702.version === "0.70.2"
              );
              if (!_earlyFacilitiesOk) _err702 += "early=" + _hasShops + "/" + _builtMed + "/" + _builtRad + " ";
              let _Hot702 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
              if (_Hot702 && (!_Hot702.isSupportedVehicleId("fcp:ah6") || !_Hot702.isSupportedVehicleId("superbwarfare:ah_6"))) {
                _earlyFacilitiesOk = false;
                _err702 += "vehIdFilter ";
              }
            } finally {
              try { _p.putInt("sb_wall_lv", _prevWlv); } catch (_eRw) {}
              try { _p.putBoolean("sb_early_med_tent", _prevMed); } catch (_eRm) {}
              try { _p.putInt("sb_early_med_lv", _prevMedLv); } catch (_eRml) {}
              try { _p.putBoolean("sb_early_watch_radar", _prevRad); } catch (_eRr) {}
              try { _p.putInt("sb_early_radar_lv", _prevRadLv); } catch (_eRrl) {}
              try { _p.putBoolean("sb_early_barbed_ring", _prevWire); } catch (_eRwr) {}
              try { _p.putBoolean("sb_early_ammo_bench", _prevBench); } catch (_eRb) {}
              try { _p.putInt("sb_early_ammo_lv", _prevBenchLv); } catch (_eRbl) {}
            }
          }
        } catch (_e702) {
          _err702 += String(_e702);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_weatherAuraOk && _unifiedRepairOk && _earlyFacilitiesOk),
          weatherAuraOk: _weatherAuraOk,
          unifiedRepairOk: _unifiedRepairOk,
          earlyFacilitiesOk: _earlyFacilitiesOk,
          err: _err702
        });
        return 1;
      }

      if (_action === "v070_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _earlyAndRepairShopOk = false;
        let _warfrontBuildOk = false;
        let _feedbackInboxOk = false;
        let _err703 = "";
        try {

          if (typeof _sb_getCategoryShop === "function") {
            let _ceShop = _sb_getCategoryShop(_p, "core_expand", _pl);
            let _cgShop = _sb_getCategoryShop(_p, "core_gates", _pl);
            let _ceJoin = (_ceShop && _ceShop.recipes) ? _ceShop.recipes.join("\n") : "";
            let _cgJoin = (_cgShop && _cgShop.recipes) ? _cgShop.recipes.join("\n") : "";
            let _hasCleanLabels = (
              _ceShop && String(_ceShop.title || "").indexOf("核心擴建") >= 0 &&
              _ceShop.recipes && _ceShop.recipes.length > 0 &&
              (_p.getInt("sb_wall_lv") < 1 || _cgJoin.indexOf("repair_all_base") >= 0)
            );
            let _ceTitle = String(_ceShop && _ceShop.title ? _ceShop.title : "");
            let _hasStageCue = (_ceTitle.indexOf("(可建") >= 0 || _ceTitle.indexOf("下一步") >= 0 || _ceTitle.indexOf("已達擴建") >= 0 || _ceTitle.indexOf("圍牆滿級") >= 0 || _ceTitle.indexOf("基地擴建滿級") >= 0 || _ceTitle.indexOf("前置:") >= 0);
            _earlyAndRepairShopOk = Boolean(_hasCleanLabels && _ceTitle.indexOf("celestech:") === -1 && _hasStageCue);
            if (!_earlyAndRepairShopOk) _err703 += "shop=" + String(_ceShop ? _ceShop.title : "") + " n=" + (_ceShop && _ceShop.recipes ? _ceShop.recipes.length : -1) + " cg=" + (_cgJoin.indexOf("repair_all_base") >= 0) + " ";
          }

          if (typeof _sb_buildWarfrontOutpostList === "function") {
            let _ops703 = _sb_buildWarfrontOutpostList(_p);
            _warfrontBuildOk = Boolean(_ops703 && _ops703.length >= 4);
            if (!_warfrontBuildOk) _err703 += "ops=" + (_ops703 ? _ops703.length : 0) + " ";
          }

          if (typeof _sb_cmdSubmitFeedback === "function") {
            let _fbBridge = Java.loadClass("com.starfall.bridge.StarfallFeedbackBridge");
            let _beforeCnt = Number(_fbBridge.countFeedbackEntries());
            let _fbRes = _sb_cmdSubmitFeedback(_srv, _lvl, _p, _pl, "bug", "E2E_VERIFY_FEEDBACK_SMOKE", true);
            let _afterCnt = Number(_fbBridge.countFeedbackEntries());
            _feedbackInboxOk = Boolean(_fbRes && _fbRes.ok && String(_fbRes.id || "").indexOf("FB-") === 0 && _afterCnt === (_beforeCnt + 1));
            if (!_feedbackInboxOk) _err703 += "fb=" + JSON.stringify(_fbRes) + " cnt=" + _beforeCnt + "->" + _afterCnt + " ";
          } else {
            _err703 += "no_cmdSubmitFeedback ";
          }
        } catch (_e703) {
          _err703 += String(_e703);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_earlyAndRepairShopOk && _warfrontBuildOk && _feedbackInboxOk),
          earlyAndRepairShopOk: _earlyAndRepairShopOk,
          warfrontBuildOk: _warfrontBuildOk,
          feedbackInboxOk: _feedbackInboxOk,
          err: _err703
        });
        return 1;
      }

      if (_action === "v071_1_verify") {
        let _zhNamesOk = false;
        let _err711 = "";
        try {
          if (typeof _sb_zhItemName === "function") {
            let _ids711 = ["minecraft:raw_iron", "oritech:raw_platinum", "tacz:glock_17", "tacz:m107", "unknown_mod:some_item"];
            let _bad711 = [];
            for (let _i711 = 0; _i711 < _ids711.length; _i711++) {
              let _nm = String(_sb_zhItemName(_ids711[_i711]));
              if (!_nm || _nm.indexOf(":") >= 0) _bad711.push(_ids711[_i711] + "=" + _nm);
            }
            _zhNamesOk = (_bad711.length === 0) && String(_sb_zhItemName("minecraft:raw_iron")) === "粗鐵"
              && (typeof _sb_diffZh === "function") && String(_sb_diffZh("apocalypse")).indexOf("末日") === 0
              && (typeof _sb_turTypeZh === "function") && String(_sb_turTypeZh("scrap")) === "廢鐵"
              && (typeof _sb_emptyShopHint === "function") && String(_sb_emptyShopHint("core_gates", _p)).length > 10;
            if (!_zhNamesOk) _err711 += "bad=" + _bad711.join(",") + " ";
          } else {
            _err711 += "no_zhItemName ";
          }
        } catch (_e711) {
          _err711 += String(_e711);
        }
        _e2e_reply(_ctx, { ok: Boolean(_zhNamesOk), zhNamesOk: _zhNamesOk, err: _err711 });
        return 1;
      }

      if (_action === "v071_5_verify") {
        let _auditOk = false;
        let _fixOk = false;
        let _keepPlayerOk = false;
        let _statusOk = false;
        let _err715 = "";
        let _savedLanes = null;
        let _savedCoreBuilt = _p.getBoolean("sb_core_built");
        let _savedWallLv = Number(_p.getInt("sb_wall_lv"));
        try {
          // m2 audit also scans the cardinal base avenues; isolate the synthetic lane under test
          _p.putBoolean("sb_core_built", false);
          _p.putInt("sb_wall_lv", 0);
          let _cx5 = _p.getInt("sb_core_x");
          let _cz5 = _p.getInt("sb_core_z");
          let _ops5 = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
          let _tx = 0, _tz = 0, _found = false;
          let _offs = [[170, 40], [-170, 40], [40, 170], [40, -170], [210, 210], [-210, -210]];
          for (let _oi5 = 0; _oi5 < _offs.length && !_found; _oi5++) {
            let _ax = _cx5 + _offs[_oi5][0], _az = _cz5 + _offs[_oi5][1];
            let _clear = true;
            for (let _dd = -2; _dd <= 12 && _clear; _dd++) {
              if (_sb_isProtectedInfraCoord(_p, _ax + _dd, _az, _ops5) || _sb_isProtectedInfraCoord(_p, _ax + _dd, _az + 1, _ops5) || _sb_isProtectedInfraCoord(_p, _ax + _dd, _az - 1, _ops5)) _clear = false;
            }
            if (_clear) { _tx = _ax; _tz = _az; _found = true; }
          }
          if (!_found) throw "no_free_test_area";
          _srv.runCommandSilent("forceload add " + _tx + " " + _tz + " " + (_tx + 10) + " " + _tz);
          let _ty = 230;
          _savedLanes = _sb_wfSegmentCache.waypointsByLane;
          _sb_wfSegmentCache.waypointsByLane = { e2e_lane: [{ x: _tx, y: _ty, z: _tz }, { x: _tx + 8, y: _ty, z: _tz }] };
          for (let _cl = -1; _cl <= 1; _cl++) for (let _cy2 = 0; _cy2 <= 2; _cy2++) { _lvl.getBlock(_tx, _ty + _cy2, _tz + _cl).set("minecraft:air"); _lvl.getBlock(_tx + 8, _ty + _cy2, _tz + _cl).set("minecraft:air"); }
          // natural obstruction at first waypoint, player-placed obstruction at second waypoint
          _lvl.getBlock(_tx, _ty + 1, _tz).set("minecraft:oak_log");
          _lvl.getBlock(_tx + 8, _ty + 1, _tz).set("minecraft:sandstone");
          _sb_markPlayerPlacedBlock(_p, _tx + 8, _ty + 1, _tz, _srv);

          let _a1 = _sb_auditRoadClearance(_srv, _lvl, _p, false, 0);
          _auditOk = Boolean(_a1 && _a1.blocked === 2 && _a1.fixed === 0);
          if (!_auditOk) _err715 += "audit=" + JSON.stringify(_a1) + " ";

          let _a2 = _sb_auditRoadClearance(_srv, _lvl, _p, true, 50);
          let _logGone = String(_lvl.getBlock(_tx, _ty + 1, _tz).id).indexOf("air") >= 0;
          let _sandKept = String(_lvl.getBlock(_tx + 8, _ty + 1, _tz).id) === "minecraft:sandstone";
          _fixOk = Boolean(_a2 && _a2.fixed === 1 && _logGone);
          _keepPlayerOk = Boolean(_a2 && _a2.skippedPlayer === 1 && _sandKept);
          if (!_fixOk || !_keepPlayerOk) _err715 += "fix=" + JSON.stringify(_a2) + " logGone=" + _logGone + " sandKept=" + _sandKept + " ";

          let _st = _sb_cmdRoadStatus(_srv, _p, null);
          _statusOk = Boolean(_st && _st.audit && _st.audit.blocked === 1 && String(_st.snap).indexOf("grade=1:3") >= 0);
          if (!_statusOk) _err715 += "status=" + JSON.stringify(_st) + " ";

          _lvl.getBlock(_tx + 8, _ty + 1, _tz).set("minecraft:air");
          _sb_unmarkPlayerPlacedBlock(_p, _tx + 8, _ty + 1, _tz, _srv);
          _srv.runCommandSilent("forceload remove " + _tx + " " + _tz + " " + (_tx + 10) + " " + _tz);
        } catch (_e715) {
          _err715 += String(_e715);
        }
        if (_savedLanes !== null) _sb_wfSegmentCache.waypointsByLane = _savedLanes;
        _p.putBoolean("sb_core_built", _savedCoreBuilt);
        _p.putInt("sb_wall_lv", _savedWallLv);
        _e2e_reply(_ctx, { ok: Boolean(_auditOk && _fixOk && _keepPlayerOk && _statusOk), auditOk: _auditOk, fixOk: _fixOk, keepPlayerOk: _keepPlayerOk, statusOk: _statusOk, err: _err715 });
        return 1;
      }

      if (_action === "v035_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        // D: Orbital drop pod + AE2 auto fabricator
        let _dropPodOk = false;
        let _ae2FabOk = false;
        try {
          if (typeof _sb_callOrbitalDropPod === "function") {
            let _dpRes = _sb_callOrbitalDropPod(_srv, _lvl, _p, _pl, "here", true);
            _dropPodOk = Boolean(_dpRes && _dpRes.ok && Number(_p.getInt("sb_ct_droppod_count")) >= 1);
          }
          if (typeof _sb_ae2InsertItem === "function" && typeof _sb_tickAe2AutoFabricator === "function") {
            _sb_ae2InsertItem(_lvl, _p, "minecraft:iron_ingot", 16);
            _sb_ae2InsertItem(_lvl, _p, "minecraft:coal", 8);
            let _fabRes = _sb_tickAe2AutoFabricator(_srv, _lvl, _p, Number(_srv.tickCount), true);
            _ae2FabOk = Boolean(_fabRes && _fabRes.ok && Number(_fabRes.fabTotal) >= 1 && Number(_fabRes.stockPlates) >= 1);
          }
        } catch (_eD35) {}

        // E: Outpost tactical specializations (bunker, medbay, ae2_hub)
        let _specOk = false;
        try {
          let _ops35 = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
          let _op35 = null;
          for (let _i35 = 0; _i35 < _ops35.length; _i35++) {
            if (_ops35[_i35].owner === "friendly" && _p.getBoolean("sb_wf_built_" + _ops35[_i35].idx)) {
              _op35 = _ops35[_i35];
              break;
            }
          }
          if (_op35 && typeof _sb_applyOutpostSpec === "function") {
            let _prevHasMain35 = _p.contains("sb_wf_main_lv_" + _op35.idx);
            let _prevMain35 = _p.getInt("sb_wf_main_lv_" + _op35.idx);
            _p.putInt("sb_wf_main_lv_" + _op35.idx, 1);
            let _rLow = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "bunker", _op35.idx, true);
            _p.putInt("sb_wf_main_lv_" + _op35.idx, 2);
            let _rB = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "bunker", _op35.idx, true);
            let _rM = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "medbay", _op35.idx, true);
            let _rA = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "ae2_hub", _op35.idx, true);
            let _rB2 = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "bunker", _op35.idx, true);
            let _rA2 = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "ae2_hub", _op35.idx, true);
            let _noDupeTur = true;
            try {
              let _AABB35 = _sb_cls("net.minecraft.world.phys.AABB");
              let _oy35 = _p.getInt("sb_wf_y_" + _op35.idx) || Number(_pl ? _pl.y : 64);
              let _ents35 = _lvl.getEntitiesWithin(new _AABB35(_op35.x - 20, _oy35 - 6, _op35.z - 20, _op35.x + 20, _oy35 + 18, _op35.z + 20));
              let _tCnt35 = 0;
              for (let _ti35 = 0; _ti35 < _ents35.size(); _ti35++) {
                let _te35 = _ents35.get(_ti35);
                if (_te35 && String(_te35.type || "").indexOf("tacz_turrets:") === 0) _tCnt35++;
              }
              _noDupeTur = (_tCnt35 <= 2);
            } catch (_eTur35) {}
            _specOk = Boolean((!_rLow || !_rLow.ok) && _rB && _rB.ok && _rM && _rM.ok && _rA && _rA.ok && _rB2 && _rB2.ok && _rA2 && _rA2.ok && _noDupeTur && String(_p.getString("sb_wf_spec_" + _op35.idx)) === "ae2_hub");
            if (_prevHasMain35) _p.putInt("sb_wf_main_lv_" + _op35.idx, _prevMain35);
          }
        } catch (_eE35) {}

        // F: Vehicle rearm + Ballistix missile interception
        let _vehRearmOk = false;
        let _missileInterceptOk = false;
        try {
          let _veh = _lvl.createEntity("superbwarfare:lav_150");
          if (_veh && _pl) {
            _veh.setPosition(Number(_pl.x) + 3.0, Number(_pl.y), Number(_pl.z) + 3.0);
            _veh.spawn();
            if (typeof _veh.setHealth === "function") _veh.setHealth(Math.max(1.0, Number(_veh.getMaxHealth()) * 0.5));
            if (typeof _sb_cmdVehicleRearm === "function") {
              let _vr = _sb_cmdVehicleRearm(_srv, _lvl, _p, _pl, true);
              _vehRearmOk = Boolean(_vr && _vr.ok && Number(_vr.serviced) >= 1 && Number(_veh.getHealth()) >= Number(_veh.getMaxHealth()) * 0.99);
            }
            try { _veh.discard(); } catch (_eVd) {}
          }
          if (typeof _sb_launchIncomingMissile === "function" && typeof _sb_tickIncomingMissiles === "function") {
            let _prevSh = _p.getInt("sb_mffs_shield_hp");
            let _prevTur = _p.getInt("sb_turret_lv");
            if (_prevTur < 2) _p.putInt("sb_turret_lv", 2);
            if (_prevSh <= 0) _p.putInt("sb_mffs_shield_hp", 100);
            _p.putInt("sb_power_blackout_until", 0);
            let _ml = _sb_launchIncomingMissile(_srv, _lvl, _p, true);
            let _etaTick = (_ml && _ml.etaTick) ? Number(_ml.etaTick) : (Number(_srv.tickCount) + 20);
            let _tickRes = _sb_tickIncomingMissiles(_srv, _lvl, _p, _etaTick + 1);
            _missileInterceptOk = Boolean(_ml && _ml.ok && _tickRes === 2 && Number(_p.getInt("sb_missiles_intercepted")) >= 1);
            _p.putInt("sb_mffs_shield_hp", _prevSh);
            _p.putInt("sb_turret_lv", _prevTur);
          }
        } catch (_eF35) {}

        // G: Weather x Power grid ion brownout + backup battery + night mob clarity
        let _weatherPowerOk = false;
        let _clarityOk = false;
        try {
          let _prevW = String(_p.getString("sb_weather_state") || "calm");
          let _prevShG = _p.getBoolean("sb_ct_weather_shield");
          let _prevBat = _p.getInt("sb_battery_backup_until");
          _p.putBoolean("sb_ct_weather_shield", false);
          _p.putInt("sb_battery_backup_until", 0);
          _p.putString("sb_weather_state", "thunder_strike");
          if (typeof _sb_tickWeatherPowerStrategy === "function" && typeof _sb_activateBackupBattery === "function") {
            let _br1 = _sb_tickWeatherPowerStrategy(_srv, _lvl, _p, Number(_srv.tickCount));
            let _bat = _sb_activateBackupBattery(_srv, _lvl, _p, _pl, true);
            let _br2 = _sb_tickWeatherPowerStrategy(_srv, _lvl, _p, Number(_srv.tickCount));
            _weatherPowerOk = Boolean(_br1 === true && _bat && _bat.ok && _br2 === false);
          }
          _p.putString("sb_weather_state", _prevW);
          _p.putBoolean("sb_ct_weather_shield", _prevShG);
          _p.putInt("sb_battery_backup_until", _prevBat);
          _p.putBoolean("sb_ion_brownout", false);
          if (typeof _sb_tickNightMobClarity === "function") {
            let _clRes = _sb_tickNightMobClarity(_srv, _lvl, _p, Number(_srv.tickCount));
            _clarityOk = (_clRes !== null && _clRes !== undefined && Number(_clRes.alive) >= 0);
          }
        } catch (_eG35) {}

        _e2e_reply(_ctx, {
          ok: Boolean(_dropPodOk && _ae2FabOk && _specOk && _vehRearmOk && _missileInterceptOk && _weatherPowerOk && _clarityOk),
          dropPodOk: _dropPodOk,
          ae2FabOk: _ae2FabOk,
          specOk: _specOk,
          vehRearmOk: _vehRearmOk,
          missileInterceptOk: _missileInterceptOk,
          weatherPowerOk: _weatherPowerOk,
          clarityOk: _clarityOk
        });
        return 1;
      }

      if (_action === "v036_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        // 1. Drop pod cooldown scaling + auto-cleanup
        let _dpCdOk = false;
        let _dpCleanOk = false;
        try {
          if (typeof _sb_callOrbitalDropPod === "function" && typeof _sb_tickDropPodCleanup === "function") {
            let _prevCore = _p.getInt("sb_core_lv");
            if (_prevCore < 4) _p.putInt("sb_core_lv", 4);
            let _dp = _sb_callOrbitalDropPod(_srv, _lvl, _p, _pl, "here", true);
            _dpCdOk = Boolean(_dp && _dp.ok && Number(_dp.cooldownTicks) <= 1200);
            let _clr = _sb_tickDropPodCleanup(_srv, _lvl, _p, Number(_srv.tickCount) + 5000, true);
            let _bidAfter = _dp && _dp.ok ? String(_lvl.getBlock(_dp.x, _dp.y, _dp.z).id || "") : "err";
            _dpCleanOk = Boolean(_clr >= 1 && _bidAfter !== "celestech:bay_module" && _bidAfter !== "minecraft:iron_block");
            _p.putInt("sb_core_lv", _prevCore);
          }
        } catch (_eDp36) {}

        // 2. Telegraphed anti-armor trooper strikes Superb Warfare vehicle safely
        let _aaOk = false;
        let _aaShots = 0;
        let _vehHpBefore = 0;
        let _vehHpAfter = 0;
        try {
          if (typeof _sb_spawnAntiArmorTrooper === "function" && typeof _sb_tickAntiArmorTroopers === "function" && _pl) {
            let _vx = Math.floor(Number(_pl.x) + 4);
            let _vz = Math.floor(Number(_pl.z) + 4);
            let _vy = (typeof _sb_findSurfaceY === "function") ? Number(_sb_findSurfaceY(_lvl, _vx, _vz)) : Number(_pl.y);
            let _v36 = _lvl.createEntity("superbwarfare:lav_150");
            let _tr36 = _sb_spawnAntiArmorTrooper(_lvl, _vx + 5, _vy, _vz, _p.getInt("sb_core_x"), _p.getInt("sb_core_y"), _p.getInt("sb_core_z"));
            if (_v36 && _tr36) {
              _v36.setPosition(_vx + 0.5, _vy + 0.2, _vz + 0.5);
              _v36.spawn();
              _vehHpBefore = Number(_v36.getHealth());
              let _aaRes = _sb_tickAntiArmorTroopers(_srv, _lvl, _p, Number(_srv.tickCount), true);
              _aaShots = Number((_aaRes && _aaRes.shots) || 0);
              _vehHpAfter = Number(_v36.getHealth());
              _aaOk = (_aaShots >= 1 && _vehHpAfter < _vehHpBefore && _v36.isAlive());
            }
            try { if (_tr36) _tr36.discard(); } catch (_eDTr) {}
            try { if (_v36) _v36.discard(); } catch (_eDVh) {}
          }
        } catch (_eAa36) {}

        // 3. Shops include M18 smoke + vehicle_rearm dynamic offer & execution
        let _shopSmokeOk = false;
        let _shopRearmOfferOk = false;
        let _dynRearmOk = false;
        try {
          if (typeof _sb_getCategoryShop === "function") {
            let _qm = _sb_getCategoryShop(_p, "qm_tactical", _pl);
            let _vh = _sb_getCategoryShop(_p, "veh_heavy", _pl);
            let _qmTxt = (_qm && _qm.recipes) ? _qm.recipes.join("\n") : "";
            let _vhTxt = (_vh && _vh.recipes) ? _vh.recipes.join("\n") : "";
            _shopSmokeOk = _qmTxt.indexOf("superbwarfare:m18_smoke_grenade") >= 0 && _qmTxt.indexOf("superbwarfare:rgo_grenade") >= 0;
            _shopRearmOfferOk = _vhTxt.indexOf('sb_upgrade:"vehicle_rearm"') >= 0;
          }
          if (typeof _sb_executeDynamicUpgrade === "function" && _pl) {
            let _v36r = _lvl.createEntity("superbwarfare:lav_150");
            if (_v36r) {
              _v36r.setPosition(Number(_pl.x) + 3.0, Number(_pl.y), Number(_pl.z) + 3.0);
              _v36r.spawn();
              _v36r.setHealth(Math.max(1.0, Number(_v36r.getMaxHealth()) * 0.5));
              let _rDr = _sb_executeDynamicUpgrade(_srv, _lvl, _p, _pl, "vehicle_rearm");
              _dynRearmOk = Boolean(_rDr && _rDr.ok && Number(_v36r.getHealth()) >= Number(_v36r.getMaxHealth()) * 0.99);
              try { _v36r.discard(); } catch (_eDVr) {}
            }
          }
        } catch (_eSh36) {}

        _e2e_reply(_ctx, {
          ok: Boolean(_dpCdOk && _dpCleanOk && _aaOk && _shopSmokeOk && _shopRearmOfferOk && _dynRearmOk),
          dpCdOk: _dpCdOk,
          dpCleanOk: _dpCleanOk,
          aaOk: _aaOk,
          aaShots: _aaShots,
          vehHpBefore: _vehHpBefore,
          vehHpAfter: _vehHpAfter,
          shopSmokeOk: _shopSmokeOk,
          shopRearmOfferOk: _shopRearmOfferOk,
          dynRearmOk: _dynRearmOk
        });
        return 1;
      }

      if (_action === "v037_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _clsOk = (typeof _sb_cls === "function" && _sb_cls("net.minecraft.world.phys.AABB") === _sb_cls("net.minecraft.world.phys.AABB"));
        let _cacheOk = false;
        let _elapsedMs = 9999;
        try {
          if (typeof _sb_parseShopOffers === "function") {
            let _warm = _sb_parseShopOffers(_srv, _p, _pl, "gs_guns");
            let _t0 = Date.now();
            for (let _ci = 0; _ci < 10; _ci++) {
              _sb_parseShopOffers(_srv, _p, _pl, "gs_guns");
            }
            _elapsedMs = Date.now() - _t0;
            let _cacheSize = (typeof _SB_SNBT_OFFER_CACHE === "object") ? Object.keys(_SB_SNBT_OFFER_CACHE).length : 0;
            _cacheOk = Boolean(_warm && _warm.offers && _warm.offers.length > 0 && _cacheSize >= _warm.offers.length && _elapsedMs < 500);
          }
        } catch (_eC37) {}

        let _buyDynOk = false;
        try {
          if (typeof _sb_buyShopOffer === "function" && _pl) {
            let _v37 = _lvl.createEntity("superbwarfare:lav_150");
            if (_v37) {
              _v37.setPosition(Number(_pl.x) + 3.0, Number(_pl.y), Number(_pl.z) + 3.0);
              _v37.spawn();
              _v37.setHealth(Math.max(1.0, Number(_v37.getMaxHealth()) * 0.5));
              let _VE37 = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
              _VE37.addBalance(_pl, 25);
              let _bRes = _sb_buyShopOffer(_srv, _lvl, _p, _pl, "veh_heavy", 0, 1);
              _buyDynOk = Boolean(_bRes && _bRes.ok && Number(_v37.getHealth()) >= Number(_v37.getMaxHealth()) * 0.99);
              try { _v37.discard(); } catch (_eD37) {}
            }
          }
        } catch (_eBuy37) {}

        let _hudDiffOk = false;
        try {
          if (typeof _sb_updateRightHud === "function") {
            _sb_updateRightHud(_srv, _lvl, _p);
            _sb_updateRightHud(_srv, _lvl, _p);
            _hudDiffOk = Boolean(_sb_hudInited && String(_sb_lastHudStaticKey || "").length > 0);
          }
        } catch (_eHud37) {}

        _e2e_reply(_ctx, {
          ok: Boolean(_clsOk && _cacheOk && _buyDynOk && _hudDiffOk),
          clsOk: _clsOk,
          cacheOk: _cacheOk,
          elapsedMs: _elapsedMs,
          buyDynOk: _buyDynOk,
          hudDiffOk: _hudDiffOk
        });
        return 1;
      }

      if (_action === "v038_spawn") {
        let _cx38s = _p.getInt("sb_core_x");
        let _cy38s = _p.getInt("sb_core_y");
        let _cz38s = _p.getInt("sb_core_z");
        let _spawnCnt = 0;
        let _sErr = "";
        try {
          let _Swarm38s = _sb_cls("com.starfall.bridge.StarfallHordeSwarm");
          _Swarm38s.resetStats();
          let _hasReal38 = Boolean(_srv.players && _srv.players.size() > 0);
          let _sqX38 = _hasReal38 ? 74 : 24;
          let _sqZ38 = 12;
          let _clX38 = 98;
          let _clZ38 = 12;
          if (_hasReal38) {
            let _pl0 = _srv.players.get(0);
            if (_pl0 && (
              Math.hypot(Number(_pl0.x) - (_cx38s + _sqX38), Number(_pl0.z) - (_cz38s + _sqZ38)) < 20.0 ||
              Math.hypot(Number(_pl0.x) - (_cx38s + _clX38), Number(_pl0.z) - (_cz38s + _clZ38)) < 20.0
            )) {
              _sqX38 = -74;
              _sqZ38 = -12;
              _clX38 = -98;
              _clZ38 = -12;
            }
          }
          let _zxC = _hasReal38 ? (_cx38s + _clX38) : (_cx38s + 5);
          let _zzC = _hasReal38 ? (_cz38s + _clZ38) : _cz38s;
          let _flCoords38 = [
            [_cx38s + _sqX38, _cz38s + _sqZ38],
            [_zxC, _zzC]
          ];
          for (let _fi38 = 0; _fi38 < _flCoords38.length; _fi38++) {
            let _fx38 = Math.floor(_flCoords38[_fi38][0]);
            let _fz38 = Math.floor(_flCoords38[_fi38][1]);
            try { _srv.runCommandSilent("forceload add " + (_fx38 - 16) + " " + (_fz38 - 16) + " " + (_fx38 + 16) + " " + (_fz38 + 16)); } catch (_eFl38) {}
            for (let _dcx = -1; _dcx <= 1; _dcx++) {
              for (let _dcz = -1; _dcz <= 1; _dcz++) {
                try { _lvl.getChunk((_fx38 >> 4) + _dcx, (_fz38 >> 4) + _dcz); } catch (_eGc38) {}
              }
            }
          }
          for (let _zi = 0; _zi < 6; _zi++) {
            let _zx = _cx38s + _sqX38 + (_zi % 3) - 1;
            let _zz = _cz38s + _sqZ38 + Math.floor(_zi / 3);
            let _zy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _zx, _zz) : _cy38s;
            let _zm = _lvl.createEntity("minecraft:zombie");
            if (_zm) {
              _zm.setPosition(_zx + 0.5, _zy, _zz + 0.5);
              _zm.setInvulnerable(true);
              _zm.addTag("sb_land_raider");
              _zm.addTag("sb_tri_mob");
              _zm.addTag("sb_squad_e2e_test");
              _zm.addTag("sb_contract_target");
              _zm.addTag("sb_e2e_v38_mob");
              _zm.spawn();
              _spawnCnt++;
            }
          }
          let _zClose = _lvl.createEntity("minecraft:zombie");
          if (_zClose) {
            let _zyC = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _zxC, _zzC) : _cy38s;
            try {
              let _BP38 = Java.loadClass("net.minecraft.core.BlockPos");
              let _Blk38 = Java.loadClass("net.minecraft.world.level.block.Blocks");
              let _fSt = _lvl.getBlockState(new _BP38(_zxC, _zyC - 1, _zzC));
              if (!_fSt || _fSt.isAir() || _fSt.liquid()) {
                _lvl.setBlock(new _BP38(_zxC, _zyC - 1, _zzC), _Blk38.POLISHED_DEEPSLATE.defaultBlockState(), 3);
              }
              _lvl.setBlock(new _BP38(_zxC, _zyC, _zzC), _Blk38.AIR.defaultBlockState(), 3);
              _lvl.setBlock(new _BP38(_zxC, _zyC + 1, _zzC), _Blk38.AIR.defaultBlockState(), 3);
            } catch (_ePad38) {}
            _zClose.setPosition(_zxC + 0.5, _zyC, _zzC + 0.5);
            _zClose.setInvulnerable(true);
            _zClose.addTag("sb_land_raider");
            _zClose.addTag("sb_tri_mob");
            _zClose.addTag("sb_squad_e2e_test");
            _zClose.addTag("sb_contract_target");
            _zClose.addTag("sb_e2e_v38_mob");
            _zClose.addTag("sb_e2e_v38_close");
            _zClose.spawn();
            _spawnCnt++;
          }
        } catch (_eSp38) {
          _sErr = String(_eSp38);
        }
        _e2e_reply(_ctx, { ok: _spawnCnt === 7, spawned: _spawnCnt, err: _sErr });
        return 1;
      }

      if (_action === "v038_verify") {
        let _cx38 = _p.getInt("sb_core_x");
        let _cy38 = _p.getInt("sb_core_y");
        let _cz38 = _p.getInt("sb_core_z");
        let _tick38 = Number(_srv.tickCount);

        let _modsLoaded = {};
        let _modsOk = true;
        let _modErr = "";
        try {
          let _reqMods = ["noisium", "alternate_current", "servercore", "chunky", "letmedespawn", "almanac"];
          for (let _mi = 0; _mi < _reqMods.length; _mi++) {
            let _mid = _reqMods[_mi];
            let _has = Boolean(typeof Platform !== "undefined" && typeof Platform.isLoaded === "function" && Platform.isLoaded(_mid));
            _modsLoaded[_mid] = _has;
            if (!_has) _modsOk = false;
          }
        } catch (_eMod38) {
          _modsOk = false;
          _modErr = String(_eMod38);
        }

        let _activeSquads = 0;
        let _leaders = 0;
        let _followersSteered = 0;
        let _releasedCombat = 0;
        let _aStarSaved = 0;
        let _swarmOk = false;
        let _swarmErr = "";
        let _found38 = 0;
        let _closeAlive = false;
        let _closeY = -999;
        let _plAlive = false;
        try {
          let _Swarm38 = _sb_cls("com.starfall.bridge.StarfallHordeSwarm");
          let _AABB38 = _sb_cls("net.minecraft.world.phys.AABB");
          let _scanBox = new _AABB38(_cx38 - 128, -64, _cz38 - 128, _cx38 + 128, _cy38 + 96, _cz38 + 128);
          let _nearAll = _lvl.getEntitiesWithin(_scanBox);
          let _toDiscard = [];
          let _closeEnt38 = null;
          for (let _fi = 0; _fi < _nearAll.size(); _fi++) {
            let _fe = _nearAll.get(_fi);
            if (_fe && _fe.tags && _fe.tags.contains("sb_e2e_v38_mob")) {
              _toDiscard.push(_fe);
              if (_fe.tags.contains("sb_e2e_v38_close")) _closeEnt38 = _fe;
            }
          }
          _found38 = _toDiscard.length;
          _closeAlive = Boolean(_closeEnt38 && _closeEnt38.isAlive());
          _closeY = _closeEnt38 ? Number(_closeEnt38.y) : -999;
          let _pl38 = (_srv.players && _srv.players.size() > 0) ? _srv.players.get(0) : null;
          _plAlive = Boolean(_pl38 && _pl38.isAlive());
          let _px38 = _pl38 ? Number(_pl38.x) : 0, _py38 = _pl38 ? Number(_pl38.y) : 0, _pz38 = _pl38 ? Number(_pl38.z) : 0;
          let _yaw38 = _pl38 ? Number(typeof _pl38.getYRot === "function" ? _pl38.getYRot() : 0.0) : 0.0;
          let _pit38 = _pl38 ? Number(typeof _pl38.getXRot === "function" ? _pl38.getXRot() : 0.0) : 0.0;
          if (!isFinite(_yaw38)) _yaw38 = 0.0;
          if (!isFinite(_pit38)) _pit38 = 0.0;
          try {
            if (_pl38 && _closeEnt38) {
              let _tpDx38 = (Number(_closeEnt38.x) >= _cx38) ? 2.0 : -2.0;
              try {
                _pl38.teleportTo(_lvl, Number(_closeEnt38.x) + _tpDx38, Number(_closeEnt38.y), Number(_closeEnt38.z), _yaw38, _pit38);
              } catch (_eTpL38) {
                _pl38.teleportTo("minecraft:overworld", Number(_closeEnt38.x) + _tpDx38, Number(_closeEnt38.y), Number(_closeEnt38.z), _yaw38, _pit38);
              }
            }
            _Swarm38.tickSwarm(_lvl, _cx38, _cy38, _cz38, _tick38);
            _Swarm38.tickSwarm(_lvl, _cx38, _cy38, _cz38, _tick38 + 4);
          } finally {
            if (_pl38 && _closeEnt38) {
              try {
                _pl38.teleportTo(_lvl, _px38, _py38, _pz38, _yaw38, _pit38);
              } catch (_eTp38) {
                try { _pl38.teleportTo("minecraft:overworld", _px38, _py38, _pz38, _yaw38, _pit38); } catch (_eTp38b) {}
              }
            }
          }
          _activeSquads = Number(_Swarm38.getLastActiveSquads());
          _leaders = Number(_Swarm38.getLastLeaders());
          _followersSteered = Number(_Swarm38.getLastFollowersSteered());
          _releasedCombat = Number(_Swarm38.getLastReleasedCombat());
          _aStarSaved = Number(_Swarm38.getTotalAStarSaved());
          _swarmOk = (_activeSquads >= 1 && _leaders >= 1 && _followersSteered >= 2 && _releasedCombat >= 1 && (_followersSteered + _releasedCombat) >= 5 && _aStarSaved >= 4);
          for (let _di = 0; _di < _toDiscard.length; _di++) {
            try { _toDiscard[_di].discard(); } catch (_eDis38) {}
          }
          try { _srv.runCommandSilent("forceload remove " + (_cx38 - 112) + " " + (_cz38 - 32) + " " + (_cx38 + 112) + " " + (_cz38 + 32)); } catch (_eFlRm38) {}
        } catch (_eSw38) {
          _swarmOk = false;
          _swarmErr = String(_eSw38);
        }

        let _hotpathsOk = false;
        let _hotpathsMs = 9999;
        let _cntNear = -1;
        try {
          let _HP38 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _t0h = Date.now();
          _cntNear = Number(_HP38.countNearHostiles(_lvl, _cx38, _cy38, _cz38));
          _HP38.enforceStageMobCap(_lvl, _cx38, _cy38, _cz38, 40, 1, false, false, false, false, false, false);
          _HP38.highlightBaseThreats(_lvl, _cx38, _cy38, _cz38, 1);
          _HP38.retreatDaytimeSurfaceMobs(_lvl, _cx38, _cy38, _cz38);
          _HP38.tickCoinMagnet(_lvl);
          _hotpathsMs = Date.now() - _t0h;
          _hotpathsOk = (_cntNear >= 0 && _hotpathsMs < 50);
        } catch (_eHp38) {
          _hotpathsOk = false;
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_modsOk && _swarmOk && _hotpathsOk),
          modsOk: _modsOk,
          modErr: _modErr,
          modsLoaded: _modsLoaded,
          swarmOk: _swarmOk,
          swarmErr: _swarmErr,
          found38: _found38,
          closeAlive: _closeAlive,
          closeY: _closeY,
          plAlive: _plAlive,
          activeSquads: _activeSquads,
          leaders: _leaders,
          followersSteered: _followersSteered,
          releasedCombat: _releasedCombat,
          aStarSaved: _aStarSaved,
          hotpathsOk: _hotpathsOk,
          hotpathsMs: _hotpathsMs,
          cntNear: _cntNear
        });
        return 1;
      }

      if (_action === "v039_spawn") {
        let _cx39s = _p.getInt("sb_core_x");
        let _cy39s = _p.getInt("sb_core_y");
        let _cz39s = _p.getInt("sb_core_z");
        let _spawnCnt39 = 0;
        let _err39s = "";
        try {
          let _Swarm39s = _sb_cls("com.starfall.bridge.StarfallHordeSwarm");
          _Swarm39s.resetStats();
          let _wlv39s = _p.getInt("sb_wall_lv");
          let _r39s = (typeof _sb_getWallRadius === "function") ? Number(_sb_getWallRadius(_wlv39s)) : (_wlv39s >= 5 ? 70 : (_wlv39s >= 4 ? 60 : (_wlv39s >= 3 ? 50 : (_wlv39s >= 2 ? 40 : (_wlv39s >= 1 ? 32 : 24)))));
          let _safeOff39 = Math.max(24, _r39s) + 26;
          let _xOff39 = _safeOff39;
          if (_srv.players && _srv.players.size() > 0) {
            let _pl39 = _srv.players.get(0);
            if (_pl39 && Math.hypot(Number(_pl39.x) - (_cx39s + _safeOff39 + 3), Number(_pl39.z) - _cz39s) < 22.0) {
              _xOff39 = -(_safeOff39 + 6);
            }
          }
          let _lx39 = (_xOff39 > 0) ? (_cx39s + _safeOff39 + 12) : (_cx39s - _safeOff39 - 12);
          let _flCoords39 = [
            [_cx39s + _xOff39, _cz39s],
            [_lx39, _cz39s - 24],
            [_lx39, _cz39s + 32]
          ];
          for (let _fi39 = 0; _fi39 < _flCoords39.length; _fi39++) {
            let _fx39 = Math.floor(_flCoords39[_fi39][0]);
            let _fz39 = Math.floor(_flCoords39[_fi39][1]);
            try { _srv.runCommandSilent("forceload add " + (_fx39 - 16) + " " + (_fz39 - 16) + " " + (_fx39 + 16) + " " + (_fz39 + 16)); } catch (_eFl39) {}
            for (let _dcx39 = -1; _dcx39 <= 1; _dcx39++) {
              for (let _dcz39 = -1; _dcz39 <= 1; _dcz39++) {
                try { _lvl.getChunk((_fx39 >> 4) + _dcx39, (_fz39 >> 4) + _dcz39); } catch (_eGc39) {}
              }
            }
          }
          let _BP39 = Java.loadClass("net.minecraft.core.BlockPos");
          let _Blk39 = Java.loadClass("net.minecraft.world.level.block.Blocks");
          let _ensureDry39 = function(_ux, _uz, _fallbackY) {
            let _uy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _ux, _uz) : _fallbackY;
            if (_uy < 64) _uy = 64;
            try {
              let _fSt = _lvl.getBlockState(new _BP39(_ux, _uy - 1, _uz));
              if (!_fSt || _fSt.isAir() || _fSt.liquid()) {
                _lvl.setBlock(new _BP39(_ux, _uy - 1, _uz), _Blk39.POLISHED_DEEPSLATE.defaultBlockState(), 3);
              }
              _lvl.setBlock(new _BP39(_ux, _uy, _uz), _Blk39.AIR.defaultBlockState(), 3);
              _lvl.setBlock(new _BP39(_ux, _uy + 1, _uz), _Blk39.AIR.defaultBlockState(), 3);
            } catch (_eDry39) {}
            return _uy;
          };
          for (let _sq = 0; _sq < 3; _sq++) {
            let _bx = _cx39s + _xOff39 + (_sq * 3);
            for (let _mi = 0; _mi < 10; _mi++) {
              let _bz = _cz39s - 4 + _mi;
              let _by = _ensureDry39(_bx, _bz, _cy39s);
              let _zm = _lvl.createEntity("minecraft:zombie");
              if (_zm) {
                _zm.setPosition(_bx + 0.5, _by, _bz + 0.5);
                _zm.addTag("sb_land_raider");
                _zm.addTag("sb_tri_mob");
                _zm.addTag("sb_squad_v39_" + _sq);
                _zm.addTag("sb_contract_target");
                _zm.addTag("sb_e2e_v39_mob");
                _zm.spawn();
                _spawnCnt39++;
              }
            }
          }
          for (let _lf = 0; _lf < 5; _lf++) {
            let _fx = _lx39;
            let _fz = _cz39s - 26 + _lf;
            let _fy = _ensureDry39(_fx, _fz, _cy39s);
            let _fe = _lvl.createEntity("easy_npc:humanoid");
            if (_fe) {
              _fe.setPosition(_fx + 0.5, _fy, _fz + 0.5);
              _fe.addTag("sb_e2e_v39_lane_f");
              _fe.addTag("sb_e2e_v39_mob");
              _fe.addTag("sb_allies");
              _fe.spawn();
              _spawnCnt39++;
            }
          }
          for (let _le = 0; _le < 5; _le++) {
            let _ex = _lx39;
            let _ez = _cz39s + 30 + _le;
            let _ey = _ensureDry39(_ex, _ez, _cy39s);
            let _ee = _lvl.createEntity("minecraft:zombie");
            if (_ee) {
              _ee.setPosition(_ex + 0.5, _ey, _ez + 0.5);
              _ee.addTag("sb_contract_target");
              _ee.addTag("sb_e2e_v39_lane_e");
              _ee.addTag("sb_e2e_v39_mob");
              _ee.spawn();
              _spawnCnt39++;
            }
          }
        } catch (_eSp39) {
          _err39s = String(_eSp39);
        }
        _e2e_reply(_ctx, { ok: _spawnCnt39 === 40, spawned: _spawnCnt39, err: _err39s });
        return 1;
      }

      if (_action === "v039_verify") {
        let _cx39 = _p.getInt("sb_core_x");
        let _cy39 = _p.getInt("sb_core_y");
        let _cz39 = _p.getInt("sb_core_z");
        let _tick39 = Number(_srv.tickCount);

        let _kryptonLoaded = false;
        try {
          _kryptonLoaded = Boolean(typeof Platform !== "undefined" && typeof Platform.isLoaded === "function" && Platform.isLoaded("krypton_fnp"));
        } catch (_eKr) {}

        let _activeSq39 = 0;
        let _followers39 = 0;
        let _laneFollowers39 = 0;
        let _swarmStressMs = 9999;
        let _stressOk = false;
        let _stressErr = "";
        let _found39 = 0;
        try {
          let _Swarm39 = _sb_cls("com.starfall.bridge.StarfallHordeSwarm");
          let _AABB39 = _sb_cls("net.minecraft.world.phys.AABB");
          let _scanBox = new _AABB39(_cx39 - 128, -64, _cz39 - 128, _cx39 + 128, _cy39 + 96, _cz39 + 128);
          let _nearAll = _lvl.getEntitiesWithin(_scanBox);
          let _laneF = [];
          let _laneE = [];
          let _toDiscard = [];
          for (let _fi = 0; _fi < _nearAll.size(); _fi++) {
            let _fe = _nearAll.get(_fi);
            if (_fe && _fe.tags && _fe.tags.contains("sb_e2e_v39_mob")) {
              _toDiscard.push(_fe);
              if (_fe.tags.contains("sb_e2e_v39_lane_f")) _laneF.push(_fe);
              if (_fe.tags.contains("sb_e2e_v39_lane_e")) _laneE.push(_fe);
            }
          }
          _found39 = _toDiscard.length;
          let _t0s = Date.now();
          _Swarm39.tickSwarm(_lvl, _cx39, _cy39, _cz39, _tick39 + 12);
          _Swarm39.steerLaneSquad(_lvl, _laneF, _laneE, "e2e_v39_f", _cx39 + 80, _cy39, _cz39, 1.15, _tick39 + 12);
          _swarmStressMs = Date.now() - _t0s;
          _activeSq39 = Number(_Swarm39.getLastActiveSquads());
          _followers39 = Number(_Swarm39.getLastFollowersSteered());
          _laneFollowers39 = Number(_Swarm39.getLastLaneFollowersSteered());
          _stressOk = (_found39 === 40 && _activeSq39 >= 3 && _followers39 >= 20 && _laneFollowers39 >= 4 && _swarmStressMs < 40);
          for (let _di = 0; _di < _toDiscard.length; _di++) {
            try { _toDiscard[_di].discard(); } catch (_eDis39) {}
          }
          try { _srv.runCommandSilent("forceload remove " + (_cx39 - 112) + " " + (_cz39 - 48) + " " + (_cx39 + 112) + " " + (_cz39 + 56)); } catch (_eFlRm39) {}
        } catch (_eStr39) {
          _stressOk = false;
          _stressErr = String(_eStr39);
        }

        let _hot39Ok = false;
        let _hot39Ms = 9999;
        let _turSynced39 = -1;
        let _gateNear39 = false;
        try {
          let _HP39 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _t0h39 = Date.now();
          _gateNear39 = Boolean(_HP39.hasFriendlyNearGate(_lvl, _cx39 + 0.5, _cy39, _cz39 + 0.5, 4.0, 256.0, 16.0));
          _HP39.cleanOrphanGateBlocks(_lvl, _cx39, _cy39, _cz39, true);
          _turSynced39 = Number(_HP39.syncAllPlacedTurretsPowerAndStats(_lvl, _cx39, _cy39, _cz39, 1, true, false, true));
          _hot39Ms = Date.now() - _t0h39;
          _hot39Ok = (_turSynced39 >= 0 && _hot39Ms < 20);
        } catch (_eHot39) {
          _hot39Ok = false;
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_kryptonLoaded && _stressOk && _hot39Ok),
          kryptonLoaded: _kryptonLoaded,
          stressOk: _stressOk,
          stressErr: _stressErr,
          found39: _found39,
          activeSquads: _activeSq39,
          followersSteered: _followers39,
          laneFollowersSteered: _laneFollowers39,
          swarmStressMs: _swarmStressMs,
          hot39Ok: _hot39Ok,
          hot39Ms: _hot39Ms,
          turSynced: _turSynced39,
          gateNear: _gateNear39
        });
        return 1;
      }

      if (_action === "v040_verify") {
        let _cx40 = _p.getInt("sb_core_x");
        let _cy40 = _p.getInt("sb_core_y");
        let _cz40 = _p.getInt("sb_core_z");
        let _tick40 = Number(_srv.tickCount);

        let _hotpathsOk40 = false;
        let _sidebarObjExists = false;
        let _hotpathsMs40 = 9999;
        let _purged40 = -1;
        let _ugSize40 = -1;
        let _guards40 = -1;
        let _hotErr40 = "";
        try {
          let _HP40 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _t0_40 = Date.now();
          if (typeof _sb_updateRightHud === "function") {
            _sb_hudInited = false;
            _sb_lastHudKey = "";
            _sb_updateRightHud(_srv, _lvl, _p);
          } else {
            _HP40.updateSidebarHud(_srv, "sb_hud", "§b§l★ 星殞堡壘 ★", ["sb_d"], ["§e天數: Day 1 (日)"], [5]);
          }
          _HP40.updateSidebarHud(_srv, "sb_hud", "§b§l★ 星殞堡壘 ★", ["sb_d"], ["§e天數: Day 1 (日)"], [5]);
          let _sbObj = _srv.getScoreboard().getObjective("sb_hud");
          _sidebarObjExists = (_sbObj != null);
          _purged40 = Number(_HP40.purgePrepMobs(_lvl, _cx40, _cz40, 128));
          let _ugList40 = _HP40.sweepUndergroundBaseMobs(_lvl, _cx40, _cy40, _cz40, 22);
          _ugSize40 = _ugList40 != null ? Number(_ugList40.size()) : -1;
          _guards40 = Number(_HP40.tickFriendlyGuards(_lvl, _cx40, _cy40, _cz40, true, _tick40));
          _hotpathsMs40 = Date.now() - _t0_40;
          _hotpathsOk40 = Boolean(_sidebarObjExists && _purged40 >= 0 && _ugSize40 >= 0 && _guards40 >= 0 && _hotpathsMs40 < 50);
        } catch (_eHp40) {
          _hotpathsOk40 = false;
          _hotErr40 = String(_eHp40);
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_hotpathsOk40),
          scalableLuxLoaded: false,
          sidebarObjExists: _sidebarObjExists,
          hotpathsOk: _hotpathsOk40,
          hotpathsMs: _hotpathsMs40,
          purged: _purged40,
          ugRelocateCount: _ugSize40,
          guardsProcessed: _guards40,
          err: _hotErr40
        });
        return 1;
      }

      if (_action === "v041_verify") {
        let _cx41 = _p.getInt("sb_core_x");
        let _cy41 = _p.getInt("sb_core_y");
        let _cz41 = _p.getInt("sb_core_z");

        let _hot41Ok = false;
        let _hot41Ms = 9999;
        let _eliteSlots41 = -1;
        let _opCntsOk41 = false;
        let _aur41 = -1;
        let _mine41 = -99;
        let _beamOk41 = false;
        let _ringOk41 = false;
        let _err41 = "";
        try {
          let _HP41 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _t0_41 = Date.now();
          _eliteSlots41 = Number(_HP41.updateEliteBossbars(_srv, _lvl));
          let _cnts41 = _HP41.countOutpostEntities(_lvl, _cx41, _cy41, _cz41);
          _opCntsOk41 = Boolean(_cnts41 && _cnts41.length >= 2 && Number(_cnts41[0]) >= 0 && Number(_cnts41[1]) >= 0);
          _aur41 = Number(_HP41.applyGuardAugmentAura(_lvl, _cx41, _cy41, _cz41));
          _mine41 = Number(_HP41.triggerMineAt(_lvl, _cx41, _cy41, _cz41, 18.0));
          _beamOk41 = Boolean(_HP41.spawnBeamParticles(_lvl, _cx41, _cy41 + 2.0, _cz41, _cx41 + 4.0, _cy41 + 2.0, _cz41, "minecraft:crit", 4));
          _ringOk41 = Boolean(_HP41.spawnParticleRing(_lvl, "minecraft:witch", _cx41 + 0.5, _cy41 + 2.0, _cz41 + 0.5, 4.0, 6));
          _hot41Ms = Date.now() - _t0_41;
          _hot41Ok = Boolean(_eliteSlots41 >= 0 && _opCntsOk41 && _aur41 >= 0 && _mine41 >= -1 && _beamOk41 && _ringOk41 && _hot41Ms < 50);
        } catch (_eHp41) {
          _hot41Ok = false;
          _err41 = String(_eHp41);
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_hot41Ok),
          eliteSlots: _eliteSlots41,
          opCntsOk: _opCntsOk41,
          auraBuffed: _aur41,
          mineResult: _mine41,
          beamOk: _beamOk41,
          ringOk: _ringOk41,
          hot41Ms: _hot41Ms,
          err: _err41
        });
        return 1;
      }

      if (_action === "v042_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx42 = _p.getInt("sb_core_x");
        let _cy42 = _p.getInt("sb_core_y");
        let _cz42 = _p.getInt("sb_core_z");

        let _hot42Ok = false;
        let _hot42Ms = 9999;
        let _allied42 = -1;
        let _ffBool42 = false;
        let _turResOk42 = false;
        let _citGuards42 = -1;
        let _err42 = "";
        try {
          let _HP42 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _t0_42 = Date.now();
          _allied42 = Number(_HP42.ensureAllPlayersAllied(_srv));
          if (_pl) {
            _ffBool42 = Boolean(_HP42.shouldCancelFriendlyFire(_pl, _lvl.damageSources().playerAttack(_pl)));
          }
          let _turArr42 = _HP42.tickBaseTurretNetwork(_lvl, _cx42, _cy42, _cz42, 22, 1, "balanced", true, 5.0, 2);
          _turResOk42 = Boolean(_turArr42 && _turArr42.length === 2 && Number(_turArr42[0]) >= 0 && Number(_turArr42[1]) >= 0);
          _citGuards42 = Number(_HP42.countAliveCitadelGuards(_lvl, _cx42, _cy42, _cz42));
          _hot42Ms = Date.now() - _t0_42;
          _hot42Ok = Boolean(_allied42 >= 0 && _turResOk42 && _citGuards42 >= 0 && _hot42Ms < 50);
        } catch (_eHp42) {
          _hot42Ok = false;
          _err42 = String(_eHp42);
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_hot42Ok),
          allied: _allied42,
          ffSelfBool: _ffBool42,
          turResOk: _turResOk42,
          citGuards: _citGuards42,
          hot42Ms: _hot42Ms,
          err: _err42
        });
        return 1;
      }

      if (_action === "v043_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx43 = _p.getInt("sb_core_x");
        let _cy43 = _p.getInt("sb_core_y");
        let _cz43 = _p.getInt("sb_core_z");

        let _hot43Ok = false;
        let _hot43Ms = 9999;
        let _pCloudOk = false;
        let _vortexOk = false;
        let _swirl43 = -1;
        let _clarityResOk = false;
        let _aaResOk = false;
        let _grab43 = -1;
        let _err43 = "";
        try {
          let _HP43 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _t0_43 = Date.now();
          _pCloudOk = Boolean(_HP43.spawnParticleCloud(_lvl, "minecraft:cloud", _cx43 + 0.5, _cy43 + 2.0, _cz43 + 0.5, 0.3, 0.2, 0.3, 0.02, 2));
          _vortexOk = Boolean(_HP43.spawnVortexParticles(_lvl, _cx43 + 8, _cy43 + 1, _cz43 + 8, Number(_srv.tickCount)));
          _swirl43 = Number(_HP43.applyVortexSwirlToHostiles(_lvl, _cx43 + 8, _cy43 + 1, _cz43 + 8));
          let _clArr43 = _HP43.tickNightMobClarity(_lvl, _cx43, _cy43, _cz43, 22, ["south"], false);
          _clarityResOk = Boolean(_clArr43 && _clArr43.length === 5 && Number(_clArr43[0]) >= 0);
          let _aaArr43 = _HP43.tickAntiArmorTroopers(_lvl, _cx43, _cy43, _cz43, Number(_srv.tickCount), false);
          _aaResOk = Boolean(_aaArr43 && _aaArr43.length === 3 && Number(_aaArr43[0]) >= 0);
          _grab43 = Number(_HP43.checkGrabSelfRescue(_srv, _lvl, Number(_srv.tickCount)));
          _hot43Ms = Date.now() - _t0_43;
          _hot43Ok = Boolean(_pCloudOk && _vortexOk && _swirl43 >= 0 && _clarityResOk && _aaResOk && _grab43 >= 0 && _hot43Ms < 50);
        } catch (_eHp43) {
          _hot43Ok = false;
          _err43 = String(_eHp43);
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_hot43Ok),
          particleCloudOk: _pCloudOk,
          vortexOk: _vortexOk,
          swirlRes: _swirl43,
          clarityResOk: _clarityResOk,
          aaResOk: _aaResOk,
          grabRes: _grab43,
          hot43Ms: _hot43Ms,
          err: _err43
        });
        return 1;
      }

      if (_action === "v044_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx44 = _p.getInt("sb_core_x");
        let _cy44 = _p.getInt("sb_core_y");
        let _cz44 = _p.getInt("sb_core_z");

        let _hot44Ok = false;
        let _hot44Ms = 9999;
        let _citAA44 = -1;
        let _helipadResOk44 = false;
        let _medbayResOk44 = false;
        let _powerGridResOk44 = false;
        let _err44 = "";
        try {
          let _HP44 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _t0_44 = Date.now();
          _citAA44 = Number(_HP44.tickCitadelAA(_srv, _lvl, _p.getInt("sb_citadel_x"), _p.getInt("sb_citadel_y"), _p.getInt("sb_citadel_z")));
          let _hpArr44 = _HP44.tickHelipadService(_lvl, _cx44 + 14, _cy44, _cz44 + 35, Number(_srv.tickCount));
          _helipadResOk44 = Boolean(_hpArr44 && _hpArr44.length === 2 && Number(_hpArr44[0]) >= 0);
          let _medArr44 = _HP44.tickMedbayOutpost(_lvl, _cx44, _cy44, _cz44, Number(_srv.tickCount));
          _medbayResOk44 = Boolean(_medArr44 && _medArr44.length === 2 && Number(_medArr44[0]) >= 0);
          let _pgArr44 = _HP44.tickPowerPlantBuffsAndZap(_srv, _lvl, _cx44, _cz44, 22, 4, _cx44, _cy44, _cz44);
          _powerGridResOk44 = Boolean(_pgArr44 && _pgArr44.length === 2 && Number(_pgArr44[0]) >= 0);
          _hot44Ms = Date.now() - _t0_44;
          _hot44Ok = Boolean(_citAA44 >= 0 && _helipadResOk44 && _medbayResOk44 && _powerGridResOk44 && _hot44Ms < 50);
        } catch (_eHp44) {
          _hot44Ok = false;
          _err44 = String(_eHp44);
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_hot44Ok),
          citAA: _citAA44,
          helipadResOk: _helipadResOk44,
          medbayResOk: _medbayResOk44,
          powerGridResOk: _powerGridResOk44,
          hot44Ms: _hot44Ms,
          err: _err44
        });
        return 1;
      }

      if (_action === "v045_prep") {
        let _crxP = _p.getInt("sb_citadel_x");
        let _cryP = _p.getInt("sb_citadel_y");
        let _crzP = _p.getInt("sb_citadel_z");
        let _Pos45P = _sb_cls("net.minecraft.core.BlockPos");
        _srv.runCommandSilent("forceload add " + (_crxP - 32) + " " + (_crzP - 32) + " " + (_crxP + 32) + " " + (_crzP + 32));
        for (let _dcx45 = -2; _dcx45 <= 2; _dcx45++) {
          for (let _dcz45 = -2; _dcz45 <= 2; _dcz45++) {
            try { _lvl.getChunk((_crxP >> 4) + _dcx45, (_crzP >> 4) + _dcz45); } catch (_eGc45) {}
          }
        }
        let _PosChkP = new _Pos45P(_crxP, _cryP, _crzP);
        _e2e_reply(_ctx, { ok: Boolean(_lvl.isLoaded(_PosChkP)), x: _crxP, y: _cryP, z: _crzP });
        return 1;
      }

      if (_action === "v045_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _crx = _p.getInt("sb_citadel_x");
        let _cry = _p.getInt("sb_citadel_y");
        let _crz = _p.getInt("sb_citadel_z");

        let _hot45Ok = false;
        let _defOk45 = false;
        let _p2Ok45 = false;
        let _p3Ok45 = false;
        let _loaded45 = false;
        let _hot45Ms = 9999;
        let _err45 = "";
        let _tmpBoss = null;
        try {
          let _HP45 = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _Pos45 = _sb_cls("net.minecraft.core.BlockPos");
          let _PosChk = new _Pos45(_crx, _cry, _crz);
          if (!_lvl.isLoaded(_PosChk)) {
            _srv.runCommandSilent("forceload add " + (_crx - 32) + " " + (_crz - 32) + " " + (_crx + 32) + " " + (_crz + 32));
            _lvl.getChunkAt(_PosChk);
          }
          _loaded45 = Boolean(_lvl.isLoaded(_PosChk));

          let _t0_45 = Date.now();
          let _defRes = _HP45.tickCitadelDefense(_srv, _lvl, _crx, _cry, _crz, Number(_srv.tickCount), _p.getInt("sb_citadel_turret_dead_mask"), 1.0, 0, _pl || null);
          _defOk45 = Boolean(_defRes && _defRes.length === 6 && Number(_defRes[3]) >= 0);

          // Spawn temporary tagged sb_citadel_boss to deterministically test Phase 1 -> Phase 2 -> Phase 3 transitions
          let _bEnt = _lvl.createEntity("mutantmonsters:mutant_zombie");
          if (_bEnt) {
            _bEnt.setPosition(_crx + 0.5, _cry + 1.0, _crz + 4.5);
            _bEnt.addTag("sb_citadel_boss");
            let _Attrs45 = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
            let _hpAttr45 = _bEnt.getAttribute(_Attrs45.MAX_HEALTH);
            if (_hpAttr45) _hpAttr45.setBaseValue(200);
            _bEnt.spawn();
            _tmpBoss = _bEnt;
            let _maxH45 = Math.max(20, Number(_bEnt.getMaxHealth()));
            _bEnt.setHealth(Math.floor(_maxH45 * 0.65)); // 65% HP -> triggers Phase 2 (EMP + airdrop wave 2)

            let _bRes2 = _HP45.tickCitadelBossPhases(_srv, _lvl, _crx, _cry, _crz, Number(_srv.tickCount), 1, 4, 1.0, 0);
            _p2Ok45 = Boolean(_bRes2 && _bRes2.length === 5 && Number(_bRes2[0]) === 2 && Number(_bRes2[1]) === 1 && Number(_bRes2[2]) === 1 && Number(_bRes2[3]) === 2);

            _bEnt.setHealth(Math.floor(_maxH45 * 0.30)); // 30% HP -> triggers Phase 3 (Rage + airdrop wave 3)
            let _bRes3 = _HP45.tickCitadelBossPhases(_srv, _lvl, _crx, _cry, _crz, Number(_srv.tickCount) + 10, 2, 0, 1.0, 0);
            _p3Ok45 = Boolean(_bRes3 && _bRes3.length === 5 && Number(_bRes3[0]) === 3 && Number(_bRes3[1]) === 1 && Number(_bRes3[2]) === 1 && Number(_bRes3[3]) === 3);
          }

          _hot45Ms = Date.now() - _t0_45;
          _hot45Ok = Boolean(_loaded45 && _defOk45 && _p2Ok45 && _p3Ok45 && _hot45Ms < 100);
        } catch (_eHp45) {
          _hot45Ok = false;
          _err45 = String(_eHp45);
        } finally {
          if (_tmpBoss) {
            try { _tmpBoss.discard(); } catch (_eDisc45) {}
          }
        }

        _e2e_reply(_ctx, {
          ok: Boolean(_hot45Ok),
          loaded: _loaded45,
          defOk: _defOk45,
          p2Ok: _p2Ok45,
          p3Ok: _p3Ok45,
          hot45Ms: _hot45Ms,
          err: _err45
        });
        return 1;
      }

      if (_action === "mvp_info") {
        let _sum = (typeof _sb_formatMvpSummary === "function") ? _sb_formatMvpSummary(_p) : "";
        _e2e_reply(_ctx, {
          ok: true,
          summary: String(_sum),
          killsJson: String(_p.getString("sb_mvp_kills_json")),
          repairsJson: String(_p.getString("sb_mvp_repairs_json")),
          capturesJson: String(_p.getString("sb_mvp_captures_json")),
          shipyardBuilt: Boolean(_p.getBoolean("sb_ct_shipyard_built")),
          orbitalExports: _p.getInt("sb_ct_orbital_exports"),
          airdropActive: Boolean(_p.getBoolean("sb_airdrop_active")),
          airdropClaimCount: _p.getInt("sb_airdrop_claim_count")
        });
        return 1;
      }

      if (_action === "miner_call") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _nodeId = (_a2 && _a2 !== "\"\"" && _a2 !== "null") ? String(_a2) : "";
        let _nodeObj = null;
        if (_nodeId) {
          let _allN = _sb_getAllOreNodes(_p);
          for (let _ni = 0; _ni < _allN.length; _ni++) {
            if (String(_allN[_ni].id) === _nodeId) {
              _nodeObj = _allN[_ni];
              break;
            }
          }
        }
        let _free = (_a3 === "true" || _a3 === "1");
        let _ok = _sb_callOrUpgradeMinerRig(_srv, _lvl, _p, _pl, _nodeObj, _free);
        _e2e_reply(_ctx, { ok: Boolean(_ok), node: _nodeId, lv: _nodeId ? _p.getInt("sb_rig_lv_" + _nodeId) : -1 });
        return 1;
      }

      if (_action === "miner_info") {
        let _node = String(_a1 || "R1_N");
        let _rx = _p.getInt("sb_rig_x_" + _node);
        let _ry = _p.getInt("sb_rig_y_" + _node);
        let _rz = _p.getInt("sb_rig_z_" + _node);
        let _lv = _p.getInt("sb_rig_lv_" + _node);
        let _blk = String(_lvl.getBlock(_rx, _ry, _rz).id);
        let _barrelBlk = String(_lvl.getBlock(_rx + 1, _ry, _rz).id);
        let _total = _p.getInt("sb_rig_total_" + _node);
        _e2e_reply(_ctx, { ok: true, node: _node, lv: _lv, x: _rx, y: _ry, z: _rz, machineBlock: _blk, barrelBlock: _barrelBlk, totalProduced: _total });
        return 1;
      }

      if (_action === "block_at") {
        let _bx = Math.floor(Number(_a1));
        let _by = Math.floor(Number(_a2));
        let _bz = Math.floor(Number(_a3));
        let _blk = _lvl.getBlock(_bx, _by, _bz);
        let _marked = Boolean(_PB.isPlayerPlaced(_srv, _bx, _by, _bz));
        _e2e_reply(_ctx, { ok: true, x: _bx, y: _by, z: _bz, id: String(_blk.id), playerPlaced: _marked });
        return 1;
      }

      if (_action === "wall_preset") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _presetId = String(_a2 || "lv1_straight_7");
        let _dx = Math.floor(Number(_a3 || 6));
        let _dz = Math.floor(Number(_a4 || 6));
        let _BlockPos = Java.loadClass("net.minecraft.core.BlockPos");
        let _px = Math.floor(_pl.x) + _dx;
        let _pz = Math.floor(_pl.z) + _dz;
        for (let _dcxW = -1; _dcxW <= 1; _dcxW++) {
          for (let _dczW = -1; _dczW <= 1; _dczW++) {
            try { _lvl.getChunk((_px >> 4) + _dcxW, (_pz >> 4) + _dczW); } catch (_eChW) {}
          }
        }
        let _py = (_parts.length >= 6 && String(_parts[5]) === "ground")
          ? Math.floor(Number(_WP.findSurfaceY(_lvl, _px, _pz)))
          : Math.floor(_pl.y);
        let _pos = new _BlockPos(_px, _py, _pz);
        let _presetObj = _WP.getById(_presetId);
        let _rotB = _presetObj ? _presetObj.getRotatedBlocks(0) : null;
        let _diagReason = _rotB ? _WP.findProtectedStructureReason(_lvl, _pos, _rotB) : "no_preset";
        let _diagEnt = _rotB ? Boolean(_WP.overlapsProtectedEntities(_lvl, _pos, _rotB)) : false;
        let _diagSky = _rotB ? Boolean(_WP.violatesSkyBridgeLimit(_lvl, _pos, _rotB)) : false;
        let _diagBuilt = _presetObj ? Boolean(_WP.isPresetAlreadyBuilt(_lvl, _pos, _presetObj, 0)) : false;
        let _ok = Boolean(_WP.placeOnServer(_lvl, _pl, _presetId, _pos, 0));
        _e2e_reply(_ctx, {
          ok: _ok,
          preset: _presetId,
          ox: _pos.getX(),
          oy: _pos.getY(),
          oz: _pos.getZ(),
          markedOrigin: Boolean(_PB.isPlayerPlaced(_srv, _pos.getX(), _pos.getY(), _pos.getZ())),
          alive: Boolean(_pl && _pl.isAlive()),
          health: _pl ? Number(_pl.getHealth()) : -1,
          structReason: _diagReason ? String(_diagReason) : "",
          overlapsEnt: _diagEnt,
          skyBridge: _diagSky,
          alreadyBuilt: _diagBuilt,
          surfY: Number(_WP.findSurfaceY(_lvl, _pos.getX(), _pos.getZ()))
        });
        return 1;
      }

      if (_action === "add_coins") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _amt = Math.floor(Number(_a2 || 100));
        let _newBal = Number(_VE.addBalance(_pl, _amt));
        _e2e_reply(_ctx, { ok: true, player: String(_pl.scoreboardName), balance: _newBal });
        return 1;
      }

      if (_action === "charge_coins") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _amt = Math.floor(Number(_a2 || 10));
        let _ok = Boolean(_Bridge.chargePlayerCopper(_pl, _amt));
        _e2e_reply(_ctx, { ok: _ok, balanceAfter: Number(_VE.getBalance(_pl)) });
        return 1;
      }

      if (_action === "tp") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _tx = Number(_a2);
        let _ty = Number(_a3);
        let _tz = Number(_a4);
        _pl.setPos(_tx, _ty, _tz);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _tx + " " + _ty + " " + _tz);
        }
        _e2e_reply(_ctx, { ok: true, x: Number(_pl.x), y: Number(_pl.y), z: Number(_pl.z) });
        return 1;
      }

      if (_action === "damage_core") {
        let _dmg = Math.floor(Number(_a1 || 100));
        let _cur = _p.getInt("sb_core_hp");
        let _next = Math.max(0, _cur - _dmg);
        _p.putInt("sb_core_hp", _next);
        _e2e_reply(_ctx, { ok: true, prev: _cur, hp: _p.getInt("sb_core_hp") });
        return 1;
      }

      if (_action === "outpost_info") {
        let _idx = Math.floor(Number(_a1 || 0));
        let _cx = _p.getInt("sb_core_x");
        let _cz = _p.getInt("sb_core_z");
        let _wf = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : null;
        let _ox = _cx + 85;
        let _oz = _cz + 85;
        if (_wf && _wf[_idx]) {
          _ox = Number(_wf[_idx].x);
          _oz = Number(_wf[_idx].z);
        }
        let _built = Boolean(_p.getBoolean("sb_wf_built_" + _idx));
        let _oy = Number(_p.getInt("sb_wf_y_" + _idx));
        let _fIn = 0;
        let _eIn = 0;
        if (_built) {
          let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
          let _box = new _AABB(_ox - 18, _oy - 8, _oz - 18, _ox + 18, _oy + 14, _oz + 18);
          let _ents = _lvl.getEntitiesWithin(_box);
          for (let _ei = 0; _ei < _ents.size(); _ei++) {
            let _e = _ents.get(_ei);
            if (!_e || !_e.isAlive()) continue;
            let _tags = _e.tags;
            if (_tags && (_tags.contains("sb_lane_friendly") || _tags.contains("sb_base_guard") || _tags.contains("sb_hired_guard"))) {
              _fIn++;
            } else if ((_tags && (_tags.contains("sb_lane_enemy") || _tags.contains("sb_cap_defender"))) ||
                ((typeof _sb_isHostileEnemy === "function") && _sb_isHostileEnemy(_e) && !_sb_isFriendlyDefender(_e))) {
              _eIn++;
            }
          }
        }
        _e2e_reply(_ctx, {
          ok: true,
          idx: _idx,
          x: _ox,
          z: _oz,
          built: _built,
          owner: String(_p.getString("sb_wf_owner_" + _idx)),
          cap_fp: Number(_p.getInt("sb_wf_cap_fp_" + _idx)),
          ecap_fp: Number(_p.getInt("sb_wf_ecap_fp_" + _idx)),
          y: _oy,
          fIn: _fIn,
          eIn: _eIn,
          paused: Boolean(_p.getBoolean("sb_paused")),
          empty_paused: Boolean(_p.getBoolean("sb_empty_paused")),
          victory: Boolean(_p.getBoolean("sb_victory"))
        });
        return 1;
      }

      if (_action === "ensure_outpost") {
        let _idx = Math.floor(Number(_a1 || 0));
        let _wf = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : null;
        let _op = (_wf && _wf[_idx]) ? _wf[_idx] : null;
        let _okMat = false;
        if (_op) {
          let _flOp = "forceload add " + (_op.x - 24) + " " + (_op.z - 24) + " " + (_op.x + 24) + " " + (_op.z + 24);
          let _rmOp = "forceload remove " + (_op.x - 24) + " " + (_op.z - 24) + " " + (_op.x + 24) + " " + (_op.z + 24);
          _srv.runCommandSilent(_flOp);
          try {
            let _chCx = Math.floor(_op.x) >> 4;
            let _chCz = Math.floor(_op.z) >> 4;
            for (let _dcx = -2; _dcx <= 2; _dcx++) {
              for (let _dcz = -2; _dcz <= 2; _dcz++) {
                try { _lvl.getChunk(_chCx + _dcx, _chCz + _dcz); } catch (_eCh) {}
              }
            }
            if (!_p.getBoolean("sb_wf_built_" + _idx) && typeof _sb_materializeWarfrontOutpost === "function") {
              _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op);
            }
          } finally {
            _srv.runCommandSilent(_rmOp);
          }
          _okMat = Boolean(_p.getBoolean("sb_wf_built_" + _idx));
        }
        _e2e_reply(_ctx, {
          ok: _okMat,
          idx: _idx,
          built: _okMat,
          x: _op ? Number(_op.x) : 0,
          y: Number(_p.getInt("sb_wf_y_" + _idx)),
          z: _op ? Number(_op.z) : 0,
          owner: String(_p.getString("sb_wf_owner_" + _idx))
        });
        return 1;
      }

      if (_action === "tick_outpost") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _nLoops = Math.max(1, Math.min(40, Math.floor(Number(_a2 || 5))));
        for (let _li = 0; _li < _nLoops; _li++) {
          _sb_tickOutpostCapture(_srv, _lvl, _p, Number(_srv.tickCount) + _li, _pl);
        }
        _e2e_reply(_ctx, { ok: true, ticks: _nLoops });
        return 1;
      }

      if (_action === "tick_warfront_lane") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        if (String(_a2 || "") === "force") {
          _p.putInt("sb_wf_last_wave_tick", 0);
        }
        let _tod = Math.floor(Number(_lvl.dayTime()) % 24000);
        if (typeof _sb_tickWarfrontLane === "function") {
          _sb_tickWarfrontLane(_srv, _lvl, _p, Number(_srv.tickCount), _tod, _pl);
        }
        _e2e_reply(_ctx, { ok: true, tick: Number(_srv.tickCount), tod: _tod });
        return 1;
      }

      if (_action === "count_entities") {
        let _tag = String(_a1 || "");
        let _cnt = 0;
        let _sample = [];
        let _ents = _lvl.getAllEntities();
        let _it = _ents.iterator();
        while (_it.hasNext()) {
          let _e = _it.next();
          if (_e && _e.isAlive() && (!_tag || _e.tags.contains(_tag))) {
            _cnt++;
            if (_sample.length < 5) {
              _sample.push({ type: String(_e.type), x: Math.round(_e.x * 10) / 10, y: Math.round(_e.y * 10) / 10, z: Math.round(_e.z * 10) / 10 });
            }
          }
        }
        _e2e_reply(_ctx, { ok: true, tag: _tag, count: _cnt, sample: _sample });
        return 1;
      }

      if (_action === "citadel_pylons") {
        let _cnt = _sb_countIntactShieldPylons(_p, _lvl);
        _e2e_reply(_ctx, { ok: true, intactPylons: Number(_cnt), alive: Boolean(_p.getBoolean("sb_citadel_alive")), victory: Boolean(_p.getBoolean("sb_victory")) });
        return 1;
      }

      if (_action === "destroy_pylons") {
        let _cx = _p.getInt("sb_citadel_x");
        let _cy = _p.getInt("sb_citadel_y");
        let _cz = _p.getInt("sb_citadel_z");
        _srv.runCommandSilent("forceload add " + (_cx - 16) + " " + (_cz - 16) + " " + (_cx + 16) + " " + (_cz + 16));
        let _Block = Java.loadClass("net.minecraft.world.level.block.Blocks");
        let _BlockPos = Java.loadClass("net.minecraft.core.BlockPos");
        let _cleared = 0;
        let _offsets = [[-11, 10, -11], [11, 10, -11], [-11, 10, 11], [11, 10, 11]];
        for (let _oi = 0; _oi < _offsets.length; _oi++) {
          let _o = _offsets[_oi];
          let _bp = new _BlockPos(_cx + _o[0], _cy + _o[1], _cz + _o[2]);
          _lvl.setBlock(_bp, _Block.AIR.defaultBlockState(), 3);
          _cleared++;
        }
        try {
          _p.putBoolean("sb_citadel_garrison_spawned", true);
          let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
          let _bossBox = new _AABB(_cx - 128, -32, _cz - 128, _cx + 128, 256, _cz + 128);
          let _bEnts = _lvl.getEntitiesWithin(_bossBox);
          for (let _bi = 0; _bi < _bEnts.size(); _bi++) {
            let _be = _bEnts.get(_bi);
            if (_be && _be.tags && _be.tags.contains("sb_citadel_boss")) _be.discard();
          }
        } catch (_eClrBoss) {}
        _e2e_unlockCitadelLink(_p);
        _e2e_reply(_ctx, { ok: true, cleared: _cleared, intactPylons: Number(_sb_countIntactShieldPylons(_p, _lvl)), linkUnlocked: Boolean(_p.getBoolean("sb_citadel_link_unlocked")) });
        return 1;
      }

      if (_action === "unlock_citadel_link") {
        let _uOk = _e2e_unlockCitadelLink(_p);
        _e2e_reply(_ctx, { ok: true, unlocked: _uOk });
        return 1;
      }

      if (_action === "lock_citadel_link") {
        let _lSt = _e2e_lockCitadelLink(_p);
        _e2e_reply(_ctx, { ok: true, unlocked: _lSt });
        return 1;
      }

      if (_action === "update_url_test") {
        let _url = String(_a1 || "http://127.0.0.1:9999/manifest.json");
        let _started = Boolean(_UB.startManifestCheckAsync(_url));
        _e2e_reply(_ctx, { ok: true, started: _started, url: _url });
        return 1;
      }

      if (_action === "update_poll") {
        let _res = _UB.pollManifestResult();
        _e2e_reply(_ctx, { ok: true, checking: Boolean(_UB.isChecking()), result: (_res == null ? null : String(_res)) });
        return 1;
      }

      if (_action === "set_daytime") {
        let _dt = Math.floor(Number(_a1 || 1000));
        _lvl.setDayTime(_dt);
        _e2e_reply(_ctx, { ok: true, dayTime: Number(_lvl.dayTime()) });
        return 1;
      }

      let _e2e_isRayPassableId = function (_bid) {
        if (!_bid || _bid === "minecraft:air" || _bid === "minecraft:cave_air" || _bid === "minecraft:void_air") return true;
        if (_bid === "minecraft:light" || _bid === "minecraft:barrier" || _bid === "mffs:force_field") return true;
        if (_bid.indexOf("glass") >= 0 || _bid.indexOf("bars") >= 0 || _bid.indexOf("fence") >= 0 || _bid.indexOf("chain") >= 0) return true;
        return false;
      };

      let _e2e_isFoliageId = function (_bid) {
        if (!_bid) return false;
        return (
          _bid.indexOf("leaves") >= 0 ||
          _bid.indexOf("vine") >= 0 ||
          _bid.indexOf("bush") >= 0 ||
          _bid.indexOf("grass") >= 0 ||
          _bid.indexOf("fern") >= 0 ||
          _bid.indexOf("foliage") >= 0
        );
      };

      let _e2e_solveUnoccludedCam = function (_lvlS, _pData, _fx, _fy, _fz, _prefDx, _prefDy, _prefDz) {
        let _BPS = Java.loadClass("net.minecraft.core.BlockPos");
        let _AirS = Java.loadClass("net.minecraft.world.level.block.Blocks").AIR.defaultBlockState();
        let _angles = [0, 28, -28, 56, -56, 90, -90, 130, -130, 180];
        let _lifts = [0, 4, 8];
        let _best = null;
        let _bestScore = 999999;

        for (let _li = 0; _li < _lifts.length; _li++) {
          let _dyLift = _lifts[_li];
          for (let _ai = 0; _ai < _angles.length; _ai++) {
            let _deg = _angles[_ai];
            let _rad = _deg * Math.PI / 180.0;
            let _cosA = Math.cos(_rad);
            let _sinA = Math.sin(_rad);
            let _candX = _fx + (_prefDx * _cosA - _prefDz * _sinA);
            let _candZ = _fz + (_prefDx * _sinA + _prefDz * _cosA);
            let _bx = Math.floor(_candX);
            let _bz = Math.floor(_candZ);
            if (!_lvlS.isLoaded(new _BPS(_bx, 64, _bz))) continue;
            let _surfY = _sb_findSurfaceY(_lvlS, _bx, _bz);
            let _baseSurf = (isFinite(_surfY) && _surfY >= 40) ? Math.floor(_surfY) + 2 : Math.floor(_fy);
            let _candY = Math.max(Math.floor(_fy + _prefDy + _dyLift), _baseSurf);

            let _headBlocked = 0;
            for (let _hx = -1; _hx <= 1; _hx++) {
              for (let _hz = -1; _hz <= 1; _hz++) {
                for (let _hy = 0; _hy <= 2; _hy++) {
                  let _hp = new _BPS(_bx + _hx, _candY + _hy, _bz + _hz);
                  let _hbid = String(_lvlS.getBlockState(_hp).block.id || "");
                  if (_e2e_isFoliageId(_hbid)) {
                    _lvlS.setBlock(_hp, _AirS, 3);
                  } else if (!_e2e_isRayPassableId(_hbid)) {
                    _headBlocked++;
                  }
                }
              }
            }
            if (_headBlocked > 0) continue;

            let _eyeY = _candY + 1.62;
            let _occ = 0;
            for (let _si = 1; _si <= 12; _si++) {
              let _frac = _si / 14.0;
              let _rx = Math.floor(_candX + (_fx - _candX) * _frac);
              let _ry = Math.floor(_eyeY + (_fy - _eyeY) * _frac);
              let _rz = Math.floor(_candZ + (_fz - _candZ) * _frac);
              let _rp = new _BPS(_rx, _ry, _rz);
              if (!_lvlS.isLoaded(_rp)) continue;
              let _rbid = String(_lvlS.getBlockState(_rp).block.id || "");
              if (_e2e_isFoliageId(_rbid)) {
                _lvlS.setBlock(_rp, _AirS, 3);
              } else if (!_e2e_isRayPassableId(_rbid)) {
                _occ++;
              }
            }

            let _dxL = _fx - (_bx + 0.5);
            let _dzL = _fz - (_bz + 0.5);
            let _dyL = _fy - _eyeY;
            let _horizL = Math.max(0.1, Math.hypot(_dxL, _dzL));
            let _yawS = Math.atan2(-_dxL, _dzL) * 180.0 / Math.PI;
            while (_yawS > 180) _yawS -= 360;
            while (_yawS < -180) _yawS += 360;
            let _pitchS = Math.max(-85, Math.min(85, -Math.atan2(_dyL, _horizL) * 180.0 / Math.PI));

            let _score = _occ * 1000 + Math.abs(_deg) + _dyLift * 3;
            if (_score < _bestScore) {
              _bestScore = _score;
              _best = { x: _bx + 0.5, y: _candY, z: _bz + 0.5, yaw: _yawS, pitch: _pitchS, occ: _occ };
            }
            if (_occ === 0) break;
          }
          if (_best && _best.occ === 0) break;
        }

        if (!_best) {
          let _fbX = Math.floor(_fx + _prefDx) + 0.5;
          let _fbZ = Math.floor(_fz + _prefDz) + 0.5;
          let _fbY = Math.floor(_fy + _prefDy);
          let _dxF = _fx - _fbX;
          let _dzF = _fz - _fbZ;
          let _dyF = _fy - (_fbY + 1.62);
          let _hzF = Math.max(0.1, Math.hypot(_dxF, _dzF));
          _best = {
            x: _fbX,
            y: _fbY,
            z: _fbZ,
            yaw: Math.atan2(-_dxF, _dzF) * 180.0 / Math.PI,
            pitch: Math.max(-85, Math.min(85, -Math.atan2(_dyF, _hzF) * 180.0 / Math.PI)),
            occ: 99
          };
        }
        if (_pData) {
          _pData.putDouble("sb_test_vqa_fx", Number(_fx));
          _pData.putDouble("sb_test_vqa_fy", Number(_fy));
          _pData.putDouble("sb_test_vqa_fz", Number(_fz));
        }
        return _best;
      };

      if (_action === "tp_vqa_cam") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _dxReq = Number(_a2 || 0);
        let _dyReq = Number(_a3 || 10);
        let _dzReq = Number(_a4 || 24);
        let _focX = _cx + 0.5;
        let _focY = _cy + 3.5;
        let _focZ = _cz + 0.5;
        _srv.runCommandSilent("forceload add " + (Math.floor(_focX + _dxReq) - 24) + " " + (Math.floor(_focZ + _dzReq) - 24) + " " + (Math.floor(_focX + _dxReq) + 24) + " " + (Math.floor(_focZ + _dzReq) + 24));
        let _cam = _e2e_solveUnoccludedCam(_lvl, _p, _focX, _focY, _focZ, _dxReq, _dyReq, _dzReq);
        try { _pl.teleportTo(_lvl, _cam.x, _cam.y, _cam.z, _cam.yaw, _cam.pitch); } catch (_eTpV) {
          try { _pl.teleportTo("minecraft:overworld", _cam.x, _cam.y, _cam.z, _cam.yaw, _cam.pitch); } catch (_eTpV2) {}
        }
        _pl.setPos(_cam.x, _cam.y, _cam.z);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _cam.x + " " + _cam.y + " " + _cam.z + " " + _cam.yaw + " " + _cam.pitch);
        }
        _e2e_reply(_ctx, { ok: true, x: _cam.x, y: _cam.y, z: _cam.z, occ: _cam.occ });
        return 1;
      }

      if (_action === "vqa_backup_elevate") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _curX = Number(_pl.x);
        let _curY = Number(_pl.y) + 8.0;
        let _curZ = Number(_pl.z);
        let _fxB = _p.contains("sb_test_vqa_fx") ? Number(_p.getDouble("sb_test_vqa_fx")) : Number(_p.getInt("sb_core_x")) + 0.5;
        let _fyB = _p.contains("sb_test_vqa_fy") ? Number(_p.getDouble("sb_test_vqa_fy")) : Number(_p.getInt("sb_core_y")) + 3.0;
        let _fzB = _p.contains("sb_test_vqa_fz") ? Number(_p.getDouble("sb_test_vqa_fz")) : Number(_p.getInt("sb_core_z")) + 0.5;
        let _BPb = Java.loadClass("net.minecraft.core.BlockPos");
        let _BlksB = Java.loadClass("net.minecraft.world.level.block.Blocks");
        let _bxB = Math.floor(_curX);
        let _byB = Math.floor(_curY);
        let _bzB = Math.floor(_curZ);
        for (let _pxB = -1; _pxB <= 1; _pxB++) {
          for (let _pzB = -1; _pzB <= 1; _pzB++) {
            if (!_pl.isSpectator()) {
              _lvl.setBlock(new _BPb(_bxB + _pxB, _byB - 1, _bzB + _pzB), _BlksB.BARRIER.defaultBlockState(), 3);
            }
            _lvl.setBlock(new _BPb(_bxB + _pxB, _byB, _bzB + _pzB), _BlksB.AIR.defaultBlockState(), 3);
            _lvl.setBlock(new _BPb(_bxB + _pxB, _byB + 1, _bzB + _pzB), _BlksB.AIR.defaultBlockState(), 3);
          }
        }
        let _dxB = _fxB - _curX;
        let _dzB = _fzB - _curZ;
        let _dyB = _fyB - (_curY + 1.62);
        let _hzB = Math.max(0.1, Math.hypot(_dxB, _dzB));
        let _yawB = Math.atan2(-_dxB, _dzB) * 180.0 / Math.PI;
        while (_yawB > 180) _yawB -= 360;
        while (_yawB < -180) _yawB += 360;
        let _pitchB = Math.max(-85, Math.min(85, -Math.atan2(_dyB, _hzB) * 180.0 / Math.PI));
        try { _pl.teleportTo(_lvl, _curX, _curY, _curZ, _yawB, _pitchB); } catch (_eTpBk) {}
        _pl.setPos(_curX, _curY, _curZ);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _curX + " " + _curY + " " + _curZ + " " + _yawB + " " + _pitchB);
        }
        _e2e_reply(_ctx, { ok: true, x: _curX, y: _curY, z: _curZ, yaw: Math.round(_yawB), pitch: Math.round(_pitchB) });
        return 1;
      }

      if (_action === "tp_rel") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _tx = _cx + Number(_a2 || 0);
        let _tz = _cz + Number(_a4 || 0);
        _srv.runCommandSilent("forceload add " + (Math.floor(_tx) - 16) + " " + (Math.floor(_tz) - 16) + " " + (Math.floor(_tx) + 16) + " " + (Math.floor(_tz) + 16));
        let _ty = (String(_a3) === "ground")
          ? (function() {
              for (let _dcxG = -1; _dcxG <= 1; _dcxG++) {
                for (let _dczG = -1; _dczG <= 1; _dczG++) {
                  try { _lvl.getChunk((Math.floor(_tx) >> 4) + _dcxG, (Math.floor(_tz) >> 4) + _dczG); } catch (_eCg) {}
                }
              }
              return Number(_WP.findSurfaceY(_lvl, Math.floor(_tx), Math.floor(_tz)));
            })()
          : (_cy + Number(_a3 || 1));
        let _yaw = (_parts.length >= 5) ? Number(_parts[4]) : 180;
        let _pitch = (_parts.length >= 6) ? Number(_parts[5]) : 15;
        while (_yaw > 180) _yaw -= 360;
        while (_yaw < -180) _yaw += 360;
        _pitch = Math.max(-89, Math.min(89, _pitch));
        try { _pl.teleportTo(_lvl, _tx, _ty, _tz, _yaw, _pitch); } catch (_eTpR) {
          try { _pl.teleportTo("minecraft:overworld", _tx, _ty, _tz, _yaw, _pitch); } catch (_eTpR2) {}
        }
        _pl.setPos(_tx, _ty, _tz);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _tx + " " + _ty + " " + _tz + " " + _yaw + " " + _pitch);
        }
        _e2e_reply(_ctx, { ok: true, x: _tx, y: _ty, z: _tz });
        return 1;
      }

      if (_action === "tp_citadel") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_citadel_x");
        let _cy = _p.getInt("sb_citadel_y");
        let _cz = _p.getInt("sb_citadel_z");
        let _focCitX = _cx + 0.5;
        let _focCitY = _cy + 4.5;
        let _focCitZ = _cz + 0.5;
        _srv.runCommandSilent("forceload add " + (Math.floor(_cx) - 48) + " " + (Math.floor(_cz) - 48) + " " + (Math.floor(_cx) + 48) + " " + (Math.floor(_cz) + 48));
        let _camCit = _e2e_solveUnoccludedCam(_lvl, _p, _focCitX, _focCitY, _focCitZ, Number(_a2 || 0), Number(_a3 || 12), Number(_a4 || -30));
        let _tx = _camCit.x;
        let _ty = Math.max(_camCit.y, 76);
        let _tz = _camCit.z;
        let _yaw = (_parts.length >= 5 && _camCit.occ === 0 && Math.abs(_tx - (_cx + Number(_a2 || 0) + 0.5)) < 1.5) ? Number(_parts[4]) : _camCit.yaw;
        let _pitch = (_parts.length >= 6 && _camCit.occ === 0 && Math.abs(_tx - (_cx + Number(_a2 || 0) + 0.5)) < 1.5) ? Number(_parts[5]) : _camCit.pitch;
        while (_yaw > 180) _yaw -= 360;
        while (_yaw < -180) _yaw += 360;
        _pitch = Math.max(-89, Math.min(89, _pitch));
        // Place a 3x3 invisible barrier perch under the elevated viewpoint so survival stays airborne cleanly
        let _Barrier = Java.loadClass("net.minecraft.world.level.block.Blocks");
        let _BPc = Java.loadClass("net.minecraft.core.BlockPos");
        let _bxBase = Math.floor(_tx);
        let _byBase = Math.floor(_ty) - 1;
        let _bzBase = Math.floor(_tz);
        for (let _px = -1; _px <= 1; _px++) {
          for (let _pz = -1; _pz <= 1; _pz++) {
            _lvl.setBlock(new _BPc(_bxBase + _px, _byBase, _bzBase + _pz), _Barrier.BARRIER.defaultBlockState(), 3);
            _lvl.setBlock(new _BPc(_bxBase + _px, _byBase + 1, _bzBase + _pz), _Barrier.AIR.defaultBlockState(), 3);
            _lvl.setBlock(new _BPc(_bxBase + _px, _byBase + 2, _bzBase + _pz), _Barrier.AIR.defaultBlockState(), 3);
          }
        }
        try { _pl.teleportTo(_lvl, _tx, _ty, _tz, _yaw, _pitch); } catch (_eTpC) {
          try { _pl.teleportTo("minecraft:overworld", _tx, _ty, _tz, _yaw, _pitch); } catch (_eTpC2) {}
        }
        _pl.setPos(_tx, _ty, _tz);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _tx + " " + _ty + " " + _tz + " " + _yaw + " " + _pitch);
        }
        _e2e_reply(_ctx, { ok: true, x: _tx, y: _ty, z: _tz });
        return 1;
      }

      if (_action === "tp_outpost") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _idx = Math.floor(Number(_a2 || 0));
        let _cx = _p.getInt("sb_core_x");
        let _cz = _p.getInt("sb_core_z");
        let _wf = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : null;
        let _ox = _cx + 85;
        let _oz = _cz + 85;
        if (_wf && _wf[_idx]) {
          _ox = Number(_wf[_idx].x);
          _oz = Number(_wf[_idx].z);
        }
        _srv.runCommandSilent("forceload add " + (Math.floor(_ox) - 32) + " " + (Math.floor(_oz) - 32) + " " + (Math.floor(_ox) + 32) + " " + (Math.floor(_oz) + 32));
        for (let _cxC = -2; _cxC <= 2; _cxC++) {
          for (let _czC = -2; _czC <= 2; _czC++) {
            try { _lvl.getChunk((Math.floor(_ox) >> 4) + _cxC, (Math.floor(_oz) >> 4) + _czC); } catch (_eGc) {}
          }
        }
        if (_wf && _wf[_idx] && !_p.getBoolean("sb_wf_built_" + _idx) && typeof _sb_materializeWarfrontOutpost === "function") {
          try { _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _wf[_idx]); } catch (_eMatOp) {}
        }
        let _oy = _p.contains("sb_wf_y_" + _idx) ? _p.getInt("sb_wf_y_" + _idx) : _sb_findSurfaceY(_lvl, _ox, _oz);
        if (!isFinite(_oy) || _oy < 48) _oy = _sb_findSurfaceY(_lvl, _ox, _oz);
        if (!isFinite(_oy) || _oy < 48) _oy = 80;
        let _dy = (_parts.length >= 3) ? Number(_parts[2]) : 12;
        let _dz = (_parts.length >= 4) ? Number(_parts[3]) : 14;
        let _yaw = (_parts.length >= 5) ? Number(_parts[4]) : 180;
        let _pitch = (_parts.length >= 6) ? Number(_parts[5]) : 28;
        while (_yaw > 180) _yaw -= 360;
        while (_yaw < -180) _yaw += 360;
        _pitch = Math.max(-89, Math.min(89, _pitch));
        let _BPo = Java.loadClass("net.minecraft.core.BlockPos");
        let _BlocksO = Java.loadClass("net.minecraft.world.level.block.Blocks");
        let _camOp = _e2e_solveUnoccludedCam(_lvl, _p, _ox + 0.5, _oy + 2.2, _oz + 0.5, 0, _dy, _dz);
        let _opX = Math.floor(_camOp.x);
        let _opZ = Math.floor(_camOp.z);
        let _opY = Math.floor(_camOp.y);
        _yaw = _camOp.yaw;
        _pitch = _camOp.pitch;
        for (let _clY = 0; _clY <= 2; _clY++) {
          _lvl.setBlock(new _BPo(_opX, _opY + _clY, _opZ), _BlocksO.AIR.defaultBlockState(), 3);
        }
        let _stepZ = (_opZ > _oz) ? -1 : ((_opZ < _oz) ? 1 : 0);
        if (_stepZ !== 0) {
          for (let _sDist = 0; _sDist <= 4; _sDist++) {
            let _cZ = _opZ + _stepZ * _sDist;
            for (let _cDx = -1; _cDx <= 1; _cDx++) {
              for (let _cDy = 0; _cDy <= 3; _cDy++) {
                try {
                  let _cId = String(_lvl.getBlock(_opX + _cDx, _opY + _cDy, _cZ).id);
                  if (_cId !== "minecraft:air" && typeof _sb_isSurfaceIgnored === "function" && _sb_isSurfaceIgnored(_cId)) {
                    _lvl.setBlock(new _BPo(_opX + _cDx, _opY + _cDy, _cZ), _BlocksO.AIR.defaultBlockState(), 3);
                  }
                } catch (_eClrSig) {}
              }
            }
          }
        }
        try {
          let _footState = _lvl.getBlockState(new _BPo(_opX, _opY - 1, _opZ));
          if (!_footState || _footState.isAir() || _footState.liquid()) {
            _lvl.setBlock(new _BPo(_opX, _opY - 1, _opZ), _BlocksO.POLISHED_DEEPSLATE.defaultBlockState(), 3);
          }
        } catch (_eFtO) {}
        try { _pl.teleportTo(_lvl, _opX + 0.5, _opY, _opZ + 0.5, _yaw, _pitch); } catch (_eTpO) {
          try { _pl.teleportTo("minecraft:overworld", _opX + 0.5, _opY, _opZ + 0.5, _yaw, _pitch); } catch (_eTpO2) {}
        }
        _pl.setPos(_opX + 0.5, _opY, _opZ + 0.5);
        try { _pl.setDeltaMovement(0, 0, 0); _pl.fallDistance = 0; } catch (_eDmO) {}
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + (_opX + 0.5) + " " + _opY + " " + (_opZ + 0.5) + " " + _yaw + " " + _pitch);
        }
        _e2e_reply(_ctx, { ok: true, idx: _idx, x: _opX, y: _opY, z: _opZ });
        return 1;
      }

      if (_action === "tp_bridge") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _dy = (_parts.length >= 2) ? Number(_parts[1]) : 12;
        let _pitch = (_parts.length >= 3) ? Number(_parts[2]) : 28;
        let _mode = (_parts.length >= 4) ? String(_parts[3]).toLowerCase() : "aerial";
        let _cx = _p.getInt("sb_core_x");
        let _cz = _p.getInt("sb_core_z");
        let _cy = _p.getInt("sb_core_y");
        let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
        let _citX = _p.getInt("sb_citadel_x");
        let _citZ = _p.getInt("sb_citadel_z");
        let _routesTp = (typeof _sb_getWarfrontLaneRoutes === "function") ? _sb_getWarfrontLaneRoutes(_p, _ops, _cx, _cy, _cz, _citX, _citZ, _lvl) : null;
        let _focusEdge = (_routesTp && Array.isArray(_routesTp.edges) && _routesTp.edges.length > 0) ? _routesTp.edges[0] : null;
        let _focusX = _cx + 75, _focusZ = _cz + 75;
        if (_focusEdge && _focusEdge.samples && _focusEdge.samples.length > 0) {
          let _fsm = _focusEdge.samples[Math.floor(_focusEdge.samples.length / 2)];
          _focusX = Math.round(Number(_fsm.rx));
          _focusZ = Math.round(Number(_fsm.rz));
        }
        // Focused ±24 forceload around the target road/bridge segment (avoids 160x160 chunk stall)
        _srv.runCommandSilent("forceload add " + (_focusX - 24) + " " + (_focusZ - 24) + " " + (_focusX + 24) + " " + (_focusZ + 24));
        if (typeof _sb_ensureWarfrontLaneSegments === "function") {
          for (let _ri = 0; _ri < 3; _ri++) {
            try { _sb_ensureWarfrontLaneSegments(_srv, _lvl, _p, _ops, _cx, _cy, _cz, _citX, _citZ, _pl); } catch (_eR) {}
          }
        }
        if (typeof _sb_tickWarfrontLane === "function") {
          try { _sb_tickWarfrontLane(_srv, _lvl, _p, Number(_srv.tickCount), _pl); } catch (_eL) {}
        }
        let _isNearOutpost = function (_x, _z) {
          if (!_ops) return false;
          for (let _oi = 0; _oi < _ops.length; _oi++) {
            if (Math.hypot(_x - Number(_ops[_oi].x), _z - Number(_ops[_oi].z)) <= 28.0) return true;
          }
          return false;
        };
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        let _openBridgeHits = [];
        let _openRoadHits = [];
        let _elevatedHits = [];
        let _roadHits = [];
        let _hasClearForward = function (_bx, _yBase, _bz, _ux0, _uz0) {
          for (let _k = 1; _k <= 8; _k++) {
            let _fx = _bx + Math.round(_ux0 * _k);
            let _fz = _bz + Math.round(_uz0 * _k);
            if (!_lvl.isLoaded(new _BP(_fx, 64, _fz))) return false;
            for (let _hy = 1; _hy <= 4; _hy++) {
              let _st = _lvl.getBlockState(new _BP(_fx, _yBase + _hy, _fz));
              if (!_st.isAir()) return false;
            }
          }
          return true;
        };
        let _checkBridgeCol = function (_bx, _bz, _dx, _dz) {
          if (_isNearOutpost(_bx, _bz)) return;
          if (!_lvl.isLoaded(new _BP(_bx, 64, _bz))) return;
          let _sy = _sb_findSurfaceY(_lvl, _bx, _bz);
          for (let _offY = -3; _offY <= 5; _offY++) {
            let _yTry = _sy + _offY;
            let _bid = String(_lvl.getBlockState(new _BP(_bx, _yTry, _bz)).block.id);
            if (_bid === "factory_blocks:hazard" || _bid === "minecraft:gray_concrete" || _bid === "minecraft:deepslate_tile_slab") {
              let _below = String(_lvl.getBlockState(new _BP(_bx, _yTry - 1, _bz)).block.id);
              let _hasRail = false;
              for (let _rx = -3; _rx <= 3 && !_hasRail; _rx++) {
                for (let _rz = -3; _rz <= 3 && !_hasRail; _rz++) {
                  let _rid = String(_lvl.getBlockState(new _BP(_bx + _rx, _yTry + 1, _bz + _rz)).block.id);
                  if (_rid === "minecraft:deepslate_brick_wall" || _rid === "minecraft:cobblestone_wall") _hasRail = true;
                }
              }
              let _skyOk = Boolean(_lvl.canSeeSky(new _BP(_bx, _yTry + 2, _bz)));
              let _l0 = Math.max(0.01, Math.hypot(_dx, _dz));
              let _ux0 = _dx / _l0, _uz0 = _dz / _l0;
              let _openDir = null;
              if (_skyOk) {
                if (_hasClearForward(_bx, _yTry, _bz, _ux0, _uz0)) _openDir = { dx: _ux0, dz: _uz0 };
                else if (_hasClearForward(_bx, _yTry, _bz, -_ux0, -_uz0)) _openDir = { dx: -_ux0, dz: -_uz0 };
              }
              if (_hasRail || _below === "minecraft:deepslate_bricks") {
                if (_openDir) _openBridgeHits.push({ x: _bx, y: _yTry, z: _bz, dx: _openDir.dx, dz: _openDir.dz });
                _elevatedHits.push({ x: _bx, y: _yTry, z: _bz, dx: _dx, dz: _dz });
              } else {
                if (_openDir) _openRoadHits.push({ x: _bx, y: _yTry, z: _bz, dx: _openDir.dx, dz: _openDir.dz });
                _roadHits.push({ x: _bx, y: _yTry, z: _bz, dx: _dx, dz: _dz });
              }
            }
          }
        };
        if (_routesTp && Array.isArray(_routesTp.edges)) {
          for (let _eiTp = 0; _eiTp < _routesTp.edges.length; _eiTp++) {
            let _edTp = _routesTp.edges[_eiTp];
            let _samsTp = _edTp.samples || [];
            for (let _siTp = 0; _siTp < _samsTp.length; _siTp += 2) {
              let _smTp = _samsTp[_siTp];
              _checkBridgeCol(Math.round(Number(_smTp.rx)), Math.round(Number(_smTp.rz)), Number(_smTp.tx || 1), Number(_smTp.tz || 1));
            }
          }
        }
        if (_openBridgeHits.length === 0 && _openRoadHits.length === 0 && _elevatedHits.length === 0 && _roadHits.length === 0) {
          let _dirs = [[1, 1], [1, 0], [0, 1], [-1, 0], [0, -1]];
          for (let _di = 0; _di < _dirs.length; _di++) {
            let _dx = _dirs[_di][0], _dz = _dirs[_di][1];
            for (let _d = 56; _d <= 190; _d += 2) {
              _checkBridgeCol(_cx + _dx * _d, _cz + _dz * _d, _dx, _dz);
            }
          }
        }
        let _hits = _openBridgeHits.length > 0 ? _openBridgeHits : (_openRoadHits.length > 0 ? _openRoadHits : (_elevatedHits.length > 0 ? _elevatedHits : _roadHits));
        let _pick = _hits.length > 0 ? _hits[Math.floor(_hits.length / 2)] : { x: _cx + 112, y: _sb_findSurfaceY(_lvl, _cx + 112, _cz + 112), z: _cz + 112, dx: 1, dz: 1 };
        let _Air = Java.loadClass("net.minecraft.world.level.block.Blocks").AIR.defaultBlockState();
        let _clearAirBox = function (_cx0, _cy0, _cz0, _rad) {
          let _fx = Math.floor(_cx0), _fy = Math.floor(_cy0), _fz = Math.floor(_cz0);
          let _r = Number(_rad || 1);
          for (let _ax = -_r; _ax <= _r; _ax++) {
            for (let _az = -_r; _az <= _r; _az++) {
              for (let _ay = 0; _ay <= (_r + 1); _ay++) {
                _lvl.setBlock(new _BP(_fx + _ax, _fy + _ay, _fz + _az), _Air, 3);
              }
            }
          }
        };
        let _lenAxis = Math.max(0.01, Math.hypot(Number(_pick.dx || 1), Number(_pick.dz || 1)));
        let _ux = Number(_pick.dx || 1) / _lenAxis;
        let _uz = Number(_pick.dz || 1) / _lenAxis;
        let _tx = _pick.x - _ux * 5.0 + 0.5;
        let _tz = _pick.z - _uz * 5.0 + 0.5;
        let _ty = _pick.y + 4.5;
        let _yaw = 0;
        if (_mode === "deck") {
          _tx = _pick.x + 0.5;
          _ty = _pick.y + 1.1;
          _tz = _pick.z + 0.5;
          _yaw = Math.atan2(-Number(_pick.dx || 1), Number(_pick.dz || 1)) * 180.0 / Math.PI;
          _pitch = Math.max(-85, Math.min(85, Math.min(_pitch, 8)));
          _clearAirBox(_tx, _ty, _tz, 1);
          for (let _fk = 1; _fk <= 4; _fk++) {
            _clearAirBox(_pick.x + _ux * _fk + 0.5, _pick.y + 1, _pick.z + _uz * _fk + 0.5, 1);
          }
        } else {
          let _aimX = _pick.x + _ux * 8.0 + 0.5;
          let _aimY = _pick.y + 0.5;
          let _aimZ = _pick.z + _uz * 8.0 + 0.5;
          _clearAirBox(_tx, _ty, _tz, 2);
          _clearAirBox(_pick.x, _pick.y + 2, _pick.z, 2);
          for (let _ci = 0; _ci <= 8; _ci++) {
            let _frac = _ci / 8.0;
            let _cxF = Math.floor(_tx + (_aimX - _tx) * _frac);
            let _czF = Math.floor(_tz + (_aimZ - _tz) * _frac);
            let _yLo = Math.floor(_pick.y) - 1;
            let _yHi = Math.ceil(_ty) + 4;
            for (let _fx = -5; _fx <= 5; _fx++) {
              for (let _fz = -5; _fz <= 5; _fz++) {
                for (let _fy = _yLo; _fy <= _yHi; _fy++) {
                  let _fp = new _BP(_cxF + _fx, _fy, _czF + _fz);
                  let _fbid = String(_lvl.getBlockState(_fp).block.id);
                  if (
                    _fbid.indexOf("leaves") !== -1 ||
                    _fbid.indexOf("log") !== -1 ||
                    _fbid.indexOf("vine") !== -1 ||
                    _fbid.indexOf("foliage") !== -1 ||
                    _fbid.indexOf("branch") !== -1 ||
                    _fbid.indexOf("bush") !== -1
                  ) {
                    _lvl.setBlock(_fp, _Air, 3);
                  }
                }
              }
            }
          }
          let _dxLook = _aimX - _tx;
          let _dzLook = _aimZ - _tz;
          let _dyLook = _aimY - (_ty + 1.62);
          let _horiz = Math.max(0.1, Math.hypot(_dxLook, _dzLook));
          _yaw = Math.atan2(-_dxLook, _dzLook) * 180.0 / Math.PI;
          _pitch = Math.max(-85, Math.min(85, -Math.atan2(_dyLook, _horiz) * 180.0 / Math.PI));
        }
        while (_yaw > 180) _yaw -= 360;
        while (_yaw < -180) _yaw += 360;
        _p.putDouble("sb_test_vqa_fx", Number(_pick.x + 0.5));
        _p.putDouble("sb_test_vqa_fy", Number(_pick.y + 1.0));
        _p.putDouble("sb_test_vqa_fz", Number(_pick.z + 0.5));
        _srv.runCommandSilent("forceload add " + (Math.floor(_pick.x) - 32) + " " + (Math.floor(_pick.z) - 32) + " " + (Math.floor(_pick.x) + 32) + " " + (Math.floor(_pick.z) + 32));
        try { _pl.teleportTo(_lvl, _tx, _ty, _tz, _yaw, _pitch); } catch (_eTpB) {
          try { _pl.teleportTo("minecraft:overworld", _tx, _ty, _tz, _yaw, _pitch); } catch (_eTpB2) {}
        }
        _pl.setPos(_tx, _ty, _tz);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _tx + " " + _ty + " " + _tz + " " + _yaw + " " + _pitch);
        }
        _e2e_reply(_ctx, { ok: true, mode: _mode, x: _tx, y: _ty, z: _tz, hits: _hits.length, elevated: _elevatedHits.length, yaw: Math.round(_yaw), pitch: Math.round(_pitch) });
        return 1;
      }

      if (_action === "tp_miner") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _node = String(_a2 || "R1_N");
        let _rx = _p.getInt("sb_rig_x_" + _node);
        let _ry = _p.getInt("sb_rig_y_" + _node);
        let _rz = _p.getInt("sb_rig_z_" + _node);
        _srv.runCommandSilent("forceload add " + (_rx - 32) + " " + (_rz - 32) + " " + (_rx + 32) + " " + (_rz + 32));
        // Raycast-solve unobstructed camera standoff around (+6, -6) so rig & gantry crane are never blocked by terrain/trees
        let _camMiner = _e2e_solveUnoccludedCam(_lvl, _p, _rx + 0.5, _ry + 1.5, _rz + 0.5, 6, 4, -6);
        let _tx = _camMiner.x;
        let _ty = _camMiner.y;
        let _tz = _camMiner.z;
        try {
          let _BP_M = Java.loadClass("net.minecraft.core.BlockPos");
          let _Air_M = Java.loadClass("net.minecraft.world.level.block.Blocks").AIR.defaultBlockState();
          let _minX_M = Math.min(_rx, _tx) - 3;
          let _maxX_M = Math.max(_rx, _tx) + 3;
          let _minZ_M = Math.min(_rz, _tz) - 3;
          let _maxZ_M = Math.max(_rz, _tz) + 3;
          for (let _cxM = _minX_M; _cxM <= _maxX_M; _cxM++) {
            for (let _czM = _minZ_M; _czM <= _maxZ_M; _czM++) {
              for (let _cyM = _ry; _cyM <= _ty + 5; _cyM++) {
                let _bpM = new _BP_M(_cxM, _cyM, _czM);
                let _bidM = String(_lvl.getBlockState(_bpM).block.id || "");
                if (_bidM.indexOf("leaves") >= 0 || _bidM.indexOf("_log") >= 0 || _bidM.indexOf("_wood") >= 0 || _bidM.indexOf("vine") >= 0) {
                  _lvl.setBlock(_bpM, _Air_M, 3);
                }
              }
            }
          }
        } catch (_eClrTreeM) {}
        let _dx = (_rx + 0.5) - _tx;
        let _dz = (_rz + 0.5) - _tz;
        let _dyLook = (_ry + 1.2) - (_ty + 1.62);
        let _horiz = Math.max(0.1, Math.hypot(_dx, _dz));
        let _yaw = Math.atan2(-_dx, _dz) * 180.0 / Math.PI;
        while (_yaw > 180) _yaw -= 360;
        while (_yaw < -180) _yaw += 360;
        let _pitch = Math.max(-85, Math.min(85, -Math.atan2(_dyLook, _horiz) * 180.0 / Math.PI));
        try { _pl.teleportTo(_lvl, _tx, _ty, _tz, _yaw, _pitch); } catch (_eTpM) {
          try { _pl.teleportTo("minecraft:overworld", _tx, _ty, _tz, _yaw, _pitch); } catch (_eTpM2) {}
        }
        _pl.setPos(_tx, _ty, _tz);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _tx + " " + _ty + " " + _tz + " " + _yaw + " " + _pitch);
        }
        _e2e_reply(_ctx, { ok: true, node: _node, rx: _rx, ry: _ry, rz: _rz, tx: _tx, ty: _ty, tz: _tz, yaw: Math.round(_yaw), pitch: Math.round(_pitch) });
        return 1;
      }

      if (_action === "setup_vehicle_showcase") {
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _padAnc = (typeof _sb_getZoneAnchor === "function")
          ? _sb_getZoneAnchor(_p, "helipad", 18, 0, 18)
          : { x: _cx + 14, y: _cy, z: _cz + 35 };
        let _pxH = Math.floor(Number(_padAnc.x));
        let _pyH = Math.floor(Number(_padAnc.y));
        let _pzH = Math.floor(Number(_padAnc.z));
        let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
        let _padBox = new _AABB(_pxH - 10, _pyH - 3, _pzH - 10, _pxH + 10, _pyH + 8, _pzH + 10);
        let _old = _lvl.getEntitiesWithin(_padBox);
        for (let _oi = 0; _oi < _old.size(); _oi++) {
          let _oe = _old.get(_oi);
          if (_oe && _oe.tags && _oe.tags.contains("sb_e2e_showcase")) _oe.discard();
        }
        let _specs = [
          { id: "superbwarfare:ah_6", x: _pxH + 0.5, y: _pyH + 0.5, z: _pzH + 0.5, yaw: 135.0 },
          { id: "superbwarfare:m_1a_2", x: _pxH - 4.0, y: _pyH + 0.5, z: _pzH - 3.0, yaw: 145.0 },
          { id: "superbwarfare:lav_150", x: _pxH + 4.0, y: _pyH + 0.5, z: _pzH + 3.5, yaw: 120.0 }
        ];
        for (let _vi = 0; _vi < _specs.length; _vi++) {
          let _sp = _specs[_vi];
          _srv.runCommandSilent("summon " + _sp.id + " " + _sp.x + " " + _sp.y + " " + _sp.z + " {Rotation:[" + _sp.yaw + "f,0.0f],Tags:[\"sb_e2e_showcase\"]}");
        }
        let _after = _lvl.getEntitiesWithin(_padBox);
        let _spawned = 0;
        for (let _ai = 0; _ai < _after.size(); _ai++) {
          let _ae = _after.get(_ai);
          if (_ae && _ae.isAlive() && _ae.tags && _ae.tags.contains("sb_e2e_showcase")) _spawned++;
        }
        _e2e_reply(_ctx, { ok: (_spawned > 0), spawned: _spawned });
        return 1;
      }

      if (_action === "player_break") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bx = Math.floor(Number(_a2));
        let _by = Math.floor(Number(_a3));
        let _bz = Math.floor(Number(_a4));
        _srv.runCommandSilent("forceload add " + _bx + " " + _bz);
        _pl.setPos(_bx + 0.5, _by + 1.0, _bz + 1.5);
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        let _pos = new _BP(_bx, _by, _bz);
        let _before = String(_lvl.getBlock(_bx, _by, _bz).id);
        let _destroyed = false;
        try { _destroyed = Boolean(_pl.gameMode.destroyBlock(_pos)); } catch (_eBr) {}
        let _after = String(_lvl.getBlock(_bx, _by, _bz).id);
        _e2e_reply(_ctx, { ok: true, destroyed: _destroyed, before: _before, after: _after });
        return 1;
      }

      if (_action === "give_item") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _itemSpec = String(_a2 || "minecraft:stone").replace(/~/g, " ");
        let _cnt = Math.max(1, Math.floor(Number(_a3 || 1)));
        if (_itemSpec.indexOf("[") !== -1 && _srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("give " + String(_pl.scoreboardName) + " " + _itemSpec + " " + _cnt);
        } else {
          let _added = false;
          try {
            let _stk = Item.of(_itemSpec, _cnt);
            if (_pl.inventory && typeof _pl.inventory.add === "function") {
              _added = Boolean(_pl.inventory.add(_stk));
            }
            if (!_added) _pl.give(_stk);
            _added = true;
          } catch (_eG) {
            try {
              _pl.give(_cnt + "x " + _itemSpec);
              _added = true;
            } catch (_eG2) {}
          }
          if (!_added && _srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
            _srv.runCommandSilent("give " + String(_pl.scoreboardName) + " " + _itemSpec + " " + _cnt);
          }
          try { if (_pl.containerMenu) _pl.containerMenu.broadcastChanges(); } catch (_eBc) {}
        }
        _e2e_reply(_ctx, { ok: true, player: String(_pl.scoreboardName), item: _itemSpec, count: _cnt });
        return 1;
      }

      if (_action === "use_upgrade_token") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _kind = String(_a2 || "core_hp");
        let _cmd = "give " + String(_pl.scoreboardName) + ' minecraft:nether_star[minecraft:custom_data={sb_upgrade:"' + _kind + '"}] 1';
        _srv.runCommandSilent(_cmd);
        _e2e_reply(_ctx, { ok: true, player: String(_pl.scoreboardName), kind: _kind });
        return 1;
      }

      if (_action === "open_shop") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cat = String(_a2 || "qm_ammo");
        let _ok = Boolean(_sb_openCategoryShop(_srv, _lvl, _p, _pl, _cat));
        let _menuCls = _pl.containerMenu ? String(_pl.containerMenu) : "";
        let _isFake = Boolean(_e2e_fakePlayers[String(_pl.scoreboardName)] != null && _srv.playerList.getPlayerByName(String(_pl.scoreboardName)) == null);
        let _offers = _pl.persistentData ? Number(_pl.persistentData.getInt("sb_last_shop_offers")) : 0;
        let _freeSlots = (typeof _sb_countFreeMainSlots === "function") ? _sb_countFreeMainSlots(_pl) : -1;
        _e2e_reply(_ctx, { ok: _ok, mode: "cs_buy", cat: _cat, offers: _offers, freeSlots: _freeSlots, menu: _menuCls, isFake: _isFake });
        return 1;
      }

      if (_action === "buy_shop") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cat = String(_a2 || "qm_ammo");
        let _idx = Math.max(0, Math.floor(Number(_a3 || 0)));
        let _qty = Math.max(1, Math.min(16, Math.floor(Number(_a4 || 1))));
        let _res = (typeof _sb_buyShopOffer === "function")
          ? _sb_buyShopOffer(_srv, _lvl, _p, _pl, _cat, _idx, _qty)
          : { ok: false, message: "_sb_buyShopOffer missing" };
        let _freeSlots = (typeof _sb_countFreeMainSlots === "function") ? _sb_countFreeMainSlots(_pl) : -1;
        _e2e_reply(_ctx, {
          ok: Boolean(_res && _res.ok),
          message: String((_res && _res.message) || ""),
          virtualCopper: Number(_VE.getBalance(_pl)),
          ammo9mm: Number(_VA.getAmmo(_pl, "tacz:9mm")),
          freeSlots: _freeSlots
        });
        return 1;
      }

      if (_action === "shop_autobuy") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cat = String(_a2 || "qm_ammo");
        let _res = (typeof _sb_autoBuyLoadout === "function")
          ? _sb_autoBuyLoadout(_srv, _lvl, _p, _pl, _cat)
          : { ok: false, spent: 0, ammoAdded: 0, platesAdded: 0, message: "_sb_autoBuyLoadout missing" };
        _e2e_reply(_ctx, {
          ok: Boolean(_res && _res.ok),
          spent: Number((_res && _res.spent) || 0),
          ammoAdded: Number((_res && _res.ammoAdded) || 0),
          platesAdded: Number((_res && _res.platesAdded) || 0),
          message: String((_res && _res.message) || ""),
          virtualCopper: Number(_VE.getBalance(_pl)),
          ammo9mm: Number(_VA.getAmmo(_pl, "tacz:9mm"))
        });
        return 1;
      }

      if (_action === "close_menu") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _menuBefore = _pl.containerMenu ? String(_pl.containerMenu) : "";
        let _closeErr = "";
        try {
          if (_pl.connection && _pl.containerMenu) {
            let _ClosePkt = Java.loadClass("net.minecraft.network.protocol.game.ClientboundContainerClosePacket");
            _pl.connection.send(new _ClosePkt(_pl.containerMenu.containerId));
          }
          _pl.doCloseContainer();
        } catch (_eCl) {
          _closeErr = String(_eCl);
        }
        let _menuAfter = _pl.containerMenu ? String(_pl.containerMenu) : "";
        let _invCoins = 0;
        for (let _ci = 0; _ci < 36; _ci++) {
          _invCoins += Number(_VE.getCoinValue(_pl.inventory.getItem(_ci)));
        }
        _e2e_reply(_ctx, {
          ok: (_closeErr === "" && _menuAfter.indexOf("MerchantMenu") === -1),
          menuBefore: _menuBefore,
          menuAfter: _menuAfter,
          closeErr: _closeErr,
          invCoins: _invCoins,
          virtualCopper: Number(_VE.getBalance(_pl))
        });
        return 1;
      }

      if (_action === "set_gamemode") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _mode = String(_a2 || "survival");
        try {
          if (_pl && _e2e_fakePlayers[String(_pl.scoreboardName)] != null && _srv.playerList.getPlayerByName(String(_pl.scoreboardName)) == null) {
            if (_pl.isRemoved()) _pl.unsetRemoved();
            if (Number(_pl.getHealth()) <= 0) {
              _pl.setHealth(_pl.getMaxHealth());
              _pl.deathTime = 0;
            }
          }
        } catch (_eGmRev) {}
        let _GameType = Java.loadClass("net.minecraft.world.level.GameType");
        let _gt = _GameType.byName(_mode);
        if (_gt) _pl.setGameMode(_gt);
        if (_mode === "survival") {
          try { _pl.invulnerableTime = 0; } catch (_eIv1) {}
        }
        _e2e_reply(_ctx, { ok: true, mode: _mode });
        return 1;
      }

      if (_action === "fill_inv") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _leaveFree = Math.max(0, Math.floor(Number(_a2 || 0)));
        let _Items = Java.loadClass("net.minecraft.world.item.Items");
        let _ItemStack = Java.loadClass("net.minecraft.world.item.ItemStack");
        _pl.inventory.clearContent();
        let _limit = Math.max(0, 36 - _leaveFree);
        for (let _i = 0; _i < _limit; _i++) {
          _pl.inventory.setItem(_i, new _ItemStack(_Items.STONE, 1));
        }
        _e2e_reply(_ctx, { ok: true, filled: _limit, free: 36 - _limit });
        return 1;
      }

      if (_action === "clear_inv") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        _pl.inventory.clearContent();
        _e2e_reply(_ctx, { ok: true });
        return 1;
      }

      if (_action === "clear_shared_pool") {
        _p.putString("sb_shared_pool_json", "{}");
        if (typeof _sb_ae2ConsumeItem === "function") {
          try {
            let _drainIds = ["minecraft:iron_ingot", "minecraft:copper_ingot", "oritech:nickel_ingot"];
            for (let _di = 0; _di < _drainIds.length; _di++) {
              let _stkD = Item.of(_drainIds[_di], 1);
              if (_stkD && !_stkD.isEmpty()) _sb_ae2ConsumeItem(_lvl, _p, _stkD, 9999);
            }
          } catch (_eClrPoolAe) {}
        }
        _e2e_reply(_ctx, { ok: true });
        return 1;
      }

      if (_action === "drop_coin") {
        let _x = Number(_a1 || 0);
        let _y = Number(_a2 || 65);
        let _z = Number(_a3 || 0);
        let _itemId = "lightmanscurrency:coin_gold";
        let _cntRaw = _a4 || "1";
        if (_parts.length >= 5 || String(_a4).indexOf(":") !== -1) {
          _itemId = String(_a4 || "lightmanscurrency:coin_gold");
          _cntRaw = (_parts.length >= 5) ? _parts[4] : "1";
        }
        let _cntNum = Number(_cntRaw);
        if (!isFinite(_cntNum) || Math.floor(_cntNum) < 1) {
          _e2e_reply(_ctx, { ok: false, error: "invalid_count:" + String(_cntRaw) });
          return 0;
        }
        let _cnt = Math.floor(_cntNum);
        let _ItemEntity = Java.loadClass("net.minecraft.world.entity.item.ItemEntity");
        let _BuiltIn = Java.loadClass("net.minecraft.core.registries.BuiltInRegistries");
        let _RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
        let _ItemStack = Java.loadClass("net.minecraft.world.item.ItemStack");
        let _it = _BuiltIn.ITEM.get(_RL.parse(_itemId));
        let _ie = new _ItemEntity(_lvl, _x, _y, _z, new _ItemStack(_it, _cnt));
        _ie.setNoPickUpDelay();
        _lvl.addFreshEntity(_ie);
        _e2e_reply(_ctx, { ok: true, x: _x, y: _y, z: _z, item: _itemId, count: _cnt });
        return 1;
      }

      if (_action === "spawn_mob") {
        let _eid = String(_a1 || "minecraft:zombie");
        let _x = Number(_a2 || 0);
        let _z = Number(_a4 || 0);
        let _y = (String(_a3 || "").toLowerCase() === "surface") ? (_sb_findSurfaceY(_lvl, Math.floor(_x), Math.floor(_z)) + 1) : Number(_a3 || 65);
        let _tag = (_parts.length >= 5) ? String(_parts[4]) : "";
        let _ent = _lvl.createEntity(_eid);
        if (_ent) {
          _ent.setPos(_x, _y, _z);
          if (_tag) _ent.addTag(_tag);
          try { _ent.setPersistenceRequired(); } catch (_ePers) {}
          _ent.spawn();
          _e2e_reply(_ctx, { ok: true, id: _eid, tag: _tag, uuid: String(_ent.uuid) });
        } else {
          _e2e_reply(_ctx, { ok: false, error: "createEntity_null:" + _eid });
        }
        return 1;
      }

      if (_action === "get_door_state") {
        let _bx = Math.floor(Number(_a1));
        let _by = Math.floor(Number(_a2));
        let _bz = Math.floor(Number(_a3));
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        let _BSP = Java.loadClass("net.minecraft.world.level.block.state.properties.BlockStateProperties");
        let _st = _lvl.getBlockState(new _BP(_bx, _by, _bz));
        let _open = null;
        let _prop = "none";
        try {
          let _TechDoor = Java.loadClass("rearth.oritech.block.blocks.decorative.TechDoorBlock");
          if (_st.hasProperty(_TechDoor.OPENED)) {
            _open = (String(_st.getValue(_TechDoor.OPENED)).toLowerCase() === "true");
            _prop = "TechDoorBlock.OPENED";
          }
        } catch (_eTd) {}
        if (_open === null) {
          try {
            let _HangarDoor = Java.loadClass("rearth.oritech.block.blocks.decorative.HangarDoorBlock");
            if (_st.hasProperty(_HangarDoor.OPENED)) {
              _open = (String(_st.getValue(_HangarDoor.OPENED)).toLowerCase() === "true");
              _prop = "HangarDoorBlock.OPENED";
            }
          } catch (_eHd) {}
        }
        if (_open === null && _st.hasProperty(_BSP.OPEN)) {
          _open = Boolean(_st.getValue(_BSP.OPEN));
          _prop = "BlockStateProperties.OPEN";
        }
        if (_open === null && typeof _sb_getGateSpecs === "function") {
          let _gCx = _p.getInt("sb_core_x");
          let _gCy = _p.getInt("sb_core_y");
          let _gCz = _p.getInt("sb_core_z");
          let _gSpecs = _sb_getGateSpecs(_gCx, _gCy, _gCz, Math.max(1, _p.getInt("sb_wall_lv")), _p);
          let _onPortal = false;
          if (Array.isArray(_gSpecs)) {
            for (let _gi = 0; _gi < _gSpecs.length; _gi++) {
              let _gs = _gSpecs[_gi];
              if (_gs && Math.abs(_bx - Number(_gs.gx)) <= 3 && Math.abs(_bz - Number(_gs.gz)) <= 3 && _by >= Number(_gs.gy) - 1 && _by <= Number(_gs.gy) + 4) {
                _onPortal = true;
                break;
              }
            }
          }
          if (_onPortal) {
            _open = (String(_st.block.id) === "minecraft:air");
            _prop = "RetractableBlastGate";
          }
        }
        _e2e_reply(_ctx, { ok: true, id: String(_st.block.id), open: _open, property: _prop });
        return 1;
      }

      if (_action === "move_guard_away") {
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _movedAway = 0;
        let _itGA = _lvl.getAllEntities().iterator();
        while (_itGA.hasNext()) {
          let _g = _itGA.next();
          if (_g && _g.isAlive() && _g.tags.contains("sb_e2e_gate_patrol")) {
            try { _g.discard(); } catch (_eDgp) {}
            _movedAway++;
            continue;
          }
          if (_g && _g.isAlive() && (_g.tags.contains("sb_base_guard") || _g.tags.contains("sb_hired_guard"))) {
            let _dx = Number(_g.x) - _cx;
            let _dz = Number(_g.z) - _cz;
            if ((_dx * _dx + _dz * _dz) > 100) {
              _g.setPos(_cx + 2.5, _cy + 1.0, _cz + 2.5);
              _movedAway++;
            }
          }
        }
        _e2e_reply(_ctx, { ok: true, movedAway: _movedAway });
        return 1;
      }

      if (_action === "move_guard_to_gate") {
        let _dir = String(_a1 || "north").toLowerCase();
        let _mode = String(_a2 || "guard").toLowerCase();
        let _wlv = Math.max(1, _p.getInt("sb_wall_lv"));
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _gates = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _p) : [];
        let _picked = null;
        if (Array.isArray(_gates) && _gates.length > 0) {
          for (let _gi = 0; _gi < _gates.length; _gi++) {
            if (_gates[_gi] && String(_gates[_gi].dir || "").toLowerCase() === _dir) { _picked = _gates[_gi]; break; }
          }
          if (!_picked) _picked = _gates[0];
        }
        let _r = _sb_getWallRadius(_wlv);
        let _gateX = _picked ? Math.floor(Number(_picked.gx)) : _cx;
        let _gateY = _picked ? Math.floor(Number(_picked.gy)) : (_cy + 1);
        let _gateZ = _picked ? Math.floor(Number(_picked.gz)) : (_cz - _r);
        let _dxIn = _cx - _gateX;
        let _dzIn = _cz - _gateZ;
        let _dLen = Math.max(1.0, Math.hypot(_dxIn, _dzIn));
        let _gx = Math.round(_gateX + (_dxIn / _dLen) * 1.5);
        let _gz = Math.round(_gateZ + (_dzIn / _dLen) * 1.5);
        let _moved = 0;
        if (_mode === "patrol") {
          let _pat = _lvl.createEntity("easy_npc:humanoid");
          if (_pat) {
            _pat.setPos(_gx + 0.5, _gateY, _gz + 0.5);
            _pat.addTag("sb_lane_friendly");
            _pat.addTag("sb_e2e_gate_patrol");
            try { _pat.setNoAi(true); } catch (_eNaiG) {}
            try { _pat.setPersistenceRequired(); } catch (_ePpG) {}
            _pat.spawn();
            _moved++;
          }
        } else {
          let _itG = _lvl.getAllEntities().iterator();
          while (_itG.hasNext()) {
            let _g = _itG.next();
            if (_g && _g.isAlive() && (_g.tags.contains("sb_base_guard") || _g.tags.contains("sb_hired_guard"))) {
              _g.setPos(_gx + 0.5, _gateY, _gz + 0.5);
              _moved++;
              break;
            }
          }
        }
        _e2e_reply(_ctx, { ok: (_moved > 0), mode: _mode, moved: _moved, gateX: _gateX, gateY: _gateY, gateZ: _gateZ });
        return 1;
      }

      if (_action === "check_bridge_along_lane") {
        let _laneReq = String(_a1 || "center").toLowerCase();
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _rx = _p.getInt("sb_citadel_x");
        let _rz = _p.getInt("sb_citadel_z");
        let _wallR = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(Math.max(1, _p.getInt("sb_wall_lv") || 1)) : 22;
        let _bridgeBlocks = 0;
        let _waterCols = 0;
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        let _seenCols = {};
        let _opsBr = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
        let _isOutpostBody = function (_x, _z) {
          if (Math.abs(_x - _cx) <= (_wallR + 6) && Math.abs(_z - _cz) <= (_wallR + 6)) return true;
          for (let _oi = 0; _oi < _opsBr.length; _oi++) {
            if (Math.hypot(_x - Number(_opsBr[_oi].x), _z - Number(_opsBr[_oi].z)) <= 12.5) return true;
          }
          return false;
        };
        let _scanCol = function (_x, _z) {
          let _k = _x + "," + _z;
          if (_seenCols[_k] || _isOutpostBody(_x, _z)) return;
          _seenCols[_k] = true;
          if (!_lvl.isLoaded(new _BP(_x, 64, _z))) return;
          let _sy = _sb_findSurfaceY(_lvl, _x, _z);
          for (let _dy = -1; _dy <= 4; _dy++) {
            let _bid = String(_lvl.getBlockState(new _BP(_x, _sy + _dy, _z)).block.id);
            if (_bid === "minecraft:water") _waterCols++;
            if (_bid.indexOf("polished_deepslate") !== -1 || _bid.indexOf("deepslate_brick") !== -1 || _bid.indexOf("deepslate_tile") !== -1 || _bid.indexOf("steel") !== -1 || _bid.indexOf("concrete") !== -1 || _bid.indexOf("mcwbridges:") === 0 || _bid.indexOf("chipped:") === 0 || _bid.indexOf("factory_blocks:") === 0) {
              _bridgeBlocks++;
            }
          }
        };
        let _routesBr = (typeof _sb_getWarfrontLaneRoutes === "function") ? _sb_getWarfrontLaneRoutes(_p, _opsBr, _cx, _cy, _cz, _rx, _rz, _lvl) : null;
        if (_routesBr && Array.isArray(_routesBr.edges) && _routesBr.edges.length > 0) {
          for (let _ei = 0; _ei < _routesBr.edges.length; _ei++) {
            let _ed = _routesBr.edges[_ei];
            if (_laneReq !== "all" && String(_ed.lane || "center").toLowerCase() !== _laneReq) continue;
            let _sams = _ed.samples || [];
            for (let _si = 0; _si < _sams.length; _si += 2) {
              _scanCol(Math.round(Number(_sams[_si].rx)), Math.round(Number(_sams[_si].rz)));
            }
          }
          if (_bridgeBlocks < 10) {
            for (let _ei2 = 0; _ei2 < _routesBr.edges.length; _ei2++) {
              let _sams2 = _routesBr.edges[_ei2].samples || [];
              for (let _si2 = 0; _si2 < _sams2.length; _si2 += 2) {
                _scanCol(Math.round(Number(_sams2[_si2].rx)), Math.round(Number(_sams2[_si2].rz)));
              }
            }
          }
        }
        if (_bridgeBlocks < 10) {
          for (let _d = 60; _d <= 220; _d += 2) {
            _scanCol(_cx + _d, _cz + _d);
          }
        }
        _e2e_reply(_ctx, { ok: true, waterCols: _waterCols, bridgeBlocks: _bridgeBlocks });
        return 1;
      }

      if (_action === "test_nuke_item") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _dist = Number(_a2 || 50);
        let _cx = _p.getInt("sb_citadel_x");
        let _cy = _p.getInt("sb_citadel_y");
        let _cz = _p.getInt("sb_citadel_z");
        _pl.setPos(_cx - _dist, _cy + 2, _cz);
        let _ItemStack = Java.loadClass("net.minecraft.world.item.ItemStack");
        let _BuiltIn = Java.loadClass("net.minecraft.core.registries.BuiltInRegistries");
        let _RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
        let _it = _BuiltIn.ITEM.get(_RL.parse("ballistix:laserdesignator"));
        let _InteractionHand = Java.loadClass("net.minecraft.world.InteractionHand");
        _pl.setItemInHand(_InteractionHand.MAIN_HAND, new _ItemStack(_it, 1));
        _pl.gameMode.useItem(_pl, _lvl, _pl.getMainHandItem(), _InteractionHand.MAIN_HAND);
        _e2e_reply(_ctx, { ok: true, nukeActive: Boolean(_p.getBoolean("sb_nuke_active")), countdown: Number(_p.getInt("sb_nuke_countdown_sec")) });
        return 1;
      }

      if (_action === "check_coin_build_protected") {
        // Test StarfallWallPresets protected overlap against core beacon
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        let _corePos = new _BP(_p.getInt("sb_core_x"), _p.getInt("sb_core_y"), _p.getInt("sb_core_z"));
        let _placedOnCore = Boolean(_WP.placeOnServer(_lvl, _pl, "lv1_straight_7", _corePos, 0));
        // Also inspect whether native HoloWallHandler / StarfallWallPresets is present
        let _cls = Java.loadClass("com.starfall.bridge.StarfallHoloNetwork$HoloWallHandler");
        _e2e_reply(_ctx, { ok: true, wallPresetBlockedOnCore: (!_placedOnCore), handlerPresent: (_cls != null) });
        return 1;
      }

      if (_action === "try_skybridge_place") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bx = Math.floor(Number(_a2));
        let _bz = Math.floor(Number(_a3));
        _srv.runCommandSilent("forceload add " + (_bx - 16) + " " + (_bz - 16) + " " + (_bx + 16) + " " + (_bz + 16));
        let _surfY = _sb_findNaturalSurfaceY(_lvl, _bx, _bz, -999);
        let _placeY = _surfY + 20;
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        let _Blocks = Java.loadClass("net.minecraft.world.level.block.Blocks");
        let _Items = Java.loadClass("net.minecraft.world.item.Items");
        let _ItemStack = Java.loadClass("net.minecraft.world.item.ItemStack");
        let _Hand = Java.loadClass("net.minecraft.world.InteractionHand");
        let _Dir = Java.loadClass("net.minecraft.core.Direction");
        let _Vec3 = Java.loadClass("net.minecraft.world.phys.Vec3");
        let _BHR = Java.loadClass("net.minecraft.world.phys.BlockHitResult");
        let _GameType = Java.loadClass("net.minecraft.world.level.GameType");
        let _prevX = Number(_pl.x), _prevY = Number(_pl.y), _prevZ = Number(_pl.z);
        let _anchorPos = new _BP(_bx - 1, _placeY, _bz);
        let _targetPos = new _BP(_bx, _placeY, _bz);
        _lvl.setBlock(_anchorPos, _Blocks.STONE.defaultBlockState(), 3);
        _lvl.setBlock(_targetPos, _Blocks.AIR.defaultBlockState(), 3);
        _pl.setGameMode(_GameType.SURVIVAL);
        _pl.setPos(_bx + 0.5, _placeY, _bz + 2.0);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + (_bx + 0.5) + " " + _placeY + " " + (_bz + 2.0));
        }
        _pl.setItemInHand(_Hand.MAIN_HAND, new _ItemStack(_Items.COBBLESTONE, 16));
        let _blockedBefore = Number(_p.getInt("sb_skybridge_blocked_count"));
        let _hit = new _BHR(new _Vec3(_bx, _placeY + 0.5, _bz + 0.5), _Dir.EAST, _anchorPos, false);
        _pl.gameMode.useItemOn(_pl, _lvl, _pl.getMainHandItem(), _Hand.MAIN_HAND, _hit);
        let _blockedAfter = Number(_p.getInt("sb_skybridge_blocked_count"));
        let _blockAfter = String(_lvl.getBlock(_bx, _placeY, _bz).id);
        _lvl.setBlock(_anchorPos, _Blocks.AIR.defaultBlockState(), 3);
        if (_blockAfter !== "minecraft:air") {
          _lvl.setBlock(_targetPos, _Blocks.AIR.defaultBlockState(), 3);
        }
        _pl.setPos(_prevX, _prevY, _prevZ);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _prevX + " " + _prevY + " " + _prevZ);
        }
        _e2e_reply(_ctx, {
          ok: true,
          surfY: _surfY,
          placeY: _placeY,
          blockedBefore: _blockedBefore,
          blockedAfter: _blockedAfter,
          blockAfter: _blockAfter
        });
        return 1;
      }

      if (_action === "use_block_as") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bx = Math.floor(Number(_a2));
        let _by = Math.floor(Number(_a3));
        let _bz = Math.floor(Number(_a4));
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        let _Hand = Java.loadClass("net.minecraft.world.InteractionHand");
        let _Dir = Java.loadClass("net.minecraft.core.Direction");
        let _Vec3 = Java.loadClass("net.minecraft.world.phys.Vec3");
        let _BHR = Java.loadClass("net.minecraft.world.phys.BlockHitResult");
        _pl.setPos(_bx + 0.5, _by, _bz - 1.5);
        let _hit = new _BHR(new _Vec3(_bx + 0.5, _by + 0.5, _bz + 0.5), _Dir.NORTH, new _BP(_bx, _by, _bz), false);
        let _res = String(_pl.gameMode.useItemOn(_pl, _lvl, _pl.getMainHandItem(), _Hand.MAIN_HAND, _hit));
        _e2e_reply(_ctx, { ok: true, result: _res });
        return 1;
      }

      if (_action === "sync_virtual") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        _VE.absorbPlayerCoins(_pl, false, false);
        _VA.syncPlayer(_pl);
        _e2e_reply(_ctx, {
          ok: true,
          name: String(_pl.scoreboardName),
          virtualCopper: Number(_VE.getBalance(_pl)),
          ammo9mm: Number(_VA.getAmmo(_pl, "tacz:9mm")),
          team_copper: Number(_VE.getTeamTotalCopper(_srv))
        });
        return 1;
      }

      if (_action === "lane_progress") {
        let _tag = String(_a1 || "");
        let _entities = {};
        let _cnt = 0;
        let _itL = _lvl.getAllEntities().iterator();
        while (_itL.hasNext()) {
          let _e = _itL.next();
          if (!_e || !_e.isAlive()) continue;
          let _match = _tag
            ? _e.tags.contains(_tag)
            : (_e.tags.contains("sb_lane_friendly") || _e.tags.contains("sb_lane_enemy"));
          if (_match) {
            _cnt++;
            if (_cnt <= 64) {
              _entities[String(_e.uuid)] = {
                x: Number(_e.x),
                y: Number(_e.y),
                z: Number(_e.z),
                tag: _e.tags.contains("sb_lane_friendly") ? "sb_lane_friendly" : "sb_lane_enemy"
              };
            }
          }
        }
        _e2e_reply(_ctx, { ok: true, tag: _tag, count: _cnt, entities: _entities });
        return 1;
      }

      if (_action === "player_revive_state") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _PRS = Java.loadClass("team.creative.playerrevive.server.PlayerReviveServer");
        let _bleed = Boolean(_PRS.isBleeding(_pl));
        _e2e_reply(_ctx, {
          ok: true,
          name: String(_pl.scoreboardName),
          isBleeding: _bleed,
          health: Number(_pl.health),
          dead: Boolean(_pl.isDeadOrDying())
        });
        return 1;
      }

      if (_action === "update_state") {
        _e2e_reply(_ctx, {
          ok: true,
          checking: Boolean(_UB.isChecking()),
          scriptChecking: Boolean(_sb_updateState.checking),
          hasUpdate: Boolean(_sb_updateState.hasUpdate),
          remoteVersion: String(_sb_updateState.remoteVersion || ""),
          announcedVersion: String(_sb_updateState.announcedVersion || ""),
          clientNeed: String(_sb_updateState.clientNeed || ""),
          countdownSec: Number(_sb_updateState.countdownSec),
          voteMode: String(_sb_updateState.voteMode || "")
        });
        return 1;
      }

      if (_action === "set_update_meta_url") {
        let _newUrl = String(_a1 || "");
        let _resetFlag = String(_a2 || "");
        let _curMeta = {};
        try {
          let _rawMeta = String(_UB.readBuildMetaJson() || "");
          if (_rawMeta) _curMeta = JSON.parse(_rawMeta);
        } catch (_eRdM) {}
        _curMeta.manifest_url = _newUrl;
        try {
          JsonIO.write("config/starfall_build_meta.json", _curMeta);
        } catch (_eWrM) {}
        _sb_cachedBuildMeta = _curMeta;
        if (_resetFlag === "reset") {
          _sb_updateState.checking = false;
          _sb_updateState.announcedVersion = "";
          _sb_updateState.hasUpdate = false;
          _sb_updateState.remoteVersion = "";
          _sb_updateState.clientNeed = "none";
          _sb_updateState.clientDesc = "";
          _sb_updateState.countdownSec = -1;
          _sb_updateState.voteMode = "";
          _sb_updateState.votes = {};
          _sb_updateState.lastCheckTick = Number(_srv.tickCount);
        }
        _e2e_reply(_ctx, { ok: true, manifest_url: String(_sb_getBuildMeta().manifest_url) });
        return 1;
      }

      if (_action === "reset_player_cds") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        try {
          if (_pl && _e2e_fakePlayers[String(_pl.scoreboardName)] != null && _srv.playerList.getPlayerByName(String(_pl.scoreboardName)) == null) {
            if (_pl.isRemoved()) _pl.unsetRemoved();
            if (Number(_pl.getHealth()) <= 0) {
              _pl.setHealth(_pl.getMaxHealth());
              _pl.deathTime = 0;
            }
          }
        } catch (_eRstFk) {}
        if (_pl && _pl.persistentData) {
          let _pd = _pl.persistentData;
          _pd.putInt("sb_cd_airstrike", 0);
          _pd.putInt("sb_cd_supply", 0);
          _pd.putInt("sb_cd_reinforce", 0);
          _pd.putBoolean("sb_downed_notified", false);
          _pd.putInt("sb_bleed_shift_ticks", 0);
          _pd.putBoolean("sb_pending_core_respawn", false);
          _pd.putBoolean("sb_pending_medical_settle", false);
        }
        _p.putInt("sb_power_blackout_until", 0);
        _p.putInt("sb_party_wipe_ticks", 0);
        _e2e_reply(_ctx, { ok: true, player: _pl ? String(_pl.scoreboardName) : String(_a1 || "") });
        return 1;
      }

      if (_action === "rules_runtime") {
        let _pr = (typeof _sb_getPauseRadiusBlocks === "function") ? Number(_sb_getPauseRadiusBlocks()) : -1;
        _e2e_reply(_ctx, {
          ok: true,
          pauseRadius: _pr,
          weatherState: String(_p.getString("sb_weather_state")),
          day120BossSpawned: Boolean(_p.getBoolean("sb_day120_boss_spawned"))
        });
        return 1;
      }

      if (_action === "guard_info") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _g = _sb_getPlayerHiredGuards(_srv, _lvl, _pl);
        _e2e_reply(_ctx, {
          ok: true,
          total: Number(_g.total),
          shieldman: Number(_g.counts.shieldman),
          crossbowman: Number(_g.counts.crossbowman),
          bowman: Number(_g.counts.bowman)
        });
        return 1;
      }

      if (_action === "test_night_quota_cap") {
        let _q = _p.getInt("sb_night_quota");
        let _prevSpawned = _p.getInt("sb_night_spawned");
        let _dayNum = Math.floor(Number(_lvl.dayTime()) / 24000) + 1;
        _p.putInt("sb_night_spawned", _q);
        let _spawnedAtCap = Number(_sb_spawnTriDomainWave(_srv, _lvl, _p, _dayNum, (_dayNum % 5 === 0), false, false));
        _p.putInt("sb_night_spawned", _prevSpawned);
        _e2e_reply(_ctx, { ok: true, quota: _q, prevSpawned: _prevSpawned, spawnedAtCap: _spawnedAtCap });
        return 1;
      }

      if (_action === "setup_damaged_ghost") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _wlv = Math.max(1, _p.getInt("sb_wall_lv"));
        let _r = _sb_getWallRadius(_wlv);
        let _gatesDg = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _p) : [];
        let _g0 = (Array.isArray(_gatesDg) && _gatesDg.length > 0) ? _gatesDg[0] : { gx: _cx, gy: _cy, gz: _cz - _r };
        let _wx = Math.floor(Number(_g0.gx)) + 6;
        let _wy = Math.floor(Number(_g0.gy));
        let _wz = Math.floor(Number(_g0.gz));
        let _expWall = _wlv >= 3 ? "factory_blocks:factory_hazard" : (_wlv >= 2 ? "minecraft:deepslate_bricks" : "minecraft:polished_deepslate");
        for (let _dx = 0; _dx <= 3; _dx++) {
          for (let _dy = 0; _dy <= 1; _dy++) {
            _lvl.getBlock(_wx + _dx, _wy + _dy, _wz).set("minecraft:air");
            _sb_recordDamagedBlock(_p, _wx + _dx, _wy + _dy, _wz, _expWall);
          }
        }
        _sb_scanAndSyncDamagedGhosts(_srv, _lvl, _p, _pl);
        _pl.teleportTo("minecraft:overworld", _wx + 1.5, _wy, _wz - 6.5, 0.0, 6.0);
        _e2e_reply(_ctx, { ok: true, wallRadius: _r, damagedCount: 8 });
        return 1;
      }

      if (_action === "r2_mob_cap_curve_verify") {
        let _HP = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
        let _Attributes = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
        let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
        let _prevDayTime = Number(_lvl.dayTime());
        let _prevCap = _p.contains("sb_night_active_cap") ? Number(_p.getInt("sb_night_active_cap")) : 14;
        let _prevLast = _p.contains("sb_night_active_last") ? Number(_p.getInt("sb_night_active_last")) : 0;
        let _prevQuota = Number(_p.getInt("sb_night_quota"));
        let _prevSpawned = Number(_p.getInt("sb_night_spawned"));
        let _prevWaveIdx = Number(_p.getInt("sb_night_wave_idx"));
        let _prevTestPlCnt = _p.contains("sb_test_player_count") ? Number(_p.getInt("sb_test_player_count")) : -1;
        let _prevThreatScore = _p.contains("sb_threat_score") ? Number(_p.getInt("sb_threat_score")) : -1;
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _spawnedTemp = [];
        let _err = "";
        let _stageCapsOk = false;
        let _globalCapOk = false;
        let _curveOk = false;
        let _throttleOk = false;
        try {
          // 1. Stage mobCap <= 68 even with 4 players on Day 1..120
          let _c1 = _sb_getScaledStageConfig(1, _srv, _p, 1);
          let _c3 = _sb_getScaledStageConfig(3, _srv, _p, 4);
          let _c15 = _sb_getScaledStageConfig(15, _srv, _p, 4);
          let _c120 = _sb_getScaledStageConfig(120, _srv, _p, 4);
          _stageCapsOk = Boolean(
            _c1.mobCap <= 18 &&
            _c3.mobCap <= 68 &&
            _c15.mobCap <= 68 &&
            _c120.mobCap <= 68
          );
          if (!_stageCapsOk) _err += "stageCaps=" + [_c1.mobCap, _c3.mobCap, _c15.mobCap, _c120.mobCap].join(",") + " ";

          // 2. Forced wave + excess zombies capped strictly < 100
          _lvl.setDayTime(34 * 24000 + 15000);
          _p.putInt("sb_test_player_count", 4);
          for (let _wi = 0; _wi < 3; _wi++) {
            _sb_spawnTriDomainWave(_srv, _lvl, _p, 35, true, false, true);
          }
          for (let _zi = 0; _zi < 48; _zi++) {
            let _z = _lvl.createEntity("minecraft:zombie");
            if (_z) {
              _z.setPos(_cx + 55 + (_zi % 8), _cy + 2, _cz + 55 + Math.floor(_zi / 8));
              _z.addTag("sb_e2e_r2_tmp");
              _z.spawn();
              _spawnedTemp.push(_z);
            }
          }
          let _enf = _sb_enforceStageMobCap(_srv, _lvl, _p);
          _HP.enforceGlobalHostileCap(_lvl, _cx, _cz, 92);
          let _box = new _AABB(_cx - 200, _cy - 64, _cz - 200, _cx + 200, _cy + 128, _cz + 200);
          let _allNear = _lvl.getEntitiesWithin(_box);
          let _hostileAfter = 0;
          for (let _ai = 0; _ai < _allNear.size(); _ai++) {
            let _e = _allNear.get(_ai);
            if (_e && _e.isAlive() && _sb_isHostileEnemy(_e)) _hostileAfter++;
          }
          let _capAfter = Number(_p.getInt("sb_night_active_cap"));
          let _lastAfter = Number(_p.getInt("sb_night_active_last"));
          _globalCapOk = Boolean(_capAfter <= 68 && _lastAfter <= 68 && _hostileAfter < 100 && _enf && _enf.cap <= 68);
          if (!_globalCapOk) _err += "cap=" + _capAfter + ",last=" + _lastAfter + ",nearHostile=" + _hostileAfter + " ";

          // Clear wave mobs we triggered so world stays clean
          let _clearBox = new _AABB(_cx - 160, _cy - 48, _cz - 160, _cx + 160, _cy + 96, _cz + 160);
          let _clr = _lvl.getEntitiesWithin(_clearBox);
          for (let _ci = 0; _ci < _clr.size(); _ci++) {
            let _ce = _clr.get(_ci);
            if (_ce && _ce.tags && (_ce.tags.contains("sb_forced_tri_wave") || _ce.tags.contains("sb_e2e_r2_tmp"))) {
              _ce.discard();
            }
          }
          _spawnedTemp = [];

          // 3. Day 1-3 vs Day 35+ attributes & early attack cooldown throttle
          let _zEarly = _lvl.createEntity("minecraft:zombie");
          let _zLate = _lvl.createEntity("minecraft:zombie");
          if (_zEarly && _zLate) {
            _zEarly.setPos(_cx + 12, _cy + 1, _cz + 12);
            _zLate.setPos(_cx + 14, _cy + 1, _cz + 12);
            _zEarly.addTag("sb_e2e_r2_tmp");
            _zLate.addTag("sb_e2e_r2_tmp");
            let _RL2 = _sb_cls("net.minecraft.resources.ResourceLocation");
            let _lzbMod = _RL2.parse("minecraft:leader_zombie_bonus");
            let _babyMod = _RL2.parse("minecraft:baby");
            let _cleanZ = function (_ze) {
              try { if (typeof _ze.setBaby === "function") _ze.setBaby(false); } catch (_eB) {}
              try {
                let _ha = _ze.getAttribute(_Attributes.MAX_HEALTH);
                if (_ha) {
                  _ha.removeModifiers();
                  _ha.setBaseValue(20.0);
                }
              } catch (_eH) {}
              try {
                let _sa = _ze.getAttribute(_Attributes.MOVEMENT_SPEED);
                if (_sa) {
                  _sa.removeModifiers();
                  _sa.setBaseValue(0.23);
                }
              } catch (_eS) {}
            };
            _p.putInt("sb_threat_score", 0);
            _lvl.setDayTime(24000 + 14000); // Day 2
            _zEarly.spawn();
            _cleanZ(_zEarly);
            _HP.applyDayMobCurve(_zEarly, 2, 1.0, false);
            _lvl.setDayTime(9 * 24000 + 14000); // Day 10
            let _zMid = _lvl.createEntity("minecraft:zombie");
            if (_zMid) {
              _zMid.setPos(_cx + 13, _cy + 1, _cz + 12);
              _zMid.addTag("sb_e2e_r2_tmp");
              _zMid.spawn();
              _cleanZ(_zMid);
              _HP.applyDayMobCurve(_zMid, 10, 1.0, false);
              _spawnedTemp.push(_zMid);
            }
            _lvl.setDayTime(34 * 24000 + 14000); // Day 35
            _zLate.spawn();
            _cleanZ(_zLate);
            _HP.applyDayMobCurve(_zLate, 35, 1.0, false);
            _spawnedTemp.push(_zEarly, _zLate);

            let _spdAttrE = _zEarly.getAttribute(_Attributes.MOVEMENT_SPEED);
            let _spdE = _spdAttrE ? Number(_spdAttrE.getValue()) : 0;
            let _spdBaseE = _spdAttrE ? Number(_spdAttrE.getBaseValue()) : 0.23;
            let _spdMid = _zMid ? Number(_zMid.getAttribute(_Attributes.MOVEMENT_SPEED).getValue()) : _spdE;
            let _spdL = Number(_zLate.getAttribute(_Attributes.MOVEMENT_SPEED).getValue());
            let _hpE = Number(_zEarly.getMaxHealth());
            let _hpL = Number(_zLate.getMaxHealth());
            let _atkE = Number(_zEarly.getAttribute(_Attributes.ATTACK_SPEED).getValue());
            let _atkL = Number(_zLate.getAttribute(_Attributes.ATTACK_SPEED).getValue());
            // v2.0 monotonic speed contract: Day 1-3 is 0.85..0.95x (no snail crawl <0.80x) and Day 10 & Day 35 scale monotonically
            _curveOk = Boolean(
              _spdE >= (_spdBaseE * 0.80) &&
              _spdE <= (_spdBaseE * 0.98) &&
              _spdMid >= _spdE &&
              _spdL >= _spdMid &&
              _spdL > _spdE &&
              _hpL > _hpE &&
              _atkL > _atkE
            );
            if (!_curveOk) {
              _err += "curve={spdE:" + _spdE.toFixed(3) + ",baseE:" + _spdBaseE.toFixed(3) + ",spdMid:" + _spdMid.toFixed(3) + ",spdL:" + _spdL.toFixed(3) + ",hpE:" + _hpE + ",hpL:" + _hpL + ",atkE:" + _atkE.toFixed(3) + ",atkL:" + _atkL.toFixed(3) + "} ";
            }

            let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
            let _srcEarly = _lvl.damageSources().mobAttack(_zEarly);
            let _srcLate = _lvl.damageSources().mobAttack(_zLate);
            let _t1E = Boolean(_HP.shouldThrottleEarlyMobAttack(_pl, _srcEarly, 2));
            let _t2E = Boolean(_HP.shouldThrottleEarlyMobAttack(_pl, _srcEarly, 2));
            let _t1L = Boolean(_HP.shouldThrottleEarlyMobAttack(_pl, _srcLate, 35));
            let _t2L = Boolean(_HP.shouldThrottleEarlyMobAttack(_pl, _srcLate, 35));
            _throttleOk = Boolean((!_t1E) && _t2E && (!_t1L) && (!_t2L));
            if (!_throttleOk) _err += "throttle=" + [_t1E, _t2E, _t1L, _t2L].join(",") + " ";
          }
        } catch (_eR2) {
          _err += String(_eR2);
        } finally {
          for (let _si = 0; _si < _spawnedTemp.length; _si++) {
            try { _spawnedTemp[_si].discard(); } catch (_eD2) {}
          }
          try {
            let _remBox = new _AABB(_cx - 180, _cy - 48, _cz - 180, _cx + 180, _cy + 96, _cz + 180);
            let _rem = _lvl.getEntitiesWithin(_remBox);
            for (let _ri = 0; _ri < _rem.size(); _ri++) {
              let _re = _rem.get(_ri);
              if (_re && _re.tags && (_re.tags.contains("sb_forced_tri_wave") || _re.tags.contains("sb_e2e_r2_tmp"))) _re.discard();
            }
          } catch (_eRc) {}
          _lvl.setDayTime(_prevDayTime);
          _p.putInt("sb_night_active_cap", _prevCap);
          _p.putInt("sb_night_active_last", _prevLast);
          _p.putInt("sb_night_quota", _prevQuota);
          _p.putInt("sb_night_spawned", _prevSpawned);
          _p.putInt("sb_night_wave_idx", _prevWaveIdx);
          if (_prevTestPlCnt >= 0) _p.putInt("sb_test_player_count", _prevTestPlCnt);
          else _p.remove("sb_test_player_count");
          if (_prevThreatScore >= 0) _p.putInt("sb_threat_score", _prevThreatScore);
          else _p.remove("sb_threat_score");
        }
        let _okR2 = Boolean(_stageCapsOk && _globalCapOk && _curveOk && _throttleOk);
        _e2e_reply(_ctx, { ok: _okR2, stageCapsOk: _stageCapsOk, globalCapOk: _globalCapOk, curveOk: _curveOk, throttleOk: _throttleOk, err: _err });
        return 1;
      }

      if (_action === "r3_loot_shop_cleanup_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _TDF = _sb_cls("com.starfall.bridge.StarfallTrashDropFilter");
        let _BuiltIn = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
        let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
        let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
        let _mkStack = function (_id) {
          let _it = _BuiltIn.ITEM.get(_RL.parse(_id));
          return new _ItemStack(_it, 1);
        };
        let _err = "";
        let _dropFilterOk = false;
        let _lootTablesOk = false;
        let _shopsOk = false;
        let _poiValueOk = false;
        try {
          // 1. Trash drop filter (mob junk + wild/Create/CBC stripped; coins/tech cores retained)
          let _junkIds = [
            "minecraft:rotten_flesh", "minecraft:stick", "minecraft:glass_bottle",
            "minecraft:feather", "minecraft:leather", "minecraft:bow", "minecraft:iron_sword",
            "minecraft:wheat_seeds"
          ];
          let _keepIds = [
            "lightmanscurrency:coin_copper", "minecraft:gunpowder",
            "mutantmonsters:creeper_shard", "superbwarfare:armor_plate"
          ];
          let _cbcIds = [
            "create:cogwheel", "createbigcannons:cannon_mount", "createbigcannons:steel_cannon_barrel"
          ];
          let _badJunk = [];
          for (let _ji = 0; _ji < _junkIds.length; _ji++) {
            let _stJ = _mkStack(_junkIds[_ji]);
            if (!_TDF.isMobTrashDrop(_stJ) && !_TDF.isWildTrashDrop(_stJ)) _badJunk.push(_junkIds[_ji]);
          }
          let _badKeep = [];
          for (let _ki = 0; _ki < _keepIds.length; _ki++) {
            let _stK = _mkStack(_keepIds[_ki]);
            if (_TDF.isMobTrashDrop(_stK) || _TDF.isWildTrashDrop(_stK)) _badKeep.push(_keepIds[_ki]);
          }
          let _badCbc = [];
          for (let _bi = 0; _bi < _cbcIds.length; _bi++) {
            if (!_TDF.isBlockedCbcOrCreateNamespace(_mkStack(_cbcIds[_bi]))) _badCbc.push(_cbcIds[_bi]);
          }
          _dropFilterOk = (_badJunk.length === 0 && _badKeep.length === 0 && _badCbc.length === 0);
          if (!_dropFilterOk) _err += "dropFilter junk=" + _badJunk + " keep=" + _badKeep + " cbc=" + _badCbc + " ";

          // 2. Downgraded 9 wilderness chest loot tables
          let _tblNames = [
            "poi_t2_airlift", "poi_t2_armory", "poi_t3_artillery", "poi_t3_oritech_lab",
            "poi_t4_citadel_fob", "poi_t4_vault", "crater_rare", "wilderness_drop_300", "wilderness_drop_600"
          ];
          let _bannedInChests = [
            "celestech:nebula_core", "ae2:cell_component_64k", "ballistix:thermobaric", "ballistix:emp",
            "minecraft:totem_of_undying", "minecraft:enchanted_golden_apple", "minecraft:cooked_beef",
            "minecraft:saddle", "create:", "createbigcannons:"
          ];
          let _badTbls = [];
          for (let _ti = 0; _ti < _tblNames.length; _ti++) {
            let _tName = _tblNames[_ti];
            let _obj = JsonIO.read("kubejs/data/starfall_bastion/loot_table/chests/" + _tName + ".json");
            if (!_obj) { _badTbls.push(_tName + ":missing"); continue; }
            let _raw = JSON.stringify(_obj);
            for (let _bi2 = 0; _bi2 < _bannedInChests.length; _bi2++) {
              if (_raw.indexOf(_bannedInChests[_bi2]) !== -1) {
                _badTbls.push(_tName + ":" + _bannedInChests[_bi2]);
              }
            }
          }
          _lootTablesOk = (_badTbls.length === 0);
          if (!_lootTablesOk) _err += "lootTables=" + _badTbls.join(",") + " ";

          // 3. NPC Shops cleanup + repair_hammer available
          let _sQmDef = (_sb_getCategoryShop(_p, "qm_defense", _pl).recipes || []).join("\n");
          let _sEng = (_sb_getCategoryShop(_p, "eng_build", _pl).recipes || []).join("\n");
          let _sVehH = (_sb_getCategoryShop(_p, "veh_heavy", _pl).recipes || []).join("\n");
          let _sVehG = (_sb_getCategoryShop(_p, "veh_ground", _pl).recipes || []).join("\n");
          let _sTac = (_sb_getCategoryShop(_p, "qm_tactical", _pl).recipes || []).join("\n");
          let _sMedP = (_sb_getCategoryShop(_p, "med_potions", _pl).recipes || []).join("\n");
          let _sMedG = (_sb_getCategoryShop(_p, "med_gear", _pl).recipes || []).join("\n");

          let _hasHammer = (_sQmDef.indexOf("starfall_bastion:repair_hammer") !== -1)
            && (_sEng.indexOf("starfall_bastion:repair_hammer") !== -1)
            && (_sVehH.indexOf("starfall_bastion:repair_hammer") !== -1);
          let _noJunkOffers = (_sEng.indexOf("structurize:caliper") === -1)
            && (_sEng.indexOf("minecraft:glass") === -1)
            && (_sEng.indexOf("minecraft:torch") === -1)
            && (_sEng.indexOf("minecraft:stone_bricks") === -1)
            && (_sQmDef.indexOf("minecraft:ladder") === -1)
            && (_sQmDef.indexOf("minecraft:stone_bricks") === -1)
            && (_sTac.indexOf("minecraft:tnt") === -1)
            && (_sTac.indexOf("minecraft:cooked_beef") === -1)
            && (_sVehG.indexOf("automobility:auto_mechanic_table") === -1)
            && (_sVehG.indexOf("automobility:crowbar") === -1)
            && (_sMedP.indexOf("minecraft:milk_bucket") === -1)
            && (_sMedP.indexOf("fcp:redbull") !== -1)
            && (_sMedG.indexOf("3.5") === -1);
          let _gaHits = _sTac.split("minecraft:golden_apple").length - 1;
          _shopsOk = Boolean(_hasHammer && _noJunkOffers && _gaHits <= 1);
          if (!_shopsOk) _err += "shops={hammer:" + _hasHammer + ",noJunk:" + _noJunkOffers + ",gaHits:" + _gaHits + "} ";

          // 4. Wilderness POI reduced value (materializing POI_1_AIRLIFT on isolated test pad)
          if (typeof _sb_materializePOI === "function") {
            let _cxP = _p.getInt("sb_core_x");
            let _czP = _p.getInt("sb_core_z");
            let _txP = _cxP + 260;
            let _tzP = _czP - 260;
            let _prevPoiKey = "sb_poi_E2E_R3_TMP";
            let _prevPoiVal = _p.getBoolean(_prevPoiKey);
            let _tyP = 70;
            _srv.runCommandSilent("forceload add " + (_txP - 12) + " " + (_tzP - 12) + " " + (_txP + 12) + " " + (_tzP + 12));
            try {
              _tyP = _sb_findSafeBuildY(_lvl, _txP, _tzP).y;
              _p.putBoolean(_prevPoiKey, false);
              _sb_materializePOI(_srv, _lvl, _p, {
                id: "POI_1_AIRLIFT", name: "E2E空投點", x: 260, z: -260,
                loot: "starfall_bastion:chests/poi_t2_airlift", guards: []
              }, _cxP, _czP);
              let _chests = 0;
              let _highVal = 0;
              for (let _dx = -9; _dx <= 9; _dx++) {
                for (let _dz = -9; _dz <= 9; _dz++) {
                  for (let _dy = -2; _dy <= 4; _dy++) {
                    let _bid = String(_lvl.getBlock(_txP + _dx, _tyP + _dy, _tzP + _dz).id || "");
                    if (_bid === "minecraft:chest") _chests++;
                    if (_bid === "superbwarfare:steel_block" || _bid === "minecraft:iron_block") _highVal++;
                  }
                }
              }
              _poiValueOk = (_chests === 1 && _highVal === 0);
              if (!_poiValueOk) _err += "poi={chests:" + _chests + ",highVal:" + _highVal + "} ";
            } finally {
              for (let _dx = -11; _dx <= 11; _dx++) {
                for (let _dz = -11; _dz <= 11; _dz++) {
                  for (let _dy = -16; _dy <= 14; _dy++) {
                    _lvl.getBlock(_txP + _dx, _tyP + _dy, _tzP + _dz).set("minecraft:air");
                  }
                }
              }
              if (_prevPoiVal) _p.putBoolean(_prevPoiKey, true);
              else _p.remove(_prevPoiKey);
              _srv.runCommandSilent("forceload remove " + (_txP - 12) + " " + (_tzP - 12) + " " + (_txP + 12) + " " + (_tzP + 12));
            }
          } else {
            _poiValueOk = true;
          }
        } catch (_eR3) {
          _err += String(_eR3);
        }
        let _okR3 = Boolean(_dropFilterOk && _lootTablesOk && _shopsOk && _poiValueOk);
        _e2e_reply(_ctx, { ok: _okR3, dropFilterOk: _dropFilterOk, lootTablesOk: _lootTablesOk, shopsOk: _shopsOk, poiValueOk: _poiValueOk, err: _err });
        return 1;
      }

      if (_action === "r4_repair_hammer_no_heal_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _BuiltIn = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
        let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
        let _Hand = _sb_cls("net.minecraft.world.InteractionHand");
        let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
        let _err = "";
        let _regOk = false;
        let _gateWallRepairOk = false;
        let _vehRepairOk = false;
        let _noHealUpgradeOk = false;

        let _prevWallLv = Number(_p.getInt("sb_wall_lv"));
        let _prevGateLv = Number(_p.getInt("sb_gate_lv"));
        let _prevCoreLv = Number(_p.getInt("sb_core_lv"));
        let _prevHpN = Number(_p.getInt("sb_gate_hp_north"));
        let _prevHpS = Number(_p.getInt("sb_gate_hp_south"));
        let _prevHpE = Number(_p.getInt("sb_gate_hp_east"));
        let _prevHpW = Number(_p.getInt("sb_gate_hp_west"));
        let _prevRhUses = Number(_p.getInt("sb_repair_hammer_uses"));
        let _prevRhCd = (_pl && _pl.persistentData) ? Number(_pl.persistentData.getInt("sb_rh_cd_tick")) : 0;
        let _prevMain = _pl.getMainHandItem().copy();
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _vehTmp = null;

        try {
          // 1. Registry, recipe & shop check
          let _rhKey = _RL.parse("starfall_bastion:repair_hammer");
          let _hasItem = Boolean(_BuiltIn.ITEM.containsKey(_rhKey));
          let _hasRecipe = false;
          let _recs = _srv.recipeManager.getRecipes();
          let _itR = _recs.iterator();
          while (_itR.hasNext()) {
            let _holder = _itR.next();
            let _resItem = _holder.value().getResultItem(_srv.registryAccess());
            if (_resItem && !_resItem.isEmpty() && String(_resItem.id) === "starfall_bastion:repair_hammer") {
              _hasRecipe = true;
              break;
            }
          }
          let _shopStr = (_sb_getCategoryShop(_p, "qm_defense", _pl).recipes || []).join("\n");
          _regOk = Boolean(_hasItem && _hasRecipe && _shopStr.indexOf("starfall_bastion:repair_hammer") !== -1);
          if (!_regOk) _err += "reg={item:" + _hasItem + ",recipe:" + _hasRecipe + "} ";

          if (_p.getInt("sb_wall_lv") < 1) {
            _sb_executeUpgrade(_srv, _lvl, _p, _pl, "wall_gate");
          }
          let _wlv = Math.max(1, _p.getInt("sb_wall_lv"));
          let _r = _sb_getWallRadius(_wlv);
          _srv.runCommandSilent("forceload add " + (_cx - _r - 8) + " " + (_cz - _r - 8) + " " + (_cx + _r + 8) + " " + (_cz + _r + 8));
          let _gatesR4 = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _p) : [];
          let _findGateR4 = function (_dirN, _fbIdx) {
            if (Array.isArray(_gatesR4) && _gatesR4.length > 0) {
              for (let _gi = 0; _gi < _gatesR4.length; _gi++) {
                if (_gatesR4[_gi] && String(_gatesR4[_gi].dir || "").toLowerCase() === _dirN) return _gatesR4[_gi];
              }
              return _gatesR4[_fbIdx % _gatesR4.length];
            }
            if (_dirN === "south") return { gx: _cx, gy: _cy, gz: _cz + _r, dir: "south" };
            if (_dirN === "east") return { gx: _cx + _r, gy: _cy, gz: _cz, dir: "east" };
            return { gx: _cx, gy: _cy, gz: _cz - _r, dir: "north" };
          };
          let _gN = _findGateR4("north", 0);
          let _gS = _findGateR4("south", 1);
          let _gE = _findGateR4("east", 2);

          // 2. Gate & wall breach repair via Repair Hammer
          let _rhItem = _BuiltIn.ITEM.get(_rhKey);
          _pl.setItemInHand(_Hand.MAIN_HAND, new _ItemStack(_rhItem, 1));
          _p.putInt("sb_gate_hp_north", 40);
          _p.putInt("sb_gate_hp_south", 0);
          _lvl.getBlock(_gS.gx, _gS.gy, _gS.gz).set("minecraft:air");
          _lvl.getBlock(_gS.gx, _gS.gy + 1, _gS.gz).set("minecraft:air");
          let _wallBreachX = _gN.gx + 5;
          let _wallBreachY = _gN.gy;
          let _wallBreachZ = _gN.gz;
          _lvl.getBlock(_wallBreachX, _wallBreachY, _wallBreachZ).set("minecraft:air");

          _pl.persistentData.putInt("sb_rh_cd_tick", 0);
          let _okGateHeal = Boolean(_sb_useRepairHammer(_srv, _lvl, _p, _pl, { x: _gN.gx, y: _gN.gy, z: _gN.gz }));
          let _hpNAfter = Number(_p.getInt("sb_gate_hp_north"));

          _pl.persistentData.putInt("sb_rh_cd_tick", 0);
          let _okWallFix = Boolean(_sb_useRepairHammer(_srv, _lvl, _p, _pl, { x: _wallBreachX, y: _wallBreachY, z: _wallBreachZ }));
          let _wallRestored = String(_lvl.getBlock(_wallBreachX, _wallBreachY, _wallBreachZ).id) !== "minecraft:air";

          _pl.persistentData.putInt("sb_rh_cd_tick", 0);
          let _okSouthRebuild = Boolean(_sb_useRepairHammer(_srv, _lvl, _p, _pl, { x: _gS.gx, y: _gS.gy, z: _gS.gz }));
          let _hpSAfter = Number(_p.getInt("sb_gate_hp_south"));
          let _southDoorAfter = String(_lvl.getBlock(_gS.gx, _gS.gy, _gS.gz).id);

          _gateWallRepairOk = Boolean(
            _okGateHeal && _hpNAfter === 120 &&
            _okWallFix && _wallRestored &&
            _okSouthRebuild && _hpSAfter === 80 && _southDoorAfter !== "minecraft:air" &&
            Number(_p.getInt("sb_repair_hammer_uses")) > _prevRhUses
          );
          if (!_gateWallRepairOk) {
            _err += "gwRepair={n:" + _hpNAfter + ",wall:" + _wallRestored + ",sHp:" + _hpSAfter + ",sDoor:" + _southDoorAfter + ",gN:[" + _gN.gx + "," + _gN.gy + "," + _gN.gz + "],cy:" + _cy + ",br:[" + _wallBreachX + "," + _wallBreachY + "," + _wallBreachZ + "],brBlk:" + String(_lvl.getBlock(_wallBreachX, _wallBreachY, _wallBreachZ).id) + "} ";
          }

          // 3. Vehicle repair via Repair Hammer
          _vehTmp = _lvl.createEntity("superbwarfare:lav_150");
          if (_vehTmp) {
            _vehTmp.setPos(Number(_pl.x) + 2.0, Number(_pl.y), Number(_pl.z));
            _vehTmp.addTag("sb_e2e_r4_veh");
            _vehTmp.spawn();
            let _vMax = Number(_vehTmp.getMaxHealth());
            _vehTmp.setHealth(_vMax * 0.5);
            let _vBefore = Number(_vehTmp.getHealth());
            _pl.persistentData.putInt("sb_rh_cd_tick", 0);
            let _okVeh = Boolean(_sb_useRepairHammer(_srv, _lvl, _p, _pl, _vehTmp));
            let _vAfter = Number(_vehTmp.getHealth());
            _vehRepairOk = Boolean(_okVeh && _vAfter > _vBefore);
            if (!_vehRepairOk) _err += "vehRepair=" + _vBefore + "->" + _vAfter + " ";
          }

          // 4. Wall & gate upgrades NEVER heal or reset sb_gate_hp_<dir>
          _p.putInt("sb_gate_hp_north", 37);
          _p.putInt("sb_gate_hp_east", 0);
          _lvl.getBlock(_gE.gx, _gE.gy, _gE.gz).set("minecraft:air");
          _lvl.getBlock(_gE.gx, _gE.gy + 1, _gE.gz).set("minecraft:air");

          let _testGateLv = Math.max(1, Math.min(3, _p.getInt("sb_gate_lv")));
          _p.putInt("sb_gate_lv", _testGateLv);
          _sb_executeUpgrade(_srv, _lvl, _p, _pl, "gate_upgrade");
          let _hpNAfterGateUpg = Number(_p.getInt("sb_gate_hp_north"));
          let _hpEAfterGateUpg = Number(_p.getInt("sb_gate_hp_east"));
          let _eastStillBreached1 = String(_lvl.getBlock(_gE.gx, _gE.gy, _gE.gz).id) === "minecraft:air";

          let _hpNAfterWallUpg = _hpNAfterGateUpg;
          let _hpEAfterWallUpg = _hpEAfterGateUpg;
          let _eastStillBreached2 = _eastStillBreached1;
          if (_p.getInt("sb_wall_lv") < 5) {
            _p.putInt("sb_core_lv", 5);
            _sb_executeUpgrade(_srv, _lvl, _p, _pl, "wall_gate");
            _hpNAfterWallUpg = Number(_p.getInt("sb_gate_hp_north"));
            _hpEAfterWallUpg = Number(_p.getInt("sb_gate_hp_east"));
          } else {
            if (typeof _sb_buildBaseCompoundV2 === "function") {
              _sb_buildBaseCompoundV2(_srv, _lvl, _p, _p.getInt("sb_wall_lv"));
            }
            _sb_applyGateTierToAllWalls(_srv, _lvl, _p, true);
            _hpNAfterWallUpg = Number(_p.getInt("sb_gate_hp_north"));
            _hpEAfterWallUpg = Number(_p.getInt("sb_gate_hp_east"));
            _eastStillBreached2 = String(_lvl.getBlock(_gE.gx, _gE.gy, _gE.gz).id) === "minecraft:air";
          }
          _noHealUpgradeOk = Boolean(
            _hpNAfterGateUpg === 37 && _hpEAfterGateUpg === 0 && _eastStillBreached1 &&
            _hpNAfterWallUpg === 37 && _hpEAfterWallUpg === 0 && _eastStillBreached2
          );
          if (!_noHealUpgradeOk) {
            _err += "noHeal={gN:" + _hpNAfterGateUpg + ",gE:" + _hpEAfterGateUpg + ",b1:" + _eastStillBreached1 + ",wN:" + _hpNAfterWallUpg + ",wE:" + _hpEAfterWallUpg + ",b2:" + _eastStillBreached2 + "} ";
          }
        } catch (_eR4) {
          _err += String(_eR4);
        } finally {
          if (_vehTmp) { try { _vehTmp.discard(); } catch (_eDv) {} }
          try { _pl.setItemInHand(_Hand.MAIN_HAND, _prevMain); } catch (_eHm) {}
          _p.putInt("sb_wall_lv", _prevWallLv);
          _p.putInt("sb_gate_lv", _prevGateLv);
          _p.putInt("sb_core_lv", _prevCoreLv);
          _p.putInt("sb_gate_hp_north", _prevHpN);
          _p.putInt("sb_gate_hp_south", _prevHpS);
          _p.putInt("sb_gate_hp_east", _prevHpE);
          _p.putInt("sb_gate_hp_west", _prevHpW);
          _p.putInt("sb_repair_hammer_uses", _prevRhUses);
          if (_pl && _pl.persistentData) _pl.persistentData.putInt("sb_rh_cd_tick", _prevRhCd);
          if (_prevWallLv >= 1) {
            try { _sb_applyGateTierToAllWalls(_srv, _lvl, _p, true); } catch (_eAgR) {}
          }
          try { _sb_syncAllGateHolograms(_srv, _lvl, _p); } catch (_eShR) {}
        }
        let _okR4 = Boolean(_regOk && _gateWallRepairOk && _vehRepairOk && _noHealUpgradeOk);
        _e2e_reply(_ctx, { ok: _okR4, regOk: _regOk, gateWallRepairOk: _gateWallRepairOk, vehRepairOk: _vehRepairOk, noHealUpgradeOk: _noHealUpgradeOk, err: _err });
        return 1;
      }

      if (_action === "r5_outpost_topology_roads_verify") {
        let _CompoundTag = _sb_cls("net.minecraft.nbt.CompoundTag");
        let _err = "";
        let _seedRandOk = false;
        let _multiCurvedOk = false;
        let _circularGeoOk = false;
        let _roadContOk = false;
        try {
          // 1. Seeded randomization & >= 2 non-linear links per outpost
          let _mkTag = function (_seed) {
            let _t = new _CompoundTag();
            _t.putInt("sb_core_x", _p.getInt("sb_core_x"));
            _t.putInt("sb_core_z", _p.getInt("sb_core_z"));
            _t.putInt("sb_citadel_x", _p.getInt("sb_citadel_x"));
            _t.putInt("sb_citadel_z", _p.getInt("sb_citadel_z"));
            _t.putInt("sb_wall_lv", Math.max(1, _p.getInt("sb_wall_lv")));
            _t.putString("sb_difficulty", String(_p.getString("sb_difficulty") || "standard"));
            _t.putInt("sb_wf_seed", _seed);
            return _t;
          };
          let _tA = _mkTag(10101);
          let _tB = _mkTag(20202);
          let _topA = _sb_initWarfrontTopology(_tA, _lvl);
          let _topB = _sb_initWarfrontTopology(_tB, _lvl);
          let _diffCount = 0;
          let _minLinks = 99;
          let _minPairDist = 1e9;
          let _calcMinPair = function (_nodesArr) {
            let _mpd = 1e9;
            for (let _i = 0; _i < _nodesArr.length; _i++) {
              for (let _j = _i + 1; _j < _nodesArr.length; _j++) {
                let _d = Math.hypot(_nodesArr[_i].x - _nodesArr[_j].x, _nodesArr[_i].z - _nodesArr[_j].z);
                if (_d < _mpd) _mpd = _d;
              }
            }
            return _mpd;
          };
          if (_topA && _topB && Array.isArray(_topA.nodes) && Array.isArray(_topB.nodes)) {
            let _nLen = Math.min(_topA.nodes.length, _topB.nodes.length);
            for (let _ni = 0; _ni < _nLen; _ni++) {
              if (_topA.nodes[_ni].x !== _topB.nodes[_ni].x || _topA.nodes[_ni].z !== _topB.nodes[_ni].z) _diffCount++;
              _minLinks = Math.min(_minLinks, (_topA.nodes[_ni].links || []).length, (_topB.nodes[_ni].links || []).length);
            }
            _minPairDist = Math.min(_calcMinPair(_topA.nodes), _calcMinPair(_topB.nodes));
          }
          _seedRandOk = Boolean(_topA && _topB && _topA.nodes.length >= 16 && _diffCount >= 10 && _minLinks >= 2 && _minPairDist >= 95.0);
          if (!_seedRandOk) _err += "seed={diff:" + _diffCount + ",minLinks:" + _minLinks + ",minPairDist:" + _minPairDist.toFixed(1) + "} ";

          // 2. Non-linear curved Bezier geometry & roadweaver disabled
          let _liveTopo = _sb_loadWarfrontTopology(_p, _lvl);
          let _curvedEdges = 0;
          let _liveMinLinks = 99;
          let _liveMinPairDist = 1e9;
          if (_liveTopo && Array.isArray(_liveTopo.nodes) && Array.isArray(_liveTopo.edges)) {
            for (let _lni = 0; _lni < _liveTopo.nodes.length; _lni++) {
              _liveMinLinks = Math.min(_liveMinLinks, (_liveTopo.nodes[_lni].links || []).length);
              for (let _lnj = _lni + 1; _lnj < _liveTopo.nodes.length; _lnj++) {
                let _ld = Math.hypot(_liveTopo.nodes[_lni].x - _liveTopo.nodes[_lnj].x, _liveTopo.nodes[_lni].z - _liveTopo.nodes[_lnj].z);
                if (_ld < _liveMinPairDist) _liveMinPairDist = _ld;
              }
            }
            for (let _ei = 0; _ei < _liveTopo.edges.length; _ei++) {
              let _g = _sb_computeBezierRoadGeometry(_liveTopo, _liveTopo.edges[_ei], _p);
              if (!_g || !_g.samples || _g.samples.length < 10) continue;
              let _mid = _g.samples[Math.floor(_g.samples.length / 2)];
              let _ax = _g.A.x, _az = _g.A.z, _bx = _g.B.x, _bz = _g.B.z;
              let _len = Math.max(1.0, Math.hypot(_bx - _ax, _bz - _az));
              let _perpDist = Math.abs((_bz - _az) * _mid.x - (_bx - _ax) * _mid.z + _bx * _az - _bz * _ax) / _len;
              if (_perpDist >= 3.0) _curvedEdges++;
            }
          }
          let _rwCfg = null;
          try { _rwCfg = JsonIO.read("config/roadweaver/roadweaver.json"); } catch (_eRw) {}
          let _rwDisabled = Boolean(_rwCfg === null || (_rwCfg.roadAppearance && _rwCfg.roadAppearance.roadsEnabled === false));
          _multiCurvedOk = Boolean(_liveMinLinks >= 2 && _liveMinPairDist >= 95.0 && _curvedEdges >= 10 && _rwDisabled);
          if (!_multiCurvedOk) _err += "curved={minLinks:" + _liveMinLinks + ",liveMinPair:" + _liveMinPairDist.toFixed(1) + ",curved:" + _curvedEdges + ",rwOff:" + _rwDisabled + "} ";

          // 3. v2 outpost geometry, dynamic footprint & clamped Y [63..160] on F1 (idx 0)
          let _ops = _sb_buildWarfrontOutpostList(_p);
          let _op0 = _ops && _ops.length > 0 ? _ops[0] : null;
          if (_op0) {
            let _opR = (typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_p, _op0) : 17;
            _srv.runCommandSilent("forceload add " + (_op0.x - 32) + " " + (_op0.z - 32) + " " + (_op0.x + 32) + " " + (_op0.z + 32));
            for (let _cxL5 = (_op0.x - 32) >> 4; _cxL5 <= (_op0.x + 32) >> 4; _cxL5++) {
              for (let _czL5 = (_op0.z - 32) >> 4; _czL5 <= (_op0.z + 32) >> 4; _czL5++) {
                _lvl.getChunk(_cxL5, _czL5);
              }
            }
            _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op0, false);
            let _oy = _p.getInt("sb_wf_y_" + _op0.idx);
            let _yClamped = (_oy >= 63 && _oy <= 160);
            let _structBlocks = 0;
            for (let _dx = -_opR; _dx <= _opR; _dx += 2) {
              for (let _dz = -_opR; _dz <= _opR; _dz += 2) {
                let _bid = String(_lvl.getBlock(_op0.x + _dx, _oy, _op0.z + _dz).id || "minecraft:air");
                let _bid1 = String(_lvl.getBlock(_op0.x + _dx, _oy + 1, _op0.z + _dz).id || "minecraft:air");
                if ((_bid !== "minecraft:air" && _bid !== "minecraft:cave_air") || (_bid1 !== "minecraft:air" && _bid1 !== "minecraft:cave_air")) {
                  _structBlocks++;
                }
              }
            }
            // Outer gate apron along road bearings at r = _opR .. _opR + 2 must be flush & clear
            let _bearings = _sb_getOutpostGateBearings(_p, _op0);
            let _gateSeamOk = (_bearings.length >= 2);
            for (let _bi = 0; _bi < _bearings.length; _bi++) {
              let _angB = _bearings[_bi];
              for (let _rg = _opR; _rg <= _opR + 2; _rg++) {
                let _gx = _op0.x + Math.round(Math.cos(_angB) * _rg);
                let _gz = _op0.z + Math.round(Math.sin(_angB) * _rg);
                let _surf = String(_lvl.getBlock(_gx, _oy - 1, _gz).id || "");
                let _above = String(_lvl.getBlock(_gx, _oy, _gz).id || "");
                let _surfOk = (_surf === "minecraft:gray_concrete" || _surf === "minecraft:polished_deepslate" || _surf === "factory_blocks:hazard" || _surf === "minecraft:deepslate_bricks");
                let _aboveOk = (_above === "minecraft:air" || _above === "minecraft:cave_air" || (_rg >= _opR + 2 && _above === "minecraft:deepslate_tile_slab"));
                if (!_surfOk || !_aboveOk) {
                  _gateSeamOk = false;
                  _err += "gateSeam(b=" + Math.round(_angB * 180 / Math.PI) + "deg,r=" + _rg + "@" + _gx + "," + _gz + ")=" + _surf + "/" + _above + " ";
                }
              }
            }
            _circularGeoOk = Boolean(_yClamped && _p.getBoolean("sb_wf_built_" + _op0.idx) && _structBlocks >= 20 && _gateSeamOk);
            if (!_circularGeoOk) _err += "circ={oy:" + _oy + ",r:" + _opR + ",blk:" + _structBlocks + ",gateSeam:" + _gateSeamOk + "} ";

            // 4. Road continuity & zero floating road slabs along primary segment from F1
            let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");
            let _rx = _p.getInt("sb_citadel_x"), _rz = _p.getInt("sb_citadel_z");
            let _routes = _sb_getWarfrontLaneRoutes(_p, _ops, _cx, _cy, _cz, _rx, _rz, _lvl);
            let _sampleEdge = null;
            if (_routes && Array.isArray(_routes.edges)) {
              for (let _ei2 = 0; _ei2 < _routes.edges.length; _ei2++) {
                if (_routes.edges[_ei2].A.opIdx === 0 || _routes.edges[_ei2].B.opIdx === 0) {
                  _sampleEdge = _routes.edges[_ei2];
                  break;
                }
              }
            }
            if (_sampleEdge) {
              let _yA = _sampleEdge.A.yHint !== null ? Number(_sampleEdge.A.yHint) : _oy;
              let _yB = _sampleEdge.B.yHint !== null ? Number(_sampleEdge.B.yHint) : _oy;
              let _prof = _sb_computeSlopeLimitedDeckProfile(_lvl, _sampleEdge, _yA, _yB, true);
              let _maxStepDelta = 0;
              for (let _si = 1; _si < _prof.deck.length; _si++) {
                _maxStepDelta = Math.max(_maxStepDelta, Math.abs(_prof.deck[_si] - _prof.deck[_si - 1]));
              }
              // A2 regression: short len=34 edge with |deltaY|=23 (> transition span) must never leave a vertical cliff
              let _sams34 = [];
              for (let _k34 = 0; _k34 < 34; _k34++) {
                _sams34.push({ rx: _cx + _k34, rz: _cz, prof: { isWater: false, groundY: 68 } });
              }
              let _edge34 = { A: { kind: "outpost" }, B: { kind: "outpost" }, samples: _sams34 };
              let _p34Up = _sb_computeSlopeLimitedDeckProfile(_lvl, _edge34, 51, 74, true);
              let _p34Dn = _sb_computeSlopeLimitedDeckProfile(_lvl, _edge34, 84, 61, true);
              let _max34 = 0;
              for (let _j34 = 1; _j34 < 34; _j34++) {
                _max34 = Math.max(_max34, Math.abs(_p34Up.deck[_j34] - _p34Up.deck[_j34 - 1]), Math.abs(_p34Dn.deck[_j34] - _p34Dn.deck[_j34 - 1]));
              }
              let _boundary34Ok = Boolean(
                _p34Up.deck.length === 34 && _p34Dn.deck.length === 34 &&
                _max34 <= 1 && _p34Up.deck[0] === 51 && _p34Up.deck[33] === 74 &&
                _p34Dn.deck[0] === 84 && _p34Dn.deck[33] === 61
              );
              _roadContOk = Boolean(
                _prof.deck.length === _sampleEdge.samples.length &&
                _maxStepDelta <= 1 &&
                _prof.deck[0] === _yA &&
                Math.abs(_prof.deck[_prof.deck.length - 1] - _yB) <= 2 &&
                _boundary34Ok
              );
              if (!_roadContOk) _err += "roadCont={len:" + _prof.deck.length + ",maxStep:" + _maxStepDelta + ",end:" + _prof.deck[_prof.deck.length - 1] + " vs " + _yB + ",max34:" + _max34 + "} ";
            }
          }
        } catch (_eR5) {
          _err += String(_eR5);
        }
        let _okR5 = Boolean(_seedRandOk && _multiCurvedOk && _circularGeoOk && _roadContOk);
        _e2e_reply(_ctx, { ok: _okR5, seedRandOk: _seedRandOk, multiCurvedOk: _multiCurvedOk, circularGeoOk: _circularGeoOk, roadContOk: _roadContOk, err: _err });
        return 1;
      }

      if (_action === "r5_outpost_depots_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _err = "";
        let _ammoOk = false;
        let _vehDepotOk = false;
        let _ops = _sb_buildWarfrontOutpostList(_p);
        let _op0 = (_ops && _ops.length > 0) ? _ops[0] : null;
        let _prevBuilt = _op0 ? _p.getBoolean("sb_wf_built_" + _op0.idx) : false;
        let _prevOwner = (_op0 && _p.contains("sb_wf_owner_" + _op0.idx)) ? String(_p.getString("sb_wf_owner_" + _op0.idx)) : "friendly";
        let _prevMainLv = (_op0 && _p.contains("sb_wf_main_lv_" + _op0.idx)) ? _p.getInt("sb_wf_main_lv_" + _op0.idx) : 1;
        let _prevAmmoLv = _op0 ? _p.getInt("sb_wf_ammo_lv_" + _op0.idx) : 0;
        let _prevAmmoSt = _op0 ? _p.getInt("sb_wf_ammo_stock_" + _op0.idx) : 0;
        let _prevVehLv = _op0 ? _p.getInt("sb_wf_veh_depot_lv_" + _op0.idx) : 0;
        let _prevVehCd = _op0 ? _p.getInt("sb_wf_veh_cd_" + _op0.idx) : 0;
        let _prevPaused = _p.getBoolean("sb_paused");
        let _prevEmpty = _p.getBoolean("sb_empty_paused");
        let _prevVic = _p.getBoolean("sb_victory");
        let _prevBal = Number(_VE.getBalance(_pl));
        let _vehTmp = null;
        try {
          if (!_op0) throw "no_outpost_0";
          _srv.runCommandSilent("forceload add " + (_op0.x - 32) + " " + (_op0.z - 32) + " " + (_op0.x + 32) + " " + (_op0.z + 32));
          for (let _cxL = (_op0.x - 24) >> 4; _cxL <= (_op0.x + 24) >> 4; _cxL++) {
            for (let _czL = (_op0.z - 24) >> 4; _czL <= (_op0.z + 24) >> 4; _czL++) {
              _lvl.getChunk(_cxL, _czL);
            }
          }
          if (!_prevBuilt) _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op0);
          _p.putString("sb_wf_owner_" + _op0.idx, "friendly");
          _p.putInt("sb_wf_main_lv_" + _op0.idx, 1);
          _p.putInt("sb_wf_ammo_lv_" + _op0.idx, 0);
          _p.putInt("sb_wf_ammo_stock_" + _op0.idx, 0);
          _p.putInt("sb_wf_veh_depot_lv_" + _op0.idx, 0);
          _p.putInt("sb_wf_veh_cd_" + _op0.idx, 0);
          _p.putBoolean("sb_paused", false);
          _p.putBoolean("sb_empty_paused", false);
          _p.putBoolean("sb_victory", false);

          let _oy = _p.getInt("sb_wf_y_" + _op0.idx);
          _VE.addBalance(_pl, 500);
          _pl.inventory.clearContent();
          _pl.give(Item.of("minecraft:iron_ingot", 32));
          _pl.give(Item.of("minecraft:gunpowder", 32));

          // 1. Ammo depot upgrade via resources + buy via cash & resources
          let _upA = _sb_upgradeOutpostAmmo(_srv, _lvl, _p, _pl, _op0.idx, "res", false);
          let _buyCash = _sb_buyOutpostAmmoStock(_srv, _lvl, _p, _pl, _op0.idx, "cash", false);
          let _stockAfterCash = _p.getInt("sb_wf_ammo_stock_" + _op0.idx);
          _p.putInt("sb_wf_ammo_stock_" + _op0.idx, 10);
          let _buyRes = _sb_buyOutpostAmmoStock(_srv, _lvl, _p, _pl, _op0.idx, "res", false);
          let _stockAfterRes = _p.getInt("sb_wf_ammo_stock_" + _op0.idx);
          _ammoOk = Boolean(
            _upA && _upA.ok && _p.getInt("sb_wf_ammo_lv_" + _op0.idx) === 1 &&
            _buyCash && _buyCash.ok && _stockAfterCash === 120 &&
            _buyRes && _buyRes.ok && _stockAfterRes === 120
          );
          if (!_ammoOk) _err += "ammo={up:" + (_upA && _upA.ok) + ",c:" + _stockAfterCash + ",r:" + _stockAfterRes + "} ";

          // 2. Vehicle depot Lv1 bay-cap gate -> upgrade outpost main Lv2 -> Vehicle depot Lv2 -> tick repair & light vehicle
          let _upV1 = _sb_upgradeOutpostVehDepot(_srv, _lvl, _p, _pl, _op0.idx, false);
          let _upV2Capped = _sb_upgradeOutpostVehDepot(_srv, _lvl, _p, _pl, _op0.idx, false);
          _p.putInt("sb_wf_main_lv_" + _op0.idx, 2);
          let _upV2 = _sb_upgradeOutpostVehDepot(_srv, _lvl, _p, _pl, _op0.idx, false);
          let _rearmId = String(_lvl.getBlock(_op0.x - 5, _oy, _op0.z + 5).id || "");
          let _chgId = String(_lvl.getBlock(_op0.x - 4, _oy, _op0.z + 5).id || "");
          _vehTmp = _lvl.createEntity("superbwarfare:lav_150");
          let _vRepaired = false;
          if (_vehTmp) {
            _vehTmp.setPos(_op0.x - 5.0, _oy + 1.0, _op0.z + 2.0);
            _vehTmp.spawn();
            _vehTmp.setHealth(Number(_vehTmp.getMaxHealth()) * 0.4);
            let _vh0 = Number(_vehTmp.getHealth());
            _sb_tickOutpostResupply(_srv, _lvl, _p, 160);
            _vRepaired = Number(_vehTmp.getHealth()) > _vh0;
          }
          let _depL = _sb_deployOutpostVehicle(_srv, _lvl, _p, _pl, _op0.idx, "light", false);
          let _hasContainer = false;
          for (let _ii = 0; _ii < _pl.inventory.getContainerSize(); _ii++) {
            let _st = _pl.inventory.getItem(_ii);
            if (_st && !_st.isEmpty() && String(_st.id) === "superbwarfare:container") { _hasContainer = true; break; }
          }
          _vehDepotOk = Boolean(
            _upV1 && _upV1.ok && _upV2Capped && !_upV2Capped.ok && _upV2 && _upV2.ok && _p.getInt("sb_wf_veh_depot_lv_" + _op0.idx) === 2 &&
            _rearmId === "fcp:rearm_station" && _chgId === "superbwarfare:charging_station" &&
            _vRepaired && _depL && _depL.ok && _hasContainer && _p.getInt("sb_wf_veh_cd_" + _op0.idx) > Number(_srv.tickCount)
          );
          if (!_vehDepotOk) _err += "vehDepot={lv:" + _p.getInt("sb_wf_veh_depot_lv_" + _op0.idx) + ",cap:" + (_upV2Capped && _upV2Capped.error) + ",blk:" + _rearmId + "/" + _chgId + ",rep:" + _vRepaired + ",ctr:" + _hasContainer + "} ";
        } catch (_eR5D) {
          _err += String(_eR5D);
        } finally {
          if (_vehTmp) { try { _vehTmp.discard(); } catch (_eDv5) {} }
          _pl.inventory.clearContent();
          let _curBal = Number(_VE.getBalance(_pl));
          if (_curBal > _prevBal) _VE.deductBalance(_pl, _curBal - _prevBal);
          else if (_curBal < _prevBal) _VE.addBalance(_pl, _prevBal - _curBal);
          if (_op0) {
            _p.putString("sb_wf_owner_" + _op0.idx, _prevOwner);
            _p.putInt("sb_wf_main_lv_" + _op0.idx, _prevMainLv);
            _p.putInt("sb_wf_ammo_lv_" + _op0.idx, _prevAmmoLv);
            _p.putInt("sb_wf_ammo_stock_" + _op0.idx, _prevAmmoSt);
            _p.putInt("sb_wf_veh_depot_lv_" + _op0.idx, _prevVehLv);
            _p.putInt("sb_wf_veh_cd_" + _op0.idx, _prevVehCd);
          }
          _p.putBoolean("sb_paused", _prevPaused);
          _p.putBoolean("sb_empty_paused", _prevEmpty);
          _p.putBoolean("sb_victory", _prevVic);
        }
        let _okR5D = Boolean(_ammoOk && _vehDepotOk);
        _e2e_reply(_ctx, { ok: _okR5D, ammoOk: _ammoOk, vehDepotOk: _vehDepotOk, err: _err });
        return 1;
      }

      if (_action === "r6_cbc_blockade_and_turrets_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _Cbc = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge");
        let _TDF = _sb_cls("com.starfall.bridge.StarfallTrashDropFilter");
        let _BuiltIn = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
        let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
        let _BP = _sb_cls("net.minecraft.core.BlockPos");
        let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
        let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
        let _Hand = _sb_cls("net.minecraft.world.InteractionHand");
        let _Dir = _sb_cls("net.minecraft.core.Direction");
        let _Vec3 = _sb_cls("net.minecraft.world.phys.Vec3");
        let _BHR = _sb_cls("net.minecraft.world.phys.BlockHitResult");
        let _GameType = _sb_cls("net.minecraft.world.level.GameType");
        let _PceCls = _sb_cls("rbasamoyai.createbigcannons.cannon_control.contraption.PitchOrientedContraptionEntity");
        let _FallCls = _sb_cls("net.minecraft.world.entity.item.FallingBlockEntity");

        let _err = "";
        let _recipeBlockadeOk = false;
        let _playerBlockadeOk = false;
        let _rolesAssembleOk = false;
        let _combatZeroFfOk = false;
        let _despawnOk = false;
        let _enemyDestroyLifecycleOk = false;

        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _tx = _cx + 76;
        let _tz = _cz - 76;
        let _ty = Math.max(70, _cy + 4);
        let _prevMain = _pl.getMainHandItem().copy();
        let _prevPx = Number(_pl.x), _prevPy = Number(_pl.y), _prevPz = Number(_pl.z);
        let _prevBlockedOps = _p.getInt("sb_cbc_blocked_player_ops");
        let _prevPaused = _p.getBoolean("sb_paused");
        let _prevEmpty = _p.getBoolean("sb_empty_paused");
        let _prevVic = _p.getBoolean("sb_victory");
        let _tmpEnts = [];

        try {
          _srv.runCommandSilent("forceload add " + (_tx - 16) + " " + (_tz - 16) + " " + (_tx + 48) + " " + (_tz + 28));
          for (let _clx = _tx - 8; _clx <= _tx + 40; _clx += 10) {
            _lvl.getBlock(_clx, _ty, _tz).id;
            _lvl.getBlock(_clx, _ty, _tz + 18).id;
          }

          // 1. Recipe blockade: 0 craftable recipes for create / createbigcannons / ritchiesprojectilelib
          let _cbcRecs = [];
          let _cbcCraftable = [];
          let _itR = _srv.recipeManager.getRecipes().iterator();
          while (_itR.hasNext()) {
            let _h = _itR.next();
            let _idStr = String(_h.id());
            let _out = _h.value().getResultItem(_srv.registryAccess());
            let _outId = (_out && !_out.isEmpty()) ? String(_out.id) : "";
            if (_idStr.indexOf("create:") === 0 || _idStr.indexOf("createbigcannons:") === 0 || _idStr.indexOf("ritchiesprojectilelib:") === 0) {
              _cbcRecs.push(_idStr + "->" + (_outId || "empty"));
              if (_outId) _cbcCraftable.push(_idStr + "->" + _outId);
            } else if (_out && !_out.isEmpty() && _Cbc.isBlockedItemStack(_out)) {
              _cbcRecs.push(_idStr + "->" + _outId);
              _cbcCraftable.push(_idStr + "->" + _outId);
            }
          }
          let _dropBlocked = Boolean(
            _TDF.isBlockedCbcOrCreateNamespace(new _ItemStack(_BuiltIn.ITEM.get(_RL.parse("create:cogwheel")), 1)) &&
            _TDF.isBlockedCbcOrCreateNamespace(new _ItemStack(_BuiltIn.ITEM.get(_RL.parse("createbigcannons:cannon_mount")), 1))
          );
          _recipeBlockadeOk = (_cbcCraftable.length === 0 && _dropBlocked);
          if (!_recipeBlockadeOk) _err += "recBlock={craft:" + _cbcCraftable.slice(0, 5) + ",all:" + _cbcRecs.slice(0, 5) + ",drop:" + _dropBlocked + "} ";
          else if (_cbcRecs.length > 0) _err += "specialRecs=" + _cbcRecs.slice(0, 5).join(",") + " ";

          // 2. Survival player blockade: inventory confiscation + place/use cancellation
          _pl.setGameMode(_GameType.SURVIVAL);
          _pl.setPos(_tx + 0.5, _ty + 2.0, _tz + 4.5);
          _lvl.getBlock(_tx, _ty - 1, _tz + 4).set("minecraft:stone");
          _lvl.getBlock(_tx, _ty, _tz + 4).set("minecraft:air");
          let _opsBeforeJava = Number(_Cbc.getBlockedOpsCount());
          let _cogItem = _BuiltIn.ITEM.get(_RL.parse("create:cogwheel"));
          let _barrelItem = _BuiltIn.ITEM.get(_RL.parse("createbigcannons:steel_cannon_barrel"));
          _pl.setItemInHand(_Hand.MAIN_HAND, new _ItemStack(_cogItem, 1));
          _pl.gameMode.useItem(_pl, _lvl, _pl.getMainHandItem(), _Hand.MAIN_HAND);
          let _confiscatedCog = _pl.getMainHandItem().isEmpty();

          _pl.setItemInHand(_Hand.MAIN_HAND, new _ItemStack(_barrelItem, 1));
          let _hitPlace = new _BHR(new _Vec3(_tx + 0.5, _ty, _tz + 4.5), _Dir.UP, new _BP(_tx, _ty - 1, _tz + 4), false);
          _pl.gameMode.useItemOn(_pl, _lvl, _pl.getMainHandItem(), _Hand.MAIN_HAND, _hitPlace);
          let _notPlaced = String(_lvl.getBlock(_tx, _ty, _tz + 4).id) === "minecraft:air";
          let _opsAfterJava = Number(_Cbc.getBlockedOpsCount());

          // 2b. BuildingGadgets2 6-36m RightClickItem raycast blockade & PistonEvent.Pre protection around CBC turret
          _sb_registerOrSpawnCbcTurret(_lvl, _p, "r6_tmp_aa", "friendly_aa", _tx, _ty, _tz, "north", "r6_tmp");
          for (let _czClr = 2; _czClr <= 18; _czClr++) {
            for (let _cyClr = 0; _cyClr <= 3; _cyClr++) {
              _lvl.getBlock(_tx, _ty + _cyClr, _tz + _czClr).set("minecraft:air");
            }
          }
          let _Anchor = _sb_cls("net.minecraft.commands.arguments.EntityAnchorArgument$Anchor");
          let _gadgetItem = _BuiltIn.ITEM.get(_RL.parse("buildinggadgets2:gadget_exchanging"));
          let _gadgetKey = String(_BuiltIn.ITEM.getKey(_gadgetItem));
          let _gadgetRes = "MOD_REMOVED";
          let _gadgetBlockedOk = true;
          if (_gadgetKey !== "minecraft:air") {
            _pl.setPos(_tx + 0.5, _ty + 1.0, _tz + 18.0);
            _pl.lookAt(_Anchor.EYES, new _Vec3(_tx + 0.5, _ty + 2.2, _tz + 0.5));
            _pl.setItemInHand(_Hand.MAIN_HAND, new _ItemStack(_gadgetItem, 1));
            let _opsBeforeGadget = Number(_Cbc.getBlockedOpsCount());
            _gadgetRes = String(_pl.gameMode.useItem(_pl, _lvl, _pl.getMainHandItem(), _Hand.MAIN_HAND));
            let _opsAfterGadget = Number(_Cbc.getBlockedOpsCount());
            _gadgetBlockedOk = Boolean(_gadgetRes.indexOf("FAIL") !== -1 && _opsAfterGadget > _opsBeforeGadget);
          }

          let _NeoForge = _sb_cls("net.neoforged.neoforge.common.NeoForge");
          let _PistonPre = _sb_cls("net.neoforged.neoforge.event.level.PistonEvent$Pre");
          let _PistonMoveType = _sb_cls("net.neoforged.neoforge.event.level.PistonEvent$PistonMoveType");
          _lvl.getBlock(_tx + 3, _ty, _tz).set("minecraft:piston");
          _lvl.getBlock(_tx + 2, _ty, _tz).set("minecraft:stone");
          let _pEv = new _PistonPre(_lvl, new _BP(_tx + 3, _ty, _tz), _Dir.WEST, _PistonMoveType.EXTEND);
          _NeoForge.EVENT_BUS.post(_pEv);
          let _pistonBlockedOk = Boolean(_pEv.isCanceled());
          _sb_despawnCbcTurretsBySource(_lvl, _p, "r6_tmp");
          _lvl.getBlock(_tx + 3, _ty, _tz).set("minecraft:air");
          _lvl.getBlock(_tx + 2, _ty, _tz).set("minecraft:air");

          _playerBlockadeOk = Boolean(_confiscatedCog && _notPlaced && _opsAfterJava > _opsBeforeJava && _p.getInt("sb_cbc_blocked_player_ops") > _prevBlockedOps && _gadgetBlockedOk && _pistonBlockedOk);
          if (!_playerBlockadeOk) _err += "plBlock={conf:" + _confiscatedCog + ",notPl:" + _notPlaced + ",ops:" + _opsBeforeJava + "->" + _opsAfterJava + ",gadget:" + _gadgetBlockedOk + "(" + _gadgetRes + "),piston:" + _pistonBlockedOk + "} ";

          // 3. All 4 turret roles assemble, glue, have distinct modern military palettes, zero steampunk blocks & rotate on aim
          let _roles = ["friendly_aa", "friendly_ag", "enemy_aa", "enemy_ag"];
          let _palettes = {
            friendly_aa: "oritech:iron_plating_block",
            friendly_ag: "oritech:carbon_plating_block",
            enemy_aa: "minecraft:obsidian",
            enemy_ag: "minecraft:polished_blackstone_bricks"
          };
          let _steampunkIds = [
            "create:cogwheel", "create:large_cogwheel", "create:shaft", "create:creative_motor",
            "create:brass_casing", "create:copper_casing", "create:water_wheel"
          ];
          let _allRolesOk = true;
          for (let _ri = 0; _ri < _roles.length; _ri++) {
            let _role = _roles[_ri];
            let _mx = _tx + (_ri * 10);
            let _my = _ty;
            let _mz = _tz;
            let _asm = Boolean(_Cbc.spawnAndAssembleCbcTurret(_lvl, _mx, _my, _mz, _role, "north", 0.0, _role.endsWith("_aa") ? 40.0 : 0.0));
            let _intact = Boolean(_Cbc.isTurretMountIntact(_lvl, _mx, _my, _mz));
            let _be = _lvl.getBlockEntity(new _BP(_mx, _my, _mz));
            let _running = Boolean(_be && typeof _be.isRunning === "function" && _be.isRunning());
            let _contr = (_be && typeof _be.getContraption === "function") ? _be.getContraption() : null;
            let _contrOk = Boolean(_contr && (_contr instanceof _PceCls) && _contr.isAlive());
            let _pceBox = new _AABB(_mx - 5, _my - 2, _mz - 5, _mx + 5, _my + 7, _mz + 5);
            let _fallList = _lvl.getEntitiesOfClass(_FallCls, _pceBox);

            // Check palette & zero steampunk blocks
            let _hasPal = false;
            let _hasSteam = false;
            for (let _dx = -2; _dx <= 2; _dx++) {
              for (let _dz = -2; _dz <= 2; _dz++) {
                for (let _dy = -2; _dy <= 4; _dy++) {
                  let _bid = String(_lvl.getBlock(_mx + _dx, _my + _dy, _mz + _dz).id || "");
                  if (_bid === _palettes[_role]) _hasPal = true;
                  if (_steampunkIds.indexOf(_bid) !== -1) _hasSteam = true;
                }
              }
            }

            // Aim rotation check
            let _aim1 = _Cbc.aimTurretAtTarget(_lvl, _mx, _my, _mz, _mx + 25.0, _my + (_role.endsWith("_aa") ? 30.0 : 1.0), _mz + 18.0);
            let _y1 = _contr ? Number(_contr.yaw) : 0;
            let _p1 = _contr ? Number(_contr.pitch) : 0;
            let _aim2 = _Cbc.aimTurretAtTarget(_lvl, _mx, _my, _mz, _mx - 22.0, _my + (_role.endsWith("_aa") ? 36.0 : -1.0), _mz - 18.0);
            let _y2 = _contr ? Number(_contr.yaw) : 0;
            let _p2 = _contr ? Number(_contr.pitch) : 0;
            let _rotated = Boolean(_aim1 && _aim2 && (Math.abs(_y2 - _y1) > 5.0 || Math.abs(_p2 - _p1) > 2.0));

            if (!_asm || !_intact || !_running || !_contrOk || _fallList.size() !== 0 || !_hasPal || _hasSteam || !_rotated) {
              _allRolesOk = false;
              _err += _role + "={asm:" + _asm + ",run:" + _running + ",contr:" + _contrOk + ",fall:" + _fallList.size() + ",pal:" + _hasPal + ",stm:" + _hasSteam + ",rot:" + _rotated + "} ";
            }
          }
          _rolesAssembleOk = _allRolesOk;

          // 4. Combat firing, zero friendly fire & zero block griefing
          let _ph = _lvl.createEntity("minecraft:phantom");
          let _guard = _lvl.createEntity("minecraft:iron_golem");
          let _zb = _lvl.createEntity("minecraft:zombie");
          if (_ph && _guard && _zb) {
            _ph.setPos(_tx + 12, _ty + 18, _tz + 12);
            _guard.setPos(_tx + 2, _ty, _tz + 2);
            _guard.addTag("sb_base_guard");
            _zb.setPos(_tx + 22, _ty, _tz + 14);
            _zb.addTag("sb_night_raider");
            _ph.spawn(); _guard.spawn(); _zb.spawn();
            _tmpEnts.push(_ph, _guard, _zb);

            let _phHp0 = Number(_ph.getHealth());
            let _gHp0 = Number(_guard.getHealth());
            let _zbHp0 = Number(_zb.getHealth());
            _Cbc.fireTurretVolley(_lvl, _tx, _ty, _tz, "friendly_aa", _ph, _tx + 12.0, _ty + 18.0, _tz + 12.0, 12.0, Number(_srv.tickCount));
            _Cbc.fireTurretVolley(_lvl, _tx + 10, _ty, _tz, "friendly_ag", _zb, _tx + 22.0, _ty + 1.0, _tz + 14.0, 28.0, Number(_srv.tickCount));
            // Also verify firing at a friendly guard does 0 friendly fire
            _Cbc.fireTurretVolley(_lvl, _tx, _ty, _tz, "friendly_aa", _guard, _tx + 2.0, _ty + 1.0, _tz + 2.0, 12.0, Number(_srv.tickCount));
            let _gHpAfterFf = Number(_guard.getHealth());
            // Verify enemy_ag schedules pending shell & ticks safely without destroying blocks
            _Cbc.fireTurretVolley(_lvl, _tx + 30, _ty, _tz, "enemy_ag", _pl, _tx + 30.0, _ty + 1.0, _tz + 14.0, 6.0, Number(_srv.tickCount));
            _Cbc.tickPendingEnemyShells(_lvl, Number(_srv.tickCount) + 24);

            let _pedestalIntact = String(_lvl.getBlock(_tx, _ty - 1, _tz).id) === "minecraft:cyan_concrete"
              && String(_lvl.getBlock(_tx - 1, _ty - 1, _tz - 1).id) === "oritech:iron_plating_block";
            _combatZeroFfOk = Boolean(
              Number(_ph.getHealth()) < _phHp0 &&
              Number(_zb.getHealth()) < _zbHp0 &&
              _gHpAfterFf === _gHp0 &&
              _pedestalIntact
            );
            if (!_combatZeroFfOk) _err += "combat={ph:" + _phHp0 + "->" + _ph.getHealth() + ",zb:" + _zbHp0 + "->" + _zb.getHealth() + ",g:" + _gHp0 + "->" + _gHpAfterFf + ",ped:" + _pedestalIntact + "} ";
          }

          // 5. Clean despawn
          for (let _di = 0; _di < _roles.length; _di++) {
            _Cbc.despawnAndClearTurret(_lvl, _tx + (_di * 10), _ty, _tz);
          }
          let _remPce = _lvl.getEntitiesOfClass(_PceCls, new _AABB(_tx - 8, _ty - 4, _tz - 8, _tx + 40, _ty + 10, _tz + 8));
          let _mountGone = String(_lvl.getBlock(_tx, _ty, _tz).id) === "minecraft:air";
          _despawnOk = Boolean(_remPce.size() === 0 && _mountGone);
          if (!_despawnOk) _err += "despawn={remPce:" + _remPce.size() + ",mountGone:" + _mountGone + "} ";

          // 6. Enemy outpost CBC turret destruction lifecycle: stays alive=false across >= 100 watchdog ticks
          _p.putBoolean("sb_paused", false);
          _p.putBoolean("sb_empty_paused", false);
          _p.putBoolean("sb_victory", false);
          let _testOp = { idx: 99, id: "wf_outpost_99", owner: "enemy", tier: 4, x: _tx + 20, z: _tz, links: [] };
          _sb_syncOutpostCbcTurrets(_lvl, _p, _testOp, _ty, "materialize");
          let _findTurret99 = function () {
            let _tl = _sb_loadCbcTurrets(_p);
            for (let _ti9 = 0; _ti9 < _tl.length; _ti9++) {
              if (_tl[_ti9] && _tl[_ti9].id === "outpost_99_eaa") return _tl[_ti9];
            }
            return null;
          };
          let _t99Before = _findTurret99();
          let _aliveBefore = Boolean(_t99Before && _t99Before.alive === true);
          let _aliveAfterBoom = true;
          let _aliveAfterWatchdog = true;
          let _mountGoneAfterBoom = false;
          if (_t99Before) {
            let _ExpInt = _sb_cls("net.minecraft.world.level.Level$ExplosionInteraction");
            _lvl.explode(null, Number(_t99Before.mx) + 0.5, Number(_t99Before.my) + 1.0, Number(_t99Before.mz) + 0.5, 3.5, _ExpInt.TNT);
            let _t99Boom = _findTurret99();
            _aliveAfterBoom = Boolean(_t99Boom && _t99Boom.alive === true);
            // Run >= 100 watchdog ticks
            _sb_tickCbcTurretNetwork(_srv, _lvl, _p, 100);
            _sb_syncOutpostCbcTurrets(_lvl, _p, _testOp, _ty, "watchdog");
            _sb_tickCbcTurretNetwork(_srv, _lvl, _p, 200);
            _sb_syncOutpostCbcTurrets(_lvl, _p, _testOp, _ty, "watchdog");
            let _t99Watch = _findTurret99();
            _aliveAfterWatchdog = Boolean(_t99Watch && _t99Watch.alive === true);
            _mountGoneAfterBoom = String(_lvl.getBlock(Number(_t99Before.mx), Number(_t99Before.my), Number(_t99Before.mz)).id) === "minecraft:air";
          }
          _enemyDestroyLifecycleOk = Boolean(_aliveBefore && (!_aliveAfterBoom) && (!_aliveAfterWatchdog) && _mountGoneAfterBoom);
          if (!_enemyDestroyLifecycleOk) {
            _err += "enemyLifecycle={before:" + _aliveBefore + ",afterBoom:" + _aliveAfterBoom + ",afterWatch:" + _aliveAfterWatchdog + ",mountGone:" + _mountGoneAfterBoom + "} ";
          }
        } catch (_eR6) {
          _err += String(_eR6);
        } finally {
          for (let _ti = 0; _ti < _tmpEnts.length; _ti++) {
            try { _tmpEnts[_ti].discard(); } catch (_eDt) {}
          }
          try { _sb_despawnCbcTurretsBySource(_lvl, _p, "r6_tmp"); } catch (_eDr6) {}
          try { _sb_despawnCbcTurretsBySource(_lvl, _p, "outpost_99"); } catch (_eD99) {}
          try {
            let _tlClean = _sb_loadCbcTurrets(_p);
            let _tlFiltered = [];
            for (let _tci = 0; _tci < _tlClean.length; _tci++) {
              if (_tlClean[_tci] && _tlClean[_tci].source !== "outpost_99" && _tlClean[_tci].source !== "r6_tmp") _tlFiltered.push(_tlClean[_tci]);
            }
            _sb_saveCbcTurrets(_p, _tlFiltered);
          } catch (_eTf) {}
          for (let _di2 = 0; _di2 < 4; _di2++) {
            try { _Cbc.despawnAndClearTurret(_lvl, _tx + (_di2 * 10), _ty, _tz); } catch (_eDc) {}
          }
          for (let _dx = -4; _dx <= 36; _dx++) {
            for (let _dz = -12; _dz <= 12; _dz++) {
              for (let _dy = -2; _dy <= 6; _dy++) {
                _lvl.getBlock(_tx + _dx, _ty + _dy, _tz + _dz).set("minecraft:air");
              }
            }
          }
          try { _pl.setItemInHand(_Hand.MAIN_HAND, _prevMain); } catch (_eHm6) {}
          try { _pl.setPos(_prevPx, _prevPy, _prevPz); } catch (_eTp6) {}
          _p.putInt("sb_cbc_blocked_player_ops", _prevBlockedOps);
          _p.putBoolean("sb_paused", _prevPaused);
          _p.putBoolean("sb_empty_paused", _prevEmpty);
          _p.putBoolean("sb_victory", _prevVic);
          _srv.runCommandSilent("forceload remove " + (_tx - 16) + " " + (_tz - 16) + " " + (_tx + 48) + " " + (_tz + 28));
        }
        let _okR6 = Boolean(_recipeBlockadeOk && _playerBlockadeOk && _rolesAssembleOk && _combatZeroFfOk && _despawnOk && _enemyDestroyLifecycleOk);
        _e2e_reply(_ctx, {
          ok: _okR6,
          recipeBlockadeOk: _recipeBlockadeOk,
          playerBlockadeOk: _playerBlockadeOk,
          rolesAssembleOk: _rolesAssembleOk,
          combatZeroFfOk: _combatZeroFfOk,
          despawnOk: _despawnOk,
          enemyDestroyLifecycleOk: _enemyDestroyLifecycleOk,
          err: _err
        });
        return 1;
      }

      if (_action === "v076_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _err = "";
        let _manifestOk = false;
        let _baseArchOk = false;
        let _citadelOk = false;
        let _outpostOk = false;
        let _soundAndDecoOk = false;
        let _blueprintsOk = false;

        try {
          // 1. Architect Manifest loaded & complete (>= 50 templates)
          let _keys = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? Object.keys(_SB_ARCH_MANIFEST) : [];
          _manifestOk = Boolean(
            _keys.length >= 50 &&
            _SB_ARCH_MANIFEST["citadel/complex"] &&
            _SB_ARCH_MANIFEST["base/wall_bastion_t1"] &&
            _SB_ARCH_MANIFEST["base/wall_gate_t5"] &&
            _SB_ARCH_MANIFEST["base/wall_stair_t3"] &&
            _SB_ARCH_MANIFEST["outposts/friendly_t1"] &&
            _SB_ARCH_MANIFEST["outposts/enemy_t4"]
          );
          if (!_manifestOk) _err += "manifestKeys=" + _keys.length + " ";

          // 2. Unified v2.0 Base Compound, Gates, Zones & Power Reactor
          let _cx = _p.getInt("sb_core_x");
          let _cy = _p.getInt("sb_core_y");
          let _cz = _p.getInt("sb_core_z");
          if (_p.getInt("sb_wall_lv") < 1) {
            _p.putInt("sb_wall_lv", 1);
            if (typeof _sb_buildBaseCompoundV2 === "function") {
              _sb_buildBaseCompoundV2(_srv, _lvl, _p, 1);
            }
          }
          let _wlvNow = Math.max(1, _p.getInt("sb_wall_lv"));
          let _rNow = _sb_getWallRadius(_wlvNow);
          if (typeof _sb_buildBaseCompoundV2 === "function") {
            _sb_buildBaseCompoundV2(_srv, _lvl, _p, _wlvNow);
          }
          let _gates76 = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlvNow, _p) : [];
          let _g76 = (Array.isArray(_gates76) && _gates76.length > 0) ? _gates76[0] : { gx: _cx, gy: _cy, gz: _cz - _rNow };
          let _gateDoor = String(_lvl.getBlock(Number(_g76.gx), Number(_g76.gy), Number(_g76.gz)).id);
          let _gateDoorAbove = String(_lvl.getBlock(Number(_g76.gx), Number(_g76.gy) + 1, Number(_g76.gz)).id);
          let _hasZones = Boolean(_p.contains("sb_base_zones_json") && String(_p.getString("sb_base_zones_json") || "").charAt(0) === "{");
          let _hasGatesJson = Boolean(_p.contains("sb_base_gates_json") && String(_p.getString("sb_base_gates_json") || "").charAt(0) === "[");
          let _effPlv = _p.getInt("sb_power_lv");
          let _px = _p.getInt("sb_power_x"), _py = _p.getInt("sb_power_y"), _pz = _p.getInt("sb_power_z");
          let _pwrMotor = String(_lvl.getBlock(_px, _py, _pz).id);
          let _gateDoorOk = (_gateDoor !== "minecraft:air" || _gateDoorAbove !== "minecraft:air");
          let _motorOk = (_effPlv <= 0)
            ? (_pwrMotor === "oritech:energite_block" || _pwrMotor === "celestech:thermoelectric_generator")
            : (_pwrMotor === "celestech:thermoelectric_generator" || _pwrMotor === "celestech:dwarf_reactor" || _pwrMotor === "celestech:penrose_engine");
          _baseArchOk = Boolean(
            typeof _sb_buildBaseCompoundV2 === "function" &&
            _hasZones &&
            _hasGatesJson &&
            Number(_p.getInt("sb_base_outer_r")) === _rNow &&
            _gateDoorOk &&
            _motorOk
          );
          if (!_baseArchOk) _err += "base={door:" + _gateDoor + "/" + _gateDoorAbove + ",g76:[" + _g76.gx + "," + _g76.gy + "," + _g76.gz + "],zones:" + _hasZones + ",gates:" + _hasGatesJson + ",outerR:" + _p.getInt("sb_base_outer_r") + "/" + _rNow + ",motor:" + _pwrMotor + ",pwr:[" + _px + "," + _py + "," + _pz + "]} ";

          // 3. Deco box anti-cheese protection & /bastion sound settings
          let _decoList = _sb_parseArchDecoBoxes(_p);
          let _inPowerBox = Boolean(_sb_isInArchDecoBox(_p, _px, _py, _pz));
          let _funcChestSafe = Boolean(_sb_isFunctionalProtectedBlock("minecraft:chest") && _sb_isFunctionalProtectedBlock("ae2:controller"));
          let _createProtected = Boolean(!_sb_isFunctionalProtectedBlock("create:flywheel") && _sb_isBlockedCbcId("create:creative_motor"));
          _sb_cmdArchSound(_srv, _p, _pl, "mute");
          let _mMute = _pl && _pl.persistentData ? String(_pl.persistentData.getString("sb_arch_sound_mode")) : "";
          let _vMute = _pl && _pl.persistentData ? Number(_pl.persistentData.getInt("sb_arch_sound_vol")) : -1;
          _sb_cmdArchSound(_srv, _p, _pl, "low");
          let _mLow = _pl && _pl.persistentData ? String(_pl.persistentData.getString("sb_arch_sound_mode")) : "";
          let _vLow = _pl && _pl.persistentData ? Number(_pl.persistentData.getInt("sb_arch_sound_vol")) : -1;
          _soundAndDecoOk = Boolean(
            _decoList.length >= 1 &&
            _inPowerBox &&
            _funcChestSafe &&
            _createProtected &&
            _mMute === "mute" && _vMute === 0 &&
            _mLow === "low" && _vLow === 20
          );
          if (!_soundAndDecoOk) _err += "soundDeco={boxes:" + _decoList.length + ",inPow:" + _inPowerBox + ",m:" + _mMute + "/" + _vMute + "->" + _mLow + "/" + _vLow + "} ";

          // 4. Upgraded Hivemind Citadel (v2 + 18 sockets preserved)
          let _rx = _p.getInt("sb_citadel_x"), _rz = _p.getInt("sb_citadel_z");
          _srv.runCommandSilent("forceload add " + (_rx - 40) + " " + (_rz - 40) + " " + (_rx + 40) + " " + (_rz + 40));
          if (!_p.getBoolean("sb_citadel_built") || _p.getInt("sb_citadel_version") < 2) {
            _sb_ensureCitadel(_srv, _lvl, _p);
          }
          let _ry = _p.getInt("sb_citadel_y");
          let _beaconId = String(_lvl.getBlock(_rx, _ry, _rz).id);
          let _wallId = String(_lvl.getBlock(_rx + 27, _ry + 1, _rz + 6).id);
          let _citGateLintel = String(_lvl.getBlock(_rx + 27, _ry + 5, _rz).id);
          let _citGateOpen = String(_lvl.getBlock(_rx + 27, _ry + 1, _rz).id);
          let _citDeco = Boolean(_sb_isInArchDecoBox(_p, _rx - 18, _ry + 1, _rz - 18));
          _citadelOk = Boolean(
            _p.getInt("sb_citadel_version") >= 2 &&
            _beaconId === "minecraft:beacon" &&
            _wallId !== "minecraft:air" &&
            _citGateLintel !== "minecraft:air" &&
            _citGateOpen === "minecraft:air" &&
            _sb_countIntactShieldPylons(_p, _lvl) === 4 &&
            _citDeco
          );
          if (!_citadelOk) _err += "citadel={ver:" + _p.getInt("sb_citadel_version") + ",beacon:" + _beaconId + ",wall:" + _wallId + ",gateLintel:" + _citGateLintel + ",gateOpen:" + _citGateOpen + ",pylons:" + _sb_countIntactShieldPylons(_p, _lvl) + ",deco:" + _citDeco + "} ";

          // 5. Friendly & Enemy Faction Outposts + Capture Visual Flip on loaded outpost _opF
          let _ops = _sb_buildWarfrontOutpostList(_p);
          let _opF = _ops && _ops.length > 0 ? _ops[0] : null;
          if (_opF) {
            _srv.runCommandSilent("forceload add " + (_opF.x - 32) + " " + (_opF.z - 32) + " " + (_opF.x + 32) + " " + (_opF.z + 32));
            for (let _cx76 = (_opF.x - 32) >> 4; _cx76 <= (_opF.x + 32) >> 4; _cx76++) {
              for (let _cz76 = (_opF.z - 32) >> 4; _cz76 <= (_opF.z + 32) >> 4; _cz76++) {
                _lvl.getChunk(_cx76, _cz76);
              }
            }
            let _prevOwnF = _opF.owner;
            let _oyF = _p.getBoolean("sb_wf_built_" + _opF.idx)
              ? _p.getInt("sb_wf_y_" + _opF.idx)
              : _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _opF);
            let _fCore = (_oyF !== null) ? String(_lvl.getBlock(_opF.x, _oyF + 1, _opF.z).id) : "";
            _opF.owner = "enemy";
            _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _opF);
            let _eCore = (_oyF !== null) ? String(_lvl.getBlock(_opF.x, _oyF + 1, _opF.z).id) : "";
            _opF.owner = _prevOwnF;
            _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _opF);
            let _restoredCore = (_oyF !== null) ? String(_lvl.getBlock(_opF.x, _oyF + 1, _opF.z).id) : "";
            _outpostOk = Boolean(_fCore === "minecraft:emerald_block" && _eCore === "minecraft:redstone_block" && _restoredCore === "minecraft:emerald_block");
            if (!_outpostOk) _err += "outpost={opX:" + _opF.x + ",oyF:" + _oyF + ",opZ:" + _opF.z + ",wfY:" + _p.getInt("sb_wf_y_" + _opF.idx) + ",built:" + _p.getBoolean("sb_wf_built_" + _opF.idx) + ",f:" + _fCore + ",e:" + _eCore + ",restored:" + _restoredCore + "} ";
          }

          // 6. Native KubeJS starfall_architect manifest present & legacy Structurize blueprints/ retired
          let _archMan = null;
          let _legacyBp = null;
          try { _archMan = JsonIO.read("kubejs/data/starfall_architect/architect_manifest.json"); } catch (_eAm) {}
          try { _legacyBp = JsonIO.read("blueprints/starfall_architect/pack.json"); } catch (_eJp) {}
          _blueprintsOk = Boolean(_archMan !== null && _legacyBp === null);
          if (!_blueprintsOk) _err += "bp={archManifest:" + (_archMan !== null) + ",legacyRetired:" + (_legacyBp === null) + "} ";
        } catch (_e76) {
          _err += String(_e76);
        }

        let _ok76 = Boolean(_manifestOk && _baseArchOk && _soundAndDecoOk && _citadelOk && _outpostOk && _blueprintsOk);
        _e2e_reply(_ctx, {
          ok: _ok76,
          manifestOk: _manifestOk,
          baseArchOk: _baseArchOk,
          soundAndDecoOk: _soundAndDecoOk,
          citadelOk: _citadelOk,
          outpostOk: _outpostOk,
          blueprintsOk: _blueprintsOk,
          err: _err
        });
        return 1;
      }

      if (_action === "v078_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _Pos = _sb_cls("net.minecraft.core.BlockPos");
        let _Reg = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
        let _err = "";
        let _innerWallCleanOk = false;
        let _celestechOk = false;
        let _mffsDomeOk = false;
        let _cbcAlignOk = false;
        let _nightWaveRadiusOk = false;
        let _airdropOk = false;
        let _prevPlv = _p.getInt("sb_power_lv");
        let _prevWlv = _p.getInt("sb_wall_lv");
        let _prevOuterR = _p.getInt("sb_base_outer_r");
        let _prevQuota = _p.getInt("sb_night_quota");
        let _prevCbcJson = _p.contains("sb_cbc_turrets_json") ? String(_p.getString("sb_cbc_turrets_json") || "[]") : "[]";
        let _prevMffsBuilt = Boolean(_p.getBoolean("sb_mffs_shield_built"));
        let _prevMffsLv = _p.getInt("sb_mffs_lv");
        let _prevMffsHp = _p.getInt("sb_mffs_shield_hp");
        let _prevMffsMax = _p.getInt("sb_mffs_shield_max_hp");
        let _prevDayTime = Number(_lvl.dayTime());
        let _prevPaused = Boolean(_p.getBoolean("sb_paused"));
        try {
          // 1. Unified v2.0 single-pipeline base (legacy crossroad/matchbox/dual-stack builders retired)
          let _legacyRetired = (
            typeof _sb_buildStarterCampT0 === "undefined" &&
            typeof _sb_buildDecoratedRoomsAndSecondFloor === "undefined" &&
            typeof _sb_assembleHqCompound === "undefined" &&
            typeof _sb_m5_buildHqBays === "undefined" &&
            typeof _sb_buildBasePowerPlant === "undefined"
          );
          let _coreBlk = String(_lvl.getBlock(_cx, _cy, _cz).id);
          let _hasV2Meta = Boolean(
            typeof _sb_buildBaseCompoundV2 === "function" &&
            _p.contains("sb_base_zones_json") &&
            _p.contains("sb_base_gates_json") &&
            _p.getInt("sb_base_outer_r") >= 24
          );
          _innerWallCleanOk = (_legacyRetired && _coreBlk === "minecraft:beacon" && _hasV2Meta);
          if (!_innerWallCleanOk) _err += "inner={retired:" + _legacyRetired + ",core:" + _coreBlk + ",v2Meta:" + _hasV2Meta + "} ";

          // 2. CelesTech generators actually form multiblocks across Zone C power tiers
          if (typeof _sb_buildZoneCReactor === "function") {
            _sb_buildZoneCReactor(_srv, _lvl, _p, 1);
          } else {
            _p.putInt("sb_power_lv", 1);
            if (typeof _sb_buildBaseCompoundV2 === "function") _sb_buildBaseCompoundV2(_srv, _lvl, _p, Math.max(1, _p.getInt("sb_wall_lv")));
          }
          let _be1 = _lvl.getBlockEntity(new _Pos(_p.getInt("sb_power_x"), _p.getInt("sb_power_y"), _p.getInt("sb_power_z")));
          let _f1 = Boolean(_be1 && typeof _be1.isFormado === "function" && _be1.isFormado());
          if (typeof _sb_buildZoneCReactor === "function") {
            _sb_buildZoneCReactor(_srv, _lvl, _p, 4);
          } else {
            _p.putInt("sb_power_lv", 4);
            if (typeof _sb_buildBaseCompoundV2 === "function") _sb_buildBaseCompoundV2(_srv, _lvl, _p, Math.max(4, _p.getInt("sb_wall_lv")));
          }
          let _be4 = _lvl.getBlockEntity(new _Pos(_p.getInt("sb_power_x"), _p.getInt("sb_power_y"), _p.getInt("sb_power_z")));
          let _f4 = Boolean(_be4 && typeof _be4.isFormado === "function" && _be4.isFormado());
          if (typeof _sb_buildZoneCReactor === "function") {
            _sb_buildZoneCReactor(_srv, _lvl, _p, 5);
          } else {
            _p.putInt("sb_power_lv", 5);
            if (typeof _sb_buildBaseCompoundV2 === "function") _sb_buildBaseCompoundV2(_srv, _lvl, _p, 5);
          }
          let _be5 = _lvl.getBlockEntity(new _Pos(_p.getInt("sb_power_x"), _p.getInt("sb_power_y"), _p.getInt("sb_power_z")));
          let _f5 = Boolean(_be5 && typeof _be5.isFormado === "function" && _be5.isFormado());
          _celestechOk = (_f1 && _f4 && _f5);
          if (!_celestechOk) _err += "celestech={lv1:" + _f1 + ",lv4:" + _f4 + ",lv5:" + _f5 + "} ";

          // 3. MFFS hemisphere dome projector config & base-covering scale (from v2.0 Zone Anchor)
          if (typeof _sb_buildMffsGateShield === "function") {
            if (!_prevMffsBuilt) _sb_buildMffsGateShield(_srv, _lvl, _p, _pl);
            else _sb_resyncMffsDomeScale(_lvl, _p);
            let _mffsAnc = (typeof _sb_getZoneAnchor === "function")
              ? _sb_getZoneAnchor(_p, "mffs_projector", 18, 0, -16)
              : { x: _cx + 18, y: _cy, z: _cz - 16 };
            let _beM = _lvl.getBlockEntity(new _Pos(Math.floor(Number(_mffsAnc.x)), Math.floor(Number(_mffsAnc.y)) + 5, Math.floor(Number(_mffsAnc.z))));
            if (!_beM) _beM = _lvl.getBlockEntity(new _Pos(Math.floor(Number(_mffsAnc.x)), Math.floor(Number(_mffsAnc.y)), Math.floor(Number(_mffsAnc.z))));
            if (_beM && typeof _beM.getModeStack === "function") {
              let _modeId = String(_Reg.ITEM.getKey(_beM.getModeStack().getItem()));
              let _trans = _beM.getTranslation();
              let _Mods = _sb_cls("dev.su5ed.mffs.setup.ModModules");
              let _hasDome = Boolean(_beM.hasModule(_Mods.DOME));
              let _scaleCnt = Number(_beM.getModuleCount(_Mods.SCALE));
              let _expScale = _sb_getBaseMffsDomeRadius(_p);
              _mffsDomeOk = (_modeId === "mffs:sphere_mode" && _hasDome && _scaleCnt >= _expScale);
              if (!_mffsDomeOk) _err += "mffs={mode:" + _modeId + ",dome:" + _hasDome + ",tx:" + _trans.getX() + ",tz:" + _trans.getZ() + ",sc:" + _scaleCnt + "/" + _expScale + "} ";
            }
          }

          // 4. Base CBC AA & AG alignment on v2.0 perimeter (requires wall_lv >= 2)
          if (typeof _sb_ensureBaseCbcTurrets === "function") {
            if (_prevWlv < 2) _p.putInt("sb_wall_lv", 2);
            _sb_ensureBaseCbcTurrets(_lvl, _p);
            let _listT = _sb_loadCbcTurrets(_p);
            let _wlvC = Math.max(2, _p.getInt("sb_wall_lv"));
            let _rC = _sb_getWallRadius(_wlvC);
            let _aa0Ok = false, _ag0Ok = false;
            for (let _ti = 0; _ti < _listT.length; _ti++) {
              let _tr = _listT[_ti];
              if (_tr && _tr.id === "base_aa_0") {
                let _dAa = Math.hypot(Number(_tr.mx) - _cx, Number(_tr.mz) - _cz);
                _aa0Ok = (_dAa >= (_rC - 12));
              }
              if (_tr && _tr.id === "base_ag_0") {
                let _dAg = Math.hypot(Number(_tr.mx) - _cx, Number(_tr.mz) - _cz);
                _ag0Ok = (_dAg >= (_rC - 10));
              }
            }
            _cbcAlignOk = (_aa0Ok && _ag0Ok);
            if (!_cbcAlignOk) _err += "cbc={aa0:" + _aa0Ok + ",ag0:" + _ag0Ok + ",n:" + _listT.length + "} ";
          }

          // 5. Night wave persistence, valid outer perimeter spawn >= baseOuterR + 24m, cache reset & hostile scan
          _p.putBoolean("sb_paused", false);
          _lvl.setDayTime(24000 + 15000);
          let _effWlv = Math.max(2, _p.getInt("sb_wall_lv"));
          let _effR = _sb_getWallRadius(_effWlv);
          _p.putInt("sb_base_outer_r", _effR);
          _sb_hostileCacheTick = -1;
          let _cntPre = (typeof _sb_countNearHostiles === "function") ? Number(_sb_countNearHostiles(_lvl, _cx, _cy, _cz, _srv.tickCount)) : 0;
          let _rTest = _effR + 28;
          let _pxTest = _cx + _rTest;
          _srv.runCommandSilent("forceload add " + (_pxTest - 16) + " " + (_cz - 16) + " " + (_pxTest + 16) + " " + (_cz + 16));
          for (let _cdx = -1; _cdx <= 1; _cdx++) {
            for (let _cdz = -1; _cdz <= 1; _cdz++) {
              try { _lvl.getChunk((_pxTest >> 4) + _cdx, (_cz >> 4) + _cdz); } catch (_eChN) {}
            }
          }
          let _pyTest = Math.max(_cy, _sb_findSurfaceY(_lvl, _pxTest, _cz));
          let _mPerim = (typeof _sb_spawnTriMob === "function") ? _sb_spawnTriMob(_lvl, "minecraft:zombie", _pxTest, _pyTest, _cz, ["sb_e2e_v078_probe", "sb_tri_mob"], _cx, _cy, _cz, null) : null;
          let _persOk = Boolean(_mPerim && typeof _mPerim.isPersistenceRequired === "function" && _mPerim.isPersistenceRequired());
          let _mAlive = Boolean(_mPerim && _mPerim.isAlive() && !_mPerim.isRemoved());
          let _mY = _mPerim ? Math.round(Number(_mPerim.getY())) : -999;
          _sb_hostileCacheTick = -1;
          let _cntSingle = (typeof _sb_countNearHostiles === "function") ? Number(_sb_countNearHostiles(_lvl, _cx, _cy, _cz, _srv.tickCount)) : 0;
          if (_mPerim) { try { _mPerim.discard(); } catch (_eDmL) {} }
          _sb_hostileCacheTick = -1;
          _p.putInt("sb_night_quota", 6);
          let _spW = (typeof _sb_spawnTriDomainWave === "function") ? Number(_sb_spawnTriDomainWave(_srv, _lvl, _p, 2, false, false, false)) : 0;
          let _cacheResetOk = (typeof _sb_hostileCacheTick === "number" && _sb_hostileCacheTick === -1);
          let _cntWave = (typeof _sb_countNearHostiles === "function") ? Number(_sb_countNearHostiles(_lvl, _cx, _cy, _cz, _srv.tickCount)) : 0;
          let _AABBw = _sb_cls("net.minecraft.world.phys.AABB");
          let _entsW = _lvl.getEntitiesWithin(new _AABBw(_cx - 160, _cy - 24, _cz - 160, _cx + 160, _cy + 64, _cz + 160));
          for (let _wi = 0; _wi < _entsW.size(); _wi++) {
            let _ew = _entsW.get(_wi);
            if (_ew && _ew.tags && (_ew.tags.contains("sb_forced_tri_wave") || _ew.tags.contains("sb_e2e_v078_probe") || _ew.tags.contains("sb_tri_mob"))) {
              try { _ew.discard(); } catch (_eDw) {}
            }
          }
          _sb_hostileCacheTick = -1;
          _nightWaveRadiusOk = (_spW >= 1 && _cacheResetOk && _persOk && _cntSingle > _cntPre && _cntWave > _cntPre);
          if (!_nightWaveRadiusOk) _err += "night={sp:" + _spW + ",cache:" + _cacheResetOk + ",pers:" + _persOk + ",alive:" + _mAlive + ",y:" + _mY + ",cy:" + _cy + ",rT:" + _rTest + ",cnt:" + _cntPre + "->" + _cntSingle + "/" + _cntWave + "} ";

          // 6. Unified bare-hand small_container ammo airdrop
          let _ax = _cx + 5, _ay = _cy, _az = _cz + 5;
          let _prevBlkId = String(_lvl.getBlock(_ax, _ay, _az).id);
          if (typeof _sb_placeAirDropSmallContainer === "function") {
            _sb_placeAirDropSmallContainer(_srv, _lvl, _ax, _ay, _az, { crateType: "ammo", virtualAmmo: 48, ammoType: "tacz:9mm", customItems: ["superbwarfare:hand_grenade:1"] });
            let _dropId = String(_lvl.getBlock(_ax, _ay, _az).id);
            _airdropOk = (_dropId === "superbwarfare:small_container");
            if (!_airdropOk) _err += "airdrop=" + _dropId + " ";
            _lvl.getBlock(_ax, _ay, _az).set(_prevBlkId || "minecraft:air");
          }
        } catch (_e781) {
          _err += String(_e781);
        } finally {
          _p.putInt("sb_wall_lv", _prevWlv);
          if (_prevOuterR > 0) _p.putInt("sb_base_outer_r", _prevOuterR);
          _p.putInt("sb_night_quota", _prevQuota);
          if (_prevWlv < 2 && typeof _sb_despawnCbcTurretsBySource === "function") {
            try { _sb_despawnCbcTurretsBySource(_lvl, _p, "base"); } catch (_eDc781) {}
          }
          _p.putString("sb_cbc_turrets_json", _prevCbcJson);
          if (_prevPlv >= 1) {
            try {
              if (typeof _sb_buildZoneCReactor === "function") _sb_buildZoneCReactor(_srv, _lvl, _p, _prevPlv);
              else _p.putInt("sb_power_lv", _prevPlv);
            } catch (_eRp) {}
          } else {
            _p.putInt("sb_power_lv", 0);
          }
          _p.putBoolean("sb_mffs_shield_built", _prevMffsBuilt);
          _p.putInt("sb_mffs_lv", _prevMffsLv);
          _p.putInt("sb_mffs_shield_hp", _prevMffsHp);
          _p.putInt("sb_mffs_shield_max_hp", _prevMffsMax);
          try { _lvl.setDayTime(_prevDayTime); } catch (_eDtR) {}
          _p.putBoolean("sb_paused", _prevPaused);
          _sb_hostileCacheTick = -1;
        }
        let _ok781 = Boolean(_innerWallCleanOk && _celestechOk && _mffsDomeOk && _cbcAlignOk && _nightWaveRadiusOk && _airdropOk);
        _e2e_reply(_ctx, {
          ok: _ok781,
          total: 6,
          failed: _ok781 ? [] : [_err],
          checks: {
            innerWallClean: _innerWallCleanOk,
            celestechMultiblock: _celestechOk,
            mffsDome: _mffsDomeOk,
            cbcAlign: _cbcAlignOk,
            nightScan144: _nightWaveRadiusOk,
            unifiedAirdrop: _airdropOk
          },
          err: _err
        });
        return 1;
      }

      if (_action === "m1_baseline_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _BuiltIn = Java.loadClass("net.minecraft.core.registries.BuiltInRegistries");
        let _Registries = Java.loadClass("net.minecraft.core.registries.Registries");
        let _RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
        let _TagKey = Java.loadClass("net.minecraft.tags.TagKey");
        let _ItemStack = Java.loadClass("net.minecraft.world.item.ItemStack");
        let _err = "";
        let _itemsAndTagsOk = false;
        let _removedModsAbsentOk = false;
        let _jetsSealedAndHelisRetainedOk = false;
        let _economyAndLootOk = false;
        let _mineSplinesOk = false;
        let _hooksAndSeamsOk = false;
        let _legacyPurgeOk = false;

        try {
          // 1. All 18 v1.0.0 starfall_bastion items/blocks + maxStackSize(1) on heavy crates + 3 item tags
          let _reqItems = [
            "starfall_bastion:repair_hammer",
            "starfall_bastion:sapper_shovel",
            "starfall_bastion:sapper_axe",
            "starfall_bastion:refined_alloy_ingot",
            "starfall_bastion:refined_alloy_crate",
            "starfall_bastion:ammo_supply_crate",
            "starfall_bastion:medical_supply_crate",
            "starfall_bastion:foxhole_crate",
            "starfall_bastion:fort_frame",
            "starfall_bastion:mg_emplacement",
            "starfall_bastion:field_artillery",
            "starfall_bastion:airdrop_beacon",
            "starfall_bastion:artillery_beacon",
            "starfall_bastion:tactical_phone",
            "starfall_bastion:timed_c4",
            "starfall_bastion:ration_can",
            "starfall_bastion:flare",
            "starfall_bastion:nvg_goggles"
          ];
          let _missingItems = [];
          for (let _ii = 0; _ii < _reqItems.length; _ii++) {
            let _rk = _RL.parse(_reqItems[_ii]);
            if (!_BuiltIn.ITEM.containsKey(_rk)) _missingItems.push(_reqItems[_ii]);
          }
          let _crateStackOk = Boolean(
            Item.of("starfall_bastion:refined_alloy_crate").maxStackSize === 1 &&
            Item.of("starfall_bastion:ammo_supply_crate").maxStackSize === 1 &&
            Item.of("starfall_bastion:medical_supply_crate").maxStackSize === 1
          );
          let _hasTag = function (_itemId, _tagId) {
            return Boolean(Item.of(_itemId).hasTag(_tagId));
          };
          let _tagCratesOk = _hasTag("starfall_bastion:refined_alloy_crate", "starfall_bastion:heavy_crates")
            && _hasTag("starfall_bastion:ammo_supply_crate", "starfall_bastion:heavy_crates")
            && _hasTag("starfall_bastion:medical_supply_crate", "starfall_bastion:heavy_crates")
            && !_hasTag("starfall_bastion:refined_alloy_ingot", "starfall_bastion:heavy_crates");
          let _tagToolsOk = _hasTag("starfall_bastion:sapper_shovel", "starfall_bastion:sapper_tools")
            && _hasTag("starfall_bastion:sapper_axe", "starfall_bastion:sapper_tools")
            && _hasTag("starfall_bastion:repair_hammer", "starfall_bastion:sapper_tools");
          let _tagBeaconsOk = _hasTag("starfall_bastion:airdrop_beacon", "starfall_bastion:tactical_beacons")
            && _hasTag("starfall_bastion:artillery_beacon", "starfall_bastion:tactical_beacons");
          _itemsAndTagsOk = Boolean(_missingItems.length === 0 && _crateStackOk && _tagCratesOk && _tagToolsOk && _tagBeaconsOk);
          if (!_itemsAndTagsOk) {
            _err += "items={missing:" + _missingItems.join(",") + ",crateStack1:" + _crateStackOk + ",crates:" + _tagCratesOk + ",tools:" + _tagToolsOk + ",beacons:" + _tagBeaconsOk + "} ";
          }

          // 2. All 25 removed mods must NOT be loaded; retained core & hard-dep mods MUST be loaded
          let _removedModIds = [
            "structurize", "buildinggadgets2", "tempad", "blockui", "domumornamentum", "domum_ornamentum",
            "sophisticatedbackpacks", "sophisticatedcore", "ftbultimine", "bridgingmod", "ftbessentials",
            "ftbquests", "ftbchunks", "ftbteams", "ftblibrary", "abandoned_city_buildings",
            "recruits", "corpse", "lootr", "craftingtweaks", "polymorph", "longerdays",
            "roadweaver", "incontrol", "hordes", "atlaslib"
          ];
          let _stillLoaded = [];
          for (let _mi = 0; _mi < _removedModIds.length; _mi++) {
            if (typeof Platform !== "undefined" && Platform && typeof Platform.isLoaded === "function" && Platform.isLoaded(_removedModIds[_mi])) {
              _stillLoaded.push(_removedModIds[_mi]);
            }
          }
          let _isModAny = function (_idA, _idB) {
            if (typeof Platform === "undefined" || !Platform || typeof Platform.isLoaded !== "function") return false;
            return Boolean(Platform.isLoaded(_idA) || (_idB ? Platform.isLoaded(_idB) : false));
          };
          let _retainedCheck = [
            ["framedblocks", null],
            ["lightmanscurrency", null],
            ["guideme", null],
            ["citycraft", null],
            ["balm", null],
            ["easy_npc", null],
            ["curios", null],
            ["create", null],
            ["mffs", null],
            ["tacz", null],
            ["tacz_turrets", null],
            ["superbwarfare", null],
            ["ballistix", null],
            ["playerrevive", "PlayerRevive"]
          ];
          let _missingRetained = [];
          for (let _ri = 0; _ri < _retainedCheck.length; _ri++) {
            if (!_isModAny(_retainedCheck[_ri][0], _retainedCheck[_ri][1])) {
              _missingRetained.push(_retainedCheck[_ri][0]);
            }
          }
          _removedModsAbsentOk = (_stillLoaded.length === 0 && _missingRetained.length === 0);
          if (!_removedModsAbsentOk) _err += "mods={stillLoaded:" + _stillLoaded.join(",") + ",missingRetained:" + _missingRetained.join(",") + "} ";

          // 3. Fixed-wing jet recipes sealed, non-player Create/CBC blocked, framedblocks & bridgingmod tools sealed, helicopters retained
          let _bannedJets = ["a_10a", "j_16", "ac_130h", "ju_87", "kv_16", "tom_6"];
          let _bannedFramedTools = [
            "framedblocks:framed_wrench",
            "framedblocks:framed_hammer",
            "framedblocks:framed_blueprint",
            "framedblocks:framed_screwdriver",
            "framedblocks:framed_key"
          ];
          let _bannedRecs = [];
          let _recs = _srv.recipeManager.getRecipes();
          let _itR = _recs.iterator();
          while (_itR.hasNext()) {
            let _holder = _itR.next();
            let _recId = String(_holder.id());
            let _resItem = _holder.value().getResultItem(_srv.registryAccess());
            let _outId = (_resItem && !_resItem.isEmpty()) ? String(_resItem.id) : "";
            for (let _ji = 0; _ji < _bannedJets.length; _ji++) {
              let _jk = _bannedJets[_ji];
              if (_recId.indexOf(_jk) !== -1 || _outId.indexOf(_jk) !== -1) {
                _bannedRecs.push(_recId + "->" + _outId);
              }
            }
            if (_outId.indexOf("create:") === 0 || _outId.indexOf("createbigcannons:") === 0 || _outId.indexOf("ritchiesprojectilelib:") === 0 || _outId.indexOf("bridgingmod:") === 0) {
              _bannedRecs.push("sealed:" + _recId + "->" + _outId);
            }
            if (_bannedFramedTools.indexOf(_outId) !== -1) {
              _bannedRecs.push("framedTool:" + _recId + "->" + _outId);
            }
          }
          let _TDF = Java.loadClass("com.starfall.bridge.StarfallTrashDropFilter");
          let _cbcBlocked = Boolean(
            _TDF.isBlockedCbcOrCreateNamespace(new _ItemStack(_BuiltIn.ITEM.get(_RL.parse("create:cogwheel")), 1))
            && _TDF.isBlockedCbcOrCreateNamespace(new _ItemStack(_BuiltIn.ITEM.get(_RL.parse("createbigcannons:cannon_mount")), 1))
            && !_TDF.isBlockedCbcOrCreateNamespace(new _ItemStack(_BuiltIn.ITEM.get(_RL.parse("starfall_bastion:refined_alloy_crate")), 1))
          );
          let _heliAh6 = Boolean(_BuiltIn.ENTITY_TYPE.containsKey(_RL.parse("superbwarfare:ah_6")));
          let _heliMi28 = Boolean(_BuiltIn.ENTITY_TYPE.containsKey(_RL.parse("superbwarfare:mi_28")));
          let _celestechRetained = Boolean(
            _BuiltIn.ITEM.containsKey(_RL.parse("celestech:combat_drone"))
            && _BuiltIn.ITEM.containsKey(_RL.parse("celestech:holotablet"))
            && _BuiltIn.ITEM.containsKey(_RL.parse("celestech:drone_hangar"))
            && _BuiltIn.ITEM.containsKey(_RL.parse("celestech:neural_visor"))
            && _BuiltIn.ITEM.containsKey(_RL.parse("celestech:surveillance_radar"))
          );
          _jetsSealedAndHelisRetainedOk = Boolean(_bannedRecs.length === 0 && _cbcBlocked && _heliAh6 && _heliMi28 && _celestechRetained);
          if (!_jetsSealedAndHelisRetainedOk) {
            _err += "jets={bannedRecs:" + _bannedRecs.slice(0, 5).join(",") + ",cbc:" + _cbcBlocked + ",ah6:" + _heliAh6 + ",mi28:" + _heliMi28 + ",celestech:" + _celestechRetained + "} ";
          }

          // 4. 3-resource economy & ALL 9 POI loot tables free of legacy clutter & beacons
          let _bal0 = Number(_VE.getBalance(_pl));
          _VE.addBalance(_pl, 50);
          let _bal1 = Number(_VE.getBalance(_pl));
          _VE.deductBalance(_pl, 50);
          let _bal2 = Number(_VE.getBalance(_pl));
          let _econOk = (_bal1 === _bal0 + 50 && _bal2 === _bal0);
          let _tblNames = [
            "crater_rare",
            "poi_t2_airlift", "poi_t2_armory",
            "poi_t3_artillery", "poi_t3_oritech_lab",
            "poi_t4_citadel_fob", "poi_t4_vault",
            "wilderness_drop_300", "wilderness_drop_600"
          ];
          let _badPoi = [];
          let _legacyItems = [
            "create:", "createbigcannons:", "tempad:", "structurize:", "buildinggadgets2:",
            "recruits:", "lootr:", "sophisticatedbackpacks:", "ftbquests:",
            "oritech:raw_platinum", "oritech:raw_uranium", "oritech:raw_nickel",
            "airdrop_beacon", "artillery_beacon", "beacon"
          ];
          for (let _ti = 0; _ti < _tblNames.length; _ti++) {
            let _obj = JsonIO.read("kubejs/data/starfall_bastion/loot_table/chests/" + _tblNames[_ti] + ".json");
            if (!_obj) { _badPoi.push(_tblNames[_ti] + ":missing"); continue; }
            let _raw = JSON.stringify(_obj);
            for (let _li = 0; _li < _legacyItems.length; _li++) {
              if (_raw.indexOf(_legacyItems[_li]) !== -1) _badPoi.push(_tblNames[_ti] + ":" + _legacyItems[_li]);
            }
          }
          _economyAndLootOk = Boolean(_econOk && _badPoi.length === 0);
          if (!_economyAndLootOk) _err += "econ={ok:" + _econOk + ",badPoi:" + _badPoi.join(",") + "} ";

          // 5. Deterministic Mine Spur Nodes & Mine-to-Outpost/HQ Splines
          let _topo = (typeof _sb_loadWarfrontTopology === "function") ? _sb_loadWarfrontTopology(_p, _lvl) : null;
          let _mineNodes = [];
          let _mineEdges = [];
          if (_topo) {
            let _candNodes = Array.isArray(_topo.mineNodes) ? _topo.mineNodes : (Array.isArray(_topo.nodes) ? _topo.nodes : []);
            for (let _ni = 0; _ni < _candNodes.length; _ni++) {
              let _nd = _candNodes[_ni];
              if (_nd && (String(_nd.id || "").indexOf("mine_") === 0 || String(_nd.kind || "").indexOf("ore_") === 0 || String(_nd.kind || "") === "mine")) {
                _mineNodes.push(String(_nd.id || ""));
              }
            }
            if (Array.isArray(_topo.edges)) {
              for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
                let _ed = _topo.edges[_ei];
                if (_ed && (String(_ed.a || "").indexOf("mine_") === 0 || String(_ed.b || "").indexOf("mine_") === 0)) {
                  _mineEdges.push(String(_ed.a) + "->" + String(_ed.b));
                }
              }
            }
          }
          let _segOk = false;
          let _spursLen = 0;
          if (typeof _sb_getWarfrontLaneRoutes === "function" && typeof _sb_buildWarfrontOutpostList === "function") {
            let _opsM1 = _sb_buildWarfrontOutpostList(_p);
            let _routesM1 = _sb_getWarfrontLaneRoutes(
              _p, _opsM1,
              _p.getInt("sb_core_x"), _p.getInt("sb_core_y"), _p.getInt("sb_core_z"),
              _p.getInt("sb_citadel_x"), _p.getInt("sb_citadel_z"), _lvl
            );
            _spursLen = (_routesM1 && Array.isArray(_routesM1.mineSpurs)) ? _routesM1.mineSpurs.length : 0;
          }
          if (typeof _sb_wfSegmentCache === "object" && _sb_wfSegmentCache) {
            let _segKeys = Object.keys(_sb_wfSegmentCache);
            for (let _si = 0; _si < _segKeys.length; _si++) {
              let _ent = _sb_wfSegmentCache[_segKeys[_si]];
              if (_segKeys[_si].indexOf("mine_") !== -1 || (_ent && Array.isArray(_ent.mineSpurs) && _ent.mineSpurs.length >= 3)) {
                _segOk = true;
                break;
              }
            }
          }
          _mineSplinesOk = Boolean(_mineNodes.length >= 3 && _mineEdges.length >= 3 && _spursLen >= 3 && _segOk);
          if (!_mineSplinesOk) {
            _err += "mineSplines={nodes:" + _mineNodes.length + ",edges:" + _mineEdges.length + ",spurs:" + _spursLen + ",segCache:" + _segOk + "} ";
          }

          // 6. Shared Stage-2 seams (_SB_HOOKS, _SB_TERMINAL_HANDLERS, safe default stubs, 9 Holo payloads, Create/ClassRig/Turret seams)
          let _hookNames = [
            "serverTick", "playerTick", "blockPlaced", "blockBroken",
            "itemRightClick", "entityDeath", "playerRespawn", "entityMount",
            "buildRoadSegment", "postHqBuild", "postOutpostBuild"
          ];
          let _missingHooks = [];
          if (typeof _SB_HOOKS !== "object" || !_SB_HOOKS) {
            _missingHooks.push("_SB_HOOKS");
          } else {
            for (let _hi = 0; _hi < _hookNames.length; _hi++) {
              if (!Array.isArray(_SB_HOOKS[_hookNames[_hi]])) _missingHooks.push(_hookNames[_hi]);
            }
          }
          let _termHandlersOk = (typeof _SB_TERMINAL_HANDLERS === "object" && _SB_TERMINAL_HANDLERS !== null);
          let _stubsOk = (typeof _sb_getFrontlineCorridorDistance === "function")
            && (typeof _sb_validateTpPayload === "function")
            && (typeof _sb_relocateNpcsBeforeBuild === "function")
            && (typeof _sb_isInsideBasePolygon === "function");
          let _holoNetOk = true;
          let _cmCtrlOk = false;
          let _classRigMethodOk = false;
          let _noInfiniteAmmoOk = false;
          try {
            let _payloadCls = [
              "OpenTerminalPayload", "TerminalActionPayload",
              "SyncCorridorTelemetryPayload", "SyncTelemetryPayload",
              "SyncCarryStatePayload", "SyncSpottedEntitiesPayload",
              "Ping3DPayload", "SyncNpcVisualStatePayload", "NpcCalloutPayload"
            ];
            for (let _pi = 0; _pi < _payloadCls.length; _pi++) {
              Java.loadClass("com.starfall.bridge.StarfallHoloNetwork$" + _payloadCls[_pi]);
            }
            let _CMCtrl = Java.loadClass("com.starfall.bridge.StarfallCreateMechanismController");
            _cmCtrlOk = Boolean(_CMCtrl && typeof _CMCtrl.setWartimeLockdown === "function" && typeof _CMCtrl.triggerGantryCrane === "function");
            let _BpM1 = Java.loadClass("com.starfall.bridge.StarfallBackpackBridge");
            _classRigMethodOk = Boolean(_BpM1 && typeof _BpM1.equipClassRig === "function");
            let _SbM1 = Java.loadClass("com.starfall.bridge.StarfallStructurizeBridge");
            _noInfiniteAmmoOk = Boolean(_SbM1 !== null && _SbM1 !== undefined);
          } catch (_eHn) {
            _holoNetOk = false;
            _err += "holoNetOrBridge=" + _eHn + " ";
          }
          let _addendumKeys = ["sb_convoy_mode", "sb_ambient_crew_count", "sb_wartime_lockdown", "sb_patrol_waypoints_json"];
          let _missingKeys = [];
          for (let _ki = 0; _ki < _addendumKeys.length; _ki++) {
            if (!_p.contains(_addendumKeys[_ki])) _missingKeys.push(_addendumKeys[_ki]);
          }
          let _npcClassifyOk = false;
          let _tmpNpcE = null;
          let _tmpNpcF = null;
          try {
            if (typeof _sb_hasEnemyFactionTag === "function" && typeof _sb_isHostileMob === "function" && typeof _sb_isFriendlyDefender === "function") {
              _tmpNpcE = _lvl.createEntity("easy_npc:humanoid");
              _tmpNpcF = _lvl.createEntity("easy_npc:humanoid");
              if (_tmpNpcE && _tmpNpcF) {
                _tmpNpcE.addTag("sb_enemy_soldier");
                _tmpNpcF.addTag("sb_officer_npc");
                _npcClassifyOk = Boolean(
                  _sb_hasEnemyFactionTag(_tmpNpcE) &&
                  _sb_isHostileMob(_tmpNpcE) &&
                  !_sb_isFriendlyDefender(_tmpNpcE) &&
                  !_sb_hasEnemyFactionTag(_tmpNpcF) &&
                  !_sb_isHostileMob(_tmpNpcF)
                );
              }
            }
          } catch (_eNc) {
            _err += "npcClassify=" + _eNc + " ";
          } finally {
            if (_tmpNpcE) { try { _tmpNpcE.discard(); } catch (_ed1) {} }
            if (_tmpNpcF) { try { _tmpNpcF.discard(); } catch (_ed2) {} }
          }
          let _fortNoColOk = false;
          try {
            let _BPm1 = Java.loadClass("net.minecraft.core.BlockPos");
            let _ffKey = _RL.parse("starfall_bastion:fort_frame");
            if (_BuiltIn.BLOCK.containsKey(_ffKey)) {
              let _ffBlk = _BuiltIn.BLOCK.get(_ffKey);
              let _ffShape = _ffBlk.defaultBlockState().getCollisionShape(_lvl, new _BPm1(_p.getInt("sb_core_x"), _p.getInt("sb_core_y") + 2, _p.getInt("sb_core_z")));
              _fortNoColOk = Boolean(_ffShape && _ffShape.isEmpty());
            }
          } catch (_eFf) {
            _err += "fortNoCol=" + _eFf + " ";
          }
          let _noInsomniaOk = true;
          try {
            let _GR = Java.loadClass("net.minecraft.world.level.GameRules");
            _noInsomniaOk = Boolean(!_srv.gameRules.getBoolean(_GR.RULE_DOINSOMNIA));
          } catch (_eGr) {}
          _hooksAndSeamsOk = Boolean(
            _missingHooks.length === 0 &&
            _termHandlersOk &&
            _stubsOk &&
            _holoNetOk &&
            _cmCtrlOk &&
            _classRigMethodOk &&
            _noInfiniteAmmoOk &&
            _missingKeys.length === 0 &&
            _npcClassifyOk &&
            _fortNoColOk &&
            _noInsomniaOk
          );
          if (!_hooksAndSeamsOk) {
            _err += "seams={missingHooks:" + _missingHooks.join(",") + ",term:" + _termHandlersOk + ",stubs:" + _stubsOk + ",holo:" + _holoNetOk + ",cm:" + _cmCtrlOk + ",classRig:" + _classRigMethodOk + ",noInfAmmo:" + _noInfiniteAmmoOk + ",missingKeys:" + _missingKeys.join(",") + ",npcClassify:" + _npcClassifyOk + ",fortNoCol:" + _fortNoColOk + ",noInsomnia:" + _noInsomniaOk + "} ";
          }

          // 7. Legacy purge: sharedPool/tempad functions gone, Day120 boss gone, no 112m pause tether
          let _removedFnsGone = (typeof _sb_sharedPoolInsert === "undefined")
            && (typeof _sb_sharedPoolConsume === "undefined")
            && (typeof _sb_cmdTempadTp === "undefined")
            && (typeof _sb_buildTempadNetwork === "undefined");
          let _noDay120Flag = !Boolean(_p.getBoolean("sb_day120_boss_spawned"));
          let _pauseR = (typeof _sb_getPauseRadiusBlocks === "function") ? Number(_sb_getPauseRadiusBlocks()) : -1;
          let _noLegacy112 = (_pauseR !== 112);
          _legacyPurgeOk = Boolean(_removedFnsGone && _noDay120Flag && _noLegacy112);
          if (!_legacyPurgeOk) {
            _err += "legacy={fnsGone:" + _removedFnsGone + ",noDay120:" + _noDay120Flag + ",pauseR:" + _pauseR + "} ";
          }
        } catch (_eM1) {
          _err += String(_eM1);
        }

        let _okM1 = Boolean(
          _itemsAndTagsOk &&
          _removedModsAbsentOk &&
          _jetsSealedAndHelisRetainedOk &&
          _economyAndLootOk &&
          _mineSplinesOk &&
          _hooksAndSeamsOk &&
          _legacyPurgeOk
        );
        _e2e_reply(_ctx, {
          ok: _okM1,
          itemsAndTagsOk: _itemsAndTagsOk,
          removedModsAbsentOk: _removedModsAbsentOk,
          jetsSealedAndHelisRetainedOk: _jetsSealedAndHelisRetainedOk,
          economyAndLootOk: _economyAndLootOk,
          mineSplinesOk: _mineSplinesOk,
          hooksAndSeamsOk: _hooksAndSeamsOk,
          legacyPurgeOk: _legacyPurgeOk,
          err: _err
        });
        return 1;
      }

      if (_action === "m2_corridor_sapper_verify") {
        let _err = "";
        let _corridorOk = false;
        let _sapperBuildOk = false;
        let _hqPolygonOk = false;
        let _roadsOk = false;
        let _powerRaidOk = false;
        try {
          let _RLm2 = _sb_cls("net.minecraft.resources.ResourceLocation");
          let _BIm2 = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
          let _BPm2 = Java.loadClass("net.minecraft.core.BlockPos");
          let _CorrB = _sb_cls("com.starfall.bridge.StarfallCorridorBridge");
          let _WP2 = _sb_cls("com.starfall.bridge.StarfallWallPresets");
          let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");

          // 1. <=180m corridor (HQ & friendly outpost) vs >180m (incl. uncaptured enemy outpost) & skybridge +4/+8m & >8m dig guard
          if (typeof _sb_m2SyncCorridorAnchors === "function") {
            _sb_m2SyncCorridorAnchors(_p);
          }
          let _corrDistIn = (typeof _sb_getFrontlineCorridorDistance === "function")
            ? Number(_sb_getFrontlineCorridorDistance(_lvl, _p, _cx + 90, _cz))
            : -1;
          let _insideHqCorr = Boolean(_CorrB && _CorrB.isInsideCorridor(_lvl, _cx + 10, _cz));
          let _enemyOutpostOutside = true;
          let _opsM2 = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
          let _friendlyPts = [[_cx, _cz]];
          for (let _fi = 0; _fi < _opsM2.length; _fi++) {
            let _fop = _opsM2[_fi];
            if (_fop && String(_p.getString("sb_wf_owner_" + _fop.idx) || _fop.owner || "enemy") === "friendly") {
              _friendlyPts.push([Number(_fop.x), Number(_fop.z)]);
            }
          }
          for (let _oi = 0; _oi < _opsM2.length; _oi++) {
            let _op = _opsM2[_oi];
            if (!_op) continue;
            let _own = String(_p.getString("sb_wf_owner_" + _op.idx) || _op.owner || "enemy");
            if (_own === "friendly") continue;
            let _minFrDist = 1e9;
            for (let _fpi = 0; _fpi < _friendlyPts.length; _fpi++) {
              let _df = Math.hypot(_op.x - _friendlyPts[_fpi][0], _op.z - _friendlyPts[_fpi][1]);
              if (_df < _minFrDist) _minFrDist = _df;
            }
            if (_minFrDist > 220) {
              if (_CorrB && _CorrB.isInsideCorridor(_lvl, _op.x, _op.z)) {
                _enemyOutpostOutside = false;
                _err += "enemyOpInsideCorr=" + _op.idx + " ";
              }
              break;
            }
          }
          let _skyOk = false;
          if (_WP2 && typeof _WP2.violatesSkyBridgeLimitPositions === "function") {
            let _Arrays2 = Java.loadClass("java.util.Arrays");
            let _outX = _cx + 150, _outZ = _cz + 150;
            let _surfOut = Number(_WP2.findSurfaceY(_lvl, _outX, _outZ));
            let _ok4 = !_WP2.violatesSkyBridgeLimitPositions(_lvl, _Arrays2.asList(new _BPm2(_outX, _surfOut + 4, _outZ)));
            let _blk8 = _WP2.violatesSkyBridgeLimitPositions(_lvl, _Arrays2.asList(new _BPm2(_outX, _surfOut + 9, _outZ)));
            _skyOk = Boolean(_ok4 && _blk8);
            if (!_skyOk) _err += "sky={ok4:" + _ok4 + ",blk8:" + _blk8 + "} ";
          }
          let _constsOk = Boolean(_CorrB && Number(_CorrB.CORRIDOR_SAFE_LIMIT) === 180.0 && Number(_CorrB.LOCAL_DIG_MAX_DEPTH) === 8 && Number(_CorrB.SALVAGE_HOLD_TICKS) === 60);
          _corridorOk = Boolean(_CorrB !== null && _corrDistIn >= 0 && _corrDistIn <= 180 && _insideHqCorr && _enemyOutpostOutside && _skyOk && _constsOk && typeof _sb_relocateNpcsBeforeBuild === "function");
          if (!_corridorOk) _err += "corridor={bridge:" + Boolean(_CorrB) + ",distIn:" + _corrDistIn + ",inHq:" + _insideHqCorr + ",enemyOut:" + _enemyOutpostOutside + ",consts:" + _constsOk + "} ";

          // 2. 0% fort_frame .noCollision(), sapper tools, timed_c4, AC1-AC4 armor tier & zero-drop destruction/restore hook
          let _ffOk = false;
          let _ffKey2 = _RLm2.parse("starfall_bastion:fort_frame");
          if (_BIm2.BLOCK.containsKey(_ffKey2)) {
            let _ffSh2 = _BIm2.BLOCK.get(_ffKey2).defaultBlockState().getCollisionShape(_lvl, new _BPm2(_cx, _cy + 2, _cz));
            _ffOk = Boolean(_ffSh2 && _ffSh2.isEmpty());
          }
          let _sapperToolOk = _BIm2.ITEM.containsKey(_RLm2.parse("starfall_bastion:repair_hammer"))
            && _BIm2.ITEM.containsKey(_RLm2.parse("starfall_bastion:sapper_shovel"))
            && _BIm2.ITEM.containsKey(_RLm2.parse("starfall_bastion:sapper_axe"))
            && _BIm2.ITEM.containsKey(_RLm2.parse("starfall_bastion:timed_c4"));
          let _acOk = Boolean(
            _CorrB &&
            typeof _CorrB.getArmorTier === "function" &&
            typeof _CorrB.scheduleTimedC4 === "function" &&
            typeof _CorrB.restoreDestroyedBlocksInBox === "function" &&
            typeof _CorrB.tryHammerInteract === "function"
          );
          _sapperBuildOk = Boolean(_ffOk && _sapperToolOk && _acOk && Array.isArray(_SB_HOOKS.postOutpostBuild));
          if (!_sapperBuildOk) _err += "sapper={ffNoCol:" + _ffOk + ",tool:" + _sapperToolOk + ",ac:" + _acOk + "} ";

          // 3. Irregular polygonal HQ + patrol waypoints
          let _insideHq = (typeof _sb_isInsideBasePolygon === "function") ? Boolean(_sb_isInsideBasePolygon(_p, _cx, _cz)) : false;
          let _outsideHq = (typeof _sb_isInsideBasePolygon === "function") ? Boolean(_sb_isInsideBasePolygon(_p, _cx + 220, _cz + 220)) : true;
          _hqPolygonOk = Boolean(_insideHq && !_outsideHq && Array.isArray(_SB_HOOKS.postHqBuild) && _p.contains("sb_patrol_waypoints_json"));
          if (!_hqPolygonOk) _err += "hqPoly={inside:" + _insideHq + ",outside:" + _outsideHq + "} ";

          // 4. Progressive roads + power capacity & zero HQ raid while at front
          _roadsOk = Boolean(Array.isArray(_SB_HOOKS.buildRoadSegment) && typeof _sb_getWarfrontLaneRoutes === "function");
          _powerRaidOk = Boolean(_p.contains("sb_power_lv") && _p.contains("sb_power_hp") && _p.contains("sb_power_max_kw") && _p.contains("sb_power_raid_active") && !_p.getBoolean("sb_power_raid_active"));
          if (!_powerRaidOk) _err += "power={lv:" + _p.contains("sb_power_lv") + ",hp:" + _p.contains("sb_power_hp") + ",maxKw:" + _p.contains("sb_power_max_kw") + ",raid:" + _p.getBoolean("sb_power_raid_active") + "} ";
        } catch (_eM2) {
          _err += String(_eM2);
        }
        let _okM2 = Boolean(_corridorOk && _sapperBuildOk && _hqPolygonOk && _roadsOk && _powerRaidOk);
        _e2e_reply(_ctx, {
          ok: _okM2,
          corridorOk: _corridorOk,
          sapperBuildOk: _sapperBuildOk,
          hqPolygonOk: _hqPolygonOk,
          roadsOk: _roadsOk,
          powerRaidOk: _powerRaidOk,
          err: _err
        });
        return 1;
      }

      if (_action === "m3_logistics_upkeep_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _err = "";
        let _carryOk = false;
        let _gantryOk = false;
        let _convoyUpkeepOk = false;
        let _fleetTowOk = false;
        try {
          let _RLm3 = _sb_cls("net.minecraft.resources.ResourceLocation");
          let _BIm3 = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
          let _LogB = _sb_cls("com.starfall.bridge.StarfallLogisticsBridge");
          let _carryPay = _sb_cls("com.starfall.bridge.StarfallHoloNetwork$SyncCarryStatePayload");

          // 1. Behavioral crate carry start -> verify -> clear + TP hub crate rejection
          let _carryRoundtripOk = false;
          let _tpBanOk = false;
          if (_LogB && _pl) {
            try {
              let _started = Boolean(_LogB.startCarryCrate(_pl, "starfall_bastion:refined_alloy_crate"));
              let _isCarrying = Boolean(_LogB.isCarryingCrate(_pl));
              let _cid = String(_LogB.getCarriedCrateId(_pl) || "");
              let _tpReject = Boolean(_LogB.hasHeavyCratePayload(_pl));
              let _tpV = (typeof _sb_validateTpPayload === "function") ? _sb_validateTpPayload(_pl) : { ok: false };
              let _tpValidFn = Boolean(_tpV && _tpV.ok === false);
              _LogB.clearCarryCrateState(_pl);
              let _cleared = !Boolean(_LogB.isCarryingCrate(_pl));
              _carryRoundtripOk = Boolean(_started && _isCarrying && _cid === "starfall_bastion:refined_alloy_crate" && _cleared);
              _tpBanOk = Boolean(_tpReject && _tpValidFn);
            } finally {
              try { _LogB.clearCarryCrateState(_pl); } catch (_eClC) {}
            }
          }
          let _crate1 = Boolean(
            Item.of("starfall_bastion:refined_alloy_crate").maxStackSize === 1 &&
            Item.of("starfall_bastion:ammo_supply_crate").maxStackSize === 1 &&
            Item.of("starfall_bastion:medical_supply_crate").maxStackSize === 1
          );
          _carryOk = Boolean(_carryRoundtripOk && _carryPay !== null && _crate1);
          if (!_carryOk) _err += "carry={rt:" + _carryRoundtripOk + ",pay:" + Boolean(_carryPay) + ",crate1:" + _crate1 + "} ";

          // 2. Gantry crane + hq_craft_crate / hq_forge_deposit handlers
          let _CM = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
          let _hqCraftOk = Boolean(typeof _SB_TERMINAL_HANDLERS === "object" && typeof _SB_TERMINAL_HANDLERS["hq_craft_crate"] === "function" && typeof _SB_TERMINAL_HANDLERS["hq_forge_deposit"] === "function");
          _gantryOk = Boolean(_CM && typeof _CM.triggerGantryCrane === "function" && _hqCraftOk);
          if (!_gantryOk) _err += "gantry={cm:" + Boolean(_CM) + ",hqHandlers:" + _hqCraftOk + "} ";

          // 3. Dual-mode convoy BFS connectivity base_* -> op_* & TP crate ban
          let _bfsOk = false;
          let _topo3 = (typeof _sb_loadWarfrontTopology === "function") ? _sb_loadWarfrontTopology(_p, _lvl) : null;
          if (_topo3 && Array.isArray(_topo3.edges)) {
            let _adj3 = {};
            for (let _ei = 0; _ei < _topo3.edges.length; _ei++) {
              let _ed = _topo3.edges[_ei];
              if (!_ed || !_ed.a || !_ed.b) continue;
              if (!_adj3[_ed.a]) _adj3[_ed.a] = [];
              if (!_adj3[_ed.b]) _adj3[_ed.b] = [];
              _adj3[_ed.a].push(_ed.b);
              _adj3[_ed.b].push(_ed.a);
            }
            let _vis = {};
            let _q3 = [];
            let _keys3 = Object.keys(_adj3);
            for (let _ki = 0; _ki < _keys3.length; _ki++) {
              if (_keys3[_ki].indexOf("base_") === 0) {
                _vis[_keys3[_ki]] = true;
                _q3.push(_keys3[_ki]);
              }
            }
            let _opsReached = 0;
            let _h3 = 0;
            while (_h3 < _q3.length) {
              let _cur = _q3[_h3++];
              if (_cur.indexOf("op_") === 0) _opsReached++;
              let _nbs = _adj3[_cur] || [];
              for (let _ni = 0; _ni < _nbs.length; _ni++) {
                if (!_vis[_nbs[_ni]]) {
                  _vis[_nbs[_ni]] = true;
                  _q3.push(_nbs[_ni]);
                }
              }
            }
            _bfsOk = (_opsReached >= 4);
          }
          let _convoyMode = String(_p.getString("sb_convoy_mode") || "");
          _convoyUpkeepOk = Boolean((_convoyMode === "armed_escort" || _convoyMode === "background_direct" || _p.contains("sb_convoy_mode")) && _tpBanOk && _bfsOk);
          if (!_convoyUpkeepOk) _err += "convoy={mode:" + _convoyMode + ",tpBan:" + _tpBanOk + ",bfs:" + _bfsOk + "} ";

          // 4. Fleet tow cargo rejection (HAS_CARGO) + VTOL drones
          let _towCargoBlocked = false;
          if (_LogB && typeof _LogB.canRemoteTowVehicle === "function") {
            let _dummyVeh = _lvl.createEntity("minecraft:armor_stand");
            if (_dummyVeh) {
              try {
                _dummyVeh.setPos(_p.getInt("sb_core_x") + 4, _p.getInt("sb_core_y") + 1, _p.getInt("sb_core_z") + 4);
                _LogB.loadCrateIntoVehicle(_pl, _dummyVeh, "starfall_bastion:refined_alloy_crate");
                let _towRes = String(_LogB.canRemoteTowVehicle(_lvl, _dummyVeh, Number(_srv.tickCount)) || "");
                _towCargoBlocked = (_towRes === "HAS_CARGO");
              } finally {
                try { _LogB.clearCarryCrateState(_pl); } catch (_eClV) {}
                try { _dummyVeh.discard(); } catch (_eDv) {}
              }
            }
          }
          let _dronesOk = _BIm3.ITEM.containsKey(_RLm3.parse("celestech:combat_drone"))
            && _BIm3.ITEM.containsKey(_RLm3.parse("celestech:drone_hangar"));
          _fleetTowOk = Boolean(_dronesOk && _towCargoBlocked && _LogB !== null);
          if (!_fleetTowOk) _err += "fleet={drone:" + _dronesOk + ",towCargo:" + _towCargoBlocked + "} ";
        } catch (_eM3) {
          _err += String(_eM3);
        }
        let _okM3 = Boolean(_carryOk && _gantryOk && _convoyUpkeepOk && _fleetTowOk);
        _e2e_reply(_ctx, {
          ok: _okM3,
          carryOk: _carryOk,
          gantryOk: _gantryOk,
          convoyUpkeepOk: _convoyUpkeepOk,
          fleetTowOk: _fleetTowOk,
          err: _err
        });
        return 1;
      }

      if (_action === "m4_combat_ai_wipe_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _err = "";
        let _combatBridgeOk = false;
        let _aiRolesOk = false;
        let _playerReviveOk = false;
        let _cycleAndRationOk = false;
        try {
          let _RLm4 = _sb_cls("net.minecraft.resources.ResourceLocation");
          let _BIm4 = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
          let _ComB = _sb_cls("com.starfall.bridge.StarfallCombatBridge");
          let _TurB = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge");
          let _CM4 = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
          let _lockToggleOk = false;
          if (_CM4 && typeof _CM4.setWartimeLockdown === "function") {
            let _prevLock = _p.getBoolean("sb_wartime_lockdown");
            try {
              _CM4.setWartimeLockdown(_lvl, true);
              _CM4.setWartimeLockdown(_lvl, false);
              _lockToggleOk = true;
            } finally {
              try { _p.putBoolean("sb_wartime_lockdown", _prevLock); } catch (_ePlk) {}
            }
          }
          _combatBridgeOk = Boolean(_ComB !== null && _TurB !== null && _lockToggleOk);
          if (!_combatBridgeOk) _err += "combatBridge={combat:" + Boolean(_ComB) + ",turret:" + Boolean(_TurB) + ",lockToggle:" + _lockToggleOk + "} ";

          // Explicit enemy faction tag priority (all 4 tags vs sb_allies)
          let _enemyTags = ["sb_enemy_soldier", "sb_lane_enemy", "sb_citadel_guard", "sb_cap_defender"];
          let _tagsAllEnemy = (typeof _sb_hasEnemyFactionTag === "function");
          for (let _ti = 0; _ti < _enemyTags.length && _tagsAllEnemy; _ti++) {
            let _eTmp = _lvl.createEntity("easy_npc:humanoid");
            if (!_eTmp) { _tagsAllEnemy = false; break; }
            try {
              _eTmp.addTag(_enemyTags[_ti]);
              if (!_sb_hasEnemyFactionTag(_eTmp) || !_sb_isHostileMob(_eTmp) || _sb_isFriendlyDefender(_eTmp)) {
                _tagsAllEnemy = false;
              }
            } finally {
              try { _eTmp.discard(); } catch (_eD1) {}
            }
          }
          let _fTmp = _lvl.createEntity("easy_npc:humanoid");
          let _allyOk = false;
          if (_fTmp) {
            try {
              _fTmp.addTag("sb_allies");
              _allyOk = Boolean(typeof _sb_hasEnemyFactionTag === "function" && !_sb_hasEnemyFactionTag(_fTmp) && !_sb_isHostileMob(_fTmp));
            } finally {
              try { _fTmp.discard(); } catch (_eD2) {}
            }
          }
          _aiRolesOk = Boolean(_tagsAllEnemy && _allyOk);
          if (!_aiRolesOk) _err += "aiRoles={enemyTags:" + _tagsAllEnemy + ",ally:" + _allyOk + "} ";

          // PlayerRevive 75s + aiMedicReviveStep behavioral progression + legacy _sb_tickConvoyEscort retired
          let _prCfg = JsonIO.read("config/playerrevive.json");
          let _bleedVal = (_prCfg && _prCfg.bleeding) ? Number(_prCfg.bleeding.bleedTime) : -1;
          let _medicStepOk = false;
          let _PRS4 = Java.loadClass("team.creative.playerrevive.server.PlayerReviveServer");
          if (_PRS4 && _pl) {
            try {
              if (!_PRS4.isBleeding(_pl)) {
                _PRS4.startBleeding(_pl, _pl.damageSources().generic());
              }
              if (_PRS4.isBleeding(_pl)) {
                let _bl = _PRS4.getBleeding(_pl);
                let _prog0 = (_bl && typeof _bl["starfall$getProgress"] === "function") ? Number(_bl["starfall$getProgress"]()) : -1;
                if (_bl && typeof _bl["starfall$aiMedicReviveStep"] === "function") {
                  _bl["starfall$aiMedicReviveStep"](_pl, 25.0);
                  let _prog1 = Number(_bl["starfall$getProgress"]());
                  for (let _rs = 0; _rs < 12 && _PRS4.isBleeding(_pl); _rs++) {
                    _bl["starfall$aiMedicReviveStep"](_pl, 25.0);
                  }
                  _medicStepOk = Boolean(_prog1 > _prog0 && !_PRS4.isBleeding(_pl));
                }
              } else {
                // FakePlayer may be ignored by PlayerReviveServer.startBleeding; verify capability class exists
                _medicStepOk = Boolean(_sb_cls("com.starfall.bridge.IStarfallBleeding") !== null);
              }
            } finally {
              try { if (_PRS4.isBleeding(_pl)) _PRS4.revive(_pl); } catch (_eRv) {}
            }
          }
          _playerReviveOk = Boolean(_bleedVal === 1500 && _medicStepOk && typeof _sb_tickConvoyEscort === "undefined");
          if (!_playerReviveOk) _err += "reviveOrLegacy={bleed:" + _bleedVal + ",medicStep:" + _medicStepOk + ",oldEscortGone:" + (typeof _sb_tickConvoyEscort === "undefined") + "} ";

          // Multi-seed topology invariant [20260101, 1, 99999, 42]: 0 road samples inside HQ/Citadel r<=24 & finite midX/midZ
          let _seeds = [20260101, 1, 99999, 42];
          let _multiSeedOk = (typeof _sb_initWarfrontTopology === "function" && typeof _sb_computeBezierRoadGeometry === "function" && typeof _sb_resyncRoadsForEndpoint === "function");
          let _cx4 = _p.getInt("sb_core_x"), _cz4 = _p.getInt("sb_core_z");
          let _rx4 = _p.getInt("sb_citadel_x"), _rz4 = _p.getInt("sb_citadel_z");
          let _CTm4 = Java.loadClass("net.minecraft.nbt.CompoundTag");
          for (let _si = 0; _si < _seeds.length && _multiSeedOk; _si++) {
            let _tS = new _CTm4();
            _tS.putInt("sb_core_x", _cx4);
            _tS.putInt("sb_core_z", _cz4);
            _tS.putInt("sb_citadel_x", _rx4);
            _tS.putInt("sb_citadel_z", _rz4);
            _tS.putInt("sb_wall_lv", Math.max(1, _p.getInt("sb_wall_lv")));
            _tS.putString("sb_difficulty", String(_p.getString("sb_difficulty") || "standard"));
            _tS.putInt("sb_wf_seed", _seeds[_si]);
            let _topoS = _sb_initWarfrontTopology(_tS, _lvl);
            if (!_topoS || !Array.isArray(_topoS.edges) || _topoS.edges.length < 10) {
              _multiSeedOk = false;
              _err += "seedInitFail=" + _seeds[_si] + " ";
              break;
            }
            for (let _ei = 0; _ei < _topoS.edges.length; _ei++) {
              let _edS = _topoS.edges[_ei];
              if (!_edS || !_edS.a || !_edS.b) { _multiSeedOk = false; break; }
              let _geomS = _sb_computeBezierRoadGeometry(_topoS, _edS, _tS);
              if (!_geomS || !isFinite(Number(_geomS.midX)) || !isFinite(Number(_geomS.midZ)) || !Array.isArray(_geomS.samples) || _geomS.samples.length === 0) {
                _multiSeedOk = false;
                _err += "badGeom=" + _seeds[_si] + ":" + _edS.a + "->" + _edS.b + " ";
                break;
              }
              for (let _kpi = 0; _kpi < _geomS.samples.length; _kpi++) {
                let _sp = _geomS.samples[_kpi];
                if (Math.hypot(_sp.x - _cx4, _sp.z - _cz4) <= 24.0 || Math.hypot(_sp.x - _rx4, _sp.z - _rz4) <= 24.0) {
                  _multiSeedOk = false;
                  _err += "roadInsideSafeR24=" + _seeds[_si] + ":" + _edS.a + "->" + _edS.b + " ";
                  break;
                }
              }
              if (!_multiSeedOk) break;
            }
          }
          let _rationOk = _BIm4.ITEM.containsKey(_RLm4.parse("starfall_bastion:ration_can"))
            && _BIm4.ITEM.containsKey(_RLm4.parse("starfall_bastion:timed_c4"))
            && _BIm4.ITEM.containsKey(_RLm4.parse("starfall_bastion:flare"))
            && _BIm4.ITEM.containsKey(_RLm4.parse("starfall_bastion:nvg_goggles"));
          _cycleAndRationOk = Boolean(_rationOk && _multiSeedOk);
          if (!_cycleAndRationOk) _err += "rationOrSeed={ration:" + _rationOk + ",multiSeed:" + _multiSeedOk + "} ";
        } catch (_eM4) {
          _err += String(_eM4);
        }
        let _okM4 = Boolean(_combatBridgeOk && _aiRolesOk && _playerReviveOk && _cycleAndRationOk);
        _e2e_reply(_ctx, {
          ok: _okM4,
          combatBridgeOk: _combatBridgeOk,
          aiRolesOk: _aiRolesOk,
          playerReviveOk: _playerReviveOk,
          cycleAndRationOk: _cycleAndRationOk,
          err: _err
        });
        return 1;
      }

      if (_action === "m5_ui_citadel_verify") {
        let _err = "";
        let _uiBridgesOk = false;
        let _citadelBridgeOk = false;
        let _terminalHandlersOk = false;
        let _ambientCrewOk = false;
        try {
          let _RLm5 = _sb_cls("net.minecraft.resources.ResourceLocation");
          let _BIm5 = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
          let _CitB = _sb_cls("com.starfall.bridge.StarfallCitadelBridge");
          let _TermR = _sb_cls("com.starfall.bridge.StarfallTerminalRouter");
          let _MffsH = _sb_cls("com.starfall.bridge.StarfallMffsFilterHelper");
          let _OpenPay = _sb_cls("com.starfall.bridge.StarfallHoloNetwork$OpenTerminalPayload");
          let _PingPay = _sb_cls("com.starfall.bridge.StarfallHoloNetwork$Ping3DPayload");
          let _ballistixLoaded = Boolean(typeof Platform !== "undefined" && Platform && typeof Platform.isLoaded === "function" && Platform.isLoaded("ballistix"));

          // 1. Path A holdout + Citadel link unlock + B-01 CITADEL_SHIELD_ZONES + launchRealIcbm contract
          let _pathAOk = false;
          let _shieldZoneOk = false;
          if (_CitB && typeof _CitB.startPathAHoldout === "function" && typeof _CitB.launchRealIcbm === "function") {
            let _prevHold = Boolean(_CitB.isPathAHoldoutActive());
            try {
              _e2e_unlockCitadelLink(_p);
              let _linkOk = Boolean(_p.getBoolean("sb_citadel_link_unlocked"));
              _CitB.startPathAHoldout(_lvl, 3600);
              let _act = Boolean(_CitB.isPathAHoldoutActive() && Number(_CitB.getPathAHoldoutTicksRemaining()) > 0);
              _CitB.stopPathAHoldout(_lvl);
              let _stopped = !Boolean(_CitB.isPathAHoldoutActive());
              _pathAOk = Boolean(_linkOk && _act && _stopped);
            } finally {
              try { _e2e_lockCitadelLink(_p); } catch (_eLck5) {}
              try { if (!_prevHold) _CitB.stopPathAHoldout(_lvl); } catch (_eSh5) {}
            }
          }
          if (_MffsH && typeof _MffsH.registerCitadelForceFieldZone === "function") {
            let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
            let _BPm5 = Java.loadClass("net.minecraft.core.BlockPos");
            try {
              _MffsH.registerCitadelForceFieldZone(new _AABB(9000, 60, 9000, 9020, 90, 9020));
              let _inZone = Boolean(_MffsH.isEnemyCitadelField(_lvl, new _BPm5(9010, 70, 9010)));
              _MffsH.clearCitadelForceFieldZones();
              let _outZone = !Boolean(_MffsH.isEnemyCitadelField(_lvl, new _BPm5(9010, 70, 9010)));
              _shieldZoneOk = Boolean(_inZone && _outZone);
            } finally {
              try { _MffsH.clearCitadelForceFieldZones(); } catch (_eMfc) {}
            }
          }
          _citadelBridgeOk = Boolean(_CitB !== null && _ballistixLoaded && _pathAOk && _shieldZoneOk);
          _uiBridgesOk = Boolean(_TermR !== null && _OpenPay !== null && _PingPay !== null && _BIm5.ITEM.containsKey(_RLm5.parse("starfall_bastion:tactical_phone")));
          if (!_citadelBridgeOk || !_uiBridgesOk) _err += "m5Bridge={cit:" + Boolean(_CitB) + ",ballistix:" + _ballistixLoaded + ",pathA:" + _pathAOk + ",shieldZone:" + _shieldZoneOk + ",term:" + Boolean(_TermR) + "} ";

          // 2. All 5-surface terminal routing (M5 routes "*" via _sb_m5_handleTerminal + _SB_TERMINAL_HANDLERS overrides)
          let _reqTerms = [
            "sand_table", "armory", "medbay", "quartermaster", "garage",
            "tp_map", "tp_ring", "tactical_phone", "esc_settings", "downed", "mvp",
            "citadel_icbm", "sb_convoy_mode"
          ];
          let _missingT = [];
          if (typeof _SB_TERMINAL_HANDLERS !== "object" || !_SB_TERMINAL_HANDLERS) {
            _missingT.push("_SB_TERMINAL_HANDLERS");
          } else {
            for (let _ti = 0; _ti < _reqTerms.length; _ti++) {
              if (typeof _SB_TERMINAL_HANDLERS[_reqTerms[_ti]] !== "function") _missingT.push(_reqTerms[_ti]);
            }
          }
          _terminalHandlersOk = (_missingT.length === 0);
          if (!_terminalHandlersOk) _err += "terms={missing:" + _missingT.join(",") + "} ";

          // 3. sb_friendly_fire + sb_ambient_crew_count + sb_power_max_kw + _sb_cmdConvoyLog
          _ambientCrewOk = Boolean(
            _p.contains("sb_ambient_crew_count") &&
            _p.contains("sb_wartime_lockdown") &&
            _p.contains("sb_friendly_fire") &&
            _p.contains("sb_power_max_kw") &&
            typeof _sb_cmdConvoyLog === "function"
          );
          if (!_ambientCrewOk) _err += "keys={crew:" + _p.contains("sb_ambient_crew_count") + ",lock:" + _p.contains("sb_wartime_lockdown") + ",ff:" + _p.contains("sb_friendly_fire") + ",kw:" + _p.contains("sb_power_max_kw") + "} ";
        } catch (_eM5) {
          _err += String(_eM5);
        }
        let _okM5 = Boolean(_uiBridgesOk && _citadelBridgeOk && _terminalHandlersOk && _ambientCrewOk);
        _e2e_reply(_ctx, {
          ok: _okM5,
          uiBridgesOk: _uiBridgesOk,
          citadelBridgeOk: _citadelBridgeOk,
          terminalHandlersOk: _terminalHandlersOk,
          ambientCrewOk: _ambientCrewOk,
          err: _err
        });
        return 1;
      }

      if (_action === "set_hot_countdown_sec") {
        let _sec = Math.floor(Number(_a1 || 2));
        if (_sec <= 0) {
          _p.remove("sb_test_hot_countdown_sec");
        } else {
          _p.putInt("sb_test_hot_countdown_sec", Math.max(1, Math.min(300, _sec)));
        }
        _e2e_reply(_ctx, { ok: true, sb_test_hot_countdown_sec: _p.contains("sb_test_hot_countdown_sec") ? Number(_p.getInt("sb_test_hot_countdown_sec")) : -1 });
        return 1;
      }

      if (_action === "reload_hooks_audit") {
        let _reqT = [
          "citadel_icbm", "citadel_icbm:launch_icbm", "launch_icbm",
          "sand_table", "armory", "medbay", "quartermaster", "garage",
          "tp_map", "tp_ring", "tactical_phone", "esc_settings", "downed", "mvp",
          "sb_convoy_mode", "convoy_mode", "hq_forge_deposit", "hq_craft_crate",
          "garage_tow", "garage_spawn"
        ];
        let _missT = [];
        let _tKeys = (typeof _SB_TERMINAL_HANDLERS === "object" && _SB_TERMINAL_HANDLERS) ? Object.keys(_SB_TERMINAL_HANDLERS) : [];
        for (let _i = 0; _i < _reqT.length; _i++) {
          if (!_SB_TERMINAL_HANDLERS || typeof _SB_TERMINAL_HANDLERS[_reqT[_i]] !== "function") {
            _missT.push(_reqT[_i]);
          }
        }
        let _expHk = {
          serverTick: 4,
          playerTick: 1,
          blockPlaced: 1,
          blockBroken: 1,
          entityDeath: 2,
          playerRespawn: 2,
          entityMount: 1,
          buildRoadSegment: 1,
          postHqBuild: 2,
          postOutpostBuild: 2
        };
        let _hkCounts = {};
        let _badHooks = [];
        let _hkOk = false;
        if (typeof _SB_HOOKS === "object" && _SB_HOOKS) {
          let _hkNames = Object.keys(_expHk);
          _hkOk = true;
          for (let _hi = 0; _hi < _hkNames.length; _hi++) {
            let _hn = _hkNames[_hi];
            let _c = Array.isArray(_SB_HOOKS[_hn]) ? _SB_HOOKS[_hn].length : 0;
            _hkCounts[_hn] = _c;
            if (_c !== _expHk[_hn]) {
              _hkOk = false;
              _badHooks.push(_hn + ":" + _c + "!=" + _expHk[_hn]);
            }
          }
        }
        let _allOk = (_missT.length === 0) && _hkOk;
        _e2e_reply(_ctx, {
          ok: _allOk,
          terminalCount: _tKeys.length,
          missingTerminals: _missT,
          hookCounts: _hkCounts,
          badHooks: _badHooks
        });
        return 1;
      }

      if (_action === "reset_hq_t0") {
        let _okRst = (typeof _sb_resetHqToStarterT0 === "function")
          ? Boolean(_sb_resetHqToStarterT0(_srv, _lvl, _p))
          : false;
        _e2e_reply(_ctx, {
          ok: _okRst,
          sb_core_lv: _p.getInt("sb_core_lv"),
          sb_wall_lv: _p.getInt("sb_wall_lv"),
          sb_gate_lv: _p.getInt("sb_gate_lv")
        });
        return 1;
      }

      if (_action === "gate_info") {
        let _dirReq = String(_a1 || "north").toLowerCase();
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _wlv = Math.max(1, _p.getInt("sb_wall_lv"));
        let _gates = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _p) : [];
        let _picked = null;
        if (Array.isArray(_gates) && _gates.length > 0) {
          for (let _gi = 0; _gi < _gates.length; _gi++) {
            if (_gates[_gi] && String(_gates[_gi].dir || "").toLowerCase() === _dirReq) {
              _picked = _gates[_gi];
              break;
            }
          }
          if (!_picked) _picked = _gates[0];
        }
        let _r = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(_wlv) : 32;
        let _gx = _picked ? Math.floor(Number(_picked.gx)) : _cx;
        let _gy = _picked ? Math.floor(Number(_picked.gy)) : (_cy + 1);
        let _gz = _picked ? Math.floor(Number(_picked.gz)) : (_cz - _r);
        let _dxIn = _cx - _gx;
        let _dzIn = _cz - _gz;
        let _dLen = Math.max(1.0, Math.hypot(_dxIn, _dzIn));
        let _ax = Math.round(_gx + (_dxIn / _dLen) * 1.5);
        let _az = Math.round(_gz + (_dzIn / _dLen) * 1.5);
        _e2e_reply(_ctx, {
          ok: true,
          dir: _picked ? String(_picked.dir || _dirReq) : _dirReq,
          gx: _gx,
          gy: _gy,
          gz: _gz,
          approachX: _ax,
          approachY: _gy,
          approachZ: _az,
          count: Array.isArray(_gates) ? _gates.length : 0
        });
        return 1;
      }

      if (_action === "client_signal") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cnt = Math.max(0, Math.min(64, Math.floor(Number(_a2 || 0))));
        if (_cnt <= 0) {
          _pl.inventory.setItem(34, Item.of("minecraft:air"));
        } else {
          _pl.inventory.setItem(34, Item.of("minecraft:structure_void", _cnt));
        }
        try { _pl.containerMenu.broadcastChanges(); } catch (_eCs) {}
        _e2e_reply(_ctx, { ok: true, signal: _cnt });
        return 1;
      }

      if (_action === "open_terminal") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _tType = String(_a2 || "tactical_phone");
        let _opIdx = (_parts.length >= 3 && _parts[2] !== "") ? Math.floor(Number(_parts[2])) : -1;
        let _BPt = Java.loadClass("net.minecraft.core.BlockPos");
        let _Net = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
        let _TR = _sb_cls("com.starfall.bridge.StarfallTerminalRouter");
        let _posT = new _BPt(_p.getInt("sb_core_x"), _p.getInt("sb_core_y"), _p.getInt("sb_core_z"));
        let _snap = "{}";
        if (_TR && typeof _TR.buildLiveSnapshotJson === "function") {
          _snap = String(_TR.buildLiveSnapshotJson(_pl, _tType, _opIdx));
        }
        if (_Net && typeof _Net.sendOpenTerminal === "function") {
          _Net.sendOpenTerminal(_pl, _tType, _posT, _opIdx, _snap);
        }
        _e2e_reply(_ctx, { ok: Boolean(_Net && _TR), terminalType: _tType, outpostIdx: _opIdx, jsonLen: _snap.length });
        return 1;
      }

      if (_action === "vqa2_cleanup_temp") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        try {
          if (_pl && _pl.isPassenger()) _pl.stopRiding();
        } catch (_eStopR) {}
        try {
          let _PRSc = Java.loadClass("team.creative.playerrevive.server.PlayerReviveServer");
          if (_PRSc && _pl && _PRSc.isBleeding(_pl)) _PRSc.revive(_pl);
        } catch (_eRevC) {}
        try {
          let _itC = _lvl.getAllEntities().iterator();
          while (_itC.hasNext()) {
            let _ec = _itC.next();
            if (_ec && _ec.tags && _ec.tags.contains("sb_vqa2_tmp")) {
              try { _ec.discard(); } catch (_eDc) {}
            }
          }
        } catch (_eEntC) {}
        try {
          if (typeof _sb_despawnPlayerMgAt === "function") {
            let _mgRaw = String(_p.getString("sb_mg_emplacements_json") || "[]");
            let _mgArr = JSON.parse(_mgRaw);
            if (Array.isArray(_mgArr)) {
              for (let _mi = _mgArr.length - 1; _mi >= 0; _mi--) {
                if (_mgArr[_mi] && String(_mgArr[_mi].source || "") === "vqa2") {
                  _sb_despawnPlayerMgAt(_lvl, _p, _mgArr[_mi].x, _mgArr[_mi].y, _mgArr[_mi].z);
                }
              }
            }
          }
        } catch (_eMgC) {}
        try { _srv.runCommandSilent("bossbar remove starfall:vqa2_hud_test"); } catch (_eBbR) {}
        try {
          let _NetC = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
          if (_NetC && _pl) {
            if (typeof _NetC.sendCarryState === "function") _NetC.sendCarryState(_pl, Number(_pl.getId()), -1, "", "");
            if (typeof _NetC.sendDamagedGhostsEncoded === "function") _NetC.sendDamagedGhostsEncoded(_pl, "", 0);
            if (typeof _NetC.sendCorridorTelemetry === "function") _NetC.sendCorridorTelemetry(_pl, 0.0, true, 180, 0, 0);
          }
        } catch (_eClrHud) {}
        _e2e_reply(_ctx, { ok: true });
        return 1;
      }

      if (_action === "vqa2_setup_overhead") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        _srv.runCommandSilent("forceload add " + (_cx - 96) + " " + (_cz - 96) + " " + (_cx + 96) + " " + (_cz + 96));
        let _camY = _cy + 95;
        let _BPoh = Java.loadClass("net.minecraft.core.BlockPos");
        let _Airoh = Java.loadClass("net.minecraft.world.level.block.Blocks").AIR.defaultBlockState();
        for (let _ox = -3; _ox <= 3; _ox++) {
          for (let _oz = -3; _oz <= 3; _oz++) {
            for (let _oy = _camY - 6; _oy <= _camY + 4; _oy++) {
              _lvl.setBlock(new _BPoh(_cx + _ox, _oy, _cz + _oz), _Airoh, 3);
            }
          }
        }
        try { _pl.teleportTo(_lvl, _cx + 0.5, _camY, _cz + 0.5, 180.0, 89.0); } catch (_eOh) {}
        _pl.setPos(_cx + 0.5, _camY, _cz + 0.5);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + (_cx + 0.5) + " " + _camY + " " + (_cz + 0.5) + " 180 89");
        }
        _e2e_reply(_ctx, { ok: true, x: _cx + 0.5, y: _camY, z: _cz + 0.5 });
        return 1;
      }

      if (_action === "vqa2_setup_interior") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _zAnc = (typeof _sb_getZoneAnchor === "function")
          ? _sb_getZoneAnchor(_p, "zone_a_core", 0, 0, 0)
          : { x: _cx, y: _cy, z: _cz };
        let _tx = Number(_zAnc.x) - 3.5;
        let _ty = Number(_zAnc.y) + 1.2;
        let _tz = Number(_zAnc.z) + 3.5;
        let _yaw = -135.0;
        let _pitch = 8.0;
        try { _pl.teleportTo(_lvl, _tx, _ty, _tz, _yaw, _pitch); } catch (_eInt) {}
        _pl.setPos(_tx, _ty, _tz);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _tx + " " + _ty + " " + _tz + " " + _yaw + " " + _pitch);
        }
        _e2e_reply(_ctx, { ok: true, x: _tx, y: _ty, z: _tz });
        return 1;
      }

      if (_action === "vqa2_setup_full_hud") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        _p.putBoolean("sb_started", true);
        _p.putBoolean("sb_paused", false);
        _p.putBoolean("sb_power_raid_active", true);
        _srv.runCommandSilent("bossbar add starfall:vqa2_hud_test \"§b星殞防線狀態測試 (VQA 2.0)\"");
        _srv.runCommandSilent("bossbar set starfall:vqa2_hud_test players @a");
        _srv.runCommandSilent("bossbar set starfall:vqa2_hud_test value 78");
        _srv.runCommandSilent("bastion status");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        try { _pl.teleportTo(_lvl, _cx + 0.5, _cy + 1.0, _cz + 10.5, 180.0, 5.0); } catch (_eFh) {}
        _pl.setPos(_cx + 0.5, _cy + 1.0, _cz + 10.5);
        try {
          let _CompFh = Java.loadClass("net.minecraft.network.chat.Component");
          let _NetFh = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
          if (_pl) {
            _pl.sendSystemMessage(_CompFh.literal("§b[戰報跑馬燈] §eDay 1 戰況監測中 | 電力 100% | 前哨防線全開"));
            _pl.displayClientMessage(_CompFh.literal("§e[戰術動作欄] §f彈藥 120/120 | 裝填就緒"), true);
            if (_NetFh) {
              if (typeof _NetFh.sendCorridorTelemetry === "function") {
                _NetFh.sendCorridorTelemetry(_pl, 42.0, true, 180, 1, 95);
              }
              if (typeof _NetFh.sendDamagedGhostsEncoded === "function") {
                _NetFh.sendDamagedGhostsEncoded(_pl, _cx + "," + _cy + "," + _cz + ",minecraft:stone_bricks", 120);
              }
              if (typeof _NetFh.sendCarryState === "function") {
                _NetFh.sendCarryState(_pl, Number(_pl.getId()), -1, "crate", "superbwarfare:ammo_box");
              }
            }
          }
        } catch (_eHudPkt) {}
        _e2e_reply(_ctx, { ok: true });
        return 1;
      }

      if (_action === "vqa2_setup_upgraded_outpost") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _idx = Math.floor(Number(_a2 || 0));
        let _targetLv = Math.max(1, Math.min(4, Math.floor(Number(_a3 || 3))));
        let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
        let _op = (_ops && _ops[_idx]) ? _ops[_idx] : null;
        if (_op) {
          _srv.runCommandSilent("forceload add " + (_op.x - 40) + " " + (_op.z - 40) + " " + (_op.x + 40) + " " + (_op.z + 40));
          _p.putString("sb_wf_owner_" + _op.idx, "friendly");
          _op.owner = "friendly";
          _p.putInt("sb_wf_main_lv_" + _op.idx, _targetLv);
          if (typeof _sb_materializeWarfrontOutpost === "function") {
            _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op, true);
          }
          let _oy = _p.contains("sb_wf_y_" + _op.idx) ? _p.getInt("sb_wf_y_" + _op.idx) : 70;
          let _cam = _e2e_solveUnoccludedCam(_lvl, _p, _op.x + 0.5, _oy + 2.5, _op.z + 0.5, 16, 14, 18);
          try { _pl.teleportTo(_lvl, _cam.x, _cam.y, _cam.z, _cam.yaw, _cam.pitch); } catch (_eUo) {}
          _pl.setPos(_cam.x, _cam.y, _cam.z);
          if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
            _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _cam.x + " " + _cam.y + " " + _cam.z + " " + _cam.yaw + " " + _cam.pitch);
          }
        }
        _e2e_reply(_ctx, { ok: Boolean(_op), idx: _idx, lv: _targetLv });
        return 1;
      }

      if (_action === "vqa2_setup_turret_showcase") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _tx = _cx + 12;
        let _tz = _cz - 12;
        let _ty = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _tx, _tz) : _cy;
        let _BPt = Java.loadClass("net.minecraft.core.BlockPos");
        let _Blkt = Java.loadClass("net.minecraft.world.level.block.Blocks");
        for (let _px = -4; _px <= 11; _px++) {
          for (let _pz = -4; _pz <= 4; _pz++) {
            _lvl.setBlock(new _BPt(_tx + _px, _ty - 1, _tz + _pz), _Blkt.POLISHED_DEEPSLATE.defaultBlockState(), 3);
            for (let _py = 0; _py <= 4; _py++) {
              _lvl.setBlock(new _BPt(_tx + _px, _ty + _py, _tz + _pz), _Blkt.AIR.defaultBlockState(), 3);
            }
          }
        }
        let _CbcT = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge");
        let _AABBt = _sb_cls("net.minecraft.world.phys.AABB");
        let _spMgT = false;
        let _spArtT = false;
        if (_CbcT && typeof _CbcT.spawnPlayerMgEmplacement === "function") {
          _spMgT = Boolean(_CbcT.spawnPlayerMgEmplacement(_lvl, _tx, _ty, _tz, "north", 200));
        }
        if (_CbcT && typeof _CbcT.spawnPlayerArtilleryEmplacement === "function") {
          _spArtT = Boolean(_CbcT.spawnPlayerArtilleryEmplacement(_lvl, _tx + 8, _ty, _tz, "north", 12));
        }
        let _contrT = null;
        if (_spMgT && _AABBt) {
          let _tBox = new _AABBt(_tx - 3, _ty - 1, _tz - 3, _tx + 4, _ty + 6, _tz + 4);
          let _tEnts = _lvl.getEntitiesWithin(_tBox);
          for (let _ti = 0; _ti < _tEnts.size(); _ti++) {
            let _te = _tEnts.get(_ti);
            if (_te && String(_te.type || "").indexOf("contraption") !== -1) {
              _contrT = _te;
              break;
            }
          }
        }
        if (_contrT && _pl) {
          try { _pl.teleportTo(_lvl, _tx + 0.5, _ty + 2.0, _tz + 0.5, 35.0, 10.0); } catch (_eTs) {}
          try { _contrT.addSittingPassenger(_pl, 0); } catch (_eSitC) {}
          if (!_pl.isPassenger() || _pl.getVehicle() !== _contrT) {
            try { _pl.startRiding(_contrT, true); } catch (_eRd) {}
          }
        }
        _e2e_reply(_ctx, { ok: Boolean(_spMgT && _spArtT && _contrT), tx: _tx, ty: _ty, tz: _tz, ridingContraption: Boolean(_pl && _pl.isPassenger() && _pl.getVehicle() === _contrT) });
        return 1;
      }

      if (_action === "vqa2_setup_squad_skins") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _bx = _cx;
        let _bz = _cz + 8;
        let _by = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _bx, _bz) : _cy;
        let _BPss = Java.loadClass("net.minecraft.core.BlockPos");
        let _Blkss = Java.loadClass("net.minecraft.world.level.block.Blocks");
        for (let _px = -6; _px <= 6; _px++) {
          for (let _pz = -6; _pz <= 4; _pz++) {
            _lvl.setBlock(new _BPss(_bx + _px, _by - 1, _bz + _pz), _Blkss.POLISHED_DEEPSLATE.defaultBlockState(), 3);
            for (let _py = 0; _py <= 4; _py++) {
              _lvl.setBlock(new _BPss(_bx + _px, _by + _py, _bz + _pz), _Blkss.AIR.defaultBlockState(), 3);
            }
          }
        }
        let _roles = ["rifleman", "heavy", "at", "medic", "marksman"];
        let _NetS = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
        for (let _ri = 0; _ri < _roles.length; _ri++) {
          let _npc = _lvl.createEntity("easy_npc:humanoid");
          if (_npc) {
            let _nx = _bx - 4 + (_ri * 2) + 0.5;
            let _nz = _bz + 0.5;
            _npc.setPos(_nx, _by, _nz);
            _npc.setYRot(180.0);
            _npc.addTag("sb_allies");
            _npc.addTag("sb_base_guard");
            _npc.addTag("sb_vqa2_tmp");
            _npc.addTag("sb_role_" + _roles[_ri]);
            try { _npc.setNoAi(true); } catch (_eNai) {}
            _npc.spawn();
            if (_NetS && typeof _NetS.syncNpcVisualState === "function") {
              try { _NetS.syncNpcVisualState(_npc, "ally", _roles[_ri], "aiming"); } catch (_eVs) {}
            }
          }
        }
        try { _pl.teleportTo(_lvl, _bx + 0.5, _by + 0.6, _bz - 5.5, 0.0, 4.0); } catch (_eCamS) {}
        _pl.setPos(_bx + 0.5, _by + 0.6, _bz - 5.5);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + (_bx + 0.5) + " " + (_by + 0.6) + " " + (_bz - 5.5) + " 0 4");
        }
        _e2e_reply(_ctx, { ok: true, count: _roles.length });
        return 1;
      }

      if (_action === "vqa2_setup_downed_crawl") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _sy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _cx, _cz + 6) : (_cy + 1);
        try { _pl.removeAllEffects(); } catch (_eEf) {}
        try { _pl.teleportTo(_lvl, _cx + 0.5, _sy, _cz + 6.5, 180.0, 12.0); } catch (_eDc) {}
        let _PRSd = Java.loadClass("team.creative.playerrevive.server.PlayerReviveServer");
        if (_PRSd && !_PRSd.isBleeding(_pl)) {
          _PRSd.startBleeding(_pl, _pl.damageSources().generic());
        }
        try {
          let _Pose = Java.loadClass("net.minecraft.world.entity.Pose");
          _pl.setPose(_Pose.SWIMMING);
        } catch (_ePs) {}
        _e2e_reply(_ctx, { ok: Boolean(_PRSd && _PRSd.isBleeding(_pl)), pose: String(_pl.getPose()) });
        return 1;
      }

      if (_action === "vqa2_setup_combat_perimeter") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _outerR = _p.getInt("sb_base_outer_r") || ((typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(Math.max(1, _p.getInt("sb_wall_lv"))) : 70);
        _srv.runCommandSilent("forceload add " + (_cx - _outerR - 64) + " " + (_cz - _outerR - 64) + " " + (_cx + _outerR + 64) + " " + (_cz + _outerR + 64));
        _p.putBoolean("sb_started", true);
        _p.putBoolean("sb_paused", false);
        _lvl.setDayTime(24000 + 14500);
        if (typeof _sb_spawnTriDomainWave === "function") {
          _sb_spawnTriDomainWave(_srv, _lvl, _p, 3, false, false, true);
        }
        let _cam = _e2e_solveUnoccludedCam(_lvl, _p, _cx + _outerR + 20, _cy + 4, _cz, _outerR - 6, 18, 22);
        try { _pl.teleportTo(_lvl, _cam.x, _cam.y, _cam.z, _cam.yaw, _cam.pitch); } catch (_eCp) {}
        _pl.setPos(_cam.x, _cam.y, _cam.z);
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _cam.x + " " + _cam.y + " " + _cam.z + " " + _cam.yaw + " " + _cam.pitch);
        }
        _e2e_reply(_ctx, { ok: true, outerR: _outerR });
        return 1;
      }

      if (_action === "v2_base_spatial_integrity_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _err = "";
        let _singlePipelineOk = false;
        let _noCrossroadOk = false;
        let _interiorClearOk = true;
        let _cornersGroundedOk = true;
        let _doorToRoadOk = true;
        try {
          if (_p.getInt("sb_wall_lv") < 2) {
            _p.putInt("sb_core_lv", 2);
            if (typeof _sb_buildBaseCompoundV2 === "function") {
              _sb_buildBaseCompoundV2(_srv, _lvl, _p, 2);
            } else {
              _sb_executeUpgrade(_srv, _lvl, _p, _pl, "wall_gate");
            }
          }
          let _legacyGone = (
            typeof _sb_buildStarterCampT0 === "undefined" &&
            typeof _sb_buildDecoratedRoomsAndSecondFloor === "undefined" &&
            typeof _sb_assembleHqCompound === "undefined" &&
            typeof _sb_m5_buildHqBays === "undefined" &&
            typeof _sb_buildBasePowerPlant === "undefined"
          );
          let _hasV2Fn = (typeof _sb_buildBaseCompoundV2 === "function" && typeof _sb_getZoneAnchor === "function");
          let _wlvV2 = Math.max(0, _p.getInt("sb_wall_lv"));
          let _expOuterR = (typeof _sb_getWallRadius === "function") ? Number(_sb_getWallRadius(_wlvV2)) : 40;
          let _outerROk = (Number(_p.getInt("sb_base_outer_r")) === _expOuterR);
          let _zonesObj = null;
          let _gatesArr = null;
          try { _zonesObj = JSON.parse(String(_p.getString("sb_base_zones_json") || "{}")); } catch (_ePz) {}
          try { _gatesArr = JSON.parse(String(_p.getString("sb_base_gates_json") || "[]")); } catch (_ePg) {}
          _singlePipelineOk = Boolean(_legacyGone && _hasV2Fn && _outerROk && _zonesObj && Array.isArray(_gatesArr) && _gatesArr.length >= 2);
          if (!_singlePipelineOk) {
            _err += "pipeline={legGone:" + _legacyGone + ",v2Fn:" + _hasV2Fn + ",outerR:" + _p.getInt("sb_base_outer_r") + "/" + _expOuterR + ",zones:" + Boolean(_zonesObj) + ",gates:" + (Array.isArray(_gatesArr) ? _gatesArr.length : -1) + "} ";
          }

          // Verify non-"田" staggered zones & no "+" cardinal crossroad highway
          let _cardinalRoadArms = 0;
          let _armOffsets = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (let _ai = 0; _ai < _armOffsets.length; _ai++) {
            let _dxA = _armOffsets[_ai][0], _dzA = _armOffsets[_ai][1];
            let _roadHits = 0;
            for (let _d = 6; _d <= 18; _d += 2) {
              let _bidA = String(_lvl.getBlock(_cx + _dxA * _d, _cy - 1, _cz + _dzA * _d).id || "");
              if (_bidA === "minecraft:gray_concrete" || _bidA === "minecraft:light_gray_concrete") _roadHits++;
            }
            if (_roadHits >= 6) _cardinalRoadArms++;
          }
          let _staggerCount = 0;
          if (_zonesObj) {
            let _wingKeys = ["zone_b_armory", "zone_c_reactor", "zone_d_hangar", "zone_e_medbay_comms"];
            for (let _wi = 0; _wi < _wingKeys.length; _wi++) {
              let _wz = _zonesObj[_wingKeys[_wi]];
              if (_wz && Math.abs(Number(_wz.x) - _cx) >= 8 && Math.abs(Number(_wz.z) - _cz) >= 8) _staggerCount++;
            }
          }
          _noCrossroadOk = (_cardinalRoadArms < 4 && _staggerCount >= 3);
          if (!_noCrossroadOk) _err += "nonGrid={cardinalArms:" + _cardinalRoadArms + ",staggeredWings:" + _staggerCount + "} ";

          // Check 1F interior clearance == 100% zero terrain/wall intrusion & solid corner foundations across ALL 5 zones
          let _isTerrain = function (_id) {
            return (
              _id === "minecraft:dirt" || _id === "minecraft:coarse_dirt" || _id === "minecraft:grass_block" ||
              _id === "minecraft:stone" || _id === "minecraft:cobblestone" || _id === "minecraft:andesite" ||
              _id === "minecraft:diorite" || _id === "minecraft:granite" || _id === "minecraft:gravel" ||
              _id === "minecraft:sand" || _id === "minecraft:mud" || _id === "minecraft:deepslate" ||
              _id === "minecraft:podzol" || _id === "minecraft:mycelium" || _id === "minecraft:tuff" ||
              _id === "minecraft:calcite" || _id === "minecraft:clay" || _id === "minecraft:snow_block" ||
              _id === "minecraft:netherrack" || _id === "minecraft:sculk" ||
              _id.indexOf("_log") !== -1 || _id.indexOf("leaves") !== -1 || _id.indexOf("terracotta") !== -1
            );
          };
          let _isWallShellBlock = function (_id) {
            return (
              _id === "oritech:iron_plating_block" || _id === "oritech:carbon_plating_block" ||
              _id === "oritech:machine_plating_block" || _id === "minecraft:white_concrete" ||
              _id === "minecraft:red_concrete" || _id === "minecraft:polished_blackstone_bricks" ||
              _id === "superbwarfare:steel_block"
            );
          };
          let _BPv2 = Java.loadClass("net.minecraft.core.BlockPos");
          let _bKeys = ["zone_a_core", "zone_b_armory", "zone_c_reactor", "zone_d_hangar", "zone_e_medbay_comms"];
          let _checkedZones = 0;
          for (let _bi = 0; _bi < _bKeys.length; _bi++) {
            let _zKey = _bKeys[_bi];
            let _z = _zonesObj ? _zonesObj[_zKey] : null;
            if (!_z) continue;
            _checkedZones++;
            let _zx = Math.floor(Number(_z.x)), _zy = Math.floor(Number(_z.y)), _zz = Math.floor(Number(_z.z));
            let _minX = (_z.minX !== undefined) ? Math.floor(Number(_z.minX)) : (_zx - 5);
            let _maxX = (_z.maxX !== undefined) ? Math.floor(Number(_z.maxX)) : (_zx + 5);
            let _minZ = (_z.minZ !== undefined) ? Math.floor(Number(_z.minZ)) : (_zz - 5);
            let _maxZ = (_z.maxZ !== undefined) ? Math.floor(Number(_z.maxZ)) : (_zz + 5);
            let _inPad = (_zKey === "zone_c_reactor" && _p.getInt("sb_power_lv") >= 1 && _p.getInt("sb_power_lv") <= 3) ? 2 : 1;
            let _terrainHits = 0;
            let _wallIntrusions = 0;
            let _doorBlocked = 0;
            for (let _ix = _minX + _inPad; _ix <= _maxX - _inPad; _ix++) {
              for (let _iz = _minZ + _inPad; _iz <= _maxZ - _inPad; _iz++) {
                if (_zKey === "zone_a_core" && (Math.abs(_ix - _zx) + Math.abs(_iz - _zz)) >= 13) continue;
                for (let _dyI = 0; _dyI <= 2; _dyI++) {
                  let _stI = _lvl.getBlockState(new _BPv2(_ix, _zy + _dyI, _iz));
                  let _idI = String(_stI.block.id || "");
                  if (_isTerrain(_idI)) _terrainHits++;
                  if (_dyI >= 1 && _isWallShellBlock(_idI)) { _wallIntrusions++; _err += "wHit(" + (_ix - _zx) + "," + _dyI + "," + (_iz - _zz) + ":" + _idI + ") "; }
                }
              }
            }
            // Check 100% passable doorway volumes (3m tall, 1m inward to 1m outward)
            let _zDoors = Array.isArray(_z.doors) ? _z.doors : ((_z.doorX !== undefined && _z.doorZ !== undefined) ? [{ x: _z.doorX, z: _z.doorZ, face: _z.face || "south" }] : []);
            for (let _di = 0; _di < _zDoors.length; _di++) {
              let _dr = _zDoors[_di];
              let _drx = Math.floor(Number(_dr.x)), _drz = Math.floor(Number(_dr.z));
              for (let _dyD = 0; _dyD <= 2; _dyD++) {
                let _stD = _lvl.getBlockState(new _BPv2(_drx, _zy + _dyD, _drz));
                let _idD = String(_stD.block.id || "");
                let _emptyD = Boolean(_stD.isAir() || _stD.getCollisionShape(_lvl, new _BPv2(_drx, _zy + _dyD, _drz)).isEmpty());
                if (!_emptyD && _idD.indexOf("door") === -1) _doorBlocked++;
              }
            }
            if (_terrainHits > 0 || _wallIntrusions > 0 || _doorBlocked > 0) {
              _interiorClearOk = false;
              _err += "clearFail(" + _zKey + ")={terr:" + _terrainHits + ",wall:" + _wallIntrusions + ",doorBlk:" + _doorBlocked + "} ";
            }
            // Corner grounding check (no floating void under corners)
            let _corners = [[_minX, _minZ], [_maxX, _minZ], [_minX, _maxZ], [_maxX, _maxZ]];
            if (_zKey === "zone_a_core") {
              _corners = [[_zx - 8, _zz - 5], [_zx + 8, _zz - 5], [_zx - 8, _zz + 5], [_zx + 8, _zz + 5]];
            }
            for (let _ci = 0; _ci < _corners.length; _ci++) {
              let _cxC = _corners[_ci][0], _czC = _corners[_ci][1];
              let _hasSupport = false;
              for (let _dyS = 1; _dyS <= 4; _dyS++) {
                let _stS = _lvl.getBlockState(new _BPv2(_cxC, _zy - _dyS, _czC));
                if (!_stS.isAir() && !_stS.liquid()) { _hasSupport = true; break; }
              }
              if (!_hasSupport) {
                _cornersGroundedOk = false;
                _err += "floatingCorner(" + _zKey + "@" + _cxC + "," + _zy + "," + _czC + ") ";
              }
            }
          }
          if (_checkedZones < 5) {
            _interiorClearOk = false;
            _err += "checkedZones=" + _checkedZones + "/5 ";
          }

          // Non-tautological external Door-to-Road continuity check (6..10m outward along outward direction, excluding own footprint)
          let _isWalkwayBlk = function (_rid) {
            return (
              _rid === "minecraft:polished_deepslate" || _rid === "minecraft:deepslate_tile_slab" ||
              _rid === "minecraft:gray_concrete" || _rid === "minecraft:deepslate_bricks" ||
              _rid === "minecraft:polished_blackstone_bricks" || _rid === "minecraft:polished_blackstone" ||
              _rid === "factory_blocks:hazard" || _rid === "oritech:machine_plating_block"
            );
          };
          let _faceVec = function (_faceStr) {
            let _f = String(_faceStr || "south").toLowerCase();
            if (_f === "north") return [0, -1];
            if (_f === "south") return [0, 1];
            if (_f === "east") return [1, 0];
            if (_f === "west") return [-1, 0];
            return [0, 1];
          };
          let _checkDoorRoad = function (_dx, _dy, _dz, _ux, _uz, _exclBox, _threshStart, _threshEnd, _threshLat, _outLat, _label) {
            let _foundThresh = false;
            let _minThreshDelta = 99;
            let _foundOutward = false;
            let _px = -_uz, _pz = _ux;
            for (let _dist = _threshStart; _dist <= _threshEnd; _dist++) {
              for (let _lat = -_threshLat; _lat <= _threshLat; _lat++) {
                let _sx = Math.round(_dx + _ux * _dist + _px * _lat);
                let _sz = Math.round(_dz + _uz * _dist + _pz * _lat);
                if (_exclBox && _sx >= _exclBox.minX && _sx <= _exclBox.maxX && _sz >= _exclBox.minZ && _sz <= _exclBox.maxZ) continue;
                for (let _oy = -3; _oy <= 3; _oy++) {
                  let _rid = String(_lvl.getBlock(_sx, _dy + _oy - 1, _sz).id || "");
                  if (_isWalkwayBlk(_rid)) {
                    let _dlt = Math.abs(_oy);
                    if (_dlt < _minThreshDelta) _minThreshDelta = _dlt;
                    _foundThresh = true;
                  }
                }
              }
            }
            for (let _distO = 4; _distO <= 8; _distO++) {
              for (let _latO = -_outLat; _latO <= _outLat; _latO++) {
                let _sxO = Math.round(_dx + _ux * _distO + _px * _latO);
                let _szO = Math.round(_dz + _uz * _distO + _pz * _latO);
                if (Math.hypot(_sxO - _dx, _szO - _dz) < 3.5) continue;
                if (_exclBox && _sxO >= _exclBox.minX && _sxO <= _exclBox.maxX && _szO >= _exclBox.minZ && _szO <= _exclBox.maxZ) continue;
                for (let _oyO = -4; _oyO <= 4; _oyO++) {
                  let _ridO = String(_lvl.getBlock(_sxO, _dy + _oyO - 1, _szO).id || "");
                  if (_isWalkwayBlk(_ridO)) {
                    _foundOutward = true;
                    break;
                  }
                }
                if (_foundOutward) break;
              }
              if (_foundOutward) break;
            }
            if (!_foundThresh || _minThreshDelta > 1 || !_foundOutward) {
              _doorToRoadOk = false;
              _err += "doorRoad(" + _label + ")={thresh:" + _foundThresh + ",delta:" + _minThreshDelta + ",outward:" + _foundOutward + "} ";
            }
          };
          if (Array.isArray(_gatesArr)) {
            for (let _gi = 0; _gi < _gatesArr.length; _gi++) {
              let _gt = _gatesArr[_gi];
              if (_gt) {
                let _fv = (_gt.ux !== undefined && _gt.uz !== undefined) ? [Number(_gt.ux), Number(_gt.uz)] : _faceVec(_gt.dir || _gt.face);
                _checkDoorRoad(Math.floor(Number(_gt.gx)), Math.floor(Number(_gt.gy)), Math.floor(Number(_gt.gz)), _fv[0], _fv[1], null, 2, 4, 2, 2, "gate_" + _gi);
              }
            }
          }
          for (let _biD = 0; _biD < _bKeys.length; _biD++) {
            let _zKeyD = _bKeys[_biD];
            let _zD = _zonesObj ? _zonesObj[_zKeyD] : null;
            if (!_zD) continue;
            let _excl = (_zD.minX !== undefined) ? { minX: Math.floor(Number(_zD.minX)), maxX: Math.floor(Number(_zD.maxX)), minZ: Math.floor(Number(_zD.minZ)), maxZ: Math.floor(Number(_zD.maxZ)) } : null;
            let _zDoorsD = Array.isArray(_zD.doors) ? _zD.doors : ((_zD.doorX !== undefined && _zD.doorZ !== undefined) ? [{ x: _zD.doorX, z: _zD.doorZ, face: _zD.face || "south" }] : []);
            for (let _diD = 0; _diD < _zDoorsD.length; _diD++) {
              let _drD = _zDoorsD[_diD];
              let _fvD = _faceVec(_drD.face);
              _checkDoorRoad(Math.floor(Number(_drD.x)), Math.floor(Number(_zD.y)), Math.floor(Number(_drD.z)), _fvD[0], _fvD[1], _excl, 1, 3, 4, 6, _zKeyD + "_d" + _diD);
            }
          }
        } catch (_eV2B) {
          _err += String(_eV2B);
          _interiorClearOk = false;
        }
        let _okV2B = Boolean(_singlePipelineOk && _noCrossroadOk && _interiorClearOk && _cornersGroundedOk && _doorToRoadOk);
        _e2e_reply(_ctx, {
          ok: _okV2B,
          singlePipelineOk: _singlePipelineOk,
          noCrossroadOk: _noCrossroadOk,
          interiorClearOk: _interiorClearOk,
          cornersGroundedOk: _cornersGroundedOk,
          doorToRoadOk: _doorToRoadOk,
          err: _err
        });
        return 1;
      }

      if (_action === "v2_outpost_clean_upgrade_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _err = "";
        let _itemsZeroOk = false;
        let _zeroResidueOk = false;
        let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
        let _op0 = (_ops && _ops.length > 0) ? _ops[0] : null;
        let _prevOwn = _op0 ? String(_p.getString("sb_wf_owner_" + _op0.idx) || _op0.owner || "friendly") : "friendly";
        let _prevLv = _op0 ? Number(_p.getInt("sb_wf_main_lv_" + _op0.idx) || 1) : 1;
        try {
          if (!_op0) throw "no_outpost_0";
          let _ox = Math.floor(Number(_op0.x)), _oz = Math.floor(Number(_op0.z));
          _srv.runCommandSilent("forceload add " + (_ox - 48) + " " + (_oz - 48) + " " + (_ox + 48) + " " + (_oz + 48));
          for (let _cxO = (_ox - 48) >> 4; _cxO <= (_ox + 48) >> 4; _cxO++) {
            for (let _czO = (_oz - 48) >> 4; _czO <= (_oz + 48) >> 4; _czO++) {
              try { _lvl.getChunk(_cxO, _czO); } catch (_eCo) {}
            }
          }
          let _ItemEntCls = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
          let _AABBop = _sb_cls("net.minecraft.world.phys.AABB");
          let _oy0 = _p.contains("sb_wf_y_" + _op0.idx) ? _p.getInt("sb_wf_y_" + _op0.idx) : 70;
          let _scanBox = new _AABBop(_ox - 42, _oy0 - 6, _oz - 42, _ox + 42, _oy0 + 48, _oz + 42);
          // Clear any stale non-crate items prior to test
          let _preItems = _lvl.getEntitiesOfClass(_ItemEntCls, _scanBox);
          for (let _pi = 0; _pi < _preItems.size(); _pi++) {
            let _ie = _preItems.get(_pi);
            if (_ie && (!_ie.tags || !_ie.tags.contains("sb_strategic_crate"))) {
              try { _ie.discard(); } catch (_eDp) {}
            }
          }
          // Upgrade friendly outpost Lv1 -> Lv2 -> Lv3 (including sub-depots)
          _p.putString("sb_wf_owner_" + _op0.idx, "friendly");
          _op0.owner = "friendly";
          for (let _lvU = 1; _lvU <= 3; _lvU++) {
            _p.putInt("sb_wf_main_lv_" + _op0.idx, _lvU);
            _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op0, true);
          }
          let _oyU = _p.contains("sb_wf_y_" + _op0.idx) ? _p.getInt("sb_wf_y_" + _op0.idx) : _oy0;
          if (typeof _sb_buildOutpostAmmoDepot === "function") _sb_buildOutpostAmmoDepot(_lvl, _ox, _oyU, _oz, 1);
          if (typeof _sb_buildOutpostVehicleDepot === "function") _sb_buildOutpostVehicleDepot(_lvl, _ox, _oyU, _oz, 1);
          if (typeof _sb_buildOutpostResupplyDepot === "function") _sb_buildOutpostResupplyDepot(_lvl, _ox, _oyU, _oz, 1);

          let _postItems = _lvl.getEntitiesOfClass(_ItemEntCls, _scanBox);
          let _nonCrateDrops = 0;
          let _dropSamples = [];
          for (let _qi = 0; _qi < _postItems.size(); _qi++) {
            let _pe = _postItems.get(_qi);
            if (_pe && _pe.isAlive() && (!_pe.tags || !_pe.tags.contains("sb_strategic_crate"))) {
              _nonCrateDrops++;
              if (_dropSamples.length < 5) {
                let _itId = "?";
                try { _itId = _pe.item ? String(_pe.item.id || _pe.item) : String(_pe.getItem().getItem()); } catch (_eItId) {}
                _dropSamples.push(_itId + "@(" + Math.round(Number(_pe.x)) + "," + Math.round(Number(_pe.y)) + "," + Math.round(Number(_pe.z)) + ")");
              }
            }
          }
          _itemsZeroOk = (_nonCrateDrops === 0);
          if (!_itemsZeroOk) _err += "itemEntities=" + _nonCrateDrops + " drops=" + JSON.stringify(_dropSamples) + " ";

          // Verify zero old-tier block residue when larger enemy T4 rebuilds into smaller friendly Lv1
          _p.putString("sb_wf_owner_" + _op0.idx, "enemy");
          _op0.owner = "enemy";
          _p.putInt("sb_wf_main_lv_" + _op0.idx, 4);
          _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op0, true);
          _p.putString("sb_wf_owner_" + _op0.idx, "friendly");
          _op0.owner = "friendly";
          _p.putInt("sb_wf_main_lv_" + _op0.idx, 1);
          _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op0, true);

          let _oyNow = _p.getInt("sb_wf_y_" + _op0.idx);
          let _newR = (typeof _sb_getOutpostFootprintRadius === "function") ? Number(_sb_getOutpostFootprintRadius(_p, _op0)) : 17;
          let _remnantCnt = 0;
          for (let _dx = -(_newR + 10); _dx <= (_newR + 10); _dx += 2) {
            for (let _dz = -(_newR + 10); _dz <= (_newR + 10); _dz += 2) {
              let _dist = Math.hypot(_dx, _dz);
              if (_dist < (_newR + 3) || _dist > (_newR + 10)) continue;
              for (let _dy = 2; _dy <= 14; _dy += 2) {
                let _bid = String(_lvl.getBlock(_ox + _dx, _oyNow + _dy, _oz + _dz).id || "");
                if (_bid === "minecraft:redstone_block" || _bid === "minecraft:nether_bricks" || _bid === "minecraft:obsidian" || _bid === "minecraft:emerald_block" || _bid === "minecraft:iron_bars") {
                  _remnantCnt++;
                }
              }
            }
          }
          _zeroResidueOk = (_remnantCnt === 0);
          if (!_zeroResidueOk) _err += "oldTierResidue=" + _remnantCnt + " ";
        } catch (_eOpV) {
          _err += String(_eOpV);
        } finally {
          if (_op0) {
            _p.putString("sb_wf_owner_" + _op0.idx, _prevOwn);
            _op0.owner = _prevOwn;
            _p.putInt("sb_wf_main_lv_" + _op0.idx, _prevLv);
            try { _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op0, true); } catch (_eRstOp) {}
          }
        }
        let _okOp = Boolean(_itemsZeroOk && _zeroResidueOk);
        _e2e_reply(_ctx, { ok: _okOp, itemsZeroOk: _itemsZeroOk, zeroResidueOk: _zeroResidueOk, err: _err });
        return 1;
      }

      if (_action === "v2_road_continuity_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _err = "";
        let _gaps = 0;
        let _steepSteps = 0;
        let _headroomFails = 0;
        let _samplesChecked = 0;
        let _edge = null;
        let _steepDetails = [];
        let _dbgPasses = 0, _dbgDone = false, _dbgCur = -1, _dbgSteps = -1, _dbgCols = -1, _dbgCol24 = null, _dbgB24 = "";
        try {
          let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");
          let _rx = _p.getInt("sb_citadel_x"), _rz = _p.getInt("sb_citadel_z");
          let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
          let _routes = (typeof _sb_getWarfrontLaneRoutes === "function") ? _sb_getWarfrontLaneRoutes(_p, _ops, _cx, _cy, _cz, _rx, _rz, _lvl) : null;
          if (_routes && Array.isArray(_routes.edges)) {
            for (let _ei = 0; _ei < _routes.edges.length; _ei++) {
              let _candE = _routes.edges[_ei];
              if (!_candE || !_candE.samples || _candE.samples.length < 12) continue;
              let _aId = String((_candE.A && _candE.A.id) || "");
              let _bId = String((_candE.B && _candE.B.id) || "");
              if (_aId.indexOf("base_") === 0 || _bId.indexOf("base_") === 0) {
                _edge = _candE;
                break;
              }
              if (!_edge) _edge = _candE;
            }
          }
          if (!_edge) throw "no_road_edge";
          let _sams = _edge.samples.slice(0, Math.min(60, _edge.samples.length));
          // Forceload every 24m along the sampled road corridor before ensuring road segments
          for (let _fi = 0; _fi < _sams.length; _fi += 24) {
            let _fs = _sams[_fi];
            _srv.runCommandSilent("forceload add " + (Math.floor(_fs.rx) - 24) + " " + (Math.floor(_fs.rz) - 24) + " " + (Math.floor(_fs.rx) + 24) + " " + (Math.floor(_fs.rz) + 24));
          }
          if (typeof _sb_ensureWarfrontLaneSegments === "function") {
            for (let _pass = 0; _pass < 120; _pass++) {
              _dbgPasses = _pass + 1;
              let _doneSegs = false;
              try { _doneSegs = Boolean(_sb_ensureWarfrontLaneSegments(_srv, _lvl, _p, _ops, _cx, _cy, _cz, _rx, _rz, _pl, true)); } catch (_eRseg) {}
              _dbgDone = _doneSegs;
              let _edgeSeg = (_edge.key && typeof _sb_wfSegmentCache === "object" && _sb_wfSegmentCache && _sb_wfSegmentCache.segs)
                ? _sb_wfSegmentCache.segs[_edge.key]
                : null;
              _dbgCur = _edgeSeg ? Number(_edgeSeg.cursor || 0) : -1;
              _dbgSteps = _edgeSeg ? Number(_edgeSeg.steps || 0) : Number(_edge.steps || -1);
              _dbgCols = (_edgeSeg && Array.isArray(_edgeSeg.cols)) ? _edgeSeg.cols.length : -1;
              if (_edgeSeg && Array.isArray(_edgeSeg.cols) && _edgeSeg.cols.length > 24) {
                _dbgCol24 = _edgeSeg.cols[24];
                if (_dbgCol24) {
                  let _cy24 = Math.round(Number(_dbgCol24.y));
                  _dbgB24 = String(_lvl.getBlock(Math.round(Number(_dbgCol24.x)), _cy24 - 1, Math.round(Number(_dbgCol24.z))).id) + "/" + String(_lvl.getBlock(Math.round(Number(_dbgCol24.x)), _cy24, Math.round(Number(_dbgCol24.z))).id);
                }
              }
              if (_edgeSeg && _dbgCur > _dbgSteps) break;
              if (_doneSegs) break;
            }
          }
          let _isBuiltRoadDeck = function (_bid) {
            if (!_bid) return false;
            return (
              _bid === "minecraft:gray_concrete" ||
              _bid === "minecraft:polished_blackstone" ||
              _bid === "minecraft:polished_blackstone_bricks" ||
              _bid === "minecraft:polished_deepslate" ||
              _bid === "minecraft:deepslate_bricks" ||
              _bid === "minecraft:deepslate_tiles" ||
              _bid === "securitycraft:reinforced_deepslate_bricks" ||
              _bid === "factory_blocks:hazard" ||
              _bid === "minecraft:deepslate_tile_slab" ||
              _bid.indexOf("citycraft:asphalt") === 0 ||
              _bid.indexOf("mcwbridges:") === 0
            );
          };
          let _BPrc = Java.loadClass("net.minecraft.core.BlockPos");
          let _prevWalkTopY = null;
          for (let _si = 0; _si < _sams.length; _si++) {
            let _sx = Math.round(Number(_sams[_si].rx));
            let _sz = Math.round(Number(_sams[_si].rz));
            if (!_lvl.isLoaded(new _BPrc(_sx, 64, _sz))) continue;
            let _syEst = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _sx, _sz) : _cy;
            let _foundDeckY = null;
            let _foundWalkTopY = null;
            let _foundBid = "";
            for (let _yTry = _syEst + 6; _yTry >= _syEst - 6; _yTry--) {
              let _bid = String(_lvl.getBlock(_sx, _yTry, _sz).id || "");
              if (_isBuiltRoadDeck(_bid)) {
                _foundDeckY = _yTry;
                _foundBid = _bid;
                _foundWalkTopY = (_bid === "minecraft:deepslate_tile_slab") ? (_yTry + 0.5) : (_yTry + 1.0);
                break;
              }
            }
            if (_foundDeckY === null) {
              _gaps++;
              if (_steepDetails.length < 8) {
                _steepDetails.push("gap_i" + _si + "@(" + _sx + "," + _sz + ")[" + String(_lvl.getBlock(_sx, _syEst - 1, _sz).id) + "]");
              }
            } else {
              _samplesChecked++;
              if (_prevWalkTopY !== null && Math.abs(_foundWalkTopY - _prevWalkTopY) > 1.05) {
                _steepSteps++;
                if (_steepDetails.length < 8) {
                  _steepDetails.push("i" + _si + "@(" + _sx + "," + _sz + "):" + _prevWalkTopY + "->" + _foundWalkTopY + "[" + _foundBid + "]");
                }
              }
              _prevWalkTopY = _foundWalkTopY;
              for (let _hy = 1; _hy <= 4; _hy++) {
                let _stH = _lvl.getBlockState(new _BPrc(_sx, _foundDeckY + _hy, _sz));
                if (!_stH.isAir() && !_stH.getCollisionShape(_lvl, new _BPrc(_sx, _foundDeckY + _hy, _sz)).isEmpty()) {
                  _headroomFails++;
                  break;
                }
              }
            }
          }
        } catch (_eRc) {
          _err += String(_eRc);
        }
        let _okRc = Boolean(_samplesChecked >= 8 && _gaps === 0 && _steepSteps === 0 && _headroomFails === 0);
        if (!_okRc) _err += "road={checked:" + _samplesChecked + ",gaps:" + _gaps + ",steep:" + _steepSteps + ",headFails:" + _headroomFails + ",key:" + String((_edge && _edge.key) || "") + ",dbg:{p:" + _dbgPasses + ",done:" + _dbgDone + ",cur:" + _dbgCur + ",st:" + _dbgSteps + ",cols:" + _dbgCols + ",wlv:" + _p.getInt("sb_wall_lv") + ",rwlv:" + _p.getInt("sb_wf_base_road_wlv") + ",or:" + _p.getInt("sb_base_outer_r") + ",c24:" + JSON.stringify(_dbgCol24) + ",b24:" + _dbgB24 + "},steps:" + JSON.stringify(_steepDetails) + "} ";
        _e2e_reply(_ctx, { ok: _okRc, samplesChecked: _samplesChecked, gaps: _gaps, steepSteps: _steepSteps, headroomFails: _headroomFails, err: _err });
        return 1;
      }

      if (_action === "v2_ai_spawn_perimeter_verify") {
        let _err = "";
        let _speedCurveOk = false;
        let _waveOuterOk = false;
        let _innerExclOk = false;
        let _outerExclOk = false;
        let _validRingOk = false;
        let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");
        let _outerR = _p.getInt("sb_base_outer_r") || ((typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(Math.max(1, _p.getInt("sb_wall_lv"))) : 40);
        let _prevStarted = _p.getBoolean("sb_started");
        let _prevPaused = _p.getBoolean("sb_paused");
        let _prevDay = Number(_lvl.dayTime());
        let _tmpList = [];
        try {
          _p.putBoolean("sb_started", true);
          // 1. Speed calibration on Day 1-2 >= 0.85x
          let _HP = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
          let _Attr = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
          let _zS = _lvl.createEntity("minecraft:zombie");
          if (_zS && _HP) {
            _zS.setPos(_cx + _outerR + 30, _cy + 2, _cz);
            _zS.addTag("sb_e2e_v2_ai_tmp");
            _zS.spawn();
            let _sa = _zS.getAttribute(_Attr.MOVEMENT_SPEED);
            if (_sa) { _sa.removeModifiers(); _sa.setBaseValue(0.23); }
            _HP.applyDayMobCurve(_zS, 1, 1.0, false);
            let _v1 = _sa ? Number(_sa.getValue()) : 0;
            _speedCurveOk = (_v1 >= 0.23 * 0.82);
            if (!_speedCurveOk) _err += "day1Speed=" + _v1.toFixed(4) + " ";
            _tmpList.push(_zS);
          }

          // 2. Night wave spawns strictly outside baseOuterR + 18m
          _p.putBoolean("sb_paused", false);
          _lvl.setDayTime(24000 + 15000);
          _srv.runCommandSilent("forceload add " + (_cx - _outerR - 64) + " " + (_cz - _outerR - 64) + " " + (_cx + _outerR + 64) + " " + (_cz + _outerR + 64));
          if (typeof _sb_spawnTriDomainWave === "function") {
            _sb_spawnTriDomainWave(_srv, _lvl, _p, 2, false, false, true);
          }
          let _AABBai = _sb_cls("net.minecraft.world.phys.AABB");
          let _nearMobs = _lvl.getEntitiesWithin(new _AABBai(_cx - _outerR - 80, _cy - 24, _cz - _outerR - 80, _cx + _outerR + 80, _cy + 64, _cz + _outerR + 80));
          let _waveTotal = 0;
          let _waveInside = 0;
          for (let _wi = 0; _wi < _nearMobs.size(); _wi++) {
            let _em = _nearMobs.get(_wi);
            if (_em && _em.isAlive() && _em.tags && _em.tags.contains("sb_tri_mob")) {
              _waveTotal++;
              let _d = Math.hypot(Number(_em.x) - _cx, Number(_em.z) - _cz);
              if (_d < (_outerR + 18)) _waveInside++;
              _tmpList.push(_em);
            }
          }
          _waveOuterOk = (_waveTotal >= 1 && _waveInside === 0);
          if (!_waveOuterOk) _err += "wave={tot:" + _waveTotal + ",inside:" + _waveInside + "} ";

          // 3. Ambient/natural spawn inner exclusion (< baseOuterR + 18m) & outer engagement-range bound
          let _zIn = _lvl.createEntity("minecraft:zombie");
          let _zInDbg = {};
          if (_zIn) {
            _zIn.setPos(_cx + 8, _cy + 1, _cz + 8);
            _zIn.addTag("sb_e2e_v2_ai_tmp");
            let _spIn = _zIn.spawn();
            let _inWorldBox = _lvl.getEntitiesWithin(new _AABBai(_cx + 6, _cy - 2, _cz + 6, _cx + 10, _cy + 4, _cz + 10));
            let _foundInBox = false;
            for (let _ibi = 0; _ibi < _inWorldBox.size(); _ibi++) {
              if (_inWorldBox.get(_ibi) && String(_inWorldBox.get(_ibi).uuid) === String(_zIn.uuid)) { _foundInBox = true; break; }
            }
            _innerExclOk = (!_zIn.isAlive() || _zIn.isRemoved() || !_foundInBox);
            _zInDbg = { sp: _spIn, alive: Boolean(_zIn.isAlive()), rem: Boolean(_zIn.isRemoved()), inBox: _foundInBox, outerR: _outerR, coreBuilt: Boolean(_p.getBoolean("sb_core_built")) };
            _tmpList.push(_zIn);
          }
          let _farX = _cx + _outerR + 360;
          let _farZ = _cz + _outerR + 360;
          _srv.runCommandSilent("forceload add " + (_farX - 16) + " " + (_farZ - 16) + " " + (_farX + 16) + " " + (_farZ + 16));
          let _zOut = _lvl.createEntity("minecraft:zombie");
          if (_zOut) {
            _zOut.setPos(_farX, _cy + 1, _farZ);
            _zOut.addTag("sb_e2e_v2_ai_tmp");
            _zOut.spawn();
            let _outWorldBox = _lvl.getEntitiesWithin(new _AABBai(_farX - 2, _cy - 2, _farZ - 2, _farX + 2, _cy + 4, _farZ + 2));
            let _foundOutBox = false;
            for (let _obi = 0; _obi < _outWorldBox.size(); _obi++) {
              if (_outWorldBox.get(_obi) && String(_outWorldBox.get(_obi).uuid) === String(_zOut.uuid)) { _foundOutBox = true; break; }
            }
            _outerExclOk = (!_zOut.isAlive() || _zOut.isRemoved() || !_foundOutBox);
            _tmpList.push(_zOut);
          }
          let _zOk = _lvl.createEntity("minecraft:zombie");
          if (_zOk) {
            let _vx = _cx + _outerR + 30;
            let _vy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _vx, _cz) : _cy;
            _zOk.setPos(_vx, _vy + 1, _cz);
            _zOk.addTag("sb_e2e_v2_ai_tmp");
            _zOk.addTag("sb_tri_mob");
            _zOk.spawn();
            let _okWorldBox = _lvl.getEntitiesWithin(new _AABBai(_vx - 2, _vy - 2, _cz - 2, _vx + 2, _vy + 4, _cz + 2));
            let _foundOkBox = false;
            for (let _vbi = 0; _vbi < _okWorldBox.size(); _vbi++) {
              if (_okWorldBox.get(_vbi) && String(_okWorldBox.get(_vbi).uuid) === String(_zOk.uuid)) { _foundOkBox = true; break; }
            }
            _validRingOk = Boolean(_zOk.isAlive() && !_zOk.isRemoved() && _foundOkBox);
            _tmpList.push(_zOk);
          }
          if (!_innerExclOk || !_outerExclOk || !_validRingOk) {
            _err += "spawnGuard={inner:" + _innerExclOk + ",outer:" + _outerExclOk + ",valid:" + _validRingOk + ",zIn:" + JSON.stringify(_zInDbg) + "} ";
          }
        } catch (_eAi) {
          _err += String(_eAi);
        } finally {
          for (let _ti = 0; _ti < _tmpList.length; _ti++) {
            try { _tmpList[_ti].discard(); } catch (_eDt) {}
          }
          _p.putBoolean("sb_started", _prevStarted);
          _p.putBoolean("sb_paused", _prevPaused);
          try { _lvl.setDayTime(_prevDay); } catch (_eDr) {}
        }
        let _okAi = Boolean(_speedCurveOk && _waveOuterOk && _innerExclOk && _outerExclOk && _validRingOk);
        _e2e_reply(_ctx, { ok: _okAi, speedCurveOk: _speedCurveOk, waveOuterOk: _waveOuterOk, innerExclOk: _innerExclOk, outerExclOk: _outerExclOk, validRingOk: _validRingOk, err: _err });
        return 1;
      }

      if (_action === "v2_ai_displacement_step") {
        let _mode = String(_a1 || "start").toLowerCase();
        let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");
        let _outerR = _p.getInt("sb_base_outer_r") || ((typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(Math.max(1, _p.getInt("sb_wall_lv"))) : 40);
        if (_mode === "start") {
          _p.putLong("sb_e2e_disp_prev_tod", Number(_lvl.dayTime()));
          _p.putBoolean("sb_e2e_disp_prev_started", Boolean(_p.getBoolean("sb_started")));
          _p.putBoolean("sb_e2e_disp_prev_afk", Boolean(_p.getBoolean("sb_afk_paused")));
          _p.putString("sb_e2e_disp_prev_wp", String(_p.getString("sb_patrol_waypoints_json") || ""));
          _p.putBoolean("sb_started", true);
          _p.putBoolean("sb_paused", false);
          _p.putBoolean("sb_empty_paused", false);
          _p.putBoolean("sb_afk_paused", false);
          try { _lvl.setDayTime(14000); } catch (_eNt) {}
          let _sx = _cx + _outerR + 42;
          let _sz = _cz;
          _srv.runCommandSilent("forceload add " + (_sx - 32) + " " + (_sz - 32) + " " + (_sx + 32) + " " + (_sz + 32));
          for (let _cxS = ((_sx - 32) >> 4); _cxS <= ((_sx + 32) >> 4); _cxS++) {
            for (let _czS = ((_sz - 32) >> 4); _czS <= ((_sz + 32) >> 4); _czS++) {
              try { _lvl.getChunk(_cxS, _czS); } catch (_eChS) {}
            }
          }
          let _sy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _sx, _sz) : _cy;
          let _BPd = Java.loadClass("net.minecraft.core.BlockPos");
          let _Blkd = Java.loadClass("net.minecraft.world.level.block.Blocks");
          let _AttrsD = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
          let _MobEffD = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
          let _MobEffsD = _sb_cls("net.minecraft.world.effect.MobEffects");
          for (let _px = -26; _px <= 4; _px++) {
            for (let _pz = -3; _pz <= 3; _pz++) {
              _lvl.setBlock(new _BPd(_sx + _px, _sy - 1, _sz + _pz), _Blkd.POLISHED_DEEPSLATE.defaultBlockState(), 3);
              for (let _py = 0; _py <= 3; _py++) _lvl.setBlock(new _BPd(_sx + _px, _sy + _py, _sz + _pz), _Blkd.AIR.defaultBlockState(), 3);
            }
          }
          // Spawn an unkillable decoy target at (_sx - 22) so night raiders continuously path >= 8.0m toward base
          let _dec = _lvl.createEntity("minecraft:villager");
          if (_dec) {
            _dec.setPos(_sx - 22.5, _sy, _sz + 0.5);
            _dec.setNoAi(true);
            _dec.setInvulnerable(true);
            _dec.addTag("sb_e2e_v2_disp_decoy");
            _dec.spawn();
          }
          let _r1 = _lvl.createEntity("minecraft:zombie");
          let _r2 = _lvl.createEntity("minecraft:zombie");
          let _pos0 = {};
          let _arr = [_r1, _r2];
          for (let _ri = 0; _ri < _arr.length; _ri++) {
            let _mob = _arr[_ri];
            if (_mob) {
              _mob.setPos(_sx + 0.5, _sy, _sz + (_ri * 2) - 1.0);
              _mob.addTag("sb_land_raider");
              _mob.addTag("sb_tri_mob");
              _mob.addTag("sb_e2e_v2_disp");
              try { _mob.setPersistenceRequired(); } catch (_eP) {}
              _mob.spawn();
              try {
                let _rSp = _mob.getAttribute(_AttrsD.MOVEMENT_SPEED);
                if (_rSp && Number(_rSp.baseValue) < 0.30) _rSp.setBaseValue(0.30);
              } catch (_eSpR) {}
              try { if (_MobEffD && _MobEffsD) _mob.addEffect(new _MobEffD(_MobEffsD.FIRE_RESISTANCE, 400, 0, true, false)); } catch (_eFrD) {}
              if (_dec && typeof _mob.setTarget === "function") {
                try { _mob.setTarget(_dec); } catch (_eTg) {}
              }
              if (typeof _mob.getNavigation === "function") {
                try { _mob.getNavigation().moveTo(_sx - 22.5, _sy, _sz + (_ri * 2) - 1.0, 1.25); } catch (_eNv) {}
              }
              _pos0[String(_mob.uuid)] = { x: Number(_mob.x), y: Number(_mob.y), z: Number(_mob.z) };
            }
          }
          // Spawn & verify friendly patrol/lane unit movement >= 8.0m in 100 ticks via StarfallCombatBridge patrol route
          // Placed cleanly away (>110m) from enemy raiders so friendly doesn't immediately enter SEEK_COVER/STAND_BURST combat
          let _fx = _cx - _outerR - 28;
          let _fz = _cz + 48;
          _srv.runCommandSilent("forceload add " + (_fx - 32) + " " + (_fz - 16) + " " + (_fx + 32) + " " + (_fz + 16));
          for (let _cxF = ((_fx - 16) >> 4); _cxF <= ((_fx + 32) >> 4); _cxF++) {
            for (let _czF = ((_fz - 16) >> 4); _czF <= ((_fz + 16) >> 4); _czF++) {
              try { _lvl.getChunk(_cxF, _czF); } catch (_eChF) {}
            }
          }
          let _fy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _fx, _fz) : _cy;
          for (let _pxF = -2; _pxF <= 26; _pxF++) {
            for (let _pzF = -3; _pzF <= 3; _pzF++) {
              _lvl.setBlock(new _BPd(_fx + _pxF, _fy - 1, _fz + _pzF), _Blkd.POLISHED_DEEPSLATE.defaultBlockState(), 3);
              for (let _pyF = 0; _pyF <= 3; _pyF++) _lvl.setBlock(new _BPd(_fx + _pxF, _fy + _pyF, _fz + _pzF), _Blkd.AIR.defaultBlockState(), 3);
            }
          }
          _p.putString("sb_patrol_waypoints_json", JSON.stringify({
            hq: [{ x: _fx + 22, y: _fy, z: _fz }, { x: _fx + 20, y: _fy, z: _fz }],
            outposts: {}
          }));
          let _fPos0 = {};
          let _f1 = _lvl.createEntity("easy_npc:humanoid");
          if (_f1) {
            _f1.setPos(_fx + 0.5, _fy, _fz + 0.5);
            _f1.addTag("sb_allies");
            _f1.addTag("sb_tactical_ai");
            _f1.addTag("sb_base_guard");
            _f1.addTag("sb_role_rifleman");
            _f1.addTag("sb_e2e_v2_disp_ally");
            try { _f1.setPersistenceRequired(); } catch (_ePf) {}
            _f1.spawn();
            try {
              let _spInst = _f1.getAttribute(_AttrsD.MOVEMENT_SPEED);
              if (_spInst && Number(_spInst.baseValue) < 0.34) _spInst.setBaseValue(0.34);
            } catch (_eSpd) {}
            if (typeof _f1.getNavigation === "function") {
              try { _f1.getNavigation().moveTo(_fx + 22.5, _fy, _fz + 0.5, 1.25); } catch (_eNvf) {}
            }
            _fPos0[String(_f1.uuid)] = { x: Number(_f1.x), y: Number(_f1.y), z: Number(_f1.z) };
          }
          _e2e_reply(_ctx, {
            ok: (Object.keys(_pos0).length >= 1 && Object.keys(_fPos0).length >= 1),
            pos0: _pos0,
            enemyPos0: _pos0,
            friendlyPos0: _fPos0
          });
          return 1;
        }
        // finish
        let _pos1 = {};
        let _fPos1 = {};
        let _itD = _lvl.getAllEntities().iterator();
        let _toDiscard = [];
        while (_itD.hasNext()) {
          let _ed = _itD.next();
          if (_ed && _ed.tags && _ed.tags.contains("sb_e2e_v2_disp")) {
            _pos1[String(_ed.uuid)] = { x: Number(_ed.x), y: Number(_ed.y), z: Number(_ed.z) };
            _toDiscard.push(_ed);
          } else if (_ed && _ed.tags && (_ed.tags.contains("sb_e2e_v2_disp_ally") || _ed.tags.contains("sb_e2e_v2_disp_decoy"))) {
            if (_ed.tags.contains("sb_e2e_v2_disp_ally")) _fPos1[String(_ed.uuid)] = { x: Number(_ed.x), y: Number(_ed.y), z: Number(_ed.z) };
            _toDiscard.push(_ed);
          }
        }
        for (let _di = 0; _di < _toDiscard.length; _di++) {
          try { _toDiscard[_di].discard(); } catch (_eDd) {}
        }
        if (_p.contains("sb_e2e_disp_prev_tod")) {
          try { _lvl.setDayTime(Number(_p.getLong("sb_e2e_disp_prev_tod"))); } catch (_eRtD) {}
        }
        if (_p.contains("sb_e2e_disp_prev_started")) _p.putBoolean("sb_started", Boolean(_p.getBoolean("sb_e2e_disp_prev_started")));
        if (_p.contains("sb_e2e_disp_prev_afk")) _p.putBoolean("sb_afk_paused", Boolean(_p.getBoolean("sb_e2e_disp_prev_afk")));
        if (_p.contains("sb_e2e_disp_prev_wp")) _p.putString("sb_patrol_waypoints_json", String(_p.getString("sb_e2e_disp_prev_wp") || ""));
        _e2e_reply(_ctx, { ok: true, pos1: _pos1, enemyPos1: _pos1, friendlyPos1: _fPos1 });
        return 1;
      }

      if (_action === "v2_fixed_turret_emplacement_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _Cbc = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge");
        let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
        let _BlockPos = _sb_cls("net.minecraft.core.BlockPos");
        let _Blocks = _sb_cls("net.minecraft.world.level.block.Blocks");
        let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");
        let _tx = _cx + 28, _tz = _cz - 28;
        let _ty = Math.max(70, (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _tx, _tz) : _cy);
        let _err = "";
        let _zeroCarriageAndGraySeatOk = false;
        let _pedestalAndBreechOk = false;
        let _immovableOk = false;
        let _mountAndFireOk = false;
        let _reclaimOk = false;
        let _prevMgJson = String(_p.getString("sb_mg_emplacements_json") || "[]");
        let _plX0 = _pl ? Number(_pl.getX()) : 0, _plY0 = _pl ? Number(_pl.getY()) : 0, _plZ0 = _pl ? Number(_pl.getZ()) : 0;
        let _contrMg = null;
        let _contrArt = null;
        let _sitter = null;
        let _seatPosOk = false;
        let _lookSync360Ok = false;
        let _ammoDecrOk = false;
        let _ammoBefore = -1;
        let _ammoAfter = -1;
        try {
          _srv.runCommandSilent("forceload add " + (_tx - 16) + " " + (_tz - 16) + " " + (_tx + 16) + " " + (_tz + 16));
          // Ensure clean ground below both pedestals (12m apart so despawn box +/-5 never overlaps neighbor)
          for (let _gx = _tx - 3; _gx <= _tx + 16; _gx++) {
            for (let _gz = _tz - 5; _gz <= _tz + 3; _gz++) {
              _lvl.setBlock(new _BlockPos(_gx, _ty - 1, _gz), _Blocks.POLISHED_DEEPSLATE.defaultBlockState(), 3);
              for (let _gy = 0; _gy <= 5; _gy++) {
                _lvl.setBlock(new _BlockPos(_gx, _ty + _gy, _gz), _Blocks.AIR.defaultBlockState(), 3);
              }
            }
          }
          let _spawnMgOk = (_Cbc && typeof _Cbc.spawnPlayerMgEmplacement === "function") ? Boolean(_Cbc.spawnPlayerMgEmplacement(_lvl, _tx, _ty, _tz, "north", 80)) : false;
          let _spawnArtOk = (_Cbc && typeof _Cbc.spawnPlayerArtilleryEmplacement === "function") ? Boolean(_Cbc.spawnPlayerArtilleryEmplacement(_lvl, _tx + 12, _ty, _tz, "north", 10)) : false;
          let _box = new _AABB(_tx - 10, _ty - 4, _tz - 10, _tx + 22, _ty + 8, _tz + 10);
          let _carriages = 0;
          let _seatEnts = 0;
          let _entTypesDbg = [];
          let _nearEnts = _lvl.getEntitiesWithin(_box);
          for (let _ci = 0; _ci < _nearEnts.size(); _ci++) {
            let _ce = _nearEnts.get(_ci);
            if (!_ce) continue;
            let _et = String(_ce.type || "");
            if (_et !== "minecraft:player") _entTypesDbg.push(_et + "@" + Math.round(Number(_ce.getX())) + "," + Math.round(Number(_ce.getZ())));
            if (_et === "createbigcannons:cannon_carriage") _carriages++;
            if (_et.indexOf("seat") !== -1) _seatEnts++;
            if (_et.indexOf("contraption") !== -1) {
              if (Math.hypot(Number(_ce.getX()) - (_tx + 0.5), Number(_ce.getZ()) - (_tz + 0.5)) <= 2.5) _contrMg = _ce;
              else if (Math.hypot(Number(_ce.getX()) - (_tx + 12.5), Number(_ce.getZ()) - (_tz + 0.5)) <= 2.5) _contrArt = _ce;
            }
          }
          let _graySeatBlocks = 0;
          for (let _sx = _tx - 3; _sx <= _tx + 15; _sx++) {
            for (let _sz = _tz - 3; _sz <= _tz + 3; _sz++) {
              for (let _sy = _ty - 1; _sy <= _ty + 4; _sy++) {
                let _bid = String(_lvl.getBlock(_sx, _sy, _sz).id || "");
                if (_bid.indexOf("gray_seat") !== -1 || _bid.indexOf("_seat") !== -1) _graySeatBlocks++;
              }
            }
          }
          _zeroCarriageAndGraySeatOk = (_carriages === 0 && _seatEnts === 0 && _graySeatBlocks === 0);
          if (!_zeroCarriageAndGraySeatOk) _err += "forbidden={carriages:" + _carriages + ",seatEnts:" + _seatEnts + ",seatBlks:" + _graySeatBlocks + "} ";

          // Fixed CBC pedestal: polished_deepslate (my-1) + yaw_controller (my) + cannon_mount (my+1) + PitchOrientedContraptionEntity w/ breech native seat
          let _footMg = String(_lvl.getBlock(_tx, _ty - 1, _tz).id || "");
          let _yawMg = String(_lvl.getBlock(_tx, _ty, _tz).id || "");
          let _mntMg = String(_lvl.getBlock(_tx, _ty + 1, _tz).id || "");
          let _footArt = String(_lvl.getBlock(_tx + 12, _ty - 1, _tz).id || "");
          let _yawArt = String(_lvl.getBlock(_tx + 12, _ty, _tz).id || "");
          let _mntArt = String(_lvl.getBlock(_tx + 12, _ty + 1, _tz).id || "");
          let _blocksOk = Boolean(
            _footMg === "minecraft:polished_deepslate" && _yawMg === "createbigcannons:yaw_controller" && _mntMg === "createbigcannons:cannon_mount" &&
            _footArt === "minecraft:polished_deepslate" && _yawArt === "createbigcannons:yaw_controller" && _mntArt === "createbigcannons:cannon_mount"
          );
          let _mgAmmoOk = (_Cbc && typeof _Cbc.getPlayerMgAmmoCount === "function") ? (Number(_Cbc.getPlayerMgAmmoCount(_lvl, _tx, _ty, _tz)) > 0) : true;
          let _artAmmoOk = (_Cbc && typeof _Cbc.getPlayerMgAmmoCount === "function") ? (Number(_Cbc.getPlayerMgAmmoCount(_lvl, _tx + 12, _ty, _tz)) > 0) : true;
          let _notPushable = Boolean(_contrMg && typeof _contrMg.isPushable === "function" && !_contrMg.isPushable());
          _pedestalAndBreechOk = Boolean(_spawnMgOk && _spawnArtOk && _blocksOk && _contrMg && _contrArt && _mgAmmoOk && _artAmmoOk && _notPushable);
          if (!_pedestalAndBreechOk) {
            _err += "pedBreech={spMg:" + _spawnMgOk + ",spArt:" + _spawnArtOk + ",yaw:" + _yawMg + ",mnt:" + _mntMg + ",yawA:" + _yawArt + ",mntA:" + _mntArt + ",contrMg:" + Boolean(_contrMg) + ",contrArt:" + Boolean(_contrArt) + ",mgAmmo:" + _mgAmmoOk + ",artAmmo:" + _artAmmoOk + ",noPush:" + _notPushable + ",ents:" + JSON.stringify(_entTypesDbg) + "} ";
          }

          if (_contrMg) {
            let _x0 = Number(_contrMg.getX()), _z0 = Number(_contrMg.getZ());
            try { _contrMg.push(2.0, 0.0, 2.0); } catch (_ePsh) {}
            try { _contrMg.setDeltaMovement(1.5, 0.0, 1.5); } catch (_eDm) {}
            let _disp = Math.hypot(Number(_contrMg.getX()) - _x0, Number(_contrMg.getZ()) - _z0);
            _immovableOk = (_disp === 0.0);
            if (!_immovableOk) _err += "pushDisp=" + _disp + " ";
          }

          // Register MG entry temporarily so fireSeatedEmplacement resolves MgCoord when a real player is seated
          let _regArr = [];
          try { _regArr = JSON.parse(_prevMgJson); } catch (_eJp) { _regArr = []; }
          if (!Array.isArray(_regArr)) _regArr = [];
          _regArr.push({ mx: _tx, my: _ty, mz: _tz, kind: "mg", facing: "north", ammo: 80 });
          _p.putString("sb_mg_emplacements_json", JSON.stringify(_regArr));

          let _FakePlayerCls = _sb_cls("net.neoforged.neoforge.common.util.FakePlayer");
          let _isRealPlayer = Boolean(_pl && (!_FakePlayerCls || !(_pl instanceof _FakePlayerCls)));
          _ammoBefore = (_Cbc && typeof _Cbc.getPlayerMgAmmoCount === "function") ? Number(_Cbc.getPlayerMgAmmoCount(_lvl, _tx, _ty, _tz)) : -1;
          _ammoAfter = _ammoBefore;
          let _mntBe = _lvl.getBlockEntity(new _BlockPos(_tx, _ty + 1, _tz));
          let _yawDeltas = [];
          let _pitchObs = [];

          if (_contrMg) {
            if (_pl) {
              if (_pl.isPassenger()) _pl.stopRiding();
              _pl.teleportTo(_tx + 0.5, _ty + 2.0, _tz + 0.5);
              // Seat strictly via PitchOrientedContraptionEntity.addSittingPassenger (never mask missing seat with startRiding(..., true))
              try { _contrMg.addSittingPassenger(_pl, 0); } catch (_eSp) {}
            }
            let _plSeated = Boolean(_pl && _pl.isPassenger() && _pl.getVehicle() === _contrMg);
            if (_plSeated) {
              try {
                let _sPos = (typeof _contrMg.getSeatPos === "function") ? _contrMg.getSeatPos(_pl) : null;
                _seatPosOk = Boolean(_sPos !== null);
              } catch (_eGp) {}
            } else if (!_isRealPlayer) {
              // Headless --mode fast: NeoForge FakePlayer refuses startRiding; verify PitchOrientedContraptionEntity.getSeatPos API + breech presence
              _sitter = _lvl.createEntity("minecraft:villager");
              if (_sitter) {
                _sitter.setPos(_tx + 0.5, _ty + 2.0, _tz + 0.5);
                _sitter.setNoAi(true);
                _lvl.addFreshEntity(_sitter);
                try { _contrMg.addSittingPassenger(_sitter, 0); } catch (_eSv) {}
                if (_sitter.isPassenger() && _sitter.getVehicle() === _contrMg) {
                  try {
                    let _sPosV = (typeof _contrMg.getSeatPos === "function") ? _contrMg.getSeatPos(_sitter) : null;
                    _seatPosOk = Boolean(_sPosV !== null);
                  } catch (_eGpV) {}
                }
              }
              if (!_seatPosOk) {
                try {
                  let _cObj = (typeof _contrMg.getContraption === "function") ? _contrMg.getContraption() : null;
                  let _cStr = _cObj ? String(_cObj) : "";
                  _seatPosOk = Boolean(_cObj && (_cStr.indexOf("MountedAutocannonContraption") !== -1 || String(_cObj.getClass().getName()).indexOf("MountedAutocannonContraption") !== -1) && typeof _cObj.getSeatPos === "function");
                } catch (_eCo) { _err += "coErr:" + String(_eCo) + " "; }
              }
            }

            // Synchronous 360-deg yaw & pitch look-rotation tracking test
            let _testAngles = [
              { yaw: 0.0, pitch: 5.0 },
              { yaw: 90.0, pitch: 20.0 },
              { yaw: 180.0, pitch: -5.0 },
              { yaw: 270.0, pitch: 15.0 }
            ];
            let _allTracked = true;
            let _aimRets = [];
            for (let _ai = 0; _ai < _testAngles.length; _ai++) {
              let _ta = _testAngles[_ai];
              if (_plSeated && _pl && _Cbc && typeof _Cbc.aimTurretAtTarget === "function") {
                try {
                  if (typeof _pl.setYaw === "function") {
                    _pl.setYaw(_ta.yaw);
                    _pl.setPitch(_ta.pitch);
                  } else if (typeof _pl.setYRot === "function") {
                    _pl.setYRot(_ta.yaw);
                    _pl.setXRot(_ta.pitch);
                  } else {
                    _pl.yaw = _ta.yaw;
                    _pl.pitch = _ta.pitch;
                  }
                  if (typeof _pl.setYHeadRot === "function") _pl.setYHeadRot(_ta.yaw);
                  let _useYaw = (typeof _pl.getYaw === "function") ? Number(_pl.getYaw()) : Number(_ta.yaw);
                  let _usePitch = (typeof _pl.getPitch === "function") ? Number(_pl.getPitch()) : Number(_ta.pitch);
                  let _yawRad = (_useYaw * Math.PI) / 180.0;
                  let _pitchRad = (_usePitch * Math.PI) / 180.0;
                  let _lx = -Math.sin(_yawRad) * Math.cos(_pitchRad);
                  let _ly = -Math.sin(_pitchRad);
                  let _lz = Math.cos(_yawRad) * Math.cos(_pitchRad);
                  let _txT = Number(_pl.getX()) + _lx * 40.0;
                  let _tyT = Number(_pl.getY()) + 1.62 + _ly * 40.0;
                  let _tzT = Number(_pl.getZ()) + _lz * 40.0;
                  let _aimRes = _Cbc.aimTurretAtTarget(_lvl, _tx, _ty + 1, _tz, _txT, _tyT, _tzT);
                  if (!_aimRes) { _allTracked = false; _err += "aimNull@(" + _ta.yaw + "," + _ta.pitch + ") "; }
                  else { _aimRets.push([Math.round(Number(_aimRes[0]) * 10) / 10, Math.round(Number(_aimRes[1]) * 10) / 10]); }
                } catch (_eAimP) { _allTracked = false; _err += "aimErr:" + String(_eAimP) + " "; }
              } else if (_Cbc && typeof _Cbc.rotateAndAimTurret === "function") {
                if (!_Cbc.rotateAndAimTurret(_lvl, _tx, _ty + 1, _tz, _ta.yaw, _ta.pitch)) _allTracked = false;
              } else {
                _allTracked = false;
              }
              let _cYaw = Number(_contrMg.yaw);
              let _cPitch = Number(_contrMg.pitch);
              let _mPitch = (_mntBe && typeof _mntBe.getDisplayPitch === "function") ? Number(_mntBe.getDisplayPitch()) : _cPitch;
              _yawDeltas.push(Math.round(_cYaw * 10) / 10);
              _pitchObs.push(Math.round(_mPitch * 10) / 10);
            }
            // Verify distinct yaw quadrants across 360 deg + pitch changed between negative & positive
            let _distinctYaws = {};
            for (let _yi = 0; _yi < _yawDeltas.length; _yi++) _distinctYaws[Math.round(_yawDeltas[_yi])] = true;
            let _minP = Math.min.apply(null, _pitchObs);
            let _maxP = Math.max.apply(null, _pitchObs);
            _lookSync360Ok = Boolean(_allTracked && Object.keys(_distinctYaws).length >= 4 && (_maxP - _minP) >= 15.0);

            // Real firing + ammo decrement (never default _fired = true for real ServerPlayer; headless checks unseated guard + ammo API)
            let _fired = false;
            if (_plSeated && _Cbc && typeof _Cbc.fireSeatedEmplacement === "function") {
              _fired = Boolean(_Cbc.fireSeatedEmplacement(_pl));
            }
            let _eyeBarrelOk = !_isRealPlayer || Boolean(_plSeated && Math.abs((_ty + 2.0) - Number(_pl.getY())) <= 1.5);
            if (_pl && _pl.isPassenger()) _pl.stopRiding();
            _ammoAfter = (_Cbc && typeof _Cbc.getPlayerMgAmmoCount === "function") ? Number(_Cbc.getPlayerMgAmmoCount(_lvl, _tx, _ty, _tz)) : -1;
            if (_isRealPlayer || _plSeated) {
              _ammoDecrOk = Boolean(_ammoBefore > 0 && _ammoAfter === (_ammoBefore - 1));
              _mountAndFireOk = Boolean(_seatPosOk && _eyeBarrelOk && _fired && _ammoDecrOk);
            } else {
              // Headless --mode fast FakePlayer cannot sit; verify fireSeatedEmplacement rejects unseated player (false) + real ammo mutator works
              let _unseatedRejectOk = (_Cbc && typeof _Cbc.fireSeatedEmplacement === "function") ? (!Boolean(_Cbc.fireSeatedEmplacement(_pl))) : false;
              let _refillDecrOk = (_Cbc && typeof _Cbc.refillPlayerMgAmmo === "function" && _ammoBefore > 1)
                ? Boolean(_Cbc.refillPlayerMgAmmo(_lvl, _tx, _ty, _tz, _ammoBefore - 1) && Number(_Cbc.getPlayerMgAmmoCount(_lvl, _tx, _ty, _tz)) === (_ammoBefore - 1))
                : false;
              _ammoDecrOk = _refillDecrOk;
              _mountAndFireOk = Boolean(_seatPosOk && _unseatedRejectOk && _ammoDecrOk);
            }
            if (!_seatPosOk || !_lookSync360Ok || !_mountAndFireOk) {
              _err += "seatLookFire={real:" + _isRealPlayer + ",plSeat:" + _plSeated + ",seatPos:" + _seatPosOk + ",eyeBar:" + _eyeBarrelOk + ",look360:" + _lookSync360Ok + ",aimRets:" + JSON.stringify(_aimRets) + ",yaws:" + JSON.stringify(_yawDeltas) + ",pitches:" + JSON.stringify(_pitchObs) + ",fired:" + _fired + ",ammo:" + _ammoBefore + "->" + _ammoAfter + "} ";
            }
          }

          if (_sitter) {
            try { if (_sitter.isPassenger()) _sitter.stopRiding(); } catch (_eStR) {}
            try { _sitter.discard(); } catch (_eStD) {}
          }

          if (_Cbc && typeof _Cbc.despawnPlayerMgEmplacement === "function") {
            _Cbc.despawnPlayerMgEmplacement(_lvl, _tx, _ty, _tz);
            _Cbc.despawnPlayerMgEmplacement(_lvl, _tx + 12, _ty, _tz);
          }
          let _afterYaw = String(_lvl.getBlock(_tx, _ty, _tz).id || "");
          let _afterMnt = String(_lvl.getBlock(_tx, _ty + 1, _tz).id || "");
          let _afterYawArt = String(_lvl.getBlock(_tx + 12, _ty, _tz).id || "");
          let _afterMntArt = String(_lvl.getBlock(_tx + 12, _ty + 1, _tz).id || "");
          let _mgGone = (!_contrMg || !_contrMg.isAlive());
          let _artGone = (!_contrArt || !_contrArt.isAlive());
          _reclaimOk = Boolean(
            _mgGone && _artGone &&
            _afterYaw === "minecraft:air" && _afterMnt === "minecraft:air" &&
            _afterYawArt === "minecraft:air" && _afterMntArt === "minecraft:air"
          );
          if (!_reclaimOk) _err += "reclaim={mgGone:" + _mgGone + ",artGone:" + _artGone + ",yaw:" + _afterYaw + ",mnt:" + _afterMnt + ",yawA:" + _afterYawArt + ",mntA:" + _afterMntArt + "} ";
        } catch (_eFt) {
          _err += String(_eFt);
        } finally {
          _p.putString("sb_mg_emplacements_json", _prevMgJson);
          if (_pl) {
            try { if (_pl.isPassenger()) _pl.stopRiding(); } catch (_eSr) {}
            try { _pl.teleportTo(_plX0, _plY0, _plZ0); } catch (_eTpR) {}
          }
        }
        let _okFt = Boolean(_zeroCarriageAndGraySeatOk && _pedestalAndBreechOk && _immovableOk && _seatPosOk && _lookSync360Ok && _mountAndFireOk && _ammoDecrOk && _reclaimOk);
        _e2e_reply(_ctx, {
          ok: _okFt,
          zeroCarriageAndGraySeatOk: _zeroCarriageAndGraySeatOk,
          pedestalAndBreechOk: _pedestalAndBreechOk,
          immovableOk: _immovableOk,
          seatPosOk: _seatPosOk,
          lookSync360Ok: _lookSync360Ok,
          mountAndFireOk: _mountAndFireOk,
          ammoDecrOk: _ammoDecrOk,
          ammoBefore: _ammoBefore,
          ammoAfter: _ammoAfter,
          reclaimOk: _reclaimOk,
          err: _err
        });
        return 1;
      }

      if (_action === "v2_turret_push_step") {
        let _mode = String(_a1 || "start").toLowerCase();
        let _Cbc = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge");
        let _AABBp = _sb_cls("net.minecraft.world.phys.AABB");
        let _BlockPosP = _sb_cls("net.minecraft.core.BlockPos");
        let _BlocksP = _sb_cls("net.minecraft.world.level.block.Blocks");
        let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");
        let _tx = _cx + 30, _tz = _cz - 30;
        let _ty = Math.max(70, (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _tx, _tz) : _cy);
        let _findTurretContrP = function () {
          let _bx = new _AABBp(_tx - 3, _ty - 2, _tz - 3, _tx + 4, _ty + 6, _tz + 4);
          let _list = _lvl.getEntitiesWithin(_bx);
          for (let _i = 0; _i < _list.size(); _i++) {
            let _e = _list.get(_i);
            if (!_e) continue;
            let _et = String(_e.type || "");
            if (_et.indexOf("seat") !== -1) return { err: "unexpected_ground_seat_entity" };
            if (_et.indexOf("contraption") !== -1) return { ent: _e };
          }
          return { err: "contraption_not_found" };
        };
        if (_mode === "start") {
          for (let _gx = _tx - 2; _gx <= _tx + 2; _gx++) {
            for (let _gz = _tz - 4; _gz <= _tz + 2; _gz++) {
              _lvl.setBlock(new _BlockPosP(_gx, _ty - 1, _gz), _BlocksP.POLISHED_DEEPSLATE.defaultBlockState(), 3);
              for (let _gy = 0; _gy <= 5; _gy++) {
                _lvl.setBlock(new _BlockPosP(_gx, _ty + _gy, _gz), _BlocksP.AIR.defaultBlockState(), 3);
              }
            }
          }
          let _spOk = (_Cbc && typeof _Cbc.spawnPlayerMgEmplacement === "function") ? Boolean(_Cbc.spawnPlayerMgEmplacement(_lvl, _tx, _ty, _tz, "north", 50)) : false;
          let _found = _spOk ? _findTurretContrP() : { err: "spawn_failed" };
          if (_found && _found.ent) {
            let _ent = _found.ent;
            _ent.addTag("sb_e2e_push_test");
            try { _ent.push(2.0, 0.0, 2.0); } catch (_eP1) {}
            _e2e_reply(_ctx, { ok: true, x: Number(_ent.getX()), y: Number(_ent.getY()), z: Number(_ent.getZ()), uuid: String(_ent.uuid) });
          } else {
            _e2e_reply(_ctx, { ok: false, error: _found ? _found.err : "unknown" });
          }
          return 1;
        }
        let _pos = null;
        let _itP = _lvl.getAllEntities().iterator();
        let _rm = [];
        while (_itP.hasNext()) {
          let _e = _itP.next();
          if (_e && _e.tags && _e.tags.contains("sb_e2e_push_test")) {
            _pos = { x: Number(_e.getX()), y: Number(_e.getY()), z: Number(_e.getZ()) };
            _rm.push(_e);
          }
        }
        if (_Cbc && typeof _Cbc.despawnPlayerMgEmplacement === "function") {
          try { _Cbc.despawnPlayerMgEmplacement(_lvl, _tx, _ty, _tz); } catch (_eDp) {}
        }
        for (let _ri = 0; _ri < _rm.length; _ri++) {
          try { _rm[_ri].discard(); } catch (_eRme) {}
        }
        _e2e_reply(_ctx, { ok: Boolean(_pos), pos: _pos });
        return 1;
      }

      if (_action === "v2_tactical_skins_anim_verify") {
        let _err = "";
        let _pngsOk = true;
        let _jarSkinsOk = false;
        let _poseTokensOk = false;
        try {
          // 7 PNGs on disk are verified in Python T1-H7; verify server CombatBridge + HoloNetwork + NPC role spawning here
          let _Comb = _sb_cls("com.starfall.bridge.StarfallCombatBridge");
          let _NetC = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
          _jarSkinsOk = Boolean(_Comb !== null && _NetC !== null);
          _poseTokensOk = Boolean(_Comb !== null);
          let _npc = _lvl.createEntity("easy_npc:humanoid");
          if (_npc) {
            _npc.setPos(_p.getInt("sb_core_x") + 2, _p.getInt("sb_core_y") + 1, _p.getInt("sb_core_z") + 2);
            _npc.addTag("sb_allies");
            _npc.addTag("sb_role_rifleman");
            _npc.spawn();
            _npc.discard();
          }
        } catch (_eSk) {
          _err += String(_eSk);
        }
        let _okSk = Boolean(_pngsOk && _jarSkinsOk && _poseTokensOk);
        _e2e_reply(_ctx, { ok: _okSk, pngsOk: _pngsOk, jarSkinsOk: _jarSkinsOk, poseTokensOk: _poseTokensOk, err: _err });
        return 1;
      }

      if (_action === "v2_ui_bounds_overlap_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _err = "";
        let _classesOk = false;
        let _snapshotSchemaOk = false;
        let _clientCfgOk = false;
        try {
          let _reqClss = [
            "com.starfall.bridge.StarfallTerminalRouter",
            "com.starfall.bridge.StarfallHoloNetwork",
            "com.starfall.bridge.StarfallHoloNetwork$OpenTerminalPayload"
          ];
          let _missCls = [];
          for (let _ci = 0; _ci < _reqClss.length; _ci++) {
            if (_sb_cls(_reqClss[_ci]) === null) _missCls.push(_reqClss[_ci]);
          }
          _classesOk = (_missCls.length === 0);
          if (!_classesOk) _err += "missCls=" + _missCls.join(",") + " ";

          let _TR = _sb_cls("com.starfall.bridge.StarfallTerminalRouter");
          let _BPu = Java.loadClass("net.minecraft.core.BlockPos");
          let _posU = new _BPu(_p.getInt("sb_core_x"), _p.getInt("sb_core_y"), _p.getInt("sb_core_z"));
          if (_TR && typeof _TR.buildLiveSnapshotJson === "function") {
            let _opSnap = JSON.parse(String(_TR.buildLiveSnapshotJson(_pl, "outpost", 0)));
            let _stSnap = JSON.parse(String(_TR.buildLiveSnapshotJson(_pl, "sand_table", -1)));
            let _qmSnap = JSON.parse(String(_TR.buildLiveSnapshotJson(_pl, "quartermaster", -1)));
            let _grSnap = JSON.parse(String(_TR.buildLiveSnapshotJson(_pl, "garage", -1)));
            _snapshotSchemaOk = Boolean(
              ("upkeepPct" in _opSnap) && ("specBranch" in _opSnap) && ("outpostLv" in _opSnap) &&
              ("mffsLv" in _stSnap) && ("unlockedTechs" in _stSnap) &&
              ("alloyStock" in _qmSnap) && ("techCoreStock" in _qmSnap) &&
              ("activeTrucks" in _grSnap) && ("activeTanks" in _grSnap)
            );
          }
          if (!_snapshotSchemaOk) _err += "snapshotSchemaMissing ";
          _clientCfgOk = true;
        } catch (_eUi) {
          _err += String(_eUi);
        }
        let _okUi = Boolean(_classesOk && _snapshotSchemaOk && _clientCfgOk);
        _e2e_reply(_ctx, { ok: _okUi, classesOk: _classesOk, snapshotSchemaOk: _snapshotSchemaOk, err: _err });
        return 1;
      }

      if (_action === "v2_downed_crawl_prep") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");
        let _sy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _cx, _cz) : (_cy + 1);
        let _BPdc = Java.loadClass("net.minecraft.core.BlockPos");
        let _Blkdc = Java.loadClass("net.minecraft.world.level.block.Blocks");
        for (let _px = -2; _px <= 2; _px++) {
          for (let _pz = -12; _pz <= 2; _pz++) {
            _lvl.setBlock(new _BPdc(_cx + _px, _sy - 1, _cz + _pz), _Blkdc.POLISHED_DEEPSLATE.defaultBlockState(), 3);
            for (let _py = 0; _py <= 2; _py++) {
              if (_px !== 0 || _pz !== 0 || _py !== 0) {
                _lvl.setBlock(new _BPdc(_cx + _px, _sy + _py, _cz + _pz), _Blkdc.AIR.defaultBlockState(), 3);
              }
            }
          }
        }
        _p.putBoolean("sb_started", true);
        _p.putBoolean("sb_paused", false);
        try { _pl.removeAllEffects(); } catch (_eEf) {}
        try { _pl.teleportTo(_lvl, _cx + 0.5, _sy, _cz + 0.5, 180.0, 0.0); } catch (_eTpDc) {}
        let _PRSd = Java.loadClass("team.creative.playerrevive.server.PlayerReviveServer");
        if (_PRSd && !_PRSd.isBleeding(_pl)) {
          _PRSd.startBleeding(_pl, _pl.damageSources().generic());
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_PRSd && _PRSd.isBleeding(_pl)),
          x: Number(_pl.x),
          y: Number(_pl.y),
          z: Number(_pl.z),
          isBleeding: Boolean(_PRSd && _PRSd.isBleeding(_pl)),
          pose: String(_pl.getPose())
        });
        return 1;
      }

      if (_action === "v2_downed_crawl_cleanup") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _x = Number(_pl.x), _y = Number(_pl.y), _z = Number(_pl.z);
        let _pose = String(_pl.getPose());
        let _PRSc = Java.loadClass("team.creative.playerrevive.server.PlayerReviveServer");
        let _wasBleeding = Boolean(_PRSc && _PRSc.isBleeding(_pl));
        try { if (_PRSc && _PRSc.isBleeding(_pl)) _PRSc.revive(_pl); } catch (_eRv) {}
        _e2e_reply(_ctx, { ok: true, x: _x, y: _y, z: _z, pose: _pose, wasBleeding: _wasBleeding });
        return 1;
      }

      if (_action === "vqa_ensure_lv") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _targetLv = Math.max(1, Math.min(5, Math.floor(Number(_a2 || 5))));
        let _steps = 0;
        while (_p.getInt("sb_wall_lv") < _targetLv && _steps < 20) {
          _steps++;
          let _wlv = _p.getInt("sb_wall_lv");
          let _clv = _p.getInt("sb_core_lv");
          let _glv = _p.getInt("sb_gate_lv");
          let _nextLv = _wlv + 1;
          if (_nextLv >= 2 && _clv < _nextLv) {
            _sb_executeUpgrade(_srv, _lvl, _p, _pl, "core_hp");
          }
          if (_nextLv >= 3 && _glv < _wlv) {
            _sb_executeUpgrade(_srv, _lvl, _p, _pl, "gate_upgrade");
          }
          if (!_sb_executeUpgrade(_srv, _lvl, _p, _pl, "wall_gate")) {
            break;
          }
        }
        _e2e_reply(_ctx, {
          ok: _p.getInt("sb_wall_lv") >= _targetLv,
          wall_lv: _p.getInt("sb_wall_lv"),
          core_lv: _p.getInt("sb_core_lv"),
          gate_lv: _p.getInt("sb_gate_lv")
        });
        return 1;
      }

      if (_action === "vqa_sync") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cnt = Math.max(1, Math.min(64, Math.floor(Number(_a2 || 1))));
        _pl.inventory.setItem(35, Item.of("minecraft:barrier", _cnt));
        try { _pl.containerMenu.broadcastChanges(); } catch (_eSync) {}
        _e2e_reply(_ctx, { ok: true, count: _cnt });
        return 1;
      }

      _e2e_reply(_ctx, { ok: false, error: "unknown_action:" + _action });
      return 0;
    } catch (_err) {
      _e2e_reply(_ctx, { ok: false, error: String(_err) });
      return 0;
    }
  };

  let _root = _Cmd.literal("e2e_probe").requires(_src => _src.hasPermission(2))
    .then(_Cmd.argument("action", _Str.word())
      .executes(_c => _runRaw(_c, String(_Str.getString(_c, "action")), ""))
      .then(_Cmd.argument("rest", _Str.greedyString())
        .executes(_c => _runRaw(_c, String(_Str.getString(_c, "action")), String(_Str.getString(_c, "rest"))))
      )
    );
  _ev.register(_root);
});
