// Priority: 1
// Starfall Bastion v0.51.0 Systems:
// 1. Armored Supply Convoy Escort v2 (/bastion convoy [status|start|complete|force])
// 2. Orbital Laser Anti-Air Grid (/bastion aa_grid [status|sweep|force])
// 3. Emergency Squad Ammo Resupply Drop (/bastion ammo_drop [force])
// 4. Perimeter DEFCON Threat Assessment (/bastion threat)

var _SB_V51_CLS = {};
function _sb_v51Cls(_n) {
  if (!_SB_V51_CLS[_n]) _SB_V51_CLS[_n] = _sb_cls(_n);
  return _SB_V51_CLS[_n];
}

// 1. Armored Supply Convoy Escort v2
function _sb_completeConvoyEscort(_srv, _p, _pl) {
  if (!_srv || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _VE = _sb_v51Cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _VA = _sb_v51Cls("com.starfall.bridge.StarfallVirtualAmmo");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  let _rewardCopper = 140;

  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      _VE.addBalance(_tp, _rewardCopper);
      _VA.addAmmo(_tp, "tacz:9mm", 128);
      try { _VE.sendHudSync(_tp); } catch (_eCvHud) {}
    } catch (_eCvPay) {}
  }

  _p.putBoolean("sb_convoy_active", false);
  _p.putInt("sb_convoy_stage", 0);
  _p.putInt("sb_convoy_cd_tick", _now + 3600);
  let _comp = _p.getInt("sb_convoy_completed") + 1;
  _p.putInt("sb_convoy_completed", _comp);

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.2");
  _srv.tell("§a§l[裝甲護航車隊凱旋 #" + _comp + "] §f後勤裝甲車隊安全返抵基地！全隊獲頒 §e+" + _rewardCopper + " 銅幣 ＋ +128 9mm 虛擬彈藥§f！");
  return { ok: true, completed: _comp, rewardCopper: _rewardCopper };
}

function _sb_cmdConvoy(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _now = Number(_srv.tickCount);
  let _act = _p.getBoolean("sb_convoy_active");
  let _stage = _p.getInt("sb_convoy_stage");
  let _cd = _p.getInt("sb_convoy_cd_tick");

  if (_mode === "start") {
    if (_act) {
      if (_pl) _pl.tell("§e[裝甲護航車隊] §f車隊正在執行第 §b" + _stage + "/3§f 段護航中。");
      return { ok: false, reason: "already_active", stage: _stage };
    }
    if (_cd > _now) {
      let _remS = Math.ceil((_cd - _now) / 20);
      if (_pl) _pl.tell("§c[裝甲護航車隊] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
      return { ok: false, reason: "cooldown", remainingSec: _remS };
    }
    _p.putBoolean("sb_convoy_active", true);
    _p.putInt("sb_convoy_stage", 1);
    _p.putInt("sb_convoy_last_tick", _now);
    _srv.tell("§6§l[裝甲護航車隊出發] §f第 1/3 段路線開始推進，請防範中途伏擊！");
    return { ok: true, active: true, stage: 1 };
  }

  if (_mode === "complete" || (_mode === "force" && _act)) {
    if (!_act) {
      if (_pl) _pl.tell("§c[裝甲護航車隊] §f目前沒有進行中的護航車隊。");
      return { ok: false, reason: "not_active" };
    }
    return _sb_completeConvoyEscort(_srv, _p, _pl);
  }

  if (_mode === "force") {
    _p.putBoolean("sb_convoy_active", true);
    _p.putInt("sb_convoy_stage", 3);
    _p.putInt("sb_convoy_last_tick", _now);
    return _sb_completeConvoyEscort(_srv, _p, _pl);
  }

  let _waitS = (_cd > _now) ? Math.ceil((_cd - _now) / 20) : 0;
  _sb_replyTarget(
    _pl || _srv,
    "§6[裝甲護航車隊 v2] §f狀態：" +
      (_act ? "§e護航中 (" + _stage + "/3)" : "§7待命") +
      " §7| §f冷卻：" +
      (_waitS > 0 ? "§e" + _waitS + "秒" : "§a就緒") +
      " §7| §f累計完成 §b" +
      _p.getInt("sb_convoy_completed") +
      " 次"
  );
  return { ok: true, active: _act, stage: _stage, remainingSec: _waitS };
}

function _sb_tickConvoyEscort(_srv, _lvl, _p, _now) {
  if (!_srv || !_lvl || !_p) return;
  if (!_p.getBoolean("sb_convoy_active") || _p.getBoolean("sb_paused") || _p.getBoolean("sb_victory")) return;
  let _last = _p.getInt("sb_convoy_last_tick");
  if ((_now - _last) < 400) return;

  _p.putInt("sb_convoy_last_tick", _now);
  let _st = _p.getInt("sb_convoy_stage");
  if (_st < 3) {
    let _nxt = _st + 1;
    _p.putInt("sb_convoy_stage", _nxt);
    _srv.tell("§e[裝甲護航推進] §f護航車隊順利突破封鎖區，進入第 §b" + _nxt + "/3§f 路段！");
  } else {
    _sb_completeConvoyEscort(_srv, _p, null);
  }
}

// 2. Orbital Laser Anti-Air Grid
function _sb_cmdAaGrid(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_aagrid_cd_tick");

  if (_mode !== "sweep" && _mode !== "force") {
    let _remS = (_cd > _now) ? Math.ceil((_cd - _now) / 20) : 0;
    _sb_replyTarget(
      _pl || _srv,
      "§b[軌道雷射防空網] §f冷卻：" +
        (_remS > 0 ? "§e" + _remS + "秒" : "§a就緒") +
        " §7| §f累計防空掃蕩 §b" +
        _p.getInt("sb_aagrid_sweeps") +
        " 次（擊傷 " +
        _p.getInt("sb_aagrid_hits") +
        " 空中單位）"
    );
    return { ok: true, remainingSec: _remS };
  }

  let _force = (_mode === "force");
  if (!_force && _cd > _now) {
    let _waitS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[軌道雷射防空網] §f充能中，尚餘 §e" + _waitS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _waitS };
  }

  let _cost = 40;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "軌道雷射防空網");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v51Cls("net.minecraft.world.phys.AABB");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 140, _cy + 4, _cz - 140, _cx + 140, _cy + 96, _cz + 140));
  let _hits = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    let _eid = String(_e.type || "");
    let _isFly = (typeof _sb_isFlyingMobId === "function" && _sb_isFlyingMobId(_eid)) || (Number(_e.y) > (_cy + 8));
    if (!_isFly) continue;
    try {
      _e.attack(_lvl.damageSources().magic(), 16.0);
      let _ex = Number(_e.x).toFixed(1);
      let _ey = Number(_e.y).toFixed(1);
      let _ez = Number(_e.z).toFixed(1);
      _srv.runCommandSilent("particle minecraft:end_rod " + _ex + " " + _ey + " " + _ez + " 0.2 6.0 0.2 0.02 20");
      _hits++;
    } catch (_eAaAtk) {}
  }

  _p.putInt("sb_aagrid_cd_tick", _now + 600);
  let _sweeps = _p.getInt("sb_aagrid_sweeps") + 1;
  _p.putInt("sb_aagrid_sweeps", _sweeps);
  _p.putInt("sb_aagrid_hits", _p.getInt("sb_aagrid_hits") + _hits);
  _srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.6");
  _srv.tell("§b§l[軌道雷射防空網掃射 #" + _sweeps + "] §f鎖定高空目標并實施軌道點防禦擊穿 §c" + _hits + " 隻§f空中敵軍！");
  return { ok: true, hits: _hits, sweeps: _sweeps, cost: _chg.paid };
}

// 3. Emergency Squad Ammo Resupply Drop
function _sb_cmdAmmoDrop(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_ammodrop_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[全隊緊急彈藥空投] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 55;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "全隊緊急彈藥空投");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _VA = _sb_v51Cls("com.starfall.bridge.StarfallVirtualAmmo");
  let _VE = _sb_v51Cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  let _recips = 0;

  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      _VA.addAmmo(_tp, "tacz:9mm", 120);
      _VA.addAmmo(_tp, "tacz:556x45", 60);
      _VA.addAmmo(_tp, "tacz:762x39", 32);
      try { _VE.sendHudSync(_tp); } catch (_eAdHud) {}
      _recips++;
    } catch (_eAdGrant) {}
  }

  _p.putInt("sb_ammodrop_cd_tick", _now + 1800);
  let _uses = _p.getInt("sb_ammodrop_uses") + 1;
  _p.putInt("sb_ammodrop_uses", _uses);
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:entity.firework_rocket.blast master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.2");
  _srv.tell("§a§l[全隊彈藥空投送達 #" + _uses + "] §f已為 §b" + _recips + " 名§f隊員配發 §e+120 9mm / +60 5.56 / +32 7.62§f 虛擬彈藥！");
  return { ok: true, recipients: _recips, uses: _uses, cost: _chg.paid };
}

// 4. Perimeter DEFCON Threat Assessment
function _sb_computeThreatDefcon(_lvl, _p) {
  if (!_lvl || !_p) return { defcon: 5, hostiles: 0 };
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v51Cls("net.minecraft.world.phys.AABB");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 96, _cy - 24, _cz - 96, _cx + 96, _cy + 48, _cz + 96));
  let _hostiles = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (_sb_isHostileEnemy(_e) && !_sb_isFriendlyDefender(_e)) _hostiles++;
  }

  let _hp = _p.getInt("sb_core_hp");
  let _maxHp = Math.max(1, _p.getInt("sb_core_max_hp"));
  let _hpRatio = _hp / _maxHp;
  let _bm = _p.getBoolean("sb_bloodmoon_force") || _p.getBoolean("sb_endless_mode");

  let _defcon = 5;
  if (_hpRatio < 0.35 || _hostiles >= 30 || _p.getBoolean("sb_endless_mode")) {
    _defcon = 1;
  } else if (_bm || _hostiles >= 18 || _hpRatio < 0.6) {
    _defcon = 2;
  } else if (_hostiles >= 8) {
    _defcon = 3;
  } else if (_hostiles >= 2) {
    _defcon = 4;
  }

  _p.putInt("sb_threat_defcon", _defcon);
  _p.putInt("sb_threat_hostiles", _hostiles);
  return { defcon: _defcon, hostiles: _hostiles };
}

function _sb_cmdThreat(_srv, _lvl, _p, _pl) {
  let _t = _sb_computeThreatDefcon(_lvl, _p);
  let _tag = _t.defcon === 1 ? "§4極危" : (_t.defcon === 2 ? "§c高度警戒" : (_t.defcon === 3 ? "§6交戰警戒" : (_t.defcon === 4 ? "§e低度威脅" : "§a安全")));
  _sb_replyTarget(_pl || _srv, "§e[防線威脅評估] §f警戒等級：§lDEFCON " + _t.defcon + " (" + _tag + "§f) §7| §f核心 96m 內敵軍：§c" + _t.hostiles + " 隻");
  return _t;
}
