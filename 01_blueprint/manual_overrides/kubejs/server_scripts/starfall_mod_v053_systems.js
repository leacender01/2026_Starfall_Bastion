// Priority: 1
// Starfall Bastion v0.53.0 Systems:
// 1. Acoustic Decoy Beacon (/bastion decoy [force])
// 2. Power Plant Emergency Surge (/bastion grid_surge [force])
// 3. Tactical Armor Plate Surge (/bastion armor_drop [force])
// 4. Perimeter Readiness Audit (/bastion audit)

var _SB_V53_CLS = {};
function _sb_v53Cls(_n) {
  if (!_SB_V53_CLS[_n]) _SB_V53_CLS[_n] = _sb_cls(_n);
  return _SB_V53_CLS[_n];
}

// 1. Acoustic Decoy Beacon
function _sb_cmdDecoy(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_decoy_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[聲學誘餌信標] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 35;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "聲學誘餌信標");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _dx = _pl ? Math.floor(Number(_pl.x)) : _p.getInt("sb_core_x");
  let _dy = _pl ? Math.floor(Number(_pl.y)) : _p.getInt("sb_core_y");
  let _dz = _pl ? Math.floor(Number(_pl.z)) : _p.getInt("sb_core_z");
  _p.putInt("sb_decoy_x", _dx);
  _p.putInt("sb_decoy_y", _dy);
  _p.putInt("sb_decoy_z", _dz);
  _p.putInt("sb_decoy_until", _now + 400);
  _p.putInt("sb_decoy_cd_tick", _now + 1200);
  let _uses = _p.getInt("sb_decoy_uses") + 1;
  _p.putInt("sb_decoy_uses", _uses);

  _srv.runCommandSilent("particle minecraft:note " + (_dx + 0.5) + " " + (_dy + 1.5) + " " + (_dz + 0.5) + " 1.2 0.8 1.2 0.2 16");
  _srv.runCommandSilent("playsound minecraft:block.bell.use master @a " + _dx + " " + _dy + " " + _dz + " 1.1 1.2");
  _srv.tell("§b§l[聲學誘餌信標啟動 #" + _uses + "] §f在 (§e" + _dx + ", " + _dz + "§f) 發射 20 秒低頻聲波吸引方圓 32m 敵軍聚集！");
  return { ok: true, until: _now + 400, uses: _uses, cost: _chg.paid };
}

function _sb_tickAcousticDecoy(_srv, _lvl, _p, _now) {
  if (!_srv || !_lvl || !_p) return 0;
  if (_p.getBoolean("sb_paused") || _p.getBoolean("sb_victory")) return 0;
  let _until = _p.getInt("sb_decoy_until");
  if (_until <= _now) return 0;

  let _dx = _p.getInt("sb_decoy_x") + 0.5;
  let _dy = _p.getInt("sb_decoy_y") + 1.0;
  let _dz = _p.getInt("sb_decoy_z") + 0.5;
  let _AABB = _sb_v53Cls("net.minecraft.world.phys.AABB");
  let _MobEffects = _sb_v53Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v53Cls("net.minecraft.world.effect.MobEffectInstance");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_dx - 32, _dy - 10, _dz - 32, _dx + 32, _dy + 16, _dz + 32));
  let _pulled = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    let _vx = _dx - Number(_e.x);
    let _vz = _dz - Number(_e.z);
    let _dist = Math.hypot(_vx, _vz);
    if (_dist > 2.5) {
      try {
        _e.push((_vx / _dist) * 0.45, 0.05, (_vz / _dist) * 0.45);
        _e.addEffect(new _MobEffInst(_MobEffects.GLOWING, 60, 0, false, false));
        _pulled++;
      } catch (_eDcP) {}
    }
  }
  _srv.runCommandSilent("particle minecraft:note " + _dx.toFixed(1) + " " + (_dy + 0.5).toFixed(1) + " " + _dz.toFixed(1) + " 1.0 0.5 1.0 0.2 8");
  return _pulled;
}

// 2. Power Plant Emergency Surge
function _sb_cmdGridSurge(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_gridsurge_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[電網緊急併聯] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 50;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "電網緊急併聯");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  _p.putInt("sb_power_blackout_until", 0);
  let _curBak = _p.getInt("sb_battery_backup_until");
  let _bakUntil = Math.max(_curBak, _now + 1200);
  _p.putInt("sb_battery_backup_until", _bakUntil);
  let _newPhp = Math.min(100, Math.max(0, _p.getInt("sb_power_hp")) + 25);
  _p.putInt("sb_power_hp", _newPhp);

  _p.putInt("sb_gridsurge_cd_tick", _now + 2400);
  let _uses = _p.getInt("sb_gridsurge_uses") + 1;
  _p.putInt("sb_gridsurge_uses", _uses);

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + _cx + " " + _cy + " " + _cz + " 1.1 1.35");
  _srv.tell("§e§l[電網緊急併聯啟動 #" + _uses + "] §f已立即解除停電、啟動 60 秒備用電池並搶修發電廠耐久至 §a" + _newPhp + "%§f！");
  return { ok: true, backupUntil: _bakUntil, powerHp: _newPhp, uses: _uses, cost: _chg.paid };
}

// 3. Tactical Armor Plate Surge
function _sb_cmdArmorDrop(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_armordrop_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[戰術裝甲板空投] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 40;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "戰術裝甲板空投");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _MobEffects = _sb_v53Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v53Cls("net.minecraft.world.effect.MobEffectInstance");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  let _recips = 0;

  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      _tp.addEffect(new _MobEffInst(_MobEffects.ABSORPTION, 600, 1, false, true));
      _tp.addEffect(new _MobEffInst(_MobEffects.DAMAGE_RESISTANCE, 600, 0, false, true));
      _tp.addEffect(new _MobEffInst(_MobEffects.FIRE_RESISTANCE, 600, 0, false, true));
      _recips++;
    } catch (_eArEff) {}
  }

  _p.putInt("sb_armordrop_cd_tick", _now + 1800);
  let _uses = _p.getInt("sb_armordrop_uses") + 1;
  _p.putInt("sb_armordrop_uses", _uses);
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:item.armor.equip_netherite master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.15");
  _srv.tell("§b§l[戰術裝甲板空投 #" + _uses + "] §f為 §b" + _recips + " 名§f隊員部署 30 秒 傷害吸收 II＋抗性＋抗火防護！");
  return { ok: true, recipients: _recips, uses: _uses, cost: _chg.paid };
}

// 4. Perimeter Readiness Audit
function _sb_cmdAudit(_srv, _lvl, _p, _pl) {
  let _now = Number(_srv.tickCount);
  let _cHp = Math.max(0, _p.getInt("sb_core_hp"));
  let _cMax = Math.max(1, _p.getInt("sb_core_max_hp"));
  let _corePts = Math.round((_cHp / _cMax) * 35);

  let _glv = Math.max(1, _p.getInt("sb_gate_lv"));
  let _gMax = (typeof _sb_getGateMaxHp === "function") ? _sb_getGateMaxHp(_glv) : 120;
  let _dirs = ["north", "south", "east", "west"];
  let _gSum = 0;
  for (let _di = 0; _di < _dirs.length; _di++) {
    let _hk = "sb_gate_hp_" + _dirs[_di];
    _gSum += _p.contains(_hk) ? Math.max(0, _p.getInt(_hk)) : _gMax;
  }
  let _gatePts = Math.round((_gSum / Math.max(1, _gMax * 4)) * 25);
  let _mffsPts = _p.getBoolean("sb_mffs_shield_built") ? 15 : 0;
  let _gridPts = (_p.getInt("sb_power_blackout_until") <= _now) ? 15 : 0;
  let _synPts = Math.min(10, _p.getInt("sb_synergy_tier") * 3);

  let _score = Math.max(0, Math.min(100, _corePts + _gatePts + _mffsPts + _gridPts + _synPts));
  _p.putInt("sb_audit_score", _score);
  let _checks = _p.getInt("sb_audit_checks") + 1;
  _p.putInt("sb_audit_checks", _checks);

  _sb_replyTarget(
    _pl || _srv,
    "§a[防線戰備稽核 #" +
      _checks +
      "] §f戰備總評分：§e" +
      _score +
      "/100 §7(核心" +
      _corePts +
      " + 四門" +
      _gatePts +
      " + MFFS" +
      _mffsPts +
      " + 電網" +
      _gridPts +
      " + 協同" +
      _synPts +
      ")"
  );
  return { ok: true, score: _score, checks: _checks };
}
