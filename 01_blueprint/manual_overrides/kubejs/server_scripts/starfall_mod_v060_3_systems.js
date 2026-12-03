// Priority: 1
// Starfall Bastion v0.60.3 Systems (Tactical Defense & Turret Automation #3/3):
// 1. Close-In Flak Screen (/bastion flak_screen [status|fire|force])
// 2. Turret Fire-Control Matrix Sync (/bastion turret_matrix [status|sync|force])
// 3. MFFS Shield Pulse Regeneration (/bastion shield_regen [status|on|off|pulse|force])
// 4. Shield Absorption & Alert Log (/bastion shield_log)

var _SB_V603_CLS = {};

function _sb_v603_cls(_k, _name) {
  if (_SB_V603_CLS[_k] === undefined) {
    try {
      _SB_V603_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V603_CLS[_k] = null;
    }
  }
  return _SB_V603_CLS[_k];
}

function _sb_v603_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v603_econPay(_pl, _cost) {
  let _econ = _sb_v603_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdFlakScreen(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_flak_uses"));
  let _cdTick = Number(_p.getInt("sb_flak_cd_tick"));
  let _totalHits = Number(_p.getInt("sb_flak_hits"));

  if (_m !== "fire" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v603_msg(_pl, "§b[近迫防空彈幕] §f啟動=" + _uses + "｜累計命中=" + _totalHits + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v603_msg(_pl, "§c[近迫防空彈幕] §f防空砲管裝填中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v603_econPay(_pl, 50);
    if (!_paid.ok) {
      _sb_v603_msg(_pl, "§c[近迫防空彈幕] §f發射近迫彈幕需 §650§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v603_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v603_cls("mob", "net.minecraft.world.entity.monster.Monster");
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
            try {
              _ent.attack(_lvl.damageSources().magic(), 7);
              _ent.potionEffects.add("minecraft:glowing", 160, 0, false, true);
              _hits += 1;
            } catch (_eFlk) {}
          }
        }
      } catch (_eSc) {}
    }
  }

  _uses += 1;
  _totalHits += _hits;
  let _newCd = _tick + 2400;
  _p.putInt("sb_flak_uses", _uses);
  _p.putInt("sb_flak_hits", _totalHits);
  _p.putInt("sb_flak_cd_tick", _newCd);
  _sb_v603_msg(_pl, "§a[近迫防空彈幕] §f48 格內防空覆蓋命中 §e" + _hits + "§f 名目標（7 魔傷＋發光標記）。");
  return { ok: true, uses: _uses, hits: _hits, totalHits: _totalHits, cdTick: _newCd };
}

function _sb_cmdTurretMatrix(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_tur_matrix_uses"));
  let _cdTick = Number(_p.getInt("sb_tur_matrix_cd_tick"));
  let _aimLv = Number(_p.getInt("sb_tur_aim_lv"));
  let _rofLv = Number(_p.getInt("sb_tur_rof_lv"));

  if (_m !== "sync" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v603_msg(_pl, "§b[火控矩陣同步] §f瞄準 Lv" + _aimLv + "｜射速 Lv" + _rofLv + "｜同步=" + _uses + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, aimLv: _aimLv, rofLv: _rofLv, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v603_msg(_pl, "§c[火控矩陣同步] §f同步冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, aimLv: _aimLv, rofLv: _rofLv, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v603_econPay(_pl, 45);
    if (!_paid.ok) {
      _sb_v603_msg(_pl, "§c[火控矩陣同步] §f火控同步需要 §645§f 銅幣。");
      return { ok: false, uses: _uses, aimLv: _aimLv, rofLv: _rofLv, cdTick: _cdTick };
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        _plist.get(_i).potionEffects.add("minecraft:strength", 600, 0, false, true);
      } catch (_eStr) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_tur_matrix_uses", _uses);
  _p.putInt("sb_tur_matrix_cd_tick", _newCd);
  _sb_v603_msg(_pl, "§a[火控矩陣同步] §f已校準瞄準 Lv" + _aimLv + "/射速 Lv" + _rofLv + "，全隊獲 30 秒力量 I（累計 #" + _uses + "）。");
  return { ok: true, uses: _uses, aimLv: _aimLv, rofLv: _rofLv, cdTick: _newCd };
}

function _sb_cmdShieldRegen(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _on = Boolean(_p.getBoolean("sb_shield_regen_on"));
  let _runs = Number(_p.getInt("sb_shield_regen_runs"));
  let _cdTick = Number(_p.getInt("sb_shield_regen_cd_tick"));
  let _curHp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _maxHp = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));

  if (_m === "on" || _m === "off") {
    let _nextOn = (_m === "on");
    _p.putBoolean("sb_shield_regen_on", _nextOn);
    _sb_v603_msg(_pl, "§b[MFFS 脈衝再生] §f排程已切換為 " + (_nextOn ? "§a開啟" : "§7關閉") + "§f。");
    return { ok: true, regenOn: _nextOn, runs: _runs, shieldHp: _curHp, shieldMax: _maxHp };
  }

  if (_m !== "pulse" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v603_msg(_pl, "§b[MFFS 脈衝再生] §f排程=" + (_on ? "§a開" : "§7關") + "｜護盾=" + _curHp + "/" + _maxHp + "｜次數=" + _runs + "｜冷卻=" + _cdSec + "s");
    return { ok: true, regenOn: _on, runs: _runs, shieldHp: _curHp, shieldMax: _maxHp };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v603_msg(_pl, "§c[MFFS 脈衝再生] §f脈衝充能冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, regenOn: _on, runs: _runs, shieldHp: _curHp, shieldMax: _maxHp };
  }
  if (!_force) {
    let _paid = _sb_v603_econPay(_pl, 35);
    if (!_paid.ok) {
      _sb_v603_msg(_pl, "§c[MFFS 脈衝再生] §f啟動護盾脈衝需 §635§f 銅幣。");
      return { ok: false, regenOn: _on, runs: _runs, shieldHp: _curHp, shieldMax: _maxHp };
    }
  }

  let _newHp = Math.min(_maxHp, _curHp + 180);
  _runs += 1;
  let _newCd = _tick + 1800;
  _p.putBoolean("sb_shield_regen_on", true);
  _p.putInt("sb_mffs_shield_hp", _newHp);
  _p.putInt("sb_shield_regen_runs", _runs);
  _p.putInt("sb_shield_regen_cd_tick", _newCd);
  _sb_v603_msg(_pl, "§a[MFFS 脈衝再生] §f護盾已脈衝回充 +180 HP（§b" + _newHp + "/" + _maxHp + "§f，累計 #" + _runs + "）。");
  return { ok: true, regenOn: true, runs: _runs, shieldHp: _newHp, shieldMax: _maxHp };
}

function _sb_cmdShieldLog(_srv, _p, _pl) {
  let _hp = Math.max(0, Number(_p.getInt("sb_mffs_shield_hp")));
  let _maxHp = Math.max(2000, Number(_p.getInt("sb_mffs_shield_max_hp")));
  let _abs = Number(_p.getInt("sb_mffs_shield_absorbed"));
  let _warns = Number(_p.getInt("sb_shield_warn_triggers"));
  let _caps = Number(_p.getInt("sb_shield_cap_uses"));
  let _flaks = Number(_p.getInt("sb_flak_uses"));
  let _regens = Number(_p.getInt("sb_shield_regen_runs"));
  let _views = Number(_p.getInt("sb_shield_log_views")) + 1;
  let _prev = String(_p.getString("sb_shield_log_last") || "");
  let _entry = "hp=" + _hp + "/" + _maxHp + "|abs=" + _abs + "|warn=" + _warns + "|cap=" + _caps + "|flak=" + _flaks + "|regen=" + _regens;

  _p.putInt("sb_shield_log_views", _views);
  _p.putString("sb_shield_log_last", _entry);
  _sb_v603_msg(
    _pl,
    "§b[護盾防空戰情 #" + _views + "] §fMFFS=" + _hp + "/" + _maxHp + "｜累計吸收=" + _abs +
    "｜預警=" + _warns + "｜擴容=" + _caps + "｜彈幕=" + _flaks + "｜再生=" + _regens + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, shieldHp: _hp, shieldMax: _maxHp, entry: _entry };
}
