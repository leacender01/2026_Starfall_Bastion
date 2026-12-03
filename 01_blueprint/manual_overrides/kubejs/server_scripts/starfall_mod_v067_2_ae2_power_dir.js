// Priority: 1
// Starfall Bastion v0.67.2 Systems (Playtest Fixes Patch #2/3):
// 1. B1 AE2 Power Grid Feed Sync (eliminates dual crystal_resonance_generator lock & energizes B1 AE2 on power_grid upgrade)
// 2. Human-Readable 8-Direction Compass & Distance Formatter (_sb_formatDirFromCore) + /bastion ae2_power

function _sb_v672_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_syncAe2PowerFeed(_srv, _lvl, _p, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "invalid_ctx" };
  if (!_p.getBoolean("sb_ae2_unlocked")) {
    return { ok: false, reason: "ae2_locked" };
  }
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _by = _cy - 6;
  let _bz = _cz - 7;

  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  try {
    if (!_lvl.isLoaded(new _Pos(_cx - 4, _by, _bz)) || !_lvl.isLoaded(new _Pos(_cx, _by, _bz))) {
      return { ok: false, reason: "unloaded" };
    }
  } catch (_eLd) {
    return { ok: false, reason: "load_check_failed" };
  }

  let _plv = Math.max(0, _p.getInt("sb_power_lv"));
  let _tick = Number(_srv.tickCount || 0);
  let _blackout = (_p.getInt("sb_power_blackout_until") > _tick);
  let _wantSrc = (_plv >= 1)
    ? (_blackout ? "ae2:energy_cell" : "ae2:creative_energy_cell")
    : "ae2:crystal_resonance_generator";

  let _srcBlk = _lvl.getBlock(_cx - 4, _by, _bz);
  let _cellBlk = _lvl.getBlock(_cx, _by, _bz);
  let _curSrcId = String(_srcBlk.id || "");
  let _curCellId = String(_cellBlk.id || "");
  let _changed = false;

  if (_curCellId !== "ae2:dense_energy_cell") {
    _cellBlk.set("ae2:dense_energy_cell");
    _changed = true;
  }
  if (_force || _curSrcId !== _wantSrc) {
    _srcBlk.set(_wantSrc);
    _changed = true;
  }

  let _driveCells = 0;
  let _driveBlkId = String(_lvl.getBlock(_cx - 1, _by, _bz).id || "");
  if (_driveBlkId === "ae2:drive" && typeof _sb_ensureAe2DriveCells === "function") {
    _driveCells = _sb_ensureAe2DriveCells(_lvl, _cx - 1, _by, _bz, "ae2:item_storage_cell_64k", 4);
  }

  let _prevSyncLv = Number(_p.getInt("sb_ae2_power_synced_lv"));
  if (_changed || _force || _prevSyncLv !== _plv) {
    _p.putInt("sb_ae2_power_synced_lv", _plv);
    _p.putInt("sb_ae2_power_syncs", Math.max(0, _p.getInt("sb_ae2_power_syncs")) + 1);
  }

  return {
    ok: true,
    powerLv: _plv,
    blackout: _blackout,
    sourceBlock: String(_lvl.getBlock(_cx - 4, _by, _bz).id || ""),
    cellBlock: String(_lvl.getBlock(_cx, _by, _bz).id || ""),
    driveCells: _driveCells,
    changed: _changed,
    syncs: Number(_p.getInt("sb_ae2_power_syncs")),
    syncedLv: Number(_p.getInt("sb_ae2_power_synced_lv"))
  };
}

function _sb_formatDirFromCore(_p, _tx, _tz, _lane) {
  if (!_p) return "(" + Math.round(Number(_tx || 0)) + ", " + Math.round(Number(_tz || 0)) + ")";
  let _cx = Number(_p.getInt("sb_core_x"));
  let _cz = Number(_p.getInt("sb_core_z"));
  let _dx = Number(_tx || 0) - _cx;
  let _dz = Number(_tz || 0) - _cz;
  let _dist = Math.round(Math.hypot(_dx, _dz));

  let _compassNames = ["東方", "東南方", "南方", "西南方", "西方", "西北方", "北方", "東北方"];
  let _deg = ((Math.atan2(_dz, _dx) * 180.0 / Math.PI) + 360.0) % 360.0;
  let _dirIdx = Math.round(_deg / 45.0) % 8;
  let _compass = (_dist < 4) ? "基地核心旁" : ("基地" + _compassNames[_dirIdx]);

  let _laneMap = {
    center: "中路",
    east: "東路",
    south: "南路",
    north: "北路",
    west: "西路"
  };
  let _laneKey = String(_lane || "").trim().toLowerCase();
  let _laneTxt = _laneMap[_laneKey] || (_laneKey ? _laneKey : "外圍");

  try {
    _p.putInt("sb_dir_alert_checks", Math.max(0, _p.getInt("sb_dir_alert_checks")) + 1);
  } catch (_eDa) {}

  return _compass + "約 " + _dist + " 格（" + _laneTxt + "）";
}

function _sb_cmdAe2Power(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").trim().toLowerCase();
  let _force = (_m === "sync" || _m === "force");
  let _res = _sb_syncAe2PowerFeed(_srv, _lvl, _p, _force);
  let _syncedLv = Number(_p.getInt("sb_ae2_power_synced_lv"));
  let _syncs = Number(_p.getInt("sb_ae2_power_syncs"));
  let _dirChecks = Number(_p.getInt("sb_dir_alert_checks"));
  let _sampleDir = _sb_formatDirFromCore(_p, _p.getInt("sb_core_x") + 160, _p.getInt("sb_core_z") + 160, "center");

  _sb_v672_msg(
    _pl,
    "§b[AE2 供電與據點方位診斷] §funlocked=§e" + Boolean(_p.getBoolean("sb_ae2_unlocked")) +
    "§f｜電網Lv=§e" + Math.max(0, _p.getInt("sb_power_lv")) +
    "§f｜同步Lv=§a" + _syncedLv +
    "§f｜供電方塊=§a" + (_res.sourceBlock || _res.reason) +
    "§f｜副單元=§a" + (_res.cellBlock || "-") +
    "§f｜同步次數=§e" + _syncs +
    "§f｜方位格式示例=§b" + _sampleDir + " §7(累計檢查 " + _dirChecks + ")"
  );
  return {
    ok: Boolean(_res.ok || !_p.getBoolean("sb_ae2_unlocked")),
    res: _res,
    syncedLv: _syncedLv,
    syncs: _syncs,
    dirChecks: _dirChecks,
    sampleDir: _sampleDir
  };
}

ServerEvents.tick(_sb_ev => {
  let _srv = _sb_ev.server;
  if (!_srv || (_srv.tickCount % 100 !== 0)) return;
  let _p = _srv.persistentData;
  if (!_p || !_p.getBoolean("sb_ae2_unlocked")) return;
  try {
    let _lvl = _srv.overworld();
    if (_lvl) _sb_syncAe2PowerFeed(_srv, _lvl, _p, false);
  } catch (_eAeTick) {}
});
