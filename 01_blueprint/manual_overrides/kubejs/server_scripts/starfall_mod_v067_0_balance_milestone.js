// Priority: 1
// Starfall Bastion v0.67.0 Systems (Warfront Balance, Citadel Dispatch, Guard Cap & Core Heal Milestone):
// 1. Unified Balance & Core Recovery Hub (/bastion balance_hub [status|panel|audit|force])

function _sb_v670_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdBalanceHub(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_balhub_uses"));
  let _last = String(_p.getString("sb_balhub_last") || "");
  let _cdTick = Number(_p.getInt("sb_balhub_cd_tick"));

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _citDisp = Number(_p.getInt("sb_cit_dispatches"));
  let _kitUses = Number(_p.getInt("sb_core_kit_uses"));
  let _regenTot = Number(_p.getInt("sb_core_regen_total"));

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[星殞平衡與核心維護中樞 v0.67] §f核心=" + _coreHp + "/" + _coreMax + " §f隨從上限=2x3=6名\n", "color": "aqua" },
        { "text": "[全面體檢(audit)] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion balance_hub audit" } },
        { "text": "[購買維修包(80銅)] ", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion core_kit buy" } },
        { "text": "[戰線平衡] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion lane_balance" } },
        { "text": "[主堡派兵] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion citadel_dispatch status" } },
        { "text": "[自然回血]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion core_regen" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, last: _last, cdTick: _cdTick, panel: true };
  }

  if (_m !== "audit" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v670_msg(
      _pl,
      "§b[平衡維護中樞] §f核心=" + _coreHp + "/" + _coreMax + "｜隨從上限=6｜主堡派兵=" + _citDisp +
      "｜維修=" + _kitUses + "｜自癒=" + _regenTot + "｜冷卻=" + _cdSec + "s｜最近=" + (_last || "none")
    );
    return { ok: true, uses: _uses, last: _last, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v670_msg(_pl, "§c[平衡維護中樞] §f體檢冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, last: _last, cdTick: _cdTick };
  }

  _uses += 1;
  let _newCd = _tick + 200;
  let _snap = "core=" + _coreHp + "/" + _coreMax + "|cap=6|disp=" + _citDisp + "|kit=" + _kitUses + "|reg=" + _regenTot;
  _p.putInt("sb_balhub_uses", _uses);
  _p.putString("sb_balhub_last", _snap);
  _p.putInt("sb_balhub_cd_tick", _newCd);

  _sb_v670_msg(
    _pl,
    "§a[平衡維護體檢 #" + _uses + "] §f核心=" + _coreHp + "/" + _coreMax +
    "｜個人隨從上限=6｜主堡派兵波次=" + _citDisp + "｜維修包次數=" + _kitUses + "｜累計自癒=" + _regenTot
  );
  return { ok: true, uses: _uses, last: _snap, cdTick: _newCd };
}
