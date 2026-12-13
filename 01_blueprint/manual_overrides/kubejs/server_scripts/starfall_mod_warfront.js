// Starfall Bastion Module: Warfront Outposts, Capture Mechanics, Military Bridges & Lane Units
// Loaded alphabetically after starfall_bastion_core.js.

var _SB_WARFRONT_DIAG = false;
function _sb_wfDiagEnabled(_sb_srv) {
  if (_SB_WARFRONT_DIAG || globalThis._SB_WARFRONT_DIAG === true) return true;
  try {
    if (_sb_srv && _sb_srv.persistentData && _sb_srv.persistentData.getBoolean("sb_diag_warfront")) return true;
  } catch (_eWd) {}
  return false;
}
globalThis._sb_setWarfrontDiag = function (_sb_srv, _enabled) {
  let _on = Boolean(_enabled);
  _SB_WARFRONT_DIAG = _on;
  globalThis._SB_WARFRONT_DIAG = _on;
  try {
    if (_sb_srv && _sb_srv.persistentData) _sb_srv.persistentData.putBoolean("sb_diag_warfront", _on);
  } catch (_eWdSet) {}
  return _on;
};
function _sb_wfDiagLog(_sb_srv, _msg) {
  if (!_sb_wfDiagEnabled(_sb_srv)) return;
  try { console.info("[WarfrontDiag] " + String(_msg || "")); } catch (_eWdl) {}
}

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
var _sb_wfStoreTopoCache = { epoch: -1, rawLen: -1, topo: null };

var _SB_WF_STORE_CLS_CACHE = null;
var _SB_WF_NOISE_CLS_CACHE = null;
var _SB_WF_COL_MEMO = {};
var _SB_WF_COL_MEMO_SIZE = 0;
var _SB_WF_COL_MEMO_KEY = "";

function _sb_wfStore() {
  if (_SB_WF_STORE_CLS_CACHE) return _SB_WF_STORE_CLS_CACHE;
  try {
    _SB_WF_STORE_CLS_CACHE = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    return _SB_WF_STORE_CLS_CACHE;
  } catch (_eSt) {
    return null;
  }
}

function _sb_wfNoise() {
  if (_SB_WF_NOISE_CLS_CACHE) return _SB_WF_NOISE_CLS_CACHE;
  try {
    _SB_WF_NOISE_CLS_CACHE = _sb_cls("com.starfall.bridge.StarfallNoiseScanner");
    return _SB_WF_NOISE_CLS_CACHE;
  } catch (_eNs) {
    return null;
  }
}

function _sb_wfSampleColumnNoise(_lvl, _x, _z, _memo, _shiftOpt, _worldKeyOpt, _nsOpt, _hasSampleColOpt) {
  let _ix = Math.round(Number(_x || 0));
  let _iz = Math.round(Number(_z || 0));
  let _sh = (_shiftOpt !== undefined) ? Number(_shiftOpt) : 2;
  let _mk = _memo ? (((_ix >> _sh) + 100000) * 200000 + ((_iz >> _sh) + 100000)) : 0;
  if (_memo && _memo[_mk]) return _memo[_mk];
  let _worldKey = _worldKeyOpt || "";
  let _exKey = 0;
  if (!_worldKey && _lvl && typeof _lvl.getSeed === "function" && typeof _lvl.dimension === "function") {
    try {
      _worldKey = String(_lvl.getSeed()) + "|" + String(_lvl.dimension().location().toString());
    } catch (_eWk) { _worldKey = ""; }
  }
  if (_worldKey) {
    if (_worldKey !== _SB_WF_COL_MEMO_KEY || _SB_WF_COL_MEMO_SIZE >= 131072) {
      _SB_WF_COL_MEMO = {};
      _SB_WF_COL_MEMO_SIZE = 0;
      _SB_WF_COL_MEMO_KEY = _worldKey;
    }
    _exKey = (_ix + 100000) * 200000 + (_iz + 100000);
    let _hitW = _SB_WF_COL_MEMO[_exKey];
    if (_hitW) {
      if (_memo) _memo[_mk] = _hitW;
      return _hitW;
    }
  }
  let _ns = (_nsOpt !== undefined) ? _nsOpt : _sb_wfNoise();
  let _hasSc = (_hasSampleColOpt !== undefined) ? _hasSampleColOpt : Boolean(_ns && typeof _ns.sampleColumn === "function");
  let _res = null;
  if (_ns && _lvl) {
    try {
      if (_hasSc) {
        let _cs = _ns.sampleColumn(_lvl, _ix, _iz);
        if (_cs) {
          let _ofY = Number(_cs.oceanFloorY());
          _res = {
            oceanFloorY: _ofY,
            worldSurfaceY: Number(_cs.worldSurfaceY()),
            surfaceKind: Number(_cs.surfaceKind()),
            waterTopY: Number(_cs.waterTopY()),
            seaLevel: Number(_cs.seaLevel())
          };
        }
      } else {
        let _raw = String(_ns.sampleColumnJson(_lvl, _ix, _iz) || "{}");
        let _obj = JSON.parse(_raw);
        if (_obj && _obj.oceanFloorY !== undefined) {
          _res = {
            oceanFloorY: Number(_obj.oceanFloorY),
            worldSurfaceY: Number(_obj.worldSurfaceY),
            surfaceKind: Number(_obj.surfaceKind || 0),
            waterTopY: Number(_obj.waterTopY !== undefined ? _obj.waterTopY : _obj.oceanFloorY),
            seaLevel: Number(_obj.seaLevel || 63)
          };
        }
      }
    } catch (_eSc) {}
  }
  if (!_res) {
    _res = { oceanFloorY: 64, worldSurfaceY: 64, surfaceKind: 0, waterTopY: -999, seaLevel: 63 };
  }
  if (_worldKey && _exKey) {
    _SB_WF_COL_MEMO[_exKey] = _res;
    _SB_WF_COL_MEMO_SIZE++;
  }
  if (_memo) _memo[_mk] = _res;
  return _res;
}

function _sb_wfGetCachedTopo() {
  let _st = _sb_wfStore();
  if (!_st) return _sb_wfStoreTopoCache.topo || null;
  try {
    let _ep = Number(_st.getCampaignEpoch() || 0);
    if (_sb_wfStoreTopoCache.topo && _sb_wfStoreTopoCache.epoch === _ep) {
      return _sb_wfStoreTopoCache.topo;
    }
    let _raw = String(_st.getTopologyJson() || "");
    if (_raw && _raw.charAt(0) === "{") {
      let _parsed = JSON.parse(_raw);
      if (_parsed && typeof _parsed === "object") {
        _sb_wfStoreTopoCache = { epoch: _ep, rawLen: _raw.length, topo: _parsed };
        return _parsed;
      }
    }
  } catch (_eGt) {}
  return null;
}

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
  if (_tok === "base_north" || _tok === "N") _dirWant = "north";
  else if (_tok === "base_east" || _tok === "E") _dirWant = "east";
  else if (_tok === "base_south" || _tok === "S") _dirWant = "south";
  else if (_tok === "base_west" || _tok === "W") _dirWant = "west";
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
  let _fbOff = { base_east: [_r + 6, 0], base_south: [0, _r + 6], base_north: [0, -(_r + 6)], base_west: [-(_r + 6), 0] };
  let _fo = _fbOff[_tok] || [_r + 6, 0];
  let _fx = _cx + _fo[0], _fz = _cz + _fo[1];
  let _fy = (_lvlOpt && typeof _sb_findCausewayEndSurfaceY === "function") ? _sb_findCausewayEndSurfaceY(_lvlOpt, _fx, _fz, _cy) : _cy;
  return { x: _fx, z: _fz, yHint: _fy, dir: _dirWant };
}

function _sb_initWarfrontTopology(_sb_p, _sb_lvlOpt) {
  if (!_sb_p) return null;
  let _existing = _sb_wfGetCachedTopo();
  if (_existing && Array.isArray(_existing.nodes) && _existing.nodes.length >= 14) {
    return _existing;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.contains("sb_core_y") ? _sb_p.getInt("sb_core_y") : 64;
  let _cz = _sb_p.getInt("sb_core_z");
  let _rx = _sb_p.contains("sb_citadel_x") ? _sb_p.getInt("sb_citadel_x") : (_cx + 1000);
  let _rz = _sb_p.contains("sb_citadel_z") ? _sb_p.getInt("sb_citadel_z") : (_cz + 400);
  let _ry = _sb_p.contains("sb_citadel_y") ? _sb_p.getInt("sb_citadel_y") : _cy;
  let _testSeed = _sb_p.contains("sb_test_topo_seed") ? (_sb_p.getInt("sb_test_topo_seed") | 0) : 0;
  let _seed = (_testSeed !== 0) ? _testSeed : (_sb_p.contains("sb_wf_seed") ? (_sb_p.getInt("sb_wf_seed") | 0) : 0);
  if (_seed === 0) {
    _sb_wfTopologyGenCounter++;
    _seed = ((_cx * 73856093) ^ (_cz * 19349663) ^ (_sb_wfTopologyGenCounter * 0x45d9f3b)) | 0;
    if (_seed === 0) _seed = 133742;
  }
  let _st = _sb_wfStore();
  let _scale = _st ? String(_st.getScale() || "standard") : "standard";
  let _hqMode = _st ? String(_st.getHqMode() || "plains") : "plains";
  let _wallLv = Math.max(0, Number(_sb_p.getInt("sb_wall_lv") || 0));
  let _hqObj = { x: _cx, y: _cy, z: _cz, mode: _hqMode, wall_lv: _wallLv };
  let _citObj = { x: _rx, y: _ry, z: _rz, radius: 38 };
  return _sb_wfPlanPreviewTopology(null, _sb_lvlOpt, _hqObj, _citObj, _scale, _seed, _sb_p);
}

var _sb_wfTopoCache = { raw: "", topo: null };
var _sb_wfBearingsCache = {};
var _sb_wfRoadMetaCache = {};
var _sb_wfSpatialCtxCache = null;

function _sb_invalidateWarfrontCaches() {
  _sb_wfStoreTopoCache = { epoch: -1, rawLen: -1, topo: null };
  _sb_wfTopoCache = { raw: "", topo: null };
  _sb_wfBearingsCache = {};
  _sb_wfRoadMetaCache = {};
  _sb_wfSpatialCtxCache = null;
}

function _sb_hydrateWarfrontRoadMeta(_sb_p, _segKey) {
  if (!_segKey) return { lv: 1, hp: 100, bridge: false, severed: false };
  if (_sb_wfRoadMetaCache[_segKey]) return _sb_wfRoadMetaCache[_segKey];
  let _topo = _sb_wfGetCachedTopo();
  if (_topo && Array.isArray(_topo.edges)) {
    for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
      let _ed = _topo.edges[_ei];
      if (_ed && _ed.key === _segKey) {
        let _meta = {
          lv: Math.max(0, Math.min(3, Number(_ed.lv !== undefined ? _ed.lv : 1))),
          hp: Math.max(0, Math.min(100, Number(_ed.hp !== undefined ? _ed.hp : 100))),
          bridge: Boolean(_ed.has_bridge),
          severed: Boolean(_ed.severed)
        };
        _sb_wfRoadMetaCache[_segKey] = _meta;
        return _meta;
      }
    }
  }
  return { lv: 1, hp: 100, bridge: false, severed: false };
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
  let _topo = _sb_wfGetCachedTopo();
  if (_topo && Array.isArray(_topo.nodes) && _topo.nodes.length >= 14) {
    return _topo;
  }
  if (_sb_p) {
    return _sb_initWarfrontTopology(_sb_p, _sb_lvlOpt);
  }
  return _topo;
}

function _sb_buildWarfrontOutpostList(_sb_p) {
  let _topo = _sb_wfGetCachedTopo();
  if (!_topo && _sb_p) _topo = _sb_loadWarfrontTopology(_sb_p, null);
  let _list = [];
  if (!_topo || !Array.isArray(_topo.nodes)) return _list;
  let _cx = (_topo.hq && _topo.hq.x !== undefined) ? Number(_topo.hq.x) : (_sb_p ? _sb_p.getInt("sb_core_x") : 0);
  let _cz = (_topo.hq && _topo.hq.z !== undefined) ? Number(_topo.hq.z) : (_sb_p ? _sb_p.getInt("sb_core_z") : 0);

  for (let _i = 0; _i < _topo.nodes.length; _i++) {
    let _nd = _topo.nodes[_i];
    if (!_nd) continue;
    let _idx = Number(_nd.idx !== undefined ? _nd.idx : _i);
    let _ox = Number(_nd.x || 0);
    let _oy = Number(_nd.y || 64);
    let _oz = Number(_nd.z || 0);
    if (_sb_p && _sb_p.contains("sb_wf_y_" + _idx)) {
      _oy = _sb_p.getInt("sb_wf_y_" + _idx);
    }
    let _links = Array.isArray(_nd.links) ? _nd.links : [];
    let _defOwner = String(_nd.defOwner || (_nd.owner === "friendly" ? "friendly" : "enemy"));
    let _ownKey = "sb_wf_owner_" + _idx;
    let _rawOwner = (_sb_p && _sb_p.contains(_ownKey)) ? String(_sb_p.getString(_ownKey) || "").trim() : "";
    let _owner = (_rawOwner === "friendly" || _rawOwner === "enemy") ? _rawOwner : String(_nd.owner || _defOwner);
    if (_sb_p && (!_sb_p.contains(_ownKey) || (_rawOwner !== "friendly" && _rawOwner !== "enemy"))) {
      _sb_p.putString(_ownKey, _owner);
    }
    let _tierKey = "sb_wf_tier_" + _idx;
    let _effTier = (_sb_p && _sb_p.contains(_tierKey)) ? Math.max(1, Math.min(5, _sb_p.getInt(_tierKey))) : Math.max(1, Math.min(5, Number(_nd.tier || 1)));
    let _mainLvKey = "sb_wf_main_lv_" + _idx;
    let _mainLv = (_sb_p && _sb_p.contains(_mainLvKey))
      ? Math.max(0, Math.min(4, _sb_p.getInt(_mainLvKey)))
      : (_nd.main_lv !== undefined ? Math.max(0, Math.min(4, Number(_nd.main_lv))) : ((_owner === "friendly" && _defOwner === "friendly") ? 1 : 0));
    let _branch = (_sb_p && _sb_p.contains("sb_wf_spec_" + _idx)) ? String(_sb_p.getString("sb_wf_spec_" + _idx) || "bunker") : "bunker";
    if (_branch !== "bunker" && _branch !== "medbay" && _branch !== "mining" && _branch !== "motor_depot") _branch = "bunker";
    let _eBranches = ["bastion", "artillery", "bio_relay", "motor_pool"];
    let _eBranch = _eBranches[_idx % 4];
    let _maxHistLv = (_sb_p && _sb_p.contains("sb_wf_max_lv_" + _idx))
      ? Math.max(0, Math.min(4, _sb_p.getInt("sb_wf_max_lv_" + _idx)))
      : Math.max(0, Math.min(4, Number(_nd.max_hist_lv || 0)));
    let _truceUntil = (_sb_p && _sb_p.contains("sb_wf_truce_until_" + _idx)) ? Number(_sb_p.getInt("sb_wf_truce_until_" + _idx)) : 0;
    let _baseLabel = String(_nd.labelBase || _nd.name || ("前哨 #" + _idx));
    let _code = String(_nd.code || ("[O" + _idx + "]"));
    let _isMining = Boolean(_nd.is_mining);
    let _crateTier = Math.max(1, Math.min(4, Number(_nd.crate_tier || 1)));
    let _crateOutputs = Array.isArray(_nd.crate_outputs) ? _nd.crate_outputs : ["starfall_bastion:refined_alloy_crate"];
    let _terrainMode = String(_nd.terrain_mode || "plains");
    let _ruinLv0 = Boolean(_nd.ruin_lv0 || (_owner === "friendly" && _mainLv === 0 && _maxHistLv > 0));
    let _mineBadge = _isMining ? (" ⛏T" + _crateTier) : "";
    let _name;
    if (_defOwner === "friendly") {
      _name = _code + " " + _baseLabel + _mineBadge + " [Lv" + _mainLv + "]";
    } else if (_owner === "friendly") {
      _name = "✓ " + _code + " " + _baseLabel + _mineBadge + " (我方 Lv" + _mainLv + ")";
    } else {
      _name = _code + " " + _baseLabel + _mineBadge + " [敵軍 T" + _effTier + "]";
    }
    _list.push({
      idx: _idx,
      id: _nd.id || ("wf_outpost_" + _idx),
      lane: String(_nd.lane || "center"),
      code: _code,
      tier: _effTier,
      baseTier: Number(_nd.tier || 1),
      mainLv: _mainLv,
      main_lv: _mainLv,
      branch: _branch,
      enemyBranch: _eBranch,
      historicMaxLv: _maxHistLv,
      max_hist_lv: _maxHistLv,
      ruin_lv0: _ruinLv0,
      is_mining: _isMining,
      crate_tier: _crateTier,
      crate_outputs: _crateOutputs,
      terrain_mode: _terrainMode,
      truceUntil: _truceUntil,
      x: _ox,
      y: _oy,
      z: _oz,
      dist: Math.round(Math.hypot(_ox - _cx, _oz - _cz)),
      defOwner: _defOwner,
      owner: _owner,
      name: _name,
      links: _links
    });
  }
  return _list;
}

function _sb_resolveTopologyEndpoint(_topo, _tok, _sb_p) {
  let _hq = (_topo && _topo.hq) ? _topo.hq : null;
  let _cit = (_topo && _topo.citadel) ? _topo.citadel : null;
  let _cx = _hq && _hq.x !== undefined ? Number(_hq.x) : (_sb_p ? _sb_p.getInt("sb_core_x") : 0);
  let _cy = _hq && _hq.y !== undefined ? Number(_hq.y) : (_sb_p ? _sb_p.getInt("sb_core_y") : 64);
  let _cz = _hq && _hq.z !== undefined ? Number(_hq.z) : (_sb_p ? _sb_p.getInt("sb_core_z") : 0);
  let _rx = _cit && _cit.x !== undefined ? Number(_cit.x) : (_sb_p && _sb_p.contains("sb_citadel_x") ? _sb_p.getInt("sb_citadel_x") : _cx + 1000);
  let _rz = _cit && _cit.z !== undefined ? Number(_cit.z) : (_sb_p && _sb_p.contains("sb_citadel_z") ? _sb_p.getInt("sb_citadel_z") : _cz + 400);
  let _wallR = (typeof _sb_getWallRadius === "function" && _sb_p)
    ? _sb_getWallRadius(Math.max(0, _sb_p.getInt("sb_wall_lv") || 0))
    : 24;
  if (_tok === "hq" || _tok === "base_se" || _tok === "base_east" || _tok === "base_south" || _tok === "base_north" || _tok === "base_west") {
    if (_tok === "hq") return { x: _cx, z: _cz, yHint: _cy, opIdx: -1, kind: "base" };
    let _ap = _sb_getBaseGateApproach(_sb_p, _tok, _cx, _cy, _cz, _wallR, null);
    return { x: _ap.x, z: _ap.z, yHint: _ap.yHint, opIdx: -1, kind: "base" };
  }
  let _citAng = Math.atan2(_rz - _cz, _rx - _cx);
  if (_tok === "citadel" || _tok === "citadel_center") return { x: Math.round(_rx - Math.cos(_citAng) * 38), z: Math.round(_rz - Math.sin(_citAng) * 38), opIdx: -1, kind: "citadel" };
  if (_tok === "citadel_east") return { x: Math.round(_rx - Math.cos(_citAng - 0.36) * 38), z: Math.round(_rz - Math.sin(_citAng - 0.36) * 38), opIdx: -1, kind: "citadel" };
  if (_tok === "citadel_south") return { x: Math.round(_rx - Math.cos(_citAng + 0.36) * 38), z: Math.round(_rz - Math.sin(_citAng + 0.36) * 38), opIdx: -1, kind: "citadel" };
  if (_tok && _tok.indexOf("op_") === 0 && _topo && Array.isArray(_topo.nodes)) {
    let _idx = parseInt(_tok.substring(3), 10);
    let _nd = _topo.nodes[_idx];
    if (_nd) {
      return { x: Number(_nd.x), z: Number(_nd.z), yHint: Number(_nd.y || _cy), opIdx: _idx, kind: "outpost" };
    }
  }
  return null;
}

function _sb_computeBezierRoadGeometry(_topo, _edge, _sb_p) {
  if (_edge && Array.isArray(_edge.samples) && _edge.samples.length >= 2) {
    let _A0 = _sb_resolveTopologyEndpoint(_topo, _edge.a, _sb_p) || { x: _edge.samples[0].x, z: _edge.samples[0].z, opIdx: -1, kind: "outpost" };
    let _B0 = _sb_resolveTopologyEndpoint(_topo, _edge.b, _sb_p) || { x: _edge.samples[_edge.samples.length - 1].x, z: _edge.samples[_edge.samples.length - 1].z, opIdx: -1, kind: "outpost" };
    let _steps0 = _edge.samples.length - 1;
    let _mid0 = _edge.samples[Math.floor(_steps0 / 2)];
    let _ap0 = _edge.samples[Math.min(_steps0, 10)];
    let _bp0 = _edge.samples[Math.max(0, _steps0 - 10)];
    return {
      key: _edge.key,
      lane: _edge.lane || "center",
      A: _A0,
      B: _B0,
      midX: _mid0.x,
      midZ: _mid0.z,
      steps: _steps0,
      samples: _edge.samples,
      thetaA: Math.atan2(_ap0.z - _A0.z, _ap0.x - _A0.x),
      thetaB: Math.atan2(_bp0.z - _B0.z, _bp0.x - _B0.x)
    };
  }
  let _A = _sb_resolveTopologyEndpoint(_topo, _edge.a, _sb_p);
  let _B = _sb_resolveTopologyEndpoint(_topo, _edge.b, _sb_p);
  if (!_A || !_B) return null;
  let _dx = _B.x - _A.x;
  let _dz = _B.z - _A.z;
  let _len = Math.max(1.0, Math.hypot(_dx, _dz));
  let _ux = _dx / _len, _uz = _dz / _len;
  let _nx = -_uz, _nz = _ux;
  let _steps = Math.max(2, Math.round(_len));
  let _samples = [];
  for (let _s = 0; _s <= _steps; _s++) {
    let _f = _s / _steps;
    let _sx = _A.x + _dx * _f;
    let _sz = _A.z + _dz * _f;
    _samples.push({ x: Math.round(_sx), y: Math.round((_A.yHint || 64) + ((_B.yHint || 64) - (_A.yHint || 64)) * _f), z: Math.round(_sz), rx: Math.round(_sx), rz: Math.round(_sz), tx: _ux, tz: _uz, nx: _nx, nz: _nz, kind: "road", bridge: false, tunnel: false, portal: false });
  }
  let _midPt = _samples[Math.floor(_steps / 2)];
  return {
    key: _edge.key,
    lane: _edge.lane || "center",
    A: _A,
    B: _B,
    midX: _midPt.x,
    midZ: _midPt.z,
    steps: _steps,
    samples: _samples,
    thetaA: Math.atan2(_dz, _dx),
    thetaB: Math.atan2(-_dz, -_dx)
  };
}

function _sb_getOutpostGateBearings(_sb_p, _sb_op) {
  let _bearings = [];
  if (!_sb_op) return _bearings;
  let _topo = _sb_wfGetCachedTopo() || (_sb_p ? _sb_loadWarfrontTopology(_sb_p, null) : null);
  let _bKey = (_topo ? String(_topo.campaign_id || _topo.seed || 0) : "0") + ":" + _sb_op.idx;
  if (_sb_wfBearingsCache[_bKey]) {
    return _sb_wfBearingsCache[_bKey];
  }
  if (_topo && Array.isArray(_topo.edges)) {
    let _tok = "op_" + _sb_op.idx;
    for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
      let _ed = _topo.edges[_ei];
      if (!_ed || (_ed.a !== _tok && _ed.b !== _tok)) continue;
      if (Array.isArray(_ed.samples) && _ed.samples.length >= 2) {
        let _pt = (_ed.a === _tok) ? _ed.samples[Math.min(10, _ed.samples.length - 1)] : _ed.samples[Math.max(0, _ed.samples.length - 11)];
        let _ang = Math.atan2(Number(_pt.z) - _sb_op.z, Number(_pt.x) - _sb_op.x);
        _bearings.push(_ang);
      }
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
  _sb_wfBearingsCache[_bKey] = _bearings;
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
    if (_mlv <= 0) return "outposts/friendly_universal_t1";
    if (_mlv === 1) return "outposts/friendly_universal_t2";
    let _br = (_sb_p && _sb_op && _sb_p.contains("sb_wf_spec_" + _sb_op.idx))
      ? String(_sb_p.getString("sb_wf_spec_" + _sb_op.idx) || "bunker")
      : (_sb_op && _sb_op.branch ? String(_sb_op.branch) : ((_sb_op && (_sb_op.is_mining || _sb_op.isMining)) ? "mining_outpost" : "bunker"));
    if (_br === "mining") _br = "mining_outpost";
    if (_br !== "bunker" && _br !== "medbay" && _br !== "mining_outpost" && _br !== "motor_depot") _br = "bunker";
    let _fTier = Math.max(3, Math.min(5, _mlv + 1));
    return "outposts/friendly_" + _br + "_t" + _fTier;
  }
  let _tier = Math.max(1, Math.min(5, Number((_sb_op && _sb_op.tier) || 1)));
  if (_tier <= 1) return "outposts/enemy_universal_t1";
  if (_tier === 2) return "outposts/enemy_universal_t2";
  let _eBranches = ["bastion", "mining_rig", "bio_relay", "motor_pool"];
  let _eBr = (_sb_op && _sb_op.enemyBranch) ? String(_sb_op.enemyBranch) : _eBranches[Number((_sb_op && _sb_op.idx) || 0) % 4];
  if (_eBr === "artillery" || _eBr === "mining") _eBr = "mining_rig";
  if (_eBranches.indexOf(_eBr) === -1) _eBr = "bastion";
  return "outposts/enemy_" + _eBr + "_t" + _tier;
}

function _sb_getOutpostFootprintRadius(_sb_p, _sb_op, _opManOpt) {
  let _opMan = _opManOpt;
  if (!_opMan && typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) {
    let _k = _sb_getOutpostTemplateKey(_sb_p, _sb_op);
    _opMan = _SB_ARCH_MANIFEST[_k] || _SB_ARCH_MANIFEST[(_sb_op && _sb_op.owner === "friendly") ? "outposts/friendly_universal_t1" : "outposts/enemy_universal_t1"];
  }
  if (_opMan && Array.isArray(_opMan.center_rel) && Array.isArray(_opMan.size)) {
    let _rx = Math.max(Number(_opMan.center_rel[0]), Number(_opMan.size[0]) - Number(_opMan.center_rel[0]));
    let _rz = Math.max(Number(_opMan.center_rel[2]), Number(_opMan.size[2]) - Number(_opMan.center_rel[2]));
    return Math.max(15, Math.min(36, Math.ceil(Math.max(_rx, _rz))));
  }
  return 25;
}

function _sb_getOutpostBayCap(_mainLv) {
  let _lv = Math.max(0, Math.min(4, Number(_mainLv || 0)));
  if (_lv <= 0) return 0;
  if (_lv === 1) return 1;
  if (_lv === 2) return 2;
  return 3;
}

function _sb_isCircularOutpostRoadAngle(_sb_p, _sb_op, _dx, _dz, _bearingsOpt, _opRadOpt) {
  let _dist = Math.hypot(_dx, _dz);
  if (_dist < 2.2) return false;
  let _bearings = _bearingsOpt || _sb_getOutpostGateBearings(_sb_p, _sb_op);
  let _ang = Math.atan2(_dz, _dx);
  let _opR = (_opRadOpt !== undefined && _opRadOpt !== null) ? Number(_opRadOpt) : _sb_getOutpostFootprintRadius(_sb_p, _sb_op, null);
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

  // Check pure-noise sea/ice/lava first
  let _ns = _sb_wfSampleColumnNoise(_sb_lvl, _ox, _oz, null);
  if (_sb_op.terrain_mode === "sea" || _ns.surfaceKind !== 0) {
    return Math.max(64, Math.max(_ns.seaLevel, _ns.waterTopY) + 2);
  }
  if (_sb_op.y !== undefined && isFinite(Number(_sb_op.y)) && Number(_sb_op.y) >= 60) {
    return Math.round(Number(_sb_op.y));
  }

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
  let _oy = Math.max(64, Math.min(160, Math.round(_medY)));

  // Soft gradient clamp relative to neighbor elevation so winding hillside roads stay <= 1:2 slope
  let _links = Array.isArray(_sb_op.links) ? _sb_op.links : [];
  for (let _li = 0; _li < _links.length; _li++) {
    let _tok = String(_links[_li] || "");
    if (_tok.indexOf("op_") !== 0) continue;
    let _nbIdx = parseInt(_tok.substring(3), 10);
    if (_sb_p.contains("sb_wf_y_" + _nbIdx)) {
      let _nbY = _sb_p.getInt("sb_wf_y_" + _nbIdx);
      _oy = Math.max(64, Math.min(160, Math.max(_nbY - 26, Math.min(_nbY + 26, _oy))));
    }
  }
  if (Math.hypot(_ox - _cx, _oz - _cz) < 160.0) {
    _oy = Math.max(64, Math.min(160, Math.max(_cy - 20, Math.min(_cy + 20, _oy))));
  }
  return Math.max(64, Math.min(160, _oy));
}

function _sb_clearBlockEntityInventory(_sb_lvl, _pos) {
  if (!_sb_lvl || !_pos) return;
  try {
    let _be = _sb_lvl.getBlockEntity(_pos);
    if (!_be) return;
    try { if (typeof _be.setLootTable === "function") _be.setLootTable(null, 0); } catch (_eLt) {}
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
  if (!_SB_WF_SHARED_MP && _n && _n.MBP) _SB_WF_SHARED_MP = new _n.MBP();
  let _pos = _SB_WF_SHARED_MP || new _n.MBP();
  _pos.set(_wx, _wy, _wz);
  let _curSt = _sb_lvl.getBlockState(_pos);
  if (_curSt && !_curSt.isAir() && (typeof _curSt.hasBlockEntity !== "function" || _curSt.hasBlockEntity())) {
    _sb_clearBlockEntityInventory(_sb_lvl, _pos);
  }
  if (String(_prefId) === "minecraft:air") {
    if (_curSt && _curSt.isAir()) return true;
    _sb_lvl.setBlock(_pos, _n.AIR, 50);
    return true;
  }
  let _targetSt = (typeof _sb_wfGetCachedBlockState === "function") ? _sb_wfGetCachedBlockState(_prefId, _fbId || "minecraft:polished_deepslate", null) : null;
  if (_targetSt) {
    if (_curSt === _targetSt || (_curSt && typeof _curSt.equals === "function" && _curSt.equals(_targetSt))) return true;
    _sb_lvl.setBlock(_pos, _targetSt, 50);
    return true;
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

var _SB_IN_OUTPOST_ROAD_RESYNC = {};
function _sb_beginOutpostMaterialize(_sb_srv, _sb_lvl, _sb_p, _sb_op, _forceRebuild, _opts) {
  let _ox = _sb_op.x;
  let _oz = _sb_op.z;
  let _opKey = _sb_getOutpostTemplateKey(_sb_p, _sb_op);
  let _opMan = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST)
    ? (_SB_ARCH_MANIFEST[_opKey] || _SB_ARCH_MANIFEST[(_sb_op.owner === "friendly") ? "outposts/friendly_universal_t1" : "outposts/enemy_universal_t1"])
    : null;
  let _opRadius = _sb_getOutpostFootprintRadius(_sb_p, _sb_op, _opMan);
  let _tempFlBoxOp = null;
  let _flPad = Math.max(28, _opRadius + 10);
  if (!(_opts && _opts.skipChunkLoad) && !_sb_isOutpostFootprintLoaded(_sb_lvl, _ox, _oz, _flPad)) {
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
  let _allOps = _sb_buildWarfrontOutpostList(_sb_p);
  let _oy = _sb_p.contains("sb_wf_y_" + _sb_op.idx)
    ? Math.max(63, Math.min(160, _sb_p.getInt("sb_wf_y_" + _sb_op.idx)))
    : _sb_findClampedOutpostY(_sb_lvl, _sb_p, _sb_op, _allOps);
  _sb_p.putInt("sb_wf_y_" + _sb_op.idx, _oy);

  let _isF = (_sb_op.owner === "friendly");
  let _tier = _isF ? Math.max(0, Math.min(4, Number(_sb_op.mainLv !== undefined ? _sb_op.mainLv : 0))) : Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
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
  let _isSeaOutpost = (_sb_op.terrain_mode === "sea") || (_sb_wfSampleColumnNoise(_sb_lvl, _ox, _oz, null).surfaceKind !== 0);
  let _manHalfDiag = (_opMan && Array.isArray(_opMan.size)) ? Math.ceil(Math.hypot(Number(_opMan.size[0]) / 2, Number(_opMan.size[2]) / 2)) : _opRadius;
  let _newFootR = Math.max(_opRadius, _manHalfDiag);
  let _prevBuiltR = _sb_p.contains("sb_wf_built_r_" + _sb_op.idx) ? Math.max(15, _sb_p.getInt("sb_wf_built_r_" + _sb_op.idx)) : (_forceRebuild ? 36 : _newFootR);
  let _clearR = Math.max(_prevBuiltR, _opRadius, _newFootR) + 6;
  let _ringMax = _alreadyBuilt ? _opRadius : (_forceRebuild ? _clearR : Math.max(_opRadius + 6, _clearR));
  let _opGateBearings = _sb_getOutpostGateBearings(_sb_p, _sb_op);
  return {
    srv: _sb_srv,
    lvl: _sb_lvl,
    p: _sb_p,
    op: _sb_op,
    forceRebuild: Boolean(_forceRebuild),
    opts: _opts || null,
    ox: _ox,
    oz: _oz,
    oy: _oy,
    opKey: _opKey,
    opMan: _opMan,
    opRadius: _opRadius,
    tempFlBoxOp: _tempFlBoxOp,
    flPad: _flPad,
    isF: _isF,
    tier: _tier,
    alreadyBuilt: _alreadyBuilt,
    isSeaOutpost: _isSeaOutpost,
    newFootR: _newFootR,
    clearR: _clearR,
    ringMax: _ringMax,
    opGateBearings: _opGateBearings
  };
}

function _sb_prepareOutpostColumn(_mc, _dx, _dz, _n, _mp) {
  let _sb_lvl = _mc.lvl, _sb_p = _mc.p, _sb_op = _mc.op;
  let _ox = _mc.ox, _oz = _mc.oz, _oy = _mc.oy;
  let _opRadius = _mc.opRadius, _clearR = _mc.clearR;
  let _forceRebuild = _mc.forceRebuild, _alreadyBuilt = _mc.alreadyBuilt;
  let _isSeaOutpost = _mc.isSeaOutpost, _opGateBearings = _mc.opGateBearings;
  let _wx = _ox + _dx;
  let _wz = _oz + _dz;
  let _d = Math.hypot(_dx, _dz);

  // Union-footprint outer cleanup & natural terrain restoration when rebuilding/upgrading
  if (_d > (_opRadius + 5)) {
    if (_forceRebuild && !_isSeaOutpost && _d <= _clearR) {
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
    return;
  }

  let _isGateAngle = _sb_isCircularOutpostRoadAngle(_sb_p, _sb_op, _dx, _dz, _opGateBearings, _opRadius);

  // Smooth 1:2 terrace grading apron outside outpost perimeter & continuous gate threshold apron (r = _opR.._opR+2.5)
  if (_d > (_opRadius + 0.5)) {
    if (_alreadyBuilt && !_forceRebuild) return;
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
    if (_isGateAngle && _d <= (_opRadius + 2.5)) {
      _mp.set(_wx, _oy - 1, _wz);
      let _stGateS = _sb_lvl.getBlockState(_mp);
      let _idGateS = _stGateS.isAir() ? "minecraft:air" : String(_n.Reg.BLOCK.getKey(_stGateS.getBlock()).toString());
      _mp.set(_wx, _oy, _wz);
      let _stGateA = _sb_lvl.getBlockState(_mp);
      let _flushRoad = _stGateA.isAir() && (_idGateS === "minecraft:gray_concrete" || _idGateS === "minecraft:polished_deepslate" || _idGateS === "factory_blocks:hazard" || _idGateS === "minecraft:deepslate_bricks");
      if (!_flushRoad) {
        if (_isSeaOutpost) {
          _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 2, _wz, (_d >= _opRadius) ? "superbwarfare:steel_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
          if ((Math.abs(_dx) % 4 === 0 && Math.abs(_dz) % 4 === 0) || Math.round(_d) === _opRadius + 2) {
            for (let _pySg = _oy - 3; _pySg >= 30; _pySg--) {
              let _curSg = String(_sb_lvl.getBlock(_wx, _pySg, _wz).id || "");
              if (_curSg !== "minecraft:air" && _curSg !== "minecraft:water" && _curSg !== "minecraft:flowing_water" && _curSg !== "minecraft:ice" && _curSg !== "minecraft:kelp" && _curSg !== "minecraft:kelp_plant" && _curSg !== "minecraft:seagrass" && _curSg !== "minecraft:tall_seagrass") break;
              _sb_setBlockSuppressDrops(_sb_lvl, _wx, _pySg, _wz, (_pySg % 4 === 0) ? "minecraft:iron_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
            }
          }
        } else {
          _sb_fillFoundationSkirt(_sb_lvl, _wx, _oy, _wz, false, 0);
        }
        _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 1, _wz, "minecraft:gray_concrete", "minecraft:polished_deepslate");
        for (let _cyG = _oy; _cyG <= _oy + 8; _cyG++) {
          _mp.set(_wx, _cyG, _wz);
          let _stCg = _sb_lvl.getBlockState(_mp);
          if (!_stCg.isAir() && (typeof _stCg.hasBlockEntity !== "function" || _stCg.hasBlockEntity())) {
            _sb_clearBlockEntityInventory(_sb_lvl, _mp);
          }
        }
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _oy, _oy + 8, _mp);
      }
    } else if (!_isGateAngle && !_isSeaOutpost) {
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
    return;
  }

  // Clear circular interior columns (suppressing all BlockEntity & drop spills) & extend solid skirts BEFORE placing template
  if (_forceRebuild || _isSeaOutpost) {
    for (let _cyClr = _oy; _cyClr <= _oy + 44; _cyClr++) {
      _mp.set(_wx, _cyClr, _wz);
      let _stClr = _sb_lvl.getBlockState(_mp);
      if (_stClr && !_stClr.isAir() && (typeof _stClr.hasBlockEntity !== "function" || _stClr.hasBlockEntity())) {
        _sb_clearBlockEntityInventory(_sb_lvl, _mp);
      }
    }
  }
  if (_isSeaOutpost) {
    _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 2, _wz, (_d > _opRadius - 1.5) ? "superbwarfare:steel_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
    if ((Math.abs(_dx) > 12 || Math.abs(_dz) > 12) && (Math.abs(_dx) % 6 === 0 && Math.abs(_dz) % 6 === 0)) {
      for (let _pySi = _oy - 3; _pySi >= 30; _pySi--) {
        let _curSi = String(_sb_lvl.getBlock(_wx, _pySi, _wz).id || "");
        if (_curSi !== "minecraft:air" && _curSi !== "minecraft:water" && _curSi !== "minecraft:flowing_water" && _curSi !== "minecraft:ice" && _curSi !== "minecraft:kelp" && _curSi !== "minecraft:kelp_plant" && _curSi !== "minecraft:seagrass" && _curSi !== "minecraft:tall_seagrass") break;
        _sb_setBlockSuppressDrops(_sb_lvl, _wx, _pySi, _wz, (_pySi % 4 === 0) ? "minecraft:iron_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
      }
    }
  } else {
    _sb_fillFoundationSkirt(_sb_lvl, _wx, _oy, _wz, _d > (_opRadius - 2.0), 0);
  }
  _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 1, _wz, _isGateAngle ? "minecraft:gray_concrete" : "minecraft:polished_deepslate", "minecraft:polished_deepslate");
  _sb_clearColumnAir(_sb_lvl, _wx, _wz, _oy, _oy + 44, _mp);
}

function _sb_finishOutpostPrep(_mc) {
  let _sb_srv = _mc.srv, _sb_lvl = _mc.lvl, _sb_p = _mc.p, _sb_op = _mc.op;
  let _forceRebuild = _mc.forceRebuild;
  let _ox = _mc.ox, _oz = _mc.oz, _oy = _mc.oy;
  let _opKey = _mc.opKey, _opMan = _mc.opMan, _opRadius = _mc.opRadius;
  let _isF = _mc.isF, _isSeaOutpost = _mc.isSeaOutpost;
  let _n = _sb_nat();
  let _mp = new _n.MBP();

  if (_forceRebuild && typeof _sb_relocateNpcsBeforeBuild === "function") {
    try {
      _sb_relocateNpcsBeforeBuild(_sb_lvl, _ox - _opRadius - 2, _oy - 4, _oz - _opRadius - 2, _ox + _opRadius + 2, _oy + 28, _oz + _opRadius + 2, { x: _ox + 0.5, y: _oy + 1.5, z: _oz + 0.5 });
    } catch (_eRelocOp) {}
  }
  let _opHalfX = (_opMan && Array.isArray(_opMan.center_rel)) ? Math.floor(Number(_opMan.center_rel[0])) : ((_opMan && Array.isArray(_opMan.size)) ? Math.floor(Number(_opMan.size[0]) / 2) : 14);
  let _opHalfZ = (_opMan && Array.isArray(_opMan.center_rel)) ? Math.floor(Number(_opMan.center_rel[2])) : ((_opMan && Array.isArray(_opMan.size)) ? Math.floor(Number(_opMan.size[2]) / 2) : 14);
  _mc.opHalfX = _opHalfX;
  _mc.opHalfZ = _opHalfZ;
  if (_forceRebuild && (_opHalfX > _opRadius || _opHalfZ > _opRadius)) {
    let _clrBeX = Math.max(_opHalfX, _opRadius);
    let _clrBeZ = Math.max(_opHalfZ, _opRadius);
    for (let _bxC = _ox - _clrBeX; _bxC <= _ox + _clrBeX; _bxC++) {
      for (let _bzC = _oz - _clrBeZ; _bzC <= _oz + _clrBeZ; _bzC++) {
        if ((_bxC - _ox) * (_bxC - _ox) + (_bzC - _oz) * (_bzC - _oz) <= _opRadius * _opRadius) continue;
        for (let _byC = _oy - 1; _byC <= _oy + 24; _byC++) {
          _mp.set(_bxC, _byC, _bzC);
          let _stC2 = _sb_lvl.getBlockState(_mp);
          if (_stC2 && !_stC2.isAir() && (typeof _stC2.hasBlockEntity !== "function" || _stC2.hasBlockEntity())) {
            _sb_clearBlockEntityInventory(_sb_lvl, _mp);
          }
        }
      }
    }
  }
  if (_isSeaOutpost) {
    if (typeof _sb_materializeSeaOutpostPlatform === "function") {
      _sb_materializeSeaOutpostPlatform(_sb_srv, _sb_lvl, _sb_p, _sb_op, _oy);
    } else if (typeof _sb_placeArchTemplate === "function" && typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST && _SB_ARCH_MANIFEST["parts/outpost_sea_platform"]) {
      _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "parts/outpost_sea_platform", _ox - 12, _oy - 3, _oz - 12, "none", "outpost_sea_" + _sb_op.idx, false);
      let _pileOffs = [[-9, -9], [9, -9], [-9, 9], [9, 9], [0, -11], [0, 11], [-11, 0], [11, 0]];
      for (let _piS = 0; _piS < _pileOffs.length; _piS++) {
        let _pxS = _ox + _pileOffs[_piS][0];
        let _pzS = _oz + _pileOffs[_piS][1];
        for (let _pyS = _oy - 4; _pyS >= 30; _pyS--) {
          let _curS = String(_sb_lvl.getBlock(_pxS, _pyS, _pzS).id || "");
          if (_curS !== "minecraft:air" && _curS !== "minecraft:water" && _curS !== "minecraft:flowing_water" && _curS !== "minecraft:ice" && _curS !== "minecraft:kelp" && _curS !== "minecraft:seagrass") {
            break;
          }
          _sb_setBlockSuppressDrops(_sb_lvl, _pxS, _pyS, _pzS, (_pyS % 3 === 0) ? "minecraft:iron_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
        }
      }
    }
  }
  let _useKey = _opKey;
  let _useMan = _opMan;
  if (!_useMan || !Array.isArray(_useMan.tiles) || _useMan.tiles.length === 0) {
    _useKey = _isF ? "outposts/friendly_universal_t1" : "outposts/enemy_universal_t1";
    _useMan = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_useKey] : null;
  }
  let _useHx = (_useMan && Array.isArray(_useMan.center_rel)) ? Math.floor(Number(_useMan.center_rel[0])) : _opHalfX;
  let _useHz = (_useMan && Array.isArray(_useMan.center_rel)) ? Math.floor(Number(_useMan.center_rel[2])) : _opHalfZ;
  _mc.stampKey = _useKey;
  _mc.stampMan = _useMan;
  _mc.stampHx = _useHx;
  _mc.stampHz = _useHz;
  _mc.stampTiles = (_useMan && Array.isArray(_useMan.tiles)) ? _useMan.tiles.length : 0;
}

function _sb_finishOutpostStampTile(_mc, _tileIdx, _runDeco) {
  let _sb_srv = _mc.srv, _sb_lvl = _mc.lvl, _sb_p = _mc.p, _sb_op = _mc.op;
  let _ox = _mc.ox, _oz = _mc.oz, _oy = _mc.oy;
  let _useKey = _mc.stampKey;
  let _useHx = _mc.stampHx, _useHz = _mc.stampHz;
  let _totalTiles = _mc.stampTiles || 0;
  if (_totalTiles <= 0 || _tileIdx < 0 || _tileIdx >= _totalTiles) return false;
  if (typeof _sb_placeArchTemplateTile === "function") {
    _sb_placeArchTemplateTile(_sb_srv, _sb_lvl, _sb_p, _useKey, _ox - _useHx, _oy - 1, _oz - _useHz, "none", _tileIdx);
    if (_runDeco && typeof _sb_finishArchTemplateDeco === "function") {
      _sb_finishArchTemplateDeco(_sb_lvl, _sb_p, _useKey, _ox - _useHx, _oy - 1, _oz - _useHz, "none", "outpost_" + _sb_op.idx);
    }
    return true;
  } else if (_tileIdx === 0 && typeof _sb_placeArchTemplate === "function") {
    _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _useKey, _ox - _useHx, _oy - 1, _oz - _useHz, "none", "outpost_" + _sb_op.idx, false);
    return true;
  }
  return false;
}

function _sb_finishOutpostApronAndDepots(_mc) {
  let _sb_srv = _mc.srv, _sb_lvl = _mc.lvl, _sb_p = _mc.p, _sb_op = _mc.op;
  let _ox = _mc.ox, _oz = _mc.oz, _oy = _mc.oy;
  let _opRadius = _mc.opRadius, _isF = _mc.isF, _tier = _mc.tier, _isSeaOutpost = _mc.isSeaOutpost;
  let _newFootR = _mc.newFootR, _clearR = _mc.clearR, _opGateBearings = _mc.opGateBearings;
  let _opHalfX = _mc.opHalfX, _opHalfZ = _mc.opHalfZ;
  let _n = _sb_nat();
  let _mp = new _n.MBP();

  try {
    _sb_applyOutpostCreepGradient(_sb_lvl, _sb_p, _sb_op, _oy, _opRadius, !_isF);
  } catch (_eCreepGrad) {}

  // Re-ensure dynamic Bezier road-angle approach apron strictly OUTSIDE the 49x49 road-wrapped outpost & its South T-bypass apron!
  let _innerGateR2 = _isSeaOutpost ? 12.5 : Math.max(_opRadius - 0.5, Math.min(_opHalfX, _opHalfZ));
  for (let _dx = -(_opRadius + 3); _dx <= (_opRadius + 3); _dx++) {
    for (let _dz = -(_opRadius + 3); _dz <= (_opRadius + 3); _dz++) {
      let _wx = _ox + _dx;
      let _wz = _oz + _dz;
      let _d = Math.hypot(_dx, _dz);
      if (_d > (_opRadius + 2.5) || _d <= _innerGateR2) continue;
      if (!_sb_isCircularOutpostRoadAngle(_sb_p, _sb_op, _dx, _dz, _opGateBearings, _opRadius)) continue;
      _mp.set(_wx, _oy - 1, _wz);
      let _stG2S = _sb_lvl.getBlockState(_mp);
      let _idG2S = _stG2S.isAir() ? "minecraft:air" : String(_n.Reg.BLOCK.getKey(_stG2S.getBlock()).toString());
      _mp.set(_wx, _oy, _wz);
      let _stG2A = _sb_lvl.getBlockState(_mp);
      let _flushG2 = _stG2A.isAir() && (_idG2S === "minecraft:gray_concrete" || _idG2S === "minecraft:polished_deepslate" || _idG2S === "factory_blocks:hazard" || _idG2S === "minecraft:deepslate_bricks");
      if (!_flushG2) {
        if (_isSeaOutpost) {
          _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 2, _wz, (_d >= _opRadius) ? "superbwarfare:steel_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
          if ((Math.abs(_dx) % 4 === 0 && Math.abs(_dz) % 4 === 0) || Math.round(_d) === _opRadius + 2) {
            for (let _pyG2 = _oy - 3; _pyG2 >= 30; _pyG2--) {
              let _curG2 = String(_sb_lvl.getBlock(_wx, _pyG2, _wz).id || "");
              if (_curG2 !== "minecraft:air" && _curG2 !== "minecraft:water" && _curG2 !== "minecraft:flowing_water" && _curG2 !== "minecraft:ice" && _curG2 !== "minecraft:kelp" && _curG2 !== "minecraft:kelp_plant" && _curG2 !== "minecraft:seagrass" && _curG2 !== "minecraft:tall_seagrass") break;
              _sb_setBlockSuppressDrops(_sb_lvl, _wx, _pyG2, _wz, (_pyG2 % 4 === 0) ? "minecraft:iron_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
            }
          }
        } else if (_d > _opRadius - 2.0) {
          _sb_fillFoundationSkirt(_sb_lvl, _wx, _oy, _wz, false, 0);
        }
        _sb_setBlockSuppressDrops(_sb_lvl, _wx, _oy - 1, _wz, "minecraft:gray_concrete", "minecraft:polished_deepslate");
        for (let _cyG2 = _oy; _cyG2 <= _oy + 8; _cyG2++) {
          _mp.set(_wx, _cyG2, _wz);
          let _stCg2 = _sb_lvl.getBlockState(_mp);
          if (!_stCg2.isAir() && (typeof _stCg2.hasBlockEntity !== "function" || _stCg2.hasBlockEntity())) {
            _sb_clearBlockEntityInventory(_sb_lvl, _mp);
          }
        }
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _oy, _oy + 8, _mp);
      }
    }
  }

  // Preserve exact core beacon & reward chest coordinates cleanly (zero floating mid-air marker blocks!)
  _sb_setBlockSuppressDrops(_sb_lvl, _ox, _oy, _oz, _isF ? "oritech:iron_plating_block" : "minecraft:crying_obsidian", "minecraft:iron_block");
  _sb_setBlockSuppressDrops(_sb_lvl, _ox, _oy + 1, _oz, _isF ? "minecraft:emerald_block" : "minecraft:redstone_block", "minecraft:iron_block");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _ox + 4, _oy, _oz - 4, "south", _isF ? "starfall_bastion:chests/poi_t2_armory" : "starfall_bastion:chests/poi_t2_airlift");

  if (!_isSeaOutpost) {
    _sb_buildCircularOutpostGateFlares(_sb_lvl, _sb_p, _sb_op, _oy, _opRadius);
  }
  _sb_p.putInt("sb_wf_built_r_" + _sb_op.idx, _newFootR);
  _sb_purgeOutpostItemDrops(_sb_lvl, _ox, _oy, _oz, _clearR + 4);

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
}

function _sb_finishOutpostGarrisonAndMeta(_mc) {
  let _sb_srv = _mc.srv, _sb_lvl = _mc.lvl, _sb_p = _mc.p, _sb_op = _mc.op;
  let _ox = _mc.ox, _oz = _mc.oz, _oy = _mc.oy;
  let _opKey = _mc.opKey, _opRadius = _mc.opRadius;
  let _isF = _mc.isF, _tier = _mc.tier;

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
    if (typeof _sb_spawnManifestPatrolNpcs === "function") {
      try {
        _sb_spawnManifestPatrolNpcs(_sb_srv, _sb_lvl, _sb_p, _opKey, _ox, _oy - 1, _oz, "friendly_outpost", "op_" + _sb_op.idx);
      } catch (_eFpNpc) {}
    }
  } else if (!_isF && _tier >= 1) {
    let _spawnedManifestEnemy = 0;
    if (typeof _sb_spawnManifestPatrolNpcs === "function") {
      try {
        _spawnedManifestEnemy = Number(_sb_spawnManifestPatrolNpcs(_sb_srv, _sb_lvl, _sb_p, _opKey, _ox, _oy - 1, _oz, "enemy_outpost", "op_" + _sb_op.idx, _sb_op) || 0);
      } catch (_eEpNpc) {}
    }
    let _AABBop = _sb_cls("net.minecraft.world.phys.AABB");
    let _CompOp = _sb_cls("net.minecraft.network.chat.Component");
    let _AttrOp = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
    let _existBox = new _AABBop(_ox - 26, _oy - 6, _oz - 26, _ox + 26, _oy + 20, _oz + 26);
    let _existEnts = _sb_lvl.getEntitiesWithin(_existBox);
    let _existCnt = 0;
    for (let _eiO = 0; _eiO < _existEnts.size(); _eiO++) {
      let _eeO = _existEnts.get(_eiO);
      if (_eeO && _eeO.isAlive() && _eeO.tags && _eeO.tags.contains("sb_cap_defender")) _existCnt++;
    }
    let _wantGarrison = (_spawnedManifestEnemy > 0) ? _existCnt : (2 + Math.min(3, _tier));
    let _eRolesOp = ["sb_role_rifleman", "sb_role_heavy", "sb_role_marksman", "sb_role_breacher", "sb_role_at"];
    let _garOffs = [[-4, -4], [4, -4], [-5, 5], [5, 5], [0, 7]];
    for (let _egi = _existCnt; _egi < _wantGarrison; _egi++) {
      let _eg = _sb_lvl.createEntity((_egi % 3 === 0) ? "minecraft:vindicator" : "minecraft:pillager");
      if (_eg) {
        let _goff = _garOffs[_egi % _garOffs.length];
        let _spEg = _sb_findPassableSpawnPos(_sb_lvl, _ox + _goff[0], _oy, _oz + _goff[1], 6, false);
        _eg.setPosition(_spEg.x + 0.5, _spEg.y, _spEg.z + 0.5);
        _eg.addTag("sb_cap_defender");
        _eg.addTag("sb_lane_enemy");
        _eg.addTag("sb_tactical_ai");
        _eg.addTag("sb_enemy_humanoid");
        if (_sb_op && _sb_op.lane) _eg.addTag("sb_lane_id_" + _sb_op.lane);
        _eg.addTag(_eRolesOp[(_sb_op.idx + _egi) % _eRolesOp.length]);
        _eg.setCustomName(_CompOp.literal("§c[T" + _tier + " 哨站駐防軍]"));
        _eg.setCustomNameVisible(true);
        if (typeof _eg.setPersistenceRequired === "function") _eg.setPersistenceRequired();
        try {
          let _hpEg = _eg.getAttribute(_AttrOp.MAX_HEALTH);
          if (_hpEg) {
            let _gHpVal = 24 + _tier * 8;
            _hpEg.setBaseValue(_gHpVal);
            _eg.setHealth(_gHpVal);
          }
        } catch (_eHpEg) {}
        _eg.spawn();
        try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_eg); } catch (_eTlEg) {}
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
}

function _sb_finishOutpostHooksAndRoads(_mc) {
  let _sb_srv = _mc.srv, _sb_lvl = _mc.lvl, _sb_p = _mc.p, _sb_op = _mc.op;
  let _forceRebuild = _mc.forceRebuild, _opts = _mc.opts;
  let _ox = _mc.ox, _oz = _mc.oz, _oy = _mc.oy;
  let _opRadius = _mc.opRadius, _tier = _mc.tier, _clearR = _mc.clearR;

  _sb_onWarfrontOutpostMaterialized(_sb_srv, _sb_lvl, _sb_p, _sb_op, _oy, _forceRebuild ? "rebuild" : "materialize");
  if (typeof _SB_HOOKS === "object" && _SB_HOOKS && Array.isArray(_SB_HOOKS.postOutpostBuild)) {
    for (let _hOp = 0; _hOp < _SB_HOOKS.postOutpostBuild.length; _hOp++) {
      try { _SB_HOOKS.postOutpostBuild[_hOp](_sb_srv, _sb_lvl, _sb_p, _sb_op, _oy, _tier); } catch (_ePostOp) {}
    }
  }
  _sb_purgeOutpostItemDrops(_sb_lvl, _ox, _oy, _oz, Math.max(44, _clearR + 8));
  let _opNodeKey = "op_" + _sb_op.idx;
  let _deferRoadResync = Boolean(_opts && _opts.deferRoadResync);
  if (_deferRoadResync) {
    let _stDef = _sb_wfStore();
    if (_stDef) {
      let _dirtyR = Math.max(24, _clearR + 12);
      let _cMinX = (_ox - _dirtyR) >> 4, _cMaxX = (_ox + _dirtyR) >> 4;
      let _cMinZ = (_oz - _dirtyR) >> 4, _cMaxZ = (_oz + _dirtyR) >> 4;
      for (let _cxD = _cMinX; _cxD <= _cMaxX; _cxD++) {
        for (let _czD = _cMinZ; _czD <= _cMaxZ; _czD++) {
          if (Number(_stDef.getChunkPassMask(_cxD, _czD) || 0) !== 0) {
            _stDef.setChunkPassMask(_cxD, _czD, 0);
          }
        }
      }
    }
  } else if (!_SB_IN_OUTPOST_ROAD_RESYNC[_opNodeKey] && typeof _sb_resyncRoadsForEndpoint === "function") {
    let _needRoadResync = Boolean(_sb_p.getInt("sb_wf_phase") >= 1 && _sb_p.getBoolean("sb_wf_initial_built"));
    let _stOp = _sb_wfStore();
    if (!_needRoadResync && _stOp) {
      let _topoOp = _sb_wfGetCachedTopo() || _sb_loadWarfrontTopology(_sb_p, _sb_lvl);
      let _edgesOp = (_topoOp && Array.isArray(_topoOp.edges)) ? _topoOp.edges : [];
      for (let _eiOp = 0; _eiOp < _edgesOp.length && !_needRoadResync; _eiOp++) {
        let _edOp = _edgesOp[_eiOp];
        if (!_edOp || (String(_edOp.a || "") !== _opNodeKey && String(_edOp.b || "") !== _opNodeKey)) continue;
        let _smArrOp = Array.isArray(_edOp.samples) ? _edOp.samples : [];
        if (_smArrOp.length > 0) {
          let _cx0 = Math.round(Number(_smArrOp[0].x)) >> 4, _cz0 = Math.round(Number(_smArrOp[0].z)) >> 4;
          let _cx1 = Math.round(Number(_smArrOp[_smArrOp.length - 1].x)) >> 4, _cz1 = Math.round(Number(_smArrOp[_smArrOp.length - 1].z)) >> 4;
          if ((Number(_stOp.getChunkPassMask(_cx0, _cz0) || 0) & 15) !== 0 || (Number(_stOp.getChunkPassMask(_cx1, _cz1) || 0) & 15) !== 0) {
            _needRoadResync = true;
            break;
          }
          for (let _siOp = 0; _siOp < _smArrOp.length; _siOp += 4) {
            let _cxOp = Math.round(Number(_smArrOp[_siOp].x)) >> 4;
            let _czOp = Math.round(Number(_smArrOp[_siOp].z)) >> 4;
            if ((Number(_stOp.getChunkPassMask(_cxOp, _czOp) || 0) & 15) !== 0) {
              _needRoadResync = true;
              break;
            }
          }
        }
      }
    }
    if (_needRoadResync) {
      _SB_IN_OUTPOST_ROAD_RESYNC[_opNodeKey] = true;
      try {
        _sb_resyncRoadsForEndpoint(_sb_lvl, _sb_p, _opNodeKey, _opRadius, 2, _oy, _sb_srv);
      } catch (_eOpResync) {}
      delete _SB_IN_OUTPOST_ROAD_RESYNC[_opNodeKey];
      _sb_purgeOutpostItemDrops(_sb_lvl, _ox, _oy, _oz, Math.max(44, _clearR + 8));
    }
  }
}

function _sb_finishOutpostMaterialize(_mc) {
  let _sb_srv = _mc.srv;
  try {
    _sb_finishOutpostPrep(_mc);
    let _totalTiles = _mc.stampTiles || 0;
    for (let _ti = 0; _ti < _totalTiles; _ti++) {
      _sb_finishOutpostStampTile(_mc, _ti, _ti === (_totalTiles - 1));
    }
    _sb_finishOutpostApronAndDepots(_mc);
    _sb_finishOutpostGarrisonAndMeta(_mc);
    _sb_finishOutpostHooksAndRoads(_mc);
    return _mc.oy;
  } finally {
    if (_mc.tempFlBoxOp && _sb_srv) {
      try {
        _sb_srv.runCommandSilent("forceload remove " + _mc.tempFlBoxOp.x0 + " " + _mc.tempFlBoxOp.z0 + " " + _mc.tempFlBoxOp.x1 + " " + _mc.tempFlBoxOp.z1);
      } catch (_eRmFlOp) {}
    }
  }
}

function _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op, _forceRebuild, _opts) {
  let _mc = _sb_beginOutpostMaterialize(_sb_srv, _sb_lvl, _sb_p, _sb_op, _forceRebuild, _opts);
  if (!_mc) return null;
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _ringMax = _mc.ringMax;
  for (let _dx = -_ringMax; _dx <= _ringMax; _dx++) {
    for (let _dz = -_ringMax; _dz <= _ringMax; _dz++) {
      _sb_prepareOutpostColumn(_mc, _dx, _dz, _n, _mp);
    }
  }
  return _sb_finishOutpostMaterialize(_mc);
}

function _sb_stepOutpostMaterializeSliced(_sb_srv, _sb_lvl, _sb_p, _sb_op, _prep, _budgetMs, _opts) {
  if (!_sb_lvl || !_sb_p || !_sb_op || !_prep) return true;
  let _budget = Math.max(8, Number(_budgetMs || 18));
  let _t0 = Date.now();
  let _ox = _sb_op.x, _oz = _sb_op.z;
  if (!_prep.stage || _prep.opIdx !== _sb_op.idx) {
    let _opKey0 = _sb_getOutpostTemplateKey(_sb_p, _sb_op);
    let _opMan0 = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST)
      ? (_SB_ARCH_MANIFEST[_opKey0] || _SB_ARCH_MANIFEST[(_sb_op.owner === "friendly") ? "outposts/friendly_universal_t1" : "outposts/enemy_universal_t1"])
      : null;
    let _opRad0 = _sb_getOutpostFootprintRadius(_sb_p, _sb_op, _opMan0);
    let _flPad0 = Math.max(40, _opRad0 + 10);
    _prep.opIdx = _sb_op.idx;
    _prep.stage = "load";
    _prep.flBox = { x0: _ox - _flPad0, z0: _oz - _flPad0, x1: _ox + _flPad0, z1: _oz + _flPad0 };
    _prep.flPad = _flPad0;
    _prep.flAdded = false;
    _prep.cMinX = (_ox - _flPad0) >> 4;
    _prep.cMaxX = (_ox + _flPad0) >> 4;
    _prep.cMinZ = (_oz - _flPad0) >> 4;
    _prep.cMaxZ = (_oz + _flPad0) >> 4;
    _prep.cx = _prep.cMinX;
    _prep.cz = _prep.cMinZ;
    _prep.mc = null;
    _prep.tileIdx = 0;
  }
  if (_prep.stage === "load") {
    let _alreadyLoaded = _sb_isOutpostFootprintLoaded(_sb_lvl, _ox, _oz, _prep.flPad || 40);
    if (!_alreadyLoaded) {
      if (!_prep.flAdded && _sb_srv) {
        try {
          _sb_srv.runCommandSilent("forceload add " + _prep.flBox.x0 + " " + _prep.flBox.z0 + " " + _prep.flBox.x1 + " " + _prep.flBox.z1);
        } catch (_eFlS) {}
        _prep.flAdded = true;
        _sb_wfDiagLog(_sb_srv, "op=" + _sb_op.idx + " stage=load added_forceload=true box=" + _prep.flBox.x0 + "," + _prep.flBox.z0 + ".." + _prep.flBox.x1 + "," + _prep.flBox.z1);
        return false;
      }
      let _PosS = _sb_cls("net.minecraft.core.BlockPos");
      while (_prep.cx <= _prep.cMaxX) {
        while (_prep.cz <= _prep.cMaxZ) {
          let _wpx = _prep.cx * 16 + 8, _wpz = _prep.cz * 16 + 8;
          if (!_PosS || !_sb_lvl.isLoaded(new _PosS(_wpx, 64, _wpz))) {
            try { if (typeof _sb_lvl.getChunk === "function") _sb_lvl.getChunk(_prep.cx, _prep.cz); } catch (_eChS) {}
          }
          _prep.cz++;
          if ((Date.now() - _t0) >= _budget) return false;
        }
        _prep.cx++;
        _prep.cz = _prep.cMinZ;
      }
    } else {
      _sb_wfDiagLog(_sb_srv, "op=" + _sb_op.idx + " stage=load footprint_already_loaded skip_forceload");
    }
    let _mOpts = { skipChunkLoad: true, deferRoadResync: !(_opts && _opts.deferRoadResync === false) };
    _prep.mc = _sb_beginOutpostMaterialize(_sb_srv, _sb_lvl, _sb_p, _sb_op, Boolean(_opts && _opts.forceRebuild), _mOpts);
    if (!_prep.mc) {
      if (_prep.flAdded && _sb_srv) {
        try { _sb_srv.runCommandSilent("forceload remove " + _prep.flBox.x0 + " " + _prep.flBox.z0 + " " + _prep.flBox.x1 + " " + _prep.flBox.z1); } catch (_eRmS) {}
      }
      _prep.stage = null;
      return true;
    }
    _prep.dx = -_prep.mc.ringMax;
    _prep.dz = -_prep.mc.ringMax;
    _prep.stage = "cols";
    return false;
  }
  if (_prep.stage === "cols") {
    let _n = _sb_nat();
    let _mp = new _n.MBP();
    let _rm = _prep.mc.ringMax;
    let _doneCols = 0;
    while (_prep.dx <= _rm) {
      while (_prep.dz <= _rm) {
        _sb_prepareOutpostColumn(_prep.mc, _prep.dx, _prep.dz, _n, _mp);
        _prep.dz++;
        _doneCols++;
        if ((_doneCols & 3) === 0 && (Date.now() - _t0) >= _budget) return false;
      }
      _prep.dx++;
      _prep.dz = -_rm;
    }
    _prep.stage = "finish_prep";
    _sb_wfDiagLog(_sb_srv, "op=" + _sb_op.idx + " stage=cols_done ms=" + (Date.now() - _t0));
    return false;
  }
  if (_prep.stage === "finish_prep") {
    _sb_finishOutpostPrep(_prep.mc);
    _prep.tileIdx = 0;
    _prep.stage = (_prep.mc.stampTiles > 0) ? "finish_tile" : "finish_apron";
    _sb_wfDiagLog(_sb_srv, "op=" + _sb_op.idx + " stage=finish_prep tiles=" + (_prep.mc.stampTiles || 0) + " ms=" + (Date.now() - _t0));
    return false;
  }
  if (_prep.stage === "finish_tile") {
    let _totalTiles = _prep.mc.stampTiles || 0;
    let _ti = _prep.tileIdx || 0;
    _sb_finishOutpostStampTile(_prep.mc, _ti, _ti >= (_totalTiles - 1));
    _prep.tileIdx = _ti + 1;
    if (_prep.tileIdx >= _totalTiles) {
      _prep.stage = "finish_apron";
    }
    _sb_wfDiagLog(_sb_srv, "op=" + _sb_op.idx + " stage=finish_tile idx=" + _ti + "/" + _totalTiles + " ms=" + (Date.now() - _t0));
    return false;
  }
  if (_prep.stage === "finish_apron") {
    _sb_finishOutpostApronAndDepots(_prep.mc);
    _prep.stage = "finish_garrison";
    _sb_wfDiagLog(_sb_srv, "op=" + _sb_op.idx + " stage=finish_apron ms=" + (Date.now() - _t0));
    return false;
  }
  if (_prep.stage === "finish_garrison") {
    _sb_finishOutpostGarrisonAndMeta(_prep.mc);
    _prep.stage = "finish_hooks";
    _sb_wfDiagLog(_sb_srv, "op=" + _sb_op.idx + " stage=finish_garrison ms=" + (Date.now() - _t0));
    return false;
  }
  try {
    _sb_finishOutpostHooksAndRoads(_prep.mc);
    _sb_wfDiagLog(_sb_srv, "op=" + _sb_op.idx + " stage=finish_hooks ms=" + (Date.now() - _t0));
  } finally {
    if (_prep.flAdded && _sb_srv) {
      try { _sb_srv.runCommandSilent("forceload remove " + _prep.flBox.x0 + " " + _prep.flBox.z0 + " " + _prep.flBox.x1 + " " + _prep.flBox.z1); } catch (_eRmS2) {}
    }
    _prep.stage = null;
    _prep.mc = null;
    _prep.flAdded = false;
    _prep.tileIdx = 0;
  }
  return true;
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
  // Only repair core beacon pedestal & immediate 3x3 foundation without overwriting .nbt architecture!
  _queue.push({ x: _ox, y: _oy - 2, z: _oz, pref: "minecraft:deepslate_bricks", fb: "minecraft:stone_bricks" });
  _queue.push({ x: _ox, y: _oy - 1, z: _oz, pref: "minecraft:polished_deepslate", fb: "minecraft:polished_deepslate" });
  _queue.push({ x: _ox, y: _oy, z: _oz, pref: _isF ? "oritech:iron_plating_block" : "minecraft:crying_obsidian", fb: "minecraft:iron_block" });
  _queue.push({ x: _ox, y: _oy + 1, z: _oz, pref: _isF ? "minecraft:emerald_block" : "minecraft:redstone_block", fb: "minecraft:emerald_block" });
  for (let _dx = -1; _dx <= 1; _dx++) {
    for (let _dz = -1; _dz <= 1; _dz++) {
      if (_dx === 0 && _dz === 0) continue;
      _queue.push({ x: _ox + _dx, y: _oy - 1, z: _oz + _dz, pref: "minecraft:polished_deepslate", fb: "minecraft:polished_deepslate" });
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
    let _spdA = _sb_ent.getAttribute(_sb_attrCls.MOVEMENT_SPEED);
    if (_spdA && (_spdA.getBaseValue() < 0.21 || _spdA.getBaseValue() > 0.28)) {
      _spdA.setBaseValue(0.25);
    }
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
    1: ["minecraft:pillager", "minecraft:zombie", "minecraft:skeleton"],
    2: ["minecraft:pillager", "minecraft:vindicator", "minecraft:skeleton", "minecraft:zombie"],
    3: ["minecraft:vindicator", "minecraft:pillager", "minecraft:skeleton", "minecraft:blaze"],
    4: ["minecraft:vindicator", "minecraft:pillager", "minecraft:evoker", "minecraft:blaze"],
    5: ["minecraft:evoker", "minecraft:vindicator", "minecraft:pillager", "minecraft:blaze"]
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
    let _dist = Math.min(28, _opR + 2 + Math.random() * 6);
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

var _SB_WF_CAPTURE_MAT_QUEUE = [];

function _sb_enqueueCaptureMaterialize(_sb_op, _sb_oy) {
  if (!_sb_op) return;
  for (let _qi = 0; _qi < _SB_WF_CAPTURE_MAT_QUEUE.length; _qi++) {
    if (_SB_WF_CAPTURE_MAT_QUEUE[_qi] && _SB_WF_CAPTURE_MAT_QUEUE[_qi].op && _SB_WF_CAPTURE_MAT_QUEUE[_qi].op.idx === _sb_op.idx) {
      return;
    }
  }
  _SB_WF_CAPTURE_MAT_QUEUE.push({ op: _sb_op, oy: _sb_oy, prep: {} });
}

function _sb_wfTickCaptureMaterializeQueue(_srv, _lvl) {
  if (!_srv || !_lvl || _SB_WF_CAPTURE_MAT_QUEUE.length === 0) return false;
  let _p = _srv.persistentData;
  if (!_p) return false;
  let _item = _SB_WF_CAPTURE_MAT_QUEUE[0];
  if (!_item || !_item.op) {
    _SB_WF_CAPTURE_MAT_QUEUE.shift();
    return false;
  }
  let _done = _sb_stepOutpostMaterializeSliced(_srv, _lvl, _p, _item.op, _item.prep, 18, { forceRebuild: true, deferRoadResync: true });
  if (_done) {
    let _capRad = _sb_getOutpostFootprintRadius(_p, _item.op, null);
    if (typeof _sb_resyncRoadsForEndpoint === "function") {
      try { _sb_resyncRoadsForEndpoint(_lvl, _p, "op_" + _item.op.idx, _capRad, 2, _item.oy, _srv); } catch (_eRrC) {}
    }
    try { _sb_onWarfrontOutpostMaterialized(_srv, _lvl, _p, _item.op, _item.oy, "captured_friendly"); } catch (_eOmC) {}
    let _gTypes = ["easy_npc:humanoid", "easy_npc:humanoid", "easy_npc:humanoid"];
    let _gNames = ["§a[據點突擊步兵]", "§a[據點戰地醫護]", "§a[據點精準射手]"];
    let _gRoles = ["sb_role_rifleman", "sb_role_medic", "sb_role_marksman"];
    for (let _gi = 0; _gi < 3; _gi++) {
      try {
        let _ug = _sb_spawnLaneUnit(_srv, _lvl, _gTypes[_gi], _item.op.x + (_gi - 1) * 2, _item.oy, _item.op.z + 3, true, _gNames[_gi], _item.op.lane, _p, null);
        if (_ug) {
          _ug.addTag("sb_tactical_ai");
          _ug.addTag(_gRoles[_gi]);
          try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_ug); } catch (_eTlC) {}
        }
      } catch (_eSgC) {}
    }
    _SB_WF_CAPTURE_MAT_QUEUE.shift();
  }
  return true;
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
  // Recapturing a previously built friendly outpost (max_hist_lv > 0) enters Lv0 Ruin state (preserving max_hist_lv & mining/crate metadata)
  let _histMain = Math.max(0, _sb_p.getInt("sb_wf_max_lv_" + _sb_op.idx));
  let _isRuinRecapture = (_histMain >= 1);
  _sb_op.mainLv = 0;
  _sb_op.ruinLv0 = _isRuinRecapture;
  _sb_p.putInt("sb_wf_main_lv_" + _sb_op.idx, 0);
  if (_isRuinRecapture) {
    _sb_p.putInt("sb_wf_max_lv_" + _sb_op.idx, _histMain);
  }
  try {
    let _stCap = _sb_wfStore();
    let _topoCap = _sb_wfGetCachedTopo();
    if (_stCap && _topoCap && Array.isArray(_topoCap.nodes)) {
      let _ndCap = _topoCap.nodes[_sb_op.idx];
      if (_ndCap) {
        _ndCap.owner = "friendly";
        _ndCap.main_lv = 0;
        _ndCap.max_hist_lv = Math.max(_histMain, Number(_ndCap.max_hist_lv || 0));
        _ndCap.ruin_lv0 = (_ndCap.max_hist_lv > 0);
        if (_sb_lvl) _stCap.setTopologyJsonAndFlush(_sb_lvl, JSON.stringify(_topoCap));
        else _stCap.setTopologyJson(JSON.stringify(_topoCap));
        _sb_invalidateWarfrontCaches();
      }
    }
  } catch (_eCapSt) {}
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

  // Queue Lv0 scarred friendly ruins materialization across ticks (prevents capture freeze)
  _sb_enqueueCaptureMaterialize(_sb_op, _sb_oy);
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
  let _topo = _sb_wfGetCachedTopo() || (_sb_p ? _sb_loadWarfrontTopology(_sb_p, null) : null);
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
    if (_tok === "hq" || _tok.indexOf("base_") === 0) return true;
    if (_tok.indexOf("op_") === 0) {
      let _idx = parseInt(_tok.substring(3), 10);
      if (isNaN(_idx) || !_topo.nodes[_idx]) return false;
      let _defOwn = String(_topo.nodes[_idx].owner || _topo.nodes[_idx].defOwner || "enemy");
      let _own = (_sb_p && _sb_p.contains("sb_wf_owner_" + _idx)) ? String(_sb_p.getString("sb_wf_owner_" + _idx)) : _defOwn;
      return _own === "friendly";
    }
    return false;
  };
  let _queue = ["hq", "base_se", "base_east", "base_south", "base_north", "base_west"];
  let _visited = {};
  for (let _qi = 0; _qi < _queue.length; _qi++) _visited[_queue[_qi]] = true;
  let _head = 0;
  while (_head < _queue.length) {
    let _cur = _queue[_head++];
    let _nbs = _adj[_cur] || [];
    for (let _ni = 0; _ni < _nbs.length; _ni++) {
      let _nb = _nbs[_ni];
      if (_nb === "citadel" || _nb.indexOf("citadel_") === 0) return true;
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
      if (!_pl || !_pl.isAlive() || _pl.isSpectator() || (!_sb_testPl && typeof _pl.isCreative === "function" && _pl.isCreative()) || String(_pl.level.dimension) !== "minecraft:overworld") continue;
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
      // Expanded Outpost Capture Zone: r <= 18.0m, dy <= 6.0 (covers 49x49 outpost interior & courtyard)
      if (_d2 <= (18.0 * 18.0) && _dy <= 6.0) {
        _inZone.push(_pl);
      } else if (_d2 <= (28 * 28) && _dy <= 12) {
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
        let _box = new _AABB(_op.x - 24, _oy - 3, _op.z - 24, _op.x + 24, _oy + 14, _op.z + 24);
        let _ents = _sb_lvl.getEntitiesWithin(_box);
        for (let _ei = 0; _ei < _ents.size(); _ei++) {
          let _e = _ents.get(_ei);
          if (_e && _e.isAlive() && Number(_e.y) >= (_oy - 2.0) && _e.tags && (_e.tags.contains("sb_cap_defender") || _e.tags.contains("sb_lane_enemy"))) {
            _hostiles++;
          }
        }
      }
      let _totalHostiles = Math.max(_hostiles, _innerGuards);
      let _contested = (_totalHostiles > 0);
      let _tierIdx = Math.max(0, Math.min(4, _op.tier - 1));
      let _teamMult = Math.min(2.0, 1.0 + (_inZone.length - 1) * 0.35);
      // Enemies slow down capture speed instead of stalling it completely (min 25% speed)
      let _enemySlowMult = _contested ? Math.max(0.25, 1.0 / (1.0 + _totalHostiles * 0.25)) : 1.0;
      let _deltaFp = Math.max(3, Math.round(_rates[_tierIdx] * 10 * _teamMult * _enemySlowMult));
      _progFp = Math.min(1000, _progFp + _deltaFp);
      _sb_p.putInt(_fpKey, _progFp);
      if (_contested && _sb_tick % 40 === 0) {
        let _CompG = _sb_cls("net.minecraft.network.chat.Component");
        for (let _gi = 0; _gi < _inZone.length; _gi++) {
          try {
            _inZone[_gi].displayClientMessage(_CompG.literal("§e[交戰佔領中・減速 " + Math.round(_enemySlowMult * 100) + "%] §f周圍仍有 §c" + _totalHostiles + " 名§f敵方守軍干擾（清敵可大幅加速）！"), true);
          } catch (_eIg) {}
        }
      }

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
    if (Math.abs(_sb_wx - _sb_p.getInt("sb_citadel_x")) <= 36 && Math.abs(_sb_wz - _sb_p.getInt("sb_citadel_z")) <= 36) return true;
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
  let _topo = _sb_wfGetCachedTopo() || (_sb_p ? _sb_loadWarfrontTopology(_sb_p, _sb_lvlOpt) : null);
  let _routes = { center: [], east: [], south: [], north: [], west: [], edges: [], mineSpurs: [] };
  if (!_topo || !Array.isArray(_topo.edges)) return _routes;
  for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
    let _geom = _sb_computeBezierRoadGeometry(_topo, _topo.edges[_ei], _sb_p);
    if (_geom) _routes.edges.push(_geom);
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
    let _smX = Math.round(Number(_sm.rx !== undefined ? _sm.rx : _sm.x));
    let _smZ = Math.round(Number(_sm.rz !== undefined ? _sm.rz : _sm.z));
    if (_sm.prof) {
      _profs[_s] = _sm.prof;
    } else if (isFinite(_smX) && isFinite(_smZ) && _sb_lvl.isLoaded(new _Pos(_smX, 64, _smZ))) {
      _sm.prof = _sb_sampleTerrainProfile(_sb_lvl, _smX, _smZ);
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

// ============================================================================
// M4: 13-Step 3D Road, Tunnel, Bridge, Intersection & Widening Engine
// ============================================================================

var _SB_WF_PASS_BITS = { 10: 1, 11: 2, 12: 4, 13: 8 };
var _SB_WF_ATTACHED_IDS = {
  "minecraft:ladder": true,
  "mcwlights:square_wall_lamp": true,
  "superbwarfare:sandbag": true,
  "superbwarfare:barbed_wire": true,
  "minecraft:deepslate_brick_wall": true,
  "minecraft:deepslate_tile_slab": true,
  "minecraft:polished_deepslate_slab": true,
  "minecraft:deepslate_brick_slab": true
};

var _SB_WF_FRAGILE_DROP_IDS = {
  "minecraft:snow": true,
  "minecraft:tall_grass": true,
  "minecraft:short_grass": true,
  "minecraft:grass": true,
  "minecraft:fern": true,
  "minecraft:large_fern": true,
  "minecraft:vine": true,
  "minecraft:glow_lichen": true,
  "minecraft:hanging_roots": true,
  "minecraft:torch": true,
  "minecraft:wall_torch": true,
  "minecraft:soul_torch": true,
  "minecraft:soul_wall_torch": true,
  "minecraft:lantern": true,
  "minecraft:soul_lantern": true,
  "minecraft:rail": true,
  "minecraft:powered_rail": true,
  "minecraft:detector_rail": true,
  "minecraft:activator_rail": true,
  "minecraft:white_carpet": true,
  "minecraft:moss_carpet": true,
  "minecraft:dandelion": true,
  "minecraft:poppy": true,
  "minecraft:blue_orchid": true,
  "minecraft:allium": true,
  "minecraft:azure_bluet": true,
  "minecraft:red_tulip": true,
  "minecraft:orange_tulip": true,
  "minecraft:white_tulip": true,
  "minecraft:pink_tulip": true,
  "minecraft:oxeye_daisy": true,
  "minecraft:cornflower": true,
  "minecraft:lily_of_the_valley": true,
  "minecraft:sunflower": true,
  "minecraft:lilac": true,
  "minecraft:rose_bush": true,
  "minecraft:peony": true,
  "minecraft:dead_bush": true,
  "minecraft:sugar_cane": true,
  "minecraft:bamboo": true,
  "minecraft:lily_pad": true,
  "minecraft:seagrass": true,
  "minecraft:tall_seagrass": true,
  "minecraft:kelp": true,
  "minecraft:kelp_plant": true,
  "minecraft:sweet_berry_bush": true,
  "minecraft:pink_petals": true
};
function _sb_wfIsFragileDropId(_id) {
  let _s = String(_id || "");
  if (_SB_WF_FRAGILE_DROP_IDS[_s]) return true;
  return _s.indexOf("flower") !== -1 || _s.indexOf("carpet") !== -1 || _s.indexOf("_torch") !== -1 || _s.indexOf("lantern") !== -1 || _s.indexOf("_rail") !== -1 || _s.indexOf("_grass") !== -1;
}

function _sb_wfSweepItemsInBox(_lvl, _minX, _minY, _minZ, _maxX, _maxY, _maxZ) {
  if (!_lvl) return 0;
  let _cnt = 0;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _ItemEntity = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
    if (!_AABB || !_ItemEntity) return 0;
    let _x0 = Math.min(_minX, _maxX) - 2;
    let _y0 = Math.min(_minY, _maxY) - 2;
    let _z0 = Math.min(_minZ, _maxZ) - 2;
    let _x1 = Math.max(_minX, _maxX) + 3;
    let _y1 = Math.max(_minY, _maxY) + 3;
    let _z1 = Math.max(_minZ, _maxZ) + 3;
    let _ents = _lvl.getEntitiesWithin(new _AABB(_x0, _y0, _z0, _x1, _y1, _z1));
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
  } catch (_eSw) {}
  return _cnt;
}

/**
 * 3-step ItemEntity == 0 atomic teardown:
 * 1) Clear any Container inventories before breaking
 * 2) Remove attached blocks (ladder, square_wall_lamp, sandbag, walls, slabs) with flag=50
 * 3) Remove structural body blocks with flag=50 and sweep any stray ItemEntity
 */
function _sb_wfTeardownBoxAtomic(_srv, _lvl, _minX, _minY, _minZ, _maxX, _maxY, _maxZ) {
  if (!_lvl) return 0;
  let _x0 = Math.floor(Math.min(_minX, _maxX));
  let _y0 = Math.floor(Math.min(_minY, _maxY));
  let _z0 = Math.floor(Math.min(_minZ, _maxZ));
  let _x1 = Math.floor(Math.max(_minX, _maxX));
  let _y1 = Math.floor(Math.max(_minY, _maxY));
  let _z1 = Math.floor(Math.max(_minZ, _maxZ));
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _removed = 0;

  // Step 1: Clear containers
  for (let _x = _x0; _x <= _x1; _x++) {
    for (let _z = _z0; _z <= _z1; _z++) {
      if (!_lvl.isLoaded(new _Pos(_x, 64, _z))) continue;
      for (let _y = _y0; _y <= _y1; _y++) {
        _mp.set(_x, _y, _z);
        _sb_clearBlockEntityInventory(_lvl, _mp);
      }
    }
  }
  // Step 2: Remove attached blocks first (flag=50)
  for (let _x = _x0; _x <= _x1; _x++) {
    for (let _z = _z0; _z <= _z1; _z++) {
      if (!_lvl.isLoaded(new _Pos(_x, 64, _z))) continue;
      for (let _y = _y1; _y >= _y0; _y--) {
        _mp.set(_x, _y, _z);
        let _st = _lvl.getBlockState(_mp);
        if (_st.isAir()) continue;
        let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
        if (_SB_WF_ATTACHED_IDS[_bid] || _bid.indexOf("torch") >= 0 || _bid.indexOf("sign") >= 0) {
          _lvl.setBlock(_mp, _n.AIR, 50);
          _removed++;
        }
      }
    }
  }
  // Step 3: Remove body blocks (flag=50) & sweep stray ItemEntity
  for (let _x = _x0; _x <= _x1; _x++) {
    for (let _z = _z0; _z <= _z1; _z++) {
      if (!_lvl.isLoaded(new _Pos(_x, 64, _z))) continue;
      for (let _y = _y1; _y >= _y0; _y--) {
        _mp.set(_x, _y, _z);
        let _st2 = _lvl.getBlockState(_mp);
        if (!_st2.isAir()) {
          _lvl.setBlock(_mp, _n.AIR, 50);
          _removed++;
        }
      }
    }
  }
  _sb_wfSweepItemsInBox(_lvl, _x0, _y0, _z0, _x1, _y1, _z1);
  return _removed;
}

var _SB_WF_STATE_CACHE = {};
var _SB_WF_PROP_STATE_CACHE = {};
var _SB_WF_SHARED_MP = null;
var _SB_WF_RL_CLS = null;
var _SB_WF_BLOCKS_CLS = null;

function _sb_wfGetCachedBlockState(_prefId, _fbId, _propsObj) {
  let _n = _sb_nat();
  if (!_n || !_n.Reg || !_n.Reg.BLOCK) return null;
  if (!_SB_WF_RL_CLS) {
    try { _SB_WF_RL_CLS = _sb_cls("net.minecraft.resources.ResourceLocation"); } catch (_eRl) {}
  }
  if (!_SB_WF_BLOCKS_CLS) {
    try { _SB_WF_BLOCKS_CLS = _sb_cls("net.minecraft.world.level.block.Blocks"); } catch (_eBl) {}
  }
  if (!_SB_WF_RL_CLS) return null;
  let _idStr = String(_prefId || "minecraft:polished_deepslate");
  let _propKey = "";
  if (_propsObj) {
    let _pkArr = Object.keys(_propsObj).sort();
    for (let _i = 0; _i < _pkArr.length; _i++) {
      _propKey += (_i > 0 ? "," : "") + _pkArr[_i] + "=" + String(_propsObj[_pkArr[_i]]);
    }
  }
  let _cacheKey = _propKey ? (_idStr + "|" + _propKey) : _idStr;
  if (_propKey && _SB_WF_PROP_STATE_CACHE[_cacheKey]) return _SB_WF_PROP_STATE_CACHE[_cacheKey];
  if (!_propKey && _SB_WF_STATE_CACHE[_cacheKey]) return _SB_WF_STATE_CACHE[_cacheKey];

  let _resolveBase = function (_bid) {
    let _s = String(_bid || "");
    if (_s === "minecraft:air" && _n.AIR) return _n.AIR;
    if (_SB_WF_STATE_CACHE[_s]) return _SB_WF_STATE_CACHE[_s];
    try {
      let _blk = _n.Reg.BLOCK.get(_SB_WF_RL_CLS.parse(_s));
      if (_blk && (_s === "minecraft:air" || !_SB_WF_BLOCKS_CLS || _blk !== _SB_WF_BLOCKS_CLS.AIR)) {
        let _st0 = _blk.defaultBlockState();
        if (_st0) { _SB_WF_STATE_CACHE[_s] = _st0; return _st0; }
      }
    } catch (_eRb) {}
    return null;
  };

  let _st = _resolveBase(_idStr);
  if (!_st && _fbId) _st = _resolveBase(_fbId);
  if (!_st) return null;
  if (_propsObj && _propKey) {
    try {
      let _blkDef = _st.getBlock().getStateDefinition();
      let _pkList = Object.keys(_propsObj);
      for (let _pi = 0; _pi < _pkList.length; _pi++) {
        let _pk = _pkList[_pi];
        let _pv = String(_propsObj[_pk]);
        let _prop = _blkDef.getProperty(_pk);
        if (_prop) {
          let _opt = _prop.getValue(_pv);
          if (_opt && _opt.isPresent()) _st = _st.setValue(_prop, _opt.get());
        }
      }
      _SB_WF_PROP_STATE_CACHE[_cacheKey] = _st;
    } catch (_ePr) {}
  }
  return _st;
}

var _SB_WF_CB_CACHE = undefined;
function _sb_wfCorridorBridge() {
  if (_SB_WF_CB_CACHE !== undefined) return _SB_WF_CB_CACHE;
  try {
    _SB_WF_CB_CACHE = _sb_cls("com.starfall.bridge.StarfallCorridorBridge");
  } catch (_eCb) {
    _SB_WF_CB_CACHE = null;
  }
  return _SB_WF_CB_CACHE;
}

function _sb_wfSetBlockState50(_lvl, _x, _y, _z, _prefId, _fbId, _propsObj) {
  if (!_lvl) return false;
  let _n = _sb_nat();
  let _st = _sb_wfGetCachedBlockState(_prefId, _fbId, _propsObj);
  if (_st && _n && _n.MBP) {
    if (!_SB_WF_SHARED_MP) _SB_WF_SHARED_MP = new _n.MBP();
    _SB_WF_SHARED_MP.set(_x, _y, _z);
    let _curSt = _lvl.getBlockState(_SB_WF_SHARED_MP);
    if (_curSt === _st || (typeof _curSt.equals === "function" && _curSt.equals(_st))) {
      return true;
    }
    if (_curSt && !_curSt.isAir() && (typeof _curSt.hasBlockEntity !== "function" || _curSt.hasBlockEntity())) {
      _sb_clearBlockEntityInventory(_lvl, _SB_WF_SHARED_MP);
    }
    _lvl.setBlock(_SB_WF_SHARED_MP, _st, 50);
    if (_prefId === "minecraft:light") {
      try {
        if (typeof _lvl.getChunkSource === "function") {
          let _le = _lvl.getChunkSource().getLightEngine();
          if (_le && typeof _le.checkBlock === "function") _le.checkBlock(_SB_WF_SHARED_MP);
        }
      } catch (_eCb) {}
    }
    return true;
  }
  return _sb_setBlockSuppressDrops(_lvl, _x, _y, _z, _prefId, _fbId || "minecraft:polished_deepslate");
}

function _sb_wfHalfWidthForLv(_lv) {
  let _l = Math.max(0, Math.min(3, Number(_lv || 0)));
  if (_l <= 0) return 2;
  if (_l === 1) return 3;
  if (_l === 2) return 3;
  return 4;
}

function _sb_wfSyncSegmentCacheFromStore(_topoArg) {
  let _topo = _topoArg || _sb_wfGetCachedTopo();
  if (!_topo || !Array.isArray(_topo.edges)) return;
  let _cid = String(_topo.campaign_id || _topo.seed || "0");
  if (_sb_wfSegmentCache.worldKey !== _cid) {
    _sb_wfSegmentCache = { worldKey: _cid, routesKey: _cid, routes: null, lanesPopulated: false, segs: {}, waypointsByLane: {}, colsByLane: {}, stuckByUuid: _sb_wfSegmentCache.stuckByUuid || {} };
  }
  let _lanes = ["center", "east", "south", "north", "west"];
  for (let _li = 0; _li < _lanes.length; _li++) {
    _sb_wfSegmentCache.waypointsByLane[_lanes[_li]] = [];
    _sb_wfSegmentCache.colsByLane[_lanes[_li]] = [];
  }
  let _st = _sb_wfStore();
  for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
    let _ed = _topo.edges[_ei];
    if (!_ed || !Array.isArray(_ed.samples)) continue;
    let _ln = _ed.lane || "center";
    let _wps = [];
    let _cols = [];
    for (let _si = 0; _si < _ed.samples.length; _si++) {
      let _sm = _ed.samples[_si];
      let _col = { x: Number(_sm.x), y: Number(_sm.y), z: Number(_sm.z), nx: Number(_sm.nx || 0), nz: (_sm.nz !== undefined ? Number(_sm.nz) : (_sm.nx === undefined ? 1 : 0)), bridge: Boolean(_sm.bridge), tunnel: Boolean(_sm.tunnel) };
      _cols.push(_col);
      if (_si % 8 === 0 || _si === _ed.samples.length - 1) {
        _wps.push({ x: _col.x, y: _col.y, z: _col.z });
      }
      if (_sb_wfSegmentCache.colsByLane[_ln]) _sb_wfSegmentCache.colsByLane[_ln].push(_col);
      if ((_si % 8 === 0 || _si === _ed.samples.length - 1) && _sb_wfSegmentCache.waypointsByLane[_ln]) {
        _sb_wfSegmentCache.waypointsByLane[_ln].push({ x: _col.x, y: _col.y, z: _col.z });
      }
    }
    let _mid = _cols.length > 0 ? _cols[Math.floor(_cols.length / 2)] : null;
    let _done = false;
    if (_st && _mid) {
      let _mask = Number(_st.getChunkPassMask(Math.floor(_mid.x) >> 4, Math.floor(_mid.z) >> 4) || 0);
      _done = (_mask & 1) !== 0;
    }
    _sb_wfSegmentCache.segs[_ed.key] = {
      cursor: _done ? _cols.length : 0,
      steps: Math.max(1, _cols.length - 1),
      done: _done,
      wps: _wps,
      cols: _cols,
      x: _cols.length > 0 ? _cols[0].x : 0,
      z: _cols.length > 0 ? _cols[0].z : 0
    };
  }
  _sb_wfSegmentCache.lanesPopulated = true;
}

function _sb_wfAStarPath2D(_ax, _az, _bx, _bz, _isBlockedFn, _colCostFn, _gridStep, _maxExpOpt) {
  let _step = Math.max(8, Number(_gridStep || 24));
  let _maxExp = Math.max(80, Number(_maxExpOpt || 350));
  let _sx = Math.round(_ax / _step);
  let _sz = Math.round(_az / _step);
  let _gx = Math.round(_bx / _step);
  let _gz = Math.round(_bz / _step);
  if (_sx === _gx && _sz === _gz) return [{ x: _ax, z: _az }, { x: _bx, z: _bz }];

  let _pad = 14;
  let _minGx = Math.min(_sx, _gx) - _pad;
  let _maxGx = Math.max(_sx, _gx) + _pad;
  let _minGz = Math.min(_sz, _gz) - _pad;
  let _maxGz = Math.max(_sz, _gz) + _pad;

  let _heap = [];
  let _pushHeap = function (_item) {
    _heap.push(_item);
    let _i = _heap.length - 1;
    while (_i > 0) {
      let _p = (_i - 1) >> 1;
      if (_heap[_p].f <= _heap[_i].f) break;
      let _tmp = _heap[_p]; _heap[_p] = _heap[_i]; _heap[_i] = _tmp;
      _i = _p;
    }
  };
  let _popHeap = function () {
    let _top = _heap[0];
    let _last = _heap.pop();
    if (_heap.length > 0) {
      _heap[0] = _last;
      let _i = 0, _len = _heap.length;
      while (true) {
        let _l = _i * 2 + 1, _r = _l + 1, _best = _i;
        if (_l < _len && _heap[_l].f < _heap[_best].f) _best = _l;
        if (_r < _len && _heap[_r].f < _heap[_best].f) _best = _r;
        if (_best === _i) break;
        let _t = _heap[_i]; _heap[_i] = _heap[_best]; _heap[_best] = _t;
        _i = _best;
      }
    }
    return _top;
  };

  let _gScore = {};
  let _parent = {};
  let _closed = {};
  let _key = function (_ix, _iz) { return (_ix + 100000) * 200000 + (_iz + 100000); };
  let _startK = _key(_sx, _sz);
  _gScore[_startK] = 0;
  _pushHeap({ ix: _sx, iz: _sz, k: _startK, f: Math.sqrt((_gx - _sx) * (_gx - _sx) + (_gz - _sz) * (_gz - _sz)) * _step });

  let _dirs = [
    [1, 0, 1.0], [-1, 0, 1.0], [0, 1, 1.0], [0, -1, 1.0],
    [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]
  ];
  let _expansions = 0;
  let _bestEndKey = _startK;
  let _bestEndH = 1e18;
  let _found = false;

  while (_heap.length > 0 && _expansions < _maxExp) {
    let _cur = _popHeap();
    let _ck = _cur.k;
    if (_closed[_ck]) continue;
    _closed[_ck] = true;
    _expansions++;

    let _hdx = _gx - _cur.ix, _hdz = _gz - _cur.iz;
    let _hCur = _hdx * _hdx + _hdz * _hdz;
    if (_hCur < _bestEndH) { _bestEndH = _hCur; _bestEndKey = _ck; }
    if (_cur.ix === _gx && _cur.iz === _gz) {
      _bestEndKey = _ck;
      _found = true;
      break;
    }
    let _curWx = _cur.ix * _step, _curWz = _cur.iz * _step;
    let _curG = _gScore[_ck];

    for (let _di = 0; _di < _dirs.length; _di++) {
      let _nx = _cur.ix + _dirs[_di][0];
      let _nz = _cur.iz + _dirs[_di][1];
      if (_nx < _minGx || _nx > _maxGx || _nz < _minGz || _nz > _maxGz) continue;
      let _nk = _key(_nx, _nz);
      if (_closed[_nk]) continue;
      let _wx = _nx * _step, _wz = _nz * _step;
      let _nearEnd = (_nx === _gx && _nz === _gz) || (_cur.ix === _sx && _cur.iz === _sz);
      if (!_nearEnd && _isBlockedFn(_wx, _wz)) continue;
      let _stepCost = _dirs[_di][2] * _step + _colCostFn(_curWx, _curWz, _wx, _wz);
      let _tentG = _curG + _stepCost;
      if (_gScore[_nk] === undefined || _tentG < _gScore[_nk]) {
        _gScore[_nk] = _tentG;
        _parent[_nk] = { pk: _ck, ix: _nx, iz: _nz };
        let _hx = _gx - _nx, _hz = _gz - _nz;
        let _h = Math.sqrt(_hx * _hx + _hz * _hz) * _step * 1.05;
        _pushHeap({ ix: _nx, iz: _nz, k: _nk, f: _tentG + _h });
      }
    }
  }

  let _rev = [];
  let _trace = _found ? _key(_gx, _gz) : _bestEndKey;
  let _guard = 0;
  while (_trace !== undefined && _guard < 400) {
    _guard++;
    let _pn = _parent[_trace];
    if (_trace === _startK || !_pn) {
      _rev.push({ x: _sx * _step, z: _sz * _step });
      break;
    }
    _rev.push({ x: _pn.ix * _step, z: _pn.iz * _step });
    _trace = _pn.pk;
  }
  _rev.reverse();
  let _out = [{ x: _ax, z: _az }];
  for (let _i = 1; _i < _rev.length - 1; _i++) {
    _out.push(_rev[_i]);
  }
  _out.push({ x: _bx, z: _bz });
  return _out;
}

function _sb_wfDensifyAndSmoothPolyline(_ctrl, _minTurnRadius, _maxItsOpt, _stepLenOpt) {
  if (!_ctrl || _ctrl.length < 2) return _ctrl || [];
  let _stepLen = Math.max(0.8, Number(_stepLenOpt || 2.5));
  let _N0 = _ctrl.length;
  let _xs = new Array(_N0), _zs = new Array(_N0);
  for (let _i = 0; _i < _N0; _i++) { _xs[_i] = _ctrl[_i].x; _zs[_i] = _ctrl[_i].z; }

  // 3 passes of Chaikin smoothing on flat arrays preserving endpoints (zero object churn in Rhino)
  for (let _pass = 0; _pass < 3; _pass++) {
    let _len = _xs.length;
    let _nx = [_xs[0]], _nz = [_zs[0]];
    for (let _i = 0; _i < _len - 1; _i++) {
      let _x0 = _xs[_i], _z0 = _zs[_i], _x1 = _xs[_i + 1], _z1 = _zs[_i + 1];
      if (_i > 0) { _nx.push(_x0 * 0.75 + _x1 * 0.25); _nz.push(_z0 * 0.75 + _z1 * 0.25); }
      if (_i < _len - 2) { _nx.push(_x0 * 0.25 + _x1 * 0.75); _nz.push(_z0 * 0.25 + _z1 * 0.75); }
    }
    _nx.push(_xs[_len - 1]); _nz.push(_zs[_len - 1]);
    _xs = _nx; _zs = _nz;
  }

  let _resampleFlat = function (_ax, _az, _sp) {
    let _len = _ax.length;
    let _cum = new Array(_len);
    _cum[0] = 0;
    for (let _i = 1; _i < _len; _i++) {
      _cum[_i] = _cum[_i - 1] + Math.hypot(_ax[_i] - _ax[_i - 1], _az[_i] - _az[_i - 1]);
    }
    let _total = Math.max(1.0, _cum[_len - 1]);
    let _steps = Math.max(4, Math.round(_total / _sp));
    let _ox = new Array(_steps + 1), _oz = new Array(_steps + 1);
    let _ri = 0;
    for (let _s = 0; _s <= _steps; _s++) {
      let _td = (_s / _steps) * _total;
      while (_ri < _len - 2 && _cum[_ri + 1] < _td) _ri++;
      let _span = Math.max(1e-6, _cum[_ri + 1] - _cum[_ri]);
      let _f = Math.max(0.0, Math.min(1.0, (_td - _cum[_ri]) / _span));
      _ox[_s] = _ax[_ri] + (_ax[_ri + 1] - _ax[_ri]) * _f;
      _oz[_s] = _az[_ri] + (_az[_ri + 1] - _az[_ri]) * _f;
    }
    return [_ox, _oz];
  };

  let _rs0 = _resampleFlat(_xs, _zs, _stepLen);
  _xs = _rs0[0]; _zs = _rs0[1];

  // Bounded flat-array curvature relaxation (up to 20 iters @ 2.5m with kWins=[2,4,6])
  let _rMin = Math.max(13.5, Number(_minTurnRadius || 12.0));
  let _rTarget = _rMin + 2.5;
  let _rTargetSq4 = _rTarget * _rTarget * 4.0;
  let _kWins = (_stepLen >= 2.0) ? [2, 4, 6] : [5, 10];
  let _maxIts = Math.max(4, Number(_maxItsOpt || 20));
  for (let _it = 0; _it < _maxIts; _it++) {
    let _violations = 0;
    let _len = _xs.length;
    for (let _wi = 0; _wi < _kWins.length; _wi++) {
      let _kWin = _kWins[_wi];
      if (_len <= _kWin * 2 + 2) continue;
      for (let _i = _kWin; _i < _len - _kWin; _i++) {
        let _ax = _xs[_i - _kWin], _az = _zs[_i - _kWin];
        let _bx = _xs[_i], _bz = _zs[_i];
        let _cx = _xs[_i + _kWin], _cz = _zs[_i + _kWin];
        let _dx1 = _bx - _ax, _dz1 = _bz - _az;
        let _dx2 = _cx - _bx, _dz2 = _cz - _bz;
        let _dx3 = _cx - _ax, _dz3 = _cz - _az;
        let _area2 = _dx1 * _dz3 - _dz1 * _dx3;
        let _area2Sq = _area2 * _area2;
        let _needRelax = false;
        let _isSharp = false;
        if (_area2Sq > 1e-8) {
          let _ab2 = _dx1 * _dx1 + _dz1 * _dz1;
          let _bc2 = _dx2 * _dx2 + _dz2 * _dz2;
          let _ca2 = _dx3 * _dx3 + _dz3 * _dz3;
          let _lhs = _ab2 * _bc2 * _ca2;
          let _rhs = _rTargetSq4 * _area2Sq;
          if (_lhs < _rhs) {
            _needRelax = true;
            _isSharp = (_lhs < (_rMin * 0.70) * (_rMin * 0.70) * 4.0 * _area2Sq);
          }
        } else if ((_dx1 * _dx2 + _dz1 * _dz2) < 0) {
          _needRelax = true;
          _isSharp = true;
        }
        if (_needRelax) {
          _violations++;
          let _midX = (_ax + _cx) * 0.5;
          let _midZ = (_az + _cz) * 0.5;
          let _w = _isSharp ? 0.72 : 0.50;
          _xs[_i] = _bx * (1.0 - _w) + _midX * _w;
          _zs[_i] = _bz * (1.0 - _w) + _midZ * _w;
          if (_i - 1 >= 1) { _xs[_i - 1] = _xs[_i - 1] * 0.80 + _midX * 0.20; _zs[_i - 1] = _zs[_i - 1] * 0.80 + _midZ * 0.20; }
          if (_i + 1 < _len - 1) { _xs[_i + 1] = _xs[_i + 1] * 0.80 + _midX * 0.20; _zs[_i + 1] = _zs[_i + 1] * 0.80 + _midZ * 0.20; }
        }
      }
    }
    if ((_it % 7) === 6) {
      let _rs = _resampleFlat(_xs, _zs, _stepLen);
      _xs = _rs[0]; _zs = _rs[1];
    }
    if (_violations === 0 && _it >= 2) break;
  }
  let _kPol = Math.max(2, Math.round(6.0 / _stepLen));
  for (let _fp = 0; _fp < 3; _fp++) {
    let _fixedAny = false;
    let _len = _xs.length;
    for (let _i = _kPol; _i < _len - _kPol; _i++) {
      let _ax = _xs[_i - _kPol], _az = _zs[_i - _kPol];
      let _bx = _xs[_i], _bz = _zs[_i];
      let _cx = _xs[_i + _kPol], _cz = _zs[_i + _kPol];
      let _ab = Math.hypot(_bx - _ax, _bz - _az), _bc = Math.hypot(_cx - _bx, _cz - _bz), _ca = Math.hypot(_cx - _ax, _cz - _az);
      let _area2 = Math.abs((_bx - _ax) * (_cz - _az) - (_bz - _az) * (_cx - _ax));
      let _R = (_area2 > 1e-4) ? ((_ab * _bc * _ca) / (2.0 * _area2)) : 9999.0;
      if (_R < _rTarget) {
        _fixedAny = true;
        let _mx = (_ax + _cx) * 0.5, _mz = (_az + _cz) * 0.5;
        _xs[_i] = _bx * 0.65 + _mx * 0.35;
        _zs[_i] = _bz * 0.65 + _mz * 0.35;
      }
    }
    if (!_fixedAny) break;
  }
  let _rsEnd = _resampleFlat(_xs, _zs, _stepLen);
  _xs = _rsEnd[0]; _zs = _rsEnd[1];
  let _out = new Array(_xs.length);
  for (let _i = 0; _i < _xs.length; _i++) _out[_i] = { x: _xs[_i], z: _zs[_i] };
  return _out;
}

/**
 * Steps 1-9 Pure-Noise 3D Road & Topology Planner (ZERO block placements in Phase 0!)
 */
function _sb_wfPlanPreviewTopology(_srv, _lvl, _hqObj, _citObj, _scale, _seed, _pOpt) {
  let _p = _pOpt || (_srv ? _srv.persistentData : null);
  let _st = _sb_wfStore();
  let _scaleNorm = (String(_scale || (_st ? _st.getScale() : "standard")).toLowerCase() === "full") ? "full" : "standard";
  let _diff = _st ? String(_st.getDifficulty() || "standard") : (_p ? String(_p.getString("sb_difficulty") || "standard") : "standard");

  let _cx = (_hqObj && _hqObj.x !== undefined) ? Math.round(Number(_hqObj.x)) : (_p ? _p.getInt("sb_core_x") : 0);
  let _cy = (_hqObj && _hqObj.y !== undefined) ? Math.round(Number(_hqObj.y)) : (_p && _p.contains("sb_core_y") ? _p.getInt("sb_core_y") : 64);
  let _cz = (_hqObj && _hqObj.z !== undefined) ? Math.round(Number(_hqObj.z)) : (_p ? _p.getInt("sb_core_z") : 0);
  let _hqMode = (_hqObj && _hqObj.mode) ? String(_hqObj.mode) : (_st ? String(_st.getHqMode() || "plains") : "plains");
  let _wallLv = (_hqObj && _hqObj.wall_lv !== undefined) ? Math.max(0, Number(_hqObj.wall_lv)) : (_p ? Math.max(0, _p.getInt("sb_wall_lv")) : 0);

  let _seedNum = Number(_seed || 0) | 0;
  if (_seedNum === 0) {
    _sb_wfTopologyGenCounter++;
    _seedNum = ((_cx * 73856093) ^ (_cz * 19349663) ^ (_sb_wfTopologyGenCounter * 0x45d9f3b)) | 0;
    if (_seedNum === 0) _seedNum = 20260101;
  }
  let _rng = _sb_wfPrng(_seedNum);

  let _citDist = (_scaleNorm === "full") ? (1120 + Math.round(_rng() * 240)) : (960 + Math.round(_rng() * 220));
  let _citAng = _rng() * Math.PI * 2.0;
  let _rx, _rz, _ry;
  if (_citObj && _citObj.x !== undefined && _citObj.z !== undefined) {
    _rx = Math.round(Number(_citObj.x));
    _rz = Math.round(Number(_citObj.z));
    _citDist = Math.max(850, Math.hypot(_rx - _cx, _rz - _cz));
    _citAng = Math.atan2(_rz - _cz, _rx - _cx);
    _ry = (_citObj.y !== undefined) ? Math.round(Number(_citObj.y)) : _cy;
  } else {
    _rx = Math.round(_cx + Math.cos(_citAng) * _citDist);
    _rz = Math.round(_cz + Math.sin(_citAng) * _citDist);
    _ry = _cy;
  }
  let _citRadius = (_citObj && _citObj.radius) ? Number(_citObj.radius) : 38;

  let _noiseMemo = {};
  let _noise1mMemo = {};
  let _coarseMemo = {};
  let _wKeyTop = "";
  if (_lvl && typeof _lvl.getSeed === "function" && typeof _lvl.dimension === "function") {
    try { _wKeyTop = String(_lvl.getSeed()) + "|" + String(_lvl.dimension().location().toString()); } catch (_eWkT) { _wKeyTop = ""; }
  }
  let _nsTop = _sb_wfNoise();
  let _hasScTop = Boolean(_nsTop && typeof _nsTop.sampleColumn === "function");
  let _hasPrefetchTop = Boolean(_nsTop && typeof _nsTop.prefetchColumns === "function");
  let _hasPrefetchCsvTop = Boolean(_nsTop && typeof _nsTop.prefetchColumnsCsv === "function");
  let _pfModeTop = 0; // 0=auto, 1=prefetchColumns, 2=prefetchColumnsCsv, -1=none
  let _prefetchNoiseCols = function (_pxArr, _pzArr) {
    if (!_nsTop || !_lvl || (!_hasPrefetchTop && !_hasPrefetchCsvTop) || !_pxArr || _pxArr.length === 0 || _pfModeTop === -1) return;
    if (_pfModeTop === 0 || _pfModeTop === 1) {
      if (_hasPrefetchTop) {
        try {
          _nsTop.prefetchColumns(_lvl, _pxArr, _pzArr);
          _pfModeTop = 1;
          return;
        } catch (_ePf) {
          _pfModeTop = _hasPrefetchCsvTop ? 2 : -1;
        }
      } else {
        _pfModeTop = 2;
      }
    }
    if (_pfModeTop === 2 && _hasPrefetchCsvTop) {
      try {
        let _csvParts = new Array(_pxArr.length);
        for (let _pi = 0; _pi < _pxArr.length; _pi++) _csvParts[_pi] = _pxArr[_pi] + "," + _pzArr[_pi];
        _nsTop.prefetchColumnsCsv(_lvl, _csvParts.join(";"));
      } catch (_ePfCsv) {
        _pfModeTop = -1;
      }
    }
  };
  let _sample = function (_x, _z) {
    let _mk = (((Math.round(_x) >> 2) + 100000) * 200000 + ((Math.round(_z) >> 2) + 100000));
    let _hit = _noiseMemo[_mk];
    return _hit || _sb_wfSampleColumnNoise(_lvl, _x, _z, _noiseMemo, 2, _wKeyTop, _nsTop, _hasScTop);
  };
  let _sample1m = function (_x, _z) {
    let _mk = ((Math.round(_x) + 100000) * 200000 + (Math.round(_z) + 100000));
    let _hit = _noise1mMemo[_mk];
    return _hit || _sb_wfSampleColumnNoise(_lvl, _x, _z, _noise1mMemo, 0, _wKeyTop, _nsTop, _hasScTop);
  };
  let _sampleCoarse = function (_x, _z) {
    let _mk = (((Math.round(_x) >> 5) + 100000) * 200000 + ((Math.round(_z) >> 5) + 100000));
    let _hit = _coarseMemo[_mk];
    return _hit || _sb_wfSampleColumnNoise(_lvl, _x, _z, _coarseMemo, 5, _wKeyTop, _nsTop, _hasScTop);
  };

  if (!_citObj || _citObj.y === undefined) {
    let _citCol = _sample(_rx, _rz);
    _ry = (_citCol.surfaceKind !== 0) ? Math.max(_citCol.seaLevel, _citCol.waterTopY) + 2 : Math.max(63, Math.min(140, _citCol.oceanFloorY));
  }

  // HQ 4-way 13m gate road departure plaza sockets (N/E/S/W)
  let _wallLvEff = Math.max(_wallLv, _p ? Math.max(0, Number(_p.getInt("sb_wall_lv") || 0)) : 0);
  let _gateR = Math.max(
    148,
    (_p && _p.contains("sb_base_outer_r")) ? Number(_p.getInt("sb_base_outer_r") || 148) : 148,
    (typeof _sb_getWallRadius === "function") ? Number(_sb_getWallRadius(_wallLvEff) || 148) : 148
  );
  let _resolvedHqGates = null;
  if (_hqObj && Array.isArray(_hqObj.gates) && _hqObj.gates.length >= 4) {
    _resolvedHqGates = _hqObj.gates;
  } else if (typeof _sb_getGateSpecs === "function") {
    let _gsList = _sb_getGateSpecs(_cx, _cy, _cz, _wallLvEff, _p);
    if (Array.isArray(_gsList) && _gsList.length >= 4) {
      _resolvedHqGates = [];
      for (let _gsi = 0; _gsi < _gsList.length; _gsi++) {
        let _gsIt = _gsList[_gsi];
        let _dirId = String(_gsIt.dir || _gsIt.id || "").toUpperCase();
        if (_dirId.indexOf("NORTH") !== -1) _dirId = "N";
        else if (_dirId.indexOf("EAST") !== -1) _dirId = "E";
        else if (_dirId.indexOf("SOUTH") !== -1) _dirId = "S";
        else if (_dirId.indexOf("WEST") !== -1) _dirId = "W";
        _resolvedHqGates.push({
          id: _dirId || "S",
          x: (_gsIt.x !== undefined) ? Number(_gsIt.x) : Number(_gsIt.gx),
          y: (_gsIt.y !== undefined) ? Number(_gsIt.y) : Number(_gsIt.gy !== undefined ? _gsIt.gy : _cy),
          z: (_gsIt.z !== undefined) ? Number(_gsIt.z) : Number(_gsIt.gz),
          ux: Number(_gsIt.ux || 0),
          uz: Number(_gsIt.uz || 0)
        });
      }
    }
  }
  let _hqGates = _resolvedHqGates || [
    { id: "N", x: _cx, y: _cy, z: _cz - 118, ux: 0, uz: -1 },
    { id: "E", x: _cx + 146, y: _cy, z: _cz - 2, ux: 1, uz: 0 },
    { id: "S", x: _cx, y: _cy, z: _cz + 126, ux: 0, uz: 1 },
    { id: "W", x: _cx - 146, y: _cy, z: _cz - 2, ux: -1, uz: 0 }
  ];

  // -------------------------------------------------------------------------
  // Step 1: Graph & Lane Topology (standard: 16 nodes / 170-260m; full: 22 nodes; ZERO mine_* spurs)
  // -------------------------------------------------------------------------
  let _nodes = [];
  let _fx = Math.cos(_citAng), _fz = Math.sin(_citAng);
  let _lx = -_fz, _lz = _fx;
  let _seaLvl0 = _sample(_cx, _cz).seaLevel;

  let _evalOutpostTerrain = function (_px, _pz, _stepOpt, _useCoarse) {
    let _stepG = Math.max(6, Number(_stepOpt || 12));
    let _vals = [];
    let _waterHits = 0;
    let _maxWaterTop = _seaLvl0;
    let _totalPts = 0;
    let _sFn = _useCoarse ? _sampleCoarse : _sample;
    if (!_useCoarse && (_hasPrefetchTop || _hasPrefetchCsvTop)) {
      let _pfX = [], _pfZ = [], _pfSeen = {};
      for (let _gx = -12; _gx <= 12; _gx += _stepG) {
        for (let _gz = -12; _gz <= 12; _gz += _stepG) {
          let _ix = Math.round(_px + _gx), _iz = Math.round(_pz + _gz);
          let _mk = (((_ix >> 2) + 100000) * 200000 + ((_iz >> 2) + 100000));
          let _exK = (_ix + 100000) * 200000 + (_iz + 100000);
          if (!_noiseMemo[_mk] && !(_wKeyTop && _SB_WF_COL_MEMO[_exK]) && !_pfSeen[_mk]) {
            _pfSeen[_mk] = true;
            _pfX.push(_ix);
            _pfZ.push(_iz);
          }
        }
      }
      if (_pfX.length >= 16) _prefetchNoiseCols(_pfX, _pfZ);
    }
    for (let _gx = -12; _gx <= 12; _gx += _stepG) {
      for (let _gz = -12; _gz <= 12; _gz += _stepG) {
        _totalPts++;
        let _c = _sFn(_px + _gx, _pz + _gz);
        if (_c.surfaceKind !== 0) {
          _waterHits++;
          if (_c.waterTopY > _maxWaterTop) _maxWaterTop = _c.waterTopY;
        } else {
          _vals.push(_c.oceanFloorY);
        }
      }
    }
    if (_waterHits >= Math.ceil(_totalPts * 0.48) || _vals.length === 0) {
      return { terrain_mode: "sea", y: Math.max(_seaLvl0, _maxWaterTop) + 2, spread: 0, waterHits: _waterHits };
    }
    _vals.sort((a, b) => a - b);
    let _med = _vals[Math.floor(_vals.length / 2)];
    let _spread = _vals[_vals.length - 1] - _vals[0];
    let _tmode = (_spread >= 14 || _med >= _seaLvl0 + 32) ? "mountain" : "plains";
    let _minDryY = Math.max(-56, _seaLvl0 + 1);
    return { terrain_mode: _tmode, y: Math.max(_minDryY, Math.min(145, _med)), spread: _spread, waterHits: _waterHits };
  };

  let _placeOutpost = function (_nomX, _nomZ, _lane, _code, _defOwner, _labelBase, _anchor) {
    let _idx = _nodes.length;
    let _bestX = Math.round(_nomX), _bestZ = Math.round(_nomZ);
    let _bestScore = -1e9;
    let _bestTer = null;
    let _bestSepX = _bestX, _bestSepZ = _bestZ, _bestSep = -1;
    for (let _try = 0; _try < 16; _try++) {
      let _ang = _rng() * Math.PI * 2;
      let _rad = (_try < 6) ? (25 + _rng() * 30) : ((_try < 14) ? (55 + ((_try - 6) / 7) * 120) : (_rng() * 14));
      let _tx = Math.round(_nomX + Math.cos(_ang) * _rad);
      let _tz = Math.round(_nomZ + Math.sin(_ang) * _rad);
      if (Math.hypot(_tx - _cx, _tz - _cz) < 215 || Math.hypot(_tx - _rx, _tz - _rz) < 160) continue;
      if (typeof _sb_isInsideHqFootprintAt === "function" && _sb_isInsideHqFootprintAt(_cx, _cz, _tx - 26, _tz - 26, _tx + 26, _tz + 26, 6)) continue;
      let _minSep = 1e9;
      for (let _ni = 0; _ni < _nodes.length; _ni++) {
        let _d = Math.hypot(_tx - _nodes[_ni].x, _tz - _nodes[_ni].z);
        if (_d < _minSep) _minSep = _d;
      }
      if (_minSep > _bestSep) { _bestSep = _minSep; _bestSepX = _tx; _bestSepZ = _tz; }
      if (_nodes.length > 0 && _minSep < 168) continue;
      let _ter = _evalOutpostTerrain(_tx, _tz, 12, true);
      let _sc = Math.min(_minSep, 260) - _ter.waterHits * 14 - _ter.spread * 2 - _rad * 0.25;
      if (_anchor) {
        let _da = Math.hypot(_tx - _anchor.x, _tz - _anchor.z);
        if (_da < 170) _sc -= (170 - _da) * 4;
        else if (_da > 260) _sc -= (_da - 260) * 3;
        else _sc += 60;
      }
      if (_sc > _bestScore) {
        _bestScore = _sc;
        _bestX = _tx; _bestZ = _tz; _bestTer = _ter;
      }
      if (_ter.waterHits === 0 && _ter.spread <= 8) break;
    }
    if (!_bestTer && _nodes.length > 0 && _bestSep >= 0) {
      _bestX = _bestSepX; _bestZ = _bestSepZ;
    }
    if (typeof _sb_isInsideHqFootprintAt === "function" && _sb_isInsideHqFootprintAt(_cx, _cz, _bestX - 26, _bestZ - 26, _bestX + 26, _bestZ + 26, 6)) {
      let _pdx = _bestX - _cx;
      let _pdz = _bestZ - _cz;
      let _pLen = Math.hypot(_pdx, _pdz);
      if (_pLen < 1) { _pdx = 1; _pdz = 0; _pLen = 1; }
      let _ux = _pdx / _pLen, _uz = _pdz / _pLen;
      for (let _push = 16; _push <= 240; _push += 16) {
        let _px = Math.round(_bestX + _ux * _push);
        let _pz = Math.round(_bestZ + _uz * _push);
        if (!_sb_isInsideHqFootprintAt(_cx, _cz, _px - 26, _pz - 26, _px + 26, _pz + 26, 6)) {
          _bestX = _px; _bestZ = _pz;
          break;
        }
      }
    }
    _bestTer = _evalOutpostTerrain(_bestX, _bestZ, 12, false);
    _nodes.push({
      idx: _idx,
      id: "wf_outpost_" + _idx,
      code: _code,
      name: _labelBase,
      labelBase: _labelBase,
      kind: "outpost",
      lane: _lane,
      is_mining: false,
      crate_tier: 1,
      crate_outputs: ["starfall_bastion:refined_alloy_crate"],
      x: _bestX,
      y: _bestTer.y,
      z: _bestZ,
      terrain_mode: _bestTer.terrain_mode,
      owner: _defOwner,
      defOwner: _defOwner,
      tier: 1,
      main_lv: (_defOwner === "friendly") ? 1 : 0,
      max_hist_lv: (_defOwner === "friendly") ? 1 : 0,
      ruin_lv0: false,
      links: []
    });
    return _idx;
  };

  // Starter friendly perimeter (4 nodes around 307x259 Master HQ at 235-245m, leaving ~70m clean highway outside 146m gate plazas)
  let _f1 = _placeOutpost(_cx + _fx * 245, _cz + _fz * 245, "center", "[F1]", "friendly", "友方先鋒前進哨", null);
  let _f2 = _placeOutpost(_cx + Math.cos(_citAng - Math.PI * 0.48) * 238, _cz + Math.sin(_citAng - Math.PI * 0.48) * 238, "east", "[F2]", "友方左翼警戒哨", null);
  let _f3 = _placeOutpost(_cx + Math.cos(_citAng + Math.PI * 0.48) * 238, _cz + Math.sin(_citAng + Math.PI * 0.48) * 238, "south", "[F3]", "友方右翼警戒哨", null);
  let _f4 = _placeOutpost(_cx - _fx * 235, _cz - _fz * 235, "north", "[F4]", "友方後方支援哨", null);

  let _edges = [];
  let _edgeSeen = {};
  let _addEdge = function (_a, _b, _laneTag, _initLv) {
    if (_a === _b || _edgeSeen[_a + "|" + _b] || _edgeSeen[_b + "|" + _a]) return;
    _edgeSeen[_a + "|" + _b] = true;
    _edgeSeen[_b + "|" + _a] = true;
    _edges.push({
      key: _a + "__" + _b,
      a: _a,
      b: _b,
      lane: _laneTag || "center",
      lv: (_initLv !== undefined) ? _initLv : 0,
      hp: 100,
      severed: false,
      has_bridge: false,
      has_tunnel: false,
      samples: [],
      portals: []
    });
    if (_a.indexOf("op_") === 0) {
      let _ia = parseInt(_a.substring(3), 10);
      if (_nodes[_ia] && _nodes[_ia].links.indexOf(_b) === -1) _nodes[_ia].links.push(_b);
    }
    if (_b.indexOf("op_") === 0) {
      let _ib = parseInt(_b.substring(3), 10);
      if (_nodes[_ib] && _nodes[_ib].links.indexOf(_a) === -1) _nodes[_ib].links.push(_a);
    }
  };

  _addEdge("hq", "op_" + _f1, "center", 1);
  _addEdge("hq", "op_" + _f2, "east", 1);
  _addEdge("hq", "op_" + _f3, "south", 1);
  _addEdge("hq", "op_" + _f4, "north", 1);
  _addEdge("op_" + _f1, "op_" + _f2, "east", 1);
  _addEdge("op_" + _f1, "op_" + _f3, "south", 1);
  _addEdge("op_" + _f2, "op_" + _f4, "north", 1);
  _addEdge("op_" + _f3, "op_" + _f4, "west", 1);

  if (_scaleNorm === "full") {
    // 22-node high-density multi-ring circular/elliptical layout (170-260m spacing)
    let _fracs = [0.27, 0.47, 0.67, 0.86];
    let _cFracs = [0.42, 0.62, 0.81];
    let _aLane = [], _bLane = [], _cLane = [];
    for (let _fi = 0; _fi < _fracs.length; _fi++) {
      let _t = _fracs[_fi];
      let _bow = 220 * Math.sin(Math.PI * _t) + 175;
      let _fwd = _citDist * _t;
      _aLane.push(_placeOutpost(_cx + _fx * _fwd - _lx * _bow, _cz + _fz * _fwd - _lz * _bow, "east", "[A" + (_fi + 1) + "]", "enemy", "左翼第" + (_fi + 1) + "防線哨", _fi === 0 ? _nodes[_f2] : _nodes[_aLane[_fi - 1]]));
      _bLane.push(_placeOutpost(_cx + _fx * _fwd + _lx * _bow, _cz + _fz * _fwd + _lz * _bow, "south", "[B" + (_fi + 1) + "]", "enemy", "右翼第" + (_fi + 1) + "防線哨", _fi === 0 ? _nodes[_f3] : _nodes[_bLane[_fi - 1]]));
    }
    for (let _ci = 0; _ci < _cFracs.length; _ci++) {
      let _tc = _cFracs[_ci];
      let _fwdC = _citDist * _tc;
      let _latC = ((_ci % 2 === 0) ? 1 : -1) * 44;
      _cLane.push(_placeOutpost(_cx + _fx * _fwdC + _lx * _latC, _cz + _fz * _fwdC + _lz * _latC, "center", "[C" + (_ci + 1) + "]", "enemy", "中路第" + (_ci + 1) + "樞紐哨", _ci === 0 ? _nodes[_f1] : _nodes[_cLane[_ci - 1]]));
    }
    let _rN1 = _placeOutpost(_cx - _lx * 380 + _fx * 80, _cz - _lz * 380 + _fz * 80, "north", "[N1]", "enemy", "北環外圍偵察哨", _nodes[_f2]);
    let _rN2 = _placeOutpost(_cx - _lx * 540 + _fx * 240, _cz - _lz * 540 + _fz * 240, "north", "[N2]", "enemy", "北環前線支援哨", _nodes[_rN1]);
    let _rS1 = _placeOutpost(_cx + _lx * 380 + _fx * 80, _cz + _lz * 380 + _fz * 80, "west", "[W1]", "enemy", "南環外圍偵察哨", _nodes[_f3]);
    let _rS2 = _placeOutpost(_cx + _lx * 540 + _fx * 240, _cz + _lz * 540 + _fz * 240, "west", "[W2]", "enemy", "南環前線支援哨", _nodes[_rS1]);
    let _rM1 = _placeOutpost(_cx - _fx * 220 - _lx * 210, _cz - _fz * 220 - _lz * 210, "north", "[R1]", "enemy", "西北外環要衝", _nodes[_f4]);
    let _rM2 = _placeOutpost(_cx - _fx * 220 + _lx * 210, _cz - _fz * 220 + _lz * 210, "west", "[R2]", "enemy", "西南外環要衝", _nodes[_f4]);
    let _rE1 = _placeOutpost(_cx + _fx * (_citDist + 165), _cz + _fz * (_citDist + 165), "center", "[E1]", "enemy", "主堡後方補給要塞", null);

    _addEdge("op_" + _f1, "op_" + _cLane[0], "center", 1);
    _addEdge("op_" + _f2, "op_" + _aLane[0], "east", 1);
    _addEdge("op_" + _f3, "op_" + _bLane[0], "south", 1);
    _addEdge("op_" + _f2, "op_" + _rN1, "north", 0);
    _addEdge("op_" + _rN1, "op_" + _rN2, "north", 0);
    _addEdge("op_" + _rN2, "op_" + _aLane[1], "east", 0);
    _addEdge("op_" + _f3, "op_" + _rS1, "west", 0);
    _addEdge("op_" + _rS1, "op_" + _rS2, "west", 0);
    _addEdge("op_" + _rS2, "op_" + _bLane[1], "south", 0);
    _addEdge("op_" + _f4, "op_" + _rM1, "north", 0);
    _addEdge("op_" + _f4, "op_" + _rM2, "west", 0);
    _addEdge("op_" + _rM1, "op_" + _rN1, "north", 0);
    _addEdge("op_" + _rM2, "op_" + _rS1, "west", 0);

    for (let _fi = 0; _fi < _fracs.length; _fi++) {
      if (_fi > 0) {
        _addEdge("op_" + _aLane[_fi - 1], "op_" + _aLane[_fi], "east", _fi <= 1 ? 1 : 0);
        _addEdge("op_" + _bLane[_fi - 1], "op_" + _bLane[_fi], "south", _fi <= 1 ? 1 : 0);
      }
      let _cRef = _cLane[Math.min(_cLane.length - 1, _fi)];
      _addEdge("op_" + _aLane[_fi], "op_" + _cRef, "east", 0);
      _addEdge("op_" + _bLane[_fi], "op_" + _cRef, "south", 0);
    }
    for (let _ci = 1; _ci < _cLane.length; _ci++) {
      _addEdge("op_" + _cLane[_ci - 1], "op_" + _cLane[_ci], "center", _ci <= 1 ? 1 : 0);
    }
    _addEdge("op_" + _aLane[3], "citadel", "east", 0);
    _addEdge("op_" + _bLane[3], "citadel", "south", 0);
    _addEdge("op_" + _cLane[2], "citadel", "center", 0);
    _addEdge("op_" + _rE1, "citadel", "center", 0);
    _addEdge("op_" + _aLane[3], "op_" + _rE1, "east", 0);
    _addEdge("op_" + _bLane[3], "op_" + _rE1, "south", 0);
  } else {
    // 16-node standard elliptical layout (170-260m spacing)
    let _fracs = [0.28, 0.48, 0.68, 0.86];
    let _cFracs = [0.42, 0.62, 0.81];
    let _aLane = [], _bLane = [], _cLane = [];
    for (let _fi = 0; _fi < _fracs.length; _fi++) {
      let _t = _fracs[_fi];
      let _bow = 200 * Math.sin(Math.PI * _t) + 165;
      let _fwd = _citDist * _t;
      _aLane.push(_placeOutpost(_cx + _fx * _fwd - _lx * _bow, _cz + _fz * _fwd - _lz * _bow, "east", "[A" + (_fi + 1) + "]", "enemy", "左翼第" + (_fi + 1) + "防線哨", _fi === 0 ? _nodes[_f2] : _nodes[_aLane[_fi - 1]]));
      _bLane.push(_placeOutpost(_cx + _fx * _fwd + _lx * _bow, _cz + _fz * _fwd + _lz * _bow, "south", "[B" + (_fi + 1) + "]", "enemy", "右翼第" + (_fi + 1) + "防線哨", _fi === 0 ? _nodes[_f3] : _nodes[_bLane[_fi - 1]]));
    }
    for (let _ci = 0; _ci < _cFracs.length; _ci++) {
      let _tc = _cFracs[_ci];
      let _fwdC = _citDist * _tc;
      let _latC = ((_ci % 2 === 0) ? 1 : -1) * 42;
      _cLane.push(_placeOutpost(_cx + _fx * _fwdC + _lx * _latC, _cz + _fz * _fwdC + _lz * _latC, "center", "[C" + (_ci + 1) + "]", "enemy", "中路第" + (_ci + 1) + "樞紐哨", _ci === 0 ? _nodes[_f1] : _nodes[_cLane[_ci - 1]]));
    }
    let _rRear = _placeOutpost(_cx - _fx * 195 - _lx * 195, _cz - _fz * 195 - _lz * 195, "north", "[R1]", "enemy", "西北側翼前哨", _nodes[_f4]);

    _addEdge("op_" + _f1, "op_" + _cLane[0], "center", 1);
    _addEdge("op_" + _f1, "op_" + _aLane[0], "east", 0);
    _addEdge("op_" + _f1, "op_" + _bLane[0], "south", 0);
    _addEdge("op_" + _f2, "op_" + _aLane[0], "east", 1);
    _addEdge("op_" + _f3, "op_" + _bLane[0], "south", 1);
    _addEdge("op_" + _f4, "op_" + _rRear, "north", 0);
    _addEdge("op_" + _f2, "op_" + _rRear, "north", 0);

    for (let _fi = 0; _fi < _fracs.length; _fi++) {
      if (_fi > 0) {
        _addEdge("op_" + _aLane[_fi - 1], "op_" + _aLane[_fi], "east", 0);
        _addEdge("op_" + _bLane[_fi - 1], "op_" + _bLane[_fi], "south", 0);
      }
      let _cRef = _cLane[Math.min(_cLane.length - 1, _fi)];
      _addEdge("op_" + _aLane[_fi], "op_" + _cRef, "east", 0);
      _addEdge("op_" + _bLane[_fi], "op_" + _cRef, "south", 0);
    }
    for (let _ci = 1; _ci < _cLane.length; _ci++) {
      _addEdge("op_" + _cLane[_ci - 1], "op_" + _cLane[_ci], "center", 0);
    }
    _addEdge("op_" + _aLane[3], "citadel", "east", 0);
    _addEdge("op_" + _bLane[3], "citadel", "south", 0);
    _addEdge("op_" + _cLane[2], "citadel", "center", 0);
  }

  // Ensure every node has degree >= 3 without crossing HQ or Citadel keep-out
  let _segDistPt = function (_ax, _az, _bx, _bz, _px, _pz) {
    let _dx = _bx - _ax, _dz = _bz - _az;
    let _l2 = _dx * _dx + _dz * _dz;
    if (_l2 < 1e-6) return Math.hypot(_px - _ax, _pz - _az);
    let _t = Math.max(0.0, Math.min(1.0, ((_px - _ax) * _dx + (_pz - _az) * _dz) / _l2));
    return Math.hypot(_px - (_ax + _t * _dx), _pz - (_az + _t * _dz));
  };
  for (let _ni = 0; _ni < _nodes.length; _ni++) {
    while (_nodes[_ni].links.length < 3) {
      let _bestJ = -1, _bestD = 1e9;
      for (let _nj = 0; _nj < _nodes.length; _nj++) {
        if (_ni === _nj || _nodes[_ni].links.indexOf("op_" + _nj) !== -1) continue;
        if (_segDistPt(_nodes[_ni].x, _nodes[_ni].z, _nodes[_nj].x, _nodes[_nj].z, _cx, _cz) <= 90) continue;
        if (_segDistPt(_nodes[_ni].x, _nodes[_ni].z, _nodes[_nj].x, _nodes[_nj].z, _rx, _rz) <= 60) continue;
        let _d = Math.hypot(_nodes[_ni].x - _nodes[_nj].x, _nodes[_ni].z - _nodes[_nj].z);
        if (_d < _bestD) { _bestD = _d; _bestJ = _nj; }
      }
      if (_bestJ < 0) break;
      _addEdge("op_" + _ni, "op_" + _bestJ, _nodes[_ni].lane, 0);
    }
  }

  // Smooth T1->T5 gradient by BFS graph distance
  let _hop = {};
  let _q = ["hq"];
  _hop["hq"] = 0;
  let _adj = {};
  for (let _ei = 0; _ei < _edges.length; _ei++) {
    let _ed = _edges[_ei];
    if (!_adj[_ed.a]) _adj[_ed.a] = [];
    if (!_adj[_ed.b]) _adj[_ed.b] = [];
    _adj[_ed.a].push(_ed.b);
    _adj[_ed.b].push(_ed.a);
  }
  let _qh = 0;
  while (_qh < _q.length) {
    let _u = _q[_qh++];
    let _nbs = _adj[_u] || [];
    for (let _k = 0; _k < _nbs.length; _k++) {
      let _v = _nbs[_k];
      if (_hop[_v] === undefined) {
        _hop[_v] = _hop[_u] + 1;
        _q.push(_v);
      }
    }
  }
  let _maxHop = 1;
  for (let _ni = 0; _ni < _nodes.length; _ni++) {
    let _h = _hop["op_" + _ni] || 1;
    if (_h > _maxHop) _maxHop = _h;
  }
  for (let _ni = 0; _ni < _nodes.length; _ni++) {
    let _nd = _nodes[_ni];
    if (_nd.owner === "friendly") {
      _nd.tier = 1;
    } else {
      let _dNorm = Math.max(0.0, Math.min(1.0, ((_hop["op_" + _ni] || 2) - 1) / Math.max(1, _maxHop - 1)));
      if (typeof _sb_computeSmoothOutpostTier === "function") {
        _nd.tier = Math.max(1, Math.min(5, Number(_sb_computeSmoothOutpostTier(_dNorm, 1, _diff))));
      } else {
        _nd.tier = (_dNorm <= 0.22) ? 1 : (_dNorm <= 0.44 ? 2 : (_dNorm <= 0.66 ? 3 : (_dNorm <= 0.84 ? 4 : 5)));
      }
    }
  }

  // Assign 25-30% Mining Outposts (ensuring >= 1 of nearest 3-4 starter friendly outposts is Lv1 mining)
  let _targetMining = Math.max(_scaleNorm === "full" ? 6 : 4, Math.round(_nodes.length * 0.275));
  let _minM = Math.ceil(_nodes.length * 0.25);
  let _maxM = Math.floor(_nodes.length * 0.30);
  if (_targetMining < _minM) _targetMining = _minM;
  if (_targetMining > _maxM && _maxM >= _minM) _targetMining = _maxM;

  _nodes[_f1].is_mining = true;
  _nodes[_f1].crate_tier = 1;
  _nodes[_f1].crate_outputs = ["starfall_bastion:refined_alloy_crate"];
  let _mAssigned = 1;
  let _candIdx = [];
  for (let _ni = 0; _ni < _nodes.length; _ni++) {
    if (_ni !== _f1) _candIdx.push(_ni);
  }
  // Spread evenly across tier buckets
  _candIdx.sort((a, b) => (_nodes[a].tier - _nodes[b].tier) || (a - b));
  let _stride = Math.max(1, Math.floor(_candIdx.length / Math.max(1, _targetMining - 1)));
  for (let _ci = 0; _ci < _candIdx.length && _mAssigned < _targetMining; _ci += _stride) {
    let _ndM = _nodes[_candIdx[_ci]];
    if (!_ndM.is_mining) {
      _ndM.is_mining = true;
      let _ct = Math.max(1, Math.min(4, Math.ceil((_ndM.tier || 1) * 0.8)));
      _ndM.crate_tier = _ct;
      _ndM.crate_outputs = (_ct === 3) ? ["starfall_bastion:ammo_supply_crate"] : ["starfall_bastion:refined_alloy_crate"];
      _mAssigned++;
    }
  }
  for (let _ci = 0; _ci < _candIdx.length && _mAssigned < _targetMining; _ci++) {
    let _ndM2 = _nodes[_candIdx[_ci]];
    if (!_ndM2.is_mining) {
      _ndM2.is_mining = true;
      let _ct2 = Math.max(1, Math.min(4, Math.ceil((_ndM2.tier || 1) * 0.8)));
      _ndM2.crate_tier = _ct2;
      _ndM2.crate_outputs = (_ct2 === 3) ? ["starfall_bastion:ammo_supply_crate"] : ["starfall_bastion:refined_alloy_crate"];
      _mAssigned++;
    }
  }
  if (typeof _sb_assignMiningOutposts === "function") {
    try { _sb_assignMiningOutposts(_nodes, { x: _cx, y: _cy, z: _cz }); } catch (_eAmo) {}
  }

  // -------------------------------------------------------------------------
  // Step 2 & Step 3: Exclusion Buffers + Weighted 2D A* Pathfinding
  // -------------------------------------------------------------------------
  let _HQ_KEEP_OUT = Math.max(168, _gateR + 20); // Master Compound 307x259 octagon + 20m clear buffer
  let _OP_KEEP_OUT = 32 + 14; // Outpost Lv4 (32) + 14m = 46m
  let _CIT_KEEP_OUT = _citRadius + 16; // Citadel (38) + 16m = 54m
  let _opGateRads = new Array(_nodes.length);
  for (let _ni = 0; _ni < _nodes.length; _ni++) {
    let _opR0 = (typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_p, _nodes[_ni], null) : 19;
    _opGateRads[_ni] = Math.max(17, _opR0);
  }

  let _resolveGateSocket = function (_tok, _otherX, _otherZ) {
    let _gateXOf = function (_g) {
      if (!_g) return _cx;
      if (_g.x !== undefined && isFinite(Number(_g.x))) return Number(_g.x);
      if (_g.gx !== undefined && isFinite(Number(_g.gx))) return Number(_g.gx);
      return _cx;
    };
    let _gateZOf = function (_g) {
      if (!_g) return _cz;
      if (_g.z !== undefined && isFinite(Number(_g.z))) return Number(_g.z);
      if (_g.gz !== undefined && isFinite(Number(_g.gz))) return Number(_g.gz);
      return _cz;
    };
    if (_tok === "hq") {
      let _bestG = _hqGates[0] || { gx: _cx + _gateR, gz: _cz, ux: 1, uz: 0 };
      let _bestD = 1e18;
      for (let _gi = 0; _gi < _hqGates.length; _gi++) {
        let _g = _hqGates[_gi];
        if (!_g) continue;
        let _gxV = _gateXOf(_g), _gzV = _gateZOf(_g);
        let _d = Math.hypot(_gxV - _otherX, _gzV - _otherZ);
        if (_d < _bestD) { _bestD = _d; _bestG = _g; }
      }
      let _bgX = _gateXOf(_bestG), _bgZ = _gateZOf(_bestG);
      let _ux = (_bestG && _bestG.ux !== undefined && isFinite(Number(_bestG.ux))) ? Number(_bestG.ux) : Math.sign(_bgX - _cx);
      let _uz = (_bestG && _bestG.uz !== undefined && isFinite(Number(_bestG.uz))) ? Number(_bestG.uz) : Math.sign(_bgZ - _cz);
      if (_ux === 0 && _uz === 0) _ux = 1;
      return {
        gateX: Math.round(_bgX + _ux * 1),
        gateZ: Math.round(_bgZ + _uz * 1),
        guideX: Math.round(_bgX + _ux * 9),
        guideZ: Math.round(_bgZ + _uz * 9),
        entryX: Math.round(_bgX + _ux * 18),
        entryZ: Math.round(_bgZ + _uz * 18),
        y: _cy,
        kind: "hq",
        idx: -1
      };
    }
    if (_tok === "citadel") {
      let _ang = Math.atan2(_otherZ - _rz, _otherX - _rx);
      let _ux = Math.cos(_ang), _uz = Math.sin(_ang);
      let _citMaxC = Math.max(0.01, Math.max(Math.abs(_ux), Math.abs(_uz)));
      let _citGateR = Math.max(_citRadius + 4, Math.ceil(39.0 / _citMaxC));
      let _citEntryR = Math.max(_CIT_KEEP_OUT + 4, Math.ceil(44.0 / _citMaxC));
      return {
        gateX: Math.round(_rx + _ux * _citGateR),
        gateZ: Math.round(_rz + _uz * _citGateR),
        guideX: Math.round(_rx + _ux * (_citGateR + 6)),
        guideZ: Math.round(_rz + _uz * (_citGateR + 6)),
        entryX: Math.round(_rx + _ux * _citEntryR),
        entryZ: Math.round(_rz + _uz * _citEntryR),
        y: _ry,
        kind: "citadel",
        idx: -1
      };
    }
    let _idx = parseInt(_tok.substring(3), 10);
    let _nd = _nodes[_idx];
    let _ang = Math.atan2(_otherZ - _nd.z, _otherX - _nd.x);
    let _ux = Math.cos(_ang), _uz = Math.sin(_ang);
    let _opRad = _opGateRads[_idx] || 19;
    let _opGateR = Math.max(19.5, _opRad + 1.5);
    let _opEntryR = Math.max(_OP_KEEP_OUT + 4, _opGateR + 24);
    return {
      gateX: Math.round(_nd.x + _ux * _opGateR),
      gateZ: Math.round(_nd.z + _uz * _opGateR),
      guideX: Math.round(_nd.x + _ux * (_opGateR + 6)),
      guideZ: Math.round(_nd.z + _uz * (_opGateR + 6)),
      entryX: Math.round(_nd.x + _ux * _opEntryR),
      entryZ: Math.round(_nd.z + _uz * _opEntryR),
      y: _nd.y,
      kind: "outpost",
      idx: _idx
    };
  };

  let _enforceSplineObstacleKeepOut = function (_ptsIn, _edKo, _minTurnROpt) {
    if (!_ptsIn || _ptsIn.length < 3) return _ptsIn;
    let _ptsOut = new Array(_ptsIn.length);
    for (let _i = 0; _i < _ptsIn.length; _i++) _ptsOut[_i] = { x: _ptsIn[_i].x, z: _ptsIn[_i].z };
    let _isHqEdge = (_edKo.a === "hq" || _edKo.b === "hq");
    let _isCitEdge = (_edKo.a === "citadel" || _edKo.b === "citadel");
    let _hqLimKo = _isHqEdge ? (_gateR + 1.2) : _HQ_KEEP_OUT;
    let _hqLimKoSq = _hqLimKo * _hqLimKo;
    let _citEucKo = _isCitEdge ? 40.0 : _CIT_KEEP_OUT;
    let _citChebKo = _isCitEdge ? 38.5 : 42.0;
    let _projectPass = function (_arr) {
      let _pushed = false;
      for (let _k = 1; _k < _arr.length - 1; _k++) {
        let _px = _arr[_k].x, _pz = _arr[_k].z;
        let _dxh = _px - _cx, _dzh = _pz - _cz;
        let _dh2 = _dxh * _dxh + _dzh * _dzh;
        if (_isHqEdge) {
          // Octagonal interior check so N (-118) and S (+126) gate plazas are never pushed outward to r=150
          let _inOctHq = (_dxh >= -134 && _dxh <= 134 && _dzh >= -106 && _dzh <= 114 &&
            (-_dxh - _dzh) <= 194 && (_dxh - _dzh) <= 194 && (-_dxh + _dzh) <= 202 && (_dxh + _dzh) <= 202);
          if (_inOctHq && _dh2 > 1e-6) {
            let _dh = Math.sqrt(_dh2);
            _px = _cx + (_dxh / _dh) * (_dh + 2.0);
            _pz = _cz + (_dzh / _dh) * (_dh + 2.0);
            _pushed = true;
          }
        } else if (_dh2 < _hqLimKoSq && _dh2 > 1e-6) {
          let _dh = Math.sqrt(_dh2);
          _px = _cx + (_dxh / _dh) * (_hqLimKo + 0.5);
          _pz = _cz + (_dzh / _dh) * (_hqLimKo + 0.5);
          _pushed = true;
        }
        let _dxc = _px - _rx, _dzc = _pz - _rz;
        let _dc = Math.hypot(_dxc, _dzc);
        let _dch = Math.max(Math.abs(_dxc), Math.abs(_dzc));
        if ((_dc < _citEucKo || _dch < _citChebKo) && _dc > 1e-6) {
          let _uxC = _dxc / _dc, _uzC = _dzc / _dc;
          let _reqC = Math.max(_citEucKo + 0.5, (_citChebKo + 0.5) / Math.max(0.01, Math.max(Math.abs(_uxC), Math.abs(_uzC))));
          _px = _rx + _uxC * _reqC;
          _pz = _rz + _uzC * _reqC;
          _pushed = true;
        }
        for (let _ni = 0; _ni < _nodes.length; _ni++) {
          let _nd = _nodes[_ni];
          let _isEndOp = (_edKo.a === "op_" + _nd.idx || _edKo.b === "op_" + _nd.idx);
          let _opLim = _isEndOp ? ((_opGateRads[_ni] || 19) + 1.0) : Math.max(_OP_KEEP_OUT, (_opGateRads[_ni] || 19) + 14.0);
          let _dxo = _px - _nd.x, _dzo = _pz - _nd.z;
          if (_dxo > _opLim || _dxo < -_opLim || _dzo > _opLim || _dzo < -_opLim) continue;
          let _do2 = _dxo * _dxo + _dzo * _dzo;
          if (_do2 < _opLim * _opLim && _do2 > 1e-6) {
            let _do = Math.sqrt(_do2);
            _px = _nd.x + (_dxo / _do) * (_opLim + 0.4);
            _pz = _nd.z + (_dzo / _do) * (_opLim + 0.4);
            _pushed = true;
          }
        }
        _arr[_k].x = _px;
        _arr[_k].z = _pz;
      }
      return _pushed;
    };
    if (_projectPass(_ptsOut)) {
      _ptsOut = _sb_wfDensifyAndSmoothPolyline(_ptsOut, Math.max(14.0, _minTurnROpt || 12.0), 6, 2.5);
      if (_projectPass(_ptsOut)) {
        _ptsOut = _sb_wfDensifyAndSmoothPolyline(_ptsOut, Math.max(14.0, _minTurnROpt || 12.0), 3, 2.5);
      }
    }
    return _ptsOut;
  };

  let _rawPolylines = [];
  for (let _ei = 0; _ei < _edges.length; _ei++) {
    let _ed = _edges[_ei];
    let _posA = (_ed.a === "hq") ? { x: _cx, z: _cz } : ((_ed.a === "citadel") ? { x: _rx, z: _rz } : _nodes[parseInt(_ed.a.substring(3), 10)]);
    let _posB = (_ed.b === "hq") ? { x: _cx, z: _cz } : ((_ed.b === "citadel") ? { x: _rx, z: _rz } : _nodes[parseInt(_ed.b.substring(3), 10)]);
    let _sockA = _resolveGateSocket(_ed.a, _posB.x, _posB.z);
    let _sockB = _resolveGateSocket(_ed.b, _posA.x, _posA.z);

    let _HQ_KO_SQ = _HQ_KEEP_OUT * _HQ_KEEP_OUT;
    let _CIT_KO_SQ = _CIT_KEEP_OUT * _CIT_KEEP_OUT;
    let _OP_KO_SQ = _OP_KEEP_OUT * _OP_KEEP_OUT;
    let _isBlockedAStar = function (_wx, _wz) {
      let _dHx = _wx - _cx, _dHz = _wz - _cz;
      if (_dHx * _dHx + _dHz * _dHz < _HQ_KO_SQ) return true;
      let _dCx = _wx - _rx, _dCz = _wz - _rz;
      if (_dCx * _dCx + _dCz * _dCz < _CIT_KO_SQ || Math.max(Math.abs(_dCx), Math.abs(_dCz)) < 42.0) return true;
      for (let _ni = 0; _ni < _nodes.length; _ni++) {
        let _nd = _nodes[_ni];
        let _opKoR = Math.max(_OP_KEEP_OUT, (_opGateRads[_ni] || 19) + 14.0);
        let _dx = _wx - _nd.x, _dz = _wz - _nd.z;
        if (_dx > _opKoR || _dx < -_opKoR || _dz > _opKoR || _dz < -_opKoR) continue;
        let _d2 = _dx * _dx + _dz * _dz;
        if (_ni === _sockA.idx || _ni === _sockB.idx) {
          let _endKo = Math.max(28.0, (_opGateRads[_ni] || 19) + 10.0);
          if (_d2 < _endKo * _endKo) return true;
          continue;
        }
        if (_d2 < _opKoR * _opKoR) return true;
      }
      return false;
    };
    let _colCostAStar = function (_x0, _z0, _x1, _z1) {
      let _c0 = _sampleCoarse(_x0, _z0);
      let _c1 = _sampleCoarse(_x1, _z1);
      let _slopeCost = Math.abs(_c1.oceanFloorY - _c0.oceanFloorY) * 2.2;
      let _waterCost = (_c1.surfaceKind !== 0) ? 42.0 : 0.0;
      return _slopeCost + _waterCost;
    };

    let _astarPts = _sb_wfAStarPath2D(_sockA.entryX, _sockA.entryZ, _sockB.entryX, _sockB.entryZ, _isBlockedAStar, _colCostAStar, 40, 220);
    let _ctrl = [{ x: _sockA.gateX, z: _sockA.gateZ }];
    if (_sockA.guideX !== undefined) _ctrl.push({ x: _sockA.guideX, z: _sockA.guideZ });
    for (let _ai = 0; _ai < _astarPts.length; _ai++) _ctrl.push(_astarPts[_ai]);
    if (_sockB.guideX !== undefined) _ctrl.push({ x: _sockB.guideX, z: _sockB.guideZ });
    _ctrl.push({ x: _sockB.gateX, z: _sockB.gateZ });

    // Step 4: Curvature & Turn Radius Smoothing at 2.5m planning resolution (>=12m mountain / >=18m open)
    let _midCol = _sampleCoarse((_sockA.entryX + _sockB.entryX) * 0.5, (_sockA.entryZ + _sockB.entryZ) * 0.5);
    let _isOpen = (_midCol.surfaceKind === 0 && Math.abs(_sockB.y - _sockA.y) <= 10);
    let _minTurnR = _isOpen ? 18.0 : 12.0;
    let _dense = _sb_wfDensifyAndSmoothPolyline(_ctrl, _minTurnR, 20, 2.5);
    _dense = _enforceSplineObstacleKeepOut(_dense, _ed, _minTurnR);
    _rawPolylines.push({ edge: _ed, sockA: _sockA, sockB: _sockB, pts: _dense, minTurnR: _minTurnR });
  }

  // Step 4b: <30 deg grazing Y-merge at shared endpoints (strictly outside keep-out buffers, re-smoothed to avoid spacing jumps/kinks)
  let _isInsideAnyKeepOut = function (_wx, _wz, _marginOpt) {
    let _m = Number(_marginOpt || 0);
    let _hLim = _HQ_KEEP_OUT + _m;
    let _dxh = _wx - _cx, _dzh = _wz - _cz;
    if (_dxh * _dxh + _dzh * _dzh < _hLim * _hLim) return true;
    let _cLim = _CIT_KEEP_OUT + _m;
    let _dxc = _wx - _rx, _dzc = _wz - _rz;
    if (_dxc * _dxc + _dzc * _dzc < _cLim * _cLim) return true;
    let _oLim = _OP_KEEP_OUT + _m, _oLimSq = _oLim * _oLim;
    for (let _ni = 0; _ni < _nodes.length; _ni++) {
      let _nd = _nodes[_ni];
      let _dx = _wx - _nd.x, _dz = _wz - _nd.z;
      if (_dx > _oLim || _dx < -_oLim || _dz > _oLim || _dz < -_oLim) continue;
      if (_dx * _dx + _dz * _dz < _oLimSq) return true;
    }
    return false;
  };
  let _byEndpoint = {};
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    let _rp = _rawPolylines[_ei];
    if (!_byEndpoint[_rp.edge.a]) _byEndpoint[_rp.edge.a] = [];
    if (!_byEndpoint[_rp.edge.b]) _byEndpoint[_rp.edge.b] = [];
    _byEndpoint[_rp.edge.a].push({ idx: _ei, fromStart: true });
    _byEndpoint[_rp.edge.b].push({ idx: _ei, fromStart: false });
  }
  let _mergeTouched = {};
  let _epKeys = Object.keys(_byEndpoint);
  for (let _ki = 0; _ki < _epKeys.length; _ki++) {
    let _list = _byEndpoint[_epKeys[_ki]];
    if (_list.length < 2) continue;
    for (let _i = 0; _i < _list.length; _i++) {
      for (let _j = _i + 1; _j < _list.length; _j++) {
        let _r1 = _rawPolylines[_list[_i].idx], _r2 = _rawPolylines[_list[_j].idx];
        let _p1 = _r1.pts, _p2 = _r2.pts;
        if (_p1.length < 28 || _p2.length < 28) continue;
        let _s1 = _list[_i].fromStart ? 0 : (_p1.length - 1);
        let _dir1 = _list[_i].fromStart ? 1 : -1;
        let _s2 = _list[_j].fromStart ? 0 : (_p2.length - 1);
        let _dir2 = _list[_j].fromStart ? 1 : -1;
        let _o1 = 0, _o2 = 0;
        while (_o1 < _p1.length - 12 && _isInsideAnyKeepOut(_p1[_s1 + _dir1 * _o1].x, _p1[_s1 + _dir1 * _o1].z, 0)) _o1++;
        while (_o2 < _p2.length - 12 && _isInsideAnyKeepOut(_p2[_s2 + _dir2 * _o2].x, _p2[_s2 + _dir2 * _o2].z, 0)) _o2++;
        let _i1a = _s1 + _dir1 * _o1;
        let _i1b = _s1 + _dir1 * (_o1 + 10);
        let _i2a = _s2 + _dir2 * _o2;
        let _i2b = _s2 + _dir2 * (_o2 + 10);
        if (_i1a < 0 || _i1a >= _p1.length || _i1b < 0 || _i1b >= _p1.length || _i2a < 0 || _i2a >= _p2.length || _i2b < 0 || _i2b >= _p2.length) continue;
        let _a1 = Math.atan2(_p1[_i1b].z - _p1[_i1a].z, _p1[_i1b].x - _p1[_i1a].x);
        let _a2 = Math.atan2(_p2[_i2b].z - _p2[_i2a].z, _p2[_i2b].x - _p2[_i2a].x);
        let _angDiff = Math.abs(Math.atan2(Math.sin(_a1 - _a2), Math.cos(_a1 - _a2)));
        if (_angDiff < (Math.PI / 6.0)) {
          let _K = 12;
          for (let _k = 0; _k <= _K; _k++) {
            let _idx1 = _s1 + _dir1 * (_o1 + _k);
            let _idx2 = _s2 + _dir2 * (_o2 + _k);
            if (_idx1 < 1 || _idx1 >= _p1.length - 1 || _idx2 < 1 || _idx2 >= _p2.length - 1) break;
            let _mx = (_p1[_idx1].x + _p2[_idx2].x) * 0.5;
            let _mz = (_p1[_idx1].z + _p2[_idx2].z) * 0.5;
            if (_isInsideAnyKeepOut(_mx, _mz, 0)) continue;
            // Raised cosine envelope: 0 at keep-out edge -> peaks smoothly at 1 -> 0 at divergence
            let _w = 0.5 * (1.0 - Math.cos((2.0 * Math.PI * _k) / _K));
            _p1[_idx1].x = _p1[_idx1].x * (1.0 - _w) + _mx * _w;
            _p1[_idx1].z = _p1[_idx1].z * (1.0 - _w) + _mz * _w;
            _p2[_idx2].x = _p2[_idx2].x * (1.0 - _w) + _mx * _w;
            _p2[_idx2].z = _p2[_idx2].z * (1.0 - _w) + _mz * _w;
            _mergeTouched[_list[_i].idx] = true;
            _mergeTouched[_list[_j].idx] = true;
          }
        }
      }
    }
  }
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    if (_mergeTouched[_ei]) {
      _rawPolylines[_ei].pts = _enforceSplineObstacleKeepOut(
        _sb_wfDensifyAndSmoothPolyline(_rawPolylines[_ei].pts, _rawPolylines[_ei].minTurnR || 12.0, 6, 2.5),
        _rawPolylines[_ei].edge,
        _rawPolylines[_ei].minTurnR || 12.0
      );
    }
  }

  // -------------------------------------------------------------------------
  // Step 6 (Initial Profile) -> Step 5 (Roundabout Consolidation) -> Step 7 (1:3/1:2 Spline & Delta-Y Solver)
  // -------------------------------------------------------------------------
  let _minBuildY = -64;
  try { if (_lvl && typeof _lvl.getMinBuildHeight === "function") _minBuildY = Number(_lvl.getMinBuildHeight()); } catch (_eMb) {}
  let _minFloorLimit = Math.max(_minBuildY + 8, _seaLvl0 + 1); // bedrock+3..8 & >= seaLevel + 1 (64)
  let _buildStep6Profile = function (_rp) {
    let _pts = _rp.pts;
    let _S = _pts.length - 1;
    let _cumD = new Array(_S + 1);
    _cumD[0] = 0;
    let _minX = 1e9, _maxX = -1e9, _minZ = 1e9, _maxZ = -1e9;
    for (let _s = 0; _s <= _S; _s++) {
      let _px = _pts[_s].x, _pz = _pts[_s].z;
      if (_px < _minX) _minX = _px;
      if (_px > _maxX) _maxX = _px;
      if (_pz < _minZ) _minZ = _pz;
      if (_pz > _maxZ) _maxZ = _pz;
      if (_s > 0) {
        _cumD[_s] = _cumD[_s - 1] + Math.hypot(_px - _pts[_s - 1].x, _pz - _pts[_s - 1].z);
      }
    }
    _rp.cumD = _cumD;
    _rp.bbox = { minX: _minX, maxX: _maxX, minZ: _minZ, maxZ: _maxZ };
    let _totalLen = Math.max(1.0, _cumD[_S]);
    let _yA = Math.max(_minFloorLimit, _rp.sockA.y);
    let _yB = Math.max(_minFloorLimit, _rp.sockB.y);
    let _rawY = new Array(_S + 1);
    let _cols = new Array(_S + 1);
    if (_hasPrefetchTop || _hasPrefetchCsvTop) {
      let _pfX = [], _pfZ = [], _pfSeen = {};
      for (let _s = 0; _s <= _S; _s++) {
        let _ix = Math.round(_pts[_s].x), _iz = Math.round(_pts[_s].z);
        let _mk = (((_ix >> 2) + 100000) * 200000 + ((_iz >> 2) + 100000));
        let _exK = (_ix + 100000) * 200000 + (_iz + 100000);
        if (!_noiseMemo[_mk] && !(_wKeyTop && _SB_WF_COL_MEMO[_exK]) && !_pfSeen[_mk]) {
          _pfSeen[_mk] = true;
          _pfX.push(_ix);
          _pfZ.push(_iz);
        }
      }
      if (_pfX.length > 0) _prefetchNoiseCols(_pfX, _pfZ);
    }
    for (let _s = 0; _s <= _S; _s++) {
      let _c = _sample(_pts[_s].x, _pts[_s].z);
      _cols[_s] = _c;
      let _t = _cumD[_s] / _totalLen;
      let _linY = Math.round(_yA + (_yB - _yA) * _t);
      if (_c.surfaceKind !== 0) {
        _rawY[_s] = Math.max(_minFloorLimit, Math.max(_linY, Math.max(_c.seaLevel, _c.waterTopY) + 2));
      } else {
        let _gy = _c.oceanFloorY;
        if ((_gy - _linY) >= 10 || (_linY - _gy) >= 10) {
          _rawY[_s] = Math.max(_minFloorLimit, _linY);
        } else {
          _rawY[_s] = Math.max(_minFloorLimit, Math.round(_linY * 0.25 + _gy * 0.75));
        }
      }
    }
    let _needSlope = Math.abs(_yB - _yA) / _totalLen;
    let _horizPerVert = (_needSlope > 0.28) ? 2 : 3;
    let _deck = new Array(_S + 1);
    _deck[0] = _yA;
    for (let _s = 1; _s < _S; _s++) {
      let _sum = 0, _cnt = 0;
      for (let _k = Math.max(0, _s - 2); _k <= Math.min(_S, _s + 2); _k++) { _sum += _rawY[_k]; _cnt++; }
      let _want = Math.round(_sum / _cnt);
      if (_cols[_s].surfaceKind !== 0) {
        _want = Math.max(_want, Math.max(_cols[_s].seaLevel, _cols[_s].waterTopY) + 2);
      }
      _deck[_s] = Math.max(_minFloorLimit, _want);
    }
    _deck[_S] = _yB;
    if (_S >= 3) {
      _deck[1] = _yA;
      _deck[_S - 1] = _yB;
    }
    _rp.deck = _deck;
    _rp.cols = _cols;
    _rp.horizPerVert = _horizPerVert;
  };
  if (_hasPrefetchTop || _hasPrefetchCsvTop) {
    let _pfX6 = [], _pfZ6 = [], _pfSeen6 = {};
    for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
      let _pts6 = _rawPolylines[_ei].pts;
      for (let _s = 0; _s < _pts6.length; _s++) {
        let _ix = Math.round(_pts6[_s].x), _iz = Math.round(_pts6[_s].z);
        let _mk = (((_ix >> 2) + 100000) * 200000 + ((_iz >> 2) + 100000));
        let _exK = (_ix + 100000) * 200000 + (_iz + 100000);
        if (!_noiseMemo[_mk] && !(_wKeyTop && _SB_WF_COL_MEMO[_exK]) && !_pfSeen6[_mk]) {
          _pfSeen6[_mk] = true;
          _pfX6.push(_ix);
          _pfZ6.push(_iz);
        }
      }
    }
    if (_pfX6.length > 0) _prefetchNoiseCols(_pfX6, _pfZ6);
  }
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    _buildStep6Profile(_rawPolylines[_ei]);
  }

  // Step 5: Spatial-hashed Roundabout Consolidation (multi-edge cell list + keep-out cell skip -> ~3ms!)
  let _gridCell = function (_gx, _gz) { return (_gx + 10000) * 20000 + (_gz + 10000); };
  let _ptGrid = {};
  let _ptCellMeta = {};
  let _multiCells5 = [];
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    let _ptsG = _rawPolylines[_ei].pts;
    for (let _s = 1; _s < _ptsG.length - 1; _s++) {
      let _gk = _gridCell(Math.floor(_ptsG[_s].x) >> 4, Math.floor(_ptsG[_s].z) >> 4);
      let _arr = _ptGrid[_gk];
      if (!_arr) { _arr = []; _ptGrid[_gk] = _arr; _ptCellMeta[_gk] = _ei; }
      else if (_ptCellMeta[_gk] !== _ei && _ptCellMeta[_gk] !== -1) { _ptCellMeta[_gk] = -1; _multiCells5.push(_gk); }
      _arr.push({ e: _ei, s: _s, x: _ptsG[_s].x, z: _ptsG[_s].z });
    }
  }
  let _crossings = [];
  let _crossSeen = {};
  for (let _gki = 0; _gki < _multiCells5.length; _gki++) {
    let _arr = _ptGrid[_multiCells5[_gki]];
    if (!_arr || _arr.length < 2) continue;
    if (_isInsideAnyKeepOut(_arr[0].x, _arr[0].z, -8)) continue;
    for (let _ai = 0; _ai < _arr.length; _ai += 2) {
      let _a = _arr[_ai];
      if (_a.s < 4 || _a.s >= _rawPolylines[_a.e].pts.length - 4) continue;
      for (let _bi = _ai + 1; _bi < _arr.length; _bi += 2) {
        let _b = _arr[_bi];
        if (_a.e === _b.e || _b.s < 4 || _b.s >= _rawPolylines[_b.e].pts.length - 4) continue;
        let _e1 = Math.min(_a.e, _b.e), _e2 = Math.max(_a.e, _b.e);
        let _pairKey = _e1 * 1000 + _e2;
        if (_crossSeen[_pairKey]) continue;
        let _dx = _a.x - _b.x, _dz = _a.z - _b.z;
        if (_dx * _dx + _dz * _dz <= 36.0) {
          let _mxC = (_a.x + _b.x) * 0.5, _mzC = (_a.z + _b.z) * 0.5;
          if (_isInsideAnyKeepOut(_mxC, _mzC, 12)) continue;
          let _pts1 = _rawPolylines[_a.e].pts, _i = _a.s;
          let _pts2 = _rawPolylines[_b.e].pts, _j = _b.s;
          let _ax1 = _pts1[Math.min(_pts1.length - 1, _i + 1)].x - _pts1[Math.max(0, _i - 1)].x;
          let _az1 = _pts1[Math.min(_pts1.length - 1, _i + 1)].z - _pts1[Math.max(0, _i - 1)].z;
          let _ax2 = _pts2[Math.min(_pts2.length - 1, _j + 1)].x - _pts2[Math.max(0, _j - 1)].x;
          let _az2 = _pts2[Math.min(_pts2.length - 1, _j + 1)].z - _pts2[Math.max(0, _j - 1)].z;
          let _angC = Math.abs(Math.atan2(_ax1 * _az2 - _az1 * _ax2, _ax1 * _ax2 + _az1 * _az2));
          if (_angC < 0.35 || _angC > (Math.PI - 0.35)) continue;
          let _dyC = Math.abs(_rawPolylines[_a.e].deck[_i] - _rawPolylines[_b.e].deck[_j]);
          let _yAvgC = Math.round((_rawPolylines[_a.e].deck[_i] + _rawPolylines[_b.e].deck[_j]) * 0.5);
          _crossings.push({ x: _mxC, z: _mzC, e1: _e1, e2: _e2, dy: _dyC, yAvg: _yAvgC });
          _crossSeen[_pairKey] = true;
        }
      }
    }
  }
  let _roundabouts = [];
  let _usedCross = {};
  for (let _ci = 0; _ci < _crossings.length; _ci++) {
    if (_usedCross[_ci]) continue;
    let _cluster = [_crossings[_ci]];
    _usedCross[_ci] = true;
    for (let _cj = _ci + 1; _cj < _crossings.length; _cj++) {
      if (_usedCross[_cj]) continue;
      if (Math.hypot(_crossings[_cj].x - _crossings[_ci].x, _crossings[_cj].z - _crossings[_ci].z) <= 20.0) {
        _cluster.push(_crossings[_cj]);
        _usedCross[_cj] = true;
      }
    }
    let _sumX = 0, _sumZ = 0, _sumY = 0, _minDyC = 999;
    for (let _k = 0; _k < _cluster.length; _k++) {
      _sumX += _cluster[_k].x; _sumZ += _cluster[_k].z;
      _sumY += (_cluster[_k].yAvg !== undefined ? _cluster[_k].yAvg : 72);
      if (_cluster[_k].dy < _minDyC) _minDyC = _cluster[_k].dy;
    }
    let _rxRb = Math.round(_sumX / _cluster.length);
    let _rzRb = Math.round(_sumZ / _cluster.length);
    if (_isInsideAnyKeepOut(_rxRb, _rzRb, 12)) continue;
    let _rbCol = _sample(_rxRb, _rzRb);
    let _offshore = (_rbCol.surfaceKind !== 0);
    // Single 2-edge dry crossings with |dY| >= 8 remain grade-separated overpasses
    if (_cluster.length === 1 && !_offshore && _minDyC >= 8) continue;
    let _rbDeckY = Math.round(_sumY / _cluster.length);
    let _ryRb = _offshore ? Math.max(_rbCol.seaLevel, _rbCol.waterTopY) + 2 : Math.max(_minFloorLimit, Math.min(145, _rbDeckY));
    let _tooCloseRb = false;
    for (let _rbi0 = 0; _rbi0 < _roundabouts.length; _rbi0++) {
      if (Math.hypot(_rxRb - _roundabouts[_rbi0].x, _rzRb - _roundabouts[_rbi0].z) < 115.0) { _tooCloseRb = true; break; }
    }
    if (_tooCloseRb) continue;
    _roundabouts.push({
      id: "rb_" + _roundabouts.length,
      x: _rxRb,
      y: _ryRb,
      z: _rzRb,
      radius: 17,
      offshore: _offshore,
      bunker_nbt: "starfall_architect:road_roundabout_bunker"
    });
  }

  // Step 5b: Route edge centerlines onto a smooth tangent r=14.2m ring arc around roundabouts so parts/road_roundabout_bunker stays 100% intact with zero road head strikes & minTurnR >= 12.0m
  if (_roundabouts.length > 0) {
    let _rbTouched = {};
    let _R_RING = 14.2;
    for (let _rbi = 0; _rbi < _roundabouts.length; _rbi++) {
      let _rb = _roundabouts[_rbi];
      for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
        let _rp = _rawPolylines[_ei];
        let _bb = _rp.bbox;
        if (_bb && (_rb.x + 18 < _bb.minX || _rb.x - 18 > _bb.maxX || _rb.z + 18 < _bb.minZ || _rb.z - 18 > _bb.maxZ)) continue;
        let _pts = _rp.pts, _dk = _rp.deck;
        let _bestS = -1, _bestD2 = 13.5 * 13.5;
        for (let _s = 1; _s < _pts.length - 1; _s++) {
          let _dx = _pts[_s].x - _rb.x, _dz = _pts[_s].z - _rb.z;
          let _d2 = _dx * _dx + _dz * _dz;
          if (_d2 < _bestD2 && Math.abs(_dk[_s] - _rb.y) <= 5) {
            _bestD2 = _d2;
            _bestS = _s;
          }
        }
        if (_bestS < 0) continue;
        let _sEnter = _bestS;
        while (_sEnter > 6 && Math.hypot(_pts[_sEnter].x - _rb.x, _pts[_sEnter].z - _rb.z) < 24.0) _sEnter--;
        let _sExit = _bestS;
        while (_sExit < _pts.length - 7 && Math.hypot(_pts[_sExit].x - _rb.x, _pts[_sExit].z - _rb.z) < 24.0) _sExit++;
        if (_sExit <= _sEnter + 2) continue;
        let _pIn = _pts[_sEnter], _pOut = _pts[_sExit];
        let _dIn = Math.hypot(_pIn.x - _rb.x, _pIn.z - _rb.z);
        let _dOut = Math.hypot(_pOut.x - _rb.x, _pOut.z - _rb.z);
        if (_dIn <= _R_RING + 1.0 || _dOut <= _R_RING + 1.0) continue;
        let _aIn = Math.atan2(_pIn.z - _rb.z, _pIn.x - _rb.x);
        let _aOut = Math.atan2(_pOut.z - _rb.z, _pOut.x - _rb.x);
        let _phiIn = Math.acos(_R_RING / _dIn);
        let _phiOut = Math.acos(_R_RING / _dOut);
        let _t1 = _aIn + _phiIn, _t2 = _aOut - _phiOut;
        let _swCCW = ((_t2 - _t1) % (2.0 * Math.PI) + 2.0 * Math.PI) % (2.0 * Math.PI);
        let _u1 = _aIn - _phiIn, _u2 = _aOut + _phiOut;
        let _swCW = ((_u1 - _u2) % (2.0 * Math.PI) + 2.0 * Math.PI) % (2.0 * Math.PI);
        let _dir = (_swCCW <= _swCW) ? 1 : -1;
        let _angStart = (_dir > 0) ? _t1 : _u1;
        let _sweep = (_dir > 0) ? _swCCW : _swCW;
        let _tIn = { x: _rb.x + Math.cos(_angStart) * _R_RING, z: _rb.z + Math.sin(_angStart) * _R_RING };
        let _angEnd = _angStart + _dir * _sweep;
        let _tOut = { x: _rb.x + Math.cos(_angEnd) * _R_RING, z: _rb.z + Math.sin(_angEnd) * _R_RING };
        let _arcPts = [];
        let _nIn = Math.max(2, Math.round(Math.hypot(_tIn.x - _pIn.x, _tIn.z - _pIn.z) / 2.5));
        for (let _k = 0; _k < _nIn; _k++) {
          let _f = _k / _nIn;
          _arcPts.push({ x: _pIn.x + (_tIn.x - _pIn.x) * _f, z: _pIn.z + (_tIn.z - _pIn.z) * _f });
        }
        let _nArc = Math.max(2, Math.round((_sweep * _R_RING) / 2.5));
        for (let _k = 0; _k <= _nArc; _k++) {
          let _a = _angStart + _dir * _sweep * (_k / _nArc);
          _arcPts.push({ x: _rb.x + Math.cos(_a) * _R_RING, z: _rb.z + Math.sin(_a) * _R_RING });
        }
        let _nOut = Math.max(2, Math.round(Math.hypot(_pOut.x - _tOut.x, _pOut.z - _tOut.z) / 2.5));
        for (let _k = 1; _k <= _nOut; _k++) {
          let _f = _k / _nOut;
          _arcPts.push({ x: _tOut.x + (_pOut.x - _tOut.x) * _f, z: _tOut.z + (_pOut.z - _tOut.z) * _f });
        }
        let _newPts = _pts.slice(0, _sEnter).concat(_arcPts, _pts.slice(_sExit + 1));
        _newPts = _sb_wfDensifyAndSmoothPolyline(_newPts, 14.0, 5, 2.5);
        for (let _k = 1; _k < _newPts.length - 1; _k++) {
          let _dx = _newPts[_k].x - _rb.x, _dz = _newPts[_k].z - _rb.z;
          let _d = Math.hypot(_dx, _dz);
          if (_d < 13.4 && _d > 1e-4) {
            _newPts[_k].x = _rb.x + (_dx / _d) * 13.6;
            _newPts[_k].z = _rb.z + (_dz / _d) * 13.6;
          }
        }
        _newPts = _sb_wfDensifyAndSmoothPolyline(_newPts, 14.0, 2, 2.5);
        _newPts = _enforceSplineObstacleKeepOut(_newPts, _rp.edge, _rp.minTurnR || 14.0);
        _rp.pts = _newPts;
        _rbTouched[_ei] = true;
      }
    }
    let _anyRbTouched = false;
    for (let _ekR in _rbTouched) {
      _anyRbTouched = true;
      _buildStep6Profile(_rawPolylines[Number(_ekR)]);
    }
    if (_anyRbTouched) {
      _ptGrid = {};
      _ptCellMeta = {};
      for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
        let _ptsG = _rawPolylines[_ei].pts;
        for (let _s = 1; _s < _ptsG.length - 1; _s++) {
          let _gk = _gridCell(Math.floor(_ptsG[_s].x) >> 4, Math.floor(_ptsG[_s].z) >> 4);
          let _arr = _ptGrid[_gk];
          if (!_arr) { _arr = []; _ptGrid[_gk] = _arr; }
          _arr.push({ e: _ei, s: _s, x: _ptsG[_s].x, z: _ptsG[_s].z });
        }
      }
    }
  }

  // True horizontal-arc-distance slope clamp: inductive 1:H pass (curve-scaled inner-arc run + dupXZ_diffY=0 + 3m chord <= 0.50)
  let _clampEdgeSlope = function (_rp, _pinMaskOpt, _is1mFinal) {
    let _d = _rp.deck, _S = _d.length - 1;
    let _pts = _rp.pts;
    let _cumD = _rp.cumD;
    if (!_cumD) {
      _cumD = new Array(_S + 1);
      _cumD[0] = 0;
      for (let _s = 1; _s <= _S; _s++) {
        _cumD[_s] = _cumD[_s - 1] + Math.hypot(_pts[_s].x - _pts[_s - 1].x, _pts[_s].z - _pts[_s - 1].z);
      }
      _rp.cumD = _cumD;
    }
    _d[0] = Math.max(_minFloorLimit, _d[0]);
    _d[_S] = Math.max(_minFloorLimit, _d[_S]);
    let _pins = [{ idx: 0, y: _d[0] }];
    let _acceptedPins = {};
    if (_pinMaskOpt) {
      for (let _s = 1; _s < _S; _s++) {
        if (_pinMaskOpt[_s] !== undefined) {
          let _py = Math.max(_minFloorLimit, _pinMaskOpt[_s]);
          let _prevP = _pins[_pins.length - 1];
          let _maxDropPrev = Math.floor((_cumD[_s] - _cumD[_prevP.idx]) / 3.05);
          let _maxDropS = Math.floor((_cumD[_S] - _cumD[_s]) / 3.05);
          if (Math.abs(_py - _prevP.y) <= _maxDropPrev && Math.abs(_py - _d[_S]) <= _maxDropS) {
            _d[_s] = _py;
            _pins.push({ idx: _s, y: _py });
            _acceptedPins[_s] = true;
          }
        }
      }
    }
    _pins.push({ idx: _S, y: _d[_S] });
    for (let _pi = 1; _pi < _pins.length; _pi++) {
      let _spanP = Math.max(1.0, _cumD[_pins[_pi].idx] - _cumD[_pins[_pi - 1].idx]);
      if (Math.abs(_pins[_pi].y - _pins[_pi - 1].y) / _spanP > 0.30) _rp.horizPerVert = 2;
    }
    let _H = (_rp.horizPerVert === 2) ? 2.0 : 3.0;
    let _minRun = _H + 0.05;
    let _reachDiv = _H + 0.05;
    let _endDelta = Math.abs(_d[_S] - _d[0]);
    if (_endDelta > Math.floor(_cumD[_S] / _reachDiv)) {
      _reachDiv = Math.max(1.02, (_cumD[_S] * 0.96) / Math.max(1, _endDelta));
      _minRun = Math.min(_minRun, _reachDiv * 0.96);
    }

    let _localRun = _rp.localRun || null;
    let _rxArr = null, _rzArr = null;
    if (_is1mFinal) {
      _rxArr = new Array(_S + 1);
      _rzArr = new Array(_S + 1);
      for (let _s = 0; _s <= _S; _s++) {
        _rxArr[_s] = Math.round(_pts[_s].x);
        _rzArr[_s] = Math.round(_pts[_s].z);
      }
    }

    for (let _pi = 0; _pi < _pins.length - 1; _pi++) {
      let _pA = _pins[_pi], _pB = _pins[_pi + 1];
      for (let _s = _pA.idx + 1; _s < _pB.idx; _s++) {
        let _rDivS = (_localRun && _localRun[_s]) ? _localRun[_s] : _reachDiv;
        let _rA = Math.floor((_cumD[_s] - _cumD[_pA.idx]) / _rDivS);
        let _rB = Math.floor((_cumD[_pB.idx] - _cumD[_s]) / _rDivS);
        let _floorS = (_rp.minDeck1m && _rp.minDeck1m[_s] !== undefined) ? _rp.minDeck1m[_s] : _minFloorLimit;
        let _lo = Math.max(_floorS, _pA.y - _rA, _pB.y - _rB);
        let _hi = Math.min(250, _pA.y + _rA, _pB.y + _rB);
        if (_lo <= _hi) _d[_s] = Math.max(_lo, Math.min(_hi, _d[_s]));
      }
    }
    for (let _it = 0; _it < 2; _it++) {
      for (let _s = 1; _s < _S; _s++) {
        if (_acceptedPins[_s]) continue;
        let _floorS = (_rp.minDeck1m && _rp.minDeck1m[_s] !== undefined) ? _rp.minDeck1m[_s] : _minFloorLimit;
        let _rDivS = (_localRun && _localRun[_s]) ? _localRun[_s] : _reachDiv;
        let _rS = Math.floor((_cumD[_S] - _cumD[_s]) / _rDivS);
        let _lo = Math.max(_floorS, _d[_S] - _rS);
        let _hi = Math.min(250, _d[_S] + _rS);
        let _runS = (_localRun && _localRun[_s]) ? _localRun[_s] : _minRun;
        for (let _k = _s - 1; _k >= 0 && ((_cumD[_s] - _cumD[_k]) < _runS || (_is1mFinal && (_s - _k) <= 4)); _k--) {
          let _maxStepK = 1;
          if (_is1mFinal && (_cumD[_s] - _cumD[_k]) >= _runS) {
            let _dxk = _rxArr[_s] - _rxArr[_k], _dzk = _rzArr[_s] - _rzArr[_k];
            let _ch2 = _dxk * _dxk + _dzk * _dzk;
            _maxStepK = (_ch2 === 0) ? 0 : ((Math.abs(_s - _k) <= 1) ? 1 : ((_ch2 >= 5.76) ? Math.min(Math.abs(_s - _k), Math.max(1, Math.floor(0.35 * Math.sqrt(_ch2) + 1e-6))) : 1));
          } else if (_is1mFinal && _rxArr[_s] === _rxArr[_k] && _rzArr[_s] === _rzArr[_k]) {
            _maxStepK = 0;
          }
          _lo = Math.max(_lo, _d[_k] - _maxStepK);
          _hi = Math.min(_hi, _d[_k] + _maxStepK);
        }
        if (_lo <= _hi) _d[_s] = Math.max(_lo, Math.min(_hi, _d[_s]));
        else {
          let _loW = _floorS, _hiW = 250;
          for (let _k = _s - 1; _k >= 0 && (_cumD[_s] - _cumD[_k]) < _runS; _k--) {
            _loW = Math.max(_loW, _d[_k] - 1);
            _hiW = Math.min(_hiW, _d[_k] + 1);
          }
          _d[_s] = Math.max(_floorS, Math.min(_hiW, Math.max(_loW, _d[_s - 1])));
        }
      }
      for (let _s = _S - 1; _s >= 1; _s--) {
        if (_acceptedPins[_s]) continue;
        let _floorS = (_rp.minDeck1m && _rp.minDeck1m[_s] !== undefined) ? _rp.minDeck1m[_s] : _minFloorLimit;
        let _rDivS = (_localRun && _localRun[_s]) ? _localRun[_s] : _reachDiv;
        let _r0 = Math.floor(_cumD[_s] / _rDivS);
        let _lo = Math.max(_floorS, _d[0] - _r0);
        let _hi = Math.min(250, _d[0] + _r0);
        let _runS = (_localRun && _localRun[_s]) ? _localRun[_s] : _minRun;
        for (let _k = _s + 1; _k <= _S && ((_cumD[_k] - _cumD[_s]) < _runS || (_is1mFinal && (_k - _s) <= 4)); _k++) {
          let _maxStepK = 1;
          if (_is1mFinal && (_cumD[_k] - _cumD[_s]) >= _runS) {
            let _dxk = _rxArr[_k] - _rxArr[_s], _dzk = _rzArr[_k] - _rzArr[_s];
            let _ch2 = _dxk * _dxk + _dzk * _dzk;
            _maxStepK = (_ch2 === 0) ? 0 : ((Math.abs(_s - _k) <= 1) ? 1 : ((_ch2 >= 5.76) ? Math.min(Math.abs(_s - _k), Math.max(1, Math.floor(0.35 * Math.sqrt(_ch2) + 1e-6))) : 1));
          } else if (_is1mFinal && _rxArr[_k] === _rxArr[_s] && _rzArr[_k] === _rzArr[_s]) {
            _maxStepK = 0;
          }
          _lo = Math.max(_lo, _d[_k] - _maxStepK);
          _hi = Math.min(_hi, _d[_k] + _maxStepK);
        }
        if (_lo <= _hi) _d[_s] = Math.max(_lo, Math.min(_hi, _d[_s]));
        else {
          let _loW = Math.max(_floorS, _d[0] - Math.max(1, _r0)), _hiW = Math.min(250, _d[0] + Math.max(1, _r0));
          for (let _k = _s + 1; _k <= _S && (_cumD[_k] - _cumD[_s]) < _runS; _k++) {
            _loW = Math.max(_loW, _d[_k] - 1);
            _hiW = Math.min(_hiW, _d[_k] + 1);
          }
          if (_loW <= _hiW) _d[_s] = Math.max(_loW, Math.min(_hiW, _d[_s + 1]));
          else _d[_s] = Math.max(_floorS, Math.min(_d[0] + 1, Math.max(_d[0] - 1, _d[_s + 1])));
        }
      }
    }
    if (_is1mFinal && _rxArr) {
      // Zero duplicate rounded (x, z) elevation mismatches while preserving <= 1m step
      for (let _dp = 0; _dp < 2; _dp++) {
        for (let _s = 1; _s < _S; _s++) {
          if (_rxArr[_s] === _rxArr[_s - 1] && _rzArr[_s] === _rzArr[_s - 1]) _d[_s] = _d[_s - 1];
        }
        for (let _s = _S - 1; _s >= 1; _s--) {
          if (_d[_s] > _d[_s + 1] + 1) _d[_s] = _d[_s + 1] + 1;
          else if (_d[_s] < _d[_s + 1] - 1) _d[_s] = _d[_s + 1] - 1;
        }
        for (let _s = 1; _s < _S; _s++) {
          if (_rxArr[_s] === _rxArr[_s - 1] && _rzArr[_s] === _rzArr[_s - 1]) _d[_s] = _d[_s - 1];
        }
      }
    }
  };

  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    _clampEdgeSlope(_rawPolylines[_ei], null);
  }

  // Roundabout Y-pinning BEFORE Delta-Y Separation Solver (clamp rb.y to 1:3 reachable intersection of all crossing edges!)
  let _pinMap = [];
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) _pinMap.push({});
  for (let _ri = 0; _ri < _roundabouts.length; _ri++) {
    let _rb = _roundabouts[_ri];
    let _rbLo = _minFloorLimit, _rbHi = 250;
    for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
      let _rp = _rawPolylines[_ei], _S = _rp.pts.length - 1;
      for (let _s = 1; _s < _S; _s++) {
        let _dx = _rp.pts[_s].x - _rb.x, _dz = _rp.pts[_s].z - _rb.z;
        if (_dx * _dx + _dz * _dz <= 210.25) {
          let _r0 = Math.floor(_rp.cumD[_s] / 3.15);
          let _rS = Math.floor((_rp.cumD[_S] - _rp.cumD[_s]) / 3.15);
          _rbLo = Math.max(_rbLo, _rp.deck[0] - _r0, _rp.deck[_S] - _rS);
          _rbHi = Math.min(_rbHi, _rp.deck[0] + _r0, _rp.deck[_S] + _rS);
        }
      }
    }
    if (_rbLo <= _rbHi) {
      _rb.y = Math.max(_rbLo, Math.min(_rbHi, _rb.y));
    }
    for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
      let _rp = _rawPolylines[_ei];
      for (let _s = 0; _s < _rp.pts.length; _s++) {
        let _dx = _rp.pts[_s].x - _rb.x, _dz = _rp.pts[_s].z - _rb.z;
        if (_dx * _dx + _dz * _dz <= 210.25) {
          _rp.deck[_s] = Math.max(_minFloorLimit, _rb.y);
          _pinMap[_ei][_s] = _rp.deck[_s];
        }
      }
      _clampEdgeSlope(_rp, _pinMap[_ei]);
    }
  }

  // Pre-align edges sharing an endpoint within 96m so shared approach stems stay grade-compatible (|y1-y2| <= 2) before diverging
  for (let _ei1 = 0; _ei1 < _rawPolylines.length; _ei1++) {
    let _r1 = _rawPolylines[_ei1];
    for (let _ei2 = _ei1 + 1; _ei2 < _rawPolylines.length; _ei2++) {
      let _r2 = _rawPolylines[_ei2];
      let _shareA1 = (_r1.edge.a === _r2.edge.a || _r1.edge.a === _r2.edge.b);
      let _shareB1 = (_r1.edge.b === _r2.edge.a || _r1.edge.b === _r2.edge.b);
      if (!_shareA1 && !_shareB1) continue;
      let _b1 = _r1.bbox, _b2 = _r2.bbox;
      if (_b1.maxX + 12 < _b2.minX || _b2.maxX + 12 < _b1.minX || _b1.maxZ + 12 < _b2.minZ || _b2.maxZ + 12 < _b1.minZ) continue;
      let _touchedAlign = false;
      for (let _i = 1; _i < _r1.pts.length - 1; _i++) {
        let _dEnd1 = Math.min(_i, _r1.pts.length - 1 - _i) * 2.5;
        if (_dEnd1 > 96) continue;
        for (let _j = 1; _j < _r2.pts.length - 1; _j++) {
          let _dEnd2 = Math.min(_j, _r2.pts.length - 1 - _j) * 2.5;
          if (_dEnd2 > 96) continue;
          if (Math.hypot(_r1.pts[_i].x - _r2.pts[_j].x, _r1.pts[_i].z - _r2.pts[_j].z) < 12.0 && Math.abs(_r1.deck[_i] - _r2.deck[_j]) > 2) {
            let _avg = Math.round((_r1.deck[_i] + _r2.deck[_j]) * 0.5);
            if (_pinMap[_ei1][_i] === undefined) _r1.deck[_i] = _avg;
            if (_pinMap[_ei2][_j] === undefined) _r2.deck[_j] = _avg;
            _touchedAlign = true;
          }
        }
      }
      if (_touchedAlign) {
        _clampEdgeSlope(_r1, _pinMap[_ei1]);
        _clampEdgeSlope(_r2, _pinMap[_ei2]);
      }
    }
  }

  // Delta-Y Separation Solver using 16m spatial hash at 2.5m spacing (O(E*N) per pass -> ~2ms!)
  let _applyLeadRamp = function (_rp, _pinObj, _centerIdx, _deltaY, _leadLenMeters, _flatRadMeters) {
    let _S = _rp.deck.length - 1;
    let _L = Math.max(10, Math.round(Number(_leadLenMeters || 30) / 2.5));
    let _flatR = Math.max(2, Math.round(Number(_flatRadMeters || 6) / 2.5));
    for (let _k = Math.max(1, _centerIdx - _L - _flatR); _k <= Math.min(_S - 1, _centerIdx + _L + _flatR); _k++) {
      if (_pinObj && _pinObj[_k] !== undefined) continue;
      let _dk = Math.max(0, Math.abs(_k - _centerIdx) - _flatR);
      let _u = Math.min(1.0, _dk / _L);
      let _w = 0.5 * (1.0 + Math.cos(Math.PI * _u));
      _rp.deck[_k] = Math.max(_minFloorLimit, Math.round(_rp.deck[_k] + _deltaY * _w));
    }
    _clampEdgeSlope(_rp, _pinObj);
  };
  for (let _passDy = 0; _passDy < 16; _passDy++) {
    let _changed = false;
    let _pairMap = {};
    for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
      let _r1 = _rawPolylines[_e1], _len1 = _r1.pts.length;
      for (let _i = 1; _i < _len1 - 1; _i++) {
        let _p1 = _r1.pts[_i];
        let _gx1 = Math.floor(_p1.x) >> 4, _gz1 = Math.floor(_p1.z) >> 4;
        for (let _ox = -1; _ox <= 1; _ox++) {
          for (let _oz = -1; _oz <= 1; _oz++) {
            let _arr = _ptGrid[_gridCell(_gx1 + _ox, _gz1 + _oz)];
            if (!_arr) continue;
            for (let _bi = 0; _bi < _arr.length; _bi++) {
              let _b = _arr[_bi];
              if (_b.e <= _e1) continue;
              let _dx = _p1.x - _b.x, _dz = _p1.z - _b.z;
              if (_dx * _dx + _dz * _dz >= 149.0) continue; // dh < 12.2m at 2.5m spacing covers all 9.5m 1m pairs
              let _dy = Math.abs(_r1.deck[_i] - _rawPolylines[_b.e].deck[_b.s]);
              if (_dy >= 4 && _dy <= 7) {
                let _pk = _e1 * 1000 + _b.e;
                if (!_pairMap[_pk]) _pairMap[_pk] = [];
                _pairMap[_pk].push({ i: _i, j: _b.s, dy: _dy });
              }
            }
          }
        }
      }
    }
    let _pKeys = Object.keys(_pairMap);
    for (let _pki = 0; _pki < _pKeys.length; _pki++) {
      let _pk = Number(_pKeys[_pki]);
      let _e1 = Math.floor(_pk / 1000), _e2 = _pk % 1000;
      let _r1 = _rawPolylines[_e1], _r2 = _rawPolylines[_e2];
      let _len1 = _r1.pts.length, _len2 = _r2.pts.length;
      let _allPairs = _pairMap[_pk];
      _allPairs.sort(function (a, b) { return a.i - b.i; });
      let _clusters = [];
      for (let _pi = 0; _pi < _allPairs.length; _pi++) {
        let _pr = _allPairs[_pi];
        let _lastC = (_clusters.length > 0) ? _clusters[_clusters.length - 1] : null;
        if (_lastC && Math.abs(_pr.i - _lastC.iMax) <= 3) {
          if (_pr.i > _lastC.iMax) _lastC.iMax = _pr.i;
          if (_pr.j < _lastC.jMin) _lastC.jMin = _pr.j;
          if (_pr.j > _lastC.jMax) _lastC.jMax = _pr.j;
          _lastC.pairs.push(_pr);
        } else {
          _clusters.push({ iMin: _pr.i, iMax: _pr.i, jMin: _pr.j, jMax: _pr.j, pairs: [_pr] });
        }
      }
      for (let _ciIdx = 0; _ciIdx < _clusters.length; _ciIdx++) {
        let _cl = _clusters[_ciIdx];
        let _ci = -1, _cj = -1, _dy = 0;
        let _midIdx = Math.floor(_cl.pairs.length / 2);
        for (let _offP = 0; _offP < _cl.pairs.length; _offP++) {
          let _pCand = _cl.pairs[(_midIdx + _offP) % _cl.pairs.length];
          let _dCand = Math.abs(_r1.deck[_pCand.i] - _r2.deck[_pCand.j]);
          if (_dCand >= 4 && _dCand <= 7) { _ci = _pCand.i; _cj = _pCand.j; _dy = _dCand; break; }
        }
        if (_ci < 0) continue;
        let _before1 = _r1.deck[_ci], _before2 = _r2.deck[_cj];
        let _flatR = Math.max(6, Math.ceil((_cl.iMax - _cl.iMin) * 1.25) + 4);
        let _flatR2 = Math.max(6, Math.ceil((_cl.jMax - _cl.jMin) * 1.25) + 4);
        let _endDist1 = Math.min(_ci, _len1 - 1 - _ci) * 2.5;
        let _endDist2 = Math.min(_cj, _len2 - 1 - _cj) * 2.5;
        let _nearPin = (_passDy >= 5) || (Math.min(_endDist1, _endDist2) <= 38) || _pinMap[_e1][_ci] !== undefined || _pinMap[_e2][_cj] !== undefined;
        if (!_nearPin) {
          let _need = 9 - _dy;
          if (_r1.deck[_ci] >= _r2.deck[_cj]) {
            _applyLeadRamp(_r1, _pinMap[_e1], _ci, _need, Math.max(28, _need * (_r1.horizPerVert || 3) + 6), _flatR);
          } else {
            _applyLeadRamp(_r2, _pinMap[_e2], _cj, _need, Math.max(28, _need * (_r2.horizPerVert || 3) + 6), _flatR2);
          }
        }
        let _stillBad = false;
        for (let _pi = 0; _pi < _cl.pairs.length; _pi++) {
          let _pr = _cl.pairs[_pi];
          let _dNow = Math.abs(_r1.deck[_pr.i] - _r2.deck[_pr.j]);
          if (_dNow >= 4 && _dNow <= 7) { _stillBad = true; break; }
        }
        if (_stillBad) {
          let _sumAvg = 0, _cntAvg = 0;
          for (let _pi = 0; _pi < _cl.pairs.length; _pi++) {
            let _pr = _cl.pairs[_pi];
            let _p1v = _pinMap[_e1][_pr.i], _p2v = _pinMap[_e2][_pr.j];
            let _av = (_p1v !== undefined) ? _p1v : ((_p2v !== undefined) ? _p2v : Math.round((_r1.deck[_pr.i] + _r2.deck[_pr.j]) * 0.5));
            _sumAvg += _av; _cntAvg++;
          }
          let _spanTgt = Math.round(_sumAvg / Math.max(1, _cntAvg));
          let _wingL = 14;
          for (let _k = Math.max(1, _cl.iMin - _wingL); _k <= Math.min(_len1 - 2, _cl.iMax + _wingL); _k++) {
            if (_pinMap[_e1][_k] !== undefined) continue;
            let _dk = (_k < _cl.iMin) ? (_cl.iMin - _k) : ((_k > _cl.iMax) ? (_k - _cl.iMax) : 0);
            let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wingL))));
            let _nv = Math.max(_minFloorLimit, Math.round(_r1.deck[_k] * (1.0 - _w) + _spanTgt * _w));
            if (_nv !== _r1.deck[_k]) { _r1.deck[_k] = _nv; _changed = true; }
          }
          for (let _k = Math.max(1, _cl.jMin - _wingL); _k <= Math.min(_len2 - 2, _cl.jMax + _wingL); _k++) {
            if (_pinMap[_e2][_k] !== undefined) continue;
            let _dk = (_k < _cl.jMin) ? (_cl.jMin - _k) : ((_k > _cl.jMax) ? (_k - _cl.jMax) : 0);
            let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wingL))));
            let _nv = Math.max(_minFloorLimit, Math.round(_r2.deck[_k] * (1.0 - _w) + _spanTgt * _w));
            if (_nv !== _r2.deck[_k]) { _r2.deck[_k] = _nv; _changed = true; }
          }
          _clampEdgeSlope(_r1, _pinMap[_e1]);
          _clampEdgeSlope(_r2, _pinMap[_e2]);
          for (let _pi = 0; _pi < _cl.pairs.length; _pi++) {
            let _pr = _cl.pairs[_pi];
            let _dPost = Math.abs(_r1.deck[_pr.i] - _r2.deck[_pr.j]);
            if (_dPost >= 4 && _dPost <= 7) {
              let _err1 = Math.abs(_r1.deck[_pr.i] - _spanTgt);
              let _err2 = Math.abs(_r2.deck[_pr.j] - _spanTgt);
              let _tgtMatch = (_err1 >= _err2) ? _r1.deck[_pr.i] : _r2.deck[_pr.j];
              let _b1p = _r1.deck[_pr.i], _b2p = _r2.deck[_pr.j];
              if (_err1 >= _err2) {
                _applyLeadRamp(_r2, _pinMap[_e2], _pr.j, _tgtMatch - _r2.deck[_pr.j], 38, _flatR2);
                if (Math.abs(_r1.deck[_pr.i] - _r2.deck[_pr.j]) >= 4 && Math.abs(_r1.deck[_pr.i] - _r2.deck[_pr.j]) <= 7) {
                  _applyLeadRamp(_r2, _pinMap[_e2], _pr.j, 9 - _dPost, 40, _flatR2 + 2);
                }
              } else {
                _applyLeadRamp(_r1, _pinMap[_e1], _pr.i, _tgtMatch - _r1.deck[_pr.i], 38, _flatR);
                if (Math.abs(_r1.deck[_pr.i] - _r2.deck[_pr.j]) >= 4 && Math.abs(_r1.deck[_pr.i] - _r2.deck[_pr.j]) <= 7) {
                  _applyLeadRamp(_r1, _pinMap[_e1], _pr.i, 9 - _dPost, 40, _flatR + 2);
                }
              }
              if (_r1.deck[_pr.i] !== _b1p || _r2.deck[_pr.j] !== _b2p) _changed = true;
            }
          }
        }
        if (_r1.deck[_ci] !== _before1 || _r2.deck[_cj] !== _before2) _changed = true;
      }
    }
    if (!_changed) break;
  }

  // Step 7b: Chaikin-smooth 2.5m -> 1.0m upsample (eliminates polygonal kinks -> minR >= 12.0m!), rounded R polish & final 1m slope/dupXZ clamp
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    let _rp = _rawPolylines[_ei];
    let _pts25 = _rp.pts, _deck25 = _rp.deck;
    let _N25 = _pts25.length;
    // 1 Chaikin corner-cut pass using flat numeric arrays (zero intermediate object churn!)
    let _smX = [_pts25[0].x], _smZ = [_pts25[0].z], _smD = [_deck25[0]];
    for (let _k = 0; _k < _N25 - 1; _k++) {
      let _p0 = _pts25[_k], _p1 = _pts25[_k + 1];
      let _y0 = _deck25[_k], _y1 = _deck25[_k + 1];
      if (_k > 0) {
        _smX.push(_p0.x * 0.75 + _p1.x * 0.25);
        _smZ.push(_p0.z * 0.75 + _p1.z * 0.25);
        _smD.push(_y0 * 0.75 + _y1 * 0.25);
      }
      if (_k < _N25 - 2) {
        _smX.push(_p0.x * 0.25 + _p1.x * 0.75);
        _smZ.push(_p0.z * 0.25 + _p1.z * 0.75);
        _smD.push(_y0 * 0.25 + _y1 * 0.75);
      }
    }
    _smX.push(_pts25[_N25 - 1].x);
    _smZ.push(_pts25[_N25 - 1].z);
    _smD.push(_deck25[_N25 - 1]);
    let _M = _smX.length;
    let _cumS = new Array(_M); _cumS[0] = 0;
    for (let _s = 1; _s < _M; _s++) {
      let _dxS = _smX[_s] - _smX[_s - 1], _dzS = _smZ[_s] - _smZ[_s - 1];
      _cumS[_s] = _cumS[_s - 1] + Math.sqrt(_dxS * _dxS + _dzS * _dzS);
    }
    let _tot = Math.max(1.0, _cumS[_M - 1]);
    let _steps1m = Math.max(4, Math.round(_tot));
    let _pts1m = new Array(_steps1m + 1);
    let _deck1m = new Array(_steps1m + 1);
    let _ri = 0;
    for (let _s = 0; _s <= _steps1m; _s++) {
      let _td = (_s / _steps1m) * _tot;
      while (_ri < _M - 2 && _cumS[_ri + 1] < _td) _ri++;
      let _span = Math.max(1e-6, _cumS[_ri + 1] - _cumS[_ri]);
      let _f = Math.max(0.0, Math.min(1.0, (_td - _cumS[_ri]) / _span));
      _pts1m[_s] = {
        x: _smX[_ri] + (_smX[_ri + 1] - _smX[_ri]) * _f,
        z: _smZ[_ri] + (_smZ[_ri + 1] - _smZ[_ri]) * _f
      };
      _deck1m[_s] = Math.round(_smD[_ri] + (_smD[_ri + 1] - _smD[_ri]) * _f);
    }
    if (_roundabouts.length > 0) {
      let _minX1 = 1e9, _maxX1 = -1e9, _minZ1 = 1e9, _maxZ1 = -1e9;
      for (let _s = 0; _s <= _steps1m; _s++) {
        let _px = _pts1m[_s].x, _pz = _pts1m[_s].z;
        if (_px < _minX1) _minX1 = _px;
        if (_px > _maxX1) _maxX1 = _px;
        if (_pz < _minZ1) _minZ1 = _pz;
        if (_pz > _maxZ1) _maxZ1 = _pz;
      }
      let _rbPushed = false;
      for (let _rbi = 0; _rbi < _roundabouts.length; _rbi++) {
        let _rb = _roundabouts[_rbi];
        if (_rb.x + 16 < _minX1 || _rb.x - 16 > _maxX1 || _rb.z + 16 < _minZ1 || _rb.z - 16 > _maxZ1) continue;
        let _bestS1 = -1, _bestD21 = 169.0;
        for (let _s = 1; _s < _steps1m; _s++) {
          let _dxr = _pts1m[_s].x - _rb.x, _dzr = _pts1m[_s].z - _rb.z;
          let _dr2 = _dxr * _dxr + _dzr * _dzr;
          if (_dr2 < _bestD21 && Math.abs(_deck1m[_s] - _rb.y) <= 5) {
            _bestD21 = _dr2;
            _bestS1 = _s;
          }
        }
        if (_bestS1 < 0) continue;
        let _R_RING1 = 14.5;
        let _sEnter = _bestS1;
        while (_sEnter > 8 && Math.hypot(_pts1m[_sEnter].x - _rb.x, _pts1m[_sEnter].z - _rb.z) < 26.0) _sEnter--;
        let _sExit = _bestS1;
        while (_sExit < _steps1m - 8 && Math.hypot(_pts1m[_sExit].x - _rb.x, _pts1m[_sExit].z - _rb.z) < 26.0) _sExit++;
        let _pIn = _pts1m[_sEnter], _pOut = _pts1m[_sExit];
        let _dIn = Math.hypot(_pIn.x - _rb.x, _pIn.z - _rb.z);
        let _dOut = Math.hypot(_pOut.x - _rb.x, _pOut.z - _rb.z);
        if (_sExit > _sEnter + 4 && _dIn > _R_RING1 + 1.5 && _dOut > _R_RING1 + 1.5) {
          let _aIn = Math.atan2(_pIn.z - _rb.z, _pIn.x - _rb.x);
          let _aOut = Math.atan2(_pOut.z - _rb.z, _pOut.x - _rb.x);
          let _phiIn = Math.acos(_R_RING1 / _dIn);
          let _phiOut = Math.acos(_R_RING1 / _dOut);
          let _t1 = _aIn + _phiIn, _t2 = _aOut - _phiOut;
          let _swCCW = ((_t2 - _t1) % (2.0 * Math.PI) + 2.0 * Math.PI) % (2.0 * Math.PI);
          let _u1 = _aIn - _phiIn, _u2 = _aOut + _phiOut;
          let _swCW = ((_u1 - _u2) % (2.0 * Math.PI) + 2.0 * Math.PI) % (2.0 * Math.PI);
          let _dir = (_swCCW <= _swCW) ? 1 : -1;
          let _angStart = (_dir > 0) ? _t1 : _u1;
          let _sweep = (_dir > 0) ? _swCCW : _swCW;
          let _tIn = { x: _rb.x + Math.cos(_angStart) * _R_RING1, z: _rb.z + Math.sin(_angStart) * _R_RING1 };
          let _angEnd = _angStart + _dir * _sweep;
          let _tOut = { x: _rb.x + Math.cos(_angEnd) * _R_RING1, z: _rb.z + Math.sin(_angEnd) * _R_RING1 };
          let _arcPts = [], _arcDeck = [];
          let _dStart = _deck1m[_sEnter], _dEnd = _deck1m[_sExit];
          let _lenIn = Math.hypot(_tIn.x - _pIn.x, _tIn.z - _pIn.z);
          let _lenArc = _sweep * _R_RING1;
          let _lenOut = Math.hypot(_pOut.x - _tOut.x, _pOut.z - _tOut.z);
          let _lenTot = Math.max(1.0, _lenIn + _lenArc + _lenOut);
          let _nIn = Math.max(2, Math.round(_lenIn));
          for (let _k = 0; _k < _nIn; _k++) {
            let _f = _k / _nIn;
            _arcPts.push({ x: _pIn.x + (_tIn.x - _pIn.x) * _f, z: _pIn.z + (_tIn.z - _pIn.z) * _f });
            _arcDeck.push(Math.round(_dStart + (_dEnd - _dStart) * ((_f * _lenIn) / _lenTot)));
          }
          let _nArc = Math.max(2, Math.round(_lenArc));
          for (let _k = 0; _k <= _nArc; _k++) {
            let _f = _k / _nArc;
            let _a = _angStart + _dir * _sweep * _f;
            _arcPts.push({ x: _rb.x + Math.cos(_a) * _R_RING1, z: _rb.z + Math.sin(_a) * _R_RING1 });
            _arcDeck.push(Math.round(_dStart + (_dEnd - _dStart) * ((_lenIn + _f * _lenArc) / _lenTot)));
          }
          let _nOut = Math.max(2, Math.round(_lenOut));
          for (let _k = 1; _k <= _nOut; _k++) {
            let _f = _k / _nOut;
            _arcPts.push({ x: _tOut.x + (_pOut.x - _tOut.x) * _f, z: _tOut.z + (_pOut.z - _tOut.z) * _f });
            _arcDeck.push(Math.round(_dStart + (_dEnd - _dStart) * ((_lenIn + _lenArc + _f * _lenOut) / _lenTot)));
          }
          _pts1m = _pts1m.slice(0, _sEnter).concat(_arcPts, _pts1m.slice(_sExit + 1));
          _deck1m = _deck1m.slice(0, _sEnter).concat(_arcDeck, _deck1m.slice(_sExit + 1));
          _steps1m = _pts1m.length - 1;
          let _smL = Math.max(2, _sEnter - 6), _smR = Math.min(_steps1m - 2, _sEnter + _arcPts.length + 6);
          for (let _smP = 0; _smP < 6; _smP++) {
            let _nxA = [], _nzA = [];
            for (let _k = _smL; _k <= _smR; _k++) {
              _nxA.push(_pts1m[_k].x * 0.5 + (_pts1m[_k - 1].x + _pts1m[_k + 1].x) * 0.25);
              _nzA.push(_pts1m[_k].z * 0.5 + (_pts1m[_k - 1].z + _pts1m[_k + 1].z) * 0.25);
            }
            for (let _k = _smL; _k <= _smR; _k++) {
              let _nx = _nxA[_k - _smL], _nz = _nzA[_k - _smL];
              if (_smP < 4) {
                let _dxr = _nx - _rb.x, _dzr = _nz - _rb.z;
                let _dr2 = _dxr * _dxr + _dzr * _dzr;
                if (_dr2 < 190.44 && Math.abs(_deck1m[_k] - _rb.y) <= 5) {
                  let _dr = Math.max(1e-4, Math.sqrt(_dr2));
                  _nx = _rb.x + (_dxr / _dr) * 14.0;
                  _nz = _rb.z + (_dzr / _dr) * 14.0;
                }
              }
              _pts1m[_k].x = _nx;
              _pts1m[_k].z = _nz;
            }
          }
          _rbPushed = true;
        } else {
          for (let _s = 1; _s < _steps1m; _s++) {
            let _dxr = _pts1m[_s].x - _rb.x, _dzr = _pts1m[_s].z - _rb.z;
            let _dr2 = _dxr * _dxr + _dzr * _dzr;
            if (_dr2 < 169.0 && Math.abs(_deck1m[_s] - _rb.y) <= 5) {
              let _dr = Math.max(1e-4, Math.sqrt(_dr2));
              _pts1m[_s].x = _rb.x + (_dxr / _dr) * 13.5;
              _pts1m[_s].z = _rb.z + (_dzr / _dr) * 13.5;
              _rbPushed = true;
            }
          }
        }
      }
      if (_rbPushed) {
        for (let _re = 0; _re < 1; _re++) {
          let _nOld = _pts1m.length;
          let _cumP = new Array(_nOld); _cumP[0] = 0;
          for (let _s = 1; _s < _nOld; _s++) {
            let _dxS = _pts1m[_s].x - _pts1m[_s - 1].x, _dzS = _pts1m[_s].z - _pts1m[_s - 1].z;
            _cumP[_s] = _cumP[_s - 1] + Math.sqrt(_dxS * _dxS + _dzS * _dzS);
          }
          let _totP = Math.max(1.0, _cumP[_nOld - 1]);
          let _newSteps = Math.max(4, Math.round(_totP));
          let _newPts = new Array(_newSteps + 1);
          let _newDeck = new Array(_newSteps + 1);
          let _rpi = 0;
          for (let _s = 0; _s <= _newSteps; _s++) {
            let _td = (_s / _newSteps) * _totP;
            while (_rpi < _nOld - 2 && _cumP[_rpi + 1] < _td) _rpi++;
            let _spn = Math.max(1e-6, _cumP[_rpi + 1] - _cumP[_rpi]);
            let _f = Math.max(0.0, Math.min(1.0, (_td - _cumP[_rpi]) / _spn));
            _newPts[_s] = {
              x: _pts1m[_rpi].x + (_pts1m[_rpi + 1].x - _pts1m[_rpi].x) * _f,
              z: _pts1m[_rpi].z + (_pts1m[_rpi + 1].z - _pts1m[_rpi].z) * _f
            };
            _newDeck[_s] = Math.round(_deck1m[_rpi] + (_deck1m[_rpi + 1] - _deck1m[_rpi]) * _f);
          }
          _pts1m = _newPts;
          _deck1m = _newDeck;
          _steps1m = _newSteps;
        }
      }
    }
    // Sparse post-resample integer-rounded R >= 12.35m micro-polish across stride 6 & stride 8 (up to 48 outer verify passes, incremental active-window scan!)
    let _calcTurnRAt = function (_ptsArr, _idx, _span) {
      let _a = _ptsArr[_idx - _span], _b = _ptsArr[_idx], _c = _ptsArr[_idx + _span];
      let _rax = Math.round(_a.x), _raz = Math.round(_a.z), _rbx = Math.round(_b.x), _rbz = Math.round(_b.z), _rcx = Math.round(_c.x), _rcz = Math.round(_c.z);
      let _dx1 = _rbx - _rax, _dz1 = _rbz - _raz, _dx2 = _rcx - _rbx, _dz2 = _rcz - _rbz, _dx3 = _rcx - _rax, _dz3 = _rcz - _raz;
      let _rarea2 = Math.abs(_dx1 * _dz3 - _dz1 * _dx3);
      return (_rarea2 > 1e-4) ? (Math.sqrt((_dx1 * _dx1 + _dz1 * _dz1) * (_dx2 * _dx2 + _dz2 * _dz2) * (_dx3 * _dx3 + _dz3 * _dz3)) / (2.0 * _rarea2)) : 9999.0;
    };
    let _scanRange = null;
    for (let _outerP = 0; _outerP < 48; _outerP++) {
      let _badTurnIdx = [];
      if (!_scanRange) {
        for (let _i = 6; _i <= _steps1m - 6; _i++) {
          let _rR = _calcTurnRAt(_pts1m, _i, 6);
          if (_i >= 8 && _i <= _steps1m - 8) {
            let _rR8 = _calcTurnRAt(_pts1m, _i, 8);
            if (_rR8 < _rR) _rR = _rR8;
          }
          if (_rR < 12.35) _badTurnIdx.push(_i);
        }
      } else {
        for (let _si = 0; _si < _scanRange.length; _si++) {
          let _i = _scanRange[_si];
          let _rR = _calcTurnRAt(_pts1m, _i, 6);
          if (_i >= 8 && _i <= _steps1m - 8) {
            let _rR8 = _calcTurnRAt(_pts1m, _i, 8);
            if (_rR8 < _rR) _rR = _rR8;
          }
          if (_rR < 12.35) _badTurnIdx.push(_i);
        }
        if (_badTurnIdx.length === 0) {
          // Verify whole curve once before exiting
          for (let _i = 6; _i <= _steps1m - 6; _i++) {
            let _rR = _calcTurnRAt(_pts1m, _i, 6);
            if (_i >= 8 && _i <= _steps1m - 8) {
              let _rR8 = _calcTurnRAt(_pts1m, _i, 8);
              if (_rR8 < _rR) _rR = _rR8;
            }
            if (_rR < 12.35) _badTurnIdx.push(_i);
          }
        }
      }
      if (_badTurnIdx.length === 0) break;
      let _expandBad = {};
      let _nextScan = {};
      for (let _bi = 0; _bi < _badTurnIdx.length; _bi++) {
        let _idxB = _badTurnIdx[_bi];
        for (let _off = -4; _off <= 4; _off++) {
          let _k = _idxB + _off;
          if (_k >= 6 && _k <= _steps1m - 6) _expandBad[_k] = true;
        }
        for (let _off = -12; _off <= 12; _off++) {
          let _k = _idxB + _off;
          if (_k >= 6 && _k <= _steps1m - 6) _nextScan[_k] = true;
        }
      }
      let _workIdx = Object.keys(_expandBad).map(Number);
      _scanRange = Object.keys(_nextScan).map(Number);
      for (let _wi = 0; _wi < _workIdx.length; _wi++) {
        let _i = _workIdx[_wi];
        let _sp = (_i >= 8 && _i <= _steps1m - 8 && _calcTurnRAt(_pts1m, _i, 8) < _calcTurnRAt(_pts1m, _i, 6)) ? 8 : 6;
        let _rR = _calcTurnRAt(_pts1m, _i, _sp);
        if (_rR >= 12.35) continue;
        let _a = _pts1m[_i - _sp], _c = _pts1m[_i + _sp];
        let _mx = (_a.x + _c.x) * 0.5, _mz = (_a.z + _c.z) * 0.5;
        let _nx = _pts1m[_i].x * 0.72 + _mx * 0.28;
        let _nz = _pts1m[_i].z * 0.72 + _mz * 0.28;
        // Keep outside road_roundabout_bunker (d >= 11.5m)
        let _okRb = true;
        for (let _rbi = 0; _rbi < _roundabouts.length; _rbi++) {
          let _rb = _roundabouts[_rbi];
          if (Math.abs(_deck1m[_i] - _rb.y) <= 5) {
            let _dxr = _nx - _rb.x, _dzr = _nz - _rb.z;
            if (_dxr * _dxr + _dzr * _dzr < 132.25) { _okRb = false; break; }
          }
        }
        if (_okRb) { _pts1m[_i].x = _nx; _pts1m[_i].z = _nz; }
      }
    }
    let _cols1m = new Array(_steps1m + 1);
    let _minDeck1m = new Array(_steps1m + 1);
    if (_hasPrefetchTop || _hasPrefetchCsvTop) {
      let _pfX1 = [], _pfZ1 = [], _pfSeen1 = {};
      for (let _s = 0; _s <= _steps1m; _s++) {
        let _ix = Math.round(_pts1m[_s].x), _iz = Math.round(_pts1m[_s].z);
        let _mk = (_ix + 100000) * 200000 + (_iz + 100000);
        if (!_noise1mMemo[_mk] && !(_wKeyTop && _SB_WF_COL_MEMO[_mk]) && !_pfSeen1[_mk]) {
          _pfSeen1[_mk] = true;
          _pfX1.push(_ix);
          _pfZ1.push(_iz);
        }
      }
      if (_pfX1.length > 0) _prefetchNoiseCols(_pfX1, _pfZ1);
    }
    for (let _s = 0; _s <= _steps1m; _s++) {
      let _c = _sample1m(_pts1m[_s].x, _pts1m[_s].z);
      _cols1m[_s] = _c;
      if (_c.surfaceKind !== 0) {
        let _reqBridgeY = Math.max(_minFloorLimit, Math.max(_c.seaLevel, _c.waterTopY) + 2);
        _minDeck1m[_s] = _reqBridgeY;
        _deck1m[_s] = Math.max(_deck1m[_s], _reqBridgeY);
      } else {
        _minDeck1m[_s] = _minFloorLimit;
      }
    }
    let _pin1m = {};
    // Pin dry outpost gate approach deck flush at op.y out to _opRad + 3.0 so road never steps up/down on gate threshold seams
    let _pinOutpostApproach = function (_sockOp, _isStartEnd) {
      if (!_sockOp || _sockOp.kind !== "outpost" || _sockOp.idx < 0 || !_nodes[_sockOp.idx]) return;
      let _ndOp = _nodes[_sockOp.idx];
      let _opRad = (typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_p, _ndOp, null) : 19;
      let _pinRadSq = (_opRad + 4.0) * (_opRad + 4.0);
      let _sLo = _isStartEnd ? 1 : Math.max(1, _steps1m - 36);
      let _sHi = _isStartEnd ? Math.min(_steps1m - 1, 36) : (_steps1m - 1);
      for (let _s = _sLo; _s <= _sHi; _s++) {
        if (_cols1m[_s] && _cols1m[_s].surfaceKind !== 0) continue;
        let _dxo = _pts1m[_s].x - _ndOp.x, _dzo = _pts1m[_s].z - _ndOp.z;
        if (_dxo * _dxo + _dzo * _dzo <= _pinRadSq && _ndOp.y >= _minDeck1m[_s]) {
          _deck1m[_s] = _ndOp.y;
          _pin1m[_s] = _ndOp.y;
        }
      }
    };
    _pinOutpostApproach(_rp.sockA, true);
    _pinOutpostApproach(_rp.sockB, false);
    _rp.pts = _pts1m;
    _rp.deck = _deck1m;
    _rp.cols = _cols1m;
    _rp.minDeck1m = _minDeck1m;
    _rp.pin1m = _pin1m;
    _rp.cumD = null;
    _clampEdgeSlope(_rp, _pin1m, true);
  }
  if (_roundabouts.length > 0) {
    for (let _rbi = 0; _rbi < _roundabouts.length; _rbi++) {
      let _rb = _roundabouts[_rbi];
      let _reqRbY = _rb.y;
      for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
        let _rp = _rawPolylines[_ei];
        let _bb1 = _rp.bbox;
        if (_bb1 && (_rb.x + 18 < _bb1.minX || _rb.x - 18 > _bb1.maxX || _rb.z + 18 < _bb1.minZ || _rb.z - 18 > _bb1.maxZ)) continue;
        let _pts1m = _rp.pts, _minDeck1m = _rp.minDeck1m, _deck1m = _rp.deck;
        for (let _s = 0; _s < _pts1m.length; _s++) {
          let _dxr = _pts1m[_s].x - _rb.x, _dzr = _pts1m[_s].z - _rb.z;
          if (_dxr * _dxr + _dzr * _dzr <= 210.25) {
            if (Math.abs(_deck1m[_s] - _rb.y) <= 7 && _minDeck1m[_s] > _reqRbY) {
              _reqRbY = _minDeck1m[_s];
            }
          }
        }
      }
      _rb.y = _reqRbY;
    }
    for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
      let _rp = _rawPolylines[_ei];
      let _bb1 = _rp.bbox;
      let _pts1m = _rp.pts, _minDeck1m = _rp.minDeck1m, _deck1m = _rp.deck, _pin1m = _rp.pin1m;
      let _touchedRb = false;
      for (let _rbi = 0; _rbi < _roundabouts.length; _rbi++) {
        let _rb = _roundabouts[_rbi];
        if (_bb1 && (_rb.x + 18 < _bb1.minX || _rb.x - 18 > _bb1.maxX || _rb.z + 18 < _bb1.minZ || _rb.z - 18 > _bb1.maxZ)) continue;
        for (let _s = 0; _s < _pts1m.length; _s++) {
          let _dxr = _pts1m[_s].x - _rb.x, _dzr = _pts1m[_s].z - _rb.z;
          if (_dxr * _dxr + _dzr * _dzr <= 210.25) {
            if (Math.abs(_deck1m[_s] - _rb.y) <= 7 || _minDeck1m[_s] <= _rb.y) {
              let _pinY = Math.max(_minDeck1m[_s], _rb.y);
              _deck1m[_s] = _pinY;
              _pin1m[_s] = _pinY;
              _touchedRb = true;
            }
          }
        }
      }
      if (_touchedRb) _clampEdgeSlope(_rp, _pin1m, true);
    }
  }

  // Enforce water/ice/lava bridge minimums (>= max(seaLevel, waterTopY) + 2) & smooth dry approach ramps without lowering any wet cell
  let _enforceWaterBridge1m = function (_rp) {
    let _cols = _rp.cols, _deck = _rp.deck, _pts = _rp.pts, _minD = _rp.minDeck1m, _pin = _rp.pin1m;
    if (!_cols || !_deck || !_pts || !_minD) return;
    let _S = _deck.length - 1;
    let _hasWater = false;
    for (let _s = 0; _s <= _S; _s++) {
      if (_cols[_s] && _cols[_s].surfaceKind !== 0) {
        _hasWater = true;
        if (_deck[_s] < _minD[_s]) _deck[_s] = _minD[_s];
      }
    }
    if (!_hasWater) return;
    let _cumD = _rp.cumD;
    if (!_cumD || _cumD.length !== _S + 1) {
      _cumD = new Array(_S + 1);
      _cumD[0] = 0;
      for (let _s = 1; _s <= _S; _s++) {
        _cumD[_s] = _cumD[_s - 1] + Math.hypot(_pts[_s].x - _pts[_s - 1].x, _pts[_s].z - _pts[_s - 1].z);
      }
      _rp.cumD = _cumD;
    }
    let _baseDeck = _deck.slice();
    let _runStep = (_rp.horizPerVert === 2) ? 2.05 : 3.05;
    let _pinCap = new Array(_S + 1);
    for (let _k = 0; _k <= _S; _k++) {
      _pinCap[_k] = Math.min(_deck[0] + Math.floor(_cumD[_k] / _runStep), _deck[_S] + Math.floor((_cumD[_S] - _cumD[_k]) / _runStep));
    }
    if (_pin) {
      for (let _pk in _pin) {
        let _pIdx = Number(_pk);
        if (!isFinite(_pIdx) || _pIdx <= 0 || _pIdx >= _S) continue;
        if (_cols[_pIdx] && _cols[_pIdx].surfaceKind !== 0) continue;
        let _py = _pin[_pIdx];
        for (let _k = 1; _k < _S; _k++) {
          let _dp = Math.abs(_cumD[_k] - _cumD[_pIdx]);
          if (_dp > 90.0) continue;
          let _capP = _py + Math.floor(_dp / _runStep);
          if (_capP < _pinCap[_k]) _pinCap[_k] = _capP;
        }
      }
    }
    let _s = 0;
    while (_s <= _S) {
      if (!_cols[_s] || _cols[_s].surfaceKind === 0) { _s++; continue; }
      let _sA = _s;
      while (_s + 1 <= _S && _cols[_s + 1] && _cols[_s + 1].surfaceKind !== 0) _s++;
      let _sB = _s;
      // Smoothly ramp dry left approach (sA - 1 .. sA - L) and right approach (sB + 1 .. sB + L) ONLY toward required _minD floor (never _deck!)
      for (let _side = 0; _side < 2; _side++) {
        let _edgeIdx = (_side === 0) ? _sA : _sB;
        let _dir = (_side === 0) ? -1 : 1;
        let _adjIdx = _edgeIdx + _dir;
        if (_adjIdx <= 0 || _adjIdx >= _S || _cols[_adjIdx].surfaceKind !== 0) continue;
        let _anchorY = _minD[_edgeIdx];
        let _diff = _anchorY - _baseDeck[_adjIdx];
        if (_diff <= 0) continue;
        let _L = Math.max(6, Math.min(64, Math.ceil(_diff * 4.8)));
        for (let _step = 1; _step <= _L; _step++) {
          let _k = _edgeIdx + _dir * _step;
          if (_k <= 0 || _k >= _S) break;
          if (_pin && _pin[_k] !== undefined) continue;
          let _w = 0.5 * (1.0 + Math.cos(Math.PI * (_step / _L)));
          let _rampY = Math.round(_baseDeck[_k] * (1.0 - _w) + _anchorY * _w);
          _rampY = Math.min(_rampY, _pinCap[_k]);
          if (_rampY > _deck[_k]) {
            _deck[_k] = _rampY;
          }
        }
      }
      _s++;
    }
    // Upward-only slope propagation outward from every surfaceKind !== 0 required floor (_minD[_wIdx], NOT _deck[_wIdx])
    for (let _wIdx = 0; _wIdx <= _S; _wIdx++) {
      if (!_cols[_wIdx] || _cols[_wIdx].surfaceKind === 0) continue;
      let _wy = _minD[_wIdx];
      for (let _k = _wIdx - 1; _k >= 1; _k--) {
        let _dFromS = _cumD[_wIdx] - _cumD[_k];
        if (_dFromS > 120.0) break;
        let _needMin = Math.min(_wy - Math.floor(_dFromS / _runStep), _pinCap[_k]);
        if (_deck[_k] < _needMin) {
          _deck[_k] = _needMin;
          if (_pin && _pin[_k] !== undefined && _pin[_k] < _needMin) _pin[_k] = _needMin;
        }
      }
      for (let _k = _wIdx + 1; _k <= _S - 1; _k++) {
        let _dFromS = _cumD[_k] - _cumD[_wIdx];
        if (_dFromS > 120.0) break;
        let _needMin = Math.min(_wy - Math.floor(_dFromS / _runStep), _pinCap[_k]);
        if (_deck[_k] < _needMin) {
          _deck[_k] = _needMin;
          if (_pin && _pin[_k] !== undefined && _pin[_k] < _needMin) _pin[_k] = _needMin;
        }
      }
    }
    // Smooth dry transitions while strictly preserving _minD floor on every wet cell
    _clampEdgeSlope(_rp, _pin, true);
    for (let _si = 0; _si <= _S; _si++) {
      if (_cols[_si] && _cols[_si].surfaceKind !== 0 && _deck[_si] < _minD[_si]) _deck[_si] = _minD[_si];
    }
    // Keep duplicate rounded (x, z) deck values consistent without lowering any wet floor
    for (let _si = 1; _si <= _S; _si++) {
      if (Math.round(_pts[_si].x) === Math.round(_pts[_si - 1].x) && Math.round(_pts[_si].z) === Math.round(_pts[_si - 1].z)) {
        let _syncY = Math.max(_deck[_si], _deck[_si - 1], _minD[_si], _minD[_si - 1]);
        _deck[_si] = _syncY;
        _deck[_si - 1] = _syncY;
      }
    }
  };
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    _enforceWaterBridge1m(_rawPolylines[_ei]);
  }
  // Sync dry outpost floor Y upward if water/terrain forces its gate threshold apron (r <= _opRad + 2.5) higher
  for (let _ni = 0; _ni < _nodes.length; _ni++) {
    let _nd = _nodes[_ni];
    if (!_nd || _nd.kind !== "outpost" || _nd.terrain_mode === "sea") continue;
    let _opId = "op_" + _nd.idx;
    let _opRad = (typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_p, _nd, null) : 19;
    let _apronSq = (_opRad + 2.5) * (_opRad + 2.5);
    let _pinSq = (_opRad + 4.0) * (_opRad + 4.0);
    let _reqY = _nd.y;
    for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
      let _rp = _rawPolylines[_ei];
      if (!_rp || !_rp.pts || !_rp.deck || (_rp.edge.a !== _opId && _rp.edge.b !== _opId)) continue;
      let _S = _rp.pts.length - 1;
      let _isA = (_rp.edge.a === _opId);
      let _sLo = _isA ? 0 : Math.max(0, _S - 38);
      let _sHi = _isA ? Math.min(_S, 38) : _S;
      for (let _s = _sLo; _s <= _sHi; _s++) {
        let _dx = _rp.pts[_s].x - _nd.x, _dz = _rp.pts[_s].z - _nd.z;
        if (_dx * _dx + _dz * _dz <= _apronSq && _rp.deck[_s] > _reqY) {
          _reqY = _rp.deck[_s];
        }
      }
    }
    _reqY = Math.min(145, _reqY);
    if (_reqY > _nd.y) {
      _nd.y = _reqY;
      for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
        let _rp = _rawPolylines[_ei];
        if (!_rp || !_rp.pts || !_rp.deck || (_rp.edge.a !== _opId && _rp.edge.b !== _opId)) continue;
        let _S = _rp.pts.length - 1;
        if (_rp.edge.a === _opId) { _rp.pts[0].y = _reqY; if (_rp.deck[0] < _reqY) _rp.deck[0] = _reqY; }
        if (_rp.edge.b === _opId) { _rp.pts[_S].y = _reqY; if (_rp.deck[_S] < _reqY) _rp.deck[_S] = _reqY; }
        let _isA = (_rp.edge.a === _opId);
        let _sLo = _isA ? 1 : Math.max(1, _S - 38);
        let _sHi = _isA ? Math.min(_S - 1, 38) : (_S - 1);
        for (let _s = _sLo; _s <= _sHi; _s++) {
          if (_rp.cols && _rp.cols[_s] && _rp.cols[_s].surfaceKind !== 0) continue;
          let _dx = _rp.pts[_s].x - _nd.x, _dz = _rp.pts[_s].z - _nd.z;
          if (_dx * _dx + _dz * _dz <= _pinSq && (!_rp.minDeck1m || _reqY >= _rp.minDeck1m[_s])) {
            _rp.deck[_s] = _reqY;
            if (_rp.pin1m) _rp.pin1m[_s] = _reqY;
          }
        }
        _clampEdgeSlope(_rp, _rp.pin1m, true);
        _enforceWaterBridge1m(_rp);
      }
    }
  }

  // Step 7c: Final fast 1.0m spatial-hashed Delta-Y verification/polish (eliminates ALL residual 4<=dY<=7 overlaps!)
  let _g1m = {};
  let _g1mMeta = {};
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    let _ptsG = _rawPolylines[_ei].pts;
    let _rxA = new Array(_ptsG.length), _rzA = new Array(_ptsG.length);
    for (let _s = 0; _s < _ptsG.length; _s++) {
      _rxA[_s] = Math.round(_ptsG[_s].x);
      _rzA[_s] = Math.round(_ptsG[_s].z);
    }
    _rawPolylines[_ei].rxArr = _rxA;
    _rawPolylines[_ei].rzArr = _rzA;
    for (let _s = 1; _s < _ptsG.length - 1; _s += 2) {
      let _rxG = _rxA[_s], _rzG = _rzA[_s];
      let _gk = _gridCell(_rxG >> 4, _rzG >> 4);
      let _arr = _g1m[_gk];
      if (!_arr) { _arr = []; _g1m[_gk] = _arr; _g1mMeta[_gk] = _ei; }
      else if (_g1mMeta[_gk] !== _ei) { _g1mMeta[_gk] = -1; }
      _arr.push({ e: _ei, s: _s, x: _rxG, z: _rzG });
    }
    if (_ptsG.length >= 2) {
      let _endIdx = [0, _ptsG.length - 1];
      for (let _eki = 0; _eki < 2; _eki++) {
        let _es = _endIdx[_eki];
        if (_es > 0 && (_es % 2 === 1) && _es < _ptsG.length - 1) continue;
        let _rxE = _rxA[_es], _rzE = _rzA[_es];
        let _gkE = _gridCell(_rxE >> 4, _rzE >> 4);
        let _arrE = _g1m[_gkE];
        if (!_arrE) { _arrE = []; _g1m[_gkE] = _arrE; _g1mMeta[_gkE] = _ei; }
        else if (_g1mMeta[_gkE] !== _ei) { _g1mMeta[_gkE] = -1; }
        _arrE.push({ e: _ei, s: _es, x: _rxE, z: _rzE });
      }
    }
  }
  let _active1mEdges = null;
  for (let _pass1m = 0; _pass1m < 14; _pass1m++) {
    let _pMap1m = {};
    for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
      if (_active1mEdges && !_active1mEdges[_e1]) continue;
      let _r1 = _rawPolylines[_e1], _rxA1 = _r1.rxArr, _rzA1 = _r1.rzArr, _d1 = _r1.deck;
      for (let _i = 1; _i < _d1.length - 1; _i += 2) {
        let _rx1 = _rxA1[_i], _rz1 = _rzA1[_i];
        let _gx1 = _rx1 >> 4, _gz1 = _rz1 >> 4;
        for (let _ox = -1; _ox <= 1; _ox++) {
          for (let _oz = -1; _oz <= 1; _oz++) {
            let _gk = _gridCell(_gx1 + _ox, _gz1 + _oz);
            let _meta = _g1mMeta[_gk];
            if (_meta === undefined || _meta === _e1) continue;
            let _arr = _g1m[_gk];
            for (let _bi = 0; _bi < _arr.length; _bi++) {
              let _b = _arr[_bi];
              if (_b.e <= _e1 && !_active1mEdges) continue;
              if (_b.e === _e1) continue;
              let _dx = _rx1 - _b.x, _dz = _rz1 - _b.z;
              if (_dx * _dx + _dz * _dz >= 149.0) continue; // dh < 12.2m covers 100% of 9.5m 1m pairs at 2m grid stride
              let _dy = Math.abs(_d1[_i] - _rawPolylines[_b.e].deck[_b.s]);
              if (_dy >= 4 && _dy <= 7) {
                let _ea = Math.min(_e1, _b.e), _eb = Math.max(_e1, _b.e);
                let _pk = _ea * 1000 + _eb;
                if (!_pMap1m[_pk]) _pMap1m[_pk] = [];
                _pMap1m[_pk].push(_e1 < _b.e ? { i: _i, j: _b.s } : { i: _b.s, j: _i });
              }
            }
          }
        }
      }
    }
    let _pkKeys = Object.keys(_pMap1m);
    if (_pkKeys.length === 0) break;
    let _nextActive1m = {};
    let _anyMod1m = false;
    for (let _ki = 0; _ki < _pkKeys.length; _ki++) {
      let _pk = Number(_pkKeys[_ki]);
      let _e1 = Math.floor(_pk / 1000), _e2 = _pk % 1000;
      _nextActive1m[_e1] = true; _nextActive1m[_e2] = true;
      let _r1 = _rawPolylines[_e1], _r2 = _rawPolylines[_e2];
      let _pairs = _pMap1m[_pk];
      _pairs.sort(function (a, b) { return a.i - b.i; });
      let _cls1m = [];
      for (let _pi = 0; _pi < _pairs.length; _pi++) {
        let _pr = _pairs[_pi];
        let _lastC = (_cls1m.length > 0) ? _cls1m[_cls1m.length - 1] : null;
        if (_lastC && Math.abs(_pr.i - _lastC.iMax) <= 10 && (_pr.j >= _lastC.jMin - 16 && _pr.j <= _lastC.jMax + 16)) {
          if (_pr.i < _lastC.iMin) _lastC.iMin = _pr.i;
          if (_pr.i > _lastC.iMax) _lastC.iMax = _pr.i;
          if (_pr.j < _lastC.jMin) _lastC.jMin = _pr.j;
          if (_pr.j > _lastC.jMax) _lastC.jMax = _pr.j;
          _lastC.pairs.push(_pr);
        } else {
          _cls1m.push({ iMin: _pr.i, iMax: _pr.i, jMin: _pr.j, jMax: _pr.j, pairs: [_pr] });
        }
      }
      for (let _ci = 0; _ci < _cls1m.length; _ci++) {
        let _cl = _cls1m[_ci];
        let _midP = _cl.pairs[Math.floor(_cl.pairs.length / 2)];
        let _bestOverlapScore = -1;
        for (let _pi = 0; _pi < _cl.pairs.length; _pi++) {
          let _candP = _cl.pairs[_pi];
          let _cdy = Math.abs(_r1.deck[_candP.i] - _r2.deck[_candP.j]);
          if (_cdy >= 4 && _cdy <= 7 && _cdy > _bestOverlapScore) {
            _bestOverlapScore = _cdy;
            _midP = _candP;
          }
        }
        let _y1m = _r1.deck[_midP.i], _y2m = _r2.deck[_midP.j];
        if (_pass1m < 2) {
          let _tgt = Math.round((_y1m + _y2m) * 0.5);
          let _wL = Math.max(28, Math.abs(_y1m - _y2m) * 4 + 16);
          for (let _k = Math.max(1, _cl.iMin - _wL); _k <= Math.min(_r1.deck.length - 2, _cl.iMax + _wL); _k++) {
            if (_r1.pin1m && _r1.pin1m[_k] !== undefined) continue;
            let _dk = (_k < _cl.iMin) ? (_cl.iMin - _k) : ((_k > _cl.iMax) ? (_k - _cl.iMax) : 0);
            let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wL))));
            let _floorK1 = (_r1.minDeck1m && _r1.minDeck1m[_k] !== undefined) ? _r1.minDeck1m[_k] : _minFloorLimit;
            let _nv = Math.max(_floorK1, Math.round(_r1.deck[_k] * (1.0 - _w) + _tgt * _w));
            if (_nv !== _r1.deck[_k]) { _r1.deck[_k] = _nv; _anyMod1m = true; }
          }
          for (let _k = Math.max(1, _cl.jMin - _wL); _k <= Math.min(_r2.deck.length - 2, _cl.jMax + _wL); _k++) {
            if (_r2.pin1m && _r2.pin1m[_k] !== undefined) continue;
            let _dk = (_k < _cl.jMin) ? (_cl.jMin - _k) : ((_k > _cl.jMax) ? (_k - _cl.jMax) : 0);
            let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wL))));
            let _floorK2 = (_r2.minDeck1m && _r2.minDeck1m[_k] !== undefined) ? _r2.minDeck1m[_k] : _minFloorLimit;
            let _nv = Math.max(_floorK2, Math.round(_r2.deck[_k] * (1.0 - _w) + _tgt * _w));
            if (_nv !== _r2.deck[_k]) { _r2.deck[_k] = _nv; _anyMod1m = true; }
          }
          _clampEdgeSlope(_r1, _r1.pin1m, true);
          _enforceWaterBridge1m(_r1);
          _clampEdgeSlope(_r2, _r2.pin1m, true);
          _enforceWaterBridge1m(_r2);
        } else {
          // Separate apart (>= 9m) when merge-to-midpoint was blocked by adjacent roundabout/endpoint pins!
          // (Exception: roads sharing an endpoint within 96m converge to the same node and must merge toward tgt instead of diverging.)
          let _dyCur = Math.abs(_y1m - _y2m);
          let _dEndA = (_r1.edge.a === _r2.edge.a) ? Math.max(_midP.i, _midP.j) : ((_r1.edge.a === _r2.edge.b) ? Math.max(_midP.i, _r2.deck.length - 1 - _midP.j) : 9999);
          let _dEndB = (_r1.edge.b === _r2.edge.a) ? Math.max(_r1.deck.length - 1 - _midP.i, _midP.j) : ((_r1.edge.b === _r2.edge.b) ? Math.max(_r1.deck.length - 1 - _midP.i, _r2.deck.length - 1 - _midP.j) : 9999);
          let _dEndShared = Math.min(_dEndA, _dEndB);
          let _shareJunc = (_dEndShared <= 96);
          if (_shareJunc && _dyCur >= 4 && _dyCur <= 7) {
            if (_pass1m >= 2) {
              _r1.horizPerVert = 2;
              _r2.horizPerVert = 2;
            }
            // Co-aligned shared stem (minD < 4.5m) matches nearest station 1:1 (zero slope drag); diverging lanes (>= 4.5m) use d<=9.5m Chebyshev center!
            let _pts1S = _r1.pts, _pts2S = _r2.pts;
            let _nextD1 = {}, _nextD2 = {};
            for (let _ii = Math.max(1, _cl.iMin - 1); _ii <= Math.min(_r1.deck.length - 2, _cl.iMax + 1); _ii++) {
              if (_r1.pin1m && _r1.pin1m[_ii] !== undefined) continue;
              let _x1s = _pts1S[_ii].x, _z1s = _pts1S[_ii].z;
              let _loY = 999, _hiY = -999, _bestD2 = 1e18, _bestY = 0;
              for (let _jj = Math.max(0, _cl.jMin - 2); _jj <= Math.min(_r2.deck.length - 1, _cl.jMax + 2); _jj++) {
                let _dx = _x1s - _pts2S[_jj].x, _dz = _z1s - _pts2S[_jj].z;
                let _d2 = _dx * _dx + _dz * _dz;
                if (_d2 <= 90.25) {
                  let _yj = _r2.deck[_jj];
                  if (_yj < _loY) _loY = _yj;
                  if (_yj > _hiY) _hiY = _yj;
                  if (_d2 < _bestD2) { _bestD2 = _d2; _bestY = _yj; }
                }
              }
              if (_hiY >= _loY) {
                let _f1 = (_r1.minDeck1m && _r1.minDeck1m[_ii] !== undefined) ? _r1.minDeck1m[_ii] : _minFloorLimit;
                let _goal1 = (_bestD2 < 20.25) ? _bestY : ((_loY + _hiY) * 0.5);
                let _tgt1 = Math.round(_r1.deck[_ii] * 0.25 + _goal1 * 0.75);
                let _nv1 = Math.max(_f1, _tgt1);
                if (_nv1 !== _r1.deck[_ii]) _nextD1[_ii] = _nv1;
              }
            }
            for (let _jj = Math.max(1, _cl.jMin - 1); _jj <= Math.min(_r2.deck.length - 2, _cl.jMax + 1); _jj++) {
              if (_r2.pin1m && _r2.pin1m[_jj] !== undefined) continue;
              let _x2s = _pts2S[_jj].x, _z2s = _pts2S[_jj].z;
              let _loY = 999, _hiY = -999, _bestD2 = 1e18, _bestY = 0;
              for (let _ii = Math.max(0, _cl.iMin - 2); _ii <= Math.min(_r1.deck.length - 1, _cl.iMax + 2); _ii++) {
                let _dx = _x2s - _pts1S[_ii].x, _dz = _z2s - _pts1S[_ii].z;
                let _d2 = _dx * _dx + _dz * _dz;
                if (_d2 <= 90.25) {
                  let _yi = _r1.deck[_ii];
                  if (_yi < _loY) _loY = _yi;
                  if (_yi > _hiY) _hiY = _yi;
                  if (_d2 < _bestD2) { _bestD2 = _d2; _bestY = _yi; }
                }
              }
              if (_hiY >= _loY) {
                let _f2 = (_r2.minDeck1m && _r2.minDeck1m[_jj] !== undefined) ? _r2.minDeck1m[_jj] : _minFloorLimit;
                let _goal2 = (_bestD2 < 20.25) ? _bestY : ((_loY + _hiY) * 0.5);
                let _tgt2 = Math.round(_r2.deck[_jj] * 0.25 + _goal2 * 0.75);
                let _nv2 = Math.max(_f2, _tgt2);
                if (_nv2 !== _r2.deck[_jj]) _nextD2[_jj] = _nv2;
              }
            }
            for (let _k1 in _nextD1) { _r1.deck[Number(_k1)] = _nextD1[_k1]; _anyMod1m = true; }
            for (let _k2 in _nextD2) { _r2.deck[Number(_k2)] = _nextD2[_k2]; _anyMod1m = true; }
            // Directional +-24m wing blend so boundary endpoints lift/lower smoothly before _clampEdgeSlope without oscillating
            let _wLJ = 24;
            let _blendWing = function (_rpW, _anchorIdx, _dirW) {
              let _ancY = _rpW.deck[_anchorIdx];
              let _adjIdx = _anchorIdx + _dirW;
              if (_adjIdx <= 0 || _adjIdx >= _rpW.deck.length - 1) return;
              let _wantUp = (_ancY > _rpW.deck[_adjIdx]);
              let _wantDn = (_ancY < _rpW.deck[_adjIdx]);
              if (!_wantUp && !_wantDn) return;
              for (let _step = 1; _step <= _wLJ; _step++) {
                let _k = _anchorIdx + _dirW * _step;
                if (_k <= 0 || _k >= _rpW.deck.length - 1) break;
                if (_rpW.pin1m && _rpW.pin1m[_k] !== undefined) continue;
                let _w = 0.5 * (1.0 + Math.cos(Math.PI * (_step / _wLJ)));
                let _fW = (_rpW.minDeck1m && _rpW.minDeck1m[_k] !== undefined) ? _rpW.minDeck1m[_k] : _minFloorLimit;
                let _nv = Math.max(_fW, Math.round(_rpW.deck[_k] * (1.0 - _w) + _ancY * _w));
                if ((_wantUp && _nv > _rpW.deck[_k]) || (_wantDn && _nv < _rpW.deck[_k])) {
                  _rpW.deck[_k] = _nv;
                  _anyMod1m = true;
                }
              }
            };
            _blendWing(_r1, _cl.iMin, -1);
            _blendWing(_r1, _cl.iMax, 1);
            _blendWing(_r2, _cl.jMin, -1);
            _blendWing(_r2, _cl.jMax, 1);
            _clampEdgeSlope(_r1, _r1.pin1m, true);
            _enforceWaterBridge1m(_r1);
            _clampEdgeSlope(_r2, _r2.pin1m, true);
            _enforceWaterBridge1m(_r2);
          } else if (_dyCur >= 4 && _dyCur <= 7) {
            let _needSep = 9 - _dyCur;
            let _hiIs1 = (_y1m >= _y2m);
            let _rpHi = _hiIs1 ? _r1 : _r2, _rpLo = _hiIs1 ? _r2 : _r1;
            let _hiMin = _hiIs1 ? _cl.iMin : _cl.jMin, _hiMax = _hiIs1 ? _cl.iMax : _cl.jMax;
            let _loMin = _hiIs1 ? _cl.jMin : _cl.iMin, _loMax = _hiIs1 ? _cl.jMax : _cl.iMax;
            let _wL = 24;
            let _sharedA = (_r1.edge.a === _r2.edge.a || _r1.edge.a === _r2.edge.b || _r1.edge.b === _r2.edge.a || _r1.edge.b === _r2.edge.b);
            let _nearSharedEnd = function (_rpX, _kX) {
              if (!_sharedA) return false;
              if ((_rpX.edge.a === _r1.edge.a || _rpX.edge.a === _r1.edge.b) && (_rpX.edge.a === _r2.edge.a || _rpX.edge.a === _r2.edge.b) && _kX <= 45) return true;
              if ((_rpX.edge.b === _r1.edge.a || _rpX.edge.b === _r1.edge.b) && (_rpX.edge.b === _r2.edge.a || _rpX.edge.b === _r2.edge.b) && (_rpX.deck.length - 1 - _kX) <= 45) return true;
              return false;
            };
            for (let _k = Math.max(1, _hiMin - _wL); _k <= Math.min(_rpHi.deck.length - 2, _hiMax + _wL); _k++) {
              if ((_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) || _nearSharedEnd(_rpHi, _k)) continue;
              let _dk = (_k < _hiMin) ? (_hiMin - _k) : ((_k > _hiMax) ? (_k - _hiMax) : 0);
              let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wL))));
              let _floorHi = (_rpHi.minDeck1m && _rpHi.minDeck1m[_k] !== undefined) ? _rpHi.minDeck1m[_k] : _minFloorLimit;
              let _nv = Math.max(_floorHi, Math.round(_rpHi.deck[_k] + _needSep * _w));
              if (_nv !== _rpHi.deck[_k]) { _rpHi.deck[_k] = _nv; _anyMod1m = true; }
            }
            _clampEdgeSlope(_rpHi, _rpHi.pin1m, true);
            _enforceWaterBridge1m(_rpHi);
            if (Math.abs(_r1.deck[_midP.i] - _r2.deck[_midP.j]) >= 4 && Math.abs(_r1.deck[_midP.i] - _r2.deck[_midP.j]) <= 7) {
              for (let _k = Math.max(1, _loMin - _wL); _k <= Math.min(_rpLo.deck.length - 2, _loMax + _wL); _k++) {
                if ((_rpLo.pin1m && _rpLo.pin1m[_k] !== undefined) || _nearSharedEnd(_rpLo, _k)) continue;
                let _dk = (_k < _loMin) ? (_loMin - _k) : ((_k > _loMax) ? (_k - _loMax) : 0);
                let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wL))));
                let _floorLo = (_rpLo.minDeck1m && _rpLo.minDeck1m[_k] !== undefined) ? _rpLo.minDeck1m[_k] : _minFloorLimit;
                let _nv = Math.max(_floorLo, Math.round(_rpLo.deck[_k] - _needSep * _w));
                if (_nv !== _rpLo.deck[_k]) { _rpLo.deck[_k] = _nv; _anyMod1m = true; }
              }
              _clampEdgeSlope(_rpLo, _rpLo.pin1m, true);
              _enforceWaterBridge1m(_rpLo);
            }
          }
        }
      }
    }
    _active1mEdges = _nextActive1m;
    if (!_anyMod1m && _pass1m >= 2) break;
  }
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    _enforceWaterBridge1m(_rawPolylines[_ei]);
  }
  // Final residual pass for stubborn _shareJunc parallel ramps (1m vertical mismatch along shared 1:3 slope)
  for (let _resTry = 0; _resTry < 3; _resTry++) {
    let _resPairs = {};
    for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
      let _r1 = _rawPolylines[_e1], _rxA1 = _r1.rxArr, _rzA1 = _r1.rzArr, _d1 = _r1.deck;
      for (let _i = 0; _i < _d1.length; _i++) {
        let _rx1 = _rxA1[_i], _rz1 = _rzA1[_i];
        let _gx1 = _rx1 >> 4, _gz1 = _rz1 >> 4;
        for (let _ox = -1; _ox <= 1; _ox++) {
          for (let _oz = -1; _oz <= 1; _oz++) {
            let _gk = _gridCell(_gx1 + _ox, _gz1 + _oz);
            let _meta = _g1mMeta[_gk];
            if (_meta === undefined || _meta === _e1) continue;
            let _arr = _g1m[_gk];
            for (let _bi = 0; _bi < _arr.length; _bi++) {
              let _b = _arr[_bi];
              if (_b.e <= _e1) continue;
              let _r2 = _rawPolylines[_b.e];
              let _dx = _rx1 - _b.x, _dz = _rz1 - _b.z;
              if (_dx * _dx + _dz * _dz > 90.25) continue;
              let _dy = Math.abs(_d1[_i] - _r2.deck[_b.s]);
              if (_dy >= 4 && _dy <= 7) {
                let _pk = _e1 * 1000 + _b.e;
                if (!_resPairs[_pk]) _resPairs[_pk] = { iMin: _i, iMax: _i, jMin: _b.s, jMax: _b.s };
                let _rpR = _resPairs[_pk];
                if (_i < _rpR.iMin) _rpR.iMin = _i;
                if (_i > _rpR.iMax) _rpR.iMax = _i;
                if (_b.s < _rpR.jMin) _rpR.jMin = _b.s;
                if (_b.s > _rpR.jMax) _rpR.jMax = _b.s;
              }
            }
          }
        }
      }
    }
    let _rk = Object.keys(_resPairs);
    if (_rk.length === 0) break;
    let _didAny = false;
    for (let _ri = 0; _ri < _rk.length; _ri++) {
      let _pk = Number(_rk[_ri]);
      let _e1 = Math.floor(_pk / 1000), _e2 = _pk % 1000;
      let _r1 = _rawPolylines[_e1], _r2 = _rawPolylines[_e2];
      let _cl = _resPairs[_pk];
      let _mi = Math.floor((_cl.iMin + _cl.iMax) / 2), _mj = Math.floor((_cl.jMin + _cl.jMax) / 2);
      let _dEndA = (_r1.edge.a === _r2.edge.a) ? Math.max(_mi, _mj) : ((_r1.edge.a === _r2.edge.b) ? Math.max(_mi, _r2.deck.length - 1 - _mj) : 9999);
      let _dEndB = (_r1.edge.b === _r2.edge.a) ? Math.max(_r1.deck.length - 1 - _mi, _mj) : ((_r1.edge.b === _r2.edge.b) ? Math.max(_r1.deck.length - 1 - _mi, _r2.deck.length - 1 - _mj) : 9999);
      if (Math.min(_dEndA, _dEndB) > 96) continue;
      let _sumD = 0, _cntD = 0;
      for (let _ii = _cl.iMin; _ii <= _cl.iMax; _ii += 2) {
        let _x1 = _r1.pts[_ii].x, _z1 = _r1.pts[_ii].z, _bD2 = 1e18, _bY = 0;
        for (let _jj = Math.max(0, _cl.jMin - 16); _jj <= Math.min(_r2.deck.length - 1, _cl.jMax + 16); _jj++) {
          let _dx = _x1 - _r2.pts[_jj].x, _dz = _z1 - _r2.pts[_jj].z, _d2 = _dx * _dx + _dz * _dz;
          if (_d2 <= 81.0 && _d2 < _bD2) { _bD2 = _d2; _bY = _r2.deck[_jj]; }
        }
        if (_bD2 <= 81.0) { _sumD += (_r1.deck[_ii] - _bY); _cntD++; }
      }
      if (_cntD === 0) continue;
      let _hi = (_sumD >= 0) ? _r1 : _r2;
      let _lo = (_sumD >= 0) ? _r2 : _r1;
      let _hiMovA = (_hi.edge.a !== "hq" && _hi.edge.a !== "citadel" && !(_hi.cols && _hi.cols[0] && _hi.cols[0].surfaceKind !== 0));
      let _hiMovB = (_hi.edge.b !== "hq" && _hi.edge.b !== "citadel" && !(_hi.cols && _hi.cols[_hi.deck.length - 1] && _hi.cols[_hi.deck.length - 1].surfaceKind !== 0));
      let _kLoH = _hiMovA ? 0 : 1;
      let _kHiH = _hiMovB ? (_hi.deck.length - 1) : (_hi.deck.length - 2);
      for (let _k = _kLoH; _k <= _kHiH; _k++) {
        if (_hi.pin1m && _hi.pin1m[_k] !== undefined) continue;
        let _xH = _hi.pts[_k].x, _zH = _hi.pts[_k].z, _bD2 = 1e18, _bY = 0;
        for (let _jj = 0; _jj < _lo.deck.length; _jj++) {
          let _dx = _xH - _lo.pts[_jj].x, _dz = _zH - _lo.pts[_jj].z, _d2 = _dx * _dx + _dz * _dz;
          if (_d2 <= 81.0 && _d2 < _bD2) { _bD2 = _d2; _bY = _lo.deck[_jj]; }
        }
        if (_bD2 <= 81.0 && _hi.deck[_k] <= _bY + 3) continue;
        if (_bD2 > 81.0 && _k > 0 && _k < _hi.deck.length - 1) continue;
        if (_bD2 > 81.0 && (_k === 0 || _k === _hi.deck.length - 1)) continue;
        let _fK = (_hi.minDeck1m && _hi.minDeck1m[_k] !== undefined) ? _hi.minDeck1m[_k] : _minFloorLimit;
        if (_hi.deck[_k] > _fK) { _hi.deck[_k] -= 1; _didAny = true; }
      }
      _clampEdgeSlope(_hi, _hi.pin1m, true);
      _enforceWaterBridge1m(_hi);
    }
    if (!_didAny) break;
  }

  // Step 7d: Full 1m same-grade stem alignment (d <= 1.5m OR lateral parallel d <= 3.2m, 1 <= |dY| <= 3) AFTER Step 7c so merged approaches agree on exact integer deck Y
  let _gMerge = {};
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    let _rM = _rawPolylines[_ei], _rxM = _rM.rxArr, _rzM = _rM.rzArr, _ptsM = _rM.pts;
    let _txM = new Array(_ptsM.length), _tzM = new Array(_ptsM.length);
    for (let _s = 0; _s < _ptsM.length; _s++) {
      let _pA = _ptsM[Math.max(0, _s - 1)], _pB = _ptsM[Math.min(_ptsM.length - 1, _s + 1)];
      let _vx = _pB.x - _pA.x, _vz = _pB.z - _pA.z;
      let _vl = Math.max(1e-6, Math.hypot(_vx, _vz));
      _txM[_s] = _vx / _vl; _tzM[_s] = _vz / _vl;
      let _gk = _gridCell(_rxM[_s] >> 4, _rzM[_s] >> 4);
      let _arr = _gMerge[_gk];
      if (!_arr) { _arr = []; _gMerge[_gk] = _arr; }
      _arr.push({ e: _ei, s: _s, x: _rxM[_s], z: _rzM[_s], tx: _txM[_s], tz: _tzM[_s] });
    }
    _rM.txArr = _txM; _rM.tzArr = _tzM;
  }
  let _isSafeDeltaY = function (_ei, _s, _candY) {
    let _rS = _rawPolylines[_ei], _rx = _rS.rxArr[_s], _rz = _rS.rzArr[_s], _oldY = _rS.deck[_s];
    let _gx = _rx >> 4, _gz = _rz >> 4;
    for (let _ox = -1; _ox <= 1; _ox++) {
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _gMerge[_gridCell(_gx + _ox, _gz + _oz)];
        if (!_arr) continue;
        for (let _bi = 0; _bi < _arr.length; _bi++) {
          let _b = _arr[_bi];
          if (_b.e === _ei) continue;
          let _dx = _rx - _b.x, _dz = _rz - _b.z;
          if (_dx * _dx + _dz * _dz < 81.0) {
            let _oy = _rawPolylines[_b.e].deck[_b.s];
            let _oldAdy = Math.abs(_oldY - _oy);
            let _ady = Math.abs(_candY - _oy);
            if ((_ady >= 4 && _ady <= 7) && (_oldAdy < 4 || _oldAdy > 7)) return false;
          }
        }
      }
    }
    return true;
  };
  let _mgLocked = {};
  for (let _mgOuter = 0; _mgOuter < 3; _mgOuter++) {
    let _mgTouched = {};
    for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
      let _r1 = _rawPolylines[_e1], _rxA1 = _r1.rxArr, _rzA1 = _r1.rzArr, _d1 = _r1.deck, _txA1 = _r1.txArr, _tzA1 = _r1.tzArr;
      for (let _i = 0; _i < _d1.length; _i++) {
        let _rx1 = _rxA1[_i], _rz1 = _rzA1[_i], _tx1 = _txA1[_i], _tz1 = _tzA1[_i];
        let _gx1 = _rx1 >> 4, _gz1 = _rz1 >> 4;
        let _bestByEdge = {};
        for (let _ox = -1; _ox <= 1; _ox++) {
          for (let _oz = -1; _oz <= 1; _oz++) {
            let _arr = _gMerge[_gridCell(_gx1 + _ox, _gz1 + _oz)];
            if (!_arr) continue;
            for (let _bi = 0; _bi < _arr.length; _bi++) {
              let _b = _arr[_bi];
              if (_b.e <= _e1) continue;
              let _dx = _rx1 - _b.x, _dz = _rz1 - _b.z;
              let _d2 = _dx * _dx + _dz * _dz;
              if (_d2 > 10.24) continue;
              if (_d2 > 2.25) {
                let _tDot = Math.abs(_tx1 * _b.tx + _tz1 * _b.tz);
                let _longD = Math.abs(_dx * _tx1 + _dz * _tz1);
                if (_tDot < 0.7 || _longD > 1.2) continue;
              }
              let _prevB = _bestByEdge[_b.e];
              if (!_prevB || _d2 < _prevB.d2) _bestByEdge[_b.e] = { s: _b.s, d2: _d2 };
            }
          }
        }
        for (let _ekB in _bestByEdge) {
          let _e2 = Number(_ekB), _j = _bestByEdge[_ekB].s;
          let _r2 = _rawPolylines[_e2];
          let _y1 = _d1[_i], _y2 = _r2.deck[_j];
          let _ady = Math.abs(_y1 - _y2);
          if (_ady < 1 || _ady > 3) continue;
          let _p1 = (_r1.pin1m && _r1.pin1m[_i] !== undefined) || (_i === 0) || (_i === _d1.length - 1);
          let _p2 = (_r2.pin1m && _r2.pin1m[_j] !== undefined) || (_j === 0) || (_j === _r2.deck.length - 1);
          let _m1 = (_r1.minDeck1m && _r1.minDeck1m[_i] !== undefined) ? _r1.minDeck1m[_i] : _minFloorLimit;
          let _m2 = (_r2.minDeck1m && _r2.minDeck1m[_j] !== undefined) ? _r2.minDeck1m[_j] : _minFloorLimit;
          let _ty = (_p1 && !_p2) ? _y1 : ((_p2 && !_p1) ? _y2 : Math.max(_y1, _y2));
          _ty = Math.max(_ty, _m1, _m2);
          if (_y1 !== _ty && !_p1 && _isSafeDeltaY(_e1, _i, _ty)) { _d1[_i] = _ty; _mgTouched[_e1] = true; }
          if (_y2 !== _ty && !_p2 && _isSafeDeltaY(_e2, _j, _ty)) { _r2.deck[_j] = _ty; _mgTouched[_e2] = true; }
          if (!_mgLocked[_e1]) _mgLocked[_e1] = {};
          if (!_mgLocked[_e2]) _mgLocked[_e2] = {};
          _mgLocked[_e1][_i] = true;
          _mgLocked[_e2][_j] = true;
        }
      }
    }
    let _anyMg = false;
    for (let _mk in _mgTouched) {
      _anyMg = true;
      let _eiM = Number(_mk);
      let _rm = _rawPolylines[_eiM];
      let _dm = _rm.deck, _Sm = _dm.length - 1, _ptsm = _rm.pts, _rxm = _rm.rxArr, _rzm = _rm.rzArr;
      let _lk = _mgLocked[_eiM] || {};
      let _pm = _rm.pin1m || {};
      let _md = _rm.minDeck1m || [];
      for (let _rpIt = 0; _rpIt < 6; _rpIt++) {
        for (let _s = 1; _s < _Sm; _s++) {
          if (_lk[_s] || _pm[_s] !== undefined) continue;
          let _lo = Math.max(_minFloorLimit, (_md[_s] !== undefined ? _md[_s] : _minFloorLimit), _dm[_s - 1] - 1);
          let _hi = Math.min(250, _dm[_s - 1] + 1);
          for (let _kb = _s - 1; _kb >= 0 && (_s - _kb) <= 6; _kb--) {
            if (_rxm[_s] === _rxm[_kb] && _rzm[_s] === _rzm[_kb]) {
              _lo = Math.max(_lo, _dm[_kb]);
              _hi = Math.min(_hi, _dm[_kb]);
            } else {
              let _rd = Math.hypot(_rxm[_s] - _rxm[_kb], _rzm[_s] - _rzm[_kb]);
              let _mxD = (_rd < 2.0) ? 1 : Math.max(1, Math.floor(_rd * 0.5 + 1e-6));
              if ((_s - _kb) === 3 && _rd > 1.0) _mxD = Math.floor(_rd * 0.5 + 1e-6);
              _lo = Math.max(_lo, _dm[_kb] - _mxD);
              _hi = Math.min(_hi, _dm[_kb] + _mxD);
            }
          }
          if (_lo <= _hi) {
            let _candF = Math.max(_lo, Math.min(_hi, _dm[_s]));
            if (_candF !== _dm[_s] && _isSafeDeltaY(_eiM, _s, _candF)) _dm[_s] = _candF;
          }
        }
        for (let _s = _Sm - 1; _s >= 1; _s--) {
          if (_lk[_s] || _pm[_s] !== undefined) continue;
          let _lo = Math.max(_minFloorLimit, (_md[_s] !== undefined ? _md[_s] : _minFloorLimit), _dm[_s + 1] - 1);
          let _hi = Math.min(250, _dm[_s + 1] + 1);
          for (let _kf = _s + 1; _kf <= _Sm && (_kf - _s) <= 6; _kf++) {
            if (_rxm[_s] === _rxm[_kf] && _rzm[_s] === _rzm[_kf]) {
              _lo = Math.max(_lo, _dm[_kf]);
              _hi = Math.min(_hi, _dm[_kf]);
            } else {
              let _rd = Math.hypot(_rxm[_kf] - _rxm[_s], _rzm[_kf] - _rzm[_s]);
              let _mxD = (_rd < 2.0) ? 1 : Math.max(1, Math.floor(_rd * 0.5 + 1e-6));
              if ((_kf - _s) === 3 && _rd > 1.0) _mxD = Math.floor(_rd * 0.5 + 1e-6);
              _lo = Math.max(_lo, _dm[_kf] - _mxD);
              _hi = Math.min(_hi, _dm[_kf] + _mxD);
            }
          }
          if (_lo <= _hi) {
            let _candB = Math.max(_lo, Math.min(_hi, _dm[_s]));
            if (_candB !== _dm[_s] && _isSafeDeltaY(_eiM, _s, _candB)) _dm[_s] = _candB;
          }
        }
      }
    }
    if (!_anyMg) break;
  }
  // Final guarded slope/pit-fill/merge-sync pass: fixes any residual >0.50 rounded-chord slopes, single-point pits, & merged stems without introducing 4<=dY<=7 overlaps
  for (let _slPass = 0; _slPass < 20; _slPass++) {
    let _slChg = false;
    let _slModList = [];
    for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
      let _rS = _rawPolylines[_ei], _dS = _rS.deck, _rxS = _rS.rxArr, _rzS = _rS.rzArr;
      for (let _s = 1; _s + 1 < _dS.length; _s++) {
        if (_dS[_s - 1] > _dS[_s] && _dS[_s + 1] > _dS[_s]) {
          let _candY = Math.min(_dS[_s - 1], _dS[_s + 1]);
          if (!(_rS.pin1m && _rS.pin1m[_s] !== undefined) && _isSafeDeltaY(_ei, _s, _candY)) {
            _dS[_s] = _candY;
            _slModList.push({ e: _ei, s: _s });
            _slChg = true;
          }
        } else if (_dS[_s - 1] === _dS[_s + 1] && _dS[_s] === _dS[_s - 1] + 1) {
          let _candSp = _dS[_s - 1];
          let _fSp = (_rS.minDeck1m && _rS.minDeck1m[_s] !== undefined) ? _rS.minDeck1m[_s] : _minFloorLimit;
          if (!(_rS.pin1m && _rS.pin1m[_s] !== undefined) && _candSp >= _fSp && _isSafeDeltaY(_ei, _s, _candSp)) {
            let _slpOkSp = true;
            for (let _ks = Math.max(0, _s - 4); _ks <= Math.min(_dS.length - 1, _s + 4); _ks++) {
              if (_ks === _s) continue;
              let _rds = Math.hypot(_rxS[_ks] - _rxS[_s], _rzS[_ks] - _rzS[_s]);
              let _mxs = (_rds === 0) ? 0 : (((Math.abs(_ks - _s) >= 3 && _rds > 1.0) || _rds >= 2.0) ? Math.floor(0.50 * _rds + 1e-6) : 1);
              if (Math.abs(_candSp - _dS[_ks]) > _mxs) { _slpOkSp = false; break; }
            }
            if (_slpOkSp) {
              _dS[_s] = _candSp;
              _slModList.push({ e: _ei, s: _s });
              _slChg = true;
            }
          }
        }
      }
      for (let _s = 1; _s + 1 < _dS.length - 1; _s++) {
        if (_rxS[_s] === _rxS[_s + 1] && _rzS[_s] === _rzS[_s + 1] && _dS[_s] !== _dS[_s + 1]) {
          let _tyD = Math.max(_dS[_s], _dS[_s + 1]);
          if (_dS[_s] !== _tyD && _s > 0 && !(_rS.pin1m && _rS.pin1m[_s] !== undefined) && _isSafeDeltaY(_ei, _s, _tyD)) { _dS[_s] = _tyD; _slModList.push({ e: _ei, s: _s }); _slChg = true; }
          if (_dS[_s + 1] !== _tyD && (_s + 1) < _dS.length - 1 && !(_rS.pin1m && _rS.pin1m[_s + 1] !== undefined) && _isSafeDeltaY(_ei, _s + 1, _tyD)) { _dS[_s + 1] = _tyD; _slModList.push({ e: _ei, s: _s + 1 }); _slChg = true; }
        }
      }
      for (let _s = 0; _s + 3 < _dS.length; _s++) {
        let _rd = Math.hypot(_rxS[_s + 3] - _rxS[_s], _rzS[_s + 3] - _rzS[_s]);
        if (_rd <= 1.0) continue;
        let _mxD = Math.floor(_rd * 0.5 + 1e-6);
        let _can0 = (_s > 0) && !(_rS.pin1m && _rS.pin1m[_s] !== undefined);
        let _can3 = (_s + 3 < _dS.length - 1) && !(_rS.pin1m && _rS.pin1m[_s + 3] !== undefined);
        if (_dS[_s] - _dS[_s + 3] > _mxD) {
          let _ny = _dS[_s] - _mxD;
          let _mMin3 = (_rS.minDeck1m && _rS.minDeck1m[_s + 3] !== undefined) ? _rS.minDeck1m[_s + 3] : _minFloorLimit;
          if (_can3 && _ny >= _mMin3 && _isSafeDeltaY(_ei, _s + 3, _ny)) { _dS[_s + 3] = _ny; _slModList.push({ e: _ei, s: _s + 3 }); _slChg = true; }
          else {
            let _nyHi = _dS[_s + 3] + _mxD;
            let _mMin0 = (_rS.minDeck1m && _rS.minDeck1m[_s] !== undefined) ? _rS.minDeck1m[_s] : _minFloorLimit;
            if (_can0 && _nyHi >= _mMin0 && _isSafeDeltaY(_ei, _s, _nyHi)) { _dS[_s] = _nyHi; _slModList.push({ e: _ei, s: _s }); _slChg = true; }
          }
        } else if (_dS[_s + 3] - _dS[_s] > _mxD) {
          let _ny = _dS[_s + 3] - _mxD;
          let _mMin0 = (_rS.minDeck1m && _rS.minDeck1m[_s] !== undefined) ? _rS.minDeck1m[_s] : _minFloorLimit;
          if (_can0 && _ny >= _mMin0 && _isSafeDeltaY(_ei, _s, _ny)) { _dS[_s] = _ny; _slModList.push({ e: _ei, s: _s }); _slChg = true; }
          else {
            let _nyHi = _dS[_s] + _mxD;
            let _mMin3 = (_rS.minDeck1m && _rS.minDeck1m[_s + 3] !== undefined) ? _rS.minDeck1m[_s + 3] : _minFloorLimit;
            if (_can3 && _nyHi >= _mMin3 && _isSafeDeltaY(_ei, _s + 3, _nyHi)) { _dS[_s + 3] = _nyHi; _slModList.push({ e: _ei, s: _s + 3 }); _slChg = true; }
          }
        }
      }
    }
    for (let _mi = 0; _mi < _slModList.length && _mi < 4096; _mi++) {
      let _m = _slModList[_mi];
      let _r1 = _rawPolylines[_m.e], _rx1 = _r1.rxArr[_m.s], _rz1 = _r1.rzArr[_m.s], _tx1 = _r1.txArr[_m.s], _tz1 = _r1.tzArr[_m.s];
      let _gx1 = _rx1 >> 4, _gz1 = _rz1 >> 4;
      for (let _ox = -1; _ox <= 1; _ox++) {
        for (let _oz = -1; _oz <= 1; _oz++) {
          let _arr = _gMerge[_gridCell(_gx1 + _ox, _gz1 + _oz)];
          if (!_arr) continue;
          for (let _bi = 0; _bi < _arr.length; _bi++) {
            let _b = _arr[_bi];
            if (_b.e === _m.e) continue;
            let _dx = _rx1 - _b.x, _dz = _rz1 - _b.z;
            let _d2 = _dx * _dx + _dz * _dz;
            if (_d2 > 10.24) continue;
            if (_d2 > 2.25) {
              let _tDot = Math.abs(_tx1 * _b.tx + _tz1 * _b.tz);
              let _longD = Math.abs(_dx * _tx1 + _dz * _tz1);
              if (_tDot < 0.7 || _longD > 1.2) continue;
            }
            let _r2 = _rawPolylines[_b.e];
            let _y1 = _r1.deck[_m.s], _y2 = _r2.deck[_b.s];
            if (_y1 !== _y2 && Math.abs(_y1 - _y2) <= 3) {
              let _ty = Math.max(_y1, _y2);
              if (_y1 !== _ty && _m.s > 0 && _m.s < _r1.deck.length - 1 && !(_r1.pin1m && _r1.pin1m[_m.s] !== undefined) && _isSafeDeltaY(_m.e, _m.s, _ty)) { _r1.deck[_m.s] = _ty; _slModList.push({ e: _m.e, s: _m.s }); _slChg = true; }
              if (_y2 !== _ty && _b.s > 0 && _b.s < _r2.deck.length - 1 && !(_r2.pin1m && _r2.pin1m[_b.s] !== undefined) && _isSafeDeltaY(_b.e, _b.s, _ty)) { _r2.deck[_b.s] = _ty; _slModList.push({ e: _b.e, s: _b.s }); _slChg = true; }
            }
          }
        }
      }
    }
    if (!_slChg) break;
  }

  let _hasSlopeViol = function (_rC) {
    let _dC = _rC.deck, _rxC = _rC.rxArr, _rzC = _rC.rzArr, _SC = _dC.length - 1;
    for (let _s = 0; _s < _SC; _s++) {
      let _jMax = Math.min(_SC, _s + 4);
      for (let _j = _s + 1; _j <= _jMax; _j++) {
        let _rd = Math.hypot(_rxC[_j] - _rxC[_s], _rzC[_j] - _rzC[_s]);
        let _step = _j - _s;
        if (_rd === 0) {
          if (_dC[_j] !== _dC[_s]) return true;
        } else if ((_step >= 3 && _rd > 1.0) || _rd >= 2.0) {
          if (Math.abs(_dC[_j] - _dC[_s]) > Math.floor(0.50 * _rd + 1e-6)) return true;
        } else if (Math.abs(_dC[_j] - _dC[_s]) > 1) {
          return true;
        }
      }
    }
    return false;
  };
  let _mxStepArr = function (_rxA, _rzA, _a, _b) {
    let _dx = _rxA[_b] - _rxA[_a], _dz = _rzA[_b] - _rzA[_a];
    if (_dx === 0 && _dz === 0) return 0;
    let _rd = Math.hypot(_dx, _dz);
    let _st = Math.abs(_b - _a);
    if (_st <= 1) return 1;
    if (_st >= 3 && _rd > 1.0) return Math.min(_st, Math.max(1, Math.floor(0.35 * _rd + 1e-6)));
    return 1;
  };
  let _runMonotoneArr = function (_dF, _rxF, _rzF, _mdF, _anchMask, _SF, _minFl) {
    for (let _sw = 0; _sw < 24; _sw++) {
      let _chgB = false;
      for (let _s = 1; _s < _SF; _s++) {
        if (_anchMask[_s]) continue;
        let _fS = (_mdF[_s] !== undefined) ? _mdF[_s] : _minFl;
        let _lb = Math.max(_fS, _dF[_s]);
        let _kMin = Math.max(0, _s - 4), _kMax = Math.min(_SF, _s + 4);
        for (let _k = _kMin; _k <= _kMax; _k++) {
          if (_k === _s) continue;
          let _cand = _dF[_k] - _mxStepArr(_rxF, _rzF, _s, _k);
          if (_cand > _lb) _lb = _cand;
        }
        if (_lb > _dF[_s]) { _dF[_s] = _lb; _chgB = true; }
      }
      for (let _s = _SF - 1; _s >= 1; _s--) {
        if (_anchMask[_s]) continue;
        let _fS = (_mdF[_s] !== undefined) ? _mdF[_s] : _minFl;
        let _lb = Math.max(_fS, _dF[_s]);
        let _kMin = Math.max(0, _s - 4), _kMax = Math.min(_SF, _s + 4);
        for (let _k = _kMin; _k <= _kMax; _k++) {
          if (_k === _s) continue;
          let _cand = _dF[_k] - _mxStepArr(_rxF, _rzF, _s, _k);
          if (_cand > _lb) _lb = _cand;
        }
        if (_lb > _dF[_s]) { _dF[_s] = _lb; _chgB = true; }
      }
      if (!_chgB) break;
    }
    for (let _sw = 0; _sw < 24; _sw++) {
      let _chgA = false;
      for (let _s = _SF - 1; _s >= 1; _s--) {
        if (_anchMask[_s]) continue;
        let _fS = (_mdF[_s] !== undefined) ? _mdF[_s] : _minFl;
        if (_dF[_s] <= _fS) continue;
        let _ub = _dF[_s];
        let _kMin = Math.max(0, _s - 4), _kMax = Math.min(_SF, _s + 4);
        for (let _k = _kMin; _k <= _kMax; _k++) {
          if (_k === _s) continue;
          let _cand = _dF[_k] + _mxStepArr(_rxF, _rzF, _s, _k);
          if (_cand < _ub) _ub = _cand;
        }
        let _nv = Math.max(_fS, _ub);
        if (_nv < _dF[_s]) { _dF[_s] = _nv; _chgA = true; }
      }
      for (let _s = 1; _s < _SF; _s++) {
        if (_anchMask[_s]) continue;
        let _fS = (_mdF[_s] !== undefined) ? _mdF[_s] : _minFl;
        if (_dF[_s] <= _fS) continue;
        let _ub = _dF[_s];
        let _kMin = Math.max(0, _s - 4), _kMax = Math.min(_SF, _s + 4);
        for (let _k = _kMin; _k <= _kMax; _k++) {
          if (_k === _s) continue;
          let _cand = _dF[_k] + _mxStepArr(_rxF, _rzF, _s, _k);
          if (_cand < _ub) _ub = _cand;
        }
        let _nv = Math.max(_fS, _ub);
        if (_nv < _dF[_s]) { _dF[_s] = _nv; _chgA = true; }
      }
      if (!_chgA) break;
    }
  };
  let _fix1mSlope = function (_eiF, _lockMerged) {
    let _queue = [{ ei: _eiF, lock: Boolean(_lockMerged) }];
    let _inQ = {};
    _inQ[_eiF] = true;
    let _edgeRuns = {};
    let _liftedMaxY = {};
    let _loweredMinY = {};
    let _qHead = 0;
    let _maxBudget = Math.max(64, _rawPolylines.length * 4);
    while (_qHead < _queue.length && _qHead < _maxBudget) {
      let _job = _queue[_qHead++];
      let _curEi = _job.ei;
      let _curLock = _job.lock;
      _inQ[_curEi] = false;
      let _rc = _edgeRuns[_curEi] || 0;
      if (_rc >= 6) continue;
      let _rF = _rawPolylines[_curEi];
      if (!_rF || !_hasSlopeViol(_rF)) continue;
      _edgeRuns[_curEi] = _rc + 1;

      let _dF = _rF.deck, _rxF = _rF.rxArr, _rzF = _rF.rzArr, _SF = _dF.length - 1;
      let _pmF = _rF.pin1m || {}, _mdF = _rF.minDeck1m || [], _lkF = _curLock ? (_mgLocked[_curEi] || {}) : {};
      let _anch = new Array(_SF + 1);
      for (let _s = 0; _s <= _SF; _s++) {
        let _hasPinNb = false;
        if (_pmF[_s] === undefined && _s > 0 && _s < _SF) {
          let _rxA = _rxF[_s], _rzA = _rzF[_s], _gxA = _rxA >> 4, _gzA = _rzA >> 4;
          for (let _ox = -1; _ox <= 1 && !_hasPinNb; _ox++) {
            for (let _oz = -1; _oz <= 1 && !_hasPinNb; _oz++) {
              let _arr = _gMerge[_gridCell(_gxA + _ox, _gzA + _oz)];
              if (!_arr) continue;
              for (let _bi = 0; _bi < _arr.length; _bi++) {
                let _b = _arr[_bi];
                if (_b.e === _curEi) continue;
                let _dx = _rxA - _b.x, _dz = _rzA - _b.z;
                if (_dx * _dx + _dz * _dz <= 2.25) {
                  let _rB = _rawPolylines[_b.e];
                  if (_rB.pin1m && _rB.pin1m[_b.s] !== undefined && _dF[_s] === _rB.deck[_b.s]) { _hasPinNb = true; break; }
                }
              }
            }
          }
        }
        _anch[_s] = (_s === 0 || _s === _SF || _pmF[_s] !== undefined || _hasPinNb || Boolean(_lkF[_s]));
      }
      _runMonotoneArr(_dF, _rxF, _rzF, _mdF, _anch, _SF, _minFloorLimit);
      if (_hasSlopeViol(_rF)) {
        let _anchHard = new Array(_SF + 1);
        for (let _s = 0; _s <= _SF; _s++) _anchHard[_s] = (_s === 0 || _s === _SF || _pmF[_s] !== undefined);
        _runMonotoneArr(_dF, _rxF, _rzF, _mdF, _anchHard, _SF, _minFloorLimit);
      }
      if (_hasSlopeViol(_rF)) {
        let _anchEnds = new Array(_SF + 1);
        for (let _s = 0; _s <= _SF; _s++) _anchEnds[_s] = (_s === 0 || _s === _SF);
        _runMonotoneArr(_dF, _rxF, _rzF, _mdF, _anchEnds, _SF, _minFloorLimit);
        if (_hasSlopeViol(_rF)) {
          // Tier 4a: if a wet/bridge minDeck1m floor near an outpost endpoint forces y[end] higher than node.y, lift movable endpoint(s) + sync iteratively
          let _canLift0 = Boolean(!_rF.edge || (_rF.edge.a !== "hq" && _rF.edge.a !== "citadel"));
          let _canLiftS = Boolean(!_rF.edge || (_rF.edge.b !== "hq" && _rF.edge.b !== "citadel"));
          let _old0 = _dF[0], _oldS = _dF[_SF];
          let _anchT4 = new Array(_SF + 1);
          for (let _s = 0; _s <= _SF; _s++) _anchT4[_s] = ((_s === 0 && !_canLift0) || (_s === _SF && !_canLiftS));
          for (let _sw = 0; _sw < 24; _sw++) {
            let _chg4 = false;
            for (let _s = 0; _s <= _SF; _s++) {
              if (_anchT4[_s]) continue;
              let _fS = (_mdF[_s] !== undefined) ? _mdF[_s] : _minFloorLimit;
              let _lb = Math.max(_fS, _dF[_s]);
              let _kMin = Math.max(0, _s - 4), _kMax = Math.min(_SF, _s + 4);
              for (let _k = _kMin; _k <= _kMax; _k++) {
                if (_k === _s) continue;
                let _cand = _dF[_k] - _mxStepArr(_rxF, _rzF, _s, _k);
                if (_cand > _lb) _lb = _cand;
              }
              if (_lb > _dF[_s]) { _dF[_s] = _lb; _chg4 = true; }
            }
            for (let _s = _SF; _s >= 0; _s--) {
              if (_anchT4[_s]) continue;
              let _fS = (_mdF[_s] !== undefined) ? _mdF[_s] : _minFloorLimit;
              let _lb = Math.max(_fS, _dF[_s]);
              let _kMin = Math.max(0, _s - 4), _kMax = Math.min(_SF, _s + 4);
              for (let _k = _kMin; _k <= _kMax; _k++) {
                if (_k === _s) continue;
                let _cand = _dF[_k] - _mxStepArr(_rxF, _rzF, _s, _k);
                if (_cand > _lb) _lb = _cand;
              }
              if (_lb > _dF[_s]) { _dF[_s] = _lb; _chg4 = true; }
            }
            if (!_chg4) break;
          }
          _runMonotoneArr(_dF, _rxF, _rzF, _mdF, _anchEnds, _SF, _minFloorLimit);
          let _syncLiftedNode = function (_nodeId, _newY) {
            if (!_nodeId) return;
            if (_liftedMaxY[_nodeId] !== undefined && _newY <= _liftedMaxY[_nodeId]) return;
            _liftedMaxY[_nodeId] = _newY;
            let _liftedNd = null;
            if (typeof _nodes !== "undefined" && Array.isArray(_nodes)) {
              for (let _ni = 0; _ni < _nodes.length; _ni++) {
                if (_nodes[_ni] && (_nodes[_ni].id === _nodeId || ("op_" + _nodes[_ni].idx) === _nodeId) && _nodes[_ni].y < _newY) {
                  _nodes[_ni].y = _newY;
                  _liftedNd = _nodes[_ni];
                }
              }
            }
            let _liftPinNear = function (_rTg, _ndTg, _fromStart) {
              if (!_rTg || !_ndTg || !_rTg.pin1m || !_rTg.pts) return;
              let _limOp = ((typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_p, _ndTg, null) : 19) + 3.5;
              let _limOpSq = _limOp * _limOp;
              let _k0 = _fromStart ? 1 : Math.max(1, _rTg.deck.length - 33);
              let _k1 = _fromStart ? Math.min(_rTg.deck.length - 2, 32) : (_rTg.deck.length - 2);
              for (let _k = _k0; _k <= _k1; _k++) {
                if (_rTg.pin1m[_k] !== undefined && _rTg.cols && _rTg.cols[_k] && _rTg.cols[_k].surfaceKind === 0) {
                  let _dx = _rTg.pts[_k].x - _ndTg.x, _dz = _rTg.pts[_k].z - _ndTg.z;
                  if (_dx * _dx + _dz * _dz <= _limOpSq && _rTg.pin1m[_k] < _newY) {
                    _rTg.pin1m[_k] = _newY;
                    _rTg.deck[_k] = _newY;
                  }
                }
              }
            };
            if (_liftedNd) _liftPinNear(_rF, _liftedNd, _rF.edge && _rF.edge.a === _nodeId);
            for (let _oi = 0; _oi < _rawPolylines.length; _oi++) {
              if (_oi === _curEi) continue;
              let _rO = _rawPolylines[_oi];
              if (!_rO || !_rO.edge || !_rO.deck || _rO.deck.length === 0) continue;
              let _touchedO = false;
              if (_rO.edge.a === _nodeId && _rO.deck[0] < _newY) { _rO.deck[0] = _newY; _liftPinNear(_rO, _liftedNd, true); _touchedO = true; }
              if (_rO.edge.b === _nodeId && _rO.deck[_rO.deck.length - 1] < _newY) { _rO.deck[_rO.deck.length - 1] = _newY; _liftPinNear(_rO, _liftedNd, false); _touchedO = true; }
              if (_touchedO && !_inQ[_oi] && (_edgeRuns[_oi] || 0) < 6 && _hasSlopeViol(_rO)) {
                _inQ[_oi] = true;
                _queue.push({ ei: _oi, lock: false });
              }
            }
          };
          if (_dF[0] > _old0 && _rF.edge) _syncLiftedNode(_rF.edge.a, _dF[0]);
          if (_dF[_SF] > _oldS && _rF.edge) _syncLiftedNode(_rF.edge.b, _dF[_SF]);
        }
        if (_hasSlopeViol(_rF)) {
          // Tier 4b: if an immovable endpoint (hq/citadel) sits lower than sum(maxStep) from a movable outpost endpoint, grade movable endpoint down within minDeck1m
          let _canLower0 = Boolean(!_rF.edge || (_rF.edge.a !== "hq" && _rF.edge.a !== "citadel"));
          let _canLowerS = Boolean(!_rF.edge || (_rF.edge.b !== "hq" && _rF.edge.b !== "citadel"));
          if (_canLower0 || _canLowerS) {
            let _old0D = _dF[0], _oldSD = _dF[_SF];
            let _anchT4b = new Array(_SF + 1);
            for (let _s = 0; _s <= _SF; _s++) _anchT4b[_s] = ((_s === 0 && !_canLower0) || (_s === _SF && !_canLowerS));
            for (let _sw = 0; _sw < 24; _sw++) {
              let _chg4b = false;
              for (let _s = _SF; _s >= 0; _s--) {
                if (_anchT4b[_s]) continue;
                let _fS = (_mdF[_s] !== undefined) ? _mdF[_s] : _minFloorLimit;
                if (_dF[_s] <= _fS) continue;
                let _ub = _dF[_s];
                let _kMin = Math.max(0, _s - 4), _kMax = Math.min(_SF, _s + 4);
                for (let _k = _kMin; _k <= _kMax; _k++) {
                  if (_k === _s) continue;
                  let _cand = _dF[_k] + _mxStepArr(_rxF, _rzF, _s, _k);
                  if (_cand < _ub) _ub = _cand;
                }
                let _nv = Math.max(_fS, _ub);
                if (_nv < _dF[_s]) { _dF[_s] = _nv; _chg4b = true; }
              }
              for (let _s = 0; _s <= _SF; _s++) {
                if (_anchT4b[_s]) continue;
                let _fS = (_mdF[_s] !== undefined) ? _mdF[_s] : _minFloorLimit;
                if (_dF[_s] <= _fS) continue;
                let _ub = _dF[_s];
                let _kMin = Math.max(0, _s - 4), _kMax = Math.min(_SF, _s + 4);
                for (let _k = _kMin; _k <= _kMax; _k++) {
                  if (_k === _s) continue;
                  let _cand = _dF[_k] + _mxStepArr(_rxF, _rzF, _s, _k);
                  if (_cand < _ub) _ub = _cand;
                }
                let _nv = Math.max(_fS, _ub);
                if (_nv < _dF[_s]) { _dF[_s] = _nv; _chg4b = true; }
              }
              if (!_chg4b) break;
            }
            _runMonotoneArr(_dF, _rxF, _rzF, _mdF, _anchEnds, _SF, _minFloorLimit);
            let _syncLoweredNode = function (_nodeId, _newY) {
              if (!_nodeId) return;
              if (_liftedMaxY[_nodeId] !== undefined) return;
              if (_loweredMinY[_nodeId] !== undefined && _newY >= _loweredMinY[_nodeId]) return;
              _loweredMinY[_nodeId] = _newY;
              let _loweredNd = null;
              if (typeof _nodes !== "undefined" && Array.isArray(_nodes)) {
                for (let _ni = 0; _ni < _nodes.length; _ni++) {
                  if (_nodes[_ni] && (_nodes[_ni].id === _nodeId || ("op_" + _nodes[_ni].idx) === _nodeId) && _nodes[_ni].y > _newY) {
                    _nodes[_ni].y = _newY;
                    _loweredNd = _nodes[_ni];
                  }
                }
              }
              let _lowerPinNear = function (_rTg, _ndTg, _fromStart) {
                if (!_rTg || !_ndTg || !_rTg.pin1m || !_rTg.pts) return;
                let _limOp = ((typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_p, _ndTg, null) : 19) + 3.5;
                let _limOpSq = _limOp * _limOp;
                let _k0 = _fromStart ? 1 : Math.max(1, _rTg.deck.length - 33);
                let _k1 = _fromStart ? Math.min(_rTg.deck.length - 2, 32) : (_rTg.deck.length - 2);
                for (let _k = _k0; _k <= _k1; _k++) {
                  if (_rTg.pin1m[_k] !== undefined && _rTg.cols && _rTg.cols[_k] && _rTg.cols[_k].surfaceKind === 0) {
                    let _dx = _rTg.pts[_k].x - _ndTg.x, _dz = _rTg.pts[_k].z - _ndTg.z;
                    let _fK = (_rTg.minDeck1m && _rTg.minDeck1m[_k] !== undefined) ? _rTg.minDeck1m[_k] : _minFloorLimit;
                    let _nv = Math.max(_fK, _newY);
                    if (_dx * _dx + _dz * _dz <= _limOpSq && _rTg.pin1m[_k] > _nv) {
                      _rTg.pin1m[_k] = _nv;
                      _rTg.deck[_k] = _nv;
                    }
                  }
                }
              };
              if (_loweredNd) _lowerPinNear(_rF, _loweredNd, _rF.edge && _rF.edge.a === _nodeId);
              for (let _oi = 0; _oi < _rawPolylines.length; _oi++) {
                if (_oi === _curEi) continue;
                let _rO = _rawPolylines[_oi];
                if (!_rO || !_rO.edge || !_rO.deck || _rO.deck.length === 0) continue;
                let _touchedO = false;
                let _mdO = _rO.minDeck1m || [];
                if (_rO.edge.a === _nodeId && _rO.deck[0] > _newY) {
                  let _fO0 = (_mdO[0] !== undefined) ? _mdO[0] : _minFloorLimit;
                  let _nv0 = Math.max(_fO0, _newY);
                  if (_nv0 < _rO.deck[0]) { _rO.deck[0] = _nv0; _lowerPinNear(_rO, _loweredNd, true); _touchedO = true; }
                }
                let _lastO = _rO.deck.length - 1;
                if (_rO.edge.b === _nodeId && _rO.deck[_lastO] > _newY) {
                  let _fOS = (_mdO[_lastO] !== undefined) ? _mdO[_lastO] : _minFloorLimit;
                  let _nvS = Math.max(_fOS, _newY);
                  if (_nvS < _rO.deck[_lastO]) { _rO.deck[_lastO] = _nvS; _lowerPinNear(_rO, _loweredNd, false); _touchedO = true; }
                }
                if (_touchedO && !_inQ[_oi] && (_edgeRuns[_oi] || 0) < 6 && _hasSlopeViol(_rO)) {
                  _inQ[_oi] = true;
                  _queue.push({ ei: _oi, lock: false });
                }
              }
            };
            if (_dF[0] < _old0D && _rF.edge) _syncLoweredNode(_rF.edge.a, _dF[0]);
            if (_dF[_SF] < _oldSD && _rF.edge) _syncLoweredNode(_rF.edge.b, _dF[_SF]);
          }
        }
      }
    }
  };
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    if (_hasSlopeViol(_rawPolylines[_ei])) _fix1mSlope(_ei, false);
  }

  // Resolve any residual close 3D crossing (d <= 5.5m && 4 <= dY <= 7) after Step 7d by lifting overpass / lowering underpass within 1:2 slope
  let _hasThirdCoLoc = function (_eiC, _otherC, _kC) {
    let _rC = _rawPolylines[_eiC], _rxC = _rC.rxArr[_kC], _rzC = _rC.rzArr[_kC], _txC = _rC.txArr[_kC], _tzC = _rC.tzArr[_kC];
    let _gxC = _rxC >> 4, _gzC = _rzC >> 4, _yC = _rC.deck[_kC];
    for (let _ox = -1; _ox <= 1; _ox++) {
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _gMerge[_gridCell(_gxC + _ox, _gzC + _oz)];
        if (!_arr) continue;
        for (let _bi = 0; _bi < _arr.length; _bi++) {
          let _b = _arr[_bi];
          if (_b.e === _eiC || _b.e === _otherC) continue;
          let _dx = _rxC - _b.x, _dz = _rzC - _b.z, _d2 = _dx * _dx + _dz * _dz;
          if (_d2 > 10.24) continue;
          if (_d2 > 2.25 && (Math.abs(_txC * _b.tx + _tzC * _b.tz) < 0.7 || Math.abs(_dx * _txC + _dz * _tzC) > 1.2)) continue;
          if (Math.abs(_yC - _rawPolylines[_b.e].deck[_b.s]) <= 3) return true;
        }
      }
    }
    return false;
  };
  // Resolve ALL residual <9.0m 4<=dY<=7 overlaps (both shared-outpost approaches and non-shared crossings/triangles) cleanly at 1m resolution, interleaved with co-located stem sync
  let _isMovableOutpostEnd = function (_rpE, _idxE) {
    if (_rpE.pin1m && _rpE.pin1m[_idxE] !== undefined) return false;
    if (_rpE.cols && _rpE.cols[_idxE] && _rpE.cols[_idxE].surfaceKind !== 0) return false;
    if (_idxE === 0) return (_rpE.edge.a !== "hq" && _rpE.edge.a !== "citadel");
    if (_idxE === _rpE.deck.length - 1) return (_rpE.edge.b !== "hq" && _rpE.edge.b !== "citadel");
    return false;
  };
  let _syncColocTwins = function (_rSrc, _kMin, _kMax, _touchedOut) {
    let _rxS = _rSrc.rxArr, _rzS = _rSrc.rzArr, _txS = _rSrc.txArr, _tzS = _rSrc.tzArr, _dS = _rSrc.deck;
    let _k0 = Math.max(0, _kMin), _k1 = Math.min(_dS.length - 1, _kMax);
    for (let _k = _k0; _k <= _k1; _k++) {
      let _rxH = _rxS[_k], _rzH = _rzS[_k], _txH = _txS[_k], _tzH = _tzS[_k];
      let _gxH = _rxH >> 4, _gzH = _rzH >> 4;
      for (let _ox = -1; _ox <= 1; _ox++) {
        for (let _oz = -1; _oz <= 1; _oz++) {
          let _arr = _gMerge[_gridCell(_gxH + _ox, _gzH + _oz)];
          if (!_arr) continue;
          for (let _bi = 0; _bi < _arr.length; _bi++) {
            let _b = _arr[_bi];
            let _rT = _rawPolylines[_b.e];
            if (_rT === _rSrc) continue;
            let _isEndT = (_b.s === 0 || _b.s === _rT.deck.length - 1);
            if (_isEndT && !_isMovableOutpostEnd(_rT, _b.s)) continue;
            let _dx = _rxH - _b.x, _dz = _rzH - _b.z, _d2 = _dx * _dx + _dz * _dz;
            if (_isEndT && _d2 > 0.5) continue;
            if (_d2 > 2.25 && (_d2 > 10.24 || Math.abs(_txH * _b.tx + _tzH * _b.tz) < 0.7 || Math.abs(_dx * _txH + _dz * _tzH) > 1.2)) continue;
            if (_rT.pin1m && _rT.pin1m[_b.s] !== undefined) continue;
            let _fT = (_rT.minDeck1m && _rT.minDeck1m[_b.s] !== undefined) ? _rT.minDeck1m[_b.s] : _minFloorLimit;
            let _dyT = Math.abs(_dS[_k] - _rT.deck[_b.s]);
            if (_dS[_k] >= _fT && _dyT >= 1 && _dyT <= 3 && _isSafeDeltaY(_b.e, _b.s, _dS[_k])) {
              _rT.deck[_b.s] = _dS[_k];
              _touchedOut[_b.e] = true;
            }
          }
        }
      }
    }
  };
  let _runOvPassSweep = function (_maxPasses) {
    let _changedAny = false;
    for (let _ovPass = 0; _ovPass < _maxPasses; _ovPass++) {
      let _ovPairMap = {};
      for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
        let _r1 = _rawPolylines[_e1], _rx1 = _r1.rxArr, _rz1 = _r1.rzArr, _d1 = _r1.deck;
        for (let _i = 0; _i < _d1.length; _i++) {
          let _gx1 = _rx1[_i] >> 4, _gz1 = _rz1[_i] >> 4;
          for (let _ox = -1; _ox <= 1; _ox++) {
            for (let _oz = -1; _oz <= 1; _oz++) {
              let _arr = _gMerge[_gridCell(_gx1 + _ox, _gz1 + _oz)];
              if (!_arr) continue;
              for (let _bi = 0; _bi < _arr.length; _bi++) {
                let _b = _arr[_bi];
                if (_b.e <= _e1) continue;
                let _dx = _rx1[_i] - _b.x, _dz = _rz1[_i] - _b.z;
                let _d2 = _dx * _dx + _dz * _dz;
                if (_d2 >= 81.0) continue;
                let _dy = Math.abs(_d1[_i] - _rawPolylines[_b.e].deck[_b.s]);
                if (_dy >= 4 && _dy <= 7) {
                  let _pk = _e1 * 1000 + _b.e;
                  if (!_ovPairMap[_pk]) _ovPairMap[_pk] = [];
                  _ovPairMap[_pk].push({ i: _i, j: _b.s, d2: _d2, dy: _dy });
                }
              }
            }
          }
        }
      }
      let _ovKeys = Object.keys(_ovPairMap);
      if (_ovKeys.length === 0) break;
      let _ovAny = false;
      for (let _oi = 0; _oi < _ovKeys.length; _oi++) {
        let _pk = Number(_ovKeys[_oi]);
        let _e1 = Math.floor(_pk / 1000), _e2 = _pk % 1000;
        let _r1 = _rawPolylines[_e1], _r2 = _rawPolylines[_e2];
        let _pairs = _ovPairMap[_pk];
        _pairs.sort(function (a, b) { return a.i - b.i; });
        let _clsOv = [];
        for (let _pi = 0; _pi < _pairs.length; _pi++) {
          let _pr = _pairs[_pi];
          let _lc = (_clsOv.length > 0) ? _clsOv[_clsOv.length - 1] : null;
          if (_lc && Math.abs(_pr.i - _lc.iMax) <= 10 && (_pr.j >= _lc.jMin - 16 && _pr.j <= _lc.jMax + 16)) {
            if (_pr.i < _lc.iMin) _lc.iMin = _pr.i;
            if (_pr.i > _lc.iMax) _lc.iMax = _pr.i;
            if (_pr.j < _lc.jMin) _lc.jMin = _pr.j;
            if (_pr.j > _lc.jMax) _lc.jMax = _pr.j;
            if (_pr.d2 < _lc.bestD2) { _lc.bestD2 = _pr.d2; _lc.mi = _pr.i; _lc.mj = _pr.j; }
          } else {
            _clsOv.push({ iMin: _pr.i, iMax: _pr.i, jMin: _pr.j, jMax: _pr.j, bestD2: _pr.d2, mi: _pr.i, mj: _pr.j });
          }
        }
        let _minPairEndShared = 9999;
        for (let _piM = 0; _piM < _pairs.length; _piM++) {
          let _pM = _pairs[_piM];
          let _dEA = (_r1.edge.a === _r2.edge.a) ? Math.max(_pM.i, _pM.j) : ((_r1.edge.a === _r2.edge.b) ? Math.max(_pM.i, _r2.deck.length - 1 - _pM.j) : 9999);
          let _dEB = (_r1.edge.b === _r2.edge.a) ? Math.max(_r1.deck.length - 1 - _pM.i, _pM.j) : ((_r1.edge.b === _r2.edge.b) ? Math.max(_r1.deck.length - 1 - _pM.i, _r2.deck.length - 1 - _pM.j) : 9999);
          let _dEM = Math.min(_dEA, _dEB);
          if (_dEM < _minPairEndShared) _minPairEndShared = _dEM;
        }
        for (let _ci = 0; _ci < _clsOv.length; _ci++) {
          let _ov = _clsOv[_ci];
          let _curDy = Math.abs(_r1.deck[_ov.mi] - _r2.deck[_ov.mj]);
          if (_curDy < 4 || _curDy > 7) continue;
          let _dEndA = (_r1.edge.a === _r2.edge.a) ? Math.max(_ov.mi, _ov.mj) : ((_r1.edge.a === _r2.edge.b) ? Math.max(_ov.mi, _r2.deck.length - 1 - _ov.mj) : 9999);
          let _dEndB = (_r1.edge.b === _r2.edge.a) ? Math.max(_r1.deck.length - 1 - _ov.mi, _ov.mj) : ((_r1.edge.b === _r2.edge.b) ? Math.max(_r1.deck.length - 1 - _ov.mi, _r2.deck.length - 1 - _ov.mj) : 9999);
          let _dEndShared = Math.min(_dEndA, _dEndB);
          let _hiIs1 = (_r1.deck[_ov.mi] >= _r2.deck[_ov.mj]);
          let _eHi = _hiIs1 ? _e1 : _e2, _eLo = _hiIs1 ? _e2 : _e1;
          let _rpHi = _rawPolylines[_eHi], _rpLo = _rawPolylines[_eLo];
          let _hiMin = _hiIs1 ? _ov.iMin : _ov.jMin, _hiMax = _hiIs1 ? _ov.iMax : _ov.jMax;
          let _loMin = _hiIs1 ? _ov.jMin : _ov.iMin, _loMax = _hiIs1 ? _ov.jMax : _ov.iMax;
          let _lkHi = _mgLocked[_eHi] || {}, _lkLo = _mgLocked[_eLo] || {};
          let _wOv = 16;
          let _pinCnt = 0;
          for (let _k = Math.max(1, _hiMin - 18); _k <= Math.min(_rpHi.deck.length - 2, _hiMax + 18); _k++) {
            if (_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) _pinCnt++;
          }
          for (let _k = Math.max(1, _loMin - 18); _k <= Math.min(_rpLo.deck.length - 2, _loMax + 18); _k++) {
            if (_rpLo.pin1m && _rpLo.pin1m[_k] !== undefined) _pinCnt++;
          }

          if (_dEndShared <= 48 || _minPairEndShared <= 64 || _pinCnt > 0 || _ovPass >= 5) {
            let _extremeOverlapPartnerDeck = function (_rpSrc, _kSrc, _rpPartner, _pMin, _pMax, _wantMax) {
              let _sx = _rpSrc.rxArr[_kSrc], _sz = _rpSrc.rzArr[_kSrc];
              let _extY = _wantMax ? -9999 : 9999;
              let _found = false;
              let _bestD2 = 1e18, _fbY = _rpPartner.deck[_pMin];
              let _j0 = Math.max(0, _pMin - 4), _j1 = Math.min(_rpPartner.deck.length - 1, _pMax + 4);
              for (let _j = _j0; _j <= _j1; _j++) {
                let _dx = _sx - _rpPartner.rxArr[_j], _dz = _sz - _rpPartner.rzArr[_j];
                let _d2 = _dx * _dx + _dz * _dz;
                if (_d2 < _bestD2) { _bestD2 = _d2; _fbY = _rpPartner.deck[_j]; }
                if (_d2 < 81.0) {
                  let _py = _rpPartner.deck[_j];
                  if (!_found || (_wantMax ? (_py > _extY) : (_py < _extY))) { _extY = _py; _found = true; }
                }
              }
              return _found ? _extY : _fbY;
            };
            let _wOvM0 = 24;
            let _tA = {};
            let _hiS0 = (_hiMin <= 4 && _isMovableOutpostEnd(_rpHi, 0)) ? 0 : Math.max(1, _hiMin);
            let _hiS1 = (_hiMax >= _rpHi.deck.length - 5 && _isMovableOutpostEnd(_rpHi, _rpHi.deck.length - 1)) ? (_rpHi.deck.length - 1) : Math.min(_rpHi.deck.length - 2, _hiMax);
            let _loS0 = (_loMin <= 4 && _isMovableOutpostEnd(_rpLo, 0)) ? 0 : Math.max(1, _loMin);
            let _loS1 = (_loMax >= _rpLo.deck.length - 5 && _isMovableOutpostEnd(_rpLo, _rpLo.deck.length - 1)) ? (_rpLo.deck.length - 1) : Math.min(_rpLo.deck.length - 2, _loMax);
            let _preHiTargets = null;
            if (_ovPass >= 4) {
              _preHiTargets = {};
              for (let _k = _loS0; _k <= _loS1; _k++) {
                _preHiTargets[_k] = _extremeOverlapPartnerDeck(_rpLo, _k, _rpHi, _hiMin, _hiMax, true) - 2;
              }
            }
            for (let _k = _hiS0; _k <= _hiS1; _k++) {
              if (_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) continue;
              let _fHi = (_rpHi.minDeck1m && _rpHi.minDeck1m[_k] !== undefined) ? _rpHi.minDeck1m[_k] : _minFloorLimit;
              let _loPartnerY = _extremeOverlapPartnerDeck(_rpHi, _k, _rpLo, _loMin, _loMax, false);
              let _gK = Math.max(_fHi, Math.min(_rpHi.deck[_k], _loPartnerY + 2));
              if (_gK < _rpHi.deck[_k]) { _rpHi.deck[_k] = _gK; _ovAny = true; }
            }
            for (let _k = _hiS1 + 1; _k <= Math.min(_rpHi.deck.length - 2, _hiS1 + 64); _k++) {
              if (_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) break;
              let _fHi = (_rpHi.minDeck1m && _rpHi.minDeck1m[_k] !== undefined) ? _rpHi.minDeck1m[_k] : _minFloorLimit;
              let _ceil = Math.max(_fHi, _rpHi.deck[_k - 1] + (((_k - _hiS1) % 3 === 0) ? 1 : 0));
              if (_ceil < _rpHi.deck[_k]) { _rpHi.deck[_k] = _ceil; _ovAny = true; } else break;
            }
            for (let _k = _hiS0 - 1; _k >= Math.max(1, _hiS0 - 64); _k--) {
              if (_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) break;
              let _fHi = (_rpHi.minDeck1m && _rpHi.minDeck1m[_k] !== undefined) ? _rpHi.minDeck1m[_k] : _minFloorLimit;
              let _ceil = Math.max(_fHi, _rpHi.deck[_k + 1] + (((_hiS0 - _k) % 3 === 0) ? 1 : 0));
              if (_ceil < _rpHi.deck[_k]) { _rpHi.deck[_k] = _ceil; _ovAny = true; } else break;
            }
            _fix1mSlope(_eHi, false);
            _syncColocTwins(_rpHi, _hiMin - _wOvM0 - 8, _hiMax + _wOvM0 + 8, _tA);
            for (let _te in _tA) _fix1mSlope(Number(_te), false);
            let _postJ = Math.abs(_r1.deck[_ov.mi] - _r2.deck[_ov.mj]);
            if (_ovPass >= 4 || (_postJ >= 4 && _postJ <= 7)) {
              let _tB = {};
              for (let _k = _loS0; _k <= _loS1; _k++) {
                if (_rpLo.pin1m && _rpLo.pin1m[_k] !== undefined) continue;
                let _goalLoK = (_preHiTargets && _preHiTargets[_k] !== undefined)
                  ? Math.max(_rpLo.deck[_k], _preHiTargets[_k])
                  : Math.max(_rpLo.deck[_k], _extremeOverlapPartnerDeck(_rpLo, _k, _rpHi, _hiMin, _hiMax, true) - 2);
                if (_goalLoK > _rpLo.deck[_k]) { _rpLo.deck[_k] = _goalLoK; _ovAny = true; }
              }
              for (let _k = _loS1 + 1; _k <= Math.min(_rpLo.deck.length - 2, _loS1 + 64); _k++) {
                if (_rpLo.pin1m && _rpLo.pin1m[_k] !== undefined) break;
                let _sup = _rpLo.deck[_k - 1] - (((_k - _loS1) % 3 === 0) ? 1 : 0);
                if (_sup > _rpLo.deck[_k]) { _rpLo.deck[_k] = _sup; _ovAny = true; } else break;
              }
              for (let _k = _loS0 - 1; _k >= Math.max(1, _loS0 - 64); _k--) {
                if (_rpLo.pin1m && _rpLo.pin1m[_k] !== undefined) break;
                let _sup = _rpLo.deck[_k + 1] - (((_loS0 - _k) % 3 === 0) ? 1 : 0);
                if (_sup > _rpLo.deck[_k]) { _rpLo.deck[_k] = _sup; _ovAny = true; } else break;
              }
              _fix1mSlope(_eLo, false);
              _syncColocTwins(_rpLo, _loMin - _wOvM0 - 8, _loMax + _wOvM0 + 8, _tB);
              for (let _te in _tB) _fix1mSlope(Number(_te), false);
            }
            let _postRb = Math.abs(_r1.deck[_ov.mi] - _r2.deck[_ov.mj]);
            if (_postRb >= 4 && _postRb <= 7 && _pinCnt > 0 && _ovPass >= 3 && _roundabouts.length > 0) {
              let _loIdxP = _hiIs1 ? _ov.mj : _ov.mi;
              let _lxP = _rpLo.pts[_loIdxP].x, _lzP = _rpLo.pts[_loIdxP].z;
              let _curHiP = _rpHi.deck[_hiIs1 ? _ov.mi : _ov.mj];
              for (let _rbiP = 0; _rbiP < _roundabouts.length; _rbiP++) {
                let _rbP = _roundabouts[_rbiP];
                if (Math.hypot(_lxP - _rbP.x, _lzP - _rbP.z) > 26.0) continue;
                let _oldRbY = _rbP.y;
                let _newRbY = Math.min(_curHiP - 2, _oldRbY + 2);
                if (_newRbY <= _oldRbY) continue;
                _rbP.y = _newRbY;
                for (let _eiP = 0; _eiP < _rawPolylines.length; _eiP++) {
                  let _rpP = _rawPolylines[_eiP];
                  if (!_rpP.pin1m) continue;
                  let _chgP = false;
                  for (let _sP = 0; _sP < _rpP.pts.length; _sP++) {
                    let _dxrP = _rpP.pts[_sP].x - _rbP.x, _dzrP = _rpP.pts[_sP].z - _rbP.z;
                    if (_dxrP * _dxrP + _dzrP * _dzrP <= 210.25 && _rpP.pin1m[_sP] !== undefined && _rpP.pin1m[_sP] < _newRbY && Math.abs(_rpP.deck[_sP] - _oldRbY) <= 3) {
                      _rpP.pin1m[_sP] = _newRbY;
                      if (_rpP.deck[_sP] < _newRbY) _rpP.deck[_sP] = _newRbY;
                      _chgP = true;
                    }
                  }
                  if (_chgP) { _fix1mSlope(_eiP, false); _ovAny = true; }
                }
              }
            }
            continue;
          }

          let _needOv = 9 - _curDy;
          for (let _k = Math.max(1, _hiMin - _wOv); _k <= Math.min(_rpHi.deck.length - 2, _hiMax + _wOv); _k++) {
            if ((_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) || _lkHi[_k] || _hasThirdCoLoc(_eHi, _eLo, _k)) continue;
            let _dk = (_k < _hiMin) ? (_hiMin - _k) : ((_k > _hiMax) ? (_k - _hiMax) : 0);
            let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wOv))));
            let _nv = _rpHi.deck[_k] + Math.round(_needOv * _w);
            if (_nv > _rpHi.deck[_k]) { _rpHi.deck[_k] = _nv; _ovAny = true; }
          }
          _fix1mSlope(_eHi, false);
          let _remDy = Math.abs(_r1.deck[_ov.mi] - _r2.deck[_ov.mj]);
          if (_remDy >= 4 && _remDy <= 7) {
            let _needLo = 9 - _remDy;
            for (let _k = Math.max(1, _loMin - _wOv); _k <= Math.min(_rpLo.deck.length - 2, _loMax + _wOv); _k++) {
              if ((_rpLo.pin1m && _rpLo.pin1m[_k] !== undefined) || _lkLo[_k] || _hasThirdCoLoc(_eLo, _eHi, _k)) continue;
              let _dk = (_k < _loMin) ? (_loMin - _k) : ((_k > _loMax) ? (_k - _loMax) : 0);
              let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wOv))));
              let _fLo = (_rpLo.minDeck1m && _rpLo.minDeck1m[_k] !== undefined) ? _rpLo.minDeck1m[_k] : _minFloorLimit;
              let _nv = Math.max(_fLo, _rpLo.deck[_k] - Math.round(_needLo * _w));
              if (_nv < _rpLo.deck[_k]) { _rpLo.deck[_k] = _nv; _ovAny = true; }
            }
            _fix1mSlope(_eLo, false);
          }
          _remDy = Math.abs(_r1.deck[_ov.mi] - _r2.deck[_ov.mj]);
          if (_remDy >= 4 && _remDy <= 7) {
            let _needHi2 = 9 - _remDy;
            let _wOv2 = 24;
            let _touchedTwins = {};
            for (let _k = Math.max(1, _hiMin - _wOv2); _k <= Math.min(_rpHi.deck.length - 2, _hiMax + _wOv2); _k++) {
              if ((_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) || _hasThirdCoLoc(_eHi, _eLo, _k)) continue;
              let _dk = (_k < _hiMin) ? (_hiMin - _k) : ((_k > _hiMax) ? (_k - _hiMax) : 0);
              let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wOv2))));
              let _nv = _rpHi.deck[_k] + Math.round(_needHi2 * _w);
              if (_nv > _rpHi.deck[_k]) { _rpHi.deck[_k] = _nv; _ovAny = true; }
            }
            _fix1mSlope(_eHi, false);
            _syncColocTwins(_rpHi, _hiMin - _wOv2 - 8, _hiMax + _wOv2 + 8, _touchedTwins);
            for (let _te in _touchedTwins) _fix1mSlope(Number(_te), false);
          }
          _remDy = Math.abs(_r1.deck[_ov.mi] - _r2.deck[_ov.mj]);
          if (_remDy >= 4 && _remDy <= 7) {
            let _needLo2 = 9 - _remDy;
            let _wOv2L = 24;
            let _touchedTwinsL = {};
            for (let _k = Math.max(1, _loMin - _wOv2L); _k <= Math.min(_rpLo.deck.length - 2, _loMax + _wOv2L); _k++) {
              if ((_rpLo.pin1m && _rpLo.pin1m[_k] !== undefined) || _hasThirdCoLoc(_eLo, _eHi, _k)) continue;
              let _dk = (_k < _loMin) ? (_loMin - _k) : ((_k > _loMax) ? (_k - _loMax) : 0);
              let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wOv2L))));
              let _fLo = (_rpLo.minDeck1m && _rpLo.minDeck1m[_k] !== undefined) ? _rpLo.minDeck1m[_k] : _minFloorLimit;
              let _nv = Math.max(_fLo, _rpLo.deck[_k] - Math.round(_needLo2 * _w));
              if (_nv < _rpLo.deck[_k]) { _rpLo.deck[_k] = _nv; _ovAny = true; }
            }
            _fix1mSlope(_eLo, false);
            _syncColocTwins(_rpLo, _loMin - _wOv2L - 8, _loMax + _wOv2L + 8, _touchedTwinsL);
            for (let _te in _touchedTwinsL) _fix1mSlope(Number(_te), false);
          }
          _remDy = Math.abs(_r1.deck[_ov.mi] - _r2.deck[_ov.mj]);
          if (_remDy >= 4 && _remDy <= 7) {
            let _hiAnchor = _rpHi.deck[_hiIs1 ? _ov.mi : _ov.mj];
            let _loAnchor0 = _rpLo.deck[_hiIs1 ? _ov.mj : _ov.mi];
            let _midGoal = Math.round((_hiAnchor + _loAnchor0) * 0.5);
            let _wOvM = 24;
            let _tC = {};
            for (let _k = Math.max(1, _loMin - _wOvM); _k <= Math.min(_rpLo.deck.length - 2, _loMax + _wOvM); _k++) {
              if (_rpLo.pin1m && _rpLo.pin1m[_k] !== undefined) continue;
              let _dk = (_k < _loMin) ? (_loMin - _k) : ((_k > _loMax) ? (_k - _loMax) : 0);
              let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wOvM))));
              let _goalLo = Math.max(_midGoal - 1, _hiAnchor - 3);
              let _nv = Math.round(_rpLo.deck[_k] * (1.0 - _w) + _goalLo * _w);
              if (_nv > _rpLo.deck[_k]) { _rpLo.deck[_k] = _nv; _ovAny = true; }
            }
            for (let _k = Math.max(1, _hiMin - _wOvM); _k <= Math.min(_rpHi.deck.length - 2, _hiMax + _wOvM); _k++) {
              if (_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) continue;
              let _dk = (_k < _hiMin) ? (_hiMin - _k) : ((_k > _hiMax) ? (_k - _hiMax) : 0);
              let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wOvM))));
              let _fHi = (_rpHi.minDeck1m && _rpHi.minDeck1m[_k] !== undefined) ? _rpHi.minDeck1m[_k] : _minFloorLimit;
              let _goalHi = Math.max(_fHi, Math.min(_midGoal + 1, _loAnchor0 + 3));
              let _nv = Math.max(_fHi, Math.round(_rpHi.deck[_k] * (1.0 - _w) + _goalHi * _w));
              if (_nv < _rpHi.deck[_k]) { _rpHi.deck[_k] = _nv; _ovAny = true; }
            }
            _fix1mSlope(_eLo, false);
            _fix1mSlope(_eHi, false);
            _syncColocTwins(_rpLo, _loMin - _wOvM - 8, _loMax + _wOvM + 8, _tC);
            _syncColocTwins(_rpHi, _hiMin - _wOvM - 8, _hiMax + _wOvM + 8, _tC);
            for (let _te in _tC) _fix1mSlope(Number(_te), false);
            let _remDy2 = Math.abs(_r1.deck[_ov.mi] - _r2.deck[_ov.mj]);
            if (_remDy2 >= 4 && _remDy2 <= 7) {
              let _loAnchor = _rpLo.deck[_hiIs1 ? _ov.mj : _ov.mi];
              let _tD = {};
              for (let _k = Math.max(1, _hiMin - _wOvM); _k <= Math.min(_rpHi.deck.length - 2, _hiMax + _wOvM); _k++) {
                if (_rpHi.pin1m && _rpHi.pin1m[_k] !== undefined) continue;
                let _dk = (_k < _hiMin) ? (_hiMin - _k) : ((_k > _hiMax) ? (_k - _hiMax) : 0);
                let _w = (_dk === 0) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * (_dk / _wOvM))));
                let _fHi = (_rpHi.minDeck1m && _rpHi.minDeck1m[_k] !== undefined) ? _rpHi.minDeck1m[_k] : _minFloorLimit;
                let _goalHi = Math.max(_fHi, _loAnchor + 3);
                let _nv = Math.max(_fHi, Math.round(_rpHi.deck[_k] * (1.0 - _w) + _goalHi * _w));
                if (_nv < _rpHi.deck[_k]) { _rpHi.deck[_k] = _nv; _ovAny = true; }
              }
              _fix1mSlope(_eHi, false);
              _syncColocTwins(_rpHi, _hiMin - _wOvM - 8, _hiMax + _wOvM + 8, _tD);
              for (let _te in _tD) _fix1mSlope(Number(_te), false);
            }
          }
        }
      }
      if (_ovAny) _changedAny = true;
      if (!_ovAny) break;
    }
    return _changedAny;
  };
  _runOvPassSweep(12);
  // Post-_ovPass co-located stem sync (d <= 2.25m, 1 <= |dY| <= 3 -> same deck Y, without creating 4<=dY<=7 or violating 1:2 slope), followed by a closing overlap+slope pass
  {
    let _postTouched = {};
    for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
      let _r1 = _rawPolylines[_e1], _rx1 = _r1.rxArr, _rz1 = _r1.rzArr, _d1 = _r1.deck;
      for (let _i = 1; _i < _d1.length - 1; _i++) {
        let _gx1 = _rx1[_i] >> 4, _gz1 = _rz1[_i] >> 4;
        for (let _ox = -1; _ox <= 1; _ox++) {
          for (let _oz = -1; _oz <= 1; _oz++) {
            let _arr = _gMerge[_gridCell(_gx1 + _ox, _gz1 + _oz)];
            if (!_arr) continue;
            for (let _bi = 0; _bi < _arr.length; _bi++) {
              let _b = _arr[_bi];
              if (_b.e <= _e1 || _b.s <= 0 || _b.s >= _rawPolylines[_b.e].deck.length - 1) continue;
              let _dx = _rx1[_i] - _b.x, _dz = _rz1[_i] - _b.z;
              if (_dx * _dx + _dz * _dz > 2.25) continue;
              let _r2 = _rawPolylines[_b.e];
              let _y1 = _d1[_i], _y2 = _r2.deck[_b.s];
              let _ady = Math.abs(_y1 - _y2);
              if (_ady < 1 || _ady > 3) continue;
              let _p1 = (_r1.pin1m && _r1.pin1m[_i] !== undefined);
              let _p2 = (_r2.pin1m && _r2.pin1m[_b.s] !== undefined);
              let _ty = (_p1 && !_p2) ? _y1 : ((_p2 && !_p1) ? _y2 : Math.max(_y1, _y2));
              let _f1 = (_r1.minDeck1m && _r1.minDeck1m[_i] !== undefined) ? _r1.minDeck1m[_i] : _minFloorLimit;
              let _f2 = (_r2.minDeck1m && _r2.minDeck1m[_b.s] !== undefined) ? _r2.minDeck1m[_b.s] : _minFloorLimit;
              if (_y1 !== _ty && !_p1 && _ty >= _f1 && _isSafeDeltaY(_e1, _i, _ty)) { _d1[_i] = _ty; _postTouched[_e1] = true; }
              if (_y2 !== _ty && !_p2 && _ty >= _f2 && _isSafeDeltaY(_b.e, _b.s, _ty)) { _r2.deck[_b.s] = _ty; _postTouched[_b.e] = true; }
            }
          }
        }
      }
    }
    let _anyPT = false;
    for (let _pe in _postTouched) { _anyPT = true; _fix1mSlope(Number(_pe), false); }
    if (_anyPT) _runOvPassSweep(3);
    // Closing co-located tie-break: if _fix1mSlope pulled one stem down to a roundabout pin (e.g. 72->71), align non-pinned partner down to Math.min (flatter!) within minDeck1m & _isSafeDeltaY
    let _postDownTouched = {};
    for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
      let _r1 = _rawPolylines[_e1], _rx1 = _r1.rxArr, _rz1 = _r1.rzArr, _d1 = _r1.deck;
      for (let _i = 1; _i < _d1.length - 1; _i++) {
        let _gx1 = _rx1[_i] >> 4, _gz1 = _rz1[_i] >> 4;
        for (let _ox = -1; _ox <= 1; _ox++) {
          for (let _oz = -1; _oz <= 1; _oz++) {
            let _arr = _gMerge[_gridCell(_gx1 + _ox, _gz1 + _oz)];
            if (!_arr) continue;
            for (let _bi = 0; _bi < _arr.length; _bi++) {
              let _b = _arr[_bi];
              if (_b.e <= _e1 || _b.s <= 0 || _b.s >= _rawPolylines[_b.e].deck.length - 1) continue;
              let _dx = _rx1[_i] - _b.x, _dz = _rz1[_i] - _b.z;
              if (_dx * _dx + _dz * _dz > 2.25) continue;
              let _r2 = _rawPolylines[_b.e];
              let _y1 = _d1[_i], _y2 = _r2.deck[_b.s];
              let _ady = Math.abs(_y1 - _y2);
              if (_ady < 1 || _ady > 3) continue;
              let _p1 = (_r1.pin1m && _r1.pin1m[_i] !== undefined);
              let _p2 = (_r2.pin1m && _r2.pin1m[_b.s] !== undefined);
              let _ty = (_p1 && !_p2) ? _y1 : ((_p2 && !_p1) ? _y2 : Math.min(_y1, _y2));
              let _f1 = (_r1.minDeck1m && _r1.minDeck1m[_i] !== undefined) ? _r1.minDeck1m[_i] : _minFloorLimit;
              let _f2 = (_r2.minDeck1m && _r2.minDeck1m[_b.s] !== undefined) ? _r2.minDeck1m[_b.s] : _minFloorLimit;
              if (_y1 !== _ty && !_p1 && _ty >= _f1 && _isSafeDeltaY(_e1, _i, _ty)) { _d1[_i] = _ty; _postDownTouched[_e1] = true; }
              if (_y2 !== _ty && !_p2 && _ty >= _f2 && _isSafeDeltaY(_b.e, _b.s, _ty)) { _r2.deck[_b.s] = _ty; _postDownTouched[_b.e] = true; }
            }
          }
        }
      }
    }
    let _anyPD = false;
    for (let _pe in _postDownTouched) { _anyPD = true; _fix1mSlope(Number(_pe), false); }
    if (_anyPD) _runOvPassSweep(2);
  }
  // Final slope safety check across all polylines (guarantees maxSlope <= 0.500 across 1..4 steps even on tight diagonal bends)
  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    if (_hasSlopeViol(_rawPolylines[_ei])) _fix1mSlope(_ei, false);
  }
  // Final non-destructive co-located tie-break (d <= 2.25m, 1 <= |dY| <= 3): align ONLY if exact 4-station neighborhood slope stays <= 0.50, minDeck1m holds, and _isSafeDeltaY holds (never runs _fix1mSlope afterward!)
  {
    let _canSlopeSafe = function (_eiC, _idxC, _candY) {
      let _rC = _rawPolylines[_eiC], _dC = _rC.deck, _rxC = _rC.rxArr, _rzC = _rC.rzArr;
      if (_rC.pin1m && _rC.pin1m[_idxC] !== undefined) return false;
      let _fC = (_rC.minDeck1m && _rC.minDeck1m[_idxC] !== undefined) ? _rC.minDeck1m[_idxC] : _minFloorLimit;
      if (_candY < _fC) return false;
      let _SC = _dC.length - 1;
      for (let _k = Math.max(0, _idxC - 4); _k <= Math.min(_SC, _idxC + 4); _k++) {
        if (_k === _idxC) continue;
        let _rd = Math.hypot(_rxC[_k] - _rxC[_idxC], _rzC[_k] - _rzC[_idxC]);
        let _mxD = (_rd === 0) ? 0 : (((Math.abs(_k - _idxC) >= 3 && _rd > 1.0) || _rd >= 2.0) ? Math.floor(0.50 * _rd + 1e-6) : 1);
        if (Math.abs(_candY - _dC[_k]) > _mxD) return false;
      }
      return _isSafeDeltaY(_eiC, _idxC, _candY);
    };
    let _tbScoreMove = function (_eiT, _idxT, _candYT) {
      let _dT = _rawPolylines[_eiT].deck;
      if (_idxT <= 0 || _idxT >= _dT.length - 1) return 1;
      let _pT = _dT[_idxT - 1], _nT = _dT[_idxT + 1];
      if (_pT === _nT) {
        if (_candYT === _pT) return 0; // heals spike/V-dip
        if (Math.abs(_candYT - _pT) === 1) return 3; // creates 1-station spike/V-dip
      }
      return 1;
    };
    let _tbAlignPair = function (_e1, _i, _e2, _j, _hiY, _loY) {
      let _cands = [
        { e: _e1, idx: _i, y: _hiY, prio: 0 },
        { e: _e2, idx: _j, y: _hiY, prio: 1 },
        { e: _e1, idx: _i, y: _loY, prio: 2 },
        { e: _e2, idx: _j, y: _loY, prio: 3 }
      ];
      let _bestC = null, _bestScore = 999;
      for (let _ci = 0; _ci < _cands.length; _ci++) {
        let _c = _cands[_ci];
        if (_rawPolylines[_c.e].deck[_c.idx] === _c.y) continue;
        if (!_canSlopeSafe(_c.e, _c.idx, _c.y)) continue;
        let _sc = _tbScoreMove(_c.e, _c.idx, _c.y) * 10 + _c.prio;
        if (_sc < _bestScore) { _bestScore = _sc; _bestC = _c; }
      }
      if (_bestC) { _rawPolylines[_bestC.e].deck[_bestC.idx] = _bestC.y; return true; }
      return false;
    };
    for (let _tbIt = 0; _tbIt < 6; _tbIt++) {
      let _tbAny = false;
      for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
        let _r1 = _rawPolylines[_e1], _rx1 = _r1.rxArr, _rz1 = _r1.rzArr, _d1 = _r1.deck;
        for (let _i = 1; _i < _d1.length - 1; _i++) {
          let _gx1 = _rx1[_i] >> 4, _gz1 = _rz1[_i] >> 4;
          for (let _ox = -1; _ox <= 1; _ox++) {
            for (let _oz = -1; _oz <= 1; _oz++) {
              let _arr = _gMerge[_gridCell(_gx1 + _ox, _gz1 + _oz)];
              if (!_arr) continue;
              for (let _bi = 0; _bi < _arr.length; _bi++) {
                let _b = _arr[_bi];
                if (_b.e <= _e1 || _b.s <= 0 || _b.s >= _rawPolylines[_b.e].deck.length - 1) continue;
                let _dx = _rx1[_i] - _b.x, _dz = _rz1[_i] - _b.z;
                if (_dx !== 0 || _dz !== 0) continue;
                let _r2 = _rawPolylines[_b.e];
                let _y1 = _d1[_i], _y2 = _r2.deck[_b.s];
                let _ady = Math.abs(_y1 - _y2);
                if (_ady < 1 || _ady > 3) continue;
                let _hiY = Math.max(_y1, _y2), _loY = Math.min(_y1, _y2);
                if (_tbAlignPair(_e1, _i, _b.e, _b.s, _hiY, _loY)) _tbAny = true;
              }
            }
          }
        }
      }
      if (!_tbAny) break;
    }
    // Wing-blend any remaining exact (rx, rz), close merge (d <= 3.0m, 1<=|dY|<=3), or wide overlap (3.0m < d <= hw1+hw2+0.8, 2<=|dY|<=3)
    let _wingTouched = {};
    for (let _wtPass = 0; _wtPass < 2; _wtPass++) {
      let _wtPassAny = false;
      for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
        let _r1 = _rawPolylines[_e1], _rx1 = _r1.rxArr, _rz1 = _r1.rzArr, _tx1 = _r1.txArr, _tz1 = _r1.tzArr, _d1 = _r1.deck;
        let _hw1T = _sb_wfHalfWidthForLv((_r1.edge && _r1.edge.lv !== undefined) ? Number(_r1.edge.lv) : 1);
        for (let _i = 1; _i < _d1.length - 1; _i++) {
          let _gx1 = _rx1[_i] >> 4, _gz1 = _rz1[_i] >> 4;
          for (let _ox = -1; _ox <= 1; _ox++) {
            for (let _oz = -1; _oz <= 1; _oz++) {
              let _arr = _gMerge[_gridCell(_gx1 + _ox, _gz1 + _oz)];
              if (!_arr) continue;
              for (let _bi = 0; _bi < _arr.length; _bi++) {
                let _b = _arr[_bi];
                if (_b.e <= _e1 || _b.s <= 0 || _b.s >= _rawPolylines[_b.e].deck.length - 1) continue;
                let _r2 = _rawPolylines[_b.e];
                let _y1 = _d1[_i], _y2 = _r2.deck[_b.s];
                let _ady = Math.abs(_y1 - _y2);
                if (_ady < 1 || _ady > 3) continue;
                let _dx = _rx1[_i] - _b.x, _dz = _rz1[_i] - _b.z;
                let _d2W = _dx * _dx + _dz * _dz;
                let _exactHit = (_dx === 0 && _dz === 0);
                if (!_exactHit) {
                  let _hw2T = _sb_wfHalfWidthForLv((_r2.edge && _r2.edge.lv !== undefined) ? Number(_r2.edge.lv) : 1);
                  let _hwSumT = _hw1T + _hw2T + 0.8;
                  if (_d2W > _hwSumT * _hwSumT) continue;
                  // At d > 3.0m, |dY| === 1 never causes headroom/deck conflict; avoid chasing 1m shifts there so clean |dY|<=1 stays <=1
                  if (_d2W > 9.0 && _ady < 2) continue;
                }
                let _p1 = (_r1.pin1m && _r1.pin1m[_i] !== undefined);
                let _p2 = (_r2.pin1m && _r2.pin1m[_b.s] !== undefined);
                let _loIs1 = (_y1 <= _y2);
                let _ePrimary = (_p1 && !_p2) ? _b.e : ((_p2 && !_p1) ? _e1 : (_loIs1 ? _e1 : _b.e));
                let _eFallback = (_ePrimary === _e1) ? _b.e : _e1;
                let _tryAlignEdge = function (_eT, _idxT, _tgtT) {
                  let _rT = _rawPolylines[_eT];
                  if (!_rT || (_rT.pin1m && _rT.pin1m[_idxT] !== undefined)) return false;
                  let _wWing = 14;
                  let _kLo = Math.max(1, _idxT - _wWing);
                  let _kHi = Math.min(_rT.deck.length - 2, _idxT + _wWing);
                  let _prop = {};
                  let _anyMod = false;
                  for (let _k = _kLo; _k <= _kHi; _k++) {
                    let _dk = Math.abs(_k - _idxT);
                    if (_rT.pin1m && _rT.pin1m[_k] !== undefined) continue;
                    let _w = (_dk <= 4) ? 1.0 : (0.5 * (1.0 + Math.cos(Math.PI * ((_dk - 4) / (_wWing - 4)))));
                    let _fK = (_rT.minDeck1m && _rT.minDeck1m[_k] !== undefined) ? _rT.minDeck1m[_k] : _minFloorLimit;
                    let _nv = Math.max(_fK, Math.round(_rT.deck[_k] * (1.0 - _w) + _tgtT * _w));
                    if (_nv !== _rT.deck[_k] && _isSafeDeltaY(_eT, _k, _nv)) {
                      _prop[_k] = _nv;
                      _anyMod = true;
                    }
                  }
                  if (!_anyMod || _prop[_idxT] === undefined) return false;
                  let _hwT = _sb_wfHalfWidthForLv((_rT.edge && _rT.edge.lv !== undefined) ? Number(_rT.edge.lv) : 1);
                  let _checkRegAt = function (_kCk, _oldYCk, _newYCk) {
                    let _gxK = _rT.rxArr[_kCk] >> 4, _gzK = _rT.rzArr[_kCk] >> 4;
                    for (let _oxK = -1; _oxK <= 1; _oxK++) {
                      for (let _ozK = -1; _ozK <= 1; _ozK++) {
                        let _arrK = _gMerge[_gridCell(_gxK + _oxK, _gzK + _ozK)];
                        if (!_arrK) continue;
                        for (let _bk = 0; _bk < _arrK.length; _bk++) {
                          let _nb = _arrK[_bk];
                          if (_nb.e === _eT) continue;
                          let _dxK = _rT.rxArr[_kCk] - _nb.x, _dzK = _rT.rzArr[_kCk] - _nb.z;
                          let _d2K = _dxK * _dxK + _dzK * _dzK;
                          if (_d2K > 64.0) continue;
                          let _rNb = _rawPolylines[_nb.e];
                          let _oyK = _rNb.deck[_nb.s];
                          let _oldD = Math.abs(_oldYCk - _oyK);
                          let _newD = Math.abs(_newYCk - _oyK);
                          if (_newD >= 4 && _newD <= 7 && (_oldD < 4 || _oldD > 7)) return true;
                          let _hwNb = _sb_wfHalfWidthForLv((_rNb.edge && _rNb.edge.lv !== undefined) ? Number(_rNb.edge.lv) : 1);
                          let _limK = _hwT + _hwNb + 0.8;
                          if (_d2K <= _limK * _limK && _oldD <= 1 && _newD >= 2) return true;
                        }
                      }
                    }
                    return false;
                  };
                  for (let _kp in _prop) {
                    let _kN = Number(_kp);
                    if (_checkRegAt(_kN, _rT.deck[_kN], _prop[_kp])) return false;
                  }
                  let _snapK0 = Math.max(1, _kLo - 4), _snapK1 = Math.min(_rT.deck.length - 2, _kHi + 4);
                  let _snapW = _rT.deck.slice();
                  let _oldIdxV = _rT.deck[_idxT];
                  for (let _kp in _prop) _rT.deck[Number(_kp)] = _prop[_kp];
                  _fix1mSlope(_eT, false);
                  for (let _k = _snapK0; _k <= _snapK1; _k++) {
                    if (_rT.pin1m && _rT.pin1m[_k] !== undefined) continue;
                    if (_rT.deck[_k - 1] === _rT.deck[_k + 1] && Math.abs(_rT.deck[_k] - _rT.deck[_k - 1]) === 1) {
                      let _fH = (_rT.minDeck1m && _rT.minDeck1m[_k] !== undefined) ? _rT.minDeck1m[_k] : _minFloorLimit;
                      if (_rT.deck[_k - 1] >= _fH && _isSafeDeltaY(_eT, _k, _rT.deck[_k - 1])) {
                        _rT.deck[_k] = _rT.deck[_k - 1];
                      }
                    }
                  }
                  if (Math.abs(_rT.deck[_idxT] - _tgtT) >= Math.abs(_oldIdxV - _tgtT)) {
                    for (let _ks = 0; _ks < _snapW.length; _ks++) _rT.deck[_ks] = _snapW[_ks];
                    return false;
                  }
                  // Reject if committing _rT introduces a NEW >=2m overlap conflict or breaks a 0m merge
                  let _regressed = false;
                  for (let _k = _snapK0; _k <= _snapK1 && !_regressed; _k++) {
                    if (_rT.deck[_k] === _snapW[_k]) continue;
                    if (_checkRegAt(_k, _snapW[_k], _rT.deck[_k])) _regressed = true;
                  }
                  if (_regressed) {
                    for (let _ks = 0; _ks < _snapW.length; _ks++) _rT.deck[_ks] = _snapW[_ks];
                    return false;
                  }
                  _wingTouched[_eT] = true;
                  _wtPassAny = true;
                  let _tW = {};
                  _syncColocTwins(_rT, _idxT - _wWing - 4, _idxT + _wWing + 4, _tW);
                  for (let _te in _tW) { _fix1mSlope(Number(_te), false); _wingTouched[Number(_te)] = true; }
                  return true;
                };
                let _idxPrimary = (_ePrimary === _e1) ? _i : _b.s;
                let _tgtPrimary = (_ePrimary === _e1) ? _y2 : _y1;
                _tryAlignEdge(_ePrimary, _idxPrimary, _tgtPrimary);
                let _remA = Math.abs(_d1[_i] - _r2.deck[_b.s]);
                if ((_remA >= 2 || (_d2W <= 9.0 && _remA >= 1)) && _remA <= 3) {
                  let _idxFb = (_eFallback === _e1) ? _i : _b.s;
                  let _tgtFb = (_eFallback === _e1) ? _r2.deck[_b.s] : _d1[_i];
                  _tryAlignEdge(_eFallback, _idxFb, _tgtFb);
                  _remA = Math.abs(_d1[_i] - _r2.deck[_b.s]);
                }
                if ((_remA >= 2 || (_d2W <= 9.0 && _remA >= 1)) && _remA <= 3) {
                  let _midY = Math.round((_d1[_i] + _r2.deck[_b.s]) * 0.5);
                  if (_d1[_i] !== _midY) _tryAlignEdge(_e1, _i, _midY);
                  if (_r2.deck[_b.s] !== _midY) _tryAlignEdge(_b.e, _b.s, _midY);
                }
              }
            }
          }
        }
      }
      if (!_wtPassAny) break;
    }
    let _anyWT = false;
    for (let _we in _wingTouched) { _anyWT = true; break; }
    if (_anyWT) _runOvPassSweep(2);
    let _anySlopePost = false;
    for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
      if (_hasSlopeViol(_rawPolylines[_ei])) { _fix1mSlope(_ei, false); _anySlopePost = true; }
    }
    if (_anySlopePost) {
      _runOvPassSweep(3);
      for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
        if (_hasSlopeViol(_rawPolylines[_ei])) _fix1mSlope(_ei, false);
      }
    }
    for (let _tbIt = 0; _tbIt < 6; _tbIt++) {
      let _tbAny = false;
      for (let _e1 = 0; _e1 < _rawPolylines.length; _e1++) {
        let _r1 = _rawPolylines[_e1], _rx1 = _r1.rxArr, _rz1 = _r1.rzArr, _d1 = _r1.deck;
        for (let _i = 1; _i < _d1.length - 1; _i++) {
          let _gx1 = _rx1[_i] >> 4, _gz1 = _rz1[_i] >> 4;
          for (let _ox = -1; _ox <= 1; _ox++) {
            for (let _oz = -1; _oz <= 1; _oz++) {
              let _arr = _gMerge[_gridCell(_gx1 + _ox, _gz1 + _oz)];
              if (!_arr) continue;
              for (let _bi = 0; _bi < _arr.length; _bi++) {
                let _b = _arr[_bi];
                if (_b.e <= _e1 || _b.s <= 0 || _b.s >= _rawPolylines[_b.e].deck.length - 1) continue;
                if (_rx1[_i] !== _b.x || _rz1[_i] !== _b.z) continue;
                let _r2 = _rawPolylines[_b.e];
                let _y1 = _d1[_i], _y2 = _r2.deck[_b.s];
                let _ady = Math.abs(_y1 - _y2);
                if (_ady < 1 || _ady > 3) continue;
                let _hiY = Math.max(_y1, _y2), _loY = Math.min(_y1, _y2);
                if (_tbAlignPair(_e1, _i, _b.e, _b.s, _hiY, _loY)) _tbAny = true;
              }
            }
          }
        }
      }
      if (!_tbAny) break;
    }
    // Final 1-station spike & V-dip healer (eliminates BOTH -1 dips and +1 spikes where prevY===nextY && |curY-prevY|===1 without breaking crossings or creating >=2m overlaps)
    let _isColMoveSafe = function (_eiM, _idxM, _candM) {
      if (!_canSlopeSafe(_eiM, _idxM, _candM)) return false;
      let _rM = _rawPolylines[_eiM];
      let _hwM = _sb_wfHalfWidthForLv((_rM.edge && _rM.edge.lv !== undefined) ? Number(_rM.edge.lv) : 1);
      let _oldM = _rM.deck[_idxM];
      let _gxM = _rM.rxArr[_idxM] >> 4, _gzM = _rM.rzArr[_idxM] >> 4;
      for (let _ox = -1; _ox <= 1; _ox++) {
        for (let _oz = -1; _oz <= 1; _oz++) {
          let _arrM = _gMerge[_gridCell(_gxM + _ox, _gzM + _oz)];
          if (!_arrM) continue;
          for (let _bi = 0; _bi < _arrM.length; _bi++) {
            let _nb = _arrM[_bi];
            if (_nb.e === _eiM) continue;
            let _dxM = _rM.rxArr[_idxM] - _nb.x, _dzM = _rM.rzArr[_idxM] - _nb.z;
            let _d2M = _dxM * _dxM + _dzM * _dzM;
            let _rNb = _rawPolylines[_nb.e];
            let _oyM = _rNb.deck[_nb.s];
            let _oldDM = Math.abs(_oldM - _oyM), _newDM = Math.abs(_candM - _oyM);
            let _hwNb = _sb_wfHalfWidthForLv((_rNb.edge && _rNb.edge.lv !== undefined) ? Number(_rNb.edge.lv) : 1);
            let _limM = _hwM + _hwNb + 0.8;
            if (_d2M <= 2.25 && _oldDM === 0 && _newDM >= 1) return false;
            if (_d2M <= _limM * _limM && _oldDM <= 1 && _newDM >= 2) return false;
          }
        }
      }
      return true;
    };
    for (let _spIt = 0; _spIt < 6; _spIt++) {
      let _spAny = false;
      for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
        let _rS = _rawPolylines[_ei], _dS = _rS.deck;
        for (let _s = 1; _s < _dS.length - 1; _s++) {
          let _py = _dS[_s - 1], _cy = _dS[_s], _ny = _dS[_s + 1];
          if (_py !== _ny || Math.abs(_cy - _py) !== 1) continue;
          // Case 1: Heal directly if safe for _ei and neighbors
          if (_isColMoveSafe(_ei, _s, _py)) {
            _dS[_s] = _py;
            _spAny = true;
            continue;
          }
          // Case 1b: Co-located crossing partner holds _cy — move both to _py if both remain spike-free & safe
          let _partners = [];
          let _gxS = _rS.rxArr[_s] >> 4, _gzS = _rS.rzArr[_s] >> 4;
          for (let _ox = -1; _ox <= 1; _ox++) {
            for (let _oz = -1; _oz <= 1; _oz++) {
              let _arrS = _gMerge[_gridCell(_gxS + _ox, _gzS + _oz)];
              if (!_arrS) continue;
              for (let _bi = 0; _bi < _arrS.length; _bi++) {
                let _nb = _arrS[_bi];
                if (_nb.e === _ei) continue;
                let _dxS = _rS.rxArr[_s] - _nb.x, _dzS = _rS.rzArr[_s] - _nb.z;
                if (_dxS * _dxS + _dzS * _dzS <= 2.25 && _rawPolylines[_nb.e].deck[_nb.s] === _cy) {
                  _partners.push(_nb);
                }
              }
            }
          }
          if (_partners.length === 1) {
            let _nb0 = _partners[0], _rNb0 = _rawPolylines[_nb0.e];
            let _nbPrev = (_nb0.s > 0) ? _rNb0.deck[_nb0.s - 1] : _cy;
            let _nbNext = (_nb0.s + 1 < _rNb0.deck.length) ? _rNb0.deck[_nb0.s + 1] : _cy;
            let _wouldSpikeNb = (_nb0.s > 0 && _nb0.s + 1 < _rNb0.deck.length && _nbPrev === _nbNext && _nbPrev !== _py);
            if (!_wouldSpikeNb && _canSlopeSafe(_ei, _s, _py) && _canSlopeSafe(_nb0.e, _nb0.s, _py)) {
              let _oldSv = _dS[_s], _oldNb = _rNb0.deck[_nb0.s];
              _dS[_s] = _py; _rNb0.deck[_nb0.s] = _py;
              if (_isSafeDeltaY(_ei, _s, _py) && _isSafeDeltaY(_nb0.e, _nb0.s, _py)) {
                _spAny = true;
                continue;
              }
              _dS[_s] = _oldSv; _rNb0.deck[_nb0.s] = _oldNb;
            }
          }
          // Case 2: Crossing-locked spike/dip -> widen to 2-station shelf (set s-1 or s+1 to _cy if safe & doesn't create adjacent spike)
          if (_s - 1 >= 1 && _isColMoveSafe(_ei, _s - 1, _cy)) {
            let _prev2 = _dS[_s - 2];
            if (_prev2 !== _cy) {
              _dS[_s - 1] = _cy;
              _spAny = true;
              continue;
            }
          }
          if (_s + 1 <= _dS.length - 2 && _isColMoveSafe(_ei, _s + 1, _cy)) {
            let _next2 = _dS[_s + 2];
            if (_next2 !== _cy) {
              _dS[_s + 1] = _cy;
              _spAny = true;
              continue;
            }
          }
        }
      }
      if (!_spAny) break;
    }
  }

  // Sync roundabout Y to actual final 1m crossing road deck height so bunker floor never sits 1m above/below roadbed
  for (let _rbi = 0; _rbi < _roundabouts.length; _rbi++) {
    let _rb = _roundabouts[_rbi];
    if (_rb.offshore) continue;
    let _ys = [];
    for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
      let _rpR = _rawPolylines[_ei];
      let _bbR = _rpR.bbox;
      if (_bbR && (_rb.x + 14 < _bbR.minX || _rb.x - 14 > _bbR.maxX || _rb.z + 14 < _bbR.minZ || _rb.z - 14 > _bbR.maxZ)) continue;
      let _ptsR = _rpR.pts, _dR = _rpR.deck;
      let _bestD2R = 169.0, _bestYR = null;
      for (let _s = 0; _s < _ptsR.length; _s++) {
        let _dxr = _ptsR[_s].x - _rb.x, _dzr = _ptsR[_s].z - _rb.z;
        let _d2r = _dxr * _dxr + _dzr * _dzr;
        if (_d2r < _bestD2R) { _bestD2R = _d2r; _bestYR = _dR[_s]; }
      }
      if (_bestYR !== null) _ys.push(_bestYR);
    }
    if (_ys.length > 0) {
      _ys.sort(function (a, b) { return a - b; });
      _rb.y = _ys[Math.floor(_ys.length / 2)];
    }
  }

  // -------------------------------------------------------------------------
  // Step 8 & Step 9: Tunnel/Cut/Bridge Classification, Portal Anchors & Continuous Vault Boxes
  // -------------------------------------------------------------------------
  let _vaultBoxes = [];
  if (_st) {
    try { _st.clearVaultBoxes(); } catch (_eCvb) {}
  }
  let _pushVaultBox = function (_minX, _minY, _minZ, _maxX, _maxY, _maxZ) {
    let _vb = {
      minX: Math.round(Math.min(_minX, _maxX)),
      minY: Math.round(Math.min(_minY, _maxY)),
      minZ: Math.round(Math.min(_minZ, _maxZ)),
      maxX: Math.round(Math.max(_minX, _maxX)),
      maxY: Math.round(Math.max(_minY, _maxY)),
      maxZ: Math.round(Math.max(_minZ, _maxZ))
    };
    _vaultBoxes.push(_vb);
    if (_st) {
      try { _st.registerVaultOrRetainingBox(_vb.minX, _vb.minY, _vb.minZ, _vb.maxX, _vb.maxY, _vb.maxZ); } catch (_eRvb) {}
    }
  };

  let _vaultCols = {}; // int key -> { x, z, minY, maxY } (strictly excluding roadbed dist<=4.35, y==dy-1!)
  let _vColArr = [];
  let _recordVaultCol = function (_wx, _wz, _minY, _maxY) {
    let _k = (_wx + 100000) * 200000 + (_wz + 100000);
    let _cur = _vaultCols[_k];
    if (!_cur) {
      _cur = { x: _wx, z: _wz, minY: _minY, maxY: _maxY };
      _vaultCols[_k] = _cur;
      _vColArr.push(_cur);
    } else {
      if (_minY < _cur.minY) _cur.minY = _minY;
      if (_maxY > _cur.maxY) _cur.maxY = _maxY;
    }
  };

  for (let _ei = 0; _ei < _rawPolylines.length; _ei++) {
    let _rp = _rawPolylines[_ei];
    let _ed = _rp.edge;
    let _pts = _rp.pts;
    let _deck = _rp.deck;
    let _cols = _rp.cols;
    let _S = _pts.length - 1;
    let _hasBridge = false, _hasTunnel = false;
    let _samplesOut = [];

    // Identify >= 10m ridge contiguous tunnel spans (>= 5m) strictly outside keep-out + 8m
    let _isTun = new Array(_S + 1);
    let _isPort = new Array(_S + 1);
    for (let _s = 0; _s <= _S; _s++) { _isTun[_s] = false; _isPort[_s] = false; }
    let _runStart = -1;
    for (let _s = 0; _s <= _S; _s++) {
      let _c = _cols[_s];
      let _deep = (_c.surfaceKind === 0 && (_c.oceanFloorY - _deck[_s]) >= 10 && !_isInsideAnyKeepOut(_pts[_s].x, _pts[_s].z, 8));
      if (_deep) {
        if (_runStart < 0) _runStart = _s;
      } else {
        if (_runStart >= 0 && (_s - _runStart) >= 5) {
          for (let _k = _runStart; _k < _s; _k++) _isTun[_k] = true;
          _isPort[_runStart] = true;
          _isPort[_s - 1] = true;
        }
        _runStart = -1;
      }
    }
    if (_runStart >= 0 && (_S + 1 - _runStart) >= 5) {
      for (let _k = _runStart; _k <= _S; _k++) _isTun[_k] = true;
      _isPort[_runStart] = true;
      _isPort[_S] = true;
    }

    let _portalsOut = [];
    let _vaultSpanSamples = [];
    if (_hasPrefetchTop || _hasPrefetchCsvTop) {
      let _pfXL = [], _pfZL = [], _pfSeenL = {};
      for (let _s = 0; _s <= _S; _s++) {
        let _prevP = _pts[Math.max(0, _s - 1)];
        let _nextP = _pts[Math.min(_S, _s + 1)];
        let _txP = _nextP.x - _prevP.x, _tzP = _nextP.z - _prevP.z;
        let _tlP = Math.max(1e-6, Math.sqrt(_txP * _txP + _tzP * _tzP));
        _txP /= _tlP; _tzP /= _tlP;
        let _nxP = -_tzP, _nzP = _txP;
        let _cP = _cols[_s];
        let _dyP = Math.max(_minFloorLimit, _deck[_s]);
        let _isBrP = (_cP.surfaceKind !== 0) || ((_dyP - _cP.oceanFloorY) >= 4);
        if (!_isTun[_s] && !_isBrP && _cP.surfaceKind === 0 && (_cP.oceanFloorY <= _seaLvl0 + 8 || _dyP <= _seaLvl0 + 8)) {
          let _lx1 = Math.round(_pts[_s].x + _nxP * 6.0), _lz1 = Math.round(_pts[_s].z + _nzP * 6.0);
          let _mk1 = (_lx1 + 100000) * 200000 + (_lz1 + 100000);
          if (!_noise1mMemo[_mk1] && !(_wKeyTop && _SB_WF_COL_MEMO[_mk1]) && !_pfSeenL[_mk1]) { _pfSeenL[_mk1] = true; _pfXL.push(_lx1); _pfZL.push(_lz1); }
          let _lx2 = Math.round(_pts[_s].x - _nxP * 6.0), _lz2 = Math.round(_pts[_s].z - _nzP * 6.0);
          let _mk2 = (_lx2 + 100000) * 200000 + (_lz2 + 100000);
          if (!_noise1mMemo[_mk2] && !(_wKeyTop && _SB_WF_COL_MEMO[_mk2]) && !_pfSeenL[_mk2]) { _pfSeenL[_mk2] = true; _pfXL.push(_lx2); _pfZL.push(_lz2); }
        }
      }
      if (_pfXL.length > 0) _prefetchNoiseCols(_pfXL, _pfZL);
    }
    for (let _s = 0; _s <= _S; _s++) {
      let _prev = _pts[Math.max(0, _s - 1)];
      let _next = _pts[Math.min(_S, _s + 1)];
      let _tx = _next.x - _prev.x, _tz = _next.z - _prev.z;
      let _tl = Math.max(1e-6, Math.sqrt(_tx * _tx + _tz * _tz));
      _tx /= _tl; _tz /= _tl;
      let _nx = -_tz, _nz = _tx;
      let _c = _cols[_s];
      let _dy = Math.max(_minFloorLimit, _deck[_s]);
      let _isBr = (_c.surfaceKind !== 0) || ((_dy - _c.oceanFloorY) >= 4);
      let _tun = Boolean(_isTun[_s]);
      let _port = Boolean(_isPort[_s]);
      let _cutDepth = (!_tun && !_isBr && _c.surfaceKind === 0) ? (_c.oceanFloorY - _dy) : 0;
      let _isCut = (_cutDepth >= 3);
      let _retaining = false;
      let _waterTop = Math.max(_c.seaLevel, _c.waterTopY);
      // Retaining wall triggers ONLY on surfaceKind !== 0 (water/ice/lava) adjacent to cut >= 1m or elevated water (2 lateral probes +-6.0m)
      if (!_tun && !_isBr && _c.surfaceKind === 0 && (_c.oceanFloorY <= _seaLvl0 + 8 || _dy <= _seaLvl0 + 8)) {
        let _latL = _sample1m(_pts[_s].x + _nx * 6.0, _pts[_s].z + _nz * 6.0);
        let _latR = _sample1m(_pts[_s].x - _nx * 6.0, _pts[_s].z - _nz * 6.0);
        if (_latL.surfaceKind !== 0 || _latR.surfaceKind !== 0) {
          let _adjWaterTop = Math.max(
            _latL.surfaceKind !== 0 ? _latL.waterTopY : -999,
            _latR.surfaceKind !== 0 ? _latR.waterTopY : -999
          );
          if (_cutDepth >= 1 || _adjWaterTop >= _dy) {
            _retaining = true;
            _waterTop = Math.max(_waterTop, _adjWaterTop);
          }
        }
      }
      if (_isBr) _hasBridge = true;
      if (_tun) _hasTunnel = true;

      let _sx = Math.round(_pts[_s].x);
      let _sz = Math.round(_pts[_s].z);
      let _kindStr = _tun ? "tunnel" : (_isBr ? "bridge" : (_isCut ? "cut" : "road"));
      let _slabStep = (_s > 0 && _deck[_s] !== _deck[_s - 1]) || (_s < _S && _deck[_s] !== _deck[_s + 1]) || (_rp.horizPerVert === 2);
      _samplesOut.push({
        x: _sx,
        y: _dy,
        z: _sz,
        nx: Math.round(_nx * 1000) / 1000,
        nz: Math.round(_nz * 1000) / 1000,
        tx: Math.round(_tx * 1000) / 1000,
        tz: Math.round(_tz * 1000) / 1000,
        kind: _kindStr,
        bridge: _isBr,
        over_water: (_c.surfaceKind !== 0),
        tunnel: _tun,
        portal: _port,
        retaining: _retaining,
        water_top: _waterTop,
        slab: _slabStep
      });

      if (_port) {
        let _intoX = (_s < _S && _isTun[_s + 1]) ? _tx : -_tx;
        let _intoZ = (_s < _S && _isTun[_s + 1]) ? _tz : -_tz;
        let _rot = "none";
        if (Math.abs(_intoZ) >= Math.abs(_intoX)) {
          _rot = (_intoZ >= 0) ? "none" : "180";
        } else {
          _rot = (_intoX >= 0) ? "counterclockwise_90" : "clockwise_90";
        }
        _portalsOut.push({ idx: _s, x: _sx, y: _dy, z: _sz, rot: _rot, tx: _intoX, tz: _intoZ });
      }

      if (_tun || _port || _retaining) {
        _vaultSpanSamples.push({ s: _s, sx: _sx, sz: _sz, dy: _dy, tun: (_tun || _port), ret: _retaining, wtop: _waterTop });
      }
    }
    if (_vaultSpanSamples.length > 0) {
      let _roadbedSet = {};
      let _markedIdx = {};
      for (let _vi = 0; _vi < _vaultSpanSamples.length; _vi++) {
        let _vs = _vaultSpanSamples[_vi];
        let _kLo = Math.max(0, _vs.s - 6), _kHi = Math.min(_S, _vs.s + 6);
        for (let _k = _kLo; _k <= _kHi; _k++) {
          if (_markedIdx[_k]) continue;
          _markedIdx[_k] = true;
          let _kx0 = Math.round(_pts[_k].x), _kz0 = Math.round(_pts[_k].z);
          for (let _rdx = -4; _rdx <= 4; _rdx++) {
            for (let _rdz = -4; _rdz <= 4; _rdz++) {
              if (_rdx * _rdx + _rdz * _rdz <= 23.5225) {
                _roadbedSet[(_kx0 + _rdx + 100000) * 200000 + (_kz0 + _rdz + 100000)] = true;
              }
            }
          }
        }
      }
      for (let _vi = 0; _vi < _vaultSpanSamples.length; _vi++) {
        let _vs = _vaultSpanSamples[_vi];
        let _sxV = _vs.sx, _szV = _vs.sz, _dyV = _vs.dy;
        if (_vs.tun) {
          for (let _dx = -6; _dx <= 6; _dx++) {
            for (let _dz = -6; _dz <= 6; _dz++) {
              let _d2 = _dx * _dx + _dz * _dz;
              if (_d2 > 39.0625) continue;
              let _wx = _sxV + _dx, _wz = _szV + _dz;
              if (_d2 <= 23.5225) {
                _recordVaultCol(_wx, _wz, _dyV + 6, _dyV + 7);
              } else if (!_roadbedSet[(_wx + 100000) * 200000 + (_wz + 100000)]) {
                _recordVaultCol(_wx, _wz, _dyV - 1, _dyV + 7);
              }
            }
          }
        } else if (_vs.ret) {
          let _retTop = Math.max(_dyV + 2, _vs.wtop + 2);
          for (let _dx = -6; _dx <= 6; _dx++) {
            for (let _dz = -6; _dz <= 6; _dz++) {
              let _d2 = _dx * _dx + _dz * _dz;
              if (_d2 <= 23.5225 || _d2 > 34.2225) continue;
              let _wx = _sxV + _dx, _wz = _szV + _dz;
              if (!_roadbedSet[(_wx + 100000) * 200000 + (_wz + 100000)]) {
                _recordVaultCol(_wx, _wz, _dyV - 2, _retTop);
              }
            }
          }
        }
      }
    }
    _ed.has_bridge = _hasBridge;
    _ed.has_tunnel = _hasTunnel;
    _ed.half_width = _sb_wfHalfWidthForLv(_ed.lv);
    _ed.samples = _samplesOut;
    _ed.portals = _portalsOut;
  }

  // Coalesce _vaultCols into compact 2D-merged AABB boxes (continuous coverage, zero gaps, zero roadbed overlap)
  _vColArr.sort(function (_a, _b) {
    if (_a.z !== _b.z) return _a.z - _b.z;
    if (_a.minY !== _b.minY) return _a.minY - _b.minY;
    if (_a.maxY !== _b.maxY) return _a.maxY - _b.maxY;
    return _a.x - _b.x;
  });
  let _rowSpans = [];
  for (let _vi = 0; _vi < _vColArr.length; ) {
    let _c0 = _vColArr[_vi];
    let _endX = _c0.x;
    let _vj = _vi + 1;
    while (_vj < _vColArr.length && _vColArr[_vj].z === _c0.z && _vColArr[_vj].minY === _c0.minY && _vColArr[_vj].maxY === _c0.maxY && _vColArr[_vj].x === _endX + 1) {
      _endX = _vColArr[_vj].x;
      _vj++;
    }
    _rowSpans.push({ minX: _c0.x, maxX: _endX, minY: _c0.minY, maxY: _c0.maxY, z: _c0.z });
    _vi = _vj;
  }
  _rowSpans.sort(function (_a, _b) {
    if (_a.minX !== _b.minX) return _a.minX - _b.minX;
    if (_a.maxX !== _b.maxX) return _a.maxX - _b.maxX;
    if (_a.minY !== _b.minY) return _a.minY - _b.minY;
    if (_a.maxY !== _b.maxY) return _a.maxY - _b.maxY;
    return _a.z - _b.z;
  });
  for (let _ri = 0; _ri < _rowSpans.length; ) {
    let _r0 = _rowSpans[_ri];
    let _endZ = _r0.z;
    let _rj = _ri + 1;
    while (_rj < _rowSpans.length && _rowSpans[_rj].minX === _r0.minX && _rowSpans[_rj].maxX === _r0.maxX && _rowSpans[_rj].minY === _r0.minY && _rowSpans[_rj].maxY === _r0.maxY && _rowSpans[_rj].z === _endZ + 1) {
      _endZ = _rowSpans[_rj].z;
      _rj++;
    }
    _pushVaultBox(_r0.minX, _r0.minY, _r0.z, _r0.maxX, _r0.maxY, _endZ);
    _ri = _rj;
  }

  // Leave _topo.pois = [] so M3 _sb_spawnFlankPoisPureNoise runs pure-noise surfaceKind===0 & Lv3 envelope avoidance
  let _pois = [];

  let _topo = {
    schema_version: 5,
    phase: _st ? Number(_st.getPhase() || 0) : 0,
    campaign_id: String(_seedNum) + "_" + _cx + "_" + _cz,
    seed: _seedNum,
    scale: _scaleNorm,
    difficulty: _diff,
    hq: {
      x: _cx, y: _cy, z: _cz,
      mode: _hqMode,
      wall_lv: _wallLv,
      gates: _hqGates
    },
    citadel: {
      x: _rx, y: _ry, z: _rz,
      radius: _citRadius,
      shield_locked: true
    },
    nodes: _nodes,
    pois: _pois,
    edges: _edges,
    roundabouts: _roundabouts,
    vault_boxes: _vaultBoxes
  };

  _sb_invalidateWarfrontCaches();
  if (_st) {
    try {
      _st.clearChunkPassMasks();
      if (_lvl && typeof _st.setTopologyJsonAndFlush === "function") _st.setTopologyJsonAndFlush(_lvl, JSON.stringify(_topo));
      else _st.setTopologyJson(JSON.stringify(_topo));
      _sb_wfStoreTopoCache = { epoch: Number(_st.getCampaignEpoch() || 0), rawLen: 1, topo: _topo };
    } catch (_eSaveSt) {}
  } else {
    _sb_wfStoreTopoCache = { epoch: 0, rawLen: 1, topo: _topo };
  }

  if (_p) {
    _p.putInt("sb_wf_seed", _seedNum);
    _p.putInt("sb_citadel_x", _rx);
    _p.putInt("sb_citadel_y", _ry);
    _p.putInt("sb_citadel_z", _rz);
    for (let _ni = 0; _ni < _nodes.length; _ni++) {
      let _nd = _nodes[_ni];
      _p.putInt("sb_wf_x_" + _ni, _nd.x);
      _p.putInt("sb_wf_y_" + _ni, _nd.y);
      _p.putInt("sb_wf_z_" + _ni, _nd.z);
      _p.putString("sb_wf_links_" + _ni, _nd.links.join(","));
      _p.putString("sb_wf_owner_" + _ni, _nd.owner);
      _p.putInt("sb_wf_tier_" + _ni, _nd.tier);
      _p.putInt("sb_wf_main_lv_" + _ni, _nd.main_lv);
      _p.putInt("sb_wf_max_lv_" + _ni, _nd.max_hist_lv);
    }
  }
  _sb_wfSyncSegmentCacheFromStore(_topo);
  return _topo;
}

// ---------------------------------------------------------------------------
// 4-Pass Materialization (Pass 10 -> 11 -> 12 -> 13) & Chunk-Neighborhood Gate
// ---------------------------------------------------------------------------

function _sb_wfGetSpatialContext(_topo, _p) {
  if (!_topo) return null;
  let _st = _sb_wfStore();
  let _epoch = _st ? Number(_st.getCampaignEpoch() || 0) : 0;
  let _cid = String(_topo.campaign_id || _topo.seed || "0");
  let _eLen = Array.isArray(_topo.edges) ? _topo.edges.length : 0;
  let _wlv = _p ? Number(_p.getInt("sb_wall_lv") || 0) : 0;
  let _outerR = _p ? Number(_p.getInt("sb_base_outer_r") || 0) : 0;
  let _nds = Array.isArray(_topo.nodes) ? _topo.nodes : [];
  let _nSig = "";
  for (let _ni = 0; _ni < _nds.length; _ni++) {
    let _nd = _nds[_ni];
    if (!_nd) continue;
    let _mlv = (_p && _p.contains("sb_wf_main_lv_" + _nd.idx)) ? _p.getInt("sb_wf_main_lv_" + _nd.idx) : (_nd.main_lv || 0);
    let _tr = (_p && _p.contains("sb_wf_tier_" + _nd.idx)) ? _p.getInt("sb_wf_tier_" + _nd.idx) : (_nd.tier || 0);
    _nSig += _mlv + "," + _tr + "," + (_nd.resync_radius || 0) + ";";
  }
  let _key = _epoch + "|" + _cid + "|" + _eLen + "|" + _wlv + "|" + _outerR + "|" + _nSig;
  if (_sb_wfSpatialCtxCache && _sb_wfSpatialCtxCache.key === _key) {
    return _sb_wfSpatialCtxCache.ctx;
  }
  let _ctx = _sb_wfBuildSpatialContext(_topo, _p);
  _sb_wfSpatialCtxCache = { key: _key, ctx: _ctx };
  return _ctx;
}

function _sb_wfBuildSpatialContext(_topo, _p) {
  let _chunks = {};
  let _cellMap = {};
  let _roadSegChunkIndex = {};
  let _edges = (_topo && Array.isArray(_topo.edges)) ? _topo.edges : [];
  let _roundabouts = (_topo && Array.isArray(_topo.roundabouts)) ? _topo.roundabouts : [];

  let _regChunk = function (_cx, _cz) {
    let _ck = _cx + "," + _cz;
    if (!_chunks[_ck]) _chunks[_ck] = { cx: _cx, cz: _cz, items: [], rbs: [], hasBridge: false, hasTunOrPort: false, hasLv2Plus: false, hasPortal: false, hasWaterBridge: false };
    return _chunks[_ck];
  };
  let _cellKeyInt = function (_kx, _kz) { return (_kx + 100000) * 200000 + (_kz + 100000); };

  let _cellSeq = 0;
  for (let _ei = 0; _ei < _edges.length; _ei++) {
    let _ed = _edges[_ei];
    if (!_ed || !Array.isArray(_ed.samples)) continue;
    let _lv = Math.max(0, Math.min(3, Number(_ed.lv !== undefined ? _ed.lv : 1)));
    let _hw = _sb_wfHalfWidthForLv(_lv);
    for (let _si = 0; _si < _ed.samples.length; _si++) {
      let _sm = _ed.samples[_si];
      let _sx = Math.round(Number(_sm.x));
      let _sy = Math.round(Number(_sm.y));
      let _sz = Math.round(Number(_sm.z));
      let _isBrS = Boolean(_sm.bridge);
      let _isOvW = Boolean(_sm.over_water);
      let _isTunS = Boolean(_sm.tunnel);
      let _isPortS = Boolean(_sm.portal);
      let _padC = ((_isBrS && _isOvW) || _isTunS || _isPortS || Boolean(_sm.retaining)) ? 7 : 6;
      let _cMinX = (_sx - _padC) >> 4, _cMaxX = (_sx + _padC) >> 4;
      let _cMinZ = (_sz - _padC) >> 4, _cMaxZ = (_sz + _padC) >> 4;
      let _itemRec = { edge: _ed, lv: _lv, hw: _hw, s: _si, sm: _sm, len: _ed.samples.length };
      for (let _cx = _cMinX; _cx <= _cMaxX; _cx++) {
        for (let _cz = _cMinZ; _cz <= _cMaxZ; _cz++) {
          let _bucket = _regChunk(_cx, _cz);
          _bucket.items.push(_itemRec);
          if (_isBrS) _bucket.hasBridge = true;
          if (_isTunS || _isPortS) _bucket.hasTunOrPort = true;
          if (_lv >= 2) _bucket.hasLv2Plus = true;
          if (_isPortS) _bucket.hasPortal = true;
          if (_isBrS && _isOvW) _bucket.hasWaterBridge = true;
        }
      }
      let _effHw = (_lv === 0 && (_si % 24 >= 20) && !(_isBrS && _isOvW)) ? 3.2 : (_hw + 0.35);
      let _clearHw = Math.max(_effHw, 4.35);
      let _nx = Number(_sm.nx || 0), _nz = (_sm.nz !== undefined ? Number(_sm.nz) : (_sm.nx === undefined ? 1 : 0));
      let _tx = _nz, _tz = -_nx;
      let _cellK = _cellKeyInt(_sx >> 3, _sz >> 3);
      if (!_cellMap[_cellK]) _cellMap[_cellK] = [];
      let _ns = (_si + 1 < _ed.samples.length) ? _ed.samples[_si + 1] : null;
      let _sx2 = _sx, _sy2 = _sy, _sz2 = _sz, _hasNextC = false;
      if (_ns) {
        let _cx2 = Math.round(Number(_ns.x)), _cy2 = Math.round(Number(_ns.y)), _cz2 = Math.round(Number(_ns.z));
        let _sl2 = (_cx2 - _sx) * (_cx2 - _sx) + (_cz2 - _sz) * (_cz2 - _sz);
        if (_sl2 > 0 && _sl2 <= 256) { _sx2 = _cx2; _sy2 = _cy2; _sz2 = _cz2; _hasNextC = true; }
      }
      let _isTurnoutC = (_lv === 0) && ((_si % 24) >= 20) && !(_isBrS && _isOvW);
      let _segLimC = _isTurnoutC ? Math.max(_hw + 1.05, 3.60) : (_hw + 1.05);
      let _padSeg = Math.ceil(_segLimC) + 1;
      let _minXSeg = _hasNextC ? Math.min(_sx, _sx2) : _sx, _maxXSeg = _hasNextC ? Math.max(_sx, _sx2) : _sx;
      let _minZSeg = _hasNextC ? Math.min(_sz, _sz2) : _sz, _maxZSeg = _hasNextC ? Math.max(_sz, _sz2) : _sz;
      let _segRec = {
        x1: _sx,
        y1: _sy,
        z1: _sz,
        x2: _sx2,
        y2: _sy2,
        z2: _sz2,
        hasNext: _hasNextC,
        hw: _hw,
        effLimit: _segLimC,
        bridge: _isBrS,
        tunnel: _isTunS,
        segKey: String(_ed.key || "")
      };
      for (let _scx = (_minXSeg - _padSeg) >> 4; _scx <= (_maxXSeg + _padSeg) >> 4; _scx++) {
        for (let _scz = (_minZSeg - _padSeg) >> 4; _scz <= (_maxZSeg + _padSeg) >> 4; _scz++) {
          let _skC = _cellKeyInt(_scx, _scz);
          if (!_roadSegChunkIndex[_skC]) _roadSegChunkIndex[_skC] = [];
          _roadSegChunkIndex[_skC].push(_segRec);
        }
      }
      _cellMap[_cellK].push({
        x: _sx,
        y: _sy,
        z: _sz,
        x2: _sx2,
        y2: _sy2,
        z2: _sz2,
        hasNext: _hasNextC,
        segLim: _segLimC,
        fx: Number(_sm.x),
        fz: Number(_sm.z),
        nx: _nx,
        nz: _nz,
        tx: _tx,
        tz: _tz,
        effHw: _effHw,
        clearHw: _clearHw,
        hw: _hw,
        s: _si,
        seq: _cellSeq++,
        key: _ed.key,
        bridge: _isBrS,
        tunnel: _isTunS,
        portal: _isPortS
      });
    }
  }
  for (let _ri = 0; _ri < _roundabouts.length; _ri++) {
    let _rb = _roundabouts[_ri];
    if (!_rb) continue;
    let _rad = Math.max(8, Math.round(Number(_rb.radius || 12)));
    let _cMinX = (Math.floor(Number(_rb.x)) - _rad) >> 4, _cMaxX = (Math.floor(Number(_rb.x)) + _rad) >> 4;
    let _cMinZ = (Math.floor(Number(_rb.z)) - _rad) >> 4, _cMaxZ = (Math.floor(Number(_rb.z)) + _rad) >> 4;
    for (let _cx = _cMinX; _cx <= _cMaxX; _cx++) {
      for (let _cz = _cMinZ; _cz <= _cMaxZ; _cz++) {
        _regChunk(_cx, _cz).rbs.push(_rb);
      }
    }
  }

  let _hq = _topo.hq || {};
  let _cit = _topo.citadel || {};
  let _nodes = Array.isArray(_topo.nodes) ? _topo.nodes : [];
  let _wallLv = _p ? Math.max(0, Number(_p.getInt("sb_wall_lv") || 0)) : Number(_hq.wall_lv || 0);
  let _wallR = Math.max(
    24,
    _p ? Number(_p.getInt("sb_base_outer_r") || 0) : 0,
    (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(_wallLv) : 24,
    Number(_hq.resync_radius || 0)
  );

  let _nearestRoadDeckYForEdge = function (_wx, _wy, _wz, _selfKey) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    let _bestD2 = 1e18, _bestSeq = 1e18, _bestY = -999999;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_selfKey && _it.key !== _selfKey) continue;
          if (Math.abs(_wy - _it.y) > 3 && (!_it.hasNext || Math.abs(_wy - _it.y2) > 3)) continue;
          let _lim = (_it.segLim !== undefined) ? _it.segLim : ((_it.hw !== undefined ? _it.hw : 4) + 1.05);
          let _d2, _hitY;
          if (!_it.hasNext) {
            let _dx = _wx - _it.x, _dz = _wz - _it.z;
            _d2 = _dx * _dx + _dz * _dz;
            _hitY = _it.y;
          } else {
            let _vx = _it.x2 - _it.x, _vz = _it.z2 - _it.z, _len2 = _vx * _vx + _vz * _vz;
            let _t = ((_wx - _it.x) * _vx + (_wz - _it.z) * _vz) / _len2;
            if (_t < 0) _t = 0; else if (_t > 1) _t = 1;
            let _px = _it.x + _t * _vx, _pz = _it.z + _t * _vz;
            _d2 = (_wx - _px) * (_wx - _px) + (_wz - _pz) * (_wz - _pz);
            let _dC = Math.hypot(_wx - _it.x, _wz - _it.z), _dN = Math.hypot(_wx - _it.x2, _wz - _it.z2);
            _hitY = (Math.abs(_dC - _dN) <= 0.15 && _it.y !== _it.y2) ? Math.min(_it.y, _it.y2) : Math.round(_it.y + _t * (_it.y2 - _it.y));
          }
          let _seq = (_it.seq !== undefined) ? _it.seq : _i;
          if (_d2 <= _lim * _lim && Math.abs(_wy - _hitY) <= 3 && (_d2 < _bestD2 - 1e-9 || (Math.abs(_d2 - _bestD2) <= 1e-9 && _seq < _bestSeq))) {
            _bestD2 = _d2;
            _bestSeq = _seq;
            _bestY = _hitY;
          }
        }
      }
    }
    return _bestY;
  };

  let _isInAnyTunnelInterior = function (_wx, _wy, _wz, _selfKeyOpt, _selfSOpt, _minSepOpt) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    let _localYCache = {};
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (!_it.tunnel && !_it.portal) continue;
          if (_selfKeyOpt && _it.key === _selfKeyOpt && (_selfSOpt === undefined || Math.abs(_it.s - _selfSOpt) <= (_minSepOpt !== undefined ? 24 : 10))) continue;
          let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
          if (_minSepOpt !== undefined) {
            let _alongT = Math.abs(_dx * _it.tx + _dz * _it.tz);
            if (_alongT > 1.25) continue;
            let _perpN = Math.abs(_dx * _it.nx + _dz * _it.nz);
            let _limN = Math.max(4.65, ((_it.hw !== undefined ? _it.hw : 3) + 1.05));
            if (_perpN > _limN) continue;
            let _effY = _it.y;
            if (!Object.prototype.hasOwnProperty.call(_localYCache, _it.key)) {
              _localYCache[_it.key] = _nearestRoadDeckYForEdge(_wx, _wy + 1, _wz, _it.key);
            }
            let _ly = _localYCache[_it.key];
            if (_ly > -100000 && Math.abs(_ly - _it.y) <= 3) _effY = _ly;
            if (Math.abs((_wy + 1) - _effY) < _minSepOpt) continue;
            if (_wy >= _effY && _wy <= (_effY + 5)) return true;
          } else {
            if (_wy >= _it.y && _wy <= (_it.y + 5)) {
              if (_dx * _dx + _dz * _dz <= 26.5225) return true;
            }
          }
        }
      }
    }
    return false;
  };

  // Strict perpendicular-slice clearance check (exempts immediate same-edge slope neighbors |s - selfS| <= 3 to prevent curved deck holes!)
  let _isInAnyRoadClearance = function (_wx, _wy, _wz, _selfKeyOpt, _selfSOpt) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_selfKeyOpt && _selfSOpt !== undefined && _it.key === _selfKeyOpt && Math.abs(_it.s - _selfSOpt) <= 3 && (_wy < _it.y || (_it.tunnel && !_it.portal))) continue;
          if (_wy < _it.y || _wy > (_it.y + ((_it.tunnel && !_it.portal) ? 5 : 6))) continue;
          let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
          let _alongT = Math.abs(_dx * _it.tx + _dz * _it.tz);
          if (_alongT > 0.85) continue;
          let _perpN = Math.abs(_dx * _it.nx + _dz * _it.nz);
          if (_perpN <= _it.clearHw) return true;
        }
      }
    }
    return false;
  };

  let _isNearAnyRoadDeck = function (_wx, _wy, _wz, _padOpt) {
    let _pad = (_padOpt !== undefined) ? Number(_padOpt) : 0.65;
    let _kx = _wx >> 3, _kz = _wz >> 3;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_wy >= (_it.y - 1) && _wy <= (_it.y + ((_it.tunnel && !_it.portal) ? 5 : 6))) {
            let _lim = Math.max((_it.effHw !== undefined ? _it.effHw : 4) + 0.5, (_it.hw !== undefined ? _it.hw : 4) + _pad);
            let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
            if (_dx * _dx + _dz * _dz <= _lim * _lim) return true;
          }
        }
      }
    }
    return false;
  };

  let _isNearOtherRoadDeck = function (_wx, _wy, _wz, _selfKey, _padOpt) {
    let _pad = (_padOpt !== undefined) ? Number(_padOpt) : 1.05;
    let _kx = _wx >> 3, _kz = _wz >> 3;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_selfKey && _it.key === _selfKey) continue;
          if (_wy >= (_it.y - 1) && _wy <= (_it.y + 6)) {
            let _lim = Math.max((_it.effHw !== undefined ? _it.effHw : 4) + 0.5, (_it.hw !== undefined ? _it.hw : 4) + _pad);
            let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
            if (_dx * _dx + _dz * _dz <= _lim * _lim) return true;
          }
        }
      }
    }
    return false;
  };

  let _isOtherRoadBed = function (_wx, _wy, _wz, _selfKey, _padOpt) {
    let _pad = (_padOpt !== undefined) ? Number(_padOpt) : 0.78;
    let _kx = _wx >> 3, _kz = _wz >> 3;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_selfKey && _it.key === _selfKey) continue;
          if (_wy === (_it.y - 1) || (_it.bridge && _wy === (_it.y - 2))) {
            let _lim = Math.max((_it.effHw !== undefined ? _it.effHw : 4) + 0.5, (_it.hw !== undefined ? _it.hw : 4) + _pad);
            let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
            if (_dx * _dx + _dz * _dz <= _lim * _lim) return true;
          }
        }
      }
    }
    return false;
  };

  let _nearestRoadDeckY = function (_wx, _wy, _wz) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    let _bestD2 = 1e18, _bestSeq = 1e18, _bestY = -999999;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (Math.abs(_wy - _it.y) > 3 && (!_it.hasNext || Math.abs(_wy - _it.y2) > 3)) continue;
          let _lim = (_it.segLim !== undefined) ? _it.segLim : ((_it.hw !== undefined ? _it.hw : 4) + 1.05);
          let _d2, _hitY;
          if (!_it.hasNext) {
            let _dx = _wx - _it.x, _dz = _wz - _it.z;
            _d2 = _dx * _dx + _dz * _dz;
            _hitY = _it.y;
          } else {
            let _vx = _it.x2 - _it.x, _vz = _it.z2 - _it.z, _len2 = _vx * _vx + _vz * _vz;
            let _t = ((_wx - _it.x) * _vx + (_wz - _it.z) * _vz) / _len2;
            if (_t < 0) _t = 0; else if (_t > 1) _t = 1;
            let _px = _it.x + _t * _vx, _pz = _it.z + _t * _vz;
            _d2 = (_wx - _px) * (_wx - _px) + (_wz - _pz) * (_wz - _pz);
            let _dC = Math.hypot(_wx - _it.x, _wz - _it.z), _dN = Math.hypot(_wx - _it.x2, _wz - _it.z2);
            _hitY = (Math.abs(_dC - _dN) <= 0.15 && _it.y !== _it.y2) ? Math.min(_it.y, _it.y2) : Math.round(_it.y + _t * (_it.y2 - _it.y));
          }
          let _seq = (_it.seq !== undefined) ? _it.seq : _i;
          if (_d2 <= _lim * _lim && Math.abs(_wy - _hitY) <= 3 && (_d2 < _bestD2 - 1e-9 || (Math.abs(_d2 - _bestD2) <= 1e-9 && _seq < _bestSeq))) {
            _bestD2 = _d2;
            _bestSeq = _seq;
            _bestY = _hitY;
          }
        }
      }
    }
    return _bestY;
  };

  let _nearestRoadDeckSample = function (_wx, _wz) {
    let _list = _roadSegChunkIndex[_cellKeyInt(_wx >> 4, _wz >> 4)];
    let _best = null, _bestY = 64, _bestDistSq = 1e18;
    if (_list) {
      for (let _i = 0; _i < _list.length; _i++) {
        let _s = _list[_i];
        let _d2, _hitY;
        if (!_s.hasNext || (_s.x1 === _s.x2 && _s.z1 === _s.z2)) {
          let _dx = _wx - _s.x1, _dz = _wz - _s.z1;
          _d2 = _dx * _dx + _dz * _dz;
          _hitY = _s.y1;
        } else {
          let _vx = _s.x2 - _s.x1, _vz = _s.z2 - _s.z1;
          let _len2 = _vx * _vx + _vz * _vz;
          let _t = ((_wx - _s.x1) * _vx + (_wz - _s.z1) * _vz) / _len2;
          if (_t < 0.0) _t = 0.0;
          else if (_t > 1.0) _t = 1.0;
          let _px = _s.x1 + _t * _vx, _pz = _s.z1 + _t * _vz;
          let _dx = _wx - _px, _dz = _wz - _pz;
          _d2 = _dx * _dx + _dz * _dz;
          _hitY = Math.round(_s.y1 + _t * (_s.y2 - _s.y1));
        }
        let _lim = _s.effLimit;
        if (_d2 <= _lim * _lim && _d2 < _bestDistSq) {
          _bestDistSq = _d2;
          _best = _s;
          _bestY = _hitY;
        }
      }
    }
    if (_best) {
      return { valid: true, y: _bestY, halfWidth: _best.hw, isBridge: _best.bridge, isTunnel: _best.tunnel, segKey: _best.segKey };
    }
    for (let _ri = 0; _ri < _roundabouts.length; _ri++) {
      let _rb = _roundabouts[_ri];
      if (!_rb) continue;
      let _dx = _wx - Number(_rb.x), _dz = _wz - Number(_rb.z);
      let _rad = Math.max(6, Math.round(Number(_rb.radius || 12)));
      let _rLim = _rad + 1.25;
      if (_dx * _dx + _dz * _dz <= _rLim * _rLim) {
        return { valid: true, y: Math.round(Number(_rb.y || 64)), halfWidth: _rad, isBridge: false, isTunnel: false, segKey: String(_rb.id || "rb") };
      }
    }
    return { valid: false, y: 0, halfWidth: 0, isBridge: false, isTunnel: false, segKey: "" };
  };
  let _queryRoadDeckY = function (_wx, _wz) {
    let _hit = _nearestRoadDeckSample(_wx, _wz);
    return _hit.valid ? _hit.y : -999999;
  };

  let _nearestOtherRoadDeckSample = function (_wx, _wy, _wz, _selfKey, _maxDyOpt) {
    let _maxDy = (_maxDyOpt !== undefined) ? Number(_maxDyOpt) : 6;
    let _kx = _wx >> 3, _kz = _wz >> 3;
    let _bestD2 = 1e18, _bestSeq = 1e18, _bestY = -999999, _bestKey = null;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_selfKey && _it.key === _selfKey) continue;
          if (Math.abs(_wy - _it.y) > _maxDy && (!_it.hasNext || Math.abs(_wy - _it.y2) > _maxDy)) continue;
          let _lim = (_it.segLim !== undefined) ? _it.segLim : ((_it.hw !== undefined ? _it.hw : 4) + 1.05);
          let _d2, _hitY;
          if (!_it.hasNext) {
            let _dx = _wx - _it.x, _dz = _wz - _it.z;
            _d2 = _dx * _dx + _dz * _dz;
            _hitY = _it.y;
          } else {
            let _vx = _it.x2 - _it.x, _vz = _it.z2 - _it.z, _len2 = _vx * _vx + _vz * _vz;
            let _t = ((_wx - _it.x) * _vx + (_wz - _it.z) * _vz) / _len2;
            if (_t < 0) _t = 0; else if (_t > 1) _t = 1;
            let _px = _it.x + _t * _vx, _pz = _it.z + _t * _vz;
            _d2 = (_wx - _px) * (_wx - _px) + (_wz - _pz) * (_wz - _pz);
            let _dC = Math.hypot(_wx - _it.x, _wz - _it.z), _dN = Math.hypot(_wx - _it.x2, _wz - _it.z2);
            _hitY = (Math.abs(_dC - _dN) <= 0.15 && _it.y !== _it.y2) ? Math.min(_it.y, _it.y2) : Math.round(_it.y + _t * (_it.y2 - _it.y));
          }
          let _seq = (_it.seq !== undefined) ? _it.seq : _i;
          if (_d2 <= _lim * _lim && Math.abs(_wy - _hitY) <= _maxDy && (_d2 < _bestD2 - 1e-9 || (Math.abs(_d2 - _bestD2) <= 1e-9 && _seq < _bestSeq))) {
            _bestD2 = _d2;
            _bestSeq = _seq;
            _bestY = _hitY;
            _bestKey = _it.key;
          }
        }
      }
    }
    return { y: _bestY, key: _bestKey };
  };
  let _nearestOtherRoadDeckY = function (_wx, _wy, _wz, _selfKey, _maxDyOpt) {
    return _nearestOtherRoadDeckSample(_wx, _wy, _wz, _selfKey, _maxDyOpt).y;
  };

  let _hasBridgeOrDeckOver = function (_wx, _dy, _wz) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if ((_it.y - 1) >= _dy && (_it.y - 1) <= (_dy + 6)) {
            let _lim = (_it.effHw !== undefined ? _it.effHw : 4) + 0.85;
            let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
            if (_dx * _dx + _dz * _dz <= _lim * _lim) return true;
          }
        }
      }
    }
    return false;
  };

  let _isInAnyLv3Envelope = function (_wx, _wy, _wz) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_wy >= (_it.y - 2) && _wy <= (_it.y + 6)) {
            let _lim = Math.max(4.95, (_it.hw !== undefined ? _it.hw : 4) + 0.95);
            let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
            if (_dx * _dx + _dz * _dz <= _lim * _lim) return true;
          }
        }
      }
    }
    return false;
  };

  let _isInOtherRoadClearance = function (_wx, _wy, _wz, _selfKey) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_selfKey && _it.key === _selfKey) continue;
          if (_wy >= (_it.y - 1) && _wy <= (_it.y + ((_it.tunnel && !_it.portal) ? 5 : 6))) {
            let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
            if (_dx * _dx + _dz * _dz <= 18.9225) return true;
          }
        }
      }
    }
    return false;
  };

  // Allows at-grade Y-merges & <= 3m crossings (|wy - it.y| <= 3); only skips separated overpasses (|wy - it.y| >= 4)
  let _isInOtherEnvelope = function (_wx, _wy, _wz, _selfKey) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_selfKey && _it.key === _selfKey) continue;
          if (Math.abs(_wy - _it.y) >= 4 && _wy >= (_it.y - 1) && _wy <= (_it.y + ((_it.tunnel && !_it.portal) ? 5 : 6))) {
            let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
            let _envLim = Math.max(3.5, (_it.hw !== undefined ? _it.hw : 3) + 1.35);
            if (_dx * _dx + _dz * _dz <= _envLim * _envLim) return true;
          }
        }
      }
    }
    return false;
  };

  let _hasUpperDeckAbove = function (_wx, _wy, _wz, _selfKey) {
    let _kx = _wx >> 3, _kz = _wz >> 3;
    let _minUpper = 999;
    for (let _ox = -1; _ox <= 1; _ox++) {
      let _rowBase = (_kx + _ox + 100000) * 200000 + 100000;
      for (let _oz = -1; _oz <= 1; _oz++) {
        let _arr = _cellMap[_rowBase + (_kz + _oz)];
        if (!_arr) continue;
        for (let _i = 0; _i < _arr.length; _i++) {
          let _it = _arr[_i];
          if (_selfKey && _it.key === _selfKey) continue;
          if (_it.y > _wy + 3) {
            let _lim = (_it.hw !== undefined ? _it.hw : 4) + 0.65;
            let _dx = _wx - _it.fx, _dz = _wz - _it.fz;
            if (_dx * _dx + _dz * _dz <= _lim * _lim && _it.y < _minUpper) _minUpper = _it.y;
          }
        }
      }
    }
    return _minUpper;
  };

  let _hqLimSq = Math.pow(Math.max(20, _wallR - 1), 2);
  let _citLimSq = Math.pow(Math.max(39, Number(_cit.radius || 39)), 2);
  let _citExcSq = Math.pow(Math.max(39, Number(_cit.radius || 39)) + 18, 2);
  let _isMasterOctInner = function (_dxh, _dzh) {
    if (_dxh < -132 || _dxh > 132 || _dzh < -104 || _dzh > 112) return false;
    if (-_dxh - _dzh > 190 || _dxh - _dzh > 190 || -_dxh + _dzh > 198 || _dxh + _dzh > 198) return false;
    return true;
  };
  let _isMasterOctWithPlazas = function (_dxh, _dzh, _pad) {
    if (Math.abs(_dxh) <= (6 + _pad) && _dzh >= (-118 - _pad) && _dzh <= (-104 + _pad)) return true;
    if (Math.abs(_dxh) <= (6 + _pad) && _dzh >= (112 - _pad) && _dzh <= (126 + _pad)) return true;
    if (_dxh >= (-146 - _pad) && _dxh <= (-132 + _pad) && _dzh >= (-8 - _pad) && _dzh <= (4 + _pad)) return true;
    if (_dxh >= (132 - _pad) && _dxh <= (146 + _pad) && _dzh >= (-8 - _pad) && _dzh <= (4 + _pad)) return true;
    if (_dxh < (-132 - _pad) || _dxh > (132 + _pad) || _dzh < (-104 - _pad) || _dzh > (112 + _pad)) return false;
    let _dp = _pad * 2;
    if (-_dxh - _dzh > (190 + _dp) || _dxh - _dzh > (190 + _dp) || -_dxh + _dzh > (198 + _dp) || _dxh + _dzh > (198 + _dp)) return false;
    return true;
  };

  // Current physical building boundary (allows road approach flush up to the 4 HQ Gate Departure Plazas & Citadel Assault Causeways)
  let _isBuildingProtected = function (_wx, _wz) {
    if (_hq.x !== undefined) {
      let _dxh = _wx - Number(_hq.x), _dzh = _wz - Number(_hq.z);
      if (_wallR >= 120) {
        if (_isMasterOctInner(_dxh, _dzh)) return true;
      } else if (_dxh * _dxh + _dzh * _dzh <= _hqLimSq) {
        return true;
      }
    }
    if (_cit.x !== undefined) {
      let _dxc = _wx - Number(_cit.x), _dzc = _wz - Number(_cit.z);
      if (Math.abs(_dxc) <= 32 && Math.abs(_dzc) <= 32) return true;
    }
    for (let _ni = 0; _ni < _nodes.length; _ni++) {
      let _nd = _nodes[_ni];
      let _opR = Math.max(
        (typeof _sb_getOutpostFootprintRadius === "function")
          ? _sb_getOutpostFootprintRadius(_p, _nd, null)
          : 25,
        Number(_nd.resync_radius || 0)
      );
      let _lim = Math.max(12, _opR - 1);
      let _dx = _wx - _nd.x, _dz = _wz - _nd.z;
      if (_dx > _lim || _dx < -_lim || _dz > _lim || _dz < -_lim) continue;
      if (_dx * _dx + _dz * _dz <= _lim * _lim) return true;
    }
    return false;
  };

  // Full planned exclusion keep-out buffers (Master HQ+16m, Outpost+14m, Citadel+18m) for portals, roundabouts & Pass 13 pads
  let _isInExclusionKeepOut = function (_wx, _wz) {
    if (_hq.x !== undefined) {
      let _dxh = _wx - Number(_hq.x), _dzh = _wz - Number(_hq.z);
      if (_wallR >= 120) {
        if (_isMasterOctWithPlazas(_dxh, _dzh, 16)) return true;
      } else if (_dxh * _dxh + _dzh * _dzh < 7396) {
        return true;
      }
    }
    if (_cit.x !== undefined) {
      let _dxc = _wx - Number(_cit.x), _dzc = _wz - Number(_cit.z);
      if (_dxc * _dxc + _dzc * _dzc < _citExcSq) return true;
    }
    for (let _ni = 0; _ni < _nodes.length; _ni++) {
      let _nd = _nodes[_ni];
      let _dx = _wx - _nd.x, _dz = _wz - _nd.z;
      if (_dx > 46 || _dx < -46 || _dz > 46 || _dz < -46) continue;
      if (_dx * _dx + _dz * _dz < 2116) return true;
    }
    return false;
  };

  let _isInAnyRoundaboutBunker = function (_wx, _wz, _wyOpt) {
    let _rbsCtx = Array.isArray(_topo.roundabouts) ? _topo.roundabouts : [];
    for (let _rbiB = 0; _rbiB < _rbsCtx.length; _rbiB++) {
      let _rbB = _rbsCtx[_rbiB];
      if (!_rbB) continue;
      let _dxB = Math.abs(_wx - Math.round(Number(_rbB.x)));
      let _dzB = Math.abs(_wz - Math.round(Number(_rbB.z)));
      if (_dxB <= 5 && _dzB <= 5) {
        if (_wyOpt !== undefined) {
          let _ryB = Math.round(Number(_rbB.y));
          if (_wyOpt < _ryB - 2 || _wyOpt > _ryB + 6) continue;
        }
        return true;
      }
    }
    return false;
  };

  let _opGateAprons = [];
  for (let _ni = 0; _ni < _nodes.length; _ni++) {
    let _nd = _nodes[_ni];
    if (!_nd) continue;
    let _opRAp = Math.max(
      (typeof _sb_getOutpostFootprintRadius === "function") ? _sb_getOutpostFootprintRadius(_p, _nd, null) : 19,
      Number(_nd.resync_radius || 0)
    );
    let _apR = _opRAp + 2.5;
    _opGateAprons.push({ x: Number(_nd.x), y: Number(_nd.y), z: Number(_nd.z), r: _apR, rSq: _apR * _apR });
  }
  let _getOutpostApronY = function (_wx, _wz, _wyOpt) {
    for (let _ai = 0; _ai < _opGateAprons.length; _ai++) {
      let _ap = _opGateAprons[_ai];
      let _dx = _wx - _ap.x, _dz = _wz - _ap.z;
      if (_dx > _ap.r || _dx < -_ap.r || _dz > _ap.r || _dz < -_ap.r) continue;
      if (_dx * _dx + _dz * _dz <= _ap.rSq) {
        if (_wyOpt !== undefined && Math.abs(_wyOpt - _ap.y) > 2) continue;
        return _ap.y;
      }
    }
    return -999999;
  };
  let _isInOutpostGateApron = function (_wx, _wz, _wyOpt) {
    return _getOutpostApronY(_wx, _wz, _wyOpt) > -100000;
  };

  return {
    topo: _topo,
    chunks: _chunks,
    isInAnyTunnelInterior: _isInAnyTunnelInterior,
    isInAnyRoadClearance: _isInAnyRoadClearance,
    isNearAnyRoadDeck: _isNearAnyRoadDeck,
    isNearOtherRoadDeck: _isNearOtherRoadDeck,
    isOtherRoadBed: _isOtherRoadBed,
    nearestRoadDeckY: _nearestRoadDeckY,
    nearestRoadDeckYForEdge: _nearestRoadDeckYForEdge,
    nearestRoadDeckSample: _nearestRoadDeckSample,
    queryRoadDeckY: _queryRoadDeckY,
    nearestOtherRoadDeckY: _nearestOtherRoadDeckY,
    nearestOtherRoadDeckSample: _nearestOtherRoadDeckSample,
    hasBridgeOrDeckOver: _hasBridgeOrDeckOver,
    isInAnyLv3Envelope: _isInAnyLv3Envelope,
    isInOtherRoadClearance: _isInOtherRoadClearance,
    isInOtherEnvelope: _isInOtherEnvelope,
    hasUpperDeckAbove: _hasUpperDeckAbove,
    isBuildingProtected: _isBuildingProtected,
    isInExclusionKeepOut: _isInExclusionKeepOut,
    isInAnyRoundaboutBunker: _isInAnyRoundaboutBunker,
    getOutpostApronY: _getOutpostApronY,
    isInOutpostGateApron: _isInOutpostGateApron
  };
}

function _sb_wfDeckBlockForOffset(_lv, _hw, _absDist, _s) {
  if (_lv <= 0) {
    return { pref: "minecraft:polished_deepslate", fb: "minecraft:deepslate_bricks", isCurb: (_absDist >= _hw) };
  }
  if (_lv === 1) {
    if (_absDist >= _hw) return { pref: "minecraft:polished_deepslate", fb: "minecraft:deepslate_bricks", isCurb: true };
    return { pref: "minecraft:gray_concrete", fb: "minecraft:polished_deepslate", isCurb: false };
  }
  if (_lv === 2) {
    if (_absDist >= _hw) return { pref: "minecraft:polished_deepslate", fb: "minecraft:deepslate_bricks", isCurb: true };
    if (_absDist <= 0.65 && (_s % 3 !== 0)) return { pref: "minecraft:black_concrete", fb: "minecraft:gray_concrete", isCurb: false };
    return { pref: "minecraft:gray_concrete", fb: "minecraft:polished_deepslate", isCurb: false };
  }
  // Lv3: 9w (hw=4) with hazard shoulders & bolted_gray_concrete curbs
  if (_absDist >= _hw) return { pref: "chipped:bolted_gray_concrete", fb: "minecraft:polished_deepslate", isCurb: true };
  if (_absDist >= _hw - 1.1) return { pref: "factory_blocks:hazard", fb: "minecraft:polished_deepslate", isCurb: false };
  if (_absDist <= 0.65 && (_s % 3 !== 0)) return { pref: "minecraft:black_concrete", fb: "minecraft:gray_concrete", isCurb: false };
  return { pref: "minecraft:gray_concrete", fb: "minecraft:polished_deepslate", isCurb: false };
}

function _sb_wfRunChunkPass(_srv, _lvl, _cx, _cz, _passNum, _ctx) {
  if (!_lvl || !_ctx) return false;
  let _bucket = _ctx.chunks[_cx + "," + _cz];
  if (!_bucket) return true;
  if (_passNum === 11 && !_bucket.hasBridge && (!_bucket.rbs || _bucket.rbs.length === 0)) return true;
  if (_passNum === 12 && !_bucket.hasTunOrPort && !_bucket.hasLv2Plus) return true;
  if (_passNum === 13 && !_bucket.hasPortal && !_bucket.hasWaterBridge) return true;
  let _n = _sb_nat();
  if (!_SB_WF_SHARED_MP && _n && _n.MBP) _SB_WF_SHARED_MP = new _n.MBP();
  let _mp = _SB_WF_SHARED_MP || new _n.MBP();
  let _xMinC = _cx * 16, _xMaxC = _xMinC + 15;
  let _zMinC = _cz * 16, _zMaxC = _zMinC + 15;
  let _inChunk = function (_x, _z) { return _x >= _xMinC && _x <= _xMaxC && _z >= _zMinC && _z <= _zMaxC; };

  let _items = _bucket.items;
  let _stPass = _sb_wfStore();
  let _qyBlock = function (_qx, _qz) {
    if (_stPass && typeof _stPass.queryRoadDeckY === "function") {
      try { return Number(_stPass.queryRoadDeckY(_qx, _qz)); } catch (_eQyB) {}
    }
    return _ctx.queryRoadDeckY(_qx, _qz);
  };
  let _qyOtherBlock = function (_qx, _qz, _selfKeyQ, _selfDyQ) {
    try {
      if (_stPass && typeof _stPass.queryRoadDeckSample === "function") {
        let _qhQ = _stPass.queryRoadDeckSample(_qx, _qz);
        let _qvQ = _qhQ ? (typeof _qhQ.valid === "function" ? _qhQ.valid() : Boolean(_qhQ.valid)) : false;
        if (_qvQ) {
          let _qyV = Number(typeof _qhQ.y === "function" ? _qhQ.y() : _qhQ.y);
          let _qKeyV = String(typeof _qhQ.segKey === "function" ? _qhQ.segKey() : _qhQ.segKey);
          if (_qKeyV === _selfKeyQ && Math.abs(_qyV - _selfDyQ) <= 1) return -999999;
          return isFinite(_qyV) ? _qyV : -999999;
        }
        return -999999;
      }
      if (_stPass && typeof _stPass.queryRoadDeckY === "function") {
        let _qyP2 = Number(_stPass.queryRoadDeckY(_qx, _qz));
        if (_qyP2 > -100000 && Math.abs(_qyP2 - _selfDyQ) >= 1) return _qyP2;
        return -999999;
      }
      let _qhPJ = _ctx.nearestRoadDeckSample(_qx, _qz);
      if (_qhPJ.valid) {
        if (_qhPJ.segKey === _selfKeyQ && Math.abs(_qhPJ.y - _selfDyQ) <= 1) return -999999;
        return isFinite(_qhPJ.y) ? _qhPJ.y : -999999;
      }
    } catch (_eQyo) {}
    return -999999;
  };
  if (_passNum === 10) {
    // Pass 10: Segment-projected per-chunk column deduplication (synced 1:1 with StarfallWarfrontStore.queryRoadDeckSample) + applyRoadColumnFast
    let _placedPortals = {};
    let _pendingPortals = [];
    let _edgeOrder = [];
    let _edgeMap = {};
    for (let _ii = 0; _ii < _items.length; _ii++) {
      let _it = _items[_ii];
      let _sm = _it.sm;
      let _ed = _it.edge;
      let _s = _it.s;
      let _ek = _ed.key;
      let _eb = _edgeMap[_ek];
      if (!_eb) {
        _eb = {
          key: _ek,
          winners: new Array(256),
          minD2: new Array(256),
          bestY: new Array(256),
          bestS: new Array(256),
          eqStepLo: new Array(256)
        };
        for (let _ci0 = 0; _ci0 < 256; _ci0++) { _eb.minD2[_ci0] = 1e18; _eb.bestY[_ci0] = -9999; _eb.bestS[_ci0] = 0; _eb.eqStepLo[_ci0] = 0; }
        _edgeMap[_ek] = _eb;
        _edgeOrder.push(_eb);
      }
      let _sx1 = Number(_sm.x), _sy1 = Math.round(Number(_sm.y)), _sz1 = Number(_sm.z);
      let _prevSm10 = (_s > 0) ? _ed.samples[_s - 1] : null;
      let _nextSm = (_s + 1 < _it.len) ? _ed.samples[_s + 1] : null;
      let _hasNext = false;
      let _sx2 = _sx1, _sy2 = _sy1, _sz2 = _sz1, _vx = 0, _vz = 0, _len2 = 0;
      if (_nextSm) {
        let _cx2 = Number(_nextSm.x), _cy2 = Math.round(Number(_nextSm.y)), _cz2 = Number(_nextSm.z);
        _vx = _cx2 - _sx1; _vz = _cz2 - _sz1;
        _len2 = _vx * _vx + _vz * _vz;
        if (_len2 > 1e-6 && _len2 <= 256) {
          _hasNext = true;
          _sx2 = _cx2; _sy2 = _cy2; _sz2 = _cz2;
        }
      }
      let _top1 = _sy1 + (((_prevSm10 && Math.round(Number(_prevSm10.y)) > _sy1) || (_nextSm && Math.round(Number(_nextSm.y)) > _sy1)) ? 0.5 : 0.0);
      let _top2 = _top1;
      if (_hasNext) {
        let _next2Sm10 = (_s + 2 < _it.len) ? _ed.samples[_s + 2] : null;
        _top2 = _sy2 + ((_sy1 > _sy2 || (_next2Sm10 && Math.round(Number(_next2Sm10.y)) > _sy2)) ? 0.5 : 0.0);
      }
      let _xLo = Math.max(_xMinC, Math.floor(Math.min(_sx1, _sx2)) - 7), _xHi = Math.min(_xMaxC, Math.ceil(Math.max(_sx1, _sx2)) + 7);
      let _zLo = Math.max(_zMinC, Math.floor(Math.min(_sz1, _sz2)) - 7), _zHi = Math.min(_zMaxC, Math.ceil(Math.max(_sz1, _sz2)) + 7);
      for (let _wx = _xLo; _wx <= _xHi; _wx++) {
        let _rowOff = (_wx - _xMinC) << 4;
        for (let _wz = _zLo; _wz <= _zHi; _wz++) {
          let _t = 0.0;
          let _d2;
          let _hitY;
          let _selS = _s;
          let _eqLo = false;
          let _hitSlab = 0;
          if (!_hasNext) {
            let _dx0 = _wx - _sx1, _dz0 = _wz - _sz1;
            _d2 = _dx0 * _dx0 + _dz0 * _dz0;
            _hitY = _sy1;
            _hitSlab = (_top1 > _sy1 + 0.25) ? 2 : 1;
          } else {
            _t = ((_wx - _sx1) * _vx + (_wz - _sz1) * _vz) / _len2;
            if (_t < 0.0) _t = 0.0;
            else if (_t > 1.0) _t = 1.0;
            let _px = _sx1 + _t * _vx, _pz = _sz1 + _t * _vz;
            let _dxp = _wx - _px, _dzp = _wz - _pz;
            _d2 = _dxp * _dxp + _dzp * _dzp;
            let _dCurr = Math.hypot(_wx - _sx1, _wz - _sz1);
            let _dNext = Math.hypot(_wx - _sx2, _wz - _sz2);
            if (Math.abs(_dCurr - _dNext) <= 0.15 && _sy1 !== _sy2) {
              _selS = (_sy1 <= _sy2) ? _s : (_s + 1);
              _eqLo = true;
            } else if (_dCurr <= _dNext) {
              _selS = _s;
              _eqLo = (_sy1 < _sy2);
            } else {
              _selS = _s + 1;
              _eqLo = (_sy2 < _sy1);
            }
            if (Math.abs(_top2 - _top1) <= 1.01) {
              let _topC = _top1 + _t * (_top2 - _top1);
              let _qTop = Math.round(_topC * 2.0 - 1e-6) * 0.5;
              _hitY = Math.floor(_qTop + 1e-6);
              _hitSlab = ((_qTop - _hitY) >= 0.25) ? 2 : 1;
              if (_sy1 !== _sy2 && (_hitY > Math.max(_sy1, _sy2) || _hitY < Math.min(_sy1, _sy2))) {
                _hitY = Math.round(_sy1 + _t * (_sy2 - _sy1));
                _hitSlab = 0;
              }
            } else {
              _hitY = (_sy1 === _sy2) ? _sy1 : ((_dCurr <= _dNext) ? ((_sy1 < _sy2) ? _sy1 : Math.round(_sy1 + _t * (_sy2 - _sy1))) : ((_sy2 < _sy1) ? _sy2 : Math.round(_sy1 + _t * (_sy2 - _sy1))));
            }
          }
          if (_d2 > 39.0625) continue;
          let _cIdx = _rowOff + (_wz - _zMinC);
          let _curD2 = _eb.minD2[_cIdx];
          if (_d2 < _curD2 - 1e-9 || (Math.abs(_d2 - _curD2) <= 1e-9 && _hitY < _eb.bestY[_cIdx])) {
            _eb.minD2[_cIdx] = _d2;
            _eb.bestY[_cIdx] = _hitY;
            _eb.bestS[_cIdx] = _selS;
            _eb.eqStepLo[_cIdx] = (_eqLo ? 1 : 0) | (_hitSlab << 1);
            _eb.winners[_cIdx] = _it;
          }
        }
      }
      if (Boolean(_sm.portal) && Array.isArray(_ed.portals) && typeof _sb_placeArchTemplate === "function") {
        for (let _pi = 0; _pi < _ed.portals.length; _pi++) {
          let _pt = _ed.portals[_pi];
          if (!_pt || !_inChunk(_pt.x, _pt.z)) continue;
          if (_ctx.isInExclusionKeepOut(_pt.x, _pt.z)) continue;
          let _pk = _ek + ":" + _pt.idx;
          if (_placedPortals[_pk]) continue;
          _placedPortals[_pk] = true;
          _pendingPortals.push({ ed: _ed, pt: _pt });
        }
      }
    }

    let _CB = _sb_wfCorridorBridge();
    let _st10 = _sb_wfStore();
    let _hasFastCol = Boolean(_CB && typeof _CB.applyRoadColumnFast === "function");
    let _slabTileSt = _hasFastCol ? _sb_wfGetCachedBlockState("minecraft:deepslate_tile_slab", "minecraft:polished_deepslate_slab", { type: "bottom" }) : null;
    let _slabPolishedSt = _hasFastCol ? _sb_wfGetCachedBlockState("minecraft:polished_deepslate_slab", "minecraft:deepslate_tile_slab", { type: "bottom" }) : null;

    let _applyWinnerColumn = function (_wx, _wz, _it, _d2, _dyOv, _sOv, _deckFbOpt, _eqStepLoOpt) {
      if (_ctx.isBuildingProtected(_wx, _wz)) return;
      let _ed = _it.edge;
      let _s = (_sOv !== undefined) ? _sOv : _it.s;
      let _sm = (_sOv !== undefined && _ed && Array.isArray(_ed.samples) && _ed.samples[_sOv]) ? _ed.samples[_sOv] : _it.sm;
      let _lv = _it.lv;
      let _hw = _it.hw;
      let _dy = (_dyOv !== undefined) ? _dyOv : Math.round(Number(_sm.y));
      if (_ctx.isInAnyRoundaboutBunker(_wx, _wz, _dy)) return;
      let _isBr = Boolean(_sm.bridge);
      let _isTun = Boolean(_sm.tunnel);
      let _isPort = Boolean(_sm.portal);
      let _isRet = Boolean(_sm.retaining);
      let _waterTop = Number(_sm.water_top || 63);
      let _dist = Math.sqrt(_d2);

      // Inside universal 5.25m clear envelope (covers Lv3 diagonal effLimit <= 5.05m so no tunnel/retaining wall encroaches!)
      let _qyColRaw = -999999;
      let _qyColFetched = false;
      if (_dist <= 5.25) {
        let _qySnapRaw = -999999;
        try {
          let _qy = -999999;
          let _qySameEdge10 = false;
          if (_st10 && typeof _st10.queryRoadDeckSample === "function") {
            let _qHit = _st10.queryRoadDeckSample(_wx, _wz);
            let _qValid = _qHit ? (typeof _qHit.valid === "function" ? _qHit.valid() : Boolean(_qHit.valid)) : false;
            if (_qValid) {
              _qy = Number(typeof _qHit.y === "function" ? _qHit.y() : _qHit.y);
              let _qKey10 = String(typeof _qHit.segKey === "function" ? _qHit.segKey() : _qHit.segKey);
              _qySameEdge10 = (_qKey10 === _ed.key);
            }
            _qyColRaw = _qy;
            _qyColFetched = true;
          } else if (_st10 && typeof _st10.queryRoadDeckY === "function") {
            _qy = Number(_st10.queryRoadDeckY(_wx, _wz));
            _qyColRaw = _qy;
            _qyColFetched = true;
          } else {
            let _qHitJ = _ctx.nearestRoadDeckSample(_wx, _wz);
            if (_qHitJ.valid) {
              _qy = _qHitJ.y;
              _qySameEdge10 = (_qHitJ.segKey === _ed.key);
            }
            _qyColRaw = _qy;
            _qyColFetched = true;
          }
          if (_dist > 0.95 && _qy > -100000 && isFinite(_qy) && Math.abs(_qy - _dy) <= 3) {
            let _qRound10 = Math.round(_qy);
            let _blockUpSnap10 = _qySameEdge10;
            if (!_blockUpSnap10) {
              _qySnapRaw = _qRound10;
              _dy = _qySnapRaw;
            }
          }
        } catch (_eQh) {}
        if (_ctx.isInOtherEnvelope(_wx, _dy, _wz, _ed.key)) return;
        let _upperY = _ctx.hasUpperDeckAbove(_wx, _dy, _wz, _ed.key);
        let _prevSm = (_s > 0) ? _ed.samples[_s - 1] : null;
        let _nextSm = (_s + 1 < _it.len) ? _ed.samples[_s + 1] : null;
        let _stepDn = Boolean((_prevSm && Math.round(Number(_prevSm.y)) > _dy) || (_nextSm && Math.round(Number(_nextSm.y)) > _dy));
        let _isSlopedTun10 = _stepDn || (_qySnapRaw > -100000 && _qySnapRaw !== Math.round(Number(_sm.y)));
        if ((_isTun || _isPort) && !_isSlopedTun10) {
          for (let _ks10 = Math.max(0, _s - 4); _ks10 <= Math.min(_it.len - 1, _s + 4); _ks10++) {
            if (_ed.samples[_ks10] && Math.round(Number(_ed.samples[_ks10].y)) !== _dy) { _isSlopedTun10 = true; break; }
          }
        }
        let _nearHi10 = _stepDn;
        if (!_nearHi10 && (!_isTun || _isPort)) {
          for (let _ksH = Math.max(0, _s - 2); _ksH <= Math.min(_it.len - 1, _s + 2); _ksH++) {
            if (_ed.samples[_ksH] && Math.round(Number(_ed.samples[_ksH].y)) > _dy) { _nearHi10 = true; break; }
          }
        }
        let _airCeil = (_isTun && !_isPort) ? (_dy + 6) : (Math.max(_dy, Math.round(Number(_sm.y))) + (_nearHi10 ? 7 : 6));
        let _airMax = (_upperY < 900) ? Math.min(_airCeil, _upperY - 3) : _airCeil;

        let _effHw = (_lv === 0 && (_s % 24 >= 20) && !(Boolean(_sm.bridge) && Boolean(_sm.over_water))) ? 3.2 : (_hw + 0.78);
        let _canDeck = (_dist <= _effHw && !_ctx.isInOtherEnvelope(_wx, _dy - 1, _wz, _ed.key) && !_ctx.isInAnyTunnelInterior(_wx, _dy - 1, _wz, _ed.key, _s, 4));
        let _spec = _canDeck ? _sb_wfDeckBlockForOffset(_lv, _hw, _dist, _s) : null;
        let _canSub = Boolean(_canDeck && !_ctx.isInOtherEnvelope(_wx, _dy - 2, _wz, _ed.key) && !_ctx.isInAnyTunnelInterior(_wx, _dy - 2, _wz, _ed.key, _s, 4));
        if (!_canDeck && _deckFbOpt) {
          let _fbIt = _deckFbOpt.it;
          let _fbDist = Math.sqrt(_deckFbOpt.d2);
          if (!_ctx.isInOtherEnvelope(_wx, _dy - 1, _wz, _fbIt.edge.key) && !_ctx.isInAnyTunnelInterior(_wx, _dy - 1, _wz, _fbIt.edge.key, _fbIt.s, 4)) {
            _canDeck = true;
            _spec = _sb_wfDeckBlockForOffset(_fbIt.lv, _fbIt.hw, _fbDist, _fbIt.s);
            _canSub = Boolean(!_ctx.isInOtherEnvelope(_wx, _dy - 2, _wz, _fbIt.edge.key) && !_ctx.isInAnyTunnelInterior(_wx, _dy - 2, _wz, _fbIt.edge.key, _fbIt.s, 4));
          }
        }
        let _hitSlabOpt = (typeof _eqStepLoOpt === "number") ? (_eqStepLoOpt >> 1) : 0;
        let _stepSlabWanted = (_hitSlabOpt === 2) ? true : ((_hitSlabOpt === 1) ? false : _stepDn);
        let _useStepSlab = Boolean(_canDeck && _stepSlabWanted && _dist <= _hw && !_ctx.isInOutpostGateApron(_wx, _wz, _dy));
        let _useLv1Curb = Boolean(_canDeck && !_useStepSlab && _lv === 1 && _spec.isCurb && !_isBr && !_ctx.isInOutpostGateApron(_wx, _wz, _dy));
        let _hasSlab = (_useStepSlab || _useLv1Curb);
        if (_hasSlab) {
          let _perpLimS = _hw + 0.05;
          for (let _ksL = Math.max(0, _s - 6); _ksL <= Math.min(_it.len - 1, _s + 6); _ksL++) {
            let _smL = _ed.samples[_ksL];
            if (!_smL || Math.round(Number(_smL.y)) >= _dy) continue;
            let _txL = (_smL.tx !== undefined) ? Number(_smL.tx) : NaN;
            let _tzL = (_smL.tz !== undefined) ? Number(_smL.tz) : NaN;
            if (!isFinite(_txL) || !isFinite(_tzL) || (_txL === 0 && _tzL === 0)) {
              let _pL = _ed.samples[Math.max(0, _ksL - 1)], _nL = _ed.samples[Math.min(_it.len - 1, _ksL + 1)];
              let _vxL = Number(_nL.x) - Number(_pL.x), _vzL = Number(_nL.z) - Number(_pL.z);
              let _vlL = Math.hypot(_vxL, _vzL);
              if (_vlL > 1e-6) { _txL = _vxL / _vlL; _tzL = _vzL / _vlL; }
              else { _txL = 1; _tzL = 0; }
            }
            let _nxL = -_tzL, _nzL = _txL;
            let _dxL = _wx - Number(_smL.x), _dzL = _wz - Number(_smL.z);
            let _alongT = _dxL * _txL + _dzL * _tzL;
            let _perpN = _dxL * _nxL + _dzL * _nzL;
            if (Math.abs(_alongT) <= 0.85 && Math.abs(_perpN) <= _perpLimS) { _useStepSlab = false; _useLv1Curb = false; _hasSlab = false; break; }
          }
        }
        let _airStart = _hasSlab ? (_dy + 1) : _dy;
        if (!_canDeck && typeof _ctx.getOutpostApronY === "function") {
          let _apY10 = _ctx.getOutpostApronY(_wx, _wz, _dy);
          if (_apY10 > -100000 && _airStart < _apY10) _airStart = _apY10;
        }

        if (_hasFastCol) {
          let _deckSt = _canDeck ? _sb_wfGetCachedBlockState(_spec.pref, _spec.fb, null) : null;
          let _subSt = (_isBr && _canSub) ? _sb_wfGetCachedBlockState((_dist >= _hw - 0.6) ? "superbwarfare:steel_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks", null) : null;
          let _slabSt = _useStepSlab ? _slabTileSt : (_useLv1Curb ? _slabPolishedSt : null);
          let _skirtMinY = _canSub ? Math.max(-56, _dy - 12) : (_dy + 1);
          _CB.applyRoadColumnFast(_lvl, _wx, _wz, _airStart, _airMax, _dy, _deckSt, _subSt, _isBr, Boolean(_spec && _spec.isCurb), _hasSlab, _slabSt, _skirtMinY);
        } else {
          // Clear fragile/attached blocks resting on top of _airMax before top-down air clearing (ItemEntity == 0)
          _mp.set(_wx, _airMax + 1, _wz);
          let _topSt10 = _lvl.getBlockState(_mp);
          if (!_topSt10.isAir()) {
            let _topId10 = String(_n.Reg.BLOCK.getKey(_topSt10.getBlock()).toString());
            if (_sb_wfIsFragileDropId(_topId10)) {
              _lvl.setBlock(_mp, _n.AIR, 50);
            }
          }
          for (let _ay = _airMax; _ay >= _airStart; _ay--) {
            _mp.set(_wx, _ay, _wz);
            let _curSt10 = _lvl.getBlockState(_mp);
            if (!_curSt10.isAir()) {
              if (typeof _curSt10.hasBlockEntity !== "function" || _curSt10.hasBlockEntity()) {
                _sb_clearBlockEntityInventory(_lvl, _mp);
              }
              _lvl.setBlock(_mp, _n.AIR, 50);
            }
          }
          if (_canDeck) {
            _sb_wfSetBlockState50(_lvl, _wx, _dy - 1, _wz, _spec.pref, _spec.fb);
            if (_canSub) {
              if (_isBr) {
                let _subBlk = (_dist >= _hw - 0.6) ? "superbwarfare:steel_block" : "minecraft:deepslate_bricks";
                _sb_wfSetBlockState50(_lvl, _wx, _dy - 2, _wz, _subBlk, "minecraft:deepslate_bricks");
              } else {
                _sb_fillFoundationSkirt(_lvl, _wx, _dy, _wz, _spec.isCurb, Math.max(-56, _dy - 12), _mp);
              }
            }
            if (_useStepSlab) {
              _sb_wfSetBlockState50(_lvl, _wx, _dy, _wz, "minecraft:deepslate_tile_slab", "minecraft:polished_deepslate_slab", { type: "bottom" });
            } else if (_useLv1Curb) {
              _sb_wfSetBlockState50(_lvl, _wx, _dy, _wz, "minecraft:polished_deepslate_slab", "minecraft:deepslate_tile_slab", { type: "bottom" });
            }
          }
        }

        if (_isTun && !_isPort && !_canDeck && _lv < 3 && _dist > _effHw && _dist <= 5.25) {
          // Lower-tier tunnel inner side lining: fills unused shoulder inside the full-width Lv3 arch; cleared automatically on road upgrade
          for (let _lyT = _dy; _lyT <= _airMax; _lyT++) {
            if (!_ctx.isInOtherEnvelope(_wx, _lyT, _wz, _ed.key) && !_ctx.isInOtherRoadClearance(_wx, _lyT, _wz, _ed.key)) {
              _sb_wfSetBlockState50(_lvl, _wx, _lyT, _wz, "minecraft:cobbled_deepslate", "minecraft:deepslate_bricks");
            }
          }
        }

        if (_isTun || _isPort) {
          // 2-thick tunnel arch roof at dy+6..dy+7 (raised to dy+7..dy+8 on sloped/stepDn tunnels so dy+6 stays clear!)
          let _ryStart = (_isTun || _isPort) ? (_dy + 7) : (_dy + 6);
          let _qyCeil = _qyColFetched ? _qyColRaw : _qyBlock(_wx, _wz);
          for (let _ry = _ryStart; _ry <= _ryStart + 1; _ry++) {
            let _blockedByDeck = _ctx.isNearAnyRoadDeck(_wx, _ry, _wz, 0.7);
            let _inQHeadCeil = (_qyCeil > -100000 && _ry >= _qyCeil && _ry <= (_qyCeil + 5));
            let _inTunIntR = _ctx.isInAnyTunnelInterior(_wx, _ry, _wz);
            if (!_inTunIntR && !_inQHeadCeil && !_blockedByDeck && !_ctx.isInAnyRoadClearance(_wx, _ry, _wz, _ed.key, _s) && !_ctx.isInOtherRoadClearance(_wx, _ry, _wz, _ed.key) && !_ctx.isInOtherEnvelope(_wx, _ry, _wz, _ed.key) && !_ctx.isNearOtherRoadDeck(_wx, _ry, _wz, _ed.key, 1.05)) {
              _sb_wfSetBlockState50(_lvl, _wx, _ry, _wz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
            } else if (_ry === _dy + 6 && (_inQHeadCeil || _inTunIntR || (_blockedByDeck && _stepDn)) && !_ctx.isInOtherEnvelope(_wx, _ry, _wz, _ed.key) && (_upperY >= 900 || _ry <= _upperY - 3)) {
              _mp.set(_wx, _ry, _wz);
              if (!_lvl.getBlockState(_mp).isAir()) {
                _sb_wfSetBlockState50(_lvl, _wx, _ry, _wz, "minecraft:air", "minecraft:air");
              }
            }
          }
          for (let _sy = _ryStart + 2; _sy <= _ryStart + 5; _sy++) {
            _mp.set(_wx, _sy, _wz);
            let _stSy = _lvl.getBlockState(_mp);
            if (_stSy.isAir()) continue;
            let _abv = String(_n.Reg.BLOCK.getKey(_stSy.getBlock()).toString());
            if (_abv === "minecraft:sand" || _abv === "minecraft:red_sand" || _abv === "minecraft:gravel" || _abv === "minecraft:pointed_dripstone") {
              _sb_wfSetBlockState50(_lvl, _wx, _sy, _wz, "minecraft:deepslate_bricks", "minecraft:deepslate");
            }
          }
        }
      } else {
        // Outer shell (5.25 < dist <= 6.25): NEVER place inside ANY tunnel interior or ANY road clearance!
        if (_ctx.isInOtherEnvelope(_wx, _dy, _wz, _ed.key)) return;
        let _qyOut = _qyColFetched ? _qyColRaw : _qyBlock(_wx, _wz);
        if (_isTun || _isPort) {
          let _outerTunTop = _dy + 8;
          for (let _wy = _dy - 1; _wy <= _outerTunTop; _wy++) {
            if ((_qyOut > -100000 && _wy >= _qyOut && _wy <= _qyOut + 6) || _ctx.isInOutpostGateApron(_wx, _wz, _wy) || _ctx.isInOtherEnvelope(_wx, _wy, _wz, _ed.key) || _ctx.isInAnyTunnelInterior(_wx, _wy, _wz) || _ctx.isNearAnyRoadDeck(_wx, _wy, _wz, 1.15) || _ctx.isNearOtherRoadDeck(_wx, _wy, _wz, _ed.key, 1.05) || _ctx.isOtherRoadBed(_wx, _wy, _wz, _ed.key, 0.78) || _ctx.isInAnyRoadClearance(_wx, _wy, _wz, _ed.key, _s) || _ctx.isInOtherRoadClearance(_wx, _wy, _wz, _ed.key)) continue;
            _sb_wfSetBlockState50(_lvl, _wx, _wy, _wz, (_wy === _dy || _wy === _dy + 7) ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
          }
        } else if (_isRet && _dist <= 6.25) {
          let _retTop = Math.max(_dy + 2, _waterTop + 2);
          for (let _wy = _dy - 2; _wy <= _retTop; _wy++) {
            if ((_qyOut > -100000 && _wy >= _qyOut && _wy <= _qyOut + 6) || _ctx.isInOutpostGateApron(_wx, _wz, _wy) || _ctx.isInOtherEnvelope(_wx, _wy, _wz, _ed.key) || _ctx.isInAnyTunnelInterior(_wx, _wy, _wz) || _ctx.isNearAnyRoadDeck(_wx, _wy, _wz, 1.15) || _ctx.isNearOtherRoadDeck(_wx, _wy, _wz, _ed.key, 1.05) || _ctx.isOtherRoadBed(_wx, _wy, _wz, _ed.key, 0.78) || _ctx.isInAnyRoadClearance(_wx, _wy, _wz, _ed.key, _s) || _ctx.isInOtherRoadClearance(_wx, _wy, _wz, _ed.key)) continue;
            _sb_wfSetBlockState50(_lvl, _wx, _wy, _wz, (_wy === _retTop) ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
          }
        }
      }
    };

    if (_edgeOrder.length === 1) {
      let _eb0 = _edgeOrder[0];
      let _w0 = _eb0.winners, _d0 = _eb0.minD2, _y0 = _eb0.bestY, _s0 = _eb0.bestS, _q0 = _eb0.eqStepLo;
      for (let _cIdx = 0; _cIdx < 256; _cIdx++) {
        if (_w0[_cIdx]) _applyWinnerColumn(_xMinC + (_cIdx >> 4), _zMinC + (_cIdx & 15), _w0[_cIdx], _d0[_cIdx], _y0[_cIdx], _s0[_cIdx], null, _q0 ? (_q0[_cIdx] || 0) : 0);
      }
    } else if (_edgeOrder.length > 1) {
      let _isInEffCand = function (_itE, _sE, _d2E) {
        let _smE = _itE.sm;
        let _isTE = (_itE.lv === 0) && ((_sE % 24) >= 20) && !(Boolean(_smE.bridge) && Boolean(_smE.over_water));
        let _limE = _isTE ? Math.max(_itE.hw + 1.05, 3.60) : (_itE.hw + 1.05);
        return _d2E <= (_limE * _limE);
      };
      for (let _cIdx = 0; _cIdx < 256; _cIdx++) {
        let _cands = null;
        let _firstIt = null, _firstD2 = 0, _firstDy = 0, _firstS = 0, _firstEi = 0, _firstEqLo = 0;
        for (let _ei = 0; _ei < _edgeOrder.length; _ei++) {
          let _eb = _edgeOrder[_ei];
          let _it = _eb.winners[_cIdx];
          if (!_it) continue;
          let _cEqLo = (_eb.eqStepLo && _eb.eqStepLo[_cIdx]) ? Number(_eb.eqStepLo[_cIdx]) : 0;
          if (!_firstIt) {
            _firstIt = _it; _firstD2 = _eb.minD2[_cIdx]; _firstDy = _eb.bestY[_cIdx]; _firstS = _eb.bestS[_cIdx]; _firstEi = _ei; _firstEqLo = _cEqLo;
          } else {
            if (!_cands) _cands = [{ it: _firstIt, d2: _firstD2, dy: _firstDy, s: _firstS, ei: _firstEi, eqLo: _firstEqLo, inEff: _isInEffCand(_firstIt, _firstS, _firstD2) }];
            let _cD2 = _eb.minD2[_cIdx], _cS = _eb.bestS[_cIdx];
            _cands.push({ it: _it, d2: _cD2, dy: _eb.bestY[_cIdx], s: _cS, ei: _ei, eqLo: _cEqLo, inEff: _isInEffCand(_it, _cS, _cD2) });
          }
        }
        if (!_firstIt) continue;
        let _wx = _xMinC + (_cIdx >> 4), _wz = _zMinC + (_cIdx & 15);
        if (!_cands) {
          _applyWinnerColumn(_wx, _wz, _firstIt, _firstD2, _firstDy, _firstS, null, _firstEqLo);
        } else {
          // Sort by exact StarfallWarfrontStore.queryRoadDeckSample precedence: effLimit -> strict min d2 -> edgeOrder index!
          _cands.sort(function (a, b) {
            if (a.inEff !== b.inEff) return a.inEff ? -1 : 1;
            if (Math.abs(a.d2 - b.d2) > 1e-9) return a.d2 - b.d2;
            return a.ei - b.ei;
          });
          let _kept = [];
          let _deckFbs = [];
          for (let _ci = 0; _ci < _cands.length; _ci++) {
            let _ca = _cands[_ci];
            let _sameIdx = -1;
            for (let _ki = 0; _ki < _kept.length; _ki++) {
              if (Math.abs(_ca.dy - _kept[_ki].dy) <= 3) { _sameIdx = _ki; break; }
            }
            if (_sameIdx < 0) {
              _kept.push(_ca);
              _deckFbs.push(null);
            } else {
              if (Math.abs(_ca.dy - _kept[_sameIdx].dy) === 1 && _ca.dy > _kept[_sameIdx].dy && _ca.d2 <= 0.36 && _kept[_sameIdx].d2 > 0.36) {
                let _prevK = _kept[_sameIdx];
                _kept[_sameIdx] = _ca;
                if (!_deckFbs[_sameIdx]) _deckFbs[_sameIdx] = _prevK;
              } else if (!_deckFbs[_sameIdx] && Math.abs(_ca.dy - _kept[_sameIdx].dy) <= 1) {
                let _itC = _ca.it, _smC = _itC.sm;
                let _ehw = (_itC.lv === 0 && (_ca.s % 24 >= 20) && !(Boolean(_smC.bridge) && Boolean(_smC.over_water))) ? 3.2 : (_itC.hw + 0.78);
                if (_ca.d2 <= (_ehw * _ehw)) _deckFbs[_sameIdx] = _ca;
              }
            }
          }
          for (let _ki = 0; _ki < _kept.length; _ki++) {
            _applyWinnerColumn(_wx, _wz, _kept[_ki].it, _kept[_ki].d2, _kept[_ki].dy, _kept[_ki].s, _deckFbs[_ki], _kept[_ki].eqLo);
          }
        }
      }
    }

    // Stamp tunnel portals AFTER sample shell sweep so subsequent samples never overwrite portal jambs/interior
    for (let _ppi = 0; _ppi < _pendingPortals.length; _ppi++) {
      let _pp = _pendingPortals[_ppi];
      let _pt = _pp.pt, _ed = _pp.ed;
      let _rotOff = (typeof _sb_archRotateVec === "function") ? _sb_archRotateVec(6, 0, _pt.rot) : [6, 0];
      _sb_placeArchTemplate(_srv, _lvl, _srv ? _srv.persistentData : null, "parts/road_tunnel_portal", _pt.x - _rotOff[0], _pt.y - 1, _pt.z - _rotOff[1], _pt.rot, "road_portal_" + _ed.key, false);
      // Clear rotated-portal jamb encroachment inside road carriageway (<= 5.25m, _dy.._dy+5, top-down, per-column nearest-sample winner!)
      if (Array.isArray(_ed.samples) && _pt.idx !== undefined) {
        let _hwP = _sb_wfHalfWidthForLv(_ed.lv !== undefined ? _ed.lv : 1);
        let _clrRP = Math.min(5.25, _hwP + 1.25);
        let _clrRP2 = _clrRP * _clrRP;
        let _iLoP = Math.max(0, Number(_pt.idx) - 16);
        let _iHiP = Math.min(_ed.samples.length - 1, Number(_pt.idx) + 16);
        let _colBestP = {};
        for (let _siP = _iLoP; _siP <= _iHiP; _siP++) {
          let _smP = _ed.samples[_siP];
          if (!_smP) continue;
          let _sx1P = Math.round(Number(_smP.x)), _sy1P = Math.round(Number(_smP.y)), _sz1P = Math.round(Number(_smP.z));
          let _nextSmP = (_siP + 1 < _ed.samples.length) ? _ed.samples[_siP + 1] : null;
          let _hasNextP = false, _sx2P = _sx1P, _sy2P = _sy1P, _sz2P = _sz1P, _vxP = 0, _vzP = 0, _len2P = 0;
          if (_nextSmP) {
            let _cx2P = Math.round(Number(_nextSmP.x)), _cy2P = Math.round(Number(_nextSmP.y)), _cz2P = Math.round(Number(_nextSmP.z));
            _vxP = _cx2P - _sx1P; _vzP = _cz2P - _sz1P;
            _len2P = _vxP * _vxP + _vzP * _vzP;
            if (_len2P > 0 && _len2P <= 256) {
              _hasNextP = true; _sx2P = _cx2P; _sy2P = _cy2P; _sz2P = _cz2P;
            }
          }
          let _prevP = (_siP > 0) ? _ed.samples[_siP - 1] : null;
          let _xLoP = Math.min(_sx1P, _sx2P) - 5, _xHiP = Math.max(_sx1P, _sx2P) + 5;
          let _zLoP = Math.min(_sz1P, _sz2P) - 5, _zHiP = Math.max(_sz1P, _sz2P) + 5;
          for (let _wxP = _xLoP; _wxP <= _xHiP; _wxP++) {
            for (let _wzP = _zLoP; _wzP <= _zHiP; _wzP++) {
              let _d2P, _hitYP;
              if (!_hasNextP) {
                let _dx0P = _wxP - _sx1P, _dz0P = _wzP - _sz1P;
                _d2P = _dx0P * _dx0P + _dz0P * _dz0P;
                _hitYP = _sy1P;
              } else {
                let _tP = ((_wxP - _sx1P) * _vxP + (_wzP - _sz1P) * _vzP) / _len2P;
                if (_tP < 0.0) _tP = 0.0; else if (_tP > 1.0) _tP = 1.0;
                let _dxpP = _wxP - (_sx1P + _tP * _vxP), _dzpP = _wzP - (_sz1P + _tP * _vzP);
                _d2P = _dxpP * _dxpP + _dzpP * _dzpP;
                _hitYP = Math.round(_sy1P + _tP * (_sy2P - _sy1P));
              }
              if (_d2P > _clrRP2) continue;
              let _ckP = _wxP + "," + _wzP;
              let _prevBest = _colBestP[_ckP];
              if (!_prevBest || _d2P < _prevBest.d2 - 1e-9) {
                let _stepDnP = Boolean((_prevP && Math.round(Number(_prevP.y)) > _hitYP) || (_nextSmP && Math.round(Number(_nextSmP.y)) > _hitYP));
                _colBestP[_ckP] = { wx: _wxP, wz: _wzP, d2: _d2P, dy: _hitYP, stepDn: _stepDnP, si: _siP };
              }
            }
          }
        }
        let _bestKeysP = Object.keys(_colBestP);
        for (let _bki = 0; _bki < _bestKeysP.length; _bki++) {
          let _cb = _colBestP[_bestKeysP[_bki]];
          if (_cb.si < (Number(_pt.idx) - 12) || _cb.si > (Number(_pt.idx) + 12)) continue;
          let _wxP = _cb.wx, _wzP = _cb.wz, _dyP = _cb.dy;
          if (!_inChunk(_wxP, _wzP)) {
            _mp.set(_wxP, _dyP, _wzP);
            if (!_lvl.isLoaded(_mp)) continue;
          }
          if (_ctx.isBuildingProtected(_wxP, _wzP)) continue;
          let _snappedP = false;
          let _rawQyP = -999999;
          if (_st10 && typeof _st10.queryRoadDeckSample === "function") {
            try {
              let _qhP = _st10.queryRoadDeckSample(_wxP, _wzP);
              let _qvP = _qhP ? (typeof _qhP.valid === "function" ? _qhP.valid() : Boolean(_qhP.valid)) : false;
              let _qKeyP = _qvP ? String(typeof _qhP.segKey === "function" ? _qhP.segKey() : _qhP.segKey) : "";
              if (_qvP && _qKeyP === _ed.key) {
                let _qyP = Number(typeof _qhP.y === "function" ? _qhP.y() : _qhP.y);
                if (_qyP > -100000 && isFinite(_qyP)) {
                  _snappedP = true;
                  _rawQyP = Math.round(_qyP);
                  if (Math.abs(_qyP - _dyP) <= 3) _dyP = _rawQyP;
                }
              }
            } catch (_eQp) {}
          } else {
            let _qhPJ = _ctx.nearestRoadDeckSample(_wxP, _wzP);
            if (_qhPJ.valid && _qhPJ.segKey === _ed.key && _qhPJ.y > -100000 && isFinite(_qhPJ.y)) {
              _snappedP = true;
              _rawQyP = Math.round(_qhPJ.y);
              if (Math.abs(_qhPJ.y - _dyP) <= 3) _dyP = _rawQyP;
            }
          }
          if (!_snappedP) {
            let _fbQyP = _ctx.nearestRoadDeckYForEdge(_wxP, _dyP, _wzP, _ed.key);
            if (_fbQyP > -100000 && Math.abs(_fbQyP - _dyP) <= 3) {
              _rawQyP = Math.round(_fbQyP);
              _dyP = _rawQyP;
            }
          }
          if (_rawQyP <= -100000) _rawQyP = _ctx.nearestRoadDeckYForEdge(_wxP, _dyP, _wzP, _ed.key);
          let _upperYP = _ctx.hasUpperDeckAbove(_wxP, _dyP, _wzP, _ed.key);
          let _smPBest = (_ed.samples && _ed.samples[_cb.si]) ? _ed.samples[_cb.si] : null;
          let _openHeadP = (_smPBest && _smPBest.tunnel && !_smPBest.portal) ? 5 : 6;
          let _ayCeilP = Math.max(_cb.dy + _openHeadP, _dyP + _openHeadP, (_rawQyP > -100000 && Math.abs(_rawQyP - _dyP) <= 3) ? (_rawQyP + _openHeadP) : -999999);
          let _ayStartTopP = (_upperYP < 900) ? Math.min(_ayCeilP, _upperYP - 3) : _ayCeilP;
          let _yStartP = Math.min(_cb.dy, _dyP);
          for (let _ayP = _ayStartTopP; _ayP >= _yStartP; _ayP--) {
            _mp.set(_wxP, _ayP, _wzP);
            let _stP = _lvl.getBlockState(_mp);
            if (!_stP.isAir()) {
              let _idP = String(_n.Reg.BLOCK.getKey(_stP.getBlock()).toString());
              if (_idP === "minecraft:light") continue;
              if (_ayP === _yStartP && (_idP === "minecraft:deepslate_tile_slab" || _idP === "minecraft:polished_deepslate_slab")) continue;
              if (_ayP !== _yStartP && _ctx.isOtherRoadBed(_wxP, _ayP, _wzP, _ed.key, 0.78)) continue;
              if (_ayP === _yStartP && _ctx.isOtherRoadBed(_wxP, _ayP, _wzP, _ed.key, 0.25)) continue;
              if (typeof _stP.hasBlockEntity !== "function" || _stP.hasBlockEntity()) {
                _sb_clearBlockEntityInventory(_lvl, _mp);
              }
              _lvl.setBlock(_mp, _n.AIR, 50);
            }
          }
          let _effHwP = _hwP + 0.78;
          if (_cb.d2 <= _effHwP * _effHwP && !_ctx.isInOtherEnvelope(_wxP, _dyP - 1, _wzP, _ed.key) && !_ctx.isInAnyRoadClearance(_wxP, _dyP - 1, _wzP, _ed.key, _cb.si) && !_ctx.isInAnyTunnelInterior(_wxP, _dyP - 1, _wzP, _ed.key, _cb.si, 4)) {
            let _distP = Math.sqrt(_cb.d2);
            _mp.set(_wxP, _dyP - 1, _wzP);
            let _dkStP = _lvl.getBlockState(_mp);
            let _dkAirP = _dkStP.isAir() || _sb_isReplaceable(String(_n.Reg.BLOCK.getKey(_dkStP.getBlock()).toString()));
            if (_dkAirP) {
              let _specP = _sb_wfDeckBlockForOffset(_ed.lv !== undefined ? _ed.lv : 1, _hwP, _distP, _cb.si);
              _sb_wfSetBlockState50(_lvl, _wxP, _dyP - 1, _wzP, _specP.pref, _specP.fb);
            }
            if (_cb.stepDn && _distP <= _hwP) {
              _mp.set(_wxP, _dyP, _wzP);
              if (_lvl.getBlockState(_mp).isAir()) {
                _sb_wfSetBlockState50(_lvl, _wxP, _dyP, _wzP, "minecraft:deepslate_tile_slab", "minecraft:polished_deepslate_slab");
              }
            }
          }
        }
        // Ensure any tunnel/road sample within +-4 stations of _pt.idx clears hy=0..5 (or 6 if open/portal) across full hw+0.5
        let _sNearLoP = Math.max(0, Number(_pt.idx) - 4);
        let _sNearHiP = Math.min(_ed.samples.length - 1, Number(_pt.idx) + 4);
        let _nearHWLim = _hwP + 0.5;
        let _nearHWLim2 = _nearHWLim * _nearHWLim;
        let _nearScan = Math.ceil(_nearHWLim + 0.5);
        for (let _snP = _sNearLoP; _snP <= _sNearHiP; _snP++) {
          let _smN = _ed.samples[_snP];
          if (!_smN) continue;
          let _sxN = Math.round(Number(_smN.x)), _dyN = Math.round(Number(_smN.y)), _szN = Math.round(Number(_smN.z));
          let _maxHyN = (_smN.tunnel && !_smN.portal) ? 5 : 6;
          let _upperYN = _ctx.hasUpperDeckAbove(_sxN, _dyN, _szN, _ed.key);
          let _prevN = (_snP > 0) ? _ed.samples[_snP - 1] : null;
          let _nextN = (_snP + 1 < _ed.samples.length) ? _ed.samples[_snP + 1] : null;
          let _stepDnN = Boolean((_prevN && Math.round(Number(_prevN.y)) > _dyN) || (_nextN && Math.round(Number(_nextN.y)) > _dyN));
          for (let _oxN = -_nearScan; _oxN <= _nearScan; _oxN++) {
            for (let _ozN = -_nearScan; _ozN <= _nearScan; _ozN++) {
              let _wxN = _sxN + _oxN, _wzN = _szN + _ozN;
              let _d2N = (_wxN - Number(_smN.x)) * (_wxN - Number(_smN.x)) + (_wzN - Number(_smN.z)) * (_wzN - Number(_smN.z));
              if (_d2N > _nearHWLim2) continue;
              if (!_inChunk(_wxN, _wzN)) {
                _mp.set(_wxN, _dyN, _wzN);
                if (!_lvl.isLoaded(_mp)) continue;
              }
              if (_ctx.isBuildingProtected(_wxN, _wzN)) continue;
              let _winYN = _ctx.nearestRoadDeckY(_wxN, _dyN, _wzN);
              let _topN = (_upperYN < 900) ? Math.min(_dyN + _maxHyN, _upperYN - 3) : (_dyN + _maxHyN);
              let _botN = Math.max(_dyN + (_stepDnN ? 1 : 0), (_winYN > -100000 && Math.abs(_winYN - _dyN) <= 1) ? _winYN : _dyN);
              for (let _ayN = _topN; _ayN >= _botN; _ayN--) {
                _mp.set(_wxN, _ayN, _wzN);
                let _stN = _lvl.getBlockState(_mp);
                if (_stN.isAir()) continue;
                let _idN = String(_n.Reg.BLOCK.getKey(_stN.getBlock()).toString());
                if (_idN === "minecraft:light") continue;
                if (_ayN === _dyN && (_idN === "minecraft:deepslate_tile_slab" || _idN === "minecraft:polished_deepslate_slab")) continue;
                if (_ctx.isOtherRoadBed(_wxN, _ayN, _wzN, _ed.key, 0.78)) continue;
                if (typeof _stN.hasBlockEntity !== "function" || _stN.hasBlockEntity()) {
                  _sb_clearBlockEntityInventory(_lvl, _mp);
                }
                _lvl.setBlock(_mp, _n.AIR, 50);
              }
            }
          }
        }
      }
      // Also protect any OTHER edge carriageway overlapping the stamped 13x9x7 portal template footprint
      let _pBoxMinX = Math.round(_pt.x) - 7, _pBoxMaxX = Math.round(_pt.x) + 7;
      let _pBoxMinZ = Math.round(_pt.z) - 7, _pBoxMaxZ = Math.round(_pt.z) + 7;
      for (let _oxP = _pBoxMinX; _oxP <= _pBoxMaxX; _oxP++) {
        for (let _ozP = _pBoxMinZ; _ozP <= _pBoxMaxZ; _ozP++) {
          if (!_inChunk(_oxP, _ozP)) {
            _mp.set(_oxP, _pt.y, _ozP);
            if (!_lvl.isLoaded(_mp)) continue;
          }
          if (_ctx.isBuildingProtected(_oxP, _ozP)) continue;
          let _othY = -999999;
          let _othKey = null;
          if (_st10 && typeof _st10.queryRoadDeckSample === "function") {
            try {
              let _qhO = _st10.queryRoadDeckSample(_oxP, _ozP);
              let _qvO = _qhO ? (typeof _qhO.valid === "function" ? _qhO.valid() : Boolean(_qhO.valid)) : false;
              let _qKeyO = _qvO ? String(typeof _qhO.segKey === "function" ? _qhO.segKey() : _qhO.segKey) : "";
              if (_qvO && _qKeyO && _qKeyO !== _ed.key) {
                let _qyO = Number(typeof _qhO.y === "function" ? _qhO.y() : _qhO.y);
                if (_qyO > -100000 && isFinite(_qyO) && Math.abs(_qyO - _pt.y) <= 6) { _othY = Math.round(_qyO); _othKey = _qKeyO; }
              }
            } catch (_eQo) {}
          } else {
            let _qhOJ = _ctx.nearestRoadDeckSample(_oxP, _ozP);
            if (_qhOJ.valid && _qhOJ.segKey && _qhOJ.segKey !== _ed.key && _qhOJ.y > -100000 && isFinite(_qhOJ.y) && Math.abs(_qhOJ.y - _pt.y) <= 6) {
              _othY = Math.round(_qhOJ.y);
              _othKey = _qhOJ.segKey;
            }
          }
          if (_othY <= -100000) {
            let _othSmp = _ctx.nearestOtherRoadDeckSample(_oxP, _pt.y, _ozP, _ed.key, 6);
            _othY = _othSmp.y;
            _othKey = _othSmp.key;
          }
          if (_othY <= -100000) continue;
          if (!_ctx.isNearOtherRoadDeck(_oxP, _othY, _ozP, _ed.key, 0.85) && !_ctx.isInOtherRoadClearance(_oxP, _othY, _ozP, _ed.key)) continue;
          let _othUpper = _ctx.hasUpperDeckAbove(_oxP, _othY, _ozP, null);
          let _othTop = (_othUpper < 900) ? Math.min(_othY + 5, _othUpper - 3) : (_othY + 5);
          let _winSmpO = _ctx.nearestRoadDeckY(_oxP, _othY, _ozP);
          for (let _ayO = _othTop; _ayO >= _othY; _ayO--) {
            _mp.set(_oxP, _ayO, _ozP);
            let _stO = _lvl.getBlockState(_mp);
            if (_stO.isAir()) continue;
            let _idO = String(_n.Reg.BLOCK.getKey(_stO.getBlock()).toString());
            if (_idO === "minecraft:light") continue;
            if (_ayO === _othY && (_idO === "minecraft:deepslate_tile_slab" || _idO === "minecraft:polished_deepslate_slab")) continue;
            if (_ayO !== _othY && _ctx.isOtherRoadBed(_oxP, _ayO, _ozP, null, 0.78)) continue;
            if (_ayO === _othY && _ctx.isOtherRoadBed(_oxP, _ayO, _ozP, _othKey, 0.25)) continue;
            if (typeof _stO.hasBlockEntity !== "function" || _stO.hasBlockEntity()) {
              _sb_clearBlockEntityInventory(_lvl, _mp);
            }
            _lvl.setBlock(_mp, _n.AIR, 50);
          }
          if (_winSmpO === _othY && _ctx.isNearOtherRoadDeck(_oxP, _othY, _ozP, _ed.key, 0.78) && !_ctx.isInAnyRoundaboutBunker(_oxP, _ozP, _othY - 1) && !_ctx.isInOtherEnvelope(_oxP, _othY - 1, _ozP, _othKey) && !_ctx.isInOtherRoadClearance(_oxP, _othY - 1, _ozP, _othKey) && !_ctx.isInAnyRoadClearance(_oxP, _othY - 1, _ozP, _othKey) && !_ctx.isInAnyTunnelInterior(_oxP, _othY - 1, _ozP, _othKey, undefined, 4)) {
            _mp.set(_oxP, _othY - 1, _ozP);
            let _dkStO = _lvl.getBlockState(_mp);
            if (_dkStO.isAir() || _sb_isReplaceable(String(_n.Reg.BLOCK.getKey(_dkStO.getBlock()).toString()))) {
              _sb_wfSetBlockState50(_lvl, _oxP, _othY - 1, _ozP, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
            }
          }
        }
      }
    }
  } else if (_passNum === 11) {
    // Pass 11: Bridge piers (strictly avoiding lower Lv3 envelopes!) + guardrails + deduplicated sea rescue ladders + roundabout bunkers
    let _ladderCols = {};
    let _ladderJobs = [];
    let _pierBrickSt = _sb_wfGetCachedBlockState("minecraft:deepslate_bricks", "minecraft:polished_deepslate", null);
    let _pierSteelSt = _sb_wfGetCachedBlockState("superbwarfare:steel_block", "minecraft:deepslate_bricks", null);
    let _pierPolSt = _sb_wfGetCachedBlockState("minecraft:polished_deepslate", "minecraft:deepslate_bricks", null);

    for (let _ii = 0; _ii < _items.length; _ii++) {
      let _it = _items[_ii];
      let _sm = _it.sm;
      if (!Boolean(_sm.bridge) || !Boolean(_sm.over_water)) continue;
      let _s = _it.s;
      if ((_s % 24 === 0) && _s > 4 && _s < (_it.len - 4)) {
        let _dy = Math.round(Number(_sm.y));
        let _nx = Number(_sm.nx || 0), _nz = (_sm.nz !== undefined ? Number(_sm.nz) : (_sm.nx === undefined ? 1 : 0));
        let _hw = _it.hw;
        let _curbOff = _hw + 1.25;
        for (let _side = -1; _side <= 1; _side += 2) {
          let _vxL = _nx * _side, _vzL = _nz * _side;
          let _gx = Math.round(Number(_sm.x) + _vxL * _curbOff);
          let _gz = Math.round(Number(_sm.z) + _vzL * _curbOff);
          if (Math.hypot(_gx - Number(_sm.x), _gz - Number(_sm.z)) <= _hw + 0.85) {
            if (Math.abs(_vxL) >= Math.abs(_vzL)) _gx += (_vxL >= 0 ? 1 : -1);
            else _gz += (_vzL >= 0 ? 1 : -1);
          }
          let _dxL = 0, _dzL = 0, _ladFace = "north";
          if (Math.abs(_vxL) >= Math.abs(_vzL)) {
            _dxL = (_vxL >= 0) ? 1 : -1;
            _ladFace = (_dxL > 0) ? "east" : "west";
          } else {
            _dzL = (_vzL >= 0) ? 1 : -1;
            _ladFace = (_dzL > 0) ? "south" : "north";
          }
          let _lx = _gx + _dxL, _lz = _gz + _dzL;
          _ladderCols[_gx + "," + _gz] = true;
          _ladderCols[_lx + "," + _lz] = true;
          _ladderJobs.push({ gx: _gx, gz: _gz, lx: _lx, lz: _lz, dxL: _dxL, dzL: _dzL, dy: _dy, face: _ladFace, waterTop: Number(_sm.water_top || 63), edKey: _it.edge.key });
        }
      }
    }

    for (let _ii = 0; _ii < _items.length; _ii++) {
      let _it = _items[_ii];
      let _sm = _it.sm;
      let _ed = _it.edge;
      let _s = _it.s;
      let _hw = _it.hw;
      let _dy = Math.round(Number(_sm.y));
      let _nx = Number(_sm.nx || 0), _nz = (_sm.nz !== undefined ? Number(_sm.nz) : (_sm.nx === undefined ? 1 : 0));
      let _isBr = Boolean(_sm.bridge);
      if (!_isBr) continue;

      for (let _side = -1; _side <= 1; _side += 2) {
        let _vxG = _nx * _side, _vzG = _nz * _side;
        let _gx = Math.round(Number(_sm.x) + _vxG * (_hw + 1.25));
        let _gz = Math.round(Number(_sm.z) + _vzG * (_hw + 1.25));
        if (Math.hypot(_gx - Number(_sm.x), _gz - Number(_sm.z)) <= _hw + 0.85) {
          if (Math.abs(_vxG) >= Math.abs(_vzG)) _gx += (_vxG >= 0 ? 1 : -1);
          else _gz += (_vzG >= 0 ? 1 : -1);
        }
        let _qyG = _qyOtherBlock(_gx, _gz, _ed.key, _dy);
        let _gInQ = (_qyG > -100000 && ((_dy >= _qyG && _dy <= _qyG + 6) || ((_dy - 1) >= _qyG && (_dy - 1) <= _qyG + 6)));
        let _gBaseClear = _inChunk(_gx, _gz) && !_ctx.isBuildingProtected(_gx, _gz) && !_ctx.isInOutpostGateApron(_gx, _gz, _dy);
        if (_gBaseClear && !_gInQ && !_ctx.isInAnyTunnelInterior(_gx, _dy, _gz, _ed.key, _s) && !_ctx.isInAnyRoadClearance(_gx, _dy, _gz, _ed.key, _s) && !_ctx.isInOtherRoadClearance(_gx, _dy, _gz, _ed.key) && !_ctx.isNearAnyRoadDeck(_gx, _dy, _gz, 0.85)) {
          if (!_ctx.isInAnyTunnelInterior(_gx, _dy - 1, _gz, _ed.key, _s) && !_ctx.isInAnyRoadClearance(_gx, _dy - 1, _gz, _ed.key, _s) && !_ctx.isInOtherRoadClearance(_gx, _dy - 1, _gz, _ed.key) && !_ctx.isNearAnyRoadDeck(_gx, _dy - 1, _gz, 0.85)) {
            _sb_wfSetBlockState50(_lvl, _gx, _dy - 1, _gz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
          }
          let _gSubInQ = (_qyG > -100000 && (_dy - 2) >= _qyG && (_dy - 2) <= _qyG + 6);
          if (!_gSubInQ && !_ctx.isInAnyTunnelInterior(_gx, _dy - 2, _gz, _ed.key, _s) && !_ctx.isInAnyRoadClearance(_gx, _dy - 2, _gz, _ed.key, _s) && !_ctx.isInOtherRoadClearance(_gx, _dy - 2, _gz, _ed.key) && !_ctx.isNearAnyRoadDeck(_gx, _dy - 2, _gz, 0.85)) {
            _sb_wfSetBlockState50(_lvl, _gx, _dy - 2, _gz, "superbwarfare:steel_block", "minecraft:deepslate_bricks");
          }
          if (!_ladderCols[_gx + "," + _gz] && !_ctx.isInOutpostGateApron(_gx, _gz, _dy)) {
            _sb_wfSetBlockState50(_lvl, _gx, _dy, _gz, "minecraft:deepslate_brick_wall", "minecraft:polished_deepslate");
          }
        }

        // Bridge piers every 8m descending cleanly without piercing any lower-layer Lv3 envelope
        if ((_s % 8 === 0) && _inChunk(_gx, _gz) && !_ctx.isBuildingProtected(_gx, _gz)) {
          let _solid = 0;
          let _qyPier = _qyBlock(_gx, _gz);
          for (let _py = _dy - 2; _py >= -56; _py--) {
            if ((_qyPier > -100000 && _py >= _qyPier - 1 && _py <= _qyPier + 6) || _ctx.isInOtherRoadClearance(_gx, _py, _gz, _ed.key) || _ctx.isInOtherEnvelope(_gx, _py, _gz, _ed.key) || _ctx.isNearOtherRoadDeck(_gx, _py, _gz, _ed.key, 1.05) || _ctx.isInAnyTunnelInterior(_gx, _py, _gz, _ed.key, _s) || _ctx.isInAnyRoadClearance(_gx, _py, _gz, _ed.key, _s)) {
              break;
            }
            _mp.set(_gx, _py, _gz);
            let _stB = _lvl.getBlockState(_mp);
            let _isAirB = _stB.isAir();
            let _canFill = _isAirB;
            if (!_canFill) {
              let _bid = String(_n.Reg.BLOCK.getKey(_stB.getBlock()).toString());
              _canFill = _sb_isReplaceable(_bid) || _sb_isWaterLikeId(_bid);
            }
            if (_canFill) {
              _solid = 0;
              let _pSt = ((_dy - _py) >= 12) ? _pierBrickSt : ((_py % 3 === 0) ? _pierSteelSt : _pierPolSt);
              if (_pSt) {
                if (!_isAirB && (typeof _stB.hasBlockEntity !== "function" || _stB.hasBlockEntity())) {
                  _sb_clearBlockEntityInventory(_lvl, _mp);
                }
                _lvl.setBlock(_mp, _pSt, 50);
              } else {
                let _pBlk = ((_dy - _py) >= 12) ? "minecraft:deepslate_bricks" : ((_py % 3 === 0) ? "superbwarfare:steel_block" : "minecraft:polished_deepslate");
                _sb_wfSetBlockState50(_lvl, _gx, _py, _gz, _pBlk, "minecraft:deepslate_bricks");
              }
            } else {
              _solid++;
              if (_solid >= 2 && (_dy - _py) >= 3) break;
            }
          }
        }
      }
    }

    // Roundabout bunkers + offshore steel transfer platforms FIRST (so _ladderJobs run AFTER roundabouts and never get capped by offshore plating!)
    let _rbs = _bucket.rbs || [];
    for (let _ri = 0; _ri < _rbs.length; _ri++) {
      let _rb = _rbs[_ri];
      let _rx = Math.round(_rb.x), _ry = Math.round(_rb.y), _rz = Math.round(_rb.z);
      if (_ctx.isInExclusionKeepOut(_rx, _rz)) continue;
      let _rad = Math.max(15, Math.round(_rb.radius || 17));
      for (let _dx = -_rad; _dx <= _rad; _dx++) {
        for (let _dz = -_rad; _dz <= _rad; _dz++) {
          let _d = Math.hypot(_dx, _dz);
          if (_d > _rad) continue;
          let _wx = _rx + _dx, _wz = _rz + _dz;
          if (!_inChunk(_wx, _wz) || _ctx.isBuildingProtected(_wx, _wz)) continue;
          if (_d > 7.2 && !_ctx.isInAnyRoundaboutBunker(_wx, _wz)) {
            if (_rb.offshore && !_ctx.isInAnyRoadClearance(_wx, _ry - 2, _wz, null)) {
              _sb_wfSetBlockState50(_lvl, _wx, _ry - 2, _wz, (_d >= _rad - 1.5) ? "superbwarfare:steel_block" : "oritech:iron_plating_block", "minecraft:deepslate_bricks");
            }
            if (!_ctx.isInAnyRoadClearance(_wx, _ry - 1, _wz, null)) {
              _sb_wfSetBlockState50(_lvl, _wx, _ry - 1, _wz, (_d >= _rad - 1.5) ? "factory_blocks:hazard" : "minecraft:gray_concrete", "minecraft:polished_deepslate");
            }
            for (let _ay = _ry; _ay <= _ry + 6; _ay++) {
              if (!_ctx.isOtherRoadBed(_wx, _ay, _wz, null, 0.78)) {
                _sb_wfSetBlockState50(_lvl, _wx, _ay, _wz, "minecraft:air", "minecraft:air");
              }
            }
          }
        }
      }
      if (_rb.offshore) {
        let _pierPts = [[-10, -10], [10, -10], [-10, 10], [10, 10]];
        for (let _pi = 0; _pi < _pierPts.length; _pi++) {
          let _px = _rx + _pierPts[_pi][0], _pz = _rz + _pierPts[_pi][1];
          if (!_inChunk(_px, _pz)) continue;
          for (let _py = _ry - 3; _py >= 30; _py--) {
            _mp.set(_px, _py, _pz);
            let _stP = _lvl.getBlockState(_mp);
            let _bid = _stP.isAir() ? "minecraft:air" : String(_n.Reg.BLOCK.getKey(_stP.getBlock()).toString());
            if (_bid !== "minecraft:air" && !_sb_isWaterLikeId(_bid) && !_sb_isReplaceable(_bid)) break;
            _sb_wfSetBlockState50(_lvl, _px, _py, _pz, "superbwarfare:steel_block", "minecraft:deepslate_bricks");
          }
        }
      }
      if (_inChunk(_rx, _rz) && typeof _sb_placeArchTemplate === "function") {
        _sb_placeArchTemplate(_srv, _lvl, _srv ? _srv.persistentData : null, "parts/road_roundabout_bunker", _rx - 5, _ry - 1, _rz - 5, "none", _rb.id, false);
      }
    }

    // Place deduplicated Sea-Bridge Rescue Ladders AFTER guardrails, turnouts & roundabouts so ladder exits stay unboxed & un-capped!
    for (let _li = 0; _li < _ladderJobs.length; _li++) {
      let _lj = _ladderJobs[_li];
      let _gx = _lj.gx, _gz = _lj.gz, _lx = _lj.lx, _lz = _lj.lz, _dy = _lj.dy;
      if (_ctx.hasBridgeOrDeckOver(_lx, _dy, _lz) || _ctx.hasBridgeOrDeckOver(_gx, _dy, _gz)) continue;
      let _blockedByRb = false;
      for (let _rbiL = 0; _rbiL < _rbs.length; _rbiL++) {
        let _rbL = _rbs[_rbiL];
        let _radL = Math.max(15, Math.round(_rbL.radius || 17)) + 1;
        if (Math.round(_rbL.y) >= _dy && (Math.hypot(_lx - _rbL.x, _lz - _rbL.z) <= _radL || Math.hypot(_gx - _rbL.x, _gz - _rbL.z) <= _radL)) {
          _blockedByRb = true;
          break;
        }
      }
      if (_blockedByRb) continue;
      if (_inChunk(_gx, _gz) && !_ctx.isBuildingProtected(_gx, _gz) && !_ctx.isInOtherRoadClearance(_gx, _dy, _gz, _lj.edKey)) {
        _sb_wfSetBlockState50(_lvl, _gx, _dy, _gz, "minecraft:air", "minecraft:air");
        _sb_wfSetBlockState50(_lvl, _gx, _dy + 1, _gz, "minecraft:air", "minecraft:air");
      }
      let _ladBot = Math.max(40, _lj.waterTop - 1);
      if (_ladBot < _dy - 1 && !_ctx.isInOtherRoadClearance(_lx, _dy - 1, _lz, _lj.edKey)) {
        if (_inChunk(_lx, _lz)) {
          for (let _ay = _dy; _ay <= _dy + 4; _ay++) {
            if (_ctx.isOtherRoadBed(_lx, _ay, _lz, null, 0.78)) break;
            _sb_wfSetBlockState50(_lvl, _lx, _ay, _lz, "minecraft:air", "minecraft:air");
          }
          // Clear any adjacent turnout/curb solid block on the outer 3 sides of the ladder top so it is never boxed in
          let _outDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (let _odi = 0; _odi < _outDirs.length; _odi++) {
            let _ox = _lx + _outDirs[_odi][0], _oz = _lz + _outDirs[_odi][1];
            if (_ox === _gx && _oz === _gz) continue;
            if (!_inChunk(_ox, _oz) || _ctx.isInAnyRoadClearance(_ox, _dy, _oz) || _ctx.isNearAnyRoadDeck(_ox, _dy - 1, _oz, 1.05) || _ctx.isNearAnyRoadDeck(_ox, _dy, _oz, 1.05)) continue;
            _mp.set(_ox, _dy - 1, _oz);
            let _stOx = _lvl.getBlockState(_mp);
            let _oBid = _stOx.isAir() ? "minecraft:air" : String(_n.Reg.BLOCK.getKey(_stOx.getBlock()).toString());
            if (_oBid === "minecraft:polished_deepslate" || _oBid === "minecraft:deepslate_bricks" || _oBid === "minecraft:deepslate_brick_wall") {
              _sb_wfSetBlockState50(_lvl, _ox, _dy - 1, _oz, "minecraft:air", "minecraft:air");
            }
          }
        }
        for (let _ly = _ladBot; _ly <= _dy - 1; _ly++) {
          if (_ctx.isInOtherRoadClearance(_gx, _ly, _gz, _lj.edKey) || _ctx.isInOtherRoadClearance(_lx, _ly, _lz, _lj.edKey) || _ctx.isNearOtherRoadDeck(_gx, _ly, _gz, _lj.edKey, 1.05) || _ctx.isNearOtherRoadDeck(_lx, _ly, _lz, _lj.edKey, 1.05) || _ctx.isInAnyTunnelInterior(_gx, _ly, _gz, _lj.edKey)) break;
          if (_inChunk(_gx, _gz)) {
            _sb_wfSetBlockState50(_lvl, _gx, _ly, _gz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
          }
          if (_inChunk(_lx, _lz)) {
            _sb_wfSetBlockState50(_lvl, _lx, _ly, _lz, "minecraft:ladder", "minecraft:ladder", { facing: _lj.face });
          }
        }
      }
    }
  } else if (_passNum === 12) {
    // Pass 12: Highway streetlamps (Lv2/Lv3 every 10m) + ALL-TIER (Lv0..Lv3) tunnel interior lighting >= 8 (every <= 6m)
    let _ladderCols12 = {};
    for (let _ii = 0; _ii < _items.length; _ii++) {
      let _it = _items[_ii], _sm = _it.sm;
      if (Boolean(_sm.bridge) && Boolean(_sm.over_water) && (_it.s % 24 === 0) && _it.s > 4 && _it.s < (_it.len - 4)) {
        let _nx = Number(_sm.nx || 0), _nz = (_sm.nz !== undefined ? Number(_sm.nz) : (_sm.nx === undefined ? 1 : 0));
        let _curbOff12 = _it.hw + 1.25;
        for (let _side = -1; _side <= 1; _side += 2) {
          let _vx12 = _nx * _side, _vz12 = _nz * _side;
          let _gx = Math.round(Number(_sm.x) + _vx12 * _curbOff12);
          let _gz = Math.round(Number(_sm.z) + _vz12 * _curbOff12);
          if (Math.hypot(_gx - Number(_sm.x), _gz - Number(_sm.z)) <= _it.hw + 0.85) {
            if (Math.abs(_vx12) >= Math.abs(_vz12)) _gx += (_vx12 >= 0 ? 1 : -1);
            else _gz += (_vz12 >= 0 ? 1 : -1);
          }
          let _dxL12 = 0, _dzL12 = 0;
          if (Math.abs(_vx12) >= Math.abs(_vz12)) _dxL12 = (_vx12 >= 0) ? 1 : -1;
          else _dzL12 = (_vz12 >= 0) ? 1 : -1;
          let _lx12 = _gx + _dxL12, _lz12 = _gz + _dzL12;
          _ladderCols12[_gx + "," + _gz] = true;
          _ladderCols12[_lx12 + "," + _lz12] = true;
        }
      }
    }
    for (let _ii = 0; _ii < _items.length; _ii++) {
      let _it = _items[_ii];
      let _sm = _it.sm;
      let _ed = _it.edge;
      let _s = _it.s;
      let _lv = _it.lv;
      let _hw = _it.hw;
      let _dy = Math.round(Number(_sm.y));
      let _nx = Number(_sm.nx || 0), _nz = (_sm.nz !== undefined ? Number(_sm.nz) : (_sm.nx === undefined ? 1 : 0));
      let _isTun = Boolean(_sm.tunnel);
      let _isPort = Boolean(_sm.portal);
      let _isBr = Boolean(_sm.bridge);

      if (_isTun || _isPort) {
        let _cxL = Math.round(Number(_sm.x)), _czL = Math.round(Number(_sm.z));
        let _qy12 = -999999;
        if (_stPass && typeof _stPass.queryRoadDeckSample === "function") {
          try {
            let _qh12 = _stPass.queryRoadDeckSample(_cxL, _czL);
            let _qv12 = _qh12 ? (typeof _qh12.valid === "function" ? _qh12.valid() : Boolean(_qh12.valid)) : false;
            let _qk12 = _qv12 ? String(typeof _qh12.segKey === "function" ? _qh12.segKey() : _qh12.segKey) : "";
            if (_qv12 && _qk12 === _ed.key) _qy12 = Number(typeof _qh12.y === "function" ? _qh12.y() : _qh12.y);
          } catch (_eQ12) {}
        } else {
          let _qh12J = _ctx.nearestRoadDeckSample(_cxL, _czL);
          if (_qh12J.valid && _qh12J.segKey === _ed.key) _qy12 = _qh12J.y;
        }
        if (_qy12 <= -100000) _qy12 = _ctx.nearestRoadDeckYForEdge(_cxL, _dy, _czL, _ed.key);
        if (_qy12 > -100000 && isFinite(_qy12) && Math.abs(_qy12 - _dy) <= 3) _dy = Math.round(_qy12);
        // ALL-TIER (Lv0..Lv3) tunnel interior lighting >= 9 everywhere (even on 1:3 & 1:2 slopes!):
        // Visible ceiling lamps at dy+6 when air below is open; invisible light block at dy+5 when dy+6 is occluded by slope/roof; outer wall lamps at dist=4.8..5.0, dy+2
        let _prevSm12 = (_s > 0) ? _ed.samples[_s - 1] : null;
        let _nextSm12 = (_s + 1 < _it.len) ? _ed.samples[_s + 1] : null;
        let _isTunEdge = (_prevSm12 && !_prevSm12.tunnel) || (_nextSm12 && !_nextSm12.tunnel);
        let _isSlopedTun = false;
        for (let _ks = Math.max(0, _s - 4); _ks <= Math.min(_it.len - 1, _s + 4); _ks++) {
          if (_ed.samples[_ks] && Math.round(Number(_ed.samples[_ks].y)) !== _dy) { _isSlopedTun = true; break; }
        }
        let _stepDn12 = Boolean((_prevSm12 && Math.round(Number(_prevSm12.y)) > _dy) || (_nextSm12 && Math.round(Number(_nextSm12.y)) > _dy));
        let _nearNonTun12 = _isPort || _isTunEdge || _isSlopedTun || _stepDn12;
        if (!_nearNonTun12) {
          for (let _ks12 = Math.max(0, _s - 3); _ks12 <= Math.min(_it.len - 1, _s + 3); _ks12++) {
            if (_ed.samples[_ks12] && !_ed.samples[_ks12].tunnel) { _nearNonTun12 = true; break; }
          }
        }
        let _placeTunCeil = function (_lx, _lz) {
          if (!_inChunk(_lx, _lz)) return;
          let _ly6 = _dy + 6;
          let _canPlace6 = !_nearNonTun12 && !_ctx.isInAnyTunnelInterior(_lx, _ly6, _lz) && !_ctx.isNearAnyRoadDeck(_lx, _ly6, _lz, 1.1) && !_ctx.isInAnyRoadClearance(_lx, _ly6, _lz, null, -999) && !_ctx.isInOtherRoadClearance(_lx, _ly6, _lz, _ed.key) && !_ctx.isInAnyRoundaboutBunker(_lx, _lz, _ly6);
          if (_canPlace6) {
            _mp.set(_lx, _ly6 - 1, _lz);
            let _belowSt = _lvl.getBlockState(_mp);
            let _belowId = String(_n.Reg.BLOCK.getKey(_belowSt.getBlock()).toString());
            if (_belowSt.isAir() || _belowId === "minecraft:air" || _belowId === "minecraft:light") {
              _sb_wfSetBlockState50(_lvl, _lx, _ly6 + 1, _lz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
              _sb_wfSetBlockState50(_lvl, _lx, _ly6, _lz, "mcwlights:square_wall_lamp", "minecraft:sea_lantern");
              return;
            }
          }
          // Fallback on sloped tunnels or occluded arches: place vanilla invisible light block at dy+5 ONLY if currently air (zero collision, zero headroom obstruction)
          let _ly5 = _dy + 5;
          _mp.set(_lx, _ly5, _lz);
          let _st5 = _lvl.getBlockState(_mp);
          let _id5 = String(_n.Reg.BLOCK.getKey(_st5.getBlock()).toString());
          if (_st5.isAir() || _id5 === "minecraft:air") {
            _sb_wfSetBlockState50(_lvl, _lx, _ly5, _lz, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
          }
        };
        _placeTunCeil(_cxL, _czL);
        if (_inChunk(_cxL, _czL)) {
          _mp.set(_cxL, _dy + 4, _czL);
          let _stC4 = _lvl.getBlockState(_mp);
          if (_stC4.isAir()) {
            _sb_wfSetBlockState50(_lvl, _cxL, _dy + 4, _czL, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
          }
          _mp.set(_cxL, _dy + 2, _czL);
          let _stC2 = _lvl.getBlockState(_mp);
          if (_stC2.isAir()) {
            _sb_wfSetBlockState50(_lvl, _cxL, _dy + 2, _czL, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
          }
        }
        for (let _side = -1; _side <= 1; _side += 2) {
          let _axL = Math.round(Number(_sm.x) + _nx * _side * 2.0);
          let _azL = Math.round(Number(_sm.z) + _nz * _side * 2.0);
          _placeTunCeil(_axL, _azL);
          if (_inChunk(_axL, _azL)) {
            _mp.set(_axL, _dy + 2, _azL);
            if (_lvl.getBlockState(_mp).isAir()) {
              _sb_wfSetBlockState50(_lvl, _axL, _dy + 2, _azL, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
            }
            _mp.set(_axL, _dy + 4, _azL);
            if (_lvl.getBlockState(_mp).isAir()) {
              _sb_wfSetBlockState50(_lvl, _axL, _dy + 4, _azL, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
            }
          }
          // Place invisible light at +-3.0 (dy+2 & dy+4) and +-3.5 on wide/sloped/portal tunnels when AIR so corners always stay >= 8
          let _lx3 = Math.round(Number(_sm.x) + _nx * _side * 3.0);
          let _lz3 = Math.round(Number(_sm.z) + _nz * _side * 3.0);
          if (_inChunk(_lx3, _lz3)) {
            _mp.set(_lx3, _dy + 4, _lz3);
            if (_lvl.getBlockState(_mp).isAir()) {
              _sb_wfSetBlockState50(_lvl, _lx3, _dy + 4, _lz3, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
            }
            _mp.set(_lx3, _dy + 2, _lz3);
            if (_lvl.getBlockState(_mp).isAir() && !_ctx.isInAnyRoundaboutBunker(_lx3, _lz3, _dy + 2)) {
              _sb_wfSetBlockState50(_lvl, _lx3, _dy + 2, _lz3, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
            }
          }
          if (_hw >= 3 || _isSlopedTun || _isPort) {
            let _lx35 = Math.round(Number(_sm.x) + _nx * _side * 3.5);
            let _lz35 = Math.round(Number(_sm.z) + _nz * _side * 3.5);
            if (_inChunk(_lx35, _lz35)) {
              _mp.set(_lx35, _dy + 2, _lz35);
              if (_lvl.getBlockState(_mp).isAir() && !_ctx.isInAnyRoundaboutBunker(_lx35, _lz35, _dy + 2)) {
                _sb_wfSetBlockState50(_lvl, _lx35, _dy + 2, _lz35, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
              }
              _mp.set(_lx35, _dy + 4, _lz35);
              if (_lvl.getBlockState(_mp).isAir() && !_ctx.isInAnyRoundaboutBunker(_lx35, _lz35, _dy + 4)) {
                _sb_wfSetBlockState50(_lvl, _lx35, _dy + 4, _lz35, "minecraft:light", "minecraft:air", { level: "15", waterlogged: "false" });
              }
            }
          }
          if ((_s % 2 === 0) || _isPort || _isTunEdge || _isSlopedTun) {
            let _vxW = _nx * _side, _vzW = _nz * _side;
            let _wxL = Math.round(Number(_sm.x) + _vxW * 5.1);
            let _wzL = Math.round(Number(_sm.z) + _vzW * 5.1);
            if (Math.hypot(_wxL - Number(_sm.x), _wzL - Number(_sm.z)) <= 4.85) {
              if (Math.abs(_vxW) >= Math.abs(_vzW)) _wxL += (_vxW >= 0 ? 1 : -1);
              else _wzL += (_vzW >= 0 ? 1 : -1);
            }
            // Ensure wall lamp is exposed to tunnel interior air (never buried with airN === 0)
            let _hasAirNb = false;
            let _nbOffs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (let _ni = 0; _ni < 4; _ni++) {
              _mp.set(_wxL + _nbOffs[_ni][0], _dy + 2, _wzL + _nbOffs[_ni][1]);
              let _nbSt = _lvl.getBlockState(_mp);
              let _nbId = _nbSt.isAir() ? "minecraft:air" : String(_n.Reg.BLOCK.getKey(_nbSt.getBlock()).toString());
              if (_nbSt.isAir() || _nbId === "minecraft:light") { _hasAirNb = true; break; }
            }
            if (!_hasAirNb) {
              let _inX = Math.round(_wxL - _vxW), _inZ = Math.round(_wzL - _vzW);
              if (Math.hypot(_inX - Number(_sm.x), _inZ - Number(_sm.z)) > 4.35 && !_ctx.isInAnyTunnelInterior(_inX, _dy + 2, _inZ) && !_ctx.isInAnyRoadClearance(_inX, _dy + 2, _inZ, null, -999) && !_ctx.isInOtherRoadClearance(_inX, _dy + 2, _inZ, _ed.key)) {
                _wxL = _inX; _wzL = _inZ;
              }
            }
            if (_inChunk(_wxL, _wzL) && !_ctx.isInAnyRoundaboutBunker(_wxL, _wzL, _dy + 2) && !_ctx.isInAnyTunnelInterior(_wxL, _dy + 2, _wzL) && !_ctx.isInAnyRoadClearance(_wxL, _dy + 2, _wzL, null, -999) && !_ctx.isInOtherRoadClearance(_wxL, _dy + 2, _wzL, _ed.key)) {
              _sb_wfSetBlockState50(_lvl, _wxL, _dy + 2, _wzL, "mcwlights:square_wall_lamp", "minecraft:sea_lantern");
            }
          }
        }
      } else if (_lv >= 2 && (_s % 10 === 0)) {
        // Lv2/Lv3 highway streetlamps every 10m OUTSIDE curb (_hw + 1.2), guarded across ALL edges (never inside curved lanes!)
        if (_isBr && (_s % 24 === 0)) continue;
        for (let _side = -1; _side <= 1; _side += 2) {
          let _vxS = _nx * _side, _vzS = _nz * _side;
          let _lx = Math.round(Number(_sm.x) + _vxS * (_hw + 1.4));
          let _lz = Math.round(Number(_sm.z) + _vzS * (_hw + 1.4));
          if (Math.hypot(_lx - Number(_sm.x), _lz - Number(_sm.z)) <= _hw + 0.85) {
            if (Math.abs(_vxS) >= Math.abs(_vzS)) _lx += (_vxS >= 0 ? 1 : -1);
            else _lz += (_vzS >= 0 ? 1 : -1);
          }
          if (_ladderCols12[_lx + "," + _lz]) continue;
          if (!_inChunk(_lx, _lz) || _ctx.isBuildingProtected(_lx, _lz) || _ctx.isInAnyRoundaboutBunker(_lx, _lz) || _ctx.isInOutpostGateApron(_lx, _lz, _dy)) continue;
          if (_ctx.isInAnyTunnelInterior(_lx, _dy, _lz) || _ctx.isInAnyTunnelInterior(_lx, _dy + 1, _lz) || _ctx.isInAnyTunnelInterior(_lx, _dy + 2, _lz)) continue;
          if (_ctx.isNearAnyRoadDeck(_lx, _dy, _lz, 0.85) || _ctx.isNearAnyRoadDeck(_lx, _dy + 1, _lz, 0.85) || _ctx.isNearAnyRoadDeck(_lx, _dy + 2, _lz, 0.85)) continue;
          if (_ctx.isNearOtherRoadDeck(_lx, _dy, _lz, _ed.key, 1.05) || _ctx.isNearOtherRoadDeck(_lx, _dy + 1, _lz, _ed.key, 1.05) || _ctx.isNearOtherRoadDeck(_lx, _dy + 2, _lz, _ed.key, 1.05)) continue;
          if (_ctx.isOtherRoadBed(_lx, _dy, _lz, _ed.key, 1.05) || _ctx.isOtherRoadBed(_lx, _dy + 1, _lz, _ed.key, 1.05) || _ctx.isOtherRoadBed(_lx, _dy + 2, _lz, _ed.key, 1.05)) continue;
          let _qyLamp = _qyOtherBlock(_lx, _lz, _ed.key, _dy);
          if (_qyLamp > -100000 && (_dy + 2) >= (_qyLamp - 1) && _dy <= (_qyLamp + 6)) continue;
          _sb_wfSetBlockState50(_lvl, _lx, _dy, _lz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
          _sb_wfSetBlockState50(_lvl, _lx, _dy + 1, _lz, "minecraft:polished_deepslate", "minecraft:deepslate_bricks");
          _sb_wfSetBlockState50(_lvl, _lx, _dy + 2, _lz, "mcwlights:square_wall_lamp", "minecraft:sea_lantern");
        }
      }
    }
  } else if (_passNum === 13) {
    // Pass 13: Flat EMPTY defense pads ONLY outside ALL roads' Lv3 clearance envelope (ZERO pre-built dragon teeth/checkpoints!)
    let _placedPads = {};
    let _stampEmptyPad = function (_px, _py, _pz, _selfKey, _halfPad, _isBridgePad) {
      if (_ctx.isInExclusionKeepOut(_px, _pz)) return;
      for (let _dx = -_halfPad; _dx <= _halfPad; _dx++) {
        for (let _dz = -_halfPad; _dz <= _halfPad; _dz++) {
          let _wx = _px + _dx, _wz = _pz + _dz;
          if (!_inChunk(_wx, _wz)) continue;
          if (_ctx.isBuildingProtected(_wx, _wz) || _ctx.isInExclusionKeepOut(_wx, _wz) || _ctx.isInAnyRoundaboutBunker(_wx, _wz) || _ctx.isInOutpostGateApron(_wx, _wz, _py)) continue;
          let _hasLowerRoad = false;
          for (let _ckY = Math.max(-56, _py - 12); _ckY <= _py + 4; _ckY += 3) {
            if (_ctx.isInAnyLv3Envelope(_wx, _ckY, _wz) || _ctx.isInAnyRoadClearance(_wx, _ckY, _wz, null, -999) || _ctx.isInAnyTunnelInterior(_wx, _ckY, _wz)) {
              _hasLowerRoad = true;
              break;
            }
          }
          if (_hasLowerRoad) continue;
          if (_ctx.isInAnyLv3Envelope(_wx, _py, _wz) || _ctx.isInAnyLv3Envelope(_wx, _py - 1, _wz) || _ctx.isInAnyLv3Envelope(_wx, _py + 4, _wz)) continue;
          if (_ctx.isInAnyTunnelInterior(_wx, _py, _wz) || _ctx.isInAnyRoadClearance(_wx, _py, _wz, null, -999) || _ctx.isInAnyRoadClearance(_wx, _py - 1, _wz, null, -999) || _ctx.isNearAnyRoadDeck(_wx, _py - 1, _wz, 1.05)) continue;
          let _qyPad = _qyBlock(_wx, _wz);
          if (_qyPad > -100000 && ((_py >= _qyPad && _py <= _qyPad + 6) || ((_py - 1) >= _qyPad && (_py - 1) <= _qyPad + 6))) continue;
          let _isRim = (Math.abs(_dx) === _halfPad || Math.abs(_dz) === _halfPad);
          _sb_wfSetBlockState50(_lvl, _wx, _py - 1, _wz, _isRim ? "chipped:bolted_gray_concrete" : "minecraft:polished_deepslate", "minecraft:polished_deepslate");
          if (_isBridgePad) {
            _sb_wfSetBlockState50(_lvl, _wx, _py - 2, _wz, "minecraft:deepslate_bricks", "minecraft:polished_deepslate");
          } else {
            _sb_fillFoundationSkirt(_lvl, _wx, _py, _wz, _isRim, 0);
          }
          for (let _ay = _py; _ay <= _py + 4; _ay++) {
            _sb_wfSetBlockState50(_lvl, _wx, _ay, _wz, "minecraft:air", "minecraft:air");
          }
        }
      }
    };
    for (let _ii = 0; _ii < _items.length; _ii++) {
      let _it = _items[_ii];
      let _ed = _it.edge;
      let _sm = _it.sm;
      if (_sm.portal && Array.isArray(_ed.portals)) {
        for (let _pi = 0; _pi < _ed.portals.length; _pi++) {
          let _pt = _ed.portals[_pi];
          if (!_pt) continue;
          let _pk = "port:" + _ed.key + ":" + _pt.idx;
          if (_placedPads[_pk]) continue;
          let _padX = Math.round(_pt.x - _pt.tx * 7 + (-_pt.tz) * 8);
          let _padZ = Math.round(_pt.z - _pt.tz * 7 + (_pt.tx) * 8);
          if (_inChunk(_padX, _padZ) && !_ctx.isInExclusionKeepOut(_padX, _padZ) && !_ctx.isInAnyLv3Envelope(_padX, _pt.y, _padZ)) {
            _placedPads[_pk] = true;
            _stampEmptyPad(_padX, _pt.y, _padZ, _ed.key, 2, false);
          }
        }
      }
      // Long sea-bridge midspans (>= 48m bridge run), offset strictly outside Lv3 envelope (hw + 7) & away from % 24 rescue ladders
      if (_sm.bridge && _sm.over_water && (_it.s === Math.floor(_it.len / 2))) {
        let _brRun = 0;
        for (let _k = 0; _k < _it.len; _k++) {
          if (_ed.samples[_k] && _ed.samples[_k].bridge) _brRun++;
        }
        if (_brRun >= 48) {
          let _padIdx = (_it.s % 24 <= 3 || _it.s % 24 >= 21) ? Math.min(_it.len - 5, _it.s + 6) : _it.s;
          let _padSm = _ed.samples[_padIdx] || _sm;
          let _pkB = "br:" + _ed.key;
          if (!_placedPads[_pkB]) {
            let _padX = Math.round(Number(_padSm.x) + Number(_padSm.nx || 0) * Math.max(8, _it.hw + 5));
            let _padZ = Math.round(Number(_padSm.z) + (_padSm.nz !== undefined ? Number(_padSm.nz) : (_padSm.nx === undefined ? 1 : 0)) * Math.max(8, _it.hw + 5));
            if (_inChunk(_padX, _padZ) && !_ctx.isInExclusionKeepOut(_padX, _padZ) && !_ctx.isInAnyLv3Envelope(_padX, Math.round(Number(_padSm.y)), _padZ)) {
              _placedPads[_pkB] = true;
              _stampEmptyPad(_padX, Math.round(Number(_padSm.y)), _padZ, _ed.key, 2, true);
            }
          }
        }
      }
    }
  }
  return true;
}

function _sb_wfTrimAndRampAllEndpoints(_srv, _lvl, _p, _clearAllIfChanged) {
  if (!_lvl) return { ok: false, changed: false };
  let _st = _sb_wfStore();
  let _topo = _sb_wfGetCachedTopo();
  if (!_topo || !Array.isArray(_topo.edges) || _topo.edges.length === 0) {
    if (_p) _topo = _sb_initWarfrontTopology(_p, _lvl);
  }
  if (!_topo || !Array.isArray(_topo.edges) || _topo.edges.length === 0) return { ok: false, changed: false };
  let _preChanged = false;
  let _touchedKeys = {};
  if (_p && typeof _sb_wfTrimAndRampTopoEndpoint === "function") {
    let _hqWlvPre = Math.max(0, Number(_p.getInt("sb_wall_lv") || 0));
    let _hqWallR = Math.max(
      24,
      Number(_p.getInt("sb_base_outer_r") || 0),
      (typeof _sb_getWallRadius === "function") ? Number(_sb_getWallRadius(_hqWlvPre) || 24) : 24
    );
    let _cxPre = (_topo.hq && _topo.hq.x !== undefined) ? Number(_topo.hq.x) : _p.getInt("sb_core_x");
    let _czPre = (_topo.hq && _topo.hq.z !== undefined) ? Number(_topo.hq.z) : _p.getInt("sb_core_z");
    let _cyPre = (_topo.hq && _topo.hq.y !== undefined) ? Number(_topo.hq.y) : _p.getInt("sb_core_y");
    if (_topo.hq) {
      _topo.hq.wall_lv = Math.max(Number(_topo.hq.wall_lv || 0), _hqWlvPre);
      _topo.hq.resync_radius = Math.max(Number(_topo.hq.resync_radius || 0), _hqWallR);
      if (typeof _sb_getGateSpecs === "function" && _hqWallR > 24) {
        let _gsPre = _sb_getGateSpecs(_cxPre, _cyPre, _czPre, _hqWlvPre, _p);
        if (Array.isArray(_gsPre) && _gsPre.length > 0) _topo.hq.gates = _gsPre;
      }
    }
    let _hqRes = _sb_wfTrimAndRampTopoEndpoint(_topo, _p, "hq", _cxPre, _czPre, _hqWallR + 1.5, _cyPre, null);
    if (_hqRes.changed) {
      _preChanged = true;
      for (let _tk in _hqRes.touchedKeys) _touchedKeys[_tk] = true;
    }
    let _ndsPre = Array.isArray(_topo.nodes) ? _topo.nodes : [];
    for (let _niP = 0; _niP < _ndsPre.length; _niP++) {
      let _ndP = _ndsPre[_niP];
      if (!_ndP) continue;
      if (_p.contains("sb_wf_y_" + _ndP.idx)) {
        _ndP.y = _p.getInt("sb_wf_y_" + _ndP.idx);
      }
      let _opRPre = (typeof _sb_getOutpostFootprintRadius === "function")
        ? _sb_getOutpostFootprintRadius(_p, _ndP, null)
        : ((_ndP.owner === "friendly") ? ((_ndP.main_lv >= 4) ? 33 : ((_ndP.main_lv === 3) ? 28 : ((_ndP.main_lv === 2) ? 22 : 17))) : 17);
      if (_opRPre > 19 || (_p.contains("sb_wf_main_lv_" + _ndP.idx) && _p.getInt("sb_wf_main_lv_" + _ndP.idx) >= 2)) {
        _ndP.resync_radius = Math.max(Number(_ndP.resync_radius || 0), _opRPre);
        let _opRes = _sb_wfTrimAndRampTopoEndpoint(_topo, _p, "op_" + _ndP.idx, Number(_ndP.x), Number(_ndP.z), Math.max(17, _opRPre) + 1.0, Number(_ndP.y), null);
        if (_opRes.changed) {
          _preChanged = true;
          for (let _tkO in _opRes.touchedKeys) _touchedKeys[_tkO] = true;
        }
      }
    }
    if (_preChanged) {
      if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();
      let _curPhaseKeep = Math.max(
        Number(_topo.phase || 0),
        _st ? Number(_st.getPhase() || 0) : 0,
        _p ? Number(_p.getInt("sb_wf_phase") || 0) : 0
      );
      _topo.phase = _curPhaseKeep;
      if (_st) {
        try {
          if (_clearAllIfChanged) {
            _st.clearChunkPassMasks();
          } else {
            for (let _eiT = 0; _eiT < _topo.edges.length; _eiT++) {
              let _edT = _topo.edges[_eiT];
              if (!_edT || !_touchedKeys[_edT.key] || !Array.isArray(_edT.samples)) continue;
              for (let _siT = 0; _siT < _edT.samples.length; _siT += 4) {
                let _smT = _edT.samples[_siT];
                let _cxT = Math.round(Number(_smT.x)) >> 4;
                let _czT = Math.round(Number(_smT.z)) >> 4;
                for (let _oxT = -1; _oxT <= 1; _oxT++) {
                  for (let _ozT = -1; _ozT <= 1; _ozT++) {
                    if (Number(_st.getChunkPassMask(_cxT + _oxT, _czT + _ozT) || 0) !== 0) {
                      _st.setChunkPassMask(_cxT + _oxT, _czT + _ozT, 0);
                    }
                  }
                }
              }
            }
          }
          if (typeof _st.setTopologyJsonAndFlush === "function") _st.setTopologyJsonAndFlush(_lvl, JSON.stringify(_topo));
          else if (typeof _st.setTopologyJson === "function") _st.setTopologyJson(JSON.stringify(_topo));
          if (_curPhaseKeep >= 1 && typeof _st.setPhase === "function" && Number(_st.getPhase() || 0) < _curPhaseKeep) {
            _st.setPhase(_curPhaseKeep);
          }
          _sb_wfStoreTopoCache = { epoch: Number(_st.getCampaignEpoch() || 0), rawLen: 1, topo: _topo };
        } catch (_ePreSv) {}
      } else {
        _sb_wfStoreTopoCache = { epoch: 0, rawLen: 1, topo: _topo };
      }
      try { _sb_wfSyncSegmentCacheFromStore(_topo); } catch (_ePreSy) {}
    }
  }
  return { ok: true, changed: _preChanged, topo: _topo };
}

function _sb_wfTickChunkPasses(_srv, _lvl, _opts) {
  if (!_lvl) return false;
  if (!(_opts && _opts.loadWindow)) {
    try { _sb_wfTickCaptureMaterializeQueue(_srv, _lvl); } catch (_eCapQ) {}
  }
  let _st = _sb_wfStore();
  if (!_st) return false;
  if (Number(_st.getPhase() || 0) < 1) return false;
  let _topo = _sb_wfGetCachedTopo();
  if (!_topo || !Array.isArray(_topo.edges) || _topo.edges.length === 0) return false;
  let _p = _srv ? _srv.persistentData : null;
  let _ctx = _sb_wfGetSpatialContext(_topo, _p);
  if (!_ctx || !_ctx.chunks) return false;
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _nWin = _sb_nat();
  let _mpWin = new _nWin.MBP();
  let _t0 = Date.now();
  let _budgetMs = (_opts && _opts.budgetMs) ? Math.max(8, Number(_opts.budgetMs)) : 25;
  let _loadWindow = Boolean(_opts && _opts.loadWindow);
  let _chunkKeys = Object.keys(_ctx.chunks);

  if (_loadWindow) {
    let _cur = (_opts && _opts.cursor) ? _opts.cursor : { pass: 10, idx: 0 };
    if (!_cur.forcedMap) _cur.forcedMap = {};
    if (_cur.waitTicks === undefined) _cur.waitTicks = 0;
    let _releaseAllForcedWin = function () {
      let _fks = Object.keys(_cur.forcedMap);
      for (let _fi = 0; _fi < _fks.length; _fi++) {
        let _rec = _cur.forcedMap[_fks[_fi]];
        if (_rec) {
          try { if (typeof _lvl.setChunkForced === "function") _lvl.setChunkForced(_rec.cx, _rec.cz, false); } catch (_eRmW) {}
        }
      }
      _cur.forcedMap = {};
    };
    if (_cur.pass > 13) {
      _releaseAllForcedWin();
      return true;
    }
    let _forceSingleWin = function (_fcx, _fcz, _syncFetch) {
      let _fk = _fcx + "," + _fcz;
      _mpWin.set(_fcx * 16 + 8, 64, _fcz * 16 + 8);
      if (_lvl.isLoaded(_mpWin)) return true;
      if (!_cur.forcedMap[_fk]) {
        _cur.forcedMap[_fk] = { cx: _fcx, cz: _fcz };
        try {
          if (typeof _lvl.setChunkForced === "function") _lvl.setChunkForced(_fcx, _fcz, true);
        } catch (_eSfW) {}
      }
      if (_syncFetch) {
        try {
          if (typeof _lvl.getChunk === "function") _lvl.getChunk(_fcx, _fcz);
        } catch (_eGcW) {}
      }
      _mpWin.set(_fcx * 16 + 8, 64, _fcz * 16 + 8);
      return Boolean(_lvl.isLoaded(_mpWin));
    };
    let _unforceSingleWin = function (_fcx, _fcz) {
      let _fk = _fcx + "," + _fcz;
      if (_cur.forcedMap[_fk]) {
        delete _cur.forcedMap[_fk];
        try {
          if (typeof _lvl.setChunkForced === "function") _lvl.setChunkForced(_fcx, _fcz, false);
        } catch (_eUfW) {}
      }
    };

    while (_cur.pass <= 13) {
      let _pass = _cur.pass;
      let _bit = _SB_WF_PASS_BITS[_pass];

      // Lookahead ticket pre-warm (16 upcoming road chunks) so DistanceManager promotes tickets across ticks without stalling
      let _preCount = 0;
      for (let _pi = _cur.idx; _pi < _chunkKeys.length && _preCount < 16; _pi++) {
        let _pch = _ctx.chunks[_chunkKeys[_pi]];
        if (!_pch) continue;
        let _pm = Number(_st.getChunkPassMask(_pch.cx, _pch.cz) || 0);
        if ((_pm & _bit) !== 0) continue;
        if (
          (_pass === 11 && !_pch.hasBridge && (!_pch.rbs || _pch.rbs.length === 0)) ||
          (_pass === 12 && !_pch.hasTunOrPort && !_pch.hasLv2Plus) ||
          (_pass === 13 && !_pch.hasPortal && !_pch.hasWaterBridge)
        ) continue;
        _forceSingleWin(_pch.cx, _pch.cz, false);
        _preCount++;
      }

      while (_cur.idx < _chunkKeys.length) {
        let _ch = _ctx.chunks[_chunkKeys[_cur.idx]];
        let _mask = Number(_st.getChunkPassMask(_ch.cx, _ch.cz) || 0);
        if ((_mask & _bit) !== 0) {
          _unforceSingleWin(_ch.cx, _ch.cz);
          _cur.idx++;
          _cur.waitTicks = 0;
          continue;
        }
        if (
          (_pass === 11 && !_ch.hasBridge && (!_ch.rbs || _ch.rbs.length === 0)) ||
          (_pass === 12 && !_ch.hasTunOrPort && !_ch.hasLv2Plus) ||
          (_pass === 13 && !_ch.hasPortal && !_ch.hasWaterBridge)
        ) {
          _st.setChunkPassMask(_ch.cx, _ch.cz, _mask | _bit);
          _unforceSingleWin(_ch.cx, _ch.cz);
          _cur.idx++;
          _cur.waitTicks = 0;
          continue;
        }
        if ((Date.now() - _t0) >= _budgetMs) {
          return false;
        }
        let _readyW = true;
        if (_ch.hasTunOrPort) {
          for (let _oxW = -1; _oxW <= 1; _oxW++) {
            for (let _ozW = -1; _ozW <= 1; _ozW++) {
              if (!_forceSingleWin(_ch.cx + _oxW, _ch.cz + _ozW, true)) {
                _readyW = false;
              }
              if ((Date.now() - _t0) >= _budgetMs + 10) break;
            }
          }
        } else {
          _readyW = _forceSingleWin(_ch.cx, _ch.cz, true);
        }
        if (_readyW || _cur.waitTicks >= 3) {
          try {
            _sb_wfRunChunkPass(_srv, _lvl, _ch.cx, _ch.cz, _pass, _ctx);
            _st.setChunkPassMask(_ch.cx, _ch.cz, _mask | _bit);
          } catch (_ePassRun) {}
          if (!_ch.hasTunOrPort) _unforceSingleWin(_ch.cx, _ch.cz);
          _cur.idx++;
          _cur.waitTicks = 0;
        } else {
          _cur.waitTicks = Number(_cur.waitTicks || 0) + 1;
          return false;
        }
        if ((Date.now() - _t0) >= _budgetMs) {
          return false;
        }
      }
      _releaseAllForcedWin();
      _cur.pass++;
      _cur.idx = 0;
      _cur.waitTicks = 0;
    }
    _releaseAllForcedWin();
    try {
      if (typeof _lvl.getChunkSource === "function") {
        let _leWin = _lvl.getChunkSource().getLightEngine();
        if (_leWin && typeof _leWin.runLightUpdates === "function") _leWin.runLightUpdates();
      }
    } catch (_eLuWin) {}
    try { _st.saveNow(_lvl); } catch (_eSvWin) {}
    _sb_wfSyncSegmentCacheFromStore(_topo);
    return true;
  }

  let _allDone = true;
  for (let _ci = 0; _ci < _chunkKeys.length; _ci++) {
    let _ch = _ctx.chunks[_chunkKeys[_ci]];
    let _mask = Number(_st.getChunkPassMask(_ch.cx, _ch.cz) || 0);
    if ((_mask & 15) === 15) continue;
    _allDone = false;
    if ((Date.now() - _t0) >= _budgetMs) break;
    if (!_lvl.isLoaded(new _Pos(_ch.cx * 16 + 8, 64, _ch.cz * 16 + 8))) continue;

    for (let _pass = 10; _pass <= 13; _pass++) {
      let _bit = _SB_WF_PASS_BITS[_pass];
      if ((_mask & _bit) !== 0) continue;
      if (_pass > 10) {
        let _prevBit = _SB_WF_PASS_BITS[_pass - 1];
        let _nbReady = true;
        for (let _dx = -1; _dx <= 1 && _nbReady; _dx++) {
          for (let _dz = -1; _dz <= 1 && _nbReady; _dz++) {
            let _nbKey = (_ch.cx + _dx) + "," + (_ch.cz + _dz);
            // Non-road chunks are automatically ready; only road chunks require Pass - 1 bit!
            if (!_ctx.chunks[_nbKey]) continue;
            let _nbM = Number(_st.getChunkPassMask(_ch.cx + _dx, _ch.cz + _dz) || 0);
            if ((_nbM & _prevBit) === 0) _nbReady = false;
          }
        }
        if (!_nbReady) break;
      }
      _sb_wfRunChunkPass(_srv, _lvl, _ch.cx, _ch.cz, _pass, _ctx);
      _mask |= _bit;
      _st.setChunkPassMask(_ch.cx, _ch.cz, _mask);
      if ((Date.now() - _t0) >= _budgetMs) break;
    }
  }
  _sb_wfSyncSegmentCacheFromStore(_topo);
  return _allDone;
}

function _sb_wfBuildAllRoads(_srv, _lvl) {
  if (!_lvl) return false;
  let _st = _sb_wfStore();
  let _p = _srv ? _srv.persistentData : null;
  let _trimRes = _sb_wfTrimAndRampAllEndpoints(_srv, _lvl, _p, true);
  let _topo = (_trimRes && _trimRes.topo) ? _trimRes.topo : _sb_wfGetCachedTopo();
  if (!_topo || !Array.isArray(_topo.edges) || _topo.edges.length === 0) {
    if (_p) _topo = _sb_initWarfrontTopology(_p, _lvl);
  }
  if (!_topo || !Array.isArray(_topo.edges) || _topo.edges.length === 0) return false;
  let _ctx = _sb_wfGetSpatialContext(_topo, _p);
  let _chunkKeys = Object.keys(_ctx.chunks);
  let _n = _sb_nat();
  let _mpAll = new _n.MBP();

  let _forcedChunks = [];
  let _forcedSeen = {};
  let _forceChunkAll = function (_fcx, _fcz) {
    let _fk = _fcx + "," + _fcz;
    if (_forcedSeen[_fk]) return;
    _forcedSeen[_fk] = true;
    _mpAll.set(_fcx * 16 + 8, 64, _fcz * 16 + 8);
    if (!_lvl.isLoaded(_mpAll)) {
      try {
        if (typeof _lvl.setChunkForced === "function") {
          _lvl.setChunkForced(_fcx, _fcz, true);
          _forcedChunks.push({ cx: _fcx, cz: _fcz });
        }
        if (typeof _lvl.getChunk === "function") _lvl.getChunk(_fcx, _fcz);
      } catch (_eFl) {}
    }
  };
  for (let _ci = 0; _ci < _chunkKeys.length; _ci++) {
    let _ch0 = _ctx.chunks[_chunkKeys[_ci]];
    let _mask0 = _st ? Number(_st.getChunkPassMask(_ch0.cx, _ch0.cz) || 0) : 0;
    if ((_mask0 & 15) === 15) continue;
    if (_ch0.hasTunOrPort) {
      for (let _oxF = -1; _oxF <= 1; _oxF++) {
        for (let _ozF = -1; _ozF <= 1; _ozF++) {
          _forceChunkAll(_ch0.cx + _oxF, _ch0.cz + _ozF);
        }
      }
    } else {
      _forceChunkAll(_ch0.cx, _ch0.cz);
    }
  }
  try {
    for (let _pass = 10; _pass <= 13; _pass++) {
      let _bit = _SB_WF_PASS_BITS[_pass];
      for (let _ci = 0; _ci < _chunkKeys.length; _ci++) {
        let _ch = _ctx.chunks[_chunkKeys[_ci]];
        let _mask = _st ? Number(_st.getChunkPassMask(_ch.cx, _ch.cz) || 0) : 0;
        if ((_mask & _bit) !== 0) continue;
        let _wx = _ch.cx * 16 + 8, _wz = _ch.cz * 16 + 8;
        _mpAll.set(_wx, 64, _wz);
        if (_lvl.isLoaded(_mpAll)) {
          _sb_wfRunChunkPass(_srv, _lvl, _ch.cx, _ch.cz, _pass, _ctx);
          if (_st) _st.setChunkPassMask(_ch.cx, _ch.cz, _mask | _bit);
        }
      }
    }
    try {
      if (typeof _lvl.getChunkSource === "function") {
        let _leAll = _lvl.getChunkSource().getLightEngine();
        if (_leAll && typeof _leAll.runLightUpdates === "function") _leAll.runLightUpdates();
      }
    } catch (_eLuAll) {}
    if (_st) {
      try { _st.saveNow(_lvl); } catch (_eSv) {}
    }
    for (let _eiSw = 0; _eiSw < _topo.edges.length; _eiSw++) {
      let _edSw = _topo.edges[_eiSw];
      if (!_edSw || !Array.isArray(_edSw.samples) || _edSw.samples.length === 0) continue;
      let _eMinX = 1e9, _eMinY = 1e9, _eMinZ = 1e9, _eMaxX = -1e9, _eMaxY = -1e9, _eMaxZ = -1e9;
      for (let _siSw = 0; _siSw < _edSw.samples.length; _siSw++) {
        let _smSw = _edSw.samples[_siSw];
        let _sxSw = Math.round(Number(_smSw.x)), _sySw = Math.round(Number(_smSw.y)), _szSw = Math.round(Number(_smSw.z));
        if (_sxSw < _eMinX) _eMinX = _sxSw; if (_sxSw > _eMaxX) _eMaxX = _sxSw;
        if (_sySw < _eMinY) _eMinY = _sySw; if (_sySw > _eMaxY) _eMaxY = _sySw;
        if (_szSw < _eMinZ) _eMinZ = _szSw; if (_szSw > _eMaxZ) _eMaxZ = _szSw;
      }
      _sb_wfSweepItemsInBox(_lvl, _eMinX - 8, Math.max(-56, _eMinY - 20), _eMinZ - 8, _eMaxX + 8, _eMaxY + 12, _eMaxZ + 8);
    }
    let _rbsSw = Array.isArray(_topo.roundabouts) ? _topo.roundabouts : [];
    for (let _riSw = 0; _riSw < _rbsSw.length; _riSw++) {
      let _rbSw = _rbsSw[_riSw];
      if (!_rbSw) continue;
      let _rxSw = Math.round(Number(_rbSw.x)), _rySw = Math.round(Number(_rbSw.y)), _rzSw = Math.round(Number(_rbSw.z));
      let _radSw = Math.max(12, Math.round(Number(_rbSw.radius || 12))) + 4;
      _sb_wfSweepItemsInBox(_lvl, _rxSw - _radSw, _rySw - 12, _rzSw - _radSw, _rxSw + _radSw, _rySw + 12, _rzSw + _radSw);
    }
  } finally {
    for (let _fi = 0; _fi < _forcedChunks.length; _fi++) {
      try { _lvl.setChunkForced(_forcedChunks[_fi].cx, _forcedChunks[_fi].cz, false); } catch (_eRmFl) {}
    }
  }
  _sb_wfSyncSegmentCacheFromStore(_topo);
  return true;
}

function _sb_wfRebuildEdgePass(_srv, _lvl, _ed, _topo, _opts) {
  if (!_lvl || !_ed || !Array.isArray(_ed.samples)) return 0;
  let _st = _sb_wfStore();
  let _p = _srv ? _srv.persistentData : (_lvl && typeof _lvl.getServer === "function" && _lvl.getServer() ? _lvl.getServer().persistentData : null);
  let _ctx = _sb_wfGetSpatialContext(_topo, _p);
  let _focus = (_opts && _opts.focus) ? _opts.focus : null;
  let _focusR2 = _focus ? Math.pow(Math.max(24, Number(_focus.r || 48)), 2) : 0;
  let _touched = {};
  let _minX = 1e9, _minY = 1e9, _minZ = 1e9, _maxX = -1e9, _maxY = -1e9, _maxZ = -1e9;
  for (let _si = 0; _si < _ed.samples.length; _si++) {
    let _sm = _ed.samples[_si];
    let _sx = Math.round(Number(_sm.x)), _sy = Math.round(Number(_sm.y)), _sz = Math.round(Number(_sm.z));
    if (_focus) {
      let _fdx = _sx - _focus.x, _fdz = _sz - _focus.z;
      if (_fdx * _fdx + _fdz * _fdz > _focusR2) continue;
    }
    if (_sx < _minX) _minX = _sx;
    if (_sx > _maxX) _maxX = _sx;
    if (_sy < _minY) _minY = _sy;
    if (_sy > _maxY) _maxY = _sy;
    if (_sz < _minZ) _minZ = _sz;
    if (_sz > _maxZ) _maxZ = _sz;
    let _padR = (Boolean(_sm.bridge) && Boolean(_sm.over_water)) ? 7 : 6;
    for (let _cx = (_sx - _padR) >> 4; _cx <= (_sx + _padR) >> 4; _cx++) {
      for (let _cz = (_sz - _padR) >> 4; _cz <= (_sz + _padR) >> 4; _cz++) {
        _touched[_cx + "," + _cz] = { cx: _cx, cz: _cz };
      }
    }
  }
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _tKeys = Object.keys(_touched);
  // Pre-strip old tier attachments (curb slabs, rescue ladders, guardrails, lamps) atomically with flag=50 (ItemEntity=0)
  let _stripAttachedIds = {
    "minecraft:polished_deepslate_slab": true,
    "minecraft:deepslate_tile_slab": true,
    "minecraft:deepslate_brick_wall": true,
    "minecraft:ladder": true,
    "mcwlights:square_wall_lamp": true,
    "minecraft:sea_lantern": true,
    "minecraft:torch": true,
    "minecraft:wall_torch": true
  };
  let _n = _sb_nat();
  let _mpR = new _n.MBP();
  let _forcedChunks = [];
  let _forcedSeenR = {};
  let _forceChunkR = function (_fcx, _fcz) {
    let _fk = _fcx + "," + _fcz;
    if (_forcedSeenR[_fk]) return;
    _forcedSeenR[_fk] = true;
    _mpR.set(_fcx * 16 + 8, 64, _fcz * 16 + 8);
    if (!_lvl.isLoaded(_mpR)) {
      try {
        if (typeof _lvl.setChunkForced === "function") { _lvl.setChunkForced(_fcx, _fcz, true); _forcedChunks.push({ cx: _fcx, cz: _fcz }); }
        if (typeof _lvl.getChunk === "function") _lvl.getChunk(_fcx, _fcz);
      } catch (_eFlR) {}
    }
  };
  for (let _ti = 0; _ti < _tKeys.length; _ti++) {
    let _tc = _touched[_tKeys[_ti]];
    let _chT = _ctx.chunks[_tKeys[_ti]];
    if (_chT && _chT.hasTunOrPort) {
      for (let _oxR = -1; _oxR <= 1; _oxR++) {
        for (let _ozR = -1; _ozR <= 1; _ozR++) {
          _forceChunkR(_tc.cx + _oxR, _tc.cz + _ozR);
        }
      }
    } else {
      _forceChunkR(_tc.cx, _tc.cz);
    }
  }
  try {
    for (let _si = 0; _si < _ed.samples.length; _si++) {
      let _sm = _ed.samples[_si];
      let _sx = Math.round(Number(_sm.x)), _sy = Math.round(Number(_sm.y)), _sz = Math.round(Number(_sm.z));
      if (_focus) {
        let _fdx = _sx - _focus.x, _fdz = _sz - _focus.z;
        if (_fdx * _fdx + _fdz * _fdz > _focusR2) continue;
      }
      let _yLo = Boolean(_sm.bridge) ? Math.max(40, Number(_sm.water_top || 63) - 1) : Math.max(-56, _sy - 6);
      let _yHi = (Boolean(_sm.tunnel) || Boolean(_sm.portal)) ? (_sy + 10) : (_sy + 12);
      let _radS = (Boolean(_sm.bridge) && Boolean(_sm.over_water)) ? 7 : 5;
      for (let _dx = -_radS; _dx <= _radS; _dx++) {
        for (let _dz = -_radS; _dz <= _radS; _dz++) {
          let _wx = _sx + _dx, _wz = _sz + _dz;
          if (_ctx.isBuildingProtected(_wx, _wz)) continue;
          for (let _wy = _yLo; _wy <= _yHi; _wy++) {
            if (_ctx.isInOtherRoadClearance(_wx, _wy, _wz, _ed.key)) continue;
            _mpR.set(_wx, _wy, _wz);
            let _stR = _lvl.getBlockState(_mpR);
            if (_stR.isAir()) continue;
            let _curId = String(_n.Reg.BLOCK.getKey(_stR.getBlock()).toString());
            if (_stripAttachedIds[_curId]) {
              _sb_clearBlockEntityInventory(_lvl, _mpR);
              _lvl.setBlock(_mpR, _n.AIR, 50);
            }
          }
        }
      }
    }
    for (let _pass = 10; _pass <= 13; _pass++) {
      let _bit = _SB_WF_PASS_BITS[_pass];
      for (let _ti = 0; _ti < _tKeys.length; _ti++) {
        let _tc = _touched[_tKeys[_ti]];
        _sb_wfRunChunkPass(_srv, _lvl, _tc.cx, _tc.cz, _pass, _ctx);
        if (_st) {
          let _m = Number(_st.getChunkPassMask(_tc.cx, _tc.cz) || 0);
          _st.setChunkPassMask(_tc.cx, _tc.cz, _m | _bit);
        }
      }
    }
    try {
      if (typeof _lvl.getChunkSource === "function") {
        let _leE = _lvl.getChunkSource().getLightEngine();
        if (_leE && typeof _leE.runLightUpdates === "function") _leE.runLightUpdates();
      }
    } catch (_eLuE) {}
    _sb_wfSweepItemsInBox(_lvl, _minX - 8, Math.max(-56, _minY - 20), _minZ - 8, _maxX + 8, _maxY + 12, _maxZ + 8);
  } finally {
    for (let _fi = 0; _fi < _forcedChunks.length; _fi++) {
      try { _lvl.setChunkForced(_forcedChunks[_fi].cx, _forcedChunks[_fi].cz, false); } catch (_eRmR) {}
    }
  }
  return _tKeys.length;
}

function _sb_wfDeductWidenCost(_srv, _p, _pl, _alloyCost, _copperCost) {
  if (!_pl || (typeof _pl.isCreative === "function" && _pl.isCreative())) return true;
  let _aNeed = Math.max(0, Math.round(Number(_alloyCost || 0)));
  let _cNeed = Math.max(0, Math.round(Number(_copperCost || 0)));
  let _CB = null;
  let _invAlloy = 0;
  try {
    _CB = _sb_cls("com.starfall.bridge.StarfallCorridorBridge");
    if (_CB) _invAlloy = Math.max(0, Number(_CB.countPlayerAlloy(_pl) || 0));
  } catch (_eCa) {}
  let _teamAlloy = _p ? Math.max(0, _p.getInt("sb_team_alloy")) : 0;
  if (_aNeed > 0 && (_invAlloy + _teamAlloy) >= _aNeed) {
    let _takeInv = Math.min(_invAlloy, _aNeed);
    let _takeTeam = _aNeed - _takeInv;
    if (_takeInv > 0 && _CB && !_CB.consumePlayerAlloy(_pl, _takeInv)) return false;
    if (_takeTeam > 0 && _p) _p.putInt("sb_team_alloy", Math.max(0, _teamAlloy - _takeTeam));
    return true;
  }
  if (_cNeed > 0) {
    try {
      let _Br = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      if (_Br && _Br.chargePlayerCopper(_pl, _cNeed)) {
        if (_VE) _VE.sendHudSync(_pl);
        return true;
      }
    } catch (_eCu) {}
  }
  if (typeof _pl.tell === "function") {
    _pl.tell("§c[物資不足] §f拓寬道路需要 §e" + _aNeed + " 精煉合金錠§f（或 §6" + _cNeed + " 信用幣§f）！");
  }
  return false;
}

function _sb_wfHandleSandTableRoadAction(_srv, _lvl, _pl, _action, _arg0, _arg1) {
  let _act = String(_action || "").toLowerCase();
  let _st = _sb_wfStore();
  if (!_st) return { ok: false, error: "store_missing" };
  let _p = _srv ? _srv.persistentData : null;
  let _topo = _sb_wfGetCachedTopo();
  if (!_topo || !Array.isArray(_topo.edges)) return { ok: false, error: "no_topology" };

  if (_act === "inspect_damaged") {
    let _segKey = String(_arg0 || "").trim();
    let _coordsJson = String(_st.getDamagedCoordsForEdge(_segKey, 32) || "[]");
    let _coords = [];
    try { _coords = JSON.parse(_coordsJson); } catch (_eC) {}
    if (_lvl) {
      try { _st.syncDamagedGhostsToClients(_lvl); } catch (_eGh) {}
    }
    if (_pl && typeof _pl.tell === "function") {
      if (_coords.length === 0) {
        _pl.tell("§a[戰線報修巡檢] §f路段 §b" + (_segKey || "全線") + " §f目前無破損藍圖方塊。");
      } else {
        _pl.tell("§e[戰線報修巡檢] §f路段 §b" + (_segKey || "全線") + " §f發現 §c" + _coords.length + " 處 §f破損座標（前 5 筆）：§7" + JSON.stringify(_coords.slice(0, 5)));
      }
    }
    return { ok: true, action: _act, edge: _segKey, coords: _coords };
  }

  if (_act === "widen_edge") {
    let _key = String(_arg0 || "").trim();
    let _ed = null;
    for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
      if (_topo.edges[_ei] && _topo.edges[_ei].key === _key) { _ed = _topo.edges[_ei]; break; }
    }
    if (!_ed && _pl) {
      let _px = Number(_pl.x), _pz = Number(_pl.z), _bestD = 1e12;
      for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
        let _cand = _topo.edges[_ei];
        if (!_cand || !Array.isArray(_cand.samples)) continue;
        for (let _si = 0; _si < _cand.samples.length; _si += 4) {
          let _d = Math.hypot(_px - Number(_cand.samples[_si].x), _pz - Number(_cand.samples[_si].z));
          if (_d < _bestD) { _bestD = _d; _ed = _cand; }
        }
      }
    }
    if (!_ed) return { ok: false, error: "edge_not_found" };
    let _curLv = Math.max(0, Math.min(3, Number(_ed.lv !== undefined ? _ed.lv : 1)));
    if (_curLv >= 3) {
      if (_pl) _pl.tell("§a[道路拓寬] §f路段 §e" + _ed.key + " §f已達最高 §eLv3 (9格重坦大道)§f！");
      return { ok: false, error: "already_max", level: 3 };
    }
    let _nextLv = _curLv + 1;
    let _alloyCosts = [0, 4, 8, 14];
    let _copperCosts = [0, 30, 60, 100];
    if (!_sb_wfDeductWidenCost(_srv, _p, _pl, _alloyCosts[_nextLv], _copperCosts[_nextLv])) {
      return { ok: false, error: "insufficient_funds" };
    }
    _ed.lv = _nextLv;
    _ed.half_width = _sb_wfHalfWidthForLv(_nextLv);
    _ed.hp = 100;
    _ed.severed = false;
    if (_p) {
      _p.putInt("sb_wf_road_lv_" + _ed.key, _nextLv);
      _p.putInt("sb_wf_road_hp_" + _ed.key, 100);
      _p.putBoolean("sb_wf_road_severed_" + _ed.key, false);
    }
    if (_lvl) _st.setTopologyJsonAndFlush(_lvl, JSON.stringify(_topo));
    else _st.setTopologyJson(JSON.stringify(_topo));
    _sb_invalidateWarfrontCaches();
    if (_lvl) {
      _sb_wfRebuildEdgePass(_srv, _lvl, _ed, _topo);
      try { _st.broadcastSandTableState(_lvl); } catch (_eBst) {}
    }
    if (_srv) _srv.tell("§a§l[戰線道路拓寬 Lv" + _nextLv + "/3] §f路段 §e" + _ed.key + " §f已完成無掉落拓寬施工！");
    return { ok: true, action: _act, edgeKey: _ed.key, level: _nextLv };
  }

  if (_act === "widen_lane") {
    let _lane = String(_arg0 || "center").trim().toLowerCase();
    let _targets = [];
    let _alloyTot = 0, _copperTot = 0;
    let _alloyCosts = [0, 4, 8, 14];
    let _copperCosts = [0, 30, 60, 100];
    for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
      let _ed = _topo.edges[_ei];
      if (!_ed || String(_ed.lane || "center").toLowerCase() !== _lane) continue;
      let _curLv = Math.max(0, Math.min(3, Number(_ed.lv !== undefined ? _ed.lv : 1)));
      if (_curLv < 3) {
        _targets.push(_ed);
        _alloyTot += _alloyCosts[_curLv + 1];
        _copperTot += _copperCosts[_curLv + 1];
      }
    }
    if (_targets.length === 0) {
      if (_pl) _pl.tell("§a[整線拓寬] §f戰線 §e" + _lane + " §f全數路段皆已達 Lv3！");
      return { ok: false, error: "lane_already_max" };
    }
    if (!_sb_wfDeductWidenCost(_srv, _p, _pl, _alloyTot, _copperTot)) {
      return { ok: false, error: "insufficient_funds" };
    }
    for (let _ti = 0; _ti < _targets.length; _ti++) {
      let _ed = _targets[_ti];
      let _nextLv = Math.min(3, Math.max(0, Number(_ed.lv || 0)) + 1);
      _ed.lv = _nextLv;
      _ed.half_width = _sb_wfHalfWidthForLv(_nextLv);
      _ed.hp = 100;
      _ed.severed = false;
      if (_p) {
        _p.putInt("sb_wf_road_lv_" + _ed.key, _nextLv);
        _p.putInt("sb_wf_road_hp_" + _ed.key, 100);
        _p.putBoolean("sb_wf_road_severed_" + _ed.key, false);
      }
    }
    if (_lvl) _st.setTopologyJsonAndFlush(_lvl, JSON.stringify(_topo));
    else _st.setTopologyJson(JSON.stringify(_topo));
    _sb_invalidateWarfrontCaches();
    if (_lvl) {
      for (let _ti = 0; _ti < _targets.length; _ti++) {
        _sb_wfRebuildEdgePass(_srv, _lvl, _targets[_ti], _topo);
      }
      try { _st.broadcastSandTableState(_lvl); } catch (_eBstL) {}
    }
    if (_srv) _srv.tell("§a§l[整線道路拓寬] §f戰線 §e" + _lane + " §f共 §b" + _targets.length + " 條§f路段已完成批次升階（ItemEntity=0）！");
    return { ok: true, action: _act, lane: _lane, upgraded: _targets.length };
  }

  return { ok: false, error: "unknown_action" };
}

/**
 * M4 -> M5 Blueprint Restore Helper: restores exact deck / curb / slab / pier / rescue ladder / lamp at (x, y, z)
 */
function _sb_wfBuildExpectedRoadDeckBlock(_srv, _lvl, _x, _y, _z, _edge) {
  if (!_lvl) return { ok: false, error: "no_level" };
  let _ix = Math.round(Number(_x)), _iy = Math.round(Number(_y)), _iz = Math.round(Number(_z));
  let _st = _sb_wfStore();
  let _topo = _sb_wfGetCachedTopo();
  let _ed = (_edge && typeof _edge === "object") ? _edge : null;
  let _segKey = (typeof _edge === "string") ? _edge : (_ed ? String(_ed.key || "") : "");

  if (!_ed && _st) {
    try {
      let _hit = JSON.parse(String(_st.queryRoadDeckAt(_ix, _iz) || "{}"));
      if (_hit && _hit.valid && _hit.segKey) _segKey = String(_hit.segKey);
    } catch (_eH) {}
    if (_topo && Array.isArray(_topo.edges) && _segKey) {
      for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
        if (_topo.edges[_ei] && _topo.edges[_ei].key === _segKey) { _ed = _topo.edges[_ei]; break; }
      }
    }
  }
  if (!_ed || !Array.isArray(_ed.samples) || _ed.samples.length === 0) {
    _sb_wfSetBlockState50(_lvl, _ix, _iy, _iz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
    return { ok: true, id: "minecraft:polished_deepslate" };
  }

  // Find nearest sample
  let _bestS = 0, _bestD = 1e12;
  for (let _si = 0; _si < _ed.samples.length; _si++) {
    let _sm = _ed.samples[_si];
    let _d = Math.hypot(_ix - Number(_sm.x), _iz - Number(_sm.z));
    if (_d < _bestD) { _bestD = _d; _bestS = _si; }
  }
  let _sm = _ed.samples[_bestS];
  let _dy = Math.round(Number(_sm.y));
  let _lv = Math.max(0, Math.min(3, Number(_ed.lv !== undefined ? _ed.lv : 1)));
  let _hw = _sb_wfHalfWidthForLv(_lv);
  let _blkPref = "minecraft:gray_concrete";
  let _blkFb = "minecraft:polished_deepslate";
  let _props = null;

  if (_iy === _dy - 1) {
    let _spec = _sb_wfDeckBlockForOffset(_lv, _hw, _bestD, _bestS);
    _blkPref = _spec.pref;
    _blkFb = _spec.fb;
  } else if (_iy === _dy - 2 && _sm.bridge) {
    _blkPref = (_bestD >= _hw - 0.6) ? "superbwarfare:steel_block" : "minecraft:deepslate_bricks";
    _blkFb = "minecraft:deepslate_bricks";
  } else if (_iy < _dy - 2 && _sm.bridge) {
    _blkPref = ((_dy - _iy) >= 12) ? "minecraft:deepslate_bricks" : ((_iy % 3 === 0) ? "superbwarfare:steel_block" : "minecraft:polished_deepslate");
  } else if (_iy === _dy) {
    if (_sm.bridge && _bestD >= _hw + 0.5 && _bestD <= _hw + 1.5) {
      if (_sm.over_water && (_bestS % 24 === 0)) {
        return { ok: true, id: "minecraft:air" };
      }
      _blkPref = "minecraft:deepslate_brick_wall";
    } else if (_sm.slab) {
      _blkPref = "minecraft:deepslate_tile_slab";
      _props = { type: "bottom" };
    } else if (_bestD > _hw + 1.35 && _sm.over_water && (_bestS % 24 === 0)) {
      _blkPref = "minecraft:ladder";
    } else if (_lv >= 2 && !_sm.tunnel && (_bestS % 10 === 0) && _bestD >= _hw + 0.7) {
      _blkPref = "minecraft:polished_deepslate";
    } else {
      _blkPref = "minecraft:air";
    }
  } else if (_sm.tunnel && (_bestS % 2 === 0 || _sm.portal) && ((_iy === _dy + 2 && _bestD >= 4.9) || (_iy === _dy + 6 && _bestD <= 2.4))) {
    _blkPref = "mcwlights:square_wall_lamp";
    _blkFb = "minecraft:sea_lantern";
  } else if (_sm.tunnel && _iy >= _dy + 6) {
    _blkPref = "minecraft:deepslate_bricks";
  } else if (_iy === _dy + 1 || _iy === _dy + 2) {
    if (_lv >= 2 && !_sm.tunnel && (_bestS % 10 === 0) && _bestD >= _hw + 0.7 && !(_sm.bridge && _sm.over_water && (_bestS % 24 === 0))) {
      _blkPref = (_iy === _dy + 2) ? "mcwlights:square_wall_lamp" : "minecraft:polished_deepslate";
      _blkFb = (_iy === _dy + 2) ? "minecraft:sea_lantern" : "minecraft:polished_deepslate";
    } else if (_iy < _dy && _sm.over_water && (_bestS % 24 === 0)) {
      _blkPref = "minecraft:ladder";
    } else {
      _blkPref = "minecraft:air";
    }
  } else if (_bestD > _hw + 1.35 && _sm.bridge && _sm.over_water && (_bestS % 24 === 0) && _iy < _dy) {
    let _nx = Number(_sm.nx || 0), _nz = (_sm.nz !== undefined ? Number(_sm.nz) : (_sm.nx === undefined ? 1 : 0));
    let _dxC = _ix - Number(_sm.x), _dzC = _iz - Number(_sm.z);
    let _side = (_dxC * _nx + _dzC * _nz) >= 0 ? 1 : -1;
    let _vx = _nx * _side, _vz = _nz * _side;
    let _ladFace = (Math.abs(_vx) >= Math.abs(_vz)) ? (_vx >= 0 ? "east" : "west") : (_vz >= 0 ? "south" : "north");
    _blkPref = "minecraft:ladder";
    _props = { facing: _ladFace };
  }

  _sb_wfSetBlockState50(_lvl, _ix, _iy, _iz, _blkPref, _blkFb, _props);
  return { ok: true, id: _blkPref };
}

function _sb_ensureWarfrontLaneSegments(_sb_srv, _sb_lvl, _sb_p, _sb_ops, _sb_cx, _sb_cy, _sb_cz, _sb_rx, _sb_rz, _sb_testPl, _buildAllMode) {
  let _topo = _sb_wfGetCachedTopo();
  if (!_topo || !Array.isArray(_topo.edges) || _topo.edges.length === 0) {
    if (_sb_p) _topo = _sb_initWarfrontTopology(_sb_p, _sb_lvl);
  }
  _sb_wfSyncSegmentCacheFromStore(_topo);
  if (_buildAllMode) {
    return _sb_wfBuildAllRoads(_sb_srv, _sb_lvl);
  }
  return _sb_wfTickChunkPasses(_sb_srv, _sb_lvl);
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
  let _didMaterializeThisTick = false;
  for (let _ci = 0; _ci < _candOps.length; _ci++) {
    let _op = _candOps[_ci].op;

    if (!_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
      if (_didMaterializeThisTick) continue;
      if (_sb_isOutpostFootprintLoaded(_sb_lvl, _op.x, _op.z)) {
        let _matY = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _op, false, { deferRoadResync: true });
        _didMaterializeThisTick = true;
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
        if (!_isArchFloor(_f1) && !_isArchFloor(_f2) && !_didMaterializeThisTick) {
          _sb_p.putBoolean("sb_wf_built_" + _op.idx, false);
          let _reY = _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _op, false, { deferRoadResync: true });
          _didMaterializeThisTick = true;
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
              { t: "minecraft:pillager", role: "sb_role_rifleman", dx: -3, dz: -3, name: "§c[敵營突擊]" },
              { t: "minecraft:pillager", role: "sb_role_heavy", dx: -4, dz: -2, name: "§c[敵營壓制]" },
              { t: "minecraft:pillager", role: "sb_role_at", dx: -2, dz: -4, name: "§c[敵營反甲]" },
              { t: "minecraft:vindicator", role: "sb_role_breacher", dx: -3, dz: -1, name: "§c[敵營破門]" }
            ]
          : [
              { t: "minecraft:pillager", role: "sb_role_rifleman", dx: -3, dz: -3, name: "§c[敵營步兵]" },
              { t: "minecraft:skeleton", role: "", dx: -4, dz: -2, name: "§c[敵營弓手]" },
              { t: "minecraft:pillager", role: "sb_role_marksman", dx: -2, dz: -4, name: "§c[敵營觀測]" }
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

    let _topoW = (typeof _sb_wfGetCachedTopo === "function") ? _sb_wfGetCachedTopo() : null;
    if (!_topoW) _topoW = _sb_loadWarfrontTopology(_sb_p, null);
    let _seenPoi = {};
    if (_topoW && Array.isArray(_topoW.pois)) {
      for (let _pi = 0; _pi < _topoW.pois.length; _pi++) {
        let _poi = _topoW.pois[_pi];
        if (!_poi) continue;
        let _pid = String(_poi.key || ("poi_" + _pi));
        _seenPoi[_pid] = true;
        let _cleared = Boolean(_sb_p.getBoolean("sb_poi_cleared_" + _pid)) || Boolean(_poi.cleared);
        _wps.push({
          origin: "pois",
          id: _pid,
          x: Math.round(Number(_poi.x !== undefined ? _poi.x : _cx)),
          y: Math.round(Number(_poi.y !== undefined ? _poi.y : _cy)),
          z: Math.round(Number(_poi.z !== undefined ? _poi.z : _cz)),
          name: _cleared ? String(_poi.clearedName || (_poi.name || _pid) + " (已肅清)") : String(_poi.name || _pid),
          symbol: _cleared ? "✓" : String(_poi.symbol || "!"),
          color: _cleared ? "GRAY" : String(_poi.color || "LIGHT_PURPLE"),
          vis: _cleared ? "WORLD_MAP_LOCAL" : "GLOBAL",
          active: true,
          tpCmd: ""
        });
      }
    }
    let _flankKeys = [
      { key: "crashed_dropship", name: "墜毀運輸機殘骸 [側翼POI]" },
      { key: "subterranean_radar_lab", name: "地下雷達實驗室 [側翼POI]" },
      { key: "apex_bio_hive_crater", name: "高階異變生物巢坑 [側翼POI]" }
    ];
    for (let _fi = 0; _fi < _flankKeys.length; _fi++) {
      let _fk = _flankKeys[_fi];
      if (_seenPoi[_fk.key] || !_sb_p.getBoolean("sb_flank_poi_built_" + _fk.key)) continue;
      let _clearedF = Boolean(_sb_p.getBoolean("sb_poi_cleared_" + _fk.key));
      _wps.push({
        origin: "pois",
        id: _fk.key,
        x: _sb_p.getInt("sb_flank_poi_x_" + _fk.key),
        y: _sb_p.getInt("sb_flank_poi_y_" + _fk.key),
        z: _sb_p.getInt("sb_flank_poi_z_" + _fk.key),
        name: _clearedF ? (_fk.name + " (已肅清)") : _fk.name,
        symbol: _clearedF ? "✓" : "!",
        color: _clearedF ? "GRAY" : "LIGHT_PURPLE",
        vis: _clearedF ? "WORLD_MAP_LOCAL" : "GLOBAL",
        active: true,
        tpCmd: ""
      });
    }

    let _wfOps = _sb_buildWarfrontOutpostList(_sb_p);
    let _friendlyTpIdx = 0;
    for (let _wi = 0; _wi < _wfOps.length; _wi++) {
      let _wo = _wfOps[_wi];
      let _wy = _sb_p.contains("sb_wf_y_" + _wo.idx) ? _sb_p.getInt("sb_wf_y_" + _wo.idx) : (_wo.y !== undefined ? Math.round(Number(_wo.y)) : _cy);
      let _isF = (_wo.owner === "friendly");
      if (_isF) _friendlyTpIdx++;
      let _specTag = _isF ? String(_sb_p.getString("sb_wf_spec_" + _wo.idx) || "") : "";
      let _specSuffix = _specTag === "bunker" ? " [防禦砲座]" : (_specTag === "medbay" ? " [野戰醫療]" : (_specTag === "mining" ? " [礦物開採]" : (_specTag === "motor_depot" ? " [載具整備]" : "")));
      let _gLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_garrison_lv_" + _wo.idx))) : 0;
      let _rLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_resupply_lv_" + _wo.idx))) : 0;
      let _aLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_ammo_lv_" + _wo.idx))) : 0;
      let _vLvW = _isF ? Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_veh_depot_lv_" + _wo.idx))) : 0;
      let _upgSuffix = (_isF && (_gLvW > 0 || _rLvW > 0 || _aLvW > 0 || _vLvW > 0))
        ? (" [駐" + _gLvW + "/補" + _rLvW + "/彈" + _aLvW + "/載" + _vLvW + "]")
        : "";
      let _lockSuffix = (_wo.truceUntil > Number(_sb_srv.tickCount)) ? " [護盾鎖定]" : "";
      let _mineSuffix = _wo.is_mining ? " [礦區]" : "";
      _wps.push({
        origin: "warfront",
        id: _wo.id,
        x: _wo.x,
        y: _wy,
        z: _wo.z,
        name: (_isF ? ("我方前哨 " + (_wo.mainLv <= 0 ? "[Lv0廢墟] " : ("[Lv" + _wo.mainLv + "] "))) : "敵方據點 ") + _wo.code + " " + _wo.name + _mineSuffix + _specSuffix + _upgSuffix + _lockSuffix,
        symbol: _isF ? "友" : "營",
        color: _isF ? "GREEN" : "RED",
        vis: _isF ? "GLOBAL" : "WORLD_MAP_LOCAL",
        active: true,
        tpCmd: _isF ? ("bastion tp outpost " + _friendlyTpIdx) : ""
      });
    }
    let _payload = { replace: true, waypoints: _wps };
    if (_sb_targetPl) {
      _sb_targetPl.sendData("sb_world_waypoints", _payload);
    } else {
      _sb_srv.sendData("sb_world_waypoints", _payload);
    }
  } catch (_sb_wwErr) {}
}

function _sb_wfTrimAndRampTopoEndpoint(_topo, _sb_p, _nodeKey, _epX, _epZ, _trimR, _gateY, _edgeListOpt) {
  let _res = { changed: false, touchedKeys: {} };
  if (!_topo || !Array.isArray(_topo.edges) || _trimR <= 0) return _res;
  let _nk = String(_nodeKey || "").trim();
  let _isBaseNode = (_nk === "base" || _nk === "hq" || _nk.indexOf("base_") === 0);
  let _edgesT = Array.isArray(_edgeListOpt) ? _edgeListOpt : _topo.edges;
  let _yGateTarget = Math.round(Number(_gateY));

  let _smoothRampEnd = function (_edR, _fromStart) {
    let _smArr = _edR.samples;
    let _nS = _smArr.length;
    if (_nS < 6) return false;
    let _idx = function (_k) { return _fromStart ? _k : (_nS - 1 - _k); };
    let _sm0 = _smArr[_idx(0)];
    let _curY0 = Math.round(Number(_sm0.y));
    let _wetFloor0 = Boolean(_sm0.over_water) ? (Math.ceil(Number(_sm0.water_top || 63)) + 2) : -9999;
    let _isWet0 = (_wetFloor0 > _yGateTarget);
    let _yStart = _isWet0 ? Math.max(_yGateTarget, _wetFloor0) : _yGateTarget;
    let _dyFar = Math.abs(Math.round(Number(_smArr[_idx(Math.min(_nS - 2, 36))].y)) - _yStart);
    let _R = Math.min(_nS - 2, Math.max(24, _dyFar * 3 + 8));
    if (_R > 96) _R = Math.min(_nS - 2, 96);
    if (_R < 4) return false;

    let _needRamp = (_curY0 !== _yStart) || (Math.round(Number(_smArr[_idx(1)].y)) !== _yStart);
    if (!_needRamp) {
      for (let _k = 1; _k <= _R; _k++) {
        if (Math.abs(Math.round(Number(_smArr[_idx(_k)].y)) - Math.round(Number(_smArr[_idx(_k - 1)].y))) > 1) {
          _needRamp = true;
          break;
        }
      }
    }
    if (!_needRamp) return false;

    let _cumD = new Array(_R + 1);
    let _minY = new Array(_R + 1);
    let _yArr = new Array(_R + 1);
    _cumD[0] = 0.0;
    for (let _k = 0; _k <= _R; _k++) {
      let _sm = _smArr[_idx(_k)];
      if (_k > 0) {
        let _smP = _smArr[_idx(_k - 1)];
        _cumD[_k] = _cumD[_k - 1] + Math.hypot(Number(_sm.x) - Number(_smP.x), Number(_sm.z) - Number(_smP.z));
      }
      _minY[_k] = Boolean(_sm.over_water) ? (Math.ceil(Number(_sm.water_top || 63)) + 2) : -9999;
      _yArr[_k] = Math.round(Number(_sm.y));
    }
    let _yEnd = _yArr[_R];
    let _flushIdx = 0;
    for (let _k = 0; _k <= Math.min(3, _R - 3); _k++) {
      if (_cumD[_k] <= 2.2) _flushIdx = _k;
    }
    for (let _k = 0; _k <= _flushIdx; _k++) {
      _yArr[_k] = Math.max(_minY[_k], _yStart);
    }
    let _spanD = Math.max(1.0, _cumD[_R] - _cumD[_flushIdx]);
    for (let _k = _flushIdx + 1; _k < _R; _k++) {
      let _frac = Math.max(0.0, Math.min(1.0, (_cumD[_k] - _cumD[_flushIdx]) / _spanD));
      _yArr[_k] = Math.max(_minY[_k], Math.round(_yArr[_flushIdx] + (_yEnd - _yArr[_flushIdx]) * _frac));
    }
    // Enforce 1:3 slope (<= 1m step per 3m / 3 samples, and <= 1m per step) while preserving flush gate endpoint
    let _mxDelta = function (_a, _b) {
      let _da = Math.abs(_cumD[_a] - _cumD[_b]);
      if (_da >= 2.95) return Math.max(1, Math.floor(_da / 3.0 + 1e-6));
      return 1;
    };
    for (let _sw = 0; _sw < 16; _sw++) {
      let _chg = false;
      for (let _k = _flushIdx + 1; _k < _R; _k++) {
        let _loB = _minY[_k], _hiB = 9999;
        for (let _j = Math.max(0, _k - 3); _j <= Math.min(_R, _k + 3); _j++) {
          if (_j === _k) continue;
          let _md = _mxDelta(_k, _j);
          if (_yArr[_j] - _md > _loB) _loB = _yArr[_j] - _md;
          if (_yArr[_j] + _md < _hiB) _hiB = _yArr[_j] + _md;
        }
        let _nv = _yArr[_k];
        if (_nv < _loB) _nv = _loB;
        if (_nv > _hiB) _nv = _hiB;
        if (_nv < _minY[_k]) _nv = _minY[_k];
        if (_nv !== _yArr[_k]) { _yArr[_k] = _nv; _chg = true; }
      }
      if (!_chg) break;
    }
    for (let _k = _flushIdx + 1; _k < _R; _k++) {
      let _prevY = _yArr[_k - 1];
      let _curY = _yArr[_k];
      if (_curY > _prevY + 1) _curY = _prevY + 1;
      if (_curY < _prevY - 1) _curY = _prevY - 1;
      if (_curY < _minY[_k]) _curY = _minY[_k];
      _yArr[_k] = _curY;
    }
    let _anySet = false;
    for (let _k = 0; _k < _R; _k++) {
      let _si = _idx(_k);
      if (Math.round(Number(_smArr[_si].y)) !== _yArr[_k]) {
        _smArr[_si].y = _yArr[_k];
        _anySet = true;
      }
    }
    return _anySet;
  };

  for (let _ri = 0; _ri < _edgesT.length; _ri++) {
    let _edR = _edgesT[_ri];
    if (!_edR || !Array.isArray(_edR.samples) || _edR.samples.length <= 5) continue;
    let _eaR = String(_edR.a || ""), _ebR = String(_edR.b || "");
    let _matchA = (_eaR === _nk || (_isBaseNode && (_eaR === "hq" || _eaR.indexOf("base_") === 0)));
    let _matchB = (_ebR === _nk || (_isBaseNode && (_ebR === "hq" || _ebR.indexOf("base_") === 0)));
    if (!_matchA && !_matchB) continue;
    let _lo = 0, _hi = _edR.samples.length - 1;
    let _inTrimZone = function (_sxT, _szT) {
      let _dxT = Number(_sxT) - _epX;
      let _dzT = Number(_szT) - _epZ;
      if (_isBaseNode && _trimR >= 120) {
        if ((Math.abs(_dxT) <= 10 && _dzT >= -118 && _dzT <= 126) || (Math.abs(_dzT + 2) <= 10 && _dxT >= -146 && _dxT <= 146)) return true;
        if (_dxT < -132 || _dxT > 132 || _dzT < -104 || _dzT > 112) return false;
        if (-_dxT - _dzT > 190 || _dxT - _dzT > 190 || -_dxT + _dzT > 198 || _dxT + _dzT > 198) return false;
        return true;
      }
      return Math.hypot(_dxT, _dzT) < _trimR;
    };
    if (_matchA) {
      while (_lo < _hi - 3 && _inTrimZone(_edR.samples[_lo].x, _edR.samples[_lo].z)) _lo++;
    }
    if (_matchB) {
      while (_hi > _lo + 3 && _inTrimZone(_edR.samples[_hi].x, _edR.samples[_hi].z)) _hi--;
    }
    let _trimmed = (_lo > 0 || _hi < _edR.samples.length - 1);
    if (_trimmed) {
      _edR.samples = _edR.samples.slice(_lo, _hi + 1);
      if (_edR.len !== undefined) _edR.len = _edR.samples.length;
      if (Array.isArray(_edR.portals) && _edR.portals.length > 0) {
        let _newPorts = [];
        for (let _piP = 0; _piP < _edR.portals.length; _piP++) {
          let _ptF = _edR.portals[_piP];
          if (!_ptF) continue;
          if (Math.hypot(Number(_ptF.x) - _epX, Number(_ptF.z) - _epZ) < (_trimR + 2.0)) continue;
          if (_lo > 0 && _ptF.idx !== undefined) {
            _ptF.idx = Math.max(0, Math.min(_edR.samples.length - 1, Number(_ptF.idx) - _lo));
          } else if (_ptF.idx !== undefined && Number(_ptF.idx) >= _edR.samples.length) {
            _ptF.idx = _edR.samples.length - 1;
          }
          _newPorts.push(_ptF);
        }
        _edR.portals = _newPorts;
      }
      _res.changed = true;
      _res.touchedKeys[_edR.key] = true;
    }
    if (isFinite(_yGateTarget)) {
      if (_matchA && _smoothRampEnd(_edR, true)) { _res.changed = true; _res.touchedKeys[_edR.key] = true; }
      if (_matchB && _smoothRampEnd(_edR, false)) { _res.changed = true; _res.touchedKeys[_edR.key] = true; }
    }
  }
  return _res;
}

function _sb_resyncRoadsForEndpoint(_sb_lvl, _sb_p, _nodeKey, _newRadius, _newGateHalfW, _gateY, _sb_srvOpt) {
  if (!_sb_lvl || !_sb_p) return 0;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _nk = String(_nodeKey || "").trim();
  let _isBaseNode = (_nk === "base" || _nk === "hq" || _nk.indexOf("base_") === 0);
  if (_isBaseNode && _newRadius > 0) {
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
  let _topo = _sb_wfGetCachedTopo() || _sb_loadWarfrontTopology(_sb_p, _sb_lvl);
  let _resetCnt = 0;
  let _edges = (_topo && Array.isArray(_topo.edges)) ? _topo.edges : [];
  let _resyncEdges = [];
  for (let _ei = 0; _ei < _edges.length; _ei++) {
    let _ed = _edges[_ei];
    if (!_ed) continue;
    let _ea = String(_ed.a || "");
    let _eb = String(_ed.b || "");
    let _ekR = String(_ed.key || "");
    let _isBaseMatch = _isBaseNode && (_ea === "hq" || _eb === "hq" || _ea.indexOf("base_") === 0 || _eb.indexOf("base_") === 0 || _ekR.indexOf("base_") !== -1 || _ekR.indexOf("hq") !== -1);
    if (_ea === _nk || _eb === _nk || _isBaseMatch) {
      _sb_p.putInt("sb_wf_seg_cur_" + _ed.key, 0);
      try { _sb_p.remove("sb_wf_seg_y_" + _ed.key); } catch (_eRmRy) {}
      _resyncEdges.push(_ed);
      _resetCnt++;
    }
  }
  if (_isBaseNode) {
    let _curWlvR = Math.max(1, _sb_p.getInt("sb_wall_lv") || 1);
    _sb_p.putInt("sb_wf_base_road_wlv", _curWlvR);
    if (_topo && _topo.hq) {
      _topo.hq.wall_lv = _curWlvR;
      if (_newRadius > 0) _topo.hq.resync_radius = Math.max(Number(_topo.hq.resync_radius || 0), Number(_newRadius));
      if (typeof _sb_getGateSpecs === "function") {
        let _gsTop = _sb_getGateSpecs(_cx, _sb_p.getInt("sb_core_y"), _cz, _curWlvR, _sb_p);
        if (Array.isArray(_gsTop) && _gsTop.length > 0) _topo.hq.gates = _gsTop;
      }
    }
  } else if (_topo && Array.isArray(_topo.nodes)) {
    let _opIdxU = parseInt(_nk.replace("op_", ""), 10);
    let _ndU = (isFinite(_opIdxU) && _opIdxU >= 0) ? _topo.nodes[_opIdxU] : null;
    if (_ndU) {
      if (_sb_p.contains("sb_wf_main_lv_" + _ndU.idx)) _ndU.main_lv = _sb_p.getInt("sb_wf_main_lv_" + _ndU.idx);
      if (_sb_p.contains("sb_wf_tier_" + _ndU.idx)) _ndU.tier = _sb_p.getInt("sb_wf_tier_" + _ndU.idx);
      if (_newRadius > 0) _ndU.resync_radius = Math.max(Number(_ndU.resync_radius || 0), Number(_newRadius));
    }
  }
  if (_resyncEdges.length > 0 && _topo) {
    let _epX = _cx, _epZ = _cz;
    let _trimR = Math.max(24, Number(_newRadius || 24)) + 1.5;
    let _targetGateY = (_gateY !== undefined && isFinite(Number(_gateY))) ? Number(_gateY) : _sb_p.getInt("sb_core_y");
    if (!_isBaseNode && Array.isArray(_topo.nodes)) {
      let _opIdxT = parseInt(_nk.replace("op_", ""), 10);
      let _ndT = (isFinite(_opIdxT) && _opIdxT >= 0) ? _topo.nodes[_opIdxT] : null;
      if (_ndT) {
        _epX = Number(_ndT.x);
        _epZ = Number(_ndT.z);
        _trimR = Math.max(17, Number(_newRadius || 19)) + 1.0;
        if (_gateY === undefined || !isFinite(Number(_gateY))) _targetGateY = Number(_ndT.y);
      } else {
        _trimR = 0;
      }
    }
    let _trimRes = _sb_wfTrimAndRampTopoEndpoint(_topo, _sb_p, _nk, _epX, _epZ, _trimR, _targetGateY, _resyncEdges);
    let _topoChanged = _trimRes.changed;
    if (_topoChanged || _isBaseNode) {
      if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();
      let _stRes = _sb_wfStore();
      if (_stRes) {
        try {
          if (_sb_lvl && typeof _stRes.setTopologyJsonAndFlush === "function") _stRes.setTopologyJsonAndFlush(_sb_lvl, JSON.stringify(_topo));
          else if (typeof _stRes.setTopologyJson === "function") _stRes.setTopologyJson(JSON.stringify(_topo));
          _sb_wfStoreTopoCache = { epoch: Number(_stRes.getCampaignEpoch() || 0), rawLen: 1, topo: _topo };
        } catch (_eSaveRes) {}
      } else {
        _sb_wfStoreTopoCache = { epoch: 0, rawLen: 1, topo: _topo };
      }
      try { _sb_wfSyncSegmentCacheFromStore(_topo); } catch (_eSynPre) {}
    } else {
      _sb_wfBearingsCache = {};
      _sb_wfRoadMetaCache = {};
    }
    let _focusOpt = null;
    if (_isBaseNode) {
      _focusOpt = { focus: { x: _cx, z: _cz, r: Math.max(64, Number(_newRadius || 24) + 52) } };
    } else if (Array.isArray(_topo.nodes)) {
      let _opIdxF = parseInt(_nk.replace("op_", ""), 10);
      let _ndF = (isFinite(_opIdxF) && _opIdxF >= 0) ? _topo.nodes[_opIdxF] : null;
      if (_ndF) _focusOpt = { focus: { x: _ndF.x, z: _ndF.z, r: Math.max(64, Number(_newRadius || 24) + 52) } };
    }
    for (let _ri = 0; _ri < _resyncEdges.length; _ri++) {
      try { _sb_wfRebuildEdgePass(_sb_srvOpt, _sb_lvl, _resyncEdges[_ri], _topo, _focusOpt); } catch (_eRbd) {}
    }
    try { _sb_wfSyncSegmentCacheFromStore(_topo); } catch (_eSynS) {}
    if (!_isBaseNode && Array.isArray(_topo.nodes)) {
      let _opIdxR = parseInt(_nk.replace("op_", ""), 10);
      let _ndR = (isFinite(_opIdxR) && _opIdxR >= 0) ? _topo.nodes[_opIdxR] : null;
      if (_ndR) {
        let _ryR = Number(_gateY || _ndR.y || 72);
        _sb_wfSweepItemsInBox(_sb_lvl, _ndR.x - 42, _ryR - 12, _ndR.z - 42, _ndR.x + 42, _ryR + 16, _ndR.z + 42);
      }
    }
  } else if (_sb_srvOpt) {
    try { _sb_wfBuildAllRoads(_sb_srvOpt, _sb_lvl); } catch (_eResyncRun) {}
  }
  return _resetCnt;
}

function _sb_cmdWidenWarfrontRoad(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _edgeArg) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _topoW = _sb_wfGetCachedTopo() || _sb_loadWarfrontTopology(_sb_p, _sb_lvl);
  let _edges = (_topoW && Array.isArray(_topoW.edges)) ? _topoW.edges : [];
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
      if (!_ed) continue;
      if (Array.isArray(_ed.samples) && _ed.samples.length > 0) {
        for (let _si = 0; _si < _ed.samples.length; _si += 4) {
          let _sm = _ed.samples[_si];
          let _d2 = Math.pow(_px - Number(_sm.x), 2) + Math.pow(_pz - Number(_sm.z), 2);
          if (_d2 < _bestD2) { _bestD2 = _d2; _targetEdge = _ed; }
        }
      } else {
        let _geomE = _sb_computeBezierRoadGeometry(_topoW, _ed, _sb_p);
        if (_geomE && _geomE.A && _geomE.B) {
          let _d2 = _pointToSegD2(_px, _pz, _geomE.A.x, _geomE.A.z, _geomE.B.x, _geomE.B.z);
          if (_d2 < _bestD2) { _bestD2 = _d2; _targetEdge = _ed; }
        }
      }
    }
  }
  if (!_targetEdge && _edges.length > 0) _targetEdge = _edges[0];
  if (!_targetEdge) return { ok: false, error: "no_edge" };

  let _rKey = "sb_wf_road_lv_" + _targetEdge.key;
  let _curLv = (_targetEdge.lv !== undefined)
    ? Math.max(0, Math.min(3, Number(_targetEdge.lv)))
    : (_sb_p.contains(_rKey) ? Math.max(0, Math.min(3, _sb_p.getInt(_rKey))) : 1);
  if (!_arg) {
    let _wLbl = (_curLv >= 3) ? "9格重坦大道" : ((_curLv === 2) ? "7格裝甲公路" : ((_curLv === 1) ? "5格戰術道路" : "3-4格前線土路"));
    let _mInfo = "§b[戰線道路] §f最近路段 §e" + _targetEdge.key + "§f 目前為 §aLv" + _curLv + "/3 (" + _wLbl + ")§f；點擊鐵槌輪盤「道路拓寬」或輸入 §e/bastion road widen §f即可立即拓寬！";
    if (_sb_pl) _sb_pl.tell(_mInfo); else _sb_srv.tell(_mInfo);
    return { ok: true, edgeKey: _targetEdge.key, level: _curLv, message: _mInfo };
  }
  return _sb_wfHandleSandTableRoadAction(_sb_srv, _sb_lvl, _sb_pl, "widen_edge", _targetEdge.key, "");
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
  // Sync main_lv, max_hist_lv, ruin_lv0, and mining crate_tier/crate_outputs onto StarfallWarfrontStore
  try {
    let _stUpg = _sb_wfStore();
    let _topoUpg = _sb_wfGetCachedTopo();
    if (_stUpg && _topoUpg && Array.isArray(_topoUpg.nodes)) {
      let _ndUpg = _topoUpg.nodes[_op.idx];
      if (_ndUpg) {
        _ndUpg.main_lv = _nextLv;
        _ndUpg.max_hist_lv = Math.max(_nextLv, _histMax, Number(_ndUpg.max_hist_lv || 0));
        _ndUpg.ruin_lv0 = false;
        if (_ndUpg.is_mining || _op.is_mining) {
          let _cTier = Math.max(1, Math.min(4, _nextLv));
          _ndUpg.crate_tier = _cTier;
          _ndUpg.crate_outputs = (typeof _sb_getMiningOutpostCrateSpec === "function")
            ? [_sb_getMiningOutpostCrateSpec(_cTier).crateId]
            : [(_cTier === 3) ? "starfall_bastion:ammo_supply_crate" : "starfall_bastion:refined_alloy_crate"];
          _op.crate_tier = _ndUpg.crate_tier;
          _op.crate_outputs = _ndUpg.crate_outputs;
        }
        _stUpg.setTopologyJsonAndFlush(_sb_lvl, JSON.stringify(_topoUpg));
        _sb_invalidateWarfrontCaches();
      }
    }
  } catch (_eUpgSt) {}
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
  if (_br !== "bunker" && _br !== "medbay" && _br !== "mining" && _br !== "motor_depot") {
    if (_sb_pl) _sb_pl.tell("§c用法：/bastion outpost branch <bunker|medbay|mining|motor_depot>");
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
  let _st = _sb_wfStore();
  let _topo = _sb_wfGetCachedTopo() || _sb_loadWarfrontTopology(_sb_p, _sb_lvl);
  let _ang = Math.atan2(_rz - _cz, _rx - _cx);
  let _perpA = _ang + Math.PI * 0.5;
  let _perpB = _ang - Math.PI * 0.5;
  let _specs = (Array.isArray(_topo && _topo.pois) && _topo.pois.length > 0) ? _topo.pois : [
    { key: "crashed_dropship", tpl: "archetypes/crashed_dropship_poi", name: "墜毀運輸機殘骸 [側翼POI]", rMid: 380, lat: 180, side: 1, guards: 4 },
    { key: "subterranean_radar_lab", tpl: "archetypes/subterranean_radar_lab_poi", name: "地下雷達實驗室 [側翼POI]", rMid: 580, lat: 180, side: -1, guards: 5 },
    { key: "apex_bio_hive_crater", tpl: "archetypes/apex_bio_hive_crater_poi", name: "高階異變生物巢坑 [側翼POI]", rMid: 780, lat: 180, side: 1, guards: 6 }
  ];
  let _Comp = _sb_cls("net.minecraft.network.chat.Component");
  for (let _i = 0; _i < _specs.length; _i++) {
    let _sp = _specs[_i];
    if (!_sp || !_sp.key || _sb_p.getBoolean("sb_flank_poi_built_" + _sp.key)) continue;
    let _pAng = (Number(_sp.side || 1) > 0) ? _perpA : _perpB;
    let _px = (_sp.x !== undefined) ? Math.round(Number(_sp.x)) : Math.round(_cx + Math.cos(_ang) * Number(_sp.rMid || 380) + Math.cos(_pAng) * Number(_sp.lat || 90));
    let _pz = (_sp.z !== undefined) ? Math.round(Number(_sp.z)) : Math.round(_cz + Math.sin(_ang) * Number(_sp.rMid || 380) + Math.sin(_pAng) * Number(_sp.lat || 90));
    if (_st) {
      for (let _push = 0; _push < 5; _push++) {
        let _hit = null;
        try { _hit = JSON.parse(String(_st.queryRoadDeckAt(_px, _pz) || "{}")); } catch (_eHp) {}
        if (!_hit || !_hit.valid) break;
        _px += Math.round(Math.cos(_pAng) * 20);
        _pz += Math.round(Math.sin(_pAng) * 20);
      }
    }
    if (!_sb_isOutpostFootprintLoaded(_sb_lvl, _px, _pz, 18)) continue;
    let _py = _sb_findSurfaceY(_sb_lvl, _px, _pz);
    if (_py < 60) _py = 64;
    let _tpl = String(_sp.tpl || "archetypes/crashed_dropship_poi");
    if (typeof _sb_placeArchTemplate === "function") {
      let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tpl] : null;
      let _hx = (_man && Array.isArray(_man.size)) ? Math.floor(Number(_man.size[0]) / 2) : 14;
      let _hz = (_man && Array.isArray(_man.size)) ? Math.floor(Number(_man.size[2]) / 2) : 14;
      let _yOff = (_man && _man.surface_y_offset) ? Number(_man.surface_y_offset) : 1;
      _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _tpl, _px - _hx, _py - _yOff, _pz - _hz, "none", "flank_poi_" + _sp.key, false);
    }
    let _guards = Math.max(2, Number(_sp.guards || 4));
    for (let _gi = 0; _gi < _guards; _gi++) {
      let _gx = _px + ((_gi % 3) - 1) * 4;
      let _gz = _pz + Math.floor(_gi / 3) * 4;
      let _g = _sb_lvl.createEntity((_gi % 2 === 0) ? "minecraft:vindicator" : "minecraft:pillager");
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
    _sb_srv.tell("§d[戰線側翼偵察] §f在戰線側翼發現「§e" + (_sp.name || _sp.key) + "§f」(" + _px + ", " + _py + ", " + _pz + ")！");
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

  // 2. Enemy Artillery Damage to Lv2/Lv3 Roads (persisting to StarfallWarfrontStore + persistentData)
  let _lastM = _sb_p.getInt("sb_last_enemy_mortar_tick");
  if (_lastM > 0 && Math.abs(_sb_tick - _lastM) <= 4) {
    _sb_p.putInt("sb_last_enemy_mortar_tick", 0);
    let _mx = _sb_p.getInt("sb_last_enemy_mortar_x");
    let _mz = _sb_p.getInt("sb_last_enemy_mortar_z");
    let _stArt = _sb_wfStore();
    let _topo = _sb_wfGetCachedTopo() || _sb_loadWarfrontTopology(_sb_p, _sb_lvl);
    if (_topo && Array.isArray(_topo.edges)) {
      for (let _ei = 0; _ei < _topo.edges.length; _ei++) {
        let _ed = _topo.edges[_ei];
        if (!_ed) continue;
        let _meta = _sb_hydrateWarfrontRoadMeta(_sb_p, _ed.key);
        let _lvE = (_ed.lv !== undefined) ? Number(_ed.lv) : _meta.lv;
        let _sevE = (_ed.severed !== undefined) ? Boolean(_ed.severed) : _meta.severed;
        if (_lvE < 2 || _sevE) continue;
        let _dHit = 1e9;
        if (Array.isArray(_ed.samples) && _ed.samples.length > 0) {
          for (let _si = 0; _si < _ed.samples.length; _si += 4) {
            let _dS = Math.hypot(_mx - Number(_ed.samples[_si].x), _mz - Number(_ed.samples[_si].z));
            if (_dS < _dHit) _dHit = _dS;
          }
        } else {
          let _geom = _sb_computeBezierRoadGeometry(_topo, _ed, _sb_p);
          if (_geom) _dHit = Math.hypot(_mx - _geom.midX, _mz - _geom.midZ);
        }
        if (_dHit <= 48.0) {
          let _curHp = (_ed.hp !== undefined) ? Number(_ed.hp) : _meta.hp;
          let _newHp = Math.max(0, _curHp - 35);
          _ed.hp = _newHp;
          _ed.severed = (_newHp === 0);
          _sb_p.putInt("sb_wf_road_hp_" + _ed.key, _newHp);
          _sb_p.putBoolean("sb_wf_road_severed_" + _ed.key, _ed.severed);
          if (_stArt) {
            try {
              if (_sb_lvl) _stArt.setTopologyJsonAndFlush(_sb_lvl, JSON.stringify(_topo));
              else _stArt.setTopologyJson(JSON.stringify(_topo));
            } catch (_eArtSt) {}
          }
          if (_ed.severed) {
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

var _sb_m4WfHooksBound = false;
function _sb_registerM4WarfrontHooks() {
  if (_sb_m4WfHooksBound) return;
  _sb_m4WfHooksBound = true;
  try {
    if (typeof _SB_HOOKS === "object" && _SB_HOOKS && Array.isArray(_SB_HOOKS.serverTick)) {
      _SB_HOOKS.serverTick.push(function (_evOrSrv, _lvlOpt, _pOpt, _tickOpt) {
        try {
          let _srv = _lvlOpt ? _evOrSrv : (_evOrSrv && _evOrSrv.server ? _evOrSrv.server : null);
          if (!_srv) return;
          let _lvl = _lvlOpt || _srv.overworld();
          let _p = _pOpt || _srv.persistentData;
          let _tick = (_tickOpt !== undefined) ? Number(_tickOpt) : Number(_srv.tickCount);
          if (!_lvl || !_p) return;
          let _stTick = _sb_wfStore();
          if (!_stTick || Number(_stTick.getPhase()) < 1) return;
          if (_p.getBoolean("sb_paused") || _p.getBoolean("sb_empty_paused") || _p.getBoolean("sb_afk_paused") || _p.getBoolean("sb_victory")) return;
          if (_tick % 4 === 0) {
            _sb_wfTickChunkPasses(_srv, _lvl);
          }
        } catch (_eTickPass) {}
      });
    }
  } catch (_eHookReg) {}

  try {
    if (typeof _SB_TERMINAL_HANDLERS === "object" && _SB_TERMINAL_HANDLERS) {
      let _m4RoadActions = ["widen_edge", "widen_lane", "inspect_damaged"];
      for (let _ai = 0; _ai < _m4RoadActions.length; _ai++) {
        let _actName = _m4RoadActions[_ai];
        _SB_TERMINAL_HANDLERS["sand_table:" + _actName] = function (_srv, _lvl, _p, _player, _req) {
          let _r = (_req && typeof _req === "object") ? _req : {};
          let _a0 = (_r.arg0 !== undefined) ? _r.arg0 : ((_r.edge !== undefined) ? _r.edge : (_r.lane !== undefined ? _r.lane : ""));
          let _a1 = (_r.arg1 !== undefined) ? _r.arg1 : "";
          return _sb_wfHandleSandTableRoadAction(_srv, _lvl, _player, _actName, _a0, _a1);
        };
      }
    }
  } catch (_eTermReg) {}
}

_sb_registerM4WarfrontHooks();
try {
  ServerEvents.loaded(function () { _sb_registerM4WarfrontHooks(); });
  ServerEvents.tick(function (_ev) {
    _sb_registerM4WarfrontHooks();
    try {
      let _srv = _ev.server;
      if (!_srv || typeof _SB_HOOKS === "object") return;
      let _p = _srv.persistentData;
      if (!_p || _p.getBoolean("sb_paused") || _p.getBoolean("sb_empty_paused") || _p.getBoolean("sb_afk_paused") || _p.getBoolean("sb_victory")) return;
      let _stFb = _sb_wfStore();
      if (!_stFb || Number(_stFb.getPhase()) < 1) return;
      let _lvl = _srv.getLevel("minecraft:overworld");
      if (_lvl && (Number(_srv.tickCount) % 4 === 0)) _sb_wfTickChunkPasses(_srv, _lvl);
    } catch (_eTickFb) {}
  });
} catch (_eEvtM4) {}
