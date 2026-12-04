// Starfall Bastion Module: Day-50 Enemy Citadel, Shield Pylons, Defense & Nuke Victory
// Loaded alphabetically after starfall_bastion_core.js.

var _SB_CITADEL_TURRETS = [
  { bit: 0, kind: "ciws", dx: -26, dy: 11, dz: -26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (西北)" },
  { bit: 1, kind: "ciws", dx: 26, dy: 11, dz: -26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (東北)" },
  { bit: 2, kind: "ciws", dx: -26, dy: 11, dz: 26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (西南)" },
  { bit: 3, kind: "ciws", dx: 26, dy: 11, dz: 26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (東南)" },
  { bit: 4, kind: "artillery", dx: 18, dy: 3, dz: -18, range: 96, minRange: 16, interval: 60, pref: "ballistix:railgunturret", fb: "superbwarfare:cannon_core", name: "中城重型迫擊砲陣地 (東北)" },
  { bit: 5, kind: "artillery", dx: -18, dy: 3, dz: 18, range: 96, minRange: 16, interval: 60, pref: "ballistix:railgunturret", fb: "superbwarfare:cannon_core", name: "中城重型迫擊砲陣地 (西南)" },
  { bit: 6, kind: "laser_pylon", dx: -11, dy: 10, dz: -11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (西北)" },
  { bit: 7, kind: "laser_pylon", dx: 11, dy: 10, dz: -11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (東北)" },
  { bit: 8, kind: "laser_pylon", dx: -11, dy: 10, dz: 11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (西南)" },
  { bit: 9, kind: "laser_pylon", dx: 11, dy: 10, dz: 11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (東南)" }
];

var _SB_CITADEL_BIOVAT = { bit: 10, dx: -18, dy: 1, dz: -18, name: "西北異變培育槽" };

function _sb_countIntactShieldPylons(_sb_p, _sb_lvl) {
  if (!_sb_p) return 0;
  let _mask = _sb_p.getInt("sb_citadel_turret_dead_mask");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");
  let _alive = 0;
  for (let _i = 0; _i < _SB_CITADEL_TURRETS.length; _i++) {
    let _t = _SB_CITADEL_TURRETS[_i];
    if (_t.kind !== "laser_pylon") continue;
    if ((_mask & (1 << _t.bit)) !== 0) continue;
    if (_sb_lvl) {
      let _bid = String(_sb_lvl.getBlock(_rx + _t.dx, _ry + _t.dy, _rz + _t.dz).id);
      if (_sb_isAirId(_bid)) {
        _mask = _mask | (1 << _t.bit);
        _sb_p.putInt("sb_citadel_turret_dead_mask", _mask);
        continue;
      }
    }
    _alive++;
  }
  return _alive;
}

function _sb_countActiveCitadelTurrets(_sb_p) {
  let _mask = _sb_p ? _sb_p.getInt("sb_citadel_turret_dead_mask") : 0;
  let _alive = 0;
  for (let _i = 0; _i < _SB_CITADEL_TURRETS.length; _i++) {
    if ((_mask & (1 << _SB_CITADEL_TURRETS[_i].bit)) === 0) _alive++;
  }
  return _alive;
}

function _sb_ensureCitadel(_sb_srv, _sb_lvl, _sb_p) {
  let _sb_rx = _sb_p.contains("sb_citadel_x") ? _sb_p.getInt("sb_citadel_x") : 960;
  let _sb_rz = _sb_p.contains("sb_citadel_z") ? _sb_p.getInt("sb_citadel_z") : 960;
  let _sb_ry = _sb_findSafeBuildY(_sb_lvl, _sb_rx, _sb_rz).y;

  // Clear old guards and Citadel CBC turrets if rebuilding
  if (typeof _sb_despawnCbcTurretsBySource === "function") {
    try { _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, "citadel"); } catch (_eDcC) {}
  }
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _oldBox = new _AABB(_sb_rx - 80, _sb_ry - 32, _sb_rz - 80, _sb_rx + 80, _sb_ry + 64, _sb_rz + 80);
    let _oldEnts = _sb_lvl.getEntitiesWithin(_oldBox);
    for (let _oi = 0; _oi < _oldEnts.size(); _oi++) {
      let _oe = _oldEnts.get(_oi);
      if (_oe && _oe.tags && (_oe.tags.contains("sb_citadel_guard") || _oe.tags.contains("sb_citadel_boss") || _oe.tags.contains("sb_citadel_aa"))) {
        _oe.discard();
      }
    }
  } catch (_eClrOld) {}

  let _n = _sb_nat();
  let _mp = new _n.MBP();

  // 1. Foundation skirt, flooring & 18-high air clear across 65x65 (-32..32)
  for (let _dx = -32; _dx <= 32; _dx++) {
    for (let _dz = -32; _dz <= 32; _dz++) {
      let _wx = _sb_rx + _dx;
      let _wz = _sb_rz + _dz;
      let _ax = Math.abs(_dx);
      let _az = Math.abs(_dz);
      let _r = Math.max(_ax, _az);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_ry, _wz, _r >= 27);
      let _floorBlk = "minecraft:polished_deepslate";
      if (_r >= 28) {
        _floorBlk = "minecraft:cobbled_deepslate";
      } else if (_r <= 10) {
        _floorBlk = (_r === 10 || _r === 5) ? "minecraft:crimson_nylium" : "minecraft:blackstone";
      } else if (_ax <= 2 || _az <= 2) {
        _floorBlk = "minecraft:polished_blackstone_bricks";
      }
      _sb_lvl.getBlock(_wx, _sb_ry - 1, _wz).set(_floorBlk);
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_ry, _sb_ry + 18, _mp);
    }
  }

  // 2. Outer Killzone Obstacles (r=32 dragon teeth, r=30 barbed wire / spikes / mines) & Outer Curtain Wall (r=27)
  for (let _dx = -32; _dx <= 32; _dx++) {
    for (let _dz = -32; _dz <= 32; _dz++) {
      let _wx = _sb_rx + _dx;
      let _wz = _sb_rz + _dz;
      let _ax = Math.abs(_dx);
      let _az = Math.abs(_dz);
      let _r = Math.max(_ax, _az);
      let _onRoad = (_ax <= 2 || _az <= 2);

      if (_r === 32 && !_onRoad && ((_dx + _dz) % 2 === 0)) {
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry, _wz, "superbwarfare:dragon_teeth", "minecraft:cobbled_deepslate_wall");
      } else if (_r === 30 && !_onRoad) {
        if ((_dx + _dz) % 6 === 0) {
          _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry, _wz, "ballistix:landmine", "minecraft:red_terracotta");
        } else if ((_dx + _dz) % 2 === 0) {
          _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry, _wz, "superbwarfare:barbed_wire", "minecraft:cobweb");
        } else {
          _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry, _wz, "spikyspikes:diamond_spike", "minecraft:iron_bars");
        }
      } else if (_r === 27) {
        if (_onRoad) {
          for (let _gy = 0; _gy <= 3; _gy++) {
            _sb_lvl.getBlock(_wx, _sb_ry + _gy, _wz).set("minecraft:iron_bars");
          }
          _sb_lvl.getBlock(_wx, _sb_ry + 4, _wz).set("minecraft:obsidian");
          _sb_lvl.getBlock(_wx, _sb_ry + 5, _wz).set((_ax === 0 || _az === 0) ? "minecraft:shroomlight" : "minecraft:obsidian");
        } else {
          let _pilaster = (_ax % 4 === 0 || _az % 4 === 0);
          _sb_lvl.getBlock(_wx, _sb_ry, _wz).set("minecraft:obsidian");
          for (let _wy = 1; _wy <= 4; _wy++) {
            _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry + _wy, _wz, _pilaster ? "superbwarfare:steel_block" : "minecraft:polished_blackstone_bricks", "minecraft:polished_blackstone_bricks");
          }
          if ((_dx + _dz) % 2 === 0) {
            _sb_lvl.getBlock(_wx, _sb_ry + 5, _wz).set("minecraft:polished_blackstone_bricks");
          } else {
            _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry + 5, _wz, "superbwarfare:sandbag", "minecraft:deepslate_brick_slab");
          }
        }
      } else if (_r === 28 && ((_ax === 4 && _az === 28) || (_az === 4 && _ax === 28))) {
        // Flanking gatehouse pillboxes
        _sb_lvl.getBlock(_wx, _sb_ry, _wz).set("minecraft:obsidian");
        _sb_lvl.getBlock(_wx, _sb_ry + 1, _wz).set("minecraft:polished_blackstone_bricks");
        _sb_lvl.getBlock(_wx, _sb_ry + 2, _wz).set("minecraft:shroomlight");
      } else if ((_r === 25 || _r === 26) && !_onRoad && _ax < 23 && _az < 23) {
        // Rampart catwalk on y+3 for ranged defenders
        _sb_lvl.getBlock(_wx, _sb_ry + 3, _wz).set("minecraft:polished_deepslate");
        if (_r === 25 && ((_dx + _dz) % 2 === 0)) {
          _sb_lvl.getBlock(_wx, _sb_ry + 4, _wz).set("minecraft:iron_bars");
        }
      }
    }
  }

  // 3. Four 7x7 Corner Heavy CIWS Bastion Towers at (+-26, +-26)
  let _sb_cornerSign = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (let _ci = 0; _ci < _sb_cornerSign.length; _ci++) {
    let _tcx = _sb_rx + _sb_cornerSign[_ci][0] * 26;
    let _tcz = _sb_rz + _sb_cornerSign[_ci][1] * 26;
    for (let _tdx = -3; _tdx <= 3; _tdx++) {
      for (let _tdz = -3; _tdz <= 3; _tdz++) {
        let _tr = Math.max(Math.abs(_tdx), Math.abs(_tdz));
        let _bx = _tcx + _tdx;
        let _bz = _tcz + _tdz;
        if (_tr === 3) {
          for (let _ty = 0; _ty <= 8; _ty++) {
            let _blk = (_ty <= 1) ? "minecraft:obsidian" : ((Math.abs(_tdx) === 3 && Math.abs(_tdz) === 3) ? "superbwarfare:steel_block" : "oritech:carbon_plating_block");
            _sb_safeSetBlock(_sb_lvl, _bx, _sb_ry + _ty, _bz, _blk, "minecraft:polished_blackstone_bricks");
          }
          _sb_lvl.getBlock(_bx, _sb_ry + 9, _bz).set("minecraft:polished_blackstone_bricks");
          if ((_tdx + _tdz) % 2 === 0) {
            _sb_safeSetBlock(_sb_lvl, _bx, _sb_ry + 10, _bz, "superbwarfare:sandbag", "minecraft:deepslate_brick_slab");
          }
        } else {
          _sb_lvl.getBlock(_bx, _sb_ry + 9, _bz).set("superbwarfare:steel_block");
          _sb_lvl.getBlock(_bx, _sb_ry + 10, _bz).set("minecraft:air");
        }
      }
    }
    _sb_safeSetBlock(_sb_lvl, _tcx, _sb_ry + 10, _tcz, "superbwarfare:tungsten_block", "minecraft:obsidian");
    _sb_safeSetBlock(_sb_lvl, _tcx, _sb_ry + 11, _tcz, "ballistix:ciwsturret", "superbwarfare:cannon_core");
    if (typeof _sb_registerOrSpawnCbcTurret === "function") {
      let _aaFace = (_sb_cornerSign[_ci][1] < 0) ? "north" : "south";
      _sb_registerOrSpawnCbcTurret(_sb_lvl, _sb_p, "citadel_aa_" + _ci, "enemy_aa", _tcx, _sb_ry + 11, _tcz, _aaFace, "citadel");
    }
  }

  // 4. Mid-Ring Military Sector Buildings
  // 4a. NW (-18, -18) Mutant Barracks & Bio-Vat
  let _nwx = _sb_rx - 18, _nwz = _sb_rz - 18;
  for (let _dx = -4; _dx <= 4; _dx++) {
    for (let _dz = -4; _dz <= 4; _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_r === 4) {
        if (_dx >= 2 && _dz >= 2) continue;
        for (let _wy = 0; _wy <= 3; _wy++) {
          let _blk = (_wy === 1 && (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1)) ? "minecraft:red_stained_glass" : "oritech:carbon_plating_block";
          _sb_safeSetBlock(_sb_lvl, _nwx + _dx, _sb_ry + _wy, _nwz + _dz, _blk, "minecraft:polished_blackstone_bricks");
        }
        _sb_lvl.getBlock(_nwx + _dx, _sb_ry + 4, _nwz + _dz).set("minecraft:polished_blackstone_bricks");
      } else {
        _sb_lvl.getBlock(_nwx + _dx, _sb_ry + 4, _nwz + _dz).set((_r <= 1) ? "minecraft:red_stained_glass" : "oritech:carbon_plating_block");
      }
    }
  }
  _sb_lvl.getBlock(_nwx, _sb_ry, _nwz).set("minecraft:crying_obsidian");
  _sb_lvl.getBlock(_nwx, _sb_ry + 1, _nwz).set("minecraft:shroomlight");
  _sb_lvl.getBlock(_nwx, _sb_ry + 2, _nwz).set("minecraft:red_stained_glass");
  _sb_lvl.getBlock(_nwx, _sb_ry + 3, _nwz).set("minecraft:crying_obsidian");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _nwx - 2, _sb_ry, _nwz - 2, "south", "starfall_bastion:chests/poi_t4_citadel_fob");

  // 4b. NE (+18, -18) & SW (-18, +18) Heavy Artillery / Mortar Batteries
  let _artCoords = [[18, -18], [-18, 18]];
  for (let _ai = 0; _ai < _artCoords.length; _ai++) {
    let _ax0 = _sb_rx + _artCoords[_ai][0];
    let _az0 = _sb_rz + _artCoords[_ai][1];
    for (let _dx = -4; _dx <= 4; _dx++) {
      for (let _dz = -4; _dz <= 4; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        if (_r === 4 && Math.abs(_dx) + Math.abs(_dz) <= 6) {
          _sb_safeSetBlock(_sb_lvl, _ax0 + _dx, _sb_ry, _az0 + _dz, "fcp:hesco_dirt", "minecraft:polished_deepslate");
          _sb_safeSetBlock(_sb_lvl, _ax0 + _dx, _sb_ry + 1, _az0 + _dz, "superbwarfare:sandbag", "minecraft:deepslate_brick_slab");
        } else if (_r <= 1) {
          _sb_lvl.getBlock(_ax0 + _dx, _sb_ry, _az0 + _dz).set("minecraft:obsidian");
          _sb_lvl.getBlock(_ax0 + _dx, _sb_ry + 1, _az0 + _dz).set("minecraft:polished_blackstone_bricks");
        }
      }
    }
    _sb_safeSetBlock(_sb_lvl, _ax0, _sb_ry + 2, _az0, "superbwarfare:cemented_carbide_block", "minecraft:obsidian");
    _sb_safeSetBlock(_sb_lvl, _ax0, _sb_ry + 3, _az0, "ballistix:railgunturret", "superbwarfare:cannon_core");
    if (typeof _sb_registerOrSpawnCbcTurret === "function") {
      let _agFace = (_ai === 0) ? "north" : "south";
      _sb_registerOrSpawnCbcTurret(_sb_lvl, _sb_p, "citadel_ag_" + _ai, "enemy_ag", _ax0, _sb_ry + 3, _az0, _agFace, "citadel");
    }
    _sb_placePoiChest(_sb_srv, _sb_lvl, _ax0 + 2, _sb_ry, _az0 + 2, "north", "starfall_bastion:chests/poi_t3_artillery");
  }

  // 4c. SE (+18, +18) AA Radar & Command Bunker
  let _sex = _sb_rx + 18, _sez = _sb_rz + 18;
  for (let _dx = -4; _dx <= 4; _dx++) {
    for (let _dz = -4; _dz <= 4; _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_r === 4) {
        if (_dx <= -2 && _dz <= -2) continue;
        for (let _wy = 0; _wy <= 3; _wy++) {
          _sb_safeSetBlock(_sb_lvl, _sex + _dx, _sb_ry + _wy, _sez + _dz, (_wy % 2 === 0) ? "superbwarfare:steel_block" : "oritech:iron_plating_block", "minecraft:iron_block");
        }
        _sb_lvl.getBlock(_sex + _dx, _sb_ry + 4, _sez + _dz).set("minecraft:polished_blackstone_bricks");
      } else {
        _sb_lvl.getBlock(_sex + _dx, _sb_ry + 4, _sez + _dz).set("superbwarfare:steel_block");
      }
    }
  }
  for (let _ry0 = 5; _ry0 <= 11; _ry0++) {
    _sb_lvl.getBlock(_sex, _sb_ry + _ry0, _sez).set((_ry0 % 2 === 0) ? "minecraft:iron_bars" : "superbwarfare:steel_block");
  }
  _sb_safeSetBlock(_sb_lvl, _sex, _sb_ry + 12, _sez, "ballistix:firecontrolradar", "celestech:star_radar");
  _sb_safeSetBlock(_sb_lvl, _sex + 1, _sb_ry + 11, _sez, "ballistix:airraidsiren", "minecraft:redstone_lamp");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sex + 2, _sb_ry, _sez + 2, "north", "starfall_bastion:chests/poi_t4_vault");

  // 5. Inner Sanctum Keep (r=11) & 4 Corner Shield Laser Pylons (+-11, +-11)
  for (let _dx = -11; _dx <= 11; _dx++) {
    for (let _dz = -11; _dz <= 11; _dz++) {
      if (Math.abs(_dx) !== 11 && Math.abs(_dz) !== 11) continue;
      if (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1) {
        _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry + 5, _sb_rz + _dz).set("minecraft:obsidian");
        _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry + 6, _sb_rz + _dz).set("minecraft:shroomlight");
        continue;
      }
      for (let _wy = 0; _wy <= 6; _wy++) {
        let _blk = (_wy <= 1) ? "minecraft:obsidian" : ((_wy % 2 === 0) ? "superbwarfare:cemented_carbide_block" : "oritech:carbon_plating_block");
        _sb_safeSetBlock(_sb_lvl, _sb_rx + _dx, _sb_ry + _wy, _sb_rz + _dz, _blk, "minecraft:polished_blackstone_bricks");
      }
      if ((_dx + _dz) % 2 === 0) {
        _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry + 7, _sb_rz + _dz).set("minecraft:polished_blackstone_bricks");
      }
    }
  }
  for (let _pi = 0; _pi < _sb_cornerSign.length; _pi++) {
    let _px = _sb_rx + _sb_cornerSign[_pi][0] * 11;
    let _pz = _sb_rz + _sb_cornerSign[_pi][1] * 11;
    for (let _pdx = -1; _pdx <= 1; _pdx++) {
      for (let _pdz = -1; _pdz <= 1; _pdz++) {
        for (let _py = 0; _py <= 8; _py++) {
          let _isMid = (_pdx === 0 && _pdz === 0);
          let _blk = _isMid ? "minecraft:crying_obsidian" : ((_py === 8) ? "minecraft:obsidian" : "minecraft:polished_blackstone_bricks");
          _sb_lvl.getBlock(_px + _pdx, _sb_ry + _py, _pz + _pdz).set(_blk);
        }
      }
    }
    _sb_lvl.getBlock(_px, _sb_ry + 9, _pz).set("minecraft:crying_obsidian");
    _sb_safeSetBlock(_sb_lvl, _px, _sb_ry + 10, _pz, "ballistix:laserturret", "minecraft:respawn_anchor");
  }

  // 6. Central Citadel Core Spire & Loot Vaults
  for (let _dx = -2; _dx <= 2; _dx++) {
    for (let _dz = -2; _dz <= 2; _dz++) {
      _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry - 1, _sb_rz + _dz).set("minecraft:obsidian");
      if (Math.abs(_dx) === 2 || Math.abs(_dz) === 2) {
        _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry + 7, _sb_rz + _dz).set("minecraft:red_stained_glass");
      }
    }
  }
  let _sb_corners = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
  for (let _sb_c = 0; _sb_c < _sb_corners.length; _sb_c++) {
    let _sb_ox = _sb_rx + _sb_corners[_sb_c][0];
    let _sb_oz = _sb_rz + _sb_corners[_sb_c][1];
    for (let _oy = 0; _oy <= 6; _oy++) {
      _sb_lvl.getBlock(_sb_ox, _sb_ry + _oy, _sb_oz).set((_oy === 6) ? "minecraft:obsidian" : "minecraft:crying_obsidian");
    }
  }
  _sb_lvl.getBlock(_sb_rx, _sb_ry - 1, _sb_rz).set("minecraft:redstone_block");
  _sb_lvl.getBlock(_sb_rx, _sb_ry, _sb_rz).set("minecraft:beacon");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_rx - 5, _sb_ry, _sb_rz, "east", "starfall_bastion:chests/poi_t4_vault");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_rx + 5, _sb_ry, _sb_rz, "west", "starfall_bastion:chests/poi_t4_vault");

  _sb_p.putInt("sb_citadel_x", _sb_rx);
  _sb_p.putInt("sb_citadel_y", _sb_ry);
  _sb_p.putInt("sb_citadel_z", _sb_rz);
  _sb_p.putBoolean("sb_citadel_built", true);
  _sb_p.putInt("sb_citadel_version", 2);
  _sb_p.putBoolean("sb_citadel_garrison_spawned", false);
  _sb_p.putInt("sb_citadel_turret_dead_mask", 0);
  _sb_p.putInt("sb_citadel_reinforce_waves", 0);
  _sb_p.putInt("sb_citadel_last_reinforce_tick", 0);
  _sb_p.putInt("sb_citadel_last_shield_msg", 0);
  _sb_p.putBoolean("sb_citadel_aa_offline_msg", false);
  _sb_p.putInt("sb_citadel_boss_phase", 1);
  _sb_p.putInt("sb_citadel_last_emp_tick", 0);
  _sb_p.putString("sb_citadel_pylon_hp_json", JSON.stringify({ "6": 2, "7": 2, "8": 2, "9": 2 }));
  try {
    let _BrCit = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrCit) _BrCit.setCitadelAnchor(true, _sb_rx, _sb_ry, _sb_rz);
  } catch (_eCitAnch) {}
  if (_sb_srv) {
    _sb_srv.runCommandSilent("forceload add " + (_sb_rx - 40) + " " + (_sb_rz - 40) + " " + (_sb_rx + 40) + " " + (_sb_rz + 40));
    _sb_syncCitadelWaypoint(_sb_srv, _sb_p, null);
  }
}

function _sb_syncCitadelWaypoint(_sb_srv, _sb_p, _sb_targetPl) {
  try {
    if (!_sb_srv || !_sb_p) return;
    let _sb_payload = {
      x: _sb_p.getInt("sb_citadel_x"),
      y: _sb_p.getInt("sb_citadel_y"),
      z: _sb_p.getInt("sb_citadel_z"),
      alive: _sb_p.getBoolean("sb_citadel_alive")
    };
    if (_sb_targetPl) {
      _sb_targetPl.sendData("sb_citadel_waypoint", _sb_payload);
    } else {
      _sb_srv.sendData("sb_citadel_waypoint", _sb_payload);
    }
    _sb_syncWorldWaypoints(_sb_srv, _sb_p, _sb_targetPl);
  } catch (_sb_wpErr) {}
}

function _sb_completeCitadelVictory(_sb_srv, _sb_lvl, _sb_p, _sb_mode) {
  let _sb_rx = _sb_p.getInt("sb_citadel_x");
  let _sb_ry = _sb_p.getInt("sb_citadel_y");
  let _sb_rz = _sb_p.getInt("sb_citadel_z");

  try {
    _sb_lvl.explode(null, _sb_rx + 0.5, _sb_ry + 1.0, _sb_rz + 0.5, 8.0, false, "none");
  } catch (_sb_expErr) {}

  for (let _sb_dx = -2; _sb_dx <= 2; _sb_dx++) {
    for (let _sb_dz = -2; _sb_dz <= 2; _sb_dz++) {
      _sb_lvl.getBlock(_sb_rx + _sb_dx, _sb_ry - 1, _sb_rz + _sb_dz).set("minecraft:crying_obsidian");
      for (let _sb_dy = 0; _sb_dy <= 3; _sb_dy++) {
        _sb_lvl.getBlock(_sb_rx + _sb_dx, _sb_ry + _sb_dy, _sb_rz + _sb_dz).set("minecraft:air");
      }
    }
  }

  if (typeof _sb_despawnCbcTurretsBySource === "function") {
    try { _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, "citadel"); } catch (_eDcCv) {}
  }

  _sb_triggerVictory(_sb_srv, _sb_p, _sb_mode);
}

function _sb_detonateCitadel(_sb_srv, _sb_lvl, _sb_p) {
  _sb_completeCitadelVictory(_sb_srv, _sb_lvl, _sb_p, "nuke");
}

function _sb_getCitadelDiffMult(_sb_p) {
  let _d = String((_sb_p ? _sb_p.getString("sb_difficulty") : "standard") || "standard").toLowerCase();
  return ({ relaxed: 0.75, standard: 1.0, nightmare: 1.35, apocalypse: 1.75 })[_d] || 1.0;
}

function _sb_removeCitadelBossbar(_sb_srv) {
  if (!_sb_srv) return;
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _bar = _cbe.get(_RL.parse("starfall:citadel_assault"));
    if (_bar) {
      _bar.removeAllPlayers();
      _cbe.remove(_bar);
    }
  } catch (_eRcb) {}
}

function _sb_spawnCitadelMob(_sb_srv, _sb_lvl, _sb_typeId, _sb_x, _sb_y, _sb_z, _sb_hp, _sb_armor, _sb_atkDmg, _sb_name, _sb_tags, _sb_diffMult) {
  try {
    let _m = _sb_lvl.createEntity(_sb_typeId);
    if (!_m) return null;
    _m.setPosition(_sb_x + 0.5, _sb_y, _sb_z + 0.5);
    if (typeof _m.setPersistenceRequired === "function") _m.setPersistenceRequired();
    _m.addTag("sb_citadel_guard");
    if (_sb_tags) {
      for (let _ti = 0; _ti < _sb_tags.length; _ti++) _m.addTag(_sb_tags[_ti]);
    }
    if (_sb_name) {
      let _Comp = _sb_cls("net.minecraft.network.chat.Component");
      _m.setCustomName(_Comp.literal(_sb_name));
      _m.setCustomNameVisible(true);
    }
    let _Attrs = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
    let _scaledHp = Math.min(1024, Math.max(20, Math.round(_sb_hp * _sb_diffMult)));
    let _hpAttr = _m.getAttribute(_Attrs.MAX_HEALTH);
    if (_hpAttr) _hpAttr.setBaseValue(_scaledHp);
    _m.setHealth(_scaledHp);
    if (_sb_armor > 0) {
      let _armAttr = _m.getAttribute(_Attrs.ARMOR);
      if (_armAttr) _armAttr.setBaseValue(_sb_armor);
    }
    if (_sb_atkDmg > 0) {
      let _atkAttr = _m.getAttribute(_Attrs.ATTACK_DAMAGE);
      if (_atkAttr) _atkAttr.setBaseValue(Math.round(_sb_atkDmg * _sb_diffMult * 10) / 10);
    }
    let _frAttr = _m.getAttribute(_Attrs.FOLLOW_RANGE);
    if (_frAttr) _frAttr.setBaseValue(64.0);
    _m.spawn();
    try {
      let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
      _m.addEffect(new _MobEff(_MobEffs.FIRE_RESISTANCE, -1, 0, true, false));
    } catch (_eFr) {}
    return _m;
  } catch (_eSpC) {
    return null;
  }
}

function _sb_spawnCitadelGarrison(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p || _sb_p.getBoolean("sb_citadel_garrison_spawned")) return 0;
  _sb_p.putBoolean("sb_citadel_garrison_spawned", true);
  _sb_p.putInt("sb_citadel_boss_phase", 1);
  _sb_p.putInt("sb_citadel_last_emp_tick", 0);
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");
  try {
    let _BrCit2 = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrCit2) _BrCit2.setCitadelAnchor(true, _rx, _ry, _rz);
  } catch (_eCitAnch2) {}
  let _mult = _sb_getCitadelDiffMult(_sb_p);
  let _sc = _sb_getPlayerMobScale(_sb_srv, _sb_p);
  let _cnt = 0;

  let _roster = [
    // 14 Outer Perimeter & Rampart Special Infected
    { t: "undead_revamp2:theheavy", dx: 0, dy: 0, dz: -29, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: 0, dy: 0, dz: 29, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: -29, dy: 0, dz: 0, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: 29, dy: 0, dz: 0, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:thespitter", dx: -16, dy: 4, dz: -25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: 16, dy: 4, dz: -25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: -16, dy: 4, dz: 25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: 16, dy: 4, dz: 25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thehunter", dx: -14, dy: 0, dz: -29, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:thehunter", dx: 14, dy: 0, dz: 29, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:thehunter", dx: 29, dy: 0, dz: -14, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:bomber", dx: -10, dy: 0, dz: 29, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
    { t: "undead_revamp2:bomber", dx: 10, dy: 0, dz: -29, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
    { t: "undead_revamp2:bomber", dx: -29, dy: 0, dz: 14, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
    // 14 Mid-Ring Sector Special Infected
    { t: "undead_revamp2:thebeartamer", dx: -15, dy: 0, dz: -14, hp: 200, arm: 10, atk: 14, name: "§5[營區悍衛] 馴獸重屍" },
    { t: "undead_revamp2:thebeartamer", dx: 15, dy: 0, dz: 14, hp: 200, arm: 10, atk: 14, name: "§5[營區悍衛] 馴獸重屍" },
    { t: "undead_revamp2:thebeartamer", dx: 0, dy: 0, dz: -18, hp: 200, arm: 10, atk: 14, name: "§5[營區悍衛] 馴獸重屍" },
    { t: "undead_revamp2:theimmortal", dx: -20, dy: 0, dz: -5, hp: 180, arm: 12, atk: 13, name: "§5[不朽衛兵] 不朽腐屍" },
    { t: "undead_revamp2:theimmortal", dx: 20, dy: 0, dz: 5, hp: 180, arm: 12, atk: 13, name: "§5[不朽衛兵] 不朽腐屍" },
    { t: "undead_revamp2:theimmortal", dx: 5, dy: 0, dz: 20, hp: 180, arm: 12, atk: 13, name: "§5[不朽衛兵] 不朽腐屍" },
    { t: "undead_revamp2:thehorrors", dx: -14, dy: 0, dz: 14, hp: 180, arm: 8, atk: 14, name: "§d[砲陣精銳] 極懼異體" },
    { t: "undead_revamp2:thehorrors", dx: 14, dy: 0, dz: -14, hp: 180, arm: 8, atk: 14, name: "§d[砲陣精銳] 極懼異體" },
    { t: "undead_revamp2:thehorrors", dx: 0, dy: 0, dz: 18, hp: 180, arm: 8, atk: 14, name: "§d[砲陣精銳] 極懼異體" },
    { t: "undead_revamp2:bigsucker", dx: -18, dy: 0, dz: 6, hp: 170, arm: 8, atk: 12, name: "§d[中庭噬衛] 巨型吸噬者" },
    { t: "undead_revamp2:bigsucker", dx: 18, dy: 0, dz: -6, hp: 170, arm: 8, atk: 12, name: "§d[中庭噬衛] 巨型吸噬者" },
    { t: "undead_revamp2:bigsucker", dx: -6, dy: 0, dz: -18, hp: 170, arm: 8, atk: 12, name: "§d[中庭噬衛] 巨型吸噬者" },
    { t: "undead_revamp2:thespectre", dx: 18, dy: 5, dz: 18, hp: 120, arm: 4, atk: 10, name: "§b[雷達空衛] 幽影翼鬼" },
    { t: "undead_revamp2:thespectre", dx: -18, dy: 5, dz: -18, hp: 120, arm: 4, atk: 10, name: "§b[雷達空衛] 幽影翼鬼" },
    // 6 Inner Sanctum Mutant Honor Guard
    { t: "mutantmonsters:mutant_zombie", dx: -6, dy: 0, dz: -6, hp: 420, arm: 14, atk: 16, name: "§4[內城禁衛] 突變巨屍" },
    { t: "mutantmonsters:mutant_zombie", dx: 6, dy: 0, dz: 6, hp: 420, arm: 14, atk: 16, name: "§4[內城禁衛] 突變巨屍" },
    { t: "mutantmonsters:mutant_skeleton", dx: 6, dy: 0, dz: -6, hp: 360, arm: 10, atk: 14, name: "§4[內城射手] 突變骸骨" },
    { t: "mutantmonsters:mutant_skeleton", dx: -6, dy: 0, dz: 6, hp: 360, arm: 10, atk: 14, name: "§4[內城射手] 突變骸骨" },
    { t: "mutantmonsters:mutant_creeper", dx: -8, dy: 0, dz: 0, hp: 340, arm: 10, atk: 15, name: "§4[內城爆衛] 突變苦力怕" },
    { t: "mutantmonsters:mutant_enderman", dx: 8, dy: 0, dz: 0, hp: 450, arm: 12, atk: 16, name: "§5[內城暗影] 突變終界使" }
  ];

  for (let _ri = 0; _ri < _roster.length; _ri++) {
    let _g = _roster[_ri];
    if (_sb_spawnCitadelMob(_sb_srv, _sb_lvl, _g.t, _rx + _g.dx, _ry + _g.dy, _rz + _g.dz, _g.hp, _g.arm, _g.atk, _g.name, null, _mult)) {
      _cnt++;
    }
  }

  if (_sc.players > 1) {
    let _extraSpecs = [
      { t: "undead_revamp2:theheavy", hp: 160, arm: 10, atk: 12, name: "§c[主堡增援] 裝甲狂屍" },
      { t: "undead_revamp2:thehunter", hp: 110, arm: 4, atk: 11, name: "§e[主堡增援] 嗜血獵手" },
      { t: "undead_revamp2:thespitter", hp: 90, arm: 4, atk: 8, name: "§2[主堡增援] 腐蝕噴吐者" },
      { t: "undead_revamp2:bomber", hp: 80, arm: 2, atk: 10, name: "§6[主堡增援] 自爆屍鬼" },
      { t: "undead_revamp2:thehorrors", hp: 180, arm: 8, atk: 14, name: "§d[主堡增援] 極懼異體" },
      { t: "undead_revamp2:thebeartamer", hp: 200, arm: 10, atk: 14, name: "§5[主堡增援] 馴獸重屍" }
    ];
    let _extraCount = Math.min(24, (_sc.players - 1) * 6);
    for (let _ei = 0; _ei < _extraCount; _ei++) {
      let _sp = _extraSpecs[_ei % _extraSpecs.length];
      let _ang = (_ei / _extraCount) * Math.PI * 2;
      let _rad = 24 + (_ei % 3) * 3;
      let _ex = Math.round(Math.cos(_ang) * _rad);
      let _ez = Math.round(Math.sin(_ang) * _rad);
      if (_sb_spawnCitadelMob(_sb_srv, _sb_lvl, _sp.t, _rx + _ex, _ry, _rz + _ez, _sp.hp, _sp.arm, _sp.atk, _sp.name, null, _mult)) {
        _cnt++;
      }
    }
  }

  let _boss = _sb_spawnCitadelMob(_sb_srv, _sb_lvl, "mutantmonsters:mutant_zombie", _rx, _ry + 1, _rz + 4, 1024, 20, 22, "§4§l[主堡統領] 異變要塞指揮官", ["sb_citadel_boss", "sb_apex_boss"], _mult * _sc.bossHpMult);
  if (_boss) {
    _cnt++;
    try {
      let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
      let _resAmp = (_mult >= 1.5) ? 2 : 1;
      _boss.addEffect(new _MobEff(_MobEffs.DAMAGE_RESISTANCE, -1, _resAmp, true, false));
      _boss.addEffect(new _MobEff(_MobEffs.GLOWING, -1, 0, true, false));
      if (_sc.players > 1) {
        let _absAmp = Math.min(40, Math.round((_sc.bossHpMult - 1.0) * 60));
        if (_absAmp > 0) _boss.addEffect(new _MobEff(_MobEffs.ABSORPTION, -1, _absAmp, true, false));
      }
    } catch (_eBossEff) {}
  }

  if (_sb_srv) {
    let _scaleTxt = (_sc.players > 1) ? ("（" + _sc.players + "人規模）") : "";
    _sb_srv.tell("§4§l[敵方異變主堡警戒" + _scaleTxt + "] §c突擊小隊已進入主堡要塞射程！10 座武裝砲塔上線、§e" + _cnt + " 隻§c特感守軍與【主堡統領】全面迎戰！（請先摧毀內城 4 座護盾雷射塔解除核心護盾）");
  }
  return _cnt;
}

function _sb_isCitadelBossAlive(_sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p) return false;
  if (!_sb_p.getBoolean("sb_citadel_garrison_spawned")) return true;
  try {
    let _rx = _sb_p.getInt("sb_citadel_x");
    let _ry = _sb_p.getInt("sb_citadel_y");
    let _rz = _sb_p.getInt("sb_citadel_z");
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _box = new _AABB(_rx - 128, _ry - 32, _rz - 128, _rx + 128, _ry + 64, _rz + 128);
    let _list = _sb_lvl.getEntitiesWithin(_box);
    for (let _i = 0; _i < _list.size(); _i++) {
      let _e = _list.get(_i);
      if (_e && _e.isAlive() && _e.tags && _e.tags.contains("sb_citadel_boss")) {
        return true;
      }
    }
  } catch (_eCb) {}
  return false;
}

function _sb_countAliveCitadelGuards(_sb_lvl, _sb_rx, _sb_ry, _sb_rz) {
  try {
    return Number(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").countAliveCitadelGuards(_sb_lvl, _sb_rx, _sb_ry, _sb_rz));
  } catch (_eCgHot) {}
  let _cnt = 0;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _box = new _AABB(_sb_rx - 80, _sb_ry - 24, _sb_rz - 80, _sb_rx + 80, _sb_ry + 48, _sb_rz + 80);
    let _list = _sb_lvl.getEntitiesWithin(_box);
    for (let _i = 0; _i < _list.size(); _i++) {
      let _e = _list.get(_i);
      if (_e && _e.isAlive() && _e.tags && (_e.tags.contains("sb_citadel_guard") || _e.tags.contains("sb_citadel_boss"))) {
        _cnt++;
      }
    }
  } catch (_eCg) {}
  return _cnt;
}

function _sb_updateCitadelBossbar(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_victory")) {
    _sb_removeCitadelBossbar(_sb_srv);
    return;
  }
  try {
    let _rx = _sb_p.getInt("sb_citadel_x");
    let _ry = _sb_p.getInt("sb_citadel_y");
    let _rz = _sb_p.getInt("sb_citadel_z");
    let _players = _sb_srv.players;
    let _ArrayList = _sb_cls("java.util.ArrayList");
    let _near = new _ArrayList();
    if (_players) {
      for (let _pi = 0; _pi < _players.size(); _pi++) {
        let _pl = _players.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _dx = Number(_pl.x) - _rx;
        let _dz = Number(_pl.z) - _rz;
        if ((_dx * _dx + _dz * _dz) <= (128 * 128)) _near.add(_pl);
      }
    }
    if (_near.size() === 0) {
      _sb_removeCitadelBossbar(_sb_srv);
      return;
    }
    let _pylons = _sb_countIntactShieldPylons(_sb_p, _sb_lvl);
    let _turrets = _sb_countActiveCitadelTurrets(_sb_p);
    let _guards = _sb_countAliveCitadelGuards(_sb_lvl, _rx, _ry, _rz);
    let _bPhase = Math.max(1, _sb_p.getInt("sb_citadel_boss_phase") || 1);
    let _phaseTag = (_bPhase >= 3) ? "P3 狂暴" : ((_bPhase === 2) ? "P2 EMP" : "P1 護盾");
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _Comp = _sb_cls("net.minecraft.network.chat.Component");
    let _Color = _sb_cls("net.minecraft.world.BossEvent$BossBarColor");
    let _Overlay = _sb_cls("net.minecraft.world.BossEvent$BossBarOverlay");
    let _rl = _RL.parse("starfall:citadel_assault");
    let _title = _Comp.literal("§4§l敵方異變主堡 §f| 統領: §6" + _phaseTag + " §f| 護盾塔: §e" + _pylons + "/4 §f| 砲塔: §c" + _turrets + "/10 §f| 守軍: §d" + _guards);
    let _bar = _cbe.get(_rl);
    if (!_bar) _bar = _cbe.create(_rl, _title);
    else _bar.setName(_title);
    _bar.setColor(_pylons > 0 ? _Color.RED : _Color.YELLOW);
    _bar.setOverlay(_Overlay.NOTCHED_10);
    _bar.setMax(14);
    _bar.setValue(Math.max(0, Math.min(14, _pylons + _turrets)));
    _bar.setVisible(true);
    _bar.setPlayers(_near);
  } catch (_eCbb) {}
}

function _sb_citadelDealDamage(_sb_lvl, _sb_ent, _sb_dmg) {
  try {
    _sb_ent.attack(_sb_lvl.damageSources().generic(), _sb_dmg);
    return true;
  } catch (_eD1) {
    try {
      _sb_ent.attack(_sb_dmg);
      return true;
    } catch (_eD2) {}
  }
  return false;
}

function _sb_spawnCitadelAirdropWave(_sb_srv, _sb_lvl, _sb_rx, _sb_ry, _sb_rz, _sb_phase, _sb_mult) {
  if (!_sb_srv || !_sb_lvl) return 0;
  let _waveTypes = (_sb_phase >= 3)
    ? ["undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:thehunter", "undead_revamp2:thespectre"]
    : ["undead_revamp2:theheavy", "undead_revamp2:thehunter", "undead_revamp2:thespitter"];
  let _HPd = null;
  try { _HPd = _sb_cls("com.starfall.bridge.StarfallServerHotpaths"); } catch (_eHpd) {}
  let _dropped = 0;
  for (let _wi = 0; _wi < _waveTypes.length; _wi++) {
    let _ang = (_wi * Math.PI * 2.0) / _waveTypes.length + (_sb_phase * 0.4);
    let _rad = 9 + (_wi % 3);
    let _dx = Math.round(Math.cos(_ang) * _rad);
    let _dz = Math.round(Math.sin(_ang) * _rad);
    let _dy = (_waveTypes[_wi] === "undead_revamp2:thespectre") ? 4 : 1;
    let _hp = (_waveTypes[_wi] === "undead_revamp2:theheavy") ? 170 : 115;
    let _arm = (_waveTypes[_wi] === "undead_revamp2:theheavy") ? 10 : 5;
    let _name = (_sb_phase >= 3) ? "§4[毀滅空降] 精銳特感" : "§6[主堡空降] 突擊護衛";
    if (_HPd) {
      try {
        _HPd.spawnBeamParticles(_sb_lvl, _sb_rx + _dx + 0.5, _sb_ry + 24.0, _sb_rz + _dz + 0.5, _sb_rx + _dx + 0.5, _sb_ry + _dy, _sb_rz + _dz + 0.5, "minecraft:flame", 10);
        _HPd.spawnParticleCloud(_sb_lvl, "minecraft:explosion", _sb_rx + _dx + 0.5, _sb_ry + _dy + 0.5, _sb_rz + _dz + 0.5, 0.4, 0.4, 0.4, 0.05, 3);
      } catch (_eFx) {}
    }
    if (_sb_spawnCitadelMob(_sb_srv, _sb_lvl, _waveTypes[_wi], _sb_rx + _dx, _sb_ry + _dy, _sb_rz + _dz, _hp, _arm, 12, _name, null, _sb_mult)) {
      _dropped++;
    }
  }
  _sb_playRadioAlert(_sb_srv, "night_surge");
  return _dropped;
}

function _sb_citadelDefenseTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_testPl) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_victory") || _sb_p.getBoolean("sb_paused")) return;
  if (!_sb_p.getBoolean("sb_citadel_built")) return;

  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");

  try {
    let _HPc = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    if (_HPc) {
      let _mask0 = _sb_p.getInt("sb_citadel_turret_dead_mask");
      let _dMultJ = _sb_getCitadelDiffMult(_sb_p);
      let _waves0 = _sb_p.getInt("sb_citadel_reinforce_waves");
      let _res = _HPc.tickCitadelDefense(_sb_srv, _sb_overworld, _rx, _ry, _rz, _sb_tick, _mask0, _dMultJ, _waves0, _sb_testPl || null);
      if (_res && _res.length >= 6) {
        let _newMask = Number(_res[0]);
        let _shots = Number(_res[1]);
        let _inRange = Number(_res[2]);
        let _pylons = Number(_res[3]);
        let _trigReinf = Number(_res[4]);
        let _artAlert = Number(_res[5]);
        if (_newMask !== _mask0) {
          _sb_p.putInt("sb_citadel_turret_dead_mask", _newMask);
        }
        if (_inRange === 0) return;
        if (!_sb_p.getBoolean("sb_citadel_garrison_spawned")) {
          _sb_spawnCitadelGarrison(_sb_srv, _sb_overworld, _sb_p);
        }
        if (_shots > 0) {
          _sb_p.putInt("sb_citadel_turret_shots", _sb_p.getInt("sb_citadel_turret_shots") + _shots);
        }
        if (_trigReinf > 0) {
          let _rTypesJ = ["undead_revamp2:theheavy", "undead_revamp2:thehunter", (_waves0 % 2 === 0) ? "undead_revamp2:thespitter" : "undead_revamp2:bomber"];
          for (let _kj = 0; _kj < _rTypesJ.length; _kj++) {
            _sb_spawnCitadelMob(_sb_srv, _sb_overworld, _rTypesJ[_kj], _rx - 18 + (_kj - 1) * 2, _ry + 1, _rz - 18 + (_kj % 2) * 2, 130, 8, 12, "§c[培育增援] 異變特感", null, _dMultJ);
          }
          _waves0++;
          _sb_p.putInt("sb_citadel_reinforce_waves", _waves0);
          _sb_p.putInt("sb_citadel_last_reinforce_tick", _sb_tick);
          _sb_srv.tell("§c[主堡增援] 西北異變培育槽釋放出增援特感小隊！(第 " + _waves0 + "/12 波 — 摧毀培育槽可中斷增援)");
        }
        let _curBossPh = Math.max(1, _sb_p.getInt("sb_citadel_boss_phase") || 1);
        let _lastEmp = _sb_p.getInt("sb_citadel_last_emp_tick");
        let _bRes = _HPc.tickCitadelBossPhases(_sb_srv, _sb_overworld, _rx, _ry, _rz, _sb_tick, _curBossPh, _pylons, _dMultJ, _lastEmp);
        if (_bRes && _bRes.length >= 5) {
          let _nextPh = Number(_bRes[0]);
          let _empFired = Number(_bRes[2]);
          let _airWave = Number(_bRes[3]);
          if (_nextPh !== _curBossPh) {
            _sb_p.putInt("sb_citadel_boss_phase", _nextPh);
          }
          if (_empFired > 0) {
            _sb_p.putInt("sb_citadel_last_emp_tick", _sb_tick);
          }
          if (_airWave >= 2) {
            _sb_spawnCitadelAirdropWave(_sb_srv, _sb_overworld, _rx, _ry, _rz, _airWave, _dMultJ);
            _sb_playRadioAlert(_sb_srv, "core_hit");
          }
        }
        return;
      }
    }
  } catch (_eJavaCitDef) {}

  // Fast player distance check (<0.1ms)
  let _players = _sb_srv.players;
  if ((!_players || _players.size() === 0) && !_sb_testPl) return;
  let _minPlDistSq = 999999999;
  if (_players) {
    for (let _pi = 0; _pi < _players.size(); _pi++) {
      let _pl = _players.get(_pi);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _dx = Number(_pl.x) - _rx;
      let _dz = Number(_pl.z) - _rz;
      let _d2 = _dx * _dx + _dz * _dz;
      if (_d2 < _minPlDistSq) _minPlDistSq = _d2;
    }
  }
  if (_sb_testPl) {
    let _tdx = Number(_sb_testPl.x) - _rx;
    let _tdz = Number(_sb_testPl.z) - _rz;
    let _td2 = _tdx * _tdx + _tdz * _tdz;
    if (_td2 < _minPlDistSq) _minPlDistSq = _td2;
  }
  if (_minPlDistSq > (160 * 160)) return;

  if (!_sb_p.getBoolean("sb_citadel_garrison_spawned")) {
    _sb_spawnCitadelGarrison(_sb_srv, _sb_overworld, _sb_p);
  }

  let _mask = _sb_p.getInt("sb_citadel_turret_dead_mask");

  // Draw glowing shield energy tether beams from intact pylons to Citadel core every 20 ticks
  if (_sb_tick % 20 === 0) {
    for (let _piL = 0; _piL < _SB_CITADEL_TURRETS.length; _piL++) {
      let _pt = _SB_CITADEL_TURRETS[_piL];
      if (_pt.kind !== "laser_pylon" || (_mask & (1 << _pt.bit)) !== 0) continue;
      _sb_spawnBeamParticles(_sb_srv, _rx + _pt.dx + 0.5, _ry + _pt.dy + 1.0, _rz + _pt.dz + 0.5, _rx + 0.5, _ry + 2.5, _rz + 0.5, "minecraft:dust{color:[0.85,0.2,1.0],scale:1.2}", 6);
    }
  }

  // 1. Every 10 ticks: check turret & Bio-Vat block destruction
  if (_sb_tick % 10 === 0) {
    let _ItemEntity = null;
    for (let _ti = 0; _ti < _SB_CITADEL_TURRETS.length; _ti++) {
      let _t = _SB_CITADEL_TURRETS[_ti];
      if ((_mask & (1 << _t.bit)) !== 0) continue;
      let _tx = _rx + _t.dx, _ty = _ry + _t.dy, _tz = _rz + _t.dz;
      let _bid = String(_sb_overworld.getBlock(_tx, _ty, _tz).id);
      if (_sb_isAirId(_bid)) {
        _mask = _mask | (1 << _t.bit);
        _sb_p.putInt("sb_citadel_turret_dead_mask", _mask);
        try { _sb_overworld.explode(null, _tx + 0.5, _ty + 0.5, _tz + 0.5, 2.0, false, "none"); } catch (_eExpT) {}
        try {
          if (!_ItemEntity) _ItemEntity = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
          let _rw = (_t.kind === "laser_pylon") ? "lightmanscurrency:coin_gold" : "lightmanscurrency:coin_iron";
          let _rcnt = (_t.kind === "laser_pylon") ? 1 : 4;
          let _drop = new _ItemEntity(_sb_overworld, _tx + 0.5, _ty + 0.8, _tz + 0.5, Item.of(_rw, _rcnt));
          _sb_overworld.addFreshEntity(_drop);
        } catch (_eDrT) {}
        let _pylonsLeft = _sb_countIntactShieldPylons(_sb_p, _sb_overworld);
        if (_t.kind === "laser_pylon") {
          _sb_srv.tell("§e[護盾雷射塔摧毀] §f已破壞「§c" + _t.name + "§f」！剩餘護盾塔：§e" + _pylonsLeft + "/4");
          if (_pylonsLeft === 0) {
            _sb_srv.tell("§a§l[護盾解除] 敵方主堡 4 座內城護盾雷射塔全數摧毀！中央主堡核心信標已暴露，立即摧毀或核平！");
          }
        } else {
          _sb_srv.tell("§6[要塞砲塔摧毀] §f已破壞「§e" + _t.name + "§f」！");
        }
      }
    }
    if ((_mask & (1 << _SB_CITADEL_BIOVAT.bit)) === 0) {
      let _bx = _rx + _SB_CITADEL_BIOVAT.dx, _by = _ry + _SB_CITADEL_BIOVAT.dy, _bz = _rz + _SB_CITADEL_BIOVAT.dz;
      if (_sb_isAirId(String(_sb_overworld.getBlock(_bx, _by, _bz).id))) {
        _mask = _mask | (1 << _SB_CITADEL_BIOVAT.bit);
        _sb_p.putInt("sb_citadel_turret_dead_mask", _mask);
        try { _sb_overworld.explode(null, _bx + 0.5, _by + 0.5, _bz + 0.5, 2.5, false, "none"); } catch (_eExpB) {}
        _sb_srv.tell("§a[異變培育槽摧毀] §f已破壞西北異變培育槽！敵方主堡特感增援已永久切斷！");
      }
    }
  }

  // 2. Collect attackable friendly targets near Citadel
  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _tgtBox = new _AABB(_rx - 104, _ry - 24, _rz - 104, _rx + 104, _ry + 64, _rz + 104);
  let _rawEnts = _sb_overworld.getEntitiesWithin(_tgtBox);
  let _targets = [];
  for (let _ei = 0; _ei < _rawEnts.size(); _ei++) {
    let _e = _rawEnts.get(_ei);
    if (!_e || !_e.isAlive()) continue;
    if (_e.tags && (_e.tags.contains("sb_citadel_guard") || _e.tags.contains("sb_citadel_boss") || _e.tags.contains("sb_citadel_aa"))) continue;
    let _et = String(_e.type || "");
    let _isPl = (_et === "minecraft:player") || (typeof _e.isPlayer === "function" && _e.isPlayer());
    if (_isPl) {
      if (_e.isSpectator() || (typeof _e.isCreative === "function" && _e.isCreative())) continue;
      _targets.push(_e);
      continue;
    }
    let _isGuard = Boolean(_e.tags && (_e.tags.contains("sb_base_guard") || _e.tags.contains("sb_hired_guard") || _e.tags.contains("sb_support_mech")));
    let _isVeh = (_et.indexOf("superbwarfare:") === 0 || _et.indexOf("fcp:") === 0) && typeof _e.getMaxHealth === "function";
    if (_isGuard || _isVeh) _targets.push(_e);
  }

  // 3. Fire active turrets
  if (_targets.length > 0) {
    let _dMult = _sb_getCitadelDiffMult(_sb_p);
    for (let _ti = 0; _ti < _SB_CITADEL_TURRETS.length; _ti++) {
      let _t = _SB_CITADEL_TURRETS[_ti];
      if ((_mask & (1 << _t.bit)) !== 0) continue;
      if (_sb_tick % _t.interval !== 0) continue;

      let _tx = _rx + _t.dx + 0.5;
      let _ty = _ry + _t.dy + 0.8;
      let _tz = _rz + _t.dz + 0.5;
      let _best = null;
      let _bestD2 = _t.range * _t.range;
      let _minD2 = _t.minRange * _t.minRange;
      for (let _j = 0; _j < _targets.length; _j++) {
        let _cand = _targets[_j];
        let _dx = Number(_cand.x) - _tx;
        let _dy = (Number(_cand.y) + 1.0) - _ty;
        let _dz = Number(_cand.z) - _tz;
        let _d2 = _dx * _dx + _dy * _dy + _dz * _dz;
        if (_d2 <= _bestD2 && _d2 >= _minD2) {
          _bestD2 = _d2;
          _best = _cand;
        }
      }
      if (!_best) continue;

      let _bx = Number(_best.x), _by = Number(_best.y) + 1.0, _bz = Number(_best.z);
      if (_t.kind === "ciws") {
        _sb_spawnBeamParticles(_sb_srv, _tx, _ty, _tz, _bx, _by, _bz, "minecraft:flame", 8);
        _sb_srv.runCommandSilent("playsound minecraft:entity.firework_rocket.blast hostile @a " + _tx.toFixed(1) + " " + _ty.toFixed(1) + " " + _tz.toFixed(1) + " 1.2 1.4");
        _sb_citadelDealDamage(_sb_overworld, _best, 8.0 * _dMult);
      } else if (_t.kind === "laser_pylon") {
        _sb_spawnBeamParticles(_sb_srv, _tx, _ty, _tz, _bx, _by, _bz, "minecraft:dust{color:[1.0,0.1,0.2],scale:1.4}", 12);
        _sb_srv.runCommandSilent("playsound minecraft:entity.guardian.attack hostile @a " + _tx.toFixed(1) + " " + _ty.toFixed(1) + " " + _tz.toFixed(1) + " 1.0 0.8");
        _sb_citadelDealDamage(_sb_overworld, _best, 12.0 * _dMult);
        try {
          let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
          let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
          if (typeof _best.addEffect === "function") {
            _best.addEffect(new _MobEff(_MobEffs.WEAKNESS, 60, 0, false, true));
          }
        } catch (_eWk) {}
      } else if (_t.kind === "artillery") {
        let _ix = _bx, _iy = Number(_best.y), _iz = _bz;
        let _ringCmd = function (_rad) {
          for (let _ri = 0; _ri < 8; _ri++) {
            let _a = (_ri * Math.PI * 2.0) / 8.0;
            let _pxW = (_ix + Math.cos(_a) * _rad).toFixed(1);
            let _pzW = (_iz + Math.sin(_a) * _rad).toFixed(1);
            _sb_srv.runCommandSilent("particle minecraft:dust{color:[1.0,0.08,0.08],scale:1.7} " + _pxW + " " + (_iy + 0.35).toFixed(1) + " " + _pzW + " 0 0 0 0 1 force");
          }
        };
        _ringCmd(2.6);
        _sb_srv.runCommandSilent("playsound minecraft:entity.tnt.primed hostile @a " + _ix.toFixed(1) + " " + _iy.toFixed(1) + " " + _iz.toFixed(1) + " 1.1 0.8");
        _sb_srv.scheduleInTicks(8, () => { try { _ringCmd(2.0); } catch (_eR8) {} });
        _sb_srv.scheduleInTicks(16, () => { try { _ringCmd(1.2); } catch (_eR16) {} });
        let _artDmg = 16.0 * _dMult;
        _sb_srv.scheduleInTicks(24, () => {
          try {
            let _ow = _sb_srv.overworld();
            if (!_ow || !_sb_srv.persistentData.getBoolean("sb_citadel_alive")) return;
            _ow.explode(null, _ix, _iy + 0.5, _iz, 3.0, false, "none");
            let _bBox = new _AABB(_ix - 4.5, _iy - 2.5, _iz - 4.5, _ix + 4.5, _iy + 4.5, _iz + 4.5);
            let _hits = _ow.getEntitiesWithin(_bBox);
            for (let _hi = 0; _hi < _hits.size(); _hi++) {
              let _he = _hits.get(_hi);
              if (!_he || !_he.isAlive()) continue;
              if (_he.tags && (_he.tags.contains("sb_citadel_guard") || _he.tags.contains("sb_citadel_boss") || _he.tags.contains("sb_citadel_aa"))) continue;
              _sb_citadelDealDamage(_ow, _he, _artDmg);
            }
          } catch (_eArt) {}
        });
      }
      _sb_p.putInt("sb_citadel_turret_shots", _sb_p.getInt("sb_citadel_turret_shots") + 1);
    }
  }

  // 4. Bio-Vat dynamic reinforcements every 300 ticks when player <= 112m
  if (_sb_tick % 300 === 0 && _minPlDistSq <= (112 * 112) && (_mask & (1 << _SB_CITADEL_BIOVAT.bit)) === 0) {
    let _waves = _sb_p.getInt("sb_citadel_reinforce_waves");
    if (_waves < 12) {
      let _aliveG = _sb_countAliveCitadelGuards(_sb_overworld, _rx, _ry, _rz);
      if (_aliveG < 18) {
        let _rTypes = ["undead_revamp2:theheavy", "undead_revamp2:thehunter", (_waves % 2 === 0) ? "undead_revamp2:thespitter" : "undead_revamp2:bomber"];
        let _dMult = _sb_getCitadelDiffMult(_sb_p);
        for (let _k = 0; _k < _rTypes.length; _k++) {
          _sb_spawnCitadelMob(_sb_srv, _sb_overworld, _rTypes[_k], _rx - 18 + (_k - 1) * 2, _ry + 1, _rz - 18 + (_k % 2) * 2, 130, 8, 12, "§c[培育增援] 異變特感", null, _dMult);
        }
        _waves++;
        _sb_p.putInt("sb_citadel_reinforce_waves", _waves);
        _sb_p.putInt("sb_citadel_last_reinforce_tick", _sb_tick);
        _sb_srv.tell("§c[主堡增援] 西北異變培育槽釋放出增援特感小隊！(第 " + _waves + "/12 波 — 摧毀培育槽可中斷增援)");
      }
    }
  }
}

function _sb_citadelAATick(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_victory")) return;
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");
  if (_sb_p.getInt("sb_citadel_version") >= 2 && _sb_countIntactShieldPylons(_sb_p, _sb_overworld) === 0) {
    if (!_sb_p.getBoolean("sb_citadel_aa_offline_msg")) {
      let _pls = _sb_srv.players;
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _dx = Number(_pl.x) - _rx;
        let _dz = Number(_pl.z) - _rz;
        if ((_dx * _dx + _dz * _dz) <= (240 * 240) && Number(_pl.y) > (_ry + 18)) {
          _sb_p.putBoolean("sb_citadel_aa_offline_msg", true);
          _sb_srv.tell("§a[防空癱瘓] 主堡護盾雷射塔全毀，防空火網已離線！");
          break;
        }
      }
    }
    return;
  }
  let _sb_rx = _rx;
  let _sb_ry = _ry;
  let _sb_rz = _rz;
  try {
    let _HPa = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    if (_HPa) {
      let _interA = Number(_HPa.tickCitadelAA(_sb_srv, _sb_overworld, _sb_rx, _sb_ry, _sb_rz));
      if (_interA > 0) {
        _sb_p.putInt("sb_aa_interceptions", _sb_p.getInt("sb_aa_interceptions") + _interA);
      }
      return;
    }
  } catch (_eJavaAaC) {}

  let _sb_boxClass = _sb_cls("net.minecraft.world.phys.AABB");
  let _sb_aaBox = new _sb_boxClass(_sb_rx - 240, _sb_ry - 64, _sb_rz - 240, _sb_rx + 240, _sb_ry + 256, _sb_rz + 240);
  let _sb_ents = _sb_overworld.getEntitiesWithin(_sb_aaBox);

  let _sb_aaMobCount = 0;
  for (let _sb_c = 0; _sb_c < _sb_ents.size(); _sb_c++) {
    let _sb_ce = _sb_ents.get(_sb_c);
    if (_sb_ce && _sb_ce.tags && _sb_ce.tags.contains("sb_citadel_aa")) {
      _sb_aaMobCount++;
    }
  }

  let _sb_aaTypes = ["minecraft:phantom", "minecraft:blaze"];
  for (let _sb_i = 0; _sb_i < _sb_ents.size(); _sb_i++) {
    let _sb_ent = _sb_ents.get(_sb_i);
    if (!_sb_ent || !_sb_ent.isAlive()) continue;
    let _sb_etype = String(_sb_ent.type);
    let _sb_isPlayer = _sb_etype === "minecraft:player" || (typeof _sb_ent.isPlayer === "function" && _sb_ent.isPlayer());
    let _sb_isAircraft = (
      _sb_etype.indexOf("superbwarfare:") === 0 ||
      _sb_etype.indexOf("fcp:") === 0
    );
    if (!_sb_isPlayer && !_sb_isAircraft) continue;
    if (_sb_isPlayer && typeof _sb_ent.isSpectator === "function" && _sb_ent.isSpectator()) continue;

    let _sb_dx = Number(_sb_ent.x) - (_sb_rx + 0.5);
    let _sb_dz = Number(_sb_ent.z) - (_sb_rz + 0.5);
    if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) > (240 * 240)) continue;
    if (Number(_sb_ent.y) <= (_sb_ry + 18)) continue;

    if (_sb_isPlayer) {
      _sb_ent.tell("§4[主堡防空網] §c警告！已闖入敵方異變主堡 240 格高空防空警戒區（高於主堡 +18 格），防空砲火攔截中！");
    } else {
      _sb_srv.tell("§4[主堡防空網] §c防空雷達鎖定高空載具 (" + _sb_etype + ")，高射火網開火攔截！");
    }

    let _sb_vecClass = _sb_cls("net.minecraft.world.phys.Vec3");
    _sb_ent.setDeltaMovement(new _sb_vecClass(0, -1.2, 0));
    _sb_ent.hurtMarked = true;
    try {
      _sb_ent.attack(4.0);
    } catch (_sb_hurtErr) {}
    try {
      let _sb_bolt = _sb_overworld.createEntity("minecraft:lightning_bolt");
      if (_sb_bolt) {
        _sb_bolt.setPosition(Number(_sb_ent.x), Number(_sb_ent.y), Number(_sb_ent.z));
        _sb_bolt.setVisualOnly(true);
        _sb_bolt.spawn();
      }
    } catch (_sb_boltErr) {}

    for (let _sb_k = 0; _sb_k < 2 && _sb_aaMobCount < 6; _sb_k++) {
      let _sb_aaMob = _sb_overworld.createEntity(_sb_aaTypes[_sb_k]);
      if (_sb_aaMob) {
        _sb_aaMob.setPosition(
          Number(_sb_ent.x) + (_sb_k === 0 ? 4 : -4),
          Number(_sb_ent.y) + 2,
          Number(_sb_ent.z) + (_sb_k === 0 ? -4 : 4)
        );
        _sb_aaMob.addTag("sb_citadel_aa");
        _sb_aaMob.spawn();
        _sb_aaMobCount++;
      }
    }

    _sb_p.putInt("sb_aa_interceptions", _sb_p.getInt("sb_aa_interceptions") + 1);
  }
}

function _sb_cmdCitadel(_sb_srv, _sb_lvl, _sb_p, _sb_target, _sb_sub) {
  let _sub = String(_sb_sub || "").trim().toLowerCase();
  if (_sub === "rebuild") {
    if (_sb_target && typeof _sb_target.hasPermissions === "function" && !_sb_target.hasPermissions(2)) {
      _sb_replyTarget(_sb_target, "§c需要管理員權限才能重建敵方主堡。");
      return;
    }
    _sb_p.putBoolean("sb_citadel_alive", true);
    _sb_p.putBoolean("sb_victory", false);
    _sb_ensureCitadel(_sb_srv, _sb_lvl, _sb_p);
    _sb_replyTarget(_sb_target, "§d[偵察重建] §f已於 (" + _sb_p.getInt("sb_citadel_x") + ", " + _sb_p.getInt("sb_citadel_y") + ", " + _sb_p.getInt("sb_citadel_z") + ") 重新建造完整 Day-50 敵方異變主堡要塞（10 砲塔 + 35 特感守軍就緒）。");
    return;
  }
  _sb_syncCitadelWaypoint(_sb_srv, _sb_p, (_sb_target && typeof _sb_target.sendData === "function") ? _sb_target : null);
  let _pylons = _sb_countIntactShieldPylons(_sb_p, _sb_lvl);
  let _turrets = _sb_countActiveCitadelTurrets(_sb_p);
  let _bioIntact = (_sb_p.getInt("sb_citadel_turret_dead_mask") & (1 << _SB_CITADEL_BIOVAT.bit)) === 0;
  let _guards = _sb_p.getBoolean("sb_citadel_garrison_spawned") ? _sb_countAliveCitadelGuards(_sb_lvl, _sb_p.getInt("sb_citadel_x"), _sb_p.getInt("sb_citadel_y"), _sb_p.getInt("sb_citadel_z")) : 35;
  let _bPh = Math.max(1, _sb_p.getInt("sb_citadel_boss_phase") || 1);
  _sb_replyTarget(_sb_target,
    "§d[偵察座標] §f敵方異變主堡位於 (" +
    _sb_p.getInt("sb_citadel_x") + ", " +
    _sb_p.getInt("sb_citadel_y") + ", " +
    _sb_p.getInt("sb_citadel_z") + ") | 存活=" + _sb_p.getBoolean("sb_citadel_alive") +
    " | 統領階段=P" + _bPh +
    " | 護盾塔=" + _pylons + "/4 | 砲塔=" + _turrets + "/10 | 培育槽=" + (_bioIntact ? "運作中" : "已毀") +
    " | 特感守軍=" + _guards + " §7(已同步至 Xaero 地圖)"
  );
}

function _sb_cmdNuke(_sb_srv, _sb_p, _sb_target) {
  if (!_sb_p.getBoolean("sb_citadel_alive")) {
    _sb_replyTarget(_sb_target, "§e[星殞核心] 敵方主堡已摧毀。");
  } else {
    _sb_p.putBoolean("sb_nuke_active", true);
    _sb_p.putInt("sb_nuke_countdown_sec", 60);
    _sb_srv.tell("§c§l[戰略核打擊] 已鎖定敵方主堡座標，60 秒後引爆！");
  }
}

