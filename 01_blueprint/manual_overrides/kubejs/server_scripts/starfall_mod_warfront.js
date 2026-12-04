// Starfall Bastion Module: Warfront Outposts, Capture Mechanics, Military Bridges & Lane Units
// Loaded alphabetically after starfall_bastion_core.js.

function _sb_getWarfrontConfig(_sb_diff) {
  let _d = String(_sb_diff || "standard").toLowerCase();
  let _tbl = {
    relaxed: { citadelDist: 1050, friendlyCount: 4, centerEnemy: 5, enemyCount: 17 },
    standard: { citadelDist: 1450, friendlyCount: 4, centerEnemy: 7, enemyCount: 19 },
    nightmare: { citadelDist: 1800, friendlyCount: 4, centerEnemy: 9, enemyCount: 21 },
    apocalypse: { citadelDist: 2150, friendlyCount: 4, centerEnemy: 11, enemyCount: 23 }
  };
  return _tbl[_d] || _tbl.standard;
}

function _sb_getFeatureOffset(_sb_p, _sb_f) {
  if (_sb_f && _sb_f.id === "POI_6_RADAR") {
    let _cd = _sb_getWarfrontConfig(_sb_p ? _sb_p.getString("sb_difficulty") : "standard").citadelDist;
    return { x: _cd - 220, z: _cd - 220 };
  }
  return { x: _sb_f.x, z: _sb_f.z };
}

function _sb_checkDryFootprint(_sb_lvl, _sb_tx, _sb_tz) {
  let _pts = [
    [0, 0], [12, 0], [-12, 0], [0, 12], [0, -12],
    [24, 0], [-24, 0], [0, 24], [0, -24]
  ];
  let _vals = [];
  let _waterHits = 0;
  for (let _i = 0; _i < _pts.length; _i++) {
    let _px = _sb_tx + _pts[_i][0];
    let _pz = _sb_tz + _pts[_i][1];
    let _hit = false;
    for (let _y = 180; _y >= 50; _y--) {
      let _bid = String(_sb_lvl.getBlock(_px, _y, _pz).id);
      if (_sb_isSurfaceIgnored(_bid)) continue;
      if (
        _bid === "minecraft:water" ||
        _bid === "minecraft:flowing_water" ||
        _bid === "minecraft:lava" ||
        _bid === "minecraft:seagrass" ||
        _bid === "minecraft:tall_seagrass" ||
        _bid === "minecraft:kelp" ||
        _bid === "minecraft:kelp_plant" ||
        _bid === "minecraft:ice" ||
        _bid === "minecraft:packed_ice" ||
        _bid === "minecraft:blue_ice" ||
        (_y + 1) < 63
      ) {
        _waterHits++;
        _hit = true;
        break;
      }
      _vals.push(_y + 1);
      _hit = true;
      break;
    }
    if (!_hit) _waterHits++;
  }
  if (_vals.length === 0) {
    return { dry: false, y: 64, spread: 999, waterHits: _waterHits };
  }
  _vals.sort((a, b) => a - b);
  let _med = _vals[Math.floor(_vals.length / 2)];
  let _spread = _vals[_vals.length - 1] - _vals[0];
  return {
    dry: (_waterHits === 0 && _vals.length === _pts.length),
    y: Math.max(54, Math.min(135, _med)),
    spread: _spread,
    waterHits: _waterHits
  };
}

function _sb_findPlainsSpawn(_sb_lvl) {
  let _candX = 0;
  let _candZ = 0;
  let _BP = null;
  let _Biomes = null;
  let _isPlainsLike = function (_holder) {
    if (!_holder || !_Biomes) return false;
    return Boolean(
      _holder.is(_Biomes.PLAINS) ||
      _holder.is(_Biomes.SUNFLOWER_PLAINS) ||
      _holder.is(_Biomes.MEADOW)
    );
  };
  let _isWaterBiome = function (_holder) {
    if (!_holder || !_Biomes) return false;
    return Boolean(
      _holder.is(_Biomes.OCEAN) ||
      _holder.is(_Biomes.DEEP_OCEAN) ||
      _holder.is(_Biomes.RIVER) ||
      _holder.is(_Biomes.LUKEWARM_OCEAN) ||
      _holder.is(_Biomes.COLD_OCEAN)
    );
  };
  try {
    _BP = _sb_cls("net.minecraft.core.BlockPos");
    _Biomes = _sb_cls("net.minecraft.world.level.biome.Biomes");
    let _pair = _sb_lvl.findClosestBiome3d(
      (_holder) => _isPlainsLike(_holder),
      new _BP(0, 64, 0),
      3200,
      32,
      64
    );
    if (_pair) {
      let _bp = _pair.getFirst();
      if (_bp) {
        _candX = Number(_bp.getX());
        _candZ = Number(_bp.getZ());
      }
    }
  } catch (_eBio) {}

  let _bestX = _candX;
  let _bestZ = _candZ;
  let _bestY = _sb_findSurfaceY(_sb_lvl, _candX, _candZ);
  let _bestScore = 9999999;
  let _evalCand = function (_tx, _tz) {
    let _fp = _sb_checkDryFootprint(_sb_lvl, _tx, _tz);
    let _dryOk = (_fp.dry && _fp.y >= 64);
    let _waterPen = _fp.waterHits * 5000 + (_dryOk ? 0 : 20000);
    let _bioPen = 0;
    if (_BP && _Biomes) {
      try {
        let _ch = _sb_lvl.getBiome(new _BP(_tx, _fp.y, _tz));
        if (_isWaterBiome(_ch)) _bioPen += 50000;
        else if (!_isPlainsLike(_ch)) _bioPen += 500;
        if (!_isPlainsLike(_sb_lvl.getBiome(new _BP(_tx + 12, _fp.y, _tz)))) _bioPen += 25;
        if (!_isPlainsLike(_sb_lvl.getBiome(new _BP(_tx - 12, _fp.y, _tz)))) _bioPen += 25;
        if (!_isPlainsLike(_sb_lvl.getBiome(new _BP(_tx, _fp.y, _tz + 12)))) _bioPen += 25;
        if (!_isPlainsLike(_sb_lvl.getBiome(new _BP(_tx, _fp.y, _tz - 12)))) _bioPen += 25;
      } catch (_eBchk) {}
    }
    let _score = _fp.spread + _waterPen + _bioPen;
    if (_score < _bestScore) {
      _bestScore = _score;
      _bestX = _tx;
      _bestZ = _tz;
      _bestY = _fp.y;
    }
    return _dryOk && _bioPen === 0 && _fp.spread <= 6;
  };

  for (let _ox = -64; _ox <= 64; _ox += 8) {
    for (let _oz = -64; _oz <= 64; _oz += 8) {
      _evalCand(_candX + _ox, _candZ + _oz);
    }
  }
  if (_bestScore >= 20000) {
    let _radii = [128, 256, 384, 512, 768, 1024, 1536];
    for (let _ri = 0; _ri < _radii.length; _ri++) {
      let _r = _radii[_ri];
      let _foundDry = false;
      for (let _ai = 0; _ai < 12; _ai++) {
        let _ang = (_ai / 12) * Math.PI * 2;
        let _rx = Math.round(_candX + Math.cos(_ang) * _r);
        let _rz = Math.round(_candZ + Math.sin(_ang) * _r);
        _evalCand(_rx, _rz);
        if (_bestScore < 20000) _foundDry = true;
      }
      if (_foundDry) break;
    }
  }
  return { x: _bestX, y: _bestY, z: _bestZ };
}

function _sb_buildWarfrontOutpostList(_sb_p) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _cfg = _sb_getWarfrontConfig(_sb_p.getString("sb_difficulty"));
  let _cd = _cfg.citadelDist;
  let _list = [];

  let _mk = function (_lane, _code, _tier, _dx, _dz, _defOwner, _labelBase) {
    let _idx = _list.length;
    let _ownKey = "sb_wf_owner_" + _idx;
    let _owner = _sb_p.contains(_ownKey) ? String(_sb_p.getString(_ownKey)) : _defOwner;
    let _name;
    if (_defOwner === "friendly") {
      _name = _code + " " + _labelBase;
    } else if (_owner === "friendly") {
      _name = "✓ " + _code + " " + _labelBase + " (已奪還 Lv" + _tier + ")";
    } else {
      _name = _code + " " + _labelBase + " [Lv" + _tier + "]";
    }
    _list.push({
      idx: _idx,
      id: "wf_outpost_" + _idx,
      lane: _lane,
      code: _code,
      tier: _tier,
      x: _cx + _dx,
      z: _cz + _dz,
      dist: Math.round(Math.hypot(_dx, _dz)),
      defOwner: _defOwner,
      owner: _owner,
      name: _name
    });
  };

  // Friendly perimeter (4 directions covering wide frontlines around base)
  _mk("center", "[F1]", 1, 85, 85, "friendly", "友方中路前哨");
  _mk("east",   "[F2]", 1, 115, 20, "friendly", "友方東翼前哨");
  _mk("south",  "[F3]", 1, 20, 115, "friendly", "友方南翼前哨");
  _mk("north",  "[F4]", 1, 30, -95, "friendly", "友方北翼警戒哨");

  // Lane A: Center SE Highway (steps 175 -> citadelDist - 150, Tier 1 -> 5)
  let _eStart = 175;
  let _eEnd = Math.max(_eStart + 200, _cd - 150);
  let _cCnt = Math.max(1, _cfg.centerEnemy);
  for (let _ci = 0; _ci < _cCnt; _ci++) {
    let _frac = (_cCnt === 1) ? 0.0 : (_ci / (_cCnt - 1));
    let _step = Math.round(_eStart + (_eEnd - _eStart) * _frac);
    let _tier = Math.max(1, Math.min(5, 1 + Math.floor(_frac * 4.99)));
    _mk("center", "[A" + (_ci + 1) + "]", _tier, _step, _step, "enemy", "中路重裝據點");
  }

  // Lane B: East Flank (4 sectors Lv1 -> Lv4)
  _mk("east", "[B1]", 1, 225, 42, "enemy", "東翼沙包陣地");
  _mk("east", "[B2]", 2, 390, 115, "enemy", "東翼機槍碉堡");
  _mk("east", "[B3]", 3, 620, 260, "enemy", "東翼重裝前線");
  _mk("east", "[B4]", 4, Math.round(_cd * 0.64), Math.round(_cd * 0.32), "enemy", "東翼砲兵要塞");

  // Lane C: South Flank (4 sectors Lv1 -> Lv4)
  _mk("south", "[C1]", 1, 42, 225, "enemy", "南翼警戒陣地");
  _mk("south", "[C2]", 2, 115, 390, "enemy", "南翼機槍碉堡");
  _mk("south", "[C3]", 3, 260, 620, "enemy", "南翼重裝前線");
  _mk("south", "[C4]", 4, Math.round(_cd * 0.32), Math.round(_cd * 0.64), "enemy", "南翼裝甲要塞");

  // Lane D: North & West Flank (4 perimeter sectors Lv1 -> Lv2)
  _mk("north", "[D1]", 1, 60, -195, "enemy", "北翼前哨營地");
  _mk("north", "[D2]", 2, 220, -290, "enemy", "北翼偵察據點");
  _mk("west",  "[D3]", 1, -195, 48, "enemy", "西翼封鎖哨站");
  _mk("west",  "[D4]", 2, -320, -115, "enemy", "西翼滲透營地");

  return _list;
}

function _sb_isOutpostRoadGap(_dx, _dz, _lane) {
  let _ln = String(_lane || "");
  if (_ln === "center") {
    if (((_dx <= -7 && _dz <= -7) || (_dx >= 7 && _dz >= 7)) && Math.abs(_dx - _dz) <= 3) return true;
    return false;
  }
  if (_ln === "east" || _ln === "west") {
    return Math.abs(_dz) <= 2;
  }
  if (_ln === "north" || _ln === "south") {
    return Math.abs(_dx) <= 2;
  }
  if (Math.abs(_dx) <= 2 || Math.abs(_dz) <= 2) return true;
  return false;
}

function _sb_isOutpostFootprintLoaded(_sb_lvl, _ox, _oz) {
  if (!_sb_lvl) return false;
  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _pts = [
      [_ox, _oz],
      [_ox - 19, _oz - 19],
      [_ox + 19, _oz - 19],
      [_ox - 19, _oz + 19],
      [_ox + 19, _oz + 19]
    ];
    for (let _i = 0; _i < _pts.length; _i++) {
      if (!_sb_lvl.isLoaded(new _Pos(_pts[_i][0], 64, _pts[_i][1]))) return false;
    }
    return true;
  } catch (_eLd) {
    return false;
  }
}

function _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op) {
  let _ox = _sb_op.x;
  let _oz = _sb_op.z;
  if (!_sb_isOutpostFootprintLoaded(_sb_lvl, _ox, _oz)) {
    return null;
  }
  let _rawOy = _sb_findSafeBuildY(_sb_lvl, _ox, _oz).y;
  let _refX = _sb_p.getInt("sb_core_x");
  let _refY = _sb_p.getInt("sb_core_y");
  let _refZ = _sb_p.getInt("sb_core_z");
  let _allOps = _sb_buildWarfrontOutpostList(_sb_p);
  for (let _oiPrev = 0; _oiPrev < _allOps.length; _oiPrev++) {
    let _oPrev = _allOps[_oiPrev];
    if (_oPrev.lane === _sb_op.lane && _oPrev.idx < _sb_op.idx && _sb_p.contains("sb_wf_y_" + _oPrev.idx)) {
      _refX = _oPrev.x;
      _refY = _sb_p.getInt("sb_wf_y_" + _oPrev.idx);
      _refZ = _oPrev.z;
    }
  }
  let _refDist = Math.max(40, Math.hypot(_ox - _refX, _oz - _refZ) - 24);
  let _maxDeltaY = Math.max(8, Math.min(20, Math.floor(_refDist / 6)));
  let _oy = Math.max(63, Math.max(_refY - _maxDeltaY, Math.min(_refY + _maxDeltaY, _rawOy)));
  let _isF = (_sb_op.owner === "friendly");
  let _tier = Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  let _n = _sb_nat();
  let _mp = new _n.MBP();

  let _wallBlk = (_tier >= 4)
    ? "securitycraft:reinforced_deepslate_bricks"
    : (_tier === 3 ? "minecraft:deepslate_bricks" : (_isF ? "fcp:hesco_sand" : "fcp:hesco_dirt"));
  let _wallFb = (_tier >= 3) ? "minecraft:deepslate_bricks" : "minecraft:polished_deepslate";
  let _capBlk = (_tier >= 5) ? "oritech:carbon_plating_slab" : "superbwarfare:sandbag";
  let _outerDef = (_tier >= 5) ? "superbwarfare:dragon_teeth" : ((_tier >= 3) ? "spikyspikes:iron_spike" : null);
  let _outerFb = (_tier >= 5) ? "minecraft:obsidian" : "minecraft:iron_bars";

  for (let _dx = -19; _dx <= 19; _dx++) {
    for (let _dz = -19; _dz <= 19; _dz++) {
      let _wx = _ox + _dx;
      let _wz = _oz + _dz;
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_r >= 17) {
        for (let _cyT = _oy; _cyT <= _oy + 32; _cyT++) {
          let _tbId = String(_sb_lvl.getBlock(_wx, _cyT, _wz).id);
          if (_tbId.indexOf("leaves") !== -1 || _tbId.indexOf("vine") !== -1 || _tbId.indexOf("azalea") !== -1) {
            _sb_lvl.getBlock(_wx, _cyT, _wz).set("minecraft:air");
          }
        }
        continue;
      }
      if (_r >= 13) {
        for (let _cyT = _oy - 2; _cyT <= _oy + 32; _cyT++) {
          let _tbId = String(_sb_lvl.getBlock(_wx, _cyT, _wz).id);
          if (_tbId.indexOf("leaves") !== -1 || _tbId.indexOf("log") !== -1 || _tbId.indexOf("vine") !== -1 || _tbId.indexOf("azalea") !== -1 || _tbId.indexOf("moss_carpet") !== -1 || _tbId.indexOf("mangrove_roots") !== -1) {
            _sb_lvl.getBlock(_wx, _cyT, _wz).set("minecraft:air");
          }
        }
        continue;
      }
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _oy, _wz, _r >= 11);
      let _isRoadStrip = _sb_isOutpostRoadGap(_dx, _dz, _sb_op.lane);
      _sb_lvl.getBlock(_wx, _oy - 1, _wz).set(_isRoadStrip ? "minecraft:gray_concrete" : "minecraft:polished_deepslate");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _oy, _oy + 28, _mp);
      if (_r === 11 && !_isRoadStrip) {
        _sb_safeSetBlock(_sb_lvl, _wx, _oy, _wz, _wallBlk, _wallFb);
        if (_tier >= 4 || ((_dx + _dz) % 2 === 0)) {
          _sb_safeSetBlock(_sb_lvl, _wx, _oy + 1, _wz, (_tier >= 4 && ((_dx + _dz) % 2 !== 0)) ? _wallBlk : _capBlk, "minecraft:deepslate_brick_slab");
        }
      } else if (_outerDef && _r === 12 && !_isRoadStrip && Math.abs(_dx) > 2 && Math.abs(_dz) > 2 && ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0)) {
        _sb_safeSetBlock(_sb_lvl, _wx, _oy, _wz, _outerDef, _outerFb);
      }
    }
  }
  let _towerTop = 7 + _tier;
  for (let _px = -7; _px <= -6; _px++) {
    for (let _pz = -7; _pz <= -6; _pz++) {
      for (let _py = 0; _py <= _towerTop; _py++) {
        let _tb = (_py === 0) ? "oritech:machine_frame_block" : ((_py % 3 === 0) ? "oritech:carbon_plating_block" : "superbwarfare:steel_block");
        if (_py === _towerTop - 1) _tb = _isF ? "minecraft:emerald_block" : "minecraft:redstone_block";
        else if (_py === _towerTop) _tb = _isF ? "minecraft:sea_lantern" : "minecraft:shroomlight";
        _sb_safeSetBlock(_sb_lvl, _ox + _px, _oy + _py, _oz + _pz, _tb, "minecraft:iron_block");
      }
    }
  }
  let _buttressCorners = (String(_sb_op.lane || "") === "center")
    ? [[11, -11], [-11, 11]]
    : [[-11, -11], [11, -11], [-11, 11], [11, 11]];
  for (let _bci = 0; _bci < _buttressCorners.length; _bci++) {
    let _bcx = _ox + _buttressCorners[_bci][0], _bcz = _oz + _buttressCorners[_bci][1];
    _sb_safeSetBlock(_sb_lvl, _bcx, _oy, _bcz, "oritech:machine_frame_block", "minecraft:deepslate_bricks");
    _sb_safeSetBlock(_sb_lvl, _bcx, _oy + 1, _bcz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _bcx, _oy + 2, _bcz, "oritech:iron_plating_slab", "minecraft:deepslate_brick_slab");
  }
  _sb_safeSetBlock(_sb_lvl, _ox, _oy, _oz, _isF ? "oritech:iron_plating_block" : "minecraft:crying_obsidian", "minecraft:iron_block");
  _sb_lvl.getBlock(_ox, _oy + 1, _oz).set(_isF ? "minecraft:emerald_block" : "minecraft:redstone_block");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _ox + 4, _oy, _oz - 4, "south", _isF ? "starfall_bastion:chests/poi_t2_armory" : "starfall_bastion:chests/poi_t2_airlift");
  _sb_buildOutpostApproachRamps(_sb_lvl, _ox, _oy, _oz, _sb_op.lane);

  if (_isF) {
    let _tlvF = _sb_getTroopLevel(_sb_p);
    let _UUIDf = _sb_cls("java.util.UUID");
    let _owUuidF = _UUIDf.fromString("00000000-0000-4000-8000-535441524641");
    try {
      if (_sb_srv.players && _sb_srv.players.size() > 0 && _sb_srv.players.get(0)) {
        _owUuidF = _sb_srv.players.get(0).uuid;
      }
    } catch (_eOwF) {}
    for (let _gi = 0; _gi < 2; _gi++) {
      let _g = _sb_lvl.createEntity(_gi === 0 ? "recruits:recruit_shieldman" : "recruits:crossbowman");
      if (_g) {
        _g.setPosition(_ox + (_gi === 0 ? -2.5 : 2.5), _oy, _oz + 2.5);
        _g.addTag("sb_base_guard");
        if (typeof _g.setPersistenceRequired === "function") _g.setPersistenceRequired();
        _g.spawn();
        _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_g));
        _sb_equipFriendlySoldier(_g, _tlvF, _owUuidF);
      }
    }
  }

  _sb_p.putBoolean("sb_wf_built_" + _sb_op.idx, true);
  _sb_p.putInt("sb_wf_y_" + _sb_op.idx, _oy);
  _sb_p.putString("sb_wf_owner_" + _sb_op.idx, _sb_op.owner);
  let _curCoords = String(_sb_p.getString("sb_wf_coords_json") || "");
  let _coordTok = _ox + "," + _oy + "," + _oz;
  if (_curCoords.indexOf(_coordTok) === -1) {
    _sb_p.putString("sb_wf_coords_json", _curCoords ? (_curCoords + ";" + _coordTok) : _coordTok);
  }
  return _oy;
}

function _sb_isOutpostCoreOrChestBlock(_sb_p, _sb_bx, _sb_by, _sb_bz) {
  if (!_sb_p) return false;
  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  for (let _oi = 0; _oi < _ops.length; _oi++) {
    let _op = _ops[_oi];
    if (!_sb_p.getBoolean("sb_wf_built_" + _op.idx)) continue;
    let _oy = _sb_p.getInt("sb_wf_y_" + _op.idx);
    if (_sb_bx === _op.x && _sb_bz === _op.z && _sb_by >= (_oy - 2) && _sb_by <= (_oy + 2)) {
      return true;
    }
    if (_sb_bx === (_op.x + 4) && _sb_bz === (_op.z - 4) && _sb_by >= (_oy - 1) && _sb_by <= _oy) {
      return true;
    }
  }
  return false;
}

function _sb_buildOutpostApproachRamps(_sb_lvl, _ox, _oy, _oz, _lane) {
  if (!_sb_lvl) return;
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _ln = String(_lane || "");
  if (_ln === "center") {
    let _diagDirs = [
      { dx: -1, dz: -1 },
      { dx: 1, dz: 1 }
    ];
    for (let _di = 0; _di < _diagDirs.length; _di++) {
      let _d = _diagDirs[_di];
      let _curY = _oy;
      for (let _dist = 12; _dist <= 18; _dist++) {
        let _cx = _ox + _d.dx * _dist;
        let _cz = _oz + _d.dz * _dist;
        let _gy = _sb_findNaturalSurfaceY(_sb_lvl, _cx, _cz, _curY);
        if (isNaN(_gy) || _gy < 40) _gy = _curY;
        let _prevY = _curY;
        if (_dist >= 14 && (_dist % 2 === 0)) {
          if (_gy > _curY) _curY++;
          else if (_gy < _curY) _curY--;
        }
        _curY = Math.max(_prevY - 1, Math.min(_prevY + 1, Math.max(52, Math.min(142, _curY))));
        for (let _w = -2; _w <= 2; _w++) {
          let _tx = _cx + _w;
          let _tz = _cz - _w;
          let _isEdgeD = (Math.abs(_w) === 2);
          _sb_fillFoundationSkirt(_sb_lvl, _tx, _curY, _tz, _isEdgeD);
          _sb_safeSetBlock(_sb_lvl, _tx, _curY - 1, _tz, _isEdgeD ? "minecraft:polished_deepslate" : "minecraft:gray_concrete", "minecraft:polished_deepslate");
          _sb_clearColumnAir(_sb_lvl, _tx, _tz, _curY, _curY + 6, _mp);
        }
      }
    }
    return;
  }
  let _dirs = (_ln === "east" || _ln === "west")
    ? [
        { dx: 1, dz: 0,  face: "east",  px: 0, pz: 1 },
        { dx: -1, dz: 0, face: "west",  px: 0, pz: 1 }
      ]
    : ((_ln === "north" || _ln === "south")
      ? [
          { dx: 0, dz: -1, face: "north", px: 1, pz: 0 },
          { dx: 0, dz: 1,  face: "south", px: 1, pz: 0 }
        ]
      : [
          { dx: 0, dz: -1, face: "north", px: 1, pz: 0 },
          { dx: 0, dz: 1,  face: "south", px: 1, pz: 0 },
          { dx: 1, dz: 0,  face: "east",  px: 0, pz: 1 },
          { dx: -1, dz: 0, face: "west",  px: 0, pz: 1 }
        ]);

  for (let _di = 0; _di < _dirs.length; _di++) {
    let _d = _dirs[_di];
    let _curY = _oy;
    let _prevCurY = _oy;
    for (let _dist = 12; _dist <= 19; _dist++) {
      let _cx = _ox + _d.dx * _dist;
      let _cz = _oz + _d.dz * _dist;
      let _gy = _sb_findNaturalSurfaceY(_sb_lvl, _cx, _cz, _curY);
      if (isNaN(_gy) || _gy < 40) _gy = _curY;
      _prevCurY = _curY;
      if (_dist >= 14 && (_dist % 2 === 0)) {
        if (_gy > _curY) _curY++;
        else if (_gy < _curY) _curY--;
      }
      _curY = Math.max(_prevCurY - 1, Math.min(_prevCurY + 1, Math.max(52, Math.min(142, _curY))));
      let _steppedDown = (_curY < _prevCurY);
      let _steppedUp = (_curY > _prevCurY);

      if (_steppedUp) {
        let _pxPrev = _ox + _d.dx * (_dist - 1);
        let _pzPrev = _oz + _d.dz * (_dist - 1);
        for (let _ws = -2; _ws <= 2; _ws++) {
          let _sx = _pxPrev + _d.px * _ws;
          let _sz = _pzPrev + _d.pz * _ws;
          try { _sb_lvl.getBlock(_sx, _prevCurY, _sz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eSlbU) {}
          _sb_clearColumnAir(_sb_lvl, _sx, _sz, _prevCurY + 1, _prevCurY + 6, _mp);
        }
      }

      for (let _w = -2; _w <= 2; _w++) {
        let _tx = _cx + _d.px * _w;
        let _tz = _cz + _d.pz * _w;
        let _isEdgeR = (Math.abs(_w) === 2);
        _sb_fillFoundationSkirt(_sb_lvl, _tx, _curY, _tz, _isEdgeR);
        _sb_safeSetBlock(
          _sb_lvl,
          _tx,
          _curY - 1,
          _tz,
          _isEdgeR ? "minecraft:polished_deepslate" : ((_w === 0 && _dist % 2 === 0) ? "factory_blocks:hazard" : "minecraft:gray_concrete"),
          "minecraft:polished_deepslate"
        );
        if (_steppedDown) {
          try { _sb_lvl.getBlock(_tx, _curY, _tz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eSlb) {}
        }
        let _airLo = _steppedDown ? (_curY + 1) : _curY;
        _sb_clearColumnAir(_sb_lvl, _tx, _tz, _airLo, _curY + 6, _mp);
      }
    }

    // If outer tip at dist=19 is still >= 2 blocks above surrounding ground, mount exterior ladders
    let _tipX = _ox + _d.dx * 19;
    let _tipZ = _oz + _d.dz * 19;
    let _outX = _tipX + _d.dx;
    let _outZ = _tipZ + _d.dz;
    let _outGy = _sb_findNaturalSurfaceY(_sb_lvl, _outX, _outZ, _curY);
    if (!isNaN(_outGy) && (_curY - _outGy) >= 2) {
      let _loY = Math.max(48, _outGy);
      for (let _ly = _loY; _ly < _curY; _ly++) {
        try {
          _sb_safeSetBlock(_sb_lvl, _tipX, _ly, _tipZ, "minecraft:deepslate_bricks", "minecraft:stone_bricks");
          _sb_lvl.getBlock(_outX, _ly, _outZ).set("minecraft:ladder", { facing: _d.face });
        } catch (_eLadT) {}
      }
    }

    // Exterior tactical ladders flanking the outpost perimeter wall at r=12 (offset +-4)
    let _flanks = [-4, 4];
    for (let _fi = 0; _fi < _flanks.length; _fi++) {
      let _fo = _flanks[_fi];
      let _wx = _ox + _d.dx * 11 + _d.px * _fo;
      let _wz = _oz + _d.dz * 11 + _d.pz * _fo;
      let _lx = _ox + _d.dx * 12 + _d.px * _fo;
      let _lz = _oz + _d.dz * 12 + _d.pz * _fo;
      let _lGy = _sb_findNaturalSurfaceY(_sb_lvl, _lx, _lz, _oy);
      if (!isNaN(_lGy) && (_oy - _lGy) >= 2 && (_oy - _lGy) <= 14) {
        let _startY = Math.max(48, _lGy);
        for (let _ly = _startY; _ly <= _oy + 1; _ly++) {
          try {
            _sb_safeSetBlock(_sb_lvl, _wx, _ly, _wz, "minecraft:polished_deepslate", "minecraft:stone_bricks");
            _sb_lvl.getBlock(_lx, _ly, _lz).set("minecraft:ladder", { facing: _d.face });
          } catch (_eLadW) {}
        }
      } else if (!isNaN(_lGy) && (_lGy - _oy) >= 2) {
        // Clear overhanging dirt right outside wall shoulder so players aren't boxed in
        _sb_clearColumnAir(_sb_lvl, _lx, _lz, _oy, _oy + 6, _mp);
      }
    }
  }
}

function _sb_tickOutpostGradualRepair(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_playersInZone, _sb_maxBlocks) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_op) return { repaired: 0, remaining: 0 };
  let _ox = _sb_op.x;
  let _oz = _sb_op.z;
  let _oy = _sb_oy;
  let _isF = (_sb_op.owner === "friendly");
  let _tier = Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  let _cap = Math.max(1, Number(_sb_maxBlocks || 4));
  let _wallBlk = (_tier >= 4)
    ? "securitycraft:reinforced_deepslate_bricks"
    : (_tier === 3 ? "minecraft:deepslate_bricks" : (_isF ? "fcp:hesco_sand" : "fcp:hesco_dirt"));
  let _wallFb = (_tier >= 3) ? "minecraft:deepslate_bricks" : "minecraft:polished_deepslate";
  let _capBlk = (_tier >= 5) ? "oritech:carbon_plating_slab" : "superbwarfare:sandbag";

  let _queue = [];
  // 1. Core pillar & sub-pillar support
  _queue.push({ x: _ox, y: _oy - 2, z: _oz, pref: "minecraft:deepslate_bricks", fb: "minecraft:stone_bricks" });
  _queue.push({ x: _ox, y: _oy - 1, z: _oz, pref: "minecraft:gray_concrete", fb: "minecraft:polished_deepslate" });
  _queue.push({ x: _ox, y: _oy, z: _oz, pref: _isF ? "minecraft:iron_block" : "minecraft:crying_obsidian", fb: "minecraft:iron_block" });
  _queue.push({ x: _ox, y: _oy + 1, z: _oz, pref: _isF ? "minecraft:emerald_block" : "minecraft:redstone_block", fb: "minecraft:emerald_block" });

  // 2. Deck floor (-11..11) & sub-floor support against craters
  for (let _dx = -11; _dx <= 11; _dx++) {
    for (let _dz = -11; _dz <= 11; _dz++) {
      let _wx = _ox + _dx;
      let _wz = _oz + _dz;
      let _flBlk = _sb_isOutpostRoadGap(_dx, _dz, _sb_op.lane) ? "minecraft:gray_concrete" : "minecraft:polished_deepslate";
      _queue.push({ x: _wx, y: _oy - 2, z: _wz, pref: "minecraft:deepslate_bricks", fb: "minecraft:cobblestone" });
      _queue.push({ x: _wx, y: _oy - 1, z: _wz, pref: _flBlk, fb: "minecraft:polished_deepslate" });
    }
  }

  // 3. Perimeter walls (r === 11) with road entrance gaps kept open
  for (let _dx = -11; _dx <= 11; _dx++) {
    for (let _dz = -11; _dz <= 11; _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_r === 11 && !_sb_isOutpostRoadGap(_dx, _dz, _sb_op.lane)) {
        let _wx = _ox + _dx;
        let _wz = _oz + _dz;
        _queue.push({ x: _wx, y: _oy, z: _wz, pref: _wallBlk, fb: _wallFb });
        if (_tier >= 4 || ((_dx + _dz) % 2 === 0)) {
          _queue.push({ x: _wx, y: _oy + 1, z: _wz, pref: (_tier >= 4 && ((_dx + _dz) % 2 !== 0)) ? _wallBlk : _capBlk, fb: "minecraft:deepslate_brick_slab" });
        }
      }
    }
  }

  // 4. Signal tower (-7..-6, -7..-6)
  let _towerTop = 7 + _tier;
  for (let _px = -7; _px <= -6; _px++) {
    for (let _pz = -7; _pz <= -6; _pz++) {
      for (let _py = 0; _py <= _towerTop; _py++) {
        let _tb = "superbwarfare:steel_block";
        if (_py === _towerTop - 1) _tb = _isF ? "minecraft:emerald_block" : "minecraft:redstone_block";
        else if (_py === _towerTop) _tb = _isF ? "minecraft:sea_lantern" : "minecraft:shroomlight";
        _queue.push({ x: _ox + _px, y: _oy + _py, z: _oz + _pz, pref: _tb, fb: "minecraft:iron_block" });
      }
    }
  }

  let _repaired = 0;
  let _remaining = 0;
  let _lastRep = null;
  for (let _qi = 0; _qi < _queue.length; _qi++) {
    let _it = _queue[_qi];
    let _curId = String(_sb_lvl.getBlock(_it.x, _it.y, _it.z).id);
    if (_curId === "minecraft:air" || _curId === "minecraft:cave_air" || _curId === "minecraft:water" || _curId === "minecraft:fire") {
      if (_repaired < _cap) {
        _sb_safeSetBlock(_sb_lvl, _it.x, _it.y, _it.z, _it.pref, _it.fb);
        _repaired++;
        _lastRep = _it;
      } else {
        _remaining++;
      }
    }
  }

  if (_repaired > 0 && _lastRep) {
    _sb_srv.runCommandSilent("particle minecraft:happy_villager " + (_lastRep.x + 0.5) + " " + (_lastRep.y + 1.1) + " " + (_lastRep.z + 0.5) + " 0.8 0.4 0.8 0.04 10");
    _sb_srv.runCommandSilent("playsound minecraft:block.deepslate_bricks.place block @a " + _lastRep.x + " " + _lastRep.y + " " + _lastRep.z + " 0.7 1.15");
    if (_sb_playersInZone && _sb_playersInZone.length > 0) {
      let _CompR = _sb_cls("net.minecraft.network.chat.Component");
      let _msgR = (_remaining > 0)
        ? ("§a[哨站自動修復中 " + _sb_op.code + "] §f已修補 §e+" + _repaired + " 格§7（剩餘破損 " + _remaining + " 格）")
        : ("§a✔ [哨站結構修復完畢 " + _sb_op.code + "] §f已補齊最後 §e" + _repaired + " 格§f受損方塊！");
      for (let _pi = 0; _pi < _sb_playersInZone.length; _pi++) {
        let _plR = _sb_playersInZone[_pi];
        if (_plR && typeof _plR.displayClientMessage === "function") {
          try { _plR.displayClientMessage(_CompR.literal(_msgR), true); } catch (_eMsgR) {}
        }
      }
    }
  }
  return { repaired: _repaired, remaining: _remaining };
}

function _sb_isOutpostCoreBlock(_sb_p, _sb_bx, _sb_by, _sb_bz) {
  if (!_sb_p) return null;
  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  for (let _oi = 0; _oi < _ops.length; _oi++) {
    let _op = _ops[_oi];
    if (!_sb_p.getBoolean("sb_wf_built_" + _op.idx)) continue;
    let _oy = _sb_p.getInt("sb_wf_y_" + _op.idx);
    if (_sb_bx === _op.x && _sb_bz === _op.z && (_sb_by === _oy || _sb_by === _oy + 1)) {
      return _op;
    }
  }
  return null;
}

function _sb_getTroopLevel(_sb_p) {
  if (!_sb_p) return 1;
  return Math.max(1, Math.min(5, Math.max(Number(_sb_p.getInt("sb_wall_lv") || 1), Number(_sb_p.getInt("sb_army_lv") || 1))));
}

function _sb_getOutpostStrengthFactor(_sb_p, _sb_op, _sb_dayNum) {
  let _diff = _sb_p ? String(_sb_p.getString("sb_difficulty") || "standard") : "standard";
  let _cd = _sb_getWarfrontConfig(_diff).citadelDist;
  let _maxDist = Math.max(400, _cd * 1.414);
  let _dist = _sb_op ? Number(_sb_op.dist || 0) : 0;
  let _progress = Math.max(0.0, Math.min(1.0, _dist / _maxDist));
  let _pastHalf = (_progress > 0.50);
  let _distMult = _pastHalf
    ? (1.15 + Math.pow((_progress - 0.50) * 2.0, 1.25) * 1.45)
    : (0.65 + _progress * 0.60);
  let _dayMult = 1.0 + Math.min(1.80, Math.max(0, Number(_sb_dayNum || 1) - 1) * 0.045);
  return {
    progress: _progress,
    pastHalf: _pastHalf,
    distMult: _distMult,
    dayMult: _dayMult,
    total: _distMult * _dayMult
  };
}

function _sb_equipFriendlySoldier(_sb_ent, _sb_tlv, _sb_ownerUuid) {
  let _lv = Math.max(1, Math.min(5, Number(_sb_tlv || 1)));
  let _sb_attrCls = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
  let _sb_EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
  let _sb_Optional = _sb_cls("java.util.Optional");
  let _sb_type = String(_sb_ent.type || "");
  if (_sb_type === "minecraft:iron_golem") {
    let _gHp = (_lv >= 5) ? 350.0 : ((_lv >= 4) ? 280.0 : 220.0);
    try { _sb_ent.setPlayerCreated(true); } catch (_ePcG) {}
    try {
      let _hpG = _sb_ent.getAttribute(_sb_attrCls.MAX_HEALTH);
      if (_hpG) _hpG.setBaseValue(_gHp);
      _sb_ent.setHealth(_gHp);
    } catch (_eHpG) {}
    return;
  }

  let _hpTbl = [40.0, 55.0, 75.0, 100.0, 135.0];
  let _hp = _hpTbl[_lv - 1];
  try {
    let _hpA = _sb_ent.getAttribute(_sb_attrCls.MAX_HEALTH);
    if (_hpA) _hpA.setBaseValue(_hp);
    _sb_ent.setHealth(_hp);
  } catch (_eHp) {}

  try {
    if (typeof _sb_ent.setIsOwned === "function") _sb_ent.setIsOwned(true);
    if (typeof _sb_ent.setOwnerUUID === "function" && _sb_ownerUuid) _sb_ent.setOwnerUUID(_sb_Optional.of(_sb_ownerUuid));
    if (typeof _sb_ent.setAggroState === "function") _sb_ent.setAggroState(1);
    if (typeof _sb_ent.setHunger === "function") _sb_ent.setHunger(100.0);
    if (typeof _sb_ent.setListen === "function") _sb_ent.setListen(true);
  } catch (_eRec) {}

  let _setSlotSafe = function (_slot, _id, _fallback) {
    try {
      _sb_ent.setItemSlot(_slot, Item.of(_id));
    } catch (_eS1) {
      if (_fallback) {
        try { _sb_ent.setItemSlot(_slot, Item.of(_fallback)); } catch (_eS2) {}
      }
    }
  };

  if (_lv === 1) {
    _setSlotSafe(_sb_EqSlot.HEAD, "minecraft:iron_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "minecraft:chainmail_chestplate", "minecraft:iron_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "minecraft:chainmail_leggings", "minecraft:iron_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "minecraft:iron_boots");
  } else if (_lv === 2) {
    _setSlotSafe(_sb_EqSlot.HEAD, "superbwarfare:us_helmet_pasgt", "minecraft:iron_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "superbwarfare:us_chest_iotv", "minecraft:iron_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "minecraft:iron_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "minecraft:iron_boots");
  } else if (_lv === 3) {
    _setSlotSafe(_sb_EqSlot.HEAD, "superbwarfare:us_helmet_pasgt", "minecraft:diamond_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "minecraft:diamond_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "minecraft:diamond_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "minecraft:diamond_boots");
  } else if (_lv === 4) {
    _setSlotSafe(_sb_EqSlot.HEAD, "oritech:exo_helmet", "minecraft:diamond_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "oritech:exo_chestplate", "minecraft:diamond_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "oritech:exo_leggings", "minecraft:diamond_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "oritech:exo_boots", "minecraft:diamond_boots");
  } else {
    _setSlotSafe(_sb_EqSlot.HEAD, "minecraft:netherite_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "minecraft:netherite_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "minecraft:netherite_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "minecraft:netherite_boots");
  }

  let _swordId = (_lv >= 5) ? "minecraft:netherite_sword" : ((_lv >= 3) ? "minecraft:diamond_sword" : "minecraft:iron_sword");
  if (_sb_type === "recruits:crossbowman") {
    _setSlotSafe(_sb_EqSlot.MAINHAND, "minecraft:crossbow");
    try { _sb_ent.getInventory().addItem(Item.of("minecraft:arrow", 64)); } catch (_eAr1) {}
  } else if (_sb_type === "recruits:bowman") {
    _setSlotSafe(_sb_EqSlot.MAINHAND, (_lv >= 2) ? "minecraft:crossbow" : "minecraft:bow");
    try { _sb_ent.getInventory().addItem(Item.of("minecraft:arrow", 64)); } catch (_eAr2) {}
  } else if (_sb_type === "recruits:recruit_shieldman") {
    _setSlotSafe(_sb_EqSlot.MAINHAND, _swordId);
    _setSlotSafe(_sb_EqSlot.OFFHAND, "minecraft:shield");
  } else {
    _setSlotSafe(_sb_EqSlot.MAINHAND, _swordId);
  }
}

function _sb_getPersonalGuardTiers(_sb_pl) {
  if (!_sb_pl || !_sb_pl.persistentData) return { armorLv: 1, weaponLv: 1 };
  let _a = Number(_sb_pl.persistentData.getInt("sb_pg_armor_lv") || 1);
  let _w = Number(_sb_pl.persistentData.getInt("sb_pg_weapon_lv") || 1);
  if (_a < 1) _a = 1;
  if (_a > 5) _a = 5;
  if (_w < 1) _w = 1;
  if (_w > 5) _w = 5;
  return { armorLv: _a, weaponLv: _w };
}

function _sb_getPersonalGuardUpgradeSpec(_sb_track, _sb_curLv) {
  let _lv = Math.max(1, Number(_sb_curLv || 1));
  if (_lv >= 5) return null;
  if (_sb_track === "armor") {
    return ({
      1: { nextLv: 2, coin: "lightmanscurrency:coin_iron", cnt: 3, rTag: "sb_refund_iron", mat: "minecraft:iron_ingot", matCnt: 8, matLabel: "鐵錠×8", item: "minecraft:iron_chestplate", desc: "輕裝鎖鏈甲 (36HP)" },
      2: { nextLv: 3, coin: "lightmanscurrency:coin_iron", cnt: 5, rTag: "sb_refund_iron", mat: "minecraft:iron_ingot", matCnt: 16, matLabel: "鐵錠×16", item: "minecraft:iron_chestplate", desc: "PASGT+IOTV防彈甲 (56HP)" },
      3: { nextLv: 4, coin: "lightmanscurrency:coin_iron", cnt: 8, rTag: "sb_refund_iron", mat: "oritech:nickel_ingot", matCnt: 8, matLabel: "鎳錠×8", item: "minecraft:diamond_chestplate", desc: "Oritech動力外骨骼 (82HP)" },
      4: { nextLv: 5, coin: "lightmanscurrency:coin_gold", cnt: 1, rTag: "sb_refund_gold", mat: "oritech:platinum_ingot", matCnt: 8, matLabel: "鉑錠×8", item: "minecraft:netherite_chestplate", desc: "地獄合金重裝甲 (115HP)" }
    })[_lv] || null;
  }
  return ({
    1: { nextLv: 2, coin: "lightmanscurrency:coin_iron", cnt: 3, rTag: "sb_refund_iron", mat: "minecraft:iron_ingot", matCnt: 8, matLabel: "鐵錠×8", item: "minecraft:stone_sword", desc: "制式石劍 / 強化弓弩" },
    2: { nextLv: 3, coin: "lightmanscurrency:coin_iron", cnt: 5, rTag: "sb_refund_iron", mat: "minecraft:iron_ingot", matCnt: 16, matLabel: "鐵錠×16", item: "minecraft:iron_sword", desc: "精銳鐵劍 / 速射連弩" },
    3: { nextLv: 4, coin: "lightmanscurrency:coin_iron", cnt: 8, rTag: "sb_refund_iron", mat: "minecraft:diamond", matCnt: 6, matLabel: "鑽石×6", item: "minecraft:diamond_sword", desc: "鑽石軍武 / 高能穿甲弩" },
    4: { nextLv: 5, coin: "lightmanscurrency:coin_gold", cnt: 1, rTag: "sb_refund_gold", mat: "oritech:platinum_ingot", matCnt: 8, matLabel: "鉑錠×8", item: "minecraft:netherite_sword", desc: "地獄合金神兵 / 終極連弩" }
  })[_lv] || null;
}

function _sb_resolveHiredRoleFromEntity(_sb_ent) {
  try {
    if (_sb_ent && _sb_ent.tags) {
      if (_sb_ent.tags.contains("sb_hired_type_shieldman")) return "shieldman";
      if (_sb_ent.tags.contains("sb_hired_type_crossbowman")) return "crossbowman";
      if (_sb_ent.tags.contains("sb_hired_type_bowman")) return "bowman";
    }
  } catch (_eT) {}
  let _t = String(_sb_ent ? (_sb_ent.type || "") : "");
  if (_t === "recruits:recruit_shieldman") return "shieldman";
  if (_t === "recruits:crossbowman") return "crossbowman";
  if (_t === "recruits:bowman") return "bowman";
  return "shieldman";
}

function _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl) {
  let _counts = { shieldman: 0, crossbowman: 0, bowman: 0 };
  let _alive = [];
  if (!_sb_pl || !_sb_overworld) return { list: _alive, counts: _counts, total: 0 };
  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _ownerKey = String(_sb_pl.uuid).replace(/-/g, "");
  let _roles = ["shieldman", "crossbowman", "bowman"];
  let _roleUuids = { shieldman: [], crossbowman: [], bowman: [] };
  let _seen = {};
  let _srvData = _sb_srv ? _sb_srv.persistentData : null;
  let _loadedByUuid = {};
  let _foundOwned = [];

  try {
    if (typeof _sb_overworld.getAllEntities === "function") {
      let _allIt = _sb_overworld.getAllEntities().iterator();
      while (_allIt.hasNext()) {
        let _ae = _allIt.next();
        if (!_ae) continue;
        let _au = String(_ae.uuid || "");
        if (_au) _loadedByUuid[_au] = _ae;
        if (_ae.isAlive() && _ae.tags && _ae.tags.contains("sb_hired_guard") && _ae.tags.contains("sb_hired_owner_" + _ownerKey)) {
          _foundOwned.push(_ae);
        }
      }
    }
  } catch (_eAll) {}

  try {
    let _cx = _srvData ? _srvData.getInt("sb_core_x") : Math.floor(Number(_sb_pl.x));
    let _cy = _srvData ? _srvData.getInt("sb_core_y") : Math.floor(Number(_sb_pl.y));
    let _cz = _srvData ? _srvData.getInt("sb_core_z") : Math.floor(Number(_sb_pl.z));
    let _boxes = [
      new _AABB(_cx - 96, _cy - 24, _cz - 96, _cx + 96, _cy + 40, _cz + 96),
      new _AABB(Number(_sb_pl.x) - 64, Number(_sb_pl.y) - 24, Number(_sb_pl.z) - 64, Number(_sb_pl.x) + 64, Number(_sb_pl.y) + 32, Number(_sb_pl.z) + 64)
    ];
    for (let _bi = 0; _bi < _boxes.length; _bi++) {
      let _ents = _sb_overworld.getEntitiesWithin(_boxes[_bi]);
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e) continue;
        let _eu = String(_e.uuid || "");
        if (_eu && !_loadedByUuid[_eu]) _loadedByUuid[_eu] = _e;
        if (_e.isAlive() && _e.tags && _e.tags.contains("sb_hired_guard") && _e.tags.contains("sb_hired_owner_" + _ownerKey)) {
          _foundOwned.push(_e);
        }
      }
    }
  } catch (_eScan) {}

  for (let _ri = 0; _ri < _roles.length; _ri++) {
    let _role = _roles[_ri];
    let _csv = String(_sb_pl.persistentData.getString("sb_hired_uuids_" + _role) || "");
    if (!_csv) continue;
    let _parts = _csv.split(",");
    for (let _pi = 0; _pi < _parts.length; _pi++) {
      let _uStr = String(_parts[_pi] || "").trim();
      if (!_uStr || _seen[_uStr]) continue;
      let _uNoDash = _uStr.replace(/-/g, "");
      if (_srvData && _srvData.getBoolean("sb_hired_dead_" + _uNoDash)) continue;
      let _ent = _loadedByUuid[_uStr] || null;
      if (_ent) {
        if (!_ent.isAlive()) continue;
        _seen[_uStr] = true;
        _roleUuids[_role].push(_uStr);
        _counts[_role]++;
        _alive.push(_ent);
      } else {
        // Guard is currently in an unloaded chunk; keep reservation toward cap
        _seen[_uStr] = true;
        _roleUuids[_role].push(_uStr);
        _counts[_role]++;
      }
    }
  }

  for (let _fi = 0; _fi < _foundOwned.length; _fi++) {
    let _fe = _foundOwned[_fi];
    let _fu = String(_fe.uuid || "");
    if (!_fu || _seen[_fu]) continue;
    let _frole = _sb_resolveHiredRoleFromEntity(_fe);
    _seen[_fu] = true;
    _roleUuids[_frole].push(_fu);
    _counts[_frole]++;
    _alive.push(_fe);
  }

  for (let _ri2 = 0; _ri2 < _roles.length; _ri2++) {
    let _r2 = _roles[_ri2];
    _sb_pl.persistentData.putString("sb_hired_uuids_" + _r2, _roleUuids[_r2].join(","));
  }
  return {
    list: _alive,
    counts: _counts,
    total: _counts.shieldman + _counts.crossbowman + _counts.bowman
  };
}

function _sb_makeEnchantedItem(_sb_srv, _sb_id, _sb_enchMap) {
  let _base = Item.of(_sb_id);
  if (!_sb_enchMap || !_sb_srv) return _base;
  let _keys = Object.keys(_sb_enchMap);
  if (_keys.length === 0) return _base;
  try {
    let _TagParser = _sb_cls("net.minecraft.nbt.TagParser");
    let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
    let _lvParts = [];
    for (let _i = 0; _i < _keys.length; _i++) {
      let _k = _keys[_i];
      _lvParts.push('"' + _k + '":' + Number(_sb_enchMap[_k]));
    }
    let _snbt = '{id:"' + _sb_id + '",count:1,components:{"minecraft:enchantments":{levels:{' + _lvParts.join(",") + '}}}}';
    let _tag = _TagParser.parseTag(_snbt);
    let _parsed = _ItemStack.parseOptional(_sb_srv.registryAccess(), _tag);
    if (_parsed && !_parsed.isEmpty()) return _parsed;
  } catch (_eEnch) {}
  return _base;
}

function _sb_equipPersonalGuard(_sb_srv, _sb_ent, _sb_armorLv, _sb_weaponLv, _sb_ownerUuid, _sb_ownerName, _sb_role) {
  let _aLv = Math.max(1, Math.min(5, Number(_sb_armorLv || 1)));
  let _wLv = Math.max(1, Math.min(5, Number(_sb_weaponLv || 1)));
  let _attrCls = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
  let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
  let _Optional = _sb_cls("java.util.Optional");
  let _UUID = _sb_cls("java.util.UUID");
  let _role = _sb_role || _sb_resolveHiredRoleFromEntity(_sb_ent);

  let _hpTbl = [22.0, 36.0, 56.0, 82.0, 115.0];
  let _hp = _hpTbl[_aLv - 1];
  try {
    let _hpA = _sb_ent.getAttribute(_attrCls.MAX_HEALTH);
    if (_hpA) _hpA.setBaseValue(_hp);
    _sb_ent.setHealth(_hp);
  } catch (_eHp) {}
  try {
    let _atkTbl = [3.0, 5.0, 7.5, 10.5, 14.0];
    let _atkA = _sb_ent.getAttribute(_attrCls.ATTACK_DAMAGE);
    if (_atkA) _atkA.setBaseValue(_atkTbl[_wLv - 1]);
  } catch (_eAtk) {}

  try {
    let _uuidObj = (typeof _sb_ownerUuid === "string") ? _UUID.fromString(_sb_ownerUuid) : _sb_ownerUuid;
    if (typeof _sb_ent.setIsOwned === "function") _sb_ent.setIsOwned(true);
    if (typeof _sb_ent.setOwnerUUID === "function" && _uuidObj) _sb_ent.setOwnerUUID(_Optional.of(_uuidObj));
    if (typeof _sb_ent.setAggroState === "function") _sb_ent.setAggroState(1);
    if (typeof _sb_ent.setHunger === "function") _sb_ent.setHunger(100.0);
    if (typeof _sb_ent.setListen === "function") _sb_ent.setListen(true);
  } catch (_eRec) {}

  let _setSlot = function (_slot, _id, _fallback, _ench) {
    if (_id === "minecraft:air") {
      try { _sb_ent.setItemSlot(_slot, Item.of("minecraft:air")); } catch (_eAir) {}
      return;
    }
    try {
      let _st = _ench ? _sb_makeEnchantedItem(_sb_srv, _id, _ench) : Item.of(_id);
      _sb_ent.setItemSlot(_slot, _st);
    } catch (_eS1) {
      if (_fallback) {
        try { _sb_ent.setItemSlot(_slot, Item.of(_fallback)); } catch (_eS2) {}
      }
    }
  };

  if (_aLv === 1) {
    _setSlot(_EqSlot.HEAD, "minecraft:leather_helmet");
    _setSlot(_EqSlot.CHEST, "minecraft:leather_chestplate");
    _setSlot(_EqSlot.LEGS, "minecraft:air");
    _setSlot(_EqSlot.FEET, "minecraft:air");
  } else if (_aLv === 2) {
    _setSlot(_EqSlot.HEAD, "minecraft:iron_helmet");
    _setSlot(_EqSlot.CHEST, "minecraft:chainmail_chestplate", "minecraft:iron_chestplate");
    _setSlot(_EqSlot.LEGS, "minecraft:chainmail_leggings", "minecraft:iron_leggings");
    _setSlot(_EqSlot.FEET, "minecraft:leather_boots");
  } else if (_aLv === 3) {
    _setSlot(_EqSlot.HEAD, "superbwarfare:us_helmet_pasgt", "minecraft:iron_helmet");
    _setSlot(_EqSlot.CHEST, "superbwarfare:us_chest_iotv", "minecraft:iron_chestplate");
    _setSlot(_EqSlot.LEGS, "minecraft:iron_leggings");
    _setSlot(_EqSlot.FEET, "minecraft:iron_boots");
  } else if (_aLv === 4) {
    _setSlot(_EqSlot.HEAD, "oritech:exo_helmet", "minecraft:diamond_helmet");
    _setSlot(_EqSlot.CHEST, "oritech:exo_chestplate", "minecraft:diamond_chestplate");
    _setSlot(_EqSlot.LEGS, "oritech:exo_leggings", "minecraft:diamond_leggings");
    _setSlot(_EqSlot.FEET, "oritech:exo_boots", "minecraft:diamond_boots");
  } else {
    _setSlot(_EqSlot.HEAD, "minecraft:netherite_helmet", null, { "minecraft:protection": 2 });
    _setSlot(_EqSlot.CHEST, "minecraft:netherite_chestplate", null, { "minecraft:protection": 2 });
    _setSlot(_EqSlot.LEGS, "minecraft:netherite_leggings", null, { "minecraft:protection": 2 });
    _setSlot(_EqSlot.FEET, "minecraft:netherite_boots", null, { "minecraft:protection": 2 });
  }

  if (_role === "shieldman") {
    let _swordTbl = [
      { id: "minecraft:wooden_sword", ench: null },
      { id: "minecraft:stone_sword", ench: null },
      { id: "minecraft:iron_sword", ench: { "minecraft:sharpness": 1 } },
      { id: "minecraft:diamond_sword", ench: { "minecraft:sharpness": 2 } },
      { id: "minecraft:netherite_sword", ench: { "minecraft:sharpness": 4 } }
    ];
    let _sw = _swordTbl[_wLv - 1];
    _setSlot(_EqSlot.MAINHAND, _sw.id, null, _sw.ench);
    _setSlot(_EqSlot.OFFHAND, "minecraft:shield");
  } else if (_role === "crossbowman") {
    let _cbEnchTbl = [
      null,
      { "minecraft:quick_charge": 1 },
      { "minecraft:quick_charge": 2, "minecraft:piercing": 1 },
      { "minecraft:quick_charge": 2, "minecraft:piercing": 2, "minecraft:multishot": 1 },
      { "minecraft:quick_charge": 3, "minecraft:piercing": 4 }
    ];
    _setSlot(_EqSlot.MAINHAND, "minecraft:crossbow", null, _cbEnchTbl[_wLv - 1]);
    _setSlot(_EqSlot.OFFHAND, "minecraft:air");
    try {
      let _invC = _sb_ent.getInventory();
      if (_invC && _invC.countItem(Item.of("minecraft:arrow").item) < 32) {
        _invC.addItem(Item.of("minecraft:arrow", 64));
      }
    } catch (_eArC) {}
  } else {
    let _bwEnchTbl = [
      null,
      { "minecraft:power": 1 },
      { "minecraft:power": 2 },
      { "minecraft:power": 3, "minecraft:punch": 1 },
      { "minecraft:power": 5, "minecraft:flame": 1 }
    ];
    _setSlot(_EqSlot.MAINHAND, "minecraft:bow", null, _bwEnchTbl[_wLv - 1]);
    _setSlot(_EqSlot.OFFHAND, "minecraft:air");
    try {
      let _invB = _sb_ent.getInventory();
      if (_invB && _invB.countItem(Item.of("minecraft:arrow").item) < 32) {
        _invB.addItem(Item.of("minecraft:arrow", 64));
      }
    } catch (_eArB) {}
  }

  let _isRookie = (_aLv === 1 && _wLv === 1);
  let _color = (_role === "shieldman") ? "§b" : ((_role === "crossbowman") ? "§a" : "§e");
  let _rLabel = (_role === "shieldman")
    ? (_isRookie ? "菜兵盾衛" : "盾衛兵")
    : ((_role === "crossbowman") ? (_isRookie ? "菜兵連弩" : "連弩手") : (_isRookie ? "菜兵弓手" : "弓箭手"));
  let _ownerTxt = _sb_ownerName || "指揮官";
  let _fullName = _color + "[" + _ownerTxt + " 護衛] " + _rLabel + " §7(防" + _aLv + "/武" + _wLv + ")";
  try {
    _sb_ent.setCustomName(Component.literal(_fullName));
    _sb_ent.setCustomNameVisible(true);
  } catch (_eNm) {}
}

function _sb_equipDefaultMobWeapon(_sb_ent) {
  if (!_sb_ent) return;
  try {
    let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
    let _mh = _sb_ent.getItemBySlot(_EqSlot.MAINHAND);
    if (_mh && !_mh.isEmpty()) return;
    let _tid = String(_sb_ent.type || "");
    if (_tid === "minecraft:skeleton") {
      _sb_ent.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:bow"));
    } else if (_tid === "minecraft:pillager") {
      _sb_ent.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:crossbow"));
    } else if (_tid === "minecraft:vindicator") {
      _sb_ent.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:iron_axe"));
    }
  } catch (_eWepDef) {}
}

function _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _sb_typeId, _sb_x, _sb_y, _sb_z, _sb_isFriendly, _sb_name, _sb_lane, _sb_p, _sb_strFactor) {
  try {
    let _e = _sb_lvl.createEntity(_sb_typeId);
    if (!_e) return null;
    _e.setPosition(_sb_x + 0.5, _sb_y, _sb_z + 0.5);
    _e.addTag(_sb_isFriendly ? "sb_lane_friendly" : "sb_lane_enemy");
    if (_sb_lane) _e.addTag("sb_lane_id_" + _sb_lane);
    if (_sb_isFriendly && typeof _e.setPersistenceRequired === "function") _e.setPersistenceRequired();
    if (_sb_name) {
      let _Comp = _sb_cls("net.minecraft.network.chat.Component");
      _e.setCustomName(_Comp.literal(_sb_name));
      _e.setCustomNameVisible(true);
    }
    if (_sb_isFriendly && String(_e.type || "") === "minecraft:iron_golem") {
      try { _e.setPlayerCreated(true); } catch (_ePcLane) {}
    }
    _e.spawn();
    if (_sb_isFriendly) {
      _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_e));
      let _tlv = _sb_p ? _sb_getTroopLevel(_sb_p) : 1;
      let _UUID = _sb_cls("java.util.UUID");
      let _owUuid = _UUID.fromString("00000000-0000-4000-8000-535441524641");
      try {
        if (_sb_srv.players && _sb_srv.players.size() > 0 && _sb_srv.players.get(0)) {
          _owUuid = _sb_srv.players.get(0).uuid;
        }
      } catch (_eOwL) {}
      _sb_equipFriendlySoldier(_e, _tlv, _owUuid);
    } else {
      _sb_equipDefaultMobWeapon(_e);
      try {
        let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
        let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
        _e.addEffect(new _MobEff(_MobEffs.FIRE_RESISTANCE, -1, 0, true, false));
      } catch (_eFrL) {}
      let _totF = _sb_strFactor ? Number(_sb_strFactor.total || 1.0) : 1.0;
      if (_totF > 1.05) {
        try {
          let _Attr = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
          let _hpA = _e.getAttribute(_Attr.MAX_HEALTH);
          if (_hpA) {
            let _nhp = Math.round(_hpA.getBaseValue() * Math.min(2.8, _totF));
            _hpA.setBaseValue(_nhp);
            _e.setHealth(_nhp);
          }
        } catch (_eHpL) {}
      }
      try {
        let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
        if (_sb_strFactor && _sb_strFactor.progress >= 0.75 && _totF >= 2.0) {
          _e.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:netherite_helmet"));
          _e.setItemSlot(_EqSlot.CHEST, Item.of("minecraft:diamond_chestplate"));
        } else if ((_sb_strFactor && _sb_strFactor.pastHalf) || _totF >= 1.45) {
          _e.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:diamond_helmet"));
        } else {
          _e.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:iron_helmet"));
        }
      } catch (_eHelm) {}
    }
    return _e;
  } catch (_eSlu) {
    return null;
  }
}

function _sb_removeOutpostCapBossbar(_sb_srv, _sb_idx) {
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _rl = _RL.parse("starfall:outpost_cap_" + _sb_idx);
    let _bar = _cbe.get(_rl);
    if (_bar) {
      _bar.removeAllPlayers();
      _bar.setVisible(false);
    }
  } catch (_eRcb) {}
}

function _sb_setOutpostCapBossbar(_sb_srv, _sb_op, _sb_pct, _sb_inZoneCnt, _sb_nearPls, _sb_contested) {
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _Comp = _sb_cls("net.minecraft.network.chat.Component");
    let _Color = _sb_cls("net.minecraft.world.BossEvent$BossBarColor");
    let _Overlay = _sb_cls("net.minecraft.world.BossEvent$BossBarOverlay");
    let _rl = _RL.parse("starfall:outpost_cap_" + _sb_op.idx);
    let _pct = Math.max(0, Math.min(100, Math.round(_sb_pct)));
    let _txt;
    if (_pct <= 0 && _sb_inZoneCnt <= 0) {
      _txt = "§c" + _sb_op.name + " §7| §e進入 18m 範圍駐守以奪取";
    } else if (_sb_contested) {
      _txt = "§6[激戰中 " + _sb_op.code + " Lv" + _sb_op.tier + "] §f進度 §e" + _pct + "% §7| §c守軍干擾減速中（清怪加速）";
    } else if (_sb_inZoneCnt > 0) {
      _txt = "§b[佔領中 " + _sb_op.code + " Lv" + _sb_op.tier + "] §f進度 §a" + _pct + "% §7| §e區內 " + _sb_inZoneCnt + " 人 (Lv" + _sb_op.tier + " 反擊警報)";
    } else {
      _txt = "§e[撤出衰減 " + _sb_op.code + " Lv" + _sb_op.tier + "] §f剩餘 §c" + _pct + "% §7| 回防區繼續奪取";
    }
    let _bar = _cbe.get(_rl);
    let _comp = _Comp.literal(_txt);
    if (!_bar) _bar = _cbe.create(_rl, _comp);
    else _bar.setName(_comp);
    _bar.setColor(_pct >= 75 ? _Color.GREEN : (_pct >= 34 ? _Color.YELLOW : _Color.RED));
    _bar.setOverlay(_Overlay.NOTCHED_10);
    _bar.setMax(100);
    _bar.setValue(_pct);
    _bar.setVisible(true);
    _bar.setPlayers(_sb_nearPls);
  } catch (_eScb) {}
}

function _sb_spawnOutpostCounterattack(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_pct, _sb_stage, _sb_targets) {
  let _tier = Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
  let _sf = _sb_getOutpostStrengthFactor(_sb_p, _sb_op, _dayNum);
  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _box = new _AABB(_sb_op.x - 32, _sb_oy - 16, _sb_op.z - 32, _sb_op.x + 32, _sb_oy + 28, _sb_op.z + 32);
  let _nearby = _sb_lvl.getEntitiesWithin(_box);
  let _defCnt = 0;
  for (let _ni = 0; _ni < _nearby.size(); _ni++) {
    let _ne = _nearby.get(_ni);
    if (_ne && _ne.isAlive() && _ne.tags && _ne.tags.contains("sb_cap_defender")) _defCnt++;
  }
  let _capMax = Math.min(44, Math.round((16 + _tier * 4) * Math.min(2.2, _sf.total)));
  if (_defCnt >= _capMax) return 0;

  let _scale = _sb_getPlayerMobScale(_sb_srv, _sb_p);
  let _baseTbl = [6, 8, 10, 12, 15];
  let _want = Math.min(_capMax - _defCnt, Math.max(4, Math.round(_baseTbl[_tier - 1] * Number(_scale.capMult || 1.0) * Math.min(2.0, _sf.total))));
  let _pools = {
    1: ["minecraft:zombie", "minecraft:skeleton"],
    2: ["minecraft:zombie", "minecraft:pillager", "minecraft:skeleton", "minecraft:creeper"],
    3: ["minecraft:vindicator", "minecraft:pillager", "minecraft:blaze", "minecraft:skeleton"],
    4: ["minecraft:vindicator", "minecraft:witch", "minecraft:blaze", "minecraft:pillager"],
    5: ["minecraft:vindicator", "minecraft:evoker", "minecraft:blaze", "minecraft:witch"]
  };
  let _pool = _pools[_tier] || _pools[1];
  let _hpMult = [1.0, 1.15, 1.35, 1.55, 1.80][_tier - 1] * Math.min(2.8, _sf.total);
  let _Comp = _sb_cls("net.minecraft.network.chat.Component");
  let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
  let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
  let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
  let _Attr = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");

  let _spawned = 0;
  let _spawnList = [];
  for (let _si = 0; _si < _want; _si++) {
    _spawnList.push({ id: _pool[_si % _pool.length], elite: false });
  }
  if (_sb_stage >= 2 && (_tier >= 4 || _sf.pastHalf)) {
    _spawnList.push({ id: "mutantmonsters:mutant_zombie", elite: true });
  }
  if (_sb_stage >= 2 && _tier >= 5) {
    _spawnList.push({ id: (_sb_stage >= 3 ? "mutantmonsters:mutant_skeleton" : "mutantmonsters:mutant_zombie"), elite: true });
  }

  for (let _i = 0; _i < _spawnList.length; _i++) {
    let _spec = _spawnList[_i];
    let _ang = (_i / Math.max(1, _spawnList.length)) * Math.PI * 2 + Math.random() * 0.5;
    let _dist = 18 + Math.random() * 6;
    let _sx = Math.round(_sb_op.x + Math.cos(_ang) * _dist);
    let _sz = Math.round(_sb_op.z + Math.sin(_ang) * _dist);
    let _sy = _sb_oy;
    try {
      let _candY = _sb_findSafeBuildY(_sb_lvl, _sx, _sz).y;
      _sy = Math.max(_sb_oy - 2, _candY);
    } catch (_eSy) {}
    try {
      let _m = _sb_lvl.createEntity(_spec.id);
      if (!_m) continue;
      _m.setPosition(_sx + 0.5, _sy, _sz + 0.5);
      _m.addTag("sb_cap_defender");
      _m.addTag("sb_lane_enemy");
      _m.addTag("sb_lane_id_" + _sb_op.lane);
      _m.setCustomName(_Comp.literal(_spec.elite ? ("§4[Lv" + _tier + " 據點反擊精銳]") : ("§c[Lv" + _tier + " 據點反擊軍]")));
      _m.setCustomNameVisible(true);
      try {
        let _hpA = _m.getAttribute(_Attr.MAX_HEALTH);
        if (_hpA && !_spec.elite) {
          let _newHp = Math.round(_hpA.getBaseValue() * _hpMult);
          _hpA.setBaseValue(_newHp);
          _m.setHealth(_newHp);
        }
      } catch (_eHp) {}
      _m.spawn();
      _sb_equipDefaultMobWeapon(_m);
      try { _m.addEffect(new _MobEff(_MobEffs.FIRE_RESISTANCE, -1, 0, true, false)); } catch (_eFr) {}
      if (!_spec.elite && (_spec.id === "minecraft:zombie" || _spec.id === "minecraft:skeleton")) {
        try {
          if (_sf.progress >= 0.75 && _dayNum >= 18) {
            _m.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:netherite_helmet"));
            _m.setItemSlot(_EqSlot.CHEST, Item.of("minecraft:diamond_chestplate"));
            if (_spec.id === "minecraft:zombie") _m.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:diamond_sword"));
          } else if (_tier >= 3 || _sf.pastHalf || _dayNum >= 12) {
            _m.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:diamond_helmet"));
            if (_spec.id === "minecraft:zombie") _m.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:iron_sword"));
          } else {
            _m.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:iron_helmet"));
          }
        } catch (_eH) {}
      }
      if (_sb_targets && _sb_targets.length > 0 && typeof _m.setTarget === "function") {
        let _tp = _sb_targets[_i % _sb_targets.length];
        if (_tp && typeof _tp.isAlive === "function" && _tp.isAlive()) _m.setTarget(_tp);
      }
      _spawned++;
    } catch (_eMob) {}
  }
  if (_spawned > 0 && (_tier >= 3 || _dayNum >= 10) && typeof _sb_spawnAntiArmorTrooper === "function") {
    try {
      let _aaEnt = _sb_spawnAntiArmorTrooper(_sb_lvl, _sb_op.x + 12, _sb_oy, _sb_op.z - 12, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
      if (_aaEnt) _spawned++;
    } catch (_eAaSp) {}
  }
  if (_spawned > 0) {
    _sb_srv.runCommandSilent("playsound minecraft:item.goat_horn.sound.2 hostile @a " + _sb_op.x + " " + _sb_oy + " " + _sb_op.z + " 1.4 0.9");
    for (let _ti = 0; _ti < (_sb_targets ? _sb_targets.length : 0); _ti++) {
      let _tp = _sb_targets[_ti];
      if (_tp && typeof _tp.tell === "function") {
        let _halfTag = _sf.pastHalf ? "・§4深區重裝" : "";
        _tp.tell("§c[據點反擊警報 " + _sb_op.code + " Lv" + _tier + _halfTag + "§c] §f佔領進度 §e" + Math.round(_sb_pct) + "%§f，敵方增援 " + _spawned + " 名守軍（強度 " + _sf.total.toFixed(2) + "×）包抄反擊中！");
      }
    }
  }
  return _spawned;
}

function _sb_completeOutpostCapture(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_testPl) {
  _sb_op.owner = "friendly";
  _sb_p.putString("sb_wf_owner_" + _sb_op.idx, "friendly");
  _sb_p.putInt("sb_wf_cap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_stage_" + _sb_op.idx, 0);
  _sb_removeOutpostCapBossbar(_sb_srv, _sb_op.idx);
  _sb_p.putInt("sb_wf_grepulse_cd_" + _sb_op.idx, Number(_sb_srv.tickCount) + 1200);
  _sb_p.putInt("sb_wf_truce_until_" + _sb_op.idx, Number(_sb_srv.tickCount) + 3600);
  try {
    let _AABB_clr = _sb_cls("net.minecraft.world.phys.AABB");
    let _clrBox = new _AABB_clr(_sb_op.x - 26, _sb_oy - 6, _sb_op.z - 26, _sb_op.x + 26, _sb_oy + 18, _sb_op.z + 26);
    let _clrEnts = _sb_lvl.getEntitiesWithin(_clrBox);
    for (let _ci = 0; _ci < _clrEnts.size(); _ci++) {
      let _ce = _clrEnts.get(_ci);
      if (_ce && _ce.isAlive() && _ce.tags && _ce.tags.contains("sb_cap_defender")) {
        _ce.discard();
      }
    }
  } catch (_eClrDef) {}

  _sb_lvl.getBlock(_sb_op.x, _sb_oy, _sb_op.z).set("minecraft:iron_block");
  _sb_lvl.getBlock(_sb_op.x, _sb_oy + 1, _sb_op.z).set("minecraft:emerald_block");
  _sb_tickOutpostGradualRepair(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, [], 120);
  let _towerTop = 7 + Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  for (let _px = -7; _px <= -6; _px++) {
    for (let _pz = -7; _pz <= -6; _pz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_op.x + _px, _sb_oy + _towerTop - 1, _sb_op.z + _pz, "minecraft:emerald_block", "minecraft:iron_block");
      _sb_safeSetBlock(_sb_lvl, _sb_op.x + _px, _sb_oy + _towerTop, _sb_op.z + _pz, "minecraft:sea_lantern", "minecraft:glowstone");
    }
  }

  let _gTypes = ["recruits:recruit_shieldman", "recruits:crossbowman", "recruits:recruit"];
  let _gNames = ["§a[據點駐守盾兵]", "§a[據點駐守弩兵]", "§a[據點駐守步兵]"];
  for (let _gi = 0; _gi < 3; _gi++) {
    _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _gTypes[_gi], _sb_op.x + (_gi - 1) * 2, _sb_oy, _sb_op.z + 2, true, _gNames[_gi], _sb_op.lane, _sb_p, null);
  }
  _sb_p.putInt("sb_wf_ecap_fp_" + _sb_op.idx, 0);

  let _ironCnt = Math.max(2, _sb_op.tier * 2);
  let _goldCnt = (_sb_op.tier >= 4) ? 1 : 0;
  let _coinCopperReward = _ironCnt * 10 + _goldCnt * 100;
  let _medCnt = Math.min(3, Math.ceil(_sb_op.tier / 2));
  let _rewarded = 0;
  let _givePl = function (_pl) {
    if (!_pl) return;
    let _d2 = Math.pow(Number(_pl.x) - _sb_op.x, 2) + Math.pow(Number(_pl.z) - _sb_op.z, 2);
    if (_d2 > (28 * 28)) return;
    try {
      let _credited = false;
      try {
        let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
        _VE.addBalance(_pl, _coinCopperReward);
        _credited = true;
      } catch (_eVeCap) {}
      if (typeof _pl.give === "function") {
        if (!_credited) {
          _pl.give(Item.of("lightmanscurrency:coin_iron", _ironCnt));
          if (_goldCnt > 0) _pl.give(Item.of("lightmanscurrency:coin_gold", _goldCnt));
        }
        _pl.give(Item.of("superbwarfare:medical_kit", _medCnt));
      }
      if (typeof _sb_addMvpStat === "function") {
        _sb_addMvpStat(_sb_p, "sb_mvp_captures_json", String(_pl.scoreboardName), 1);
      }
      _rewarded++;
    } catch (_eGp) {}
  };
  let _pls = _sb_srv.players;
  if (_pls) {
    for (let _pi = 0; _pi < _pls.size(); _pi++) _givePl(_pls.get(_pi));
  }
  if (_sb_testPl) _givePl(_sb_testPl);
  if (_rewarded > 0) {
    _sb_updateBaseVaultDisplay(_sb_srv, _sb_lvl, _sb_p, true);
  } else {
    try {
      let _IE = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
      _sb_lvl.addFreshEntity(new _IE(_sb_lvl, _sb_op.x + 0.5, _sb_oy + 1.8, _sb_op.z + 0.5, Item.of("lightmanscurrency:coin_iron", _ironCnt)));
    } catch (_eDrp) {}
  }

  let _all = _sb_buildWarfrontOutpostList(_sb_p);
  let _fCnt = 0;
  for (let _ai = 0; _ai < _all.length; _ai++) {
    if (_all[_ai].owner === "friendly") _fCnt++;
  }
  let _dirTxt = (typeof _sb_formatDirFromCore === "function")
    ? _sb_formatDirFromCore(_sb_p, _sb_op.x, _sb_op.z, _sb_op.lane)
    : ("(" + _sb_op.x + ", " + _sb_op.z + ")");
  _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sb_op.x + " " + _sb_oy + " " + _sb_op.z + " 1.4 1.0");
  _sb_srv.runCommandSilent("title @a times 10 60 15");
  _sb_srv.runCommandSilent('title @a subtitle {"text":"我方已攻佔前哨「' + _sb_op.code + ' ' + _sb_op.name + '」(' + _dirTxt + '，防線 ' + _fCnt + '/' + _all.length + ')","color":"green"}');
  _sb_srv.runCommandSilent('title @a title {"text":"★ 前哨攻佔成功！ ★","color":"gold","bold":true}');
  _sb_srv.tell("§a§l[戰地據點攻佔！] §f成功奪還「§e" + _sb_op.code + " " + _sb_op.name + "§f」（§b" + _dirTxt + " §7[" + _sb_op.x + ", " + _sb_op.z + "]§f｜防線控制：§a" + _fCnt + " / " + _all.length + "§f），已派遣我方守軍並開始從此線推進出兵！");
  _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
}

function _sb_setOutpostEnemyCapBossbar(_sb_srv, _sb_op, _sb_pct, _sb_eCnt, _sb_fCnt, _sb_nearPls) {
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _Comp = _sb_cls("net.minecraft.network.chat.Component");
    let _Color = _sb_cls("net.minecraft.world.BossEvent$BossBarColor");
    let _Overlay = _sb_cls("net.minecraft.world.BossEvent$BossBarOverlay");
    let _rl = _RL.parse("starfall:outpost_cap_" + _sb_op.idx);
    let _pct = Math.max(0, Math.min(100, Math.round(_sb_pct)));
    let _txt = "§4§l[敵軍反攻佔領中 " + _sb_op.code + "] §f失守進度 §c" + _pct + "% §7| §c敵軍 " + _sb_eCnt + " §fvs §a我軍 " + _sb_fCnt;
    let _bar = _cbe.get(_rl);
    let _comp = _Comp.literal(_txt);
    if (!_bar) _bar = _cbe.create(_rl, _comp);
    else _bar.setName(_comp);
    _bar.setColor(_Color.RED);
    _bar.setOverlay(_Overlay.NOTCHED_10);
    _bar.setMax(100);
    _bar.setValue(_pct);
    _bar.setVisible(true);
    _bar.setPlayers(_sb_nearPls);
  } catch (_eScbE) {}
}

function _sb_enemyCaptureOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy) {
  _sb_op.owner = "enemy";
  _sb_p.putString("sb_wf_owner_" + _sb_op.idx, "enemy");
  _sb_p.putInt("sb_wf_ecap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_stage_" + _sb_op.idx, 0);
  _sb_removeOutpostCapBossbar(_sb_srv, _sb_op.idx);
  _sb_p.putInt("sb_wf_grepulse_cd_" + _sb_op.idx, Number(_sb_srv.tickCount) + 1200);
  _sb_p.putInt("sb_wf_truce_until_" + _sb_op.idx, Number(_sb_srv.tickCount) + 1200);
  try {
    let _AABBf = _sb_cls("net.minecraft.world.phys.AABB");
    let _cxF = Number(_sb_p.getInt("sb_core_x"));
    let _czF = Number(_sb_p.getInt("sb_core_z"));
    let _dxF = _cxF - _sb_op.x;
    let _dzF = _czF - _sb_op.z;
    let _lenF = Math.max(1, Math.hypot(_dxF, _dzF));
    let _rxF = Math.floor(_sb_op.x + (_dxF / _lenF) * 36);
    let _rzF = Math.floor(_sb_op.z + (_dzF / _lenF) * 36);
    let _ryF = _sb_findSurfaceY(_sb_lvl, _rxF, _rzF);
    let _fBox = new _AABBf(_sb_op.x - 28, _sb_oy - 12, _sb_op.z - 28, _sb_op.x + 28, _sb_oy + 20, _sb_op.z + 28);
    let _fNear = _sb_lvl.getEntitiesWithin(_fBox);
    for (let _fiF = 0; _fiF < _fNear.size(); _fiF++) {
      let _fe = _fNear.get(_fiF);
      if (_fe && _fe.isAlive() && _fe.tags && _fe.tags.contains("sb_lane_friendly")) {
        _fe.setPosition(_rxF + 0.5 + (_fiF % 3), _ryF + 1.0, _rzF + 0.5 + Math.floor(_fiF / 3));
      }
    }
  } catch (_eRegroupF) {}

  _sb_lvl.getBlock(_sb_op.x, _sb_oy, _sb_op.z).set("minecraft:crying_obsidian");
  _sb_lvl.getBlock(_sb_op.x, _sb_oy + 1, _sb_op.z).set("minecraft:redstone_block");
  let _towerTop = 7 + Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  for (let _px = -7; _px <= -6; _px++) {
    for (let _pz = -7; _pz <= -6; _pz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_op.x + _px, _sb_oy + _towerTop - 1, _sb_op.z + _pz, "minecraft:redstone_block", "minecraft:iron_block");
      _sb_safeSetBlock(_sb_lvl, _sb_op.x + _px, _sb_oy + _towerTop, _sb_op.z + _pz, "minecraft:shroomlight", "minecraft:glowstone");
    }
  }

  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
  let _sf = _sb_getOutpostStrengthFactor(_sb_p, _sb_op, _dayNum);
  let _eTypes = (_sb_op.tier >= 3 || _sf.pastHalf)
    ? ["minecraft:vindicator", "minecraft:pillager", "minecraft:zombie"]
    : ["minecraft:zombie", "minecraft:skeleton", "minecraft:zombie"];
  let _defN = Math.min(5, 3 + Math.floor(Number(_sb_op.tier || 1) / 2));
  for (let _ei = 0; _ei < _defN; _ei++) {
    _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _eTypes[_ei % _eTypes.length], _sb_op.x + ((_ei % 3) - 1) * 2, _sb_oy, _sb_op.z - 2, false, "§c[敵軍佔領部隊]", _sb_op.lane, _sb_p, _sf);
  }

  let _dirLossTxt = (typeof _sb_formatDirFromCore === "function")
    ? _sb_formatDirFromCore(_sb_p, _sb_op.x, _sb_op.z, _sb_op.lane)
    : ("(" + _sb_op.x + ", " + _sb_op.z + ")");
  _sb_srv.runCommandSilent("playsound minecraft:entity.wither.spawn hostile @a " + _sb_op.x + " " + _sb_oy + " " + _sb_op.z + " 1.4 0.85");
  _sb_srv.runCommandSilent("title @a times 10 70 15");
  _sb_srv.runCommandSilent('title @a subtitle {"text":"前哨「' + _sb_op.code + ' ' + _sb_op.name + '」(' + _dirLossTxt + ') 已遭敵軍反攻佔領！","color":"red"}');
  _sb_srv.runCommandSilent('title @a title {"text":"⚠ 前哨淪陷警報！ ⚠","color":"dark_red","bold":true}');
  _sb_srv.tell("§4§l[據點失守！] §f我方據點「§c" + _sb_op.code + " " + _sb_op.name + "§f」（§e" + _dirLossTxt + " §7[" + _sb_op.x + ", " + _sb_op.z + "]§f）遭敵軍反攻佔領！敵群正沿線進逼基地主堡！");
  _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
}

function _sb_tickOutpostEnemyBlockBreach(_sb_srv, _sb_lvl, _sb_p, _op, _oy, _inZone, _sb_tick) {
  if (!_sb_lvl || !_sb_p || !_op || !_inZone || _inZone.length === 0) return 0;
  let _Hot = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
  if (!_Hot) return 0;
  let _List = _sb_cls("java.util.ArrayList");
  let _list = new _List();
  for (let _pi = 0; _pi < _inZone.length; _pi++) {
    if (_inZone[_pi]) _list.add(_inZone[_pi]);
  }
  if (_list.isEmpty()) return 0;
  let _diff = String(_sb_p.getString("sb_difficulty") || "standard");
  return Number(_Hot.tickOutpostEnemyBlockBreach(_sb_lvl, Number(_op.x), Number(_oy), Number(_op.z), _list, _diff, Number(_sb_tick)) || 0);
}

function _sb_tickOutpostCapture(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_testPl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;

  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  let _allPls = [];
  let _pls = _sb_srv.players;
  let _PRS_cap = (typeof _sb_getPlayerReviveServer === "function") ? _sb_getPlayerReviveServer() : null;
  if (_pls) {
    for (let _pi = 0; _pi < _pls.size(); _pi++) {
      let _pl = _pls.get(_pi);
      if (!_pl || !_pl.isAlive() || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      if (_PRS_cap) {
        let _bleed = false;
        try { _bleed = Boolean(_PRS_cap.isBleeding(_pl)); } catch (_eBlC) {}
        if (_bleed) continue;
      }
      _allPls.push(_pl);
    }
  }
  if (_sb_testPl) {
    let _tBleed = false;
    try { if (_PRS_cap) _tBleed = Boolean(_PRS_cap.isBleeding(_sb_testPl)); } catch (_eBlT) {}
    if (!_tBleed) _allPls.push(_sb_testPl);
  }

  let _ArrayList = _sb_cls("java.util.ArrayList");
  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _rates = [5.0, 4.0, 3.4, 2.9, 2.5];
  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);

  for (let _oi = 0; _oi < _ops.length; _oi++) {
    let _op = _ops[_oi];
    if (!_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
      _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      continue;
    }
    let _oy = _sb_p.getInt("sb_wf_y_" + _op.idx);
    let _truceKey = "sb_wf_truce_until_" + _op.idx;
    let _truceUntil = _sb_p.getInt(_truceKey);
    if (_truceUntil > _sb_tick + 7200) {
      _truceUntil = 0;
      _sb_p.putInt(_truceKey, 0);
    }
    let _inTruce = (_truceUntil > _sb_tick);

    if (_op.owner === "friendly") {
      let _eKey = "sb_wf_ecap_fp_" + _op.idx;
      let _eFp = _sb_p.getInt(_eKey);
      let _fIn = 0;
      let _fPlayersInZone = [];
      let _barPlsF = new _ArrayList();
      for (let _pi = 0; _pi < _allPls.length; _pi++) {
        let _pl = _allPls[_pi];
        let _dx = Number(_pl.x) - (_op.x + 0.5);
        let _dz = Number(_pl.z) - (_op.z + 0.5);
        let _dy = Math.abs(Number(_pl.y) - _oy);
        let _d2 = _dx * _dx + _dz * _dz;
        if (_d2 <= (18 * 18) && _dy <= 14) {
          _fIn++;
          _fPlayersInZone.push(_pl);
        }
        if (_d2 <= (48 * 48) && _dy <= 24) {
          if (!_sb_testPl || (_pls && _pls.contains(_pl))) _barPlsF.add(_pl);
        }
      }
      let _eIn = 0;
      let _countedJavaF = false;
      try {
        let _cntsF = _sb_cls("com.starfall.bridge.StarfallServerHotpaths").countOutpostEntities(_sb_lvl, _op.x, _oy, _op.z);
        if (_cntsF) {
          _fIn += Number(_cntsF[0]);
          _eIn = Number(_cntsF[1]);
          _countedJavaF = true;
        }
      } catch (_eCntF) {}
      if (!_countedJavaF) {
        let _boxF = new _AABB(_op.x - 18, _oy - 2, _op.z - 18, _op.x + 18, _oy + 14, _op.z + 18);
        let _entsF = _sb_lvl.getEntitiesWithin(_boxF);
        for (let _ei = 0; _ei < _entsF.size(); _ei++) {
          let _e = _entsF.get(_ei);
          if (!_e || !_e.isAlive() || Number(_e.y) < (_oy - 1.5)) continue;
          let _tags = _e.tags;
          if (_tags && (_tags.contains("sb_lane_friendly") || _tags.contains("sb_base_guard") || _tags.contains("sb_hired_guard"))) {
            _fIn++;
          } else if (_tags && (_tags.contains("sb_lane_enemy") || _tags.contains("sb_cap_defender") || _tags.contains("sb_citadel_raider") || _tags.contains("sb_aa_trooper"))) {
            _eIn++;
          }
        }
      }

      if (_inTruce) {
        if (_eFp > 0) {
          _eFp = 0;
          _sb_p.putInt(_eKey, 0);
        }
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      } else if (_eIn >= 2 && _eIn > _fIn) {
        let _surplus = Math.min(6, Math.max(0, _eIn - _fIn));
        let _deltaE = Math.max(8, Math.min(32, Math.round(10 + _surplus * 3.5)));
        if (_fPlayersInZone.length > 0) {
          _deltaE = Math.max(4, Math.round(_deltaE * 0.40));
        }
        _eFp = Math.min(1000, _eFp + _deltaE);
        _sb_p.putInt(_eKey, _eFp);
        let _epct = Math.floor(_eFp / 10);
        if (_eFp >= 1000) {
          _sb_enemyCaptureOutpost(_sb_srv, _sb_lvl, _sb_p, _op, _oy);
          continue;
        }
        if (_barPlsF.size() > 0) {
          _sb_setOutpostEnemyCapBossbar(_sb_srv, _op, _epct, _eIn, _fIn, _barPlsF);
        }
        let _ringOkF = false;
        try {
          _ringOkF = Boolean(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").spawnParticleRing(_sb_lvl, "minecraft:witch", _op.x + 0.5, _oy + 1.3, _op.z + 0.5, 18.0, 8));
        } catch (_eRf1) {}
        if (!_ringOkF) {
          for (let _ki = 0; _ki < 8; _ki++) {
            let _ka = (_ki / 8) * Math.PI * 2;
            let _px = (_op.x + 0.5 + Math.cos(_ka) * 18).toFixed(2);
            let _pz = (_op.z + 0.5 + Math.sin(_ka) * 18).toFixed(2);
            _sb_srv.runCommandSilent("particle minecraft:witch " + _px + " " + (_oy + 1.3) + " " + _pz + " 0.1 0.2 0.1 0.01 1");
          }
        }
        let _eAlertK = "sb_wf_ecap_alert_" + _op.idx;
        if (_sb_tick - _sb_p.getInt(_eAlertK) >= 300) {
          _sb_p.putInt(_eAlertK, _sb_tick);
          _sb_srv.tell("§c[前哨淪陷警報] §f敵軍正在反攻「§e" + _op.code + " " + _op.name + "§f」（進度 §c" + _epct + "%§f・敵 " + _eIn + " vs 我 " + _fIn + "），請儘速回防！");
        }
      } else if (_eFp > 0) {
        _eFp = Math.max(0, _eFp - 55);
        _sb_p.putInt(_eKey, _eFp);
        if (_eFp === 0) {
          _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
        } else if (_barPlsF.size() > 0) {
          _sb_setOutpostEnemyCapBossbar(_sb_srv, _op, Math.floor(_eFp / 10), _eIn, _fIn, _barPlsF);
        } else {
          _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
        }
      } else {
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      }
      if (_fPlayersInZone.length > 0 && _eIn < 4) {
        try { _sb_tickOutpostGradualRepair(_sb_srv, _sb_lvl, _sb_p, _op, _oy, _fPlayersInZone, 4); } catch (_eGrep) {}
      }
      continue;
    }

    let _inZone = [];
    let _barPls = new _ArrayList();
    let _show0 = false;

    for (let _pi = 0; _pi < _allPls.length; _pi++) {
      let _pl = _allPls[_pi];
      let _dx = Number(_pl.x) - (_op.x + 0.5);
      let _dz = Number(_pl.z) - (_op.z + 0.5);
      let _dy = Math.abs(Number(_pl.y) - _oy);
      let _d2 = _dx * _dx + _dz * _dz;
      if (_d2 <= (18 * 18) && _dy <= 14) _inZone.push(_pl);
      if (_d2 <= (30 * 30) && _dy <= 20) {
        if (typeof _pl.getUUID === "function" && !_sb_testPl) {
          _barPls.add(_pl);
        } else if (!_sb_testPl) {
          _barPls.add(_pl);
        } else if (_pls && _pls.contains(_pl)) {
          _barPls.add(_pl);
        }
        if (_d2 <= (22 * 22)) _show0 = true;
      }
    }

    let _fpKey = "sb_wf_cap_fp_" + _op.idx;
    let _stKey = "sb_wf_cap_stage_" + _op.idx;
    let _atkKey = "sb_wf_cap_last_atk_" + _op.idx;
    let _progFp = _sb_p.getInt(_fpKey);
    let _stage = _sb_p.getInt(_stKey);

    if (_inZone.length > 0 && !_inTruce) {
      let _hostiles = 0;
      let _countedJavaE = false;
      try {
        let _cntsE = _sb_cls("com.starfall.bridge.StarfallServerHotpaths").countOutpostEntities(_sb_lvl, _op.x, _oy, _op.z);
        if (_cntsE) {
          _hostiles = Number(_cntsE.length >= 3 ? _cntsE[2] : _cntsE[1]);
          _countedJavaE = true;
        }
      } catch (_eCntE) {}
      if (!_countedJavaE) {
        let _box = new _AABB(_op.x - 18, _oy - 2, _op.z - 18, _op.x + 18, _oy + 14, _op.z + 18);
        let _ents = _sb_lvl.getEntitiesWithin(_box);
        for (let _ei = 0; _ei < _ents.size(); _ei++) {
          let _e = _ents.get(_ei);
          if (_e && _e.isAlive() && Number(_e.y) >= (_oy - 1.5) && _e.tags && (_e.tags.contains("sb_cap_defender") || _e.tags.contains("sb_lane_enemy"))) {
            _hostiles++;
          }
        }
      }
      let _contested = (_hostiles >= 6);
      let _tierIdx = Math.max(0, Math.min(4, _op.tier - 1));
      let _teamMult = Math.min(2.0, 1.0 + (_inZone.length - 1) * 0.35);
      let _deltaFp = Math.max(5, Math.round(_rates[_tierIdx] * 10 * _teamMult * (_contested ? 0.40 : 1.0)));
      _progFp = Math.min(1000, _progFp + _deltaFp);
      _sb_p.putInt(_fpKey, _progFp);

      let _pct = Math.floor(_progFp / 10);
      let _wantStage = (_pct >= 80) ? 3 : (_pct >= 50 ? 2 : (_pct >= 20 ? 1 : 0));
      let _lastAtk = _sb_p.getInt(_atkKey);
      let _periodic = (_pct >= 10 && (_sb_tick - _lastAtk) >= 280);
      if (_wantStage > _stage || _periodic) {
        if (_wantStage > _stage) _stage = _wantStage;
        _sb_p.putInt(_stKey, _stage);
        _sb_p.putInt(_atkKey, _sb_tick);
        _sb_spawnOutpostCounterattack(_sb_srv, _sb_lvl, _sb_p, _op, _oy, _pct, _stage, _inZone);
      }
      try { _sb_tickOutpostEnemyBlockBreach(_sb_srv, _sb_lvl, _sb_p, _op, _oy, _inZone, _sb_tick); } catch (_eOb) {}

      if (_progFp >= 1000) {
        _sb_completeOutpostCapture(_sb_srv, _sb_lvl, _sb_p, _op, _oy, _sb_testPl);
        continue;
      }

      if (_barPls.size() > 0) {
        _sb_setOutpostCapBossbar(_sb_srv, _op, _pct, _inZone.length, _barPls, _contested);
      }
      let _pName = (_pct >= 50) ? "minecraft:soul_fire_flame" : "minecraft:flame";
      let _ringOkE = false;
      try {
        _ringOkE = Boolean(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").spawnParticleRing(_sb_lvl, _pName, _op.x + 0.5, _oy + 1.3, _op.z + 0.5, 18.0, 16));
      } catch (_eRe1) {}
      if (!_ringOkE) {
        for (let _ki = 0; _ki < 16; _ki++) {
          let _ka = (_ki / 16) * Math.PI * 2;
          let _px = (_op.x + 0.5 + Math.cos(_ka) * 18).toFixed(2);
          let _pz = (_op.z + 0.5 + Math.sin(_ka) * 18).toFixed(2);
          _sb_srv.runCommandSilent("particle " + _pName + " " + _px + " " + (_oy + 1.3) + " " + _pz + " 0.1 0.2 0.1 0.01 1");
        }
      }
    } else if (_progFp > 0) {
      _progFp = Math.max(0, _progFp - 40);
      _sb_p.putInt(_fpKey, _progFp);
      if (_progFp === 0) {
        _sb_p.putInt(_stKey, 0);
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      } else if (_barPls.size() > 0) {
        _sb_setOutpostCapBossbar(_sb_srv, _op, Math.floor(_progFp / 10), 0, _barPls, false);
      } else {
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      }
    } else {
      if (_show0 && _barPls.size() > 0) {
        _sb_setOutpostCapBossbar(_sb_srv, _op, 0, 0, _barPls, false);
      } else {
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      }
    }
  }
}

var _sb_wfSegmentCache = { worldKey: "", segs: {}, waypointsByLane: {}, colsByLane: {}, stuckByUuid: {} };

function _sb_isProtectedInfraCoord(_sb_p, _sb_wx, _sb_wz, _sb_ops) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv") || 1));
  if (Math.abs(_sb_wx - _cx) <= (_wallR + 2) && Math.abs(_sb_wz - _cz) <= (_wallR + 2)) return true;
  if (_sb_p.getBoolean("sb_vault_built")) {
    if (Math.abs(_sb_wx - _sb_p.getInt("sb_vault_x")) <= 3 && Math.abs(_sb_wz - _sb_p.getInt("sb_vault_z")) <= 3) return true;
  }
  if (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_built_lv") > 0) {
    if (Math.abs(_sb_wx - _sb_p.getInt("sb_power_x")) <= 3 && Math.abs(_sb_wz - _sb_p.getInt("sb_power_z")) <= 3) return true;
  }
  let _rigIds = ["INNER_NW", "INNER_NE", "INNER_SW", "INNER_SE"];
  for (let _ri = 0; _ri < _rigIds.length; _ri++) {
    let _rk = _rigIds[_ri];
    if (_sb_p.getInt("sb_rig_lv_" + _rk) > 0) {
      if (Math.abs(_sb_wx - _sb_p.getInt("sb_rig_x_" + _rk)) <= 3 && Math.abs(_sb_wz - _sb_p.getInt("sb_rig_z_" + _rk)) <= 3) return true;
    }
  }
  if (_sb_ops) {
    for (let _oi = 0; _oi < _sb_ops.length; _oi++) {
      let _op = _sb_ops[_oi];
      if (Math.abs(_sb_wx - _op.x) <= 12 && Math.abs(_sb_wz - _op.z) <= 12) return true;
    }
  }
  if (_sb_p.contains("sb_citadel_x") && _sb_p.contains("sb_citadel_z")) {
    if (Math.abs(_sb_wx - _sb_p.getInt("sb_citadel_x")) <= 24 && Math.abs(_sb_wz - _sb_p.getInt("sb_citadel_z")) <= 24) return true;
  }
  return false;
}

function _sb_fillBridgePier(_sb_lvl, _sb_wx, _sb_deckY, _sb_wz) {
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _solidHits = 0;
  let _minWorldY = -56;
  try {
    if (_sb_lvl && typeof _sb_lvl.getMinBuildHeight === "function") {
      _minWorldY = Math.max(-56, Number(_sb_lvl.getMinBuildHeight()) + 4);
    }
  } catch (_eMbh) {}
  for (let _y = _sb_deckY - 2; _y >= _minWorldY; _y--) {
    let _dy = _y - _sb_deckY;
    _mp.set(_sb_wx, _y, _sb_wz);
    let _st = _sb_lvl.getBlockState(_mp);
    let _canReplace = _st.isAir();
    if (!_canReplace) {
      let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
      _canReplace = _sb_isReplaceable(_bid) || _sb_isWaterLikeId(_bid);
    }
    if (_canReplace) {
      _solidHits = 0;
      _sb_lvl.setBlock(_mp, (_dy <= -14) ? _n.DEEPSLATE_BRICKS : _n.POLISHED_BASALT, 2);
    } else {
      _solidHits++;
      if (_solidHits >= 2 && _dy <= -3) break;
    }
  }
}

function _sb_findCausewayEndSurfaceY(_sb_lvl, _cwX, _cwZ, _fallbackY) {
  let _fb = Number(_fallbackY || 64);
  if (!_sb_lvl) return _fb;
  try {
    let _PosCw = _sb_cls("net.minecraft.core.BlockPos");
    if (!_sb_lvl.isLoaded(new _PosCw(_cwX, 64, _cwZ))) return _fb;
    for (let _y = _fb + 5; _y >= _fb - 5; _y--) {
      let _bid = String(_sb_lvl.getBlock(_cwX, _y, _cwZ).id || "");
      if (_bid === "minecraft:deepslate_tile_slab") return _y;
      if (_bid === "minecraft:gray_concrete" || _bid === "minecraft:deepslate_tiles") return _y + 1;
    }
  } catch (_eCwY) {}
  return _fb;
}

function _sb_getWarfrontLaneRoutes(_sb_p, _sb_ops, _sb_cx, _sb_cy, _sb_cz, _sb_rx, _sb_rz, _sb_lvlOpt) {
  let _wallR = _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv") || 1));
  let _byLane = { center: [], east: [], south: [], north: [], west: [] };
  for (let _oi = 0; _oi < _sb_ops.length; _oi++) {
    let _op = _sb_ops[_oi];
    if (_byLane[_op.lane]) _byLane[_op.lane].push(_op);
  }
  let _yCenter = _sb_findCausewayEndSurfaceY(_sb_lvlOpt, _sb_cx + _wallR + 10, _sb_cz + _wallR + 10, _sb_cy);
  let _yEast = _sb_findCausewayEndSurfaceY(_sb_lvlOpt, _sb_cx + _wallR + 10, _sb_cz, _sb_cy);
  let _ySouth = _sb_findCausewayEndSurfaceY(_sb_lvlOpt, _sb_cx, _sb_cz + _wallR + 10, _sb_cy);
  let _yNorth = _sb_findCausewayEndSurfaceY(_sb_lvlOpt, _sb_cx, _sb_cz - _wallR - 10, _sb_cy);
  let _yWest = _sb_findCausewayEndSurfaceY(_sb_lvlOpt, _sb_cx - _wallR - 10, _sb_cz, _sb_cy);
  let _routes = {
    center: [{ x: _sb_cx + _wallR + 11, z: _sb_cz + _wallR + 11, yHint: _yCenter, opIdx: -1 }],
    east: [{ x: _sb_cx + _wallR + 11, z: _sb_cz, yHint: _yEast, opIdx: -1 }],
    south: [{ x: _sb_cx, z: _sb_cz + _wallR + 11, yHint: _ySouth, opIdx: -1 }],
    north: [{ x: _sb_cx, z: _sb_cz - _wallR - 10 - 1, yHint: _yNorth, opIdx: -1 }],
    west: [{ x: _sb_cx - _wallR - 11, z: _sb_cz, yHint: _yWest, opIdx: -1 }]
  };
  let _lanes = ["center", "east", "south", "north", "west"];
  for (let _li = 0; _li < _lanes.length; _li++) {
    let _ln = _lanes[_li];
    let _arr = _byLane[_ln];
    for (let _ai = 0; _ai < _arr.length; _ai++) {
      let _op = _arr[_ai];
      let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : null;
      _routes[_ln].push({ x: _op.x, z: _op.z, yHint: _oy, opIdx: _op.idx });
    }
  }
  _routes.center.push({ x: _sb_rx - 26, z: _sb_rz - 26, yHint: _sb_p.contains("sb_citadel_y") ? _sb_p.getInt("sb_citadel_y") : null, opIdx: -1 });
  _routes.east.push({ x: _sb_rx - 26, z: _sb_rz - 12, yHint: _sb_p.contains("sb_citadel_y") ? _sb_p.getInt("sb_citadel_y") : null, opIdx: -1 });
  _routes.south.push({ x: _sb_rx - 12, z: _sb_rz - 26, yHint: _sb_p.contains("sb_citadel_y") ? _sb_p.getInt("sb_citadel_y") : null, opIdx: -1 });
  return _routes;
}

function _sb_ensureWarfrontLaneSegments(_sb_srv, _sb_lvl, _sb_p, _sb_ops, _sb_cx, _sb_cy, _sb_cz, _sb_rx, _sb_rz, _sb_testPl) {
  let _wKey = _sb_cx + "," + _sb_cz + "," + _sb_rx + "," + _sb_rz;
  if (_sb_wfSegmentCache.worldKey !== _wKey) {
    _sb_wfSegmentCache = { worldKey: _wKey, segs: {}, waypointsByLane: {}, colsByLane: {}, stuckByUuid: {} };
  }
  if (!_sb_wfSegmentCache.colsByLane) _sb_wfSegmentCache.colsByLane = {};
  let _routes = _sb_getWarfrontLaneRoutes(_sb_p, _sb_ops, _sb_cx, _sb_cy, _sb_cz, _sb_rx, _sb_rz, _sb_lvl);
  let _Pos = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.core.BlockPos") : _sb_cls("net.minecraft.core.BlockPos");
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _pls = _sb_srv.players;
  let _budget = 48;
  let _lanes = ["center", "east", "south", "north", "west"];

  let _isPointNearActive = function (_pt) {
    if (Math.hypot(_pt.x - _sb_cx, _pt.z - _sb_cz) <= 360.0) return true;
    if (_pls) {
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _d2 = Math.pow(Number(_pl.x) - _pt.x, 2) + Math.pow(Number(_pl.z) - _pt.z, 2);
        if (_d2 <= (360 * 360)) return true;
      }
    }
    if (_sb_testPl) {
      let _td2 = Math.pow(Number(_sb_testPl.x) - _pt.x, 2) + Math.pow(Number(_sb_testPl.z) - _pt.z, 2);
      if (_td2 <= (360 * 360)) return true;
    }
    return false;
  };

  for (let _li = 0; _li < _lanes.length; _li++) {
    let _ln = _lanes[_li];
    let _pts = _routes[_ln];
    if (!_pts || _pts.length < 2) continue;
    let _laneWps = [];
    let _laneCols = [];

    for (let _si = 0; _si < _pts.length - 1; _si++) {
      let _A = _pts[_si];
      let _B = _pts[_si + 1];
      let _segKey = _ln + "_" + _si;
      let _steps = Math.max(1, Math.round(Math.hypot(_B.x - _A.x, _B.z - _A.z)));
      let _curKey = "sb_wf_seg_cur_" + _segKey;
      let _yKey = "sb_wf_seg_y_" + _segKey;
      let _segState = _sb_wfSegmentCache.segs[_segKey];
      if (!_segState) {
        let _savedCur = _sb_p.contains(_curKey) ? _sb_p.getInt(_curKey) : 0;
        let _savedY = _sb_p.contains(_yKey) ? _sb_p.getInt(_yKey) : null;
        _segState = { cursor: _savedCur, lastDeckY: _savedY, wps: [], cols: [] };
        _sb_wfSegmentCache.segs[_segKey] = _segState;
      }
      if (!_segState.cols) _segState.cols = [];

      let _adx = _B.x - _A.x;
      let _adz = _B.z - _A.z;
      let _len = Math.max(1.0, Math.hypot(_adx, _adz));
      let _ux = _adx / _len;
      let _uz = _adz / _len;
      let _nx = -_uz;
      let _nz = _ux;
      let _isDiag = (Math.abs(_ux) > 0.35 && Math.abs(_uz) > 0.35);

      let _findOpByIdx = function (_oIdx) {
        if (_oIdx < 0 || !_sb_ops) return null;
        for (let _oiL = 0; _oiL < _sb_ops.length; _oiL++) {
          if (_sb_ops[_oiL].idx === _oIdx) return _sb_ops[_oiL];
        }
        return null;
      };
      if (_A.opIdx >= 0 && (_A.yHint === null || _A.yHint === undefined)) {
        let _opA = _findOpByIdx(_A.opIdx);
        if (_opA) {
          if (_sb_p.contains("sb_wf_y_" + _opA.idx)) {
            _A.yHint = _sb_p.getInt("sb_wf_y_" + _opA.idx);
          } else if (_sb_isOutpostFootprintLoaded(_sb_lvl, _A.x, _A.z)) {
            _A.yHint = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _opA);
          } else {
            continue;
          }
        }
      }
      if (_B.opIdx >= 0 && (_B.yHint === null || _B.yHint === undefined)) {
        let _opB = _findOpByIdx(_B.opIdx);
        if (_opB) {
          if (_sb_p.contains("sb_wf_y_" + _opB.idx)) {
            _B.yHint = _sb_p.getInt("sb_wf_y_" + _opB.idx);
          } else if (_sb_isOutpostFootprintLoaded(_sb_lvl, _B.x, _B.z)) {
            _B.yHint = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _opB);
          }
        }
      }

      if (_segState.cursor <= _steps && _budget > 0 && (_isPointNearActive(_A) || _isPointNearActive(_B))) {
        while (_segState.cursor <= _steps && _budget > 0) {
          let _remSteps = _steps - _segState.cursor;
          if (_B.opIdx >= 0 && (_B.yHint === null || _B.yHint === undefined) && _remSteps <= 64) {
            break;
          }
          let _t = _segState.cursor / _steps;
          let _wx = Math.round(_A.x + _adx * _t);
          let _wz = Math.round(_A.z + _adz * _t);
          if (!_sb_lvl.isLoaded(new _Pos(_wx, 64, _wz)) ||
              !_sb_lvl.isLoaded(new _Pos(_wx + 3, 64, _wz + 3)) ||
              !_sb_lvl.isLoaded(new _Pos(_wx - 3, 64, _wz - 3))) {
            break;
          }

          let _prof = _sb_sampleTerrainProfile(_sb_lvl, _wx, _wz);
          if (_segState.lastDeckY === null) {
            if (_A.yHint !== null && _A.yHint !== undefined && _segState.cursor === 0) {
              _segState.lastDeckY = Math.max(52, Number(_A.yHint));
            } else {
              _segState.lastDeckY = _prof.isWater ? (_prof.waterY + 2) : Math.max(63, _prof.groundY);
            }
          }
          let _prevDeckY = _segState.lastDeckY;
          let _deckY = _prevDeckY;
          let _aY = (_A.yHint !== null && _A.yHint !== undefined) ? Number(_A.yHint) : _prevDeckY;
          let _bY = (_B.yHint !== null && _B.yHint !== undefined) ? Number(_B.yHint) : _aY;
          let _linY = Math.round(_aY + (_bY - _aY) * _t);
          let _maxRoadY = Math.max(_aY, _bY) + 5;
          let _minRoadY = Math.max(63, Math.min(_aY, _bY) - 4);
          let _wantY = _prof.isWater
            ? Math.max(_prof.waterY + 2, Math.min(_maxRoadY, _linY))
            : Math.max(_minRoadY, Math.min(_maxRoadY, _prof.groundY));

          let _descendingToLowTarget = (_B.yHint !== null && _B.yHint !== undefined && _B.yHint < _prevDeckY - 4);
          if (!_prof.isWater && !_descendingToLowTarget && _prof.groundY < _prevDeckY - 3) {
            let _spansRavine = false;
            for (let _la = 3; _la <= 14; _la += 3) {
              let _lx = Math.round(_wx + _ux * _la);
              let _lz = Math.round(_wz + _uz * _la);
              if (!_sb_lvl.isLoaded(new _Pos(_lx, 64, _lz))) break;
              let _lProf = _sb_sampleTerrainProfile(_sb_lvl, _lx, _lz);
              if (!_lProf.isWater && _lProf.groundY >= _prevDeckY - 2) {
                _spansRavine = true;
                break;
              }
            }
            if (_spansRavine) _wantY = Math.min(_maxRoadY, _prevDeckY);
          }

          let _convergeWindow = 36;
          let _needDy = 0;
          let _availSteps = Math.max(1, _remSteps - 11);
          if (_B.yHint !== null && _B.yHint !== undefined) {
            _needDy = Math.abs(_B.yHint - _deckY);
            _convergeWindow = Math.max(64, _needDy * 4 + 20);
            if (_remSteps <= _convergeWindow) {
              _wantY = _B.yHint;
            }
          }
          let _shouldStep = (_segState.cursor % 3 === 0);
          if (_B.yHint !== null && _B.yHint !== undefined && _remSteps <= _convergeWindow && _needDy > 0) {
            if (_availSteps <= (_needDy + 2)) {
              _shouldStep = true;
            } else if (_availSteps <= (_needDy * 2 + 4)) {
              _shouldStep = (_segState.cursor % 2 === 0);
            }
          }
          if (_shouldStep) {
            if (_wantY > _deckY) _deckY++;
            else if (_wantY < _deckY) _deckY--;
          }
          let _hiCap = (_B.yHint !== null && _B.yHint !== undefined) ? Math.max(_maxRoadY + 2, _B.yHint) : (_maxRoadY + 2);
          let _loCap = (_B.yHint !== null && _B.yHint !== undefined) ? Math.min(52, _B.yHint) : 52;
          _deckY = Math.max(_prevDeckY - 1, Math.min(_prevDeckY + 1, Math.max(_loCap, Math.min(_hiCap, _deckY))));
          let _steppedDown = (_deckY < _prevDeckY);
          let _steppedUp = (_deckY > _prevDeckY);
          let _isBridgeSpan = _prof.isWater || (_deckY - _prof.groundY >= 3);
          let _inTunnel = false;
          if (!_prof.isWater && (_prof.groundY - _deckY) >= 7) {
            try {
              let _ovCnt = 0;
              for (let _oyCk = _deckY + 6; _oyCk <= _deckY + 8; _oyCk++) {
                _mp.set(_wx, _oyCk, _wz);
                let _ovId = String(_n.Reg.BLOCK.getKey(_sb_lvl.getBlockState(_mp).getBlock()).toString());
                if (!_sb_isReplaceable(_ovId) && _ovId.indexOf("leaves") === -1 && _ovId.indexOf("log") === -1 && _ovId.indexOf("wood") === -1) {
                  _ovCnt++;
                }
              }
              _inTunnel = (_ovCnt >= 2);
            } catch (_eTunCk) {
              _inTunnel = false;
            }
          }
          let _skipCenterBuild = _sb_isProtectedInfraCoord(_sb_p, _wx, _wz, _sb_ops);

          if (!_skipCenterBuild) {
            if (_steppedUp && _segState.cursor > 0) {
              let _tPrevU = (_segState.cursor - 1) / _steps;
              let _pwxU = Math.round(_A.x + _adx * _tPrevU);
              let _pwzU = Math.round(_A.z + _adz * _tPrevU);
              for (let _pu = -2; _pu <= 2; _pu++) {
                let _sux = Math.round(_pwxU + _nx * _pu);
                let _suz = Math.round(_pwzU + _nz * _pu);
                let _isCurbU = (Math.abs(_pu) === 2);
                if (!_sb_isProtectedInfraCoord(_sb_p, _sux, _suz, _sb_ops)) {
                  let _prevIdU = _isCurbU ? String(_sb_lvl.getBlock(_sux, _prevDeckY, _suz).id || "") : "";
                  let _prevUpIdU = (_isCurbU && (_prevIdU === "minecraft:polished_deepslate" || _prevIdU === "minecraft:deepslate_bricks"))
                    ? String(_sb_lvl.getBlock(_sux, _prevDeckY + 1, _suz).id || "")
                    : "";
                  let _keepRailU = _isCurbU && (
                    _prevIdU.indexOf("_wall") >= 0 ||
                    _prevIdU === "minecraft:sea_lantern" ||
                    _prevIdU === "mcwlights:square_wall_lamp" ||
                    _prevUpIdU === "mcwlights:square_wall_lamp" ||
                    _prevUpIdU === "minecraft:sea_lantern"
                  );
                  if (!_keepRailU) {
                    try { _sb_lvl.getBlock(_sux, _prevDeckY, _suz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eSuSl) {}
                    _sb_clearColumnAir(_sb_lvl, _sux, _suz, _prevDeckY + 1, _prevDeckY + 7, _mp);
                  }
                }
                if (_isDiag) {
                  let _suxD = _sux + (_ux >= 0 ? 1 : -1);
                  if (!_sb_isProtectedInfraCoord(_sb_p, _suxD, _suz, _sb_ops)) {
                    let _prevIdUD = _isCurbU ? String(_sb_lvl.getBlock(_suxD, _prevDeckY, _suz).id || "") : "";
                    let _prevUpIdUD = (_isCurbU && (_prevIdUD === "minecraft:polished_deepslate" || _prevIdUD === "minecraft:deepslate_bricks"))
                      ? String(_sb_lvl.getBlock(_suxD, _prevDeckY + 1, _suz).id || "")
                      : "";
                    let _keepRailUD = _isCurbU && (
                      _prevIdUD.indexOf("_wall") >= 0 ||
                      _prevIdUD === "minecraft:sea_lantern" ||
                      _prevIdUD === "mcwlights:square_wall_lamp" ||
                      _prevUpIdUD === "mcwlights:square_wall_lamp" ||
                      _prevUpIdUD === "minecraft:sea_lantern"
                    );
                    if (!_keepRailUD) {
                      try { _sb_lvl.getBlock(_suxD, _prevDeckY, _suz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eSuSlD) {}
                      _sb_clearColumnAir(_sb_lvl, _suxD, _suz, _prevDeckY + 1, _prevDeckY + 7, _mp);
                    }
                  }
                }
              }
            }
            for (let _perp = -2; _perp <= 2; _perp++) {
              let _bx = Math.round(_wx + _nx * _perp);
              let _bz = Math.round(_wz + _nz * _perp);
              if (_sb_isProtectedInfraCoord(_sb_p, _bx, _bz, _sb_ops)) continue;
              let _isCurb = (Math.abs(_perp) === 2);

              let _placeDeckCol = function (_tx, _tz, _curbFlag, _isGapFill) {
                let _deckPref = _curbFlag
                  ? "minecraft:polished_deepslate"
                  : ((_perp === 0 && (_segState.cursor % 4 === 0)) ? "factory_blocks:hazard" : "minecraft:gray_concrete");
                let _deckFb = _curbFlag
                  ? "minecraft:polished_deepslate"
                  : ((_perp === 0 && (_segState.cursor % 4 === 0)) ? "minecraft:deepslate_tiles" : "minecraft:gray_concrete");
                _sb_safeSetBlock(_sb_lvl, _tx, _deckY - 1, _tz, _deckPref, _deckFb);
                if (_isBridgeSpan) {
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY - 2, _tz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
                }
                let _placeSlabHere = (_steppedDown && (!_curbFlag || !_isBridgeSpan));
                if (_placeSlabHere) {
                  _sb_lvl.getBlock(_tx, _deckY, _tz).set("minecraft:deepslate_tile_slab", { type: "bottom" });
                }
                let _airStart = _placeSlabHere ? (_deckY + 1) : _deckY;
                _sb_clearColumnAir(_sb_lvl, _tx, _tz, _airStart, _inTunnel ? (_deckY + 6) : (_deckY + 10), _mp);
                if (_inTunnel && _curbFlag && _segState.cursor % 10 === 0 && !_isGapFill) {
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY, _tz, "minecraft:sea_lantern", "minecraft:glowstone");
                }
                if (_isBridgeSpan) {
                  if (_curbFlag) {
                    if (_segState.cursor % 8 === 0 && !_isGapFill) {
                      _sb_safeSetBlock(_sb_lvl, _tx, _deckY, _tz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
                      if (_perp === 2) {
                        _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 1, _tz, "mcwlights:square_wall_lamp", "minecraft:sea_lantern");
                      } else {
                        _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 1, _tz, "minecraft:sea_lantern", "minecraft:sea_lantern");
                      }
                    } else if (!_isGapFill) {
                      _sb_safeSetBlock(_sb_lvl, _tx, _deckY, _tz, "minecraft:deepslate_brick_wall", "minecraft:cobblestone_wall");
                    }
                    if (_segState.cursor % 10 === 0 && !_isGapFill) {
                      _sb_fillBridgePier(_sb_lvl, _tx, _deckY, _tz);
                    }
                  }
                } else {
                  _sb_fillFoundationSkirt(_sb_lvl, _tx, _deckY, _tz, _curbFlag);
                  if (_curbFlag && _segState.cursor % 12 === 0 && !_isGapFill) {
                    let _sideOutX = Math.round(_tx + (_perp >= 0 ? _nx : -_nx));
                    let _sideOutZ = Math.round(_tz + (_perp >= 0 ? _nz : -_nz));
                    let _sideGy = _sb_findNaturalSurfaceY(_sb_lvl, _sideOutX, _sideOutZ, _deckY);
                    if (!isNaN(_sideGy) && (_deckY - _sideGy) >= 3 && (_deckY - _sideGy) <= 14) {
                      let _ladFace = (Math.abs(_nx) >= Math.abs(_nz))
                        ? (_perp >= 0 ? (_nx >= 0 ? "east" : "west") : (_nx >= 0 ? "west" : "east"))
                        : (_perp >= 0 ? (_nz >= 0 ? "south" : "north") : (_nz >= 0 ? "north" : "south"));
                      let _loS = Math.max(48, _sideGy);
                      for (let _ly = _loS; _ly < _deckY; _ly++) {
                        try {
                          _sb_safeSetBlock(_sb_lvl, _tx, _ly, _tz, "minecraft:polished_deepslate", "minecraft:stone_bricks");
                          _sb_lvl.getBlock(_sideOutX, _ly, _sideOutZ).set("minecraft:ladder", { facing: _ladFace });
                        } catch (_eRoadLad) {}
                      }
                    }
                  }
                }
              };

              _placeDeckCol(_bx, _bz, _isCurb, false);
              if (_isDiag) {
                let _gx = _bx + (_ux >= 0 ? 1 : -1);
                if (!_sb_isProtectedInfraCoord(_sb_p, _gx, _bz, _sb_ops)) {
                  if (!_isCurb) {
                    _placeDeckCol(_gx, _bz, false, true);
                  } else {
                    let _gCurId = String(_sb_lvl.getBlock(_gx, _deckY - 1, _bz).id);
                    let _gTopId = String(_sb_lvl.getBlock(_gx, _deckY, _bz).id);
                    if (_gCurId !== "minecraft:gray_concrete" && _gCurId !== "factory_blocks:hazard" && _gCurId !== "minecraft:deepslate_tiles" && _gTopId !== "minecraft:deepslate_tile_slab") {
                      _placeDeckCol(_gx, _bz, true, true);
                    }
                  }
                }
              }
            }
            if (!_inTunnel) {
              let _sideOffs = [-3, 3];
              for (let _si = 0; _si < _sideOffs.length; _si++) {
                let _sx = Math.round(_wx + _nx * _sideOffs[_si]);
                let _sz = Math.round(_wz + _nz * _sideOffs[_si]);
                if (_sb_isProtectedInfraCoord(_sb_p, _sx, _sz, _sb_ops)) continue;
                for (let _fy = _deckY; _fy <= _deckY + 10; _fy++) {
                  try {
                    let _fbId = String(_sb_lvl.getBlock(_sx, _fy, _sz).id || "");
                    if (_fbId.indexOf("leaves") !== -1 || _fbId.indexOf("log") !== -1 || _fbId.indexOf("vine") !== -1 || _fbId.indexOf("azalea") !== -1) {
                      _sb_lvl.getBlock(_sx, _fy, _sz).set("minecraft:air");
                    }
                  } catch (_eFolTrim) {}
                }
              }
            }
          }

          _segState.cols.push({ x: _wx, y: _deckY, z: _wz, nx: _nx, nz: _nz, bridge: Boolean(_isBridgeSpan) });
          if (_segState.cursor % 8 === 0 || _segState.cursor === _steps) {
            _segState.wps.push({ x: _wx, y: _deckY, z: _wz });
          }
          _segState.lastDeckY = _deckY;
          _segState.cursor++;
          _budget--;
        }
        _sb_p.putInt(_curKey, _segState.cursor);
        if (_segState.lastDeckY !== null) _sb_p.putInt(_yKey, _segState.lastDeckY);
      }

      if (_segState.cols.length === 0 && _segState.cursor > 0) {
        let _maxSample = Math.min(_steps, _segState.cursor);
        let _recY = (_A.yHint !== null && _A.yHint !== undefined) ? Number(_A.yHint) : _sb_cy;
        for (let _ws = 0; _ws <= _maxSample; _ws++) {
          let _wt = _ws / _steps;
          let _wpx = Math.round(_A.x + _adx * _wt);
          let _wpz = Math.round(_A.z + _adz * _wt);
          if (!_sb_lvl.isLoaded(new _Pos(_wpx, 64, _wpz))) break;
          let _wpy = _recY;
          let _foundDeck = false;
          for (let _syTry = _recY + 4; _syTry >= _recY - 4; _syTry--) {
            let _bidR = String(_sb_lvl.getBlock(_wpx, _syTry, _wpz).id || "");
            if (_bidR === "minecraft:deepslate_tile_slab") {
              _wpy = _syTry;
              _foundDeck = true;
              break;
            }
            if (_bidR === "minecraft:gray_concrete" || _bidR === "factory_blocks:hazard" || _bidR === "minecraft:deepslate_tiles") {
              _wpy = _syTry + 1;
              _foundDeck = true;
              break;
            }
          }
          if (!_foundDeck) {
            _wpy = _sb_findSafeSurfaceStepY(_sb_lvl, _wpx, _wpz, _recY);
          }
          _recY = _wpy;
          let _isBrCurbR = function (_pSign) {
            let _cxR = Math.round(_wpx + _nx * (2 * _pSign));
            let _czR = Math.round(_wpz + _nz * (2 * _pSign));
            let _cIdR = String(_sb_lvl.getBlock(_cxR, _wpy, _czR).id || "");
            if (_cIdR === "minecraft:deepslate_brick_wall" || _cIdR === "minecraft:cobblestone_wall" ||
                _cIdR === "mcwlights:square_wall_lamp" || _cIdR === "minecraft:sea_lantern") {
              return true;
            }
            if (_cIdR === "minecraft:polished_deepslate" || _cIdR === "minecraft:deepslate_bricks") {
              let _cUpIdR = String(_sb_lvl.getBlock(_cxR, _wpy + 1, _czR).id || "");
              if (_cUpIdR === "mcwlights:square_wall_lamp" || _cUpIdR === "minecraft:sea_lantern") {
                return true;
              }
            }
            return false;
          };
          let _isBrR = _isBrCurbR(1) || _isBrCurbR(-1);
          _segState.cols.push({ x: _wpx, y: _wpy, z: _wpz, nx: _nx, nz: _nz, bridge: _isBrR });
          if (_segState.wps.length === 0 || _ws % 8 === 0 || _ws === _maxSample) {
            if (_ws % 8 === 0 || _ws === _maxSample) {
              _segState.wps.push({ x: _wpx, y: _wpy, z: _wpz });
            }
          }
        }
      }

      for (let _wi = 0; _wi < _segState.wps.length; _wi++) {
        _laneWps.push(_segState.wps[_wi]);
      }
      for (let _ci = 0; _ci < _segState.cols.length; _ci++) {
        _laneCols.push(_segState.cols[_ci]);
      }
    }
    _sb_wfSegmentCache.waypointsByLane[_ln] = _laneWps;
    _sb_wfSegmentCache.colsByLane[_ln] = _laneCols;
  }
}

function _sb_moveLaneUnitToward(_sb_lvl, _sb_ent, _sb_lane, _sb_destPos, _sb_speed, _sb_tick) {
  let _ex = Number(_sb_ent.x);
  let _ey = Number(_sb_ent.y);
  let _ez = Number(_sb_ent.z);
  let _dx = (_sb_destPos.x + 0.5) - _ex;
  let _dz = (_sb_destPos.z + 0.5) - _ez;
  let _dist = Math.hypot(_dx, _dz);
  if (_dist <= 2.0) return;

  let _ux = _dx / _dist;
  let _uz = _dz / _dist;
  let _Pos = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.core.BlockPos") : _sb_cls("net.minecraft.core.BlockPos");
  let _wps = (_sb_wfSegmentCache.waypointsByLane && _sb_wfSegmentCache.waypointsByLane[_sb_lane]) || [];
  let _chosenWp = null;
  let _bestWpScore = 1e18;

  for (let _wi = 0; _wi < _wps.length; _wi++) {
    let _wp = _wps[_wi];
    let _wx = (_wp.x + 0.5) - _ex;
    let _wz = (_wp.z + 0.5) - _ez;
    let _dot = _wx * _ux + _wz * _uz;
    if (_dot <= 4.0) continue;
    let _wDist = Math.hypot(_wx, _wz);
    if (_wDist < 5.0 || _wDist > 28.0) continue;
    if (!_sb_lvl.isLoaded(new _Pos(_wp.x, 64, _wp.z))) continue;
    if (_wDist < _bestWpScore) {
      _bestWpScore = _wDist;
      _chosenWp = _wp;
    }
  }

  let _tx, _ty, _tz;
  if (_chosenWp) {
    _tx = _chosenWp.x + 0.5;
    _ty = _chosenWp.y;
    _tz = _chosenWp.z + 0.5;
  } else {
    let _step = Math.min(16.0, _dist);
    let _sx = Math.floor(_ex + _ux * _step);
    let _sz = Math.floor(_ez + _uz * _step);
    let _sy = _sb_lvl.isLoaded(new _Pos(_sx, 64, _sz)) ? _sb_findSafeSurfaceStepY(_sb_lvl, _sx, _sz, _ey) : _ey;
    _tx = _sx + 0.5;
    _ty = _sy;
    _tz = _sz + 0.5;
  }

  let _nav = _sb_ent.getNavigation();
  if (_nav) _nav.moveTo(_tx, _ty, _tz, _sb_speed);

  let _uid = String(_sb_ent.uuid);
  let _st = _sb_wfSegmentCache.stuckByUuid[_uid];
  if (!_st) {
    _sb_wfSegmentCache.stuckByUuid[_uid] = { x: _ex, y: _ey, z: _ez, stuckTicks: 0, offDeckTicks: 0, lastSeen: _sb_tick };
    return;
  }
  let _movedH = Math.hypot(_ex - _st.x, _ez - _st.z);
  let _movedY = Math.abs(_ey - _st.y);
  let _inWater = false;
  try { _inWater = (typeof _sb_ent.isInWater === "function") && _sb_ent.isInWater(); } catch (_eIw) {}

  if ((_movedH < 1.2 && _movedY < 1.0) || _inWater) {
    _st.stuckTicks += 40;
  } else {
    _st.stuckTicks = 0;
  }

  let _expectedDeckY = _chosenWp ? _chosenWp.y : _ty;
  let _refDeckY = _expectedDeckY;
  if (_wps.length > 0) {
    let _nearD2 = 1e18;
    let _nearWp = null;
    for (let _nwi = 0; _nwi < _wps.length; _nwi++) {
      let _nw = _wps[_nwi];
      let _nd2 = Math.pow(_nw.x - _ex, 2) + Math.pow(_nw.z - _ez, 2);
      if (_nd2 < _nearD2) { _nearD2 = _nd2; _nearWp = _nw; }
    }
    if (_nearWp && _nearD2 <= (16 * 16)) {
      _refDeckY = Math.min(_expectedDeckY, _nearWp.y);
    }
  }
  if (_ey < (_refDeckY - 4.0) && (_ey - _st.y) < 0.75) {
    _st.offDeckTicks = (_st.offDeckTicks || 0) + 40;
  } else {
    _st.offDeckTicks = 0;
  }
  _st.x = _ex;
  _st.y = _ey;
  _st.z = _ez;
  _st.lastSeen = _sb_tick;

  let _fallenLow = (_ey < (_refDeckY - 4.0) && ((_st.offDeckTicks || 0) >= 80 || _st.stuckTicks >= 80));

  if (_st.stuckTicks >= 200 || _fallenLow || (_inWater && _st.stuckTicks >= 40)) {
    let _recWp = _chosenWp;
    if (!_recWp && _wps.length > 0) {
      let _nearD2 = 1e18;
      for (let _wi2 = 0; _wi2 < _wps.length; _wi2++) {
        let _wp2 = _wps[_wi2];
        if (!_sb_lvl.isLoaded(new _Pos(_wp2.x, 64, _wp2.z))) continue;
        let _d2 = Math.pow(_wp2.x - _ex, 2) + Math.pow(_wp2.z - _ez, 2);
        if (_d2 < _nearD2) { _nearD2 = _d2; _recWp = _wp2; }
      }
    }
    let _rxT = _recWp ? (_recWp.x + 0.5) : _tx;
    let _ryT = _recWp ? (_recWp.y + 0.25) : (_ty + 0.25);
    let _rzT = _recWp ? (_recWp.z + 0.5) : _tz;
    // Guarantee dry landing spot if rescue point itself happens to be submerged
    try {
      let _bRec = String(_sb_lvl.getBlock(Math.floor(_rxT), Math.floor(_ryT), Math.floor(_rzT)).id || "");
      let _bBelow = String(_sb_lvl.getBlock(Math.floor(_rxT), Math.floor(_ryT) - 1, Math.floor(_rzT)).id || "");
      if (_sb_isWaterLikeId(_bRec) || _sb_isWaterLikeId(_bBelow)) {
        let _padX = Math.floor(_rxT), _padZ = Math.floor(_rzT);
        let _foundDry = false;
        for (let _dxP = -2; _dxP <= 2 && !_foundDry; _dxP++) {
          for (let _dzP = -2; _dzP <= 2 && !_foundDry; _dzP++) {
            let _surfP = _sb_sampleTerrainProfile(_sb_lvl, _padX + _dxP, _padZ + _dzP);
            if (_surfP && !_surfP.isWater) {
              let _candY = (_surfP.groundY !== undefined) ? _surfP.groundY : _surfP.y;
              if (isFinite(Number(_candY))) {
                _rxT = _padX + _dxP + 0.5;
                _ryT = Number(_candY) + 0.25;
                _rzT = _padZ + _dzP + 0.5;
                _foundDry = true;
              }
            }
          }
        }
      }
    } catch (_eDryChk) {}
    if (!isFinite(Number(_rxT)) || !isFinite(Number(_ryT)) || !isFinite(Number(_rzT))) {
      _rxT = _ex;
      _ryT = isFinite(_ey) ? _ey : 64.0;
      _rzT = _ez;
    }
    try { if (_nav && typeof _nav.stop === "function") _nav.stop(); } catch (_eNs) {}
    _sb_safeSetEntityPos(_sb_ent, _rxT, _ryT, _rzT);
    try { if (typeof _sb_ent.resetFallDistance === "function") _sb_ent.resetFallDistance(); } catch (_eRf) {}
    _st.stuckTicks = 0;
    _st.offDeckTicks = 0;
    _st.x = _rxT;
    _st.y = _ryT;
    _st.z = _rzT;
  } else if (_st.stuckTicks >= 120) {
    try { if (_nav && typeof _nav.stop === "function") _nav.stop(); } catch (_eNs2) {}
    try {
      if (typeof _sb_ent.getJumpControl === "function" && _sb_ent.getJumpControl()) {
        _sb_ent.getJumpControl().jump();
      }
    } catch (_eJc) {}
    if (_nav) _nav.moveTo(_tx, _ty, _tz, _sb_speed);
  }
}

function _sb_rescueWaterStuckUnits(_sb_lvl, _ents, _laneTargets, _sb_tick, _isFriendly) {
  if (!_sb_lvl || !_ents || _ents.length === 0) return;
  let _Pos = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.core.BlockPos") : _sb_cls("net.minecraft.core.BlockPos");
  let _lanes = ["north", "center", "south"];
  for (let _ui = 0; _ui < _ents.length; _ui++) {
    let _u = _ents[_ui];
    if (!_u || !_u.isAlive()) continue;
    let _inW = false;
    try { _inW = (typeof _u.isInWater === "function") && _u.isInWater(); } catch (_eIwU) {}
    if (!_inW) continue;
    let _ux = Number(_u.x), _uy = Number(_u.y), _uz = Number(_u.z);
    let _uLane = "center";
    for (let _li = 0; _li < _lanes.length; _li++) {
      if (_u.tags && _u.tags.contains("sb_lane_id_" + _lanes[_li])) { _uLane = _lanes[_li]; break; }
    }
    let _tPos = _laneTargets[_uLane] || _laneTargets["center"];
    let _wps = (_sb_wfSegmentCache && _sb_wfSegmentCache.waypointsByLane && _sb_wfSegmentCache.waypointsByLane[_uLane]) || [];
    let _bestWp = null, _bestD2 = 24 * 24;
    for (let _wi = 0; _wi < _wps.length; _wi++) {
      let _wp = _wps[_wi];
      if (!_sb_lvl.isLoaded(new _Pos(_wp.x, 64, _wp.z))) continue;
      let _d2 = Math.pow(_wp.x - _ux, 2) + Math.pow(_wp.z - _uz, 2);
      if (_d2 < _bestD2) { _bestD2 = _d2; _bestWp = _wp; }
    }
    if (_bestWp) {
      try { if (typeof _u.getNavigation === "function" && _u.getNavigation()) _u.getNavigation().stop(); } catch (_eNsW) {}
      _sb_safeSetEntityPos(_u, _bestWp.x + 0.5, Number(_bestWp.y) + 0.25, _bestWp.z + 0.5);
      try { if (typeof _u.resetFallDistance === "function") _u.resetFallDistance(); } catch (_eRfW2) {}
    } else if (_tPos) {
      // Hop toward target onto nearest dry bank within 8 blocks or place 3x3 stone step pad on surface
      let _dx = _tPos.x - _ux, _dz = _tPos.z - _uz;
      let _len = Math.max(1.0, Math.hypot(_dx, _dz));
      let _nx = Math.round(_ux + (_dx / _len) * 5.0);
      let _nz = Math.round(_uz + (_dz / _len) * 5.0);
      if (_sb_lvl.isLoaded(new _Pos(_nx, 64, _nz))) {
        let _prof = _sb_sampleTerrainProfile(_sb_lvl, _nx, _nz);
        let _rawLandY = _prof ? ((_prof.groundY !== undefined) ? _prof.groundY : _prof.y) : Math.round(_uy + 1);
        let _landY = isFinite(Number(_rawLandY)) ? Number(_rawLandY) : Math.round(_uy + 1);
        if (_prof && _prof.isWater) {
          let _padY = Math.max(62, Math.floor(_uy));
          for (let _px = -1; _px <= 1; _px++) {
            for (let _pz = -1; _pz <= 1; _pz++) {
              try { _sb_lvl.getBlock(_nx + _px, _padY, _nz + _pz).set("minecraft:polished_deepslate_slab"); } catch (_eSlab) {}
            }
          }
          _landY = _padY + 1;
        }
        _sb_safeSetEntityPos(_u, _nx + 0.5, _landY + 0.25, _nz + 0.5);
        try { if (typeof _u.resetFallDistance === "function") _u.resetFallDistance(); } catch (_eRfB) {}
      }
    }
  }
}

function _sb_tickAbstractWarfrontPush(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  if (_sb_tick % 200 !== 0) return 0;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return 0;
  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  if (!_ops || _ops.length === 0) return 0;
  let _pls = _sb_srv.players;
  let _rawDayTime = (typeof _sb_lvl.dayTime === "function") ? Number(_sb_lvl.dayTime()) : Number(_sb_lvl.dayTime || 0);
  if (!isFinite(_rawDayTime)) _rawDayTime = 0;
  let _day = Math.max(0, Math.floor(_rawDayTime / 24000));
  let _lanes = ["north", "center", "south"];
  let _pushed = 0;

  for (let _li = 0; _li < _lanes.length; _li++) {
    let _ln = _lanes[_li];
    let _frontF = null;
    let _hasEnemyThreat = !_sb_p.getBoolean("sb_victory");
    let _hasEnemyOp = false;
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      let _op = _ops[_oi];
      if (_op.lane !== _ln) continue;
      if (_op.owner === "friendly") {
        if (!_frontF || _op.tier >= _frontF.tier) _frontF = _op;
      } else {
        _hasEnemyOp = true;
      }
    }
    if (!_frontF || (!_hasEnemyOp && !_hasEnemyThreat)) continue;

    // Only abstract-push when no player is within active 265m simulation range
    let _nearPl = false;
    if (_pls) {
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _d2 = Math.pow(Number(_pl.x) - _frontF.x, 2) + Math.pow(Number(_pl.z) - _frontF.z, 2);
        if (_d2 <= (265 * 265)) { _nearPl = true; break; }
      }
    }
    if (_nearPl) continue;

    let _truceKeyA = "sb_wf_truce_until_" + _frontF.idx;
    let _truceUntilA = _sb_p.getInt(_truceKeyA);
    if (_truceUntilA > _sb_tick + 7200) {
      _truceUntilA = 0;
      _sb_p.putInt(_truceKeyA, 0);
    }
    if (_truceUntilA > _sb_tick) continue;

    let _fpKey = "sb_wf_ecap_fp_" + _frontF.idx;
    let _warnKey = "sb_wf_ewarn_" + _frontF.idx;
    let _stepFp = 55 + Math.min(35, _day * 4);
    let _nextFp = Math.min(1000, Number(_sb_p.getInt(_fpKey) || 0) + _stepFp);
    _sb_p.putInt(_fpKey, _nextFp);
    _pushed++;

    if (_nextFp >= 500 && _nextFp < 1000 && !_sb_p.getBoolean(_warnKey)) {
      _sb_p.putBoolean(_warnKey, true);
      let _pct = Math.floor(_nextFp / 10);
      try {
        _sb_srv.tell("§e[遠程戰報] §c無人值守哨站「§f" + _frontF.code + " " + _frontF.name + "§c」正遭敵營跨區反推 (進度 §e" + _pct + "%§c)！");
      } catch (_eTellW) {}
    } else if (_nextFp >= 1000) {
      _sb_p.putInt(_fpKey, 0);
      _sb_p.putBoolean(_warnKey, false);
      _sb_p.putString("sb_wf_owner_" + _frontF.idx, "enemy");
      _sb_p.putBoolean("sb_wf_pending_eflip_" + _frontF.idx, true);
      try {
        let _Pos = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.core.BlockPos") : _sb_cls("net.minecraft.core.BlockPos");
        if (_sb_lvl.isLoaded(new _Pos(_frontF.x, 64, _frontF.z))) {
          let _oyF = _sb_p.contains("sb_wf_y_" + _frontF.idx) ? _sb_p.getInt("sb_wf_y_" + _frontF.idx) : _sb_findSurfaceY(_sb_lvl, _frontF.x, _frontF.z);
          _sb_enemyCaptureOutpost(_sb_srv, _sb_lvl, _sb_p, _frontF, _oyF);
          _sb_p.putBoolean("sb_wf_pending_eflip_" + _frontF.idx, false);
        } else {
          _sb_srv.tell("§4[遠程失守] §c哨站「§f" + _frontF.code + " " + _frontF.name + "§c」因長期無人協防已遭敵營奪回！");
        }
      } catch (_eFlipOp) {}
      try { _sb_syncWorldWaypoints(_sb_srv, _sb_p, null); } catch (_eWpSyncA) {}
    }
  }
  return _pushed;
}

function _sb_spawnOutpostGuardRepulse(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_tick) {
  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _box = new _AABB(_sb_op.x - 26, _sb_oy - 12, _sb_op.z - 26, _sb_op.x + 26, _sb_oy + 18, _sb_op.z + 26);
  let _near = _sb_lvl.getEntitiesWithin(_box);
  let _guards = [];
  let _repulseNear = 0;
  for (let _ni = 0; _ni < _near.size(); _ni++) {
    let _e = _near.get(_ni);
    if (!_e || !_e.isAlive() || !_e.tags) continue;
    if (_e.tags.contains("sb_lane_friendly") || _e.tags.contains("sb_base_guard") || _e.tags.contains("sb_hired_guard")) {
      _guards.push(_e);
    } else if (_e.tags.contains("sb_elite_repulse")) {
      _repulseNear++;
    }
  }
  if (_guards.length < 2 || _repulseNear >= 5) return [];

  let _cdKey = "sb_wf_grepulse_cd_" + _sb_op.idx;
  if (_sb_p.contains(_cdKey) && (_sb_tick - _sb_p.getInt(_cdKey)) < 900) return [];
  _sb_p.putInt(_cdKey, _sb_tick);

  let _tier = Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
  let _sf = _sb_getOutpostStrengthFactor(_sb_p, _sb_op, _dayNum);

  let _squad = (_dayNum <= 2 && _tier <= 1)
    ? [
        { id: "minecraft:zombie", role: "vanguard", hp: 26 },
        { id: "minecraft:skeleton", role: "shooter", hp: 24 },
        { id: "minecraft:pillager", role: "raider", hp: 28 }
      ]
    : [
        { id: "minecraft:vindicator", role: "captain", hp: 45 + _tier * 10 },
        { id: "minecraft:vindicator", role: "captain", hp: 45 + _tier * 10 },
        { id: "minecraft:pillager", role: "shooter", hp: 34 + _tier * 6 }
      ];
  if (_guards.length >= 4 || _tier >= 2) {
    _squad.push({ id: "minecraft:ravager", role: "breaker", hp: 85 + _tier * 15 });
  }
  if (_guards.length >= 6 || _tier >= 3 || _sf.pastHalf) {
    _squad.push({ id: "mutantmonsters:mutant_zombie", role: "juggernaut", hp: 0 });
  }

  let _Comp = _sb_cls("net.minecraft.network.chat.Component");
  let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
  let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
  let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
  let _Attr = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
  let _spawnedMobs = [];

  for (let _si = 0; _si < _squad.length; _si++) {
    let _spSpec = _squad[_si];
    let _ang = (_si / _squad.length) * Math.PI * 2 + 0.35;
    let _dist = 6 + (_si % 3) * 2;
    let _sx = Math.round(_sb_op.x + Math.cos(_ang) * _dist);
    let _sz = Math.round(_sb_op.z + Math.sin(_ang) * _dist);
    let _sy = _sb_oy;
    try { _sy = _sb_findSafeBuildY(_sb_lvl, _sx, _sz).y; } catch (_eSyR) {}
    try {
      let _m = _sb_lvl.createEntity(_spSpec.id);
      if (!_m) continue;
      _m.setPosition(_sx + 0.5, _sy, _sz + 0.5);
      _m.addTag("sb_lane_enemy");
      _m.addTag("sb_cap_defender");
      _m.addTag("sb_elite_repulse");
      _m.addTag("sb_lane_id_" + _sb_op.lane);
      _m.setCustomName(_Comp.literal("§4[Lv" + _tier + " 敵營反推菁英]"));
      _m.setCustomNameVisible(true);
      if (_spSpec.hp > 0) {
        try {
          let _hpA = _m.getAttribute(_Attr.MAX_HEALTH);
          if (_hpA) {
            let _scaledHp = Math.round(_spSpec.hp * Math.min(2.2, Math.max(1.0, _sf.dayMult)));
            _hpA.setBaseValue(_scaledHp);
            _m.setHealth(_scaledHp);
          }
        } catch (_eHpR) {}
      }
      _m.spawn();
      if (_spSpec.role === "captain") {
        try {
          _m.setItemSlot(_EqSlot.HEAD, Item.of((_tier >= 3 || _sf.pastHalf) ? "minecraft:diamond_helmet" : "minecraft:iron_helmet"));
          _m.setItemSlot(_EqSlot.CHEST, Item.of((_tier >= 3 || _sf.pastHalf) ? "minecraft:diamond_chestplate" : "minecraft:iron_chestplate"));
          _m.setItemSlot(_EqSlot.MAINHAND, Item.of((_tier >= 3 || _sf.pastHalf) ? "minecraft:diamond_axe" : "minecraft:iron_axe"));
        } catch (_eGearC) {}
      } else if (_spSpec.role === "shooter") {
        try {
          _m.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:iron_helmet"));
          _m.setItemSlot(_EqSlot.CHEST, Item.of("minecraft:iron_chestplate"));
          _m.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:crossbow"));
        } catch (_eGearS) {}
      } else {
        _sb_equipDefaultMobWeapon(_m);
      }
      try {
        _m.addEffect(new _MobEff(_MobEffs.FIRE_RESISTANCE, -1, 0, true, false));
        _m.addEffect(new _MobEff(_MobEffs.MOVEMENT_SPEED, -1, 0, true, false));
        if (_spSpec.role === "captain") {
          _m.addEffect(new _MobEff(_MobEffs.DAMAGE_BOOST, -1, 0, true, false));
        }
      } catch (_eEffR) {}
      let _tgtG = _guards[_si % _guards.length];
      if (_tgtG && typeof _tgtG.isAlive === "function" && _tgtG.isAlive()) {
        if (typeof _m.setTarget === "function") _m.setTarget(_tgtG);
        try { _m.getNavigation().moveTo(_tgtG, 1.2); } catch (_eNavR) {}
      }
      _spawnedMobs.push(_m);
    } catch (_eRepSpawn) {}
  }

  if (_spawnedMobs.length > 0 && (_tier >= 3 || _dayNum >= 10) && typeof _sb_spawnAntiArmorTrooper === "function") {
    try {
      let _aaRep = _sb_spawnAntiArmorTrooper(_sb_lvl, _sb_op.x + 8, _sb_oy, _sb_op.z - 8, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
      if (_aaRep) _spawnedMobs.push(_aaRep);
    } catch (_eAaRep) {}
  }

  if (_spawnedMobs.length > 0) {
    try { _sb_srv.runCommandSilent("playsound minecraft:event.raid.horn hostile @a " + _sb_op.x + " " + _sb_oy + " " + _sb_op.z + " 1.4 0.9"); } catch (_eSndR) {}
    let _msgCdK = "sb_wf_grepulse_msg_" + _sb_op.idx;
    if (!_sb_p.contains(_msgCdK) || (_sb_tick - _sb_p.getInt(_msgCdK)) >= 300) {
      _sb_p.putInt(_msgCdK, _sb_tick);
      let _pls = _sb_srv.players;
      if (_pls) {
        for (let _pi = 0; _pi < _pls.size(); _pi++) {
          let _pl = _pls.get(_pi);
          if (!_pl) continue;
          let _d2 = Math.pow(Number(_pl.x) - _sb_op.x, 2) + Math.pow(Number(_pl.z) - _sb_op.z, 2);
          if (_d2 <= (96 * 96) && typeof _pl.tell === "function") {
            _pl.tell("§c[敵營反撲] §f我方衛兵逼近「§e" + _sb_op.code + " " + _sb_op.name + "§f」，敵營緊急派出 §4" + _spawnedMobs.length + " 名菁英反推部隊§f 反壓戰線！");
          }
        }
      }
    }
  }
  return _spawnedMobs;
}

function _sb_tickWarfrontLane(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_tod, _sb_testPl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;

  try { _sb_tickAbstractWarfrontPush(_sb_srv, _sb_lvl, _sb_p, _sb_tick); } catch (_eAbsWf) {}

  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  let _pls = _sb_srv.players;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _rz = _sb_p.getInt("sb_citadel_z");

  let _activeOps = [];
  for (let _oi = 0; _oi < _ops.length; _oi++) {
    let _op = _ops[_oi];
    let _near = (Math.hypot(_op.x - _cx, _op.z - _cz) <= 265.0);
    if (!_near && _pls) {
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _d2 = Math.pow(Number(_pl.x) - _op.x, 2) + Math.pow(Number(_pl.z) - _op.z, 2);
        if (_d2 <= (265 * 265)) { _near = true; break; }
      }
    }
    if (!_near && _sb_testPl) {
      let _td2 = Math.pow(Number(_sb_testPl.x) - _op.x, 2) + Math.pow(Number(_sb_testPl.z) - _op.z, 2);
      if (_td2 <= (265 * 265)) _near = true;
    }
    if (!_near) continue;

    if (!_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
      if (_sb_isOutpostFootprintLoaded(_sb_lvl, _op.x, _op.z)) {
        let _matY = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _op);
        if (_matY !== null && _matY !== undefined) {
          _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
        } else {
          continue;
        }
      } else {
        continue;
      }
    }
    let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : _sb_findSurfaceY(_sb_lvl, _op.x, _op.z);
    if (_sb_isOutpostFootprintLoaded(_sb_lvl, _op.x, _op.z)) {
      let _f1 = String(_sb_lvl.getBlock(_op.x + 3, _oy - 1, _op.z + 3).id || "");
      let _f2 = String(_sb_lvl.getBlock(_op.x - 3, _oy - 1, _op.z - 3).id || "");
      if (_f1 !== "minecraft:polished_deepslate" && _f1 !== "minecraft:gray_concrete" &&
          _f2 !== "minecraft:polished_deepslate" && _f2 !== "minecraft:gray_concrete") {
        _sb_p.putBoolean("sb_wf_built_" + _op.idx, false);
        let _reY = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _op);
        if (_reY !== null && _reY !== undefined) _oy = _reY;
      }
    }
    if (_sb_p.getBoolean("sb_wf_pending_eflip_" + _op.idx)) {
      _sb_p.putBoolean("sb_wf_pending_eflip_" + _op.idx, false);
      try { _sb_enemyCaptureOutpost(_sb_srv, _sb_lvl, _sb_p, _op, _oy); } catch (_ePendE) {}
    }

    // Self-heal indestructible outpost cores (cannot capture by mining or explosions)
    let _wantBase = (_op.owner === "friendly") ? "minecraft:iron_block" : "minecraft:crying_obsidian";
    let _wantTop = (_op.owner === "friendly") ? "minecraft:emerald_block" : "minecraft:redstone_block";
    if (_sb_isAirId(String(_sb_lvl.getBlock(_op.x, _oy, _op.z).id))) {
      _sb_lvl.getBlock(_op.x, _oy, _op.z).set(_wantBase);
    }
    if (String(_sb_lvl.getBlock(_op.x, _oy + 1, _op.z).id) !== _wantTop) {
      _sb_lvl.getBlock(_op.x, _oy + 1, _op.z).set(_wantTop);
    }
    _activeOps.push({ op: _op, oy: _oy });
  }
  if (_activeOps.length === 0) return;

  try {
    _sb_ensureWarfrontLaneSegments(_sb_srv, _sb_lvl, _sb_p, _ops, _cx, _cy, _cz, _rx, _rz, _sb_testPl);
  } catch (_eSeg) {
    console.warn("[StarfallBastion] Warfront bridge segment error: " + _eSeg);
  }

  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _laneF = [];
  let _laneE = [];
  let _seen = {};
  for (let _ai = 0; _ai < _activeOps.length; _ai++) {
    let _ao = _activeOps[_ai];
    let _box = new _AABB(_ao.op.x - 160, _ao.oy - 24, _ao.op.z - 160, _ao.op.x + 160, _ao.oy + 40, _ao.op.z + 160);
    let _ents = _sb_lvl.getEntitiesWithin(_box);
    for (let _ei = 0; _ei < _ents.size(); _ei++) {
      let _e = _ents.get(_ei);
      if (!_e || !_e.isAlive() || !_e.tags) continue;
      let _u = String(_e.uuid);
      if (_seen[_u]) continue;
      _seen[_u] = true;
      if (_e.tags.contains("sb_lane_friendly")) _laneF.push(_e);
      else if (_e.tags.contains("sb_lane_enemy") || _e.tags.contains("sb_cap_defender") || _e.tags.contains("sb_citadel_raider") || _e.tags.contains("sb_aa_trooper")) _laneE.push(_e);
    }
  }

  let _wfScale = _sb_getPlayerMobScale(_sb_srv, _sb_p);
  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
  let _troopLv = _sb_getTroopLevel(_sb_p);
  let _friendlyLaneCap = [18, 28, 38, 50, 64][_troopLv - 1];
  let _friendlyPerOutpost = [2, 2, 3, 4, 4][_troopLv - 1];
  let _baseEnemyCap = Math.min(110, Math.round(48 * _wfScale.capMult * (1.0 + Math.min(0.60, (_dayNum - 1) * 0.025))));
  let _enemyLaneCap = (_dayNum <= 2) ? Math.min(22, _baseEnemyCap) : ((_dayNum === 3) ? Math.min(32, _baseEnemyCap) : _baseEnemyCap);
  let _baseEnemyWave = Math.min(10, 5 + Math.floor(_wfScale.players / 2));
  let _enemyPerWave = (_dayNum <= 2) ? 2 : ((_dayNum === 3) ? 3 : _baseEnemyWave);
  let _lastWave = _sb_p.contains("sb_wf_last_wave_tick") ? _sb_p.getInt("sb_wf_last_wave_tick") : 0;
  let _isDay = (_sb_tod < 12000);
  let _day1Grace = (_dayNum === 1 && _isDay);
  let _fTypes = (_troopLv >= 2)
    ? ["recruits:recruit_shieldman", "recruits:crossbowman", "recruits:recruit", "recruits:bowman"]
    : ["recruits:recruit", "recruits:bowman"];
  let _garrisonBonusSum = 0;
  for (let _giB = 0; _giB < _activeOps.length; _giB++) {
    let _aoB = _activeOps[_giB];
    if (_aoB.op.owner === "friendly" && _sb_p.getBoolean("sb_wf_built_" + _aoB.op.idx)) {
      _garrisonBonusSum += Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_garrison_lv_" + _aoB.op.idx)));
    }
  }
  let _effectiveLaneCap = _friendlyLaneCap + _garrisonBonusSum * 2;
  let _fGolemCnt = 0;
  for (let _fiG = 0; _fiG < _laneF.length; _fiG++) {
    if (String(_laneF[_fiG].type || "") === "minecraft:iron_golem") _fGolemCnt++;
  }

  if (_lastWave === 0 || (_sb_tick - _lastWave) >= 360) {
    _sb_p.putInt("sb_wf_last_wave_tick", _sb_tick);
    for (let _ai = 0; _ai < _activeOps.length; _ai++) {
      let _ao = _activeOps[_ai];
      if (_ao.op.owner === "friendly") {
        let _gLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_garrison_lv_" + _ao.op.idx)));
        let _localF = 0;
        let _localGolems = 0;
        for (let _lfi = 0; _lfi < _laneF.length; _lfi++) {
          let _lfEnt = _laneF[_lfi];
          if (_lfEnt && _lfEnt.isAlive() && Math.hypot(Number(_lfEnt.x) - _ao.op.x, Number(_lfEnt.z) - _ao.op.z) <= 36) {
            _localF++;
            if (String(_lfEnt.type || "") === "minecraft:iron_golem") _localGolems++;
          }
        }
        let _localFCap = _friendlyPerOutpost + _gLv * 2 + 2;
        let _fWant = (_isDay ? _friendlyPerOutpost : Math.max(1, Math.floor(_friendlyPerOutpost / 2))) + _gLv;
        let _fTypesOp = (_gLv >= 2)
          ? ["recruits:recruit_shieldman", "recruits:crossbowman", "recruits:recruit_shieldman", "recruits:crossbowman"]
          : _fTypes;
        for (let _wiF = 0; _wiF < _fWant && _localF < _localFCap && _laneF.length < _effectiveLaneCap; _wiF++) {
          let _ft = _fTypesOp[_wiF % _fTypesOp.length];
          let _u = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _ft, _ao.op.x + 2 + (_wiF % 3), _ao.oy, _ao.op.z + 2 + Math.floor(_wiF / 3), true, "§a[戰線Lv" + _troopLv + "精兵 " + _ao.op.code + "]", _ao.op.lane, _sb_p, null);
          if (_u) { _laneF.push(_u); _localF++; }
        }
        if (_gLv >= 3 && _localGolems < 1 && _laneF.length < _effectiveLaneCap) {
          let _og = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, "minecraft:iron_golem", _ao.op.x + 3, _ao.oy, _ao.op.z - 3, true, "§6[前哨重裝機兵 " + _ao.op.code + "]", _ao.op.lane, _sb_p, null);
          if (_og) { _laneF.push(_og); _fGolemCnt++; _localGolems++; }
        } else if (_troopLv >= 4 && _isDay && _fGolemCnt < 2 && _laneF.length < _effectiveLaneCap) {
          let _fg = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, "minecraft:iron_golem", _ao.op.x + 4, _ao.oy, _ao.op.z + 4, true, "§6[重裝推線機兵 " + _ao.op.code + "]", _ao.op.lane, _sb_p, null);
          if (_fg) { _laneF.push(_fg); _fGolemCnt++; }
        }
      } else if (!_day1Grace) {
        let _localE = 0;
        for (let _lei = 0; _lei < _laneE.length; _lei++) {
          let _leEnt = _laneE[_lei];
          if (_leEnt && _leEnt.isAlive() && Math.hypot(Number(_leEnt.x) - _ao.op.x, Number(_leEnt.z) - _ao.op.z) <= 36) {
            _localE++;
          }
        }
        if (_localE >= 8) continue;
        let _sf = _sb_getOutpostStrengthFactor(_sb_p, _ao.op, _dayNum);
        let _eWant = Math.min(8 - _localE, Math.max(1, Math.round(_enemyPerWave * Math.min(2.0, _sf.distMult) * Math.min(1.5, _sf.dayMult))));
        if (_dayNum <= 2) _eWant = Math.min(2, _eWant);
        let _ePool = (_ao.op.tier >= 3 || _sf.pastHalf || _dayNum >= 12)
          ? [
              { t: "minecraft:vindicator", dx: -3, dz: -3, name: "§c[敵營突擊]" },
              { t: "minecraft:pillager", dx: -4, dz: -2, name: "§c[敵營火力]" },
              { t: "minecraft:skeleton", dx: -2, dz: -4, name: "§c[敵營狙擊]" },
              { t: "minecraft:zombie", dx: -3, dz: -1, name: "§c[敵營重甲]" }
            ]
          : [
              { t: "minecraft:zombie", dx: -3, dz: -3, name: "§c[敵營先鋒]" },
              { t: "minecraft:skeleton", dx: -4, dz: -2, name: "§c[敵營弓手]" },
              { t: "minecraft:zombie", dx: -2, dz: -4, name: "§c[敵營強襲]" }
            ];
        for (let _wi = 0; _wi < _eWant && _laneE.length < _enemyLaneCap; _wi++) {
          let _ep = _ePool[_wi % _ePool.length];
          let _em = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _ep.t, _ao.op.x + _ep.dx, _ao.oy, _ao.op.z + _ep.dz, false, _ep.name, _ao.op.lane, _sb_p, _sf);
          if (_em) _laneE.push(_em);
        }
      }
    }
  }

  // Trigger elite counter-push whenever friendly guards push into an enemy outpost (skipped during Day 1 daytime prep)
  if (!_day1Grace) {
    for (let _aiR = 0; _aiR < _activeOps.length; _aiR++) {
      let _aoR = _activeOps[_aiR];
      if (_aoR.op.owner === "enemy") {
        try {
          let _rep = _sb_spawnOutpostGuardRepulse(_sb_srv, _sb_lvl, _sb_p, _aoR.op, _aoR.oy, _sb_tick);
          for (let _riR = 0; _riR < _rep.length; _riR++) _laneE.push(_rep[_riR]);
        } catch (_eRepLoop) {}
      }
    }
  }

  let _gateAlertRecent = (_sb_tick - Number(_sb_p.getInt("sb_last_gate_bash_alert") || -9999)) <= 200;
  let _baseThreatNear = false;
  for (let _bei = 0; _bei < _laneE.length; _bei++) {
    let _be = _laneE[_bei];
    if (_be && _be.isAlive() && Math.hypot(Number(_be.x) - _cx, Number(_be.z) - _cz) <= 72.0) {
      _baseThreatNear = true;
      break;
    }
  }
  let _baseNeedsDefense = _gateAlertRecent || _baseThreatNear;

  let _laneTargetF = {};
  let _laneTargetE = {};
  let _lanes = ["center", "east", "south", "north", "west"];
  for (let _li = 0; _li < _lanes.length; _li++) {
    let _ln = _lanes[_li];
    let _tF = { x: _rx, z: _rz, defending: false };
    let _threatOp = null;
    let _bestEcapFp = 0;
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      let _opT = _ops[_oi];
      if (_opT.lane === _ln && _opT.owner === "friendly" && _sb_p.getBoolean("sb_wf_built_" + _opT.idx)) {
        let _ecapFp = Number(_sb_p.getInt("sb_wf_ecap_fp_" + _opT.idx) || 0);
        if (_ecapFp > _bestEcapFp) {
          _bestEcapFp = _ecapFp;
          _threatOp = _opT;
        }
      }
    }
    if (_threatOp) {
      let _thY = _sb_p.contains("sb_wf_y_" + _threatOp.idx) ? _sb_p.getInt("sb_wf_y_" + _threatOp.idx) : _cy;
      _tF = { x: _threatOp.x, y: _thY, z: _threatOp.z, defending: true };
    } else if (_baseNeedsDefense) {
      let _hasNearFriendly = false;
      for (let _nfi = 0; _nfi < _laneF.length; _nfi++) {
        let _nf = _laneF[_nfi];
        if (!_nf || !_nf.isAlive() || !_nf.tags || !_nf.tags.contains("sb_lane_id_" + _ln)) continue;
        if (Math.hypot(Number(_nf.x) - _cx, Number(_nf.z) - _cz) <= 140.0) {
          _hasNearFriendly = true;
          break;
        }
      }
      if (_hasNearFriendly) {
        _tF = { x: _cx, y: _cy, z: _cz, defending: true };
      }
    }
    if (!_tF.defending) {
      for (let _oi = 0; _oi < _ops.length; _oi++) {
        if (_ops[_oi].lane === _ln && _ops[_oi].owner === "enemy") { _tF = _ops[_oi]; break; }
      }
    }
    let _tE = { x: _cx, z: _cz };
    let _bestFDist2 = 1e18;
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      if (_ops[_oi].lane !== _ln || _ops[_oi].owner !== "friendly") continue;
      let _fd2 = Math.pow(_ops[_oi].x - _tF.x, 2) + Math.pow(_ops[_oi].z - _tF.z, 2);
      if (_fd2 < _bestFDist2) { _bestFDist2 = _fd2; _tE = _ops[_oi]; }
    }
    _laneTargetF[_ln] = _tF;
    _laneTargetE[_ln] = _tE;
  }

  let _getUnitLane = function (_ent) {
    for (let _li = 0; _li < _lanes.length; _li++) {
      if (_ent.tags && _ent.tags.contains("sb_lane_id_" + _lanes[_li])) return _lanes[_li];
    }
    return "center";
  };

  let _pickColTarget = function (_colUnits, _ln, _tGoal) {
    let _lead = null;
    let _bestGoalD2 = 1e18;
    for (let _ci = 0; _ci < _colUnits.length; _ci++) {
      let _cu = _colUnits[_ci];
      let _d2 = Math.pow(Number(_cu.x) - _tGoal.x, 2) + Math.pow(Number(_cu.z) - _tGoal.z, 2);
      if (_d2 < _bestGoalD2) {
        _bestGoalD2 = _d2;
        _lead = _cu;
      }
    }
    if (!_lead) return { x: _tGoal.x, y: 72, z: _tGoal.z };
    let _ex = Number(_lead.x), _ey = Number(_lead.y), _ez = Number(_lead.z);
    let _dx = _tGoal.x - _ex, _dz = _tGoal.z - _ez;
    let _dist = Math.hypot(_dx, _dz);
    if (_dist < 3.0) return { x: _tGoal.x, y: _ey, z: _tGoal.z };
    let _ux = _dx / _dist, _uz = _dz / _dist;
    let _PosW = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.core.BlockPos") : _sb_cls("net.minecraft.core.BlockPos");
    let _wps = (_sb_wfSegmentCache.waypointsByLane && _sb_wfSegmentCache.waypointsByLane[_ln]) || [];
    let _chosenWp = null;
    let _bestWpScore = 1e18;
    for (let _wi = 0; _wi < _wps.length; _wi++) {
      let _wp = _wps[_wi];
      let _wx = (_wp.x + 0.5) - _ex, _wz = (_wp.z + 0.5) - _ez;
      let _dot = _wx * _ux + _wz * _uz;
      if (_dot <= 4.0) continue;
      let _wDist = Math.hypot(_wx, _wz);
      if (_wDist < 5.0 || _wDist > 28.0) continue;
      if (!_sb_lvl.isLoaded(new _PosW(_wp.x, 64, _wp.z))) continue;
      if (_wDist < _bestWpScore) {
        _bestWpScore = _wDist;
        _chosenWp = _wp;
      }
    }
    if (_chosenWp) return { x: _chosenWp.x + 0.5, y: _chosenWp.y, z: _chosenWp.z + 0.5 };
    let _step = Math.min(20.0, _dist);
    let _sx = Math.floor(_ex + _ux * _step);
    let _sz = Math.floor(_ez + _uz * _step);
    let _sy = _sb_lvl.isLoaded(new _PosW(_sx, 64, _sz)) ? _sb_findSafeSurfaceStepY(_sb_lvl, _sx, _sz, _ey) : _ey;
    return { x: _sx + 0.5, y: _sy, z: _sz + 0.5 };
  };

  let _SwarmWf = null;
  try {
    _SwarmWf = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallHordeSwarm") : _sb_cls("com.starfall.bridge.StarfallHordeSwarm");
  } catch (_eSwWf) {}

  if (_SwarmWf) {
    for (let _li = 0; _li < _lanes.length; _li++) {
      let _ln = _lanes[_li];
      let _fCol = [];
      for (let _fi = 0; _fi < _laneF.length; _fi++) {
        if (_getUnitLane(_laneF[_fi]) === _ln) _fCol.push(_laneF[_fi]);
      }
      if (_fCol.length > 0) {
        try {
          let _fGoal = _laneTargetF[_ln] || { x: _rx, z: _rz };
          let _fPt = _pickColTarget(_fCol, _ln, _fGoal);
          let _fSpd = (_fGoal && _fGoal.defending) ? 1.25 : 1.15;
          _SwarmWf.steerLaneSquad(_sb_lvl, _fCol, _laneE, "f_" + _ln, _fPt.x, _fPt.y, _fPt.z, _fSpd, _sb_tick);
        } catch (_eSwF) {}
      }
      let _eCol = [];
      for (let _ei = 0; _ei < _laneE.length; _ei++) {
        if (_getUnitLane(_laneE[_ei]) === _ln) _eCol.push(_laneE[_ei]);
      }
      if (_eCol.length > 0) {
        try {
          let _eGoal = _laneTargetE[_ln] || { x: _cx, z: _cz };
          let _ePt = _pickColTarget(_eCol, _ln, _eGoal);
          _SwarmWf.steerLaneSquad(_sb_lvl, _eCol, _laneF, "e_" + _ln, _ePt.x, _ePt.y, _ePt.z, 1.10, _sb_tick);
        } catch (_eSwE) {}
      }
    }
  } else {
    for (let _fi = 0; _fi < _laneF.length; _fi++) {
      let _fe = _laneF[_fi];
      try {
        let _tgt = (typeof _fe.getTarget === "function") ? _fe.getTarget() : null;
        if (!_tgt || !_tgt.isAlive()) {
          let _bestE = null;
          let _bestD2 = 44 * 44;
          for (let _ej = 0; _ej < _laneE.length; _ej++) {
            let _candE = _laneE[_ej];
            if (!_candE || !_candE.isAlive()) continue;
            let _ed2 = Math.pow(Number(_candE.x) - Number(_fe.x), 2) + Math.pow(Number(_candE.z) - Number(_fe.z), 2);
            if (_ed2 < _bestD2) { _bestD2 = _ed2; _bestE = _candE; }
          }
          if (_bestE) {
            if (typeof _fe.setTarget === "function") _fe.setTarget(_bestE);
            _fe.getNavigation().moveTo(_bestE, 1.15);
          } else {
            let _uLane = _getUnitLane(_fe);
            let _tPos = _laneTargetF[_uLane] || { x: _rx, z: _rz };
            _sb_moveLaneUnitToward(_sb_lvl, _fe, _uLane, _tPos, 1.15, _sb_tick);
          }
        }
      } catch (_eMf) {}
    }
    for (let _ei = 0; _ei < _laneE.length; _ei++) {
      let _ee = _laneE[_ei];
      try {
        let _tgt = (typeof _ee.getTarget === "function") ? _ee.getTarget() : null;
        if (!_tgt || !_tgt.isAlive()) {
          let _bestF = null;
          let _bestD2 = 44 * 44;
          for (let _fj = 0; _fj < _laneF.length; _fj++) {
            let _candF = _laneF[_fj];
            if (!_candF || !_candF.isAlive()) continue;
            let _fd2 = Math.pow(Number(_candF.x) - Number(_ee.x), 2) + Math.pow(Number(_candF.z) - Number(_ee.z), 2);
            if (_fd2 < _bestD2) { _bestD2 = _fd2; _bestF = _candF; }
          }
          if (_bestF) {
            if (typeof _ee.setTarget === "function") _ee.setTarget(_bestF);
            _ee.getNavigation().moveTo(_bestF, 1.10);
          } else {
            let _eLane = _getUnitLane(_ee);
            let _tPos = _laneTargetE[_eLane] || { x: _cx, z: _cz };
            _sb_moveLaneUnitToward(_sb_lvl, _ee, _eLane, _tPos, 1.10, _sb_tick);
          }
        }
      } catch (_eMe) {}
    }
  }

  try {
    _sb_rescueWaterStuckUnits(_sb_lvl, _laneF, _laneTargetF, _sb_tick, true);
    _sb_rescueWaterStuckUnits(_sb_lvl, _laneE, _laneTargetE, _sb_tick, false);
  } catch (_eRwU) {}

  if (_sb_tick % 1200 === 0 && _sb_wfSegmentCache.stuckByUuid) {
    let _sKeys = Object.keys(_sb_wfSegmentCache.stuckByUuid);
    for (let _ski = 0; _ski < _sKeys.length; _ski++) {
      if ((_sb_tick - _sb_wfSegmentCache.stuckByUuid[_sKeys[_ski]].lastSeen) > 1200) {
        delete _sb_wfSegmentCache.stuckByUuid[_sKeys[_ski]];
      }
    }
  }
}

function _sb_syncWorldWaypoints(_sb_srv, _sb_p, _sb_targetPl) {
  try {
    if (!_sb_srv || !_sb_p) return;
    let _cx = _sb_p.getInt("sb_core_x");
    let _cy = _sb_p.getInt("sb_core_y");
    let _cz = _sb_p.getInt("sb_core_z");
    let _wps = [
      {
        origin: "base",
        id: "starfall_base_core",
        x: _cx,
        y: _cy,
        z: _cz,
        name: "星殞堡壘核心 (基地)",
        symbol: "家",
        color: "AQUA",
        vis: "GLOBAL",
        active: true
      },
      {
        origin: "citadel",
        id: "enemy_citadel",
        x: _sb_p.getInt("sb_citadel_x"),
        y: _sb_p.getInt("sb_citadel_y"),
        z: _sb_p.getInt("sb_citadel_z"),
        name: "敵方異變主堡 (AA警戒240m)",
        symbol: "敵",
        color: "RED",
        vis: "GLOBAL",
        active: Boolean(_sb_p.getBoolean("sb_citadel_alive"))
      }
    ];
    for (let _i = 0; _i < _SB_WORLD_FEATURES.length; _i++) {
      let _f = _SB_WORLD_FEATURES[_i];
      let _fOff = _sb_getFeatureOffset(_sb_p, _f);
      let _wy = _sb_p.contains("sb_wfy_" + _f.id) ? _sb_p.getInt("sb_wfy_" + _f.id) : _cy;
      if (_f.kind.indexOf("ore_") === 0) {
        let _rigLv = Math.max(0, _sb_p.getInt("sb_rig_lv_" + _f.id));
        _wps.push({
          origin: _f.kind,
          id: _f.id,
          x: _cx + _fOff.x,
          y: _wy,
          z: _cz + _fOff.z,
          name: "⛏ " + _f.name + " [Lv" + _rigLv + "]",
          symbol: _f.symbol,
          color: _f.color,
          vis: "GLOBAL",
          active: (_rigLv >= 1)
        });
      } else {
        let _cleared = (_f.kind === "pois") && Boolean(_sb_p.getBoolean("sb_poi_cleared_" + _f.id));
        _wps.push({
          origin: _f.kind,
          id: _f.id,
          x: _cx + _fOff.x,
          y: _wy,
          z: _cz + _fOff.z,
          name: _cleared ? _f.clearedName : _f.name,
          symbol: _cleared ? "✓" : _f.symbol,
          color: _cleared ? "GRAY" : _f.color,
          vis: _cleared ? "WORLD_MAP_LOCAL" : _f.vis,
          active: true
        });
      }
    }
    let _allNodes = _sb_getAllOreNodes(_sb_p);
    for (let _ni = 0; _ni < _allNodes.length; _ni++) {
      let _nd = _allNodes[_ni];
      if (_nd.tier !== "inner") continue;
      let _inRigLv = Math.max(0, _sb_p.getInt("sb_rig_lv_" + _nd.id));
      _wps.push({
        origin: "ore_inner",
        id: _nd.id,
        x: _nd.x,
        y: _nd.defaultY !== null && _nd.defaultY !== undefined ? _nd.defaultY : _cy,
        z: _nd.z,
        name: "⛏ " + _nd.name + " [Lv" + _inRigLv + "]",
        symbol: "礦",
        color: "GREEN",
        vis: "GLOBAL",
        active: (_inRigLv >= 1)
      });
    }
    let _wfOps = _sb_buildWarfrontOutpostList(_sb_p);
    for (let _wi = 0; _wi < _wfOps.length; _wi++) {
      let _wo = _wfOps[_wi];
      let _wy = _sb_p.contains("sb_wf_y_" + _wo.idx) ? _sb_p.getInt("sb_wf_y_" + _wo.idx) : _cy;
      let _isF = (_wo.owner === "friendly");
      let _specTag = _isF ? String(_sb_p.getString("sb_wf_spec_" + _wo.idx) || "") : "";
      let _specSuffix = _specTag === "bunker" ? " [火力]" : (_specTag === "medbay" ? " [醫護]" : (_specTag === "ae2_hub" ? " [AE2]" : ""));
      let _gLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_garrison_lv_" + _wo.idx))) : 0;
      let _rLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_resupply_lv_" + _wo.idx))) : 0;
      let _upgSuffix = (_isF && (_gLvW > 0 || _rLvW > 0)) ? (" [駐" + _gLvW + "/補" + _rLvW + "]") : "";
      _wps.push({
        origin: "warfront",
        id: _wo.id,
        x: _wo.x,
        y: _wy,
        z: _wo.z,
        name: (_isF ? "我方前哨 " : "敵方據點 ") + _wo.code + " " + _wo.name + _specSuffix + _upgSuffix,
        symbol: _isF ? "友" : "營",
        color: _isF ? "GREEN" : "RED",
        vis: _isF ? "GLOBAL" : "WORLD_MAP_LOCAL",
        active: true
      });
    }
    let _payload = { waypoints: _wps };
    if (_sb_targetPl) {
      _sb_targetPl.sendData("sb_world_waypoints", _payload);
    } else {
      _sb_srv.sendData("sb_world_waypoints", _payload);
    }
  } catch (_sb_wwErr) {}
}

