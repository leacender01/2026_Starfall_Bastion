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

function _sb_tickBaseTurretNetwork(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;
  _sb_syncAllPlacedTurretsPowerAndStats(_sb_srv, _sb_lvl, _sb_p, _sb_tick, true);
  let _lv = Math.max(0, Math.min(3, _sb_p.getInt("sb_turret_lv")));
  if (_lv <= 0) return;

  let _cx = _sb_p.getInt("sb_core_x"), _cy = _sb_p.getInt("sb_core_y"), _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv")));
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
  let _wallR = _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv")));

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
    if ((_sb_isNight || _sb_p.getBoolean("sb_bloodmoon_force")) && (_sb_tick % 120 === 0)) {
      let _dx = _b.x - _cx, _dz = _b.z - _cz;
      let _len = Math.max(1, Math.hypot(_dx, _dz));
      let _tx = Math.round(_cx + (_dx / _len) * (_wallR + 4));
      let _tz = Math.round(_cz + (_dz / _len) * (_wallR + 4));
      let _ty = _sb_findNaturalSurfaceY(_sb_lvl, _tx, _tz, -999);
      for (let _k = 0; _k < 10; _k++) {
        let _ang = (_k / 10) * Math.PI * 2;
        _sb_srv.runCommandSilent("particle minecraft:dust{color:[1.0,0.12,0.12],scale:1.5} " + (_tx + Math.cos(_ang) * 3.0).toFixed(1) + " " + (_ty + 0.3) + " " + (_tz + Math.sin(_ang) * 3.0).toFixed(1) + " 0 0.05 0 0.01 1");
      }
      try { _sb_lvl.explode(null, _tx + 0.5, _ty + 0.3, _tz + 0.5, 1.5, false, "none"); } catch (_eBatEx) {}
    }
  }
  if (_changed) _sb_saveBatteries(_sb_p, _bats);
}

function _sb_spawnBloodMoonSappers(_sb_srv, _sb_lvl, _sb_p) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv")));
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
  let _wallR = _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv")));
  let _gx = _cx + _wallR;
  let _gz = _cz;

  let _alive = 0;
  let _atGate = 0;
  let _ents = _sb_lvl.getAllEntities();
  let _it = _ents.iterator();
  while (_it.hasNext()) {
    let _e = _it.next();
    if (_e && _e.isAlive() && _e.tags && _e.tags.contains("sb_bm_sapper")) {
      _alive++;
      let _d = Math.hypot(_gx - Number(_e.x), _gz - Number(_e.z));
      if (_d <= 10.0) {
        _atGate++;
      } else {
        try {
          if (_e.navigation) _e.navigation.moveTo(_gx, Number(_e.y), _gz, 1.15);
        } catch (_eNavS) {}
      }
    }
  }
  _sb_p.putInt("sb_bm_sappers_alive", _alive);

  if (_isBm && _sb_p.getInt("sb_bloodmoon_phase") === 0 && _alive === 0) {
    _sb_spawnBloodMoonSappers(_sb_srv, _sb_lvl, _sb_p);
    return;
  }

  if (_atGate > 0 && (_sb_tick % 120 === 0)) {
    let _curHp = _sb_p.getInt("sb_gate_hp_east");
    if (_curHp > 0) {
      let _dmg = Math.min(_curHp, 15 * _atGate);
      _sb_p.putInt("sb_gate_hp_east", Math.max(0, _curHp - _dmg));
      _sb_emitAlert(_sb_srv, _sb_p, "crit", "§c[工兵破門警告] §f東側城門遭 §4" + _atGate + " 名血月攻城工兵§f結構破壞（城門 HP -" + _dmg + "）！");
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

