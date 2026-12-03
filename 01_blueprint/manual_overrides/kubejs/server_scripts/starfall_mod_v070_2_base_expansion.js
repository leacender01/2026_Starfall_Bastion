// Priority: 1
// Starfall Bastion v0.70.2 Base Expansion & QoL Systems (Mode B Patch #2/3):
// 1. Weather Shield 120m Powered Aura (_sb_applyWeatherShieldAura)
// 2. Surface AE2 Core Ingot & Chip Stock Query (/bastion ae2 stock)
// 3. Unified Post-Battle Repair (Gates + Power Plant + Damaged Blocks) (/bastion repair all)
// 4. 4 Early-Game T0/Lv1 Base Facilities (Med Tent, Watch Radar, Barbed Ring, Ammo Bench)

function _sb_v070_2_cls(name) {
  try {
    return Java.loadClass(name);
  } catch (_e) {
    return null;
  }
}

function _sb_v070_2_ensureKeys(_p) {
  if (!_p) return;
  if (!_p.contains("sb_weather_shield_aura_ticks")) _p.putInt("sb_weather_shield_aura_ticks", 0);
  if (!_p.contains("sb_ae2_stock_queries")) _p.putInt("sb_ae2_stock_queries", 0);
  if (!_p.contains("sb_unified_repairs")) _p.putInt("sb_unified_repairs", 0);
  if (!_p.contains("sb_early_med_tent")) _p.putBoolean("sb_early_med_tent", false);
  if (!_p.contains("sb_early_watch_radar")) _p.putBoolean("sb_early_watch_radar", false);
  if (!_p.contains("sb_early_barbed_ring")) _p.putBoolean("sb_early_barbed_ring", false);
  if (!_p.contains("sb_early_ammo_bench")) _p.putBoolean("sb_early_ammo_bench", false);
  if (!_p.contains("sb_early_ammo_last_day")) _p.putInt("sb_early_ammo_last_day", 0);
}

function _sb_applyWeatherShieldAura(_srv, _lvl, _p, _cx, _cy, _cz) {
  if (!_srv || !_lvl || !_p) return { ok: false, buffedPlayers: 0, buffedGuards: 0, ticks: 0 };
  _sb_v070_2_ensureKeys(_p);
  let _MEI = _sb_v070_2_cls("net.minecraft.world.effect.MobEffectInstance");
  let _ME = _sb_v070_2_cls("net.minecraft.world.effect.MobEffects");
  let _buffedPlayers = 0;
  let _buffedGuards = 0;

  if (_MEI && _ME && _srv.players) {
    for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
      let _pl = _srv.players.get(_pi);
      if (!_pl || !_pl.isAlive() || _pl.isSpectator()) continue;
      let _dx = Number(_pl.x) - _cx;
      let _dz = Number(_pl.z) - _cz;
      if ((_dx * _dx + _dz * _dz) <= (120.0 * 120.0)) {
        try {
          _pl.addEffect(new _MEI(_ME.FIRE_RESISTANCE, 100, 0, true, false));
          _pl.addEffect(new _MEI(_ME.DAMAGE_RESISTANCE, 100, 0, true, false));
          _buffedPlayers++;
        } catch (_ePlAura) {}
      }
    }
  }

  if (_MEI && _ME) {
    try {
      let _AABB = _sb_v070_2_cls("net.minecraft.world.phys.AABB");
      let _LivCls = _sb_v070_2_cls("net.minecraft.world.entity.LivingEntity");
      if (_AABB && _LivCls) {
        let _box = new _AABB(_cx - 64.0, _cy - 16.0, _cz - 64.0, _cx + 64.0, _cy + 24.0, _cz + 64.0);
        let _ents = _lvl.getEntitiesOfClass(_LivCls, _box);
        if (_ents) {
          for (let _ei = 0; _ei < _ents.size(); _ei++) {
            let _ge = _ents.get(_ei);
            if (!_ge || !_ge.isAlive() || !_ge.tags) continue;
            if (
              _ge.tags.contains("sb_base_guard") ||
              _ge.tags.contains("sb_hired_guard") ||
              _ge.tags.contains("sb_lane_friendly") ||
              _ge.tags.contains("sb_support_mech")
            ) {
              try {
                _ge.addEffect(new _MEI(_ME.FIRE_RESISTANCE, 100, 0, true, false));
                _ge.addEffect(new _MEI(_ME.DAMAGE_RESISTANCE, 100, 0, true, false));
                _buffedGuards++;
              } catch (_eGdAura) {}
            }
          }
        }
      }
    } catch (_eGaScan) {}
  }

  let _ticksNow = Number(_p.getInt("sb_weather_shield_aura_ticks")) + 1;
  _p.putInt("sb_weather_shield_aura_ticks", _ticksNow);
  return {
    ok: true,
    buffedPlayers: _buffedPlayers,
    buffedGuards: _buffedGuards,
    ticks: _ticksNow
  };
}

function _sb_cmdAe2Stock(_srv, _lvl, _p, _pl, _quiet) {
  if (!_p) return { ok: false, unlocked: false, ae2Lv: 0, counts: {}, queries: 0 };
  _sb_v070_2_ensureKeys(_p);
  let _queries = Number(_p.getInt("sb_ae2_stock_queries")) + 1;
  _p.putInt("sb_ae2_stock_queries", _queries);
  let _ae2Lv = (typeof _sb_getAe2Level === "function") ? _sb_getAe2Level(_p) : (_p.getBoolean("sb_ae2_unlocked") ? 1 : 0);

  if (_ae2Lv <= 0) {
    if (!_quiet && _pl) {
      _pl.tell("§e[AE2 倉儲查詢] §f尚未解鎖 B1 AE2 終端機房（基地 Lv2 起可於司令官購買解鎖）。");
    }
    return { ok: true, unlocked: false, ae2Lv: 0, counts: {}, queries: _queries };
  }

  let _items = [
    { id: "minecraft:iron_ingot", label: "鐵錠" },
    { id: "minecraft:copper_ingot", label: "銅錠" },
    { id: "minecraft:redstone", label: "紅石" },
    { id: "minecraft:gold_ingot", label: "金錠" },
    { id: "oritech:nickel_ingot", label: "鎳錠" },
    { id: "oritech:platinum_ingot", label: "鉑錠" },
    { id: "celestech:telemetry_chip_1", label: "遙測晶片" },
    { id: "celestech:rocket_part", label: "火箭組件" }
  ];
  let _counts = {};
  let _line1 = [];
  let _line2 = [];
  let _scanLvl = _lvl || (_srv ? _srv.overworld() : null);

  for (let _ii = 0; _ii < _items.length; _ii++) {
    let _it = _items[_ii];
    let _n = 0;
    if (_scanLvl && typeof _sb_ae2CountItem === "function") {
      try {
        _n = Number(_sb_ae2CountItem(_scanLvl, _p, Item.of(_it.id, 1)) || 0);
      } catch (_eCnt) {
        _n = 0;
      }
    }
    _counts[_it.id] = _n;
    let _seg = "§7" + _it.label + " §f" + _n;
    if (_ii < 4) _line1.push(_seg);
    else _line2.push(_seg);
  }

  if (!_quiet && _pl) {
    _pl.tell("§d§l[AE2 核心倉儲庫存 Tier " + _ae2Lv + " #" + _queries + "] §f" + _line1.join(" | "));
    _pl.tell("§d[稀有＆軌道物資] §f" + _line2.join(" | "));
  }
  return { ok: true, unlocked: true, ae2Lv: _ae2Lv, counts: _counts, queries: _queries };
}

function _sb_cmdUnifiedBaseRepair(_srv, _lvl, _p, _pl, _dryRun) {
  if (!_srv || !_lvl || !_p) return { ok: false, repaired: false, totalCost: 0 };
  _sb_v070_2_ensureKeys(_p);
  let _tickNow = Number(_srv.tickCount);
  let _glv = Math.max(1, Number(_p.getInt("sb_gate_lv")));
  let _maxG = (typeof _sb_getGateMaxHp === "function") ? Number(_sb_getGateMaxHp(_glv)) : 120;

  let _dmgList = (typeof _sb_pruneDamagedBlocks === "function") ? _sb_pruneDamagedBlocks(_lvl, _p) : [];
  let _meta = (typeof _sb_calcRepairCost === "function")
    ? _sb_calcRepairCost(_p, _dmgList.length)
    : { gateBroken: 0, cost: 0 };
  let _damagedGates = Number(_meta.gateBroken || 0);
  if (_damagedGates === 0) {
    let _dirs = ["north", "south", "east", "west"];
    for (let _di = 0; _di < _dirs.length; _di++) {
      if (Number(_p.getInt("sb_gate_hp_" + _dirs[_di])) < _maxG) {
        _damagedGates++;
      }
    }
  }
  let _blockCount = _dmgList ? _dmgList.length : 0;
  let _gateAndBlockCost = Number(_meta.cost || 0);
  if (_gateAndBlockCost <= 0 && _damagedGates > 0) {
    _gateAndBlockCost = Math.min(5, _damagedGates * 2);
  }

  let _powerDamaged = Boolean(
    _p.getInt("sb_power_lv") > 0 &&
    _p.getInt("sb_power_built_lv") > 0 &&
    (_p.getInt("sb_power_hp") < 100 || _p.getInt("sb_power_blackout_until") > _tickNow)
  );
  let _powerCost = _powerDamaged ? 3 : 0;
  let _totalCost = _gateAndBlockCost + _powerCost;

  if (_damagedGates === 0 && !_powerDamaged && _blockCount === 0) {
    if (_pl && typeof _pl.tell === "function") {
      _pl.tell("§a[全基地總檢] §f城門、電網與防線方塊全部滿血完好，無需花費修復！");
    }
    return {
      ok: true,
      repaired: false,
      totalCost: 0,
      gatesRepaired: 0,
      powerRepaired: false,
      blocksRepaired: 0
    };
  }

  if (_dryRun) {
    if (_pl && typeof _pl.tell === "function") {
      _pl.tell("§e[全基地搶修預估] §f受損城門 §c" + _damagedGates + " 扇§f・破損方塊 §e" + _blockCount + " 格§f・發電廠異常 §b" + (_powerDamaged ? "是" : "否") + " §f| 總計預估：§6" + _totalCost + " 銅§f（執行 §a/bastion repair all§f 一鍵修復）");
    }
    return {
      ok: true,
      repaired: false,
      dryRun: true,
      totalCost: _totalCost,
      gatesRepaired: _damagedGates,
      powerRepaired: _powerDamaged,
      blocksRepaired: _blockCount
    };
  }

  if (_pl && _pl.uuid && _totalCost > 0) {
    try {
      let _Br = _sb_v070_2_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _VE = _sb_v070_2_cls("com.starfall.bridge.StarfallVirtualEconomy");
      if (_Br && !_Br.chargePlayerCopper(_pl, _totalCost)) {
        let _held = Number(_Br.queryPlayerCopper(_pl));
        let _fmt = _VE ? String(_VE.formatCoins(_held)) : (_held + " 銅");
        _pl.tell("§c[信用幣不足] §f全基地一鍵總修復需 §e" + _totalCost + " 銅§f（城門/方塊 " + _gateAndBlockCost + " ＋ 電網 " + _powerCost + "），目前餘額：" + _fmt + "。");
        return { ok: false, repaired: false, err: "insufficient_coins", totalCost: _totalCost };
      }
      if (_VE) _VE.sendHudSync(_pl);
    } catch (_ePayAll) {}
  }

  if ((_blockCount > 0 || _damagedGates > 0) && typeof _sb_confirmDroneRepair === "function") {
    _sb_confirmDroneRepair(_srv, _lvl, _p, null);
  }
  if (_damagedGates > 0 && typeof _sb_repairAllBaseDefenses === "function") {
    _sb_repairAllBaseDefenses(_srv, _lvl, _p);
  }
  if (_powerDamaged && typeof _sb_repairPowerPlant === "function") {
    _sb_repairPowerPlant(_srv, _lvl, _p, _pl || null);
  }

  let _repCnt = Number(_p.getInt("sb_unified_repairs")) + 1;
  _p.putInt("sb_unified_repairs", _repCnt);
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _cx + " " + (_cy + 1) + " " + _cz + " 1.0 1.15");
  if (_pl && typeof _pl.scoreboardName === "string" && typeof _sb_addMvpStat === "function") {
    _sb_addMvpStat(_p, "sb_mvp_repairs_json", String(_pl.scoreboardName), Math.max(1, _damagedGates + _blockCount + (_powerDamaged ? 1 : 0)));
  }
  let _who = (_pl && _pl.scoreboardName) ? String(_pl.scoreboardName) : "系統";
  _srv.tell("§a§l[全基地一鍵總修復 #" + _repCnt + "] §f" + _who + " 斥資 §e" + _totalCost + " 銅§f 完成總整修（城門 §b" + _damagedGates + "§f 扇・方塊 §b" + _blockCount + "§f 格" + (_powerDamaged ? "・§a電網已滿血併網" : "") + "）！");

  return {
    ok: true,
    repaired: true,
    totalCost: _totalCost,
    gatesRepaired: _damagedGates,
    powerRepaired: _powerDamaged,
    blocksRepaired: _blockCount,
    count: _repCnt
  };
}

function _sb_executeV0702Upgrade(_srv, _lvl, _p, _pl, _kind) {
  if (!_srv || !_lvl || !_p) return false;
  _sb_v070_2_ensureKeys(_p);
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _who = (_pl && _pl.scoreboardName) ? String(_pl.scoreboardName) : "系統";

  if (_kind === "early_med_tent") {
    if (_p.getBoolean("sb_early_med_tent")) {
      if (_pl) _pl.tell("§e[戰地急救站] §f該設施已建置完成。");
      return false;
    }
    let _mx = _cx + 16;
    let _mz = _cz + 15;
    for (let _dx = -1; _dx <= 1; _dx++) {
      for (let _dz = -1; _dz <= 1; _dz++) {
        _lvl.getBlock(_mx + _dx, _cy - 1, _mz + _dz).set("minecraft:polished_deepslate");
        for (let _dy = 0; _dy <= 3; _dy++) {
          _lvl.getBlock(_mx + _dx, _cy + _dy, _mz + _dz).set("minecraft:air");
        }
        let _isCorner = (Math.abs(_dx) === 1 && Math.abs(_dz) === 1);
        if (_isCorner) {
          _lvl.getBlock(_mx + _dx, _cy, _mz + _dz).set("minecraft:iron_bars");
          _lvl.getBlock(_mx + _dx, _cy + 1, _mz + _dz).set("minecraft:iron_bars");
          _lvl.getBlock(_mx + _dx, _cy + 2, _mz + _dz).set("minecraft:iron_bars");
        }
        _lvl.getBlock(_mx + _dx, _cy + 3, _mz + _dz).set((_dx === 0 && _dz === 0) ? "minecraft:red_wool" : "minecraft:white_wool");
      }
    }
    _lvl.getBlock(_mx, _cy, _mz).set("minecraft:brewing_stand");
    _lvl.getBlock(_mx - 1, _cy, _mz).set("minecraft:barrel");
    _lvl.getBlock(_mx, _cy + 2, _mz).set("minecraft:lantern", { hanging: true });
    if (typeof _sb_placeWallSign === "function") {
      _sb_placeWallSign(_srv, _lvl, _mx, _cy + 1, _mz - 1, "north", ["§a[戰地急救站]", "§f半徑12m 自動療傷", "§e再生 I 常駐護持"]);
    }
    _p.putBoolean("sb_early_med_tent", true);
    _srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _mx + " " + _cy + " " + _mz + " 0.9 1.15");
    _srv.tell("§a§l[T0 設施完工] §f" + _who + " 於東南側 (" + _mx + ", " + _mz + ") 建成 §e[戰地急救站]§f（附近 12m 受傷自動回血）！");
    return true;
  }

  if (_kind === "early_watch_radar") {
    if (_p.getBoolean("sb_early_watch_radar")) {
      if (_pl) _pl.tell("§e[前哨探照雷達塔] §f該設施已建置完成。");
      return false;
    }
    let _rx = _cx + 16;
    let _rz = _cz - 7;
    for (let _dx = -1; _dx <= 1; _dx++) {
      for (let _dz = -1; _dz <= 1; _dz++) {
        _lvl.getBlock(_rx + _dx, _cy - 1, _rz + _dz).set("minecraft:polished_deepslate");
        for (let _dy = 0; _dy <= 6; _dy++) {
          _lvl.getBlock(_rx + _dx, _cy + _dy, _rz + _dz).set("minecraft:air");
        }
      }
    }
    _lvl.getBlock(_rx, _cy, _rz).set("minecraft:polished_deepslate");
    for (let _ry = 1; _ry <= 4; _ry++) {
      _lvl.getBlock(_rx, _cy + _ry, _rz).set("minecraft:iron_bars");
    }
    _lvl.getBlock(_rx, _cy + 5, _rz).set("minecraft:sea_lantern");
    _lvl.getBlock(_rx, _cy + 6, _rz).set("minecraft:lightning_rod");
    if (typeof _sb_placeWallSign === "function") {
      _sb_placeWallSign(_srv, _lvl, _rx - 1, _cy, _rz, "west", ["§b[前哨探照雷達]", "§f半徑48m 敵軍掃描", "§e自動標記高光輪廓"]);
    }
    _p.putBoolean("sb_early_watch_radar", true);
    _srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _rx + " " + (_cy + 3) + " " + _rz + " 0.9 1.3");
    _srv.tell("§b§l[T0 設施完工] §f" + _who + " 於東側 (" + _rx + ", " + _rz + ") 豎起 §e[前哨探照雷達塔]§f（每 3 秒掃描標記 48m 內夜間敵軍發光輪廓）！");
    return true;
  }

  if (_kind === "early_barbed_ring") {
    if (_p.getBoolean("sb_early_barbed_ring")) {
      if (_pl) _pl.tell("§e[鐵絲網外圍拒馬陣] §f該防線已建置完成。");
      return false;
    }
    if (Number(_p.getInt("sb_wall_lv")) < 1) {
      if (_pl) _pl.tell("§c[前置條件] §f需先建設「基地 Lv1 圍牆」才能部署外圍拒馬陣！");
      return false;
    }
    let _placed = 0;
    let _offsets = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
    let _placeWire = function (_wx, _wz) {
      try {
        let _wy = (typeof _sb_findSurfaceY === "function") ? Number(_sb_findSurfaceY(_lvl, _wx, _wz)) : _cy;
        if (Math.abs(_wy - _cy) > 4) _wy = _cy;
        if (typeof _sb_safeSetBlock === "function") {
          _sb_safeSetBlock(_lvl, _wx, _wy, _wz, "superbwarfare:barbed_wire", "spikyspikes:iron_spike");
        } else {
          _lvl.getBlock(_wx, _wy, _wz).set("spikyspikes:iron_spike");
        }
        _placed++;
      } catch (_eBw) {}
    };
    for (let _oi = 0; _oi < _offsets.length; _oi++) {
      let _d = _offsets[_oi];
      _placeWire(_cx + _d, _cz - 24);
      _placeWire(_cx + _d, _cz + 24);
      _placeWire(_cx - 24, _cz + _d);
      _placeWire(_cx + 24, _cz + _d);
    }
    _p.putBoolean("sb_early_barbed_ring", true);
    _srv.runCommandSilent("playsound minecraft:block.anvil.place master @a " + _cx + " " + _cy + " " + _cz + " 1.0 0.9");
    _srv.tell("§6§l[Lv1 防線完工] §f" + _who + " 於四門兩翼外圍佈設 §e" + _placed + " 組鐵絲網拒馬陣§f（保留中央車道通行並阻殺繞牆屍潮）！");
    return true;
  }

  if (_kind === "early_ammo_bench") {
    if (_p.getBoolean("sb_early_ammo_bench")) {
      if (_pl) _pl.tell("§e[彈藥整備作坊] §f該設施已建置完成。");
      return false;
    }
    if (Number(_p.getInt("sb_wall_lv")) < 1) {
      if (_pl) _pl.tell("§c[前置條件] §f需先建設「基地 Lv1 圍牆」才能興建彈藥整備作坊！");
      return false;
    }
    let _ax = _cx - 15;
    let _az = _cz + 7;
    for (let _dx = -1; _dx <= 1; _dx++) {
      for (let _dz = -1; _dz <= 1; _dz++) {
        _lvl.getBlock(_ax + _dx, _cy - 1, _az + _dz).set("minecraft:polished_deepslate");
        for (let _dy = 0; _dy <= 3; _dy++) {
          _lvl.getBlock(_ax + _dx, _cy + _dy, _az + _dz).set("minecraft:air");
        }
      }
    }
    _lvl.getBlock(_ax, _cy, _az).set("minecraft:smithing_table");
    _lvl.getBlock(_ax - 1, _cy, _az).set("minecraft:blast_furnace", { facing: "east" });
    if (typeof _sb_safeSetBlock === "function") {
      _sb_safeSetBlock(_lvl, _ax, _cy, _az + 1, "superbwarfare:ammo_box", "minecraft:barrel");
    } else {
      _lvl.getBlock(_ax, _cy, _az + 1).set("minecraft:barrel");
    }
    _lvl.getBlock(_ax + 1, _cy, _az + 1).set("minecraft:lantern");
    if (typeof _sb_placeWallSign === "function") {
      _sb_placeWallSign(_srv, _lvl, _ax + 1, _cy, _az, "east", ["§e[彈藥整備作坊]", "§f每日黎明自動配發", "§a9mm+32 & 5.56+24"]);
    }
    let _dayNow = Math.floor(Math.max(0, Number(_lvl.dayTime())) / 24000) + 1;
    _p.putBoolean("sb_early_ammo_bench", true);
    _p.putInt("sb_early_ammo_last_day", _dayNow);

    try {
      let _VA = _sb_v070_2_cls("com.starfall.bridge.StarfallVirtualAmmo");
      if (_VA && _srv.players) {
        for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
          let _ap = _srv.players.get(_pi);
          if (!_ap) continue;
          _VA.addAmmo(_ap, "tacz:9mm", 64);
          _VA.addAmmo(_ap, "tacz:556x45", 48);
          _VA.syncPlayer(_ap);
        }
      }
    } catch (_eVaBench) {}
    _srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _ax + " " + _cy + " " + _az + " 0.9 1.0");
    _srv.tell("§e§l[Lv1 設施完工] §f" + _who + " 建成 §e[彈藥整備作坊]§f，全體立即獲得 §a9mm+64・5.56mm+48§f，此後每日黎明自動配發補給！");
    return true;
  }

  return false;
}

ServerEvents.tick(_ev => {
  let _srv = _ev.server;
  if (!_srv) return;
  let _tick = Number(_srv.tickCount);
  if ((_tick % 20) !== 0) return;
  let _lvl = _srv.overworld();
  if (!_lvl) return;
  let _p = _srv.persistentData;
  if (!_p || _p.getBoolean("sb_empty_paused") || _p.getBoolean("sb_victory")) return;
  _sb_v070_2_ensureKeys(_p);
  if (_p.getBoolean("sb_paused")) return;

  let _cx = Number(_p.getInt("sb_core_x"));
  let _cy = Number(_p.getInt("sb_core_y"));
  let _cz = Number(_p.getInt("sb_core_z"));

  // 1. Early Field Med Tent (40t): gentle Regeneration I for injured players within 12m
  if ((_tick % 40) === 0 && _p.getBoolean("sb_early_med_tent") && _srv.players) {
    let _MEI = _sb_v070_2_cls("net.minecraft.world.effect.MobEffectInstance");
    let _ME = _sb_v070_2_cls("net.minecraft.world.effect.MobEffects");
    if (_MEI && _ME) {
      let _mx = _cx + 16.5;
      let _mz = _cz + 15.5;
      for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
        let _pl = _srv.players.get(_pi);
        if (!_pl || !_pl.isAlive() || _pl.isSpectator()) continue;
        if (Number(_pl.getHealth()) >= Number(_pl.getMaxHealth())) continue;
        let _dx = Number(_pl.x) - _mx;
        let _dz = Number(_pl.z) - _mz;
        if ((_dx * _dx + _dz * _dz) <= (12.0 * 12.0)) {
          try { _pl.addEffect(new _MEI(_ME.REGENERATION, 80, 0, true, false)); } catch (_eRegen) {}
        }
      }
    }
  }

  // 2. Early Watch Radar (60t): highlight hostile mobs within 48m of core
  if ((_tick % 60) === 0 && _p.getBoolean("sb_early_watch_radar")) {
    try {
      let _AABB = _sb_v070_2_cls("net.minecraft.world.phys.AABB");
      let _MobCls = _sb_v070_2_cls("net.minecraft.world.entity.Mob");
      let _MEI = _sb_v070_2_cls("net.minecraft.world.effect.MobEffectInstance");
      let _ME = _sb_v070_2_cls("net.minecraft.world.effect.MobEffects");
      if (_AABB && _MobCls && _MEI && _ME) {
        let _box = new _AABB(_cx - 48.0, _cy - 12.0, _cz - 48.0, _cx + 48.0, _cy + 24.0, _cz + 48.0);
        let _mobs = _lvl.getEntitiesOfClass(_MobCls, _box);
        if (_mobs) {
          for (let _mi = 0; _mi < _mobs.size(); _mi++) {
            let _mob = _mobs.get(_mi);
            if (!_mob || !_mob.isAlive()) continue;
            if (typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_mob)) continue;
            if (typeof _sb_isHostileEnemy === "function" && !_sb_isHostileEnemy(_mob)) continue;
            try { _mob.addEffect(new _MEI(_ME.GLOWING, 80, 0, true, false)); } catch (_eGlow) {}
          }
        }
      }
    } catch (_eRad) {}
  }

  // 3. Early Ammo Bench (100t): daily dawn automatic virtual ammo grant
  if ((_tick % 100) === 0 && _p.getBoolean("sb_early_ammo_bench") && _p.getBoolean("sb_started")) {
    let _dayNow = Math.floor(Math.max(0, Number(_lvl.dayTime())) / 24000) + 1;
    let _lastDay = Number(_p.getInt("sb_early_ammo_last_day"));
    if (_dayNow > _lastDay && _srv.players && _srv.players.size() > 0) {
      _p.putInt("sb_early_ammo_last_day", _dayNow);
      try {
        let _VA = _sb_v070_2_cls("com.starfall.bridge.StarfallVirtualAmmo");
        if (_VA) {
          for (let _pi = 0; _pi < _srv.players.size(); _pi++) {
            let _ap = _srv.players.get(_pi);
            if (!_ap) continue;
            _VA.addAmmo(_ap, "tacz:9mm", 32);
            _VA.addAmmo(_ap, "tacz:556x45", 24);
            _VA.syncPlayer(_ap);
          }
          _srv.tell("§e[彈藥整備作坊 Day " + _dayNow + "] §f每日黎明自動補彈已入庫（§a9mm +32・5.56mm +24§f）！");
        }
      } catch (_eVaDay) {}
    }
  }
});

function _sb_getV0702Summary() {
  return {
    version: "0.70.2",
    features: [
      "weather_shield_120m_aura",
      "ae2_surface_stock_cmd",
      "unified_base_repair",
      "early_base_facilities_4x"
    ]
  };
}
