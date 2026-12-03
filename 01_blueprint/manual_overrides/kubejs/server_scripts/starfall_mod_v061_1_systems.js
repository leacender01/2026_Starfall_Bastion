// Priority: 1
// Starfall Bastion v0.61.1 Systems (Boss / Endgame Campaign & Citadel Defense #1/3):
// 1. APEX Counter-Matrix Deploy (/bastion apex_counter [status|deploy|force])
// 2. Orbital Lance Strike (/bastion orbital_lance [status|fire|force])
// 3. Citadel Reconnaissance (/bastion citadel_recon)
// 4. Daily Boss Bounty Grant (/bastion boss_bounty [status|claim|force])

var _SB_V611_CLS = {};

function _sb_v611_cls(_k, _name) {
  if (_SB_V611_CLS[_k] === undefined) {
    try {
      _SB_V611_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V611_CLS[_k] = null;
    }
  }
  return _SB_V611_CLS[_k];
}

function _sb_v611_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v611_econPay(_pl, _cost) {
  let _econ = _sb_v611_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdApexCounter(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_apex_uses"));
  let _cdTick = Number(_p.getInt("sb_apex_cd_tick"));
  let _phase = Number(_p.getInt("sb_apex_phase"));

  if (_m !== "deploy" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v611_msg(_pl, "§b[APEX 反制矩陣] §f當前階段=" + _phase + "｜累計部署=" + _uses + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, phase: _phase, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v611_msg(_pl, "§c[APEX 反制矩陣] §f部署冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, phase: _phase, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v611_econPay(_pl, 60);
    if (!_paid.ok) {
      _sb_v611_msg(_pl, "§c[APEX 反制矩陣] §f啟動反制力場需要 §660§f 銅幣。");
      return { ok: false, uses: _uses, phase: _phase, cdTick: _cdTick };
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        let _member = _plist.get(_i);
        _member.potionEffects.add("minecraft:strength", 600, 1, false, true);
        _member.potionEffects.add("minecraft:resistance", 600, 0, false, true);
      } catch (_eAp) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 3000;
  _p.putInt("sb_apex_uses", _uses);
  _p.putInt("sb_apex_cd_tick", _newCd);
  _sb_v611_msg(_pl, "§a[APEX 反制矩陣] §f反制力場已展開（階段 " + _phase + "｜全隊 30 秒力量 II＋抗性 I，累計 #" + _uses + "）。");
  return { ok: true, uses: _uses, phase: _phase, cdTick: _newCd };
}

function _sb_cmdOrbitalLance(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_lance_uses"));
  let _cdTick = Number(_p.getInt("sb_lance_cd_tick"));
  let _totalHits = Number(_p.getInt("sb_lance_hits"));

  if (_m !== "fire" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v611_msg(_pl, "§b[軌道長矛打擊] §f累計發射=" + _uses + "｜累計命中=" + _totalHits + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v611_msg(_pl, "§c[軌道長矛打擊] §f軌道聚能冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v611_econPay(_pl, 70);
    if (!_paid.ok) {
      _sb_v611_msg(_pl, "§c[軌道長矛打擊] §f呼叫軌道長矛需 §670§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v611_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v611_cls("mob", "net.minecraft.world.entity.monster.Monster");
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
              _ent.attack(_lvl.damageSources().magic(), 14);
              _ent.potionEffects.add("minecraft:glowing", 200, 0, false, true);
              _hits += 1;
            } catch (_eLn) {}
          }
        }
      } catch (_eSc) {}
    }
  }

  _uses += 1;
  _totalHits += _hits;
  let _newCd = _tick + 3000;
  _p.putInt("sb_lance_uses", _uses);
  _p.putInt("sb_lance_hits", _totalHits);
  _p.putInt("sb_lance_cd_tick", _newCd);
  _sb_v611_msg(_pl, "§6§l[軌道長矛打擊] §f56 格穿甲雷射貫穿 §e" + _hits + "§f 名目標（14 魔傷＋發光標記）。");
  return { ok: true, uses: _uses, hits: _hits, totalHits: _totalHits, cdTick: _newCd };
}

function _sb_cmdCitadelRecon(_srv, _p, _pl) {
  let _citAlive = Boolean(_p.getBoolean("sb_citadel_alive"));
  let _citX = Number(_p.getInt("sb_citadel_x"));
  let _citY = Number(_p.getInt("sb_citadel_y"));
  let _citZ = Number(_p.getInt("sb_citadel_z"));
  let _coreX = Number(_p.getInt("sb_core_x"));
  let _coreZ = Number(_p.getInt("sb_core_z"));
  let _phase = Number(_p.getInt("sb_apex_phase"));
  let _dist = Math.round(Math.hypot(_citX - _coreX, _citZ - _coreZ));

  let _checks = Number(_p.getInt("sb_recon_checks")) + 1;
  let _prev = String(_p.getString("sb_recon_last") || "");
  let _rec = "alive=" + _citAlive + "|pos=" + _citX + "," + _citY + "," + _citZ + "|dist=" + _dist + "|apex=" + _phase;
  _p.putInt("sb_recon_checks", _checks);
  _p.putString("sb_recon_last", _rec);

  _sb_v611_msg(
    _pl,
    "§b[敵方主堡偵察 #" + _checks + "] §f狀態=" + (_citAlive ? "§c存活威脅" : "§a已摧毀") +
    "§f｜座標=(" + _citX + "," + _citY + "," + _citZ + ")｜距離=" + _dist + "m｜APEX階段=" + _phase +
    (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, checks: _checks, alive: _citAlive, dist: _dist, summary: _rec };
}

function _sb_cmdBossBounty(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_boss_bounty_last_day"));
  let _claims = Number(_p.getInt("sb_boss_bounty_claims"));
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v611_msg(
      _pl,
      "§b[每日首領懸賞] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f｜金庫=§6" + _vault + "§f｜累計=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, newVault: _vault };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v611_msg(_pl, "§e[每日首領懸賞] §f第 " + _day + " 天懸賞撥款今日已領取過。");
    return { ok: false, day: _day, claims: _claims, newVault: _vault };
  }

  if (_pl != null) {
    let _econ = _sb_v611_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, 35);
        _econ.sendHudSync(_pl);
      } catch (_eEc) {}
    }
    let _ammo = _sb_v611_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
    if (_ammo) {
      try {
        _ammo.addAmmo(_pl, "tacz:556x45", 32);
        _ammo.syncPlayer(_pl);
      } catch (_eAm) {}
    }
  }

  let _newVault = _vault + 30;
  _claims += 1;
  _p.putInt("sb_warchest_copper", _newVault);
  _p.putInt("sb_boss_bounty_last_day", _day);
  _p.putInt("sb_boss_bounty_claims", _claims);
  _sb_v611_msg(_pl, "§a[每日首領懸賞] §f已發放個人 §6+35 銅幣＋5.56 x32§f，並撥入戰備金庫 §6+30 銅幣§f。");
  return { ok: true, day: _day, claims: _claims, newVault: _newVault };
}
