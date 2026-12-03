// Priority: 1
// Starfall Bastion v0.63.1 Systems (Block UX / FTB Quests / HUD Readability #1/3):
// 1. Physical Block UX Scanner (/bastion block_ux [status|panel|scan|force])
// 2. UI Readability Density Mode (/bastion ui_mode [status|compact|detailed|minimal])
// 3. In-World Interaction Audit Log (/bastion interact_log)
// 4. Barrel Shift+RightClick Quick Supply Bar (within 48 blocks of core)

function _sb_v631_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdBlockUx(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _scans = Number(_p.getInt("sb_bux_scans"));
  let _last = String(_p.getString("sb_bux_last_scan") || "");
  let _cdTick = Number(_p.getInt("sb_bux_cd_tick"));

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[實機方塊互動中樞 v0.63.1] §f現場設施 Shift+右鍵說明：\n", "color": "aqua" },
        { "text": "• 核心烽火台：開啟總控盤  ", "color": "white", "clickEvent": { "action": "run_command", "value": "/bastion console overview" } },
        { "text": "• 防禦電動門：門扇檢修\n", "color": "green", "clickEvent": { "action": "run_command", "value": "/bastion defense_hub panel" } },
        { "text": "• 48格內木桶：快捷補給  ", "color": "yellow", "clickEvent": { "action": "run_command", "value": "/bastion interact_log" } },
        { "text": "[掃描附近設施]", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion block_ux scan" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, scans: _scans, last: _last, panel: true };
  }

  if (_m !== "scan" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v631_msg(
      _pl,
      "§b[實機方塊互動] §f累計掃描=" + _scans + "｜冷卻=" + _cdSec + "s｜最近=" + (_last || "none")
    );
    return { ok: true, scans: _scans, last: _last, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v631_msg(_pl, "§c[實機方塊互動] §f掃描冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, scans: _scans, last: _last, cdTick: _cdTick };
  }

  let _cx = Number(_p.getInt("sb_core_x"));
  let _cy = Number(_p.getInt("sb_core_y"));
  let _cz = Number(_p.getInt("sb_core_z"));
  let _barrels = 0;
  if (_lvl != null && _pl != null) {
    try {
      let _px = Math.floor(Number(_pl.x));
      let _py = Math.floor(Number(_pl.y));
      let _pz = Math.floor(Number(_pl.z));
      for (let _dx = -4; _dx <= 4; _dx++) {
        for (let _dy = -2; _dy <= 2; _dy++) {
          for (let _dz = -4; _dz <= 4; _dz++) {
            let _bid = String(_lvl.getBlock(_px + _dx, _py + _dy, _pz + _dz).id || "");
            if (_bid === "minecraft:barrel") _barrels += 1;
          }
        }
      }
    } catch (_eSc) {}
  }

  _scans += 1;
  let _newCd = _tick + 200;
  let _snap = "core=" + _cx + "," + _cy + "," + _cz + "|barrels=" + _barrels;
  _p.putInt("sb_bux_scans", _scans);
  _p.putString("sb_bux_last_scan", _snap);
  _p.putInt("sb_bux_cd_tick", _newCd);

  _sb_v631_msg(
    _pl,
    "§a[實機方塊掃描 #" + _scans + "] §f核心=(" + _cx + "," + _cy + "," + _cz + ")｜週邊木桶=" + _barrels + "｜皆支援 Shift+右鍵實機互動。"
  );
  return { ok: true, scans: _scans, last: _snap, cdTick: _newCd, barrels: _barrels };
}

function _sb_cmdUiScale(_srv, _p, _pl, _mode) {
  let _cur = String(_p.getString("sb_ui_mode") || "compact");
  let _changes = Number(_p.getInt("sb_ui_mode_changes"));
  let _m = String(_mode || "status").toLowerCase();

  if (_m !== "compact" && _m !== "detailed" && _m !== "minimal") {
    _sb_v631_msg(_pl, "§b[UI 顯示密度] §f目前模式=§e" + _cur + "§f｜切換次數=" + _changes + "（可選 compact|detailed|minimal）");
    return { ok: true, uiMode: _cur, changes: _changes };
  }

  _changes += 1;
  _p.putString("sb_ui_mode", _m);
  _p.putInt("sb_ui_mode_changes", _changes);
  _sb_v631_msg(_pl, "§a[UI 顯示密度] §f已切換為 §e" + _m + "§f 模式（累計切換 #" + _changes + "）。");
  return { ok: true, uiMode: _m, changes: _changes };
}

function _sb_cmdInteractLog(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_ilog_views")) + 1;
  let _prev = String(_p.getString("sb_ilog_last") || "");
  let _bcn = Number(_p.getInt("sb_core_panel_opens"));
  let _gate = Number(_p.getInt("sb_gate_click_repairs"));
  let _comm = Number(_p.getInt("sb_comm_quick_opens"));
  let _brl = Number(_p.getInt("sb_barrel_clicks"));

  let _snap = "bcn=" + _bcn + "|gate=" + _gate + "|comm=" + _comm + "|barrel=" + _brl;
  _p.putInt("sb_ilog_views", _views);
  _p.putString("sb_ilog_last", _snap);

  _sb_v631_msg(
    _pl,
    "§b[實機互動統計 #" + _views + "] §f信標=" + _bcn + "｜城門=" + _gate +
    "｜通信機=" + _comm + "｜木桶=" + _brl + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap, barrelClicks: _brl };
}

BlockEvents.rightClicked("minecraft:barrel", _sb_ev => {
  try {
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    let _blk = _sb_ev.block;
    if (!_srv || !_pl || !_blk) return;
    if (String(_sb_ev.hand) !== "MAIN_HAND" || !_pl.isShiftKeyDown()) return;
    let _p = _srv.persistentData;
    let _cx = Number(_p.getInt("sb_core_x"));
    let _cz = Number(_p.getInt("sb_core_z"));
    let _dx = Number(_blk.x) - _cx;
    let _dz = Number(_blk.z) - _cz;
    if ((_dx * _dx + _dz * _dz) <= 2304) {
      let _clicks = Number(_p.getInt("sb_barrel_clicks")) + 1;
      _p.putInt("sb_barrel_clicks", _clicks);
      let _pname = String(_pl.scoreboardName);
      let _bar = [
        "",
        { "text": "§6§l[補給木桶實機面板 #" + _clicks + "] §f", "color": "gold" },
        { "text": "[每日補給] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion daily_claim claim" } },
        { "text": "[五合一快捷] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion quick_menu" } },
        { "text": "[整合戰報]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion unified_report" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_bar));
      _sb_ev.cancel();
    }
  } catch (_eBr) {}
});
