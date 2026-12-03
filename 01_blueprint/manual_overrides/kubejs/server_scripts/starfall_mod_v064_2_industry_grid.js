// Priority: 1
// Starfall Bastion v0.64.2 Systems (Build / AE2 Automation / Production Line #2/3):
// 1. Miner Array Hub & Boost (/bastion miner_hub [status|panel|boost|force])
// 2. Power Grid Balance Mode (/bastion power_balance [status|defense|industry|balanced])
// 3. Production Line Summary (/bastion prod_summary)

function _sb_v642_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdMinerHub(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_minerhub_uses"));
  let _cdTick = Number(_p.getInt("sb_minerhub_cd_tick"));
  let _last = String(_p.getString("sb_minerhub_last") || "");

  let _pwrLv = Number(_p.getInt("sb_power_lv"));
  let _pwrHp = Number(_p.getInt("sb_power_hp"));
  let _vault = Number(_p.getInt("sb_warchest_copper"));
  let _balMode = String(_p.getString("sb_pwr_bal_mode") || "balanced");

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§6§l[星殞採礦與電力中樞 v0.64.2] §f電廠=Lv" + _pwrLv + "(" + _pwrHp + "%) §f配電=§e" + _balMode + "\n", "color": "gold" },
        { "text": "[陣列激勵(boost)] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion miner_hub boost" } },
        { "text": "[配電:工業] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion power_balance industry" } },
        { "text": "[配電:防禦] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion power_balance defense" } },
        { "text": "[產線總報] ", "color": "white", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion prod_summary" } },
        { "text": "[AE2產線]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ae2_ops panel" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, cdTick: _cdTick, last: _last, panel: true };
  }

  if (_m !== "boost" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v642_msg(
      _pl,
      "§b[採礦陣列中樞] §f激勵次數=" + _uses + "｜冷卻=" + _cdSec + "s｜電廠=Lv" + _pwrLv +
      " (" + _pwrHp + "%)｜最近=" + (_last || "none")
    );
    return { ok: true, uses: _uses, cdTick: _cdTick, last: _last, pwrLv: _pwrLv };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v642_msg(_pl, "§c[採礦陣列中樞] §f超頻激勵冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick, last: _last };
  }

  _uses += 1;
  let _newCd = _tick + 600;
  let _snap = "pwr=Lv" + _pwrLv + ":" + _pwrHp + "%|bal=" + _balMode + "|wc=" + _vault;
  _p.putInt("sb_minerhub_uses", _uses);
  _p.putInt("sb_minerhub_cd_tick", _newCd);
  _p.putString("sb_minerhub_last", _snap);

  _sb_v642_msg(
    _pl,
    "§a[採礦陣列中樞 #" + _uses + "] §f全礦機採集訊號同步強化｜電廠=Lv" + _pwrLv +
    " (" + _pwrHp + "%)｜配電=" + _balMode + "｜金庫=§6" + _vault
  );
  return { ok: true, uses: _uses, cdTick: _newCd, last: _snap, vault: _vault };
}

function _sb_cmdPowerBalance(_srv, _p, _pl, _mode) {
  let _cur = String(_p.getString("sb_pwr_bal_mode") || "balanced");
  let _changes = Number(_p.getInt("sb_pwr_bal_changes"));
  let _m = String(_mode || "status").toLowerCase();

  if (_m !== "defense" && _m !== "industry" && _m !== "balanced") {
    _sb_v642_msg(_pl, "§b[能源配電調度] §f目前模式=§e" + _cur + "§f｜切換=" + _changes + "（可選 defense|industry|balanced）");
    return { ok: true, mode: _cur, changes: _changes };
  }

  _changes += 1;
  _p.putString("sb_pwr_bal_mode", _m);
  _p.putInt("sb_pwr_bal_changes", _changes);
  _sb_v642_msg(_pl, "§a[能源配電調度] §f已調整為 §e" + _m + "§f 模式（累計切換 #" + _changes + "）。");
  return { ok: true, mode: _m, changes: _changes };
}

function _sb_cmdProdSummary(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_prod_views")) + 1;
  let _prev = String(_p.getString("sb_prod_last") || "");
  let _pwrLv = Number(_p.getInt("sb_power_lv"));
  let _pwrHp = Number(_p.getInt("sb_power_hp"));
  let _bal = String(_p.getString("sb_pwr_bal_mode") || "balanced");
  let _hubUses = Number(_p.getInt("sb_minerhub_uses"));
  let _vault = Number(_p.getInt("sb_warchest_copper"));
  let _ae2On = Boolean(_p.getBoolean("sb_ae2_unlocked"));

  let _snap = "pwr=Lv" + _pwrLv + ":" + _pwrHp + "%|bal=" + _bal + "|mhub=" + _hubUses + "|ae2=" + (_ae2On ? "1" : "0");
  _p.putInt("sb_prod_views", _views);
  _p.putString("sb_prod_last", _snap);

  _sb_v642_msg(
    _pl,
    "§b[產線總產能簡報 #" + _views + "] §f電廠=Lv" + _pwrLv + "(" + _pwrHp + "%)｜配電=" + _bal +
    "｜採礦激勵=" + _hubUses + "｜AE2=" + (_ae2On ? "ON" : "OFF") + "｜金庫=§6" + _vault +
    (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap };
}
