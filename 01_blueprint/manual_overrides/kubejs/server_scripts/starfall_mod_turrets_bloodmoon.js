// Starfall Bastion Module: Base Automated Turret Network & Blood Moon Mortar System
// Loaded alphabetically after starfall_bastion_core.js (depends on core helpers in shared Rhino scope).

function _sb_loadBatteries(_sb_p) {
  let _raw = _sb_p ? String(_sb_p.getString("sb_batteries_json") || "[]") : "[]";
  try {
    let _arr = JSON.parse(_raw);
    return Array.isArray(_arr) ? _arr : [];
  } catch (_eB) {
    return [];
  }
}

function _sb_saveBatteries(_sb_p, _list) {
  if (!_sb_p) return;
  try { _sb_p.putString("sb_batteries_json", JSON.stringify(_list || [])); } catch (_eSb) {}
}

function _sb_countActiveBatteries(_sb_p) {
  let _arr = _sb_loadBatteries(_sb_p);
  let _alive = 0;
  for (let _i = 0; _i < _arr.length; _i++) {
    if (_arr[_i] && _arr[_i].alive) _alive++;
  }
  return _alive;
}

function _sb_cmdTurret(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_sub, _sb_arg) {
  let _sub = String(_sb_sub || "status").trim().toLowerCase();
  let _lv = Math.max(0, Math.min(3, _sb_p.getInt("sb_turret_lv")));
  let _mode = String(_sb_p.getString("sb_turret_mode") || "balanced");
  let _mZh = ({ balanced: "均勻掃射", ap: "穿甲重擊", aa: "防空優先" })[_mode] || "均勻掃射";
  let _kills = _sb_p.getInt("sb_turret_kills");
  let _ammoSpent = _sb_p.getInt("sb_turret_ammo_spent");

  if (_sub === "status") {
    let _turCnt = 0;
    try {
      let _cx = _sb_p.getInt("sb_core_x"), _cy = _sb_p.getInt("sb_core_y"), _cz = _sb_p.getInt("sb_core_z");
      let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
      let _list = _sb_lvl.getEntitiesWithin(new _AABB(_cx - 120, _cy - 24, _cz - 120, _cx + 120, _cy + 48, _cz + 120));
      for (let _i = 0; _i < _list.size(); _i++) {
        let _e = _list.get(_i);
        if (_e && _e.isAlive() && String(_e.type || "").indexOf("tacz_turrets:") === 0) _turCnt++;
      }
    } catch (_eTc) {}
    _sb_replyTarget(_sb_pl || _sb_srv, "§6[基地砲塔網路] §f階級 §eLv" + _lv + "/3 §7| §f火控模式 §b" + _mZh + " §7| §f實體砲塔 §f" + _turCnt + " §7| §a累計擊殺 §e" + _kills + " §7(彈藥消耗計數 " + _ammoSpent + ")");
    return true;
  }

  if (_sub === "mode") {
    let _nxt = String(_sb_arg || "balanced").trim().toLowerCase();
    if (_nxt !== "balanced" && _nxt !== "ap" && _nxt !== "aa") _nxt = "balanced";
    _sb_p.putString("sb_turret_mode", _nxt);
    let _nZh = ({ balanced: "均勻掃射", ap: "穿甲重擊", aa: "防空優先" })[_nxt];
    _sb_replyTarget(_sb_pl || _sb_srv, "§b§l[砲塔火控切換] §f全基地防禦砲塔已切換為「§e" + _nZh + "§f」模式！");
    _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
    return true;
  }

  if (_sub === "upgrade") {
    if (_lv >= 3) {
      _sb_replyTarget(_sb_pl || _sb_srv, "§e[砲塔網路] §f已達最高階 Lv3。");
      return false;
    }
    let _reqWall = [1, 2, 3][_lv];
    let _wallLv = _sb_p.getInt("sb_wall_lv");
    if (_wallLv < _reqWall) {
      _sb_replyTarget(_sb_pl || _sb_srv, "§c[階級不足] §f砲塔網路升至 Lv" + (_lv + 1) + " 需先完成城牆 §eLv" + _reqWall + "§f。");
      return false;
    }
    let _cost = [400, 1200, 3000][_lv];
    if (_sb_pl) {
      try {
        let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
        let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
        if (!_Bridge.chargePlayerCopper(_sb_pl, _cost)) {
          let _held = Number(_Bridge.queryPlayerCopper(_sb_pl));
          _sb_pl.tell("§c[信用幣不足] §f砲塔網路升級 Lv" + (_lv + 1) + " 需 §e" + _cost + " 銅§f（持有 §7" + _VE.formatCoins(_held) + "§f）。");
          return false;
        }
        _VE.sendHudSync(_sb_pl);
      } catch (_eChT) {}
    }
    _sb_p.putInt("sb_turret_lv", _lv + 1);
    _sb_srv.tell("§6§l[基地砲塔網路升級！] §f自動防禦火力網已升至 §eLv" + (_lv + 1) + "/3§f（射程與同步鎖敵上限全面提升）！");
    _sb_srv.runCommandSilent("execute as @a at @s run playsound minecraft:block.anvil.use master @s ~ ~ ~ 0.9 1.25");
    _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
    return true;
  }
  return false;
}

function _sb_syncAllPlacedTurretsPowerAndStats(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _chargePower) {
  if (!_sb_lvl || !_sb_p) return;
  let _cx = _sb_p.getInt("sb_core_x"), _cy = _sb_p.getInt("sb_core_y"), _cz = _sb_p.getInt("sb_core_z");
  let _pLv = Math.max(0, _sb_p.getInt("sb_power_lv"));
  let _powerHealthy = (_pLv > 0 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _brownout = Boolean(_sb_p.getBoolean("sb_ion_brownout") && _sb_p.getInt("sb_battery_backup_until") <= _sb_tick && !(_sb_p.getBoolean("sb_ct_weather_shield") && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick));
  try {
    let _HP = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallServerHotpaths") : _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    _HP.syncAllPlacedTurretsPowerAndStats(_sb_lvl, _cx, _cy, _cz, _pLv, _powerHealthy, _brownout, Boolean(_chargePower));
    return;
  } catch (_eJavaTur) {}
  try {
    let _AABB = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.world.phys.AABB") : _sb_cls("net.minecraft.world.phys.AABB");
    let _BridgeT = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallStructurizeBridge") : _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    let _list = _sb_lvl.getEntitiesWithin(new _AABB(_cx - 140, _cy - 24, _cz - 140, _cx + 140, _cy + 48, _cz + 140));
    for (let _i = 0; _i < _list.size(); _i++) {
      let _e = _list.get(_i);
      if (!_e || !_e.isAlive() || !_BridgeT.isPlayerTurret(_e)) continue;
      let _aimLv = Math.max(0, Number(_BridgeT.getEntityInt(_e, "sb_tur_aim_lv") || 0));
      let _rofLv = Math.max(0, Number(_BridgeT.getEntityInt(_e, "sb_tur_rof_lv") || 0));
      let _standby = Boolean(_BridgeT.getEntityBool(_e, "sb_tur_standby"));
      let _fullFe = 800 * _pLv;
      let _addFe = (_chargePower && _powerHealthy && !_standby) ? (_brownout ? Math.floor(_fullFe * 0.25) : _fullFe) : 0;
      let _drain = (_chargePower && (!_powerHealthy || _standby));
      _BridgeT.applyTurretUpgrades(_e, _aimLv, _rofLv, _addFe, _drain, _standby);
    }
  } catch (_eSyncTur) {}
}

function _sb_getTurretBaseOuterR(_sb_p) {
  if (_sb_p && _sb_p.contains("sb_base_outer_r")) {
    let _r = Number(_sb_p.getInt("sb_base_outer_r"));
    if (_r >= 24) return Math.min(70, Math.max(24, _r));
  }
  return _sb_getWallRadius(Math.max(1, _sb_p ? _sb_p.getInt("sb_wall_lv") : 1));
}

function _sb_tickBaseTurretNetwork(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;
  _sb_syncAllPlacedTurretsPowerAndStats(_sb_srv, _sb_lvl, _sb_p, _sb_tick, true);
  let _lv = Math.max(0, Math.min(3, _sb_p.getInt("sb_turret_lv")));
  if (_lv <= 0) return;

  let _cx = _sb_p.getInt("sb_core_x"), _cy = _sb_p.getInt("sb_core_y"), _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getTurretBaseOuterR(_sb_p);
  let _range = _wallR + 18 + _lv * 8;
  let _mode = String(_sb_p.getString("sb_turret_mode") || "balanced");
  let _powered = (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _overclock = _sb_p.getBoolean("sb_res_turret_overclock");
  let _ae2Link = (typeof _sb_getAe2Level === "function" && _sb_getAe2Level(_sb_p) >= 2 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _dmg = (2.5 + _lv * 2.5 + (_mode === "ap" ? 2.5 : 0)) * (_overclock ? 1.35 : 1.0) * (_ae2Link ? 1.25 : 1.0);
  let _maxShots = _lv + (_overclock ? 1 : 0) + (_ae2Link ? 1 : 0);

  try {
    let _resTur = _sb_cls("com.starfall.bridge.StarfallServerHotpaths").tickBaseTurretNetwork(
      _sb_lvl, _cx, _cy, _cz, _wallR, _lv, _mode, _powered, _dmg, _maxShots
    );
    if (_resTur) {
      let _shotsFired = Number(_resTur[0]);
      let _killsHere = Number(_resTur[1]);
      if (_shotsFired > 0) {
        _sb_p.putInt("sb_turret_ammo_spent", _sb_p.getInt("sb_turret_ammo_spent") + _shotsFired);
      }
      if (_killsHere > 0) {
        _sb_p.putInt("sb_turret_kills", _sb_p.getInt("sb_turret_kills") + _killsHere);
      }
      return;
    }
  } catch (_eTurHot) {}

  if (!_powered) return;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _ents = _sb_lvl.getEntitiesWithin(new _AABB(_cx - _range, _cy - 12, _cz - _range, _cx + _range, _cy + 44, _cz + _range));
    let _targets = [];
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (!_e || !_e.isAlive()) continue;
      let _et = String(_e.type || "");
      if (_et === "minecraft:player" || _sb_isFriendlyDefender(_e)) continue;
      if (_et.indexOf("tacz_turrets:") === 0) {
        if (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick) {
          try {
            if (typeof _e.getHealth === "function" && typeof _e.getMaxHealth === "function") {
              let _ch = Number(_e.getHealth()), _mh = Number(_e.getMaxHealth());
              if (_ch > 0 && _ch < _mh) _e.setHealth(Math.min(_mh, _ch + _lv * 1.5));
            }
          } catch (_eHlT) {}
        }
        continue;
      }
      if (!_sb_isHostileEnemy(_e)) continue;
      let _score = 100;
      if (_mode === "aa") {
        if (Number(_e.y) >= _cy + 5 || (_e.tags && _e.tags.contains("sb_tri_air"))) _score += 200;
      } else if (_mode === "ap") {
        let _hp = 0;
        try { _hp = Number(_e.getHealth()); } catch (_eHpT) {}
        _score += Math.min(250, _hp * 3);
      }
      _targets.push({ ent: _e, score: _score });
    }
    if (_targets.length === 0) return;
    _targets.sort(function(a, b) { return b.score - a.score; });

    let _overclock = _sb_p.getBoolean("sb_res_turret_overclock");
    let _ae2Link = (typeof _sb_getAe2Level === "function" && _sb_getAe2Level(_sb_p) >= 2 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
    let _dmg = (2.5 + _lv * 2.5 + (_mode === "ap" ? 2.5 : 0)) * (_overclock ? 1.35 : 1.0) * (_ae2Link ? 1.25 : 1.0);
    let _shots = Math.min(_lv + (_overclock ? 1 : 0) + (_ae2Link ? 1 : 0), _targets.length);
    for (let _si = 0; _si < _shots; _si++) {
      let _t = _targets[_si].ent;
      let _tx = Number(_t.x), _ty = Number(_t.y) + 1.0, _tz = Number(_t.z);
      let _sx = _cx + (_tx >= _cx ? _wallR : -_wallR);
      let _sz = _cz + (_tz >= _cz ? _wallR : -_wallR);
      _sb_spawnBeamParticles(_sb_srv, _sx + 0.5, _cy + 6.0, _sz + 0.5, _tx, _ty, _tz, "minecraft:crit", 6);
      let _killed = false;
      try {
        let _src = _sb_lvl.damageSources().generic();
        _t.attack(_src, _dmg);
        if (!_t.isAlive() || Number(_t.getHealth()) <= 0) _killed = true;
      } catch (_eAtkT) {}
      _sb_p.putInt("sb_turret_ammo_spent", _sb_p.getInt("sb_turret_ammo_spent") + 1);
      if (_killed) {
        _sb_p.putInt("sb_turret_kills", _sb_p.getInt("sb_turret_kills") + 1);
      }
    }
  } catch (_eTur) {}
}

function _sb_spawnBloodMoonBatteries(_sb_srv, _sb_lvl, _sb_p, _sb_dayNum) {
  let _existing = _sb_loadBatteries(_sb_p);
  if (_sb_countActiveBatteries(_sb_p) >= 2) return;
  let _cx = _sb_p.getInt("sb_core_x"), _cz = _sb_p.getInt("sb_core_z");
  let _offsets = [
    [-118, -42],
    [42, -118],
    [118, 42]
  ];
  let _added = 0;
  for (let _i = 0; _i < _offsets.length && (_existing.length < 4 && _added < 2); _i++) {
    let _bx = _cx + _offsets[_i][0];
    let _bz = _cz + _offsets[_i][1];
    let _dup = false;
    for (let _j = 0; _j < _existing.length; _j++) {
      if (_existing[_j] && _existing[_j].alive && Math.abs(_existing[_j].x - _bx) < 8 && Math.abs(_existing[_j].z - _bz) < 8) {
        _dup = true; break;
      }
    }
    if (_dup) continue;
    let _by = _sb_findNaturalSurfaceY(_sb_lvl, _bx, _bz, -999);
    try {
      for (let _dx = -2; _dx <= 2; _dx++) {
        for (let _dz = -2; _dz <= 2; _dz++) {
          _sb_lvl.getBlock(_bx + _dx, _by - 1, _bz + _dz).set("minecraft:polished_deepslate");
          _sb_lvl.getBlock(_bx + _dx, _by, _bz + _dz).set(Math.max(Math.abs(_dx), Math.abs(_dz)) === 2 ? "superbwarfare:sandbag" : "minecraft:air");
        }
      }
      _sb_lvl.getBlock(_bx, _by, _bz).set("minecraft:crying_obsidian");
      _sb_lvl.getBlock(_bx, _by + 1, _bz).set("minecraft:redstone_block");
      _existing.push({ x: _bx, y: _by + 1, z: _bz, alive: true, day: _sb_dayNum });
      _added++;
    } catch (_eBatB) {}
  }
  _sb_saveBatteries(_sb_p, _existing);
  if (_added > 0) {
    _sb_emitAlert(_sb_srv, _sb_p, "crit", "§4§l[血月迫擊砲陣地警報！] §f敵軍已於基地外圍架設 §c" + _added + " 座迫擊砲陣地§f！摧毀紅石核心即可消除砲擊威脅並領取高額賞金！");
  }
}

function _sb_tickEnemyMortarBatteries(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_dayNum, _sb_isNight) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;
  let _isBm = (_sb_isNight && (_sb_dayNum % 5 === 0)) || _sb_p.getBoolean("sb_bloodmoon_force");
  if (_isBm && _sb_p.getInt("sb_bloodmoon_announced_day") !== _sb_dayNum) {
    _sb_p.putInt("sb_bloodmoon_announced_day", _sb_dayNum);
    _sb_playRadioAlert(_sb_srv, "aa_lock");
    _sb_srv.runCommandSilent("title @a times 10 40 15");
    _sb_srv.runCommandSilent('title @a title {"text":"星蝕血月降臨","color":"dark_red","bold":true}');
    _sb_srv.runCommandSilent('title @a subtitle {"text":"外圍敵軍迫擊砲陣地已部署・點擊戰術手機追蹤方位","color":"red"}');
    _sb_spawnBloodMoonBatteries(_sb_srv, _sb_lvl, _sb_p, _sb_dayNum);
  }

  let _bats = _sb_loadBatteries(_sb_p);
  if (_bats.length === 0) return;
  let _changed = false;
  let _cx = _sb_p.getInt("sb_core_x"), _cy = _sb_p.getInt("sb_core_y"), _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getTurretBaseOuterR(_sb_p);

  for (let _i = 0; _i < _bats.length; _i++) {
    let _b = _bats[_i];
    if (!_b || !_b.alive) continue;
    let _bid = String(_sb_lvl.getBlock(_b.x, _b.y, _b.z).id);
    if (_bid !== "minecraft:redstone_block") {
      _b.alive = false;
      _changed = true;
      _sb_p.putInt("sb_battery_destroyed", _sb_p.getInt("sb_battery_destroyed") + 1);
      try {
        if (_sb_srv.players && _sb_srv.players.size() > 0) {
          let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
          _VE.addBalance(_sb_srv.players.get(0), 120);
          _VE.sendHudSync(_sb_srv.players.get(0));
        }
        let _ItemEntity = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
        _sb_lvl.addFreshEntity(new _ItemEntity(_sb_lvl, _b.x + 0.5, _b.y + 0.6, _b.z + 0.5, Item.of("lightmanscurrency:coin_gold", 2)));
      } catch (_eBatR) {}
      _sb_emitAlert(_sb_srv, _sb_p, "info", "§a§l[迫擊砲陣地摧毀！] §f已拔除敵軍砲陣地 (" + _b.x + ", " + _b.z + ")，獎勵 §e120 銅＋2 金幣§f！");
      continue;
    }
    if ((_sb_isNight || _sb_p.getBoolean("sb_bloodmoon_force")) && (_sb_tick % 200 === 0)) {
      let _dx = _b.x - _cx, _dz = _b.z - _cz;
      let _len = Math.max(1, Math.hypot(_dx, _dz));
      let _tx = Math.round(_cx + (_dx / _len) * (_wallR + 4));
      let _tz = Math.round(_cz + (_dz / _len) * (_wallR + 4));
      let _ty = _sb_findNaturalSurfaceY(_sb_lvl, _tx, _tz, -999);
      let _drawMortarTelegraph = function (_frac) {
        let _f = Math.max(0.0, Math.min(1.0, _frac));
        let _innerR = Math.max(0.45, 3.5 * _f);
        let _gIn = (0.85 * _f).toFixed(2);
        for (let _k = 0; _k < 16; _k++) {
          let _ang = (_k / 16) * Math.PI * 2;
          _sb_srv.runCommandSilent("particle minecraft:dust{color:[1.0,0.06,0.06],scale:2.4} " + (_tx + Math.cos(_ang) * 3.5).toFixed(1) + " " + (_ty + 0.35).toFixed(1) + " " + (_tz + Math.sin(_ang) * 3.5).toFixed(1) + " 0 0 0 0 1 force");
        }
        for (let _ki = 0; _ki < 12; _ki++) {
          let _angI = (_ki / 12) * Math.PI * 2;
          _sb_srv.runCommandSilent("particle minecraft:dust{color:[1.0," + _gIn + ",0.06],scale:2.2} " + (_tx + Math.cos(_angI) * _innerR).toFixed(1) + " " + (_ty + 0.6).toFixed(1) + " " + (_tz + Math.sin(_angI) * _innerR).toFixed(1) + " 0 0 0 0 1 force");
        }
        for (let _py = 0; _py < 9; _py++) {
          _sb_srv.runCommandSilent("particle minecraft:dust{color:[1.0," + (0.55 * _f).toFixed(2) + ",0.06],scale:2.6} " + (_tx + 0.5).toFixed(1) + " " + (_ty + 0.5 + _py * 1.35).toFixed(1) + " " + (_tz + 0.5).toFixed(1) + " 0.04 0.04 0.04 0 1 force");
        }
        _sb_srv.runCommandSilent("particle minecraft:flame " + (_tx + 0.5).toFixed(1) + " " + (_ty + 0.7).toFixed(1) + " " + (_tz + 0.5).toFixed(1) + " 0.15 0.4 0.15 0.01 3 force");
      };
      let _notifyMortarSec = function (_sec) {
        let _pitch = (0.75 + (5 - Math.min(5, _sec)) * 0.18).toFixed(2);
        _sb_srv.runCommandSilent("playsound minecraft:block.note_block.pling hostile @a " + _tx + " " + (_ty + 1) + " " + _tz + " 1.5 " + _pitch);
        let _plsM = _sb_srv.players;
        if (_plsM) {
          for (let _pmi = 0; _pmi < _plsM.size(); _pmi++) {
            let _plM = _plsM.get(_pmi);
            if (!_plM || !_plM.isAlive() || _plM.isSpectator()) continue;
            if (Math.hypot(Number(_plM.x) - _tx, Number(_plM.z) - _tz) <= 20.0) {
              _sb_srv.runCommandSilent("title " + _plM.scoreboardName + " actionbar " + JSON.stringify({ text: "⚠ [迫擊砲轟炸倒數] " + _sec + " 秒後引爆！快閃避紅圈光柱！", color: _sec <= 2 ? "dark_red" : "red", bold: true }));
            }
          }
        }
      };
      for (let _stepT = 0; _stepT <= 90; _stepT += 10) {
        let _fracNow = (100 - _stepT) / 100.0;
        let _secMark = (_stepT % 20 === 0) ? (5 - Math.floor(_stepT / 20)) : 0;
        if (_stepT === 0) {
          _drawMortarTelegraph(_fracNow);
          if (_secMark > 0) _notifyMortarSec(_secMark);
        } else {
          _sb_srv.scheduleInTicks(_stepT, () => {
            try {
              if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_victory")) return;
              _drawMortarTelegraph(_fracNow);
              if (_secMark > 0) _notifyMortarSec(_secMark);
            } catch (_eMtW) {}
          });
        }
      }
      _sb_srv.scheduleInTicks(100, () => {
        try {
          if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_victory")) return;
          let _owM = _sb_srv.overworld();
          if (_owM) _owM.explode(null, _tx + 0.5, _ty + 0.3, _tz + 0.5, 1.5, false, "none");
        } catch (_eBatEx) {}
      });
    }
  }
  if (_changed) _sb_saveBatteries(_sb_p, _bats);
}

function _sb_spawnBloodMoonSappers(_sb_srv, _sb_lvl, _sb_p) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getTurretBaseOuterR(_sb_p);
  let _alive = 0;
  let _ents = _sb_lvl.getAllEntities();
  let _it = _ents.iterator();
  while (_it.hasNext()) {
    let _e = _it.next();
    if (_e && _e.isAlive() && _e.tags && _e.tags.contains("sb_bm_sapper")) _alive++;
  }
  if (_alive >= 2) {
    _sb_p.putInt("sb_bm_sappers_alive", _alive);
    _sb_p.putInt("sb_bloodmoon_phase", 1);
    return _alive;
  }
  let _spawned = 0;
  for (let _i = 0; _i < 4; _i++) {
    let _sx = _cx + _wallR + 12 + (_i === 3 ? 3 : 0);
    let _sz = _cz + (_i - 1.5) * 3;
    let _sy = _sb_findNaturalSurfaceY(_sb_lvl, _sx, _sz, -999);
    let _eid = (_i === 0) ? "minecraft:vindicator" : "minecraft:zombie";
    let _mob = _sb_lvl.createEntity(_eid);
    if (_mob) {
      _mob.setPosition(_sx + 0.5, _sy + 1.0, _sz + 0.5);
      _mob.addTag("sb_bm_sapper");
      _mob.setCustomName(Component.literal(_i === 0 ? "§4[血月攻城隊長] 破門工兵" : "§c[血月工兵] 爆破先鋒"));
      _mob.setCustomNameVisible(true);
      _mob.spawn();
      _spawned++;
    }
  }
  _sb_p.putInt("sb_bloodmoon_phase", 1);
  _sb_p.putInt("sb_bm_sappers_alive", _alive + _spawned);
  _sb_p.putBoolean("sb_bm_bounty_claimed", false);
  if (_spawned > 0) {
    _sb_emitAlert(_sb_srv, _sb_p, "crit", "§4§l[血月菁英事件鏈：攻城工兵小隊] §c" + _spawned + " 名敵方攻城工兵§f正逼近基地城門！同時肅清工兵與外圍迫擊砲即可領取雙倍反攻賞金！");
  }
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return _alive + _spawned;
}

function _sb_checkBloodMoonCounterBounty(_sb_srv, _sb_p) {
  if (!_sb_srv || !_sb_p) return;
  if (_sb_p.getInt("sb_bloodmoon_phase") !== 1) return;
  if (_sb_p.getBoolean("sb_bm_bounty_claimed")) return;
  let _aliveSappers = _sb_p.getInt("sb_bm_sappers_alive");
  let _aliveBats = _sb_countActiveBatteries(_sb_p);
  if (_aliveSappers === 0 && _aliveBats === 0) {
    _sb_p.putBoolean("sb_bm_bounty_claimed", true);
    _sb_p.putInt("sb_bloodmoon_phase", 2);
    try {
      if (_sb_srv.players && _sb_srv.players.size() > 0) {
        let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
        let _pl = _sb_srv.players.get(0);
        _VE.addBalance(_pl, 350);
        _VE.sendHudSync(_pl);
      }
    } catch (_eBmB) {}
    _sb_playRadioAlert(_sb_srv, "resupply");
    _sb_emitAlert(_sb_srv, _sb_p, "info", "§a§l[血月反攻勝利！] §f所有敵方迫擊砲陣地與攻城工兵已肅清，獲得反攻凱旋賞金 §e350 銅§f！");
    try { _sb_pushTelemetryAll(_sb_srv, _sb_srv.overworld(), _sb_p); } catch (_ePt) {}
  }
}

function _sb_onBloodMoonSapperDeath(_sb_srv, _sb_p, _sb_ent) {
  if (!_sb_srv || !_sb_p || !_sb_ent || !_sb_ent.tags) return false;
  if (!_sb_ent.tags.contains("sb_bm_sapper")) return false;
  _sb_p.putInt("sb_bm_sappers_killed", _sb_p.getInt("sb_bm_sappers_killed") + 1);
  _sb_p.putInt("sb_bm_sappers_alive", Math.max(0, _sb_p.getInt("sb_bm_sappers_alive") - 1));
  _sb_checkBloodMoonCounterBounty(_sb_srv, _sb_p);
  return true;
}

function _sb_tickBloodMoonSappers(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_dayNum, _sb_isNight) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;
  let _isBm = (_sb_isNight && (_sb_dayNum % 5 === 0)) || _sb_p.getBoolean("sb_bloodmoon_force");
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getTurretBaseOuterR(_sb_p);
  let _gateTargets = [];
  if (typeof _sb_getGateSpecs === "function") {
    try {
      let _wlvBm = Math.max(1, Number(_sb_p.getInt("sb_wall_lv") || 1));
      let _cyBm = _sb_p.getInt("sb_core_y");
      let _gsBm = _sb_getGateSpecs(_cx, _cyBm, _cz, _wlvBm, _sb_p);
      if (Array.isArray(_gsBm)) _gateTargets = _gsBm;
    } catch (_eGsBm) {}
  }
  if (_gateTargets.length === 0) {
    _gateTargets = [
      { dir: "north", zh: "北副門", gx: _cx, gz: _cz - 104 },
      { dir: "east",  zh: "東門",   gx: _cx + 132, gz: _cz - 2 },
      { dir: "south", zh: "南主門", gx: _cx, gz: _cz + 112 },
      { dir: "west",  zh: "西門",   gx: _cx - 132, gz: _cz - 2 }
    ];
  }

  let _alive = 0;
  let _atGateByDir = {};
  let _ents = _sb_lvl.getAllEntities();
  let _it = _ents.iterator();
  while (_it.hasNext()) {
    let _e = _it.next();
    if (_e && _e.isAlive() && _e.tags && _e.tags.contains("sb_bm_sapper")) {
      _alive++;
      let _bestG = _gateTargets[0];
      let _bestD = 1e9;
      for (let _gi = 0; _gi < _gateTargets.length; _gi++) {
        let _g = _gateTargets[_gi];
        let _gx = Number(_g.gx !== undefined ? _g.gx : _g.x);
        let _gz = Number(_g.gz !== undefined ? _g.gz : _g.z);
        let _d = Math.hypot(_gx - Number(_e.x), _gz - Number(_e.z));
        if (_d < _bestD) { _bestD = _d; _bestG = _g; }
      }
      let _tgx = Number(_bestG.gx !== undefined ? _bestG.gx : _bestG.x);
      let _tgz = Number(_bestG.gz !== undefined ? _bestG.gz : _bestG.z);
      let _tdir = String(_bestG.dir || _bestG.face || "east");
      if (_bestD <= 10.5) {
        _atGateByDir[_tdir] = (_atGateByDir[_tdir] || 0) + 1;
      } else {
        try {
          if (_e.navigation) _e.navigation.moveTo(_tgx + 0.5, Number(_e.y), _tgz + 0.5, 1.15);
        } catch (_eNavS) {}
      }
    }
  }
  _sb_p.putInt("sb_bm_sappers_alive", _alive);

  if (_isBm && _sb_p.getInt("sb_bloodmoon_phase") === 0 && _alive === 0) {
    _sb_spawnBloodMoonSappers(_sb_srv, _sb_lvl, _sb_p);
    return;
  }

  if (_sb_tick % 120 === 0) {
    for (let _gi = 0; _gi < _gateTargets.length; _gi++) {
      let _g = _gateTargets[_gi];
      let _dir = String(_g.dir || _g.face || "east");
      let _cnt = _atGateByDir[_dir] || 0;
      if (_cnt <= 0) continue;
      let _hpKey = "sb_gate_hp_" + _dir;
      let _curHp = _sb_p.getInt(_hpKey);
      if (_curHp > 0) {
        let _dmg = Math.min(_curHp, 15 * _cnt);
        if (typeof _sb_damageBaseGate === "function") {
          _sb_damageBaseGate(_sb_srv, _sb_lvl, _sb_p, _dir, _dmg, _sb_tick);
        } else {
          _sb_p.putInt(_hpKey, Math.max(0, _curHp - _dmg));
        }
        _sb_emitAlert(_sb_srv, _sb_p, "crit", "§c[工兵破門警告] §f" + String(_g.zh || _dir) + "遭 §4" + _cnt + " 名血月攻城工兵§f結構破壞（城門 HP -" + _dmg + "）！");
      }
    }
  }

  _sb_checkBloodMoonCounterBounty(_sb_srv, _sb_p);
}

function _sb_cmdBloodMoon(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_sub) {
  let _sub = String(_sb_sub || "start").trim().toLowerCase();
  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
  if (_sub === "status") {
    let _active = _sb_p.getBoolean("sb_bloodmoon_force") || (((Number(_sb_lvl.dayTime()) % 24000) >= 12000) && (_dayNum % 5 === 0));
    _sb_replyTarget(
      _sb_pl || _sb_srv,
      "§4[星蝕血月狀態] §f啟動=" + _active +
      " | 階段=" + _sb_p.getInt("sb_bloodmoon_phase") +
      " | 存活迫擊砲=" + _sb_countActiveBatteries(_sb_p) +
      " | 存活攻城工兵=" + _sb_p.getInt("sb_bm_sappers_alive") +
      " (累計擊殺=" + _sb_p.getInt("sb_bm_sappers_killed") + ")" +
      " | 反攻賞金=" + (_sb_p.getBoolean("sb_bm_bounty_claimed") ? "已領" : "未領")
    );
    return true;
  }
  if (_sub === "clear") {
    _sb_p.putBoolean("sb_bloodmoon_force", false);
    _sb_p.putInt("sb_bloodmoon_phase", 0);
    _sb_p.putInt("sb_bm_sappers_alive", 0);
    _sb_p.putBoolean("sb_bm_bounty_claimed", false);
    _sb_saveBatteries(_sb_p, []);
    try {
      let _ents = _sb_lvl.getAllEntities();
      let _it = _ents.iterator();
      let _rm = [];
      while (_it.hasNext()) {
        let _e = _it.next();
        if (_e && _e.tags && _e.tags.contains("sb_bm_sapper")) _rm.push(_e);
      }
      for (let _k = 0; _k < _rm.length; _k++) {
        try { _rm[_k].discard(); } catch (_edS) {}
      }
    } catch (_eClrS) {}
    _sb_replyTarget(_sb_pl || _sb_srv, "§e[血月控制] §f已解除強制星蝕血月狀態並清除殘餘工兵與砲陣。");
    _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
    return true;
  }
  _sb_p.putBoolean("sb_bloodmoon_force", true);
  _sb_p.putInt("sb_bloodmoon_announced_day", _dayNum - 1);
  _sb_spawnBloodMoonBatteries(_sb_srv, _sb_lvl, _sb_p, _dayNum);
  _sb_spawnBloodMoonSappers(_sb_srv, _sb_lvl, _sb_p);
  _sb_playRadioAlert(_sb_srv, "aa_lock");
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return true;
}

// =========================================================================
// R6: System-Only Create Big Cannons (CBC) Turrets & Player Blockade
// =========================================================================

var _sb_cbcTurretsCache = null;
var _sb_cbcTurretsCacheRaw = null;
var _sb_cbcClassCache = null;
var _sb_cbcPosClass = null;
var _sb_cbcAabbClass = null;

function _sb_invalidateCbcTurretsCache() {
  _sb_cbcTurretsCache = null;
  _sb_cbcTurretsCacheRaw = null;
}

globalThis._sb_invalidateCbcTurretsCache = _sb_invalidateCbcTurretsCache;

function _sb_getCbcBridge() {
  if (_sb_cbcClassCache !== null) return _sb_cbcClassCache;
  try {
    _sb_cbcClassCache = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge");
  } catch (_eCbcGet) {
    _sb_cbcClassCache = null;
  }
  return _sb_cbcClassCache;
}

function _sb_getCbcPosClass() {
  if (_sb_cbcPosClass === null) {
    _sb_cbcPosClass = _sb_cls("net.minecraft.core.BlockPos");
  }
  return _sb_cbcPosClass;
}

function _sb_getCbcAabbClass() {
  if (_sb_cbcAabbClass === null) {
    _sb_cbcAabbClass = _sb_cls("net.minecraft.world.phys.AABB");
  }
  return _sb_cbcAabbClass;
}

function _sb_loadCbcTurrets(_sb_p) {
  if (!_sb_p) return [];
  let _raw = String(_sb_p.getString("sb_cbc_turrets_json") || "[]");
  if (_sb_cbcTurretsCache !== null && _sb_cbcTurretsCacheRaw === _raw) {
    return _sb_cbcTurretsCache;
  }
  try {
    let _arr = JSON.parse(_raw);
    _sb_cbcTurretsCache = Array.isArray(_arr) ? _arr : [];
    _sb_cbcTurretsCacheRaw = _raw;
    return _sb_cbcTurretsCache;
  } catch (_eCt) {
    _sb_cbcTurretsCache = [];
    _sb_cbcTurretsCacheRaw = "[]";
    return _sb_cbcTurretsCache;
  }
}

function _sb_saveCbcTurrets(_sb_p, _list) {
  if (!_sb_p) return;
  try {
    let _arr = Array.isArray(_list) ? _list : [];
    let _raw = JSON.stringify(_arr);
    _sb_p.putString("sb_cbc_turrets_json", _raw);
    _sb_cbcTurretsCache = _arr;
    _sb_cbcTurretsCacheRaw = _raw;
  } catch (_eSct) {}
}

function _sb_isBlockedCbcId(_id, _lvlOpt, _xOpt, _yOpt, _zOpt, _forPlayerSurvival) {
  let _s = String(_id || "");
  if (
    _s.indexOf("create:") !== 0 &&
    _s.indexOf("createbigcannons:") !== 0 &&
    _s.indexOf("ritchiesprojectilelib:") !== 0
  ) {
    return false;
  }
  if (_forPlayerSurvival !== true && _lvlOpt && _xOpt !== undefined && _yOpt !== undefined && _zOpt !== undefined) {
    try {
      let _MCtrl = (typeof _sb_cls === "function") ? _sb_cls("com.starfall.bridge.StarfallCreateMechanismController") : null;
      if (_MCtrl && _MCtrl.isSystemMechanismCoord(_lvlOpt, Math.floor(Number(_xOpt)), Math.floor(Number(_yOpt)), Math.floor(Number(_zOpt)))) {
        return false;
      }
    } catch (_eSysMech) {}
  }
  return true;
}

function _sb_isCoordNearCbcTurret(_sb_p, _bx, _by, _bz, _radXZ) {
  let _r = (_radXZ !== undefined) ? Number(_radXZ) : 3;
  let _list = _sb_loadCbcTurrets(_sb_p);
  for (let _i = 0; _i < _list.length; _i++) {
    let _t = _list[_i];
    if (!_t || !_t.alive) continue;
    if (
      Math.abs(_bx - Number(_t.mx)) <= _r &&
      Math.abs(_bz - Number(_t.mz)) <= _r &&
      _by >= (Number(_t.my) - 2) &&
      _by <= (Number(_t.my) + 5)
    ) {
      return _t;
    }
  }
  return null;
}

function _sb_recordCbcBlockedOp(_sb_p, _sb_pl, _msg) {
  if (_sb_p) {
    _sb_p.putInt("sb_cbc_blocked_player_ops", _sb_p.getInt("sb_cbc_blocked_player_ops") + 1);
  }
  if (_sb_pl && _msg && typeof _sb_pl.displayClientMessage === "function") {
    try {
      let _CompC = _sb_cls("net.minecraft.network.chat.Component");
      _sb_pl.displayClientMessage(_CompC.literal(_msg), true);
    } catch (_eMc) {}
  }
}

function _sb_registerOrSpawnCbcTurret(_sb_lvl, _sb_p, _id, _role, _mx, _my, _mz, _facing, _source, _allowRespawnDead) {
  if (!_sb_lvl || !_sb_p) return false;
  let _canRespawn = (_allowRespawnDead === undefined) ? true : Boolean(_allowRespawnDead);
  let _list = _sb_loadCbcTurrets(_sb_p);
  let _existingIdx = -1;
  for (let _i = 0; _i < _list.length; _i++) {
    if (_list[_i] && _list[_i].id === _id) {
      _existingIdx = _i;
      break;
    }
  }
  let _Cbc = null;
  try { _Cbc = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge"); } catch (_eCbcCls) {}
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _loaded = Boolean(_sb_lvl.isLoaded(new _Pos(_mx, _my, _mz)));
  let _initPitch = (_role.indexOf("_aa") !== -1) ? 45.0 : 0.0;

  if (_existingIdx >= 0) {
    let _old = _list[_existingIdx];
    if (!_old.alive && !_canRespawn) {
      return false;
    }
    if (
      _old.alive &&
      Number(_old.mx) === _mx &&
      Number(_old.my) === _my &&
      Number(_old.mz) === _mz &&
      _old.role === _role &&
      _old.facing === _facing
    ) {
      if (_loaded && _Cbc) {
        if (_old.mounted === false) {
          let _okSp = false;
          try { _okSp = Boolean(_Cbc.spawnAndAssembleCbcTurret(_sb_lvl, _mx, _my, _mz, _role, _facing, 0.0, _initPitch)); } catch (_eSpM) {}
          _old.mounted = true;
          _old.assembled = _okSp;
          _sb_saveCbcTurrets(_sb_p, _list);
          return _okSp;
        }
        let _okE = Boolean(_Cbc.ensureTurretAssembled(_sb_lvl, _mx, _my, _mz, _role, _facing));
        if (_okE !== Boolean(_old.assembled)) {
          _old.assembled = _okE;
          _sb_saveCbcTurrets(_sb_p, _list);
        }
        return _okE;
      }
      return true;
    }
    if (_Cbc) {
      try { _Cbc.despawnAndClearTurret(_sb_lvl, Number(_old.mx), Number(_old.my), Number(_old.mz)); } catch (_eOldD) {}
    }
  }

  let _assembled = false;
  if (_loaded && _Cbc) {
    try {
      _assembled = Boolean(_Cbc.spawnAndAssembleCbcTurret(_sb_lvl, _mx, _my, _mz, _role, _facing, 0.0, _initPitch));
    } catch (_eSpC) {
      _assembled = false;
    }
  }

  let _rec = {
    id: _id,
    role: _role,
    mx: _mx,
    my: _my,
    mz: _mz,
    facing: _facing || "north",
    source: _source || "base",
    alive: true,
    mounted: _loaded,
    assembled: _assembled,
    yaw: 0.0,
    pitch: _initPitch,
    lastFireTick: 0
  };
  if (_existingIdx >= 0) _list[_existingIdx] = _rec;
  else _list.push(_rec);
  _sb_saveCbcTurrets(_sb_p, _list);
  return _assembled || !_loaded;
}

function _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, _source) {
  if (!_sb_p) return 0;
  let _list = _sb_loadCbcTurrets(_sb_p);
  if (_list.length === 0) return 0;
  let _Cbc = null;
  try { _Cbc = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge"); } catch (_eCbcD) {}
  let _kept = [];
  let _removed = 0;
  for (let _i = 0; _i < _list.length; _i++) {
    let _t = _list[_i];
    if (!_t) continue;
    if (_t.source === _source) {
      if (_sb_lvl && _Cbc) {
        try { _Cbc.despawnAndClearTurret(_sb_lvl, Number(_t.mx), Number(_t.my), Number(_t.mz)); } catch (_eDc) {}
      }
      _removed++;
    } else {
      _kept.push(_t);
    }
  }
  if (_removed > 0) _sb_saveCbcTurrets(_sb_p, _kept);
  return _removed;
}

function _sb_ensureBaseCbcTurrets(_sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p) return;
  if (!_sb_p.getBoolean("sb_core_built")) return;
  let _wlv = Math.max(0, _sb_p.getInt("sb_wall_lv"));
  if (_wlv < 2) {
    _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, "base");
    return;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _r = _sb_getTurretBaseOuterR(_sb_p);
  let _poly = (typeof _sb_getBasePolyProfile === "function") ? _sb_getBasePolyProfile(_sb_p, _r) : null;
  let _anchors = (_poly && typeof _sb_getBasePolyCornerAnchors === "function")
    ? _sb_getBasePolyCornerAnchors(_poly)
    : [[-(_r - 2), -(_r - 2)], [-(_r - 2), (_r - 2)], [(_r - 2), -(_r - 2)], [(_r - 2), (_r - 2)]];
  let _aaOff = (_wlv <= 2) ? 6 : ((_wlv === 3) ? 7 : 8);
  let _prepTurretPad = function (_tx, _ty, _tz, _clearTop) {
    try {
      for (let _dxP = -1; _dxP <= 1; _dxP++) {
        for (let _dzP = -1; _dzP <= 1; _dzP++) {
          for (let _dyP = 0; _dyP <= _clearTop; _dyP++) {
            let _bP = _sb_lvl.getBlock(_tx + _dxP, _ty + _dyP, _tz + _dzP);
            if (String(_bP.id || "") !== "minecraft:air") _bP.set("minecraft:air");
          }
        }
      }
      _sb_safeSetBlock(_sb_lvl, _tx, _ty - 1, _tz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
    } catch (_ePadT) {}
  };

  for (let _i = 0; _i < _anchors.length; _i++) {
    let _ax = Number(_anchors[_i][0]);
    let _az = Number(_anchors[_i][1]);
    let _aaFace = (_ax < 0 && _az < 0) ? "north" : ((_ax < 0 && _az > 0) ? "west" : ((_ax > 0 && _az < 0) ? "east" : "south"));
    let _mx = _cx + _ax;
    let _mz = _cz + _az;
    let _aaY = (typeof _sb_queryBaseTerraceY === "function" ? _sb_queryBaseTerraceY(_sb_p, _mx, _mz, _cy) : _cy) + _aaOff;
    _prepTurretPad(_mx, _aaY, _mz, 3);
    _sb_registerOrSpawnCbcTurret(_sb_lvl, _sb_p, "base_aa_" + _i, "friendly_aa", _mx, _aaY, _mz, _aaFace, "base");
  }

  let _agOff = (_wlv >= 3) ? 5 : 4;
  let _agSpecs = [];
  if (_sb_p.contains("sb_base_gates_json")) {
    try {
      let _gList = JSON.parse(String(_sb_p.getString("sb_base_gates_json") || "[]"));
      if (Array.isArray(_gList)) {
        for (let _gi = 0; _gi < _gList.length && _gi < 4; _gi++) {
          let _gt = _gList[_gi];
          if (!_gt) continue;
          let _gtx = _gt.gx !== undefined ? _gt.gx : _gt.x;
          let _gtz = _gt.gz !== undefined ? _gt.gz : _gt.z;
          if (_gtx === undefined || _gtz === undefined) continue;
          let _gDir = String(_gt.dir || _gt.side || "north");
          let _flankX = (_gDir === "north" || _gDir === "south") ? 8 : 0;
          let _flankZ = (_gDir === "east" || _gDir === "west") ? 8 : 0;
          _agSpecs.push({ id: "base_ag_" + _gi, x: Number(_gtx) + _flankX, z: Number(_gtz) + _flankZ, facing: _gDir });
        }
      }
    } catch (_eAg) {}
  }
  if (_agSpecs.length === 0) {
    _agSpecs = [
      { id: "base_ag_0", x: _cx + 8, z: _cz - _r, facing: "north" },
      { id: "base_ag_1", x: _cx - 8, z: _cz + _r, facing: "south" },
      { id: "base_ag_2", x: _cx + _r, z: _cz + 8, facing: "east" },
      { id: "base_ag_3", x: _cx - _r, z: _cz - 8, facing: "west" }
    ];
  }
  for (let _j = 0; _j < _agSpecs.length; _j++) {
    let _g = _agSpecs[_j];
    let _gx = _g.x;
    let _gz = _g.z;
    let _agY = (typeof _sb_queryBaseTerraceY === "function" ? _sb_queryBaseTerraceY(_sb_p, _gx, _gz, _cy) : _cy) + _agOff;
    _prepTurretPad(_gx, _agY, _gz, 2);
    _sb_registerOrSpawnCbcTurret(_sb_lvl, _sb_p, _g.id, "friendly_ag", _gx, _agY, _gz, _g.facing, "base");
  }
}

function _sb_pickOutpostTurretSlot(_sb_p, _sb_op, _slotOrder) {
  let _opR = (typeof _sb_getOutpostFootprintRadius === "function")
    ? _sb_getOutpostFootprintRadius(_sb_p, _sb_op, null)
    : 16;
  let _d = Math.max(10, _opR - 2);
  let _cands = [
    { dx: -_d, dz: 0, facing: "west" },
    { dx: 0, dz: -_d, facing: "north" },
    { dx: _d, dz: 0, facing: "east" },
    { dx: 0, dz: _d, facing: "south" },
    { dx: -_d, dz: 4, facing: "west" },
    { dx: _d, dz: -4, facing: "east" }
  ];
  let _valid = [];
  for (let _i = 0; _i < _cands.length; _i++) {
    let _c = _cands[_i];
    if (typeof _sb_isCircularOutpostRoadAngle === "function" && _sb_isCircularOutpostRoadAngle(_sb_p, _sb_op, _c.dx, _c.dz)) {
      continue;
    }
    _valid.push(_c);
  }
  if (_valid.length === 0) _valid = _cands;
  return _valid[_slotOrder % _valid.length];
}

function _sb_syncOutpostCbcTurrets(_sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_phase) {
  if (!_sb_lvl || !_sb_p || !_sb_op) return;
  let _src = "outpost_" + _sb_op.idx;
  let _owner = String(_sb_op.owner || "enemy");
  let _tier = Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  let _allowRespawnDead = (_sb_phase !== "watchdog");

  if (_sb_phase === "captured_friendly" || _sb_phase === "captured_enemy") {
    _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, _src);
  }

  let _mountOutpostTurret = function (_tid, _trole, _slot) {
    let _tx = _sb_op.x + _slot.dx;
    let _tz = _sb_op.z + _slot.dz;
    let _topY = _sb_oy - 1;
    try {
      for (let _sy = _sb_oy + 10; _sy >= _sb_oy; _sy--) {
        let _bid = String(_sb_lvl.getBlock(_tx, _sy, _tz).id || "");
        if (_bid !== "minecraft:air" && _bid !== "minecraft:cave_air" && _bid !== "minecraft:void_air") {
          _topY = _sy;
          break;
        }
      }
      if (_topY <= _sb_oy) {
        for (let _py = _sb_oy; _py <= _sb_oy + 2; _py++) {
          _sb_safeSetBlock(_sb_lvl, _tx, _py, _tz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
        }
        _topY = _sb_oy + 2;
      } else {
        let _topId = String(_sb_lvl.getBlock(_tx, _topY, _tz).id || "");
        if (_topId.indexOf("slab") !== -1 || _topId.indexOf("bars") !== -1 || _topId.indexOf("fence") !== -1 || _topId.indexOf("wall") !== -1 || _topId.indexOf("light") !== -1) {
          _sb_safeSetBlock(_sb_lvl, _tx, _topY, _tz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        }
      }
      for (let _dxC = -1; _dxC <= 1; _dxC++) {
        for (let _dzC = -1; _dzC <= 1; _dzC++) {
          for (let _cy = _topY + 1; _cy <= _topY + 4; _cy++) {
            let _cb = _sb_lvl.getBlock(_tx + _dxC, _cy, _tz + _dzC);
            if (String(_cb.id || "") !== "minecraft:air") _cb.set("minecraft:air");
          }
        }
      }
    } catch (_eOpPad) {}
    _sb_registerOrSpawnCbcTurret(_sb_lvl, _sb_p, _tid, _trole, _tx, _topY + 1, _tz, _slot.facing, _src, _allowRespawnDead);
  };

  if (_owner === "enemy") {
    if (_tier < 3) {
      _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, _src);
      return;
    }
    _mountOutpostTurret(_src + "_eaa", "enemy_aa", _sb_pickOutpostTurretSlot(_sb_p, _sb_op, 0));
    if (_tier >= 4) {
      _mountOutpostTurret(_src + "_eag", "enemy_ag", _sb_pickOutpostTurretSlot(_sb_p, _sb_op, 1));
    }
    return;
  }

  // Friendly outpost CBC turrets (bunker spec, Lv2+ main outpost, fortified, or Lv3+ ammo depot)
  let _spec = String(_sb_p.getString("sb_wf_spec_" + _sb_op.idx) || "");
  let _fort = Boolean(_sb_p.getBoolean("sb_wf_fortified_" + _sb_op.idx));
  let _mainLv = _sb_p.contains("sb_wf_main_lv_" + _sb_op.idx) ? _sb_p.getInt("sb_wf_main_lv_" + _sb_op.idx) : Number(_sb_op.mainLv || 0);
  let _ammoLv = _sb_p.getInt("sb_wf_ammo_lv_" + _sb_op.idx);
  if (_spec === "bunker" || _fort || _mainLv >= 2 || _ammoLv >= 3) {
    _mountOutpostTurret(_src + "_faa", "friendly_aa", _sb_pickOutpostTurretSlot(_sb_p, _sb_op, 0));
    if (_fort || _mainLv >= 3 || (_spec === "bunker" && _mainLv >= 2)) {
      _mountOutpostTurret(_src + "_fag", "friendly_ag", _sb_pickOutpostTurretSlot(_sb_p, _sb_op, 1));
    }
  }
}

globalThis._sb_onWarfrontOutpostCbcHook = function (_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_phase) {
  try {
    _sb_syncOutpostCbcTurrets(_sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_phase);
  } catch (_eHook) {}
};

function _sb_isCbcAirHostile(_ent, _mountY) {
  if (!_ent || !_ent.isAlive()) return false;
  if (_ent.tags && _ent.tags.contains("sb_tri_air")) return true;
  let _et = String(_ent.type || "");
  if (_et === "minecraft:phantom" || _et === "minecraft:blaze" || _et === "minecraft:ghast" || _et === "undead_revamp2:thespectre") {
    return true;
  }
  return _sb_isHostileEnemy(_ent) && Number(_ent.y) >= (_mountY + 4.0);
}

function _sb_tickCbcTurretNetwork(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _evenTick = ((_sb_tick % 2) === 0);
  let _doWatchdog = ((_sb_tick % 100) === 0);
  let _doCombat = ((_sb_tick % 10) === 0);
  if (!_evenTick && !_doWatchdog && !_doCombat) return;

  let _Cbc = _sb_getCbcBridge();
  if (!_Cbc) return;

  if (_evenTick) {
    try { _Cbc.tickPendingEnemyShells(_sb_lvl, _sb_tick); } catch (_ePs) {}
  }
  if (!_doWatchdog && !_doCombat) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;

  let _Pos = _sb_getCbcPosClass();
  let _AABB = _sb_getCbcAabbClass();

  if (_doWatchdog) {
    // Cleanup destroyed enemy mounts BEFORE watchdog sync so dead turrets are marked alive=false and never respawned
    let _preList = _sb_loadCbcTurrets(_sb_p);
    let _preDirty = false;
    for (let _pi = 0; _pi < _preList.length; _pi++) {
      let _pt = _preList[_pi];
      if (!_pt || !_pt.alive) continue;
      if (_pt.role !== "enemy_aa" && _pt.role !== "enemy_ag") continue;
      if (_pt.mounted === false) continue;
      let _pmx = Number(_pt.mx), _pmy = Number(_pt.my), _pmz = Number(_pt.mz);
      if (!_sb_lvl.isLoaded(new _Pos(_pmx, _pmy, _pmz))) continue;
      if (!_Cbc.isTurretMountIntact(_sb_lvl, _pmx, _pmy, _pmz)) {
        _pt.alive = false;
        _pt.assembled = false;
        _Cbc.despawnAndClearTurret(_sb_lvl, _pmx, _pmy, _pmz);
        _preDirty = true;
      }
    }
    if (_preDirty) _sb_saveCbcTurrets(_sb_p, _preList);

    _sb_ensureBaseCbcTurrets(_sb_lvl, _sb_p);
    if (typeof _sb_buildWarfrontOutpostList === "function") {
      try {
        let _wOps = _sb_buildWarfrontOutpostList(_sb_p);
        for (let _wi = 0; _wi < _wOps.length; _wi++) {
          let _wop = _wOps[_wi];
          if (!_sb_p.getBoolean("sb_wf_built_" + _wop.idx)) continue;
          let _woy = _sb_p.getInt("sb_wf_y_" + _wop.idx);
          if (_woy > 0) {
            _sb_syncOutpostCbcTurrets(_sb_lvl, _sb_p, _wop, _woy, "watchdog");
          }
        }
      } catch (_eWopSync) {}
    }
  }

  let _list = _sb_loadCbcTurrets(_sb_p);
  if (_list.length === 0) return;

  let _plCoords = [];
  if (_doCombat && _sb_srv.players) {
    for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
      let _pl = _sb_srv.players.get(_pi);
      if (!_pl || !_pl.isAlive() || _pl.isSpectator()) continue;
      _plCoords.push({ x: Number(_pl.x), z: Number(_pl.z) });
    }
  }

  let _basePowered = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _citadelAlive = _sb_p.getBoolean("sb_citadel_alive");
  let _dirty = false;

  for (let _i = 0; _i < _list.length; _i++) {
    let _t = _list[_i];
    if (!_t || !_t.alive) continue;
    let _mx = Number(_t.mx), _my = Number(_t.my), _mz = Number(_t.mz);
    let _pos = new _Pos(_mx, _my, _mz);
    if (!_sb_lvl.isLoaded(_pos)) continue;

    if (!_t.assembled || _doWatchdog) {
      let _isEnemy = (_t.role === "enemy_aa" || _t.role === "enemy_ag");
      if (_isEnemy && _t.mounted !== false && !_Cbc.isTurretMountIntact(_sb_lvl, _mx, _my, _mz)) {
        _t.alive = false;
        _t.assembled = false;
        _Cbc.despawnAndClearTurret(_sb_lvl, _mx, _my, _mz);
        _dirty = true;
        continue;
      }
      if (_t.mounted === false) {
        let _initP = (String(_t.role || "").indexOf("_aa") !== -1) ? 45.0 : 0.0;
        let _okSp = false;
        try { _okSp = Boolean(_Cbc.spawnAndAssembleCbcTurret(_sb_lvl, _mx, _my, _mz, _t.role, _t.facing || "north", 0.0, _initP)); } catch (_eSpL) {}
        _t.mounted = true;
        _t.assembled = _okSp;
        _dirty = true;
      } else {
        let _okAsm = Boolean(_Cbc.ensureTurretAssembled(_sb_lvl, _mx, _my, _mz, _t.role, _t.facing || "north"));
        if (_okAsm !== Boolean(_t.assembled)) {
          _t.assembled = _okAsm;
          _dirty = true;
        }
      }
    }

    if (!_doCombat || !_t.assembled) continue;

    if (_t.source === "base" && !_basePowered) continue;
    if (_t.source === "citadel" && !_citadelAlive) continue;
    if (_t.source && _t.source.indexOf("outpost_") === 0) {
      let _opIdxS = _t.source.substring(8);
      let _curOwner = _sb_p.contains("sb_wf_owner_" + _opIdxS) ? String(_sb_p.getString("sb_wf_owner_" + _opIdxS)) : "";
      let _wantFriendly = (_t.role.indexOf("friendly_") === 0);
      if ((_wantFriendly && _curOwner === "enemy") || (!_wantFriendly && _curOwner === "friendly")) {
        _t.alive = false;
        _Cbc.despawnAndClearTurret(_sb_lvl, _mx, _my, _mz);
        _dirty = true;
        continue;
      }
    }

    if (_t.role === "enemy_aa" || _t.role === "enemy_ag") {
      let _nearPlayer = false;
      for (let _pci = 0; _pci < _plCoords.length; _pci++) {
        let _pc = _plCoords[_pci];
        let _pdx = _pc.x - _mx;
        let _pdz = _pc.z - _mz;
        if ((_pdx * _pdx + _pdz * _pdz) <= 19600.0) {
          _nearPlayer = true;
          break;
        }
      }
      if (!_nearPlayer) {
        if (_t.role === "enemy_aa") continue;
        let _opCombat = false;
        if (_t.source && _t.source.indexOf("outpost_") === 0) {
          let _opCapKey = "sb_wf_cap_pct_" + _t.source.substring(8);
          if (_sb_p.contains(_opCapKey) && _sb_p.getInt(_opCapKey) > 0) _opCombat = true;
        }
        if (!_opCombat) continue;
      }
    }

    let _range = 72.0;
    let _minRange = 0.0;
    let _interval = 20;
    let _dmg = 10.0;
    let _isOutpostCbc = Boolean(_t.source && _t.source.indexOf("outpost_") === 0);
    if (_t.role === "friendly_aa") {
      _range = 72.0; _minRange = 0.0; _interval = 15; _dmg = 12.0;
    } else if (_t.role === "friendly_ag") {
      _range = 64.0; _minRange = 10.0; _interval = 35; _dmg = 28.0;
    } else if (_t.role === "enemy_aa") {
      _range = 96.0; _minRange = 0.0; _interval = _isOutpostCbc ? 35 : 25; _dmg = 5.5;
    } else {
      _range = 72.0; _minRange = 12.0; _interval = _isOutpostCbc ? 180 : 140; _dmg = 16.0;
    }

    let _box = new _AABB(_mx - _range, _my - 20, _mz - _range, _mx + _range, _my + 64, _mz + _range);
    let _ents = _sb_lvl.getEntitiesWithin(_box);
    let _best = null;
    let _bestDist2 = _range * _range;
    let _minD2 = _minRange * _minRange;
    let _px = _mx + 0.5, _py = _my + 2.5, _pz = _mz + 0.5;

    for (let _ei = 0; _ei < _ents.size(); _ei++) {
      let _e = _ents.get(_ei);
      if (!_e || !_e.isAlive()) continue;
      let _et = String(_e.type || "");
      let _ex = Number(_e.x), _ey = Number(_e.y) + 1.0, _ez = Number(_e.z);
      let _d2 = Math.pow(_ex - _px, 2) + Math.pow(_ey - _py, 2) + Math.pow(_ez - _pz, 2);
      if (_d2 > _bestDist2 || _d2 < _minD2) continue;

      if (_t.role === "friendly_aa") {
        if (_et === "minecraft:player" || _sb_isFriendlyDefender(_e)) continue;
        if (!_sb_isCbcAirHostile(_e, _my)) continue;
      } else if (_t.role === "friendly_ag") {
        if (_et === "minecraft:player" || _sb_isFriendlyDefender(_e)) continue;
        if (_sb_isCbcAirHostile(_e, _my)) continue;
        let _isPriority = Boolean(
          _et.indexOf("mutantmonsters:") === 0 ||
          (_e.tags && (_e.tags.contains("sb_lane_enemy") || _e.tags.contains("sb_night_raider") || _e.tags.contains("sb_bm_sapper")))
        );
        if (!_isPriority && !_sb_isHostileEnemy(_e)) continue;
      } else if (_t.role === "enemy_aa") {
        let _isPl = (_et === "minecraft:player") || (typeof _e.isPlayer === "function" && _e.isPlayer());
        let _isAirVeh = (_et.indexOf("superbwarfare:") === 0 || _et.indexOf("fcp:") === 0);
        if (!_isPl && !_isAirVeh) continue;
        if (_isPl && (_e.isSpectator() || (typeof _e.isCreative === "function" && _e.isCreative()))) continue;
        if (Number(_e.y) < (_my + 6.0)) continue;
      } else {
        // enemy_ag
        let _isPlG = (_et === "minecraft:player") || (typeof _e.isPlayer === "function" && _e.isPlayer());
        let _isVehG = (_et.indexOf("superbwarfare:") === 0 || _et.indexOf("fcp:") === 0) && typeof _e.getMaxHealth === "function";
        let _isFGuard = Boolean(_e.tags && (_e.tags.contains("sb_base_guard") || _e.tags.contains("sb_hired_guard") || _e.tags.contains("sb_lane_friendly")));
        if (!_isPlG && !_isVehG && !_isFGuard) continue;
        if (_isPlG && (_e.isSpectator() || (typeof _e.isCreative === "function" && _e.isCreative()))) continue;
      }

      _bestDist2 = _d2;
      _best = _e;
    }

    if (!_best) continue;
    let _tx = Number(_best.x), _ty = Number(_best.y) + 1.0, _tz = Number(_best.z);
    let _lastFire = Number(_t.lastFireTick || 0);
    if (_lastFire > _sb_tick + 200) _lastFire = 0;

    if ((_sb_tick - _lastFire) >= _interval) {
      let _fired = Boolean(_Cbc.fireTurretVolley(_sb_lvl, _mx, _my, _mz, _t.role, _best, _tx, _ty, _tz, _dmg, _sb_tick));
      if (_fired) {
        _t.lastFireTick = _sb_tick;
        _sb_p.putInt("sb_cbc_shots_total", _sb_p.getInt("sb_cbc_shots_total") + 1);
        _dirty = true;
      }
    } else {
      try { _Cbc.aimTurretAtTarget(_sb_lvl, _mx, _my, _mz, _tx, _ty, _tz); } catch (_eAim) {}
    }
  }

  if (_dirty) {
    _sb_saveCbcTurrets(_sb_p, _list);
  }
}

PlayerEvents.inventoryChanged(_sb_ev => {
  try {
    let _pl = _sb_ev.player;
    if (!_pl || _pl.isCreative() || _pl.isSpectator()) return;
    let _srv = _sb_ev.server;
    if (!_srv) return;
    let _itemId = _sb_ev.item ? String(_sb_ev.item.id || "") : "";
    let _inv = _pl.inventory;
    let _hit = _sb_isBlockedCbcId(_itemId);
    let _removed = 0;
    if (_inv) {
      for (let _i = 0; _i < _inv.getContainerSize(); _i++) {
        let _st = _inv.getItem(_i);
        if (_st && !_st.isEmpty() && _sb_isBlockedCbcId(_st.id)) {
          _removed += Number(_st.count || 1);
          _inv.setItem(_i, Item.of("minecraft:air"));
          _hit = true;
        }
      }
    }
    if (_hit || _removed > 0) {
      let _p = _srv.persistentData;
      _sb_recordCbcBlockedOp(_p, _pl, "§c[系統禁制] Create／CBC 物件僅供系統砲塔驅動，已自動回收。");
    }
  } catch (_eCbcInv) {}
});

ServerEvents.unloaded(_evUnl => {
  _sb_invalidateCbcTurretsCache();
  try {
    let _CbcU = _sb_getCbcBridge();
    if (_CbcU) _CbcU.clearPendingEnemyShells();
  } catch (_eUnl) {}
});


