// Priority: 1
// Starfall Bastion v0.62.0 Milestone Systems (Boss / Endgame Campaign & Citadel Defense Finale):
// 1. Doomsday Orbital Salvo (/bastion doomsday_salvo [status|fire|force])
// 2. Zenith Core Aegis (/bastion zenith_aegis [status|engage|force])
// 3. Daily Victory Campaign Stipend (/bastion victory_stipend [status|claim|force])
// 4. Endgame Executive Brief (/bastion endgame_brief)

var _SB_V620_CLS = {};

function _sb_v620_cls(_k, _name) {
  if (_SB_V620_CLS[_k] === undefined) {
    try {
      _SB_V620_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V620_CLS[_k] = null;
    }
  }
  return _SB_V620_CLS[_k];
}

function _sb_v620_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v620_econPay(_pl, _cost) {
  let _econ = _sb_v620_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdDoomsdaySalvo(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_doomsday_uses"));
  let _cdTick = Number(_p.getInt("sb_doomsday_cd_tick"));
  let _totalHits = Number(_p.getInt("sb_doomsday_hits"));

  if (_m !== "fire" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v620_msg(_pl, "§b[末日軌道齊射] §f啟動=" + _uses + "｜累計殲敵=" + _totalHits + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v620_msg(_pl, "§c[末日軌道齊射] §f軌道聚能冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v620_econPay(_pl, 80);
    if (!_paid.ok) {
      _sb_v620_msg(_pl, "§c[末日軌道齊射] §f啟動末日軌道齊射需 §680§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v620_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v620_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 60, _cy - 24, _cz - 60, _cx + 60, _cy + 24, _cz + 60);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.attack(_lvl.damageSources().magic(), 15);
              _ent.potionEffects.add("minecraft:slowness", 200, 2, false, true);
              _ent.potionEffects.add("minecraft:glowing", 200, 0, false, true);
              _hits += 1;
            } catch (_eDm) {}
          }
        }
      } catch (_eSc) {}
    }
  }

  _uses += 1;
  _totalHits += _hits;
  let _newCd = _tick + 3600;
  _p.putInt("sb_doomsday_uses", _uses);
  _p.putInt("sb_doomsday_hits", _totalHits);
  _p.putInt("sb_doomsday_cd_tick", _newCd);
  _sb_v620_msg(_pl, "§6§l[末日軌道齊射] §f60 格全域轟炸命中 §e" + _hits + "§f 名目標（15 魔傷＋緩速 III/標記）。");
  return { ok: true, uses: _uses, hits: _hits, totalHits: _totalHits, cdTick: _newCd };
}

function _sb_cmdZenithAegis(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_zenith_uses"));
  let _cdTick = Number(_p.getInt("sb_zenith_cd_tick"));
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _shieldHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _shieldMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));

  if (_m !== "engage" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v620_msg(_pl, "§b[至高核心天盾] §f核心=" + _coreHp + "/" + _coreMax + "｜MFFS=" + _shieldHp + "/" + _shieldMax + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v620_msg(_pl, "§c[至高核心天盾] §f天盾充能冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v620_econPay(_pl, 65);
    if (!_paid.ok) {
      _sb_v620_msg(_pl, "§c[至高核心天盾] §f啟用至高天盾需 §665§f 銅幣。");
      return { ok: false, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
    }
  }

  let _newCoreHp = Math.min(_coreMax, _coreHp + 140);
  let _newShieldHp = Math.min(_shieldMax, _shieldHp + 350);
  _p.putInt("sb_core_hp", _newCoreHp);
  _p.putInt("sb_mffs_shield_hp", _newShieldHp);

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        let _member = _plist.get(_i);
        _member.potionEffects.add("minecraft:absorption", 600, 2, false, true);
        _member.potionEffects.add("minecraft:resistance", 600, 1, false, true);
      } catch (_eZn) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 3000;
  _p.putInt("sb_zenith_uses", _uses);
  _p.putInt("sb_zenith_cd_tick", _newCd);
  _sb_v620_msg(_pl, "§a[至高核心天盾] §f核心 +140 HP（" + _newCoreHp + "）、MFFS +350 HP（" + _newShieldHp + "），全隊獲 30 秒吸收 III＋抗性 II。");
  return { ok: true, uses: _uses, coreHp: _newCoreHp, shieldHp: _newShieldHp, cdTick: _newCd };
}

function _sb_cmdVictoryStipend(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_vic_stipend_last_day"));
  let _claims = Number(_p.getInt("sb_vic_stipend_claims"));
  let _pwrLv = Math.max(0, Math.min(5, Number(_p.getInt("sb_power_lv"))));
  let _grant = 30 + (_pwrLv * 6);
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v620_msg(
      _pl,
      "§b[每日決戰勝利津貼] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f｜個人額度=§6" + _grant + "§f｜金庫=§6" + _vault + "§f｜累計=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, grant: _grant, newVault: _vault };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v620_msg(_pl, "§e[每日決戰勝利津貼] §f第 " + _day + " 天決戰津貼今日已領取過。");
    return { ok: false, day: _day, claims: _claims, grant: _grant, newVault: _vault };
  }

  if (_pl != null) {
    let _econ = _sb_v620_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, _grant);
        _econ.sendHudSync(_pl);
      } catch (_eEc) {}
    }
  }

  let _newVault = _vault + 35;
  _claims += 1;
  _p.putInt("sb_warchest_copper", _newVault);
  _p.putInt("sb_vic_stipend_last_day", _day);
  _p.putInt("sb_vic_stipend_claims", _claims);
  _sb_v620_msg(_pl, "§a[每日決戰勝利津貼] §f已發放個人 §6+" + _grant + " 銅幣§f，並撥入戰備金庫 §6+35 銅幣§f。");
  return { ok: true, day: _day, claims: _claims, grant: _grant, newVault: _newVault };
}

function _sb_cmdEndgameBrief(_srv, _p, _pl) {
  let _ver = "0.62.0";
  let _apexPhase = Number(_p.getInt("sb_apex_phase"));
  let _ddHits = Number(_p.getInt("sb_doomsday_hits"));
  let _znUses = Number(_p.getInt("sb_zenith_uses"));
  let _pwrLv = Number(_p.getInt("sb_power_lv"));
  let _citAlive = Boolean(_p.getBoolean("sb_citadel_alive"));
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _readiness = Math.min(100, Math.round((_coreHp / _coreMax) * 50 + Math.min(5, _pwrLv) * 10));

  let _views = Number(_p.getInt("sb_endgame_brief_views")) + 1;
  let _prev = String(_p.getString("sb_endgame_brief_last") || "");
  let _entry = "v" + _ver + "|ready=" + _readiness + "%|apex=" + _apexPhase + "|dd=" + _ddHits + "|zn=" + _znUses + "|cit=" + _citAlive;

  _p.putInt("sb_endgame_brief_views", _views);
  _p.putString("sb_endgame_brief_last", _entry);
  _sb_v620_msg(
    _pl,
    "§6§l[v0.62.0 終局戰報 #" + _views + "] §f決戰戰備=" + _readiness + "%｜APEX=" + _apexPhase +
    "｜末日殲敵=" + _ddHits + "｜天盾=" + _znUses + "｜主堡=" + (_citAlive ? "§c存活" : "§a已平定") +
    (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, readiness: _readiness, version: _ver, summary: _entry };
}
