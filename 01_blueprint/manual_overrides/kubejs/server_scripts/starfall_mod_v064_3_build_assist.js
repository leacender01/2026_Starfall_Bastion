// Priority: 1
// Starfall Bastion v0.64.3 Systems (Build / AE2 Automation / Production Line #3/3):
// 1. Structural Build Stage Planner (/bastion build_planner [status|panel|check|force])
// 2. Field Site Gate Patch Repair (/bastion site_repair [status|patch|force])
// 3. Build & AE2 Interaction Audit Log (/bastion build_log)

var _SB_V643_CLS = {};

function _sb_v643_cls(_k, _name) {
  if (_SB_V643_CLS[_k] === undefined) {
    try {
      _SB_V643_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V643_CLS[_k] = null;
    }
  }
  return _SB_V643_CLS[_k];
}

function _sb_v643_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v643_econPay(_pl, _cost) {
  let _econ = _sb_v643_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
  if (!_econ || _pl == null) return { ok: false, noEcon: true };
  try {
    let _bal = Number(_econ.getBalance(_pl));
    if (_bal < _cost) return { ok: false, bal: _bal };
    let _ok = Boolean(_econ.deductBalance(_pl, _cost));
    if (_ok) _econ.sendHudSync(_pl);
    return { ok: _ok, bal: _bal - (_ok ? _cost : 0) };
  } catch (_ePay) {
    return { ok: false, err: String(_ePay) };
  }
}

function _sb_cmdBuildPlanner(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _checks = Number(_p.getInt("sb_bplan_checks"));
  let _last = String(_p.getString("sb_bplan_last") || "");
  let _cdTick = Number(_p.getInt("sb_bplan_cd_tick"));

  let _wallLv = Number(_p.getInt("sb_wall_lv"));
  let _gateLv = Number(_p.getInt("sb_gate_lv"));
  let _coreLv = Number(_p.getInt("sb_core_lv"));
  let _b1 = Boolean(_p.getBoolean("sb_b1_built"));
  let _nextGoal = "all_maxed";
  if (_wallLv < 2 || !_b1) _nextGoal = "expand_wall_lv2_b1";
  else if (_gateLv < 3) _nextGoal = "reinforce_gate_lv3";
  else if (_coreLv < 5) _nextGoal = "upgrade_core_lv5";

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[實機建築規劃儀 v0.64.3] §f牆=Lv" + _wallLv + " 門=Lv" + _gateLv + " 核心=Lv" + _coreLv + "｜建議=§e" + _nextGoal + "\n", "color": "aqua" },
        { "text": "[階段檢核(check)] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion build_planner check" } },
        { "text": "[現場門扇搶修(45銅)] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion site_repair patch" } },
        { "text": "[施工日誌] ", "color": "white", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion build_log" } },
        { "text": "[採礦電力]", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion miner_hub panel" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, checks: _checks, last: _last, nextGoal: _nextGoal, panel: true };
  }

  if (_m !== "check" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v643_msg(
      _pl,
      "§b[建築規劃儀] §f檢核次數=" + _checks + "｜冷卻=" + _cdSec + "s｜建議=" + _nextGoal + "｜最近=" + (_last || "none")
    );
    return { ok: true, checks: _checks, last: _last, cdTick: _cdTick, nextGoal: _nextGoal };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v643_msg(_pl, "§c[建築規劃儀] §f檢核冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, checks: _checks, last: _last, cdTick: _cdTick };
  }

  _checks += 1;
  let _newCd = _tick + 200;
  let _snap = "w=" + _wallLv + "|g=" + _gateLv + "|c=" + _coreLv + "|b1=" + (_b1 ? "1" : "0") + "|next=" + _nextGoal;
  _p.putInt("sb_bplan_checks", _checks);
  _p.putString("sb_bplan_last", _snap);
  _p.putInt("sb_bplan_cd_tick", _newCd);

  _sb_v643_msg(
    _pl,
    "§a[建築規劃檢核 #" + _checks + "] §f牆/門/核=Lv" + _wallLv + "/Lv" + _gateLv + "/Lv" + _coreLv +
    "｜B1=" + (_b1 ? "ON" : "OFF") + "｜下一優先=" + _nextGoal
  );
  return { ok: true, checks: _checks, last: _snap, cdTick: _newCd, nextGoal: _nextGoal };
}

function _sb_cmdSiteRepair(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_srep_uses"));
  let _cdTick = Number(_p.getInt("sb_srep_cd_tick"));

  if (_m !== "patch" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v643_msg(_pl, "§b[現場門扇搶修] §f累計搶修=" + _uses + "｜冷卻=" + _cdSec + "s（花費 45 銅搶修四門 +35 HP）");
    return { ok: true, uses: _uses, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v643_msg(_pl, "§c[現場門扇搶修] §f搶修冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v643_econPay(_pl, 45);
    if (!_paid.ok) {
      _sb_v643_msg(_pl, "§c[現場門扇搶修] §f需要 §645§f 銅幣執行四門搶修。");
      return { ok: false, uses: _uses, cdTick: _cdTick };
    }
  }

  let _gN = Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_north"))) + 35);
  let _gS = Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_south"))) + 35);
  let _gE = Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_east"))) + 35);
  let _gW = Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_west"))) + 35);
  _p.putInt("sb_gate_hp_north", _gN);
  _p.putInt("sb_gate_hp_south", _gS);
  _p.putInt("sb_gate_hp_east", _gE);
  _p.putInt("sb_gate_hp_west", _gW);

  _uses += 1;
  let _newCd = _tick + 600;
  _p.putInt("sb_srep_uses", _uses);
  _p.putInt("sb_srep_cd_tick", _newCd);

  _sb_v643_msg(_pl, "§a[現場門扇搶修 #" + _uses + "] §f四門均 +35 HP｜N/S/E/W=" + _gN + "/" + _gS + "/" + _gE + "/" + _gW);
  return { ok: true, uses: _uses, cdTick: _newCd, north: _gN, south: _gS, east: _gE, west: _gW };
}

function _sb_cmdBuildLog(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_blog_views")) + 1;
  let _prev = String(_p.getString("sb_blog_last") || "");
  let _checks = Number(_p.getInt("sb_bplan_checks"));
  let _repairs = Number(_p.getInt("sb_srep_uses"));
  let _ae2Clk = Number(_p.getInt("sb_ae2_clicks"));

  let _snap = "chk=" + _checks + "|rep=" + _repairs + "|ae2=" + _ae2Clk;
  _p.putInt("sb_blog_views", _views);
  _p.putString("sb_blog_last", _snap);

  _sb_v643_msg(
    _pl,
    "§b[施工與自動化日誌 #" + _views + "] §f規劃檢核=" + _checks + "｜現場搶修=" + _repairs +
    "｜AE2實機互動=" + _ae2Clk + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap };
}
