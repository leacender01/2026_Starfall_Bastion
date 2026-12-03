// Priority: 1
// Starfall Bastion v0.55.0 Systems:
// 1. Outpost Auto-Masonry Drone (/bastion masonry [force])
// 2. EMP Shockwave Dome (/bastion emp_dome [force])
// 3. Tactical Cooldown Accelerator (/bastion haste_cmd [force])
// 4. Perimeter Low-Supply Alert Check (/bastion alert_check)

var _SB_V55_CLS = {};
function _sb_v55Cls(_n) {
  if (!_SB_V55_CLS[_n]) _SB_V55_CLS[_n] = _sb_cls(_n);
  return _SB_V55_CLS[_n];
}

// 1. Outpost Auto-Masonry Drone
function _sb_cmdMasonry(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_masonry_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[自動砌牆無人機] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 40;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "自動砌牆無人機");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _restoredBlocks = 0;
  if (typeof _sb_loadDamagedBlocks === "function" && typeof _sb_saveDamagedBlocks === "function") {
    let _list = _sb_loadDamagedBlocks(_p);
    while (_list.length > 0 && _restoredBlocks < 24) {
      let _it = _list.shift();
      if (_it && typeof _sb_safeSetBlock === "function") {
        try {
          let _sp = String(_it.spec || "minecraft:polished_deepslate");
          _sb_safeSetBlock(_lvl, _it.x, _it.y, _it.z, _sp, "minecraft:polished_deepslate");
          _restoredBlocks++;
        } catch (_eMsB) {}
      }
    }
    _sb_saveDamagedBlocks(_p);
  }

  let _wlv = _p.getInt("sb_wall_lv");
  let _glv = Math.max(1, _p.getInt("sb_gate_lv"));
  if (_wlv > 0 && typeof _sb_getGateMaxHp === "function") {
    let _maxG = _sb_getGateMaxHp(_glv);
    let _healG = Math.max(5, Math.round(_maxG * 0.10));
    let _dirs = ["north", "south", "east", "west"];
    for (let _di = 0; _di < _dirs.length; _di++) {
      let _hk = "sb_gate_hp_" + _dirs[_di];
      let _cur = _p.contains(_hk) ? _p.getInt(_hk) : _maxG;
      if (_cur > 0 && _cur < _maxG) _p.putInt(_hk, Math.min(_maxG, _cur + _healG));
    }
    if (typeof _sb_syncAllGateHolograms === "function") {
      try { _sb_syncAllGateHolograms(_srv, _lvl, _p); } catch (_eMsH) {}
    }
  }

  _p.putInt("sb_masonry_cd_tick", _now + 1800);
  let _runs = _p.getInt("sb_masonry_runs") + 1;
  _p.putInt("sb_masonry_runs", _runs);
  _p.putInt("sb_masonry_blocks", _p.getInt("sb_masonry_blocks") + _restoredBlocks);

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:block.stone.place master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.15");
  _srv.tell("§a§l[自動砌牆無人機 #" + _runs + "] §f已搶修復原 §e" + _restoredBlocks + " 格§f受損工事並補強四門（消耗 §e" + _chg.paid + " 銅幣§f）！");
  return { ok: true, restoredBlocks: _restoredBlocks, runs: _runs, cost: _chg.paid };
}

// 2. EMP Shockwave Dome
function _sb_cmdEmpDome(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_empdome_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[EMP 衝擊力場] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 70;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "EMP 衝擊力場");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v55Cls("net.minecraft.world.phys.AABB");
  let _MobEffects = _sb_v55Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v55Cls("net.minecraft.world.effect.MobEffectInstance");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 36, _cy - 12, _cz - 36, _cx + 36, _cy + 28, _cz + 36));
  let _stunned = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    let _dx = Number(_e.x) - _cx;
    let _dz = Number(_e.z) - _cz;
    let _len = Math.max(0.5, Math.hypot(_dx, _dz));
    try {
      _e.push((_dx / _len) * 1.8, 0.35, (_dz / _len) * 1.8);
      _e.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SLOWDOWN, 200, 2, false, true));
      _e.addEffect(new _MobEffInst(_MobEffects.WEAKNESS, 200, 1, false, true));
      _e.addEffect(new _MobEffInst(_MobEffects.GLOWING, 200, 0, false, false));
      _e.attack(_lvl.damageSources().magic(), 6.0);
      _stunned++;
    } catch (_eEmpH) {}
  }

  _srv.runCommandSilent("particle minecraft:electric_spark " + (_cx + 0.5) + " " + (_cy + 2.0) + " " + (_cz + 0.5) + " 4.0 1.2 4.0 0.1 40");
  _srv.runCommandSilent("playsound minecraft:block.beacon.deactivate master @a " + _cx + " " + _cy + " " + _cz + " 1.2 0.75");

  _p.putInt("sb_empdome_cd_tick", _now + 2400);
  let _uses = _p.getInt("sb_empdome_uses") + 1;
  _p.putInt("sb_empdome_uses", _uses);
  _p.putInt("sb_empdome_stunned", _p.getInt("sb_empdome_stunned") + _stunned);
  _srv.tell("§b§l[EMP 衝擊力場擴散 #" + _uses + "] §f方圓 36m 脈衝震退並癱瘓 §c" + _stunned + " 名§f敵軍！");
  return { ok: true, stunned: _stunned, uses: _uses, cost: _chg.paid };
}

// 3. Tactical Cooldown Accelerator
function _sb_cmdHasteCmd(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_hastecmd_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[戰術冷卻加速] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 60;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "戰術冷卻加速");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _cdKeys = ["sb_overdrive_cd_tick", "sb_turret_resupply_cd", "sb_flare_cd_tick", "sb_barrage_cd_tick", "sb_aegis_cd_tick"];
  let _trimmed = 0;
  for (let _ki = 0; _ki < _cdKeys.length; _ki++) {
    let _k = _cdKeys[_ki];
    let _v = _p.getInt(_k);
    if (_v > _now) {
      _p.putInt(_k, Math.max(_now, _v - 400));
      _trimmed++;
    }
  }

  _p.putInt("sb_hastecmd_cd_tick", _now + 3600);
  let _uses = _p.getInt("sb_hastecmd_uses") + 1;
  _p.putInt("sb_hastecmd_uses", _uses);
  _srv.tell("§d§l[戰術冷卻加速 #" + _uses + "] §f已將 §b" + _trimmed + " 項§f進行中戰術冷卻縮減 20 秒（消耗 §e" + _chg.paid + " 銅幣§f）！");
  return { ok: true, trimmedCount: _trimmed, uses: _uses, cost: _chg.paid };
}

// 4. Perimeter Low-Supply Alert Check
function _sb_cmdAlertCheck(_srv, _lvl, _p, _pl) {
  let _now = Number(_srv.tickCount);
  let _flags = [];
  let _cHp = _p.getInt("sb_core_hp");
  let _cMax = Math.max(1, _p.getInt("sb_core_max_hp"));
  if (_cHp * 10 < _cMax * 7) _flags.push("核心生命<70%");

  let _glv = Math.max(1, _p.getInt("sb_gate_lv"));
  let _gMax = (typeof _sb_getGateMaxHp === "function") ? _sb_getGateMaxHp(_glv) : 120;
  let _dirs = ["north", "south", "east", "west"];
  for (let _di = 0; _di < _dirs.length; _di++) {
    let _hk = "sb_gate_hp_" + _dirs[_di];
    let _ghp = _p.contains(_hk) ? _p.getInt(_hk) : _gMax;
    if (_ghp * 2 < _gMax) {
      _flags.push(_dirs[_di] + "門<50%");
      break;
    }
  }
  if (_p.getInt("sb_power_blackout_until") > _now) _flags.push("電網停電中");

  let _VE = _sb_v55Cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _teamC = Number(_VE.getTeamTotalCopper(_srv));
  if (_teamC < 100) _flags.push("團隊銅幣<100");

  _p.putInt("sb_alert_flags_count", _flags.length);
  let _checks = _p.getInt("sb_alert_checks") + 1;
  _p.putInt("sb_alert_checks", _checks);
  _sb_replyTarget(
    _pl || _srv,
    "§e[防線預警檢查 #" + _checks + "] §f警示項目（" + _flags.length + "）：" + (_flags.length === 0 ? "§a一切正常" : "§c" + _flags.join("、"))
  );
  return { ok: true, flags: _flags, checks: _checks };
}
