// Priority: 1
// Starfall Bastion v0.50.0 Systems:
// 1. Weather Shield Lightning Redirector (/bastion redirector [status|pulse|force])
// 2. Field Medevac Drone (/bastion medevac [force])
// 3. Squad Bounty Dividend Pool (/bastion dividend [status|payout|force])
// 4. Smart Minefield Instant Rearm (/bastion minefield_rearm [force])

var _SB_V50_CLS = {};
function _sb_v50Cls(_n) {
  if (!_SB_V50_CLS[_n]) _SB_V50_CLS[_n] = _sb_cls(_n);
  return _SB_V50_CLS[_n];
}

// 1. Weather Shield Lightning Redirector
function _sb_cmdRedirector(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_redirector_cd_tick");
  let _shieldBuilt = _p.getBoolean("sb_ct_weather_shield");
  let _weather = String(_p.getString("sb_weather_state") || "calm");

  if (_mode !== "pulse" && _mode !== "force") {
    let _remS = (_cd > _now) ? Math.ceil((_cd - _now) / 20) : 0;
    _sb_replyTarget(
      _pl || _srv,
      "§b[天候護盾引雷轉能器] §f氣象護盾：" +
        (_shieldBuilt ? "§a上線" : "§c未建造") +
        " §7| §f當前天候：§e" +
        _weather +
        " §7| §f冷卻：" +
        (_remS > 0 ? "§e" + _remS + "秒" : "§a就緒") +
        " §7| §f累計脈衝 §b" +
        _p.getInt("sb_redirector_pulses") +
        " 次（命中 " +
        _p.getInt("sb_redirector_hits") +
        " 敵）"
    );
    return { ok: true, shieldBuilt: _shieldBuilt, weather: _weather, remainingSec: _remS };
  }

  let _force = (_mode === "force");
  if (!_force && _cd > _now) {
    let _waitS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[引雷轉能器] §f冷卻中，尚餘 §e" + _waitS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _waitS };
  }
  if (!_force && (!_shieldBuilt || _weather === "calm")) {
    if (_pl) _pl.tell("§c[引雷轉能器] §f需已建置天候護盾且處於惡劣天候下才會觸發轉能脈衝。");
    return { ok: false, reason: "conditions_unmet" };
  }

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v50Cls("net.minecraft.world.phys.AABB");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 96, _cy - 24, _cz - 96, _cx + 96, _cy + 48, _cz + 96));
  let _hits = 0;

  for (let _i = 0; _i < _ents.size() && _hits < 6; _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    try {
      _e.attack(_lvl.damageSources().magic(), 12.0);
      _srv.runCommandSilent(
        "particle minecraft:electric_spark " +
          Number(_e.x).toFixed(1) +
          " " +
          (Number(_e.y) + 1.0).toFixed(1) +
          " " +
          Number(_e.z).toFixed(1) +
          " 0.4 0.8 0.4 0.08 14"
      );
      _hits++;
    } catch (_eRdAtk) {}
  }

  let _mffsRecharged = 0;
  if (_p.getBoolean("sb_mffs_shield_built")) {
    let _mCur = _p.getInt("sb_mffs_shield_hp");
    let _mMax = Math.max(100, _p.getInt("sb_mffs_shield_max_hp"));
    let _mNext = Math.min(_mMax, _mCur + 150);
    _mffsRecharged = Math.max(0, _mNext - _mCur);
    _p.putInt("sb_mffs_shield_hp", _mNext);
  }

  _p.putInt("sb_redirector_cd_tick", _now + 200);
  let _pulses = _p.getInt("sb_redirector_pulses") + 1;
  _p.putInt("sb_redirector_pulses", _pulses);
  _p.putInt("sb_redirector_hits", _p.getInt("sb_redirector_hits") + _hits);

  if (_force || _hits > 0 || _mffsRecharged > 0) {
    _srv.tell("§b§l[引雷轉能脈衝 #" + _pulses + "] §f將高能雷電導引為防線電流！擊傷 §c" + _hits + " 敵§f" + (_mffsRecharged > 0 ? "、MFFS 回充 §a+" + _mffsRecharged + "§f！" : "！"));
  }
  return { ok: true, hits: _hits, mffsRecharged: _mffsRecharged, pulses: _pulses };
}

function _sb_tickWeatherRedirector(_srv, _lvl, _p, _now) {
  if (!_srv || !_lvl || !_p) return;
  if (_p.getBoolean("sb_paused") || _p.getBoolean("sb_victory")) return;
  if (!_p.getBoolean("sb_ct_weather_shield")) return;
  if (String(_p.getString("sb_weather_state") || "calm") === "calm") return;
  if (_p.getInt("sb_redirector_cd_tick") > _now) return;
  _sb_cmdRedirector(_srv, _lvl, _p, null, "pulse");
}

// 2. Field Medevac Drone
function _sb_cmdMedevac(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_medevac_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[戰地醫療無人機] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 45;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "戰地醫療無人機");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _HP = _sb_v50Cls("com.starfall.bridge.StarfallServerHotpaths");
  let _MobEffects = _sb_v50Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v50Cls("net.minecraft.world.effect.MobEffectInstance");
  let _negKeys = ["poison", "wither", "weakness", "slowness", "darkness"];
  let _targets = _sb_collectV49Targets(_srv, _pl);
  let _healed = 0;

  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      let _mx = Number(_tp.maxHealth || 20);
      if (_mx > 0 && typeof _tp.setHealth === "function") _tp.setHealth(_mx);
      for (let _nk = 0; _nk < _negKeys.length; _nk++) {
        _HP.clearPlayerEffectByPathSubstring(_tp, _negKeys[_nk]);
      }
      _tp.addEffect(new _MobEffInst(_MobEffects.REGENERATION, 240, 1, false, true));
      _tp.addEffect(new _MobEffInst(_MobEffects.ABSORPTION, 240, 0, false, true));
      _healed++;
    } catch (_eMed50) {}
  }

  _p.putInt("sb_medevac_cd_tick", _now + 1800);
  let _uses = _p.getInt("sb_medevac_uses") + 1;
  _p.putInt("sb_medevac_uses", _uses);
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:entity.player.levelup master @a " + _cx + " " + _cy + " " + _cz + " 0.9 1.4");
  _srv.tell("§a§l[戰地醫療無人機支援 #" + _uses + "] §f已為 §b" + _healed + " 名§f隊員淨化負面狀態並滿血再生（消耗 §e" + _chg.paid + " 銅幣§f）！");
  return { ok: true, healedPlayers: _healed, uses: _uses, cost: _chg.paid };
}

// 3. Squad Bounty Dividend Pool
function _sb_onV050HostileDeath(_p) {
  if (!_p) return;
  let _cur = _p.getInt("sb_dividend_pool");
  if (_cur < 2000) {
    _p.putInt("sb_dividend_pool", Math.min(2000, _cur + 5));
  }
}

function _sb_cmdDividend(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_dividend_cd_tick");
  let _pool = _p.getInt("sb_dividend_pool");

  if (_mode !== "payout" && _mode !== "force") {
    let _remS = (_cd > _now) ? Math.ceil((_cd - _now) / 20) : 0;
    _sb_replyTarget(
      _pl || _srv,
      "§6[戰線分紅獎金池] §f累積獎金池：§e" +
        _pool +
        "/2000 銅幣 §7| §f冷卻：" +
        (_remS > 0 ? "§e" + _remS + "秒" : "§a就緒") +
        " §7| §f累計發放 §b" +
        _p.getInt("sb_dividend_payouts") +
        " 次"
    );
    return { ok: true, pool: _pool, remainingSec: _remS };
  }

  let _force = (_mode === "force");
  if (!_force && _cd > _now) {
    let _waitS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[戰線分紅獎金池] §f冷卻中，尚餘 §e" + _waitS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _waitS };
  }
  if (!_force && _pool <= 0) {
    if (_pl) _pl.tell("§c[戰線分紅獎金池] §f獎金池目前為 0（擊殺敵軍可自動累積）。");
    return { ok: false, reason: "empty_pool" };
  }

  let _effPool = (_pool > 0) ? _pool : 50;
  let _targets = _sb_collectV49Targets(_srv, _pl);
  let _cnt = Math.max(1, _targets.length);
  let _perPl = Math.max(1, Math.floor(_effPool / _cnt));
  let _VE = _sb_v50Cls("com.starfall.bridge.StarfallVirtualEconomy");

  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      _VE.addBalance(_tp, _perPl);
      try { _VE.sendHudSync(_tp); } catch (_eDivHud) {}
    } catch (_eDivPay) {}
  }

  _p.putInt("sb_dividend_pool", 0);
  _p.putInt("sb_dividend_cd_tick", _now + 1200);
  let _payouts = _p.getInt("sb_dividend_payouts") + 1;
  _p.putInt("sb_dividend_payouts", _payouts);
  _srv.tell("§6§l[戰線分紅發放 #" + _payouts + "] §f均分獎金池 §e" + _effPool + " 銅幣§f給 §b" + _cnt + " 名§f隊員（每人 §a+" + _perPl + " 銅幣§f）！");
  return { ok: true, poolPaid: _effPool, perPlayer: _perPl, recipients: _cnt, payouts: _payouts };
}

// 4. Smart Minefield Instant Rearm
function _sb_cmdMinefieldRearm(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_mf_rearm_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[智慧雷區急襲重裝] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }
  if (!_force && !_p.getBoolean("sb_minefield_built")) {
    if (_pl) _pl.tell("§c[智慧雷區急襲重裝] §f基地尚未部署智慧雷區。");
    return { ok: false, reason: "not_built" };
  }

  let _cost = 50;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "智慧雷區急襲重裝");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _nodes = (typeof _sb_loadMinefieldNodes === "function") ? _sb_loadMinefieldNodes(_p) : [];
  if (_nodes.length > 0 && typeof _sb_saveMinefieldNodes === "function") {
    for (let _ni = 0; _ni < _nodes.length; _ni++) {
      _nodes[_ni].rearmTick = 0;
      try {
        if (typeof _sb_safeSetBlock === "function") {
          _sb_safeSetBlock(_lvl, _nodes[_ni].x, _nodes[_ni].y, _nodes[_ni].z, "securitycraft:portable_radar", "minecraft:heavy_weighted_pressure_plate");
        }
      } catch (_eMfBlk) {}
    }
    _sb_saveMinefieldNodes(_p, _nodes);
  } else if (typeof _sb_buildSecurityMinefield === "function") {
    let _prevKills = _p.getInt("sb_minefield_kills");
    _p.putBoolean("sb_minefield_built", false);
    _sb_buildSecurityMinefield(_srv, _lvl, _p, _pl);
    _p.putInt("sb_minefield_kills", _prevKills);
  }

  _p.putBoolean("sb_minefield_built", true);
  _p.putInt("sb_mf_rearm_cd_tick", _now + 2400);
  let _rearms = _p.getInt("sb_mf_rearms") + 1;
  _p.putInt("sb_mf_rearms", _rearms);
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.2");
  _srv.tell("§6§l[智慧雷區即時重裝 #" + _rearms + "] §f四門外圍感應地雷已全數重置就緒（消耗 §e" + _chg.paid + " 銅幣§f）！");
  return { ok: true, rearms: _rearms, cost: _chg.paid };
}
