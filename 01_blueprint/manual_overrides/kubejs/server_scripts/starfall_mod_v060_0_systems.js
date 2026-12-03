// Priority: 1
// Starfall Bastion v0.60.0 Systems:
// 1. Bastion Nova Barrage (/bastion nova_barrage [status|fire|force])
// 2. Bastion Aegis Recharge (/bastion aegis_charge [status|charge|force])
// 3. Daily Command Crate (/bastion cmd_crate [status|claim|force])
// 4. Milestone Executive Brief (/bastion brief)

var _SB_V600_CLS = {};

function _sb_v600_cls(_k, _name) {
  if (_SB_V600_CLS[_k] === undefined) {
    try {
      _SB_V600_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V600_CLS[_k] = null;
    }
  }
  return _SB_V600_CLS[_k];
}

function _sb_v600_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v600_econPay(_pl, _cost) {
  let _econ = _sb_v600_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdNovaBarrage(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_nova_uses"));
  let _cdTick = Number(_p.getInt("sb_nova_cd_tick"));

  if (_m !== "fire" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v600_msg(_pl, "§b[星殞新星齊射] §f累計啟動=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v600_msg(_pl, "§c[星殞新星齊射] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v600_econPay(_pl, 75);
    if (!_paid.ok) {
      _sb_v600_msg(_pl, "§c[星殞新星齊射] §f發射新星砲擊需要 §675§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v600_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v600_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 50, _cy - 24, _cz - 50, _cx + 50, _cy + 24, _cz + 50);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.attack(_lvl.damageSources().magic(), 10);
              _ent.potionEffects.add("minecraft:slowness", 160, 1, false, true);
              _ent.potionEffects.add("minecraft:glowing", 160, 0, false, true);
              _hits += 1;
            } catch (_eNb) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _j = 0; _j < _plist.size(); _j++) {
      try {
        _plist.get(_j).tell("§6§l[新星齊射] §f50 格全域軌道覆蓋擊中 §e" + _hits + "§f 名敵軍（10 魔傷＋緩速標記）！");
      } catch (_eBr) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 3600;
  _p.putInt("sb_nova_uses", _uses);
  _p.putInt("sb_nova_cd_tick", _newCd);
  return { ok: true, uses: _uses, hits: _hits, cdTick: _newCd };
}

function _sb_cmdAegisCharge(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_aegis_chg_uses"));
  let _cdTick = Number(_p.getInt("sb_aegis_chg_cd_tick"));

  if (_m !== "charge" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v600_msg(_pl, "§b[核心神盾回充] §f累計回充=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return {
      ok: true,
      uses: _uses,
      newCoreHp: Number(_p.getInt("sb_core_hp")),
      newPowerHp: Number(_p.getInt("sb_power_hp")),
      cdTick: _cdTick
    };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v600_msg(_pl, "§c[核心神盾回充] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return {
      ok: false,
      uses: _uses,
      newCoreHp: Number(_p.getInt("sb_core_hp")),
      newPowerHp: Number(_p.getInt("sb_power_hp")),
      cdTick: _cdTick
    };
  }
  if (!_force) {
    let _paid = _sb_v600_econPay(_pl, 50);
    if (!_paid.ok) {
      _sb_v600_msg(_pl, "§c[核心神盾回充] §f啟動回充需要 §650§f 銅幣。");
      return {
        ok: false,
        uses: _uses,
        newCoreHp: Number(_p.getInt("sb_core_hp")),
        newPowerHp: Number(_p.getInt("sb_power_hp")),
        cdTick: _cdTick
      };
    }
  }

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _newCoreHp = Math.min(_coreMax, _coreHp + 100);
  let _newPowerHp = Math.min(100, Math.max(0, Number(_p.getInt("sb_power_hp"))) + 20);
  _p.putInt("sb_core_hp", _newCoreHp);
  _p.putInt("sb_power_hp", _newPowerHp);

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        _plist.get(_i).potionEffects.add("minecraft:resistance", 400, 1, false, true);
      } catch (_eRes) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_aegis_chg_uses", _uses);
  _p.putInt("sb_aegis_chg_cd_tick", _newCd);
  _sb_v600_msg(
    _pl,
    "§a[核心神盾回充] §f核心 +100 HP（§a" + _newCoreHp + "/" + _coreMax + "§f）、電廠 +20%（§e" + _newPowerHp + "%§f），全隊獲 20 秒抗性 II。"
  );
  return { ok: true, uses: _uses, newCoreHp: _newCoreHp, newPowerHp: _newPowerHp, cdTick: _newCd };
}

function _sb_cmdCmdCrate(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_cmd_crate_last_day"));
  let _claims = Number(_p.getInt("sb_cmd_crate_claims"));
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v600_msg(
      _pl,
      "§b[每日指揮空投箱] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f｜金庫=§6" + _vault + "§f｜累計=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, newVault: _vault };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v600_msg(_pl, "§e[每日指揮空投箱] §f第 " + _day + " 天指揮箱今日已領取過。");
    return { ok: false, day: _day, claims: _claims, newVault: _vault };
  }

  if (_pl != null) {
    let _econ = _sb_v600_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, 30);
        _econ.sendHudSync(_pl);
      } catch (_eEc) {}
    }
    let _ammo = _sb_v600_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
    if (_ammo) {
      try {
        _ammo.addAmmo(_pl, "tacz:9mm", 64);
        _ammo.addAmmo(_pl, "tacz:556x45", 32);
      } catch (_eAm) {}
    }
  }

  let _newVault = _vault + 20;
  _claims += 1;
  _p.putInt("sb_warchest_copper", _newVault);
  _p.putInt("sb_cmd_crate_last_day", _day);
  _p.putInt("sb_cmd_crate_claims", _claims);
  _sb_v600_msg(
    _pl,
    "§a[每日指揮空投箱] §f已發放個人 §6+30 銅幣＋9mm x64＋5.56 x32§f，並撥入戰備金庫 §6+20 銅幣§f。"
  );
  return { ok: true, day: _day, claims: _claims, newVault: _newVault };
}

function _sb_cmdBrief(_srv, _p, _pl) {
  let _ver = "0.60.0";
  if (typeof _sb_getBuildMeta === "function") {
    try {
      let _m = _sb_getBuildMeta();
      if (_m && _m.version) _ver = String(_m.version);
    } catch (_eBm) {}
  }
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
  let _gateAvg = Math.round((_gateSum / 480) * 100);
  let _avgPct = Math.max(0, Math.min(100, Math.round((_corePct + _powerPct + _gateAvg) / 3)));
  let _warchest = Number(_p.getInt("sb_warchest_copper"));
  let _ridx = String(_p.getString("sb_ridx_last") || "n/a");

  let _views = Number(_p.getInt("sb_brief_views")) + 1;
  _p.putString("sb_brief_last", "v" + _ver + "|avg=" + _avgPct + "%|wc=" + _warchest + "|" + _ridx);
  _p.putInt("sb_brief_views", _views);

  _sb_v600_msg(
    _pl,
    "§6§l[里程碑戰情簡報 v" + _ver + " #" + _views + "] §f均整=" + _avgPct + "%｜核心=" +
    _corePct + "%｜電廠=" + _powerPct + "%｜金庫=§6" + _warchest
  );
  return { ok: true, views: _views, version: _ver, avgPct: _avgPct };
}
