// Priority: 1
// Starfall Bastion v0.67.3 Systems (Playtest Fixes Patch #3/3):
// 1. Road Smoothness (1:3 grade + bidirectional bottom slab transitions) + Outpost Road Gap Polish (/bastion road_status)

function _sb_v673_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdRoadStatus(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_road_status_views")) + 1;
  let _prev = String(_p.getString("sb_road_status_last") || "");
  let _lanes = ["center", "east", "south", "north", "west"];
  let _segsDone = 0;
  let _segsTotal = 0;
  try {
    if (typeof _sb_wfSegmentCache === "object" && _sb_wfSegmentCache && _sb_wfSegmentCache.segs) {
      let _keys = Object.keys(_sb_wfSegmentCache.segs);
      _segsTotal = _keys.length;
      for (let _ki = 0; _ki < _keys.length; _ki++) {
        let _sg = _sb_wfSegmentCache.segs[_keys[_ki]];
        if (_sg && Number(_sg.cursor) > 0) _segsDone++;
      }
    }
  } catch (_eSg) {}
  let _gapCard = (typeof _sb_isOutpostRoadGap === "function") ? _sb_isOutpostRoadGap(0, -11, "east") : false;
  let _gapDiag = (typeof _sb_isOutpostRoadGap === "function") ? _sb_isOutpostRoadGap(-11, -11, "center") : false;
  let _snap = "grade=1:3|slab=bidirectional|gap_card=" + _gapCard + "|gap_diag=" + _gapDiag + "|lanes=" + _lanes.length;
  let _aud = null;
  try {
    if (typeof _sb_auditRoadClearance === "function") _aud = _sb_auditRoadClearance(_srv, _srv.overworld(), _p, false, 0);
  } catch (_eAud) {}
  if (_aud) _snap += "|wp=" + _aud.waypoints + "|blocked=" + _aud.blocked;
  _p.putInt("sb_road_status_views", _views);
  _p.putString("sb_road_status_last", _snap);

  let _audTxt = "";
  if (_aud) {
    if (_aud.waypoints === 0) {
      _audTxt = "§f｜5×4 全線車道檢查=§7附近尚無已載入路段";
    } else if (_aud.blocked === 0) {
      _audTxt = "§f｜5×4 全線車道檢查=§a" + _aud.waypoints + " 處斷面全部暢通";
    } else {
      let _s0 = _aud.samples[0];
      _audTxt = "§f｜5×4 車道阻擋=§c" + _aud.blocked + " 格§f（例如 §e" + _s0.x + ", " + _s0.y + ", " + _s0.z + "§f）→ 輸入 §a/bastion road_status fix§f 一鍵清除自然阻擋";
    }
  }

  _sb_v673_msg(
    _pl,
    "§b[戰線道路與哨站缺口檢核 #" + _views + "] §f坡度=§a1:3 雙向半磚緩坡§f｜哨站四向5格缺口=§a" + (_gapCard ? "已開啟" : "異常") +
    "§f｜中路對角缺口=§a" + (_gapDiag ? "已開啟" : "異常") +
    "§f｜活躍路段=§e" + _segsDone + "/" + _segsTotal + _audTxt
  );
  return {
    ok: Boolean(_gapCard && _gapDiag),
    views: _views,
    snap: _snap,
    gapCard: _gapCard,
    gapDiag: _gapDiag,
    segsDone: _segsDone,
    segsTotal: _segsTotal,
    audit: _aud
  };
}
