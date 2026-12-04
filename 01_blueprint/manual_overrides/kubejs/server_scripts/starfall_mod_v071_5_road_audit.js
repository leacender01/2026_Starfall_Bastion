// Priority: 1
// Starfall Bastion v0.71.5 UX Polish (M2 expanded): full 5x4 road clearance audit & cleanup
// Extends /bastion road_status with a real in-world 5-wide x 4-tall scan of every 1-block column
// along warfront lanes PLUS cardinal base avenues & gate causeways (dist = 4 .. wallR + 10).

const _SB_NATURAL_ROAD_EXACT = {
  "minecraft:dirt": true,
  "minecraft:grass_block": true,
  "minecraft:coarse_dirt": true,
  "minecraft:rooted_dirt": true,
  "minecraft:podzol": true,
  "minecraft:mycelium": true,
  "minecraft:mud": true,
  "minecraft:muddy_mangrove_roots": true,
  "minecraft:mangrove_roots": true,
  "minecraft:sand": true,
  "minecraft:red_sand": true,
  "minecraft:gravel": true,
  "minecraft:clay": true,
  "minecraft:dirt_path": true,
  "minecraft:farmland": true,
  "minecraft:stone": true,
  "minecraft:cobblestone": true,
  "minecraft:mossy_cobblestone": true,
  "minecraft:deepslate": true,
  "minecraft:cobbled_deepslate": true,
  "minecraft:tuff": true,
  "minecraft:andesite": true,
  "minecraft:diorite": true,
  "minecraft:granite": true,
  "minecraft:calcite": true,
  "minecraft:dripstone_block": true,
  "minecraft:pointed_dripstone": true,
  "minecraft:netherrack": true,
  "minecraft:basalt": true,
  "minecraft:smooth_basalt": true,
  "minecraft:blackstone": true,
  "minecraft:soul_sand": true,
  "minecraft:soul_soil": true,
  "minecraft:snow": true,
  "minecraft:snow_block": true,
  "minecraft:powder_snow": true,
  "minecraft:ice": true,
  "minecraft:packed_ice": true,
  "minecraft:blue_ice": true,
  "minecraft:moss_block": true,
  "minecraft:moss_carpet": true,
  "minecraft:bamboo": true,
  "minecraft:cactus": true,
  "minecraft:sugar_cane": true,
  "minecraft:vine": true,
  "minecraft:glow_lichen": true,
  "minecraft:short_grass": true,
  "minecraft:tall_grass": true,
  "minecraft:fern": true,
  "minecraft:large_fern": true,
  "minecraft:dead_bush": true,
  "minecraft:azalea": true,
  "minecraft:flowering_azalea": true,
  "minecraft:azalea_leaves": true,
  "minecraft:flowering_azalea_leaves": true,
  "minecraft:sweet_berry_bush": true,
  "minecraft:brown_mushroom": true,
  "minecraft:red_mushroom": true,
  "minecraft:brown_mushroom_block": true,
  "minecraft:red_mushroom_block": true,
  "minecraft:mushroom_stem": true,
  "minecraft:crimson_stem": true,
  "minecraft:warped_stem": true,
  "minecraft:crimson_hyphae": true,
  "minecraft:warped_hyphae": true,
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
  "minecraft:wither_rose": true,
  "minecraft:sunflower": true,
  "minecraft:lilac": true,
  "minecraft:rose_bush": true,
  "minecraft:peony": true,
  "minecraft:pink_petals": true,
  "minecraft:pitcher_plant": true,
  "minecraft:torchflower": true,
  "minecraft:spore_blossom": true,
  "minecraft:seagrass": true,
  "minecraft:tall_seagrass": true,
  "minecraft:kelp": true,
  "minecraft:kelp_plant": true,
  "minecraft:lily_pad": true,
  "minecraft:hanging_roots": true,
  "minecraft:small_dripleaf": true,
  "minecraft:big_dripleaf": true,
  "minecraft:big_dripleaf_stem": true,
  "minecraft:weeping_vines": true,
  "minecraft:weeping_vines_plant": true,
  "minecraft:twisting_vines": true,
  "minecraft:twisting_vines_plant": true,
  "minecraft:cave_vines": true,
  "minecraft:cave_vines_plant": true,
  "minecraft:pumpkin": true,
  "minecraft:melon": true,
  "minecraft:cocoa": true,
  "minecraft:bee_nest": true,
  "minecraft:cobweb": true
};

const _SB_ROAD_PASSABLE_HINTS = ["air", "torch", "rail", "pressure_plate", "button", "sign", "banner"];

function _sb_isRoadPassableHint(_id) {
  let _s = String(_id || "");
  for (let _i = 0; _i < _SB_ROAD_PASSABLE_HINTS.length; _i++) {
    if (_s.indexOf(_SB_ROAD_PASSABLE_HINTS[_i]) >= 0) return true;
  }
  return false;
}

function _sb_isNaturalRoadClutter(_id) {
  let _s = String(_id || "");
  if (!_s || _s === "minecraft:air" || _s === "minecraft:cave_air" || _s === "minecraft:void_air") {
    return false;
  }
  if (_s === "superbwarfare:barbed_wire" || _s === "spikyspikes:iron_spike") {
    return true;
  }
  if (_SB_NATURAL_ROAD_EXACT[_s] === true) {
    return true;
  }
  if (_s.indexOf("minecraft:") === 0) {
    let _path = _s.slice(10);
    if (_path.indexOf("stripped_") === 0) return false;
    if (_path.slice(-4) === "_log" || _path.slice(-5) === "_wood" ||
        _path.slice(-7) === "_leaves" || _path.slice(-8) === "_sapling" ||
        _path.slice(-9) === "_mushroom" || _path.slice(-7) === "_flower" ||
        _path.slice(-6) === "_tulip") {
      return true;
    }
  }
  return false;
}

function _sb_roadBlocksMotion(_lvl, _x, _y, _z) {
  let _blk = _lvl.getBlock(_x, _y, _z);
  let _id = String(_blk.id || "");
  if (_id === "minecraft:air" || _id === "minecraft:cave_air" || _id === "minecraft:void_air") {
    return { blocked: false, natural: false, id: _id };
  }
  if (_sb_isNaturalRoadClutter(_id)) {
    return { blocked: true, natural: true, id: _id };
  }
  if (_sb_isRoadPassableHint(_id)) {
    return { blocked: false, natural: false, id: _id };
  }
  try {
    return { blocked: Boolean(_blk.blockState.blocksMotion()), natural: false, id: _id };
  } catch (_eBm) {
    return { blocked: false, natural: false, id: _id };
  }
}

function _sb_isProtectedRoadBlock(_p, _bx, _by, _bz, _id, _perp, _dy, _isBridge, _ops) {
  let _s = String(_id || "");
  if (_dy === 0 && _s.indexOf("_slab") >= 0) return true;
  if (_s === "minecraft:iron_door" || _s === "oritech:tech_door" || _s === "oritech:tech_door_hinge" ||
      _s === "oritech:hangar_door" || _s === "oritech:hangar_door_helper" || _s.indexOf("mcwdoors:") === 0) {
    return true;
  }
  if (_s.indexOf("securitycraft:") === 0) {
    return true;
  }
  if (_isBridge && Math.abs(_perp) >= 1 && (_s === "minecraft:deepslate_brick_wall" || _s === "minecraft:cobblestone_wall" ||
      _s === "minecraft:sea_lantern" || _s === "mcwlights:square_wall_lamp" || _s === "minecraft:polished_deepslate")) {
    return true;
  }
  if (Math.abs(_perp) === 2 && _dy === 0 && (_s === "minecraft:sea_lantern" || _s === "minecraft:glowstone")) {
    return true;
  }
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _wlv = Math.max(1, Number(_p.getInt("sb_wall_lv") || 0));
  let _wallR = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(_wlv) : 22;
  if (_by === (_cy + 3) && (_s === "minecraft:sea_lantern" || _s === "minecraft:glowstone")) {
    if ((Math.abs(_bx - _cx) === (_wallR + 1) && Math.abs(_bz - _cz) <= 1) ||
        (Math.abs(_bz - _cz) === (_wallR + 1) && Math.abs(_bx - _cx) <= 1)) {
      return true;
    }
  }
  if (Math.abs(_bx - _cx) <= 2 && Math.abs(_bz - _cz) <= 2) return true;
  if (Math.abs(_bx - (_cx - 3)) <= 1 && Math.abs(_bz - (_cz + 3)) <= 1) return true; // Commander booth
  if (Math.abs(_bx - (_cx + 4)) <= 1 && Math.abs(_bz - (_cz - 4)) <= 1) return true; // Quartermaster booth
  if (_bx >= (_cx + 2) && _bx <= (_cx + 4) && _bz >= (_cz + 2) && _bz <= (_cz + 7) && _by >= (_cy - 6) && _by <= (_cy + 3)) return true; // B1 Stairwell Hood
  if (typeof _sb_isVaultProtectedBlock === "function" && _sb_isVaultProtectedBlock(_p, _bx, _by, _bz)) return true;
  if (_p.getInt("sb_power_lv") > 0 && _p.getInt("sb_power_built_lv") > 0) {
    if (Math.abs(_bx - _p.getInt("sb_power_x")) <= 3 && Math.abs(_bz - _p.getInt("sb_power_z")) <= 3) return true;
  }
  if (typeof _sb_isProtectedMinerRigCoord === "function" && _sb_isProtectedMinerRigCoord(_p, _bx, _bz)) return true;
  if (typeof _sb_isInnerOrePad === "function" && _sb_isInnerOrePad(_bx - _cx, _bz - _cz)) return true;
  if (_s === "superbwarfare:barbed_wire" || _s === "spikyspikes:iron_spike") {
    if (Math.abs(_bx - _cx) > 2 && Math.abs(_bz - _cz) > 2) {
      if (Math.abs(Math.abs(_bx - _cx) - _wallR) <= 4 || Math.abs(Math.abs(_bz - _cz) - _wallR) <= 4 ||
          Math.abs(Math.abs(_bx - _cx) - 22) <= 3 || Math.abs(Math.abs(_bz - _cz) - 22) <= 3) {
        return true;
      }
    }
    if (_ops) {
      for (let _oiS = 0; _oiS < _ops.length; _oiS++) {
        let _opS = _ops[_oiS];
        if (Math.max(Math.abs(_bx - _opS.x), Math.abs(_bz - _opS.z)) === 12) {
          if (typeof _sb_isOutpostRoadGap === "function" && !_sb_isOutpostRoadGap(_bx - _opS.x, _bz - _opS.z, _opS.lane)) {
            return true;
          }
        }
      }
    }
  }
  if (_ops) {
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      let _op = _ops[_oi];
      if (Math.abs(_bx - _op.x) <= 1 && Math.abs(_bz - _op.z) <= 1) return true;
      if (_bx === (_op.x + 4) && _bz === (_op.z - 4)) return true;
      if (_bx >= (_op.x - 7) && _bx <= (_op.x - 6) && _bz >= (_op.z - 7) && _bz <= (_op.z - 6)) return true;
    }
  }
  return false;
}

const _SB_ROAD_PERP_ORDER = [-2, 2, -1, 1, 0];

function _sb_scanColumn5x4Helper(_srv, _lvl, _p, _ops, _seen, _res, _fix, _limit, _wx, _wy, _wz, _nx, _nz, _isBridge) {
  _res.waypoints++;
  for (let _pi = 0; _pi < _SB_ROAD_PERP_ORDER.length; _pi++) {
    let _perp = _SB_ROAD_PERP_ORDER[_pi];
    let _bx = Math.round(_wx + _nx * _perp);
    let _bz = Math.round(_wz + _nz * _perp);
    for (let _dy = 0; _dy <= 3; _dy++) {
      let _by = Math.round(_wy) + _dy;
      let _k = _bx + "," + _by + "," + _bz;
      if (_seen[_k]) continue;
      _seen[_k] = true;
      let _chk = _sb_roadBlocksMotion(_lvl, _bx, _by, _bz);
      if (!_chk.blocked) continue;
      if (_sb_isProtectedRoadBlock(_p, _bx, _by, _bz, _chk.id, _perp, _dy, _isBridge, _ops)) continue;
      _res.blocked++;
      if (_res.samples.length < 5) _res.samples.push({ x: _bx, y: _by, z: _bz, id: _chk.id });
      if (!_fix || _res.fixed >= _limit) continue;
      if (typeof _sb_isPlayerPlacedBlock === "function" && _sb_isPlayerPlacedBlock(_p, _bx, _by, _bz, _srv)) {
        _res.skippedPlayer++;
        continue;
      }
      if (!_chk.natural) continue;
      try {
        _lvl.getBlock(_bx, _by, _bz).set("minecraft:air");
        _res.fixed++;
      } catch (_eFix) {}
    }
  }
}

function _sb_resolveCardinalColumnY(_lvl, _ax, _cy, _az, _dist, _wallR) {
  let _ay = _cy;
  if (_dist > _wallR) {
    for (let _cyTry = _cy + 5; _cyTry >= _cy - 5; _cyTry--) {
      let _cid = String(_lvl.getBlock(_ax, _cyTry, _az).id || "");
      if (_cid === "minecraft:deepslate_tile_slab") { _ay = _cyTry; break; }
      if (_cid === "minecraft:gray_concrete" || _cid === "minecraft:deepslate_tiles") { _ay = _cyTry + 1; break; }
    }
  }
  return _ay;
}

/**
 * Scan every 1-block column along warfront lanes (5x4) PLUS cardinal base avenues & gate causeways
 * (dist = 4 .. wallR + 10). When _fix is true, clear natural clutter, foliage, and stray road wire/spikes.
 */
function _sb_auditRoadClearance(_srv, _lvl, _p, _fix, _maxFix) {
  let _res = { ok: true, lanes: 0, waypoints: 0, blocked: 0, fixed: 0, skippedPlayer: 0, samples: [] };
  if (!_lvl || !_p) return _res;
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _wlv = Math.max(0, Number(_p.getInt("sb_wall_lv") || 0));
  let _wallR = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(Math.max(1, _wlv)) : 22;
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
  let _limit = Math.max(0, Number(_maxFix !== undefined && _maxFix !== null ? _maxFix : 1200));
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _seen = {};

  // 1. Cardinal base avenues & gate causeways (dist = 4 .. wallR + 10)
  if (_p.getBoolean("sb_core_built") || _wlv >= 1) {
    let _cardDirs = [
      { dx: 0, dz: -1, px: 1, pz: 0 },
      { dx: 0, dz: 1, px: 1, pz: 0 },
      { dx: -1, dz: 0, px: 0, pz: 1 },
      { dx: 1, dz: 0, px: 0, pz: 1 }
    ];
    for (let _di = 0; _di < _cardDirs.length; _di++) {
      let _cd = _cardDirs[_di];
      for (let _dist = 4; _dist <= _wallR + 10; _dist++) {
        if (_wlv >= 1 && _dist === _wallR) continue; // perimeter gate doorway
        let _ax = _cx + _cd.dx * _dist;
        let _az = _cz + _cd.dz * _dist;
        if (!_lvl.isLoaded(new _Pos(_ax, 64, _az))) continue;
        let _ay = _sb_resolveCardinalColumnY(_lvl, _ax, _cy, _az, _dist, _wallR);
        _sb_scanColumn5x4Helper(_srv, _lvl, _p, _ops, _seen, _res, _fix, _limit, _ax, _ay, _az, _cd.px, _cd.pz, false);
      }
    }
  }

  // 2. Every 1-block column along warfront lanes (prefer colsByLane per-lane, fallback to waypointsByLane)
  if (typeof _sb_wfSegmentCache === "object" && _sb_wfSegmentCache) {
    let _colsObj = _sb_wfSegmentCache.colsByLane || {};
    let _wpsObj = _sb_wfSegmentCache.waypointsByLane || {};
    let _laneKeys = Object.keys(_wpsObj);
    if (_laneKeys.length === 0) _laneKeys = Object.keys(_colsObj);
    for (let _li = 0; _li < _laneKeys.length; _li++) {
      let _lnKey = _laneKeys[_li];
      let _wps = (_colsObj[_lnKey] && _colsObj[_lnKey].length > 0) ? _colsObj[_lnKey] : (_wpsObj[_lnKey] || []);
      if (_wps.length === 0) continue;
      _res.lanes++;
      for (let _wi = 0; _wi < _wps.length; _wi++) {
        let _w = _wps[_wi];
        if (!_w || _w.y === null || _w.y === undefined || isNaN(Number(_w.y))) continue;
        if (!_lvl.isLoaded(new _Pos(Math.round(_w.x), 64, Math.round(_w.z)))) continue;
        let _nx = _w.nx;
        let _nz = _w.nz;
        if (_nx === undefined || _nz === undefined) {
          let _o = _wps[_wi + 1] || _wps[_wi - 1];
          if (!_o) continue;
          let _dx = _o.x - _w.x;
          let _dz = _o.z - _w.z;
          if (_wi + 1 >= _wps.length) { _dx = -_dx; _dz = -_dz; }
          let _len = Math.max(1.0, Math.hypot(_dx, _dz));
          _nx = -_dz / _len;
          _nz = _dx / _len;
        }
        _sb_scanColumn5x4Helper(_srv, _lvl, _p, _ops, _seen, _res, _fix, _limit, _w.x, _w.y, _w.z, _nx, _nz, Boolean(_w.bridge));
      }
    }
  }
  return _res;
}

var _sb_roadCleanState = null;

function _sb_stepRoadCleanV1(_srv, _lvl, _p) {
  if (!_lvl || !_p) return false;
  if (_p.getBoolean("sb_road_clean_v1")) return true;
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _wKey = _cx + "," + _cy + "," + _cz;
  if (!_sb_roadCleanState || _sb_roadCleanState.worldKey !== _wKey) {
    _sb_roadCleanState = {
      worldKey: _wKey,
      cardDirIdx: 0,
      cardDist: 4,
      cardDone: false,
      wfIdxByLane: {},
      totalFixed: 0
    };
  }
  let _st = _sb_roadCleanState;
  let _wlv = Math.max(0, Number(_p.getInt("sb_wall_lv") || 0));
  let _wallR = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(Math.max(1, _wlv)) : 22;
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _res = { waypoints: 0, blocked: 0, fixed: 0, skippedPlayer: 0, samples: [] };
  let _seen = {};
  let _maxFixTick = 64;
  let _maxColsTick = 32;

  if (!_st.cardDone && (_p.getBoolean("sb_core_built") || _wlv >= 1)) {
    let _cardDirs = [
      { dx: 0, dz: -1, px: 1, pz: 0 },
      { dx: 0, dz: 1, px: 1, pz: 0 },
      { dx: -1, dz: 0, px: 0, pz: 1 },
      { dx: 1, dz: 0, px: 0, pz: 1 }
    ];
    while (_st.cardDirIdx < _cardDirs.length && _res.waypoints < _maxColsTick && _res.fixed < _maxFixTick) {
      let _cd = _cardDirs[_st.cardDirIdx];
      let _dist = _st.cardDist;
      if (_dist > _wallR + 10) {
        _st.cardDirIdx++;
        _st.cardDist = 4;
        continue;
      }
      if (!(_wlv >= 1 && _dist === _wallR)) {
        let _ax = _cx + _cd.dx * _dist;
        let _az = _cz + _cd.dz * _dist;
        if (_lvl.isLoaded(new _Pos(_ax, 64, _az))) {
          let _ay = _sb_resolveCardinalColumnY(_lvl, _ax, _cy, _az, _dist, _wallR);
          _sb_scanColumn5x4Helper(_srv, _lvl, _p, _ops, _seen, _res, true, _maxFixTick, _ax, _ay, _az, _cd.px, _cd.pz, false);
          if (_res.fixed >= _maxFixTick) {
            break;
          }
        }
      }
      _st.cardDist++;
    }
    if (_st.cardDirIdx >= _cardDirs.length && _res.fixed < _maxFixTick) {
      _st.cardDone = true;
    }
  } else if (!_p.getBoolean("sb_core_built") && _wlv < 1) {
    _st.cardDone = true;
  }

  let _colsObj = (typeof _sb_wfSegmentCache === "object" && _sb_wfSegmentCache && _sb_wfSegmentCache.colsByLane)
    ? _sb_wfSegmentCache.colsByLane
    : null;
  let _populatedLanes = 0;
  let _allPresentLanesDone = true;
  let _waitingUnbuiltLoadedLane = false;

  if (_colsObj) {
    let _laneKeys = Object.keys(_colsObj);
    for (let _li = 0; _li < _laneKeys.length; _li++) {
      let _ln = _laneKeys[_li];
      let _arr = _colsObj[_ln];
      if (!_arr || _arr.length === 0) continue;
      _populatedLanes++;
      let _wi = Number(_st.wfIdxByLane[_ln] || 0);
      while (_wi < _arr.length && _res.waypoints < _maxColsTick && _res.fixed < _maxFixTick) {
        let _w = _arr[_wi];
        if (!_w || _w.y === null || _w.y === undefined || isNaN(Number(_w.y))) {
          _wi++;
          continue;
        }
        if (!_lvl.isLoaded(new _Pos(Math.round(_w.x), 64, Math.round(_w.z)))) {
          _wi++;
          continue;
        }
        let _nx = _w.nx;
        let _nz = _w.nz;
        if (_nx === undefined || _nz === undefined) {
          let _o = _arr[_wi + 1] || _arr[_wi - 1];
          if (!_o) {
            _wi++;
            continue;
          }
          let _dx = _o.x - _w.x;
          let _dz = _o.z - _w.z;
          if (_wi + 1 >= _arr.length) { _dx = -_dx; _dz = -_dz; }
          let _len = Math.max(1.0, Math.hypot(_dx, _dz));
          _nx = -_dz / _len;
          _nz = _dx / _len;
        }
        _sb_scanColumn5x4Helper(_srv, _lvl, _p, _ops, _seen, _res, true, _maxFixTick, _w.x, _w.y, _w.z, _nx, _nz, Boolean(_w.bridge));
        if (_res.fixed >= _maxFixTick) {
          break;
        }
        _wi++;
      }
      _st.wfIdxByLane[_ln] = _wi;
      if (_wi < _arr.length) {
        _allPresentLanesDone = false;
      }
    }

    if (_populatedLanes > 0 && _ops && _ops.length > 0) {
      let _expectedLanes = ["center", "east", "south", "north", "west"];
      for (let _ei = 0; _ei < _expectedLanes.length; _ei++) {
        let _eln = _expectedLanes[_ei];
        let _earr = _colsObj[_eln];
        if (_earr && _earr.length > 0) continue;
        for (let _oi = 0; _oi < _ops.length; _oi++) {
          let _op = _ops[_oi];
          if (_op.lane === _eln && Math.hypot(_op.x - _cx, _op.z - _cz) <= 265.0) {
            if (_lvl.isLoaded(new _Pos(_op.x, 64, _op.z))) {
              _waitingUnbuiltLoadedLane = true;
            }
            break;
          }
        }
        if (_waitingUnbuiltLoadedLane) break;
      }
    }

    if (!_waitingUnbuiltLoadedLane && typeof _sb_wfSegmentCache === "object" && _sb_wfSegmentCache && _sb_wfSegmentCache.segs) {
      let _segsObj = _sb_wfSegmentCache.segs;
      let _segKeys = Object.keys(_segsObj);
      if (_segKeys.length > 0) {
        let _matchedSegKeys = {};
        if (typeof _sb_getWarfrontLaneRoutes === "function") {
          let _rx = _p.getInt("sb_citadel_x");
          let _rz = _p.getInt("sb_citadel_z");
          let _routes = _sb_getWarfrontLaneRoutes(_p, _ops, _cx, _cy, _cz, _rx, _rz, _lvl);
          let _pls = _srv ? _srv.players : null;
          let _isPointNearActive = function (_pt) {
            if (Math.hypot(_pt.x - _cx, _pt.z - _cz) <= 360.0) return true;
            if (_pls) {
              for (let _pi = 0; _pi < _pls.size(); _pi++) {
                let _pl = _pls.get(_pi);
                if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
                let _d2 = Math.pow(Number(_pl.x) - _pt.x, 2) + Math.pow(Number(_pl.z) - _pt.z, 2);
                if (_d2 <= (360 * 360)) return true;
              }
            }
            return false;
          };
          let _routeLanes = ["center", "east", "south", "north", "west"];
          for (let _rli = 0; _rli < _routeLanes.length && !_waitingUnbuiltLoadedLane; _rli++) {
            let _rln = _routeLanes[_rli];
            let _pts = _routes[_rln];
            if (!_pts || _pts.length < 2) continue;
            for (let _rsi = 0; _rsi < _pts.length - 1; _rsi++) {
              let _segKey = _rln + "_" + _rsi;
              let _seg = _segsObj[_segKey];
              if (!_seg) continue;
              _matchedSegKeys[_segKey] = true;
              if (_seg.done === true) continue;
              let _A = _pts[_rsi];
              let _B = _pts[_rsi + 1];
              let _steps = (_seg.steps !== undefined && _seg.steps !== null)
                ? Math.max(1, Number(_seg.steps))
                : Math.max(1, Math.round(Math.hypot(_B.x - _A.x, _B.z - _A.z)));
              let _cur = Number(_seg.cursor || 0);
              if (_cur > _steps) continue;
              if (!_isPointNearActive(_A) && !_isPointNearActive(_B)) continue;
              if (_A.opIdx >= 0 && (_A.yHint === null || _A.yHint === undefined) && !_p.contains("sb_wf_y_" + _A.opIdx)) {
                if (!_lvl.isLoaded(new _Pos(_A.x, 64, _A.z))) continue;
              }
              let _remSteps = _steps - _cur;
              if (_B.opIdx >= 0 && (_B.yHint === null || _B.yHint === undefined) && !_p.contains("sb_wf_y_" + _B.opIdx) && _remSteps <= 64) {
                if (!_lvl.isLoaded(new _Pos(_B.x, 64, _B.z))) continue;
              }
              let _t = _cur / _steps;
              let _wx = Math.round(_A.x + (_B.x - _A.x) * _t);
              let _wz = Math.round(_A.z + (_B.z - _A.z) * _t);
              if (_lvl.isLoaded(new _Pos(_wx, 64, _wz)) &&
                  _lvl.isLoaded(new _Pos(_wx + 3, 64, _wz + 3)) &&
                  _lvl.isLoaded(new _Pos(_wx - 3, 64, _wz - 3))) {
                _waitingUnbuiltLoadedLane = true;
                break;
              }
            }
          }
        }
        if (!_waitingUnbuiltLoadedLane) {
          for (let _ski = 0; _ski < _segKeys.length; _ski++) {
            let _sk = _segKeys[_ski];
            if (_matchedSegKeys[_sk]) continue;
            let _seg = _segsObj[_sk];
            if (!_seg || _seg.done === true || typeof _seg.steps !== "number") continue;
            let _cur = Number(_seg.cursor || 0);
            if (_cur > _seg.steps) continue;
            if (_seg.x !== undefined && _seg.z !== undefined) {
              if (!_lvl.isLoaded(new _Pos(Math.round(_seg.x), 64, Math.round(_seg.z)))) continue;
            }
            _waitingUnbuiltLoadedLane = true;
            break;
          }
        }
      }
    }
  }

  _st.totalFixed += _res.fixed;
  if (_st.cardDone && _populatedLanes > 0 && _allPresentLanesDone && !_waitingUnbuiltLoadedLane && _res.fixed < _maxFixTick) {
    _p.putBoolean("sb_road_clean_v1", true);
    return true;
  }
  return false;
}

function _sb_cmdRoadClearanceFix(_srv, _lvl, _p, _pl) {
  let _nowTick = Number(_srv.tickCount);
  let _cdKey = "sb_road_fix_cd_tick";
  if (_p.getInt(_cdKey) > _nowTick) {
    let _sec = Math.ceil((_p.getInt(_cdKey) - _nowTick) / 20);
    if (_pl) _pl.tell("§e[道路清障] §f冷卻中，請 §b" + _sec + " 秒§f 後再試。");
    return { ok: false, cooldown: _sec };
  }
  _p.putInt(_cdKey, _nowTick + 200);
  let _r = _sb_auditRoadClearance(_srv, _lvl, _p, true, 1200);
  _p.putInt("sb_road_fix_total", _p.getInt("sb_road_fix_total") + _r.fixed);
  if (_pl) {
    _pl.tell("§a[道路清障] §f已完成 5×4 全線車道掃描（§e" + _r.waypoints + "§f 處斷面），清除 §a" + _r.fixed + "§f 個自然阻擋／雜草／違規拒馬" +
      (_r.skippedPlayer > 0 ? "§f；§e" + _r.skippedPlayer + "§f 個玩家方塊已保留不動" : "") + "。");
  }
  return _r;
}
