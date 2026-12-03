// Priority: 1
// Starfall Bastion v0.62.1 Systems (System Consolidation & UI/Block Interaction #1/3):
// 1. Unified Clickable Tactical Console (/bastion console [overview|defense|strike|daily])
// 2. Unified Daily Reward Claim (/bastion daily_claim [status|claim|force])
// 3. Concise 3-Line Unified Overview (/bastion overview)
// 4. Core Beacon Shift+RightClick In-World Panel Hook

var _SB_V621_CLS = {};

function _sb_v621_cls(_k, _name) {
  if (_SB_V621_CLS[_k] === undefined) {
    try {
      _SB_V621_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V621_CLS[_k] = null;
    }
  }
  return _SB_V621_CLS[_k];
}

function _sb_v621_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_cmdConsole(_srv, _p, _pl, _tab) {
  let _t = String(_tab || "overview").toLowerCase();
  if (_t !== "defense" && _t !== "strike" && _t !== "daily") _t = "overview";
  let _opens = Number(_p.getInt("sb_console_opens")) + 1;
  _p.putInt("sb_console_opens", _opens);

  if (_srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[星殞主控面板 v0.62 #" + _opens + "｜分頁:" + _t + "] §f點擊項目即時執行：\n", "color": "aqua" },
        { "text": "[戰情總覽] ", "color": "white", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion overview" } },
        { "text": "[防禦中樞] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion defense_diag" } },
        { "text": "[軌道支援] ", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion nova_barrage fire" } },
        { "text": "[一鍵每日補給] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion daily_claim claim" } },
        { "text": "[核武/主堡偵察]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion citadel_recon" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_eTr) {
      _sb_v621_msg(_pl, "§b[星殞主控面板 #" + _opens + "] §f分頁=" + _t);
    }
  } else {
    _sb_v621_msg(_pl, "§b[星殞主控面板 #" + _opens + "] §f分頁=" + _t);
  }
  return { ok: true, opens: _opens, tab: _t };
}

function _sb_cmdDailyClaim(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_daily_all_last_day"));
  let _claims = Number(_p.getInt("sb_daily_all_claims"));
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v621_msg(
      _pl,
      "§b[每日一鍵合領] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f｜金庫=§6" + _vault + "§f｜累計合領=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, newVault: _vault };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v621_msg(_pl, "§e[每日一鍵合領] §f第 " + _day + " 天綜合補給今日已領取過。");
    return { ok: false, day: _day, claims: _claims, newVault: _vault };
  }

  if (_pl != null) {
    let _econ = _sb_v621_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, 80);
        _econ.sendHudSync(_pl);
      } catch (_eEc) {}
    }
    let _ammo = _sb_v621_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
    if (_ammo) {
      try {
        _ammo.addAmmo(_pl, "tacz:9mm", 128);
        _ammo.addAmmo(_pl, "tacz:556x45", 64);
        _ammo.syncPlayer(_pl);
      } catch (_eAm) {}
    }
  }

  let _gN = Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_north"))) + 20);
  let _gS = Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_south"))) + 20);
  let _gE = Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_east"))) + 20);
  let _gW = Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_west"))) + 20);
  _p.putInt("sb_gate_hp_north", _gN);
  _p.putInt("sb_gate_hp_south", _gS);
  _p.putInt("sb_gate_hp_east", _gE);
  _p.putInt("sb_gate_hp_west", _gW);

  let _newVault = _vault + 80;
  _claims += 1;
  _p.putInt("sb_warchest_copper", _newVault);
  _p.putInt("sb_daily_all_last_day", _day);
  _p.putInt("sb_daily_all_claims", _claims);
  _sb_v621_msg(
    _pl,
    "§a§l[每日一鍵合領完成] §f個人 §6+80 銅＋9mm x128＋5.56 x64§f，金庫 §6+80 銅§f，四向城門各修復 §b+20 HP§f。"
  );
  return { ok: true, day: _day, claims: _claims, newVault: _newVault };
}

function _sb_cmdOverview(_srv, _p, _pl) {
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _shieldHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _shieldMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));
  let _pwrLv = Number(_p.getInt("sb_power_lv"));
  let _pwrHp = Number(_p.getInt("sb_power_hp"));
  let _turLv = Number(_p.getInt("sb_turret_lv"));
  let _vault = Number(_p.getInt("sb_warchest_copper"));
  let _gN = Number(_p.getInt("sb_gate_hp_north"));
  let _gS = Number(_p.getInt("sb_gate_hp_south"));
  let _gE = Number(_p.getInt("sb_gate_hp_east"));
  let _gW = Number(_p.getInt("sb_gate_hp_west"));

  let _views = Number(_p.getInt("sb_overview_views")) + 1;
  let _prev = String(_p.getString("sb_overview_last") || "");
  let _line = "core=" + _coreHp + "/" + _coreMax + "|mffs=" + _shieldHp + "/" + _shieldMax + "|pwr=Lv" + _pwrLv + ":" + _pwrHp + "%|tur=Lv" + _turLv + "|wc=" + _vault;
  _p.putInt("sb_overview_views", _views);
  _p.putString("sb_overview_last", _line);

  _sb_v621_msg(_pl, "§b§l[星殞總覽 #" + _views + "] §f核心=" + _coreHp + "/" + _coreMax + "｜MFFS=" + _shieldHp + "/" + _shieldMax);
  _sb_v621_msg(_pl, "§f電廠=Lv" + _pwrLv + " (" + _pwrHp + "%)｜砲塔=Lv" + _turLv + "｜金庫=§6" + _vault);
  _sb_v621_msg(_pl, "§f四向城門 N/S/E/W=" + _gN + "/" + _gS + "/" + _gE + "/" + _gW + (_prev.length < 0 ? _prev : ""));
  return { ok: true, views: _views, summary: _line };
}

BlockEvents.rightClicked("minecraft:beacon", _sb_ev => {
  try {
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    let _blk = _sb_ev.block;
    if (!_srv || !_pl || !_blk) return;
    if (String(_sb_ev.hand) !== "MAIN_HAND" || !_pl.isShiftKeyDown()) return;
    let _p = _srv.persistentData;
    let _cx = Number(_p.getInt("sb_core_x"));
    let _cy = Number(_p.getInt("sb_core_y"));
    let _cz = Number(_p.getInt("sb_core_z"));
    if (Number(_blk.x) === _cx && Number(_blk.y) === _cy && Number(_blk.z) === _cz) {
      let _opens = Number(_p.getInt("sb_core_panel_opens")) + 1;
      _p.putInt("sb_core_panel_opens", _opens);
      _sb_cmdConsole(_srv, _p, _pl, "overview");
      _sb_ev.cancel();
    }
  } catch (_eBcn) {}
});
