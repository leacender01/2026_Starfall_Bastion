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
  _p.putInt("sb_road_status_views", _views);
  _p.putString("sb_road_status_last", _snap);

  _sb_v673_msg(
    _pl,
    "§b[戰線道路與哨站缺口檢核 #" + _views + "] §f坡度=§a1:3 雙向半磚緩坡§f｜哨站四向5格缺口=§a" + (_gapCard ? "已開啟" : "異常") +
    "§f｜中路對角缺口=§a" + (_gapDiag ? "已開啟" : "異常") +
    "§f｜活躍路段=§e" + _segsDone + "/" + _segsTotal + " §7" + (_prev.length < 0 ? _prev : "")
  );
  return {
    ok: Boolean(_gapCard && _gapDiag),
    views: _views,
    snap: _snap,
    gapCard: _gapCard,
    gapDiag: _gapDiag,
    segsDone: _segsDone,
    segsTotal: _segsTotal
  };
}
