// Priority: 1
// Starfall Bastion v0.58.2 Systems:
// 1. Sniper Recon Optics (/bastion optics [status|engage|force])
// 2. Emergency Gate Crew (/bastion gate_crew [status|deploy|force])
// 3. Auto-Vault Dividend (/bastion vault_div [status|claim|force])
// 4. Warfront Momentum Check (/bastion momentum)

var _SB_V582_CLS = {};

function _sb_v582_cls(_k, _name) {
  if (_SB_V582_CLS[_k] === undefined) {
    try {
      _SB_V582_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V582_CLS[_k] = null;
    }
  }
  return _SB_V582_CLS[_k];
}

function _sb_v582_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v582_econPay(_pl, _cost) {
  let _econ = _sb_v582_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdOptics(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_optics_uses"));
  let _cdTick = Number(_p.getInt("sb_optics_cd_tick"));

  if (_m !== "engage" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v582_msg(_pl, "§b[狙擊觀測光學] §f累計啟動=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, marked: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v582_msg(_pl, "§c[狙擊觀測光學] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, marked: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v582_econPay(_pl, 25);
    if (!_paid.ok) {
      _sb_v582_msg(_pl, "§c[狙擊觀測光學] §f啟動觀測光學需要 §625§f 銅幣。");
      return { ok: false, uses: _uses, marked: 0, cdTick: _cdTick };
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _pEnt.potionEffects.add("minecraft:night_vision", 600, 0, false, true);
        _pEnt.potionEffects.add("minecraft:haste", 600, 0, false, true);
      } catch (_ePl) {}
    }
  }

  let _marked = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v582_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v582_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 56, _cy - 24, _cz - 56, _cx + 56, _cy + 24, _cz + 56);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _j = 0; _j < _ents.size() && _marked < 8; _j++) {
          let _ent = _ents.get(_j);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.potionEffects.add("minecraft:glowing", 300, 0, false, true);
              _marked += 1;
            } catch (_eGlow) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_optics_uses", _uses);
  _p.putInt("sb_optics_cd_tick", _newCd);
  _sb_v582_msg(_pl, "§a[狙擊觀測光學] §f全隊獲 30 秒夜視＋急迫，已鎖定 §e" + _marked + "§f 名週界威脅。");
  return { ok: true, uses: _uses, marked: _marked, cdTick: _newCd };
}

function _sb_cmdGateCrew(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_gate_crew_uses"));
  let _cdTick = Number(_p.getInt("sb_gate_crew_cd_tick"));

  if (_m !== "deploy" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v582_msg(_pl, "§b[城門搶修班] §f累計派遣=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, repairedTotal: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v582_msg(_pl, "§c[城門搶修班] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, repairedTotal: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v582_econPay(_pl, 40);
    if (!_paid.ok) {
      _sb_v582_msg(_pl, "§c[城門搶修班] §f出動工程搶修班需要 §640§f 銅幣。");
      return { ok: false, uses: _uses, repairedTotal: 0, cdTick: _cdTick };
    }
  }

  let _gates = [
    { key: "sb_gate_hp_north", hp: Math.max(0, Number(_p.getInt("sb_gate_hp_north"))) },
    { key: "sb_gate_hp_south", hp: Math.max(0, Number(_p.getInt("sb_gate_hp_south"))) },
    { key: "sb_gate_hp_east", hp: Math.max(0, Number(_p.getInt("sb_gate_hp_east"))) },
    { key: "sb_gate_hp_west", hp: Math.max(0, Number(_p.getInt("sb_gate_hp_west"))) }
  ];
  _gates.sort(function (_a, _b) { return _a.hp - _b.hp; });

  let _repairedTotal = 0;
  for (let _i = 0; _i < 2; _i++) {
    let _g = _gates[_i];
    let _nextHp = Math.min(120, _g.hp + 40);
    let _delta = Math.max(0, _nextHp - _g.hp);
    _p.putInt(_g.key, _nextHp);
    _repairedTotal += _delta;
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_gate_crew_uses", _uses);
  _p.putInt("sb_gate_crew_cd_tick", _newCd);
  _sb_v582_msg(_pl, "§a[城門搶修班] §f已優先修補最受損兩座城門，總計回復 §a+" + _repairedTotal + " HP§f。");
  return { ok: true, uses: _uses, repairedTotal: _repairedTotal, cdTick: _newCd };
}

function _sb_cmdVaultDiv(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_vault_div_last_day"));
  let _total = Number(_p.getInt("sb_vault_div_total"));
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));
  let _dividend = Math.max(15, Math.min(100, Math.floor(_vault * 0.1)));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v582_msg(
      _pl,
      "§b[戰備金庫孳息] §f第 " + _day + " 天=" + (_avail ? "§a可結算" : "§7已結算") +
      "§f（預估 §6+" + _dividend + "§f 入金庫）｜累計孳息=§6" + _total
    );
    return { ok: true, day: _day, dividend: _dividend, newVault: _vault, total: _total };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v582_msg(_pl, "§e[戰備金庫孳息] §f第 " + _day + " 天金庫孳息今日已結算過。");
    return { ok: false, day: _day, dividend: 0, newVault: _vault, total: _total };
  }

  let _newVault = _vault + _dividend;
  _total += _dividend;
  _p.putInt("sb_warchest_copper", _newVault);
  _p.putInt("sb_vault_div_last_day", _day);
  _p.putInt("sb_vault_div_total", _total);
  _sb_v582_msg(_pl, "§a[戰備金庫孳息] §f金庫自動配息 §6+" + _dividend + " 銅幣§f（金庫餘額 §6" + _newVault + "§f）。");
  return { ok: true, day: _day, dividend: _dividend, newVault: _newVault, total: _total };
}

function _sb_cmdMomentum(_srv, _p, _pl) {
  let _friendly = 0;
  let _enemy = 0;
  let _total = 0;
  if (typeof _sb_buildWarfrontOutpostList === "function") {
    try {
      let _list = _sb_buildWarfrontOutpostList(_p);
      _total = _list.length;
      for (let _i = 0; _i < _list.length; _i++) {
        if (String(_list[_i].owner) === "friendly") _friendly += 1;
        else _enemy += 1;
      }
    } catch (_eWf) {}
  }

  let _pct = _total > 0 ? Math.round((_friendly / _total) * 100) : 0;
  let _checks = Number(_p.getInt("sb_momentum_checks")) + 1;
  _p.putString("sb_momentum_last", _friendly + "/" + _total + ":" + _pct + "%");
  _p.putInt("sb_momentum_checks", _checks);

  _sb_v582_msg(
    _pl,
    "§b[前線推進勢能 #" + _checks + "] §f我方據點=§a" + _friendly + "§f / 敵佔=§c" + _enemy +
    " §f(合計 " + _total + "｜推進度 §e" + _pct + "%§f)"
  );
  return { ok: true, friendly: _friendly, enemy: _enemy, total: _total, pct: _pct, checks: _checks };
}
