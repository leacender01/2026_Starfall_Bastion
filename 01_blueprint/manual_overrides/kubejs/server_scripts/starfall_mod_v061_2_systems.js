// Priority: 1
// Starfall Bastion v0.61.2 Systems (Boss / Endgame Campaign & Citadel Defense #2/3):
// 1. Siege Heavy Mortar Barrage (/bastion siege_mortar [status|fire|force])
// 2. Vanguard Assault Rally (/bastion vanguard_rally [status|call|force])
// 3. Endgame Nuke Readiness Assessment (/bastion nuke_readiness)
// 4. Daily War-Chest Heavy Grant (/bastion war_chest_grant [status|claim|force])

var _SB_V612_CLS = {};

function _sb_v612_cls(_k, _name) {
  if (_SB_V612_CLS[_k] === undefined) {
    try {
      _SB_V612_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V612_CLS[_k] = null;
    }
  }
  return _SB_V612_CLS[_k];
}

function _sb_v612_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v612_econPay(_pl, _cost) {
  let _econ = _sb_v612_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdSiegeMortar(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_mortar_uses"));
  let _cdTick = Number(_p.getInt("sb_mortar_cd_tick"));
  let _totalHits = Number(_p.getInt("sb_mortar_hits"));

  if (_m !== "fire" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v612_msg(_pl, "§b[攻城重迫砲] §f累計齊射=" + _uses + "｜累計命中=" + _totalHits + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v612_msg(_pl, "§c[攻城重迫砲] §f砲陣冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v612_econPay(_pl, 65);
    if (!_paid.ok) {
      _sb_v612_msg(_pl, "§c[攻城重迫砲] §f發射迫砲齊射需 §665§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v612_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v612_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 52, _cy - 24, _cz - 52, _cx + 52, _cy + 24, _cz + 52);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.attack(_lvl.damageSources().magic(), 11);
              _ent.potionEffects.add("minecraft:slowness", 160, 1, false, true);
              _hits += 1;
            } catch (_eMr) {}
          }
        }
      } catch (_eSc) {}
    }
  }

  _uses += 1;
  _totalHits += _hits;
  let _newCd = _tick + 3000;
  _p.putInt("sb_mortar_uses", _uses);
  _p.putInt("sb_mortar_hits", _totalHits);
  _p.putInt("sb_mortar_cd_tick", _newCd);
  _sb_v612_msg(_pl, "§6§l[攻城重迫砲] §f52 格壓制炸擊命中 §e" + _hits + "§f 名敵軍（11 魔傷＋緩速 II）。");
  return { ok: true, uses: _uses, hits: _hits, totalHits: _totalHits, cdTick: _newCd };
}

function _sb_cmdVanguardRally(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_vanguard_uses"));
  let _cdTick = Number(_p.getInt("sb_vanguard_cd_tick"));

  if (_m !== "call" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v612_msg(_pl, "§b[先鋒強攻集結] §f累計號令=" + _uses + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v612_msg(_pl, "§c[先鋒強攻集結] §f號角冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v612_econPay(_pl, 50);
    if (!_paid.ok) {
      _sb_v612_msg(_pl, "§c[先鋒強攻集結] §f吹響先鋒集結需 §650§f 銅幣。");
      return { ok: false, uses: _uses, cdTick: _cdTick };
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        let _member = _plist.get(_i);
        _member.potionEffects.add("minecraft:speed", 600, 1, false, true);
        _member.potionEffects.add("minecraft:regeneration", 600, 1, false, true);
      } catch (_eVn) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_vanguard_uses", _uses);
  _p.putInt("sb_vanguard_cd_tick", _newCd);
  _sb_v612_msg(_pl, "§a[先鋒強攻集結] §f全隊獲得 30 秒速度 II ＋ 回復 II（累計 #" + _uses + "）。");
  return { ok: true, uses: _uses, cdTick: _newCd };
}

function _sb_cmdNukeReadiness(_srv, _p, _pl) {
  let _pwrLv = Math.max(0, Math.min(5, Number(_p.getInt("sb_power_lv"))));
  let _nukeActive = Boolean(_p.getBoolean("sb_nuke_active"));
  let _citAlive = Boolean(_p.getBoolean("sb_citadel_alive"));
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));
  let _pct = Math.min(100, Math.round((_pwrLv * 16) + Math.min(20, Math.floor(_vault / 25))));
  let _checks = Number(_p.getInt("sb_nuke_ready_checks")) + 1;
  let _prev = String(_p.getString("sb_nuke_ready_last") || "");
  let _rec = "pct=" + _pct + "|pwr=" + _pwrLv + "|nuke=" + _nukeActive + "|cit=" + _citAlive;

  _p.putInt("sb_nuke_ready_checks", _checks);
  _p.putString("sb_nuke_ready_last", _rec);
  _sb_v612_msg(
    _pl,
    "§b[終局核武備戰 #" + _checks + "] §f備戰率=§e" + _pct + "%§f｜電廠 Lv" + _pwrLv +
    "｜核彈=" + (_nukeActive ? "§c啟動中" : "§7待機") + "｜主堡=" + (_citAlive ? "§c存活" : "§a已滅") +
    (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, checks: _checks, readinessPct: _pct, powerLv: _pwrLv, summary: _rec };
}

function _sb_cmdWarChestGrant(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_wc_grant_last_day"));
  let _claims = Number(_p.getInt("sb_wc_grant_claims"));
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v612_msg(
      _pl,
      "§b[每日金庫核撥] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f｜金庫=§6" + _vault + "§f｜累計=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, newVault: _vault };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v612_msg(_pl, "§e[每日金庫核撥] §f第 " + _day + " 天戰備核撥今日已領取過。");
    return { ok: false, day: _day, claims: _claims, newVault: _vault };
  }

  if (_pl != null) {
    let _econ = _sb_v612_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, 25);
        _econ.sendHudSync(_pl);
      } catch (_eEc) {}
    }
  }

  let _newVault = _vault + 45;
  _claims += 1;
  _p.putInt("sb_warchest_copper", _newVault);
  _p.putInt("sb_wc_grant_last_day", _day);
  _p.putInt("sb_wc_grant_claims", _claims);
  _sb_v612_msg(_pl, "§a[每日金庫核撥] §f已發放個人 §6+25 銅幣§f，並對戰備金庫注入 §6+45 銅幣§f。");
  return { ok: true, day: _day, claims: _claims, newVault: _newVault };
}
