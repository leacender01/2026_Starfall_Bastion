// Priority: 1
// Starfall Bastion v0.60.2 Systems (Tactical Defense & Turret Automation #2/3):
// 1. Turret Liquid Cooling (/bastion turret_cooling [status|flush|force])
// 2. MFFS Shield Capacitor Boost (/bastion shield_cap [status|boost|force])
// 3. Perimeter Gate Lock (/bastion perimeter_lock [status|seal|force])
// 4. Turret Combat & Ammo Audit (/bastion turret_audit)

var _SB_V602_CLS = {};

function _sb_v602_cls(_k, _name) {
  if (_SB_V602_CLS[_k] === undefined) {
    try {
      _SB_V602_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V602_CLS[_k] = null;
    }
  }
  return _SB_V602_CLS[_k];
}

function _sb_v602_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v602_econPay(_pl, _cost) {
  let _econ = _sb_v602_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdTurretCooling(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_tur_cool_uses"));
  let _cdTick = Number(_p.getInt("sb_tur_cool_cd_tick"));
  let _standby = Number(_p.getInt("sb_tur_standby"));

  if (_m !== "flush" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v602_msg(_pl, "§b[砲塔液冷清膛] §f待機值=" + _standby + "｜累計清膛=" + _uses + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, standby: _standby, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v602_msg(_pl, "§c[砲塔液冷清膛] §f液冷循環冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, standby: _standby, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v602_econPay(_pl, 40);
    if (!_paid.ok) {
      _sb_v602_msg(_pl, "§c[砲塔液冷清膛] §f啟動砲塔液冷需 §640§f 銅幣。");
      return { ok: false, uses: _uses, standby: _standby, cdTick: _cdTick };
    }
  }

  _p.putInt("sb_tur_standby", 0);
  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        _plist.get(_i).potionEffects.add("minecraft:haste", 400, 0, false, true);
      } catch (_eHs) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_tur_cool_uses", _uses);
  _p.putInt("sb_tur_cool_cd_tick", _newCd);
  _sb_v602_msg(_pl, "§a[砲塔液冷清膛] §f已清除砲塔待機鎖並賦予全隊 20 秒急迫 I（累計 #" + _uses + "）。");
  return { ok: true, uses: _uses, standby: 0, cdTick: _newCd };
}

function _sb_cmdShieldCap(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_shield_cap_uses"));
  let _cdTick = Number(_p.getInt("sb_shield_cap_cd_tick"));
  let _curHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _curMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));

  if (_m !== "boost" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v602_msg(_pl, "§b[MFFS 電容擴容] §f護盾=§b" + _curHp + "/" + _curMax + "§f｜累計擴容=" + _uses + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, shieldHp: _curHp, shieldMax: _curMax, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v602_msg(_pl, "§c[MFFS 電容擴容] §f電容充電冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, shieldHp: _curHp, shieldMax: _curMax, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v602_econPay(_pl, 55);
    if (!_paid.ok) {
      _sb_v602_msg(_pl, "§c[MFFS 電容擴容] §f護盾電容擴容需 §655§f 銅幣。");
      return { ok: false, uses: _uses, shieldHp: _curHp, shieldMax: _curMax, cdTick: _cdTick };
    }
  }

  let _newMax = Math.min(4000, _curMax + 200);
  let _newHp = Math.min(_newMax, _curHp + 200);
  _uses += 1;
  let _newCd = _tick + 3000;
  _p.putInt("sb_mffs_shield_max_hp", _newMax);
  _p.putInt("sb_mffs_shield_hp", _newHp);
  _p.putInt("sb_shield_cap_uses", _uses);
  _p.putInt("sb_shield_cap_cd_tick", _newCd);
  _sb_v602_msg(_pl, "§a[MFFS 電容擴容] §f護盾上限與電量已提升至 §b" + _newHp + "/" + _newMax + "§f（累計 #" + _uses + "）。");
  return { ok: true, uses: _uses, shieldHp: _newHp, shieldMax: _newMax, cdTick: _newCd };
}

function _sb_cmdPerimeterLock(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_perim_lock_uses"));
  let _cdTick = Number(_p.getInt("sb_perim_lock_cd_tick"));
  let _gN = Number(_p.getInt("sb_gate_hp_north"));
  let _gS = Number(_p.getInt("sb_gate_hp_south"));
  let _gE = Number(_p.getInt("sb_gate_hp_east"));
  let _gW = Number(_p.getInt("sb_gate_hp_west"));

  if (_m !== "seal" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v602_msg(_pl, "§b[外牆門禁鎖固] §f四門 N/S/E/W=" + _gN + "/" + _gS + "/" + _gE + "/" + _gW + "｜累計=" + _uses + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, n: _gN, s: _gS, e: _gE, w: _gW, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v602_msg(_pl, "§c[外牆門禁鎖固] §f液壓門栓冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, n: _gN, s: _gS, e: _gE, w: _gW, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v602_econPay(_pl, 45);
    if (!_paid.ok) {
      _sb_v602_msg(_pl, "§c[外牆門禁鎖固] §f補強四向城門需 §645§f 銅幣。");
      return { ok: false, uses: _uses, n: _gN, s: _gS, e: _gE, w: _gW, cdTick: _cdTick };
    }
  }

  let _n2 = Math.min(1400, Math.max(0, _gN) + 30);
  let _s2 = Math.min(1400, Math.max(0, _gS) + 30);
  let _e2 = Math.min(1400, Math.max(0, _gE) + 30);
  let _w2 = Math.min(1400, Math.max(0, _gW) + 30);
  _p.putInt("sb_gate_hp_north", _n2);
  _p.putInt("sb_gate_hp_south", _s2);
  _p.putInt("sb_gate_hp_east", _e2);
  _p.putInt("sb_gate_hp_west", _w2);

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_perim_lock_uses", _uses);
  _p.putInt("sb_perim_lock_cd_tick", _newCd);
  _sb_v602_msg(_pl, "§a[外牆門禁鎖固] §f四向城門各補強 +30 HP（N/S/E/W=" + _n2 + "/" + _s2 + "/" + _e2 + "/" + _w2 + "）。");
  return { ok: true, uses: _uses, n: _n2, s: _s2, e: _e2, w: _w2, cdTick: _newCd };
}

function _sb_cmdTurretAudit(_srv, _p, _pl) {
  let _lv = Number(_p.getInt("sb_turret_lv"));
  let _kills = Number(_p.getInt("sb_turret_kills"));
  let _ammo = Number(_p.getInt("sb_turret_ammo_spent"));
  let _prio = String(_p.getString("sb_turret_priority") || "balanced");
  let _autoRuns = Number(_p.getInt("sb_turret_autoammo_runs"));
  let _coolRuns = Number(_p.getInt("sb_tur_cool_uses"));
  let _checks = Number(_p.getInt("sb_tur_audit_checks")) + 1;
  let _prev = String(_p.getString("sb_tur_audit_last") || "");
  let _rec = "lv=" + _lv + "|kills=" + _kills + "|ammo=" + _ammo + "|prio=" + _prio + "|aa=" + _autoRuns + "|cool=" + _coolRuns;

  _p.putInt("sb_tur_audit_checks", _checks);
  _p.putString("sb_tur_audit_last", _rec);
  _sb_v602_msg(
    _pl,
    "§b[砲塔戰損稽核 #" + _checks + "] §fLv" + _lv + "｜擊殺=" + _kills + "｜彈耗=" + _ammo +
    "｜優先權=" + _prio + "｜補彈=" + _autoRuns + "｜液冷=" + _coolRuns + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, checks: _checks, lv: _lv, kills: _kills, summary: _rec };
}
