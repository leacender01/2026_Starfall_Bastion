// Priority: 1
// Starfall Bastion v0.35.0–v0.37.0 Systems:

var _SB_V35_CLS = {};
function _sb_v35Cls(_n) {
  if (typeof _sb_cls === "function") return _sb_cls(_n);
  if (!_SB_V35_CLS[_n]) _SB_V35_CLS[_n] = _sb_cls(_n);
  return _SB_V35_CLS[_n];
}
// - Proposal D: CelesTech Orbital Drop Pod & AE2 Automated Tactical Fabricator
// - Proposal E: Outpost Tactical Specializations (bunker / medbay / ae2_hub)
// - Proposal F: Superb Warfare Vehicle Rearm, Tier 3+ Anti-Armor & Ballistix Incoming Missile Interception
// - Proposal G: Weather x Power Grid Strategy (Ion Brownout / Backup Battery / Acid Corrosion) & Night Mob Clarity

function _sb_callOrbitalDropPod(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_mode, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _force = Boolean(_sb_force);
  if (!_force && !_sb_p.getBoolean("sb_ct_shipyard_built")) {
    let _msgNo = "§c[軌道空降倉] §f請先於核心終端或司令官商店解鎖「CelesTech 太空船塢」後再召喚空降倉！";
    if (_sb_pl) _sb_pl.tell(_msgNo);
    return { ok: false, error: "shipyard_required", message: _msgNo };
  }
  if (!_force && _sb_p.getInt("sb_power_blackout_until") > Number(_sb_srv.tickCount)) {
    let _msgBo = "§c[軌道空降倉] §f基地目前處於停電狀態，無法發射軌道定位信標！";
    if (_sb_pl) _sb_pl.tell(_msgBo);
    return { ok: false, error: "blackout", message: _msgBo };
  }

  let _nowTick = Number(_sb_srv.tickCount);
  let _cdTick = _sb_p.getInt("sb_ct_droppod_cd_tick");
  if (!_force && _cdTick > _nowTick) {
    let _remS = Math.ceil((_cdTick - _nowTick) / 20);
    let _msgCd = "§e[軌道空降倉] §f軌道空降莢冷卻裝填中（剩餘 §c" + _remS + " 秒§f）。";
    if (_sb_pl) _sb_pl.tell(_msgCd);
    return { ok: false, error: "cooldown", cooldownSec: _remS, message: _msgCd };
  }

  let _targetPl = _sb_pl;
  if (!_targetPl && _sb_srv.players && _sb_srv.players.size() > 0) {
    _targetPl = _sb_srv.players.get(0);
  }

  let _paidMethod = "force";
  if (!_force) {
    let _chipSt = Item.of("celestech:telemetry_chip_1", 1);
    let _consumedChip = false;
    if (_chipSt && !_chipSt.isEmpty()) {
      if (typeof _sb_ae2CountItem === "function" && _sb_ae2CountItem(_sb_lvl, _sb_p, _chipSt) >= 1) {
        if (_sb_ae2ConsumeItem(_sb_lvl, _sb_p, _chipSt, 1) >= 1) {
          _consumedChip = true;
          _paidMethod = "ae2_chip";
        }
      }
      if (!_consumedChip && _targetPl && _targetPl.inventory && typeof _sb_countMatchingItem === "function" && _sb_countMatchingItem(_targetPl, _chipSt) >= 1) {
        _sb_consumeMatchingItem(_targetPl, _chipSt, 1);
        _consumedChip = true;
        _paidMethod = "bag_chip";
      }
    }
    if (!_consumedChip) {
      let _charged = false;
      try {
        if (_targetPl) {
          let _BridgeDp = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
          _charged = Boolean(_BridgeDp.chargePlayerCopper(_targetPl, 40));
        }
      } catch (_eDpPay) {}
      if (!_charged) {
        let _msgPay = "§c[軌道空降倉] §f需要 §b遙測晶片×1§f（AE2/背包）或 §640 銅幣（4 鐵幣）§f召喚空降支援！";
        if (_targetPl) _targetPl.tell(_msgPay);
        return { ok: false, error: "insufficient_cost", message: _msgPay };
      }
      _paidMethod = "copper_40";
    }
  }

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _tx = _targetPl ? Math.round(Number(_targetPl.x) + 4) : (_cx + 6);
  let _tz = _targetPl ? Math.round(Number(_targetPl.z) + 4) : (_cz + 6);

  if (String(_sb_mode || "").toLowerCase() === "outpost" && typeof _sb_buildWarfrontOutpostList === "function") {
    let _ops = _sb_buildWarfrontOutpostList(_sb_p);
    let _bestOp = null;
    for (let _i = 0; _i < _ops.length; _i++) {
      let _op = _ops[_i];
      if (_op.owner === "friendly" && _sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
        if (!_bestOp || _op.tier >= _bestOp.tier) _bestOp = _op;
      }
    }
    if (_bestOp) {
      _tx = _bestOp.x + 3;
      _tz = _bestOp.z + 3;
    }
  }

  let _ty = (typeof _sb_findSurfaceY === "function") ? Number(_sb_findSurfaceY(_sb_lvl, _tx, _tz)) : _cy;
  if (!isFinite(_ty) || _ty < 48 || _ty > 240) _ty = _cy;
  _ty = Math.floor(_ty);

  for (let _stepY = 24; _stepY >= 1; _stepY -= 3) {
    _sb_srv.runCommandSilent("particle minecraft:flame " + (_tx + 0.5) + " " + (_ty + _stepY) + " " + (_tz + 0.5) + " 0.25 0.6 0.25 0.04 12 force");
    _sb_srv.runCommandSilent("particle minecraft:end_rod " + (_tx + 0.5) + " " + (_ty + _stepY) + " " + (_tz + 0.5) + " 0.2 0.5 0.2 0.02 6 force");
  }
  _sb_srv.runCommandSilent("playsound minecraft:entity.generic.explode master @a " + _tx + " " + _ty + " " + _tz + " 1.1 0.85");
  _sb_srv.runCommandSilent("particle minecraft:campfire_cosy_smoke " + (_tx + 0.5) + " " + (_ty + 0.8) + " " + (_tz + 0.5) + " 1.5 0.4 1.5 0.03 24 force");

  // Pod visual plinth (non-destructive compact beacon)
  try {
    _sb_safeSetBlock(_sb_lvl, _tx, _ty - 1, _tz, "oritech:carbon_plating_block", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _tx, _ty, _tz, "celestech:bay_module", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _tx, _ty + 1, _tz, "minecraft:sea_lantern", "minecraft:glowstone");
  } catch (_ePodBlk) {}

  // Shockwave damage + Slowness II to nearby hostiles (8m radius)
  let _shockHits = 0;
  let _coreLvDp = Math.min(5, Math.max(1, _sb_p.getInt("sb_core_lv")));
  let _shockDmg = 12.0 + _coreLvDp * 2.5;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _MobEffInstDp = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
    let _MobEffectsDp = _sb_cls("net.minecraft.world.effect.MobEffects");
    let _sBox = new _AABB(_tx - 8, _ty - 3, _tz - 8, _tx + 8, _ty + 6, _tz + 8);
    let _list = _sb_lvl.getEntitiesWithin(_sBox);
    for (let _li = 0; _li < _list.size(); _li++) {
      let _ent = _list.get(_li);
      if (!_ent || !_ent.isAlive()) continue;
      if (typeof _sb_isHostileEnemy === "function" && _sb_isHostileEnemy(_ent) && !(typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_ent))) {
        _ent.attack(_sb_lvl.damageSources().magic(), _shockDmg);
        try { _ent.addEffect(new _MobEffInstDp(_MobEffectsDp.MOVEMENT_SLOWDOWN, 80, 1, false, false)); } catch (_eSlow) {}
        _shockHits++;
      }
    }
  } catch (_eShock) {}

  // Deploy 2 equipped friendly tactical soldiers (scaled up to Lv5)
  let _guardsDeployed = 0;
  let _tlv = Math.min(5, ((typeof _sb_getTroopLevel === "function") ? _sb_getTroopLevel(_sb_p) : 2) + 1);
  let _UUIDd = _sb_cls("java.util.UUID");
  let _owUuid = (_targetPl && _targetPl.uuid) ? _targetPl.uuid : _UUIDd.fromString("00000000-0000-4000-8000-535441524641");
  let _types = ["recruits:recruit_shieldman", "recruits:crossbowman"];
  let _labels = ["§b[星隕空降重盾兵]", "§b[星隕空降突擊兵]"];
  for (let _gi = 0; _gi < _types.length; _gi++) {
    try {
      let _g = _sb_lvl.createEntity(_types[_gi]);
      if (_g) {
        let _gx = _tx + (_gi === 0 ? -1.5 : 1.5);
        let _gz = _tz + 1.5;
        _sb_safeSetEntityPos(_g, _gx, _ty + 0.25, _gz);
        _g.addTag("sb_base_guard");
        _g.addTag("sb_lane_friendly");
        _g.addTag("sb_lane_id_center");
        if (typeof _g.setPersistenceRequired === "function") _g.setPersistenceRequired();
        let _Comp = _sb_cls("net.minecraft.network.chat.Component");
        _g.setCustomName(_Comp.literal(_labels[_gi]));
        _g.setCustomNameVisible(true);
        _g.spawn();
        if (typeof _sb_ensureAlliesTeam === "function") _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_g));
        if (typeof _sb_equipFriendlySoldier === "function") _sb_equipFriendlySoldier(_g, _tlv, _owUuid);
        _guardsDeployed++;
      }
    } catch (_eDepG) {}
  }

  // Supply payload to triggering player
  let _cal = "tacz:9mm";
  if (_targetPl) {
    try {
      let _VA = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
      let _cals = (typeof _sb_resolvePlayerGunCalibers === "function") ? _sb_resolvePlayerGunCalibers(_targetPl) : ["tacz:9mm"];
      _cal = _cals[0] || "tacz:9mm";
      _VA.addAmmo(_targetPl, _cal, 48);
      _VA.syncPlayer(_targetPl);
    } catch (_ePodAmmo) {}
    try {
      _targetPl.give(Item.of("superbwarfare:armor_plate", 2));
      _targetPl.give(Item.of("superbwarfare:medical_kit", 1));
    } catch (_ePodGear) {}
  }

  let _ae2LvDp = (typeof _sb_getAe2Level === "function") ? _sb_getAe2Level(_sb_p) : 0;
  let _dpCooldown = (_ae2LvDp >= 2 || _coreLvDp >= 4) ? 1200 : 1800;
  _sb_p.putInt("sb_ct_droppod_cd_tick", _nowTick + _dpCooldown);
  let _cnt = _sb_p.getInt("sb_ct_droppod_count") + 1;
  _sb_p.putInt("sb_ct_droppod_count", _cnt);

  // Queue temporary drop pod plinth for auto-cleanup after 90s so roads/outposts stay clear
  try {
    let _rawQ = String(_sb_p.getString("sb_droppod_cleanups") || "[]");
    let _qArr = JSON.parse(_rawQ);
    if (!Array.isArray(_qArr)) _qArr = [];
    _qArr.push({ x: _tx, y: _ty, z: _tz, expire: _nowTick + 1800 });
    if (_qArr.length > 16) _qArr = _qArr.slice(_qArr.length - 16);
    _sb_p.putString("sb_droppod_cleanups", JSON.stringify(_qArr));
  } catch (_eDpQ) {}

  let _msgOk = "§b§l[CelesTech 軌道空降倉著陸！] §f第 §e#" + _cnt + "§f 艙降落於 §e(" + _tx + ", " + _ty + ", " + _tz + ")§f，空投 §a" + _guardsDeployed + " 名戰術兵§f、§e插板×2・急救包×1・" + _cal.replace("tacz:", "").toUpperCase() + "+48§f！（震波命中 " + _shockHits + " 敵｜冷卻 " + Math.round(_dpCooldown / 20) + "s）";
  _sb_srv.tell(_msgOk);
  if (typeof _sb_pushTelemetryAll === "function") _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return {
    ok: true,
    count: _cnt,
    cooldownTicks: _dpCooldown,
    paidMethod: _paidMethod,
    x: _tx,
    y: _ty,
    z: _tz,
    guardsDeployed: _guardsDeployed,
    shockHits: _shockHits,
    message: _msgOk
  };
}

function _sb_tickDropPodCleanup(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  let _rawQ = String(_sb_p.getString("sb_droppod_cleanups") || "");
  if (!_rawQ || _rawQ === "[]") return 0;
  let _qArr = [];
  try {
    _qArr = JSON.parse(_rawQ);
    if (!Array.isArray(_qArr)) return 0;
  } catch (_eParseQ) {
    _sb_p.putString("sb_droppod_cleanups", "[]");
    return 0;
  }
  if (_qArr.length === 0) return 0;

  let _kept = [];
  let _cleaned = 0;
  for (let _i = 0; _i < _qArr.length; _i++) {
    let _it = _qArr[_i];
    if (!_it || typeof _it.x !== "number" || typeof _it.y !== "number" || typeof _it.z !== "number") continue;
    if (_sb_force || _sb_tick >= Number(_it.expire || 0)) {
      try {
        let _bx = Math.floor(_it.x), _by = Math.floor(_it.y), _bz = Math.floor(_it.z);
        let _bidMid = String(_sb_lvl.getBlock(_bx, _by, _bz).id || "");
        if (_bidMid === "celestech:bay_module" || _bidMid === "minecraft:iron_block") {
          _sb_safeSetBlock(_sb_lvl, _bx, _by, _bz, "minecraft:air", "minecraft:air");
          _cleaned++;
        }
        let _bidTop = String(_sb_lvl.getBlock(_bx, _by + 1, _bz).id || "");
        if (_bidTop === "minecraft:sea_lantern" || _bidTop === "minecraft:glowstone") {
          _sb_safeSetBlock(_sb_lvl, _bx, _by + 1, _bz, "minecraft:air", "minecraft:air");
        }
        _sb_srv.runCommandSilent("particle minecraft:poof " + (_bx + 0.5) + " " + (_by + 0.5) + " " + (_bz + 0.5) + " 0.4 0.5 0.4 0.02 10 force");
      } catch (_eClrPod) {}
    } else {
      _kept.push(_it);
    }
  }
  _sb_p.putString("sb_droppod_cleanups", JSON.stringify(_kept));
  return _cleaned;
}

function _sb_tickAe2AutoFabricator(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context", madePlates: 0, madeBatteries: 0, madeMeds: 0 };
  let _force = Boolean(_sb_force);
  if (!_force && (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory"))) {
    return { ok: false, skipped: "paused", madePlates: 0, madeBatteries: 0, madeMeds: 0 };
  }
  let _ae2Lv = (typeof _sb_getAe2Level === "function") ? _sb_getAe2Level(_sb_p) : 0;
  if (_ae2Lv < 1) return { ok: false, skipped: "ae2_locked", madePlates: 0, madeBatteries: 0, madeMeds: 0 };
  if (!_force && (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_blackout_until") > _sb_tick)) {
    return { ok: false, skipped: "no_power", madePlates: 0, madeBatteries: 0, madeMeds: 0 };
  }

  let _madePlates = 0;
  let _madeBatteries = 0;
  let _madeMeds = 0;

  let _consumeOreOrIngot = function (_ingotId, _rawId, _amt) {
    let _stI = Item.of(_ingotId, 1);
    if (_stI && !_stI.isEmpty() && _sb_ae2CountItem(_sb_lvl, _sb_p, _stI) >= _amt) {
      return _sb_ae2ConsumeItem(_sb_lvl, _sb_p, _stI, _amt) >= _amt;
    }
    if (_rawId) {
      let _stR = Item.of(_rawId, 1);
      if (_stR && !_stR.isEmpty() && _sb_ae2CountItem(_sb_lvl, _sb_p, _stR) >= _amt) {
        return _sb_ae2ConsumeItem(_sb_lvl, _sb_p, _stR, _amt) >= _amt;
      }
    }
    return false;
  };

  try {
    // 1. Armor plates (cap 32): 2 iron -> 1 plate (2 plates at AE2 Lv2+)
    let _plateSt = Item.of("superbwarfare:armor_plate", 1);
    let _plateCur = (_plateSt && !_plateSt.isEmpty()) ? _sb_ae2CountItem(_sb_lvl, _sb_p, _plateSt) : 0;
    if (_plateCur < 32 && _consumeOreOrIngot("minecraft:iron_ingot", "minecraft:raw_iron", 2)) {
      let _batchP = (_ae2Lv >= 2) ? 2 : 1;
      if (_sb_ae2InsertItem(_sb_lvl, _sb_p, "superbwarfare:armor_plate", _batchP) > 0) {
        _madePlates += _batchP;
      }
    }

    // 2. Tactical backup batteries (cap 16): 1 iron + 1 coal (or 2 copper) -> 1 oritech:basic_battery
    let _batSt = Item.of("oritech:basic_battery", 1);
    let _batCur = (_batSt && !_batSt.isEmpty()) ? _sb_ae2CountItem(_sb_lvl, _sb_p, _batSt) : 0;
    if (_batCur < 16) {
      let _coalSt = Item.of("minecraft:coal", 1);
      let _hasCoal = (_coalSt && !_coalSt.isEmpty() && _sb_ae2CountItem(_sb_lvl, _sb_p, _coalSt) >= 1);
      if (_hasCoal && _consumeOreOrIngot("minecraft:iron_ingot", "minecraft:raw_iron", 1)) {
        _sb_ae2ConsumeItem(_sb_lvl, _sb_p, _coalSt, 1);
        if (_sb_ae2InsertItem(_sb_lvl, _sb_p, "oritech:basic_battery", 1) > 0) _madeBatteries += 1;
      } else if (_consumeOreOrIngot("minecraft:copper_ingot", "minecraft:raw_copper", 2)) {
        if (_sb_ae2InsertItem(_sb_lvl, _sb_p, "oritech:basic_battery", 1) > 0) _madeBatteries += 1;
      }
    }

    // 3. Medical kits (AE2 Lv2+, cap 16): 1 iron -> 1 medical_kit
    if (_ae2Lv >= 2) {
      let _medSt = Item.of("superbwarfare:medical_kit", 1);
      let _medCur = (_medSt && !_medSt.isEmpty()) ? _sb_ae2CountItem(_sb_lvl, _sb_p, _medSt) : 0;
      if (_medCur < 16 && _consumeOreOrIngot("minecraft:iron_ingot", "minecraft:raw_iron", 1)) {
        if (_sb_ae2InsertItem(_sb_lvl, _sb_p, "superbwarfare:medical_kit", 1) > 0) _madeMeds += 1;
      }
    }
  } catch (_eFab) {}

  let _totalNow = _madePlates + _madeBatteries + _madeMeds;
  if (_totalNow > 0) {
    _sb_p.putInt("sb_ae2_fab_total", _sb_p.getInt("sb_ae2_fab_total") + _totalNow);
  }
  let _pAfter = _sb_ae2CountItem(_sb_lvl, _sb_p, Item.of("superbwarfare:armor_plate", 1));
  let _bAfter = _sb_ae2CountItem(_sb_lvl, _sb_p, Item.of("oritech:basic_battery", 1));
  let _mAfter = _sb_ae2CountItem(_sb_lvl, _sb_p, Item.of("superbwarfare:medical_kit", 1));
  return {
    ok: true,
    madePlates: _madePlates,
    madeBatteries: _madeBatteries,
    madeMeds: _madeMeds,
    fabTotal: _sb_p.getInt("sb_ae2_fab_total"),
    stockPlates: _pAfter,
    stockBatteries: _bAfter,
    stockMeds: _mAfter
  };
}

function _sb_cmdAe2Fab(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  let _res = _sb_tickAe2AutoFabricator(_sb_srv, _sb_lvl, _sb_p, Number(_sb_srv ? _sb_srv.tickCount : 0), true);
  if (_sb_getAe2Level(_sb_p) < 1) {
    if (_sb_pl) _sb_pl.tell("§d[AE2 產線] §f請先擴建基地並解鎖 §bB1 AE2 倉儲核心§f！");
    return false;
  }
  let _msg = "§d[AE2 自動後勤產線] §f本次合成：插板+" + _res.madePlates + " / 電池+" + _res.madeBatteries + " / 急救包+" + _res.madeMeds
    + " §7｜ §fME 庫存：§e插板=" + _res.stockPlates + " §b電池=" + _res.stockBatteries + " §a急救包=" + _res.stockMeds + " §7(累計合成 " + _res.fabTotal + ")";
  if (_sb_pl) _sb_pl.tell(_msg);
  else if (_sb_srv) _sb_srv.tell(_msg);
  return true;
}

function _sb_findNearestFriendlyOutpost(_sb_p, _sb_pl, _maxDist) {
  if (!_sb_p || typeof _sb_buildWarfrontOutpostList !== "function") return null;
  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  if (!_sb_pl) {
    for (let _i = 0; _i < _ops.length; _i++) {
      if (_ops[_i].owner === "friendly" && _sb_p.getBoolean("sb_wf_built_" + _ops[_i].idx)) return _ops[_i];
    }
    return null;
  }
  let _px = Number(_sb_pl.x), _pz = Number(_sb_pl.z);
  let _best = null, _bestD2 = Math.pow(_maxDist || 26, 2);
  for (let _i = 0; _i < _ops.length; _i++) {
    let _op = _ops[_i];
    if (_op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) continue;
    let _d2 = Math.pow(_px - _op.x, 2) + Math.pow(_pz - _op.z, 2);
    if (_d2 <= _bestD2) {
      _bestD2 = _d2;
      _best = _op;
    }
  }
  return _best;
}

function _sb_applyOutpostSpec(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_spec, _sb_opIdxOverride, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _spec = String(_sb_spec || "").trim().toLowerCase();
  let _meta = {
    bunker: { zh: "火力掩體哨站", color: "§c", desc: "架設自動供電砲塔碉堡與外圍尖刺陣" },
    medbay: { zh: "野戰機庫／醫護站", color: "§a", desc: "掛載微縮 MFFS 防護架＋站內自動回血補甲＋修補戰車" },
    ae2_hub: { zh: "AE2／Tempad 前進補網點", color: "§b", desc: "無冷卻量子補彈補甲＋Tempad 時間門直連＋砲塔供電中繼" }
  }[_spec];
  if (!_meta) {
    let _err = "§c用法：/bastion outpost spec <bunker|medbay|ae2_hub>";
    if (_sb_pl) _sb_pl.tell(_err);
    return { ok: false, error: "invalid_spec", message: _err };
  }

  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];
  let _op = null;
  if (_sb_opIdxOverride !== undefined && _sb_opIdxOverride !== null && Number(_sb_opIdxOverride) >= 0) {
    let _wantIdx = Number(_sb_opIdxOverride);
    for (let _i = 0; _i < _ops.length; _i++) {
      if (_ops[_i].idx === _wantIdx) { _op = _ops[_i]; break; }
    }
  }
  if (!_op) _op = _sb_findNearestFriendlyOutpost(_sb_p, _sb_pl, 28);
  if (!_op || _op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
    let _msgNo = "§e[前哨專精] §f請靠近任一已奪取的我方前哨（28m 內）後再進行專精改裝！";
    if (_sb_pl) _sb_pl.tell(_msgNo);
    return { ok: false, error: "not_at_friendly_outpost", message: _msgNo };
  }

  let _specKey = "sb_wf_spec_" + _op.idx;
  let _prevSpec = String(_sb_p.getString(_specKey) || "");
  if (!_sb_force && _prevSpec === _spec) {
    let _msgSame = "§a[前哨專精] §f「" + _op.code + " " + _op.name + "」已完成 " + _meta.zh + " 改裝！";
    if (_sb_pl) _sb_pl.tell(_msgSame);
    return { ok: false, error: "already_specialized", message: _msgSame };
  }

  if (!_sb_force) {
    if (!_sb_pl) return { ok: false, error: "player_required" };
    let _BridgeOs = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (!_BridgeOs.chargePlayerCopper(_sb_pl, 40)) {
      let _msgCost = "§c[信用幣不足] §f專精改裝「" + _meta.zh + "」需 §640 銅幣（4 鐵幣）§f！";
      _sb_pl.tell(_msgCost);
      return { ok: false, error: "insufficient_copper", message: _msgCost };
    }
  }

  let _ox = _op.x;
  let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : Math.floor(_sb_findSurfaceY(_sb_lvl, _ox, _op.z));
  let _oz = _op.z;

  // Clear dedicated quadrant pad (+2..+7, +2..+7) safely so specs can be switched cleanly
  for (let _dx = 2; _dx <= 7; _dx++) {
    for (let _dz = 2; _dz <= 7; _dz++) {
      for (let _dy = 0; _dy <= 5; _dy++) {
        try { _sb_lvl.getBlock(_ox + _dx, _oy + _dy, _oz + _dz).set("minecraft:air"); } catch (_eClrSp) {}
      }
      _sb_safeSetBlock(_sb_lvl, _ox + _dx, _oy - 1, _oz + _dz, "oritech:iron_plating_block", "minecraft:polished_deepslate");
    }
  }

  if (_spec === "bunker") {
    for (let _dx = 3; _dx <= 6; _dx++) {
      for (let _dz = 3; _dz <= 6; _dz++) {
        let _edge = (_dx === 3 || _dx === 6 || _dz === 3 || _dz === 6);
        if (_edge) {
          _sb_safeSetBlock(_sb_lvl, _ox + _dx, _oy, _oz + _dz, "superbwarfare:steel_block", "minecraft:deepslate_bricks");
          _sb_safeSetBlock(_sb_lvl, _ox + _dx, _oy + 1, _oz + _dz, "oritech:carbon_plating_slab", "minecraft:deepslate_brick_slab");
        } else {
          _sb_safeSetBlock(_sb_lvl, _ox + _dx, _oy, _oz + _dz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        }
      }
    }
    _sb_safeSetBlock(_sb_lvl, _ox + 7, _oy, _oz + 4, "spikyspikes:iron_spike", "minecraft:iron_bars");
    _sb_safeSetBlock(_sb_lvl, _ox + 7, _oy, _oz + 5, "spikyspikes:iron_spike", "minecraft:iron_bars");
    _sb_safeSetBlock(_sb_lvl, _ox + 4, _oy, _oz + 7, "spikyspikes:iron_spike", "minecraft:iron_bars");
    _sb_safeSetBlock(_sb_lvl, _ox + 5, _oy, _oz + 7, "spikyspikes:iron_spike", "minecraft:iron_bars");
    try {
      let _TurClsB = _sb_cls("com.entropy.tacz_turrets.turret.TurretEntity");
      let _TurTypeB = _sb_cls("com.entropy.tacz_turrets.turret.TurretType");
      let _BPosB = _sb_cls("net.minecraft.core.BlockPos");
      let _BridgeT = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _tType = (_sb_p.getInt("sb_wall_lv") >= 2) ? _TurTypeB.MODERN : _TurTypeB.SCRAP;
      let _ownerPl = _sb_pl || ((_sb_srv.players && _sb_srv.players.size() > 0) ? _sb_srv.players.get(0) : null);
      if (_ownerPl) {
        let _tur = new _TurClsB(_sb_lvl, new _BPosB(_ox + 4, _oy + 1, _oz + 4), _ownerPl, _tType);
        _sb_lvl.addFreshEntity(_tur);
        let _gunId = (_sb_p.getInt("sb_wall_lv") >= 3) ? "tacz:ak47" : "tacz:glock_17";
        _BridgeT.configureTurretGun(_tur, _gunId, 1);
        _BridgeT.setEntityBool(_tur, "sb_tur_standby", false);
        _BridgeT.setEntityInt(_tur, "sb_tur_dmg_lv", 1);
        let _pOnB = (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_blackout_until") <= Number(_sb_srv.tickCount));
        _BridgeT.applyTurretUpgrades(_tur, 1, 1, _pOnB ? 2000 : 0, !_pOnB, false);
      }
    } catch (_eBnkTur) {}
  } else if (_spec === "medbay") {
    for (let _dx = 3; _dx <= 6; _dx++) {
      for (let _dz = 3; _dz <= 6; _dz++) {
        let _corner = ((_dx === 3 || _dx === 6) && (_dz === 3 || _dz === 6));
        if (_corner) {
          for (let _py = 0; _py <= 2; _py++) {
            _sb_safeSetBlock(_sb_lvl, _ox + _dx, _oy + _py, _oz + _dz, "oritech:machine_frame_block", "minecraft:iron_block");
          }
        }
        _sb_safeSetBlock(_sb_lvl, _ox + _dx, _oy + 3, _oz + _dz, "oritech:iron_plating_slab", "minecraft:polished_deepslate_slab");
      }
    }
    _sb_safeSetBlock(_sb_lvl, _ox + 4, _oy, _oz + 4, "mffs:projector", "minecraft:beacon");
    _sb_safeSetBlock(_sb_lvl, _ox + 5, _oy, _oz + 4, "mffs:fortron_capacitor", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _ox + 4, _oy + 2, _oz + 5, "minecraft:sea_lantern", "minecraft:glowstone");
    _sb_safeSetBlock(_sb_lvl, _ox + 5, _oy + 2, _oz + 5, "minecraft:sea_lantern", "minecraft:glowstone");
  } else if (_spec === "ae2_hub") {
    _sb_safeSetBlock(_sb_lvl, _ox + 4, _oy, _oz + 4, "ae2:controller", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _ox + 5, _oy, _oz + 4, "ae2:fluix_block", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _ox + 4, _oy + 1, _oz + 4, "ae2:crafting_terminal", "minecraft:sea_lantern");
    _sb_safeSetBlock(_sb_lvl, _ox + 5, _oy + 1, _oz + 4, "tempad:timedoor_projector", "minecraft:crying_obsidian");
    _sb_safeSetBlock(_sb_lvl, _ox + 4, _oy + 2, _oz + 4, "celestech:star_radar", "minecraft:sea_lantern");
  }

  _sb_p.putString(_specKey, _spec);
  if (typeof _sb_syncWorldWaypoints === "function") {
    _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
  }
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _ox + " " + _oy + " " + _oz + " 0.9 1.2");
  let _msgOk = _meta.color + "§l[前哨專精落成！] §f據點「§e" + _op.code + " " + _op.name + "§f」已改裝為【" + _meta.zh + "】— " + _meta.desc + "！";
  _sb_srv.tell(_msgOk);
  return { ok: true, idx: _op.idx, spec: _spec, title: _meta.zh, message: _msgOk };
}

function _sb_tickSpecializedOutposts(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return 0;
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];
  if (!_ops || _ops.length === 0) return 0;

  let _Pos = _sb_v35Cls("net.minecraft.core.BlockPos");
  let _AABB = _sb_v35Cls("net.minecraft.world.phys.AABB");
  let _MobEff = _sb_v35Cls("net.minecraft.world.effect.MobEffectInstance");
  let _MobEffs = _sb_v35Cls("net.minecraft.world.effect.MobEffects");
  let _powered = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _ticks = 0;

  for (let _i = 0; _i < _ops.length; _i++) {
    let _op = _ops[_i];
    if (_op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) continue;
    let _spec = String(_sb_p.getString("sb_wf_spec_" + _op.idx) || "");
    if (!_spec) continue;
    if (!_sb_lvl.isLoaded(new _Pos(_op.x, 64, _op.z))) continue;
    let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : 64;

    if (_spec === "medbay") {
      try {
        let _HPm = _sb_v35Cls("com.starfall.bridge.StarfallServerHotpaths");
        let _mRes = _HPm.tickMedbayOutpost(_sb_lvl, _op.x, _oy, _op.z, Number(_sb_tick));
        if (_mRes && _mRes.length >= 2) {
          _ticks += Number(_mRes[0]);
          let _vRep = Number(_mRes[1]);
          if (_vRep > 0) {
            _sb_p.putInt("sb_medbay_veh_repairs", _sb_p.getInt("sb_medbay_veh_repairs") + _vRep);
          }
          continue;
        }
      } catch (_eJavaMed) {}
      let _box = new _AABB(_op.x - 18, _oy - 6, _op.z - 18, _op.x + 18, _oy + 12, _op.z + 18);
      let _ents = _sb_lvl.getEntitiesWithin(_box);
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e || !_e.isAlive()) continue;
        let _et = String(_e.type || "");
        if (_et === "minecraft:player" || (typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_e))) {
          try { _e.addEffect(new _MobEff(_MobEffs.REGENERATION, 60, 0, true, false)); } catch (_eRg) {}
          if (_et === "minecraft:player" && _sb_tick % 1200 === 0) {
            try {
              if (_e.inventory && Number(_e.inventory.count("superbwarfare:armor_plate")) === 0) {
                _e.give(Item.of("superbwarfare:armor_plate", 1));
                _e.tell("§a[前哨醫護站] §f戰地補充 §e防彈板×1§f！");
              }
            } catch (_eMedPl) {}
          }
          _ticks++;
        } else if (_et.indexOf("superbwarfare:") === 0 && typeof _e.getMaxHealth === "function") {
          let _didV = false;
          try {
            let _ch = Number(_e.getHealth()), _mh = Number(_e.getMaxHealth());
            if (_mh > 0 && _ch > 0 && _ch < _mh) {
              _e.setHealth(Math.min(_mh, _ch + Math.max(4.0, _mh * 0.12)));
              _didV = true;
            }
            if (typeof _e.hasEnergyStorage === "function" && _e.hasEnergyStorage() && typeof _e.setEnergy === "function" && typeof _e.getMaxEnergy === "function") {
              _e.setEnergy(_e.getMaxEnergy());
            }
          } catch (_eMedVeh) {}
          if (_didV) {
            _sb_p.putInt("sb_medbay_veh_repairs", _sb_p.getInt("sb_medbay_veh_repairs") + 1);
            _ticks++;
          }
        }
      }
    } else if (_spec === "ae2_hub" && _powered && _sb_tick % 200 === 0) {
      let _pls = _sb_srv.players;
      if (_pls) {
        for (let _pi = 0; _pi < _pls.size(); _pi++) {
          let _pl = _pls.get(_pi);
          if (!_pl || !_pl.isAlive() || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
          if ((Math.pow(Number(_pl.x) - _op.x, 2) + Math.pow(Number(_pl.z) - _op.z, 2)) <= (18 * 18)) {
            try {
              let _VA = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
              let _cals = (typeof _sb_resolvePlayerGunCalibers === "function") ? _sb_resolvePlayerGunCalibers(_pl) : ["tacz:9mm"];
              let _cal = _cals[0] || "tacz:9mm";
              if (Number(_VA.getAmmo(_pl, _cal)) < 192) {
                _VA.addAmmo(_pl, _cal, 16);
                _VA.syncPlayer(_pl);
                _ticks++;
              }
            } catch (_eHubA) {}
          }
        }
      }
    }
  }
  return _ticks;
}

function _sb_cmdVehicleRearm(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context", serviced: 0 };
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _sx = _sb_pl ? Number(_sb_pl.x) : (_cx + 14);
  let _sy = _sb_pl ? Number(_sb_pl.y) : _cy;
  let _sz = _sb_pl ? Number(_sb_pl.z) : (_cz + 35);

  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _box = new _AABB(_sx - 14, _sy - 6, _sz - 14, _sx + 14, _sy + 10, _sz + 14);
  let _ents = _sb_lvl.getEntitiesWithin(_box);
  let _vehicles = [];
  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    let _et = String(_e.type || "");
    if (_et.indexOf("superbwarfare:") === 0 && typeof _e.getMaxHealth === "function") {
      _vehicles.push(_e);
    }
  }
  if (_vehicles.length === 0) {
    let _msgNone = "§e[載具野戰整補] §f附近 14m 內沒有 Superb Warfare 裝甲載具或砲座。";
    if (_sb_pl) _sb_pl.tell(_msgNone);
    return { ok: false, error: "no_vehicle_nearby", serviced: 0, message: _msgNone };
  }
  if (!_sb_force && _sb_pl) {
    let _BridgeV = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (!_BridgeV.chargePlayerCopper(_sb_pl, 20)) {
      let _msgNoC = "§c[信用幣不足] §f野戰快速維修＋充能載具需 §620 銅幣（2 鐵幣）§f！";
      _sb_pl.tell(_msgNoC);
      return { ok: false, error: "insufficient_copper", serviced: 0, message: _msgNoC };
    }
  }

  let _serviced = 0;
  for (let _vi = 0; _vi < _vehicles.length; _vi++) {
    let _v = _vehicles[_vi];
    try {
      let _mh = Number(_v.getMaxHealth());
      if (_mh > 0) _v.setHealth(_mh);
      if (typeof _v.setRepairCoolDown === "function") _v.setRepairCoolDown(0);
      if (typeof _v.hasEnergyStorage === "function" && _v.hasEnergyStorage() && typeof _v.setEnergy === "function" && typeof _v.getMaxEnergy === "function") {
        _v.setEnergy(_v.getMaxEnergy());
      }
      _serviced++;
    } catch (_eVfx) {}
  }
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sx.toFixed(1) + " " + _sy.toFixed(1) + " " + _sz.toFixed(1) + " 0.8 1.4");
  _sb_srv.runCommandSilent("particle minecraft:electric_spark " + _sx.toFixed(1) + " " + (_sy + 1.0).toFixed(1) + " " + _sz.toFixed(1) + " 1.5 0.6 1.5 0.08 18 force");
  let _msgOk = "§a[載具野戰整補] §f已完成 §e" + _serviced + " 台載具§f 的裝甲滿血修補與電池滿能充能！";
  if (_sb_pl) _sb_pl.tell(_msgOk);
  else _sb_srv.tell(_msgOk);
  return { ok: true, serviced: _serviced, message: _msgOk };
}

function _sb_spawnAntiArmorTrooper(_sb_lvl, _sb_x, _sb_y, _sb_z, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl) return null;
  try {
    let _m = _sb_lvl.createEntity("minecraft:pillager");
    if (!_m) _m = _sb_lvl.createEntity("minecraft:zombie");
    if (!_m) return null;
    if (!_sb_safeSetEntityPos(_m, _sb_x + 0.5, _sb_y, _sb_z + 0.5)) return null;
    _m.addTag("sb_anti_armor");
    _m.addTag("sb_lane_enemy");
    let _Comp = _sb_cls("net.minecraft.network.chat.Component");
    _m.setCustomName(_Comp.literal("§4§l[反裝甲火箭兵]"));
    _m.setCustomNameVisible(true);
    _m.spawn();
    try {
      let _Hand = _sb_cls("net.minecraft.world.InteractionHand");
      let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
      let _rpg = Item.of("superbwarfare:rpg", 1);
      if (_rpg && !_rpg.isEmpty()) _m.setItemInHand(_Hand.MAIN_HAND, _rpg);
      _m.setItemSlot(_EqSlot.HEAD, Item.of("minecraft:diamond_helmet"));
      _m.setItemSlot(_EqSlot.CHEST, Item.of("minecraft:iron_chestplate"));
      _m.setItemSlot(_EqSlot.LEGS, Item.of("minecraft:iron_leggings"));
      let _Attr = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
      let _hpA = _m.getAttribute(_Attr.MAX_HEALTH);
      if (_hpA) { _hpA.setBaseValue(46.0); _m.setHealth(46.0); }
    } catch (_eAaEq) {}
    return _m;
  } catch (_eAa) {
    return null;
  }
}

function _sb_tickAntiArmorTroopers(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { troopers: 0, locks: 0, shots: 0 };
  let _force = Boolean(_sb_force);
  if (!_force && (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory"))) {
    return { troopers: 0, locks: 0, shots: 0 };
  }

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  try {
    let _HP = _sb_v35Cls("com.starfall.bridge.StarfallServerHotpaths");
    let _resAa = _HP.tickAntiArmorTroopers(_sb_lvl, _cx, _cy, _cz, Number(_sb_tick), _force);
    if (_resAa && _resAa.length >= 3) {
      return { troopers: Number(_resAa[0]), locks: Number(_resAa[1]), shots: Number(_resAa[2]) };
    }
  } catch (_eJavaAa) {}

  let _AABB = _sb_v35Cls("net.minecraft.world.phys.AABB");
  let _seenIds = {};
  let _troopersList = [];
  let _collectBox = function (_bx, _by, _bz, _rx, _ry) {
    let _box = new _AABB(_bx - _rx, _by - _ry, _bz - _rx, _bx + _rx, _by + _ry, _bz + _rx);
    let _ents = _sb_lvl.getEntitiesWithin(_box);
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (!_e || !_e.isAlive() || !_e.tags || !_e.tags.contains("sb_anti_armor")) continue;
      let _id = Number(_e.id);
      if (_seenIds[_id]) continue;
      _seenIds[_id] = true;
      _troopersList.push(_e);
    }
  };
  _collectBox(_cx, _cy, _cz, 96, 48);
  let _pls = _sb_srv.players;
  if (_pls) {
    for (let _pi = 0; _pi < _pls.size(); _pi++) {
      let _pl = _pls.get(_pi);
      if (_pl && _pl.isAlive() && String(_pl.level.dimension) === "minecraft:overworld") {
        _collectBox(Number(_pl.x), Number(_pl.y), Number(_pl.z), 36, 24);
      }
    }
  }

  let _locks = 0;
  let _shots = 0;
  for (let _ti = 0; _ti < _troopersList.length; _ti++) {
    let _tr = _troopersList[_ti];
    let _tx = Number(_tr.x), _ty = Number(_tr.y), _tz = Number(_tr.z);
    if (!isFinite(_tx) || !isFinite(_ty) || !isFinite(_tz)) continue;

    let _tData = _tr.persistentData;
    if (!_force && _tData.getInt("sb_aa_cd_tick") > _sb_tick) continue;

    // Prioritize Superb Warfare vehicles within 28m, fallback to survival players within 24m
    let _target = null;
    let _bestD2 = 28 * 28;
    let _scanBox = new _AABB(_tx - 28, _ty - 12, _tz - 28, _tx + 28, _ty + 16, _tz + 28);
    let _nearEnts = _sb_lvl.getEntitiesWithin(_scanBox);
    for (let _ni = 0; _ni < _nearEnts.size(); _ni++) {
      let _cand = _nearEnts.get(_ni);
      if (!_cand || !_cand.isAlive()) continue;
      let _ct = String(_cand.type || "");
      if (_ct.indexOf("superbwarfare:") === 0 && typeof _cand.getMaxHealth === "function") {
        let _d2 = Math.pow(Number(_cand.x) - _tx, 2) + Math.pow(Number(_cand.z) - _tz, 2);
        if (_d2 <= _bestD2) {
          _bestD2 = _d2;
          _target = _cand;
        }
      }
    }
    if (!_target && _pls) {
      let _bestP2 = 24 * 24;
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (!_pl || !_pl.isAlive() || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _d2 = Math.pow(Number(_pl.x) - _tx, 2) + Math.pow(Number(_pl.z) - _tz, 2);
        if (_d2 <= _bestP2) {
          _bestP2 = _d2;
          _target = _pl;
        }
      }
    }
    if (!_target) {
      _tData.putInt("sb_aa_lock_tick", 0);
      continue;
    }

    let _kx = Number(_target.x), _ky = Number(_target.y) + 1.0, _kz = Number(_target.z);
    let _lockUntil = _tData.getInt("sb_aa_lock_tick");
    if (!_force && _lockUntil === 0) {
      _tData.putInt("sb_aa_lock_tick", _sb_tick + 40);
      _locks++;
      for (let _step = 1; _step <= 6; _step++) {
        let _f = _step / 6.0;
        let _px = _tx + (_kx - _tx) * _f;
        let _py = (_ty + 1.4) + (_ky - (_ty + 1.4)) * _f;
        let _pz = _tz + (_kz - _tz) * _f;
        _sb_srv.runCommandSilent("particle minecraft:flame " + _px.toFixed(2) + " " + _py.toFixed(2) + " " + _pz.toFixed(2) + " 0.05 0.05 0.05 0.001 2 force");
      }
      _sb_srv.runCommandSilent("playsound minecraft:block.note_block.pling master @a " + _tx.toFixed(1) + " " + _ty.toFixed(1) + " " + _tz.toFixed(1) + " 1.0 1.8");
      if (_pls) {
        for (let _pi = 0; _pi < _pls.size(); _pi++) {
          let _pl = _pls.get(_pi);
          if (_pl && _pl.isAlive() && (Math.pow(Number(_pl.x) - _tx, 2) + Math.pow(Number(_pl.z) - _tz, 2)) <= (24 * 24)) {
            _sb_emitAlert(_sb_srv, _sb_p, "warn", "§c[反裝甲警報] §f敵方火箭兵已鎖定載具／防線（2 秒後發射）！", _pl);
          }
        }
      }
      continue;
    }

    if (_force || _sb_tick >= _lockUntil) {
      _tData.putInt("sb_aa_lock_tick", 0);
      _tData.putInt("sb_aa_cd_tick", _sb_tick + 120);
      _shots++;

      for (let _step = 1; _step <= 8; _step++) {
        let _f = _step / 8.0;
        let _px = _tx + (_kx - _tx) * _f;
        let _py = (_ty + 1.4) + (_ky - (_ty + 1.4)) * _f;
        let _pz = _tz + (_kz - _tz) * _f;
        _sb_srv.runCommandSilent("particle minecraft:large_smoke " + _px.toFixed(2) + " " + _py.toFixed(2) + " " + _pz.toFixed(2) + " 0.1 0.1 0.1 0.01 2 force");
        _sb_srv.runCommandSilent("particle minecraft:flame " + _px.toFixed(2) + " " + _py.toFixed(2) + " " + _pz.toFixed(2) + " 0.08 0.08 0.08 0.01 2 force");
      }
      _sb_srv.runCommandSilent("particle minecraft:explosion " + _kx.toFixed(2) + " " + _ky.toFixed(2) + " " + _kz.toFixed(2) + " 0.4 0.4 0.4 0.05 4 force");
      _sb_srv.runCommandSilent("playsound minecraft:entity.generic.explode master @a " + _kx.toFixed(1) + " " + _ky.toFixed(1) + " " + _kz.toFixed(1) + " 1.1 0.9");

      // Controlled splash damage (no block destruction)
      let _impBox = new _AABB(_kx - 4, _ky - 3, _kz - 4, _kx + 4, _ky + 3, _kz + 4);
      let _impEnts = _sb_lvl.getEntitiesWithin(_impBox);
      for (let _ii = 0; _ii < _impEnts.size(); _ii++) {
        let _ie = _impEnts.get(_ii);
        if (!_ie || !_ie.isAlive()) continue;
        let _iet = String(_ie.type || "");
        let _distImp = Math.hypot(Number(_ie.x) - _kx, Number(_ie.z) - _kz);
        if (_iet.indexOf("superbwarfare:") === 0 && typeof _ie.getMaxHealth === "function" && _distImp <= 4.0) {
          _ie.attack(_sb_lvl.damageSources().explosion(_tr, _tr), 28.0);
        } else if (_ie.isPlayer && _ie.isPlayer() && !_ie.isSpectator() && !_ie.isCreative() && _distImp <= 3.0) {
          _ie.attack(_sb_lvl.damageSources().explosion(_tr, _tr), 6.5);
        }
      }
    }
  }
  return { troopers: _troopersList.length, locks: _locks, shots: _shots };
}

function _sb_launchIncomingMissile(_sb_srv, _sb_lvl, _sb_p, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _nowTick = Number(_sb_srv.tickCount);
  if (!_sb_force && _sb_p.getBoolean("sb_missile_active")) {
    return { ok: false, error: "missile_already_in_flight" };
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wlv = Math.max(1, _sb_p.getInt("sb_wall_lv"));
  let _r = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(_wlv) : 22;
  let _dirs = (typeof _sb_getNightAttackDirs === "function") ? _sb_getNightAttackDirs(_sb_p, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1, _sb_srv, false) : ["north"];
  let _dir = (_dirs && _dirs.length > 0) ? _dirs[0] : "north";
  let _tx = _cx + (_dir === "east" ? _r : (_dir === "west" ? -_r : 0));
  let _tz = _cz + (_dir === "south" ? _r : (_dir === "north" ? -_r : 0));

  _sb_p.putBoolean("sb_missile_active", true);
  _sb_p.putInt("sb_missile_eta_tick", _nowTick + (_sb_force ? 20 : 200));
  _sb_p.putInt("sb_missile_tx", _tx);
  _sb_p.putInt("sb_missile_ty", _cy + 2);
  _sb_p.putInt("sb_missile_tz", _tz);
  _sb_p.putString("sb_missile_dir", _dir);

  _sb_srv.runCommandSilent("playsound minecraft:block.note_block.bell master @a " + _cx + " " + _cy + " " + _cz + " 1.4 0.65");
  let _msg = "§4§l[Ballistix 空襲預警！] §f偵測到敵方戰術導彈鎖定 §e" + _dir.toUpperCase() + " 門防區 (" + _tx + ", " + _tz + ")§f，預計 " + (_sb_force ? 1 : 10) + " 秒後抵達！（MFFS 護盾或砲塔網路 Lv2+ 可自動防空攔截）";
  _sb_emitAlert(_sb_srv, _sb_p, "warn", _msg);
  return { ok: true, dir: _dir, tx: _tx, tz: _tz, etaTick: _sb_p.getInt("sb_missile_eta_tick"), message: _msg };
}

function _sb_tickIncomingMissiles(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return 0;

  let _dayNum = Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1;
  let _tod = Number(_sb_lvl.dayTime()) % 24000;
  let _isNight = (_tod >= 12500);

  if (_isNight && _dayNum >= 6 && !_sb_p.getBoolean("sb_missile_active") && _sb_p.getInt("sb_missile_last_day") !== _dayNum && _tod >= 14500) {
    _sb_p.putInt("sb_missile_last_day", _dayNum);
    if (Math.random() < 0.45) {
      _sb_launchIncomingMissile(_sb_srv, _sb_lvl, _sb_p, false);
    }
  }

  if (!_sb_p.getBoolean("sb_missile_active")) return 0;
  let _eta = _sb_p.getInt("sb_missile_eta_tick");
  let _tx = _sb_p.getInt("sb_missile_tx");
  let _ty = _sb_p.getInt("sb_missile_ty");
  let _tz = _sb_p.getInt("sb_missile_tz");
  let _dir = String(_sb_p.getString("sb_missile_dir") || "north");
  let _remT = Math.max(0, _eta - _sb_tick);

  if (_remT > 0) {
    let _arcY = _ty + Math.min(48, Math.round(_remT * 0.25));
    _sb_srv.runCommandSilent("particle minecraft:flame " + (_tx + 0.5) + " " + _arcY + " " + (_tz + 0.5) + " 0.4 0.8 0.4 0.05 14 force");
    _sb_srv.runCommandSilent("particle minecraft:large_smoke " + (_tx + 0.5) + " " + (_arcY + 2) + " " + (_tz + 0.5) + " 0.5 0.6 0.5 0.02 8 force");
    return 1;
  }

  _sb_p.putBoolean("sb_missile_active", false);
  let _powerOn = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _hasMffs = (_sb_p.getInt("sb_mffs_shield_hp") > 0);
  let _hasAaTurret = (_sb_p.getInt("sb_turret_lv") >= 2);
  let _hasBallistixAa = false;
  try {
    let _cx = _sb_p.getInt("sb_core_x"), _cy = _sb_p.getInt("sb_core_y"), _cz = _sb_p.getInt("sb_core_z");
    for (let _dx = -16; _dx <= 16 && !_hasBallistixAa; _dx += 4) {
      for (let _dz = -16; _dz <= 16 && !_hasBallistixAa; _dz += 4) {
        let _bid = String(_sb_lvl.getBlock(_cx + _dx, _cy + 2, _cz + _dz).id || "");
        if (_bid === "ballistix:ciwsturret" || _bid === "ballistix:laserturret") _hasBallistixAa = true;
      }
    }
  } catch (_eAaScan) {}

  if (_powerOn && (_hasMffs || _hasAaTurret || _hasBallistixAa)) {
    let _ic = _sb_p.getInt("sb_missiles_intercepted") + 1;
    _sb_p.putInt("sb_missiles_intercepted", _ic);
    let _burstY = _ty + 18;
    _sb_srv.runCommandSilent("particle minecraft:firework " + (_tx + 0.5) + " " + _burstY + " " + (_tz + 0.5) + " 2.5 2.5 2.5 0.15 48 force");
    _sb_srv.runCommandSilent("playsound minecraft:entity.firework_rocket.blast master @a " + _tx + " " + _burstY + " " + _tz + " 1.4 0.9");
    _sb_emitAlert(_sb_srv, _sb_p, "info", "§b§l[防空系統攔截成功！] §f敵方飛彈在 §e" + _dir.toUpperCase() + " 門上空§f被 " + (_hasMffs ? "MFFS 防護盾" : "砲塔防空網") + " 擊落（累計攔截 §a" + _ic + " 發§f）！");
  } else {
    _sb_srv.runCommandSilent("particle minecraft:explosion_emitter " + (_tx + 0.5) + " " + (_ty + 1) + " " + (_tz + 0.5) + " 1 1 1 0.1 2 force");
    _sb_srv.runCommandSilent("playsound minecraft:entity.generic.explode master @a " + _tx + " " + _ty + " " + _tz + " 1.4 0.7");
    if (_sb_p.getInt("sb_wall_lv") >= 1 && typeof _sb_damageBaseGate === "function") {
      _sb_damageBaseGate(_sb_srv, _sb_lvl, _sb_p, _dir, 140, _sb_tick);
    }
    _sb_emitAlert(_sb_srv, _sb_p, "crit", "§c§l[飛彈命中防線！] §f因缺乏在線防空電力／護盾，§e" + _dir.toUpperCase() + " 城門§f遭受飛彈衝擊受損！");
  }
  if (typeof _sb_pushTelemetryAll === "function") _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return 2;
}

function _sb_activateBackupBattery(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _force = Boolean(_sb_force);
  let _paid = _force ? "force" : "";
  if (!_force) {
    let _cands = ["oritech:basic_battery", "celestech:battery_cell_1"];
    for (let _i = 0; _i < _cands.length && !_paid; _i++) {
      let _st = Item.of(_cands[_i], 1);
      if (!_st || _st.isEmpty()) continue;
      if (typeof _sb_ae2CountItem === "function" && _sb_ae2CountItem(_sb_lvl, _sb_p, _st) >= 1) {
        if (_sb_ae2ConsumeItem(_sb_lvl, _sb_p, _st, 1) >= 1) _paid = "ae2_" + _cands[_i];
      }
      if (!_paid && _sb_pl && typeof _sb_countMatchingItem === "function" && _sb_countMatchingItem(_sb_pl, _st) >= 1) {
        _sb_consumeMatchingItem(_sb_pl, _st, 1);
        _paid = "bag_" + _cands[_i];
      }
    }
    if (!_paid && _sb_pl) {
      let _BridgeBat = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      if (_BridgeBat.chargePlayerCopper(_sb_pl, 15)) {
        _paid = "copper_15";
      }
    }
    if (!_paid) {
      let _err = "§c[備用電池] §f需要 §boritech:basic_battery / celestech:battery_cell_1 ×1§f 或 §615 銅幣§f 啟動緊急穩壓！";
      if (_sb_pl) _sb_pl.tell(_err);
      return { ok: false, error: "insufficient_battery_or_copper", message: _err };
    }
  }

  let _nowTick = Number(_sb_srv.tickCount);
  _sb_p.putInt("sb_battery_backup_until", _nowTick + 2400);
  _sb_p.putBoolean("sb_ion_brownout", false);
  let _cx = _sb_p.getInt("sb_core_x"), _cy = _sb_p.getInt("sb_core_y"), _cz = _sb_p.getInt("sb_core_z");
  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + _cx + " " + _cy + " " + _cz + " 0.9 1.3");
  let _msg = "§b§l[備用電池組併網穩壓！] §f已啟用 120 秒緊急儲能穩壓（離子風暴降載已解除，砲塔恢復 100% 出力）！";
  _sb_srv.tell(_msg);
  if (typeof _sb_pushTelemetryAll === "function") _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return { ok: true, paid: _paid, backupUntil: _nowTick + 2400, ionBrownout: false, message: _msg };
}

function _sb_tickWeatherPowerStrategy(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _wState = String(_sb_p.getString("sb_weather_state") || "calm");
  let _hasShield = Boolean(_sb_p.getBoolean("sb_ct_weather_shield") && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _hasBackup = (_sb_p.getInt("sb_battery_backup_until") > _sb_tick);

  if (_wState === "thunder_strike" && !_hasShield && !_hasBackup) {
    if (!_sb_p.getBoolean("sb_ion_brownout")) {
      _sb_p.putBoolean("sb_ion_brownout", true);
      _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e§l[離子風暴壓降警告！] §f電網受強電磁干擾，砲塔供電暫降至 §c25%§f！請用戰術手機「§b備用電池穩壓§f」或 §b/bastion power battery§f（亦可用 CelesTech 氣象護盾免疫）！");
    }
  } else if (_sb_p.getBoolean("sb_ion_brownout")) {
    _sb_p.putBoolean("sb_ion_brownout", false);
    _sb_emitAlert(_sb_srv, _sb_p, "info", "§a[電網穩壓恢復] §f離子干擾已解除，砲塔恢復 100% 全額供電。");
  }

  if (_wState === "acid_storm" && !_hasShield && _sb_tick % 200 === 0 && _sb_p.getInt("sb_wall_lv") >= 1) {
    let _glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
    let _maxHp = (typeof _sb_getGateMaxHp === "function") ? _sb_getGateMaxHp(_glv) : 120;
    let _floorHp = Math.floor(_maxHp * 0.2);
    let _dirs = ["north", "south", "west", "east"];
    let _eroded = false;
    for (let _di = 0; _di < _dirs.length; _di++) {
      let _k = "sb_gate_hp_" + _dirs[_di];
      let _cur = _sb_p.contains(_k) ? _sb_p.getInt(_k) : _maxHp;
      if (_cur > _floorHp + 8 && typeof _sb_damageBaseGate === "function") {
        _sb_damageBaseGate(_sb_srv, _sb_lvl, _sb_p, _dirs[_di], 8, _sb_tick);
        _eroded = true;
      }
    }
    if (_eroded && _sb_tick % 600 === 0) {
      _sb_emitAlert(_sb_srv, _sb_p, "warn", "§2[酸雨腐蝕防線] §f未受保護之外圍城門緩慢腐蝕中（解鎖 §bCelesTech 氣象護盾§f 可 100% 免疫）！");
    }
  }
  return Boolean(_sb_p.getBoolean("sb_ion_brownout"));
}

function _sb_tickNightMobClarity(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { alive: 0, relocated: 0, highlighted: 0 };
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) {
    return { alive: 0, relocated: 0, highlighted: 0 };
  }
  let _isNight = (Number(_sb_lvl.dayTime()) % 24000) >= 12000;
  if (!_isNight) return { alive: 0, relocated: 0, highlighted: 0 };

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _quotaCl = _sb_p.getInt("sb_night_quota");
  let _spawnedCl = _sb_p.getInt("sb_night_spawned");
  let _enableRadar = (_quotaCl > 0 && _spawnedCl >= _quotaCl);
  let _wallR = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(_sb_p.getInt("sb_wall_lv")) : 22;
  try {
    let _HP = _sb_v35Cls("com.starfall.bridge.StarfallServerHotpaths");
    let _dirs = (typeof _sb_getNightAttackDirs === "function") ? _sb_getNightAttackDirs(_sb_p, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1, _sb_srv, false) : ["south"];
    let _resCl = _HP.tickNightMobClarity(_sb_lvl, _cx, _cy, _cz, _wallR, _dirs, _enableRadar);
    if (_resCl && _resCl.length >= 5) {
      let _aliveCl = Number(_resCl[0]);
      let _relocCl = Number(_resCl[1]);
      let _hlCl = Number(_resCl[2]);
      if (_enableRadar && _aliveCl >= 1 && _aliveCl <= 6) {
        let _dc = Number(_resCl[3]);
        let _sDir = (_dc === 1) ? "東側" : (_dc === 2 ? "西側" : (_dc === 3 ? "南側" : (_dc === 4 ? "北側" : "基地外圍")));
        let _sDist = Number(_resCl[4]);
        let _lastNotice = _sb_p.getInt("sb_last_stray_radar_tick");
        if (_lastNotice === 0 || (_sb_tick - _lastNotice) >= 200) {
          _sb_p.putInt("sb_last_stray_radar_tick", _sb_tick);
          let _msgCl = (_aliveCl === 1)
            ? ("§b[雷達掃蕩] §f今夜僅剩最後 §e1 隻殘敵§f（位於 §a" + _sDir + " 約 " + _sDist + "m§f，已套用高光掃描）；擊殺後夜襲即提前結束！")
            : ("§b[雷達掃蕩] §f今夜僅剩 §e" + _aliveCl + " 隻殘敵§f（最近目標位於 §a" + _sDir + " 約 " + _sDist + "m§f，已全數套用高光掃描）；清剿後夜襲即提前結束！");
          _sb_emitAlert(_sb_srv, _sb_p, "info", _msgCl);
        }
      }
      return { alive: _aliveCl, relocated: _relocCl, highlighted: _hlCl };
    }
  } catch (_eJavaCl) {}

  let _AABB = _sb_v35Cls("net.minecraft.world.phys.AABB");
  let _MobEffInst = _sb_v35Cls("net.minecraft.world.effect.MobEffectInstance");
  let _MobEffects = _sb_v35Cls("net.minecraft.world.effect.MobEffects");
  let _box = new _AABB(_cx - 96, _cy - 32, _cz - 96, _cx + 96, _cy + 48, _cz + 96);
  let _list = _sb_lvl.getEntitiesWithin(_box);
  let _pls = _sb_srv.players;

  let _raiders = [];
  let _relocated = 0;
  let _highlighted = 0;

  for (let _i = 0; _i < _list.size(); _i++) {
    let _e = _list.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (typeof _sb_isHostileEnemy !== "function" || !_sb_isHostileEnemy(_e)) continue;
    if (typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_e)) continue;
    if (_e.tags && (_e.tags.contains("sb_apex_boss") || _e.tags.contains("sb_citadel_boss") || _e.tags.contains("sb_citadel_aa") || _e.tags.contains("sb_citadel_guard") || _e.tags.contains("sb_lane_enemy") || _e.tags.contains("sb_cap_defender"))) continue;

    let _ex = Number(_e.x), _ey = Number(_e.y), _ez = Number(_e.z);
    if (!isFinite(_ex) || !isFinite(_ey) || !isFinite(_ez)) continue;
    let _distCore = Math.hypot(_ex - _cx, _ez - _cz);
    let _nearPlayer = false;
    if (_pls) {
      for (let _pi = 0; _pi < _pls.size(); _pi++) {
        let _pl = _pls.get(_pi);
        if (_pl && _pl.isAlive() && (Math.pow(Number(_pl.x) - _ex, 2) + Math.pow(Number(_pl.z) - _ez, 2)) <= (32 * 32)) {
          _nearPlayer = true;
          break;
        }
      }
    }

    // Relocate unseen underground/far-trapped night raiders to outer perimeter so zombies don't roar invisibly
    if ((_ey < (_cy - 10) || _distCore > Math.max(68, _wallR + 22)) && !_nearPlayer) {
      let _dirs = (typeof _sb_getNightAttackDirs === "function") ? _sb_getNightAttackDirs(_sb_p, Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1, _sb_srv, false) : ["south"];
      let _pt = (typeof _sb_pickDirectionalCoord === "function") ? _sb_pickDirectionalCoord(_cx, _cz, _wallR + 10, _wallR + 18, _dirs) : { x: _cx + 26, z: _cz + 26 };
      let _py = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_sb_lvl, _pt.x, _pt.z) : _cy;
      if (_sb_safeSetEntityPos(_e, _pt.x + 0.5, _py + 0.2, _pt.z + 0.5)) {
        _relocated++;
      }
    }
    _raiders.push(_e);
  }

  let _quota = _sb_p.getInt("sb_night_quota");
  let _spawned = _sb_p.getInt("sb_night_spawned");
  if (_quota > 0 && _spawned >= _quota && _raiders.length >= 1 && _raiders.length <= 6) {
    let _sampleDir = "基地外圍";
    let _sampleDist = 0;
    let _bestDist = 1e9;
    for (let _ri = 0; _ri < _raiders.length; _ri++) {
      let _re = _raiders[_ri];
      try {
        _re.addEffect(new _MobEffInst(_MobEffects.GLOWING, 140, 0, false, false));
        _highlighted++;
      } catch (_eGlR) {}
      let _dx = Number(_re.x) - _cx;
      let _dz = Number(_re.z) - _cz;
      let _distR = Math.hypot(_dx, _dz);
      if (_distR < _bestDist) {
        _bestDist = _distR;
        _sampleDist = Math.round(_distR);
        _sampleDir = (Math.abs(_dx) >= Math.abs(_dz)) ? (_dx >= 0 ? "東側" : "西側") : (_dz >= 0 ? "南側" : "北側");
      }
    }
    let _lastNotice = _sb_p.getInt("sb_last_stray_radar_tick");
    if (_lastNotice === 0 || (_sb_tick - _lastNotice) >= 200) {
      _sb_p.putInt("sb_last_stray_radar_tick", _sb_tick);
      let _msgJs = (_raiders.length === 1)
        ? ("§b[雷達掃蕩] §f今夜僅剩最後 §e1 隻殘敵§f（位於 §a" + _sampleDir + " 約 " + _sampleDist + "m§f，已套用高光掃描）；擊殺後夜襲即提前結束！")
        : ("§b[雷達掃蕩] §f今夜僅剩 §e" + _raiders.length + " 隻殘敵§f（最近目標位於 §a" + _sampleDir + " 約 " + _sampleDist + "m§f，已全數套用高光掃描）；清剿後夜襲即提前結束！");
      _sb_emitAlert(_sb_srv, _sb_p, "info", _msgJs);
    }
  }
  return { alive: _raiders.length, relocated: _relocated, highlighted: _highlighted };
}

// =============================================================================
// POLL-001 Approved Outpost Upgrades: Garrison Expansion (Lv0..3) & Auto-Resupply (Lv0..3)
// =============================================================================

var _sb_resupplyToastMap = {};

function _sb_resolveFriendlyOutpostForAction(_sb_p, _sb_pl, _sb_opIdxOverride) {
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];
  if (_sb_opIdxOverride !== undefined && _sb_opIdxOverride !== null && Number(_sb_opIdxOverride) >= 0) {
    let _want = Number(_sb_opIdxOverride);
    for (let _i = 0; _i < _ops.length; _i++) {
      if (_ops[_i].idx === _want) return _ops[_i];
    }
    return null;
  }
  return _sb_findNearestFriendlyOutpost(_sb_p, _sb_pl, 28);
}

function _sb_buildOutpostResupplyDepot(_sb_lvl, _ox, _oy, _oz, _lv) {
  if (!_sb_lvl || _lv < 1) return;
  let _baseBlk = (_lv >= 3) ? "oritech:carbon_plating_block" : (_lv === 2 ? "factory_blocks:hazard" : "minecraft:polished_deepslate");
  for (let _dx = -5; _dx <= -4; _dx++) {
    for (let _dz = 4; _dz <= 5; _dz++) {
      for (let _dy = 0; _dy <= 2; _dy++) {
        try { _sb_lvl.getBlock(_ox + _dx, _oy + _dy, _oz + _dz).set("minecraft:air"); } catch (_eClrD) {}
      }
      _sb_safeSetBlock(_sb_lvl, _ox + _dx, _oy - 1, _oz + _dz, _baseBlk, "minecraft:polished_deepslate");
    }
  }
  let _crateBlk = (_lv >= 2) ? "oritech:small_storage_block" : "minecraft:barrel";
  _sb_safeSetBlock(_sb_lvl, _ox - 5, _oy, _oz + 4, _crateBlk, "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _ox - 4, _oy, _oz + 4, _crateBlk, "minecraft:barrel");
  if (_lv === 1) {
    _sb_safeSetBlock(_sb_lvl, _ox - 5, _oy + 1, _oz + 4, "minecraft:torch", "minecraft:torch");
  } else if (_lv === 2) {
    _sb_safeSetBlock(_sb_lvl, _ox - 5, _oy, _oz + 5, "minecraft:sea_lantern", "minecraft:glowstone");
  } else {
    _sb_safeSetBlock(_sb_lvl, _ox - 4, _oy, _oz + 5, "oritech:carbon_plating_block", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _ox - 5, _oy, _oz + 5, "minecraft:beacon", "minecraft:sea_lantern");
    _sb_safeSetBlock(_sb_lvl, _ox - 5, _oy + 1, _oz + 5, "minecraft:sea_lantern", "minecraft:glowstone");
  }
}

function _sb_upgradeOutpostGarrison(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_opIdxOverride, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context", message: "§c缺少執行環境" };
  let _op = _sb_resolveFriendlyOutpostForAction(_sb_p, _sb_pl, _sb_opIdxOverride);
  if (!_op || _op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
    let _msgNo = "§e[駐軍擴編] §f請靠近任一已奪取的我方前哨（28m 內）或指定有效我方據點編號！";
    if (_sb_pl) _sb_pl.tell(_msgNo);
    return { ok: false, error: "not_friendly_outpost", message: _msgNo };
  }
  let _curLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_garrison_lv_" + _op.idx)));
  if (_curLv >= 3) {
    let _msgMax = "§a[駐軍擴編] §f「" + _op.code + " " + _op.name + "」駐軍已達最高 §eLv3/3§f！";
    if (_sb_pl) _sb_pl.tell(_msgMax);
    return { ok: false, error: "already_max", message: _msgMax };
  }
  let _costs = [30, 60, 100];
  let _cost = _costs[_curLv] || 100;
  if (!_sb_force) {
    if (!_sb_pl) return { ok: false, error: "player_required", message: "§c需由玩家支付費用（管理員可加 force）" };
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    if (!_Bridge.chargePlayerCopper(_sb_pl, _cost)) {
      let _msgC = "§c[信用幣不足] §f駐軍擴編 Lv" + (_curLv + 1) + " 需 §6" + _cost + " 銅幣§f！";
      _sb_pl.tell(_msgC);
      return { ok: false, error: "insufficient_copper", message: _msgC };
    }
    try { _VE.sendHudSync(_sb_pl); } catch (_eHsG) {}
  }

  let _nextLv = _curLv + 1;
  _sb_p.putInt("sb_wf_garrison_lv_" + _op.idx, _nextLv);

  let _ox = _op.x;
  let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : Math.floor(_sb_findSurfaceY(_sb_lvl, _ox, _op.z));
  let _oz = _op.z;
  let _spawned = 0;
  if (typeof _sb_spawnLaneUnit === "function") {
    let _reinfTypes = ["recruits:recruit_shieldman", "recruits:crossbowman"];
    let _lbl = (_nextLv >= 2) ? ("§b[前哨精銳駐軍Lv" + _nextLv + " " + _op.code + "]") : ("§a[前哨駐軍Lv1 " + _op.code + "]");
    for (let _ri = 0; _ri < _reinfTypes.length; _ri++) {
      let _u = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, _reinfTypes[_ri], _ox + (_ri === 0 ? -3 : 3), _oy, _oz + 3, true, _lbl, _op.lane, _sb_p, null);
      if (_u) _spawned++;
    }
    if (_nextLv >= 3) {
      let _golem = _sb_spawnLaneUnit(_sb_srv, _sb_lvl, "minecraft:iron_golem", _ox + 3, _oy, _oz - 3, true, "§6[前哨重裝機兵 " + _op.code + "]", _op.lane, _sb_p, null);
      if (_golem) _spawned++;
    }
  }

  if (typeof _sb_syncWorldWaypoints === "function") {
    _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
  }
  _sb_srv.runCommandSilent("playsound minecraft:entity.experience_orb.pickup master @a " + _ox + " " + _oy + " " + _oz + " 0.9 1.2");
  let _bonusTxt = (_nextLv === 1) ? "每波 +1 兵 / 駐軍上限 +2" : (_nextLv === 2 ? "每波 +2 兵 / 駐軍上限 +4（精銳盾弩編制）" : "每波 +3 兵 / 駐軍上限 +6 + 重裝鐵傀儡協防");
  let _msgOk = "§a§l[前哨駐軍擴編 Lv" + _nextLv + "/3] §f據點「§e" + _op.code + " " + _op.name + "§f」" + _bonusTxt + "，已立即增援 §b" + _spawned + " 名守軍§f！";
  _sb_srv.tell(_msgOk);
  return { ok: true, idx: _op.idx, level: _nextLv, spawned: _spawned, message: _msgOk };
}

function _sb_upgradeOutpostResupply(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_opIdxOverride, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context", message: "§c缺少執行環境" };
  let _op = _sb_resolveFriendlyOutpostForAction(_sb_p, _sb_pl, _sb_opIdxOverride);
  if (!_op || _op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
    let _msgNo = "§e[自動補給站] §f請靠近任一已奪取的我方前哨（28m 內）或指定有效我方據點編號！";
    if (_sb_pl) _sb_pl.tell(_msgNo);
    return { ok: false, error: "not_friendly_outpost", message: _msgNo };
  }
  let _curLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_resupply_lv_" + _op.idx)));
  if (_curLv >= 3) {
    let _msgMax = "§a[自動補給站] §f「" + _op.code + " " + _op.name + "」補給站已達最高 §eLv3/3§f！";
    if (_sb_pl) _sb_pl.tell(_msgMax);
    return { ok: false, error: "already_max", message: _msgMax };
  }
  let _costs = [30, 60, 100];
  let _cost = _costs[_curLv] || 100;
  if (!_sb_force) {
    if (!_sb_pl) return { ok: false, error: "player_required", message: "§c需由玩家支付費用（管理員可加 force）" };
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    if (!_Bridge.chargePlayerCopper(_sb_pl, _cost)) {
      let _msgC = "§c[信用幣不足] §f自動補給站 Lv" + (_curLv + 1) + " 需 §6" + _cost + " 銅幣§f！";
      _sb_pl.tell(_msgC);
      return { ok: false, error: "insufficient_copper", message: _msgC };
    }
    try { _VE.sendHudSync(_sb_pl); } catch (_eHsR) {}
  }

  let _nextLv = _curLv + 1;
  _sb_p.putInt("sb_wf_resupply_lv_" + _op.idx, _nextLv);

  let _ox = _op.x;
  let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : Math.floor(_sb_findSurfaceY(_sb_lvl, _ox, _op.z));
  let _oz = _op.z;
  _sb_buildOutpostResupplyDepot(_sb_lvl, _ox, _oy, _oz, _nextLv);

  if (typeof _sb_syncWorldWaypoints === "function") {
    _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
  }
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _ox + " " + _oy + " " + _oz + " 0.9 1.2");
  let _rTxt = (_nextLv === 1) ? "守衛再生I+補箭 / 20s玩家補彈+糧食" : (_nextLv === 2 ? "守衛再生I+抗性I / 12s補彈+防彈板" : "守衛再生II+抗性I / 6s全口徑補彈+防彈板+載具砲塔維修");
  let _msgOk = "§6§l[前哨自動補給站 Lv" + _nextLv + "/3] §f據點「§e" + _op.code + " " + _op.name + "§f」已完工（" + _rTxt + "）！";
  _sb_srv.tell(_msgOk);
  return { ok: true, idx: _op.idx, level: _nextLv, message: _msgOk };
}

function _sb_tickOutpostResupply(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return 0;
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];
  if (!_ops || _ops.length === 0) return 0;

  let _Pos = _sb_v35Cls("net.minecraft.core.BlockPos");
  let _AABB = _sb_v35Cls("net.minecraft.world.phys.AABB");
  let _MobEff = _sb_v35Cls("net.minecraft.world.effect.MobEffectInstance");
  let _MobEffs = _sb_v35Cls("net.minecraft.world.effect.MobEffects");
  let _Bridge = _sb_v35Cls("com.starfall.bridge.StarfallStructurizeBridge");
  let _VA = _sb_v35Cls("com.starfall.bridge.StarfallVirtualAmmo");
  let _tod = Number(_sb_lvl.dayTime()) % 24000;
  let _isNight = (_tod >= 12500);
  let _opsDone = 0;

  for (let _i = 0; _i < _ops.length; _i++) {
    let _op = _ops[_i];
    if (_op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) continue;
    let _rLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_resupply_lv_" + _op.idx)));
    if (_rLv < 1) continue;
    if (!_sb_lvl.isLoaded(new _Pos(_op.x, 64, _op.z))) continue;
    let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : 64;

    // 1. Friendly guard healing & arrow top-up (every 40t within 20m) + Lv3 vehicle/turret repair (every 120t)
    let _doVehTur = (_rLv >= 3 && (_sb_tick % 120 === 0));
    let _scanR = _doVehTur ? 22 : 20;
    let _box = new _AABB(_op.x - _scanR, _oy - 8, _op.z - _scanR, _op.x + _scanR, _oy + 14, _op.z + _scanR);
    let _ents = _sb_lvl.getEntitiesWithin(_box);
    let _hostileNear = false;
    let _arrowItem = Item.of("minecraft:arrow").item;

    for (let _ei = 0; _ei < _ents.size(); _ei++) {
      let _e = _ents.get(_ei);
      if (!_e || !_e.isAlive()) continue;
      let _dx = Number(_e.x) - _op.x, _dz = Number(_e.z) - _op.z;
      let _d2 = _dx * _dx + _dz * _dz;
      let _et = String(_e.type || "");
      if (_d2 <= 484 && _Bridge.isPlayerTurret(_e)) {
        if (_doVehTur && typeof _e.getMaxHealth === "function") {
          try {
            let _th = Number(_e.getHealth()), _tmh = Number(_e.getMaxHealth());
            if (_tmh > 0 && _th > 0 && _th < _tmh) {
              _e.setHealth(Math.min(_tmh, _th + 4.0));
              _opsDone++;
            }
          } catch (_eTrep) {}
        }
      } else if (_d2 <= 400 && typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_e)) {
        try { _e.addEffect(new _MobEff(_MobEffs.REGENERATION, 60, (_rLv >= 3 ? 1 : 0), true, false)); } catch (_eDr) {}
        if (_rLv >= 2) {
          try { _e.addEffect(new _MobEff(_MobEffs.DAMAGE_RESISTANCE, 60, 0, true, false)); } catch (_eDs) {}
        }
        if (_et === "recruits:bowman" || _et === "recruits:crossbowman") {
          try {
            let _eInv = (typeof _e.getInventory === "function") ? _e.getInventory() : null;
            if (_eInv && Number(_eInv.countItem(_arrowItem)) < 16) {
              _eInv.addItem(Item.of("minecraft:arrow", 32));
            }
          } catch (_eAr) {}
        }
        _opsDone++;
      } else if (_doVehTur && _d2 <= 400 && _et.indexOf("superbwarfare:") === 0 && typeof _e.getMaxHealth === "function") {
        let _didVt = false;
        try {
          let _vh = Number(_e.getHealth()), _vmh = Number(_e.getMaxHealth());
          if (_vmh > 0 && _vh > 0 && _vh < _vmh) {
            _e.setHealth(Math.min(_vmh, _vh + Math.max(6.0, _vmh * 0.15)));
            _didVt = true;
          }
          if (typeof _e.hasEnergyStorage === "function" && _e.hasEnergyStorage() && typeof _e.getEnergy === "function" && typeof _e.getMaxEnergy === "function" && typeof _e.setEnergy === "function") {
            let _ce = Number(_e.getEnergy()), _me = Number(_e.getMaxEnergy());
            if (_me > 0 && _ce < _me) {
              _e.setEnergy(Math.min(_me, _ce + Math.max(1, Math.round(_me * 0.15))));
              _didVt = true;
            }
          }
        } catch (_eVrep) {}
        if (_didVt) _opsDone++;
      } else if (_e.tags && (_e.tags.contains("sb_lane_enemy") || _e.tags.contains("sb_cap_defender") || _e.tags.contains("sb_night_raider"))) {
        _hostileNear = true;
      }
    }

    // 2. Player periodic auto-resupply
    let _pInterval = (_rLv === 1) ? 400 : (_rLv === 2 ? 240 : 120);
    if (_sb_tick % _pInterval !== 0) continue;

    let _pls = _sb_srv.players;
    if (!_pls) continue;
    let _ammoAmt = (_rLv === 1) ? 16 : (_rLv === 2 ? 24 : 32);
    let _ammoCap = (_rLv === 1) ? 128 : (_rLv === 2 ? 192 : 256);
    let _plateCap = (_rLv >= 3) ? 4 : 2;

    for (let _pi = 0; _pi < _pls.size(); _pi++) {
      let _pl = _pls.get(_pi);
      if (!_pl || !_pl.isAlive() || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _pdx = Number(_pl.x) - _op.x, _pdz = Number(_pl.z) - _op.z;
      if ((_pdx * _pdx + _pdz * _pdz) > 400 || Math.abs(Number(_pl.y) - _oy) > 10) continue;

      let _parts = [];
      let _cals = (typeof _sb_resolvePlayerGunCalibers === "function") ? _sb_resolvePlayerGunCalibers(_pl) : ["tacz:9mm"];
      let _calCount = (_rLv >= 3) ? _cals.length : 1;
      let _ammoAddedTot = 0;
      for (let _ci = 0; _ci < _calCount; _ci++) {
        let _cal = _cals[_ci] || "tacz:9mm";
        let _curA = Number(_VA.getAmmo(_pl, _cal));
        if (_curA < _ammoCap) {
          let _giveA = Math.min(_ammoAmt, _ammoCap - _curA);
          if (_giveA > 0) {
            _VA.addAmmo(_pl, _cal, _giveA);
            _ammoAddedTot += _giveA;
          }
        }
      }
      if (_ammoAddedTot > 0) {
        try { _VA.syncPlayer(_pl); } catch (_eSyA) {}
        _parts.push("虛擬彈藥 +" + _ammoAddedTot);
        _opsDone++;
      }

      if (_rLv >= 1) {
        try {
          _pl.addEffect(new _MobEff(_MobEffs.REGENERATION, 100, 0, true, false));
          let _foodLv = _pl.getFoodData ? Number(_pl.getFoodData().getFoodLevel()) : 20;
          let _beefCnt = _pl.inventory ? Number(_pl.inventory.count("minecraft:cooked_beef")) : 2;
          if (_foodLv < 16 && _beefCnt < 2 && _pl.inventory && _pl.inventory.getFreeSlot() >= 0) {
            _pl.give(Item.of("minecraft:cooked_beef", 2));
            _parts.push("應急熟牛排 ×2");
            _opsDone++;
          }
        } catch (_eFdR) {}
      }

      if (_rLv >= 2 && _pl.inventory) {
        try {
          let _curPl = Number(_pl.inventory.count("superbwarfare:armor_plate"));
          if (_curPl < _plateCap && _pl.inventory.getFreeSlot() >= 0) {
            _pl.give(Item.of("superbwarfare:armor_plate", 1));
            _parts.push("防彈板 ×1");
            _opsDone++;
          }
        } catch (_ePlR) {}
      }

      if (_rLv >= 3 && (_isNight || _hostileNear)) {
        try { _pl.addEffect(new _MobEff(_MobEffs.ABSORPTION, 160, 0, true, false)); } catch (_eAbR) {}
      }

      if (_parts.length > 0) {
        let _uid = String(_pl.uuid || _pl.scoreboardName || "");
        let _lastT = Number(_sb_resupplyToastMap[_uid] || -9999);
        if ((_sb_tick - _lastT) >= _pInterval) {
          _sb_resupplyToastMap[_uid] = _sb_tick;
          _pl.tell("§6[前哨自動補給 Lv" + _rLv + "｜" + _op.code + "] §f已補充：" + _parts.join("、") + "！");
        }
      }
    }
  }

  if (_opsDone > 0) {
    _sb_p.putInt("sb_wf_resupply_ops", _sb_p.getInt("sb_wf_resupply_ops") + _opsDone);
  }
  return _opsDone;
}

function _sb_cmdOutpostStatus(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_p) return false;
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];
  let _AABB = _sb_v35Cls("net.minecraft.world.phys.AABB");
  let _lines = [];
  for (let _i = 0; _i < _ops.length; _i++) {
    let _op = _ops[_i];
    if (_op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) continue;
    let _gLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_garrison_lv_" + _op.idx)));
    let _rLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_resupply_lv_" + _op.idx)));
    let _spec = String(_sb_p.getString("sb_wf_spec_" + _op.idx) || "");
    let _fort = Boolean(_sb_p.getBoolean("sb_wf_fortified_" + _op.idx));
    let _gCnt = 0;
    try {
      if (_sb_lvl) {
        let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : 64;
        let _ents = _sb_lvl.getEntitiesWithin(new _AABB(_op.x - 36, _oy - 12, _op.z - 36, _op.x + 36, _oy + 20, _op.z + 36));
        for (let _ei = 0; _ei < _ents.size(); _ei++) {
          let _e = _ents.get(_ei);
          if (_e && _e.isAlive() && typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_e)) _gCnt++;
        }
      }
    } catch (_eCntO) {}
    _lines.push("§e" + _op.code + "#" + _op.idx + " " + _op.name + "§7｜§b駐軍Lv" + _gLv + "/3§7｜§6補給Lv" + _rLv + "/3§7｜專精:" + (_spec || "無") + (_fort ? "｜§a已加固" : "") + "｜現場守衛:" + _gCnt);
  }
  if (_lines.length === 0) {
    _sb_replyTarget(_sb_pl || _sb_srv, "§e[前哨總覽] §f目前尚未建成任何我方前哨站。");
    return false;
  }
  _sb_replyTarget(_sb_pl || _sb_srv, "§6[我方前哨升級總覽] 共 " + _lines.length + " 座（可用 /bastion outpost upgrade <garrison|resupply> 或右鍵前哨核心）:\n" + _lines.join("\n"));
  return true;
}
