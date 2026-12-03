// Priority: 1
// Starfall Bastion v0.54.0 Systems:
// 1. Citadel Siege Orbital Salvo (/bastion salvo [force])
// 2. Emergency Field Vehicle Airlift (/bastion airlift [force])
// 3. Night Illumination Flare Grid (/bastion illum [force])
// 4. Bastion Command Hub Index (/bastion hub)

var _SB_V54_CLS = {};
function _sb_v54Cls(_n) {
  if (!_SB_V54_CLS[_n]) _SB_V54_CLS[_n] = _sb_cls(_n);
  return _SB_V54_CLS[_n];
}

// 1. Citadel Siege Orbital Salvo
function _sb_cmdSalvo(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_salvo_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[軌道齊射支援] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 120;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "軌道齊射支援");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _tx = _pl ? Number(_pl.x) : (_p.getInt("sb_core_x") + 0.5);
  let _ty = _pl ? Number(_pl.y) : (_p.getInt("sb_core_y") + 1.0);
  let _tz = _pl ? Number(_pl.z) : (_p.getInt("sb_core_z") + 0.5);
  if (_p.getBoolean("sb_citadel_alive")) {
    let _cxC = _p.getInt("sb_citadel_x");
    let _czC = _p.getInt("sb_citadel_z");
    if (_lvl.hasChunk(_cxC >> 4, _czC >> 4)) {
      _tx = _cxC + 0.5;
      _ty = _p.getInt("sb_citadel_y") + 2.0;
      _tz = _czC + 0.5;
    }
  }

  let _AABB = _sb_v54Cls("net.minecraft.world.phys.AABB");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_tx - 48, _ty - 16, _tz - 48, _tx + 48, _ty + 32, _tz + 48));
  let _hits = 0;

  for (let _i = 0; _i < _ents.size() && _hits < 12; _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    try {
      _e.attack(_lvl.damageSources().magic(), 18.0);
      _srv.runCommandSilent(
        "particle minecraft:flame " +
          Number(_e.x).toFixed(1) +
          " " +
          (Number(_e.y) + 1.0).toFixed(1) +
          " " +
          Number(_e.z).toFixed(1) +
          " 0.6 1.0 0.6 0.08 12"
      );
      _hits++;
    } catch (_eSvAtk) {}
  }

  _srv.runCommandSilent("particle minecraft:end_rod " + _tx.toFixed(1) + " " + (_ty + 4.0).toFixed(1) + " " + _tz.toFixed(1) + " 3.0 4.0 3.0 0.04 40");
  _srv.runCommandSilent("playsound minecraft:entity.generic.explode master @a " + Math.floor(_tx) + " " + Math.floor(_ty) + " " + Math.floor(_tz) + " 1.2 0.85");

  _p.putInt("sb_salvo_cd_tick", _now + 4800);
  let _uses = _p.getInt("sb_salvo_uses") + 1;
  _p.putInt("sb_salvo_uses", _uses);
  _p.putInt("sb_salvo_hits", _p.getInt("sb_salvo_hits") + _hits);
  _srv.tell("§6§l[主堡圍城軌道齊射 #" + _uses + "] §f軌道重力砲覆蓋打擊命中 §c" + _hits + " 名§f敵軍（零方塊破壞）！");
  return { ok: true, hits: _hits, uses: _uses, cost: _chg.paid };
}

// 2. Emergency Field Vehicle Airlift
function _sb_cmdAirlift(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_airlift_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[載具緊急空運] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 45;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "載具緊急空運");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _ox = _pl ? Number(_pl.x) : _cx;
  let _oy = _pl ? Number(_pl.y) : _cy;
  let _oz = _pl ? Number(_pl.z) : _cz;
  let _AABB = _sb_v54Cls("net.minecraft.world.phys.AABB");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_ox - 160, _oy - 32, _oz - 160, _ox + 160, _oy + 64, _oz + 160));
  let _lifted = 0;

  for (let _i = 0; _i < _ents.size() && _lifted < 2; _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (String(_e.type || "").indexOf("superbwarfare:") !== 0) continue;
    try {
      _e.setPosition(_cx + 12.5 + _lifted * 4, _cy + 2.0, _cz + 12.5);
      let _mxH = Number(_e.maxHealth || 0);
      if (_mxH > 0 && typeof _e.setHealth === "function") _e.setHealth(_mxH);
      _lifted++;
    } catch (_eAlV) {}
  }

  _p.putInt("sb_airlift_cd_tick", _now + 1800);
  let _uses = _p.getInt("sb_airlift_uses") + 1;
  _p.putInt("sb_airlift_uses", _uses);
  _p.putInt("sb_airlift_vehicles", _p.getInt("sb_airlift_vehicles") + _lifted);
  _srv.runCommandSilent("playsound minecraft:entity.firework_rocket.launch master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.2");
  _srv.tell("§b§l[載具緊急空運回收 #" + _uses + "] §f已吊掛回收並滿修 §e" + _lifted + " 輛§f前線載具至基地停機坪！");
  return { ok: true, lifted: _lifted, uses: _uses, cost: _chg.paid };
}

// 3. Night Illumination Flare Grid
function _sb_cmdIllum(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_illum_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[夜間照明彈矩陣] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 20;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "夜間照明彈矩陣");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _MobEffects = _sb_v54Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v54Cls("net.minecraft.world.effect.MobEffectInstance");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  for (let _ti = 0; _ti < _targets.length; _ti++) {
    try {
      _targets[_ti].addEffect(new _MobEffInst(_MobEffects.NIGHT_VISION, 1200, 0, false, false));
    } catch (_eNv) {}
  }

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v54Cls("net.minecraft.world.phys.AABB");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 96, _cy - 24, _cz - 96, _cx + 96, _cy + 48, _cz + 96));
  let _lit = 0;
  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    try {
      _e.addEffect(new _MobEffInst(_MobEffects.GLOWING, 400, 0, false, false));
      _lit++;
    } catch (_eIlG) {}
  }

  _srv.runCommandSilent("particle minecraft:end_rod " + (_cx + 0.5) + " " + (_cy + 14.0) + " " + (_cz + 0.5) + " 8.0 2.0 8.0 0.02 36");
  _p.putInt("sb_illum_cd_tick", _now + 1200);
  let _uses = _p.getInt("sb_illum_uses") + 1;
  _p.putInt("sb_illum_uses", _uses);
  _srv.tell("§e§l[夜間照明彈矩陣 #" + _uses + "] §f全隊獲得 60 秒夜視，高光照明防線 96m 內 §c" + _lit + " 名§f敵軍！");
  return { ok: true, litHostiles: _lit, uses: _uses, cost: _chg.paid };
}

// 4. Bastion Command Hub Index
function _sb_cmdHub(_srv, _lvl, _p, _pl) {
  let _views = _p.getInt("sb_hub_views") + 1;
  _p.putInt("sb_hub_views", _views);
  let _msg =
    "§6§l[Bastion 指令中樞索引 #" +
    _views +
    "]\n" +
    "§c戰術火力§7：/bastion barrage | salvo | flare <rally|strike> | aa_grid sweep | decoy\n" +
    "§b防線防護§7：/bastion overdrive | aegis | bunker_drop | armor_drop | minefield_rearm | grid_surge\n" +
    "§a後勤補給§7：/bastion shuttle | comeback | dividend | convoy | ammo_drop | medevac | airlift\n" +
    "§e偵察總覽§7：/bastion radar | illum | threat | audit | logistics | digest | hvt";
  _sb_replyTarget(_pl || _srv, _msg);
  return { ok: true, views: _views };
}
