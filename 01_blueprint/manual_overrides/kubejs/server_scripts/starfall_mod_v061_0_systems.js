// Priority: 1
// Starfall Bastion v0.61.0 Milestone Systems (Tactical Defense & Turret Automation Finale):
// 1. Citadel EMP Jammer Array (/bastion citadel_jammer [status|pulse|force])
// 2. Core Aegis Overcharge (/bastion aegis_overcharge [status|burst|force])
// 3. Daily Defense Garrison Stipend (/bastion defense_stipend [status|claim|force])
// 4. Defense Architecture Milestone Rating (/bastion defense_milestone)

var _SB_V610_CLS = {};

function _sb_v610_cls(_k, _name) {
  if (_SB_V610_CLS[_k] === undefined) {
    try {
      _SB_V610_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V610_CLS[_k] = null;
    }
  }
  return _SB_V610_CLS[_k];
}

function _sb_v610_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v610_econPay(_pl, _cost) {
  let _econ = _sb_v610_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdCitadelJammer(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_jammer_uses"));
  let _cdTick = Number(_p.getInt("sb_jammer_cd_tick"));
  let _totalHits = Number(_p.getInt("sb_jammer_hits"));

  if (_m !== "pulse" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v610_msg(_pl, "§b[電子脈衝干擾陣] §f累計=" + _uses + "｜累計干擾=" + _totalHits + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v610_msg(_pl, "§c[電子脈衝干擾陣] §f電容充能冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v610_econPay(_pl, 65);
    if (!_paid.ok) {
      _sb_v610_msg(_pl, "§c[電子脈衝干擾陣] §f啟動 52 格干擾脈衝需 §665§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v610_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v610_cls("mob", "net.minecraft.world.entity.monster.Monster");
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
              _ent.attack(_lvl.damageSources().magic(), 9);
              _ent.potionEffects.add("minecraft:slowness", 160, 1, false, true);
              _ent.potionEffects.add("minecraft:weakness", 160, 0, false, true);
              _hits += 1;
            } catch (_eJm) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  _totalHits += _hits;
  let _newCd = _tick + 3000;
  _p.putInt("sb_jammer_uses", _uses);
  _p.putInt("sb_jammer_hits", _totalHits);
  _p.putInt("sb_jammer_cd_tick", _newCd);
  _sb_v610_msg(_pl, "§a[電子脈衝干擾陣] §f52 格電子壓制擊中 §e" + _hits + "§f 名敵軍（9 魔傷＋緩速 II/虛弱 I）。");
  return { ok: true, uses: _uses, hits: _hits, totalHits: _totalHits, cdTick: _newCd };
}

function _sb_cmdAegisOvercharge(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_aegis_oc_uses"));
  let _cdTick = Number(_p.getInt("sb_aegis_oc_cd_tick"));
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _shieldHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _shieldMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));

  if (_m !== "burst" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v610_msg(
      _pl,
      "§b[神盾超限過載] §f核心=" + _coreHp + "/" + _coreMax + "｜MFFS=" + _shieldHp + "/" + _shieldMax +
      "｜累計=" + _uses + "｜冷卻=" + _cdSec + "s"
    );
    return { ok: true, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v610_msg(_pl, "§c[神盾超限過載] §f超載電容冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v610_econPay(_pl, 60);
    if (!_paid.ok) {
      _sb_v610_msg(_pl, "§c[神盾超限過載] §f啟動超限過載需要 §660§f 銅幣。");
      return { ok: false, uses: _uses, coreHp: _coreHp, shieldHp: _shieldHp, cdTick: _cdTick };
    }
  }

  let _newCoreHp = Math.min(_coreMax, _coreHp + 120);
  let _newShieldHp = Math.min(_shieldMax, _shieldHp + 300);
  _p.putInt("sb_core_hp", _newCoreHp);
  _p.putInt("sb_mffs_shield_hp", _newShieldHp);

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        let _member = _plist.get(_i);
        _member.potionEffects.add("minecraft:absorption", 500, 1, false, true);
        _member.potionEffects.add("minecraft:resistance", 500, 0, false, true);
      } catch (_eOc) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 3000;
  _p.putInt("sb_aegis_oc_uses", _uses);
  _p.putInt("sb_aegis_oc_cd_tick", _newCd);
  _sb_v610_msg(
    _pl,
    "§a[神盾超限過載] §f核心 +120 HP（§a" + _newCoreHp + "/" + _coreMax + "§f）、MFFS +300 HP（§b" +
    _newShieldHp + "/" + _shieldMax + "§f），全隊獲 25 秒吸收 II + 抗性 I。"
  );
  return { ok: true, uses: _uses, coreHp: _newCoreHp, shieldHp: _newShieldHp, cdTick: _newCd };
}

function _sb_cmdDefenseStipend(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_def_stipend_last_day"));
  let _claims = Number(_p.getInt("sb_def_stipend_claims"));
  let _wallLv = Math.max(0, Math.min(5, Number(_p.getInt("sb_wall_lv"))));
  let _grant = 25 + (_wallLv * 5);
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v610_msg(
      _pl,
      "§b[每日防務津貼] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f｜個人額度=§6" + _grant + "§f｜金庫=§6" + _vault + "§f｜累計=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, grant: _grant, newVault: _vault };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v610_msg(_pl, "§e[每日防務津貼] §f第 " + _day + " 天防務津貼今日已領取過。");
    return { ok: false, day: _day, claims: _claims, grant: _grant, newVault: _vault };
  }

  if (_pl != null) {
    let _econ = _sb_v610_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, _grant);
        _econ.sendHudSync(_pl);
      } catch (_eEc) {}
    }
  }

  let _newVault = _vault + 25;
  _claims += 1;
  _p.putInt("sb_warchest_copper", _newVault);
  _p.putInt("sb_def_stipend_last_day", _day);
  _p.putInt("sb_def_stipend_claims", _claims);
  _sb_v610_msg(_pl, "§a[每日防務津貼] §f已發放個人 §6+" + _grant + " 銅幣§f，並撥入戰備金庫 §6+25 銅幣§f。");
  return { ok: true, day: _day, claims: _claims, grant: _grant, newVault: _newVault };
}

function _sb_cmdDefenseMilestone(_srv, _p, _pl) {
  let _turLv = Math.max(0, Number(_p.getInt("sb_turret_lv")));
  let _shieldHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _shieldMax = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));
  let _coreHp = Math.max(0, Number(_p.getInt("sb_core_hp")));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _flakHits = Math.max(0, Number(_p.getInt("sb_flak_hits")));
  let _gateSum = (
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_north")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_south")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_east")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_west"))))
  );
  let _score = Math.min(
    100,
    Math.round(
      ((_coreHp / _coreMax) * 35) +
      ((_shieldHp / _shieldMax) * 25) +
      ((_gateSum / 480) * 20) +
      (Math.min(5, _turLv) * 4)
    )
  );
  let _grade = _score >= 85 ? "S" : (_score >= 70 ? "A" : (_score >= 50 ? "B" : "C"));
  let _views = Number(_p.getInt("sb_def_ms_views")) + 1;
  let _prev = String(_p.getString("sb_def_ms_last") || "");
  let _entry = "grade=" + _grade + "|score=" + _score + "|tur=" + _turLv + "|flak=" + _flakHits;

  _p.putInt("sb_def_ms_views", _views);
  _p.putString("sb_def_ms_last", _entry);
  _sb_v610_msg(
    _pl,
    "§6§l[v0.61.0 防禦里程碑總評 #" + _views + "] §f評等=§e" + _grade + " (" + _score + "分)§f｜砲塔 Lv" +
    _turLv + "｜防空命中=" + _flakHits + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, score: _score, grade: _grade, summary: _entry };
}
