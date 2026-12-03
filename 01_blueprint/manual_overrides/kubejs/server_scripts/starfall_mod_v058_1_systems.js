// Priority: 1
// Starfall Bastion v0.58.1 Systems:
// 1. Core Emergency Nanite Patch (/bastion nanite [status|patch|force])
// 2. Tactical Smoke Screen (/bastion smoke [status|pop|force])
// 3. Daily Readiness Bonus (/bastion readiness [status|claim|force])
// 4. Logistics Pressure Check (/bastion pressure)

var _SB_V581_CLS = {};

function _sb_v581_cls(_k, _name) {
  if (_SB_V581_CLS[_k] === undefined) {
    try {
      _SB_V581_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V581_CLS[_k] = null;
    }
  }
  return _SB_V581_CLS[_k];
}

function _sb_v581_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v581_econPay(_pl, _cost) {
  let _econ = _sb_v581_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdNanite(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_nanite_uses"));
  let _cdTick = Number(_p.getInt("sb_nanite_cd_tick"));

  if (_m !== "patch" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v581_msg(_pl, "§b[核心奈米修補] §f累計啟動=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, healed: 0, newHp: Number(_p.getInt("sb_core_hp")), cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v581_msg(_pl, "§c[核心奈米修補] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, healed: 0, newHp: Number(_p.getInt("sb_core_hp")), cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v581_econPay(_pl, 50);
    if (!_paid.ok) {
      _sb_v581_msg(_pl, "§c[核心奈米修補] §f需要 §650§f 銅幣才能啟動核心搶修。");
      return { ok: false, uses: _uses, healed: 0, newHp: Number(_p.getInt("sb_core_hp")), cdTick: _cdTick };
    }
  }

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _newHp = Math.min(_coreMax, _coreHp + 150);
  let _healed = Math.max(0, _newHp - _coreHp);
  _p.putInt("sb_core_hp", _newHp);

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_nanite_uses", _uses);
  _p.putInt("sb_nanite_cd_tick", _newCd);
  _sb_v581_msg(_pl, "§a[核心奈米修補] §f核心修復 §a+" + _healed + " HP§f（目前 §a" + _newHp + "/" + _coreMax + "§f）。");
  return { ok: true, uses: _uses, healed: _healed, newHp: _newHp, cdTick: _newCd };
}

function _sb_cmdSmoke(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_smoke_uses"));
  let _cdTick = Number(_p.getInt("sb_smoke_cd_tick"));

  if (_m !== "pop" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v581_msg(_pl, "§b[戰術煙霧掩護] §f累計施放=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, blinded: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v581_msg(_pl, "§c[戰術煙霧掩護] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, blinded: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v581_econPay(_pl, 25);
    if (!_paid.ok) {
      _sb_v581_msg(_pl, "§c[戰術煙霧掩護] §f施放煙霧掩護需要 §625§f 銅幣。");
      return { ok: false, uses: _uses, blinded: 0, cdTick: _cdTick };
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _pEnt.potionEffects.add("minecraft:speed", 300, 0, false, true);
        _pEnt.potionEffects.add("minecraft:invisibility", 300, 0, false, true);
      } catch (_ePl) {}
    }
  }

  let _blinded = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v581_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v581_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 32, _cy - 16, _cz - 32, _cx + 32, _cy + 16, _cz + 32);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _j = 0; _j < _ents.size(); _j++) {
          let _ent = _ents.get(_j);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.potionEffects.add("minecraft:blindness", 160, 0, false, true);
              _blinded += 1;
            } catch (_eBl) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_smoke_uses", _uses);
  _p.putInt("sb_smoke_cd_tick", _newCd);
  _sb_v581_msg(_pl, "§a[戰術煙霧掩護] §f全隊獲得 15 秒迅捷與隱身，致盲 §e" + _blinded + "§f 名逼近敵軍。");
  return { ok: true, uses: _uses, blinded: _blinded, cdTick: _newCd };
}

function _sb_cmdReadiness(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_readiness_last_day"));
  let _claims = Number(_p.getInt("sb_readiness_claims"));

  let _gatesReady = (
    Number(_p.getInt("sb_gate_hp_north")) >= 100 &&
    Number(_p.getInt("sb_gate_hp_south")) >= 100 &&
    Number(_p.getInt("sb_gate_hp_east")) >= 100 &&
    Number(_p.getInt("sb_gate_hp_west")) >= 100 &&
    Number(_p.getInt("sb_power_hp")) >= 80
  );

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v581_msg(
      _pl,
      "§b[每日戰備獎金] §f第 " + _day + " 天=" + (_avail ? "§a未領取" : "§7已領取") +
      "§f｜條件=" + (_gatesReady ? "§a達標" : "§c四門需>=100且電廠>=80") + "｜累計領取=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, gatesReady: _gatesReady };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v581_msg(_pl, "§e[每日戰備獎金] §f第 " + _day + " 天戰備獎金今日已領取過。");
    return { ok: false, day: _day, claims: _claims };
  }
  if (!_force && !_gatesReady) {
    _sb_v581_msg(_pl, "§c[每日戰備獎金] §f四向城門需 >= 100 HP 且電廠需 >= 80% 才可領取。");
    return { ok: false, day: _day, claims: _claims };
  }

  if (_pl != null) {
    let _econ = _sb_v581_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, 40);
        _econ.sendHudSync(_pl);
      } catch (_eCred) {}
    }
  }

  _claims += 1;
  _p.putInt("sb_readiness_last_day", _day);
  _p.putInt("sb_readiness_claims", _claims);
  _sb_v581_msg(_pl, "§a[每日戰備獎金] §f防線狀態優良，發放第 " + _day + " 天戰備獎金 §6+40 銅幣§f！");
  return { ok: true, day: _day, claims: _claims };
}

function _sb_cmdPressure(_srv, _p, _pl) {
  let _gateSum = (
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_north")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_south")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_east")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_west"))))
  );
  let _gateMissing = Math.max(0, 480 - _gateSum);
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _coreMissingPct = Math.max(0, 1 - (_coreHp / _coreMax));
  let _powerMissing = Math.max(0, 100 - Math.min(100, Number(_p.getInt("sb_power_hp"))));
  let _warchest = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  let _raw = (
    (_gateMissing / 480) * 40 +
    _coreMissingPct * 35 +
    (_powerMissing / 100) * 25 -
    Math.min(10, Math.floor(_warchest / 50))
  );
  let _score = Math.max(0, Math.min(100, Math.round(_raw)));
  let _level = "LOW";
  if (_score >= 75) _level = "CRITICAL";
  else if (_score >= 50) _level = "HIGH";
  else if (_score >= 25) _level = "MEDIUM";

  let _checks = Number(_p.getInt("sb_pressure_checks")) + 1;
  _p.putString("sb_pressure_last", _level + ":" + _score);
  _p.putInt("sb_pressure_checks", _checks);

  _sb_v581_msg(
    _pl,
    "§b[後勤壓力診斷 #" + _checks + "] §f壓力等級=§e" + _level + " §f(指數 §c" + _score + "/100§f)｜金庫緩衝=§6" + _warchest
  );
  return { ok: true, level: _level, score: _score, checks: _checks };
}
