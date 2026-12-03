// Priority: 1
// Starfall Bastion v0.47.0 Systems:
// 1. CelesTech Autonomous Patrol Wing (/bastion drone <status|guard|patrol|hunter>)
// 2. One-Click Turret Ammo & Power Resupply (/bastion turret resupply [force])
// 3. Tactical Flare Beacon (/bastion flare <rally|strike> [force])
// 4. Outpost Supply Line Synergy (/bastion synergy)

var _SB_V47_CLS = {};
function _sb_v47Cls(_n) {
  if (!_SB_V47_CLS[_n]) _SB_V47_CLS[_n] = _sb_cls(_n);
  return _SB_V47_CLS[_n];
}

function _sb_chargeV47Coins(_srv, _pl, _cost, _force, _label) {
  if (_force || !_pl || _cost <= 0) return { ok: true, paid: 0 };
  try {
    let _VE = _sb_v47Cls("com.starfall.bridge.StarfallVirtualEconomy");
    let _bal = Number(_VE.getBalance(_pl));
    if (_bal < _cost) {
      _pl.tell("§c[" + _label + "] §f需要 §e" + _cost + " 銅幣§f（目前僅 §e" + _bal + " 銅幣§f）。");
      return { ok: false, balance: _bal };
    }
    _VE.deductBalance(_pl, _cost);
    try { _VE.sendHudSync(_pl); } catch (_eV47Hud) {}
    return { ok: true, paid: _cost };
  } catch (_eV47Coin) {
    return { ok: false, error: String(_eV47Coin) };
  }
}

// 1. CelesTech Autonomous Patrol Wing
function _sb_cmdDrone(_srv, _lvl, _p, _pl, _stance) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _st = String(_stance || "status").trim().toLowerCase();
  if (_st === "guard" || _st === "patrol" || _st === "hunter") {
    _p.putString("sb_drone_stance", _st);
    let _orders = _p.getInt("sb_drone_orders") + 1;
    _p.putInt("sb_drone_orders", _orders);
    let _zh = ({ guard: "核心護衛（抗性提升）", patrol: "防線巡邏（機動加速）", hunter: "主動獵殺（力量＋加速）" })[_st];
    _sb_replyTarget(_pl || _srv, "§b§l[無人機編隊切換] §fCelesTech 巡邏翼已切換至「§e" + _zh + "§f」（指令 #" + _orders + "）！");
    return { ok: true, stance: _st, orders: _orders };
  }
  let _cur = String(_p.getString("sb_drone_stance") || "guard");
  let _cnt = _p.getInt("sb_drone_orders");
  _sb_replyTarget(_pl || _srv, "§b[無人機巡邏編隊] §f當前模式：§e" + _cur + " §7| §f累計指令數：§b" + _cnt + " §7（切換：/bastion drone <guard|patrol|hunter>）");
  return { ok: true, stance: _cur, orders: _cnt };
}

function _sb_tickDroneWing(_srv, _lvl, _p, _now) {
  if (!_srv || !_lvl || !_p) return 0;
  if (_p.getBoolean("sb_paused") || _p.getBoolean("sb_victory")) return 0;
  let _stance = String(_p.getString("sb_drone_stance") || "guard");
  if (_stance !== "guard" && _stance !== "patrol" && _stance !== "hunter") _stance = "guard";
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v47Cls("net.minecraft.world.phys.AABB");
  let _MobEffects = _sb_v47Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v47Cls("net.minecraft.world.effect.MobEffectInstance");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 110, _cy - 24, _cz - 110, _cx + 110, _cy + 48, _cz + 110));
  let _buffed = 0;
  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive() || !_e.tags || !_e.tags.contains("sb_ct_drone")) continue;
    try {
      if (_stance === "guard") {
        _e.addEffect(new _MobEffInst(_MobEffects.DAMAGE_RESISTANCE, 80, 0, false, false));
      } else if (_stance === "patrol") {
        _e.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 80, 0, false, false));
      } else {
        _e.addEffect(new _MobEffInst(_MobEffects.DAMAGE_BOOST, 80, 0, false, false));
        _e.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 80, 0, false, false));
      }
      _buffed++;
    } catch (_eDrB) {}
  }
  return _buffed;
}

// 2. One-Click Turret Ammo & Power Resupply
function _sb_cmdTurretResupply(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_turret_resupply_cd");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[砲塔緊急補給] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 35;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "砲塔緊急補給");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v47Cls("net.minecraft.world.phys.AABB");
  let _Bridge = _sb_v47Cls("com.starfall.bridge.StarfallStructurizeBridge");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 140, _cy - 24, _cz - 140, _cx + 140, _cy + 48, _cz + 140));
  let _resupplied = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive() || !_Bridge.isPlayerTurret(_e)) continue;
    try {
      let _maxH = Number(_e.maxHealth || 0);
      if (_maxH > 0 && typeof _e.setHealth === "function") {
        _e.setHealth(_maxH);
      }
    } catch (_eTh) {}
    try {
      let _aimLv = Math.max(0, Number(_Bridge.getEntityInt(_e, "sb_tur_aim_lv") || 0));
      let _rofLv = Math.max(0, Number(_Bridge.getEntityInt(_e, "sb_tur_rof_lv") || 0));
      _Bridge.setEntityBool(_e, "sb_tur_standby", false);
      _Bridge.applyTurretUpgrades(_e, _aimLv, _rofLv, 4000, false, false);
      _resupplied++;
    } catch (_eTu) {}
  }

  _p.putInt("sb_turret_resupply_cd", _now + 1200);
  _p.putInt("sb_turret_resupplies", _p.getInt("sb_turret_resupplies") + 1);
  _srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _cx + " " + _cy + " " + _cz + " 0.9 1.35");
  _srv.tell("§6§l[砲塔緊急補給] §f已完成 §b" + _resupplied + " 座§f防禦砲塔電力滿充、戰地搶修與解除待機！（消耗 §e" + _chg.paid + " 銅幣§f）");
  return { ok: true, resuppliedCount: _resupplied, cost: _chg.paid };
}

// 3. Tactical Flare Beacon
function _sb_cmdFlare(_srv, _lvl, _p, _pl, _kind, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _k = String(_kind || "rally").trim().toLowerCase();
  if (_k !== "rally" && _k !== "strike") _k = "rally";

  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_flare_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[戰術信號彈] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = (_k === "strike") ? 75 : 40;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "戰術信號彈");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _fx = _pl ? Number(_pl.x) : (_p.getInt("sb_core_x") + 0.5);
  let _fy = _pl ? Number(_pl.y) : (_p.getInt("sb_core_y") + 1.0);
  let _fz = _pl ? Number(_pl.z) : (_p.getInt("sb_core_z") + 0.5);
  let _AABB = _sb_v47Cls("net.minecraft.world.phys.AABB");
  let _MobEffects = _sb_v47Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v47Cls("net.minecraft.world.effect.MobEffectInstance");
  let _r = (_k === "strike") ? 20 : 24;
  let _ents = _lvl.getEntitiesWithin(new _AABB(_fx - _r, _fy - 8, _fz - _r, _fx + _r, _fy + 16, _fz + _r));
  let _affected = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (_k === "rally") {
      let _isPl = (String(_e.type || "") === "minecraft:player" && !_e.isSpectator());
      if (_isPl || _sb_isFriendlyDefender(_e)) {
        try {
          if (typeof _e.heal === "function") _e.heal(6.0);
          _e.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 300, 0, false, true));
          _e.addEffect(new _MobEffInst(_MobEffects.DAMAGE_RESISTANCE, 300, 0, false, true));
          _e.addEffect(new _MobEffInst(_MobEffects.REGENERATION, 300, 0, false, true));
          _affected++;
        } catch (_eFlR) {}
      }
    } else {
      if (_sb_isHostileEnemy(_e) && !_sb_isFriendlyDefender(_e)) {
        try {
          _e.addEffect(new _MobEffInst(_MobEffects.GLOWING, 300, 0, false, false));
          _e.addEffect(new _MobEffInst(_MobEffects.WEAKNESS, 300, 0, false, true));
          _e.attack(_lvl.damageSources().magic(), 8.0);
          _affected++;
        } catch (_eFlS) {}
      }
    }
  }

  let _pName = (_k === "strike") ? "minecraft:flame" : "minecraft:happy_villager";
  _srv.runCommandSilent("particle " + _pName + " " + _fx.toFixed(1) + " " + (_fy + 2.0).toFixed(1) + " " + _fz.toFixed(1) + " 3.5 1.8 3.5 0.05 32");
  _srv.runCommandSilent("playsound minecraft:entity.firework_rocket.launch master @a " + Math.floor(_fx) + " " + Math.floor(_fy) + " " + Math.floor(_fz) + " 1.1 " + (_k === "strike" ? "0.9" : "1.2"));

  _p.putInt("sb_flare_cd_tick", _now + 2400);
  _p.putInt("sb_flare_uses", _p.getInt("sb_flare_uses") + 1);
  if (_k === "rally") {
    _srv.tell("§a§l[集結信號彈升空] §f方圓 24m 內 §b" + _affected + " 名§f友軍與玩家獲得治療、速度、抗性與再生增益！");
  } else {
    _srv.tell("§c§l[打擊信號彈鎖定] §f對範圍 20m 內 §e" + _affected + " 名§f敵軍施加高光標記、虛弱與震盪打擊！");
  }
  return { ok: true, kind: _k, affectedCount: _affected, cost: _chg.paid };
}

// 4. Outpost Supply Line Synergy
function _sb_computeOutpostSynergy(_p) {
  if (!_p || typeof _sb_buildWarfrontOutpostList !== "function") {
    return { owned: 0, tier: 0, dawnBonus: 0 };
  }
  let _ops = _sb_buildWarfrontOutpostList(_p);
  let _owned = 0;
  for (let _i = 0; _i < _ops.length; _i++) {
    if (String(_ops[_i].owner || "") === "friendly") _owned++;
  }
  let _tier = 0;
  let _dawnBonus = 0;
  if (_owned >= 5) {
    _tier = 3;
    _dawnBonus = 60;
  } else if (_owned >= 3) {
    _tier = 2;
    _dawnBonus = 35;
  } else if (_owned >= 1) {
    _tier = 1;
    _dawnBonus = 15;
  }
  _p.putInt("sb_synergy_owned", _owned);
  _p.putInt("sb_synergy_tier", _tier);
  return { owned: _owned, tier: _tier, dawnBonus: _dawnBonus };
}

function _sb_tickOutpostSynergy(_srv, _lvl, _p, _dayNum, _tod) {
  if (!_srv || !_lvl || !_p) return;
  let _syn = _sb_computeOutpostSynergy(_p);
  if (_syn.tier <= 0) return;

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _MobEffects = _sb_v47Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v47Cls("net.minecraft.world.effect.MobEffectInstance");
  let _VE = _sb_v47Cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _grantDawn = (!_p.getBoolean("sb_paused") && _dayNum >= 2 && _tod < 12000 && _p.getInt("sb_synergy_bonus_day") !== _dayNum);
  let _paidAny = false;

  for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
    let _pl = _srv.players.get(_pi);
    if (!_pl || _pl.isSpectator()) continue;
    let _dx = Number(_pl.x) - _cx;
    let _dy = Number(_pl.y) - _cy;
    let _dz = Number(_pl.z) - _cz;
    if ((_dx * _dx + _dy * _dy + _dz * _dz) <= (64 * 64)) {
      try {
        _pl.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 80, 0, false, false));
        if (_syn.tier >= 2) _pl.addEffect(new _MobEffInst(_MobEffects.DIG_SPEED, 80, 0, false, false));
        if (_syn.tier >= 3) _pl.addEffect(new _MobEffInst(_MobEffects.DAMAGE_RESISTANCE, 80, 0, false, false));
      } catch (_eSynEff) {}
    }
    if (_grantDawn && _syn.dawnBonus > 0) {
      try {
        _VE.addBalance(_pl, _syn.dawnBonus);
        try { _VE.sendHudSync(_pl); } catch (_eSynHud) {}
        _paidAny = true;
      } catch (_eSynCoin) {}
    }
  }

  if (_grantDawn) {
    _p.putInt("sb_synergy_bonus_day", _dayNum);
    if (_paidAny) {
      _srv.tell("§a§l[前哨補給線協同 Tier " + _syn.tier + "] §f控制 §b" + _syn.owned + " 座§f友軍前哨！全隊獲發黎明後勤紅利 §e+" + _syn.dawnBonus + " 銅幣§f！");
    }
  }
}

function _sb_cmdSynergy(_srv, _lvl, _p, _pl) {
  let _syn = _sb_computeOutpostSynergy(_p);
  let _buffTxt = _syn.tier === 0 ? "無" : (_syn.tier === 1 ? "速度 I" : (_syn.tier === 2 ? "速度 I＋急迫 I" : "速度 I＋急迫 I＋抗性 I"));
  _sb_replyTarget(_pl || _srv, "§a[前哨補給線協同] §f控制友軍前哨：§b" + _syn.owned + " 座 §7| §f協同階級：§eTier " + _syn.tier + "/3 §7| §f基地光環：§b" + _buffTxt + " §7| §f黎明紅利：§e+" + _syn.dawnBonus + " 銅幣");
  return _syn;
}
