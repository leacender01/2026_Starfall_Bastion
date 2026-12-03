// Priority: 1
// Starfall Bastion v0.49.0 Systems:
// 1. Outpost Logistics Shuttle (/bastion shuttle [status|dispatch|force])
// 2. Adaptive Comeback Supply Drop (/bastion comeback [status|claim|force])
// 3. Tactical Radar Recon Pulse (/bastion radar [force])
// 4. Core Emergency Aegis Overcharge (/bastion aegis [force])

var _SB_V49_CLS = {};
function _sb_v49Cls(_n) {
  if (!_SB_V49_CLS[_n]) _SB_V49_CLS[_n] = _sb_cls(_n);
  return _SB_V49_CLS[_n];
}

function _sb_collectV49Targets(_srv, _pl) {
  let _targets = [];
  if (_srv && _srv.players) {
    for (let _i = 0; _i < _srv.players.size(); _i++) {
      let _pEnt = _srv.players.get(_i);
      if (_pEnt && !_pEnt.isSpectator()) _targets.push(_pEnt);
    }
  }
  if (_targets.length === 0 && _pl) {
    _targets.push(_pl);
  }
  return _targets;
}

// 1. Outpost Logistics Shuttle
function _sb_cmdShuttle(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_shuttle_cd_tick");
  let _syn = (typeof _sb_computeOutpostSynergy === "function") ? _sb_computeOutpostSynergy(_p) : { owned: 0, tier: 0, dawnBonus: 0 };

  if (_mode !== "dispatch" && _mode !== "force") {
    let _remS = (_cd > _now) ? Math.ceil((_cd - _now) / 20) : 0;
    _sb_replyTarget(
      _pl || _srv,
      "§b[前哨後勤運輸機] §f友軍前哨 §e" +
        _syn.owned +
        " 座 §7| §f冷卻：" +
        (_remS > 0 ? "§e" + _remS + "秒" : "§a就緒") +
        " §7| §f累計運輸 §b" +
        _p.getInt("sb_shuttle_runs") +
        " 次§f（§e+" +
        _p.getInt("sb_shuttle_copper_total") +
        " 銅§f）"
    );
    return { ok: true, owned: _syn.owned, remainingSec: _remS };
  }

  let _force = (_mode === "force");
  if (!_force && _cd > _now) {
    let _waitS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[前哨後勤運輸機] §f冷卻中，尚餘 §e" + _waitS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _waitS };
  }

  if (!_force && _syn.owned < 1) {
    if (_pl) _pl.tell("§c[前哨後勤運輸機] §f至少需要控制 §e1 座§f友軍前哨才能調度運輸機。");
    return { ok: false, reason: "no_outpost" };
  }

  let _effOwned = Math.max(1, _syn.owned);
  let _copperEach = _effOwned * 12;
  let _VE = _sb_v49Cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  let _copperPaidTotal = 0;
  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      _VE.addBalance(_tp, _copperEach);
      try { _VE.sendHudSync(_tp); } catch (_eShHud) {}
      _copperPaidTotal += _copperEach;
    } catch (_eShEcon) {}
  }

  let _ironInserted = 0;
  if (_p.getBoolean("sb_ae2_unlocked") && typeof _sb_ae2InsertItem === "function") {
    try {
      _ironInserted = Number(_sb_ae2InsertItem(_lvl, _p, "minecraft:iron_ingot", _effOwned * 4) || 0);
    } catch (_eShAe2) {}
  }

  _p.putInt("sb_shuttle_cd_tick", _now + 2400);
  _p.putInt("sb_shuttle_runs", _p.getInt("sb_shuttle_runs") + 1);
  _p.putInt("sb_shuttle_copper_total", _p.getInt("sb_shuttle_copper_total") + _copperEach);

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("particle minecraft:end_rod " + (_cx + 0.5) + " " + (_cy + 4.0) + " " + (_cz + 0.5) + " 1.5 1.2 1.5 0.05 24");
  _srv.runCommandSilent("playsound minecraft:entity.experience_orb.pickup master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.25");
  _srv.tell("§b§l[前哨運輸機返航] §f自 §e" + _effOwned + " 座§f前哨調撥物資！全隊入帳 §e+" + _copperEach + " 銅幣§f" + (_ironInserted > 0 ? " ＋ AE2 鐵錠×" + _ironInserted : "") + "！");
  return { ok: true, owned: _effOwned, copperPaid: _copperEach, copperPaidTotal: _copperPaidTotal, ae2IronInserted: _ironInserted };
}

// 2. Adaptive Comeback Supply Drop
function _sb_onV049GateBreached(_p) {
  if (_p) _p.putBoolean("sb_comeback_ready", true);
}

function _sb_tickComebackMonitor(_srv, _p) {
  if (!_srv || !_p) return;
  if (_p.getBoolean("sb_comeback_ready")) return;
  let _hp = _p.getInt("sb_core_hp");
  let _maxHp = Math.max(1, _p.getInt("sb_core_max_hp"));
  if (_hp > 0 && (_hp * 2) < _maxHp) {
    _p.putBoolean("sb_comeback_ready", true);
    _srv.tell("§6§l[緊急援軍就緒] §fBastion 核心生命低於 50%！執行 §e/bastion comeback claim§f 可領取逆境緊急空投（+75 銅幣、+96 9mm、抗性與再生）！");
  }
}

function _sb_cmdComeback(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_comeback_cd_tick");
  let _ready = _p.getBoolean("sb_comeback_ready");

  if (_mode !== "claim" && _mode !== "force") {
    let _remS = (_cd > _now) ? Math.ceil((_cd - _now) / 20) : 0;
    _sb_replyTarget(
      _pl || _srv,
      "§6[逆境空投支援] §f狀態：" +
        (_ready ? "§a可領取" : "§7待機（核心<50%或城門破防時觸發）") +
        " §7| §f冷卻：" +
        (_remS > 0 ? "§e" + _remS + "秒" : "§a就緒") +
        " §7| §f累計領取 §b" +
        _p.getInt("sb_comeback_claims") +
        " 次"
    );
    return { ok: true, ready: _ready, remainingSec: _remS };
  }

  let _force = (_mode === "force");
  if (!_force && !_ready) {
    if (_pl) _pl.tell("§c[逆境空投支援] §f目前未觸發危機救援條件（核心低於 50% 或城門破防後解鎖）。");
    return { ok: false, reason: "not_ready" };
  }
  if (!_force && _cd > _now) {
    let _waitS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[逆境空投支援] §f冷卻中，尚餘 §e" + _waitS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _waitS };
  }

  let _VE = _sb_v49Cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _VA = _sb_v49Cls("com.starfall.bridge.StarfallVirtualAmmo");
  let _MobEffects = _sb_v49Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v49Cls("net.minecraft.world.effect.MobEffectInstance");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  let _granted = 0;

  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      _VE.addBalance(_tp, 75);
      _VA.addAmmo(_tp, "tacz:9mm", 96);
      try { _VE.sendHudSync(_tp); } catch (_eCbHud) {}
      if (typeof _tp.heal === "function") _tp.heal(8.0);
      _tp.addEffect(new _MobEffInst(_MobEffects.DAMAGE_RESISTANCE, 400, 0, false, true));
      _tp.addEffect(new _MobEffInst(_MobEffects.REGENERATION, 400, 0, false, true));
      _granted++;
    } catch (_eCbGr) {}
  }

  _p.putBoolean("sb_comeback_ready", false);
  _p.putInt("sb_comeback_cd_tick", _now + 3600);
  let _claims = _p.getInt("sb_comeback_claims") + 1;
  _p.putInt("sb_comeback_claims", _claims);

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.15");
  _srv.tell("§6§l[逆境空投送達！] §f已為 §b" + _granted + " 名§f隊員補給 §e+75 銅幣、+96 9mm 彈藥§f與 20 秒抗性／再生！（第 #" + _claims + " 次）");
  return { ok: true, claims: _claims, granted: _granted };
}

// 3. Tactical Radar Recon Pulse
function _sb_cmdRadar(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_radar_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[戰術雷達掃描] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 25;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "戰術雷達掃描");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _rx = _pl ? Number(_pl.x) : (_p.getInt("sb_core_x") + 0.5);
  let _ry = _pl ? Number(_pl.y) : (_p.getInt("sb_core_y") + 1.0);
  let _rz = _pl ? Number(_pl.z) : (_p.getInt("sb_core_z") + 0.5);
  let _AABB = _sb_v49Cls("net.minecraft.world.phys.AABB");
  let _MobEffects = _sb_v49Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v49Cls("net.minecraft.world.effect.MobEffectInstance");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_rx - 128, _ry - 32, _rz - 128, _rx + 128, _ry + 64, _rz + 128));

  let _total = 0;
  let _flying = 0;
  let _n = 0;
  let _s = 0;
  let _eCnt = 0;
  let _w = 0;
  for (let _i = 0; _i < _ents.size(); _i++) {
    let _ent = _ents.get(_i);
    if (!_ent || !_ent.isAlive()) continue;
    if (!_sb_isHostileEnemy(_ent) || _sb_isFriendlyDefender(_ent)) continue;
    _total++;
    let _dx = Number(_ent.x) - _rx;
    let _dz = Number(_ent.z) - _rz;
    if (Math.abs(_dz) >= Math.abs(_dx)) {
      if (_dz < 0) _n++;
      else _s++;
    } else {
      if (_dx > 0) _eCnt++;
      else _w++;
    }
    let _eid = String(_ent.type || "");
    if (typeof _sb_isFlyingMobId === "function" && _sb_isFlyingMobId(_eid)) _flying++;
    try {
      _ent.addEffect(new _MobEffInst(_MobEffects.GLOWING, 320, 0, false, false));
    } catch (_eRdG) {}
  }

  _p.putInt("sb_radar_cd_tick", _now + 1200);
  let _scans = _p.getInt("sb_radar_scans") + 1;
  _p.putInt("sb_radar_scans", _scans);
  _srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + Math.floor(_rx) + " " + Math.floor(_ry) + " " + Math.floor(_rz) + " 0.9 1.5");
  _srv.tell(
    "§b§l[戰術雷達掃描 #" +
      _scans +
      "] §f128m 偵測敵軍 §c" +
      _total +
      " 隻§f（空中 §e" +
      _flying +
      "§f｜北" +
      _n +
      " 南" +
      _s +
      " 東" +
      _eCnt +
      " 西" +
      _w +
      "），已全員高光標記 16 秒！"
  );
  return { ok: true, total: _total, flying: _flying, scans: _scans, cost: _chg.paid };
}

// 4. Core Emergency Aegis Overcharge
function _sb_cmdAegis(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_aegis_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[核心緊急神盾] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 80;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "核心緊急神盾");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _curHp = _p.getInt("sb_core_hp");
  let _maxHp = Math.max(100, _p.getInt("sb_core_max_hp"));
  let _heal = Math.max(50, Math.round(_maxHp * 0.15));
  let _newHp = Math.min(_maxHp, Math.max(0, _curHp) + _heal);
  let _healed = Math.max(0, _newHp - _curHp);
  _p.putInt("sb_core_hp", _newHp);
  if (typeof _sb_updateCoreBossbar === "function") {
    try { _sb_updateCoreBossbar(_srv, _p); } catch (_eCbAe) {}
  }

  _p.putInt("sb_aegis_until", _now + 600);
  _p.putInt("sb_aegis_cd_tick", _now + 4800);
  let _uses = _p.getInt("sb_aegis_uses") + 1;
  _p.putInt("sb_aegis_uses", _uses);

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("particle minecraft:end_rod " + (_cx + 0.5) + " " + (_cy + 2.5) + " " + (_cz + 0.5) + " 2.5 2.0 2.5 0.04 36");
  _srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _cx + " " + _cy + " " + _cz + " 1.2 1.45");
  _srv.tell("§b§l[核心神盾過載 #" + _uses + "] §fBastion 核心緊急修復 §a+" + _healed + " HP§f（目前 §e" + _newHp + "/" + _maxHp + "§f）並啟動 30 秒神盾防護場！");
  return { ok: true, healed: _healed, newHp: _newHp, until: _now + 600, cost: _chg.paid };
}
