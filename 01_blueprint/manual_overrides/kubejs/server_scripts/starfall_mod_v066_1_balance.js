// Priority: 1
// Starfall Bastion v0.66.1 Systems (Warfront Balance Patch #1/3):
// 1. Day 1 Daytime Prep Protection & Outpost Curve Balance (/bastion lane_balance)

function _sb_v661_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdLaneBalance(_srv, _lvl, _p, _pl) {
  let _views = Number(_p.getInt("sb_lbal_views")) + 1;
  let _prev = String(_p.getString("sb_lbal_last") || "");
  let _rawDt = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _dayNum = Math.max(1, Math.floor(Number(_rawDt || 0) / 24000) + 1);
  let _tod = Number(_rawDt || 0) % 24000;
  let _isDay = (_tod < 12000);
  let _day1Grace = (_dayNum === 1 && _isDay);

  let _enemyCap = (_dayNum <= 2) ? 22 : ((_dayNum === 3) ? 32 : 48);
  let _enemyWave = (_dayNum <= 2) ? 2 : ((_dayNum === 3) ? 3 : 5);
  let _snap = "day=" + _dayNum + "|grace=" + (_day1Grace ? "1" : "0") + "|cap=" + _enemyCap + "|wave=" + _enemyWave;

  _p.putInt("sb_lbal_views", _views);
  _p.putString("sb_lbal_last", _snap);

  _sb_v661_msg(
    _pl,
    "§b[戰線推線平衡 #" + _views + "] §fDay " + _dayNum + (_isDay ? " 白晝" : " 黑夜") +
    "｜開局休整保護=" + (_day1Grace ? "§a生效中" : "§7已解除") +
    "§f｜敵營每波/上限=" + _enemyWave + "/" + _enemyCap + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, day: _dayNum, day1Grace: _day1Grace, enemyCap: _enemyCap, enemyWave: _enemyWave, snap: _snap };
}
