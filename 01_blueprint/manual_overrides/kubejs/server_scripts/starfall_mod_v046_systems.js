// Priority: 1
// Starfall Bastion v0.46.0 Systems:
// 1. Killstreak Momentum & Tactical Surge (12s window, 10/25/50 milestones)
// 2. Dynamic High-Value Target (HVT) Bounty & /bastion hvt
// 3. Emergency Perimeter Overdrive (/bastion overdrive)
// 4. Dawn Zero-Breach Defense Bonus

var _SB_V46_CLS = {};
function _sb_v46Cls(_n) {
  if (!_SB_V46_CLS[_n]) _SB_V46_CLS[_n] = _sb_cls(_n);
  return _SB_V46_CLS[_n];
}

function _sb_v46PlayerKey(_player) {
  return String(_player.uuid || "").replace(/-/g, "");
}

function _sb_onV046PlayerDeath(_srv, _player) {
  if (!_srv || !_player || !_srv.persistentData) return;
  let _uk = _sb_v46PlayerKey(_player);
  if (!_uk) return;
  _srv.persistentData.putInt("sb_ks_count_" + _uk, 0);
  _srv.persistentData.putInt("sb_ks_last_" + _uk, 0);
}

function _sb_onV046HostileDeath(_srv, _lvl, _p, _ent, _killer) {
  if (!_srv || !_p || !_ent) return;

  // 1. HVT Bounty Claim
  if (_ent.tags && _ent.tags.contains("sb_hvt_target")) {
    _p.putBoolean("sb_hvt_active", false);
    _p.putBoolean("sb_hvt_claimed", true);
    let _hk = _p.getInt("sb_hvt_kills") + 1;
    _p.putInt("sb_hvt_kills", _hk);

    let _bounty = 80;
    try {
      let _VE = _sb_v46Cls("com.starfall.bridge.StarfallVirtualEconomy");
      let _paid = false;
      if (_killer && String(_killer.type || "") === "minecraft:player") {
        _VE.addBalance(_killer, _bounty);
        _VE.sendHudSync(_killer, _srv);
        _paid = true;
      } else if (_srv.players && _srv.players.size() > 0) {
        for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
          let _pl = _srv.players.get(_pi);
          if (_pl && !_pl.isSpectator()) {
            _VE.addBalance(_pl, _bounty);
            _VE.sendHudSync(_pl, _srv);
            _paid = true;
          }
        }
      }
      if (!_paid && _killer) {
        _VE.addBalance(_killer, _bounty);
      }
    } catch (_eHvtEcon) {}

    _srv.runCommandSilent(
      "playsound minecraft:entity.player.levelup master @a " +
        Math.floor(_ent.x) + " " + Math.floor(_ent.y) + " " + Math.floor(_ent.z) + " 1.0 1.25"
    );
    _srv.tell("§6§l[HVT 懸賞達成] §f高價值目標已擊破！獲得 §e" + _bounty + " 銅幣§f 懸賞金（累計擊破 §b" + _hk + " 名§f）！");
  }

  // 2. Killstreak Momentum & Tactical Surge (Player kills within 240 ticks = 12s)
  if (_killer && String(_killer.type || "") === "minecraft:player") {
    let _uk = _sb_v46PlayerKey(_killer);
    if (!_uk) return;
    let _now = Number(_srv.tickCount);
    let _lastT = _p.getInt("sb_ks_last_" + _uk);
    let _prevC = _p.getInt("sb_ks_count_" + _uk);
    let _newC = (_lastT > 0 && (_now - _lastT) <= 240) ? (_prevC + 1) : 1;
    _p.putInt("sb_ks_count_" + _uk, _newC);
    _p.putInt("sb_ks_last_" + _uk, _now);

    if (_newC > _p.getInt("sb_ks_peak")) {
      _p.putInt("sb_ks_peak", _newC);
    }

    if (_newC === 10 || _newC === 25 || _newC === 50) {
      let _MobEffects = _sb_v46Cls("net.minecraft.world.effect.MobEffects");
      let _MobEffInst = _sb_v46Cls("net.minecraft.world.effect.MobEffectInstance");
      let _VEKs = _sb_v46Cls("com.starfall.bridge.StarfallVirtualEconomy");
      let _bonus = 15;
      try {
        if (_newC === 10) {
          _killer.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 200, 0, false, true));
        } else if (_newC === 25) {
          _bonus = 40;
          _killer.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 260, 0, false, true));
          _killer.addEffect(new _MobEffInst(_MobEffects.DIG_SPEED, 260, 0, false, true));
          _killer.addEffect(new _MobEffInst(_MobEffects.REGENERATION, 160, 0, false, true));
        } else {
          _bonus = 100;
          _killer.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 360, 1, false, true));
          _killer.addEffect(new _MobEffInst(_MobEffects.DIG_SPEED, 360, 1, false, true));
          _killer.addEffect(new _MobEffInst(_MobEffects.ABSORPTION, 360, 0, false, true));
          _srv.tell("§e§l[戰術連殺狂潮] §b" + String(_killer.scoreboardName) + " §f達成 §c50 連殺§f！全隊士氣大振！");
        }
        _VEKs.addBalance(_killer, _bonus);
        _VEKs.sendHudSync(_killer, _srv);
      } catch (_eKsFx) {}
      _killer.tell("§a§l[連殺激勵 " + _newC + "x] §f獲得戰術增益與 §e+" + _bonus + " 銅幣§f！");
      _srv.runCommandSilent(
        "playsound minecraft:entity.experience_orb.pickup player " +
          String(_killer.scoreboardName) + " " +
          Math.floor(_killer.x) + " " + Math.floor(_killer.y) + " " + Math.floor(_killer.z) + " 0.9 1.2"
      );
    }
  }
}

function _sb_markEntityAsHvt(_srv, _p, _ent, _dayNum) {
  if (!_srv || !_p || !_ent) return false;
  try {
    let _Comp = _sb_v46Cls("net.minecraft.network.chat.Component");
    let _MobEffects = _sb_v46Cls("net.minecraft.world.effect.MobEffects");
    let _MobEffInst = _sb_v46Cls("net.minecraft.world.effect.MobEffectInstance");
    _ent.addTag("sb_hvt_target");
    _ent.setCustomName(_Comp.literal("§c§l[通緝 HVT] 敵軍高價值目標"));
    _ent.setCustomNameVisible(true);
    if (typeof _ent.setPersistenceRequired === "function") _ent.setPersistenceRequired();
    _ent.addEffect(new _MobEffInst(_MobEffects.GLOWING, 3600, 0, false, false));
    _ent.addEffect(new _MobEffInst(_MobEffects.DAMAGE_BOOST, 3600, 0, false, false));
  } catch (_eMark) {
    return false;
  }
  let _hx = Math.floor(_ent.x);
  let _hz = Math.floor(_ent.z);
  _p.putBoolean("sb_hvt_active", true);
  _p.putBoolean("sb_hvt_claimed", false);
  _p.putInt("sb_hvt_day", _dayNum);
  _p.putString("sb_hvt_uuid", String(_ent.uuid || ""));
  _p.putInt("sb_hvt_x", _hx);
  _p.putInt("sb_hvt_z", _hz);
  _srv.tell("§c§l[高價值目標出現] §f偵測到 §e[通緝 HVT]§f 出現在 (§b" + _hx + ", " + _hz + "§f)，擊殺懸賞 §e80 銅幣§f！");
  return true;
}

function _sb_spawnOrMarkHvt(_srv, _lvl, _p, _forceSpawn, _dayNum) {
  if (!_srv || !_lvl || !_p) return false;
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v46Cls("net.minecraft.world.phys.AABB");
  let _box = new _AABB(_cx - 96, _cy - 24, _cz - 96, _cx + 96, _cy + 48, _cz + 96);
  let _ents = _lvl.getEntitiesWithin(_box);
  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    if (_e.tags && (_e.tags.contains("sb_apex_boss") || _e.tags.contains("sb_citadel_boss") || _e.tags.contains("sb_hvt_target"))) {
      continue;
    }
    return _sb_markEntityAsHvt(_srv, _p, _e, _dayNum);
  }
  if (_forceSpawn) {
    let _sx = _cx + 22;
    let _sz = _cz + 22;
    let _sy = _sb_findSurfaceY(_lvl, _sx, _sz, _cy + 12);
    let _mob = _lvl.createEntity("minecraft:zombie");
    if (_mob) {
      _mob.setPosition(_sx + 0.5, _sy + 1.0, _sz + 0.5);
      _mob.addTag("sb_hvt_target");
      _mob.spawn();
      return _sb_markEntityAsHvt(_srv, _p, _mob, _dayNum);
    }
  }
  return false;
}

function _sb_tickHvtBounty(_srv, _lvl, _p, _dayNum, _isNight) {
  if (!_srv || !_lvl || !_p) return;
  if (!_isNight || _dayNum < 2 || !_p.getBoolean("sb_started") || _p.getBoolean("sb_victory")) return;
  if (_p.getInt("sb_hvt_day") === _dayNum) return;
  _sb_spawnOrMarkHvt(_srv, _lvl, _p, false, _dayNum);
}

function _sb_cmdHvt(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return;
  let _dayNum = Math.floor(Number(_lvl.dayTime()) / 24000) + 1;
  if (_sub === "spawn") {
    let _ok = _sb_spawnOrMarkHvt(_srv, _lvl, _p, true, _dayNum);
    _sb_replyTarget(_pl || _srv, _ok ? "§a[HVT] §f已標記／生成高價值目標！" : "§c[HVT] §f無法生成 HVT。");
    return;
  }
  let _act = _p.getBoolean("sb_hvt_active");
  let _kills = _p.getInt("sb_hvt_kills");
  if (_act) {
    _sb_replyTarget(
      _pl || _srv,
      "§c[通緝 HVT] §f活躍中｜座標 §e(" + _p.getInt("sb_hvt_x") + ", " + _p.getInt("sb_hvt_z") + ")§f｜累計擊破：" + _kills
    );
  } else {
    _sb_replyTarget(_pl || _srv, "§7[通緝 HVT] §f目前無活躍目標（Day 2+ 夜晚自動標記）｜累計擊破：" + _kills);
  }
}

function _sb_cmdOverdrive(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cdTick = _p.getInt("sb_overdrive_cd_tick");
  if (!_force && _cdTick > _now) {
    let _remS = Math.ceil((_cdTick - _now) / 20);
    if (_pl) _pl.tell("§c[防線緊急超頻] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 60;
  if (_pl && !_force) {
    try {
      let _VE = _sb_v46Cls("com.starfall.bridge.StarfallVirtualEconomy");
      let _bal = Number(_VE.getBalance(_pl));
      if (_bal < _cost) {
        _pl.tell("§c[防線緊急超頻] §f需要 §e" + _cost + " 銅幣§f（目前僅 §e" + _bal + " 銅幣§f）。");
        return { ok: false, reason: "insufficient_coins", balance: _bal };
      }
      _VE.deductBalance(_pl, _cost);
      _VE.sendHudSync(_pl, _srv);
    } catch (_eOdEcon) {}
  }

  let _wlv = _p.getInt("sb_wall_lv");
  let _glv = Math.max(1, _p.getInt("sb_gate_lv"));
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _healedTotal = 0;
  let _pushedCount = 0;

  if (_wlv > 0) {
    let _maxHp = _sb_getGateMaxHp(_glv);
    let _healAmt = Math.max(10, Math.round(_maxHp * 0.25));
    let _dirs = ["north", "south", "east", "west"];
    for (let _di = 0; _di < _dirs.length; _di++) {
      let _hk = "sb_gate_hp_" + _dirs[_di];
      let _cur = _p.contains(_hk) ? _p.getInt(_hk) : _maxHp;
      if (_cur > 0 && _cur < _maxHp) {
        let _nxt = Math.min(_maxHp, _cur + _healAmt);
        _healedTotal += (_nxt - _cur);
        _p.putInt(_hk, _nxt);
      }
    }
    _sb_syncAllGateHolograms(_srv, _lvl, _p);

    let _AABB = _sb_v46Cls("net.minecraft.world.phys.AABB");
    let _specs = _sb_getGateSpecs(_cx, _cy, _cz, _wlv);
    for (let _si = 0; _si < _specs.length; _si++) {
      let _sp = _specs[_si];
      let _box = new _AABB(_sp.gx - 10, _cy - 4, _sp.gz - 10, _sp.gx + 10, _cy + 8, _sp.gz + 10);
      let _ents = _lvl.getEntitiesWithin(_box);
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e || !_e.isAlive() || !_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
        let _dx = Number(_e.x) - _cx;
        let _dz = Number(_e.z) - _cz;
        let _len = Math.max(0.5, Math.hypot(_dx, _dz));
        try {
          _e.push((_dx / _len) * 1.4, 0.35, (_dz / _len) * 1.4);
          _pushedCount++;
        } catch (_ePush) {}
      }
      _srv.runCommandSilent(
        "particle minecraft:electric_spark " + (_sp.gx + 0.5) + " " + (_cy + 1.5) + " " + (_sp.gz + 0.5) + " 1.4 0.8 1.4 0.08 18"
      );
    }
  }

  _p.putInt("sb_overdrive_cd_tick", _now + 6000);
  _p.putInt("sb_overdrive_until", _now + 900);
  _p.putInt("sb_overdrive_uses", _p.getInt("sb_overdrive_uses") + 1);
  _srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _cx + " " + _cy + " " + _cz + " 1.1 1.3");
  _srv.tell("§b§l[防線緊急超頻啟動] §f45 秒全防線超頻！四門緊急搶修 §a+" + _healedTotal + " HP§f、電磁衝擊震退 §e" + _pushedCount + " 隻§f貼門敵軍！");
  return { ok: true, healedTotal: _healedTotal, pushedCount: _pushedCount, until: _now + 900 };
}

function _sb_tickOverdrive(_srv, _lvl, _p, _now) {
  if (!_srv || !_lvl || !_p) return;
  let _until = _p.getInt("sb_overdrive_until");
  if (_until <= _now) return;
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _r = Math.max(24, _sb_getWallRadius(_p.getInt("sb_wall_lv")) + 18);
  let _AABB = _sb_v46Cls("net.minecraft.world.phys.AABB");
  let _MobEffects = _sb_v46Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v46Cls("net.minecraft.world.effect.MobEffectInstance");
  let _box = new _AABB(_cx - _r, _cy - 10, _cz - _r, _cx + _r, _cy + 24, _cz + _r);
  let _ents = _lvl.getEntitiesWithin(_box);
  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive() || !_sb_isFriendlyDefender(_e)) continue;
    try {
      _e.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 60, 0, false, false));
      _e.addEffect(new _MobEffInst(_MobEffects.DAMAGE_BOOST, 60, 0, false, false));
    } catch (_eBuff) {}
  }
}

function _sb_onV046CoreDamaged(_p) {
  if (_p) _p.putBoolean("sb_night_core_damaged", true);
}

function _sb_onV046GateBreached(_p) {
  if (_p) _p.putBoolean("sb_night_gate_breached", true);
}

function _sb_tickDawnDefenseBonus(_srv, _lvl, _p, _dayNum, _tod, _isNight) {
  if (!_srv || !_lvl || !_p) return;
  if (_isNight) {
    if (_p.getInt("sb_night_bonus_day") !== _dayNum) {
      _p.putInt("sb_night_bonus_day", _dayNum);
      _p.putBoolean("sb_night_core_damaged", false);
      _p.putBoolean("sb_night_gate_breached", false);
    }
    return;
  }

  if (_tod >= 12000) return;
  let _lastBudgetDay = _p.getInt("sb_night_budget_day");
  if (_lastBudgetDay <= 0 || _lastBudgetDay >= _dayNum) return;
  if (_p.getInt("sb_dawn_bonus_day") === _dayNum) return;
  if (_p.getInt("sb_night_spawned") <= 0) return;

  _p.putInt("sb_dawn_bonus_day", _dayNum);
  if (_p.getBoolean("sb_night_core_damaged") || _p.getBoolean("sb_night_gate_breached")) {
    return;
  }

  let _bonus = 50;
  try {
    let _VE = _sb_v46Cls("com.starfall.bridge.StarfallVirtualEconomy");
    if (_srv.players) {
      for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
        let _pl = _srv.players.get(_pi);
        if (_pl && !_pl.isSpectator()) {
          _VE.addBalance(_pl, _bonus);
          _VE.sendHudSync(_pl, _srv);
        }
      }
    }
  } catch (_eDawnEcon) {}

  let _wlv = _p.getInt("sb_wall_lv");
  if (_wlv > 0) {
    let _glv = Math.max(1, _p.getInt("sb_gate_lv"));
    let _maxHp = _sb_getGateMaxHp(_glv);
    let _heal = Math.max(5, Math.round(_maxHp * 0.15));
    let _dirs = ["north", "south", "east", "west"];
    for (let _di = 0; _di < _dirs.length; _di++) {
      let _hk = "sb_gate_hp_" + _dirs[_di];
      if (_p.contains(_hk)) {
        let _cur = _p.getInt(_hk);
        if (_cur > 0 && _cur < _maxHp) {
          _p.putInt(_hk, Math.min(_maxHp, _cur + _heal));
        }
      }
    }
    _sb_syncAllGateHolograms(_srv, _lvl, _p);
  }

  let _zbn = _p.getInt("sb_zero_breach_nights") + 1;
  _p.putInt("sb_zero_breach_nights", _zbn);
  _srv.tell("§a§l[黎明零失守獎勵] §f昨晚城門零攻破、核心零受損！全體獲得 §e" + _bonus + " 銅幣§f 暨城門微損整修（累計 §b" + _zbn + " 夜零失守§f）！");
}
