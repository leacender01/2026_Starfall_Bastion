// Priority: 1
// Starfall Bastion v0.48.0 Systems:
// 1. Endless Blood Moon & Citadel Overlord Overdrive (/bastion endless <status|enable|disable>)
// 2. Vehicle Emergency Eject Seat & Auto-Parachute (/bastion eject [force] + lethal auto-eject)
// 3. Tactical Precision Barrage (/bastion barrage [force])
// 4. Bastion Combat Digest & Commander Rank (/bastion digest)

var _SB_V48_CLS = {};
function _sb_v48Cls(_n) {
  if (!_SB_V48_CLS[_n]) _SB_V48_CLS[_n] = _sb_cls(_n);
  return _SB_V48_CLS[_n];
}

// 1. Endless Blood Moon & Citadel Overlord Overdrive
function _sb_cmdEndless(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _s = String(_sub || "status").trim().toLowerCase();
  if (_s === "enable") {
    _p.putBoolean("sb_endless_mode", true);
    _p.putBoolean("sb_bloodmoon_force", true);
    let _w = Math.max(1, _p.getInt("sb_endless_wave"));
    let _bw = Math.max(_w, _p.getInt("sb_endless_best_wave"));
    _p.putInt("sb_endless_wave", _w);
    _p.putInt("sb_endless_best_wave", _bw);
    _srv.tell("§4§l[無盡血月啟動] §f血月強制降臨且主堡主宰獲增幅！目前波次：§e第 " + _w + " 波§f。");
    return { ok: true, enabled: true, wave: _w, bestWave: _bw };
  }
  if (_s === "disable") {
    _p.putBoolean("sb_endless_mode", false);
    _p.putBoolean("sb_bloodmoon_force", false);
    _sb_replyTarget(_pl || _srv, "§e[無盡血月] §f已關閉無盡血月模式。");
    return { ok: true, enabled: false, wave: _p.getInt("sb_endless_wave"), bestWave: _p.getInt("sb_endless_best_wave") };
  }
  let _en = _p.getBoolean("sb_endless_mode");
  let _cw = _p.getInt("sb_endless_wave");
  let _best = _p.getInt("sb_endless_best_wave");
  _sb_replyTarget(_pl || _srv, "§4[無盡血月狀態] §f狀態：§e" + (_en ? "啟用中" : "未啟用") + " §7| §f當前波次：§b" + _cw + " §7| §f最佳紀錄：§e" + _best);
  return { ok: true, enabled: _en, wave: _cw, bestWave: _best };
}

function _sb_tickEndlessBloodMoon(_srv, _lvl, _p, _dayNum, _tod, _isNight) {
  if (!_srv || !_lvl || !_p) return;
  let _autoEndless = (_dayNum > 120 && _p.getBoolean("sb_started"));
  let _endless = _p.getBoolean("sb_endless_mode") || _autoEndless;
  if (!_endless) return;

  if (_isNight) {
    if (!_p.getBoolean("sb_bloodmoon_force")) {
      _p.putBoolean("sb_bloodmoon_force", true);
    }
    let _cx = _p.getInt("sb_citadel_x");
    let _cy = _p.getInt("sb_citadel_y");
    let _cz = _p.getInt("sb_citadel_z");
    if (_p.getBoolean("sb_citadel_alive")) {
      let _AABB = _sb_v48Cls("net.minecraft.world.phys.AABB");
      let _MobEffects = _sb_v48Cls("net.minecraft.world.effect.MobEffects");
      let _MobEffInst = _sb_v48Cls("net.minecraft.world.effect.MobEffectInstance");
      let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 96, _cy - 24, _cz - 96, _cx + 96, _cy + 48, _cz + 96));
      for (let _i = 0; _i < _ents.size(); _i++) {
        let _e = _ents.get(_i);
        if (!_e || !_e.isAlive() || !_e.tags || !_e.tags.contains("sb_citadel_boss")) continue;
        try {
          _e.addEffect(new _MobEffInst(_MobEffects.DAMAGE_RESISTANCE, 80, 0, false, false));
          _e.addEffect(new _MobEffInst(_MobEffects.DAMAGE_BOOST, 80, 0, false, false));
        } catch (_eCb) {}
      }
    }
    return;
  }

  if (_tod < 12000 && _p.getInt("sb_endless_last_day") !== _dayNum) {
    let _nextWave = Math.max(1, _p.getInt("sb_endless_wave") + 1);
    _p.putInt("sb_endless_wave", _nextWave);
    if (_nextWave > _p.getInt("sb_endless_best_wave")) {
      _p.putInt("sb_endless_best_wave", _nextWave);
    }
    _p.putInt("sb_endless_last_day", _dayNum);

    let _reward = 120 + 25 * _nextWave;
    let _VE = _sb_v48Cls("com.starfall.bridge.StarfallVirtualEconomy");
    let _paidAny = false;
    for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
      let _pl = _srv.players.get(_pi);
      if (!_pl || _pl.isSpectator()) continue;
      try {
        _VE.addBalance(_pl, _reward);
        try { _VE.sendHudSync(_pl); } catch (_eHud48) {}
        _paidAny = true;
      } catch (_eEnCoin) {}
    }
    if (_paidAny) {
      _srv.tell("§6§l[無盡血月破曉賞金] §f挺過無盡夜襲！進入 §e第 " + _nextWave + " 波§f，全隊獲發 §e+" + _reward + " 銅幣§f！");
    }
  }
}

// 2. Vehicle Emergency Eject Seat & Auto-Parachute
function _sb_tryVehicleEject(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p || !_pl) return { ok: false, reason: "no_context" };
  let _uk = String(_pl.uuid || "").replace(/-/g, "");
  let _now = Number(_srv.tickCount);
  let _cdKey = "sb_eject_cd_" + _uk;
  let _cd = _p.getInt(_cdKey);
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    _pl.tell("§c[緊急彈射座椅] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  try { _pl.stopRiding(); } catch (_eStopR) {}
  try {
    _pl.setDeltaMovement(0, 1.35, 0);
    _pl.hurtMarked = true;
  } catch (_ePushE) {}

  try {
    let _MobEffects = _sb_v48Cls("net.minecraft.world.effect.MobEffects");
    let _MobEffInst = _sb_v48Cls("net.minecraft.world.effect.MobEffectInstance");
    _pl.addEffect(new _MobEffInst(_MobEffects.SLOW_FALLING, 320, 0, false, true));
    _pl.addEffect(new _MobEffInst(_MobEffects.DAMAGE_RESISTANCE, 120, 1, false, true));
    _pl.addEffect(new _MobEffInst(_MobEffects.ABSORPTION, 160, 0, false, true));
  } catch (_eEjEff) {}

  let _px = Number(_pl.x);
  let _py = Number(_pl.y);
  let _pz = Number(_pl.z);
  _srv.runCommandSilent("particle minecraft:cloud " + _px.toFixed(1) + " " + _py.toFixed(1) + " " + _pz.toFixed(1) + " 0.8 0.4 0.8 0.08 24");
  _srv.runCommandSilent("playsound minecraft:entity.firework_rocket.launch master @a " + Math.floor(_px) + " " + Math.floor(_py) + " " + Math.floor(_pz) + " 1.0 1.35");

  _p.putInt(_cdKey, _now + 600);
  let _uses = _p.getInt("sb_eject_uses") + 1;
  _p.putInt("sb_eject_uses", _uses);
  _pl.tell("§b§l[載具緊急彈射！] §f已安全脫離載具並開啟 §e16 秒自動降落傘§f！");
  return { ok: true, uses: _uses };
}

// 3. Tactical Precision Barrage
function _sb_cmdBarrage(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_barrage_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[戰術精準轟炸] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 95;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "戰術精準轟炸");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _tx = _pl ? Number(_pl.x) : (_p.getInt("sb_core_x") + 0.5);
  let _ty = _pl ? Number(_pl.y) : (_p.getInt("sb_core_y") + 1.0);
  let _tz = _pl ? Number(_pl.z) : (_p.getInt("sb_core_z") + 0.5);
  let _AABB = _sb_v48Cls("net.minecraft.world.phys.AABB");
  let _MobEffects = _sb_v48Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v48Cls("net.minecraft.world.effect.MobEffectInstance");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_tx - 22, _ty - 10, _tz - 22, _tx + 22, _ty + 18, _tz + 22));
  let _hits = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    try {
      _e.addEffect(new _MobEffInst(_MobEffects.GLOWING, 200, 0, false, false));
      _e.attack(_lvl.damageSources().magic(), 14.0);
      _hits++;
    } catch (_eBarH) {}
  }

  let _offsets = [
    [0, 0],
    [6, -5],
    [-6, 5]
  ];
  for (let _oi = 0; _oi < _offsets.length; _oi++) {
    let _ox = (_tx + _offsets[_oi][0]).toFixed(1);
    let _oy = (_ty + 1.5).toFixed(1);
    let _oz = (_tz + _offsets[_oi][1]).toFixed(1);
    _srv.runCommandSilent("particle minecraft:explosion " + _ox + " " + _oy + " " + _oz + " 1.5 0.6 1.5 0.05 8");
    _srv.runCommandSilent("particle minecraft:flame " + _ox + " " + _oy + " " + _oz + " 2.5 1.0 2.5 0.08 22");
  }
  _srv.runCommandSilent("playsound minecraft:entity.generic.explode master @a " + Math.floor(_tx) + " " + Math.floor(_ty) + " " + Math.floor(_tz) + " 1.1 0.9");

  _p.putInt("sb_barrage_cd_tick", _now + 3600);
  _p.putInt("sb_barrage_uses", _p.getInt("sb_barrage_uses") + 1);
  _p.putInt("sb_barrage_hits", _p.getInt("sb_barrage_hits") + _hits);
  _srv.tell("§6§l[戰術精準轟炸著彈！] §f三波精準火砲覆蓋 22m 區域，命中 §c" + _hits + " 名§f敵軍（不傷友軍與基地建築）！");
  return { ok: true, hits: _hits, cost: _chg.paid };
}

// 4. Bastion Combat Digest & Commander Rank
function _sb_computeCommanderDigest(_p) {
  if (!_p) return { score: 0, rank: "新兵" };
  let _score =
    _p.getInt("sb_ks_peak") * 2 +
    _p.getInt("sb_hvt_kills") * 25 +
    _p.getInt("sb_overdrive_uses") * 15 +
    _p.getInt("sb_zero_breach_nights") * 30 +
    _p.getInt("sb_drone_orders") * 5 +
    _p.getInt("sb_turret_resupplies") * 10 +
    _p.getInt("sb_flare_uses") * 10 +
    _p.getInt("sb_synergy_tier") * 20 +
    _p.getInt("sb_endless_best_wave") * 40 +
    _p.getInt("sb_eject_uses") * 5 +
    _p.getInt("sb_barrage_uses") * 15;

  let _rank = "新兵";
  if (_score >= 500) _rank = "星墜元帥";
  else if (_score >= 220) _rank = "戰術指揮官";
  else if (_score >= 80) _rank = "士官長";

  _p.putInt("sb_commander_score", _score);
  _p.putString("sb_commander_rank", _rank);
  return { score: _score, rank: _rank };
}

function _sb_cmdDigest(_srv, _lvl, _p, _pl) {
  let _d = _sb_computeCommanderDigest(_p);
  let _msg =
    "§6§l[Bastion 戰報總覽] §f階級：§e" +
    _d.rank +
    " §7(戰功分 " +
    _d.score +
    ") §f| 最高連殺 §c" +
    _p.getInt("sb_ks_peak") +
    " §f| HVT §e" +
    _p.getInt("sb_hvt_kills") +
    " §f| 零破防夜 §a" +
    _p.getInt("sb_zero_breach_nights") +
    " §f| 協同 T" +
    _p.getInt("sb_synergy_tier") +
    " §f| 無盡最佳第 §b" +
    _p.getInt("sb_endless_best_wave") +
    " 波";
  _sb_replyTarget(_pl || _srv, _msg);
  return _d;
}
