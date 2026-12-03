// Priority: 1
// Starfall Bastion v0.59.1 Systems:
// 1. Core Cryo Vent (/bastion cryo_vent [status|vent|force])
// 2. Squad Adrenaline Shot (/bastion adrenaline [status|inject|force])
// 3. Daily Ammo Voucher (/bastion ammo_voucher [status|claim|force])
// 4. Treasury Ratio Check (/bastion treasury_check)

var _SB_V591_CLS = {};

function _sb_v591_cls(_k, _name) {
  if (_SB_V591_CLS[_k] === undefined) {
    try {
      _SB_V591_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V591_CLS[_k] = null;
    }
  }
  return _SB_V591_CLS[_k];
}

function _sb_v591_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v591_econPay(_pl, _cost) {
  let _econ = _sb_v591_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdCryoVent(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_cryo_uses"));
  let _cdTick = Number(_p.getInt("sb_cryo_cd_tick"));

  if (_m !== "vent" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v591_msg(_pl, "§b[核心冷凍排氣] §f累計啟動=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, chilled: 0, newCoreHp: Number(_p.getInt("sb_core_hp")), cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v591_msg(_pl, "§c[核心冷凍排氣] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, chilled: 0, newCoreHp: Number(_p.getInt("sb_core_hp")), cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v591_econPay(_pl, 35);
    if (!_paid.ok) {
      _sb_v591_msg(_pl, "§c[核心冷凍排氣] §f啟動冷凍脈衝需要 §635§f 銅幣。");
      return { ok: false, uses: _uses, chilled: 0, newCoreHp: Number(_p.getInt("sb_core_hp")), cdTick: _cdTick };
    }
  }

  let _chilled = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v591_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v591_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 30, _cy - 16, _cz - 30, _cx + 30, _cy + 16, _cz + 30);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.potionEffects.add("minecraft:slowness", 200, 2, false, true);
              _ent.potionEffects.add("minecraft:weakness", 120, 0, false, true);
              _chilled += 1;
            } catch (_eCh) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _newCoreHp = Math.min(_coreMax, _coreHp + 50);
  _p.putInt("sb_core_hp", _newCoreHp);

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_cryo_uses", _uses);
  _p.putInt("sb_cryo_cd_tick", _newCd);
  _sb_v591_msg(_pl, "§b[核心冷凍排氣] §f冷卻核心回復 §a+50 HP§f（§a" + _newCoreHp + "/" + _coreMax + "§f）並緩速 §e" + _chilled + "§f 名敵軍。");
  return { ok: true, uses: _uses, chilled: _chilled, newCoreHp: _newCoreHp, cdTick: _newCd };
}

function _sb_cmdAdrenaline(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_adrenaline_uses"));
  let _cdTick = Number(_p.getInt("sb_adrenaline_cd_tick"));

  if (_m !== "inject" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v591_msg(_pl, "§b[小隊腎上腺素] §f累計注射=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, boosted: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v591_msg(_pl, "§c[小隊腎上腺素] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, boosted: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v591_econPay(_pl, 30);
    if (!_paid.ok) {
      _sb_v591_msg(_pl, "§c[小隊腎上腺素] §f全隊注射需要 §630§f 銅幣。");
      return { ok: false, uses: _uses, boosted: 0, cdTick: _cdTick };
    }
  }

  let _boosted = 0;
  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _pEnt.potionEffects.add("minecraft:speed", 400, 1, false, true);
        _pEnt.potionEffects.add("minecraft:haste", 400, 1, false, true);
        _boosted += 1;
      } catch (_eAd) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_adrenaline_uses", _uses);
  _p.putInt("sb_adrenaline_cd_tick", _newCd);
  _sb_v591_msg(_pl, "§a[小隊腎上腺素] §f全隊 §e" + _boosted + "§f 名成員獲得 20 秒迅捷 II 與急迫 II！");
  return { ok: true, uses: _uses, boosted: _boosted, cdTick: _newCd };
}

function _sb_cmdAmmoVoucher(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_ammo_voucher_last_day"));
  let _claims = Number(_p.getInt("sb_ammo_voucher_claims"));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v591_msg(
      _pl,
      "§b[每日彈藥兌換券] §f第 " + _day + " 天=" + (_avail ? "§a可兌換" : "§7已兌換") + "§f｜累計兌換=" + _claims
    );
    return { ok: true, day: _day, claims: _claims };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v591_msg(_pl, "§e[每日彈藥兌換券] §f第 " + _day + " 天彈藥券今日已兌換過。");
    return { ok: false, day: _day, claims: _claims };
  }

  if (_pl != null) {
    let _ammo = _sb_v591_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
    if (_ammo) {
      try {
        _ammo.addAmmo(_pl, "tacz:556x45", 64);
        _ammo.addAmmo(_pl, "tacz:12g", 24);
      } catch (_eAm) {}
    }
  }

  _claims += 1;
  _p.putInt("sb_ammo_voucher_last_day", _day);
  _p.putInt("sb_ammo_voucher_claims", _claims);
  _sb_v591_msg(_pl, "§a[每日彈藥兌換券] §f已入帳第 " + _day + " 天彈藥補給：§e5.56 x64 / 12G x24§f。");
  return { ok: true, day: _day, claims: _claims };
}

function _sb_cmdTreasuryCheck(_srv, _p, _pl) {
  let _teamCopper = 0;
  let _econ = _sb_v591_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
  if (_econ && _srv != null) {
    try { _teamCopper = Math.max(0, Number(_econ.getTeamTotalCopper(_srv))); } catch (_eTc) {}
  }
  let _warchest = Math.max(0, Number(_p.getInt("sb_warchest_copper")));
  let _stipendTotal = Math.max(0, Number(_p.getInt("sb_stipend_total")));
  let _total = _teamCopper + _warchest;
  let _vaultPct = _total > 0 ? Math.round((_warchest / _total) * 100) : 0;

  let _checks = Number(_p.getInt("sb_treasury_checks")) + 1;
  _p.putString("sb_treasury_last", _teamCopper + "+" + _warchest + "=" + _total + ":" + _vaultPct + "%");
  _p.putInt("sb_treasury_checks", _checks);

  _sb_v591_msg(
    _pl,
    "§b[國庫比重檢查 #" + _checks + "] §f玩家銅幣=§6" + _teamCopper + "§f｜戰備金庫=§6" + _warchest +
    " §f(佔比 §e" + _vaultPct + "%§f)｜累計軍餉=§a" + _stipendTotal
  );
  return {
    ok: true,
    teamCopper: _teamCopper,
    warchest: _warchest,
    total: _total,
    vaultPct: _vaultPct,
    checks: _checks
  };
}
