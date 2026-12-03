// Priority: 1
// Starfall Bastion v0.63.0 Systems (System Consolidation & UI/Block Interaction Milestone):
// 1. Master Command Center (/bastion master [status|panel|sync|force])
// 2. Automated Defense Interlock (/bastion auto_defense [status|on|off|test|force])
// 3. Five-in-One Clickable Quick Menu (/bastion quick_menu)
// 4. Unified Tactical Situation Report (/bastion unified_report)

function _sb_v630_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdMaster(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_master_uses"));
  let _cdTick = Number(_p.getInt("sb_master_cd_tick"));

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[星殞總控指揮中心 v0.63] §f一鍵連動所有整合中樞：\n", "color": "aqua" },
        { "text": "[全域同步(sync)] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion master sync" } },
        { "text": "[五合一快捷盤] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion quick_menu" } },
        { "text": "[自動聯防開啟] ", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion auto_defense on" } },
        { "text": "[整合戰情總報]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion unified_report" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, cdTick: _cdTick, panel: true };
  }

  if (_m !== "sync" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v630_msg(_pl, "§b[星殞總控中心] §f累計同步=" + _uses + "｜冷卻=" + _cdSec + "s｜指令=/bastion master [panel|sync]");
    return { ok: true, uses: _uses, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v630_msg(_pl, "§c[星殞總控中心] §f全域同步冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick };
  }

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(1, Number(_p.getInt("sb_core_max_hp")));
  let _autoOn = Boolean(_p.getBoolean("sb_auto_def_on"));
  if (typeof _sb_cmdDefenseAlerts === "function") {
    try { _sb_cmdDefenseAlerts(_srv, _p, _pl); } catch (_eAl) {}
  }

  _uses += 1;
  let _newCd = _tick + 1200;
  _p.putInt("sb_master_uses", _uses);
  _p.putInt("sb_master_cd_tick", _newCd);
  _sb_v630_msg(
    _pl,
    "§a[星殞總控中心 #" + _uses + "] §f各中樞已同步｜核心=" + _coreHp + "/" + _coreMax +
    "｜自動聯防=" + (_autoOn ? "ON" : "OFF")
  );
  return { ok: true, uses: _uses, cdTick: _newCd, coreHp: _coreHp };
}

function _sb_cmdAutoDefense(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _enabled = Boolean(_p.getBoolean("sb_auto_def_on"));
  let _triggers = Number(_p.getInt("sb_auto_def_triggers"));
  let _cdTick = Number(_p.getInt("sb_auto_def_cd_tick"));

  if (_m === "on") {
    _p.putBoolean("sb_auto_def_on", true);
    _sb_v630_msg(_pl, "§a[自動防禦聯動] §f已啟用城門與砲塔聯防自動響應。");
    return { ok: true, enabled: true, triggers: _triggers, cdTick: _cdTick };
  }
  if (_m === "off") {
    _p.putBoolean("sb_auto_def_on", false);
    _sb_v630_msg(_pl, "§e[自動防禦聯動] §f已暫停自動響應（可隨時 /bastion auto_defense on 恢復）。");
    return { ok: true, enabled: false, triggers: _triggers, cdTick: _cdTick };
  }
  if (_m !== "test" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v630_msg(
      _pl,
      "§b[自動防禦聯動] §f狀態=" + (_enabled ? "§aON" : "§7OFF") +
      "§f｜累計觸發=" + _triggers + "｜冷卻=" + _cdSec + "s"
    );
    return { ok: true, enabled: _enabled, triggers: _triggers, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && !_enabled) {
    _sb_v630_msg(_pl, "§e[自動防禦聯動] §f目前為關閉狀態，請先執行 /bastion auto_defense on。");
    return { ok: false, enabled: false, triggers: _triggers, cdTick: _cdTick };
  }
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v630_msg(_pl, "§c[自動防禦聯動] §f聯防冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, enabled: _enabled, triggers: _triggers, cdTick: _cdTick };
  }

  let _gMin = Math.min(
    Number(_p.getInt("sb_gate_hp_north")),
    Number(_p.getInt("sb_gate_hp_south")),
    Number(_p.getInt("sb_gate_hp_east")),
    Number(_p.getInt("sb_gate_hp_west"))
  );
  _triggers += 1;
  let _newCd = _tick + 600;
  _p.putBoolean("sb_auto_def_on", true);
  _p.putInt("sb_auto_def_triggers", _triggers);
  _p.putInt("sb_auto_def_cd_tick", _newCd);
  _sb_v630_msg(_pl, "§a[自動防禦聯動 #" + _triggers + "] §f全向防線聯動演練完成｜最低城門HP=" + _gMin + "｜下次可觸發=30s 後。");
  return { ok: true, enabled: true, triggers: _triggers, cdTick: _newCd, gateMin: _gMin };
}

function _sb_cmdQuickMenu(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_qmenu_views")) + 1;
  let _prev = String(_p.getString("sb_qmenu_last") || "");
  let _modeTag = String(_p.getString("sb_turret_mode") || "balanced");
  let _snap = "v0.63|views=" + _views + "|turret=" + _modeTag;

  _p.putInt("sb_qmenu_views", _views);
  _p.putString("sb_qmenu_last", _snap);

  if (_srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _menu = [
        "",
        { "text": "§6§l[星殞五合一快捷盤 #" + _views + "] §f點選即用：\n", "color": "gold" },
        { "text": "[總控中心] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion master panel" } },
        { "text": "[防禦中樞] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion defense_hub panel" } },
        { "text": "[火力中樞] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion strike_hub panel" } },
        { "text": "[每日補給] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion daily_claim claim" } },
        { "text": "[整合戰報]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion unified_report" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_menu));
    } catch (_eQm) {
      _sb_v630_msg(_pl, "§6[五合一快捷盤 #" + _views + "] §f" + _snap + (_prev.length < 0 ? _prev : ""));
    }
  } else {
    _sb_v630_msg(_pl, "§6[五合一快捷盤 #" + _views + "] §f" + _snap + (_prev.length < 0 ? _prev : ""));
  }
  return { ok: true, views: _views, snap: _snap };
}

function _sb_cmdUnifiedReport(_srv, _lvl, _p, _pl) {
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _views = Number(_p.getInt("sb_uni_rep_views")) + 1;
  let _prev = String(_p.getString("sb_uni_rep_last") || "");

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(1, Number(_p.getInt("sb_core_max_hp")));
  let _gMin = Math.min(
    Number(_p.getInt("sb_gate_hp_north")),
    Number(_p.getInt("sb_gate_hp_south")),
    Number(_p.getInt("sb_gate_hp_east")),
    Number(_p.getInt("sb_gate_hp_west"))
  );
  let _turretLv = Number(_p.getInt("sb_turret_lv"));
  let _wallLv = Number(_p.getInt("sb_wall_lv"));
  let _armyLv = Number(_p.getInt("sb_army_lv"));
  let _autoOn = Boolean(_p.getBoolean("sb_auto_def_on"));
  let _mCd = Math.max(0, Math.ceil((Number(_p.getInt("sb_master_cd_tick")) - _tick) / 20));
  let _sCd = Math.max(0, Math.ceil((Number(_p.getInt("sb_strike_hub_cd_tick")) - _tick) / 20));

  let _summary =
    "core=" + _coreHp + "/" + _coreMax +
    "|gateMin=" + _gMin +
    "|lv=" + _wallLv + "/" + _turretLv + "/" + _armyLv +
    "|auto=" + (_autoOn ? "ON" : "OFF") +
    "|cd=" + _mCd + "/" + _sCd + "s";

  _p.putInt("sb_uni_rep_views", _views);
  _p.putString("sb_uni_rep_last", _summary);

  _sb_v630_msg(
    _pl,
    "§b[星殞整合戰報 #" + _views + "] §f核心=" + _coreHp + "/" + _coreMax +
    "｜最低門HP=" + _gMin + "｜防線等級(牆/塔/軍)=" + _wallLv + "/" + _turretLv + "/" + _armyLv +
    "｜自動聯防=" + (_autoOn ? "ON" : "OFF") + "｜冷卻(總/打)=" + _mCd + "s/" + _sCd + "s" +
    (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, summary: _summary };
}
