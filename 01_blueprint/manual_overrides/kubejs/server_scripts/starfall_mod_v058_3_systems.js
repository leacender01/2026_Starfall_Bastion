// Priority: 1
// Starfall Bastion v0.58.3 Systems:
// 1. Core Kinetic Repulsor (/bastion repulsor [status|pulse|force])
// 2. Emergency Mag Resupply (/bastion mag_rush [status|send|force])
// 3. Daily Core Stabilizer Grant (/bastion stabilizer [status|claim|force])
// 4. Bastion Quick Audit (/bastion quick_audit)

var _SB_V583_CLS = {};

function _sb_v583_cls(_k, _name) {
  if (_SB_V583_CLS[_k] === undefined) {
    try {
      _SB_V583_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V583_CLS[_k] = null;
    }
  }
  return _SB_V583_CLS[_k];
}

function _sb_v583_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v583_econPay(_pl, _cost) {
  let _econ = _sb_v583_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdRepulsor(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_repulsor_uses"));
  let _cdTick = Number(_p.getInt("sb_repulsor_cd_tick"));

  if (_m !== "pulse" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v583_msg(_pl, "§b[動能斥力脈衝] §f累計施放=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, affected: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v583_msg(_pl, "§c[動能斥力脈衝] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, affected: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v583_econPay(_pl, 35);
    if (!_paid.ok) {
      _sb_v583_msg(_pl, "§c[動能斥力脈衝] §f需要 §635§f 銅幣才能啟動斥力震波。");
      return { ok: false, uses: _uses, affected: 0, cdTick: _cdTick };
    }
  }

  let _affected = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v583_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v583_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 28, _cy - 16, _cz - 28, _cx + 28, _cy + 16, _cz + 28);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.potionEffects.add("minecraft:weakness", 120, 1, false, true);
              _ent.potionEffects.add("minecraft:slowness", 120, 1, false, true);
              _ent.attack(_lvl.damageSources().magic(), 5);
              _affected += 1;
            } catch (_eRep) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_repulsor_uses", _uses);
  _p.putInt("sb_repulsor_cd_tick", _newCd);
  _sb_v583_msg(_pl, "§b[動能斥力脈衝] §f擊弱並緩速 §e" + _affected + "§f 名逼近敵軍（造成 5 魔傷）。");
  return { ok: true, uses: _uses, affected: _affected, cdTick: _newCd };
}

function _sb_cmdMagRush(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_mag_rush_uses"));
  let _cdTick = Number(_p.getInt("sb_mag_rush_cd_tick"));

  if (_m !== "send" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v583_msg(_pl, "§b[緊急彈匣快遞] §f累計派發=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, supplied: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v583_msg(_pl, "§c[緊急彈匣快遞] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, supplied: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v583_econPay(_pl, 30);
    if (!_paid.ok) {
      _sb_v583_msg(_pl, "§c[緊急彈匣快遞] §f需要 §630§f 銅幣才能派遣彈匣快遞。");
      return { ok: false, uses: _uses, supplied: 0, cdTick: _cdTick };
    }
  }

  let _ammo = _sb_v583_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
  let _supplied = 0;
  if (_srv && _srv.players && _ammo) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _ammo.addAmmo(_pEnt, "tacz:9mm", 128);
        _ammo.addAmmo(_pEnt, "tacz:556x45", 64);
        _supplied += 1;
      } catch (_eAm) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_mag_rush_uses", _uses);
  _p.putInt("sb_mag_rush_cd_tick", _newCd);
  _sb_v583_msg(_pl, "§a[緊急彈匣快遞] §f已為 §e" + _supplied + "§f 名隊員直入彈匣（9mm+128 / 5.56+64）。");
  return { ok: true, uses: _uses, supplied: _supplied, cdTick: _newCd };
}

function _sb_cmdStabilizer(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_stabilizer_last_day"));
  let _claims = Number(_p.getInt("sb_stabilizer_claims"));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v583_msg(
      _pl,
      "§b[核心穩定維護劑] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") + "§f｜累計維護=" + _claims
    );
    return {
      ok: true,
      day: _day,
      claims: _claims,
      coreHp: Number(_p.getInt("sb_core_hp")),
      powerHp: Number(_p.getInt("sb_power_hp"))
    };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v583_msg(_pl, "§e[核心穩定維護劑] §f第 " + _day + " 天穩定維護今日已執行過。");
    return {
      ok: false,
      day: _day,
      claims: _claims,
      coreHp: Number(_p.getInt("sb_core_hp")),
      powerHp: Number(_p.getInt("sb_power_hp"))
    };
  }

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _newCore = Math.min(_coreMax, _coreHp + 60);
  let _powerHp = Number(_p.getInt("sb_power_hp"));
  let _newPower = Math.min(100, _powerHp + 15);

  _claims += 1;
  _p.putInt("sb_core_hp", _newCore);
  _p.putInt("sb_power_hp", _newPower);
  _p.putInt("sb_stabilizer_last_day", _day);
  _p.putInt("sb_stabilizer_claims", _claims);
  _sb_v583_msg(
    _pl,
    "§a[核心穩定維護劑] §f已注入第 " + _day + " 天穩定劑：核心 §a" + _newCore + "/" + _coreMax + "§f｜電廠 §e" + _newPower + "%§f。"
  );
  return { ok: true, day: _day, claims: _claims, coreHp: _newCore, powerHp: _newPower };
}

function _sb_cmdQuickAudit(_srv, _p, _pl) {
  let _coreLv = Number(_p.getInt("sb_core_lv"));
  let _wallLv = Number(_p.getInt("sb_wall_lv"));
  let _turretLv = Number(_p.getInt("sb_turret_lv"));
  let _powerHp = Number(_p.getInt("sb_power_hp"));
  let _warchest = Number(_p.getInt("sb_warchest_copper"));
  let _minGate = Math.min(
    Number(_p.getInt("sb_gate_hp_north")),
    Number(_p.getInt("sb_gate_hp_south")),
    Number(_p.getInt("sb_gate_hp_east")),
    Number(_p.getInt("sb_gate_hp_west"))
  );

  let _checks = Number(_p.getInt("sb_qaudit_checks")) + 1;
  let _summary = "C" + _coreLv + "/W" + _wallLv + "/T" + _turretLv + "|minG=" + _minGate + "|P=" + _powerHp + "|WC=" + _warchest;
  _p.putString("sb_qaudit_last", _summary);
  _p.putInt("sb_qaudit_checks", _checks);

  _sb_v583_msg(
    _pl,
    "§b[快速戰備稽核 #" + _checks + "] §f等級(C" + _coreLv + "/W" + _wallLv + "/T" + _turretLv +
    ")｜最低門HP=§e" + _minGate + "§f｜電廠=§a" + _powerHp + "%§f｜金庫=§6" + _warchest
  );
  return { ok: true, minGate: _minGate, powerHp: _powerHp, warchest: _warchest, checks: _checks };
}
