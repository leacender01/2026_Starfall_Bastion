// Starfall Bastion Module: Warfront Outposts, Capture Mechanics, Military Bridges & Lane Units
// Loaded alphabetically after starfall_bastion_core.js.

function _sb_getWarfrontConfig(_sb_diff) {
  let _d = String(_sb_diff || "standard").toLowerCase();
  let _tbl = {
    relaxed: { citadelDist: 750, friendlyCount: 2, centerEnemy: 4, enemyCount: 6 },
    standard: { citadelDist: 820, friendlyCount: 2, centerEnemy: 5, enemyCount: 6 },
    nightmare: { citadelDist: 880, friendlyCount: 2, centerEnemy: 6, enemyCount: 6 },
    apocalypse: { citadelDist: 920, friendlyCount: 2, centerEnemy: 6, enemyCount: 6 }
  };
  return _tbl[_d] || _tbl.standard;
}

function _sb_getFeatureOffset(_sb_p, _sb_f) {
  if (_sb_f && _sb_f.id === "POI_6_RADAR") {
    if (_sb_p && _sb_p.contains("sb_citadel_x") && _sb_p.contains("sb_citadel_z")) {
      let _cx = _sb_p.getInt("sb_core_x");
      let _cz = _sb_p.getInt("sb_core_z");
      let _dcx = _sb_p.getInt("sb_citadel_x") - _cx;
      let _dcz = _sb_p.getInt("sb_citadel_z") - _cz;
      let _dLen = Math.hypot(_dcx, _dcz);
      if (_dLen >= 350) {
        let _ang = Math.atan2(_dcz, _dcx) + 0.30;
        let _radF = Math.max(220, _dLen - 260);
        return { x: Math.round(Math.cos(_ang) * _radF), z: Math.round(Math.sin(_ang) * _radF) };
      }
    }
    let _cd = _sb_getWarfrontConfig(_sb_p ? _sb_p.getString("sb_difficulty") : "standard").citadelDist;
    return { x: _cd - 220, z: _cd - 220 };
  }
  return { x: _sb_f.x, z: _sb_f.z };
}

function _sb_checkDryFootprint(_sb_lvl, _sb_tx, _sb_tz, _useNoise) {
  let _pts = [
    [0, 0], [12, 0], [-12, 0], [0, 12], [0, -12],
    [24, 0], [-24, 0], [0, 24], [0, -24]
  ];
  let _outerPts = [
    [36, 0], [-36, 0], [0, 36], [0, -36],
    [36, 36], [-36, 36], [36, -36], [-36, -36],
    [48, 0], [-48, 0], [0, 48], [0, -48]
  ];
  let _gen = null, _rs = null, _htTypes = null, _sea = 63;
  if (_useNoise === true) {
    try {
      let _cs = _sb_lvl.getChunkSource();
      _gen = _cs ? _cs.getGenerator() : null;
      _rs = _cs ? _cs.randomState() : null;
      _htTypes = _sb_cls("net.minecraft.world.level.levelgen.Heightmap$Types");
      if (_gen && typeof _gen.getSeaLevel === "function") {
        _sea = Number(_gen.getSeaLevel()) || 63;
      }
    } catch (_eNoiseInit) {
      _gen = null; _rs = null; _htTypes = null;
    }
  }
  let _scanCol = function (_px, _pz) {
    if (_gen && _rs && _htTypes) {
      try {
        let _oceanY = Number(_gen.getFirstFreeHeight(_px, _pz, _htTypes.OCEAN_FLOOR_WG, _sb_lvl, _rs));
        let _surfY = Number(_gen.getFirstFreeHeight(_px, _pz, _htTypes.WORLD_SURFACE_WG, _sb_lvl, _rs));
        let _isW = (_oceanY < _sea) || (_surfY > _oceanY + 1 && _oceanY <= _sea);
        return { water: _isW, y: _isW ? Math.max(_sea, _surfY) : _oceanY };
      } catch (_eNoiseSample) {}
    }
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
        return { water: true, y: _y + 1 };
      }
      return { water: false, y: _y + 1 };
    }
    return { water: true, y: 63 };
  };
  let _vals = [];
  let _waterHits = 0;
  for (let _i = 0; _i < _pts.length; _i++) {
    let _res = _scanCol(_sb_tx + _pts[_i][0], _sb_tz + _pts[_i][1]);
    if (_res.water) _waterHits++;
    else _vals.push(_res.y);
  }
  if (_vals.length === 0) {
    return { dry: false, y: 64, spread: 999, outerSpread: 999, waterHits: _waterHits };
  }
  _vals.sort((a, b) => a - b);
  let _med = _vals[Math.floor(_vals.length / 2)];
  let _spread = _vals[_vals.length - 1] - _vals[0];

  let _outerMaxDiff = 0;
  for (let _oi = 0; _oi < _outerPts.length; _oi++) {
    let _ores = _scanCol(_sb_tx + _outerPts[_oi][0], _sb_tz + _outerPts[_oi][1]);
    if (_ores.water) {
      _outerMaxDiff = Math.max(_outerMaxDiff, 18);
    } else {
      _outerMaxDiff = Math.max(_outerMaxDiff, Math.abs(_ores.y - _med));
    }
  }

  return {
    dry: (_waterHits === 0 && _vals.length === _pts.length),
    y: Math.max(63, Math.min(86, _med)),
    spread: _spread,
    outerSpread: _outerMaxDiff,
    waterHits: _waterHits
  };
}

function _sb_findPlainsSpawn(_sb_lvl, _originX, _originZ) {
  let _t0 = Date.now();
  let _budgetMs = 3500;
  let _ox0 = (typeof _originX === "number" && isFinite(_originX)) ? Math.round(_originX) : 0;
  let _oz0 = (typeof _originZ === "number" && isFinite(_originZ)) ? Math.round(_originZ) : 0;
  let _candX = _ox0;
  let _candZ = _oz0;
  let _BP = null;
  let _Biomes = null;
  let _bioSrc = null;
  let _sampler = null;
  let _isPlainsLike = function (_holder) {
    if (!_holder || !_Biomes) return false;
    return Boolean(
      _holder.is(_Biomes.PLAINS) ||
      _holder.is(_Biomes.SUNFLOWER_PLAINS)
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
    let _csB = _sb_lvl.getChunkSource();
    let _genB = _csB ? _csB.getGenerator() : null;
    let _rsB = _csB ? _csB.randomState() : null;
    if (_genB && typeof _genB.getBiomeSource === "function") _bioSrc = _genB.getBiomeSource();
    if (_rsB && typeof _rsB.sampler === "function") _sampler = _rsB.sampler();
  } catch (_eBioSrc) {
    _bioSrc = null; _sampler = null;
  }
  try {
    _BP = _sb_cls("net.minecraft.core.BlockPos");
    _Biomes = _sb_cls("net.minecraft.world.level.biome.Biomes");
    let _searchR = (_ox0 === 0 && _oz0 === 0) ? 3200 : 1400;
    let _pair = _sb_lvl.findClosestBiome3d(
      (_holder) => _isPlainsLike(_holder),
      new _BP(_ox0, 64, _oz0),
      _searchR,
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
  let _bestY = 64;
  let _bestScore = 9999999;
  let _getBiomeAt = function (_bx, _by, _bz) {
    if (_bioSrc && _sampler) {
      return _bioSrc.getNoiseBiome(_bx >> 2, Math.max(16, _by >> 2), _bz >> 2, _sampler);
    }
    return _sb_lvl.getBiome(new _BP(_bx, _by, _bz));
  };
  let _evalCand = function (_tx, _tz) {
    let _fp = _sb_checkDryFootprint(_sb_lvl, _tx, _tz, true);
    let _dryOk = (_fp.dry && _fp.y >= 63);
    let _waterPen = _fp.waterHits * 5000 + (_dryOk ? 0 : 20000);
    let _cliffPen = (_fp.outerSpread > 10) ? ((_fp.outerSpread - 10) * 120) : 0;
    let _elevPen = (_fp.y > 82) ? ((_fp.y - 82) * 80) : 0;
    let _bioPen = 0;
    if (_Biomes && (_bioSrc && _sampler || _BP)) {
      try {
        let _ch = _getBiomeAt(_tx, _fp.y, _tz);
        if (_isWaterBiome(_ch)) _bioPen += 50000;
        else if (!_isPlainsLike(_ch)) _bioPen += 500;
        if (!_isPlainsLike(_getBiomeAt(_tx + 24, _fp.y, _tz))) _bioPen += 35;
        if (!_isPlainsLike(_getBiomeAt(_tx - 24, _fp.y, _tz))) _bioPen += 35;
        if (!_isPlainsLike(_getBiomeAt(_tx, _fp.y, _tz + 24))) _bioPen += 35;
        if (!_isPlainsLike(_getBiomeAt(_tx, _fp.y, _tz - 24))) _bioPen += 35;
      } catch (_eBchk) {}
    }
    let _score = _fp.spread * 10 + _fp.outerSpread * 4 + _cliffPen + _elevPen + _waterPen + _bioPen;
    if (_score < _bestScore) {
      _bestScore = _score;
      _bestX = _tx;
      _bestZ = _tz;
      _bestY = _fp.y;
    }
    return _dryOk && _bioPen === 0 && _fp.spread <= 6 && _fp.outerSpread <= 10;
  };

  let _foundLocal = false;
  for (let _ox = -96; _ox <= 96; _ox += 16) {
    for (let _oz = -96; _oz <= 96; _oz += 16) {
      if ((Date.now() - _t0) >= _budgetMs) break;
      if (_evalCand(_candX + _ox, _candZ + _oz)) {
        _foundLocal = true;
        break;
      }
    }
    if (_foundLocal || (Date.now() - _t0) >= _budgetMs) break;
  }
  if (_bestScore >= 300 && (Date.now() - _t0) < _budgetMs) {
    let _radii = [160, 256, 384, 512, 768, 1024, 1536];
    for (let _ri = 0; _ri < _radii.length; _ri++) {
      if ((Date.now() - _t0) >= _budgetMs) break;
      let _r = _radii[_ri];
      let _foundGood = false;
      for (let _ai = 0; _ai < 12; _ai++) {
        if ((Date.now() - _t0) >= _budgetMs) break;
        let _ang = (_ai / 12) * Math.PI * 2;
        let _rx = Math.round(_candX + Math.cos(_ang) * _r);
        let _rz = Math.round(_candZ + Math.sin(_ang) * _r);
        if (_evalCand(_rx, _rz)) {
          _foundGood = true;
          break;
        }
      }
      if (_foundGood || _bestScore < 600) break;
    }
  }
  try {
    let _finalY = _sb_findSurfaceY(_sb_lvl, _bestX, _bestZ);
    if (isFinite(_finalY)) _bestY = Math.max(63, Math.min(120, _finalY));
  } catch (_eFinY) {}
  try {
    console.info("[StarfallBastion] Plains spawn selected: (" + _bestX + ", " + _bestY + ", " + _bestZ + ") score=" + _bestScore + " in " + (Date.now() - _t0) + "ms");
  } catch (_eLogSp) {}
  return { x: _bestX, y: _bestY, z: _bestZ };
}

var _sb_wfTopologyGenCounter = 0;

function _sb_wfPrng(_seed) {
  let _s = (_seed | 0) || 133742;
  return function () {
    _s = (_s + 0x6D2B79F5) | 0;
    let _t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
    _t = (_t + Math.imul(_t ^ (_t >>> 7), 61 | _t)) ^ _t;
    return ((_t ^ (_t >>> 14)) >>> 0) / 4294967296;
  };
}

function _sb_wfHashInt(_a, _b) {
  let _h = ((_a | 0) ^ Math.imul((_b | 0) + 0x9E3779B9, 0x85EBCA6B)) | 0;
  _h = Math.imul(_h ^ (_h >>> 13), 0xC2B2AE35) | 0;
  return (_h ^ (_h >>> 16)) >>> 0;
}

function _sb_onWarfrontOutpostMaterialized(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_phase) {
  try {
    let _fn = globalThis._sb_onWarfrontOutpostCbcHook;
    if (typeof _fn === "function") {
      _fn(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_phase || "materialize");
    }
  } catch (_eCbcH) {}
}

function _sb_getBaseGateApproach(_sb_p, _tok, _cx, _cy, _cz, _wallR, _lvlOpt) {
  let _r = Math.max(24, Number(_wallR || 24));
  let _dirWant = "south";
  if (_tok === "base_north") _dirWant = "north";
  else if (_tok === "base_east") _dirWant = "east";
  else if (_tok === "base_south") _dirWant = "south";
  else if (_tok === "base_west") _dirWant = "west";
  else if (_tok === "base_se") {
    let _seX = _cx + Math.round(_r * 0.78) + 6;
    let _seZ = _cz + Math.round(_r * 0.78) + 6;
    let _seY = (_lvlOpt && typeof _sb_findCausewayEndSurfaceY === "function") ? _sb_findCausewayEndSurfaceY(_lvlOpt, _seX, _seZ, _cy) : _cy;
    return { x: _seX, z: _seZ, yHint: _seY, dir: "se" };
  }
  if (typeof _sb_getGateSpecs === "function") {
    let _wlv = _sb_p ? Math.max(0, _sb_p.getInt("sb_wall_lv")) : 1;
    let _gs = _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _sb_p);
    for (let _gi = 0; _gi < _gs.length; _gi++) {
      let _g = _gs[_gi];
      if (_g && _g.dir === _dirWant) {
        let _ux = (_g.ux !== undefined) ? Number(_g.ux) : ((_g.face === "east") ? 1 : ((_g.face === "west") ? -1 : 0));
        let _uz = (_g.uz !== undefined) ? Number(_g.uz) : ((_g.face === "south") ? 1 : ((_g.face === "north") ? -1 : 0));
        let _ax = Math.round(Number(_g.gx) + _ux * 6);
        let _az = Math.round(Number(_g.gz) + _uz * 6);
        let _gy = (_g.gy !== undefined) ? Number(_g.gy) : _cy;
        let _ay = (_lvlOpt && typeof _sb_findCausewayEndSurfaceY === "function") ? _sb_findCausewayEndSurfaceY(_lvlOpt, _ax, _az, _gy) : _gy;
        return { x: _ax, z: _az, yHint: _ay, dir: _dirWant };
      }
    }
  }
  let _fbOff = { base_east: [_r + 8, 0], base_south: [0, _r + 8], base_north: [0, -(_r + 8)], base_west: [-(_r + 8), 0] };
  let _fo = _fbOff[_tok] || [_r + 8, 0];
  let _fx = _cx + _fo[0], _fz = _cz + _fo[1];
  let _fy = (_lvlOpt && typeof _sb_findCausewayEndSurfaceY === "function") ? _sb_findCausewayEndSurfaceY(_lvlOpt, _fx, _fz, _cy) : _cy;
  return { x: _fx, z: _fz, yHint: _fy, dir: _dirWant };
}

function _sb_initWarfrontTopology(_sb_p, _sb_lvlOpt) {
  if (!_sb_p) return null;
  if (_sb_p.contains("sb_wf_topology_json") && _sb_p.getBoolean("sb_wf_v4_circular")) {
    let _existingRaw = String(_sb_p.getString("sb_wf_topology_json") || "");
    if (_existingRaw && _existingRaw.charAt(0) === "{") {
      try {
        let _parsed = JSON.parse(_existingRaw);
        if (_parsed && Array.isArray(_parsed.nodes) && _parsed.nodes.length >= 16) {
          return _parsed;
        }
      } catch (_eParseTop) {}
    }
  }

  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _cfg = _sb_getWarfrontConfig(_sb_p.getString("sb_difficulty"));
  let _cd = _cfg.citadelDist;
  let _rx = _sb_p.contains("sb_citadel_x") ? _sb_p.getInt("sb_citadel_x") : (_cx + _cd);
  let _rz = _sb_p.contains("sb_citadel_z") ? _sb_p.getInt("sb_citadel_z") : (_cz + _cd);
  let _wallR = (typeof _sb_getWallRadius === "function")
    ? _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv") || 1))
    : 22;

  let _testSeed = _sb_p.contains("sb_test_topo_seed") ? (_sb_p.getInt("sb_test_topo_seed") | 0) : 0;
  let _seed = (_testSeed !== 0) ? _testSeed : (_sb_p.contains("sb_wf_seed") ? (_sb_p.getInt("sb_wf_seed") | 0) : 0);
  if (_seed === 0) {
    let _wSeed = 0;
    try {
      if (_sb_lvlOpt && typeof _sb_lvlOpt.getSeed === "function") {
        _wSeed = Number(_sb_lvlOpt.getSeed()) | 0;
      }
    } catch (_eWs) {}
    _sb_wfTopologyGenCounter++;
    let _reloc = _sb_p.getInt("sb_relocate_count") | 0;
    let _entropy = (Math.floor(Math.random() * 0x7fffffff) ^ (_sb_wfTopologyGenCounter * 0x45d9f3b)) | 0;
    _seed = (_wSeed ^ (_cx * 73856093) ^ (_cz * 19349663) ^ (_reloc * 83492791) ^ _entropy) | 0;
    if (_seed === 0) _seed = 133742;
  }
  _sb_p.putInt("sb_wf_seed", _seed);
  let _rng = _sb_wfPrng(_seed);

  let _nodes = [];
  // Seed-randomized Citadel orientation (1000-1300m, replacing hardcoded [960, 960])
  let _citDist = 1000 + Math.round(_rng() * 300);
  let _citAng = _rng() * Math.PI * 2.0;
  if (_testSeed !== 0 || !_sb_p.getBoolean("sb_wf_v4_circular") || Math.hypot(_rx - _cx, _rz - _cz) > 1350 || Math.hypot(_rx - _cx, _rz - _cz) < 950) {
    _rx = Math.round(_cx + Math.cos(_citAng) * _citDist);
    _rz = Math.round(_cz + Math.sin(_citAng) * _citDist);
    _sb_p.putInt("sb_citadel_x", _rx);
    _sb_p.putInt("sb_citadel_z", _rz);
  } else {
    _citDist = Math.max(1000, Math.min(1300, Math.hypot(_rx - _cx, _rz - _cz)));
    _citAng = Math.atan2(_rz - _cz, _rx - _cx);
  }

  let _topoGen = null, _topoRs = null, _topoHt = null, _topoSea = 63;
  if (_sb_lvlOpt) {
    try {
      let _csT = _sb_lvlOpt.getChunkSource();
      _topoGen = _csT ? _csT.getGenerator() : null;
      _topoRs = _csT ? _csT.randomState() : null;
      _topoHt = _sb_cls("net.minecraft.world.level.levelgen.Heightmap$Types");
      if (_topoGen && typeof _topoGen.getSeaLevel === "function") {
        _topoSea = Number(_topoGen.getSeaLevel()) || 63;
      }
    } catch (_eTopoHm) {
      _topoGen = null; _topoRs = null; _topoHt = null;
    }
  }
  let _probeTerrainBox = function (_px, _pz) {
    if (!_topoGen || !_topoRs || !_topoHt) return { water: 0, spread: 0, flatBonus: 0 };
    let _pts = [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]];
    let _wCnt = 0, _minY = 999, _maxY = -999;
    for (let _pi = 0; _pi < _pts.length; _pi++) {
      let _sx = _px + _pts[_pi][0], _sz = _pz + _pts[_pi][1];
      let _oY = Number(_topoGen.getFirstFreeHeight(_sx, _sz, _topoHt.OCEAN_FLOOR_WG, _sb_lvlOpt, _topoRs));
      let _sY = Number(_topoGen.getFirstFreeHeight(_sx, _sz, _topoHt.WORLD_SURFACE_WG, _sb_lvlOpt, _topoRs));
      let _isW = (_oY < _topoSea) || (_sY > _oY + 1 && _oY <= _topoSea);
      if (_isW) _wCnt++;
      let _gy = _isW ? Math.max(_topoSea, _sY) : _oY;
      if (_gy < _minY) _minY = _gy;
      if (_gy > _maxY) _maxY = _gy;
    }
    let _spread = Math.max(0, _maxY - _minY);
    return { water: _wCnt, spread: _spread, flatBonus: (_wCnt === 0 && _spread <= 4) ? 30 : 0 };
  };

  let _MIN_OUTPOST_SEP = 155.0;
  let _MAX_LINK_DIST = 310.0;
  let _TARGET_STEP = 230.0;

  let _placeNode = function (_nomAng, _nomRad, _angJitDeg, _radJitFrac, _lane, _code, _tier, _defOwner, _labelBase, _anchorPos) {
    let _idx = _nodes.length;
    let _minRad = (_defOwner === "friendly") ? 142 : 200;
    let _maxRad = (_defOwner === "friendly") ? 185 : Math.max(260, _citDist - 140);
    let _reqSep = _MIN_OUTPOST_SEP;
    let _bestX = Math.round(_cx + Math.cos(_nomAng) * _nomRad);
    let _bestZ = Math.round(_cz + Math.sin(_nomAng) * _nomRad);
    let _bestScore = -1e9;
    let _foundValid = false;
    let _angRad = (_angJitDeg * Math.PI) / 180.0;
    let _isValidBaseEndDist = function (_px, _pz) {
      if (_defOwner !== "friendly") return true;
      return Math.min(
        Math.hypot(_px - (_cx + 71), _pz - (_cz + 71)),
        Math.hypot(_px - (_cx + 71), _pz - _cz),
        Math.hypot(_px - _cx, _pz - (_cz + 71)),
        Math.hypot(_px - _cx, _pz - (_cz - 71)),
        Math.hypot(_px - (_cx - 71), _pz - _cz)
      ) >= 48.0;
    };
    let _scoreCand = function (_tx, _tz, _minSep, _terr) {
      let _sc = Math.min(_minSep, _reqSep + 40);
      if (_anchorPos) {
        let _dAnc = Math.hypot(_tx - _anchorPos.x, _tz - _anchorPos.z);
        if (_dAnc < _reqSep) _sc -= (_reqSep - _dAnc) * 3.0;
        else if (_dAnc > _MAX_LINK_DIST) _sc -= (_dAnc - _MAX_LINK_DIST) * 1.5;
        else _sc += 40.0 - Math.abs(_dAnc - _TARGET_STEP) * 0.15;
      }
      if (_terr) {
        _sc -= _terr.water * 120;
        if (_terr.spread > 5) _sc -= (_terr.spread - 5) * 10;
        _sc += _terr.flatBonus;
      }
      return _sc;
    };

    let _terrProbes = 0;
    for (let _try = 0; _try < 96; _try++) {
      let _jitA = (_rng() * 2.0 - 1.0) * _angRad * (_try >= 32 ? 1.4 : 1.0);
      let _jitR = 1.0 + (_rng() * 2.0 - 1.0) * _radJitFrac;
      let _r = Math.max(_minRad, Math.min(_maxRad, _nomRad * _jitR + (_try >= 32 ? (_try - 32) * 3 : 0)));
      let _a = _nomAng + _jitA;
      let _tx = Math.round(_cx + Math.cos(_a) * _r);
      let _tz = Math.round(_cz + Math.sin(_a) * _r);
      let _dCore = Math.hypot(_tx - _cx, _tz - _cz);
      let _dCit = Math.hypot(_tx - _rx, _tz - _rz);
      if (_dCore < 140 || _dCit < 140 || !_isValidBaseEndDist(_tx, _tz)) continue;
      let _minSep = 1e9;
      for (let _ni = 0; _ni < _nodes.length; _ni++) {
        let _sep = Math.hypot(_tx - _nodes[_ni].x, _tz - _nodes[_ni].z);
        if (_sep < _minSep) _minSep = _sep;
      }
      let _ancOk = (!_anchorPos) || (Math.hypot(_tx - _anchorPos.x, _tz - _anchorPos.z) <= _MAX_LINK_DIST);
      let _geomOk = (_minSep >= _reqSep && _ancOk);
      let _terr = ((_geomOk || _try >= 80) && _terrProbes < 24) ? (_terrProbes++, _probeTerrainBox(_tx, _tz)) : null;
      let _sc = _scoreCand(_tx, _tz, _minSep, _terr);
      if (_sc > _bestScore) {
        _bestScore = _sc;
        _bestX = _tx;
        _bestZ = _tz;
      }
      let _terrOk = (!_terr) || (_terr.water === 0 && _terr.spread <= 8) || (_try >= 64);
      if (_geomOk && _terrOk) {
        _bestX = _tx;
        _bestZ = _tz;
        _foundValid = true;
        break;
      }
    }

    if (!_foundValid) {
      let _ringMax = Math.max(_maxRad, _citDist + 520);
      for (let _stepR = 0; _stepR <= _ringMax && !_foundValid; _stepR += 16) {
        let _rCands = (_stepR === 0) ? [_nomRad] : [_nomRad + _stepR, _nomRad - _stepR];
        for (let _rc = 0; _rc < _rCands.length && !_foundValid; _rc++) {
          let _rTry = _rCands[_rc];
          if (_rTry < _minRad) continue;
          if (_stepR < 160 && _rTry > _maxRad) continue;
          for (let _ak = 0; _ak < 48; _ak++) {
            let _aSign = (_ak % 2 === 0) ? 1 : -1;
            let _aTry = _nomAng + _aSign * Math.ceil(_ak / 2) * (Math.PI / 24);
            let _tx2 = Math.round(_cx + Math.cos(_aTry) * _rTry);
            let _tz2 = Math.round(_cz + Math.sin(_aTry) * _rTry);
            let _dCore2 = Math.hypot(_tx2 - _cx, _tz2 - _cz);
            let _dCit2 = Math.hypot(_tx2 - _rx, _tz2 - _rz);
            if (_dCore2 < 140 || _dCit2 < 140 || !_isValidBaseEndDist(_tx2, _tz2)) continue;
            let _minSep2 = 1e9;
            for (let _ni2 = 0; _ni2 < _nodes.length; _ni2++) {
              let _sep2 = Math.hypot(_tx2 - _nodes[_ni2].x, _tz2 - _nodes[_ni2].z);
              if (_sep2 < _minSep2) _minSep2 = _sep2;
            }
            let _ancOk2 = (!_anchorPos) || (Math.hypot(_tx2 - _anchorPos.x, _tz2 - _anchorPos.z) <= _MAX_LINK_DIST + 40);
            let _geomOk2 = (_minSep2 >= _reqSep && _ancOk2);
            let _terr2 = (_geomOk2 && _terrProbes < 36) ? (_terrProbes++, _probeTerrainBox(_tx2, _tz2)) : null;
            let _sc2 = _scoreCand(_tx2, _tz2, _minSep2, _terr2);
            if (_sc2 > _bestScore) {
              _bestScore = _sc2;
              _bestX = _tx2;
              _bestZ = _tz2;
            }
            let _terrOk2 = (!_terr2) || (_terr2.water === 0 && _terr2.spread <= 10) || (_stepR >= 64);
            if (_geomOk2 && _terrOk2) {
              _bestX = _tx2;
              _bestZ = _tz2;
              _foundValid = true;
              break;
            }
          }
        }
      }
    }

    _nodes.push({
      idx: _idx,
      id: "wf_outpost_" + _idx,
      lane: _lane,
      code: _code,
      tier: _tier,
      x: _bestX,
      z: _bestZ,
      defOwner: _defOwner,
      labelBase: _labelBase,
      links: []
    });
    return _idx;
  };

  // Diamond Dual-Trunk + Cross-Lane Topology (16 outposts, seed-randomized orientation & >= 12 nodes shifting per seed, minLinks >= 3, zero HQ/Citadel crossing)
  let _idxF1 = _placeNode(_citAng, 168, 16, 0.10, "center", "[F1]", 1, "friendly", "友方先鋒前進哨", null);
  let _idxF2 = _placeNode(_citAng - Math.PI * 0.45, 165, 16, 0.10, "east", "[F2]", 1, "friendly", "友方左翼警戒哨", null);
  let _idxF3 = _placeNode(_citAng + Math.PI * 0.45, 165, 16, 0.10, "south", "[F3]", 1, "friendly", "友方右翼警戒哨", null);
  let _idxF4 = _placeNode(_citAng + Math.PI * 0.90, 162, 16, 0.10, "north", "[F4]", 1, "friendly", "友方後方支援哨", null);

  // Upper Diamond Trunk (A1..A4), Lower Diamond Trunk (B1..B4), Center Cross-Spine (C1..C4)
  let _idxA1 = _placeNode(_citAng - 0.42, Math.round(_citDist * 0.30), 14, 0.10, "east", "[A1]", 1, "enemy", "左翼前哨陣地", _nodes[_idxF2]);
  let _idxA2 = _placeNode(_citAng - 0.36, Math.round(_citDist * 0.48), 14, 0.10, "east", "[A2]", 2, "enemy", "左翼機槍碉堡", _nodes[_idxA1]);
  let _idxA3 = _placeNode(_citAng - 0.28, Math.round(_citDist * 0.67), 14, 0.10, "east", "[A3]", 3, "enemy", "左翼重裝前線", _nodes[_idxA2]);
  let _idxA4 = _placeNode(_citAng - 0.18, Math.round(_citDist * 0.85), 12, 0.08, "east", "[A4]", 4, "enemy", "左翼砲兵要塞", _nodes[_idxA3]);

  let _idxB1 = _placeNode(_citAng + 0.42, Math.round(_citDist * 0.30), 14, 0.10, "south", "[B1]", 1, "enemy", "右翼前哨陣地", _nodes[_idxF3]);
  let _idxB2 = _placeNode(_citAng + 0.36, Math.round(_citDist * 0.48), 14, 0.10, "south", "[B2]", 2, "enemy", "右翼機槍碉堡", _nodes[_idxB1]);
  let _idxB3 = _placeNode(_citAng + 0.28, Math.round(_citDist * 0.67), 14, 0.10, "south", "[B3]", 3, "enemy", "右翼重裝前線", _nodes[_idxB2]);
  let _idxB4 = _placeNode(_citAng + 0.18, Math.round(_citDist * 0.85), 12, 0.08, "south", "[B4]", 4, "enemy", "右翼裝甲要塞", _nodes[_idxB3]);

  let _idxC1 = _placeNode(_citAng, Math.round(_citDist * 0.31), 12, 0.08, "center", "[C1]", 1, "enemy", "中路阻絕哨站", _nodes[_idxF1]);
  let _idxC2 = _placeNode(_citAng, Math.round(_citDist * 0.50), 12, 0.08, "center", "[C2]", 2, "enemy", "中央菱形交匯站", _nodes[_idxC1]);
  let _idxC3 = _placeNode(_citAng, Math.round(_citDist * 0.69), 12, 0.08, "center", "[C3]", 3, "enemy", "中路重裝樞紐", _nodes[_idxC2]);
  let _idxC4 = _placeNode(_citAng, Math.round(_citDist * 0.87), 10, 0.06, "center", "[C4]", 5, "enemy", "主堡外圍核心站", _nodes[_idxC3]);

  // Multi-road graph builder: guarantees >= 3 distinct road links for EVERY outpost without HQ/Citadel crossing
  let _edges = [];
  let _edgeSeen = {};
  let _segDistToOrigin = function (_ax, _az, _bx, _bz, _ox, _oz) {
    let _dx = _bx - _ax, _dz = _bz - _az;
    let _l2 = _dx * _dx + _dz * _dz;
    if (_l2 < 1e-6) return Math.hypot(_ox - _ax, _oz - _az);
    let _t = Math.max(0.0, Math.min(1.0, ((_ox - _ax) * _dx + (_oz - _az) * _dz) / _l2));
    return Math.hypot(_ox - (_ax + _t * _dx), _oz - (_az + _t * _dz));
  };
  let _addLink = function (_tokA, _tokB, _laneTag) {
    let _k1 = _tokA + "->" + _tokB;
    let _k2 = _tokB + "->" + _tokA;
    if (_tokA === _tokB || _edgeSeen[_k1] || _edgeSeen[_k2]) return;
    _edgeSeen[_k1] = true;
    _edgeSeen[_k2] = true;
    let _edgeKey = _tokA + "__" + _tokB;
    _edges.push({ key: _edgeKey, a: _tokA, b: _tokB, lane: _laneTag || "center" });
    if (_tokA.indexOf("op_") === 0) {
      let _ia = parseInt(_tokA.substring(3), 10);
      if (_nodes[_ia] && _nodes[_ia].links.indexOf(_tokB) === -1) _nodes[_ia].links.push(_tokB);
    }
    if (_tokB.indexOf("op_") === 0) {
      let _ib = parseInt(_tokB.substring(3), 10);
      if (_nodes[_ib] && _nodes[_ib].links.indexOf(_tokA) === -1) _nodes[_ib].links.push(_tokA);
    }
  };
  let _opTok = function (_i) { return "op_" + _i; };

  let _cy0 = _sb_p ? _sb_p.getInt("sb_core_y") : 64;
  let _apN = _sb_getBaseGateApproach(_sb_p, "base_north", _cx, _cy0, _cz, _wallR, _sb_lvlOpt);
  let _apE = _sb_getBaseGateApproach(_sb_p, "base_east", _cx, _cy0, _cz, _wallR, _sb_lvlOpt);
  let _apS = _sb_getBaseGateApproach(_sb_p, "base_south", _cx, _cy0, _cz, _wallR, _sb_lvlOpt);
  let _apW = _sb_getBaseGateApproach(_sb_p, "base_west", _cx, _cy0, _cz, _wallR, _sb_lvlOpt);
  let _apSe = _sb_getBaseGateApproach(_sb_p, "base_se", _cx, _cy0, _cz, _wallR, _sb_lvlOpt);

  let _gateAnchors = [
    { tok: "base_east", x: _apE.x, z: _apE.z },
    { tok: "base_south", x: _apS.x, z: _apS.z },
    { tok: "base_north", x: _apN.x, z: _apN.z },
    { tok: "base_west", x: _apW.x, z: _apW.z }
  ];
  let _nearestGateTok = function (_nd, _usedMap) {
    let _bestT = null, _bestD = 1e18;
    for (let _gi = 0; _gi < _gateAnchors.length; _gi++) {
      let _g = _gateAnchors[_gi];
      if (_usedMap && _usedMap[_g.tok]) continue;
      let _dCenter = _segDistToOrigin(_g.x, _g.z, _nd.x, _nd.z, _cx, _cz);
      if (_dCenter <= (_wallR + 4)) continue;
      let _d2 = Math.pow(_nd.x - _g.x, 2) + Math.pow(_nd.z - _g.z, 2);
      if (_d2 < _bestD) { _bestD = _d2; _bestT = _g.tok; }
    }
    if (!_bestT) {
      for (let _gi2 = 0; _gi2 < _gateAnchors.length; _gi2++) {
        let _g2 = _gateAnchors[_gi2];
        let _d2b = Math.pow(_nd.x - _g2.x, 2) + Math.pow(_nd.z - _g2.z, 2);
        if (_d2b < _bestD) { _bestD = _d2b; _bestT = _g2.tok; }
      }
    }
    if (_usedMap && _bestT) _usedMap[_bestT] = true;
    return _bestT || "base_east";
  };
  let _usedGates = {};
  let _gF1 = _nearestGateTok(_nodes[_idxF1], _usedGates);
  let _gF2 = _nearestGateTok(_nodes[_idxF2], _usedGates);
  let _gF3 = _nearestGateTok(_nodes[_idxF3], _usedGates);
  let _gF4 = _nearestGateTok(_nodes[_idxF4], _usedGates);

  // Base gate causeways -> friendly perimeter (never crossing over HQ)
  _addLink(_gF1, _opTok(_idxF1), "center");
  _addLink(_gF2, _opTok(_idxF2), "east");
  _addLink(_gF3, _opTok(_idxF3), "south");
  _addLink(_gF4, _opTok(_idxF4), "north");

  // Friendly outer perimeter ring (chord radius >= 85m, never enters HQ <= wallR+6)
  _addLink(_opTok(_idxF1), _opTok(_idxF2), "east");
  _addLink(_opTok(_idxF1), _opTok(_idxF3), "south");
  _addLink(_opTok(_idxF2), _opTok(_idxF4), "north");
  _addLink(_opTok(_idxF3), _opTok(_idxF4), "west");

  // Forward connections from friendly hubs to frontlines (same-side only, never across HQ)
  _addLink(_opTok(_idxF1), _opTok(_idxC1), "center");
  _addLink(_opTok(_idxF1), _opTok(_idxA1), "east");
  _addLink(_opTok(_idxF1), _opTok(_idxB1), "south");
  _addLink(_opTok(_idxF2), _opTok(_idxA1), "east");
  _addLink(_opTok(_idxF3), _opTok(_idxB1), "south");

  // Diamond Dual-Trunk & Center Spines
  _addLink(_opTok(_idxA1), _opTok(_idxA2), "east");
  _addLink(_opTok(_idxA2), _opTok(_idxA3), "east");
  _addLink(_opTok(_idxA3), _opTok(_idxA4), "east");

  _addLink(_opTok(_idxB1), _opTok(_idxB2), "south");
  _addLink(_opTok(_idxB2), _opTok(_idxB3), "south");
  _addLink(_opTok(_idxB3), _opTok(_idxB4), "south");

  _addLink(_opTok(_idxC1), _opTok(_idxC2), "center");
  _addLink(_opTok(_idxC2), _opTok(_idxC3), "center");
  _addLink(_opTok(_idxC3), _opTok(_idxC4), "center");

  // Cross-Lanes & Diagonals (degree >= 3 across diamond)
  _addLink(_opTok(_idxA1), _opTok(_idxC1), "east");
  _addLink(_opTok(_idxB1), _opTok(_idxC1), "south");
  _addLink(_opTok(_idxA2), _opTok(_idxC2), "east");
  _addLink(_opTok(_idxB2), _opTok(_idxC2), "south");
  _addLink(_opTok(_idxA3), _opTok(_idxC3), "east");
  _addLink(_opTok(_idxB3), _opTok(_idxC3), "south");
  _addLink(_opTok(_idxA4), _opTok(_idxC4), "east");
  _addLink(_opTok(_idxB4), _opTok(_idxC4), "south");

  _addLink(_opTok(_idxA1), _opTok(_idxC2), "east");
  _addLink(_opTok(_idxB1), _opTok(_idxC2), "south");
  _addLink(_opTok(_idxA2), _opTok(_idxC3), "east");
  _addLink(_opTok(_idxB2), _opTok(_idxC3), "south");
  _addLink(_opTok(_idxA3), _opTok(_idxC4), "east");
  _addLink(_opTok(_idxB3), _opTok(_idxC4), "south");

  // Citadel Convergence (facing outer gates)
  _addLink(_opTok(_idxA4), "citadel_east", "east");
  _addLink(_opTok(_idxB4), "citadel_south", "south");
  _addLink(_opTok(_idxC4), "citadel_center", "center");

  // Degree guarantee: EVERY outpost MUST have >= 3 distinct road links (avoiding HQ & Citadel center)
  for (let _ni = 0; _ni < _nodes.length; _ni++) {
    while (_nodes[_ni].links.length < 3) {
      let _bestNb = -1;
      let _bestNbD = 1e9;
      for (let _nj = 0; _nj < _nodes.length; _nj++) {
        if (_ni === _nj) continue;
        let _tokJ = _opTok(_nj);
        if (_nodes[_ni].links.indexOf(_tokJ) !== -1) continue;
        if (_segDistToOrigin(_nodes[_ni].x, _nodes[_ni].z, _nodes[_nj].x, _nodes[_nj].z, _cx, _cz) <= (_wallR + 18)) continue;
        if (_segDistToOrigin(_nodes[_ni].x, _nodes[_ni].z, _nodes[_nj].x, _nodes[_nj].z, _rx, _rz) <= 40) continue;
        let _d = Math.hypot(_nodes[_ni].x - _nodes[_nj].x, _nodes[_ni].z - _nodes[_nj].z);
        if (_d < _bestNbD) {
          _bestNbD = _d;
          _bestNb = _nj;
        }
      }
      if (_bestNb < 0) break;
      _addLink(_opTok(_ni), _opTok(_bestNb), _nodes[_ni].lane);
    }
  }

  // Deterministic Mine Spur Nodes (mine_<id>) & Mine-to-Outpost/HQ Spline Edges (Starfall 2.0)
  let _mineNodes = [];
  if (typeof _SB_WORLD_FEATURES !== "undefined" && Array.isArray(_SB_WORLD_FEATURES)) {
    let _baseAnchors = [
      { tok: "base_se", x: _apSe.x, z: _apSe.z },
      { tok: "base_east", x: _apE.x, z: _apE.z },
      { tok: "base_south", x: _apS.x, z: _apS.z },
      { tok: "base_north", x: _apN.x, z: _apN.z },
      { tok: "base_west", x: _apW.x, z: _apW.z }
    ];
    for (let _mfi = 0; _mfi < _SB_WORLD_FEATURES.length; _mfi++) {
      let _mf = _SB_WORLD_FEATURES[_mfi];
      if (!_mf || (_mf.kind !== "ore_r1" && _mf.kind !== "ore_r2" && _mf.kind !== "ore_r3")) continue;
      let _mx = _cx + Number(_mf.x || 0);
      let _mz = _cz + Number(_mf.z || 0);
      let _mTok = "mine_" + _mf.id;
      let _bestAncTok = "base_se";
      let _bestAncD = 1e9;
      for (let _bai = 0; _bai < _baseAnchors.length; _bai++) {
        let _ba = _baseAnchors[_bai];
        let _bd = Math.hypot(_mx - _ba.x, _mz - _ba.z);
        if (_bd < _bestAncD) {
          _bestAncD = _bd;
          _bestAncTok = _ba.tok;
        }
      }
      if (_mf.kind !== "ore_r1") {
        for (let _oni = 0; _oni < _nodes.length; _oni++) {
          let _ond = _nodes[_oni];
          let _od = Math.hypot(_mx - _ond.x, _mz - _ond.z);
          if (_od < _bestAncD) {
            _bestAncD = _od;
            _bestAncTok = _opTok(_ond.idx);
          }
        }
      }
      _mineNodes.push({
        id: _mTok,
        mineId: _mf.id,
        kind: _mf.kind,
        tierNum: Number(_mf.tierNum || 1),
        x: _mx,
        z: _mz,
        anchor: _bestAncTok
      });
      _addLink(_bestAncTok, _mTok, "mine_spur");
    }
  }

  let _topo = {
    v: 4,
    seed: _seed,
    cx: _cx,
    cz: _cz,
    rx: _rx,
    rz: _rz,
    wallR: _wallR,
    nodes: _nodes,
    mineNodes: _mineNodes,
    edges: _edges
  };

  for (let _wi = 0; _wi < _nodes.length; _wi++) {
    let _nd = _nodes[_wi];
    _sb_p.putInt("sb_wf_x_" + _wi, _nd.x);
    _sb_p.putInt("sb_wf_z_" + _wi, _nd.z);
    _sb_p.putString("sb_wf_links_" + _wi, _nd.links.join(","));
    let _curOwnInit = _sb_p.contains("sb_wf_owner_" + _wi) ? String(_sb_p.getString("sb_wf_owner_" + _wi) || "").trim() : "";
    if (_curOwnInit !== "friendly" && _curOwnInit !== "enemy") {
      _sb_p.putString("sb_wf_owner_" + _wi, String(_nd.defOwner || "enemy"));
    }
  }
  let _topoJsonStr = JSON.stringify(_topo);
  _sb_p.putString("sb_wf_topology_json", _topoJsonStr);
  _sb_p.putBoolean("sb_wf_v4_circular", true);
  _sb_wfTopoCache = { raw: _topoJsonStr, topo: _topo };
  _sb_wfBearingsCache = {};
  return _topo;
}

var _sb_wfTopoCache = { raw: "", topo: null };
var _sb_wfBearingsCache = {};
var _sb_wfRoadMetaCache = {};

function _sb_invalidateWarfrontCaches() {
  _sb_wfTopoCache = { raw: "", topo: null };
  _sb_wfBearingsCache = {};
  _sb_wfRoadMetaCache = {};
}

function _sb_hydrateWarfrontRoadMeta(_sb_p, _segKey) {
  if (!_sb_p || !_segKey) return { lv: 1, hp: 100, bridge: false, severed: false };
  if (_sb_wfRoadMetaCache[_segKey]) return _sb_wfRoadMetaCache[_segKey];
  let _lvK = "sb_wf_road_lv_" + _segKey;
  let _hpK = "sb_wf_road_hp_" + _segKey;
  let _brK = "sb_wf_road_bridge_" + _segKey;
  let _svK = "sb_wf_road_severed_" + _segKey;
  if (!_sb_p.contains(_lvK)) _sb_p.putInt(_lvK, 1);
  if (!_sb_p.contains(_hpK)) _sb_p.putInt(_hpK, 100);
  if (!_sb_p.contains(_brK)) _sb_p.putBoolean(_brK, false);
  if (!_sb_p.contains(_svK)) _sb_p.putBoolean(_svK, false);
  let _meta = {
    lv: Math.max(1, Math.min(3, _sb_p.getInt(_lvK))),
    hp: Math.max(0, Math.min(100, _sb_p.getInt(_hpK))),
    bridge: Boolean(_sb_p.getBoolean(_brK)),
    severed: Boolean(_sb_p.getBoolean(_svK))
  };
  _sb_wfRoadMetaCache[_segKey] = _meta;
  return _meta;
}

function _sb_dispatchRoadSegmentTier(_sb_srv, _sb_lvl, _sb_p, _geom, _roadMeta) {
  if (!_geom || !_sb_p) return;
  let _meta = _roadMeta || _sb_hydrateWarfrontRoadMeta(_sb_p, _geom.key);
  if (typeof _SB_HOOKS === "object" && _SB_HOOKS && Array.isArray(_SB_HOOKS.buildRoadSegment)) {
    for (let _hi = 0; _hi < _SB_HOOKS.buildRoadSegment.length; _hi++) {
      try { _SB_HOOKS.buildRoadSegment[_hi](_sb_srv, _sb_lvl, _sb_p, _geom, _meta); } catch (_eHookRoad) {}
    }
  }
}

function _sb_loadWarfrontTopology(_sb_p, _sb_lvlOpt) {
  if (!_sb_p) return null;
  if (_sb_p.contains("sb_wf_topology_json") && _sb_p.getBoolean("sb_wf_v4_circular")) {
    let _raw = String(_sb_p.getString("sb_wf_topology_json") || "");
    if (_raw && _raw === _sb_wfTopoCache.raw && _sb_wfTopoCache.topo) {
      return _sb_wfTopoCache.topo;
    }
    if (_raw && _raw.charAt(0) === "{") {
      try {
        let _t = JSON.parse(_raw);
        if (_t && Array.isArray(_t.nodes) && _t.nodes.length >= 16) {
          _sb_wfTopoCache = { raw: _raw, topo: _t };
          _sb_wfBearingsCache = {};
          return _t;
        }
      } catch (_eT) {}
    }
  }
  return _sb_initWarfrontTopology(_sb_p, _sb_lvlOpt);
}

function _sb_buildWarfrontOutpostList(_sb_p) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _topo = _sb_loadWarfrontTopology(_sb_p, null);
  let _list = [];
  if (!_topo || !Array.isArray(_topo.nodes)) return _list;

  for (let _i = 0; _i < _topo.nodes.length; _i++) {
    let _nd = _topo.nodes[_i];
    let _idx = Number(_nd.idx);
    let _ox = _sb_p.contains("sb_wf_x_" + _idx) ? _sb_p.getInt("sb_wf_x_" + _idx) : Number(_nd.x);
    let _oz = _sb_p.contains("sb_wf_z_" + _idx) ? _sb_p.getInt("sb_wf_z_" + _idx) : Number(_nd.z);
    let _linksStr = _sb_p.contains("sb_wf_links_" + _idx) ? String(_sb_p.getString("sb_wf_links_" + _idx) || "") : "";
    let _links = _linksStr ? _linksStr.split(",") : (Array.isArray(_nd.links) ? _nd.links : []);
    let _ownKey = "sb_wf_owner_" + _idx;
    let _rawOwner = _sb_p.contains(_ownKey) ? String(_sb_p.getString(_ownKey) || "").trim() : "";
    let _owner = (_rawOwner === "friendly" || _rawOwner === "enemy") ? _rawOwner : String(_nd.defOwner || "enemy");
    if (!_sb_p.contains(_ownKey) || (_rawOwner !== "friendly" && _rawOwner !== "enemy")) {
      _sb_p.putString(_ownKey, _owner);
    }
    let _tierKey = "sb_wf_tier_" + _idx;
    let _effTier = _sb_p.contains(_tierKey) ? Math.max(1, Math.min(5, _sb_p.getInt(_tierKey))) : Number(_nd.tier || 1);
    let _mainLvKey = "sb_wf_main_lv_" + _idx;
    let _mainLv = _sb_p.contains(_mainLvKey)
      ? Math.max(0, Math.min(4, _sb_p.getInt(_mainLvKey)))
      : ((_owner === "friendly" && _nd.defOwner === "friendly") ? 1 : 0);
    let _branch = _sb_p.contains("sb_wf_spec_" + _idx) ? String(_sb_p.getString("sb_wf_spec_" + _idx) || "bunker") : "bunker";
    if (_branch !== "bunker" && _branch !== "medbay" && _branch !== "ae2_hub" && _branch !== "motor_depot") _branch = "bunker";
    let _eBranches = ["bastion", "artillery", "bio_relay", "motor_pool"];
    let _eBranch = _eBranches[_idx % 4];
    let _maxHistLv = _sb_p.contains("sb_wf_max_lv_" + _idx) ? Math.max(0, Math.min(4, _sb_p.getInt("sb_wf_max_lv_" + _idx))) : 0;
    let _truceUntil = _sb_p.contains("sb_wf_truce_until_" + _idx) ? Number(_sb_p.getInt("sb_wf_truce_until_" + _idx)) : 0;
    let _name;
    if (_nd.defOwner === "friendly") {
      _name = _nd.code + " " + _nd.labelBase + " [Lv" + _mainLv + "]";
    } else if (_owner === "friendly") {
      _name = "✓ " + _nd.code + " " + _nd.labelBase + " (我方 Lv" + _mainLv + ")";
    } else {
      _name = _nd.code + " " + _nd.labelBase + " [敵軍 T" + _effTier + "]";
    }
    _list.push({
      idx: _idx,
      id: _nd.id || ("wf_outpost_" + _idx),
      lane: _nd.lane,
      code: _nd.code,
      tier: _effTier,
      baseTier: Number(_nd.tier || 1),
      mainLv: _mainLv,
      branch: _branch,
      enemyBranch: _eBranch,
      historicMaxLv: _maxHistLv,
      truceUntil: _truceUntil,
      x: _ox,
      z: _oz,
      dist: Math.round(Math.hypot(_ox - _cx, _oz - _cz)),
      defOwner: _nd.defOwner,
      owner: _owner,
      name: _name,
      links: _links
    });
  }
  return _list;
}

function _sb_resolveTopologyEndpoint(_topo, _tok, _sb_p) {
  let _cx = _sb_p ? _sb_p.getInt("sb_core_x") : _topo.cx;
  let _cz = _sb_p ? _sb_p.getInt("sb_core_z") : _topo.cz;
  let _rx = (_sb_p && _sb_p.contains("sb_citadel_x")) ? _sb_p.getInt("sb_citadel_x") : _topo.rx;
  let _rz = (_sb_p && _sb_p.contains("sb_citadel_z")) ? _sb_p.getInt("sb_citadel_z") : _topo.rz;
  let _wallR = (typeof _sb_getWallRadius === "function" && _sb_p)
    ? _sb_getWallRadius(Math.max(0, _sb_p.getInt("sb_wall_lv") || 0))
    : (_topo.wallR || 24);
  if (_tok === "base_se" || _tok === "base_east" || _tok === "base_south" || _tok === "base_north" || _tok === "base_west") {
    let _cyR = _sb_p ? _sb_p.getInt("sb_core_y") : 64;
    let _ap = _sb_getBaseGateApproach(_sb_p, _tok, _cx, _cyR, _cz, _wallR, null);
    return { x: _ap.x, z: _ap.z, opIdx: -1, kind: "base" };
  }
  let _citAng = Math.atan2(_rz - _cz, _rx - _cx);
  if (_tok === "citadel_center") return { x: Math.round(_rx - Math.cos(_citAng) * 30), z: Math.round(_rz - Math.sin(_citAng) * 30), opIdx: -1, kind: "citadel" };
  if (_tok === "citadel_east") return { x: Math.round(_rx - Math.cos(_citAng - 0.36) * 30), z: Math.round(_rz - Math.sin(_citAng - 0.36) * 30), opIdx: -1, kind: "citadel" };
  if (_tok === "citadel_south") return { x: Math.round(_rx - Math.cos(_citAng + 0.36) * 30), z: Math.round(_rz - Math.sin(_citAng + 0.36) * 30), opIdx: -1, kind: "citadel" };
  if (_tok && _tok.indexOf("op_") === 0) {
    let _idx = parseInt(_tok.substring(3), 10);
    let _nd = _topo.nodes[_idx];
    if (_nd) {
      let _ox = (_sb_p && _sb_p.contains("sb_wf_x_" + _idx)) ? _sb_p.getInt("sb_wf_x_" + _idx) : _nd.x;
      let _oz = (_sb_p && _sb_p.contains("sb_wf_z_" + _idx)) ? _sb_p.getInt("sb_wf_z_" + _idx) : _nd.z;
      return { x: _ox, z: _oz, opIdx: _idx, kind: "outpost" };
    }
  }
  if (_tok && _tok.indexOf("mine_") === 0) {
    let _mineId = _tok.substring(5);
    if (Array.isArray(_topo.mineNodes)) {
      for (let _mi = 0; _mi < _topo.mineNodes.length; _mi++) {
        let _mn = _topo.mineNodes[_mi];
        if (_mn && (_mn.id === _tok || _mn.mineId === _mineId)) {
          return { x: _mn.x, z: _mn.z, opIdx: -1, kind: "mine", mineId: _mineId };
        }
      }
    }
    if (typeof _SB_WORLD_FEATURES !== "undefined" && Array.isArray(_SB_WORLD_FEATURES)) {
      for (let _mfi2 = 0; _mfi2 < _SB_WORLD_FEATURES.length; _mfi2++) {
        let _mf2 = _SB_WORLD_FEATURES[_mfi2];
        if (_mf2 && _mf2.id === _mineId) {
          return { x: _cx + Number(_mf2.x || 0), z: _cz + Number(_mf2.z || 0), opIdx: -1, kind: "mine", mineId: _mineId };
        }
      }
    }
  }
  return null;
}

function _sb_computeBezierRoadGeometry(_topo, _edge, _sb_p) {
  let _A = _sb_resolveTopologyEndpoint(_topo, _edge.a, _sb_p);
  let _B = _sb_resolveTopologyEndpoint(_topo, _edge.b, _sb_p);
  if (!_A || !_B) return null;
  let _dx = _B.x - _A.x;
  let _dz = _B.z - _A.z;
  let _len = Math.max(1.0, Math.hypot(_dx, _dz));
  let _ux = _dx / _len;
  let _uz = _dz / _len;
  let _px = -_uz;
  let _pz = _ux;

  let _h1 = _sb_wfHashInt(_topo.seed || 1, (_A.x * 73856093) ^ (_B.z * 19349663) ^ (_A.z * 83492791));
  let _h2 = _sb_wfHashInt(_h1, (_B.x * 2654435761) | 0);
  let _r01 = (_h1 & 0xFFFF) / 65535.0;
  let _r02 = (_h2 & 0xFFFF) / 65535.0;
  let _curv = Math.max(5.0, Math.min(18.0, _len * (0.07 + 0.05 * _r01)));
  let _sign1 = ((_h1 >>> 16) & 1) === 0 ? 1.0 : -1.0;
  let _sign2 = (_r02 < 0.70) ? _sign1 : -_sign1;

  let _cx = _sb_p ? _sb_p.getInt("sb_core_x") : _topo.cx;
  let _cz = _sb_p ? _sb_p.getInt("sb_core_z") : _topo.cz;
  let _rxC = (_sb_p && _sb_p.contains("sb_citadel_x")) ? _sb_p.getInt("sb_citadel_x") : _topo.rx;
  let _rzC = (_sb_p && _sb_p.contains("sb_citadel_z")) ? _sb_p.getInt("sb_citadel_z") : _topo.rz;
  let _wallR = (typeof _sb_getWallRadius === "function" && _sb_p)
    ? _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv") || 1))
    : (_topo.wallR || 22);

  let _avoidCheck = function (_qx, _qz) {
    if (Math.hypot(_qx - _cx, _qz - _cz) <= (_wallR + 7)) return true;
    if (_A.kind !== "citadel" && _B.kind !== "citadel" && Math.hypot(_qx - _rxC, _qz - _rzC) <= 34.0) return true;
    if ((_A.kind === "citadel" || _B.kind === "citadel") && Math.hypot(_qx - _rxC, _qz - _rzC) <= 22.0) return true;
    let _nearMineEnd = ((_A.kind === "mine" && Math.hypot(_qx - _A.x, _qz - _A.z) <= 10.0) || (_B.kind === "mine" && Math.hypot(_qx - _B.x, _qz - _B.z) <= 10.0));
    if (!_nearMineEnd && _sb_p && typeof _sb_isProtectedMinerRigCoord === "function" && _sb_isProtectedMinerRigCoord(_sb_p, Math.round(_qx), Math.round(_qz))) return true;
    if (Array.isArray(_topo.nodes)) {
      for (let _niA = 0; _niA < _topo.nodes.length; _niA++) {
        let _ndA = _topo.nodes[_niA];
        if (!_ndA) continue;
        let _nIdxA = Number(_ndA.idx);
        if (_nIdxA === _A.opIdx || _nIdxA === _B.opIdx) continue;
        let _nxA = (_sb_p && _sb_p.contains("sb_wf_x_" + _nIdxA)) ? _sb_p.getInt("sb_wf_x_" + _nIdxA) : Number(_ndA.x);
        let _nzA = (_sb_p && _sb_p.contains("sb_wf_z_" + _nIdxA)) ? _sb_p.getInt("sb_wf_z_" + _nIdxA) : Number(_ndA.z);
        if (Math.hypot(_qx - _nxA, _qz - _nzA) <= 34.0) return true;
      }
    }
    return false;
  };

  let _resolveEndpointY = function (_pt) {
    if (!_sb_p || !_pt) return null;
    if (_pt.opIdx >= 0 && _sb_p.contains("sb_wf_y_" + _pt.opIdx)) {
      return _sb_p.getInt("sb_wf_y_" + _pt.opIdx);
    }
    if (_pt.kind === "mine" && _pt.mineId && _sb_p.contains("sb_rig_y_" + _pt.mineId)) return _sb_p.getInt("sb_rig_y_" + _pt.mineId);
    if (_pt.kind === "base" && _sb_p.contains("sb_core_y")) return _sb_p.getInt("sb_core_y");
    if (_pt.kind === "citadel" && _sb_p.contains("sb_citadel_y")) return _sb_p.getInt("sb_citadel_y");
    return null;
  };
  let _yHintA = _resolveEndpointY(_A);
  let _yHintB = _resolveEndpointY(_B);
  let _dyHint = (_yHintA !== null && _yHintB !== null) ? Math.abs(_yHintB - _yHintA) : 0;
  let _apronNeed = (_A.kind === "outpost" ? 24 : 4) + (_B.kind === "outpost" ? 24 : 4);
  let _needLen = _apronNeed + _dyHint * 4.8;

  let _c1x = _A.x + _dx * 0.33 + _px * (_sign1 * _curv);
  let _c1z = _A.z + _dz * 0.33 + _pz * (_sign1 * _curv);
  let _c2x = _A.x + _dx * 0.67 + _px * (_sign2 * _curv * 0.85);
  let _c2z = _A.z + _dz * 0.67 + _pz * (_sign2 * _curv * 0.85);
  let _curvePassNonEndpointOutpost = function (_p1x, _p1z, _p2x, _p2z) {
    if (!Array.isArray(_topo.nodes)) return false;
    for (let _siC = 1; _siC <= 11; _siC++) {
      let _tt = _siC / 12.0;
      let _uu = 1.0 - _tt;
      let _pxC = (_uu * _uu * _uu) * _A.x + 3 * (_uu * _uu) * _tt * _p1x + 3 * _uu * (_tt * _tt) * _p2x + (_tt * _tt * _tt) * _B.x;
      let _pzC = (_uu * _uu * _uu) * _A.z + 3 * (_uu * _uu) * _tt * _p1z + 3 * _uu * (_tt * _tt) * _p2z + (_tt * _tt * _tt) * _B.z;
      if (_avoidCheck(_pxC, _pzC)) return true;
    }
    return false;
  };
  if (_curvePassNonEndpointOutpost(_c1x, _c1z, _c2x, _c2z)) {
    let _bendAmps = [Math.max(_curv, 36.0), 58.0, 84.0, 118.0, 156.0];
    let _bendSigns = [-_sign1, _sign1];
    let _foundBend = false;
    for (let _ba = 0; _ba < _bendAmps.length && !_foundBend; _ba++) {
      for (let _bs = 0; _bs < _bendSigns.length && !_foundBend; _bs++) {
        let _sTry = _bendSigns[_bs];
        let _amp = _bendAmps[_ba];
        let _tc1x = _A.x + _dx * 0.33 + _px * (_sTry * _amp);
        let _tc1z = _A.z + _dz * 0.33 + _pz * (_sTry * _amp);
        let _tc2x = _A.x + _dx * 0.67 + _px * (_sTry * _amp * 0.92);
        let _tc2z = _A.z + _dz * 0.67 + _pz * (_sTry * _amp * 0.92);
        if (!_curvePassNonEndpointOutpost(_tc1x, _tc1z, _tc2x, _tc2z)) {
          _c1x = _tc1x; _c1z = _tc1z; _c2x = _tc2x; _c2z = _tc2z;
          _sign1 = _sTry; _sign2 = _sTry;
          _foundBend = true;
        }
      }
    }
    if (!_foundBend) {
      _sign1 = -_sign1;
      _sign2 = -_sign2;
      _c1x = _A.x + _dx * 0.33 + _px * (_sign1 * Math.max(_curv, 48.0));
      _c1z = _A.z + _dz * 0.33 + _pz * (_sign1 * Math.max(_curv, 48.0));
      _c2x = _A.x + _dx * 0.67 + _px * (_sign2 * Math.max(_curv, 48.0) * 0.90);
      _c2z = _A.z + _dz * 0.67 + _pz * (_sign2 * Math.max(_curv, 48.0) * 0.90);
    }
  }

  let _evalCurve = null;
  let _M = Math.max(32, Math.ceil(_len * 2.5));
  if (_dyHint >= 6 && _len >= 40.0) {
    // Hillside contour switchback Catmull-Rom S-curve so steep elevation changes wind gently around ridges
    let _extraLen = Math.max(18.0, _needLen - _len);
    let _latAmp = Math.max(24.0, Math.min(_len * 0.48, Math.min(72.0, Math.sqrt(_extraLen * _len * 0.24) + 14.0)));
    let _swSign = _sign1;
    let _ctrlPts = [
      { x: _A.x, z: _A.z },
      { x: _A.x + _dx * 0.14, z: _A.z + _dz * 0.14 },
      { x: _A.x + _dx * 0.33 + _px * (_swSign * _latAmp), z: _A.z + _dz * 0.33 + _pz * (_swSign * _latAmp) },
      { x: _A.x + _dx * 0.50, z: _A.z + _dz * 0.50 },
      { x: _A.x + _dx * 0.67 - _px * (_swSign * _latAmp), z: _A.z + _dz * 0.67 - _pz * (_swSign * _latAmp) },
      { x: _A.x + _dx * 0.86, z: _A.z + _dz * 0.86 },
      { x: _B.x, z: _B.z }
    ];
    if (_avoidCheck(_ctrlPts[2].x, _ctrlPts[2].z) || _avoidCheck(_ctrlPts[4].x, _ctrlPts[4].z)) {
      _swSign = -_swSign;
      _ctrlPts[2] = { x: _A.x + _dx * 0.33 + _px * (_swSign * _latAmp), z: _A.z + _dz * 0.33 + _pz * (_swSign * _latAmp) };
      _ctrlPts[4] = { x: _A.x + _dx * 0.67 - _px * (_swSign * _latAmp), z: _A.z + _dz * 0.67 - _pz * (_swSign * _latAmp) };
    }
    let _nSeg = _ctrlPts.length - 1;
    _M = Math.max(64, Math.ceil((_len + _latAmp * 2.5) * 2.5));
    _evalCurve = function (_t) {
      let _scaled = Math.max(0.0, Math.min(_nSeg - 1e-6, _t * _nSeg));
      let _i = Math.floor(_scaled);
      let _lt = _scaled - _i;
      let _p0c = _ctrlPts[Math.max(0, _i - 1)];
      let _p1c = _ctrlPts[_i];
      let _p2c = _ctrlPts[Math.min(_nSeg, _i + 1)];
      let _p3c = _ctrlPts[Math.min(_nSeg, _i + 2)];
      let _lt2 = _lt * _lt;
      let _lt3 = _lt2 * _lt;
      return {
        x: 0.5 * ((2 * _p1c.x) + (-_p0c.x + _p2c.x) * _lt + (2 * _p0c.x - 5 * _p1c.x + 4 * _p2c.x - _p3c.x) * _lt2 + (-_p0c.x + 3 * _p1c.x - 3 * _p2c.x + _p3c.x) * _lt3),
        z: 0.5 * ((2 * _p1c.z) + (-_p0c.z + _p2c.z) * _lt + (2 * _p0c.z - 5 * _p1c.z + 4 * _p2c.z - _p3c.z) * _lt2 + (-_p0c.z + 3 * _p1c.z - 3 * _p2c.z + _p3c.z) * _lt3)
      };
    };
  } else {
    _evalCurve = function (_t) {
      let _u = 1.0 - _t;
      let _u2 = _u * _u;
      let _t2 = _t * _t;
      let _b0 = _u2 * _u;
      let _b1 = 3.0 * _u2 * _t;
      let _b2 = 3.0 * _u * _t2;
      let _b3 = _t2 * _t;
      return {
        x: _b0 * _A.x + _b1 * _c1x + _b2 * _c2x + _b3 * _B.x,
        z: _b0 * _A.z + _b1 * _c1z + _b2 * _c2z + _b3 * _B.z
      };
    };
  }

  let _rawPts = [];
  let _cum = [0.0];
  let _p0 = _evalCurve(0.0);
  _rawPts.push(_p0);
  for (let _mi = 1; _mi <= _M; _mi++) {
    let _pm = _evalCurve(_mi / _M);
    _rawPts.push(_pm);
    _cum.push(_cum[_mi - 1] + Math.hypot(_pm.x - _rawPts[_mi - 1].x, _pm.z - _rawPts[_mi - 1].z));
  }
  let _totalLen = Math.max(1.0, _cum[_M]);
  let _steps = Math.max(2, Math.round(_totalLen));
  let _samples = [];
  let _ri = 0;
  for (let _s = 0; _s <= _steps; _s++) {
    let _targetD = (_s / _steps) * _totalLen;
    while (_ri < _M - 1 && _cum[_ri + 1] < _targetD) _ri++;
    let _segSpan = Math.max(1e-6, _cum[_ri + 1] - _cum[_ri]);
    let _f = Math.max(0.0, Math.min(1.0, (_targetD - _cum[_ri]) / _segSpan));
    let _sx = _rawPts[_ri].x + (_rawPts[_ri + 1].x - _rawPts[_ri].x) * _f;
    let _sz = _rawPts[_ri].z + (_rawPts[_ri + 1].z - _rawPts[_ri].z) * _f;
    _samples.push({ x: _sx, z: _sz, rx: Math.round(_sx), rz: Math.round(_sz), tx: _ux, tz: _uz, nx: _px, nz: _pz });
  }
  for (let _s = 0; _s <= _steps; _s++) {
    let _prev = _samples[Math.max(0, _s - 1)];
    let _next = _samples[Math.min(_steps, _s + 1)];
    let _tx = _next.x - _prev.x;
    let _tz = _next.z - _prev.z;
    let _tl = Math.max(1e-6, Math.hypot(_tx, _tz));
    _samples[_s].tx = _tx / _tl;
    _samples[_s].tz = _tz / _tl;
    _samples[_s].nx = -_samples[_s].tz;
    _samples[_s].nz = _samples[_s].tx;
  }
  let _aProbe = _samples[Math.min(_steps, 13)];
  let _bProbe = _samples[Math.max(0, _steps - 13)];
  let _midPt = _samples[Math.floor(_steps / 2)] || { x: (_A.x + _B.x) * 0.5, z: (_A.z + _B.z) * 0.5 };
  let _thetaA = Math.atan2(_aProbe.z - _A.z, _aProbe.x - _A.x);
  let _thetaB = Math.atan2(_bProbe.z - _B.z, _bProbe.x - _B.x);
  return {
    key: _edge.key,
    lane: _edge.lane,
    A: _A,
    B: _B,
    c1x: _c1x,
    c1z: _c1z,
    c2x: _c2x,
    c2z: _c2z,
    midX: _midPt.x,
    midZ: _midPt.z,
    steps: _steps,
    samples: _samples,
    thetaA: _thetaA,
    thetaB: _thetaB
  };
}

function _sb_getOutpostGateBearings(_sb_p, _sb_op) {
  let _bearings = [];
  if (!_sb_p || !_sb_op) return _bearings;
  let _topo = _sb_loadWarfrontTopology(_sb_p, null);
  let _bKey = null;
  if (_topo) {
    _bKey = String(_topo.seed) + ":" + _topo.cx + "," + _topo.cz + ":" + _sb_op.idx + ":" + (_sb_p.contains("sb_wf_y_" + _sb_op.idx) ? _sb_p.getInt("sb_wf_y_" + _sb_op.idx) : "n");
    if (Array.isArray(_sb_op.links)) {
      for (let _li = 0; _li < _sb_op.links.length; _li++) {
        let _lk = String(_sb_op.links[_li] || "");
        if (_lk.indexOf("op_") === 0) {
          let _nIdx = _lk.substring(3);
          _bKey += "," + (_sb_p.contains("sb_wf_y_" + _nIdx) ? _sb_p.getInt("sb_wf_y_" + _nIdx) : "n");
        } else if (_lk === "citadel") {
          _bKey += ",c" + (_sb_p.contains("sb_citadel_y") ? _sb_p.getInt("sb_citadel_y") : "n");
        }
      }
    }
    if (_sb_wfBearingsCache[_bKey]) {
      return _sb_wfBearingsCache[_bKey];
    }
  }
  if (_topo && Array.isArray(_topo.edges)) {
    let _tok = "op_" + _sb_op.idx;
    for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
      let _ed = _topo.edges[_ei];
      if (_ed.a !== _tok && _ed.b !== _tok) continue;
      let _geom = _sb_computeBezierRoadGeometry(_topo, _ed, _sb_p);
      if (!_geom) continue;
      _bearings.push(_ed.a === _tok ? _geom.thetaA : _geom.thetaB);
    }
  }
  let _cardBearings = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5];
  for (let _ci = 0; _ci < _cardBearings.length; _ci++) {
    let _ca = _cardBearings[_ci];
    let _dup = false;
    for (let _bi = 0; _bi < _bearings.length; _bi++) {
      let _df = Math.atan2(Math.sin(_ca - _bearings[_bi]), Math.cos(_ca - _bearings[_bi]));
      if (Math.abs(_df) < 0.22) { _dup = true; break; }
    }
    if (!_dup) _bearings.push(_ca);
  }
  if (_bKey) {
    _sb_wfBearingsCache[_bKey] = _bearings;
  }
  return _bearings;
}

function _sb_getOutpostTemplateKey(_sb_p, _sb_op) {
  let _isF = (_sb_op && _sb_op.owner === "friendly");
  if (_isF) {
    let _mlv = (_sb_p && _sb_op)
      ? (_sb_p.contains("sb_wf_main_lv_" + _sb_op.idx)
        ? Math.max(0, Math.min(4, _sb_p.getInt("sb_wf_main_lv_" + _sb_op.idx)))
        : (_sb_op.mainLv !== undefined ? Number(_sb_op.mainLv) : (_sb_op.defOwner === "friendly" ? 1 : 0)))
      : 1;
    if (_mlv <= 0) return "outposts/friendly_lv0_ruins";
    if (_mlv === 1) return "outposts/friendly_lv1_standard";
    let _br = (_sb_p && _sb_op && _sb_p.contains("sb_wf_spec_" + _sb_op.idx))
      ? String(_sb_p.getString("sb_wf_spec_" + _sb_op.idx) || "bunker")
      : (_sb_op && _sb_op.branch ? String(_sb_op.branch) : "bunker");
    if (_br !== "bunker" && _br !== "medbay" && _br !== "ae2_hub" && _br !== "motor_depot") _br = "bunker";
    return "outposts/friendly_" + _br + "_lv" + Math.max(2, Math.min(4, _mlv));
  }
  let _tier = Math.max(1, Math.min(5, Number((_sb_op && _sb_op.tier) || 1)));
  let _eBranches = ["bastion", "artillery", "bio_relay", "motor_pool"];
  let _eBr = (_sb_op && _sb_op.enemyBranch) ? String(_sb_op.enemyBranch) : _eBranches[Number((_sb_op && _sb_op.idx) || 0) % 4];
  return "outposts/enemy_" + _eBr + "_t" + _tier;
}

function _sb_getOutpostFootprintRadius(_sb_p, _sb_op, _opManOpt) {
  let _opMan = _opManOpt;
  if (!_opMan && typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) {
    let _k = _sb_getOutpostTemplateKey(_sb_p, _sb_op);
    _opMan = _SB_ARCH_MANIFEST[_k] || _SB_ARCH_MANIFEST[(_sb_op && _sb_op.owner === "friendly") ? ("outposts/friendly_t" + Math.max(1, Number((_sb_op && _sb_op.mainLv) || 1))) : ("outposts/enemy_t" + Math.max(1, Number((_sb_op && _sb_op.tier) || 1)))];
  }
  if (_opMan && Array.isArray(_opMan.center_rel) && Array.isArray(_opMan.size)) {
    let _rx = Math.max(Number(_opMan.center_rel[0]), Number(_opMan.size[0]) - Number(_opMan.center_rel[0]));
    let _rz = Math.max(Number(_opMan.center_rel[2]), Number(_opMan.size[2]) - Number(_opMan.center_rel[2]));
    return Math.max(15, Math.min(36, Math.ceil(Math.max(_rx, _rz))));
  }
  if (_sb_op && _sb_op.owner === "friendly") {
    let _mlv = Number(_sb_op.mainLv || 0);
    return (_mlv >= 4) ? 35 : ((_mlv === 3) ? 30 : ((_mlv === 2) ? 23 : 17));
  }
  let _et = Number((_sb_op && _sb_op.tier) || 1);
  return (_et >= 5) ? 35 : ((_et === 4) ? 31 : ((_et === 3) ? 27 : ((_et === 2) ? 23 : 17)));
}

function _sb_getOutpostBayCap(_mainLv) {
  let _lv = Math.max(0, Math.min(4, Number(_mainLv || 0)));
  if (_lv <= 0) return 0;
  if (_lv === 1) return 1;
  if (_lv === 2) return 2;
  return 3;
}

function _sb_isCircularOutpostRoadAngle(_sb_p, _sb_op, _dx, _dz) {
  let _dist = Math.hypot(_dx, _dz);
  if (_dist < 2.2) return false;
  let _bearings = _sb_getOutpostGateBearings(_sb_p, _sb_op);
  let _ang = Math.atan2(_dz, _dx);
  let _opR = _sb_getOutpostFootprintRadius(_sb_p, _sb_op, null);
  let _halfCut = (_opR >= 30) ? 4.2 : 2.8;
  for (let _bi = 0; _bi < _bearings.length; _bi++) {
    let _diff = Math.atan2(Math.sin(_ang - _bearings[_bi]), Math.cos(_ang - _bearings[_bi]));
    if (Math.cos(_diff) <= 0.0) continue;
    let _effR = Math.max(8.0, Math.min(_opR, _dist));
    if (Math.abs(_diff) * _effR <= (_halfCut + 0.3) && Math.abs(Math.sin(_diff)) * _dist <= _halfCut) {
      return true;
    }
  }
  return false;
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

function _sb_isOutpostFootprintLoaded(_sb_lvl, _ox, _oz, _radOpt) {
  if (!_sb_lvl) return false;
  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _rawR = (_radOpt !== undefined && _radOpt !== null && isFinite(Number(_radOpt))) ? Number(_radOpt) : 20;
    let _r = Math.max(8, Math.min(40, Math.ceil(_rawR)));
    let _pts = [
      [_ox, _oz],
      [_ox - _r, _oz - _r],
      [_ox + _r, _oz - _r],
      [_ox - _r, _oz + _r],
      [_ox + _r, _oz + _r],
      [_ox - _r, _oz],
      [_ox + _r, _oz],
      [_ox, _oz - _r],
      [_ox, _oz + _r]
    ];
    for (let _i = 0; _i < _pts.length; _i++) {
      if (!_sb_lvl.isLoaded(new _Pos(_pts[_i][0], 64, _pts[_i][1]))) return false;
    }
    return true;
  } catch (_eLd) {
    return false;
  }
}

function _sb_findClampedOutpostY(_sb_lvl, _sb_p, _sb_op, _sb_allOps) {
  let _ox = _sb_op.x;
  let _oz = _sb_op.z;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");

  // Sample real hillside elevation across outpost footprint so mountain ridges preserve real height differences
  let _vals = [];
  for (let _gx = -12; _gx <= 12; _gx += 4) {
    for (let _gz = -12; _gz <= 12; _gz += 4) {
      let _prof = _sb_sampleTerrainProfile(_sb_lvl, _ox + _gx, _oz + _gz);
      if (_prof && !_prof.isWater && isFinite(Number(_prof.groundY))) {
        _vals.push(Number(_prof.groundY));
      }
    }
  }
  let _medY = 68;
  if (_vals.length > 0) {
    _vals.sort((a, b) => a - b);
    _medY = _vals[Math.floor(_vals.length / 2)];
  }
  let _oy = Math.max(63, Math.min(160, Math.round(_medY)));

  // Soft gradient clamp relative to neighbor elevation so winding hillside roads stay <= 1:2 slope
  let _links = Array.isArray(_sb_op.links) ? _sb_op.links : [];
  for (let _li = 0; _li < _links.length; _li++) {
    let _tok = String(_links[_li] || "");
    if (_tok.indexOf("op_") !== 0) continue;
    let _nbIdx = parseInt(_tok.substring(3), 10);
    if (_sb_p.contains("sb_wf_y_" + _nbIdx)) {
      let _nbY = _sb_p.getInt("sb_wf_y_" + _nbIdx);
      _oy = Math.max(63, Math.min(160, Math.max(_nbY - 26, Math.min(_nbY + 26, _oy))));
    }
  }
  if (Math.hypot(_ox - _cx, _oz - _cz) < 160.0) {
    _oy = Math.max(63, Math.min(160, Math.max(_cy - 20, Math.min(_cy + 20, _oy))));
  }
  return Math.max(63, Math.min(160, _oy));
}

function _sb_clearBlockEntityInventory(_sb_lvl, _pos) {
  if (!_sb_lvl || !_pos) return;
  try {
    let _be = _sb_lvl.getBlockEntity(_pos);
    if (!_be) return;
    try { if (typeof _be.clearContent === "function") _be.clearContent(); } catch (_eCc) {}
    try {
      if (typeof _be.getInternalInventory === "function") {
        let _inv = _be.getInternalInventory();
        if (_inv && typeof _inv.size === "function") {
          let _sz = Number(_inv.size());
          for (let _si = 0; _si < _sz; _si++) {
            try { if (typeof _inv.setItemDirect === "function") _inv.setItemDirect(_si, Item.empty); } catch (_eSd) {}
          }
        }
      }
    } catch (_eGi) {}
  } catch (_eBe) {}
}

function _sb_setBlockSuppressDrops(_sb_lvl, _wx, _wy, _wz, _prefId, _fbId) {
  if (!_sb_lvl) return false;
  let _n = _sb_nat();
  let _pos = new _n.MBP(_wx, _wy, _wz);
  _sb_clearBlockEntityInventory(_sb_lvl, _pos);
  if (String(_prefId) === "minecraft:air") {
    _sb_lvl.setBlock(_pos, _n.AIR, 50);
    return true;
  }
  let _RL = null;
  let _Blocks = null;
  try {
    _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    _Blocks = _sb_cls("net.minecraft.world.level.block.Blocks");
  } catch (_eClsR) {}
  if (_RL) {
    try {
      let _blk = _n.Reg.BLOCK.get(_RL.parse(String(_prefId || "minecraft:polished_deepslate")));
      if (_blk && (!_Blocks || _blk !== _Blocks.AIR)) {
        _sb_lvl.setBlock(_pos, _blk.defaultBlockState(), 50);
        return true;
      }
    } catch (_eSb1) {}
    try {
      let _blk2 = _n.Reg.BLOCK.get(_RL.parse(String(_fbId || "minecraft:polished_deepslate")));
      if (_blk2 && (!_Blocks || _blk2 !== _Blocks.AIR)) {
        _sb_lvl.setBlock(_pos, _blk2.defaultBlockState(), 50);
        return true;
      }
    } catch (_eSb2) {}
  }
  _sb_safeSetBlock(_sb_lvl, _wx, _wy, _wz, _prefId, _fbId);
  return true;
}

function _sb_purgeOutpostItemDrops(_sb_lvl, _ox, _oy, _oz, _rad) {
  if (!_sb_lvl) return 0;
  let _cnt = 0;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _ItemEntity = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
    if (!_AABB || !_ItemEntity) return 0;
    let _r = Math.max(16, Number(_rad || 36));
    let _ents = _sb_lvl.getEntitiesWithin(new _AABB(_ox - _r, _oy - 8, _oz - _r, _ox + _r, _oy + 48, _oz + _r));
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (!_e || !(_e instanceof _ItemEntity)) continue;
      let _prot = false;
      try {
        if (_e.tags && _e.tags.contains("sb_strategic_crate")) _prot = true;
        if (_e.persistentData && _e.persistentData.getBoolean("sb_strategic_crate")) _prot = true;
      } catch (_eTag) {}
      if (!_prot) {
        _e.discard();
        _cnt++;
      }
    }
  } catch (_ePurge) {}
  return _cnt;
}

function _sb_buildCircularOutpostGateFlares(_sb_lvl, _sb_p, _sb_op, _oy, _opRadiusOpt) {
  if (!_sb_lvl || !_sb_p || !_sb_op) return;
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _opR = Math.max(14, Number(_opRadiusOpt || _sb_getOutpostFootprintRadius(_sb_p, _sb_op, null)));
  let _bearings = _sb_getOutpostGateBearings(_sb_p, _sb_op);
  let _cellCurbMap = {};
  let _cellList = [];
  for (let _bi = 0; _bi < _bearings.length; _bi++) {
    let _ang = _bearings[_bi];
    let _ux = Math.cos(_ang);
    let _uz = Math.sin(_ang);
    let _nx = -_uz;
    let _nz = _ux;
    for (let _r = _opR - 2.0; _r <= _opR + 3.5; _r += 0.35) {
      let _cxR = _sb_op.x + _ux * _r;
      let _czR = _sb_op.z + _uz * _r;
      for (let _w = -2.75; _w <= 2.751; _w += 0.35) {
        let _tx = Math.round(_cxR + _nx * _w);
        let _tz = Math.round(_czR + _nz * _w);
        if (Math.hypot(_tx - _sb_op.x, _tz - _sb_op.z) <= (_opR - 2.5)) continue;
        let _isCurb = (Math.abs(_w) >= 2.05);
        let _ck = _tx + "," + _tz;
        if (_cellCurbMap[_ck] === undefined) {
          _cellCurbMap[_ck] = _isCurb;
          _cellList.push({ x: _tx, z: _tz, k: _ck });
        } else if (!_isCurb && _cellCurbMap[_ck]) {
          _cellCurbMap[_ck] = false;
        }
      }
    }
  }
  for (let _ci = 0; _ci < _cellList.length; _ci++) {
    let _c = _cellList[_ci];
    let _curb = Boolean(_cellCurbMap[_c.k]);
    _sb_fillFoundationSkirt(_sb_lvl, _c.x, _oy, _c.z, _curb, 0);
    _sb_setBlockSuppressDrops(_sb_lvl, _c.x, _oy - 1, _c.z, _curb ? "minecraft:polished_deepslate" : "minecraft:gray_concrete", "minecraft:polished_deepslate");
    _sb_clearColumnAir(_sb_lvl, _c.x, _c.z, _oy, _oy + 6, _mp);
  }
}

function _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op, _forceRebuild) {
  let _ox = _sb_op.x;
  let _oz = _sb_op.z;
  let _opKey = _sb_getOutpostTemplateKey(_sb_p, _sb_op);
  let _opMan = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST)
    ? (_SB_ARCH_MANIFEST[_opKey] || _SB_ARCH_MANIFEST[(_sb_op.owner === "friendly") ? ("outposts/friendly_t" + Math.max(1, Number(_sb_op.mainLv || 1))) : ("outposts/enemy_t" + Math.max(1, Number(_sb_op.tier || 1)))])
    : null;
  let _opRadius = _sb_getOutpostFootprintRadius(_sb_p, _sb_op, _opMan);
  let _tempFlBoxOp = null;
  let _flPad = Math.max(28, _opRadius + 10);
  if (!_sb_isOutpostFootprintLoaded(_sb_lvl, _ox, _oz, _flPad)) {
    if (_sb_srv) {
      _tempFlBoxOp = { x0: _ox - _flPad, z0: _oz - _flPad, x1: _ox + _flPad, z1: _oz + _flPad };
      try {
        _sb_srv.runCommandSilent("forceload add " + _tempFlBoxOp.x0 + " " + _tempFlBoxOp.z0 + " " + _tempFlBoxOp.x1 + " " + _tempFlBoxOp.z1);
        if (typeof _sb_lvl.getChunk === "function") {
          for (let _cxC = (_ox - _flPad) >> 4; _cxC <= (_ox + _flPad) >> 4; _cxC++) {
            for (let _czC = (_oz - _flPad) >> 4; _czC <= (_oz + _flPad) >> 4; _czC++) {
              _sb_lvl.getChunk(_cxC, _czC);
            }
          }
        }
      } catch (_eFlOp) {}
    } else if (!_forceRebuild) {
      return null;
    }
  }
  try {
  let _allOps = _sb_buildWarfrontOutpostList(_sb_p);
  let _oy = _sb_p.contains("sb_wf_y_" + _sb_op.idx)
    ? Math.max(63, Math.min(160, _sb_p.getInt("sb_wf_y_" + _sb_op.idx)))
    : _sb_findClampedOutpostY(_sb_lvl, _sb_p, _sb_op, _allOps);
  _sb_p.putInt("sb_wf_y_" + _sb_op.idx, _oy);

  let _isF = (_sb_op.owner === "friendly");
  let _tier = _isF ? Math.max(0, Math.min(4, Number(_sb_op.mainLv !== undefined ? _sb_op.mainLv : 0))) : Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  let _n = _sb_nat();
  let _mp = new _n.MBP();

  let _alreadyBuilt = (!_forceRebuild) && _sb_p.getBoolean("sb_wf_built_" + _sb_op.idx);
  if (_forceRebuild) {
    try {
      let _AABBwf = _sb_cls("net.minecraft.world.phys.AABB");
      let _oldEntsW = _sb_lvl.getEntitiesWithin(new _AABBwf(_ox - 16, _oy - 4, _oz - 16, _ox + 16, _oy + 16, _oz + 16));
      for (let _wiE = 0; _wiE < _oldEntsW.size(); _wiE++) {
        let _oeW = _oldEntsW.get(_wiE);
        if (_oeW && _oeW.tags && _oeW.tags.contains("sb_outpost_spec_turret")) {
          _oeW.discard();
        }
      }
    } catch (_eClrTurW) {}
  }
  let _prevBuiltR = _sb_p.contains("sb_wf_built_r_" + _sb_op.idx) ? Math.max(15, _sb_p.getInt("sb_wf_built_r_" + _sb_op.idx)) : 36;
  let _manHalfDiag = (_opMan && Array.isArray(_opMan.size)) ? Math.ceil(Math.hypot(Number(_opMan.size[0]) / 2, Number(_opMan.size[2]) / 2)) : _opRadius;
  let _newFootR = Math.max(_opRadius, _manHalfDiag);
  let _clearR = Math.max(_prevBuiltR, _opRadius, _newFootR) + 6;
  let _ringMax = _alreadyBuilt ? _opRadius : (_forceRebuild ? _clearR : Math.max(_opRadius + 6, _clearR));
  for (let _dx = -_ringMax; _dx <= _ringMax; _dx++) {
    for (let _dz = -_ringMax; _dz <= _ringMax; _dz++) {
      let _wx = _ox + _dx;
      let _wz = _oz + _dz;
      let _d = Math.hypot(_dx, _dz);

      // Union-footprint outer cleanup & natural terrain restoration when rebuilding/upgrading
      if (_d > (_opRadius + 5)) {
        if (_forceRebuild && _d <= _clearR) {
          for (let _cyT = _oy - 1; _cyT <= _oy + 44; _cyT++) {
            _mp.set(_wx, _cyT, _wz);
            let _bstT = _sb_lvl.getBlockState(_mp);
            if (_bstT.isAir()) continue;
            let _tbId = String(_n.Reg.BLOCK.getKey(_bstT.getBlock()).toString());
            let _shortId = (_tbId.indexOf("minecraft:") === 0) ? _tbId.substring(10) : _tbId;
            if (
              _shortId === "grass_block" || _shortId === "dirt" || _shortId === "coarse_dirt" || _shortId === "rooted_dirt" ||
              _shortId === "podzol" || _shortId === "stone" || _shortId === "deepslate" || _shortId === "tuff" ||
              _shortId === "granite" || _shortId === "diorite" || _shortId === "andesite" || _shortId === "sand" ||
              _shortId === "red_sand" || _shortId === "sandstone" || _shortId === "gravel" || _shortId === "clay" ||
              _shortId === "mud" || _shortId === "snow_block" || _shortId === "water" || _shortId === "lava" ||
              _shortId === "terracotta" || _shortId === "calcite" || _shortId.indexOf("_log") !== -1
            ) {
              continue;
            }
            _sb_clearBlockEntityInventory(_sb_lvl, _mp);
            _sb_lvl.setBlock(_mp, _n.AIR, 50);
          }
          let _profRest = _sb_sampleTerrainProfile(_sb_lvl, _wx, _wz);
          let _restY = (_profRest && !_profRest.isWater && isFinite(Number(_profRest.groundY))) ? Math.round(Number(_profRest.groundY)) : (_oy - 1);
          if (_restY < _oy - 1) {
            _sb_fillFoundationSkirt(_sb_lvl, _wx, _restY + 1, _wz, false, 0);
            _sb_setBlockSuppressDrops(_sb_lvl, _wx, _restY, _wz, "minecraft:grass_block", "minecraft:dirt");
          }
        } else {
          for (let _cyT = _oy; _cyT <= _oy + 32; _cyT++) {
            _mp.set(_wx, _cyT, _wz);
            let _bstT = _sb_lvl.getBlockState(_mp);
            if (_bstT.isAir()) continue;
            let _tbId = String(_n.Reg.BLOCK.getKey(_bstT.getBlock()).toString());
            if (_tbId.indexOf("leaves") !== -1 || _tbId.indexOf("vine") !== -1 || _tbId.indexOf("azalea") !== -1) {
              _sb_lvl.setBlock(_mp, _n.AIR, 50);
            }
          }
        }
        continue;
      }

      let _isGateAngle = _sb_isCircularOutpostRoadAngle(_sb_p, _sb_op, _dx, _dz);

      // Smooth 1:2 terrace grading apron outside outpost perimeter
      if (_d > (_opRadius + 0.5)) {
        if (_alreadyBuilt && !_forceRebuild) continue;
        for (let _cyT = _oy - 1; _cyT <= _oy + 40; _cyT++) {
          _mp.set(_wx, _cyT, _wz);
          let _bstT = _sb_lvl.getBlockState(_mp);
          if (_bstT.isAir()) continue;
          let _tbId = String(_n.Reg.BLOCK.getKey(_bstT.getBlock()).toString());
          if (_forceRebuild) {
            if (_tbId !== "minecraft:grass_block" && _tbId !== "minecraft:dirt" && _tbId !== "minecraft:stone" && _tbId !== "minecraft:deepslate") {
              _sb_clearBlockEntityInventory(_sb_lvl, _mp);
              _sb_lvl.setBlock(_mp, _n.AIR, 50);
            }
          } else if (_tbId.indexOf("leaves") !== -1 || _tbId.indexOf("log") !== -1 || _tbId.indexOf("wood") !== -1 ||
              _tbId.indexOf("vine") !== -1 || _tbId.indexOf("azalea") !== -1 || _tbId.indexOf("moss_carpet") !== -1 ||
              _tbId.indexOf("mangrove_roots") !== -1 || _tbId.indexOf("grass") !== -1 || _tbId.indexOf("fern") !== -1 ||
              _tbId.indexOf("flower") !== -1) {
            if (_tbId !== "minecraft:grass_block") {
              _sb_lvl.setBlock(_mp, _n.AIR, 50);
            }
          }
        }
        if (!_isGateAngle) {
          let _rise = Math.floor((_d - _opRadius) / 2.0);
          let _maxTerY = _oy + _rise;
          let _minTerY = _oy - _rise;
          let _profT = _sb_sampleTerrainProfile(_sb_lvl, _wx, _wz);
          if (_profT && !_profT.isWater) {
            if (_profT.groundY > _maxTerY + 1) {
              _sb_clearColumnAir(_sb_lvl, _wx, _wz, _maxTerY + 1, _profT.groundY + 4, _mp);
              _sb_setBlockSuppressDrops(_sb_lvl, _wx, _maxTerY, _wz, (_d <= _opRadius + 2.5) ? "minecraft:polished_deepslate" : "minecraft:grass_block", "minecraft:dirt");
            } else if (_profT.groundY < _minTerY) {
              for (let _fyT = Math.max(48, _profT.groundY); _fyT < _minTerY; _fyT++) {
                _sb_setBlockSuppressDrops(_sb_lvl, _wx, _fyT, _wz, (_fyT === _minTerY - 1) ? "minecraft:polished_deepslate" : "minecraft:cobbled_deepslate", "minecraft:dirt");
              }
            }
          }
        }
        continue;
      }

      // Clear circular interior columns (suppressing all BlockEntity & drop spills) & extend solid skirts BEFORE placing template
      if (_forceRebuild) {
        for (let _cyClr = _oy; _cyClr <= _oy + 44; _cyClr++) {
          _mp.set(_wx, _cyClr, _wz);
          _sb_clearBlockEntityInventory(_sb_lvl, _mp);
        }
      }
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _oy, _wz, _d > (_opRadius - 2.0), 0);
      _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 1, _wz, _isGateAngle ? "minecraft:gray_concrete" : "minecraft:polished_deepslate", "minecraft:polished_deepslate");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _oy, _oy + 44, _mp);
    }
  }

  // Stamp multi-tile v2 StarCraft-style faction outpost centered accurately via center_rel
  if (_forceRebuild && typeof _sb_relocateNpcsBeforeBuild === "function") {
    try {
      _sb_relocateNpcsBeforeBuild(_sb_lvl, _ox - _opRadius - 2, _oy - 4, _oz - _opRadius - 2, _ox + _opRadius + 2, _oy + 28, _oz + _opRadius + 2, { x: _ox + 0.5, y: _oy + 1.5, z: _oz + 0.5 });
    } catch (_eRelocOp) {}
  }
  let _opHalfX = (_opMan && Array.isArray(_opMan.center_rel)) ? Math.floor(Number(_opMan.center_rel[0])) : ((_opMan && Array.isArray(_opMan.size)) ? Math.floor(Number(_opMan.size[0]) / 2) : 14);
  let _opHalfZ = (_opMan && Array.isArray(_opMan.center_rel)) ? Math.floor(Number(_opMan.center_rel[2])) : ((_opMan && Array.isArray(_opMan.size)) ? Math.floor(Number(_opMan.size[2]) / 2) : 14);
  if (_forceRebuild) {
    let _clrBeX = Math.max(_opHalfX, _opRadius);
    let _clrBeZ = Math.max(_opHalfZ, _opRadius);
    for (let _bxC = _ox - _clrBeX; _bxC <= _ox + _clrBeX; _bxC++) {
      for (let _bzC = _oz - _clrBeZ; _bzC <= _oz + _clrBeZ; _bzC++) {
        for (let _byC = _oy - 1; _byC <= _oy + 24; _byC++) {
          _mp.set(_bxC, _byC, _bzC);
          _sb_clearBlockEntityInventory(_sb_lvl, _mp);
        }
      }
    }
  }
  if (typeof _sb_placeArchTemplate === "function") {
    let _placedTpl = _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _opKey, _ox - _opHalfX, _oy - 1, _oz - _opHalfZ, "none", "outpost_" + _sb_op.idx, false);
    if (!_placedTpl) {
      let _fbKey = "outposts/" + (_isF ? "friendly_t" : "enemy_t") + Math.max(1, Math.min(5, _tier || 1));
      let _fbMan = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_fbKey] : null;
      let _fbHx = (_fbMan && Array.isArray(_fbMan.size)) ? Math.floor(Number(_fbMan.size[0]) / 2) : 14;
      let _fbHz = (_fbMan && Array.isArray(_fbMan.size)) ? Math.floor(Number(_fbMan.size[2]) / 2) : 14;
      _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _fbKey, _ox - _fbHx, _oy - 1, _oz - _fbHz, "none", "outpost_" + _sb_op.idx, false);
    }
  }
  try {
    _sb_applyOutpostCreepGradient(_sb_lvl, _sb_p, _sb_op, _oy, _opRadius, !_isF);
  } catch (_eCreepGrad) {}

  // Re-ensure dynamic Bezier road-angle gate cutouts & approach apron at outer ring
  for (let _dx = -(_opRadius + 2); _dx <= (_opRadius + 2); _dx++) {
    for (let _dz = -(_opRadius + 2); _dz <= (_opRadius + 2); _dz++) {
      let _wx = _ox + _dx;
      let _wz = _oz + _dz;
      let _d = Math.hypot(_dx, _dz);
      if (_d > (_opRadius + 2.0) || _d <= (_opRadius - 4.0)) continue;
      if (!_sb_isCircularOutpostRoadAngle(_sb_p, _sb_op, _dx, _dz)) continue;
      if (_d > _opRadius - 2.0) {
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _oy, _wz, false, 0);
      }
      _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 1, _wz, "minecraft:gray_concrete", "minecraft:polished_deepslate");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _oy, _oy + 6, _mp);
    }
  }

  // Preserve exact core beacon & reward chest coordinates cleanly
  let _towerTop = 6 + Math.max(1, _tier);
  _sb_setBlockSuppressDrops(_sb_lvl, _ox - 5, _oy + _towerTop - 1, _oz - 5, _isF ? "minecraft:emerald_block" : "minecraft:redstone_block", "minecraft:iron_block");
  _sb_setBlockSuppressDrops(_sb_lvl, _ox, _oy, _oz, _isF ? "oritech:iron_plating_block" : "minecraft:crying_obsidian", "minecraft:iron_block");
  _sb_setBlockSuppressDrops(_sb_lvl, _ox, _oy + 1, _oz, _isF ? "minecraft:emerald_block" : "minecraft:redstone_block", "minecraft:iron_block");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _ox + 4, _oy, _oz - 4, "south", _isF ? "starfall_bastion:chests/poi_t2_armory" : "starfall_bastion:chests/poi_t2_airlift");

  // Clean gate threshold flares aligned to edge bearings
  _sb_buildCircularOutpostGateFlares(_sb_lvl, _sb_p, _sb_op, _oy, _opRadius);
  _sb_p.putInt("sb_wf_built_r_" + _sb_op.idx, _newFootR);
  _sb_purgeOutpostItemDrops(_sb_lvl, _ox, _oy, _oz, _clearR + 4);

  // Restore unlocked bay pads on re-materialization
  if (_isF && _tier >= 1) {
    let _ammoLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_ammo_lv_" + _sb_op.idx)));
    if (_ammoLv >= 1 && typeof _sb_buildOutpostAmmoDepot === "function") {
      _sb_buildOutpostAmmoDepot(_sb_lvl, _ox, _oy, _oz, _ammoLv);
    }
    let _vehLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_veh_depot_lv_" + _sb_op.idx)));
    if (_vehLv >= 1 && typeof _sb_buildOutpostVehicleDepot === "function") {
      _sb_buildOutpostVehicleDepot(_sb_lvl, _ox, _oy, _oz, _vehLv);
    }
    let _resLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_resupply_lv_" + _sb_op.idx)));
    if (_resLv >= 1 && typeof _sb_buildOutpostResupplyDepot === "function") {
      _sb_buildOutpostResupplyDepot(_sb_lvl, _ox, _oy, _oz, _resLv);
    }
  }

  if (_isF && _tier >= 1) {
    let _tlvF = _sb_getTroopLevel(_sb_p);
    let _UUIDf = _sb_cls("java.util.UUID");
    let _owUuidF = _UUIDf.fromString("00000000-0000-4000-8000-535441524641");
    try {
      if (_sb_srv.players && _sb_srv.players.size() > 0 && _sb_srv.players.get(0)) {
        _owUuidF = _sb_srv.players.get(0).uuid;
      }
    } catch (_eOwF) {}
    let _fRoles = ["sb_role_rifleman", "sb_role_heavy", "sb_role_medic", "sb_role_marksman", "sb_role_sapper", "sb_role_at"];
    for (let _gi = 0; _gi < 2; _gi++) {
      let _g = _sb_lvl.createEntity("easy_npc:humanoid");
      if (_g) {
        let _spG = _sb_findPassableSpawnPos(_sb_lvl, _ox + (_gi === 0 ? -3 : 3), _oy, _oz + 3, 5, false);
        _g.setPosition(_spG.x + 0.5, _spG.y, _spG.z + 0.5);
        _g.addTag("sb_base_guard");
        _g.addTag("sb_tactical_ai");
        _g.addTag(_fRoles[(_sb_op.idx + _gi) % _fRoles.length]);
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
  if (!_sb_p.contains("sb_wf_main_lv_" + _sb_op.idx)) {
    _sb_p.putInt("sb_wf_main_lv_" + _sb_op.idx, (_isF && _sb_op.defOwner === "friendly") ? 1 : 0);
  }
  let _curCoords = String(_sb_p.getString("sb_wf_coords_json") || "");
  let _coordTok = _ox + "," + _oy + "," + _oz;
  if (_curCoords.indexOf(_coordTok) === -1) {
    _sb_p.putString("sb_wf_coords_json", _curCoords ? (_curCoords + ";" + _coordTok) : _coordTok);
  }
  if (_isF && _tier >= 2) {
    try {
      let _layOp = (typeof _sb_reserveBaseLayoutSlots === "function")
        ? _sb_reserveBaseLayoutSlots(_sb_p, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"), _sb_getWallRadius(_sb_p.getInt("sb_wall_lv")))
        : null;
      if (_layOp && _layOp.reserved_slots && _layOp.reserved_slots.outpost_bays) {
        _layOp.reserved_slots.outpost_bays[String(_sb_op.idx)] = { x: _ox, y: _oy, z: _oz, tier: _tier, radius: _opRadius };
        _sb_p.putString("sb_base_layout_json", JSON.stringify(_layOp));
      }
    } catch (_eOpLay) {}
  }
  _sb_onWarfrontOutpostMaterialized(_sb_srv, _sb_lvl, _sb_p, _sb_op, _oy, _forceRebuild ? "rebuild" : "materialize");
  if (typeof _SB_HOOKS === "object" && _SB_HOOKS && Array.isArray(_SB_HOOKS.postOutpostBuild)) {
    for (let _hOp = 0; _hOp < _SB_HOOKS.postOutpostBuild.length; _hOp++) {
      try { _SB_HOOKS.postOutpostBuild[_hOp](_sb_srv, _sb_lvl, _sb_p, _sb_op, _oy, _tier); } catch (_ePostOp) {}
    }
  }
  _sb_purgeOutpostItemDrops(_sb_lvl, _ox, _oy, _oz, Math.max(44, _clearR + 8));
  return _oy;
  } finally {
    if (_tempFlBoxOp && _sb_srv) {
      try {
        _sb_srv.runCommandSilent("forceload remove " + _tempFlBoxOp.x0 + " " + _tempFlBoxOp.z0 + " " + _tempFlBoxOp.x1 + " " + _tempFlBoxOp.z1);
      } catch (_eRmFlOp) {}
    }
  }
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

function _sb_buildOutpostApproachRamps(_sb_lvl, _ox, _oy, _oz, _lane, _sb_pOpt, _sb_opOpt) {
  if (_sb_lvl && _sb_pOpt && _sb_opOpt) {
    _sb_buildCircularOutpostGateFlares(_sb_lvl, _sb_pOpt, _sb_opOpt, _oy);
  }
}

function _sb_tickOutpostGradualRepair(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_playersInZone, _sb_maxBlocks) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_op) return { repaired: 0, remaining: 0 };
  let _ox = _sb_op.x;
  let _oz = _sb_op.z;
  if (!isFinite(Number(_ox)) || !isFinite(Number(_oz))) return { repaired: 0, remaining: 0 };
  let _oy = (_sb_oy !== null && _sb_oy !== undefined && _sb_oy !== "" && typeof _sb_oy !== "boolean" && isFinite(Number(_sb_oy)))
    ? Math.round(Number(_sb_oy))
    : null;
  if (_oy === null) {
    if (_sb_p.contains("sb_wf_y_" + _sb_op.idx)) {
      _oy = _sb_p.getInt("sb_wf_y_" + _sb_op.idx);
    } else if (typeof _sb_findSurfaceY === "function") {
      let _surfY = _sb_findSurfaceY(_sb_lvl, _ox, _oz);
      if (_surfY !== null && _surfY !== undefined && _surfY !== "" && typeof _surfY !== "boolean" && isFinite(Number(_surfY))) {
        _oy = Math.round(Number(_surfY));
      }
    }
  }
  if (_oy === null || !isFinite(Number(_oy))) return { repaired: 0, remaining: 0 };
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
  _queue.push({ x: _ox, y: _oy, z: _oz, pref: _isF ? "oritech:iron_plating_block" : "minecraft:crying_obsidian", fb: "minecraft:iron_block" });
  _queue.push({ x: _ox, y: _oy + 1, z: _oz, pref: _isF ? "minecraft:emerald_block" : "minecraft:redstone_block", fb: "minecraft:emerald_block" });

  // 2. Circular deck floor (d <= 11.5) & perimeter wall (11.5 < d <= 12.5)
  for (let _dx = -13; _dx <= 13; _dx++) {
    for (let _dz = -13; _dz <= 13; _dz++) {
      let _d = Math.hypot(_dx, _dz);
      if (_d > 12.5) continue;
      let _wx = _ox + _dx;
      let _wz = _oz + _dz;
      let _isGate = _sb_isCircularOutpostRoadAngle(_sb_p, _sb_op, _dx, _dz);
      let _flBlk = _isGate ? "minecraft:gray_concrete" : "minecraft:polished_deepslate";
      _queue.push({ x: _wx, y: _oy - 2, z: _wz, pref: "minecraft:deepslate_bricks", fb: "minecraft:cobblestone" });
      _queue.push({ x: _wx, y: _oy - 1, z: _wz, pref: _flBlk, fb: "minecraft:polished_deepslate" });
      if (_d > 11.5 && !_isGate) {
        _queue.push({ x: _wx, y: _oy, z: _wz, pref: _wallBlk, fb: _wallFb });
        if (_tier >= 4 || ((_dx + _dz) % 2 === 0)) {
          _queue.push({ x: _wx, y: _oy + 1, z: _wz, pref: (_tier >= 4 && ((_dx + _dz) % 2 !== 0)) ? _wallBlk : _capBlk, fb: "minecraft:deepslate_brick_slab" });
        }
      }
    }
  }

  // 3. Signal tower (-6..-5, -6..-5)
  let _towerTop = 7 + _tier;
  for (let _px = -6; _px <= -5; _px++) {
    for (let _pz = -6; _pz <= -5; _pz++) {
      for (let _py = 0; _py <= _towerTop; _py++) {
        let _tb = (_py === 0) ? "oritech:machine_frame_block" : ((_py % 3 === 0) ? "oritech:carbon_plating_block" : "superbwarfare:steel_block");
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
        _sb_setBlockSuppressDrops(_sb_lvl, _it.x, _it.y, _it.z, _it.pref, _it.fb);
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

  // M4: Ensure EasyNPC tactical units receive real TaCZ firearms via StarfallCombatBridge
  if (_sb_type === "easy_npc:humanoid" || _sb_type === "easy_npc:humanoid_slim") {
    try {
      if (_sb_ent.tags && !_sb_ent.tags.contains("sb_tactical_ai")) {
        _sb_ent.addTag("sb_tactical_ai");
      }
      _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_sb_ent);
      return;
    } catch (_eTacEq) {}
  }

  let _swordId = (_lv >= 5) ? "minecraft:netherite_sword" : ((_lv >= 3) ? "minecraft:diamond_sword" : "minecraft:iron_sword");
  let _isCrossbowRole = (_sb_type === "crossbowman" || (_sb_ent && _sb_ent.tags && _sb_ent.tags.contains("sb_role_crossbowman")));
  let _isBowRole = (_sb_type === "bowman" || (_sb_ent && _sb_ent.tags && _sb_ent.tags.contains("sb_role_bowman")));
  let _isShieldRole = (_sb_type === "shieldman" || (_sb_ent && _sb_ent.tags && _sb_ent.tags.contains("sb_role_shieldman")));
  if (_isCrossbowRole) {
    _setSlotSafe(_sb_EqSlot.MAINHAND, "minecraft:crossbow");
    try { _sb_ent.getInventory().addItem(Item.of("minecraft:arrow", 64)); } catch (_eAr1) {}
  } else if (_isBowRole) {
    _setSlotSafe(_sb_EqSlot.MAINHAND, (_lv >= 2) ? "minecraft:crossbow" : "minecraft:bow");
    try { _sb_ent.getInventory().addItem(Item.of("minecraft:arrow", 64)); } catch (_eAr2) {}
  } else if (_isShieldRole) {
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
      if (_sb_ent.tags.contains("sb_hired_type_shieldman") || _sb_ent.tags.contains("sb_role_shieldman")) return "shieldman";
      if (_sb_ent.tags.contains("sb_hired_type_crossbowman") || _sb_ent.tags.contains("sb_role_crossbowman")) return "crossbowman";
      if (_sb_ent.tags.contains("sb_hired_type_bowman") || _sb_ent.tags.contains("sb_role_bowman")) return "bowman";
    }
  } catch (_eT) {}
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

function _sb_findPassableSpawnPos(_sb_lvl, _sb_x, _sb_yHint, _sb_z, _searchR, _tallMob) {
  let _rx = Math.round(Number(_sb_x));
  let _rz = Math.round(Number(_sb_z));
  let _yH = Math.round(Number(_sb_yHint || 64));
  if (!_sb_lvl) return { x: _rx, y: _yH, z: _rz };
  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _needH = _tallMob ? 3 : 2;
    let _maxR = Math.max(1, Math.min(8, Number(_searchR || 5)));
    let _isClearAt = function (_tx, _ty, _tz) {
      let _belowSt = _sb_lvl.getBlockState(new _Pos(_tx, _ty - 1, _tz));
      if (!_belowSt || _belowSt.isAir() || !_belowSt.blocksMotion()) return false;
      let _belowId = String(_sb_lvl.getBlock(_tx, _ty - 1, _tz).id || "");
      if (_belowId === "minecraft:water" || _belowId === "minecraft:lava") return false;
      for (let _dy = 0; _dy < _needH; _dy++) {
        let _st = _sb_lvl.getBlockState(new _Pos(_tx, _ty + _dy, _tz));
        if (_st && !_st.isAir() && _st.blocksMotion()) return false;
      }
      return true;
    };
    let _scanCol = function (_tx, _tz) {
      for (let _dy = 0; _dy <= 8; _dy++) {
        let _yUp = _yH + _dy;
        if (_yUp <= 190 && _isClearAt(_tx, _yUp, _tz)) return _yUp;
        if (_dy > 0) {
          let _yDn = _yH - _dy;
          if (_yDn >= 48 && _isClearAt(_tx, _yDn, _tz)) return _yDn;
        }
      }
      return null;
    };
    let _hit0 = _scanCol(_rx, _rz);
    if (_hit0 !== null) return { x: _rx, y: _hit0, z: _rz };
    for (let _r = 1; _r <= _maxR; _r++) {
      for (let _dx = -_r; _dx <= _r; _dx++) {
        for (let _dz = -_r; _dz <= _r; _dz++) {
          if (Math.max(Math.abs(_dx), Math.abs(_dz)) !== _r) continue;
          let _hit = _scanCol(_rx + _dx, _rz + _dz);
          if (_hit !== null) return { x: _rx + _dx, y: _hit, z: _rz + _dz };
        }
      }
    }
    let _fbY = _sb_findSafeBuildY(_sb_lvl, _rx, _rz).y;
    return { x: _rx, y: Math.max(_yH - 2, _fbY), z: _rz };
  } catch (_eSpPos) {
    return { x: _rx, y: _yH, z: _rz };
  }
}

function _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _sb_typeId, _sb_x, _sb_y, _sb_z, _sb_isFriendly, _sb_name, _sb_lane, _sb_p, _sb_strFactor) {
  try {
    let _e = _sb_lvl.createEntity(_sb_typeId);
    if (!_e) return null;
    let _isTall = (String(_sb_typeId) === "minecraft:iron_golem" || String(_sb_typeId) === "minecraft:ravager" || String(_sb_typeId).indexOf("mutant") !== -1);
    let _sp = _sb_findPassableSpawnPos(_sb_lvl, _sb_x, _sb_y, _sb_z, 5, _isTall);
    _e.setPosition(_sp.x + 0.5, _sp.y, _sp.z + 0.5);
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
    1: ["easy_npc:humanoid", "minecraft:zombie", "easy_npc:humanoid"],
    2: ["easy_npc:humanoid", "minecraft:pillager", "easy_npc:humanoid", "minecraft:zombie"],
    3: ["easy_npc:humanoid", "minecraft:vindicator", "easy_npc:humanoid", "minecraft:blaze"],
    4: ["easy_npc:humanoid", "minecraft:vindicator", "easy_npc:humanoid", "minecraft:blaze"],
    5: ["easy_npc:humanoid", "minecraft:evoker", "easy_npc:humanoid", "minecraft:blaze"]
  };
  let _eRoles = ["sb_role_rifleman", "sb_role_heavy", "sb_role_at", "sb_role_marksman", "sb_role_breacher"];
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

  let _opR = Math.max(15, Number((typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_sb_p, _sb_op, null) : 18));
  for (let _i = 0; _i < _spawnList.length; _i++) {
    let _spec = _spawnList[_i];
    let _ang = (_i / Math.max(1, _spawnList.length)) * Math.PI * 2 + Math.random() * 0.5;
    let _dist = _opR + 10 + Math.random() * 12;
    let _sx = Math.round(_sb_op.x + Math.cos(_ang) * _dist);
    let _sz = Math.round(_sb_op.z + Math.sin(_ang) * _dist);
    let _sy = _sb_oy;
    try {
      let _candY = _sb_findSafeBuildY(_sb_lvl, _sx, _sz).y;
      _sy = Math.max(_sb_oy - 2, _candY);
    } catch (_eSy) {}
    let _isTallCap = (String(_spec.id) === "minecraft:ravager" || String(_spec.id).indexOf("mutant") !== -1);
    let _spMob = _sb_findPassableSpawnPos(_sb_lvl, _sx, _sy, _sz, 6, _isTallCap);
    _sx = _spMob.x;
    _sy = _spMob.y;
    _sz = _spMob.z;
    try {
      let _m = _sb_lvl.createEntity(_spec.id);
      if (!_m) continue;
      _m.setPosition(_sx + 0.5, _sy, _sz + 0.5);
      _m.addTag("sb_cap_defender");
      _m.addTag("sb_lane_enemy");
      _m.addTag("sb_lane_id_" + _sb_op.lane);
      if (String(_spec.id) === "easy_npc:humanoid") {
        _m.addTag("sb_tactical_ai");
        _m.addTag("sb_enemy_humanoid");
        _m.addTag(_eRoles[_i % _eRoles.length]);
      }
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
      let _aaDist = _opR + 13;
      let _aaX = Math.round(_sb_op.x + Math.cos(0.785) * _aaDist);
      let _aaZ = Math.round(_sb_op.z + Math.sin(0.785) * _aaDist);
      let _aaHintY = _sb_oy;
      try { _aaHintY = Math.max(_sb_oy - 2, _sb_findSafeBuildY(_sb_lvl, _aaX, _aaZ).y); } catch (_eAaY) {}
      let _spAa = _sb_findPassableSpawnPos(_sb_lvl, _aaX, _aaHintY, _aaZ, 6, false);
      let _aaEnt = _sb_spawnAntiArmorTrooper(_sb_lvl, _spAa.x, _spAa.y, _spAa.z, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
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
  _sb_op.mainLv = 0;
  _sb_p.putString("sb_wf_owner_" + _sb_op.idx, "friendly");
  _sb_p.putInt("sb_wf_main_lv_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_stage_" + _sb_op.idx, 0);
  _sb_removeOutpostCapBossbar(_sb_srv, _sb_op.idx);
  let _tickCapNow = Number(_sb_srv.tickCount);
  _sb_p.putInt("sb_wf_grepulse_cd_" + _sb_op.idx, _tickCapNow + 1200);
  // M4: 90s (1800t) prep truce -> counterattack
  _sb_p.putInt("sb_wf_truce_until_" + _sb_op.idx, _tickCapNow + 1800);
  // M4: 40-50% alloy repair restoration on recaptured micro-upgrades
  let _histMain = Math.max(0, _sb_p.getInt("sb_wf_max_lv_" + _sb_op.idx));
  if (_histMain >= 1) {
    let _repairFrac = 0.45;
    let _restoredMain = Math.max(1, Math.round(_histMain * _repairFrac));
    _sb_op.mainLv = _restoredMain;
    _sb_p.putInt("sb_wf_main_lv_" + _sb_op.idx, _restoredMain);
    let _ammoH = _sb_p.getInt("sb_wf_ammo_lv_" + _sb_op.idx);
    let _vehH = _sb_p.getInt("sb_wf_veh_depot_lv_" + _sb_op.idx);
    let _resH = _sb_p.getInt("sb_wf_resupply_lv_" + _sb_op.idx);
    if (_ammoH > 0) _sb_p.putInt("sb_wf_ammo_lv_" + _sb_op.idx, Math.max(1, Math.round(_ammoH * 0.5)));
    if (_vehH > 0) _sb_p.putInt("sb_wf_veh_depot_lv_" + _sb_op.idx, Math.max(1, Math.round(_vehH * 0.5)));
    if (_resH > 0) _sb_p.putInt("sb_wf_resupply_lv_" + _sb_op.idx, Math.max(1, Math.round(_resH * 0.5)));
  }
  try {
    let _AABB_clr = _sb_cls("net.minecraft.world.phys.AABB");
    let _clrBox = new _AABB_clr(_sb_op.x - 28, _sb_oy - 6, _sb_op.z - 28, _sb_op.x + 28, _sb_oy + 18, _sb_op.z + 28);
    let _clrEnts = _sb_lvl.getEntitiesWithin(_clrBox);
    for (let _ci = 0; _ci < _clrEnts.size(); _ci++) {
      let _ce = _clrEnts.get(_ci);
      if (_ce && _ce.isAlive() && _ce.tags && _ce.tags.contains("sb_cap_defender")) {
        _ce.discard();
      }
    }
  } catch (_eClrDef) {}

  // Materialize Lv0 scarred friendly ruins upon capture (sub-facilities remain locked until upgraded to Lv1+)
  _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op, true);
  let _capRad = _sb_getOutpostFootprintRadius(_sb_p, _sb_op, null);
  if (typeof _sb_resyncRoadsForEndpoint === "function") {
    _sb_resyncRoadsForEndpoint(_sb_lvl, _sb_p, "op_" + _sb_op.idx, _capRad, 2, _sb_oy, _sb_srv);
  }
  _sb_onWarfrontOutpostMaterialized(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, "captured_friendly");

  let _gTypes = ["easy_npc:humanoid", "easy_npc:humanoid", "easy_npc:humanoid"];
  let _gNames = ["§a[據點突擊步兵]", "§a[據點戰地醫護]", "§a[據點精準射手]"];
  let _gRoles = ["sb_role_rifleman", "sb_role_medic", "sb_role_marksman"];
  for (let _gi = 0; _gi < 3; _gi++) {
    let _ug = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _gTypes[_gi], _sb_op.x + (_gi - 1) * 2, _sb_oy, _sb_op.z + 3, true, _gNames[_gi], _sb_op.lane, _sb_p, null);
    if (_ug) {
      _ug.addTag("sb_tactical_ai");
      _ug.addTag(_gRoles[_gi]);
      try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_ug); } catch (_eTlC) {}
    }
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
  let _wasCitLinked = Boolean(_sb_p.getBoolean("sb_citadel_link_unlocked"));
  let _nowCitLinked = (typeof _sb_syncCitadelLinkFlag === "function") ? _sb_syncCitadelLinkFlag(_sb_p) : false;
  if (_nowCitLinked && !_wasCitLinked) {
    _sb_srv.tell("§a§l[戰線貫通！] §f已打通直達敵方異變主堡的補給連線！敵方主堡戰線封鎖護盾已解除，現在可以進攻主堡！");
  }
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

function _sb_setOutpostLockBossbar(_sb_srv, _sb_op, _ticksLeft, _sb_nearPls) {
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _Comp = _sb_cls("net.minecraft.network.chat.Component");
    let _Color = _sb_cls("net.minecraft.world.BossEvent$BossBarColor");
    let _Overlay = _sb_cls("net.minecraft.world.BossEvent$BossBarOverlay");
    let _rl = _RL.parse("starfall:outpost_cap_" + _sb_op.idx);
    let _secTotal = Math.max(0, Math.ceil(_ticksLeft / 20));
    let _mm = Math.floor(_secTotal / 60);
    let _ss = _secTotal % 60;
    let _mmStr = (_mm < 10 ? "0" : "") + _mm;
    let _ssStr = (_ss < 10 ? "0" : "") + _ss;
    let _pct = Math.max(0, Math.min(100, Math.round((_ticksLeft / 12000.0) * 100)));
    let _ownerTag = (_sb_op.owner === "friendly") ? "§b我方護盾鎖定" : "§5敵方護盾鎖定";
    let _txt = "§b§l[據點護盾鎖定中 " + _sb_op.code + "] §f剩餘 §e" + _mmStr + ":" + _ssStr + " §7| " + _ownerTag;
    let _bar = _cbe.get(_rl);
    let _comp = _Comp.literal(_txt);
    if (!_bar) _bar = _cbe.create(_rl, _comp);
    else _bar.setName(_comp);
    _bar.setColor((_sb_op.owner === "friendly") ? _Color.BLUE : _Color.PURPLE);
    _bar.setOverlay(_Overlay.PROGRESS);
    _bar.setMax(100);
    _bar.setValue(_pct);
    _bar.setVisible(true);
    _bar.setPlayers(_sb_nearPls);
  } catch (_eScbLk) {}
}

function _sb_enemyCaptureOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy) {
  let _oldMainLv = _sb_p.contains("sb_wf_main_lv_" + _sb_op.idx) ? Math.max(0, Math.min(4, _sb_p.getInt("sb_wf_main_lv_" + _sb_op.idx))) : 0;
  let _oldMaxHist = _sb_p.contains("sb_wf_max_lv_" + _sb_op.idx) ? Math.max(0, Math.min(4, _sb_p.getInt("sb_wf_max_lv_" + _sb_op.idx))) : 0;
  if (_oldMainLv > _oldMaxHist) {
    _sb_p.putInt("sb_wf_max_lv_" + _sb_op.idx, _oldMainLv);
  }
  let _stageNow = (typeof _sb_computeBaseStage === "function") ? Number(_sb_computeBaseStage(_sb_p).stage || 1) : 1;
  let _stageTier = Math.max(1, Math.min(5, Math.ceil(_stageNow / 2)));
  let _scaledTier = Math.max(Number(_sb_op.baseTier || _sb_op.tier || 1), _stageTier);

  _sb_op.owner = "enemy";
  _sb_op.mainLv = 0;
  _sb_op.tier = _scaledTier;
  _sb_p.putString("sb_wf_owner_" + _sb_op.idx, "enemy");
  _sb_p.putInt("sb_wf_main_lv_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_tier_" + _sb_op.idx, _scaledTier);
  _sb_p.putInt("sb_wf_ecap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_stage_" + _sb_op.idx, 0);
  _sb_removeOutpostCapBossbar(_sb_srv, _sb_op.idx);
  let _eLockTick = Number(_sb_srv.tickCount);
  _sb_p.putInt("sb_wf_grepulse_cd_" + _sb_op.idx, _eLockTick + 1200);
  // M4: 90s (1800t) prep truce -> counterattack
  _sb_p.putInt("sb_wf_truce_until_" + _sb_op.idx, _eLockTick + 1800);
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
    let _fBox = new _AABBf(_sb_op.x - 32, _sb_oy - 12, _sb_op.z - 32, _sb_op.x + 32, _sb_oy + 20, _sb_op.z + 32);
    let _fNear = _sb_lvl.getEntitiesWithin(_fBox);
    for (let _fiF = 0; _fiF < _fNear.size(); _fiF++) {
      let _fe = _fNear.get(_fiF);
      if (_fe && _fe.isAlive() && _fe.tags && _fe.tags.contains("sb_lane_friendly")) {
        _fe.setPosition(_rxF + 0.5 + (_fiF % 3), _ryF + 1.0, _rzF + 0.5 + Math.floor(_fiF / 3));
      }
    }
  } catch (_eRegroupF) {}

  _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op, true);
  let _eCapRad = _sb_getOutpostFootprintRadius(_sb_p, _sb_op, null);
  if (typeof _sb_resyncRoadsForEndpoint === "function") {
    _sb_resyncRoadsForEndpoint(_sb_lvl, _sb_p, "op_" + _sb_op.idx, _eCapRad, 2, _sb_oy, _sb_srv);
  }
  _sb_onWarfrontOutpostMaterialized(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, "captured_enemy");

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
  if (typeof _sb_syncCitadelLinkFlag === "function") {
    _sb_syncCitadelLinkFlag(_sb_p);
  }
  _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
}

function _sb_hasFriendlyCitadelLink(_sb_p) {
  if (!_sb_p) return false;
  let _topo = _sb_loadWarfrontTopology(_sb_p, null);
  if (!_topo || !Array.isArray(_topo.nodes) || !Array.isArray(_topo.edges)) return false;
  let _adj = {};
  for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
    let _ed = _topo.edges[_ei];
    if (!_ed || !_ed.a || !_ed.b) continue;
    if (!_adj[_ed.a]) _adj[_ed.a] = [];
    if (!_adj[_ed.b]) _adj[_ed.b] = [];
    _adj[_ed.a].push(_ed.b);
    _adj[_ed.b].push(_ed.a);
  }
  let _isFriendlyTok = function (_tok) {
    if (_tok.indexOf("base_") === 0) return true;
    if (_tok.indexOf("op_") === 0) {
      let _idx = parseInt(_tok.substring(3), 10);
      if (isNaN(_idx) || !_topo.nodes[_idx]) return false;
      let _own = _sb_p.contains("sb_wf_owner_" + _idx) ? String(_sb_p.getString("sb_wf_owner_" + _idx)) : String(_topo.nodes[_idx].defOwner || "enemy");
      return _own === "friendly";
    }
    return false;
  };
  let _queue = ["base_se", "base_east", "base_south", "base_north", "base_west"];
  let _visited = {};
  for (let _qi = 0; _qi < _queue.length; _qi++) _visited[_queue[_qi]] = true;
  let _head = 0;
  while (_head < _queue.length) {
    let _cur = _queue[_head++];
    let _nbs = _adj[_cur] || [];
    for (let _ni = 0; _ni < _nbs.length; _ni++) {
      let _nb = _nbs[_ni];
      if (_nb.indexOf("citadel_") === 0) return true;
      if (_visited[_nb]) continue;
      if (_isFriendlyTok(_nb)) {
        _visited[_nb] = true;
        _queue.push(_nb);
      }
    }
  }
  return false;
}

function _sb_syncCitadelLinkFlag(_sb_p) {
  let _unlocked = _sb_hasFriendlyCitadelLink(_sb_p);
  if (_sb_p) _sb_p.putBoolean("sb_citadel_link_unlocked", _unlocked);
  try {
    let _BrCitL = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrCitL) _BrCitL.setCitadelLinkUnlocked(_unlocked);
  } catch (_eCitLk) {}
  return _unlocked;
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
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_afk_paused") || _sb_p.getBoolean("sb_victory")) return;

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
    if (!_tBleed && (!_pls || !_pls.contains(_sb_testPl))) _allPls.push(_sb_testPl);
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
    if (_truceUntil > _sb_tick + 14400) {
      _truceUntil = 0;
      _sb_p.putInt(_truceKey, 0);
    }
    let _inTruce = (_truceUntil > _sb_tick);
    let _truceRem = _inTruce ? (_truceUntil - _sb_tick) : 0;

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
        if (_barPlsF.size() > 0) {
          _sb_setOutpostLockBossbar(_sb_srv, _op, _truceRem, _barPlsF);
        } else {
          _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
        }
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
    let _nearApproach = [];
    let _barPls = new _ArrayList();
    let _show0 = false;

    for (let _pi = 0; _pi < _allPls.length; _pi++) {
      let _pl = _allPls[_pi];
      let _dx = Number(_pl.x) - (_op.x + 0.5);
      let _dz = Number(_pl.z) - (_op.z + 0.5);
      let _dy = Math.abs(Number(_pl.y) - _oy);
      let _d2 = _dx * _dx + _dz * _dz;
      // M4 Inner-Room Capture: r <= 5.5m, same floor (dy <= 3.0), unobstructed LOS to core
      if (_d2 <= (5.5 * 5.5) && _dy <= 3.0) {
        if (_sb_hasUnobstructedCoreLos(_sb_lvl, _pl, _op.x, _oy, _op.z)) {
          _inZone.push(_pl);
        } else {
          _nearApproach.push(_pl);
        }
      } else if (_d2 <= (16 * 16) && _dy <= 10) {
        _nearApproach.push(_pl);
      }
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

    // Count inner-room enemy guards (r <= 8m, same floor) that MUST be cleared before capturing
    let _innerGuards = 0;
    if (_inZone.length > 0 && !_inTruce) {
      let _innerBox = new _AABB(_op.x - 8, _oy - 2, _op.z - 8, _op.x + 8, _oy + 6, _op.z + 8);
      let _innerEnts = _sb_lvl.getEntitiesWithin(_innerBox);
      for (let _iei = 0; _iei < _innerEnts.size(); _iei++) {
        let _ie = _innerEnts.get(_iei);
        if (_ie && _ie.isAlive() && _sb_isHostileEnemy(_ie) && !_sb_isFriendlyDefender(_ie)) {
          _innerGuards++;
        }
      }
    }

    if (_inZone.length > 0 && !_inTruce && _innerGuards > 0) {
      if (_barPls.size() > 0) {
        _sb_setOutpostCapBossbar(_sb_srv, _op, Math.floor(_progFp / 10), _inZone.length, _barPls, true);
      }
      if (_sb_tick % 40 === 0) {
        let _CompG = _sb_cls("net.minecraft.network.chat.Component");
        for (let _gi = 0; _gi < _inZone.length; _gi++) {
          try {
            _inZone[_gi].displayClientMessage(_CompG.literal("§c[內室清剿未完成] §f請肅清核心內室剩餘 §e" + _innerGuards + " 名§f守衛方能佔領！"), true);
          } catch (_eIg) {}
        }
      }
    } else if (_inZone.length > 0 && !_inTruce) {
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
        _ringOkE = Boolean(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").spawnParticleRing(_sb_lvl, _pName, _op.x + 0.5, _oy + 1.3, _op.z + 0.5, 5.5, 16));
      } catch (_eRe1) {}
      if (!_ringOkE) {
        for (let _ki = 0; _ki < 16; _ki++) {
          let _ka = (_ki / 16) * Math.PI * 2;
          let _px = (_op.x + 0.5 + Math.cos(_ka) * 5.5).toFixed(2);
          let _pz = (_op.z + 0.5 + Math.sin(_ka) * 5.5).toFixed(2);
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
        if (_inTruce) _sb_setOutpostLockBossbar(_sb_srv, _op, _truceRem, _barPls);
        else _sb_setOutpostCapBossbar(_sb_srv, _op, 0, 0, _barPls, false);
      } else if (_inTruce && _barPls.size() > 0) {
        _sb_setOutpostLockBossbar(_sb_srv, _op, _truceRem, _barPls);
      } else {
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      }
    }
  }
}

var _sb_wfSegmentCache = { worldKey: "", routesKey: "", routes: null, lanesPopulated: false, segs: {}, waypointsByLane: {}, colsByLane: {}, stuckByUuid: {} };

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
      let _dxO = _sb_wx - _op.x;
      let _dzO = _sb_wz - _op.z;
      if (_dxO > 38 || _dxO < -38 || _dzO > 38 || _dzO < -38) continue;
      let _opR = (_op._cachedR !== undefined) ? _op._cachedR : _sb_getOutpostFootprintRadius(_sb_p, _op, null);
      let _dOp = Math.hypot(_dxO, _dzO);
      if (_dOp <= (_opR - 2.5)) return true;
      if (_dOp <= (_opR + 0.5) && !_sb_isCircularOutpostRoadAngle(_sb_p, _op, _dxO, _dzO)) return true;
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
      if (_bid === "minecraft:gray_concrete" || _bid === "minecraft:deepslate_tiles" || _bid === "minecraft:polished_deepslate") return _y + 1;
    }
  } catch (_eCwY) {}
  return _fb;
}

function _sb_getWarfrontLaneRoutes(_sb_p, _sb_ops, _sb_cx, _sb_cy, _sb_cz, _sb_rx, _sb_rz, _sb_lvlOpt) {
  let _wallLv = Math.max(1, _sb_p.getInt("sb_wall_lv") || 1);
  let _seedNow = _sb_p.contains("sb_wf_seed") ? _sb_p.getInt("sb_wf_seed") : 0;
  let _routeKey = _sb_cx + "," + _sb_cz + "," + _sb_rx + "," + _sb_rz + "," + _seedNow + "," + _wallLv;
  let _cacheObj = (typeof _sb_wfSegmentCache === "object" && _sb_wfSegmentCache) ? _sb_wfSegmentCache : null;
  let _cachedRoutes = (_cacheObj && _cacheObj.routes && _cacheObj.routesKey === _routeKey) ? _cacheObj.routes : null;
  let _citY = _sb_p.contains("sb_citadel_y") ? _sb_p.getInt("sb_citadel_y") : null;

  if (_cachedRoutes) {
    let _cEdges = _cachedRoutes.edges || [];
    let _topoRef = null;
    for (let _ei = 0; _ei < _cEdges.length; _ei++) {
      let _cg = _cEdges[_ei];
      let _prevHasA = (_cg.A && _cg.A.yHint !== null && _cg.A.yHint !== undefined);
      let _prevHasB = (_cg.B && _cg.B.yHint !== null && _cg.B.yHint !== undefined);
      if (_cg.A) {
        if (_cg.A.opIdx >= 0) {
          _cg.A.yHint = _sb_p.contains("sb_wf_y_" + _cg.A.opIdx) ? _sb_p.getInt("sb_wf_y_" + _cg.A.opIdx) : null;
        } else if (_cg.A.kind === "citadel") {
          _cg.A.yHint = _citY;
        } else if (_cg.A.kind === "mine" && _cg.A.mineId) {
          _cg.A.yHint = _sb_p.contains("sb_rig_y_" + _cg.A.mineId) ? _sb_p.getInt("sb_rig_y_" + _cg.A.mineId) : null;
        }
      }
      if (_cg.B) {
        if (_cg.B.opIdx >= 0) {
          _cg.B.yHint = _sb_p.contains("sb_wf_y_" + _cg.B.opIdx) ? _sb_p.getInt("sb_wf_y_" + _cg.B.opIdx) : null;
        } else if (_cg.B.kind === "citadel") {
          _cg.B.yHint = _citY;
        } else if (_cg.B.kind === "mine" && _cg.B.mineId) {
          _cg.B.yHint = _sb_p.contains("sb_rig_y_" + _cg.B.mineId) ? _sb_p.getInt("sb_rig_y_" + _cg.B.mineId) : null;
        }
      }
      let _nowHasA = (_cg.A && _cg.A.yHint !== null && _cg.A.yHint !== undefined);
      let _nowHasB = (_cg.B && _cg.B.yHint !== null && _cg.B.yHint !== undefined);
      if ((!_prevHasA && _nowHasA) || (!_prevHasB && _nowHasB)) {
        if (!_topoRef) _topoRef = _sb_loadWarfrontTopology(_sb_p, _sb_lvlOpt);
        if (_topoRef && Array.isArray(_topoRef.edges)) {
          for (let _ti = 0; _ti < _topoRef.edges.length; _ti++) {
            if (_topoRef.edges[_ti].key === _cg.key) {
              let _reGeom = _sb_computeBezierRoadGeometry(_topoRef, _topoRef.edges[_ti], _sb_p);
              if (_reGeom) {
                _reGeom.A.yHint = _cg.A ? _cg.A.yHint : null;
                _reGeom.B.yHint = _cg.B ? _cg.B.yHint : null;
                _cEdges[_ei] = _reGeom;
              }
              break;
            }
          }
        }
      }
    }
    let _cLanes = ["center", "east", "south", "north", "west"];
    for (let _cli = 0; _cli < _cLanes.length; _cli++) {
      let _cln = _cLanes[_cli];
      let _carr = _cachedRoutes[_cln] || [];
      for (let _ci = 0; _ci < _carr.length; _ci++) {
        let _cpt = _carr[_ci];
        if (_cpt.opIdx >= 0) {
          _cpt.yHint = _sb_p.contains("sb_wf_y_" + _cpt.opIdx) ? _sb_p.getInt("sb_wf_y_" + _cpt.opIdx) : null;
        } else if (_ci === _carr.length - 1 && (_cln === "center" || _cln === "east" || _cln === "south")) {
          _cpt.yHint = _citY;
        }
      }
    }
    return _cachedRoutes;
  }

  let _topo = _sb_loadWarfrontTopology(_sb_p, _sb_lvlOpt);
  let _wallR = _sb_getWallRadius(_wallLv);
  let _byLane = { center: [], east: [], south: [], north: [], west: [] };
  for (let _oi = 0; _oi < _sb_ops.length; _oi++) {
    let _op = _sb_ops[_oi];
    if (_byLane[_op.lane]) _byLane[_op.lane].push(_op);
  }
  let _apSe = _sb_getBaseGateApproach(_sb_p, "base_se", _sb_cx, _sb_cy, _sb_cz, _wallR, _sb_lvlOpt);
  let _apE = _sb_getBaseGateApproach(_sb_p, "base_east", _sb_cx, _sb_cy, _sb_cz, _wallR, _sb_lvlOpt);
  let _apS = _sb_getBaseGateApproach(_sb_p, "base_south", _sb_cx, _sb_cy, _sb_cz, _wallR, _sb_lvlOpt);
  let _apN = _sb_getBaseGateApproach(_sb_p, "base_north", _sb_cx, _sb_cy, _sb_cz, _wallR, _sb_lvlOpt);
  let _apW = _sb_getBaseGateApproach(_sb_p, "base_west", _sb_cx, _sb_cy, _sb_cz, _wallR, _sb_lvlOpt);
  let _routes = {
    center: [{ x: _apSe.x, z: _apSe.z, yHint: _apSe.yHint, opIdx: -1 }],
    east: [{ x: _apE.x, z: _apE.z, yHint: _apE.yHint, opIdx: -1 }],
    south: [{ x: _apS.x, z: _apS.z, yHint: _apS.yHint, opIdx: -1 }],
    north: [{ x: _apN.x, z: _apN.z, yHint: _apN.yHint, opIdx: -1 }],
    west: [{ x: _apW.x, z: _apW.z, yHint: _apW.yHint, opIdx: -1 }],
    edges: [],
    mineSpurs: []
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
  _routes.center.push({ x: _sb_rx - 26, z: _sb_rz - 26, yHint: _citY, opIdx: -1 });
  _routes.east.push({ x: _sb_rx - 26, z: _sb_rz - 12, yHint: _citY, opIdx: -1 });
  _routes.south.push({ x: _sb_rx - 12, z: _sb_rz - 26, yHint: _citY, opIdx: -1 });

  if (_topo && Array.isArray(_topo.edges)) {
    for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
      let _ed = _topo.edges[_ei];
      let _geom = _sb_computeBezierRoadGeometry(_topo, _ed, _sb_p);
      if (!_geom) continue;
      let _resolveYHint = function (_tok, _pt) {
        if (_pt.opIdx >= 0) {
          return _sb_p.contains("sb_wf_y_" + _pt.opIdx) ? _sb_p.getInt("sb_wf_y_" + _pt.opIdx) : null;
        }
        if (_tok === "base_se") return _apSe.yHint;
        if (_tok === "base_east") return _apE.yHint;
        if (_tok === "base_south") return _apS.yHint;
        if (_tok === "base_north") return _apN.yHint;
        if (_tok === "base_west") return _apW.yHint;
        if (_pt.kind === "mine" && _pt.mineId) return _sb_p.contains("sb_rig_y_" + _pt.mineId) ? _sb_p.getInt("sb_rig_y_" + _pt.mineId) : _sb_cy;
        if (_tok && _tok.indexOf("citadel_") === 0) return _citY;
        return _sb_cy;
      };
      _geom.A.yHint = _resolveYHint(_ed.a, _geom.A);
      _geom.B.yHint = _resolveYHint(_ed.b, _geom.B);
      _routes.edges.push(_geom);
      if (_ed.lane === "mine_spur") _routes.mineSpurs.push(_geom);
    }
  }
  if (_cacheObj) {
    _cacheObj.routesKey = _routeKey;
    _cacheObj.routes = _routes;
    _cacheObj.mineSpurs = _routes.mineSpurs;
  }
  return _routes;
}

function _sb_computeSlopeLimitedDeckProfile(_sb_lvl, _sb_geom, _yA, _yB, _hasB) {
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _samples = _sb_geom.samples;
  let _S = _samples.length - 1;
  let _targetEndY = _hasB ? _yB : Math.max(63, Math.min(84, _yA));
  let _reqSpan = _hasB ? Math.abs(_targetEndY - _yA) : 0;
  let _avail = Math.max(0, _S - _reqSpan);
  let _isOutA = (!_sb_geom.A || _sb_geom.A.kind === "outpost");
  let _isOutB = (!_sb_geom.B || _sb_geom.B.kind === "outpost");
  let _targetA = _isOutA ? 24 : 4;
  let _targetB = _isOutB ? 24 : 4;
  let _apronA = Math.min(_targetA, Math.floor(_S * 0.45));
  let _apronB = Math.min(_targetB, Math.floor(_S * 0.45));
  if ((_apronA + _apronB) > _avail) {
    if (_isOutA && !_isOutB) {
      let _minKeepA = (_S >= 30) ? Math.min(14, _avail) : 0;
      _apronA = Math.min(_targetA, Math.max(_minKeepA, _avail - Math.min(_targetB, 1)));
      if (_apronA > _avail) _apronA = _avail;
      _apronB = Math.min(_targetB, Math.max(0, _avail - _apronA));
    } else if (!_isOutA && _isOutB) {
      let _minKeepB = (_S >= 30) ? Math.min(14, _avail) : 0;
      _apronB = Math.min(_targetB, Math.max(_minKeepB, _avail - Math.min(_targetA, 1)));
      if (_apronB > _avail) _apronB = _avail;
      _apronA = Math.min(_targetA, Math.max(0, _avail - _apronB));
    } else {
      let _sumT = Math.max(1, _apronA + _apronB);
      _apronA = Math.min(_apronA, Math.floor((_avail * _apronA) / _sumT));
      _apronB = Math.min(_apronB, Math.max(0, _avail - _apronA));
    }
  }
  let _raw = new Array(_S + 1);
  let _profs = new Array(_S + 1);
  let _endPinStart = Math.max(_apronA + 1, _S - _apronB);
  let _spanSteps = Math.max(1, _endPinStart - _apronA);

  for (let _s = 0; _s <= _S; _s++) {
    let _sm = _samples[_s];
    if (_sm.prof) {
      _profs[_s] = _sm.prof;
    } else if (_sb_lvl.isLoaded(new _Pos(_sm.rx, 64, _sm.rz))) {
      _sm.prof = _sb_sampleTerrainProfile(_sb_lvl, _sm.rx, _sm.rz);
      _profs[_s] = _sm.prof;
    } else {
      _profs[_s] = null;
    }
    let _t = (_s <= _apronA) ? 0.0 : ((_s >= _endPinStart) ? 1.0 : ((_s - _apronA) / _spanSteps));
    let _linY = Math.round(_yA + (_targetEndY - _yA) * _t);
    let _p = _profs[_s];
    if (_p) {
      if (_p.isWater) {
        let _wy = Number(_p.waterY !== null && _p.waterY !== undefined ? _p.waterY : 63);
        _raw[_s] = Math.max(_linY, Math.max(64, _wy + 1));
      } else {
        let _gy = Number(_p.groundY);
        if ((_gy - _linY) >= 16 || (_linY - _gy) >= 10) {
          // True mountain tunnel (>=16m) or deep canyon bridge (>=10m): follow baseline grade
          _raw[_s] = _linY;
        } else {
          let _lo = Math.max(63, Math.min(_yA, _targetEndY) - 10);
          let _hi = Math.min(118, Math.max(_yA, _targetEndY) + 18);
          let _blended = Math.round(_linY * 0.20 + _gy * 0.80);
          _raw[_s] = Math.max(_lo, Math.min(_hi, _blended));
        }
      }
    } else {
      _raw[_s] = _linY;
    }
  }

  // Smooth _raw with radius-7 box filter while preserving natural rolling hills
  let _smooth = new Array(_S + 1);
  for (let _s = 0; _s <= _S; _s++) {
    if (_s <= _apronA) { _smooth[_s] = _yA; continue; }
    if (_hasB && _s >= _endPinStart) { _smooth[_s] = _targetEndY; continue; }
    let _sum = 0, _cnt = 0;
    for (let _k = Math.max(_apronA, _s - 7); _k <= Math.min(_endPinStart, _s + 7); _k++) {
      _sum += _raw[_k];
      _cnt++;
    }
    _smooth[_s] = Math.round(_sum / Math.max(1, _cnt));
    if (_profs[_s] && _profs[_s].isWater) {
      let _wyS = Number(_profs[_s].waterY !== null && _profs[_s].waterY !== undefined ? _profs[_s].waterY : 63);
      _smooth[_s] = Math.max(_smooth[_s], Math.max(64, _wyS + 1));
    }
  }
  _raw = _smooth;

  let _deck = new Array(_S + 1);
  for (let _s0 = 0; _s0 <= _apronA; _s0++) {
    _deck[_s0] = _yA;
  }
  let _lastStepIdx = _apronA;
  let _needSlope = Math.abs(_targetEndY - _yA) / _spanSteps;
  let _minHorizPerVert = (_needSlope > 0.45) ? 1 : ((_needSlope > 0.24) ? 2 : 3);

  for (let _s = _apronA + 1; _s <= _S; _s++) {
    if (_hasB && _s >= _endPinStart) {
      _deck[_s] = _targetEndY;
      continue;
    }
    let _prev = _deck[_s - 1];
    let _remApron = Math.max(0, _endPinStart - _s);
    let _maxReachable = Math.floor(_remApron / _minHorizPerVert);
    let _maxReach1 = _remApron;
    let _next = _prev;

    if (_hasB) {
      if (_prev > _targetEndY + _maxReachable) {
        _next = _prev - 1;
        _lastStepIdx = _s;
      } else if (_prev < _targetEndY - _maxReachable) {
        _next = _prev + 1;
        _lastStepIdx = _s;
      } else if ((_s - _lastStepIdx) >= _minHorizPerVert) {
        let _want = _raw[_s];
        if (_remApron <= Math.max(16, Math.abs(_targetEndY - _prev) * 4)) {
          _want = _targetEndY;
        }
        let _cand = _prev;
        if (_want > _prev) _cand = _prev + 1;
        else if (_want < _prev) _cand = _prev - 1;
        if (Math.abs(_cand - _targetEndY) <= _maxReach1 && _cand !== _prev) {
          _next = _cand;
          _lastStepIdx = _s;
        }
      }
      if (_profs[_s] && _profs[_s].isWater) {
        let _minWaterDeck = Math.max(64, Number(_profs[_s].waterY !== null ? _profs[_s].waterY : 63) + 1);
        if (_next < _minWaterDeck && Math.abs(_minWaterDeck - _targetEndY) <= _remApron) {
          _next = Math.min(_prev + 1, _minWaterDeck);
        }
      }
      _next = Math.max(_targetEndY - _remApron, Math.min(_targetEndY + _remApron, _next));
    } else {
      // Unmaterialized B: keep deck within reachable cone to ALL valid [63, 120] elevations
      let _coneLo = 120 - _remApron;
      let _coneHi = 63 + _remApron;
      if (_coneLo > _coneHi) {
        _coneLo = 82;
        _coneHi = 83;
      }
      let _midTarget = Math.max(_coneLo, Math.min(_coneHi, _raw[_s]));
      if (_prev > _coneHi) {
        _next = _prev - 1;
        _lastStepIdx = _s;
      } else if (_prev < _coneLo) {
        _next = _prev + 1;
        _lastStepIdx = _s;
      } else if ((_s - _lastStepIdx) >= _minHorizPerVert) {
        let _candU = _prev;
        if (_midTarget > _prev) _candU = _prev + 1;
        else if (_midTarget < _prev) _candU = _prev - 1;
        if (_candU >= _coneLo && _candU <= _coneHi && _candU !== _prev) {
          _next = _candU;
          _lastStepIdx = _s;
        }
      }
      if (_profs[_s] && _profs[_s].isWater) {
        let _minWaterDeckU = Math.max(64, Number(_profs[_s].waterY !== null ? _profs[_s].waterY : 63) + 1);
        if (_next < _minWaterDeckU && _minWaterDeckU <= _coneHi) {
          _next = Math.min(_prev + 1, _minWaterDeckU);
        }
      }
      _next = Math.max(_coneLo, Math.min(_coneHi, _next));
    }
    _deck[_s] = Math.max(_prev - 1, Math.min(_prev + 1, _next));
  }
  if (_hasB) {
    let _maxStep = 1;
    let _clampedEndY = Math.max(_yA - _S, Math.min(_yA + _S, _targetEndY));
    _deck[0] = _yA;
    for (let _sPin = _endPinStart; _sPin <= _S; _sPin++) {
      if (_S - _endPinStart <= _S - Math.abs(_clampedEndY - _yA)) {
        _deck[_sPin] = _clampedEndY;
      }
    }
    _deck[_S] = _clampedEndY;
    for (let _bs = _S - 1; _bs >= 1; _bs--) {
      if (_deck[_bs] > _deck[_bs + 1] + _maxStep) _deck[_bs] = _deck[_bs + 1] + _maxStep;
      else if (_deck[_bs] < _deck[_bs + 1] - _maxStep) _deck[_bs] = _deck[_bs + 1] - _maxStep;
    }
    for (let _sCheck = 1; _sCheck <= _S - 1; _sCheck++) {
      let _prevC = _deck[_sCheck - 1];
      if (_deck[_sCheck] > _prevC + _maxStep) _deck[_sCheck] = _prevC + _maxStep;
      else if (_deck[_sCheck] < _prevC - _maxStep) _deck[_sCheck] = _prevC - _maxStep;
    }
    _deck[0] = _yA;
    _deck[_S] = _clampedEndY;
  }

  // Identify contiguous true-tunnel spans (only deep mountains groundY - deckY >= 18 for >= 5 steps)
  let _isTunnel = new Array(_S + 1);
  let _isPortal = new Array(_S + 1);
  for (let _s = 0; _s <= _S; _s++) {
    _isTunnel[_s] = false;
    _isPortal[_s] = false;
  }
  let _runStart = -1;
  for (let _s = 0; _s <= _S; _s++) {
    let _p = _profs[_s];
    let _deepCut = (_p && !_p.isWater && (_p.groundY - _deck[_s]) >= 16);
    if (_deepCut) {
      if (_runStart < 0) _runStart = _s;
    } else {
      if (_runStart >= 0 && (_s - _runStart) >= 5) {
        for (let _k = _runStart; _k < _s; _k++) _isTunnel[_k] = true;
        for (let _k = Math.max(0, _runStart - 3); _k < _runStart; _k++) {
          if (_profs[_k] && !_profs[_k].isWater && (_profs[_k].groundY - _deck[_k]) >= 10) _isPortal[_k] = true;
        }
        for (let _k = _s; _k <= Math.min(_S, _s + 2); _k++) {
          if (_profs[_k] && !_profs[_k].isWater && (_profs[_k].groundY - _deck[_k]) >= 10) _isPortal[_k] = true;
        }
      }
      _runStart = -1;
    }
  }
  if (_runStart >= 0 && (_S + 1 - _runStart) >= 5) {
    for (let _k = _runStart; _k <= _S; _k++) _isTunnel[_k] = true;
  }

  return { deck: _deck, profs: _profs, isTunnel: _isTunnel, isPortal: _isPortal, apronA: _apronA, apronB: _apronB };
}

function _sb_ensureWarfrontLaneSegments(_sb_srv, _sb_lvl, _sb_p, _sb_ops, _sb_cx, _sb_cy, _sb_cz, _sb_rx, _sb_rz, _sb_testPl, _buildAllMode) {
  let _seedNow = _sb_p.contains("sb_wf_seed") ? _sb_p.getInt("sb_wf_seed") : 0;
  let _wKey = _sb_cx + "," + _sb_cz + "," + _sb_rx + "," + _sb_rz + "," + _seedNow;
  if (_sb_wfSegmentCache.worldKey !== _wKey) {
    _sb_wfSegmentCache = { worldKey: _wKey, routesKey: "", routes: null, lanesPopulated: false, segs: {}, waypointsByLane: {}, colsByLane: {}, stuckByUuid: {} };
  }
  if (!_sb_wfSegmentCache.colsByLane) _sb_wfSegmentCache.colsByLane = {};
  let _routes = _sb_getWarfrontLaneRoutes(_sb_p, _sb_ops, _sb_cx, _sb_cy, _sb_cz, _sb_rx, _sb_rz, _sb_lvl);
  let _edges = _routes.edges || [];
  let _curRoadWlv = Math.max(1, _sb_p.getInt("sb_wall_lv") || 1);
  let _prevRoadWlv = _sb_p.contains("sb_wf_base_road_wlv")
    ? _sb_p.getInt("sb_wf_base_road_wlv")
    : ((_sb_wfSegmentCache.wallLv !== undefined) ? _sb_wfSegmentCache.wallLv : 1);
  if (_prevRoadWlv !== _curRoadWlv) {
    for (let _eiW = 0; _eiW < _edges.length; _eiW++) {
      let _ekW = (_edges[_eiW] && _edges[_eiW].key) ? String(_edges[_eiW].key) : "";
      if (_ekW.indexOf("base_") !== -1) {
        _sb_p.putInt("sb_wf_seg_cur_" + _ekW, 0);
        try { _sb_p.remove("sb_wf_seg_y_" + _ekW); } catch (_eRmWy) {}
        if (_sb_wfSegmentCache.segs) delete _sb_wfSegmentCache.segs[_ekW];
      }
    }
    _sb_wfSegmentCache.lanesPopulated = false;
  }
  if (!_sb_p.contains("sb_wf_base_road_wlv") || _prevRoadWlv !== _curRoadWlv) {
    _sb_p.putInt("sb_wf_base_road_wlv", _curRoadWlv);
  }
  _sb_wfSegmentCache.wallLv = _curRoadWlv;
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _pls = _sb_srv.players;
  let _tRoad0 = Date.now();
  let _roadMaxMs = _buildAllMode ? 120 : 25;
  let _budget = _buildAllMode ? 24 : 32;
  let _lanesDirty = !_sb_wfSegmentCache.lanesPopulated;
  let _allEdgesDone = true;

  let _fWallR = _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv") || 1));
  let _fVaultOn = _sb_p.getBoolean("sb_vault_built");
  let _fVaultX = _fVaultOn ? _sb_p.getInt("sb_vault_x") : 0;
  let _fVaultZ = _fVaultOn ? _sb_p.getInt("sb_vault_z") : 0;
  let _fPowOn = (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_built_lv") > 0);
  let _fPowX = _fPowOn ? _sb_p.getInt("sb_power_x") : 0;
  let _fPowZ = _fPowOn ? _sb_p.getInt("sb_power_z") : 0;
  let _fCitHas = (_sb_p.contains("sb_citadel_x") && _sb_p.contains("sb_citadel_z"));
  let _fCitX = _fCitHas ? _sb_p.getInt("sb_citadel_x") : 0;
  let _fCitZ = _fCitHas ? _sb_p.getInt("sb_citadel_z") : 0;
  let _fRigs = [];
  let _fRigIds = ["INNER_NW", "INNER_NE", "INNER_SW", "INNER_SE"];
  for (let _riF = 0; _riF < _fRigIds.length; _riF++) {
    let _rkF = _fRigIds[_riF];
    if (_sb_p.getInt("sb_rig_lv_" + _rkF) > 0) {
      _fRigs.push({ x: _sb_p.getInt("sb_rig_x_" + _rkF), z: _sb_p.getInt("sb_rig_z_" + _rkF) });
    }
  }
  if (_sb_ops) {
    for (let _oiC = 0; _oiC < _sb_ops.length; _oiC++) {
      let _opC = _sb_ops[_oiC];
      if (_opC && _opC._cachedR === undefined) {
        _opC._cachedR = _sb_getOutpostFootprintRadius(_sb_p, _opC, null);
      }
    }
  }
  let _basePolyF = (typeof _sb_getBasePolyProfile === "function") ? _sb_getBasePolyProfile(_sb_p, _fWallR) : null;
  let _baseGatesF = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, Math.max(0, _sb_p.getInt("sb_wall_lv")), _sb_p) : [];
  let _isNearBaseGateCone = function (_qx, _qz) {
    for (let _bgi = 0; _bgi < _baseGatesF.length; _bgi++) {
      let _bg = _baseGatesF[_bgi];
      if (!_bg) continue;
      if (Math.hypot(_qx - Number(_bg.gx), _qz - Number(_bg.gz)) <= 7.5) {
        let _ux = (_bg.ux !== undefined) ? Number(_bg.ux) : 0;
        let _uz = (_bg.uz !== undefined) ? Number(_bg.uz) : 0;
        if (((_qx - Number(_bg.gx)) * _ux + (_qz - Number(_bg.gz)) * _uz) >= 1.5) return true;
      }
    }
    return false;
  };
  let _isProtectedFast = function (_qx, _qz) {
    if (!_isNearBaseGateCone(_qx, _qz)) {
      if (_basePolyF && typeof _sb_isInsideBasePoly === "function") {
        if (_sb_isInsideBasePoly(_qx - _sb_cx, _qz - _sb_cz, _basePolyF)) return true;
      } else if (Math.abs(_qx - _sb_cx) <= (_fWallR + 1) && Math.abs(_qz - _sb_cz) <= (_fWallR + 1)) {
        return true;
      }
    }
    if (_fVaultOn && Math.abs(_qx - _fVaultX) <= 3 && Math.abs(_qz - _fVaultZ) <= 3) return true;
    if (_fPowOn && Math.abs(_qx - _fPowX) <= 3 && Math.abs(_qz - _fPowZ) <= 3) return true;
    for (let _ri2 = 0; _ri2 < _fRigs.length; _ri2++) {
      if (Math.abs(_qx - _fRigs[_ri2].x) <= 3 && Math.abs(_qz - _fRigs[_ri2].z) <= 3) return true;
    }
    if (_sb_ops) {
      for (let _oi2 = 0; _oi2 < _sb_ops.length; _oi2++) {
        let _op2 = _sb_ops[_oi2];
        let _dx2 = _qx - _op2.x;
        let _dz2 = _qz - _op2.z;
        if (_dx2 > 38 || _dx2 < -38 || _dz2 > 38 || _dz2 < -38) continue;
        let _opR2 = _op2._cachedR;
        let _dOp2 = Math.hypot(_dx2, _dz2);
        if (_dOp2 <= (_opR2 - 2.5)) return true;
        if (_dOp2 <= (_opR2 + 0.5) && !_sb_isCircularOutpostRoadAngle(_sb_p, _op2, _dx2, _dz2)) return true;
      }
    }
    if (_fCitHas && Math.abs(_qx - _fCitX) <= 24 && Math.abs(_qz - _fCitZ) <= 24) return true;
    return false;
  };
  let _isNearOutpostGateCone = function (_qx, _qz) {
    if (!_sb_ops) return false;
    for (let _oi3 = 0; _oi3 < _sb_ops.length; _oi3++) {
      let _op3 = _sb_ops[_oi3];
      let _dx3 = _qx - _op3.x;
      let _dz3 = _qz - _op3.z;
      if (_dx3 > 42 || _dx3 < -42 || _dz3 > 42 || _dz3 < -42) continue;
      let _dOp3 = Math.hypot(_dx3, _dz3);
      if (_dOp3 <= (_op3._cachedR + 4.5) && _sb_isCircularOutpostRoadAngle(_sb_p, _op3, _dx3, _dz3)) return true;
    }
    return false;
  };

  let _isPointNearActive = function (_pt) {
    if (_buildAllMode) return true;
    if (_pls) {
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _d2 = Math.pow(Number(_pl.x) - _pt.x, 2) + Math.pow(Number(_pl.z) - _pt.z, 2);
        if (_d2 <= (300 * 300)) return true;
      }
    }
    if (_sb_testPl) {
      let _td2 = Math.pow(Number(_sb_testPl.x) - _pt.x, 2) + Math.pow(Number(_sb_testPl.z) - _pt.z, 2);
      if (_td2 <= (300 * 300)) return true;
    }
    return false;
  };

  let _findOpByIdx = function (_oIdx) {
    if (_oIdx < 0 || !_sb_ops) return null;
    for (let _oiL = 0; _oiL < _sb_ops.length; _oiL++) {
      if (_sb_ops[_oiL].idx === _oIdx) return _sb_ops[_oiL];
    }
    return null;
  };

  let _sb_enforceSegmentStepContinuity = function (_colsP) {
    if (!Array.isArray(_colsP) || _colsP.length === 0) return false;
    let _readColWalkY = function (_wxR, _wzR, _hintY) {
      try {
        if (!_sb_lvl.isLoaded(new _Pos(_wxR, 64, _wzR))) return null;
      } catch (_eLdW) { return null; }
      for (let _sy = _hintY + 6; _sy >= _hintY - 6; _sy--) {
        let _st = null;
        try { _st = _sb_lvl.getBlock(_wxR, _sy, _wzR); } catch (_eRst) {}
        let _bid = _st ? String(_st.id || "") : "";
        if (!_bid || _bid === "minecraft:air" || _bid === "minecraft:cave_air" || _bid === "minecraft:void_air") continue;
        if (_bid === "minecraft:water" || _bid === "minecraft:lava" || _bid === "minecraft:snow") continue;
        if (_bid.indexOf("grass") >= 0 && _bid !== "minecraft:grass_block") continue;
        if (_bid === "minecraft:fern" || _bid === "minecraft:large_fern" || _bid.indexOf("torch") >= 0) continue;
        if (_bid.indexOf("_slab") >= 0) {
          let _propStr = "";
          try { _propStr = String((_st && _st.blockState) ? _st.blockState : (_st && _st.properties ? _st.properties : "")); } catch (_ePs) {}
          if (_propStr.indexOf("double") >= 0 || _propStr.indexOf("top") >= 0) {
            return _sy + 1.0;
          }
          return _sy + 0.5;
        }
        return _sy + 1.0;
      }
      return null;
    };
    let _isWalkWingBlocked = function (_qx, _qz, _myIdx, _myY) {
      let _cxO = Math.round(Number(_colsP[_myIdx].x));
      let _czO = Math.round(Number(_colsP[_myIdx].z));
      let _dMy = Math.hypot(_qx - Number(_colsP[_myIdx].x), _qz - Number(_colsP[_myIdx].z));
      let _loJ = Math.max(0, _myIdx - 5);
      let _hiJ = Math.min(_colsP.length - 1, _myIdx + 5);
      for (let _cj = _loJ; _cj <= _hiJ; _cj++) {
        if (_cj === _myIdx || !_colsP[_cj]) continue;
        let _cxJ = Math.round(Number(_colsP[_cj].x));
        let _czJ = Math.round(Number(_colsP[_cj].z));
        if (_qx === _cxJ && _qz === _czJ && !(_qx === _cxO && _qz === _czO)) return true;
        let _yJ = Number(_colsP[_cj].y);
        if (_yJ === _myY) continue;
        let _dJ = Math.hypot(_qx - Number(_colsP[_cj].x), _qz - Number(_colsP[_cj].z));
        if (_dJ + 0.05 < _dMy) return true;
      }
      return false;
    };
    let _patchColWalkY = function (_colP, _targetWalkY, _colIdx) {
      let _snapped = Math.round(Number(_targetWalkY) * 2) / 2;
      let _baseInt = Math.floor(_snapped);
      let _isHalf = (Math.abs(_snapped - _baseInt - 0.5) < 0.05);
      let _cx = Math.round(Number(_colP.x));
      let _cz = Math.round(Number(_colP.z));
      let _nx = Number(_colP.nx || 1);
      let _nz = Number(_colP.nz || 0);
      for (let _pwG = -1; _pwG <= 1; _pwG++) {
        let _gx = (_pwG === 0) ? _cx : Math.round(Number(_colP.x) + _nx * _pwG);
        let _gz = (_pwG === 0) ? _cz : Math.round(Number(_colP.z) + _nz * _pwG);
        if (_isProtectedFast(_gx, _gz)) continue;
        if (_pwG !== 0 && _colIdx !== undefined && _isWalkWingBlocked(_gx, _gz, _colIdx, Number(_colP.y))) continue;
        try {
          if (!_sb_lvl.isLoaded(new _Pos(_gx, 64, _gz))) continue;
        } catch (_eLdP) { continue; }
        let _curTopY = _readColWalkY(_gx, _gz, _baseInt);
        let _clrHi = Math.max(_baseInt + 1, Math.ceil(Number(_curTopY !== null ? _curTopY : _baseInt))) + 5;
        if (_isHalf) {
          _sb_setBlockSuppressDrops(_sb_lvl, _gx, _baseInt - 1, _gz, (_pwG === 0) ? "factory_blocks:hazard" : "minecraft:gray_concrete", "minecraft:polished_deepslate");
          try { _sb_lvl.getBlock(_gx, _baseInt, _gz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eGSl) {}
          _sb_clearColumnAir(_sb_lvl, _gx, _gz, _baseInt + 1, _clrHi, _mp);
          _sb_fillFoundationSkirt(_sb_lvl, _gx, _baseInt, _gz, false);
        } else {
          _sb_setBlockSuppressDrops(_sb_lvl, _gx, _baseInt - 1, _gz, (_pwG === 0) ? "factory_blocks:hazard" : "minecraft:gray_concrete", "minecraft:polished_deepslate");
          _sb_clearColumnAir(_sb_lvl, _gx, _gz, _baseInt, _clrHi, _mp);
          _sb_fillFoundationSkirt(_sb_lvl, _gx, _baseInt, _gz, false);
        }
      }
    };
    let _anyPatchedTotal = false;
    for (let _gPass = 0; _gPass < 24; _gPass++) {
      let _patchedAny = false;
      if (_colsP.length >= 2) {
        let _c0 = _colsP[0], _c1 = _colsP[1];
        let _ax0 = Math.round(Number(_c0.x)), _az0 = Math.round(Number(_c0.z));
        let _bx0 = Math.round(Number(_c1.x)), _bz0 = Math.round(Number(_c1.z));
        let _sdx0 = Math.sign(_bx0 - _ax0), _sdz0 = Math.sign(_bz0 - _az0);
        if ((_sdx0 !== 0 || _sdz0 !== 0) && !_isProtectedFast(_ax0, _az0)) {
          let _yApr = _readColWalkY(_ax0 - _sdx0, _az0 - _sdz0, Number(_c0.y));
          let _yC0 = _readColWalkY(_ax0, _az0, Number(_c0.y));
          if (_yApr !== null && _yC0 !== null && Math.abs(_yC0 - _yApr) > 1.001) {
            _patchColWalkY(_c0, _yApr + (_yC0 > _yApr ? 1.0 : -1.0), 0);
            _patchedAny = true;
          }
        }
        let _cn = _colsP[_colsP.length - 1], _cp = _colsP[_colsP.length - 2];
        let _axN = Math.round(Number(_cn.x)), _azN = Math.round(Number(_cn.z));
        let _pxN = Math.round(Number(_cp.x)), _pzN = Math.round(Number(_cp.z));
        let _sdxN = Math.sign(_axN - _pxN), _sdzN = Math.sign(_azN - _pzN);
        if ((_sdxN !== 0 || _sdzN !== 0) && !_isProtectedFast(_axN, _azN)) {
          let _yOut = _readColWalkY(_axN + _sdxN, _azN + _sdzN, Number(_cn.y));
          let _yCN = _readColWalkY(_axN, _azN, Number(_cn.y));
          if (_yOut !== null && _yCN !== null && Math.abs(_yCN - _yOut) > 1.001) {
            _patchColWalkY(_cn, _yOut + (_yCN > _yOut ? 1.0 : -1.0), _colsP.length - 1);
            _patchedAny = true;
          }
        }
      }
      for (let _gi = 1; _gi < _colsP.length; _gi++) {
        let _cA = _colsP[_gi - 1], _cB = _colsP[_gi];
        if (!_cA || !_cB) continue;
        let _ax = Math.round(Number(_cA.x)), _az = Math.round(Number(_cA.z));
        let _bx = Math.round(Number(_cB.x)), _bz = Math.round(Number(_cB.z));
        if (_ax === _bx && _az === _bz) continue;
        let _yWA = _readColWalkY(_ax, _az, Number(_cA.y));
        let _yWB = _readColWalkY(_bx, _bz, Number(_cB.y));
        if (_yWA === null || _yWB === null) continue;
        let _dW = _yWB - _yWA;
        if (Math.abs(_dW) <= 1.001) continue;
        let _protA = _isProtectedFast(_ax, _az);
        let _protB = _isProtectedFast(_bx, _bz);
        if (_protA && _protB) continue;
        if (_protA) {
          _patchColWalkY(_cB, _yWA + (_dW > 0 ? 1.0 : -1.0), _gi);
          _patchedAny = true;
        } else if (_protB) {
          _patchColWalkY(_cA, _yWB - (_dW > 0 ? 1.0 : -1.0), _gi - 1);
          _patchedAny = true;
        } else {
          let _yPrev = (_gi >= 2 && _colsP[_gi - 2]) ? _readColWalkY(Math.round(Number(_colsP[_gi - 2].x)), Math.round(Number(_colsP[_gi - 2].z)), Number(_colsP[_gi - 2].y)) : _yWA;
          let _yNext = (_gi + 1 < _colsP.length && _colsP[_gi + 1]) ? _readColWalkY(Math.round(Number(_colsP[_gi + 1].x)), Math.round(Number(_colsP[_gi + 1].z)), Number(_colsP[_gi + 1].y)) : _yWB;
          if (_dW > 1.001) {
            let _canRaiseA = (_yPrev === null || Math.abs((_yWA + 0.5) - _yPrev) <= 1.001);
            let _canLowerB = (_yNext === null || Math.abs((_yWB - 0.5) - _yNext) <= 1.001);
            if (_canLowerB && (!_canRaiseA || _yWB > Number(_cB.y) + 0.25)) {
              _patchColWalkY(_cB, _yWB - 0.5, _gi);
            } else {
              _patchColWalkY(_cA, _yWA + 0.5, _gi - 1);
            }
          } else {
            let _canRaiseB = (_yNext === null || Math.abs((_yWB + 0.5) - _yNext) <= 1.001);
            let _canLowerA = (_yPrev === null || Math.abs((_yWA - 0.5) - _yPrev) <= 1.001);
            if (_canRaiseB && (!_canLowerA || _yWB <= Number(_cB.y) + 0.25)) {
              _patchColWalkY(_cB, _yWB + 0.5, _gi);
            } else {
              _patchColWalkY(_cA, _yWA - 0.5, _gi - 1);
            }
          }
          _patchedAny = true;
        }
      }
      if (_patchedAny) _anyPatchedTotal = true;
      if (!_patchedAny) break;
    }
    return _anyPatchedTotal;
  };

  for (let _ei = 0; _ei < _edges.length; _ei++) {
    let _geom = _edges[_ei];
    let _A = _geom.A;
    let _B = _geom.B;
    let _segKey = _geom.key;
    let _steps = _geom.steps;
    let _sMid = (_geom.samples && _geom.samples.length > 0) ? _geom.samples[Math.floor(_steps / 2)] : null;
    let _geomSig = Math.round(_A.x) + "," + Math.round(_A.z) + "," + Math.round(_B.x) + "," + Math.round(_B.z) + "," + Math.round(_sMid ? _sMid.x : 0) + "," + Math.round(_sMid ? _sMid.z : 0) + "," + _steps;
    let _curKey = "sb_wf_seg_cur_" + _segKey;
    let _yKey = "sb_wf_seg_y_" + _segKey;
    let _sigKey = "sb_wf_seg_sig_" + _segKey;
    let _roadMeta = _sb_hydrateWarfrontRoadMeta(_sb_p, _segKey);
    let _segState = _sb_wfSegmentCache.segs[_segKey];
    if (!_segState) {
      let _savedCur = _sb_p.contains(_curKey) ? _sb_p.getInt(_curKey) : 0;
      let _savedY = _sb_p.contains(_yKey) ? _sb_p.getInt(_yKey) : null;
      let _savedSig = _sb_p.contains(_sigKey) ? String(_sb_p.getString(_sigKey) || "") : "";
      _segState = { cursor: _savedCur, lastDeckY: _savedY, sig: _savedSig, steps: _steps, done: (_savedCur > _steps), wps: [], cols: [], x: _A.x, z: _A.z, elev: null, elevHasB: null, elevYA: null, elevYB: null, elevCursor: -1, meta: _roadMeta };
      _sb_wfSegmentCache.segs[_segKey] = _segState;
    }
    if (_segState.sig !== _geomSig) {
      let _hadBuilt = (_segState.cursor > 0 || (_segState.cols && _segState.cols.length > 0));
      if (_segState.sig || _hadBuilt) {
        _segState.cursor = 0;
        _segState.cols = [];
        _segState.wps = [];
        _segState.done = false;
        _segState.lastDeckY = null;
        _segState.elev = null;
        _segState.elevHasB = null;
        _segState.elevYA = null;
        _segState.elevYB = null;
        _segState.elevCursor = -1;
        _segState.continuityVerified = false;
        _sb_p.putInt(_curKey, 0);
        try { _sb_p.remove(_yKey); } catch (_eRmSigY) {}
        _lanesDirty = true;
      }
      _segState.sig = _geomSig;
      _sb_p.putString(_sigKey, _geomSig);
    }
    _segState.steps = _steps;
    if (!_segState.cols) _segState.cols = [];

    // Finished edges cost O(1) once cols/wps are populated
    if (_segState.cursor > _steps) {
      _segState.done = true;
      if (_segState.cols.length > 0) {
        if (!_segState.continuityVerified) {
          _sb_enforceSegmentStepContinuity(_segState.cols);
          _segState.continuityVerified = true;
        }
        continue;
      }
    } else {
      _allEdgesDone = false;
    }

    if ((_budget <= 0 || (Date.now() - _tRoad0) >= _roadMaxMs) && (_segState.cursor <= _steps || _segState.cols.length > 0)) {
      continue;
    }

    let _canBuildThisEdge = (_segState.cursor <= _steps && _budget > 0 && (Date.now() - _tRoad0) < _roadMaxMs && (_isPointNearActive(_A) || _isPointNearActive(_B)));
    if (!_canBuildThisEdge && (_segState.cols.length > 0 || _segState.cursor === 0)) {
      continue;
    }

    let _tempFlBox = null;
    let _ensureTempForceload = function (_tx, _tz) {
      let _isBoxLoaded = function () {
        return _sb_lvl.isLoaded(new _Pos(_tx, 64, _tz)) &&
          _sb_lvl.isLoaded(new _Pos(_tx + 6, 64, _tz + 6)) &&
          _sb_lvl.isLoaded(new _Pos(_tx - 6, 64, _tz - 6)) &&
          _sb_lvl.isLoaded(new _Pos(_tx + 6, 64, _tz - 6)) &&
          _sb_lvl.isLoaded(new _Pos(_tx - 6, 64, _tz + 6));
      };
      if (_isBoxLoaded()) return true;
      if (!_buildAllMode) return false;
      if (_tempFlBox) {
        _sb_srv.runCommandSilent("forceload remove " + _tempFlBox.x0 + " " + _tempFlBox.z0 + " " + _tempFlBox.x1 + " " + _tempFlBox.z1);
      }
      _tempFlBox = { x0: _tx - 16, z0: _tz - 16, x1: _tx + 16, z1: _tz + 16 };
      _sb_srv.runCommandSilent("forceload add " + _tempFlBox.x0 + " " + _tempFlBox.z0 + " " + _tempFlBox.x1 + " " + _tempFlBox.z1);
      try {
        if (typeof _sb_lvl.getChunk === "function") {
          for (let _cxS = (_tx - 8) >> 4; _cxS <= (_tx + 8) >> 4; _cxS++) {
            for (let _czS = (_tz - 8) >> 4; _czS <= (_tz + 8) >> 4; _czS++) {
              _sb_lvl.getChunk(_cxS, _czS);
            }
          }
        }
      } catch (_eGcSeg) {}
      return _isBoxLoaded();
    };

    let _yA = Math.max(63, Math.min(84, _sb_cy));
    try {
    if (_canBuildThisEdge) {
      let _smProbe = _geom.samples[_segState.cursor];
      if (!_ensureTempForceload(_smProbe.rx, _smProbe.rz)) {
        _canBuildThisEdge = false;
        _allEdgesDone = false;
      }
    }

    if (_canBuildThisEdge && _A.opIdx >= 0 && (_A.yHint === null || _A.yHint === undefined)) {
      let _opA = _findOpByIdx(_A.opIdx);
      if (_opA) {
        if (_sb_p.contains("sb_wf_y_" + _opA.idx)) {
          _A.yHint = _sb_p.getInt("sb_wf_y_" + _opA.idx);
        } else if (_sb_isOutpostFootprintLoaded(_sb_lvl, _A.x, _A.z)) {
          _A.yHint = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _opA);
        } else {
          _canBuildThisEdge = false;
        }
      }
    }
    if (_canBuildThisEdge && _B.opIdx >= 0 && (_B.yHint === null || _B.yHint === undefined)) {
      let _opB = _findOpByIdx(_B.opIdx);
      if (_opB) {
        if (_sb_p.contains("sb_wf_y_" + _opB.idx)) {
          _B.yHint = _sb_p.getInt("sb_wf_y_" + _opB.idx);
        } else if (_sb_isOutpostFootprintLoaded(_sb_lvl, _B.x, _B.z) || _buildAllMode) {
          _B.yHint = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _opB);
        }
      }
    }

    let _hasA = (_A.yHint !== null && _A.yHint !== undefined);
    let _hasB = (_B.yHint !== null && _B.yHint !== undefined);
    _yA = _hasA ? Number(_A.yHint) : Math.max(63, Math.min(84, _sb_cy));
    let _yB = _hasB ? Number(_B.yHint) : _yA;

    if (_canBuildThisEdge && _segState.cursor <= _steps && _budget > 0) {
      if (!_segState.elev ||
          _segState.elevHasB !== _hasB ||
          _segState.elevYA !== _yA ||
          _segState.elevYB !== _yB) {
        _segState.elev = _sb_computeSlopeLimitedDeckProfile(_sb_lvl, _geom, _yA, _yB, _hasB);
        _segState.elevHasB = _hasB;
        _segState.elevYA = _yA;
        _segState.elevYB = _yB;
        _segState.elevCursor = _segState.cursor;
      }
      let _elev = _segState.elev;
      let _isDeckBlockId = function (_bidC) {
        return (
          _bidC === "minecraft:gray_concrete" ||
          _bidC === "minecraft:polished_blackstone" ||
          _bidC === "minecraft:polished_deepslate" ||
          _bidC === "factory_blocks:hazard" ||
          _bidC === "minecraft:deepslate_tile_slab"
        );
      };
      while (_segState.cursor <= _steps && _budget > 0) {
        if ((Date.now() - _tRoad0) >= _roadMaxMs) {
          _budget = 0;
          break;
        }
        let _s = _segState.cursor;
        let _sm = _geom.samples[_s];
        let _wx = _sm.rx;
        let _wz = _sm.rz;
        let _nx = _sm.nx;
        let _nz = _sm.nz;
        _segState.x = _wx;
        _segState.z = _wz;

        if (!_ensureTempForceload(_wx, _wz)) {
          break;
        }
        // If approaching endpoint B and B wasn't materialized yet, materialize B early as soon as loaded
        if ((_steps - _s) <= 48 && _B.opIdx >= 0 && !_hasB) {
          if (_sb_isOutpostFootprintLoaded(_sb_lvl, _B.x, _B.z)) {
            let _opBNow = _findOpByIdx(_B.opIdx);
            if (_opBNow) {
              _B.yHint = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _opBNow);
              if (_B.yHint !== null && _B.yHint !== undefined) {
                _hasB = true;
                _yB = Number(_B.yHint);
                _elev = _sb_computeSlopeLimitedDeckProfile(_sb_lvl, _geom, _yA, _yB, true);
                _segState.elev = _elev;
                _segState.elevHasB = true;
                _segState.elevYB = _yB;
                _segState.elevCursor = _s;
              }
            }
          } else if ((_steps - _s) <= 24) {
            break;
          }
        }

        let _prof = _elev.profs[_s] || _sb_sampleTerrainProfile(_sb_lvl, _wx, _wz);
        let _deckY = _elev.deck[_s];
        let _prevDeckY = (_s > 0 && _segState.lastDeckY !== null) ? _segState.lastDeckY : _deckY;
        let _apronBEnd = _steps - (Number(_elev.apronB || 0));
        if (_hasB && _s >= _apronBEnd) {
          _deckY = _yB;
        } else if (_hasB && _s > 0 && _segState.lastDeckY !== null) {
          let _remApronB = Math.max(0, _apronBEnd - _s);
          let _loR = _yB - _remApronB;
          let _hiR = _yB + _remApronB;
          if (_deckY < _loR) _deckY = _loR;
          else if (_deckY > _hiR) _deckY = _hiR;
        }
        if (_s > 0 && _segState.lastDeckY !== null) {
          _deckY = Math.max(_prevDeckY - 1, Math.min(_prevDeckY + 1, _deckY));
        }
        if (_s > 3 && _s < (_steps - 3)) {
          for (let _jy = _deckY - 4; _jy <= _deckY + 4; _jy++) {
            _mp.set(_wx, _jy - 1, _wz);
            let _jSt = _sb_lvl.getBlockState(_mp);
            if (_jSt.isAir()) continue;
            let _jId = String(_n.Reg.BLOCK.getKey(_jSt.getBlock()).toString());
            if (_jId === "minecraft:gray_concrete" || _jId === "minecraft:polished_blackstone" || _jId === "factory_blocks:hazard") {
              if (_jy !== _deckY) {
                _deckY = (_s > 0 && _segState.lastDeckY !== null)
                  ? Math.max(_prevDeckY - 1, Math.min(_prevDeckY + 1, _jy))
                  : _jy;
              }
              break;
            }
          }
        }
        let _steppedDown = (_deckY < _prevDeckY);
        let _steppedUp = (_deckY > _prevDeckY);
        let _isBridgeSpan = _prof.isWater || ((_deckY - _prof.groundY) >= 3);
        let _inTunnel = Boolean(_elev.isTunnel[_s]);
        let _isPortal = Boolean(_elev.isPortal[_s]);
        let _cutDepth = (!_prof.isWater) ? (_prof.groundY - _deckY) : 0;
        let _isShallowCut = (!_inTunnel && !_isBridgeSpan && _cutDepth >= 1);

        let _skipCenterBuild = _isProtectedFast(_wx, _wz);
        if (!_skipCenterBuild) {
          let _hasOtherDeckAtDiffY = function (_cxT, _czT, _myY) {
            for (let _chkY = _myY - 4; _chkY <= _myY + 4; _chkY++) {
              if (_chkY === _myY - 1) continue;
              _mp.set(_cxT, _chkY, _czT);
              let _stChk = _sb_lvl.getBlockState(_mp);
              if (_stChk.isAir()) continue;
              let _chkId = String(_n.Reg.BLOCK.getKey(_stChk.getBlock()).toString());
              if (_isDeckBlockId(_chkId)) return true;
            }
            return false;
          };
          let _hasAnyDeckNeighborhood = function (_cxT, _czT, _myY) {
            for (let _ox = -2; _ox <= 2; _ox++) {
              for (let _oz = -2; _oz <= 2; _oz++) {
                if (_hasOtherDeckAtDiffY(_cxT + _ox, _czT + _oz, _myY)) return true;
              }
            }
            return false;
          };
          let _roadLvS = _sb_p.contains("sb_wf_road_lv_" + _segKey) ? Math.max(1, Math.min(3, _sb_p.getInt("sb_wf_road_lv_" + _segKey))) : 1;
          let _halfW = (_roadLvS >= 3) ? 4.35 : ((_roadLvS === 2) ? 3.35 : 2.35);
          let _curbStart = _halfW - 0.65;
          let _railStart = _halfW - 0.40;
          let _outerScan = Math.ceil(_halfW + 1.5);
          let _outerWallMax = _halfW + 1.25;
          let _isCellNearPathDeck = function (_cxT, _czT) {
            let _sLo = Math.max(0, _s - 12);
            let _sHi = Math.min(_steps, _s + 12);
            for (let _siC = _sLo; _siC <= _sHi; _siC++) {
              let _sc = _geom.samples[_siC];
              if (Math.hypot(_cxT - _sc.x, _czT - _sc.z) <= (_halfW + 0.15)) return true;
            }
            return false;
          };
          let _isInsideCurveInnerLane = function (_cxT, _czT) {
            let _sLo = Math.max(0, _s - 12);
            let _sHi = Math.min(_steps, _s + 12);
            for (let _siC = _sLo; _siC <= _sHi; _siC++) {
              if (_siC === _s) continue;
              let _sc = _geom.samples[_siC];
              if (Math.hypot(_cxT - _sc.x, _czT - _sc.z) < (_halfW - 0.15)) return true;
            }
            return false;
          };

          let _isClosestSampleDiffY = function (_cxT, _czT, _myY, _ownerSOpt) {
            let _ownIdx = (_ownerSOpt !== undefined) ? _ownerSOpt : _s;
            let _smOwn = _geom.samples[_ownIdx] || _sm;
            let _myD = Math.hypot(_cxT - _smOwn.x, _czT - _smOwn.z);
            let _sLoN = Math.max(0, _ownIdx - 5);
            let _sHiN = Math.min(_steps, _ownIdx + 5);
            for (let _sj = _sLoN; _sj <= _sHiN; _sj++) {
              if (_sj === _ownIdx) continue;
              let _smJ = _geom.samples[_sj];
              if (_elev.deck[_sj] === _myY) continue;
              if (_cxT === _smJ.rx && _czT === _smJ.rz && !(_cxT === _smOwn.rx && _czT === _smOwn.rz)) return true;
              let _dJ = Math.hypot(_cxT - _smJ.x, _czT - _smJ.z);
              if (_dJ + 0.05 < _myD || (Math.abs(_dJ - _myD) <= 0.05 && _sj > _ownIdx)) {
                return true;
              }
            }
            return false;
          };

          if (_steppedUp && _s > 0) {
            let _smPrev = _geom.samples[_s - 1];
            let _scanU = Math.ceil(_halfW + 0.8);
            for (let _dxU = -_scanU; _dxU <= _scanU; _dxU++) {
              for (let _dzU = -_scanU; _dzU <= _scanU; _dzU++) {
                let _sux = Math.round(_smPrev.x) + _dxU;
                let _suz = Math.round(_smPrev.z) + _dzU;
                let _dU = Math.hypot(_sux - _smPrev.x, _suz - _smPrev.z);
                if (_dU > _halfW) continue;
                if (_isProtectedFast(_sux, _suz)) continue;
                let _dSNow = Math.hypot(_sux - _sm.x, _suz - _sm.z);
                if (_dSNow + 0.05 < _dU) continue;
                if (_isClosestSampleDiffY(_sux, _suz, _prevDeckY, _s - 1)) continue;
                let _isCurbU = (_dU >= _curbStart);
                let _prevIdU = _isCurbU ? String(_sb_lvl.getBlock(_sux, _prevDeckY, _suz).id || "") : "";
                let _keepRailU = _isCurbU && (_prevIdU.indexOf("_wall") >= 0 || _prevIdU === "minecraft:sea_lantern" || _prevIdU === "mcwlights:square_wall_lamp");
                if (!_keepRailU) {
                  try { _sb_lvl.getBlock(_sux, _prevDeckY, _suz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eSuSl) {}
                  _sb_clearColumnAir(_sb_lvl, _sux, _suz, _prevDeckY + 1, _prevDeckY + 6, _mp);
                }
              }
            }
          }

          // Disc rasterization: eliminates diagonal pinholes, sharp-turn floor gaps, and overlapping wall corners
          for (let _dxD = -_outerScan; _dxD <= _outerScan; _dxD++) {
            for (let _dzD = -_outerScan; _dzD <= _outerScan; _dzD++) {
              let _tx = _wx + _dxD;
              let _tz = _wz + _dzD;
              let _distS = Math.hypot(_tx - _sm.x, _tz - _sm.z);
              if (_distS > _outerWallMax) continue;
              if (_isProtectedFast(_tx, _tz)) continue;

              if (_distS <= _halfW) {
                if (_isClosestSampleDiffY(_tx, _tz, _deckY)) continue;
                let _curbFlag = (_distS >= _curbStart);
                let _centerFlag = (_distS <= 0.75 && (_s % 4 === 0));
                let _existingFloorId = String(_sb_lvl.getBlock(_tx, _deckY - 1, _tz).id || "");
                let _alreadyDeck = _isDeckBlockId(_existingFloorId);

                if (!(_curbFlag && _alreadyDeck)) {
                  let _deckPref = _curbFlag
                    ? "minecraft:polished_deepslate"
                    : (_centerFlag ? "factory_blocks:hazard" : (_roadLvS >= 2 ? "minecraft:polished_blackstone" : "minecraft:gray_concrete"));
                  let _deckFb = _curbFlag
                    ? "minecraft:polished_deepslate"
                    : (_centerFlag ? "minecraft:deepslate_tiles" : "minecraft:gray_concrete");
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY - 1, _tz, _deckPref, _deckFb);
                }

                if (_isBridgeSpan) {
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY - 2, _tz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
                } else {
                  _sb_fillFoundationSkirt(_sb_lvl, _tx, _deckY, _tz, _curbFlag);
                }

                let _placeSlabHere = (_steppedDown && (!_curbFlag || !_isBridgeSpan));
                if (_placeSlabHere) {
                  try { _sb_lvl.getBlock(_tx, _deckY, _tz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eSlbD) {}
                }
                if (_inTunnel || _isPortal) {
                  // Seal 2-thick solid tunnel roof & stabilize any loose gravel/sand ABOVE roof BEFORE clearing bore air
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 5, _tz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 6, _tz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
                  try {
                    let _abvId = String(_sb_lvl.getBlock(_tx, _deckY + 7, _tz).id || "");
                    if (_abvId === "minecraft:gravel" || _abvId === "minecraft:sand" || _abvId === "minecraft:red_sand" || _abvId === "minecraft:pointed_dripstone") {
                      _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 7, _tz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
                    }
                  } catch (_eStab) {}
                }
                let _existingAtDeck = String(_sb_lvl.getBlock(_tx, _deckY, _tz).id || "");
                let _preserveExistingSlab = (!_placeSlabHere && _existingAtDeck === "minecraft:deepslate_tile_slab");
                let _airStart = (_placeSlabHere || _preserveExistingSlab) ? (_deckY + 1) : _deckY;
                let _airTop = _inTunnel ? (_deckY + 4) : (_isShallowCut ? (_deckY + 18) : (_deckY + 10));
                if (!_hasOtherDeckAtDiffY(_tx, _tz, _deckY)) {
                  _sb_clearColumnAir(_sb_lvl, _tx, _tz, _airStart, _airTop, _mp);
                }

                if (_inTunnel) {
                  if (_curbFlag && (_s % 8 === 0)) {
                    _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 4, _tz, "minecraft:sea_lantern", "minecraft:glowstone");
                  }
                } else if (_isPortal) {
                  // Portal roof already sealed at +5/+6 above
                } else if (_isBridgeSpan && _curbFlag && _distS >= _railStart && !_alreadyDeck && !_hasAnyDeckNeighborhood(_tx, _tz, _deckY) && !_isInsideCurveInnerLane(_tx, _tz)) {
                  if (_s % 8 === 0) {
                    _sb_safeSetBlock(_sb_lvl, _tx, _deckY, _tz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
                    _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 1, _tz, "minecraft:sea_lantern", "minecraft:sea_lantern");
                  } else {
                    _sb_safeSetBlock(_sb_lvl, _tx, _deckY, _tz, "minecraft:deepslate_brick_wall", "minecraft:cobblestone_wall");
                  }
                  if (_s % 6 === 0) {
                    _sb_fillBridgePier(_sb_lvl, _tx, _deckY, _tz);
                  }
                } else if (_isShallowCut && _curbFlag && _distS >= _railStart && (_s % 8 === 0) && !_alreadyDeck && !_hasAnyDeckNeighborhood(_tx, _tz, _deckY) && !_isInsideCurveInnerLane(_tx, _tz)) {
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY, _tz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 1, _tz, "minecraft:sea_lantern", "minecraft:sea_lantern");
                } else if (!_isShallowCut && _curbFlag && _distS >= _railStart && (_s % 12 === 0) && !_alreadyDeck && !_hasAnyDeckNeighborhood(_tx, _tz, _deckY) && !_isInsideCurveInnerLane(_tx, _tz)) {
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY, _tz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
                  _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 1, _tz, "minecraft:sea_lantern", "minecraft:sea_lantern");
                }
              } else {
                // Outer wall / cut ring (_halfW < distS <= _outerWallMax): NEVER overwrite any road deck cell!
                if (_isCellNearPathDeck(_tx, _tz)) continue;
                let _chkFloorId = String(_sb_lvl.getBlock(_tx, _deckY - 1, _tz).id || "");
                let _chkTopId = String(_sb_lvl.getBlock(_tx, _deckY, _tz).id || "");
                if (_isDeckBlockId(_chkFloorId) || _isDeckBlockId(_chkTopId)) continue;

                if (_inTunnel || _isPortal) {
                  for (let _wy = _deckY - 2; _wy <= _deckY + 6; _wy++) {
                    _sb_safeSetBlock(_sb_lvl, _tx, _wy, _tz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
                  }
                } else if (_isShallowCut) {
                  let _isTunWall = (_chkTopId === "minecraft:deepslate_bricks" || _chkFloorId === "minecraft:deepslate_bricks");
                  if (!_isTunWall && !_hasOtherDeckAtDiffY(_tx, _tz, _deckY)) {
                    let _colHigher = false;
                    let _hiScan = Math.min(180, _deckY + 20);
                    for (let _hy = _hiScan; _hy >= _deckY; _hy--) {
                      _mp.set(_tx, _hy, _tz);
                      let _stH = _sb_lvl.getBlockState(_mp);
                      if (_stH.isAir()) continue;
                      let _bidH = String(_n.Reg.BLOCK.getKey(_stH.getBlock()).toString());
                      if (_sb_isSurfaceIgnored(_bidH) || _sb_isWaterLikeId(_bidH)) continue;
                      _colHigher = true;
                      break;
                    }
                    if (!_isNearOutpostGateCone(_tx, _tz) && _distS <= (_halfW + 0.85) && _colHigher) {
                      _sb_fillFoundationSkirt(_sb_lvl, _tx, _deckY, _tz, true);
                      _sb_safeSetBlock(_sb_lvl, _tx, _deckY - 1, _tz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
                      if ((_s % 8 === 0) && _cutDepth >= 6) {
                        _sb_safeSetBlock(_sb_lvl, _tx, _deckY + 5, _tz, "minecraft:sea_lantern", "minecraft:sea_lantern");
                      } else {
                        _sb_safeSetBlock(_sb_lvl, _tx, _deckY, _tz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
                      }
                      _sb_clearColumnAir(_sb_lvl, _tx, _tz, _deckY + 1, _deckY + 18, _mp);
                    } else if (_colHigher) {
                      _sb_clearColumnAir(_sb_lvl, _tx, _tz, _deckY + 1, _deckY + 18, _mp);
                    }
                  }
                } else {
                  for (let _fy = _deckY; _fy <= _deckY + 10; _fy++) {
                    try {
                      let _fbId = String(_sb_lvl.getBlock(_tx, _fy, _tz).id || "");
                      if (_fbId.indexOf("leaves") !== -1 || _fbId.indexOf("log") !== -1 || _fbId.indexOf("vine") !== -1 || _fbId.indexOf("azalea") !== -1) {
                        _sb_lvl.getBlock(_tx, _fy, _tz).set("minecraft:air");
                      }
                    } catch (_eFolTrim) {}
                  }
                }
              }
            }
          }
          // Post-pass full-width clear-bore & falling-sand stabilization: eliminates leftover terrain, floating walls & mid-lane lamps
          let _scanSw = Math.ceil(_halfW + 1.0);
          for (let _dxSw = -_scanSw; _dxSw <= _scanSw; _dxSw++) {
            for (let _dzSw = -_scanSw; _dzSw <= _scanSw; _dzSw++) {
              let _dSw = Math.hypot((_wx + _dxSw) - _sm.x, (_wz + _dzSw) - _sm.z);
              let _bxSw = _wx + _dxSw;
              let _bzSw = _wz + _dzSw;
              if (_isProtectedFast(_bxSw, _bzSw)) continue;
              if (_dSw <= (_halfW + 0.15)) {
                if (_isClosestSampleDiffY(_bxSw, _bzSw, _deckY)) continue;
                let _exSw = String(_sb_lvl.getBlock(_bxSw, _deckY, _bzSw).id || "");
                let _stSw = (_exSw === "minecraft:deepslate_tile_slab") ? (_deckY + 1) : _deckY;
                let _topSw = _inTunnel ? (_deckY + 4) : (_deckY + 8);
                if (_hasOtherDeckAtDiffY(_bxSw, _bzSw, _deckY)) {
                  let _hiDeckY = _deckY;
                  for (let _hyD = _deckY + 4; _hyD >= _deckY - 4; _hyD--) {
                    let _hdId = String(_sb_lvl.getBlock(_bxSw, _hyD, _bzSw).id || "");
                    if (_isDeckBlockId(_hdId)) { _hiDeckY = Math.max(_hiDeckY, _hyD + 2); break; }
                  }
                  if (_hiDeckY <= _topSw) _sb_clearColumnAir(_sb_lvl, _bxSw, _bzSw, _hiDeckY, _topSw, _mp);
                } else {
                  let _isOuterCurbStrip = (_dSw >= _curbStart) && (_exSw === "minecraft:polished_deepslate" || _exSw === "minecraft:deepslate_brick_wall" || String(_sb_lvl.getBlock(_bxSw, _deckY + 1, _bzSw).id || "") === "minecraft:sea_lantern") && !_isInsideCurveInnerLane(_bxSw, _bzSw);
                  if (!_isOuterCurbStrip) {
                    _sb_clearColumnAir(_sb_lvl, _bxSw, _bzSw, _stSw, _topSw, _mp);
                  }
                }
              }
              if (!_inTunnel && _dSw <= (_halfW + 2.0)) {
                for (let _syG = _deckY + 1; _syG <= _deckY + 10; _syG++) {
                  let _gId = String(_sb_lvl.getBlock(_bxSw, _syG, _bzSw).id || "");
                  if (_gId === "minecraft:sand" || _gId === "minecraft:red_sand" || _gId === "minecraft:gravel") {
                    _sb_safeSetBlock(_sb_lvl, _bxSw, _syG, _bzSw, "minecraft:deepslate", "minecraft:stone");
                  }
                }
              }
            }
          }
          if (_inTunnel || _isPortal) {
            let _scanB = Math.ceil(_halfW);
            for (let _dxB = -_scanB; _dxB <= _scanB; _dxB++) {
              for (let _dzB = -_scanB; _dzB <= _scanB; _dzB++) {
                let _dB = Math.hypot((_wx + _dxB) - _sm.x, (_wz + _dzB) - _sm.z);
                if (_dB > (_halfW - 0.1)) continue;
                let _bxB = _wx + _dxB;
                let _bzB = _wz + _dzB;
                if (_isProtectedFast(_bxB, _bzB) || _hasOtherDeckAtDiffY(_bxB, _bzB, _deckY)) continue;
                let _exB = String(_sb_lvl.getBlock(_bxB, _deckY, _bzB).id || "");
                let _stB = (_exB === "minecraft:deepslate_tile_slab") ? (_deckY + 1) : _deckY;
                _sb_clearColumnAir(_sb_lvl, _bxB, _bzB, _stB, _deckY + 4, _mp);
              }
            }
          }
          if ((_isBridgeSpan || (!_prof.isWater && (_deckY - _prof.groundY) >= 3)) && (_s % 16 === 0) && _s > 4 && _s < (_steps - 4)) {
            for (let _lSign = -1; _lSign <= 1; _lSign += 2) {
              let _vxL = _nx * _lSign;
              let _vzL = _nz * _lSign;
              let _dxL = 0, _dzL = 0, _ladFace = "north";
              if (Math.abs(_vxL) >= Math.abs(_vzL)) {
                _dxL = (_vxL >= 0) ? 1 : -1;
                _ladFace = (_dxL > 0) ? "east" : "west";
              } else {
                _dzL = (_vzL >= 0) ? 1 : -1;
                _ladFace = (_dzL > 0) ? "south" : "north";
              }
              let _pxL = Math.round(_sm.x + _vxL * 2.15);
              let _pzL = Math.round(_sm.z + _vzL * 2.15);
              let _lxL = _pxL + _dxL;
              let _lzL = _pzL + _dzL;
              if (_isProtectedFast(_pxL, _pzL) || _isProtectedFast(_lxL, _lzL)) continue;
              if (_isCellNearPathDeck(_lxL, _lzL) || _hasOtherDeckAtDiffY(_lxL, _lzL, _deckY)) continue;
              let _lProf = _sb_sampleTerrainProfile(_sb_lvl, _lxL, _lzL);
              let _ladBotY = (_lProf && _lProf.isWater)
                ? Math.max(44, Number(_lProf.waterY !== null ? _lProf.waterY : 63))
                : Math.max(44, Number(_lProf ? _lProf.groundY : (_deckY - 6)));
              if (_ladBotY >= _deckY - 1) continue;
              _sb_safeSetBlock(_sb_lvl, _pxL, _deckY, _pzL, "minecraft:air", "minecraft:air");
              _sb_safeSetBlock(_sb_lvl, _pxL, _deckY + 1, _pzL, "minecraft:air", "minecraft:air");
              _sb_clearColumnAir(_sb_lvl, _lxL, _lzL, _ladBotY, _deckY + 2, _mp);
              for (let _ly = _ladBotY; _ly <= _deckY - 1; _ly++) {
                _sb_safeSetBlock(_sb_lvl, _pxL, _ly, _pzL, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
                try { _sb_lvl.getBlock(_lxL, _ly, _lzL).set("minecraft:ladder", { facing: _ladFace }); } catch (_eLad) {}
              }
            }
          }
        }

        _segState.cols.push({ x: _wx, y: _deckY, z: _wz, nx: _nx, nz: _nz, bridge: Boolean(_isBridgeSpan) });
        if (_s % 8 === 0 || _s === _steps) {
          _segState.wps.push({ x: _wx, y: _deckY, z: _wz });
        }
        _segState.lastDeckY = _deckY;
        _segState.cursor++;
        _budget--;
        _lanesDirty = true;
      }
      _segState.done = (_segState.cursor > _steps);
      if (!_segState.done) _allEdgesDone = false;
      _sb_p.putInt("sb_wf_seg_cur_" + _segKey, _segState.cursor);
      if (_segState.lastDeckY !== null) _sb_p.putInt("sb_wf_seg_y_" + _segKey, _segState.lastDeckY);
      let _hasBridgeCol = false;
      for (let _bi = 0; _bi < _segState.cols.length; _bi++) {
        if (_segState.cols[_bi] && _segState.cols[_bi].bridge) { _hasBridgeCol = true; break; }
      }
      _sb_p.putBoolean("sb_wf_road_bridge_" + _segKey, _hasBridgeCol);
      _roadMeta.bridge = _hasBridgeCol;
      _sb_dispatchRoadSegmentTier(_sb_srv, _sb_lvl, _sb_p, _geom, _roadMeta);
      // Re-assert continuous deck floor, deepslate_tile_slab step transitions & >=5m headroom after tier hook
      if (Array.isArray(_segState.cols) && _segState.cols.length > 0) {
        let _lvPost = Math.max(0, Math.min(3, Number(_roadMeta.lv || 1)));
        let _hwPost = (_lvPost <= 0) ? 1 : (_lvPost === 1 ? 2 : (_lvPost === 2 ? 3 : 4));
        let _colsP = _segState.cols;
        let _isColOwnedOtherY = function (_qx, _qz, _myIdx, _myY) {
          let _cxMy = Math.round(Number(_colsP[_myIdx].x));
          let _czMy = Math.round(Number(_colsP[_myIdx].z));
          let _dMy = Math.hypot(_qx - Number(_colsP[_myIdx].x), _qz - Number(_colsP[_myIdx].z));
          let _loJ = Math.max(0, _myIdx - 5);
          let _hiJ = Math.min(_colsP.length - 1, _myIdx + 5);
          for (let _cj = _loJ; _cj <= _hiJ; _cj++) {
            if (_cj === _myIdx || !_colsP[_cj]) continue;
            let _yJ = Number(_colsP[_cj].y);
            if (_yJ === _myY) continue;
            let _cxJ = Math.round(Number(_colsP[_cj].x));
            let _czJ = Math.round(Number(_colsP[_cj].z));
            if (_qx === _cxJ && _qz === _czJ && !(_qx === _cxMy && _qz === _czMy)) return true;
            let _dJ = Math.hypot(_qx - Number(_colsP[_cj].x), _qz - Number(_colsP[_cj].z));
            if (_dJ + 0.05 < _dMy) return true;
          }
          return false;
        };
        for (let _pci = 0; _pci < _colsP.length; _pci++) {
          let _pc = _colsP[_pci];
          if (!_pc) continue;
          let _pcY = Number(_pc.y);
          let _prevPc = (_pci > 0) ? _colsP[_pci - 1] : null;
          let _nextPc = (_pci + 1 < _colsP.length) ? _colsP[_pci + 1] : null;
          let _stepLowerHere = Boolean((_prevPc && Number(_prevPc.y) > _pcY) || (_nextPc && Number(_nextPc.y) > _pcY));
          for (let _pw = -_hwPost; _pw <= _hwPost; _pw++) {
            let _pxP = Math.round(Number(_pc.x) + Number(_pc.nx || 1) * _pw);
            let _pzP = Math.round(Number(_pc.z) + Number(_pc.nz || 0) * _pw);
            if (_isProtectedFast(_pxP, _pzP)) continue;
            if (_pw !== 0 && _isColOwnedOtherY(_pxP, _pzP, _pci, _pcY)) continue;
            let _curFl = String(_sb_lvl.getBlock(_pxP, _pcY - 1, _pzP).id || "");
            let _isSolidDeckFl = (_curFl !== "minecraft:deepslate_tile_slab") && (_isDeckBlockId(_curFl) || _curFl === "citycraft:asphalt" || _curFl === "citycraft:asphalt_with_white_broken_middle_line" || _curFl === "mcwbridges:iron_bridge" || _curFl === "mcwbridges:iron_bridge_pier" || _curFl === "securitycraft:reinforced_deepslate_bricks" || _curFl === "minecraft:polished_blackstone_bricks");
            if (!_isSolidDeckFl) {
              _sb_setBlockSuppressDrops(_sb_lvl, _pxP, _pcY - 1, _pzP, (_pw === 0) ? "factory_blocks:hazard" : ((Math.abs(_pw) === _hwPost) ? "minecraft:polished_deepslate" : "minecraft:gray_concrete"), "minecraft:polished_deepslate");
            }
            if (_stepLowerHere) {
              try { _sb_lvl.getBlock(_pxP, _pcY, _pzP).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eRstSl) {}
              _sb_clearColumnAir(_sb_lvl, _pxP, _pzP, _pcY + 1, _pcY + 5, _mp);
            } else {
              let _topBid = String(_sb_lvl.getBlock(_pxP, _pcY, _pzP).id || "");
              if (_topBid !== "minecraft:deepslate_tile_slab" && _topBid !== "minecraft:iron_bars" && _topBid !== "minecraft:polished_deepslate" && _topBid !== "minecraft:sea_lantern") {
                _sb_clearColumnAir(_sb_lvl, _pxP, _pzP, _pcY, _pcY + 5, _mp);
              } else {
                _sb_clearColumnAir(_sb_lvl, _pxP, _pzP, _pcY + 1, _pcY + 5, _mp);
              }
            }
          }
        }
        // World Centerline Step-Continuity Guard: guarantee |walkY[i] - walkY[i-1]| <= 1.0 across actual placed blocks (0.5m slab precision)
        _sb_enforceSegmentStepContinuity(_colsP);
        if (_segState.done) _segState.continuityVerified = true;
      }
    }
    } finally {
      if (_tempFlBox) {
        try {
          _sb_srv.runCommandSilent("forceload remove " + _tempFlBox.x0 + " " + _tempFlBox.z0 + " " + _tempFlBox.x1 + " " + _tempFlBox.z1);
        } catch (_eRmFlSeg) {}
        _tempFlBox = null;
      }
    }

    if (_segState.cols.length === 0 && _segState.cursor > 0) {
      let _maxSample = Math.min(_steps, _segState.cursor);
      let _recY = _yA;
      for (let _ws = 0; _ws <= _maxSample; _ws++) {
        let _smR = _geom.samples[_ws];
        if (!_sb_lvl.isLoaded(new _Pos(_smR.rx, 64, _smR.rz))) break;
        let _wpy = _recY;
        let _foundDeck = false;
        for (let _syTry = _recY + 4; _syTry >= _recY - 4; _syTry--) {
          let _bidR = String(_sb_lvl.getBlock(_smR.rx, _syTry, _smR.rz).id || "");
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
          _wpy = _sb_findSafeSurfaceStepY(_sb_lvl, _smR.rx, _smR.rz, _recY);
        }
        _recY = _wpy;
        let _isBrCurbR = function (_pSign) {
          let _cxR = Math.round(_smR.x + _smR.nx * (2 * _pSign));
          let _czR = Math.round(_smR.z + _smR.nz * (2 * _pSign));
          let _cIdR = String(_sb_lvl.getBlock(_cxR, _wpy, _czR).id || "");
          return (_cIdR === "minecraft:deepslate_brick_wall" || _cIdR === "mcwlights:square_wall_lamp" || _cIdR === "minecraft:sea_lantern");
        };
        _segState.cols.push({ x: _smR.rx, y: _wpy, z: _smR.rz, nx: _smR.nx, nz: _smR.nz, bridge: _isBrCurbR(1) || _isBrCurbR(-1) });
        if (_ws % 8 === 0 || _ws === _maxSample) {
          _segState.wps.push({ x: _smR.rx, y: _wpy, z: _smR.rz });
        }
      }
      if (_segState.cols.length > 0) {
        _sb_enforceSegmentStepContinuity(_segState.cols);
        if (_segState.done) _segState.continuityVerified = true;
        _lanesDirty = true;
      }
    }
  }

  if (_lanesDirty) {
    let _lanes = ["center", "east", "south", "north", "west"];
    for (let _li0 = 0; _li0 < _lanes.length; _li0++) {
      _sb_wfSegmentCache.waypointsByLane[_lanes[_li0]] = [];
      _sb_wfSegmentCache.colsByLane[_lanes[_li0]] = [];
    }
    for (let _ei2 = 0; _ei2 < _edges.length; _ei2++) {
      let _g2 = _edges[_ei2];
      let _st2 = _sb_wfSegmentCache.segs[_g2.key];
      if (!_st2) continue;
      let _ln2 = _g2.lane || "center";
      let _laneWps = _sb_wfSegmentCache.waypointsByLane[_ln2] || [];
      let _laneCols = _sb_wfSegmentCache.colsByLane[_ln2] || [];
      for (let _wi = 0; _wi < _st2.wps.length; _wi++) _laneWps.push(_st2.wps[_wi]);
      for (let _ci = 0; _ci < _st2.cols.length; _ci++) _laneCols.push(_st2.cols[_ci]);
      _sb_wfSegmentCache.waypointsByLane[_ln2] = _laneWps;
      _sb_wfSegmentCache.colsByLane[_ln2] = _laneCols;
    }
    _sb_wfSegmentCache.lanesPopulated = true;
  }
  return _allEdgesDone;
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
  let _lanes = ["north", "center", "south", "east", "west"];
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
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_afk_paused") || _sb_p.getBoolean("sb_victory")) return 0;
  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  if (!_ops || _ops.length === 0) return 0;
  let _pls = _sb_srv.players;
  let _rawDayTime = (typeof _sb_lvl.dayTime === "function") ? Number(_sb_lvl.dayTime()) : Number(_sb_lvl.dayTime || 0);
  if (!isFinite(_rawDayTime)) _rawDayTime = 0;
  let _day = Math.max(0, Math.floor(_rawDayTime / 24000));
  let _laneSet = {};
  let _lanes = [];
  for (let _oiL = 0; _oiL < _ops.length; _oiL++) {
    let _ln0 = String(_ops[_oiL].lane || "center");
    if (!_laneSet[_ln0]) {
      _laneSet[_ln0] = true;
      _lanes.push(_ln0);
    }
  }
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

  let _opR = Math.max(15, Number((typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_sb_p, _sb_op, null) : 18));
  for (let _si = 0; _si < _squad.length; _si++) {
    let _spSpec = _squad[_si];
    let _ang = (_si / _squad.length) * Math.PI * 2 + 0.35;
    let _dist = _opR + 10 + ((_si * 3) % 13);
    let _sx = Math.round(_sb_op.x + Math.cos(_ang) * _dist);
    let _sz = Math.round(_sb_op.z + Math.sin(_ang) * _dist);
    let _safePosR = _sb_findPassableSpawnPos(_sb_lvl, _sx, _sb_oy, _sz, 4, _spSpec.id === "mutantmonsters:mutant_zombie");
    let _sxF = _safePosR ? _safePosR.x : _sx;
    let _sy = _safePosR ? _safePosR.y : _sb_oy;
    let _szF = _safePosR ? _safePosR.z : _sz;
    try {
      let _m = _sb_lvl.createEntity(_spSpec.id);
      if (!_m) continue;
      _m.setPosition(_sxF + 0.5, _sy, _szF + 0.5);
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
      let _aaDistR = _opR + 14;
      let _aaXR = Math.round(_sb_op.x + Math.cos(-0.785) * _aaDistR);
      let _aaZR = Math.round(_sb_op.z + Math.sin(-0.785) * _aaDistR);
      let _aaYr = _sb_oy;
      try { _aaYr = Math.max(_sb_oy - 2, _sb_findSafeBuildY(_sb_lvl, _aaXR, _aaZR).y); } catch (_eAaYr) {}
      let _spAaR = _sb_findPassableSpawnPos(_sb_lvl, _aaXR, _aaYr, _aaZR, 6, false);
      let _aaRep = _sb_spawnAntiArmorTrooper(_sb_lvl, _spAaR.x, _spAaR.y, _spAaR.z, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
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
  if (_sb_p.getBoolean("sb_paused") || (!_sb_testPl && (_sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_afk_paused"))) || _sb_p.getBoolean("sb_victory")) return;

  try { _sb_tickAbstractWarfrontPush(_sb_srv, _sb_lvl, _sb_p, _sb_tick); } catch (_eAbsWf) {}

  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  let _pls = _sb_srv.players;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _rz = _sb_p.getInt("sb_citadel_z");

  let _hasOverworldPl = false;
  if (_pls) {
    for (let _piChk = 0; _piChk < _pls.size(); _piChk++) {
      let _plChk = _pls.get(_piChk);
      if (_plChk && !_plChk.isSpectator() && String(_plChk.level.dimension) === "minecraft:overworld") {
        _hasOverworldPl = true;
        break;
      }
    }
  }
  let _candOps = [];
  for (let _oi = 0; _oi < _ops.length; _oi++) {
    let _op = _ops[_oi];
    let _minPlDist2 = 1e18;
    if (_pls) {
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _d2 = Math.pow(Number(_pl.x) - _op.x, 2) + Math.pow(Number(_pl.z) - _op.z, 2);
        if (_d2 < _minPlDist2) _minPlDist2 = _d2;
      }
    }
    if (_sb_testPl) {
      let _td2 = Math.pow(Number(_sb_testPl.x) - _op.x, 2) + Math.pow(Number(_sb_testPl.z) - _op.z, 2);
      if (_td2 < _minPlDist2) _minPlDist2 = _td2;
    }
    if (!_hasOverworldPl && !_sb_testPl) {
      _minPlDist2 = Math.pow(Number(_cx) - _op.x, 2) + Math.pow(Number(_cz) - _op.z, 2);
    }
    if (_minPlDist2 <= (220 * 220)) {
      _candOps.push({ op: _op, d2: _minPlDist2 });
    }
  }
  _candOps.sort((a, b) => a.d2 - b.d2);
  if (_candOps.length > 4) _candOps.length = 4;

  let _activeOps = [];
  for (let _ci = 0; _ci < _candOps.length; _ci++) {
    let _op = _candOps[_ci].op;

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
      let _coreBaseId = String(_sb_lvl.getBlock(_op.x, _oy, _op.z).id || "");
      let _coreCapId = String(_sb_lvl.getBlock(_op.x, _oy + 1, _op.z).id || "");
      let _hasCoreMarker = (
        _coreBaseId === "oritech:iron_plating_block" || _coreBaseId === "minecraft:iron_block" || _coreBaseId === "minecraft:crying_obsidian" ||
        _coreCapId === "minecraft:emerald_block" || _coreCapId === "minecraft:redstone_block"
      );
      if (!_hasCoreMarker) {
        let _f1 = String(_sb_lvl.getBlock(_op.x + 3, _oy - 1, _op.z + 3).id || "");
        let _f2 = String(_sb_lvl.getBlock(_op.x - 3, _oy - 1, _op.z - 3).id || "");
        let _isArchFloor = function (_fid) {
          return (
            _fid === "minecraft:polished_deepslate" || _fid === "minecraft:gray_concrete" ||
            _fid === "minecraft:deepslate_tiles" || _fid === "minecraft:deepslate_bricks" ||
            _fid === "minecraft:polished_blackstone" || _fid === "minecraft:polished_blackstone_bricks" ||
            _fid === "minecraft:cobbled_deepslate" || _fid === "minecraft:smooth_stone" ||
            _fid === "minecraft:stone_bricks" || _fid.indexOf("oritech:") === 0 || _fid.indexOf("factory_blocks:") === 0
          );
        };
        if (!_isArchFloor(_f1) && !_isArchFloor(_f2)) {
          _sb_p.putBoolean("sb_wf_built_" + _op.idx, false);
          let _reY = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _op);
          if (_reY !== null && _reY !== undefined) _oy = _reY;
        }
      }
    }
    if (_sb_p.getBoolean("sb_wf_pending_eflip_" + _op.idx)) {
      _sb_p.putBoolean("sb_wf_pending_eflip_" + _op.idx, false);
      try { _sb_enemyCaptureOutpost(_sb_srv, _sb_lvl, _sb_p, _op, _oy); } catch (_ePendE) {}
    }

    // Self-heal indestructible outpost cores (cannot capture by mining or explosions)
    let _wantBase = (_op.owner === "friendly") ? "oritech:iron_plating_block" : "minecraft:crying_obsidian";
    let _wantTop = (_op.owner === "friendly") ? "minecraft:emerald_block" : "minecraft:redstone_block";
    if (_sb_isAirId(String(_sb_lvl.getBlock(_op.x, _oy, _op.z).id))) {
      _sb_safeSetBlock(_sb_lvl, _op.x, _oy, _op.z, _wantBase, "minecraft:iron_block");
    }
    if (String(_sb_lvl.getBlock(_op.x, _oy + 1, _op.z).id) !== _wantTop) {
      _sb_lvl.getBlock(_op.x, _oy + 1, _op.z).set(_wantTop);
    }
    _activeOps.push({ op: _op, oy: _oy });
  }
  if (_activeOps.length === 0) return;

  try {
    _sb_ensureFlankPois(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz, _rx, _rz);
    _sb_tickEnemyAaNetAndRoadArtillery(_sb_srv, _sb_lvl, _sb_p, _ops, _rx, _rz, _sb_tick);
  } catch (_ePoiAa) {}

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
  let _isDay = (_sb_tod < 12000);
  let _baseEnemyCap = Math.min(_isDay ? 24 : 10, Math.round(24 * _wfScale.capMult * (1.0 + Math.min(0.60, (_dayNum - 1) * 0.025))));
  let _enemyLaneCap = _isDay
    ? ((_dayNum <= 2) ? Math.min(16, _baseEnemyCap) : Math.min(24, _baseEnemyCap))
    : Math.min(10, _baseEnemyCap);
  let _baseEnemyWave = Math.min(10, 5 + Math.floor(_wfScale.players / 2));
  let _enemyPerWave = (_dayNum <= 2) ? 2 : ((_dayNum === 3) ? 3 : _baseEnemyWave);
  let _lastWave = _sb_p.contains("sb_wf_last_wave_tick") ? _sb_p.getInt("sb_wf_last_wave_tick") : 0;
  let _day1Grace = (_dayNum === 1 && _isDay);
  let _fTypes = (_troopLv >= 2)
    ? ["easy_npc:humanoid", "easy_npc:humanoid", "easy_npc:humanoid", "easy_npc:humanoid"]
    : ["easy_npc:humanoid", "easy_npc:humanoid"];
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

  let _globalWaveDue = (_lastWave === 0 || _sb_tick < _lastWave || (_sb_tick - _lastWave) >= 360);
  if (_globalWaveDue) {
    _sb_p.putInt("sb_wf_last_wave_tick", _sb_tick);
  }
  for (let _ai = 0; _ai < _activeOps.length; _ai++) {
    let _ao = _activeOps[_ai];
    let _opWaveKey = "sb_wf_last_wave_tick_" + _ao.op.idx;
    let _opLastWave = _sb_p.contains(_opWaveKey) ? _sb_p.getInt(_opWaveKey) : 0;
    let _opWaveDue = _globalWaveDue || (_opLastWave === 0 || _sb_tick < _opLastWave || (_sb_tick - _opLastWave) >= 360);
    if (!_opWaveDue) continue;
    _sb_p.putInt(_opWaveKey, _sb_tick);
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
          ? ["easy_npc:humanoid", "easy_npc:humanoid", "easy_npc:humanoid", "easy_npc:humanoid"]
          : _fTypes;
        let _fRolesLane = ["sb_role_rifleman", "sb_role_heavy", "sb_role_at", "sb_role_medic", "sb_role_marksman", "sb_role_sapper"];
        for (let _wiF = 0; _wiF < _fWant && _localF < _localFCap && _laneF.length < _effectiveLaneCap; _wiF++) {
          let _ft = _fTypesOp[_wiF % _fTypesOp.length];
          let _u = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _ft, _ao.op.x + 2 + (_wiF % 3), _ao.oy, _ao.op.z + 2 + Math.floor(_wiF / 3), true, "§a[戰線Lv" + _troopLv + "精兵 " + _ao.op.code + "]", _ao.op.lane, _sb_p, null);
          if (_u) {
            _u.addTag("sb_tactical_ai");
            _u.addTag(_fRolesLane[(_ao.op.idx + _wiF) % _fRolesLane.length]);
            try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_u); } catch (_eTlF) {}
            _laneF.push(_u);
            _localF++;
          }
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
              { t: "easy_npc:humanoid", role: "sb_role_rifleman", dx: -3, dz: -3, name: "§c[敵營突擊]" },
              { t: "easy_npc:humanoid", role: "sb_role_heavy", dx: -4, dz: -2, name: "§c[敵營壓制]" },
              { t: "easy_npc:humanoid", role: "sb_role_at", dx: -2, dz: -4, name: "§c[敵營反甲]" },
              { t: "easy_npc:humanoid", role: "sb_role_breacher", dx: -3, dz: -1, name: "§c[敵營破門]" }
            ]
          : [
              { t: "easy_npc:humanoid", role: "sb_role_rifleman", dx: -3, dz: -3, name: "§c[敵營步兵]" },
              { t: "minecraft:skeleton", role: "", dx: -4, dz: -2, name: "§c[敵營弓手]" },
              { t: "easy_npc:humanoid", role: "sb_role_marksman", dx: -2, dz: -4, name: "§c[敵營觀測]" }
            ];
        for (let _wi = 0; _wi < _eWant && _laneE.length < _enemyLaneCap; _wi++) {
          let _ep = _ePool[_wi % _ePool.length];
          let _em = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _ep.t, _ao.op.x + _ep.dx, _ao.oy, _ao.op.z + _ep.dz, false, _ep.name, _ao.op.lane, _sb_p, _sf);
          if (_em) {
            if (_ep.role) {
              _em.addTag("sb_tactical_ai");
              _em.addTag("sb_enemy_humanoid");
              _em.addTag(_ep.role);
              try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_em); } catch (_eTlE) {}
            }
            _laneE.push(_em);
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
      if (_wDist < 5.0 || _wDist > 36.0) continue;
      if (!_sb_lvl.isLoaded(new _PosW(_wp.x, 64, _wp.z))) continue;
      let _wpScore = (_wDist >= 10.0) ? _wDist : (_wDist + 30.0);
      if (_wpScore < _bestWpScore) {
        _bestWpScore = _wpScore;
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
          let _anyMovingF = false;
          for (let _mfi = 0; _mfi < _fCol.length; _mfi++) {
            let _fu = _fCol[_mfi];
            if (_fu && _fu.getNavigation && _fu.getNavigation() && _fu.getNavigation().isInProgress()) {
              _anyMovingF = true;
              break;
            }
          }
          if (!_anyMovingF && _fCol[0]) {
            _sb_moveLaneUnitToward(_sb_lvl, _fCol[0], _ln, _fGoal, _fSpd, _sb_tick);
          }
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
          let _anyMovingE = false;
          for (let _mei = 0; _mei < _eCol.length; _mei++) {
            let _eu = _eCol[_mei];
            if (_eu && _eu.getNavigation && _eu.getNavigation() && _eu.getNavigation().isInProgress()) {
              _anyMovingE = true;
              break;
            }
          }
          if (!_anyMovingE && _eCol[0]) {
            _sb_moveLaneUnitToward(_sb_lvl, _eCol[0], _ln, _eGoal, 1.10, _sb_tick);
          }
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
        active: true,
        tpCmd: "bastion tp core"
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
        active: Boolean(_sb_p.getBoolean("sb_citadel_alive")),
        tpCmd: ""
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
          active: (_rigLv >= 1),
          tpCmd: (_rigLv >= 1) ? ("bastion tp miner " + _f.id) : ""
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
          active: true,
          tpCmd: ""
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
        active: (_inRigLv >= 1),
        tpCmd: (_inRigLv >= 1) ? ("bastion tp miner " + _nd.id) : ""
      });
    }
    let _wfOps = _sb_buildWarfrontOutpostList(_sb_p);
    let _friendlyTpIdx = 0;
    for (let _wi = 0; _wi < _wfOps.length; _wi++) {
      let _wo = _wfOps[_wi];
      let _wy = _sb_p.contains("sb_wf_y_" + _wo.idx) ? _sb_p.getInt("sb_wf_y_" + _wo.idx) : _cy;
      let _isF = (_wo.owner === "friendly");
      if (_isF) _friendlyTpIdx++;
      let _specTag = _isF ? String(_sb_p.getString("sb_wf_spec_" + _wo.idx) || "") : "";
      let _specSuffix = _specTag === "bunker" ? " [火力]" : (_specTag === "medbay" ? " [醫護]" : (_specTag === "ae2_hub" ? " [AE2]" : (_specTag === "motor_depot" ? " [裝甲]" : "")));
      let _gLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_garrison_lv_" + _wo.idx))) : 0;
      let _rLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_resupply_lv_" + _wo.idx))) : 0;
      let _aLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_ammo_lv_" + _wo.idx))) : 0;
      let _vLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_veh_depot_lv_" + _wo.idx))) : 0;
      let _upgSuffix = (_isF && (_gLvW > 0 || _rLvW > 0 || _aLvW > 0 || _vLvW > 0))
        ? (" [駐" + _gLvW + "/補" + _rLvW + "/彈" + _aLvW + "/載" + _vLvW + "]")
        : "";
      let _lockSuffix = (_wo.truceUntil > Number(_sb_srv.tickCount)) ? " [護盾鎖定]" : "";
      _wps.push({
        origin: "warfront",
        id: _wo.id,
        x: _wo.x,
        y: _wy,
        z: _wo.z,
        name: (_isF ? ("我方前哨 " + (_wo.mainLv <= 0 ? "[Lv0廢墟] " : ("[Lv" + _wo.mainLv + "] "))) : "敵方據點 ") + _wo.code + " " + _wo.name + _specSuffix + _upgSuffix + _lockSuffix,
        symbol: _isF ? "友" : "營",
        color: _isF ? "GREEN" : "RED",
        vis: _isF ? "GLOBAL" : "WORLD_MAP_LOCAL",
        active: true,
        tpCmd: _isF ? ("bastion tp outpost " + _friendlyTpIdx) : ""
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

function _sb_resyncRoadsForEndpoint(_sb_lvl, _sb_p, _nodeKey, _newRadius, _newGateHalfW, _gateY, _sb_srvOpt) {
  if (!_sb_lvl || !_sb_p) return 0;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  if (_nodeKey === "base" && _newRadius > 0) {
    let _hw = Math.max(2, Math.min(6, Number(_newGateHalfW || 3)));
    let _cyG = _sb_p.getInt("sb_core_y");
    let _gateSpecsR = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cyG, _cz, Math.max(0, _sb_p.getInt("sb_wall_lv")), _sb_p) : [];
    for (let _gi = 0; _gi < _gateSpecsR.length; _gi++) {
      let _gR = _gateSpecsR[_gi];
      if (!_gR) continue;
      let _ux = (_gR.ux !== undefined) ? Number(_gR.ux) : ((_gR.face === "east") ? 1 : ((_gR.face === "west") ? -1 : 0));
      let _uz = (_gR.uz !== undefined) ? Number(_gR.uz) : ((_gR.face === "south") ? 1 : ((_gR.face === "north") ? -1 : 0));
      let _nx = -_uz, _nz = _ux;
      let _gyR = (_gR.gy !== undefined) ? Math.floor(Number(_gR.gy)) : _gateY;
      for (let _s = -3; _s <= 14; _s++) {
        for (let _w = -_hw; _w <= _hw; _w++) {
          let _rx = Math.round(Number(_gR.gx) + _ux * _s + _nx * _w);
          let _rz = Math.round(Number(_gR.gz) + _uz * _s + _nz * _w);
          for (let _ry = _gyR - 1; _ry <= _gyR + 5; _ry++) {
            try {
              let _bid = String(_sb_lvl.getBlock(_rx, _ry, _rz).id || "");
              if (_bid === "spikyspikes:iron_spike" || _bid === "superbwarfare:barbed_wire" || _bid === "minecraft:deepslate_brick_wall") {
                _sb_setBlockSuppressDrops(_sb_lvl, _rx, _ry, _rz, "minecraft:air", "minecraft:air");
              }
            } catch (_eClrSpk) {}
          }
        }
      }
    }
  }
  let _topo = _sb_loadWarfrontTopology(_sb_p, _sb_lvl);
  let _resetCnt = 0;
  let _edges = (_topo && Array.isArray(_topo.edges)) ? _topo.edges : [];
  let _resyncEdges = [];
  for (let _ei = 0; _ei < _edges.length; _ei++) {
    let _ed = _edges[_ei];
    let _ea = String(_ed.a || "");
    let _eb = String(_ed.b || "");
    let _ekR = String(_ed.key || "");
    let _isBaseMatch = (_nodeKey === "base") && (_ea.indexOf("base_") === 0 || _eb.indexOf("base_") === 0 || _ekR.indexOf("base_") !== -1);
    if (_ea === _nodeKey || _eb === _nodeKey || _isBaseMatch) {
      _sb_p.putInt("sb_wf_seg_cur_" + _ed.key, 0);
      try { _sb_p.remove("sb_wf_seg_y_" + _ed.key); } catch (_eRmRy) {}
      _resyncEdges.push(_ed);
      _resetCnt++;
    }
  }
  if (_nodeKey === "base") {
    _sb_p.putInt("sb_wf_base_road_wlv", Math.max(1, _sb_p.getInt("sb_wall_lv") || 1));
  }
  if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();
  if (_sb_srvOpt) {
    try {
      let _ops = _sb_buildWarfrontOutpostList(_sb_p);
      let _cy = _sb_p.getInt("sb_core_y");
      let _rx = _sb_p.getInt("sb_citadel_x");
      let _rz = _sb_p.getInt("sb_citadel_z");
      _sb_ensureWarfrontLaneSegments(_sb_srvOpt, _sb_lvl, _sb_p, _ops, _cx, _cy, _cz, _rx, _rz, null, true);
    } catch (_eResyncRun) {}
  }
  return _resetCnt;
}

function _sb_cmdWidenWarfrontRoad(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _edgeArg) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _opsW = _sb_buildWarfrontOutpostList(_sb_p);
  let _routesW = _sb_getWarfrontLaneRoutes(
    _sb_p, _opsW,
    _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"),
    _sb_p.getInt("sb_citadel_x"), _sb_p.getInt("sb_citadel_z"), _sb_lvl
  );
  let _edges = (_routesW && Array.isArray(_routesW.edges)) ? _routesW.edges : [];
  let _targetEdge = null;
  let _arg = String(_edgeArg || "").trim();
  if (_arg && _arg !== "nearest") {
    for (let _i = 0; _i < _edges.length; _i++) {
      if (_edges[_i] && _edges[_i].key === _arg) { _targetEdge = _edges[_i]; break; }
    }
  }
  if (!_targetEdge && _sb_pl) {
    let _px = Number(_sb_pl.x), _pz = Number(_sb_pl.z);
    let _bestD2 = 1e12;
    let _pointToSegD2 = function (_qx, _qz, _ax, _az, _bx, _bz) {
      let _vx = _bx - _ax, _vz = _bz - _az;
      let _len2 = _vx * _vx + _vz * _vz;
      if (_len2 <= 1e-6) return Math.pow(_qx - _ax, 2) + Math.pow(_qz - _az, 2);
      let _t = Math.max(0.0, Math.min(1.0, ((_qx - _ax) * _vx + (_qz - _az) * _vz) / _len2));
      let _pxS = _ax + _t * _vx, _pzS = _az + _t * _vz;
      return Math.pow(_qx - _pxS, 2) + Math.pow(_qz - _pzS, 2);
    };
    for (let _i = 0; _i < _edges.length; _i++) {
      let _ed = _edges[_i];
      if (!_ed || !_ed.A || !_ed.B) continue;
      let _d2 = _pointToSegD2(_px, _pz, _ed.A.x, _ed.A.z, _ed.B.x, _ed.B.z);
      if (_d2 < _bestD2) { _bestD2 = _d2; _targetEdge = _ed; }
    }
  }
  if (!_targetEdge && _edges.length > 0) _targetEdge = _edges[0];
  if (!_targetEdge) return { ok: false, error: "no_edge" };

  let _rKey = "sb_wf_road_lv_" + _targetEdge.key;
  let _curLv = _sb_p.contains(_rKey) ? Math.max(1, Math.min(3, _sb_p.getInt(_rKey))) : 1;
  if (!_arg) {
    let _wLbl = (_curLv >= 3) ? "9格重坦大道" : ((_curLv === 2) ? "7格裝甲公路" : "5格戰術道路");
    let _mInfo = "§b[戰線道路] §f最近路段 §e" + _targetEdge.key + "§f 目前為 §aLv" + _curLv + "/3 (" + _wLbl + ")§f；點擊鐵槌輪盤「道路拓寬」或輸入 §e/bastion road widen §f即可立即拓寬！";
    if (_sb_pl) _sb_pl.tell(_mInfo); else _sb_srv.tell(_mInfo);
    return { ok: true, edgeKey: _targetEdge.key, level: _curLv, message: _mInfo };
  }
  if (_curLv >= 3) {
    let _mMax = "§a[戰線道路] §f路段 §e" + _targetEdge.key + "§f 已達最高 §eLv3/3 (9格重坦大道)§f！";
    if (_sb_pl) _sb_pl.tell(_mMax);
    return { ok: false, error: "already_max", level: _curLv, message: _mMax };
  }
  let _cost = (_curLv === 1) ? 40 : 80;
  if (_sb_pl) {
    let _Br = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    if (_Br && !_Br.chargePlayerCopper(_sb_pl, _cost)) {
      let _mNoC = "§c[信用幣不足] §f拓寬路段 §e" + _targetEdge.key + "§f 至 Lv" + (_curLv + 1) + " 需 §6" + _cost + " 銅幣§f！";
      _sb_pl.tell(_mNoC);
      return { ok: false, error: "insufficient_copper", message: _mNoC };
    }
    try { if (_VE) _VE.sendHudSync(_sb_pl); } catch (_eHsW) {}
  }
  let _nextLv = _curLv + 1;
  _sb_p.putInt(_rKey, _nextLv);
  _sb_p.putInt("sb_wf_road_hp_" + _targetEdge.key, 100);
  _sb_p.putBoolean("sb_wf_road_severed_" + _targetEdge.key, false);
  _sb_p.putInt("sb_wf_seg_cur_" + _targetEdge.key, 0);
  if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();
  try {
    _sb_ensureWarfrontLaneSegments(
      _sb_srv, _sb_lvl, _sb_p, _opsW,
      _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"),
      _sb_p.getInt("sb_citadel_x"), _sb_p.getInt("sb_citadel_z"),
      _sb_pl, true
    );
  } catch (_eWidenNow) {}
  let _wTxt = (_nextLv === 3) ? "9 格重坦大道" : "7 格裝甲公路";
  let _mOk = "§a§l[戰線道路拓寬 Lv" + _nextLv + "/3] §f路段 §e" + _targetEdge.key + "§f 已立即啟動施工拓寬為【" + _wTxt + "】！";
  _sb_srv.tell(_mOk);
  return { ok: true, edgeKey: _targetEdge.key, level: _nextLv, message: _mOk };
}

function _sb_upgradeOutpostMain(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_opIdxOverride, _sb_payMode, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  let _op = null;
  if (_sb_opIdxOverride !== undefined && _sb_opIdxOverride !== null && Number(_sb_opIdxOverride) >= 0) {
    let _wIdx = Number(_sb_opIdxOverride);
    for (let _i = 0; _i < _ops.length; _i++) {
      if (_ops[_i].idx === _wIdx) { _op = _ops[_i]; break; }
    }
  }
  if (!_op && _sb_pl) {
    let _px = Number(_sb_pl.x), _pz = Number(_sb_pl.z), _bestD2 = 34 * 34;
    for (let _i = 0; _i < _ops.length; _i++) {
      let _c = _ops[_i];
      if (_c.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _c.idx)) continue;
      let _d2 = Math.pow(_px - _c.x, 2) + Math.pow(_pz - _c.z, 2);
      if (_d2 <= _bestD2) { _bestD2 = _d2; _op = _c; }
    }
  }
  if (!_op || _op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
    let _mNo = "§e[哨站擴建] §f請靠近任一已奪取的我方哨站（34m 內）後再升級主堡！";
    if (_sb_pl) _sb_pl.tell(_mNo);
    return { ok: false, error: "not_at_friendly_outpost", message: _mNo };
  }
  let _curLv = _sb_p.contains("sb_wf_main_lv_" + _op.idx) ? Math.max(0, Math.min(4, _sb_p.getInt("sb_wf_main_lv_" + _op.idx))) : 0;
  if (_curLv >= 4) {
    let _mMax = "§a[哨站擴建] §f「" + _op.code + " " + _op.name + "」已達最高 §eLv4/4 (前線要塞)§f！";
    if (_sb_pl) _sb_pl.tell(_mMax);
    return { ok: false, error: "already_max", level: 4, message: _mMax };
  }
  let _nextLv = _curLv + 1;
  let _wallLv = Math.max(1, _sb_p.getInt("sb_wall_lv") || 1);
  if (!_sb_force && _nextLv === 3 && _wallLv < 3) {
    let _mG3 = "§c[門檻不足] §f哨站升級至 §eLv3 (重裝複合據點)§f 需主基地達到 §bT3 (Lv3 圍牆)§f！";
    if (_sb_pl) _sb_pl.tell(_mG3);
    return { ok: false, error: "base_tier_required", required: 3, message: _mG3 };
  }
  if (!_sb_force && _nextLv === 4 && _wallLv < 4) {
    let _mG4 = "§c[門檻不足] §f哨站升級至 §eLv4 (前線要塞)§f 需主基地達到 §bT4 (Lv4 圍牆)§f！";
    if (_sb_pl) _sb_pl.tell(_mG4);
    return { ok: false, error: "base_tier_required", required: 4, message: _mG4 };
  }
  let _histMax = _sb_p.contains("sb_wf_max_lv_" + _op.idx) ? _sb_p.getInt("sb_wf_max_lv_" + _op.idx) : 0;
  let _discount = (_nextLv <= _histMax) ? 0.5 : 1.0;
  let _specs = [
    null,
    { cash: 40, cashRes: 20, m1: "starfall_bastion:refined_alloy_ingot", c1: 4, m2: "minecraft:deepslate_bricks", c2: 24, desc: "Lv1 通用野戰前哨（解鎖附屬設施）" },
    { cash: 80, cashRes: 40, m1: "starfall_bastion:refined_alloy_ingot", c1: 8, m2: "minecraft:deepslate_bricks", c2: 32, desc: "Lv2 強化戰術堡壘（附屬建築變體分化＋雙子設施上限）" },
    { cash: 140, cashRes: 70, m1: "starfall_bastion:refined_alloy_ingot", c1: 12, m2: "minecraft:deepslate_bricks", c2: 48, desc: "Lv3 重裝複合據點（雙附屬建築＋雙CBC砲塔＋滿級子設施上限）" },
    { cash: 220, cashRes: 110, m1: "starfall_bastion:refined_alloy_ingot", c1: 20, m2: "minecraft:obsidian", c2: 8, desc: "Lv4 前線要塞（三座附屬建築＋9格重坦閘口）" }
  ];
  let _sp = _specs[_nextLv];
  let _mode = (String(_sb_payMode || "cash").toLowerCase() === "res") ? "res" : "cash";
  if (!_sb_force) {
    if (!_sb_pl) return { ok: false, error: "player_required" };
    let _copperCost = Math.max(10, Math.round((_mode === "res" ? _sp.cashRes : _sp.cash) * _discount));
    if (_mode === "res") {
      let _need1 = Math.max(4, Math.ceil(_sp.c1 * _discount));
      let _need2 = Math.max(4, Math.ceil(_sp.c2 * _discount));
      if (_sb_countPlayerInvItem(_sb_pl, _sp.m1) < _need1 || _sb_countPlayerInvItem(_sb_pl, _sp.m2) < _need2) {
        let _mRes = "§c[物資不足] §f雙軌建材升級需 §e" + _copperCost + " 銅幣 ＋ " + _need1 + "×" + _sp.m1 + " ＋ " + _need2 + "×" + _sp.m2 + "§f！";
        _sb_pl.tell(_mRes);
        return { ok: false, error: "insufficient_materials", message: _mRes };
      }
      _sb_consumePlayerInvItem(_sb_pl, _sp.m1, _need1);
      _sb_consumePlayerInvItem(_sb_pl, _sp.m2, _need2);
    }
    let _BrU = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    let _VEu = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    if (_BrU && !_BrU.chargePlayerCopper(_sb_pl, _copperCost)) {
      let _mCu = "§c[信用幣不足] §f哨站升級至 Lv" + _nextLv + " 需 §6" + _copperCost + " 銅幣§f" + (_discount < 1 ? " §a(歷史重建5折)" : "") + "！";
      _sb_pl.tell(_mCu);
      return { ok: false, error: "insufficient_copper", message: _mCu };
    }
    try { if (_VEu) _VEu.sendHudSync(_sb_pl); } catch (_eHsOm) {}
  }

  _sb_p.putInt("sb_wf_main_lv_" + _op.idx, _nextLv);
  if (_nextLv > _histMax) _sb_p.putInt("sb_wf_max_lv_" + _op.idx, _nextLv);
  if (_nextLv >= 2) _sb_p.putBoolean("sb_wf_fortified_" + _op.idx, true);
  _op.mainLv = _nextLv;
  let _oy = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _op, true);
  let _newR = _sb_getOutpostFootprintRadius(_sb_p, _op);
  let _newHalfGate = (_nextLv >= 4) ? 4 : ((_nextLv >= 2) ? 3 : 2);
  _sb_resyncRoadsForEndpoint(_sb_lvl, _sb_p, "op_" + _op.idx, _newR, _newHalfGate, _oy || _sb_p.getInt("sb_core_y"), _sb_srv);
  _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _op.x + " " + (_oy || 70) + " " + _op.z + " 1.0 1.05");
  let _mOk = "§b§l[哨站擴建 Lv" + _nextLv + "/4] §f據點「§e" + _op.code + " " + _op.name + "§f」已擴建完成 — " + _sp.desc + "！" + (_discount < 1 ? " §a(已套用50%戰後重建折抵)" : "");
  _sb_srv.tell(_mOk);
  return { ok: true, idx: _op.idx, level: _nextLv, discount: _discount < 1, message: _mOk };
}

function _sb_chooseOutpostBranch(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_opIdxOverride, _sb_branch) {
  let _br = String(_sb_branch || "").trim().toLowerCase();
  if (_br !== "bunker" && _br !== "medbay" && _br !== "ae2_hub" && _br !== "motor_depot") {
    if (_sb_pl) _sb_pl.tell("§c用法：/bastion outpost branch <bunker|medbay|ae2_hub|motor_depot>");
    return { ok: false, error: "invalid_branch" };
  }
  if (typeof _sb_applyOutpostSpec === "function") {
    return _sb_applyOutpostSpec(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _br, _sb_opIdxOverride, false);
  }
  return { ok: false, error: "spec_handler_missing" };
}



function _sb_hasUnobstructedCoreLos(_sb_lvl, _pl, _ox, _oy, _oz) {
  if (!_sb_lvl || !_pl) return false;
  try {
    let _Vec3 = _sb_cls("net.minecraft.world.phys.Vec3");
    let _ClipCtx = _sb_cls("net.minecraft.world.level.ClipContext");
    let _BlockMode = _sb_cls("net.minecraft.world.level.ClipContext$Block");
    let _FluidMode = _sb_cls("net.minecraft.world.level.ClipContext$Fluid");
    let _HitType = _sb_cls("net.minecraft.world.phys.HitResult$Type");
    let _eye = new _Vec3(Number(_pl.x), Number(_pl.y) + 1.5, Number(_pl.z));
    let _core = new _Vec3(_ox + 0.5, _oy + 1.2, _oz + 0.5);
    let _res = _sb_lvl.clip(new _ClipCtx(_eye, _core, _BlockMode.COLLIDER, _FluidMode.NONE, _pl));
    if (!_res || _res.getType() === _HitType.MISS) return true;
    let _hp = _res.getBlockPos();
    if (_hp && Math.abs(_hp.getX() - _ox) <= 1 && Math.abs(_hp.getZ() - _oz) <= 1) return true;
    return false;
  } catch (_eLos) {
    return true;
  }
}

function _sb_applyOutpostCreepGradient(_sb_lvl, _sb_p, _sb_op, _oy, _rad, _isEnemy) {
  if (!_sb_lvl || !_sb_p || !_sb_op) return;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _rz = _sb_p.getInt("sb_citadel_z");
  let _citDist = Math.max(1000, Math.hypot(_rx - _cx, _rz - _cz));
  let _opDist = Math.hypot(_sb_op.x - _cx, _sb_op.z - _cz);
  // Distance gradient t in [0.2 -> 1.0]
  let _t = Math.max(0.2, Math.min(1.0, _opDist / _citDist));
  let _scanR = Math.min(24, Math.max(12, Number(_rad || 14) + 6));
  let _n = _sb_nat();
  let _mp = new _n.MBP();

  for (let _dx = -_scanR; _dx <= _scanR; _dx += 2) {
    for (let _dz = -_scanR; _dz <= _scanR; _dz += 2) {
      let _d = Math.hypot(_dx, _dz);
      if (_d < 3.0 || _d > _scanR) continue;
      let _wx = _sb_op.x + _dx;
      let _wz = _sb_op.z + _dz;
      _mp.set(_wx, _oy - 1, _wz);
      let _curId = String(_n.Reg.BLOCK.getKey(_sb_lvl.getBlockState(_mp).getBlock()).toString());
      if (_isEnemy) {
        let _hash = Math.abs((_wx * 73856093) ^ (_wz * 19349663)) % 100;
        let _thresh = Math.round(_t * 82);
        if (_hash < _thresh && _curId !== "minecraft:air" && _curId !== "minecraft:gray_concrete") {
          let _creepBlk = (_t >= 0.72 && _hash % 3 === 0)
            ? "minecraft:crying_obsidian"
            : ((_t >= 0.45 && _hash % 2 === 0) ? "minecraft:crimson_nylium" : "minecraft:sculk");
          _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 1, _wz, _creepBlk, "minecraft:nether_bricks");
        }
      } else {
        // Purification on friendly capture: clear sculk/creep back to clean concrete/deepslate/grass
        if (_curId === "minecraft:sculk" || _curId === "minecraft:crimson_nylium" || _curId === "minecraft:crying_obsidian" || _curId === "minecraft:nether_bricks" || _curId === "minecraft:netherrack") {
          _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 1, _wz, _d <= (_rad - 1) ? "minecraft:polished_deepslate" : "minecraft:grass_block", "minecraft:stone_bricks");
        }
        _mp.set(_wx, _oy, _wz);
        let _topId = String(_n.Reg.BLOCK.getKey(_sb_lvl.getBlockState(_mp).getBlock()).toString());
        if (_topId === "minecraft:sculk_vein" || _topId === "minecraft:crimson_roots") {
          _sb_lvl.setBlock(_mp, _n.AIR, 50);
        }
      }
    }
  }
  _sb_p.putDouble("sb_wf_creep_grad_" + _sb_op.idx, _t);
}

function _sb_ensureFlankPois(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz, _rx, _rz) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _ang = Math.atan2(_rz - _cz, _rx - _cx);
  let _perpA = _ang + Math.PI * 0.5;
  let _perpB = _ang - Math.PI * 0.5;
  let _specs = [
    { key: "crashed_dropship", tpl: "archetypes/crashed_dropship_poi", name: "墜毀運輸機殘骸 [側翼POI]", rMid: 380, lat: 180, side: 1, guards: 4 },
    { key: "subterranean_radar_lab", tpl: "archetypes/subterranean_radar_lab_poi", name: "地下雷達實驗室 [側翼POI]", rMid: 580, lat: 180, side: -1, guards: 5 },
    { key: "apex_bio_hive_crater", tpl: "archetypes/apex_bio_hive_crater_poi", name: "高階異變生物巢坑 [側翼POI]", rMid: 780, lat: 180, side: 1, guards: 6 }
  ];
  let _Comp = _sb_cls("net.minecraft.network.chat.Component");
  for (let _i = 0; _i < _specs.length; _i++) {
    let _sp = _specs[_i];
    if (_sb_p.getBoolean("sb_flank_poi_built_" + _sp.key)) continue;
    let _pAng = (_sp.side > 0) ? _perpA : _perpB;
    let _px = Math.round(_cx + Math.cos(_ang) * _sp.rMid + Math.cos(_pAng) * _sp.lat);
    let _pz = Math.round(_cz + Math.sin(_ang) * _sp.rMid + Math.sin(_pAng) * _sp.lat);
    if (!_sb_isOutpostFootprintLoaded(_sb_lvl, _px, _pz, 18)) continue;
    let _py = _sb_findSurfaceY(_sb_lvl, _px, _pz);
    if (_py < 60) _py = 64;
    if (typeof _sb_placeArchTemplate === "function") {
      let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_sp.tpl] : null;
      let _hx = (_man && Array.isArray(_man.size)) ? Math.floor(Number(_man.size[0]) / 2) : 14;
      let _hz = (_man && Array.isArray(_man.size)) ? Math.floor(Number(_man.size[2]) / 2) : 14;
      let _yOff = (_man && _man.surface_y_offset) ? Number(_man.surface_y_offset) : 1;
      _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _sp.tpl, _px - _hx, _py - _yOff, _pz - _hz, "none", "flank_poi_" + _sp.key, false);
    }
    for (let _gi = 0; _gi < _sp.guards; _gi++) {
      let _gx = _px + ((_gi % 3) - 1) * 4;
      let _gz = _pz + Math.floor(_gi / 3) * 4;
      let _g = _sb_lvl.createEntity("easy_npc:humanoid");
      if (_g) {
        _g.setPosition(_gx + 0.5, _py + 1.0, _gz + 0.5);
        _g.addTag("sb_lane_enemy");
        _g.addTag("sb_tactical_ai");
        _g.addTag("sb_enemy_humanoid");
        _g.addTag((_gi % 2 === 0) ? "sb_role_heavy" : "sb_role_rifleman");
        _g.setCustomName(_Comp.literal("§c[側翼特種守軍]"));
        _g.setCustomNameVisible(true);
        _g.spawn();
        try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_g); } catch (_eTlP) {}
      }
    }
    _sb_p.putBoolean("sb_flank_poi_built_" + _sp.key, true);
    _sb_p.putInt("sb_flank_poi_x_" + _sp.key, _px);
    _sb_p.putInt("sb_flank_poi_y_" + _sp.key, _py);
    _sb_p.putInt("sb_flank_poi_z_" + _sp.key, _pz);
    _sb_srv.tell("§d[戰線側翼偵察] §f在戰線 180m 側翼發現「§e" + _sp.name + "§f」(" + _px + ", " + _py + ", " + _pz + ")！");
  }
}

function _sb_tickEnemyAaNetAndRoadArtillery(_sb_srv, _sb_lvl, _sb_p, _ops, _rx, _rz, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _pls = _sb_srv.players;
  if (!_pls || _pls.size() === 0) return;

  // 1. Enemy AA Net (240m vs Lv4+ airborne helis/aircraft)
  if (_sb_tick % 30 === 0) {
    let _aaSources = [{ x: _rx, z: _rz, name: "敵軍主堡防空網" }];
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      let _op = _ops[_oi];
      if (_op.owner === "enemy" && Number(_op.tier || 1) >= 3) {
        _aaSources.push({ x: _op.x, z: _op.z, name: _op.code + " 防空砲位" });
      }
    }
    for (let _pi = 0; _pi < _pls.size(); _pi++) {
      let _pl = _pls.get(_pi);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _veh = _pl.getVehicle();
      if (!_veh || String(_veh.type || "").indexOf("superbwarfare:") !== 0) continue;
      let _surfY = _sb_findSurfaceY(_sb_lvl, Math.floor(Number(_veh.x)), Math.floor(Number(_veh.z)));
      if (Number(_veh.y) < _surfY + 6.0) continue; // Only engage airborne craft
      for (let _si = 0; _si < _aaSources.length; _si++) {
        let _src = _aaSources[_si];
        let _d = Math.hypot(Number(_veh.x) - _src.x, Number(_veh.z) - _src.z);
        if (_d <= 240.0) {
          _veh.hurt(_sb_lvl.damageSources().generic(), 14.0);
          _sb_srv.runCommandSilent("particle minecraft:explosion " + Number(_veh.x).toFixed(1) + " " + Number(_veh.y).toFixed(1) + " " + Number(_veh.z).toFixed(1) + " 0.8 0.8 0.8 0.05 4 force");
          _sb_srv.runCommandSilent("playsound minecraft:entity.firework_rocket.blast hostile @a " + Math.floor(Number(_veh.x)) + " " + Math.floor(Number(_veh.y)) + " " + Math.floor(Number(_veh.z)) + " 1.1 0.8");
          _pl.tell("§4[敵軍 240m 防空網警告] §c" + _src.name + " 正在鎖定你的飛行載具！請降低高度或先壓制敵方據點！");
          break;
        }
      }
    }
  }

  // 2. Enemy Artillery Damage to Lv2/Lv3 Roads (persisting sb_wf_road_hp_<key> / severed)
  let _lastM = _sb_p.getInt("sb_last_enemy_mortar_tick");
  if (_lastM > 0 && Math.abs(_sb_tick - _lastM) <= 4) {
    _sb_p.putInt("sb_last_enemy_mortar_tick", 0);
    let _mx = _sb_p.getInt("sb_last_enemy_mortar_x");
    let _mz = _sb_p.getInt("sb_last_enemy_mortar_z");
    let _topo = _sb_loadWarfrontTopology(_sb_p, null);
    if (_topo && Array.isArray(_topo.edges)) {
      for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
        let _ed = _topo.edges[_ei];
        let _meta = _sb_hydrateWarfrontRoadMeta(_sb_p, _ed.key);
        if (_meta.lv < 2 || _meta.severed) continue;
        let _geom = _sb_computeBezierRoadGeometry(_topo, _ed, _sb_p);
        if (!_geom) continue;
        let _dMid = Math.hypot(_mx - _geom.midX, _mz - _geom.midZ);
        if (_dMid <= 48.0) {
          let _newHp = Math.max(0, _meta.hp - 35);
          _meta.hp = _newHp;
          _sb_p.putInt("sb_wf_road_hp_" + _ed.key, _newHp);
          if (_newHp === 0) {
            _meta.severed = true;
            _sb_p.putBoolean("sb_wf_road_severed_" + _ed.key, true);
            _sb_srv.tell("§4[補給幹線重創] §c敵軍砲擊已炸毀戰線道路 §e" + _ed.key + "§c（切斷補給線），請派工兵或使用修復鐵槌搶修！");
          } else {
            _sb_srv.tell("§e[戰線道路受損] §f敵軍砲擊命中道路 §e" + _ed.key + "§f（剩餘耐久 §c" + _newHp + "%§f）！");
          }
          break;
        }
      }
    }
  }
}

function _sb_buildPlayerRoadStrip(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _lengthOpt, _widthTierOpt) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _len = Math.max(8, Math.min(256, Math.round(Number(_lengthOpt || 48))));
  let _wTier = Math.max(1, Math.min(3, Math.round(Number(_widthTierOpt || 2))));
  let _hw = (_wTier >= 3) ? 4.35 : ((_wTier === 2) ? 3.35 : 2.35);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _opsStrip = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];

  let _x0 = _cx, _y0 = _cy, _z0 = _cz + 28;
  let _ux = 0, _uz = 1;
  if (_sb_pl) {
    _x0 = Math.floor(Number(_sb_pl.x));
    _y0 = Math.floor(Number(_sb_pl.y));
    _z0 = Math.floor(Number(_sb_pl.z));
    let _yawRad = (Number(_sb_pl.yRot || 0) * Math.PI) / 180.0;
    _ux = -Math.sin(_yawRad);
    _uz = Math.cos(_yawRad);
    let _uLen = Math.hypot(_ux, _uz);
    if (_uLen < 1e-4) { _ux = 0; _uz = 1; } else { _ux /= _uLen; _uz /= _uLen; }
  }
  let _x1 = Math.round(_x0 + _ux * _len);
  let _z1 = Math.round(_z0 + _uz * _len);
  let _endProf = _sb_sampleTerrainProfile(_sb_lvl, _x1, _z1);
  let _y1 = (_endProf && !_endProf.isWater && isFinite(Number(_endProf.groundY))) ? Math.round(Number(_endProf.groundY)) : _y0;
  _y1 = Math.max(_y0 - _len, Math.min(_y0 + _len, _y1));

  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _samples = [];
  for (let _s = 0; _s <= _len; _s++) {
    let _fx = _x0 + _ux * _s;
    let _fz = _z0 + _uz * _s;
    _samples.push({ x: _fx, z: _fz, rx: Math.round(_fx), rz: Math.round(_fz), nx: -_uz, nz: _ux });
  }
  let _geomP = { key: "player_strip", samples: _samples, midX: (_x0 + _x1) * 0.5, midZ: (_z0 + _z1) * 0.5 };
  let _elev = _sb_computeSlopeLimitedDeckProfile(_sb_lvl, _geomP, _y0, _y1, true);
  let _wallR = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(Math.max(0, _sb_p.getInt("sb_wall_lv"))) : 24;
  let _polyP = (typeof _sb_getBasePolyProfile === "function") ? _sb_getBasePolyProfile(_sb_p, _wallR) : null;
  let _scan = Math.ceil(_hw + 1.0);
  let _curbStart = _hw - 0.65;
  let _builtCols = 0;

  let _prevY = _y0;
  for (let _s = 0; _s <= _len; _s++) {
    let _sm = _samples[_s];
    let _deckY = _elev.deck[_s];
    if (_s > 0) _deckY = Math.max(_prevY - 1, Math.min(_prevY + 1, _deckY));
    let _stepDn = (_s > 0 && _deckY < _prevY);
    let _stepUp = (_s > 0 && _deckY > _prevY);
    for (let _ox = -_scan; _ox <= _scan; _ox++) {
      for (let _oz = -_scan; _oz <= _scan; _oz++) {
        let _wx = _sm.rx + _ox;
        let _wz = _sm.rz + _oz;
        let _d = Math.hypot(_wx - _sm.x, _wz - _sm.z);
        if (_d > _hw) continue;
        if (_polyP && typeof _sb_isInsideBasePoly === "function" && _sb_isInsideBasePoly(_wx - _cx, _wz - _cz, _polyP)) continue;
        if (typeof _sb_isProtectedInfraCoord === "function" && _sb_isProtectedInfraCoord(_sb_p, _wx, _wz, _opsStrip)) continue;
        let _isCurb = (_d >= _curbStart);
        let _isCenter = (_d <= 0.75 && (_s % 4 === 0));
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _deckY, _wz, _isCurb);
        _sb_setBlockSuppressDrops(_sb_lvl, _wx, _deckY - 1, _wz, _isCurb ? "minecraft:polished_deepslate" : (_isCenter ? "factory_blocks:hazard" : "minecraft:gray_concrete"), "minecraft:polished_deepslate");
        if (_stepDn) {
          try { _sb_lvl.getBlock(_wx, _deckY, _wz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_ePs1) {}
          _sb_clearColumnAir(_sb_lvl, _wx, _wz, _deckY + 1, _deckY + 5, _mp);
        } else {
          _sb_clearColumnAir(_sb_lvl, _wx, _wz, _deckY, _deckY + 5, _mp);
        }
      }
    }
    if (_stepUp && _s > 0) {
      let _smP = _samples[_s - 1];
      for (let _ox2 = -_scan; _ox2 <= _scan; _ox2++) {
        for (let _oz2 = -_scan; _oz2 <= _scan; _oz2++) {
          let _wx2 = _smP.rx + _ox2;
          let _wz2 = _smP.rz + _oz2;
          if (Math.hypot(_wx2 - _smP.x, _wz2 - _smP.z) <= _hw) {
            if (_polyP && typeof _sb_isInsideBasePoly === "function" && _sb_isInsideBasePoly(_wx2 - _cx, _wz2 - _cz, _polyP)) continue;
            if (typeof _sb_isProtectedInfraCoord === "function" && _sb_isProtectedInfraCoord(_sb_p, _wx2, _wz2, _opsStrip)) continue;
            try { _sb_lvl.getBlock(_wx2, _prevY, _wz2).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_ePs2) {}
          }
        }
      }
    }
    _prevY = _deckY;
    _builtCols++;
  }
  let _msgOk = "§a§l[戰術工兵鋪路] §f已沿地形順接鋪設 §e" + _builtCols + "m §f連貫緩坡戰術道路（階差≤1m・5m 淨空）！";
  if (_sb_pl) _sb_pl.tell(_msgOk); else _sb_srv.tell(_msgOk);
  return { ok: true, length: _builtCols, endX: _x1, endY: _prevY, endZ: _z1, message: _msgOk };
}
