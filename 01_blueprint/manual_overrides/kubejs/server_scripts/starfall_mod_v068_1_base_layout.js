// Priority: 1
// Starfall Bastion v0.68.1 Systems (Base Facility Grounding & Non-Overlap Patch #1/3):
// 1. Canonical non-overlapping courtyard & 2F HQ rooftop layout offsets + /bastion layout_check

function _sb_v681_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_getFacilityLayoutCoords() {
  return {
    medic: { x: 8, y: 0, z: 8 },
    tempad: { x: -3, y: 0, z: 8 },
    mffs: { x: 11, y: 0, z: -8 },
    quartermaster: { x: 4, y: 0, z: -4 },
    commander: { x: -3, y: 0, z: 3 },
    engineer: { x: 8, y: 0, z: 4 },
    techTrader: { x: 8, y: 0, z: -4 },
    shipyard: { x: -8, y: 0, z: 8 },
    droneHangar: { x: -9, y: 9, z: -11 },
    stellarCannon: { x: -13, y: 9, z: -9 },
    weatherShield: { x: -13, y: 9, z: -12 }
  };
}

function _sb_v681_manhattan(_a, _b) {
  return Math.abs(_a.x - _b.x) + Math.abs(_a.z - _b.z);
}

function _sb_v681_inHqRoof(_pt) {
  return _pt.y === 9 && _pt.x >= -14 && _pt.x <= -6 && _pt.z >= -14 && _pt.z <= -8;
}

function _sb_cmdLayoutCheck(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_layout_check_views")) + 1;
  let _prev = String(_p.getString("sb_layout_check_last") || "");
  let _c = _sb_getFacilityLayoutCoords();

  let _tpMedicSep = _sb_v681_manhattan(_c.tempad, _c.medic);
  let _tpShipSep = _sb_v681_manhattan(_c.tempad, _c.shipyard);
  let _tpCmdSep = _sb_v681_manhattan(_c.tempad, _c.commander);
  let _mffsQmSep = _sb_v681_manhattan(_c.mffs, _c.quartermaster);
  let _roofOk = _sb_v681_inHqRoof(_c.droneHangar) && _sb_v681_inHqRoof(_c.stellarCannon) && _sb_v681_inHqRoof(_c.weatherShield);
  let _roofSep = Math.min(
    _sb_v681_manhattan(_c.droneHangar, _c.stellarCannon),
    _sb_v681_manhattan(_c.droneHangar, _c.weatherShield),
    _sb_v681_manhattan(_c.stellarCannon, _c.weatherShield)
  );

  let _allClear = (_tpMedicSep >= 11 && _tpShipSep >= 5 && _tpCmdSep >= 5 && _mffsQmSep >= 8 && _roofOk && _roofSep >= 3);
  let _snap = "tp_medic_sep=" + _tpMedicSep + "|mffs_qm_sep=" + _mffsQmSep + "|roof_grounded=" + _roofOk + "|clear=" + _allClear;

  _p.putInt("sb_layout_check_views", _views);
  _p.putString("sb_layout_check_last", _snap);

  _sb_v681_msg(
    _pl,
    "§b[基地設施防重疊與著陸稽核 #" + _views + "] §f" +
    "Tempad(-3,+8)⇄醫護官(+8,+8) 距=§a" + _tpMedicSep + "格§f｜" +
    "MFFS(+11,-8)⇄軍需官(+4,-4) 距=§a" + _mffsQmSep + "格§f｜" +
    "無人機機庫(-9,+9,-11)／恆星砲(-13,+9,-9)／氣象盾(-13,+9,-12) 實心2F屋頂支撐=§a" + (_roofOk ? "已貼合" : "懸空") + "§f" +
    (_prev.length < 0 ? _prev : "")
  );

  return {
    ok: _allClear,
    views: _views,
    snap: _snap,
    tpMedicSep: _tpMedicSep,
    mffsQmSep: _mffsQmSep,
    roofOk: _roofOk,
    roofSep: _roofSep
  };
}
