// Priority: 1
// Starfall Bastion v0.57.1 Systems:
// 1. Tactical Target Painting (/bastion mark_target [status|scan|force])
// 2. Gate Bulkhead Reinforce (/bastion bulkhead [status|boost|force])
// 3. Battlefield Salvage Convert (/bastion salvage [status|convert|force])
// 4. Night Forecast (/bastion forecast)

var _SB_V571_CLS = {};

function _sb_v571_cls(_k, _name) {
  if (_SB_V571_CLS[_k] === undefined) {
    try {
      _SB_V571_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V571_CLS[_k] = null;
    }
  }
  return _SB_V571_CLS[_k];
}

function _sb_v571_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v571_econPay(_pl, _cost) {
  let _econ = _sb_v571_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdMarkTarget(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_mark_uses"));
  let _cdTick = Number(_p.getInt("sb_mark_cd_tick"));

  if (_m !== "scan" && _m !== "force") {
    let _rem = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v571_msg(_pl, "§b[目標標記] §f累計標記次數=§e" + _uses + "§f｜冷卻剩餘=§e" + _rem + "s");
    return { ok: true, uses: _uses, marked: false, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v571_msg(_pl, "§c[目標標記] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, marked: false, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v571_econPay(_pl, 20);
    if (!_paid.ok) {
      _sb_v571_msg(_pl, "§c[目標標記] §f雷達標記需要 §620§f 銅幣。");
      return { ok: false, uses: _uses, marked: false, cdTick: _cdTick };
    }
  }

  let _best = null;
  let _bestHp = -1;
  if (_lvl != null) {
    let _aabbCls = _sb_v571_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v571_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 48, _cy - 24, _cz - 48, _cx + 48, _cy + 24, _cz + 48);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            let _hp = Number(_ent.health);
            if (_hp > _bestHp) {
              _bestHp = _hp;
              _best = _ent;
            }
          }
        }
        if (_best != null) {
          _best.potionEffects.add("minecraft:glowing", 400, 0, false, true);
          _best.potionEffects.add("minecraft:weakness", 400, 0, false, true);
        }
      } catch (_eMark) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 900;
  _p.putInt("sb_mark_uses", _uses);
  _p.putInt("sb_mark_cd_tick", _newCd);
  _sb_v571_msg(
    _pl,
    _best != null
      ? "§a[目標標記] §f已鎖定最高威脅敵軍（HP §c" + Math.round(_bestHp) + "§f），賦予 20 秒發光與虛弱。"
      : "§e[目標標記] §f已完成 48 格雷達掃描（目前無高威脅敵軍）。"
  );
  return { ok: true, uses: _uses, marked: (_best != null), cdTick: _newCd };
}

function _sb_cmdBulkhead(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_bulkhead_uses"));
  let _until = Number(_p.getInt("sb_bulkhead_until"));
  let _cdTick = Number(_p.getInt("sb_bulkhead_cd_tick"));

  if (_m !== "boost" && _m !== "force") {
    let _actSec = Math.max(0, Math.ceil((_until - _tick) / 20));
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v571_msg(
      _pl,
      "§b[艙壁強化] §f累計啟動=§e" + _uses + "§f｜強化剩餘=§a" + _actSec + "s§f｜冷卻剩餘=§e" + _cdSec + "s"
    );
    return { ok: true, uses: _uses, until: _until, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v571_msg(_pl, "§c[艙壁強化] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, until: _until, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v571_econPay(_pl, 45);
    if (!_paid.ok) {
      _sb_v571_msg(_pl, "§c[艙壁強化] §f需要 §645§f 銅幣才能啟動四向城門強化。");
      return { ok: false, uses: _uses, until: _until, cdTick: _cdTick };
    }
  }

  _p.putInt("sb_gate_hp_north", 120);
  _p.putInt("sb_gate_hp_south", 120);
  _p.putInt("sb_gate_hp_east", 120);
  _p.putInt("sb_gate_hp_west", 120);

  _uses += 1;
  let _newUntil = _tick + 1200;
  let _newCd = _tick + 2400;
  _p.putInt("sb_bulkhead_uses", _uses);
  _p.putInt("sb_bulkhead_until", _newUntil);
  _p.putInt("sb_bulkhead_cd_tick", _newCd);
  _sb_v571_msg(_pl, "§a[艙壁強化] §f四向城門已恢復至 §a120/120§f，結構穩固維持 60 秒。");
  return { ok: true, uses: _uses, until: _newUntil, cdTick: _newCd };
}

function _sb_cmdSalvage(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _nightKills = Math.max(0, Number(_p.getInt("sb_night_spawned")));
  let _claimedKills = Math.max(0, Number(_p.getInt("sb_salvage_claimed_kills")));
  let _totalCopper = Number(_p.getInt("sb_salvage_total_copper"));
  let _delta = Math.max(0, _nightKills - _claimedKills);

  if (_m !== "convert" && _m !== "force") {
    _sb_v571_msg(
      _pl,
      "§b[戰場回收] §f待結算擊殺=§e" + _delta + "§f｜累計已兌換銅幣=§6" + _totalCopper
    );
    return { ok: true, payout: 0, totalCopper: _totalCopper, pendingKills: _delta };
  }

  let _force = (_m === "force");
  let _batch = _delta > 0 ? _delta : (_force ? 5 : 0);
  let _payout = _batch * 3;
  if (_payout <= 0) {
    _sb_v571_msg(_pl, "§e[戰場回收] §f目前沒有尚未結算的擊殺戰利品。");
    return { ok: false, payout: 0, totalCopper: _totalCopper };
  }

  if (_pl != null) {
    let _econ = _sb_v571_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, _payout);
        _econ.sendHudSync(_pl);
      } catch (_eCred) {}
    }
  }

  let _newClaimed = Math.max(_claimedKills, _nightKills);
  _totalCopper += _payout;
  _p.putInt("sb_salvage_claimed_kills", _newClaimed);
  _p.putInt("sb_salvage_total_copper", _totalCopper);
  _sb_v571_msg(
    _pl,
    "§a[戰場回收] §f已兌換 §e" + _batch + "§f 具敵軍殘骸，入帳 §6+" + _payout + " 銅幣§f（累計 §6" + _totalCopper + "§f）。"
  );
  return { ok: true, payout: _payout, totalCopper: _totalCopper };
}

function _sb_cmdForecast(_srv, _lvl, _p, _pl) {
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _tod = ((Number(_rawDayTime || 0) % 24000) + 24000) % 24000;
  let _isNight = (_tod >= 13000 && _tod < 23000);
  let _remTicks = _isNight ? (23000 - _tod) : (_tod < 13000 ? (13000 - _tod) : (37000 - _tod));
  let _secToTransition = Math.max(0, Math.ceil(_remTicks / 20));

  let _weather = String(_p.getString("sb_weather_state") || "calm");
  let _bmPhase = Number(_p.getInt("sb_bloodmoon_phase"));
  let _kills = Number(_p.getInt("sb_night_spawned"));
  let _quota = Number(_p.getInt("sb_night_quota"));

  let _checks = Number(_p.getInt("sb_forecast_checks")) + 1;
  let _summary = (_isNight ? "night" : "day") + ":" + _secToTransition + "s:" + _weather + ":bm" + _bmPhase;
  _p.putString("sb_forecast_last", _summary);
  _p.putInt("sb_forecast_checks", _checks);

  _sb_v571_msg(
    _pl,
    "§b[氣象與夜襲預報 #" + _checks + "] §f目前=" + (_isNight ? "§c夜晚" : "§e白晝") +
    "§f｜距離換班=§e" + _secToTransition + "s§f｜天候=§b" + _weather +
    "§f｜血月階段=" + _bmPhase + "｜擊殺=" + _kills + "/" + _quota
  );
  return {
    ok: true,
    isNight: _isNight,
    secToTransition: _secToTransition,
    checks: _checks
  };
}
