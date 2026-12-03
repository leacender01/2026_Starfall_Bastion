"""Ephemeral opaque-box KubeJS server & client probe script generator (used ONLY in _tmp_server & temporary Prism runs)."""

from __future__ import annotations

import json
import time
from typing import Any, Optional

from safety import is_file, read_json_utf8
from server_manager import IsolatedServerManager

PROBE_SRV_FILENAME = "_e2e_probe_srv.js"
PROBE_CLI_FILENAME = "_e2e_probe_cli.js"


def build_server_probe_js() -> str:
    """Return ephemeral server_scripts/_e2e_probe_srv.js calling genuine game APIs."""
    return r"""// Ephemeral E2E probe driver (deployed ONLY in tests_e2e/_tmp_server)
let _e2e_fakePlayers = {};

function _e2e_reply(_ctx, _obj) {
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
        _e2e_reply(_ctx, { ok: true, name: String(_fp.scoreboardName), x: Number(_fp.x), y: Number(_fp.y), z: Number(_fp.z) });
        return 1;
      }

      if (_action === "set_test_players") {
        let _cnt = Math.max(0, Math.floor(Number(_a1 || 0)));
        _p.putInt("sb_test_player_count", _cnt);
        _e2e_reply(_ctx, { ok: true, sb_test_player_count: _cnt });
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

        // Test SE helipad vehicle auto-repair
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _repBefore = _p.getInt("sb_helipad_repairs");
        let _vehBefore = -1;
        let _vehAfter = -1;
        let _vehType = "";
        try {
          let _veh = _lvl.createEntity("superbwarfare:lav_150");
          if (_veh) {
            _vehType = String(_veh.type || "");
            _veh.setPosition(_cx + 14.5, _cy + 1.0, _cz + 35.5);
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
            _armType === "armored_push" &&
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
              ? _sb_spawnLaneUnit(_srv, _lvl, "recruits:recruit_shieldman", _opE.x + 2 + _gi, _oyE + 1, _opE.z + 2, true, "§a[測試前鋒]", _opE.lane, _p, null)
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
        let _hasPlates = (_qmJoined.indexOf("superbwarfare:armor_plate") !== -1 && _qmJoined.indexOf("minecraft:ladder") !== -1);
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
            _turInfOk = Boolean(_tur.hasInfiniteAmmo());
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
            let _rec = _lvl.createEntity("recruits:recruit");
            if (_rec) {
              _rec.setPosition(_cx + 6.5, _cy + 1.0, _cz + 6.5);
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
        let _endlessOk = false;
        let _ejectOk = false;
        let _barrageOk = false;
        let _digestOk = false;
        let _err48 = "";
        try {
          // 1. Endless Blood Moon & Overlord Overdrive
          if (typeof _sb_cmdEndless === "function") {
            let _prevEm = _p.getBoolean("sb_endless_mode");
            let _prevBm = _p.getBoolean("sb_bloodmoon_force");
            let _prevEw = _p.getInt("sb_endless_wave");
            let _prevEbw = _p.getInt("sb_endless_best_wave");
            let _enOn = _sb_cmdEndless(_srv, _lvl, _p, _pl, "enable");
            let _enOff = _sb_cmdEndless(_srv, _lvl, _p, _pl, "disable");
            _endlessOk = Boolean(_enOn && _enOn.ok && _enOn.enabled && _enOn.wave >= 1 && _enOff && _enOff.ok && !_enOff.enabled && !_p.getBoolean("sb_endless_mode"));
            _p.putBoolean("sb_endless_mode", _prevEm);
            _p.putBoolean("sb_bloodmoon_force", _prevBm);
            _p.putInt("sb_endless_wave", _prevEw);
            _p.putInt("sb_endless_best_wave", _prevEbw);
          }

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
          if (typeof _sb_computeCommanderDigest === "function") {
            let _dRes = _sb_computeCommanderDigest(_p);
            let _rk = String(_p.getString("sb_commander_rank") || "");
            _digestOk = Boolean(_dRes && typeof _dRes.score === "number" && _dRes.score >= 0 && _rk.length > 0 && _rk === _dRes.rank);
          }
        } catch (_e48) {
          _err48 = String(_e48);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_endlessOk && _ejectOk && _barrageOk && _digestOk),
          endlessOk: _endlessOk,
          ejectOk: _ejectOk,
          barrageOk: _barrageOk,
          digestOk: _digestOk,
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
        let _redirectorOk = false;
        let _medevacOk = false;
        let _dividendOk = false;
        let _mineRearmOk = false;
        let _err50 = "";
        try {
          // 1. Weather Shield Lightning Redirector
          if (typeof _sb_cmdRedirector === "function") {
            let _prevRedCd = _p.getInt("sb_redirector_cd_tick");
            let _prevRedPulses = _p.getInt("sb_redirector_pulses");
            let _prevRedHits = _p.getInt("sb_redirector_hits");
            _p.putInt("sb_redirector_cd_tick", 0);
            let _redRes = _sb_cmdRedirector(_srv, _lvl, _p, _pl, "force");
            _redirectorOk = Boolean(_redRes && _redRes.ok && _p.getInt("sb_redirector_pulses") === _prevRedPulses + 1);
            _p.putInt("sb_redirector_cd_tick", _prevRedCd);
            _p.putInt("sb_redirector_pulses", _prevRedPulses);
            _p.putInt("sb_redirector_hits", _prevRedHits);
          }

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
            _dividendOk = Boolean(
              _divRes &&
                _divRes.ok &&
                (_balAfterDiv - _balBeforeDiv) >= 20 &&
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
          ok: Boolean(_redirectorOk && _medevacOk && _dividendOk && _mineRearmOk),
          redirectorOk: _redirectorOk,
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
        let _logisticsOk = false;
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
          if (typeof _sb_cmdLogistics === "function") {
            let _prevLg = _p.getInt("sb_logistics_checks");
            let _lgRes = _sb_cmdLogistics(_srv, _lvl, _p, _pl);
            _logisticsOk = Boolean(_lgRes && _lgRes.ok && _p.getInt("sb_logistics_checks") === _prevLg + 1);
            _p.putInt("sb_logistics_checks", _prevLg);
          }
        } catch (_e52) {
          _err52 = String(_e52);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_relayOk && _overclockOk && _bunkerOk && _logisticsOk),
          relayOk: _relayOk,
          overclockOk: _overclockOk,
          bunkerOk: _bunkerOk,
          logisticsOk: _logisticsOk,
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
        let _auditOk = false;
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
          if (typeof _sb_cmdAudit === "function") {
            let _prevAuChk = _p.getInt("sb_audit_checks");
            let _auRes = _sb_cmdAudit(_srv, _lvl, _p, _pl);
            _auditOk = Boolean(_auRes && _auRes.ok && _auRes.score >= 0 && _auRes.score <= 100 && _p.getInt("sb_audit_score") === _auRes.score && _p.getInt("sb_audit_checks") === _prevAuChk + 1);
            _p.putInt("sb_audit_checks", _prevAuChk);
          }
        } catch (_e53) {
          _err53 = String(_e53);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_decoyOk && _gridSurgeOk && _armorDropOk && _auditOk),
          decoyOk: _decoyOk,
          gridSurgeOk: _gridSurgeOk,
          armorDropOk: _armorDropOk,
          auditOk: _auditOk,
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
        let _hubOk = false;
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
          if (typeof _sb_cmdHub === "function") {
            let _prevHv = _p.getInt("sb_hub_views");
            let _hvRes = _sb_cmdHub(_srv, _lvl, _p, _pl);
            _hubOk = Boolean(_hvRes && _hvRes.ok && _p.getInt("sb_hub_views") === _prevHv + 1);
            _p.putInt("sb_hub_views", _prevHv);
          }
        } catch (_e54) {
          _err54 = String(_e54);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_salvoOk && _airliftOk && _illumOk && _hubOk),
          salvoOk: _salvoOk,
          airliftOk: _airliftOk,
          illumOk: _illumOk,
          hubOk: _hubOk,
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
        let _alertOk = false;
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
          if (typeof _sb_cmdAlertCheck === "function") {
            let _prevAlChk = _p.getInt("sb_alert_checks");
            let _prevFlagsCnt = _p.getInt("sb_alert_flags_count");
            let _alRes = _sb_cmdAlertCheck(_srv, _lvl, _p, _pl);
            _alertOk = Boolean(_alRes && _alRes.ok && Array.isArray(_alRes.flags) && _p.getInt("sb_alert_flags_count") === _alRes.flags.length && _p.getInt("sb_alert_checks") === _prevAlChk + 1);
            _p.putInt("sb_alert_checks", _prevAlChk);
            _p.putInt("sb_alert_flags_count", _prevFlagsCnt);
          }
        } catch (_e55) {
          _err55 = String(_e55);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_masonryOk && _empDomeOk && _hasteCmdOk && _alertOk),
          masonryOk: _masonryOk,
          empDomeOk: _empDomeOk,
          hasteCmdOk: _hasteCmdOk,
          alertOk: _alertOk,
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
        let _macroOk = false;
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
          if (typeof _sb_cmdMacro === "function") {
            let _prevMcLast = _p.contains("sb_macro_last") ? String(_p.getString("sb_macro_last")) : "";
            let _prevMcUses = _p.getInt("sb_macro_uses");
            let _mcRes = _sb_cmdMacro(_srv, _lvl, _p, _pl, "defense", true);
            _macroOk = Boolean(_mcRes && _mcRes.ok && _mcRes.executedCount >= 2 && String(_p.getString("sb_macro_last")) === "defense" && _p.getInt("sb_macro_uses") === _prevMcUses + 1);
            _p.putString("sb_macro_last", _prevMcLast);
            _p.putInt("sb_macro_uses", _prevMcUses);
          }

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
          ok: Boolean(_lastStandOk && _macroOk && _morningOk && _autoAegisOk),
          lastStandOk: _lastStandOk,
          macroOk: _macroOk,
          morningOk: _morningOk,
          autoAegisOk: _autoAegisOk,
          err: _err57
        });
        return 1;
      }

      if (_action === "v056_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _upkeepOk = false;
        let _beaconOk = false;
        let _warchestOk = false;
        let _weakpointOk = false;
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

          if (typeof _sb_cmdBeacon === "function") {
            let _prevBu = Number(_p.getInt("sb_beacon_uses"));
            let _prevBc = Number(_p.getInt("sb_beacon_cd_tick"));
            let _resB = _sb_cmdBeacon(_srv, _lvl, _p, _pl, "force");
            _beaconOk = Boolean(
              _resB && _resB.ok &&
              Number(_p.getInt("sb_beacon_uses")) === (_prevBu + 1) &&
              Number(_p.getInt("sb_beacon_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_beacon_uses", _prevBu);
            _p.putInt("sb_beacon_cd_tick", _prevBc);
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

          if (typeof _sb_cmdWeakpoint === "function") {
            let _prevWl = String(_p.getString("sb_weakpoint_last"));
            let _prevWs = Number(_p.getInt("sb_weakpoint_scans"));
            let _prevGe = Number(_p.getInt("sb_gate_hp_east"));
            _p.putInt("sb_gate_hp_east", 12);
            let _rWp = _sb_cmdWeakpoint(_srv, _p, _pl);
            _weakpointOk = Boolean(
              _rWp && _rWp.ok &&
              _rWp.target === "gate_east" &&
              Number(_p.getInt("sb_weakpoint_scans")) === (_prevWs + 1)
            );
            _p.putString("sb_weakpoint_last", _prevWl);
            _p.putInt("sb_weakpoint_scans", _prevWs);
            _p.putInt("sb_gate_hp_east", _prevGe);
          }
        } catch (_e562) {
          _err562 = String(_e562);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_upkeepOk && _beaconOk && _warchestOk && _weakpointOk),
          upkeepOk: _upkeepOk,
          beaconOk: _beaconOk,
          warchestOk: _warchestOk,
          weakpointOk: _weakpointOk,
          err: _err562
        });
        return 1;
      }

      if (_action === "v056_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _volleyOk = false;
        let _rallyOk = false;
        let _rationOk = false;
        let _ratingOk = false;
        let _err563 = "";
        try {
          if (typeof _sb_cmdVolley === "function") {
            let _prevVu = Number(_p.getInt("sb_volley_uses"));
            let _prevVc = Number(_p.getInt("sb_volley_cd_tick"));
            let _prevVh = Number(_p.getInt("sb_volley_hits"));
            let _resV = _sb_cmdVolley(_srv, _lvl, _p, _pl, "force");
            _volleyOk = Boolean(
              _resV && _resV.ok &&
              Number(_p.getInt("sb_volley_uses")) === (_prevVu + 1) &&
              Number(_p.getInt("sb_volley_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_volley_uses", _prevVu);
            _p.putInt("sb_volley_cd_tick", _prevVc);
            _p.putInt("sb_volley_hits", _prevVh);
          }

          if (typeof _sb_cmdRally === "function") {
            let _prevRu = Number(_p.getInt("sb_rally_uses"));
            let _prevRc = Number(_p.getInt("sb_rally_cd_tick"));
            let _resR = _sb_cmdRally(_srv, _lvl, _p, _pl, "force");
            _rallyOk = Boolean(
              _resR && _resR.ok &&
              Number(_p.getInt("sb_rally_uses")) === (_prevRu + 1) &&
              Number(_p.getInt("sb_rally_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_rally_uses", _prevRu);
            _p.putInt("sb_rally_cd_tick", _prevRc);
          }

          if (typeof _sb_cmdRation === "function") {
            let _prevRd = Number(_p.getInt("sb_ration_last_day"));
            let _prevRcl = Number(_p.getInt("sb_ration_claims"));
            _p.putInt("sb_ration_last_day", -1);
            let _r1 = _sb_cmdRation(_srv, _lvl, _p, _pl, "claim");
            let _r2 = _sb_cmdRation(_srv, _lvl, _p, _pl, "claim");
            _rationOk = Boolean(
              _r1 && _r1.ok &&
              _r2 && (_r2.ok === false) &&
              Number(_p.getInt("sb_ration_claims")) === (_prevRcl + 1)
            );
            _p.putInt("sb_ration_last_day", _prevRd);
            _p.putInt("sb_ration_claims", _prevRcl);
          }

          if (typeof _sb_cmdRating === "function") {
            let _prevRs = Number(_p.getInt("sb_rating_last_score"));
            let _prevRch = Number(_p.getInt("sb_rating_checks"));
            let _rRt = _sb_cmdRating(_srv, _p, _pl);
            _ratingOk = Boolean(
              _rRt && _rRt.ok &&
              _rRt.score >= 0 && _rRt.score <= 100 &&
              Number(_p.getInt("sb_rating_checks")) === (_prevRch + 1)
            );
            _p.putInt("sb_rating_last_score", _prevRs);
            _p.putInt("sb_rating_checks", _prevRch);
          }
        } catch (_e563) {
          _err563 = String(_e563);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_volleyOk && _rallyOk && _rationOk && _ratingOk),
          volleyOk: _volleyOk,
          rallyOk: _rallyOk,
          rationOk: _rationOk,
          ratingOk: _ratingOk,
          err: _err563
        });
        return 1;
      }

      if (_action === "v057_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bossCueOk = false;
        let _dispatchOk = false;
        let _warroomOk = false;
        let _overpulseOk = false;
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

          if (typeof _sb_cmdWarroom === "function") {
            let _prevWv = Number(_p.getInt("sb_warroom_views"));
            let _resWr = _sb_cmdWarroom(_srv, _p, _pl);
            _warroomOk = Boolean(
              _resWr && _resWr.ok &&
              Number(_p.getInt("sb_warroom_views")) === (_prevWv + 1)
            );
            _p.putInt("sb_warroom_views", _prevWv);
          }

          if (typeof _sb_cmdOverpulse === "function") {
            let _prevOu = Number(_p.getInt("sb_overpulse_uses"));
            let _prevOc = Number(_p.getInt("sb_overpulse_cd_tick"));
            let _resOp = _sb_cmdOverpulse(_srv, _lvl, _p, _pl, "force");
            _overpulseOk = Boolean(
              _resOp && _resOp.ok &&
              Number(_p.getInt("sb_overpulse_uses")) === (_prevOu + 1) &&
              Number(_p.getInt("sb_overpulse_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_overpulse_uses", _prevOu);
            _p.putInt("sb_overpulse_cd_tick", _prevOc);
          }
        } catch (_e570) {
          _err570 = String(_e570);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_bossCueOk && _dispatchOk && _warroomOk && _overpulseOk),
          bossCueOk: _bossCueOk,
          dispatchOk: _dispatchOk,
          warroomOk: _warroomOk,
          overpulseOk: _overpulseOk,
          err: _err570
        });
        return 1;
      }

      if (_action === "v057_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _markOk = false;
        let _bulkheadOk = false;
        let _salvageOk = false;
        let _forecastOk = false;
        let _err571 = "";
        try {
          if (typeof _sb_cmdMarkTarget === "function") {
            let _prevMu = Number(_p.getInt("sb_mark_uses"));
            let _prevMc = Number(_p.getInt("sb_mark_cd_tick"));
            let _resM = _sb_cmdMarkTarget(_srv, _lvl, _p, _pl, "force");
            _markOk = Boolean(
              _resM && _resM.ok &&
              Number(_p.getInt("sb_mark_uses")) === (_prevMu + 1) &&
              Number(_p.getInt("sb_mark_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_mark_uses", _prevMu);
            _p.putInt("sb_mark_cd_tick", _prevMc);
          }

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

          if (typeof _sb_cmdForecast === "function") {
            let _prevFc = Number(_p.getInt("sb_forecast_checks"));
            let _prevFl = String(_p.getString("sb_forecast_last"));
            let _resFc = _sb_cmdForecast(_srv, _lvl, _p, _pl);
            _forecastOk = Boolean(
              _resFc && _resFc.ok &&
              _resFc.secToTransition >= 0 &&
              Number(_p.getInt("sb_forecast_checks")) === (_prevFc + 1)
            );
            _p.putInt("sb_forecast_checks", _prevFc);
            _p.putString("sb_forecast_last", _prevFl);
          }
        } catch (_e571) {
          _err571 = String(_e571);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_markOk && _bulkheadOk && _salvageOk && _forecastOk),
          markOk: _markOk,
          bulkheadOk: _bulkheadOk,
          salvageOk: _salvageOk,
          forecastOk: _forecastOk,
          err: _err571
        });
        return 1;
      }

      if (_action === "v057_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _powerBoostOk = false;
        let _crateDropOk = false;
        let _warhornOk = false;
        let _gateReportOk = false;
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

          if (typeof _sb_cmdCrateDrop === "function") {
            let _prevCu = Number(_p.getInt("sb_crate_drop_uses"));
            let _prevCc = Number(_p.getInt("sb_crate_drop_cd_tick"));
            let _resCd = _sb_cmdCrateDrop(_srv, _p, _pl, "force");
            _crateDropOk = Boolean(
              _resCd && _resCd.ok &&
              Number(_p.getInt("sb_crate_drop_uses")) === (_prevCu + 1) &&
              Number(_p.getInt("sb_crate_drop_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_crate_drop_uses", _prevCu);
            _p.putInt("sb_crate_drop_cd_tick", _prevCc);
          }

          if (typeof _sb_cmdWarhorn === "function") {
            let _prevWu = Number(_p.getInt("sb_warhorn_uses"));
            let _prevWc = Number(_p.getInt("sb_warhorn_cd_tick"));
            let _resWh = _sb_cmdWarhorn(_srv, _p, _pl, "force");
            _warhornOk = Boolean(
              _resWh && _resWh.ok &&
              Number(_p.getInt("sb_warhorn_uses")) === (_prevWu + 1) &&
              Number(_p.getInt("sb_warhorn_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_warhorn_uses", _prevWu);
            _p.putInt("sb_warhorn_cd_tick", _prevWc);
          }

          if (typeof _sb_cmdGateReport === "function") {
            let _prevGc = Number(_p.getInt("sb_gate_report_checks"));
            let _prevGl = String(_p.getString("sb_gate_report_last"));
            let _prevGn = Number(_p.getInt("sb_gate_hp_north"));
            _p.putInt("sb_gate_hp_north", 60);
            let _resGr = _sb_cmdGateReport(_srv, _p, _pl);
            _gateReportOk = Boolean(
              _resGr && _resGr.ok &&
              _resGr.damagedCount >= 1 &&
              Number(_p.getInt("sb_gate_report_checks")) === (_prevGc + 1)
            );
            _p.putInt("sb_gate_report_checks", _prevGc);
            _p.putString("sb_gate_report_last", _prevGl);
            _p.putInt("sb_gate_hp_north", _prevGn);
          }
        } catch (_e573) {
          _err573 = String(_e573);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_powerBoostOk && _crateDropOk && _warhornOk && _gateReportOk),
          powerBoostOk: _powerBoostOk,
          crateDropOk: _crateDropOk,
          warhornOk: _warhornOk,
          gateReportOk: _gateReportOk,
          err: _err573
        });
        return 1;
      }

      if (_action === "v058_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _sirenOk = false;
        let _medtentOk = false;
        let _taxOk = false;
        let _sitrepOk = false;
        let _err580 = "";
        try {
          if (typeof _sb_cmdSiren === "function") {
            let _prevSu = Number(_p.getInt("sb_siren_uses"));
            let _prevSc = Number(_p.getInt("sb_siren_cd_tick"));
            let _resSr = _sb_cmdSiren(_srv, _lvl, _p, _pl, "force");
            _sirenOk = Boolean(
              _resSr && _resSr.ok &&
              Number(_p.getInt("sb_siren_uses")) === (_prevSu + 1) &&
              Number(_p.getInt("sb_siren_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_siren_uses", _prevSu);
            _p.putInt("sb_siren_cd_tick", _prevSc);
          }

          if (typeof _sb_cmdMedtent === "function") {
            let _prevMu = Number(_p.getInt("sb_medtent_uses"));
            let _prevMc = Number(_p.getInt("sb_medtent_cd_tick"));
            let _resMt = _sb_cmdMedtent(_srv, _p, _pl, "force");
            _medtentOk = Boolean(
              _resMt && _resMt.ok &&
              Number(_p.getInt("sb_medtent_uses")) === (_prevMu + 1) &&
              Number(_p.getInt("sb_medtent_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_medtent_uses", _prevMu);
            _p.putInt("sb_medtent_cd_tick", _prevMc);
          }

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

          if (typeof _sb_cmdSitrep === "function") {
            let _prevSv = Number(_p.getInt("sb_sitrep_views"));
            let _prevSl = String(_p.getString("sb_sitrep_last"));
            let _resSt = _sb_cmdSitrep(_srv, _p, _pl);
            _sitrepOk = Boolean(
              _resSt && _resSt.ok &&
              Number(_p.getInt("sb_sitrep_views")) === (_prevSv + 1)
            );
            _p.putInt("sb_sitrep_views", _prevSv);
            _p.putString("sb_sitrep_last", _prevSl);
          }
        } catch (_e580) {
          _err580 = String(_e580);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_sirenOk && _medtentOk && _taxOk && _sitrepOk),
          sirenOk: _sirenOk,
          medtentOk: _medtentOk,
          taxOk: _taxOk,
          sitrepOk: _sitrepOk,
          err: _err580
        });
        return 1;
      }

      if (_action === "v058_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _naniteOk = false;
        let _smokeOk = false;
        let _readinessOk = false;
        let _pressureOk = false;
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

          if (typeof _sb_cmdSmoke === "function") {
            let _prevSu = Number(_p.getInt("sb_smoke_uses"));
            let _prevSc = Number(_p.getInt("sb_smoke_cd_tick"));
            let _resSm = _sb_cmdSmoke(_srv, _lvl, _p, _pl, "force");
            _smokeOk = Boolean(
              _resSm && _resSm.ok &&
              Number(_p.getInt("sb_smoke_uses")) === (_prevSu + 1) &&
              Number(_p.getInt("sb_smoke_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_smoke_uses", _prevSu);
            _p.putInt("sb_smoke_cd_tick", _prevSc);
          }

          if (typeof _sb_cmdReadiness === "function") {
            let _prevRd = Number(_p.getInt("sb_readiness_last_day"));
            let _prevRc = Number(_p.getInt("sb_readiness_claims"));
            _p.putInt("sb_readiness_last_day", -1);
            let _r1 = _sb_cmdReadiness(_srv, _lvl, _p, _pl, "claim");
            let _r2 = _sb_cmdReadiness(_srv, _lvl, _p, _pl, "claim");
            _readinessOk = Boolean(
              _r1 && _r1.ok &&
              _r2 && (_r2.ok === false) &&
              Number(_p.getInt("sb_readiness_claims")) === (_prevRc + 1)
            );
            _p.putInt("sb_readiness_last_day", _prevRd);
            _p.putInt("sb_readiness_claims", _prevRc);
          }

          if (typeof _sb_cmdPressure === "function") {
            let _prevPl = String(_p.getString("sb_pressure_last"));
            let _prevPc = Number(_p.getInt("sb_pressure_checks"));
            let _resPr = _sb_cmdPressure(_srv, _p, _pl);
            _pressureOk = Boolean(
              _resPr && _resPr.ok &&
              _resPr.score >= 0 && _resPr.score <= 100 &&
              Number(_p.getInt("sb_pressure_checks")) === (_prevPc + 1)
            );
            _p.putString("sb_pressure_last", _prevPl);
            _p.putInt("sb_pressure_checks", _prevPc);
          }
        } catch (_e581) {
          _err581 = String(_e581);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_naniteOk && _smokeOk && _readinessOk && _pressureOk),
          naniteOk: _naniteOk,
          smokeOk: _smokeOk,
          readinessOk: _readinessOk,
          pressureOk: _pressureOk,
          err: _err581
        });
        return 1;
      }

      if (_action === "v058_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _opticsOk = false;
        let _gateCrewOk = false;
        let _vaultDivOk = false;
        let _momentumOk = false;
        let _err582 = "";
        try {
          if (typeof _sb_cmdOptics === "function") {
            let _prevOu = Number(_p.getInt("sb_optics_uses"));
            let _prevOc = Number(_p.getInt("sb_optics_cd_tick"));
            let _resOp = _sb_cmdOptics(_srv, _lvl, _p, _pl, "force");
            _opticsOk = Boolean(
              _resOp && _resOp.ok &&
              Number(_p.getInt("sb_optics_uses")) === (_prevOu + 1) &&
              Number(_p.getInt("sb_optics_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_optics_uses", _prevOu);
            _p.putInt("sb_optics_cd_tick", _prevOc);
          }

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

          if (typeof _sb_cmdMomentum === "function") {
            let _prevMl = String(_p.getString("sb_momentum_last"));
            let _prevMc = Number(_p.getInt("sb_momentum_checks"));
            let _resMm = _sb_cmdMomentum(_srv, _p, _pl);
            _momentumOk = Boolean(
              _resMm && _resMm.ok &&
              _resMm.total >= 0 &&
              Number(_p.getInt("sb_momentum_checks")) === (_prevMc + 1)
            );
            _p.putString("sb_momentum_last", _prevMl);
            _p.putInt("sb_momentum_checks", _prevMc);
          }
        } catch (_e582) {
          _err582 = String(_e582);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_opticsOk && _gateCrewOk && _vaultDivOk && _momentumOk),
          opticsOk: _opticsOk,
          gateCrewOk: _gateCrewOk,
          vaultDivOk: _vaultDivOk,
          momentumOk: _momentumOk,
          err: _err582
        });
        return 1;
      }

      if (_action === "v058_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _repulsorOk = false;
        let _magRushOk = false;
        let _stabilizerOk = false;
        let _qauditOk = false;
        let _err583 = "";
        try {
          if (typeof _sb_cmdRepulsor === "function") {
            let _prevRu = Number(_p.getInt("sb_repulsor_uses"));
            let _prevRc = Number(_p.getInt("sb_repulsor_cd_tick"));
            let _resRp = _sb_cmdRepulsor(_srv, _lvl, _p, _pl, "force");
            _repulsorOk = Boolean(
              _resRp && _resRp.ok &&
              Number(_p.getInt("sb_repulsor_uses")) === (_prevRu + 1) &&
              Number(_p.getInt("sb_repulsor_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_repulsor_uses", _prevRu);
            _p.putInt("sb_repulsor_cd_tick", _prevRc);
          }

          if (typeof _sb_cmdMagRush === "function") {
            let _prevMu = Number(_p.getInt("sb_mag_rush_uses"));
            let _prevMc = Number(_p.getInt("sb_mag_rush_cd_tick"));
            let _resMr = _sb_cmdMagRush(_srv, _p, _pl, "force");
            _magRushOk = Boolean(
              _resMr && _resMr.ok &&
              Number(_p.getInt("sb_mag_rush_uses")) === (_prevMu + 1) &&
              Number(_p.getInt("sb_mag_rush_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_mag_rush_uses", _prevMu);
            _p.putInt("sb_mag_rush_cd_tick", _prevMc);
          }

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

          if (typeof _sb_cmdQuickAudit === "function") {
            let _prevQl = String(_p.getString("sb_qaudit_last"));
            let _prevQc = Number(_p.getInt("sb_qaudit_checks"));
            let _resQa = _sb_cmdQuickAudit(_srv, _p, _pl);
            _qauditOk = Boolean(
              _resQa && _resQa.ok &&
              Number(_p.getInt("sb_qaudit_checks")) === (_prevQc + 1)
            );
            _p.putString("sb_qaudit_last", _prevQl);
            _p.putInt("sb_qaudit_checks", _prevQc);
          }
        } catch (_e583) {
          _err583 = String(_e583);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_repulsorOk && _magRushOk && _stabilizerOk && _qauditOk),
          repulsorOk: _repulsorOk,
          magRushOk: _magRushOk,
          stabilizerOk: _stabilizerOk,
          qauditOk: _qauditOk,
          err: _err583
        });
        return 1;
      }

      if (_action === "v059_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _orbitalOk = false;
        let _shieldBatOk = false;
        let _stipendOk = false;
        let _healthOk = false;
        let _err590 = "";
        try {
          if (typeof _sb_cmdOrbitalSweep === "function") {
            let _prevOu = Number(_p.getInt("sb_orbital_sweep_uses"));
            let _prevOc = Number(_p.getInt("sb_orbital_sweep_cd_tick"));
            let _resOs = _sb_cmdOrbitalSweep(_srv, _lvl, _p, _pl, "force");
            _orbitalOk = Boolean(
              _resOs && _resOs.ok &&
              Number(_p.getInt("sb_orbital_sweep_uses")) === (_prevOu + 1) &&
              Number(_p.getInt("sb_orbital_sweep_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_orbital_sweep_uses", _prevOu);
            _p.putInt("sb_orbital_sweep_cd_tick", _prevOc);
          }

          if (typeof _sb_cmdShieldBat === "function") {
            let _prevSu = Number(_p.getInt("sb_shield_bat_uses"));
            let _prevSc = Number(_p.getInt("sb_shield_bat_cd_tick"));
            let _resSb = _sb_cmdShieldBat(_srv, _p, _pl, "force");
            _shieldBatOk = Boolean(
              _resSb && _resSb.ok &&
              Number(_p.getInt("sb_shield_bat_uses")) === (_prevSu + 1) &&
              Number(_p.getInt("sb_shield_bat_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_shield_bat_uses", _prevSu);
            _p.putInt("sb_shield_bat_cd_tick", _prevSc);
          }

          if (typeof _sb_cmdStipend === "function") {
            let _prevSd = Number(_p.getInt("sb_stipend_last_day"));
            let _prevSt = Number(_p.getInt("sb_stipend_total"));
            _p.putInt("sb_stipend_last_day", -1);
            let _st1 = _sb_cmdStipend(_srv, _lvl, _p, _pl, "claim");
            let _st2 = _sb_cmdStipend(_srv, _lvl, _p, _pl, "claim");
            _stipendOk = Boolean(
              _st1 && _st1.ok && _st1.payout >= 20 &&
              _st2 && (_st2.ok === false) &&
              Number(_p.getInt("sb_stipend_total")) === (_prevSt + _st1.payout)
            );
            _p.putInt("sb_stipend_last_day", _prevSd);
            _p.putInt("sb_stipend_total", _prevSt);
          }

          if (typeof _sb_cmdHealthCheck === "function") {
            let _prevHl = String(_p.getString("sb_health_last"));
            let _prevHc = Number(_p.getInt("sb_health_checks"));
            let _resHh = _sb_cmdHealthCheck(_srv, _p, _pl);
            _healthOk = Boolean(
              _resHh && _resHh.ok &&
              _resHh.avg >= 0 && _resHh.avg <= 100 &&
              Number(_p.getInt("sb_health_checks")) === (_prevHc + 1)
            );
            _p.putString("sb_health_last", _prevHl);
            _p.putInt("sb_health_checks", _prevHc);
          }
        } catch (_e590) {
          _err590 = String(_e590);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_orbitalOk && _shieldBatOk && _stipendOk && _healthOk),
          orbitalOk: _orbitalOk,
          shieldBatOk: _shieldBatOk,
          stipendOk: _stipendOk,
          healthOk: _healthOk,
          err: _err590
        });
        return 1;
      }

      if (_action === "v059_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cryoOk = false;
        let _adrenalineOk = false;
        let _voucherOk = false;
        let _treasuryOk = false;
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

          if (typeof _sb_cmdAdrenaline === "function") {
            let _prevAu = Number(_p.getInt("sb_adrenaline_uses"));
            let _prevAc = Number(_p.getInt("sb_adrenaline_cd_tick"));
            let _resAd = _sb_cmdAdrenaline(_srv, _p, _pl, "force");
            _adrenalineOk = Boolean(
              _resAd && _resAd.ok &&
              Number(_p.getInt("sb_adrenaline_uses")) === (_prevAu + 1) &&
              Number(_p.getInt("sb_adrenaline_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_adrenaline_uses", _prevAu);
            _p.putInt("sb_adrenaline_cd_tick", _prevAc);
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

          if (typeof _sb_cmdTreasuryCheck === "function") {
            let _prevTl = String(_p.getString("sb_treasury_last"));
            let _prevTc = Number(_p.getInt("sb_treasury_checks"));
            let _resTr = _sb_cmdTreasuryCheck(_srv, _p, _pl);
            _treasuryOk = Boolean(
              _resTr && _resTr.ok &&
              _resTr.total >= 0 &&
              Number(_p.getInt("sb_treasury_checks")) === (_prevTc + 1)
            );
            _p.putString("sb_treasury_last", _prevTl);
            _p.putInt("sb_treasury_checks", _prevTc);
          }
        } catch (_e591) {
          _err591 = String(_e591);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_cryoOk && _adrenalineOk && _voucherOk && _treasuryOk),
          cryoOk: _cryoOk,
          adrenalineOk: _adrenalineOk,
          voucherOk: _voucherOk,
          treasuryOk: _treasuryOk,
          err: _err591
        });
        return 1;
      }

      if (_action === "v059_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _minePulseOk = false;
        let _engSurgeOk = false;
        let _armorGrantOk = false;
        let _gridReportOk = false;
        let _err592 = "";
        try {
          if (typeof _sb_cmdMinePulse === "function") {
            let _prevMu = Number(_p.getInt("sb_mine_pulse_uses"));
            let _prevMc = Number(_p.getInt("sb_mine_pulse_cd_tick"));
            let _resMp = _sb_cmdMinePulse(_srv, _lvl, _p, _pl, "force");
            _minePulseOk = Boolean(
              _resMp && _resMp.ok &&
              Number(_p.getInt("sb_mine_pulse_uses")) === (_prevMu + 1) &&
              Number(_p.getInt("sb_mine_pulse_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_mine_pulse_uses", _prevMu);
            _p.putInt("sb_mine_pulse_cd_tick", _prevMc);
          }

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

          if (typeof _sb_cmdArmorGrant === "function") {
            let _prevAd = Number(_p.getInt("sb_armor_grant_last_day"));
            let _prevAc = Number(_p.getInt("sb_armor_grant_claims"));
            _p.putInt("sb_armor_grant_last_day", -1);
            let _a1Res = _sb_cmdArmorGrant(_srv, _lvl, _p, _pl, "claim");
            let _a2Res = _sb_cmdArmorGrant(_srv, _lvl, _p, _pl, "claim");
            _armorGrantOk = Boolean(
              _a1Res && _a1Res.ok &&
              _a2Res && (_a2Res.ok === false) &&
              Number(_p.getInt("sb_armor_grant_claims")) === (_prevAc + 1)
            );
            _p.putInt("sb_armor_grant_last_day", _prevAd);
            _p.putInt("sb_armor_grant_claims", _prevAc);
          }

          if (typeof _sb_cmdGridReport === "function") {
            let _prevGl = String(_p.getString("sb_grid_report_last"));
            let _prevGc = Number(_p.getInt("sb_grid_report_checks"));
            let _resGr = _sb_cmdGridReport(_srv, _p, _pl);
            _gridReportOk = Boolean(
              _resGr && _resGr.ok &&
              _resGr.gridScore >= 0 && _resGr.gridScore <= 100 &&
              Number(_p.getInt("sb_grid_report_checks")) === (_prevGc + 1)
            );
            _p.putString("sb_grid_report_last", _prevGl);
            _p.putInt("sb_grid_report_checks", _prevGc);
          }
        } catch (_e592) {
          _err592 = String(_e592);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_minePulseOk && _engSurgeOk && _armorGrantOk && _gridReportOk),
          minePulseOk: _minePulseOk,
          engSurgeOk: _engSurgeOk,
          armorGrantOk: _armorGrantOk,
          gridReportOk: _gridReportOk,
          err: _err592
        });
        return 1;
      }

      if (_action === "v059_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _arcNetOk = false;
        let _traumaKitOk = false;
        let _repairCreditOk = false;
        let _ridxOk = false;
        let _err593 = "";
        try {
          if (typeof _sb_cmdArcNet === "function") {
            let _prevAu = Number(_p.getInt("sb_arc_net_uses"));
            let _prevAc = Number(_p.getInt("sb_arc_net_cd_tick"));
            let _resAn = _sb_cmdArcNet(_srv, _lvl, _p, _pl, "force");
            _arcNetOk = Boolean(
              _resAn && _resAn.ok &&
              Number(_p.getInt("sb_arc_net_uses")) === (_prevAu + 1) &&
              Number(_p.getInt("sb_arc_net_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_arc_net_uses", _prevAu);
            _p.putInt("sb_arc_net_cd_tick", _prevAc);
          }

          if (typeof _sb_cmdTraumaKit === "function") {
            let _prevTu = Number(_p.getInt("sb_trauma_kit_uses"));
            let _prevTc = Number(_p.getInt("sb_trauma_kit_cd_tick"));
            let _resTk = _sb_cmdTraumaKit(_srv, _p, _pl, "force");
            _traumaKitOk = Boolean(
              _resTk && _resTk.ok &&
              Number(_p.getInt("sb_trauma_kit_uses")) === (_prevTu + 1) &&
              Number(_p.getInt("sb_trauma_kit_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_trauma_kit_uses", _prevTu);
            _p.putInt("sb_trauma_kit_cd_tick", _prevTc);
          }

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

          if (typeof _sb_cmdReadinessIdx === "function") {
            let _prevRl = String(_p.getString("sb_ridx_last"));
            let _prevRk = Number(_p.getInt("sb_ridx_checks"));
            let _resRi = _sb_cmdReadinessIdx(_srv, _p, _pl);
            _ridxOk = Boolean(
              _resRi && _resRi.ok &&
              _resRi.index >= 0 && _resRi.index <= 100 &&
              Number(_p.getInt("sb_ridx_checks")) === (_prevRk + 1)
            );
            _p.putString("sb_ridx_last", _prevRl);
            _p.putInt("sb_ridx_checks", _prevRk);
          }
        } catch (_e593) {
          _err593 = String(_e593);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_arcNetOk && _traumaKitOk && _repairCreditOk && _ridxOk),
          arcNetOk: _arcNetOk,
          traumaKitOk: _traumaKitOk,
          repairCreditOk: _repairCreditOk,
          ridxOk: _ridxOk,
          err: _err593
        });
        return 1;
      }

      if (_action === "v060_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _novaOk = false;
        let _aegisChgOk = false;
        let _cmdCrateOk = false;
        let _briefOk = false;
        let _err600 = "";
        try {
          if (typeof _sb_cmdNovaBarrage === "function") {
            let _prevNu = Number(_p.getInt("sb_nova_uses"));
            let _prevNc = Number(_p.getInt("sb_nova_cd_tick"));
            let _resNb = _sb_cmdNovaBarrage(_srv, _lvl, _p, _pl, "force");
            _novaOk = Boolean(
              _resNb && _resNb.ok &&
              Number(_p.getInt("sb_nova_uses")) === (_prevNu + 1) &&
              Number(_p.getInt("sb_nova_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_nova_uses", _prevNu);
            _p.putInt("sb_nova_cd_tick", _prevNc);
          }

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

          if (typeof _sb_cmdBrief === "function") {
            let _prevBv = Number(_p.getInt("sb_brief_views"));
            let _prevBl = String(_p.getString("sb_brief_last"));
            let _resBr = _sb_cmdBrief(_srv, _p, _pl);
            _briefOk = Boolean(
              _resBr && _resBr.ok &&
              _resBr.avgPct >= 0 && _resBr.avgPct <= 100 &&
              Number(_p.getInt("sb_brief_views")) === (_prevBv + 1)
            );
            _p.putInt("sb_brief_views", _prevBv);
            _p.putString("sb_brief_last", _prevBl);
          }
        } catch (_e600) {
          _err600 = String(_e600);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_novaOk && _aegisChgOk && _cmdCrateOk && _briefOk),
          novaOk: _novaOk,
          aegisChgOk: _aegisChgOk,
          cmdCrateOk: _cmdCrateOk,
          briefOk: _briefOk,
          err: _err600
        });
        return 1;
      }

      if (_action === "v060_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _prioOk = false;
        let _autoAmmoOk = false;
        let _shieldWarnOk = false;
        let _diagOk = false;
        let _err601 = "";
        try {
          if (typeof _sb_cmdTurretPrio === "function") {
            let _prevPr = String(_p.getString("sb_turret_priority") || "");
            let _prevSw = Number(_p.getInt("sb_turret_prio_switches"));
            let _rPr = _sb_cmdTurretPrio(_srv, _p, _pl, "boss");
            _prioOk = Boolean(
              _rPr && _rPr.ok &&
              String(_p.getString("sb_turret_priority")) === "boss" &&
              Number(_p.getInt("sb_turret_prio_switches")) === (_prevSw + 1)
            );
            _p.putString("sb_turret_priority", _prevPr);
            _p.putInt("sb_turret_prio_switches", _prevSw);
          }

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

          if (typeof _sb_cmdDefenseDiag === "function") {
            let _prevDc = Number(_p.getInt("sb_def_diag_checks"));
            let _prevDl = String(_p.getString("sb_def_diag_last") || "");
            let _rDd = _sb_cmdDefenseDiag(_srv, _p, _pl);
            _diagOk = Boolean(
              _rDd && _rDd.ok &&
              Number(_p.getInt("sb_def_diag_checks")) === (_prevDc + 1) &&
              String(_p.getString("sb_def_diag_last")).indexOf("turretLv=") >= 0
            );
            _p.putInt("sb_def_diag_checks", _prevDc);
            _p.putString("sb_def_diag_last", _prevDl);
          }
        } catch (_e601) {
          _err601 = String(_e601);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_prioOk && _autoAmmoOk && _shieldWarnOk && _diagOk),
          prioOk: _prioOk,
          autoAmmoOk: _autoAmmoOk,
          shieldWarnOk: _shieldWarnOk,
          diagOk: _diagOk,
          err: _err601
        });
        return 1;
      }

      if (_action === "v060_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _coolOk = false;
        let _capOk = false;
        let _lockOk = false;
        let _auditOk = false;
        let _err602 = "";
        try {
          if (typeof _sb_cmdTurretCooling === "function") {
            let _prevCu = Number(_p.getInt("sb_tur_cool_uses"));
            let _prevCc = Number(_p.getInt("sb_tur_cool_cd_tick"));
            let _prevSb = Number(_p.getInt("sb_tur_standby"));
            _p.putInt("sb_tur_standby", 2);
            let _rCo = _sb_cmdTurretCooling(_srv, _p, _pl, "force");
            _coolOk = Boolean(
              _rCo && _rCo.ok &&
              Number(_p.getInt("sb_tur_standby")) === 0 &&
              Number(_p.getInt("sb_tur_cool_uses")) === (_prevCu + 1)
            );
            _p.putInt("sb_tur_cool_uses", _prevCu);
            _p.putInt("sb_tur_cool_cd_tick", _prevCc);
            _p.putInt("sb_tur_standby", _prevSb);
          }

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

          if (typeof _sb_cmdTurretAudit === "function") {
            let _prevAc = Number(_p.getInt("sb_tur_audit_checks"));
            let _prevAl = String(_p.getString("sb_tur_audit_last") || "");
            let _rAu = _sb_cmdTurretAudit(_srv, _p, _pl);
            _auditOk = Boolean(
              _rAu && _rAu.ok &&
              Number(_p.getInt("sb_tur_audit_checks")) === (_prevAc + 1) &&
              String(_p.getString("sb_tur_audit_last")).indexOf("lv=") >= 0
            );
            _p.putInt("sb_tur_audit_checks", _prevAc);
            _p.putString("sb_tur_audit_last", _prevAl);
          }
        } catch (_e602) {
          _err602 = String(_e602);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_coolOk && _capOk && _lockOk && _auditOk),
          coolOk: _coolOk,
          capOk: _capOk,
          lockOk: _lockOk,
          auditOk: _auditOk,
          err: _err602
        });
        return 1;
      }

      if (_action === "v060_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _flakOk = false;
        let _matrixOk = false;
        let _regenOk = false;
        let _logOk = false;
        let _err603 = "";
        try {
          if (typeof _sb_cmdFlakScreen === "function") {
            let _prevFu = Number(_p.getInt("sb_flak_uses"));
            let _prevFh = Number(_p.getInt("sb_flak_hits"));
            let _prevFc = Number(_p.getInt("sb_flak_cd_tick"));
            let _rFl = _sb_cmdFlakScreen(_srv, _lvl, _p, _pl, "force");
            _flakOk = Boolean(
              _rFl && _rFl.ok &&
              Number(_p.getInt("sb_flak_uses")) === (_prevFu + 1) &&
              Number(_p.getInt("sb_flak_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_flak_uses", _prevFu);
            _p.putInt("sb_flak_hits", _prevFh);
            _p.putInt("sb_flak_cd_tick", _prevFc);
          }

          if (typeof _sb_cmdTurretMatrix === "function") {
            let _prevMu = Number(_p.getInt("sb_tur_matrix_uses"));
            let _prevMc = Number(_p.getInt("sb_tur_matrix_cd_tick"));
            let _rMx = _sb_cmdTurretMatrix(_srv, _p, _pl, "force");
            _matrixOk = Boolean(
              _rMx && _rMx.ok &&
              Number(_p.getInt("sb_tur_matrix_uses")) === (_prevMu + 1) &&
              Number(_p.getInt("sb_tur_matrix_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_tur_matrix_uses", _prevMu);
            _p.putInt("sb_tur_matrix_cd_tick", _prevMc);
          }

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

          if (typeof _sb_cmdShieldLog === "function") {
            let _prevLv = Number(_p.getInt("sb_shield_log_views"));
            let _prevLl = String(_p.getString("sb_shield_log_last") || "");
            let _rSl = _sb_cmdShieldLog(_srv, _p, _pl);
            _logOk = Boolean(
              _rSl && _rSl.ok &&
              Number(_p.getInt("sb_shield_log_views")) === (_prevLv + 1) &&
              String(_p.getString("sb_shield_log_last")).indexOf("hp=") >= 0
            );
            _p.putInt("sb_shield_log_views", _prevLv);
            _p.putString("sb_shield_log_last", _prevLl);
          }
        } catch (_e603) {
          _err603 = String(_e603);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_flakOk && _matrixOk && _regenOk && _logOk),
          flakOk: _flakOk,
          matrixOk: _matrixOk,
          regenOk: _regenOk,
          logOk: _logOk,
          err: _err603
        });
        return 1;
      }

      if (_action === "v061_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _jammerOk = false;
        let _aegisOcOk = false;
        let _stipendOk = false;
        let _milestoneOk = false;
        let _err610 = "";
        try {
          if (typeof _sb_cmdCitadelJammer === "function") {
            let _prevJu = Number(_p.getInt("sb_jammer_uses"));
            let _prevJh = Number(_p.getInt("sb_jammer_hits"));
            let _prevJc = Number(_p.getInt("sb_jammer_cd_tick"));
            let _rJm = _sb_cmdCitadelJammer(_srv, _lvl, _p, _pl, "force");
            _jammerOk = Boolean(
              _rJm && _rJm.ok &&
              Number(_p.getInt("sb_jammer_uses")) === (_prevJu + 1) &&
              Number(_p.getInt("sb_jammer_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_jammer_uses", _prevJu);
            _p.putInt("sb_jammer_hits", _prevJh);
            _p.putInt("sb_jammer_cd_tick", _prevJc);
          }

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

          if (typeof _sb_cmdDefenseMilestone === "function") {
            let _prevMv = Number(_p.getInt("sb_def_ms_views"));
            let _prevMl = String(_p.getString("sb_def_ms_last") || "");
            let _rDm = _sb_cmdDefenseMilestone(_srv, _p, _pl);
            _milestoneOk = Boolean(
              _rDm && _rDm.ok &&
              _rDm.score >= 0 && _rDm.score <= 100 &&
              Number(_p.getInt("sb_def_ms_views")) === (_prevMv + 1)
            );
            _p.putInt("sb_def_ms_views", _prevMv);
            _p.putString("sb_def_ms_last", _prevMl);
          }
        } catch (_e610) {
          _err610 = String(_e610);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_jammerOk && _aegisOcOk && _stipendOk && _milestoneOk),
          jammerOk: _jammerOk,
          aegisOcOk: _aegisOcOk,
          stipendOk: _stipendOk,
          milestoneOk: _milestoneOk,
          err: _err610
        });
        return 1;
      }

      if (_action === "v061_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _apexOk = false;
        let _lanceOk = false;
        let _reconOk = false;
        let _bountyOk = false;
        let _err611 = "";
        try {
          if (typeof _sb_cmdApexCounter === "function") {
            let _prevAu = Number(_p.getInt("sb_apex_uses"));
            let _prevAc = Number(_p.getInt("sb_apex_cd_tick"));
            let _rAp = _sb_cmdApexCounter(_srv, _p, _pl, "force");
            _apexOk = Boolean(
              _rAp && _rAp.ok &&
              Number(_p.getInt("sb_apex_uses")) === (_prevAu + 1) &&
              Number(_p.getInt("sb_apex_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_apex_uses", _prevAu);
            _p.putInt("sb_apex_cd_tick", _prevAc);
          }

          if (typeof _sb_cmdOrbitalLance === "function") {
            let _prevLu = Number(_p.getInt("sb_lance_uses"));
            let _prevLh = Number(_p.getInt("sb_lance_hits"));
            let _prevLc = Number(_p.getInt("sb_lance_cd_tick"));
            let _rLn = _sb_cmdOrbitalLance(_srv, _lvl, _p, _pl, "force");
            _lanceOk = Boolean(
              _rLn && _rLn.ok &&
              Number(_p.getInt("sb_lance_uses")) === (_prevLu + 1) &&
              Number(_p.getInt("sb_lance_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_lance_uses", _prevLu);
            _p.putInt("sb_lance_hits", _prevLh);
            _p.putInt("sb_lance_cd_tick", _prevLc);
          }

          if (typeof _sb_cmdCitadelRecon === "function") {
            let _prevRc = Number(_p.getInt("sb_recon_checks"));
            let _prevRl = String(_p.getString("sb_recon_last") || "");
            let _rRc = _sb_cmdCitadelRecon(_srv, _p, _pl);
            _reconOk = Boolean(
              _rRc && _rRc.ok &&
              Number(_p.getInt("sb_recon_checks")) === (_prevRc + 1) &&
              String(_p.getString("sb_recon_last")).indexOf("pos=") >= 0
            );
            _p.putInt("sb_recon_checks", _prevRc);
            _p.putString("sb_recon_last", _prevRl);
          }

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
          ok: Boolean(_apexOk && _lanceOk && _reconOk && _bountyOk),
          apexOk: _apexOk,
          lanceOk: _lanceOk,
          reconOk: _reconOk,
          bountyOk: _bountyOk,
          err: _err611
        });
        return 1;
      }

      if (_action === "v061_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _mortarOk = false;
        let _rallyOk = false;
        let _nukeReadyOk = false;
        let _wcGrantOk = false;
        let _err612 = "";
        try {
          if (typeof _sb_cmdSiegeMortar === "function") {
            let _prevMu = Number(_p.getInt("sb_mortar_uses"));
            let _prevMh = Number(_p.getInt("sb_mortar_hits"));
            let _prevMc = Number(_p.getInt("sb_mortar_cd_tick"));
            let _rMr = _sb_cmdSiegeMortar(_srv, _lvl, _p, _pl, "force");
            _mortarOk = Boolean(
              _rMr && _rMr.ok &&
              Number(_p.getInt("sb_mortar_uses")) === (_prevMu + 1) &&
              Number(_p.getInt("sb_mortar_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_mortar_uses", _prevMu);
            _p.putInt("sb_mortar_hits", _prevMh);
            _p.putInt("sb_mortar_cd_tick", _prevMc);
          }

          if (typeof _sb_cmdVanguardRally === "function") {
            let _prevVu = Number(_p.getInt("sb_vanguard_uses"));
            let _prevVc = Number(_p.getInt("sb_vanguard_cd_tick"));
            let _rVr = _sb_cmdVanguardRally(_srv, _p, _pl, "force");
            _rallyOk = Boolean(
              _rVr && _rVr.ok &&
              Number(_p.getInt("sb_vanguard_uses")) === (_prevVu + 1) &&
              Number(_p.getInt("sb_vanguard_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_vanguard_uses", _prevVu);
            _p.putInt("sb_vanguard_cd_tick", _prevVc);
          }

          if (typeof _sb_cmdNukeReadiness === "function") {
            let _prevRc = Number(_p.getInt("sb_nuke_ready_checks"));
            let _prevRl = String(_p.getString("sb_nuke_ready_last") || "");
            let _rNr = _sb_cmdNukeReadiness(_srv, _p, _pl);
            _nukeReadyOk = Boolean(
              _rNr && _rNr.ok &&
              _rNr.readinessPct >= 0 && _rNr.readinessPct <= 100 &&
              Number(_p.getInt("sb_nuke_ready_checks")) === (_prevRc + 1)
            );
            _p.putInt("sb_nuke_ready_checks", _prevRc);
            _p.putString("sb_nuke_ready_last", _prevRl);
          }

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
          ok: Boolean(_mortarOk && _rallyOk && _nukeReadyOk && _wcGrantOk),
          mortarOk: _mortarOk,
          rallyOk: _rallyOk,
          nukeReadyOk: _nukeReadyOk,
          wcGrantOk: _wcGrantOk,
          err: _err612
        });
        return 1;
      }

      if (_action === "v061_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bhOk = false;
        let _fortOk = false;
        let _telOk = false;
        let _kitOk = false;
        let _err613 = "";
        try {
          if (typeof _sb_cmdBlackholePulse === "function") {
            let _prevBu = Number(_p.getInt("sb_bh_pulse_uses"));
            let _prevBh = Number(_p.getInt("sb_bh_pulse_hits"));
            let _prevBc = Number(_p.getInt("sb_bh_pulse_cd_tick"));
            let _rBh = _sb_cmdBlackholePulse(_srv, _lvl, _p, _pl, "force");
            _bhOk = Boolean(
              _rBh && _rBh.ok &&
              Number(_p.getInt("sb_bh_pulse_uses")) === (_prevBu + 1) &&
              Number(_p.getInt("sb_bh_pulse_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_bh_pulse_uses", _prevBu);
            _p.putInt("sb_bh_pulse_hits", _prevBh);
            _p.putInt("sb_bh_pulse_cd_tick", _prevBc);
          }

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

          if (typeof _sb_cmdApexTelemetry === "function") {
            let _prevTc = Number(_p.getInt("sb_apex_tel_checks"));
            let _prevTl = String(_p.getString("sb_apex_tel_last") || "");
            let _rAt = _sb_cmdApexTelemetry(_srv, _p, _pl);
            _telOk = Boolean(
              _rAt && _rAt.ok &&
              Number(_p.getInt("sb_apex_tel_checks")) === (_prevTc + 1) &&
              String(_p.getString("sb_apex_tel_last")).indexOf("phase=") >= 0
            );
            _p.putInt("sb_apex_tel_checks", _prevTc);
            _p.putString("sb_apex_tel_last", _prevTl);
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
          ok: Boolean(_bhOk && _fortOk && _telOk && _kitOk),
          bhOk: _bhOk,
          fortOk: _fortOk,
          telOk: _telOk,
          kitOk: _kitOk,
          err: _err613
        });
        return 1;
      }

      if (_action === "v062_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _ddOk = false;
        let _zenOk = false;
        let _vicOk = false;
        let _briefOk = false;
        let _err620 = "";
        try {
          if (typeof _sb_cmdDoomsdaySalvo === "function") {
            let _prevDu = Number(_p.getInt("sb_doomsday_uses"));
            let _prevDh = Number(_p.getInt("sb_doomsday_hits"));
            let _prevDc = Number(_p.getInt("sb_doomsday_cd_tick"));
            let _rDd = _sb_cmdDoomsdaySalvo(_srv, _lvl, _p, _pl, "force");
            _ddOk = Boolean(
              _rDd && _rDd.ok &&
              Number(_p.getInt("sb_doomsday_uses")) === (_prevDu + 1) &&
              Number(_p.getInt("sb_doomsday_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_doomsday_uses", _prevDu);
            _p.putInt("sb_doomsday_hits", _prevDh);
            _p.putInt("sb_doomsday_cd_tick", _prevDc);
          }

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

          if (typeof _sb_cmdEndgameBrief === "function") {
            let _prevEv = Number(_p.getInt("sb_endgame_brief_views"));
            let _prevEl = String(_p.getString("sb_endgame_brief_last") || "");
            let _rEb = _sb_cmdEndgameBrief(_srv, _p, _pl);
            _briefOk = Boolean(
              _rEb && _rEb.ok &&
              _rEb.readiness >= 0 && _rEb.readiness <= 100 &&
              Number(_p.getInt("sb_endgame_brief_views")) === (_prevEv + 1)
            );
            _p.putInt("sb_endgame_brief_views", _prevEv);
            _p.putString("sb_endgame_brief_last", _prevEl);
          }
        } catch (_e620) {
          _err620 = String(_e620);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_ddOk && _zenOk && _vicOk && _briefOk),
          ddOk: _ddOk,
          zenOk: _zenOk,
          vicOk: _vicOk,
          briefOk: _briefOk,
          err: _err620
        });
        return 1;
      }

      if (_action === "v062_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _conOk = false;
        let _dailyOk = false;
        let _ovOk = false;
        let _err621 = "";
        try {
          if (typeof _sb_cmdConsole === "function") {
            let _prevCo = Number(_p.getInt("sb_console_opens"));
            let _rCn = _sb_cmdConsole(_srv, _p, _pl, "defense");
            _conOk = Boolean(
              _rCn && _rCn.ok &&
              _rCn.tab === "defense" &&
              Number(_p.getInt("sb_console_opens")) === (_prevCo + 1)
            );
            _p.putInt("sb_console_opens", _prevCo);
          }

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

          if (typeof _sb_cmdOverview === "function") {
            let _prevOv = Number(_p.getInt("sb_overview_views"));
            let _prevOl = String(_p.getString("sb_overview_last") || "");
            let _rOv = _sb_cmdOverview(_srv, _p, _pl);
            _ovOk = Boolean(
              _rOv && _rOv.ok &&
              Number(_p.getInt("sb_overview_views")) === (_prevOv + 1) &&
              String(_p.getString("sb_overview_last")).indexOf("core=") >= 0
            );
            _p.putInt("sb_overview_views", _prevOv);
            _p.putString("sb_overview_last", _prevOl);
          }
        } catch (_e621) {
          _err621 = String(_e621);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_conOk && _dailyOk && _ovOk),
          conOk: _conOk,
          dailyOk: _dailyOk,
          ovOk: _ovOk,
          err: _err621
        });
        return 1;
      }

      if (_action === "v062_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _hubOk = false;
        let _presetOk = false;
        let _alertsOk = false;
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

          if (typeof _sb_cmdTurretPreset === "function") {
            let _prevPr = String(_p.getString("sb_turret_preset") || "");
            let _prevSw = Number(_p.getInt("sb_turret_preset_switches"));
            let _prevPrio = String(_p.getString("sb_turret_priority") || "");
            let _rTp = _sb_cmdTurretPreset(_srv, _p, _pl, "anti_air");
            _presetOk = Boolean(
              _rTp && _rTp.ok &&
              String(_p.getString("sb_turret_preset")) === "anti_air" &&
              String(_p.getString("sb_turret_priority")) === "air" &&
              Number(_p.getInt("sb_turret_preset_switches")) === (_prevSw + 1)
            );
            _p.putString("sb_turret_preset", _prevPr);
            _p.putInt("sb_turret_preset_switches", _prevSw);
            _p.putString("sb_turret_priority", _prevPrio);
          }

          if (typeof _sb_cmdDefenseAlerts === "function") {
            let _prevAc = Number(_p.getInt("sb_def_alert_checks"));
            let _prevAl = String(_p.getString("sb_def_alert_last") || "");
            let _rAl = _sb_cmdDefenseAlerts(_srv, _p, _pl);
            _alertsOk = Boolean(
              _rAl && _rAl.ok &&
              Number(_p.getInt("sb_def_alert_checks")) === (_prevAc + 1)
            );
            _p.putInt("sb_def_alert_checks", _prevAc);
            _p.putString("sb_def_alert_last", _prevAl);
          }
        } catch (_e622) {
          _err622 = String(_e622);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_hubOk && _presetOk && _alertsOk),
          hubOk: _hubOk,
          presetOk: _presetOk,
          alertsOk: _alertsOk,
          err: _err622
        });
        return 1;
      }

      if (_action === "v062_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _stHubOk = false;
        let _buffOk = false;
        let _cdOk = false;
        let _err623 = "";
        try {
          if (typeof _sb_cmdStrikeHub === "function") {
            let _prevSu = Number(_p.getInt("sb_strike_hub_uses"));
            let _prevSh = Number(_p.getInt("sb_strike_hub_hits"));
            let _prevSc = Number(_p.getInt("sb_strike_hub_cd_tick"));
            let _rSh = _sb_cmdStrikeHub(_srv, _lvl, _p, _pl, "force");
            _stHubOk = Boolean(
              _rSh && _rSh.ok &&
              Number(_p.getInt("sb_strike_hub_uses")) === (_prevSu + 1) &&
              Number(_p.getInt("sb_strike_hub_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_strike_hub_uses", _prevSu);
            _p.putInt("sb_strike_hub_hits", _prevSh);
            _p.putInt("sb_strike_hub_cd_tick", _prevSc);
          }

          if (typeof _sb_cmdSquadBuff === "function") {
            let _prevBu = Number(_p.getInt("sb_squad_buff_uses"));
            let _prevBc = Number(_p.getInt("sb_squad_buff_cd_tick"));
            let _rBf = _sb_cmdSquadBuff(_srv, _p, _pl, "force");
            _buffOk = Boolean(
              _rBf && _rBf.ok &&
              Number(_p.getInt("sb_squad_buff_uses")) === (_prevBu + 1) &&
              Number(_p.getInt("sb_squad_buff_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_squad_buff_uses", _prevBu);
            _p.putInt("sb_squad_buff_cd_tick", _prevBc);
          }

          if (typeof _sb_cmdStrikeCd === "function") {
            let _prevCv = Number(_p.getInt("sb_strike_cd_views"));
            let _prevCl = String(_p.getString("sb_strike_cd_last") || "");
            let _rCd = _sb_cmdStrikeCd(_srv, _p, _pl);
            _cdOk = Boolean(
              _rCd && _rCd.ok &&
              Number(_p.getInt("sb_strike_cd_views")) === (_prevCv + 1) &&
              String(_p.getString("sb_strike_cd_last")).indexOf("strike=") >= 0
            );
            _p.putInt("sb_strike_cd_views", _prevCv);
            _p.putString("sb_strike_cd_last", _prevCl);
          }
        } catch (_e623) {
          _err623 = String(_e623);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_stHubOk && _buffOk && _cdOk),
          stHubOk: _stHubOk,
          buffOk: _buffOk,
          cdOk: _cdOk,
          err: _err623
        });
        return 1;
      }

      if (_action === "v063_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _masterOk = false;
        let _autoDefOk = false;
        let _qMenuOk = false;
        let _uniRepOk = false;
        let _err630 = "";
        try {
          if (typeof _sb_cmdMaster === "function") {
            let _prevMu = Number(_p.getInt("sb_master_uses"));
            let _prevMc = Number(_p.getInt("sb_master_cd_tick"));
            let _rMa = _sb_cmdMaster(_srv, _lvl, _p, _pl, "force");
            _masterOk = Boolean(
              _rMa && _rMa.ok &&
              Number(_p.getInt("sb_master_uses")) === (_prevMu + 1) &&
              Number(_p.getInt("sb_master_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_master_uses", _prevMu);
            _p.putInt("sb_master_cd_tick", _prevMc);
          }

          if (typeof _sb_cmdAutoDefense === "function") {
            let _prevAdOn = Boolean(_p.getBoolean("sb_auto_def_on"));
            let _prevAdTr = Number(_p.getInt("sb_auto_def_triggers"));
            let _prevAdCd = Number(_p.getInt("sb_auto_def_cd_tick"));
            let _rAd = _sb_cmdAutoDefense(_srv, _lvl, _p, _pl, "force");
            _autoDefOk = Boolean(
              _rAd && _rAd.ok &&
              Boolean(_p.getBoolean("sb_auto_def_on")) === true &&
              Number(_p.getInt("sb_auto_def_triggers")) === (_prevAdTr + 1) &&
              Number(_p.getInt("sb_auto_def_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putBoolean("sb_auto_def_on", _prevAdOn);
            _p.putInt("sb_auto_def_triggers", _prevAdTr);
            _p.putInt("sb_auto_def_cd_tick", _prevAdCd);
          }

          if (typeof _sb_cmdQuickMenu === "function") {
            let _prevQv = Number(_p.getInt("sb_qmenu_views"));
            let _prevQl = String(_p.getString("sb_qmenu_last") || "");
            let _rQm = _sb_cmdQuickMenu(_srv, _p, _pl);
            _qMenuOk = Boolean(
              _rQm && _rQm.ok &&
              Number(_p.getInt("sb_qmenu_views")) === (_prevQv + 1) &&
              String(_p.getString("sb_qmenu_last")).indexOf("v0.63|") >= 0
            );
            _p.putInt("sb_qmenu_views", _prevQv);
            _p.putString("sb_qmenu_last", _prevQl);
          }

          if (typeof _sb_cmdUnifiedReport === "function") {
            let _prevRv = Number(_p.getInt("sb_uni_rep_views"));
            let _prevRl = String(_p.getString("sb_uni_rep_last") || "");
            let _rUr = _sb_cmdUnifiedReport(_srv, _lvl, _p, _pl);
            _uniRepOk = Boolean(
              _rUr && _rUr.ok &&
              Number(_p.getInt("sb_uni_rep_views")) === (_prevRv + 1) &&
              String(_p.getString("sb_uni_rep_last")).indexOf("core=") >= 0
            );
            _p.putInt("sb_uni_rep_views", _prevRv);
            _p.putString("sb_uni_rep_last", _prevRl);
          }
        } catch (_e630) {
          _err630 = String(_e630);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_masterOk && _autoDefOk && _qMenuOk && _uniRepOk),
          masterOk: _masterOk,
          autoDefOk: _autoDefOk,
          qMenuOk: _qMenuOk,
          uniRepOk: _uniRepOk,
          err: _err630
        });
        return 1;
      }

      if (_action === "v063_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _buxOk = false;
        let _uiOk = false;
        let _ilogOk = false;
        let _err631 = "";
        try {
          if (typeof _sb_cmdBlockUx === "function") {
            let _prevBs = Number(_p.getInt("sb_bux_scans"));
            let _prevBl = String(_p.getString("sb_bux_last_scan") || "");
            let _prevBc = Number(_p.getInt("sb_bux_cd_tick"));
            let _rBx = _sb_cmdBlockUx(_srv, _lvl, _p, _pl, "force");
            _buxOk = Boolean(
              _rBx && _rBx.ok &&
              Number(_p.getInt("sb_bux_scans")) === (_prevBs + 1) &&
              String(_p.getString("sb_bux_last_scan")).indexOf("core=") >= 0 &&
              Number(_p.getInt("sb_bux_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_bux_scans", _prevBs);
            _p.putString("sb_bux_last_scan", _prevBl);
            _p.putInt("sb_bux_cd_tick", _prevBc);
          }

          if (typeof _sb_cmdUiScale === "function") {
            let _prevUm = String(_p.getString("sb_ui_mode") || "");
            let _prevUc = Number(_p.getInt("sb_ui_mode_changes"));
            let _rUi = _sb_cmdUiScale(_srv, _p, _pl, "detailed");
            _uiOk = Boolean(
              _rUi && _rUi.ok &&
              String(_p.getString("sb_ui_mode")) === "detailed" &&
              Number(_p.getInt("sb_ui_mode_changes")) === (_prevUc + 1)
            );
            _p.putString("sb_ui_mode", _prevUm);
            _p.putInt("sb_ui_mode_changes", _prevUc);
          }

          if (typeof _sb_cmdInteractLog === "function") {
            let _prevIv = Number(_p.getInt("sb_ilog_views"));
            let _prevIl = String(_p.getString("sb_ilog_last") || "");
            let _rIl = _sb_cmdInteractLog(_srv, _p, _pl);
            _ilogOk = Boolean(
              _rIl && _rIl.ok &&
              Number(_p.getInt("sb_ilog_views")) === (_prevIv + 1) &&
              String(_p.getString("sb_ilog_last")).indexOf("barrel=") >= 0
            );
            _p.putInt("sb_ilog_views", _prevIv);
            _p.putString("sb_ilog_last", _prevIl);
          }
        } catch (_e631) {
          _err631 = String(_e631);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_buxOk && _uiOk && _ilogOk),
          buxOk: _buxOk,
          uiOk: _uiOk,
          ilogOk: _ilogOk,
          err: _err631
        });
        return 1;
      }

      if (_action === "v063_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _qgOk = false;
        let _qsOk = false;
        let _qtOk = false;
        let _err632 = "";
        try {
          if (typeof _sb_cmdQuestGuide === "function") {
            let _prevGv = Number(_p.getInt("sb_qguide_views"));
            let _prevGs = String(_p.getString("sb_qguide_stage") || "");
            let _prevGl = String(_p.getString("sb_qguide_last") || "");
            let _rQg = _sb_cmdQuestGuide(_srv, _lvl, _p, _pl, "force");
            _qgOk = Boolean(
              _rQg && _rQg.ok &&
              Number(_p.getInt("sb_qguide_views")) === (_prevGv + 1) &&
              String(_p.getString("sb_qguide_stage")).indexOf("ch") === 0
            );
            _p.putInt("sb_qguide_views", _prevGv);
            _p.putString("sb_qguide_stage", _prevGs);
            _p.putString("sb_qguide_last", _prevGl);
          }

          if (typeof _sb_cmdQuestSync === "function") {
            let _prevSr = Number(_p.getInt("sb_qsync_runs"));
            let _prevSc = Number(_p.getInt("sb_qsync_cd_tick"));
            let _rQs = _sb_cmdQuestSync(_srv, _lvl, _p, _pl, "force");
            _qsOk = Boolean(
              _rQs && _rQs.ok &&
              Number(_p.getInt("sb_qsync_runs")) === (_prevSr + 1) &&
              Number(_p.getInt("sb_qsync_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_qsync_runs", _prevSr);
            _p.putInt("sb_qsync_cd_tick", _prevSc);
          }

          if (typeof _sb_cmdQuestTips === "function") {
            let _prevTv = Number(_p.getInt("sb_qtips_views"));
            let _prevTl = String(_p.getString("sb_qtips_last") || "");
            let _rQt = _sb_cmdQuestTips(_srv, _p, _pl, "defense");
            _qtOk = Boolean(
              _rQt && _rQt.ok &&
              Number(_p.getInt("sb_qtips_views")) === (_prevTv + 1) &&
              String(_p.getString("sb_qtips_last")) === "defense"
            );
            _p.putInt("sb_qtips_views", _prevTv);
            _p.putString("sb_qtips_last", _prevTl);
          }
        } catch (_e632) {
          _err632 = String(_e632);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_qgOk && _qsOk && _qtOk),
          qgOk: _qgOk,
          qsOk: _qsOk,
          qtOk: _qtOk,
          err: _err632
        });
        return 1;
      }

      if (_action === "v063_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _hcOk = false;
        let _fltOk = false;
        let _sbOk = false;
        let _err633 = "";
        try {
          if (typeof _sb_cmdHudCard === "function") {
            let _prevHv = Number(_p.getInt("sb_hudcard_views"));
            let _prevHl = String(_p.getString("sb_hudcard_last") || "");
            let _rHc = _sb_cmdHudCard(_srv, _lvl, _p, _pl, "force");
            _hcOk = Boolean(
              _rHc && _rHc.ok &&
              Number(_p.getInt("sb_hudcard_views")) === (_prevHv + 1) &&
              String(_p.getString("sb_hudcard_last")).indexOf("core=") >= 0
            );
            _p.putInt("sb_hudcard_views", _prevHv);
            _p.putString("sb_hudcard_last", _prevHl);
          }

          if (typeof _sb_cmdAlertFilter === "function") {
            let _prevAf = String(_p.getString("sb_alert_filter") || "");
            let _prevAc = Number(_p.getInt("sb_alert_filter_changes"));
            let _rAf = _sb_cmdAlertFilter(_srv, _p, _pl, "warn_only");
            _fltOk = Boolean(
              _rAf && _rAf.ok &&
              String(_p.getString("sb_alert_filter")) === "warn_only" &&
              Number(_p.getInt("sb_alert_filter_changes")) === (_prevAc + 1)
            );
            _p.putString("sb_alert_filter", _prevAf);
            _p.putInt("sb_alert_filter_changes", _prevAc);
          }

          if (typeof _sb_cmdShortcutBar === "function") {
            let _prevSv = Number(_p.getInt("sb_sbar_views"));
            let _prevSl = String(_p.getString("sb_sbar_last") || "");
            let _rSb = _sb_cmdShortcutBar(_srv, _p, _pl);
            _sbOk = Boolean(
              _rSb && _rSb.ok &&
              Number(_p.getInt("sb_sbar_views")) === (_prevSv + 1) &&
              String(_p.getString("sb_sbar_last")).indexOf("bar#") >= 0
            );
            _p.putInt("sb_sbar_views", _prevSv);
            _p.putString("sb_sbar_last", _prevSl);
          }
        } catch (_e633) {
          _err633 = String(_e633);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_hcOk && _fltOk && _sbOk),
          hcOk: _hcOk,
          fltOk: _fltOk,
          sbOk: _sbOk,
          err: _err633
        });
        return 1;
      }

      if (_action === "v064_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _uxHubOk = false;
        let _uxAuditOk = false;
        let _err640 = "";
        try {
          if (typeof _sb_cmdUxHub === "function") {
            let _prevUu = Number(_p.getInt("sb_uxhub_uses"));
            let _prevUc = Number(_p.getInt("sb_uxhub_cd_tick"));
            let _prevSv = Number(_p.getInt("sb_sbar_views"));
            let _prevSl = String(_p.getString("sb_sbar_last") || "");
            let _rUh = _sb_cmdUxHub(_srv, _lvl, _p, _pl, "force");
            _uxHubOk = Boolean(
              _rUh && _rUh.ok &&
              Number(_p.getInt("sb_uxhub_uses")) === (_prevUu + 1) &&
              Number(_p.getInt("sb_uxhub_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_uxhub_uses", _prevUu);
            _p.putInt("sb_uxhub_cd_tick", _prevUc);
            _p.putInt("sb_sbar_views", _prevSv);
            _p.putString("sb_sbar_last", _prevSl);
          }

          if (typeof _sb_cmdUxAudit === "function") {
            let _prevAv = Number(_p.getInt("sb_uxaudit_views"));
            let _prevAl = String(_p.getString("sb_uxaudit_last") || "");
            let _rUa = _sb_cmdUxAudit(_srv, _lvl, _p, _pl);
            _uxAuditOk = Boolean(
              _rUa && _rUa.ok &&
              Number(_p.getInt("sb_uxaudit_views")) === (_prevAv + 1) &&
              String(_p.getString("sb_uxaudit_last")).indexOf("clicks=") >= 0
            );
            _p.putInt("sb_uxaudit_views", _prevAv);
            _p.putString("sb_uxaudit_last", _prevAl);
          }
        } catch (_e640) {
          _err640 = String(_e640);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_uxHubOk && _uxAuditOk),
          uxHubOk: _uxHubOk,
          uxAuditOk: _uxAuditOk,
          err: _err640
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

      if (_action === "v064_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _mHubOk = false;
        let _pwrBalOk = false;
        let _prodOk = false;
        let _err642 = "";
        try {
          if (typeof _sb_cmdMinerHub === "function") {
            let _prevMu = Number(_p.getInt("sb_minerhub_uses"));
            let _prevMc = Number(_p.getInt("sb_minerhub_cd_tick"));
            let _prevMl = String(_p.getString("sb_minerhub_last") || "");
            let _rMh = _sb_cmdMinerHub(_srv, _lvl, _p, _pl, "force");
            _mHubOk = Boolean(
              _rMh && _rMh.ok &&
              Number(_p.getInt("sb_minerhub_uses")) === (_prevMu + 1) &&
              Number(_p.getInt("sb_minerhub_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_minerhub_uses", _prevMu);
            _p.putInt("sb_minerhub_cd_tick", _prevMc);
            _p.putString("sb_minerhub_last", _prevMl);
          }

          if (typeof _sb_cmdPowerBalance === "function") {
            let _prevPm = String(_p.getString("sb_pwr_bal_mode") || "");
            let _prevPc = Number(_p.getInt("sb_pwr_bal_changes"));
            let _rPb = _sb_cmdPowerBalance(_srv, _p, _pl, "industry");
            _pwrBalOk = Boolean(
              _rPb && _rPb.ok &&
              String(_p.getString("sb_pwr_bal_mode")) === "industry" &&
              Number(_p.getInt("sb_pwr_bal_changes")) === (_prevPc + 1)
            );
            _p.putString("sb_pwr_bal_mode", _prevPm);
            _p.putInt("sb_pwr_bal_changes", _prevPc);
          }

          if (typeof _sb_cmdProdSummary === "function") {
            let _prevPv = Number(_p.getInt("sb_prod_views"));
            let _prevPl = String(_p.getString("sb_prod_last") || "");
            let _rPs = _sb_cmdProdSummary(_srv, _p, _pl);
            _prodOk = Boolean(
              _rPs && _rPs.ok &&
              Number(_p.getInt("sb_prod_views")) === (_prevPv + 1) &&
              String(_p.getString("sb_prod_last")).indexOf("pwr=") >= 0
            );
            _p.putInt("sb_prod_views", _prevPv);
            _p.putString("sb_prod_last", _prevPl);
          }
        } catch (_e642) {
          _err642 = String(_e642);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_mHubOk && _pwrBalOk && _prodOk),
          mHubOk: _mHubOk,
          pwrBalOk: _pwrBalOk,
          prodOk: _prodOk,
          err: _err642
        });
        return 1;
      }

      if (_action === "v064_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bpOk = false;
        let _srOk = false;
        let _blOk = false;
        let _err643 = "";
        try {
          if (typeof _sb_cmdBuildPlanner === "function") {
            let _prevBc = Number(_p.getInt("sb_bplan_checks"));
            let _prevBl = String(_p.getString("sb_bplan_last") || "");
            let _prevBcd = Number(_p.getInt("sb_bplan_cd_tick"));
            let _rBp = _sb_cmdBuildPlanner(_srv, _lvl, _p, _pl, "force");
            _bpOk = Boolean(
              _rBp && _rBp.ok &&
              Number(_p.getInt("sb_bplan_checks")) === (_prevBc + 1) &&
              String(_p.getString("sb_bplan_last")).indexOf("next=") >= 0 &&
              Number(_p.getInt("sb_bplan_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_bplan_checks", _prevBc);
            _p.putString("sb_bplan_last", _prevBl);
            _p.putInt("sb_bplan_cd_tick", _prevBcd);
          }

          if (typeof _sb_cmdSiteRepair === "function") {
            let _prevSu = Number(_p.getInt("sb_srep_uses"));
            let _prevSc = Number(_p.getInt("sb_srep_cd_tick"));
            let _prevGn = Number(_p.getInt("sb_gate_hp_north"));
            let _prevGs = Number(_p.getInt("sb_gate_hp_south"));
            let _prevGe = Number(_p.getInt("sb_gate_hp_east"));
            let _prevGw = Number(_p.getInt("sb_gate_hp_west"));
            let _rSr = _sb_cmdSiteRepair(_srv, _lvl, _p, _pl, "force");
            _srOk = Boolean(
              _rSr && _rSr.ok &&
              Number(_p.getInt("sb_srep_uses")) === (_prevSu + 1) &&
              Number(_p.getInt("sb_srep_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_srep_uses", _prevSu);
            _p.putInt("sb_srep_cd_tick", _prevSc);
            _p.putInt("sb_gate_hp_north", _prevGn);
            _p.putInt("sb_gate_hp_south", _prevGs);
            _p.putInt("sb_gate_hp_east", _prevGe);
            _p.putInt("sb_gate_hp_west", _prevGw);
          }

          if (typeof _sb_cmdBuildLog === "function") {
            let _prevLv = Number(_p.getInt("sb_blog_views"));
            let _prevLl = String(_p.getString("sb_blog_last") || "");
            let _rBl = _sb_cmdBuildLog(_srv, _p, _pl);
            _blOk = Boolean(
              _rBl && _rBl.ok &&
              Number(_p.getInt("sb_blog_views")) === (_prevLv + 1) &&
              String(_p.getString("sb_blog_last")).indexOf("ae2=") >= 0
            );
            _p.putInt("sb_blog_views", _prevLv);
            _p.putString("sb_blog_last", _prevLl);
          }
        } catch (_e643) {
          _err643 = String(_e643);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_bpOk && _srOk && _blOk),
          bpOk: _bpOk,
          srOk: _srOk,
          blOk: _blOk,
          err: _err643
        });
        return 1;
      }

      if (_action === "v065_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _fmOk = false;
        let _faOk = false;
        let _err650 = "";
        try {
          if (typeof _sb_cmdFactoryMaster === "function") {
            let _prevFu = Number(_p.getInt("sb_fmaster_uses"));
            let _prevFc = Number(_p.getInt("sb_fmaster_cd_tick"));
            let _prevPv = Number(_p.getInt("sb_prod_views"));
            let _prevPl = String(_p.getString("sb_prod_last") || "");
            let _rFm = _sb_cmdFactoryMaster(_srv, _lvl, _p, _pl, "force");
            _fmOk = Boolean(
              _rFm && _rFm.ok &&
              Number(_p.getInt("sb_fmaster_uses")) === (_prevFu + 1) &&
              Number(_p.getInt("sb_fmaster_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_fmaster_uses", _prevFu);
            _p.putInt("sb_fmaster_cd_tick", _prevFc);
            _p.putInt("sb_prod_views", _prevPv);
            _p.putString("sb_prod_last", _prevPl);
          }

          if (typeof _sb_cmdFactoryAudit === "function") {
            let _prevAv = Number(_p.getInt("sb_faudit_views"));
            let _prevAl = String(_p.getString("sb_faudit_last") || "");
            let _rFa = _sb_cmdFactoryAudit(_srv, _lvl, _p, _pl);
            _faOk = Boolean(
              _rFa && _rFa.ok &&
              Number(_p.getInt("sb_faudit_views")) === (_prevAv + 1) &&
              String(_p.getString("sb_faudit_last")).indexOf("ae2=") >= 0
            );
            _p.putInt("sb_faudit_views", _prevAv);
            _p.putString("sb_faudit_last", _prevAl);
          }
        } catch (_e650) {
          _err650 = String(_e650);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_fmOk && _faOk),
          fmOk: _fmOk,
          faOk: _faOk,
          err: _err650
        });
        return 1;
      }

      if (_action === "v065_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _expHubOk = false;
        let _roleOk = false;
        let _err651 = "";
        try {
          if (typeof _sb_cmdExpeditionHub === "function") {
            let _prevEr = Number(_p.getInt("sb_exphub_rallies"));
            let _prevEc = Number(_p.getInt("sb_exphub_cd_tick"));
            let _prevEl = String(_p.getString("sb_exphub_last") || "");
            let _rEh = _sb_cmdExpeditionHub(_srv, _lvl, _p, _pl, "force");
            _expHubOk = Boolean(
              _rEh && _rEh.ok &&
              Number(_p.getInt("sb_exphub_rallies")) === (_prevEr + 1) &&
              String(_p.getString("sb_exphub_last")).indexOf("role=") >= 0 &&
              Number(_p.getInt("sb_exphub_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_exphub_rallies", _prevEr);
            _p.putInt("sb_exphub_cd_tick", _prevEc);
            _p.putString("sb_exphub_last", _prevEl);
          }

          if (typeof _sb_cmdSquadRole === "function") {
            let _prevSr = String(_p.getString("sb_squad_role") || "");
            let _prevSc = Number(_p.getInt("sb_squad_role_changes"));
            let _rSr = _sb_cmdSquadRole(_srv, _p, _pl, "medic");
            _roleOk = Boolean(
              _rSr && _rSr.ok &&
              String(_p.getString("sb_squad_role")) === "medic" &&
              Number(_p.getInt("sb_squad_role_changes")) === (_prevSc + 1)
            );
            _p.putString("sb_squad_role", _prevSr);
            _p.putInt("sb_squad_role_changes", _prevSc);
          }
        } catch (_e651) {
          _err651 = String(_e651);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_expHubOk && _roleOk),
          expHubOk: _expHubOk,
          roleOk: _roleOk,
          err: _err651
        });
        return 1;
      }

      if (_action === "v065_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _opSupOk = false;
        let _routeOk = false;
        let _boardOk = false;
        let _err652 = "";
        try {
          if (typeof _sb_cmdOutpostSupply === "function") {
            let _prevOd = Number(_p.getInt("sb_opsup_drops"));
            let _prevOc = Number(_p.getInt("sb_opsup_cd_tick"));
            let _prevOl = String(_p.getString("sb_opsup_last") || "");
            let _rOs = _sb_cmdOutpostSupply(_srv, _lvl, _p, _pl, "force");
            _opSupOk = Boolean(
              _rOs && _rOs.ok &&
              Number(_p.getInt("sb_opsup_drops")) === (_prevOd + 1) &&
              Number(_p.getInt("sb_opsup_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_opsup_drops", _prevOd);
            _p.putInt("sb_opsup_cd_tick", _prevOc);
            _p.putString("sb_opsup_last", _prevOl);
          }

          if (typeof _sb_cmdSupplyRoute === "function") {
            let _prevSd = String(_p.getString("sb_sroute_dir") || "");
            let _prevSc = Number(_p.getInt("sb_sroute_changes"));
            let _rSr = _sb_cmdSupplyRoute(_srv, _p, _pl, "south");
            _routeOk = Boolean(
              _rSr && _rSr.ok &&
              String(_p.getString("sb_sroute_dir")) === "south" &&
              Number(_p.getInt("sb_sroute_changes")) === (_prevSc + 1)
            );
            _p.putString("sb_sroute_dir", _prevSd);
            _p.putInt("sb_sroute_changes", _prevSc);
          }

          if (typeof _sb_cmdOutpostBoard === "function") {
            let _prevBv = Number(_p.getInt("sb_opboard_views"));
            let _prevBl = String(_p.getString("sb_opboard_last") || "");
            let _rOb = _sb_cmdOutpostBoard(_srv, _p, _pl);
            _boardOk = Boolean(
              _rOb && _rOb.ok &&
              Number(_p.getInt("sb_opboard_views")) === (_prevBv + 1) &&
              String(_p.getString("sb_opboard_last")).indexOf("dir=") >= 0
            );
            _p.putInt("sb_opboard_views", _prevBv);
            _p.putString("sb_opboard_last", _prevBl);
          }
        } catch (_e652) {
          _err652 = String(_e652);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_opSupOk && _routeOk && _boardOk),
          opSupOk: _opSupOk,
          routeOk: _routeOk,
          boardOk: _boardOk,
          err: _err652
        });
        return 1;
      }

      if (_action === "v065_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _vehOk = false;
        let _docOk = false;
        let _cnvOk = false;
        let _err653 = "";
        try {
          if (typeof _sb_cmdVehHub === "function") {
            let _prevVu = Number(_p.getInt("sb_vehhub_uses"));
            let _prevVc = Number(_p.getInt("sb_vehhub_cd_tick"));
            let _prevVl = String(_p.getString("sb_vehhub_last") || "");
            let _rVh = _sb_cmdVehHub(_srv, _lvl, _p, _pl, "force");
            _vehOk = Boolean(
              _rVh && _rVh.ok &&
              Number(_p.getInt("sb_vehhub_uses")) === (_prevVu + 1) &&
              Number(_p.getInt("sb_vehhub_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_vehhub_uses", _prevVu);
            _p.putInt("sb_vehhub_cd_tick", _prevVc);
            _p.putString("sb_vehhub_last", _prevVl);
          }

          if (typeof _sb_cmdVehDoctrine === "function") {
            let _prevVd = String(_p.getString("sb_veh_doc") || "");
            let _prevVc = Number(_p.getInt("sb_veh_doc_changes"));
            let _rVd = _sb_cmdVehDoctrine(_srv, _p, _pl, "escort");
            _docOk = Boolean(
              _rVd && _rVd.ok &&
              String(_p.getString("sb_veh_doc")) === "escort" &&
              Number(_p.getInt("sb_veh_doc_changes")) === (_prevVc + 1)
            );
            _p.putString("sb_veh_doc", _prevVd);
            _p.putInt("sb_veh_doc_changes", _prevVc);
          }

          if (typeof _sb_cmdConvoyLog === "function") {
            let _prevCv = Number(_p.getInt("sb_convoy_views"));
            let _prevCl = String(_p.getString("sb_convoy_last") || "");
            let _rCl = _sb_cmdConvoyLog(_srv, _p, _pl);
            _cnvOk = Boolean(
              _rCl && _rCl.ok &&
              Number(_p.getInt("sb_convoy_views")) === (_prevCv + 1) &&
              String(_p.getString("sb_convoy_last")).indexOf("veh=") >= 0
            );
            _p.putInt("sb_convoy_views", _prevCv);
            _p.putString("sb_convoy_last", _prevCl);
          }
        } catch (_e653) {
          _err653 = String(_e653);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_vehOk && _docOk && _cnvOk),
          vehOk: _vehOk,
          docOk: _docOk,
          cnvOk: _cnvOk,
          err: _err653
        });
        return 1;
      }

      if (_action === "v066_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _wfmOk = false;
        let _wfaOk = false;
        let _err660 = "";
        try {
          if (typeof _sb_cmdWarfrontMaster === "function") {
            let _prevWu = Number(_p.getInt("sb_wfmaster_uses"));
            let _prevWc = Number(_p.getInt("sb_wfmaster_cd_tick"));
            let _prevCv = Number(_p.getInt("sb_convoy_views"));
            let _prevCl = String(_p.getString("sb_convoy_last") || "");
            let _rWm = _sb_cmdWarfrontMaster(_srv, _lvl, _p, _pl, "force");
            _wfmOk = Boolean(
              _rWm && _rWm.ok &&
              Number(_p.getInt("sb_wfmaster_uses")) === (_prevWu + 1) &&
              Number(_p.getInt("sb_wfmaster_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_wfmaster_uses", _prevWu);
            _p.putInt("sb_wfmaster_cd_tick", _prevWc);
            _p.putInt("sb_convoy_views", _prevCv);
            _p.putString("sb_convoy_last", _prevCl);
          }

          if (typeof _sb_cmdWarfrontAudit === "function") {
            let _prevAv = Number(_p.getInt("sb_wfaudit_views"));
            let _prevAl = String(_p.getString("sb_wfaudit_last") || "");
            let _rWa = _sb_cmdWarfrontAudit(_srv, _lvl, _p, _pl);
            _wfaOk = Boolean(
              _rWa && _rWa.ok &&
              Number(_p.getInt("sb_wfaudit_views")) === (_prevAv + 1) &&
              String(_p.getString("sb_wfaudit_last")).indexOf("ops=") >= 0
            );
            _p.putInt("sb_wfaudit_views", _prevAv);
            _p.putString("sb_wfaudit_last", _prevAl);
          }
        } catch (_e660) {
          _err660 = String(_e660);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_wfmOk && _wfaOk),
          wfmOk: _wfmOk,
          wfaOk: _wfaOk,
          err: _err660
        });
        return 1;
      }

      if (_action === "v066_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _lbalOk = false;
        let _err661 = "";
        try {
          if (typeof _sb_cmdLaneBalance === "function") {
            let _prevBv = Number(_p.getInt("sb_lbal_views"));
            let _prevBl = String(_p.getString("sb_lbal_last") || "");
            let _rLb = _sb_cmdLaneBalance(_srv, _lvl, _p, _pl);
            _lbalOk = Boolean(
              _rLb && _rLb.ok &&
              Number(_p.getInt("sb_lbal_views")) === (_prevBv + 1) &&
              String(_p.getString("sb_lbal_last")).indexOf("cap=") >= 0
            );
            _p.putInt("sb_lbal_views", _prevBv);
            _p.putString("sb_lbal_last", _prevBl);
          }
        } catch (_e661) {
          _err661 = String(_e661);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_lbalOk),
          lbalOk: _lbalOk,
          err: _err661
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
        let _regenOk = false;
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

          if (typeof _sb_cmdCoreRegen === "function") {
            let _prevRv = Number(_p.getInt("sb_core_regen_views"));
            let _prevRl = String(_p.getString("sb_core_regen_last") || "");
            let _rRg = _sb_cmdCoreRegen(_srv, _p, _pl);
            _regenOk = Boolean(
              _rRg && _rRg.ok &&
              Number(_p.getInt("sb_core_regen_views")) === (_prevRv + 1) &&
              String(_p.getString("sb_core_regen_last")).indexOf("rate=") >= 0
            );
            _p.putInt("sb_core_regen_views", _prevRv);
            _p.putString("sb_core_regen_last", _prevRl);
          }
        } catch (_e663) {
          _err663 = String(_e663);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_kitOk && _regenOk),
          kitOk: _kitOk,
          regenOk: _regenOk,
          err: _err663
        });
        return 1;
      }

      if (_action === "v067_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _bhOk = false;
        let _err670 = "";
        try {
          if (typeof _sb_cmdBalanceHub === "function") {
            let _prevBu = Number(_p.getInt("sb_balhub_uses"));
            let _prevBl = String(_p.getString("sb_balhub_last") || "");
            let _prevBc = Number(_p.getInt("sb_balhub_cd_tick"));
            let _rBh = _sb_cmdBalanceHub(_srv, _lvl, _p, _pl, "force");
            _bhOk = Boolean(
              _rBh && _rBh.ok &&
              Number(_p.getInt("sb_balhub_uses")) === (_prevBu + 1) &&
              String(_p.getString("sb_balhub_last")).indexOf("cap=6") >= 0 &&
              Number(_p.getInt("sb_balhub_cd_tick")) > Number(_srv.tickCount)
            );
            _p.putInt("sb_balhub_uses", _prevBu);
            _p.putString("sb_balhub_last", _prevBl);
            _p.putInt("sb_balhub_cd_tick", _prevBc);
          }
        } catch (_e670) {
          _err670 = String(_e670);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_bhOk),
          bhOk: _bhOk,
          err: _err670
        });
        return 1;
      }

      if (_action === "v067_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _qolOk = false;
        let _downedRuleOk = false;
        let _err671 = "";
        try {
          if (typeof _sb_cmdQolCheck === "function") {
            let _prevQv = Number(_p.getInt("sb_qol_views"));
            let _prevQl = String(_p.getString("sb_qol_last") || "");
            let _rQl = _sb_cmdQolCheck(_srv, _p, _pl);
            _qolOk = Boolean(
              _rQl && _rQl.ok &&
              Number(_p.getInt("sb_qol_views")) === (_prevQv + 1) &&
              String(_p.getString("sb_qol_last")).indexOf("downed=pistol_3grenade_medkit") >= 0
            );
            _p.putInt("sb_qol_views", _prevQv);
            _p.putString("sb_qol_last", _prevQl);
          }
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
          ok: Boolean(_qolOk && _downedRuleOk),
          qolOk: _qolOk,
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
        let _roadOk = false;
        let _gapOk = false;
        let _err673 = "";
        try {
          let _prevRv = Number(_p.getInt("sb_road_status_views"));
          let _prevRl = String(_p.getString("sb_road_status_last") || "");
          if (typeof _sb_cmdRoadStatus === "function") {
            let _rRd = _sb_cmdRoadStatus(_srv, _p, _pl);
            _roadOk = Boolean(
              _rRd && _rRd.ok &&
              Number(_p.getInt("sb_road_status_views")) === (_prevRv + 1) &&
              String(_p.getString("sb_road_status_last")).indexOf("grade=1:3") >= 0
            );
          }
          if (typeof _sb_isOutpostRoadGap === "function") {
            _gapOk = Boolean(
              _sb_isOutpostRoadGap(0, -11, "east") &&
              _sb_isOutpostRoadGap(2, 11, "south") &&
              !_sb_isOutpostRoadGap(6, 11, "east") &&
              _sb_isOutpostRoadGap(-11, -11, "center") &&
              _sb_isOutpostRoadGap(11, 11, "center") &&
              !_sb_isOutpostRoadGap(-11, 11, "center")
            );
          }
          _p.putInt("sb_road_status_views", _prevRv);
          _p.putString("sb_road_status_last", _prevRl);
        } catch (_e673) {
          _err673 = String(_e673);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_roadOk && _gapOk),
          roadOk: _roadOk,
          gapOk: _gapOk,
          err: _err673
        });
        return 1;
      }

      if (_action === "v068_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _auditOk = false;
        let _bossHudOk = false;
        let _err680 = "";
        try {
          let _prevPv = Number(_p.getInt("sb_polish_audit_views"));
          let _prevPl = String(_p.getString("sb_polish_audit_last") || "");
          if (typeof _sb_cmdPolishAudit === "function") {
            let _rPa = _sb_cmdPolishAudit(_srv, _lvl, _p, _pl);
            _auditOk = Boolean(
              _rPa && _rPa.ok &&
              Number(_p.getInt("sb_polish_audit_views")) === (_prevPv + 1) &&
              String(_p.getString("sb_polish_audit_last")).indexOf("overhead_boss=true") >= 0 &&
              String(_p.getString("sb_polish_audit_last")).indexOf("mutant_revive_cap=3") >= 0
            );
          }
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
          _bossHudOk = (_eRes >= 0 && _bar0 === null);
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

      if (_action === "v068_1_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _layoutOk = false;
        let _err681 = "";
        try {
          let _prevLv = Number(_p.getInt("sb_layout_check_views"));
          let _prevLl = String(_p.getString("sb_layout_check_last") || "");
          if (typeof _sb_cmdLayoutCheck === "function") {
            let _rLc = _sb_cmdLayoutCheck(_srv, _p, _pl);
            _layoutOk = Boolean(
              _rLc && _rLc.ok && _rLc.roofOk &&
              _rLc.tpMedicSep >= 11 && _rLc.mffsQmSep >= 8 &&
              Number(_p.getInt("sb_layout_check_views")) === (_prevLv + 1) &&
              String(_p.getString("sb_layout_check_last")).indexOf("roof_grounded=true") >= 0
            );
          }
          _p.putInt("sb_layout_check_views", _prevLv);
          _p.putString("sb_layout_check_last", _prevLl);
        } catch (_e681) {
          _err681 = String(_e681);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_layoutOk),
          layoutOk: _layoutOk,
          err: _err681
        });
        return 1;
      }

      if (_action === "v068_2_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _tpPanelOk = false;
        let _droneRegroupOk = false;
        let _protectMapOk = false;
        let _err682 = "";
        try {
          let _prevBuilt = Number(_p.getInt("sb_tempad_built"));
          let _prevOpens = Number(_p.getInt("sb_tp_panel_opens"));
          let _prevRegroups = Number(_p.getInt("sb_drone_regroups"));
          let _prevCd = Number(_p.getInt("sb_drone_regroup_cd"));
          let _prevLast = String(_p.getString("sb_facility_ux_last") || "");

          if (typeof _sb_cmdTpPanel === "function") {
            _p.putInt("sb_tempad_built", 1);
            let _rTp = _sb_cmdTpPanel(_srv, _lvl, _p, _pl);
            _tpPanelOk = Boolean(
              _rTp && _rTp.ok && _rTp.built &&
              Number(_p.getInt("sb_tp_panel_opens")) === (_prevOpens + 1) &&
              String(_p.getString("sb_facility_ux_last")).indexOf("tp_panel|") === 0
            );
          }

          if (typeof _sb_cmdDroneRegroup === "function") {
            let _rDr = _sb_cmdDroneRegroup(_srv, _lvl, _p, _pl, "force");
            _droneRegroupOk = Boolean(
              _rDr && _rDr.ok &&
              Number(_p.getInt("sb_drone_regroups")) === (_prevRegroups + 1) &&
              String(_p.getString("sb_facility_ux_last")).indexOf("drone_regroup|") === 0
            );
          }

          _protectMapOk = Boolean(
            typeof _SB_V068_2_PROTECTED_BLOCKS === "object" &&
            _SB_V068_2_PROTECTED_BLOCKS["tempad:timedoor_projector"] &&
            _SB_V068_2_PROTECTED_BLOCKS["celestech:drone_hangar"] &&
            _SB_V068_2_PROTECTED_BLOCKS["celestech:stellar_cannon"] &&
            _SB_V068_2_PROTECTED_BLOCKS["celestech:chip_bank"]
          );

          _p.putInt("sb_tempad_built", _prevBuilt);
          _p.putInt("sb_tp_panel_opens", _prevOpens);
          _p.putInt("sb_drone_regroups", _prevRegroups);
          _p.putInt("sb_drone_regroup_cd", _prevCd);
          _p.putString("sb_facility_ux_last", _prevLast);
        } catch (_e682) {
          _err682 = String(_e682);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_tpPanelOk && _droneRegroupOk && _protectMapOk),
          tpPanelOk: _tpPanelOk,
          droneRegroupOk: _droneRegroupOk,
          protectMapOk: _protectMapOk,
          err: _err682
        });
        return 1;
      }

      if (_action === "v068_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _briefOk = false;
        let _autoToggleOk = false;
        let _airdropPingOk = false;
        let _err683 = "";
        try {
          let _prevViews = Number(_p.getInt("sb_brief_views"));
          let _prevLastDay = Number(_p.getInt("sb_brief_last_day"));
          let _prevAutoOff = Number(_p.getInt("sb_brief_auto_off"));
          let _prevPings = Number(_p.getInt("sb_airdrop_pings"));
          let _prevPingCd = Number(_p.getInt("sb_airdrop_ping_cd"));
          let _prevBriefLast = String(_p.getString("sb_tactical_brief_last") || "");
          let _prevAdActive = Boolean(_p.getBoolean("sb_airdrop_active"));
          let _prevAx = Number(_p.getInt("sb_airdrop_x"));
          let _prevAy = Number(_p.getInt("sb_airdrop_y"));
          let _prevAz = Number(_p.getInt("sb_airdrop_z"));
          let _prevDirsDay = Number(_p.getInt("sb_attack_dirs_day"));
          let _prevDirs = String(_p.getString("sb_attack_dirs") || "");

          if (typeof _sb_cmdTacticalBrief === "function") {
            let _rBr = _sb_cmdTacticalBrief(_srv, _lvl, _p, _pl, "panel");
            _briefOk = Boolean(
              _rBr && _rBr.ok &&
              Array.isArray(_rBr.dirs) && _rBr.dirs.length >= 1 &&
              Number(_p.getInt("sb_brief_views")) === (_prevViews + 1) &&
              String(_p.getString("sb_tactical_brief_last")).indexOf("brief|") === 0
            );
            let _rOff = _sb_cmdTacticalBrief(_srv, _lvl, _p, _pl, "auto_off");
            let _offVal = Number(_p.getInt("sb_brief_auto_off"));
            let _rOn = _sb_cmdTacticalBrief(_srv, _lvl, _p, _pl, "auto_on");
            let _onVal = Number(_p.getInt("sb_brief_auto_off"));
            _autoToggleOk = Boolean(_rOff && _rOff.ok && _offVal === 1 && _rOn && _rOn.ok && _onVal === 0);
          }

          if (typeof _sb_cmdAirdropPing === "function") {
            let _cx = _p.getInt("sb_core_x");
            let _cy = _p.getInt("sb_core_y");
            let _cz = _p.getInt("sb_core_z");
            _p.putBoolean("sb_airdrop_active", true);
            _p.putInt("sb_airdrop_x", _cx + 60);
            _p.putInt("sb_airdrop_y", _cy);
            _p.putInt("sb_airdrop_z", _cz + 60);
            let _rPing = _sb_cmdAirdropPing(_srv, _lvl, _p, _pl, "force");
            _airdropPingOk = Boolean(
              _rPing && _rPing.ok && _rPing.active && _rPing.pinged &&
              Number(_p.getInt("sb_airdrop_pings")) === (_prevPings + 1) &&
              String(_p.getString("sb_tactical_brief_last")).indexOf("airdrop_ping|") === 0
            );
          }

          _p.putInt("sb_brief_views", _prevViews);
          _p.putInt("sb_brief_last_day", _prevLastDay);
          _p.putInt("sb_brief_auto_off", _prevAutoOff);
          _p.putInt("sb_airdrop_pings", _prevPings);
          _p.putInt("sb_airdrop_ping_cd", _prevPingCd);
          _p.putString("sb_tactical_brief_last", _prevBriefLast);
          _p.putBoolean("sb_airdrop_active", _prevAdActive);
          _p.putInt("sb_airdrop_x", _prevAx);
          _p.putInt("sb_airdrop_y", _prevAy);
          _p.putInt("sb_airdrop_z", _prevAz);
          _p.putInt("sb_attack_dirs_day", _prevDirsDay);
          _p.putString("sb_attack_dirs", _prevDirs);
        } catch (_e683) {
          _err683 = String(_e683);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_briefOk && _autoToggleOk && _airdropPingOk),
          briefOk: _briefOk,
          autoToggleOk: _autoToggleOk,
          airdropPingOk: _airdropPingOk,
          err: _err683
        });
        return 1;
      }

      if (_action === "v069_0_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _auditOk = false;
        let _sanitizerOk = false;
        let _pruneOk = false;
        let _towerPresetOk = false;
        let _doorAndAlertOk = false;
        let _guardRecallOk = false;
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

          if (typeof _sb_cmdMobAudit === "function") {
            let _rAud = _sb_cmdMobAudit(_srv, _lvl, _p, _pl, "prune");
            _auditOk = Boolean(
              _rAud && _rAud.ok && _rAud.sanitizerOk &&
              Number(_p.getInt("sb_mob_audit_views")) === (_prevViews + 1) &&
              String(_p.getString("sb_playtest_fix_last")).indexOf("v069_0|") === 0
            );
          }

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

          if (typeof _sb_cmdGuardRecall === "function") {
            if (_pl != null) {
              let _prevRec = Number(_p.getInt("sb_guard_recalls"));
              let _prevOrdS = String(_p.getString("sb_squad_order") || "hold");
              let _prevOrdP = String(_pl.persistentData.getString("sb_squad_order") || "");
              let _prevCdG = Number(_pl.persistentData.getInt("sb_guard_recall_cd"));
              let _rRec = _sb_cmdGuardRecall(_srv, _lvl, _p, _pl, true);
              _guardRecallOk = Boolean(_rRec && _rRec.ok);
              _p.putInt("sb_guard_recalls", _prevRec);
              _p.putString("sb_squad_order", _prevOrdS);
              _pl.persistentData.putString("sb_squad_order", _prevOrdP);
              _pl.persistentData.putInt("sb_guard_recall_cd", _prevCdG);
            } else {
              _guardRecallOk = true;
            }
          }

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
            _oreGuardOk = Boolean(_nodes69 && _nodes69.length > 0 && _nodes69[0].x === (_cx - 36) && _sb_isInnerOrePad(-36, -36));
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

            let _retG = _lvl.createEntity("recruits:recruit_shieldman");
            if (_retG) {
              _retG.setPos(_cx69 + 18.5, _cy69 + 1.0, _cz69 + 0.5);
              _retG.addTag("sb_base_guard");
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
          ok: Boolean(_auditOk && _sanitizerOk && _pruneOk && _towerPresetOk && _doorAndAlertOk && _guardRecallOk && _weatherShieldOk && _oreGuardOk && _ae2DriveCellsOk && _shotgunBoltOk && _trashFilterOk && _wildNoCapOk && _guardReturnOk && _outpostBreachOk),
          auditOk: _auditOk,
          sanitizerOk: _sanitizerOk,
          pruneOk: _pruneOk,
          towerPresetOk: _towerPresetOk,
          doorAndAlertOk: _doorAndAlertOk,
          guardRecallOk: _guardRecallOk,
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
        let _noAerialTunnelOk = false;
        let _err691 = "";
        try {
          let _BpB = _sb_cls("com.starfall.bridge.StarfallBackpackBridge");
          if (_BpB && _pl) {
            let _rEq = String(_BpB.equipOrUpgradeBackpack(_pl, "sophisticatedbackpacks:backpack") || "");
            let _rUp = String(_BpB.equipOrUpgradeBackpack(_pl, "sophisticatedbackpacks:iron_backpack") || "");
            let _rFeed = String(_BpB.installBackpackUpgrade(_pl, "sophisticatedbackpacks:feeding_upgrade") || "");
            let _pCnt = Number(_BpB.setPlayerFeedingPaused(_pl, true) || 0);
            let _rCnt = Number(_BpB.setPlayerFeedingPaused(_pl, false) || 0);
            _backpackAutoEquipOk = Boolean(
              (_rEq === "OK_EQUIPPED" || _rEq === "ALREADY_OWNED") &&
              (_rUp === "OK_UPGRADED" || _rUp === "ALREADY_OWNED") &&
              (_rFeed === "OK_INSTALLED" || _rFeed === "ALREADY_INSTALLED") &&
              _pCnt >= 1 &&
              _rCnt >= 1
            );
            if (!_backpackAutoEquipOk) {
              _err691 += "bp=" + _rEq + "/" + _rUp + "/" + _rFeed + "/p=" + _pCnt + "/r=" + _rCnt + " ";
            }
            // Clean up any iron/basic backpack in curios back slot 0 or inventory
            try { _BpB.clearPlayerBackpacks(_pl); } catch (_eClBp) {}
          }

          if (typeof _sb_getCategoryShop === "function") {
            let _prevGsLv691 = Number(_p.getInt("sb_gunsmith_lv"));
            _p.putInt("sb_gunsmith_lv", 3);
            try {
              let _mg = _sb_getCategoryShop(_p, "med_gear", _pl);
              let _qmT = _sb_getCategoryShop(_p, "qm_tactical", _pl);
              let _dto = _sb_getCategoryShop(_p, "gs_dto", _pl);
              let _sights = _sb_getCategoryShop(_p, "gs_sights", _pl);
              let _mgStr = (_mg && _mg.recipes) ? _mg.recipes.join("\n") : "";
              let _qmStr = (_qmT && _qmT.recipes) ? _qmT.recipes.join("\n") : "";
              let _dtoStr = (_dto && _dto.recipes) ? _dto.recipes.join("\n") : "";
              let _sgStr = (_sights && _sights.recipes) ? _sights.recipes.join("\n") : "";

              _goldenAppleBulkOk = (_mgStr.indexOf('golden_apple",count:16') >= 0 && _mgStr.indexOf('golden_apple",count:32') >= 0 && _qmStr.indexOf('golden_apple",count:8') >= 0);

              let _tabsGs = (typeof _sb_getShopTabsForCat === "function") ? _sb_getShopTabsForCat("gs_guns") : [];
              let _hasDtoTab = false;
              for (let _ti = 0; _ti < _tabsGs.length; _ti++) {
                if (_tabsGs[_ti] && _tabsGs[_ti].catId === "gs_dto") {
                  _hasDtoTab = true;
                  break;
                }
              }
              _dtoAndAttachmentsOk = Boolean(
                _hasDtoTab &&
                _dtoStr.indexOf("daffas_arsenal:g36c") >= 0 &&
                _dtoStr.indexOf("daffas_arsenal:hk417") >= 0 &&
                _dtoStr.indexOf("daffas_arsenal:rpd") >= 0 &&
                _sgStr.indexOf("tacz:oem_stock_light") >= 0 &&
                _sgStr.indexOf("tacz:light_extended_mag_2") >= 0 &&
                _sgStr.indexOf("tacz:gun_smith_table") >= 0 &&
                _sgStr.indexOf("daffas_arsenal:reflect_redot") >= 0 &&
                _sgStr.indexOf("daffas_arsenal:scope_wawan2000") >= 0
              );
              if (!_dtoAndAttachmentsOk) {
                _err691 += "dtoTab=" + _hasDtoTab + " ";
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
          if (typeof _sb_getV0691FixSummary === "function") {
            let _sum91 = _sb_getV0691FixSummary();
            _noAerialTunnelOk = Boolean(_sum91 && _sum91.version === "0.69.1" && _sum91.fixes && _sum91.fixes.indexOf("warfront_no_aerial_tunnel_roof") >= 0);
          }
        } catch (_e691) {
          _err691 += String(_e691);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_backpackAutoEquipOk && _goldenAppleBulkOk && _c4AndCitadelDemoOk && _citadelArtilleryOk && _antiArmorThrottleOk && _dtoAndAttachmentsOk && _noAerialTunnelOk),
          backpackAutoEquipOk: _backpackAutoEquipOk,
          goldenAppleBulkOk: _goldenAppleBulkOk,
          c4AndCitadelDemoOk: _c4AndCitadelDemoOk,
          citadelArtilleryOk: _citadelArtilleryOk,
          antiArmorThrottleOk: _antiArmorThrottleOk,
          dtoAndAttachmentsOk: _dtoAndAttachmentsOk,
          noAerialTunnelOk: _noAerialTunnelOk,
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
        let _ae2StockOk = false;
        let _unifiedRepairOk = false;
        let _earlyFacilitiesOk = false;
        let _err702 = "";
        try {
          let _cx72 = Number(_p.getInt("sb_core_x"));
          let _cy72 = Number(_p.getInt("sb_core_y"));
          let _cz72 = Number(_p.getInt("sb_core_z"));
          if (typeof _sb_applyWeatherShieldAura === "function") {
            let _prevAu = Number(_p.getInt("sb_weather_shield_aura_ticks"));
            let _auRes = _sb_applyWeatherShieldAura(_srv, _lvl, _p, _cx72, _cy72, _cz72);
            let _hasRealPl = Boolean(_srv.players && _srv.players.size() > 0);
            let _plAuraOk = (!_hasRealPl || Number(_auRes.buffedPlayers) >= 1);
            let _anyAuraOk = (Number(_auRes.buffedPlayers) + Number(_auRes.buffedGuards)) >= 1;
            _weatherAuraOk = Boolean(_auRes && _auRes.ok && _plAuraOk && _anyAuraOk && Number(_p.getInt("sb_weather_shield_aura_ticks")) >= (_prevAu + 1));
            if (!_weatherAuraOk) _err702 += "aura=" + JSON.stringify(_auRes) + " ";
          }

          if (typeof _sb_cmdAe2Stock === "function") {
            let _prevQ = Number(_p.getInt("sb_ae2_stock_queries"));
            let _stRes = _sb_cmdAe2Stock(_srv, _lvl, _p, _pl, true);
            _ae2StockOk = Boolean(_stRes && _stRes.ok && Number(_stRes.queries) >= (_prevQ + 1));
            if (!_ae2StockOk) _err702 += "ae2stock=" + JSON.stringify(_stRes) + " ";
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
            let _prevRad = Boolean(_p.getBoolean("sb_early_watch_radar"));
            let _prevWire = Boolean(_p.getBoolean("sb_early_barbed_ring"));
            let _prevBench = Boolean(_p.getBoolean("sb_early_ammo_bench"));
            try {
              _p.putInt("sb_wall_lv", 0);
              _p.putBoolean("sb_early_med_tent", false);
              _p.putBoolean("sb_early_watch_radar", false);
              let _ce0 = (_sb_getCategoryShop(_p, "core_expand", _pl).recipes || []).join("\n");
              _p.putInt("sb_wall_lv", 1);
              _p.putBoolean("sb_early_barbed_ring", false);
              _p.putBoolean("sb_early_ammo_bench", false);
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
                _p.getBoolean("sb_early_med_tent") && _p.getBoolean("sb_early_watch_radar") &&
                _sum702 && _sum702.version === "0.70.2"
              );
              if (!_earlyFacilitiesOk) _err702 += "early=" + _hasShops + "/" + _builtMed + "/" + _builtRad + " ";
            } finally {
              try { _p.putInt("sb_wall_lv", _prevWlv); } catch (_eRw) {}
              try { _p.putBoolean("sb_early_med_tent", _prevMed); } catch (_eRm) {}
              try { _p.putBoolean("sb_early_watch_radar", _prevRad); } catch (_eRr) {}
              try { _p.putBoolean("sb_early_barbed_ring", _prevWire); } catch (_eRwr) {}
              try { _p.putBoolean("sb_early_ammo_bench", _prevBench); } catch (_eRb) {}
            }
          }
        } catch (_e702) {
          _err702 += String(_e702);
        }
        _e2e_reply(_ctx, {
          ok: Boolean(_weatherAuraOk && _ae2StockOk && _unifiedRepairOk && _earlyFacilitiesOk),
          weatherAuraOk: _weatherAuraOk,
          ae2StockOk: _ae2StockOk,
          unifiedRepairOk: _unifiedRepairOk,
          earlyFacilitiesOk: _earlyFacilitiesOk,
          err: _err702
        });
        return 1;
      }

      if (_action === "v070_3_verify") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _polishSummaryOk = false;
        let _earlyAndRepairShopOk = false;
        let _warfrontBuildOk = false;
        let _feedbackInboxOk = false;
        let _err703 = "";
        try {
          if (typeof _sb_getV0703Summary === "function") {
            let _sum703 = _sb_getV0703Summary();
            _polishSummaryOk = Boolean(_sum703 && _sum703.version === "0.70.3" && _sum703.pillars && _sum703.pillars.length === 5);
            if (!_polishSummaryOk) _err703 += "sum=" + JSON.stringify(_sum703) + " ";
          }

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
            _earlyAndRepairShopOk = Boolean(_hasCleanLabels && _ceShop.title.indexOf("celestech:") === -1 && _ceShop.title.indexOf("(可建") >= 0);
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
          ok: Boolean(_polishSummaryOk && _earlyAndRepairShopOk && _warfrontBuildOk && _feedbackInboxOk),
          polishSummaryOk: _polishSummaryOk,
          earlyAndRepairShopOk: _earlyAndRepairShopOk,
          warfrontBuildOk: _warfrontBuildOk,
          feedbackInboxOk: _feedbackInboxOk,
          err: _err703
        });
        return 1;
      }

      if (_action === "v071_1_verify") {
        let _sumOk711 = false;
        let _zhNamesOk = false;
        let _err711 = "";
        try {
          if (typeof _sb_getV0711Summary === "function") {
            let _s711 = _sb_getV0711Summary();
            _sumOk711 = Boolean(_s711 && _s711.version === "0.71.1" && _s711.pillars && _s711.pillars.length >= 2);
          }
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
        _e2e_reply(_ctx, { ok: Boolean(_sumOk711 && _zhNamesOk), summaryOk: _sumOk711, zhNamesOk: _zhNamesOk, err: _err711 });
        return 1;
      }

      if (_action === "v071_5_verify") {
        let _auditOk = false;
        let _fixOk = false;
        let _keepPlayerOk = false;
        let _statusOk = false;
        let _err715 = "";
        let _savedLanes = null;
        try {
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
            let _rB = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "bunker", _op35.idx, true);
            let _rM = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "medbay", _op35.idx, true);
            let _rA = _sb_applyOutpostSpec(_srv, _lvl, _p, _pl, "ae2_hub", _op35.idx, true);
            _specOk = Boolean(_rB && _rB.ok && _rM && _rM.ok && _rA && _rA.ok && String(_p.getString("sb_wf_spec_" + _op35.idx)) === "ae2_hub");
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
          for (let _zi = 0; _zi < 6; _zi++) {
            let _zx = _cx38s + 28;
            let _zz = _cz38s + _zi;
            let _zy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _zx, _zz) : _cy38s;
            let _zm = _lvl.createEntity("minecraft:zombie");
            if (_zm) {
              _zm.setPosition(_zx + 0.5, _zy, _zz + 0.5);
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
            let _zyC = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _cx38s + 5, _cz38s) : _cy38s;
            _zClose.setPosition(_cx38s + 5.5, _zyC, _cz38s + 0.5);
            _zClose.addTag("sb_land_raider");
            _zClose.addTag("sb_tri_mob");
            _zClose.addTag("sb_squad_e2e_test");
            _zClose.addTag("sb_contract_target");
            _zClose.addTag("sb_e2e_v38_mob");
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
        try {
          let _Swarm38 = _sb_cls("com.starfall.bridge.StarfallHordeSwarm");
          let _AABB38 = _sb_cls("net.minecraft.world.phys.AABB");
          let _scanBox = new _AABB38(_cx38 - 128, -64, _cz38 - 128, _cx38 + 128, _cy38 + 96, _cz38 + 128);
          let _nearAll = _lvl.getEntitiesWithin(_scanBox);
          let _toDiscard = [];
          for (let _fi = 0; _fi < _nearAll.size(); _fi++) {
            let _fe = _nearAll.get(_fi);
            if (_fe && _fe.tags && _fe.tags.contains("sb_e2e_v38_mob")) {
              _toDiscard.push(_fe);
            }
          }
          _found38 = _toDiscard.length;
          _Swarm38.tickSwarm(_lvl, _cx38, _cy38, _cz38, _tick38);
          _Swarm38.tickSwarm(_lvl, _cx38, _cy38, _cz38, _tick38 + 4);
          _activeSquads = Number(_Swarm38.getLastActiveSquads());
          _leaders = Number(_Swarm38.getLastLeaders());
          _followersSteered = Number(_Swarm38.getLastFollowersSteered());
          _releasedCombat = Number(_Swarm38.getLastReleasedCombat());
          _aStarSaved = Number(_Swarm38.getTotalAStarSaved());
          _swarmOk = (_activeSquads >= 1 && _leaders >= 1 && _followersSteered >= 2 && _releasedCombat >= 1 && (_followersSteered + _releasedCombat) >= 5 && _aStarSaved >= 4);
          for (let _di = 0; _di < _toDiscard.length; _di++) {
            try { _toDiscard[_di].discard(); } catch (_eDis38) {}
          }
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
          for (let _sq = 0; _sq < 3; _sq++) {
            let _bx = _cx39s + 22 + (_sq * 3);
            for (let _mi = 0; _mi < 10; _mi++) {
              let _bz = _cz39s - 4 + _mi;
              let _by = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _bx, _bz) : _cy39s;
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
            let _fx = _cx39s - 26;
            let _fz = _cz39s - 26 + _lf;
            let _fy = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _fx, _fz) : _cy39s;
            let _fe = _lvl.createEntity("recruits:recruit");
            if (_fe) {
              _fe.setPosition(_fx + 0.5, _fy, _fz + 0.5);
              _fe.addTag("sb_e2e_v39_lane_f");
              _fe.addTag("sb_e2e_v39_mob");
              _fe.spawn();
              _spawnCnt39++;
            }
          }
          for (let _le = 0; _le < 5; _le++) {
            let _ex = _cx39s - 26;
            let _ez = _cz39s + 30 + _le;
            let _ey = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_lvl, _ex, _ez) : _cy39s;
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

        let _scalableLuxLoaded = false;
        try {
          let _ML40 = _sb_cls("net.neoforged.fml.ModList");
          _scalableLuxLoaded = Boolean(_ML40.get().isLoaded("scalablelux"));
        } catch (_eSl40) {
          try {
            _scalableLuxLoaded = Boolean(typeof Platform !== "undefined" && typeof Platform.isLoaded === "function" && Platform.isLoaded("scalablelux"));
          } catch (_eSlP) {}
        }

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
          ok: Boolean(_scalableLuxLoaded && _hotpathsOk40),
          scalableLuxLoaded: _scalableLuxLoaded,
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
        let _pos = new _BlockPos(Math.floor(_pl.x) + _dx, Math.floor(_pl.y), Math.floor(_pl.z) + _dz);
        let _ok = Boolean(_WP.placeOnServer(_lvl, _pl, _presetId, _pos, 0));
        _e2e_reply(_ctx, { ok: _ok, preset: _presetId, ox: _pos.getX(), oy: _pos.getY(), oz: _pos.getZ(), markedOrigin: Boolean(_PB.isPlayerPlaced(_srv, _pos.getX(), _pos.getY(), _pos.getZ())) });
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
          if (!_p.getBoolean("sb_wf_built_" + _idx) && typeof _sb_materializeWarfrontOutpost === "function") {
            _sb_materializeWarfrontOutpost(_srv, _lvl, _p, _op);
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
        _e2e_reply(_ctx, { ok: true, cleared: _cleared, intactPylons: Number(_sb_countIntactShieldPylons(_p, _lvl)) });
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

      if (_action === "tp_rel") {
        let _pl = _e2e_findPlayer(_srv, _lvl, _a1 || "leacender");
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _tx = _cx + Number(_a2 || 0);
        let _ty = _cy + Number(_a3 || 1);
        let _tz = _cz + Number(_a4 || 0);
        let _yaw = (_parts.length >= 5) ? Number(_parts[4]) : 180;
        let _pitch = (_parts.length >= 6) ? Number(_parts[5]) : 15;
        while (_yaw > 180) _yaw -= 360;
        while (_yaw < -180) _yaw += 360;
        _pitch = Math.max(-89, Math.min(89, _pitch));
        _srv.runCommandSilent("forceload add " + (Math.floor(_tx) - 16) + " " + (Math.floor(_tz) - 16) + " " + (Math.floor(_tx) + 16) + " " + (Math.floor(_tz) + 16));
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
        let _tx = _cx + Number(_a2 || 0);
        let _tz = _cz + Number(_a4 || -30);
        _srv.runCommandSilent("forceload add " + (Math.floor(_tx) - 32) + " " + (Math.floor(_tz) - 32) + " " + (Math.floor(_tx) + 32) + " " + (Math.floor(_tz) + 32));
        let _surfY = _sb_findSurfaceY(_lvl, _tx, _tz);
        let _ty = Math.max(_cy + Number(_a3 || 12), _surfY + 8, 76);
        let _yaw = (_parts.length >= 5) ? Number(_parts[4]) : 0;
        let _pitch = (_parts.length >= 6) ? Number(_parts[5]) : 18;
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
        for (let _cxC = -1; _cxC <= 1; _cxC++) {
          for (let _czC = -1; _czC <= 1; _czC++) {
            try { _lvl.getChunk((Math.floor(_ox) >> 4) + _cxC, (Math.floor(_oz) >> 4) + _czC); } catch (_eGc) {}
          }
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
        let _opX = Math.floor(_ox + 0.5);
        let _opZ = Math.floor(_oz + _dz + 0.5);
        let _surfCam = _sb_findSurfaceY(_lvl, _opX, _opZ);
        let _opY = Math.max(Math.floor(_oy + _dy), (isFinite(_surfCam) && _surfCam >= 48 ? Math.floor(_surfCam) : Math.floor(_oy)) + 1);
        for (let _clY = 0; _clY <= 2; _clY++) {
          _lvl.setBlock(new _BPo(_opX, _opY + _clY, _opZ), _BlocksO.AIR.defaultBlockState(), 3);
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
        // Force-load center lane and pump _sb_ensureWarfrontLaneSegments + _sb_tickWarfrontLane
        _srv.runCommandSilent("forceload add " + (_cx + 40) + " " + (_cz + 40) + " " + (_cx + 200) + " " + (_cz + 200));
        if (typeof _sb_ensureWarfrontLaneSegments === "function") {
          let _citX = _p.getInt("sb_citadel_x");
          let _citZ = _p.getInt("sb_citadel_z");
          for (let _ri = 0; _ri < 12; _ri++) {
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
        let _dirs = [[1, 1], [1, 0], [0, 1], [-1, 0], [0, -1]];
        let _elevatedHits = [];
        let _roadHits = [];
        for (let _di = 0; _di < _dirs.length; _di++) {
          let _dx = _dirs[_di][0], _dz = _dirs[_di][1];
          for (let _d = 56; _d <= 190; _d += 2) {
            let _bx = _cx + _dx * _d;
            let _bz = _cz + _dz * _d;
            if (_isNearOutpost(_bx, _bz)) continue;
            let _sy = _sb_findSurfaceY(_lvl, _bx, _bz);
            for (let _offY = -3; _offY <= 5; _offY++) {
              let _yTry = _sy + _offY;
              let _bid = String(_lvl.getBlockState(new _BP(_bx, _yTry, _bz)).block.id);
              if (_bid === "factory_blocks:hazard" || _bid === "minecraft:gray_concrete") {
                let _below = String(_lvl.getBlockState(new _BP(_bx, _yTry - 1, _bz)).block.id);
                let _hasRail = false;
                for (let _rx = -3; _rx <= 3 && !_hasRail; _rx++) {
                  for (let _rz = -3; _rz <= 3 && !_hasRail; _rz++) {
                    let _rid = String(_lvl.getBlockState(new _BP(_bx + _rx, _yTry + 1, _bz + _rz)).block.id);
                    if (_rid === "minecraft:deepslate_brick_wall" || _rid === "minecraft:cobblestone_wall") _hasRail = true;
                  }
                }
                if (_hasRail || _below === "minecraft:deepslate_bricks") {
                  _elevatedHits.push({ x: _bx, y: _yTry, z: _bz, dx: _dx, dz: _dz });
                } else {
                  _roadHits.push({ x: _bx, y: _yTry, z: _bz, dx: _dx, dz: _dz });
                }
              }
            }
          }
        }
        let _hits = _elevatedHits.length > 0 ? _elevatedHits : _roadHits;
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
          _pitch = Math.max(-85, Math.min(85, _pitch));
          _clearAirBox(_tx, _ty, _tz, 1);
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
        _srv.runCommandSilent("forceload add " + (Math.floor(_pick.x) - 48) + " " + (Math.floor(_pick.z) - 48) + " " + (Math.floor(_pick.x) + 48) + " " + (Math.floor(_pick.z) + 48));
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
        // Stand at (+6, -6) so the collector & barrel sit cleanly IN FRONT of the light column
        let _tx = _rx + 6;
        let _tz = _rz - 6;
        let _surfY = _sb_findSurfaceY(_lvl, _tx, _tz);
        let _ty = Math.max(_ry + 4, _surfY + 3);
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
        let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
        let _padBox = new _AABB(_cx + 6, _cy - 2, _cz + 27, _cx + 22, _cy + 8, _cz + 43);
        let _old = _lvl.getEntitiesWithin(_padBox);
        for (let _oi = 0; _oi < _old.size(); _oi++) {
          let _oe = _old.get(_oi);
          if (_oe && _oe.tags && _oe.tags.contains("sb_e2e_showcase")) _oe.discard();
        }
        let _specs = [
          { id: "superbwarfare:ah_6", x: _cx + 14.5, y: _cy + 0.5, z: _cz + 35.5, yaw: 135.0 },
          { id: "superbwarfare:m_1a_2", x: _cx + 10.5, y: _cy + 0.5, z: _cz + 32.5, yaw: 145.0 },
          { id: "superbwarfare:lav_150", x: _cx + 18.0, y: _cy + 0.5, z: _cz + 39.0, yaw: 120.0 }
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
        if (_srv.playerList.getPlayerByName(String(_pl.scoreboardName))) {
          _srv.runCommandSilent("give " + String(_pl.scoreboardName) + " " + _itemSpec + " " + _cnt);
        } else {
          try {
            let _ItemCls = Java.loadClass("dev.latvian.mods.kubejs.item.ItemStackJS");
            _pl.give(Item.of(_itemSpec, _cnt));
          } catch (_eG) {
            _pl.give(_cnt + "x " + _itemSpec);
          }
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
        let _GameType = Java.loadClass("net.minecraft.world.level.GameType");
        let _gt = _GameType.byName(_mode);
        if (_gt) _pl.setGameMode(_gt);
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
        let _dir = String(_a1 || "north");
        let _wlv = Math.max(1, _p.getInt("sb_wall_lv"));
        let _cx = _p.getInt("sb_core_x");
        let _cy = _p.getInt("sb_core_y");
        let _cz = _p.getInt("sb_core_z");
        let _r = _sb_getWallRadius(_wlv);
        let _gx = _cx;
        let _gz = _cz - _r + 1;
        if (_dir === "south") _gz = _cz + _r - 1;
        else if (_dir === "east") { _gx = _cx + _r - 1; _gz = _cz; }
        else if (_dir === "west") { _gx = _cx - _r + 1; _gz = _cz; }
        let _moved = 0;
        let _itG = _lvl.getAllEntities().iterator();
        while (_itG.hasNext()) {
          let _g = _itG.next();
          if (_g && _g.isAlive() && (_g.tags.contains("sb_base_guard") || _g.tags.contains("sb_hired_guard"))) {
            _g.setPos(_gx + 0.5, _cy + 1.0, _gz + 0.5);
            _moved++;
            break;
          }
        }
        _e2e_reply(_ctx, { ok: (_moved > 0), moved: _moved, gateX: _gx, gateY: _cy + 1, gateZ: _gz + (_dir === "north" ? -1 : (_dir === "south" ? 1 : 0)) });
        return 1;
      }

      if (_action === "check_bridge_along_lane") {
        let _cx = _p.getInt("sb_core_x");
        let _cz = _p.getInt("sb_core_z");
        let _bridgeBlocks = 0;
        let _waterCols = 0;
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        for (let _d = 60; _d <= 220; _d += 2) {
          let _x = _cx + _d;
          let _z = _cz + _d;
          let _sy = _sb_findSurfaceY(_lvl, _x, _z);
          for (let _dy = -1; _dy <= 4; _dy++) {
            let _bid = String(_lvl.getBlockState(new _BP(_x, _sy + _dy, _z)).block.id);
            if (_bid === "minecraft:water") _waterCols++;
            if (_bid.indexOf("polished_deepslate") !== -1 || _bid.indexOf("deepslate_brick") !== -1 || _bid.indexOf("deepslate_tile") !== -1 || _bid.indexOf("steel") !== -1 || _bid.indexOf("concrete") !== -1 || _bid.indexOf("mcwbridges:") === 0 || _bid.indexOf("chipped:") === 0 || _bid.indexOf("factory_blocks:") === 0) {
              _bridgeBlocks++;
            }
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
        // Also inspect whether CoinBuildHandler class bytecode/methods call markPlaced
        let _cls = Java.loadClass("com.starfall.bridge.StarfallStructurizeHandlers$CoinBuildHandler");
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
        let _BP = Java.loadClass("net.minecraft.core.BlockPos");
        let _expWall = _wlv >= 3 ? "factory_blocks:factory_hazard" : (_wlv >= 2 ? "minecraft:deepslate_bricks" : "minecraft:polished_deepslate");
        for (let _dx = 3; _dx <= 6; _dx++) {
          for (let _dy = 0; _dy <= 1; _dy++) {
            _lvl.getBlock(_cx + _dx, _cy + _dy, _cz - _r).set("minecraft:air");
            _sb_recordDamagedBlock(_p, _cx + _dx, _cy + _dy, _cz - _r, _expWall);
          }
        }
        _sb_scanAndSyncDamagedGhosts(_srv, _lvl, _p, _pl);
        _pl.teleportTo("minecraft:overworld", _cx + 4.5, _cy + 2.0, _cz - _r + 6.5, 180.0, 12.0);
        _e2e_reply(_ctx, { ok: true, wallRadius: _r, damagedCount: 8 });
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
"""


def build_client_probe_js(*, target_server: str = "127.0.0.1:25577", capture_visual_qa: bool = False) -> str:
    """Return ephemeral client_scripts/_e2e_probe_cli.js for real Prism automation & 6-category capture."""
    cap_flag = "true" if capture_visual_qa else "false"
    return (
        f"// Ephemeral E2E client probe (auto-restored in finally)\n"
        f"let _e2e_targetAddr = {json.dumps(target_server)};\n"
        f"let _e2e_captureEnabled = {cap_flag};\n"
        + r"""let _e2e_tick = 0;
let _e2e_connectTriggered = false;
let _e2e_joinedOnce = false;
let _e2e_shotIdx = -1;
let _e2e_shotStage = 0;
let _e2e_shotWait = 0;
let _e2e_allShotsDone = false;
let _e2e_deathWait = 0;
let _e2e_finishWait = 0;
let _e2e_reconnectWait = 0;
let _e2e_prevX = 0;
let _e2e_prevZ = 0;

let _E2E_SHOTS = [
  // Cat 1: Base Upgrade Stages (Lv2 & Lv5)
  { id: "c1_lv2_bunker_true", hideGui: true, prep: "cat1_lv2" },
  { id: "c1_lv5_overview_false", hideGui: false, prep: "cat1_lv5_hud" },
  // Cat 2: Gate & Wall Durability / HoloBuilder Preview
  { id: "c2_gate_wall_true", hideGui: true, prep: "cat2_gate_wall" },
  { id: "c2_gate_hologram_false", hideGui: false, prep: "cat2_holo" },
  { id: "c2_damaged_ghost_false", hideGui: false, prep: "cat2_damaged_ghost" },
  // Cat 3: 5-Tier Miners & Warfront Outposts
  { id: "c3_miners_outposts_true", hideGui: true, prep: "cat3_miners" },
  { id: "c3_outpost_capture_bar_false", hideGui: false, prep: "cat3_outpost_bar" },
  // Cat 4: Warfront Bridges & Terrain/Cliff Junctions
  { id: "c4_bridge_cliff_npc_true", hideGui: true, prep: "cat4_cliff_npc" },
  { id: "c4_bridge_warfront_false", hideGui: false, prep: "cat4_hud" },
  // Cat 5: HUD / Tactical Phone / Radial / Ammo Merchant UI
  { id: "c5_phone_item_inhand_true", hideGui: false, prep: "cat5_phone" },
  { id: "c5_hud_coin_marquee_false", hideGui: false, prep: "cat5_hud_marquee" },
  { id: "c5_radial_wheel_false", hideGui: false, prep: "cat5_radial" },
  { id: "c5_ammo_merchant_false", hideGui: false, prep: "cat5_merchant" },
  // Cat 6: Vehicles, Combat & Citadel Bossbar
  { id: "c6_vehicles_combat_true", hideGui: true, prep: "cat6_vehicles_combat" },
  { id: "c6_citadel_bossbar_false", hideGui: false, prep: "cat6_citadel_hud" }
];

function _e2e_sendCmd(_mc, _cmd) {
  if (_mc && _mc.player && _mc.player.connection) {
    _mc.player.connection.sendCommand(_cmd);
  }
}

function _e2e_clearChat(_mc) {
  try {
    if (_mc.gui) {
      if (typeof _mc.gui.getChat === "function" && _mc.gui.getChat()) {
        _mc.gui.getChat().clearMessages(true);
      } else if (_mc.gui.chat) {
        _mc.gui.chat.clearMessages(true);
      }
    }
  } catch (_eChat) {}
}

function _e2e_grabShot(_mc, _shotId) {
  _e2e_clearChat(_mc);
  let _Screenshot = Java.loadClass("net.minecraft.client.Screenshot");
  let _fname = _shotId + ".png";
  _Screenshot.grab(_mc.gameDirectory, _fname, _mc.getMainRenderTarget(), _msg => {});
  console.info("[E2E_CLI] SHOT_CAPTURED " + _fname);
}

function _e2e_prepareShot(_mc, _shot) {
  let _p = _shot.prep;
  if (_mc.player) {
    _e2e_prevX = Number(_mc.player.x);
    _e2e_prevZ = Number(_mc.player.z);
  }
  _mc.options.hideGui = Boolean(_shot.hideGui);
  _mc.setScreen(null);
  _e2e_clearChat(_mc);
  _e2e_sendCmd(_mc, "title @s clear");
  try {
    let _CT = Java.loadClass("net.minecraft.client.CameraType");
    _mc.options.setCameraType(_CT.FIRST_PERSON);
  } catch (_eCt) {}

  if (_p === "cat1_lv2") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender wall_gate");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender core_hp");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender gate_upgrade");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender wall_gate");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender -12 24 22 145 38");
  } else if (_p === "cat1_lv5_hud") {
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender wall_gate");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender core_hp");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender gate_upgrade");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender wall_gate");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender core_hp");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender gate_upgrade");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender wall_gate");
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 500");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 1 46 180 5");
  } else if (_p === "cat2_gate_wall") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 5000");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 68 10 14 -90 25");
    _e2e_sendCmd(_mc, "e2e_probe wall_preset leacender lv1_straight_7 8 0");
    _e2e_sendCmd(_mc, "e2e_probe wall_preset leacender lv2_gate_7 8 8");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 13 -64 0 24");
  } else if (_p === "cat2_holo") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "bastion gate_test north 120");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 3 -64 0 18");
    _e2e_sendCmd(_mc, "item replace entity @s weapon.mainhand with minecraft:echo_shard[minecraft:custom_model_data=1801,minecraft:custom_data={sb_communicator:1b}]");
    try {
      if (_mc.player && _mc.player.inventory) _mc.player.inventory.selected = 0;
      let _Holo = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
      let _WP = Java.loadClass("com.starfall.bridge.StarfallWallPresets");
      let _presets = _WP.getByTier(2);
      if (_presets && _presets.size() > 0) {
        _Holo.activate(_presets.get(0));
      }
    } catch (_eH) {}
  } else if (_p === "cat2_damaged_ghost") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    try {
      let _HoloDg = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
      _HoloDg.deactivate();
    } catch (_eHd) {}
    _e2e_sendCmd(_mc, "bastion start");
    _e2e_sendCmd(_mc, "title @s clear");
    _e2e_sendCmd(_mc, "e2e_probe setup_damaged_ghost leacender");
  } else if (_p === "cat3_miners") {
    _e2e_sendCmd(_mc, "bastion repair confirm");
    _e2e_sendCmd(_mc, "gamemode spectator");
    try {
      let _Holo2 = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
      _Holo2.deactivate();
    } catch (_eH2) {}
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe tp_miner leacender R1_N");
  } else if (_p === "cat3_outpost_bar") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect give @s minecraft:invisibility 30 0 true");
    _e2e_sendCmd(_mc, "effect give @s minecraft:slow_falling 8 0 true");
    _e2e_sendCmd(_mc, "e2e_probe tp_outpost leacender 4 2 8 180 14");
  } else if (_p === "cat4_cliff_npc") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "effect clear @s minecraft:invisibility");
    _e2e_sendCmd(_mc, "e2e_probe tp_bridge leacender 8 28 aerial");
  } else if (_p === "cat4_hud") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect give @s minecraft:invisibility 30 0 true");
    _e2e_sendCmd(_mc, "e2e_probe tp_bridge leacender 3 14 deck");
  } else if (_p === "cat5_phone") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect clear @s minecraft:invisibility");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 1 8 180 5");
    _e2e_sendCmd(_mc, "item replace entity @s weapon.mainhand with minecraft:echo_shard[minecraft:custom_model_data=1801,minecraft:custom_data={sb_communicator:1b}]");
    try { if (_mc.player && _mc.player.inventory) _mc.player.inventory.selected = 0; } catch (_eInv) {}
  } else if (_p === "cat5_hud_marquee") {
    _e2e_sendCmd(_mc, "bastion status");
  } else if (_p === "cat5_radial") {
    try {
      let _Rad = Java.loadClass("com.starfall.bridge.client.StarfallRadialScreen");
      let _TM = Java.loadClass("com.starfall.bridge.client.StarfallRadialScreen$TriggerMode");
      let _scr = new _Rad(_TM.HOLD_R);
      try {
        let _f = _Rad.__javaObject__.getDeclaredField("executed");
        _f.setAccessible(true);
        _f.setBoolean(_scr, true);
      } catch (_eRef) {}
      _mc.setScreen(_scr);
    } catch (_eR) {}
  } else if (_p === "cat5_merchant") {
    _e2e_sendCmd(_mc, "bastion shop qm_ammo");
  } else if (_p === "cat6_vehicles_combat") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender vehicle");
    _e2e_sendCmd(_mc, "e2e_probe setup_vehicle_showcase leacender");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 14500");
    _e2e_sendCmd(_mc, "bastion triwave");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 24 8 46 135 26");
  } else if (_p === "cat6_citadel_hud") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect give @s minecraft:invisibility 60 0 true");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe tp_citadel leacender 0 12 -26 0 18");
  }
}

ClientEvents.tick(_ev => {
  try {
    let _MC = Java.loadClass("net.minecraft.client.Minecraft");
    let _mc = _MC.getInstance();
    if (!_mc) return;
    _e2e_tick++;

    // Dismiss blocking disclaimers (Xaero / EC2) or DeathScreen automatically (after 25t so server party-wipe tick runs)
    if (_mc.screen != null) {
      let _cls = String(_mc.screen);
      if (_cls.indexOf("DisclaimerScreen") !== -1 || _cls.indexOf("EC2AnnouncementScreen") !== -1) {
        _mc.setScreen(null);
      } else if ((_cls.indexOf("DeathScreen") !== -1 && _mc.player) || (_mc.player && (!_mc.player.isAlive() || _mc.player.isDeadOrDying()))) {
        _e2e_deathWait++;
        if (_e2e_deathWait >= 25) {
          _e2e_deathWait = 0;
          _mc.player.respawn();
          _mc.setScreen(null);
        }
      } else {
        _e2e_deathWait = 0;
      }
    } else if (_mc.player && (!_mc.player.isAlive() || _mc.player.isDeadOrDying())) {
      _e2e_deathWait++;
      if (_e2e_deathWait >= 25) {
        _e2e_deathWait = 0;
        _mc.player.respawn();
        _mc.setScreen(null);
      }
    } else {
      _e2e_deathWait = 0;
    }

    // Fallback direct connect from TitleScreen/JoinMultiplayer, OR auto-reconnect from DisconnectedScreen
    if (!_mc.level && _mc.screen != null) {
      let _sCls = String(_mc.screen);
      if (!_e2e_connectTriggered && _e2e_tick > 80 && (_sCls.indexOf("TitleScreen") !== -1 || _sCls.indexOf("JoinMultiplayerScreen") !== -1)) {
        _e2e_connectTriggered = true;
        console.info("[E2E_CLI] Auto-connecting to " + _e2e_targetAddr);
        let _ConnectScreen = Java.loadClass("net.minecraft.client.gui.screens.ConnectScreen");
        let _ServerAddress = Java.loadClass("net.minecraft.client.multiplayer.resolver.ServerAddress");
        let _ServerData = Java.loadClass("net.minecraft.client.multiplayer.ServerData");
        let _ServerType = Java.loadClass("net.minecraft.client.multiplayer.ServerData$Type");
        let _addr = _ServerAddress.parseString(_e2e_targetAddr);
        let _sdata = new _ServerData("StarfallE2E", _e2e_targetAddr, _ServerType.OTHER);
        _ConnectScreen.startConnecting(_mc.screen, _mc, _addr, _sdata, false, null);
      } else if ((_e2e_joinedOnce || _e2e_connectTriggered || _e2e_tick > 80) && _sCls.indexOf("DisconnectedScreen") !== -1) {
        _e2e_reconnectWait++;
        if (_e2e_reconnectWait >= 70) {
          _e2e_reconnectWait = 0;
          console.info("[E2E_CLI] Reconnecting from DisconnectedScreen to " + _e2e_targetAddr);
          let _ConnectScreen2 = Java.loadClass("net.minecraft.client.gui.screens.ConnectScreen");
          let _ServerAddress2 = Java.loadClass("net.minecraft.client.multiplayer.resolver.ServerAddress");
          let _ServerData2 = Java.loadClass("net.minecraft.client.multiplayer.ServerData");
          let _ServerType2 = Java.loadClass("net.minecraft.client.multiplayer.ServerData$Type");
          let _addr2 = _ServerAddress2.parseString(_e2e_targetAddr);
          let _sdata2 = new _ServerData2("StarfallE2E", _e2e_targetAddr, _ServerType2.OTHER);
          _ConnectScreen2.startConnecting(_mc.screen, _mc, _addr2, _sdata2, false, null);
        }
      } else {
        _e2e_reconnectWait = 0;
      }
    } else {
      _e2e_reconnectWait = 0;
    }

    if (_mc.level && _mc.player) {
      if (!_e2e_joinedOnce) {
        _e2e_joinedOnce = true;
        console.info("[E2E_CLI] JOINED_WORLD " + String(_mc.player.scoreboardName));
      }
      if (!_e2e_captureEnabled || _e2e_allShotsDone) return;

      if (_e2e_shotIdx < 0) {
        // Wait 60 ticks after world join for initial chunks + HUD sync
        if (_e2e_tick > 140) {
          _e2e_shotIdx = 0;
          _e2e_shotStage = 0;
          _e2e_shotWait = 0;
        }
        return;
      }

      if (_e2e_shotIdx >= _E2E_SHOTS.length) {
        _e2e_finishWait++;
        if (_e2e_finishWait === 1) {
          _mc.options.hideGui = false;
          _e2e_sendCmd(_mc, "bastion contract accept nest_clearout");
          try {
            let _PhoneScr = Java.loadClass("com.starfall.bridge.client.StarfallBastionControlScreen");
            _mc.setScreen(new _PhoneScr());
          } catch (_ePh) {}
        }
        if (_e2e_finishWait === 22) {
          _e2e_grabShot(_mc, "bonus_phone_v2");
        }
        if (_e2e_finishWait === 26) {
          try {
            let _HoloTab = Java.loadClass("com.crist.celestech.cliente.guia.HolotabletaScreen");
            _mc.setScreen(new _HoloTab());
          } catch (_eCt) {}
        }
        if (_e2e_finishWait === 46) {
          _e2e_grabShot(_mc, "bonus_celestech_os");
        }
        if (_e2e_finishWait < 60) return;
        _e2e_allShotsDone = true;
        _mc.options.hideGui = false;
        _mc.setScreen(null);
        console.info("[E2E_CLI] ALL_SHOTS_COMPLETE " + _E2E_SHOTS.length);
        return;
      }

      let _shot = _E2E_SHOTS[_e2e_shotIdx];
      if (_e2e_shotStage === 0) {
        _e2e_prepareShot(_mc, _shot);
        _e2e_shotStage = 1;
        _e2e_shotWait = 0;
      } else if (_e2e_shotStage === 1) {
        _e2e_shotWait++;
        if (_shot.prep === "cat5_radial" && _e2e_shotWait === 27) {
          _e2e_prepareShot(_mc, _shot);
        }
        if (_shot.prep === "cat5_merchant" && (_e2e_shotWait === 12 || _e2e_shotWait === 20)) {
          let _curS = _mc.screen ? String(_mc.screen) : "";
          if (_curS.indexOf("StarfallBuyShopScreen") === -1) {
            _e2e_sendCmd(_mc, "bastion shop qm_ammo");
          }
        }
        if (_shot.prep === "cat2_holo" && _e2e_shotWait === 16) {
          try {
            let _HoloR = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
            let _WPR = Java.loadClass("com.starfall.bridge.StarfallWallPresets");
            let _pr = _WPR.getByTier(2);
            if (_pr && _pr.size() > 0) _HoloR.activate(_pr.get(0));
          } catch (_eHR) {}
        }
        let _isTpShot = (_shot.prep === "cat3_miners" || _shot.prep === "cat3_outpost_bar" || _shot.prep === "cat4_cliff_npc" || _shot.prep === "cat4_hud" || _shot.prep === "cat6_citadel_hud");
        let _movedFar = _mc.player ? (Math.hypot(Number(_mc.player.x) - _e2e_prevX, Number(_mc.player.z) - _e2e_prevZ) > 8.0) : false;
        let _ready = _isTpShot ? ((_e2e_shotWait >= 95 && _movedFar) || _e2e_shotWait >= 120) : (_e2e_shotWait >= 28);
        if (_shot.prep === "cat5_merchant" && _e2e_shotWait < 60) {
          let _ms = _mc.screen ? String(_mc.screen) : "";
          if (_ms.indexOf("StarfallBuyShopScreen") === -1) _ready = false;
        }
        if (_e2e_shotWait >= 24) {
          _e2e_clearChat(_mc);
        }
        if (_ready) {
          let _scrName = _mc.screen ? String(_mc.screen) : "null";
          console.info("[E2E_CLI] SHOT_SCREEN " + _shot.id + " " + _scrName);
          _e2e_grabShot(_mc, _shot.id);
          _e2e_shotIdx++;
          _e2e_shotStage = 0;
          _e2e_shotWait = 0;
        }
      }
    }
  } catch (_err) {
    console.warn("[E2E_CLI] Probe tick error: " + _err);
  }
});
"""
    )


def parse_probe_json(raw_text: str) -> dict[str, Any]:
    """Extract JSON payload from [E2E_JSON]{...} or [E2E_PROBE_RES] {...} output."""
    for marker in ("[E2E_JSON]", "[E2E_PROBE_RES]"):
        idx = raw_text.rfind(marker)
        if idx >= 0:
            candidate = raw_text[idx + len(marker) :].strip()
            line = candidate.splitlines()[0].strip()
            return dict(json.loads(line))
    raise ValueError(f"Probe JSON marker not found in output: {raw_text!r}")


def run_probe(server: IsolatedServerManager, subcmd: str, *, log_wait_sec: float = 4.0) -> dict[str, Any]:
    """Run `/e2e_probe <subcmd>` via RCON and parse the JSON response reliably."""
    cursor = server.log_cursor()
    resp = server.rcon_command(f"e2e_probe {subcmd}")
    if "[E2E_JSON]" in resp:
        return parse_probe_json(resp)
    # Fallback to server stdout [E2E_PROBE_RES]
    matched: Optional[str] = server.wait_for_log(r"\[E2E_PROBE_RES\]", timeout=log_wait_sec, since_cursor=cursor)
    if matched is not None:
        return parse_probe_json(matched)
    raise RuntimeError(f"e2e_probe '{subcmd}' returned no JSON marker (rcon={resp!r})")


def read_playerrevive_config(server: IsolatedServerManager) -> dict[str, Any]:
    """Read config/playerrevive.json from isolated _tmp_server safely."""
    pr_path = server.tmp_dir / "config" / "playerrevive.json"
    cfg = read_json_utf8(pr_path) if is_file(pr_path) else {}
    bleeding = cfg.get("bleeding", {}) if isinstance(cfg, dict) else {}
    revive = cfg.get("revive", {}) if isinstance(cfg, dict) else {}
    self_rev = revive.get("selfRevive", {}) if isinstance(revive, dict) else {}
    return {
        "selfReviveEnabled": bool(isinstance(self_rev, dict) and self_rev.get("enabled")),
        "bleedTime": int(bleeding.get("bleedTime", 0)) if isinstance(bleeding, dict) else 0,
    }


def check_rules_file_exists(server: IsolatedServerManager) -> bool:
    """Check whether config/starfall_rules.json or defaultconfigs/starfall_rules.json exists in _tmp_server."""
    return is_file(server.tmp_dir / "config" / "starfall_rules.json") or is_file(server.tmp_dir / "defaultconfigs" / "starfall_rules.json")


def get_local_build_version(server: IsolatedServerManager) -> str:
    """Read local starfall_build_meta.json version from isolated _tmp_server."""
    meta_p = server.tmp_dir / "config" / "starfall_build_meta.json"
    if not is_file(meta_p):
        return "0.22.0"
    data = read_json_utf8(meta_p)
    return str(data.get("version", "0.22.0")) if isinstance(data, dict) else "0.22.0"


def wait_until_update_idle(server: IsolatedServerManager, timeout_sec: float = 12.0) -> None:
    """Wait until StarfallUpdateBridge.isChecking() and _sb_updateState.checking are false without consuming RESULT."""
    deadline = time.monotonic() + timeout_sec
    while time.monotonic() < deadline:
        st = run_probe(server, "update_state")
        if (not bool(st.get("checking"))) and (not bool(st.get("scriptChecking"))):
            return
        time.sleep(0.4)
