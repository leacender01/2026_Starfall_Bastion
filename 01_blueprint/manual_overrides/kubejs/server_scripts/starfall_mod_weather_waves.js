// Starfall Bastion Module: Dynamic Night Weather, Tri-Domain Waves & Enemy Scaling
// Loaded alphabetically after starfall_bastion_core.js.

function _sb_pickWeightedWeather(_sb_cfg) {
  let _w = (_sb_cfg && _sb_cfg.weights) ? _sb_cfg.weights : {};
  let _keys = ["dense_fog", "cyclone_wind", "thunder_strike", "acid_storm", "ion_storm"];
  let _total = 0;
  for (let _i = 0; _i < _keys.length; _i++) {
    let _wt = Number(_w[_keys[_i]] !== undefined ? _w[_keys[_i]] : (_keys[_i] === "ion_storm" ? 15 : 0));
    _total += _wt;
  }
  if (_total <= 0) return _keys[Math.floor(Math.random() * _keys.length)];
  let _roll = Math.random() * _total;
  let _acc = 0;
  for (let _i = 0; _i < _keys.length; _i++) {
    let _wt2 = Number(_w[_keys[_i]] !== undefined ? _w[_keys[_i]] : (_keys[_i] === "ion_storm" ? 15 : 0));
    _acc += _wt2;
    if (_roll <= _acc) return _keys[_i];
  }
  return _keys[0];
}

function _sb_playerHasVisionGear(_sb_pl) {
  try {
    let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
    let _helm = _sb_pl.getItemBySlot(_EqSlot.HEAD);
    if (_helm && !_helm.isEmpty()) {
      let _hid = String(_helm.id || "");
      if (_hid.indexOf("thermal_imaging_goggles") !== -1 || _hid.indexOf("neural_visor") !== -1) {
        return true;
      }
    }
  } catch (_eH) {}
  return false;
}

function _sb_isWeatherShieldOnline(_sb_srv, _sb_p) {
  if (!_sb_p || !_sb_p.getBoolean("sb_ct_weather_shield")) return false;
  if (_sb_p.getInt("sb_power_lv") < 1) return false;
  let _now = _sb_srv ? Number(_sb_srv.tickCount || 0) : 0;
  return _sb_p.getInt("sb_power_blackout_until") <= _now;
}

function _sb_computeGridDisasterBlackoutTicks(_sb_p, _sb_nowT) {
  let _pLv = _sb_p ? Math.max(1, Math.min(5, Number(_sb_p.getInt("sb_power_lv") || 1))) : 1;
  let _tierScale = Math.max(0.48, 1.0 - (_pLv - 1) * 0.12);
  let _hasBackup = Boolean(_sb_p && (_sb_p.getInt("sb_battery_backup_until") > _sb_nowT || _sb_p.getBoolean("sb_res_grid_capacitor")));
  let _batScale = _hasBackup ? 0.55 : 1.0;
  return Math.max(300, Math.min(1200, Math.round(1200 * _tierScale * _batScale)));
}

function _sb_startWeatherDisaster(_sb_srv, _sb_overworld, _sb_p, _sb_kind, _sb_durTicks, _sb_isManual) {
  let _sb_nowT = Number(_sb_srv.tickCount);
  let _k = String(_sb_kind || "calm").toLowerCase();
  if (_k === "clear" || _k === "calm") {
    _sb_overworld.setWeatherParameters(18000, 0, false, false);
    _sb_p.putString("sb_weather_state", "calm");
    _sb_p.putBoolean("sb_ion_storm_active", false);
    _sb_p.putInt("sb_weather_end_tick", 0);
    _sb_p.putInt("sb_weather_forced_until", 0);
    try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").setWeatherContext("calm"); } catch (_eWc0) {}
    if (_sb_isManual) {
      _sb_p.putInt("sb_weather_events_triggered", _sb_p.getInt("sb_weather_events_triggered") + 1);
    }
    return "calm";
  }

  if (!_sb_isManual && _sb_isWeatherShieldOnline(_sb_srv, _sb_p)) {
    _sb_overworld.setWeatherParameters(24000, 0, false, false);
    _sb_p.putString("sb_weather_state", "calm");
    _sb_p.putInt("sb_weather_end_tick", 0);
    _sb_p.putInt("sb_weather_forced_until", 0);
    _sb_p.putInt("sb_weather_events_triggered", _sb_p.getInt("sb_weather_events_triggered") + 1);
    let _kZh = ({
      dense_fog: "濃霧沙塵暴",
      cyclone_wind: "旋風氣旋",
      thunder_strike: "高壓雷暴",
      acid_storm: "末日酸雨",
      ion_storm: "離子干擾風暴"
    })[_k] || "氣象災害";
    let _cxS = _sb_p.getInt("sb_core_x");
    let _cyS = _sb_p.getInt("sb_core_y");
    let _czS = _sb_p.getInt("sb_core_z");
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + _cxS + " " + _cyS + " " + _czS + " 1.0 1.45");
    _sb_emitAlert(_sb_srv, _sb_p, "info", "§b§l[CelesTech 氣象護盾攔截成功！] §f已於基地 120m 力場外消散「§e" + _kZh + "§f」，天空維持晴朗無雨！");
    return "shielded";
  }

  let _dur = Math.max(400, Number(_sb_durTicks || 1800));
  let _thunder = (_k === "thunder_strike" || _k === "acid_storm" || _k === "ion_storm");
  _sb_overworld.setWeatherParameters(0, _dur, true, _thunder);
  _sb_p.putString("sb_weather_state", _k);
  _sb_p.putBoolean("sb_ion_storm_active", _k === "ion_storm");
  _sb_p.putInt("sb_weather_end_tick", _nowOrTick(_sb_nowT, _dur));
  _sb_p.putInt("sb_weather_forced_until", _sb_isManual ? (_sb_nowT + _dur) : 0);
  _sb_p.putInt("sb_weather_events_triggered", _sb_p.getInt("sb_weather_events_triggered") + 1);
  try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").setWeatherContext(_k); } catch (_eWc1) {}

  if (_k === "cyclone_wind") {
    let _cx = _sb_p.getInt("sb_core_x");
    let _cz = _sb_p.getInt("sb_core_z");
    let _ang = Math.random() * Math.PI * 2.0;
    let _rad = 14 + Math.random() * 14;
    _sb_p.putInt("sb_vortex_x", Math.floor(_cx + Math.cos(_ang) * _rad));
    _sb_p.putInt("sb_vortex_z", Math.floor(_cz + Math.sin(_ang) * _rad));
    _sb_p.putInt("sb_vortex_dx", (Math.random() < 0.5 ? -2 : 2));
    _sb_p.putInt("sb_vortex_dz", (Math.random() < 0.5 ? -2 : 2));
    _sb_emitAlert(_sb_srv, _sb_p, "warn", "§b§l[旋風氣旋警報] §f強對流旋風生成！露天站立會被§e旋風捲上高空§f（按住 §aShift 蹲伏§f 或進室內可穩住，§a不會破壞任何方塊§f）！");
  } else if (_k === "dense_fog") {
    _sb_emitAlert(_sb_srv, _sb_p, "warn", "§7§l[濃霧沙塵暴警報] §f能見度驟降（敵我鎖敵視距 -50%，僅照明彈與開火閃光例外）！配戴 §e夜視鏡／熱成像§f 或進入室內可免疫！");
  } else if (_k === "thunder_strike") {
    _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e§l[高壓雷暴警報] §f高空強雷持續劈落，未受「§a銅避雷針§f」保護的核心外圍護盾與露天目標可能遭高壓雷擊（§a不燒毀方塊§f）！");
  } else if (_k === "acid_storm") {
    _sb_emitAlert(_sb_srv, _sb_p, "warn", "§2§l[末日酸雨警報] §f高濃度腐蝕酸雨降臨！所有單位請立即撤入有屋頂遮蔽的門樓或堡壘建築！");
  } else if (_k === "ion_storm") {
    let _blkTicks = _sb_computeGridDisasterBlackoutTicks(_sb_p, _sb_nowT);
    let _blkSec = Math.max(1, Math.ceil(_blkTicks / 20));
    _sb_p.putInt("sb_power_blackout_until", _sb_nowT + _blkTicks);
    if (typeof _sb_setPowerLamps === "function" && _sb_p.getInt("sb_power_built_lv") > 0) {
      _sb_setPowerLamps(_sb_overworld, _sb_p, false);
    }
    let _pxI = _sb_p.getInt("sb_power_x");
    let _pyI = _sb_p.getInt("sb_power_y");
    let _pzI = _sb_p.getInt("sb_power_z");
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.deactivate hostile @a " + _pxI + " " + _pyI + " " + _pzI + " 1.0 0.72");
    if (typeof _sb_playRadioAlert === "function") {
      _sb_playRadioAlert(_sb_srv, "power_blackout");
    }
    _sb_emitAlert(
      _sb_srv,
      _sb_p,
      "crit",
      "§5§l[電網天災警報：離子電磁風暴] §f高空強電磁脈衝癱瘓基地主電網！§c基地 MFFS 力場護盾與所有自動防衛砲塔全面斷電停擺 " +
      _blkSec + " 秒§f（撐過秒數自動復電，或衝往基地電廠主控台手動緊急重啟提前復電）！"
    );
  }
  return _k;
}

function _nowOrTick(_now, _dur) {
  return _now + _dur;
}

function _sb_applyWeatherByDifficulty(_sb_srv, _sb_overworld, _sb_p, _sb_forceMode) {
  let _sb_diff = String(_sb_p.getString("sb_difficulty") || "standard").toLowerCase();
  let _sb_cfg = _sb_getDiffConfig(_sb_diff);
  let _fm = String(_sb_forceMode || "").trim().toLowerCase();
  if (_fm === "clear" || _fm === "calm") {
    return _sb_startWeatherDisaster(_sb_srv, _sb_overworld, _sb_p, "calm", 0, true);
  }
  let _alias = {
    fog: "dense_fog",
    dense_fog: "dense_fog",
    cyclone: "cyclone_wind",
    wind: "cyclone_wind",
    cyclone_wind: "cyclone_wind",
    thunder: "thunder_strike",
    lightning: "thunder_strike",
    thunder_strike: "thunder_strike",
    acid: "acid_storm",
    acid_storm: "acid_storm",
    ion: "ion_storm",
    ion_storm: "ion_storm",
    emp: "ion_storm",
    power_blackout: "ion_storm",
    grid_blackout: "ion_storm"
  };
  let _chosen = _alias[_fm] || _sb_pickWeightedWeather(_sb_cfg);
  return _sb_startWeatherDisaster(_sb_srv, _sb_overworld, _sb_p, _chosen, 1800, Boolean(_sb_forceMode));
}

function _sb_weatherTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  let _sb_diff = String(_sb_p.getString("sb_difficulty") || "standard").toLowerCase();
  let _sb_cfg = _sb_getDiffConfig(_sb_diff);
  let _sb_dayTime = Number(_sb_overworld.dayTime());
  let _sb_wDay = Math.floor(_sb_dayTime / 24000) + 1;
  let _sb_tod = _sb_dayTime % 24000;
  let _sb_isNight = (_sb_tod >= 12000);
  let _sb_state = String(_sb_p.getString("sb_weather_state") || "calm");
  let _sb_forced = (_sb_tick < _sb_p.getInt("sb_weather_forced_until"));

  // Daytime: stay calm and clear unless an OP manually triggered a weather test
  if (!_sb_isNight && !_sb_forced) {
    if (_sb_state !== "calm" || _sb_overworld.isRaining() || _sb_overworld.isThundering()) {
      _sb_overworld.setWeatherParameters(18000, 0, false, false);
      if (_sb_state !== "calm") {
        _sb_p.putString("sb_weather_state", "calm");
        _sb_p.putBoolean("sb_ion_storm_active", false);
        _sb_p.putInt("sb_weather_end_tick", 0);
        try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").setWeatherContext("calm"); } catch (_eWcD) {}
        _sb_emitAlert(_sb_srv, _sb_p, "info", "§e[星殞氣象] §f晨光破曉，夜間風暴消散，白天將維持風平浪靜。");
      }
    }
    // Telegraphed Bloodmoon warning during afternoon (tod >= 8000) before dusk
    if (_sb_tod >= 8000 && (_sb_wDay % 5 === 0 || _sb_p.getBoolean("sb_bloodmoon_force")) && _sb_p.getInt("sb_bm_telegraph_day") !== _sb_wDay) {
      _sb_p.putInt("sb_bm_telegraph_day", _sb_wDay);
      _sb_emitAlert(_sb_srv, _sb_p, "warn", "§4§l[血月異象預警] §c天際已染上深紅光暈，今晚將爆發「血月總攻」！請立即檢修防線彈藥並鎖閉城門！");
    }
    return;
  }

  // Relaxed difficulty never rolls random storms
  if (_sb_diff === "relaxed" && !_sb_forced) {
    if (_sb_state !== "calm" || _sb_overworld.isRaining() || _sb_overworld.isThundering()) {
      _sb_overworld.setWeatherParameters(18000, 0, false, false);
      _sb_p.putString("sb_weather_state", "calm");
    }
    return;
  }

  // Active CelesTech Weather Shield automatically dissipates vanilla rain/thunder & scheduled disasters
  if (!_sb_forced && _sb_isWeatherShieldOnline(_sb_srv, _sb_p)) {
    if (_sb_overworld.isRaining() || _sb_overworld.isThundering() || _sb_state !== "calm") {
      _sb_overworld.setWeatherParameters(24000, 0, false, false);
      _sb_p.putString("sb_weather_state", "calm");
      _sb_p.putInt("sb_weather_end_tick", 0);
      _sb_p.putString("sb_weather_plan_kind", "");
    }
    return;
  }

  // Expire active disaster when duration elapses
  let _sb_endTick = _sb_p.getInt("sb_weather_end_tick");
  if (_sb_state !== "calm" && _sb_endTick > 0 && _sb_tick >= _sb_endTick) {
    _sb_overworld.setWeatherParameters(18000, 0, false, false);
    _sb_p.putString("sb_weather_state", "calm");
    _sb_p.putInt("sb_weather_end_tick", 0);
    _sb_p.putInt("sb_weather_forced_until", 0);
    _sb_emitAlert(_sb_srv, _sb_p, "info", "§a[星殞氣象] §f氣象災害已逐漸平息，恢復平靜。");
    return;
  }

  // Random nightly storm roll (once per night starting Day 2)
  if (_sb_isNight && _sb_wDay >= 2 && _sb_state === "calm") {
    if (_sb_p.getInt("sb_weather_roll_day") !== _sb_wDay) {
      _sb_p.putInt("sb_weather_roll_day", _sb_wDay);
      if (Math.random() < Number(_sb_cfg.nightChance || 0)) {
        let _pick = _sb_pickWeightedWeather(_sb_cfg);
        let _startTod = 13000 + Math.floor(Math.random() * 6200);
        let _dur = 1200 + Math.floor(Math.random() * 1401);
        _sb_p.putString("sb_weather_plan_kind", _pick);
        _sb_p.putInt("sb_weather_plan_start_tod", _startTod);
        _sb_p.putInt("sb_weather_plan_dur", _dur);
      } else {
        _sb_p.putString("sb_weather_plan_kind", "");
      }
    }
    let _planKind = String(_sb_p.getString("sb_weather_plan_kind") || "");
    let _planStart = _sb_p.getInt("sb_weather_plan_start_tod");
    if (_planKind !== "" && _sb_tod >= _planStart) {
      let _planDur = Math.max(1200, _sb_p.getInt("sb_weather_plan_dur"));
      _sb_p.putString("sb_weather_plan_kind", "");
      _sb_startWeatherDisaster(_sb_srv, _sb_overworld, _sb_p, _planKind, _planDur, false);
    }
  }
}

function _sb_weatherEffectsTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_overworld) return;
  let _k = String(_sb_p.getString("sb_weather_state") || "calm");
  if (_k === "calm") return;
  let _players = _sb_srv.players;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  if (_sb_isWeatherShieldOnline(_sb_srv, _sb_p)) {
    if (_sb_overworld.isRaining() || _sb_overworld.isThundering()) {
      _sb_overworld.setWeatherParameters(24000, 0, false, false);
    }
    if (_sb_tick % 40 === 0 && _players) {
      for (let _wi = 0; _wi < _players.size(); _wi++) {
        let _wpl = _players.get(_wi);
        if (!_wpl || _wpl.isSpectator()) continue;
        if (Math.hypot(Number(_wpl.x) - _cx, Number(_wpl.z) - _cz) <= 120.0) {
          let _wpn = String(_wpl.scoreboardName);
          _sb_srv.runCommandSilent("effect clear " + _wpn + " minecraft:darkness");
          _sb_srv.runCommandSilent("effect clear " + _wpn + " minecraft:poison");
          if (_sb_tick % 120 === 0) {
            _sb_srv.runCommandSilent('title ' + _wpn + ' actionbar {"text":"【CelesTech 氣象護盾運作中】已消散風雨並攔截全部災害","color":"gold"}');
          }
        }
      }
    }
    return;
  }

  if (_k === "dense_fog" && _sb_tick % 20 === 0) {
    if (!_players) return;
    let _HPw = null;
    try { _HPw = _sb_cls("com.starfall.bridge.StarfallServerHotpaths"); } catch (_eHw1) {}
    let _MobEffInstW = _HPw ? _sb_cls("net.minecraft.world.effect.MobEffectInstance") : null;
    let _MobEffectsW = _HPw ? _sb_cls("net.minecraft.world.effect.MobEffects") : null;
    for (let _i = 0; _i < _players.size(); _i++) {
      let _pl = _players.get(_i);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _pn = String(_pl.scoreboardName);
      let _pxNum = Number(_pl.x);
      let _pyNum = Number(_pl.y) + 1.5;
      let _pzNum = Number(_pl.z);
      if (_HPw) {
        _HPw.spawnParticleCloud(_sb_overworld, "minecraft:campfire_cosy_smoke", _pxNum, _pyNum, _pzNum, 9.0, 3.0, 9.0, 0.01, 24);
        _HPw.spawnParticleCloud(_sb_overworld, "minecraft:ash", _pxNum, _pyNum, _pzNum, 11.0, 4.0, 11.0, 0.02, 36);
      } else {
        let _px = _pxNum.toFixed(1), _py = _pyNum.toFixed(1), _pz = _pzNum.toFixed(1);
        _sb_srv.runCommandSilent("particle minecraft:campfire_cosy_smoke " + _px + " " + _py + " " + _pz + " 9 3 9 0.01 24 force " + _pn);
        _sb_srv.runCommandSilent("particle minecraft:ash " + _px + " " + _py + " " + _pz + " 11 4 11 0.02 36 force " + _pn);
      }
      try {
        if (_overworldCanSeeSky(_sb_overworld, _pl) && !_sb_playerHasVisionGear(_pl) && !_pl.hasEffect("minecraft:night_vision")) {
          if (_MobEffInstW && _MobEffectsW) {
            _pl.addEffect(new _MobEffInstW(_MobEffectsW.DARKNESS, 80, 0, false, false));
          } else {
            _sb_srv.runCommandSilent("effect give " + _pn + " minecraft:darkness 4 0 true");
          }
          if (_sb_tick % 60 === 0) {
            _sb_srv.runCommandSilent('title ' + _pn + ' actionbar {"text":"【濃霧警報】能見度受阻！進入室內或配戴夜視／神經護目鏡可解除","color":"gray"}');
          }
        }
      } catch (_eFog) {}
    }
    return;
  }

  if (_k === "cyclone_wind") {
    let _vx = _sb_p.getInt("sb_vortex_x");
    let _vz = _sb_p.getInt("sb_vortex_z");
    let _vdx = _sb_p.getInt("sb_vortex_dx") || 1;
    let _vdz = _sb_p.getInt("sb_vortex_dz") || 1;
    if (_sb_tick % 40 === 0) {
      let _targetX = _cx;
      let _targetZ = _cz;
      if (_players && _players.size() > 0) {
        let _pick = _players.get(Math.floor(Math.random() * _players.size()));
        if (_pick && String(_pick.level.dimension) === "minecraft:overworld") {
          _targetX = Math.floor(Number(_pick.x));
          _targetZ = Math.floor(Number(_pick.z));
        }
      }
      _vdx = (_targetX > _vx ? 1 : -1) * (1 + Math.floor(Math.random() * 2)) + Math.floor(Math.random() * 3) - 1;
      _vdz = (_targetZ > _vz ? 1 : -1) * (1 + Math.floor(Math.random() * 2)) + Math.floor(Math.random() * 3) - 1;
      if (_vdx === 0 && _vdz === 0) _vdx = 2;
      _sb_p.putInt("sb_vortex_dx", _vdx);
      _sb_p.putInt("sb_vortex_dz", _vdz);
    }
    _vx += _vdx;
    _vz += _vdz;
    if (Math.abs(_vx - _cx) > 72) _vx = _cx + (_vx > _cx ? 50 : -50);
    if (Math.abs(_vz - _cz) > 72) _vz = _cz + (_vz > _cz ? 50 : -50);
    _sb_p.putInt("sb_vortex_x", _vx);
    _sb_p.putInt("sb_vortex_z", _vz);

    let _vy = _sb_findSurfaceY(_sb_overworld, _vx, _vz);
    let _HPc = null;
    try { _HPc = _sb_cls("com.starfall.bridge.StarfallServerHotpaths"); } catch (_eHc1) {}
    if (!_HPc || !_HPc.spawnVortexParticles(_sb_overworld, _vx, _vy, _vz, Number(_sb_tick))) {
      for (let _step = 0; _step < 14; _step++) {
        let _ang = (_sb_tick * 0.35) + (_step * 0.85);
        let _r = 1.2 + (_step * 0.24);
        let _px = (_vx + 0.5 + Math.cos(_ang) * _r).toFixed(1);
        let _py = (_vy + 0.6 + _step * 1.0).toFixed(1);
        let _pz = (_vz + 0.5 + Math.sin(_ang) * _r).toFixed(1);
        _sb_srv.runCommandSilent("particle minecraft:cloud " + _px + " " + _py + " " + _pz + " 0.3 0.2 0.3 0.02 3 force");
      }
    }
    if (_sb_tick % 20 === 0) {
      _sb_srv.runCommandSilent("playsound minecraft:item.elytra.flying weather @a " + _vx + " " + (_vy + 3) + " " + _vz + " 1.4 0.7");
    }

    if (_players) {
      let _MobEffInstC = _HPc ? _sb_cls("net.minecraft.world.effect.MobEffectInstance") : null;
      let _MobEffectsC = _HPc ? _sb_cls("net.minecraft.world.effect.MobEffects") : null;
      for (let _i = 0; _i < _players.size(); _i++) {
        let _pl = _players.get(_i);
        if (!_pl || _pl.isSpectator() || _pl.isCreative() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        try {
          if (_pl.getVehicle() != null) continue;
          if (!_overworldCanSeeSky(_sb_overworld, _pl)) continue;
          let _dx = Number(_pl.x) - (_vx + 0.5);
          let _dz = Number(_pl.z) - (_vz + 0.5);
          let _dist = Math.sqrt(_dx * _dx + _dz * _dz);
          let _pn = String(_pl.scoreboardName);
          let _sneak = false;
          try { _sneak = Boolean(_pl.isShiftKeyDown() || _pl.isCrouching()); } catch (_eSn) {}
          if (_dist <= 16.0) {
            if (_sneak) {
              _sb_srv.runCommandSilent('title ' + _pn + ' actionbar {"text":"【旋風氣旋】按住 Shift 成功蹲伏抵擋旋風！","color":"aqua"}');
            } else {
              let _safeD = Math.max(1.0, _dist);
              let _nx = _dx / _safeD;
              let _nz = _dz / _safeD;
              let _swirlX = (-_nz * 0.42) - (_nx * 0.14);
              let _swirlZ = (_nx * 0.42) - (_nz * 0.14);
              let _liftY = Math.min(0.86, 0.54 + ((16.0 - _dist) * 0.022));
              _pl.setDeltaMovement(_swirlX, _liftY, _swirlZ);
              _pl.hurtMarked = true;
              if (_MobEffInstC && _MobEffectsC) {
                _pl.addEffect(new _MobEffInstC(_MobEffectsC.SLOW_FALLING, 80, 0, false, false));
              } else {
                _sb_srv.runCommandSilent("effect give " + _pn + " minecraft:slow_falling 4 0 true");
              }
              _sb_srv.runCommandSilent('title ' + _pn + ' actionbar {"text":"【遭旋風捲起！】按住 Shift 蹲伏或躲入建築屋頂下！","color":"aqua","bold":true}');
            }
          } else if (_sb_tick % 40 === 0 && !_sneak) {
            let _gustAng = (_sb_tick * 0.1) + _i;
            let _curM = _pl.deltaMovement;
            _pl.setDeltaMovement(Number(_curM.x()) + Math.cos(_gustAng) * 0.28, Math.max(Number(_curM.y()), 0.24), Number(_curM.z()) + Math.sin(_gustAng) * 0.28);
            _pl.hurtMarked = true;
          }
        } catch (_eCyc) {}
      }
    }

    if (_sb_tick % 20 === 0) {
      try {
        if (_HPc) {
          _HPc.applyVortexSwirlToHostiles(_sb_overworld, _vx, _vy, _vz);
        } else {
          let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
          let _mBox = new _AABB(_vx - 14, _vy - 4, _vz - 14, _vx + 14, _vy + 16, _vz + 14);
          let _mList = _sb_overworld.getEntitiesWithin(_mBox);
          for (let _mi = 0; _mi < _mList.size(); _mi++) {
            let _ent = _mList.get(_mi);
            if (_sb_isHostileMob(_ent)) {
              let _mdx = Number(_ent.x) - (_vx + 0.5);
              let _mdz = Number(_ent.z) - (_vz + 0.5);
              let _md = Math.max(1.0, Math.sqrt(_mdx * _mdx + _mdz * _mdz));
              _ent.setDeltaMovement((-_mdz / _md) * 0.45, 0.62, (_mdx / _md) * 0.45);
              _ent.hurtMarked = true;
            }
          }
        }
      } catch (_eMobC) {}
    }
    return;
  }

  if (_k === "thunder_strike" && _sb_tick % 60 === 0) {
    let _ax = _cx;
    let _az = _cz;
    if (_players && _players.size() > 0) {
      let _pList = [];
      for (let _i = 0; _i < _players.size(); _i++) {
        let _cand = _players.get(_i);
        if (_cand && String(_cand.level.dimension) === "minecraft:overworld") _pList.push(_cand);
      }
      if (_pList.length > 0) {
        let _pickP = _pList[Math.floor(Math.random() * _pList.length)];
        _ax = Math.floor(Number(_pickP.x));
        _az = Math.floor(Number(_pickP.z));
      }
    }
    let _ang = Math.random() * Math.PI * 2.0;
    let _dist = 8 + Math.random() * 20;
    let _tx = Math.floor(_ax + Math.cos(_ang) * _dist);
    let _tz = Math.floor(_az + Math.sin(_ang) * _dist);
    if (Math.abs(_tx - _cx) <= 5 && Math.abs(_tz - _cz) <= 5) {
      _tx = _cx + 12;
    }
    let _ty = _sb_findSurfaceY(_sb_overworld, _tx, _tz);
    for (let _ci = 0; _ci < _sb_supplyCrates.length; _ci++) {
      let _sc = _sb_supplyCrates[_ci];
      if (Math.hypot(_tx - _sc.x, _tz - _sc.z) <= 12.0) return;
    }
    for (let _wi = 0; _wi < _sb_wildernessCrates.length; _wi++) {
      let _wc = _sb_wildernessCrates[_wi];
      if (Math.hypot(_tx - _wc.x, _tz - _wc.z) <= 12.0) return;
    }

    // Search 16m horizontally for a protective copper lightning rod
    let _rodPos = null;
    for (let _rx = _tx - 16; _rx <= _tx + 16 && !_rodPos; _rx += 2) {
      for (let _rz = _tz - 16; _rz <= _tz + 16 && !_rodPos; _rz += 2) {
        for (let _ry = _ty + 12; _ry >= _ty - 6; _ry--) {
          if (String(_sb_overworld.getBlock(_rx, _ry, _rz).id) === "minecraft:lightning_rod") {
            _rodPos = { x: _rx, y: _ry, z: _rz };
            break;
          }
        }
      }
    }

    if (_rodPos) {
      let _bolt = _sb_overworld.createEntity("minecraft:lightning_bolt");
      if (_bolt) {
        _bolt.setPosition(_rodPos.x + 0.5, _rodPos.y + 1.0, _rodPos.z + 0.5);
        try { _bolt.setVisualOnly(true); } catch (_eVo) {}
        _bolt.spawn();
      }
      _sb_srv.runCommandSilent("particle minecraft:electric_spark " + (_rodPos.x + 0.5) + " " + (_rodPos.y + 1.2) + " " + (_rodPos.z + 0.5) + " 0.8 0.8 0.8 0.2 24 force");
      if (_sb_tick - _sb_p.getInt("sb_last_rod_alert_tick") >= 300) {
        _sb_p.putInt("sb_last_rod_alert_tick", _sb_tick);
        _sb_emitAlert(_sb_srv, _sb_p, "info", "§e[避雷針攔截] §f基地銅避雷針成功導引高壓落雷，保護了周圍防線！");
      }
    } else {
      let _bolt2 = _sb_overworld.createEntity("minecraft:lightning_bolt");
      if (_bolt2) {
        _bolt2.setPosition(_tx + 0.5, _ty, _tz + 0.5);
        try { _bolt2.setVisualOnly(true); } catch (_eVo2) {}
        _bolt2.spawn();
      }
      _sb_srv.runCommandSilent("particle minecraft:electric_spark " + (_tx + 0.5) + " " + (_ty + 0.8) + " " + (_tz + 0.5) + " 1.5 1.0 1.5 0.25 32 force");
      try {
        let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
        let _sBox = new _AABB(_tx - 4.5, _ty - 2, _tz - 4.5, _tx + 4.5, _ty + 5, _tz + 4.5);
        let _sList = _sb_overworld.getEntitiesWithin(_sBox);
        for (let _si = 0; _si < _sList.size(); _si++) {
          let _ent = _sList.get(_si);
          let _eid = String(_ent.type || "");
          if (_eid === "minecraft:player" && _overworldCanSeeSky(_sb_overworld, _ent)) {
            _ent.attack(_sb_overworld.damageSources().magic(), 4.0);
          } else if (_sb_isHostileMob(_ent)) {
            _ent.attack(_sb_overworld.damageSources().magic(), 8.0);
          }
        }
      } catch (_eDmg) {}
      if (_sb_tick - _sb_p.getInt("sb_last_rod_alert_tick") >= 300) {
        _sb_p.putInt("sb_last_rod_alert_tick", _sb_tick);
        _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e[高壓落雷警告] §f強雷落於基地外圍！所幸未直接接觸核心（核心僅受怪物實體觸碰扣血）；放置「§a銅避雷針§f」可 100% 導引吸收！");
      }
    }
    return;
  }

  if (_k === "ion_storm" && _sb_tick % 40 === 0) {
    if (_players) {
      for (let _ii = 0; _ii < _players.size(); _ii++) {
        let _ipl = _players.get(_ii);
        if (!_ipl || _ipl.isSpectator() || String(_ipl.level.dimension) !== "minecraft:overworld") continue;
        if (_sb_tick % 80 === 0) {
          _sb_srv.runCommandSilent('title ' + String(_ipl.scoreboardName) + ' actionbar {"text":"【離子干擾風暴】電離脈衝阻斷全部空中支援與敵軍迫砲導引","color":"light_purple"}');
        }
      }
    }
    return;
  }

  if (_k === "acid_storm" && _sb_tick % 40 === 0 && _players) {
    for (let _i = 0; _i < _players.size(); _i++) {
      let _pl = _players.get(_i);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      try {
        if (_overworldCanSeeSky(_sb_overworld, _pl)) {
          _sb_emitAlert(_sb_srv, _sb_p, "warn", "§2[酸雨腐蝕] §f暴露於末日酸雨中！請盡速進入有屋頂/牆體遮蔽的室內！", _pl);
          let _pn = String(_pl.scoreboardName);
          _sb_srv.runCommandSilent("effect give " + _pn + " minecraft:poison 5 0 false");
          _sb_srv.runCommandSilent("effect give " + _pn + " minecraft:weakness 7 0 false");
        }
      } catch (_eAc) {}
    }
  }
}

function _overworldCanSeeSky(_sb_overworld, _sb_ent) {
  try {
    return Boolean(_sb_overworld.canSeeSky(_sb_ent.blockPosition()));
  } catch (_e) {
    return false;
  }
}

function _sb_pickRingCoord(_sb_cx, _sb_cz, _sb_minR, _sb_maxR) {
  let _sb_ang = Math.random() * Math.PI * 2.0;
  let _sb_rad = _sb_minR + Math.random() * (_sb_maxR - _sb_minR);
  return {
    x: Math.floor(_sb_cx + Math.cos(_sb_ang) * _sb_rad),
    z: Math.floor(_sb_cz + Math.sin(_sb_ang) * _sb_rad)
  };
}

function _sb_findPerimeterWater(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  let _sb_radii = [20, 28, 36, 42];
  for (let _sb_rIdx = 0; _sb_rIdx < _sb_radii.length; _sb_rIdx++) {
    let _sb_rad = _sb_radii[_sb_rIdx];
    for (let _sb_step = 0; _sb_step < 12; _sb_step++) {
      let _sb_ang = (_sb_step / 12.0) * Math.PI * 2.0;
      let _sb_wx = Math.floor(_sb_cx + Math.cos(_sb_ang) * _sb_rad);
      let _sb_wz = Math.floor(_sb_cz + Math.sin(_sb_ang) * _sb_rad);
      let _sb_yMax = Math.min(140, _sb_cy + 16);
      let _sb_yMin = Math.max(48, _sb_cy - 20);
      for (let _sb_wy = _sb_yMax; _sb_wy >= _sb_yMin; _sb_wy--) {
        let _sb_id = String(_sb_lvl.getBlock(_sb_wx, _sb_wy, _sb_wz).id);
        if (_sb_id === "minecraft:water") {
          return { x: _sb_wx, y: _sb_wy + 1, z: _sb_wz, isWater: true };
        }
      }
    }
  }
  let _sb_fallback = _sb_pickRingCoord(_sb_cx, _sb_cz, 20, 36);
  return {
    x: _sb_fallback.x,
    y: _sb_findSurfaceY(_sb_lvl, _sb_fallback.x, _sb_fallback.z),
    z: _sb_fallback.z,
    isWater: false
  };
}

function _sb_equipMainHand(_sb_mob, _sb_itemId) {
  try {
    let _sb_handClass = _sb_cls("net.minecraft.world.InteractionHand");
    _sb_mob.setItemInHand(_sb_handClass.MAIN_HAND, Item.of(_sb_itemId));
  } catch (_sb_handErr) {
    try {
      let _sb_slotClass = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
      _sb_mob.setItemSlot(_sb_slotClass.MAINHAND, Item.of(_sb_itemId));
    } catch (_sb_slotErr) {}
  }
}

function _sb_spawnTriMob(_sb_lvl, _sb_entityId, _sb_x, _sb_y, _sb_z, _sb_tags, _sb_cx, _sb_cy, _sb_cz, _sb_equipItem) {
  let _sb_mob = _sb_lvl.createEntity(_sb_entityId);
  if (!_sb_mob) return null;
  _sb_mob.setPosition(_sb_x + 0.5, _sb_y, _sb_z + 0.5);
  for (let _sb_t = 0; _sb_t < _sb_tags.length; _sb_t++) {
    _sb_mob.addTag(_sb_tags[_sb_t]);
  }
  try { _sb_mob.setPersistenceRequired(); } catch (_ePers) {}
  if (_sb_equipItem) {
    _sb_equipMainHand(_sb_mob, _sb_equipItem);
  }
  try {
    let _sb_attrClass = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
    let _sb_fr = _sb_mob.getAttribute(_sb_attrClass.FOLLOW_RANGE);
    if (_sb_fr && _sb_fr.getBaseValue() < 128.0) {
      _sb_fr.setBaseValue(128.0);
    }
    let _srvMob = _sb_lvl.server;
    let _pMob = _srvMob ? _srvMob.persistentData : null;
    let _diffId = _pMob ? String(_pMob.getString("sb_difficulty") || "standard") : "standard";
    let _dCfg = (typeof _sb_getDiffConfig === "function") ? _sb_getDiffConfig(_diffId) : { mobHpMult: 1.0 };
    let _mobHpMult = Number(_dCfg.mobHpMult || 1.0);
    let _dayM = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
    let _isElite = (_sb_entityId.indexOf("mutantmonsters:") === 0 || _sb_entityId.indexOf("undead_revamp2:") === 0);
    let _curveOk = false;
    try {
      let _HPc = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
      _curveOk = Boolean(_HPc.applyDayMobCurve(_sb_mob, _dayM, _mobHpMult, _isElite));
    } catch (_eCurve) {}
    if (!_curveOk) {
      let _dayScale = 1.0 + Math.min(1.4, Math.max(0, _dayM - 1) * 0.06);
      let _isApex = _sb_tags.indexOf("sb_apex_boss") !== -1 || _sb_tags.indexOf("sb_citadel_boss") !== -1;
      if (!_isApex && _dayM >= 2) {
        let _hpAttr = _sb_mob.getAttribute(_sb_attrClass.MAX_HEALTH);
        if (_hpAttr) {
          let _newHp = Math.min(1024, Math.max(16, Math.round(_hpAttr.getBaseValue() * _dayScale * _mobHpMult)));
          _hpAttr.setBaseValue(_newHp);
          _sb_mob.setHealth(_newHp);
        }
      }
    }
  } catch (_sb_attrErr) {}
  let _waveChunkOk = false;
  let _HPw = null;
  try {
    _HPw = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    let _mbp = _sb_mob.blockPosition();
    _waveChunkOk = Boolean(_HPw.ensureWaveChunkAccessible(
      _sb_lvl, Number(_mbp.getX()), Number(_mbp.getY()), Number(_mbp.getZ())
    ));
  } catch (_eWaveTkt) {
    _waveChunkOk = false;
  }
  if (!_waveChunkOk) {
    try { _sb_mob.discard(); } catch (_eDiscPre) {}
    return null;
  }
  try {
    if (_HPw) _HPw.beginWaveSpawn();
    _sb_mob.spawn();
  } finally {
    try { if (_HPw) _HPw.endWaveSpawn(); } catch (_eEndWs) {}
  }
  _sb_hostileCacheTick = -1;
  let _addedOk = (typeof _sb_mob.isAddedToLevel === "function") ? Boolean(_sb_mob.isAddedToLevel()) : true;
  if (!_addedOk || !_sb_mob.isAlive() || (_sb_mob.isRemoved && _sb_mob.isRemoved())) {
    try { _sb_mob.discard(); } catch (_eDiscPost) {}
    return null;
  }
  try { if (_HPw) _HPw.trackSpawnedWaveEntity(_sb_lvl, _sb_mob); } catch (_eTrkWs) {}
  try {
    _sb_mob.getNavigation().moveTo(_sb_cx + 1.5, _sb_cy, _sb_cz + 0.5, 1.15);
  } catch (_sb_navErr) {}
  return _sb_mob;
}

var _sb_hostileCacheTick = -1;
var _sb_hostileCacheCount = 0;

function _sb_isHostileEnemy(_sb_ent) {
  if (!_sb_ent || !_sb_ent.isAlive()) return false;
  try {
    return Boolean((typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallServerHotpaths") : _sb_cls("com.starfall.bridge.StarfallServerHotpaths")).isHostileEnemy(_sb_ent));
  } catch (_eJavaHe) {}
  let _sb_livingCls = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.world.entity.LivingEntity") : _sb_cls("net.minecraft.world.entity.LivingEntity");
  if (!(_sb_ent instanceof _sb_livingCls)) return false;
  let _sb_eid = String(_sb_ent.type);
  if (
    _sb_eid.indexOf("tacz_turrets:") === 0 ||
    _sb_eid.indexOf("easy_npc:") === 0 ||
    _sb_eid === "minecraft:villager" ||
    _sb_eid === "minecraft:iron_golem" ||
    _sb_eid === "undead_revamp2:propball_1" ||
    _sb_eid === "undead_revamp2:crackleball" ||
    _sb_eid === "undead_revamp2:weakspot"
  ) {
    return false;
  }
  if (
    _sb_isFlyingMobId(_sb_eid) ||
    _sb_eid === "minecraft:slime" ||
    _sb_eid === "minecraft:magma_cube" ||
    _sb_eid.indexOf("undead_revamp2:") === 0 ||
    _sb_eid.indexOf("mutantmonsters:") === 0
  ) {
    return true;
  }
  try {
    let _sb_enemyCls = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.world.entity.monster.Enemy") : _sb_cls("net.minecraft.world.entity.monster.Enemy");
    if (_sb_ent instanceof _sb_enemyCls) return true;
  } catch (_eEn) {}
  return _sb_isHostileMob(_sb_ent);
}

function _sb_computeThreat8020Ratio(_sb_dayNum, _sb_p) {
  let _d = Math.max(1, Number(_sb_dayNum || 1));
  let _dayNorm = Math.min(1.0, (_d - 1) / 30.0);
  if (!_sb_p) {
    return { ratio: _dayNorm, score: Math.round(_dayNorm * 100), baseAndOutpostNorm: _dayNorm, dayNorm: _dayNorm };
  }
  let _wallLv = Math.max(1, Math.min(5, Number(_sb_p.getInt("sb_wall_lv") || 1)));
  let _pwrLv = Math.max(1, Math.min(5, Number(_sb_p.getInt("sb_power_lv") || 1)));
  let _baseNorm = ((_wallLv - 1) / 4.0 + (_pwrLv - 1) / 4.0) * 0.5;
  let _opFriendly = 0;
  let _opStarterFriendly = 0;
  let _opTotal = 0;
  try {
    if (typeof _sb_buildWarfrontOutpostList === "function") {
      let _ops = _sb_buildWarfrontOutpostList(_sb_p);
      if (Array.isArray(_ops) && _ops.length > 0) {
        _opTotal = _ops.length;
        for (let _i = 0; _i < _ops.length; _i++) {
          if (String(_ops[_i].defOwner) === "friendly") _opStarterFriendly++;
          if (String(_ops[_i].owner) === "friendly") _opFriendly++;
        }
      }
    }
  } catch (_eOpT) {}
  let _extraCaptured = Math.max(0, _opFriendly - _opStarterFriendly);
  let _capturableTotal = Math.max(1, _opTotal - _opStarterFriendly);
  let _opNorm = (_opTotal > _opStarterFriendly) ? Math.min(1.0, _extraCaptured / _capturableTotal) : 0.0;
  let _baseAndOutpostNorm = Math.max(0.0, Math.min(1.0, _baseNorm * 0.55 + _opNorm * 0.45));
  // 80% base level + newly captured outposts, 20% elapsed days (0 on fresh Lv1 base with no captures)
  let _ratio = (_baseAndOutpostNorm <= 0.0) ? 0.0 : Math.max(0.0, Math.min(1.0, _baseAndOutpostNorm * 0.80 + _dayNorm * 0.20));
  let _score = (_baseAndOutpostNorm <= 0.0) ? 0 : Math.round(_ratio * 100);
  try { _sb_p.putInt("sb_threat_score", _score); } catch (_ePutTs) {}
  return { ratio: _ratio, score: _score, baseAndOutpostNorm: _baseAndOutpostNorm, dayNorm: _dayNorm };
}

function _sb_getDayStageConfig(_sb_dayNum, _sb_pOpt) {
  let _sb_d = Math.max(1, Number(_sb_dayNum || 1));
  let _st = null;
  if (_sb_d === 1) {
    _st = { id: 1, name: "初期警戒 (緩慢前哨屍群)", mobCap: 14, waveSize: 6, nightQuota: 18, allowAir: false, allowSea: false, allowGuns: false, allowMutant: false, allowLightUndead: false, allowMidUndead: false, allowHeavyUndead: false };
  } else if (_sb_d <= 3) {
    _st = { id: 1, name: "初期警戒 (緩慢前哨屍群)", mobCap: 18, waveSize: 8, nightQuota: 30, allowAir: false, allowSea: false, allowGuns: false, allowMutant: false, allowLightUndead: false, allowMidUndead: false, allowHeavyUndead: false };
  } else if (_sb_d <= 7) {
    _st = { id: 2, name: "腐蝕擴散 (輕裝特感小隊)", mobCap: 24, waveSize: 10, nightQuota: 54, allowAir: false, allowSea: false, allowGuns: false, allowMutant: false, allowLightUndead: true, allowMidUndead: false, allowHeavyUndead: false };
  } else if (_sb_d <= 10) {
    _st = { id: 3, name: "特感增援 (中階突破陣線)", mobCap: 30, waveSize: 12, nightQuota: 80, allowAir: false, allowSea: false, allowGuns: false, allowMutant: false, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: false };
  } else if (_sb_d <= 14) {
    _st = { id: 4, name: "制空威脅 (立體特感壓境)", mobCap: 38, waveSize: 14, nightQuota: 110, allowAir: true, allowSea: true, allowGuns: false, allowMutant: false, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: true };
  } else if (_sb_d === 15) {
    _st = { id: 5, name: "武裝突變 (突變異種先鋒)", mobCap: 38, waveSize: 16, nightQuota: 130, allowAir: true, allowSea: true, allowGuns: true, allowMutant: true, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: true };
  } else if (_sb_d <= 30) {
    _st = { id: 5, name: "武裝突變 (重裝異變軍團)", mobCap: 48, waveSize: 18, nightQuota: 160, allowAir: true, allowSea: true, allowGuns: true, allowMutant: true, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: true };
  } else if (_sb_d <= 60) {
    _st = { id: 6, name: "鋼鐵圍城 (重甲精銳屍潮)", mobCap: 56, waveSize: 20, nightQuota: 185, allowAir: true, allowSea: true, allowGuns: true, allowMutant: true, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: true };
  } else if (_sb_d <= 99) {
    _st = { id: 7, name: "煉獄總攻 (高壓破防軍團)", mobCap: 64, waveSize: 22, nightQuota: 210, allowAir: true, allowSea: true, allowGuns: true, allowMutant: true, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: true };
  } else {
    _st = { id: 8, name: "全面末日 (終極apex軍團)", mobCap: 68, waveSize: 24, nightQuota: 240, allowAir: true, allowSea: true, allowGuns: true, allowMutant: true, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: true };
  }
  if (_sb_pOpt) {
    let _t8020 = _sb_computeThreat8020Ratio(_sb_d, _sb_pOpt);
    let _mult = (_t8020.score > 0) ? (0.85 + _t8020.ratio * 0.45) : 1.0;
    _st.mobCap = Math.min(68, Math.max(12, Math.round(_st.mobCap * _mult)));
    _st.waveSize = Math.min(28, Math.max(5, Math.round(_st.waveSize * _mult)));
    _st.nightQuota = Math.max(14, Math.round(_st.nightQuota * _mult));
    _st.threatScore = _t8020.score;
  }
  return _st;
}

function _sb_getActivePlayerCount(_sb_srv, _sb_p) {
  if (_sb_p && _sb_p.contains("sb_test_player_count")) {
    let _tp = _sb_p.getInt("sb_test_player_count");
    if (_tp > 0) return _tp;
  }
  let _cnt = 0;
  try {
    let _pls = _sb_srv ? _sb_srv.players : null;
    if (_pls) {
      for (let _i = 0; _i < _pls.size(); _i++) {
        let _pl = _pls.get(_i);
        if (_pl && !_pl.isSpectator()) _cnt++;
      }
    }
  } catch (_eApc) {}
  return Math.max(1, _cnt);
}

function _sb_getPlayerMobScale(_sb_srv, _sb_p, _sb_overrideCount) {
  let _n = Math.max(1, Number(_sb_overrideCount || _sb_getActivePlayerCount(_sb_srv, _sb_p) || 1));
  let _qMult = (_n <= 1) ? 1.0 : Math.min(2.5, 1.0 + (_n - 1) * 0.35);
  let _cMult = Math.min(1.8, 1.0 + (_n - 1) * 0.25);
  let _bMult = 1.0 + Math.min(1.5, (_n - 1) * 0.35);
  return {
    players: _n,
    quotaMult: Math.round(_qMult * 100) / 100,
    capMult: Math.round(_cMult * 100) / 100,
    bossHpMult: Math.round(_bMult * 100) / 100
  };
}

function _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p, _sb_overrideCount) {
  let _base = _sb_getDayStageConfig(_sb_dayNum, _sb_p);
  let _sc = _sb_getPlayerMobScale(_sb_srv, _sb_p, _sb_overrideCount);
  let _diffId = _sb_p ? String(_sb_p.getString("sb_difficulty") || "standard").toLowerCase() : "standard";
  let _diffFactor = (_diffId === "apocalypse") ? 1.55 : ((_diffId === "nightmare") ? 1.25 : ((_diffId === "relaxed") ? 0.85 : 1.0));
  let _bmFactor = ((Number(_sb_dayNum || 1) % 5 === 0) || (_sb_p && _sb_p.getBoolean("sb_bloodmoon_force"))) ? 1.25 : 1.0;
  let _rawDesiredCap = Math.round(_base.mobCap * _sc.capMult * _diffFactor * _bmFactor);
  let _cappedMobCap = Math.min(68, Math.max(_base.mobCap, Math.round(_base.mobCap * _sc.capMult)));
  let _overflowPct = (_rawDesiredCap > _cappedMobCap && (Number(_sb_dayNum || 1) > 3 || Number(_base.threatScore || 0) > 0))
    ? Math.min(200, Math.round(((_rawDesiredCap - _cappedMobCap) / Math.max(14, _cappedMobCap)) * 100))
    : 0;
  return {
    id: _base.id,
    name: _base.name,
    baseMobCap: _base.mobCap,
    rawDesiredCap: _rawDesiredCap,
    mobCap: _cappedMobCap,
    overflowPct: _overflowPct,
    waveSize: Math.min(32, Math.max(_base.waveSize, Math.round(_base.waveSize * _sc.quotaMult))),
    nightQuota: Math.max(_base.nightQuota, Math.round(_base.nightQuota * _sc.quotaMult)),
    allowAir: _base.allowAir,
    allowSea: _base.allowSea,
    allowGuns: _base.allowGuns,
    allowMutant: _base.allowMutant,
    allowLightUndead: _base.allowLightUndead,
    allowMidUndead: _base.allowMidUndead,
    allowHeavyUndead: _base.allowHeavyUndead,
    threatScore: Number(_base.threatScore || 0),
    playerCount: _sc.players,
    quotaMult: _sc.quotaMult,
    capMult: _sc.capMult
  };
}

function _sb_getEffectiveNightQuota(_sb_dayNum, _sb_srv, _sb_p, _sb_overrideCount) {
  let _st = _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p, _sb_overrideCount);
  return Math.round(_st.nightQuota * ((Number(_sb_dayNum || 1) % 5 === 0) ? 1.4 : 1.0));
}

function _sb_isFlyingMobId(_sb_eid) {
  return (
    _sb_eid === "minecraft:phantom" ||
    _sb_eid === "minecraft:blaze" ||
    _sb_eid === "minecraft:ghast" ||
    _sb_eid === "minecraft:vex" ||
    _sb_eid === "undead_revamp2:thespectre" ||
    _sb_eid === "undead_revamp2:thesomnolence"
  );
}

var _sb_lightUndeadSet = {
  "undead_revamp2:neocrorines": true,
  "undead_revamp2:thesmoker": true,
  "undead_revamp2:thehunter": true,
  "undead_revamp2:thespitter": true
};

var _sb_heavyUndeadSet = {
  "undead_revamp2:theheavy": true,
  "undead_revamp2:thehorrors": true,
  "undead_revamp2:thehorrorsdecoys": true,
  "undead_revamp2:bigsucker": true,
  "undead_revamp2:thebeartamer": true,
  "undead_revamp2:theimmortal": true,
  "undead_revamp2:invisiimmortal": true,
  "undead_revamp2:thepregnant": true,
  "undead_revamp2:slaveman": true,
  "undead_revamp2:thedungeon": true,
  "undead_revamp2:lechery": true,
  "undead_revamp2:invisilehcery": true
};

function _sb_isMobAllowedForDay(_sb_eid, _sb_dayNum) {
  if (_sb_eid === "undead_revamp2:propball_1" || _sb_eid === "undead_revamp2:crackleball" || _sb_eid === "undead_revamp2:weakspot") {
    return true;
  }
  let _sb_st = _sb_getDayStageConfig(_sb_dayNum);
  if (!_sb_st.allowAir && _sb_isFlyingMobId(_sb_eid)) return false;
  if (!_sb_st.allowSea && (_sb_eid === "minecraft:guardian" || _sb_eid === "minecraft:elder_guardian")) return false;
  if (!_sb_st.allowMutant && _sb_eid.indexOf("mutantmonsters:") === 0) return false;
  if (_sb_eid.indexOf("undead_revamp2:") === 0) {
    if (!_sb_st.allowLightUndead) return false;
    if (!_sb_st.allowMidUndead && !_sb_lightUndeadSet[_sb_eid]) return false;
    if (!_sb_st.allowHeavyUndead && _sb_heavyUndeadSet[_sb_eid]) return false;
  }
  if (_sb_dayNum <= 3) {
    if (
      _sb_eid === "minecraft:witch" ||
      _sb_eid === "minecraft:enderman" ||
      _sb_eid === "minecraft:pillager" ||
      _sb_eid === "minecraft:vindicator" ||
      _sb_eid === "minecraft:evoker" ||
      _sb_eid === "minecraft:ravager"
    ) {
      return false;
    }
  }
  return true;
}

// Removed early gun mob disarming per B-04 (stubbed no-op for legacy core callers)
function _sb_disarmEarlyGunMob(_sb_mob, _sb_dayNum) {
  return false;
}

function _sb_countNearHostiles(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_tick) {
  if (_sb_hostileCacheTick >= 0 && Math.abs(_sb_tick - _sb_hostileCacheTick) <= 4) {
    return _sb_hostileCacheCount;
  }
  let _sb_cnt = 0;
  let _javaOk = false;
  try {
    let _HP = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallServerHotpaths") : _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    _sb_cnt = Number(_HP.countNearHostiles(_sb_lvl, _sb_cx, _sb_cy, _sb_cz));
    _javaOk = true;
  } catch (_eJavaCnt) {}
  if (!_javaOk) {
    try {
      let _sb_boxClass = _sb_cls("net.minecraft.world.phys.AABB");
      let _sb_sr = 144;
      try { _sb_sr = _sb_getHostileScanR(_sb_lvl.server.persistentData); } catch (_eSr) {}
      let _sb_scanBox = new _sb_boxClass(_sb_cx - _sb_sr, _sb_cy - 24, _sb_cz - _sb_sr, _sb_cx + _sb_sr, _sb_cy + 96, _sb_cz + _sb_sr);
      let _sb_list = _sb_lvl.getEntitiesWithin(_sb_scanBox);
      for (let _i = 0; _i < _sb_list.size(); _i++) {
        let _ent = _sb_list.get(_i);
        if (!_sb_isHostileEnemy(_ent)) continue;
        if (_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss") || _ent.tags.contains("sb_lane_enemy") || _ent.tags.contains("sb_cap_defender") || _ent.tags.contains("sb_contract_target") || _ent.tags.contains("sb_bm_sapper") || _ent.tags.contains("sb_forced_tri_wave"))) continue;
        _sb_cnt++;
      }
    } catch (_eCnt) {}
  }
  _sb_hostileCacheTick = _sb_tick;
  _sb_hostileCacheCount = _sb_cnt;
  return _sb_cnt;
}

function _sb_enforceStageMobCap(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_overworld || !_sb_p) {
    return { count: 0, cap: 14, stage: _sb_getScaledStageConfig(1, _sb_srv, _sb_p), dayNum: 1, isNight: false };
  }
  let _sb_dayTime = Number(_sb_overworld.dayTime());
  let _sb_dayNum = Math.floor(_sb_dayTime / 24000) + 1;
  let _sb_isNight = (_sb_dayTime % 24000) >= 12000;
  let _sb_stage = _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p);
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_liveCount = -1;
  try {
    let _HP = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallServerHotpaths") : _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    _sb_liveCount = Number(_HP.enforceStageMobCap(
      _sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_stage.mobCap, _sb_dayNum,
      Boolean(_sb_stage.allowAir), Boolean(_sb_stage.allowSea), Boolean(_sb_stage.allowMutant),
      Boolean(_sb_stage.allowLightUndead), Boolean(_sb_stage.allowMidUndead), Boolean(_sb_stage.allowHeavyUndead)
    ));
  } catch (_eJavaCap) {
    _sb_liveCount = -1;
  }
  if (_sb_liveCount < 0) {
    let _sb_kept = [];
    try {
      let _sb_AABB = _sb_cls("net.minecraft.world.phys.AABB");
      let _sb_box = new _sb_AABB(_sb_cx - 144, _sb_cy - 24, _sb_cz - 144, _sb_cx + 144, _sb_cy + 96, _sb_cz + 144);
      let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
      let _sb_players = _sb_srv ? _sb_srv.players : null;
      for (let _i = 0; _i < _sb_list.size(); _i++) {
        let _ent = _sb_list.get(_i);
        if (!_sb_isHostileEnemy(_ent)) continue;
        if (_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss") || _ent.tags.contains("sb_lane_enemy") || _ent.tags.contains("sb_cap_defender") || _ent.tags.contains("sb_contract_target") || _ent.tags.contains("sb_bm_sapper") || _ent.tags.contains("sb_forced_tri_wave"))) continue;
        if (!_sb_isMobAllowedForDay(String(_ent.type), _sb_dayNum)) {
          _ent.discard();
          continue;
        }
        let _ex = Number(_ent.x);
        let _ez = Number(_ent.z);
        let _distCoreSq = (_ex - _sb_cx) * (_ex - _sb_cx) + (_ez - _sb_cz) * (_ez - _sb_cz);
        let _nearPlayer = false;
        if (_sb_players) {
          for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
            let _pl = _sb_players.get(_pi);
            if (!_pl || _pl.isSpectator()) continue;
            if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
            let _pdx = _ex - Number(_pl.x);
            let _pdz = _ez - Number(_pl.z);
            if ((_pdx * _pdx + _pdz * _pdz) <= (14 * 14)) {
              _nearPlayer = true;
              break;
            }
          }
        }
        _sb_kept.push({ ent: _ent, distCoreSq: _distCoreSq, nearPlayer: _nearPlayer });
      }
      if (_sb_kept.length > _sb_stage.mobCap) {
        _sb_kept.sort((_a, _b) => {
          if (_a.nearPlayer !== _b.nearPlayer) return _a.nearPlayer ? 1 : -1;
          return _b.distCoreSq - _a.distCoreSq;
        });
        let _excess = _sb_kept.length - _sb_stage.mobCap;
        for (let _ei = 0; _ei < _excess; _ei++) {
          try { _sb_kept[_ei].ent.discard(); } catch (_eDisc) {}
        }
        _sb_kept.splice(0, _excess);
      }
    } catch (_eEnf) {}
    _sb_liveCount = _sb_kept.length;
  }
  if (_sb_srv) {
    _sb_hostileCacheTick = Number(_sb_srv.tickCount);
  }
  _sb_hostileCacheCount = _sb_liveCount;
  try {
    _sb_p.putInt("sb_night_active_cap", _sb_stage.mobCap);
    _sb_p.putInt("sb_night_active_last", _sb_liveCount);
    _sb_p.putInt("sb_horde_overflow_pct", Number(_sb_stage.overflowPct || 0));
  } catch (_eNac) {}
  return { count: _sb_liveCount, cap: _sb_stage.mobCap, stage: _sb_stage, dayNum: _sb_dayNum, isNight: _sb_isNight };
}

function _sb_getStageMobReport(_sb_srv, _sb_overworld, _sb_p) {
  let _dayTime = _sb_overworld ? Number(_sb_overworld.dayTime()) : 0;
  let _dayNum = Math.max(1, Math.floor(_dayTime / 24000) + 1);
  let _st = _sb_getScaledStageConfig(_dayNum, _sb_srv, _sb_p);
  let _cap = (_sb_p && _sb_p.contains("sb_night_active_cap")) ? _sb_p.getInt("sb_night_active_cap") : _st.mobCap;
  let _last = (_sb_p && _sb_p.contains("sb_night_active_last")) ? _sb_p.getInt("sb_night_active_last") : 0;
  return {
    dayNum: _dayNum,
    stageId: _st.id,
    stageName: _st.name,
    cap: _cap,
    last: _last
  };
}

function _sb_highlightBaseThreats(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum) {
  if (!_sb_overworld || !_sb_p) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  try {
    let _HP = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallServerHotpaths") : _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    _HP.highlightBaseThreats(_sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_dayNum);
    return;
  } catch (_eJavaHl) {}
  try {
    let _sb_AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _sb_MobEffInst = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
    let _sb_MobEffects = _sb_cls("net.minecraft.world.effect.MobEffects");
    let _sb_box = new _sb_AABB(_sb_cx - 72, _sb_cy - 24, _sb_cz - 72, _sb_cx + 72, _sb_cy + 48, _sb_cz + 72);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (!_sb_isHostileEnemy(_ent)) continue;
      if (_sb_dayNum <= 10 && _sb_isFlyingMobId(String(_ent.type)) && !(_ent.tags && (_ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss") || _ent.tags.contains("sb_forced_tri_wave")))) {
        _ent.discard();
        continue;
      }
      let _isElHl = (typeof _sb_isSpecialInfected === "function" && _sb_isSpecialInfected(_ent)) ||
        Number(_ent.maxHealth || 0) >= 80 ||
        Boolean(_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_boss")));
      if (_isElHl) {
        try {
          _ent.addEffect(new _sb_MobEffInst(_sb_MobEffects.GLOWING, 60, 0, false, false));
        } catch (_eGl) {}
      }
    }
  } catch (_eHL) {}
}

function _sb_retreatDaytimeSurfaceMobs(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_overworld || !_sb_p) return 0;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  try {
    let _HP = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallServerHotpaths") : _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    return Number(_HP.retreatDaytimeSurfaceMobs(_sb_overworld, _sb_cx, _sb_cy, _sb_cz));
  } catch (_eJavaRet) {}
  let _sb_retreated = 0;
  try {
    let _sb_AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _sb_box = new _sb_AABB(_sb_cx - 144, _sb_cy - 12, _sb_cz - 144, _sb_cx + 144, _sb_cy + 96, _sb_cz + 144);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (!_sb_isHostileEnemy(_ent)) continue;
      if (_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss") || _ent.tags.contains("sb_lane_enemy") || _ent.tags.contains("sb_cap_defender") || _ent.tags.contains("sb_contract_target") || _ent.tags.contains("sb_bm_sapper") || _ent.tags.contains("sb_forced_tri_wave"))) continue;
      let _isSurface = Number(_ent.y) >= (_sb_cy - 10);
      if (!_isSurface) {
        try { _isSurface = Boolean(_sb_overworld.canSeeSky(_ent.blockPosition())); } catch (_eSky) {}
      }
      if (_isSurface) {
        if (_sb_retreated < 8) {
          _sb_srv.runCommandSilent("particle minecraft:poof " + Number(_ent.x).toFixed(1) + " " + (Number(_ent.y) + 1.0).toFixed(1) + " " + Number(_ent.z).toFixed(1) + " 0.3 0.4 0.3 0.02 6 force");
        }
        _ent.discard();
        _sb_retreated++;
      }
    }
  } catch (_eRet) {}
  return _sb_retreated;
}

function _sb_getEffectiveOuterR(_sb_p) {
  // No legacy 70m cap: the octagonal Master Compound has sb_base_outer_r = 148 and night waves must
  // spawn on the ring outside it (outerR+24..+48), otherwise the core spawn gate cancels every mob.
  if (_sb_p && _sb_p.contains("sb_base_outer_r")) {
    let _r = Number(_sb_p.getInt("sb_base_outer_r"));
    if (_r >= 24) return Math.max(24, _r);
  }
  return _sb_getWallRadius(_sb_p ? _sb_p.getInt("sb_wall_lv") : 1);
}

// Half-extent of hostile scans around the core (counts, caps, tri-wave tallies): must cover the wave ring.
function _sb_getHostileScanR(_sb_p) {
  return Math.max(144, _sb_getEffectiveOuterR(_sb_p) + 64);
}

let _sb_spawnPerimeterCache = { tick: -999, nodes: [], edges: [], pois: [] };
function _sb_getSpawnPerimeterZones(_sb_p, _tickNow) {
  if (!_sb_p) return _sb_spawnPerimeterCache;
  if (_sb_spawnPerimeterCache.tick >= 0 && Math.abs(_tickNow - _sb_spawnPerimeterCache.tick) < 40) {
    return _sb_spawnPerimeterCache;
  }
  let _nodes = [];
  let _edges = [];
  let _pois = [];
  try {
    let _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    let _rawTopo = _Store ? String(_Store.getTopologyJson() || "") : "";
    if (_rawTopo && _rawTopo.charAt(0) === "{") {
      let _topo = JSON.parse(_rawTopo);
      if (Array.isArray(_topo.nodes)) _nodes = _topo.nodes;
      if (Array.isArray(_topo.edges)) _edges = _topo.edges;
      if (Array.isArray(_topo.pois)) {
        for (let _pi = 0; _pi < _topo.pois.length; _pi++) {
          let _poi = _topo.pois[_pi];
          if (_poi && _poi.x !== undefined && _poi.z !== undefined && !_poi.cleared) {
            _pois.push({ x: Number(_poi.x), z: Number(_poi.z), active: true });
          }
        }
      }
    }
  } catch (_eTp) {}
  try {
    let _allK = _sb_p.allKeys;
    if (_allK) {
      let _itK = _allK.iterator();
      while (_itK.hasNext()) {
        let _k = String(_itK.next());
        if (_k.indexOf("sb_flank_poi_x_") === 0) {
          let _suf = _k.substring("sb_flank_poi_x_".length);
          let _zk = "sb_flank_poi_z_" + _suf;
          if (_sb_p.contains(_zk) && !_sb_p.getBoolean("sb_poi_cleared_" + _suf)) {
            _pois.push({ x: Number(_sb_p.getInt(_k)), z: Number(_sb_p.getInt(_zk)), active: true });
          }
        }
      }
    }
  } catch (_ePoi) {}
  _sb_spawnPerimeterCache = { tick: _tickNow, nodes: _nodes, edges: _edges, pois: _pois };
  return _sb_spawnPerimeterCache;
}

function _sb_spawnSeaBaseMixedAssault(_sb_srv, _sb_lvl, _sb_p, _targetTok, _tx, _ty, _tz, _dayNum) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  let _Store = null;
  try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}
  let _bridgeSpot = null;
  let _bridgeIntact = false;
  if (_Store) {
    try {
      let _rawT = String(_Store.getTopologyJson() || "");
      if (_rawT && _rawT.charAt(0) === "{") {
        let _topo = JSON.parse(_rawT);
        let _edges = Array.isArray(_topo.edges) ? _topo.edges : [];
        for (let _ei = 0; _ei < _edges.length; _ei++) {
          let _ed = _edges[_ei];
          if (!_ed) continue;
          let _matchTok = (_ed.a === _targetTok || _ed.b === _targetTok || (!_targetTok && (_ed.a === "hq" || _ed.b === "hq")));
          if (!_matchTok || _ed.severed) continue;
          let _samps = Array.isArray(_ed.samples) ? _ed.samples : [];
          for (let _si = 0; _si < _samps.length; _si++) {
            let _sp = _samps[_si];
            if (_sp && (_sp.bridge || _sp.kind === "bridge")) {
              let _qOk = true;
              try {
                let _q = JSON.parse(String(_Store.queryRoadDeckAt(Math.round(Number(_sp.x)), Math.round(Number(_sp.z))) || "{}"));
                if (_q && _q.valid === false) _qOk = false;
              } catch (_eQ) {}
              if (_qOk) {
                _bridgeIntact = true;
                _bridgeSpot = { x: Math.round(Number(_sp.x)), y: Math.round(Number(_sp.y || _ty)), z: Math.round(Number(_sp.z)) };
                break;
              }
            }
          }
          if (_bridgeIntact) break;
        }
      }
    } catch (_eBr) {}
  }

  let _spawned = 0;
  // 1. Bridgehead land assault if sea bridge intact
  if (_bridgeIntact && _bridgeSpot) {
    let _landMob = (_dayNum >= 8) ? "undead_revamp2:theheavy" : "minecraft:zombie";
    for (let _bi = 0; _bi < 2; _bi++) {
      if (_sb_spawnTriMob(_sb_lvl, _landMob, _bridgeSpot.x + _bi, _bridgeSpot.y + 1, _bridgeSpot.z, ["sb_sea_bridge_assault", "sb_tri_mob"], _tx, _ty, _tz, null)) {
        _spawned++;
      }
    }
  }
  // 2. Amphibious + Air assault (always in mixed assault, primary fallback when bridge severed)
  let _ang = Math.random() * Math.PI * 2;
  let _sx = Math.round(_tx + Math.cos(_ang) * 26);
  let _sz = Math.round(_tz + Math.sin(_ang) * 26);
  let _sy = Math.max(63, _sb_findSurfaceY(_sb_lvl, _sx, _sz));
  if (_sb_spawnTriMob(_sb_lvl, "minecraft:drowned", _sx, _sy, _sz, ["sb_sea_raider", "sb_tri_mob"], _tx, _ty, _tz, "minecraft:trident")) {
    _spawned++;
  }
  if (_sb_spawnTriMob(_sb_lvl, "minecraft:phantom", _sx + 2, _ty + 12, _sz + 2, ["sb_air_raider", "sb_tri_mob"], _tx, _ty, _tz, null)) {
    _spawned++;
  }
  return _spawned;
}

function _sb_distPointToSeg2D(_px, _pz, _ax, _az, _bx, _bz) {
  let _vx = _bx - _ax, _vz = _bz - _az;
  let _len2 = _vx * _vx + _vz * _vz;
  if (_len2 <= 1e-4) return Math.hypot(_px - _ax, _pz - _az);
  let _t = Math.max(0, Math.min(1, ((_px - _ax) * _vx + (_pz - _az) * _vz) / _len2));
  return Math.hypot(_px - (_ax + _vx * _t), _pz - (_az + _vz * _t));
}

function _sb_clampCoordToRing(_cx, _cz, _x, _z, _rMin, _rMax) {
  let _dx = (_x + 0.5) - _cx;
  let _dz = (_z + 0.5) - _cz;
  let _d = Math.hypot(_dx, _dz);
  if (_d >= _rMin && _d <= _rMax) {
    return { x: Math.floor(_x), z: Math.floor(_z) };
  }
  let _ang = (_d > 0.05) ? Math.atan2(_dz, _dx) : (Math.random() * Math.PI * 2);
  let _targetR = (_d < _rMin) ? (_rMin + 1.5) : (_rMax - 1.5);
  let _nx = Math.round(_cx + Math.cos(_ang) * _targetR - 0.5);
  let _nz = Math.round(_cz + Math.sin(_ang) * _targetR - 0.5);
  let _nd = Math.hypot((_nx + 0.5) - _cx, (_nz + 0.5) - _cz);
  if (_nd < _rMin) {
    _nx = Math.round(_cx + Math.cos(_ang) * (_rMin + 2.0) - 0.5);
    _nz = Math.round(_cz + Math.sin(_ang) * (_rMin + 2.0) - 0.5);
  } else if (_nd > _rMax) {
    _nx = Math.round(_cx + Math.cos(_ang) * (_rMax - 2.0) - 0.5);
    _nz = Math.round(_cz + Math.sin(_ang) * (_rMax - 2.0) - 0.5);
  }
  return { x: _nx, z: _nz };
}

function _sb_spawnTriDomainWave(_sb_srv, _sb_lvl, _sb_p, _sb_dayNum, _sb_isBloodMoon, _sb_isStorm, _sb_force) {
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_diff = String(_sb_p.getString("sb_difficulty") || "standard").toLowerCase();
  let _sb_stage = _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p);
  let _sb_tick = Number(_sb_srv.tickCount);
  let _sb_wallR = _sb_getEffectiveOuterR(_sb_p);
  let _sb_ringMin = _sb_wallR + 24;
  let _sb_ringMax = _sb_wallR + 48;

  let _sb_nearCount = _sb_countNearHostiles(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_tick);
  let _sb_quota = _sb_p.getInt("sb_night_quota") || _sb_getEffectiveNightQuota(_sb_dayNum, _sb_srv, _sb_p);
  let _sb_used = _sb_p.getInt("sb_night_spawned");
  let _sb_remQuota = Math.max(0, _sb_quota - _sb_used);
  if (!_sb_force && _sb_remQuota <= 0) return 0;

  let _sb_quotaOverflowPct = (_sb_dayNum > 3 && (_sb_nearCount + _sb_remQuota) > _sb_stage.mobCap)
    ? Math.min(120, Math.round(((_sb_nearCount + Math.min(_sb_remQuota, _sb_stage.mobCap * 2) - _sb_stage.mobCap) / Math.max(16, _sb_stage.mobCap * 2)) * 100))
    : 0;
  let _sb_effOverflowPct = Math.min(200, Math.max(Number(_sb_stage.overflowPct || 0), _sb_quotaOverflowPct));
  _sb_p.putInt("sb_horde_overflow_pct", _sb_effOverflowPct);

  if (!_sb_force && _sb_nearCount >= _sb_stage.mobCap) {
    // Active entity cap reached: convert excess wave budget into live horde attribute & special intensity without spawning extra entities
    let _ovConsume = Math.min(4, _sb_remQuota);
    if (_ovConsume > 0 && _sb_dayNum > 3) {
      let _boostedOv = Math.min(200, _sb_effOverflowPct + _ovConsume * 10);
      _sb_p.putInt("sb_horde_overflow_pct", _boostedOv);
      _sb_p.putInt("sb_night_spawned", _sb_used + _ovConsume);
      try {
        let _HPov = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
        let _AABBov = _sb_cls("net.minecraft.world.phys.AABB");
        let _dCfgOv = (typeof _sb_getDiffConfig === "function") ? _sb_getDiffConfig(_sb_diff) : { mobHpMult: 1.0 };
        let _mHpOv = Number(_dCfgOv.mobHpMult || 1.0);
        let _srOv = _sb_getHostileScanR(_sb_p);
        let _ovList = _sb_lvl.getEntitiesWithin(new _AABBov(_sb_cx - _srOv, _sb_cy - 24, _sb_cz - _srOv, _sb_cx + _srOv, _sb_cy + 64, _sb_cz + _srOv));
        for (let _oi = 0; _oi < _ovList.size(); _oi++) {
          let _oe = _ovList.get(_oi);
          if (!_oe || !_oe.isAlive() || !_sb_isHostileEnemy(_oe)) continue;
          let _oeId = String(_oe.type || "");
          let _oeEl = (_oeId.indexOf("mutantmonsters:") === 0 || _oeId.indexOf("undead_revamp2:") === 0);
          _HPov.applyDayMobCurve(_oe, _sb_dayNum, _mHpOv, _oeEl);
        }
      } catch (_eOvBoost) {}
    }
    return 0;
  }

  let _sb_boxClass = _sb_cls("net.minecraft.world.phys.AABB");
  let _srTri = _sb_getHostileScanR(_sb_p);
  let _sb_scanBox = new _sb_boxClass(_sb_cx - _srTri, _sb_cy - 32, _sb_cz - _srTri, _sb_cx + _srTri, _sb_cy + 64, _sb_cz + _srTri);
  let _sb_existing = _sb_lvl.getEntitiesWithin(_sb_scanBox);
  let _sb_triCount = 0;
  for (let _sb_i = 0; _sb_i < _sb_existing.size(); _sb_i++) {
    let _sb_ent = _sb_existing.get(_sb_i);
    if (_sb_ent && _sb_ent.tags && _sb_ent.tags.contains("sb_tri_mob")) {
      _sb_triCount++;
    }
  }
  let _sb_triCap = Math.min(16, Math.max(6, Math.floor(_sb_stage.mobCap * 0.65)));
  if (!_sb_force && _sb_triCount >= _sb_triCap) return 0;

  let _sb_budget = _sb_force
    ? 8
    : Math.min(_sb_stage.waveSize || 4, _sb_remQuota, Math.max(0, _sb_stage.mobCap - _sb_nearCount));
  if (_sb_budget <= 0) return 0;
  let _sb_dirs = _sb_getNightAttackDirs(_sb_p, _sb_dayNum, _sb_srv, true);
  let _sb_spawned = 0;
  let _sb_tagWithForced = function (_tags) {
    if (_sb_force && _tags.indexOf("sb_forced_tri_wave") === -1) {
      return _tags.concat(["sb_forced_tri_wave"]);
    }
    return _tags;
  };

  // 1. Air Domain (Day 11+ only unless forced)
  if (_sb_stage.allowAir || _sb_force) {
    let _sb_basePhantom = (_sb_dayNum >= 15 || _sb_isStorm || _sb_isBloodMoon) ? 2 : 1;
    let _sb_phantomCount = Math.min(4, Math.max(1, Math.round(_sb_basePhantom * (_sb_stage.capMult || 1.0))));
    for (let _sb_a = 0; _sb_a < _sb_phantomCount && _sb_spawned < _sb_budget; _sb_a++) {
      let _sb_pt = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin, _sb_ringMax, _sb_dirs);
      let _sb_ay = _sb_findSurfaceY(_sb_lvl, _sb_pt.x, _sb_pt.z) + 12;
      if (_sb_spawnTriMob(_sb_lvl, "minecraft:phantom", _sb_pt.x, _sb_ay, _sb_pt.z, _sb_tagWithForced(["sb_air_raider", "sb_tri_mob"]), _sb_cx, _sb_cy, _sb_cz, null)) {
        _sb_spawned++;
      }
    }
    if (_sb_spawned < _sb_budget && _sb_dayNum >= 15 && (_sb_isBloodMoon || _sb_diff === "nightmare" || _sb_diff === "apocalypse")) {
      let _sb_bp = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin, _sb_ringMax, _sb_dirs);
      let _sb_by = _sb_findSurfaceY(_sb_lvl, _sb_bp.x, _sb_bp.z) + 8;
      if (_sb_spawnTriMob(_sb_lvl, "minecraft:blaze", _sb_bp.x, _sb_by, _sb_bp.z, _sb_tagWithForced(["sb_air_raider", "sb_tri_mob"]), _sb_cx, _sb_cy, _sb_cz, null)) {
        _sb_spawned++;
      }
    }
    if (_sb_spawned < _sb_budget && (_sb_dayNum >= 25 && (_sb_isBloodMoon || _sb_dayNum >= 50 || _sb_diff === "apocalypse"))) {
      let _sb_gp = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin + 2, _sb_ringMax - 2, _sb_dirs);
      let _sb_gc = _sb_clampCoordToRing(_sb_cx, _sb_cz, _sb_gp.x, _sb_gp.z, _sb_ringMin, _sb_ringMax);
      let _sb_gy = _sb_findSurfaceY(_sb_lvl, _sb_gc.x, _sb_gc.z) + 14;
      if (_sb_spawnTriMob(_sb_lvl, "minecraft:ghast", _sb_gc.x, _sb_gy, _sb_gc.z, _sb_tagWithForced(["sb_air_raider", "sb_tri_mob"]), _sb_cx, _sb_cy, _sb_cz, null)) {
        _sb_spawned++;
      }
    }
  }

  // 2. Sea / Amphibious & Offshore Mixed Assault (Day 11+, or always when HQ/outpost is Sea mode)
  let _hqSeaMode = (_sb_p.contains("sb_hq_mode") && String(_sb_p.getString("sb_hq_mode")) === "sea");
  if ((_sb_stage.allowSea || _sb_force || _hqSeaMode) && _sb_spawned < _sb_budget) {
    if (_hqSeaMode) {
      _sb_spawned += _sb_spawnSeaBaseMixedAssault(_sb_srv, _sb_lvl, _sb_p, "hq", _sb_cx, _sb_cy, _sb_cz, _sb_dayNum);
    } else {
      let _sb_waterSpot = _sb_findPerimeterWater(_sb_lvl, _sb_cx, _sb_cy, _sb_cz);
      let _sb_wc = _sb_clampCoordToRing(_sb_cx, _sb_cz, _sb_waterSpot.x, _sb_waterSpot.z, _sb_ringMin, _sb_ringMax);
      let _sb_wy = _sb_findSurfaceY(_sb_lvl, _sb_wc.x, _sb_wc.z);
      if (_sb_spawnTriMob(_sb_lvl, "minecraft:drowned", _sb_wc.x, _sb_wy, _sb_wc.z, _sb_tagWithForced(["sb_sea_raider", "sb_tri_mob"]), _sb_cx, _sb_cy, _sb_cz, "minecraft:trident")) {
        _sb_spawned++;
      }
      let _sb_wc2 = _sb_clampCoordToRing(_sb_cx, _sb_cz, _sb_wc.x + 1, _sb_wc.z + 1, _sb_ringMin, _sb_ringMax);
      let _sb_wy2 = _sb_findSurfaceY(_sb_lvl, _sb_wc2.x, _sb_wc2.z);
      if (_sb_spawned < _sb_budget && _sb_spawnTriMob(_sb_lvl, "minecraft:guardian", _sb_wc2.x, _sb_wy2, _sb_wc2.z, _sb_tagWithForced(["sb_sea_raider", "sb_tri_mob"]), _sb_cx, _sb_cy, _sb_cz, null)) {
        _sb_spawned++;
      }
    }
  }

  // 3. Land Domain (cohesive tactical squads: slow vanilla start Day 1-3, scaling into elites; overflow shifts weights to specials/mutants)
  let _sb_ovRatio = Math.max(0.0, Number(_sb_p.getInt("sb_horde_overflow_pct") || 0) / 100.0);
  let _sb_landPool = ["minecraft:zombie", "minecraft:husk", "minecraft:spider", "minecraft:zombie"];
  if (_sb_dayNum >= 15) {
    _sb_landPool = (_sb_ovRatio >= 0.45)
      ? ["undead_revamp2:theheavy", "undead_revamp2:thebeartamer", "undead_revamp2:thehorrors", "undead_revamp2:bomber", "undead_revamp2:thespitter", "undead_revamp2:thehunter"]
      : ["undead_revamp2:theheavy", "undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:bomber", "undead_revamp2:thegliter", "minecraft:zombie"];
  } else if (_sb_dayNum >= 8) {
    _sb_landPool = (_sb_ovRatio >= 0.45)
      ? ["undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:bomber", "undead_revamp2:thegliter", "undead_revamp2:neocrorines"]
      : ["undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:bomber", "undead_revamp2:thegliter", "undead_revamp2:neocrorines", "minecraft:skeleton", "minecraft:zombie"];
  } else if (_sb_dayNum >= 4) {
    _sb_landPool = (_sb_ovRatio >= 0.45)
      ? ["undead_revamp2:neocrorines", "undead_revamp2:thehunter", "undead_revamp2:thespitter", "minecraft:zombie"]
      : ["minecraft:zombie", "minecraft:skeleton", "undead_revamp2:neocrorines", "undead_revamp2:thehunter", "undead_revamp2:thespitter"];
  }

  let _sb_clusters = [];
  try {
    let _perim = _sb_getSpawnPerimeterZones(_sb_p, Number(_sb_lvl.server ? _sb_lvl.server.tickCount : 0));
    if (_perim && Array.isArray(_perim.edges)) {
      let _dirOk = function (_sx, _sz) {
        if (!_sb_dirs || _sb_dirs.length === 0) return true;
        let _dx = _sx - _sb_cx, _dz = _sz - _sb_cz;
        for (let _di = 0; _di < _sb_dirs.length; _di++) {
          let _d = _sb_dirs[_di];
          if (_d === "north" && _dz < -Math.abs(_dx) * 0.5) return true;
          if (_d === "south" && _dz > Math.abs(_dx) * 0.5) return true;
          if (_d === "west" && _dx < -Math.abs(_dz) * 0.5) return true;
          if (_d === "east" && _dx > Math.abs(_dz) * 0.5) return true;
        }
        return false;
      };
      for (let _ei = 0; _ei < _perim.edges.length && _sb_clusters.length < 3; _ei++) {
        let _ed = _perim.edges[_ei];
        if (!_ed || _ed.severed || !Array.isArray(_ed.samples)) continue;
        for (let _si = 0; _si < _ed.samples.length; _si += 6) {
          let _sm = _ed.samples[_si];
          if (!_sm) continue;
          let _sx = Math.round(Number(_sm.x)), _sz = Math.round(Number(_sm.z));
          let _dist = Math.hypot(_sx - _sb_cx, _sz - _sb_cz);
          if (_dist >= (_sb_ringMin + 2) && _dist <= (_sb_ringMax + 10) && _dirOk(_sx, _sz)) {
            let _sy = _sb_findSurfaceY(_sb_lvl, _sx, _sz);
            if (_sy >= 50 && _sy >= (_sb_cy - 18)) {
              _sb_clusters.push({ x: _sx, y: _sy, z: _sz });
              break;
            }
          }
        }
      }
    }
  } catch (_eRdCl) {}
  for (let _ci = _sb_clusters.length; _ci < 3; _ci++) {
    let _cPt = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin + 5, _sb_ringMax - 5, _sb_dirs);
    let _cClamp = _sb_clampCoordToRing(_sb_cx, _sb_cz, _cPt.x, _cPt.z, _sb_ringMin, _sb_ringMax);
    let _cY = _sb_findSurfaceY(_sb_lvl, _cClamp.x, _cClamp.z);
    if (_cY >= 50 && _cY >= (_sb_cy - 18)) {
      _sb_clusters.push({ x: _cClamp.x, y: _cY, z: _cClamp.z });
    }
  }
  if (_sb_clusters.length === 0) {
    let _d0 = (_sb_dirs && _sb_dirs.length > 0) ? _sb_dirs[0] : "south";
    let _fbDist = _sb_wallR + 28;
    let _fx = _sb_cx + (_d0 === "east" ? _fbDist : (_d0 === "west" ? -_fbDist : 0));
    let _fz = _sb_cz + (_d0 === "south" ? _fbDist : (_d0 === "north" ? -_fbDist : 0));
    _sb_clusters.push({ x: _fx, y: Math.max(_sb_cy - 2, _sb_findSurfaceY(_sb_lvl, _fx, _fz)), z: _fz });
  }
  for (let _cfi = 0; _cfi < _sb_clusters.length; _cfi++) {
    let _fcl = _sb_clusters[_cfi];
    try {
      let _flOk = Boolean(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").spawnParticleCloud(_sb_lvl, "minecraft:flame", _fcl.x + 0.5, _fcl.y + 4.0, _fcl.z + 0.5, 0.4, 3.5, 0.4, 0.03, 18));
      if (!_flOk) {
        _sb_srv.runCommandSilent("particle minecraft:flame " + (_fcl.x + 0.5) + " " + (_fcl.y + 4.0) + " " + (_fcl.z + 0.5) + " 0.4 3.5 0.4 0.03 18 force");
      }
    } catch (_eClFl) {}
  }

  let _baseEliteSlots = (_sb_dayNum >= 15) ? 3 : ((_sb_dayNum >= 6) ? 2 : ((_sb_dayNum >= 4) ? 1 : 0));
  let _eliteSlots = (_baseEliteSlots > 0) ? Math.min(Math.max(1, Math.floor(_sb_budget * 0.65)), _baseEliteSlots + Math.round(_sb_ovRatio * 2.5)) : 0;
  let _landBudget = Math.max(0, _sb_budget - _eliteSlots);
  let _sb_squadWave = (_sb_p.getInt("sb_night_wave_idx") || 0) + 1;
  let _sb_landIdx = 0;
  let _sb_maxLandAttempts = Math.max(24, _sb_budget * 3);
  while (_sb_spawned < _landBudget && _sb_landIdx < _sb_maxLandAttempts) {
    let _clIdx = Math.floor(_sb_landIdx / 8) % _sb_clusters.length;
    let _cl = _sb_clusters[_clIdx];
    let _jxRaw = _cl.x + Math.floor(Math.random() * 11) - 5;
    let _jzRaw = _cl.z + Math.floor(Math.random() * 11) - 5;
    let _jc = _sb_clampCoordToRing(_sb_cx, _sb_cz, _jxRaw, _jzRaw, _sb_ringMin, _sb_ringMax);
    let _jx = _jc.x;
    let _jz = _jc.z;
    let _sb_ly = _sb_findSurfaceY(_sb_lvl, _jx, _jz);
    _sb_landIdx++;
    if (_sb_ly < 50 || _sb_ly < (_sb_cy - 18)) _sb_ly = _cl.y;
    let _sb_landId = _sb_landPool[(_sb_dayNum + _sb_landIdx - 1) % _sb_landPool.length];
    if (_sb_spawnTriMob(_sb_lvl, _sb_landId, _jx, _sb_ly, _jz, _sb_tagWithForced(["sb_land_raider", "sb_tri_mob", "sb_squad_" + _sb_squadWave + "_" + _clIdx]), _sb_cx, _sb_cy, _sb_cz, null)) {
      _sb_spawned++;
    }
  }
  for (let _ei = 0; _ei < _eliteSlots && _sb_spawned < _sb_budget; _ei++) {
    let _sb_mp = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin + 2, _sb_ringMax - 2, _sb_dirs);
    let _sb_mc = _sb_clampCoordToRing(_sb_cx, _sb_cz, _sb_mp.x, _sb_mp.z, _sb_ringMin, _sb_ringMax);
    let _sb_my = _sb_findSurfaceY(_sb_lvl, _sb_mc.x, _sb_mc.z);
    let _elitePool = (_sb_dayNum >= 12 && _sb_stage.allowMutant)
      ? ["mutantmonsters:mutant_zombie", "mutantmonsters:mutant_skeleton", "undead_revamp2:theheavy", "undead_revamp2:thebeartamer"]
      : ["undead_revamp2:theheavy", "undead_revamp2:bomber", "undead_revamp2:thespitter"];
    let _sb_eliteId = _elitePool[(_sb_dayNum + _ei) % _elitePool.length];
    if (_sb_spawnTriMob(_sb_lvl, _sb_eliteId, _sb_mc.x, _sb_my, _sb_mc.z, _sb_tagWithForced(["sb_land_raider", "sb_tri_mob"]), _sb_cx, _sb_cy, _sb_cz, null)) {
      _sb_spawned++;
    }
  }

  if (!_sb_force && _sb_spawned > 0) {
    let _newUsed = _sb_used + _sb_spawned;
    let _wIdx = _sb_p.getInt("sb_night_wave_idx") + 1;
    _sb_p.putInt("sb_night_spawned", _newUsed);
    _sb_p.putInt("sb_night_wave_idx", _wIdx);
    let _remAfter = Math.max(0, _sb_quota - _newUsed);
    let _dirNamesMap = { north: "北方", south: "南方", east: "東方", west: "西方" };
    let _dirLabels = [];
    for (let _di = 0; _di < _sb_dirs.length; _di++) {
      let _dl = _dirNamesMap[_sb_dirs[_di]] || _sb_dirs[_di];
      if (_dirLabels.indexOf(_dl) < 0) _dirLabels.push(_dl);
    }
    let _dirSummary = _dirLabels.length > 0 ? _dirLabels.join("／") : "外圍";
    _sb_emitAlert(_sb_srv, _sb_p, "info", "§d[第 " + _sb_dayNum + " 夜・第 " + _wIdx + " 波] §f突擊敵群 §e" + _sb_spawned + " 隻§f 正從 §c" + _dirSummary + "遠距路線§f 集結逼近（今夜尚餘待出擊：§e" + _remAfter + " 隻§f）！");
  }

  _sb_hostileCacheTick = -1;
  return _sb_spawned;
}

ServerEvents.loaded(_sb_ev => {
  try {
    let _sb_p = _sb_ev.server ? _sb_ev.server.persistentData : null;
    if (!_sb_p) return;
    if (!_sb_p.contains("sb_night_active_cap")) _sb_p.putInt("sb_night_active_cap", 14);
    if (!_sb_p.contains("sb_night_active_last")) _sb_p.putInt("sb_night_active_last", 0);
  } catch (_eLdW) {}
});

ServerEvents.tick(_sb_ev => {
  try {
    let _srv = _sb_ev.server;
    if (!_srv || (_srv.tickCount % 40 !== 20)) return;
    let _p = _srv.persistentData;
    if (!_p || _p.getBoolean("sb_paused") || _p.getBoolean("sb_empty_paused") || _p.getBoolean("sb_afk_paused")) return;
    let _ow = _srv.overworld();
    if (!_ow) return;
    let _cx = _p.getInt("sb_core_x");
    let _cz = _p.getInt("sb_core_z");
    _sb_cls("com.starfall.bridge.StarfallServerHotpaths").enforceGlobalHostileCap(_ow, _cx, _cz, 92);
    _sb_tickCreepSunburnShield(_srv, _ow, _p, _srv.tickCount);
  } catch (_eGCapT) {}
});

function _sb_tickCreepSunburnShield(_srv, _lvl, _p, _tick) {
  if (!_srv || !_lvl || !_p) return;
  let _tod = Number(_lvl.dayTime()) % 24000;
  let _isDay = (_tod < 12000);
  if (!_isDay) return;

  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
  let _enemyOps = [];
  for (let _oi = 0; _oi < _ops.length; _oi++) {
    if (_ops[_oi].owner === "enemy") _enemyOps.push(_ops[_oi]);
  }
  let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
  let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
  let _pls = _srv.players;
  if (!_pls || _pls.size() === 0) return;

  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _seen = {};
  for (let _pi = 0; _pi < _pls.size(); _pi++) {
    let _pl = _pls.get(_pi);
    if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
    let _box = new _AABB(Number(_pl.x) - 64, Number(_pl.y) - 24, Number(_pl.z) - 64, Number(_pl.x) + 64, Number(_pl.y) + 24, Number(_pl.z) + 24);
    let _ents = _lvl.getEntitiesWithin(_box);
    for (let _ei = 0; _ei < _ents.size(); _ei++) {
      let _m = _ents.get(_ei);
      if (!_m || !_m.isAlive() || !_sb_isHostileEnemy(_m) || _sb_isFriendlyDefender(_m)) continue;
      let _u = String(_m.uuid);
      if (_seen[_u]) continue;
      _seen[_u] = true;

      let _mx = Math.floor(Number(_m.x));
      let _my = Math.floor(Number(_m.y));
      let _mz = Math.floor(Number(_m.z));
      let _belowId = String(_lvl.getBlock(_mx, _my - 1, _mz).id || "");
      let _atId = String(_lvl.getBlock(_mx, _my, _mz).id || "");
      let _onCreepBlock = (
        _belowId === "minecraft:sculk" || _belowId === "minecraft:crimson_nylium" ||
        _belowId === "minecraft:crying_obsidian" || _belowId === "minecraft:nether_bricks" ||
        _belowId === "minecraft:netherrack" || _atId === "minecraft:sculk_vein"
      );
      let _inEnemyCreepZone = _onCreepBlock;
      if (!_inEnemyCreepZone) {
        for (let _eoi = 0; _eoi < _enemyOps.length; _eoi++) {
          let _eop = _enemyOps[_eoi];
          if (Math.hypot(_mx - _eop.x, _mz - _eop.z) <= 26.0) {
            _inEnemyCreepZone = true;
            break;
          }
        }
      }

      if (_inEnemyCreepZone) {
        // Frontline infected inside enemy Creep are 100% immune to daytime sunlight
        try { _m.clearFire(); } catch (_eCf) {}
        try { _m.addEffect(new _MobEff(_MobEffs.FIRE_RESISTANCE, 80, 0, true, false)); } catch (_eFrC) {}
      } else if (_lvl.canSeeSky(_m.blockPosition())) {
        // Backline stragglers caught on purified sunlit ground burn rapidly at dawn
        try {
          if (_m.hasEffect(_MobEffs.FIRE_RESISTANCE)) {
            _m.removeEffect(_MobEffs.FIRE_RESISTANCE);
          }
          _m.setRemainingFireTicks(100);
          _m.hurt(_lvl.damageSources().onFire(), 4.0);
        } catch (_eBurn) {}
      }
    }
  }
}

EntityEvents.spawned(_sb_ev => {
  let _sb_shouldCancel = false;
  let _entRef = null;
  try {
    let _ent = _sb_ev.entity;
    _entRef = _ent;
    let _lvl = _sb_ev.level;
    let _srv = _sb_ev.server;
    if (!_ent || !_lvl || !_srv || _lvl.isClientSide()) return;
    if (String(_lvl.dimension) !== "minecraft:overworld") return;
    if (!_sb_isHostileEnemy(_ent)) return;
    if (typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_ent)) return;
    let _p = _srv.persistentData;
    if (!_p) return;

    // Strict Engagement-Perimeter Spawn Control (R3)
    let _tags = _ent.tags;
    let _isBossOrCitadel = Boolean(_tags && (_tags.contains("sb_apex_boss") || _tags.contains("sb_citadel_boss") || _tags.contains("sb_citadel_guard") || _tags.contains("sb_citadel_aa") || _tags.contains("sb_citadel_dispatch")));
    let _isForcedTriWave = Boolean(_tags && _tags.contains("sb_forced_tri_wave"));
    let _isScriptedInnerExempt = Boolean(_tags && (
      _tags.contains("sb_hvt_target") || _tags.contains("sb_cap_defender") || _tags.contains("sb_lane_enemy")
      || _tags.contains("sb_contract_target") || _tags.contains("sb_poi_guard") || _tags.contains("sb_bm_sapper")
      || _tags.contains("sb_event_mob") || _tags.contains("sb_elite_repulse") || _tags.contains("sb_enemy_humanoid")
    ));
    let _isScriptedWaveOrContract = _isBossOrCitadel || _isScriptedInnerExempt || _isForcedTriWave || Boolean(_tags && (
      _tags.contains("sb_tri_mob")
    ));
    if ((_p.getBoolean("sb_core_built") || _p.contains("sb_core_x")) && !_isBossOrCitadel) {
      let _ex = Number(_ent.x);
      let _ez = Number(_ent.z);
      let _cx = Number(_p.getInt("sb_core_x"));
      let _cz = Number(_p.getInt("sb_core_z"));
      let _outerR = _sb_getEffectiveOuterR(_p);
      let _distCore = Math.hypot(_ex - _cx, _ez - _cz);

      // 1. Inner exclusion: never spawn natural/ambient/wave mobs inside base wall + 20m or friendly outpost radius + 12m
      if (!_isScriptedInnerExempt && _distCore < (_outerR + 20)) {
        _sb_shouldCancel = true;
      } else {
        let _zones = _sb_getSpawnPerimeterZones(_p, Number(_srv.tickCount || 0));
        let _nearOutpostEngage = false;
        let _nodeMap = {};
        for (let _ni = 0; _ni < _zones.nodes.length; _ni++) {
          let _nd = _zones.nodes[_ni];
          if (!_nd || _nd.x === undefined || _nd.z === undefined) continue;
          if (_nd.id) _nodeMap[String(_nd.id)] = _nd;
          let _isOutpostNode = (_nd.kind === "outpost") || (String(_nd.id || "").indexOf("op_") === 0) || (String(_nd.id || "").indexOf("wf_outpost_") === 0);
          if (!_isOutpostNode) continue;
          let _nx = Number(_nd.x), _nz = Number(_nd.z);
          let _opR = Math.max(12, Number(_nd.radius || 18));
          let _dOp = Math.hypot(_ex - _nx, _ez - _nz);
          let _isFriendlyOp = String(_nd.owner || "") === "friendly"
            || (_nd.idx !== undefined && String(_p.getString("sb_wf_owner_" + _nd.idx) || "") === "friendly");
          if (!_isScriptedInnerExempt && !_isForcedTriWave && _isFriendlyOp && _dOp < (_opR + 12)) {
            _sb_shouldCancel = true;
            break;
          }
          if (_dOp <= (_opR + 36)) {
            _nearOutpostEngage = true;
          }
        }

        // 2. Outer engagement-range cancellation for non-exempt natural/ambient hostiles
        if (!_sb_shouldCancel && !_isScriptedWaveOrContract) {
          let _inEngageZone = (_distCore <= (_outerR + 56)) || _nearOutpostEngage;
          if (!_inEngageZone) {
            for (let _ei2 = 0; _ei2 < _zones.edges.length; _ei2++) {
              let _ed = _zones.edges[_ei2];
              if (!_ed) continue;
              let _na = _nodeMap[String(_ed.a || _ed.from || "")];
              let _nb = _nodeMap[String(_ed.b || _ed.to || "")];
              let _ax = _na ? Number(_na.x) : _cx;
              let _az = _na ? Number(_na.z) : _cz;
              let _bx = _nb ? Number(_nb.x) : _cx;
              let _bz = _nb ? Number(_nb.z) : _cz;
              if (_sb_distPointToSeg2D(_ex, _ez, _ax, _az, _bx, _bz) <= 42.0) {
                _inEngageZone = true;
                break;
              }
            }
          }
          if (!_inEngageZone && _p.contains("sb_citadel_x") && _p.contains("sb_citadel_z")) {
            if (Math.hypot(_ex - Number(_p.getInt("sb_citadel_x")), _ez - Number(_p.getInt("sb_citadel_z"))) <= 72.0) {
              _inEngageZone = true;
            }
          }
          if (!_inEngageZone && _p.getBoolean("sb_contract_active") && _p.contains("sb_contract_x") && _p.contains("sb_contract_z")) {
            if (Math.hypot(_ex - Number(_p.getInt("sb_contract_x")), _ez - Number(_p.getInt("sb_contract_z"))) <= 48.0) {
              _inEngageZone = true;
            }
          }
          if (!_inEngageZone) {
            for (let _pi2 = 0; _pi2 < _zones.pois.length; _pi2++) {
              let _poi = _zones.pois[_pi2];
              if (_poi && _poi.x !== undefined && _poi.z !== undefined && _poi.active !== false) {
                if (Math.hypot(_ex - Number(_poi.x), _ez - Number(_poi.z)) <= 48.0) {
                  _inEngageZone = true;
                  break;
                }
              }
            }
          }
          if (!_inEngageZone) {
            _sb_shouldCancel = true;
          }
        }
      }
    }

    if (!_sb_shouldCancel) {
      let _dayNum = Math.max(1, Math.floor(Number(_lvl.dayTime()) / 24000) + 1);
      let _diffId = String(_p.getString("sb_difficulty") || "standard");
      let _dCfg = (typeof _sb_getDiffConfig === "function") ? _sb_getDiffConfig(_diffId) : { mobHpMult: 1.0 };
      let _mobHpMult = Number(_dCfg.mobHpMult || 1.0);
      let _eid = String(_ent.type || "");
      let _isElite = (_eid.indexOf("mutantmonsters:") === 0 || _eid.indexOf("undead_revamp2:") === 0 || (typeof _sb_isSpecialInfected === "function" && _sb_isSpecialInfected(_ent)));
      let _HP = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
      _HP.applyDayMobCurve(_ent, _dayNum, _mobHpMult, _isElite);
      if (_dayNum < 15) {
        _srv.scheduleInTicks(2, () => {
          try {
            if (_ent && _ent.isAlive()) {
              _HP.stripEarlyBurstGoals(_ent);
            }
          } catch (_eSt2) {}
        });
      }
    }
  } catch (_eSpCurve) {}
  if (_sb_shouldCancel) {
    try { if (_entRef && typeof _entRef.discard === "function") _entRef.discard(); } catch (_eDisc) {}
    _sb_ev.cancel();
  }
});

EntityEvents.beforeHurt(_sb_ev => {
  try {
    let _vic = _sb_ev.entity;
    let _src = _sb_ev.source;
    if (!_vic || !_src || !_vic.level || _vic.level.isClientSide()) return;
    if (String(_vic.level.dimension) !== "minecraft:overworld") return;
    let _srv = _sb_ev.server;
    let _p = _srv ? _srv.persistentData : null;
    if (_p && _p.getBoolean("sb_paused")) return;
    let _dayNum = Math.max(1, Math.floor(Number(_vic.level.dayTime()) / 24000) + 1);
    if (_dayNum >= 15) return;
    let _HP = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    if (Boolean(_HP.shouldThrottleEarlyMobAttack(_vic, _src, _dayNum))) {
      _sb_ev.setDamage(0.0);
      _sb_ev.cancel();
    }
  } catch (_eAtkCd) {}
});

