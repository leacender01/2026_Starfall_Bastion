// Starfall Bastion Module: Base Camp T0, Lv1-Lv5 Fortifications, B1/AE2 & Power Plant Structures
// Loaded alphabetically after starfall_bastion_core.js.

function _sb_buildBasePowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_plv) {
  if (!_sb_lvl || !_sb_p) return false;
  let _lv = Math.max(1, Math.min(5, Number(_sb_plv || 1)));
  let _spec = _sb_getPowerSpec(_lv);
  let _pos = _sb_getPowerPlantCenter(_sb_p, _lv);
  let _px = _pos.x;
  let _py = _pos.y;
  let _pz = _pos.z;

  _sb_clearVolumeAir(_sb_lvl, _px - 2, _px + 2, _pz - 2, _pz + 2, _py, _py + 6);
  for (let _dx = -2; _dx <= 2; _dx++) {
    for (let _dz = -2; _dz <= 2; _dz++) {
      let _wx = _px + _dx;
      let _wz = _pz + _dz;
      let _isCorner = (Math.abs(_dx) === 2 && Math.abs(_dz) === 2);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _py, _wz, _isCorner);
      _sb_lvl.getBlock(_wx, _py - 1, _wz).set(_isCorner ? "minecraft:polished_blackstone_bricks" : "minecraft:polished_deepslate");
      if (_isCorner) {
        _sb_lvl.getBlock(_wx, _py, _wz).set("minecraft:iron_bars");
        _sb_lvl.getBlock(_wx, _py + 1, _wz).set("minecraft:iron_bars");
      }
    }
  }
  // Open courtyard generator core & console (easy sightlines, reachable by saboteurs during blackout raid)
  _sb_lvl.getBlock(_px, _py, _pz).set("minecraft:blast_furnace", { facing: "west" });
  _sb_safeSetBlock(_sb_lvl, _px, _py + 1, _pz, _spec.coreBlock, "minecraft:iron_block");
  _sb_safeSetBlock(_sb_lvl, _px + 1, _py, _pz, _spec.coreBlock, "minecraft:iron_block");
  _sb_lvl.getBlock(_px - 1, _py, _pz - 1).set("minecraft:redstone_block");
  _sb_lvl.getBlock(_px + 1, _py + 1, _pz - 1).set("minecraft:lightning_rod");
  if (_lv >= 2) {
    _sb_lvl.getBlock(_px + 1, _py + 1, _pz).set("minecraft:sea_lantern");
  }
  _sb_placeWallSign(_sb_srv, _sb_lvl, _px - 1, _py, _pz, "west", ["§b[基地發電廠 Lv" + _lv + "]", "§e" + _spec.label, "§a出力: " + _spec.kw + " kW", "§7右鍵搶修/查看"]);

  _sb_p.putInt("sb_power_x", _px);
  _sb_p.putInt("sb_power_y", _py);
  _sb_p.putInt("sb_power_z", _pz);
  _sb_p.putInt("sb_power_lv", _lv);
  _sb_p.putInt("sb_power_built_lv", _lv);
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_setPowerLamps(_sb_lvl, _sb_p, true);
  _sb_clearPlayerBlockMarksInBox(_sb_p, _px - 3, _py - 3, _pz - 3, _px + 3, _py + 6, _pz + 3);
  return true;
}

function _sb_repairPowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) {
    if (_sb_pl) _sb_pl.tell("§e[基地電網 Lv0] §f尚未建置發電廠，請至司令官解鎖「Lv1 應急柴油發電站」！");
    return false;
  }
  let _wasDown = _sb_p.getInt("sb_power_blackout_until") > 0 || _sb_p.getInt("sb_power_hp") < 100;
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_p.putBoolean("sb_power_raid_active", false);
  _sb_setPowerLamps(_sb_lvl, _sb_p, true);
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _px + " " + _py + " " + _pz + " 0.9 1.2");
  _sb_srv.runCommandSilent("particle minecraft:electric_spark " + (_px + 0.5) + " " + (_py + 1.2) + " " + (_pz + 0.5) + " 0.8 0.8 0.8 0.15 20 force");
  let _who = _sb_pl ? String(_sb_pl.scoreboardName) : "系統";
  let _spec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  if (_wasDown) {
    _sb_srv.tell("§a§l[發電廠搶修完成] §f" + _who + " 重新併網了「§e" + _spec.label + " Lv" + _spec.lv + "§f」（" + _spec.kw + " kW，HP 100%）！");
  } else if (_sb_pl) {
    _sb_pl.tell("§b[發電廠 Lv" + _spec.lv + "] §f" + _spec.label + "（" + _spec.kw + " kW）| 狀態：§a正常供電中 §7| §fHP：§a100/100");
  }
  return true;
}

function _sb_damagePowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_attackerName) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) return;
  let _blkUntil = _sb_p.getInt("sb_power_blackout_until");
  if (_blkUntil > _sb_tick) return;
  let _spec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _dmg = Math.max(8, Math.round(20 * _spec.dmgScale));
  let _curHp = _sb_p.getInt("sb_power_hp");
  let _nhp = Math.max(0, _curHp - _dmg);
  _sb_p.putInt("sb_power_hp", _nhp);
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  if (_nhp <= 0) {
    _sb_p.putInt("sb_power_blackout_until", _sb_tick + 800);
    _sb_p.putBoolean("sb_power_raid_active", false);
    _sb_setPowerLamps(_sb_lvl, _sb_p, false);
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.deactivate hostile @a " + _px + " " + _py + " " + _pz + " 1.0 0.7");
    _sb_srv.runCommandSilent("particle minecraft:large_smoke " + (_px + 0.5) + " " + (_py + 1.2) + " " + (_pz + 0.5) + " 0.9 0.9 0.9 0.05 24 force");
    _sb_playRadioAlert(_sb_srv, "power_blackout");
    _sb_emitAlert(_sb_srv, _sb_p, "crit", "§c§l[基地發電廠跳電！] §f" + _sb_attackerName + " 破壞了發電機組，全基地供電暫停 40 秒！（右鍵電廠主機或輪盤「搶修」可立即復電）");
  } else {
    let _lastA = _sb_p.getInt("sb_last_power_hit_alert");
    if (_lastA === 0 || (_sb_tick - _lastA) >= 120) {
      _sb_p.putInt("sb_last_power_hit_alert", _sb_tick);
      _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e[電廠受襲] §f敵軍正在破壞「" + _spec.label + "」(" + _px + ", " + _pz + ")！電廠剩餘 HP：§c" + _nhp + "/100§f！");
    }
  }
}

function _sb_tickBasePowerGrid(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_dayNum, _sb_isNight) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) {
    return;
  }
  let _blkUntil = _sb_p.getInt("sb_power_blackout_until");
  if (_blkUntil > 0 && _sb_tick >= _blkUntil) {
    _sb_p.putInt("sb_power_blackout_until", 0);
    _sb_p.putInt("sb_power_hp", 100);
    _sb_p.putBoolean("sb_power_raid_active", false);
    _sb_setPowerLamps(_sb_lvl, _sb_p, true);
    _sb_srv.tell("§a§l[電網自動復電] §f基地發電廠已重新併網恢復供電（HP 100%）！");
    _blkUntil = 0;
  }

  let _plv = Math.max(0, _sb_p.getInt("sb_power_lv"));
  if (_plv <= 0) return;
  let _isOnline = (_blkUntil === 0 || _sb_tick >= _blkUntil);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));

  // Idea 2: Real NeoForge Energy (FE) bus push from Power Plant to adjacent Oritech/MFFS/Flux devices
  if (_isOnline) {
    try {
      let _BridgeFe = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _pSpecFe = _sb_getPowerSpec(_plv);
      let _pxFe = _sb_p.getInt("sb_power_x");
      let _pyFe = _sb_p.getInt("sb_power_y");
      let _pzFe = _sb_p.getInt("sb_power_z");
      _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _pxFe, _pyFe, _pzFe, 14, _pSpecFe.kw * 20);
      if (_sb_p.getBoolean("sb_mffs_shield_built")) {
        _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _cx + 12, _cy, _cz - 11, 4, _pSpecFe.kw * 10);
      }
      if (_sb_p.getBoolean("sb_vehicle_unlocked")) {
        _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _cx + 6, _cy, _cz + 35, 6, _pSpecFe.kw * 10);
      }
    } catch (_eFePush) {}
  }

  if (_isOnline && _plv >= 2 && _sb_srv.players) {
    let _pxB = _sb_p.getInt("sb_power_x");
    let _pyB = _sb_p.getInt("sb_power_y");
    let _pzB = _sb_p.getInt("sb_power_z");
    let _pgDone = false;
    try {
      let _HPpg = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
      if (_HPpg) {
        _HPpg.tickPowerPlantBuffsAndZap(_sb_srv, _sb_lvl, _cx, _cz, _wallR, _plv, _pxB, _pyB, _pzB);
        _pgDone = true;
      }
    } catch (_eJavaPg) {}
    if (!_pgDone) {
      let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
      let _range = _wallR + 14;
      for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
        let _pl = _sb_srv.players.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        if (Math.abs(Number(_pl.x) - _cx) <= _range && Math.abs(Number(_pl.z) - _cz) <= _range) {
          try { _pl.addEffect(new _MobEff(_MobEffs.DIG_SPEED, 100, (_plv >= 5 ? 1 : 0), true, false)); } catch (_eH) {}
          if (_plv >= 3) {
            try { _pl.addEffect(new _MobEff(_MobEffs.DAMAGE_RESISTANCE, 100, 0, true, false)); } catch (_eRes) {}
          }
          if (_plv >= 4) {
            try { _pl.addEffect(new _MobEff(_MobEffs.MOVEMENT_SPEED, 100, 0, true, false)); } catch (_eSpd) {}
          }
          if (_plv >= 5) {
            try { _pl.addEffect(new _MobEff(_MobEffs.DAMAGE_BOOST, 100, 0, true, false)); } catch (_eStr) {}
          }
        }
      }
      if (_plv >= 5) {
        let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
        let _zBox = new _AABB(_pxB - 4.5, _pyB - 1, _pzB - 4.5, _pxB + 4.5, _pyB + 4, _pzB + 4.5);
        let _zList = _sb_lvl.getEntitiesWithin(_zBox);
        for (let _zi = 0; _zi < _zList.size(); _zi++) {
          let _ze = _zList.get(_zi);
          if (_ze && _ze.isAlive() && _sb_isHostileEnemy(_ze) && !_sb_isFriendlyDefender(_ze)) {
            try { _ze.attack(_sb_lvl.damageSources().magic(), 4.0); } catch (_eZp) {}
          }
        }
      }
    }
  }

  // Low-frequency (20% chance per night from Day 2+) sabotage raid against the open Power Plant
  if (_sb_isNight && _sb_dayNum >= 2 && _sb_p.getInt("sb_power_raid_day") !== _sb_dayNum && !_sb_p.getBoolean("sb_paused")) {
    _sb_p.putInt("sb_power_raid_day", _sb_dayNum);
    if (Math.random() < 0.20) {
      _sb_p.putBoolean("sb_power_raid_active", true);
      let _dirs = _sb_getNightAttackDirs(_sb_p, _sb_dayNum, _sb_srv, false);
      let _raidType = (_sb_dayNum >= 4) ? "undead_revamp2:thehunter" : "minecraft:zombie";
      let _raidCount = Math.min(6, Math.round(2 * _sb_getPlayerMobScale(_sb_srv, _sb_p).capMult));
      let _spawnedR = 0;
      for (let _ri = 0; _ri < _raidCount; _ri++) {
        let _rp = _sb_pickDirectionalCoord(_cx, _cz, Math.max(_wallR + 10, 26), Math.max(_wallR + 20, 38), _dirs);
        let _ry = _sb_findSurfaceY(_sb_lvl, _rp.x, _rp.z);
        if (_ry >= (_cy - 4) && _sb_spawnTriMob(_sb_lvl, _raidType, _rp.x, _ry, _rp.z, ["sb_power_saboteur", "sb_tri_mob"], _cx, _cy, _cz, null)) {
          _spawnedR++;
        }
      }
      if (_spawnedR > 0) {
        _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e§l[電網突襲警訊] §f偵測到 §c" + _spawnedR + " 名敵方破壞兵§f企圖摸進基地發電廠（" + _sb_p.getInt("sb_power_x") + ", " + _sb_p.getInt("sb_power_z") + "），請留意防線避免跳電！");
      }
    }
  }
}

function _sb_repairFortressGates(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wallLv) {
  let _srv = _sb_lvl ? _sb_lvl.server : null;
  if (_srv && _srv.persistentData) {
    _sb_repairAllBaseDefenses(_srv, _sb_lvl, _srv.persistentData);
  }
}

function _sb_buildStarterCampT0(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  let _r0 = 26;
  // Clear tall grass & vegetation FIRST (top-down, flag 50) BEFORE replacing floor blocks so 0 stray seeds ever drop
  for (let _sb_dx = -_r0; _sb_dx <= _r0; _sb_dx++) {
    for (let _sb_dz = -_r0; _sb_dz <= _r0; _sb_dz++) {
      let _sb_wx = _sb_cx + _sb_dx;
      let _sb_wz = _sb_cz + _sb_dz;
      _sb_clearColumnAir(_sb_lvl, _sb_wx, _sb_wz, _sb_cy, _sb_cy + 28);
      let _isEdge = (Math.abs(_sb_dx) === _r0 || Math.abs(_sb_dz) === _r0);
      _sb_fillFoundationSkirt(_sb_lvl, _sb_wx, _sb_cy, _sb_wz, _isEdge);
      let _isHighway = (Math.abs(_sb_dx) <= 1 || Math.abs(_sb_dz) <= 1);
      let _isCurb = (Math.abs(_sb_dx) === 2 || Math.abs(_sb_dz) === 2);
      if (Math.abs(_sb_dx) <= 1 && Math.abs(_sb_dz) <= 1) {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set("minecraft:iron_block");
      } else if (_isEdge || (!_isHighway && _isCurb)) {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set("minecraft:polished_deepslate");
      } else {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set(_isHighway ? "minecraft:gray_concrete" : "minecraft:light_gray_concrete");
      }
    }
  }

  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r0, _r0 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r0, "minecraft:polished_deepslate");
  _sb_lvl.getBlock(_sb_cx, _sb_cy, _sb_cz).set("minecraft:beacon");

  // Perimeter corner floodlights at open T0 pad corners (no walls or watchtowers yet)
  let _sb_t0Markers = [[-_r0, -_r0], [-_r0, _r0], [_r0, -_r0], [_r0, _r0]];
  for (let _tm = 0; _tm < _sb_t0Markers.length; _tm++) {
    let _mx = _sb_cx + _sb_t0Markers[_tm][0];
    let _mz = _sb_cz + _sb_t0Markers[_tm][1];
    _sb_lvl.getBlock(_mx, _sb_cy, _mz).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_mx, _sb_cy + 1, _mz).set("minecraft:sea_lantern");
  }

  // Asymmetric tactical courtyard lighting & low FOB sandbag barricades (breaks rigid grid monotony)
  let _sb_streetLamps = [
    [_sb_cx - 3, _sb_cz - 18], [_sb_cx + 3, _sb_cz - 18],
    [_sb_cx - 3, _sb_cz + 18], [_sb_cx + 3, _sb_cz + 18],
    [_sb_cx + 17, _sb_cz - 3], [_sb_cx - 17, _sb_cz + 3]
  ];
  for (let _sl = 0; _sl < _sb_streetLamps.length; _sl++) {
    let _slx = _sb_streetLamps[_sl][0];
    let _slz = _sb_streetLamps[_sl][1];
    _sb_lvl.getBlock(_slx, _sb_cy, _slz).set("minecraft:iron_bars");
    _sb_lvl.getBlock(_slx, _sb_cy + 1, _slz).set("minecraft:iron_bars");
    _sb_lvl.getBlock(_slx, _sb_cy + 2, _slz).set("minecraft:sea_lantern");
  }
  let _sb_fobAccents = [
    [_sb_cx + 11, _sb_cz - 9, "superbwarfare:sandbag", "minecraft:polished_deepslate"],
    [_sb_cx + 12, _sb_cz - 9, "superbwarfare:sandbag", "minecraft:polished_deepslate"],
    [_sb_cx + 12, _sb_cz - 8, "superbwarfare:ammo_box", "minecraft:barrel"],
    [_sb_cx - 4, _sb_cz + 14, "fcp:hesco_sand", "minecraft:polished_deepslate"],
    [_sb_cx - 4, _sb_cz + 15, "fcp:hesco_sand", "minecraft:polished_deepslate"],
    [_sb_cx + 13, _sb_cz + 13, "superbwarfare:ammo_box", "minecraft:barrel"],
    [_sb_cx + 14, _sb_cz + 13, "superbwarfare:sandbag", "minecraft:polished_deepslate"]
  ];
  for (let _fa = 0; _fa < _sb_fobAccents.length; _fa++) {
    _sb_safeSetBlock(_sb_lvl, _sb_fobAccents[_fa][0], _sb_cy, _sb_fobAccents[_fa][1], _sb_fobAccents[_fa][2], _sb_fobAccents[_fa][3]);
  }

  // Starter utility stations (aligned inside future Lv2 NW Command HQ 1F -15..-6, -15..-7)
  _sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 14).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 14).set("minecraft:furnace", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 11, _sb_cy, _sb_cz - 14).set("minecraft:furnace", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 9).set("minecraft:chest", { facing: "north" });
  _sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 9).set("minecraft:chest", { facing: "north" });

  // Spacious SW Barracks camo-canopy 4-bed shelter (-15..-7, +12..+17) — zero overlap with Lv2 enclosure walls!
  for (let _bx = -15; _bx <= -7; _bx++) {
    for (let _bz = 14; _bz <= 17; _bz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _bx, _sb_cy + 3, _sb_cz + _bz, "oritech:iron_plating_block", "minecraft:deepslate_tile_slab");
    }
  }
  let _sb_camoPosts = [[-15, 14], [-7, 14], [-15, 17], [-7, 17]];
  for (let _cp = 0; _cp < _sb_camoPosts.length; _cp++) {
    for (let _py = 0; _py <= 2; _py++) {
      _sb_lvl.getBlock(_sb_cx + _sb_camoPosts[_cp][0], _sb_cy + _py, _sb_cz + _sb_camoPosts[_cp][1]).set("minecraft:iron_bars");
    }
  }
  _sb_lvl.getBlock(_sb_cx - 11, _sb_cy + 2, _sb_cz + 14).set("minecraft:sea_lantern");
  let _sb_bedIds = ["minecraft:red_bed", "minecraft:blue_bed", "minecraft:green_bed", "minecraft:yellow_bed"];
  let _sb_bedDxList = [-14, -12, -10, -8];
  for (let _bi = 0; _bi < _sb_bedIds.length; _bi++) {
    let _bwx = _sb_cx + _sb_bedDxList[_bi];
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 15).set(_sb_bedIds[_bi], { facing: "south", part: "foot" });
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 16).set(_sb_bedIds[_bi], { facing: "south", part: "head" });
  }

  _sb_buildBaseVault(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz);
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 32);
}

function _sb_buildFortressTier1Walls(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  let _r0 = 26;
  // Perimeter defensive walls (Modern Hesco + Steel + Sandbag) & 4 N/S/E/W gates
  for (let _sb_dx = -_r0; _sb_dx <= _r0; _sb_dx++) {
    for (let _sb_dz = -_r0; _sb_dz <= _r0; _sb_dz++) {
      if (Math.abs(_sb_dx) !== _r0 && Math.abs(_sb_dz) !== _r0) continue;
      let _sb_wx = _sb_cx + _sb_dx;
      let _sb_wz = _sb_cz + _sb_dz;
      let _sb_isGate = (Math.abs(_sb_dx) <= 2 && Math.abs(_sb_dz) === _r0) || (Math.abs(_sb_dz) <= 2 && Math.abs(_sb_dx) === _r0);
      if (_sb_isGate) {
        let _sb_gFace = (_sb_dz === -_r0) ? "north" : ((_sb_dz === _r0) ? "south" : ((_sb_dx === -_r0) ? "west" : "east"));
        _sb_lvl.getBlock(_sb_wx, _sb_cy, _sb_wz).set("minecraft:iron_door", { facing: _sb_gFace, half: "lower", hinge: "left", open: "false" });
        _sb_lvl.getBlock(_sb_wx, _sb_cy + 1, _sb_wz).set("minecraft:iron_door", { facing: _sb_gFace, half: "upper", hinge: "left", open: "false" });
        _sb_lvl.getBlock(_sb_wx, _sb_cy + 2, _sb_wz).set("minecraft:yellow_concrete");
        _sb_lvl.getBlock(_sb_wx, _sb_cy + 3, _sb_wz).set("minecraft:deepslate_brick_slab", { type: "bottom" });
      } else {
        let _isPost = (Math.abs(_sb_dx) % 5 === 0 && Math.abs(_sb_dz) % 5 === 0);
        _sb_lvl.getBlock(_sb_wx, _sb_cy, _sb_wz).set("minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 1, _sb_wz, _isPost ? "superbwarfare:steel_block" : "fcp:hesco_sand", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 2, _sb_wz, _isPost ? "oritech:iron_plating_block" : "minecraft:polished_deepslate", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 3, _sb_wz, ((Math.abs(_sb_dx) + Math.abs(_sb_dz)) % 2 === 0) ? "superbwarfare:sandbag" : "minecraft:deepslate_brick_slab", "minecraft:deepslate_brick_slab");
      }
    }
  }

  // Gatehouse arch pillars & outer corner buttresses
  let _sb_gateArchPosts = [
    [_sb_cx - 3, _sb_cz - _r0], [_sb_cx + 3, _sb_cz - _r0],
    [_sb_cx - 3, _sb_cz + _r0], [_sb_cx + 3, _sb_cz + _r0],
    [_sb_cx - _r0, _sb_cz - 3], [_sb_cx - _r0, _sb_cz + 3],
    [_sb_cx + _r0, _sb_cz - 3], [_sb_cx + _r0, _sb_cz + 3]
  ];
  for (let _gp = 0; _gp < _sb_gateArchPosts.length; _gp++) {
    _sb_safeSetBlock(_sb_lvl, _sb_gateArchPosts[_gp][0], _sb_cy + 3, _sb_gateArchPosts[_gp][1], "superbwarfare:steel_block", "minecraft:polished_deepslate");
  }
  let _sb_gateLamps = [
    [_sb_cx, _sb_cy + 3, _sb_cz - (_r0 + 1)], [_sb_cx, _sb_cy + 3, _sb_cz + (_r0 + 1)],
    [_sb_cx - (_r0 + 1), _sb_cy + 3, _sb_cz], [_sb_cx + (_r0 + 1), _sb_cy + 3, _sb_cz]
  ];
  for (let _gl = 0; _gl < _sb_gateLamps.length; _gl++) {
    _sb_lvl.getBlock(_sb_gateLamps[_gl][0], _sb_gateLamps[_gl][1], _sb_gateLamps[_gl][2]).set("minecraft:sea_lantern");
  }

  // 4 corner watchtower platforms & Sea Lantern floodlights
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _sb_c = 0; _sb_c < _sb_corners.length; _sb_c++) {
    let _sb_sx = _sb_corners[_sb_c][0];
    let _sb_sz = _sb_corners[_sb_c][1];
    for (let _sb_ox = _r0 - 2; _sb_ox <= _r0; _sb_ox++) {
      for (let _sb_oz = _r0 - 2; _sb_oz <= _r0; _sb_oz++) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _sb_sx * _sb_ox, _sb_cy + 2, _sb_cz + _sb_sz * _sb_oz, "oritech:iron_plating_block", "minecraft:polished_deepslate");
      }
    }
    let _sb_lx = _sb_cx + _sb_sx * _r0;
    let _sb_lz = _sb_cz + _sb_sz * _r0;
    _sb_safeSetBlock(_sb_lvl, _sb_lx, _sb_cy + 3, _sb_lz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_lx, _sb_cy + 4, _sb_lz).set("minecraft:sea_lantern");
  }

  let _sb_wallTorches = [
    [_sb_cx - 3, _sb_cy + 4, _sb_cz - _r0], [_sb_cx + 3, _sb_cy + 4, _sb_cz - _r0],
    [_sb_cx - 3, _sb_cy + 4, _sb_cz + _r0], [_sb_cx + 3, _sb_cy + 4, _sb_cz + _r0],
    [_sb_cx - _r0, _sb_cy + 4, _sb_cz - 3], [_sb_cx - _r0, _sb_cy + 4, _sb_cz + 3],
    [_sb_cx + _r0, _sb_cy + 4, _sb_cz - 3], [_sb_cx + _r0, _sb_cy + 4, _sb_cz + 3]
  ];
  for (let _sb_t = 0; _sb_t < _sb_wallTorches.length; _sb_t++) {
    let _sb_tp = _sb_wallTorches[_sb_t];
    _sb_lvl.getBlock(_sb_tp[0], _sb_tp[1], _sb_tp[2]).set("minecraft:sea_lantern");
  }

  _sb_buildFortressLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz);
  _sb_resetAllGateHp(_sb_srv, _sb_lvl, _sb_p);
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 32);
}

function _sb_buildFortressLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  let _sb_firstPos = "";
  for (let _sb_c = 0; _sb_c < _sb_corners.length; _sb_c++) {
    let _sb_sx = _sb_corners[_sb_c][0];
    let _sb_sz = _sb_corners[_sb_c][1];
    let _sb_colX = _sb_cx + _sb_sx * 24;
    let _sb_ladX = _sb_cx + _sb_sx * 23;
    let _sb_ladZ = _sb_cz + _sb_sz * 25;
    let _sb_facing = (_sb_sx === 1) ? "west" : "east";
    for (let _sb_dy = 0; _sb_dy <= 2; _sb_dy++) {
      _sb_lvl.getBlock(_sb_colX, _sb_cy + _sb_dy, _sb_ladZ).set("minecraft:polished_basalt");
      _sb_lvl.getBlock(_sb_ladX, _sb_cy + _sb_dy, _sb_ladZ).set("minecraft:ladder", { facing: _sb_facing });
    }
    if (_sb_c === 0) {
      _sb_firstPos = _sb_ladX + " " + _sb_cy + " " + _sb_ladZ;
    }
  }
  console.info("[StarfallBastion] Watchtower ladders built (sample=" + _sb_firstPos + ")");
}

function _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wallR, _sb_topDy, _sb_pillarBlk) {
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _c = 0; _c < _sb_corners.length; _c++) {
    let _sx = _sb_corners[_c][0];
    let _sz = _sb_corners[_c][1];
    let _colX = _sb_cx + _sx * (_sb_wallR - 2);
    let _ladX = _sb_cx + _sx * (_sb_wallR - 3);
    let _ladZ = _sb_cz + _sz * (_sb_wallR - 1);
    let _facing = (_sx === 1) ? "west" : "east";
    _sb_fillFoundationSkirt(_sb_lvl, _ladX, _sb_cy, _ladZ, false);
    if (_sb_isReplaceable(String(_sb_lvl.getBlock(_ladX, _sb_cy - 1, _ladZ).id))) {
      _sb_lvl.getBlock(_ladX, _sb_cy - 1, _ladZ).set("minecraft:polished_basalt");
    }
    for (let _dy = 0; _dy <= _sb_topDy + 1; _dy++) {
      _sb_lvl.getBlock(_ladX, _sb_cy + _dy, _ladZ).set("minecraft:air");
    }
    for (let _dy2 = 0; _dy2 <= _sb_topDy; _dy2++) {
      _sb_lvl.getBlock(_colX, _sb_cy + _dy2, _ladZ).set(_sb_pillarBlk);
      _sb_lvl.getBlock(_ladX, _sb_cy + _dy2, _ladZ).set("minecraft:ladder", { facing: _facing });
    }
  }
}

function _sb_getWallRadius(_sb_wlv) {
  return { 0: 26, 1: 26, 2: 26, 3: 30, 4: 46, 5: 60 }[_sb_wlv] || 26;
}

function _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_dzWall, _sb_wallId) {
  try {
    let _Hangar = _sb_cls("rearth.oritech.block.blocks.decorative.HangarDoorBlock");
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _wz = _sb_cz + _sb_dzWall;
    let _lintelId = _sb_wallId || "securitycraft:reinforced_deepslate_bricks";
    for (let _dx = 12; _dx <= 16; _dx++) {
      let _wx = _sb_cx + _dx;
      for (let _dy = 0; _dy <= 4; _dy++) {
        _sb_lvl.getBlock(_wx, _sb_cy + _dy, _wz).set("minecraft:air");
      }
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set("minecraft:air");
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, true);
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set("oritech:hangar_door", { facing: "up", rotated: "false", open: "false" });
      let _pos = new _Pos(_wx, _sb_cy - 1, _wz);
      let _st = _sb_lvl.getBlockState(_pos);
      let _segDir = _Hangar.getSegmentDirection(_st);
      let _dVec = ({ north: [0, 0, -1], south: [0, 0, 1], west: [-1, 0, 0], east: [1, 0, 0], up: [0, 1, 0], down: [0, -1, 0] })[String(_segDir).toLowerCase()] || [0, 1, 0];
      for (let _part = 1; _part <= 2; _part++) {
        let _hp = _pos.offset(_dVec[0] * _part, _dVec[1] * _part, _dVec[2] * _part);
        _sb_lvl.getBlock(_hp.getX(), _hp.getY(), _hp.getZ()).set("oritech:hangar_door_helper", { part: String(_part), facing: "up", rotated: "false", open: "false" });
      }
      _sb_lvl.getBlock(_wx, _sb_cy + 2, _wz).set(_lintelId);
      _sb_lvl.getBlock(_wx, _sb_cy + 3, _wz).set(_lintelId);
      _sb_lvl.getBlock(_wx, _sb_cy + 4, _wz).set("minecraft:polished_blackstone_bricks");
    }
    _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 14, _sb_cy + 3, _wz - 1, "north", ["§6[停機坪機庫門]", "§f戰機 / 坦克出口", "§e靠近或右鍵自動開啟", ""]);
    _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 14, _sb_cy + 3, _wz + 1, "south", ["§6[停機坪機庫門]", "§f戰機 / 坦克入口", "§e靠近或右鍵自動開啟", ""]);
  } catch (_eHd) {
    console.warn("[StarfallBastion] Hangar door placement warning: " + _eHd);
  }
}

function _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_oldR) {
  // 1. Clear ALL spikes & early barbed wire on superseded ring (oldR +- 1..2)
  for (let _dx = -(_sb_oldR + 2); _dx <= (_sb_oldR + 2); _dx++) {
    for (let _dz = -(_sb_oldR + 2); _dz <= (_sb_oldR + 2); _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_r !== _sb_oldR + 2 && _r !== _sb_oldR + 1 && _r !== _sb_oldR - 1) continue;
      let _blk = _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy, _sb_cz + _dz);
      let _bid = String(_blk.id);
      if (_bid === "spikyspikes:iron_spike" || (_r === _sb_oldR + 2 && _bid === "superbwarfare:barbed_wire")) {
        _blk.set("minecraft:air");
      }
    }
  }
  // 2. Open wide 11-block cardinal avenues (|off| <= 5) + R19 SE airfield corridor (dx=10..17)
  for (let _off = -5; _off <= 5; _off++) {
    let _spots = [
      [_sb_cx + _off, _sb_cz - _sb_oldR],
      [_sb_cx + _off, _sb_cz + _sb_oldR],
      [_sb_cx - _sb_oldR, _sb_cz + _off],
      [_sb_cx + _sb_oldR, _sb_cz + _off]
    ];
    for (let _si = 0; _si < _spots.length; _si++) {
      for (let _wy = 0; _wy <= 4; _wy++) {
        let _b = _sb_lvl.getBlock(_spots[_si][0], _sb_cy + _wy, _spots[_si][1]);
        if (String(_b.id) !== "minecraft:air") _b.set("minecraft:air");
      }
    }
  }
  let _pillars = [
    [_sb_cx - 6, _sb_cz - _sb_oldR], [_sb_cx + 6, _sb_cz - _sb_oldR],
    [_sb_cx - 6, _sb_cz + _sb_oldR], [_sb_cx + 6, _sb_cz + _sb_oldR],
    [_sb_cx - _sb_oldR, _sb_cz - 6], [_sb_cx - _sb_oldR, _sb_cz + 6],
    [_sb_cx + _sb_oldR, _sb_cz - 6], [_sb_cx + _sb_oldR, _sb_cz + 6]
  ];
  for (let _pi = 0; _pi < _pillars.length; _pi++) {
    _sb_lvl.getBlock(_pillars[_pi][0], _sb_cy + 3, _pillars[_pi][1]).set("minecraft:sea_lantern");
  }
  if (_sb_oldR === 19) {
    for (let _hx = 10; _hx <= 17; _hx++) {
      for (let _wy = 0; _wy <= 4; _wy++) {
        let _hb = _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + _wy, _sb_cz + 19);
        if (String(_hb.id) !== "minecraft:air") _hb.set("minecraft:air");
      }
    }
  }
}

function _sb_setHangarDoor5WideOpen(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_dzWall, _sb_openBool) {
  let _hChanged = false;
  try {
    let _Hangar = _sb_cls("rearth.oritech.block.blocks.decorative.HangarDoorBlock");
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _Bool = _sb_cls("java.lang.Boolean");
    let _hVal = _Bool.valueOf(Boolean(_sb_openBool));
    let _hz = _sb_cz + _sb_dzWall;
    for (let _dx = 12; _dx <= 16; _dx++) {
      let _ap = new _Pos(_sb_cx + _dx, _sb_cy - 1, _hz);
      if (String(_sb_lvl.getBlock(_ap.getX(), _ap.getY(), _ap.getZ()).id) !== "oritech:hangar_door") continue;
      let _ast = _sb_lvl.getBlockState(_ap);
      if (_ast.hasProperty(_Hangar.OPENED)) {
        _sb_lvl.setBlock(_ap, _ast.setValue(_Hangar.OPENED, _hVal), 18);
        _hChanged = true;
      }
      let _segDir = _Hangar.getSegmentDirection(_ast);
      let _dVec = ({ north: [0, 0, -1], south: [0, 0, 1], west: [-1, 0, 0], east: [1, 0, 0], up: [0, 1, 0], down: [0, -1, 0] })[String(_segDir).toLowerCase()] || [0, 1, 0];
      for (let _part = 1; _part <= 2; _part++) {
        let _hp = _ap.offset(_dVec[0] * _part, _dVec[1] * _part, _dVec[2] * _part);
        let _hst = _sb_lvl.getBlockState(_hp);
        if (_hst.hasProperty(_Hangar.OPENED)) {
          _sb_lvl.setBlock(_hp, _hst.setValue(_Hangar.OPENED, _hVal), 18);
        }
      }
    }
  } catch (_eHso) {}
  return _hChanged;
}

function _sb_tickAutoMilitaryGates(_sb_srv, _sb_overworld, _sb_p) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  if (_sb_wlv <= 0 || !_sb_overworld) return;
  let _sb_players = _sb_srv.players;

  let _sb_nowTick = Number(_sb_srv.tickCount);
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _r = _sb_getWallRadius(_sb_wlv);
  let _AABB = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.world.phys.AABB") : _sb_cls("net.minecraft.world.phys.AABB");
  let _HP = null;
  try {
    _HP = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallServerHotpaths") : _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
  } catch (_eHpGate) {}

  let _hasFriendlyNearGate = function (_gxCenter, _gzCenter, _yTol, _threshSq, _boxPad) {
    if (_HP) {
      try {
        return Boolean(_HP.hasFriendlyNearGate(_sb_overworld, _gxCenter, _sb_cy, _gzCenter, _yTol, _threshSq, _boxPad));
      } catch (_eHpNear) {}
    }
    if (_sb_players) {
      for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
        let _pl = _sb_players.get(_pi);
        if (!_pl || _pl.isSpectator()) continue;
        if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _riding = false;
        try { _riding = Boolean(_pl.isPassenger && _pl.isPassenger()); } catch (_eRdg) {}
        let _effYTol = _riding ? (_yTol + 1.5) : _yTol;
        if (Math.abs(Number(_pl.y) - _sb_cy) > _effYTol) continue;
        let _effThreshSq = _riding
          ? Math.max(_threshSq, _threshSq >= 60.0 ? (13.5 * 13.5) : (_threshSq >= 45.0 ? (11.5 * 11.5) : (_threshSq >= 30.0 ? (11.0 * 11.0) : (9.5 * 9.5))))
          : _threshSq;
        let _dx = Number(_pl.x) - _gxCenter;
        let _dz = Number(_pl.z) - _gzCenter;
        if ((_dx * _dx + _dz * _dz) <= _effThreshSq) return true;
      }
    }
    try {
      let _box = new _AABB(_gxCenter - _boxPad, _sb_cy - _yTol, _gzCenter - _boxPad, _gxCenter + _boxPad, _sb_cy + _yTol, _gzCenter + _boxPad);
      let _ents = _sb_overworld.getEntitiesWithin(_box);
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e || !_e.isAlive() || _e.isRemoved()) continue;
        if (_sb_isHostileEnemy(_e)) continue;
        if (!_e.tags || !(_e.tags.contains("sb_base_guard") || _e.tags.contains("sb_hired_guard") || _e.tags.contains("sb_support_mech"))) continue;
        if (Math.abs(Number(_e.y) - _sb_cy) > _yTol) continue;
        let _edx = Number(_e.x) - _gxCenter;
        let _edz = Number(_e.z) - _gzCenter;
        if ((_edx * _edx + _edz * _edz) <= _threshSq) return true;
      }
    } catch (_eGateEnt) {}
    return false;
  };

  let _sb_dirs = [
    { face: "north", axis: "x", dx: 0, dz: -1 },
    { face: "south", axis: "x", dx: 0, dz: 1 },
    { face: "west", axis: "z", dx: -1, dz: 0 },
    { face: "east", axis: "z", dx: 1, dz: 0 }
  ];

  for (let _di = 0; _di < _sb_dirs.length; _di++) {
    let _d = _sb_dirs[_di];
    if (_sb_p.contains("sb_gate_hp_" + _d.face) && _sb_p.getInt("sb_gate_hp_" + _d.face) <= 0) continue;
    let _gx = _sb_cx + _d.dx * _r;
    let _gz = _sb_cz + _d.dz * _r;
    let _key = _r + "_" + _d.face;

    if (_HP) {
      try {
        _HP.cleanOrphanGateBlocks(_sb_overworld, _gx, _sb_cy, _gz, _d.axis === "x");
      } catch (_eCln) {}
    } else {
      for (let _offC = -2; _offC <= 2; _offC++) {
        let _bxC = _gx + (_d.axis === "x" ? _offC : 0);
        let _bzC = _gz + (_d.axis === "z" ? _offC : 0);
        let _botId = String(_sb_overworld.getBlock(_bxC, _sb_cy, _bzC).id);
        let _topId = String(_sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).id);
        if (_botId === "oritech:tech_door" && _topId === "minecraft:air") {
          _sb_overworld.getBlock(_bxC, _sb_cy, _bzC).set("minecraft:air");
        } else if (_topId === "oritech:tech_door_hinge" && _botId === "minecraft:air") {
          _sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).set("minecraft:air");
        } else if (_botId === "minecraft:iron_door" && _topId === "minecraft:air") {
          _sb_overworld.getBlock(_bxC, _sb_cy, _bzC).set("minecraft:air");
        } else if (_topId === "minecraft:iron_door" && _botId === "minecraft:air") {
          _sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).set("minecraft:air");
        }
      }
    }

    if ((_sb_gateManualUntil[_key] || 0) > _sb_nowTick) continue;

    let _wasOpen = Boolean(_sb_gateOpenMap[_key]);
    let _threshSq = _wasOpen ? (6.2 * 6.2) : (5.0 * 5.0);
    let _shouldOpen = _hasFriendlyNearGate(_gx + 0.5, _gz + 0.5, 4.5, _threshSq, 12);

    if (_shouldOpen !== _wasOpen) {
      let _changedAny = false;
      for (let _off = -2; _off <= 2; _off++) {
        let _bx = _gx + (_d.axis === "x" ? _off : 0);
        let _bz = _gz + (_d.axis === "z" ? _off : 0);
        if (_sb_setTechDoorPanelOpen(_sb_overworld, _bx, _sb_cy, _bz, _shouldOpen)) {
          _changedAny = true;
        }
      }
      if (_changedAny) {
        let _snd = _shouldOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
        _sb_srv.runCommandSilent("playsound " + _snd + " block @a " + _gx + " " + _sb_cy + " " + _gz + " 0.7 " + (_shouldOpen ? "1.1" : "0.9"));
      }
      _sb_gateOpenMap[_key] = _shouldOpen;
    }
  }

  // Auto-open 5-wide SE Hangar Door(s) in Lv4 (dz=+46) and Lv5 (dz=+60)
  if (_sb_wlv >= 4) {
    try {
      let _dzList = (_sb_wlv >= 5) ? [46, 60] : [46];
      for (let _hi = 0; _hi < _dzList.length; _hi++) {
        let _hz = _sb_cz + _dzList[_hi];
        let _hxCenter = _sb_cx + 14;
        let _hKey = "hangar_" + _dzList[_hi];
        if ((_sb_gateManualUntil[_hKey] || 0) > _sb_nowTick) continue;
        let _wasHOpen = Boolean(_sb_gateOpenMap[_hKey]);
        let _hThreshSq = _wasHOpen ? (8.5 * 8.5) : (7.0 * 7.0);
        let _shouldHOpen = _hasFriendlyNearGate(_hxCenter + 0.5, _hz + 0.5, 5.5, _hThreshSq, 12);
        if (_shouldHOpen !== _wasHOpen) {
          let _hChanged = _sb_setHangarDoor5WideOpen(_sb_overworld, _sb_cx, _sb_cy, _sb_cz, _dzList[_hi], _shouldHOpen);
          if (_hChanged) {
            let _hsnd = _shouldHOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
            _sb_srv.runCommandSilent("playsound " + _hsnd + " block @a " + _hxCenter + " " + _sb_cy + " " + _hz + " 0.9 " + (_shouldHOpen ? "0.9" : "0.7"));
          }
          _sb_gateOpenMap[_hKey] = _shouldHOpen;
        }
      }
    } catch (_eHa) {}
  }
}

function _sb_applyGateTierToAllWalls(_sb_srv, _sb_lvl, _sb_p, _preserveBreached) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _r = _sb_getWallRadius(_sb_wlv);
  let _wallBlk = (_sb_wlv >= 4)
    ? "securitycraft:reinforced_deepslate_bricks"
    : ((_sb_wlv === 1) ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks");
  let _topDy = (_sb_wlv >= 4) ? 4 : 3;
  let _capBlk = (_sb_wlv >= 4) ? "minecraft:polished_blackstone_bricks" : null;
  let _sb_dirs = [
    { face: "north", axis: "x", dx: 0, dz: -1 },
    { face: "south", axis: "x", dx: 0, dz: 1 },
    { face: "west", axis: "z", dx: -1, dz: 0 },
    { face: "east", axis: "z", dx: 1, dz: 0 }
  ];
  for (let _di = 0; _di < _sb_dirs.length; _di++) {
    let _d = _sb_dirs[_di];
    let _gx = _sb_cx + _d.dx * _r;
    let _gz = _sb_cz + _d.dz * _r;
    let _isBreached = Boolean(_preserveBreached) && _sb_p.contains("sb_gate_hp_" + _d.face) && _sb_p.getInt("sb_gate_hp_" + _d.face) <= 0;
    for (let _off = -2; _off <= 2; _off++) {
      let _bx = _gx + (_d.axis === "x" ? _off : 0);
      let _bz = _gz + (_d.axis === "z" ? _off : 0);
      if (_isBreached) {
        _sb_lvl.getBlock(_bx, _sb_cy + 1, _bz).set("minecraft:air");
        _sb_lvl.getBlock(_bx, _sb_cy, _bz).set("minecraft:air");
        let _lintel = (_sb_glv >= 4) ? "securitycraft:reinforced_deepslate_bricks" : _wallBlk;
        for (let _dy = 2; _dy <= _topDy; _dy++) {
          let _blk = (_dy === _topDy && _capBlk) ? _capBlk : _lintel;
          _sb_lvl.getBlock(_bx, _sb_cy + _dy, _bz).set(_blk);
        }
      } else {
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _bx, _sb_cy, _bz, _d.face, _wallBlk, _topDy, _capBlk, _sb_glv);
      }
    }
    if (_sb_glv >= 4) {
      for (let _sd = -3; _sd <= 3; _sd++) {
        if (Math.abs(_sd) !== 3) continue;
        let _sx = _gx + (_d.axis === "x" ? _sd : 0) + _d.dx;
        let _sz = _gz + (_d.axis === "z" ? _sd : 0) + _d.dz;
        _sb_fillFoundationSkirt(_sb_lvl, _sx, _sb_cy, _sz, true);
        if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx, _sb_cy - 1, _sz).id))) {
          _sb_lvl.getBlock(_sx, _sb_cy - 1, _sz).set("minecraft:polished_deepslate");
        }
        let _sblk = _sb_lvl.getBlock(_sx, _sb_cy, _sz);
        if (_sb_isReplaceable(String(_sblk.id))) {
          _sblk.set("spikyspikes:iron_spike");
        }
      }
    }
  }
  if (_sb_wlv >= 4) {
    let _dzSync = (_sb_wlv >= 5) ? [46, 60] : [46];
    for (let _hsi = 0; _hsi < _dzSync.length; _hsi++) {
      _sb_setHangarDoor5WideOpen(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _dzSync[_hsi], false);
    }
  }
  _sb_gateOpenMap = {};
}

function _sb_repairAllBaseDefenses(_sb_srv, _sb_lvl, _sb_p) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return 0;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _sb_maxGateHp = _sb_getGateMaxHp(_sb_glv);
  let _sb_expectedDoor = (_sb_glv <= 2) ? "minecraft:iron_door" : "oritech:tech_door";
  let _sb_expectedTop = (_sb_glv <= 2) ? _sb_expectedDoor : "oritech:tech_door_hinge";
  let _sb_repaired = 0;
  let _r = _sb_getWallRadius(_sb_wlv);
  let _wallBlk = (_sb_wlv >= 4)
    ? "securitycraft:reinforced_deepslate_bricks"
    : ((_sb_wlv === 1) ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks");
  let _wallTop = (_sb_wlv >= 4) ? 3 : 2;
  let _topDy = (_sb_wlv >= 4) ? 4 : 3;
  let _capBlk = (_sb_wlv >= 4) ? "minecraft:polished_blackstone_bricks" : null;

  for (let _dx = -_r; _dx <= _r; _dx++) {
    for (let _dz = -_r; _dz <= _r; _dz++) {
      if (Math.abs(_dx) !== _r && Math.abs(_dz) !== _r) continue;
      if (_sb_wlv >= 4 && _dz === _r && _dx >= 12 && _dx <= 16) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 2 && Math.abs(_dz) === _r) || (Math.abs(_dz) <= 2 && Math.abs(_dx) === _r);
      if (_isGate) {
        let _dFace = (_dz === -_r) ? "north" : ((_dz === _r) ? "south" : ((_dx === -_r) ? "west" : "east"));
        let _b0 = String(_sb_lvl.getBlock(_wx, _sb_cy, _wz).id);
        let _b1 = String(_sb_lvl.getBlock(_wx, _sb_cy + 1, _wz).id);
        let _gHpCur = _sb_p.contains("sb_gate_hp_" + _dFace) ? _sb_p.getInt("sb_gate_hp_" + _dFace) : _sb_maxGateHp;
        if (_b0 !== _sb_expectedDoor || _b1 !== _sb_expectedTop || _gHpCur < _sb_maxGateHp) {
          _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, _wallBlk, _topDy, _capBlk, _sb_glv);
          _sb_repaired++;
        }
      } else {
        for (let _wy = 0; _wy <= _wallTop; _wy++) {
          let _wblk = _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz);
          if (String(_wblk.id) === "minecraft:air" || String(_wblk.id) === "minecraft:cave_air") {
            _wblk.set(_wallBlk);
            _sb_repaired++;
          }
        }
      }
    }
  }
  let _gDirsRep = ["north", "south", "west", "east"];
  for (let _giR = 0; _giR < _gDirsRep.length; _giR++) {
    let _gK = "sb_gate_hp_" + _gDirsRep[_giR];
    if (_sb_p.contains(_gK) && _sb_p.getInt(_gK) < _sb_maxGateHp) {
      _sb_p.putInt(_gK, _sb_maxGateHp);
      _sb_repaired++;
    } else if (!_sb_p.contains(_gK)) {
      _sb_p.putInt(_gK, _sb_maxGateHp);
    }
  }
  if (_sb_wlv >= 4) {
    let _dzRep = (_sb_wlv >= 5) ? [46, 60] : [46];
    for (let _hri = 0; _hri < _dzRep.length; _hri++) {
      let _hdz = _dzRep[_hri];
      let _hz = _sb_cz + _hdz;
      let _needRebuild = false;
      for (let _hdx = 12; _hdx <= 16; _hdx++) {
        let _hx = _sb_cx + _hdx;
        if (
          String(_sb_lvl.getBlock(_hx, _sb_cy - 1, _hz).id) !== "oritech:hangar_door" ||
          String(_sb_lvl.getBlock(_hx, _sb_cy, _hz).id) !== "oritech:hangar_door_helper" ||
          String(_sb_lvl.getBlock(_hx, _sb_cy + 1, _hz).id) !== "oritech:hangar_door_helper" ||
          String(_sb_lvl.getBlock(_hx, _sb_cy + 2, _hz).id) !== "securitycraft:reinforced_deepslate_bricks" ||
          String(_sb_lvl.getBlock(_hx, _sb_cy + 3, _hz).id) !== "securitycraft:reinforced_deepslate_bricks"
        ) {
          _needRebuild = true;
          break;
        }
      }
      if (_needRebuild) {
        _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _hdz, "securitycraft:reinforced_deepslate_bricks");
        _sb_repaired++;
      } else {
        _sb_setHangarDoor5WideOpen(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _hdz, false);
      }
    }
  }
  _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p);
  _sb_gateOpenMap = {};
  return _sb_repaired;
}

function _sb_upgradeWallsAndDoors(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_targetLv, _sb_gateLv) {
  let _sb_wallId = (_sb_targetLv >= 3) ? "securitycraft:reinforced_deepslate_bricks" : "minecraft:deepslate_bricks";
  let _sb_slabId = "minecraft:deepslate_brick_slab";
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _r0 = 26;
  for (let _dx = -_r0; _dx <= _r0; _dx++) {
    for (let _dz = -_r0; _dz <= _r0; _dz++) {
      if (Math.abs(_dx) !== _r0 && Math.abs(_dz) !== _r0) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 2 && Math.abs(_dz) === _r0) || (Math.abs(_dz) <= 2 && Math.abs(_dx) === _r0);
      if (_isGate) {
        let _dFace = (_dz === -_r0) ? "north" : ((_dz === _r0) ? "south" : ((_dx === -_r0) ? "west" : "east"));
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, _sb_wallId, 3, null, _glv);
      } else {
        for (let _wy = 0; _wy <= 2; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set(_sb_wallId);
        }
        let _cren = ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? _sb_wallId : _sb_slabId;
        _sb_lvl.getBlock(_wx, _sb_cy + 3, _wz).set(_cren);
      }
    }
  }
}

function _sb_buildDecoratedRoomsAndSecondFloor(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  // 1. Spacious SW Barracks Lodge (-16..-7, 0..4, +10..+18) — 8x7 interior, spaced bunks matching T0 beds (zero popped beds)
  _sb_clearVolumeAir(_sb_lvl, _sb_cx - 16, _sb_cx - 7, _sb_cz + 10, _sb_cz + 18, _sb_cy, _sb_cy + 5);
  for (let _dx = -16; _dx <= -7; _dx++) {
    for (let _dz = 10; _dz <= 18; _dz++) {
      let _isCorner = (_dx === -16 || _dx === -7) && (_dz === 10 || _dz === 18);
      let _isWall = (_dx === -16 || _dx === -7 || _dz === 10 || _dz === 18);
      for (let _y = 0; _y <= 2; _y++) {
        if (!_isWall) continue;
        if (_dz === 10 && (_dx === -12 || _dx === -11) && (_y === 0 || _y === 1)) continue;
        let _isWin = (_y === 1 && !_isCorner && ((_dz === 10 && (_dx === -14 || _dx === -9)) || (_dz === 18 && _dx >= -14 && _dx <= -9) || ((_dx === -16 || _dx === -7) && _dz >= 13 && _dz <= 15)));
        let _blk = _isCorner ? "superbwarfare:steel_block" : (_isWin ? "ae2:quartz_glass" : "oritech:iron_plating_block");
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _dx, _sb_cy + _y, _sb_cz + _dz, _blk, "minecraft:polished_deepslate");
      }
      let _isRoofLamp = ((_dx === -14 || _dx === -9) && (_dz === 12 || _dz === 16));
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _dx, _sb_cy + 3, _sb_cz + _dz, _isRoofLamp ? "minecraft:sea_lantern" : (_isWall ? "minecraft:polished_deepslate" : "oritech:iron_plating_block"), "minecraft:polished_deepslate");
      if (_isWall && ((_dx + _dz) % 2 === 0)) {
        _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy + 4, _sb_cz + _dz).set("minecraft:deepslate_brick_slab", { type: "bottom" });
      }
      if (!_isWall) {
        _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy - 1, _sb_cz + _dz).set((_dz <= 12) ? "minecraft:gray_concrete" : "minecraft:polished_deepslate");
      }
    }
  }
  let _sb_bedIds = ["minecraft:red_bed", "minecraft:blue_bed", "minecraft:green_bed", "minecraft:yellow_bed"];
  let _sb_bedDxList = [-14, -12, -10, -8];
  for (let _bi = 0; _bi < _sb_bedIds.length; _bi++) {
    let _bwx = _sb_cx + _sb_bedDxList[_bi];
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 15).set(_sb_bedIds[_bi], { facing: "south", part: "foot" });
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 16).set(_sb_bedIds[_bi], { facing: "south", part: "head" });
  }
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 12) + " " + _sb_cy + " " + (_sb_cz + 10) + " minecraft:iron_door[facing=north,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 12) + " " + (_sb_cy + 1) + " " + (_sb_cz + 10) + " minecraft:iron_door[facing=north,half=upper,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 11) + " " + _sb_cy + " " + (_sb_cz + 10) + " minecraft:iron_door[facing=north,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 11) + " " + (_sb_cy + 1) + " " + (_sb_cz + 10) + " minecraft:iron_door[facing=north,half=upper,hinge=left,open=false]");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 13, _sb_cy, _sb_cz + 16, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 11, _sb_cy, _sb_cz + 16, "minecraft:sea_lantern", "minecraft:polished_deepslate");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 9, _sb_cy, _sb_cz + 16, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 15, _sb_cy, _sb_cz + 11, "minecraft:chest", { facing: "east" });

  // 2. Asymmetric Two-Floor NW Command HQ (-15..-6, 0..9, -15..-7) + Truly Walkable 2-Wide East Balcony (-5..-4, -14..-8)
  _sb_clearVolumeAir(_sb_lvl, _sb_cx - 16, _sb_cx - 4, _sb_cz - 16, _sb_cz - 6, _sb_cy + 1, _sb_cy + 28);
  for (let _kx = -15; _kx <= -6; _kx++) {
    for (let _kz = -15; _kz <= -7; _kz++) {
      let _isCorner = (_kx === -15 || _kx === -6) && (_kz === -15 || _kz === -7);
      let _isEdge = (_kx === -15 || _kx === -6 || _kz === -15 || _kz === -7);
      if (_isEdge) {
        for (let _y1 = 0; _y1 <= 3; _y1++) {
          if (_kx === -6 && (_kz === -11 || _kz === -10) && _y1 <= 1) {
            _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz).set("minecraft:air");
          } else if (_y1 === 1 && !_isCorner && ((_kz === -15 || _kz === -7) && (_kx === -12 || _kx === -10 || _kx === -8) || (_kx === -15 && (_kz === -12 || _kz === -10)))) {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz, "ae2:quartz_glass", "minecraft:glass_pane");
          } else {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz, _isCorner ? "superbwarfare:steel_block" : "oritech:iron_plating_block", "minecraft:polished_deepslate");
          }
        }
      } else {
        for (let _yc = 0; _yc <= 3; _yc++) {
          let _keep1F = (_yc === 0 && ((_kz === -14 && _kx >= -13 && _kx <= -11) || (_kz === -9 && (_kx === -13 || _kx === -12))));
          if (!_keep1F) _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _yc, _sb_cz + _kz).set("minecraft:air");
        }
      }
      // Stairwell opening at dx=-14, dz=-13..-10
      if (!(_kx === -14 && _kz >= -13 && _kz <= -10)) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + 4, _sb_cz + _kz, _isEdge ? "superbwarfare:steel_block" : "minecraft:polished_deepslate", "minecraft:polished_deepslate");
      } else {
        _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + 4, _sb_cz + _kz).set("minecraft:air");
      }
      for (let _y2 = 5; _y2 <= 7; _y2++) {
        if (_isEdge) {
          if (_kx === -6 && (_kz === -11 || _kz === -10) && _y2 <= 6) {
            _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz).set("minecraft:air");
          } else if (!_isCorner && (_y2 === 5 || _y2 === 6) && !(_kx === -6 && _kz !== -11 && _kz !== -10 && _y2 === 5)) {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz, _y2 === 5 ? "oritech:carbon_plating_block" : "ae2:quartz_glass", "minecraft:glass_pane");
          } else {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
          }
        } else {
          _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz).set("minecraft:air");
        }
      }
    }
  }
  // 1F Double entrance doors + preserved crafting/furnaces/chests
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + _sb_cy + " " + (_sb_cz - 11) + " minecraft:iron_door[facing=east,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 1) + " " + (_sb_cz - 11) + " minecraft:iron_door[facing=east,half=upper,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + _sb_cy + " " + (_sb_cz - 10) + " minecraft:iron_door[facing=east,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 1) + " " + (_sb_cz - 10) + " minecraft:iron_door[facing=east,half=upper,hinge=right,open=false]");
  _sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 14).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 14).set("minecraft:furnace", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 11, _sb_cy, _sb_cz - 14).set("minecraft:furnace", { facing: "south" });
  if (String(_sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 9).id) !== "minecraft:chest") {
    _sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 9).set("minecraft:chest", { facing: "north" });
  }
  if (String(_sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 9).id) !== "minecraft:chest") {
    _sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 9).set("minecraft:chest", { facing: "north" });
  }
  // Wide interior stairs along West wall dx=-14, climbing North dz=-9..-13
  for (let _st = 0; _st < 5; _st++) {
    let _stz = _sb_cz - 9 - _st;
    for (let _u = 0; _u < _st; _u++) {
      _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + _u, _stz).set("minecraft:polished_deepslate");
    }
    _sb_srv.runCommandSilent("setblock " + (_sb_cx - 14) + " " + (_sb_cy + _st) + " " + _stz + " minecraft:polished_deepslate_stairs[facing=north]");
  }
  for (let _fz = -12; _fz <= -9; _fz++) {
    _sb_lvl.getBlock(_sb_cx - 13, _sb_cy + 5, _sb_cz + _fz).set("minecraft:iron_bars");
  }
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 5, _sb_cz - 9).set("minecraft:iron_bars");

  // Truly walkable 2-wide East Observation Balcony (dx=-5 unobstructed walkway, dx=-4 outer railing!)
  for (let _bz = -14; _bz <= -8; _bz++) {
    _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 4, _sb_cz + _bz).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx - 4, _sb_cy + 4, _sb_cz + _bz).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 5, _sb_cz + _bz).set("minecraft:air");
    _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 6, _sb_cz + _bz).set("minecraft:air");
    _sb_lvl.getBlock(_sb_cx - 4, _sb_cy + 5, _sb_cz + _bz).set("minecraft:iron_bars");
  }
  _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 5, _sb_cz - 14).set("minecraft:iron_bars");
  _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 5, _sb_cz - 8).set("minecraft:iron_bars");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 4, _sb_cy + 6, _sb_cz - 14, "mcwlights:white_ceiling_light", "minecraft:sea_lantern");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 4, _sb_cy + 6, _sb_cz - 8, "mcwlights:white_ceiling_light", "minecraft:sea_lantern");

  // 2F Double Exit Iron Doors onto East Balcony
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 5) + " " + (_sb_cz - 11) + " minecraft:iron_door[facing=east,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 6) + " " + (_sb_cz - 11) + " minecraft:iron_door[facing=east,half=upper,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 5) + " " + (_sb_cz - 10) + " minecraft:iron_door[facing=east,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 6) + " " + (_sb_cz - 10) + " minecraft:iron_door[facing=east,half=upper,hinge=right,open=false]");

  // 2F War-Room Furniture & Lighting
  _sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 11).set("minecraft:cartography_table");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 10, _sb_cy + 5, _sb_cz - 12, "adorn:dark_oak_chair", "minecraft:polished_deepslate_stairs");
  if (String(_sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 12).id) === "minecraft:polished_deepslate_stairs") {
    _sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 12).set("minecraft:polished_deepslate_stairs", { facing: "south" });
  }
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 10, _sb_cy + 5, _sb_cz - 10, "adorn:dark_oak_chair", "minecraft:polished_deepslate_stairs");
  if (String(_sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 10).id) === "minecraft:polished_deepslate_stairs") {
    _sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 10).set("minecraft:polished_deepslate_stairs", { facing: "north" });
  }
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 9, _sb_cy + 5, _sb_cz - 14, "adorn:dark_oak_drawer", "minecraft:barrel");
  _sb_lvl.getBlock(_sb_cx - 8, _sb_cy + 5, _sb_cz - 14).set("minecraft:lectern", { facing: "west" });
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 10, _sb_cy + 3, _sb_cz - 11, "mcwlights:white_ceiling_light", "minecraft:sea_lantern");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 9, _sb_cy + 7, _sb_cz - 11, "mcwlights:white_ceiling_light", "minecraft:sea_lantern");

  // Flat Armored Tactical Roof + Balcony Overhang + Radar Mast
  for (let _rx = -15; _rx <= -5; _rx++) {
    for (let _rz = -15; _rz <= -7; _rz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _rx, _sb_cy + 8, _sb_cz + _rz, (_rx === -10 && _rz === -11) ? "minecraft:sea_lantern" : "oritech:carbon_plating_block", "minecraft:polished_deepslate");
      if ((_rx === -15 || _rx === -5 || _rz === -15 || _rz === -7) && ((_rx + _rz) % 2 === 0)) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _rx, _sb_cy + 9, _sb_cz + _rz, "superbwarfare:sandbag", "minecraft:deepslate_brick_slab");
      }
    }
  }
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 9, _sb_cz - 14).set("minecraft:iron_bars");
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 10, _sb_cz - 14).set("minecraft:iron_bars");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 14, _sb_cy + 11, _sb_cz - 14, "celestech:star_radar", "minecraft:lightning_rod");
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 32);
}

function _sb_buildB1Bunker(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl) return;
  // B1 (-8..+8, -7..-2, -8..+9): subfloor cy-8, floor cy-7, feet cy-6, air cy-6..-3 (4-block headroom!), ceil cy-2
  let _by = _sb_cy - 6;
  for (let _dx = -8; _dx <= 8; _dx++) {
    for (let _dz = -8; _dz <= 9; _dz++) {
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isOuter = (Math.abs(_dx) === 8 || _dz === -8 || _dz === 9);
      let _floorBlk = _isOuter ? "minecraft:polished_deepslate" : ((Math.abs(_dx) === 7 || _dz === -7 || _dz === 8 || _dx === 0 || _dz === 0) ? "minecraft:polished_deepslate" : "minecraft:deepslate_tiles");
      _sb_lvl.getBlock(_wx, _sb_cy - 7, _wz).set(_floorBlk);
      _sb_lvl.getBlock(_wx, _sb_cy - 8, _wz).set("minecraft:deepslate_bricks");
      for (let _dy = -6; _dy <= -3; _dy++) {
        if (_isOuter) {
          let _isCol = (Math.abs(_dx) % 4 === 0 && Math.abs(_dz) % 4 === 0);
          _sb_lvl.getBlock(_wx, _sb_cy + _dy, _wz).set(_isCol ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks");
        } else {
          _sb_lvl.getBlock(_wx, _sb_cy + _dy, _wz).set("minecraft:air");
        }
      }
      let _isStairOpen = (_dx === 3 && _dz >= 2 && _dz <= 6);
      if (!_isStairOpen) {
        let _isLamp = ((_dx === -4 || _dx === 0 || _dx === 4) && (_dz === -4 || _dz === 0 || _dz === 4));
        _sb_lvl.getBlock(_wx, _sb_cy - 2, _wz).set(_isLamp ? "minecraft:sea_lantern" : "minecraft:deepslate_bricks");
      }
    }
  }
  // Relocated stairwell at dx=+3, dz=+2..+7 (6 steps dy=-1..-6, landing at dz=+8)
  for (let _step = 0; _step < 6; _step++) {
    let _sz = _sb_cz + 2 + _step;
    let _sy = _sb_cy - 1 - _step;
    let _clrTop = (_step <= 4) ? (_sb_cy + 2) : (_sb_cy - 3);
    for (let _clr = _sy + 1; _clr <= _clrTop; _clr++) {
      _sb_lvl.getBlock(_sb_cx + 3, _clr, _sz).set("minecraft:air");
    }
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 3) + " " + _sy + " " + _sz + " minecraft:polished_deepslate_stairs[facing=north]");
  }
  // Surface Stairwell Hood (dx=+2..+4, dz=+2..+7) with North entry (+3, 0..1, +1)
  _sb_clearVolumeAir(_sb_lvl, _sb_cx + 2, _sb_cx + 4, _sb_cz + 2, _sb_cz + 7, _sb_cy, _sb_cy + 3);
  for (let _hz = 2; _hz <= 7; _hz++) {
    for (let _hx = 2; _hx <= 4; _hx++) {
      if (_hx === 2 || _hx === 4 || _hz === 7) {
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy, _sb_cz + _hz).set("minecraft:polished_deepslate");
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + 1, _sb_cz + _hz).set((_hz >= 3 && _hz <= 6 && _hx !== 3) ? "minecraft:tinted_glass" : "minecraft:polished_deepslate");
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + 2, _sb_cz + _hz).set("minecraft:polished_deepslate");
      }
      _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + 3, _sb_cz + _hz).set((_hx === 3 && _hz === 4) ? "minecraft:sea_lantern" : "minecraft:polished_deepslate_slab");
    }
  }
  _sb_safeSetBlock(_sb_lvl, _sb_cx + 3, _sb_cy + 2, _sb_cz + 2, "oritech:iron_plating_block", "minecraft:polished_deepslate");
  _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 3, _sb_cy + 2, _sb_cz + 1, "north", ["§e[B1 地下堡壘]", "§fAE2 終端機房", "§7工坊 / 儲藏倉庫", ""]);
  // B1 underground stairwell side railings (at dy=-6)
  for (let _rz = 2; _rz <= 6; _rz++) {
    _sb_lvl.getBlock(_sb_cx + 2, _by, _sb_cz + _rz).set("minecraft:polished_deepslate_wall");
    _sb_lvl.getBlock(_sb_cx + 4, _by, _sb_cz + _rz).set("minecraft:polished_deepslate_wall");
  }
  _sb_lvl.getBlock(_sb_cx + 3, _by, _sb_cz + 1).set("minecraft:polished_deepslate_wall");
  // West B1 Workshop (-7, -6, -3..+4)
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 3).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 2).set("minecraft:anvil");
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 1).set("minecraft:blast_furnace", { facing: "east" });
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz).set("minecraft:smoker", { facing: "east" });
  for (let _czOff = 1; _czOff <= 4; _czOff++) {
    _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz + _czOff).set("minecraft:chest", { facing: "east" });
  }
}

function _sb_buildB1AE2Room(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  if (!_sb_p.getBoolean("sb_b1_built")) {
    _sb_buildB1Bunker(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz);
    _sb_p.putBoolean("sb_b1_built", true);
  }
  let _by = _sb_cy - 6;
  let _bz = _sb_cz - 7;
  for (let _ax = -5; _ax <= 1; _ax++) {
    for (let _az = 0; _az <= 2; _az++) {
      _sb_lvl.getBlock(_sb_cx + _ax, _by - 1, _bz + _az).set("ae2:sky_stone_block");
      for (let _ay = 0; _ay <= 3; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _ax, _by + _ay, _bz + _az).set("minecraft:air");
      }
    }
  }
  // Glass-framed AE2 Server Alcove side walls & top lintel
  for (let _ay = 0; _ay <= 3; _ay++) {
    _sb_lvl.getBlock(_sb_cx - 5, _by + _ay, _bz).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx - 5, _by + _ay, _bz + 1).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx + 1, _by + _ay, _bz).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx + 1, _by + _ay, _bz + 1).set("ae2:quartz_glass");
  }
  for (let _ax2 = -4; _ax2 <= 0; _ax2++) {
    _sb_lvl.getBlock(_sb_cx + _ax2, _by + 3, _bz + 1).set("ae2:quartz_glass");
  }

  let _aeInitFeed = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= Number(_sb_srv.tickCount))
    ? "ae2:creative_energy_cell"
    : "ae2:crystal_resonance_generator";
  _sb_lvl.getBlock(_sb_cx - 4, _by, _bz).set(_aeInitFeed);
  _sb_lvl.getBlock(_sb_cx - 3, _by, _bz).set("ae2:energy_cell");
  _sb_lvl.getBlock(_sb_cx - 2, _by, _bz).set("ae2:controller");
  _sb_lvl.getBlock(_sb_cx - 1, _by, _bz).set("ae2:drive");
  _sb_lvl.getBlock(_sb_cx, _by, _bz).set("ae2:dense_energy_cell");

  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _Dir = _sb_cls("net.minecraft.core.Direction");
    let _PartHelper = _sb_cls("appeng.api.parts.PartHelper");
    let _AEParts = _sb_cls("appeng.core.definitions.AEParts");
    let _AEColor = _sb_cls("appeng.api.util.AEColor");

    _sb_ensureAe2DriveCells(_sb_lvl, _sb_cx - 1, _by, _bz, "ae2:item_storage_cell_64k", 4);

    let _cableItem = _AEParts.GLASS_CABLE.item(_AEColor.TRANSPARENT);
    let _termItem = _AEParts.CRAFTING_TERMINAL.asItem();
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by, _bz + 1), null, null, _cableItem);
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by + 1, _bz + 1), null, null, _cableItem);
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by + 1, _bz + 1), _Dir.SOUTH, null, _termItem);
  } catch (_eAe) {
    console.warn("[StarfallBastion] AE2 setup warning: " + _eAe);
    return false;
  }
  _sb_p.putBoolean("sb_ae2_unlocked", true);
  return true;
}

function _sb_ensureAe2DriveCells(_sb_lvl, _dx, _dy, _dz, _cellId, _minCells) {
  if (!_sb_lvl) return 0;
  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
    let _Reg = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _driveBe = _sb_lvl.getBlockEntity(new _Pos(_dx, _dy, _dz));
    if (!_driveBe || typeof _driveBe.getInternalInventory !== "function") return 0;
    let _inv = _driveBe.getInternalInventory();
    let _size = Number(_inv.size());
    let _filled = 0;
    for (let _s0 = 0; _s0 < _size; _s0++) {
      let _cur = _inv.getStackInSlot(_s0);
      if (_cur && !_cur.isEmpty()) _filled++;
    }
    let _want = Math.min(_size, Math.max(1, Number(_minCells || 4)));
    let _rl = _RL.tryParse(String(_cellId || "ae2:item_storage_cell_64k"));
    let _item = (_rl && _Reg.ITEM.containsKey(_rl)) ? _Reg.ITEM.get(_rl) : null;
    for (let _s = 0; _s < _size && _filled < _want; _s++) {
      let _ex = _inv.getStackInSlot(_s);
      if (_ex && !_ex.isEmpty()) continue;
      let _stk = _item ? (new _ItemStack(_item, 1)) : Item.of(String(_cellId || "ae2:item_storage_cell_64k"), 1);
      if (typeof _inv.setItemDirect === "function") {
        _inv.setItemDirect(_s, _stk);
      } else {
        _inv.insertItem(_s, _stk, false);
      }
      if (typeof _inv.sendChangeNotification === "function") {
        _inv.sendChangeNotification(_s);
      }
      _filled++;
    }
    if (typeof _driveBe.setChanged === "function") _driveBe.setChanged();
    if (typeof _driveBe.markForUpdate === "function") _driveBe.markForUpdate();
    let _verified = 0;
    for (let _sv = 0; _sv < _size; _sv++) {
      let _cv = _inv.getStackInSlot(_sv);
      if (_cv && !_cv.isEmpty()) _verified++;
    }
    return _verified;
  } catch (_eDc) {
    return 0;
  }
}

function _sb_restoreProtectedInnerRigs(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p || typeof _sb_getAllOreNodes !== "function" || typeof _sb_buildMiningRigStructure !== "function") return;
  try {
    let _nodes = _sb_getAllOreNodes(_sb_p);
    for (let _i = 0; _i < _nodes.length; _i++) {
      let _nd = _nodes[_i];
      if (!_nd || _nd.tier !== "inner") continue;
      let _lv = _sb_p.getInt("sb_rig_lv_" + _nd.id);
      if (_lv <= 0) continue;
      let _rx = _sb_p.getInt("sb_rig_x_" + _nd.id);
      let _ry = _sb_p.getInt("sb_rig_y_" + _nd.id);
      let _rz = _sb_p.getInt("sb_rig_z_" + _nd.id);
      _sb_buildMiningRigStructure(_sb_srv, _sb_lvl, _nd, _rx, _ry, _rz, _lv, true);
    }
  } catch (_eRir) {}
}

function _sb_buildOuterExpansion37x37(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _sb_p = _sb_srv ? _sb_srv.persistentData : null;
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 26);
  let _r3 = 30;
  for (let _dx = -_r3; _dx <= _r3; _dx++) {
    for (let _dz = -_r3; _dz <= _r3; _dz++) {
      let _ring = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_ring < 27) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      if (_sb_isInnerOrePad(_dx, _dz) || _sb_isProtectedMinerRigCoord(_sb_p, _wx, _wz)) {
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy + 8, _sb_cy + 28);
        continue;
      }
      let _isEdge = (_ring === _r3);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set((_isEdge || _isCurb) ? "minecraft:polished_deepslate" : "minecraft:gray_concrete");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, _r3 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, "minecraft:deepslate_bricks");
  for (let _dx = -_r3; _dx <= _r3; _dx++) {
    for (let _dz = -_r3; _dz <= _r3; _dz++) {
      if (Math.abs(_dx) !== _r3 && Math.abs(_dz) !== _r3) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 2 && Math.abs(_dz) === _r3) || (Math.abs(_dz) <= 2 && Math.abs(_dx) === _r3);
      if (_isGate) {
        let _dFace = (_dz === -_r3) ? "north" : ((_dz === _r3) ? "south" : ((_dx === -_r3) ? "west" : "east"));
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, "minecraft:deepslate_bricks", 3, null, _glv);
      } else {
        for (let _wy = 0; _wy <= 2; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set("minecraft:deepslate_bricks");
        }
        _sb_lvl.getBlock(_wx, _sb_cy + 3, _wz).set(((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "minecraft:deepslate_bricks" : "minecraft:deepslate_brick_slab");
      }
    }
  }
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _ci = 0; _ci < _sb_corners.length; _ci++) {
    let _sx = _sb_corners[_ci][0];
    let _sz = _sb_corners[_ci][1];
    for (let _ox = _r3 - 2; _ox <= _r3; _ox++) {
      for (let _oz = _r3 - 2; _oz <= _r3; _oz++) {
        _sb_lvl.getBlock(_sb_cx + _sx * _ox, _sb_cy + 2, _sb_cz + _sz * _oz).set("minecraft:deepslate_bricks");
      }
    }
    _sb_lvl.getBlock(_sb_cx + _sx * _r3, _sb_cy + 3, _sb_cz + _sz * _r3).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _sx * _r3, _sb_cy + 4, _sb_cz + _sz * _r3).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, 2, "minecraft:deepslate_bricks");
  let _sr3 = _r3 + 1;
  for (let _dx2 = -_sr3; _dx2 <= _sr3; _dx2++) {
    for (let _dz2 = -_sr3; _dz2 <= _sr3; _dz2++) {
      if (Math.abs(_dx2) !== _sr3 && Math.abs(_dz2) !== _sr3) continue;
      if (Math.abs(_dx2) <= 2 || Math.abs(_dz2) <= 2) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      if (_sb_isInnerOrePad(_dx2, _dz2) || _sb_isProtectedMinerRigCoord(_sb_p, _sx2, _sz2)) continue;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:polished_deepslate");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
  _sb_restoreProtectedInnerRigs(_sb_srv, _sb_lvl, _sb_p);
}

function _sb_buildHelipad13x13(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  for (let _dx = 8; _dx <= 20; _dx++) {
    for (let _dz = 29; _dz <= 41; _dz++) {
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isBorder = (_dx === 8 || _dx === 20 || _dz === 29 || _dz === 41);
      let _isCornerLamp = (_dx === 9 || _dx === 19) && (_dz === 30 || _dz === 40);
      let _isH = ((_dx === 12 || _dx === 16) && _dz >= 32 && _dz <= 38) || (_dx >= 13 && _dx <= 15 && _dz === 35);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isBorder);
      let _padBlk = _isBorder ? "minecraft:yellow_concrete" : (_isCornerLamp ? "minecraft:sea_lantern" : (_isH ? "minecraft:white_concrete" : "minecraft:black_concrete"));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set(_padBlk);
      for (let _ay = 0; _ay <= 40; _ay++) {
        let _b = _sb_lvl.getBlock(_wx, _sb_cy + _ay, _wz);
        if (String(_b.id) !== "minecraft:air") _b.set("minecraft:air");
      }
    }
  }
}

function _sb_buildFortressTier4_47x47(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _sb_p = _sb_srv ? _sb_srv.persistentData : null;
  _sb_srv.runCommandSilent("forceload add " + (_sb_cx - 60) + " " + (_sb_cz - 60) + " " + (_sb_cx + 60) + " " + (_sb_cz + 60));
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 30);
  let _r4 = 46;
  for (let _dx = -_r4; _dx <= _r4; _dx++) {
    for (let _dz = -_r4; _dz <= _r4; _dz++) {
      let _ring = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_ring < 31) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      if (_sb_isInnerOrePad(_dx, _dz) || _sb_isProtectedMinerRigCoord(_sb_p, _wx, _wz)) {
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy + 8, _sb_cy + 28);
        continue;
      }
      let _isEdge = (_ring === _r4);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set((_isEdge || _isCurb) ? "minecraft:polished_blackstone_bricks" : "minecraft:gray_concrete");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, _r4 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, "minecraft:polished_blackstone_bricks");
  for (let _dx = -_r4; _dx <= _r4; _dx++) {
    for (let _dz = -_r4; _dz <= _r4; _dz++) {
      if (Math.abs(_dx) !== _r4 && Math.abs(_dz) !== _r4) continue;
      if (_dz === _r4 && _dx >= 12 && _dx <= 16) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 2 && Math.abs(_dz) === _r4) || (Math.abs(_dz) <= 2 && Math.abs(_dx) === _r4);
      if (_isGate) {
        let _dFace = (_dz === -_r4) ? "north" : ((_dz === _r4) ? "south" : ((_dx === -_r4) ? "west" : "east"));
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, "securitycraft:reinforced_deepslate_bricks", 4, "minecraft:polished_blackstone_bricks", _glv);
      } else {
        for (let _wy = 0; _wy <= 3; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set("securitycraft:reinforced_deepslate_bricks");
        }
        _sb_lvl.getBlock(_wx, _sb_cy + 4, _wz).set(((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "minecraft:polished_blackstone_bricks" : "minecraft:deepslate_brick_slab");
      }
    }
  }
  _sb_buildHelipad13x13(_sb_lvl, _sb_cx, _sb_cy, _sb_cz);
  for (let _step = 1; _step <= 5; _step++) {
    for (let _hx = 11; _hx <= 17; _hx++) {
      _sb_fillFoundationSkirt(_sb_lvl, _sb_cx + _hx, _sb_cy, _sb_cz + _r4 + _step, _hx === 11 || _hx === 17);
      _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy - 1, _sb_cz + _r4 + _step).set((_hx === 11 || _hx === 17) ? "minecraft:polished_blackstone_bricks" : "minecraft:gray_concrete");
      for (let _ay = 0; _ay <= 10; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + _ay, _sb_cz + _r4 + _step).set("minecraft:air");
      }
    }
  }
  _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, "securitycraft:reinforced_deepslate_bricks");
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _ci = 0; _ci < _sb_corners.length; _ci++) {
    let _sx = _sb_corners[_ci][0];
    let _sz = _sb_corners[_ci][1];
    for (let _ox = _r4 - 2; _ox <= _r4; _ox++) {
      for (let _oz = _r4 - 2; _oz <= _r4; _oz++) {
        _sb_lvl.getBlock(_sb_cx + _sx * _ox, _sb_cy + 3, _sb_cz + _sz * _oz).set("minecraft:polished_blackstone_bricks");
      }
    }
    _sb_lvl.getBlock(_sb_cx + _sx * _r4, _sb_cy + 4, _sb_cz + _sz * _r4).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _sx * _r4, _sb_cy + 5, _sb_cz + _sz * _r4).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, 3, "minecraft:polished_blackstone_bricks");
  let _sr4 = _r4 + 1;
  for (let _dx2 = -_sr4; _dx2 <= _sr4; _dx2++) {
    for (let _dz2 = -_sr4; _dz2 <= _sr4; _dz2++) {
      if (Math.abs(_dx2) !== _sr4 && Math.abs(_dz2) !== _sr4) continue;
      if (Math.abs(_dx2) <= 2 || Math.abs(_dz2) <= 2) continue;
      if (_dz2 === _sr4 && _dx2 >= 11 && _dx2 <= 17) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      if (_sb_isInnerOrePad(_dx2, _dz2) || _sb_isProtectedMinerRigCoord(_sb_p, _sx2, _sz2)) continue;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:polished_blackstone_bricks");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
  _sb_restoreProtectedInnerRigs(_sb_srv, _sb_lvl, _sb_p);
}

function _sb_buildFortressTier5_71x71(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _sb_p = _sb_srv ? _sb_srv.persistentData : null;
  _sb_srv.runCommandSilent("forceload add " + (_sb_cx - 68) + " " + (_sb_cz - 68) + " " + (_sb_cx + 68) + " " + (_sb_cz + 68));
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 46);
  let _r5 = 60;
  for (let _dx = -_r5; _dx <= _r5; _dx++) {
    for (let _dz = -_r5; _dz <= _r5; _dz++) {
      let _ring = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_ring < 47) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      if (_sb_isInnerOrePad(_dx, _dz) || _sb_isProtectedMinerRigCoord(_sb_p, _wx, _wz)) {
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy + 8, _sb_cy + 28);
        continue;
      }
      let _isEdge = (_ring === _r5);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set((_isEdge || _isCurb) ? "minecraft:polished_blackstone_bricks" : "minecraft:gray_concrete");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, _r5 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, "minecraft:polished_blackstone_bricks");
  for (let _dx = -_r5; _dx <= _r5; _dx++) {
    for (let _dz = -_r5; _dz <= _r5; _dz++) {
      if (Math.abs(_dx) !== _r5 && Math.abs(_dz) !== _r5) continue;
      if (_dz === _r5 && _dx >= 12 && _dx <= 16) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 2 && Math.abs(_dz) === _r5) || (Math.abs(_dz) <= 2 && Math.abs(_dx) === _r5);
      if (_isGate) {
        let _dFace = (_dz === -_r5) ? "north" : ((_dz === _r5) ? "south" : ((_dx === -_r5) ? "west" : "east"));
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, "securitycraft:reinforced_deepslate_bricks", 4, "minecraft:polished_blackstone_bricks", _glv);
      } else {
        for (let _wy = 0; _wy <= 3; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set("securitycraft:reinforced_deepslate_bricks");
        }
        _sb_lvl.getBlock(_wx, _sb_cy + 4, _wz).set(((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "minecraft:polished_blackstone_bricks" : "minecraft:deepslate_brick_slab");
      }
    }
  }
  for (let _step = 1; _step <= 5; _step++) {
    for (let _hx = 11; _hx <= 17; _hx++) {
      _sb_fillFoundationSkirt(_sb_lvl, _sb_cx + _hx, _sb_cy, _sb_cz + _r5 + _step, _hx === 11 || _hx === 17);
      _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy - 1, _sb_cz + _r5 + _step).set((_hx === 11 || _hx === 17) ? "minecraft:polished_blackstone_bricks" : "minecraft:gray_concrete");
      for (let _ay = 0; _ay <= 10; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + _ay, _sb_cz + _r5 + _step).set("minecraft:air");
      }
    }
  }
  _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, "securitycraft:reinforced_deepslate_bricks");
  let _siloCenters = [[-54, -16], [54, -16], [-54, 16], [54, 16]];
  for (let _si = 0; _si < _siloCenters.length; _si++) {
    let _scx = _sb_cx + _siloCenters[_si][0];
    let _scz = _sb_cz + _siloCenters[_si][1];
    for (let _px = -2; _px <= 2; _px++) {
      for (let _pz = -2; _pz <= 2; _pz++) {
        let _isB = (Math.abs(_px) === 2 || Math.abs(_pz) === 2);
        let _isC = (Math.abs(_px) === 2 && Math.abs(_pz) === 2);
        let _blk = _isC ? "minecraft:sea_lantern" : (_isB ? "minecraft:yellow_concrete" : "minecraft:polished_deepslate");
        _sb_lvl.getBlock(_scx + _px, _sb_cy - 1, _scz + _pz).set(_blk);
      }
    }
  }

  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _ci = 0; _ci < _sb_corners.length; _ci++) {
    let _sx = _sb_corners[_ci][0];
    let _sz = _sb_corners[_ci][1];
    for (let _ox = _r5 - 2; _ox <= _r5; _ox++) {
      for (let _oz = _r5 - 2; _oz <= _r5; _oz++) {
        _sb_lvl.getBlock(_sb_cx + _sx * _ox, _sb_cy + 3, _sb_cz + _sz * _oz).set("minecraft:polished_blackstone_bricks");
        if (_ox === _r5 - 2 || _oz === _r5 - 2) {
          _sb_lvl.getBlock(_sb_cx + _sx * _ox, _sb_cy + 4, _sb_cz + _sz * _oz).set("minecraft:iron_bars");
        }
      }
    }
    _sb_lvl.getBlock(_sb_cx + _sx * _r5, _sb_cy + 4, _sb_cz + _sz * _r5).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _sx * _r5, _sb_cy + 5, _sb_cz + _sz * _r5).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, 3, "minecraft:polished_blackstone_bricks");
  let _sr5 = _r5 + 1;
  for (let _dx2 = -_sr5; _dx2 <= _sr5; _dx2++) {
    for (let _dz2 = -_sr5; _dz2 <= _sr5; _dz2++) {
      if (Math.abs(_dx2) !== _sr5 && Math.abs(_dz2) !== _sr5) continue;
      if (Math.abs(_dx2) <= 2 || Math.abs(_dz2) <= 2) continue;
      if (_dz2 === _sr5 && _dx2 >= 11 && _dx2 <= 17) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      if (_sb_isInnerOrePad(_dx2, _dz2) || _sb_isProtectedMinerRigCoord(_sb_p, _sx2, _sz2)) continue;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:polished_blackstone_bricks");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
  _sb_restoreProtectedInnerRigs(_sb_srv, _sb_lvl, _sb_p);
}

