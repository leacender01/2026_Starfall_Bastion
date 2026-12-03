// Priority: 1
// Starfall Bastion v0.71.5 UX Polish: warfront road clearance audit & natural-obstruction cleanup
// Extends /bastion road_status with a real in-world scan of paved lane waypoints, and adds
// /bastion road_status fix to clear NATURAL obstructions (never player-placed blocks or outpost infra).

const _SB_ROAD_PASSABLE_HINTS = ["air", "short_grass", "tall_grass", "fern", "flower", "torch", "snow", "carpet", "rail", "pressure_plate", "button", "sign", "banner", "vine", "dead_bush", "sapling"];

function _sb_roadBlocksMotion(_lvl, _x, _y, _z) {
  let _blk = _lvl.getBlock(_x, _y, _z);
  let _id = String(_blk.id || "");
  try {
    return { solid: Boolean(_blk.blockState.blocksMotion()), id: _id };
  } catch (_eBm) {
    for (let _i = 0; _i < _SB_ROAD_PASSABLE_HINTS.length; _i++) {
      if (_id.indexOf(_SB_ROAD_PASSABLE_HINTS[_i]) >= 0) return { solid: false, id: _id };
    }
    return { solid: true, id: _id };
  }
}

/**
 * Scan every cached lane waypoint (spaced ~8 blocks along paved roads) for solid blocks inside the
 * 3-wide driving lane, 3 blocks tall. When _fix is true, clear only natural obstructions.
 */
function _sb_auditRoadClearance(_srv, _lvl, _p, _fix, _maxFix) {
  let _res = { ok: true, lanes: 0, waypoints: 0, blocked: 0, fixed: 0, skippedPlayer: 0, samples: [] };
  if (!_lvl || typeof _sb_wfSegmentCache !== "object" || !_sb_wfSegmentCache || !_sb_wfSegmentCache.waypointsByLane) return _res;
  let _cx = _p.getInt("sb_core_x");
  let _cz = _p.getInt("sb_core_z");
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
  let _limit = Math.max(0, Number(_maxFix || 200));
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _lanesObj = _sb_wfSegmentCache.waypointsByLane;
  let _laneKeys = Object.keys(_lanesObj);
  for (let _li = 0; _li < _laneKeys.length; _li++) {
    let _wps = _lanesObj[_laneKeys[_li]] || [];
    if (_wps.length < 2) continue;
    _res.lanes++;
    for (let _wi = 0; _wi < _wps.length; _wi++) {
      let _w = _wps[_wi];
      if (!_w || _w.y === null || _w.y === undefined || isNaN(Number(_w.y))) continue;
      if (Math.hypot(_w.x - _cx, _w.z - _cz) < 60) continue; // base interior is handled by base systems
      if (!_lvl.isLoaded(new _Pos(Math.round(_w.x), 64, Math.round(_w.z)))) continue;
      let _o = _wps[_wi + 1] || _wps[_wi - 1];
      let _dx = _o.x - _w.x;
      let _dz = _o.z - _w.z;
      if (_wi + 1 >= _wps.length) { _dx = -_dx; _dz = -_dz; }
      let _len = Math.max(1.0, Math.hypot(_dx, _dz));
      let _nx = -_dz / _len;
      let _nz = _dx / _len;
      _res.waypoints++;
      for (let _perp = -1; _perp <= 1; _perp++) {
        let _bx = Math.round(_w.x + _nx * _perp);
        let _bz = Math.round(_w.z + _nz * _perp);
        if (typeof _sb_isProtectedInfraCoord === "function" && _sb_isProtectedInfraCoord(_p, _bx, _bz, _ops)) continue;
        for (let _dy = 0; _dy <= 2; _dy++) {
          let _by = Math.round(_w.y) + _dy;
          let _chk = _sb_roadBlocksMotion(_lvl, _bx, _by, _bz);
          if (!_chk.solid) continue;
          if (_dy === 0 && _chk.id.indexOf("slab") >= 0) continue; // drivable step slab
          _res.blocked++;
          if (_res.samples.length < 3) _res.samples.push({ x: _bx, y: _by, z: _bz, id: _chk.id, lane: _laneKeys[_li] });
          if (!_fix || _res.fixed >= _limit) continue;
          if (typeof _sb_isPlayerPlacedBlock === "function" && _sb_isPlayerPlacedBlock(_p, _bx, _by, _bz, _srv)) {
            _res.skippedPlayer++;
            continue;
          }
          try {
            _lvl.getBlock(_bx, _by, _bz).set("minecraft:air");
            _res.fixed++;
          } catch (_eFix) {}
        }
      }
    }
  }
  return _res;
}

function _sb_cmdRoadClearanceFix(_srv, _lvl, _p, _pl) {
  let _nowTick = Number(_srv.tickCount);
  let _cdKey = "sb_road_fix_cd_tick";
  if (_p.getInt(_cdKey) > _nowTick) {
    let _sec = Math.ceil((_p.getInt(_cdKey) - _nowTick) / 20);
    if (_pl) _pl.tell("§e[道路清障] §f冷卻中，請 §b" + _sec + " 秒§f 後再試。");
    return { ok: false, cooldown: _sec };
  }
  _p.putInt(_cdKey, _nowTick + 1200);
  let _r = _sb_auditRoadClearance(_srv, _lvl, _p, true, 200);
  _p.putInt("sb_road_fix_total", _p.getInt("sb_road_fix_total") + _r.fixed);
  if (_pl) {
    _pl.tell("§a[道路清障] §f已掃描 §e" + _r.waypoints + "§f 個路段檢查點，清除 §a" + _r.fixed + "§f 個自然阻擋方塊" +
      (_r.skippedPlayer > 0 ? "§f；§e" + _r.skippedPlayer + "§f 個是玩家放置的方塊，已保留不動" : "") + "。");
  }
  return _r;
}
