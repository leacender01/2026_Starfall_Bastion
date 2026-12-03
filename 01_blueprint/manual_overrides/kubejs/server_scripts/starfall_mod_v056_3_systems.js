// Priority: 1
// Starfall Bastion v0.56.3 Systems:
// 1. Turret Overdrive Volley (/bastion volley [status|fire|force])
// 2. Squad Rally Recall (/bastion rally [status|call|force])
// 3. Daily Ration Voucher (/bastion ration [status|claim|force])
// 4. Bastion Defense Rating (/bastion rating)

var _SB_V563_CLS = {};

function _sb_v563_cls(_k, _name) {
  if (_SB_V563_CLS[_k] === undefined) {
    try {
      _SB_V563_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V563_CLS[_k] = null;
    }
  }
  return _SB_V563_CLS[_k];
}

function _sb_v563_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v563_econPay(_pl, _cost) {
  let _econ = _sb_v563_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdVolley(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_volley_uses"));
  let _cdTick = Number(_p.getInt("sb_volley_cd_tick"));
  let _hitsTotal = Number(_p.getInt("sb_volley_hits"));

  if (_m !== "fire" && _m !== "force") {
    let _rem = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v563_msg(_pl, "§b[砲塔齊射] §f累計啟動=§e" + _uses + "§f｜累計命中=§c" + _hitsTotal + "§f｜冷卻剩餘=§e" + _rem + "s");
    return { ok: true, uses: _uses, hits: 0, dmg: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v563_msg(_pl, "§c[砲塔齊射] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, dmg: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v563_econPay(_pl, 50);
    if (!_paid.ok) {
      _sb_v563_msg(_pl, "§c[砲塔齊射] §f需要 §650§f 銅幣才能啟動超載齊射。");
      return { ok: false, uses: _uses, hits: 0, dmg: 0, cdTick: _cdTick };
    }
  }

  let _turretLv = Math.max(0, Number(_p.getInt("sb_turret_lv")));
  let _dmg = 6 + _turretLv * 2;
  let _hits = 0;

  if (_lvl != null) {
    let _aabbCls = _sb_v563_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v563_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 40, _cy - 20, _cz - 40, _cx + 40, _cy + 20, _cz + 40);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.attack(_lvl.damageSources().magic(), _dmg);
              _hits += 1;
            } catch (_eAtk) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  _hitsTotal += _hits;
  let _newCd = _tick + 1800;
  _p.putInt("sb_volley_uses", _uses);
  _p.putInt("sb_volley_hits", _hitsTotal);
  _p.putInt("sb_volley_cd_tick", _newCd);
  _sb_v563_msg(_pl, "§c[砲塔齊射] §f全週界超載齊射完成！命中 §e" + _hits + "§f 名敵軍（單發傷害 §c" + _dmg + "§f）。");
  return { ok: true, uses: _uses, hits: _hits, dmg: _dmg, cdTick: _newCd };
}

function _sb_cmdRally(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_rally_uses"));
  let _cdTick = Number(_p.getInt("sb_rally_cd_tick"));

  if (_m !== "call" && _m !== "force") {
    let _rem = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v563_msg(_pl, "§b[小隊集結] §f累計呼叫=§e" + _uses + "§f｜冷卻剩餘=§e" + _rem + "s");
    return { ok: true, uses: _uses, rallied: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v563_msg(_pl, "§c[小隊集結] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, rallied: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v563_econPay(_pl, 30);
    if (!_paid.ok) {
      _sb_v563_msg(_pl, "§c[小隊集結] §f啟動全員回防需要 §630§f 銅幣。");
      return { ok: false, uses: _uses, rallied: 0, cdTick: _cdTick };
    }
  }

  let _cx = Number(_p.getInt("sb_core_x")) + 0.5;
  let _cy = Number(_p.getInt("sb_core_y")) + 1.0;
  let _cz = Number(_p.getInt("sb_core_z")) + 0.5;
  let _rallied = 0;

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _pEnt.teleportTo(_cx, _cy, _cz);
        _pEnt.potionEffects.add("minecraft:resistance", 200, 1, false, true);
        _rallied += 1;
      } catch (_eTp) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_rally_uses", _uses);
  _p.putInt("sb_rally_cd_tick", _newCd);
  _sb_v563_msg(_pl, "§a[小隊集結] §f已召喚 §e" + _rallied + "§f 名隊員回防星殞核心並獲得 10 秒抗性 II。");
  return { ok: true, uses: _uses, rallied: _rallied, cdTick: _newCd };
}

function _sb_cmdRation(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_ration_last_day"));
  let _claims = Number(_p.getInt("sb_ration_claims"));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v563_msg(
      _pl,
      "§b[每日配給] §f第 " + _day + " 天配給=" + (_avail ? "§a可領取" : "§7已領取") + "§f｜累計領取=§e" + _claims
    );
    return { ok: true, day: _day, claims: _claims, available: _avail };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v563_msg(_pl, "§e[每日配給] §f第 " + _day + " 天戰備配給今日已領取過。");
    return { ok: false, day: _day, claims: _claims };
  }

  if (_pl != null) {
    let _econ = _sb_v563_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, 30);
        _econ.sendHudSync(_pl);
      } catch (_eEc) {}
    }
    let _ammo = _sb_v563_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
    if (_ammo) {
      try {
        _ammo.addAmmo(_pl, "tacz:9mm", 64);
        _ammo.addAmmo(_pl, "tacz:556x45", 32);
      } catch (_eAm) {}
    }
  }

  _claims += 1;
  _p.putInt("sb_ration_last_day", _day);
  _p.putInt("sb_ration_claims", _claims);
  _sb_v563_msg(_pl, "§a[每日配給] §f已發放第 " + _day + " 天補給：§6+30 銅幣§f、§e9mm x64§f、§e5.56 x32§f。");
  return { ok: true, day: _day, claims: _claims };
}

function _sb_cmdRating(_srv, _p, _pl) {
  let _coreLv = Math.max(0, Number(_p.getInt("sb_core_lv")));
  let _wallLv = Math.max(0, Number(_p.getInt("sb_wall_lv")));
  let _turretLv = Math.max(0, Number(_p.getInt("sb_turret_lv")));
  let _powerHp = Math.max(0, Math.min(100, Number(_p.getInt("sb_power_hp"))));
  let _gateAvg = (
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_north")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_south")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_east")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_west"))))
  ) / (4 * 120);

  let _friendlyOutposts = 0;
  if (typeof _sb_buildWarfrontOutpostList === "function") {
    try {
      let _list = _sb_buildWarfrontOutpostList(_p);
      for (let _i = 0; _i < _list.length; _i++) {
        if (String(_list[_i].owner) === "friendly") {
          _friendlyOutposts += 1;
        }
      }
    } catch (_eWf) {}
  }

  let _raw = (
    _gateAvg * 25 +
    (_powerHp / 100) * 20 +
    Math.min(_coreLv, 5) * 5 +
    Math.min(_wallLv, 5) * 3 +
    Math.min(_turretLv, 5) * 3 +
    Math.min(_friendlyOutposts, 6) * 2.5
  );
  let _score = Math.max(0, Math.min(100, Math.round(_raw)));
  let _grade = "D";
  if (_score >= 90) _grade = "S";
  else if (_score >= 75) _grade = "A";
  else if (_score >= 60) _grade = "B";
  else if (_score >= 40) _grade = "C";

  let _checks = Number(_p.getInt("sb_rating_checks")) + 1;
  _p.putInt("sb_rating_last_score", _score);
  _p.putInt("sb_rating_checks", _checks);

  _sb_v563_msg(
    _pl,
    "§b[防禦評級] §f綜合戰備評分=§e" + _score + "/100 §f(評級 §6" + _grade + "§f)｜我方據點=§a" + _friendlyOutposts + "§f｜第 " + _checks + " 次評核"
  );
  return { ok: true, score: _score, grade: _grade, checks: _checks };
}
