// Priority: 1
// Starfall Bastion v0.64.0 Systems (Block UX / FTB Quests / HUD Readability Milestone):
// 1. Unified UX Consolidation Hub (/bastion ux_hub [status|panel|apply|force])
// 2. UX Readability & In-World Interaction Audit (/bastion ux_audit)

function _sb_v640_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v640_uiModeZh(_u) {
  let _s = String(_u || "compact").toLowerCase();
  if (_s === "compact") return "精簡";
  if (_s === "detailed") return "詳細";
  if (_s === "minimal") return "極簡";
  return _s;
}

function _sb_v640_fltZh(_f) {
  let _s = String(_f || "all").toLowerCase();
  if (_s === "all") return "全部警報";
  if (_s === "warn_only") return "僅警告";
  if (_s === "crit_only") return "僅危急";
  return _s;
}

function _sb_v640_stageZh(_st) {
  let _s = String(_st || "ch1_boot");
  if (_s === "ch1_boot") return "第一章：基地啟動";
  if (_s === "ch2_wall1") return "第二章：初建圍牆";
  if (_s === "ch3_b1") return "第三章：地下指揮室";
  if (_s === "ch4_ae2") return "第四章：AE2 數位倉儲";
  if (_s === "ch5_citadel") return "第五章：異星主堡決戰";
  if (_s === "ch6_complete") return "第六章：星殞凱旋";
  return _s;
}

function _sb_cmdUxHub(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_uxhub_uses"));
  let _cdTick = Number(_p.getInt("sb_uxhub_cd_tick"));
  let _uiMode = String(_p.getString("sb_ui_mode") || "compact");
  let _flt = String(_p.getString("sb_alert_filter") || "all");

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[星殞 UX 總成中樞 v0.64] §f目前密度=§e" + _sb_v640_uiModeZh(_uiMode) + " §f過濾=§e" + _sb_v640_fltZh(_flt) + "\n", "color": "aqua" },
        { "text": "[一鍵套用高對比] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ux_hub apply" } },
        { "text": "[實機互動說明] ", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion block_ux panel" } },
        { "text": "[任務進度導引] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion quest_guide panel" } },
        { "text": "[UX 體檢摘要]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ux_audit" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, cdTick: _cdTick, uiMode: _uiMode, filter: _flt, panel: true };
  }

  if (_m !== "apply" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v640_msg(
      _pl,
      "§b[星殞 UX 中樞] §f套用次數=" + _uses + "｜冷卻=" + _cdSec + "s｜密度=" + _sb_v640_uiModeZh(_uiMode) + "｜過濾=" + _sb_v640_fltZh(_flt)
    );
    return { ok: true, uses: _uses, cdTick: _cdTick, uiMode: _uiMode, filter: _flt };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v640_msg(_pl, "§c[星殞 UX 中樞] §f套用冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick, uiMode: _uiMode, filter: _flt };
  }

  if (typeof _sb_cmdShortcutBar === "function") {
    try { _sb_cmdShortcutBar(_srv, _p, _pl); } catch (_eSb) {}
  }

  _uses += 1;
  let _newCd = _tick + 600;
  _p.putInt("sb_uxhub_uses", _uses);
  _p.putInt("sb_uxhub_cd_tick", _newCd);

  _sb_v640_msg(
    _pl,
    "§a[星殞 UX 中樞 #" + _uses + "] §f已整合捷徑列與高對比版面（密度=" + _sb_v640_uiModeZh(_uiMode) + "｜過濾=" + _sb_v640_fltZh(_flt) + "）。"
  );
  return { ok: true, uses: _uses, cdTick: _newCd, uiMode: _uiMode, filter: _flt };
}

function _sb_cmdUxAudit(_srv, _lvl, _p, _pl) {
  let _views = Number(_p.getInt("sb_uxaudit_views")) + 1;
  let _prev = String(_p.getString("sb_uxaudit_last") || "");
  let _uiMode = String(_p.getString("sb_ui_mode") || "compact");
  let _flt = String(_p.getString("sb_alert_filter") || "all");
  let _stage = String(_p.getString("sb_qguide_stage") || "ch1_boot");
  let _interacts =
    Number(_p.getInt("sb_core_panel_opens")) +
    Number(_p.getInt("sb_gate_click_repairs")) +
    Number(_p.getInt("sb_comm_quick_opens")) +
    Number(_p.getInt("sb_barrel_clicks"));

  let _snap = "ui=" + _uiMode + "|flt=" + _flt + "|stage=" + _stage + "|clicks=" + _interacts;
  _p.putInt("sb_uxaudit_views", _views);
  _p.putString("sb_uxaudit_last", _snap);

  _sb_v640_msg(
    _pl,
    "§b[UX 可讀性體檢 #" + _views + "] §f顯示=" + _sb_v640_uiModeZh(_uiMode) + "｜過濾=" + _sb_v640_fltZh(_flt) +
    "｜進度章節=" + _sb_v640_stageZh(_stage) + "｜累計實機互動=" + _interacts + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap, interacts: _interacts };
}
