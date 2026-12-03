// Priority: 1
// Starfall Bastion v0.61.3 Systems (Boss / Endgame Campaign & Citadel Defense #3/3):
// 1. Blackhole Singularity Pulse (/bastion blackhole_pulse [status|fire|force])
// 2. Bastion Fortitude Wall (/bastion bastion_fortitude [status|activate|force])
// 3. APEX Endgame Telemetry (/bastion apex_telemetry)
// 4. Daily Endgame Assault Kit (/bastion endgame_kit [status|claim|force])

var _SB_V613_CLS = {};

function _sb_v613_cls(_k, _name) {
  if (_SB_V613_CLS[_k] === undefined) {
    try {
      _SB_V613_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V613_CLS[_k] = null;
    }
  }
  return _SB_V613_CLS[_k];
}

function _sb_v613_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v613_econPay(_pl, _cost) {
  let _econ = _sb_v613_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdBlackholePulse(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_bh_pulse_uses"));
  let _cdTick = Number(_p.getInt("sb_bh_pulse_cd_tick"));
  let _totalHits = Number(_p.getInt("sb_bh_pulse_hits"));

  if (_m !== "fire" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v613_msg(_pl, "§b[黑洞奇點脈衝] §f啟動=" + _uses + "｜累計壓制=" + _totalHits + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v613_msg(_pl, "§c[黑洞奇點脈衝] §f奇點充能冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v613_econPay(_pl, 70);
    if (!_paid.ok) {
      _sb_v613_msg(_pl, "§c[黑洞奇點脈衝] §f啟動重力脈衝需 §670§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v613_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v613_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 56, _cy - 24, _cz - 56, _cx + 56, _cy + 24, _cz + 56);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.attack(_lvl.damageSources().magic(), 12);
              _ent.potionEffects.add("minecraft:weakness", 160, 1, false, true);
              _ent.potionEffects.add("minecraft:slowness", 160, 1, false, true);
              _hits += 1;
            } catch (_eBh) {}
          }
        }
      } catch (_eSc) {}
    }
  }

  _uses += 1;
  _totalHits += _hits;
  let _newCd = _tick + 3000;
  _p.putInt("sb_bh_pulse_uses", _uses);
  _p.putInt("sb_bh_pulse_hits", _totalHits);
  _p.putInt("sb_bh_pulse_cd_tick", _newCd);
  _sb_v613_msg(_pl, "§5§l[黑洞奇點脈衝] §f56 格奇點震盪擊中 §e" + _hits + "§f 名敵軍（12 魔傷＋虛弱 II/緩速 II）。");
  return { ok: true, uses: _uses, hits: _hits, totalHits: _totalHits, cdTick: _newCd };
}

function _sb_cmdBastionFortitude(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_fortitude_uses"));
  let _cdTick = Number(_p.getInt("sb_fortitude_cd_tick"));
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _shieldHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _shieldMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));

  if (_m !== "activate" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v613_msg(_pl, "§b[堡壘不屈護壁] §f核心=" + _coreHp + "/" + _coreMax + "｜MFFS=" + _shieldHp + "/" + _shieldMax + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v613_msg(_pl, "§c[堡壘不屈護壁] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v613_econPay(_pl, 55);
    if (!_paid.ok) {
      _sb_v613_msg(_pl, "§c[堡壘不屈護壁] §f激活不屈護壁需 §655§f 銅幣。");
      return { ok: false, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
    }
  }

  let _newCoreHp = Math.min(_coreMax, _coreHp + 90);
  let _newShieldHp = Math.min(_shieldMax, _shieldHp + 220);
  _p.putInt("sb_core_hp", _newCoreHp);
  _p.putInt("sb_mffs_shield_hp", _newShieldHp);

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        _plist.get(_i).potionEffects.add("minecraft:absorption", 500, 1, false, true);
      } catch (_eFt) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 3000;
  _p.putInt("sb_fortitude_uses", _uses);
  _p.putInt("sb_fortitude_cd_tick", _newCd);
  _sb_v613_msg(_pl, "§a[堡壘不屈護壁] §f核心 +90 HP（" + _newCoreHp + "）、MFFS +220 HP（" + _newShieldHp + "），全隊獲 25 秒吸收 II。");
  return { ok: true, uses: _uses, coreHp: _newCoreHp, shieldHp: _newShieldHp, cdTick: _newCd };
}

function _sb_cmdApexTelemetry(_srv, _p, _pl) {
  let _phase = Number(_p.getInt("sb_apex_phase"));
  let _apexUses = Number(_p.getInt("sb_apex_uses"));
  let _bhHits = Number(_p.getInt("sb_bh_pulse_hits"));
  let _citAlive = Boolean(_p.getBoolean("sb_citadel_alive"));
  let _checks = Number(_p.getInt("sb_apex_tel_checks")) + 1;
  let _prev = String(_p.getString("sb_apex_tel_last") || "");
  let _rec = "phase=" + _phase + "|counter=" + _apexUses + "|bhHits=" + _bhHits + "|cit=" + _citAlive;

  _p.putInt("sb_apex_tel_checks", _checks);
  _p.putString("sb_apex_tel_last", _rec);
  _sb_v613_msg(
    _pl,
    "§b[APEX 終局遙測 #" + _checks + "] §f階段=" + _phase + "｜反制次數=" + _apexUses +
    "｜黑洞壓制=" + _bhHits + "｜主堡=" + (_citAlive ? "§c存活" : "§a摧毀") + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, checks: _checks, phase: _phase, summary: _rec };
}

function _sb_cmdEndgameKit(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_endgame_kit_last_day"));
  let _claims = Number(_p.getInt("sb_endgame_kit_claims"));
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v613_msg(
      _pl,
      "§b[每日終局補給包] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f｜金庫=§6" + _vault + "§f｜累計=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, newVault: _vault };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v613_msg(_pl, "§e[每日終局補給包] §f第 " + _day + " 天終局補給包今日已領取過。");
    return { ok: false, day: _day, claims: _claims, newVault: _vault };
  }

  if (_pl != null) {
    let _econ = _sb_v613_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, 30);
        _econ.sendHudSync(_pl);
      } catch (_eEc) {}
    }
    let _ammo = _sb_v613_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
    if (_ammo) {
      try {
        _ammo.addAmmo(_pl, "tacz:9mm", 64);
        _ammo.addAmmo(_pl, "tacz:556x45", 48);
        _ammo.syncPlayer(_pl);
      } catch (_eAm) {}
    }
  }

  let _newVault = _vault + 30;
  _claims += 1;
  _p.putInt("sb_warchest_copper", _newVault);
  _p.putInt("sb_endgame_kit_last_day", _day);
  _p.putInt("sb_endgame_kit_claims", _claims);
  _sb_v613_msg(_pl, "§a[每日終局補給包] §f已發放個人 §6+30 銅幣＋9mm x64＋5.56 x48§f，並撥入戰備金庫 §6+30 銅幣§f。");
  return { ok: true, day: _day, claims: _claims, newVault: _newVault };
}
