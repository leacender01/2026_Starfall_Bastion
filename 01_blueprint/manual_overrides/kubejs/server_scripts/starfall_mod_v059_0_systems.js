// Priority: 1
// Starfall Bastion v0.59.0 Systems:
// 1. Orbital Sweep Laser (/bastion orbital_sweep [status|fire|force])
// 2. Squad Shield Battery (/bastion shield_bat [status|charge|force])
// 3. Daily Treasury Stipend (/bastion stipend [status|claim|force])
// 4. System Health Check (/bastion health_check)

var _SB_V590_CLS = {};

function _sb_v590_cls(_k, _name) {
  if (_SB_V590_CLS[_k] === undefined) {
    try {
      _SB_V590_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V590_CLS[_k] = null;
    }
  }
  return _SB_V590_CLS[_k];
}

function _sb_v590_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v590_econPay(_pl, _cost) {
  let _econ = _sb_v590_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdOrbitalSweep(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_orbital_sweep_uses"));
  let _cdTick = Number(_p.getInt("sb_orbital_sweep_cd_tick"));

  if (_m !== "fire" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v590_msg(_pl, "§b[軌道掃射雷射] §f累計啟動=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v590_msg(_pl, "§c[軌道掃射雷射] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v590_econPay(_pl, 65);
    if (!_paid.ok) {
      _sb_v590_msg(_pl, "§c[軌道掃射雷射] §f啟動軌道掃射需要 §665§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v590_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v590_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 44, _cy - 20, _cz - 44, _cx + 44, _cy + 20, _cz + 44);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.attack(_lvl.damageSources().magic(), 8);
              _ent.potionEffects.add("minecraft:glowing", 100, 0, false, true);
              _hits += 1;
            } catch (_eHit) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _j = 0; _j < _plist.size(); _j++) {
      try {
        _plist.get(_j).tell("§b§l[軌道掃射] §f高空雷射掃蕩核心 44 格範圍，重創並標記 §e" + _hits + "§f 名敵軍！");
      } catch (_eBr) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 3000;
  _p.putInt("sb_orbital_sweep_uses", _uses);
  _p.putInt("sb_orbital_sweep_cd_tick", _newCd);
  return { ok: true, uses: _uses, hits: _hits, cdTick: _newCd };
}

function _sb_cmdShieldBat(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_shield_bat_uses"));
  let _cdTick = Number(_p.getInt("sb_shield_bat_cd_tick"));

  if (_m !== "charge" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v590_msg(_pl, "§b[小隊護盾電池] §f累計充能=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, charged: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v590_msg(_pl, "§c[小隊護盾電池] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, charged: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v590_econPay(_pl, 45);
    if (!_paid.ok) {
      _sb_v590_msg(_pl, "§c[小隊護盾電池] §f為全隊充能需要 §645§f 銅幣。");
      return { ok: false, uses: _uses, charged: 0, cdTick: _cdTick };
    }
  }

  let _charged = 0;
  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _pEnt.potionEffects.add("minecraft:absorption", 500, 2, false, true);
        _pEnt.potionEffects.add("minecraft:resistance", 500, 0, false, true);
        _charged += 1;
      } catch (_eSh) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_shield_bat_uses", _uses);
  _p.putInt("sb_shield_bat_cd_tick", _newCd);
  _sb_v590_msg(_pl, "§a[小隊護盾電池] §f已為 §e" + _charged + "§f 名隊員充能 25 秒傷害吸收 III＋抗性 I。");
  return { ok: true, uses: _uses, charged: _charged, cdTick: _newCd };
}

function _sb_cmdStipend(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_stipend_last_day"));
  let _total = Number(_p.getInt("sb_stipend_total"));
  let _coreLv = Math.min(5, Math.max(0, Number(_p.getInt("sb_core_lv"))));
  let _payout = 20 + _coreLv * 10;

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v590_msg(
      _pl,
      "§b[每日軍餉津貼] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f（核心 Lv" + _coreLv + " → §6+" + _payout + " 銅§f）｜累計=§6" + _total
    );
    return { ok: true, day: _day, payout: _payout, total: _total };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v590_msg(_pl, "§e[每日軍餉津貼] §f第 " + _day + " 天軍餉今日已領取過。");
    return { ok: false, day: _day, payout: 0, total: _total };
  }

  if (_pl != null) {
    let _econ = _sb_v590_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, _payout);
        _econ.sendHudSync(_pl);
      } catch (_eCred) {}
    }
  }

  _total += _payout;
  _p.putInt("sb_stipend_last_day", _day);
  _p.putInt("sb_stipend_total", _total);
  _sb_v590_msg(_pl, "§a[每日軍餉津貼] §f已發放第 " + _day + " 天軍餉 §6+" + _payout + " 銅幣§f（累計 §6" + _total + "§f）。");
  return { ok: true, day: _day, payout: _payout, total: _total };
}

function _sb_cmdHealthCheck(_srv, _p, _pl) {
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _corePct = Math.round((_coreHp / _coreMax) * 100);
  let _powerPct = Math.max(0, Math.min(100, Number(_p.getInt("sb_power_hp"))));
  let _gateSum = (
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_north")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_south")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_east")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_west"))))
  );
  let _gateAvgPct = Math.round((_gateSum / 480) * 100);
  let _avg = Math.max(0, Math.min(100, Math.round((_corePct + _powerPct + _gateAvgPct) / 3)));

  let _status = "RED";
  if (_avg >= 75) _status = "GREEN";
  else if (_avg >= 45) _status = "AMBER";

  let _ver = "0.59.0";
  if (typeof _sb_getBuildMeta === "function") {
    try {
      let _m = _sb_getBuildMeta();
      if (_m && _m.version) _ver = String(_m.version);
    } catch (_eBm) {}
  }

  let _checks = Number(_p.getInt("sb_health_checks")) + 1;
  _p.putString("sb_health_last", _status + ":" + _avg + "%:v" + _ver);
  _p.putInt("sb_health_checks", _checks);

  _sb_v590_msg(
    _pl,
    "§b[系統綜合健檢 v" + _ver + " #" + _checks + "] §f燈號=§e" + _status + " §f(" + _avg + "%)｜核心=" +
    _corePct + "%｜電廠=" + _powerPct + "%｜城門均=" + _gateAvgPct + "%"
  );
  return { ok: true, status: _status, avg: _avg, version: _ver, checks: _checks };
}
