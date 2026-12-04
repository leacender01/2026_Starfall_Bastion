// Priority: 1
// Starfall Bastion v0.62.2 Systems (System Consolidation & UI/Block Interaction #2/3):
// 1. Consolidated Defense Hub (/bastion defense_hub [status|panel|fortify|force])
// 2. Unified Turret Tactical Presets (/bastion turret_preset [status|anti_boss|anti_air|swarm_clear])
// 3. Active Defense Alerts Filter (/bastion defense_alerts)
// 4. Tech Door Hinge Shift+RightClick Gate Status & Repair Shortcut

var _SB_V622_CLS = {};

function _sb_v622_cls(_k, _name) {
  if (_SB_V622_CLS[_k] === undefined) {
    try {
      _SB_V622_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V622_CLS[_k] = null;
    }
  }
  return _SB_V622_CLS[_k];
}

function _sb_v622_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v622_presetZh(_pr) {
  let _s = String(_pr || "balanced").toLowerCase();
  if (_s === "balanced") return "均衡防禦";
  if (_s === "anti_boss") return "反Boss重裝";
  if (_s === "anti_air") return "防空攔截";
  if (_s === "swarm_clear") return "群怪清場";
  return _s;
}

function _sb_v622_prioZh(_prio) {
  let _s = String(_prio || "closest").toLowerCase();
  if (_s === "boss") return "首領優先";
  if (_s === "air") return "空中優先";
  if (_s === "swarm") return "群體優先";
  if (_s === "closest") return "最近目標";
  return _s;
}

function _sb_v622_econPay(_pl, _cost) {
  let _econ = _sb_v622_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdDefenseHub(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_def_hub_uses"));
  let _cdTick = Number(_p.getInt("sb_def_hub_cd_tick"));
  let _shieldHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _shieldMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§a§l[星殞防禦中樞] §f點擊一鍵執行：\n", "color": "green" },
        { "text": "[一鍵防線加固(55銅)] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion defense_hub fortify" } },
        { "text": "[砲塔防空預設] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion turret_preset anti_air" } },
        { "text": "[砲塔打王預設] ", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion turret_preset anti_boss" } },
        { "text": "[異常警報篩檢]", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion defense_alerts" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, shieldHp: _shieldHp, shieldMax: _shieldMax, panel: true };
  }

  if (_m !== "fortify" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v622_msg(_pl, "§b[整合防禦中樞] §fMFFS=" + _shieldHp + "/" + _shieldMax + "｜累計加固=" + _uses + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, shieldHp: _shieldHp, shieldMax: _shieldMax, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v622_msg(_pl, "§c[整合防禦中樞] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, shieldHp: _shieldHp, shieldMax: _shieldMax, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v622_econPay(_pl, 55);
    if (!_paid.ok) {
      _sb_v622_msg(_pl, "§c[整合防禦中樞] §f一鍵防線加固需 §655§f 銅幣。");
      return { ok: false, uses: _uses, shieldHp: _shieldHp, shieldMax: _shieldMax, cdTick: _cdTick };
    }
  }

  let _newSh = Math.min(_shieldMax, _shieldHp + 200);
  _p.putInt("sb_mffs_shield_hp", _newSh);
  _p.putInt("sb_tur_standby", 0);
  _p.putInt("sb_gate_hp_north", Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_north"))) + 25));
  _p.putInt("sb_gate_hp_south", Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_south"))) + 25));
  _p.putInt("sb_gate_hp_east", Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_east"))) + 25));
  _p.putInt("sb_gate_hp_west", Math.min(1400, Math.max(0, Number(_p.getInt("sb_gate_hp_west"))) + 25));

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_def_hub_uses", _uses);
  _p.putInt("sb_def_hub_cd_tick", _newCd);
  _sb_v622_msg(_pl, "§a[整合防禦中樞] §f已為 MFFS +200（" + _newSh + "/" + _shieldMax + "）、四門各 +25 HP 並解除砲塔待機。");
  return { ok: true, uses: _uses, shieldHp: _newSh, shieldMax: _shieldMax, cdTick: _newCd };
}

function _sb_cmdTurretPreset(_srv, _p, _pl, _preset) {
  let _pr = String(_preset || "status").toLowerCase();
  let _cur = String(_p.getString("sb_turret_preset") || "balanced");
  let _sw = Number(_p.getInt("sb_turret_preset_switches"));

  if (_pr !== "anti_boss" && _pr !== "anti_air" && _pr !== "swarm_clear") {
    _sb_v622_msg(_pl, "§b[砲塔戰術預設] §f當前預設=§e" + _sb_v622_presetZh(_cur) + "§f｜切換次數=" + _sw);
    return { ok: true, preset: _cur, switches: _sw };
  }

  let _prioMap = { anti_boss: "boss", anti_air: "air", swarm_clear: "swarm" };
  _sw += 1;
  _p.putString("sb_turret_preset", _pr);
  _p.putInt("sb_turret_preset_switches", _sw);
  _p.putString("sb_turret_priority", _prioMap[_pr] || "closest");
  _sb_v622_msg(_pl, "§a[砲塔戰術預設] §f已套用 §e" + _sb_v622_presetZh(_pr) + "§f（目標優先權=" + _sb_v622_prioZh(_prioMap[_pr] || "closest") + "，切換 #" + _sw + "）。");
  return { ok: true, preset: _pr, switches: _sw };
}

function _sb_cmdDefenseAlerts(_srv, _p, _pl) {
  let _issues = [];
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _pwrHp = Number(_p.getInt("sb_power_hp"));
  let _shHp = Number(_p.getInt("sb_mffs_shield_hp"));
  let _shMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));
  if (_coreHp < _coreMax * 0.7) _issues.push("核心=" + _coreHp + "/" + _coreMax);
  if (_pwrHp < 70) _issues.push("電廠=" + _pwrHp + "%");
  if (_shHp < _shMax * 0.5) _issues.push("MFFS=" + _shHp + "/" + _shMax);
  if (Number(_p.getInt("sb_gate_hp_north")) < 80) _issues.push("北門低耐久");
  if (Number(_p.getInt("sb_gate_hp_south")) < 80) _issues.push("南門低耐久");
  if (Number(_p.getInt("sb_gate_hp_east")) < 80) _issues.push("東門低耐久");
  if (Number(_p.getInt("sb_gate_hp_west")) < 80) _issues.push("西門低耐久");

  let _checks = Number(_p.getInt("sb_def_alert_checks")) + 1;
  let _prev = String(_p.getString("sb_def_alert_last") || "");
  let _txt = _issues.length > 0 ? _issues.join(", ") : "ALL_GREEN";
  _p.putInt("sb_def_alert_checks", _checks);
  _p.putString("sb_def_alert_last", _txt);

  _sb_v622_msg(
    _pl,
    (_issues.length > 0 ? "§e[防禦異常篩檢 #" + _checks + "] §c待處理：" + _txt : "§a[防禦異常篩檢 #" + _checks + "] §f全防線綠燈，無異常。") +
    (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, checks: _checks, alertCount: _issues.length, summary: _txt };
}

BlockEvents.rightClicked("oritech:tech_door_hinge", _sb_ev => {
  try {
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    if (!_srv || !_pl) return;
    if (String(_sb_ev.hand) !== "MAIN_HAND" || !_pl.isShiftKeyDown()) return;
    let _p = _srv.persistentData;
    let _clicks = Number(_p.getInt("sb_gate_click_repairs")) + 1;
    _p.putInt("sb_gate_click_repairs", _clicks);
    let _pname = String(_pl.scoreboardName);
    let _msg = [
      "",
      {
        "text": "§b[城門檢修 #" + _clicks + "] §f北/南/東/西門=" +
        _p.getInt("sb_gate_hp_north") + "/" + _p.getInt("sb_gate_hp_south") + "/" +
        _p.getInt("sb_gate_hp_east") + "/" + _p.getInt("sb_gate_hp_west") + " ",
        "color": "white"
      },
      { "text": "[一鍵防線加固]", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion defense_hub fortify" } }
    ];
    _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_msg));
    _sb_ev.cancel();
  } catch (_eGateClk) {}
});
