// Priority: 1
// Starfall Bastion v0.65.0 Systems (Build / AE2 Automation / Production Line Milestone):
// 1. Unified Factory & Industry Master (/bastion factory_master [status|panel|sync|force])
// 2. Unified Factory & Production Line Audit (/bastion factory_audit)

function _sb_v650_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdFactoryMaster(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_fmaster_uses"));
  let _cdTick = Number(_p.getInt("sb_fmaster_cd_tick"));
  let _ae2On = Boolean(_p.getBoolean("sb_ae2_unlocked"));
  let _stock = String(_p.getString("sb_autostock_mode") || "balanced");
  let _bal = String(_p.getString("sb_pwr_bal_mode") || "balanced");

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§6§l[星殞工業總控中心 v0.65] §fAE2=" + (_ae2On ? "§aON" : "§eOFF") + " §f備料=" + _stock + " §f配電=" + _bal + "\n", "color": "gold" },
        { "text": "[工業全鏈同步(sync)] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion factory_master sync" } },
        { "text": "[AE2產線] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ae2_ops panel" } },
        { "text": "[採礦電力] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion miner_hub panel" } },
        { "text": "[建築規劃] ", "color": "white", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion build_planner panel" } },
        { "text": "[工業體檢]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion factory_audit" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, cdTick: _cdTick, ae2On: _ae2On, panel: true };
  }

  if (_m !== "sync" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v650_msg(
      _pl,
      "§b[星殞工業總控] §f累計同步=" + _uses + "｜冷卻=" + _cdSec + "s｜AE2=" + (_ae2On ? "ON" : "OFF") +
      "｜備料=" + _stock + "｜配電=" + _bal
    );
    return { ok: true, uses: _uses, cdTick: _cdTick, ae2On: _ae2On };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v650_msg(_pl, "§c[星殞工業總控] §f同步冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick, ae2On: _ae2On };
  }

  if (typeof _sb_cmdProdSummary === "function") {
    try { _sb_cmdProdSummary(_srv, _p, _pl); } catch (_ePr) {}
  }

  _uses += 1;
  let _newCd = _tick + 600;
  _p.putInt("sb_fmaster_uses", _uses);
  _p.putInt("sb_fmaster_cd_tick", _newCd);

  _sb_v650_msg(
    _pl,
    "§a[星殞工業總控 #" + _uses + "] §f工業與 AE2 全鏈同步完成｜備料=" + _stock + "｜配電=" + _bal
  );
  return { ok: true, uses: _uses, cdTick: _newCd, ae2On: _ae2On };
}

function _sb_cmdFactoryAudit(_srv, _lvl, _p, _pl) {
  let _views = Number(_p.getInt("sb_faudit_views")) + 1;
  let _prev = String(_p.getString("sb_faudit_last") || "");
  let _ae2On = Boolean(_p.getBoolean("sb_ae2_unlocked"));
  let _stock = String(_p.getString("sb_autostock_mode") || "balanced");
  let _bal = String(_p.getString("sb_pwr_bal_mode") || "balanced");
  let _pwrLv = Number(_p.getInt("sb_power_lv"));
  let _wallLv = Number(_p.getInt("sb_wall_lv"));

  let _snap = "ae2=" + (_ae2On ? "1" : "0") + "|stk=" + _stock + "|bal=" + _bal + "|pwr=" + _pwrLv + "|wall=" + _wallLv;
  _p.putInt("sb_faudit_views", _views);
  _p.putString("sb_faudit_last", _snap);

  _sb_v650_msg(
    _pl,
    "§b[星殞工業體檢 #" + _views + "] §fAE2=" + (_ae2On ? "ON" : "OFF") + "｜備料=" + _stock +
    "｜配電=" + _bal + "｜電廠/城牆=Lv" + _pwrLv + "/Lv" + _wallLv + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap };
}
