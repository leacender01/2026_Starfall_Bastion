// Priority: 1
// Starfall Bastion v0.64.1 Systems (Build / AE2 Automation / Production Line #1/3):
// 1. AE2 Ops Status & Audit (/bastion ae2_ops [status|panel|audit|force])
// 2. Auto-Stock Resource Priority (/bastion auto_stock [status|balanced|ammo_first|build_first])
// 3. In-World Hook: Shift+RightClick ae2:controller -> opens AE2 Ops clickable panel

function _sb_v641_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdAe2Status(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _runs = Number(_p.getInt("sb_ae2ops_runs"));
  let _last = String(_p.getString("sb_ae2ops_last") || "");
  let _cdTick = Number(_p.getInt("sb_ae2ops_cd_tick"));
  let _unlocked = Boolean(_p.getBoolean("sb_ae2_unlocked"));
  let _exports = Number(_p.getInt("sb_ct_orbital_exports"));
  let _stock = String(_p.getString("sb_autostock_mode") || "balanced");

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[AE2 數位產線中樞 v0.64.1] §fAE2=" + (_unlocked ? "§a已解鎖" : "§e未解鎖") + " §f軌道出口=§6" + _exports + "\n", "color": "aqua" },
        { "text": "[執行產線體檢] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ae2_ops audit" } },
        { "text": "[備料:彈藥優先] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion auto_stock ammo_first" } },
        { "text": "[備料:建材優先] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion auto_stock build_first" } },
        { "text": "[備料:均衡]", "color": "white", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion auto_stock balanced" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, runs: _runs, last: _last, unlocked: _unlocked, exports: _exports, panel: true };
  }

  if (_m !== "audit" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v641_msg(
      _pl,
      "§b[AE2 產線體檢] §fAE2=" + (_unlocked ? "ON" : "OFF") + "｜軌道出口=" + _exports +
      "｜備料=" + _stock + "｜累計體檢=" + _runs + "｜冷卻=" + _cdSec + "s｜最近=" + (_last || "none")
    );
    return { ok: true, runs: _runs, last: _last, cdTick: _cdTick, unlocked: _unlocked, exports: _exports };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v641_msg(_pl, "§c[AE2 產線體檢] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, runs: _runs, last: _last, cdTick: _cdTick };
  }

  _runs += 1;
  let _newCd = _tick + 200;
  let _snap = "ae2=" + (_unlocked ? "1" : "0") + "|exp=" + _exports + "|stock=" + _stock;
  _p.putInt("sb_ae2ops_runs", _runs);
  _p.putString("sb_ae2ops_last", _snap);
  _p.putInt("sb_ae2ops_cd_tick", _newCd);

  _sb_v641_msg(
    _pl,
    "§a[AE2 產線體檢 #" + _runs + "] §f鏈路=" + (_unlocked ? "§aB1 就緒" : "§e待解鎖") +
    "｜軌道出口=" + _exports + "｜備料策略=" + _stock
  );
  return { ok: true, runs: _runs, last: _snap, cdTick: _newCd, unlocked: _unlocked, exports: _exports };
}

function _sb_cmdAutoStock(_srv, _p, _pl, _mode) {
  let _cur = String(_p.getString("sb_autostock_mode") || "balanced");
  let _changes = Number(_p.getInt("sb_autostock_changes"));
  let _m = String(_mode || "status").toLowerCase();

  if (_m !== "balanced" && _m !== "ammo_first" && _m !== "build_first") {
    _sb_v641_msg(_pl, "§b[自動備料優先序] §f目前=§e" + _cur + "§f｜切換=" + _changes + "（可選 balanced|ammo_first|build_first）");
    return { ok: true, mode: _cur, changes: _changes };
  }

  _changes += 1;
  _p.putString("sb_autostock_mode", _m);
  _p.putInt("sb_autostock_changes", _changes);
  _sb_v641_msg(_pl, "§a[自動備料優先序] §f已切換為 §e" + _m + "§f（累計變更 #" + _changes + "）。");
  return { ok: true, mode: _m, changes: _changes };
}

BlockEvents.rightClicked("ae2:controller", _sb_ev => {
  try {
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    if (!_srv || !_pl) return;
    if (String(_sb_ev.hand) !== "MAIN_HAND" || !_pl.isShiftKeyDown()) return;
    let _p = _srv.persistentData;
    let _clicks = Number(_p.getInt("sb_ae2_clicks")) + 1;
    _p.putInt("sb_ae2_clicks", _clicks);
    _sb_cmdAe2Status(_srv, _srv.overworld(), _p, _pl, "panel");
    _sb_ev.cancel();
  } catch (_eAe2Clk) {}
});
