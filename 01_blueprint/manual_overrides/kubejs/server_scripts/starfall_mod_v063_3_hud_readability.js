// Priority: 1
// Starfall Bastion v0.63.3 Systems (Block UX / FTB Quests / HUD Readability #3/3):
// 1. High-Contrast Adaptive HUD Card (/bastion hud_card [status|panel|compact|force])
// 2. Alert Noise Filter Control (/bastion alert_filter [status|all|warn_only|crit_only])
// 3. Single-Line Clickable Shortcut Bar (/bastion shortcuts)

function _sb_v633_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdHudCard(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _views = Number(_p.getInt("sb_hudcard_views")) + 1;
  let _prev = String(_p.getString("sb_hudcard_last") || "");
  let _uiMode = String(_p.getString("sb_ui_mode") || "compact");
  if (_m === "compact") _uiMode = "compact";
  let _filter = String(_p.getString("sb_alert_filter") || "all");

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(1, Number(_p.getInt("sb_core_max_hp")));
  let _gMin = Math.min(
    Number(_p.getInt("sb_gate_hp_north")),
    Number(_p.getInt("sb_gate_hp_south")),
    Number(_p.getInt("sb_gate_hp_east")),
    Number(_p.getInt("sb_gate_hp_west"))
  );
  let _wallLv = Number(_p.getInt("sb_wall_lv"));
  let _turLv = Number(_p.getInt("sb_turret_lv"));
  let _snap = "ui=" + _uiMode + "|flt=" + _filter + "|core=" + _coreHp + "/" + _coreMax + "|gMin=" + _gMin;

  _p.putInt("sb_hudcard_views", _views);
  _p.putString("sb_hudcard_last", _snap);

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[高對比狀態卡 #" + _views + "｜模式:" + _uiMode + "] §f核心=§a" + _coreHp + "/" + _coreMax + " §f最危門=§e" + _gMin + "\n", "color": "aqua" },
        { "text": "[切換極簡] ", "color": "gray", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ui_mode minimal" } },
        { "text": "[切換詳細] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ui_mode detailed" } },
        { "text": "[僅警告過濾] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion alert_filter warn_only" } },
        { "text": "[單行捷徑列]", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion shortcuts" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, views: _views, uiMode: _uiMode, filter: _filter, snap: _snap, panel: true };
  }

  let _body = "核心=" + _coreHp + "/" + _coreMax + "｜最危門=" + _gMin;
  if (_uiMode === "detailed") {
    _body += "｜牆/塔=Lv" + _wallLv + "/Lv" + _turLv + "｜過濾=" + _filter;
  } else if (_uiMode !== "minimal") {
    _body += "｜過濾=" + _filter;
  }

  _sb_v633_msg(
    _pl,
    "§b[高對比狀態卡 #" + _views + "|" + _uiMode + "] §f" + _body + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, uiMode: _uiMode, filter: _filter, snap: _snap };
}

function _sb_cmdAlertFilter(_srv, _p, _pl, _mode) {
  let _cur = String(_p.getString("sb_alert_filter") || "all");
  let _changes = Number(_p.getInt("sb_alert_filter_changes"));
  let _m = String(_mode || "status").toLowerCase();

  if (_m !== "all" && _m !== "warn_only" && _m !== "crit_only") {
    _sb_v633_msg(_pl, "§b[戰情雜訊過濾] §f目前等級=§e" + _cur + "§f｜切換次數=" + _changes + "（可選 all|warn_only|crit_only）");
    return { ok: true, filter: _cur, changes: _changes };
  }

  _changes += 1;
  _p.putString("sb_alert_filter", _m);
  _p.putInt("sb_alert_filter_changes", _changes);
  _sb_v633_msg(_pl, "§a[戰情雜訊過濾] §f已設定過濾等級=§e" + _m + "§f（累計變更 #" + _changes + "）。");
  return { ok: true, filter: _m, changes: _changes };
}

function _sb_cmdShortcutBar(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_sbar_views")) + 1;
  let _prev = String(_p.getString("sb_sbar_last") || "");
  let _flt = String(_p.getString("sb_alert_filter") || "all");
  let _snap = "bar#" + _views + "|flt=" + _flt;

  _p.putInt("sb_sbar_views", _views);
  _p.putString("sb_sbar_last", _snap);

  if (_srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _bar = [
        "",
        { "text": "§6§l[捷徑列 #" + _views + "] ", "color": "gold" },
        { "text": "[總控] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion master panel" } },
        { "text": "[任務] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion quest_guide panel" } },
        { "text": "[防禦] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion defense_hub panel" } },
        { "text": "[火力] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion strike_hub panel" } },
        { "text": "[狀態卡]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion hud_card panel" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_bar));
    } catch (_eSb) {
      _sb_v633_msg(_pl, "§6[單行捷徑列 #" + _views + "] §f" + _snap + (_prev.length < 0 ? _prev : ""));
    }
  } else {
    _sb_v633_msg(_pl, "§6[單行捷徑列 #" + _views + "] §f" + _snap + (_prev.length < 0 ? _prev : ""));
  }
  return { ok: true, views: _views, snap: _snap };
}
