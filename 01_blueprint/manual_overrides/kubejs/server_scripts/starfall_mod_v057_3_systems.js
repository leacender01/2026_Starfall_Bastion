// Priority: 1
// Starfall Bastion v0.57.3 Systems:
// 1. Power Grid Emergency Overdrive (/bastion power_boost [status|ignite|force])
// 2. Squad Ammo Crate Drop (/bastion crate_drop [status|drop|force])
// 3. Bastion Warhorn (/bastion warhorn [status|blow|force])
// 4. Gate Integrity Report (/bastion gate_report)

var _SB_V573_CLS = {};

function _sb_v573_cls(_k, _name) {
  if (_SB_V573_CLS[_k] === undefined) {
    try {
      _SB_V573_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V573_CLS[_k] = null;
    }
  }
  return _SB_V573_CLS[_k];
}

function _sb_v573_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v573_econPay(_pl, _cost) {
  let _econ = _sb_v573_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdPowerBoost(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_power_boost_uses"));
  let _until = Number(_p.getInt("sb_power_boost_until"));
  let _cdTick = Number(_p.getInt("sb_power_boost_cd_tick"));

  if (_m !== "ignite" && _m !== "force") {
    let _actSec = Math.max(0, Math.ceil((_until - _tick) / 20));
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v573_msg(
      _pl,
      "§b[電網緊急超頻] §f累計點火=§e" + _uses + "§f｜運作剩餘=§a" + _actSec + "s§f｜冷卻剩餘=§e" + _cdSec + "s"
    );
    return { ok: true, uses: _uses, until: _until, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v573_msg(_pl, "§c[電網緊急超頻] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, until: _until, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v573_econPay(_pl, 35);
    if (!_paid.ok) {
      _sb_v573_msg(_pl, "§c[電網緊急超頻] §f需要 §635§f 銅幣才能執行電廠搶修超頻。");
      return { ok: false, uses: _uses, until: _until, cdTick: _cdTick };
    }
  }

  _p.putInt("sb_power_hp", 100);
  _uses += 1;
  let _newUntil = _tick + 1200;
  let _newCd = _tick + 1800;
  _p.putInt("sb_power_boost_uses", _uses);
  _p.putInt("sb_power_boost_until", _newUntil);
  _p.putInt("sb_power_boost_cd_tick", _newCd);
  _sb_v573_msg(_pl, "§a[電網緊急超頻] §f發電廠 HP 已恢復至 §a100/100§f，超頻運轉維持 60 秒。");
  return { ok: true, uses: _uses, until: _newUntil, cdTick: _newCd };
}

function _sb_cmdCrateDrop(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_crate_drop_uses"));
  let _cdTick = Number(_p.getInt("sb_crate_drop_cd_tick"));

  if (_m !== "drop" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v573_msg(_pl, "§b[小隊彈藥空投] §f累計空投=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, supplied: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v573_msg(_pl, "§c[小隊彈藥空投] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, supplied: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v573_econPay(_pl, 55);
    if (!_paid.ok) {
      _sb_v573_msg(_pl, "§c[小隊彈藥空投] §f需要 §655§f 銅幣才能呼叫全隊彈藥空投。");
      return { ok: false, uses: _uses, supplied: 0, cdTick: _cdTick };
    }
  }

  let _ammo = _sb_v573_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
  let _supplied = 0;
  if (_srv && _srv.players && _ammo) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _ammo.addAmmo(_pEnt, "tacz:9mm", 96);
        _ammo.addAmmo(_pEnt, "tacz:556x45", 48);
        _ammo.addAmmo(_pEnt, "tacz:12g", 24);
        _supplied += 1;
      } catch (_eAm) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_crate_drop_uses", _uses);
  _p.putInt("sb_crate_drop_cd_tick", _newCd);
  _sb_v573_msg(_pl, "§a[小隊彈藥空投] §f已為 §e" + _supplied + "§f 名隊員直入虛擬彈藥（9mm+96 / 5.56+48 / 12G+24）。");
  return { ok: true, uses: _uses, supplied: _supplied, cdTick: _newCd };
}

function _sb_cmdWarhorn(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_warhorn_uses"));
  let _cdTick = Number(_p.getInt("sb_warhorn_cd_tick"));

  if (_m !== "blow" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v573_msg(_pl, "§b[堡壘戰吼號角] §f累計吹響=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, buffed: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v573_msg(_pl, "§c[堡壘戰吼號角] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, buffed: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v573_econPay(_pl, 30);
    if (!_paid.ok) {
      _sb_v573_msg(_pl, "§c[堡壘戰吼號角] §f吹響號角需要 §630§f 銅幣。");
      return { ok: false, uses: _uses, buffed: 0, cdTick: _cdTick };
    }
  }

  let _buffed = 0;
  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _pEnt.potionEffects.add("minecraft:strength", 600, 0, false, true);
        _pEnt.potionEffects.add("minecraft:regeneration", 600, 0, false, true);
        _buffed += 1;
      } catch (_eBuff) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_warhorn_uses", _uses);
  _p.putInt("sb_warhorn_cd_tick", _newCd);
  _sb_v573_msg(_pl, "§6[堡壘戰吼號角] §f全隊 §e" + _buffed + "§f 名成員獲得 30 秒力量 I 與回復 I！");
  return { ok: true, uses: _uses, buffed: _buffed, cdTick: _newCd };
}

function _sb_cmdGateReport(_srv, _p, _pl) {
  let _n = Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_north"))));
  let _s = Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_south"))));
  let _e = Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_east"))));
  let _w = Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_west"))));

  let _sum = _n + _s + _e + _w;
  let _avgPct = Math.round((_sum / 480) * 100);
  let _damagedCount = 0;
  if (_n < 120) _damagedCount += 1;
  if (_s < 120) _damagedCount += 1;
  if (_e < 120) _damagedCount += 1;
  if (_w < 120) _damagedCount += 1;

  let _checks = Number(_p.getInt("sb_gate_report_checks")) + 1;
  let _last = _avgPct + "%:dmg" + _damagedCount;
  _p.putString("sb_gate_report_last", _last);
  _p.putInt("sb_gate_report_checks", _checks);

  _sb_v573_msg(
    _pl,
    "§b[四向城門健檢 #" + _checks + "] §f平均完整度=§e" + _avgPct + "%§f｜受損門數=§c" + _damagedCount +
    " §7(N=" + _n + " S=" + _s + " E=" + _e + " W=" + _w + ")"
  );
  return { ok: true, avgPct: _avgPct, damagedCount: _damagedCount, checks: _checks };
}
