// Priority: 1
// Starfall Bastion v0.59.2 Systems:
// 1. Minefield Pulse Check (/bastion mine_pulse [status|arm|force])
// 2. Field Engineer Surge (/bastion eng_surge [status|boost|force])
// 3. Daily Armor Grant (/bastion armor_grant [status|claim|force])
// 4. Defense Grid Report (/bastion grid_report)

var _SB_V592_CLS = {};

function _sb_v592_cls(_k, _name) {
  if (_SB_V592_CLS[_k] === undefined) {
    try {
      _SB_V592_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V592_CLS[_k] = null;
    }
  }
  return _SB_V592_CLS[_k];
}

function _sb_v592_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v592_econPay(_pl, _cost) {
  let _econ = _sb_v592_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdMinePulse(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_mine_pulse_uses"));
  let _cdTick = Number(_p.getInt("sb_mine_pulse_cd_tick"));

  if (_m !== "arm" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v592_msg(_pl, "§b[雷區脈衝引信] §f累計引爆=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, hit: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v592_msg(_pl, "§c[雷區脈衝引信] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hit: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v592_econPay(_pl, 35);
    if (!_paid.ok) {
      _sb_v592_msg(_pl, "§c[雷區脈衝引信] §f啟動雷區脈衝需要 §635§f 銅幣。");
      return { ok: false, uses: _uses, hit: 0, cdTick: _cdTick };
    }
  }

  let _hit = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v592_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v592_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 36, _cy - 16, _cz - 36, _cx + 36, _cy + 16, _cz + 36);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.potionEffects.add("minecraft:slowness", 160, 1, false, true);
              _ent.attack(_lvl.damageSources().magic(), 4);
              _hit += 1;
            } catch (_eMp) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_mine_pulse_uses", _uses);
  _p.putInt("sb_mine_pulse_cd_tick", _newCd);
  _sb_v592_msg(_pl, "§c[雷區脈衝引信] §f週界 36 格雷區觸發：緩速並震傷 §e" + _hit + "§f 名敵軍（4 魔傷）。");
  return { ok: true, uses: _uses, hit: _hit, cdTick: _newCd };
}

function _sb_cmdEngSurge(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_eng_surge_uses"));
  let _cdTick = Number(_p.getInt("sb_eng_surge_cd_tick"));

  if (_m !== "boost" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v592_msg(_pl, "§b[野戰工程突擊搶修] §f累計啟動=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, newPowerHp: Number(_p.getInt("sb_power_hp")), cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v592_msg(_pl, "§c[野戰工程突擊搶修] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, newPowerHp: Number(_p.getInt("sb_power_hp")), cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v592_econPay(_pl, 45);
    if (!_paid.ok) {
      _sb_v592_msg(_pl, "§c[野戰工程突擊搶修] §f啟動工程搶修需要 §645§f 銅幣。");
      return { ok: false, uses: _uses, newPowerHp: Number(_p.getInt("sb_power_hp")), cdTick: _cdTick };
    }
  }

  let _newPower = Math.min(100, Math.max(0, Number(_p.getInt("sb_power_hp"))) + 25);
  _p.putInt("sb_power_hp", _newPower);
  let _gateKeys = [
    "sb_gate_hp_north",
    "sb_gate_hp_south",
    "sb_gate_hp_east",
    "sb_gate_hp_west"
  ];
  for (let _i = 0; _i < _gateKeys.length; _i++) {
    let _gk = _gateKeys[_i];
    _p.putInt(_gk, Math.min(120, Math.max(0, Number(_p.getInt(_gk))) + 25));
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_eng_surge_uses", _uses);
  _p.putInt("sb_eng_surge_cd_tick", _newCd);
  _sb_v592_msg(_pl, "§a[野戰工程突擊搶修] §f電廠回復 +25%（§e" + _newPower + "%§f）、四門同步修復 §a+25 HP§f。");
  return { ok: true, uses: _uses, newPowerHp: _newPower, cdTick: _newCd };
}

function _sb_cmdArmorGrant(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_armor_grant_last_day"));
  let _claims = Number(_p.getInt("sb_armor_grant_claims"));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v592_msg(
      _pl,
      "§b[每日裝甲整補] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") + "§f｜累計整補=" + _claims
    );
    return { ok: true, day: _day, claims: _claims };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v592_msg(_pl, "§e[每日裝甲整補] §f第 " + _day + " 天裝甲整補今日已領取過。");
    return { ok: false, day: _day, claims: _claims };
  }

  let _gateKeys = [
    "sb_gate_hp_north",
    "sb_gate_hp_south",
    "sb_gate_hp_east",
    "sb_gate_hp_west"
  ];
  for (let _i = 0; _i < _gateKeys.length; _i++) {
    let _gk = _gateKeys[_i];
    _p.putInt(_gk, Math.min(120, Math.max(0, Number(_p.getInt(_gk))) + 15));
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _j = 0; _j < _plist.size(); _j++) {
      try {
        _plist.get(_j).potionEffects.add("minecraft:resistance", 1200, 0, false, true);
      } catch (_eRes) {}
    }
  }

  _claims += 1;
  _p.putInt("sb_armor_grant_last_day", _day);
  _p.putInt("sb_armor_grant_claims", _claims);
  _sb_v592_msg(_pl, "§a[每日裝甲整補] §f四向城門強化 §a+15 HP§f，全隊獲 60 秒抗性 I。");
  return { ok: true, day: _day, claims: _claims };
}

function _sb_cmdGridReport(_srv, _p, _pl) {
  let _turretLv = Math.max(0, Number(_p.getInt("sb_turret_lv")));
  let _turretMode = String(_p.getString("sb_turret_mode") || "balanced");
  let _powerHp = Math.max(0, Math.min(100, Number(_p.getInt("sb_power_hp"))));
  let _wallLv = Math.max(0, Number(_p.getInt("sb_wall_lv")));

  let _gridScore = Math.min(
    100,
    Math.round(_powerHp * 0.5 + Math.min(5, _turretLv) * 5 + Math.min(5, _wallLv) * 5)
  );
  let _checks = Number(_p.getInt("sb_grid_report_checks")) + 1;
  _p.putString("sb_grid_report_last", _gridScore + "|T" + _turretLv + "(" + _turretMode + ")|W" + _wallLv + "|P" + _powerHp);
  _p.putInt("sb_grid_report_checks", _checks);

  _sb_v592_msg(
    _pl,
    "§b[防禦電網總檢 #" + _checks + "] §f網格評分=§e" + _gridScore + "/100§f｜砲塔=Lv" +
    _turretLv + " (" + _turretMode + ")｜城牆=Lv" + _wallLv + "｜電廠=" + _powerHp + "%"
  );
  return {
    ok: true,
    gridScore: _gridScore,
    turretLv: _turretLv,
    wallLv: _wallLv,
    powerHp: _powerHp,
    checks: _checks
  };
}
