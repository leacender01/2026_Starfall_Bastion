// Priority: 1
// Starfall Bastion v0.60.1 Systems (Tactical Defense & Turret Automation):
// 1. Turret Target Priority (/bastion turret_prio [status|boss|air|closest|swarm])
// 2. Turret Auto-Ammo Scheduling (/bastion turret_autoammo [status|on|off|refill|force])
// 3. MFFS Shield Overload Warning & Buffer (/bastion shield_warn [status|arm|test|force])
// 4. Unified Defense Diagnostic (/bastion defense_diag)

var _SB_V601_CLS = {};

function _sb_v601_cls(_k, _name) {
  if (_SB_V601_CLS[_k] === undefined) {
    try {
      _SB_V601_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V601_CLS[_k] = null;
    }
  }
  return _SB_V601_CLS[_k];
}

function _sb_v601_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v601_econPay(_pl, _cost) {
  let _econ = _sb_v601_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdTurretPrio(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _cur = String(_p.getString("sb_turret_priority") || "balanced");
  let _switches = Number(_p.getInt("sb_turret_prio_switches"));
  let _turretLv = Number(_p.getInt("sb_turret_lv"));
  let _turretMode = String(_p.getString("sb_turret_mode") || "balanced");

  if (_m !== "boss" && _m !== "air" && _m !== "closest" && _m !== "swarm") {
    _sb_v601_msg(
      _pl,
      "§b[砲塔目標優先權] §f當前模式=§e" + _cur + "§f｜砲塔等級=Lv" + _turretLv +
      "（作戰=" + _turretMode + "）｜切換次數=" + _switches
    );
    return { ok: true, priority: _cur, switches: _switches, turretLv: _turretLv, turretMode: _turretMode };
  }

  _switches += 1;
  _p.putString("sb_turret_priority", _m);
  _p.putInt("sb_turret_prio_switches", _switches);

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        _plist.get(_i).tell("§a[砲塔目標優先權] §f全基地砲塔鎖定目標已切換為 §e" + _m + "§f（第 #" + _switches + " 次調度）。");
      } catch (_eBr) {}
    }
  }
  _sb_v601_msg(_pl, "§a[砲塔目標優先權] §f已套用 §e" + _m + "§f（切換次數=" + _switches + "）。");
  return { ok: true, priority: _m, switches: _switches, turretLv: _turretLv, turretMode: _turretMode };
}

function _sb_cmdTurretAutoAmmo(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _on = Boolean(_p.getBoolean("sb_turret_autoammo_on"));
  let _runs = Number(_p.getInt("sb_turret_autoammo_runs"));
  let _cdTick = Number(_p.getInt("sb_turret_autoammo_cd_tick"));

  if (_m === "on" || _m === "off") {
    let _nextOn = (_m === "on");
    _p.putBoolean("sb_turret_autoammo_on", _nextOn);
    _sb_v601_msg(_pl, "§b[砲塔自動補彈] §f排程狀態已切換為 " + (_nextOn ? "§a開啟" : "§7關閉") + "§f。");
    return { ok: true, autoOn: _nextOn, runs: _runs, cdTick: _cdTick };
  }

  if (_m !== "refill" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v601_msg(
      _pl,
      "§b[砲塔自動補彈] §f排程=" + (_on ? "§a開啟" : "§7關閉") +
      "§f｜累計補給=" + _runs + "｜冷卻=" + _cdSec + "s"
    );
    return { ok: true, autoOn: _on, runs: _runs, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v601_msg(_pl, "§c[砲塔自動補彈] §f補彈調度冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, autoOn: _on, runs: _runs, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v601_econPay(_pl, 40);
    if (!_paid.ok) {
      _sb_v601_msg(_pl, "§c[砲塔自動補彈] §f啟動砲塔彈藥調度需 §640§f 銅幣。");
      return { ok: false, autoOn: _on, runs: _runs, cdTick: _cdTick };
    }
  }

  if (_pl != null) {
    let _ammo = _sb_v601_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
    if (_ammo) {
      try {
        _ammo.addAmmo(_pl, "tacz:9mm", 120);
        _ammo.addAmmo(_pl, "tacz:556x45", 60);
        _ammo.syncPlayer(_pl);
      } catch (_eAm) {}
    }
  }

  _runs += 1;
  let _newCd = _tick + 2400;
  _p.putBoolean("sb_turret_autoammo_on", true);
  _p.putInt("sb_turret_autoammo_runs", _runs);
  _p.putInt("sb_turret_autoammo_cd_tick", _newCd);
  _sb_v601_msg(_pl, "§a[砲塔自動補彈] §f已補充虛擬彈藥 §e9mm +120 / 5.56 +60§f（累計 #" + _runs + "）。");
  return { ok: true, autoOn: true, runs: _runs, cdTick: _newCd };
}

function _sb_cmdShieldWarn(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _armed = Boolean(_p.getBoolean("sb_shield_warn_armed"));
  let _triggers = Number(_p.getInt("sb_shield_warn_triggers"));
  let _cdTick = Number(_p.getInt("sb_shield_warn_cd_tick"));
  let _shieldHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _shieldMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));

  if (_m === "arm") {
    let _nextArm = !_armed;
    _p.putBoolean("sb_shield_warn_armed", _nextArm);
    _sb_v601_msg(_pl, "§b[護盾過載預警] §f自動警報已切換為 " + (_nextArm ? "§a武裝警戒" : "§7待機") + "§f。");
    return { ok: true, armed: _nextArm, triggers: _triggers, shieldHp: _shieldHp, shieldMax: _shieldMax };
  }

  if (_m !== "test" && _m !== "force") {
    let _pct = Math.round((_shieldHp / _shieldMax) * 100);
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v601_msg(
      _pl,
      "§b[護盾過載預警] §f狀態=" + (_armed ? "§a武裝" : "§7待機") +
      "§f｜MFFS=§b" + _shieldHp + "/" + _shieldMax + " (" + _pct + "%)§f｜觸發=" + _triggers + "｜冷卻=" + _cdSec + "s"
    );
    return { ok: true, armed: _armed, triggers: _triggers, shieldHp: _shieldHp, shieldMax: _shieldMax };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v601_msg(_pl, "§c[護盾過載預警] §f緊急緩衝冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, armed: _armed, triggers: _triggers, shieldHp: _shieldHp, shieldMax: _shieldMax };
  }
  if (!_force) {
    let _paid = _sb_v601_econPay(_pl, 45);
    if (!_paid.ok) {
      _sb_v601_msg(_pl, "§c[護盾過載預警] §f啟動緊急護盾緩衝需 §645§f 銅幣。");
      return { ok: false, armed: _armed, triggers: _triggers, shieldHp: _shieldHp, shieldMax: _shieldMax };
    }
  }

  let _newShield = Math.min(_shieldMax, _shieldHp + 250);
  _triggers += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_mffs_shield_hp", _newShield);
  _p.putBoolean("sb_shield_warn_armed", true);
  _p.putInt("sb_shield_warn_triggers", _triggers);
  _p.putInt("sb_shield_warn_cd_tick", _newCd);

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _j = 0; _j < _plist.size(); _j++) {
      try {
        _plist.get(_j).tell("§6§l[護盾過載預警] §f已注入緊急緩衝 +250 HP，目前 MFFS 護盾 §b" + _newShield + "/" + _shieldMax + "§f！");
      } catch (_eWr) {}
    }
  }
  _sb_v601_msg(_pl, "§a[護盾過載預警] §f緩衝完成：MFFS=§b" + _newShield + "/" + _shieldMax + "§f（累計 #" + _triggers + "）。");
  return { ok: true, armed: true, triggers: _triggers, shieldHp: _newShield, shieldMax: _shieldMax };
}

function _sb_cmdDefenseDiag(_srv, _p, _pl) {
  let _turretLv = Number(_p.getInt("sb_turret_lv"));
  let _turretMode = String(_p.getString("sb_turret_mode") || "balanced");
  let _turretPrio = String(_p.getString("sb_turret_priority") || "balanced");
  let _autoAmmo = Boolean(_p.getBoolean("sb_turret_autoammo_on"));
  let _shieldHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _shieldMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));
  let _shieldArmed = Boolean(_p.getBoolean("sb_shield_warn_armed"));
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _powerPct = Math.max(0, Math.min(100, Number(_p.getInt("sb_power_hp"))));
  let _gN = Number(_p.getInt("sb_gate_hp_north"));
  let _gS = Number(_p.getInt("sb_gate_hp_south"));
  let _gE = Number(_p.getInt("sb_gate_hp_east"));
  let _gW = Number(_p.getInt("sb_gate_hp_west"));

  let _checks = Number(_p.getInt("sb_def_diag_checks")) + 1;
  let _prevDiag = String(_p.getString("sb_def_diag_last") || "");
  let _summary = "turretLv=" + _turretLv + "|prio=" + _turretPrio + "|autoAmmo=" + _autoAmmo +
    "|shield=" + _shieldHp + "/" + _shieldMax + "|core=" + _coreHp + "/" + _coreMax + "|pwr=" + _powerPct + "%";
  _p.putInt("sb_def_diag_checks", _checks);
  _p.putString("sb_def_diag_last", _summary);

  _sb_v601_msg(
    _pl,
    "§b§l[防線總覽診斷 #" + _checks + "] §f砲塔 Lv" + _turretLv + " (" + _turretMode + "/" + _turretPrio +
    ", 自動補彈=" + (_autoAmmo ? "§a開" : "§7關") + "§f)｜MFFS=§b" + _shieldHp + "/" + _shieldMax +
    "§f (預警=" + (_shieldArmed ? "§a武裝" : "§7待機") + "§f)｜電廠=" + _powerPct + "%｜核心=" + _coreHp + "/" + _coreMax +
    "｜四門 N/S/E/W=" + _gN + "/" + _gS + "/" + _gE + "/" + _gW + (prevExists(_prevDiag) ? "" : "")
  );
  return {
    ok: true,
    checks: _checks,
    turretLv: _turretLv,
    priority: _turretPrio,
    shieldHp: _shieldHp,
    summary: _summary
  };
}

function prevExists(_s) {
  return Boolean(_s && _s.length > 0);
}
