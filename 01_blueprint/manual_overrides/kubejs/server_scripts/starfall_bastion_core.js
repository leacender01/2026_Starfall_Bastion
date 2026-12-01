// 2026_Starfall_Bastion v0.22.0: 5-Tier Mod Mining Rig Visuals, Missing-Only Upgrade Errors, Fix Iron Door & 2F Balcony & Seed/Bed Drops, No Starter Pickaxe & Global Building Break Protection
// Minimap Waypoint Overhaul & Outpost Titles, Personal Digital Coin HUD + 3D Base Vault, Instant Ammo Merchant HUD
// Auto-Equip Starter Tactical Armor & Zero-Slot Virtual Tactical Ammo Bank (TaCZ DummyAmmo).
// Uses _sb_* prefix to prevent KubeJS 2101 Rhino global variable collisions.

function _sb_getDiffConfig(_sb_diff) {
  let _sb_table = {
    relaxed: { breachDmg: 5, bossHp: 800.0, nightChance: 0.0, weights: {} },
    standard: { breachDmg: 10, bossHp: 1200.0, nightChance: 0.45, weights: { dense_fog: 30, cyclone_wind: 30, thunder_strike: 30, acid_storm: 10 } },
    nightmare: { breachDmg: 18, bossHp: 2000.0, nightChance: 0.65, weights: { dense_fog: 25, cyclone_wind: 30, thunder_strike: 30, acid_storm: 15 } },
    apocalypse: { breachDmg: 28, bossHp: 3200.0, nightChance: 0.85, weights: { dense_fog: 20, cyclone_wind: 25, thunder_strike: 25, acid_storm: 30 } }
  };
  let _sb_key = String(_sb_diff || "standard").toLowerCase();
  return _sb_table[_sb_key] || _sb_table.standard;
}

function _sb_ensureDefaults(_sb_p) {
  if (!_sb_p.contains("sb_initialized")) {
    _sb_p.putBoolean("sb_initialized", true);
    _sb_p.putBoolean("sb_started", false);
    _sb_p.putBoolean("sb_paused", true);
    _sb_p.putBoolean("sb_core_built", false);
    _sb_p.putBoolean("sb_citadel_built", false);
    _sb_p.putString("sb_difficulty", "standard");
    _sb_p.putInt("sb_core_x", 0);
    _sb_p.putInt("sb_core_y", 64);
    _sb_p.putInt("sb_core_z", 0);
    _sb_p.putInt("sb_citadel_x", 960);
    _sb_p.putInt("sb_citadel_y", 64);
    _sb_p.putInt("sb_citadel_z", 960);
    _sb_p.putInt("sb_core_hp", 1000);
    _sb_p.putInt("sb_core_max_hp", 1000);
    _sb_p.putBoolean("sb_citadel_alive", true);
    _sb_p.putBoolean("sb_day120_boss_spawned", false);
    _sb_p.putBoolean("sb_nuke_active", false);
    _sb_p.putInt("sb_nuke_countdown_sec", -1);
    _sb_p.putBoolean("sb_victory", false);
    _sb_p.putInt("sb_last_alert_day", -1);
    _sb_p.putInt("sb_last_heal_day", -1);
  }
  if (!_sb_p.contains("sb_weather_state")) _sb_p.putString("sb_weather_state", "calm");
  if (!_sb_p.contains("sb_weather_events_triggered")) _sb_p.putInt("sb_weather_events_triggered", 0);
  if (!_sb_p.contains("sb_skybridge_blocked_count")) _sb_p.putInt("sb_skybridge_blocked_count", 0);
  if (!_sb_p.contains("sb_aa_interceptions")) _sb_p.putInt("sb_aa_interceptions", 0);
  if (!_sb_p.contains("sb_outpost_markers_built")) _sb_p.putBoolean("sb_outpost_markers_built", false);
  if (!_sb_p.contains("sb_frozen_daytime")) _sb_p.putInt("sb_frozen_daytime", 1000);
  if (!_sb_p.contains("sb_starter_fortress_built")) _sb_p.putBoolean("sb_starter_fortress_built", false);
  if (!_sb_p.contains("sb_fortress_ladders_built")) _sb_p.putBoolean("sb_fortress_ladders_built", false);
  if (!_sb_p.contains("sb_quartermaster_stall_built")) _sb_p.putBoolean("sb_quartermaster_stall_built", false);
  if (!_sb_p.contains("sb_next_storm_tick")) _sb_p.putInt("sb_next_storm_tick", 0);
  if (!_sb_p.contains("sb_weather_roll_day")) _sb_p.putInt("sb_weather_roll_day", 0);
  if (!_sb_p.contains("sb_weather_plan_kind")) _sb_p.putString("sb_weather_plan_kind", "");
  if (!_sb_p.contains("sb_weather_plan_start_tod")) _sb_p.putInt("sb_weather_plan_start_tod", 0);
  if (!_sb_p.contains("sb_weather_plan_dur")) _sb_p.putInt("sb_weather_plan_dur", 1800);
  if (!_sb_p.contains("sb_weather_end_tick")) _sb_p.putInt("sb_weather_end_tick", 0);
  if (!_sb_p.contains("sb_weather_forced_until")) _sb_p.putInt("sb_weather_forced_until", 0);
  if (!_sb_p.contains("sb_vortex_x")) _sb_p.putInt("sb_vortex_x", 0);
  if (!_sb_p.contains("sb_vortex_z")) _sb_p.putInt("sb_vortex_z", 0);
  if (!_sb_p.contains("sb_vortex_dx")) _sb_p.putInt("sb_vortex_dx", 1);
  if (!_sb_p.contains("sb_vortex_dz")) _sb_p.putInt("sb_vortex_dz", 1);
  if (!_sb_p.contains("sb_last_rod_alert_tick")) _sb_p.putInt("sb_last_rod_alert_tick", 0);
  if (!_sb_p.contains("sb_night_budget_day")) _sb_p.putInt("sb_night_budget_day", 0);
  if (!_sb_p.contains("sb_night_spawned")) _sb_p.putInt("sb_night_spawned", 0);
  if (!_sb_p.contains("sb_night_quota")) _sb_p.putInt("sb_night_quota", 0);
  if (!_sb_p.contains("sb_night_peak_players")) _sb_p.putInt("sb_night_peak_players", 1);
  if (!_sb_p.contains("sb_night_wave_idx")) _sb_p.putInt("sb_night_wave_idx", 0);
  if (!_sb_p.contains("sb_night_last_wave_tick")) _sb_p.putInt("sb_night_last_wave_tick", 0);
  if (!_sb_p.contains("sb_night_cleared_announced")) _sb_p.putBoolean("sb_night_cleared_announced", false);
  if (!_sb_p.contains("sb_last_core_hit_alert")) _sb_p.putInt("sb_last_core_hit_alert", 0);
  if (!_sb_p.contains("sb_last_gate_bash_alert")) _sb_p.putInt("sb_last_gate_bash_alert", 0);
  if (!_sb_p.contains("sb_core_lv")) _sb_p.putInt("sb_core_lv", 1);
  if (!_sb_p.contains("sb_wall_lv")) _sb_p.putInt("sb_wall_lv", _sb_p.getBoolean("sb_starter_fortress_built") ? 1 : 0);
  if (!_sb_p.contains("sb_army_lv")) _sb_p.putInt("sb_army_lv", 1);
  if (!_sb_p.contains("sb_qm_lv")) _sb_p.putInt("sb_qm_lv", 1);
  if (!_sb_p.contains("sb_gunsmith_unlocked")) _sb_p.putBoolean("sb_gunsmith_unlocked", false);
  if (!_sb_p.contains("sb_engineer_unlocked")) _sb_p.putBoolean("sb_engineer_unlocked", false);
  if (!_sb_p.contains("sb_core_terminal_built")) _sb_p.putBoolean("sb_core_terminal_built", false);
  if (!_sb_p.contains("sb_vehicle_unlocked")) _sb_p.putBoolean("sb_vehicle_unlocked", false);
  if (!_sb_p.contains("sb_tech_trader_unlocked")) _sb_p.putBoolean("sb_tech_trader_unlocked", false);
  if (!_sb_p.contains("sb_heavy_arms_unlocked")) _sb_p.putBoolean("sb_heavy_arms_unlocked", false);
  if (!_sb_p.contains("sb_medic_unlocked")) _sb_p.putBoolean("sb_medic_unlocked", false);
  if (!_sb_p.contains("sb_armorer_lv")) _sb_p.putInt("sb_armorer_lv", 0);
  if (!_sb_p.contains("sb_last_wall_alert_n")) _sb_p.putInt("sb_last_wall_alert_n", 0);
  if (!_sb_p.contains("sb_last_wall_alert_s")) _sb_p.putInt("sb_last_wall_alert_s", 0);
  if (!_sb_p.contains("sb_last_wall_alert_e")) _sb_p.putInt("sb_last_wall_alert_e", 0);
  if (!_sb_p.contains("sb_last_wall_alert_w")) _sb_p.putInt("sb_last_wall_alert_w", 0);
  if (!_sb_p.contains("sb_last_stage_announced")) _sb_p.putInt("sb_last_stage_announced", 1);
  if (!_sb_p.contains("sb_gate_lv")) _sb_p.putInt("sb_gate_lv", 1);
  if (!_sb_p.contains("sb_b1_built")) _sb_p.putBoolean("sb_b1_built", false);
  if (!_sb_p.contains("sb_ae2_unlocked")) _sb_p.putBoolean("sb_ae2_unlocked", false);
  if (!_sb_p.contains("sb_empty_paused")) _sb_p.putBoolean("sb_empty_paused", false);
  if (!_sb_p.contains("sb_empty_frozen_daytime")) _sb_p.putInt("sb_empty_frozen_daytime", 1000);
  if (!_sb_p.contains("sb_player_blocks_json")) _sb_p.putString("sb_player_blocks_json", "{}");
  if (!_sb_p.contains("sb_last_player_fort_break_alert")) _sb_p.putInt("sb_last_player_fort_break_alert", 0);
  if (!_sb_p.contains("sb_attack_dirs_day")) _sb_p.putInt("sb_attack_dirs_day", 0);
  if (!_sb_p.contains("sb_attack_dirs")) _sb_p.putString("sb_attack_dirs", "");
  if (!_sb_p.contains("sb_power_lv")) _sb_p.putInt("sb_power_lv", 0);
  if (!_sb_p.contains("sb_power_built_lv")) _sb_p.putInt("sb_power_built_lv", 0);
  if (!_sb_p.contains("sb_power_hp")) _sb_p.putInt("sb_power_hp", 100);
  if (!_sb_p.contains("sb_power_blackout_until")) _sb_p.putInt("sb_power_blackout_until", 0);
  if (!_sb_p.contains("sb_power_raid_day")) _sb_p.putInt("sb_power_raid_day", 0);
  if (!_sb_p.contains("sb_power_raid_active")) _sb_p.putBoolean("sb_power_raid_active", false);
  if (!_sb_p.contains("sb_power_x")) _sb_p.putInt("sb_power_x", 5);
  if (!_sb_p.contains("sb_power_y")) _sb_p.putInt("sb_power_y", 64);
  if (!_sb_p.contains("sb_power_z")) _sb_p.putInt("sb_power_z", -8);
  if (!_sb_p.contains("sb_last_power_hit_alert")) _sb_p.putInt("sb_last_power_hit_alert", 0);
  if (!_sb_p.contains("sb_citadel_version")) _sb_p.putInt("sb_citadel_version", 0);
  if (!_sb_p.contains("sb_citadel_garrison_spawned")) _sb_p.putBoolean("sb_citadel_garrison_spawned", false);
  if (!_sb_p.contains("sb_citadel_turret_dead_mask")) _sb_p.putInt("sb_citadel_turret_dead_mask", 0);
  if (!_sb_p.contains("sb_citadel_reinforce_waves")) _sb_p.putInt("sb_citadel_reinforce_waves", 0);
  if (!_sb_p.contains("sb_citadel_turret_shots")) _sb_p.putInt("sb_citadel_turret_shots", 0);
  if (!_sb_p.contains("sb_citadel_last_reinforce_tick")) _sb_p.putInt("sb_citadel_last_reinforce_tick", 0);
  if (!_sb_p.contains("sb_citadel_last_shield_msg")) _sb_p.putInt("sb_citadel_last_shield_msg", 0);
  if (!_sb_p.contains("sb_citadel_aa_offline_msg")) _sb_p.putBoolean("sb_citadel_aa_offline_msg", false);
  if (!_sb_p.contains("sb_vault_built")) _sb_p.putBoolean("sb_vault_built", false);
  if (!_sb_p.contains("sb_vault_x")) _sb_p.putInt("sb_vault_x", _sb_p.getInt("sb_core_x") - 14);
  if (!_sb_p.contains("sb_vault_y")) _sb_p.putInt("sb_vault_y", _sb_p.getInt("sb_core_y"));
  if (!_sb_p.contains("sb_vault_z")) _sb_p.putInt("sb_vault_z", _sb_p.getInt("sb_core_z") + 5);
  let _defGateMaxHp = ({ 1: 120, 2: 320, 3: 700, 4: 1400 })[Math.max(1, Math.min(4, _sb_p.getInt("sb_gate_lv") || 1))] || 120;
  if (!_sb_p.contains("sb_gate_hp_north")) _sb_p.putInt("sb_gate_hp_north", _defGateMaxHp);
  if (!_sb_p.contains("sb_gate_hp_south")) _sb_p.putInt("sb_gate_hp_south", _defGateMaxHp);
  if (!_sb_p.contains("sb_gate_hp_east")) _sb_p.putInt("sb_gate_hp_east", _defGateMaxHp);
  if (!_sb_p.contains("sb_gate_hp_west")) _sb_p.putInt("sb_gate_hp_west", _defGateMaxHp);
}

function _sb_dirZh(_sb_dir) {
  return ({ north: "北側", south: "南側", east: "東側", west: "西側" })[String(_sb_dir || "")] || String(_sb_dir || "");
}

function _sb_getNightAttackDirs(_sb_p, _sb_dayNum, _sb_srv, _sb_announce) {
  let _day = Math.max(1, Number(_sb_dayNum || 1));
  let _cachedDay = _sb_p.getInt("sb_attack_dirs_day");
  let _cachedStr = String(_sb_p.getString("sb_attack_dirs") || "");
  if (_cachedDay === _day && _cachedStr.length > 0) {
    return _cachedStr.split(",");
  }
  let _cnt = (_day <= 5) ? 1 : ((_day <= 10) ? 2 : 4);
  let _pool = ["north", "south", "east", "west"];
  for (let _i = _pool.length - 1; _i > 0; _i--) {
    let _j = Math.floor(Math.random() * (_i + 1));
    let _tmp = _pool[_i];
    _pool[_i] = _pool[_j];
    _pool[_j] = _tmp;
  }
  let _chosen = _pool.slice(0, _cnt);
  _sb_p.putInt("sb_attack_dirs_day", _day);
  _sb_p.putString("sb_attack_dirs", _chosen.join(","));
  if (_sb_announce && _sb_srv) {
    let _names = [];
    for (let _k = 0; _k < _chosen.length; _k++) _names.push(_sb_dirZh(_chosen[_k]));
    _sb_srv.tell("§d§l[進攻方位鎖定] §f第 " + _day + " 夜敵潮將從【§e" + _names.join("、") + "§f】方向逼近基地（共 " + _chosen.length + " 面）！");
  }
  return _chosen;
}

function _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_minR, _sb_maxR, _sb_dirsArr) {
  let _dirs = (_sb_dirsArr && _sb_dirsArr.length > 0) ? _sb_dirsArr : ["north"];
  let _d = _dirs[Math.floor(Math.random() * _dirs.length)];
  let _baseAng = ({ east: 0.0, south: Math.PI * 0.5, west: Math.PI, north: -Math.PI * 0.5 })[_d];
  if (_baseAng === undefined) _baseAng = 0.0;
  let _ang = _baseAng + (Math.random() - 0.5) * 0.9;
  let _rad = _sb_minR + Math.random() * (_sb_maxR - _sb_minR);
  return {
    x: Math.floor(_sb_cx + Math.cos(_ang) * _rad),
    z: Math.floor(_sb_cz + Math.sin(_ang) * _rad)
  };
}

function _sb_getPowerSpec(_sb_plv) {
  let _specs = {
    0: { lv: 0, kw: 0, label: "尚未建置電網", dmgScale: 1.0, coreBlock: "minecraft:iron_block" },
    1: { lv: 1, kw: 100, label: "應急柴油發電站", dmgScale: 1.0, coreBlock: "minecraft:copper_block" },
    2: { lv: 2, kw: 300, label: "工業渦輪電廠", dmgScale: 0.9, coreBlock: "minecraft:gold_block" },
    3: { lv: 3, kw: 800, label: "裂變反應爐陣列", dmgScale: 0.8, coreBlock: "minecraft:emerald_block" },
    4: { lv: 4, kw: 2000, label: "軌道聚變電網", dmgScale: 0.55, coreBlock: "minecraft:diamond_block" },
    5: { lv: 5, kw: 5000, label: "星核彭羅斯電網", dmgScale: 0.4, coreBlock: "minecraft:netherite_block" }
  };
  let _k = Math.max(0, Math.min(5, Number((_sb_plv !== undefined && _sb_plv !== null) ? _sb_plv : 0)));
  return _specs[_k] || _specs[0];
}

function _sb_getPowerPlantCenter(_sb_p, _sb_plv) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _lv = Math.max(1, Math.min(5, Number(_sb_plv || _sb_p.getInt("sb_power_lv") || 1)));
  if (_lv >= 4) return { x: _cx - 34, y: _cy, z: _cz - 14 };
  return { x: _cx + 12, y: _cy, z: _cz - 16 };
}

function _sb_setPowerLamps(_sb_lvl, _sb_p, _lit) {
  if (!_sb_lvl || !_sb_p) return;
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  let _corners = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
  for (let _ci = 0; _ci < _corners.length; _ci++) {
    try {
      _sb_lvl.getBlock(_px + _corners[_ci][0], _py + 2, _pz + _corners[_ci][1]).set("minecraft:redstone_lamp", { lit: _lit ? "true" : "false" });
    } catch (_eLmp) {}
  }
}

function _sb_buildBasePowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_plv) {
  if (!_sb_lvl || !_sb_p) return false;
  let _lv = Math.max(1, Math.min(5, Number(_sb_plv || 1)));
  let _spec = _sb_getPowerSpec(_lv);
  let _pos = _sb_getPowerPlantCenter(_sb_p, _lv);
  let _px = _pos.x;
  let _py = _pos.y;
  let _pz = _pos.z;

  _sb_clearVolumeAir(_sb_lvl, _px - 2, _px + 2, _pz - 2, _pz + 2, _py, _py + 6);
  for (let _dx = -2; _dx <= 2; _dx++) {
    for (let _dz = -2; _dz <= 2; _dz++) {
      let _wx = _px + _dx;
      let _wz = _pz + _dz;
      let _isCorner = (Math.abs(_dx) === 2 && Math.abs(_dz) === 2);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _py, _wz, _isCorner);
      _sb_lvl.getBlock(_wx, _py - 1, _wz).set(_isCorner ? "minecraft:polished_blackstone_bricks" : "minecraft:polished_deepslate");
      if (_isCorner) {
        _sb_lvl.getBlock(_wx, _py, _wz).set("minecraft:iron_bars");
        _sb_lvl.getBlock(_wx, _py + 1, _wz).set("minecraft:iron_bars");
      }
    }
  }
  // Open courtyard generator core & console (easy sightlines, reachable by saboteurs during blackout raid)
  _sb_lvl.getBlock(_px, _py, _pz).set("minecraft:blast_furnace", { facing: "west" });
  _sb_lvl.getBlock(_px, _py + 1, _pz).set(_spec.coreBlock);
  _sb_lvl.getBlock(_px + 1, _py, _pz).set(_spec.coreBlock);
  _sb_lvl.getBlock(_px - 1, _py, _pz - 1).set("minecraft:redstone_block");
  _sb_lvl.getBlock(_px + 1, _py + 1, _pz - 1).set("minecraft:lightning_rod");
  if (_lv >= 2) {
    _sb_lvl.getBlock(_px + 1, _py + 1, _pz).set("minecraft:sea_lantern");
  }
  _sb_placeWallSign(_sb_srv, _sb_lvl, _px - 1, _py, _pz, "west", ["§b[基地發電廠 Lv" + _lv + "]", "§e" + _spec.label, "§a出力: " + _spec.kw + " kW", "§7右鍵搶修/查看"]);

  _sb_p.putInt("sb_power_x", _px);
  _sb_p.putInt("sb_power_y", _py);
  _sb_p.putInt("sb_power_z", _pz);
  _sb_p.putInt("sb_power_lv", _lv);
  _sb_p.putInt("sb_power_built_lv", _lv);
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_setPowerLamps(_sb_lvl, _sb_p, true);
  _sb_clearPlayerBlockMarksInBox(_sb_p, _px - 3, _py - 3, _pz - 3, _px + 3, _py + 6, _pz + 3);
  return true;
}

function _sb_repairPowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) {
    if (_sb_pl) _sb_pl.tell("§e[基地電網 Lv0] §f尚未建置發電廠，請至司令官解鎖「Lv1 應急柴油發電站」！");
    return false;
  }
  let _wasDown = _sb_p.getInt("sb_power_blackout_until") > 0 || _sb_p.getInt("sb_power_hp") < 100;
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_p.putBoolean("sb_power_raid_active", false);
  _sb_setPowerLamps(_sb_lvl, _sb_p, true);
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _px + " " + _py + " " + _pz + " 0.9 1.2");
  _sb_srv.runCommandSilent("particle minecraft:electric_spark " + (_px + 0.5) + " " + (_py + 1.2) + " " + (_pz + 0.5) + " 0.8 0.8 0.8 0.15 20 force");
  let _who = _sb_pl ? String(_sb_pl.scoreboardName) : "系統";
  let _spec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  if (_wasDown) {
    _sb_srv.tell("§a§l[發電廠搶修完成] §f" + _who + " 重新併網了「§e" + _spec.label + " Lv" + _spec.lv + "§f」（" + _spec.kw + " kW，HP 100%）！");
  } else if (_sb_pl) {
    _sb_pl.tell("§b[發電廠 Lv" + _spec.lv + "] §f" + _spec.label + "（" + _spec.kw + " kW）| 狀態：§a正常供電中 §7| §fHP：§a100/100");
  }
  return true;
}

function _sb_damagePowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_attackerName) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) return;
  let _blkUntil = _sb_p.getInt("sb_power_blackout_until");
  if (_blkUntil > _sb_tick) return;
  let _spec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _dmg = Math.max(8, Math.round(20 * _spec.dmgScale));
  let _curHp = _sb_p.getInt("sb_power_hp");
  let _nhp = Math.max(0, _curHp - _dmg);
  _sb_p.putInt("sb_power_hp", _nhp);
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  if (_nhp <= 0) {
    _sb_p.putInt("sb_power_blackout_until", _sb_tick + 800);
    _sb_p.putBoolean("sb_power_raid_active", false);
    _sb_setPowerLamps(_sb_lvl, _sb_p, false);
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.deactivate hostile @a " + _px + " " + _py + " " + _pz + " 1.0 0.7");
    _sb_srv.runCommandSilent("particle minecraft:large_smoke " + (_px + 0.5) + " " + (_py + 1.2) + " " + (_pz + 0.5) + " 0.9 0.9 0.9 0.05 24 force");
    _sb_srv.tell("§c§l[基地發電廠跳電！] §f" + _sb_attackerName + " 破壞了發電機組，全基地供電暫停 40 秒！（右鍵電廠主機或輪盤「搶修」可立即復電）");
  } else {
    let _lastA = _sb_p.getInt("sb_last_power_hit_alert");
    if (_lastA === 0 || (_sb_tick - _lastA) >= 120) {
      _sb_p.putInt("sb_last_power_hit_alert", _sb_tick);
      _sb_srv.tell("§e[電廠受襲] §f敵軍正在破壞「" + _spec.label + "」(" + _px + ", " + _pz + ")！電廠剩餘 HP：§c" + _nhp + "/100§f！");
    }
  }
}

function _sb_tickBasePowerGrid(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_dayNum, _sb_isNight) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) {
    return;
  }
  let _blkUntil = _sb_p.getInt("sb_power_blackout_until");
  if (_blkUntil > 0 && _sb_tick >= _blkUntil) {
    _sb_p.putInt("sb_power_blackout_until", 0);
    _sb_p.putInt("sb_power_hp", 100);
    _sb_p.putBoolean("sb_power_raid_active", false);
    _sb_setPowerLamps(_sb_lvl, _sb_p, true);
    _sb_srv.tell("§a§l[電網自動復電] §f基地發電廠已重新併網恢復供電（HP 100%）！");
    _blkUntil = 0;
  }

  let _plv = Math.max(0, _sb_p.getInt("sb_power_lv"));
  if (_plv <= 0) return;
  let _isOnline = (_blkUntil === 0 || _sb_tick >= _blkUntil);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));

  if (_isOnline && _plv >= 2 && _sb_srv.players) {
    let _MobEff = Java.loadClass("net.minecraft.world.effect.MobEffectInstance");
    let _MobEffs = Java.loadClass("net.minecraft.world.effect.MobEffects");
    let _range = _wallR + 14;
    for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
      let _pl = _sb_srv.players.get(_pi);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      if (Math.abs(Number(_pl.x) - _cx) <= _range && Math.abs(Number(_pl.z) - _cz) <= _range) {
        try { _pl.addEffect(new _MobEff(_MobEffs.DIG_SPEED, 100, (_plv >= 5 ? 1 : 0), true, false)); } catch (_eH) {}
        if (_plv >= 3) {
          try { _pl.addEffect(new _MobEff(_MobEffs.DAMAGE_RESISTANCE, 100, 0, true, false)); } catch (_eRes) {}
        }
        if (_plv >= 4) {
          try { _pl.addEffect(new _MobEff(_MobEffs.MOVEMENT_SPEED, 100, 0, true, false)); } catch (_eSpd) {}
        }
        if (_plv >= 5) {
          try { _pl.addEffect(new _MobEff(_MobEffs.DAMAGE_BOOST, 100, 0, true, false)); } catch (_eStr) {}
        }
      }
    }
    if (_plv >= 5) {
      let _px = _sb_p.getInt("sb_power_x");
      let _py = _sb_p.getInt("sb_power_y");
      let _pz = _sb_p.getInt("sb_power_z");
      let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
      let _zBox = new _AABB(_px - 4.5, _py - 1, _pz - 4.5, _px + 4.5, _py + 4, _pz + 4.5);
      let _zList = _sb_lvl.getEntitiesWithin(_zBox);
      for (let _zi = 0; _zi < _zList.size(); _zi++) {
        let _ze = _zList.get(_zi);
        if (_ze && _ze.isAlive() && _sb_isHostileEnemy(_ze) && !_sb_isFriendlyDefender(_ze)) {
          try { _ze.attack(_sb_lvl.damageSources().magic(), 4.0); } catch (_eZp) {}
        }
      }
    }
  }

  // Low-frequency (20% chance per night from Day 2+) sabotage raid against the open Power Plant
  if (_sb_isNight && _sb_dayNum >= 2 && _sb_p.getInt("sb_power_raid_day") !== _sb_dayNum && !_sb_p.getBoolean("sb_paused")) {
    _sb_p.putInt("sb_power_raid_day", _sb_dayNum);
    if (Math.random() < 0.20) {
      _sb_p.putBoolean("sb_power_raid_active", true);
      let _dirs = _sb_getNightAttackDirs(_sb_p, _sb_dayNum, _sb_srv, false);
      let _raidType = (_sb_dayNum >= 4) ? "undead_revamp2:thehunter" : "minecraft:zombie";
      let _raidCount = Math.min(6, Math.round(2 * _sb_getPlayerMobScale(_sb_srv, _sb_p).capMult));
      let _spawnedR = 0;
      for (let _ri = 0; _ri < _raidCount; _ri++) {
        let _rp = _sb_pickDirectionalCoord(_cx, _cz, Math.max(_wallR + 10, 26), Math.max(_wallR + 20, 38), _dirs);
        let _ry = _sb_findSurfaceY(_sb_lvl, _rp.x, _rp.z);
        if (_ry >= (_cy - 4) && _sb_spawnTriMob(_sb_lvl, _raidType, _rp.x, _ry, _rp.z, ["sb_power_saboteur", "sb_tri_mob"], _cx, _cy, _cz, null)) {
          _spawnedR++;
        }
      }
      if (_spawnedR > 0) {
        _sb_srv.tell("§e§l[電網突襲警訊] §f偵測到 §c" + _spawnedR + " 名敵方破壞兵§f企圖摸進基地發電廠（" + _sb_p.getInt("sb_power_x") + ", " + _sb_p.getInt("sb_power_z") + "），請留意防線避免跳電！");
      }
    }
  }
}

function _sb_normalizeSupplyKind(_sb_kind) {
  let _t = String(_sb_kind || "").trim().toLowerCase();
  if (_t === "supply" || _t === "supply_ammo") return "ammo";
  if (_t === "supply_medical") return "medical";
  if (_t === "supply_materials") return "materials";
  if (_t === "supply_ordnance") return "ordnance";
  return null;
}

function _sb_cmdRadial(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_action) {
  if (!_sb_pl) {
    _sb_srv.tell("§c[戰術輪盤] 此指令需由玩家於遊戲內觸發。");
    return;
  }
  let _act = String(_sb_action || "").trim().toLowerCase();
  if (_act === "miner") {
    _sb_callOrUpgradeMinerRig(_sb_srv, _sb_lvl, _sb_p, _sb_pl, null, false);
    return;
  }
  if (_act === "ops") {
    let _blk = _sb_p.getInt("sb_power_blackout_until");
    let _hp = _sb_p.getInt("sb_power_hp");
    let _dx = Number(_sb_pl.x) - _sb_p.getInt("sb_power_x");
    let _dz = Number(_sb_pl.z) - _sb_p.getInt("sb_power_z");
    if ((_blk > _sb_srv.tickCount || _hp < 100) && (_dx * _dx + _dz * _dz) <= (16 * 16)) {
      _sb_repairPowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_pl);
    } else {
      _sb_cmdUpdate(_sb_srv, _sb_pl, "check");
    }
    return;
  }

  let _supKind = _sb_normalizeSupplyKind(_act);
  let _baseAct = _supKind ? "supply" : _act;
  let _costs = { airstrike: 20, supply: 10, reinforce: 20 };
  let _cost = _costs[_baseAct];
  if (!_cost) {
    _sb_pl.tell("§c[戰術輪盤] 未知動作：" + _act);
    return;
  }

  // Verify cooldown BEFORE consuming any coins or beacon item
  let _sb_tickNow = Number(_sb_srv.tickCount);
  let _sb_until = _sb_pl.persistentData.getInt("sb_cd_" + _baseAct);
  if (_sb_tickNow < _sb_until) {
    let _remSec = Math.ceil((_sb_until - _sb_tickNow) / 20);
    _sb_pl.tell("§e[戰術支援冷卻中] §f還需等待 §c" + _remSec + " §f秒才能再次呼叫此支援！");
    return;
  }

  // First check inventory for matching free beacon item, else charge wallet coins via StarfallStructurizeBridge
  let _usedBeacon = false;
  try {
    let _inv = _sb_pl.inventory;
    let _DC = Java.loadClass("net.minecraft.core.component.DataComponents");
    let _CD = Java.loadClass("net.minecraft.world.item.component.CustomData");
    for (let _s = 0; _s < _inv.getContainerSize(); _s++) {
      let _st = _inv.getItem(_s);
      if (!_st || _st.isEmpty()) continue;
      let _cd = _st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
      let _tagVal = _cd ? String(_cd.copyTag().getString("sb_support")) : "";
      if (_tagVal && (_tagVal === _act || (_supKind && _tagVal === "supply"))) {
        _st.shrink(1);
        _usedBeacon = true;
        break;
      }
    }
  } catch (_eInv) {}

  if (!_usedBeacon) {
    let _charged = false;
    try {
      let _BridgeCls = Java.loadClass("com.starfall.bridge.StarfallStructurizeBridge");
      _charged = Boolean(_BridgeCls.chargePlayerCopper(_sb_pl, _cost));
    } catch (_eChg) {}
    if (!_charged) {
      let _ironCost = Math.floor(_cost / 10);
      _sb_pl.tell("§c[戰術輪盤] §f資金不足！遠端呼叫需 §e" + _ironCost + " 鐵幣§f（或背包持有對應支援信標）。");
      return;
    }
  }
  _sb_executeSupport(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _act, false);
}

function _sb_cmdPower(_sb_srv, _sb_lvl, _sb_p, _sb_target, _sb_sub) {
  let _sub = String(_sb_sub || "status").trim().toLowerCase();
  if (_sub === "repair") {
    _sb_repairPowerPlant(_sb_srv, _sb_lvl, _sb_p, (_sb_target && typeof _sb_target.scoreboardName === "string") ? _sb_target : null);
    return;
  }
  if (_sub === "upgrade") {
    _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_target, "power_grid");
    return;
  }
  if (_sub === "raid") {
    let _cx = _sb_p.getInt("sb_core_x");
    let _cy = _sb_p.getInt("sb_core_y");
    let _cz = _sb_p.getInt("sb_core_z");
    let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));
    let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
    let _dirs = _sb_getNightAttackDirs(_sb_p, _dayNum, _sb_srv, false);
    let _rp = _sb_pickDirectionalCoord(_cx, _cz, Math.max(_wallR + 8, 24), Math.max(_wallR + 16, 32), _dirs);
    let _ry = _sb_findSurfaceY(_sb_lvl, _rp.x, _rp.z);
    _sb_spawnTriMob(_sb_lvl, "minecraft:zombie", _rp.x, _ry, _rp.z, ["sb_power_saboteur", "sb_tri_mob"], _cx, _cy, _cz, null);
    _sb_p.putBoolean("sb_power_raid_active", true);
    _sb_replyTarget(_sb_target, "§e[電力突襲測試] 已放出電網破壞兵測試襲擊！");
    return;
  }
  let _spec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  if (_spec.lv <= 0) {
    _sb_replyTarget(_sb_target, "§e[基地電網 Lv0] §f尚未建置電網 (0 kW) — 請至核心司令官購買「[建置電網 Lv1]」開啟供電系統！");
    return;
  }
  let _hp = _sb_p.getInt("sb_power_hp");
  let _blk = _sb_p.getInt("sb_power_blackout_until");
  let _remSec = (_blk > _sb_srv.tickCount) ? Math.ceil((_blk - _sb_srv.tickCount) / 20) : 0;
  let _stateStr = (_remSec > 0) ? ("§c斷電搶修中 (" + _remSec + "s)") : "§a正常供電中";
  _sb_replyTarget(_sb_target, "§b[基地電網 Lv" + _spec.lv + "] §f" + _spec.label + "（" + _spec.kw + " kW）| " + _stateStr + " §f| HP=" + _hp + "/100 | 座標=(" + _sb_p.getInt("sb_power_x") + ", " + _sb_p.getInt("sb_power_z") + ")");
}

let _sb_playerBlockMap = null;
let _sb_playerBlockDirty = false;
let _sb_blockDamageMap = {};

function _sb_posKey(_sb_x, _sb_y, _sb_z) {
  return Math.floor(Number(_sb_x)) + "," + Math.floor(Number(_sb_y)) + "," + Math.floor(Number(_sb_z));
}

function _sb_loadPlayerBlockMap(_sb_p) {
  if (_sb_playerBlockMap !== null) return _sb_playerBlockMap;
  let _map = {};
  if (_sb_p && _sb_p.contains("sb_player_blocks_json")) {
    try {
      let _raw = String(_sb_p.getString("sb_player_blocks_json") || "{}");
      let _parsed = JSON.parse(_raw);
      if (_parsed && typeof _parsed === "object") _map = _parsed;
    } catch (_ePb) {
      _map = {};
    }
  }
  _sb_playerBlockMap = _map;
  return _sb_playerBlockMap;
}

function _sb_savePlayerBlockMap(_sb_p) {
  if (!_sb_p || !_sb_playerBlockDirty || _sb_playerBlockMap === null) return;
  try {
    let _keys = Object.keys(_sb_playerBlockMap);
    if (_keys.length > 8000) {
      let _excess = _keys.length - 8000;
      for (let _i = 0; _i < _excess; _i++) {
        delete _sb_playerBlockMap[_keys[_i]];
      }
    }
    _sb_p.putString("sb_player_blocks_json", JSON.stringify(_sb_playerBlockMap));
    _sb_playerBlockDirty = false;
  } catch (_ePbSave) {}
}

function _sb_getServerSafe(_sb_srvOpt) {
  if (_sb_srvOpt) return _sb_srvOpt;
  try {
    return Java.loadClass("net.neoforged.neoforge.server.ServerLifecycleHooks").getCurrentServer();
  } catch (_eSrvH) {}
  return null;
}

function _sb_markPlayerPlacedBlock(_sb_p, _sb_x, _sb_y, _sb_z, _sb_srvOpt) {
  let _srv = _sb_getServerSafe(_sb_srvOpt);
  if (_srv) {
    try {
      Java.loadClass("com.starfall.bridge.StarfallPlayerBlocksSavedData").markPlaced(_srv, Math.floor(_sb_x), Math.floor(_sb_y), Math.floor(_sb_z));
    } catch (_ePbM) {}
  }
  let _map = _sb_loadPlayerBlockMap(_sb_p);
  let _k = _sb_posKey(_sb_x, _sb_y, _sb_z);
  if (!_map[_k]) {
    _map[_k] = 1;
    _sb_playerBlockDirty = true;
  }
}

function _sb_unmarkPlayerPlacedBlock(_sb_p, _sb_x, _sb_y, _sb_z, _sb_srvOpt) {
  let _srv = _sb_getServerSafe(_sb_srvOpt);
  if (_srv) {
    try {
      Java.loadClass("com.starfall.bridge.StarfallPlayerBlocksSavedData").unmarkPlaced(_srv, Math.floor(_sb_x), Math.floor(_sb_y), Math.floor(_sb_z));
    } catch (_ePbU) {}
  }
  let _map = _sb_loadPlayerBlockMap(_sb_p);
  let _k = _sb_posKey(_sb_x, _sb_y, _sb_z);
  if (_map[_k]) {
    delete _map[_k];
    _sb_playerBlockDirty = true;
  }
  if (_sb_blockDamageMap[_k]) {
    delete _sb_blockDamageMap[_k];
  }
}

function _sb_isPlayerPlacedBlock(_sb_p, _sb_x, _sb_y, _sb_z, _sb_srvOpt) {
  let _srv = _sb_getServerSafe(_sb_srvOpt);
  if (_srv) {
    try {
      if (Java.loadClass("com.starfall.bridge.StarfallPlayerBlocksSavedData").isPlayerPlaced(_srv, Math.floor(_sb_x), Math.floor(_sb_y), Math.floor(_sb_z))) {
        return true;
      }
    } catch (_ePbQ) {}
  }
  let _map = _sb_loadPlayerBlockMap(_sb_p);
  return Boolean(_map[_sb_posKey(_sb_x, _sb_y, _sb_z)]);
}

function _sb_clearPlayerBlockMarksInBox(_sb_p, _x1, _y1, _z1, _x2, _y2, _z2, _sb_srvOpt) {
  let _srv = _sb_getServerSafe(_sb_srvOpt);
  if (_srv) {
    try {
      Java.loadClass("com.starfall.bridge.StarfallPlayerBlocksSavedData").clearInBox(_srv, Math.floor(_x1), Math.floor(_y1), Math.floor(_z1), Math.floor(_x2), Math.floor(_y2), Math.floor(_z2));
    } catch (_ePbC) {}
  }
  let _map = _sb_loadPlayerBlockMap(_sb_p);
  let _keys = Object.keys(_map);
  for (let _i = 0; _i < _keys.length; _i++) {
    let _parts = _keys[_i].split(",");
    if (_parts.length !== 3) continue;
    let _bx = Number(_parts[0]);
    let _by = Number(_parts[1]);
    let _bz = Number(_parts[2]);
    if (_bx >= _x1 && _bx <= _x2 && _by >= _y1 && _by <= _y2 && _bz >= _z1 && _bz <= _z2) {
      delete _map[_keys[_i]];
      _sb_playerBlockDirty = true;
    }
  }
}

function _sb_isPassableForCoreTouch(_sb_bid) {
  let _id = String(_sb_bid || "minecraft:air");
  if (
    _id === "minecraft:air" ||
    _id === "minecraft:cave_air" ||
    _id === "minecraft:void_air" ||
    _id === "minecraft:water" ||
    _id === "minecraft:flowing_water" ||
    _id === "minecraft:snow" ||
    _id === "minecraft:redstone_wire" ||
    _id === "minecraft:vine" ||
    _id === "minecraft:dead_bush" ||
    _id === "minecraft:short_grass" ||
    _id === "minecraft:tall_grass" ||
    _id === "minecraft:fern" ||
    _id === "minecraft:large_fern"
  ) {
    return true;
  }
  return (
    _id.indexOf("torch") !== -1 ||
    _id.indexOf("lantern") !== -1 ||
    _id.indexOf("carpet") !== -1 ||
    _id.indexOf("pressure_plate") !== -1 ||
    _id.indexOf("button") !== -1 ||
    _id.indexOf("lever") !== -1 ||
    _id.indexOf("_rail") !== -1 ||
    _id === "minecraft:rail" ||
    _id.indexOf("_sign") !== -1 ||
    _id.indexOf("flower") !== -1
  );
}

function _sb_isBaseInvincibleBlock(_sb_lvl, _sb_p, _sb_bx, _sb_by, _sb_bz) {
  let _bx = Math.floor(Number(_sb_bx));
  let _by = Math.floor(Number(_sb_by));
  let _bz = Math.floor(Number(_sb_bz));
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  if (_sb_lvl) {
    try {
      let _bid = String(_sb_lvl.getBlock(_bx, _by, _bz).id);
      if (_bid === "minecraft:bedrock" || _bid === "minecraft:barrier") return true;
    } catch (_eBid) {}
  }
  if (_bx === _cx && _by === _cy && _bz === _cz) return true;
  if (Math.abs(_bx - _cx) <= 1 && Math.abs(_bz - _cz) <= 1 && (_by === (_cy - 1) || _by === (_cy - 2))) return true;
  if (_sb_isVaultProtectedBlock(_sb_p, _bx, _by, _bz)) return true;
  if (_sb_isPlayerPlacedBlock(_sb_p, _bx, _by, _bz)) return false;
  if (Math.abs(_bx - _cx) <= 2 && Math.abs(_bz - _cz) <= 2 && _by >= _cy && _by <= (_cy + 3)) return false;
  let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));
  if (Math.abs(_bx - _cx) <= (_wallR + 1) && Math.abs(_bz - _cz) <= (_wallR + 1) && _by >= (_cy - 10) && _by <= (_cy + 32)) {
    return true;
  }
  let _px = _sb_p.getInt("sb_power_x");
  let _pz = _sb_p.getInt("sb_power_z");
  if (Math.abs(_bx - _px) <= 2 && Math.abs(_bz - _pz) <= 2 && _by >= (_cy - 4) && _by <= (_cy + 6)) {
    return true;
  }
  return false;
}

function _sb_checkCorePhysicalTouch(_sb_lvl, _sb_ent, _sb_cx, _sb_cy, _sb_cz) {
  let _eid = String(_sb_ent.type || "");
  if (_sb_isFlyingMobId(_eid)) return { canTouch: false, blockingPos: null };
  let _ey = Number(_sb_ent.y);
  if (_ey < (_sb_cy - 0.6) || _ey > (_sb_cy + 1.5)) return { canTouch: false, blockingPos: null };

  let _ex = Number(_sb_ent.x);
  let _ez = Number(_sb_ent.z);
  let _tx = _sb_cx + 0.5;
  let _tz = _sb_cz + 0.5;
  let _dx = _tx - _ex;
  let _dz = _tz - _ez;
  let _dist2D = Math.sqrt(_dx * _dx + _dz * _dz);
  let _mobW = 0.6;
  let _mobH = 1.8;
  try { _mobW = Number(_sb_ent.bbWidth || 0.6); } catch (_eW) {}
  try { _mobH = Number(_sb_ent.bbHeight || 1.8); } catch (_eH) {}
  let _touchR = Math.max(2.1, _mobW * 0.5 + 1.45);
  if (_dist2D > _touchR) return { canTouch: false, blockingPos: null };

  let _ts = [0.25, 0.5, 0.75];
  for (let _ti = 0; _ti < _ts.length; _ti++) {
    let _t = _ts[_ti];
    let _sx = Math.floor(_ex + _dx * _t);
    let _sz = Math.floor(_ez + _dz * _t);
    if (_sx === _sb_cx && _sz === _sb_cz) continue;
    let _bid0 = String(_sb_lvl.getBlock(_sx, _sb_cy, _sz).id);
    if (!_sb_isPassableForCoreTouch(_bid0)) {
      return { canTouch: false, blockingPos: [_sx, _sb_cy, _sz] };
    }
    if (_mobH > 1.0 && _ti === 1) {
      let _bid1 = String(_sb_lvl.getBlock(_sx, _sb_cy + 1, _sz).id);
      if (!_sb_isPassableForCoreTouch(_bid1)) {
        return { canTouch: false, blockingPos: [_sx, _sb_cy + 1, _sz] };
      }
    }
  }
  let _faceX = _sb_cx + (_dx > 0.35 ? -1 : (_dx < -0.35 ? 1 : 0));
  let _faceZ = _sb_cz + (_dz > 0.35 ? -1 : (_dz < -0.35 ? 1 : 0));
  if (_faceX !== _sb_cx || _faceZ !== _sb_cz) {
    let _fbid = String(_sb_lvl.getBlock(_faceX, _sb_cy, _faceZ).id);
    if (!_sb_isPassableForCoreTouch(_fbid)) {
      return { canTouch: false, blockingPos: [_faceX, _sb_cy, _faceZ] };
    }
    if (_mobH > 1.0) {
      let _fbid1 = String(_sb_lvl.getBlock(_faceX, _sb_cy + 1, _faceZ).id);
      if (!_sb_isPassableForCoreTouch(_fbid1)) {
        return { canTouch: false, blockingPos: [_faceX, _sb_cy + 1, _faceZ] };
      }
    }
  }
  return { canTouch: true, blockingPos: null };
}

function _sb_getMobBreakPower(_sb_ent, _sb_eid, _sb_diff) {
  let _diffKey = String(_sb_diff || "standard").toLowerCase();
  let _diffMult = ({ relaxed: 0.5, standard: 1.0, nightmare: 1.75, apocalypse: 2.6 })[_diffKey] || 1.0;
  let _maxHp = 20.0;
  try { _maxHp = Number(_sb_ent.maxHealth || 20.0); } catch (_eHp) {}
  let _isBoss = Boolean(_sb_ent.tags && _sb_ent.tags.contains("sb_apex_boss")) || _maxHp >= 150.0;
  let _isSpecial = _sb_isSpecialInfected(_sb_ent);
  let _hasTool = false;
  try {
    let _mh = String(_sb_ent.mainHandItem ? _sb_ent.mainHandItem.id : "");
    if (_mh.indexOf("pickaxe") !== -1 || _mh.indexOf("_axe") !== -1) _hasTool = true;
  } catch (_eMh) {}

  let _tierBase = 2.0;
  if (_isBoss) {
    _tierBase = 25.0;
  } else if (_isSpecial) {
    _tierBase = 9.0;
  } else if (_maxHp >= 35.0 || _hasTool) {
    _tierBase = 4.0;
  }
  return _tierBase * _diffMult;
}

function _sb_tryMobBreakPlayerBlock(_sb_srv, _sb_lvl, _sb_p, _sb_ent, _sb_eid, _sb_cx, _sb_cy, _sb_cz, _sb_tick, _sb_hintPos) {
  if (_sb_isFlyingMobId(_sb_eid)) return false;
  let _ey = Number(_sb_ent.y);
  if (_ey < (_sb_cy - 1.5) || _ey > (_sb_cy + 4.0)) return false;
  let _ex = Number(_sb_ent.x);
  let _ez = Number(_sb_ent.z);
  let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));
  let _mdx = _ex - (_sb_cx + 0.5);
  let _mdz = _ez - (_sb_cz + 0.5);
  if (Math.abs(_mdx) > (_wallR + 3) || Math.abs(_mdz) > (_wallR + 3)) return false;

  let _vx = (_sb_cx + 0.5) - _ex;
  let _vz = (_sb_cz + 0.5) - _ez;
  let _vlen = Math.sqrt(_vx * _vx + _vz * _vz);
  if (_vlen < 0.01) return false;
  let _ux = _vx / _vlen;
  let _uz = _vz / _vlen;
  let _baseY = Math.floor(_ey);

  let _cands = [];
  if (_sb_hintPos && _sb_hintPos.length === 3) {
    _cands.push([Math.floor(_sb_hintPos[0]), Math.floor(_sb_hintPos[1]), Math.floor(_sb_hintPos[2])]);
  }
  let _bx1 = Math.floor(_ex + _ux * 1.05);
  let _bz1 = Math.floor(_ez + _uz * 1.05);
  _cands.push([_bx1, _baseY + 1, _bz1]);
  _cands.push([_bx1, _baseY, _bz1]);
  if (_vlen <= 4.5) {
    let _bx2 = Math.floor(_ex + _ux * 2.0);
    let _bz2 = Math.floor(_ez + _uz * 2.0);
    _cands.push([_bx2, _baseY + 1, _bz2]);
    _cands.push([_bx2, _baseY, _bz2]);
  }

  let _Pos = Java.loadClass("net.minecraft.core.BlockPos");
  let _Hand = Java.loadClass("net.minecraft.world.InteractionHand");
  let _picked = null;
  let _pickedState = null;
  let _pickedPos = null;
  for (let _ci = 0; _ci < _cands.length; _ci++) {
    let _c = _cands[_ci];
    if (_c[0] === _sb_cx && _c[1] === _sb_cy && _c[2] === _sb_cz) continue;
    let _bid = String(_sb_lvl.getBlock(_c[0], _c[1], _c[2]).id);
    if (_sb_isPassableForCoreTouch(_bid)) continue;
    if (_sb_isBaseInvincibleBlock(_sb_lvl, _sb_p, _c[0], _c[1], _c[2])) continue;
    let _bp = new _Pos(_c[0], _c[1], _c[2]);
    let _st = _sb_lvl.getBlockState(_bp);
    let _hardness = Number(_st.getDestroySpeed(_sb_lvl, _bp));
    if (_hardness < 0) continue;
    _picked = _c;
    _pickedState = _st;
    _pickedPos = _bp;
    break;
  }
  if (!_picked) return false;

  let _key = _sb_posKey(_picked[0], _picked[1], _picked[2]);
  let _hardness = Math.max(0.2, Number(_pickedState.getDestroySpeed(_sb_lvl, _pickedPos)));
  let _maxDur = Math.max(4.0, Math.min(220.0, _hardness * 6.0));
  let _power = _sb_getMobBreakPower(_sb_ent, _sb_eid, _sb_p.getString("sb_difficulty"));
  let _entry = _sb_blockDamageMap[_key];
  if (!_entry || (_sb_tick - _entry.lastTick) > 600) {
    _entry = { dmg: 0.0, lastTick: _sb_tick, entityId: Number(_sb_ent.id || 1) };
  }
  _entry.dmg += _power;
  _entry.lastTick = _sb_tick;
  let _entId = Number(_sb_ent.id || _entry.entityId || 1);
  _entry.entityId = _entId;
  _sb_blockDamageMap[_key] = _entry;

  try { _sb_ent.swing(_Hand.MAIN_HAND); } catch (_eSw) {}
  if (_entry.dmg >= _maxDur) {
    try { _sb_lvl.destroyBlockProgress(_entId, _pickedPos, -1); } catch (_eClrP) {}
    _sb_lvl.destroyBlock(_pickedPos, false);
    delete _sb_blockDamageMap[_key];
    _sb_unmarkPlayerPlacedBlock(_sb_p, _picked[0], _picked[1], _picked[2]);
    _sb_srv.runCommandSilent("playsound minecraft:block.stone.break hostile @a " + _picked[0] + " " + _picked[1] + " " + _picked[2] + " 0.9 0.85");
    _sb_srv.runCommandSilent("particle minecraft:crit " + (_picked[0] + 0.5) + " " + (_picked[1] + 0.5) + " " + (_picked[2] + 0.5) + " 0.35 0.35 0.35 0.08 8 force");
    let _lastAlert = _sb_p.getInt("sb_last_player_fort_break_alert");
    if (_lastAlert === 0 || (_sb_tick - _lastAlert) >= 200) {
      _sb_p.putInt("sb_last_player_fort_break_alert", _sb_tick);
      _sb_srv.tell("§e[防禦工事遭破拆] §f敵軍突破了玩家搭建的阻擋方塊 §e(" + _picked[0] + ", " + _picked[1] + ", " + _picked[2] + ")§f！");
    }
    return true;
  } else {
    let _stage = Math.min(9, Math.max(0, Math.floor((_entry.dmg / _maxDur) * 10)));
    try { _sb_lvl.destroyBlockProgress(_entId, _pickedPos, _stage); } catch (_eProg) {}
    _sb_srv.runCommandSilent("playsound minecraft:block.stone.hit hostile @a " + _picked[0] + " " + _picked[1] + " " + _picked[2] + " 0.65 0.9");
    return false;
  }
}

function _sb_relocateToOuterApproach(_sb_lvl, _sb_ent, _sb_cx, _sb_cy, _sb_cz, _sb_wallR, _sb_tick) {
  if (!_sb_lvl || !_sb_ent) return false;
  try {
    let _epd = null;
    try { _epd = (typeof _sb_ent.getPersistentData === "function") ? _sb_ent.getPersistentData() : _sb_ent.persistentData; } catch (_ePd) {}
    let _lastR = _epd ? Number(_epd.getInt("sb_last_reloc_tick") || 0) : 0;
    if (_lastR > 0 && (_sb_tick - _lastR) < 60) return false;

    let _dx = Number(_sb_ent.x) - (_sb_cx + 0.5);
    let _dz = Number(_sb_ent.z) - (_sb_cz + 0.5);
    let _gates = [
      { dir: "north", vx: 0, vz: -1, gx: _sb_cx, gz: _sb_cz - _sb_wallR },
      { dir: "south", vx: 0, vz: 1, gx: _sb_cx, gz: _sb_cz + _sb_wallR },
      { dir: "west", vx: -1, vz: 0, gx: _sb_cx - _sb_wallR, gz: _sb_cz },
      { dir: "east", vx: 1, vz: 0, gx: _sb_cx + _sb_wallR, gz: _sb_cz }
    ];
    let _prefIdx = (Math.abs(_dx) >= Math.abs(_dz)) ? (_dx < 0 ? 2 : 3) : (_dz < 0 ? 0 : 1);
    let _order = [_gates[_prefIdx]];
    for (let _gi = 0; _gi < 4; _gi++) {
      if (_gi !== _prefIdx) _order.push(_gates[_gi]);
    }

    let _chosen = null;
    for (let _oi = 0; _oi < _order.length && !_chosen; _oi++) {
      let _g = _order[_oi];
      let _distOut = _sb_wallR + 8 + ((_oi + Math.floor(Math.random() * 6)) % 6);
      let _jit = Math.floor(Math.random() * 7) - 3;
      let _tx = _sb_cx + _g.vx * _distOut + (_g.vx === 0 ? _jit : 0);
      let _tz = _sb_cz + _g.vz * _distOut + (_g.vz === 0 ? _jit : 0);
      let _ty = _sb_findSurfaceY(_sb_lvl, _tx, _tz);
      if (_ty >= (_sb_cy - 3) && _ty <= (_sb_cy + 10)) {
        _chosen = { x: _tx, y: _ty, z: _tz, gx: _g.gx, gz: _g.gz };
      }
    }
    if (!_chosen) {
      let _fg = _order[0];
      let _fDist = _sb_wallR + 5;
      _chosen = { x: _sb_cx + _fg.vx * _fDist, y: _sb_cy, z: _sb_cz + _fg.vz * _fDist, gx: _fg.gx, gz: _fg.gz };
    }
    if (typeof _sb_ent.teleportTo === "function") {
      _sb_ent.teleportTo(_chosen.x + 0.5, _chosen.y + 0.25, _chosen.z + 0.5);
    } else {
      _sb_ent.setPos(_chosen.x + 0.5, _chosen.y + 0.25, _chosen.z + 0.5);
    }
    try {
      if (typeof _sb_ent.resetFallDistance === "function") _sb_ent.resetFallDistance();
    } catch (_eFd) {}
    if (_epd) _epd.putInt("sb_last_reloc_tick", Number(_sb_tick || 0));
    try { _sb_ent.getNavigation().moveTo(_chosen.gx + 0.5, _sb_cy, _chosen.gz + 0.5, 1.25); } catch (_eNavR) {}
    return true;
  } catch (_eReloc) {
    console.warn("[StarfallBastion] Reloc error: " + _eReloc);
  }
  return false;
}

function _sb_sweepUndergroundBaseMobs(_sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl || !_sb_p) return 0;
  let _relocated = 0;
  try {
    let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));
    let _scanR = _wallR + 14;
    let _box = new _AABB(_sb_cx - _scanR, -64, _sb_cz - _scanR, _sb_cx + _scanR, _sb_cy - 3.0, _sb_cz + _scanR);
    let _list = _sb_lvl.getEntitiesWithin(_box);
    let _srvTick = (_sb_lvl.server) ? Number(_sb_lvl.server.tickCount) : 0;
    for (let _i = 0; _i < _list.size(); _i++) {
      let _ent = _list.get(_i);
      if (!_sb_isHostileEnemy(_ent)) continue;
      if (_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss"))) continue;
      let _isWaveMob = Boolean(_ent.tags && (_ent.tags.contains("sb_tri_mob") || _ent.tags.contains("sb_lane_enemy") || _ent.tags.contains("sb_cap_defender") || _ent.tags.contains("sb_power_saboteur")));
      let _deepUg = Number(_ent.y) < (_sb_cy - 14);
      let _canSky = false;
      try { _canSky = Boolean(_sb_lvl.canSeeSky(_ent.blockPosition())); } catch (_eSk) {}
      if (_deepUg && !_isWaveMob && !_canSky) {
        _ent.discard();
        continue;
      }
      if (_sb_relocateToOuterApproach(_sb_lvl, _ent, _sb_cx, _sb_cy, _sb_cz, _wallR, _srvTick)) {
        _relocated++;
      }
    }
  } catch (_eSwUg) {
    console.warn("[StarfallBastion] Sweep/relocate error: " + _eSwUg);
  }
  return _relocated;
}

LevelEvents.afterExplosion("minecraft:overworld", _sb_ev => {
  try {
    let _sb_srv = _sb_ev.level ? _sb_ev.level.server : null;
    if (!_sb_srv) return;
    let _sb_p = _sb_srv.persistentData;
    _sb_ensureDefaults(_sb_p);
    let _blocks = _sb_ev.getAffectedBlocks();
    if (!_blocks || _blocks.size() === 0) return;
    let _copy = [];
    for (let _i = 0; _i < _blocks.size(); _i++) {
      _copy.push(_blocks.get(_i));
    }
    for (let _j = 0; _j < _copy.length; _j++) {
      let _blk = _copy[_j];
      if (!_blk) continue;
      if (_sb_isBaseInvincibleBlock(_sb_ev.level, _sb_p, _blk.x, _blk.y, _blk.z)) {
        _sb_ev.removeAffectedBlock(_blk);
      } else {
        _sb_unmarkPlayerPlacedBlock(_sb_p, _blk.x, _blk.y, _blk.z);
      }
    }
  } catch (_eExp) {
    console.warn("[StarfallBastion] Explosion protection error: " + _eExp);
  }
});

function _sb_isSurfaceIgnored(_sb_id) {
  return (
    _sb_id === "minecraft:air" ||
    _sb_id === "minecraft:cave_air" ||
    _sb_id === "minecraft:void_air" ||
    _sb_id.indexOf("leaves") !== -1 ||
    _sb_id.indexOf("log") !== -1 ||
    _sb_id.indexOf("wood") !== -1 ||
    _sb_id.indexOf("sapling") !== -1 ||
    (_sb_id.indexOf("grass") !== -1 && _sb_id !== "minecraft:grass_block") ||
    _sb_id.indexOf("fern") !== -1 ||
    _sb_id.indexOf("flower") !== -1 ||
    _sb_id.indexOf("vine") !== -1 ||
    _sb_id === "minecraft:snow" ||
    _sb_id === "minecraft:dandelion" ||
    _sb_id === "minecraft:poppy"
  );
}

function _sb_isReplaceable(_sb_id) {
  return (
    _sb_id === "minecraft:air" ||
    _sb_id === "minecraft:cave_air" ||
    _sb_id === "minecraft:void_air" ||
    _sb_id === "minecraft:water" ||
    _sb_id === "minecraft:lava" ||
    _sb_id === "minecraft:snow" ||
    _sb_id.indexOf("grass") !== -1 ||
    _sb_id.indexOf("fern") !== -1 ||
    _sb_id.indexOf("flower") !== -1 ||
    _sb_id.indexOf("vine") !== -1 ||
    _sb_id.indexOf("leaves") !== -1 ||
    _sb_id.indexOf("sapling") !== -1 ||
    _sb_id.indexOf("log") !== -1 ||
    _sb_id.indexOf("dandelion") !== -1 ||
    _sb_id.indexOf("poppy") !== -1
  );
}

function _sb_findSurfaceY(_sb_lvl, _sb_x, _sb_z, _sb_ignoreY) {
  for (let _sb_y = 200; _sb_y >= 48; _sb_y--) {
    if (_sb_ignoreY !== undefined && _sb_y === _sb_ignoreY) continue;
    let _sb_blk = _sb_lvl.getBlock(_sb_x, _sb_y, _sb_z);
    let _sb_id = String(_sb_blk.id);
    if (_sb_isSurfaceIgnored(_sb_id)) continue;
    return _sb_y + 1;
  }
  return 64;
}

function _sb_findSafeBuildY(_sb_lvl, _sb_x, _sb_z) {
  let _sb_pts = [
    [_sb_x, _sb_z],
    [_sb_x + 4, _sb_z],
    [_sb_x - 4, _sb_z],
    [_sb_x, _sb_z + 4],
    [_sb_x, _sb_z - 4]
  ];
  let _sb_vals = [];
  let _sb_waterHits = 0;
  for (let _i = 0; _i < _sb_pts.length; _i++) {
    let _px = _sb_pts[_i][0];
    let _pz = _sb_pts[_i][1];
    for (let _y = 200; _y >= 48; _y--) {
      let _bid = String(_sb_lvl.getBlock(_px, _y, _pz).id);
      if (_sb_isSurfaceIgnored(_bid)) continue;
      if (_bid === "minecraft:water" || _bid === "minecraft:lava") {
        _sb_waterHits++;
        break;
      }
      _sb_vals.push(_y + 1);
      break;
    }
  }
  if (_sb_vals.length === 0) {
    let _fb = _sb_findSurfaceY(_sb_lvl, _sb_x, _sb_z);
    return { y: Math.max(54, Math.min(135, _fb)), hasWater: _sb_waterHits > 0 };
  }
  _sb_vals.sort((a, b) => a - b);
  let _med = _sb_vals[Math.floor(_sb_vals.length / 2)];
  return { y: Math.max(54, Math.min(135, _med)), hasWater: _sb_waterHits >= 3 };
}

let _sb_NAT_CACHE = null;
function _sb_nat() {
  if (_sb_NAT_CACHE !== null) return _sb_NAT_CACHE;
  let _MBP = Java.loadClass("net.minecraft.core.BlockPos$MutableBlockPos");
  let _Blocks = Java.loadClass("net.minecraft.world.level.block.Blocks");
  let _Reg = Java.loadClass("net.minecraft.core.registries.BuiltInRegistries");
  _sb_NAT_CACHE = {
    MBP: _MBP,
    Reg: _Reg,
    AIR: _Blocks.AIR.defaultBlockState(),
    STONE_BRICKS: _Blocks.STONE_BRICKS.defaultBlockState(),
    DEEPSLATE_BRICKS: _Blocks.DEEPSLATE_BRICKS.defaultBlockState(),
    COBBLE: _Blocks.COBBLESTONE.defaultBlockState()
  };
  return _sb_NAT_CACHE;
}

function _sb_clearColumnAir(_sb_lvl, _sb_wx, _sb_wz, _sb_yFrom, _sb_yTo, _sb_mpos) {
  let _n = _sb_nat();
  let _mp = _sb_mpos || new _n.MBP();
  // Top-down + flag 50 (UPDATE_CLIENTS | UPDATE_KNOWN_SHAPE | UPDATE_SUPPRESS_DROPS) prevents seeds/beds popping
  for (let _y = _sb_yTo; _y >= _sb_yFrom; _y--) {
    _mp.set(_sb_wx, _y, _sb_wz);
    if (!_sb_lvl.getBlockState(_mp).isAir()) {
      _sb_lvl.setBlock(_mp, _n.AIR, 50);
    }
  }
}

function _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_rad) {
  if (!_sb_lvl) return;
  try {
    let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _ItemEnt = Java.loadClass("net.minecraft.world.entity.item.ItemEntity");
    let _r = _sb_rad || 32;
    let _ents = _sb_lvl.getEntitiesWithin(new _AABB(_sb_cx - _r, _sb_cy - 10, _sb_cz - _r, _sb_cx + _r, _sb_cy + 28, _sb_cz + _r));
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (!(_e instanceof _ItemEnt) || !_e.isAlive()) continue;
      let _st = null;
      try { _st = _e.getItem(); } catch (_eGi) {}
      if (!_st || _st.isEmpty()) continue;
      let _id = String(_st.id);
      if (
        _id === "minecraft:wheat_seeds" ||
        _id.indexOf("_bed") !== -1 ||
        _id.indexOf("sapling") !== -1 ||
        _id === "minecraft:short_grass" ||
        _id === "minecraft:tall_grass" ||
        _id === "minecraft:fern" ||
        _id === "minecraft:large_fern" ||
        _id === "minecraft:dandelion" ||
        _id === "minecraft:poppy" ||
        _id === "minecraft:oak_door" ||
        _id === "minecraft:iron_door" ||
        _id === "minecraft:torch" ||
        _id === "minecraft:vine"
      ) {
        _e.discard();
      }
    }
  } catch (_eSwp) {}
}

function _sb_clearVolumeAir(_sb_lvl, _sb_x0, _sb_x1, _sb_z0, _sb_z1, _sb_yFrom, _sb_yTo) {
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  for (let _x = _sb_x0; _x <= _sb_x1; _x++) {
    for (let _z = _sb_z0; _z <= _sb_z1; _z++) {
      _sb_clearColumnAir(_sb_lvl, _x, _z, _sb_yFrom, _sb_yTo, _mp);
    }
  }
}

function _sb_isFoliageOrTrunk(_sb_id) {
  return (
    _sb_id.indexOf("leaves") !== -1 ||
    _sb_id.indexOf("log") !== -1 ||
    _sb_id.indexOf("wood") !== -1 ||
    _sb_id.indexOf("sapling") !== -1 ||
    _sb_id.indexOf("vine") !== -1 ||
    _sb_id.indexOf("fern") !== -1 ||
    _sb_id.indexOf("flower") !== -1 ||
    (_sb_id.indexOf("grass") !== -1 && _sb_id !== "minecraft:grass_block") ||
    _sb_id === "minecraft:snow" ||
    _sb_id === "minecraft:dandelion" ||
    _sb_id === "minecraft:poppy"
  );
}

function _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_innerR, _sb_outerR, _sb_yTo) {
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  for (let _dx = -_sb_outerR; _dx <= _sb_outerR; _dx++) {
    for (let _dz = -_sb_outerR; _dz <= _sb_outerR; _dz++) {
      let _ring = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_ring <= _sb_innerR) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isFullClear = (_ring <= _sb_innerR + 4) || (Math.abs(_dx) <= 3) || (Math.abs(_dz) <= 3);
      for (let _y = _sb_yTo; _y >= _sb_cy; _y--) {
        _mp.set(_wx, _y, _wz);
        let _st = _sb_lvl.getBlockState(_mp);
        if (_st.isAir()) continue;
        if (_isFullClear) {
          _sb_lvl.setBlock(_mp, _n.AIR, 50);
        } else {
          let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
          if (_sb_isFoliageOrTrunk(_bid)) {
            _sb_lvl.setBlock(_mp, _n.AIR, 50);
          }
        }
      }
    }
  }
}

function _sb_fillFoundationSkirt(_sb_lvl, _sb_wx, _sb_cy, _sb_wz, _sb_isButtress) {
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _solidHits = 0;
  for (let _dy = -2; _dy >= -16; _dy--) {
    _mp.set(_sb_wx, _sb_cy + _dy, _sb_wz);
    let _st = _sb_lvl.getBlockState(_mp);
    let _canReplace = _st.isAir();
    if (!_canReplace) {
      let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
      _canReplace = _sb_isReplaceable(_bid);
    }
    if (_canReplace) {
      _solidHits = 0;
      let _fillSt = _sb_isButtress
        ? (_dy >= -3 ? _n.STONE_BRICKS : _n.DEEPSLATE_BRICKS)
        : _n.COBBLE;
      _sb_lvl.setBlock(_mp, _fillSt, 2);
    } else {
      _solidHits++;
      if (_solidHits >= 2 && _dy <= -3) break;
    }
  }
}

function _sb_isInnerOrePad(_sb_dx, _sb_dz) {
  let _ax = Math.abs(_sb_dx);
  let _az = Math.abs(_sb_dz);
  if (_ax >= 30 && _ax <= 34 && _az >= 30 && _az <= 34) return true;
  if ((_sb_dx === -29 || _sb_dx === -28 || _sb_dx === 35 || _sb_dx === 36) && _az >= 31 && _az <= 33) return true;
  return false;
}

function _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wallR, _sb_trimBlk) {
  let _dirs = [
    { dx: 0, dz: -1, px: 1, pz: 0 },
    { dx: 0, dz: 1, px: 1, pz: 0 },
    { dx: -1, dz: 0, px: 0, pz: 1 },
    { dx: 1, dz: 0, px: 0, pz: 1 }
  ];
  let _curbBlk = _sb_trimBlk || "minecraft:stone_bricks";
  for (let _di = 0; _di < _dirs.length; _di++) {
    let _d = _dirs[_di];
    let _curY = _sb_cy - 1;
    for (let _step = 1; _step <= 6; _step++) {
      let _cwx = _sb_cx + _d.dx * (_sb_wallR + _step);
      let _cwz = _sb_cz + _d.dz * (_sb_wallR + _step);
      if (_step >= 2) {
        let _natY = _sb_findSurfaceY(_sb_lvl, _cwx, _cwz) - 1;
        if (_natY < _curY) _curY = _curY - 1;
      }
      for (let _perp = -2; _perp <= 2; _perp++) {
        let _wx = _cwx + _d.px * _perp;
        let _wz = _cwz + _d.pz * _perp;
        let _laneBlk = (Math.abs(_perp) === 2) ? _curbBlk : "minecraft:polished_andesite";
        _sb_lvl.getBlock(_wx, _curY, _wz).set(_laneBlk);
        for (let _fillY = _curY + 1; _fillY <= _sb_cy - 1; _fillY++) {
          let _ub = _sb_lvl.getBlock(_wx, _fillY, _wz);
          if (String(_ub.id) !== "minecraft:air") _ub.set("minecraft:air");
        }
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _curY + 1, _wz, Math.abs(_perp) === 2);
        for (let _ay = _sb_cy; _ay <= _sb_cy + 10; _ay++) {
          let _ab = _sb_lvl.getBlock(_wx, _ay, _wz);
          if (String(_ab.id) !== "minecraft:air") _ab.set("minecraft:air");
        }
      }
    }
  }
}

function _sb_buildCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  for (let _sb_dx = -1; _sb_dx <= 1; _sb_dx++) {
    for (let _sb_dz = -1; _sb_dz <= 1; _sb_dz++) {
      _sb_lvl.getBlock(_sb_cx + _sb_dx, _sb_cy - 2, _sb_cz + _sb_dz).set("minecraft:stone_bricks");
      _sb_lvl.getBlock(_sb_cx + _sb_dx, _sb_cy - 1, _sb_cz + _sb_dz).set("minecraft:iron_block");
      for (let _sb_dy = 0; _sb_dy <= 40; _sb_dy++) {
        _sb_lvl.getBlock(_sb_cx + _sb_dx, _sb_cy + _sb_dy, _sb_cz + _sb_dz).set("minecraft:air");
      }
    }
  }
  _sb_lvl.getBlock(_sb_cx, _sb_cy, _sb_cz).set("minecraft:beacon");
}

function _sb_placeSurfaceVein(_sb_lvl, _sb_vx, _sb_vz, _sb_nodeA, _sb_nodeB, _sb_oreA, _sb_oreB, _sb_beaconH, _sb_fixedY) {
  let _sb_vy = (_sb_fixedY !== undefined && _sb_fixedY !== null) ? _sb_fixedY : _sb_findSafeBuildY(_sb_lvl, _sb_vx, _sb_vz).y;
  let _sb_bH = _sb_beaconH || 3;
  for (let _sb_dx = -2; _sb_dx <= 2; _sb_dx++) {
    for (let _sb_dz = -2; _sb_dz <= 2; _sb_dz++) {
      let _sb_wx = _sb_vx + _sb_dx;
      let _sb_wz = _sb_vz + _sb_dz;
      _sb_fillFoundationSkirt(_sb_lvl, _sb_wx, _sb_vy, _sb_wz, Math.abs(_sb_dx) === 2 || Math.abs(_sb_dz) === 2);
      if (Math.abs(_sb_dx) <= 1 && Math.abs(_sb_dz) <= 1) {
        let _sb_useNodeB = _sb_nodeB && ((Math.abs(_sb_dx + _sb_dz)) % 2 === 1);
        _sb_lvl.getBlock(_sb_wx, _sb_vy - 1, _sb_wz).set(_sb_useNodeB ? _sb_nodeB : _sb_nodeA);
      } else {
        _sb_lvl.getBlock(_sb_wx, _sb_vy - 1, _sb_wz).set("minecraft:polished_andesite");
      }
      for (let _sb_cy = 0; _sb_cy <= 8; _sb_cy++) {
        _sb_lvl.getBlock(_sb_wx, _sb_vy + _sb_cy, _sb_wz).set("minecraft:air");
      }
    }
  }
  for (let _bh = 0; _bh < _sb_bH - 1; _bh++) {
    _sb_lvl.getBlock(_sb_vx - 2, _sb_vy + _bh, _sb_vz - 2).set("minecraft:stone_bricks");
  }
  _sb_lvl.getBlock(_sb_vx - 2, _sb_vy + _sb_bH - 1, _sb_vz - 2).set("minecraft:sea_lantern");
  if (_sb_bH >= 4) {
    _sb_lvl.getBlock(_sb_vx - 2, _sb_vy + _sb_bH, _sb_vz - 2).set("minecraft:torch");
  }
  for (let _sb_ox = 3; _sb_ox <= 4; _sb_ox++) {
    for (let _sb_oz = -1; _sb_oz <= 1; _sb_oz++) {
      let _sb_owx = _sb_vx + _sb_ox;
      let _sb_owz = _sb_vz + _sb_oz;
      _sb_fillFoundationSkirt(_sb_lvl, _sb_owx, _sb_vy, _sb_owz, false);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sb_owx, _sb_vy - 1, _sb_owz).id))) {
        _sb_lvl.getBlock(_sb_owx, _sb_vy - 1, _sb_owz).set("minecraft:cobblestone");
      }
      for (let _ocy = 0; _ocy <= 6; _ocy++) {
        _sb_lvl.getBlock(_sb_owx, _sb_vy + _ocy, _sb_owz).set("minecraft:air");
      }
      let _sb_useOreB = _sb_oreB && ((Math.abs(_sb_ox + _sb_oz)) % 2 === 1);
      _sb_lvl.getBlock(_sb_owx, _sb_vy, _sb_owz).set(_sb_useOreB ? _sb_oreB : _sb_oreA);
      if (_sb_ox === 3) {
        _sb_lvl.getBlock(_sb_owx, _sb_vy + 1, _sb_owz).set(_sb_useOreB ? _sb_oreB : _sb_oreA);
      }
    }
  }
  return _sb_vy;
}

function _sb_snbtJsonText(_sb_msg) {
  let _j = JSON.stringify({ text: String(_sb_msg || "") });
  return "'" + _j.replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
}

function _sb_getGateMaxHp(_sb_glv) {
  let _g = Math.max(1, Math.min(4, Number(_sb_glv || 1)));
  return ({ 1: 120, 2: 320, 3: 700, 4: 1400 })[_g] || 120;
}

function _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _sb_wlv) {
  let _r = _sb_getWallRadius(Math.max(1, Number(_sb_wlv || 1)));
  return [
    { dir: "north", zh: "北門", axis: "x", face: "north", gx: _sb_cx, gz: _sb_cz - _r },
    { dir: "south", zh: "南門", axis: "x", face: "south", gx: _sb_cx, gz: _sb_cz + _r },
    { dir: "west", zh: "西門", axis: "z", face: "west", gx: _sb_cx - _r, gz: _sb_cz },
    { dir: "east", zh: "東門", axis: "z", face: "east", gx: _sb_cx + _r, gz: _sb_cz }
  ];
}

function _sb_discardTaggedDisplays(_sb_lvl, _sb_tag, _sb_cx, _sb_cy, _sb_cz, _sb_rad) {
  if (!_sb_lvl) return;
  try {
    let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _r = _sb_rad || 96;
    let _ents = _sb_lvl.getEntitiesWithin(new _AABB(_sb_cx - _r, _sb_cy - 16, _sb_cz - _r, _sb_cx + _r, _sb_cy + 40, _sb_cz + _r));
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (_e && _e.tags && _e.tags.contains(_sb_tag)) {
        _e.discard();
      }
    }
  } catch (_eDisc) {}
}

function _sb_makeBarString(_sb_hp, _sb_maxHp) {
  let _ratio = (_sb_maxHp > 0) ? Math.max(0, Math.min(1, _sb_hp / _sb_maxHp)) : 0;
  let _filled = Math.round(_ratio * 10);
  let _col = (_ratio >= 0.6) ? "§a" : ((_ratio >= 0.25) ? "§e" : "§c");
  let _bar = _col;
  for (let _i = 0; _i < 10; _i++) {
    if (_i === _filled) _bar += "§7";
    _bar += (_i < _filled) ? "█" : "░";
  }
  return _bar;
}

function _sb_syncGateHologram(_sb_srv, _sb_lvl, _sb_p, _sb_dir) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wlv = _sb_p.getInt("sb_wall_lv");
  let _tag = "sb_gate_holo_" + _sb_dir;
  _sb_discardTaggedDisplays(_sb_lvl, _tag, _cx, _cy, _cz, 96);
  if (_wlv <= 0) return;

  let _specs = _sb_getGateSpecs(_cx, _cy, _cz, _wlv);
  let _spec = null;
  for (let _i = 0; _i < _specs.length; _i++) {
    if (_specs[_i].dir === _sb_dir) { _spec = _specs[_i]; break; }
  }
  if (!_spec) return;

  let _glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _maxHp = _sb_getGateMaxHp(_glv);
  let _hpKey = "sb_gate_hp_" + _sb_dir;
  let _hp = _sb_p.contains(_hpKey) ? Math.max(0, Math.min(_maxHp, _sb_p.getInt(_hpKey))) : _maxHp;
  let _msg = (_hp > 0)
    ? ("§b§l[" + _spec.zh + " Lv" + _glv + "]\n" + _sb_makeBarString(_hp, _maxHp) + " §f" + _hp + "/" + _maxHp)
    : ("§4§l[" + _spec.zh + " 已被攻破摧毀！]\n§c耐久歸 0・請至司令官緊急修門");
  let _hy = _cy + ((_wlv >= 4) ? 5.25 : 4.25);
  let _nbt = '{billboard:"center",alignment:"center",see_through:0b,background:1711276032,shadow:1b,line_width:220,text:' + _sb_snbtJsonText(_msg) + ',Tags:["sb_gate_holo","' + _tag + '"]}';
  _sb_srv.runCommandSilent("summon minecraft:text_display " + (_spec.gx + 0.5) + " " + _hy + " " + (_spec.gz + 0.5) + " " + _nbt);
}

function _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p) {
  let _dirs = ["north", "south", "west", "east"];
  for (let _i = 0; _i < _dirs.length; _i++) {
    _sb_syncGateHologram(_sb_srv, _sb_lvl, _sb_p, _dirs[_i]);
  }
}

function _sb_resetAllGateHp(_sb_srv, _sb_lvl, _sb_p) {
  let _glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _maxHp = _sb_getGateMaxHp(_glv);
  let _dirs = ["north", "south", "west", "east"];
  for (let _i = 0; _i < _dirs.length; _i++) {
    _sb_p.putInt("sb_gate_hp_" + _dirs[_i], _maxHp);
  }
  _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p);
}

function _sb_damageBaseGate(_sb_srv, _sb_lvl, _sb_p, _sb_dir, _sb_dmg, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _wlv = _sb_p.getInt("sb_wall_lv");
  if (_wlv <= 0) return false;
  let _glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _maxHp = _sb_getGateMaxHp(_glv);
  let _hpKey = "sb_gate_hp_" + _sb_dir;
  let _curHp = _sb_p.contains(_hpKey) ? Math.max(0, _sb_p.getInt(_hpKey)) : _maxHp;
  if (_curHp <= 0) return false;

  let _newHp = Math.max(0, _curHp - Math.max(1, Math.round(Number(_sb_dmg || 1))));
  _sb_p.putInt(_hpKey, _newHp);

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _specs = _sb_getGateSpecs(_cx, _cy, _cz, _wlv);
  let _spec = _specs[0];
  for (let _i = 0; _i < _specs.length; _i++) {
    if (_specs[_i].dir === _sb_dir) { _spec = _specs[_i]; break; }
  }

  let _hitSnd = (_glv >= 2) ? "minecraft:entity.iron_golem.hurt" : "minecraft:entity.zombie.attack_wooden_door";
  _sb_srv.runCommandSilent("playsound " + _hitSnd + " hostile @a " + _spec.gx + " " + (_cy + 1) + " " + _spec.gz + " 0.9 " + (_glv >= 2 ? "0.9" : "0.8"));
  _sb_srv.runCommandSilent("particle minecraft:crit " + (_spec.gx + 0.5) + " " + (_cy + 1.2) + " " + (_spec.gz + 0.5) + " 0.7 0.5 0.7 0.08 8");

  if (_newHp <= 0) {
    for (let _off = -1; _off <= 1; _off++) {
      let _bx = _spec.gx + (_spec.axis === "x" ? _off : 0);
      let _bz = _spec.gz + (_spec.axis === "z" ? _off : 0);
      _sb_lvl.getBlock(_bx, _cy, _bz).set("minecraft:air");
      _sb_lvl.getBlock(_bx, _cy + 1, _bz).set("minecraft:air");
    }
    delete _sb_gateOpenMap[_sb_getWallRadius(_wlv) + "_" + _sb_dir];
    let _brkSnd = (_glv >= 2) ? "minecraft:entity.iron_golem.death" : "minecraft:entity.zombie.break_wooden_door";
    _sb_srv.runCommandSilent("playsound " + _brkSnd + " hostile @a " + _spec.gx + " " + (_cy + 1) + " " + _spec.gz + " 1.4 0.85");
    _sb_srv.runCommandSilent("particle minecraft:explosion " + (_spec.gx + 0.5) + " " + (_cy + 1.2) + " " + (_spec.gz + 0.5) + " 0.8 0.5 0.8 0.05 4");
    _sb_srv.runCommandSilent("title @a times 10 55 15");
    _sb_srv.runCommandSilent('title @a subtitle {"text":"' + _spec.zh + ' 耐久歸 0 已被徹底摧毀，敵軍湧入基地！","color":"red"}');
    _sb_srv.runCommandSilent('title @a title {"text":"⚠ 城門遭攻破消失！ ⚠","color":"dark_red","bold":true}');
    _sb_srv.tell("§4§l[" + _spec.zh + "已被攻破摧毀！] §f" + _spec.zh + "耐久歸 0 完全消失 (" + _spec.gx + ", " + _spec.gz + ")，敵軍正衝向堡壘核心！請至司令官使用[工程緊急修復]重建城門！");
  } else {
    let _lastBash = _sb_p.getInt("sb_last_gate_bash_alert");
    if (_lastBash === 0 || (_sb_tick - _lastBash) >= 160) {
      _sb_p.putInt("sb_last_gate_bash_alert", _sb_tick);
      _sb_srv.tell("§c[" + _spec.zh + "受擊警訊] §f敵軍正在強攻" + _spec.zh + "！剩餘耐久 §e" + _newHp + " / " + _maxHp + " HP§f！");
    }
  }
  _sb_syncGateHologram(_sb_srv, _sb_lvl, _sb_p, _sb_dir);
  return true;
}

function _sb_isVaultProtectedBlock(_sb_p, _sb_bx, _sb_by, _sb_bz) {
  if (!_sb_p || !_sb_p.getBoolean("sb_vault_built")) return false;
  let _vx = _sb_p.getInt("sb_vault_x");
  let _vy = _sb_p.getInt("sb_vault_y");
  let _vz = _sb_p.getInt("sb_vault_z");
  return Math.abs(_sb_bx - _vx) <= 2 && Math.abs(_sb_bz - _vz) <= 2 && _sb_by >= (_vy - 1) && _sb_by <= (_vy + 4);
}

let _sb_lastVaultCopper = -1;

function _sb_updateBaseVaultDisplay(_sb_srv, _sb_lvl, _sb_p, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_p.getBoolean("sb_vault_built")) return;
  let _teamCopper = 0;
  let _formatted = "0 銅";
  try {
    let _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
    _teamCopper = Number(_VE.getTeamTotalCopper(_sb_srv));
    _formatted = String(_VE.formatCoins(_teamCopper));
  } catch (_eVe) {}
  if (!_sb_force && _teamCopper === _sb_lastVaultCopper) return;
  _sb_lastVaultCopper = _teamCopper;

  let _vx = _sb_p.getInt("sb_vault_x");
  let _vy = _sb_p.getInt("sb_vault_y");
  let _vz = _sb_p.getInt("sb_vault_z");

  // 27 display cells in 3x3x3 chamber (bottom layer center-out, then middle, then crown)
  let _spiral = [
    [0, 0], [0, -1], [1, 0], [0, 1], [-1, 0],
    [1, -1], [1, 1], [-1, 1], [-1, -1]
  ];
  let _slots = [];
  for (let _ly = 0; _ly <= 2; _ly++) {
    for (let _si = 0; _si < _spiral.length; _si++) {
      _slots.push([_spiral[_si][0], _ly, _spiral[_si][1]]);
    }
  }

  let _fillCount = (_teamCopper <= 0) ? 0 : Math.min(27, Math.max(1, Math.ceil(Math.log(_teamCopper + 1) / Math.LN10 * 5.2)));
  let _tier = "copper";
  if (_teamCopper >= 10000) _tier = "netherite";
  else if (_teamCopper >= 2500) _tier = "diamond";
  else if (_teamCopper >= 500) _tier = "emerald";
  else if (_teamCopper >= 100) _tier = "gold";
  else if (_teamCopper >= 10) _tier = "iron";

  let _faces = ["north", "east", "south", "west"];
  for (let _idx = 0; _idx < _slots.length; _idx++) {
    let _c = _slots[_idx];
    let _wx = _vx + _c[0];
    let _wy = _vy + _c[1];
    let _wz = _vz + _c[2];
    if (_idx >= _fillCount) {
      _sb_lvl.getBlock(_wx, _wy, _wz).set("minecraft:air");
      continue;
    }
    let _hasAbove = (_idx + 9 < _fillCount);
    let _useSolidBlock = _hasAbove || (_c[0] === 0 && _c[2] === 0 && _fillCount >= 6 && _c[1] < 2) || (_teamCopper >= 1000 && _c[1] === 0);
    try {
      if (_useSolidBlock) {
        _sb_lvl.getBlock(_wx, _wy, _wz).set("lightmanscurrency:coinblock_" + _tier);
      } else {
        _sb_lvl.getBlock(_wx, _wy, _wz).set("lightmanscurrency:coinpile_" + _tier, {
          facing: _faces[_idx % 4],
          waterlogged: "false"
        });
      }
    } catch (_eCoinBlk) {
      _sb_lvl.getBlock(_wx, _wy, _wz).set("minecraft:gold_block");
    }
  }

  _sb_discardTaggedDisplays(_sb_lvl, "sb_vault_holo", _vx, _vy, _vz, 16);
  let _vMsg = "§6§l[基地團隊金庫]\n§e團隊總資金：§f" + _formatted + "\n§7(個人餘額見左下角 HUD・受保護力場)";
  let _vNbt = '{billboard:"center",alignment:"center",see_through:0b,background:1711276032,shadow:1b,line_width:240,text:' + _sb_snbtJsonText(_vMsg) + ',Tags:["sb_vault_holo"]}';
  _sb_srv.runCommandSilent("summon minecraft:text_display " + (_vx + 0.5) + " " + (_vy + 4.35) + " " + (_vz + 0.5) + " " + _vNbt);
}

function _sb_buildBaseVault(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl || !_sb_p) return;
  let _vx = _sb_cx - 14;
  let _vy = _sb_cy;
  let _vz = _sb_cz + 5;
  _sb_clearVolumeAir(_sb_lvl, _vx - 2, _vx + 2, _vz - 2, _vz + 2, _vy, _vy + 5);
  for (let _dx = -2; _dx <= 2; _dx++) {
    for (let _dz = -2; _dz <= 2; _dz++) {
      let _wx = _vx + _dx;
      let _wz = _vz + _dz;
      let _isCorner = (Math.abs(_dx) === 2 && Math.abs(_dz) === 2);
      let _isBorder = (Math.abs(_dx) === 2 || Math.abs(_dz) === 2);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _vy, _wz, _isCorner);
      _sb_lvl.getBlock(_wx, _vy - 1, _wz).set((_dx === 0 && _dz === 0) ? "minecraft:gold_block" : "minecraft:polished_blackstone_bricks");
      if (_isCorner) {
        _sb_lvl.getBlock(_wx, _vy, _wz).set("minecraft:deepslate_bricks");
        _sb_lvl.getBlock(_wx, _vy + 1, _wz).set("minecraft:deepslate_bricks");
        _sb_lvl.getBlock(_wx, _vy + 2, _wz).set("minecraft:deepslate_bricks");
        _sb_lvl.getBlock(_wx, _vy + 3, _wz).set("minecraft:sea_lantern");
      } else if (_isBorder) {
        _sb_lvl.getBlock(_wx, _vy, _wz).set((_dx === 0 && _dz === -2) ? "minecraft:chiseled_polished_blackstone" : "minecraft:glass");
        _sb_lvl.getBlock(_wx, _vy + 1, _wz).set("minecraft:glass");
        _sb_lvl.getBlock(_wx, _vy + 2, _wz).set("minecraft:glass");
        _sb_lvl.getBlock(_wx, _vy + 3, _wz).set("minecraft:polished_deepslate_slab", { type: "bottom" });
      }
    }
  }
  // Roof glass skylight over 3x3 showcase
  for (let _rx = -1; _rx <= 1; _rx++) {
    for (let _rz = -1; _rz <= 1; _rz++) {
      _sb_lvl.getBlock(_vx + _rx, _vy + 3, _vz + _rz).set("minecraft:tinted_glass");
    }
  }
  _sb_placeWallSign(_sb_srv, _sb_lvl, _vx, _vy, _vz - 3, "north", ["§6§l[基地團隊金庫]", "§e全員資金具象化展示", "§7個人資金見左下角", "§a防護力場保護中"]);
  _sb_p.putBoolean("sb_vault_built", true);
  _sb_p.putInt("sb_vault_x", _vx);
  _sb_p.putInt("sb_vault_y", _vy);
  _sb_p.putInt("sb_vault_z", _vz);
  _sb_clearPlayerBlockMarksInBox(_sb_p, _vx - 3, _vy - 2, _vz - 3, _vx + 3, _vy + 5, _vz + 3);
  _sb_updateBaseVaultDisplay(_sb_srv, _sb_lvl, _sb_p, true);
}

function _sb_repairFortressGates(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wallLv) {
  let _srv = _sb_lvl ? _sb_lvl.server : null;
  if (_srv && _srv.persistentData) {
    _sb_repairAllBaseDefenses(_srv, _sb_lvl, _srv.persistentData);
  }
}

function _sb_buildStarterCampT0(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  let _r0 = 22;
  // Clear tall grass & vegetation FIRST (top-down, flag 50) BEFORE replacing floor blocks so 0 stray seeds ever drop
  for (let _sb_dx = -_r0; _sb_dx <= _r0; _sb_dx++) {
    for (let _sb_dz = -_r0; _sb_dz <= _r0; _sb_dz++) {
      let _sb_wx = _sb_cx + _sb_dx;
      let _sb_wz = _sb_cz + _sb_dz;
      _sb_clearColumnAir(_sb_lvl, _sb_wx, _sb_wz, _sb_cy, _sb_cy + 28);
      let _isEdge = (Math.abs(_sb_dx) === _r0 || Math.abs(_sb_dz) === _r0);
      _sb_fillFoundationSkirt(_sb_lvl, _sb_wx, _sb_cy, _sb_wz, _isEdge);
      let _isHighway = (Math.abs(_sb_dx) <= 1 || Math.abs(_sb_dz) <= 1);
      let _isCurb = (Math.abs(_sb_dx) === 2 || Math.abs(_sb_dz) === 2);
      if (Math.abs(_sb_dx) <= 1 && Math.abs(_sb_dz) <= 1) {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set("minecraft:iron_block");
      } else if (_isEdge || (!_isHighway && _isCurb)) {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set("minecraft:polished_deepslate");
      } else {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set(_isHighway ? "minecraft:gray_concrete" : "minecraft:light_gray_concrete");
      }
    }
  }

  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r0, _r0 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r0, "minecraft:polished_deepslate");
  _sb_lvl.getBlock(_sb_cx, _sb_cy, _sb_cz).set("minecraft:beacon");

  // Perimeter corner floodlights at open T0 pad corners (no walls or watchtowers yet)
  let _sb_t0Markers = [[-_r0, -_r0], [-_r0, _r0], [_r0, -_r0], [_r0, _r0]];
  for (let _tm = 0; _tm < _sb_t0Markers.length; _tm++) {
    let _mx = _sb_cx + _sb_t0Markers[_tm][0];
    let _mz = _sb_cz + _sb_t0Markers[_tm][1];
    _sb_lvl.getBlock(_mx, _sb_cy, _mz).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_mx, _sb_cy + 1, _mz).set("minecraft:sea_lantern");
  }

  // Asymmetric tactical courtyard lighting & low FOB sandbag barricades (breaks rigid grid monotony)
  let _sb_streetLamps = [
    [_sb_cx - 2, _sb_cz - 18], [_sb_cx + 2, _sb_cz - 18],
    [_sb_cx - 2, _sb_cz + 18], [_sb_cx + 2, _sb_cz + 18],
    [_sb_cx + 17, _sb_cz - 3], [_sb_cx - 17, _sb_cz + 2]
  ];
  for (let _sl = 0; _sl < _sb_streetLamps.length; _sl++) {
    let _slx = _sb_streetLamps[_sl][0];
    let _slz = _sb_streetLamps[_sl][1];
    _sb_lvl.getBlock(_slx, _sb_cy, _slz).set("minecraft:iron_bars");
    _sb_lvl.getBlock(_slx, _sb_cy + 1, _slz).set("minecraft:iron_bars");
    _sb_lvl.getBlock(_slx, _sb_cy + 2, _slz).set("minecraft:sea_lantern");
  }
  let _sb_fobAccents = [
    [_sb_cx + 11, _sb_cz - 9, "superbwarfare:sandbag", "minecraft:polished_deepslate"],
    [_sb_cx + 12, _sb_cz - 9, "superbwarfare:sandbag", "minecraft:polished_deepslate"],
    [_sb_cx + 12, _sb_cz - 8, "superbwarfare:ammo_box", "minecraft:barrel"],
    [_sb_cx - 4, _sb_cz + 14, "fcp:hesco_sand", "minecraft:polished_deepslate"],
    [_sb_cx - 4, _sb_cz + 15, "fcp:hesco_sand", "minecraft:polished_deepslate"],
    [_sb_cx + 13, _sb_cz + 13, "superbwarfare:ammo_box", "minecraft:barrel"],
    [_sb_cx + 14, _sb_cz + 13, "superbwarfare:sandbag", "minecraft:polished_deepslate"]
  ];
  for (let _fa = 0; _fa < _sb_fobAccents.length; _fa++) {
    _sb_safeSetBlock(_sb_lvl, _sb_fobAccents[_fa][0], _sb_cy, _sb_fobAccents[_fa][1], _sb_fobAccents[_fa][2], _sb_fobAccents[_fa][3]);
  }

  // Starter utility stations (aligned inside future Lv2 NW Command HQ 1F -15..-6, -15..-7)
  _sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 14).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 14).set("minecraft:furnace", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 11, _sb_cy, _sb_cz - 14).set("minecraft:furnace", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 9).set("minecraft:chest", { facing: "north" });
  _sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 9).set("minecraft:chest", { facing: "north" });

  // Spacious SW Barracks camo-canopy 4-bed shelter (-15..-7, +12..+17) — zero overlap with Lv2 enclosure walls!
  for (let _bx = -15; _bx <= -7; _bx++) {
    for (let _bz = 14; _bz <= 17; _bz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _bx, _sb_cy + 3, _sb_cz + _bz, "oritech:iron_plating_block", "minecraft:deepslate_tile_slab");
    }
  }
  let _sb_camoPosts = [[-15, 14], [-7, 14], [-15, 17], [-7, 17]];
  for (let _cp = 0; _cp < _sb_camoPosts.length; _cp++) {
    for (let _py = 0; _py <= 2; _py++) {
      _sb_lvl.getBlock(_sb_cx + _sb_camoPosts[_cp][0], _sb_cy + _py, _sb_cz + _sb_camoPosts[_cp][1]).set("minecraft:iron_bars");
    }
  }
  _sb_lvl.getBlock(_sb_cx - 11, _sb_cy + 2, _sb_cz + 14).set("minecraft:sea_lantern");
  let _sb_bedIds = ["minecraft:red_bed", "minecraft:blue_bed", "minecraft:green_bed", "minecraft:yellow_bed"];
  let _sb_bedDxList = [-14, -12, -10, -8];
  for (let _bi = 0; _bi < _sb_bedIds.length; _bi++) {
    let _bwx = _sb_cx + _sb_bedDxList[_bi];
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 15).set(_sb_bedIds[_bi], { facing: "south", part: "foot" });
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 16).set(_sb_bedIds[_bi], { facing: "south", part: "head" });
  }

  _sb_buildBaseVault(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz);
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 32);
}

function _sb_buildFortressTier1Walls(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  let _r0 = 22;
  // Perimeter defensive walls (Modern Hesco + Steel + Sandbag) & 4 N/S/E/W gates
  for (let _sb_dx = -_r0; _sb_dx <= _r0; _sb_dx++) {
    for (let _sb_dz = -_r0; _sb_dz <= _r0; _sb_dz++) {
      if (Math.abs(_sb_dx) !== _r0 && Math.abs(_sb_dz) !== _r0) continue;
      let _sb_wx = _sb_cx + _sb_dx;
      let _sb_wz = _sb_cz + _sb_dz;
      let _sb_isGate = (Math.abs(_sb_dx) <= 1 && Math.abs(_sb_dz) === _r0) || (Math.abs(_sb_dz) <= 1 && Math.abs(_sb_dx) === _r0);
      if (_sb_isGate) {
        let _sb_gFace = (_sb_dz === -_r0) ? "north" : ((_sb_dz === _r0) ? "south" : ((_sb_dx === -_r0) ? "west" : "east"));
        _sb_lvl.getBlock(_sb_wx, _sb_cy, _sb_wz).set("minecraft:oak_door", { facing: _sb_gFace, half: "lower", hinge: "left", open: "false" });
        _sb_lvl.getBlock(_sb_wx, _sb_cy + 1, _sb_wz).set("minecraft:oak_door", { facing: _sb_gFace, half: "upper", hinge: "left", open: "false" });
        _sb_lvl.getBlock(_sb_wx, _sb_cy + 2, _sb_wz).set("minecraft:yellow_concrete");
        _sb_lvl.getBlock(_sb_wx, _sb_cy + 3, _sb_wz).set("minecraft:deepslate_brick_slab", { type: "bottom" });
      } else {
        let _isPost = (Math.abs(_sb_dx) % 5 === 0 && Math.abs(_sb_dz) % 5 === 0);
        _sb_lvl.getBlock(_sb_wx, _sb_cy, _sb_wz).set("minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 1, _sb_wz, _isPost ? "superbwarfare:steel_block" : "fcp:hesco_sand", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 2, _sb_wz, _isPost ? "oritech:iron_plating_block" : "minecraft:polished_deepslate", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 3, _sb_wz, ((Math.abs(_sb_dx) + Math.abs(_sb_dz)) % 2 === 0) ? "superbwarfare:sandbag" : "minecraft:deepslate_brick_slab", "minecraft:deepslate_brick_slab");
      }
    }
  }

  // Gatehouse arch pillars & outer corner buttresses
  let _sb_gateArchPosts = [
    [_sb_cx - 2, _sb_cz - _r0], [_sb_cx + 2, _sb_cz - _r0],
    [_sb_cx - 2, _sb_cz + _r0], [_sb_cx + 2, _sb_cz + _r0],
    [_sb_cx - _r0, _sb_cz - 2], [_sb_cx - _r0, _sb_cz + 2],
    [_sb_cx + _r0, _sb_cz - 2], [_sb_cx + _r0, _sb_cz + 2]
  ];
  for (let _gp = 0; _gp < _sb_gateArchPosts.length; _gp++) {
    _sb_safeSetBlock(_sb_lvl, _sb_gateArchPosts[_gp][0], _sb_cy + 3, _sb_gateArchPosts[_gp][1], "superbwarfare:steel_block", "minecraft:polished_deepslate");
  }
  let _sb_gateLamps = [
    [_sb_cx, _sb_cy + 3, _sb_cz - (_r0 + 1)], [_sb_cx, _sb_cy + 3, _sb_cz + (_r0 + 1)],
    [_sb_cx - (_r0 + 1), _sb_cy + 3, _sb_cz], [_sb_cx + (_r0 + 1), _sb_cy + 3, _sb_cz]
  ];
  for (let _gl = 0; _gl < _sb_gateLamps.length; _gl++) {
    _sb_lvl.getBlock(_sb_gateLamps[_gl][0], _sb_gateLamps[_gl][1], _sb_gateLamps[_gl][2]).set("minecraft:sea_lantern");
  }

  // 4 corner watchtower platforms & Sea Lantern floodlights
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _sb_c = 0; _sb_c < _sb_corners.length; _sb_c++) {
    let _sb_sx = _sb_corners[_sb_c][0];
    let _sb_sz = _sb_corners[_sb_c][1];
    for (let _sb_ox = _r0 - 2; _sb_ox <= _r0; _sb_ox++) {
      for (let _sb_oz = _r0 - 2; _sb_oz <= _r0; _sb_oz++) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _sb_sx * _sb_ox, _sb_cy + 2, _sb_cz + _sb_sz * _sb_oz, "oritech:iron_plating_block", "minecraft:polished_deepslate");
      }
    }
    let _sb_lx = _sb_cx + _sb_sx * _r0;
    let _sb_lz = _sb_cz + _sb_sz * _r0;
    _sb_safeSetBlock(_sb_lvl, _sb_lx, _sb_cy + 3, _sb_lz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_lx, _sb_cy + 4, _sb_lz).set("minecraft:sea_lantern");
  }

  let _sb_wallTorches = [
    [_sb_cx - 2, _sb_cy + 4, _sb_cz - _r0], [_sb_cx + 2, _sb_cy + 4, _sb_cz - _r0],
    [_sb_cx - 2, _sb_cy + 4, _sb_cz + _r0], [_sb_cx + 2, _sb_cy + 4, _sb_cz + _r0],
    [_sb_cx - _r0, _sb_cy + 4, _sb_cz - 2], [_sb_cx - _r0, _sb_cy + 4, _sb_cz + 2],
    [_sb_cx + _r0, _sb_cy + 4, _sb_cz - 2], [_sb_cx + _r0, _sb_cy + 4, _sb_cz + 2]
  ];
  for (let _sb_t = 0; _sb_t < _sb_wallTorches.length; _sb_t++) {
    let _sb_tp = _sb_wallTorches[_sb_t];
    _sb_lvl.getBlock(_sb_tp[0], _sb_tp[1], _sb_tp[2]).set("minecraft:sea_lantern");
  }

  _sb_buildFortressLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz);
  _sb_resetAllGateHp(_sb_srv, _sb_lvl, _sb_p);
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 32);
}

function _sb_buildStarterFortress(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  let _srv = _sb_lvl ? _sb_lvl.server : null;
  let _p = _srv ? _srv.persistentData : null;
  _sb_buildStarterCampT0(_srv, _sb_lvl, _p, _sb_cx, _sb_cy, _sb_cz);
  _sb_buildFortressTier1Walls(_srv, _sb_lvl, _p, _sb_cx, _sb_cy, _sb_cz);
}

function _sb_buildFortressLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  let _sb_firstPos = "";
  for (let _sb_c = 0; _sb_c < _sb_corners.length; _sb_c++) {
    let _sb_sx = _sb_corners[_sb_c][0];
    let _sb_sz = _sb_corners[_sb_c][1];
    let _sb_colX = _sb_cx + _sb_sx * 20;
    let _sb_ladX = _sb_cx + _sb_sx * 19;
    let _sb_ladZ = _sb_cz + _sb_sz * 21;
    let _sb_facing = (_sb_sx === 1) ? "west" : "east";
    for (let _sb_dy = 0; _sb_dy <= 2; _sb_dy++) {
      _sb_lvl.getBlock(_sb_colX, _sb_cy + _sb_dy, _sb_ladZ).set("minecraft:stone_bricks");
      _sb_lvl.getBlock(_sb_ladX, _sb_cy + _sb_dy, _sb_ladZ).set("minecraft:ladder", { facing: _sb_facing });
    }
    if (_sb_c === 0) {
      _sb_firstPos = _sb_ladX + " " + _sb_cy + " " + _sb_ladZ;
    }
  }
  console.info("[StarfallBastion] Watchtower ladders built (sample=" + _sb_firstPos + ")");
}

function _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wallR, _sb_topDy, _sb_pillarBlk) {
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _c = 0; _c < _sb_corners.length; _c++) {
    let _sx = _sb_corners[_c][0];
    let _sz = _sb_corners[_c][1];
    let _colX = _sb_cx + _sx * (_sb_wallR - 2);
    let _ladX = _sb_cx + _sx * (_sb_wallR - 3);
    let _ladZ = _sb_cz + _sz * (_sb_wallR - 1);
    let _facing = (_sx === 1) ? "west" : "east";
    _sb_fillFoundationSkirt(_sb_lvl, _ladX, _sb_cy, _ladZ, false);
    if (_sb_isReplaceable(String(_sb_lvl.getBlock(_ladX, _sb_cy - 1, _ladZ).id))) {
      _sb_lvl.getBlock(_ladX, _sb_cy - 1, _ladZ).set("minecraft:stone_bricks");
    }
    for (let _dy = 0; _dy <= _sb_topDy + 1; _dy++) {
      _sb_lvl.getBlock(_ladX, _sb_cy + _dy, _ladZ).set("minecraft:air");
    }
    for (let _dy2 = 0; _dy2 <= _sb_topDy; _dy2++) {
      _sb_lvl.getBlock(_colX, _sb_cy + _dy2, _ladZ).set(_sb_pillarBlk);
      _sb_lvl.getBlock(_ladX, _sb_cy + _dy2, _ladZ).set("minecraft:ladder", { facing: _facing });
    }
  }
}

let _SB_WORLD_FEATURES = [
  // Ring 1: 8 Safe Outer Starter Clusters (72-88m, clear of Lv5 55m walls)
  { id: "R1_N", kind: "ore_r1", x: 0, z: -76, name: "R1 北區鐵煤礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_iron", nodeB: "oritech:resource_node_coal", oreA: "minecraft:iron_ore", oreB: "minecraft:coal_ore" },
  { id: "R1_NE", kind: "ore_r1", x: 74, z: -74, name: "R1 東北銅煤礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_copper", nodeB: "oritech:resource_node_coal", oreA: "minecraft:copper_ore", oreB: "minecraft:coal_ore" },
  { id: "R1_E", kind: "ore_r1", x: 82, z: 8, name: "R1 東區鐵銅礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_iron", nodeB: "oritech:resource_node_copper", oreA: "minecraft:iron_ore", oreB: "minecraft:copper_ore" },
  { id: "R1_SE", kind: "ore_r1", x: 72, z: 74, name: "R1 東南紅石鐵礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_redstone", nodeB: "oritech:resource_node_iron", oreA: "minecraft:redstone_ore", oreB: "minecraft:iron_ore" },
  { id: "R1_S", kind: "ore_r1", x: -8, z: 82, name: "R1 南區煤銅礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_coal", nodeB: "oritech:resource_node_copper", oreA: "minecraft:coal_ore", oreB: "minecraft:copper_ore" },
  { id: "R1_SW", kind: "ore_r1", x: -74, z: 72, name: "R1 西南鐵紅石礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_iron", nodeB: "oritech:resource_node_redstone", oreA: "minecraft:iron_ore", oreB: "minecraft:redstone_ore" },
  { id: "R1_W", kind: "ore_r1", x: -84, z: -8, name: "R1 西區銅煤礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_copper", nodeB: "oritech:resource_node_coal", oreA: "minecraft:copper_ore", oreB: "minecraft:coal_ore" },
  { id: "R1_NW", kind: "ore_r1", x: -72, z: -74, name: "R1 西北紅石鐵礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_redstone", nodeB: "oritech:resource_node_iron", oreA: "minecraft:redstone_ore", oreB: "minecraft:iron_ore" },

  // Ring 2: 8 Nickel & Strategic Alloy Ore Nodes (204-252m)
  { id: "R2_NNE", kind: "ore_r2", x: 88, z: -184, name: "R2 金鎳合金礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_gold", ores: ["oritech:nickel_ore", "oritech:deepslate_nickel_ore", "minecraft:gold_ore"], guards: ["undead_revamp2:thehunter", "undead_revamp2:thehunter", "undead_revamp2:thespitter"] },
  { id: "R2_ENE", kind: "ore_r2", x: 208, z: -92, name: "R2 鎳鐵軍工礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_iron", ores: ["oritech:nickel_ore", "oritech:deepslate_nickel_ore", "minecraft:iron_ore"], guards: ["undead_revamp2:bomber", "undead_revamp2:bomber", "undead_revamp2:neocrorines", "undead_revamp2:neocrorines"] },
  { id: "R2_ESE", kind: "ore_r2", x: 236, z: 76, name: "R2 鑽鎳高能礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_diamond", ores: ["oritech:deepslate_nickel_ore", "minecraft:diamond_ore"], guards: ["undead_revamp2:theheavy", "undead_revamp2:thehunter", "undead_revamp2:thehunter"] },
  { id: "R2_SSE", kind: "ore_r2", x: 112, z: 218, name: "R2 銅鎳合金礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_copper", ores: ["oritech:nickel_ore", "minecraft:copper_ore"], guards: ["undead_revamp2:thespitter", "undead_revamp2:thespitter", "undead_revamp2:thelurker", "undead_revamp2:thelurker"] },
  { id: "R2_SSW", kind: "ore_r2", x: -96, z: 204, name: "R2 石英紅石礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_redstone", nodeB: "oritech:resource_node_nickel", ores: ["minecraft:nether_quartz_ore", "minecraft:deepslate_redstone_ore", "oritech:nickel_ore"], guards: ["undead_revamp2:thesmoker", "undead_revamp2:thesmoker", "minecraft:skeleton", "minecraft:skeleton"] },
  { id: "R2_WSW", kind: "ore_r2", x: -224, z: 84, name: "R2 鎳銅電能礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_copper", ores: ["oritech:deepslate_nickel_ore", "minecraft:copper_ore"], guards: ["undead_revamp2:bigsucker", "undead_revamp2:clogger", "undead_revamp2:clogger"] },
  { id: "R2_WNW", kind: "ore_r2", x: -212, z: -108, name: "R2 鎳鐵裝甲礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_gold", ores: ["oritech:deepslate_nickel_ore", "minecraft:deepslate_gold_ore", "minecraft:iron_ore"], guards: ["undead_revamp2:theheavy", "undead_revamp2:thespitter", "undead_revamp2:thespitter"] },
  { id: "R2_NNW", kind: "ore_r2", x: -98, z: -232, name: "R2 鈾鎳核能礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_uranium", nodeB: "oritech:resource_node_nickel", ores: ["oritech:deepslate_uranium_ore", "oritech:deepslate_nickel_ore", "minecraft:deepslate_diamond_ore"], guards: ["mutantmonsters:mutant_creeper", "undead_revamp2:thehunter", "undead_revamp2:thehunter"] },

  // Ring 3: 6 Platinum & Rare Resource Craters (462-566m)
  { id: "R3_N", kind: "ore_r3", x: -42, z: -460, name: "R3 北境賽特斯鉑坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: true, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_diamond", ores: ["oritech:deepslate_platinum_ore", "minecraft:nether_quartz_ore", "minecraft:deepslate_diamond_ore"], guards: ["mutantmonsters:mutant_enderman", "undead_revamp2:theimmortal", "undead_revamp2:theimmortal", "undead_revamp2:thespitter", "undead_revamp2:thespitter"] },
  { id: "R3_ENE", kind: "ore_r3", x: 435, z: -195, name: "R3 東北核能鈾鉑坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: false, nodeA: "oritech:resource_node_uranium", nodeB: "oritech:resource_node_platinum", ores: ["oritech:deepslate_uranium_ore", "oritech:deepslate_platinum_ore"], guards: ["mutantmonsters:mutant_creeper", "undead_revamp2:theheavy", "undead_revamp2:bomber", "undead_revamp2:bomber", "undead_revamp2:bomber"] },
  { id: "R3_SE", kind: "ore_r3", x: 395, z: 385, name: "R3 東南遠古鉑金坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: false, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_diamond", ores: ["oritech:deepslate_platinum_ore", "minecraft:ancient_debris", "minecraft:deepslate_diamond_ore"], guards: ["mutantmonsters:mutant_zombie", "undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:thehorrors", "undead_revamp2:thehorrors"] },
  { id: "R3_S", kind: "ore_r3", x: -65, z: 525, name: "R3 南境鉑鎳戰略坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: false, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_nickel", ores: ["oritech:deepslate_platinum_ore", "oritech:deepslate_nickel_ore", "minecraft:deepslate_redstone_ore"], guards: ["mutantmonsters:mutant_skeleton", "undead_revamp2:thebeartamer", "undead_revamp2:thebeartamer", "undead_revamp2:thehunter", "undead_revamp2:thehunter"] },
  { id: "R3_WSW", kind: "ore_r3", x: -485, z: 180, name: "R3 西南重裝鉑鐵坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: false, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_iron", ores: ["oritech:deepslate_platinum_ore", "minecraft:deepslate_gold_ore", "minecraft:deepslate_iron_ore"], guards: ["mutantmonsters:mutant_zombie", "undead_revamp2:bigsucker", "undead_revamp2:bigsucker", "undead_revamp2:theheavy", "undead_revamp2:theheavy"] },
  { id: "R3_NW", kind: "ore_r3", x: -410, z: -390, name: "R3 西北完美鉑金坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: true, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_platinum", ores: ["oritech:deepslate_platinum_ore", "minecraft:ancient_debris"], guards: ["mutantmonsters:mutant_enderman", "mutantmonsters:mutant_skeleton", "undead_revamp2:lechery", "undead_revamp2:lechery"] },

  // 6 High-Value Handcrafted Strategic POIs (298-1058m)
  { id: "POI_1_AIRLIFT", kind: "pois", x: 230, z: -190, name: "空運殘骸 [T2]", clearedName: "✓ 空運殘骸 (已探索)", symbol: "資", color: "GOLD", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t2_airlift", guards: ["undead_revamp2:thehunter", "undead_revamp2:thehunter", "undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:thespitter", "undead_revamp2:bomber"] },
  { id: "POI_2_BUNKER", kind: "pois", x: -255, z: 165, name: "前沿軍械地堡 [T2]", clearedName: "✓ 前沿軍械地堡 (已探索)", symbol: "資", color: "GOLD", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t2_armory", guards: ["undead_revamp2:theheavy", "undead_revamp2:neocrorines", "undead_revamp2:neocrorines", "minecraft:skeleton", "minecraft:skeleton", "undead_revamp2:clogger"] },
  { id: "POI_3_ORITECH", kind: "pois", x: -185, z: -455, name: "廢棄科研站 [T3]", clearedName: "✓ 廢棄科研站 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t3_oritech_lab", guards: ["mutantmonsters:mutant_creeper", "mutantmonsters:mutant_enderman", "undead_revamp2:thespectre", "undead_revamp2:thespectre", "undead_revamp2:thesmoker", "undead_revamp2:thesmoker"] },
  { id: "POI_4_ARTILLERY", kind: "pois", x: 490, z: 110, name: "遺棄重砲陣地 [T3]", clearedName: "✓ 遺棄重砲陣地 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t3_artillery", guards: ["mutantmonsters:mutant_skeleton", "undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:bomber", "undead_revamp2:bomber", "undead_revamp2:thespitter"] },
  { id: "POI_5_VAULT", kind: "pois", x: -465, z: 435, name: "封鎖金庫 [T4]", clearedName: "✓ 封鎖金庫 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t4_vault", guards: ["mutantmonsters:mutant_zombie", "mutantmonsters:mutant_skeleton", "undead_revamp2:theimmortal", "undead_revamp2:theimmortal", "undead_revamp2:thehorrors", "undead_revamp2:thehorrors", "undead_revamp2:bigsucker"] },
  { id: "POI_6_RADAR", kind: "pois", x: 748, z: 748, name: "雷達前哨 [FOB]", clearedName: "✓ 雷達前哨 (已探索)", symbol: "哨", color: "AQUA", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t4_citadel_fob", guards: ["mutantmonsters:mutant_zombie", "mutantmonsters:mutant_enderman", "undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:thebeartamer", "undead_revamp2:thebeartamer", "minecraft:blaze", "minecraft:blaze"] }
];

function _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_x, _sb_y, _sb_z, _sb_facing, _sb_lootTableId) {
  let _sb_blkId = Platform.isLoaded("lootr") ? "lootr:lootr_chest" : "minecraft:chest";
  _sb_lvl.getBlock(_sb_x, _sb_y, _sb_z).set(_sb_blkId, { facing: _sb_facing || "south" });
  if (_sb_srv) {
    _sb_srv.runCommandSilent('data merge block ' + _sb_x + ' ' + _sb_y + ' ' + _sb_z + ' {LootTable:"' + _sb_lootTableId + '"}');
  }
}

function _sb_spawnFeatureGuards(_sb_lvl, _sb_p, _sb_fx, _sb_fy, _sb_fz, _sb_guards, _sb_extraTags) {
  let _sb_diff = String(_sb_p.getString("sb_difficulty") || "standard").toLowerCase();
  let _sb_extra = { relaxed: 0, standard: 1, nightmare: 2, apocalypse: 3 }[_sb_diff] || 0;
  let _sb_list = _sb_guards.slice();
  let _sb_extraPool = ["undead_revamp2:theheavy", "undead_revamp2:thehunter", "undead_revamp2:thespitter"];
  for (let _ex = 0; _ex < _sb_extra; _ex++) {
    _sb_list.push(_sb_extraPool[_ex % _sb_extraPool.length]);
  }
  for (let _i = 0; _i < _sb_list.length; _i++) {
    let _ang = (_i / Math.max(1, _sb_list.length)) * Math.PI * 2.0;
    let _gx = Math.floor(_sb_fx + Math.cos(_ang) * 5.0);
    let _gz = Math.floor(_sb_fz + Math.sin(_ang) * 5.0);
    let _gy = _sb_findSurfaceY(_sb_lvl, _gx, _gz);
    if (Math.abs(_gy - _sb_fy) > 6) _gy = _sb_fy;
    let _m = _sb_lvl.createEntity(_sb_list[_i]);
    if (!_m) continue;
    _m.setPosition(_gx + 0.5, _gy, _gz + 0.5);
    if (typeof _m.setPersistenceRequired === "function") _m.setPersistenceRequired();
    for (let _t = 0; _t < _sb_extraTags.length; _t++) {
      _m.addTag(_sb_extraTags[_t]);
    }
    _m.spawn();
    _sb_equipDefaultMobWeapon(_m);
  }
}

function _sb_buildBaseMarkersAndStarterOres(_sb_lvl, _sb_cx, _sb_cz, _sb_p) {
  let _sb_cy = _sb_p ? _sb_p.getInt("sb_core_y") : _sb_findSurfaceY(_sb_lvl, _sb_cx, _sb_cz);
  // 4 inner diagonal 3x3 Deep-Drill pads at (+-32, +-32) — Tier-1 starter ores only (Nickel=R2, Platinum=R3)
  _sb_placeSurfaceVein(_sb_lvl, _sb_cx - 32, _sb_cz - 32, "oritech:resource_node_iron", "oritech:resource_node_coal", "minecraft:iron_ore", "minecraft:coal_ore", 3, _sb_cy);
  _sb_placeSurfaceVein(_sb_lvl, _sb_cx + 32, _sb_cz - 32, "oritech:resource_node_copper", "oritech:resource_node_coal", "minecraft:copper_ore", "minecraft:coal_ore", 3, _sb_cy);
  _sb_placeSurfaceVein(_sb_lvl, _sb_cx - 32, _sb_cz + 32, "oritech:resource_node_redstone", "oritech:resource_node_gold", "minecraft:redstone_ore", "minecraft:gold_ore", 3, _sb_cy);
  _sb_placeSurfaceVein(_sb_lvl, _sb_cx + 32, _sb_cz + 32, "oritech:resource_node_iron", "oritech:resource_node_redstone", "minecraft:iron_ore", "minecraft:redstone_ore", 3, _sb_cy);

  // Ring 1: 8 Safe Outer Starter Clusters (60-82m) built immediately at world boot
  for (let _i = 0; _i < _SB_WORLD_FEATURES.length; _i++) {
    let _f = _SB_WORLD_FEATURES[_i];
    if (_f.kind !== "ore_r1") continue;
    let _vx = _sb_cx + _f.x;
    let _vz = _sb_cz + _f.z;
    let _vy = _sb_placeSurfaceVein(_sb_lvl, _vx, _vz, _f.nodeA, _f.nodeB, _f.oreA, _f.oreB, 4, null);
    if (_sb_p) {
      _sb_p.putBoolean("sb_wg_" + _f.id, true);
      _sb_p.putInt("sb_wfy_" + _f.id, _vy);
    }
  }
}

function _sb_mapResourceNodeToItem(_sb_nodeId) {
  let _id = String(_sb_nodeId || "");
  if (_id === "oritech:resource_node_iron") return "minecraft:raw_iron";
  if (_id === "oritech:resource_node_copper") return "minecraft:raw_copper";
  if (_id === "oritech:resource_node_coal") return "minecraft:coal";
  if (_id === "oritech:resource_node_redstone") return "minecraft:redstone";
  if (_id === "oritech:resource_node_gold") return "minecraft:raw_gold";
  if (_id === "oritech:resource_node_diamond") return "minecraft:diamond";
  if (_id === "oritech:resource_node_nickel") return "oritech:raw_nickel";
  if (_id === "oritech:resource_node_platinum") return "oritech:raw_platinum";
  if (_id === "oritech:resource_node_uranium") return "oritech:raw_uranium";
  return "minecraft:raw_iron";
}

function _sb_getAllOreNodes(_sb_p) {
  let _cx = _sb_p ? _sb_p.getInt("sb_core_x") : 0;
  let _cy = _sb_p ? _sb_p.getInt("sb_core_y") : 64;
  let _cz = _sb_p ? _sb_p.getInt("sb_core_z") : 0;
  let _nodes = [
    { id: "INNER_NW", x: _cx - 32, z: _cz - 32, name: "基地西北 鐵煤礦點", tier: "inner", outputs: ["minecraft:raw_iron", "minecraft:coal"], defaultY: _cy, feature: null },
    { id: "INNER_NE", x: _cx + 32, z: _cz - 32, name: "基地東北 銅煤礦點", tier: "inner", outputs: ["minecraft:raw_copper", "minecraft:coal"], defaultY: _cy, feature: null },
    { id: "INNER_SW", x: _cx - 32, z: _cz + 32, name: "基地西南 紅石金礦點", tier: "inner", outputs: ["minecraft:redstone", "minecraft:raw_gold"], defaultY: _cy, feature: null },
    { id: "INNER_SE", x: _cx + 32, z: _cz + 32, name: "基地東南 鐵紅石礦點", tier: "inner", outputs: ["minecraft:raw_iron", "minecraft:redstone"], defaultY: _cy, feature: null }
  ];
  for (let _i = 0; _i < _SB_WORLD_FEATURES.length; _i++) {
    let _f = _SB_WORLD_FEATURES[_i];
    if (_f.kind !== "ore_r1" && _f.kind !== "ore_r2" && _f.kind !== "ore_r3") continue;
    let _outA = _sb_mapResourceNodeToItem(_f.nodeA);
    let _outs = [_outA];
    if (_f.nodeB) {
      let _outB = _sb_mapResourceNodeToItem(_f.nodeB);
      if (_outB !== _outA) _outs.push(_outB);
    }
    _nodes.push({
      id: _f.id,
      x: _cx + _f.x,
      z: _cz + _f.z,
      name: _f.name,
      tier: _f.kind,
      outputs: _outs,
      defaultY: null,
      feature: _f
    });
  }
  return _nodes;
}

function _sb_getMinerTierSpec(_sb_lv) {
  let _lv = Math.max(1, Math.min(5, Number(_sb_lv || 1)));
  return ({
    1: { lv: 1, name: "簡易泵壓鑽機", intervalTicks: 600, amount: 1, machineBlock: "oritech:pump_block", accentBlock: "minecraft:iron_bars", topBlock: "minecraft:lantern", costCopper: 10, matId: null, matCnt: 0, matLabel: "無", matShort: "無" },
    2: { lv: 2, name: "工業粉碎鑽機", intervalTicks: 440, amount: 2, machineBlock: "oritech:pulverizer_block", accentBlock: "minecraft:copper_block", topBlock: "minecraft:glowstone", costCopper: 30, matId: "minecraft:iron_ingot", matCnt: 8, matLabel: "鐵錠×8", matShort: "鐵錠" },
    3: { lv: 3, name: "深層重型鑽井塔", intervalTicks: 320, amount: 4, machineBlock: "oritech:deep_drill_block", accentBlock: "minecraft:polished_deepslate_wall", topBlock: "minecraft:sea_lantern", costCopper: 60, matId: "minecraft:iron_ingot", matCnt: 12, matLabel: "鐵錠×12", matShort: "鐵錠" },
    4: { lv: 4, name: "軌道雷射採礦機", intervalTicks: 240, amount: 7, machineBlock: "oritech:laser_arm_block", accentBlock: "oritech:quarry_beam_ring", topBlock: "minecraft:shroomlight", costCopper: 100, matId: "oritech:nickel_ingot", matCnt: 6, matLabel: "鎳錠×6", matShort: "鎳錠" },
    5: { lv: 5, name: "暗物質星核採礦機", intervalTicks: 160, amount: 12, machineBlock: "celestech:dark_matter_collector", accentBlock: "oritech:quarry_beam_ring", topBlock: "minecraft:beacon", costCopper: 200, matId: "oritech:platinum_ingot", matCnt: 6, matLabel: "鉑錠×6", matShort: "鉑錠" }
  })[_lv];
}

function _sb_formatMinerMissing(_sb_pl, _sb_spec, _sb_BridgeCls) {
  let _missing = [];
  let _haveCopper = 0;
  try {
    if (_sb_BridgeCls) _haveCopper = Number(_sb_BridgeCls.queryPlayerCopper(_sb_pl));
  } catch (_eQc) {}
  let _VE = null;
  try { _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy"); } catch (_eVe) {}
  let _fmt = _VE ? (v => String(_VE.formatCoins(v))) : (v => (v + " 銅"));
  if (_haveCopper < _sb_spec.costCopper) {
    _missing.push("資金 §e" + _fmt(_sb_spec.costCopper - _haveCopper) + "§f（現有 " + _fmt(_haveCopper) + " / 需 " + _fmt(_sb_spec.costCopper) + "）");
  }
  if (_sb_spec.matId && _sb_spec.matCnt > 0) {
    let _haveMat = _sb_countPlayerItem(_sb_pl, _sb_spec.matId);
    if (_haveMat < _sb_spec.matCnt) {
      let _mName = _sb_spec.matShort || _sb_spec.matLabel;
      _missing.push("§b" + _mName + " ×" + (_sb_spec.matCnt - _haveMat) + "§f（現有 " + _haveMat + " / 需 " + _sb_spec.matCnt + "）");
    }
  }
  return _missing;
}

function _sb_countPlayerItem(_sb_pl, _sb_itemId) {
  if (!_sb_pl || !_sb_pl.inventory || !_sb_itemId) return 0;
  let _tot = 0;
  try {
    let _inv = _sb_pl.inventory;
    for (let _s = 0; _s < 36; _s++) {
      let _st = _inv.getItem(_s);
      if (_st && !_st.isEmpty() && String(_st.id) === _sb_itemId) {
        _tot += Number(_st.count);
      }
    }
  } catch (_eCnt) {}
  return _tot;
}

function _sb_consumePlayerItem(_sb_pl, _sb_itemId, _sb_count) {
  let _rem = Math.floor(Number(_sb_count || 0));
  if (_rem <= 0) return true;
  if (!_sb_pl || !_sb_pl.inventory || _sb_countPlayerItem(_sb_pl, _sb_itemId) < _rem) return false;
  try {
    let _inv = _sb_pl.inventory;
    for (let _s = 0; _s < 36 && _rem > 0; _s++) {
      let _st = _inv.getItem(_s);
      if (_st && !_st.isEmpty() && String(_st.id) === _sb_itemId) {
        let _take = Math.min(_rem, Number(_st.count));
        _st.shrink(_take);
        _rem -= _take;
      }
    }
    _inv.setChanged();
    if (_sb_pl.containerMenu) _sb_pl.containerMenu.broadcastChanges();
    return (_rem <= 0);
  } catch (_eCon) {
    return false;
  }
}

function _sb_insertIntoBarrel(_sb_lvl, _sb_bx, _sb_by, _sb_bz, _sb_itemId, _sb_count) {
  let _rem = Math.floor(Number(_sb_count || 0));
  if (_rem <= 0 || !_sb_lvl) return 0;
  try {
    let _BlockPos = Java.loadClass("net.minecraft.core.BlockPos");
    let _ItemStack = Java.loadClass("net.minecraft.world.item.ItemStack");
    let _pos = new _BlockPos(_sb_bx, _sb_by, _sb_bz);
    let _be = _sb_lvl.getBlockEntity(_pos);
    if (!_be || typeof _be.getContainerSize !== "function") return 0;
    let _size = Number(_be.getContainerSize());
    let _probe = Item.of(_sb_itemId, 1);
    if (!_probe || _probe.isEmpty()) return 0;
    let _maxSt = Math.max(1, Number(typeof _probe.getMaxStackSize === "function" ? _probe.getMaxStackSize() : 64));
    let _inserted = 0;
    for (let _s = 0; _s < _size && _rem > 0; _s++) {
      let _cur = _be.getItem(_s);
      if (!_cur || _cur.isEmpty()) continue;
      if (_ItemStack.isSameItemSameComponents(_cur, _probe)) {
        let _space = _maxSt - Number(_cur.count);
        if (_space > 0) {
          let _add = Math.min(_rem, _space);
          _cur.grow(_add);
          _be.setItem(_s, _cur);
          _rem -= _add;
          _inserted += _add;
        }
      }
    }
    for (let _s2 = 0; _s2 < _size && _rem > 0; _s2++) {
      let _cur2 = _be.getItem(_s2);
      if (!_cur2 || _cur2.isEmpty()) {
        let _put = Math.min(_rem, _maxSt);
        _be.setItem(_s2, Item.of(_sb_itemId, _put));
        _rem -= _put;
        _inserted += _put;
      }
    }
    if (_inserted > 0 && typeof _be.setChanged === "function") _be.setChanged();
    return _inserted;
  } catch (_eBar) {
    return 0;
  }
}

function _sb_buildMiningRigStructure(_sb_srv, _sb_lvl, _sb_node, _sb_rx, _sb_ry, _sb_rz, _sb_lv, _sb_preserveBarrel) {
  let _spec = _sb_getMinerTierSpec(_sb_lv);
  if (!_sb_lvl || !_spec) return;
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  for (let _dx = -1; _dx <= 1; _dx++) {
    for (let _dz = -1; _dz <= 1; _dz++) {
      for (let _dy = 4; _dy >= 0; _dy--) {
        if (_sb_preserveBarrel && _dx === 1 && _dz === 0 && _dy === 0) continue;
        _mp.set(_sb_rx + _dx, _sb_ry + _dy, _sb_rz + _dz);
        if (!_sb_lvl.getBlockState(_mp).isAir()) {
          _sb_lvl.setBlock(_mp, _n.AIR, 50);
        }
      }
    }
  }
  // Real 3D mod mining machine visual at core (native mod interaction/logic intercepted & driven by Starfall rig loop)
  _sb_safeSetBlock(_sb_lvl, _sb_rx, _sb_ry, _sb_rz, _spec.machineBlock, "minecraft:iron_block");
  _sb_safeSetBlock(_sb_lvl, _sb_rx, _sb_ry + 1, _sb_rz, _spec.lv >= 4 ? _spec.accentBlock : "minecraft:lightning_rod", "minecraft:lightning_rod");
  _sb_safeSetBlock(_sb_lvl, _sb_rx, _sb_ry + 2, _sb_rz, _spec.topBlock, "minecraft:sea_lantern");

  let _strutBlk = (_spec.lv >= 3) ? "minecraft:polished_deepslate_wall" : "minecraft:iron_bars";
  let _corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (let _ci = 0; _ci < _corners.length; _ci++) {
    _sb_safeSetBlock(_sb_lvl, _sb_rx + _corners[_ci][0], _sb_ry, _sb_rz + _corners[_ci][1], _strutBlk, "minecraft:iron_bars");
  }

  let _barrelBlkId = String(_sb_lvl.getBlock(_sb_rx + 1, _sb_ry, _sb_rz).id);
  if (!_sb_preserveBarrel || _barrelBlkId !== "minecraft:barrel") {
    _sb_lvl.getBlock(_sb_rx + 1, _sb_ry, _sb_rz).set("minecraft:barrel", { facing: "up" });
  }

  if (_sb_srv) {
    _sb_srv.runCommandSilent("setblock " + (_sb_rx - 1) + " " + _sb_ry + " " + _sb_rz + " minecraft:blast_furnace[facing=south,lit=true] replace");
  } else {
    _sb_lvl.getBlock(_sb_rx - 1, _sb_ry, _sb_rz).set("minecraft:blast_furnace");
  }

  let _shortName = String(_sb_node ? _sb_node.name : "礦點").slice(0, 12);
  let _secPerCycle = Math.round((_spec.intervalTicks / 20) * 10) / 10;
  _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_rx - 1, _sb_ry + 1, _sb_rz, "west", [
    "§6[挖礦機 Lv" + _spec.lv + "]",
    "§f" + _shortName,
    "§b" + _spec.amount + "礦 / " + _secPerCycle + "秒",
    (_spec.lv >= 5 ? "§a已達最高階" : "§e蹲右鍵/通信機升級")
  ]);
}

function _sb_callOrUpgradeMinerRig(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_forcedNode, _sb_freeAdmin) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_pl) return false;
  let _nodes = _sb_getAllOreNodes(_sb_p);
  let _node = _sb_forcedNode || null;
  let _bestDist = 999999;
  let _closestOutRange = null;
  if (!_node) {
    let _px = Number(_sb_pl.x);
    let _pz = Number(_sb_pl.z);
    for (let _i = 0; _i < _nodes.length; _i++) {
      let _n = _nodes[_i];
      let _d = Math.hypot(_px - (_n.x + 0.5), _pz - (_n.z + 0.5));
      if (_d < _bestDist) {
        _bestDist = _d;
        _closestOutRange = _n;
      }
    }
    if (_bestDist <= 28.0) {
      _node = _closestOutRange;
    }
  }
  if (!_node) {
    if (_closestOutRange) {
      _sb_pl.tell("§e[挖礦機呼叫] §f附近 28m 內沒有資源礦點！最近礦點為「§b" + _closestOutRange.name + "§f」(" + _closestOutRange.x + ", " + _closestOutRange.z + ")，距離 §c" + Math.round(_bestDist) + "m§f。請靠近礦點後再呼叫！");
    } else {
      _sb_pl.tell("§c[挖礦機呼叫] §f找不到可用的資源礦點。");
    }
    return false;
  }

  let _curLv = Math.max(0, _sb_p.getInt("sb_rig_lv_" + _node.id));
  if (_curLv >= 5) {
    let _maxSpec = _sb_getMinerTierSpec(5);
    let _tot5 = _sb_p.getInt("sb_rig_total_" + _node.id);
    _sb_pl.tell("§a[挖礦機狀態 Lv5] §f「§e" + _node.name + "§f」已達最高階「§b" + _maxSpec.name + "§f」（" + _maxSpec.amount + " 礦 / " + (_maxSpec.intervalTicks / 20) + " 秒，累計採集 §e" + _tot5 + "§f 礦）。");
    return false;
  }

  let _BridgeCls = null;
  try { _BridgeCls = Java.loadClass("com.starfall.bridge.StarfallStructurizeBridge"); } catch (_eBr) {}
  let _pname = String(_sb_pl.scoreboardName);

  if (_curLv === 0) {
    let _spec1 = _sb_getMinerTierSpec(1);
    if (!_sb_freeAdmin) {
      let _miss1 = _sb_formatMinerMissing(_sb_pl, _spec1, _BridgeCls);
      if (_miss1.length > 0) {
        _sb_pl.tell("§c[挖礦機呼叫失敗] §f缺少：" + _miss1.join("、"));
        return false;
      }
      let _okCoin1 = false;
      try { if (_BridgeCls) _okCoin1 = Boolean(_BridgeCls.chargePlayerCopper(_sb_pl, _spec1.costCopper)); } catch (_eC1) {}
      if (!_okCoin1) {
        _sb_pl.tell("§c[挖礦機呼叫失敗] §f扣款失敗，請確認持有足夠資金！");
        return false;
      }
    }
    let _cx = _sb_p.getInt("sb_core_x");
    let _cz = _sb_p.getInt("sb_core_z");
    if (_node.feature && !_sb_p.getBoolean("sb_wg_" + _node.id)) {
      let _fyNew = 0;
      if (_node.feature.kind === "ore_r2") {
        _fyNew = _sb_materializeRing2Node(_sb_srv, _sb_lvl, _sb_p, _node.feature, _cx, _cz);
      } else if (_node.feature.kind === "ore_r3") {
        _fyNew = _sb_materializeRing3Crater(_sb_srv, _sb_lvl, _sb_p, _node.feature, _cx, _cz);
      }
      if (_fyNew > 0) {
        _sb_p.putBoolean("sb_wg_" + _node.id, true);
        _sb_p.putInt("sb_wfy_" + _node.id, _fyNew);
      }
    }
    let _ry = _node.defaultY;
    if (_ry === null || _ry === undefined) {
      let _savedWfy = _sb_p.getInt("sb_wfy_" + _node.id);
      if (_savedWfy > 0) {
        _ry = (_node.tier === "ore_r3") ? (_savedWfy - 1) : _savedWfy;
      } else {
        _ry = _sb_findSurfaceY(_sb_lvl, _node.x, _node.z);
      }
    }
    _sb_buildMiningRigStructure(_sb_srv, _sb_lvl, _node, _node.x, _ry, _node.z, 1, false);
    _sb_p.putInt("sb_rig_lv_" + _node.id, 1);
    _sb_p.putInt("sb_rig_x_" + _node.id, _node.x);
    _sb_p.putInt("sb_rig_y_" + _node.id, _ry);
    _sb_p.putInt("sb_rig_z_" + _node.id, _node.z);
    _sb_p.putInt("sb_rig_last_" + _node.id, Number(_sb_srv.tickCount));
    _sb_p.putInt("sb_rig_total_" + _node.id, 0);
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.place master @a " + _node.x + " " + _ry + " " + _node.z + " 1.0 1.0");
    _sb_srv.tell("§6§l[自動挖礦機落成 Lv1] §f" + _pname + " 於「§e" + _node.name + "§f」(" + _node.x + ", " + _ry + ", " + _node.z + ") 呼叫部署「§b" + _spec1.name + " Lv1§f」！（初期慢速：" + _spec1.amount + " 礦 / " + (_spec1.intervalTicks / 20) + " 秒，自動存入右側木桶；靠近按通信機[礦點挖機]或潛行右鍵機體可獨立升級）");
    _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
    return true;
  }

  let _nextLv = _curLv + 1;
  let _specNext = _sb_getMinerTierSpec(_nextLv);
  if (!_sb_freeAdmin) {
    let _missNext = _sb_formatMinerMissing(_sb_pl, _specNext, _BridgeCls);
    if (_missNext.length > 0) {
      _sb_pl.tell("§c[挖礦機升級不足 → Lv" + _nextLv + "] §f「§e" + _node.name + "§f」缺少：" + _missNext.join("、"));
      return false;
    }
    let _okCoinN = false;
    try { if (_BridgeCls) _okCoinN = Boolean(_BridgeCls.chargePlayerCopper(_sb_pl, _specNext.costCopper)); } catch (_eCN) {}
    if (!_okCoinN) {
      _sb_pl.tell("§c[挖礦機升級不足 → Lv" + _nextLv + "] §f扣款失敗，請確認持有足夠資金！");
      return false;
    }
    if (_specNext.matId && _specNext.matCnt > 0) {
      _sb_consumePlayerItem(_sb_pl, _specNext.matId, _specNext.matCnt);
    }
  }

  let _rxU = _sb_p.getInt("sb_rig_x_" + _node.id);
  let _ryU = _sb_p.getInt("sb_rig_y_" + _node.id);
  let _rzU = _sb_p.getInt("sb_rig_z_" + _node.id);
  _sb_p.putInt("sb_rig_lv_" + _node.id, _nextLv);
  _sb_buildMiningRigStructure(_sb_srv, _sb_lvl, _node, _rxU, _ryU, _rzU, _nextLv, true);
  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _rxU + " " + _ryU + " " + _rzU + " 1.0 1.25");
  _sb_srv.tell("§a§l[挖礦機獨立升級 Lv" + _nextLv + "] §f" + _pname + " 將「§e" + _node.name + "§f」升級為「§b" + _specNext.name + "§f」！產速提升至 §e" + _specNext.amount + " 礦 / " + (_specNext.intervalTicks / 20) + " 秒§f！");
  _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
  return true;
}

function _sb_tickMiningRigs(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  let _BlockPos = Java.loadClass("net.minecraft.core.BlockPos");
  let _powerOnline = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _nodes = _sb_getAllOreNodes(_sb_p);
  for (let _i = 0; _i < _nodes.length; _i++) {
    let _n = _nodes[_i];
    let _lv = _sb_p.getInt("sb_rig_lv_" + _n.id);
    if (_lv <= 0) continue;
    let _rx = _sb_p.getInt("sb_rig_x_" + _n.id);
    let _ry = _sb_p.getInt("sb_rig_y_" + _n.id);
    let _rz = _sb_p.getInt("sb_rig_z_" + _n.id);
    try {
      if (!_sb_overworld.isLoaded(new _BlockPos(_rx, _ry, _rz))) continue;
    } catch (_eLd) {}
    let _spec = _sb_getMinerTierSpec(_lv);
    let _effInt = Math.max(80, Math.round(_spec.intervalTicks * (_powerOnline ? 0.8 : 1.0)));
    let _last = _sb_p.getInt("sb_rig_last_" + _n.id);
    if (_last > _sb_tick) {
      _last = _sb_tick;
      _sb_p.putInt("sb_rig_last_" + _n.id, _last);
    }
    if ((_sb_tick - _last) < _effInt) continue;
    _sb_p.putInt("sb_rig_last_" + _n.id, _sb_tick);

    let _bx = _rx + 1;
    let _by = _ry;
    let _bz = _rz;
    if (String(_sb_overworld.getBlock(_bx, _by, _bz).id) !== "minecraft:barrel") {
      _sb_overworld.getBlock(_bx, _by, _bz).set("minecraft:barrel", { facing: "up" });
    }
    let _outs = _n.outputs || ["minecraft:raw_iron"];
    let _totBefore = _sb_p.getInt("sb_rig_total_" + _n.id);
    let _gained = 0;
    if (_outs.length <= 1) {
      _gained += _sb_insertIntoBarrel(_sb_overworld, _bx, _by, _bz, _outs[0], _spec.amount);
    } else if (_outs[1] === "minecraft:diamond" || _outs[0] === "minecraft:diamond") {
      let _diaIdx = (_outs[0] === "minecraft:diamond") ? 0 : 1;
      let _otherIdx = 1 - _diaIdx;
      let _diaCnt = (_spec.amount === 1) ? ((_totBefore % 3 === 2) ? 1 : 0) : Math.max(1, Math.floor(_spec.amount * 0.25));
      let _otherCnt = _spec.amount - _diaCnt;
      if (_otherCnt > 0) _gained += _sb_insertIntoBarrel(_sb_overworld, _bx, _by, _bz, _outs[_otherIdx], _otherCnt);
      if (_diaCnt > 0) _gained += _sb_insertIntoBarrel(_sb_overworld, _bx, _by, _bz, _outs[_diaIdx], _diaCnt);
    } else if (_spec.amount === 1) {
      let _pick = _outs[_totBefore % _outs.length];
      _gained += _sb_insertIntoBarrel(_sb_overworld, _bx, _by, _bz, _pick, 1);
    } else {
      let _cntA = Math.ceil(_spec.amount / 2);
      let _cntB = _spec.amount - _cntA;
      _gained += _sb_insertIntoBarrel(_sb_overworld, _bx, _by, _bz, _outs[0], _cntA);
      if (_cntB > 0) _gained += _sb_insertIntoBarrel(_sb_overworld, _bx, _by, _bz, _outs[1], _cntB);
    }
    if (_gained > 0) {
      _sb_p.putInt("sb_rig_total_" + _n.id, _totBefore + _gained);
    }
  }
}

function _sb_cmdMiner(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_sub) {
  let _sub = String(_sb_sub || "").trim().toLowerCase();
  if (_sub === "list") {
    let _nodes = _sb_getAllOreNodes(_sb_p);
    let _deployed = [];
    for (let _i = 0; _i < _nodes.length; _i++) {
      let _n = _nodes[_i];
      let _lv = _sb_p.getInt("sb_rig_lv_" + _n.id);
      if (_lv > 0) {
        let _sp = _sb_getMinerTierSpec(_lv);
        let _tot = _sb_p.getInt("sb_rig_total_" + _n.id);
        _deployed.push("§e" + _n.name + " §bLv" + _lv + "§f (" + _sp.amount + "礦/" + (_sp.intervalTicks / 20) + "秒, 累計" + _tot + ")");
      }
    }
    if (_deployed.length === 0) {
      _sb_replyTarget(_sb_pl || _sb_srv, "§e[自動挖礦機列表] §f目前尚未架設任何挖礦機。請靠近任一礦點使用戰術通信機「礦點挖機」或輸入 §a/bastion miner§f！");
    } else {
      _sb_replyTarget(_sb_pl || _sb_srv, "§6§l[自動挖礦機列表 (" + _deployed.length + "座)] §f" + _deployed.join(" §7| "));
    }
    return;
  }
  if (!_sb_pl) {
    _sb_srv.tell("§c[挖礦機] 此操作需由玩家於礦點旁執行（或使用 /bastion miner list）。");
    return;
  }
  if (_sub === "status") {
    let _nodesS = _sb_getAllOreNodes(_sb_p);
    let _px = Number(_sb_pl.x);
    let _pz = Number(_sb_pl.z);
    let _bestN = null;
    let _bestD = 999999;
    for (let _j = 0; _j < _nodesS.length; _j++) {
      let _d = Math.hypot(_px - (_nodesS[_j].x + 0.5), _pz - (_nodesS[_j].z + 0.5));
      if (_d < _bestD) { _bestD = _d; _bestN = _nodesS[_j]; }
    }
    if (!_bestN || _bestD > 28.0) {
      _sb_pl.tell("§e[挖礦機狀態] §f28m 內無礦點" + (_bestN ? ("（最近：「" + _bestN.name + "」" + Math.round(_bestD) + "m）") : "") + "。");
      return;
    }
    let _lvS = _sb_p.getInt("sb_rig_lv_" + _bestN.id);
    if (_lvS <= 0) {
      _sb_pl.tell("§e[礦點狀態] §f「§b" + _bestN.name + "§f」尚未建設挖礦機（使用通信機「礦點挖機」花 2 鐵幣即可建設 Lv1）。");
    } else {
      let _spS = _sb_getMinerTierSpec(_lvS);
      let _totS = _sb_p.getInt("sb_rig_total_" + _bestN.id);
      let _nxHint = (_lvS >= 5) ? "已達最高階" : ("下一階 Lv" + (_lvS + 1) + "：" + Math.floor(_sb_getMinerTierSpec(_lvS + 1).costCopper / 10) + " 鐵幣" + (_sb_getMinerTierSpec(_lvS + 1).matCnt > 0 ? (" + " + _sb_getMinerTierSpec(_lvS + 1).matLabel) : ""));
      _sb_pl.tell("§6[挖礦機狀態] §f「§e" + _bestN.name + "§f」§bLv" + _lvS + " " + _spS.name + "§f（" + _spS.amount + " 礦/" + (_spS.intervalTicks / 20) + " 秒，累計 " + _totS + " 礦）｜" + _nxHint);
    }
    return;
  }
  _sb_callOrUpgradeMinerRig(_sb_srv, _sb_lvl, _sb_p, _sb_pl, null, false);
}

function _sb_cmdGuard(_sb_srv, _sb_overworld, _sb_p, _sb_pl) {
  if (!_sb_pl) {
    _sb_srv.tell("§c[個人衛隊] 此指令需由玩家於遊戲內查詢。");
    return;
  }
  let _g = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl);
  let _t = _sb_getPersonalGuardTiers(_sb_pl);
  _sb_pl.tell("§b§l[個人衛隊狀態] §f盾衛兵 §e" + _g.counts.shieldman + "/5§f｜連弩兵 §a" + _g.counts.crossbowman + "/5§f｜弓箭手 §6" + _g.counts.bowman + "/5§f（共 " + _g.total + "/15 名）｜防裝 §bLv" + _t.armorLv + "§f・武器 §cLv" + _t.weaponLv + "§f（可至司令官升級）");
}

function _sb_materializeRing2Node(_sb_srv, _sb_lvl, _sb_p, _sb_f, _sb_cx, _sb_cz) {
  let _vx = _sb_cx + _sb_f.x;
  let _vz = _sb_cz + _sb_f.z;
  let _vy = _sb_findSafeBuildY(_sb_lvl, _vx, _vz).y;
  for (let _dx = -3; _dx <= 3; _dx++) {
    for (let _dz = -3; _dz <= 3; _dz++) {
      let _wx = _vx + _dx;
      let _wz = _vz + _dz;
      let _isEdge = (Math.abs(_dx) === 3 || Math.abs(_dz) === 3);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _vy, _wz, _isEdge);
      if (Math.abs(_dx) <= 1 && Math.abs(_dz) <= 1) {
        let _useB = _sb_f.nodeB && ((Math.abs(_dx + _dz)) % 2 === 1);
        _sb_lvl.getBlock(_wx, _vy - 1, _wz).set(_useB ? _sb_f.nodeB : _sb_f.nodeA);
      } else {
        _sb_lvl.getBlock(_wx, _vy - 1, _wz).set(_isEdge ? "oritech:iron_plating_block" : "minecraft:polished_deepslate");
      }
      for (let _ay = 0; _ay <= 10; _ay++) {
        _sb_lvl.getBlock(_wx, _vy + _ay, _wz).set("minecraft:air");
      }
    }
  }
  for (let _sh = 0; _sh < 4; _sh++) {
    _sb_lvl.getBlock(_vx - 3, _vy + _sh, _vz - 3).set("minecraft:polished_deepslate");
  }
  _sb_lvl.getBlock(_vx - 3, _vy + 4, _vz - 3).set("minecraft:sea_lantern");
  _sb_lvl.getBlock(_vx - 3, _vy + 5, _vz - 3).set("minecraft:redstone_torch");

  let _cnt = 0;
  for (let _oz = -3; _oz <= 3 && _cnt < 20; _oz++) {
    for (let _ox = 4; _ox <= 5 && _cnt < 20; _ox++) {
      let _owx = _vx + _ox;
      let _owz = _vz + _oz;
      _sb_fillFoundationSkirt(_sb_lvl, _owx, _vy, _owz, false);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_owx, _vy - 1, _owz).id))) {
        _sb_lvl.getBlock(_owx, _vy - 1, _owz).set("minecraft:cobbled_deepslate");
      }
      _sb_lvl.getBlock(_owx, _vy, _owz).set(_sb_f.ores[_cnt % _sb_f.ores.length]);
      _cnt++;
      if (_ox === 4 && Math.abs(_oz) <= 2 && _cnt < 20) {
        _sb_lvl.getBlock(_owx, _vy + 1, _owz).set(_sb_f.ores[_cnt % _sb_f.ores.length]);
        _cnt++;
      }
    }
  }
  _sb_spawnFeatureGuards(_sb_lvl, _sb_p, _vx, _vy, _vz, _sb_f.guards, ["sb_ore_guard", "sb_wg_" + _sb_f.id]);
  return _vy;
}

function _sb_materializeRing3Crater(_sb_srv, _sb_lvl, _sb_p, _sb_f, _sb_cx, _sb_cz) {
  let _vx = _sb_cx + _sb_f.x;
  let _vz = _sb_cz + _sb_f.z;
  let _vy = _sb_findSafeBuildY(_sb_lvl, _vx, _vz).y;
  let _rimBlk = _sb_f.ae2 ? "ae2:sky_stone_block" : "minecraft:cobbled_deepslate";
  let _oreIdx = 0;
  for (let _dx = -6; _dx <= 6; _dx++) {
    for (let _dz = -6; _dz <= 6; _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      let _wx = _vx + _dx;
      let _wz = _vz + _dz;
      for (let _ay = -1; _ay <= 10; _ay++) {
        _sb_lvl.getBlock(_wx, _vy + _ay, _wz).set("minecraft:air");
      }
      if (_r >= 5) {
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _vy, _wz, true);
        _sb_lvl.getBlock(_wx, _vy - 1, _wz).set(_rimBlk);
        let _rimH = (_r === 6 && (Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? 1 : 0;
        _sb_lvl.getBlock(_wx, _vy, _wz).set(((_dx + _dz) % 5 === 0) ? "minecraft:obsidian" : _rimBlk);
        if (_rimH === 1) {
          _sb_lvl.getBlock(_wx, _vy + 1, _wz).set((Math.abs(_dx) === 6 && Math.abs(_dz) === 6) ? "minecraft:crying_obsidian" : _rimBlk);
        }
      } else {
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _vy - 2, _wz, false);
        if (Math.abs(_dx) <= 1 && Math.abs(_dz) <= 1) {
          let _useB = _sb_f.nodeB && ((Math.abs(_dx + _dz)) % 2 === 1);
          _sb_lvl.getBlock(_wx, _vy - 2, _wz).set(_useB ? _sb_f.nodeB : _sb_f.nodeA);
        } else {
          _sb_lvl.getBlock(_wx, _vy - 2, _wz).set(_sb_f.ae2 ? "ae2:smooth_sky_stone_block" : "minecraft:polished_deepslate");
          if (_r >= 2 && _r <= 4 && ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0)) {
            _sb_lvl.getBlock(_wx, _vy - 1, _wz).set(_sb_f.ores[_oreIdx % _sb_f.ores.length]);
            _oreIdx++;
            if (_r === 4) {
              _sb_lvl.getBlock(_wx, _vy, _wz).set(_sb_f.ores[_oreIdx % _sb_f.ores.length]);
              _oreIdx++;
            }
          }
        }
      }
    }
  }
  _sb_lvl.getBlock(_vx - 6, _vy + 2, _vz - 6).set("minecraft:soul_lantern");
  _sb_lvl.getBlock(_vx + 6, _vy + 2, _vz - 6).set("minecraft:soul_lantern");
  _sb_lvl.getBlock(_vx - 6, _vy + 2, _vz + 6).set("minecraft:soul_lantern");
  _sb_lvl.getBlock(_vx + 6, _vy + 2, _vz + 6).set("minecraft:soul_lantern");

  if (_sb_f.ae2) {
    _sb_lvl.getBlock(_vx - 2, _vy - 1, _vz).set("ae2:flawless_budding_quartz");
    _sb_lvl.getBlock(_vx + 2, _vy - 1, _vz).set("ae2:flawless_budding_quartz");
    _sb_lvl.getBlock(_vx - 2, _vy - 1, _vz - 2).set("ae2:flawed_budding_quartz");
    _sb_lvl.getBlock(_vx + 2, _vy - 1, _vz - 2).set("ae2:flawed_budding_quartz");
    _sb_lvl.getBlock(_vx - 2, _vy - 1, _vz + 2).set("ae2:flawed_budding_quartz");
    _sb_lvl.getBlock(_vx + 2, _vy - 1, _vz + 2).set("ae2:flawed_budding_quartz");
    _sb_lvl.getBlock(_vx, _vy - 1, _vz - 2).set("ae2:mysterious_cube");
  }
  _sb_placePoiChest(_sb_srv, _sb_lvl, _vx, _vy - 1, _vz + 3, "north", "starfall_bastion:chests/crater_rare");
  _sb_spawnFeatureGuards(_sb_lvl, _sb_p, _vx, _vy, _vz, _sb_f.guards, ["sb_ore_guard", "sb_wg_" + _sb_f.id]);
  return _vy;
}

function _sb_materializePOI(_sb_srv, _sb_lvl, _sb_p, _sb_f, _sb_cx, _sb_cz) {
  let _px = _sb_cx + _sb_f.x;
  let _pz = _sb_cz + _sb_f.z;
  let _py = _sb_findSafeBuildY(_sb_lvl, _px, _pz).y;
  let _rad = (_sb_f.id === "POI_4_ARTILLERY" || _sb_f.id === "POI_5_VAULT") ? 9 : 8;

  for (let _dx = -_rad; _dx <= _rad; _dx++) {
    for (let _dz = -_rad; _dz <= _rad; _dz++) {
      let _wx = _px + _dx;
      let _wz = _pz + _dz;
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _py, _wz, Math.abs(_dx) === _rad || Math.abs(_dz) === _rad);
      _sb_lvl.getBlock(_wx, _py - 1, _wz).set("minecraft:cobbled_deepslate");
      for (let _ay = 0; _ay <= 14; _ay++) {
        _sb_lvl.getBlock(_wx, _py + _ay, _wz).set("minecraft:air");
      }
    }
  }

  if (_sb_f.id === "POI_1_AIRLIFT") {
    for (let _dx = -8; _dx <= 8; _dx++) {
      for (let _dz = -4; _dz <= 4; _dz++) {
        if (Math.abs(_dz) <= 2) {
          _sb_lvl.getBlock(_px + _dx, _py - 1, _pz + _dz).set("superbwarfare:steel_block");
          if (Math.abs(_dz) === 2 && Math.abs(_dx) <= 6) {
            _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("oritech:iron_plating_block");
            _sb_lvl.getBlock(_px + _dx, _py + 1, _pz + _dz).set("oritech:iron_plating_block");
          }
          if (Math.abs(_dz) <= 1 && Math.abs(_dx) <= 5) {
            _sb_lvl.getBlock(_px + _dx, _py + 2, _pz + _dz).set("oritech:iron_plating_block");
          }
        }
        if ((Math.abs(_dx) === 8 || Math.abs(_dz) === 4) && (_dx + _dz) % 2 === 0) {
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("superbwarfare:sandbag");
        }
      }
    }
    for (let _wz = -6; _wz <= 6; _wz++) {
      if (Math.abs(_wz) >= 3) _sb_lvl.getBlock(_px, _py, _pz + _wz).set("minecraft:iron_block");
    }
    _sb_lvl.getBlock(_px - 4, _py, _pz).set("minecraft:campfire");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 2, _py, _pz - 1, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 3, _py, _pz + 1, "north", _sb_f.loot);
  } else if (_sb_f.id === "POI_2_BUNKER") {
    for (let _dx = -7; _dx <= 7; _dx++) {
      for (let _dz = -7; _dz <= 7; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        if (_r === 7 && (_dx + _dz) % 2 === 0) {
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("superbwarfare:barbed_wire");
        } else if (_r === 6) {
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set((_dx % 3 === 0) ? "superbwarfare:dragon_teeth" : "fcp:hesco_sand");
        } else if (_r === 4) {
          for (let _wy = 0; _wy <= 2; _wy++) {
            if (_dz === 4 && _dx === 0 && _wy <= 1) continue;
            let _blk = (_wy === 1 && Math.abs(_dx) <= 2 && Math.abs(_dz) <= 2) ? "minecraft:iron_bars" : "securitycraft:reinforced_stone_bricks";
            _sb_lvl.getBlock(_px + _dx, _py + _wy, _pz + _dz).set(_blk);
          }
          _sb_lvl.getBlock(_px + _dx, _py + 3, _pz + _dz).set("minecraft:deepslate_bricks");
        } else if (_r < 4) {
          _sb_lvl.getBlock(_px + _dx, _py + 3, _pz + _dz).set((_dx === 0 && _dz === 0) ? "minecraft:sea_lantern" : "minecraft:deepslate_bricks");
        }
      }
    }
    _sb_lvl.getBlock(_px, _py, _pz + 4).set("minecraft:iron_door", { facing: "south", half: "lower", hinge: "left", open: "false" });
    _sb_lvl.getBlock(_px, _py + 1, _pz + 4).set("minecraft:iron_door", { facing: "south", half: "upper", hinge: "left", open: "false" });
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px - 2, _py, _pz - 2, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 2, _py, _pz - 2, "south", _sb_f.loot);
  } else if (_sb_f.id === "POI_3_ORITECH") {
    for (let _dx = -6; _dx <= 6; _dx++) {
      for (let _dz = -6; _dz <= 6; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        _sb_lvl.getBlock(_px + _dx, _py - 1, _pz + _dz).set("oritech:carbon_plating_block");
        if (_r === 6) {
          if (_dz === 6 && Math.abs(_dx) <= 1) continue;
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("oritech:carbon_plating_block");
          _sb_lvl.getBlock(_px + _dx, _py + 1, _pz + _dz).set((Math.abs(_dx) <= 2 || Math.abs(_dz) <= 2) ? "ae2:quartz_glass" : "oritech:carbon_plating_block");
          _sb_lvl.getBlock(_px + _dx, _py + 2, _pz + _dz).set("oritech:carbon_plating_block");
        } else if (_r <= 5) {
          _sb_lvl.getBlock(_px + _dx, _py + 3, _pz + _dz).set((Math.abs(_dx) <= 2 && Math.abs(_dz) <= 2) ? "ae2:quartz_glass" : "oritech:carbon_plating_block");
        }
      }
    }
    _sb_lvl.getBlock(_px, _py, _pz).set("oritech:machine_core_2");
    _sb_lvl.getBlock(_px, _py + 1, _pz).set("oritech:ceiling_light");
    _sb_lvl.getBlock(_px + 1, _py, _pz).set("oritech:energy_pipe");
    _sb_lvl.getBlock(_px - 1, _py, _pz).set("celestech:steel_item_tube");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px - 4, _py, _pz - 4, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 4, _py, _pz - 4, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 4, _py, _pz + 4, "north", _sb_f.loot);
  } else if (_sb_f.id === "POI_4_ARTILLERY") {
    for (let _dx = -8; _dx <= 8; _dx++) {
      for (let _dz = -8; _dz <= 8; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        if (_r === 8 && (_dx + _dz) % 2 === 0) {
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("superbwarfare:dragon_teeth");
        } else if (_r === 6 && Math.abs(_dx) + Math.abs(_dz) <= 10) {
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("fcp:hesco_dirt");
          _sb_lvl.getBlock(_px + _dx, _py + 1, _pz + _dz).set("superbwarfare:sandbag");
        }
      }
    }
    for (let _bx = -1; _bx <= 1; _bx++) {
      for (let _bz = -1; _bz <= 1; _bz++) {
        _sb_lvl.getBlock(_px + _bx, _py, _pz + _bz).set("minecraft:obsidian");
      }
    }
    _sb_lvl.getBlock(_px, _py + 1, _pz).set("superbwarfare:steel_block");
    _sb_lvl.getBlock(_px, _py + 2, _pz).set("superbwarfare:steel_block");
    _sb_lvl.getBlock(_px - 1, _py + 2, _pz).set("superbwarfare:steel_block");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px - 4, _py, _pz + 4, "north", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 4, _py, _pz + 4, "north", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px, _py, _pz - 4, "south", _sb_f.loot);
  } else if (_sb_f.id === "POI_5_VAULT") {
    for (let _dx = -8; _dx <= 8; _dx++) {
      for (let _dz = -8; _dz <= 8; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        if (_r === 8 && Math.abs(_dx) > 2 && Math.abs(_dz) > 2) {
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("spikyspikes:diamond_spike");
        } else if (_r === 6) {
          if (_dz === 6 && Math.abs(_dx) <= 1) continue;
          for (let _wy = 0; _wy <= 3; _wy++) {
            _sb_lvl.getBlock(_px + _dx, _py + _wy, _pz + _dz).set((_wy === 0) ? "minecraft:obsidian" : "securitycraft:reinforced_deepslate_bricks");
          }
        } else if (_r <= 5) {
          _sb_lvl.getBlock(_px + _dx, _py - 1, _pz + _dz).set("ae2:sky_stone_brick");
          _sb_lvl.getBlock(_px + _dx, _py + 3, _pz + _dz).set((_dx === 0 && _dz === 0) ? "minecraft:sea_lantern" : "securitycraft:reinforced_deepslate_bricks");
        }
      }
    }
    _sb_lvl.getBlock(_px, _py, _pz).set("minecraft:crying_obsidian");
    _sb_lvl.getBlock(_px, _py + 1, _pz).set("minecraft:crying_obsidian");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px - 3, _py, _pz - 3, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 3, _py, _pz - 3, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px - 3, _py, _pz + 3, "north", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 3, _py, _pz + 3, "north", _sb_f.loot);
  } else if (_sb_f.id === "POI_6_RADAR") {
    for (let _dx = -7; _dx <= 7; _dx++) {
      for (let _dz = -7; _dz <= 7; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        _sb_lvl.getBlock(_px + _dx, _py - 1, _pz + _dz).set("oritech:iron_plating_block");
        if (_r === 7 && (_dx + _dz) % 2 === 0) {
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("fcp:hesco_sand");
        }
      }
    }
    for (let _ty = 0; _ty <= 10; _ty++) {
      _sb_lvl.getBlock(_px, _py + _ty, _pz).set((_ty % 3 === 0) ? "ae2:quartz_vibrant_glass" : "minecraft:iron_bars");
    }
    _sb_lvl.getBlock(_px, _py + 11, _pz).set("celestech:star_radar");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px - 4, _py, _pz - 4, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 4, _py, _pz - 4, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px, _py, _pz + 4, "north", _sb_f.loot);
  }

  _sb_spawnFeatureGuards(_sb_lvl, _sb_p, _px, _py, _pz, _sb_f.guards, ["sb_poi_guard", "sb_poi_" + _sb_f.id]);
  return _py;
}

function _sb_tickWorldFeatures(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  let _sb_players = _sb_srv.players;
  if (!_sb_players || _sb_players.size() === 0) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_changed = false;

  for (let _i = 0; _i < _SB_WORLD_FEATURES.length; _i++) {
    let _f = _SB_WORLD_FEATURES[_i];
    if (_f.kind === "ore_r1") continue;
    let _fOff = _sb_getFeatureOffset(_sb_p, _f);
    let _wx = _sb_cx + _fOff.x;
    let _wz = _sb_cz + _fOff.z;
    let _builtKey = "sb_wg_" + _f.id;

    if (!_sb_p.getBoolean(_builtKey)) {
      let _near = false;
      for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
        let _pl = _sb_players.get(_pi);
        if (!_pl || _pl.isSpectator()) continue;
        if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _dx = Number(_pl.x) - _wx;
        let _dz = Number(_pl.z) - _wz;
        if ((_dx * _dx + _dz * _dz) <= (144 * 144)) {
          _near = true;
          break;
        }
      }
      if (_near) {
        let _fy = 64;
        let _fAdj = { id: _f.id, kind: _f.kind, x: _fOff.x, z: _fOff.z, name: _f.name, loot: _f.loot, guards: _f.guards, nodeA: _f.nodeA, nodeB: _f.nodeB, ores: _f.ores, ae2: _f.ae2 };
        if (_f.kind === "ore_r2") _fy = _sb_materializeRing2Node(_sb_srv, _sb_overworld, _sb_p, _fAdj, _sb_cx, _sb_cz);
        else if (_f.kind === "ore_r3") _fy = _sb_materializeRing3Crater(_sb_srv, _sb_overworld, _sb_p, _fAdj, _sb_cx, _sb_cz);
        else _fy = _sb_materializePOI(_sb_srv, _sb_overworld, _sb_p, _fAdj, _sb_cx, _sb_cz);
        _sb_p.putBoolean(_builtKey, true);
        _sb_p.putInt("sb_wfy_" + _f.id, _fy);
        _sb_changed = true;
      }
    } else if (_f.kind === "pois" && !_sb_p.getBoolean("sb_poi_cleared_" + _f.id)) {
      let _playerNear = false;
      for (let _pj = 0; _pj < _sb_players.size(); _pj++) {
        let _pl2 = _sb_players.get(_pj);
        if (!_pl2 || _pl2.isSpectator()) continue;
        if (String(_pl2.level.dimension) !== "minecraft:overworld") continue;
        let _dx2 = Number(_pl2.x) - _wx;
        let _dz2 = Number(_pl2.z) - _wz;
        if ((_dx2 * _dx2 + _dz2 * _dz2) <= (12 * 12)) {
          _playerNear = true;
          break;
        }
      }
      if (_playerNear) {
        try {
          let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
          let _fy = _sb_p.contains("sb_wfy_" + _f.id) ? _sb_p.getInt("sb_wfy_" + _f.id) : _sb_p.getInt("sb_core_y");
          let _box = new _AABB(_wx - 28, _fy - 12, _wz - 28, _wx + 28, _fy + 24, _wz + 28);
          let _ents = _sb_overworld.getEntitiesWithin(_box);
          let _aliveGuards = 0;
          let _tag = "sb_poi_" + _f.id;
          for (let _ei = 0; _ei < _ents.size(); _ei++) {
            let _ent = _ents.get(_ei);
            if (_ent && _ent.isAlive() && _ent.tags && _ent.tags.contains(_tag)) {
              _aliveGuards++;
            }
          }
          if (_aliveGuards === 0) {
            _sb_p.putBoolean("sb_poi_cleared_" + _f.id, true);
            _sb_srv.tell("§a[據點探索完成] §f小隊已肅清「§e" + _f.name + "§f」！");
            _sb_changed = true;
          }
        } catch (_ePoiChk) {}
      }
    }
  }
  if (_sb_changed) {
    _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
  }
}

let _SB_CITADEL_TURRETS = [
  { bit: 0, kind: "ciws", dx: -26, dy: 11, dz: -26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (西北)" },
  { bit: 1, kind: "ciws", dx: 26, dy: 11, dz: -26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (東北)" },
  { bit: 2, kind: "ciws", dx: -26, dy: 11, dz: 26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (西南)" },
  { bit: 3, kind: "ciws", dx: 26, dy: 11, dz: 26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (東南)" },
  { bit: 4, kind: "artillery", dx: 18, dy: 3, dz: -18, range: 96, minRange: 16, interval: 60, pref: "ballistix:railgunturret", fb: "superbwarfare:cannon_core", name: "中城重型迫擊砲陣地 (東北)" },
  { bit: 5, kind: "artillery", dx: -18, dy: 3, dz: 18, range: 96, minRange: 16, interval: 60, pref: "ballistix:railgunturret", fb: "superbwarfare:cannon_core", name: "中城重型迫擊砲陣地 (西南)" },
  { bit: 6, kind: "laser_pylon", dx: -11, dy: 10, dz: -11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (西北)" },
  { bit: 7, kind: "laser_pylon", dx: 11, dy: 10, dz: -11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (東北)" },
  { bit: 8, kind: "laser_pylon", dx: -11, dy: 10, dz: 11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (西南)" },
  { bit: 9, kind: "laser_pylon", dx: 11, dy: 10, dz: 11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (東南)" }
];

let _SB_CITADEL_BIOVAT = { bit: 10, dx: -18, dy: 1, dz: -18, name: "西北異變培育槽" };

function _sb_safeSetBlock(_sb_lvl, _sb_x, _sb_y, _sb_z, _sb_prefId, _sb_fallbackId) {
  try {
    _sb_lvl.getBlock(_sb_x, _sb_y, _sb_z).set(_sb_prefId);
  } catch (_eSet1) {}
  try {
    let _cur = String(_sb_lvl.getBlock(_sb_x, _sb_y, _sb_z).id);
    if (_sb_prefId !== "minecraft:air" && (_cur === "minecraft:air" || _cur === "minecraft:cave_air" || _cur === "minecraft:void_air")) {
      _sb_lvl.getBlock(_sb_x, _sb_y, _sb_z).set(_sb_fallbackId);
    }
  } catch (_eSet2) {
    try { _sb_lvl.getBlock(_sb_x, _sb_y, _sb_z).set(_sb_fallbackId); } catch (_eSet3) {}
  }
}

function _sb_isAirId(_sb_bid) {
  return _sb_bid === "minecraft:air" || _sb_bid === "minecraft:cave_air" || _sb_bid === "minecraft:void_air";
}

function _sb_countIntactShieldPylons(_sb_p, _sb_lvl) {
  if (!_sb_p) return 0;
  let _mask = _sb_p.getInt("sb_citadel_turret_dead_mask");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");
  let _alive = 0;
  for (let _i = 0; _i < _SB_CITADEL_TURRETS.length; _i++) {
    let _t = _SB_CITADEL_TURRETS[_i];
    if (_t.kind !== "laser_pylon") continue;
    if ((_mask & (1 << _t.bit)) !== 0) continue;
    if (_sb_lvl) {
      let _bid = String(_sb_lvl.getBlock(_rx + _t.dx, _ry + _t.dy, _rz + _t.dz).id);
      if (_sb_isAirId(_bid)) {
        _mask = _mask | (1 << _t.bit);
        _sb_p.putInt("sb_citadel_turret_dead_mask", _mask);
        continue;
      }
    }
    _alive++;
  }
  return _alive;
}

function _sb_countActiveCitadelTurrets(_sb_p) {
  let _mask = _sb_p ? _sb_p.getInt("sb_citadel_turret_dead_mask") : 0;
  let _alive = 0;
  for (let _i = 0; _i < _SB_CITADEL_TURRETS.length; _i++) {
    if ((_mask & (1 << _SB_CITADEL_TURRETS[_i].bit)) === 0) _alive++;
  }
  return _alive;
}

function _sb_ensureCitadel(_sb_srv, _sb_lvl, _sb_p) {
  let _sb_rx = _sb_p.contains("sb_citadel_x") ? _sb_p.getInt("sb_citadel_x") : 960;
  let _sb_rz = _sb_p.contains("sb_citadel_z") ? _sb_p.getInt("sb_citadel_z") : 960;
  let _sb_ry = _sb_findSafeBuildY(_sb_lvl, _sb_rx, _sb_rz).y;

  // Clear old guards if rebuilding
  try {
    let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _oldBox = new _AABB(_sb_rx - 80, _sb_ry - 32, _sb_rz - 80, _sb_rx + 80, _sb_ry + 64, _sb_rz + 80);
    let _oldEnts = _sb_lvl.getEntitiesWithin(_oldBox);
    for (let _oi = 0; _oi < _oldEnts.size(); _oi++) {
      let _oe = _oldEnts.get(_oi);
      if (_oe && _oe.tags && (_oe.tags.contains("sb_citadel_guard") || _oe.tags.contains("sb_citadel_boss") || _oe.tags.contains("sb_citadel_aa"))) {
        _oe.discard();
      }
    }
  } catch (_eClrOld) {}

  let _n = _sb_nat();
  let _mp = new _n.MBP();

  // 1. Foundation skirt, flooring & 18-high air clear across 65x65 (-32..32)
  for (let _dx = -32; _dx <= 32; _dx++) {
    for (let _dz = -32; _dz <= 32; _dz++) {
      let _wx = _sb_rx + _dx;
      let _wz = _sb_rz + _dz;
      let _ax = Math.abs(_dx);
      let _az = Math.abs(_dz);
      let _r = Math.max(_ax, _az);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_ry, _wz, _r >= 27);
      let _floorBlk = "minecraft:polished_deepslate";
      if (_r >= 28) {
        _floorBlk = "minecraft:cobbled_deepslate";
      } else if (_r <= 10) {
        _floorBlk = (_r === 10 || _r === 5) ? "minecraft:crimson_nylium" : "minecraft:blackstone";
      } else if (_ax <= 2 || _az <= 2) {
        _floorBlk = "minecraft:polished_blackstone_bricks";
      }
      _sb_lvl.getBlock(_wx, _sb_ry - 1, _wz).set(_floorBlk);
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_ry, _sb_ry + 18, _mp);
    }
  }

  // 2. Outer Killzone Obstacles (r=32 dragon teeth, r=30 barbed wire / spikes / mines) & Outer Curtain Wall (r=27)
  for (let _dx = -32; _dx <= 32; _dx++) {
    for (let _dz = -32; _dz <= 32; _dz++) {
      let _wx = _sb_rx + _dx;
      let _wz = _sb_rz + _dz;
      let _ax = Math.abs(_dx);
      let _az = Math.abs(_dz);
      let _r = Math.max(_ax, _az);
      let _onRoad = (_ax <= 2 || _az <= 2);

      if (_r === 32 && !_onRoad && ((_dx + _dz) % 2 === 0)) {
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry, _wz, "superbwarfare:dragon_teeth", "minecraft:cobbled_deepslate_wall");
      } else if (_r === 30 && !_onRoad) {
        if ((_dx + _dz) % 6 === 0) {
          _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry, _wz, "ballistix:landmine", "minecraft:red_terracotta");
        } else if ((_dx + _dz) % 2 === 0) {
          _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry, _wz, "superbwarfare:barbed_wire", "minecraft:cobweb");
        } else {
          _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry, _wz, "spikyspikes:diamond_spike", "minecraft:iron_bars");
        }
      } else if (_r === 27) {
        if (_onRoad) {
          for (let _gy = 0; _gy <= 3; _gy++) {
            _sb_lvl.getBlock(_wx, _sb_ry + _gy, _wz).set("minecraft:iron_bars");
          }
          _sb_lvl.getBlock(_wx, _sb_ry + 4, _wz).set("minecraft:obsidian");
          _sb_lvl.getBlock(_wx, _sb_ry + 5, _wz).set((_ax === 0 || _az === 0) ? "minecraft:shroomlight" : "minecraft:obsidian");
        } else {
          let _pilaster = (_ax % 4 === 0 || _az % 4 === 0);
          _sb_lvl.getBlock(_wx, _sb_ry, _wz).set("minecraft:obsidian");
          for (let _wy = 1; _wy <= 4; _wy++) {
            _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry + _wy, _wz, _pilaster ? "superbwarfare:steel_block" : "minecraft:polished_blackstone_bricks", "minecraft:polished_blackstone_bricks");
          }
          if ((_dx + _dz) % 2 === 0) {
            _sb_lvl.getBlock(_wx, _sb_ry + 5, _wz).set("minecraft:polished_blackstone_bricks");
          } else {
            _sb_safeSetBlock(_sb_lvl, _wx, _sb_ry + 5, _wz, "superbwarfare:sandbag", "minecraft:deepslate_brick_slab");
          }
        }
      } else if (_r === 28 && ((_ax === 4 && _az === 28) || (_az === 4 && _ax === 28))) {
        // Flanking gatehouse pillboxes
        _sb_lvl.getBlock(_wx, _sb_ry, _wz).set("minecraft:obsidian");
        _sb_lvl.getBlock(_wx, _sb_ry + 1, _wz).set("minecraft:polished_blackstone_bricks");
        _sb_lvl.getBlock(_wx, _sb_ry + 2, _wz).set("minecraft:shroomlight");
      } else if ((_r === 25 || _r === 26) && !_onRoad && _ax < 23 && _az < 23) {
        // Rampart catwalk on y+3 for ranged defenders
        _sb_lvl.getBlock(_wx, _sb_ry + 3, _wz).set("minecraft:polished_deepslate");
        if (_r === 25 && ((_dx + _dz) % 2 === 0)) {
          _sb_lvl.getBlock(_wx, _sb_ry + 4, _wz).set("minecraft:iron_bars");
        }
      }
    }
  }

  // 3. Four 7x7 Corner Heavy CIWS Bastion Towers at (+-26, +-26)
  let _sb_cornerSign = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (let _ci = 0; _ci < _sb_cornerSign.length; _ci++) {
    let _tcx = _sb_rx + _sb_cornerSign[_ci][0] * 26;
    let _tcz = _sb_rz + _sb_cornerSign[_ci][1] * 26;
    for (let _tdx = -3; _tdx <= 3; _tdx++) {
      for (let _tdz = -3; _tdz <= 3; _tdz++) {
        let _tr = Math.max(Math.abs(_tdx), Math.abs(_tdz));
        let _bx = _tcx + _tdx;
        let _bz = _tcz + _tdz;
        if (_tr === 3) {
          for (let _ty = 0; _ty <= 8; _ty++) {
            let _blk = (_ty <= 1) ? "minecraft:obsidian" : ((Math.abs(_tdx) === 3 && Math.abs(_tdz) === 3) ? "superbwarfare:steel_block" : "oritech:carbon_plating_block");
            _sb_safeSetBlock(_sb_lvl, _bx, _sb_ry + _ty, _bz, _blk, "minecraft:polished_blackstone_bricks");
          }
          _sb_lvl.getBlock(_bx, _sb_ry + 9, _bz).set("minecraft:polished_blackstone_bricks");
          if ((_tdx + _tdz) % 2 === 0) {
            _sb_safeSetBlock(_sb_lvl, _bx, _sb_ry + 10, _bz, "superbwarfare:sandbag", "minecraft:deepslate_brick_slab");
          }
        } else {
          _sb_lvl.getBlock(_bx, _sb_ry + 9, _bz).set("superbwarfare:steel_block");
          _sb_lvl.getBlock(_bx, _sb_ry + 10, _bz).set("minecraft:air");
        }
      }
    }
    _sb_safeSetBlock(_sb_lvl, _tcx, _sb_ry + 10, _tcz, "superbwarfare:tungsten_block", "minecraft:obsidian");
    _sb_safeSetBlock(_sb_lvl, _tcx, _sb_ry + 11, _tcz, "ballistix:ciwsturret", "superbwarfare:cannon_core");
  }

  // 4. Mid-Ring Military Sector Buildings
  // 4a. NW (-18, -18) Mutant Barracks & Bio-Vat
  let _nwx = _sb_rx - 18, _nwz = _sb_rz - 18;
  for (let _dx = -4; _dx <= 4; _dx++) {
    for (let _dz = -4; _dz <= 4; _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_r === 4) {
        if (_dx >= 2 && _dz >= 2) continue;
        for (let _wy = 0; _wy <= 3; _wy++) {
          let _blk = (_wy === 1 && (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1)) ? "minecraft:red_stained_glass" : "oritech:carbon_plating_block";
          _sb_safeSetBlock(_sb_lvl, _nwx + _dx, _sb_ry + _wy, _nwz + _dz, _blk, "minecraft:polished_blackstone_bricks");
        }
        _sb_lvl.getBlock(_nwx + _dx, _sb_ry + 4, _nwz + _dz).set("minecraft:polished_blackstone_bricks");
      } else {
        _sb_lvl.getBlock(_nwx + _dx, _sb_ry + 4, _nwz + _dz).set((_r <= 1) ? "minecraft:red_stained_glass" : "oritech:carbon_plating_block");
      }
    }
  }
  _sb_lvl.getBlock(_nwx, _sb_ry, _nwz).set("minecraft:crying_obsidian");
  _sb_lvl.getBlock(_nwx, _sb_ry + 1, _nwz).set("minecraft:shroomlight");
  _sb_lvl.getBlock(_nwx, _sb_ry + 2, _nwz).set("minecraft:red_stained_glass");
  _sb_lvl.getBlock(_nwx, _sb_ry + 3, _nwz).set("minecraft:crying_obsidian");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _nwx - 2, _sb_ry, _nwz - 2, "south", "starfall_bastion:chests/poi_t4_citadel_fob");

  // 4b. NE (+18, -18) & SW (-18, +18) Heavy Artillery / Mortar Batteries
  let _artCoords = [[18, -18], [-18, 18]];
  for (let _ai = 0; _ai < _artCoords.length; _ai++) {
    let _ax0 = _sb_rx + _artCoords[_ai][0];
    let _az0 = _sb_rz + _artCoords[_ai][1];
    for (let _dx = -4; _dx <= 4; _dx++) {
      for (let _dz = -4; _dz <= 4; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        if (_r === 4 && Math.abs(_dx) + Math.abs(_dz) <= 6) {
          _sb_safeSetBlock(_sb_lvl, _ax0 + _dx, _sb_ry, _az0 + _dz, "fcp:hesco_dirt", "minecraft:polished_deepslate");
          _sb_safeSetBlock(_sb_lvl, _ax0 + _dx, _sb_ry + 1, _az0 + _dz, "superbwarfare:sandbag", "minecraft:deepslate_brick_slab");
        } else if (_r <= 1) {
          _sb_lvl.getBlock(_ax0 + _dx, _sb_ry, _az0 + _dz).set("minecraft:obsidian");
          _sb_lvl.getBlock(_ax0 + _dx, _sb_ry + 1, _az0 + _dz).set("minecraft:polished_blackstone_bricks");
        }
      }
    }
    _sb_safeSetBlock(_sb_lvl, _ax0, _sb_ry + 2, _az0, "superbwarfare:cemented_carbide_block", "minecraft:obsidian");
    _sb_safeSetBlock(_sb_lvl, _ax0, _sb_ry + 3, _az0, "ballistix:railgunturret", "superbwarfare:cannon_core");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _ax0 + 2, _sb_ry, _az0 + 2, "north", "starfall_bastion:chests/poi_t3_artillery");
  }

  // 4c. SE (+18, +18) AA Radar & Command Bunker
  let _sex = _sb_rx + 18, _sez = _sb_rz + 18;
  for (let _dx = -4; _dx <= 4; _dx++) {
    for (let _dz = -4; _dz <= 4; _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_r === 4) {
        if (_dx <= -2 && _dz <= -2) continue;
        for (let _wy = 0; _wy <= 3; _wy++) {
          _sb_safeSetBlock(_sb_lvl, _sex + _dx, _sb_ry + _wy, _sez + _dz, (_wy % 2 === 0) ? "superbwarfare:steel_block" : "oritech:iron_plating_block", "minecraft:iron_block");
        }
        _sb_lvl.getBlock(_sex + _dx, _sb_ry + 4, _sez + _dz).set("minecraft:polished_blackstone_bricks");
      } else {
        _sb_lvl.getBlock(_sex + _dx, _sb_ry + 4, _sez + _dz).set("superbwarfare:steel_block");
      }
    }
  }
  for (let _ry0 = 5; _ry0 <= 11; _ry0++) {
    _sb_lvl.getBlock(_sex, _sb_ry + _ry0, _sez).set((_ry0 % 2 === 0) ? "minecraft:iron_bars" : "superbwarfare:steel_block");
  }
  _sb_safeSetBlock(_sb_lvl, _sex, _sb_ry + 12, _sez, "ballistix:firecontrolradar", "celestech:star_radar");
  _sb_safeSetBlock(_sb_lvl, _sex + 1, _sb_ry + 11, _sez, "ballistix:airraidsiren", "minecraft:redstone_lamp");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sex + 2, _sb_ry, _sez + 2, "north", "starfall_bastion:chests/poi_t4_vault");

  // 5. Inner Sanctum Keep (r=11) & 4 Corner Shield Laser Pylons (+-11, +-11)
  for (let _dx = -11; _dx <= 11; _dx++) {
    for (let _dz = -11; _dz <= 11; _dz++) {
      if (Math.abs(_dx) !== 11 && Math.abs(_dz) !== 11) continue;
      if (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1) {
        _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry + 5, _sb_rz + _dz).set("minecraft:obsidian");
        _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry + 6, _sb_rz + _dz).set("minecraft:shroomlight");
        continue;
      }
      for (let _wy = 0; _wy <= 6; _wy++) {
        let _blk = (_wy <= 1) ? "minecraft:obsidian" : ((_wy % 2 === 0) ? "superbwarfare:cemented_carbide_block" : "oritech:carbon_plating_block");
        _sb_safeSetBlock(_sb_lvl, _sb_rx + _dx, _sb_ry + _wy, _sb_rz + _dz, _blk, "minecraft:polished_blackstone_bricks");
      }
      if ((_dx + _dz) % 2 === 0) {
        _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry + 7, _sb_rz + _dz).set("minecraft:polished_blackstone_bricks");
      }
    }
  }
  for (let _pi = 0; _pi < _sb_cornerSign.length; _pi++) {
    let _px = _sb_rx + _sb_cornerSign[_pi][0] * 11;
    let _pz = _sb_rz + _sb_cornerSign[_pi][1] * 11;
    for (let _pdx = -1; _pdx <= 1; _pdx++) {
      for (let _pdz = -1; _pdz <= 1; _pdz++) {
        for (let _py = 0; _py <= 8; _py++) {
          let _isMid = (_pdx === 0 && _pdz === 0);
          let _blk = _isMid ? "minecraft:crying_obsidian" : ((_py === 8) ? "minecraft:obsidian" : "minecraft:polished_blackstone_bricks");
          _sb_lvl.getBlock(_px + _pdx, _sb_ry + _py, _pz + _pdz).set(_blk);
        }
      }
    }
    _sb_lvl.getBlock(_px, _sb_ry + 9, _pz).set("minecraft:crying_obsidian");
    _sb_safeSetBlock(_sb_lvl, _px, _sb_ry + 10, _pz, "ballistix:laserturret", "minecraft:respawn_anchor");
  }

  // 6. Central Citadel Core Spire & Loot Vaults
  for (let _dx = -2; _dx <= 2; _dx++) {
    for (let _dz = -2; _dz <= 2; _dz++) {
      _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry - 1, _sb_rz + _dz).set("minecraft:obsidian");
      if (Math.abs(_dx) === 2 || Math.abs(_dz) === 2) {
        _sb_lvl.getBlock(_sb_rx + _dx, _sb_ry + 7, _sb_rz + _dz).set("minecraft:red_stained_glass");
      }
    }
  }
  let _sb_corners = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
  for (let _sb_c = 0; _sb_c < _sb_corners.length; _sb_c++) {
    let _sb_ox = _sb_rx + _sb_corners[_sb_c][0];
    let _sb_oz = _sb_rz + _sb_corners[_sb_c][1];
    for (let _oy = 0; _oy <= 6; _oy++) {
      _sb_lvl.getBlock(_sb_ox, _sb_ry + _oy, _sb_oz).set((_oy === 6) ? "minecraft:obsidian" : "minecraft:crying_obsidian");
    }
  }
  _sb_lvl.getBlock(_sb_rx, _sb_ry - 1, _sb_rz).set("minecraft:redstone_block");
  _sb_lvl.getBlock(_sb_rx, _sb_ry, _sb_rz).set("minecraft:beacon");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_rx - 5, _sb_ry, _sb_rz, "east", "starfall_bastion:chests/poi_t4_vault");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_rx + 5, _sb_ry, _sb_rz, "west", "starfall_bastion:chests/poi_t4_vault");

  _sb_p.putInt("sb_citadel_x", _sb_rx);
  _sb_p.putInt("sb_citadel_y", _sb_ry);
  _sb_p.putInt("sb_citadel_z", _sb_rz);
  _sb_p.putBoolean("sb_citadel_built", true);
  _sb_p.putInt("sb_citadel_version", 2);
  _sb_p.putBoolean("sb_citadel_garrison_spawned", false);
  _sb_p.putInt("sb_citadel_turret_dead_mask", 0);
  _sb_p.putInt("sb_citadel_reinforce_waves", 0);
  _sb_p.putInt("sb_citadel_last_reinforce_tick", 0);
  _sb_p.putInt("sb_citadel_last_shield_msg", 0);
  _sb_p.putBoolean("sb_citadel_aa_offline_msg", false);
  if (_sb_srv) {
    _sb_srv.runCommandSilent("forceload add " + (_sb_rx - 40) + " " + (_sb_rz - 40) + " " + (_sb_rx + 40) + " " + (_sb_rz + 40));
    _sb_syncCitadelWaypoint(_sb_srv, _sb_p, null);
  }
}

function _sb_getWarfrontConfig(_sb_diff) {
  let _d = String(_sb_diff || "standard").toLowerCase();
  let _tbl = {
    relaxed: { citadelDist: 1050, friendlyCount: 4, centerEnemy: 5, enemyCount: 17 },
    standard: { citadelDist: 1450, friendlyCount: 4, centerEnemy: 7, enemyCount: 19 },
    nightmare: { citadelDist: 1800, friendlyCount: 4, centerEnemy: 9, enemyCount: 21 },
    apocalypse: { citadelDist: 2150, friendlyCount: 4, centerEnemy: 11, enemyCount: 23 }
  };
  return _tbl[_d] || _tbl.standard;
}

function _sb_getFeatureOffset(_sb_p, _sb_f) {
  if (_sb_f && _sb_f.id === "POI_6_RADAR") {
    let _cd = _sb_getWarfrontConfig(_sb_p ? _sb_p.getString("sb_difficulty") : "standard").citadelDist;
    return { x: _cd - 220, z: _cd - 220 };
  }
  return { x: _sb_f.x, z: _sb_f.z };
}

function _sb_checkDryFootprint(_sb_lvl, _sb_tx, _sb_tz) {
  let _pts = [
    [0, 0], [12, 0], [-12, 0], [0, 12], [0, -12],
    [24, 0], [-24, 0], [0, 24], [0, -24]
  ];
  let _vals = [];
  let _waterHits = 0;
  for (let _i = 0; _i < _pts.length; _i++) {
    let _px = _sb_tx + _pts[_i][0];
    let _pz = _sb_tz + _pts[_i][1];
    let _hit = false;
    for (let _y = 180; _y >= 50; _y--) {
      let _bid = String(_sb_lvl.getBlock(_px, _y, _pz).id);
      if (_sb_isSurfaceIgnored(_bid)) continue;
      if (
        _bid === "minecraft:water" ||
        _bid === "minecraft:flowing_water" ||
        _bid === "minecraft:lava" ||
        _bid === "minecraft:seagrass" ||
        _bid === "minecraft:tall_seagrass" ||
        _bid === "minecraft:kelp" ||
        _bid === "minecraft:kelp_plant" ||
        _bid === "minecraft:ice" ||
        _bid === "minecraft:packed_ice" ||
        _bid === "minecraft:blue_ice" ||
        (_y + 1) < 63
      ) {
        _waterHits++;
        _hit = true;
        break;
      }
      _vals.push(_y + 1);
      _hit = true;
      break;
    }
    if (!_hit) _waterHits++;
  }
  if (_vals.length === 0) {
    return { dry: false, y: 64, spread: 999, waterHits: _waterHits };
  }
  _vals.sort((a, b) => a - b);
  let _med = _vals[Math.floor(_vals.length / 2)];
  let _spread = _vals[_vals.length - 1] - _vals[0];
  return {
    dry: (_waterHits === 0 && _vals.length === _pts.length),
    y: Math.max(54, Math.min(135, _med)),
    spread: _spread,
    waterHits: _waterHits
  };
}

function _sb_findPlainsSpawn(_sb_lvl) {
  let _candX = 0;
  let _candZ = 0;
  let _BP = null;
  let _Biomes = null;
  let _isPlainsLike = function (_holder) {
    if (!_holder || !_Biomes) return false;
    return Boolean(
      _holder.is(_Biomes.PLAINS) ||
      _holder.is(_Biomes.SUNFLOWER_PLAINS) ||
      _holder.is(_Biomes.MEADOW)
    );
  };
  let _isWaterBiome = function (_holder) {
    if (!_holder || !_Biomes) return false;
    return Boolean(
      _holder.is(_Biomes.OCEAN) ||
      _holder.is(_Biomes.DEEP_OCEAN) ||
      _holder.is(_Biomes.RIVER) ||
      _holder.is(_Biomes.LUKEWARM_OCEAN) ||
      _holder.is(_Biomes.COLD_OCEAN)
    );
  };
  try {
    _BP = Java.loadClass("net.minecraft.core.BlockPos");
    _Biomes = Java.loadClass("net.minecraft.world.level.biome.Biomes");
    let _pair = _sb_lvl.findClosestBiome3d(
      (_holder) => _isPlainsLike(_holder),
      new _BP(0, 64, 0),
      3200,
      32,
      64
    );
    if (_pair) {
      let _bp = _pair.getFirst();
      if (_bp) {
        _candX = Number(_bp.getX());
        _candZ = Number(_bp.getZ());
      }
    }
  } catch (_eBio) {}

  let _bestX = _candX;
  let _bestZ = _candZ;
  let _bestY = _sb_findSurfaceY(_sb_lvl, _candX, _candZ);
  let _bestScore = 9999999;
  let _evalCand = function (_tx, _tz) {
    let _fp = _sb_checkDryFootprint(_sb_lvl, _tx, _tz);
    let _dryOk = (_fp.dry && _fp.y >= 64);
    let _waterPen = _fp.waterHits * 5000 + (_dryOk ? 0 : 20000);
    let _bioPen = 0;
    if (_BP && _Biomes) {
      try {
        let _ch = _sb_lvl.getBiome(new _BP(_tx, _fp.y, _tz));
        if (_isWaterBiome(_ch)) _bioPen += 50000;
        else if (!_isPlainsLike(_ch)) _bioPen += 500;
        if (!_isPlainsLike(_sb_lvl.getBiome(new _BP(_tx + 12, _fp.y, _tz)))) _bioPen += 25;
        if (!_isPlainsLike(_sb_lvl.getBiome(new _BP(_tx - 12, _fp.y, _tz)))) _bioPen += 25;
        if (!_isPlainsLike(_sb_lvl.getBiome(new _BP(_tx, _fp.y, _tz + 12)))) _bioPen += 25;
        if (!_isPlainsLike(_sb_lvl.getBiome(new _BP(_tx, _fp.y, _tz - 12)))) _bioPen += 25;
      } catch (_eBchk) {}
    }
    let _score = _fp.spread + _waterPen + _bioPen;
    if (_score < _bestScore) {
      _bestScore = _score;
      _bestX = _tx;
      _bestZ = _tz;
      _bestY = _fp.y;
    }
    return _dryOk && _bioPen === 0 && _fp.spread <= 6;
  };

  for (let _ox = -64; _ox <= 64; _ox += 8) {
    for (let _oz = -64; _oz <= 64; _oz += 8) {
      _evalCand(_candX + _ox, _candZ + _oz);
    }
  }
  if (_bestScore >= 20000) {
    let _radii = [128, 256, 384, 512, 768, 1024, 1536];
    for (let _ri = 0; _ri < _radii.length; _ri++) {
      let _r = _radii[_ri];
      let _foundDry = false;
      for (let _ai = 0; _ai < 12; _ai++) {
        let _ang = (_ai / 12) * Math.PI * 2;
        let _rx = Math.round(_candX + Math.cos(_ang) * _r);
        let _rz = Math.round(_candZ + Math.sin(_ang) * _r);
        _evalCand(_rx, _rz);
        if (_bestScore < 20000) _foundDry = true;
      }
      if (_foundDry) break;
    }
  }
  return { x: _bestX, y: _bestY, z: _bestZ };
}

function _sb_buildWarfrontOutpostList(_sb_p) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _cfg = _sb_getWarfrontConfig(_sb_p.getString("sb_difficulty"));
  let _cd = _cfg.citadelDist;
  let _list = [];

  let _mk = function (_lane, _code, _tier, _dx, _dz, _defOwner, _labelBase) {
    let _idx = _list.length;
    let _ownKey = "sb_wf_owner_" + _idx;
    let _owner = _sb_p.contains(_ownKey) ? String(_sb_p.getString(_ownKey)) : _defOwner;
    let _name;
    if (_defOwner === "friendly") {
      _name = _code + " " + _labelBase;
    } else if (_owner === "friendly") {
      _name = "✓ " + _code + " " + _labelBase + " (已奪還 Lv" + _tier + ")";
    } else {
      _name = _code + " " + _labelBase + " [Lv" + _tier + "]";
    }
    _list.push({
      idx: _idx,
      id: "wf_outpost_" + _idx,
      lane: _lane,
      code: _code,
      tier: _tier,
      x: _cx + _dx,
      z: _cz + _dz,
      dist: Math.round(Math.hypot(_dx, _dz)),
      defOwner: _defOwner,
      owner: _owner,
      name: _name
    });
  };

  // Friendly perimeter (4 directions covering wide frontlines around base)
  _mk("center", "[F1]", 1, 85, 85, "friendly", "友方中路前哨");
  _mk("east",   "[F2]", 1, 115, 20, "friendly", "友方東翼前哨");
  _mk("south",  "[F3]", 1, 20, 115, "friendly", "友方南翼前哨");
  _mk("north",  "[F4]", 1, 30, -95, "friendly", "友方北翼警戒哨");

  // Lane A: Center SE Highway (steps 175 -> citadelDist - 150, Tier 1 -> 5)
  let _eStart = 175;
  let _eEnd = Math.max(_eStart + 200, _cd - 150);
  let _cCnt = Math.max(1, _cfg.centerEnemy);
  for (let _ci = 0; _ci < _cCnt; _ci++) {
    let _frac = (_cCnt === 1) ? 0.0 : (_ci / (_cCnt - 1));
    let _step = Math.round(_eStart + (_eEnd - _eStart) * _frac);
    let _tier = Math.max(1, Math.min(5, 1 + Math.floor(_frac * 4.99)));
    _mk("center", "[A" + (_ci + 1) + "]", _tier, _step, _step, "enemy", "中路重裝據點");
  }

  // Lane B: East Flank (4 sectors Lv1 -> Lv4)
  _mk("east", "[B1]", 1, 225, 42, "enemy", "東翼沙包陣地");
  _mk("east", "[B2]", 2, 390, 115, "enemy", "東翼機槍碉堡");
  _mk("east", "[B3]", 3, 620, 260, "enemy", "東翼重裝前線");
  _mk("east", "[B4]", 4, Math.round(_cd * 0.64), Math.round(_cd * 0.32), "enemy", "東翼砲兵要塞");

  // Lane C: South Flank (4 sectors Lv1 -> Lv4)
  _mk("south", "[C1]", 1, 42, 225, "enemy", "南翼警戒陣地");
  _mk("south", "[C2]", 2, 115, 390, "enemy", "南翼機槍碉堡");
  _mk("south", "[C3]", 3, 260, 620, "enemy", "南翼重裝前線");
  _mk("south", "[C4]", 4, Math.round(_cd * 0.32), Math.round(_cd * 0.64), "enemy", "南翼裝甲要塞");

  // Lane D: North & West Flank (4 perimeter sectors Lv1 -> Lv2)
  _mk("north", "[D1]", 1, 60, -195, "enemy", "北翼前哨營地");
  _mk("north", "[D2]", 2, 220, -290, "enemy", "北翼偵察據點");
  _mk("west",  "[D3]", 1, -195, 48, "enemy", "西翼封鎖哨站");
  _mk("west",  "[D4]", 2, -320, -115, "enemy", "西翼滲透營地");

  return _list;
}

function _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op) {
  let _ox = _sb_op.x;
  let _oz = _sb_op.z;
  let _oy = _sb_findSafeBuildY(_sb_lvl, _ox, _oz).y;
  let _isF = (_sb_op.owner === "friendly");
  let _tier = Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  let _n = _sb_nat();
  let _mp = new _n.MBP();

  let _wallBlk = (_tier >= 4)
    ? "securitycraft:reinforced_deepslate_bricks"
    : (_tier === 3 ? "minecraft:deepslate_bricks" : (_isF ? "fcp:hesco_sand" : "fcp:hesco_dirt"));
  let _wallFb = (_tier >= 3) ? "minecraft:deepslate_bricks" : "minecraft:polished_deepslate";
  let _capBlk = (_tier >= 5) ? "oritech:carbon_plating_slab" : "superbwarfare:sandbag";
  let _outerDef = (_tier >= 5) ? "superbwarfare:dragon_teeth" : ((_tier >= 3) ? "spikyspikes:iron_spike" : null);
  let _outerFb = (_tier >= 5) ? "minecraft:obsidian" : "minecraft:iron_bars";

  for (let _dx = -12; _dx <= 12; _dx++) {
    for (let _dz = -12; _dz <= 12; _dz++) {
      let _wx = _ox + _dx;
      let _wz = _oz + _dz;
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _oy, _wz, _r >= 11);
      _sb_lvl.getBlock(_wx, _oy - 1, _wz).set((Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1) ? "minecraft:gray_concrete" : "minecraft:polished_deepslate");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _oy, _oy + 12, _mp);
      if (_r === 11 && Math.abs(_dx) > 1 && Math.abs(_dz) > 1) {
        _sb_safeSetBlock(_sb_lvl, _wx, _oy, _wz, _wallBlk, _wallFb);
        if (_tier >= 4 || ((_dx + _dz) % 2 === 0)) {
          _sb_safeSetBlock(_sb_lvl, _wx, _oy + 1, _wz, (_tier >= 4 && ((_dx + _dz) % 2 !== 0)) ? _wallBlk : _capBlk, "minecraft:deepslate_brick_slab");
        }
      } else if (_outerDef && _r === 12 && (Math.abs(_dx) > 2 || Math.abs(_dz) > 2) && ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0)) {
        _sb_safeSetBlock(_sb_lvl, _wx, _oy, _wz, _outerDef, _outerFb);
      }
    }
  }
  let _towerTop = 7 + _tier;
  for (let _px = -7; _px <= -6; _px++) {
    for (let _pz = -7; _pz <= -6; _pz++) {
      for (let _py = 0; _py <= _towerTop; _py++) {
        let _tb = "superbwarfare:steel_block";
        if (_py === _towerTop - 1) _tb = _isF ? "minecraft:emerald_block" : "minecraft:redstone_block";
        else if (_py === _towerTop) _tb = _isF ? "minecraft:sea_lantern" : "minecraft:shroomlight";
        _sb_safeSetBlock(_sb_lvl, _ox + _px, _oy + _py, _oz + _pz, _tb, "minecraft:iron_block");
      }
    }
  }
  _sb_lvl.getBlock(_ox, _oy, _oz).set(_isF ? "minecraft:iron_block" : "minecraft:crying_obsidian");
  _sb_lvl.getBlock(_ox, _oy + 1, _oz).set(_isF ? "minecraft:emerald_block" : "minecraft:redstone_block");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _ox + 4, _oy, _oz - 4, "south", _isF ? "starfall_bastion:chests/poi_t2_armory" : "starfall_bastion:chests/poi_t2_airlift");

  if (_isF) {
    let _tlvF = _sb_getTroopLevel(_sb_p);
    let _UUIDf = Java.loadClass("java.util.UUID");
    let _owUuidF = _UUIDf.fromString("00000000-0000-4000-8000-535441524641");
    try {
      if (_sb_srv.players && _sb_srv.players.size() > 0 && _sb_srv.players.get(0)) {
        _owUuidF = _sb_srv.players.get(0).uuid;
      }
    } catch (_eOwF) {}
    for (let _gi = 0; _gi < 2; _gi++) {
      let _g = _sb_lvl.createEntity(_gi === 0 ? "recruits:recruit_shieldman" : "recruits:crossbowman");
      if (_g) {
        _g.setPosition(_ox + (_gi === 0 ? -2.5 : 2.5), _oy, _oz + 2.5);
        _g.addTag("sb_base_guard");
        if (typeof _g.setPersistenceRequired === "function") _g.setPersistenceRequired();
        _g.spawn();
        _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_g));
        _sb_equipFriendlySoldier(_g, _tlvF, _owUuidF);
      }
    }
  }

  _sb_p.putBoolean("sb_wf_built_" + _sb_op.idx, true);
  _sb_p.putInt("sb_wf_y_" + _sb_op.idx, _oy);
  _sb_p.putString("sb_wf_owner_" + _sb_op.idx, _sb_op.owner);
  return _oy;
}

function _sb_isOutpostCoreBlock(_sb_p, _sb_bx, _sb_by, _sb_bz) {
  if (!_sb_p) return null;
  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  for (let _oi = 0; _oi < _ops.length; _oi++) {
    let _op = _ops[_oi];
    if (!_sb_p.getBoolean("sb_wf_built_" + _op.idx)) continue;
    let _oy = _sb_p.getInt("sb_wf_y_" + _op.idx);
    if (_sb_bx === _op.x && _sb_bz === _op.z && (_sb_by === _oy || _sb_by === _oy + 1)) {
      return _op;
    }
  }
  return null;
}

function _sb_getTroopLevel(_sb_p) {
  if (!_sb_p) return 1;
  return Math.max(1, Math.min(5, Math.max(Number(_sb_p.getInt("sb_wall_lv") || 1), Number(_sb_p.getInt("sb_army_lv") || 1))));
}

function _sb_getOutpostStrengthFactor(_sb_p, _sb_op, _sb_dayNum) {
  let _diff = _sb_p ? String(_sb_p.getString("sb_difficulty") || "standard") : "standard";
  let _cd = _sb_getWarfrontConfig(_diff).citadelDist;
  let _maxDist = Math.max(400, _cd * 1.414);
  let _dist = _sb_op ? Number(_sb_op.dist || 0) : 0;
  let _progress = Math.max(0.0, Math.min(1.0, _dist / _maxDist));
  let _pastHalf = (_progress > 0.50);
  let _distMult = _pastHalf
    ? (1.15 + Math.pow((_progress - 0.50) * 2.0, 1.25) * 1.45)
    : (0.65 + _progress * 0.60);
  let _dayMult = 1.0 + Math.min(1.80, Math.max(0, Number(_sb_dayNum || 1) - 1) * 0.045);
  return {
    progress: _progress,
    pastHalf: _pastHalf,
    distMult: _distMult,
    dayMult: _dayMult,
    total: _distMult * _dayMult
  };
}

function _sb_equipFriendlySoldier(_sb_ent, _sb_tlv, _sb_ownerUuid) {
  let _lv = Math.max(1, Math.min(5, Number(_sb_tlv || 1)));
  let _sb_attrCls = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
  let _sb_EqSlot = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
  let _sb_Optional = Java.loadClass("java.util.Optional");
  let _sb_type = String(_sb_ent.type || "");
  if (_sb_type === "minecraft:iron_golem") {
    let _gHp = (_lv >= 5) ? 350.0 : ((_lv >= 4) ? 280.0 : 220.0);
    try { _sb_ent.setPlayerCreated(true); } catch (_ePcG) {}
    try {
      let _hpG = _sb_ent.getAttribute(_sb_attrCls.MAX_HEALTH);
      if (_hpG) _hpG.setBaseValue(_gHp);
      _sb_ent.setHealth(_gHp);
    } catch (_eHpG) {}
    return;
  }

  let _hpTbl = [40.0, 55.0, 75.0, 100.0, 135.0];
  let _hp = _hpTbl[_lv - 1];
  try {
    let _hpA = _sb_ent.getAttribute(_sb_attrCls.MAX_HEALTH);
    if (_hpA) _hpA.setBaseValue(_hp);
    _sb_ent.setHealth(_hp);
  } catch (_eHp) {}

  try {
    if (typeof _sb_ent.setIsOwned === "function") _sb_ent.setIsOwned(true);
    if (typeof _sb_ent.setOwnerUUID === "function" && _sb_ownerUuid) _sb_ent.setOwnerUUID(_sb_Optional.of(_sb_ownerUuid));
    if (typeof _sb_ent.setAggroState === "function") _sb_ent.setAggroState(1);
    if (typeof _sb_ent.setHunger === "function") _sb_ent.setHunger(100.0);
    if (typeof _sb_ent.setListen === "function") _sb_ent.setListen(true);
  } catch (_eRec) {}

  let _setSlotSafe = function (_slot, _id, _fallback) {
    try {
      _sb_ent.setItemSlot(_slot, Item.of(_id));
    } catch (_eS1) {
      if (_fallback) {
        try { _sb_ent.setItemSlot(_slot, Item.of(_fallback)); } catch (_eS2) {}
      }
    }
  };

  if (_lv === 1) {
    _setSlotSafe(_sb_EqSlot.HEAD, "minecraft:iron_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "minecraft:chainmail_chestplate", "minecraft:iron_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "minecraft:chainmail_leggings", "minecraft:iron_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "minecraft:iron_boots");
  } else if (_lv === 2) {
    _setSlotSafe(_sb_EqSlot.HEAD, "superbwarfare:us_helmet_pasgt", "minecraft:iron_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "superbwarfare:us_chest_iotv", "minecraft:iron_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "minecraft:iron_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "minecraft:iron_boots");
  } else if (_lv === 3) {
    _setSlotSafe(_sb_EqSlot.HEAD, "superbwarfare:us_helmet_pasgt", "minecraft:diamond_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "minecraft:diamond_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "minecraft:diamond_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "minecraft:diamond_boots");
  } else if (_lv === 4) {
    _setSlotSafe(_sb_EqSlot.HEAD, "oritech:exo_helmet", "minecraft:diamond_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "oritech:exo_chestplate", "minecraft:diamond_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "oritech:exo_leggings", "minecraft:diamond_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "oritech:exo_boots", "minecraft:diamond_boots");
  } else {
    _setSlotSafe(_sb_EqSlot.HEAD, "minecraft:netherite_helmet");
    _setSlotSafe(_sb_EqSlot.CHEST, "minecraft:netherite_chestplate");
    _setSlotSafe(_sb_EqSlot.LEGS, "minecraft:netherite_leggings");
    _setSlotSafe(_sb_EqSlot.FEET, "minecraft:netherite_boots");
  }

  let _swordId = (_lv >= 5) ? "minecraft:netherite_sword" : ((_lv >= 3) ? "minecraft:diamond_sword" : "minecraft:iron_sword");
  if (_sb_type === "recruits:crossbowman") {
    _setSlotSafe(_sb_EqSlot.MAINHAND, "minecraft:crossbow");
    try { _sb_ent.getInventory().addItem(Item.of("minecraft:arrow", 64)); } catch (_eAr1) {}
  } else if (_sb_type === "recruits:bowman") {
    _setSlotSafe(_sb_EqSlot.MAINHAND, (_lv >= 2) ? "minecraft:crossbow" : "minecraft:bow");
    try { _sb_ent.getInventory().addItem(Item.of("minecraft:arrow", 64)); } catch (_eAr2) {}
  } else if (_sb_type === "recruits:recruit_shieldman") {
    _setSlotSafe(_sb_EqSlot.MAINHAND, _swordId);
    _setSlotSafe(_sb_EqSlot.OFFHAND, "minecraft:shield");
  } else {
    _setSlotSafe(_sb_EqSlot.MAINHAND, _swordId);
  }
}

function _sb_getPersonalGuardTiers(_sb_pl) {
  if (!_sb_pl || !_sb_pl.persistentData) return { armorLv: 1, weaponLv: 1 };
  let _a = Number(_sb_pl.persistentData.getInt("sb_pg_armor_lv") || 1);
  let _w = Number(_sb_pl.persistentData.getInt("sb_pg_weapon_lv") || 1);
  if (_a < 1) _a = 1;
  if (_a > 5) _a = 5;
  if (_w < 1) _w = 1;
  if (_w > 5) _w = 5;
  return { armorLv: _a, weaponLv: _w };
}

function _sb_getPersonalGuardUpgradeSpec(_sb_track, _sb_curLv) {
  let _lv = Math.max(1, Number(_sb_curLv || 1));
  if (_lv >= 5) return null;
  if (_sb_track === "armor") {
    return ({
      1: { nextLv: 2, coin: "lightmanscurrency:coin_iron", cnt: 3, rTag: "sb_refund_iron", mat: "minecraft:iron_ingot", matCnt: 8, matLabel: "鐵錠×8", item: "minecraft:iron_chestplate", desc: "輕裝鎖鏈甲 (36HP)" },
      2: { nextLv: 3, coin: "lightmanscurrency:coin_iron", cnt: 5, rTag: "sb_refund_iron", mat: "minecraft:iron_ingot", matCnt: 16, matLabel: "鐵錠×16", item: "minecraft:iron_chestplate", desc: "PASGT+IOTV防彈甲 (56HP)" },
      3: { nextLv: 4, coin: "lightmanscurrency:coin_iron", cnt: 8, rTag: "sb_refund_iron", mat: "oritech:nickel_ingot", matCnt: 8, matLabel: "鎳錠×8", item: "minecraft:diamond_chestplate", desc: "Oritech動力外骨骼 (82HP)" },
      4: { nextLv: 5, coin: "lightmanscurrency:coin_gold", cnt: 1, rTag: "sb_refund_gold", mat: "oritech:platinum_ingot", matCnt: 8, matLabel: "鉑錠×8", item: "minecraft:netherite_chestplate", desc: "地獄合金重裝甲 (115HP)" }
    })[_lv] || null;
  }
  return ({
    1: { nextLv: 2, coin: "lightmanscurrency:coin_iron", cnt: 3, rTag: "sb_refund_iron", mat: "minecraft:iron_ingot", matCnt: 8, matLabel: "鐵錠×8", item: "minecraft:stone_sword", desc: "制式石劍 / 強化弓弩" },
    2: { nextLv: 3, coin: "lightmanscurrency:coin_iron", cnt: 5, rTag: "sb_refund_iron", mat: "minecraft:iron_ingot", matCnt: 16, matLabel: "鐵錠×16", item: "minecraft:iron_sword", desc: "精銳鐵劍 / 速射連弩" },
    3: { nextLv: 4, coin: "lightmanscurrency:coin_iron", cnt: 8, rTag: "sb_refund_iron", mat: "minecraft:diamond", matCnt: 6, matLabel: "鑽石×6", item: "minecraft:diamond_sword", desc: "鑽石軍武 / 高能穿甲弩" },
    4: { nextLv: 5, coin: "lightmanscurrency:coin_gold", cnt: 1, rTag: "sb_refund_gold", mat: "oritech:platinum_ingot", matCnt: 8, matLabel: "鉑錠×8", item: "minecraft:netherite_sword", desc: "地獄合金神兵 / 終極連弩" }
  })[_lv] || null;
}

function _sb_resolveHiredRoleFromEntity(_sb_ent) {
  try {
    if (_sb_ent && _sb_ent.tags) {
      if (_sb_ent.tags.contains("sb_hired_type_shieldman")) return "shieldman";
      if (_sb_ent.tags.contains("sb_hired_type_crossbowman")) return "crossbowman";
      if (_sb_ent.tags.contains("sb_hired_type_bowman")) return "bowman";
    }
  } catch (_eT) {}
  let _t = String(_sb_ent ? (_sb_ent.type || "") : "");
  if (_t === "recruits:recruit_shieldman") return "shieldman";
  if (_t === "recruits:crossbowman") return "crossbowman";
  if (_t === "recruits:bowman") return "bowman";
  return "shieldman";
}

function _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl) {
  let _counts = { shieldman: 0, crossbowman: 0, bowman: 0 };
  let _alive = [];
  if (!_sb_pl || !_sb_overworld) return { list: _alive, counts: _counts, total: 0 };
  let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
  let _ownerKey = String(_sb_pl.uuid).replace(/-/g, "");
  let _roles = ["shieldman", "crossbowman", "bowman"];
  let _roleUuids = { shieldman: [], crossbowman: [], bowman: [] };
  let _seen = {};
  let _srvData = _sb_srv ? _sb_srv.persistentData : null;
  let _loadedByUuid = {};
  let _foundOwned = [];

  try {
    if (typeof _sb_overworld.getAllEntities === "function") {
      let _allIt = _sb_overworld.getAllEntities().iterator();
      while (_allIt.hasNext()) {
        let _ae = _allIt.next();
        if (!_ae) continue;
        let _au = String(_ae.uuid || "");
        if (_au) _loadedByUuid[_au] = _ae;
        if (_ae.isAlive() && _ae.tags && _ae.tags.contains("sb_hired_guard") && _ae.tags.contains("sb_hired_owner_" + _ownerKey)) {
          _foundOwned.push(_ae);
        }
      }
    }
  } catch (_eAll) {}

  try {
    let _cx = _srvData ? _srvData.getInt("sb_core_x") : Math.floor(Number(_sb_pl.x));
    let _cy = _srvData ? _srvData.getInt("sb_core_y") : Math.floor(Number(_sb_pl.y));
    let _cz = _srvData ? _srvData.getInt("sb_core_z") : Math.floor(Number(_sb_pl.z));
    let _boxes = [
      new _AABB(_cx - 96, _cy - 24, _cz - 96, _cx + 96, _cy + 40, _cz + 96),
      new _AABB(Number(_sb_pl.x) - 64, Number(_sb_pl.y) - 24, Number(_sb_pl.z) - 64, Number(_sb_pl.x) + 64, Number(_sb_pl.y) + 32, Number(_sb_pl.z) + 64)
    ];
    for (let _bi = 0; _bi < _boxes.length; _bi++) {
      let _ents = _sb_overworld.getEntitiesWithin(_boxes[_bi]);
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e) continue;
        let _eu = String(_e.uuid || "");
        if (_eu && !_loadedByUuid[_eu]) _loadedByUuid[_eu] = _e;
        if (_e.isAlive() && _e.tags && _e.tags.contains("sb_hired_guard") && _e.tags.contains("sb_hired_owner_" + _ownerKey)) {
          _foundOwned.push(_e);
        }
      }
    }
  } catch (_eScan) {}

  for (let _ri = 0; _ri < _roles.length; _ri++) {
    let _role = _roles[_ri];
    let _csv = String(_sb_pl.persistentData.getString("sb_hired_uuids_" + _role) || "");
    if (!_csv) continue;
    let _parts = _csv.split(",");
    for (let _pi = 0; _pi < _parts.length; _pi++) {
      let _uStr = String(_parts[_pi] || "").trim();
      if (!_uStr || _seen[_uStr]) continue;
      let _uNoDash = _uStr.replace(/-/g, "");
      if (_srvData && _srvData.getBoolean("sb_hired_dead_" + _uNoDash)) continue;
      let _ent = _loadedByUuid[_uStr] || null;
      if (_ent) {
        if (!_ent.isAlive()) continue;
        _seen[_uStr] = true;
        _roleUuids[_role].push(_uStr);
        _counts[_role]++;
        _alive.push(_ent);
      } else {
        // Guard is currently in an unloaded chunk; keep reservation toward cap
        _seen[_uStr] = true;
        _roleUuids[_role].push(_uStr);
        _counts[_role]++;
      }
    }
  }

  for (let _fi = 0; _fi < _foundOwned.length; _fi++) {
    let _fe = _foundOwned[_fi];
    let _fu = String(_fe.uuid || "");
    if (!_fu || _seen[_fu]) continue;
    let _frole = _sb_resolveHiredRoleFromEntity(_fe);
    _seen[_fu] = true;
    _roleUuids[_frole].push(_fu);
    _counts[_frole]++;
    _alive.push(_fe);
  }

  for (let _ri2 = 0; _ri2 < _roles.length; _ri2++) {
    let _r2 = _roles[_ri2];
    _sb_pl.persistentData.putString("sb_hired_uuids_" + _r2, _roleUuids[_r2].join(","));
  }
  return {
    list: _alive,
    counts: _counts,
    total: _counts.shieldman + _counts.crossbowman + _counts.bowman
  };
}

function _sb_makeEnchantedItem(_sb_srv, _sb_id, _sb_enchMap) {
  let _base = Item.of(_sb_id);
  if (!_sb_enchMap || !_sb_srv) return _base;
  let _keys = Object.keys(_sb_enchMap);
  if (_keys.length === 0) return _base;
  try {
    let _TagParser = Java.loadClass("net.minecraft.nbt.TagParser");
    let _ItemStack = Java.loadClass("net.minecraft.world.item.ItemStack");
    let _lvParts = [];
    for (let _i = 0; _i < _keys.length; _i++) {
      let _k = _keys[_i];
      _lvParts.push('"' + _k + '":' + Number(_sb_enchMap[_k]));
    }
    let _snbt = '{id:"' + _sb_id + '",count:1,components:{"minecraft:enchantments":{levels:{' + _lvParts.join(",") + '}}}}';
    let _tag = _TagParser.parseTag(_snbt);
    let _parsed = _ItemStack.parseOptional(_sb_srv.registryAccess(), _tag);
    if (_parsed && !_parsed.isEmpty()) return _parsed;
  } catch (_eEnch) {}
  return _base;
}

function _sb_equipPersonalGuard(_sb_srv, _sb_ent, _sb_armorLv, _sb_weaponLv, _sb_ownerUuid, _sb_ownerName, _sb_role) {
  let _aLv = Math.max(1, Math.min(5, Number(_sb_armorLv || 1)));
  let _wLv = Math.max(1, Math.min(5, Number(_sb_weaponLv || 1)));
  let _attrCls = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
  let _EqSlot = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
  let _Optional = Java.loadClass("java.util.Optional");
  let _UUID = Java.loadClass("java.util.UUID");
  let _role = _sb_role || _sb_resolveHiredRoleFromEntity(_sb_ent);

  let _hpTbl = [22.0, 36.0, 56.0, 82.0, 115.0];
  let _hp = _hpTbl[_aLv - 1];
  try {
    let _hpA = _sb_ent.getAttribute(_attrCls.MAX_HEALTH);
    if (_hpA) _hpA.setBaseValue(_hp);
    _sb_ent.setHealth(_hp);
  } catch (_eHp) {}
  try {
    let _atkTbl = [3.0, 5.0, 7.5, 10.5, 14.0];
    let _atkA = _sb_ent.getAttribute(_attrCls.ATTACK_DAMAGE);
    if (_atkA) _atkA.setBaseValue(_atkTbl[_wLv - 1]);
  } catch (_eAtk) {}

  try {
    let _uuidObj = (typeof _sb_ownerUuid === "string") ? _UUID.fromString(_sb_ownerUuid) : _sb_ownerUuid;
    if (typeof _sb_ent.setIsOwned === "function") _sb_ent.setIsOwned(true);
    if (typeof _sb_ent.setOwnerUUID === "function" && _uuidObj) _sb_ent.setOwnerUUID(_Optional.of(_uuidObj));
    if (typeof _sb_ent.setAggroState === "function") _sb_ent.setAggroState(1);
    if (typeof _sb_ent.setHunger === "function") _sb_ent.setHunger(100.0);
    if (typeof _sb_ent.setListen === "function") _sb_ent.setListen(true);
  } catch (_eRec) {}

  let _setSlot = function (_slot, _id, _fallback, _ench) {
    if (_id === "minecraft:air") {
      try { _sb_ent.setItemSlot(_slot, Item.of("minecraft:air")); } catch (_eAir) {}
      return;
    }
    try {
      let _st = _ench ? _sb_makeEnchantedItem(_sb_srv, _id, _ench) : Item.of(_id);
      _sb_ent.setItemSlot(_slot, _st);
    } catch (_eS1) {
      if (_fallback) {
        try { _sb_ent.setItemSlot(_slot, Item.of(_fallback)); } catch (_eS2) {}
      }
    }
  };

  if (_aLv === 1) {
    _setSlot(_EqSlot.HEAD, "minecraft:leather_helmet");
    _setSlot(_EqSlot.CHEST, "minecraft:leather_chestplate");
    _setSlot(_EqSlot.LEGS, "minecraft:air");
    _setSlot(_EqSlot.FEET, "minecraft:air");
  } else if (_aLv === 2) {
    _setSlot(_EqSlot.HEAD, "minecraft:iron_helmet");
    _setSlot(_EqSlot.CHEST, "minecraft:chainmail_chestplate", "minecraft:iron_chestplate");
    _setSlot(_EqSlot.LEGS, "minecraft:chainmail_leggings", "minecraft:iron_leggings");
    _setSlot(_EqSlot.FEET, "minecraft:leather_boots");
  } else if (_aLv === 3) {
    _setSlot(_EqSlot.HEAD, "superbwarfare:us_helmet_pasgt", "minecraft:iron_helmet");
    _setSlot(_EqSlot.CHEST, "superbwarfare:us_chest_iotv", "minecraft:iron_chestplate");
    _setSlot(_EqSlot.LEGS, "minecraft:iron_leggings");
    _setSlot(_EqSlot.FEET, "minecraft:iron_boots");
  } else if (_aLv === 4) {
    _setSlot(_EqSlot.HEAD, "oritech:exo_helmet", "minecraft:diamond_helmet");
    _setSlot(_EqSlot.CHEST, "oritech:exo_chestplate", "minecraft:diamond_chestplate");
    _setSlot(_EqSlot.LEGS, "oritech:exo_leggings", "minecraft:diamond_leggings");
    _setSlot(_EqSlot.FEET, "oritech:exo_boots", "minecraft:diamond_boots");
  } else {
    _setSlot(_EqSlot.HEAD, "minecraft:netherite_helmet", null, { "minecraft:protection": 2 });
    _setSlot(_EqSlot.CHEST, "minecraft:netherite_chestplate", null, { "minecraft:protection": 2 });
    _setSlot(_EqSlot.LEGS, "minecraft:netherite_leggings", null, { "minecraft:protection": 2 });
    _setSlot(_EqSlot.FEET, "minecraft:netherite_boots", null, { "minecraft:protection": 2 });
  }

  if (_role === "shieldman") {
    let _swordTbl = [
      { id: "minecraft:wooden_sword", ench: null },
      { id: "minecraft:stone_sword", ench: null },
      { id: "minecraft:iron_sword", ench: { "minecraft:sharpness": 1 } },
      { id: "minecraft:diamond_sword", ench: { "minecraft:sharpness": 2 } },
      { id: "minecraft:netherite_sword", ench: { "minecraft:sharpness": 4 } }
    ];
    let _sw = _swordTbl[_wLv - 1];
    _setSlot(_EqSlot.MAINHAND, _sw.id, null, _sw.ench);
    _setSlot(_EqSlot.OFFHAND, "minecraft:shield");
  } else if (_role === "crossbowman") {
    let _cbEnchTbl = [
      null,
      { "minecraft:quick_charge": 1 },
      { "minecraft:quick_charge": 2, "minecraft:piercing": 1 },
      { "minecraft:quick_charge": 2, "minecraft:piercing": 2, "minecraft:multishot": 1 },
      { "minecraft:quick_charge": 3, "minecraft:piercing": 4 }
    ];
    _setSlot(_EqSlot.MAINHAND, "minecraft:crossbow", null, _cbEnchTbl[_wLv - 1]);
    _setSlot(_EqSlot.OFFHAND, "minecraft:air");
    try {
      let _invC = _sb_ent.getInventory();
      if (_invC && _invC.countItem(Item.of("minecraft:arrow").item) < 32) {
        _invC.addItem(Item.of("minecraft:arrow", 64));
      }
    } catch (_eArC) {}
  } else {
    let _bwEnchTbl = [
      null,
      { "minecraft:power": 1 },
      { "minecraft:power": 2 },
      { "minecraft:power": 3, "minecraft:punch": 1 },
      { "minecraft:power": 5, "minecraft:flame": 1 }
    ];
    _setSlot(_EqSlot.MAINHAND, "minecraft:bow", null, _bwEnchTbl[_wLv - 1]);
    _setSlot(_EqSlot.OFFHAND, "minecraft:air");
    try {
      let _invB = _sb_ent.getInventory();
      if (_invB && _invB.countItem(Item.of("minecraft:arrow").item) < 32) {
        _invB.addItem(Item.of("minecraft:arrow", 64));
      }
    } catch (_eArB) {}
  }

  let _isRookie = (_aLv === 1 && _wLv === 1);
  let _color = (_role === "shieldman") ? "§b" : ((_role === "crossbowman") ? "§a" : "§e");
  let _rLabel = (_role === "shieldman")
    ? (_isRookie ? "菜兵盾衛" : "盾衛兵")
    : ((_role === "crossbowman") ? (_isRookie ? "菜兵連弩" : "連弩手") : (_isRookie ? "菜兵弓手" : "弓箭手"));
  let _ownerTxt = _sb_ownerName || "指揮官";
  let _fullName = _color + "[" + _ownerTxt + " 護衛] " + _rLabel + " §7(防" + _aLv + "/武" + _wLv + ")";
  try {
    _sb_ent.setCustomName(Component.literal(_fullName));
    _sb_ent.setCustomNameVisible(true);
  } catch (_eNm) {}
}

function _sb_equipDefaultMobWeapon(_sb_ent) {
  if (!_sb_ent) return;
  try {
    let _EqSlot = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
    let _mh = _sb_ent.getItemBySlot(_EqSlot.MAINHAND);
    if (_mh && !_mh.isEmpty()) return;
    let _tid = String(_sb_ent.type || "");
    if (_tid === "minecraft:skeleton") {
      _sb_ent.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:bow"));
    } else if (_tid === "minecraft:pillager") {
      _sb_ent.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:crossbow"));
    } else if (_tid === "minecraft:vindicator") {
      _sb_ent.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:iron_axe"));
    }
  } catch (_eWepDef) {}
}

function _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _sb_typeId, _sb_x, _sb_y, _sb_z, _sb_isFriendly, _sb_name, _sb_lane, _sb_p, _sb_strFactor) {
  try {
    let _e = _sb_lvl.createEntity(_sb_typeId);
    if (!_e) return null;
    _e.setPosition(_sb_x + 0.5, _sb_y, _sb_z + 0.5);
    _e.addTag(_sb_isFriendly ? "sb_lane_friendly" : "sb_lane_enemy");
    if (_sb_lane) _e.addTag("sb_lane_id_" + _sb_lane);
    if (typeof _e.setPersistenceRequired === "function") _e.setPersistenceRequired();
    if (_sb_name) {
      let _Comp = Java.loadClass("net.minecraft.network.chat.Component");
      _e.setCustomName(_Comp.literal(_sb_name));
      _e.setCustomNameVisible(true);
    }
    _e.spawn();
    if (_sb_isFriendly) {
      _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_e));
      let _tlv = _sb_p ? _sb_getTroopLevel(_sb_p) : 1;
      let _UUID = Java.loadClass("java.util.UUID");
      let _owUuid = _UUID.fromString("00000000-0000-4000-8000-535441524641");
      try {
        if (_sb_srv.players && _sb_srv.players.size() > 0 && _sb_srv.players.get(0)) {
          _owUuid = _sb_srv.players.get(0).uuid;
        }
      } catch (_eOwL) {}
      _sb_equipFriendlySoldier(_e, _tlv, _owUuid);
    } else {
      _sb_equipDefaultMobWeapon(_e);
      try {
        let _MobEff = Java.loadClass("net.minecraft.world.effect.MobEffectInstance");
        let _MobEffs = Java.loadClass("net.minecraft.world.effect.MobEffects");
        _e.addEffect(new _MobEff(_MobEffs.FIRE_RESISTANCE, -1, 0, true, false));
      } catch (_eFrL) {}
      let _totF = _sb_strFactor ? Number(_sb_strFactor.total || 1.0) : 1.0;
      if (_totF > 1.05) {
        try {
          let _Attr = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
          let _hpA = _e.getAttribute(_Attr.MAX_HEALTH);
          if (_hpA) {
            let _nhp = Math.round(_hpA.getBaseValue() * Math.min(2.8, _totF));
            _hpA.setBaseValue(_nhp);
            _e.setHealth(_nhp);
          }
        } catch (_eHpL) {}
      }
      try {
        let _EqSlot = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
        if (_sb_strFactor && _sb_strFactor.progress >= 0.75 && _totF >= 2.0) {
          _e.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:netherite_helmet"));
          _e.setItemSlot(_EqSlot.CHEST, Item.of("minecraft:diamond_chestplate"));
        } else if ((_sb_strFactor && _sb_strFactor.pastHalf) || _totF >= 1.45) {
          _e.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:diamond_helmet"));
        } else {
          _e.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:iron_helmet"));
        }
      } catch (_eHelm) {}
    }
    return _e;
  } catch (_eSlu) {
    return null;
  }
}

function _sb_removeOutpostCapBossbar(_sb_srv, _sb_idx) {
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
    let _rl = _RL.parse("starfall:outpost_cap_" + _sb_idx);
    let _bar = _cbe.get(_rl);
    if (_bar) {
      _bar.removeAllPlayers();
      _bar.setVisible(false);
    }
  } catch (_eRcb) {}
}

function _sb_setOutpostCapBossbar(_sb_srv, _sb_op, _sb_pct, _sb_inZoneCnt, _sb_nearPls, _sb_contested) {
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
    let _Comp = Java.loadClass("net.minecraft.network.chat.Component");
    let _Color = Java.loadClass("net.minecraft.world.BossEvent$BossBarColor");
    let _Overlay = Java.loadClass("net.minecraft.world.BossEvent$BossBarOverlay");
    let _rl = _RL.parse("starfall:outpost_cap_" + _sb_op.idx);
    let _pct = Math.max(0, Math.min(100, Math.round(_sb_pct)));
    let _txt;
    if (_pct <= 0 && _sb_inZoneCnt <= 0) {
      _txt = "§c" + _sb_op.name + " §7| §e進入 18m 範圍駐守以奪取";
    } else if (_sb_contested) {
      _txt = "§6[激戰中 " + _sb_op.code + " Lv" + _sb_op.tier + "] §f進度 §e" + _pct + "% §7| §c守軍干擾減速中（清怪加速）";
    } else if (_sb_inZoneCnt > 0) {
      _txt = "§b[佔領中 " + _sb_op.code + " Lv" + _sb_op.tier + "] §f進度 §a" + _pct + "% §7| §e區內 " + _sb_inZoneCnt + " 人 (Lv" + _sb_op.tier + " 反擊警報)";
    } else {
      _txt = "§e[撤出衰減 " + _sb_op.code + " Lv" + _sb_op.tier + "] §f剩餘 §c" + _pct + "% §7| 回防區繼續奪取";
    }
    let _bar = _cbe.get(_rl);
    let _comp = _Comp.literal(_txt);
    if (!_bar) _bar = _cbe.create(_rl, _comp);
    else _bar.setName(_comp);
    _bar.setColor(_pct >= 75 ? _Color.GREEN : (_pct >= 34 ? _Color.YELLOW : _Color.RED));
    _bar.setOverlay(_Overlay.NOTCHED_10);
    _bar.setMax(100);
    _bar.setValue(_pct);
    _bar.setVisible(true);
    _bar.setPlayers(_sb_nearPls);
  } catch (_eScb) {}
}

function _sb_spawnOutpostCounterattack(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_pct, _sb_stage, _sb_targets) {
  let _tier = Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
  let _sf = _sb_getOutpostStrengthFactor(_sb_p, _sb_op, _dayNum);
  let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
  let _box = new _AABB(_sb_op.x - 32, _sb_oy - 16, _sb_op.z - 32, _sb_op.x + 32, _sb_oy + 28, _sb_op.z + 32);
  let _nearby = _sb_lvl.getEntitiesWithin(_box);
  let _defCnt = 0;
  for (let _ni = 0; _ni < _nearby.size(); _ni++) {
    let _ne = _nearby.get(_ni);
    if (_ne && _ne.isAlive() && _ne.tags && _ne.tags.contains("sb_cap_defender")) _defCnt++;
  }
  let _capMax = Math.min(44, Math.round((16 + _tier * 4) * Math.min(2.2, _sf.total)));
  if (_defCnt >= _capMax) return 0;

  let _scale = _sb_getPlayerMobScale(_sb_srv, _sb_p);
  let _baseTbl = [6, 8, 10, 12, 15];
  let _want = Math.min(_capMax - _defCnt, Math.max(4, Math.round(_baseTbl[_tier - 1] * Number(_scale.capMult || 1.0) * Math.min(2.0, _sf.total))));
  let _pools = {
    1: ["minecraft:zombie", "minecraft:skeleton"],
    2: ["minecraft:zombie", "minecraft:pillager", "minecraft:skeleton", "minecraft:creeper"],
    3: ["minecraft:vindicator", "minecraft:pillager", "minecraft:blaze", "minecraft:skeleton"],
    4: ["minecraft:vindicator", "minecraft:witch", "minecraft:blaze", "minecraft:pillager"],
    5: ["minecraft:vindicator", "minecraft:evoker", "minecraft:blaze", "minecraft:witch"]
  };
  let _pool = _pools[_tier] || _pools[1];
  let _hpMult = [1.0, 1.15, 1.35, 1.55, 1.80][_tier - 1] * Math.min(2.8, _sf.total);
  let _Comp = Java.loadClass("net.minecraft.network.chat.Component");
  let _MobEff = Java.loadClass("net.minecraft.world.effect.MobEffectInstance");
  let _MobEffs = Java.loadClass("net.minecraft.world.effect.MobEffects");
  let _EqSlot = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
  let _Attr = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");

  let _spawned = 0;
  let _spawnList = [];
  for (let _si = 0; _si < _want; _si++) {
    _spawnList.push({ id: _pool[_si % _pool.length], elite: false });
  }
  if (_sb_stage >= 2 && (_tier >= 4 || _sf.pastHalf)) {
    _spawnList.push({ id: "mutantmonsters:mutant_zombie", elite: true });
  }
  if (_sb_stage >= 2 && _tier >= 5) {
    _spawnList.push({ id: (_sb_stage >= 3 ? "mutantmonsters:mutant_skeleton" : "mutantmonsters:mutant_zombie"), elite: true });
  }

  for (let _i = 0; _i < _spawnList.length; _i++) {
    let _spec = _spawnList[_i];
    let _ang = (_i / Math.max(1, _spawnList.length)) * Math.PI * 2 + Math.random() * 0.5;
    let _dist = 18 + Math.random() * 6;
    let _sx = Math.round(_sb_op.x + Math.cos(_ang) * _dist);
    let _sz = Math.round(_sb_op.z + Math.sin(_ang) * _dist);
    let _sy = _sb_oy;
    try { _sy = _sb_findSafeBuildY(_sb_lvl, _sx, _sz).y; } catch (_eSy) {}
    try {
      let _m = _sb_lvl.createEntity(_spec.id);
      if (!_m) continue;
      _m.setPosition(_sx + 0.5, _sy, _sz + 0.5);
      _m.addTag("sb_cap_defender");
      _m.addTag("sb_lane_enemy");
      _m.addTag("sb_lane_id_" + _sb_op.lane);
      if (typeof _m.setPersistenceRequired === "function") _m.setPersistenceRequired();
      _m.setCustomName(_Comp.literal(_spec.elite ? ("§4[Lv" + _tier + " 據點反擊精銳]") : ("§c[Lv" + _tier + " 據點反擊軍]")));
      _m.setCustomNameVisible(true);
      try {
        let _hpA = _m.getAttribute(_Attr.MAX_HEALTH);
        if (_hpA && !_spec.elite) {
          let _newHp = Math.round(_hpA.getBaseValue() * _hpMult);
          _hpA.setBaseValue(_newHp);
          _m.setHealth(_newHp);
        }
      } catch (_eHp) {}
      _m.spawn();
      _sb_equipDefaultMobWeapon(_m);
      try { _m.addEffect(new _MobEff(_MobEffs.FIRE_RESISTANCE, -1, 0, true, false)); } catch (_eFr) {}
      if (!_spec.elite && (_spec.id === "minecraft:zombie" || _spec.id === "minecraft:skeleton")) {
        try {
          if (_sf.progress >= 0.75 && _dayNum >= 18) {
            _m.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:netherite_helmet"));
            _m.setItemSlot(_EqSlot.CHEST, Item.of("minecraft:diamond_chestplate"));
            if (_spec.id === "minecraft:zombie") _m.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:diamond_sword"));
          } else if (_tier >= 3 || _sf.pastHalf || _dayNum >= 12) {
            _m.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:diamond_helmet"));
            if (_spec.id === "minecraft:zombie") _m.setItemSlot(_EqSlot.MAINHAND, Item.of("minecraft:iron_sword"));
          } else {
            _m.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:iron_helmet"));
          }
        } catch (_eH) {}
      }
      if (_sb_targets && _sb_targets.length > 0 && typeof _m.setTarget === "function") {
        let _tp = _sb_targets[_i % _sb_targets.length];
        if (_tp && typeof _tp.isAlive === "function" && _tp.isAlive()) _m.setTarget(_tp);
      }
      _spawned++;
    } catch (_eMob) {}
  }
  if (_spawned > 0) {
    _sb_srv.runCommandSilent("playsound minecraft:item.goat_horn.sound.2 hostile @a " + _sb_op.x + " " + _sb_oy + " " + _sb_op.z + " 1.4 0.9");
    for (let _ti = 0; _ti < (_sb_targets ? _sb_targets.length : 0); _ti++) {
      let _tp = _sb_targets[_ti];
      if (_tp && typeof _tp.tell === "function") {
        let _halfTag = _sf.pastHalf ? "・§4深區重裝" : "";
        _tp.tell("§c[據點反擊警報 " + _sb_op.code + " Lv" + _tier + _halfTag + "§c] §f佔領進度 §e" + Math.round(_sb_pct) + "%§f，敵方增援 " + _spawned + " 名守軍（強度 " + _sf.total.toFixed(2) + "×）包抄反擊中！");
      }
    }
  }
  return _spawned;
}

function _sb_completeOutpostCapture(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy, _sb_testPl) {
  _sb_op.owner = "friendly";
  _sb_p.putString("sb_wf_owner_" + _sb_op.idx, "friendly");
  _sb_p.putInt("sb_wf_cap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_stage_" + _sb_op.idx, 0);
  _sb_removeOutpostCapBossbar(_sb_srv, _sb_op.idx);

  _sb_lvl.getBlock(_sb_op.x, _sb_oy, _sb_op.z).set("minecraft:iron_block");
  _sb_lvl.getBlock(_sb_op.x, _sb_oy + 1, _sb_op.z).set("minecraft:emerald_block");
  let _towerTop = 7 + Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  for (let _px = -7; _px <= -6; _px++) {
    for (let _pz = -7; _pz <= -6; _pz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_op.x + _px, _sb_oy + _towerTop - 1, _sb_op.z + _pz, "minecraft:emerald_block", "minecraft:iron_block");
      _sb_safeSetBlock(_sb_lvl, _sb_op.x + _px, _sb_oy + _towerTop, _sb_op.z + _pz, "minecraft:sea_lantern", "minecraft:glowstone");
    }
  }

  let _gTypes = ["recruits:recruit_shieldman", "recruits:crossbowman", "recruits:recruit"];
  let _gNames = ["§a[據點駐守盾兵]", "§a[據點駐守弩兵]", "§a[據點駐守步兵]"];
  for (let _gi = 0; _gi < 3; _gi++) {
    _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _gTypes[_gi], _sb_op.x + (_gi - 1) * 2, _sb_oy, _sb_op.z + 2, true, _gNames[_gi], _sb_op.lane, _sb_p, null);
  }
  _sb_p.putInt("sb_wf_ecap_fp_" + _sb_op.idx, 0);

  let _ironCnt = Math.max(2, _sb_op.tier * 2);
  let _goldCnt = (_sb_op.tier >= 4) ? 1 : 0;
  let _medCnt = Math.min(3, Math.ceil(_sb_op.tier / 2));
  let _rewarded = 0;
  let _givePl = function (_pl) {
    if (!_pl) return;
    let _d2 = Math.pow(Number(_pl.x) - _sb_op.x, 2) + Math.pow(Number(_pl.z) - _sb_op.z, 2);
    if (_d2 > (28 * 28)) return;
    try {
      if (typeof _pl.give === "function") {
        _pl.give(Item.of("lightmanscurrency:coin_iron", _ironCnt));
        if (_goldCnt > 0) _pl.give(Item.of("lightmanscurrency:coin_gold", _goldCnt));
        _pl.give(Item.of("superbwarfare:medical_kit", _medCnt));
        _rewarded++;
      }
    } catch (_eGp) {}
  };
  let _pls = _sb_srv.players;
  if (_pls) {
    for (let _pi = 0; _pi < _pls.size(); _pi++) _givePl(_pls.get(_pi));
  }
  if (_sb_testPl) _givePl(_sb_testPl);
  if (_rewarded === 0) {
    try {
      let _IE = Java.loadClass("net.minecraft.world.entity.item.ItemEntity");
      _sb_lvl.addFreshEntity(new _IE(_sb_lvl, _sb_op.x + 0.5, _sb_oy + 1.8, _sb_op.z + 0.5, Item.of("lightmanscurrency:coin_iron", _ironCnt)));
    } catch (_eDrp) {}
  }

  let _all = _sb_buildWarfrontOutpostList(_sb_p);
  let _fCnt = 0;
  for (let _ai = 0; _ai < _all.length; _ai++) {
    if (_all[_ai].owner === "friendly") _fCnt++;
  }
  _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sb_op.x + " " + _sb_oy + " " + _sb_op.z + " 1.4 1.0");
  _sb_srv.runCommandSilent("title @a times 10 60 15");
  _sb_srv.runCommandSilent('title @a subtitle {"text":"我方已攻佔前哨「' + _sb_op.code + ' ' + _sb_op.name + '」（防線 ' + _fCnt + '/' + _all.length + '）","color":"green"}');
  _sb_srv.runCommandSilent('title @a title {"text":"★ 前哨攻佔成功！ ★","color":"gold","bold":true}');
  _sb_srv.tell("§a§l[戰地據點攻佔！] §f成功奪還「§e" + _sb_op.code + " " + _sb_op.name + "§f」（目前防線控制：§a" + _fCnt + " / " + _all.length + "§f），已派遣我方守軍並開始從此線推進出兵！");
  _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
}

function _sb_setOutpostEnemyCapBossbar(_sb_srv, _sb_op, _sb_pct, _sb_eCnt, _sb_fCnt, _sb_nearPls) {
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
    let _Comp = Java.loadClass("net.minecraft.network.chat.Component");
    let _Color = Java.loadClass("net.minecraft.world.BossEvent$BossBarColor");
    let _Overlay = Java.loadClass("net.minecraft.world.BossEvent$BossBarOverlay");
    let _rl = _RL.parse("starfall:outpost_cap_" + _sb_op.idx);
    let _pct = Math.max(0, Math.min(100, Math.round(_sb_pct)));
    let _txt = "§4§l[敵軍反攻佔領中 " + _sb_op.code + "] §f失守進度 §c" + _pct + "% §7| §c敵軍 " + _sb_eCnt + " §fvs §a我軍 " + _sb_fCnt;
    let _bar = _cbe.get(_rl);
    let _comp = _Comp.literal(_txt);
    if (!_bar) _bar = _cbe.create(_rl, _comp);
    else _bar.setName(_comp);
    _bar.setColor(_Color.RED);
    _bar.setOverlay(_Overlay.NOTCHED_10);
    _bar.setMax(100);
    _bar.setValue(_pct);
    _bar.setVisible(true);
    _bar.setPlayers(_sb_nearPls);
  } catch (_eScbE) {}
}

function _sb_enemyCaptureOutpost(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy) {
  _sb_op.owner = "enemy";
  _sb_p.putString("sb_wf_owner_" + _sb_op.idx, "enemy");
  _sb_p.putInt("sb_wf_ecap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_fp_" + _sb_op.idx, 0);
  _sb_p.putInt("sb_wf_cap_stage_" + _sb_op.idx, 0);
  _sb_removeOutpostCapBossbar(_sb_srv, _sb_op.idx);

  _sb_lvl.getBlock(_sb_op.x, _sb_oy, _sb_op.z).set("minecraft:crying_obsidian");
  _sb_lvl.getBlock(_sb_op.x, _sb_oy + 1, _sb_op.z).set("minecraft:redstone_block");
  let _towerTop = 7 + Math.max(1, Math.min(5, Number(_sb_op.tier || 1)));
  for (let _px = -7; _px <= -6; _px++) {
    for (let _pz = -7; _pz <= -6; _pz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_op.x + _px, _sb_oy + _towerTop - 1, _sb_op.z + _pz, "minecraft:redstone_block", "minecraft:iron_block");
      _sb_safeSetBlock(_sb_lvl, _sb_op.x + _px, _sb_oy + _towerTop, _sb_op.z + _pz, "minecraft:shroomlight", "minecraft:glowstone");
    }
  }

  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
  let _sf = _sb_getOutpostStrengthFactor(_sb_p, _sb_op, _dayNum);
  let _eTypes = (_sb_op.tier >= 3 || _sf.pastHalf)
    ? ["minecraft:vindicator", "minecraft:pillager", "minecraft:zombie"]
    : ["minecraft:zombie", "minecraft:skeleton", "minecraft:zombie"];
  let _defN = Math.min(5, 3 + Math.floor(Number(_sb_op.tier || 1) / 2));
  for (let _ei = 0; _ei < _defN; _ei++) {
    _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _eTypes[_ei % _eTypes.length], _sb_op.x + ((_ei % 3) - 1) * 2, _sb_oy, _sb_op.z - 2, false, "§c[敵軍佔領部隊]", _sb_op.lane, _sb_p, _sf);
  }

  _sb_srv.runCommandSilent("playsound minecraft:entity.wither.spawn hostile @a " + _sb_op.x + " " + _sb_oy + " " + _sb_op.z + " 1.4 0.85");
  _sb_srv.runCommandSilent("title @a times 10 70 15");
  _sb_srv.runCommandSilent('title @a subtitle {"text":"我方前哨「' + _sb_op.code + ' ' + _sb_op.name + '」已遭敵軍反攻佔領！","color":"red"}');
  _sb_srv.runCommandSilent('title @a title {"text":"⚠ 前哨淪陷警報！ ⚠","color":"dark_red","bold":true}');
  _sb_srv.tell("§4§l[據點失守！] §f我方據點「§c" + _sb_op.code + " " + _sb_op.name + "§f」遭敵軍反攻佔領！敵群正沿線進逼基地主堡！");
  _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
}

function _sb_tickOutpostCapture(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_testPl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;

  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  let _allPls = [];
  let _pls = _sb_srv.players;
  if (_pls) {
    for (let _pi = 0; _pi < _pls.size(); _pi++) {
      let _pl = _pls.get(_pi);
      if (_pl && _pl.isAlive() && !_pl.isSpectator() && String(_pl.level.dimension) === "minecraft:overworld") {
        _allPls.push(_pl);
      }
    }
  }
  if (_sb_testPl) _allPls.push(_sb_testPl);

  let _ArrayList = Java.loadClass("java.util.ArrayList");
  let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
  let _rates = [5.0, 4.0, 3.4, 2.9, 2.5];
  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);

  for (let _oi = 0; _oi < _ops.length; _oi++) {
    let _op = _ops[_oi];
    if (!_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
      _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      continue;
    }
    let _oy = _sb_p.getInt("sb_wf_y_" + _op.idx);

    if (_op.owner === "friendly") {
      let _eKey = "sb_wf_ecap_fp_" + _op.idx;
      let _eFp = _sb_p.getInt(_eKey);
      let _fIn = 0;
      let _barPlsF = new _ArrayList();
      for (let _pi = 0; _pi < _allPls.length; _pi++) {
        let _pl = _allPls[_pi];
        let _dx = Number(_pl.x) - (_op.x + 0.5);
        let _dz = Number(_pl.z) - (_op.z + 0.5);
        let _dy = Math.abs(Number(_pl.y) - _oy);
        let _d2 = _dx * _dx + _dz * _dz;
        if (_d2 <= (18 * 18) && _dy <= 14) _fIn++;
        if (_d2 <= (48 * 48) && _dy <= 24) {
          if (!_sb_testPl || (_pls && _pls.contains(_pl))) _barPlsF.add(_pl);
        }
      }
      let _boxF = new _AABB(_op.x - 18, _oy - 8, _op.z - 18, _op.x + 18, _oy + 14, _op.z + 18);
      let _entsF = _sb_lvl.getEntitiesWithin(_boxF);
      let _eIn = 0;
      for (let _ei = 0; _ei < _entsF.size(); _ei++) {
        let _e = _entsF.get(_ei);
        if (!_e || !_e.isAlive()) continue;
        let _tags = _e.tags;
        if (_tags && (_tags.contains("sb_lane_friendly") || _tags.contains("sb_base_guard") || _tags.contains("sb_hired_guard"))) {
          _fIn++;
        } else if ((_tags && (_tags.contains("sb_lane_enemy") || _tags.contains("sb_cap_defender"))) || (_sb_isHostileEnemy(_e) && !_sb_isFriendlyDefender(_e))) {
          _eIn++;
        }
      }

      if (_eIn >= 2 && _eIn > _fIn) {
        let _sf = _sb_getOutpostStrengthFactor(_sb_p, _op, _dayNum);
        let _deltaE = Math.max(12, Math.min(95, Math.round((16 + (_eIn - _fIn) * 7) * (_sf.pastHalf ? 1.60 : 1.0) * Math.min(2.0, _sf.dayMult))));
        _eFp = Math.min(1000, _eFp + _deltaE);
        _sb_p.putInt(_eKey, _eFp);
        let _epct = Math.floor(_eFp / 10);
        if (_eFp >= 1000) {
          _sb_enemyCaptureOutpost(_sb_srv, _sb_lvl, _sb_p, _op, _oy);
          continue;
        }
        if (_barPlsF.size() > 0) {
          _sb_setOutpostEnemyCapBossbar(_sb_srv, _op, _epct, _eIn, _fIn, _barPlsF);
        }
        for (let _ki = 0; _ki < 8; _ki++) {
          let _ka = (_ki / 8) * Math.PI * 2;
          let _px = (_op.x + 0.5 + Math.cos(_ka) * 18).toFixed(2);
          let _pz = (_op.z + 0.5 + Math.sin(_ka) * 18).toFixed(2);
          _sb_srv.runCommandSilent("particle minecraft:witch " + _px + " " + (_oy + 1.3) + " " + _pz + " 0.1 0.2 0.1 0.01 1");
        }
        let _eAlertK = "sb_wf_ecap_alert_" + _op.idx;
        if (_sb_tick - _sb_p.getInt(_eAlertK) >= 300) {
          _sb_p.putInt(_eAlertK, _sb_tick);
          _sb_srv.tell("§c[前哨淪陷警報] §f敵軍正在反攻「§e" + _op.code + " " + _op.name + "§f」（進度 §c" + _epct + "%§f・敵 " + _eIn + " vs 我 " + _fIn + "），請儘速回防！");
        }
      } else if (_eFp > 0) {
        _eFp = Math.max(0, _eFp - 55);
        _sb_p.putInt(_eKey, _eFp);
        if (_eFp === 0) {
          _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
        } else if (_barPlsF.size() > 0) {
          _sb_setOutpostEnemyCapBossbar(_sb_srv, _op, Math.floor(_eFp / 10), _eIn, _fIn, _barPlsF);
        } else {
          _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
        }
      } else {
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      }
      continue;
    }

    let _inZone = [];
    let _barPls = new _ArrayList();
    let _show0 = false;

    for (let _pi = 0; _pi < _allPls.length; _pi++) {
      let _pl = _allPls[_pi];
      let _dx = Number(_pl.x) - (_op.x + 0.5);
      let _dz = Number(_pl.z) - (_op.z + 0.5);
      let _dy = Math.abs(Number(_pl.y) - _oy);
      let _d2 = _dx * _dx + _dz * _dz;
      if (_d2 <= (18 * 18) && _dy <= 14) _inZone.push(_pl);
      if (_d2 <= (30 * 30) && _dy <= 20) {
        if (typeof _pl.getUUID === "function" && !_sb_testPl) {
          _barPls.add(_pl);
        } else if (!_sb_testPl) {
          _barPls.add(_pl);
        } else if (_pls && _pls.contains(_pl)) {
          _barPls.add(_pl);
        }
        if (_d2 <= (22 * 22)) _show0 = true;
      }
    }

    let _fpKey = "sb_wf_cap_fp_" + _op.idx;
    let _stKey = "sb_wf_cap_stage_" + _op.idx;
    let _atkKey = "sb_wf_cap_last_atk_" + _op.idx;
    let _progFp = _sb_p.getInt(_fpKey);
    let _stage = _sb_p.getInt(_stKey);

    if (_inZone.length > 0) {
      let _box = new _AABB(_op.x - 18, _oy - 8, _op.z - 18, _op.x + 18, _oy + 14, _op.z + 18);
      let _ents = _sb_lvl.getEntitiesWithin(_box);
      let _hostiles = 0;
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (_e && _e.isAlive() && _e.tags && (_e.tags.contains("sb_cap_defender") || _e.tags.contains("sb_lane_enemy"))) {
          _hostiles++;
        }
      }
      let _contested = (_hostiles >= 6);
      let _tierIdx = Math.max(0, Math.min(4, _op.tier - 1));
      let _teamMult = Math.min(2.0, 1.0 + (_inZone.length - 1) * 0.35);
      let _deltaFp = Math.max(5, Math.round(_rates[_tierIdx] * 10 * _teamMult * (_contested ? 0.40 : 1.0)));
      _progFp = Math.min(1000, _progFp + _deltaFp);
      _sb_p.putInt(_fpKey, _progFp);

      let _pct = Math.floor(_progFp / 10);
      let _wantStage = (_pct >= 80) ? 3 : (_pct >= 50 ? 2 : (_pct >= 20 ? 1 : 0));
      let _lastAtk = _sb_p.getInt(_atkKey);
      let _periodic = (_pct >= 10 && (_sb_tick - _lastAtk) >= 280);
      if (_wantStage > _stage || _periodic) {
        if (_wantStage > _stage) _stage = _wantStage;
        _sb_p.putInt(_stKey, _stage);
        _sb_p.putInt(_atkKey, _sb_tick);
        _sb_spawnOutpostCounterattack(_sb_srv, _sb_lvl, _sb_p, _op, _oy, _pct, _stage, _inZone);
      }

      if (_progFp >= 1000) {
        _sb_completeOutpostCapture(_sb_srv, _sb_lvl, _sb_p, _op, _oy, _sb_testPl);
        continue;
      }

      if (_barPls.size() > 0) {
        _sb_setOutpostCapBossbar(_sb_srv, _op, _pct, _inZone.length, _barPls, _contested);
      }
      let _pName = (_pct >= 50) ? "minecraft:soul_fire_flame" : "minecraft:flame";
      for (let _ki = 0; _ki < 16; _ki++) {
        let _ka = (_ki / 16) * Math.PI * 2;
        let _px = (_op.x + 0.5 + Math.cos(_ka) * 18).toFixed(2);
        let _pz = (_op.z + 0.5 + Math.sin(_ka) * 18).toFixed(2);
        _sb_srv.runCommandSilent("particle " + _pName + " " + _px + " " + (_oy + 1.3) + " " + _pz + " 0.1 0.2 0.1 0.01 1");
      }
    } else if (_progFp > 0) {
      _progFp = Math.max(0, _progFp - 40);
      _sb_p.putInt(_fpKey, _progFp);
      if (_progFp === 0) {
        _sb_p.putInt(_stKey, 0);
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      } else if (_barPls.size() > 0) {
        _sb_setOutpostCapBossbar(_sb_srv, _op, Math.floor(_progFp / 10), 0, _barPls, false);
      } else {
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      }
    } else {
      if (_show0 && _barPls.size() > 0) {
        _sb_setOutpostCapBossbar(_sb_srv, _op, 0, 0, _barPls, false);
      } else {
        _sb_removeOutpostCapBossbar(_sb_srv, _op.idx);
      }
    }
  }
}

function _sb_tickWarfrontLane(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_tod, _sb_testPl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;

  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  let _pls = _sb_srv.players;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _rz = _sb_p.getInt("sb_citadel_z");

  let _activeOps = [];
  for (let _oi = 0; _oi < _ops.length; _oi++) {
    let _op = _ops[_oi];
    let _near = (Math.hypot(_op.x - _cx, _op.z - _cz) <= 265.0);
    if (!_near && _pls) {
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _d2 = Math.pow(Number(_pl.x) - _op.x, 2) + Math.pow(Number(_pl.z) - _op.z, 2);
        if (_d2 <= (265 * 265)) { _near = true; break; }
      }
    }
    if (!_near && _sb_testPl) {
      let _td2 = Math.pow(Number(_sb_testPl.x) - _op.x, 2) + Math.pow(Number(_sb_testPl.z) - _op.z, 2);
      if (_td2 <= (265 * 265)) _near = true;
    }
    if (!_near) continue;

    if (!_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
      _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _op);
      _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
    }
    let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : _sb_findSurfaceY(_sb_lvl, _op.x, _op.z);

    // Self-heal indestructible outpost cores (cannot capture by mining or explosions)
    let _wantBase = (_op.owner === "friendly") ? "minecraft:iron_block" : "minecraft:crying_obsidian";
    let _wantTop = (_op.owner === "friendly") ? "minecraft:emerald_block" : "minecraft:redstone_block";
    if (_sb_isAirId(String(_sb_lvl.getBlock(_op.x, _oy, _op.z).id))) {
      _sb_lvl.getBlock(_op.x, _oy, _op.z).set(_wantBase);
    }
    if (String(_sb_lvl.getBlock(_op.x, _oy + 1, _op.z).id) !== _wantTop) {
      _sb_lvl.getBlock(_op.x, _oy + 1, _op.z).set(_wantTop);
    }
    _activeOps.push({ op: _op, oy: _oy });
  }
  if (_activeOps.length === 0) return;

  let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
  let _laneF = [];
  let _laneE = [];
  let _seen = {};
  for (let _ai = 0; _ai < _activeOps.length; _ai++) {
    let _ao = _activeOps[_ai];
    let _box = new _AABB(_ao.op.x - 160, _ao.oy - 24, _ao.op.z - 160, _ao.op.x + 160, _ao.oy + 40, _ao.op.z + 160);
    let _ents = _sb_lvl.getEntitiesWithin(_box);
    for (let _ei = 0; _ei < _ents.size(); _ei++) {
      let _e = _ents.get(_ei);
      if (!_e || !_e.isAlive() || !_e.tags) continue;
      let _u = String(_e.uuid);
      if (_seen[_u]) continue;
      _seen[_u] = true;
      if (_e.tags.contains("sb_lane_friendly")) _laneF.push(_e);
      else if (_e.tags.contains("sb_lane_enemy")) _laneE.push(_e);
    }
  }

  let _wfScale = _sb_getPlayerMobScale(_sb_srv, _sb_p);
  let _dayNum = Math.max(1, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1);
  let _troopLv = _sb_getTroopLevel(_sb_p);
  let _friendlyLaneCap = [28, 42, 58, 76, 96][_troopLv - 1];
  let _friendlyPerOutpost = [2, 3, 4, 5, 6][_troopLv - 1];
  let _enemyLaneCap = Math.min(110, Math.round(48 * _wfScale.capMult * (1.0 + Math.min(0.60, (_dayNum - 1) * 0.025))));
  let _enemyPerWave = Math.min(10, 5 + Math.floor(_wfScale.players / 2));
  let _lastWave = _sb_p.contains("sb_wf_last_wave_tick") ? _sb_p.getInt("sb_wf_last_wave_tick") : 0;
  let _isDay = (_sb_tod < 12000);
  let _fTypes = (_troopLv >= 2)
    ? ["recruits:recruit_shieldman", "recruits:crossbowman", "recruits:recruit", "recruits:bowman"]
    : ["recruits:recruit", "recruits:bowman"];
  let _fGolemCnt = 0;
  for (let _fiG = 0; _fiG < _laneF.length; _fiG++) {
    if (String(_laneF[_fiG].type || "") === "minecraft:iron_golem") _fGolemCnt++;
  }

  if (_lastWave === 0 || (_sb_tick - _lastWave) >= 360) {
    _sb_p.putInt("sb_wf_last_wave_tick", _sb_tick);
    for (let _ai = 0; _ai < _activeOps.length; _ai++) {
      let _ao = _activeOps[_ai];
      if (_ao.op.owner === "friendly") {
        let _fWant = _isDay ? _friendlyPerOutpost : Math.max(1, Math.floor(_friendlyPerOutpost / 2));
        for (let _wiF = 0; _wiF < _fWant && _laneF.length < _friendlyLaneCap; _wiF++) {
          let _ft = _fTypes[_wiF % _fTypes.length];
          let _u = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _ft, _ao.op.x + 2 + (_wiF % 3), _ao.oy, _ao.op.z + 2 + Math.floor(_wiF / 3), true, "§a[戰線Lv" + _troopLv + "精兵 " + _ao.op.code + "]", _ao.op.lane, _sb_p, null);
          if (_u) _laneF.push(_u);
        }
        if (_troopLv >= 4 && _isDay && _fGolemCnt < 2 && _laneF.length < _friendlyLaneCap) {
          let _fg = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, "minecraft:iron_golem", _ao.op.x + 4, _ao.oy, _ao.op.z + 4, true, "§6[重裝推線機兵 " + _ao.op.code + "]", _ao.op.lane, _sb_p, null);
          if (_fg) { _laneF.push(_fg); _fGolemCnt++; }
        }
      } else {
        let _sf = _sb_getOutpostStrengthFactor(_sb_p, _ao.op, _dayNum);
        let _eWant = Math.min(8, Math.max(2, Math.round(_enemyPerWave * Math.min(2.0, _sf.distMult) * Math.min(1.5, _sf.dayMult))));
        let _ePool = (_ao.op.tier >= 3 || _sf.pastHalf || _dayNum >= 12)
          ? [
              { t: "minecraft:vindicator", dx: -3, dz: -3, name: "§c[敵營突擊]" },
              { t: "minecraft:pillager", dx: -4, dz: -2, name: "§c[敵營火力]" },
              { t: "minecraft:skeleton", dx: -2, dz: -4, name: "§c[敵營狙擊]" },
              { t: "minecraft:zombie", dx: -3, dz: -1, name: "§c[敵營重甲]" }
            ]
          : [
              { t: "minecraft:zombie", dx: -3, dz: -3, name: "§c[敵營先鋒]" },
              { t: "minecraft:skeleton", dx: -4, dz: -2, name: "§c[敵營弓手]" },
              { t: "minecraft:zombie", dx: -2, dz: -4, name: "§c[敵營強襲]" }
            ];
        for (let _wi = 0; _wi < _eWant && _laneE.length < _enemyLaneCap; _wi++) {
          let _ep = _ePool[_wi % _ePool.length];
          let _em = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _ep.t, _ao.op.x + _ep.dx, _ao.oy, _ao.op.z + _ep.dz, false, _ep.name, _ao.op.lane, _sb_p, _sf);
          if (_em) _laneE.push(_em);
        }
      }
    }
  }

  let _laneTargetF = {};
  let _laneTargetE = {};
  let _lanes = ["center", "east", "south", "north", "west"];
  for (let _li = 0; _li < _lanes.length; _li++) {
    let _ln = _lanes[_li];
    let _tF = { x: _rx, z: _rz };
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      if (_ops[_oi].lane === _ln && _ops[_oi].owner === "enemy") { _tF = _ops[_oi]; break; }
    }
    let _tE = { x: _cx, z: _cz };
    let _bestFDist2 = 1e18;
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      if (_ops[_oi].lane !== _ln || _ops[_oi].owner !== "friendly") continue;
      let _fd2 = Math.pow(_ops[_oi].x - _tF.x, 2) + Math.pow(_ops[_oi].z - _tF.z, 2);
      if (_fd2 < _bestFDist2) { _bestFDist2 = _fd2; _tE = _ops[_oi]; }
    }
    _laneTargetF[_ln] = _tF;
    _laneTargetE[_ln] = _tE;
  }

  let _getUnitLane = function (_ent) {
    for (let _li = 0; _li < _lanes.length; _li++) {
      if (_ent.tags && _ent.tags.contains("sb_lane_id_" + _lanes[_li])) return _lanes[_li];
    }
    return "center";
  };

  for (let _fi = 0; _fi < _laneF.length; _fi++) {
    let _fe = _laneF[_fi];
    try {
      let _tgt = (typeof _fe.getTarget === "function") ? _fe.getTarget() : null;
      if (!_tgt || !_tgt.isAlive()) {
        let _bestE = null;
        let _bestD2 = 44 * 44;
        for (let _ej = 0; _ej < _laneE.length; _ej++) {
          let _candE = _laneE[_ej];
          if (!_candE || !_candE.isAlive()) continue;
          let _ed2 = Math.pow(Number(_candE.x) - Number(_fe.x), 2) + Math.pow(Number(_candE.z) - Number(_fe.z), 2);
          if (_ed2 < _bestD2) { _bestD2 = _ed2; _bestE = _candE; }
        }
        if (_bestE) {
          if (typeof _fe.setTarget === "function") _fe.setTarget(_bestE);
          _fe.getNavigation().moveTo(_bestE, 1.15);
        } else {
          let _tPos = _laneTargetF[_getUnitLane(_fe)] || { x: _rx, z: _rz };
          let _dx = (_tPos.x + 0.5) - Number(_fe.x);
          let _dz = (_tPos.z + 0.5) - Number(_fe.z);
          let _dist = Math.hypot(_dx, _dz);
          let _step = Math.min(24.0, _dist);
          if (_dist > 2.0) {
            _fe.getNavigation().moveTo(Number(_fe.x) + (_dx / _dist) * _step, Number(_fe.y), Number(_fe.z) + (_dz / _dist) * _step, 1.15);
          }
        }
      }
    } catch (_eMf) {}
  }
  for (let _ei = 0; _ei < _laneE.length; _ei++) {
    let _ee = _laneE[_ei];
    try {
      let _tgt = (typeof _ee.getTarget === "function") ? _ee.getTarget() : null;
      if (!_tgt || !_tgt.isAlive()) {
        let _bestF = null;
        let _bestD2 = 44 * 44;
        for (let _fj = 0; _fj < _laneF.length; _fj++) {
          let _candF = _laneF[_fj];
          if (!_candF || !_candF.isAlive()) continue;
          let _fd2 = Math.pow(Number(_candF.x) - Number(_ee.x), 2) + Math.pow(Number(_candF.z) - Number(_ee.z), 2);
          if (_fd2 < _bestD2) { _bestD2 = _fd2; _bestF = _candF; }
        }
        if (_bestF) {
          if (typeof _ee.setTarget === "function") _ee.setTarget(_bestF);
          _ee.getNavigation().moveTo(_bestF, 1.10);
        } else {
          let _tPos = _laneTargetE[_getUnitLane(_ee)] || { x: _cx, z: _cz };
          let _dx = (_tPos.x + 0.5) - Number(_ee.x);
          let _dz = (_tPos.z + 0.5) - Number(_ee.z);
          let _dist = Math.hypot(_dx, _dz);
          let _step = Math.min(24.0, _dist);
          if (_dist > 2.0) {
            _ee.getNavigation().moveTo(Number(_ee.x) + (_dx / _dist) * _step, Number(_ee.y), Number(_ee.z) + (_dz / _dist) * _step, 1.10);
          }
        }
      }
    } catch (_eMe) {}
  }
}

function _sb_syncWorldWaypoints(_sb_srv, _sb_p, _sb_targetPl) {
  try {
    if (!_sb_srv || !_sb_p) return;
    let _cx = _sb_p.getInt("sb_core_x");
    let _cy = _sb_p.getInt("sb_core_y");
    let _cz = _sb_p.getInt("sb_core_z");
    let _wps = [
      {
        origin: "base",
        id: "starfall_base_core",
        x: _cx,
        y: _cy,
        z: _cz,
        name: "星殞堡壘核心 (基地)",
        symbol: "家",
        color: "AQUA",
        vis: "GLOBAL",
        active: true
      },
      {
        origin: "citadel",
        id: "enemy_citadel",
        x: _sb_p.getInt("sb_citadel_x"),
        y: _sb_p.getInt("sb_citadel_y"),
        z: _sb_p.getInt("sb_citadel_z"),
        name: "敵方異變主堡 (AA警戒240m)",
        symbol: "敵",
        color: "RED",
        vis: "GLOBAL",
        active: Boolean(_sb_p.getBoolean("sb_citadel_alive"))
      }
    ];
    for (let _i = 0; _i < _SB_WORLD_FEATURES.length; _i++) {
      let _f = _SB_WORLD_FEATURES[_i];
      let _fOff = _sb_getFeatureOffset(_sb_p, _f);
      let _wy = _sb_p.contains("sb_wfy_" + _f.id) ? _sb_p.getInt("sb_wfy_" + _f.id) : _cy;
      if (_f.kind.indexOf("ore_") === 0) {
        let _rigLv = Math.max(0, _sb_p.getInt("sb_rig_lv_" + _f.id));
        _wps.push({
          origin: _f.kind,
          id: _f.id,
          x: _cx + _fOff.x,
          y: _wy,
          z: _cz + _fOff.z,
          name: "⛏ " + _f.name + " [Lv" + _rigLv + "]",
          symbol: _f.symbol,
          color: _f.color,
          vis: "GLOBAL",
          active: (_rigLv >= 1)
        });
      } else {
        let _cleared = (_f.kind === "pois") && Boolean(_sb_p.getBoolean("sb_poi_cleared_" + _f.id));
        _wps.push({
          origin: _f.kind,
          id: _f.id,
          x: _cx + _fOff.x,
          y: _wy,
          z: _cz + _fOff.z,
          name: _cleared ? _f.clearedName : _f.name,
          symbol: _cleared ? "✓" : _f.symbol,
          color: _cleared ? "GRAY" : _f.color,
          vis: _cleared ? "WORLD_MAP_LOCAL" : _f.vis,
          active: true
        });
      }
    }
    let _allNodes = _sb_getAllOreNodes(_sb_p);
    for (let _ni = 0; _ni < _allNodes.length; _ni++) {
      let _nd = _allNodes[_ni];
      if (_nd.tier !== "inner") continue;
      let _inRigLv = Math.max(0, _sb_p.getInt("sb_rig_lv_" + _nd.id));
      _wps.push({
        origin: "ore_inner",
        id: _nd.id,
        x: _nd.x,
        y: _nd.defaultY !== null && _nd.defaultY !== undefined ? _nd.defaultY : _cy,
        z: _nd.z,
        name: "⛏ " + _nd.name + " [Lv" + _inRigLv + "]",
        symbol: "礦",
        color: "GREEN",
        vis: "GLOBAL",
        active: (_inRigLv >= 1)
      });
    }
    let _wfOps = _sb_buildWarfrontOutpostList(_sb_p);
    for (let _wi = 0; _wi < _wfOps.length; _wi++) {
      let _wo = _wfOps[_wi];
      let _wy = _sb_p.contains("sb_wf_y_" + _wo.idx) ? _sb_p.getInt("sb_wf_y_" + _wo.idx) : _cy;
      let _isF = (_wo.owner === "friendly");
      _wps.push({
        origin: "warfront",
        id: _wo.id,
        x: _wo.x,
        y: _wy,
        z: _wo.z,
        name: (_isF ? "我方前哨 " : "敵方據點 ") + _wo.code + " " + _wo.name,
        symbol: _isF ? "友" : "營",
        color: _isF ? "GREEN" : "RED",
        vis: _isF ? "GLOBAL" : "WORLD_MAP_LOCAL",
        active: true
      });
    }
    let _payload = { waypoints: _wps };
    if (_sb_targetPl) {
      _sb_targetPl.sendData("sb_world_waypoints", _payload);
    } else {
      _sb_srv.sendData("sb_world_waypoints", _payload);
    }
  } catch (_sb_wwErr) {}
}

function _sb_syncCitadelWaypoint(_sb_srv, _sb_p, _sb_targetPl) {
  try {
    if (!_sb_srv || !_sb_p) return;
    let _sb_payload = {
      x: _sb_p.getInt("sb_citadel_x"),
      y: _sb_p.getInt("sb_citadel_y"),
      z: _sb_p.getInt("sb_citadel_z"),
      alive: _sb_p.getBoolean("sb_citadel_alive")
    };
    if (_sb_targetPl) {
      _sb_targetPl.sendData("sb_citadel_waypoint", _sb_payload);
    } else {
      _sb_srv.sendData("sb_citadel_waypoint", _sb_payload);
    }
    _sb_syncWorldWaypoints(_sb_srv, _sb_p, _sb_targetPl);
  } catch (_sb_wpErr) {}
}

function _sb_spawnApexBoss(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_day120_boss_spawned")) return;
  _sb_p.putBoolean("sb_day120_boss_spawned", true);
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_bx = _sb_cx + 28;
  let _sb_bz = _sb_cz + 28;
  let _sb_by = _sb_findSurfaceY(_sb_lvl, _sb_bx, _sb_bz);
  let _sb_cfg = _sb_getDiffConfig(_sb_p.getString("sb_difficulty"));
  let _sb_bossHp = _sb_cfg.bossHp;

  let _sb_boss = _sb_lvl.createEntity("mutantmonsters:mutant_zombie");
  if (_sb_boss) {
    _sb_boss.setPosition(_sb_bx + 0.5, _sb_by, _sb_bz + 0.5);
    if (typeof _sb_boss.setPersistenceRequired === "function") _sb_boss.setPersistenceRequired();
    _sb_boss.addTag("sb_apex_boss");
    _sb_boss.setCustomName(Component.literal("§4§l[星殞主宰] 異變母巢領主"));
    _sb_boss.setCustomNameVisible(true);
    let _sb_attrClass = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
    let _sb_hpInst = _sb_boss.getAttribute(_sb_attrClass.MAX_HEALTH);
    if (_sb_hpInst) _sb_hpInst.setBaseValue(_sb_bossHp);
    _sb_boss.setHealth(_sb_bossHp);
    _sb_boss.spawn();
    _sb_srv.runCommandSilent("effect give @e[tag=sb_apex_boss] minecraft:glowing 3600 0 true");
    _sb_srv.runCommandSilent("effect give @e[tag=sb_apex_boss] minecraft:strength 3600 1 true");
  }
  _sb_srv.tell("§4[最終警報] Day 120：敵方異變主堡尚未夷平，超強主宰 BOSS 已降臨戰場！（HP=" + _sb_bossHp + " | 座標 " + _sb_bx + ", " + _sb_by + ", " + _sb_bz + "）");
}

function _sb_triggerVictory(_sb_srv, _sb_p, _sb_reason) {
  if (_sb_p.getBoolean("sb_victory") && !_sb_p.getBoolean("sb_citadel_alive")) return;
  let _sb_rx = _sb_p.getInt("sb_citadel_x");
  let _sb_rz = _sb_p.getInt("sb_citadel_z");

  _sb_p.putBoolean("sb_citadel_alive", false);
  _sb_p.putBoolean("sb_nuke_active", false);
  _sb_p.putInt("sb_nuke_countdown_sec", -1);
  _sb_p.putBoolean("sb_victory", true);

  try {
    let _ow = _sb_srv.overworld();
    let _ry = _sb_p.getInt("sb_citadel_y");
    if (_ow) {
      let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
      let _cBox = new _AABB(_sb_rx - 160, _ry - 64, _sb_rz - 160, _sb_rx + 160, _ry + 96, _sb_rz + 160);
      let _cEnts = _ow.getEntitiesWithin(_cBox);
      for (let _ci = 0; _ci < _cEnts.size(); _ci++) {
        let _ce = _cEnts.get(_ci);
        if (_ce && _ce.tags && (_ce.tags.contains("sb_citadel_guard") || _ce.tags.contains("sb_citadel_boss") || _ce.tags.contains("sb_citadel_aa") || _ce.tags.contains("sb_apex_boss"))) {
          _ce.discard();
        }
      }
    }
  } catch (_eDiscCit) {}
  _sb_srv.runCommandSilent("kill @e[tag=sb_apex_boss]");
  _sb_srv.runCommandSilent("kill @e[tag=sb_citadel_boss]");
  _sb_srv.runCommandSilent("kill @e[tag=sb_citadel_guard]");
  _sb_srv.runCommandSilent("kill @e[tag=sb_citadel_aa]");
  _sb_removeCitadelBossbar(_sb_srv);
  let _sb_players = _sb_srv.players;
  for (let _sb_i = 0; _sb_i < _sb_players.size(); _sb_i++) {
    _sb_players.get(_sb_i).give("10x lightmanscurrency:coin_gold");
  }

  if (_sb_reason === "direct_assault") {
    _sb_srv.tell("§6§l[星殞強襲勝利] 突擊小隊正面瓦解並摧毀敵方異變主堡核心信標 (" + _sb_rx + ", " + _sb_rz + ")！主宰威脅已清除，全體獲得 10x 金幣通關獎勵！");
  } else if (_sb_reason === "missile_impact") {
    _sb_srv.tell("§6§l[星殞核平勝利] 實彈核導彈成功擊毀敵方異變主堡核心 (" + _sb_rx + ", " + _sb_rz + ")！主宰威脅已清除，全體獲得 10x 金幣通關獎勵！");
  } else {
    _sb_srv.tell("§6§l[星殞終局勝利] 戰略核彈精準命中敵方異變主堡 (" + _sb_rx + ", " + _sb_rz + ")！主宰威脅已清除，獲得 10x 金幣通關獎勵！");
  }
  _sb_srv.runCommandSilent("title @a title {\"text\":\"星殞堡壘 通關勝利！\",\"color\":\"gold\",\"bold\":true}");
  _sb_syncCitadelWaypoint(_sb_srv, _sb_p, null);
}

function _sb_completeCitadelVictory(_sb_srv, _sb_lvl, _sb_p, _sb_mode) {
  let _sb_rx = _sb_p.getInt("sb_citadel_x");
  let _sb_ry = _sb_p.getInt("sb_citadel_y");
  let _sb_rz = _sb_p.getInt("sb_citadel_z");

  try {
    _sb_lvl.explode(null, _sb_rx + 0.5, _sb_ry + 1.0, _sb_rz + 0.5, 8.0, false, "none");
  } catch (_sb_expErr) {}

  for (let _sb_dx = -2; _sb_dx <= 2; _sb_dx++) {
    for (let _sb_dz = -2; _sb_dz <= 2; _sb_dz++) {
      _sb_lvl.getBlock(_sb_rx + _sb_dx, _sb_ry - 1, _sb_rz + _sb_dz).set("minecraft:crying_obsidian");
      for (let _sb_dy = 0; _sb_dy <= 3; _sb_dy++) {
        _sb_lvl.getBlock(_sb_rx + _sb_dx, _sb_ry + _sb_dy, _sb_rz + _sb_dz).set("minecraft:air");
      }
    }
  }

  _sb_triggerVictory(_sb_srv, _sb_p, _sb_mode);
}

function _sb_detonateCitadel(_sb_srv, _sb_lvl, _sb_p) {
  _sb_completeCitadelVictory(_sb_srv, _sb_lvl, _sb_p, "nuke");
}

function _sb_getCitadelDiffMult(_sb_p) {
  let _d = String((_sb_p ? _sb_p.getString("sb_difficulty") : "standard") || "standard").toLowerCase();
  return ({ relaxed: 0.75, standard: 1.0, nightmare: 1.35, apocalypse: 1.75 })[_d] || 1.0;
}

function _sb_removeCitadelBossbar(_sb_srv) {
  if (!_sb_srv) return;
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
    let _bar = _cbe.get(_RL.parse("starfall:citadel_assault"));
    if (_bar) {
      _bar.removeAllPlayers();
      _cbe.remove(_bar);
    }
  } catch (_eRcb) {}
}

function _sb_spawnCitadelMob(_sb_srv, _sb_lvl, _sb_typeId, _sb_x, _sb_y, _sb_z, _sb_hp, _sb_armor, _sb_atkDmg, _sb_name, _sb_tags, _sb_diffMult) {
  try {
    let _m = _sb_lvl.createEntity(_sb_typeId);
    if (!_m) return null;
    _m.setPosition(_sb_x + 0.5, _sb_y, _sb_z + 0.5);
    if (typeof _m.setPersistenceRequired === "function") _m.setPersistenceRequired();
    _m.addTag("sb_citadel_guard");
    if (_sb_tags) {
      for (let _ti = 0; _ti < _sb_tags.length; _ti++) _m.addTag(_sb_tags[_ti]);
    }
    if (_sb_name) {
      let _Comp = Java.loadClass("net.minecraft.network.chat.Component");
      _m.setCustomName(_Comp.literal(_sb_name));
      _m.setCustomNameVisible(true);
    }
    let _Attrs = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
    let _scaledHp = Math.min(1024, Math.max(20, Math.round(_sb_hp * _sb_diffMult)));
    let _hpAttr = _m.getAttribute(_Attrs.MAX_HEALTH);
    if (_hpAttr) _hpAttr.setBaseValue(_scaledHp);
    _m.setHealth(_scaledHp);
    if (_sb_armor > 0) {
      let _armAttr = _m.getAttribute(_Attrs.ARMOR);
      if (_armAttr) _armAttr.setBaseValue(_sb_armor);
    }
    if (_sb_atkDmg > 0) {
      let _atkAttr = _m.getAttribute(_Attrs.ATTACK_DAMAGE);
      if (_atkAttr) _atkAttr.setBaseValue(Math.round(_sb_atkDmg * _sb_diffMult * 10) / 10);
    }
    let _frAttr = _m.getAttribute(_Attrs.FOLLOW_RANGE);
    if (_frAttr) _frAttr.setBaseValue(64.0);
    _m.spawn();
    try {
      let _MobEff = Java.loadClass("net.minecraft.world.effect.MobEffectInstance");
      let _MobEffs = Java.loadClass("net.minecraft.world.effect.MobEffects");
      _m.addEffect(new _MobEff(_MobEffs.FIRE_RESISTANCE, -1, 0, true, false));
    } catch (_eFr) {}
    return _m;
  } catch (_eSpC) {
    return null;
  }
}

function _sb_spawnCitadelGarrison(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p || _sb_p.getBoolean("sb_citadel_garrison_spawned")) return 0;
  _sb_p.putBoolean("sb_citadel_garrison_spawned", true);
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");
  let _mult = _sb_getCitadelDiffMult(_sb_p);
  let _sc = _sb_getPlayerMobScale(_sb_srv, _sb_p);
  let _cnt = 0;

  let _roster = [
    // 14 Outer Perimeter & Rampart Special Infected
    { t: "undead_revamp2:theheavy", dx: 0, dy: 0, dz: -29, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: 0, dy: 0, dz: 29, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: -29, dy: 0, dz: 0, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: 29, dy: 0, dz: 0, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:thespitter", dx: -16, dy: 4, dz: -25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: 16, dy: 4, dz: -25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: -16, dy: 4, dz: 25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: 16, dy: 4, dz: 25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thehunter", dx: -14, dy: 0, dz: -29, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:thehunter", dx: 14, dy: 0, dz: 29, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:thehunter", dx: 29, dy: 0, dz: -14, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:bomber", dx: -10, dy: 0, dz: 29, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
    { t: "undead_revamp2:bomber", dx: 10, dy: 0, dz: -29, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
    { t: "undead_revamp2:bomber", dx: -29, dy: 0, dz: 14, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
    // 14 Mid-Ring Sector Special Infected
    { t: "undead_revamp2:thebeartamer", dx: -15, dy: 0, dz: -14, hp: 200, arm: 10, atk: 14, name: "§5[營區悍衛] 馴獸重屍" },
    { t: "undead_revamp2:thebeartamer", dx: 15, dy: 0, dz: 14, hp: 200, arm: 10, atk: 14, name: "§5[營區悍衛] 馴獸重屍" },
    { t: "undead_revamp2:thebeartamer", dx: 0, dy: 0, dz: -18, hp: 200, arm: 10, atk: 14, name: "§5[營區悍衛] 馴獸重屍" },
    { t: "undead_revamp2:theimmortal", dx: -20, dy: 0, dz: -5, hp: 180, arm: 12, atk: 13, name: "§5[不朽衛兵] 不朽腐屍" },
    { t: "undead_revamp2:theimmortal", dx: 20, dy: 0, dz: 5, hp: 180, arm: 12, atk: 13, name: "§5[不朽衛兵] 不朽腐屍" },
    { t: "undead_revamp2:theimmortal", dx: 5, dy: 0, dz: 20, hp: 180, arm: 12, atk: 13, name: "§5[不朽衛兵] 不朽腐屍" },
    { t: "undead_revamp2:thehorrors", dx: -14, dy: 0, dz: 14, hp: 180, arm: 8, atk: 14, name: "§d[砲陣精銳] 極懼異體" },
    { t: "undead_revamp2:thehorrors", dx: 14, dy: 0, dz: -14, hp: 180, arm: 8, atk: 14, name: "§d[砲陣精銳] 極懼異體" },
    { t: "undead_revamp2:thehorrors", dx: 0, dy: 0, dz: 18, hp: 180, arm: 8, atk: 14, name: "§d[砲陣精銳] 極懼異體" },
    { t: "undead_revamp2:bigsucker", dx: -18, dy: 0, dz: 6, hp: 170, arm: 8, atk: 12, name: "§d[中庭噬衛] 巨型吸噬者" },
    { t: "undead_revamp2:bigsucker", dx: 18, dy: 0, dz: -6, hp: 170, arm: 8, atk: 12, name: "§d[中庭噬衛] 巨型吸噬者" },
    { t: "undead_revamp2:bigsucker", dx: -6, dy: 0, dz: -18, hp: 170, arm: 8, atk: 12, name: "§d[中庭噬衛] 巨型吸噬者" },
    { t: "undead_revamp2:thespectre", dx: 18, dy: 5, dz: 18, hp: 120, arm: 4, atk: 10, name: "§b[雷達空衛] 幽影翼鬼" },
    { t: "undead_revamp2:thespectre", dx: -18, dy: 5, dz: -18, hp: 120, arm: 4, atk: 10, name: "§b[雷達空衛] 幽影翼鬼" },
    // 6 Inner Sanctum Mutant Honor Guard
    { t: "mutantmonsters:mutant_zombie", dx: -6, dy: 0, dz: -6, hp: 420, arm: 14, atk: 16, name: "§4[內城禁衛] 突變巨屍" },
    { t: "mutantmonsters:mutant_zombie", dx: 6, dy: 0, dz: 6, hp: 420, arm: 14, atk: 16, name: "§4[內城禁衛] 突變巨屍" },
    { t: "mutantmonsters:mutant_skeleton", dx: 6, dy: 0, dz: -6, hp: 360, arm: 10, atk: 14, name: "§4[內城射手] 突變骸骨" },
    { t: "mutantmonsters:mutant_skeleton", dx: -6, dy: 0, dz: 6, hp: 360, arm: 10, atk: 14, name: "§4[內城射手] 突變骸骨" },
    { t: "mutantmonsters:mutant_creeper", dx: -8, dy: 0, dz: 0, hp: 340, arm: 10, atk: 15, name: "§4[內城爆衛] 突變苦力怕" },
    { t: "mutantmonsters:mutant_enderman", dx: 8, dy: 0, dz: 0, hp: 450, arm: 12, atk: 16, name: "§5[內城暗影] 突變終界使" }
  ];

  for (let _ri = 0; _ri < _roster.length; _ri++) {
    let _g = _roster[_ri];
    if (_sb_spawnCitadelMob(_sb_srv, _sb_lvl, _g.t, _rx + _g.dx, _ry + _g.dy, _rz + _g.dz, _g.hp, _g.arm, _g.atk, _g.name, null, _mult)) {
      _cnt++;
    }
  }

  if (_sc.players > 1) {
    let _extraSpecs = [
      { t: "undead_revamp2:theheavy", hp: 160, arm: 10, atk: 12, name: "§c[主堡增援] 裝甲狂屍" },
      { t: "undead_revamp2:thehunter", hp: 110, arm: 4, atk: 11, name: "§e[主堡增援] 嗜血獵手" },
      { t: "undead_revamp2:thespitter", hp: 90, arm: 4, atk: 8, name: "§2[主堡增援] 腐蝕噴吐者" },
      { t: "undead_revamp2:bomber", hp: 80, arm: 2, atk: 10, name: "§6[主堡增援] 自爆屍鬼" },
      { t: "undead_revamp2:thehorrors", hp: 180, arm: 8, atk: 14, name: "§d[主堡增援] 極懼異體" },
      { t: "undead_revamp2:thebeartamer", hp: 200, arm: 10, atk: 14, name: "§5[主堡增援] 馴獸重屍" }
    ];
    let _extraCount = Math.min(24, (_sc.players - 1) * 6);
    for (let _ei = 0; _ei < _extraCount; _ei++) {
      let _sp = _extraSpecs[_ei % _extraSpecs.length];
      let _ang = (_ei / _extraCount) * Math.PI * 2;
      let _rad = 24 + (_ei % 3) * 3;
      let _ex = Math.round(Math.cos(_ang) * _rad);
      let _ez = Math.round(Math.sin(_ang) * _rad);
      if (_sb_spawnCitadelMob(_sb_srv, _sb_lvl, _sp.t, _rx + _ex, _ry, _rz + _ez, _sp.hp, _sp.arm, _sp.atk, _sp.name, null, _mult)) {
        _cnt++;
      }
    }
  }

  let _boss = _sb_spawnCitadelMob(_sb_srv, _sb_lvl, "mutantmonsters:mutant_zombie", _rx, _ry + 1, _rz + 4, 1024, 20, 22, "§4§l[主堡統領] 異變要塞指揮官", ["sb_citadel_boss", "sb_apex_boss"], _mult * _sc.bossHpMult);
  if (_boss) {
    _cnt++;
    try {
      let _MobEff = Java.loadClass("net.minecraft.world.effect.MobEffectInstance");
      let _MobEffs = Java.loadClass("net.minecraft.world.effect.MobEffects");
      let _resAmp = (_mult >= 1.5) ? 2 : 1;
      _boss.addEffect(new _MobEff(_MobEffs.DAMAGE_RESISTANCE, -1, _resAmp, true, false));
      _boss.addEffect(new _MobEff(_MobEffs.GLOWING, -1, 0, true, false));
      if (_sc.players > 1) {
        let _absAmp = Math.min(40, Math.round((_sc.bossHpMult - 1.0) * 60));
        if (_absAmp > 0) _boss.addEffect(new _MobEff(_MobEffs.ABSORPTION, -1, _absAmp, true, false));
      }
    } catch (_eBossEff) {}
  }

  if (_sb_srv) {
    let _scaleTxt = (_sc.players > 1) ? ("（" + _sc.players + "人規模）") : "";
    _sb_srv.tell("§4§l[敵方異變主堡警戒" + _scaleTxt + "] §c突擊小隊已進入主堡要塞射程！10 座武裝砲塔上線、§e" + _cnt + " 隻§c特感守軍與【主堡統領】全面迎戰！（請先摧毀內城 4 座護盾雷射塔解除核心護盾）");
  }
  return _cnt;
}

function _sb_countAliveCitadelGuards(_sb_lvl, _sb_rx, _sb_ry, _sb_rz) {
  let _cnt = 0;
  try {
    let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _box = new _AABB(_sb_rx - 80, _sb_ry - 24, _sb_rz - 80, _sb_rx + 80, _sb_ry + 48, _sb_rz + 80);
    let _list = _sb_lvl.getEntitiesWithin(_box);
    for (let _i = 0; _i < _list.size(); _i++) {
      let _e = _list.get(_i);
      if (_e && _e.isAlive() && _e.tags && (_e.tags.contains("sb_citadel_guard") || _e.tags.contains("sb_citadel_boss"))) {
        _cnt++;
      }
    }
  } catch (_eCg) {}
  return _cnt;
}

function _sb_updateCitadelBossbar(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_victory")) {
    _sb_removeCitadelBossbar(_sb_srv);
    return;
  }
  try {
    let _rx = _sb_p.getInt("sb_citadel_x");
    let _ry = _sb_p.getInt("sb_citadel_y");
    let _rz = _sb_p.getInt("sb_citadel_z");
    let _players = _sb_srv.players;
    let _ArrayList = Java.loadClass("java.util.ArrayList");
    let _near = new _ArrayList();
    if (_players) {
      for (let _pi = 0; _pi < _players.size(); _pi++) {
        let _pl = _players.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _dx = Number(_pl.x) - _rx;
        let _dz = Number(_pl.z) - _rz;
        if ((_dx * _dx + _dz * _dz) <= (128 * 128)) _near.add(_pl);
      }
    }
    if (_near.size() === 0) {
      _sb_removeCitadelBossbar(_sb_srv);
      return;
    }
    let _pylons = _sb_countIntactShieldPylons(_sb_p, _sb_lvl);
    let _turrets = _sb_countActiveCitadelTurrets(_sb_p);
    let _guards = _sb_countAliveCitadelGuards(_sb_lvl, _rx, _ry, _rz);
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
    let _Comp = Java.loadClass("net.minecraft.network.chat.Component");
    let _Color = Java.loadClass("net.minecraft.world.BossEvent$BossBarColor");
    let _Overlay = Java.loadClass("net.minecraft.world.BossEvent$BossBarOverlay");
    let _rl = _RL.parse("starfall:citadel_assault");
    let _title = _Comp.literal("§4§l敵方異變主堡 §f| 護盾塔: §e" + _pylons + "/4 §f| 砲塔: §c" + _turrets + "/10 §f| 特感守軍: §d" + _guards);
    let _bar = _cbe.get(_rl);
    if (!_bar) _bar = _cbe.create(_rl, _title);
    else _bar.setName(_title);
    _bar.setColor(_pylons > 0 ? _Color.RED : _Color.YELLOW);
    _bar.setOverlay(_Overlay.NOTCHED_10);
    _bar.setMax(14);
    _bar.setValue(Math.max(0, Math.min(14, _pylons + _turrets)));
    _bar.setVisible(true);
    _bar.setPlayers(_near);
  } catch (_eCbb) {}
}

function _sb_citadelDealDamage(_sb_lvl, _sb_ent, _sb_dmg) {
  try {
    _sb_ent.attack(_sb_lvl.damageSources().generic(), _sb_dmg);
    return true;
  } catch (_eD1) {
    try {
      _sb_ent.attack(_sb_dmg);
      return true;
    } catch (_eD2) {}
  }
  return false;
}

function _sb_spawnBeamParticles(_sb_srv, _sb_x1, _sb_y1, _sb_z1, _sb_x2, _sb_y2, _sb_z2, _sb_pCmd, _sb_steps) {
  for (let _s = 1; _s <= _sb_steps; _s++) {
    let _t = _s / (_sb_steps + 1);
    let _px = (_sb_x1 + (_sb_x2 - _sb_x1) * _t).toFixed(1);
    let _py = (_sb_y1 + (_sb_y2 - _sb_y1) * _t).toFixed(1);
    let _pz = (_sb_z1 + (_sb_z2 - _sb_z1) * _t).toFixed(1);
    _sb_srv.runCommandSilent("particle " + _sb_pCmd + " " + _px + " " + _py + " " + _pz + " 0 0 0 0 1 force");
  }
}

function _sb_citadelDefenseTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_testPl) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_victory") || _sb_p.getBoolean("sb_paused")) return;
  if (!_sb_p.getBoolean("sb_citadel_built")) return;

  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");

  // Fast player distance check (<0.1ms)
  let _players = _sb_srv.players;
  if ((!_players || _players.size() === 0) && !_sb_testPl) return;
  let _minPlDistSq = 999999999;
  if (_players) {
    for (let _pi = 0; _pi < _players.size(); _pi++) {
      let _pl = _players.get(_pi);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _dx = Number(_pl.x) - _rx;
      let _dz = Number(_pl.z) - _rz;
      let _d2 = _dx * _dx + _dz * _dz;
      if (_d2 < _minPlDistSq) _minPlDistSq = _d2;
    }
  }
  if (_sb_testPl) {
    let _tdx = Number(_sb_testPl.x) - _rx;
    let _tdz = Number(_sb_testPl.z) - _rz;
    let _td2 = _tdx * _tdx + _tdz * _tdz;
    if (_td2 < _minPlDistSq) _minPlDistSq = _td2;
  }
  if (_minPlDistSq > (160 * 160)) return;

  if (!_sb_p.getBoolean("sb_citadel_garrison_spawned")) {
    _sb_spawnCitadelGarrison(_sb_srv, _sb_overworld, _sb_p);
  }

  let _mask = _sb_p.getInt("sb_citadel_turret_dead_mask");

  // 1. Every 10 ticks: check turret & Bio-Vat block destruction
  if (_sb_tick % 10 === 0) {
    let _ItemEntity = null;
    for (let _ti = 0; _ti < _SB_CITADEL_TURRETS.length; _ti++) {
      let _t = _SB_CITADEL_TURRETS[_ti];
      if ((_mask & (1 << _t.bit)) !== 0) continue;
      let _tx = _rx + _t.dx, _ty = _ry + _t.dy, _tz = _rz + _t.dz;
      let _bid = String(_sb_overworld.getBlock(_tx, _ty, _tz).id);
      if (_sb_isAirId(_bid)) {
        _mask = _mask | (1 << _t.bit);
        _sb_p.putInt("sb_citadel_turret_dead_mask", _mask);
        try { _sb_overworld.explode(null, _tx + 0.5, _ty + 0.5, _tz + 0.5, 2.0, false, "none"); } catch (_eExpT) {}
        try {
          if (!_ItemEntity) _ItemEntity = Java.loadClass("net.minecraft.world.entity.item.ItemEntity");
          let _rw = (_t.kind === "laser_pylon") ? "lightmanscurrency:coin_gold" : "lightmanscurrency:coin_iron";
          let _rcnt = (_t.kind === "laser_pylon") ? 1 : 4;
          let _drop = new _ItemEntity(_sb_overworld, _tx + 0.5, _ty + 0.8, _tz + 0.5, Item.of(_rw, _rcnt));
          _sb_overworld.addFreshEntity(_drop);
        } catch (_eDrT) {}
        let _pylonsLeft = _sb_countIntactShieldPylons(_sb_p, _sb_overworld);
        if (_t.kind === "laser_pylon") {
          _sb_srv.tell("§e[護盾雷射塔摧毀] §f已破壞「§c" + _t.name + "§f」！剩餘護盾塔：§e" + _pylonsLeft + "/4");
          if (_pylonsLeft === 0) {
            _sb_srv.tell("§a§l[護盾解除] 敵方主堡 4 座內城護盾雷射塔全數摧毀！中央主堡核心信標已暴露，立即摧毀或核平！");
          }
        } else {
          _sb_srv.tell("§6[要塞砲塔摧毀] §f已破壞「§e" + _t.name + "§f」！");
        }
      }
    }
    if ((_mask & (1 << _SB_CITADEL_BIOVAT.bit)) === 0) {
      let _bx = _rx + _SB_CITADEL_BIOVAT.dx, _by = _ry + _SB_CITADEL_BIOVAT.dy, _bz = _rz + _SB_CITADEL_BIOVAT.dz;
      if (_sb_isAirId(String(_sb_overworld.getBlock(_bx, _by, _bz).id))) {
        _mask = _mask | (1 << _SB_CITADEL_BIOVAT.bit);
        _sb_p.putInt("sb_citadel_turret_dead_mask", _mask);
        try { _sb_overworld.explode(null, _bx + 0.5, _by + 0.5, _bz + 0.5, 2.5, false, "none"); } catch (_eExpB) {}
        _sb_srv.tell("§a[異變培育槽摧毀] §f已破壞西北異變培育槽！敵方主堡特感增援已永久切斷！");
      }
    }
  }

  // 2. Collect attackable friendly targets near Citadel
  let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
  let _tgtBox = new _AABB(_rx - 104, _ry - 24, _rz - 104, _rx + 104, _ry + 64, _rz + 104);
  let _rawEnts = _sb_overworld.getEntitiesWithin(_tgtBox);
  let _targets = [];
  for (let _ei = 0; _ei < _rawEnts.size(); _ei++) {
    let _e = _rawEnts.get(_ei);
    if (!_e || !_e.isAlive()) continue;
    if (_e.tags && (_e.tags.contains("sb_citadel_guard") || _e.tags.contains("sb_citadel_boss") || _e.tags.contains("sb_citadel_aa"))) continue;
    let _et = String(_e.type || "");
    let _isPl = (_et === "minecraft:player") || (typeof _e.isPlayer === "function" && _e.isPlayer());
    if (_isPl) {
      if (_e.isSpectator() || (typeof _e.isCreative === "function" && _e.isCreative())) continue;
      _targets.push(_e);
      continue;
    }
    let _isGuard = Boolean(_e.tags && (_e.tags.contains("sb_base_guard") || _e.tags.contains("sb_hired_guard") || _e.tags.contains("sb_support_mech")));
    let _isVeh = (_et.indexOf("superbwarfare:") === 0 || _et.indexOf("fcp:") === 0) && typeof _e.getMaxHealth === "function";
    if (_isGuard || _isVeh) _targets.push(_e);
  }

  // 3. Fire active turrets
  if (_targets.length > 0) {
    let _dMult = _sb_getCitadelDiffMult(_sb_p);
    for (let _ti = 0; _ti < _SB_CITADEL_TURRETS.length; _ti++) {
      let _t = _SB_CITADEL_TURRETS[_ti];
      if ((_mask & (1 << _t.bit)) !== 0) continue;
      if (_sb_tick % _t.interval !== 0) continue;

      let _tx = _rx + _t.dx + 0.5;
      let _ty = _ry + _t.dy + 0.8;
      let _tz = _rz + _t.dz + 0.5;
      let _best = null;
      let _bestD2 = _t.range * _t.range;
      let _minD2 = _t.minRange * _t.minRange;
      for (let _j = 0; _j < _targets.length; _j++) {
        let _cand = _targets[_j];
        let _dx = Number(_cand.x) - _tx;
        let _dy = (Number(_cand.y) + 1.0) - _ty;
        let _dz = Number(_cand.z) - _tz;
        let _d2 = _dx * _dx + _dy * _dy + _dz * _dz;
        if (_d2 <= _bestD2 && _d2 >= _minD2) {
          _bestD2 = _d2;
          _best = _cand;
        }
      }
      if (!_best) continue;

      let _bx = Number(_best.x), _by = Number(_best.y) + 1.0, _bz = Number(_best.z);
      if (_t.kind === "ciws") {
        _sb_spawnBeamParticles(_sb_srv, _tx, _ty, _tz, _bx, _by, _bz, "minecraft:flame", 8);
        _sb_srv.runCommandSilent("playsound minecraft:entity.firework_rocket.blast hostile @a " + _tx.toFixed(1) + " " + _ty.toFixed(1) + " " + _tz.toFixed(1) + " 1.2 1.4");
        _sb_citadelDealDamage(_sb_overworld, _best, 8.0 * _dMult);
      } else if (_t.kind === "laser_pylon") {
        _sb_spawnBeamParticles(_sb_srv, _tx, _ty, _tz, _bx, _by, _bz, "minecraft:dust{color:[1.0,0.1,0.2],scale:1.4}", 12);
        _sb_srv.runCommandSilent("playsound minecraft:entity.guardian.attack hostile @a " + _tx.toFixed(1) + " " + _ty.toFixed(1) + " " + _tz.toFixed(1) + " 1.0 0.8");
        _sb_citadelDealDamage(_sb_overworld, _best, 12.0 * _dMult);
        try {
          let _MobEff = Java.loadClass("net.minecraft.world.effect.MobEffectInstance");
          let _MobEffs = Java.loadClass("net.minecraft.world.effect.MobEffects");
          if (typeof _best.addEffect === "function") {
            _best.addEffect(new _MobEff(_MobEffs.WEAKNESS, 60, 0, false, true));
          }
        } catch (_eWk) {}
      } else if (_t.kind === "artillery") {
        let _ix = _bx, _iy = Number(_best.y), _iz = _bz;
        _sb_srv.runCommandSilent("particle minecraft:lava " + _ix.toFixed(1) + " " + (_iy + 0.5).toFixed(1) + " " + _iz.toFixed(1) + " 1.0 0.5 1.0 0.02 10 force");
        _sb_srv.runCommandSilent("playsound minecraft:entity.tnt.primed hostile @a " + _ix.toFixed(1) + " " + _iy.toFixed(1) + " " + _iz.toFixed(1) + " 1.4 0.8");
        let _artDmg = 16.0 * _dMult;
        _sb_srv.scheduleInTicks(24, () => {
          try {
            let _ow = _sb_srv.overworld();
            if (!_ow || !_sb_srv.persistentData.getBoolean("sb_citadel_alive")) return;
            _ow.explode(null, _ix, _iy + 0.5, _iz, 3.0, false, "none");
            let _bBox = new _AABB(_ix - 4.5, _iy - 2.5, _iz - 4.5, _ix + 4.5, _iy + 4.5, _iz + 4.5);
            let _hits = _ow.getEntitiesWithin(_bBox);
            for (let _hi = 0; _hi < _hits.size(); _hi++) {
              let _he = _hits.get(_hi);
              if (!_he || !_he.isAlive()) continue;
              if (_he.tags && (_he.tags.contains("sb_citadel_guard") || _he.tags.contains("sb_citadel_boss") || _he.tags.contains("sb_citadel_aa"))) continue;
              _sb_citadelDealDamage(_ow, _he, _artDmg);
            }
          } catch (_eArt) {}
        });
      }
      _sb_p.putInt("sb_citadel_turret_shots", _sb_p.getInt("sb_citadel_turret_shots") + 1);
    }
  }

  // 4. Bio-Vat dynamic reinforcements every 300 ticks when player <= 112m
  if (_sb_tick % 300 === 0 && _minPlDistSq <= (112 * 112) && (_mask & (1 << _SB_CITADEL_BIOVAT.bit)) === 0) {
    let _waves = _sb_p.getInt("sb_citadel_reinforce_waves");
    if (_waves < 12) {
      let _aliveG = _sb_countAliveCitadelGuards(_sb_overworld, _rx, _ry, _rz);
      if (_aliveG < 18) {
        let _rTypes = ["undead_revamp2:theheavy", "undead_revamp2:thehunter", (_waves % 2 === 0) ? "undead_revamp2:thespitter" : "undead_revamp2:bomber"];
        let _dMult = _sb_getCitadelDiffMult(_sb_p);
        for (let _k = 0; _k < _rTypes.length; _k++) {
          _sb_spawnCitadelMob(_sb_srv, _sb_overworld, _rTypes[_k], _rx - 18 + (_k - 1) * 2, _ry + 1, _rz - 18 + (_k % 2) * 2, 130, 8, 12, "§c[培育增援] 異變特感", null, _dMult);
        }
        _waves++;
        _sb_p.putInt("sb_citadel_reinforce_waves", _waves);
        _sb_p.putInt("sb_citadel_last_reinforce_tick", _sb_tick);
        _sb_srv.tell("§c[主堡增援] 西北異變培育槽釋放出增援特感小隊！(第 " + _waves + "/12 波 — 摧毀培育槽可中斷增援)");
      }
    }
  }
}

function _sb_pickWeightedWeather(_sb_cfg) {
  let _w = (_sb_cfg && _sb_cfg.weights) ? _sb_cfg.weights : {};
  let _keys = ["dense_fog", "cyclone_wind", "thunder_strike", "acid_storm"];
  let _total = 0;
  for (let _i = 0; _i < _keys.length; _i++) {
    _total += Number(_w[_keys[_i]] || 0);
  }
  if (_total <= 0) return _keys[Math.floor(Math.random() * _keys.length)];
  let _roll = Math.random() * _total;
  let _acc = 0;
  for (let _i = 0; _i < _keys.length; _i++) {
    _acc += Number(_w[_keys[_i]] || 0);
    if (_roll <= _acc) return _keys[_i];
  }
  return _keys[0];
}

function _sb_playerHasVisionGear(_sb_pl) {
  try {
    let _EqSlot = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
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

function _sb_startWeatherDisaster(_sb_srv, _sb_overworld, _sb_p, _sb_kind, _sb_durTicks, _sb_isManual) {
  let _sb_nowT = Number(_sb_srv.tickCount);
  let _k = String(_sb_kind || "calm").toLowerCase();
  if (_k === "clear" || _k === "calm") {
    _sb_overworld.setWeatherParameters(18000, 0, false, false);
    _sb_p.putString("sb_weather_state", "calm");
    _sb_p.putInt("sb_weather_end_tick", 0);
    _sb_p.putInt("sb_weather_forced_until", 0);
    if (_sb_isManual) {
      _sb_p.putInt("sb_weather_events_triggered", _sb_p.getInt("sb_weather_events_triggered") + 1);
    }
    return "calm";
  }

  let _dur = Math.max(400, Number(_sb_durTicks || 1800));
  let _thunder = (_k === "thunder_strike" || _k === "acid_storm");
  _sb_overworld.setWeatherParameters(0, _dur, true, _thunder);
  _sb_p.putString("sb_weather_state", _k);
  _sb_p.putInt("sb_weather_end_tick", _nowOrTick(_sb_nowT, _dur));
  _sb_p.putInt("sb_weather_forced_until", _sb_isManual ? (_sb_nowT + _dur) : 0);
  _sb_p.putInt("sb_weather_events_triggered", _sb_p.getInt("sb_weather_events_triggered") + 1);

  if (_k === "cyclone_wind") {
    let _cx = _sb_p.getInt("sb_core_x");
    let _cz = _sb_p.getInt("sb_core_z");
    let _ang = Math.random() * Math.PI * 2.0;
    let _rad = 14 + Math.random() * 14;
    _sb_p.putInt("sb_vortex_x", Math.floor(_cx + Math.cos(_ang) * _rad));
    _sb_p.putInt("sb_vortex_z", Math.floor(_cz + Math.sin(_ang) * _rad));
    _sb_p.putInt("sb_vortex_dx", (Math.random() < 0.5 ? -2 : 2));
    _sb_p.putInt("sb_vortex_dz", (Math.random() < 0.5 ? -2 : 2));
    _sb_srv.tell("§b§l[旋風氣旋警報] §f強對流旋風生成！露天站立會被§e旋風捲上高空§f（按住 §aShift 蹲伏§f 或進室內可穩住，§a不會破壞任何方塊§f）！");
  } else if (_k === "dense_fog") {
    _sb_srv.tell("§7§l[濃霧沙塵暴警報] §f能見度驟降！露天作業將受暗霧壓低視野（配戴 §e夜視鏡／熱成像／神經護目鏡§f 或進入室內可免疫）！");
  } else if (_k === "thunder_strike") {
    _sb_srv.tell("§e§l[高壓雷暴警報] §f高空強雷持續劈落，未受「§a銅避雷針§f」保護的核心外圍護盾與露天目標可能遭高壓雷擊（§a不燒毀方塊§f）！");
  } else if (_k === "acid_storm") {
    _sb_srv.tell("§2§l[末日酸雨警報] §f高濃度腐蝕酸雨降臨！請立即撤入有屋頂遮蔽的堡壘建築中！");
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
    acid_storm: "acid_storm"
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
        _sb_p.putInt("sb_weather_end_tick", 0);
        _sb_srv.tell("§e[星殞氣象] §f晨光破曉，夜間風暴消散，白天將維持風平浪靜。");
      }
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

  // Expire active disaster when duration elapses
  let _sb_endTick = _sb_p.getInt("sb_weather_end_tick");
  if (_sb_state !== "calm" && _sb_endTick > 0 && _sb_tick >= _sb_endTick) {
    _sb_overworld.setWeatherParameters(18000, 0, false, false);
    _sb_p.putString("sb_weather_state", "calm");
    _sb_p.putInt("sb_weather_end_tick", 0);
    _sb_p.putInt("sb_weather_forced_until", 0);
    _sb_srv.tell("§a[星殞氣象] §f氣象災害已逐漸平息，恢復平靜。");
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

  if (_k === "dense_fog" && _sb_tick % 20 === 0) {
    if (!_players) return;
    for (let _i = 0; _i < _players.size(); _i++) {
      let _pl = _players.get(_i);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _pn = String(_pl.scoreboardName);
      let _px = Number(_pl.x).toFixed(1);
      let _py = (Number(_pl.y) + 1.5).toFixed(1);
      let _pz = Number(_pl.z).toFixed(1);
      _sb_srv.runCommandSilent("particle minecraft:campfire_cosy_smoke " + _px + " " + _py + " " + _pz + " 9 3 9 0.01 24 force " + _pn);
      _sb_srv.runCommandSilent("particle minecraft:ash " + _px + " " + _py + " " + _pz + " 11 4 11 0.02 36 force " + _pn);
      try {
        if (_overworldCanSeeSky(_sb_overworld, _pl) && !_sb_playerHasVisionGear(_pl) && !_pl.hasEffect("minecraft:night_vision")) {
          _sb_srv.runCommandSilent("effect give " + _pn + " minecraft:darkness 4 0 true");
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
    for (let _step = 0; _step < 14; _step++) {
      let _ang = (_sb_tick * 0.35) + (_step * 0.85);
      let _r = 1.2 + (_step * 0.24);
      let _px = (_vx + 0.5 + Math.cos(_ang) * _r).toFixed(1);
      let _py = (_vy + 0.6 + _step * 1.0).toFixed(1);
      let _pz = (_vz + 0.5 + Math.sin(_ang) * _r).toFixed(1);
      _sb_srv.runCommandSilent("particle minecraft:cloud " + _px + " " + _py + " " + _pz + " 0.3 0.2 0.3 0.02 3 force");
    }
    if (_sb_tick % 20 === 0) {
      _sb_srv.runCommandSilent("playsound minecraft:item.elytra.flying weather @a " + _vx + " " + (_vy + 3) + " " + _vz + " 1.4 0.7");
    }

    if (_players) {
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
              _sb_srv.runCommandSilent("effect give " + _pn + " minecraft:slow_falling 4 0 true");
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
        let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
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
        _sb_srv.tell("§e[避雷針攔截] §f基地銅避雷針成功導引高壓落雷，保護了周圍防線！");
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
        let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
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
        _sb_srv.tell("§e[高壓落雷警告] §f強雷落於基地外圍！所幸未直接接觸核心（核心僅受怪物實體觸碰扣血）；放置「§a銅避雷針§f」可 100% 導引吸收！");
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
          _pl.tell("§2[酸雨腐蝕] §f暴露於末日酸雨中！請盡速進入有屋頂/牆體遮蔽的室內！");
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
    let _sb_handClass = Java.loadClass("net.minecraft.world.InteractionHand");
    _sb_mob.setItemInHand(_sb_handClass.MAIN_HAND, Item.of(_sb_itemId));
  } catch (_sb_handErr) {
    try {
      let _sb_slotClass = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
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
  if (_sb_equipItem) {
    _sb_equipMainHand(_sb_mob, _sb_equipItem);
  }
  try {
    let _sb_attrClass = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
    let _sb_fr = _sb_mob.getAttribute(_sb_attrClass.FOLLOW_RANGE);
    if (_sb_fr && _sb_fr.getBaseValue() < 64.0) {
      _sb_fr.setBaseValue(64.0);
    }
  } catch (_sb_attrErr) {}
  _sb_mob.spawn();
  try {
    _sb_mob.getNavigation().moveTo(_sb_cx + 1.5, _sb_cy, _sb_cz + 0.5, 1.15);
  } catch (_sb_navErr) {}
  return _sb_mob;
}

let _sb_hostileCacheTick = -1;
let _sb_hostileCacheCount = 0;

function _sb_isHostileEnemy(_sb_ent) {
  if (!_sb_ent || !_sb_ent.isAlive()) return false;
  let _sb_livingCls = Java.loadClass("net.minecraft.world.entity.LivingEntity");
  if (!(_sb_ent instanceof _sb_livingCls)) return false;
  let _sb_eid = String(_sb_ent.type);
  if (
    _sb_eid.indexOf("tacz_turrets:") === 0 ||
    _sb_eid.indexOf("recruits:") === 0 ||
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
    let _sb_enemyCls = Java.loadClass("net.minecraft.world.entity.monster.Enemy");
    if (_sb_ent instanceof _sb_enemyCls) return true;
  } catch (_eEn) {}
  return _sb_isHostileMob(_sb_ent);
}

function _sb_getDayStageConfig(_sb_dayNum) {
  let _sb_d = Math.max(1, Number(_sb_dayNum || 1));
  if (_sb_d === 1) {
    return { id: 1, name: "初期警戒 (擴編陸行屍潮)", mobCap: 60, waveSize: 22, nightQuota: 75, allowAir: false, allowSea: false, allowGuns: false, allowMutant: false, allowLightUndead: false, allowMidUndead: false, allowHeavyUndead: false };
  }
  if (_sb_d <= 3) {
    return { id: 1, name: "初期警戒 (擴編陸行屍潮)", mobCap: 72, waveSize: 28, nightQuota: 115, allowAir: false, allowSea: false, allowGuns: false, allowMutant: false, allowLightUndead: false, allowMidUndead: false, allowHeavyUndead: false };
  }
  if (_sb_d <= 7) {
    return { id: 2, name: "腐蝕擴散 (大規模特感潮)", mobCap: 88, waveSize: 34, nightQuota: 175, allowAir: false, allowSea: false, allowGuns: false, allowMutant: false, allowLightUndead: true, allowMidUndead: false, allowHeavyUndead: false };
  }
  if (_sb_d <= 10) {
    return { id: 3, name: "特感增援 (重裝集群圍城)", mobCap: 105, waveSize: 40, nightQuota: 250, allowAir: false, allowSea: false, allowGuns: false, allowMutant: false, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: false };
  }
  if (_sb_d <= 14) {
    return { id: 4, name: "制空威脅 (立體屍潮壓境)", mobCap: 120, waveSize: 46, nightQuota: 340, allowAir: true, allowSea: true, allowGuns: false, allowMutant: false, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: false };
  }
  if (_sb_d <= 24) {
    return { id: 5, name: "武裝突變 (巨型末日軍團)", mobCap: 140, waveSize: 52, nightQuota: 460, allowAir: true, allowSea: true, allowGuns: true, allowMutant: true, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: true };
  }
  return { id: 6, name: "全面末日 (十倍無盡屍海)", mobCap: 160, waveSize: 60, nightQuota: 600, allowAir: true, allowSea: true, allowGuns: true, allowMutant: true, allowLightUndead: true, allowMidUndead: true, allowHeavyUndead: true };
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
  let _qMult = (_n <= 1) ? 1.0 : ((_n <= 6) ? (1.0 + (_n - 1) * 0.55) : Math.min(4.5, 3.75 + (_n - 6) * 0.25));
  let _cMult = Math.min(2.6, 1.0 + (_n - 1) * 0.45);
  let _bMult = 1.0 + Math.min(1.5, (_n - 1) * 0.35);
  return {
    players: _n,
    quotaMult: Math.round(_qMult * 100) / 100,
    capMult: Math.round(_cMult * 100) / 100,
    bossHpMult: Math.round(_bMult * 100) / 100
  };
}

function _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p, _sb_overrideCount) {
  let _base = _sb_getDayStageConfig(_sb_dayNum);
  let _sc = _sb_getPlayerMobScale(_sb_srv, _sb_p, _sb_overrideCount);
  return {
    id: _base.id,
    name: _base.name,
    baseMobCap: _base.mobCap,
    mobCap: Math.min(160, Math.max(_base.mobCap, Math.round(_base.mobCap * _sc.capMult))),
    waveSize: Math.min(60, Math.max(_base.waveSize, Math.round(_base.waveSize * _sc.quotaMult))),
    nightQuota: Math.max(_base.nightQuota, Math.round(_base.nightQuota * _sc.quotaMult)),
    allowAir: _base.allowAir,
    allowSea: _base.allowSea,
    allowGuns: _base.allowGuns,
    allowMutant: _base.allowMutant,
    allowLightUndead: _base.allowLightUndead,
    allowMidUndead: _base.allowMidUndead,
    allowHeavyUndead: _base.allowHeavyUndead,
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

let _sb_lightUndeadSet = {
  "undead_revamp2:neocrorines": true,
  "undead_revamp2:thesmoker": true,
  "undead_revamp2:thehunter": true,
  "undead_revamp2:thespitter": true
};

let _sb_heavyUndeadSet = {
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

function _sb_disarmEarlyGunMob(_sb_mob, _sb_dayNum) {
  if (_sb_dayNum >= 15 || !_sb_mob || !_sb_mob.isAlive()) return false;
  let _sb_changed = false;
  try {
    let _sb_handCls = Java.loadClass("net.minecraft.world.InteractionHand");
    let _sb_main = _sb_mob.getMainHandItem();
    if (_sb_main && !_sb_main.isEmpty()) {
      let _sb_mid = String(_sb_main.id);
      if (_sb_mid.indexOf("tacz:") === 0 || _sb_mid.indexOf("ballistix:") === 0) {
        _sb_mob.setItemInHand(_sb_handCls.MAIN_HAND, Item.of(_sb_dayNum >= 6 ? "minecraft:iron_sword" : "minecraft:air"));
        _sb_changed = true;
      }
    }
    let _sb_off = _sb_mob.getOffhandItem();
    if (_sb_off && !_sb_off.isEmpty()) {
      let _sb_oid = String(_sb_off.id);
      if (_sb_oid.indexOf("tacz:") === 0 || _sb_oid.indexOf("ballistix:") === 0) {
        _sb_mob.setItemInHand(_sb_handCls.OFF_HAND, Item.of("minecraft:air"));
        _sb_changed = true;
      }
    }
  } catch (_eDisarm) {}
  return _sb_changed;
}

function _sb_countNearHostiles(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_tick) {
  if (_sb_hostileCacheTick >= 0 && Math.abs(_sb_tick - _sb_hostileCacheTick) <= 4) {
    return _sb_hostileCacheCount;
  }
  let _sb_cnt = 0;
  try {
    let _sb_boxClass = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_scanBox = new _sb_boxClass(_sb_cx - 112, _sb_cy - 24, _sb_cz - 112, _sb_cx + 112, _sb_cy + 64, _sb_cz + 112);
    let _sb_list = _sb_lvl.getEntitiesWithin(_sb_scanBox);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (!_sb_isHostileEnemy(_ent)) continue;
      if (_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss") || _ent.tags.contains("sb_lane_enemy") || _ent.tags.contains("sb_cap_defender"))) continue;
      _sb_cnt++;
    }
  } catch (_eCnt) {}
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
  let _sb_kept = [];
  try {
    let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_box = new _sb_AABB(_sb_cx - 112, _sb_cy - 24, _sb_cz - 112, _sb_cx + 112, _sb_cy + 64, _sb_cz + 112);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    let _sb_players = _sb_srv ? _sb_srv.players : null;
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (!_sb_isHostileEnemy(_ent)) continue;
      if (_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss") || _ent.tags.contains("sb_lane_enemy") || _ent.tags.contains("sb_cap_defender"))) continue;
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
  let _sb_liveCount = _sb_kept.length;
  if (_sb_srv) {
    _sb_hostileCacheTick = Number(_sb_srv.tickCount);
  }
  _sb_hostileCacheCount = _sb_liveCount;
  return { count: _sb_liveCount, cap: _sb_stage.mobCap, stage: _sb_stage, dayNum: _sb_dayNum, isNight: _sb_isNight };
}

function _sb_highlightBaseThreats(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum) {
  if (!_sb_overworld || !_sb_p) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  try {
    let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_MobEffInst = Java.loadClass("net.minecraft.world.effect.MobEffectInstance");
    let _sb_MobEffects = Java.loadClass("net.minecraft.world.effect.MobEffects");
    let _sb_box = new _sb_AABB(_sb_cx - 72, _sb_cy - 24, _sb_cz - 72, _sb_cx + 72, _sb_cy + 48, _sb_cz + 72);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (!_sb_isHostileEnemy(_ent)) continue;
      if (_sb_dayNum <= 10 && _sb_isFlyingMobId(String(_ent.type)) && !(_ent.tags && (_ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss")))) {
        _ent.discard();
        continue;
      }
      if (_sb_dayNum < 15 && !(_ent.tags && (_ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss") || _ent.tags.contains("sb_lane_enemy")))) {
        _sb_disarmEarlyGunMob(_ent, _sb_dayNum);
      }
      try {
        _ent.addEffect(new _sb_MobEffInst(_sb_MobEffects.GLOWING, 80, 0, false, false));
      } catch (_eGl) {}
    }
  } catch (_eHL) {}
}

function _sb_retreatDaytimeSurfaceMobs(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_overworld || !_sb_p) return 0;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_retreated = 0;
  try {
    let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_box = new _sb_AABB(_sb_cx - 96, _sb_cy - 12, _sb_cz - 96, _sb_cx + 96, _sb_cy + 56, _sb_cz + 96);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (!_sb_isHostileEnemy(_ent)) continue;
      if (_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss") || _ent.tags.contains("sb_lane_enemy") || _ent.tags.contains("sb_cap_defender"))) continue;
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

function _sb_spawnTriDomainWave(_sb_srv, _sb_lvl, _sb_p, _sb_dayNum, _sb_isBloodMoon, _sb_isStorm, _sb_force) {
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_diff = String(_sb_p.getString("sb_difficulty") || "standard").toLowerCase();
  let _sb_stage = _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p);
  let _sb_tick = Number(_sb_srv.tickCount);
  let _sb_wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));
  let _sb_ringMin = Math.max(_sb_wallR + 18, 42);
  let _sb_ringMax = Math.max(_sb_wallR + 40, 66);

  let _sb_nearCount = _sb_countNearHostiles(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_tick);
  if (!_sb_force && _sb_nearCount >= _sb_stage.mobCap) return 0;

  let _sb_quota = _sb_p.getInt("sb_night_quota") || _sb_getEffectiveNightQuota(_sb_dayNum, _sb_srv, _sb_p);
  let _sb_used = _sb_p.getInt("sb_night_spawned");
  let _sb_remQuota = Math.max(0, _sb_quota - _sb_used);
  if (!_sb_force && _sb_remQuota <= 0) return 0;

  let _sb_boxClass = Java.loadClass("net.minecraft.world.phys.AABB");
  let _sb_scanBox = new _sb_boxClass(_sb_cx - 110, _sb_cy - 32, _sb_cz - 110, _sb_cx + 110, _sb_cy + 64, _sb_cz + 110);
  let _sb_existing = _sb_lvl.getEntitiesWithin(_sb_scanBox);
  let _sb_triCount = 0;
  for (let _sb_i = 0; _sb_i < _sb_existing.size(); _sb_i++) {
    let _sb_ent = _sb_existing.get(_sb_i);
    if (_sb_ent && _sb_ent.tags && _sb_ent.tags.contains("sb_tri_mob")) {
      _sb_triCount++;
    }
  }
  let _sb_triCap = Math.min(130, Math.max(10, Math.floor(_sb_stage.mobCap * 0.85)));
  if (!_sb_force && _sb_triCount >= _sb_triCap) return 0;

  let _sb_budget = _sb_force
    ? 8
    : Math.min(_sb_stage.waveSize || 4, _sb_remQuota, Math.max(0, _sb_stage.mobCap - _sb_nearCount));
  if (_sb_budget <= 0) return 0;
  let _sb_dirs = _sb_getNightAttackDirs(_sb_p, _sb_dayNum, _sb_srv, true);
  let _sb_spawned = 0;

  // 1. Air Domain (Day 11+ only unless forced)
  if (_sb_stage.allowAir || _sb_force) {
    let _sb_basePhantom = (_sb_dayNum >= 15 || _sb_isStorm || _sb_isBloodMoon) ? 2 : 1;
    let _sb_phantomCount = Math.min(4, Math.max(1, Math.round(_sb_basePhantom * (_sb_stage.capMult || 1.0))));
    for (let _sb_a = 0; _sb_a < _sb_phantomCount && _sb_spawned < _sb_budget; _sb_a++) {
      let _sb_pt = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin, _sb_ringMax, _sb_dirs);
      let _sb_ay = _sb_findSurfaceY(_sb_lvl, _sb_pt.x, _sb_pt.z) + 12;
      if (_sb_spawnTriMob(_sb_lvl, "minecraft:phantom", _sb_pt.x, _sb_ay, _sb_pt.z, ["sb_air_raider", "sb_tri_mob"], _sb_cx, _sb_cy, _sb_cz, null)) {
        _sb_spawned++;
      }
    }
    if (_sb_spawned < _sb_budget && _sb_dayNum >= 15 && (_sb_isBloodMoon || _sb_diff === "nightmare" || _sb_diff === "apocalypse")) {
      let _sb_bp = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin, _sb_ringMax, _sb_dirs);
      let _sb_by = _sb_findSurfaceY(_sb_lvl, _sb_bp.x, _sb_bp.z) + 8;
      if (_sb_spawnTriMob(_sb_lvl, "minecraft:blaze", _sb_bp.x, _sb_by, _sb_bp.z, ["sb_air_raider", "sb_tri_mob"], _sb_cx, _sb_cy, _sb_cz, null)) {
        _sb_spawned++;
      }
    }
    if (_sb_spawned < _sb_budget && (_sb_dayNum >= 25 && (_sb_isBloodMoon || _sb_dayNum >= 50 || _sb_diff === "apocalypse"))) {
      let _sb_gp = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin + 4, _sb_ringMax + 6, _sb_dirs);
      let _sb_gy = _sb_findSurfaceY(_sb_lvl, _sb_gp.x, _sb_gp.z) + 14;
      if (_sb_spawnTriMob(_sb_lvl, "minecraft:ghast", _sb_gp.x, _sb_gy, _sb_gp.z, ["sb_air_raider", "sb_tri_mob"], _sb_cx, _sb_cy, _sb_cz, null)) {
        _sb_spawned++;
      }
    }
  }

  // 2. Sea / Amphibious Domain (Day 11+ only unless forced)
  if ((_sb_stage.allowSea || _sb_force) && _sb_spawned < _sb_budget) {
    let _sb_waterSpot = _sb_findPerimeterWater(_sb_lvl, _sb_cx, _sb_cy, _sb_cz);
    if (_sb_spawnTriMob(_sb_lvl, "minecraft:drowned", _sb_waterSpot.x, _sb_waterSpot.y, _sb_waterSpot.z, ["sb_sea_raider", "sb_tri_mob"], _sb_cx, _sb_cy, _sb_cz, "minecraft:trident")) {
      _sb_spawned++;
    }
    if (_sb_spawned < _sb_budget && _sb_spawnTriMob(_sb_lvl, "minecraft:guardian", _sb_waterSpot.x + 1, _sb_waterSpot.y, _sb_waterSpot.z + 1, ["sb_sea_raider", "sb_tri_mob"], _sb_cx, _sb_cy, _sb_cz, null)) {
      _sb_spawned++;
    }
  }

  // 3. Land Domain (cohesive cluster squads spawned outside base walls on sloped or flat terrain)
  let _sb_landPool = ["minecraft:zombie", "minecraft:skeleton", "minecraft:spider"];
  if (_sb_dayNum >= 11) {
    _sb_landPool = ["minecraft:zombie", "undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:bomber"];
  } else if (_sb_dayNum >= 8) {
    _sb_landPool = ["minecraft:zombie", "undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:bomber", "undead_revamp2:thegliter"];
  } else if (_sb_dayNum >= 4) {
    _sb_landPool = ["minecraft:zombie", "minecraft:skeleton", "undead_revamp2:neocrorines", "undead_revamp2:thehunter", "undead_revamp2:thespitter"];
  }

  let _sb_clusters = [];
  for (let _ci = 0; _ci < 3; _ci++) {
    let _cPt = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_wallR + 16, _sb_wallR + 34, _sb_dirs);
    let _cY = _sb_findSurfaceY(_sb_lvl, _cPt.x, _cPt.z);
    if (_cY >= 50 && _cY >= (_sb_cy - 18)) {
      _sb_clusters.push({ x: _cPt.x, y: _cY, z: _cPt.z });
    }
  }
  if (_sb_clusters.length === 0) {
    let _d0 = (_sb_dirs && _sb_dirs.length > 0) ? _sb_dirs[0] : "south";
    let _fbDist = _sb_wallR + 14;
    let _fx = _sb_cx + (_d0 === "east" ? _fbDist : (_d0 === "west" ? -_fbDist : 0));
    let _fz = _sb_cz + (_d0 === "south" ? _fbDist : (_d0 === "north" ? -_fbDist : 0));
    _sb_clusters.push({ x: _fx, y: Math.max(_sb_cy - 2, _sb_findSurfaceY(_sb_lvl, _fx, _fz)), z: _fz });
  }

  let _sb_landIdx = 0;
  let _sb_maxLandAttempts = Math.max(24, _sb_budget * 3);
  while (_sb_spawned < _sb_budget && _sb_landIdx < _sb_maxLandAttempts) {
    let _cl = _sb_clusters[Math.floor(_sb_landIdx / 8) % _sb_clusters.length];
    let _jx = _cl.x + Math.floor(Math.random() * 11) - 5;
    let _jz = _cl.z + Math.floor(Math.random() * 11) - 5;
    let _sb_ly = _sb_findSurfaceY(_sb_lvl, _jx, _jz);
    _sb_landIdx++;
    if (_sb_ly < 50 || _sb_ly < (_sb_cy - 18)) _sb_ly = _cl.y;
    let _sb_landId = _sb_landPool[(_sb_dayNum + _sb_landIdx - 1) % _sb_landPool.length];
    if (_sb_spawnTriMob(_sb_lvl, _sb_landId, _jx, _sb_ly, _jz, ["sb_land_raider", "sb_tri_mob"], _sb_cx, _sb_cy, _sb_cz, null)) {
      _sb_spawned++;
    }
  }
  if (_sb_spawned < _sb_budget && _sb_stage.allowMutant && ((_sb_isBloodMoon && _sb_dayNum >= 15) || _sb_dayNum >= 25 || (_sb_dayNum >= 15 && _sb_diff === "apocalypse"))) {
    let _sb_mp = _sb_pickDirectionalCoord(_sb_cx, _sb_cz, _sb_ringMin + 4, _sb_ringMax + 4, _sb_dirs);
    let _sb_my = _sb_findSurfaceY(_sb_lvl, _sb_mp.x, _sb_mp.z);
    let _sb_eliteId = (_sb_dayNum % 2 === 0) ? "mutantmonsters:mutant_zombie" : "undead_revamp2:theheavy";
    if (_sb_spawnTriMob(_sb_lvl, _sb_eliteId, _sb_mp.x, _sb_my, _sb_mp.z, ["sb_land_raider", "sb_tri_mob"], _sb_cx, _sb_cy, _sb_cz, null)) {
      _sb_spawned++;
    }
  }

  if (!_sb_force && _sb_spawned > 0) {
    let _newUsed = _sb_used + _sb_spawned;
    let _wIdx = _sb_p.getInt("sb_night_wave_idx") + 1;
    _sb_p.putInt("sb_night_spawned", _newUsed);
    _sb_p.putInt("sb_night_wave_idx", _wIdx);
    let _remAfter = Math.max(0, _sb_quota - _newUsed);
    _sb_srv.tell("§d[第 " + _sb_dayNum + " 夜・第 " + _wIdx + " 波] §f突擊敵群 §e" + _sb_spawned + " 隻§f 從圍牆外逼近（今夜尚餘待出擊：§e" + _remAfter + " 隻§f）！");
  }

  _sb_hostileCacheTick = -1;
  return _sb_spawned;
}

EntityEvents.spawned(_sb_ev => {
  let _sb_shouldCancel = false;
  try {
    let _sb_ent = _sb_ev.entity;
    let _sb_lvl = _sb_ev.level;
    if (!_sb_ent || !_sb_lvl || _sb_lvl.isClientSide()) return;
    if (String(_sb_lvl.dimension) !== "minecraft:overworld") return;
    let _sb_spEid = String(_sb_ent.type || "");
    if (_sb_spEid.indexOf("recruits:") === 0 || _sb_isFriendlyDefender(_sb_ent)) {
      _sb_ensureAlliesTeam(_sb_ev.server, _sb_entityScoreKey(_sb_ent));
      return;
    }
    if (!_sb_isHostileEnemy(_sb_ent)) return;
    if (_sb_ent.tags && (_sb_ent.tags.contains("sb_apex_boss") || _sb_ent.tags.contains("sb_citadel_aa") || _sb_ent.tags.contains("sb_citadel_guard") || _sb_ent.tags.contains("sb_citadel_boss") || _sb_ent.tags.contains("sb_lane_enemy"))) return;

    let _sb_srv = _sb_ev.server;
    if (!_sb_srv) return;
    let _sb_p = _sb_srv.persistentData;
    if (_sb_p.getBoolean("sb_paused")) {
      _sb_shouldCancel = true;
    } else {
      let _sb_dayNum = Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1;
      let _sb_tod = Number(_sb_lvl.dayTime()) % 24000;
      let _sb_isClearDay = (_sb_tod < 12000 && String(_sb_p.getString("sb_weather_state") || "calm") === "calm");
      let _sb_eid = String(_sb_ent.type);
      let _sb_cx = _sb_p.getInt("sb_core_x");
      let _sb_cy = _sb_p.getInt("sb_core_y");
      let _sb_cz = _sb_p.getInt("sb_core_z");
      let _sb_dx = Number(_sb_ent.x) - _sb_cx;
      let _sb_dz = Number(_sb_ent.z) - _sb_cz;
      let _sb_wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));
      let _sb_isWaveMob = Boolean(_sb_ent.tags && (_sb_ent.tags.contains("sb_tri_mob") || _sb_ent.tags.contains("sb_poi_guard")));

      // Block ALL hostile spawns underground near base or inside/under the base footprint (any Y, day or night)
      if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) <= (144 * 144) && Number(_sb_ent.y) < (_sb_cy - 3.5)) {
        _sb_shouldCancel = true;
      } else if (Math.abs(_sb_dx) <= (_sb_wallR + 6) && Math.abs(_sb_dz) <= (_sb_wallR + 6)) {
        _sb_shouldCancel = true;
      } else if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) <= (144 * 144)) {
        // Within 144m of base: block ALL non-wave natural spawns (prevents infinite 1-for-1 refill)
        if (!_sb_isWaveMob || _sb_isClearDay || !_sb_isMobAllowedForDay(_sb_eid, _sb_dayNum)) {
          _sb_shouldCancel = true;
        } else {
          let _sb_stage = _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p);
          let _sb_tick = Number(_sb_srv.tickCount);
          let _sb_cnt = _sb_countNearHostiles(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_tick);
          if (_sb_cnt >= _sb_stage.mobCap) {
            _sb_shouldCancel = true;
          } else {
            _sb_hostileCacheCount = _sb_cnt + 1;
          }
        }
      } else if (!_sb_isMobAllowedForDay(_sb_eid, _sb_dayNum)) {
        _sb_shouldCancel = true;
      }
      if (!_sb_shouldCancel && _sb_dayNum < 15) {
        _sb_disarmEarlyGunMob(_sb_ent, _sb_dayNum);
        _sb_srv.scheduleInTicks(2, () => {
          try {
            if (_sb_ent && _sb_ent.isAlive()) {
              _sb_disarmEarlyGunMob(_sb_ent, _sb_dayNum);
            }
          } catch (_eD2) {}
        });
      }
    }
  } catch (_eSp) {
    console.warn("[StarfallBastion] Spawn gate error: " + _eSp);
  }
  if (_sb_shouldCancel) {
    _sb_ev.cancel();
  }
});

let _sb_activeBossSlots = [false, false, false];
let _sb_eliteNamesZh = {
  "mutantmonsters:mutant_zombie": "特感・突變巨屍",
  "mutantmonsters:mutant_skeleton": "特感・突變骸骨射手",
  "mutantmonsters:mutant_creeper": "特感・突變苦力怕",
  "mutantmonsters:mutant_enderman": "特感・突變終界使",
  "undead_revamp2:thehunter": "特感・嗜血獵手",
  "undead_revamp2:thespitter": "特感・腐蝕噴吐者",
  "undead_revamp2:bomber": "特感・自爆屍鬼",
  "undead_revamp2:theheavy": "特感・重裝狂屍",
  "undead_revamp2:bigsucker": "特感・巨型吸噬者",
  "undead_revamp2:thebeartamer": "特感・馴獸重屍",
  "undead_revamp2:thehorrors": "特感・極懼異體",
  "undead_revamp2:theimmortal": "特感・不朽腐屍"
};

function _sb_isSpecialInfected(_sb_ent) {
  if (!_sb_ent || !_sb_ent.isAlive()) return false;
  let _sb_livingCls = Java.loadClass("net.minecraft.world.entity.LivingEntity");
  if (!(_sb_ent instanceof _sb_livingCls)) return false;
  let _sb_t = String(_sb_ent.type);
  if (_sb_t.indexOf("mutantmonsters:") === 0) return true;
  if (_sb_t.indexOf("undead_revamp2:") === 0) {
    if (_sb_t === "undead_revamp2:propball_1" || _sb_t === "undead_revamp2:crackleball" || _sb_t === "undead_revamp2:weakspot") {
      return false;
    }
    return true;
  }
  if (_sb_ent.tags && _sb_ent.tags.contains("sb_apex_boss")) return true;
  try {
    let _sb_monCls = Java.loadClass("net.minecraft.world.entity.monster.Monster");
    if ((_sb_ent instanceof _sb_monCls) && Number(_sb_ent.getMaxHealth()) >= 60.0) return true;
  } catch (_e) {}
  return false;
}

function _sb_updateEliteBossbars(_sb_srv, _sb_lvl) {
  let _sb_cbe = _sb_srv.getCustomBossEvents();
  let _sb_RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
  let _sb_Comp = Java.loadClass("net.minecraft.network.chat.Component");
  let _sb_Color = Java.loadClass("net.minecraft.world.BossEvent$BossBarColor");
  let _sb_Overlay = Java.loadClass("net.minecraft.world.BossEvent$BossBarOverlay");
  let _sb_ArrayList = Java.loadClass("java.util.ArrayList");

  let _sb_players = _sb_srv.players;
  if (!_sb_players || _sb_players.size() === 0) {
    for (let _s = 0; _s < 3; _s++) {
      if (_sb_activeBossSlots[_s]) {
        let _oldBar = _sb_cbe.get(_sb_RL.parse("starfall:elite_" + _s));
        if (_oldBar) {
          _oldBar.removeAllPlayers();
          _sb_cbe.remove(_oldBar);
        }
        _sb_activeBossSlots[_s] = false;
      }
    }
    return;
  }

  let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
  let _sb_seenIds = {};
  let _sb_candidates = [];

  for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
    let _pl = _sb_players.get(_pi);
    if (!_pl || _pl.isSpectator()) continue;
    if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
    let _px = Number(_pl.x);
    let _py = Number(_pl.y);
    let _pz = Number(_pl.z);
    let _box = new _sb_AABB(_px - 48, _py - 24, _pz - 48, _px + 48, _py + 32, _pz + 48);
    let _list = _sb_lvl.getEntitiesWithin(_box);
    for (let _ei = 0; _ei < _list.size(); _ei++) {
      let _ent = _list.get(_ei);
      if (!_sb_isSpecialInfected(_ent)) continue;
      let _uid = String(_ent.uuid);
      if (_sb_seenIds[_uid]) continue;
      _sb_seenIds[_uid] = true;
      let _dx = Number(_ent.x) - _px;
      let _dy = Number(_ent.y) - _py;
      let _dz = Number(_ent.z) - _pz;
      _sb_candidates.push({ ent: _ent, distSq: _dx * _dx + _dy * _dy + _dz * _dz });
    }
  }

  _sb_candidates.sort((a, b) => a.distSq - b.distSq);

  for (let _slot = 0; _slot < 3; _slot++) {
    let _barRl = _sb_RL.parse("starfall:elite_" + _slot);
    if (_slot < _sb_candidates.length) {
      let _mob = _sb_candidates[_slot].ent;
      let _typeId = String(_mob.type);
      let _label = _sb_eliteNamesZh[_typeId] || ("特感威脅・" + String(_mob.displayName ? _mob.displayName.getString() : _typeId));
      let _rawHp = Number(_mob.health);
      let _rawMax = Number(_mob.maxHealth);
      if (!isFinite(_rawHp) || !isFinite(_rawMax) || _rawMax <= 0) continue;
      let _hp = Math.max(0, Math.round(_rawHp));
      let _maxHp = Math.max(1, Math.round(_rawMax));
      let _isRed = (_mob.tags && _mob.tags.contains("sb_apex_boss")) || _maxHp >= 120;
      let _prefix = _isRed ? "§c§l" : "§d§l";
      let _titleComp = _sb_Comp.literal(_prefix + _label + " §f(" + _hp + "/" + _maxHp + ")");

      let _bar = _sb_cbe.get(_barRl);
      if (!_bar) {
        _bar = _sb_cbe.create(_barRl, _titleComp);
      } else {
        _bar.setName(_titleComp);
      }
      _bar.setColor(_isRed ? _sb_Color.RED : _sb_Color.PURPLE);
      _bar.setOverlay(_sb_Overlay.NOTCHED_10);
      _bar.setMax(_maxHp);
      _bar.setValue(_hp);
      _bar.setVisible(true);

      let _nearList = new _sb_ArrayList();
      let _mx = Number(_mob.x);
      let _my = Number(_mob.y);
      let _mz = Number(_mob.z);
      for (let _pj = 0; _pj < _sb_players.size(); _pj++) {
        let _pl2 = _sb_players.get(_pj);
        if (!_pl2 || _pl2.isSpectator()) continue;
        let _dx2 = Number(_pl2.x) - _mx;
        let _dy2 = Number(_pl2.y) - _my;
        let _dz2 = Number(_pl2.z) - _mz;
        if (_dx2 * _dx2 + _dy2 * _dy2 + _dz2 * _dz2 <= 52 * 52) {
          _nearList.add(_pl2);
        }
      }
      _bar.setPlayers(_nearList);
      _sb_activeBossSlots[_slot] = true;
    } else if (_sb_activeBossSlots[_slot]) {
      let _old2 = _sb_cbe.get(_barRl);
      if (_old2) {
        _old2.removeAllPlayers();
        _sb_cbe.remove(_old2);
      }
      _sb_activeBossSlots[_slot] = false;
    }
  }
}

function _sb_updateCoreBossbar(_sb_srv, _sb_p) {
  let _sb_cbe = _sb_srv.getCustomBossEvents();
  let _sb_RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
  let _sb_Comp = Java.loadClass("net.minecraft.network.chat.Component");
  let _sb_Color = Java.loadClass("net.minecraft.world.BossEvent$BossBarColor");
  let _sb_Overlay = Java.loadClass("net.minecraft.world.BossEvent$BossBarOverlay");
  let _sb_ArrayList = Java.loadClass("java.util.ArrayList");

  let _sb_coreRl = _sb_RL.parse("starfall:bastion_core");
  let _sb_hp = _sb_p.getInt("sb_core_hp");
  let _sb_maxHp = Math.max(1, _sb_p.getInt("sb_core_max_hp"));
  let _sb_paused = _sb_p.getBoolean("sb_paused");
  let _sb_ratio = _sb_hp / _sb_maxHp;

  let _sb_titleText = "";
  let _sb_color = _sb_Color.GREEN;
  if (_sb_paused) {
    _sb_titleText = "§b星殞堡壘核心 §7[備戰暫停中] §fHP: " + _sb_hp + " / " + _sb_maxHp;
    _sb_color = _sb_Color.BLUE;
  } else if (_sb_ratio <= 0.3) {
    _sb_titleText = "§c§l星殞堡壘核心 [危急!] §fHP: " + _sb_hp + " / " + _sb_maxHp;
    _sb_color = _sb_Color.RED;
  } else if (_sb_ratio <= 0.6) {
    _sb_titleText = "§e星殞堡壘核心 §fHP: " + _sb_hp + " / " + _sb_maxHp;
    _sb_color = _sb_Color.YELLOW;
  } else {
    _sb_titleText = "§a星殞堡壘核心 §fHP: " + _sb_hp + " / " + _sb_maxHp;
    _sb_color = _sb_Color.GREEN;
  }

  let _sb_titleComp = _sb_Comp.literal(_sb_titleText);
  let _sb_bar = _sb_cbe.get(_sb_coreRl);
  if (!_sb_bar) {
    _sb_bar = _sb_cbe.create(_sb_coreRl, _sb_titleComp);
  } else {
    _sb_bar.setName(_sb_titleComp);
  }
  _sb_bar.setColor(_sb_color);
  _sb_bar.setOverlay(_sb_Overlay.NOTCHED_10);
  _sb_bar.setMax(_sb_maxHp);
  _sb_bar.setValue(Math.max(0, Math.min(_sb_maxHp, _sb_hp)));
  _sb_bar.setVisible(true);

  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_nearList = new _sb_ArrayList();
  let _sb_players = _sb_srv.players;
  for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
    let _pl = _sb_players.get(_pi);
    if (!_pl) continue;
    if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
    let _dx = Number(_pl.x) - _sb_cx;
    let _dz = Number(_pl.z) - _sb_cz;
    if ((_dx * _dx + _dz * _dz) <= (112 * 112)) {
      _sb_nearList.add(_pl);
    }
  }
  _sb_bar.setPlayers(_sb_nearList);
}

function _sb_updateThreatBossbar(_sb_srv, _sb_overworld, _sb_p, _sb_capInfo) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  let _sb_info = _sb_capInfo || _sb_enforceStageMobCap(_sb_srv, _sb_overworld, _sb_p);
  let _sb_cbe = _sb_srv.getCustomBossEvents();
  let _sb_RL = Java.loadClass("net.minecraft.resources.ResourceLocation");
  let _sb_Comp = Java.loadClass("net.minecraft.network.chat.Component");
  let _sb_Color = Java.loadClass("net.minecraft.world.BossEvent$BossBarColor");
  let _sb_Overlay = Java.loadClass("net.minecraft.world.BossEvent$BossBarOverlay");
  let _sb_ArrayList = Java.loadClass("java.util.ArrayList");

  let _sb_rl = _sb_RL.parse("starfall:bastion_threat");
  let _sb_paused = _sb_p.getBoolean("sb_paused");
  let _sb_day = _sb_info.dayNum;
  let _sb_st = _sb_info.stage;
  let _sb_cnt = _sb_info.count;
  let _sb_cap = Math.max(1, _sb_info.cap);
  let _sb_isBloodMoon = (!_sb_paused && _sb_info.isNight && (_sb_day % 5 === 0));

  let _sb_quota = _sb_p.getInt("sb_night_quota") || _sb_getEffectiveNightQuota(_sb_day, _sb_srv, _sb_p);
  let _sb_spawnedN = _sb_p.getInt("sb_night_spawned");
  let _sb_remSpawn = Math.max(0, _sb_quota - _sb_spawnedN);
  let _sb_remTotal = _sb_cnt + _sb_remSpawn;
  let _sb_nightCleared = (_sb_info.isNight && _sb_spawnedN >= _sb_quota && _sb_cnt === 0);

  let _sb_phaseStr = _sb_paused ? "§b備戰暫停" : (_sb_nightCleared ? "§a今夜已清空!" : (_sb_isBloodMoon ? "§c§l血月屍潮!" : (_sb_info.isNight ? "§d夜間防衛" : "§a白天整備")));
  let _sb_color = _sb_Color.WHITE;
  if (_sb_paused) {
    _sb_color = _sb_Color.BLUE;
  } else if (_sb_nightCleared) {
    _sb_color = _sb_Color.GREEN;
  } else if (_sb_isBloodMoon || (_sb_info.isNight && _sb_cnt >= _sb_cap)) {
    _sb_color = _sb_Color.RED;
  } else if (_sb_info.isNight) {
    _sb_color = _sb_Color.PURPLE;
  }

  let _sb_scaleNote = (_sb_st.playerCount && _sb_st.playerCount > 1) ? (" §7(" + _sb_st.playerCount + "人 " + _sb_st.quotaMult + "×)") : "";
  let _sb_barMax = _sb_info.isNight ? Math.max(1, _sb_quota) : _sb_cap;
  let _sb_barVal = _sb_info.isNight ? Math.max(0, Math.min(_sb_barMax, _sb_remTotal)) : Math.max(0, Math.min(_sb_cap, _sb_cnt));
  let _sb_title = _sb_info.isNight
    ? ("§fDay " + _sb_day + " [" + _sb_phaseStr + "§f] §bS" + _sb_st.id + _sb_scaleNote + " §7| §e場上: §f" + _sb_cnt + " §7| §c今夜剩餘: §f" + _sb_remTotal + "/" + _sb_quota)
    : ("§fDay " + _sb_day + " [" + _sb_phaseStr + "§f] §bS" + _sb_st.id + " " + _sb_st.name + _sb_scaleNote + " §7| §e周邊: §f" + _sb_cnt);
  let _sb_titleComp = _sb_Comp.literal(_sb_title);
  let _sb_bar = _sb_cbe.get(_sb_rl);
  if (!_sb_bar) {
    _sb_bar = _sb_cbe.create(_sb_rl, _sb_titleComp);
  } else {
    _sb_bar.setName(_sb_titleComp);
  }
  _sb_bar.setColor(_sb_color);
  _sb_bar.setOverlay(_sb_Overlay.NOTCHED_10);
  _sb_bar.setMax(_sb_barMax);
  _sb_bar.setValue(_sb_barVal);
  _sb_bar.setVisible(true);

  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_nearList = new _sb_ArrayList();
  let _sb_players = _sb_srv.players;
  for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
    let _pl = _sb_players.get(_pi);
    if (!_pl) continue;
    if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
    let _dx = Number(_pl.x) - _sb_cx;
    let _dz = Number(_pl.z) - _sb_cz;
    if ((_dx * _dx + _dz * _dz) <= (112 * 112)) {
      _sb_nearList.add(_pl);
    }
  }
  _sb_bar.setPlayers(_sb_nearList);
}

let _sb_hudInited = false;
let _sb_lastHudKey = "";

function _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p) {
  let _sb_dayTime = Number(_sb_overworld.dayTime());
  let _sb_dayNum = Math.floor(_sb_dayTime / 24000) + 1;
  let _sb_isNight = (_sb_dayTime % 24000) >= 12000;
  let _sb_paused = _sb_p.getBoolean("sb_paused");
  let _sb_victory = _sb_p.getBoolean("sb_victory");
  let _sb_diff = String(_sb_p.getString("sb_difficulty") || "standard").toLowerCase();
  let _sb_wState = String(_sb_p.getString("sb_weather_state") || "calm");

  let _sb_diffZh = { relaxed: "輕鬆", standard: "標準", nightmare: "惡夢", apocalypse: "天啟" }[_sb_diff] || "標準";
  let _sb_diffColor = { relaxed: "green", standard: "aqua", nightmare: "gold", apocalypse: "dark_red" }[_sb_diff] || "aqua";

  let _sb_wText = "晴朗平靜";
  let _sb_wColor = "green";
  if (_sb_wState === "acid_storm") {
    _sb_wText = "末日酸雨"; _sb_wColor = "dark_green";
  } else if (_sb_wState === "cyclone_wind") {
    _sb_wText = "旋風氣旋"; _sb_wColor = "aqua";
  } else if (_sb_wState === "dense_fog") {
    _sb_wText = "濃霧沙塵"; _sb_wColor = "gray";
  } else if (_sb_wState === "thunder_strike") {
    _sb_wText = "高壓雷暴"; _sb_wColor = "yellow";
  } else if (_sb_wState === "high_energy_storm") {
    _sb_wText = "高能風暴"; _sb_wColor = "dark_purple";
  } else if (_sb_wState === "ion_storm") {
    _sb_wText = "電離風暴"; _sb_wColor = "aqua";
  } else if (_sb_overworld.isThundering()) {
    _sb_wText = "雷暴雨"; _sb_wColor = "dark_purple";
  } else if (_sb_overworld.isRaining()) {
    _sb_wText = "降雨"; _sb_wColor = "blue";
  } else if (!_sb_paused && _sb_isNight && (_sb_dayNum % 5 === 0)) {
    _sb_wText = "血月屍潮!"; _sb_wColor = "red";
  } else if (_sb_isNight) {
    _sb_wText = "夜間警戒"; _sb_wColor = "blue";
  }

  let _sb_tod = _sb_dayTime % 24000;
  let _sb_phaseText = _sb_victory ? "已通關!" : (_sb_paused ? "備戰暫停" : ((_sb_isNight || _sb_overworld.isRaining()) ? "夜間防衛" : "白天整備"));
  let _sb_phaseColor = _sb_victory ? "gold" : (_sb_paused ? "yellow" : ((_sb_isNight || _sb_overworld.isRaining()) ? "red" : "green"));
  let _sb_cdStr = "";
  if (_sb_isNight && !_sb_paused) {
    let _sb_remSec = Math.max(0, Math.ceil((24000 - _sb_tod) / 20));
    let _sb_mm = Math.floor(_sb_remSec / 60);
    let _sb_ss = _sb_remSec % 60;
    _sb_cdStr = (_sb_mm < 10 ? "0" : "") + _sb_mm + ":" + (_sb_ss < 10 ? "0" : "") + _sb_ss;
    if (_sb_remSec > 0 && _sb_remSec <= 60) {
      _sb_srv.runCommandSilent('title @a actionbar {"text":"【黎明倒數】距離天亮還有 ' + _sb_cdStr + ' — 守住防線！","color":"yellow"}');
    }
  }
  let _sb_timeSuffix = _sb_isNight ? " (夜)" : " (日)";
  let _sb_pSpec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _sb_pBlk = (_sb_pSpec.lv > 0 && _sb_p.getInt("sb_power_blackout_until") > _sb_srv.tickCount);
  let _sb_pStr = (_sb_pSpec.lv <= 0) ? "Lv0 未建" : (_sb_pBlk ? "斷電!" : ("Lv" + _sb_pSpec.lv + " " + _sb_pSpec.kw + "kW"));
  let _sb_dirArr = _sb_getNightAttackDirs(_sb_p, _sb_dayNum, null, false);
  let _sb_dirStr = _sb_dirArr.map(function(d) { return _sb_dirZh(d).replace("側", ""); }).join("");

  let _sb_key = _sb_wText + "|" + _sb_dayNum + "|" + _sb_isNight + "|" + _sb_diff + "|" + _sb_phaseText + "|" + _sb_cdStr + "|" + _sb_pStr + "|" + _sb_dirStr;
  if (_sb_hudInited && _sb_key === _sb_lastHudKey) return;

  if (!_sb_hudInited) {
    _sb_srv.runCommandSilent("scoreboard objectives remove sb_hud");
    _sb_srv.runCommandSilent('scoreboard objectives add sb_hud dummy {"text":"★ 星殞堡壘 ★","color":"aqua","bold":true}');
    _sb_srv.runCommandSilent("scoreboard objectives modify sb_hud numberformat blank");
    _sb_srv.runCommandSilent("scoreboard objectives setdisplay sidebar sb_hud");
    _sb_hudInited = true;
  }

  _sb_srv.runCommandSilent("scoreboard players reset * sb_hud");
  if (_sb_cdStr) {
    _sb_srv.runCommandSilent("scoreboard players set sb_cd sb_hud 7");
    _sb_srv.runCommandSilent('scoreboard players display name sb_cd sb_hud {"text":"黎明倒數: ' + _sb_cdStr + '","color":"gold","bold":true}');
  }
  _sb_srv.runCommandSilent("scoreboard players set sb_w sb_hud 6");
  _sb_srv.runCommandSilent('scoreboard players display name sb_w sb_hud {"text":"天候: ' + _sb_wText + '","color":"' + _sb_wColor + '"}');
  _sb_srv.runCommandSilent("scoreboard players set sb_d sb_hud 5");
  _sb_srv.runCommandSilent('scoreboard players display name sb_d sb_hud {"text":"天數: Day ' + _sb_dayNum + _sb_timeSuffix + '","color":"' + (_sb_isNight ? "blue" : "yellow") + '"}');
  _sb_srv.runCommandSilent("scoreboard players set sb_pow sb_hud 4");
  _sb_srv.runCommandSilent('scoreboard players display name sb_pow sb_hud {"text":"電網: ' + _sb_pStr + '","color":"' + (_sb_pBlk ? "red" : "green") + '"}');
  _sb_srv.runCommandSilent("scoreboard players set sb_dir sb_hud 3");
  _sb_srv.runCommandSilent('scoreboard players display name sb_dir sb_hud {"text":"敵襲方位: ' + _sb_dirStr + '","color":"light_purple"}');
  _sb_srv.runCommandSilent("scoreboard players set sb_diff sb_hud 2");
  _sb_srv.runCommandSilent('scoreboard players display name sb_diff sb_hud {"text":"難度: ' + _sb_diffZh + '","color":"' + _sb_diffColor + '"}');
  _sb_srv.runCommandSilent("scoreboard players set sb_st sb_hud 1");
  _sb_srv.runCommandSilent('scoreboard players display name sb_st sb_hud {"text":"階段: ' + _sb_phaseText + '","color":"' + _sb_phaseColor + '"}');

  _sb_lastHudKey = _sb_key;
}

function _sb_citadelAATick(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_victory")) return;
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");
  if (_sb_p.getInt("sb_citadel_version") >= 2 && _sb_countIntactShieldPylons(_sb_p, _sb_overworld) === 0) {
    if (!_sb_p.getBoolean("sb_citadel_aa_offline_msg")) {
      let _pls = _sb_srv.players;
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _dx = Number(_pl.x) - _rx;
        let _dz = Number(_pl.z) - _rz;
        if ((_dx * _dx + _dz * _dz) <= (240 * 240) && Number(_pl.y) > (_ry + 18)) {
          _sb_p.putBoolean("sb_citadel_aa_offline_msg", true);
          _sb_srv.tell("§a[防空癱瘓] 主堡護盾雷射塔全毀，防空火網已離線！");
          break;
        }
      }
    }
    return;
  }
  let _sb_rx = _rx;
  let _sb_ry = _ry;
  let _sb_rz = _rz;

  let _sb_boxClass = Java.loadClass("net.minecraft.world.phys.AABB");
  let _sb_aaBox = new _sb_boxClass(_sb_rx - 240, _sb_ry - 64, _sb_rz - 240, _sb_rx + 240, _sb_ry + 256, _sb_rz + 240);
  let _sb_ents = _sb_overworld.getEntitiesWithin(_sb_aaBox);

  let _sb_aaMobCount = 0;
  for (let _sb_c = 0; _sb_c < _sb_ents.size(); _sb_c++) {
    let _sb_ce = _sb_ents.get(_sb_c);
    if (_sb_ce && _sb_ce.tags && _sb_ce.tags.contains("sb_citadel_aa")) {
      _sb_aaMobCount++;
    }
  }

  let _sb_aaTypes = ["minecraft:phantom", "minecraft:blaze"];
  for (let _sb_i = 0; _sb_i < _sb_ents.size(); _sb_i++) {
    let _sb_ent = _sb_ents.get(_sb_i);
    if (!_sb_ent || !_sb_ent.isAlive()) continue;
    let _sb_etype = String(_sb_ent.type);
    let _sb_isPlayer = _sb_etype === "minecraft:player" || (typeof _sb_ent.isPlayer === "function" && _sb_ent.isPlayer());
    let _sb_isAircraft = (
      _sb_etype.indexOf("superbwarfare:") === 0 ||
      _sb_etype.indexOf("fcp:") === 0
    );
    if (!_sb_isPlayer && !_sb_isAircraft) continue;
    if (_sb_isPlayer && typeof _sb_ent.isSpectator === "function" && _sb_ent.isSpectator()) continue;

    let _sb_dx = Number(_sb_ent.x) - (_sb_rx + 0.5);
    let _sb_dz = Number(_sb_ent.z) - (_sb_rz + 0.5);
    if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) > (240 * 240)) continue;
    if (Number(_sb_ent.y) <= (_sb_ry + 18)) continue;

    if (_sb_isPlayer) {
      _sb_ent.tell("§4[主堡防空網] §c警告！已闖入敵方異變主堡 240 格高空防空警戒區（高於主堡 +18 格），防空砲火攔截中！");
    } else {
      _sb_srv.tell("§4[主堡防空網] §c防空雷達鎖定高空載具 (" + _sb_etype + ")，高射火網開火攔截！");
    }

    let _sb_vecClass = Java.loadClass("net.minecraft.world.phys.Vec3");
    _sb_ent.setDeltaMovement(new _sb_vecClass(0, -1.2, 0));
    _sb_ent.hurtMarked = true;
    try {
      _sb_ent.attack(4.0);
    } catch (_sb_hurtErr) {}
    try {
      let _sb_bolt = _sb_overworld.createEntity("minecraft:lightning_bolt");
      if (_sb_bolt) {
        _sb_bolt.setPosition(Number(_sb_ent.x), Number(_sb_ent.y), Number(_sb_ent.z));
        _sb_bolt.setVisualOnly(true);
        _sb_bolt.spawn();
      }
    } catch (_sb_boltErr) {}

    for (let _sb_k = 0; _sb_k < 2 && _sb_aaMobCount < 6; _sb_k++) {
      let _sb_aaMob = _sb_overworld.createEntity(_sb_aaTypes[_sb_k]);
      if (_sb_aaMob) {
        _sb_aaMob.setPosition(
          Number(_sb_ent.x) + (_sb_k === 0 ? 4 : -4),
          Number(_sb_ent.y) + 2,
          Number(_sb_ent.z) + (_sb_k === 0 ? -4 : 4)
        );
        _sb_aaMob.addTag("sb_citadel_aa");
        _sb_aaMob.spawn();
        _sb_aaMobCount++;
      }
    }

    _sb_p.putInt("sb_aa_interceptions", _sb_p.getInt("sb_aa_interceptions") + 1);
  }
}

ServerEvents.loaded(_sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_p = _sb_srv.persistentData;
    _sb_ensureDefaults(_sb_p);
    console.info("[StarfallBastion] Core controller v0.22.0 loaded. diff=" + _sb_p.getString("sb_difficulty"));
  } catch (_sb_err) {
    console.error("[StarfallBastion] Core init error: " + _sb_err);
  }
});

function _sb_replyTarget(_sb_target, _sb_msg) {
  if (_sb_target && typeof _sb_target.tell === "function") {
    _sb_target.tell(_sb_msg);
  } else {
    console.info("[StarfallBastion] " + String(_sb_msg).replace(/§./g, ""));
  }
}

function _sb_syncPlayerPrepMode(_sb_srv, _sb_pl, _sb_paused) {
  try {
    if (_sb_pl.isCreative() || _sb_pl.isSpectator()) return;
    let _sb_pname = String(_sb_pl.scoreboardName);
    let _sb_curMode = "";
    try {
      _sb_curMode = String(_sb_pl.gameMode.getGameModeForPlayer().getName()).toLowerCase();
    } catch (_sb_modeErr) {
      _sb_curMode = _sb_pl.persistentData.getBoolean("sb_in_adventure") ? "adventure" : "survival";
    }
    if (_sb_paused) {
      if (_sb_curMode !== "adventure") {
        _sb_srv.runCommandSilent("gamemode adventure " + _sb_pname);
        _sb_pl.persistentData.putBoolean("sb_in_adventure", true);
      }
    } else {
      if (_sb_curMode === "adventure") {
        _sb_srv.runCommandSilent("gamemode survival " + _sb_pname);
        _sb_pl.persistentData.putBoolean("sb_in_adventure", false);
      }
    }
  } catch (_sb_gmErr) {
    console.warn("[StarfallBastion] Prep gamemode sync error: " + _sb_gmErr);
  }
}

function _sb_isHostileMob(_sb_ent) {
  if (!_sb_ent) return false;
  let _sb_mobClass = Java.loadClass("net.minecraft.world.entity.monster.Monster");
  if (!(_sb_ent instanceof _sb_mobClass)) return false;
  let _sb_eid = String(_sb_ent.type);
  if (_sb_eid.indexOf("tacz_turrets:") !== -1 || _sb_eid.indexOf("recruits:") !== -1 || _sb_eid.indexOf("easy_npc:") !== -1) return false;
  return true;
}

function _sb_isFriendlyDefender(_sb_ent) {
  if (!_sb_ent) return false;
  let _eid = String(_sb_ent.type || "");
  if (
    _eid.indexOf("recruits:") === 0 ||
    _eid.indexOf("easy_npc:") === 0 ||
    _eid.indexOf("tacz_turrets:") === 0 ||
    _eid === "minecraft:villager" ||
    _eid === "minecraft:iron_golem"
  ) {
    return true;
  }
  try {
    if (_sb_ent.tags && (_sb_ent.tags.contains("sb_base_guard") || _sb_ent.tags.contains("sb_hired_guard") || _sb_ent.tags.contains("sb_support_mech") || _sb_ent.tags.contains("sb_lane_friendly"))) {
      return true;
    }
  } catch (_eTag) {}
  return false;
}

function _sb_entityScoreKey(_sb_ent) {
  if (!_sb_ent) return "";
  try { if (typeof _sb_ent.getScoreboardName === "function") return String(_sb_ent.getScoreboardName()); } catch (_eSk1) {}
  try { if (_sb_ent.scoreboardName) return String(_sb_ent.scoreboardName); } catch (_eSk2) {}
  try { if (typeof _sb_ent.getStringUUID === "function") return String(_sb_ent.getStringUUID()); } catch (_eSk3) {}
  try { if (_sb_ent.uuid) return String(_sb_ent.uuid); } catch (_eSk4) {}
  return "";
}

function _sb_ensureAlliesTeam(_sb_srv, _sb_memberName) {
  if (!_sb_srv) return;
  try {
    let _sb = _sb_srv.getScoreboard();
    if (!_sb && _sb_srv.overworld()) _sb = _sb_srv.overworld().getScoreboard();
    if (!_sb) return;
    let _team = _sb.getPlayerTeam("sb_allies");
    if (!_team) {
      _team = _sb.addPlayerTeam("sb_allies");
      _team.setAllowFriendlyFire(false);
      try {
        let _Coll = Java.loadClass("net.minecraft.world.scores.Team$CollisionRule");
        _team.setCollisionRule(_Coll.PUSH_OTHER_TEAMS);
      } catch (_eCol) {}
    } else if (_team.isAllowFriendlyFire()) {
      _team.setAllowFriendlyFire(false);
    }
    if (_sb_memberName) {
      let _mStr = String(_sb_memberName);
      _sb.addPlayerToTeam(_mStr, _team);
      if (!_sb.getPlayersTeam(_mStr)) {
        _sb_srv.runCommandSilent("team join sb_allies " + _mStr);
      }
    }
  } catch (_eTeam) {
    console.warn("[StarfallBastion] AlliesTeam err: " + _eTeam);
  }
}

function _sb_ensureAllPlayersAllied(_sb_srv) {
  if (!_sb_srv || !_sb_srv.players) return;
  try {
    for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
      let _pl = _sb_srv.players.get(_pi);
      if (_pl) _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_pl));
    }
  } catch (_eAllPl) {}
}

function _sb_clearGuardAggroOnPlayers(_sb_srv, _sb_lvl, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_pl) return;
  try {
    _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_sb_pl));
    let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _px = Number(_sb_pl.x);
    let _py = Number(_sb_pl.y);
    let _pz = Number(_sb_pl.z);
    let _list = _sb_lvl.getEntitiesWithin(new _AABB(_px - 64, _py - 24, _pz - 64, _px + 64, _py + 32, _pz + 64));
    for (let _i = 0; _i < _list.size(); _i++) {
      let _ent = _list.get(_i);
      if (!_ent || !_ent.isAlive()) continue;
      if (String(_ent.type || "").indexOf("recruits:") === 0 || _sb_isFriendlyDefender(_ent)) {
        _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_ent));
        let _curT = null;
        try { _curT = _ent.getTarget(); } catch (_eGt) {}
        if (_curT != null && (String(_curT.type || "") === "minecraft:player" || _sb_isFriendlyDefender(_curT))) {
          try { _ent.setTarget(null); } catch (_eCt) {}
        }
        try { if (typeof _ent.setLastHurtByMob === "function") _ent.setLastHurtByMob(null); } catch (_eCm) {}
        try { if (typeof _ent.setLastHurtByPlayer === "function") _ent.setLastHurtByPlayer(null); } catch (_eCp) {}
      }
    }
  } catch (_eCga) {}
}

EntityEvents.beforeHurt(_sb_ev => {
  let _sb_shouldCancel = false;
  try {
    let _vic = _sb_ev.entity;
    let _src = _sb_ev.source;
    if (!_vic || !_src) return;
    let _att = null;
    try { _att = _src.actual || _src.player; } catch (_eSa) {}
    if (!_att) {
      let _imm = null;
      try { _imm = _src.immediate; } catch (_eSi) {}
      if (_imm) {
        try {
          if (typeof _imm.getOwner === "function") _att = _imm.getOwner();
        } catch (_eSo) {}
        if (!_att) _att = _imm;
      }
    }
    if (!_att) return;

    let _vicIsPl = (String(_vic.type || "") === "minecraft:player");
    let _attIsPl = (String(_att.type || "") === "minecraft:player");
    let _vicFr = _sb_isFriendlyDefender(_vic);
    let _attFr = _sb_isFriendlyDefender(_att);

    if (_vicFr && (_attIsPl || _attFr)) {
      _sb_ev.setDamage(0.0);
      _sb_shouldCancel = true;
      try { if (typeof _vic.setTarget === "function") _vic.setTarget(null); } catch (_eV1) {}
      try { if (typeof _vic.setLastHurtByMob === "function") _vic.setLastHurtByMob(null); } catch (_eV2) {}
      try { if (typeof _vic.setLastHurtByPlayer === "function") _vic.setLastHurtByPlayer(null); } catch (_eV3) {}
    } else if ((_vicIsPl && _attIsPl && _vic !== _att) || (_vicIsPl && _attFr)) {
      _sb_ev.setDamage(0.0);
      _sb_shouldCancel = true;
      if (_attFr) {
        try { if (typeof _att.setTarget === "function") _att.setTarget(null); } catch (_eT1) {}
        try { if (typeof _att.setLastHurtByMob === "function") _att.setLastHurtByMob(null); } catch (_eT2) {}
        try { if (typeof _att.setLastHurtByPlayer === "function") _att.setLastHurtByPlayer(null); } catch (_eT2p) {}
        try { if (typeof _att.setAggroState === "function") _att.setAggroState(1); } catch (_eT3) {}
      }
    }
  } catch (_eBH) {}
  if (_sb_shouldCancel) {
    _sb_ev.cancel();
  }
});

EntityEvents.death(_sb_ev => {
  try {
    let _ent = _sb_ev.entity;
    let _srv = _sb_ev.server;
    if (!_ent || !_srv || !_ent.tags || !_ent.tags.contains("sb_hired_guard")) return;
    let _uStr = String(_ent.uuid || "").trim();
    let _uNoDash = _uStr.replace(/-/g, "");
    if (_uNoDash) {
      _srv.persistentData.putBoolean("sb_hired_dead_" + _uNoDash, true);
    }
    let _role = _sb_resolveHiredRoleFromEntity(_ent);
    let _ownerKey = "";
    let _tIter = _ent.tags.iterator();
    while (_tIter.hasNext()) {
      let _tg = String(_tIter.next());
      if (_tg.indexOf("sb_hired_owner_") === 0) {
        _ownerKey = _tg.substring("sb_hired_owner_".length);
        break;
      }
    }
    if (_ownerKey && _srv.players) {
      for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
        let _pl = _srv.players.get(_pi);
        if (!_pl) continue;
        if (String(_pl.uuid).replace(/-/g, "") === _ownerKey) {
          let _csv = String(_pl.persistentData.getString("sb_hired_uuids_" + _role) || "");
          if (_csv) {
            let _kept = [];
            let _arr = _csv.split(",");
            for (let _i = 0; _i < _arr.length; _i++) {
              let _s = String(_arr[_i] || "").trim();
              if (_s && _s !== _uStr) _kept.push(_s);
            }
            _pl.persistentData.putString("sb_hired_uuids_" + _role, _kept.join(","));
          }
          _pl.tell("§c[衛隊陣亡] §f你的 1 名個人護衛已陣亡，可回司令官處補編！");
          break;
        }
      }
    }
  } catch (_eDeathG) {}
});

function _sb_purgePrepMobs(_sb_overworld, _sb_cx, _sb_cz) {
  if (!_sb_overworld) return;
  try {
    let _sb_boxClass = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_scanBox = new _sb_boxClass(_sb_cx - 128, -64, _sb_cz - 128, _sb_cx + 128, 320, _sb_cz + 128);
    let _sb_ents = _sb_overworld.getEntitiesWithin(_sb_scanBox);
    for (let _sb_i = 0; _sb_i < _sb_ents.size(); _sb_i++) {
      let _sb_ent = _sb_ents.get(_sb_i);
      if (_sb_isHostileMob(_sb_ent)) {
        if (_sb_ent.tags && (_sb_ent.tags.contains("sb_citadel_guard") || _sb_ent.tags.contains("sb_citadel_boss") || _sb_ent.tags.contains("sb_citadel_aa") || _sb_ent.tags.contains("sb_apex_boss") || _sb_ent.tags.contains("sb_lane_enemy"))) continue;
        _sb_ent.discard();
      }
    }
  } catch (_sb_purgeErr) {}
}

function _sb_applyPrepPause(_sb_srv, _sb_overworld, _sb_p, _sb_lockDayTime) {
  _sb_p.putBoolean("sb_paused", true);
  if (_sb_lockDayTime !== undefined && _sb_lockDayTime !== null) {
    _sb_p.putInt("sb_frozen_daytime", Math.floor(Number(_sb_lockDayTime)));
  } else if (!_sb_p.contains("sb_frozen_daytime")) {
    _sb_p.putInt("sb_frozen_daytime", 1000);
  }
  _sb_srv.runCommandSilent("function #pause_day_cycle:pause");
  _sb_srv.runCommandSilent("gamerule doDaylightCycle false");
  _sb_srv.runCommandSilent("gamerule doMobSpawning false");
  if (_sb_overworld) {
    _sb_overworld.setDayTime(_sb_p.getInt("sb_frozen_daytime"));
    _sb_purgePrepMobs(_sb_overworld, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_z"));
  }
  let _sb_players = _sb_srv.players;
  for (let _sb_i = 0; _sb_i < _sb_players.size(); _sb_i++) {
    _sb_syncPlayerPrepMode(_sb_srv, _sb_players.get(_sb_i), true);
  }
}

function _sb_applyPrepResume(_sb_srv, _sb_p) {
  _sb_p.putBoolean("sb_paused", false);
  _sb_p.putBoolean("sb_empty_paused", false);
  _sb_srv.runCommandSilent("gamerule doDaylightCycle true");
  _sb_srv.runCommandSilent("gamerule doMobSpawning true");
  _sb_srv.runCommandSilent("function #pause_day_cycle:resume");
  let _sb_players = _sb_srv.players;
  for (let _sb_i = 0; _sb_i < _sb_players.size(); _sb_i++) {
    _sb_syncPlayerPrepMode(_sb_srv, _sb_players.get(_sb_i), false);
  }
  _sb_srv.runCommandSilent('title @a actionbar {"text":""}');
}

function _sb_updateEmptyServerPause(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  if (!_sb_p.getBoolean("sb_started") || _sb_p.getBoolean("sb_paused")) return;
  let _sb_pCount = _sb_srv.players ? _sb_srv.players.size() : 0;
  if (_sb_pCount === 0 && _sb_p.contains("sb_test_player_count") && _sb_p.getInt("sb_test_player_count") > 0) {
    _sb_pCount = _sb_p.getInt("sb_test_player_count");
  }
  if (_sb_pCount === 0) {
    if (!_sb_p.getBoolean("sb_empty_paused")) {
      let _sb_ft = Math.floor(Number(_sb_overworld.dayTime()));
      _sb_p.putBoolean("sb_empty_paused", true);
      _sb_p.putInt("sb_empty_frozen_daytime", _sb_ft);
      _sb_srv.runCommandSilent("gamerule doDaylightCycle false");
      _sb_srv.runCommandSilent("gamerule doMobSpawning false");
      _sb_srv.runCommandSilent("function #pause_day_cycle:pause");
      console.info("[StarfallBastion] Auto-paused (0 players online) at dayTime=" + _sb_ft);
    }
    let _sb_lockT = _sb_p.getInt("sb_empty_frozen_daytime");
    if (Number(_sb_overworld.dayTime()) !== _sb_lockT) {
      _sb_overworld.setDayTime(_sb_lockT);
    }
  } else if (_sb_p.getBoolean("sb_empty_paused")) {
    _sb_p.putBoolean("sb_empty_paused", false);
    _sb_srv.runCommandSilent("gamerule doDaylightCycle true");
    _sb_srv.runCommandSilent("gamerule doMobSpawning true");
    _sb_srv.runCommandSilent("function #pause_day_cycle:resume");
    _sb_srv.tell("§b[星殞核心] §f偵測到玩家上線，已自動解除無人暫停並恢復時間流動！");
    console.info("[StarfallBastion] Resumed from empty-server auto-pause.");
  }
}

function _sb_tickCoinMagnet(_sb_srv, _sb_overworld) {
  if (!_sb_srv || !_sb_overworld) return;
  let _sb_players = _sb_srv.players;
  if (!_sb_players || _sb_players.size() === 0) return;
  try {
    let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_ItemEntCls = Java.loadClass("net.minecraft.world.entity.item.ItemEntity");
    for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
      let _pl = _sb_players.get(_pi);
      if (!_pl || !_pl.isAlive() || _pl.isSpectator()) continue;
      if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _px = Number(_pl.x);
      let _py = Number(_pl.y);
      let _pz = Number(_pl.z);
      let _box = new _sb_AABB(_px - 12, _py - 6, _pz - 12, _px + 12, _py + 6, _pz + 12);
      let _list = _sb_overworld.getEntitiesWithin(_box);
      for (let _i = 0; _i < _list.size(); _i++) {
        let _ent = _list.get(_i);
        if (!(_ent instanceof _sb_ItemEntCls) || !_ent.isAlive()) continue;
        let _st = null;
        try { _st = _ent.item; } catch (_eSt) {}
        if (!_st) {
          try { _st = _ent.getItem(); } catch (_eSt2) {}
        }
        if (!_st) continue;
        let _id = String(_st.id);
        if (_id.indexOf("lightmanscurrency:coin_") !== 0 || _id.indexOf("lightmanscurrency:coin_chocolate_") === 0) continue;
        let _dx = _px - Number(_ent.x);
        let _dy = (_py + 0.65) - Number(_ent.y);
        let _dz = _pz - Number(_ent.z);
        let _dist = Math.sqrt(_dx * _dx + _dy * _dy + _dz * _dz);
        if (_dist <= 2.2) {
          try { _ent.setNoPickUpDelay(); } catch (_eP) {}
          _ent.setPosition(_px, _py + 0.3, _pz);
        } else if (_dist > 0.05) {
          _ent.setDeltaMovement((_dx / _dist) * 0.55, (_dy / _dist) * 0.4 + 0.06, (_dz / _dist) * 0.55);
          try { _ent.hurtMarked = true; } catch (_eHm) {}
        }
      }
    }
  } catch (_eMag) {}
}

function _sb_applyCommunicatorComponents(_sb_stack) {
  if (!_sb_stack || _sb_stack.isEmpty()) return;
  try {
    let _DC = Java.loadClass("net.minecraft.core.component.DataComponents");
    let _CD = Java.loadClass("net.minecraft.world.item.component.CustomData");
    let _CMD = Java.loadClass("net.minecraft.world.item.component.CustomModelData");
    let _CT = Java.loadClass("net.minecraft.nbt.CompoundTag");
    let _ct = new _CT();
    _ct.putBoolean("sb_communicator", true);
    _sb_stack.set(_DC.CUSTOM_DATA, _CD.of(_ct));
    _sb_stack.set(_DC.CUSTOM_MODEL_DATA, new _CMD(1801));
    try { _sb_stack.remove(_DC.ENCHANTMENT_GLINT_OVERRIDE); } catch (_eRmG) {}
    _sb_stack.set(_DC.CUSTOM_NAME, Component.literal("§b§l[戰術通信機] 按住 R / 右鍵開指令輪盤"));
  } catch (_eApC) {}
}

function _sb_upgradePlayerCommunicators(_sb_pl) {
  if (!_sb_pl || !_sb_pl.inventory) return;
  try {
    let _DC = Java.loadClass("net.minecraft.core.component.DataComponents");
    let _CD = Java.loadClass("net.minecraft.world.item.component.CustomData");
    let _inv = _sb_pl.inventory;
    let _changed = false;
    let _sz = Number(_inv.getContainerSize());
    for (let _s = 0; _s < _sz; _s++) {
      let _st = _inv.getItem(_s);
      if (!_st || _st.isEmpty() || String(_st.id) !== "minecraft:echo_shard") continue;
      let _cd = _st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
      if (_cd && _cd.copyTag().getBoolean("sb_communicator")) {
        _sb_applyCommunicatorComponents(_st);
        _changed = true;
      }
    }
    if (_changed) {
      _inv.setChanged();
      if (_sb_pl.containerMenu) _sb_pl.containerMenu.broadcastChanges();
    }
  } catch (_eUpC) {}
}

function _sb_parseSnbtItem(_sb_srv, _sb_snbt) {
  if (!_sb_srv || !_sb_snbt) return null;
  try {
    let _TP = Java.loadClass("net.minecraft.nbt.TagParser");
    let _IS = Java.loadClass("net.minecraft.world.item.ItemStack");
    let _tag = _TP.parseTag(_sb_snbt);
    let _st = _IS.parseOptional(_sb_srv.registryAccess(), _tag);
    if (_st && !_st.isEmpty()) return _st;
  } catch (_ePs) {}
  return null;
}

function _sb_equipOrGiveArmor(_sb_pl, _sb_slot, _sb_stack) {
  if (!_sb_pl || !_sb_stack || _sb_stack.isEmpty()) return;
  try {
    let _cur = _sb_pl.getItemBySlot(_sb_slot);
    if (!_cur || _cur.isEmpty()) {
      _sb_pl.setItemSlot(_sb_slot, _sb_stack);
      return;
    }
  } catch (_eEqA) {}
  _sb_pl.give(_sb_stack);
}

function _sb_giveStarterKit(_sb_srv, _sb_pl, _sb_isUpgradeKit) {
  let _sb_pname = String(_sb_pl.scoreboardName);
  if (_sb_pl.inventory.find("celestech:holotablet") === -1) {
    _sb_pl.give("1x celestech:holotablet");
  }
  _sb_upgradePlayerCommunicators(_sb_pl);
  if (_sb_pl.inventory.find("minecraft:echo_shard") === -1) {
    try {
      let _comm = Item.of("minecraft:echo_shard", 1);
      _sb_applyCommunicatorComponents(_comm);
      _sb_pl.give(_comm);
    } catch (_eCm) {
      _sb_srv.runCommandSilent('give ' + _sb_pname + ' minecraft:echo_shard[minecraft:custom_model_data=1801,minecraft:custom_name=\'{"text":"[戰術通信機] 按住 R / 右鍵開指令輪盤","color":"aqua","bold":true}\',minecraft:custom_data={sb_communicator:1b}] 1');
    }
  }
  if (_sb_isUpgradeKit) {
    _sb_srv.runCommandSilent("clear " + _sb_pname + " buildinggadgets2:gadget_copy_paste");
  }
  _sb_pl.give("16x minecraft:torch");

  // Starter tactical loadout: Loaded TaCZ Glock 17, auto-equipped PASGT/IOTV + camo pants/boots, knife, tools & rations
  let _glock = _sb_parseSnbtItem(_sb_srv, '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:glock_17",GunCurrentAmmoCount:17,GunFireMode:"SEMI",HasBulletInBarrel:1b}}}');
  if (_glock) {
    _sb_pl.give(_glock);
  } else {
    _sb_srv.runCommandSilent('give ' + _sb_pname + ' tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"tacz:glock_17",GunCurrentAmmoCount:17,GunFireMode:"SEMI",HasBulletInBarrel:1b}] 1');
  }

  let _EqSlot = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
  _sb_equipOrGiveArmor(_sb_pl, _EqSlot.HEAD, Item.of("superbwarfare:us_helmet_pasgt"));
  _sb_equipOrGiveArmor(_sb_pl, _EqSlot.CHEST, Item.of("superbwarfare:us_chest_iotv"));
  let _legs = _sb_parseSnbtItem(_sb_srv, '{id:"minecraft:leather_leggings",count:1,components:{"minecraft:dyed_color":{rgb:3885618},"minecraft:custom_name":"{\\"text\\":\\"[特戰迷彩戰術褲]\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:attribute_modifiers":[{id:"starfall:tac_legs_armor",type:"minecraft:generic.armor",amount:5.0d,operation:"add_value",slot:"legs"}],"minecraft:enchantments":{levels:{"minecraft:unbreaking":2}}}}');
  if (_legs) {
    _sb_equipOrGiveArmor(_sb_pl, _EqSlot.LEGS, _legs);
  } else {
    _sb_srv.runCommandSilent('item replace entity ' + _sb_pname + ' armor.legs with minecraft:leather_leggings[minecraft:dyed_color={rgb:3885618},minecraft:custom_name=\'{"text":"[特戰迷彩戰術褲]","color":"green","bold":true}\',minecraft:attribute_modifiers=[{id:"starfall:tac_legs_armor",type:"minecraft:generic.armor",amount:5.0,operation:"add_value",slot:"legs"}],minecraft:enchantments={levels:{"minecraft:unbreaking":2}}] 1');
  }
  let _boots = _sb_parseSnbtItem(_sb_srv, '{id:"minecraft:leather_boots",count:1,components:{"minecraft:dyed_color":{rgb:2501422},"minecraft:custom_name":"{\\"text\\":\\"[軍規重裝作戰靴]\\",\\"color\\":\\"dark_aqua\\",\\"bold\\":true}","minecraft:attribute_modifiers":[{id:"starfall:tac_boots_armor",type:"minecraft:generic.armor",amount:2.0d,operation:"add_value",slot:"feet"}],"minecraft:enchantments":{levels:{"minecraft:unbreaking":2}}}}');
  if (_boots) {
    _sb_equipOrGiveArmor(_sb_pl, _EqSlot.FEET, _boots);
  } else {
    _sb_srv.runCommandSilent('item replace entity ' + _sb_pname + ' armor.feet with minecraft:leather_boots[minecraft:dyed_color={rgb:2501422},minecraft:custom_name=\'{"text":"[軍規重裝作戰靴]","color":"dark_aqua","bold":true}\',minecraft:attribute_modifiers=[{id:"starfall:tac_boots_armor",type:"minecraft:generic.armor",amount:2.0,operation:"add_value",slot:"feet"}],minecraft:enchantments={levels:{"minecraft:unbreaking":2}}] 1');
  }

  _sb_pl.give("2x superbwarfare:armor_plate");
  _sb_pl.give("1x superbwarfare:knife");
  _sb_pl.give("1x minecraft:iron_axe");
  _sb_pl.give("16x minecraft:cooked_beef");

  // Credit starter 120x 9mm straight into player's zero-slot virtual tactical ammo bank
  try {
    let _VA = Java.loadClass("com.starfall.bridge.StarfallVirtualAmmo");
    _VA.addAmmo(_sb_pl, "tacz:9mm", 120);
    _VA.syncPlayer(_sb_pl);
  } catch (_eVaStart) {}

  if (!_sb_isUpgradeKit) {
    _sb_pl.give("1x lightmanscurrency:coin_iron");
    _sb_pl.give("5x lightmanscurrency:coin_copper");
  }
}

function _sb_sendWallTutorial(_sb_target) {
  _sb_replyTarget(_sb_target, "§b§l========== 《戰術通信機・全息即時建牆》步驟教學 ==========");
  _sb_replyTarget(_sb_target, "§f1. §a一鍵叫出 25 款軍事防線：§f手持「§b[戰術通信機]§f」按住 §eR§f 或右鍵 → 選「§e全息建牆§f」→ 切換 §bLv1～Lv5§f（沙包 / Hesco / 深板岩 / 強化裝甲 / 星核堡）並點擊想蓋的牆型或碉堡塔。");
  _sb_replyTarget(_sb_target, "§f2. §b準星跟隨 3D 全息微調：§f關閉介面即進入準星 3D 預覽，防線自動面對玩家：按 §eR§f 轉 90°、§bShift+滾輪§f（或 [ / ]）調高低、§dTab§f 隨時換別款牆型。");
  _sb_replyTarget(_sb_target, "§f3. §a右鍵扣幣連續秒建：§f對準地面按 §a右鍵§f 直接從錢包扣銅幣建造（免準備建材、會自動擋住基地核心避免誤覆蓋），可一路順手連續鋪設；按 §c左鍵§f 即退出建牆模式。");
  _sb_replyTarget(_sb_target, "§b===============================================================");
}

function _sb_sendGuide(_sb_target, _sb_p) {
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  _sb_replyTarget(_sb_target, "§b§l========== 《星殞堡壘》三軌經濟＆攻略指南 ==========");
  _sb_replyTarget(_sb_target, "§e【1. 三軌經濟：信用幣 + 5 大戰略礦 + 3 突變卡關核心】 §f半徑 12 格硬幣自動磁吸，按 §b[§f 開鐵錢包。§a信用幣§f購彈藥消耗品；§b擴建／合金／載具§f採「§e幣＋戰略礦§f」雙槽；科技商人§c不直賣關鍵礦與核心§f！");
  _sb_replyTarget(_sb_target, "§e【2. 5 大戰略礦與 3 突變核心來源】 §f近基地 (§b±26,±26§f) 與 §bR1(60-82m)§f 僅產 §f鐵・銅・紅石§f；§eR2(204-252m)§f 出產§e鎳礦§f；§dR3(462-566m)§f 出產§d鉑礦§f。Lv3/Lv4/Lv5 科技核心須擊殺突變體或掃蕩 §eT2(苦力怕碎片)／T3(終界魂手)／T4(突變骷髏頭骨)§f POI！");
  _sb_replyTarget(_sb_target, "§e【3. 戰術通信機全息建牆 & 補給】 §f手持 §b[戰術通信機]§f 按 §eR§f 開輪盤 → 「§e全息建牆§f」選 Lv1～Lv5 牆型準星預覽、§eR§f 旋轉、§a右鍵§f扣幣秒建（打 §b/bastion wall§f 看教學）；庭院司令官 (" + (_sb_cx - 3) + "," + (_sb_cz + 3) + ") 與軍需官 (" + (_sb_cx + 4) + "," + (_sb_cz - 4) + ") 提供各階補給！");
  _sb_replyTarget(_sb_target, "§e【4. 夜間動態氣象＆自救更新】 §f白天風平浪靜；第 2 晚起隨機出現§7濃霧(護目鏡/夜視鏡免疫)§f、§b旋風(Shift 穩住免吹飛)§f、§e雷暴(向工程師買§a銅避雷針§e保護基地)§f與§2酸雨§f（§a絕不摧毀方塊§f）。打 §b/bastion update§f 可查新版並一鍵確認重啟！ §b/bastion help§f 看所有指令。");
  _sb_replyTarget(_sb_target, "§b====================================================");
}

function _sb_sendHelp(_sb_target) {
  _sb_replyTarget(_sb_target, "§b[星殞指令] §f以下皆支援輸入 §a/bastion §f後按 §eTab §f自動補字：");
  _sb_replyTarget(_sb_target, "§a  /bastion guide   §7- 查看三軌經濟、礦環、夜間災害氣象與夜魅自救");
  _sb_replyTarget(_sb_target, "§a  /bastion wall    §7- 查看 Structurize 3D 藍圖預覽與扣幣直建教學");
  _sb_replyTarget(_sb_target, "§a  /bastion support §7- 查看／呼叫精準空襲、緊急空投與堡壘機甲增援");
  _sb_replyTarget(_sb_target, "§a  /bastion citadel §7- 查看敵方主堡座標並同步 Xaero 小地圖標記");
  _sb_replyTarget(_sb_target, "§a  /bastion kit     §7- 補領 Glock 17＋99發9mm＋藍圖工具＋全息平板＋50萬電複製器");
  _sb_replyTarget(_sb_target, "§a  /bastion update  §7- 檢查雲端新版／查看客戶端是否需更新／投票確認自動更新重開");
  _sb_replyTarget(_sb_target, "§a  /bastion diff <relaxed|standard|nightmare|apocalypse> §7- 設定難度");
  _sb_replyTarget(_sb_target, "§a  /bastion start   §7- 解除備戰冒險鎖，切換生存正式啟動 Day 1");
  _sb_replyTarget(_sb_target, "§a  /bastion pause   §7- 白天非交戰期切換暫停等人 | §a/bastion status §7- 查狀態");
}

function _sb_sendSupportHelp(_sb_target) {
  _sb_replyTarget(_sb_target, "§c§l========== 《戰術火力支援 & 空襲》說明 ==========");
  _sb_replyTarget(_sb_target, "§f兩種呼叫方式（皆消耗 §b鐵幣§f，打殭屍／特感會掉落）：");
  _sb_replyTarget(_sb_target, "§e  1. 向庭院軍需官購買呼叫器右鍵發動 §7（免打指令，放快捷欄隨按隨叫！）");
  _sb_replyTarget(_sb_target, "§e  2. 直接輸入指令（支援 Tab 補全）：");
  _sb_replyTarget(_sb_target, "§c    /bastion support airstrike §7(2鐵幣) - 朝準星前方發動 5 連發精準空襲（§a不炸壞基地與地形§7）");
  _sb_replyTarget(_sb_target, "§b    /bastion support supply [ammo|medical|materials|ordnance] §7(1鐵幣) - 自選彈藥／醫療防彈／建材礦物／重裝爆破空投");
  _sb_replyTarget(_sb_target, "§6    /bastion support reinforce §7(2鐵幣) - 空降 2 台 150 HP 重裝堡壘機甲協防基地");
  _sb_replyTarget(_sb_target, "§d  ※ 第 5 章終局也可拿 §fBallistix 核彈／雷射指示器§d 鎖定敵方主堡轟炸！ §7(/bastion citadel)");
  _sb_replyTarget(_sb_target, "§c================================================");
}

function _sb_checkGrabSelfRescue(_sb_srv, _sb_overworld, _sb_tick) {
  let _sb_players = _sb_srv.players;
  if (!_sb_players) return;
  for (let _i = 0; _i < _sb_players.size(); _i++) {
    let _sb_pl = _sb_players.get(_i);
    if (!_sb_pl || _sb_pl.isSpectator()) continue;
    let _sb_veh = null;
    try { _sb_veh = _sb_pl.getVehicle(); } catch (_e) {}
    if (_sb_veh != null && (String(_sb_veh.type) === "minecraft:phantom" || _sb_isHostileMob(_sb_veh))) {
      let _sb_pname = String(_sb_pl.scoreboardName);
      let _sb_pd = _sb_pl.persistentData;
      let _sb_immuneUntil = _sb_pd.getInt("sb_grab_immune_until");
      let _sb_grabTicks = _sb_pd.getInt("sb_grab_ticks") + 1;
      _sb_pd.putInt("sb_grab_ticks", _sb_grabTicks);

      if (_sb_grabTicks % 10 === 1 && _sb_tick >= _sb_immuneUntil) {
        _sb_srv.runCommandSilent('title ' + _sb_pname + ' actionbar {"text":"【遭夜魅抓起！】按 Shift 鍵立刻掙脫自救（3秒後自動脫困）！","color":"red","bold":true}');
      }

      let _sb_sneaking = false;
      try { _sb_sneaking = Boolean(_sb_pl.isShiftKeyDown() || _sb_pl.isCrouching()); } catch (_e2) {}
      if (_sb_tick < _sb_immuneUntil || _sb_sneaking || _sb_grabTicks >= 60) {
        try {
          let _sb_GP = Java.loadClass("insane96mcp.enhancedai.module.phantom.GrabbingPhantoms");
          _sb_GP.release(_sb_veh);
        } catch (_eGp) {}
        try { _sb_veh.ejectPassengers(); } catch (_eEj) {}
        try { _sb_pl.stopRiding(); } catch (_e3) {}
        _sb_srv.runCommandSilent("effect give " + _sb_pname + " minecraft:slow_falling 8 0 true");
        try {
          _sb_veh.attack(_sb_overworld.damageSources().playerAttack(_sb_pl), 6.0);
          _sb_veh.setDeltaMovement(0, 1.0, 0);
        } catch (_e4) {}
        _sb_pd.putInt("sb_grab_ticks", 0);
        _sb_pd.putInt("sb_grab_immune_until", _sb_tick + 100);
        if (_sb_tick >= _sb_immuneUntil) {
          _sb_pl.tell("§a[掙脫自救] §f已成功掙脫夜魅並啟動 8 秒緩降與 5 秒防抓保護！");
        }
      }
    } else if (_sb_pl.persistentData.getInt("sb_grab_ticks") > 0) {
      _sb_pl.persistentData.putInt("sb_grab_ticks", 0);
    }
  }
}

function _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_sx, _sb_sy, _sb_sz, _sb_facing, _sb_lines) {
  if (!_sb_lvl || !_sb_lines || _sb_lines.length === 0) return;
  _sb_lvl.getBlock(_sb_sx, _sb_sy, _sb_sz).set("minecraft:oak_wall_sign", { facing: _sb_facing });
  if (_sb_srv) {
    let _msgs = [];
    for (let _i = 0; _i < 4; _i++) {
      let _txt = (_i < _sb_lines.length && _sb_lines[_i]) ? String(_sb_lines[_i]) : "";
      let _esc = _txt.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      _msgs.push('\'{"text":"' + _esc + '"}\'');
    }
    _sb_srv.runCommandSilent("data merge block " + _sb_sx + " " + _sb_sy + " " + _sb_sz + " {front_text:{messages:[" + _msgs.join(",") + "]}}");
  }
}

function _sb_getFaceVec(_sb_faceDir) {
  let _d = String(_sb_faceDir || "south").toLowerCase();
  if (_d === "north") return { fdx: 0, fdz: -1, yaw: 180 };
  if (_d === "east") return { fdx: 1, fdz: 0, yaw: -90 };
  if (_d === "west") return { fdx: -1, fdz: 0, yaw: 90 };
  return { fdx: 0, fdz: 1, yaw: 0 };
}

function _sb_buildBooth(_sb_srv, _sb_lvl, _sb_ox, _sb_cy, _sb_oz, _sb_faceDir, _sb_trimBlock, _sb_signLines) {
  let _fv = _sb_getFaceVec(_sb_faceDir);
  let _fdx = _fv.fdx;
  let _fdz = _fv.fdz;
  let _counterBlk = "minecraft:polished_deepslate_slab";

  _sb_clearVolumeAir(_sb_lvl, _sb_ox - 1, _sb_ox + 1, _sb_oz - 1, _sb_oz + 1, _sb_cy, _sb_cy + 4);
  for (let _dx = -1; _dx <= 1; _dx++) {
    for (let _dz = -1; _dz <= 1; _dz++) {
      let _isEdge = (Math.abs(_dx) === 1 || Math.abs(_dz) === 1);
      _sb_lvl.getBlock(_sb_ox + _dx, _sb_cy - 1, _sb_oz + _dz).set(_isEdge ? "minecraft:polished_deepslate" : "minecraft:gray_concrete");
    }
  }
  let _sb_posts = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (let _p = 0; _p < _sb_posts.length; _p++) {
    let _px = _sb_ox + _sb_posts[_p][0];
    let _pz = _sb_oz + _sb_posts[_p][1];
    _sb_safeSetBlock(_sb_lvl, _px, _sb_cy, _pz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
    _sb_lvl.getBlock(_px, _sb_cy + 1, _pz).set("minecraft:iron_bars");
    _sb_lvl.getBlock(_px, _sb_cy + 2, _pz).set("minecraft:iron_bars");
  }
  // Tactical metal awning roof (dy=3) with flush center sea_lantern
  for (let _rx = -1; _rx <= 1; _rx++) {
    for (let _rz = -1; _rz <= 1; _rz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_ox + _rx, _sb_cy + 3, _sb_oz + _rz, "oritech:iron_plating_block", "minecraft:polished_deepslate");
    }
  }
  _sb_lvl.getBlock(_sb_ox, _sb_cy + 3, _sb_oz).set("minecraft:sea_lantern");
  // Counter facing customer, metal storage behind NPC, steel header beam + wall sign at dy=2
  _sb_lvl.getBlock(_sb_ox + _fdx, _sb_cy, _sb_oz + _fdz).set(_counterBlk, { type: "bottom" });
  _sb_safeSetBlock(_sb_lvl, _sb_ox - _fdx, _sb_cy, _sb_oz - _fdz, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _sb_ox + _fdx, _sb_cy + 2, _sb_oz + _fdz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
  if (_sb_signLines && _sb_signLines.length > 0) {
    _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_ox + _fdx * 2, _sb_cy + 2, _sb_oz + _fdz * 2, _sb_faceDir, _sb_signLines);
  }
}

function _sb_buildStall(_sb_lvl, _sb_ox, _sb_cy, _sb_oz) {
  _sb_buildBooth(null, _sb_lvl, _sb_ox, _sb_cy, _sb_oz, "north", "minecraft:stone_brick_slab", null);
}

function _sb_buildQuartermasterStall(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  _sb_buildBooth(_sb_srv, _sb_lvl, _sb_cx + 4, _sb_cy, _sb_cz - 4, "west", "minecraft:stone_brick_slab", ["§6[基地軍需官]", "§f彈藥補給 / 砲塔", "§e戰術呼叫 / 換幣", "§7右鍵開啟選單"]);
  _sb_buildBooth(_sb_srv, _sb_lvl, _sb_cx - 3, _sb_cy, _sb_cz + 3, "east", "minecraft:polished_deepslate_slab", ["§b[堡壘司令官]", "§f核心升級 / 城門", "§e解鎖軍官 / 衛隊", "§7右鍵開啟選單"]);
}

function _sb_spawnTaggedVillager(_sb_srv, _sb_overworld, _sb_vx, _sb_vy, _sb_vz, _sb_tag, _sb_nameJson, _sb_prof, _sb_recipes) {
  try {
    let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_box = new _sb_AABB(_sb_vx - 24, _sb_vy - 8, _sb_vz - 24, _sb_vx + 24, _sb_vy + 16, _sb_vz + 24);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (_ent && _ent.tags && _ent.tags.contains(_sb_tag)) {
        return false;
      }
    }
  } catch (_e) {}
  let _sb_nbt = '{NoAI:1b,Invulnerable:1b,PersistenceRequired:1b,Silent:1b,Tags:["' + _sb_tag + '"],CustomName:\'' + _sb_nameJson + '\',CustomNameVisible:1b,VillagerData:{level:5,profession:"' + _sb_prof + '",type:"minecraft:plains"},Offers:{Recipes:[' + _sb_recipes.join(",") + "]}}";
  _sb_srv.runCommandSilent("summon minecraft:villager " + (_sb_vx + 0.5) + " " + _sb_vy + " " + (_sb_vz + 0.5) + " " + _sb_nbt);
  return true;
}

function _sb_buildOfficerDialog(_sb_displayName, _sb_greeting, _sb_buttons) {
  let _sb_DialogDataSet = Java.loadClass("de.markusbordihn.easynpc.data.dialog.DialogDataSet");
  let _sb_DialogType = Java.loadClass("de.markusbordihn.easynpc.data.dialog.DialogType");
  let _sb_DialogDataEntry = Java.loadClass("de.markusbordihn.easynpc.data.dialog.DialogDataEntry");
  let _sb_DialogButtonEntry = Java.loadClass("de.markusbordihn.easynpc.data.dialog.DialogButtonEntry");
  let _sb_ActionDataSet = Java.loadClass("de.markusbordihn.easynpc.data.action.ActionDataSet");
  let _sb_ActionDataEntry = Java.loadClass("de.markusbordihn.easynpc.data.action.ActionDataEntry");
  let _sb_ActionDataType = Java.loadClass("de.markusbordihn.easynpc.data.action.ActionDataType");
  let _sb_LinkedHashSet = Java.loadClass("java.util.LinkedHashSet");

  let _sb_btnSet = new _sb_LinkedHashSet();
  for (let _i = 0; _i < _sb_buttons.length; _i++) {
    let _b = _sb_buttons[_i];
    let _actSet = new _sb_ActionDataSet();
    _actSet.add(new _sb_ActionDataEntry(_sb_ActionDataType.COMMAND, "/bastion shop " + _b.cat + " @initiator", 2, false));
    _sb_btnSet.add(new _sb_DialogButtonEntry(_b.label, _b.cat, _actSet));
  }
  let _sb_entry = new _sb_DialogDataEntry("default", _sb_displayName, _sb_greeting, _sb_btnSet);
  let _sb_ds = new _sb_DialogDataSet(_sb_DialogType.CUSTOM);
  _sb_ds.addDialog(_sb_entry);
  return _sb_ds;
}

function _sb_spawnOfficerNPC(_sb_srv, _sb_overworld, _sb_vx, _sb_vy, _sb_vz, _sb_tag, _sb_displayName, _sb_skinVariant, _sb_greeting, _sb_buttons, _sb_gear, _sb_forceRefresh, _sb_faceDir) {
  if (!_sb_srv || !_sb_overworld) return false;
  let _sb_fv = _sb_getFaceVec(_sb_faceDir || "south");
  let _sb_yaw = _sb_fv.yaw;
  let _sb_existing = null;
  try {
    let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_box = new _sb_AABB(_sb_vx - 40, _sb_vy - 12, _sb_vz - 40, _sb_vx + 40, _sb_vy + 20, _sb_vz + 40);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (!_ent || !_ent.tags || !_ent.tags.contains(_sb_tag)) continue;
      if (_sb_forceRefresh || String(_ent.type) !== "easy_npc:humanoid") {
        _ent.discard();
      } else {
        _sb_existing = _ent;
      }
    }
  } catch (_eFind) {}

  let _sb_ds = _sb_buildOfficerDialog(_sb_displayName, _sb_greeting, _sb_buttons);
  let _sb_ActionEventSet = Java.loadClass("de.markusbordihn.easynpc.data.action.ActionEventSet");
  let _sb_ActionEventType = Java.loadClass("de.markusbordihn.easynpc.data.action.ActionEventType");
  let _sb_ActionDataSet = Java.loadClass("de.markusbordihn.easynpc.data.action.ActionDataSet");
  let _sb_ActionDataEntry = Java.loadClass("de.markusbordihn.easynpc.data.action.ActionDataEntry");
  let _sb_ActionDataType = Java.loadClass("de.markusbordihn.easynpc.data.action.ActionDataType");
  let _sb_aes = new _sb_ActionEventSet();
  let _sb_openActSet = new _sb_ActionDataSet();
  _sb_openActSet.add(new _sb_ActionDataEntry(_sb_ActionDataType.OPEN_DEFAULT_DIALOG));
  _sb_aes.setActionEvent(_sb_ActionEventType.ON_INTERACTION, _sb_openActSet);

  if (_sb_existing) {
    try {
      let _dx = Number(_sb_existing.x) - (_sb_vx + 0.5);
      let _dz = Number(_sb_existing.z) - (_sb_vz + 0.5);
      if ((_dx * _dx + _dz * _dz) > 1.0 || Math.abs(Number(_sb_existing.y) - _sb_vy) > 1.0) {
        _sb_existing.teleportTo(_sb_vx + 0.5, _sb_vy, _sb_vz + 0.5);
      }
      _sb_existing.setYRot(_sb_yaw);
      if (typeof _sb_existing.setYHeadRot === "function") _sb_existing.setYHeadRot(_sb_yaw);
      if (typeof _sb_existing.setYBodyRot === "function") _sb_existing.setYBodyRot(_sb_yaw);
      _sb_existing.setCustomName(Component.literal(_sb_displayName));
      _sb_existing.setDialogDataSet(_sb_ds);
      _sb_existing.setActionEventSet(_sb_aes);
      _sb_existing.setActionPermissionLevel(2);
    } catch (_eUpd) {}
    return false;
  }

  let _sb_npc = _sb_overworld.createEntity("easy_npc:humanoid");
  if (!_sb_npc) return false;
  _sb_npc.setPosition(_sb_vx + 0.5, _sb_vy, _sb_vz + 0.5);
  try {
    _sb_npc.setYRot(_sb_yaw);
    if (typeof _sb_npc.setYHeadRot === "function") _sb_npc.setYHeadRot(_sb_yaw);
    if (typeof _sb_npc.setYBodyRot === "function") _sb_npc.setYBodyRot(_sb_yaw);
  } catch (_eYaw) {}
  try { _sb_npc.setNoAi(true); } catch (_e) {}
  _sb_npc.setInvulnerable(true);
  if (typeof _sb_npc.setPersistenceRequired === "function") _sb_npc.setPersistenceRequired();
  _sb_npc.setSilent(true);
  _sb_npc.addTag(_sb_tag);
  _sb_npc.addTag("sb_officer_npc");
  _sb_npc.setCustomName(Component.literal(_sb_displayName));
  _sb_npc.setCustomNameVisible(true);
  try { _sb_npc.setSkinVariantType(_sb_skinVariant); } catch (_eSk) {}
  if (_sb_gear) {
    try {
      let _sb_EqSlot = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
      if (_sb_gear.head) _sb_npc.setItemSlot(_sb_EqSlot.HEAD, Item.of(_sb_gear.head));
      if (_sb_gear.chest) _sb_npc.setItemSlot(_sb_EqSlot.CHEST, Item.of(_sb_gear.chest));
      if (_sb_gear.legs) _sb_npc.setItemSlot(_sb_EqSlot.LEGS, Item.of(_sb_gear.legs));
      if (_sb_gear.feet) _sb_npc.setItemSlot(_sb_EqSlot.FEET, Item.of(_sb_gear.feet));
      if (_sb_gear.main) _sb_npc.setItemSlot(_sb_EqSlot.MAINHAND, Item.of(_sb_gear.main));
      if (_sb_gear.off) _sb_npc.setItemSlot(_sb_EqSlot.OFFHAND, Item.of(_sb_gear.off));
    } catch (_eEq) {}
  }
  _sb_npc.setDialogDataSet(_sb_ds);
  _sb_npc.setActionEventSet(_sb_aes);
  _sb_npc.setActionPermissionLevel(2);
  _sb_npc.spawn();
  return true;
}

function _sb_sendTeamPanel(_sb_srv, _sb_pl) {
  if (!_sb_pl) return;
  let _sb_pname = String(_sb_pl.scoreboardName);
  let _sb_cmd = 'tellraw ' + _sb_pname + ' ["",{"text":"[星殞組隊助手] ","color":"aqua","bold":true},{"text":"[建立小隊]","color":"green","bold":true,"clickEvent":{"action":"run_command","value":"/ftbteams party create"},"hoverEvent":{"action":"show_text","contents":"點擊建立你的 FTB 小隊"}},{"text":"  "},{"text":"[一鍵邀請全體線上隊友]","color":"gold","bold":true,"clickEvent":{"action":"run_command","value":"/bastion team inviteall"},"hoverEvent":{"action":"show_text","contents":"自動邀請線上其他玩家加入小隊並發送入隊按鈕"}}]' ;
  _sb_srv.runCommandSilent(_sb_cmd);
}

function _sb_cmdTeamInviteAll(_sb_srv, _sb_pl) {
  if (!_sb_pl) return;
  let _sb_leader = String(_sb_pl.scoreboardName);
  _sb_srv.runCommandSilent("execute as " + _sb_leader + " run ftbteams party create");
  let _sb_players = _sb_srv.players;
  let _sb_cnt = 0;
  for (let _i = 0; _i < _sb_players.size(); _i++) {
    let _other = _sb_players.get(_i);
    if (!_other) continue;
    let _oname = String(_other.scoreboardName);
    if (_oname === _sb_leader) continue;
    _sb_srv.runCommandSilent("execute as " + _sb_leader + " run ftbteams party invite " + _oname);
    _sb_srv.runCommandSilent('tellraw ' + _oname + ' ["",{"text":"[小隊邀請] ","color":"aqua","bold":true},{"text":"' + _sb_leader + ' 邀請你加入防衛小隊！ "},{"text":"[點此一鍵加入]","color":"green","bold":true,"clickEvent":{"action":"run_command","value":"/ftbteams party join ' + _sb_leader + '"}}]');
    _sb_cnt++;
  }
  _sb_pl.tell("§a[小隊系統] §f已向線上 " + _sb_cnt + " 位隊友發送入隊邀請（對方點擊聊天室按鈕即可加入）！");
}

function _sb_getCategoryShop(_sb_p, _sb_cat, _sb_pl) {
  let _sb_key = String(_sb_cat || "").toLowerCase();
  let _sb_coreLv = Math.max(1, _sb_p.getInt("sb_core_lv"));
  let _sb_wallLv = Math.max(0, _sb_p.getInt("sb_wall_lv"));
  let _sb_gateLv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _sb_alv = Math.max(0, _sb_p.getInt("sb_armorer_lv"));

  if (_sb_key === "core_expand") {
    let _r = [];
    if (_sb_coreLv < 5 && _sb_wallLv >= _sb_coreLv) {
      let _hpSpec = {
        1: { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", rTag: "sb_refund_iron", hp: 2000 },
        2: { coin: "lightmanscurrency:coin_iron", cnt: 8, mat: "minecraft:redstone", matCnt: 16, matLbl: "紅石×16", rTag: "sb_refund_iron", hp: 3500 },
        3: { coin: "lightmanscurrency:coin_iron", cnt: 12, mat: "oritech:nickel_ingot", matCnt: 12, matLbl: "鎳錠×12", rTag: "sb_refund_iron", hp: 5500 },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:platinum_ingot", matCnt: 12, matLbl: "鉑錠×12", rTag: "sb_refund_gold", hp: 8000 }
      }[_sb_coreLv] || { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", rTag: "sb_refund_iron", hp: 2000 };
      _r.push('{buy:{id:"' + _hpSpec.coin + '",count:' + _hpSpec.cnt + '},buyB:{id:"' + _hpSpec.mat + '",count:' + _hpSpec.matCnt + '},sell:{id:"minecraft:nether_star",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[核心升級 Lv' + (_sb_coreLv + 1) + '] 血量上限→' + _hpSpec.hp + ' HP (' + _hpSpec.matLbl + ')\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"core_hp",' + _hpSpec.rTag + ':' + _hpSpec.cnt + ',sb_refund_mat:"' + _hpSpec.mat + '",sb_refund_mat_cnt:' + _hpSpec.matCnt + ',sb_refund_mat_label:"' + _hpSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv < 5 && (_sb_wallLv <= 1 || (_sb_coreLv >= _sb_wallLv && _sb_gateLv >= _sb_wallLv))) {
      let _wSpec = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 2, mat: "minecraft:iron_ingot", matCnt: 8, matLbl: "鐵錠×8", rTag: "sb_refund_iron", label: "[基地建設 Lv1] 45x45戰術圍牆+4角樓+4座可修復城門 (鐵錠×8)" },
        1: { coin: "lightmanscurrency:coin_iron", cnt: 6, mat: "minecraft:iron_ingot", matCnt: 24, matLbl: "鐵錠×24", rTag: "sb_refund_iron", label: "[基地擴建 Lv2] 25x25深板岩牆+2F司令部+SW宿舍+B1地堡+4衛隊" },
        2: { coin: "lightmanscurrency:coin_iron", cnt: 12, mat: "mutantmonsters:creeper_shard", matCnt: 1, matLbl: "突變苦力怕碎片×1", rTag: "sb_refund_iron", label: "[基地擴建 Lv3] 39x39外城+尖刺+6衛隊(開重裝軍火・需T2核心)" },
        3: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "mutantmonsters:endersoul_hand", matCnt: 1, matLbl: "終界魂手×1", rTag: "sb_refund_gold", label: "[基地擴建 Lv4] 69x69重裝要塞+13x13停機坪+8衛隊(需T3核心)" },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 4, mat: "mutantmonsters:mutant_skeleton_skull", matCnt: 1, matLbl: "突變骷髏頭骨×1", rTag: "sb_refund_gold", label: "[基地擴建 Lv5] 89x89終極要塞(4礦+4發射井+10禁衛・需T4核心)" }
      }[_sb_wallLv] || { coin: "lightmanscurrency:coin_iron", cnt: 6, mat: "minecraft:iron_ingot", matCnt: 24, matLbl: "鐵錠×24", rTag: "sb_refund_iron", label: "[基地擴建] 擴建要塞" };
      _r.push('{buy:{id:"' + _wSpec.coin + '",count:' + _wSpec.cnt + '},buyB:{id:"' + _wSpec.mat + '",count:' + _wSpec.matCnt + '},sell:{id:"minecraft:deepslate_bricks",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _wSpec.label + '\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"wall_gate",' + _wSpec.rTag + ':' + _wSpec.cnt + ',sb_refund_mat:"' + _wSpec.mat + '",sb_refund_mat_cnt:' + _wSpec.matCnt + ',sb_refund_mat_label:"' + _wSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 2 && !_sb_p.getBoolean("sb_ae2_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"minecraft:redstone",count:16},sell:{id:"minecraft:lodestone",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[B1設施 Lv2+] 解鎖預裝自供電 AE2 終端機房 (紅石×16)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"b1_ae2",sb_refund_iron:6,sb_refund_mat:"minecraft:redstone",sb_refund_mat_cnt:16,sb_refund_mat_label:"紅石×16"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _sb_pLv = Math.max(0, _sb_p.getInt("sb_power_lv"));
    if (_sb_pLv < 5 && _sb_wallLv >= (_sb_pLv + 1)) {
      let _pSpecShop = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 2, mat: "minecraft:copper_ingot", matCnt: 8, matLbl: "銅錠×8", rTag: "sb_refund_iron", title: "[建置電網 Lv1] 應急柴油發電站 100kW (開啟供電系統・銅×8)" },
        1: { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:copper_ingot", matCnt: 16, matLbl: "銅錠×16", rTag: "sb_refund_iron", title: "[電力升級 Lv2] 工業渦輪電廠 300kW (基地全體加速)" },
        2: { coin: "lightmanscurrency:coin_iron", cnt: 8, mat: "oritech:nickel_ingot", matCnt: 12, matLbl: "鎳錠×12", rTag: "sb_refund_iron", title: "[電力升級 Lv3] 裂變反應爐 800kW (全軍抗性I)" },
        3: { coin: "lightmanscurrency:coin_gold", cnt: 1, mat: "oritech:platinum_ingot", matCnt: 10, matLbl: "鉑錠×10", rTag: "sb_refund_gold", title: "[電力升級 Lv4] 軌道聚變電網 2000kW (迅捷I+強化外殼)" },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 3, mat: "oritech:platinum_ingot", matCnt: 16, matLbl: "鉑錠×16", rTag: "sb_refund_gold", title: "[電力升級 Lv5] 星核彭羅斯電網 5000kW (近身電擊+力量I)" }
      }[_sb_pLv] || { coin: "lightmanscurrency:coin_iron", cnt: 2, mat: "minecraft:copper_ingot", matCnt: 8, matLbl: "銅錠×8", rTag: "sb_refund_iron", title: "[電網建置/升級]" };
      _r.push('{buy:{id:"' + _pSpecShop.coin + '",count:' + _pSpecShop.cnt + '},buyB:{id:"' + _pSpecShop.mat + '",count:' + _pSpecShop.matCnt + '},sell:{id:"minecraft:redstone_block",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _pSpecShop.title + '\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"power_grid",' + _pSpecShop.rTag + ':' + _pSpecShop.cnt + ',sb_refund_mat:"' + _pSpecShop.mat + '",sb_refund_mat_cnt:' + _pSpecShop.matCnt + ',sb_refund_mat_label:"' + _pSpecShop.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _sb_armyLv = Math.max(1, _sb_p.getInt("sb_army_lv"));
    if (_sb_armyLv < 5 && _sb_wallLv >= _sb_armyLv) {
      let _aSpecShop = {
        1: { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", rTag: "sb_refund_iron", title: "[兵營軍備 Lv2] 每路3兵/波・換裝PASGT頭盔+IOTV防彈甲 (鐵×16)" },
        2: { coin: "lightmanscurrency:coin_iron", cnt: 8, mat: "oritech:nickel_ingot", matCnt: 10, matLbl: "鎳錠×10", rTag: "sb_refund_iron", title: "[兵營軍備 Lv3] 每路4兵/波・換裝鑽石胸甲+PASGT+連弩 (鎳×10)" },
        3: { coin: "lightmanscurrency:coin_gold", cnt: 1, mat: "oritech:platinum_ingot", matCnt: 10, matLbl: "鉑錠×10", rTag: "sb_refund_gold", title: "[兵營軍備 Lv4] 每路5兵/波・Oritech動力外骨骼+推線鐵傀儡 (鉑×10)" },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 3, mat: "oritech:platinum_ingot", matCnt: 16, matLbl: "鉑錠×16", rTag: "sb_refund_gold", title: "[兵營軍備 Lv5] 每路6兵/波・滿編地獄合金終極禁衛 (鉑×16)" }
      }[_sb_armyLv] || { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", rTag: "sb_refund_iron", title: "[兵營軍備升級]" };
      _r.push('{buy:{id:"' + _aSpecShop.coin + '",count:' + _aSpecShop.cnt + '},buyB:{id:"' + _aSpecShop.mat + '",count:' + _aSpecShop.matCnt + '},sell:{id:"minecraft:golden_sword",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _aSpecShop.title + '\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"army_upgrade",' + _aSpecShop.rTag + ':' + _aSpecShop.cnt + ',sb_refund_mat:"' + _aSpecShop.mat + '",sb_refund_mat_cnt:' + _aSpecShop.matCnt + ',sb_refund_mat_label:"' + _aSpecShop.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    return { title: "§b§l[司令官] 核心擴建・電力・軍備・AE2", recipes: _r };
  }

  if (_sb_key === "core_gates") {
    let _r = [];
    if (_sb_wallLv >= 1) {
      if (_sb_gateLv < 4 && _sb_wallLv >= _sb_gateLv) {
        let _gSpec = {
          1: { cnt: 3, mat: "minecraft:iron_ingot", matCnt: 12, matLbl: "鐵錠×12", label: "[城門升級 Lv2] 全基地強化鐵門(含自動近距感應)" },
          2: { cnt: 6, mat: "oritech:nickel_ingot", matCnt: 8, matLbl: "鎳錠×8", label: "[城門升級 Lv3] 全基地 Oritech 科技滑動防爆門" },
          3: { cnt: 10, mat: "oritech:platinum_ingot", matCnt: 8, matLbl: "鉑錠×8", label: "[城門升級 Lv4] 重裝科技防爆門＋最外圍門側鐵尖刺" }
        }[_sb_gateLv] || { cnt: 3, mat: "minecraft:iron_ingot", matCnt: 12, matLbl: "鐵錠×12", label: "[城門升級]" };
        _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:' + _gSpec.cnt + '},buyB:{id:"' + _gSpec.mat + '",count:' + _gSpec.matCnt + '},sell:{id:"minecraft:iron_door",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _gSpec.label + '\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"gate_upgrade",sb_refund_iron:' + _gSpec.cnt + ',sb_refund_mat:"' + _gSpec.mat + '",sb_refund_mat_cnt:' + _gSpec.matCnt + ',sb_refund_mat_label:"' + _gSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
      _r.push('{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"minecraft:bricks",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[工程緊急修復] 一鍵修復破損城門與外圍城牆\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"repair_gates",sb_refund_copper:5}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    return { title: "§6§l[司令官] 城門階級＆緊急修門", recipes: _r };
  }

  if (_sb_key === "core_npcs") {
    let _r = [];
    if (!_sb_p.getBoolean("sb_gunsmith_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:iron_ingot",count:8},sell:{id:"minecraft:anvil",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[設施解鎖] TaCZ 槍匠工作台 (東北工坊・鐵錠×8)\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"gunsmith",sb_refund_iron:2,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"鐵錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (!_sb_p.getBoolean("sb_tech_trader_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:8},sell:{id:"minecraft:blast_furnace",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[NPC解鎖] 科技物資商 (礦產收購/幣+礦代工・銅錠×8)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tech_trader",sb_refund_iron:2,sb_refund_mat:"minecraft:copper_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"銅錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 2 && !_sb_p.getBoolean("sb_engineer_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:redstone",count:8},sell:{id:"minecraft:smithing_table",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv2解鎖] 基地工程師＋砲塔台＆雷射礦機 (紅石×8)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"engineer",sb_refund_iron:4,sb_refund_mat:"minecraft:redstone",sb_refund_mat_cnt:8,sb_refund_mat_label:"紅石×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 2 && !_sb_p.getBoolean("sb_medic_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:copper_ingot",count:8},sell:{id:"minecraft:golden_apple",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv2解鎖] 戰地醫護官 (藥水/圖騰/背包・銅錠×8)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"medic_trader",sb_refund_iron:4,sb_refund_mat:"minecraft:copper_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"銅錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_alv === 0 && _sb_wallLv >= 2) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:iron_ingot",count:12},sell:{id:"minecraft:iron_chestplate",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv2解鎖] 防具商 Lv1 (鐵甲/PASGT/鑽甲＆噴射背包・鐵×12)\\",\\"color\\":\\"blue\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"armorer",sb_refund_iron:4,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:12,sb_refund_mat_label:"鐵錠×12"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else if (_sb_alv === 1 && _sb_wallLv >= 3) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"mutantmonsters:creeper_shard",count:1},sell:{id:"minecraft:diamond_chestplate",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv3升級] 防具商→Lv2 (外骨骼＆地獄合金・需突變碎片)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"armorer",sb_refund_iron:8,sb_refund_mat:"mutantmonsters:creeper_shard",sb_refund_mat_cnt:1,sb_refund_mat_label:"突變苦力怕碎片×1"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else if (_sb_alv === 2 && _sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"mutantmonsters:endersoul_hand",count:1},sell:{id:"minecraft:netherite_chestplate",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv4升級] 防具商→Lv3 (保護IV神裝＆終極鞘翅・需終界魂手)\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"armorer",sb_refund_gold:1,sb_refund_mat:"mutantmonsters:endersoul_hand",sb_refund_mat_cnt:1,sb_refund_mat_label:"終界魂手×1"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 3 && !_sb_p.getBoolean("sb_heavy_arms_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:8},sell:{id:"minecraft:emerald",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv3解鎖] 重裝軍火官(RPG/配件/彈藥台・鎳錠×8)\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"heavy_arms",sb_refund_iron:6,sb_refund_mat:"oritech:nickel_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"鎳錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 4 && !_sb_p.getBoolean("sb_vehicle_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:platinum_ingot",count:8},sell:{id:"minecraft:minecart",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv4解鎖] 軍武載具官＆停機坪 (戰車/戰機・鉑錠×8)\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"vehicle",sb_refund_gold:1,sb_refund_mat:"oritech:platinum_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"鉑錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    return { title: "§e§l[司令官] 解鎖駐地軍官＆設施", recipes: _r };
  }

  if (_sb_key === "core_ops") {
    let _pgTiers = _sb_getPersonalGuardTiers(_sb_pl);
    let _pgCounts = { shieldman: 0, crossbowman: 0, bowman: 0 };
    try {
      if (_sb_pl && _sb_pl.server) {
        _pgCounts = _sb_getPlayerHiredGuards(_sb_pl.server, _sb_pl.server.overworld(), _sb_pl).counts;
      }
    } catch (_eCntOp) {}
    let _pgTag = "防Lv" + _pgTiers.armorLv + "/武Lv" + _pgTiers.weaponLv;
    let _rOps = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:shield",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[招募隨從] 盾衛兵 (上限5・目前 ' + _pgCounts.shieldman + '/5・' + _pgTag + ')\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_shieldman",sb_refund_iron:2}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:crossbow",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[招募隨從] 連弩兵 (上限5・目前 ' + _pgCounts.crossbowman + '/5・' + _pgTag + ')\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_crossbowman",sb_refund_iron:2}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:bow",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[招募隨從] 弓箭手 (上限5・目前 ' + _pgCounts.bowman + '/5・' + _pgTag + ')\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_bowman",sb_refund_iron:2}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    let _aSpecPg = _sb_getPersonalGuardUpgradeSpec("armor", _pgTiers.armorLv);
    if (_aSpecPg) {
      _rOps.push('{buy:{id:"' + _aSpecPg.coin + '",count:' + _aSpecPg.cnt + '},buyB:{id:"' + _aSpecPg.mat + '",count:' + _aSpecPg.matCnt + '},sell:{id:"' + _aSpecPg.item + '",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[個人衛隊防裝 Lv' + _pgTiers.armorLv + '→Lv' + _aSpecPg.nextLv + '] ' + _aSpecPg.desc + ' (' + _aSpecPg.matLabel + ')\\",\\"color\\":\\"blue\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_armor_up",' + _aSpecPg.rTag + ':' + _aSpecPg.cnt + ',sb_refund_mat:"' + _aSpecPg.mat + '",sb_refund_mat_cnt:' + _aSpecPg.matCnt + ',sb_refund_mat_label:"' + _aSpecPg.matLabel + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _wSpecPg = _sb_getPersonalGuardUpgradeSpec("weapon", _pgTiers.weaponLv);
    if (_wSpecPg) {
      _rOps.push('{buy:{id:"' + _wSpecPg.coin + '",count:' + _wSpecPg.cnt + '},buyB:{id:"' + _wSpecPg.mat + '",count:' + _wSpecPg.matCnt + '},sell:{id:"' + _wSpecPg.item + '",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[個人衛隊武器 Lv' + _pgTiers.weaponLv + '→Lv' + _wSpecPg.nextLv + '] ' + _wSpecPg.desc + ' (' + _wSpecPg.matLabel + ')\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_weapon_up",' + _wSpecPg.rTag + ':' + _wSpecPg.cnt + ',sb_refund_mat:"' + _wSpecPg.mat + '",sb_refund_mat_cnt:' + _wSpecPg.matCnt + ',sb_refund_mat_label:"' + _wSpecPg.matLabel + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    _rOps.push(
      '{buy:{id:"lightmanscurrency:coin_copper",count:1},sell:{id:"minecraft:clock",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[測試快進] 推進至夜晚 (1銅幣・可連按跳天)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"skip_to_night"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:10},sell:{id:"lightmanscurrency:coin_iron",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"lightmanscurrency:coin_copper",count:10},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:10},sell:{id:"lightmanscurrency:coin_gold",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:1},sell:{id:"lightmanscurrency:coin_iron",count:10},maxUses:9999,xp:0,rewardExp:0b}'
    );
    return {
      title: "§d§l[司令官] 招募個人衛隊・防裝武器升級・換幣",
      recipes: _rOps
    };
  }

  if (_sb_key === "qm_ammo") {
    return {
      title: "§6§l[軍需官] 彈藥入庫(免佔格)＆手榴彈",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"tacz:ammo",count:64,components:{"minecraft:custom_data":{AmmoId:"tacz:9mm"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"tacz:ammo",count:64,components:{"minecraft:custom_data":{AmmoId:"tacz:45acp"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"tacz:ammo",count:64,components:{"minecraft:custom_data":{AmmoId:"tacz:556x45"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"tacz:ammo",count:48,components:{"minecraft:custom_data":{AmmoId:"tacz:12g"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"tacz:ammo",count:48,components:{"minecraft:custom_data":{AmmoId:"tacz:762x39"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"ballistix:grenadeshrapnel",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"ballistix:grenadeincendiary",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"minecraft:gunpowder",count:16},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "qm_defense") {
    return {
      title: "§6§l[軍需官] 初期槍械・基礎砲塔・建材",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[配槍] Glock 17\\",\\"color\\":\\"gray\\"}","minecraft:custom_data":{GunId:"tacz:glock_17",GunCurrentAmmoCount:17,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[衝鋒槍] UMP45\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"tacz:ump45",GunCurrentAmmoCount:25,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[霰彈槍] SPAS-12\\",\\"color\\":\\"yellow\\"}","minecraft:custom_data":{GunId:"tacz:spas_12",GunCurrentAmmoCount:5,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz_turrets:scrap_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz_turrets:modern_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"spikyspikes:iron_spike",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"minecraft:stone_bricks",count:64},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "qm_tactical") {
    return {
      title: "§6§l[軍需官] 戰術呼叫・口糧・換幣",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:compass",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[呼叫器] 緊急空投補給信標\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_support:"supply"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[呼叫器] 精準空襲誘導彈\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_support:"airstrike"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:recovery_compass",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[呼叫器] 重裝機甲空降信標\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_support:"reinforce"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"minecraft:cooked_beef",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"minecraft:golden_apple",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:10},sell:{id:"lightmanscurrency:coin_iron",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"lightmanscurrency:coin_copper",count:10},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:10},sell:{id:"lightmanscurrency:coin_gold",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:1},sell:{id:"lightmanscurrency:coin_iron",count:10},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "eng_mining") {
    return {
      title: "§a§l[工程師] 礦機・雷射供電・Pipez物流",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:iron_ingot",count:8},sell:{id:"oritech:deep_drill_block",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"oritech:laser_arm_block",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"oritech:target_designator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:6},sell:{id:"oritech:machine_core_2",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"celestech:thermoelectric_generator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"oritech:small_storage_block",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"pipez:energy_pipe",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"pipez:item_pipe",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"pipez:improved_upgrade",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "eng_fort") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"oritech:tech_door",count:2},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"oritech:hangar_door",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"securitycraft:keypad_door_item",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"securitycraft:reinforced_stone_bricks",count:32},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"securitycraft:reinforced_deepslate_bricks",count:32},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"securitycraft:security_camera",count:2},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"securitycraft:camera_monitor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"minecraft:lightning_rod",count:4},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"mffs:coercion_deriver",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"mffs:fortron_capacitor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"mffs:projector",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"mffs:frequency_card",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"mffs:scale_module",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§a§l[工程師] 防爆門・監控・MFFS力場", recipes: _r };
  }

  if (_sb_key === "eng_build") {
    return {
      title: "§a§l[工程師] 置換工具・基礎建材",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"structurize:caliper",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"buildinggadgets2:gadget_exchanging",count:1,components:{"buildinggadgets2:forge_energy":500000}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"minecraft:stone_bricks",count:64},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"minecraft:deepslate_bricks",count:64},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"minecraft:glass",count:64},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:1},sell:{id:"minecraft:torch",count:64},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "ha_weapons") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[制式步槍] M4A1\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"tacz:m4a1",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[重砲塔配槍] AK-47\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"tacz:ak47",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[精準配槍] M700 狙擊槍\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"tacz:m700",GunCurrentAmmoCount:5,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[重火力] RPG-7 火箭筒\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"tacz:rpg7",GunCurrentAmmoCount:1,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[班用機槍] M249 SAW\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"tacz:m249",GunCurrentAmmoCount:75,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[反器材狙擊] M107 .50BMG\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"tacz:m107",GunCurrentAmmoCount:10,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 5) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[終極火力] M134 六管火神砲\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"tacz:minigun",GunCurrentAmmoCount:100,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    _r.push(
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"ballistix:grenadechemical",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"ballistix:grenadeattractive",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"ballistix:landmine",count:4},maxUses:9999,xp:0,rewardExp:0b}'
    );
    return { title: "§c§l[重裝軍火] 重武器・機槍・手榴彈", recipes: _r };
  }

  if (_sb_key === "ha_ammo") {
    return {
      title: "§c§l[重裝軍火] 軍規大批發彈藥＆火箭彈",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_copper",count:8},sell:{id:"tacz:ammo",count:192,components:{"minecraft:custom_data":{AmmoId:"tacz:556x45"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:ammo",count:128,components:{"minecraft:custom_data":{AmmoId:"tacz:762x39"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:ammo",count:64,components:{"minecraft:custom_data":{AmmoId:"tacz:308"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:ammo",count:32,components:{"minecraft:custom_data":{AmmoId:"tacz:30_06"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:ammo",count:24,components:{"minecraft:custom_data":{AmmoId:"tacz:338"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:ammo",count:24,components:{"minecraft:custom_data":{AmmoId:"tacz:50bmg"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:ammo",count:12,components:{"minecraft:custom_data":{AmmoId:"tacz:40mm"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:ammo",count:6,components:{"minecraft:custom_data":{AmmoId:"tacz:rpg_rocket"}}},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "ha_attachments") {
    return {
      title: "§c§l[重裝軍火] 戰術瞄具・消音・擴容彈匣",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:sight_coyote"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:scope_acog_ta31"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:scope_standard_8x"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:muzzle_silencer_knight_qd"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:muzzle_compensator_trident"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:grip_vertical_military"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:laser_peq15"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:extended_mag_3"}}},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "ha_turrets") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"minecraft:iron_ingot",count:4},sell:{id:"tacz_turrets:industrial_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tacz_turrets:tactical_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz_turrets:laser_designator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ballistix:samturret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ballistix:ciwsturret",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"tacz_turrets:elite_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 5) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:platinum_ingot",count:6},sell:{id:"tacz_turrets:ultimate_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:6},sell:{id:"ballistix:laserturret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"oritech:platinum_ingot",count:8},sell:{id:"ballistix:railgunturret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"ballistix:missiletier3",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ballistix:thermobaric",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"mutantmonsters:mutant_skeleton_skull",count:1},sell:{id:"ballistix:antimatter",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§c§l[重裝軍火] 哨戒砲塔・防空・戰略彈頭", recipes: _r };
  }

  if (_sb_key === "arm_iron") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:us_helmet_pasgt",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:us_chest_iotv",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:ru_helmet_6b47",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:ru_chest_6b43",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:6},sell:{id:"superbwarfare:armor_plate",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:knife",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:iron_leggings",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":2,"minecraft:unbreaking":2}}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:iron_boots",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":2,"minecraft:unbreaking":2}}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_alv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"minecraft:diamond_helmet",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":3,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"minecraft:diamond_chestplate",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":3,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"minecraft:diamond_leggings",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":3,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"minecraft:diamond_boots",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":3,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    } else {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"minecraft:diamond_helmet",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"minecraft:diamond_chestplate",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"minecraft:diamond_leggings",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"minecraft:diamond_boots",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§9§l[防具商] 鐵甲・防彈衣・鑽石護甲", recipes: _r };
  }

  if (_sb_key === "arm_netherite") {
    let _r = [];
    if (_sb_alv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"minecraft:netherite_helmet",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"minecraft:netherite_chestplate",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},sell:{id:"minecraft:netherite_leggings",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"minecraft:netherite_boots",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_alv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"minecraft:netherite_helmet",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3,"minecraft:mending":1}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:12},sell:{id:"minecraft:netherite_chestplate",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3,"minecraft:mending":1}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:10},sell:{id:"minecraft:netherite_leggings",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3,"minecraft:mending":1}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"minecraft:netherite_boots",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3,"minecraft:mending":1}}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§b§l[防具商] 地獄合金重甲 (Lv2+)", recipes: _r };
  }

  if (_sb_key === "arm_exo") {
    let _r = [];
    if (_sb_alv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"oritech:exo_helmet",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"oritech:exo_chestplate",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:3},sell:{id:"oritech:exo_leggings",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"oritech:exo_boots",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_alv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"oritech:exo_helmet",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"oritech:exo_chestplate",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},buyB:{id:"oritech:platinum_ingot",count:3},sell:{id:"oritech:exo_leggings",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"oritech:exo_boots",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§6§l[防具商] Oritech 動力外骨骼 (Lv2+)", recipes: _r };
  }

  if (_sb_key === "arm_gadgets") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"celestech:neural_visor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:iron_ingot",count:6},sell:{id:"oritech:jetpack",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:parachute",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_alv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"celestech:advanced_neural_visor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"oritech:jetpack_elytra",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"superbwarfare:thermal_imaging_goggles",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_alv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:platinum_ingot",count:3},sell:{id:"celestech:hyperadvanced_neural_visor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"oritech:exo_jetpack",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:platinum_ingot",count:6},sell:{id:"oritech:jetpack_exo_elytra",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§b§l[防具商] 噴射背包・降落傘・護目鏡", recipes: _r };
  }

  if (_sb_key === "tech_ores") {
    return {
      title: "§d§l[科技物資] 戰略礦產收購＆輔助礦物 (防跳關)",
      recipes: [
        '{buy:{id:"minecraft:iron_ingot",count:16},sell:{id:"lightmanscurrency:coin_iron",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"minecraft:copper_ingot",count:16},sell:{id:"lightmanscurrency:coin_iron",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"minecraft:redstone",count:16},sell:{id:"lightmanscurrency:coin_iron",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"oritech:nickel_ingot",count:8},sell:{id:"lightmanscurrency:coin_iron",count:3},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"oritech:platinum_ingot",count:4},sell:{id:"lightmanscurrency:coin_iron",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:coal",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:quartz",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"minecraft:obsidian",count:8},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "tech_parts") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:iron_ingot",count:4},sell:{id:"celestech:steel_ingot",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:iron_ingot",count:4},sell:{id:"celestech:steel_plate",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:4},sell:{id:"celestech:copper_coil",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"celestech:silicon",count:8},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:redstone",count:4},sell:{id:"celestech:basic_circuit",count:2},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"oritech:biosteel_ingot",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"oritech:fluxite",count:4},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"celestech:titanium_plate",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"celestech:advanced_analysis_chip",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_wallLv >= 4) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"celestech:iridium_plate",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"celestech:solar_alloy_plate",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§d§l[科技物資] 幣＋礦代工：合金＆星際電路", recipes: _r };
  }

  if (_sb_key === "tech_ae2") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"ae2:charged_certus_quartz_crystal",count:8},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:4},sell:{id:"ae2:sky_stone_block",count:8},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"ae2:fluix_glass_cable",count:16},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ae2:crystal_resonance_generator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ae2:item_storage_cell_64k",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:2},sell:{id:"minecraft:ender_pearl",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"tempad:timedoor_projector",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},buyB:{id:"minecraft:iron_ingot",count:2},sell:{id:"tempad:location_card",count:2},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},buyB:{id:"minecraft:copper_ingot",count:4},sell:{id:"tempad:chronon_cell",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tempad:chronomark",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"tempad:time_steel",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tempad:tempad",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:4},sell:{id:"tempad:card_wallet",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:redstone",count:4},sell:{id:"tempad:location_broadcaster",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_wallLv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ae2:controller",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ae2:drive",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:redstone",count:4},sell:{id:"ae2:crafting_terminal",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tempad:workstation",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tempad:metronome",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_wallLv >= 4) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"fluxnetworks:flux_plug",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"fluxnetworks:flux_point",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"tempad:chronon_battery",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§d§l[科技物資] 幣＋礦代工：AE2・Flux・科幻傳送", recipes: _r };
  }

  if (_sb_key === "med_potions") {
    return {
      title: "§a§l[戰地醫護] 強化戰術藥水＆醫療包",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:strong_healing"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:strong_strength"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:long_night_vision"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:long_regeneration"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:long_swiftness"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:long_fire_resistance"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"minecraft:milk_bucket",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:medical_kit",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "med_gear") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"minecraft:golden_carrot",count:16},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:golden_apple",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"minecraft:enchanted_golden_apple",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"minecraft:totem_of_undying",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"sophisticatedbackpacks:backpack",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"sophisticatedbackpacks:iron_backpack",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"sophisticatedbackpacks:magnet_upgrade",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"sophisticatedbackpacks:feeding_upgrade",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 3) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"sophisticatedbackpacks:diamond_backpack",count:1},maxUses:9999,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"sophisticatedbackpacks:netherite_backpack",count:1},maxUses:9999,xp:0,rewardExp:0b}');
    }
    return { title: "§a§l[戰地醫護] 圖騰・精巧背包・醫療補給", recipes: _r };
  }

  if (_sb_key === "veh_ground") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:crowbar",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"automobility:auto_mechanic_table",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"automobility:crowbar",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:iron_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:sodayo_pick_up_hmg"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:nickel_ingot",count:8},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:lav_150"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:nickel_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:bmp_2"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:nickel_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:lav_ad"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:nickel_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:puma_atgm"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:platinum_ingot",count:8},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:t72av"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:m_1a_2"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:ztz_99a"}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 5) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:leopard2a7v"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:5},buyB:{id:"oritech:platinum_ingot",count:20},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:himars"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§6§l[載具官] 裝甲戰車・主戰坦克・防空車", recipes: _r };
  }

  if (_sb_key === "veh_air") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:drone",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:monitor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:iron_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:speedboat"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:nickel_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:ah_6"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:nickel_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:littlebird_armed"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:10},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:mi_28"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"oritech:platinum_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:a_10a"}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 5) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:ka52"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:5},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:j_16"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:6},buyB:{id:"oritech:platinum_ingot",count:24},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:ac_130h"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§6§l[載具官] 武裝直升機・戰機・無人機", recipes: _r };
  }

  if (_sb_key === "veh_heavy") {
    return {
      title: "§6§l[載具官] 充電維修・重砲・AP/飛彈軍械",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:charging_station",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:large_battery_pack",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:repair_tool",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:vehicle_reset_kit",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"fcp:rearm_station",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:mortar"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:1},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:tow"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:2},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:hpj_11"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:mk_42"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"superbwarfare:small_shell_ap",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"superbwarfare:small_shell_he",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:6},sell:{id:"superbwarfare:medium_shell_he",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:large_shell_ap",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:large_shell_he",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:8},sell:{id:"superbwarfare:small_rocket",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:medium_anti_ground_missile",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:medium_anti_air_missile",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:large_anti_ground_missile",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:large_aerial_bomb",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"superbwarfare:mortar_shell",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:heavy_ammo",count:32},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  return null;
}

function _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_cat) {
  if (!_sb_srv || !_sb_overworld || !_sb_pl) return false;
  let _sb_shop = _sb_getCategoryShop(_sb_p, _sb_cat, _sb_pl);
  if (!_sb_shop) {
    _sb_pl.tell("§c[商店] 找不到商店分類：" + _sb_cat);
    return false;
  }
  if (!_sb_shop.recipes || _sb_shop.recipes.length === 0) {
    _sb_pl.tell("§e[商店] §f「" + _sb_shop.title + "§f」目前項目已全數解鎖或需更高基地／防具商階級！");
    return false;
  }
  try {
    let _sb_TagParser = Java.loadClass("net.minecraft.nbt.TagParser");
    let _sb_v = _sb_overworld.createEntity("minecraft:villager");
    if (!_sb_v) return false;
    let _sb_snbt = '{Offers:{Recipes:[' + _sb_shop.recipes.join(",") + ']}}';
    let _sb_tag = _sb_TagParser.parseTag(_sb_snbt);
    _sb_v.readAdditionalSaveData(_sb_tag);
    _sb_v.setTradingPlayer(_sb_pl);
    _sb_v.openTradingScreen(_sb_pl, Component.literal(_sb_shop.title), 5);
    return true;
  } catch (_eShop) {
    console.warn("[StarfallBastion] Open shop error (" + _sb_cat + "): " + _eShop);
    return false;
  }
}

function _sb_ensureQuartermaster(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld) return;
  let _sb_qx = _sb_p.getInt("sb_core_x") + 4;
  let _sb_qy = _sb_p.getInt("sb_core_y");
  let _sb_qz = _sb_p.getInt("sb_core_z") - 4;
  let _sb_buttons = [
    { label: "槍械彈藥＆手榴彈 (8項)", cat: "qm_ammo" },
    { label: "初期槍械・基礎砲塔・建材 (7項)", cat: "qm_defense" },
    { label: "戰術空投・口糧・換幣 (9項)", cat: "qm_tactical" }
  ];
  let _sb_gear = {
    head: "minecraft:iron_helmet",
    chest: "minecraft:iron_chestplate",
    main: "tacz:ammo_box"
  };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _sb_qx, _sb_qy, _sb_qz,
    "sb_quartermaster", "§6§l[基地軍需官] 戰術彈藥＆補給", "SECURITY_01",
    "長官您好！請選擇需要的後勤分類開啟精簡商店：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), "west"
  );
}

function _sb_ensureEngineer(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_engineer_unlocked")) return;
  let _sb_ex = _sb_p.getInt("sb_core_x") + 8;
  let _sb_ey = _sb_p.getInt("sb_core_y");
  let _sb_ez = _sb_p.getInt("sb_core_z") + 4;
  let _sb_buttons = [
    { label: "深層礦機・雷射臂・Pipez (9項)", cat: "eng_mining" },
    { label: "防爆門・監控・MFFS力場", cat: "eng_fort" },
    { label: "置換工具＆建材 (6項)", cat: "eng_build" }
  ];
  let _sb_gear = { main: "superbwarfare:tactical_terminal" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _sb_ex, _sb_ey, _sb_ez,
    "sb_engineer", "§a§l[基地工程師] 礦機＆工事", "PROFESSOR_01",
    "礦機必須搭配終界雷射臂與目標設計器供電！請選擇分類：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), "west"
  );
}

function _sb_ensureVehicleDealer(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_vehicle_unlocked")) return;
  let _sb_vx = _sb_p.getInt("sb_core_x") + 5;
  let _sb_vy = _sb_p.getInt("sb_core_y");
  let _sb_vz = _sb_p.getInt("sb_core_z") + 22;
  let _sb_buttons = [
    { label: "裝甲戰車・坦克・防空車", cat: "veh_ground" },
    { label: "武裝直升機・戰機・無人機", cat: "veh_air" },
    { label: "充電站・重砲・AP/飛彈軍械", cat: "veh_heavy" }
  ];
  let _sb_gear = { main: "superbwarfare:crowbar" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _sb_vx, _sb_vy, _sb_vz,
    "sb_vehicle_dealer", "§6§l[軍武載具官] 裝甲・戰機・重砲庫", "JAYJASONBO",
    "13×13 東南停機坪＆5格機庫大門已淨空！集裝箱置於平地後拿「撬棍」右鍵部署（潛行右鍵回收）：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), "west"
  );
}

function _sb_ensureTechTrader(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_tech_trader_unlocked")) return;
  let _sb_tx = _sb_p.getInt("sb_core_x") + 8;
  let _sb_ty = _sb_p.getInt("sb_core_y");
  let _sb_tz = _sb_p.getInt("sb_core_z") - 4;
  let _sb_buttons = [
    { label: "戰略礦產收購＆輔助礦物 (防跳關)", cat: "tech_ores" },
    { label: "幣＋礦代工：合金＆星際電路", cat: "tech_parts" },
    { label: "幣＋礦代工：AE2 ＆ Flux電力", cat: "tech_ae2" }
  ];
  let _sb_gear = { main: "ae2:item_storage_cell_64k" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _sb_tx, _sb_ty, _sb_tz,
    "sb_tech_trader", "§d§l[科技物資商] 收購礦產＆合金代工", "PROFESSOR_01",
    "嚴守三軌戰略：我不直賣核心礦產與突變核心！多餘礦石可在此換幣，或以「信用幣＋戰略礦」委託代工：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), "south"
  );
}

function _sb_ensureHeavyArms(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_heavy_arms_unlocked")) return;
  let _sb_hx = _sb_p.getInt("sb_core_x") + 15;
  let _sb_hy = _sb_p.getInt("sb_core_y");
  let _sb_hz = _sb_p.getInt("sb_core_z") - 16;
  let _sb_buttons = [
    { label: "步槍・RPG・重機槍・手榴彈", cat: "ha_weapons" },
    { label: "軍規大批發彈藥＆火箭彈 (8項)", cat: "ha_ammo" },
    { label: "戰術瞄具・消音・擴容彈匣 (8項)", cat: "ha_attachments" },
    { label: "哨戒砲塔・防空・戰略彈頭", cat: "ha_turrets" }
  ];
  let _sb_gear = {
    head: "minecraft:diamond_helmet",
    chest: "minecraft:diamond_chestplate"
  };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _sb_hx, _sb_hy, _sb_hz,
    "sb_heavy_arms", "§c§l[重裝軍火官] RPG・配件・高階砲塔", "SECURITY_01",
    "重火力已就緒！南側工作區配有配件台與彈藥台，需要哪種軍火？",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), "west"
  );
}

function _sb_ensureMedicTrader(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_medic_unlocked")) return;
  let _sb_mx = _sb_p.getInt("sb_core_x") + 8;
  let _sb_my = _sb_p.getInt("sb_core_y");
  let _sb_mz = _sb_p.getInt("sb_core_z") + 8;
  let _sb_buttons = [
    { label: "戰術強化藥水＆醫療包 (8項)", cat: "med_potions" },
    { label: "不死圖騰・金蘋果・精巧背包", cat: "med_gear" }
  ];
  let _sb_gear = { main: "minecraft:totem_of_undying" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _sb_mx, _sb_my, _sb_mz,
    "sb_medic_trader", "§a§l[戰地醫護官] 藥水・圖騰・補給", "ARI",
    "夜戰前記得備妥力量藥水與不死圖騰！請選擇醫療補給分類：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), "west"
  );
}

function _sb_ensureArmorer(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  let _sb_alv = _sb_p.getInt("sb_armorer_lv");
  if (!_sb_overworld || _sb_alv < 1) return;
  let _sb_ax = _sb_p.getInt("sb_core_x") - 7;
  let _sb_ay = _sb_p.getInt("sb_core_y");
  let _sb_az = _sb_p.getInt("sb_core_z") + 3;
  let _sb_buttons = [
    { label: "鐵甲・防彈衣・鑽石護甲", cat: "arm_iron" }
  ];
  if (_sb_alv >= 2) {
    _sb_buttons.push(
      { label: "地獄合金重甲 (Lv2+)", cat: "arm_netherite" },
      { label: "Oritech 動力外骨骼 (Lv2+)", cat: "arm_exo" }
    );
  }
  _sb_buttons.push({ label: "噴射背包・降落傘・護目鏡", cat: "arm_gadgets" });
  let _sb_aName = (_sb_alv >= 3)
    ? "§6§l[頂級裝甲大師 Lv3] 合金與外骨骼"
    : ((_sb_alv === 2)
      ? "§b§l[外骨骼防具師 Lv2] 動力裝甲"
      : "§9§l[戰術防具商 Lv1] 護甲與背包");
  let _sb_gear = (_sb_alv >= 2)
    ? { head: "oritech:exo_helmet", chest: "oritech:exo_chestplate" }
    : { head: "minecraft:iron_helmet", chest: "minecraft:iron_chestplate", off: "minecraft:shield" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _sb_ax, _sb_ay, _sb_az,
    "sb_armorer", _sb_aName, "KNIGHT_02",
    "目前防具工坊階級：Lv" + _sb_alv + "。請挑選裝甲或飛行背包分類：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), "north"
  );
}

function _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld) return;
  let _sb_tx = _sb_p.getInt("sb_core_x") - 3;
  let _sb_ty = _sb_p.getInt("sb_core_y");
  let _sb_tz = _sb_p.getInt("sb_core_z") + 3;
  let _sb_coreLv = Math.max(1, _sb_p.getInt("sb_core_lv"));
  let _sb_wallLv = Math.max(1, _sb_p.getInt("sb_wall_lv"));
  let _sb_gateLv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _sb_armyLvT = _sb_getTroopLevel(_sb_p);
  let _sb_aeStr = _sb_p.getBoolean("sb_ae2_unlocked") ? "已建造" : "未解鎖";
  let _sb_greeting =
    "堡壘現況：核心 Lv" + _sb_coreLv +
    " | 基地 Lv" + _sb_wallLv +
    " | 軍備 Lv" + _sb_armyLvT +
    " | 城門 Lv" + _sb_gateLv +
    " | B1 AE2=" + _sb_aeStr +
    "\n購買升級物進背包即自動生效（擴建 Lv3+ 需同階核心與城門）：";
  let _sb_buttons = [
    { label: "基地擴建・核心血量・AE2機房", cat: "core_expand" },
    { label: "城門階級升級・一鍵修補門牆", cat: "core_gates" },
    { label: "解鎖軍官＆槍匠工作台", cat: "core_npcs" },
    { label: "招募村民衛隊・快進夜晚・換幣", cat: "core_ops" }
  ];
  let _sb_gear = {
    head: "minecraft:netherite_helmet",
    chest: "minecraft:netherite_chestplate",
    main: "minecraft:nether_star"
  };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _sb_tx, _sb_ty, _sb_tz,
    "sb_core_terminal", "§b§l[堡壘司令官] 升級・城門・衛隊終端", "KNIGHT_01",
    _sb_greeting, _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), "east"
  );
}

function _sb_isProtectedCrateBlock(_sb_bx, _sb_by, _sb_bz) {
  for (let _i = 0; _i < _sb_supplyCrates.length; _i++) {
    let _c = _sb_supplyCrates[_i];
    if (_c && _c.x === _sb_bx && _c.y === _sb_by && _c.z === _sb_bz) return true;
  }
  for (let _j = 0; _j < _sb_wildernessCrates.length; _j++) {
    let _w = _sb_wildernessCrates[_j];
    if (_w && _w.x === _sb_bx && _w.y === _sb_by && _w.z === _sb_bz) return true;
  }
  return false;
}

function _sb_spawnAirdropFlareFx(_sb_srv, _sb_sx, _sb_sy, _sb_sz) {
  for (let _fdy = 1; _fdy <= 14; _fdy += 2) {
    _sb_srv.runCommandSilent("particle minecraft:end_rod " + (_sb_sx + 0.5) + " " + (_sb_sy + _fdy) + " " + (_sb_sz + 0.5) + " 0.15 0.5 0.15 0.01 4 force");
  }
  _sb_srv.runCommandSilent("particle minecraft:firework " + (_sb_sx + 0.5) + " " + (_sb_sy + 1.5) + " " + (_sb_sz + 0.5) + " 0.6 1.5 0.6 0.05 32 force");
  _sb_srv.runCommandSilent("particle minecraft:campfire_signal_smoke " + (_sb_sx + 0.5) + " " + (_sb_sy + 2.0) + " " + (_sb_sz + 0.5) + " 0.25 1.8 0.25 0.01 10 force");
  _sb_srv.runCommandSilent("playsound minecraft:entity.firework_rocket.launch master @a " + _sb_sx + " " + _sb_sy + " " + _sb_sz + " 1.0 1.2");
  _sb_srv.runCommandSilent("playsound minecraft:entity.firework_rocket.twinkle master @a " + _sb_sx + " " + _sb_sy + " " + _sb_sz + " 1.0 1.1");
}

let _sb_supplyCrates = [];

function _sb_executeSupport(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_kind, _sb_consumeCoins) {
  if (!_sb_pl) return false;
  if (!_sb_overworld) _sb_overworld = _sb_srv.overworld();
  if (!_sb_overworld) return false;

  let _sb_type = String(_sb_kind || "").toLowerCase();
  let _sb_supKind = _sb_normalizeSupplyKind(_sb_type);
  let _sb_cdBase = _sb_supKind ? "supply" : _sb_type;
  let _sb_pname = String(_sb_pl.scoreboardName);
  let _sb_tick = Number(_sb_srv.tickCount);
  let _sb_pd = _sb_pl.persistentData;

  let _sb_cdMap = { airstrike: 900, supply: 1200, reinforce: 1800 };
  let _sb_costMap = { airstrike: 2, supply: 1, reinforce: 2 };
  if (!_sb_cdMap[_sb_cdBase]) {
    _sb_sendSupportHelp(_sb_pl);
    return false;
  }

  let _sb_cdKey = "sb_cd_" + _sb_cdBase;
  let _sb_until = _sb_pd.getInt(_sb_cdKey);
  if (_sb_tick < _sb_until) {
    let _sb_remSec = Math.ceil((_sb_until - _sb_tick) / 20);
    _sb_pl.tell("§e[戰術支援冷卻中] §f還需等待 §c" + _sb_remSec + " §f秒才能再次呼叫此支援！");
    return false;
  }

  if (_sb_consumeCoins) {
    let _sb_cost = _sb_costMap[_sb_cdBase];
    let _sb_have = 0;
    try { _sb_have = Number(_sb_pl.inventory.count("lightmanscurrency:coin_iron")); } catch (_e) { _sb_have = 0; }
    if (_sb_have < _sb_cost) {
      _sb_pl.tell("§c[鐵幣不足] §f呼叫此支援需要 §b" + _sb_cost + " 枚鐵幣§f（目前持有：" + _sb_have + " 枚）。擊殺敵軍或在軍需官以 10 銅幣換 1 鐵幣！");
      return false;
    }
    _sb_srv.runCommandSilent("clear " + _sb_pname + " lightmanscurrency:coin_iron " + _sb_cost);
  }

  _sb_pd.putInt(_sb_cdKey, _sb_tick + _sb_cdMap[_sb_cdBase]);

  if (_sb_type === "airstrike") {
    let _sb_cx = _sb_p.getInt("sb_core_x");
    let _sb_cz = _sb_p.getInt("sb_core_z");
    let _sb_lx = 0.0;
    let _sb_lz = 1.0;
    try {
      let _sb_look = _sb_pl.lookAngle;
      _sb_lx = Number(_sb_look.x);
      _sb_lz = Number(_sb_look.z);
    } catch (_eL) {}
    let _sb_hLen = Math.sqrt(_sb_lx * _sb_lx + _sb_lz * _sb_lz);
    if (_sb_hLen < 0.01) { _sb_lx = 0.0; _sb_lz = 1.0; _sb_hLen = 1.0; }
    let _sb_ux = _sb_lx / _sb_hLen;
    let _sb_uz = _sb_lz / _sb_hLen;
    let _sb_tx = Math.floor(Number(_sb_pl.x) + _sb_ux * 26);
    let _sb_tz = Math.floor(Number(_sb_pl.z) + _sb_uz * 26);
    if (Math.abs(_sb_tx - _sb_cx) < 16 && Math.abs(_sb_tz - _sb_cz) < 16) {
      let _sb_ox = _sb_tx - _sb_cx;
      let _sb_oz = _sb_tz - _sb_cz;
      let _sb_oLen = Math.sqrt(_sb_ox * _sb_ox + _sb_oz * _sb_oz);
      if (_sb_oLen < 0.1) { _sb_ox = _sb_ux; _sb_oz = _sb_uz; _sb_oLen = 1.0; }
      _sb_tx = Math.floor(_sb_cx + (_sb_ox / _sb_oLen) * 22);
      _sb_tz = Math.floor(_sb_cz + (_sb_oz / _sb_oLen) * 22);
    }
    let _sb_ty = _sb_findSurfaceY(_sb_overworld, _sb_tx, _sb_tz);
    _sb_srv.tell("§c§l[戰術空襲] §f" + _sb_pname + " 呼叫精準空襲！目標 (" + _sb_tx + ", " + _sb_tz + ")，轟炸機 3 秒後抵達！");
    try {
      let _sb_mBolt = _sb_overworld.createEntity("minecraft:lightning_bolt");
      if (_sb_mBolt) { _sb_mBolt.setPosition(_sb_tx + 0.5, _sb_ty, _sb_tz + 0.5); _sb_mBolt.setVisualOnly(true); _sb_mBolt.spawn(); }
    } catch (_eB) {}

    for (let _k = 0; _k < 5; _k++) {
      let _sb_off = (_k - 2) * 3;
      let _sb_bx = Math.floor(_sb_tx + _sb_ux * _sb_off);
      let _sb_bz = Math.floor(_sb_tz + _sb_uz * _sb_off);
      _sb_srv.scheduleInTicks(60 + _k * 10, () => {
        try {
          let _sb_by = _sb_findSurfaceY(_sb_overworld, _sb_bx, _sb_bz);
          _sb_overworld.explode(null, _sb_bx + 0.5, _sb_by + 0.5, _sb_bz + 0.5, 4.5, false, "none");
          let _sb_bolt = _sb_overworld.createEntity("minecraft:lightning_bolt");
          if (_sb_bolt) { _sb_bolt.setPosition(_sb_bx + 0.5, _sb_by, _sb_bz + 0.5); _sb_bolt.setVisualOnly(true); _sb_bolt.spawn(); }
        } catch (_eExp) {}
      });
    }
    return true;
  }

  if (_sb_supKind) {
    let _sb_lx = 0.0;
    let _sb_lz = 1.0;
    try {
      let _sb_look = _sb_pl.lookAngle;
      _sb_lx = Number(_sb_look.x);
      _sb_lz = Number(_sb_look.z);
    } catch (_eL2) {}
    let _sb_hLen = Math.sqrt(_sb_lx * _sb_lx + _sb_lz * _sb_lz);
    if (_sb_hLen < 0.01) { _sb_lx = 0.0; _sb_lz = 1.0; _sb_hLen = 1.0; }
    let _sb_sx = Math.floor(Number(_sb_pl.x) + (_sb_lx / _sb_hLen) * 3.0);
    let _sb_sz = Math.floor(Number(_sb_pl.z) + (_sb_lz / _sb_hLen) * 3.0);
    let _sb_sy = _sb_findSurfaceY(_sb_overworld, _sb_sx, _sb_sz);
    if (Math.abs(_sb_sy - Number(_sb_pl.y)) > 4) {
      _sb_sy = Math.floor(Number(_sb_pl.y));
    }
    let _sb_blkId = String(_sb_overworld.getBlock(_sb_sx, _sb_sy, _sb_sz).id);
    if (_sb_blkId !== "minecraft:air" && _sb_blkId !== "minecraft:cave_air" && _sb_blkId !== "minecraft:grass" && _sb_blkId !== "minecraft:short_grass") {
      _sb_sy = _sb_sy + 1;
    }

    let _sb_metaByKind = {
      ammo: { label: "[彈藥火力空投箱] 只能領取物資", zh: "彈藥火力空投箱", color: "gold" },
      medical: { label: "[醫療防彈空投箱] 只能領取物資", zh: "醫療防彈空投箱", color: "green" },
      materials: { label: "[建材礦物空投箱] 只能領取物資", zh: "建材礦物空投箱", color: "aqua" },
      ordnance: { label: "[重裝爆破空投箱] 只能領取物資", zh: "重裝爆破空投箱", color: "red" }
    };
    let _sb_km = _sb_metaByKind[_sb_supKind] || _sb_metaByKind.ammo;

    _sb_overworld.getBlock(_sb_sx, _sb_sy, _sb_sz).set("minecraft:barrel", { facing: "up", open: "false" });
    _sb_srv.runCommandSilent("data merge block " + _sb_sx + " " + _sb_sy + " " + _sb_sz + " {CustomName:'{\"text\":\"" + _sb_km.label + "\",\"color\":\"" + _sb_km.color + "\",\"bold\":true}'}");

    let _sb_expectedCounts = [];
    for (let _ci0 = 0; _ci0 < 27; _ci0++) _sb_expectedCounts.push(0);
    let _sb_putSlot = function (_slot, _itemExpr, _cnt) {
      if (_slot < 0 || _slot >= 27) return;
      _sb_srv.runCommandSilent("item replace block " + _sb_sx + " " + _sb_sy + " " + _sb_sz + " container." + _slot + " with " + _itemExpr + " " + _cnt);
      _sb_expectedCounts[_slot] = Math.max(_sb_expectedCounts[_slot], Number(_cnt));
    };

    let _sb_coreLvNow = Math.max(1, _sb_p.getInt("sb_core_lv"));
    let _sb_wallLvNow = Math.max(1, _sb_p.getInt("sb_wall_lv"));

    if (_sb_supKind === "medical") {
      _sb_putSlot(0, "superbwarfare:medical_kit", 4);
      _sb_putSlot(1, "superbwarfare:armor_plate", 6);
      _sb_putSlot(2, "minecraft:golden_apple", 4);
      _sb_putSlot(3, "minecraft:golden_carrot", 16);
      _sb_putSlot(4, "minecraft:cooked_beef", 12);
      _sb_putSlot(5, 'minecraft:potion[minecraft:potion_contents={potion:"minecraft:strong_healing"}]', 2);
      _sb_putSlot(6, 'minecraft:potion[minecraft:potion_contents={potion:"minecraft:long_regeneration"}]', 2);
      if (_sb_coreLvNow >= 2) {
        _sb_putSlot(7, "minecraft:milk_bucket", 1);
        _sb_putSlot(8, "superbwarfare:armor_plate", 4);
        _sb_putSlot(9, 'minecraft:potion[minecraft:potion_contents={potion:"minecraft:long_fire_resistance"}]', 2);
      }
    } else if (_sb_supKind === "materials") {
      _sb_putSlot(0, "minecraft:iron_ingot", 24);
      _sb_putSlot(1, "minecraft:copper_ingot", 24);
      _sb_putSlot(2, "minecraft:redstone", 24);
      _sb_putSlot(3, "minecraft:coal", 24);
      _sb_putSlot(4, "minecraft:deepslate_bricks", 64);
      _sb_putSlot(5, "superbwarfare:sandbag", 32);
      _sb_putSlot(6, "minecraft:torch", 32);
      if (_sb_coreLvNow >= 2 || _sb_wallLvNow >= 3) {
        _sb_putSlot(7, "oritech:nickel_ingot", 6);
      }
      if (_sb_wallLvNow >= 4) {
        _sb_putSlot(8, "oritech:platinum_ingot", 4);
      }
    } else if (_sb_supKind === "ordnance") {
      _sb_putSlot(0, "superbwarfare:medium_shell_he", 8);
      _sb_putSlot(1, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:rpg_rocket"}]', 6);
      _sb_putSlot(2, "superbwarfare:mortar_shell", 8);
      _sb_putSlot(3, "ballistix:landmine", 6);
      _sb_putSlot(4, "ballistix:grenadeincendiary", 4);
      _sb_putSlot(5, "superbwarfare:large_battery_pack", 2);
      _sb_putSlot(6, "superbwarfare:heavy_ammo", 32);
      if (_sb_coreLvNow >= 2 || _sb_wallLvNow >= 3) {
        _sb_putSlot(7, "superbwarfare:large_shell_ap", 6);
        _sb_putSlot(8, "superbwarfare:medium_aerial_bomb", 2);
      }
    } else {
      // ammo (default)
      _sb_putSlot(0, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:9mm"}]', 48);
      _sb_putSlot(1, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:556x45"}]', 48);
      _sb_putSlot(2, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:762x39"}]', 32);
      _sb_putSlot(3, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:12g"}]', 24);
      _sb_putSlot(4, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:308"}]', 16);
      _sb_putSlot(5, "ballistix:grenadeshrapnel", 4);
      _sb_putSlot(6, "minecraft:cooked_beef", 8);
      if (_sb_coreLvNow >= 2) {
        _sb_putSlot(7, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:556x45"}]', 32);
        _sb_putSlot(8, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:762x39"}]', 32);
      }
    }
    let _sb_supDist = Math.hypot(Number(_sb_pl.x) - _sb_p.getInt("sb_core_x"), Number(_sb_pl.z) - _sb_p.getInt("sb_core_z"));
    if (_sb_supDist >= 300) {
      _sb_putSlot(12, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:762x39"}]', 32);
      _sb_putSlot(13, "superbwarfare:medium_shell_he", 6);
      _sb_putSlot(14, "superbwarfare:armor_plate", 2);
      _sb_putSlot(15, "lightmanscurrency:coin_iron", 2);
    }
    if (_sb_supDist >= 600) {
      _sb_putSlot(16, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:50bmg"}]', 16);
      _sb_putSlot(17, 'tacz:ammo[minecraft:custom_data={AmmoId:"tacz:rpg_rocket"}]', 4);
      _sb_putSlot(18, "superbwarfare:large_shell_ap", 6);
      _sb_putSlot(19, "superbwarfare:medium_aerial_bomb", 2);
      _sb_putSlot(20, "minecraft:totem_of_undying", 1);
      _sb_putSlot(21, "lightmanscurrency:coin_gold", 1);
    }

    // Visual-only flare column (NEVER spawn lightning_bolt over airdrop crates)
    _sb_spawnAirdropFlareFx(_sb_srv, _sb_sx, _sb_sy, _sb_sz);

    let _sb_counts = [];
    try {
      let _sb_be = _sb_overworld.getBlock(_sb_sx, _sb_sy, _sb_sz).entity;
      for (let _s = 0; _s < 27; _s++) {
        let _st = _sb_be ? _sb_be.getItem(_s) : null;
        let _liveC = _st ? Number(_st.getCount()) : 0;
        _sb_counts.push(Math.max(_sb_expectedCounts[_s] || 0, _liveC));
      }
    } catch (_eCnt) {
      _sb_counts = _sb_expectedCounts.slice();
    }
    _sb_supplyCrates.push({ x: _sb_sx, y: _sb_sy, z: _sb_sz, expireTick: _sb_tick + 3600, counts: _sb_counts, kind: _sb_supKind });
    _sb_srv.tell("§b§l[緊急空投抵達] §f" + _sb_pname + " 呼叫的「§e" + _sb_km.zh + "§f」已降落於 §e(" + _sb_sx + ", " + _sb_sy + ", " + _sb_sz + ")§f（零雷擊防護・只能領取，拿光自動回收）！");
    return true;
  }

  if (_sb_type === "reinforce") {
    let _sb_px = Number(_sb_pl.x);
    let _sb_pz = Number(_sb_pl.z);
    _sb_srv.tell("§6§l[空降增援] §f" + _sb_pname + " 呼叫 2 台重裝堡壘機甲空降協防！");
    for (let _g = 0; _g < 2; _g++) {
      let _sb_gx = Math.floor(_sb_px + (_g === 0 ? 2 : -2));
      let _sb_gz = Math.floor(_sb_pz + 2);
      let _sb_gy = _sb_findSurfaceY(_sb_overworld, _sb_gx, _sb_gz);
      let _sb_mech = _sb_overworld.createEntity("minecraft:iron_golem");
      if (_sb_mech) {
        _sb_mech.setPosition(_sb_gx + 0.5, _sb_gy, _sb_gz + 0.5);
        if (typeof _sb_mech.setPersistenceRequired === "function") _sb_mech.setPersistenceRequired();
        _sb_mech.addTag("sb_support_mech");
        _sb_mech.setCustomName(Component.literal("§b§l[空降支援] 重裝堡壘機甲"));
        _sb_mech.setCustomNameVisible(true);
        try { _sb_mech.setPlayerCreated(true); } catch (_ePc) {}
        try {
          let _sb_attrCls = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
          let _sb_hpI = _sb_mech.getAttribute(_sb_attrCls.MAX_HEALTH);
          if (_sb_hpI) _sb_hpI.setBaseValue(150.0);
          _sb_mech.setHealth(150.0);
        } catch (_eHp) {}
        _sb_mech.spawn();
      }
    }
    _sb_srv.runCommandSilent("effect give @e[tag=sb_support_mech] minecraft:strength 600 1 true");
    _sb_srv.runCommandSilent("effect give @e[tag=sb_support_mech] minecraft:speed 600 0 true");
    return true;
  }
  return false;
}

function _sb_cmdStart(_sb_srv, _sb_p) {
  _sb_p.putBoolean("sb_started", true);
  _sb_applyPrepResume(_sb_srv, _sb_p);
  _sb_srv.runCommandSilent('title @a title {"text":"星殞堡壘 — 防衛戰開始！","color":"gold","bold":true}');
  _sb_srv.runCommandSilent('title @a subtitle {"text":"已切換生存模式！先探索近基地 (±26, ±26) 與 Ring 1 露天礦點！","color":"white"}');
  _sb_srv.tell("§a[星殞堡壘] §f防衛協議啟動！時間已解除凍結並切換為§a生存模式§f（難度：" + _sb_p.getString("sb_difficulty") + "）。");
  _sb_srv.tell("§e[採礦與卡關提示] §f基地內 (±26,±26) 與 R1 僅產 §f鐵/銅/紅石§f；§eR2(204m+)§f 採鎳、§dR3(462m+)§f 採鉑！Lv3/4/5 擴建需 T2/T3/T4 突變核心！");
}

function _sb_cmdPause(_sb_srv, _sb_overworld, _sb_p, _sb_target) {
  let _sb_tod = _sb_overworld ? (Number(_sb_overworld.dayTime()) % 24000) : 0;
  if (_sb_tod >= 12000) {
    _sb_replyTarget(_sb_target, "§c[星殞核心] 僅限白天非交戰期可暫停！");
    return;
  }
  let _sb_next = !_sb_p.getBoolean("sb_paused");
  if (_sb_next) {
    let _sb_lockT = _sb_overworld ? Number(_sb_overworld.dayTime()) : 1000;
    _sb_applyPrepPause(_sb_srv, _sb_overworld, _sb_p, _sb_lockT);
  } else {
    _sb_applyPrepResume(_sb_srv, _sb_p);
  }
  _sb_srv.tell("§e[星殞核心] §f基地已" + (_sb_next ? "暫停（時間凍結、敵怪清除、備戰冒險模式，鎖定 112 格基地範圍）" : "恢復生存運行") + "。");
}

function _sb_cmdDiff(_sb_srv, _sb_p, _sb_target, _sb_diffInput) {
  let _sb_diff = String(_sb_diffInput || "").trim().toLowerCase();
  if (_sb_diff === "relaxed" || _sb_diff === "standard" || _sb_diff === "nightmare" || _sb_diff === "apocalypse") {
    _sb_p.putString("sb_difficulty", _sb_diff);
    let _sb_cfg = _sb_getDiffConfig(_sb_diff);
    let _wfCfg = _sb_getWarfrontConfig(_sb_diff);
    if (!_sb_p.getBoolean("sb_started")) {
      let _cx = _sb_p.getInt("sb_core_x");
      let _cz = _sb_p.getInt("sb_core_z");
      _sb_p.putInt("sb_citadel_x", _cx + _wfCfg.citadelDist);
      _sb_p.putInt("sb_citadel_z", _cz + _wfCfg.citadelDist);
      _sb_p.putBoolean("sb_wf_initial_built", false);
      for (let _wi = 0; _wi < 24; _wi++) {
        _sb_p.putBoolean("sb_wf_built_" + _wi, false);
        _sb_p.remove("sb_wf_owner_" + _wi);
      }
      if (_sb_srv.overworld()) {
        _sb_ensureCitadel(_sb_srv, _sb_srv.overworld(), _sb_p);
      }
      _sb_syncCitadelWaypoint(_sb_srv, _sb_p, null);
    }
    _sb_srv.tell("§b[星殞核心] §f難度已切換為：" + _sb_diff + "（核心突破傷害=" + _sb_cfg.breachDmg + " | 主宰HP=" + _sb_cfg.bossHp + " | 敵堡距離=" + Math.round(_wfCfg.citadelDist * 1.414) + "m | 友營=" + _wfCfg.friendlyCount + " 敵營=" + _wfCfg.enemyCount + "）");
  } else {
    _sb_replyTarget(_sb_target, "§c可用難度：relaxed / standard / nightmare / apocalypse");
  }
}

function _sb_formatMarqueeLine(_sb_overworld, _sb_p) {
  let _sb_day = _sb_overworld ? (Math.floor(Number(_sb_overworld.dayTime()) / 24000) + 1) : 1;
  let _sb_tod = _sb_overworld ? (Number(_sb_overworld.dayTime()) % 24000) : 0;
  let _sb_pSpec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _sb_tlv = _sb_getTroopLevel(_sb_p);
  let _sb_dirArr = _sb_getNightAttackDirs(_sb_p, _sb_day, null, false);
  let _sb_dirTxt = _sb_dirArr.map(function(d) { return _sb_dirZh(d); }).join("／");
  let _sb_ops = _sb_buildWarfrontOutpostList(_sb_p);
  let _sb_fOps = 0;
  for (let _oi = 0; _oi < _sb_ops.length; _oi++) {
    if (_sb_ops[_oi].owner === "friendly") _sb_fOps++;
  }
  let _phase = _sb_p.getBoolean("sb_paused") ? "備戰暫停" : ((_sb_tod >= 12000) ? "夜間防衛" : "白天整備");
  return "§b[戰報跑馬燈] §eDay " + _sb_day + " (" + _phase + ") §7| §a核心 " + _sb_p.getInt("sb_core_hp") + "/" + _sb_p.getInt("sb_core_max_hp") +
    " §7| §b電網 Lv" + _sb_pSpec.lv + " (" + _sb_pSpec.kw + "kW) §7| §6軍備 Lv" + _sb_tlv +
    " §7| §d據點 " + _sb_fOps + "/" + _sb_ops.length + " §7| §c來犯方位: " + _sb_dirTxt;
}

function _sb_cmdStatus(_sb_overworld, _sb_p, _sb_target) {
  let _sb_marquee = _sb_formatMarqueeLine(_sb_overworld, _sb_p);
  if (_sb_target && typeof _sb_target.tell === "function") {
    _sb_replyTarget(_sb_target, _sb_marquee);
    return;
  }
  let _sb_day = _sb_overworld ? (Math.floor(Number(_sb_overworld.dayTime()) / 24000) + 1) : 1;
  let _sb_srvObj = _sb_overworld ? _sb_overworld.server : null;
  let _sb_st = _sb_getScaledStageConfig(_sb_day, _sb_srvObj, _sb_p);
  let _sb_pSpec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _sb_dirArr = _sb_getNightAttackDirs(_sb_p, _sb_day, null, false);
  let _sb_dirTxt = _sb_dirArr.map(function(d) { return _sb_dirZh(d); }).join("、");
  let _sb_pLabel = (_sb_pSpec.lv <= 0) ? "Lv0 (尚未建置)" : ("Lv" + _sb_pSpec.lv + "(" + _sb_pSpec.kw + "kW, HP=" + _sb_p.getInt("sb_power_hp") + "%)");
  _sb_replyTarget(_sb_target,
    "§b[星殞核心] §fDay=" + _sb_day + " (" + _sb_st.name + ", 怪上限=" + _sb_st.mobCap + " [" + _sb_st.playerCount + "人 " + _sb_st.quotaMult + "×])" +
    " | 暫停=" + _sb_p.getBoolean("sb_paused") +
    " | 難度=" + _sb_p.getString("sb_difficulty") +
    " | 核心HP=" + _sb_p.getInt("sb_core_hp") + "/" + _sb_p.getInt("sb_core_max_hp") +
    " | 電網=" + _sb_pLabel +
    " | 今夜襲向=" + _sb_dirTxt +
    " | 天候=" + _sb_p.getString("sb_weather_state") +
    " | 敵堡存活=" + _sb_p.getBoolean("sb_citadel_alive") +
    " | 通關=" + _sb_p.getBoolean("sb_victory")
  );
  _sb_replyTarget(_sb_target, _sb_marquee);
}

function _sb_cmdCitadel(_sb_srv, _sb_lvl, _sb_p, _sb_target, _sb_sub) {
  let _sub = String(_sb_sub || "").trim().toLowerCase();
  if (_sub === "rebuild") {
    if (_sb_target && typeof _sb_target.hasPermissions === "function" && !_sb_target.hasPermissions(2)) {
      _sb_replyTarget(_sb_target, "§c需要管理員權限才能重建敵方主堡。");
      return;
    }
    _sb_p.putBoolean("sb_citadel_alive", true);
    _sb_p.putBoolean("sb_victory", false);
    _sb_ensureCitadel(_sb_srv, _sb_lvl, _sb_p);
    _sb_replyTarget(_sb_target, "§d[偵察重建] §f已於 (" + _sb_p.getInt("sb_citadel_x") + ", " + _sb_p.getInt("sb_citadel_y") + ", " + _sb_p.getInt("sb_citadel_z") + ") 重新建造完整 Day-50 敵方異變主堡要塞（10 砲塔 + 35 特感守軍就緒）。");
    return;
  }
  _sb_syncCitadelWaypoint(_sb_srv, _sb_p, (_sb_target && typeof _sb_target.sendData === "function") ? _sb_target : null);
  let _pylons = _sb_countIntactShieldPylons(_sb_p, _sb_lvl);
  let _turrets = _sb_countActiveCitadelTurrets(_sb_p);
  let _bioIntact = (_sb_p.getInt("sb_citadel_turret_dead_mask") & (1 << _SB_CITADEL_BIOVAT.bit)) === 0;
  let _guards = _sb_p.getBoolean("sb_citadel_garrison_spawned") ? _sb_countAliveCitadelGuards(_sb_lvl, _sb_p.getInt("sb_citadel_x"), _sb_p.getInt("sb_citadel_y"), _sb_p.getInt("sb_citadel_z")) : 35;
  _sb_replyTarget(_sb_target,
    "§d[偵察座標] §f敵方異變主堡位於 (" +
    _sb_p.getInt("sb_citadel_x") + ", " +
    _sb_p.getInt("sb_citadel_y") + ", " +
    _sb_p.getInt("sb_citadel_z") + ") | 存活=" + _sb_p.getBoolean("sb_citadel_alive") +
    " | 護盾塔=" + _pylons + "/4 | 砲塔=" + _turrets + "/10 | 培育槽=" + (_bioIntact ? "運作中" : "已毀") +
    " | 特感守軍=" + _guards + " §7(已同步至 Xaero 地圖)"
  );
}

function _sb_cmdKit(_sb_srv, _sb_pl, _sb_target) {
  if (!_sb_pl) {
    _sb_replyTarget(_sb_target, "§c此指令需由玩家在遊戲內執行。");
    return;
  }
  _sb_giveStarterKit(_sb_srv, _sb_pl, true);
  _sb_pl.tell("§a[整備補給] §f已發放 §e滿彈 Glock 17 + 99發9mm§f、§b全套鐵裝+盾牌+鐵製三寶+16牛排§f、§a藍圖建築工具+全息平板+50萬電力複製器§f、任務書與 64 石磚！");
}

function _sb_cmdNuke(_sb_srv, _sb_p, _sb_target) {
  if (!_sb_p.getBoolean("sb_citadel_alive")) {
    _sb_replyTarget(_sb_target, "§e[星殞核心] 敵方主堡已摧毀。");
  } else {
    _sb_p.putBoolean("sb_nuke_active", true);
    _sb_p.putInt("sb_nuke_countdown_sec", 60);
    _sb_srv.tell("§c§l[戰略核打擊] 已鎖定敵方主堡座標，60 秒後引爆！");
  }
}

function _sb_cmdWeather(_sb_srv, _sb_overworld, _sb_p, _sb_target, _sb_wargInput) {
  let _sb_warg = String(_sb_wargInput || "").trim().toLowerCase();
  let _valid = ["clear", "calm", "storm", "fog", "dense_fog", "cyclone", "cyclone_wind", "thunder", "thunder_strike", "acid", "acid_storm"];
  if (_sb_overworld && _valid.indexOf(_sb_warg) !== -1) {
    let _sb_wstate = _sb_applyWeatherByDifficulty(_sb_srv, _sb_overworld, _sb_p, _sb_warg);
    _sb_srv.tell("§b[星殞氣象] §f天候指令已執行 (" + _sb_warg + ") -> 狀態=" + _sb_wstate + " | 觸發次數=" + _sb_p.getInt("sb_weather_events_triggered"));
  } else {
    _sb_replyTarget(_sb_target, "§c用法：/bastion weather <clear|storm|fog|cyclone|thunder|acid>");
  }
}

function _sb_cmdTriwave(_sb_srv, _sb_overworld, _sb_p, _sb_target) {
  if (_sb_overworld) {
    let _sb_day = Math.floor(Number(_sb_overworld.dayTime()) / 24000) + 1;
    let _sb_cnt = _sb_spawnTriDomainWave(_sb_srv, _sb_overworld, _sb_p, _sb_day, (_sb_day % 5 === 0), _sb_overworld.isRaining(), true);
    _sb_srv.tell("§c[三棲侵襲] §f已手動召喚海陸空三棲波次（本次生成 " + _sb_cnt + " 隻突擊單位）！");
  } else {
    _sb_replyTarget(_sb_target, "§c主世界尚未載入。");
  }
}

let _sb_cachedBuildMeta = null;
function _sb_getBuildMeta() {
  if (_sb_cachedBuildMeta) return _sb_cachedBuildMeta;
  let _meta = {
    version: "0.10.0",
    github_repo: "leacender01/2026_Starfall_Bastion",
    manifest_url: "https://github.com/leacender01/2026_Starfall_Bastion/releases/latest/download/manifest.json",
    client_mods_fingerprint: "",
    client_fingerprint: ""
  };
  try {
    let _Bridge = Java.loadClass("com.starfall.bridge.StarfallUpdateBridge");
    let _raw = String(_Bridge.readBuildMetaJson() || "");
    if (_raw) {
      let _parsed = JSON.parse(_raw);
      if (_parsed && _parsed.version) _meta.version = String(_parsed.version);
      if (_parsed && _parsed.github_repo) _meta.github_repo = String(_parsed.github_repo);
      if (_parsed && _parsed.manifest_url) _meta.manifest_url = String(_parsed.manifest_url);
      if (_parsed && _parsed.client_mods_fingerprint) _meta.client_mods_fingerprint = String(_parsed.client_mods_fingerprint);
      if (_parsed && _parsed.client_fingerprint) _meta.client_fingerprint = String(_parsed.client_fingerprint);
    }
  } catch (_eMeta) {
    console.warn("[StarfallBastion] Build meta read warn: " + _eMeta);
  }
  _sb_cachedBuildMeta = _meta;
  return _meta;
}

function _sb_compareSemver(_a, _b) {
  let _pa = String(_a || "0.0.0").replace(/^v/i, "").split(".");
  let _pb = String(_b || "0.0.0").replace(/^v/i, "").split(".");
  let _len = Math.max(_pa.length, _pb.length);
  for (let _i = 0; _i < _len; _i++) {
    let _na = parseInt(_pa[_i] || "0", 10) || 0;
    let _nb = parseInt(_pb[_i] || "0", 10) || 0;
    if (_na < _nb) return -1;
    if (_na > _nb) return 1;
  }
  return 0;
}

let _sb_asyncUpdateResult = { ready: false, ok: false, version: "", clientModsFp: "", clientFp: "", err: "" };
let _sb_updateState = {
  checking: false,
  lastCheckTick: -9999,
  announcedVersion: "",
  hasUpdate: false,
  remoteVersion: "",
  clientNeed: "none",
  clientDesc: "",
  manualReqPlayer: "",
  votes: {},
  voteMode: "",
  countdownSec: -1,
  lastCountdownTick: 0
};

function _sb_checkCloudUpdateAsync(_sb_srv, _sb_reqName) {
  if (_sb_updateState.checking) return false;
  let _meta = _sb_getBuildMeta();
  _sb_updateState.checking = true;
  _sb_updateState.manualReqPlayer = _sb_reqName ? String(_sb_reqName) : "";
  try {
    let _Bridge = Java.loadClass("com.starfall.bridge.StarfallUpdateBridge");
    let _okSpawn = Boolean(_Bridge.startManifestCheckAsync(String(_meta.manifest_url)));
    if (!_okSpawn) {
      _sb_updateState.checking = false;
      return false;
    }
    return true;
  } catch (_eSpawn) {
    _sb_updateState.checking = false;
    console.warn("[StarfallBastion] Update check spawn error: " + _eSpawn);
    return false;
  }
}

function _sb_broadcastUpdateBanner(_sb_srv, _sb_targetPlayer) {
  if (!_sb_updateState.hasUpdate) return;
  let _meta = _sb_getBuildMeta();
  let _clientColor = (_sb_updateState.clientNeed === "required")
    ? "red"
    : ((_sb_updateState.clientNeed === "recommended") ? "yellow" : "green");
  let _msgObj = [
    "",
    { "text": "\n[星殞雲端更新] ", "color": "aqua", "bold": true },
    { "text": "偵測到新版本 ", "color": "white" },
    { "text": "v" + _meta.version + " -> v" + _sb_updateState.remoteVersion + "\n", "color": "gold", "bold": true },
    { "text": "客戶端狀態：", "color": "gray" },
    { "text": _sb_updateState.clientDesc + "\n", "color": _clientColor, "bold": true },
    { "text": "[同意更新並重啟(保留存檔)]", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion update confirm" }, "hoverEvent": { "action": "show_text", "contents": "全體線上玩家確認後，伺服器將存檔關閉並自動下載更新後重開" } },
    { "text": "  " },
    { "text": "[同意更新＋重洗地圖]", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion update confirm_wipe" }, "hoverEvent": { "action": "show_text", "contents": "更新後清空 world/ 重新生成地圖再重開" } },
    { "text": "  " },
    { "text": "[取消]", "color": "gray", "clickEvent": { "action": "run_command", "value": "/bastion update cancel" } }
  ];
  let _sel = _sb_targetPlayer ? String(_sb_targetPlayer.scoreboardName) : "@a";
  _sb_srv.runCommandSilent("tellraw " + _sel + " " + JSON.stringify(_msgObj));
}

function _sb_processUpdateState(_sb_srv, _sb_tick) {
  let _meta = _sb_getBuildMeta();
  if (_sb_tick === 200 || (_sb_tick > 200 && (_sb_tick - _sb_updateState.lastCheckTick) >= 6000)) {
    _sb_updateState.lastCheckTick = _sb_tick;
    _sb_checkCloudUpdateAsync(_sb_srv, "");
  }

  let _rawPoll = null;
  try {
    let _BridgeP = Java.loadClass("com.starfall.bridge.StarfallUpdateBridge");
    _rawPoll = _BridgeP.pollManifestResult();
  } catch (_ePoll) {}

  if (_rawPoll !== null && _rawPoll !== undefined && String(_rawPoll) !== "") {
    let _rawStr = String(_rawPoll);
    let _res = { ok: false, version: "", clientModsFp: "", clientFp: "", err: "unknown" };
    if (_rawStr.startsWith("OK|")) {
      try {
        let _obj = JSON.parse(_rawStr.substring(3));
        _res = {
          ok: true,
          version: String((_obj && _obj.version) ? _obj.version : ""),
          clientModsFp: String((_obj && _obj.client_mods_fingerprint) ? _obj.client_mods_fingerprint : ""),
          clientFp: String((_obj && _obj.client_fingerprint) ? _obj.client_fingerprint : ""),
          err: ""
        };
      } catch (_eJp) {
        _res = { ok: false, version: "", clientModsFp: "", clientFp: "", err: String(_eJp) };
      }
    } else if (_rawStr.startsWith("ERR|")) {
      _res = { ok: false, version: "", clientModsFp: "", clientFp: "", err: _rawStr.substring(4) };
    }
    _sb_updateState.checking = false;
    let _reqName = _sb_updateState.manualReqPlayer;
    _sb_updateState.manualReqPlayer = "";
    let _reqPl = (_reqName && _reqName !== "__CONSOLE__") ? _sb_srv.playerList.getPlayerByName(_reqName) : null;

    if (!_res.ok) {
      if (_reqName) {
        _sb_replyTarget(_reqPl, "§c[雲端更新] §f檢查失敗：" + _res.err);
      }
    } else if (_sb_compareSemver(_meta.version, _res.version) < 0) {
      _sb_updateState.hasUpdate = true;
      _sb_updateState.remoteVersion = _res.version;
      if (_res.clientModsFp && _meta.client_mods_fingerprint && _res.clientModsFp !== _meta.client_mods_fingerprint) {
        _sb_updateState.clientNeed = "required";
        _sb_updateState.clientDesc = "必須更新客戶端（模組有變動，重開後請先跑一鍵更新器或重開 Prism 再連入！）";
      } else if (_res.clientFp && _meta.client_fingerprint && _res.clientFp !== _meta.client_fingerprint) {
        _sb_updateState.clientNeed = "recommended";
        _sb_updateState.clientDesc = "建議更新客戶端（任務書／設定檔有更新，舊客戶端可連線但建議更新同步）";
      } else {
        _sb_updateState.clientNeed = "none";
        _sb_updateState.clientDesc = "免更新客戶端（純伺服器腳本優化，重開後可直接連回！）";
      }
      if (_sb_updateState.announcedVersion !== _res.version || _reqName) {
        _sb_updateState.announcedVersion = _res.version;
        _sb_broadcastUpdateBanner(_sb_srv, _reqPl || null);
      }
    } else {
      _sb_updateState.hasUpdate = false;
      if (_reqName) {
        _sb_replyTarget(_reqPl, "§a[雲端更新] §f伺服器目前已是最新版 §ev" + _meta.version + "§f（雲端最新：v" + (_res.version || _meta.version) + "）。");
      }
    }
  }

  if (_sb_updateState.countdownSec >= 0 && (_sb_tick - _sb_updateState.lastCountdownTick) >= 20) {
    _sb_updateState.lastCountdownTick = _sb_tick;
    if (_sb_updateState.countdownSec === 0) {
      try {
        let _BridgeW = Java.loadClass("com.starfall.bridge.StarfallUpdateBridge");
        _BridgeW.writePendingUpdateMarker((_sb_updateState.voteMode === "wipe"), "v" + (_sb_updateState.remoteVersion || "latest"));
      } catch (_eFlag) {
        console.error("[StarfallBastion] Pending update marker write error: " + _eFlag);
      }
      _sb_updateState.countdownSec = -1;
      _sb_srv.runCommandSilent("save-all");
      _sb_srv.tell("§a§l[伺服器自動更新] §f已存檔並關閉伺服器進行更新（若使用自動重開啟動器，約 15～30 秒後即可重新連線）！");
      _sb_srv.runCommandSilent("stop");
    } else {
      if (_sb_updateState.countdownSec === 10 || _sb_updateState.countdownSec === 5 || _sb_updateState.countdownSec <= 3) {
        _sb_srv.tell("§e[伺服器重啟倒數] §f將於 §c" + _sb_updateState.countdownSec + " 秒§f 後自動更新並重開" + (_sb_updateState.voteMode === "wipe" ? "§6（含清空重建地圖）" : "§a（保留現有存檔）") + "...");
      }
      _sb_updateState.countdownSec--;
    }
  }
}

function _sb_cmdUpdate(_sb_srv, _sb_target, _sb_subInput) {
  let _sub = String(_sb_subInput || "check").trim().toLowerCase();
  if (_sub === "" || _sub === "check") {
    let _reqName = (_sb_target && _sb_target.scoreboardName) ? String(_sb_target.scoreboardName) : "__CONSOLE__";
    if (_sb_checkCloudUpdateAsync(_sb_srv, _reqName)) {
      _sb_replyTarget(_sb_target, "§b[雲端更新] §f正在檢查 GitHub 最新版本與客戶端相容性，請稍候 1～2 秒...");
    } else {
      _sb_replyTarget(_sb_target, "§e[雲端更新] §f正在進行版本檢查，請稍候。");
    }
    return;
  }

  if (_sub === "cancel") {
    if (_sb_target && _sb_target.scoreboardName && _sb_updateState.votes[String(_sb_target.scoreboardName)]) {
      delete _sb_updateState.votes[String(_sb_target.scoreboardName)];
    }
    if (_sb_updateState.countdownSec >= 0) {
      _sb_updateState.countdownSec = -1;
      _sb_updateState.votes = {};
      _sb_srv.tell("§e[更新投票] §f玩家已取消更新重啟倒數。");
    } else {
      _sb_replyTarget(_sb_target, "§7[更新投票] 已撤回你的重啟確認票。");
    }
    return;
  }

  if (_sub === "now" || _sub === "now_wipe") {
    _sb_updateState.voteMode = (_sub === "now_wipe") ? "wipe" : "keep";
    _sb_updateState.countdownSec = 5;
    _sb_updateState.lastCountdownTick = Number(_sb_srv.tickCount) - 20;
    _sb_srv.tell("§e§l[管理員觸發更新] §f將於 5 秒後執行更新並自動重啟" + (_sb_updateState.voteMode === "wipe" ? "（含重洗地圖）" : "（保留存檔）") + "！");
    return;
  }

  if (_sub === "confirm" || _sub === "confirm_wipe") {
    let _mode = (_sub === "confirm_wipe") ? "wipe" : "keep";
    if (!_sb_target || !_sb_target.scoreboardName) {
      _sb_cmdUpdate(_sb_srv, _sb_target, (_mode === "wipe") ? "now_wipe" : "now");
      return;
    }
    if (_sb_updateState.voteMode && _sb_updateState.voteMode !== _mode) {
      _sb_updateState.votes = {};
    }
    _sb_updateState.voteMode = _mode;
    let _pn = String(_sb_target.scoreboardName);
    _sb_updateState.votes[_pn] = true;
    let _totalOnline = Math.max(1, Number(_sb_srv.players.size()));
    let _voted = 0;
    let _plList = _sb_srv.players;
    for (let _i = 0; _i < _plList.size(); _i++) {
      let _op = _plList.get(_i);
      if (_op && _sb_updateState.votes[String(_op.scoreboardName)]) _voted++;
    }
    if (_voted >= _totalOnline) {
      _sb_updateState.countdownSec = 10;
      _sb_updateState.lastCountdownTick = Number(_sb_srv.tickCount) - 20;
      _sb_srv.tell("§a§l[全體同意更新] §f在線全體 (" + _voted + "/" + _totalOnline + ") 已確認！10 秒後存檔並自動更新重啟" + (_mode === "wipe" ? "§6（含重洗地圖）" : "§a（保留存檔）") + "！（輸入 §7/bastion update cancel§f 可取消）");
    } else {
      _sb_srv.tell("§b[更新確認投票] §f" + _pn + " 已同意更新重啟（進度 §e" + _voted + "/" + _totalOnline + "§f，其餘隊友請點擊上方按鈕或輸入 §a/bastion update " + _sub + "§f）。");
    }
    return;
  }

  _sb_replyTarget(_sb_target, "§c用法：/bastion update <check|confirm|confirm_wipe|cancel>");
}

PlayerEvents.loggedIn(_sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_pl = _sb_ev.player;
    let _sb_pd = _sb_pl.persistentData;
    let _sb_p = _sb_srv.persistentData;
    _sb_ensureDefaults(_sb_p);

    let _sb_isFirstLogin = !_sb_pd.getBoolean("sb_starter_given");
    if (_sb_isFirstLogin) {
      _sb_pd.putBoolean("sb_starter_given", true);
      _sb_giveStarterKit(_sb_srv, _sb_pl, false);
    } else {
      _sb_upgradePlayerCommunicators(_sb_pl);
    }
    _sb_srv.runCommandSilent("clear " + String(_sb_pl.scoreboardName) + " ftbquests:book");

    let _sb_pausedNow = _sb_p.getBoolean("sb_paused");
    _sb_syncPlayerPrepMode(_sb_srv, _sb_pl, _sb_pausedNow);
    _sb_clearGuardAggroOnPlayers(_sb_srv, _sb_pl.level, _sb_pl);

    // Delay welcome card 40 ticks so it prints AFTER TaCZ client login notices
    _sb_srv.scheduleInTicks(40, () => {
      try {
        let _sb_curPaused = _sb_srv.persistentData.getBoolean("sb_paused");
        let _sb_overworld = _sb_srv.overworld();
        let _sb_day = _sb_overworld ? (Math.floor(Number(_sb_overworld.dayTime()) / 24000) + 1) : 1;
        let _sb_modeText = _sb_curPaused ? "§e備戰暫停中（冒險模式，不可誤拆方塊）" : ("§aDay " + _sb_day + " 生存防衛戰進行中");
        _sb_pl.tell("§b§l========== 歡迎來到《星殞堡壘 Starfall Bastion》 ==========");
        _sb_pl.tell("§f目前狀態：" + _sb_modeText + " §7| 核心座標：(" + _sb_p.getInt("sb_core_x") + ", " + _sb_p.getInt("sb_core_z") + ")");
        if (_sb_isFirstLogin) {
          _sb_pl.tell("§a[開局前 60 秒・登陸必做]");
          _sb_pl.tell("§f  1. §e備戰安全鎖：§f目前為「冒險模式」，時間凍結且鎖定基地 112 格，先安心看任務與組隊（按 §bE§f 左上角或點下方按鈕邀請隊友）。");
          _sb_pl.tell("§f  2. §e任務與建牆：§f手持「§b[戰術通信機]§f」按 §eR§f 或右鍵開輪盤即可開啟任務書、全息建牆與呼叫空投支援；右鍵「CelesTech 全息平板」查星際科技。");
          _sb_pl.tell("§f  3. §e選難度＆開戰：§f輸入 §b/bastion diff <Tab>§f 選難度，人齊後輸入 §a/bastion start§f 切換生存並啟動 Day 1！");
          _sb_pl.tell("§f  4. §e床鋪＆夜魅自救：§f西南庭院 4 張遮雨床§c不能跳過夜晚§f，但能設重生點與防野生夜魅；遭夜魅抓起時§a按 Shift（或撐 3 秒）立刻掙脫並獲 8 秒緩降！§f");
          let _sb_pname = String(_sb_pl.scoreboardName);
          _sb_srv.runCommandSilent('title ' + _sb_pname + ' title {"text":"歡迎來到《星殞堡壘》","color":"aqua","bold":true}');
          _sb_srv.runCommandSilent('title ' + _sb_pname + ' subtitle {"text":"持戰術通信機按 R 開輪盤 | /bastion guide 看教學 | /bastion start 開戰","color":"white"}');
        } else {
          _sb_pl.tell("§7輸入 §b/bastion guide §7看錢包、磁吸、礦環與攻略 | §b/bastion help §7看全部指令（可按 §eTab §7補字）");
        }
        _sb_pl.tell("§b===========================================================");
        _sb_sendTeamPanel(_sb_srv, _sb_pl);
        _sb_syncCitadelWaypoint(_sb_srv, _sb_srv.persistentData, _sb_pl);
        if (_sb_updateState.hasUpdate) {
          _sb_broadcastUpdateBanner(_sb_srv, _sb_pl);
        }
      } catch (_sb_schedErr) {}
    });
    _sb_srv.scheduleInTicks(100, () => {
      try {
        _sb_syncCitadelWaypoint(_sb_srv, _sb_srv.persistentData, _sb_pl);
      } catch (_sb_cwSchedErr) {}
    });
  } catch (_sb_loginErr) {
    console.warn("[StarfallBastion] Login starter error: " + _sb_loginErr);
  }
});

PlayerEvents.loggedOut(_sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv) return;
    _sb_srv.scheduleInTicks(2, () => {
      try {
        let _sb_p = _sb_srv.persistentData;
        _sb_ensureDefaults(_sb_p);
        _sb_updateEmptyServerPause(_sb_srv, _sb_srv.overworld(), _sb_p);
      } catch (_eLo) {}
    });
  } catch (_eLo2) {}
});

PlayerEvents.respawned(_sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_pl = _sb_ev.player;
    if (!_sb_srv || !_sb_pl) return;
    _sb_clearGuardAggroOnPlayers(_sb_srv, _sb_pl.level, _sb_pl);
  } catch (_eRsp) {}
});

EntityEvents.spawned(_sb_ev => {
  let _sb_cancelPausedMob = false;
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv) return;
    let _sb_p = _sb_srv.persistentData;
    if (_sb_p.getBoolean("sb_paused") && _sb_isHostileMob(_sb_ev.entity)) {
      _sb_cancelPausedMob = true;
    }
  } catch (_sb_spawnErr) {}
  if (_sb_cancelPausedMob) {
    _sb_ev.cancel();
  }
});

function _sb_markPoiChestInteraction(_sb_srv, _sb_lvl, _sb_p, _sb_bx, _sb_bz, _sb_bid) {
  if (_sb_bid !== "lootr:lootr_chest" && _sb_bid !== "minecraft:chest") return;
  if (!_sb_lvl || String(_sb_lvl.dimension) !== "minecraft:overworld") return;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  for (let _i = 0; _i < _SB_WORLD_FEATURES.length; _i++) {
    let _f = _SB_WORLD_FEATURES[_i];
    if (_f.kind !== "pois") continue;
    if (!_sb_p.getBoolean("sb_wg_" + _f.id) || _sb_p.getBoolean("sb_poi_cleared_" + _f.id)) continue;
    let _dx = _sb_bx - (_cx + _f.x);
    let _dz = _sb_bz - (_cz + _f.z);
    if ((_dx * _dx + _dz * _dz) <= (16 * 16)) {
      _sb_p.putBoolean("sb_poi_cleared_" + _f.id, true);
      _sb_srv.tell("§a[據點探索完成] §f已開啟「§e" + _f.name + "§f」戰利品寶箱，小地圖已標記為已探索！");
      _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
      break;
    }
  }
}

BlockEvents.rightClicked(_sb_ev => {
  let _sb_cancelRc = false;
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv) return;
    if (_sb_handleOritechDoorClick(_sb_ev)) return;
    let _sb_p = _sb_srv.persistentData;
    _sb_ensureDefaults(_sb_p);
    if (_sb_ev.block && !_sb_ev.level.isClientSide()) {
      let _bxP = Math.floor(Number(_sb_ev.block.x));
      let _byP = Math.floor(Number(_sb_ev.block.y));
      let _bzP = Math.floor(Number(_sb_ev.block.z));
      let _px = _sb_p.getInt("sb_power_x");
      let _py = _sb_p.getInt("sb_power_y");
      let _pz = _sb_p.getInt("sb_power_z");
      if (_bxP === _px && (_byP === _py || _byP === _py + 1) && _bzP === _pz) {
        _sb_repairPowerPlant(_sb_srv, _sb_ev.level, _sb_p, _sb_ev.player);
        _sb_cancelRc = true;
      }
      if (!_sb_cancelRc && _sb_ev.player) {
        let _rigNodesRc = _sb_getAllOreNodes(_sb_p);
        for (let _rni = 0; _rni < _rigNodesRc.length; _rni++) {
          let _rn = _rigNodesRc[_rni];
          let _rlv = _sb_p.getInt("sb_rig_lv_" + _rn.id);
          if (_rlv <= 0) continue;
          let _rx = _sb_p.getInt("sb_rig_x_" + _rn.id);
          let _ry = _sb_p.getInt("sb_rig_y_" + _rn.id);
          let _rz = _sb_p.getInt("sb_rig_z_" + _rn.id);
          let _isOutputBarrel = (_bxP === (_rx + 1) && _byP === _ry && _bzP === _rz);
          let _inRigFootprint = (Math.abs(_bxP - _rx) <= 1 && Math.abs(_bzP - _rz) <= 1 && _byP >= _ry && _byP <= (_ry + 3));
          if (_inRigFootprint && !_isOutputBarrel) {
            _sb_cancelRc = true;
            if (_sb_ev.player.isShiftKeyDown()) {
              _sb_callOrUpgradeMinerRig(_sb_srv, _sb_ev.level, _sb_p, _sb_ev.player, _rn, false);
            } else {
              let _spRc = _sb_getMinerTierSpec(_rlv);
              let _totRc = _sb_p.getInt("sb_rig_total_" + _rn.id);
              let _pwrOn = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= Number(_sb_srv.tickCount));
              let _nxInfo = "§a已達最高階";
              if (_rlv < 5) {
                let _nxSpec = _sb_getMinerTierSpec(_rlv + 1);
                let _BrRc = null;
                try { _BrRc = Java.loadClass("com.starfall.bridge.StarfallStructurizeBridge"); } catch (_eBrRc) {}
                let _missRc = _sb_formatMinerMissing(_sb_ev.player, _nxSpec, _BrRc);
                _nxInfo = (_missRc.length === 0) ? ("§a可立即升至 Lv" + (_rlv + 1)) : ("§e升 Lv" + (_rlv + 1) + " 缺：" + _missRc.join("、"));
              }
              _sb_ev.player.tell("§6[挖礦機終端] §f「§e" + _rn.name + "§f」§bLv" + _rlv + " " + _spRc.name + "§f（" + _spRc.amount + " 礦/" + (_spRc.intervalTicks / 20) + " 秒" + (_pwrOn ? " §a+電網20%加速" : "") + "§f，累計 §e" + _totRc + "§f 礦）｜" + _nxInfo + "｜§e潛行+右鍵或通信機[礦點挖機]升級");
            }
            break;
          }
        }
      }
    }
    if (!_sb_cancelRc && !_sb_p.getBoolean("sb_paused")) {
      if (_sb_ev.block) {
        _sb_markPoiChestInteraction(_sb_srv, _sb_ev.level, _sb_p, Math.floor(Number(_sb_ev.block.x)), Math.floor(Number(_sb_ev.block.z)), String(_sb_ev.block.id));
      }
      if (_sb_handleSupportItem(_sb_ev) || _sb_handleUpgradeItem(_sb_ev)) return;
      return;
    }
    if (!_sb_cancelRc) {
      let _sb_pl = _sb_ev.player;
      if (!_sb_pl || _sb_pl.isCreative() || _sb_pl.isSpectator()) return;
      let _sb_itemId = String(_sb_ev.item ? _sb_ev.item.id : "");
      if (_sb_itemId === "ftbquests:book" || _sb_itemId === "celestech:holotablet" || _sb_itemId === "minecraft:echo_shard") return;
      _sb_cancelRc = true;
      let _sb_nowTick = Number(_sb_srv.tickCount);
      let _sb_lastWarn = _sb_pl.persistentData.getInt("sb_last_lock_warn");
      if ((_sb_nowTick - _sb_lastWarn) >= 60 || _sb_lastWarn === 0) {
        _sb_pl.persistentData.putInt("sb_last_lock_warn", _sb_nowTick);
        _sb_pl.tell("§e[備戰冒險模式] §f尚未開戰前無法互動或破壞方塊！請先右鍵打開任務書、用 §b/bastion diff §f選難度，人齊後輸入 §a/bastion start §f開戰！");
      }
    }
  } catch (_sb_rcErr) {}
  if (_sb_cancelRc) _sb_ev.cancel();
});

function _sb_onPoiChestBroken(_sb_ev) {
  try {
    if (!_sb_ev.level || _sb_ev.level.isClientSide() || !_sb_ev.server || !_sb_ev.block) return;
    let _sb_p = _sb_ev.server.persistentData;
    _sb_ensureDefaults(_sb_p);
    _sb_markPoiChestInteraction(_sb_ev.server, _sb_ev.level, _sb_p, Math.floor(Number(_sb_ev.block.x)), Math.floor(Number(_sb_ev.block.z)), String(_sb_ev.block.id));
  } catch (_eBrk) {}
}
BlockEvents.broken("lootr:lootr_chest", _sb_onPoiChestBroken);
BlockEvents.broken("minecraft:chest", _sb_onPoiChestBroken);

BlockEvents.placed(_sb_ev => {
  let _sb_shouldCancel = false;
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv || !_sb_ev.level) return;
    if (String(_sb_ev.level.dimension) !== "minecraft:overworld") return;
    let _sb_p = _sb_srv.persistentData;
    _sb_ensureDefaults(_sb_p);
    if (_sb_p.getBoolean("sb_victory")) return;
    let _sb_pl = _sb_ev.player;
    if (!_sb_pl) return;

    let _sb_bx = _sb_ev.block.x;
    let _sb_by = _sb_ev.block.y;
    let _sb_bz = _sb_ev.block.z;
    if (_sb_isVaultProtectedBlock(_sb_p, _sb_bx, _sb_by, _sb_bz) && (!_sb_pl || !_sb_pl.isCreative())) {
      _sb_pl.tell("§6[基地金庫] §f金庫展示區受防護力場保護，禁止放置或破壞方塊！");
      _sb_shouldCancel = true;
    }
    let _sb_cx = _sb_p.getInt("sb_core_x");
    let _sb_cy = _sb_p.getInt("sb_core_y");
    let _sb_cz = _sb_p.getInt("sb_core_z");
    let _sb_dx = _sb_bx - _sb_cx;
    let _sb_dz = _sb_bz - _sb_cz;
    if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) > (112 * 112)) {
      let _sb_surfY = _sb_findSurfaceY(_sb_ev.level, _sb_bx, _sb_bz, _sb_by);
      if (_sb_by > (_sb_surfY + 18)) {
        _sb_p.putInt("sb_skybridge_blocked_count", _sb_p.getInt("sb_skybridge_blocked_count") + 1);
        _sb_pl.tell("§c[防空禁建] 基地外高空超過地表 18 格禁止疊方塊越界！");
        _sb_shouldCancel = true;
      }
    }
    if (!_sb_shouldCancel && !(_sb_bx === _sb_cx && _sb_by === _sb_cy && _sb_bz === _sb_cz)) {
      _sb_markPlayerPlacedBlock(_sb_p, _sb_bx, _sb_by, _sb_bz, _sb_srv);
    }
  } catch (_sb_skyErr) {
    console.warn("[StarfallBastion] Sky-bridge check error: " + _sb_skyErr);
  }
  if (_sb_shouldCancel) _sb_ev.cancel();
});

function _sb_isRigProtectedBlock(_sb_p, _sb_bx, _sb_by, _sb_bz) {
  let _nodes = _sb_getAllOreNodes(_sb_p);
  for (let _i = 0; _i < _nodes.length; _i++) {
    let _n = _nodes[_i];
    if (_sb_p.getInt("sb_rig_lv_" + _n.id) <= 0) continue;
    let _rx = _sb_p.getInt("sb_rig_x_" + _n.id);
    let _ry = _sb_p.getInt("sb_rig_y_" + _n.id);
    let _rz = _sb_p.getInt("sb_rig_z_" + _n.id);
    if (Math.abs(_sb_bx - _rx) <= 1 && Math.abs(_sb_bz - _rz) <= 1 && _sb_by >= _ry && _sb_by <= (_ry + 3)) {
      return true;
    }
  }
  return false;
}

function _sb_isBreakableNaturalClutter(_sb_bid) {
  let _id = String(_sb_bid || "");
  return (
    _id === "minecraft:short_grass" ||
    _id === "minecraft:tall_grass" ||
    _id === "minecraft:fern" ||
    _id === "minecraft:large_fern" ||
    _id === "minecraft:dead_bush" ||
    _id === "minecraft:dandelion" ||
    _id === "minecraft:poppy" ||
    _id === "minecraft:vine" ||
    _id === "minecraft:snow" ||
    _id === "minecraft:torch" ||
    _id === "minecraft:wall_torch" ||
    _id === "minecraft:cobweb" ||
    _id === "minecraft:fire" ||
    _id === "minecraft:bamboo" ||
    _id === "minecraft:sugar_cane" ||
    _id.indexOf("leaves") !== -1 ||
    _id.indexOf("flower") !== -1 ||
    _id.indexOf("sapling") !== -1
  );
}

BlockEvents.broken(_sb_ev => {
  try {
    if (!_sb_ev.level || _sb_ev.level.isClientSide() || !_sb_ev.server || !_sb_ev.block) return;
    if (String(_sb_ev.level.dimension) !== "minecraft:overworld") return;
    let _sb_p = _sb_ev.server.persistentData;
    _sb_ensureDefaults(_sb_p);
    let _bx = _sb_ev.block.x;
    let _by = _sb_ev.block.y;
    let _bz = _sb_ev.block.z;
    let _sb_pl = _sb_ev.player;
    let _isCreat = Boolean(_sb_pl && _sb_pl.isCreative());

    if (_sb_isVaultProtectedBlock(_sb_p, _bx, _by, _bz) && !_isCreat) {
      _sb_ev.cancel();
      if (_sb_pl && typeof _sb_pl.tell === "function") {
        _sb_pl.tell("§6[基地金庫] §f金庫展示區受防護力場保護，不可破壞或取走裝飾幣堆！");
      }
      return;
    }
    let _sb_opHit = _sb_isOutpostCoreBlock(_sb_p, _bx, _by, _bz);
    if (_sb_opHit && !_isCreat) {
      _sb_ev.cancel();
      if (_sb_pl && typeof _sb_pl.tell === "function") {
        _sb_pl.tell("§e[戰地佔領規則] §f據點「§c" + _sb_opHit.code + " Lv" + _sb_opHit.tier + "§f」核心受裝甲保護無法挖掘！請留在據點 §b18 格範圍內 §f駐守直到佔領條達 §a100%§f！");
      }
      return;
    }
    if (_sb_isProtectedCrateBlock(_bx, _by, _bz) && !_isCreat) {
      _sb_ev.cancel();
      if (_sb_pl && typeof _sb_pl.tell === "function") {
        _sb_pl.tell("§b[空投補給箱] §f請直接右鍵開啟領取物資（拿光自動回收），無法破壞箱體！");
      }
      return;
    }
    if (_sb_isRigProtectedBlock(_sb_p, _bx, _by, _bz) && !_isCreat) {
      _sb_ev.cancel();
      if (_sb_pl && typeof _sb_pl.displayClientMessage === "function") {
        _sb_pl.displayClientMessage(Component.literal("§6[自動挖礦機] §f礦機本體受裝甲保護不可拆解（輸出礦物請由右側木桶領取）！"), true);
      }
      return;
    }
    if (!_isCreat) {
      let _bid = String(_sb_ev.block.id);
      if (!_sb_isPlayerPlacedBlock(_sb_p, _bx, _by, _bz, _sb_ev.server) && !_sb_isBreakableNaturalClutter(_bid)) {
        _sb_ev.cancel();
        if (_sb_pl && typeof _sb_pl.displayClientMessage === "function") {
          _sb_pl.displayClientMessage(Component.literal("§e[防拆保護] §f地圖建築與礦脈不可挖掘，請用資金部署挖礦機與全息建牆！（僅可拆除自建方塊）"), true);
        }
        return;
      }
    }
    _sb_unmarkPlayerPlacedBlock(_sb_p, _bx, _by, _bz, _sb_ev.server);
  } catch (_ePbBrk) {}
});

BlockEvents.placed("ballistix:nuclear", _sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_p = _sb_srv.persistentData;
    if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_nuke_active")) return;
    let _sb_bx = _sb_ev.block.x;
    let _sb_bz = _sb_ev.block.z;
    let _sb_dx = _sb_bx - _sb_p.getInt("sb_citadel_x");
    let _sb_dz = _sb_bz - _sb_p.getInt("sb_citadel_z");
    if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) <= (96 * 96)) {
      _sb_p.putBoolean("sb_nuke_active", true);
      _sb_p.putInt("sb_nuke_countdown_sec", 60);
      _sb_srv.tell("§c§l[戰略核打擊] 已於敵方主堡外圍部署戰略核彈頭！倒數 60 秒引爆！");
    }
  } catch (_sb_placeErr) {}
});

BlockEvents.broken("minecraft:beacon", _sb_ev => {
  let _sb_cancelBreak = false;
  let _sb_pylonsWarn = 0;
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv || !_sb_ev.level) return;
    if (String(_sb_ev.level.dimension) !== "minecraft:overworld") return;
    let _sb_p = _sb_srv.persistentData;
    if (!_sb_p.getBoolean("sb_citadel_alive")) return;
    if (
      _sb_ev.block.x === _sb_p.getInt("sb_citadel_x") &&
      _sb_ev.block.y === _sb_p.getInt("sb_citadel_y") &&
      _sb_ev.block.z === _sb_p.getInt("sb_citadel_z")
    ) {
      let _intactPylons = (_sb_p.getInt("sb_citadel_version") >= 2) ? _sb_countIntactShieldPylons(_sb_p, _sb_ev.level) : 0;
      if (_intactPylons > 0) {
        _sb_cancelBreak = true;
        _sb_pylonsWarn = _intactPylons;
        if (_sb_ev.player && typeof _sb_ev.player.tell === "function") {
          _sb_ev.player.tell("§c§l[主堡護盾啟動] 仍有 §e" + _sb_pylonsWarn + "/4 §c座內城護盾雷射塔運作中！請先摧毀內城四角護盾塔（或直接以戰略核彈夷平）！");
        }
      } else {
        _sb_completeCitadelVictory(_sb_srv, _sb_ev.level, _sb_p, "direct_assault");
      }
    }
  } catch (_sb_breakErr) {
    console.warn("[StarfallBastion] Citadel beacon break error: " + _sb_breakErr);
  }
  if (_sb_cancelBreak) {
    _sb_ev.cancel();
  }
});

ItemEvents.rightClicked("ballistix:laserdesignator", _sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_p = _sb_srv.persistentData;
    if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_nuke_active")) return;
    let _sb_pl = _sb_ev.player;
    let _sb_dx = Number(_sb_pl.x) - _sb_p.getInt("sb_citadel_x");
    let _sb_dz = Number(_sb_pl.z) - _sb_p.getInt("sb_citadel_z");
    if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) <= (96 * 96)) {
      _sb_p.putBoolean("sb_nuke_active", true);
      _sb_p.putInt("sb_nuke_countdown_sec", 60);
      _sb_srv.tell("§c§l[雷射誘導鎖定] 戰略核打擊信標已啟動！倒數 60 秒轟炸敵方主堡！");
    } else {
      _sb_pl.tell("§e[雷射指示器] §f請接近敵方主堡 (" + _sb_p.getInt("sb_citadel_x") + ", " + _sb_p.getInt("sb_citadel_z") + ") 半徑 96 格內鎖定引導！");
    }
  } catch (_sb_clickErr) {}
});

function _sb_handleSupportItem(_sb_ev) {
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv || !_sb_ev.item || !_sb_ev.player) return false;
    let _sb_DC = Java.loadClass("net.minecraft.core.component.DataComponents");
    let _sb_CD = Java.loadClass("net.minecraft.world.item.component.CustomData");
    let _sb_cdata = _sb_ev.item.getOrDefault(_sb_DC.CUSTOM_DATA, _sb_CD.EMPTY);
    if (!_sb_cdata) return false;
    let _sb_tag = _sb_cdata.copyTag();
    if (_sb_tag && _sb_tag.contains("sb_support")) {
      let _sb_curT = Number(_sb_srv.tickCount);
      let _sb_lastB = _sb_ev.player.persistentData.getInt("sb_last_beacon_tick");
      if (_sb_lastB > 0 && (_sb_curT - _sb_lastB) < 5) {
        _sb_ev.cancel();
        return true;
      }
      _sb_ev.player.persistentData.putInt("sb_last_beacon_tick", _sb_curT);

      let _sb_kind = String(_sb_tag.getString("sb_support"));
      let _sb_p = _sb_srv.persistentData;
      _sb_ensureDefaults(_sb_p);
      let _sb_ok = _sb_executeSupport(_sb_srv, _sb_ev.level, _sb_p, _sb_ev.player, _sb_kind, false);
      if (_sb_ok) {
        _sb_ev.item.shrink(1);
      }
      _sb_ev.cancel();
      return true;
    }
  } catch (_sb_supErr) {
    console.warn("[StarfallBastion] Support beacon error: " + _sb_supErr);
  }
  return false;
}

ItemEvents.rightClicked("minecraft:compass", _sb_handleSupportItem);
ItemEvents.rightClicked("minecraft:firework_rocket", _sb_handleSupportItem);
ItemEvents.rightClicked("minecraft:recovery_compass", _sb_handleSupportItem);

let _sb_wildernessCrates = [];

function _sb_tickWildernessDrops(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  for (let _i = _sb_wildernessCrates.length - 1; _i >= 0; _i--) {
    let _wc = _sb_wildernessCrates[_i];
    if (_sb_tick >= _wc.expireTick) {
      let _curId = String(_sb_overworld.getBlock(_wc.x, _wc.y, _wc.z).id);
      if (_curId === "minecraft:barrel" || _curId === "lootr:lootr_barrel") {
        _sb_overworld.getBlock(_wc.x, _wc.y, _wc.z).set("minecraft:air");
      }
      _sb_wildernessCrates.splice(_i, 1);
    }
  }
  if (_sb_tick <= 0 || _sb_tick % 12000 !== 0) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused")) return;
  if (_sb_wildernessCrates.length >= 2) return;

  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _rz = _sb_p.getInt("sb_citadel_z");
  let _players = _sb_srv.players;
  if (!_players) return;

  for (let _pi = 0; _pi < _players.size() && _sb_wildernessCrates.length < 2; _pi++) {
    let _pl = _players.get(_pi);
    if (!_pl || _pl.isSpectator()) continue;
    if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
    let _dCore = Math.hypot(Number(_pl.x) - _cx, Number(_pl.z) - _cz);
    let _dCit = Math.hypot(Number(_pl.x) - _rx, Number(_pl.z) - _rz);
    if (_dCore < 300 || _dCit < 250) continue;

    let _lx = 0.0, _lz = 1.0;
    try {
      let _lk = _pl.lookAngle;
      _lx = Number(_lk.x);
      _lz = Number(_lk.z);
    } catch (_eL) {}
    let _hl = Math.hypot(_lx, _lz);
    if (_hl < 0.01) { _lx = 0.0; _lz = 1.0; _hl = 1.0; }
    let _dist = 32 + Math.floor(Math.random() * 24);
    let _dx = Math.floor(Number(_pl.x) + (_lx / _hl) * _dist);
    let _dz = Math.floor(Number(_pl.z) + (_lz / _hl) * _dist);
    let _dy = _sb_findSafeBuildY(_sb_overworld, _dx, _dz).y;
    let _blkId = Platform.isLoaded("lootr") ? "lootr:lootr_barrel" : "minecraft:barrel";
    let _lt = (_dCore >= 600) ? "starfall_bastion:chests/wilderness_drop_600" : "starfall_bastion:chests/wilderness_drop_300";
    _sb_overworld.getBlock(_dx, _dy, _dz).set(_blkId, { facing: "up", open: "false" });
    _sb_srv.runCommandSilent('data merge block ' + _dx + ' ' + _dy + ' ' + _dz + ' {LootTable:"' + _lt + '"}');
    _sb_spawnAirdropFlareFx(_sb_srv, _dx, _dy, _dz);
    _sb_srv.tell("§b[荒野空投信號] §f偵測到運輸機空投物資墜落於 §e(" + _dx + ", " + _dy + ", " + _dz + ")§f！");
    _sb_wildernessCrates.push({ x: _dx, y: _dy, z: _dz, expireTick: _sb_tick + 12000 });
  }
}

function _sb_extinguishFireAroundCrate(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  try {
    let _offs = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [1, 1, 0], [-1, 1, 0], [0, 1, 1], [0, 1, -1]];
    for (let _oi = 0; _oi < _offs.length; _oi++) {
      let _fblk = _sb_lvl.getBlock(_sb_cx + _offs[_oi][0], _sb_cy + _offs[_oi][1], _sb_cz + _offs[_oi][2]);
      let _fid = String(_fblk.id || "");
      if (_fid === "minecraft:fire" || _fid === "minecraft:soul_fire") {
        _fblk.set("minecraft:air");
      }
    }
  } catch (_eFire) {}
}

function _sb_tickSupplyCrates(_sb_srv, _sb_overworld, _sb_tick) {
  if (_sb_wildernessCrates.length > 0) {
    for (let _wi = 0; _wi < _sb_wildernessCrates.length; _wi++) {
      let _wc = _sb_wildernessCrates[_wi];
      _sb_extinguishFireAroundCrate(_sb_overworld, _wc.x, _wc.y, _wc.z);
    }
  }
  if (_sb_supplyCrates.length === 0) return;
  let _sb_BlockCls = Java.loadClass("net.minecraft.world.level.block.Block");
  for (let _i = _sb_supplyCrates.length - 1; _i >= 0; _i--) {
    let _c = _sb_supplyCrates[_i];
    let _blk = _sb_overworld.getBlock(_c.x, _c.y, _c.z);
    if (String(_blk.id) !== "minecraft:barrel") {
      _sb_supplyCrates.splice(_i, 1);
      continue;
    }
    _sb_extinguishFireAroundCrate(_sb_overworld, _c.x, _c.y, _c.z);
    let _be = _blk.entity;
    if (!_be) continue;
    let _total = 0;
    let _rejected = false;
    for (let _s = 0; _s < 27; _s++) {
      let _st = _be.getItem(_s);
      let _cur = _st ? Number(_st.getCount()) : 0;
      let _allowed = _c.counts[_s] || 0;
      if (_cur > _allowed) {
        let _extra = _st.copy();
        _extra.setCount(_cur - _allowed);
        if (_allowed <= 0) {
          _st.setCount(0);
        } else {
          _st.setCount(_allowed);
        }
        _be.setItem(_s, _st);
        _be.setChanged();
        try { _sb_BlockCls.popResource(_sb_overworld, _blk.pos.above(), _extra); } catch (_ePop) {}
        _rejected = true;
        _total += _allowed;
      } else {
        _c.counts[_s] = _cur;
        _total += _cur;
      }
    }
    if (_rejected) {
      let _players = _sb_srv.players;
      for (let _pi = 0; _pi < _players.size(); _pi++) {
        let _pl = _players.get(_pi);
        let _dx = Number(_pl.x) - _c.x;
        let _dz = Number(_pl.z) - _c.z;
        if ((_dx * _dx + _dz * _dz) <= 64) {
          _pl.tell("§e[空投補給箱] §f此補給箱僅供領取物資，不可放入物品（已自動退回）！");
        }
      }
    }
    if (_total <= 0 || _sb_tick >= _c.expireTick) {
      try { _be.clearContent(); } catch (_eClr) {}
      _blk.set("minecraft:air");
      _sb_srv.runCommandSilent("particle minecraft:cloud " + (_c.x + 0.5) + " " + (_c.y + 0.5) + " " + (_c.z + 0.5) + " 0.4 0.4 0.4 0.05 16 force");
      _sb_supplyCrates.splice(_i, 1);
    }
  }
}

let _sb_gateOpenMap = {};
let _sb_gateManualUntil = {};

function _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _sb_wx, _sb_cy, _sb_wz, _sb_face, _sb_wallId, _sb_topDy, _sb_capBlk, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined && _sb_gateLv !== null) ? Number(_sb_gateLv) : 1;
  if (_glv <= 1) {
    _sb_srv.runCommandSilent("setblock " + _sb_wx + " " + _sb_cy + " " + _sb_wz + " minecraft:oak_door[facing=" + _sb_face + ",half=lower,hinge=left,open=false]");
    _sb_srv.runCommandSilent("setblock " + _sb_wx + " " + (_sb_cy + 1) + " " + _sb_wz + " minecraft:oak_door[facing=" + _sb_face + ",half=upper,hinge=left,open=false]");
  } else if (_glv === 2) {
    _sb_srv.runCommandSilent("setblock " + _sb_wx + " " + _sb_cy + " " + _sb_wz + " minecraft:iron_door[facing=" + _sb_face + ",half=lower,hinge=left,open=false]");
    _sb_srv.runCommandSilent("setblock " + _sb_wx + " " + (_sb_cy + 1) + " " + _sb_wz + " minecraft:iron_door[facing=" + _sb_face + ",half=upper,hinge=left,open=false]");
  } else {
    _sb_srv.runCommandSilent("setblock " + _sb_wx + " " + _sb_cy + " " + _sb_wz + " oritech:tech_door[facing=" + _sb_face + ",open=false]");
    _sb_srv.runCommandSilent("setblock " + _sb_wx + " " + (_sb_cy + 1) + " " + _sb_wz + " oritech:tech_door_hinge[facing=" + _sb_face + ",open=false]");
  }
  let _lintel = (_glv >= 4) ? "securitycraft:reinforced_deepslate_bricks" : _sb_wallId;
  for (let _dy = 2; _dy <= _sb_topDy; _dy++) {
    let _blk = (_dy === _sb_topDy && _sb_capBlk) ? _sb_capBlk : _lintel;
    _sb_lvl.getBlock(_sb_wx, _sb_cy + _dy, _sb_wz).set(_blk);
  }
}

function _sb_setIronDoorPanelOpen(_sb_lvl, _sb_bx, _sb_by, _sb_bz, _sb_openBool) {
  try {
    let _sb_Pos = Java.loadClass("net.minecraft.core.BlockPos");
    let _sb_DoorBlock = Java.loadClass("net.minecraft.world.level.block.DoorBlock");
    let _sb_Bool = Java.loadClass("java.lang.Boolean");
    let _sb_pos = new _sb_Pos(_sb_bx, _sb_by, _sb_bz);
    let _sb_upPos = _sb_pos.above();
    if (String(_sb_lvl.getBlock(_sb_bx, _sb_by, _sb_bz).id) !== "minecraft:iron_door") return false;
    if (String(_sb_lvl.getBlock(_sb_bx, _sb_by + 1, _sb_bz).id) !== "minecraft:iron_door") return false;
    let _sb_st = _sb_lvl.getBlockState(_sb_pos);
    let _sb_upSt = _sb_lvl.getBlockState(_sb_upPos);
    if (!_sb_st.hasProperty(_sb_DoorBlock.OPEN) || !_sb_upSt.hasProperty(_sb_DoorBlock.OPEN)) return false;
    let _sb_curOpen = (String(_sb_st.getValue(_sb_DoorBlock.OPEN)).toLowerCase() === "true");
    let _sb_val = _sb_Bool.valueOf(Boolean(_sb_openBool));
    let _sb_changed = (_sb_curOpen !== Boolean(_sb_openBool));
    _sb_lvl.setBlock(_sb_pos, _sb_st.setValue(_sb_DoorBlock.OPEN, _sb_val), 18);
    _sb_lvl.setBlock(_sb_upPos, _sb_upSt.setValue(_sb_DoorBlock.OPEN, _sb_val), 18);
    return _sb_changed;
  } catch (_eId) {
    return false;
  }
}

function _sb_setTechDoorPanelOpen(_sb_lvl, _sb_bx, _sb_by, _sb_bz, _sb_openBool) {
  try {
    let _sb_bid = String(_sb_lvl.getBlock(_sb_bx, _sb_by, _sb_bz).id);
    if (_sb_bid === "minecraft:iron_door") {
      return _sb_setIronDoorPanelOpen(_sb_lvl, _sb_bx, _sb_by, _sb_bz, _sb_openBool);
    }
    let _sb_Pos = Java.loadClass("net.minecraft.core.BlockPos");
    let _sb_TechDoor = Java.loadClass("rearth.oritech.block.blocks.decorative.TechDoorBlock");
    let _sb_Bool = Java.loadClass("java.lang.Boolean");
    let _sb_pos = new _sb_Pos(_sb_bx, _sb_by, _sb_bz);
    let _sb_upPos = _sb_pos.above();
    if (_sb_bid !== "oritech:tech_door") return false;
    if (String(_sb_lvl.getBlock(_sb_bx, _sb_by + 1, _sb_bz).id) !== "oritech:tech_door_hinge") return false;
    let _sb_st = _sb_lvl.getBlockState(_sb_pos);
    let _sb_upSt = _sb_lvl.getBlockState(_sb_upPos);
    if (!_sb_st.hasProperty(_sb_TechDoor.OPENED) || !_sb_upSt.hasProperty(_sb_TechDoor.OPENED)) return false;
    let _sb_curOpen = (String(_sb_st.getValue(_sb_TechDoor.OPENED)).toLowerCase() === "true");
    let _sb_upOpen = (String(_sb_upSt.getValue(_sb_TechDoor.OPENED)).toLowerCase() === "true");
    let _sb_val = _sb_Bool.valueOf(Boolean(_sb_openBool));
    let _sb_changed = (_sb_curOpen !== Boolean(_sb_openBool)) || (_sb_upOpen !== Boolean(_sb_openBool));
    // Flag 18 (UPDATE_CLIENTS | UPDATE_KNOWN_SHAPE) syncs GeckoLib anim & collision without neighborChanged redstone bounce
    _sb_lvl.setBlock(_sb_pos, _sb_st.setValue(_sb_TechDoor.OPENED, _sb_val), 18);
    _sb_lvl.setBlock(_sb_upPos, _sb_upSt.setValue(_sb_TechDoor.OPENED, _sb_val), 18);
    return _sb_changed;
  } catch (_eTd) {
    return false;
  }
}

function _sb_handleOritechDoorClick(_sb_ev) {
  try {
    let _sb_lvl = _sb_ev.level;
    if (!_sb_lvl || _sb_lvl.isClientSide()) return false;
    if (String(_sb_ev.hand) !== "MAIN_HAND") return false;
    let _sb_bid = String(_sb_ev.block.id);
    if (
      _sb_bid !== "oritech:tech_door" &&
      _sb_bid !== "oritech:tech_door_hinge" &&
      _sb_bid !== "oritech:hangar_door" &&
      _sb_bid !== "oritech:hangar_door_helper" &&
      _sb_bid !== "minecraft:iron_door"
    ) {
      return false;
    }

    let _sb_srv = _sb_ev.server;
    let _sb_Pos = Java.loadClass("net.minecraft.core.BlockPos");
    let _sb_Bool = Java.loadClass("java.lang.Boolean");
    let _sb_bx = Math.floor(Number(_sb_ev.block.x));
    let _sb_by = Math.floor(Number(_sb_ev.block.y));
    let _sb_bz = Math.floor(Number(_sb_ev.block.z));

    if (_sb_bid === "minecraft:iron_door") {
      let _sb_DoorBlock = Java.loadClass("net.minecraft.world.level.block.DoorBlock");
      let _sb_Props = Java.loadClass("net.minecraft.world.level.block.state.properties.BlockStateProperties");
      let _sb_stClick = _sb_lvl.getBlockState(new _sb_Pos(_sb_bx, _sb_by, _sb_bz));
      if (!_sb_stClick.hasProperty(_sb_DoorBlock.OPEN)) return false;
      let _sb_half = _sb_stClick.hasProperty(_sb_Props.DOUBLE_BLOCK_HALF) ? String(_sb_stClick.getValue(_sb_Props.DOUBLE_BLOCK_HALF)).toLowerCase() : "lower";
      let _sb_baseY = (_sb_half === "upper") ? (_sb_by - 1) : _sb_by;
      if (String(_sb_lvl.getBlock(_sb_bx, _sb_baseY, _sb_bz).id) !== "minecraft:iron_door") return false;
      let _sb_baseSt = _sb_lvl.getBlockState(new _sb_Pos(_sb_bx, _sb_baseY, _sb_bz));
      let _sb_nextOpen = !(String(_sb_baseSt.getValue(_sb_DoorBlock.OPEN)).toLowerCase() === "true");
      let _sb_face = _sb_baseSt.hasProperty(_sb_Props.HORIZONTAL_FACING) ? String(_sb_baseSt.getValue(_sb_Props.HORIZONTAL_FACING)).toLowerCase() : "";
      let _sb_iq = [{ x: _sb_bx, z: _sb_bz }];
      let _sb_iSeen = {};
      let _sb_hDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (_sb_iq.length > 0 && Object.keys(_sb_iSeen).length < 16) {
        let _cur = _sb_iq.shift();
        let _ck = _cur.x + "," + _cur.z;
        if (_sb_iSeen[_ck]) continue;
        _sb_iSeen[_ck] = true;
        if (String(_sb_lvl.getBlock(_cur.x, _sb_baseY, _cur.z).id) !== "minecraft:iron_door") continue;
        let _cst = _sb_lvl.getBlockState(new _sb_Pos(_cur.x, _sb_baseY, _cur.z));
        let _cface = _cst.hasProperty(_sb_Props.HORIZONTAL_FACING) ? String(_cst.getValue(_sb_Props.HORIZONTAL_FACING)).toLowerCase() : "";
        if (_sb_face && _cface && _cface !== _sb_face) continue;
        _sb_setIronDoorPanelOpen(_sb_lvl, _cur.x, _sb_baseY, _cur.z, _sb_nextOpen);
        for (let _di = 0; _di < _sb_hDirs.length; _di++) {
          _sb_iq.push({ x: _cur.x + _sb_hDirs[_di][0], z: _cur.z + _sb_hDirs[_di][1] });
        }
      }
      if (_sb_srv) {
        let _sb_p = _sb_srv.persistentData;
        let _sb_cx = _sb_p.getInt("sb_core_x");
        let _sb_cy = _sb_p.getInt("sb_core_y");
        let _sb_cz = _sb_p.getInt("sb_core_z");
        let _sb_radii = [22, 30, 42, 54];
        let _sb_dirs = [{ face: "north", dx: 0, dz: -1 }, { face: "south", dx: 0, dz: 1 }, { face: "west", dx: -1, dz: 0 }, { face: "east", dx: 1, dz: 0 }];
        if (Math.abs(_sb_baseY - _sb_cy) <= 2) {
          for (let _ri = 0; _ri < _sb_radii.length; _ri++) {
            for (let _di = 0; _di < _sb_dirs.length; _di++) {
              let _r = _sb_radii[_ri], _d = _sb_dirs[_di];
              if (Math.abs(_sb_bx - (_sb_cx + _d.dx * _r)) <= 2 && Math.abs(_sb_bz - (_sb_cz + _d.dz * _r)) <= 2) {
                let _gKey = _r + "_" + _d.face;
                _sb_gateOpenMap[_gKey] = _sb_nextOpen;
                _sb_gateManualUntil[_gKey] = Number(_sb_srv.tickCount) + 80;
              }
            }
          }
        }
        let _sb_snd = _sb_nextOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
        _sb_srv.runCommandSilent("playsound " + _sb_snd + " block @a " + _sb_bx + " " + _sb_baseY + " " + _sb_bz + " 0.8 " + (_sb_nextOpen ? "1.1" : "0.9"));
      }
      _sb_ev.cancel();
      return true;
    }

    if (_sb_bid === "oritech:tech_door" || _sb_bid === "oritech:tech_door_hinge") {
      let _sb_baseY = (_sb_bid === "oritech:tech_door_hinge") ? (_sb_by - 1) : _sb_by;
      if (String(_sb_lvl.getBlock(_sb_bx, _sb_baseY, _sb_bz).id) !== "oritech:tech_door") return false;
      let _sb_TechDoor = Java.loadClass("rearth.oritech.block.blocks.decorative.TechDoorBlock");
      let _sb_Props = Java.loadClass("net.minecraft.world.level.block.state.properties.BlockStateProperties");
      let _sb_baseSt = _sb_lvl.getBlockState(new _sb_Pos(_sb_bx, _sb_baseY, _sb_bz));
      if (!_sb_baseSt.hasProperty(_sb_TechDoor.OPENED)) return false;
      let _sb_nextOpen = !(String(_sb_baseSt.getValue(_sb_TechDoor.OPENED)).toLowerCase() === "true");
      let _sb_face = _sb_baseSt.hasProperty(_sb_Props.HORIZONTAL_FACING) ? String(_sb_baseSt.getValue(_sb_Props.HORIZONTAL_FACING)).toLowerCase() : "";

      let _sb_queue = [{ x: _sb_bx, z: _sb_bz }];
      let _sb_seen = {};
      let _sb_panels = [];
      let _sb_hDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (_sb_queue.length > 0 && _sb_panels.length < 8) {
        let _cur = _sb_queue.shift();
        let _ck = _cur.x + "," + _cur.z;
        if (_sb_seen[_ck]) continue;
        _sb_seen[_ck] = true;
        if (String(_sb_lvl.getBlock(_cur.x, _sb_baseY, _cur.z).id) !== "oritech:tech_door") continue;
        let _cst = _sb_lvl.getBlockState(new _sb_Pos(_cur.x, _sb_baseY, _cur.z));
        let _cface = _cst.hasProperty(_sb_Props.HORIZONTAL_FACING) ? String(_cst.getValue(_sb_Props.HORIZONTAL_FACING)).toLowerCase() : "";
        if (_sb_face && _cface && _cface !== _sb_face) continue;
        _sb_panels.push(_cur);
        for (let _di = 0; _di < _sb_hDirs.length; _di++) {
          _sb_queue.push({ x: _cur.x + _sb_hDirs[_di][0], z: _cur.z + _sb_hDirs[_di][1] });
        }
      }

      for (let _pi = 0; _pi < _sb_panels.length; _pi++) {
        _sb_setTechDoorPanelOpen(_sb_lvl, _sb_panels[_pi].x, _sb_baseY, _sb_panels[_pi].z, _sb_nextOpen);
      }

      if (_sb_srv) {
        let _sb_p = _sb_srv.persistentData;
        let _sb_cx = _sb_p.getInt("sb_core_x");
        let _sb_cy = _sb_p.getInt("sb_core_y");
        let _sb_cz = _sb_p.getInt("sb_core_z");
        let _sb_radii = [22, 30, 42, 54];
        let _sb_dirs = [
          { face: "north", dx: 0, dz: -1 },
          { face: "south", dx: 0, dz: 1 },
          { face: "west", dx: -1, dz: 0 },
          { face: "east", dx: 1, dz: 0 }
        ];
        if (Math.abs(_sb_baseY - _sb_cy) <= 2) {
          for (let _ri = 0; _ri < _sb_radii.length; _ri++) {
            for (let _di = 0; _di < _sb_dirs.length; _di++) {
              let _r = _sb_radii[_ri];
              let _d = _sb_dirs[_di];
              let _gx = _sb_cx + _d.dx * _r;
              let _gz = _sb_cz + _d.dz * _r;
              if (Math.abs(_sb_bx - _gx) <= 2 && Math.abs(_sb_bz - _gz) <= 2) {
                let _gKey = _r + "_" + _d.face;
                _sb_gateOpenMap[_gKey] = _sb_nextOpen;
                _sb_gateManualUntil[_gKey] = Number(_sb_srv.tickCount) + 80;
              }
            }
          }
        }
        let _sb_snd = _sb_nextOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
        _sb_srv.runCommandSilent("playsound " + _sb_snd + " block @a " + _sb_bx + " " + _sb_baseY + " " + _sb_bz + " 0.8 " + (_sb_nextOpen ? "1.1" : "0.9"));
      }
      _sb_ev.cancel();
      return true;
    }

    // Hangar door / hangar door helper
    let _sb_HangarDoor = Java.loadClass("rearth.oritech.block.blocks.decorative.HangarDoorBlock");
    let _sb_clickPos = new _sb_Pos(_sb_bx, _sb_by, _sb_bz);
    let _sb_clickSt = _sb_lvl.getBlockState(_sb_clickPos);
    let _sb_anchorPos = (_bid === "oritech:hangar_door_helper")
      ? _sb_HangarDoor.getAnchorPos(_sb_clickPos, _sb_clickSt)
      : _sb_clickPos;
    if (String(_sb_lvl.getBlock(_sb_anchorPos.getX(), _sb_anchorPos.getY(), _sb_anchorPos.getZ()).id) !== "oritech:hangar_door") {
      return false;
    }
    let _sb_anchorSt = _sb_lvl.getBlockState(_sb_anchorPos);
    if (!_sb_anchorSt.hasProperty(_sb_HangarDoor.OPENED)) return false;
    let _sb_hNextOpen = !(String(_sb_anchorSt.getValue(_sb_HangarDoor.OPENED)).toLowerCase() === "true");
    let _sb_hVal = _sb_Bool.valueOf(_sb_hNextOpen);

    let _sb_hq = [_sb_anchorPos];
    let _sb_hSeen = {};
    let _sb_anchors = [];
    let _sb_dirs6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    while (_sb_hq.length > 0 && _sb_anchors.length < 16) {
      let _ap = _sb_hq.shift();
      let _ak = _ap.getX() + "," + _ap.getY() + "," + _ap.getZ();
      if (_sb_hSeen[_ak]) continue;
      _sb_hSeen[_ak] = true;
      if (String(_sb_lvl.getBlock(_ap.getX(), _ap.getY(), _ap.getZ()).id) !== "oritech:hangar_door") continue;
      _sb_anchors.push(_ap);
      for (let _di = 0; _di < _sb_dirs6.length; _di++) {
        _sb_hq.push(_ap.offset(_sb_dirs6[_di][0], _sb_dirs6[_di][1], _sb_dirs6[_di][2]));
      }
    }

    for (let _ai = 0; _ai < _sb_anchors.length; _ai++) {
      let _ap = _sb_anchors[_ai];
      let _ast = _sb_lvl.getBlockState(_ap);
      if (_ast.hasProperty(_sb_HangarDoor.OPENED)) {
        _sb_lvl.setBlock(_ap, _ast.setValue(_sb_HangarDoor.OPENED, _sb_hVal), 18);
      }
      try {
        let _segDir = _sb_HangarDoor.getSegmentDirection(_ast);
        let _dVec = ({ north: [0, 0, -1], south: [0, 0, 1], west: [-1, 0, 0], east: [1, 0, 0], up: [0, 1, 0], down: [0, -1, 0] })[String(_segDir).toLowerCase()] || [0, 1, 0];
        for (let _part = 1; _part <= 2; _part++) {
          let _hp = _ap.offset(_dVec[0] * _part, _dVec[1] * _part, _dVec[2] * _part);
          let _hst = _sb_lvl.getBlockState(_hp);
          if (_hst.hasProperty(_sb_HangarDoor.OPENED)) {
            _sb_lvl.setBlock(_hp, _hst.setValue(_sb_HangarDoor.OPENED, _sb_hVal), 18);
          }
        }
      } catch (_eSeg) {}
    }
    if (_sb_srv) {
      let _sb_hsnd = _sb_hNextOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
      _sb_srv.runCommandSilent("playsound " + _sb_hsnd + " block @a " + _sb_bx + " " + _sb_by + " " + _sb_bz + " 0.9 " + (_sb_hNextOpen ? "0.9" : "0.7"));
    }
    _sb_ev.cancel();
    return true;
  } catch (_eHdc) {
    return false;
  }
}

BlockEvents.broken("oritech:tech_door", _sb_ev => {
  try {
    let _sb_lvl = _sb_ev.level;
    if (!_sb_lvl || _sb_lvl.isClientSide()) return;
    let _sb_x = Math.floor(Number(_sb_ev.block.x));
    let _sb_y = Math.floor(Number(_sb_ev.block.y));
    let _sb_z = Math.floor(Number(_sb_ev.block.z));
    if (String(_sb_lvl.getBlock(_sb_x, _sb_y + 1, _sb_z).id) === "oritech:tech_door_hinge") {
      _sb_lvl.getBlock(_sb_x, _sb_y + 1, _sb_z).set("minecraft:air");
    }
  } catch (_e) {}
});

BlockEvents.broken("oritech:tech_door_hinge", _sb_ev => {
  try {
    let _sb_lvl = _sb_ev.level;
    if (!_sb_lvl || _sb_lvl.isClientSide()) return;
    let _sb_x = Math.floor(Number(_sb_ev.block.x));
    let _sb_y = Math.floor(Number(_sb_ev.block.y));
    let _sb_z = Math.floor(Number(_sb_ev.block.z));
    if (String(_sb_lvl.getBlock(_sb_x, _sb_y - 1, _sb_z).id) === "oritech:tech_door") {
      _sb_lvl.getBlock(_sb_x, _sb_y - 1, _sb_z).set("minecraft:air");
    }
  } catch (_e) {}
});

BlockEvents.broken("minecraft:iron_door", _sb_ev => {
  try {
    let _sb_lvl = _sb_ev.level;
    if (!_sb_lvl || _sb_lvl.isClientSide()) return;
    let _sb_x = Math.floor(Number(_sb_ev.block.x));
    let _sb_y = Math.floor(Number(_sb_ev.block.y));
    let _sb_z = Math.floor(Number(_sb_ev.block.z));
    if (String(_sb_lvl.getBlock(_sb_x, _sb_y + 1, _sb_z).id) === "minecraft:iron_door") {
      _sb_lvl.getBlock(_sb_x, _sb_y + 1, _sb_z).set("minecraft:air");
    }
    if (String(_sb_lvl.getBlock(_sb_x, _sb_y - 1, _sb_z).id) === "minecraft:iron_door") {
      _sb_lvl.getBlock(_sb_x, _sb_y - 1, _sb_z).set("minecraft:air");
    }
  } catch (_e) {}
});

function _sb_getWallRadius(_sb_wlv) {
  return { 0: 22, 1: 22, 2: 22, 3: 30, 4: 42, 5: 54 }[_sb_wlv] || 22;
}

function _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_dzWall, _sb_wallId) {
  try {
    let _Hangar = Java.loadClass("rearth.oritech.block.blocks.decorative.HangarDoorBlock");
    let _Pos = Java.loadClass("net.minecraft.core.BlockPos");
    let _wz = _sb_cz + _sb_dzWall;
    for (let _dx = 12; _dx <= 16; _dx++) {
      let _wx = _sb_cx + _dx;
      for (let _dy = 0; _dy <= 4; _dy++) {
        _sb_lvl.getBlock(_wx, _sb_cy + _dy, _wz).set("minecraft:air");
      }
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, true);
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set("minecraft:polished_blackstone_bricks");
      _sb_lvl.getBlock(_wx, _sb_cy, _wz).set("oritech:hangar_door", { surface: "down", rotated: "false", opened: "false" });
      let _pos = new _Pos(_wx, _sb_cy, _wz);
      let _st = _sb_lvl.getBlockState(_pos);
      let _segDir = _Hangar.getSegmentDirection(_st);
      let _dVec = ({ north: [0, 0, -1], south: [0, 0, 1], west: [-1, 0, 0], east: [1, 0, 0], up: [0, 1, 0], down: [0, -1, 0] })[String(_segDir).toLowerCase()] || [0, 1, 0];
      for (let _part = 1; _part <= 2; _part++) {
        let _hp = _pos.offset(_dVec[0] * _part, _dVec[1] * _part, _dVec[2] * _part);
        _sb_lvl.getBlock(_hp.getX(), _hp.getY(), _hp.getZ()).set("oritech:hangar_door_helper", { surface: "down", rotated: "false", opened: "false" });
      }
      _sb_lvl.getBlock(_wx, _sb_cy + 3, _wz).set(_sb_wallId || "securitycraft:reinforced_deepslate_bricks");
      _sb_lvl.getBlock(_wx, _sb_cy + 4, _wz).set("minecraft:polished_blackstone_bricks");
    }
    _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 14, _sb_cy + 3, _wz - 1, "north", ["§6[停機坪機庫門]", "§f戰機 / 坦克出口", "§e靠近或右鍵自動開啟", ""]);
    _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 14, _sb_cy + 3, _wz + 1, "south", ["§6[停機坪機庫門]", "§f戰機 / 坦克入口", "§e靠近或右鍵自動開啟", ""]);
  } catch (_eHd) {
    console.warn("[StarfallBastion] Hangar door placement warning: " + _eHd);
  }
}

function _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_oldR) {
  // 1. Clear ALL spikes on superseded ring (oldR + 1 and oldR - 1 flanks)
  for (let _dx = -(_sb_oldR + 1); _dx <= (_sb_oldR + 1); _dx++) {
    for (let _dz = -(_sb_oldR + 1); _dz <= (_sb_oldR + 1); _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_r !== _sb_oldR + 1 && _r !== _sb_oldR - 1) continue;
      let _blk = _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy, _sb_cz + _dz);
      if (String(_blk.id) === "spikyspikes:iron_spike") {
        _blk.set("minecraft:air");
      }
    }
  }
  // 2. Open wide 11-block cardinal avenues (|off| <= 5) + R19 SE airfield corridor (dx=10..17)
  for (let _off = -5; _off <= 5; _off++) {
    let _spots = [
      [_sb_cx + _off, _sb_cz - _sb_oldR],
      [_sb_cx + _off, _sb_cz + _sb_oldR],
      [_sb_cx - _sb_oldR, _sb_cz + _off],
      [_sb_cx + _sb_oldR, _sb_cz + _off]
    ];
    for (let _si = 0; _si < _spots.length; _si++) {
      for (let _wy = 0; _wy <= 4; _wy++) {
        let _b = _sb_lvl.getBlock(_spots[_si][0], _sb_cy + _wy, _spots[_si][1]);
        if (String(_b.id) !== "minecraft:air") _b.set("minecraft:air");
      }
    }
  }
  let _pillars = [
    [_sb_cx - 6, _sb_cz - _sb_oldR], [_sb_cx + 6, _sb_cz - _sb_oldR],
    [_sb_cx - 6, _sb_cz + _sb_oldR], [_sb_cx + 6, _sb_cz + _sb_oldR],
    [_sb_cx - _sb_oldR, _sb_cz - 6], [_sb_cx - _sb_oldR, _sb_cz + 6],
    [_sb_cx + _sb_oldR, _sb_cz - 6], [_sb_cx + _sb_oldR, _sb_cz + 6]
  ];
  for (let _pi = 0; _pi < _pillars.length; _pi++) {
    _sb_lvl.getBlock(_pillars[_pi][0], _sb_cy + 3, _pillars[_pi][1]).set("minecraft:sea_lantern");
  }
  if (_sb_oldR === 19) {
    for (let _hx = 10; _hx <= 17; _hx++) {
      for (let _wy = 0; _wy <= 4; _wy++) {
        let _hb = _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + _wy, _sb_cz + 19);
        if (String(_hb.id) !== "minecraft:air") _hb.set("minecraft:air");
      }
    }
  }
}

function _sb_tickAutoMilitaryGates(_sb_srv, _sb_overworld, _sb_p) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  if (_sb_wlv <= 0 || (_sb_wlv < 2 && _sb_glv < 2) || !_sb_overworld) return;
  let _sb_players = _sb_srv.players;
  if (!_sb_players || _sb_players.size() === 0) return;

  let _sb_nowTick = Number(_sb_srv.tickCount);
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _r = _sb_getWallRadius(_sb_wlv);

  let _sb_dirs = [
    { face: "north", axis: "x", dx: 0, dz: -1 },
    { face: "south", axis: "x", dx: 0, dz: 1 },
    { face: "west", axis: "z", dx: -1, dz: 0 },
    { face: "east", axis: "z", dx: 1, dz: 0 }
  ];

  for (let _di = 0; _di < _sb_dirs.length; _di++) {
    let _d = _sb_dirs[_di];
    if (_sb_p.contains("sb_gate_hp_" + _d.face) && _sb_p.getInt("sb_gate_hp_" + _d.face) <= 0) continue;
    let _gx = _sb_cx + _d.dx * _r;
    let _gz = _sb_cz + _d.dz * _r;
    let _key = _r + "_" + _d.face;

    for (let _offC = -1; _offC <= 1; _offC++) {
      let _bxC = _gx + (_d.axis === "x" ? _offC : 0);
      let _bzC = _gz + (_d.axis === "z" ? _offC : 0);
      let _botId = String(_sb_overworld.getBlock(_bxC, _sb_cy, _bzC).id);
      let _topId = String(_sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).id);
      if (_botId === "oritech:tech_door" && _topId === "minecraft:air") {
        _sb_overworld.getBlock(_bxC, _sb_cy, _bzC).set("minecraft:air");
      } else if (_topId === "oritech:tech_door_hinge" && _botId === "minecraft:air") {
        _sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).set("minecraft:air");
      } else if (_botId === "minecraft:iron_door" && _topId === "minecraft:air") {
        _sb_overworld.getBlock(_bxC, _sb_cy, _bzC).set("minecraft:air");
      } else if (_topId === "minecraft:iron_door" && _botId === "minecraft:air") {
        _sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).set("minecraft:air");
      }
    }

    if ((_sb_gateManualUntil[_key] || 0) > _sb_nowTick) continue;

    let _wasOpen = Boolean(_sb_gateOpenMap[_key]);
    let _threshSq = _wasOpen ? (4.5 * 4.5) : (3.8 * 3.8);
    let _shouldOpen = false;

    for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
      let _pl = _sb_players.get(_pi);
      if (!_pl || _pl.isSpectator()) continue;
      if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
      if (Math.abs(Number(_pl.y) - _sb_cy) > 3.5) continue;
      let _pdx = Number(_pl.x) - (_gx + 0.5);
      let _pdz = Number(_pl.z) - (_gz + 0.5);
      if ((_pdx * _pdx + _pdz * _pdz) <= _threshSq) {
        _shouldOpen = true;
        break;
      }
    }

    if (_shouldOpen !== _wasOpen) {
      let _changedAny = false;
      for (let _off = -1; _off <= 1; _off++) {
        let _bx = _gx + (_d.axis === "x" ? _off : 0);
        let _bz = _gz + (_d.axis === "z" ? _off : 0);
        if (_sb_setTechDoorPanelOpen(_sb_overworld, _bx, _sb_cy, _bz, _shouldOpen)) {
          _changedAny = true;
        }
      }
      if (_changedAny) {
        let _snd = _shouldOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
        _sb_srv.runCommandSilent("playsound " + _snd + " block @a " + _gx + " " + _sb_cy + " " + _gz + " 0.7 " + (_shouldOpen ? "1.1" : "0.9"));
      }
      _sb_gateOpenMap[_key] = _shouldOpen;
    }
  }

  // Auto-open 5-wide SE Hangar Door(s) in Lv4 (dz=+42) and Lv5 (dz=+54)
  if (_sb_wlv >= 4) {
    try {
      let _Hangar = Java.loadClass("rearth.oritech.block.blocks.decorative.HangarDoorBlock");
      let _Pos = Java.loadClass("net.minecraft.core.BlockPos");
      let _Bool = Java.loadClass("java.lang.Boolean");
      let _dzList = (_sb_wlv >= 5) ? [42, 54] : [42];
      for (let _hi = 0; _hi < _dzList.length; _hi++) {
        let _hz = _sb_cz + _dzList[_hi];
        let _hxCenter = _sb_cx + 14;
        let _hKey = "hangar_" + _dzList[_hi];
        let _wasHOpen = Boolean(_sb_gateOpenMap[_hKey]);
        let _hThreshSq = _wasHOpen ? (7.5 * 7.5) : (6.0 * 6.0);
        let _shouldHOpen = false;
        for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
          let _pl = _sb_players.get(_pi);
          if (!_pl || _pl.isSpectator()) continue;
          if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
          if (Math.abs(Number(_pl.y) - _sb_cy) > 5.0) continue;
          let _hdx = Number(_pl.x) - (_hxCenter + 0.5);
          let _hdz = Number(_pl.z) - (_hz + 0.5);
          if ((_hdx * _hdx + _hdz * _hdz) <= _hThreshSq) {
            _shouldHOpen = true;
            break;
          }
        }
        if (_shouldHOpen !== _wasHOpen) {
          let _hVal = _Bool.valueOf(_shouldHOpen);
          let _hChanged = false;
          for (let _dx = 12; _dx <= 16; _dx++) {
            let _ap = new _Pos(_sb_cx + _dx, _sb_cy, _hz);
            if (String(_sb_overworld.getBlock(_ap.getX(), _ap.getY(), _ap.getZ()).id) !== "oritech:hangar_door") continue;
            let _ast = _sb_overworld.getBlockState(_ap);
            if (_ast.hasProperty(_Hangar.OPENED)) {
              _sb_overworld.setBlock(_ap, _ast.setValue(_Hangar.OPENED, _hVal), 18);
              _hChanged = true;
            }
            for (let _hy = 1; _hy <= 2; _hy++) {
              let _hp = new _Pos(_sb_cx + _dx, _sb_cy + _hy, _hz);
              let _hst = _sb_overworld.getBlockState(_hp);
              if (_hst.hasProperty(_Hangar.OPENED)) {
                _sb_overworld.setBlock(_hp, _hst.setValue(_Hangar.OPENED, _hVal), 18);
              }
            }
          }
          if (_hChanged) {
            let _hsnd = _shouldHOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
            _sb_srv.runCommandSilent("playsound " + _hsnd + " block @a " + _hxCenter + " " + _sb_cy + " " + _hz + " 0.9 " + (_shouldHOpen ? "0.9" : "0.7"));
          }
          _sb_gateOpenMap[_hKey] = _shouldHOpen;
        }
      }
    } catch (_eHa) {}
  }
}

function _sb_applyGateTierToAllWalls(_sb_srv, _sb_lvl, _sb_p) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _r = _sb_getWallRadius(_sb_wlv);
  let _wallBlk = (_sb_wlv >= 4)
    ? "securitycraft:reinforced_deepslate_bricks"
    : ((_sb_wlv === 1) ? "minecraft:stone_bricks" : "minecraft:deepslate_bricks");
  let _topDy = (_sb_wlv >= 4) ? 4 : 3;
  let _capBlk = (_sb_wlv >= 4) ? "minecraft:polished_blackstone_bricks" : null;
  let _sb_dirs = [
    { face: "north", axis: "x", dx: 0, dz: -1 },
    { face: "south", axis: "x", dx: 0, dz: 1 },
    { face: "west", axis: "z", dx: -1, dz: 0 },
    { face: "east", axis: "z", dx: 1, dz: 0 }
  ];
  for (let _di = 0; _di < _sb_dirs.length; _di++) {
    let _d = _sb_dirs[_di];
    let _gx = _sb_cx + _d.dx * _r;
    let _gz = _sb_cz + _d.dz * _r;
    for (let _off = -1; _off <= 1; _off++) {
      let _bx = _gx + (_d.axis === "x" ? _off : 0);
      let _bz = _gz + (_d.axis === "z" ? _off : 0);
      _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _bx, _sb_cy, _bz, _d.face, _wallBlk, _topDy, _capBlk, _sb_glv);
    }
    if (_sb_glv >= 4) {
      for (let _sd = -3; _sd <= 3; _sd++) {
        if (Math.abs(_sd) !== 3) continue;
        let _sx = _gx + (_d.axis === "x" ? _sd : 0) + _d.dx;
        let _sz = _gz + (_d.axis === "z" ? _sd : 0) + _d.dz;
        _sb_fillFoundationSkirt(_sb_lvl, _sx, _sb_cy, _sz, true);
        if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx, _sb_cy - 1, _sz).id))) {
          _sb_lvl.getBlock(_sx, _sb_cy - 1, _sz).set("minecraft:stone_bricks");
        }
        let _sblk = _sb_lvl.getBlock(_sx, _sb_cy, _sz);
        if (_sb_isReplaceable(String(_sblk.id))) {
          _sblk.set("spikyspikes:iron_spike");
        }
      }
    }
  }
  _sb_gateOpenMap = {};
}

function _sb_repairAllBaseDefenses(_sb_srv, _sb_lvl, _sb_p) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return 0;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _sb_maxGateHp = _sb_getGateMaxHp(_sb_glv);
  let _sb_expectedDoor = (_sb_glv <= 1) ? "minecraft:oak_door" : ((_sb_glv === 2) ? "minecraft:iron_door" : "oritech:tech_door");
  let _sb_expectedTop = (_sb_glv <= 2) ? _sb_expectedDoor : "oritech:tech_door_hinge";
  let _sb_repaired = 0;
  let _r = _sb_getWallRadius(_sb_wlv);
  let _wallBlk = (_sb_wlv >= 4)
    ? "securitycraft:reinforced_deepslate_bricks"
    : ((_sb_wlv === 1) ? "minecraft:stone_bricks" : "minecraft:deepslate_bricks");
  let _wallTop = (_sb_wlv >= 4) ? 3 : 2;
  let _topDy = (_sb_wlv >= 4) ? 4 : 3;
  let _capBlk = (_sb_wlv >= 4) ? "minecraft:polished_blackstone_bricks" : null;

  for (let _dx = -_r; _dx <= _r; _dx++) {
    for (let _dz = -_r; _dz <= _r; _dz++) {
      if (Math.abs(_dx) !== _r && Math.abs(_dz) !== _r) continue;
      if (_sb_wlv >= 4 && _dz === _r && _dx >= 12 && _dx <= 16) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 1 && Math.abs(_dz) === _r) || (Math.abs(_dz) <= 1 && Math.abs(_dx) === _r);
      if (_isGate) {
        let _dFace = (_dz === -_r) ? "north" : ((_dz === _r) ? "south" : ((_dx === -_r) ? "west" : "east"));
        let _b0 = String(_sb_lvl.getBlock(_wx, _sb_cy, _wz).id);
        let _b1 = String(_sb_lvl.getBlock(_wx, _sb_cy + 1, _wz).id);
        let _gHpCur = _sb_p.contains("sb_gate_hp_" + _dFace) ? _sb_p.getInt("sb_gate_hp_" + _dFace) : _sb_maxGateHp;
        if (_b0 !== _sb_expectedDoor || _b1 !== _sb_expectedTop || _gHpCur < _sb_maxGateHp) {
          _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, _wallBlk, _topDy, _capBlk, _sb_glv);
          _sb_repaired++;
        }
      } else {
        for (let _wy = 0; _wy <= _wallTop; _wy++) {
          let _wblk = _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz);
          if (String(_wblk.id) === "minecraft:air" || String(_wblk.id) === "minecraft:cave_air") {
            _wblk.set(_wallBlk);
            _sb_repaired++;
          }
        }
      }
    }
  }
  let _gDirsRep = ["north", "south", "west", "east"];
  for (let _giR = 0; _giR < _gDirsRep.length; _giR++) {
    let _gK = "sb_gate_hp_" + _gDirsRep[_giR];
    if (_sb_p.contains(_gK) && _sb_p.getInt(_gK) < _sb_maxGateHp) {
      _sb_p.putInt(_gK, _sb_maxGateHp);
      _sb_repaired++;
    } else if (!_sb_p.contains(_gK)) {
      _sb_p.putInt(_gK, _sb_maxGateHp);
    }
  }
  _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p);
  _sb_gateOpenMap = {};
  return _sb_repaired;
}

function _sb_upgradeWallsAndDoors(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_targetLv, _sb_gateLv) {
  let _sb_wallId = (_sb_targetLv >= 3) ? "securitycraft:reinforced_deepslate_bricks" : "minecraft:deepslate_bricks";
  let _sb_slabId = "minecraft:deepslate_brick_slab";
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _r0 = 22;
  for (let _dx = -_r0; _dx <= _r0; _dx++) {
    for (let _dz = -_r0; _dz <= _r0; _dz++) {
      if (Math.abs(_dx) !== _r0 && Math.abs(_dz) !== _r0) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 1 && Math.abs(_dz) === _r0) || (Math.abs(_dz) <= 1 && Math.abs(_dx) === _r0);
      if (_isGate) {
        let _dFace = (_dz === -_r0) ? "north" : ((_dz === _r0) ? "south" : ((_dx === -_r0) ? "west" : "east"));
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, _sb_wallId, 3, null, _glv);
      } else {
        for (let _wy = 0; _wy <= 2; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set(_sb_wallId);
        }
        let _cren = ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? _sb_wallId : _sb_slabId;
        _sb_lvl.getBlock(_wx, _sb_cy + 3, _wz).set(_cren);
      }
    }
  }
}

function _sb_buildDecoratedRoomsAndSecondFloor(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  // 1. Spacious SW Barracks Lodge (-16..-7, 0..4, +10..+18) — 8x7 interior, spaced bunks matching T0 beds (zero popped beds)
  _sb_clearVolumeAir(_sb_lvl, _sb_cx - 16, _sb_cx - 7, _sb_cz + 10, _sb_cz + 18, _sb_cy, _sb_cy + 5);
  for (let _dx = -16; _dx <= -7; _dx++) {
    for (let _dz = 10; _dz <= 18; _dz++) {
      let _isCorner = (_dx === -16 || _dx === -7) && (_dz === 10 || _dz === 18);
      let _isWall = (_dx === -16 || _dx === -7 || _dz === 10 || _dz === 18);
      for (let _y = 0; _y <= 2; _y++) {
        if (!_isWall) continue;
        if (_dz === 10 && (_dx === -12 || _dx === -11) && (_y === 0 || _y === 1)) continue;
        let _isWin = (_y === 1 && !_isCorner && ((_dz === 10 && (_dx === -14 || _dx === -9)) || (_dz === 18 && _dx >= -14 && _dx <= -9) || ((_dx === -16 || _dx === -7) && _dz >= 13 && _dz <= 15)));
        let _blk = _isCorner ? "superbwarfare:steel_block" : (_isWin ? "ae2:quartz_glass" : "oritech:iron_plating_block");
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _dx, _sb_cy + _y, _sb_cz + _dz, _blk, "minecraft:polished_deepslate");
      }
      let _isRoofLamp = ((_dx === -14 || _dx === -9) && (_dz === 12 || _dz === 16));
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _dx, _sb_cy + 3, _sb_cz + _dz, _isRoofLamp ? "minecraft:sea_lantern" : (_isWall ? "minecraft:polished_deepslate" : "oritech:iron_plating_block"), "minecraft:polished_deepslate");
      if (_isWall && ((_dx + _dz) % 2 === 0)) {
        _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy + 4, _sb_cz + _dz).set("minecraft:deepslate_brick_slab", { type: "bottom" });
      }
      if (!_isWall) {
        _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy - 1, _sb_cz + _dz).set((_dz <= 12) ? "minecraft:gray_concrete" : "minecraft:polished_deepslate");
      }
    }
  }
  let _sb_bedIds = ["minecraft:red_bed", "minecraft:blue_bed", "minecraft:green_bed", "minecraft:yellow_bed"];
  let _sb_bedDxList = [-14, -12, -10, -8];
  for (let _bi = 0; _bi < _sb_bedIds.length; _bi++) {
    let _bwx = _sb_cx + _sb_bedDxList[_bi];
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 15).set(_sb_bedIds[_bi], { facing: "south", part: "foot" });
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 16).set(_sb_bedIds[_bi], { facing: "south", part: "head" });
  }
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 12) + " " + _sb_cy + " " + (_sb_cz + 10) + " minecraft:iron_door[facing=north,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 12) + " " + (_sb_cy + 1) + " " + (_sb_cz + 10) + " minecraft:iron_door[facing=north,half=upper,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 11) + " " + _sb_cy + " " + (_sb_cz + 10) + " minecraft:iron_door[facing=north,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 11) + " " + (_sb_cy + 1) + " " + (_sb_cz + 10) + " minecraft:iron_door[facing=north,half=upper,hinge=left,open=false]");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 13, _sb_cy, _sb_cz + 16, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 11, _sb_cy, _sb_cz + 16, "minecraft:lantern", "minecraft:sea_lantern");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 9, _sb_cy, _sb_cz + 16, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 15, _sb_cy, _sb_cz + 11, "minecraft:chest", { facing: "east" });

  // 2. Asymmetric Two-Floor NW Command HQ (-15..-6, 0..9, -15..-7) + Truly Walkable 2-Wide East Balcony (-5..-4, -14..-8)
  _sb_clearVolumeAir(_sb_lvl, _sb_cx - 16, _sb_cx - 4, _sb_cz - 16, _sb_cz - 6, _sb_cy + 1, _sb_cy + 28);
  for (let _kx = -15; _kx <= -6; _kx++) {
    for (let _kz = -15; _kz <= -7; _kz++) {
      let _isCorner = (_kx === -15 || _kx === -6) && (_kz === -15 || _kz === -7);
      let _isEdge = (_kx === -15 || _kx === -6 || _kz === -15 || _kz === -7);
      if (_isEdge) {
        for (let _y1 = 0; _y1 <= 3; _y1++) {
          if (_kx === -6 && (_kz === -11 || _kz === -10) && _y1 <= 1) {
            _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz).set("minecraft:air");
          } else if (_y1 === 1 && !_isCorner && ((_kz === -15 || _kz === -7) && (_kx === -12 || _kx === -10 || _kx === -8) || (_kx === -15 && (_kz === -12 || _kz === -10)))) {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz, "ae2:quartz_glass", "minecraft:glass_pane");
          } else {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz, _isCorner ? "superbwarfare:steel_block" : "oritech:iron_plating_block", "minecraft:polished_deepslate");
          }
        }
      } else {
        for (let _yc = 0; _yc <= 3; _yc++) {
          let _keep1F = (_yc === 0 && ((_kz === -14 && _kx >= -13 && _kx <= -11) || (_kz === -9 && (_kx === -13 || _kx === -12))));
          if (!_keep1F) _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _yc, _sb_cz + _kz).set("minecraft:air");
        }
      }
      // Stairwell opening at dx=-14, dz=-13..-10
      if (!(_kx === -14 && _kz >= -13 && _kz <= -10)) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + 4, _sb_cz + _kz, _isEdge ? "superbwarfare:steel_block" : "minecraft:polished_deepslate", "minecraft:polished_deepslate");
      } else {
        _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + 4, _sb_cz + _kz).set("minecraft:air");
      }
      for (let _y2 = 5; _y2 <= 7; _y2++) {
        if (_isEdge) {
          if (_kx === -6 && (_kz === -11 || _kz === -10) && _y2 <= 6) {
            _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz).set("minecraft:air");
          } else if (!_isCorner && (_y2 === 5 || _y2 === 6) && !(_kx === -6 && _kz !== -11 && _kz !== -10 && _y2 === 5)) {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz, _y2 === 5 ? "oritech:carbon_plating_block" : "ae2:quartz_glass", "minecraft:glass_pane");
          } else {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
          }
        } else {
          _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz).set("minecraft:air");
        }
      }
    }
  }
  // 1F Double entrance doors + preserved crafting/furnaces/chests
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + _sb_cy + " " + (_sb_cz - 11) + " minecraft:iron_door[facing=east,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 1) + " " + (_sb_cz - 11) + " minecraft:iron_door[facing=east,half=upper,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + _sb_cy + " " + (_sb_cz - 10) + " minecraft:iron_door[facing=east,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 1) + " " + (_sb_cz - 10) + " minecraft:iron_door[facing=east,half=upper,hinge=right,open=false]");
  _sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 14).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 14).set("minecraft:furnace", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 11, _sb_cy, _sb_cz - 14).set("minecraft:furnace", { facing: "south" });
  if (String(_sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 9).id) !== "minecraft:chest") {
    _sb_lvl.getBlock(_sb_cx - 13, _sb_cy, _sb_cz - 9).set("minecraft:chest", { facing: "north" });
  }
  if (String(_sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 9).id) !== "minecraft:chest") {
    _sb_lvl.getBlock(_sb_cx - 12, _sb_cy, _sb_cz - 9).set("minecraft:chest", { facing: "north" });
  }
  // Wide interior stairs along West wall dx=-14, climbing North dz=-9..-13
  for (let _st = 0; _st < 5; _st++) {
    let _stz = _sb_cz - 9 - _st;
    for (let _u = 0; _u < _st; _u++) {
      _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + _u, _stz).set("minecraft:polished_deepslate");
    }
    _sb_srv.runCommandSilent("setblock " + (_sb_cx - 14) + " " + (_sb_cy + _st) + " " + _stz + " minecraft:polished_deepslate_stairs[facing=north]");
  }
  for (let _fz = -12; _fz <= -9; _fz++) {
    _sb_lvl.getBlock(_sb_cx - 13, _sb_cy + 5, _sb_cz + _fz).set("minecraft:iron_bars");
  }
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 5, _sb_cz - 9).set("minecraft:iron_bars");

  // Truly walkable 2-wide East Observation Balcony (dx=-5 unobstructed walkway, dx=-4 outer railing!)
  for (let _bz = -14; _bz <= -8; _bz++) {
    _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 4, _sb_cz + _bz).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx - 4, _sb_cy + 4, _sb_cz + _bz).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 5, _sb_cz + _bz).set("minecraft:air");
    _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 6, _sb_cz + _bz).set("minecraft:air");
    _sb_lvl.getBlock(_sb_cx - 4, _sb_cy + 5, _sb_cz + _bz).set("minecraft:iron_bars");
  }
  _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 5, _sb_cz - 14).set("minecraft:iron_bars");
  _sb_lvl.getBlock(_sb_cx - 5, _sb_cy + 5, _sb_cz - 8).set("minecraft:iron_bars");
  _sb_lvl.getBlock(_sb_cx - 4, _sb_cy + 6, _sb_cz - 14).set("minecraft:sea_lantern");
  _sb_lvl.getBlock(_sb_cx - 4, _sb_cy + 6, _sb_cz - 8).set("minecraft:sea_lantern");

  // 2F Double Exit Iron Doors onto East Balcony
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 5) + " " + (_sb_cz - 11) + " minecraft:iron_door[facing=east,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 6) + " " + (_sb_cz - 11) + " minecraft:iron_door[facing=east,half=upper,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 5) + " " + (_sb_cz - 10) + " minecraft:iron_door[facing=east,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 6) + " " + (_sb_cy + 6) + " " + (_sb_cz - 10) + " minecraft:iron_door[facing=east,half=upper,hinge=right,open=false]");

  // 2F War-Room Furniture & Lighting
  _sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 11).set("minecraft:cartography_table");
  _sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 12).set("minecraft:polished_deepslate_stairs", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 10).set("minecraft:polished_deepslate_stairs", { facing: "north" });
  _sb_lvl.getBlock(_sb_cx - 8, _sb_cy + 5, _sb_cz - 14).set("minecraft:lectern", { facing: "west" });
  _sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 3, _sb_cz - 11).set("minecraft:sea_lantern");
  _sb_lvl.getBlock(_sb_cx - 9, _sb_cy + 7, _sb_cz - 11).set("minecraft:sea_lantern");

  // Flat Armored Tactical Roof + Balcony Overhang + Radar Mast
  for (let _rx = -15; _rx <= -5; _rx++) {
    for (let _rz = -15; _rz <= -7; _rz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _rx, _sb_cy + 8, _sb_cz + _rz, (_rx === -10 && _rz === -11) ? "minecraft:sea_lantern" : "oritech:carbon_plating_block", "minecraft:polished_deepslate");
      if ((_rx === -15 || _rx === -5 || _rz === -15 || _rz === -7) && ((_rx + _rz) % 2 === 0)) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _rx, _sb_cy + 9, _sb_cz + _rz, "superbwarfare:sandbag", "minecraft:deepslate_brick_slab");
      }
    }
  }
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 9, _sb_cz - 14).set("minecraft:iron_bars");
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 10, _sb_cz - 14).set("minecraft:iron_bars");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 14, _sb_cy + 11, _sb_cz - 14, "celestech:star_radar", "minecraft:lightning_rod");
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 32);
}

function _sb_buildB1Bunker(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl) return;
  // B1 (-8..+8, -7..-2, -8..+9): subfloor cy-8, floor cy-7, feet cy-6, air cy-6..-3 (4-block headroom!), ceil cy-2
  let _by = _sb_cy - 6;
  for (let _dx = -8; _dx <= 8; _dx++) {
    for (let _dz = -8; _dz <= 9; _dz++) {
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isOuter = (Math.abs(_dx) === 8 || _dz === -8 || _dz === 9);
      let _floorBlk = _isOuter ? "minecraft:polished_deepslate" : ((Math.abs(_dx) === 7 || _dz === -7 || _dz === 8 || _dx === 0 || _dz === 0) ? "minecraft:polished_deepslate" : "minecraft:deepslate_tiles");
      _sb_lvl.getBlock(_wx, _sb_cy - 7, _wz).set(_floorBlk);
      _sb_lvl.getBlock(_wx, _sb_cy - 8, _wz).set("minecraft:deepslate_bricks");
      for (let _dy = -6; _dy <= -3; _dy++) {
        if (_isOuter) {
          let _isCol = (Math.abs(_dx) % 4 === 0 && Math.abs(_dz) % 4 === 0);
          _sb_lvl.getBlock(_wx, _sb_cy + _dy, _wz).set(_isCol ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks");
        } else {
          _sb_lvl.getBlock(_wx, _sb_cy + _dy, _wz).set("minecraft:air");
        }
      }
      let _isStairOpen = (_dx === 3 && _dz >= 2 && _dz <= 6);
      if (!_isStairOpen) {
        let _isLamp = ((_dx === -4 || _dx === 0 || _dx === 4) && (_dz === -4 || _dz === 0 || _dz === 4));
        _sb_lvl.getBlock(_wx, _sb_cy - 2, _wz).set(_isLamp ? "minecraft:sea_lantern" : "minecraft:deepslate_bricks");
      }
    }
  }
  // Relocated stairwell at dx=+3, dz=+2..+7 (6 steps dy=-1..-6, landing at dz=+8)
  for (let _step = 0; _step < 6; _step++) {
    let _sz = _sb_cz + 2 + _step;
    let _sy = _sb_cy - 1 - _step;
    let _clrTop = (_step <= 4) ? (_sb_cy + 2) : (_sb_cy - 3);
    for (let _clr = _sy + 1; _clr <= _clrTop; _clr++) {
      _sb_lvl.getBlock(_sb_cx + 3, _clr, _sz).set("minecraft:air");
    }
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 3) + " " + _sy + " " + _sz + " minecraft:stone_brick_stairs[facing=north]");
  }
  // Surface Stairwell Hood (dx=+2..+4, dz=+2..+7) with North entry (+3, 0..1, +1)
  _sb_clearVolumeAir(_sb_lvl, _sb_cx + 2, _sb_cx + 4, _sb_cz + 2, _sb_cz + 7, _sb_cy, _sb_cy + 3);
  for (let _hz = 2; _hz <= 7; _hz++) {
    for (let _hx = 2; _hx <= 4; _hx++) {
      if (_hx === 2 || _hx === 4 || _hz === 7) {
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy, _sb_cz + _hz).set("minecraft:stone_bricks");
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + 1, _sb_cz + _hz).set((_hz >= 3 && _hz <= 6 && _hx !== 3) ? "minecraft:glass_pane" : "minecraft:stone_bricks");
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + 2, _sb_cz + _hz).set("minecraft:stone_bricks");
      }
      _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + 3, _sb_cz + _hz).set((_hx === 3 && _hz === 4) ? "minecraft:sea_lantern" : "minecraft:dark_oak_slab");
    }
  }
  _sb_lvl.getBlock(_sb_cx + 3, _sb_cy + 2, _sb_cz + 2).set("minecraft:dark_oak_planks");
  _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 3, _sb_cy + 2, _sb_cz + 1, "north", ["§e[B1 地下堡壘]", "§fAE2 終端機房", "§7工坊 / 儲藏倉庫", ""]);
  // B1 underground stairwell side railings (at dy=-6)
  for (let _rz = 2; _rz <= 6; _rz++) {
    _sb_lvl.getBlock(_sb_cx + 2, _by, _sb_cz + _rz).set("minecraft:stone_brick_wall");
    _sb_lvl.getBlock(_sb_cx + 4, _by, _sb_cz + _rz).set("minecraft:stone_brick_wall");
  }
  _sb_lvl.getBlock(_sb_cx + 3, _by, _sb_cz + 1).set("minecraft:stone_brick_wall");
  // West B1 Workshop (-7, -6, -3..+4)
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 3).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 2).set("minecraft:anvil");
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 1).set("minecraft:blast_furnace", { facing: "east" });
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz).set("minecraft:smoker", { facing: "east" });
  for (let _czOff = 1; _czOff <= 4; _czOff++) {
    _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz + _czOff).set("minecraft:chest", { facing: "east" });
  }
}

function _sb_buildB1AE2Room(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  if (!_sb_p.getBoolean("sb_b1_built")) {
    _sb_buildB1Bunker(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz);
    _sb_p.putBoolean("sb_b1_built", true);
  }
  let _by = _sb_cy - 6;
  let _bz = _sb_cz - 7;
  for (let _ax = -5; _ax <= 1; _ax++) {
    for (let _az = 0; _az <= 2; _az++) {
      _sb_lvl.getBlock(_sb_cx + _ax, _by - 1, _bz + _az).set("ae2:sky_stone_block");
      for (let _ay = 0; _ay <= 3; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _ax, _by + _ay, _bz + _az).set("minecraft:air");
      }
    }
  }
  // Glass-framed AE2 Server Alcove side walls & top lintel
  for (let _ay = 0; _ay <= 3; _ay++) {
    _sb_lvl.getBlock(_sb_cx - 5, _by + _ay, _bz).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx - 5, _by + _ay, _bz + 1).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx + 1, _by + _ay, _bz).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx + 1, _by + _ay, _bz + 1).set("ae2:quartz_glass");
  }
  for (let _ax2 = -4; _ax2 <= 0; _ax2++) {
    _sb_lvl.getBlock(_sb_cx + _ax2, _by + 3, _bz + 1).set("ae2:quartz_glass");
  }

  _sb_lvl.getBlock(_sb_cx - 4, _by, _bz).set("ae2:crystal_resonance_generator");
  _sb_lvl.getBlock(_sb_cx - 3, _by, _bz).set("ae2:energy_cell");
  _sb_lvl.getBlock(_sb_cx - 2, _by, _bz).set("ae2:controller");
  _sb_lvl.getBlock(_sb_cx - 1, _by, _bz).set("ae2:drive");
  _sb_lvl.getBlock(_sb_cx, _by, _bz).set("ae2:crystal_resonance_generator");

  try {
    let _Pos = Java.loadClass("net.minecraft.core.BlockPos");
    let _Dir = Java.loadClass("net.minecraft.core.Direction");
    let _PartHelper = Java.loadClass("appeng.api.parts.PartHelper");
    let _AEParts = Java.loadClass("appeng.core.definitions.AEParts");
    let _AEColor = Java.loadClass("appeng.api.util.AEColor");

    let _driveBe = _sb_lvl.getBlockEntity(new _Pos(_sb_cx - 1, _by, _bz));
    if (_driveBe && typeof _driveBe.getInternalInventory === "function") {
      let _inv = _driveBe.getInternalInventory();
      for (let _slot = 0; _slot < 4; _slot++) {
        _inv.insertItem(_slot, Item.of("ae2:item_storage_cell_64k"), false);
      }
    }

    let _cableItem = _AEParts.GLASS_CABLE.item(_AEColor.TRANSPARENT);
    let _termItem = _AEParts.CRAFTING_TERMINAL.asItem();
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by, _bz + 1), null, null, _cableItem);
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by + 1, _bz + 1), null, null, _cableItem);
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by + 1, _bz + 1), _Dir.SOUTH, null, _termItem);
  } catch (_eAe) {
    console.warn("[StarfallBastion] AE2 setup warning: " + _eAe);
    return false;
  }
  _sb_p.putBoolean("sb_ae2_unlocked", true);
  return true;
}

function _sb_buildOuterExpansion37x37(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 22);
  let _r3 = 30;
  for (let _dx = -_r3; _dx <= _r3; _dx++) {
    for (let _dz = -_r3; _dz <= _r3; _dz++) {
      let _ring = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_ring < 23) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isEdge = (_ring === _r3);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set((_isEdge || _isCurb) ? "minecraft:stone_bricks" : "minecraft:polished_andesite");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, _r3 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, "minecraft:deepslate_bricks");
  for (let _dx = -_r3; _dx <= _r3; _dx++) {
    for (let _dz = -_r3; _dz <= _r3; _dz++) {
      if (Math.abs(_dx) !== _r3 && Math.abs(_dz) !== _r3) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 1 && Math.abs(_dz) === _r3) || (Math.abs(_dz) <= 1 && Math.abs(_dx) === _r3);
      if (_isGate) {
        let _dFace = (_dz === -_r3) ? "north" : ((_dz === _r3) ? "south" : ((_dx === -_r3) ? "west" : "east"));
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, "minecraft:deepslate_bricks", 3, null, _glv);
      } else {
        for (let _wy = 0; _wy <= 2; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set("minecraft:deepslate_bricks");
        }
        _sb_lvl.getBlock(_wx, _sb_cy + 3, _wz).set(((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "minecraft:deepslate_bricks" : "minecraft:deepslate_brick_slab");
      }
    }
  }
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _ci = 0; _ci < _sb_corners.length; _ci++) {
    let _sx = _sb_corners[_ci][0];
    let _sz = _sb_corners[_ci][1];
    for (let _ox = _r3 - 2; _ox <= _r3; _ox++) {
      for (let _oz = _r3 - 2; _oz <= _r3; _oz++) {
        _sb_lvl.getBlock(_sb_cx + _sx * _ox, _sb_cy + 2, _sb_cz + _sz * _oz).set("minecraft:deepslate_bricks");
      }
    }
    _sb_lvl.getBlock(_sb_cx + _sx * _r3, _sb_cy + 3, _sb_cz + _sz * _r3).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _sx * _r3, _sb_cy + 4, _sb_cz + _sz * _r3).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, 2, "minecraft:deepslate_bricks");
  let _sr3 = _r3 + 1;
  for (let _dx2 = -_sr3; _dx2 <= _sr3; _dx2++) {
    for (let _dz2 = -_sr3; _dz2 <= _sr3; _dz2++) {
      if (Math.abs(_dx2) !== _sr3 && Math.abs(_dz2) !== _sr3) continue;
      if (Math.abs(_dx2) <= 2 || Math.abs(_dz2) <= 2) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:stone_bricks");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
}

function _sb_buildHelipad13x13(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  for (let _dx = 8; _dx <= 20; _dx++) {
    for (let _dz = 29; _dz <= 41; _dz++) {
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isBorder = (_dx === 8 || _dx === 20 || _dz === 29 || _dz === 41);
      let _isCornerLamp = (_dx === 9 || _dx === 19) && (_dz === 30 || _dz === 40);
      let _isH = ((_dx === 12 || _dx === 16) && _dz >= 32 && _dz <= 38) || (_dx >= 13 && _dx <= 15 && _dz === 35);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isBorder);
      let _padBlk = _isBorder ? "minecraft:yellow_concrete" : (_isCornerLamp ? "minecraft:sea_lantern" : (_isH ? "minecraft:white_concrete" : "minecraft:black_concrete"));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set(_padBlk);
      for (let _ay = 0; _ay <= 40; _ay++) {
        let _b = _sb_lvl.getBlock(_wx, _sb_cy + _ay, _wz);
        if (String(_b.id) !== "minecraft:air") _b.set("minecraft:air");
      }
    }
  }
}

function _sb_buildFortressTier4_47x47(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  _sb_srv.runCommandSilent("forceload add " + (_sb_cx - 56) + " " + (_sb_cz - 56) + " " + (_sb_cx + 56) + " " + (_sb_cz + 56));
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 30);
  let _r4 = 42;
  for (let _dx = -_r4; _dx <= _r4; _dx++) {
    for (let _dz = -_r4; _dz <= _r4; _dz++) {
      let _ring = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_ring < 31) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      if (_sb_isInnerOrePad(_dx, _dz)) {
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy + 4, _sb_cy + 28);
        continue;
      }
      let _isEdge = (_ring === _r4);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set((_isEdge || _isCurb) ? "minecraft:polished_blackstone_bricks" : "minecraft:polished_andesite");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, _r4 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, "minecraft:polished_blackstone_bricks");
  for (let _dx = -_r4; _dx <= _r4; _dx++) {
    for (let _dz = -_r4; _dz <= _r4; _dz++) {
      if (Math.abs(_dx) !== _r4 && Math.abs(_dz) !== _r4) continue;
      if (_dz === _r4 && _dx >= 12 && _dx <= 16) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 1 && Math.abs(_dz) === _r4) || (Math.abs(_dz) <= 1 && Math.abs(_dx) === _r4);
      if (_isGate) {
        let _dFace = (_dz === -_r4) ? "north" : ((_dz === _r4) ? "south" : ((_dx === -_r4) ? "west" : "east"));
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, "securitycraft:reinforced_deepslate_bricks", 4, "minecraft:polished_blackstone_bricks", _glv);
      } else {
        for (let _wy = 0; _wy <= 3; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set("securitycraft:reinforced_deepslate_bricks");
        }
        _sb_lvl.getBlock(_wx, _sb_cy + 4, _wz).set(((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "minecraft:polished_blackstone_bricks" : "minecraft:deepslate_brick_slab");
      }
    }
  }
  _sb_buildHelipad13x13(_sb_lvl, _sb_cx, _sb_cy, _sb_cz);
  _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, "securitycraft:reinforced_deepslate_bricks");
  for (let _step = 1; _step <= 5; _step++) {
    for (let _hx = 11; _hx <= 17; _hx++) {
      _sb_fillFoundationSkirt(_sb_lvl, _sb_cx + _hx, _sb_cy, _sb_cz + _r4 + _step, _hx === 11 || _hx === 17);
      _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy - 1, _sb_cz + _r4 + _step).set((_hx === 11 || _hx === 17) ? "minecraft:polished_blackstone_bricks" : "minecraft:polished_andesite");
      for (let _ay = 0; _ay <= 10; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + _ay, _sb_cz + _r4 + _step).set("minecraft:air");
      }
    }
  }
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _ci = 0; _ci < _sb_corners.length; _ci++) {
    let _sx = _sb_corners[_ci][0];
    let _sz = _sb_corners[_ci][1];
    for (let _ox = _r4 - 2; _ox <= _r4; _ox++) {
      for (let _oz = _r4 - 2; _oz <= _r4; _oz++) {
        _sb_lvl.getBlock(_sb_cx + _sx * _ox, _sb_cy + 3, _sb_cz + _sz * _oz).set("minecraft:polished_blackstone_bricks");
      }
    }
    _sb_lvl.getBlock(_sb_cx + _sx * _r4, _sb_cy + 4, _sb_cz + _sz * _r4).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _sx * _r4, _sb_cy + 5, _sb_cz + _sz * _r4).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, 3, "minecraft:polished_blackstone_bricks");
  let _sr4 = _r4 + 1;
  for (let _dx2 = -_sr4; _dx2 <= _sr4; _dx2++) {
    for (let _dz2 = -_sr4; _dz2 <= _sr4; _dz2++) {
      if (Math.abs(_dx2) !== _sr4 && Math.abs(_dz2) !== _sr4) continue;
      if (Math.abs(_dx2) <= 2 || Math.abs(_dz2) <= 2) continue;
      if (_dz2 === _sr4 && _dx2 >= 11 && _dx2 <= 17) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:polished_blackstone_bricks");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
}

function _sb_buildFortressTier5_71x71(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  _sb_srv.runCommandSilent("forceload add " + (_sb_cx - 64) + " " + (_sb_cz - 64) + " " + (_sb_cx + 64) + " " + (_sb_cz + 64));
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 42);
  let _r5 = 54;
  for (let _dx = -_r5; _dx <= _r5; _dx++) {
    for (let _dz = -_r5; _dz <= _r5; _dz++) {
      let _ring = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_ring < 43) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isEdge = (_ring === _r5);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set((_isEdge || _isCurb) ? "minecraft:polished_blackstone_bricks" : "minecraft:polished_andesite");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, _r5 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, "minecraft:polished_blackstone_bricks");
  for (let _dx = -_r5; _dx <= _r5; _dx++) {
    for (let _dz = -_r5; _dz <= _r5; _dz++) {
      if (Math.abs(_dx) !== _r5 && Math.abs(_dz) !== _r5) continue;
      if (_dz === _r5 && _dx >= 12 && _dx <= 16) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 1 && Math.abs(_dz) === _r5) || (Math.abs(_dz) <= 1 && Math.abs(_dx) === _r5);
      if (_isGate) {
        let _dFace = (_dz === -_r5) ? "north" : ((_dz === _r5) ? "south" : ((_dx === -_r5) ? "west" : "east"));
        _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _sb_cy, _wz, _dFace, "securitycraft:reinforced_deepslate_bricks", 4, "minecraft:polished_blackstone_bricks", _glv);
      } else {
        for (let _wy = 0; _wy <= 3; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set("securitycraft:reinforced_deepslate_bricks");
        }
        _sb_lvl.getBlock(_wx, _sb_cy + 4, _wz).set(((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "minecraft:polished_blackstone_bricks" : "minecraft:deepslate_brick_slab");
      }
    }
  }
  _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, "securitycraft:reinforced_deepslate_bricks");
  for (let _step = 1; _step <= 5; _step++) {
    for (let _hx = 11; _hx <= 17; _hx++) {
      _sb_fillFoundationSkirt(_sb_lvl, _sb_cx + _hx, _sb_cy, _sb_cz + _r5 + _step, _hx === 11 || _hx === 17);
      _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy - 1, _sb_cz + _r5 + _step).set((_hx === 11 || _hx === 17) ? "minecraft:polished_blackstone_bricks" : "minecraft:polished_andesite");
      for (let _ay = 0; _ay <= 10; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + _ay, _sb_cz + _r5 + _step).set("minecraft:air");
      }
    }
  }
  let _siloCenters = [[-48, -16], [48, -16], [-48, 16], [48, 16]];
  for (let _si = 0; _si < _siloCenters.length; _si++) {
    let _scx = _sb_cx + _siloCenters[_si][0];
    let _scz = _sb_cz + _siloCenters[_si][1];
    for (let _px = -2; _px <= 2; _px++) {
      for (let _pz = -2; _pz <= 2; _pz++) {
        let _isB = (Math.abs(_px) === 2 || Math.abs(_pz) === 2);
        let _isC = (Math.abs(_px) === 2 && Math.abs(_pz) === 2);
        let _blk = _isC ? "minecraft:sea_lantern" : (_isB ? "minecraft:yellow_concrete" : "minecraft:polished_deepslate");
        _sb_lvl.getBlock(_scx + _px, _sb_cy - 1, _scz + _pz).set(_blk);
      }
    }
  }

  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let _ci = 0; _ci < _sb_corners.length; _ci++) {
    let _sx = _sb_corners[_ci][0];
    let _sz = _sb_corners[_ci][1];
    for (let _ox = _r5 - 2; _ox <= _r5; _ox++) {
      for (let _oz = _r5 - 2; _oz <= _r5; _oz++) {
        _sb_lvl.getBlock(_sb_cx + _sx * _ox, _sb_cy + 3, _sb_cz + _sz * _oz).set("minecraft:polished_blackstone_bricks");
        if (_ox === _r5 - 2 || _oz === _r5 - 2) {
          _sb_lvl.getBlock(_sb_cx + _sx * _ox, _sb_cy + 4, _sb_cz + _sz * _oz).set("minecraft:iron_bars");
        }
      }
    }
    _sb_lvl.getBlock(_sb_cx + _sx * _r5, _sb_cy + 4, _sb_cz + _sz * _r5).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _sx * _r5, _sb_cy + 5, _sb_cz + _sz * _r5).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, 3, "minecraft:polished_blackstone_bricks");
  let _sr5 = _r5 + 1;
  for (let _dx2 = -_sr5; _dx2 <= _sr5; _dx2++) {
    for (let _dz2 = -_sr5; _dz2 <= _sr5; _dz2++) {
      if (Math.abs(_dx2) !== _sr5 && Math.abs(_dz2) !== _sr5) continue;
      if (Math.abs(_dx2) <= 2 || Math.abs(_dz2) <= 2) continue;
      if (_dz2 === _sr5 && _dx2 >= 11 && _dx2 <= 17) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:polished_blackstone_bricks");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
}

function _sb_configureRecruitGuard(_sb_ent, _sb_gx, _sb_gy, _sb_gz, _sb_wlv, _sb_ownerUuid, _sb_followMode, _sb_customTitle) {
  let _sb_Vec3 = Java.loadClass("net.minecraft.world.phys.Vec3");
  _sb_ent.setPosition(_sb_gx + 0.5, _sb_gy, _sb_gz + 0.5);
  if (typeof _sb_ent.setPersistenceRequired === "function") _sb_ent.setPersistenceRequired();
  if (_sb_customTitle) {
    _sb_ent.setCustomName(Component.literal(_sb_customTitle));
    _sb_ent.setCustomNameVisible(true);
  }
  _sb_equipFriendlySoldier(_sb_ent, _sb_wlv, _sb_ownerUuid);
  try {
    if (typeof _sb_ent.setFollowState === "function") _sb_ent.setFollowState(_sb_followMode);
    if (_sb_followMode === 2 && typeof _sb_ent.setHoldPos === "function") {
      _sb_ent.setHoldPos(new _sb_Vec3(_sb_gx + 0.5, _sb_gy, _sb_gz + 0.5));
    }
  } catch (_eFollow) {}
}

function _sb_tickFriendlyGuards(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_overworld || !_sb_p) return;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _isPaused = _sb_p.getBoolean("sb_paused");
  try {
    let _AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _boxes = [new _AABB(_cx - 96, _cy - 16, _cz - 96, _cx + 96, _cy + 32, _cz + 96)];
    if (_sb_srv.players) {
      for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
        let _pl = _sb_srv.players.get(_pi);
        if (!_pl || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        _boxes.push(new _AABB(Number(_pl.x) - 32, Number(_pl.y) - 16, Number(_pl.z) - 32, Number(_pl.x) + 32, Number(_pl.y) + 24, Number(_pl.z) + 32));
      }
    }
    let _seen = {};
    let _guards = [];
    let _mobs = [];
    for (let _bi = 0; _bi < _boxes.length; _bi++) {
      let _list = _sb_overworld.getEntitiesWithin(_boxes[_bi]);
      for (let _i = 0; _i < _list.size(); _i++) {
        let _ent = _list.get(_i);
        if (!_ent || !_ent.isAlive()) continue;
        let _uid = _sb_entityScoreKey(_ent);
        if (_uid && _seen[_uid]) continue;
        if (_uid) _seen[_uid] = true;
        let _eid = String(_ent.type || "");
        if (_eid.indexOf("recruits:") === 0 || (_ent.tags && _ent.tags.contains("sb_base_guard"))) {
          _guards.push(_ent);
        } else if (!_isPaused && _sb_isHostileEnemy(_ent) && !_sb_isFriendlyDefender(_ent)) {
          _mobs.push(_ent);
        }
      }
    }

    for (let _gi = 0; _gi < _guards.length; _gi++) {
      let _g = _guards[_gi];
      let _gt = String(_g.type || "");
      try { _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_g)); } catch (_eTm) {}
      if (_gt.indexOf("recruits:") === 0) {
        try {
          if (typeof _g.getState === "function" && Number(_g.getState()) !== 1) {
            _g.setAggroState(1);
          }
        } catch (_eAg) {}
        if (_sb_tick % 400 === 0 && (_gt === "recruits:bowman" || _gt === "recruits:crossbowman")) {
          try {
            let _inv = _g.getInventory();
            if (_inv && _inv.countItem(Item.of("minecraft:arrow").item) < 16) {
              _inv.addItem(Item.of("minecraft:arrow", 64));
            }
          } catch (_eTop) {}
        }
      }

      let _curTgt = null;
      try { _curTgt = _g.getTarget(); } catch (_eCT) {}
      if (_curTgt != null) {
        let _tId = String(_curTgt.type || "");
        if (_isPaused || _tId === "minecraft:player" || _sb_isFriendlyDefender(_curTgt) || !_curTgt.isAlive()) {
          try { _g.setTarget(null); } catch (_eClr1) {}
          try { if (typeof _g.setLastHurtByMob === "function") _g.setLastHurtByMob(null); } catch (_eClr2) {}
          try { if (typeof _g.setLastHurtByPlayer === "function") _g.setLastHurtByPlayer(null); } catch (_eClr3) {}
          _curTgt = null;
        }
      }

      if (!_isPaused && _curTgt == null && _mobs.length > 0) {
        let _bestM = null;
        let _bestD2 = 28 * 28;
        let _gx = Number(_g.x);
        let _gy = Number(_g.y);
        let _gz = Number(_g.z);
        for (let _mi = 0; _mi < _mobs.length; _mi++) {
          let _m = _mobs[_mi];
          if (Number(_m.y) < (_cy - 3.0) || Math.abs(Number(_m.y) - _gy) > 8.0) continue;
          let _dx = Number(_m.x) - _gx;
          let _dz = Number(_m.z) - _gz;
          let _d2 = _dx * _dx + _dz * _dz;
          if (_d2 < _bestD2) {
            _bestD2 = _d2;
            _bestM = _m;
          }
        }
        if (_bestM != null) {
          try { _g.setTarget(_bestM); } catch (_eSetT) {}
        }
      }
    }
  } catch (_eFG) {}
}

function _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_overworld) return 0;
  let _sb_wlv = _sb_getTroopLevel(_sb_p);

  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_rosters = {
    1: ["recruits:recruit_shieldman", "recruits:bowman"],
    2: ["recruits:recruit_shieldman", "recruits:recruit_shieldman", "recruits:crossbowman", "recruits:recruit"],
    3: ["recruits:recruit_shieldman", "recruits:recruit_shieldman", "recruits:crossbowman", "recruits:crossbowman", "recruits:recruit", "recruits:bowman"],
    4: ["recruits:recruit_shieldman", "recruits:recruit_shieldman", "recruits:recruit_shieldman", "recruits:crossbowman", "recruits:crossbowman", "recruits:crossbowman", "recruits:recruit", "minecraft:iron_golem"],
    5: ["recruits:recruit_shieldman", "recruits:recruit_shieldman", "recruits:recruit_shieldman", "recruits:crossbowman", "recruits:crossbowman", "recruits:crossbowman", "recruits:bowman", "recruits:bowman", "minecraft:iron_golem", "minecraft:iron_golem"]
  };
  let _sb_roster = _sb_rosters[_sb_wlv] || _sb_rosters[5];
  let _sb_leash = (_sb_wlv >= 5) ? 46 : ((_sb_wlv >= 4) ? 38 : 26);
  let _sb_posts = (_sb_wlv >= 5)
    ? [[_sb_cx, _sb_cz - 37], [_sb_cx, _sb_cz + 37], [_sb_cx - 37, _sb_cz], [_sb_cx + 37, _sb_cz], [_sb_cx - 22, _sb_cz - 22], [_sb_cx + 22, _sb_cz - 22], [_sb_cx - 22, _sb_cz + 22], [_sb_cx + 22, _sb_cz + 22], [_sb_cx - 10, _sb_cz - 38], [_sb_cx + 10, _sb_cz + 38]]
    : ((_sb_wlv >= 4)
      ? [[_sb_cx, _sb_cz - 28], [_sb_cx, _sb_cz + 28], [_sb_cx - 28, _sb_cz], [_sb_cx + 28, _sb_cz], [_sb_cx - 23, _sb_cz - 23], [_sb_cx + 23, _sb_cz + 23], [_sb_cx - 23, _sb_cz + 23], [_sb_cx + 23, _sb_cz - 23]]
      : ((_sb_wlv >= 3)
        ? [[_sb_cx, _sb_cz - 16], [_sb_cx, _sb_cz + 16], [_sb_cx - 16, _sb_cz], [_sb_cx + 16, _sb_cz], [_sb_cx - 14, _sb_cz - 14], [_sb_cx + 14, _sb_cz + 14]]
        : ((_sb_wlv === 2)
          ? [[_sb_cx, _sb_cz - 10], [_sb_cx, _sb_cz + 10], [_sb_cx - 10, _sb_cz], [_sb_cx + 10, _sb_cz]]
          : [[_sb_cx, _sb_cz - 10], [_sb_cx, _sb_cz + 10]])));

  let _sb_alive = 0;
  let _sb_UUID = Java.loadClass("java.util.UUID");
  let _sb_ownerUuid = _sb_UUID.fromString("00000000-0000-4000-8000-535441524641");
  try {
    if (_sb_srv.players && _sb_srv.players.size() > 0 && _sb_srv.players.get(0)) {
      _sb_ownerUuid = _sb_srv.players.get(0).uuid;
    }
  } catch (_eOw) {}

  try {
    let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
    let _sb_box = new _sb_AABB(_sb_cx - 64, _sb_cy - 16, _sb_cz - 64, _sb_cx + 64, _sb_cy + 24, _sb_cz + 64);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (_ent && _ent.isAlive() && _ent.tags && _ent.tags.contains("sb_base_guard")) {
        _sb_alive++;
        try { if (typeof _ent.setHunger === "function") _ent.setHunger(100.0); } catch (_eHng) {}
        let _dx = Number(_ent.x) - _sb_cx;
        let _dz = Number(_ent.z) - _sb_cz;
        if ((_dx * _dx + _dz * _dz) > (_sb_leash * _sb_leash)) {
          let _rp = _sb_posts[_sb_alive % _sb_posts.length];
          let _ry = _sb_findSurfaceY(_sb_overworld, _rp[0], _rp[1]);
          _ent.teleportTo(_rp[0] + 0.5, _ry, _rp[1] + 0.5);
        }
      }
    }
  } catch (_eG) {}

  let _sb_spawned = 0;
  let _sb_attrCls = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
  let _sb_maxHpGolem = (_sb_wlv >= 5) ? 350.0 : 260.0;

  for (let _k = _sb_alive; _k < _sb_roster.length; _k++) {
    let _post = _sb_posts[_k % _sb_posts.length];
    let _gx = _post[0];
    let _gz = _post[1];
    let _gy = _sb_cy;
    let _etype = _sb_roster[_k];
    let _guard = _sb_overworld.createEntity(_etype);
    if (!_guard && _etype !== "minecraft:iron_golem") {
      _etype = "minecraft:iron_golem";
      _guard = _sb_overworld.createEntity(_etype);
    }
    if (_guard) {
      _guard.addTag("sb_base_guard");
      if (_etype === "minecraft:iron_golem") {
        _guard.setPosition(_gx + 0.5, _gy, _gz + 0.5);
        if (typeof _guard.setPersistenceRequired === "function") _guard.setPersistenceRequired();
        _guard.setCustomName(Component.literal("§6§l[重裝機兵] 要塞支援鐵傀儡"));
        _guard.setCustomNameVisible(true);
        try { _guard.setPlayerCreated(true); } catch (_ePc2) {}
        try {
          let _hpA = _guard.getAttribute(_sb_attrCls.MAX_HEALTH);
          if (_hpA) _hpA.setBaseValue(_sb_maxHpGolem);
          _guard.setHealth(_sb_maxHpGolem);
        } catch (_eHp2) {}
      } else {
        let _zhRole = {
          "recruits:recruit_shieldman": "§b[基地衛隊] 盾衛兵",
          "recruits:crossbowman": "§a[基地衛隊] 連弩手",
          "recruits:bowman": "§e[基地衛隊] 弓箭手",
          "recruits:recruit": "§f[基地衛隊] 突擊步兵"
        }[_etype] || "§b[基地衛隊] 堡壘守衛";
        _sb_configureRecruitGuard(_guard, _gx, _gy, _gz, _sb_wlv, _sb_ownerUuid, 2, _zhRole);
      }
      _guard.spawn();
      _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_guard));
      _sb_spawned++;
    }
  }
  return _sb_spawned;
}

function _sb_executeUpgrade(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_kind) {
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  if (!_sb_pl) {
    _sb_pl = { scoreboardName: "系統", tell: function() {}, x: _sb_cx + 0.5, y: _sb_cy + 1.0, z: _sb_cz + 0.5, uuid: null };
  }
  let _sb_pname = String(_sb_pl.scoreboardName);

  if (_sb_kind === "core_hp") {
    let _sb_lv = Math.max(1, _sb_p.getInt("sb_core_lv"));
    let _sb_wlvC = Math.max(1, _sb_p.getInt("sb_wall_lv"));
    if (_sb_lv >= 5) {
      _sb_pl.tell("§e[核心升級] §f堡壘核心生命值已達最高等級 Lv5 (8000 HP)！");
      return false;
    }
    if (_sb_lv >= 2 && _sb_wlvC < _sb_lv) {
      _sb_pl.tell("§c[階級不足] §f核心強化 Lv" + (_sb_lv + 1) + " 需先將基地擴建至 §eLv" + _sb_lv + "§f！");
      return false;
    }
    let _sb_nextLv = _sb_lv + 1;
    let _sb_hpMap = { 2: 2000, 3: 3500, 4: 5500, 5: 8000 };
    let _sb_newMax = _sb_hpMap[_sb_nextLv] || 2000;
    _sb_p.putInt("sb_core_lv", _sb_nextLv);
    _sb_p.putInt("sb_core_max_hp", _sb_newMax);
    _sb_p.putInt("sb_core_hp", _sb_newMax);
    _sb_updateCoreBossbar(_sb_srv, _sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
    _sb_srv.tell("§b§l[基地升級完成] §f" + _sb_pname + " 將堡壘核心強化至 §eLv" + _sb_nextLv + "（血量上限 " + _sb_newMax + " HP 並已回滿）！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "wall_gate") {
    let _sb_wlv = Math.max(0, _sb_p.getInt("sb_wall_lv"));
    let _sb_clv = Math.max(1, _sb_p.getInt("sb_core_lv"));
    let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
    if (_sb_wlv >= 5) {
      _sb_pl.tell("§e[基地擴建] §f基地已達最高等級 Lv5（89×89 終極要塞包覆 4 座礦點＋4 座發射井台＋10 名禁衛）！");
      return false;
    }
    let _sb_nextW = _sb_wlv + 1;
    if (_sb_nextW >= 3 && (_sb_clv < _sb_wlv || _sb_glv < _sb_wlv)) {
      _sb_pl.tell("§c[前置條件未達] §f基地擴建 Lv" + _sb_nextW + " 需先將核心與城門皆升至 §eLv" + _sb_wlv + "§f！");
      return false;
    }
    _sb_p.putInt("sb_wall_lv", _sb_nextW);
    if (_sb_nextW === 1) {
      _sb_buildFortressTier1Walls(_sb_srv, _sb_overworld, _sb_p, _sb_cx, _sb_cy, _sb_cz);
      _sb_p.putBoolean("sb_fortress_ladders_built", true);
      _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地建設 Lv1] §f" + _sb_pname + " 已築起 §e45×45 現代戰術圍牆、4 座角落瞭望塔與 4 座帶耐久城門§f！");
    } else if (_sb_nextW === 2) {
      _sb_upgradeWallsAndDoors(_sb_srv, _sb_overworld, _sb_cx, _sb_cy, _sb_cz, 2, _sb_glv);
      _sb_buildDecoratedRoomsAndSecondFloor(_sb_srv, _sb_overworld, _sb_cx, _sb_cy, _sb_cz);
      _sb_buildB1Bunker(_sb_srv, _sb_overworld, _sb_cx, _sb_cy, _sb_cz);
      _sb_p.putBoolean("sb_b1_built", true);
      _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
      _sb_resetAllGateHp(_sb_srv, _sb_overworld, _sb_p);
      _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地升級 Lv2] §f" + _sb_pname + " 完成§e深板岩圍牆、斜頂二層司令部、SW宿舍與 4格挑高 B1 地堡§f（入口位於 (+3, +2)），增援 §a4 名衛隊§f，並開放工程師／醫護官／防具商 Lv1 與 §dB1 AE2 終端機房解鎖§f！");
    } else if (_sb_nextW === 3) {
      _sb_buildOuterExpansion37x37(_sb_srv, _sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_glv);
      if (_sb_p.getInt("sb_power_lv") >= 1) {
        _sb_buildBasePowerPlant(_sb_srv, _sb_overworld, _sb_p, _sb_p.getInt("sb_power_lv"));
      }
      _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
      _sb_resetAllGateHp(_sb_srv, _sb_overworld, _sb_p);
      _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地擴建 Lv3] §f" + _sb_pname + " 完成§e39×39 外城（打通內環大道＋4角爬梯）與外圍尖刺陣§f，擴編至 §66 名鑽石裝衛隊§f，並開放「§c重裝軍火官(RPG/配件/彈藥台)§f」與「§b防具商 Lv2(外骨骼/地獄合金)§f」！");
    } else if (_sb_nextW === 4) {
      _sb_buildFortressTier4_47x47(_sb_srv, _sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_glv);
      _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
      _sb_resetAllGateHp(_sb_srv, _sb_overworld, _sb_p);
      _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地擴建 Lv4] §f" + _sb_pname + " 完成§e69×69 強化黑石要塞、13×13 東南停機坪與 5 格機庫大門§f，擴編至 §68 名精銳衛隊＋鐵傀儡§f，並開放「§6軍武載具官§f」與「§6防具商 Lv3(保護IV神裝)§f」！");
    } else {
      _sb_buildFortressTier5_71x71(_sb_srv, _sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_glv);
      _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
      _sb_resetAllGateHp(_sb_srv, _sb_overworld, _sb_p);
      _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地擴建 Lv5 終極要塞] §f" + _sb_pname + " 建成§e89×89 鋼鐵終極要塞（包覆 4 座對角礦點＋4 座 5×5 發射井台）§f，並部署 §c10 名地獄合金禁衛駐軍§f！");
    }
    let _sb_newR = _sb_getWallRadius(_sb_nextW);
    _sb_clearPlayerBlockMarksInBox(_sb_p, _sb_cx - _sb_newR - 2, _sb_cy - 8, _sb_cz - _sb_newR - 2, _sb_cx + _sb_newR + 2, _sb_cy + 32, _sb_cz + _sb_newR + 2);
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "gate_upgrade") {
    if (_sb_p.getInt("sb_wall_lv") <= 0) {
      _sb_pl.tell("§c[城門升級] §f請先建設基地 Lv1 圍牆與城門後再升級城門階級！");
      return false;
    }
    let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
    let _sb_wlvG = Math.max(1, _sb_p.getInt("sb_wall_lv"));
    if (_sb_glv >= 4) {
      _sb_pl.tell("§e[城門升級] §f全基地城門已達最高階 Lv4 (重裝科技防爆門＋外圍門側尖刺)！");
      return false;
    }
    if (_sb_glv >= 2 && _sb_wlvG < _sb_glv) {
      _sb_pl.tell("§c[階級不足] §f城門升級 Lv" + (_sb_glv + 1) + " 需先將基地擴建至 §eLv" + _sb_glv + "§f！");
      return false;
    }
    let _sb_nextG = _sb_glv + 1;
    _sb_p.putInt("sb_gate_lv", _sb_nextG);
    _sb_applyGateTierToAllWalls(_sb_srv, _sb_overworld, _sb_p);
    _sb_resetAllGateHp(_sb_srv, _sb_overworld, _sb_p);
    let _gDesc = { 2: "Lv2 強化鐵門（近距自動開關＋可右鍵）", 3: "Lv3 Oritech 科技滑動防爆門", 4: "Lv4 重裝強化科技防爆門＋最外圍門側鐵尖刺" }[_sb_nextG];
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.2");
    _sb_srv.tell("§b§l[城門階級升級] §f" + _sb_pname + " 將基地最外圍城門全面換裝為 §e" + _gDesc + "§f！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "army_upgrade") {
    let _sb_alv = Math.max(1, _sb_p.getInt("sb_army_lv"));
    let _sb_wlvAr = Math.max(1, _sb_p.getInt("sb_wall_lv"));
    if (_sb_alv >= 5) {
      _sb_pl.tell("§e[兵營軍備] §f基地軍備已達最高等級 Lv5 (地獄合金終極禁衛)！");
      return false;
    }
    if (_sb_wlvAr < _sb_alv) {
      _sb_pl.tell("§c[階級不足] §f兵營軍備 Lv" + (_sb_alv + 1) + " 需先將基地擴建至 §eLv" + _sb_alv + "§f！");
      return false;
    }
    let _sb_nextAr = _sb_alv + 1;
    _sb_p.putInt("sb_army_lv", _sb_nextAr);
    let _newTlv = _sb_getTroopLevel(_sb_p);
    let _gearDescMap = {
      2: "PASGT 戰術防彈頭盔＋IOTV 防彈甲（每路出兵 3 名／上限 42）",
      3: "PASGT 戰術盔＋鑽石裝＆連弩（每路出兵 4 名／上限 58）",
      4: "Oritech 動力外骨骼裝甲＋推線鐵傀儡（每路出兵 5 名／上限 76）",
      5: "滿編地獄合金終極禁衛（每路出兵 6 名／上限 96）"
    };
    let _descAr = _gearDescMap[_newTlv] || ("Lv" + _newTlv);
    try {
      let _UUIDar = Java.loadClass("java.util.UUID");
      let _owUuidAr = _sb_pl.uuid || _UUIDar.fromString("00000000-0000-4000-8000-535441524641");
      let _AABBar = Java.loadClass("net.minecraft.world.phys.AABB");
      let _exGuards = _sb_overworld.getEntitiesWithin(new _AABBar(_sb_cx - 128, _sb_cy - 16, _sb_cz - 128, _sb_cx + 128, _sb_cy + 32, _sb_cz + 128));
      for (let _egi = 0; _egi < _exGuards.size(); _egi++) {
        let _eg = _exGuards.get(_egi);
        if (_eg && _eg.isAlive() && _eg.tags && (_eg.tags.contains("sb_base_guard") || _eg.tags.contains("sb_lane_friendly"))) {
          _sb_equipFriendlySoldier(_eg, _newTlv, _owUuidAr);
        }
      }
    } catch (_eUpGr) {}
    _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:item.armor.equip_netherite master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
    _sb_srv.tell("§a§l[兵營軍備升級 Lv" + _newTlv + "] §f" + _sb_pname + " 完成軍備升級！基地守衛與 5 路戰線士兵全面換裝為 §e" + _descAr + "§f！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "repair_gates") {
    let _sb_rep = _sb_repairAllBaseDefenses(_sb_srv, _sb_overworld, _sb_p);
    if (_sb_rep <= 0) {
      return false;
    }
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.place master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
    _sb_srv.tell("§a§l[工程緊急修復] §f" + _sb_pname + " 已按當前城門／圍牆階級自動補齊 §e" + _sb_rep + " 處§f受損門板與城牆缺口！");
    return true;
  }

  if (_sb_kind === "b1_ae2") {
    if (_sb_p.getInt("sb_wall_lv") < 2) {
      _sb_pl.tell("§c[階級不足] §f解鎖「B1 自供電 AE2 終端機房」需先將基地擴建至 §eLv2 (含 B1 地下室)§f！");
      return false;
    }
    if (_sb_p.getBoolean("sb_ae2_unlocked")) {
      _sb_pl.tell("§e[B1設施] §fB1 自供電 AE2 合成終端機房已經建造完成！");
      return false;
    }
    let _aeOk = _sb_buildB1AE2Room(_sb_srv, _sb_overworld, _sb_p);
    if (!_aeOk) return false;
    _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sb_cx + " " + (_sb_cy - 6) + " " + (_sb_cz - 6) + " 1.0 1.1");
    _sb_srv.tell("§d§l[AE2 終端機房落成] §f" + _sb_pname + " 已在 §eB1 地下室北牆玻璃機房 (" + (_sb_cx - 2) + ", " + (_sb_cy - 5) + ", " + (_sb_cz - 6) + ") §f架設完畢！內含雙共鳴發電器（永久供電）、ME 驅動器＋4 顆 64k 儲存元件（共256K），下去即可直接存取合成！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "hire_shieldman" || _sb_kind === "hire_crossbowman" || _sb_kind === "hire_bowman") {
    let _roleMap = {
      hire_shieldman: { role: "shieldman", entId: "recruits:recruit_shieldman", zh: "盾衛兵" },
      hire_crossbowman: { role: "crossbowman", entId: "recruits:crossbowman", zh: "連弩兵" },
      hire_bowman: { role: "bowman", entId: "recruits:bowman", zh: "弓箭手" }
    };
    let _rMeta = _roleMap[_sb_kind];
    let _curGuards = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl);
    if (_curGuards.counts[_rMeta.role] >= 5) {
      _sb_pl.tell("§c[衛隊編制已滿] §f你的「" + _rMeta.zh + "」已達上限 §e5/5 名§f！（每種兵種上限 5 名，共最多 15 名）");
      return false;
    }
    let _sb_guard = _sb_overworld.createEntity(_rMeta.entId);
    if (!_sb_guard) {
      _sb_pl.tell("§c[招募失敗] 無法生成村民衛隊實體。");
      return false;
    }
    let _ownerKey = String(_sb_pl.uuid).replace(/-/g, "");
    let _pgTiers = _sb_getPersonalGuardTiers(_sb_pl);
    _sb_guard.setPosition(Number(_sb_pl.x) + 0.5, Number(_sb_pl.y), Number(_sb_pl.z) + 0.5);
    if (typeof _sb_guard.setPersistenceRequired === "function") _sb_guard.setPersistenceRequired();
    _sb_guard.addTag("sb_hired_guard");
    _sb_guard.addTag("sb_hired_owner_" + _ownerKey);
    _sb_guard.addTag("sb_hired_type_" + _rMeta.role);
    _sb_equipPersonalGuard(_sb_srv, _sb_guard, _pgTiers.armorLv, _pgTiers.weaponLv, _sb_pl.uuid, _sb_pname, _rMeta.role);
    try { if (typeof _sb_guard.setFollowState === "function") _sb_guard.setFollowState(1); } catch (_eFollG) {}
    _sb_guard.spawn();
    _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_sb_guard));
    let _prevCsv = String(_sb_pl.persistentData.getString("sb_hired_uuids_" + _rMeta.role) || "");
    let _newUuidStr = String(_sb_guard.uuid);
    _sb_pl.persistentData.putString("sb_hired_uuids_" + _rMeta.role, _prevCsv ? (_prevCsv + "," + _newUuidStr) : _newUuidStr);
    let _newCnt = _curGuards.counts[_rMeta.role] + 1;
    let _isLv1Rookie = (_pgTiers.armorLv === 1 && _pgTiers.weaponLv === 1);
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.yes master @a " + Number(_sb_pl.x).toFixed(1) + " " + Number(_sb_pl.y).toFixed(1) + " " + Number(_sb_pl.z).toFixed(1) + " 1.0 1.0");
    _sb_pl.tell("§a§l[衛隊報到] §f已招募 1 名「" + _rMeta.zh + "」（目前 §e" + _newCnt + "/5 名§f｜防Lv" + _pgTiers.armorLv + "/武Lv" + _pgTiers.weaponLv + "）！" + (_isLv1Rookie ? " §7(初始為菜兵裝備，可於司令官升級個人衛隊防裝＆武器)" : ""));
    return true;
  }

  if (_sb_kind === "hire_armor_up") {
    let _pgTiersA = _sb_getPersonalGuardTiers(_sb_pl);
    if (_pgTiersA.armorLv >= 5) {
      _sb_pl.tell("§e[個人衛隊防裝] §f你的個人衛隊防裝已達最高階 Lv5！");
      return false;
    }
    let _nextALv = _pgTiersA.armorLv + 1;
    let _specA = _sb_getPersonalGuardUpgradeSpec("armor", _pgTiersA.armorLv);
    _sb_pl.persistentData.putInt("sb_pg_armor_lv", _nextALv);
    let _guardsA = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl).list;
    for (let _gi = 0; _gi < _guardsA.length; _gi++) {
      let _g = _guardsA[_gi];
      _sb_equipPersonalGuard(_sb_srv, _g, _nextALv, _pgTiersA.weaponLv, _sb_pl.uuid, _sb_pname, _sb_resolveHiredRoleFromEntity(_g));
    }
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + Number(_sb_pl.x).toFixed(1) + " " + Number(_sb_pl.y).toFixed(1) + " " + Number(_sb_pl.z).toFixed(1) + " 1.0 1.15");
    _sb_pl.tell("§b§l[個人衛隊防裝升級 Lv" + _nextALv + "] §f" + (_specA ? _specA.desc : ("Lv" + _nextALv)) + "！已即時替你現役 §e" + _guardsA.length + " 名§f 個人護衛換裝！");
    return true;
  }

  if (_sb_kind === "hire_weapon_up") {
    let _pgTiersW = _sb_getPersonalGuardTiers(_sb_pl);
    if (_pgTiersW.weaponLv >= 5) {
      _sb_pl.tell("§e[個人衛隊武器] §f你的個人衛隊武器已達最高階 Lv5！");
      return false;
    }
    let _nextWLv = _pgTiersW.weaponLv + 1;
    let _specW = _sb_getPersonalGuardUpgradeSpec("weapon", _pgTiersW.weaponLv);
    _sb_pl.persistentData.putInt("sb_pg_weapon_lv", _nextWLv);
    let _guardsW = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl).list;
    for (let _gi = 0; _gi < _guardsW.length; _gi++) {
      let _g = _guardsW[_gi];
      _sb_equipPersonalGuard(_sb_srv, _g, _pgTiersW.armorLv, _nextWLv, _sb_pl.uuid, _sb_pname, _sb_resolveHiredRoleFromEntity(_g));
    }
    _sb_srv.runCommandSilent("playsound minecraft:item.armor.equip_diamond master @a " + Number(_sb_pl.x).toFixed(1) + " " + Number(_sb_pl.y).toFixed(1) + " " + Number(_sb_pl.z).toFixed(1) + " 1.0 1.15");
    _sb_pl.tell("§c§l[個人衛隊武器升級 Lv" + _nextWLv + "] §f" + (_specW ? _specW.desc : ("Lv" + _nextWLv)) + "！已即時替你現役 §e" + _guardsW.length + " 名§f 個人護衛換發武器！");
    return true;
  }

  if (_sb_kind === "power_grid") {
    let _sb_plv = Math.max(0, _sb_p.getInt("sb_power_lv"));
    let _sb_wlvP = Math.max(1, _sb_p.getInt("sb_wall_lv"));
    if (_sb_plv >= 5) {
      _sb_pl.tell("§e[電力系統] §f基地電網已達最高階 Lv5（星核彭羅斯電網 5000 kW）！");
      return false;
    }
    let _sb_nextP = _sb_plv + 1;
    if (_sb_wlvP < _sb_nextP) {
      _sb_pl.tell("§c[基地規模限制] §f電力系統升級至 Lv" + _sb_nextP + " 需先將基地擴建至 §eLv" + _sb_nextP + "§f！");
      return false;
    }
    _sb_buildBasePowerPlant(_sb_srv, _sb_overworld, _sb_p, _sb_nextP);
    let _pSpecNew = _sb_getPowerSpec(_sb_nextP);
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _sb_p.getInt("sb_power_x") + " " + _sb_p.getInt("sb_power_y") + " " + _sb_p.getInt("sb_power_z") + " 1.0 1.2");
    _sb_srv.tell("§e§l[" + (_sb_plv === 0 ? "基地發電廠落成 Lv1" : ("電力系統升級 Lv" + _sb_nextP)) + "] §f" + _sb_pname + " 建成「§b" + _pSpecNew.label + " (" + _pSpecNew.kw + " kW)§f」，" + (_sb_plv === 0 ? "基地正式啟動供電！" : "基地增益與抗襲能力全面提升！"));
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "armorer") {
    let _sb_curA = Math.max(0, _sb_p.getInt("sb_armorer_lv"));
    let _sb_wlvA = Math.max(1, _sb_p.getInt("sb_wall_lv"));
    if (_sb_curA >= 3) {
      _sb_pl.tell("§e[防具商升級] §f頂級裝甲大師已達最高等級 Lv3！");
      return false;
    }
    let _sb_reqWall = _sb_curA + 2;
    if (_sb_wlvA < _sb_reqWall) {
      _sb_pl.tell("§c[階級不足] §f防具商升級至 Lv" + (_sb_curA + 1) + " 需先將基地擴建至 §eLv" + _sb_reqWall + "§f！");
      return false;
    }
    let _sb_nextA = _sb_curA + 1;
    _sb_p.putInt("sb_armorer_lv", _sb_nextA);
    if (_sb_curA === 0) {
      _sb_buildBooth(_sb_srv, _sb_overworld, _sb_cx - 7, _sb_cy, _sb_cz + 3, "north", "minecraft:stone_brick_slab", ["§9[戰術防具商]", "§f附魔護甲 / 外骨骼", "§b噴射背包 / 護目鏡", "§7右鍵挑選裝備"]);
    } else {
      try {
        let _sb_AABB = Java.loadClass("net.minecraft.world.phys.AABB");
        let _sb_box = new _sb_AABB(_sb_cx - 24, _sb_cy - 8, _sb_cz - 24, _sb_cx + 24, _sb_cy + 16, _sb_cz + 24);
        let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
        for (let _i = 0; _i < _sb_list.size(); _i++) {
          let _ent = _sb_list.get(_i);
          if (_ent && _ent.tags && _ent.tags.contains("sb_armorer")) {
            _ent.discard();
          }
        }
      } catch (_eDiscA) {}
    }
    _sb_ensureArmorer(_sb_srv, _sb_overworld, _sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + (_sb_cx - 7) + " " + _sb_cy + " " + (_sb_cz + 3) + " 1.0 1.1");
    _sb_srv.tell("§9§l[防具商" + (_sb_curA === 0 ? "進駐" : "升級 Lv" + _sb_nextA) + "] §f" + _sb_pname + " 開放「§b" + (_sb_nextA === 1 ? "戰術防具商 Lv1（附魔鐵甲/PASGT/鑽石裝/噴射背包）" : (_sb_nextA === 2 ? "外骨骼防具師 Lv2（Oritech動力外骨骼/地獄合金）" : "頂級裝甲大師 Lv3（保護IV修補神裝/終極外骨骼鞘翅）")) + "」位於 §e(" + (_sb_cx - 7) + ", " + (_sb_cz + 3) + ")§f！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "gunsmith") {
    if (_sb_p.getBoolean("sb_gunsmith_unlocked")) {
      _sb_pl.tell("§e[設施解鎖] §fTaCZ 槍匠工作台已經解鎖並放置於東北槍匠亭 (+5..+6, -8)！");
      return false;
    }
    _sb_clearVolumeAir(_sb_overworld, _sb_cx + 4, _sb_cx + 7, _sb_cz - 9, _sb_cz - 7, _sb_cy, _sb_cy + 4);
    for (let _gx = 4; _gx <= 7; _gx++) {
      for (let _gz = -9; _gz <= -7; _gz++) {
        _sb_overworld.getBlock(_sb_cx + _gx, _sb_cy - 1, _sb_cz + _gz).set((_gx === 4 || _gx === 7 || _gz === -9 || _gz === -7) ? "minecraft:stone_bricks" : "minecraft:polished_andesite");
        _sb_overworld.getBlock(_sb_cx + _gx, _sb_cy + 3, _sb_cz + _gz).set(((_gx === 5 || _gx === 6) && _gz === -8) ? "minecraft:sea_lantern" : "minecraft:dark_oak_slab");
      }
    }
    _sb_overworld.getBlock(_sb_cx + 4, _sb_cy, _sb_cz - 9).set("minecraft:stripped_dark_oak_log");
    _sb_overworld.getBlock(_sb_cx + 4, _sb_cy + 1, _sb_cz - 9).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 4, _sb_cy + 2, _sb_cz - 9).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 7, _sb_cy, _sb_cz - 9).set("minecraft:stripped_dark_oak_log");
    _sb_overworld.getBlock(_sb_cx + 7, _sb_cy + 1, _sb_cz - 9).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 7, _sb_cy + 2, _sb_cz - 9).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 4, _sb_cy, _sb_cz - 7).set("minecraft:stripped_dark_oak_log");
    _sb_overworld.getBlock(_sb_cx + 4, _sb_cy + 1, _sb_cz - 7).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 4, _sb_cy + 2, _sb_cz - 7).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 7, _sb_cy, _sb_cz - 7).set("minecraft:stripped_dark_oak_log");
    _sb_overworld.getBlock(_sb_cx + 7, _sb_cy + 1, _sb_cz - 7).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 7, _sb_cy + 2, _sb_cz - 7).set("minecraft:oak_fence");
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 5) + " " + _sb_cy + " " + (_sb_cz - 8) + ' tacz:gun_smith_table[facing=south,part=foot]{BlockId:"tacz:gun_smith_table"} replace');
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 6) + " " + _sb_cy + " " + (_sb_cz - 8) + ' tacz:gun_smith_table[facing=south,part=head]{BlockId:"tacz:gun_smith_table"} replace');
    _sb_overworld.getBlock(_sb_cx + 5, _sb_cy + 2, _sb_cz - 7).set("minecraft:dark_oak_planks");
    _sb_placeWallSign(_sb_srv, _sb_overworld, _sb_cx + 5, _sb_cy + 2, _sb_cz - 6, "south", ["§e[TaCZ 槍匠亭]", "§f改裝 / 製作槍械", "", ""]);
    _sb_p.putBoolean("sb_gunsmith_unlocked", true);
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.place master @a " + (_sb_cx + 5) + " " + _sb_cy + " " + (_sb_cz - 8) + " 1.0 1.1");
    _sb_srv.tell("§e§l[設施解鎖] §f" + _sb_pname + " 已解鎖並於東北槍匠亭架設「TaCZ 槍匠工作台」(" + (_sb_cx + 5) + ", " + (_sb_cz - 8) + ")！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "heavy_arms") {
    if (_sb_p.getInt("sb_wall_lv") < 3) {
      _sb_pl.tell("§c[階級不足] §f解鎖「重裝軍火官」需先將基地擴建至 §eLv3 (39×39 外城)§f！");
      return false;
    }
    if (_sb_p.getBoolean("sb_heavy_arms_unlocked")) {
      _sb_pl.tell("§e[新軍需官] §f重裝軍火官已經進駐東北軍火區 (" + (_sb_cx + 15) + ", " + (_sb_cz - 16) + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_heavy_arms_unlocked", true);
    _sb_buildBooth(_sb_srv, _sb_overworld, _sb_cx + 15, _sb_cy, _sb_cz - 16, "west", "minecraft:stone_brick_slab", ["§c[重裝軍火官]", "§fRPG / 重機槍 / 配件", "§6高階砲塔 / 彈藥", "§7右鍵開啟軍火庫"]);
    _sb_ensureHeavyArms(_sb_srv, _sb_overworld, _sb_p);
    // Heavy Arms Workbench Annex (+14..+16, -12..-9)
    _sb_clearVolumeAir(_sb_overworld, _sb_cx + 14, _sb_cx + 16, _sb_cz - 12, _sb_cz - 9, _sb_cy, _sb_cy + 4);
    for (let _ax = 14; _ax <= 16; _ax++) {
      for (let _az = -12; _az <= -9; _az++) {
        _sb_overworld.getBlock(_sb_cx + _ax, _sb_cy - 1, _sb_cz + _az).set((_ax === 16 || _az === -12 || _az === -9) ? "minecraft:deepslate_bricks" : "minecraft:polished_andesite");
        _sb_overworld.getBlock(_sb_cx + _ax, _sb_cy + 3, _sb_cz + _az).set((_ax === 15 && _az === -10) ? "minecraft:sea_lantern" : "minecraft:dark_oak_slab");
      }
    }
    _sb_overworld.getBlock(_sb_cx + 16, _sb_cy, _sb_cz - 12).set("minecraft:stripped_dark_oak_log");
    _sb_overworld.getBlock(_sb_cx + 16, _sb_cy + 1, _sb_cz - 12).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 16, _sb_cy + 2, _sb_cz - 12).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 16, _sb_cy, _sb_cz - 9).set("minecraft:stripped_dark_oak_log");
    _sb_overworld.getBlock(_sb_cx + 16, _sb_cy + 1, _sb_cz - 9).set("minecraft:oak_fence");
    _sb_overworld.getBlock(_sb_cx + 16, _sb_cy + 2, _sb_cz - 9).set("minecraft:oak_fence");
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 15) + " " + _sb_cy + " " + (_sb_cz - 11) + ' tacz:workbench_c[facing=west,half=lower]{BlockId:"tacz:attachment_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 15) + " " + (_sb_cy + 1) + " " + (_sb_cz - 11) + ' tacz:workbench_c[facing=west,half=upper]{BlockId:"tacz:attachment_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 15) + " " + _sb_cy + " " + (_sb_cz - 10) + ' tacz:workbench_a[facing=west]{BlockId:"tacz:ammo_workbench"} replace');
    _sb_srv.runCommandSilent("playsound minecraft:entity.player.levelup master @a " + (_sb_cx + 15) + " " + _sb_cy + " " + (_sb_cz - 16) + " 1.0 1.0");
    _sb_srv.tell("§c§l[新軍需官進駐] §f" + _sb_pname + " 解鎖了「[重裝軍火官]」(" + (_sb_cx + 15) + ", " + (_sb_cz - 16) + ")！販售 M4A1/M249/RPG-7/戰術配件與高階砲塔，並於南側開放§e「配件台＆彈藥台」§f！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "medic_trader") {
    if (_sb_p.getInt("sb_wall_lv") < 2) {
      _sb_pl.tell("§c[階級不足] §f解鎖「戰地醫護補給官」需先將基地擴建至 §eLv2 (二層司令部)§f！");
      return false;
    }
    if (_sb_p.getBoolean("sb_medic_unlocked")) {
      _sb_pl.tell("§e[新軍需官] §f戰地醫護補給官已經進駐庭院東南醫護區 (" + (_sb_cx + 8) + ", " + (_sb_cz + 8) + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_medic_unlocked", true);
    _sb_buildBooth(_sb_srv, _sb_overworld, _sb_cx + 8, _sb_cy, _sb_cz + 8, "west", "minecraft:stone_brick_slab", ["§a[戰地醫護官]", "§f強化藥水 / 醫療包", "§e不死圖騰 / 背包", "§7右鍵購買補給"]);
    _sb_ensureMedicTrader(_sb_srv, _sb_overworld, _sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.celebrate master @a " + (_sb_cx + 8) + " " + _sb_cy + " " + (_sb_cz + 8) + " 1.0 1.0");
    _sb_srv.tell("§a§l[新軍需官進駐] §f" + _sb_pname + " 解鎖了「[戰地醫護補給官]」(" + (_sb_cx + 8) + ", " + (_sb_cz + 8) + ")！可購買強化藥水、醫療包、金蘋果、不死圖騰、精巧背包與彈藥箱！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "engineer") {
    if (_sb_p.getInt("sb_wall_lv") < 2) {
      _sb_pl.tell("§c[階級不足] §f解鎖「基地工程師」需先將基地擴建至 §eLv2 (二層司令部)§f！");
      return false;
    }
    if (_sb_p.getBoolean("sb_engineer_unlocked")) {
      _sb_pl.tell("§e[NPC解鎖] §f基地工程師已經進駐庭院東南側攤位 (" + (_sb_cx + 8) + ", " + (_sb_cz + 4) + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_engineer_unlocked", true);
    _sb_buildBooth(_sb_srv, _sb_overworld, _sb_cx + 8, _sb_cy, _sb_cz + 4, "west", "minecraft:stone_brick_slab", ["§a[基地工程師]", "§f深層礦機 / 雷射臂", "§b防爆門 / 藍圖工具", "§7右鍵開啟工程選單"]);
    _sb_ensureEngineer(_sb_srv, _sb_overworld, _sb_p);
    // 2x1 Turret Workbench at (+3..+4, 0, +9) using tacz:workbench_b{BlockId:"tacz_turrets:turret_workbench"}
    _sb_clearVolumeAir(_sb_overworld, _sb_cx + 3, _sb_cx + 4, _sb_cz + 9, _sb_cz + 9, _sb_cy, _sb_cy + 2);
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 3) + " " + _sb_cy + " " + (_sb_cz + 9) + ' tacz:workbench_b[facing=north,part=foot]{BlockId:"tacz_turrets:turret_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 4) + " " + _sb_cy + " " + (_sb_cz + 9) + ' tacz:workbench_b[facing=north,part=head]{BlockId:"tacz_turrets:turret_workbench"} replace');
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.celebrate master @a " + (_sb_cx + 8) + " " + _sb_cy + " " + (_sb_cz + 4) + " 1.0 1.0");
    _sb_srv.tell("§a§l[NPC 解鎖] §f" + _sb_pname + " 召喚了「[基地工程師]」(" + (_sb_cx + 8) + ", " + (_sb_cz + 4) + ")，並於 (" + (_sb_cx + 3) + ", " + (_sb_cz + 9) + ") 架設 2×1 §e「砲塔工作台」§f！販售深層鑽礦機、終界雷射臂、目標設計器與 Pipez 管線！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "tech_trader") {
    if (_sb_p.getBoolean("sb_tech_trader_unlocked")) {
      _sb_pl.tell("§e[NPC解鎖] §f科技物資商已經進駐東北攤位 (" + (_sb_cx + 8) + ", " + (_sb_cz - 4) + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_tech_trader_unlocked", true);
    _sb_buildBooth(_sb_srv, _sb_overworld, _sb_cx + 8, _sb_cy, _sb_cz - 4, "south", "minecraft:stone_brick_slab", ["§d[科技物資商]", "§f金屬礦石 / 電路", "§bAE2 / Flux元件", "§7右鍵購買科技料"]);
    _sb_ensureTechTrader(_sb_srv, _sb_overworld, _sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.celebrate master @a " + (_sb_cx + 8) + " " + _sb_cy + " " + (_sb_cz - 4) + " 1.0 1.0");
    _sb_srv.tell("§d§l[NPC 解鎖] §f" + _sb_pname + " 召喚了「[科技物資商] 戰略科技原料商」(" + (_sb_cx + 8) + ", " + (_sb_cz - 4) + ")！可購買鎳／鉑／生體鋼／電路／矽／AE2 元件！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  }

  if (_sb_kind === "vehicle") {
    if (_sb_p.getInt("sb_wall_lv") < 4) {
      _sb_pl.tell("§c[階級不足] §f解鎖「軍武載具官＆停機坪」需先將基地擴建至 §eLv4 (69×69 要塞)§f！");
      return false;
    }
    if (_sb_p.getBoolean("sb_vehicle_unlocked")) {
      _sb_pl.tell("§e[載具解鎖] §f13×13 停機坪與「軍武載具官」已部署於東南整備區 (" + (_sb_cx + 5) + ", " + (_sb_cz + 22) + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_vehicle_unlocked", true);
    _sb_buildBooth(_sb_srv, _sb_overworld, _sb_cx + 5, _sb_cy, _sb_cz + 22, "west", "minecraft:stone_brick_slab", ["§6[軍武載具官]", "§f裝甲坦克 / 直升機", "§e戰機 / 無人機 / 重砲", "§7右鍵開啟載具庫"]);
    _sb_buildHelipad13x13(_sb_overworld, _sb_cx, _sb_cy, _sb_cz);
    _sb_overworld.getBlock(_sb_cx + 4, _sb_cy, _sb_cz + 25).set("automobility:auto_mechanic_table");
    _sb_overworld.getBlock(_sb_cx + 4, _sb_cy, _sb_cz + 26).set("superbwarfare:charging_station");
    _sb_ensureVehicleDealer(_sb_srv, _sb_overworld, _sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.celebrate master @a " + (_sb_cx + 5) + " " + _sb_cy + " " + (_sb_cz + 22) + " 1.0 1.0");
    _sb_srv.tell("§6§l[載具整備區解鎖] §f" + _sb_pname + " 啟用 13×13 東南停機坪＆「[軍武載具官]」(" + (_sb_cx + 5) + ", " + (_sb_cz + 22) + ")！配備自動造車台與 SBW 充電站，可購買裝甲戰車・武裝直升機・戰機・無人機・重砲！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return true;
  } else if (_sb_kind === "skip_to_night") {
    if (!_sb_p.getBoolean("sb_started")) {
      _sb_cmdStart(_sb_srv, _sb_p);
    } else if (_sb_p.getBoolean("sb_paused")) {
      _sb_applyPrepResume(_sb_srv, _sb_p);
    }
    let _sb_curT = _sb_overworld ? Number(_sb_overworld.dayTime()) : 0;
    let _sb_curDayIdx = Math.floor(_sb_curT / 24000);
    let _sb_curTod = _sb_curT % 24000;
    let _sb_nextDayIdx = _sb_curTod < 12000 ? _sb_curDayIdx : (_sb_curDayIdx + 1);
    let _sb_targetT = _sb_nextDayIdx * 24000 + 13000;
    if (_sb_overworld) {
      _sb_overworld.setDayTime(_sb_targetT);
    }
    let _sb_newDay = Math.floor(_sb_targetT / 24000) + 1;
    let _sb_st = _sb_getDayStageConfig(_sb_newDay);
    _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
    try { _sb_updateThreatBossbar(_sb_srv, _sb_overworld, _sb_p, _sb_enforceStageMobCap(_sb_srv, _sb_overworld, _sb_p)); } catch (_eTb) {}
    _sb_srv.runCommandSilent("playsound minecraft:entity.experience_orb.pickup master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.2");
    _sb_srv.tell("§d§l[測試快進] §f" + _sb_pname + " 將時間推進至 §e第 " + _sb_newDay + " 天 夜晚 (Day " + _sb_newDay + " 13000t)§f — 強度階級 §bS" + _sb_st.id + "「" + _sb_st.name + "」§f（敵怪上限 " + _sb_st.mobCap + "）");
    return true;
  }
  return false;
}

function _sb_ensureGunsmithTable(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_p.getBoolean("sb_gunsmith_unlocked")) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_fx = _sb_cx + 5;
  let _sb_hx = _sb_cx + 6;
  let _sb_tz = _sb_cz - 8;
  try {
    let _sb_fBlk = String(_sb_lvl.getBlock(_sb_fx, _sb_cy, _sb_tz).id);
    let _sb_hBlk = String(_sb_lvl.getBlock(_sb_hx, _sb_cy, _sb_tz).id);
    let _sb_needsFix = (_sb_fBlk !== "tacz:gun_smith_table" || _sb_hBlk !== "tacz:gun_smith_table");
    if (!_sb_needsFix) {
      let _sb_Pos = Java.loadClass("net.minecraft.core.BlockPos");
      let _sb_be = _sb_lvl.getBlockEntity(new _sb_Pos(_sb_fx, _sb_cy, _sb_tz));
      if (!_sb_be || typeof _sb_be.getId !== "function" || _sb_be.getId() == null) {
        _sb_needsFix = true;
      }
    }
    if (_sb_needsFix) {
      _sb_lvl.getBlock(_sb_fx, _sb_cy, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_hx, _sb_cy, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_fx, _sb_cy + 1, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_hx, _sb_cy + 1, _sb_tz).set("minecraft:air");
      _sb_srv.runCommandSilent("setblock " + _sb_fx + " " + _sb_cy + " " + _sb_tz + ' tacz:gun_smith_table[facing=south,part=foot]{BlockId:"tacz:gun_smith_table"} replace');
      _sb_srv.runCommandSilent("setblock " + _sb_hx + " " + _sb_cy + " " + _sb_tz + ' tacz:gun_smith_table[facing=south,part=head]{BlockId:"tacz:gun_smith_table"} replace');
    }
  } catch (_eGst) {}
}

function _sb_ensureTurretWorkbench(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_p.getBoolean("sb_engineer_unlocked")) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_fx = _sb_cx + 3;
  let _sb_hx = _sb_cx + 4;
  let _sb_tz = _sb_cz + 9;
  try {
    let _sb_fBlk = String(_sb_lvl.getBlock(_sb_fx, _sb_cy, _sb_tz).id);
    let _sb_hBlk = String(_sb_lvl.getBlock(_sb_hx, _sb_cy, _sb_tz).id);
    let _sb_needsFix = (_sb_fBlk !== "tacz:workbench_b" || _sb_hBlk !== "tacz:workbench_b");
    if (!_sb_needsFix) {
      let _sb_Pos = Java.loadClass("net.minecraft.core.BlockPos");
      let _sb_be = _sb_lvl.getBlockEntity(new _sb_Pos(_sb_fx, _sb_cy, _sb_tz));
      if (!_sb_be || typeof _sb_be.getId !== "function" || _sb_be.getId() == null) {
        _sb_needsFix = true;
      }
    }
    if (_sb_needsFix) {
      _sb_lvl.getBlock(_sb_fx, _sb_cy, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_hx, _sb_cy, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_fx, _sb_cy + 1, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_hx, _sb_cy + 1, _sb_tz).set("minecraft:air");
      _sb_srv.runCommandSilent("setblock " + _sb_fx + " " + _sb_cy + " " + _sb_tz + ' tacz:workbench_b[facing=north,part=foot]{BlockId:"tacz_turrets:turret_workbench"} replace');
      _sb_srv.runCommandSilent("setblock " + _sb_hx + " " + _sb_cy + " " + _sb_tz + ' tacz:workbench_b[facing=north,part=head]{BlockId:"tacz_turrets:turret_workbench"} replace');
    }
  } catch (_eTwb) {}
}

function _sb_handleUpgradeItem(_sb_ev) {
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv || !_sb_ev.item || !_sb_ev.player) return false;
    let _sb_DC = Java.loadClass("net.minecraft.core.component.DataComponents");
    let _sb_CD = Java.loadClass("net.minecraft.world.item.component.CustomData");
    let _sb_cdata = _sb_ev.item.getOrDefault(_sb_DC.CUSTOM_DATA, _sb_CD.EMPTY);
    if (!_sb_cdata) return false;
    let _sb_tag = _sb_cdata.copyTag();
    if (_sb_tag && _sb_tag.contains("sb_upgrade")) {
      let _sb_curT = Number(_sb_srv.tickCount);
      let _sb_lastU = _sb_ev.player.persistentData.getInt("sb_last_upgrade_tick");
      if (_sb_lastU > 0 && (_sb_curT - _sb_lastU) < 5) {
        _sb_ev.cancel();
        return true;
      }
      _sb_ev.player.persistentData.putInt("sb_last_upgrade_tick", _sb_curT);

      let _sb_kind = String(_sb_tag.getString("sb_upgrade"));
      let _sb_p = _sb_srv.persistentData;
      _sb_ensureDefaults(_sb_p);
      let _sb_ok = _sb_executeUpgrade(_sb_srv, _sb_ev.level || _sb_srv.overworld(), _sb_p, _sb_ev.player, _sb_kind);
      if (_sb_ok) {
        _sb_ev.item.shrink(1);
      }
      _sb_ev.cancel();
      return true;
    }
  } catch (_sb_upErr) {
    console.warn("[StarfallBastion] Upgrade item error: " + _sb_upErr);
  }
  return false;
}

function _sb_tickAutoApplyUpgrades(_sb_srv, _sb_overworld, _sb_p) {
  let _sb_players = _sb_srv.players;
  if (!_sb_players || _sb_players.size() === 0) return;
  let _sb_DC = Java.loadClass("net.minecraft.core.component.DataComponents");
  let _sb_CD = Java.loadClass("net.minecraft.world.item.component.CustomData");

  let _sb_tryConsumeUpgradeStack = function (_pl, _st) {
    if (!_st || _st.isEmpty()) return false;
    let _cdata = _st.getOrDefault(_sb_DC.CUSTOM_DATA, _sb_CD.EMPTY);
    if (!_cdata) return false;
    let _tag = _cdata.copyTag();
    if (!_tag || !_tag.contains("sb_upgrade")) return false;
    let _kind = String(_tag.getString("sb_upgrade"));
    let _refundGold = _tag.contains("sb_refund_gold") ? Number(_tag.getInt("sb_refund_gold")) : 0;
    let _refund = _tag.contains("sb_refund_iron") ? Number(_tag.getInt("sb_refund_iron")) : 0;
    let _refundCopper = _tag.contains("sb_refund_copper") ? Number(_tag.getInt("sb_refund_copper")) : 0;
    let _refundMat = _tag.contains("sb_refund_mat") ? String(_tag.getString("sb_refund_mat")) : "";
    let _refundMatCnt = _tag.contains("sb_refund_mat_cnt") ? Number(_tag.getInt("sb_refund_mat_cnt")) : 0;
    let _refundMatLabel = _tag.contains("sb_refund_mat_label") ? String(_tag.getString("sb_refund_mat_label")) : "";
    let _ok = _sb_executeUpgrade(_sb_srv, _sb_overworld, _sb_p, _pl, _kind);
    _st.shrink(1);
    if (!_ok) {
      let _refundParts = [];
      if (_refundGold > 0) {
        _pl.give(_refundGold + "x lightmanscurrency:coin_gold");
        _refundParts.push("§6" + _refundGold + " 枚金幣");
      }
      if (_refund > 0) {
        _pl.give(_refund + "x lightmanscurrency:coin_iron");
        _refundParts.push("§b" + _refund + " 枚鐵幣");
      }
      if (_refundCopper > 0) {
        _pl.give(_refundCopper + "x lightmanscurrency:coin_copper");
        _refundParts.push("§6" + _refundCopper + " 枚銅幣");
      }
      if (_refundMat && _refundMatCnt > 0) {
        _pl.give(_refundMatCnt + "x " + _refundMat);
        _refundParts.push("§d" + (_refundMatLabel || (_refundMat + "×" + _refundMatCnt)));
      }
      if (_refundParts.length > 0) {
        let _reasonMsg = (_kind === "repair_gates") ? "目前基地無需修補" : "該項目已解鎖、階級不足或已達上限";
        _pl.tell("§e[升級退還] §f" + _reasonMsg + "，已自動退還 " + _refundParts.join(" §f+ ") + "§f！");
      }
    }
    try {
      _pl.inventory.setChanged();
      if (_pl.containerMenu) _pl.containerMenu.broadcastChanges();
    } catch (_eSync) {}
    return true;
  };

  for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
    let _pl = _sb_players.get(_pi);
    if (!_pl) continue;
    try {
      if (_pl.containerMenu) {
        let _carried = _pl.containerMenu.getCarried();
        if (_sb_tryConsumeUpgradeStack(_pl, _carried)) continue;
      }
      for (let _s = 0; _s < 36; _s++) {
        let _st = _pl.inventory.getItem(_s);
        if (_sb_tryConsumeUpgradeStack(_pl, _st)) break;
      }
    } catch (_eUp) {
      console.warn("[StarfallBastion] Auto-upgrade scan error: " + _eUp);
    }
  }
}

function _sb_checkPerimeterWallBreach(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz, _sb_tick) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return;
  let _sb_r = _sb_getWallRadius(_sb_wlv);
  let _sb_sides = [
    { key: "sb_last_wall_alert_n", zh: "北側", fixed: "z", fval: -_sb_r },
    { key: "sb_last_wall_alert_s", zh: "南側", fixed: "z", fval: _sb_r },
    { key: "sb_last_wall_alert_w", zh: "西側", fixed: "x", fval: -_sb_r },
    { key: "sb_last_wall_alert_e", zh: "東側", fixed: "x", fval: _sb_r }
  ];
  for (let _si = 0; _si < _sb_sides.length; _si++) {
    let _sd = _sb_sides[_si];
    let _lastA = _sb_p.getInt(_sd.key);
    if (_lastA > 0 && (_sb_tick - _lastA) < 200) continue;
    for (let _off = -(_sb_r - 1); _off <= (_sb_r - 1); _off++) {
      if (Math.abs(_off) <= 1) continue;
      if (_sb_wlv >= 4 && _sd.key === "sb_last_wall_alert_s" && _off >= 12 && _off <= 16) continue;
      let _wx = _sb_cx + (_sd.fixed === "x" ? _sd.fval : _off);
      let _wz = _sb_cz + (_sd.fixed === "z" ? _sd.fval : _off);
      let _bid = String(_sb_lvl.getBlock(_wx, _sb_cy + 1, _wz).id);
      if (_bid === "minecraft:air" || _bid === "minecraft:cave_air") {
        _sb_p.putInt(_sd.key, _sb_tick);
        _sb_srv.tell("§4§l[" + _sd.zh + "城牆遭破壞！] §f" + _sd.zh + "防禦牆 §e(" + _wx + ", " + _wz + ") §f出現缺口，請盡速回防修補！");
        _sb_srv.runCommandSilent("playsound minecraft:block.note_block.pling hostile @a " + _wx + " " + (_sb_cy + 1) + " " + _wz + " 1.0 0.7");
        break;
      }
    }
  }
}

ItemEvents.rightClicked("minecraft:nether_star", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:deepslate_bricks", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:anvil", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:emerald", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:smithing_table", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:blast_furnace", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:golden_apple", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:iron_chestplate", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:diamond_chestplate", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:netherite_chestplate", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:clock", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:minecart", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:iron_door", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:bricks", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:lodestone", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:shield", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:crossbow", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:bow", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:stone_sword", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:iron_sword", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:diamond_sword", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:netherite_sword", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:redstone_block", _sb_handleUpgradeItem);
ItemEvents.rightClicked("minecraft:echo_shard", _sb_ev => {
  try {
    if (!_sb_ev.item || !_sb_ev.player) return;
    let _DC = Java.loadClass("net.minecraft.core.component.DataComponents");
    let _CD = Java.loadClass("net.minecraft.world.item.component.CustomData");
    let _cd = _sb_ev.item.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
    if (_cd && _cd.copyTag().getBoolean("sb_communicator")) {
      _sb_ev.player.tell("§b[戰術通信機] §f請於客戶端手持通信機「§e按住 R 鍵或長按右鍵§f」打開 8 向戰術輪盤！（或輸入 §a/bastion radial <airstrike|supply|reinforce|miner|ops>§f）");
    }
  } catch (_eEco) {}
});

let _SB_BED_COLORS = ["white","orange","magenta","light_blue","yellow","lime","pink","gray","light_gray","cyan","purple","blue","brown","green","red","black"];
for (let _bci = 0; _bci < _SB_BED_COLORS.length; _bci++) {
  BlockEvents.rightClicked("minecraft:" + _SB_BED_COLORS[_bci] + "_bed", _sb_ev => {
    let _cancelBed = false;
    try {
      let _srv = _sb_ev.server;
      let _pl = _sb_ev.player;
      let _blk = _sb_ev.block;
      if (_srv && _pl && _blk) {
        _cancelBed = true;
        _srv.runCommandSilent("spawnpoint " + String(_pl.scoreboardName) + " " + _blk.x + " " + _blk.y + " " + _blk.z);
        try {
          let _Stats = Java.loadClass("net.minecraft.stats.Stats");
          if (typeof _pl.resetStat === "function") {
            _pl.resetStat(_Stats.CUSTOM.get(_Stats.TIME_SINCE_REST));
          }
        } catch (_eSt) {}
        _pl.tell("§e[重生點已設定] §f星殞堡壘禁止睡床跳過夜晚！已設為重生點並消除夜魅疲勞。");
      }
    } catch (_eBed) {}
    if (_cancelBed) {
      _sb_ev.cancel();
    }
  });
}

ServerEvents.tick(_sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_tick = _sb_srv.tickCount;
    let _sb_p = _sb_srv.persistentData;
    let _sb_overworld = _sb_srv.overworld();
    if (!_sb_overworld) return;

    if (_sb_tick === 1) {
      _sb_ensureDefaults(_sb_p);
      if (_sb_p.getBoolean("sb_paused")) {
        _sb_applyPrepPause(_sb_srv, _sb_overworld, _sb_p, _sb_p.getInt("sb_frozen_daytime"));
      }
      _sb_srv.runCommandSilent("gamerule keepInventory true");
      _sb_srv.runCommandSilent("gamerule mobGriefing false");
      _sb_srv.runCommandSilent("gamerule playersSleepingPercentage 101");
    }

    if (!_sb_p.getBoolean("sb_core_built") && _sb_tick >= 2) {
      let _sb_spawnPos = _sb_findPlainsSpawn(_sb_overworld);
      let _sb_cx = _sb_spawnPos.x;
      let _sb_cz = _sb_spawnPos.z;
      let _sb_cy = _sb_spawnPos.y;
      _sb_p.putInt("sb_core_x", _sb_cx);
      _sb_p.putInt("sb_core_z", _sb_cz);
      _sb_p.putInt("sb_core_y", _sb_cy);
      let _wfCfg0 = _sb_getWarfrontConfig(_sb_p.getString("sb_difficulty"));
      _sb_p.putInt("sb_citadel_x", _sb_cx + _wfCfg0.citadelDist);
      _sb_p.putInt("sb_citadel_z", _sb_cz + _wfCfg0.citadelDist);
      _sb_buildCoreMonument(_sb_overworld, _sb_cx, _sb_cy, _sb_cz);
      _sb_srv.runCommandSilent("setworldspawn " + _sb_cx + " " + _sb_cy + " " + _sb_cz);
      _sb_srv.runCommandSilent("forceload add " + (_sb_cx - 32) + " " + (_sb_cz - 32) + " " + (_sb_cx + 32) + " " + (_sb_cz + 32));
      _sb_p.putBoolean("sb_core_built", true);
      if (_sb_srv.players) {
        for (let _pi0 = 0; _pi0 < _sb_srv.players.size(); _pi0++) {
          let _pl0 = _sb_srv.players.get(_pi0);
          if (_pl0) _pl0.teleportTo(_sb_cx + 0.5, _sb_cy + 1.0, _sb_cz + 3.0);
        }
      }
    }

    if ((!_sb_p.getBoolean("sb_citadel_built") || _sb_p.getInt("sb_citadel_version") < 2) && _sb_tick >= 6) {
      _sb_ensureCitadel(_sb_srv, _sb_overworld, _sb_p);
    }

    if (_sb_p.getBoolean("sb_core_built") && !_sb_p.getBoolean("sb_outpost_markers_built") && _sb_tick >= 10) {
      _sb_buildBaseMarkersAndStarterOres(_sb_overworld, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_z"), _sb_p);
      _sb_p.putBoolean("sb_outpost_markers_built", true);
    }

    if (_sb_p.getBoolean("sb_core_built") && !_sb_p.getBoolean("sb_starter_fortress_built") && _sb_tick >= 10) {
      let _sb_fcx = _sb_p.getInt("sb_core_x");
      let _sb_fcy = _sb_p.getInt("sb_core_y");
      let _sb_fcz = _sb_p.getInt("sb_core_z");
      _sb_buildStarterCampT0(_sb_srv, _sb_overworld, _sb_p, _sb_fcx, _sb_fcy, _sb_fcz);
      _sb_clearPlayerBlockMarksInBox(_sb_p, _sb_fcx - 24, _sb_fcy - 8, _sb_fcz - 24, _sb_fcx + 24, _sb_fcy + 32, _sb_fcz + 24);
      _sb_p.putBoolean("sb_starter_fortress_built", true);
      _sb_p.putBoolean("sb_fortress_ladders_built", true);
      let _sb_fPlayers = _sb_srv.players;
      for (let _sb_fi = 0; _sb_fi < _sb_fPlayers.size(); _sb_fi++) {
        let _sb_fpl = _sb_fPlayers.get(_sb_fi);
        if (Math.abs(Number(_sb_fpl.x) - _sb_fcx) <= 24 && Math.abs(Number(_sb_fpl.z) - _sb_fcz) <= 24) {
          _sb_fpl.teleportTo(_sb_fcx + 0.5, _sb_fcy + 1.0, _sb_fcz + 3.0);
        }
      }
      _sb_srv.tell("§b[星殞堡壘 T0 露天營地] §f已建成 45×45 無圍牆初期營地、基地團隊金庫與基礎工作站（請至核心西側「堡壘司令官」優先建設 Lv1 基地圍牆與城門）！");
    }

    if (_sb_p.getBoolean("sb_starter_fortress_built") && !_sb_p.getBoolean("sb_vault_built") && _sb_tick >= 18) {
      _sb_buildBaseVault(_sb_srv, _sb_overworld, _sb_p, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
      if (_sb_p.getInt("sb_wall_lv") >= 1) {
        _sb_syncAllGateHolograms(_sb_srv, _sb_overworld, _sb_p);
      }
    }

    if (_sb_p.getBoolean("sb_starter_fortress_built") && _sb_p.getInt("sb_wall_lv") >= 1 && !_sb_p.getBoolean("sb_fortress_ladders_built") && _sb_tick >= 12) {
      _sb_buildFortressLadders(_sb_overworld, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
      _sb_p.putBoolean("sb_fortress_ladders_built", true);
      _sb_srv.tell("§b[星殞堡壘] §f已於 4 座角落瞭望塔補設攀爬梯子！（初始電網 Lv0：可至核心司令官購買 Lv1 應急發電站）");
    }

    if (_sb_p.getBoolean("sb_starter_fortress_built") && !_sb_p.getBoolean("sb_quartermaster_stall_built") && _sb_tick >= 14) {
      _sb_buildQuartermasterStall(_sb_srv, _sb_overworld, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
      _sb_ensureQuartermaster(_sb_srv, _sb_overworld, _sb_p);
      _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p);
      _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
      _sb_p.putBoolean("sb_quartermaster_stall_built", true);
      _sb_p.putBoolean("sb_core_terminal_built", true);
      _sb_srv.tell("§6[基地軍需官＆核心終端] §f核心西側「升級終端」、北側「戰術補給官」與村民衛隊已就位（西南角宿舍設有 4 張床可設重生點避夜魅）！");
    }

    if (_sb_p.getBoolean("sb_quartermaster_stall_built") && !_sb_p.getBoolean("sb_wf_v3_built") && _sb_tick >= 16) {
      let _wfCx0 = _sb_p.getInt("sb_core_x");
      let _wfCz0 = _sb_p.getInt("sb_core_z");
      let _wfOps0 = _sb_buildWarfrontOutpostList(_sb_p);
      for (let _ri0 = 0; _ri0 < _wfOps0.length + 4; _ri0++) {
        _sb_p.putBoolean("sb_wf_built_" + _ri0, false);
        _sb_p.remove("sb_wf_owner_" + _ri0);
        _sb_p.remove("sb_wf_y_" + _ri0);
        _sb_p.putInt("sb_wf_cap_fp_" + _ri0, 0);
        _sb_p.putInt("sb_wf_cap_stage_" + _ri0, 0);
      }
      _wfOps0 = _sb_buildWarfrontOutpostList(_sb_p);
      let _builtInit = 0;
      for (let _wi0 = 0; _wi0 < _wfOps0.length; _wi0++) {
        let _wop0 = _wfOps0[_wi0];
        if (Math.hypot(_wop0.x - _wfCx0, _wop0.z - _wfCz0) <= 265.0) {
          _sb_materializeWarfrontOutpost(_sb_srv, _sb_overworld, _sb_p, _wop0);
          _builtInit++;
        }
      }
      _sb_p.putBoolean("sb_wf_initial_built", true);
      _sb_p.putBoolean("sb_wf_v3_built", true);
      _sb_srv.runCommandSilent("forceload add " + (_wfCx0 + 20) + " " + (_wfCz0 + 20) + " " + (_wfCx0 + 124) + " " + (_wfCz0 + 124));
      if (_builtInit > 0) {
        _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
      }
      _sb_srv.tell("§6§l[全域多戰線開啟] §f中路＋東翼＋南翼＋北／西側共 §e" + _wfOps0.length + " §f座擴建據點已連線！進入敵方據點 §b18m 內 §f駐守即可觸發佔領條與等級反擊！");
    }

    _sb_checkGrabSelfRescue(_sb_srv, _sb_overworld, _sb_tick);

    if (_sb_tick % 5 === 0) {
      _sb_tickSupplyCrates(_sb_srv, _sb_overworld, _sb_tick);
      _sb_tickAutoApplyUpgrades(_sb_srv, _sb_overworld, _sb_p);
      _sb_tickAutoMilitaryGates(_sb_srv, _sb_overworld, _sb_p);
      _sb_tickCoinMagnet(_sb_srv, _sb_overworld);
      try { _sb_citadelDefenseTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eCitDef) {}
    }

    if (_sb_tick % 200 === 0 && _sb_p.getBoolean("sb_quartermaster_stall_built")) {
      _sb_ensureQuartermaster(_sb_srv, _sb_overworld, _sb_p);
      _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p);
      if (_sb_p.getBoolean("sb_engineer_unlocked")) {
        _sb_ensureEngineer(_sb_srv, _sb_overworld, _sb_p);
      }
      if (_sb_p.getBoolean("sb_tech_trader_unlocked")) {
        _sb_ensureTechTrader(_sb_srv, _sb_overworld, _sb_p);
      }
      if (_sb_p.getBoolean("sb_heavy_arms_unlocked")) {
        _sb_ensureHeavyArms(_sb_srv, _sb_overworld, _sb_p);
      }
      if (_sb_p.getBoolean("sb_medic_unlocked")) {
        _sb_ensureMedicTrader(_sb_srv, _sb_overworld, _sb_p);
      }
      if (_sb_p.getInt("sb_armorer_lv") >= 1) {
        _sb_ensureArmorer(_sb_srv, _sb_overworld, _sb_p);
      }
      if (_sb_p.getBoolean("sb_vehicle_unlocked")) {
        _sb_ensureVehicleDealer(_sb_srv, _sb_overworld, _sb_p);
      }
      _sb_ensureGunsmithTable(_sb_srv, _sb_overworld, _sb_p);
      _sb_ensureTurretWorkbench(_sb_srv, _sb_overworld, _sb_p);
      var _sb_rfBoxCls = Java.loadClass("net.minecraft.world.phys.AABB");
      var _sb_rfCx = _sb_p.getInt("sb_core_x");
      var _sb_rfCy = _sb_p.getInt("sb_core_y");
      var _sb_rfCz = _sb_p.getInt("sb_core_z");
      var _sb_recruitFeedList = _sb_overworld.getEntitiesWithin(new _sb_rfBoxCls(_sb_rfCx - 96, _sb_rfCy - 32, _sb_rfCz - 96, _sb_rfCx + 96, _sb_rfCy + 48, _sb_rfCz + 96));
      for (var _rfi = 0; _rfi < _sb_recruitFeedList.size(); _rfi++) {
        var _rfEnt = _sb_recruitFeedList.get(_rfi);
        if (_rfEnt && _rfEnt.isAlive() && (_rfEnt.getTags().contains("sb_base_guard") || _rfEnt.getTags().contains("sb_hired_guard"))) {
          if (typeof _rfEnt.setHunger === "function") {
            _rfEnt.setHunger(100.0);
          }
        }
      }
    }

    if (_sb_tick % 600 === 0 && _sb_p.getBoolean("sb_citadel_built")) {
      _sb_syncCitadelWaypoint(_sb_srv, _sb_p, null);
    }

    // 1-second timer for nuke countdown, night countdown HUD, Core & Threat & Special Infected BossBars, and prep lock
    if (_sb_tick % 20 === 0) {
      _sb_updateEmptyServerPause(_sb_srv, _sb_overworld, _sb_p);
      _sb_updateCoreBossbar(_sb_srv, _sb_p);
      try { _sb_updateThreatBossbar(_sb_srv, _sb_overworld, _sb_p, _sb_enforceStageMobCap(_sb_srv, _sb_overworld, _sb_p)); } catch (_sb_tbErr) {}
      try { _sb_updateEliteBossbars(_sb_srv, _sb_overworld); } catch (_sb_ebErr) {}
      try { _sb_updateCitadelBossbar(_sb_srv, _sb_overworld, _sb_p); } catch (_sb_cbbErr) {}
      try { _sb_tickWildernessDrops(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_sb_wdErr) {}
      if (_sb_p.getBoolean("sb_core_built")) {
        try { _sb_tickMiningRigs(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_sb_rigErr) { console.warn("[StarfallBastion] Mining rig tick error: " + _sb_rigErr); }
        try { _sb_updateBaseVaultDisplay(_sb_srv, _sb_overworld, _sb_p, false); } catch (_sb_vErr) {}
      }
      let _sb_paused20 = _sb_p.getBoolean("sb_paused");
      let _sb_emptyPaused20 = _sb_p.getBoolean("sb_empty_paused");
      if (!_sb_paused20 && !_sb_emptyPaused20 && (Number(_sb_overworld.dayTime()) % 24000) >= 12000) {
        _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
      }
      let _sb_players20 = _sb_srv.players;
      for (let _sb_j = 0; _sb_j < _sb_players20.size(); _sb_j++) {
        let _sb_p20 = _sb_players20.get(_sb_j);
        _sb_syncPlayerPrepMode(_sb_srv, _sb_p20, _sb_paused20);
        try {
          let _effs20 = _sb_p20.getActiveEffects();
          if (_effs20) {
            let _it20 = _effs20.iterator();
            while (_it20.hasNext()) {
              let _ef20 = _it20.next();
              let _efName = _ef20 ? String(typeof _ef20.getDescriptionId === "function" ? _ef20.getDescriptionId() : _ef20).toLowerCase() : "";
              if (_efName.indexOf("infected") !== -1) {
                _sb_srv.runCommandSilent("effect clear " + String(_sb_p20.scoreboardName) + " hordes:infected");
                break;
              }
            }
          }
        } catch (_eInf) {}
      }
      if (_sb_paused20) {
        let _sb_ft = _sb_p.getInt("sb_frozen_daytime");
        if (Number(_sb_overworld.dayTime()) !== _sb_ft) {
          _sb_overworld.setDayTime(_sb_ft);
        }
        _sb_purgePrepMobs(_sb_overworld, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_z"));
      }
    }
    if (_sb_tick % 2400 === 0 && _sb_tick > 0 && !_sb_p.getBoolean("sb_paused") && !_sb_p.getBoolean("sb_empty_paused")) {
      _sb_srv.tell(_sb_formatMarqueeLine(_sb_overworld, _sb_p));
    }
    if (_sb_tick % 100 === 0 && (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused"))) {
      _sb_srv.runCommandSilent("function #pause_day_cycle:pause");
      _sb_srv.runCommandSilent("gamerule doDaylightCycle false");
      _sb_srv.runCommandSilent("gamerule doMobSpawning false");
    }
    if (_sb_tick % 20 === 0 && _sb_p.getBoolean("sb_nuke_active") && !_sb_p.getBoolean("sb_paused") && !_sb_p.getBoolean("sb_empty_paused")) {
      let _sb_sec = _sb_p.getInt("sb_nuke_countdown_sec");
      if (_sb_sec > 0) {
        _sb_sec = _sb_sec - 1;
        _sb_p.putInt("sb_nuke_countdown_sec", _sb_sec);
        if (_sb_sec === 60 || _sb_sec === 30 || _sb_sec === 10 || (_sb_sec <= 5 && _sb_sec > 0)) {
          _sb_srv.tell("§c[核打擊倒數] §f" + _sb_sec + " 秒後引爆敵方異變主堡...");
        }
      }
      if (_sb_sec <= 0) {
        _sb_detonateCitadel(_sb_srv, _sb_overworld, _sb_p);
      }
    }

    if (_sb_tick % 40 !== 0) return;

    try { _sb_tickWorldFeatures(_sb_srv, _sb_overworld, _sb_p); } catch (_sb_wfErr) {}

    // Real Ballistix missile / explosion Citadel Core integrity check
    if (_sb_p.getBoolean("sb_citadel_alive") && _sb_p.getBoolean("sb_citadel_built") && !_sb_p.getBoolean("sb_victory")) {
      let _sb_crx = _sb_p.getInt("sb_citadel_x");
      let _sb_cry = _sb_p.getInt("sb_citadel_y");
      let _sb_crz = _sb_p.getInt("sb_citadel_z");
      let _sb_cblk = String(_sb_overworld.getBlock(_sb_crx, _sb_cry, _sb_crz).id);
      if (_sb_cblk !== "minecraft:beacon") {
        _sb_triggerVictory(_sb_srv, _sb_p, "missile_impact");
      }
    }

    let _sb_paused = _sb_p.getBoolean("sb_paused");
    let _sb_emptyPaused = _sb_p.getBoolean("sb_empty_paused");
    _sb_processUpdateState(_sb_srv, _sb_tick);
    _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
    let _sb_dayTime = Number(_sb_overworld.dayTime());
    let _sb_dayNum = Math.floor(_sb_dayTime / 24000) + 1;
    let _sb_tod = _sb_dayTime % 24000;
    let _sb_cx = _sb_p.getInt("sb_core_x");
    let _sb_cy = _sb_p.getInt("sb_core_y");
    let _sb_cz = _sb_p.getInt("sb_core_z");

    if (_sb_tick % 20 === 0) {
      _sb_ensureAllPlayersAllied(_sb_srv);
      _sb_tickFriendlyGuards(_sb_srv, _sb_overworld, _sb_p, _sb_tick);
    }

    if (_sb_paused) {
      let _sb_players = _sb_srv.players;
      for (let _i = 0; _i < _sb_players.size(); _i++) {
        let _sb_pl = _sb_players.get(_i);
        let _sb_dx = Number(_sb_pl.x) - _sb_cx;
        let _sb_dz = Number(_sb_pl.z) - _sb_cz;
        if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) > (148 * 148)) {
          _sb_pl.teleportTo(_sb_cx + 0.5, _sb_cy + 1.0, _sb_cz + 0.5);
          _sb_pl.tell("§e[星殞堡壘] §f核心暫停備戰中，活動範圍鎖定於基地半徑 148 格內。");
        }
      }
      _sb_srv.runCommandSilent('title @a actionbar {"text":"【備戰・冒險模式】右鍵任務書 | /bastion wall | /bastion start 開戰","color":"aqua"}');
      return;
    }
    if (_sb_emptyPaused) return;

    let _sb_isNight = _sb_tod >= 12000;
    let _sb_isStorm = (String(_sb_p.getString("sb_weather_state") || "calm") !== "calm");
    let _sb_isBloodMoon = (_sb_dayNum % 5 === 0);

    // Clear daytime prep retreat & Continuous underground sweep + Base Threat Glowing Radar
    if (_sb_tick % 200 === 0) {
      _sb_srv.runCommandSilent("gamerule playersSleepingPercentage 101");
    }
    if (_sb_tick % 20 === 0) {
      try { _sb_tickOutpostCapture(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eCapTick) { console.warn("[StarfallBastion] Outpost capture error: " + _eCapTick); }
    }
    if (_sb_tick % 40 === 0) {
      _sb_sweepUndergroundBaseMobs(_sb_overworld, _sb_p, _sb_cx, _sb_cy, _sb_cz);
      try { _sb_tickBasePowerGrid(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_dayNum, _sb_isNight); } catch (_ePwrTick) { console.warn("[StarfallBastion] Power tick error: " + _ePwrTick); }
      try { _sb_tickWarfrontLane(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_tod); } catch (_eWfLane) { console.warn("[StarfallBastion] Warfront lane error: " + _eWfLane); }
    }
    if (_sb_tick % 100 === 0) {
      _sb_savePlayerBlockMap(_sb_p);
    }
    if (!_sb_isNight && !_sb_isStorm) {
      _sb_retreatDaytimeSurfaceMobs(_sb_srv, _sb_overworld, _sb_p);
    }
    _sb_highlightBaseThreats(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum);
    let _sb_curStage = _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p);
    if (_sb_curStage.id > _sb_p.getInt("sb_last_stage_announced")) {
      _sb_p.putInt("sb_last_stage_announced", _sb_curStage.id);
      _sb_srv.tell("§6§l[屍潮階段進化] §fDay " + _sb_dayNum + " 已進入「§e" + _sb_curStage.name + "§f」（基地周邊同場敵軍上限：" + _sb_curStage.mobCap + "）！");
    }

    // Dynamic random night weather roll & active zero-grief storm effects
    if (_sb_tick % 200 === 0) {
      _sb_weatherTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick);
    }
    if (_sb_tick % 10 === 0 && _sb_isStorm) {
      _sb_weatherEffectsTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick);
    }

    // Enemy Citadel AA Interception Net every 40 ticks
    _sb_citadelAATick(_sb_srv, _sb_overworld, _sb_p);

    // Dawn healing (+100 HP), guard garrison replenishment & daytime prep announcement
    if (_sb_tod < 400 && _sb_p.getInt("sb_last_heal_day") !== _sb_dayNum) {
      _sb_p.putInt("sb_last_heal_day", _sb_dayNum);
      let _sb_maxHp = _sb_p.getInt("sb_core_max_hp");
      let _sb_hp = _sb_p.getInt("sb_core_hp");
      if (_sb_hp < _sb_maxHp) {
        _sb_p.putInt("sb_core_hp", Math.min(_sb_maxHp, _sb_hp + 100));
      }
      _sb_srv.tell("§e§l[黎明破曉・白天整備期] §f白晝降臨！地表屍群已全面退散，現在是安全的建設、採礦與升級時間，請為今晚做好準備！");
      let _sb_replenished = _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
      if (_sb_replenished > 0) {
        _sb_srv.tell("§b[基地駐軍補充] §f已補充 §e" + _sb_replenished + " 名基地守衛§f返回防線崗位！");
      }
    }

    // 2-minute pre-dusk wave alert & Day 120 Boss spawn
    if (_sb_tod >= 10800 && _sb_tod < 11000 && _sb_p.getInt("sb_last_alert_day") !== _sb_dayNum) {
      _sb_p.putInt("sb_last_alert_day", _sb_dayNum);
      _sb_getNightAttackDirs(_sb_p, _sb_dayNum, _sb_srv, true);
      if (_sb_dayNum >= 120 && _sb_p.getBoolean("sb_citadel_alive") && !_sb_p.getBoolean("sb_day120_boss_spawned")) {
        _sb_spawnApexBoss(_sb_srv, _sb_overworld, _sb_p);
      } else if (_sb_dayNum >= 100) {
        _sb_srv.tell("§c[防衛警報] Day " + _sb_dayNum + "：巔峰總攻波次將於 2 分鐘後抵達，請全隊開 Tempad 撤回防線！");
      } else if (_sb_dayNum % 5 === 0) {
        _sb_srv.tell("§c[血月警報] Day " + _sb_dayNum + "：星蝕屍潮將於 2 分鐘後進攻基地與外圍礦機！");
      } else {
        _sb_srv.tell("§e[夜間預警] Day " + _sb_dayNum + " 即將入夜，請檢查城牆砲塔與電力。");
      }
    }

    // Finite nightly quota initialization & staggered sub-waves (every 240 ticks = 12s)
    if (_sb_isNight && _sb_p.getInt("sb_night_budget_day") !== _sb_dayNum) {
      let _curP = _sb_getActivePlayerCount(_sb_srv, _sb_p);
      let _sc = _sb_getPlayerMobScale(_sb_srv, _sb_p, _curP);
      let _q = _sb_getEffectiveNightQuota(_sb_dayNum, _sb_srv, _sb_p, _curP);
      _sb_p.putInt("sb_night_budget_day", _sb_dayNum);
      _sb_p.putInt("sb_night_peak_players", _curP);
      _sb_p.putInt("sb_night_quota", _q);
      _sb_p.putInt("sb_night_spawned", 0);
      _sb_p.putInt("sb_night_wave_idx", 0);
      _sb_p.putInt("sb_night_last_wave_tick", _sb_tick - 200);
      _sb_p.putBoolean("sb_night_cleared_announced", false);
      let _pTag = (_curP > 1) ? ("（在線 " + _curP + " 人・" + _sc.quotaMult + "×）") : "";
      _sb_srv.tell("§d§l[第 " + _sb_dayNum + " 夜防衛開始" + _pTag + "] §f今夜總計 §e" + _q + " 隻§f敵軍將分波逼近，全部消滅即可安心度過剩餘夜晚！");
    }
    if (_sb_isNight && !_sb_p.getBoolean("sb_night_cleared_announced")) {
      let _curPN = _sb_getActivePlayerCount(_sb_srv, _sb_p);
      let _peakPN = Math.max(1, _sb_p.getInt("sb_night_peak_players"));
      if (_curPN > _peakPN) {
        let _newQ = _sb_getEffectiveNightQuota(_sb_dayNum, _sb_srv, _sb_p, _curPN);
        let _oldQ = _sb_p.getInt("sb_night_quota");
        _sb_p.putInt("sb_night_peak_players", _curPN);
        if (_newQ > _oldQ) {
          let _scN = _sb_getPlayerMobScale(_sb_srv, _sb_p, _curPN);
          _sb_p.putInt("sb_night_quota", _newQ);
          _sb_srv.tell("§e§l[在線人數增援調整] §f偵測到在線人數增至 §b" + _curPN + " 人§f，今夜敵軍總額動態上調至 §c" + _newQ + " 隻§f（" + _scN.quotaMult + "×）！");
        }
      }
    }
    if ((_sb_isNight || _sb_isStorm) && !_sb_p.getBoolean("sb_victory")) {
      let _lastWaveT = _sb_p.getInt("sb_night_last_wave_tick");
      if (_lastWaveT === 0 || (_sb_tick - _lastWaveT) >= 240) {
        _sb_p.putInt("sb_night_last_wave_tick", _sb_tick);
        _sb_spawnTriDomainWave(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum, _sb_isBloodMoon, _sb_isStorm, false);
      }
      if (_sb_isNight && !_sb_p.getBoolean("sb_night_cleared_announced")) {
        let _qNow = _sb_p.getInt("sb_night_quota");
        let _spNow = _sb_p.getInt("sb_night_spawned");
        if (_qNow > 0 && _spNow >= _qNow && _sb_countNearHostiles(_sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_tick) === 0) {
          _sb_p.putBoolean("sb_night_cleared_announced", true);
          _sb_srv.tell("§a§l[今夜屍潮全數殲滅！] §f第 " + _sb_dayNum + " 夜來犯敵軍已清空（共擊退 " + _qNow + " 隻），今夜不再刷怪！");
        }
      }
    }

    // Mob Siege Pathfinding & Perimeter Wall Breach Alerts (night, active storm, or advancing sb_lane_enemy siege)
    let _sb_hasDaySiege = false;
    if (!_sb_isNight && !_sb_isStorm) {
      try {
        let _sb_boxClsD = Java.loadClass("net.minecraft.world.phys.AABB");
        let _sb_chkD = _sb_overworld.getEntitiesWithin(new _sb_boxClsD(_sb_cx - 80, _sb_cy - 24, _sb_cz - 80, _sb_cx + 80, _sb_cy + 40, _sb_cz + 80));
        for (let _di = 0; _di < _sb_chkD.size(); _di++) {
          let _de = _sb_chkD.get(_di);
          if (_de && _de.isAlive() && _de.tags && _de.tags.contains("sb_lane_enemy")) {
            _sb_hasDaySiege = true;
            break;
          }
        }
      } catch (_eDs) {}
    }
    if (_sb_isNight || _sb_isStorm || _sb_hasDaySiege) {
      _sb_checkPerimeterWallBreach(_sb_srv, _sb_overworld, _sb_p, _sb_cx, _sb_cy, _sb_cz, _sb_tick);
      let _sb_boxClass = Java.loadClass("net.minecraft.world.phys.AABB");
      let _sb_mobClass = Java.loadClass("net.minecraft.world.entity.monster.Monster");
      let _sb_attrClass = Java.loadClass("net.minecraft.world.entity.ai.attributes.Attributes");
      let _sb_scanBox = new _sb_boxClass(_sb_cx - 80, _sb_cy - 24, _sb_cz - 80, _sb_cx + 80, _sb_cy + 40, _sb_cz + 80);
      let _sb_ents = _sb_overworld.getEntitiesWithin(_sb_scanBox);
      let _sb_cfg = _sb_getDiffConfig(_sb_p.getString("sb_difficulty"));
      let _sb_wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));
      let _sb_gates = [
        [_sb_cx, _sb_cz - _sb_wallR, "north", "北門"],
        [_sb_cx, _sb_cz + _sb_wallR, "south", "南門"],
        [_sb_cx - _sb_wallR, _sb_cz, "west", "西門"],
        [_sb_cx + _sb_wallR, _sb_cz, "east", "東門"]
      ];
      let _sb_sideMeta = {
        north: { zh: "北側", key: "sb_last_wall_alert_n" },
        south: { zh: "南側", key: "sb_last_wall_alert_s" },
        west: { zh: "西側", key: "sb_last_wall_alert_w" },
        east: { zh: "東側", key: "sb_last_wall_alert_e" }
      };
      let _sb_coreHitCountThisPass = 0;
      let _sb_coreAttackerNames = [];
      let _sb_gateDmgThisPass = {};
      let _sb_wlv = _sb_p.getInt("sb_wall_lv");
      let _sb_MobEffInstCore = Java.loadClass("net.minecraft.world.effect.MobEffectInstance");
      let _sb_MobEffectsCore = Java.loadClass("net.minecraft.world.effect.MobEffects");
      for (let _sb_e = 0; _sb_e < _sb_ents.size(); _sb_e++) {
        let _sb_ent = _sb_ents.get(_sb_e);
        if (!(_sb_ent instanceof _sb_mobClass)) continue;
        let _sb_eid = String(_sb_ent.type);
        if (_sb_eid.indexOf("tacz_turrets:") !== -1 || _sb_eid.indexOf("recruits:") !== -1) continue;
        if (!_sb_isNight && !_sb_isStorm && !(_sb_ent.tags && (_sb_ent.tags.contains("sb_tri_mob") || _sb_ent.tags.contains("sb_lane_enemy")))) continue;

        let _sb_mdx = Number(_sb_ent.x) - (_sb_cx + 0.5);
        let _sb_mdz = Number(_sb_ent.z) - (_sb_cz + 0.5);
        let _sb_ey = Number(_sb_ent.y);

        // Relocate mobs trapped below base floor level to nearest outer attackable gate approach
        if (Math.abs(_sb_mdx) <= (_sb_wallR + 6) && Math.abs(_sb_mdz) <= (_sb_wallR + 6) && _sb_ey < (_sb_cy - 3.5)) {
          let _isWaveM = Boolean(_sb_ent.tags && (_sb_ent.tags.contains("sb_tri_mob") || _sb_ent.tags.contains("sb_lane_enemy") || _sb_ent.tags.contains("sb_cap_defender") || _sb_ent.tags.contains("sb_power_saboteur")));
          if (_sb_ey < (_sb_cy - 14) && !_isWaveM) {
            _sb_ent.discard();
          } else {
            _sb_relocateToOuterApproach(_sb_overworld, _sb_ent, _sb_cx, _sb_cy, _sb_cz, _sb_wallR, _sb_tick);
          }
          continue;
        }

        let _sb_fr = _sb_ent.getAttribute(_sb_attrClass.FOLLOW_RANGE);
        if (_sb_fr && _sb_fr.getBaseValue() < 64.0) {
          _sb_fr.setBaseValue(64.0);
        }

        let _sb_tgt = null;
        try { _sb_tgt = _sb_ent.getTarget(); } catch (_eTgt) {}
        let _sb_chaseClosePlayer = false;
        if (_sb_tgt != null) {
          let _sb_tdx = Number(_sb_tgt.x) - Number(_sb_ent.x);
          let _sb_tdz = Number(_sb_tgt.z) - Number(_sb_ent.z);
          let _sb_td2 = _sb_tdx * _sb_tdx + _sb_tdz * _sb_tdz;
          let _sb_tgtIsPlayer = false;
          try { _sb_tgtIsPlayer = Boolean(_sb_tgt.isPlayer && _sb_tgt.isPlayer()); } catch (_eIp) {}
          if (_sb_td2 <= 14.44) {
            _sb_chaseClosePlayer = true;
          } else if (_sb_tgtIsPlayer && _sb_td2 > 17.64) {
            // Core-first aggro: ignore distant players and keep marching toward Bastion Core
            try { _sb_ent.setTarget(null); } catch (_eClrT) {}
          }
        }

        // Strict inside-wall + same floor elevation check to prevent false breach alerts
        let _sb_breachLim = Math.max(6.0, _sb_wallR - 2.0);
        let _sb_sameLevel = Math.abs(_sb_ey - _sb_cy) <= 3.0;
        if (_sb_wlv >= 1 && Math.abs(_sb_mdx) <= _sb_breachLim && Math.abs(_sb_mdz) <= _sb_breachLim && _sb_sameLevel && _sb_eid !== "minecraft:phantom") {
          let _sb_sDir = (Math.abs(_sb_mdx) >= Math.abs(_sb_mdz))
            ? (_sb_mdx < 0 ? "west" : "east")
            : (_sb_mdz < 0 ? "north" : "south");
          let _sb_meta = _sb_sideMeta[_sb_sDir];
          let _sb_lastW = _sb_p.getInt(_sb_meta.key);
          if (_sb_lastW === 0 || (_sb_tick - _sb_lastW) >= 120) {
            _sb_p.putInt(_sb_meta.key, _sb_tick);
            _sb_srv.tell("§c§l[" + _sb_meta.zh + "防線遭突破！] §f敵軍已闖入基地" + _sb_meta.zh + "庭院 §e(" + Math.floor(_sb_ent.x) + ", " + Math.floor(_sb_ey) + ", " + Math.floor(_sb_ent.z) + ")§f！請立即回防！");
            _sb_srv.runCommandSilent("playsound minecraft:block.note_block.pling hostile @a " + Math.floor(_sb_ent.x) + " " + _sb_cy + " " + Math.floor(_sb_ent.z) + " 1.0 0.8");
          }
        }

        let _sb_isSaboteur = Boolean(_sb_ent.tags && _sb_ent.tags.contains("sb_power_saboteur"));
        if (_sb_isSaboteur) {
          let _pxS = _sb_p.getInt("sb_power_x");
          let _pyS = _sb_p.getInt("sb_power_y");
          let _pzS = _sb_p.getInt("sb_power_z");
          if (Math.hypot(Number(_sb_ent.x) - (_pxS + 0.5), Number(_sb_ent.z) - (_pzS + 0.5)) <= 2.6 && Math.abs(_sb_ey - _pyS) <= 1.5) {
            if (_sb_tick % 20 === 0) {
              _sb_damagePowerPlant(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_eid.split(":").pop());
            }
          } else {
            try { _sb_ent.getNavigation().moveTo(_pxS + 0.5, _pyS, _pzS + 0.5, 1.3); } catch (_eNavP) {}
          }
        } else {
          let _pxD = _sb_p.getInt("sb_power_x");
          let _pyD = _sb_p.getInt("sb_power_y");
          let _pzD = _sb_p.getInt("sb_power_z");
          if (_sb_tick % 20 === 0 && !_sb_isFlyingMobId(_sb_eid) && Math.hypot(Number(_sb_ent.x) - (_pxD + 0.5), Number(_sb_ent.z) - (_pzD + 0.5)) <= 2.4 && Math.abs(_sb_ey - _pyD) <= 1.5) {
            _sb_damagePowerPlant(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_eid.split(":").pop());
          }
        }
        if (!_sb_chaseClosePlayer && !_sb_isSaboteur) {
          let _sb_insideWalls = (_sb_wlv <= 0) || (Math.abs(_sb_mdx) <= (_sb_wallR - 1) && Math.abs(_sb_mdz) <= (_sb_wallR - 1));
          if (_sb_insideWalls) {
            _sb_ent.getNavigation().moveTo(_sb_cx + 0.5, _sb_cy, _sb_cz + 0.5, 1.25);
          } else {
            let _sb_bestG = _sb_gates[0];
            let _sb_bestD2 = 1e9;
            for (let _gi = 0; _gi < _sb_gates.length; _gi++) {
              let _gx = _sb_gates[_gi][0];
              let _gz = _sb_gates[_gi][1];
              let _gdx = (_gx + 0.5) - Number(_sb_ent.x);
              let _gdz = (_gz + 0.5) - Number(_sb_ent.z);
              let _gd2 = _gdx * _gdx + _gdz * _gdz;
              if (_gd2 < _sb_bestD2) {
                _sb_bestD2 = _gd2;
                _sb_bestG = _sb_gates[_gi];
              }
            }
            let _sb_gx = _sb_bestG[0];
            let _sb_gz = _sb_bestG[1];
            let _sb_gDir = _sb_bestG[2] || "north";
            let _sb_gateHpCur = _sb_p.contains("sb_gate_hp_" + _sb_gDir) ? _sb_p.getInt("sb_gate_hp_" + _sb_gDir) : 120;
            if (_sb_gateHpCur <= 0) {
              // Gate already destroyed: rush straight through the open breach into Bastion Core
              _sb_ent.getNavigation().moveTo(_sb_cx + 0.5, _sb_cy, _sb_cz + 0.5, 1.28);
            } else {
              let _sb_gDist = Math.sqrt(_sb_bestD2);
              if (_sb_gDist > 16.0) {
                let _sb_wx = Math.floor(Number(_sb_ent.x) + (((_sb_gx + 0.5) - Number(_sb_ent.x)) / _sb_gDist) * 12.0);
                let _sb_wz = Math.floor(Number(_sb_ent.z) + (((_sb_gz + 0.5) - Number(_sb_ent.z)) / _sb_gDist) * 12.0);
                let _sb_wy = _sb_findSurfaceY(_sb_overworld, _sb_wx, _sb_wz);
                _sb_ent.getNavigation().moveTo(_sb_wx + 0.5, _sb_wy, _sb_wz + 0.5, 1.25);
              } else {
                _sb_ent.getNavigation().moveTo(_sb_gx + 0.5, _sb_cy, _sb_gz + 0.5, 1.25);
              }
              if (_sb_bestD2 <= 10.5) {
                let _usedDmg = _sb_gateDmgThisPass[_sb_gDir] || 0;
                if (_usedDmg < 36) {
                  let _hitDmg = (_sb_eid.indexOf("mutant") !== -1 || _sb_eid.indexOf("heavy") !== -1 || _sb_eid.indexOf("ravager") !== -1) ? 18 : 8;
                  _sb_gateDmgThisPass[_sb_gDir] = _usedDmg + _hitDmg;
                  _sb_damageBaseGate(_sb_srv, _sb_overworld, _sb_p, _sb_gDir, _hitDmg, _sb_tick);
                }
              }
            }
          }
        }

        let _sb_touchRes = _sb_checkCorePhysicalTouch(_sb_overworld, _sb_ent, _sb_cx, _sb_cy, _sb_cz);
        if (!_sb_touchRes.canTouch && Math.abs(_sb_mdx) <= (_sb_wallR + 3) && Math.abs(_sb_mdz) <= (_sb_wallR + 3)) {
          _sb_tryMobBreakPlayerBlock(_sb_srv, _sb_overworld, _sb_p, _sb_ent, _sb_eid, _sb_cx, _sb_cy, _sb_cz, _sb_tick, _sb_touchRes.blockingPos);
        }
        if (_sb_touchRes.canTouch) {
          let _sb_dmg = _sb_cfg.breachDmg;
          let _sb_nhp = _sb_p.getInt("sb_core_hp") - _sb_dmg;
          _sb_coreHitCountThisPass++;
          try {
            let _sb_HandCore = Java.loadClass("net.minecraft.world.InteractionHand");
            _sb_ent.swing(_sb_HandCore.MAIN_HAND);
          } catch (_eSwCore) {}
          try {
            _sb_ent.addEffect(new _sb_MobEffInstCore(_sb_MobEffectsCore.GLOWING, 120, 0, false, false));
          } catch (_eGlCore) {}
          if (_sb_coreAttackerNames.length < 3) {
            _sb_coreAttackerNames.push(_sb_eid.split(":").pop() + "@(" + Math.floor(_sb_ent.x) + "," + Math.floor(_sb_ey) + "," + Math.floor(_sb_ent.z) + ")");
          }
          if (_sb_nhp <= 0) {
            _sb_coreHitCountThisPass = 0;
            _sb_p.putInt("sb_core_hp", _sb_p.getInt("sb_core_max_hp"));
            let _sb_nextDawn = (Math.floor(_sb_dayTime / 24000) + 1) * 24000 + 1000;
            _sb_applyPrepPause(_sb_srv, _sb_overworld, _sb_p, _sb_nextDawn);
            _sb_repairFortressGates(_sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_p.getInt("sb_wall_lv"));
            _sb_srv.runCommandSilent("effect clear @a");
            _sb_srv.runCommandSilent("effect give @a minecraft:instant_health 1 10 true");
            _sb_srv.runCommandSilent("effect give @a minecraft:saturation 1 10 true");
            let _sb_rstPl = _sb_srv.players;
            for (let _ri = 0; _ri < _sb_rstPl.size(); _ri++) {
              let _rpl = _sb_rstPl.get(_ri);
              if (_rpl && !_rpl.isSpectator()) {
                _rpl.teleportTo(_sb_cx + 0.5, _sb_cy + 1.0, _sb_cz + 3.0);
              }
            }
            _sb_srv.tell("§c§l[核心防線重整] §f堡壘核心歸零！已清除周邊敵群、修復城門、全體隊員回滿狀態並傳送回基地暫停備戰（§a建築與裝備完整保留§f）。");
            _sb_updateCoreBossbar(_sb_srv, _sb_p);
            break;
          } else {
            _sb_p.putInt("sb_core_hp", _sb_nhp);
          }
        }
      }
      if (_sb_coreHitCountThisPass > 0) {
        _sb_srv.runCommandSilent("playsound minecraft:block.anvil.land hostile @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 0.6");
        _sb_srv.runCommandSilent("particle minecraft:damage_indicator " + (_sb_cx + 0.5) + " " + (_sb_cy + 1.6) + " " + (_sb_cz + 0.5) + " 0.6 0.6 0.6 0.1 12 force");
        let _sb_lastHit = _sb_p.getInt("sb_last_core_hit_alert");
        if (_sb_lastHit === 0 || (_sb_tick - _sb_lastHit) >= 120) {
          _sb_p.putInt("sb_last_core_hit_alert", _sb_tick);
          _sb_srv.tell("§c§l[核心受襲警報] §f怪物 [" + _sb_coreAttackerNames.join(", ") + "] 正在攻擊堡壘核心（已高光標記）！剩餘血量：§e" + _sb_p.getInt("sb_core_hp") + " / " + _sb_p.getInt("sb_core_max_hp") + "§f！");
        }
        _sb_updateCoreBossbar(_sb_srv, _sb_p);
      }
    }
  } catch (_sb_tickErr) {
    console.error("[StarfallBastion] Tick error: " + _sb_tickErr);
  }
});

ServerEvents.commandRegistry(_sb_ev => {
  try {
    let _sb_Cmd = _sb_ev.commands;
    let _sb_StrArg = Java.loadClass("com.mojang.brigadier.arguments.StringArgumentType");
    let _sb_exec = (_sb_handler) => (_sb_ctx) => {
      try {
        let _sb_src = _sb_ctx.source;
        let _sb_srv = _sb_src.server;
        let _sb_p = _sb_srv.persistentData;
        _sb_ensureDefaults(_sb_p);
        let _sb_overworld = _sb_srv.overworld();
        let _sb_pl = null;
        try { _sb_pl = _sb_src.player; } catch (_e) {}
        _sb_handler(_sb_srv, _sb_overworld, _sb_p, _sb_pl);
        return 1;
      } catch (_sb_cmdErr) {
        console.error("[StarfallBastion] Command error: " + _sb_cmdErr);
        return 0;
      }
    };

    _sb_ev.register(
      _sb_Cmd.literal("bastion")
        .executes(_sb_exec((_s, _w, _p, _pl) => _sb_sendHelp(_pl)))
        .then(_sb_Cmd.literal("help").executes(_sb_exec((_s, _w, _p, _pl) => _sb_sendHelp(_pl))))
        .then(_sb_Cmd.literal("guide").executes(_sb_exec((_s, _w, _p, _pl) => _sb_sendGuide(_pl, _p))))
        .then(_sb_Cmd.literal("wall").executes(_sb_exec((_s, _w, _p, _pl) => _sb_sendWallTutorial(_pl))))
        .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdStatus(_w, _p, _pl))))
        .then(
          _sb_Cmd.literal("citadel")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdCitadel(_s, _w, _p, _pl, "")))
            .then(_sb_Cmd.literal("rebuild").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdCitadel(_s, _w, _p, _pl, "rebuild"))))
        )
        .then(_sb_Cmd.literal("start").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdStart(_s, _p))))
        .then(_sb_Cmd.literal("pause").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPause(_s, _w, _p, _pl))))
        .then(_sb_Cmd.literal("kit").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdKit(_s, _pl, _pl))))
        .then(
          _sb_Cmd.literal("team")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_sendTeamPanel(_s, _pl)))
            .then(_sb_Cmd.literal("inviteall").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdTeamInviteAll(_s, _pl))))
        )
        .then(
          _sb_Cmd.literal("support")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_sendSupportHelp(_pl)))
            .then(_sb_Cmd.literal("airstrike").executes(_sb_exec((_s, _w, _p, _pl) => _sb_executeSupport(_s, _w, _p, _pl, "airstrike", true))))
            .then(
              _sb_Cmd.literal("supply")
                .executes(_sb_exec((_s, _w, _p, _pl) => _sb_executeSupport(_s, _w, _p, _pl, "supply_ammo", true)))
                .then(_sb_Cmd.literal("ammo").executes(_sb_exec((_s, _w, _p, _pl) => _sb_executeSupport(_s, _w, _p, _pl, "supply_ammo", true))))
                .then(_sb_Cmd.literal("medical").executes(_sb_exec((_s, _w, _p, _pl) => _sb_executeSupport(_s, _w, _p, _pl, "supply_medical", true))))
                .then(_sb_Cmd.literal("materials").executes(_sb_exec((_s, _w, _p, _pl) => _sb_executeSupport(_s, _w, _p, _pl, "supply_materials", true))))
                .then(_sb_Cmd.literal("ordnance").executes(_sb_exec((_s, _w, _p, _pl) => _sb_executeSupport(_s, _w, _p, _pl, "supply_ordnance", true))))
            )
            .then(_sb_Cmd.literal("reinforce").executes(_sb_exec((_s, _w, _p, _pl) => _sb_executeSupport(_s, _w, _p, _pl, "reinforce", true))))
        )
        .then(
          _sb_Cmd.literal("radial")
            .then(_sb_Cmd.literal("airstrike").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "airstrike"))))
            .then(_sb_Cmd.literal("supply").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "supply_ammo"))))
            .then(_sb_Cmd.literal("supply_ammo").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "supply_ammo"))))
            .then(_sb_Cmd.literal("supply_medical").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "supply_medical"))))
            .then(_sb_Cmd.literal("supply_materials").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "supply_materials"))))
            .then(_sb_Cmd.literal("supply_ordnance").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "supply_ordnance"))))
            .then(_sb_Cmd.literal("reinforce").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "reinforce"))))
            .then(_sb_Cmd.literal("miner").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "miner"))))
            .then(_sb_Cmd.literal("ops").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "ops"))))
        )
        .then(
          _sb_Cmd.literal("miner")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdMiner(_s, _w, _p, _pl, "call")))
            .then(_sb_Cmd.literal("list").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdMiner(_s, _w, _p, _pl, "list"))))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdMiner(_s, _w, _p, _pl, "status"))))
        )
        .then(
          _sb_Cmd.literal("guard")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuard(_s, _w, _p, _pl)))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuard(_s, _w, _p, _pl))))
        )
        .then(
          _sb_Cmd.literal("ammo")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (!_pl) { _s.tell("§e[虛擬彈藥庫] 此指令需由玩家於遊戲內查詢。"); return; }
              let _VA = Java.loadClass("com.starfall.bridge.StarfallVirtualAmmo");
              _VA.syncPlayer(_pl);
              _pl.tell(_VA.formatSummary(_pl));
            }))
        )
        .then(
          _sb_Cmd.literal("economy")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              let _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
              let _teamC = Number(_VE.getTeamTotalCopper(_s));
              let _perC = _pl ? Number(_VE.getBalance(_pl)) : 0;
              _sb_replyTarget(_pl || _s, "§6[經濟金庫] §f個人餘額=" + _perC + "銅 (" + _VE.formatCoins(_perC) + ") | 團隊總額=" + _teamC + "銅 (" + _VE.formatCoins(_teamC) + ")");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              let _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
              let _teamC = Number(_VE.getTeamTotalCopper(_s));
              let _perC = _pl ? Number(_VE.getBalance(_pl)) : 0;
              _sb_replyTarget(_pl || _s, "§6[經濟金庫] §f個人餘額=" + _perC + "銅 (" + _VE.formatCoins(_perC) + ") | 團隊總額=" + _teamC + "銅 (" + _VE.formatCoins(_teamC) + ")");
            })))
            .then(
              _sb_Cmd.literal("add")
                .requires(_sb_src => _sb_src.hasPermission(2))
                .then(
                  _sb_Cmd.argument("amount", Java.loadClass("com.mojang.brigadier.arguments.IntegerArgumentType").integer(1, 1000000))
                    .executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _amt = Java.loadClass("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "amount");
                      let _pl = null;
                      try { _pl = _sb_ctx.source.player; } catch (_e) {}
                      if (!_pl && _s.players.size() > 0) _pl = _s.players.get(0);
                      if (!_pl) return 0;
                      let _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
                      let _newBal = Number(_VE.addBalance(_pl, _amt));
                      _sb_updateBaseVaultDisplay(_s, _s.overworld(), _p, true);
                      _sb_replyTarget(_pl, "§6[經濟金庫] §f已存入 §e" + _amt + " 銅§f，個人=" + _newBal + "，團隊=" + Number(_VE.getTeamTotalCopper(_s)));
                      return 1;
                    })
                )
            )
        )
        .then(
          _sb_Cmd.literal("gate_test")
            .requires(_sb_src => _sb_src.hasPermission(2))
            .then(
              _sb_Cmd.argument("dir", _sb_StrArg.word())
                .then(
                  _sb_Cmd.argument("dmg", Java.loadClass("com.mojang.brigadier.arguments.IntegerArgumentType").integer(1, 5000))
                    .executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _dir = String(_sb_StrArg.getString(_sb_ctx, "dir")).toLowerCase();
                      let _dmg = Java.loadClass("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "dmg");
                      let _ok = _sb_damageBaseGate(_s, _s.overworld(), _p, _dir, _dmg, Number(_s.tickCount));
                      return _ok ? 1 : 0;
                    })
                )
            )
        )
        .then(
          _sb_Cmd.literal("power")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPower(_s, _w, _p, _pl, "status")))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPower(_s, _w, _p, _pl, "status"))))
            .then(_sb_Cmd.literal("repair").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPower(_s, _w, _p, _pl, "repair"))))
            .then(_sb_Cmd.literal("upgrade").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPower(_s, _w, _p, _pl, "upgrade"))))
            .then(_sb_Cmd.literal("raid").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPower(_s, _w, _p, _pl, "raid"))))
        )
        .then(
          _sb_Cmd.literal("diff")
            .then(_sb_Cmd.literal("relaxed").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDiff(_s, _p, _pl, "relaxed"))))
            .then(_sb_Cmd.literal("standard").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDiff(_s, _p, _pl, "standard"))))
            .then(_sb_Cmd.literal("nightmare").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDiff(_s, _p, _pl, "nightmare"))))
            .then(_sb_Cmd.literal("apocalypse").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDiff(_s, _p, _pl, "apocalypse"))))
        )
        .then(
          _sb_Cmd.literal("weather")
            .requires(_sb_src => _sb_src.hasPermission(2))
            .then(_sb_Cmd.literal("clear").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdWeather(_s, _w, _p, _pl, "clear"))))
            .then(_sb_Cmd.literal("storm").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdWeather(_s, _w, _p, _pl, "storm"))))
            .then(_sb_Cmd.literal("fog").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdWeather(_s, _w, _p, _pl, "fog"))))
            .then(_sb_Cmd.literal("cyclone").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdWeather(_s, _w, _p, _pl, "cyclone"))))
            .then(_sb_Cmd.literal("thunder").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdWeather(_s, _w, _p, _pl, "thunder"))))
            .then(_sb_Cmd.literal("acid").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdWeather(_s, _w, _p, _pl, "acid"))))
        )
        .then(
          _sb_Cmd.literal("update")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdUpdate(_s, _pl, "check")))
            .then(_sb_Cmd.literal("check").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdUpdate(_s, _pl, "check"))))
            .then(_sb_Cmd.literal("confirm").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdUpdate(_s, _pl, "confirm"))))
            .then(_sb_Cmd.literal("confirm_wipe").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdUpdate(_s, _pl, "confirm_wipe"))))
            .then(_sb_Cmd.literal("cancel").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdUpdate(_s, _pl, "cancel"))))
            .then(_sb_Cmd.literal("now").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdUpdate(_s, _pl, "now"))))
            .then(_sb_Cmd.literal("now_wipe").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdUpdate(_s, _pl, "now_wipe"))))
        )
        .then(
          _sb_Cmd.literal("triwave")
            .requires(_sb_src => _sb_src.hasPermission(2))
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdTriwave(_s, _w, _p, _pl)))
        )
        .then(
          _sb_Cmd.literal("nuke")
            .requires(_sb_src => _sb_src.hasPermission(2))
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdNuke(_s, _p, _pl)))
        )
        .then(
          _sb_Cmd.literal("shop")
            .then(
              _sb_Cmd.argument("cat", _sb_StrArg.word())
                .executes(_sb_ctx => {
                  try {
                    let _s = _sb_ctx.source.server;
                    let _p = _s.persistentData;
                    _sb_ensureDefaults(_p);
                    let _cat = String(_sb_StrArg.getString(_sb_ctx, "cat"));
                    let _pl = _sb_ctx.source.player;
                    _sb_openCategoryShop(_s, _s.overworld(), _p, _pl, _cat);
                    return 1;
                  } catch (_eSh) {
                    console.warn("[StarfallBastion] Shop cmd error: " + _eSh);
                    return 0;
                  }
                })
                .then(
                  _sb_Cmd.argument("target", _sb_StrArg.word())
                    .requires(_sb_src => _sb_src.hasPermission(2))
                    .executes(_sb_ctx => {
                      try {
                        let _s = _sb_ctx.source.server;
                        let _p = _s.persistentData;
                        _sb_ensureDefaults(_p);
                        let _cat = String(_sb_StrArg.getString(_sb_ctx, "cat"));
                        let _tName = String(_sb_StrArg.getString(_sb_ctx, "target"));
                        let _pl = _s.playerList.getPlayerByName(_tName);
                        if (!_pl) return 0;
                        _sb_openCategoryShop(_s, _s.overworld(), _p, _pl, _cat);
                        return 1;
                      } catch (_eSh2) {
                        console.warn("[StarfallBastion] Shop target cmd error: " + _eSh2);
                        return 0;
                      }
                    })
                )
            )
        )
    );
  } catch (_sb_regErr) {
    console.error("[StarfallBastion] Command registry error: " + _sb_regErr);
  }
});

PlayerEvents.chat(_sb_ev => {
  let _sb_handled = false;
  try {
    let _sb_msg = String(_sb_ev.message).trim();
    if (!_sb_msg.startsWith("!bastion")) return;
    let _sb_srv = _sb_ev.server;
    let _sb_p = _sb_srv.persistentData;
    _sb_ensureDefaults(_sb_p);
    let _sb_overworld = _sb_srv.overworld();

    if (_sb_msg === "!bastion_status") {
      _sb_cmdStatus(_sb_overworld, _sb_p, _sb_ev.player);
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_help") {
      _sb_sendHelp(_sb_ev.player);
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_guide") {
      _sb_sendGuide(_sb_ev.player, _sb_p);
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_kit") {
      _sb_cmdKit(_sb_srv, _sb_ev.player, _sb_ev.player);
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_citadel") {
      _sb_cmdCitadel(_sb_srv, _sb_overworld, _sb_p, _sb_ev.player, "");
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_nuke") {
      _sb_cmdNuke(_sb_srv, _sb_p, _sb_ev.player);
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_start") {
      _sb_cmdStart(_sb_srv, _sb_p);
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_pause") {
      _sb_cmdPause(_sb_srv, _sb_overworld, _sb_p, _sb_ev.player);
      _sb_handled = true;
    } else if (_sb_msg.startsWith("!bastion_diff ")) {
      _sb_cmdDiff(_sb_srv, _sb_p, _sb_ev.player, _sb_msg.replace("!bastion_diff ", ""));
      _sb_handled = true;
    } else if (_sb_msg.startsWith("!bastion_weather ")) {
      _sb_cmdWeather(_sb_srv, _sb_overworld, _sb_p, _sb_ev.player, _sb_msg.replace("!bastion_weather ", ""));
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_update") {
      _sb_cmdUpdate(_sb_srv, _sb_ev.player, "check");
      _sb_handled = true;
    } else if (_sb_msg.startsWith("!bastion_update ")) {
      _sb_cmdUpdate(_sb_srv, _sb_ev.player, _sb_msg.replace("!bastion_update ", ""));
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_triwave") {
      _sb_cmdTriwave(_sb_srv, _sb_overworld, _sb_p, _sb_ev.player);
      _sb_handled = true;
    } else if (_sb_msg.startsWith("!bastion_shop ")) {
      _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_ev.player, _sb_msg.replace("!bastion_shop ", "").trim());
      _sb_handled = true;
    }
  } catch (_sb_chatErr) {
    console.error("[StarfallBastion] Chat handler error: " + _sb_chatErr);
  }
  if (_sb_handled) _sb_ev.cancel();
});
