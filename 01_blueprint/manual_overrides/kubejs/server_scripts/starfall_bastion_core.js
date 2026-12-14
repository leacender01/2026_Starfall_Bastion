// 2026_Starfall_Bastion v0.22.1: 5-Tier Mod Mining Rig Visuals, Missing-Only Upgrade Errors, Fix Iron Door & 2F Balcony & Seed/Bed Drops, No Starter Pickaxe & Global Building Break Protection
// Minimap Waypoint Overhaul & Outpost Titles, Personal Digital Coin HUD + 3D Base Vault, Instant Ammo Merchant HUD
// Auto-Equip Starter Tactical Armor & Zero-Slot Virtual Tactical Ammo Bank (TaCZ DummyAmmo).
// Uses _sb_* prefix to prevent KubeJS 2101 Rhino global variable collisions.

var _SB_CLS_CACHE = {};

function _sb_cls(_name) {
  if (!_SB_CLS_CACHE[_name]) {
    _SB_CLS_CACHE[_name] = Java.loadClass(_name);
  }
  return _SB_CLS_CACHE[_name];
}

var _SB_HOOKS = {
  serverTick: [],
  playerTick: [],
  blockPlaced: [],
  blockBroken: [],
  itemRightClick: [],
  entityDeath: [],
  playerRespawn: [],
  entityMount: [],
  buildRoadSegment: [],
  postHqBuild: [],
  postOutpostBuild: []
};

var _SB_TERMINAL_HANDLERS = {};

var _SB_DIST_CFG = {
  frontlineCorridorHalfWidth: 180,
  roadSpurSnapRadius: 6,
  airdropExpeditionBonusMin: 300,
  airdropExpeditionBonusHigh: 600,
  airdropCitadelClearance: 250,
  campaignRelocateMin: 4200,
  campaignRelocateSpan: 700,
  prepPhaseLockdownRadius: 120,
  prepPhasePullbackRadius: 115
};

function _sb_getDistCfg(_key, _fallback) {
  if (_SB_DIST_CFG && _SB_DIST_CFG[_key] !== undefined) {
    return Number(_SB_DIST_CFG[_key]);
  }
  return Number(_fallback || 0);
}

// Phase 0 prep lockdown radius shared by player pull-back, build ban, spur planner and chat text:
// never smaller than the Master Compound outer wall + 18m (148 + 18 = 166).
function _sb_getPhase0LockRadius(_p) {
  let _outer = 148;
  try { if (_p && _p.contains("sb_base_outer_r")) _outer = Math.max(24, Number(_p.getInt("sb_base_outer_r") || 148)); } catch (_eP0R) {}
  return Math.max(_sb_getDistCfg("prepPhaseLockdownRadius", 120), _outer + 18);
}

function _sb_isFramedTamperTool(_id) {
  let _s = String(_id || "");
  return (
    _s === "framedblocks:framed_wrench" ||
    _s === "framedblocks:framed_screwdriver" ||
    _s === "framedblocks:framed_hammer" ||
    _s === "framedblocks:framed_key" ||
    _s === "framedblocks:framed_blueprint"
  );
}

function _sb_isInsideFriendlyOutpostBounds(_sb_p, _bx, _bz) {
  if (!_sb_p) return false;
  try {
    let _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    let _nodes = _Store ? _Store.getNodesSnapshot() : null;
    if (_nodes && _nodes.size() > 0) {
      for (let _i = 0; _i < _nodes.size(); _i++) {
        let _nd = _nodes.get(_i);
        if (!_nd) continue;
        let _idx = Number(_nd.idx);
        let _owner = _sb_p.contains("sb_wf_owner_" + _idx) ? String(_sb_p.getString("sb_wf_owner_" + _idx)) : String(_nd.defOwner || "enemy");
        if (_owner === "friendly" && Math.hypot(Number(_bx) - Number(_nd.x), Number(_bz) - Number(_nd.z)) <= 28.0) {
          return true;
        }
      }
    }
  } catch (_eOpB) {}
  return false;
}

function _sb_reserveBaseLayoutSlots(_sb_p, _cx, _cy, _cz, _wallR) {
  if (!_sb_p) return null;
  let _r = Math.max(20, Number(_wallR || 20));
  let _lay = (typeof _sb_ensureBaseLayoutJson === "function")
    ? _sb_ensureBaseLayoutJson(_sb_p, _cx, _cy, _cz)
    : null;
  if (!_lay || typeof _lay !== "object") {
    try {
      let _rawL = String(_sb_p.getString("sb_base_layout_json") || "{}");
      if (_rawL && _rawL.charAt(0) === "{") _lay = JSON.parse(_rawL);
    } catch (_eL) {}
    if (!_lay || typeof _lay !== "object") _lay = {};
  }
  _lay.cx = Math.floor(Number(_cx));
  _lay.cy = Math.floor(Number(_cy));
  _lay.cz = Math.floor(Number(_cz));
  if (!_lay.reserved_slots || typeof _lay.reserved_slots !== "object") _lay.reserved_slots = {};
  let _zAnchor = function (_k, _fx, _fz, _fw, _fd) {
    if (typeof _sb_getZoneAnchor === "function") {
      let _za = _sb_getZoneAnchor(_sb_p, _k, _fx, 0, _fz);
      return { x: _za.x, y: _za.y, z: _za.z, w: _fw, d: _fd };
    }
    return { x: _lay.cx + _fx, y: _lay.cy, z: _lay.cz + _fz, w: _fw, d: _fd };
  };
  _lay.reserved_slots.hq_bays = {
    command: _zAnchor("zone_a_core", 0, 0, 17, 17),
    armory: _zAnchor("zone_b_armory", -17, -14, 13, 11),
    medbay: _zAnchor("zone_e_medbay_comms", -17, 15, 13, 11),
    garage: _zAnchor("zone_d_hangar", 17, 15, 15, 13),
    tp_ring: _zAnchor("zone_c_reactor", 18, -13, 11, 9)
  };
  _lay.reserved_slots.hangar_portal_se = { x: _lay.cx + 17, y: _lay.cy, z: _lay.cz + 21, w: 7, h: 4, d: 3 };
  _lay.reserved_slots.b2_elevator_shaft = _zAnchor("b2_elevator", 10, -2, 3, 3);
  if (!_lay.reserved_slots.outpost_bays || typeof _lay.reserved_slots.outpost_bays !== "object") {
    _lay.reserved_slots.outpost_bays = {};
  }
  try { _sb_p.putString("sb_base_layout_json", JSON.stringify(_lay)); } catch (_eSaveL) {}
  return _lay;
}

function _sb_relocateNpcsBeforeBuild(_sb_lvl, _minX, _minY, _minZ, _maxX, _maxY, _maxZ, _safePosOrNull) {
  if (!_sb_lvl) return 0;
  let _x0 = Math.min(Math.floor(Number(_minX)), Math.floor(Number(_maxX)));
  let _y0 = Math.min(Math.floor(Number(_minY)), Math.floor(Number(_maxY)));
  let _z0 = Math.min(Math.floor(Number(_minZ)), Math.floor(Number(_maxZ)));
  let _x1 = Math.max(Math.floor(Number(_minX)), Math.floor(Number(_maxX)));
  let _y1 = Math.max(Math.floor(Number(_minY)), Math.floor(Number(_maxY)));
  let _z1 = Math.max(Math.floor(Number(_minZ)), Math.floor(Number(_maxZ)));
  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _PlayerCls = _sb_cls("net.minecraft.world.entity.player.Player");
  let _box = new _AABB(_x0 - 1, _y0 - 1, _z0 - 1, _x1 + 2, _y1 + 2, _z1 + 2);
  let _ents = _sb_lvl.getEntitiesWithin(_box);
  if (!_ents || _ents.size() === 0) return 0;

  let _safeX = null, _safeY = null, _safeZ = null;
  if (_safePosOrNull) {
    if (typeof _safePosOrNull.getX === "function") {
      _safeX = Number(_safePosOrNull.getX()) + 0.5;
      _safeY = Number(_safePosOrNull.getY());
      _safeZ = Number(_safePosOrNull.getZ()) + 0.5;
    } else if (_safePosOrNull.x !== undefined && _safePosOrNull.z !== undefined) {
      _safeX = Number(_safePosOrNull.x) + 0.5;
      _safeY = Number(_safePosOrNull.y !== undefined ? _safePosOrNull.y : _y0);
      _safeZ = Number(_safePosOrNull.z) + 0.5;
    }
  }

  let _findClearFloorNear = function (_ex, _ey, _ez) {
    if (_safeX !== null) return { x: _safeX, y: _safeY, z: _safeZ };
    let _cx = Math.round((_x0 + _x1) * 0.5);
    let _cz = Math.round((_z0 + _z1) * 0.5);
    let _rad = Math.max(3, Math.ceil(Math.max(_x1 - _x0, _z1 - _z0) * 0.5) + 3);
    let _cands = [
      [_cx, _z1 + 3], [_cx, _z0 - 3], [_x1 + 3, _cz], [_x0 - 3, _cz],
      [_cx + _rad, _cz], [_cx - _rad, _cz], [_cx, _cz + _rad], [_cx, _cz - _rad]
    ];
    for (let _ci = 0; _ci < _cands.length; _ci++) {
      let _tx = Math.floor(_cands[_ci][0]);
      let _tz = Math.floor(_cands[_ci][1]);
      for (let _dy = 2; _dy >= -3; _dy--) {
        let _ty = Math.floor(_ey) + _dy;
        let _b0 = _sb_lvl.getBlock(_tx, _ty, _tz);
        let _b1 = _sb_lvl.getBlock(_tx, _ty + 1, _tz);
        let _below = _sb_lvl.getBlock(_tx, _ty - 1, _tz);
        if (_b0 && _b1 && _below && String(_b0.id) === "minecraft:air" && String(_b1.id) === "minecraft:air" && String(_below.id) !== "minecraft:air") {
          return { x: _tx + 0.5, y: _ty, z: _tz + 0.5 };
        }
      }
    }
    return { x: _x1 + 2.5, y: _y0 + 0.5, z: _z1 + 2.5 };
  };

  let _safeUntil = Number(_sb_lvl.gameTime) + 60;
  let _moved = 0;
  for (let _i = 0; _i < _ents.size(); _i++) {
    let _ent = _ents.get(_i);
    if (!_ent || !_ent.isAlive()) continue;
    let _isPl = (_ent instanceof _PlayerCls);
    if (!_isPl && (_sb_hasEnemyFactionTag(_ent) || !_sb_isFriendlyDefender(_ent))) continue;
    let _dest = _findClearFloorNear(Number(_ent.x), Number(_ent.y), Number(_ent.z));
    try {
      let _epd = _ent.persistentData;
      if (_epd) {
        let _prevSafe = _epd.contains("sb_reloc_safe_until") ? Number(_epd.getLong("sb_reloc_safe_until")) : 0;
        if (_safeUntil > _prevSafe) _epd.putLong("sb_reloc_safe_until", _safeUntil);
      }
      if (typeof _ent.addTag === "function") _ent.addTag("sb_reloc_safe");
      if (typeof _ent.getNavigation === "function" && _ent.getNavigation()) _ent.getNavigation().stop();
      if (_isPl && typeof _ent.teleportTo === "function") {
        _ent.teleportTo(_dest.x, _dest.y, _dest.z);
      } else if (typeof _ent.setPosition === "function") {
        _ent.setPosition(_dest.x, _dest.y, _dest.z);
      }
      if (typeof _ent.resetFallDistance === "function") _ent.resetFallDistance();
      _moved++;
    } catch (_eReloc) {}
  }
  return _moved;
}

function _sb_isInsideBasePolygon(_sb_p, _x, _z) {
  if (!_sb_p) return false;
  try {
    let _raw = String(_sb_p.getString("sb_base_polygon_json") || "");
    if (_raw && _raw.charAt(0) === "[") {
      let _pts = JSON.parse(_raw);
      if (Array.isArray(_pts) && _pts.length >= 3) {
        let _inside = false;
        let _px = Number(_x);
        let _pz = Number(_z);
        for (let _i = 0, _j = _pts.length - 1; _i < _pts.length; _j = _i++) {
          let _xi = Number(_pts[_i][0]), _zi = Number(_pts[_i][1]);
          let _xj = Number(_pts[_j][0]), _zj = Number(_pts[_j][1]);
          let _intersect = ((_zi > _pz) !== (_zj > _pz)) && (_px < (_xj - _xi) * (_pz - _zi) / ((_zj - _zi) || 1e-9) + _xi);
          if (_intersect) _inside = !_inside;
        }
        return _inside;
      }
    }
  } catch (_ePoly) {}
  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _r = Math.max(24, _sb_getWallRadius(_sb_p.getInt("sb_wall_lv")) || 26);
  return Math.abs(Number(_x) - _cx) <= _r && Math.abs(Number(_z) - _cz) <= _r;
}

function _sb_getBaseTerraceY(_sb_p, _x, _z) {
  if (!_sb_p) return 64;
  try {
    let _raw = String(_sb_p.getString("sb_base_terraces_json") || "");
    if (_raw && _raw.charAt(0) === "[") {
      let _zones = JSON.parse(_raw);
      if (Array.isArray(_zones)) {
        for (let _i = 0; _i < _zones.length; _i++) {
          let _zn = _zones[_i];
          if (!_zn) continue;
          if (_x >= Number(_zn.minX) && _x <= Number(_zn.maxX) && _z >= Number(_zn.minZ) && _z <= Number(_zn.maxZ)) {
            return Math.floor(Number(_zn.terrace_y !== undefined ? _zn.terrace_y : (_zn.y !== undefined ? _zn.y : _sb_p.getInt("sb_core_y"))));
          }
        }
      }
    }
  } catch (_eTer) {}
  return _sb_p.getInt("sb_core_y") || 64;
}

function _sb_getEmergencyReserve(_sb_p) {
  if (!_sb_p) return 0;
  return Math.max(0, Number(_sb_p.getLong("sb_emergency_reserve_copper") || 0));
}

function _sb_getUnifiedVaultCopper(_sb_srvOrNull, _sb_p) {
  let _srv = _sb_srvOrNull || ((typeof _sb_getServerSafe === "function") ? _sb_getServerSafe() : null);
  try {
    if (_srv) {
      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      if (_VE) return Math.max(0, Number(_VE.getVaultBalance(_srv) || 0));
    }
  } catch (_eUvG) {}
  if (!_sb_p) return 0;
  return Math.max(0, Number(_sb_p.getLong("sb_team_copper") || 0));
}

function _sb_setUnifiedVaultCopper(_sb_srvOrNull, _sb_p, _val) {
  let _clamped = Math.max(0, Math.floor(Number(_val || 0)));
  let _srv = _sb_srvOrNull || ((typeof _sb_getServerSafe === "function") ? _sb_getServerSafe() : null);
  try {
    if (_srv) {
      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      if (_VE) {
        _VE.setVaultBalance(_srv, _clamped);
        _VE.broadcastHudSync(_srv);
        return _clamped;
      }
    }
  } catch (_eUvS) {}
  if (_sb_p) _sb_p.putLong("sb_team_copper", _clamped);
  return _clamped;
}

function _sb_spendTeamOrReserve(_sb_p, _amount, _allowReserve) {
  let _amt = Math.max(0, Math.floor(Number(_amount || 0)));
  if (!_sb_p || _amt <= 0) return true;
  let _team = _sb_getUnifiedVaultCopper(null, _sb_p);
  let _res = _allowReserve ? _sb_getEmergencyReserve(_sb_p) : 0;
  if (_team + _res < _amt) return false;
  if (_team >= _amt) {
    _sb_setUnifiedVaultCopper(null, _sb_p, _team - _amt);
  } else {
    let _rem = _amt - _team;
    _sb_setUnifiedVaultCopper(null, _sb_p, 0);
    _sb_p.putLong("sb_emergency_reserve_copper", Math.max(0, _res - _rem));
  }
  return true;
}

function _sb_getFrontlineCorridorDistance(_lvl, _p, _x, _z) {
  if (typeof _sb_m2GetFrontlineCorridorDistance === "function") {
    return _sb_m2GetFrontlineCorridorDistance(_lvl, _p, _x, _z);
  }
  if (!_p) return 0.0;
  let _px = Number(_x);
  let _pz = Number(_z);
  let _cx = _p.getInt("sb_core_x");
  let _cz = _p.getInt("sb_core_z");
  let _best = Math.hypot(_px - _cx, _pz - _cz);
  if (typeof _sb_wfSegmentCache === "object" && _sb_wfSegmentCache && _sb_wfSegmentCache.colsByLane) {
    let _lanes = Object.keys(_sb_wfSegmentCache.colsByLane);
    for (let _li = 0; _li < _lanes.length; _li++) {
      let _cols = _sb_wfSegmentCache.colsByLane[_lanes[_li]];
      if (!Array.isArray(_cols)) continue;
      for (let _ci = 0; _ci < _cols.length; _ci += 4) {
        let _c = _cols[_ci];
        if (!_c) continue;
        let _d = Math.hypot(_px - Number(_c.x), _pz - Number(_c.z));
        if (_d < _best) _best = _d;
      }
    }
  }
  return _best;
}

function _sb_validateTpPayload(_pl) {
  return { ok: true, reason: "" };
}

function _sb_cmdOutpostHubTp(_srv, _lvl, _p, _pl, _mode, _target) {
  _sb_replyTarget(_pl || _srv, "§b[前哨傳送樞紐] §f2.0 版改由前哨傳送樞紐發動躍遷（攜帶重型貨箱禁止傳送）。");
  return false;
}

function _sb_getDiffConfig(_sb_diff) {
  let _sb_table = {
    relaxed: { breachDmg: 5, bossHp: 800.0, mobHpMult: 0.8, nightChance: 0.0, weights: {} },
    standard: { breachDmg: 10, bossHp: 1200.0, mobHpMult: 1.0, nightChance: 0.45, weights: { dense_fog: 25, cyclone_wind: 25, thunder_strike: 20, acid_storm: 10, ion_storm: 20 } },
    nightmare: { breachDmg: 18, bossHp: 2000.0, mobHpMult: 1.45, nightChance: 0.65, weights: { dense_fog: 20, cyclone_wind: 22, thunder_strike: 20, acid_storm: 13, ion_storm: 25 } },
    apocalypse: { breachDmg: 28, bossHp: 3200.0, mobHpMult: 2.0, nightChance: 0.85, weights: { dense_fog: 15, cyclone_wind: 20, thunder_strike: 20, acid_storm: 15, ion_storm: 30 } }
  };
  let _sb_key = String(_sb_diff || "standard").toLowerCase();
  return _sb_table[_sb_key] || _sb_table.standard;
}

function _sb_shouldEmitAlert(_sb_p, _sb_level) {
  let _lvl = String(_sb_level || "info").toLowerCase();
  if (_lvl === "crit") return true;
  let _flt = _sb_p ? String(_sb_p.getString("sb_alert_filter") || "all").toLowerCase() : "all";
  if (_flt === "crit_only") return false;
  if (_lvl === "warn") return true;
  return _flt === "all";
}

function _sb_emitAlert(_sb_srv, _sb_p, _sb_level, _sb_msg, _sb_optTarget) {
  if (!_sb_shouldEmitAlert(_sb_p, _sb_level)) return false;
  let _tgt = _sb_optTarget || _sb_srv;
  if (_tgt && typeof _tgt.tell === "function") {
    _tgt.tell(_sb_msg);
    return true;
  }
  return false;
}

const _SB_ZH_MOB_NAMES = {
  "minecraft:zombie": "殭屍",
  "minecraft:zombie_villager": "殭屍村民",
  "minecraft:husk": "屍殼",
  "minecraft:drowned": "沉屍",
  "minecraft:skeleton": "骷髏",
  "minecraft:stray": "流髑",
  "minecraft:bogged": "沼骸",
  "minecraft:creeper": "苦力怕",
  "minecraft:spider": "蜘蛛",
  "minecraft:cave_spider": "洞穴蜘蛛",
  "minecraft:enderman": "終界使者",
  "minecraft:witch": "女巫",
  "minecraft:pillager": "掠奪者",
  "minecraft:vindicator": "衛道士",
  "minecraft:evoker": "喚魔者",
  "minecraft:ravager": "劫毀獸",
  "minecraft:phantom": "夜魅",
  "minecraft:blaze": "烈焰使者",
  "minecraft:wither_skeleton": "凋零骷髏",
  "minecraft:slime": "史萊姆",
  "minecraft:magma_cube": "岩漿立方怪",
  "minecraft:breeze": "旋風使者",
  "minecraft:silverfish": "蠹魚",
  "minecraft:vex": "惱鬼",
  "undead_revamp2:axestrom": "風斬",
  "undead_revamp2:bigsucker": "巨吸蝕怪",
  "undead_revamp2:bomber": "膿爆屍",
  "undead_revamp2:clogger": "腐豕",
  "undead_revamp2:coppertar": "銅液灘",
  "undead_revamp2:invisiblebidy": "藏匿的皰伏屍",
  "undead_revamp2:invisiclogger": "藏匿的腐豕",
  "undead_revamp2:invisiimmortal": "藏匿的不朽行骸",
  "undead_revamp2:invisilehcery": "藏匿的不朽行骸",
  "undead_revamp2:lechery": "嗜慾者",
  "undead_revamp2:neocrorines": "死靈",
  "undead_revamp2:slaveman": "皇族英靈",
  "undead_revamp2:sucker": "吸蝕怪",
  "undead_revamp2:the_moonflower": "月光花",
  "undead_revamp2:thebeartamer": "極地猛熊",
  "undead_revamp2:thebidy": "皰伏屍",
  "undead_revamp2:thebidyupside": "攀附皰伏屍",
  "undead_revamp2:thedungeon": "地穴隱士",
  "undead_revamp2:thegliter": "流光花",
  "undead_revamp2:theheavy": "沉重鬥屍",
  "undead_revamp2:thehorrors": "怖鬼體",
  "undead_revamp2:thehorrorsdecoys": "怖鬼體幻影",
  "undead_revamp2:thehunter": "循獵魔",
  "undead_revamp2:theimmortal": "不朽行骸",
  "undead_revamp2:thelurker": "伏從魔",
  "undead_revamp2:theordure": "煙穢",
  "undead_revamp2:thepregnant": "孕胎者",
  "undead_revamp2:therod": "撞針體",
  "undead_revamp2:theskeeper": "養蠱人",
  "undead_revamp2:thesmoker": "喘鳴體",
  "undead_revamp2:thesomnolence": "瞌睡蠅",
  "undead_revamp2:thespectre": "幽靈體",
  "undead_revamp2:thespitter": "噴吐者",
  "undead_revamp2:theswarmer": "養蜂人",
  "undead_revamp2:thewolf": "極地惡狼",
  "mutantmonsters:creeper_minion": "苦力怕僕從",
  "mutantmonsters:endersoul_clone": "終界克隆體",
  "mutantmonsters:mutant_creeper": "突變苦力怕",
  "mutantmonsters:mutant_enderman": "突變終界使者",
  "mutantmonsters:mutant_skeleton": "突變骷髏",
  "mutantmonsters:mutant_snow_golem": "突變雪傀儡",
  "mutantmonsters:mutant_zombie": "突變殭屍",
  "mutantmonsters:mutant_zombie_villager": "突變殭屍村民",
  "mutantmonsters:spider_pig": "蜘豬"
};

function _sb_mobZhName(_eid) {
  let _raw = String(_eid || "").toLowerCase();
  if (_SB_ZH_MOB_NAMES[_raw]) return _SB_ZH_MOB_NAMES[_raw];
  let _short = _raw.indexOf(":") >= 0 ? _raw.split(":").pop() : _raw;
  let _keys = Object.keys(_SB_ZH_MOB_NAMES);
  for (let _ki = 0; _ki < _keys.length; _ki++) {
    let _k = _keys[_ki];
    if (_k.split(":").pop() === _short) return _SB_ZH_MOB_NAMES[_k];
  }
  if (_raw.indexOf("undead_revamp2:") === 0 || _raw.indexOf("mutantmonsters:") === 0) {
    return "突變感染體";
  }
  return "異變敵軍";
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
  if (!_sb_p.contains("sb_gunsmith_lv")) _sb_p.putInt("sb_gunsmith_lv", _sb_p.getBoolean("sb_gunsmith_unlocked") ? 1 : 0);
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
  if (!_sb_p.contains("sb_wall_lv_north")) _sb_p.putInt("sb_wall_lv_north", _sb_p.getInt("sb_wall_lv"));
  if (!_sb_p.contains("sb_wall_lv_east")) _sb_p.putInt("sb_wall_lv_east", _sb_p.getInt("sb_wall_lv"));
  if (!_sb_p.contains("sb_wall_lv_south")) _sb_p.putInt("sb_wall_lv_south", _sb_p.getInt("sb_wall_lv"));
  if (!_sb_p.contains("sb_wall_lv_west")) _sb_p.putInt("sb_wall_lv_west", _sb_p.getInt("sb_wall_lv"));
  if (!_sb_p.contains("sb_gate_lv_north")) _sb_p.putInt("sb_gate_lv_north", _sb_p.getInt("sb_gate_lv"));
  if (!_sb_p.contains("sb_gate_lv_east")) _sb_p.putInt("sb_gate_lv_east", _sb_p.getInt("sb_gate_lv"));
  if (!_sb_p.contains("sb_gate_lv_south")) _sb_p.putInt("sb_gate_lv_south", _sb_p.getInt("sb_gate_lv"));
  if (!_sb_p.contains("sb_gate_lv_west")) _sb_p.putInt("sb_gate_lv_west", _sb_p.getInt("sb_gate_lv"));
  if (!_sb_p.contains("sb_slot_lv_power_grid")) _sb_p.putInt("sb_slot_lv_power_grid", 0);
  if (!_sb_p.contains("sb_slot_lv_armory")) _sb_p.putInt("sb_slot_lv_armory", 1);
  if (!_sb_p.contains("sb_slot_lv_medbay")) _sb_p.putInt("sb_slot_lv_medbay", 0);
  if (!_sb_p.contains("sb_slot_lv_hangar")) _sb_p.putInt("sb_slot_lv_hangar", 0);
  if (!_sb_p.contains("sb_slot_lv_b1_storage")) _sb_p.putInt("sb_slot_lv_b1_storage", 0);
  if (!_sb_p.contains("sb_slot_lv_mffs_shield")) _sb_p.putInt("sb_slot_lv_mffs_shield", 0);
  if (!_sb_p.contains("sb_slot_lv_turret_net")) _sb_p.putInt("sb_slot_lv_turret_net", 0);
  if (!_sb_p.contains("sb_base_slots_json")) _sb_p.putString("sb_base_slots_json", "{}");
  if (!_sb_p.contains("sb_power_console_x")) _sb_p.putInt("sb_power_console_x", 0);
  if (!_sb_p.contains("sb_power_console_y")) _sb_p.putInt("sb_power_console_y", 64);
  if (!_sb_p.contains("sb_power_console_z")) _sb_p.putInt("sb_power_console_z", 0);
  if (!_sb_p.contains("sb_b1_built")) _sb_p.putBoolean("sb_b1_built", false);
  if (!_sb_p.contains("sb_ae2_unlocked")) _sb_p.putBoolean("sb_ae2_unlocked", false);
  if (!_sb_p.contains("sb_ae2_lv")) _sb_p.putInt("sb_ae2_lv", _sb_p.getBoolean("sb_ae2_unlocked") ? 1 : 0);
  if (!_sb_p.contains("sb_ct_drone_lv")) _sb_p.putInt("sb_ct_drone_lv", 0);
  if (!_sb_p.contains("sb_ct_weather_shield")) _sb_p.putBoolean("sb_ct_weather_shield", false);
  if (!_sb_p.contains("sb_ct_cannon_built")) _sb_p.putBoolean("sb_ct_cannon_built", false);
  if (!_sb_p.contains("sb_ct_cannon_cd_tick")) _sb_p.putInt("sb_ct_cannon_cd_tick", 0);
  if (!_sb_p.contains("sb_ct_cannon_strikes")) _sb_p.putInt("sb_ct_cannon_strikes", 0);
  if (!_sb_p.contains("sb_ct_shipyard_built")) _sb_p.putBoolean("sb_ct_shipyard_built", false);
  if (!_sb_p.contains("sb_ct_orbital_exports")) _sb_p.putInt("sb_ct_orbital_exports", 0);
  if (!_sb_p.contains("sb_ct_orbital_cd_tick")) _sb_p.putInt("sb_ct_orbital_cd_tick", 0);
  if (!_sb_p.contains("sb_mffs_shield_built")) _sb_p.putBoolean("sb_mffs_shield_built", false);
  if (!_sb_p.contains("sb_mffs_lv")) _sb_p.putInt("sb_mffs_lv", _sb_p.getBoolean("sb_mffs_shield_built") ? 1 : 0);
  if (!_sb_p.contains("sb_mffs_shield_hp")) _sb_p.putInt("sb_mffs_shield_hp", 0);
  if (!_sb_p.contains("sb_mffs_shield_max_hp")) _sb_p.putInt("sb_mffs_shield_max_hp", 2000);
  if (!_sb_p.contains("sb_mffs_shield_absorbed")) _sb_p.putInt("sb_mffs_shield_absorbed", 0);
  if (!_sb_p.contains("sb_mffs_field_on")) _sb_p.putBoolean("sb_mffs_field_on", false);
  if (!_sb_p.contains("sb_citadel_outer_shield_on")) _sb_p.putBoolean("sb_citadel_outer_shield_on", false);
  if (!_sb_p.contains("sb_citadel_inner_shield_on")) _sb_p.putBoolean("sb_citadel_inner_shield_on", false);
  if (!_sb_p.contains("sb_early_med_lv")) _sb_p.putInt("sb_early_med_lv", 0);
  if (!_sb_p.contains("sb_early_radar_lv")) _sb_p.putInt("sb_early_radar_lv", 0);
  if (!_sb_p.contains("sb_early_ammo_lv")) _sb_p.putInt("sb_early_ammo_lv", 0);
  if (!_sb_p.contains("sb_tech_emp_lv")) _sb_p.putInt("sb_tech_emp_lv", 0);
  if (!_sb_p.contains("sb_tech_refinery_lv")) _sb_p.putInt("sb_tech_refinery_lv", 0);
  if (!_sb_p.contains("sb_tech_biodome_lv")) _sb_p.putInt("sb_tech_biodome_lv", 0);
  if (!_sb_p.contains("sb_tech_artillery_lv")) _sb_p.putInt("sb_tech_artillery_lv", 0);
  if (!_sb_p.contains("sb_minefield_built")) _sb_p.putBoolean("sb_minefield_built", false);
  if (!_sb_p.contains("sb_minefield_kills")) _sb_p.putInt("sb_minefield_kills", 0);
  if (!_sb_p.contains("sb_minefield_json")) _sb_p.putString("sb_minefield_json", "[]");
  if (!_sb_p.contains("sb_helipad_repairs")) _sb_p.putInt("sb_helipad_repairs", 0);
  if (!_sb_p.contains("sb_repair_hammer_uses")) _sb_p.putInt("sb_repair_hammer_uses", 0);
  if (!_sb_p.contains("sb_mg_emplacements_json")) _sb_p.putString("sb_mg_emplacements_json", "[]");
  if (!_sb_p.contains("sb_base_layout_json")) _sb_p.putString("sb_base_layout_json", "");
  if (!_sb_p.contains("sb_res_turret_overclock")) _sb_p.putBoolean("sb_res_turret_overclock", false);
  if (!_sb_p.contains("sb_res_guard_augments")) _sb_p.putBoolean("sb_res_guard_augments", false);
  if (!_sb_p.contains("sb_v032_ladders_applied")) _sb_p.putBoolean("sb_v032_ladders_applied", false);
  if (!_sb_p.contains("sb_boot_pregen_done")) _sb_p.putBoolean("sb_boot_pregen_done", false);
  if (!_sb_p.contains("sb_pregen_lock_active")) _sb_p.putBoolean("sb_pregen_lock_active", false);
  if (!_sb_p.contains("sb_airdrop_active")) _sb_p.putBoolean("sb_airdrop_active", false);
  if (!_sb_p.contains("sb_airdrop_x")) _sb_p.putInt("sb_airdrop_x", 0);
  if (!_sb_p.contains("sb_airdrop_y")) _sb_p.putInt("sb_airdrop_y", 64);
  if (!_sb_p.contains("sb_airdrop_z")) _sb_p.putInt("sb_airdrop_z", 0);
  if (!_sb_p.contains("sb_airdrop_day")) _sb_p.putInt("sb_airdrop_day", 0);
  if (!_sb_p.contains("sb_airdrop_claim_count")) _sb_p.putInt("sb_airdrop_claim_count", 0);
  if (!_sb_p.contains("sb_mvp_kills_json")) _sb_p.putString("sb_mvp_kills_json", "{}");
  if (!_sb_p.contains("sb_mvp_repairs_json")) _sb_p.putString("sb_mvp_repairs_json", "{}");
  if (!_sb_p.contains("sb_mvp_captures_json")) _sb_p.putString("sb_mvp_captures_json", "{}");
  if (!_sb_p.contains("sb_empty_paused")) _sb_p.putBoolean("sb_empty_paused", false);
  if (!_sb_p.contains("sb_empty_frozen_daytime")) _sb_p.putInt("sb_empty_frozen_daytime", 1000);
  if (!_sb_p.contains("sb_last_player_fort_break_alert")) _sb_p.putInt("sb_last_player_fort_break_alert", 0);
  if (!_sb_p.contains("sb_attack_dirs_day")) _sb_p.putInt("sb_attack_dirs_day", 0);
  if (!_sb_p.contains("sb_attack_dirs")) _sb_p.putString("sb_attack_dirs", "");
  if (!_sb_p.contains("sb_power_lv")) _sb_p.putInt("sb_power_lv", 0);
  if (!_sb_p.contains("sb_power_built_lv")) _sb_p.putInt("sb_power_built_lv", 0);
  if (!_sb_p.contains("sb_power_hp")) _sb_p.putInt("sb_power_hp", 100);
  if (!_sb_p.contains("sb_power_blackout_until")) _sb_p.putInt("sb_power_blackout_until", 0);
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
  if (!_sb_p.contains("sb_citadel_boss_phase")) _sb_p.putInt("sb_citadel_boss_phase", 1);
  if (!_sb_p.contains("sb_citadel_last_emp_tick")) _sb_p.putInt("sb_citadel_last_emp_tick", 0);
  if (!_sb_p.contains("sb_vault_built")) _sb_p.putBoolean("sb_vault_built", false);
  if (!_sb_p.contains("sb_vault_x")) _sb_p.putInt("sb_vault_x", _sb_p.getInt("sb_core_x") - 14);
  if (!_sb_p.contains("sb_vault_y")) _sb_p.putInt("sb_vault_y", _sb_p.getInt("sb_core_y"));
  if (!_sb_p.contains("sb_vault_z")) _sb_p.putInt("sb_vault_z", _sb_p.getInt("sb_core_z") + 5);
  if (!_sb_p.contains("sb_alert_filter")) _sb_p.putString("sb_alert_filter", "all");
  if (!_sb_p.contains("sb_gates_5wide_v1")) _sb_p.putBoolean("sb_gates_5wide_v1", false);
  let _defGateMaxHp = ({ 1: 120, 2: 320, 3: 700, 4: 1400 })[Math.max(1, Math.min(4, _sb_p.getInt("sb_gate_lv") || 1))] || 120;
  if (!_sb_p.contains("sb_gate_hp_north")) _sb_p.putInt("sb_gate_hp_north", _defGateMaxHp);
  if (!_sb_p.contains("sb_gate_hp_south")) _sb_p.putInt("sb_gate_hp_south", _defGateMaxHp);
  if (!_sb_p.contains("sb_gate_hp_east")) _sb_p.putInt("sb_gate_hp_east", _defGateMaxHp);
  if (!_sb_p.contains("sb_gate_hp_west")) _sb_p.putInt("sb_gate_hp_west", _defGateMaxHp);
  if (!_sb_p.contains("sb_wall_hp_north")) _sb_p.putInt("sb_wall_hp_north", 1000);
  if (!_sb_p.contains("sb_wall_hp_south")) _sb_p.putInt("sb_wall_hp_south", 1000);
  if (!_sb_p.contains("sb_wall_hp_east")) _sb_p.putInt("sb_wall_hp_east", 1000);
  if (!_sb_p.contains("sb_wall_hp_west")) _sb_p.putInt("sb_wall_hp_west", 1000);
  if (!_sb_p.contains("sb_party_wipe_ticks")) _sb_p.putInt("sb_party_wipe_ticks", 0);
  if (!_sb_p.contains("sb_party_wipe_settled")) _sb_p.putBoolean("sb_party_wipe_settled", false);
  if (!_sb_p.contains("sb_campaign_reset_req_tick")) _sb_p.putInt("sb_campaign_reset_req_tick", 0);
  if (!_sb_p.contains("sb_relocate_count")) _sb_p.putInt("sb_relocate_count", 0);
  if (!_sb_p.contains("sb_relocate_req_tick")) _sb_p.putInt("sb_relocate_req_tick", 0);
  if (!_sb_p.contains("sb_legacy_migration_required")) _sb_p.putBoolean("sb_legacy_migration_required", false);
  if (!_sb_p.contains("sb_team_copper")) _sb_p.putLong("sb_team_copper", 0);
  if (!_sb_p.contains("sb_emergency_reserve_copper")) _sb_p.putLong("sb_emergency_reserve_copper", 1200);
  if (!_sb_p.contains("sb_clock_frac")) _sb_p.putDouble("sb_clock_frac", 0.0);
  if (!_sb_p.contains("sb_base_polygon_json")) _sb_p.putString("sb_base_polygon_json", "[]");
  if (!_sb_p.contains("sb_base_terraces_json")) _sb_p.putString("sb_base_terraces_json", "[]");
  if (!_sb_p.contains("sb_base_outer_r")) _sb_p.putInt("sb_base_outer_r", 24);
  if (!_sb_p.contains("sb_base_gates_json")) _sb_p.putString("sb_base_gates_json", "[]");
  if (!_sb_p.contains("sb_base_zones_json")) _sb_p.putString("sb_base_zones_json", "{}");
  if (!_sb_p.contains("sb_squad_order")) _sb_p.putString("sb_squad_order", "hold");
  if (!_sb_p.contains("sb_apex_phase")) _sb_p.putInt("sb_apex_phase", 1);
  if (!_sb_p.contains("sb_wf_coords_json")) _sb_p.putString("sb_wf_coords_json", "");
  if (!_sb_p.contains("sb_wf_seed")) _sb_p.putInt("sb_wf_seed", 0);
  if (!_sb_p.contains("sb_power_max_kw")) _sb_p.putInt("sb_power_max_kw", 250);
  if (!_sb_p.contains("sb_power_load_kw")) _sb_p.putInt("sb_power_load_kw", 0);
  if (!_sb_p.contains("sb_cbc_turrets_json")) _sb_p.putString("sb_cbc_turrets_json", "[]");
  if (!_sb_p.contains("sb_cbc_shots_total")) _sb_p.putInt("sb_cbc_shots_total", 0);
  if (!_sb_p.contains("sb_cbc_blocked_player_ops")) _sb_p.putInt("sb_cbc_blocked_player_ops", 0);
  if (!_sb_p.contains("sb_turret_lv")) _sb_p.putInt("sb_turret_lv", 0);
  if (!_sb_p.contains("sb_turret_mode")) _sb_p.putString("sb_turret_mode", "balanced");
  if (!_sb_p.contains("sb_turret_kills")) _sb_p.putInt("sb_turret_kills", 0);
  if (!_sb_p.contains("sb_turret_ammo_spent")) _sb_p.putInt("sb_turret_ammo_spent", 0);
  if (!_sb_p.contains("sb_bloodmoon_announced_day")) _sb_p.putInt("sb_bloodmoon_announced_day", 0);
  if (!_sb_p.contains("sb_bloodmoon_force")) _sb_p.putBoolean("sb_bloodmoon_force", false);
  if (!_sb_p.contains("sb_batteries_json")) _sb_p.putString("sb_batteries_json", "[]");
  if (!_sb_p.contains("sb_battery_destroyed")) _sb_p.putInt("sb_battery_destroyed", 0);
  if (!_sb_p.contains("sb_bloodmoon_phase")) _sb_p.putInt("sb_bloodmoon_phase", 0);
  if (!_sb_p.contains("sb_bm_sappers_alive")) _sb_p.putInt("sb_bm_sappers_alive", 0);
  if (!_sb_p.contains("sb_bm_sappers_killed")) _sb_p.putInt("sb_bm_sappers_killed", 0);
  if (!_sb_p.contains("sb_bm_bounty_claimed")) _sb_p.putBoolean("sb_bm_bounty_claimed", false);
  if (!_sb_p.contains("sb_contract_active")) _sb_p.putBoolean("sb_contract_active", false);
  if (!_sb_p.contains("sb_contract_type")) _sb_p.putString("sb_contract_type", "");
  if (!_sb_p.contains("sb_contract_timer")) _sb_p.putInt("sb_contract_timer", 0);
  if (!_sb_p.contains("sb_contract_progress")) _sb_p.putInt("sb_contract_progress", 0);
  if (!_sb_p.contains("sb_contract_goal")) _sb_p.putInt("sb_contract_goal", 0);
  if (!_sb_p.contains("sb_contract_completed")) _sb_p.putInt("sb_contract_completed", 0);
  if (!_sb_p.contains("sb_contract_x")) _sb_p.putInt("sb_contract_x", 0);
  if (!_sb_p.contains("sb_contract_y")) _sb_p.putInt("sb_contract_y", 64);
  if (!_sb_p.contains("sb_contract_z")) _sb_p.putInt("sb_contract_z", 0);
  if (!_sb_p.contains("sb_contract_offered_day")) _sb_p.putInt("sb_contract_offered_day", 0);
  if (!_sb_p.contains("sb_arch_deco_boxes_json")) _sb_p.putString("sb_arch_deco_boxes_json", "{}");
  if (!_sb_p.contains("sb_wall_upgrade_grace_until")) _sb_p.putInt("sb_wall_upgrade_grace_until", 0);
  if (!_sb_p.contains("sb_convoy_mode")) _sb_p.putString("sb_convoy_mode", "armed_escort");
  if (!_sb_p.contains("sb_ambient_crew_count")) _sb_p.putInt("sb_ambient_crew_count", 4);
  if (!_sb_p.contains("sb_wartime_lockdown")) _sb_p.putBoolean("sb_wartime_lockdown", false);
  if (!_sb_p.contains("sb_sally_ports_json")) _sb_p.putString("sb_sally_ports_json", "[]");
  if (!_sb_p.contains("sb_patrol_waypoints_json")) _sb_p.putString("sb_patrol_waypoints_json", "{\"hq\":[],\"outposts\":{}}");
}

let _sb_archDecoBoxesRaw = "";
let _sb_archDecoBoxesFlat = [];

function _sb_parseArchDecoBoxes(_sb_p) {
  if (!_sb_p) return [];
  let _raw = _sb_p.contains("sb_arch_deco_boxes_json") ? String(_sb_p.getString("sb_arch_deco_boxes_json") || "{}") : "{}";
  if (_raw === _sb_archDecoBoxesRaw) return _sb_archDecoBoxesFlat;
  _sb_archDecoBoxesRaw = _raw;
  _sb_archDecoBoxesFlat = [];
  try {
    let _obj = JSON.parse(_raw);
    if (_obj && typeof _obj === "object") {
      let _keys = Object.keys(_obj);
      for (let _ki = 0; _ki < _keys.length; _ki++) {
        let _k = _keys[_ki];
        let _arr = _obj[_k];
        if (!Array.isArray(_arr)) continue;
        for (let _bi = 0; _bi < _arr.length; _bi++) {
          let _b = _arr[_bi];
          if (Array.isArray(_b) && _b.length >= 6) {
            _sb_archDecoBoxesFlat.push({ key: _k, x0: Number(_b[0]), y0: Number(_b[1]), z0: Number(_b[2]), x1: Number(_b[3]), y1: Number(_b[4]), z1: Number(_b[5]) });
          }
        }
      }
    }
  } catch (_eParseArch) {}
  return _sb_archDecoBoxesFlat;
}

function _sb_isInArchDecoBox(_sb_p, _x, _y, _z) {
  let _list = _sb_parseArchDecoBoxes(_sb_p);
  for (let _i = 0; _i < _list.length; _i++) {
    let _b = _list[_i];
    if (_x >= _b.x0 && _x <= _b.x1 && _y >= _b.y0 && _y <= _b.y1 && _z >= _b.z0 && _z <= _b.z1) {
      return _b;
    }
  }
  return null;
}

function _sb_archRotateVec(_rx, _rz, _rot) {
  let _r = String(_rot || "none");
  if (_r === "clockwise_90") return [-_rz, _rx];
  if (_r === "180") return [-_rx, -_rz];
  if (_r === "counterclockwise_90") return [_rz, -_rx];
  return [_rx, _rz];
}

function _sb_registerArchDecoBoxes(_sb_p, _tagKey, _relBoxes, _wx, _wy, _wz, _rot) {
  if (!_sb_p || !_tagKey) return;
  let _obj = {};
  try {
    let _raw = _sb_p.contains("sb_arch_deco_boxes_json") ? String(_sb_p.getString("sb_arch_deco_boxes_json") || "{}") : "{}";
    let _parsed = JSON.parse(_raw);
    if (_parsed && typeof _parsed === "object" && !Array.isArray(_parsed)) _obj = _parsed;
  } catch (_eReg) {
    _obj = {};
  }
  let _worldArr = [];
  if (Array.isArray(_relBoxes)) {
    for (let _i = 0; _i < _relBoxes.length; _i++) {
      let _rb = _relBoxes[_i];
      if (!Array.isArray(_rb) || _rb.length < 6) continue;
      let _c0 = _sb_archRotateVec(Number(_rb[0]), Number(_rb[2]), _rot);
      let _c1 = _sb_archRotateVec(Number(_rb[3]), Number(_rb[5]), _rot);
      let _wx0 = _wx + Math.min(_c0[0], _c1[0]);
      let _wx1 = _wx + Math.max(_c0[0], _c1[0]);
      let _wz0 = _wz + Math.min(_c0[1], _c1[1]);
      let _wz1 = _wz + Math.max(_c0[1], _c1[1]);
      _worldArr.push([_wx0, _wy + Number(_rb[1]), _wz0, _wx1, _wy + Number(_rb[4]), _wz1]);
    }
  }
  if (_worldArr.length > 0) _obj[String(_tagKey)] = _worldArr;
  else delete _obj[String(_tagKey)];
  _sb_p.putString("sb_arch_deco_boxes_json", JSON.stringify(_obj));
  _sb_parseArchDecoBoxes(_sb_p);
}

function _sb_isFunctionalProtectedBlock(_bid) {
  let _id = String(_bid || "");
  if (!_id) return false;
  if (_id.indexOf("create:") === 0 || _id.indexOf("createbigcannons:") === 0 || _id.indexOf("ritchiesprojectilelib:") === 0) return false;
  if (_id.indexOf("ae2:") === 0 || _id.indexOf("superbwarfare:") === 0 || _id.indexOf("lightmanscurrency:") === 0) return true;
  if (_id === "oritech:tech_door" || _id === "oritech:tech_door_hinge" || _id === "oritech:hangar_door" || _id === "oritech:hangar_door_helper") return true;
  if (_id.indexOf("_bed") !== -1 || _id.indexOf("_door") !== -1 || _id.indexOf("_trapdoor") !== -1 || _id.indexOf("_button") !== -1 || _id.indexOf("_sign") !== -1) return true;
  return (
    _id === "minecraft:chest" || _id === "minecraft:trapped_chest" || _id === "minecraft:barrel" ||
    _id === "minecraft:furnace" || _id === "minecraft:blast_furnace" || _id === "minecraft:smoker" ||
    _id === "minecraft:crafting_table" || _id === "minecraft:anvil" || _id === "minecraft:cartography_table" ||
    _id === "minecraft:lectern" || _id === "minecraft:beacon" || _id === "minecraft:lever" ||
    _id === "minecraft:ladder" || _id.indexOf("waystones:") === 0
  );
}

function _sb_syncArchSound(_sb_p, _sb_pl) {
  if (!_sb_pl || !_sb_pl.persistentData) return;
  let _pd = _sb_pl.persistentData;
  if (!_pd.contains("sb_arch_sound_mode")) _pd.putString("sb_arch_sound_mode", "low");
  if (!_pd.contains("sb_arch_sound_vol")) _pd.putInt("sb_arch_sound_vol", 20);
  let _mode = String(_pd.getString("sb_arch_sound_mode") || "low");
  let _vol = Math.max(0, Math.min(100, Number(_pd.getInt("sb_arch_sound_vol"))));
  let _boxesRaw = (_sb_p && _sb_p.contains("sb_arch_deco_boxes_json")) ? String(_sb_p.getString("sb_arch_deco_boxes_json") || "{}") : "{}";
  try {
    _sb_pl.sendData("architect_sound_cfg", {
      mode: _mode,
      vol: _vol,
      volume: Number((_vol / 100.0).toFixed(2)),
      muted: (_mode === "mute" || _vol <= 0),
      maxPerRoom: 2,
      boxesJson: _boxesRaw
    });
  } catch (_eSndSync) {}
}

function _sb_cmdArchSound(_sb_s, _sb_p, _sb_pl, _argStr) {
  let _raw = String(_argStr || "status").trim().toLowerCase();
  if (!_sb_pl || !_sb_pl.persistentData) {
    _sb_replyTarget(_sb_pl, "§e[裝飾音效] §f此指令請由玩家在遊戲內執行（/bastion sound <mute|low|medium|full|0..100>）。");
    return 1;
  }
  let _pd = _sb_pl.persistentData;
  if (!_pd.contains("sb_arch_sound_mode")) _pd.putString("sb_arch_sound_mode", "low");
  if (!_pd.contains("sb_arch_sound_vol")) _pd.putInt("sb_arch_sound_vol", 20);
  if (_raw === "" || _raw === "status") {
    _sb_syncArchSound(_sb_p, _sb_pl);
    let _m = String(_pd.getString("sb_arch_sound_mode") || "low");
    let _v = Number(_pd.getInt("sb_arch_sound_vol"));
    _sb_replyTarget(_sb_pl, "§b[系統裝飾音效] §f目前模式=§e" + _m + "§f，音量=§a" + _v + "%§f（可用 /bastion sound <mute|low|medium|full|0..100> 調整）");
    return 1;
  }
  let _presets = { mute: 0, low: 20, medium: 55, full: 100 };
  let _newMode = _raw;
  let _newVol = 20;
  if (_presets[_raw] !== undefined) {
    _newVol = _presets[_raw];
  } else {
    let _parsed = parseInt(_raw, 10);
    if (isNaN(_parsed)) {
      _sb_replyTarget(_sb_pl, "§c[系統裝飾音效] §f無效參數「" + _raw + "」。請輸入 mute / low / medium / full / status 或 0..100 數值。");
      return 0;
    }
    _newVol = Math.max(0, Math.min(100, _parsed));
    _newMode = (_newVol === 0) ? "mute" : ("custom_" + _newVol);
  }
  _pd.putString("sb_arch_sound_mode", _newMode);
  _pd.putInt("sb_arch_sound_vol", _newVol);
  _sb_syncArchSound(_sb_p, _sb_pl);
  _sb_replyTarget(_sb_pl, "§a[系統裝飾音效] §f已更新為模式=§e" + _newMode + "§f，音量=§a" + _newVol + "%§f（3D 動態齒輪／風扇／飛輪維持運轉）。");
  return 1;
}

function _sb_cmdArchitect(_sb_s, _sb_lvl, _sb_p, _sb_pl, _sub) {
  let _m = String(_sub || "list").trim().toLowerCase();
  if (_m === "" || _m === "list") {
    let _keys = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? Object.keys(_SB_ARCH_MANIFEST) : [];
    let _boxCnt = _sb_parseArchDecoBoxes(_sb_p).length;
    _sb_replyTarget(_sb_pl || _sb_s, "§b[星殞建築師] §f已載入 §e" + _keys.length + "§f 組系統結構模板｜防白嫖裝飾鎖定區=§a" + _boxCnt + "§f 個（例：citadel/enemy_citadel_v2, outposts/friendly_universal_t1..2, base/master_ground_deck）。");
    return 1;
  }
  if (_m === "citadel_rebuild") {
    if (!_sb_lvl || typeof _sb_ensureCitadel !== "function") return 0;
    _sb_ensureCitadel(_sb_s, _sb_lvl, _sb_p);
    _sb_replyTarget(_sb_pl || _sb_s, "§a[星殞建築師] §f已以新版黑曜石母巢主堡套件重建敵方主堡（v2，含全部砲塔／護盾塔與動畫裝飾）。");
    return 1;
  }
  if (_m === "outpost_rebuild") {
    if (!_sb_lvl || typeof _sb_buildWarfrontOutpostList !== "function" || typeof _sb_materializeWarfrontOutpost !== "function") return 0;
    let _ops = _sb_buildWarfrontOutpostList(_sb_p);
    let _cnt = 0;
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      let _op = _ops[_oi];
      let _resY = null;
      _sb_s.runCommandSilent("forceload add " + (_op.x - 20) + " " + (_op.z - 20) + " " + (_op.x + 20) + " " + (_op.z + 20));
      try {
        _resY = _sb_materializeWarfrontOutpost(_sb_s, _sb_lvl, _sb_p, _op);
      } finally {
        _sb_s.runCommandSilent("forceload remove " + (_op.x - 20) + " " + (_op.z - 20) + " " + (_op.x + 20) + " " + (_op.z + 20));
      }
      if (_resY !== null) _cnt++;
    }
    _sb_replyTarget(_sb_pl || _sb_s, "§a[星殞建築師] §f已重建 §e" + _cnt + "/" + _ops.length + "§f 座前線陣營前哨站與動態路網入口。");
    return 1;
  }
  _sb_replyTarget(_sb_pl || _sb_s, "§e[星殞建築師] §f用法：/bastion architect <list|citadel_rebuild|outpost_rebuild>");
  return 1;
}

function _sb_playRadioAlert(_sb_srv, _sb_kind) {
  if (!_sb_srv) return;
  try {
    if (_sb_kind === "core_hit") {
      _sb_srv.runCommandSilent("execute as @a at @s run playsound minecraft:block.note_block.bit master @s ~ ~ ~ 0.9 0.55");
    } else if (_sb_kind === "power_blackout") {
      _sb_srv.runCommandSilent("execute as @a at @s run playsound minecraft:block.beacon.deactivate master @s ~ ~ ~ 1.0 0.65");
      _sb_srv.runCommandSilent("execute as @a at @s run playsound minecraft:block.note_block.bass master @s ~ ~ ~ 0.9 0.5");
    } else if (_sb_kind === "night_surge") {
      _sb_srv.runCommandSilent("execute as @a at @s run playsound minecraft:block.note_block.bell master @s ~ ~ ~ 0.9 1.25");
    } else if (_sb_kind === "aa_lock") {
      _sb_srv.runCommandSilent("execute as @a at @s run playsound minecraft:entity.experience_orb.pickup master @s ~ ~ ~ 0.7 1.85");
    } else if (_sb_kind === "resupply") {
      _sb_srv.runCommandSilent("execute as @a at @s run playsound minecraft:entity.player.levelup master @s ~ ~ ~ 0.6 1.35");
    }
  } catch (_eRadSnd) {}
}

// Thin read-only damaged-blocks adapter shims backed by StarfallWarfrontStore (schema v5)
function _sb_loadDamagedBlocks(_sb_p) {
  let _arr = [];
  try {
    let _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    let _raw = _Store ? String(_Store.getDamagedBlocksJson() || "[]") : "[]";
    let _parsed = JSON.parse(_raw);
    if (Array.isArray(_parsed)) {
      for (let _i = 0; _i < _parsed.length; _i++) {
        let _it = _parsed[_i];
        if (!_it) continue;
        _arr.push({
          x: Math.floor(Number(_it.x || 0)),
          y: Math.floor(Number(_it.y || 0)),
          z: Math.floor(Number(_it.z || 0)),
          spec: String(_it.id || _it.spec || "minecraft:polished_deepslate"),
          site: String(_it.site || ""),
          kind: String(_it.kind || "")
        });
      }
    }
  } catch (_eLdDmg) {
    _arr = [];
  }
  return _arr;
}

function _sb_saveDamagedBlocks(_sb_p) {
  // No-op write shim: StarfallWarfrontStore persists damaged_blueprints directly without NBT bloat.
}

function _sb_recordDamagedBlock(_sb_p, _sb_x, _sb_y, _sb_z, _sb_spec, _siteOpt, _kindOpt) {
  try {
    let _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    if (!_Store) return;
    let _ix = Math.floor(Number(_sb_x));
    let _iy = Math.floor(Number(_sb_y));
    let _iz = Math.floor(Number(_sb_z));
    let _bid = String(_sb_spec || "minecraft:polished_deepslate").split("|")[0];
    _Store.recordDamagedBlock(_ix, _iy, _iz, _bid, "{}", String(_siteOpt || "perimeter"), String(_kindOpt || "wall"));
  } catch (_eRecDmg) {}
}

function _sb_pruneDamagedBlocks(_sb_lvl, _sb_p) {
  let _list = _sb_loadDamagedBlocks(_sb_p);
  if (!_sb_lvl || _list.length === 0) return _list;
  let _Store = null;
  try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}
  let _kept = [];
  for (let _i = 0; _i < _list.length; _i++) {
    let _it = _list[_i];
    if (!_it) continue;
    let _bid = String(_sb_lvl.getBlock(_it.x, _it.y, _it.z).id);
    if (_bid === "minecraft:air" || _bid === "minecraft:cave_air" || _bid === "minecraft:void_air" || _bid === "minecraft:water") {
      _kept.push(_it);
    } else if (_Store) {
      try { _Store.removeDamagedBlock(_it.x, _it.y, _it.z); } catch (_eRmD) {}
    }
  }
  return _kept;
}

function _sb_calcRepairCost(_sb_p, _sb_dmgCount) {
  let _glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _maxG = _sb_getGateMaxHp(_glv);
  let _gateBroken = 0;
  let _gDirs = ["north", "south", "west", "east"];
  for (let _i = 0; _i < _gDirs.length; _i++) {
    let _k = "sb_gate_hp_" + _gDirs[_i];
    if (_sb_p.contains(_k) && _sb_p.getInt(_k) < _maxG) _gateBroken++;
  }
  let _totalItems = _sb_dmgCount + _gateBroken * 4;
  if (_totalItems <= 0) return { cost: 0, gateBroken: 0 };
  return { cost: Math.max(2, Math.min(200, Math.ceil(_totalItems / 3))), gateBroken: _gateBroken };
}

function _sb_scanAndSyncDamagedGhosts(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _list = _sb_pruneDamagedBlocks(_sb_lvl, _sb_p);
  let _meta = _sb_calcRepairCost(_sb_p, _list.length);
  let _lines = [];
  for (let _i = 0; _i < _list.length && _lines.length < 512; _i++) {
    let _it = _list[_i];
    _lines.push(_it.x + "," + _it.y + "," + _it.z + "," + _it.spec);
  }
  let _encoded = _lines.join("\n");
  try {
    let _Net = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
    if (_sb_pl) {
      _Net.sendDamagedGhostsEncoded(_sb_pl, _encoded, _meta.cost);
    } else if (_sb_srv.players) {
      for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
        let _p2 = _sb_srv.players.get(_pi);
        if (_p2) _Net.sendDamagedGhostsEncoded(_p2, _encoded, _meta.cost);
      }
    }
  } catch (_eGhSync) {}
  if (_list.length === 0 && _meta.gateBroken === 0) {
    _sb_replyTarget(_sb_pl || _sb_srv, "§a[周界損毀掃描] §f基地圍牆、城門與戰線橋面目前完好無損！");
  } else {
    _sb_replyTarget(_sb_pl || _sb_srv, "§6§l[周界損毀投影已開啟] §f發現 §e" + _list.length + " 處破損方塊§f・§c" + _meta.gateBroken + " 扇受損城門§f｜預估搶修費：§e" + _meta.cost + " 銅§f（世界內已顯示 3D 橘紅半透明方塊投影，點手機「無人機搶修」或打 §a/bastion repair confirm§f 一鍵修復！）");
  }
}

function _sb_confirmDroneRepair(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _list = _sb_pruneDamagedBlocks(_sb_lvl, _sb_p);
  let _meta = _sb_calcRepairCost(_sb_p, _list.length);
  if (_list.length === 0 && _meta.gateBroken === 0) {
    if (_sb_pl) _sb_pl.tell("§a[工程無人機] §f基地防線與橋面完好無損，無需搶修。");
    return false;
  }
  if (_sb_pl) {
    try {
      let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      if (!_Bridge.chargePlayerCopper(_sb_pl, _meta.cost)) {
        let _held = Number(_Bridge.queryPlayerCopper(_sb_pl));
        _sb_pl.tell("§c[信用幣不足] §f一鍵搶修需 §e" + _meta.cost + " 銅§f，目前持有 §7" + _VE.formatCoins(_held) + "§f。");
        return false;
      }
      _VE.sendHudSync(_sb_pl);
    } catch (_eRepCh) {}
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _restored = 0;
  for (let _i = 0; _i < _list.length; _i++) {
    let _it = _list[_i];
    if (!_it) continue;
    let _bid = String(_it.spec || "minecraft:polished_deepslate").split("|")[0];
    _sb_safeSetBlock(_sb_lvl, _it.x, _it.y, _it.z, _bid, "minecraft:polished_deepslate");
    if (_restored < 16) {
      _sb_spawnBeamParticles(_sb_srv, _cx + 0.5, _cy + 4.0, _cz + 0.5, _it.x + 0.5, _it.y + 0.5, _it.z + 0.5, "minecraft:electric_spark", 6);
    }
    _restored++;
  }
  let _gateFixed = _sb_repairAllBaseDefenses(_sb_srv, _sb_lvl, _sb_p);
  try {
    let _StoreClr = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    if (_StoreClr) {
      _StoreClr.clearDamagedBlocks();
      _StoreClr.syncDamagedGhostsToClients(_sb_lvl);
    }
  } catch (_eClrSt) {}
  try {
    let _Net = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
    if (_sb_srv.players) {
      for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
        let _p2 = _sb_srv.players.get(_pi);
        if (_p2) _Net.sendDamagedGhostsEncoded(_p2, "", 0);
      }
    }
  } catch (_eClrGh) {}
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _cx + " " + (_cy + 1) + " " + _cz + " 1.0 1.25");
  if (_sb_pl) {
    _sb_addMvpStat(_sb_p, "sb_mvp_repairs_json", String(_sb_pl.scoreboardName), Math.max(1, _restored + _gateFixed));
  }
  _sb_srv.tell("§b§l[工程無人機搶修完畢] §f已消耗 §e" + _meta.cost + " 銅§f 修復 §a" + _restored + " 個破損方塊§f 與 §e" + _gateFixed + " 處城門防線！");
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return true;
}

function _sb_loadMvpMap(_sb_p, _sb_key) {
  try {
    let _raw = String(_sb_p.getString(_sb_key) || "{}");
    let _obj = JSON.parse(_raw);
    return (_obj && typeof _obj === "object") ? _obj : {};
  } catch (_eMvpL) {
    return {};
  }
}

function _sb_addMvpStat(_sb_p, _sb_key, _sb_name, _sb_delta) {
  if (!_sb_p || !_sb_name) return;
  let _nm = String(_sb_name).trim();
  if (!_nm) return;
  let _map = _sb_loadMvpMap(_sb_p, _sb_key);
  let _cur = Number(_map[_nm] || 0);
  _map[_nm] = Math.max(0, _cur + Number(_sb_delta || 0));
  _sb_p.putString(_sb_key, JSON.stringify(_map));
}

function _sb_formatMvpSummary(_sb_p) {
  if (!_sb_p) return "尚未累積玩家戰功";
  let _kMap = _sb_loadMvpMap(_sb_p, "sb_mvp_kills_json");
  let _rMap = _sb_loadMvpMap(_sb_p, "sb_mvp_repairs_json");
  let _cMap = _sb_loadMvpMap(_sb_p, "sb_mvp_captures_json");
  let _names = {};
  let _collect = function (_m) {
    for (let _k in _m) {
      if (Object.prototype.hasOwnProperty.call(_m, _k)) _names[_k] = true;
    }
  };
  _collect(_kMap);
  _collect(_rMap);
  _collect(_cMap);
  let _rows = [];
  for (let _nm in _names) {
    if (!Object.prototype.hasOwnProperty.call(_names, _nm)) continue;
    let _k = Number(_kMap[_nm] || 0);
    let _r = Number(_rMap[_nm] || 0);
    let _c = Number(_cMap[_nm] || 0);
    let _score = _k * 2 + _r + _c * 15;
    _rows.push({ name: _nm, k: _k, r: _r, c: _c, score: _score });
  }
  if (_rows.length === 0) {
    return "待統計（擊殺/搶修/奪取據點空投將即時累計 MVP 分數）";
  }
  _rows.sort(function (a, b) { return b.score - a.score; });
  let _parts = [];
  for (let _ri = 0; _ri < Math.min(3, _rows.length); _ri++) {
    let _it = _rows[_ri];
    _parts.push("#" + (_ri + 1) + " " + _it.name + "(殺" + _it.k + "/修" + _it.r + "/奪" + _it.c + ")");
  }
  return _parts.join(" | ");
}

function _sb_pushTelemetryToPlayer(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_pl) return;
  try {
    let _Net = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
    let _tod = Number(_sb_lvl.dayTime());
    let _day = Math.floor(_tod / 24000) + 1;
    let _isNight = (_tod % 24000) >= 12000;
    let _isPaused = _sb_p.getBoolean("sb_paused");
    let _coreHp = _sb_p.getInt("sb_core_hp");
    let _coreMax = Math.max(1, _sb_p.getInt("sb_core_max_hp"));
    let _pSpec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
    let _pBlk = (_pSpec.lv > 0 && _sb_p.getInt("sb_power_blackout_until") > Number(_sb_srv.tickCount));
    let _dirs = _sb_getNightAttackDirs(_sb_p, _day, null, false).map(function(d) { return _sb_dirZh(d).replace("側", ""); }).join("");
    let _ops = _sb_buildWarfrontOutpostList(_sb_p);
    let _opF = 0;
    let _mineF = 0;
    let _mineT = 0;
    let _cratesReady = 0;
    for (let _oi = 0; _oi < _ops.length; _oi++) {
      let _oIt = _ops[_oi];
      let _oIsF = (_oIt.owner === "friendly");
      if (_oIsF) _opF++;
      let _oSp = String(_sb_p.getString("sb_wf_spec_" + _oIt.idx) || "");
      if (_oIt.is_mining || _oSp === "mining") {
        _mineT++;
        if (_oIsF) {
          _mineF++;
          _cratesReady += Math.max(0, _sb_p.getInt("sb_op_crate_stock_" + _oIt.idx));
        }
      }
    }
    let _hqDeposited = Math.max(0, _sb_p.getInt("sb_hq_alloy_crates_deposited"));
    let _activeConvoys = 0;
    let _haltedConvoys = Math.max(0, _sb_p.getInt("sb_convoy_halted_count"));
    try {
      let _cvRaw = String(_sb_p.getString("sb_convoys_json") || "[]");
      if (_cvRaw.charAt(0) === "[") {
        let _cvArr = JSON.parse(_cvRaw);
        if (Array.isArray(_cvArr)) {
          for (let _ci = 0; _ci < _cvArr.length; _ci++) {
            let _cv = _cvArr[_ci];
            if (_cv && _cv.fsmState !== "DESTROYED_RESPAWN" && _cv.fsmState !== "HALTED_SOS") {
              _activeConvoys++;
            }
          }
        }
      }
    } catch (_eCvTel) {}
    let _pylons = _sb_countIntactShieldPylons(_sb_p, _sb_lvl);
    let _dmgList = _sb_loadDamagedBlocks(_sb_p);
    let _dmgMeta = _sb_calcRepairCost(_sb_p, _dmgList.length);
    let _gInfo = _sb_getPlayerHiredGuards(_sb_srv, _sb_lvl, _sb_pl);
    let _ord = _sb_pl.persistentData && _sb_pl.persistentData.contains("sb_squad_order")
      ? String(_sb_pl.persistentData.getString("sb_squad_order") || "hold")
      : String(_sb_p.getString("sb_squad_order") || "hold");
    let _tLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_turret_lv")));
    let _tMode = String(_sb_p.getString("sb_turret_mode") || "balanced");
    let _tKills = Math.max(0, _sb_p.getInt("sb_turret_kills"));
    let _bmActive = Boolean(((_isNight && (_day % 5 === 0)) || _sb_p.getBoolean("sb_bloodmoon_force")) && !_isPaused);
    let _batAlive = _sb_countActiveBatteries(_sb_p);
    let _cActive = Boolean(_sb_p.getBoolean("sb_contract_active"));
    let _cType = String(_sb_p.getString("sb_contract_type") || "");
    let _cProg = Math.max(0, _sb_p.getInt("sb_contract_progress"));
    let _cGoal = Math.max(0, _sb_p.getInt("sb_contract_goal"));
    let _cTimer = Math.max(0, _sb_p.getInt("sb_contract_timer"));
    let _bmPhase = Math.max(0, _sb_p.getInt("sb_bloodmoon_phase"));
    let _bmSappers = Math.max(0, _sb_p.getInt("sb_bm_sappers_alive"));
    let _mvpSummary = _sb_formatMvpSummary(_sb_p);
    let _shipyardBuilt = Boolean(_sb_p.getBoolean("sb_ct_shipyard_built"));
    let _orbitalExports = Math.max(0, _sb_p.getInt("sb_ct_orbital_exports"));
    let _airdropActive = Boolean(_sb_p.getBoolean("sb_airdrop_active"));
    let _airdropPos = _airdropActive
      ? (_sb_p.getInt("sb_airdrop_x") + "," + _sb_p.getInt("sb_airdrop_y") + "," + _sb_p.getInt("sb_airdrop_z"))
      : "";
    let _convoyMode = String(_sb_p.getString("sb_convoy_mode") || "armed_escort");
    let _ambCrew = Math.max(0, _sb_p.getInt("sb_ambient_crew_count"));
    _Net.sendTelemetry(
      _sb_pl, _day, _isNight, _isPaused, _coreHp, _coreMax,
      _pSpec.lv, _pSpec.kw, _pBlk, _dirs,
      _opF, _ops.length, _pylons,
      _dmgList.length, _dmgMeta.cost, _gInfo.total, _ord,
      _tLv, _tMode, _tKills, _bmActive, _batAlive,
      _cActive, _cType, _cProg, _cGoal, _cTimer, _bmPhase, _bmSappers,
      _mvpSummary, _shipyardBuilt, _orbitalExports, _airdropActive, _airdropPos,
      _convoyMode, _ambCrew,
      _mineF, _mineT, _cratesReady, _hqDeposited, _activeConvoys, _haltedConvoys
    );
  } catch (_eTel) {}
}

function _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_srv.players || !_sb_lvl || !_sb_p) return;
  for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
    let _pl = _sb_srv.players.get(_pi);
    if (_pl) _sb_pushTelemetryToPlayer(_sb_srv, _sb_lvl, _sb_p, _pl);
  }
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
    _sb_emitAlert(_sb_srv, _sb_p, "warn", "§d§l[進攻方位鎖定] §f第 " + _day + " 夜敵潮將從【§e" + _names.join("、") + "§f】方向逼近基地（共 " + _chosen.length + " 面）！");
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
    1: { lv: 1, kw: 100, label: "CelesTech 熱電火力站", dmgScale: 1.0, coreBlock: "celestech:thermoelectric_generator" },
    2: { lv: 2, kw: 300, label: "CelesTech 太陽能矩陣", dmgScale: 0.9, coreBlock: "celestech:solar_panel" },
    3: { lv: 3, kw: 800, label: "CelesTech 光熱儲能電廠", dmgScale: 0.8, coreBlock: "celestech:energy_bank" },
    4: { lv: 4, kw: 2000, label: "CelesTech 矮星反應爐", dmgScale: 0.55, coreBlock: "celestech:dwarf_reactor" },
    5: { lv: 5, kw: 5000, label: "CelesTech 彭羅斯星核電網", dmgScale: 0.4, coreBlock: "celestech:penrose_engine" }
  };
  let _k = Math.max(0, Math.min(5, Number((_sb_plv !== undefined && _sb_plv !== null) ? _sb_plv : 0)));
  return _specs[_k] || _specs[0];
}

function _sb_computeBaseStage(_sb_p) {
  if (!_sb_p) return { stage: 1, name: "露天營地", next: "建造 Lv1 圍牆防線" };
  let _wlv = Math.max(0, _sb_p.getInt("sb_wall_lv"));
  let _plv = Math.max(0, _sb_p.getInt("sb_power_lv"));
  let _ae2 = Boolean(_sb_p.getBoolean("sb_ae2_unlocked"));
  let _mffs = Boolean(_sb_p.getBoolean("sb_mffs_shield_built") || _sb_p.getInt("sb_mffs_lv") >= 1);
  let _drone = Math.max(0, _sb_p.getInt("sb_ct_drone_lv"));
  let _ship = Boolean(_sb_p.getBoolean("sb_ct_shipyard_built"));
  let _can = Boolean(_sb_p.getBoolean("sb_ct_cannon_built"));
  let _st = 1;
  if (_wlv >= 1) _st = 2;
  if (_wlv >= 2) _st = 3;
  if (_st >= 3 && _plv >= 2 && _ae2) _st = 4;
  if (_wlv >= 3 && _st >= 3) _st = Math.max(_st, 5);
  if (_st >= 5 && _plv >= 3 && (_mffs || _drone >= 1)) _st = 6;
  if (_wlv >= 4) _st = Math.max(_st, 7);
  if (_st >= 7 && _plv >= 4 && _ship) _st = 8;
  if (_wlv >= 5) _st = Math.max(_st, 9);
  if (_st >= 9 && _plv >= 5 && _can) _st = 10;
  let _names = {
    1: "T0 露天營地",
    2: "Lv1 戰術圍牆防線",
    3: "Lv2 二層指揮要塞",
    4: "電力＆B1 AE2 樞紐",
    5: "Lv3 外城擴張戰線",
    6: "力場＆無人機軍工網",
    7: "Lv4 重裝停機要塞",
    8: "聚變電網＆軌道船塢",
    9: "Lv5 終極鋼鐵堡壘",
    10: "星際軌道總反攻完全體"
  };
  let _hints = {
    1: "建造 Lv1 圍牆與城門 (53×53)",
    2: "擴建 Lv2 二層HQ＋B1地堡",
    3: "電網 Lv2＋B1 AE2 機房",
    4: "擴建 Lv3 外城 (73×73)",
    5: "電網 Lv3＋MFFS力場或無人機機庫",
    6: "擴建 Lv4 要塞＆停機坪 (97×97)",
    7: "聚變電網 Lv4＋建造軌道造船廠",
    8: "擴建 Lv5 終極要塞 (121×121)",
    9: "星核電網 Lv5＋建造恆星軌道砲",
    10: "全力殲滅敵方主堡奪取勝利"
  };
  return { stage: _st, name: _names[_st] || "戰略基地", next: _hints[_st] || "" };
}

function _sb_getPowerPlantCenter(_sb_p, _sb_plv) {
  if (typeof _sb_getZoneAnchor === "function") {
    return _sb_getZoneAnchor(_sb_p, "zone_c_reactor", 18, 0, -13);
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  return { x: _cx + 18, y: _cy, z: _cz - 13 };
}

function _sb_setPowerLamps(_sb_lvl, _sb_p, _lit) {
  if (!_sb_lvl || !_sb_p) return;
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  let _plv = Math.max(1, _sb_p.getInt("sb_power_lv"));
  let _corners = (_plv >= 4) ? [[-4, -3], [-4, 3], [4, -3], [4, 3]] : [[-2, -2], [-2, 2], [2, -2], [2, 2]];
  let _litStr = _lit ? "true" : "false";
  for (let _ci = 0; _ci < _corners.length; _ci++) {
    for (let _dy = 2; _dy <= 4; _dy++) {
      try {
        let _blk = _sb_lvl.getBlock(_px + _corners[_ci][0], _py + _dy, _pz + _corners[_ci][1]);
        if (String(_blk.id) === "minecraft:redstone_lamp" || (_dy === 2 && _plv < 4)) {
          _blk.set("minecraft:redstone_lamp", { lit: _litStr });
        }
      } catch (_eLmp) {}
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
  if (_act === "tp") {
    if (typeof _sb_cmdTpPanel === "function") _sb_cmdTpPanel(_sb_srv, _sb_lvl, _sb_p, _sb_pl);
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
    let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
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

  let _chargedFromWallet = false;
  if (!_usedBeacon) {
    let _charged = false;
    try {
      let _BridgeCls = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      _charged = Boolean(_BridgeCls.chargePlayerCopper(_sb_pl, _cost));
    } catch (_eChg) {}
    if (!_charged) {
      let _ironCost = Math.floor(_cost / 10);
      _sb_pl.tell("§c[戰術輪盤] §f資金不足！遠端呼叫需 §e" + _ironCost + " 鐵幣§f（或背包持有對應支援信標）。");
      return;
    }
    _chargedFromWallet = true;
    _sb_updateBaseVaultDisplay(_sb_srv, _sb_lvl, _sb_p, true);
  }
  let _supOk = _sb_executeSupport(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _act, false);
  if (!_supOk && _chargedFromWallet) {
    try {
      let _VECls = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      _VECls.addBalance(_sb_pl, _cost);
      _sb_updateBaseVaultDisplay(_sb_srv, _sb_lvl, _sb_p, true);
    } catch (_eRef) {}
  }
}

function _sb_cmdPower(_sb_srv, _sb_lvl, _sb_p, _sb_target, _sb_sub) {
  let _sub = String(_sb_sub || "status").trim().toLowerCase();
  if (_sub === "repair" || _sub === "restart") {
    _sb_repairPowerPlant(_sb_srv, _sb_lvl, _sb_p, (_sb_target && typeof _sb_target.scoreboardName === "string") ? _sb_target : null);
    return;
  }
  if (_sub === "upgrade") {
    _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_target, "power_grid");
    return;
  }
  if (_sub === "disaster") {
    if (typeof _sb_startWeatherDisaster === "function") {
      _sb_startWeatherDisaster(_sb_srv, _sb_lvl, _sb_p, "ion_storm", 1200, true);
    }
    _sb_replyTarget(_sb_target, "§5[電網天災測試] §f已觸發純電網天災癱瘓（離子電磁風暴，無額外偷襲怪，MFFS 與全砲塔斷電）！");
    return;
  }
  let _spec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _blk = _sb_p.getInt("sb_power_blackout_until");
  let _remSec = (_blk > _sb_srv.tickCount) ? Math.ceil((_blk - _sb_srv.tickCount) / 20) : 0;
  if (_spec.lv <= 0 && _remSec <= 0) {
    _sb_replyTarget(_sb_target, "§e[基地電網 Lv0] §f尚未建置電網 (0 kW) — 請至基地控制台解鎖「Lv1 應急柴油發電站」開啟供電系統！");
    return;
  }
  let _stateStr = (_remSec > 0) ? ("§c天災斷電停擺中 (" + _remSec + "s 後自動復電／可至電廠主控台手動緊急重啟)") : "§a正常供電中";
  _sb_replyTarget(_sb_target, "§b[基地電網 Lv" + _spec.lv + "] §f" + _spec.label + "（" + _spec.kw + " kW）| " + _stateStr + " §f| 座標=(" + _sb_p.getInt("sb_power_x") + ", " + _sb_p.getInt("sb_power_z") + ")");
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
    return _sb_cls("net.neoforged.neoforge.server.ServerLifecycleHooks").getCurrentServer();
  } catch (_eSrvH) {}
  return null;
}

function _sb_markPlayerPlacedBlock(_sb_p, _sb_x, _sb_y, _sb_z, _sb_srvOpt) {
  let _srv = _sb_getServerSafe(_sb_srvOpt);
  if (_srv) {
    try {
      _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData").markPlaced(_srv, Math.floor(_sb_x), Math.floor(_sb_y), Math.floor(_sb_z));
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
      _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData").unmarkPlaced(_srv, Math.floor(_sb_x), Math.floor(_sb_y), Math.floor(_sb_z));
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
      if (_sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData").isPlayerPlaced(_srv, Math.floor(_sb_x), Math.floor(_sb_y), Math.floor(_sb_z))) {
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
      _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData").clearInBox(_srv, Math.floor(_x1), Math.floor(_y1), Math.floor(_z1), Math.floor(_x2), Math.floor(_y2), Math.floor(_z2));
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
  if (Math.abs(_bx - _cx) <= (_wallR + 5) && Math.abs(_bz - _cz) <= (_wallR + 5) && _by >= (_cy - 10) && _by <= (_cy + 32)) {
    return true;
  }
  let _px = _sb_p.getInt("sb_power_x");
  let _pz = _sb_p.getInt("sb_power_z");
  let _prx = (_sb_p.getInt("sb_power_lv") >= 4) ? 5 : 3;
  let _prz = (_sb_p.getInt("sb_power_lv") >= 4) ? 4 : 3;
  if (Math.abs(_bx - _px) <= _prx && Math.abs(_bz - _pz) <= _prz && _by >= (_cy - 4) && _by <= (_cy + 8)) {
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

  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _Hand = _sb_cls("net.minecraft.world.InteractionHand");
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
  let _destroyed = false;
  let _handledPersisted = false;
  try {
    let _PbdDmgCls = _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData");
    if (_PbdDmgCls) {
      let _dmgRes = _PbdDmgCls.damageBlock(_sb_lvl, _picked[0], _picked[1], _picked[2], Math.max(1, Math.round(_power)), Math.max(8, Math.round(_maxDur)));
      _destroyed = (_dmgRes && Number(_dmgRes[2]) === 1);
      _handledPersisted = true;
    }
  } catch (_ePbdDmg) {}
  if (!_handledPersisted) {
    let _entry = _sb_blockDamageMap[_key];
    if (!_entry || (_sb_tick - _entry.lastTick) > 600) {
      _entry = { dmg: 0.0, lastTick: _sb_tick, entityId: Number(_sb_ent.id || 1) };
    }
    _entry.dmg += _power;
    _entry.lastTick = _sb_tick;
    let _entId = Number(_sb_ent.id || _entry.entityId || 1);
    _entry.entityId = _entId;
    _sb_blockDamageMap[_key] = _entry;
    _destroyed = (_entry.dmg >= _maxDur);
    if (!_destroyed) {
      let _stage = Math.min(9, Math.max(0, Math.floor((_entry.dmg / _maxDur) * 10)));
      try { _sb_lvl.destroyBlockProgress(_entId, _pickedPos, _stage); } catch (_eProg) {}
    } else {
      try { _sb_lvl.destroyBlockProgress(_entId, _pickedPos, -1); } catch (_eClrP) {}
      delete _sb_blockDamageMap[_key];
    }
  }

  try { _sb_ent.swing(_Hand.MAIN_HAND); } catch (_eSw) {}
  if (_destroyed) {
    _sb_lvl.destroyBlock(_pickedPos, false);
    delete _sb_blockDamageMap[_key];
    _sb_unmarkPlayerPlacedBlock(_sb_p, _picked[0], _picked[1], _picked[2], _sb_srv);
    _sb_srv.runCommandSilent("playsound minecraft:block.stone.break hostile @a " + _picked[0] + " " + _picked[1] + " " + _picked[2] + " 0.9 0.85");
    _sb_srv.runCommandSilent("particle minecraft:crit " + (_picked[0] + 0.5) + " " + (_picked[1] + 0.5) + " " + (_picked[2] + 0.5) + " 0.35 0.35 0.35 0.08 8 force");
    let _lastAlert = _sb_p.getInt("sb_last_player_fort_break_alert");
    if (_lastAlert === 0 || (_sb_tick - _lastAlert) >= 200) {
      _sb_p.putInt("sb_last_player_fort_break_alert", _sb_tick);
      _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e[防禦工事遭破拆] §f敵軍突破了玩家搭建的阻擋方塊 §e(" + _picked[0] + ", " + _picked[1] + ", " + _picked[2] + ")§f！");
    }
    return true;
  } else {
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
    let _pSafe = null;
    try {
      let _srvS = (typeof _sb_getServerSafe === "function") ? _sb_getServerSafe(null) : null;
      if (_srvS && _srvS.persistentData) _pSafe = _srvS.persistentData;
    } catch (_ePs) {}
    let _rawGates = _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _pSafe ? Math.max(1, _pSafe.getInt("sb_wall_lv")) : 1, _pSafe);
    let _gates = [];
    for (let _gi0 = 0; _gi0 < _rawGates.length; _gi0++) {
      let _rg = _rawGates[_gi0];
      let _vx = (_rg.ux !== undefined) ? Number(_rg.ux) : ((_rg.face === "west") ? -1 : ((_rg.face === "east") ? 1 : 0));
      let _vz = (_rg.uz !== undefined) ? Number(_rg.uz) : ((_rg.face === "north") ? -1 : ((_rg.face === "south") ? 1 : 0));
      _gates.push({ dir: _rg.dir, vx: _vx, vz: _vz, gx: _rg.gx, gy: (_rg.gy !== undefined ? _rg.gy : _sb_cy), gz: _rg.gz });
    }
    let _prefIdx = 0;
    let _bestDot = -999999;
    let _entLen = Math.max(1.0, Math.hypot(_dx, _dz));
    for (let _di = 0; _di < _gates.length; _di++) {
      let _dot = (_dx / _entLen) * _gates[_di].vx + (_dz / _entLen) * _gates[_di].vz;
      if (_dot > _bestDot) { _bestDot = _dot; _prefIdx = _di; }
    }
    let _order = [_gates[_prefIdx]];
    for (let _gi = 0; _gi < _gates.length; _gi++) {
      if (_gi !== _prefIdx) _order.push(_gates[_gi]);
    }

    let _chosen = null;
    for (let _oi = 0; _oi < _order.length && !_chosen; _oi++) {
      let _g = _order[_oi];
      let _distOut = 8 + ((_oi + Math.floor(Math.random() * 6)) % 6);
      let _jit = Math.floor(Math.random() * 7) - 3;
      let _tx = Math.round(_g.gx + _g.vx * _distOut + (-_g.vz * _jit));
      let _tz = Math.round(_g.gz + _g.vz * _distOut + (_g.vx * _jit));
      let _ty = _sb_findSurfaceY(_sb_lvl, _tx, _tz);
      if (_ty >= (_sb_cy - 6) && _ty <= (_sb_cy + 12)) {
        _chosen = { x: _tx, y: _ty, z: _tz, gx: _g.gx, gy: _g.gy, gz: _g.gz };
      }
    }
    if (!_chosen) {
      let _fg = _order[0];
      _chosen = { x: Math.round(_fg.gx + _fg.vx * 6), y: _fg.gy, z: Math.round(_fg.gz + _fg.vz * 6), gx: _fg.gx, gy: _fg.gy, gz: _fg.gz };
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
    try { _sb_ent.getNavigation().moveTo(_chosen.gx + 0.5, _chosen.gy, _chosen.gz + 0.5, 1.25); } catch (_eNavR) {}
    return true;
  } catch (_eReloc) {
    console.warn("[StarfallBastion] Reloc error: " + _eReloc);
  }
  return false;
}

function _sb_sweepUndergroundBaseMobs(_sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl || !_sb_p) return 0;
  let _relocated = 0;
  let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));
  let _srvTick = (_sb_lvl.server) ? Number(_sb_lvl.server.tickCount) : 0;
  try {
    let _toRelocate = _sb_cls("com.starfall.bridge.StarfallServerHotpaths").sweepUndergroundBaseMobs(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _wallR);
    if (_toRelocate) {
      for (let _ri = 0; _ri < _toRelocate.size(); _ri++) {
        if (_sb_relocateToOuterApproach(_sb_lvl, _toRelocate.get(_ri), _sb_cx, _sb_cy, _sb_cz, _wallR, _srvTick)) {
          _relocated++;
        }
      }
    }
    return _relocated;
  } catch (_eHotUg) {}
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _scanR = _wallR + 14;
    let _box = new _AABB(_sb_cx - _scanR, -64, _sb_cz - _scanR, _sb_cx + _scanR, _sb_cy - 3.0, _sb_cz + _scanR);
    let _list = _sb_lvl.getEntitiesWithin(_box);
    for (let _i = 0; _i < _list.size(); _i++) {
      let _ent = _list.get(_i);
      if (!_sb_isHostileEnemy(_ent)) continue;
      if (_ent.tags && (_ent.tags.contains("sb_apex_boss") || _ent.tags.contains("sb_citadel_aa") || _ent.tags.contains("sb_citadel_guard") || _ent.tags.contains("sb_citadel_boss"))) continue;
      let _isWaveMob = Boolean(_ent.tags && (_ent.tags.contains("sb_tri_mob") || _ent.tags.contains("sb_lane_enemy") || _ent.tags.contains("sb_cap_defender")));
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
      if (String(_blk.id || "") === "mffs:force_field") {
        _sb_ev.removeAffectedBlock(_blk);
      } else if (_sb_isBaseInvincibleBlock(_sb_ev.level, _sb_p, _blk.x, _blk.y, _blk.z)) {
        _sb_ev.removeAffectedBlock(_blk);
      } else if (typeof _sb_isOutpostCoreOrChestBlock === "function" && _sb_isOutpostCoreOrChestBlock(_sb_p, _blk.x, _blk.y, _blk.z)) {
        _sb_ev.removeAffectedBlock(_blk);
      } else if (_sb_isInArchDecoBox(_sb_p, _blk.x, _blk.y, _blk.z) && !_sb_isFunctionalProtectedBlock(String(_blk.id || ""))) {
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
    _sb_id === "mffs:force_field" ||
    _sb_id.indexOf("mffs:force_field") === 0 ||
    _sb_id.indexOf("leaves") !== -1 ||
    _sb_id.indexOf("log") !== -1 ||
    _sb_id.indexOf("wood") !== -1 ||
    _sb_id.indexOf("sapling") !== -1 ||
    (_sb_id.indexOf("grass") !== -1 && _sb_id !== "minecraft:grass_block") ||
    _sb_id.indexOf("fern") !== -1 ||
    _sb_id.indexOf("flower") !== -1 ||
    _sb_id.indexOf("vine") !== -1 ||
    _sb_id === "minecraft:snow" ||
    _sb_id === "minecraft:powder_snow" ||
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

function _sb_findNaturalSurfaceY(_sb_lvl, _sb_x, _sb_z, _sb_skipY) {
  let _srv = _sb_lvl ? _sb_lvl.server : null;
  let _DataCls = null;
  if (_srv) {
    try { _DataCls = _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData"); } catch (_eDc) {}
  }
  let _n = _sb_nat();
  let _mp = _n.SHARED_MP;
  let _yTop = 200;
  if (_n.HM_WORLD_SURFACE && typeof _sb_lvl.getHeight === "function") {
    try {
      let _ws = Number(_sb_lvl.getHeight(_n.HM_WORLD_SURFACE, _sb_x, _sb_z));
      if (isFinite(_ws) && _ws >= 48 && _ws < _yTop) _yTop = _ws;
    } catch (_eWsN) {}
  }
  for (let _sb_y = _yTop; _sb_y >= 48; _sb_y--) {
    if (typeof _sb_skipY === "number" && _sb_y === _sb_skipY) continue;
    _mp.set(_sb_x, _sb_y, _sb_z);
    let _st = _sb_lvl.getBlockState(_mp);
    if (_st.isAir()) continue;
    let _sb_id = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
    if (_sb_isSurfaceIgnored(_sb_id)) continue;
    if (_DataCls && _srv && _DataCls.isPlayerPlaced(_srv, _sb_x, _sb_y, _sb_z)) continue;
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

function _sb_isWaterLikeId(_sb_id) {
  return (
    _sb_id === "minecraft:water" ||
    _sb_id === "minecraft:flowing_water" ||
    _sb_id === "minecraft:kelp" ||
    _sb_id === "minecraft:kelp_plant" ||
    _sb_id === "minecraft:seagrass" ||
    _sb_id === "minecraft:tall_seagrass" ||
    _sb_id === "minecraft:bubble_column" ||
    _sb_id === "minecraft:ice" ||
    _sb_id === "minecraft:frosted_ice"
  );
}

function _sb_sampleTerrainProfile(_sb_lvl, _sb_x, _sb_z) {
  let _waterY = null;
  let _n = _sb_nat();
  let _mp = _n.SHARED_MP;
  let _yTop = 200;
  if (_n.HM_WORLD_SURFACE && typeof _sb_lvl.getHeight === "function") {
    try {
      let _ws = Number(_sb_lvl.getHeight(_n.HM_WORLD_SURFACE, _sb_x, _sb_z));
      if (isFinite(_ws) && _ws >= 44 && _ws < _yTop) _yTop = _ws;
    } catch (_eWsT) {}
  }
  for (let _y = _yTop; _y >= 44; _y--) {
    _mp.set(_sb_x, _y, _sb_z);
    let _st = _sb_lvl.getBlockState(_mp);
    if (_st.isAir()) continue;
    let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
    if (_sb_isSurfaceIgnored(_bid)) continue;
    if (_sb_isWaterLikeId(_bid)) {
      if (_waterY === null) _waterY = _y + 1;
      continue;
    }
    return {
      groundY: _y + 1,
      y: _y + 1,
      waterY: _waterY,
      isWater: (_waterY !== null && _waterY >= (_y + 1))
    };
  }
  return { groundY: 63, y: 63, waterY: _waterY, isWater: (_waterY !== null) };
}

function _sb_safeSetEntityPos(_sb_ent, _sb_x, _sb_y, _sb_z) {
  if (!_sb_ent) return false;
  let _nx = Number(_sb_x);
  let _ny = Number(_sb_y);
  let _nz = Number(_sb_z);
  if (!isFinite(_nx) || !isFinite(_ny) || !isFinite(_nz)) {
    console.warn("[StarfallBastion] Blocked non-finite setPosition(" + _sb_x + "," + _sb_y + "," + _sb_z + ") on " + String(_sb_ent.type || "unknown"));
    return false;
  }
  _ny = Math.max(-60.0, Math.min(320.0, _ny));
  try {
    _sb_ent.setPosition(_nx, _ny, _nz);
    return true;
  } catch (_eSp) {
    return false;
  }
}

function _sb_findSafeSurfaceStepY(_sb_lvl, _sb_x, _sb_z, _sb_refY) {
  let _ref = Math.round(Number(_sb_refY || 64));
  let _yTop = Math.min(200, _ref + 14);
  let _yBot = Math.max(48, _ref - 14);
  let _scanCol = function (_sx, _sz) {
    for (let _y = _yTop; _y >= _yBot; _y--) {
      let _bid = String(_sb_lvl.getBlock(_sx, _y, _sz).id);
      if (_sb_isSurfaceIgnored(_bid)) continue;
      if (_sb_isWaterLikeId(_bid)) return { y: _y + 1, water: true };
      return { y: _y + 1, water: false };
    }
    return null;
  };
  let _hit = _scanCol(_sb_x, _sb_z);
  if (_hit && !_hit.water) return _hit.y;
  let _lat = [[2, 0], [-2, 0], [0, 2], [0, -2], [4, 0], [-4, 0], [0, 4], [0, -4]];
  for (let _li = 0; _li < _lat.length; _li++) {
    let _alt = _scanCol(_sb_x + _lat[_li][0], _sb_z + _lat[_li][1]);
    if (_alt && !_alt.water) return _alt.y;
  }
  if (_hit) return _hit.y;
  return _sb_findSurfaceY(_sb_lvl, _sb_x, _sb_z);
}

let _sb_NAT_CACHE = null;
function _sb_nat() {
  if (_sb_NAT_CACHE !== null) return _sb_NAT_CACHE;
  let _MBP = _sb_cls("net.minecraft.core.BlockPos$MutableBlockPos");
  let _Blocks = _sb_cls("net.minecraft.world.level.block.Blocks");
  let _Reg = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
  let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
  let _HM = null;
  try { _HM = _sb_cls("net.minecraft.world.level.levelgen.Heightmap$Types"); } catch (_eHmN) {}
  _sb_NAT_CACHE = {
    MBP: _MBP,
    SHARED_MP: new _MBP(),
    Reg: _Reg,
    RL: _RL,
    HM_WORLD_SURFACE: _HM ? _HM.WORLD_SURFACE : null,
    HM_MOTION_BLOCKING: _HM ? _HM.MOTION_BLOCKING : null,
    STATES: {},
    AIR: _Blocks.AIR.defaultBlockState(),
    POLISHED_BASALT: _Blocks.POLISHED_BASALT.defaultBlockState(),
    POLISHED_DEEPSLATE: _Blocks.POLISHED_DEEPSLATE.defaultBlockState(),
    DEEPSLATE_TILES: _Blocks.DEEPSLATE_TILES.defaultBlockState(),
    DEEPSLATE_BRICKS: _Blocks.DEEPSLATE_BRICKS.defaultBlockState(),
    COBBLED_DEEPSLATE: _Blocks.COBBLED_DEEPSLATE.defaultBlockState(),
    GRAY_CONCRETE: _Blocks.GRAY_CONCRETE.defaultBlockState(),
    IRON_BARS: _Blocks.IRON_BARS.defaultBlockState(),
    IRON_BLOCK: _Blocks.IRON_BLOCK.defaultBlockState(),
    BEACON: _Blocks.BEACON.defaultBlockState(),
    SEA_LANTERN: _Blocks.SEA_LANTERN.defaultBlockState()
  };
  return _sb_NAT_CACHE;
}

function _sb_resolveBlockState(_sb_n, _sb_id) {
  let _id = String(_sb_id || "");
  if (!_id) return null;
  if (_id === "minecraft:air") return _sb_n.AIR;
  let _cached = _sb_n.STATES[_id];
  if (_cached !== undefined) return _cached;
  let _st = null;
  try {
    let _rl = _sb_n.RL.tryParse(_id);
    if (_rl && _sb_n.Reg.BLOCK.containsKey(_rl)) {
      _st = _sb_n.Reg.BLOCK.get(_rl).defaultBlockState();
    }
  } catch (_eRbs) {}
  _sb_n.STATES[_id] = _st;
  return _st;
}

function _sb_clearBlockEntityAt(_sb_lvl, _sb_pos) {
  if (!_sb_lvl || !_sb_pos) return;
  try {
    let _be = _sb_lvl.getBlockEntity(_sb_pos);
    if (!_be) return;
    let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
    let _emptyStack = _ItemStack ? _ItemStack.EMPTY : null;
    try { if (typeof _be.setLootTable === "function") _be.setLootTable(null, 0); } catch (_eLt) {}
    try { if (typeof _be.clearContent === "function") _be.clearContent(); } catch (_eCc) {}
    try { if (typeof _be.clear === "function") _be.clear(); } catch (_eCl) {}
    if (_emptyStack !== null) {
      try {
        if (typeof _be.getContainerSize === "function" && typeof _be.setItem === "function") {
          let _csz = Number(_be.getContainerSize());
          for (let _ci = 0; _ci < _csz; _ci++) {
            try { _be.setItem(_ci, _emptyStack); } catch (_eSiC) {}
          }
        }
      } catch (_eCtn) {}
    }
    try {
      if (typeof _be.getInternalInventory === "function") {
        let _inv = _be.getInternalInventory();
        if (_inv && typeof _inv.size === "function") {
          let _sz = Number(_inv.size());
          for (let _si = 0; _si < _sz; _si++) {
            if (_emptyStack !== null) {
              try { if (typeof _inv.setItemDirect === "function") _inv.setItemDirect(_si, _emptyStack); } catch (_eSd) {}
              try { if (typeof _inv.setStackInSlot === "function") _inv.setStackInSlot(_si, _emptyStack); } catch (_eSs) {}
            }
            if (typeof _inv.extractItem === "function") {
              try {
                let _exGuard = 0;
                while (_exGuard++ < 16 && !_inv.extractItem(_si, 64, false).isEmpty()) {}
              } catch (_eEx) {}
            }
            try { if (typeof _inv.sendChangeNotification === "function") _inv.sendChangeNotification(_si); } catch (_eCn) {}
          }
        }
      }
    } catch (_eGi) {}
    try { if (typeof _be.setChanged === "function") _be.setChanged(); } catch (_eSc) {}
    try { if (typeof _be.markForUpdate === "function") _be.markForUpdate(); } catch (_eMu) {}
  } catch (_eBeClr) {}
}

function _sb_clearColumnAir(_sb_lvl, _sb_wx, _sb_wz, _sb_yFrom, _sb_yTo, _sb_mpos) {
  let _n = _sb_nat();
  let _mp = _sb_mpos || _n.SHARED_MP;
  let _yTop = _sb_yTo;
  if (_n.HM_WORLD_SURFACE && typeof _sb_lvl.getHeight === "function") {
    try {
      let _ws = Number(_sb_lvl.getHeight(_n.HM_WORLD_SURFACE, _sb_wx, _sb_wz));
      if (isFinite(_ws)) {
        if (_ws <= _sb_yFrom) return;
        if (_ws < _yTop) _yTop = _ws;
      }
    } catch (_eWsC) {}
  }
  // Clear attached fragile foliage/mushrooms/torches at _yTop + 1 before clearing _yTop downward
  _mp.set(_sb_wx, _yTop + 1, _sb_wz);
  let _stAbove = _sb_lvl.getBlockState(_mp);
  if (!_stAbove.isAir()) {
    let _bidAbove = String(_n.Reg.BLOCK.getKey(_stAbove.getBlock()).toString());
    if (_sb_isFoliageOrTrunk(_bidAbove) || _bidAbove.indexOf("torch") !== -1 || _bidAbove.indexOf("carpet") !== -1) {
      if (_stAbove.hasBlockEntity()) _sb_clearBlockEntityAt(_sb_lvl, _mp);
      _sb_lvl.setBlock(_mp, _n.AIR, 50);
    }
  }
  // Top-down + flag 50 (UPDATE_CLIENTS | UPDATE_KNOWN_SHAPE | UPDATE_SUPPRESS_DROPS) prevents seeds/beds/cells popping
  for (let _y = _yTop; _y >= _sb_yFrom; _y--) {
    _mp.set(_sb_wx, _y, _sb_wz);
    let _st = _sb_lvl.getBlockState(_mp);
    if (!_st.isAir()) {
      if (_st.hasBlockEntity()) _sb_clearBlockEntityAt(_sb_lvl, _mp);
      _sb_lvl.setBlock(_mp, _n.AIR, 50);
    }
  }
}

function _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_rad, _sb_sweepAll) {
  if (!_sb_lvl) return;
  try {
    let _n = _sb_nat();
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _ItemEnt = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
    let _r = Math.max(68, Number(_sb_rad || 68));
    let _box = new _AABB(_sb_cx - _r, _sb_cy - 18, _sb_cz - _r, _sb_cx + _r, _sb_cy + 42, _sb_cz + _r);
    let _ents = (typeof _sb_lvl.getEntitiesOfClass === "function")
      ? _sb_lvl.getEntitiesOfClass(_ItemEnt, _box)
      : _sb_lvl.getEntitiesWithin(_box);
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (!(_e instanceof _ItemEnt) || !_e.isAlive()) continue;
      let _st = null;
      try { _st = _e.getItem(); } catch (_eGi) {}
      if (!_st || _st.isEmpty()) continue;
      let _id = "";
      try {
        if (_n && _n.Reg && _n.Reg.ITEM && typeof _st.getItem === "function") {
          _id = String(_n.Reg.ITEM.getKey(_st.getItem()).toString());
        }
      } catch (_eRk) {}
      if (!_id) _id = String(_st.id || "");
      if (_id.indexOf("starfall_bastion:") === 0 && _id.indexOf("_crate") !== -1) continue;
      let _isKnownBuildDrop = (
        _id === "minecraft:wheat_seeds" ||
        _id === "minecraft:brown_mushroom" ||
        _id === "minecraft:red_mushroom" ||
        _id === "minecraft:stick" ||
        _id === "minecraft:apple" ||
        _id.indexOf("_bed") !== -1 ||
        _id.indexOf("sapling") !== -1 ||
        _id.indexOf("leaves") !== -1 ||
        _id === "minecraft:short_grass" ||
        _id === "minecraft:tall_grass" ||
        _id === "minecraft:fern" ||
        _id === "minecraft:large_fern" ||
        _id === "minecraft:dandelion" ||
        _id === "minecraft:poppy" ||
        _id === "minecraft:oak_door" ||
        _id === "minecraft:iron_door" ||
        _id === "minecraft:torch" ||
        _id === "minecraft:vine" ||
        _id === "minecraft:moss_carpet" ||
        _id === "minecraft:snowball" ||
        (_id.indexOf("ae2:") === 0 && _id.indexOf("item_storage_cell") !== -1) ||
        _id === "ae2:drive"
      );
      if (!_isKnownBuildDrop && _sb_sweepAll) {
        let _owner = null;
        try { _owner = _e.getOwner(); } catch (_eOw) {}
        let _age = (typeof _e.getAge === "function") ? Number(_e.getAge()) : Number(_e.age || 0);
        if (!_owner && _age <= 120) _isKnownBuildDrop = true;
      }
      if (_isKnownBuildDrop) {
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
    _sb_id.indexOf("mushroom") !== -1 ||
    (_sb_id.indexOf("grass") !== -1 && _sb_id !== "minecraft:grass_block") ||
    _sb_id === "minecraft:snow" ||
    _sb_id === "minecraft:powder_snow" ||
    _sb_id === "minecraft:dandelion" ||
    _sb_id === "minecraft:poppy" ||
    _sb_id === "minecraft:dead_bush" ||
    _sb_id === "minecraft:azalea" ||
    _sb_id === "minecraft:flowering_azalea" ||
    _sb_id === "minecraft:bamboo" ||
    _sb_id === "minecraft:sugar_cane" ||
    _sb_id === "minecraft:sweet_berry_bush"
  );
}

function _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_innerR, _sb_outerR, _sb_yTo) {
  let _n = _sb_nat();
  let _mp = _n.SHARED_MP || new _n.MBP();
  let _yCap = Math.min(Number(_sb_yTo !== undefined ? _sb_yTo : (_sb_cy + 28)), _sb_cy + 28);
  let _hmWs = _n.HM_WORLD_SURFACE || _n.HM_MOTION_BLOCKING;
  let _outerLeafR = _sb_outerR + 4;
  for (let _dx = -_outerLeafR; _dx <= _outerLeafR; _dx++) {
    for (let _dz = -_outerLeafR; _dz <= _outerLeafR; _dz++) {
      let _ring = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_ring <= _sb_innerR) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isOuterLeafHalo = (_ring > _sb_outerR);
      let _isFullClear = !_isOuterLeafHalo && (_sb_innerR === 0) && ((_ring <= _sb_innerR + 4) || (Math.abs(_dx) <= 3) || (Math.abs(_dz) <= 3));
      let _startY = _yCap;
      if (_hmWs && typeof _sb_lvl.getHeight === "function") {
        try {
          let _hCol = Number(_sb_lvl.getHeight(_hmWs, _wx, _wz));
          if (_hCol < _sb_cy) continue;
          if (_hCol < _startY) _startY = _hCol;
        } catch (_eGh) {}
      }
      for (let _y = _startY; _y >= _sb_cy; _y--) {
        _mp.set(_wx, _y, _wz);
        let _st = _sb_lvl.getBlockState(_mp);
        if (_st.isAir()) continue;
        if (_isFullClear) {
          if (_st.hasBlockEntity()) _sb_clearBlockEntityAt(_sb_lvl, _mp);
          _sb_lvl.setBlock(_mp, _n.AIR, 50);
        } else {
          let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
          if (_isOuterLeafHalo) {
            if (_bid.indexOf("leaves") !== -1 || _bid.indexOf("vine") !== -1) {
              _sb_lvl.setBlock(_mp, _n.AIR, 50);
            } else if (!_sb_isFoliageOrTrunk(_bid)) {
              break;
            }
          } else if (_sb_isFoliageOrTrunk(_bid)) {
            if (_st.hasBlockEntity()) _sb_clearBlockEntityAt(_sb_lvl, _mp);
            _sb_lvl.setBlock(_mp, _n.AIR, 50);
          } else {
            break;
          }
        }
      }
    }
  }
}

function _sb_fillFoundationSkirt(_sb_lvl, _sb_wx, _sb_cy, _sb_wz, _sb_isButtress, _sb_minY, _sb_mpos) {
  let _n = _sb_nat();
  let _mp = _sb_mpos || _n.SHARED_MP;
  let _solidHits = 0;
  let _hasMinY = (_sb_minY !== undefined && _sb_minY !== null);
  let _stopY = _hasMinY ? Math.max(_sb_lvl.getMinBuildHeight ? Number(_sb_lvl.getMinBuildHeight()) : -64, Math.floor(Number(_sb_minY))) : (_sb_cy - 16);
  let _isRibPylon = ((Math.abs(_sb_wx) % 4 === 0) || (Math.abs(_sb_wz) % 4 === 0)) && ((Math.abs(_sb_wx) + Math.abs(_sb_wz)) % 4 === 0);
  let _bayPhase = Math.abs(_sb_wx + _sb_wz) % 8;
  for (let _wy = _sb_cy - 2; _wy >= _stopY; _wy--) {
    let _dy = _wy - _sb_cy;
    _mp.set(_sb_wx, _wy, _sb_wz);
    let _st = _sb_lvl.getBlockState(_mp);
    let _canReplace = _st.isAir();
    if (!_canReplace) {
      let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
      _canReplace = _sb_isReplaceable(_bid)
        || _bid === "minecraft:flowing_water"
        || _bid === "minecraft:flowing_lava"
        || _bid === "minecraft:bubble_column"
        || _bid === "minecraft:kelp"
        || _bid === "minecraft:kelp_plant"
        || _bid === "minecraft:seagrass"
        || _bid === "minecraft:tall_seagrass"
        || _bid === "minecraft:ice"
        || _bid === "minecraft:moss_carpet";
    }
    if (_canReplace) {
      _solidHits = 0;
      let _fillSt;
      if (_sb_isButtress) {
        if (_dy === -2) {
          _fillSt = _n.POLISHED_DEEPSLATE;
        } else if (_isRibPylon) {
          _fillSt = (_dy >= -13 || _hasMinY) ? _n.POLISHED_BASALT : _n.DEEPSLATE_BRICKS;
        } else if (_dy === -3 && _bayPhase === 2) {
          _fillSt = _n.SEA_LANTERN;
        } else if (_dy === -3 && (_bayPhase === 1 || _bayPhase === 3)) {
          _fillSt = _n.IRON_BARS;
        } else {
          _fillSt = (_dy >= -5) ? _n.DEEPSLATE_TILES : _n.DEEPSLATE_BRICKS;
        }
      } else {
        _fillSt = (_dy >= -3) ? _n.DEEPSLATE_TILES : ((_dy >= -8) ? _n.DEEPSLATE_BRICKS : _n.COBBLED_DEEPSLATE);
      }
      _sb_lvl.setBlock(_mp, _fillSt, 50);
    } else {
      _solidHits++;
      if (_solidHits >= (_hasMinY ? 6 : 2) && _dy <= -3) break;
    }
  }
}

function _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wallR, _sb_trimBlk) {
  let _dirs = [
    { dx: 0, dz: -1, px: 1, pz: 0 },
    { dx: 0, dz: 1, px: 1, pz: 0 },
    { dx: -1, dz: 0, px: 0, pz: 1 },
    { dx: 1, dz: 0, px: 0, pz: 1 }
  ];
  let _curbBlk = _sb_trimBlk || "minecraft:polished_deepslate";
  for (let _di = 0; _di < _dirs.length; _di++) {
    let _d = _dirs[_di];
    let _curY = _sb_cy - 1;
    for (let _step = 1; _step <= 10; _step++) {
      let _cwx = _sb_cx + _d.dx * (_sb_wallR + _step);
      let _cwz = _sb_cz + _d.dz * (_sb_wallR + _step);
      let _prevY = _curY;
      if (_step >= 2 && (_step % 2 === 0)) {
        let _prof = _sb_sampleTerrainProfile(_sb_lvl, _cwx, _cwz);
        let _targetDeck = _prof.isWater ? Math.max(_prof.waterY + 1, _curY) : (_prof.groundY - 1);
        if (_targetDeck < _curY) _curY = _curY - 1;
        else if (_targetDeck > _curY) _curY = _curY + 1;
      }
      let _stepped = (_curY !== _prevY);
      if (_stepped && _curY > _prevY && _step > 1) {
        let _pCwx = _sb_cx + _d.dx * (_sb_wallR + _step - 1);
        let _pCwz = _sb_cz + _d.dz * (_sb_wallR + _step - 1);
        for (let _pu = -2; _pu <= 2; _pu++) {
          let _sux = _pCwx + _d.px * _pu;
          let _suz = _pCwz + _d.pz * _pu;
          _sb_lvl.getBlock(_sux, _prevY + 1, _suz).set("minecraft:deepslate_tile_slab", { type: "bottom" });
          for (let _auy = Math.max(_prevY + 2, _sb_cy); _auy <= _sb_cy + 10; _auy++) {
            let _aub = _sb_lvl.getBlock(_sux, _auy, _suz);
            if (String(_aub.id) !== "minecraft:air") _aub.set("minecraft:air");
          }
        }
      }
      for (let _perp = -2; _perp <= 2; _perp++) {
        let _wx = _cwx + _d.px * _perp;
        let _wz = _cwz + _d.pz * _perp;
        let _isCurb = (Math.abs(_perp) === 2);
        let _laneBlk = _isCurb ? _curbBlk : ((_perp === 0 && (_step % 3 === 0)) ? "minecraft:deepslate_tiles" : "minecraft:gray_concrete");
        _sb_lvl.getBlock(_wx, _curY, _wz).set(_laneBlk);
        if (_stepped && _curY < _prevY) {
          _sb_lvl.getBlock(_wx, _curY + 1, _wz).set("minecraft:deepslate_tile_slab", { type: "bottom" });
        }
        for (let _fillY = _curY + 1; _fillY <= _sb_cy - 1; _fillY++) {
          if (_stepped && _fillY === _curY + 1 && _curY < _prevY) continue;
          let _ub = _sb_lvl.getBlock(_wx, _fillY, _wz);
          if (String(_ub.id) !== "minecraft:air") _ub.set("minecraft:air");
        }
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _curY + 1, _wz, _isCurb);
        let _airLoCw = (_stepped && _curY < _prevY) ? (_curY + 2) : (_curY + 1);
        for (let _ay = _airLoCw; _ay <= _sb_cy + 10; _ay++) {
          let _ab = _sb_lvl.getBlock(_wx, _ay, _wz);
          if (String(_ab.id) !== "minecraft:air") _ab.set("minecraft:air");
        }
      }
    }
  }
}

function _sb_buildCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  let _n = _sb_nat();
  let _mp = _n.SHARED_MP;
  for (let _sb_dx = -1; _sb_dx <= 1; _sb_dx++) {
    for (let _sb_dz = -1; _sb_dz <= 1; _sb_dz++) {
      let _mx = _sb_cx + _sb_dx;
      let _mz = _sb_cz + _sb_dz;
      _mp.set(_mx, _sb_cy - 2, _mz);
      if (_sb_lvl.getBlockState(_mp) !== _n.POLISHED_BASALT) _sb_lvl.setBlock(_mp, _n.POLISHED_BASALT, 50);
      _mp.set(_mx, _sb_cy - 1, _mz);
      if (_sb_lvl.getBlockState(_mp) !== _n.IRON_BLOCK) _sb_lvl.setBlock(_mp, _n.IRON_BLOCK, 50);
      _sb_clearColumnAir(_sb_lvl, _mx, _mz, _sb_cy, _sb_cy + 40, _mp);
    }
  }
  _mp.set(_sb_cx, _sb_cy, _sb_cz);
  if (_sb_lvl.getBlockState(_mp) !== _n.BEACON) _sb_lvl.setBlock(_mp, _n.BEACON, 50);
}

function _sb_placeSurfaceVein(_sb_lvl, _sb_vx, _sb_vz, _sb_nodeA, _sb_nodeB, _sb_oreA, _sb_oreB, _sb_beaconH, _sb_fixedY) {
  let _sb_vy;
  if (_sb_fixedY !== undefined && _sb_fixedY !== null) {
    _sb_vy = _sb_fixedY;
  } else {
    let _gVals = [];
    for (let _gx = -3; _gx <= 3; _gx += 3) {
      for (let _gz = -3; _gz <= 3; _gz += 3) {
        let _prof = _sb_sampleTerrainProfile(_sb_lvl, _sb_vx + _gx, _sb_vz + _gz);
        if (_prof && !_prof.isWater && isFinite(Number(_prof.groundY))) {
          _gVals.push(Number(_prof.groundY));
        }
      }
    }
    if (_gVals.length > 0) {
      _gVals.sort((a, b) => a - b);
      _sb_vy = Math.max(62, Math.min(130, Math.round(_gVals[Math.floor(_gVals.length / 2)])));
    } else {
      _sb_vy = Math.max(62, Math.min(130, _sb_findSafeBuildY(_sb_lvl, _sb_vx, _sb_vz).y));
    }
  }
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
        _sb_lvl.getBlock(_sb_wx, _sb_vy - 1, _sb_wz).set("minecraft:polished_deepslate");
      }
      _sb_clearColumnAir(_sb_lvl, _sb_wx, _sb_wz, _sb_vy, _sb_vy + 14);
    }
  }
  for (let _bh = 0; _bh < _sb_bH - 1; _bh++) {
    _sb_lvl.getBlock(_sb_vx - 2, _sb_vy + _bh, _sb_vz - 2).set("minecraft:polished_basalt");
  }
  _sb_lvl.getBlock(_sb_vx - 2, _sb_vy + _sb_bH - 1, _sb_vz - 2).set("minecraft:sea_lantern");
  if (_sb_bH >= 4) {
    _sb_lvl.getBlock(_sb_vx - 2, _sb_vy + _sb_bH, _sb_vz - 2).set("minecraft:redstone_lamp", { lit: "true" });
  }
  for (let _sb_ox = 3; _sb_ox <= 4; _sb_ox++) {
    for (let _sb_oz = -1; _sb_oz <= 1; _sb_oz++) {
      let _sb_owx = _sb_vx + _sb_ox;
      let _sb_owz = _sb_vz + _sb_oz;
      _sb_fillFoundationSkirt(_sb_lvl, _sb_owx, _sb_vy, _sb_owz, false);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sb_owx, _sb_vy - 1, _sb_owz).id))) {
        _sb_lvl.getBlock(_sb_owx, _sb_vy - 1, _sb_owz).set("minecraft:cobbled_deepslate");
      }
      _sb_clearColumnAir(_sb_lvl, _sb_owx, _sb_owz, _sb_vy, _sb_vy + 12);
      let _sb_useOreB = _sb_oreB && ((Math.abs(_sb_ox + _sb_oz)) % 2 === 1);
      _sb_lvl.getBlock(_sb_owx, _sb_vy, _sb_owz).set(_sb_useOreB ? _sb_oreB : _sb_oreA);
      if (_sb_ox === 3) {
        _sb_lvl.getBlock(_sb_owx, _sb_vy + 1, _sb_owz).set(_sb_useOreB ? _sb_oreB : _sb_oreA);
      }
    }
  }
  _sb_mountPillarLadders(_sb_lvl, _sb_vx, _sb_vy, _sb_vz, 2, 4, 2, 2);
  return _sb_vy;
}

function _sb_mountPillarLadders(_sb_lvl, _vx, _vy, _vz, _radW, _radE, _radN, _radS) {
  if (!_sb_lvl) return;
  let _sides = [
    { wx: _vx,           wz: _vz - _radN, lx: _vx,               lz: _vz - _radN - 1, face: "north" },
    { wx: _vx,           wz: _vz + _radS, lx: _vx,               lz: _vz + _radS + 1, face: "south" },
    { wx: _vx - _radW,   wz: _vz,         lx: _vx - _radW - 1,   lz: _vz,             face: "west" },
    { wx: _vx + _radE,   wz: _vz,         lx: _vx + _radE + 1,   lz: _vz,             face: "east" }
  ];
  for (let _si = 0; _si < _sides.length; _si++) {
    let _s = _sides[_si];
    let _loY = _vy - 1;
    let _waterHits = 0;
    for (let _yScan = _vy - 1; _yScan >= Math.max(48, _vy - 16); _yScan--) {
      let _bid = String(_sb_lvl.getBlock(_s.lx, _yScan, _s.lz).id);
      if (_bid === "minecraft:water" || _bid === "minecraft:flowing_water") {
        _loY = _yScan;
        _waterHits++;
        if (_waterHits >= 2) break;
      } else if (!_sb_isReplaceable(_bid) && _bid !== "minecraft:ladder") {
        break;
      } else {
        _loY = _yScan;
      }
    }
    if ((_vy - _loY) < 2) continue;
    for (let _ly = _loY; _ly <= _vy - 1; _ly++) {
      try {
        let _backId = String(_sb_lvl.getBlock(_s.wx, _ly, _s.lz === _vz ? _s.wz : _s.wz).id);
        if (_sb_isReplaceable(_backId)) {
          _sb_lvl.getBlock(_s.wx, _ly, _s.wz).set("minecraft:polished_deepslate");
        }
        let _curLid = String(_sb_lvl.getBlock(_s.lx, _ly, _s.lz).id);
        let _inWater = (_curLid === "minecraft:water" || _curLid === "minecraft:flowing_water");
        if (_sb_isReplaceable(_curLid) || _curLid === "minecraft:ladder") {
          _sb_lvl.getBlock(_s.lx, _ly, _s.lz).set("minecraft:ladder", { facing: _s.face, waterlogged: _inWater ? "true" : "false" });
        }
      } catch (_ePL) {}
    }
    try {
      for (let _ay = 0; _ay <= 2; _ay++) {
        let _topId = String(_sb_lvl.getBlock(_s.lx, _vy + _ay, _s.lz).id);
        if (_topId !== "minecraft:ladder") _sb_lvl.getBlock(_s.lx, _vy + _ay, _s.lz).set("minecraft:air");
      }
    } catch (_eTopClr) {}
  }
}

function _sb_snbtJsonText(_sb_msg) {
  let _j = JSON.stringify({ text: String(_sb_msg || "") });
  return "'" + _j.replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
}

function _sb_getGateMaxHp(_sb_glv) {
  let _g = Math.max(1, Math.min(4, Number(_sb_glv || 1)));
  return ({ 1: 120, 2: 320, 3: 700, 4: 1400 })[_g] || 120;
}

function _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _sb_wlv, _sb_pOpt) {
  let _pRef = _sb_pOpt;
  if (!_pRef) {
    try {
      let _srvS = (typeof _sb_getServerSafe === "function") ? _sb_getServerSafe(null) : null;
      if (_srvS && _srvS.persistentData) _pRef = _srvS.persistentData;
    } catch (_eGsP) {}
  }
  if (_pRef && _pRef.contains("sb_base_gates_json")) {
    try {
      let _rawG = String(_pRef.getString("sb_base_gates_json") || "[]");
      if (_rawG && _rawG.charAt(0) === "[") {
        let _arrG = JSON.parse(_rawG);
        if (Array.isArray(_arrG) && _arrG.length > 0) return _arrG;
      }
    } catch (_eGsJ) {}
  }
  let _r = _sb_getWallRadius(Math.max(1, Number(_sb_wlv || 1)));
  if (_r >= 130) {
    return [
      { id: "gate_north", dir: "north", zh: "北副門", axis: "x", face: "north", facing: "north", gx: _sb_cx, gy: _sb_cy, gz: _sb_cz - 104, x: _sb_cx, y: _sb_cy, z: _sb_cz - 118, width: 9, departWidth: 13, ux: 0, uz: -1 },
      { id: "gate_east",  dir: "east",  zh: "東門",   axis: "z", face: "east",  facing: "east",  gx: _sb_cx + 132, gy: _sb_cy, gz: _sb_cz - 2, x: _sb_cx + 146, y: _sb_cy, z: _sb_cz - 2, width: 9, departWidth: 13, ux: 1, uz: 0 },
      { id: "gate_south", dir: "south", zh: "南主門", axis: "x", face: "south", facing: "south", gx: _sb_cx, gy: _sb_cy, gz: _sb_cz + 112, x: _sb_cx, y: _sb_cy, z: _sb_cz + 126, width: 9, departWidth: 13, ux: 0, uz: 1 },
      { id: "gate_west",  dir: "west",  zh: "西門",   axis: "z", face: "west",  facing: "west",  gx: _sb_cx - 132, gy: _sb_cy, gz: _sb_cz - 2, x: _sb_cx - 146, y: _sb_cy, z: _sb_cz - 2, width: 9, departWidth: 13, ux: -1, uz: 0 }
    ];
  }
  return [
    { id: "gate_north", dir: "north", zh: "北門", axis: "x", face: "north", facing: "north", gx: _sb_cx, gy: _sb_cy, gz: _sb_cz - _r, x: _sb_cx, y: _sb_cy, z: _sb_cz - _r, width: 5, ux: 0, uz: -1 },
    { id: "gate_east",  dir: "east",  zh: "東門", axis: "z", face: "east",  facing: "east",  gx: _sb_cx + _r, gy: _sb_cy, gz: _sb_cz, x: _sb_cx + _r, y: _sb_cy, z: _sb_cz, width: 5, ux: 1, uz: 0 },
    { id: "gate_south", dir: "south", zh: "南門", axis: "x", face: "south", facing: "south", gx: _sb_cx, gy: _sb_cy, gz: _sb_cz + _r, x: _sb_cx, y: _sb_cy, z: _sb_cz + _r, width: 5, ux: 0, uz: 1 },
    { id: "gate_west",  dir: "west",  zh: "西門", axis: "z", face: "west",  facing: "west",  gx: _sb_cx - _r, gy: _sb_cy, gz: _sb_cz, x: _sb_cx - _r, y: _sb_cy, z: _sb_cz, width: 5, ux: -1, uz: 0 }
  ];
}

function _sb_discardTaggedDisplays(_sb_lvl, _sb_tag, _sb_cx, _sb_cy, _sb_cz, _sb_rad) {
  if (!_sb_lvl) return;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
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
  _sb_discardTaggedDisplays(_sb_lvl, _tag, _cx, _cy, _cz, 168);
  if (_wlv <= 0) return;

  let _specs = _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _sb_p);
  let _spec = null;
  for (let _i = 0; _i < _specs.length; _i++) {
    if (_specs[_i].dir === _sb_dir) { _spec = _specs[_i]; break; }
  }
  if (!_spec) return;

  let _glv = (typeof _sb_getDirGateLv === "function") ? _sb_getDirGateLv(_sb_p, _sb_dir) : Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _dwlv = (typeof _sb_getDirWallLv === "function") ? _sb_getDirWallLv(_sb_p, _sb_dir) : _wlv;
  let _maxHp = _sb_getGateMaxHp(_glv);
  let _hpKey = "sb_gate_hp_" + _sb_dir;
  let _hp = _sb_p.contains(_hpKey) ? Math.max(0, Math.min(_maxHp, _sb_p.getInt(_hpKey))) : _maxHp;
  let _msg = (_hp > 0)
    ? ("§b§l[" + _spec.zh + " Lv" + _glv + "｜牆Lv" + _dwlv + "]\n" + _sb_makeBarString(_hp, _maxHp) + " §f" + _hp + "/" + _maxHp)
    : ("§4§l[" + _spec.zh + " 已被攻破摧毀！]\n§c耐久歸 0・請至司令官緊急修門");
  let _specY = (_spec.gy !== undefined) ? Number(_spec.gy) : _cy;
  let _hy = _specY + 5.75;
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
  let _dirs = ["north", "south", "west", "east"];
  for (let _i = 0; _i < _dirs.length; _i++) {
    let _d = _dirs[_i];
    let _maxHp = (typeof _sb_getDirGateMaxHp === "function") ? _sb_getDirGateMaxHp(_sb_p, _d) : _sb_getGateMaxHp(Math.max(1, _sb_p.getInt("sb_gate_lv")));
    _sb_p.putInt("sb_gate_hp_" + _d, _maxHp);
  }
  _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p);
}

var _sb_gateAlertTickByDir = {};

function _sb_notifyGateUnderAttack(_sb_srv, _sb_p, _spec, _cy, _newHp, _maxHp, _sb_tick, _isMffsAbsorb) {
  if (!_sb_srv || !_spec) return;
  let _gx = _spec.gx + 0.5;
  let _gy = _cy + 2.5;
  let _gz = _spec.gz + 0.5;
  if (_isMffsAbsorb) {
    _sb_srv.runCommandSilent("playsound minecraft:block.amethyst_block.chime hostile @a " + _gx + " " + _gy + " " + _gz + " 2.2 1.15");
  } else {
    _sb_srv.runCommandSilent("playsound minecraft:entity.iron_golem.hurt hostile @a " + _gx + " " + _gy + " " + _gz + " 2.5 0.9");
  }
  let _lastDirTick = Number(_sb_gateAlertTickByDir[_spec.dir] || 0);
  if (_lastDirTick > 0 && (_sb_tick - _lastDirTick) < 100) return;

  _sb_gateAlertTickByDir[_spec.dir] = _sb_tick;
  if (_sb_p) _sb_p.putInt("sb_last_gate_bash_alert", _sb_tick);

  // 3D spatial alarm bell + heavy anvil impact directly at the attacked gate coordinates (56m audible range)
  _sb_srv.runCommandSilent("playsound minecraft:block.bell.use hostile @a " + _gx + " " + (_cy + 3.0) + " " + _gz + " 3.5 0.75");
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.land hostile @a " + _gx + " " + (_cy + 2.0) + " " + _gz + " 2.0 0.85");
  _sb_srv.runCommandSilent("particle minecraft:flame " + _gx + " " + (_cy + 5.0) + " " + _gz + " 0.45 2.0 0.45 0.03 24 force");
  _sb_srv.runCommandSilent("particle minecraft:campfire_signal_smoke " + _gx + " " + (_cy + 6.5) + " " + _gz + " 0.35 1.8 0.35 0.01 8 force");

  _sb_urgentActionBarUntilTick = Math.max(_sb_urgentActionBarUntilTick, Number(_sb_srv.tickCount || _sb_tick || 0) + 100);
  let _hpTxt = _isMffsAbsorb ? "MFFS 護盾擋下" : ("剩餘耐久 " + _newHp + "/" + _maxHp + " HP");
  let _cNames = ["東方", "東南方", "南方", "西南方", "西方", "西北方", "北方", "東北方"];
  let _pls = _sb_srv.players;
  if (_pls) {
    let _pLen = (typeof _pls.size === "function") ? _pls.size() : Number(_pls.length || 0);
    for (let _pi = 0; _pi < _pLen; _pi++) {
      let _pl = (typeof _pls.get === "function") ? _pls.get(_pi) : _pls[_pi];
      if (!_pl || _pl.isSpectator()) continue;
      let _dx = _gx - Number(_pl.x);
      let _dz = _gz - Number(_pl.z);
      let _dist = Math.round(Math.hypot(_dx, _dz));
      let _relDir = _cNames[Math.round(Math.atan2(_dz, _dx) / (Math.PI / 4)) & 7] || _spec.zh;
      let _pn = String(_pl.scoreboardName);
      let _barTxt = "⚠ 【" + _spec.zh + "】正遭強攻！請往【" + _relDir + " " + _dist + "m】支援 (" + _hpTxt + ")";
      _sb_srv.runCommandSilent("title " + _pn + " actionbar " + JSON.stringify({ text: _barTxt, color: "red", bold: true }));
    }
  }
  _sb_emitAlert(_sb_srv, _sb_p, _isMffsAbsorb ? "info" : "warn", "§c⚠ [" + _spec.zh + "受擊聲源警報] §f敵軍正在強攻" + _spec.zh + " [" + _spec.gx + ", " + _spec.gz + "]（" + _hpTxt + "），請循警鐘方向支援！");
}

function _sb_damageBaseGate(_sb_srv, _sb_lvl, _sb_p, _sb_dir, _sb_dmg, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _wlv = _sb_p.getInt("sb_wall_lv");
  if (_wlv <= 0) return false;
  let _glv = (typeof _sb_getDirGateLv === "function") ? _sb_getDirGateLv(_sb_p, _sb_dir) : Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _maxHp = _sb_getGateMaxHp(_glv);
  let _hpKey = "sb_gate_hp_" + _sb_dir;
  let _curHp = _sb_p.contains(_hpKey) ? Math.max(0, _sb_p.getInt(_hpKey)) : _maxHp;
  if (_curHp <= 0) return false;

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _specs = _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _sb_p);
  let _spec = _specs[0];
  for (let _i = 0; _i < _specs.length; _i++) {
    if (_specs[_i].dir === _sb_dir) { _spec = _specs[_i]; break; }
  }
  let _specY = (_spec && _spec.gy !== undefined) ? Math.floor(Number(_spec.gy)) : _cy;

  let _rawDmg = Math.max(1, Math.round(Number(_sb_dmg || 1)));
  if (typeof _sb_absorbGateDamageWithMffs === "function") {
    let _abs = _sb_absorbGateDamageWithMffs(_sb_srv, _sb_lvl, _sb_p, _spec, _rawDmg, _sb_tick);
    _rawDmg = Math.max(0, Number(_abs.remainingDmg || 0));
    if (_rawDmg <= 0) {
      _sb_notifyGateUnderAttack(_sb_srv, _sb_p, _spec, _specY, _curHp, _maxHp, _sb_tick, true);
      _sb_syncGateHologram(_sb_srv, _sb_lvl, _sb_p, _sb_dir);
      return true;
    }
  }

  let _newHp = Math.max(0, _curHp - _rawDmg);
  _sb_p.putInt(_hpKey, _newHp);

  _sb_srv.runCommandSilent("particle minecraft:crit " + (_spec.gx + 0.5) + " " + (_specY + 1.2) + " " + (_spec.gz + 0.5) + " 0.7 0.5 0.7 0.08 8");

  if (_newHp <= 0) {
    if (typeof _sb_onV046GateBreached === "function") _sb_onV046GateBreached(_sb_p);
    if (typeof _sb_onV049GateBreached === "function") _sb_onV049GateBreached(_sb_p);
    let _gateSpecId = (_glv >= 3) ? "oritech:carbon_plating_block" : "superbwarfare:steel_block";
    for (let _off = -2; _off <= 2; _off++) {
      let _bx = _spec.gx + (_spec.axis === "x" ? _off : 0);
      let _bz = _spec.gz + (_spec.axis === "z" ? _off : 0);
      _sb_recordDamagedBlock(_sb_p, _bx, _specY, _bz, _gateSpecId);
      for (let _bdy = 0; _bdy <= 3; _bdy++) {
        _sb_lvl.getBlock(_bx, _specY + _bdy, _bz).set("minecraft:air");
      }
    }
    delete _sb_gateOpenMap[_sb_getWallRadius(_wlv) + "_" + _sb_dir];
    try {
      let _CtrlBr = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
      if (_CtrlBr) _CtrlBr.triggerBlastDoor(_sb_lvl, "b1_gate_" + _sb_dir, true);
    } catch (_eBrM) {}
    _sb_playRadioAlert(_sb_srv, "core_hit");
    let _brkSnd = "minecraft:entity.iron_golem.death";
    _sb_srv.runCommandSilent("playsound " + _brkSnd + " hostile @a " + _spec.gx + " " + (_specY + 1) + " " + _spec.gz + " 3.2 0.85");
    _sb_srv.runCommandSilent("particle minecraft:explosion " + (_spec.gx + 0.5) + " " + (_specY + 1.2) + " " + (_spec.gz + 0.5) + " 0.8 0.5 0.8 0.05 4");
    _sb_urgentActionBarUntilTick = Math.max(_sb_urgentActionBarUntilTick, Number(_sb_srv.tickCount || _sb_tick || 0) + 100);
    _sb_sendActionBarAll(_sb_srv, "§4§l⚠ 【" + _spec.zh + "遭攻破消失！】敵軍正湧向核心，請立即回防！");
    _sb_srv.runCommandSilent("title @a times 10 55 15");
    _sb_srv.runCommandSilent('title @a subtitle {"text":"' + _spec.zh + ' 耐久歸 0 已被徹底摧毀，敵軍湧入基地！","color":"red"}');
    _sb_srv.runCommandSilent('title @a title {"text":"⚠ 城門遭攻破消失！ ⚠","color":"dark_red","bold":true}');
    _sb_emitAlert(_sb_srv, _sb_p, "crit", "§4§l[" + _spec.zh + "已被攻破摧毀！] §f" + _spec.zh + "耐久歸 0 完全消失 (" + _spec.gx + ", " + _spec.gz + ")，敵軍正衝向堡壘核心！請至司令官使用[工程緊急修復]重建城門！");
  } else {
    _sb_notifyGateUnderAttack(_sb_srv, _sb_p, _spec, _specY, _newHp, _maxHp, _sb_tick, false);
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
let _sb_lastVaultPoolSig = "";

function _sb_sweepVaultCoinDrops(_sb_lvl, _vx, _vy, _vz) {
  if (!_sb_lvl) return;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _ItemEnt = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
    let _n = _sb_nat();
    let _ents = _sb_lvl.getEntitiesWithin(new _AABB(_vx - 4, _vy - 2, _vz - 4, _vx + 4, _vy + 6, _vz + 4));
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (!(_e instanceof _ItemEnt) || !_e.isAlive()) continue;
      let _st = null;
      try { _st = _e.item; } catch (_eGi1) {}
      if (!_st) {
        try { _st = _e.getItem(); } catch (_eGi2) {}
      }
      if (!_st || _st.isEmpty()) continue;
      let _id = "";
      try { _id = String(_st.id || ""); } catch (_eId1) {}
      if (!_id) {
        try { _id = String(_n.Reg.ITEM.getKey(_st.getItem()).toString()); } catch (_eId2) {}
      }
      if (_id.indexOf("lightmanscurrency:" + "coin") === 0) {
        _e.discard();
      }
    }
  } catch (_eSwpCoin) {}
}

function _sb_resolveVaultCoinState(_blockId, _faceDir) {
  let _n = _sb_nat();
  let _Blocks = _sb_cls("net.minecraft.world.level.block.Blocks");
  try {
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _BSP = _sb_cls("net.minecraft.world.level.block.state.properties.BlockStateProperties");
    let _HDB = _sb_cls("net.minecraft.world.level.block.HorizontalDirectionalBlock");
    let _JBool = _sb_cls("java.lang.Boolean");
    let _blk = _n.Reg.BLOCK.get(_RL.parse(String(_blockId)));
    if (!_blk || _blk === _Blocks.AIR) {
      return _Blocks.GOLD_BLOCK.defaultBlockState();
    }
    let _st = _blk.defaultBlockState();
    if (_faceDir) {
      if (_st.hasProperty(_HDB.FACING)) {
        _st = _st.setValue(_HDB.FACING, _faceDir);
      } else if (_st.hasProperty(_BSP.HORIZONTAL_FACING)) {
        _st = _st.setValue(_BSP.HORIZONTAL_FACING, _faceDir);
      } else if (_st.hasProperty(_BSP.FACING)) {
        _st = _st.setValue(_BSP.FACING, _faceDir);
      }
    }
    if (_st.hasProperty(_BSP.WATERLOGGED)) {
      _st = _st.setValue(_BSP.WATERLOGGED, _JBool.FALSE);
    }
    return _st;
  } catch (_eCoinSt) {
    return _Blocks.GOLD_BLOCK.defaultBlockState();
  }
}

function _sb_updateBaseVaultDisplay(_sb_srv, _sb_lvl, _sb_p, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_p.getBoolean("sb_vault_built")) return;
  let _teamCopper = 0;
  let _formatted = "0 銅";
  try {
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    _teamCopper = Number(_VE.getTeamTotalCopper(_sb_srv));
    _formatted = String(_VE.formatCoins(_teamCopper));
  } catch (_eVe) {}
  let _poolInfo = (typeof _sb_formatPublicResourcesLines === "function")
    ? _sb_formatPublicResourcesLines(_sb_lvl, _sb_p)
    : { sig: "", line1: "§b公共礦產：§7暫無存量", line2: "", compact: "§7暫無存量", totalItems: 0 };
  if (!_sb_force && _teamCopper === _sb_lastVaultCopper && _poolInfo.sig === _sb_lastVaultPoolSig) return;
  _sb_lastVaultCopper = _teamCopper;
  _sb_lastVaultPoolSig = _poolInfo.sig;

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

  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _Dir = _sb_cls("net.minecraft.core.Direction");
  let _faceDirs = [_Dir.NORTH, _Dir.EAST, _Dir.SOUTH, _Dir.WEST];
  let _desiredStates = [];
  for (let _idx = 0; _idx < _slots.length; _idx++) {
    let _c = _slots[_idx];
    if (_idx >= _fillCount) {
      _desiredStates.push(_n.AIR);
      continue;
    }
    let _hasAbove = (_idx + 9 < _fillCount);
    let _useSolidBlock = _hasAbove || (_c[0] === 0 && _c[2] === 0 && _fillCount >= 6 && _c[1] < 2) || (_teamCopper >= 1000 && _c[1] === 0);
    if (_useSolidBlock) {
      _desiredStates.push(_sb_resolveVaultCoinState("lightmanscurrency:coinblock_" + _tier, _faceDirs[_idx % 4]));
    } else {
      _desiredStates.push(_sb_resolveVaultCoinState("lightmanscurrency:coinpile_" + _tier, _faceDirs[_idx % 4]));
    }
  }

  // Clear top-down (ly = 2 -> 0) with flag 50 (UPDATE_CLIENTS | UPDATE_KNOWN_SHAPE | UPDATE_SUPPRESS_DROPS)
  for (let _idx = _slots.length - 1; _idx >= 0; _idx--) {
    let _c = _slots[_idx];
    _mp.set(_vx + _c[0], _vy + _c[1], _vz + _c[2]);
    let _curSt = _sb_lvl.getBlockState(_mp);
    let _wantSt = _desiredStates[_idx];
    if (_curSt && !_curSt.isAir() && String(_curSt) !== String(_wantSt)) {
      _sb_lvl.setBlock(_mp, _n.AIR, 50);
    }
  }

  // Place bottom-up (ly = 0 -> 2) with flag 50
  for (let _idx = 0; _idx < _slots.length; _idx++) {
    let _wantSt = _desiredStates[_idx];
    if (!_wantSt || _wantSt.isAir()) continue;
    let _c = _slots[_idx];
    _mp.set(_vx + _c[0], _vy + _c[1], _vz + _c[2]);
    let _curSt = _sb_lvl.getBlockState(_mp);
    if (!_curSt || String(_curSt) !== String(_wantSt)) {
      _sb_lvl.setBlock(_mp, _wantSt, 50);
    }
  }

  _sb_sweepVaultCoinDrops(_sb_lvl, _vx, _vy, _vz);

  _sb_discardTaggedDisplays(_sb_lvl, "sb_vault_holo", _vx, _vy, _vz, 16);
  let _extraPoolLines = Array.isArray(_poolInfo.extraLines)
    ? _poolInfo.extraLines
    : (_poolInfo.line3 ? [_poolInfo.line3] : []);
  let _vMsg = "§6§l[基地團隊金庫 & 公共資源池]\n§e團隊總資金：§f" + _formatted
    + "\n" + _poolInfo.line1
    + (_poolInfo.line2 ? ("\n" + _poolInfo.line2) : "")
    + (_extraPoolLines.length > 0 ? ("\n" + _extraPoolLines.join("\n")) : "")
    + "\n§7(熔爐自動存入・右鍵金庫可手動存入礦物・商店自動扣用)";
  let _vNbt = '{billboard:"center",alignment:"center",see_through:0b,background:1711276032,shadow:1b,line_width:440,text:' + _sb_snbtJsonText(_vMsg) + ',Tags:["sb_vault_holo"]}';
  _sb_srv.runCommandSilent("summon minecraft:text_display " + (_vx + 0.5) + " " + (_vy + 4.55) + " " + (_vz + 0.5) + " " + _vNbt);
}

function _sb_buildBaseVault(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl || !_sb_p) return;
  let _va = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "vault", -13, 0, 1)
    : { x: _sb_cx - 13, y: _sb_cy, z: _sb_cz + 1 };
  let _vx = _va.x;
  let _vz = _va.z;
  let _isV2Vault = (Number(_sb_p.getInt("sb_base_outer_r") || 0) >= 120);
  let _vy = (!_isV2Vault && typeof _sb_sampleZonePadY === "function")
    ? _sb_sampleZonePadY(_sb_lvl, _vx, _vz, _va.y, 0)
    : _va.y;
  if (!_isV2Vault && typeof _sb_gradeZonePadAndSkirt === "function") {
    _sb_gradeZonePadAndSkirt(_sb_lvl, _vx - 2, _vx + 2, _vz - 2, _vz + 2, _vy, 6);
  } else {
    _sb_clearVolumeAir(_sb_lvl, _vx - 2, _vx + 2, _vz - 2, _vz + 2, _vy, _vy + 5);
  }
  _sb_sweepVaultCoinDrops(_sb_lvl, _vx, _vy, _vz);
  let _n = _sb_nat();
  let _mp = _n.SHARED_MP;
  for (let _dx = -2; _dx <= 2; _dx++) {
    for (let _dz = -2; _dz <= 2; _dz++) {
      let _wx = _vx + _dx;
      let _wz = _vz + _dz;
      let _isCorner = (Math.abs(_dx) === 2 && Math.abs(_dz) === 2);
      let _isBorder = (Math.abs(_dx) === 2 || Math.abs(_dz) === 2);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _vy, _wz, _isCorner, null, _mp);
      _sb_safeSetBlock(_sb_lvl, _wx, _vy - 1, _wz, (_dx === 0 && _dz === 0) ? "minecraft:gold_block" : "minecraft:polished_blackstone_bricks", "minecraft:polished_deepslate");
      if (_isCorner) {
        _sb_safeSetBlock(_sb_lvl, _wx, _vy, _wz, "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _vy + 1, _wz, "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _vy + 2, _wz, "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _vy + 3, _wz, "minecraft:sea_lantern", "minecraft:sea_lantern");
      } else if (_isBorder) {
        _sb_safeSetBlock(_sb_lvl, _wx, _vy, _wz, (_dx === 0 && _dz === -2) ? "minecraft:chiseled_polished_blackstone" : "minecraft:glass", "minecraft:glass");
        _sb_safeSetBlock(_sb_lvl, _wx, _vy + 1, _wz, "minecraft:glass", "minecraft:glass");
        _sb_safeSetBlock(_sb_lvl, _wx, _vy + 2, _wz, "minecraft:glass", "minecraft:glass");
        _sb_lvl.getBlock(_wx, _vy + 3, _wz).set("minecraft:polished_deepslate_slab", { type: "bottom" });
      }
    }
  }
  // Roof glass skylight over 3x3 showcase
  for (let _rx = -1; _rx <= 1; _rx++) {
    for (let _rz = -1; _rz <= 1; _rz++) {
      _sb_safeSetBlock(_sb_lvl, _vx + _rx, _vy + 3, _vz + _rz, "minecraft:tinted_glass", "minecraft:glass");
    }
  }
  _sb_placeWallSign(_sb_srv, _sb_lvl, _vx + 3, _vy + 1, _vz, "east", ["§6§l[基地統一金庫]", "§e全基地資金具象化展示", "§7統一金庫見左下角", "§a防護力場保護中"]);
  _sb_p.putBoolean("sb_vault_built", true);
  _sb_p.putInt("sb_vault_x", _vx);
  _sb_p.putInt("sb_vault_y", _vy);
  _sb_p.putInt("sb_vault_z", _vz);
  _sb_clearPlayerBlockMarksInBox(_sb_p, _vx - 3, _vy - 2, _vz - 3, _vx + 3, _vy + 5, _vz + 3);
  _sb_updateBaseVaultDisplay(_sb_srv, _sb_lvl, _sb_p, true);
}

function _sb_cmdGuard(_sb_srv, _sb_overworld, _sb_p, _sb_pl) {
  if (!_sb_pl) {
    _sb_srv.tell("§c[個人衛隊] 此指令需由玩家於遊戲內查詢。");
    return;
  }
  let _g = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl);
  let _t = _sb_getPersonalGuardTiers(_sb_pl);
  let _ord = _sb_pl.persistentData && _sb_pl.persistentData.contains("sb_squad_order")
    ? String(_sb_pl.persistentData.getString("sb_squad_order") || "hold")
    : "hold";
  _sb_pl.tell("§b§l[個人衛隊狀態] §f盾衛兵 §e" + _g.counts.shieldman + "/2§f｜連弩兵 §a" + _g.counts.crossbowman + "/2§f｜弓箭手 §6" + _g.counts.bowman + "/2§f（共 " + _g.total + "/6 名，另留空間給無人機）｜防裝 §bLv" + _t.armorLv + "§f・武器 §cLv" + _t.weaponLv + "§f｜戰術指令：§e" + _ord);
}

function _sb_cmdGuardOrder(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_order) {
  let _ord = String(_sb_order || "hold").trim().toLowerCase();
  if (_ord !== "hold" && _ord !== "follow" && _ord !== "outpost") _ord = "hold";
  let _zh = ({ hold: "固守城門", follow: "跟隨護衛", outpost: "支援前哨" })[_ord];
  if (_sb_pl && _sb_pl.persistentData) {
    _sb_pl.persistentData.putString("sb_squad_order", _ord);
  }
  _sb_p.putString("sb_squad_order", _ord);
  _sb_replyTarget(_sb_pl || _sb_srv, "§b§l[小隊戰術切換] §f已下達全體個人衛隊執行「§e" + _zh + "§f」戰術動作！");
  _sb_pushTelemetryAll(_sb_srv, _sb_overworld, _sb_p);
}

function _sb_cmdGuardRecall(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_force) {
  if (!_sb_pl || !_sb_overworld) {
    if (_sb_srv) _sb_srv.tell("§c[個人衛隊召喚] 此指令需由玩家於遊戲內執行。");
    return { ok: false, err: "no_player" };
  }
  if (String(_sb_pl.level.dimension) !== "minecraft:overworld") {
    _sb_pl.tell("§c[個人衛隊召喚] §f僅限於主世界使用戰術手機召喚個人衛隊！");
    return { ok: false, err: "wrong_dimension" };
  }

  let _tick = _sb_srv ? Number(_sb_srv.tickCount || 0) : 0;
  let _prevRecalls = Number(_sb_p.getInt("sb_guard_recalls"));
  let _cdUntil = Number(_sb_pl.persistentData.getInt("sb_guard_recall_cd"));
  if (!_sb_force && _tick < _cdUntil) {
    let _waitSec = Math.max(1, Math.ceil((_cdUntil - _tick) / 20));
    _sb_pl.tell("§e[個人衛隊召喚] §f傳送冷卻中，請於 §c" + _waitSec + " 秒§f 後再試。");
    return { ok: false, cooldown: true, waitSec: _waitSec, recalls: _prevRecalls };
  }

  let _guards = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl);
  let _loadedSet = {};
  for (let _li = 0; _li < _guards.list.length; _li++) {
    let _uL = String(_guards.list[_li].uuid || "");
    if (_uL) _loadedSet[_uL] = true;
  }

  let _roleSpecs = {
    shieldman: { entId: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "盾衛兵" },
    crossbowman: { entId: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "連弩兵" },
    bowman: { entId: "easy_npc:humanoid", roleTag: "sb_role_bowman", zh: "弓箭手" }
  };
  let _roles = ["shieldman", "crossbowman", "bowman"];
  let _ownerKey = String(_sb_pl.uuid).replace(/-/g, "");
  let _pname = String(_sb_pl.scoreboardName || "Player");
  let _pgTiers = _sb_getPersonalGuardTiers(_sb_pl);
  let _allGuards = _guards.list.slice(0);
  let _recovered = 0;

  for (let _ri = 0; _ri < _roles.length; _ri++) {
    let _role = _roles[_ri];
    let _csv = String(_sb_pl.persistentData.getString("sb_hired_uuids_" + _role) || "");
    if (!_csv) continue;
    let _parts = _csv.split(",");
    let _keptUuids = [];
    for (let _pi = 0; _pi < _parts.length; _pi++) {
      let _uStr = String(_parts[_pi] || "").trim();
      if (!_uStr) continue;
      let _uNoDash = _uStr.replace(/-/g, "");
      if (_sb_p.getBoolean("sb_hired_dead_" + _uNoDash)) continue;
      if (_loadedSet[_uStr]) {
        _keptUuids.push(_uStr);
      } else {
        // Guard is stuck in an unloaded chunk: retire old UUID & respawn fresh at player's side
        _sb_p.putBoolean("sb_hired_dead_" + _uNoDash, true);
        let _specR = _roleSpecs[_role];
        let _newG = _sb_overworld.createEntity(_specR.entId);
        if (_newG) {
          _newG.setPosition(Number(_sb_pl.x) + 0.5, Number(_sb_pl.y), Number(_sb_pl.z) + 0.5);
          if (typeof _newG.setPersistenceRequired === "function") _newG.setPersistenceRequired();
          _newG.addTag("sb_hired_guard");
          _newG.addTag("sb_hired_owner_" + _ownerKey);
          _newG.addTag("sb_hired_type_" + _role);
          _sb_equipPersonalGuard(_sb_srv, _newG, _pgTiers.armorLv, _pgTiers.weaponLv, _sb_pl.uuid, _pname, _role);
          try { if (typeof _newG.setFollowState === "function") _newG.setFollowState(1); } catch (_eFlR) {}
          _newG.spawn();
          _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_newG));
          let _newU = String(_newG.uuid || "");
          if (_newU) _keptUuids.push(_newU);
          _allGuards.push(_newG);
          _recovered++;
        }
      }
    }
    _sb_pl.persistentData.putString("sb_hired_uuids_" + _role, _keptUuids.join(","));
  }

  let _recalled = _guards.list.length;
  let _total = _allGuards.length;
  if (_total === 0) {
    _sb_pl.tell("§e[個人衛隊召喚] §f你目前尚未招募個人衛隊（請至基地司令官招募盾衛兵／連弩兵／弓箭手）。");
    return { ok: true, recalled: 0, recovered: 0, total: 0, recalls: _prevRecalls };
  }

  let _px = Number(_sb_pl.x);
  let _py = Number(_sb_pl.y);
  let _pz = Number(_sb_pl.z);
  for (let _gi = 0; _gi < _total; _gi++) {
    let _g = _allGuards[_gi];
    let _ang = (_gi / Math.max(1, _total)) * Math.PI * 2.0;
    let _tx = Math.floor(_px + Math.cos(_ang) * 2.2) + 0.5;
    let _tz = Math.floor(_pz + Math.sin(_ang) * 2.2) + 0.5;
    let _ty = _py;
    try {
      if (typeof _sb_findSurfaceY === "function") {
        let _sy = _sb_findSurfaceY(_sb_overworld, Math.floor(_tx), Math.floor(_tz));
        if (Math.abs(_sy - _py) <= 4) _ty = _sy;
      }
    } catch (_eSyR) {}
    try { _g.getNavigation().stop(); } catch (_eNavR) {}
    try { _g.setPosition(_tx, _ty + 0.2, _tz); } catch (_ePosR) {}
    try { if (typeof _g.resetFallDistance === "function") _g.resetFallDistance(); } catch (_eRfR) {}
    try { if (typeof _g.setFollowState === "function") _g.setFollowState(1); } catch (_eFsR) {}
  }

  _sb_pl.persistentData.putString("sb_squad_order", "follow");
  _sb_p.putString("sb_squad_order", "follow");
  _sb_p.putInt("sb_guard_recalls", _prevRecalls + 1);
  if (!_sb_force) _sb_pl.persistentData.putInt("sb_guard_recall_cd", _tick + 100);

  if (_sb_srv) {
    _sb_srv.runCommandSilent("playsound minecraft:entity.enderman.teleport master @a " + _px.toFixed(1) + " " + _py.toFixed(1) + " " + _pz.toFixed(1) + " 1.0 1.1");
    _sb_srv.runCommandSilent("particle minecraft:portal " + _px.toFixed(1) + " " + (_py + 1.0).toFixed(1) + " " + _pz.toFixed(1) + " 1.0 0.6 1.0 0.2 28");
  }
  _sb_pushTelemetryAll(_sb_srv, _sb_overworld, _sb_p);
  _sb_pl.tell(
    "§a§l[個人衛隊已集結] §f已召喚 §e" + _total + " 名§f 個人衛隊至你身邊（現場傳送 §b" + _recalled +
    "§f｜遠距走失重召 §d" + _recovered + "§f），並同步切換為【跟隨護衛】！"
  );
  return {
    ok: true,
    recalled: _recalled,
    recovered: _recovered,
    total: _total,
    recalls: _prevRecalls + 1
  };
}

function _sb_safeSetBlock(_sb_lvl, _sb_x, _sb_y, _sb_z, _sb_prefId, _sb_fallbackId) {
  if (!_sb_lvl) return;
  let _pref = String(_sb_prefId || "");
  if (_pref.indexOf("[") === -1) {
    try {
      let _n = _sb_nat();
      let _st = _sb_resolveBlockState(_n, _pref);
      if ((!_st || (_pref !== "minecraft:air" && _st.isAir())) && _sb_fallbackId) {
        _st = _sb_resolveBlockState(_n, _sb_fallbackId);
      }
      if (_st) {
        let _mp = _n.SHARED_MP;
        _mp.set(_sb_x, _sb_y, _sb_z);
        let _curSt = _sb_lvl.getBlockState(_mp);
        if (_curSt !== _st) {
          if (_curSt.hasBlockEntity()) _sb_clearBlockEntityAt(_sb_lvl, _mp);
          _sb_lvl.setBlock(_mp, _st, 50);
        }
        return;
      }
    } catch (_eFastSet) {}
  }
  try {
    let _nS = _sb_nat();
    let _mpS = _nS.SHARED_MP;
    _mpS.set(_sb_x, _sb_y, _sb_z);
    if (_sb_lvl.getBlockState(_mpS).hasBlockEntity()) _sb_clearBlockEntityAt(_sb_lvl, _mpS);
  } catch (_eBeS) {}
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

function _sb_triggerVictory(_sb_srv, _sb_p, _sb_reason) {
  if (_sb_p.getBoolean("sb_victory") && !_sb_p.getBoolean("sb_citadel_alive")) return;
  let _sb_rx = _sb_p.getInt("sb_citadel_x");
  let _sb_rz = _sb_p.getInt("sb_citadel_z");

  _sb_p.putBoolean("sb_citadel_alive", false);
  _sb_p.putBoolean("sb_nuke_active", false);
  _sb_p.putInt("sb_nuke_countdown_sec", -1);
  _sb_p.putBoolean("sb_victory", true);
  try { _sb_cls("com.starfall.bridge.StarfallMffsFilterHelper").clearCitadelForceFieldZones(); } catch (_eClrMffs) {}

  try {
    let _ow = _sb_srv.overworld();
    let _ry = _sb_p.getInt("sb_citadel_y");
    if (_ow) {
      let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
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
    let _vpl = _sb_players.get(_sb_i);
    if (!_vpl) continue;
    let _creditedV = false;
    try {
      let _VEV = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      _VEV.addBalance(_vpl, 1000);
      _creditedV = true;
    } catch (_eVeVic) {}
    if (!_creditedV && typeof _vpl.give === "function") {
      _vpl.give("10x lightmanscurrency:coin_gold");
    }
  }
  try { _sb_updateBaseVaultDisplay(_sb_srv, _sb_srv.overworld(), _sb_p, true); } catch (_eVdV) {}

  if (_sb_reason === "direct_assault") {
    _sb_srv.tell("§6§l[星殞強襲勝利] 突擊小隊正面瓦解並摧毀敵方異變主堡核心信標 (" + _sb_rx + ", " + _sb_rz + ")！主宰威脅已清除，全體獲得 10x 金幣（1000 銅）通關獎勵！");
  } else if (_sb_reason === "missile_impact") {
    _sb_srv.tell("§6§l[星殞核平勝利] 實彈核導彈成功擊毀敵方異變主堡核心 (" + _sb_rx + ", " + _sb_rz + ")！主宰威脅已清除，全體獲得 10x 金幣（1000 銅）通關獎勵！");
  } else {
    _sb_srv.tell("§6§l[星殞終局勝利] 戰略核彈精準命中敵方異變主堡 (" + _sb_rx + ", " + _sb_rz + ")！主宰威脅已清除，獲得 10x 金幣（1000 銅）通關獎勵！");
  }
  _sb_srv.runCommandSilent("title @a title {\"text\":\"星殞堡壘 通關勝利！\",\"color\":\"gold\",\"bold\":true}");
  _sb_syncCitadelWaypoint(_sb_srv, _sb_p, null);
  try {
    _sb_srv.tell("§6§l[戰役通關] §f想要再次挑戰或進軍下一戰區，請右鍵基地『3×3 指揮戰情沙盤』開啟雙模式延續選單！");
  } catch (_eRpBan) {}
}


function _sb_spawnBeamParticles(_sb_srv, _sb_x1, _sb_y1, _sb_z1, _sb_x2, _sb_y2, _sb_z2, _sb_pCmd, _sb_steps) {
  try {
    let _ow = _sb_srv ? _sb_srv.overworld() : null;
    if (_ow && _sb_cls("com.starfall.bridge.StarfallServerHotpaths").spawnBeamParticles(
      _ow, Number(_sb_x1), Number(_sb_y1), Number(_sb_z1), Number(_sb_x2), Number(_sb_y2), Number(_sb_z2), String(_sb_pCmd), Math.floor(Number(_sb_steps))
    )) {
      return;
    }
  } catch (_eBeamHot) {}
  for (let _s = 1; _s <= _sb_steps; _s++) {
    let _t = _s / (_sb_steps + 1);
    let _px = (_sb_x1 + (_sb_x2 - _sb_x1) * _t).toFixed(1);
    let _py = (_sb_y1 + (_sb_y2 - _sb_y1) * _t).toFixed(1);
    let _pz = (_sb_z1 + (_sb_z2 - _sb_z1) * _t).toFixed(1);
    _sb_srv.runCommandSilent("particle " + _sb_pCmd + " " + _px + " " + _py + " " + _pz + " 0 0 0 0 1 force");
  }
}

EntityEvents.spawned(_sb_ev => {
  let _sb_shouldCancel = false;
  try {
    let _sb_ent = _sb_ev.entity;
    let _sb_lvl = _sb_ev.level;
    if (!_sb_ent || !_sb_lvl || _sb_lvl.isClientSide()) return;
    if (String(_sb_lvl.dimension) !== "minecraft:overworld") return;
    let _sb_spEid = String(_sb_ent.type || "");
    let _sb_hasSysTag = Boolean(_sb_ent.tags && (
      _sb_ent.tags.contains("sb_event_mob") || _sb_ent.tags.contains("sb_forced_tri_wave") ||
      _sb_ent.tags.contains("sb_convoy_driver") || _sb_ent.tags.contains("sb_convoy_unit") ||
      _sb_ent.tags.contains("sb_friendly_npc") || _sb_ent.tags.contains("sb_base_guard") ||
      _sb_ent.tags.contains("sb_hired_guard") || _sb_ent.tags.contains("sb_ambient_crew") ||
      _sb_ent.tags.contains("sb_support_mech")
    ));
    if (_sb_spEid === "minecraft:experience_orb") {
      _sb_shouldCancel = true;
    } else if (_sb_spEid === "minecraft:villager" || _sb_spEid === "minecraft:wandering_trader"
        || _sb_spEid === "minecraft:witch" || _sb_spEid === "minecraft:pillager"
        || _sb_spEid === "minecraft:vindicator" || _sb_spEid === "minecraft:evoker"
        || _sb_spEid === "minecraft:ravager" || _sb_spEid === "minecraft:creeper"
        || _sb_spEid === "minecraft:enderman" || _sb_spEid === "minecraft:slime"
        || _sb_spEid === "minecraft:phantom") {
      if (!_sb_hasSysTag) {
        _sb_shouldCancel = true;
      }
    } else if (!_sb_hasSysTag && _sb_spEid !== "minecraft:player" && _sb_spEid !== "minecraft:iron_golem"
        && _sb_spEid.indexOf("easy_npc:") !== 0 && _sb_spEid.indexOf("superbwarfare:") !== 0
        && _sb_spEid.indexOf("tacz") !== 0 && _sb_spEid.indexOf("starfall") !== 0
        && _sb_spEid.indexOf("create:") !== 0 && _sb_spEid.indexOf("mffs:") !== 0
        && _sb_spEid.indexOf("ballistix:") !== 0) {
      try {
        let _spCat = String(_sb_ent.getType().getCategory().getName() || "").toLowerCase();
        if (_spCat === "creature" || _spCat === "ambient" || _spCat === "water_creature"
            || _spCat === "water_ambient" || _spCat === "underground_water_creature" || _spCat === "axolotls") {
          _sb_shouldCancel = true;
        }
      } catch (_eSpCat) {}
    }
    if (!_sb_shouldCancel) {
      if (_sb_isFriendlyDefender(_sb_ent)) {
        _sb_ensureAlliesTeam(_sb_ev.server, _sb_entityScoreKey(_sb_ent));
        return;
      }
      if (!_sb_isHostileEnemy(_sb_ent)) return;
      if (_sb_ent.tags && (_sb_ent.tags.contains("sb_apex_boss") || _sb_ent.tags.contains("sb_citadel_aa") || _sb_ent.tags.contains("sb_citadel_guard") || _sb_ent.tags.contains("sb_citadel_boss") || _sb_ent.tags.contains("sb_lane_enemy") || _sb_ent.tags.contains("sb_cap_defender") || _sb_ent.tags.contains("sb_contract_target") || _sb_ent.tags.contains("sb_bm_sapper") || _sb_ent.tags.contains("sb_hvt_target"))) return;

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
        let _sb_isForcedTri = Boolean(_sb_ent.tags && _sb_ent.tags.contains("sb_forced_tri_wave"));
        let _sb_isWaveMob = Boolean(_sb_isForcedTri || (_sb_ent.tags && (_sb_ent.tags.contains("sb_tri_mob") || _sb_ent.tags.contains("sb_poi_guard"))));
        let _sb_canSky = false;
        try { _sb_canSky = Boolean(_sb_lvl.canSeeSky(_sb_ent.blockPosition())); } catch (_eSkSp) {}

        // Block ALL hostile spawns inside/under the polygonal base footprint, or underground without sky access near base
        let _sb_outerRSp = (typeof _sb_getEffectiveOuterR === "function") ? _sb_getEffectiveOuterR(_sb_p) : _sb_wallR;
        let _sb_polySp = (typeof _sb_getBasePolyProfile === "function") ? _sb_getBasePolyProfile(_sb_p, _sb_wallR) : null;
        let _sb_inPolyCore = _sb_polySp
          ? _sb_isInsideBasePoly(_sb_dx, _sb_dz, _sb_polySp)
          : (Math.hypot(_sb_dx, _sb_dz) <= (_sb_outerRSp + 4));
        let _sb_inBaseBand = _sb_polySp
          ? _sb_isInsideBasePoly(_sb_dx * 0.85, _sb_dz * 0.85, _sb_polySp)
          : (Math.hypot(_sb_dx, _sb_dz) <= (_sb_outerRSp + 12));
        let _sb_terrYSp = (typeof _sb_queryBaseTerraceY === "function")
          ? _sb_queryBaseTerraceY(_sb_p, _sb_ent.x, _sb_ent.z, _sb_cy)
          : _sb_cy;
        if (!_sb_isForcedTri && _sb_inBaseBand && Number(_sb_ent.y) < (_sb_terrYSp - 4.0)) {
          _sb_shouldCancel = true;
        } else if (!_sb_isForcedTri && (_sb_dx * _sb_dx + _sb_dz * _sb_dz) <= (144 * 144) && !_sb_canSky && Number(_sb_ent.y) < (_sb_cy - 18.0)) {
          _sb_shouldCancel = true;
        } else if (_sb_inPolyCore || Math.hypot(_sb_dx, _sb_dz) <= (_sb_outerRSp + 6)) {
          _sb_shouldCancel = true;
        } else if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) <= (144 * 144)) {
          // Within 144m of base: block ALL non-wave natural spawns (prevents infinite 1-for-1 refill)
          if (!_sb_isWaveMob || (!_sb_isForcedTri && (_sb_isClearDay || !_sb_isMobAllowedForDay(_sb_eid, _sb_dayNum)))) {
            _sb_shouldCancel = true;
          } else {
            let _sb_stage = _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p);
            let _sb_tick = Number(_sb_srv.tickCount);
            let _sb_cnt = _sb_countNearHostiles(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_tick);
            if (!_sb_isForcedTri && _sb_cnt >= _sb_stage.mobCap) {
              _sb_shouldCancel = true;
            } else {
              _sb_hostileCacheCount = _sb_cnt + 1;
            }
          }
        } else if (!_sb_isForcedTri && !_sb_isMobAllowedForDay(_sb_eid, _sb_dayNum)) {
          _sb_shouldCancel = true;
        }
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
  let _sb_livingCls = _sb_cls("net.minecraft.world.entity.LivingEntity");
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
    let _sb_monCls = _sb_cls("net.minecraft.world.entity.monster.Monster");
    if ((_sb_ent instanceof _sb_monCls) && Number(_sb_ent.getMaxHealth()) >= 60.0) return true;
  } catch (_e) {}
  return false;
}

function _sb_updateEliteBossbars(_sb_srv, _sb_lvl) {
  try {
    _sb_cls("com.starfall.bridge.StarfallServerHotpaths").updateEliteBossbars(_sb_srv, _sb_lvl);
    return;
  } catch (_eEliteHot) {}
  let _sb_cbe = _sb_srv.getCustomBossEvents();
  let _sb_RL = _sb_cls("net.minecraft.resources.ResourceLocation");
  let _sb_Comp = _sb_cls("net.minecraft.network.chat.Component");
  let _sb_Color = _sb_cls("net.minecraft.world.BossEvent$BossBarColor");
  let _sb_Overlay = _sb_cls("net.minecraft.world.BossEvent$BossBarOverlay");
  let _sb_ArrayList = _sb_cls("java.util.ArrayList");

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

  let _sb_AABB = _sb_cls("net.minecraft.world.phys.AABB");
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
    let _oldBar = _sb_cbe.get(_barRl);
    if (_oldBar) {
      _oldBar.removeAllPlayers();
      _sb_cbe.remove(_oldBar);
    }
    _sb_activeBossSlots[_slot] = false;
  }

  let _maxHeads = Math.min(8, _sb_candidates.length);
  for (let _ci = 0; _ci < _maxHeads; _ci++) {
    let _mob = _sb_candidates[_ci].ent;
    let _typeId = String(_mob.type);
    let _label = _sb_eliteNamesZh[_typeId] || ("特感・" + String(_mob.displayName ? _mob.displayName.getString() : _typeId));
    let _rawHp = Number(_mob.health);
    let _rawMax = Number(_mob.maxHealth);
    if (!isFinite(_rawHp) || !isFinite(_rawMax) || _rawMax <= 0) continue;
    let _hp = Math.max(0, Math.round(_rawHp));
    let _maxHp = Math.max(1, Math.round(_rawMax));
    let _isRed = (_mob.tags && _mob.tags.contains("sb_apex_boss")) || _maxHp >= 120;
    let _prefix = _isRed ? "§c§l" : "§d§l";
    let _titleComp = _sb_Comp.literal(_prefix + _label + " §f[" + _hp + "/" + _maxHp + "]");
    try {
      _mob.setCustomName(_titleComp);
      _mob.setCustomNameVisible(true);
    } catch (_eNmH) {}
  }
}

let _sb_lastCoreBarKey = "";
let _sb_lastThreatBarKey = "";

function _sb_updateCoreBossbar(_sb_srv, _sb_p) {
  let _sb_cbe = _sb_srv.getCustomBossEvents();
  let _sb_RL = _sb_cls("net.minecraft.resources.ResourceLocation");
  let _sb_Comp = _sb_cls("net.minecraft.network.chat.Component");
  let _sb_Color = _sb_cls("net.minecraft.world.BossEvent$BossBarColor");
  let _sb_Overlay = _sb_cls("net.minecraft.world.BossEvent$BossBarOverlay");
  let _sb_ArrayList = _sb_cls("java.util.ArrayList");

  let _sb_coreRl = _sb_RL.parse("starfall:bastion_core");
  let _sb_hp = _sb_p.getInt("sb_core_hp");
  let _sb_maxHp = Math.max(1, _sb_p.getInt("sb_core_max_hp"));
  let _sb_paused = _sb_p.getBoolean("sb_paused");
  let _sb_ratio = _sb_hp / _sb_maxHp;

  let _sb_titleText = "";
  let _sb_color = _sb_Color.GREEN;
  let _sb_colorKey = "G";
  if (_sb_paused) {
    _sb_titleText = "§b星殞堡壘核心 §7[備戰暫停中] §fHP: " + _sb_hp + " / " + _sb_maxHp;
    _sb_color = _sb_Color.BLUE;
    _sb_colorKey = "B";
  } else if (_sb_ratio <= 0.3) {
    _sb_titleText = "§c§l星殞堡壘核心 [危急!] §fHP: " + _sb_hp + " / " + _sb_maxHp;
    _sb_color = _sb_Color.RED;
    _sb_colorKey = "R";
  } else if (_sb_ratio <= 0.6) {
    _sb_titleText = "§e星殞堡壘核心 §fHP: " + _sb_hp + " / " + _sb_maxHp;
    _sb_color = _sb_Color.YELLOW;
    _sb_colorKey = "Y";
  } else {
    _sb_titleText = "§a星殞堡壘核心 §fHP: " + _sb_hp + " / " + _sb_maxHp;
    _sb_color = _sb_Color.GREEN;
    _sb_colorKey = "G";
  }

  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_pr = 180;
  let _sb_nearList = new _sb_ArrayList();
  let _sb_pKeys = [];
  let _sb_players = _sb_srv.players;
  for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
    let _pl = _sb_players.get(_pi);
    if (!_pl) continue;
    if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
    let _dx = Number(_pl.x) - _sb_cx;
    let _dz = Number(_pl.z) - _sb_cz;
    if ((_dx * _dx + _dz * _dz) <= (_sb_pr * _sb_pr)) {
      _sb_nearList.add(_pl);
      _sb_pKeys.push(String(_pl.scoreboardName || _pl.uuid));
    }
  }
  _sb_pKeys.sort();
  let _sb_val = Math.max(0, Math.min(_sb_maxHp, _sb_hp));
  let _sb_barKey = _sb_titleText + "|" + _sb_val + "|" + _sb_maxHp + "|" + _sb_colorKey + "|" + _sb_pKeys.join(",");

  let _sb_bar = _sb_cbe.get(_sb_coreRl);
  if (!_sb_bar) {
    _sb_bar = _sb_cbe.create(_sb_coreRl, _sb_Comp.literal(_sb_titleText));
    _sb_lastCoreBarKey = "";
  }
  if (_sb_barKey === _sb_lastCoreBarKey) return;
  _sb_lastCoreBarKey = _sb_barKey;

  _sb_bar.setName(_sb_Comp.literal(_sb_titleText));
  _sb_bar.setColor(_sb_color);
  _sb_bar.setOverlay(_sb_Overlay.NOTCHED_10);
  _sb_bar.setMax(_sb_maxHp);
  _sb_bar.setValue(_sb_val);
  _sb_bar.setVisible(true);
  _sb_bar.setPlayers(_sb_nearList);
}

function _sb_updateThreatBossbar(_sb_srv, _sb_overworld, _sb_p, _sb_capInfo) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  let _sb_info = _sb_capInfo || _sb_enforceStageMobCap(_sb_srv, _sb_overworld, _sb_p);
  let _sb_cbe = _sb_srv.getCustomBossEvents();
  let _sb_RL = _sb_cls("net.minecraft.resources.ResourceLocation");
  let _sb_Comp = _sb_cls("net.minecraft.network.chat.Component");
  let _sb_Color = _sb_cls("net.minecraft.world.BossEvent$BossBarColor");
  let _sb_Overlay = _sb_cls("net.minecraft.world.BossEvent$BossBarOverlay");
  let _sb_ArrayList = _sb_cls("java.util.ArrayList");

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
  let _sb_colorKey = "W";
  if (_sb_paused) {
    _sb_color = _sb_Color.BLUE;
    _sb_colorKey = "B";
  } else if (_sb_nightCleared) {
    _sb_color = _sb_Color.GREEN;
    _sb_colorKey = "G";
  } else if (_sb_isBloodMoon || (_sb_info.isNight && _sb_cnt >= _sb_cap)) {
    _sb_color = _sb_Color.RED;
    _sb_colorKey = "R";
  } else if (_sb_info.isNight) {
    _sb_color = _sb_Color.PURPLE;
    _sb_colorKey = "P";
  }

  let _sb_scaleNote = (_sb_st.playerCount && _sb_st.playerCount > 1) ? (" §7(" + _sb_st.playerCount + "人 " + _sb_st.quotaMult + "×)") : "";
  let _sb_barMax = _sb_info.isNight ? Math.max(1, _sb_quota) : _sb_cap;
  let _sb_barVal = _sb_info.isNight ? Math.max(0, Math.min(_sb_barMax, _sb_remTotal)) : Math.max(0, Math.min(_sb_cap, _sb_cnt));
  let _sb_title = _sb_info.isNight
    ? ("§fDay " + _sb_day + " [" + _sb_phaseStr + "§f] §bS" + _sb_st.id + _sb_scaleNote + " §7| §e場上: §f" + _sb_cnt + " §7| §c今夜剩餘: §f" + _sb_remTotal + "/" + _sb_quota)
    : ("§fDay " + _sb_day + " [" + _sb_phaseStr + "§f] §bS" + _sb_st.id + " " + _sb_st.name + _sb_scaleNote + " §7| §e周邊: §f" + _sb_cnt);

  let _sb_nearList = new _sb_ArrayList();
  let _sb_pKeys = [];
  let _sb_players = _sb_srv.players;
  for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
    let _pl = _sb_players.get(_pi);
    if (!_pl || _pl.isSpectator()) continue;
    if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
    _sb_nearList.add(_pl);
    _sb_pKeys.push(String(_pl.scoreboardName || _pl.uuid));
  }
  _sb_pKeys.sort();
  let _sb_barKey = _sb_title + "|" + _sb_barVal + "|" + _sb_barMax + "|" + _sb_colorKey + "|" + _sb_pKeys.join(",");

  let _sb_bar = _sb_cbe.get(_sb_rl);
  if (!_sb_bar) {
    _sb_bar = _sb_cbe.create(_sb_rl, _sb_Comp.literal(_sb_title));
    _sb_lastThreatBarKey = "";
  }
  if (_sb_barKey === _sb_lastThreatBarKey) return;
  _sb_lastThreatBarKey = _sb_barKey;

  _sb_bar.setName(_sb_Comp.literal(_sb_title));
  _sb_bar.setColor(_sb_color);
  _sb_bar.setOverlay(_sb_Overlay.NOTCHED_10);
  _sb_bar.setMax(_sb_barMax);
  _sb_bar.setValue(_sb_barVal);
  _sb_bar.setVisible(true);
  _sb_bar.setPlayers(_sb_nearList);
}

let _sb_hudInited = false;
let _sb_lastHudKey = "";
let _sb_lastHudStaticKey = "";
let _sb_lastHudCdStr = "";
var _sb_urgentActionBarUntilTick = 0;

function _sb_sendActionBarAll(_sb_srv, _sb_text, _sb_compCls) {
  if (!_sb_srv || !_sb_srv.players) return;
  try {
    let _Comp = _sb_compCls || _sb_cls("net.minecraft.network.chat.Component");
    let _msg = _Comp.literal(_sb_text);
    let _pls = _sb_srv.players;
    for (let _i = 0; _i < _pls.size(); _i++) {
      let _pl = _pls.get(_i);
      if (_pl) _pl.displayClientMessage(_msg, true);
    }
  } catch (_eAb) {}
}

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
    if (_sb_remSec > 0 && _sb_remSec <= 60 && Number(_sb_srv.tickCount) >= _sb_urgentActionBarUntilTick) {
      _sb_sendActionBarAll(_sb_srv, "§e【黎明倒數】距離天亮還有 " + _sb_cdStr + " — 守住防線！");
    }
  }
  let _sb_timeSuffix = _sb_isNight ? " (夜)" : " (日)";
  let _sb_pSpec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _sb_pBlk = (_sb_pSpec.lv > 0 && _sb_p.getInt("sb_power_blackout_until") > _sb_srv.tickCount);
  let _sb_pStr = (_sb_pSpec.lv <= 0) ? "Lv0 未建" : (_sb_pBlk ? "斷電!" : ("Lv" + _sb_pSpec.lv + " " + _sb_pSpec.kw + "kW"));
  let _sb_dirArr = _sb_getNightAttackDirs(_sb_p, _sb_dayNum, null, false);
  let _sb_dirStr = _sb_dirArr.map(function(d) { return _sb_dirZh(d).replace("側", ""); }).join("");

  let _sb_staticKey = _sb_wText + "|" + _sb_dayNum + "|" + _sb_isNight + "|" + _sb_diff + "|" + _sb_phaseText + "|" + _sb_pStr + "|" + _sb_dirStr;
  let _sb_key = _sb_staticKey + "|" + _sb_cdStr;
  if (_sb_hudInited && _sb_lastHudKey !== "" && _sb_key === _sb_lastHudKey) return;

  try {
    let _sb_legCol = {
      green: "§a", aqua: "§b", gold: "§6", dark_red: "§4", dark_green: "§2",
      gray: "§7", yellow: "§e", dark_purple: "§5", blue: "§9", red: "§c", light_purple: "§d"
    };
    let _sb_hudKeys = ["sb_cd", "sb_w", "sb_d", "sb_pow", "sb_dir", "sb_diff", "sb_st"];
    let _sb_hudTexts = [
      _sb_cdStr ? ("§6§l黎明倒數: " + _sb_cdStr) : "",
      (_sb_legCol[_sb_wColor] || "§f") + "天候: " + _sb_wText,
      (_sb_isNight ? "§9" : "§e") + "天數: Day " + _sb_dayNum + _sb_timeSuffix,
      (_sb_pBlk ? "§c" : "§a") + "電網: " + _sb_pStr,
      "§d敵襲方位: " + _sb_dirStr,
      (_sb_legCol[_sb_diffColor] || "§b") + "難度: " + _sb_diffZh,
      (_sb_legCol[_sb_phaseColor] || "§a") + "階段: " + _sb_phaseText
    ];
    let _sb_hudScores = [7, 6, 5, 4, 3, 2, 1];
    if (_sb_cls("com.starfall.bridge.StarfallServerHotpaths").updateSidebarHud(_sb_srv, "sb_hud", "§b§l★ 星殞堡壘 ★", _sb_hudKeys, _sb_hudTexts, _sb_hudScores)) {
      _sb_hudInited = true;
      _sb_lastHudStaticKey = _sb_staticKey;
      _sb_lastHudCdStr = _sb_cdStr;
      _sb_lastHudKey = _sb_key;
      return;
    }
  } catch (_eJavaHud) {}

  if (!_sb_hudInited) {
    _sb_srv.runCommandSilent("scoreboard objectives remove sb_hud");
    _sb_srv.runCommandSilent('scoreboard objectives add sb_hud dummy {"text":"★ 星殞堡壘 ★","color":"aqua","bold":true}');
    _sb_srv.runCommandSilent("scoreboard objectives modify sb_hud numberformat blank");
    _sb_srv.runCommandSilent("scoreboard objectives setdisplay sidebar sb_hud");
    _sb_hudInited = true;
    _sb_lastHudKey = "";
  }

  if (_sb_lastHudKey === "" || _sb_staticKey !== _sb_lastHudStaticKey) {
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
    _sb_lastHudStaticKey = _sb_staticKey;
    _sb_lastHudCdStr = _sb_cdStr;
  } else if (_sb_cdStr !== _sb_lastHudCdStr) {
    if (_sb_cdStr) {
      if (!_sb_lastHudCdStr) _sb_srv.runCommandSilent("scoreboard players set sb_cd sb_hud 7");
      _sb_srv.runCommandSilent('scoreboard players display name sb_cd sb_hud {"text":"黎明倒數: ' + _sb_cdStr + '","color":"gold","bold":true}');
    } else {
      _sb_srv.runCommandSilent("scoreboard players reset sb_cd sb_hud");
    }
    _sb_lastHudCdStr = _sb_cdStr;
  }
  _sb_lastHudKey = _sb_key;
}

ServerEvents.loaded(_sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_p = _sb_srv.persistentData;
    _sb_ensureDefaults(_sb_p);

    try {
      let _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
      if (_Store) {
        let _hasDisk = Boolean(_Store.hasExistingFileOnDisk(_sb_srv));
        let _diskVer = _hasDisk ? Number(_Store.getDiskSchemaVersion(_sb_srv)) : 0;
        if (_sb_p.getBoolean("sb_wf_v3_built") && (!_hasDisk || _diskVer < 5)) {
          if (typeof _Store.setLegacyMigrationBlocked === "function") _Store.setLegacyMigrationBlocked(true);
          _sb_p.putBoolean("sb_legacy_migration_required", true);
          _sb_p.putBoolean("sb_paused", true);
          console.warn("[StarfallBastion] Legacy save detected (missing warfront_3d.json v5). Pausing warfront/hostile ticks until /bastion campaign reset.");
        } else {
          if (typeof _Store.setLegacyMigrationBlocked === "function") _Store.setLegacyMigrationBlocked(false);
          _sb_p.putBoolean("sb_legacy_migration_required", false);
          let _owLoadS = _sb_srv.overworld();
          if (_owLoadS) _Store.loadOrInit(_owLoadS);
          else _Store.loadOrInit(_sb_srv);
        }
      }
    } catch (_eStoreLd) {}

    if (typeof _sb_bindSandTableKubeHandler === "function") {
      _sb_bindSandTableKubeHandler();
    }
    if (typeof _sb_bindPhase0HooksIntoExisting === "function") {
      _sb_bindPhase0HooksIntoExisting();
    }

    if (!_sb_p.getBoolean("sb_gates_5wide_v1")) {
      if (_sb_p.getBoolean("sb_core_built")) {
        let _owLoad = _sb_srv.overworld();
        if (_owLoad) {
          if (_sb_p.getInt("sb_wall_lv") >= 1 && typeof _sb_applyGateTierToAllWalls === "function") {
            _sb_applyGateTierToAllWalls(_sb_srv, _owLoad, _sb_p, true);
            _sb_syncAllGateHolograms(_sb_srv, _owLoad, _sb_p);
          }
        }
      }
      _sb_p.putBoolean("sb_gates_5wide_v1", true);
    }
    console.info("[StarfallBastion] Core controller loaded. diff=" + _sb_p.getString("sb_difficulty"));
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

function _sb_handleNukeCmd(_sb_srv, _sb_p, _sb_target) {
  if (_sb_p && _sb_p.getBoolean("sb_citadel_alive") && _sb_p.getBoolean("sb_nuke_active")) {
    let _remSec = _sb_p.getInt("sb_nuke_countdown_sec");
    _sb_replyTarget(_sb_target, "§e[戰略核打擊] §f核打擊倒數已在進行中（剩餘 §c" + _remSec + " §f秒）。");
    return;
  }
  _sb_cmdNuke(_sb_srv, _sb_p, _sb_target);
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
    if (_sb_curMode === "adventure") {
      _sb_srv.runCommandSilent("gamemode survival " + _sb_pname);
    }
    _sb_pl.persistentData.putBoolean("sb_in_adventure", false);
  } catch (_sb_gmErr) {
    console.warn("[StarfallBastion] Prep gamemode sync error: " + _sb_gmErr);
  }
}

function _sb_hasEnemyFactionTag(_sb_ent) {
  if (!_sb_ent || !_sb_ent.tags) return false;
  try {
    return (
      _sb_ent.tags.contains("sb_enemy_soldier") ||
      _sb_ent.tags.contains("sb_lane_enemy") ||
      _sb_ent.tags.contains("sb_citadel_guard") ||
      _sb_ent.tags.contains("sb_cap_defender")
    );
  } catch (_eEnemyT) {}
  return false;
}

function _sb_isHostileMob(_sb_ent) {
  if (!_sb_ent) return false;
  if (_sb_hasEnemyFactionTag(_sb_ent)) return true;
  try {
    if (_sb_ent.tags && (_sb_ent.tags.contains("sb_officer_npc") || _sb_ent.tags.contains("sb_ambient_crew"))) {
      return false;
    }
  } catch (_eFrT) {}
  let _sb_mobClass = _sb_cls("net.minecraft.world.entity.monster.Monster");
  if (!(_sb_ent instanceof _sb_mobClass)) return false;
  let _sb_eid = String(_sb_ent.type);
  if (_sb_eid.indexOf("tacz_turrets:") !== -1 || _sb_eid.indexOf("easy_npc:") !== -1) return false;
  return true;
}

function _sb_isFriendlyDefender(_sb_ent) {
  if (!_sb_ent) return false;
  if (_sb_hasEnemyFactionTag(_sb_ent)) return false;
  try {
    if (_sb_ent.tags && (
      _sb_ent.tags.contains("sb_base_guard") ||
      _sb_ent.tags.contains("sb_hired_guard") ||
      _sb_ent.tags.contains("sb_support_mech") ||
      _sb_ent.tags.contains("sb_lane_friendly") ||
      _sb_ent.tags.contains("sb_contract_convoy") ||
      _sb_ent.tags.contains("sb_officer_npc") ||
      _sb_ent.tags.contains("sb_ambient_crew")
    )) {
      return true;
    }
  } catch (_eTag) {}
  let _eid = String(_sb_ent.type || "");
  if (
    _eid.indexOf("easy_npc:") === 0 ||
    _eid.indexOf("tacz_turrets:") === 0 ||
    _eid === "minecraft:villager" ||
    _eid === "minecraft:iron_golem"
  ) {
    return true;
  }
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
        let _Coll = _sb_cls("net.minecraft.world.scores.Team$CollisionRule");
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
    _sb_cls("com.starfall.bridge.StarfallServerHotpaths").ensureAllPlayersAllied(_sb_srv);
    return;
  } catch (_eHotAl) {}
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
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _px = Number(_sb_pl.x);
    let _py = Number(_sb_pl.y);
    let _pz = Number(_sb_pl.z);
    let _list = _sb_lvl.getEntitiesWithin(new _AABB(_px - 64, _py - 24, _pz - 64, _px + 64, _py + 32, _pz + 64));
    for (let _i = 0; _i < _list.size(); _i++) {
      let _ent = _list.get(_i);
      if (!_ent || !_ent.isAlive()) continue;
      if (_sb_isFriendlyDefender(_ent)) {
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
    let _ffHandled = false;
    try {
      let _ff = Boolean(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").shouldCancelFriendlyFire(_vic, _src));
      _ffHandled = true;
      if (_ff) {
        _sb_ev.setDamage(0.0);
        _sb_shouldCancel = true;
      } else if (String(_vic.type || "") === "minecraft:player" && typeof _sb_tryVehicleEject === "function") {
        let _veh = _vic.vehicle;
        if (_veh && String(_veh.type || "").indexOf("superbwarfare:") === 0 && Number(_vic.health) <= (Number(_sb_ev.damage) + 2.0)) {
          let _eRes = _sb_tryVehicleEject(_vic.server, _vic.level, _vic.server.persistentData, _vic, false);
          if (_eRes && _eRes.ok) {
            _sb_ev.setDamage(0.0);
            _sb_shouldCancel = true;
          }
        }
      }
    } catch (_eFfHot) {}
    if (!_ffHandled) {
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
    } else if (!_vicIsPl && !_attIsPl && !_vicFr && !_attFr && _sb_isHostileEnemy(_vic) && _sb_isHostileEnemy(_att) && _vic !== _att) {
      _sb_ev.setDamage(0.0);
      _sb_shouldCancel = true;
      try { if (typeof _vic.setTarget === "function") _vic.setTarget(null); } catch (_eVh1) {}
      try { if (typeof _vic.setLastHurtByMob === "function") _vic.setLastHurtByMob(null); } catch (_eVh2) {}
      try { if (typeof _vic.setLastHurtByPlayer === "function") _vic.setLastHurtByPlayer(null); } catch (_eVh3) {}
      try { if (typeof _att.setTarget === "function") _att.setTarget(null); } catch (_eAh1) {}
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
    if (!_ent || !_srv) return;
    for (let _hdi = 0; _hdi < _SB_HOOKS.entityDeath.length; _hdi++) {
      try { _SB_HOOKS.entityDeath[_hdi](_sb_ev); } catch (_eHd) {}
    }
    if (String(_ent.type || "") === "minecraft:player") {
      try {
        let _isCr = (typeof _ent.isCreative === "function") && _ent.isCreative();
        let _isSp = (typeof _ent.isSpectator === "function") && _ent.isSpectator();
        if (!_isCr && !_isSp && _ent.persistentData) {
          _ent.persistentData.putBoolean("sb_pending_medical_settle", true);
          _ent.persistentData.putBoolean("sb_pending_core_respawn", true);
          _ent.persistentData.putBoolean("sb_downed_notified", false);
          _ent.persistentData.putInt("sb_bleed_shift_ticks", 0);
        }
        if (typeof _sb_onV046PlayerDeath === "function") _sb_onV046PlayerDeath(_srv, _ent);
      } catch (_ePlDeath) {}
      return;
    }
    if (!_ent.tags || !_ent.tags.contains("sb_hired_guard")) {
      try {
        let _lvlD = _ent.level;
        if (typeof _sb_onContractTargetDeath === "function") _sb_onContractTargetDeath(_srv, _lvlD, _srv.persistentData, _ent);
        if (typeof _sb_onBloodMoonSapperDeath === "function") _sb_onBloodMoonSapperDeath(_srv, _srv.persistentData, _ent);
      } catch (_eModDeath) {}
      if (_sb_isHostileEnemy(_ent) && !_sb_isFriendlyDefender(_ent)) {
        try {
          let _killer = _sb_ev.source ? _sb_ev.source.actual : null;
          if (typeof _sb_onV046HostileDeath === "function") _sb_onV046HostileDeath(_srv, _ent.level, _srv.persistentData, _ent, _killer);
          if (typeof _sb_onV050HostileDeath === "function") _sb_onV050HostileDeath(_srv.persistentData);
          if (typeof _sb_onV056PlayerKill === "function") _sb_onV056PlayerKill(_srv, _srv.persistentData, _killer);
          if (_killer) {
            let _kt = String(_killer.type || "");
            if (_kt === "minecraft:player") {
              _sb_addMvpStat(_srv.persistentData, "sb_mvp_kills_json", String(_killer.scoreboardName), 1);
            } else if (_kt.indexOf("tacz_turrets:") === 0 || (_killer.tags && (_killer.tags.contains("sb_base_guard") || _killer.tags.contains("sb_hired_guard")))) {
              _srv.persistentData.putInt("sb_turret_kills", _srv.persistentData.getInt("sb_turret_kills") + 1);
            }
          }
        } catch (_eTk) {}
      }
      return;
    }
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
    _sb_cls("com.starfall.bridge.StarfallServerHotpaths").purgePrepMobs(_sb_overworld, _sb_cx, _sb_cz, 128);
    return;
  } catch (_sb_hotPurgeErr) {}
  try {
    let _sb_boxClass = _sb_cls("net.minecraft.world.phys.AABB");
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
  _sb_srv.runCommandSilent("gamerule doDaylightCycle false");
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
    _sb_srv.runCommandSilent("gamerule doDaylightCycle false");
    _sb_srv.runCommandSilent("gamerule doMobSpawning true");
    _sb_srv.runCommandSilent("function #pause_day_cycle:resume");
    let _plsRes = _sb_srv.players;
    if (_plsRes) {
      for (let _ri = 0; _ri < _plsRes.size(); _ri++) {
        _sb_syncPlayerPrepMode(_sb_srv, _plsRes.get(_ri), false);
      }
    }
    _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
    _sb_srv.tell("§b[星殞核心] §f偵測到玩家上線，已自動解除無人暫停並恢復時間流動！");
    console.info("[StarfallBastion] Resumed from empty-server auto-pause.");
  }
}

function _sb_tickCoinMagnet(_sb_srv, _sb_overworld) {
  if (!_sb_srv || !_sb_overworld) return;
  try {
    _sb_cls("com.starfall.bridge.StarfallServerHotpaths").tickCoinMagnet(_sb_overworld);
    return;
  } catch (_eJavaMag) {}
  let _sb_players = _sb_srv.players;
  if (!_sb_players || _sb_players.size() === 0) return;
  try {
    let _sb_AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _sb_ItemEntCls = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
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
    let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
    let _CMD = _sb_cls("net.minecraft.world.item.component.CustomModelData");
    let _CT = _sb_cls("net.minecraft.nbt.CompoundTag");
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
    let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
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
    let _TP = _sb_cls("net.minecraft.nbt.TagParser");
    let _IS = _sb_cls("net.minecraft.world.item.ItemStack");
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
  if (_sb_pl.inventory.find("starfall_bastion:repair_hammer") === -1) {
    _sb_pl.give("1x starfall_bastion:repair_hammer");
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
  _sb_pl.give("16x minecraft:torch");

  // Starter tactical loadout: Loaded TaCZ Glock 17, auto-equipped PASGT/IOTV + camo pants/boots, knife, tools & rations
  let _glock = _sb_parseSnbtItem(_sb_srv, '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:glock_17",GunCurrentAmmoCount:17,GunFireMode:"SEMI",HasBulletInBarrel:1b}}}');
  if (_glock) {
    _sb_pl.give(_glock);
  } else {
    _sb_srv.runCommandSilent('give ' + _sb_pname + ' tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"tacz:glock_17",GunCurrentAmmoCount:17,GunFireMode:"SEMI",HasBulletInBarrel:1b}] 1');
  }

  let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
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
  _sb_pl.give("16x minecraft:cooked_beef");
  _sb_srv.runCommandSilent("clear " + _sb_pname + " automobility:automobile");
  let _amNs = "automobility" + ":";
  let _autoItem = _sb_parseSnbtItem(_sb_srv, '{id:"automobility:automobile",count:1,components:{"' + _amNs + 'automobile_data":{frame:"' + _amNs + 'standard_white",wheels:"' + _amNs + 'standard",engine:"' + _amNs + 'iron"}}}');
  if (_autoItem) {
    _sb_pl.give(_autoItem);
  } else {
    _sb_srv.runCommandSilent('give ' + _sb_pname + ' automobility:automobile[' + _amNs + 'automobile_data={frame:"' + _amNs + 'standard_white",wheels:"' + _amNs + 'standard",engine:"' + _amNs + 'iron"}] 1');
  }
  if (_sb_pl.inventory.find("automobility:crowbar") === -1) {
    _sb_pl.give("1x automobility:crowbar");
  }
  _sb_srv.runCommandSilent("clear " + _sb_pname + " celestech:holotablet");

  // Credit starter 180x 9mm straight into player's zero-slot virtual tactical ammo bank
  try {
    let _VA = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
    _VA.addAmmo(_sb_pl, "tacz:9mm", 180);
    _VA.syncPlayer(_sb_pl);
  } catch (_eVaStart) {}

  if (!_sb_isUpgradeKit) {
    let _creditedStart = false;
    try {
      let _VES = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      _VES.addBalance(_sb_pl, 25);
      _creditedStart = true;
    } catch (_eVeStart) {}
    if (!_creditedStart) {
      _sb_pl.give("2x lightmanscurrency:coin_iron");
      _sb_pl.give("5x lightmanscurrency:coin_copper");
    }
  }
}

function _sb_sendWallTutorial(_sb_target) {
  let _fb = [
    "§b§l========== 《戰術工程維修槌・全息即時建牆與路防》步驟教學 ==========",
    "§f1. §a一鍵叫出 6 大分頁軍事與路防藍圖：§f手持「§b[戰術工程維修槌]§f」按 §e右鍵§f 或 §eR§f 開啟工程輪盤 → 選「§e城牆路防§f」切換 §bLv1～Lv5＋第 6 頁路防藍圖§f（龍牙拒馬／路旁機槍掩體／路檢哨）。",
    "§f2. §b準星水平移動與 3D 微調：§f移動§a準星方向§f即可水平定位投影位置；按 §bCtrl+滾輪§f 可調水平前後距離、§eR§f 轉 90°、§bShift+滾輪§f（或 [ / ]）調高低、§dTab§f 隨時換別款牆型。",
    "§f3. §a右鍵扣幣秒建與 Shift+右鍵維修：§f建牆模式下對地面按 §a右鍵§f 即從錢包扣銅幣建造；平時手持維修槌對城牆、城門、CBC 機槍陣地、載具或受損玩家工事按 §eShift+右鍵§f 搶修；§e左鍵§f可退出建牆或速拆沙包／鐵絲網。",
    "§b===================================================================="
  ];
  if (typeof _sb_sendDecoupledLines === "function") {
    _sb_sendDecoupledLines(_sb_target, "server_tutorials.wall_tutorial_lines", _fb, []);
    return;
  }
  for (let _wi = 0; _wi < _fb.length; _wi++) _sb_replyTarget(_sb_target, _fb[_wi]);
}

function _sb_sendGuide(_sb_target, _sb_p) {
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _fb = [
    "§b§l========== 《星殞堡壘》三軌經濟＆作戰指南 ==========",
    "§e【1. 雙輪盤分工＋CelesTech 電廠與金庫】 §f「§b戰術通信機§f」按 §eR／右鍵§f 開戰術輪盤（含小地圖點擊傳送介面）；「§6戰術工程維修槌§f」按 §e右鍵／R§f 開工程輪盤（全息建牆・主基地擴建・前哨建設商店・拓路・機槍陣地），建牆預覽按 §e右鍵§f 建造／§dTab§f 換牆，平時 §bShift+右鍵§f 搶修、§e左鍵§f 速拆沙包／鐵絲網！",
    "§e【2. 5 大戰略礦與 3 突變核心來源】 §f近基地外緣 (§b±68,±68§f) 與 §bR1(94-112m)§f 產 §f鐵・銅・煤・紅石・金§f；§eR2(204-252m)§f 出產§e鎳礦§f；§dR3(462-566m)§f 出產§d鉑礦§f。Lv3/Lv4/Lv5 科技核心須擊殺突變體或掃蕩 §eT2(苦力怕碎片)／T3(終界魂手)／T4(突變骷髏頭骨)§f POI！",
    "§e【3. 哨站建設商店、敵主堡雙層力場與 7×4 機庫】 §f奪回敵營轉為 Lv0 廢墟（鎖定 10 分鐘雙向保護），對核心右鍵或維修槌輪盤「據點建設」開啟 §aLv1–Lv4 主堡擴建＋4大專精商店§f（失守後再奪回享 5 折）；敵方主堡具§b外層進攻鏈結力場＋內層 4 座力場發生器護盾§f（須逐層擊破）；庭院司令官 ({0},{1}) 與軍需官 ({2},{3}) 提供各階補給！",
    "§e【4. 智慧空投、夜間氣象與熱搬遷】 §f彈藥空投依身上攜帶槍枝自動匹配口徑生成 §6TaCZ 彈藥庫§f，搭配§a徒手即可開啟§f的軍需補給箱；第 2 晚起隨機出現濃霧／旋風／雷暴／酸雨（§a絕不摧毀方塊§f）。打 §b/bastion update§f 查新版，§b/bastion relocate§f 可異地搬遷重開戰場！",
    "§b======================================================"
  ];
  let _vars = [_sb_cx - 7, _sb_cz + 7, _sb_cx + 7, _sb_cz - 7];
  if (typeof _sb_sendDecoupledLines === "function") {
    _sb_sendDecoupledLines(_sb_target, "server_tutorials.guide_lines", _fb, _vars);
    return;
  }
  for (let _gi = 0; _gi < _fb.length; _gi++) _sb_replyTarget(_sb_target, _fb[_gi]);
}

function _sb_sendHelp(_sb_target) {
  let _fb = [
    "§b[星殞指令] §f以下皆支援輸入 §a/bastion §f後按 §eTab §f自動補字：",
    "§a  /bastion guide   §7- 查看三軌經濟、哨站、道路拓寬與作戰指南",
    "§a  /bastion wall    §7- 查看戰術工程維修槌「全息建牆＆路防藍圖」教學",
    "§a  /bastion support §7- 查看／呼叫精準空襲、智慧口徑彈藥空投與機甲增援",
    "§a  /bastion upgrade §7- 查詢或直購星殞核心／圍牆／電網／防衛設施升級",
    "§a  /bastion outpost <main_upgrade|branch> §7- 前哨 Lv0–4 擴建與 4 大變體專精切換",
    "§a  /bastion mg [deploy|reclaim|repair]    §7- 部署／無損回收／修繕 CBC 座式機槍陣地",
    "§a  /bastion road widen          §7- 立即拓寬最近戰線道路 (5→7→9格)｜輪盤可一鍵觸發",
    "§a  /bastion citadel §7- 查看敵方主堡座標並同步 Xaero 小地圖標記",
    "§a  /bastion kit     §7- 補領初期裝備＋建築藍圖棒＋維修槌＋戰術通信機",
    "§a  /bastion update  §7- 檢查雲端新版／查看更新狀態／投票確認自動更新重開",
    "§a  /bastion diff <relaxed|standard|nightmare|apocalypse> §7- 設定難度",
    "§a  /bastion start   §7- 解除備戰冒險鎖，切換生存正式啟動 Day 1",
    "§a  /bastion pause   §7- 白天非交戰期切換暫停等人 | §a/bastion status §7- 查狀態",
    "§a  /bastion selfrevive §7- 單人倒地緊急自救 | §a/bastion ransom <玩家> §7- 20銅救援隊友",
    "§a  /bastion campaign reset §7- 通關後重置為 Day 1 備戰重玩新一輪戰役",
    "§a  /bastion relocate [confirm] §7- 免重開存檔，平移至遠距全新戰區重開基地",
    "§a  /bastion brief   §7- 開啟戰備簡報面板 | §a/bastion convoy §7- 查看車隊後勤狀態",
    "§a  /bastion ae2 stock §7- 查詢公共礦池與 AE2 餘量 | §a/bastion repair all §7- 一鍵總修復",
    "§a  /bastion drone_regroup §7- 召回天台無人機 | §a/bastion airdrop_ping §7- 重發空投信標",
    "§a  /bastion bug <描述> §7- 回報 BUG | §a/bastion idea <描述> §7- 提交遊玩建議",
    "§a  /bastion road_status [fix] §7- 檢查戰線道路阻擋／一鍵清除障礙物"
  ];
  if (typeof _sb_sendDecoupledLines === "function") {
    _sb_sendDecoupledLines(_sb_target, "server_tutorials.command_help_lines", _fb, []);
    return;
  }
  for (let _hi = 0; _hi < _fb.length; _hi++) _sb_replyTarget(_sb_target, _fb[_hi]);
}

function _sb_sendSupportHelp(_sb_target) {
  let _fb = [
    "§c§l========== 《戰術火力支援 & 智慧空投》說明 ==========",
    "§f兩種呼叫方式（皆消耗 §b鐵幣§f，打殭屍／特感會掉落）：",
    "§e  1. 持戰術通信機按 R 開輪盤，或向庭院軍需官購買呼叫器右鍵發動 §7（隨按隨叫！）",
    "§e  2. 直接輸入指令（支援 Tab 補全）：",
    "§c    /bastion support airstrike §7(2鐵幣) - 朝準星前方發動 5 連發精準空襲（§a不炸壞基地與地形§7）",
    "§b    /bastion support supply [ammo|medical|materials|ordnance] §7(1鐵幣) - 智慧口徑匹配 §6TaCZ 彈藥庫§7 ＋ §a徒手即開§7 軍需箱空投",
    "§6    /bastion support reinforce §7(2鐵幣) - 空降 2 台 150 HP 重裝堡壘機甲協防基地",
    "§d  ※ 第 5 章終局也可拿 §fBallistix 核彈／雷射指示器§d 鎖定敵方主堡轟炸！ §7(/bastion citadel)",
    "§c================================================"
  ];
  if (typeof _sb_sendDecoupledLines === "function") {
    _sb_sendDecoupledLines(_sb_target, "server_tutorials.support_help_lines", _fb, []);
    return;
  }
  for (let _si = 0; _si < _fb.length; _si++) _sb_replyTarget(_sb_target, _fb[_si]);
}

function _sb_checkGrabSelfRescue(_sb_srv, _sb_overworld, _sb_tick) {
  try {
    let _HPg = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    if (_HPg) {
      return Number(_HPg.checkGrabSelfRescue(_sb_srv, _sb_overworld, Number(_sb_tick)));
    }
  } catch (_eJavaGrab) {}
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
      let _sb_grabTicks = _sb_pd.getInt("sb_grab_ticks") + 4;
      _sb_pd.putInt("sb_grab_ticks", _sb_grabTicks);

      if ((_sb_grabTicks <= 4 || (_sb_grabTicks % 12) < 4) && _sb_tick >= _sb_immuneUntil) {
        _sb_pl.displayClientMessage(_sb_cls("net.minecraft.network.chat.Component").literal("§c§l【遭夜魅抓起！】按 Shift 鍵立刻掙脫自救（3秒後自動脫困）！"), true);
      }

      let _sb_sneaking = false;
      try { _sb_sneaking = Boolean(_sb_pl.isShiftKeyDown() || _sb_pl.isCrouching()); } catch (_e2) {}
      if (_sb_tick < _sb_immuneUntil || _sb_sneaking || _sb_grabTicks >= 60) {
        try {
          let _sb_GP = _sb_cls("insane96mcp.enhancedai.module.phantom.GrabbingPhantoms");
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
  _sb_lvl.getBlock(_sb_sx, _sb_sy, _sb_sz).set("minecraft:dark_oak_wall_sign", { facing: _sb_facing });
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


function _sb_buildOfficerDialog(_sb_displayName, _sb_greeting, _sb_buttons) {
  let _sb_DialogDataSet = _sb_cls("de.markusbordihn.easynpc.data.dialog.DialogDataSet");
  let _sb_DialogType = _sb_cls("de.markusbordihn.easynpc.data.dialog.DialogType");
  let _sb_DialogDataEntry = _sb_cls("de.markusbordihn.easynpc.data.dialog.DialogDataEntry");
  let _sb_DialogButtonEntry = _sb_cls("de.markusbordihn.easynpc.data.dialog.DialogButtonEntry");
  let _sb_ActionDataSet = _sb_cls("de.markusbordihn.easynpc.data.action.ActionDataSet");
  let _sb_ActionDataEntry = _sb_cls("de.markusbordihn.easynpc.data.action.ActionDataEntry");
  let _sb_ActionDataType = _sb_cls("de.markusbordihn.easynpc.data.action.ActionDataType");
  let _sb_LinkedHashSet = _sb_cls("java.util.LinkedHashSet");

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
    let _sb_AABB = _sb_cls("net.minecraft.world.phys.AABB");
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
  let _sb_ActionEventSet = _sb_cls("de.markusbordihn.easynpc.data.action.ActionEventSet");
  let _sb_ActionEventType = _sb_cls("de.markusbordihn.easynpc.data.action.ActionEventType");
  let _sb_ActionDataSet = _sb_cls("de.markusbordihn.easynpc.data.action.ActionDataSet");
  let _sb_ActionDataEntry = _sb_cls("de.markusbordihn.easynpc.data.action.ActionDataEntry");
  let _sb_ActionDataType = _sb_cls("de.markusbordihn.easynpc.data.action.ActionDataType");
  let _sb_aes = new _sb_ActionEventSet();
  let _sb_openActSet = new _sb_ActionDataSet();
  _sb_openActSet.add(new _sb_ActionDataEntry(_sb_ActionDataType.OPEN_DEFAULT_DIALOG));
  _sb_aes.setActionEvent(_sb_ActionEventType.ON_INTERACTION, _sb_openActSet);

  let _snOff = (typeof _sb_snapNpcWalkablePos === "function")
    ? _sb_snapNpcWalkablePos(_sb_overworld, _sb_vx + 0.5, _sb_vy, _sb_vz + 0.5)
    : { x: _sb_vx + 0.5, y: _sb_vy, z: _sb_vz + 0.5 };
  if (_sb_existing) {
    try {
      let _dx = Number(_sb_existing.x) - _snOff.x;
      let _dz = Number(_sb_existing.z) - _snOff.z;
      if ((_dx * _dx + _dz * _dz) > 1.0 || Math.abs(Number(_sb_existing.y) - _snOff.y) > 1.0) {
        _sb_existing.teleportTo(_snOff.x, _snOff.y, _snOff.z);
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
  _sb_npc.setPosition(_snOff.x, _snOff.y, _snOff.z);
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
      let _sb_EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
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
  _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_sb_pl));
  _sb_pl.tell("§b§l[星殞防衛小隊] §f全體玩家與友軍駐防已自動編入 §a星殞聯軍 (sb_allies)§f，國庫與戰線進度全隊即時共享！");
}

function _sb_cmdTeamInviteAll(_sb_srv, _sb_pl) {
  if (!_sb_pl) return;
  _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_sb_pl));
  let _sb_players = _sb_srv.players;
  let _sb_cnt = 0;
  for (let _i = 0; _i < _sb_players.size(); _i++) {
    let _other = _sb_players.get(_i);
    if (!_other) continue;
    _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_other));
    if (String(_other.scoreboardName) !== String(_sb_pl.scoreboardName)) {
      _other.tell("§b[小隊協同] §f你已同步編入 §a星殞聯軍 (sb_allies)§f 防衛體系！");
      _sb_cnt++;
    }
  }
  _sb_pl.tell("§a[小隊系統] §f已同步線上 " + _sb_cnt + " 位隊友加入星殞聯軍協同陣線！");
}

function _sb_ensureQuartermaster(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld) return;
  let _qa = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_quartermaster", 4, 0, -4)
    : { x: _sb_p.getInt("sb_core_x") + 4, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") - 4, face: "west" };
  let _sb_buttons = [
    { label: "槍械彈藥＆手榴彈 (9項)", cat: "qm_ammo" },
    { label: "防彈板・基礎砲塔・梯子建材", cat: "qm_defense" },
    { label: "戰術空投・口糧・換幣 (9項)", cat: "qm_tactical" }
  ];
  let _sb_gear = {
    head: "minecraft:iron_helmet",
    chest: "minecraft:iron_chestplate",
    main: "tacz:ammo_box"
  };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _qa.x, _qa.y, _qa.z,
    "sb_quartermaster", "§6§l[基地軍需官] 彈藥・防彈板・補給", "SECURITY_01",
    "長官您好！槍械與瞄具請至西北「軍械兵營翼樓」找戰術槍匠官選購或回收：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_qa.face || "west")
  );
}

function _sb_ensureGunsmithNpc(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld) return;
  let _gsLv = Math.max(0, _sb_p.getInt("sb_gunsmith_lv"));
  if (_gsLv === 0 && _sb_p.getBoolean("sb_gunsmith_unlocked")) _gsLv = 1;
  if (_gsLv <= 0) return;
  let _ga = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_gunsmith", -15, 0, -12)
    : { x: _sb_p.getInt("sb_core_x") - 15, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") - 12, face: "south" };
  let _sb_buttons = [
    { label: "Lv" + _gsLv + " 制式＆進階槍械庫", cat: "gs_guns" },
    { label: "紅點・倍鏡・戰術配件", cat: "gs_sights" },
    { label: "高價回收多餘槍械換幣", cat: "gs_sell" }
  ];
  let _sb_gear = {
    head: _gsLv >= 3 ? "minecraft:diamond_helmet" : "minecraft:iron_helmet",
    chest: _gsLv >= 2 ? "minecraft:diamond_chestplate" : "minecraft:iron_chestplate",
    main: "minecraft:anvil"
  };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _ga.x, _ga.y, _ga.z,
    "sb_gunsmith", "§e§l[戰術槍匠官 Lv" + _gsLv + "] 槍械・瞄具・回收", "PROFESSOR_01",
    "專售各階級槍械與戰術瞄具，並高價回收多餘槍械（右鍵直接開啟）：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_ga.face || "south")
  );
}

function _sb_ensureEngineer(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_engineer_unlocked")) return;
  let _ea = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_engineer", 18, 0, 12)
    : { x: _sb_p.getInt("sb_core_x") + 18, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") + 12, face: "west" };
  let _sb_buttons = [
    { label: "深層礦機・雷射臂・Pipez (9項)", cat: "eng_mining" },
    { label: "防爆門・監控・MFFS力場", cat: "eng_fort" },
    { label: "置換工具＆建材 (6項)", cat: "eng_build" }
  ];
  let _sb_gear = { main: "superbwarfare:tactical_terminal" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _ea.x, _ea.y, _ea.z,
    "sb_engineer", "§a§l[基地工程師] 礦機＆工事", "PROFESSOR_01",
    "礦機必須搭配終界雷射臂與目標設計器供電！請選擇分類：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_ea.face || "west")
  );
}

function _sb_ensureVehicleDealer(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_vehicle_unlocked")) return;
  let _va = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_vehicle_dealer", 18, 0, 20)
    : { x: _sb_p.getInt("sb_core_x") + 18, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") + 20, face: "east" };
  let _sb_buttons = [
    { label: "裝甲戰車・坦克・防空車", cat: "veh_ground" },
    { label: "武裝直升機・戰機・無人機", cat: "veh_air" },
    { label: "充電站・重砲・AP/飛彈軍械", cat: "veh_heavy" }
  ];
  let _sb_gear = { main: "superbwarfare:crowbar" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _va.x, _va.y, _va.z,
    "sb_vehicle_dealer", "§6§l[軍武載具官] 裝甲・戰機・重砲庫", "JAYJASONBO",
    "13×13 停機坪＆機庫重裝大門已淨空！集裝箱置於平地後拿「撬棍」右鍵部署（潛行右鍵回收）：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_va.face || "east")
  );
}

function _sb_ensureTechTrader(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_tech_trader_unlocked")) return;
  let _ta = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_tech_trader", 16, 0, -15)
    : { x: _sb_p.getInt("sb_core_x") + 16, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") - 15, face: "south" };
  let _sb_buttons = [
    { label: "戰略礦產收購＆輔助礦物 (防跳關)", cat: "tech_ores" },
    { label: "幣＋礦代工：合金＆星際電路", cat: "tech_parts" },
    { label: "幣＋礦代工：AE2 ＆ Flux電力", cat: "tech_ae2" }
  ];
  let _sb_gear = { main: "ae2:item_storage_cell_64k" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _ta.x, _ta.y, _ta.z,
    "sb_tech_trader", "§d§l[科技物資商] 收購礦產＆合金代工", "PROFESSOR_01",
    "嚴守三軌戰略：我不直賣核心礦產與突變核心！多餘礦石可在此換幣，或以「信用幣＋戰略礦」委託代工：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_ta.face || "south")
  );
}

function _sb_ensureHeavyArms(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_heavy_arms_unlocked")) return;
  let _ha = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_heavy_arms", -20, 0, -15)
    : { x: _sb_p.getInt("sb_core_x") - 20, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") - 15, face: "east" };
  let _sb_buttons = [
    { label: "RPG・重機槍・C4 爆破", cat: "ha_weapons" },
    { label: "軍規大批發彈藥＆火箭彈 (8項)", cat: "ha_ammo" },
    { label: "哨戒砲塔・防空・戰略彈頭", cat: "ha_turrets" }
  ];
  let _sb_gear = {
    head: "minecraft:diamond_helmet",
    chest: "minecraft:diamond_chestplate"
  };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _ha.x, _ha.y, _ha.z,
    "sb_heavy_arms", "§c§l[重裝軍火官] RPG・配件・高階砲塔", "SECURITY_01",
    "軍械翼樓重火力整補區已就緒！西牆配有配件台與彈藥台，需要哪種軍火？",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_ha.face || "east")
  );
}

function _sb_ensureMedicTrader(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld || !_sb_p.getBoolean("sb_medic_unlocked")) return;
  let _ma = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_medic_trader", -19, 0, 16)
    : { x: _sb_p.getInt("sb_core_x") - 19, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") + 16, face: "east" };
  let _sb_buttons = [
    { label: "戰術強化藥水＆醫療包 (8項)", cat: "med_potions" },
    { label: "不死圖騰・金蘋果・精巧背包", cat: "med_gear" }
  ];
  let _sb_gear = { main: "minecraft:totem_of_undying" };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _ma.x, _ma.y, _ma.z,
    "sb_medic_trader", "§a§l[戰地醫護官] 藥水・圖騰・補給", "ARI",
    "夜戰前記得備妥力量藥水與不死圖騰！請選擇醫療補給分類：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_ma.face || "east")
  );
}

function _sb_ensureArmorer(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  let _sb_alv = _sb_p.getInt("sb_armorer_lv");
  if (!_sb_overworld || _sb_alv < 1) return;
  let _aa = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_armorer", -19, 0, -12)
    : { x: _sb_p.getInt("sb_core_x") - 19, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") - 12, face: "east" };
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
    _sb_srv, _sb_overworld, _aa.x, _aa.y, _aa.z,
    "sb_armorer", _sb_aName, "KNIGHT_02",
    "目前防具工坊階級：Lv" + _sb_alv + "。請挑選裝甲或飛行背包分類：",
    _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_aa.face || "east")
  );
}

function _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, _sb_forceRefresh) {
  if (!_sb_overworld) return;
  let _ca = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "npc_core_terminal", -4, 0, 4)
    : { x: _sb_p.getInt("sb_core_x") - 4, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") + 4, face: "east" };
  let _sb_coreLv = Math.max(1, _sb_p.getInt("sb_core_lv"));
  let _sb_wallLv = Math.max(1, _sb_p.getInt("sb_wall_lv"));
  let _sb_gateLv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _sb_armyLvT = _sb_getTroopLevel(_sb_p);
  let _sb_aeStr = _sb_p.getBoolean("sb_ae2_unlocked") ? "已建造" : "未解鎖";
  let _sb_stInfo = _sb_computeBaseStage(_sb_p);
  let _sb_greeting =
    "戰役階段 S" + _sb_stInfo.stage + "/10「" + _sb_stInfo.name + "」" +
    "\n核心 Lv" + _sb_coreLv +
    " | 基地 Lv" + _sb_wallLv +
    " | 軍備 Lv" + _sb_armyLvT +
    " | 城門 Lv" + _sb_gateLv +
    " | B1 AE2=" + _sb_aeStr +
    "\n下階目標：" + _sb_stInfo.next + "（購買升級物進背包即自動生效）：";
  let _sb_buttons = [];
  let _sb_gear = {
    head: "minecraft:netherite_helmet",
    chest: "minecraft:netherite_chestplate",
    main: "minecraft:nether_star"
  };
  _sb_spawnOfficerNPC(
    _sb_srv, _sb_overworld, _ca.x, _ca.y, _ca.z,
    "sb_core_terminal", "§b§l[堡壘司令官] 升級・城門・衛隊終端", "KNIGHT_01",
    _sb_greeting, _sb_buttons, _sb_gear, Boolean(_sb_forceRefresh), String(_ca.face || "east")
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

var _sb_supplyCrates = [];

function _sb_detectPlayerNeededAmmo(_sb_srv, _sb_pl) {
  let _res = { taczNeeds: [], otherNeeds: [], hasAnyWeapon: false };
  if (!_sb_srv || !_sb_pl || !_sb_pl.inventory) return _res;
  try {
    let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _TimelessAPI = null;
    try { _TimelessAPI = _sb_cls("com.tacz.guns.api.TimelessAPI"); } catch (_eTa) {}
    let _AmmoBoxItem = null;
    try { _AmmoBoxItem = _sb_cls("com.tacz.guns.api.item.IAmmoBox"); } catch (_eAb) {}

    let _taczWanted = {};
    let _taczHave = {};
    let _otherWanted = {};
    let _otherHave = {};

    let _collectStack = function (_st) {
      if (!_st || _st.isEmpty()) return;
      let _id = String(_st.id || "");
      let _cnt = Math.max(1, Number(_st.count || 1));
      if (_id === "tacz:modern_kinetic_gun") {
        _res.hasAnyWeapon = true;
        try {
          let _cd = _st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
          let _tag = _cd ? _cd.copyTag() : null;
          let _gunId = (_tag && _tag.contains("GunId")) ? String(_tag.getString("GunId")) : "";
          if (_gunId && _TimelessAPI) {
            let _opt = _TimelessAPI.getCommonGunIndex(_RL.parse(_gunId));
            if (_opt && _opt.isPresent()) {
              let _gd = _opt.get().getGunData();
              let _aid = _gd ? String(_gd.getAmmoId()) : "";
              let _mag = _gd ? Math.max(8, Math.min(64, Number(_gd.getAmmoAmount() || 16))) : 24;
              if (_aid) {
                let _target = Math.max(32, Math.min(192, _mag * 4));
                _taczWanted[_aid] = (_taczWanted[_aid] || 0) + _target;
              }
            }
          }
        } catch (_eGun) {}
      } else if (_id === "tacz:ammo") {
        try {
          let _cdA = _st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
          let _tagA = _cdA ? _cdA.copyTag() : null;
          let _aidA = (_tagA && _tagA.contains("AmmoId")) ? String(_tagA.getString("AmmoId")) : "";
          if (_aidA) _taczHave[_aidA] = (_taczHave[_aidA] || 0) + _cnt;
        } catch (_eAm) {}
      } else if (_id === "tacz:ammo_box" && _AmmoBoxItem) {
        try {
          let _itm = _st.getItem();
          if (_AmmoBoxItem.isInstance(_itm)) {
            let _boxAid = String(_itm.getAmmoId(_st) || "");
            let _boxCnt = Number(_itm.getAmmoCount(_st) || 0);
            if (_boxAid && _boxCnt > 0) _taczHave[_boxAid] = (_taczHave[_boxAid] || 0) + _boxCnt;
          }
        } catch (_eBox) {}
      } else if (_id === "minecraft:bow" || _id === "minecraft:crossbow") {
        _res.hasAnyWeapon = true;
        _otherWanted["minecraft:arrow"] = Math.max(_otherWanted["minecraft:arrow"] || 0, 48);
      } else if (_id === "minecraft:arrow" || _id === "minecraft:tipped_arrow" || _id === "minecraft:spectral_arrow") {
        _otherHave["minecraft:arrow"] = (_otherHave["minecraft:arrow"] || 0) + _cnt;
      } else if (_id.indexOf("superbwarfare:") === 0) {
        if (_id.indexOf("_ammo") !== -1 || _id.indexOf("_shell") !== -1 || _id === "superbwarfare:rpg_rocket_standard" || _id === "superbwarfare:javelin_missile") {
          _otherHave[_id] = (_otherHave[_id] || 0) + _cnt;
        } else if (
          _id !== "superbwarfare:medical_kit" && _id !== "superbwarfare:armor_plate" &&
          _id !== "superbwarfare:sandbag" && _id !== "superbwarfare:knife" &&
          _id !== "superbwarfare:tactical_terminal" && _id !== "superbwarfare:large_battery_pack" &&
          _id.indexOf("helmet") === -1 && _id.indexOf("chest") === -1
        ) {
          let _clsName = "";
          try { _clsName = String(_st.getItem().getClass().getSimpleName() || ""); } catch (_eCln) {}
          if (_clsName.indexOf("Gun") !== -1 || _id.indexOf("rifle") !== -1 || _id.indexOf("ak_") !== -1 || _id.indexOf("m4") !== -1 || _id.indexOf("glock") !== -1 || _id.indexOf("sniper") !== -1 || _id.indexOf("shotgun") !== -1 || _id.indexOf("rpg") !== -1 || _id.indexOf("minigun") !== -1) {
            _res.hasAnyWeapon = true;
            let _sbAmmo = "superbwarfare:rifle_ammo";
            let _sbAmt = 48;
            if (_id.indexOf("rpg") !== -1 || _id.indexOf("javelin") !== -1 || _id.indexOf("bazooka") !== -1) {
              _sbAmmo = (_id.indexOf("javelin") !== -1) ? "superbwarfare:javelin_missile" : "superbwarfare:rpg_rocket_standard"; _sbAmt = 6;
            } else if (_id.indexOf("sniper") !== -1 || _id.indexOf("awm") !== -1 || _id.indexOf("m98") !== -1 || _id.indexOf("svd") !== -1) {
              _sbAmmo = "superbwarfare:sniper_ammo"; _sbAmt = 24;
            } else if (_id.indexOf("shotgun") !== -1 || _id.indexOf("m870") !== -1 || _id.indexOf("aa12") !== -1) {
              _sbAmmo = "superbwarfare:shotgun_ammo"; _sbAmt = 24;
            } else if (_id.indexOf("pistol") !== -1 || _id.indexOf("glock") !== -1 || _id.indexOf("deagle") !== -1 || _id.indexOf("taser") !== -1) {
              _sbAmmo = "superbwarfare:handgun_ammo"; _sbAmt = 48;
            } else if (_id.indexOf("minigun") !== -1 || _id.indexOf("m2") !== -1 || _id.indexOf("rpk") !== -1 || _id.indexOf("m60") !== -1) {
              _sbAmmo = "superbwarfare:heavy_ammo"; _sbAmt = 64;
            }
            _otherWanted[_sbAmmo] = (_otherWanted[_sbAmmo] || 0) + _sbAmt;
          }
        }
      }
    };

    let _inv = _sb_pl.inventory;
    let _sz = Number(_inv.getContainerSize());
    for (let _si = 0; _si < _sz; _si++) {
      _collectStack(_inv.getItem(_si));
    }
    try { _collectStack(_sb_pl.offHandItem); } catch (_eOh) {}

    let _tKeys = Object.keys(_taczWanted);
    for (let _ti = 0; _ti < _tKeys.length; _ti++) {
      let _aidK = _tKeys[_ti];
      let _wCnt = _taczWanted[_aidK];
      let _hCnt = _taczHave[_aidK] || 0;
      let _ratio = _hCnt / Math.max(1, _wCnt);
      let _needAmt = (_hCnt < 16) ? Math.min(256, Math.max(48, _wCnt)) : Math.min(192, Math.max(32, Math.round(_wCnt * 0.75)));
      _res.taczNeeds.push({ ammoId: _aidK, count: _needAmt, have: _hCnt, ratio: _ratio });
    }
    _res.taczNeeds.sort((a, b) => a.ratio - b.ratio);

    let _oKeys = Object.keys(_otherWanted);
    for (let _oi = 0; _oi < _oKeys.length; _oi++) {
      let _oidK = _oKeys[_oi];
      let _ohCnt = _otherHave[_oidK] || 0;
      let _owCnt = _otherWanted[_oidK];
      _res.otherNeeds.push({ expr: _oidK, count: _owCnt, have: _ohCnt, ratio: _ohCnt / Math.max(1, _owCnt) });
    }
    _res.otherNeeds.sort((a, b) => a.ratio - b.ratio);
  } catch (_eDet) {}
  return _res;
}

function _sb_placeAirDropSmallContainer(_sb_srv, _sb_lvl, _sb_sx, _sb_sy, _sb_sz, _lootTableId, _customItems, _kind, _expireTick, _virtualAmmoOpt) {
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  _sb_lvl.getBlock(_sb_sx, _sb_sy, _sb_sz).set("superbwarfare:small_container", { facing: "north", opened: "false" });
  if (_lootTableId) {
    try {
      let _beSc = _sb_lvl.getBlockEntity(new _Pos(_sb_sx, _sb_sy, _sb_sz));
      let _Registries = _sb_cls("net.minecraft.core.registries.Registries");
      let _ResKey = _sb_cls("net.minecraft.resources.ResourceKey");
      let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
      let _ltKey = _ResKey.create(_Registries.LOOT_TABLE, _RL.parse(_lootTableId));
      if (_beSc && typeof _beSc.setLootTable === "function") {
        _beSc.setLootTable(_ltKey, Math.floor(Math.random() * 1000000));
        if (typeof _beSc.setChanged === "function") _beSc.setChanged();
      }
    } catch (_eLt) {
      _sb_srv.runCommandSilent('data merge block ' + _sb_sx + ' ' + _sb_sy + ' ' + _sb_sz + ' {LootTable:"' + _lootTableId + '"}');
    }
  }
  let _vAmmo = Array.isArray(_virtualAmmoOpt) ? _virtualAmmoOpt : [];
  if ((_customItems && _customItems.length > 0) || _vAmmo.length > 0) {
    _sb_supplyCrates.push({
      x: _sb_sx, y: _sb_sy, z: _sb_sz,
      expireTick: _expireTick,
      kind: _kind,
      crateKind: "small_container",
      customItems: _customItems || [],
      virtualAmmo: _vAmmo,
      opening: false
    });
  }
}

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
  let _sb_costCopperMap = { airstrike: 20, supply: 10, reinforce: 20 };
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
    let _costCopper = _sb_costCopperMap[_sb_cdBase];
    let _charged = false;
    let _haveFmt = "0 銅";
    try {
      let _BridgeSup = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _VESup = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      _charged = Boolean(_BridgeSup.chargePlayerCopper(_sb_pl, _costCopper));
      if (!_charged) {
        let _curCopper = Number(_BridgeSup.queryPlayerCopper(_sb_pl));
        _haveFmt = String(_VESup.formatCoins(_curCopper));
      } else {
        _sb_updateBaseVaultDisplay(_sb_srv, _sb_overworld, _sb_p, true);
      }
    } catch (_eSupChg) {}
    if (!_charged) {
      let _ironNeed = Math.floor(_costCopper / 10);
      _sb_pl.tell("§c[信用幣不足] §f呼叫此支援需要 §b" + _ironNeed + " 枚鐵幣（" + _costCopper + " 銅）§f，目前餘額：" + _haveFmt + "。擊殺敵軍或採礦可獲得信用幣！");
      return false;
    }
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
    let _sb_coreLvNow = Math.max(1, _sb_p.getInt("sb_core_lv"));
    let _sb_wallLvNow = Math.max(1, _sb_p.getInt("sb_wall_lv"));
    let _sb_supDist = Math.hypot(Number(_sb_pl.x) - _sb_p.getInt("sb_core_x"), Number(_sb_pl.z) - _sb_p.getInt("sb_core_z"));
    let _sb_customItems = [];
    let _sb_addCustom = function (_expr, _cnt) {
      let _c = Math.max(1, Math.floor(Number(_cnt || 1)));
      if (_expr && _c > 0) _sb_customItems.push({ expr: String(_expr), count: _c });
    };

    if (_sb_supKind === "medical") {
      _sb_addCustom("superbwarfare:medical_kit", 4);
      _sb_addCustom("superbwarfare:armor_plate", 6);
      _sb_addCustom("minecraft:golden_apple", 4);
      _sb_addCustom("minecraft:golden_carrot", 16);
      _sb_addCustom("minecraft:cooked_beef", 12);
      _sb_addCustom('minecraft:potion[minecraft:potion_contents={potion:"minecraft:strong_healing"}]', 2);
      _sb_addCustom('minecraft:potion[minecraft:potion_contents={potion:"minecraft:long_regeneration"}]', 2);
      if (_sb_coreLvNow >= 2) {
        _sb_addCustom("minecraft:milk_bucket", 1);
        _sb_addCustom("superbwarfare:armor_plate", 4);
        _sb_addCustom('minecraft:potion[minecraft:potion_contents={potion:"minecraft:long_fire_resistance"}]', 2);
      }
    } else if (_sb_supKind === "materials") {
      _sb_addCustom("minecraft:iron_ingot", 24);
      _sb_addCustom("minecraft:copper_ingot", 24);
      _sb_addCustom("minecraft:redstone", 24);
      _sb_addCustom("minecraft:coal", 24);
      _sb_addCustom("minecraft:deepslate_bricks", 64);
      _sb_addCustom("superbwarfare:sandbag", 32);
      _sb_addCustom("minecraft:torch", 32);
      if (_sb_coreLvNow >= 2 || _sb_wallLvNow >= 3) _sb_addCustom("oritech:nickel_ingot", 6);
      if (_sb_wallLvNow >= 4) _sb_addCustom("oritech:platinum_ingot", 4);
    } else if (_sb_supKind === "ordnance") {
      _sb_addCustom("superbwarfare:medium_shell_he", 8);
      _sb_addCustom('tacz:ammo[minecraft:custom_data={AmmoId:"tacz:rpg_rocket"}]', 6);
      _sb_addCustom("superbwarfare:mortar_shell", 8);
      _sb_addCustom("ballistix:landmine", 6);
      _sb_addCustom("ballistix:grenadeincendiary", 4);
      _sb_addCustom("superbwarfare:large_battery_pack", 2);
      _sb_addCustom("superbwarfare:heavy_ammo", 32);
      if (_sb_coreLvNow >= 2 || _sb_wallLvNow >= 3) {
        _sb_addCustom("superbwarfare:large_shell_ap", 6);
        _sb_addCustom("superbwarfare:medium_aerial_bomb", 2);
      }
    }

    let _ammoSummary = [];
    let _taczLoadList = [];
    if (_sb_supKind === "ammo") {
      let _needed = _sb_detectPlayerNeededAmmo(_sb_srv, _sb_pl);
      _taczLoadList = _needed.taczNeeds.slice();
      if (_taczLoadList.length === 0 && !_needed.hasAnyWeapon) {
        _taczLoadList = [
          { ammoId: "tacz:9mm", count: 48 },
          { ammoId: "tacz:556x45", count: (_sb_coreLvNow >= 2) ? 80 : 48 },
          { ammoId: "tacz:762x39", count: (_sb_coreLvNow >= 2) ? 64 : 32 },
          { ammoId: "tacz:12g", count: 24 },
          { ammoId: "tacz:308", count: 16 }
        ];
      } else if (_sb_coreLvNow >= 2 && _taczLoadList.length > 0) {
        _taczLoadList[0].count = Math.min(256, _taczLoadList[0].count + 48);
      }
      if (_sb_supDist >= 300 && _taczLoadList.length > 0) {
        _taczLoadList[0].count = Math.min(320, _taczLoadList[0].count + 48);
      }
      if (_sb_supDist >= 600 && _taczLoadList.length > 0) {
        _taczLoadList[Math.min(1, _taczLoadList.length - 1)].count = Math.min(320, _taczLoadList[Math.min(1, _taczLoadList.length - 1)].count + 48);
      }
      for (let _ti = 0; _ti < _taczLoadList.length; _ti++) {
        _ammoSummary.push(_taczLoadList[_ti].ammoId.replace("tacz:", "") + "×" + _taczLoadList[_ti].count);
      }
      for (let _oi = 0; _oi < _needed.otherNeeds.length; _oi++) {
        let _oN = _needed.otherNeeds[_oi];
        _sb_addCustom(_oN.expr, _oN.count);
        _ammoSummary.push(_oN.expr.replace("superbwarfare:", "").replace("minecraft:", "") + "×" + _oN.count);
      }
      _sb_addCustom("ballistix:grenadeshrapnel", 4);
      _sb_addCustom("minecraft:cooked_beef", 8);
    }

    if (_sb_supDist >= 300) {
      if (_sb_supKind !== "ammo") _taczLoadList.push({ ammoId: "tacz:762x39", count: 32 });
      _sb_addCustom("superbwarfare:medium_shell_he", 6);
      _sb_addCustom("superbwarfare:armor_plate", 2);
      _sb_addCustom("lightmanscurrency:coin_iron", 2);
    }
    if (_sb_supDist >= 600) {
      if (_sb_supKind !== "ammo") {
        _taczLoadList.push({ ammoId: "tacz:50bmg", count: 16 });
        _taczLoadList.push({ ammoId: "tacz:rpg_rocket", count: 4 });
      }
      _sb_addCustom("superbwarfare:large_shell_ap", 6);
      _sb_addCustom("superbwarfare:medium_aerial_bomb", 2);
      _sb_addCustom("minecraft:totem_of_undying", 1);
      _sb_addCustom("lightmanscurrency:coin_gold", 1);
    }

    _sb_placeAirDropSmallContainer(_sb_srv, _sb_overworld, _sb_sx, _sb_sy, _sb_sz, null, _sb_customItems, _sb_supKind, _sb_tick + 3600, _taczLoadList);

    // Visual-only flare column (NEVER spawn lightning_bolt over airdrop crates)
    _sb_spawnAirdropFlareFx(_sb_srv, _sb_sx, _sb_sy, _sb_sz);

    let _ammoMsg = (_ammoSummary.length > 0) ? ("｜客製彈藥：§a" + _ammoSummary.join(", ") + "§f") : "";
    let _howOpen = "請直接§a空手右鍵§f軍規空投貨櫃開啟領取（彈藥／手榴彈／補給全數入庫，無需撬棍）！";
    _sb_srv.tell("§b§l[緊急空投抵達] §f" + _sb_pname + " 呼叫的「§e" + _sb_km.zh + "§f」已降落於 §e(" + _sb_sx + ", " + _sb_sy + ", " + _sb_sz + ")§f" + _ammoMsg + "（" + _howOpen + "）");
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
          let _sb_attrCls = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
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
  let _wasRunning = _sb_p.getBoolean("sb_started") && !_sb_p.getBoolean("sb_paused");
  _sb_p.putBoolean("sb_started", true);
  _sb_applyPrepResume(_sb_srv, _sb_p);
  if (_wasRunning) {
    _sb_srv.tell("§a[星殞堡壘] §f防衛協議已在運行中。");
    return;
  }
  _sb_srv.runCommandSilent("title @a times 10 45 15");
  _sb_srv.runCommandSilent('title @a title {"text":"星殞堡壘 — 防衛戰開始！","color":"gold","bold":true}');
  _sb_srv.runCommandSilent('title @a subtitle {"text":"已切換生存模式！先探索基地外緣 (±68, ±68) 與 R1 露天礦點！","color":"white"}');
  _sb_srv.tell("§a[星殞堡壘] §f防衛協議啟動！時間已解除凍結並切換為§a生存模式§f（難度：" + ((typeof _sb_diffZh === "function") ? _sb_diffZh(_sb_p.getString("sb_difficulty")) : _sb_p.getString("sb_difficulty")) + "）。");
  _sb_srv.tell("§e[採礦與卡關提示] §f基地四角 (±68,±68) 與 R1(94-112m) 產 §f鐵/銅/煤/紅石/金§f；§eR2(204m+)§f 採鎳、§dR3(462m+)§f 採鉑！Lv3/4/5 擴建需 T2/T3/T4 突變核心！");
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
  _sb_srv.tell("§e[星殞核心] §f基地已" + (_sb_next ? "暫停（時間凍結、敵怪清除，不限活動半徑與自由建造）" : "恢復生存運行") + "。");
}

function _sb_cmdDiff(_sb_srv, _sb_p, _sb_target, _sb_diffInput) {
  let _sb_diff = String(_sb_diffInput || "").trim().toLowerCase();
  if (_sb_diff === "relaxed" || _sb_diff === "standard" || _sb_diff === "nightmare" || _sb_diff === "apocalypse") {
    _sb_p.putString("sb_difficulty", _sb_diff);
    let _sb_cfg = _sb_getDiffConfig(_sb_diff);
    let _wfCfg = _sb_getWarfrontConfig(_sb_diff);
    try {
      let _StoreD = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
      if (_StoreD) {
        _StoreD.setDifficulty(_sb_diff);
        if (_sb_srv && _sb_srv.overworld()) {
          _StoreD.broadcastSandTableState(_sb_srv.overworld());
        }
      }
    } catch (_eStoreD) {}
    _sb_srv.tell("§b[星殞核心] §f難度已切換為：" + ((typeof _sb_diffZh === "function") ? _sb_diffZh(_sb_diff) : _sb_diff) + "（核心突破傷害=" + _sb_cfg.breachDmg + " | 主宰HP=" + _sb_cfg.bossHp + " | 敵堡距離=" + Math.round(_wfCfg.citadelDist * 1.414) + "m）");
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
  let _stInfo = _sb_computeBaseStage(_sb_p);
  return "§b[戰報跑馬燈] §eDay " + _sb_day + " (" + _phase + ") §7| §d階段 " + _stInfo.stage + "/10 §7| §a核心 " + _sb_p.getInt("sb_core_hp") + "/" + _sb_p.getInt("sb_core_max_hp") +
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
  let _sb_baseSt = _sb_computeBaseStage(_sb_p);
  let _sb_pSpec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _sb_dirArr = _sb_getNightAttackDirs(_sb_p, _sb_day, null, false);
  let _sb_dirTxt = _sb_dirArr.map(function(d) { return _sb_dirZh(d); }).join("、");
  let _sb_pLabel = (_sb_pSpec.lv <= 0) ? "Lv0 (尚未建置)" : ("Lv" + _sb_pSpec.lv + "(" + _sb_pSpec.kw + "kW, HP=" + _sb_p.getInt("sb_power_hp") + "%)");
  _sb_replyTarget(_sb_target,
    "§b[星殞核心] §fDay=" + _sb_day + " (" + _sb_st.name + ", 怪上限=" + _sb_st.mobCap + " [" + _sb_st.playerCount + "人 " + _sb_st.quotaMult + "×])" +
    " | 階段=" + _sb_baseSt.stage + "/10(" + _sb_baseSt.name + ")" +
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

function _sb_cmdKit(_sb_srv, _sb_pl, _sb_target) {
  if (!_sb_pl) {
    _sb_replyTarget(_sb_target, "§c此指令需由玩家在遊戲內執行。");
    return;
  }
  _sb_giveStarterKit(_sb_srv, _sb_pl, true);
  _sb_pl.tell("§a[整備補給] §f已發放 §e滿彈 Glock 17 + 99發9mm§f、§b全套鐵裝+盾牌+鐵製三寶+16牛排§f、§a藍圖建築工具+全息平板+50萬電力複製器§f、任務書與 64 石磚！");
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

PlayerEvents.loggedIn(_sb_ev => {
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_pl = _sb_ev.player;
    let _sb_pd = _sb_pl.persistentData;
    let _sb_p = _sb_srv.persistentData;
    _sb_ensureDefaults(_sb_p);
    let _sb_ow = _sb_srv.overworld();
    if (_sb_ow) {
      _sb_updateEmptyServerPause(_sb_srv, _sb_ow, _sb_p);
    }

    let _sb_isFirstLogin = !_sb_pd.getBoolean("sb_starter_given");
    if (_sb_isFirstLogin) {
      _sb_pd.putBoolean("sb_starter_given", true);
      _sb_giveStarterKit(_sb_srv, _sb_pl, false);
    } else {
      _sb_upgradePlayerCommunicators(_sb_pl);
    }
    let _sb_loginName = String(_sb_pl.scoreboardName);
    _sb_srv.runCommandSilent("clear " + _sb_loginName + " celestech:holotablet");
    _sb_srv.scheduleInTicks(10, () => {
      try {
        if (_sb_srv.playerList.getPlayerByName(_sb_loginName)) {
          _sb_srv.runCommandSilent("clear " + _sb_loginName + " celestech:holotablet");
        }
      } catch (_eClrHt1) {}
    });
    _sb_srv.scheduleInTicks(40, () => {
      try {
        if (_sb_srv.playerList.getPlayerByName(_sb_loginName)) {
          _sb_srv.runCommandSilent("clear " + _sb_loginName + " celestech:holotablet");
        }
      } catch (_eClrHt2) {}
    });

    let _sb_pausedNow = _sb_p.getBoolean("sb_paused");
    if (_sb_pausedNow) {
      try {
        let _PRSLog = _sb_getPlayerReviveServer();
        if (_PRSLog && _PRSLog.isBleeding(_sb_pl)) {
          _PRSLog.revive(_sb_pl);
          if (Number(_sb_pl.getHealth()) < 10.0) _sb_pl.setHealth(10.0);
        }
      } catch (_ePrLog) {}
    }
    _sb_syncPlayerPrepMode(_sb_srv, _sb_pl, _sb_pausedNow);
    _sb_ensureAllPlayersAllied(_sb_srv);
    _sb_clearGuardAggroOnPlayers(_sb_srv, _sb_pl.level, _sb_pl);

    let _curRelocLogin = _sb_p.getInt("sb_relocate_count");
    if (!_sb_pd.contains("sb_last_relocate_count")) {
      _sb_pd.putInt("sb_last_relocate_count", _curRelocLogin);
    }

    if (_sb_ow && _sb_p.getBoolean("sb_core_built") && !_sb_pl.isSpectator()) {
      let _cx = _sb_p.getInt("sb_core_x");
      let _cy = _sb_p.getInt("sb_core_y");
      let _cz = _sb_p.getInt("sb_core_z");
      let _curReloc = _curRelocLogin;
      let _plReloc = _sb_pd.getInt("sb_last_relocate_count");
      let _relocMismatch = (_plReloc !== _curReloc);
      let _offDim = (String(_sb_pl.level.dimension) !== "minecraft:overworld");
      if (_sb_isFirstLogin || _offDim || _relocMismatch) {
        try { _sb_pl.stopRiding(); } catch (_eSrL) {}
        _sb_pl.teleportTo("minecraft:overworld", _cx + 0.5, _cy + 1.0, _cz + 3.0, 0.0, 0.0);
        if (_relocMismatch) {
          try {
            let _BP = _sb_cls("net.minecraft.core.BlockPos");
            if (typeof _sb_pl.setRespawnPosition === "function") {
              _sb_pl.setRespawnPosition(_sb_ow.dimension(), new _BP(_cx, _cy, _cz), 0.0, true, false);
            }
          } catch (_eRspL) {}
          _sb_pl.tell("§b[戰區熱搬遷同步] §f偵測到戰區已遷移至新主堡 (" + _cx + ", " + _cy + ", " + _cz + ")，已自動更新重生點並將您傳送至安全核心！");
        }
      }
      _sb_pd.putInt("sb_last_relocate_count", _curReloc);
    }

    try {
      let _StorePl = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
      if (_StorePl) {
        _StorePl.syncSandTableToPlayer(_sb_pl);
        _StorePl.syncContourToPlayer(_sb_pl);
      }
    } catch (_eStPl) {}
    if (_sb_p.getBoolean("sb_legacy_migration_required")) {
      _sb_pl.tell("§c§l[舊存檔升級提醒] §f偵測到舊版戰線存檔（缺少 schema v5 `warfront_3d.json`），戰線推進已安全暫停！請執行 §e/bastion campaign reset §f或通過指揮官沙盤重建 3D 戰場！");
    }

    try { _sb_updateCoreBossbar(_sb_srv, _sb_p); } catch (_eCbL) {}
    if (_sb_ow) {
      try { _sb_updateRightHud(_sb_srv, _sb_ow, _sb_p); } catch (_eHudL) {}
    }
    try {
      let _VEL = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      _VEL.sendHudSync(_sb_pl);
    } catch (_eVeL) {}
    try {
      let _VAL = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
      _VAL.syncPlayer(_sb_pl);
    } catch (_eVaL) {}
    if (_sb_ow) {
      _sb_pushTelemetryToPlayer(_sb_srv, _sb_ow, _sb_p, _sb_pl);
    }
    _sb_syncArchSound(_sb_p, _sb_pl);

    // Delay welcome card 40 ticks so it prints AFTER TaCZ client login notices
    _sb_srv.scheduleInTicks(40, () => {
      try {
        let _sb_curPaused = _sb_srv.persistentData.getBoolean("sb_paused");
        let _sb_overworld = _sb_srv.overworld();
        let _sb_day = _sb_overworld ? (Math.floor(Number(_sb_overworld.dayTime()) / 24000) + 1) : 1;
        let _sb_modeText = _sb_curPaused ? "§e備戰暫停中（時間凍結，不限半徑自由佈防）" : ("§aDay " + _sb_day + " 生存防衛戰進行中");
        _sb_pl.tell("§b§l========== 歡迎來到《星殞堡壘 Starfall Bastion 2.0》 ==========");
        _sb_pl.tell("§f目前狀態：" + _sb_modeText + " §7| 核心座標：(" + _sb_p.getInt("sb_core_x") + ", " + _sb_p.getInt("sb_core_z") + ")");
        if (_sb_isFirstLogin) {
          _sb_pl.tell("§a[開局前 60 秒・登陸必做]");
          _sb_pl.tell("§f  1. §e自由備戰暫停：§f目前時間凍結且不限活動半徑與建造模式，先安心看任務與組隊（按 §bE§f 左上角或點下方按鈕邀請隊友）。");
          _sb_pl.tell("§f  2. §e通信＆工程雙輪盤：§f持「§b[戰術通信機]§f」按 §eR／右鍵§f開戰術輪盤（任務・空投・空襲・商店・小地圖傳送）；持「§6[修復鐵槌]§f」§e右鍵／R§f開工程輪盤＆建造，按 §eShift+右鍵§f搶修（城牆・機槍・受損自建方塊），§e左鍵§f可速拆沙包／鐵絲網！");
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
        try {
          let _mVer = _sb_getBuildMeta().version;
          _sb_pl.tell("§b[星殞版本] §f伺服器當前版本：§ev" + _mVer + "§f（請確認客戶端同步為 §ev" + _mVer + "§f｜輸入 §7/bastion update check§f 檢查更新）");
        } catch (_eVerLog) {}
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

    let _pd = _sb_pl.persistentData;
    let _p = _sb_srv.persistentData;
    let _ow = _sb_srv.overworld();
    if (_ow && _p && _p.getBoolean("sb_core_built") && (_pd.getBoolean("sb_pending_core_respawn") || _pd.getBoolean("sb_pending_medical_settle"))) {
      _pd.putBoolean("sb_pending_core_respawn", false);
      let _cx = _p.getInt("sb_core_x");
      let _cy = _p.getInt("sb_core_y");
      let _cz = _p.getInt("sb_core_z");
      try { _sb_pl.stopRiding(); } catch (_eSrR) {}
      _sb_pl.teleportTo("minecraft:overworld", _cx + 0.5, _cy + 1.0, _cz + 3.0, 0.0, 0.0);
      _sb_pl.setHealth(Math.max(1.0, Number(_sb_pl.getMaxHealth())));
      try { _sb_pl.getFoodData().setFoodLevel(20); } catch (_eFdR) {}
      _sb_syncPlayerPrepMode(_sb_srv, _sb_pl, _p.getBoolean("sb_paused"));
    }
    if (_pd.getBoolean("sb_pending_medical_settle")) {
      _pd.putBoolean("sb_pending_medical_settle", false);
      try {
        let _BridgeR = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
        let _VER = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
        let _bal = Number(_BridgeR.queryPlayerCopper(_sb_pl));
        let _pay = Math.min(_bal, 20);
        if (_pay > 0 && Boolean(_BridgeR.chargePlayerCopper(_sb_pl, _pay))) {
          let _rem = Number(_BridgeR.queryPlayerCopper(_sb_pl));
          _sb_pl.tell("§e[戰術醫療費] §f已由基地醫療團隊緊急搶救並傳送回核心，扣除 §b" + _pay + " 銅§f醫療費（剩餘：" + _VER.formatCoins(_rem) + "）。");
          if (_ow) _sb_updateBaseVaultDisplay(_sb_srv, _ow, _p, true);
        } else {
          _sb_pl.tell("§e[戰術醫療費] §f餘額不足，已免除本次戰術醫療費並送回基地核心。");
        }
        _VER.sendHudSync(_sb_pl);
      } catch (_eMedR) {}
    }
    for (let _hri = 0; _hri < _SB_HOOKS.playerRespawn.length; _hri++) {
      try { _SB_HOOKS.playerRespawn[_hri](_sb_ev); } catch (_eHr) {}
    }
  } catch (_eRsp) {}
});

EntityEvents.spawned(_sb_ev => {
  let _sb_cancelPausedMob = false;
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv) return;
    let _sb_p = _sb_srv.persistentData;
    if (_sb_p.getBoolean("sb_paused") && _sb_isHostileMob(_sb_ev.entity) && !(_sb_ev.entity.tags && _sb_ev.entity.tags.contains("sb_hvt_target"))) {
      _sb_cancelPausedMob = true;
    }
  } catch (_sb_spawnErr) {}
  if (_sb_cancelPausedMob) {
    _sb_ev.cancel();
  }
});

function _sb_markPoiChestInteraction(_sb_srv, _sb_lvl, _sb_p, _sb_bx, _sb_bz, _sb_bid) {
  if (_sb_bid !== "minecraft:chest") return;
  if (!_sb_lvl || String(_sb_lvl.dimension) !== "minecraft:overworld") return;
  try {
    let _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    let _raw = _Store ? String(_Store.getTopologyJson() || "") : "";
    if (!_raw || _raw.charAt(0) !== "{") return;
    let _topo = JSON.parse(_raw);
    if (!_topo || !Array.isArray(_topo.pois)) return;
    for (let _i = 0; _i < _topo.pois.length; _i++) {
      let _poi = _topo.pois[_i];
      if (!_poi || _poi.cleared) continue;
      let _dx = _sb_bx - Number(_poi.x || 0);
      let _dz = _sb_bz - Number(_poi.z || 0);
      if ((_dx * _dx + _dz * _dz) <= (18 * 18)) {
        _poi.cleared = true;
        _sb_p.putBoolean("sb_poi_cleared_" + _poi.id, true);
        _Store.setTopologyJsonAndFlush(_sb_lvl, JSON.stringify(_topo));
        _sb_srv.tell("§a[側翼探索完成] §f已開啟「§e" + String(_poi.name || _poi.id) + "§f」戰利品寶箱，小地圖已標記為已探索！");
        if (typeof _sb_syncWorldWaypoints === "function") _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
        break;
      }
    }
  } catch (_ePoi) {}
}

BlockEvents.rightClicked(_sb_ev => {
  let _sb_cancelRc = false;
  let _sb_handledRc = false;
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv) return;
    if (_sb_handleOritechDoorClick(_sb_ev)) {
      _sb_cancelRc = true;
      _sb_handledRc = true;
    }
    if (!_sb_handledRc) {
      let _sb_p = _sb_srv.persistentData;
      _sb_ensureDefaults(_sb_p);
      if (_sb_ev.block && !_sb_ev.level.isClientSide()) {
        let _bxP = Math.floor(Number(_sb_ev.block.x));
        let _byP = Math.floor(Number(_sb_ev.block.y));
        let _bzP = Math.floor(Number(_sb_ev.block.z));
        let _rcPl = _sb_ev.player;
        let _px = _sb_p.getInt("sb_power_x");
        let _py = _sb_p.getInt("sb_power_y");
        let _pz = _sb_p.getInt("sb_power_z");
        let _rcBidPwr = String(_sb_ev.block.id || "");
        let _isPwrCoreClick = (_bxP === _px && (_byP === _py || _byP === _py + 1) && _bzP === _pz);
        let _pcX = _sb_p.getInt("sb_power_console_x");
        let _pcY = _sb_p.getInt("sb_power_console_y");
        let _pcZ = _sb_p.getInt("sb_power_console_z");
        let _isExactConsole = (_pcX !== 0 || _pcZ !== 0) && (_bxP === _pcX && _bzP === _pcZ && Math.abs(_byP - _pcY) <= 2);
        let _isPwrConsoleClick = _isExactConsole || (
          (_rcBidPwr === "celestech:security_console" || _rcBidPwr === "oritech:tech_button") &&
          Math.hypot(_bxP - _px, _bzP - _pz) <= 10.5 &&
          Math.abs(_byP - _py) <= 6
        );
        if (_isPwrCoreClick || _isPwrConsoleClick) {
          let _nowTickPwr = Number(_sb_srv.tickCount || 0);
          if (_sb_p.getInt("sb_power_blackout_until") > _nowTickPwr || _sb_p.getInt("sb_power_hp") < 100) {
            _sb_repairPowerPlant(_sb_srv, _sb_ev.level, _sb_p, _sb_ev.player);
          }
          if (typeof _sb_m5_openNativeTerminal === "function") {
            _sb_m5_openNativeTerminal(_sb_srv, _sb_ev.player, "power_grid", _sb_ev.block, -1, {});
          }
          _sb_cancelRc = true;
          _sb_handledRc = true;
        }
        if (!_sb_cancelRc && _rcPl && !_rcPl.isCreative()) {
          let _rcBid = String(_sb_ev.block.id || "");
          let _rcItemId = _sb_ev.item ? String(_sb_ev.item.id || "") : "";
          let _isVehicleDeployItem = (_rcItemId.indexOf("automobility:") === 0 || _rcItemId.indexOf("superbwarfare:") === 0);
          let _nearCbc = (typeof _sb_isCoordNearCbcTurret === "function") ? _sb_isCoordNearCbcTurret(_sb_p, _bxP, _byP, _bzP, 3) : null;
          let _isFramedCamoProtected = (
            !_isVehicleDeployItem &&
            _rcBid.indexOf("framedblocks:") === 0 &&
            (_sb_isBaseInvincibleBlock(_sb_ev.level, _sb_p, _bxP, _bzP) || _sb_isInsideFriendlyOutpostBounds(_sb_p, _bxP, _bzP))
          );
          if (_sb_isFramedTamperTool(_rcItemId) || _isFramedCamoProtected) {
            _rcPl.tell("§c[系統保護] 基地與友軍前哨的結構偽裝與工程工具已鎖定，禁止生存模式改動！");
            _sb_cancelRc = true;
          } else if (_nearCbc || (typeof _sb_isBlockedCbcId === "function" && (_sb_isBlockedCbcId(_rcBid, _sb_ev.level, _bxP, _byP, _bzP, true) || _sb_isBlockedCbcId(_rcItemId, _sb_ev.level, _bxP, _byP, _bzP, true)))) {
            if (typeof _sb_recordCbcBlockedOp === "function") {
              _sb_recordCbcBlockedOp(_sb_p, _rcPl, "§c[系統禁制] 系統自動砲塔與 Create／CBC 方塊禁止玩家操作！");
            }
            _sb_cancelRc = true;
            _sb_handledRc = true;
          } else if (!_isVehicleDeployItem && _sb_isInArchDecoBox(_sb_p, _bxP, _byP, _bzP) && !_sb_isFunctionalProtectedBlock(_rcBid)) {
            if (typeof _rcPl.displayClientMessage === "function") {
              _rcPl.displayClientMessage(Component.literal("§e[建築裝飾] 此為系統動力裝飾方塊，已鎖定防拆解（音量調整：/bastion sound）"), true);
            }
            _sb_cancelRc = true;
            _sb_handledRc = true;
          }
        }
        if (!_sb_cancelRc && _sb_ev.player && typeof _sb_isOutpostCoreBlock === "function") {
          let _opClick = _sb_isOutpostCoreBlock(_sb_p, _bxP, _byP, _bzP);
          if (_opClick && _opClick.owner === "friendly") {
            if (typeof _sb_m5_openNativeTerminal === "function") {
              _sb_m5_openNativeTerminal(_sb_srv, _sb_ev.player, "outpost", _sb_ev.block, _opClick.idx, {});
            }
            _sb_cancelRc = true;
          }
        }
      }
      if (!_sb_cancelRc && !_sb_p.getBoolean("sb_paused")) {
        if (_sb_ev.block) {
          _sb_markPoiChestInteraction(_sb_srv, _sb_ev.level, _sb_p, Math.floor(Number(_sb_ev.block.x)), Math.floor(Number(_sb_ev.block.z)), String(_sb_ev.block.id));
        }
        if (_sb_processSupportItem(_sb_ev)) {
          _sb_cancelRc = true;
        }
        _sb_handledRc = true;
      }
      if (!_sb_cancelRc && !_sb_handledRc) {
        let _sb_pl = _sb_ev.player;
        if (_sb_pl && !_sb_pl.isCreative() && !_sb_pl.isSpectator()) {
          let _sb_itemId = String(_sb_ev.item ? _sb_ev.item.id : "");
          if (_sb_itemId !== "starfall_bastion:tactical_phone" && _sb_itemId !== "minecraft:echo_shard" && _sb_itemId !== "starfall_bastion:repair_hammer" && _sb_itemId.indexOf("automobility:") !== 0 && _sb_itemId.indexOf("superbwarfare:") !== 0) {
            _sb_cancelRc = true;
            let _sb_nowTick = Number(_sb_srv.tickCount);
            let _sb_lastWarn = _sb_pl.persistentData.getInt("sb_last_lock_warn");
            if ((_sb_nowTick - _sb_lastWarn) >= 60 || _sb_lastWarn === 0) {
              _sb_pl.persistentData.putInt("sb_last_lock_warn", _sb_nowTick);
              _sb_pl.tell("§e[備戰階段] §f尚未開戰前無法破壞地形！請右鍵基地『3×3 指揮戰情沙盤』選擇難度並啟動星殞戰役！");
            }
          }
        }
      }
    }
  } catch (_sb_rcErr) {
    console.warn("[StarfallBastion] BlockEvents.rightClicked error: " + _sb_rcErr);
  }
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
BlockEvents.broken("minecraft:chest", _sb_onPoiChestBroken);

function _sb_enforcePhase0PlayerBoundary(_sb_pl, _sb_evOrSrv) {
  if (!_sb_pl || _sb_pl.isCreative() || _sb_pl.isSpectator()) return false;
  if (!_sb_pl.level || String(_sb_pl.level.dimension) !== "minecraft:overworld") return false;
  let _srv = _sb_pl.server
    || (_sb_evOrSrv && _sb_evOrSrv.server ? _sb_evOrSrv.server : null)
    || (_sb_pl.level && _sb_pl.level.server ? _sb_pl.level.server : null)
    || (_sb_pl.level && typeof _sb_pl.level.getServer === "function" ? _sb_pl.level.getServer() : null)
    || _sb_evOrSrv;
  let _p = _srv ? _srv.persistentData : null;
  if (!_p || !_p.getBoolean("sb_core_built")) return false;
  let _phase = (typeof _sb_getCampaignPhase === "function") ? _sb_getCampaignPhase(_p) : Number(_p.getInt("sb_wf_phase") || 0);
  let _isPregenLock = Boolean(_p.getBoolean("sb_pregen_lock_active") && !_p.getBoolean("sb_boot_pregen_done"));
  if (_phase !== 0 && !_isPregenLock) return false;
  let _hqX0 = _p.getInt("sb_core_x");
  let _hqY0 = _p.getInt("sb_core_y");
  let _hqZ0 = _p.getInt("sb_core_z");
  let _p0Lim = _sb_getPhase0LockRadius(_p);
  let _p0Pull = _sb_getDistCfg("prepPhasePullbackRadius", Math.max(20, _p0Lim - 6));
  let _dxL = Number(_sb_pl.x) - _hqX0;
  let _dzL = Number(_sb_pl.z) - _hqZ0;
  let _distL = Math.hypot(_dxL, _dzL);
  if (_distL <= _p0Lim) return false;
  let _ux = _dxL / Math.max(0.01, _distL);
  let _uz = _dzL / Math.max(0.01, _distL);
  let _nx = _hqX0 + _ux * _p0Pull;
  let _nz = _hqZ0 + _uz * _p0Pull;
  let _ny = _hqY0 + 1.0;
  let _ow = (_srv && _srv.overworld) ? _srv.overworld() : _sb_pl.level;
  try {
    let _ScannerP0 = _sb_cls("com.starfall.bridge.StarfallNoiseScanner");
    if (_ScannerP0 && _ow) {
      let _colP0 = JSON.parse(String(_ScannerP0.sampleColumnJson(_ow, Math.round(_nx), Math.round(_nz)) || "{}"));
      if (_colP0 && _colP0.worldSurfaceY !== undefined) _ny = Math.max(64.0, Number(_colP0.worldSurfaceY) + 1.0);
    }
  } catch (_eCp0) {}
  try { _sb_pl.stopRiding(); } catch (_eSrP0) {}
  try { _sb_pl.setPos(_nx, _ny, _nz); } catch (_eSp1) {}
  try { _sb_pl.teleportTo(_nx, _ny, _nz); } catch (_eTp) {}
  if (Math.hypot(Number(_sb_pl.x) - _hqX0, Number(_sb_pl.z) - _hqZ0) > _p0Lim) {
    try { _sb_pl.setPos(_nx, _ny, _nz); } catch (_eSp2) {}
  }
  if (typeof _sb_pl.tell === "function") {
    if (_isPregenLock) {
      _sb_pl.tell("§b[戰區預載施工鎖定] §f全戰區區塊、敵我哨站與 3D 戰備公路正在背景施工，完成後自動解除封鎖（目前安全半徑 " + _p0Lim + "m）！");
    } else {
      _sb_pl.tell("§e[Phase 0 邊界鎖定] §f戰役尚未啟動：請返回指揮官沙盤確認戰線佈局（Phase 0 備戰活動與建造半徑 " + _p0Lim + "m）");
    }
  }
  return true;
}

function _sb_checkPhase0BlockPlaceBan(_sb_ev) {
  if (!_sb_ev || !_sb_ev.level || _sb_ev.level.isClientSide() || !_sb_ev.block) return true;
  if (String(_sb_ev.level.dimension) !== "minecraft:overworld") return true;
  let _pl = _sb_ev.player || _sb_ev.entity;
  if (!_pl || (typeof _pl.isCreative === "function" && _pl.isCreative())) return true;
  let _srv = _sb_ev.server || _sb_ev.level.server;
  let _p = _srv ? _srv.persistentData : null;
  if (!_p || !_p.getBoolean("sb_core_built")) return true;
  let _phase = (typeof _sb_getCampaignPhase === "function") ? _sb_getCampaignPhase(_p) : Number(_p.getInt("sb_wf_phase") || 0);
  let _isPregenLockB = Boolean(_p.getBoolean("sb_pregen_lock_active") && !_p.getBoolean("sb_boot_pregen_done"));
  if (_phase !== 0 && !_isPregenLockB) return true;
  let _cx = _p.getInt("sb_core_x");
  let _cz = _p.getInt("sb_core_z");
  let _p0LimB = _sb_getPhase0LockRadius(_p);
  if (Math.hypot(Number(_sb_ev.block.x) - _cx, Number(_sb_ev.block.z) - _cz) > _p0LimB) {
    if (typeof _pl.tell === "function") {
      _pl.tell("§c戰役尚未啟動：請返回指揮官沙盤確認戰線佈局（Phase 0 備戰活動與建造半徑 " + _p0LimB + "m）");
    }
    return false;
  }
  return true;
}

function _sb_bindPhase0HooksIntoExisting() {
  if (typeof _SB_HOOKS !== "object" || !_SB_HOOKS) return;
  if (Array.isArray(_SB_HOOKS.playerTick) && _SB_HOOKS.playerTick.length > 0 && !_SB_HOOKS.playerTick[0]._sbPhase0Wrapped) {
    let _origPt0 = _SB_HOOKS.playerTick[0];
    let _wrappedPt0 = function (_pl, _ev) {
      try { _sb_enforcePhase0PlayerBoundary(_pl, _ev); } catch (_eP0Pt) {}
      return _origPt0(_pl, _ev);
    };
    _wrappedPt0._sbPhase0Wrapped = true;
    _SB_HOOKS.playerTick[0] = _wrappedPt0;
  }
  if (Array.isArray(_SB_HOOKS.blockPlaced) && _SB_HOOKS.blockPlaced.length > 0 && !_SB_HOOKS.blockPlaced[0]._sbPhase0BlockWrapped) {
    let _origBp0 = _SB_HOOKS.blockPlaced[0];
    let _wrappedBp0 = function (_ev) {
      if (_sb_checkPhase0BlockPlaceBan(_ev) === false) return false;
      return _origBp0(_ev);
    };
    _wrappedBp0._sbPhase0BlockWrapped = true;
    _SB_HOOKS.blockPlaced[0] = _wrappedBp0;
  }
}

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
    if (!_sb_pl.isCreative()) {
      let _pBid = String(_sb_ev.block.id || "");
      let _nearCbcP = (typeof _sb_isCoordNearCbcTurret === "function") ? _sb_isCoordNearCbcTurret(_sb_p, _sb_bx, _sb_by, _sb_bz, 3) : null;
      if (_nearCbcP || (typeof _sb_isBlockedCbcId === "function" && _sb_isBlockedCbcId(_pBid, _sb_ev.level, _sb_bx, _sb_by, _sb_bz, true))) {
        if (typeof _sb_recordCbcBlockedOp === "function") {
          _sb_recordCbcBlockedOp(_sb_p, _sb_pl, "§c[系統禁制] 禁止於生存模式放置 Create／CBC 方塊或覆蓋系統砲塔！");
        }
        _sb_shouldCancel = true;
      }
    }
    if (!_sb_shouldCancel && _sb_isVaultProtectedBlock(_sb_p, _sb_bx, _sb_by, _sb_bz) && (!_sb_pl || !_sb_pl.isCreative())) {
      _sb_pl.tell("§6[基地金庫] §f金庫展示區受防護力場保護，禁止放置或破壞方塊！");
      _sb_shouldCancel = true;
    }
    let _sb_cx = _sb_p.getInt("sb_core_x");
    let _sb_cy = _sb_p.getInt("sb_core_y");
    let _sb_cz = _sb_p.getInt("sb_core_z");
    if (!_sb_shouldCancel && _sb_checkPhase0BlockPlaceBan(_sb_ev) === false) {
      _sb_shouldCancel = true;
    }
    if (!_sb_shouldCancel && _sb_getFrontlineCorridorDistance(_sb_ev.level, _sb_p, _sb_bx, _sb_bz) > _sb_getDistCfg("frontlineCorridorHalfWidth", 180)) {
      let _sb_surfY = _sb_findNaturalSurfaceY(_sb_ev.level, _sb_bx, _sb_bz, _sb_by);
      if (_sb_by > (_sb_surfY + 18)) {
        _sb_p.putInt("sb_skybridge_blocked_count", _sb_p.getInt("sb_skybridge_blocked_count") + 1);
        _sb_pl.tell("§c[防空禁建] 戰線走廊外高空禁止疊方塊越界！");
        _sb_shouldCancel = true;
      }
    }
    if (!_sb_shouldCancel) {
      for (let _hpi = 0; _hpi < _SB_HOOKS.blockPlaced.length; _hpi++) {
        try {
          if (_SB_HOOKS.blockPlaced[_hpi](_sb_ev) === false) {
            _sb_shouldCancel = true;
            break;
          }
        } catch (_eHp) {}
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
    _id === "superbwarfare:barbed_wire" ||
    _id === "minecraft:fire" ||
    _id === "minecraft:bamboo" ||
    _id === "minecraft:sugar_cane" ||
    _id.indexOf("leaves") !== -1 ||
    _id.indexOf("flower") !== -1 ||
    _id.indexOf("sapling") !== -1
  );
}

BlockEvents.broken(_sb_ev => {
  let _sb_cancelBroken = false;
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

    if (!_isCreat && String(_sb_ev.block.id || "") === "mffs:force_field") {
      _sb_cancelBroken = true;
      if (_sb_pl && typeof _sb_pl.displayClientMessage === "function") {
        _sb_pl.displayClientMessage(Component.literal("§b[MFFS 力場] §f防護力場屏障不可直接挖掘，請先摧毀周邊力場發生器！"), true);
      }
    } else if (!_isCreat && ((typeof _sb_isBlockedCbcId === "function" && _sb_isBlockedCbcId(_sb_ev.block.id, _sb_ev.level, _bx, _by, _bz, true)) || (typeof _sb_isCoordNearCbcTurret === "function" && _sb_isCoordNearCbcTurret(_sb_p, _bx, _by, _bz, 3)))) {
      _sb_cancelBroken = true;
      if (typeof _sb_recordCbcBlockedOp === "function") {
        _sb_recordCbcBlockedOp(_sb_p, _sb_pl, "§c[系統禁制] 系統 CBC 砲塔結構不可手工破壞！");
      }
    } else if (!_isCreat && _sb_isInArchDecoBox(_sb_p, _bx, _by, _bz) && !_sb_isFunctionalProtectedBlock(String(_sb_ev.block.id || ""))) {
      _sb_cancelBroken = true;
      if (_sb_pl && typeof _sb_pl.displayClientMessage === "function") {
        _sb_pl.displayClientMessage(Component.literal("§e[建築裝飾] 此為系統動力裝飾方塊，已鎖定防拆解！"), true);
      }
    } else if (_sb_isVaultProtectedBlock(_sb_p, _bx, _by, _bz) && !_isCreat) {
      _sb_cancelBroken = true;
      if (_sb_pl && typeof _sb_pl.tell === "function") {
        _sb_pl.tell("§6[基地金庫] §f金庫展示區受防護力場保護，不可破壞或取走裝飾幣堆！");
      }
    } else {
      let _sb_opHit = _sb_isOutpostCoreBlock(_sb_p, _bx, _by, _bz);
      if (_sb_opHit && !_isCreat) {
        _sb_cancelBroken = true;
        if (_sb_pl && typeof _sb_pl.tell === "function") {
          _sb_pl.tell("§e[戰地佔領規則] §f據點「§c" + _sb_opHit.code + " Lv" + _sb_opHit.tier + "§f」核心受裝甲保護無法挖掘！請留在據點 §b18 格範圍內 §f駐守直到佔領條達 §a100%§f！");
        }
      } else if (_sb_isProtectedCrateBlock(_bx, _by, _bz) && !_isCreat) {
        _sb_cancelBroken = true;
        if (_sb_pl && typeof _sb_pl.tell === "function") {
          _sb_pl.tell("§b[空投補給箱] §f請直接右鍵開啟領取物資（拿光自動回收），無法破壞箱體！");
        }
      } else if (!_isCreat) {
        let _bid = String(_sb_ev.block.id);
        let _heldBreak = (_sb_pl && _sb_pl.mainHandItem) ? _sb_pl.mainHandItem : null;
        let _heldBreakId = (_heldBreak && !_heldBreak.isEmpty()) ? String(_heldBreak.id || "") : "";
        let _isHammerClearableFort = (_heldBreakId === "starfall_bastion:repair_hammer" && (_bid === "superbwarfare:sandbag" || _bid === "superbwarfare:barbed_wire"));
        let _isEnemyCitadelBeacon = (
          _bid === "minecraft:beacon" &&
          _sb_p.getBoolean("sb_citadel_alive") &&
          _bx === _sb_p.getInt("sb_citadel_x") &&
          _by === _sb_p.getInt("sb_citadel_y") &&
          _bz === _sb_p.getInt("sb_citadel_z")
        );
        if (!_isEnemyCitadelBeacon && !_isHammerClearableFort && !_sb_isPlayerPlacedBlock(_sb_p, _bx, _by, _bz, _sb_ev.server) && !_sb_isBreakableNaturalClutter(_bid)) {
          _sb_cancelBroken = true;
          if (_sb_pl && typeof _sb_pl.displayClientMessage === "function") {
            _sb_pl.displayClientMessage(Component.literal("§e[防拆保護] §f地圖建築與礦脈不可手動挖掘，請奪取礦點哨站並使用統一金庫升級設施與全息建牆！（僅可拆除自建方塊）"), true);
          }
        } else {
          let _inRadarLab = _sb_p.getBoolean("sb_flank_poi_built_subterranean_radar_lab")
            && Math.abs(_bx - _sb_p.getInt("sb_flank_poi_x_subterranean_radar_lab")) <= 20
            && Math.abs(_bz - _sb_p.getInt("sb_flank_poi_z_subterranean_radar_lab")) <= 20;
          if (!_inRadarLab) {
            let _localSurfY = (typeof _sb_findNaturalSurfaceY === "function")
              ? _sb_findNaturalSurfaceY(_sb_ev.level, _bx, _bz, _by)
              : (_sb_p.getInt("sb_core_y") || 64);
            let _surfGuardY = Math.max(49, _localSurfY - 8);
            if (_by < _surfGuardY) {
              _sb_cancelBroken = true;
              if (_sb_pl && typeof _sb_pl.displayClientMessage === "function") {
                _sb_pl.displayClientMessage(Component.literal("§c[深層岩盤鎖定] §f星殞戰區表土僅允許下挖至當地表層下 8 格深度！"), true);
              }
            }
          }
        }
      }
    }
    if (!_sb_cancelBroken) {
      for (let _hbi = 0; _hbi < _SB_HOOKS.blockBroken.length; _hbi++) {
        try {
          if (_SB_HOOKS.blockBroken[_hbi](_sb_ev) === false) {
            _sb_cancelBroken = true;
            break;
          }
        } catch (_eHb) {}
      }
    }
    if (!_sb_cancelBroken) {
      _sb_unmarkPlayerPlacedBlock(_sb_p, _bx, _by, _bz, _sb_ev.server);
    }
  } catch (_ePbBrk) {
    console.warn("[StarfallBastion] BlockEvents.broken error: " + _ePbBrk);
  }
  if (_sb_cancelBroken) _sb_ev.cancel();
});

BlockEvents.placed("ballistix:nuclear", _sb_ev => {
  let _sb_cancelNukePlace = false;
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_p = _sb_srv.persistentData;
    if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_nuke_active")) return;
    let _sb_bx = _sb_ev.block.x;
    let _sb_bz = _sb_ev.block.z;
    let _sb_dx = _sb_bx - _sb_p.getInt("sb_citadel_x");
    let _sb_dz = _sb_bz - _sb_p.getInt("sb_citadel_z");
    if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) <= (96 * 96)) {
      if (typeof _sb_hasFriendlyCitadelLink === "function" && !_sb_hasFriendlyCitadelLink(_sb_p)) {
        if (_sb_ev.player && typeof _sb_ev.player.tell === "function") {
          _sb_ev.player.tell("§c§l[戰線封鎖] §f必須先佔領至少一條由基地直達敵方主堡的據點連線，才能部署核彈頭打擊敵方主堡！");
        }
        _sb_cancelNukePlace = true;
      } else {
        _sb_p.putBoolean("sb_nuke_active", true);
        _sb_p.putInt("sb_nuke_countdown_sec", 60);
        _sb_srv.tell("§c§l[戰略核打擊] 已於敵方主堡外圍部署戰略核彈頭！倒數 60 秒引爆！");
      }
    }
  } catch (_sb_placeErr) {}
  if (_sb_cancelNukePlace) {
    _sb_ev.cancel();
  }
});

ItemEvents.rightClicked("ballistix:laserdesignator", _sb_ev => {
  let _sb_cancelLaser = false;
  try {
    let _sb_srv = _sb_ev.server;
    let _sb_pl = _sb_ev.player;
    if (!_sb_srv || !_sb_pl) return;
    if (_sb_ev.level && (_sb_ev.level.isClientSide() || String(_sb_ev.level.dimension) !== "minecraft:overworld")) return;
    let _sb_p = _sb_srv.persistentData;
    if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_nuke_active")) return;
    let _sb_dx = Number(_sb_pl.x) - _sb_p.getInt("sb_citadel_x");
    let _sb_dz = Number(_sb_pl.z) - _sb_p.getInt("sb_citadel_z");
    if ((_sb_dx * _sb_dx + _sb_dz * _sb_dz) <= (96 * 96)) {
      if (typeof _sb_hasFriendlyCitadelLink === "function" && !_sb_hasFriendlyCitadelLink(_sb_p)) {
        if (typeof _sb_pl.tell === "function") {
          _sb_pl.tell("§c§l[戰線封鎖] §f必須先佔領至少一條由基地直達敵方主堡的據點連線，才能以雷射標定器啟動戰略核打擊！");
        }
        _sb_cancelLaser = true;
      } else {
        _sb_p.putBoolean("sb_nuke_active", true);
        _sb_p.putInt("sb_nuke_countdown_sec", 60);
        _sb_srv.tell("§c§l[戰略核打擊] 雷射標定器已鎖定敵方主堡！倒數 60 秒引爆！");
        _sb_cancelLaser = true;
      }
    }
  } catch (_sb_laserErr) {
    console.warn("[StarfallBastion] Laserdesignator error: " + _sb_laserErr);
  }
  if (_sb_cancelLaser) {
    _sb_ev.cancel();
  }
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
      let _linkOk = (typeof _sb_hasFriendlyCitadelLink === "function") ? _sb_hasFriendlyCitadelLink(_sb_p) : true;
      let _intactPylons = (_sb_p.getInt("sb_citadel_version") >= 2) ? _sb_countIntactShieldPylons(_sb_p, _sb_ev.level) : 0;
      let _bossAlive = (typeof _sb_isCitadelBossAlive === "function") ? _sb_isCitadelBossAlive(_sb_ev.level, _sb_p) : false;
      if (!_linkOk) {
        _sb_cancelBreak = true;
        if (_sb_ev.player && typeof _sb_ev.player.tell === "function") {
          _sb_ev.player.tell("§c§l[戰線封鎖] §f敵方主堡受戰線補給護盾保護！請先沿路佔領前哨站，打通至少一條直達敵方主堡的連線！");
        }
      } else if (_intactPylons > 0) {
        _sb_cancelBreak = true;
        _sb_pylonsWarn = _intactPylons;
        if (_sb_ev.player && typeof _sb_ev.player.tell === "function") {
          _sb_ev.player.tell("§c§l[主堡護盾啟動] 仍有 §e" + _sb_pylonsWarn + "/4 §c座內城護盾雷射塔運作中！請先摧毀內城四角護盾塔（或直接以戰略核彈夷平）！");
        }
      } else if (_bossAlive) {
        _sb_cancelBreak = true;
        if (_sb_ev.player && typeof _sb_ev.player.tell === "function") {
          _sb_ev.player.tell("§c§l[主堡核心鎖定] 【異變要塞指揮官】仍存活！請先擊敗主堡統領再摧毀主堡信標！");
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

function _sb_processSupportItem(_sb_ev) {
  let _sb_cancelSup = false;
  try {
    let _sb_srv = _sb_ev.server;
    if (!_sb_srv || !_sb_ev.item || !_sb_ev.player) return false;
    let _sb_DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _sb_CD = _sb_cls("net.minecraft.world.item.component.CustomData");
    let _sb_cdata = _sb_ev.item.getOrDefault(_sb_DC.CUSTOM_DATA, _sb_CD.EMPTY);
    if (!_sb_cdata) return false;
    let _sb_tag = _sb_cdata.copyTag();
    if (_sb_tag && _sb_tag.contains("sb_support")) {
      let _sb_curT = Number(_sb_srv.tickCount);
      let _sb_lastB = _sb_ev.player.persistentData.getInt("sb_last_beacon_tick");
      if (_sb_lastB > 0 && (_sb_curT - _sb_lastB) < 5) {
        _sb_cancelSup = true;
      } else {
        _sb_ev.player.persistentData.putInt("sb_last_beacon_tick", _sb_curT);
        let _sb_kind = String(_sb_tag.getString("sb_support"));
        let _sb_p = _sb_srv.persistentData;
        _sb_ensureDefaults(_sb_p);
        let _sb_ok = _sb_executeSupport(_sb_srv, _sb_ev.level, _sb_p, _sb_ev.player, _sb_kind, false);
        if (_sb_ok) {
          _sb_ev.item.shrink(1);
        }
        _sb_cancelSup = true;
      }
    }
  } catch (_sb_supErr) {
    console.warn("[StarfallBastion] Support beacon error: " + _sb_supErr);
  }
  return _sb_cancelSup;
}

function _sb_handleSupportItem(_sb_ev) {
  let _sb_cancelSup = _sb_processSupportItem(_sb_ev);
  if (_sb_cancelSup) {
    _sb_ev.cancel();
    return true;
  }
  return false;
}

ItemEvents.rightClicked("minecraft:compass", _sb_handleSupportItem);
ItemEvents.rightClicked("minecraft:firework_rocket", _sb_handleSupportItem);
ItemEvents.rightClicked("minecraft:recovery_compass", _sb_handleSupportItem);

var _sb_wildernessCrates = [];

function _sb_tickWildernessDrops(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  for (let _i = _sb_wildernessCrates.length - 1; _i >= 0; _i--) {
    let _wc = _sb_wildernessCrates[_i];
    if (_sb_tick >= _wc.expireTick) {
      let _curId = String(_sb_overworld.getBlock(_wc.x, _wc.y, _wc.z).id);
      if (_curId === "minecraft:barrel") {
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
    if (_dCore < _sb_getDistCfg("airdropExpeditionBonusMin", 300) || _dCit < _sb_getDistCfg("airdropCitadelClearance", 250)) continue;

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
    let _lt = (_dCore >= _sb_getDistCfg("airdropExpeditionBonusHigh", 600)) ? "starfall_bastion:chests/wilderness_drop_600" : "starfall_bastion:chests/wilderness_drop_300";
    _sb_placeAirDropSmallContainer(_sb_srv, _sb_overworld, _dx, _dy, _dz, _lt, null, "wilderness", _sb_tick + 12000);
    _sb_spawnAirdropFlareFx(_sb_srv, _dx, _dy, _dz);
    _sb_srv.tell("§b[荒野空投信號] §f偵測到運輸機軍規空投貨櫃墜落於 §e(" + _dx + ", " + _dy + ", " + _dz + ")§f（空手右鍵即可開箱）！");
    _sb_wildernessCrates.push({ x: _dx, y: _dy, z: _dz, expireTick: _sb_tick + 12000, opening: false });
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
    for (let _wi = _sb_wildernessCrates.length - 1; _wi >= 0; _wi--) {
      let _wc = _sb_wildernessCrates[_wi];
      _sb_extinguishFireAroundCrate(_sb_overworld, _wc.x, _wc.y, _wc.z);
      if (_wc.removeAtTick && _sb_tick >= _wc.removeAtTick) {
        let _wBlk = _sb_overworld.getBlock(_wc.x, _wc.y, _wc.z);
        if (String(_wBlk.id) === "superbwarfare:small_container") {
          _wBlk.set("minecraft:air");
        }
        _sb_wildernessCrates.splice(_wi, 1);
      }
    }
  }
  if (_sb_supplyCrates.length === 0) return;
  let _sb_PosSc = _sb_cls("net.minecraft.core.BlockPos");
  for (let _i = _sb_supplyCrates.length - 1; _i >= 0; _i--) {
    let _c = _sb_supplyCrates[_i];
    let _blk = _sb_overworld.getBlock(_c.x, _c.y, _c.z);
    let _bidC = String(_blk.id || "");
    if (_c.crateKind === "ammo_storage") {
      if (_bidC.indexOf("tacz:ammo_storage") !== 0) {
        _sb_supplyCrates.splice(_i, 1);
        continue;
      }
      _sb_extinguishFireAroundCrate(_sb_overworld, _c.x, _c.y, _c.z);
      let _emptyAm = false;
      try {
        let _beAm = _sb_overworld.getBlockEntity(new _sb_PosSc(_c.x, _c.y, _c.z));
        if (_beAm && typeof _beAm.getContents === "function") {
          let _cts = _beAm.getContents();
          if (_cts && _cts.isEmpty()) _emptyAm = true;
        }
      } catch (_eAmChk) {}
      if (_emptyAm || _sb_tick >= _c.expireTick) {
        _blk.set("minecraft:air");
        _sb_srv.runCommandSilent("particle minecraft:cloud " + (_c.x + 0.5) + " " + (_c.y + 0.5) + " " + (_c.z + 0.5) + " 0.4 0.4 0.4 0.05 16 force");
        _sb_supplyCrates.splice(_i, 1);
      }
      continue;
    }
    if (_c.crateKind === "small_container") {
      if (_bidC !== "superbwarfare:small_container") {
        _sb_supplyCrates.splice(_i, 1);
        continue;
      }
      _sb_extinguishFireAroundCrate(_sb_overworld, _c.x, _c.y, _c.z);
      if (!_c.opening && _sb_tick >= _c.expireTick) {
        _blk.set("minecraft:air");
        _sb_srv.runCommandSilent("particle minecraft:cloud " + (_c.x + 0.5) + " " + (_c.y + 0.5) + " " + (_c.z + 0.5) + " 0.4 0.4 0.4 0.05 16 force");
        _sb_supplyCrates.splice(_i, 1);
      }
      continue;
    }
    if (_bidC !== "minecraft:barrel") {
      _sb_supplyCrates.splice(_i, 1);
      continue;
    }
    _sb_extinguishFireAroundCrate(_sb_overworld, _c.x, _c.y, _c.z);
    let _be = _blk.entity;
    if (!_be) continue;
    let _total = 0;
    let _sb_BlockCls = _sb_cls("net.minecraft.world.level.block.Block");
    for (let _s = 0; _s < 27; _s++) {
      let _st = _be.getItem(_s);
      let _cur = _st ? Number(_st.getCount()) : 0;
      let _allowed = (_c.counts && _c.counts[_s]) ? _c.counts[_s] : 0;
      if (_cur > _allowed) {
        let _extra = _st.copy();
        _extra.setCount(_cur - _allowed);
        _st.setCount(_allowed);
        _be.setItem(_s, _st);
        _be.setChanged();
        try { _sb_BlockCls.popResource(_sb_overworld, _blk.pos.above(), _extra); } catch (_ePop) {}
        _total += _allowed;
      } else {
        if (_c.counts) _c.counts[_s] = _cur;
        _total += _cur;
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

BlockEvents.rightClicked("superbwarfare:small_container", _sb_ev => {
  let _sb_cancelSc = false;
  try {
    if (!_sb_ev.level || _sb_ev.level.isClientSide() || !_sb_ev.server || !_sb_ev.player || !_sb_ev.block) return;
    let _bx = Math.floor(Number(_sb_ev.block.x));
    let _by = Math.floor(Number(_sb_ev.block.y));
    let _bz = Math.floor(Number(_sb_ev.block.z));
    let _supEntry = null;
    for (let _i = 0; _i < _sb_supplyCrates.length; _i++) {
      let _c = _sb_supplyCrates[_i];
      if (_c.x === _bx && _c.y === _by && _c.z === _bz) {
        _supEntry = _c; break;
      }
    }
    let _wildEntry = null;
    if (!_supEntry) {
      for (let _j = 0; _j < _sb_wildernessCrates.length; _j++) {
        let _w = _sb_wildernessCrates[_j];
        if (_w.x === _bx && _w.y === _by && _w.z === _bz) {
          _wildEntry = _w; break;
        }
      }
    }
    if (!_supEntry && !_wildEntry) return;
    _sb_cancelSc = true;
    let _entry = _supEntry || _wildEntry;
    if (_entry.opening) return;
    _entry.opening = true;

    let _lvl = _sb_ev.level;
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    let _pname = String(_pl.scoreboardName);
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _pos = new _Pos(_bx, _by, _bz);
    let _be = _lvl.getBlockEntity(_pos);
    if (_be) {
      try { if (typeof _be.setPlayer === "function") _be.setPlayer(_pl); } catch (_eSetP) {}
      try { if (typeof _be.setOpened === "function") _be.setOpened(true); } catch (_eSetO) {}
    }
    let _curProps = _sb_ev.block.properties || {};
    let _curFacing = _curProps.facing ? String(_curProps.facing) : "north";
    _sb_ev.block.set("superbwarfare:small_container", { facing: _curFacing, opened: "true" });
    _srv.runCommandSilent("playsound minecraft:block.iron_door.open block @a " + _bx + " " + _by + " " + _bz + " 0.9 1.15");

    if (_supEntry) {
      let _itemsToGive = (_supEntry.customItems || []).slice();
      let _virtualAmmoGive = (_supEntry.virtualAmmo || []).slice();
      _srv.scheduleInTicks(20, () => {
        try {
          let _curBlk = _lvl.getBlock(_bx, _by, _bz);
          if (String(_curBlk.id) === "superbwarfare:small_container") {
            _curBlk.set("minecraft:air");
          }
          _srv.runCommandSilent("particle minecraft:cloud " + (_bx + 0.5) + " " + (_by + 0.6) + " " + (_bz + 0.5) + " 0.45 0.45 0.45 0.06 18 force");
          let _openPl = _srv.playerList.getPlayerByName(_pname) || _pl;
          let _vaNote = [];
          if (_virtualAmmoGive.length > 0) {
            let _VACls = null;
            try { _VACls = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo"); } catch (_eVaCls) {}
            for (let _vi = 0; _vi < _virtualAmmoGive.length; _vi++) {
              let _va = _virtualAmmoGive[_vi];
              if (!_va || !_va.ammoId || !(_va.count > 0)) continue;
              let _creditedVa = false;
              if (_VACls && _openPl && _openPl.isAlive()) {
                try {
                  _VACls.addAmmo(_openPl, _va.ammoId, Math.floor(_va.count));
                  _creditedVa = true;
                  _vaNote.push(_va.ammoId.replace("tacz:", "") + "×" + Math.floor(_va.count));
                } catch (_eAddVa) {}
              }
              if (!_creditedVa) {
                let _ammoExpr = 'tacz:ammo[minecraft:custom_data={AmmoId:"' + _va.ammoId + '"}]';
                if (_openPl && _openPl.isAlive()) {
                  _srv.runCommandSilent("give " + String(_openPl.scoreboardName) + " " + _ammoExpr + " " + Math.floor(_va.count));
                } else {
                  _srv.runCommandSilent('execute in minecraft:overworld positioned ' + (_bx + 0.5) + ' ' + (_by + 0.8) + ' ' + (_bz + 0.5) + ' run summon item ~ ~ ~ {Item:{id:"tacz:ammo",count:' + Math.floor(_va.count) + ',components:{"minecraft:custom_data":{AmmoId:"' + _va.ammoId + '"}}}}');
                }
              }
            }
            if (_VACls && _openPl && _openPl.isAlive()) {
              try { _VACls.syncPlayer(_openPl); } catch (_eSyncVa) {}
            }
          }
          for (let _k = 0; _k < _itemsToGive.length; _k++) {
            let _it = _itemsToGive[_k];
            if (_openPl && _openPl.isAlive()) {
              _srv.runCommandSilent("give " + String(_openPl.scoreboardName) + " " + _it.expr + " " + _it.count);
            } else {
              _srv.runCommandSilent("execute in minecraft:overworld positioned " + (_bx + 0.5) + " " + (_by + 0.8) + " " + (_bz + 0.5) + " run summon item ~ ~ ~ {Item:{id:\"" + _it.expr.split("[")[0] + "\",count:" + _it.count + "}}");
            }
          }
          if (_openPl) {
            let _vaExtra = (_vaNote.length > 0) ? ("（含虛擬彈藥：§b" + _vaNote.join(", ") + "§f）") : "";
            _openPl.tell("§a[軍規空投] §f已空手開啟補給貨櫃並領取全部物資！" + _vaExtra);
          }
        } catch (_eOpenSup) {}
        for (let _rm = _sb_supplyCrates.length - 1; _rm >= 0; _rm--) {
          let _rc = _sb_supplyCrates[_rm];
          if (_rc.x === _bx && _rc.y === _by && _rc.z === _bz) {
            _sb_supplyCrates.splice(_rm, 1);
          }
        }
      });
    } else if (_wildEntry) {
      _wildEntry.removeAtTick = Number(_srv.tickCount) + 45;
    }
  } catch (_eSc) {}
  if (_sb_cancelSc) _sb_ev.cancel();
});

var _sb_gateOpenMap = {};
var _sb_gateManualUntil = {};
var _sb_lastWartimeLockdown = null;

function _sb_syncWartimeLockdown(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _locked = Boolean(_sb_p.getBoolean("sb_wartime_lockdown"));
  if (_sb_lastWartimeLockdown !== _locked || (_sb_tick % 40 === 0)) {
    try {
      _sb_cls("com.starfall.bridge.StarfallCreateMechanismController").setWartimeLockdown(_sb_lvl, _locked);
    } catch (_eLockSync) {}
  }
  let _justLocked = (_locked && _sb_lastWartimeLockdown === false);
  _sb_lastWartimeLockdown = _locked;
  if (!_locked) return;

  let _wlvL = _sb_p.getInt("sb_wall_lv");
  if (_wlvL < 1) return;
  let _rL = _sb_getWallRadius(_wlvL);
  let _glvL = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _cxL = _sb_p.getInt("sb_core_x");
  let _cyL = _sb_p.getInt("sb_core_y");
  let _czL = _sb_p.getInt("sb_core_z");
  let _gatesL = _sb_getGateSpecs(_cxL, _cyL, _czL, _wlvL, _sb_p);
  for (let _iL = 0; _iL < _gatesL.length; _iL++) {
    let _dL = _gatesL[_iL];
    let _gKeyL = _rL + "_" + _dL.dir;
    if (!_sb_gateOpenMap[_gKeyL]) continue;
    let _hpKeyL = "sb_gate_hp_" + _dL.dir;
    if (_sb_p.contains(_hpKeyL) && _sb_p.getInt(_hpKeyL) <= 0) continue;
    let _expL = Number(_sb_gateManualUntil[_gKeyL] || 0);
    if (_justLocked || Number(_sb_tick) >= _expL) {
      let _gyL = (_dL.gy !== undefined) ? Math.floor(Number(_dL.gy)) : _cyL;
      _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _cxL, _gyL, _czL, _rL, _dL, _glvL, false, false);
      _sb_gateOpenMap[_gKeyL] = false;
      _sb_gateManualUntil[_gKeyL] = 0;
    }
  }
}

function _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz, _r, _d, _glv, _isBreached, _isOpen) {
  if (!_sb_lvl || !_d) return false;
  let _face = _d.face || _d.dir || "north";
  let _dxDir = (_d.dx !== undefined) ? Number(_d.dx) : ((_face === "west") ? -1 : ((_face === "east") ? 1 : 0));
  let _dzDir = (_d.dz !== undefined) ? Number(_d.dz) : ((_face === "north") ? -1 : ((_face === "south") ? 1 : 0));
  let _axis = _d.axis || ((_dxDir === 0) ? "x" : "z");
  let _gx = (_d.gx !== undefined) ? Math.floor(Number(_d.gx)) : (_cx + _dxDir * _r);
  let _gz = (_d.gz !== undefined) ? Math.floor(Number(_d.gz)) : (_cz + _dzDir * _r);
  let _gy = (_d.gy !== undefined) ? Math.floor(Number(_d.gy)) : _cy;
  let _gTier = Math.max(1, Math.min(4, Number(_glv || 1)));

  let _palettes = {
    1: {
      sill: "superbwarfare:steel_block",
      plate: "oritech:iron_plating_block",
      rib: "superbwarfare:steel_block",
      slit: "minecraft:iron_bars",
      core: "minecraft:iron_bars",
      top: "superbwarfare:steel_block",
      fbSolid: "minecraft:polished_deepslate",
      fbSlit: "minecraft:iron_bars"
    },
    2: {
      sill: "oritech:carbon_plating_block",
      plate: "superbwarfare:steel_block",
      rib: "oritech:carbon_plating_block",
      slit: "securitycraft:reinforced_iron_bars",
      core: "minecraft:tinted_glass",
      top: "oritech:carbon_plating_block",
      fbSolid: "minecraft:polished_deepslate",
      fbSlit: "minecraft:iron_bars"
    },
    3: {
      sill: "oritech:carbon_plating_block",
      plate: "oritech:machine_plating_block",
      rib: "oritech:nickel_plating_block",
      slit: "minecraft:cyan_stained_glass",
      core: "minecraft:sea_lantern",
      top: "oritech:carbon_plating_block",
      fbSolid: "minecraft:polished_blackstone_bricks",
      fbSlit: "minecraft:cyan_stained_glass"
    },
    4: {
      sill: "securitycraft:reinforced_polished_blackstone_bricks",
      plate: "oritech:carbon_plating_block",
      rib: "superbwarfare:tungsten_block",
      slit: "minecraft:light_blue_stained_glass",
      core: "minecraft:sea_lantern",
      top: "securitycraft:reinforced_polished_blackstone_bricks",
      fbSolid: "minecraft:polished_blackstone_bricks",
      fbSlit: "minecraft:light_blue_stained_glass"
    }
  };
  let _pal = _palettes[_gTier] || _palettes[1];
  let _headerTrim = (_gTier >= 4) ? "superbwarfare:tungsten_block" : ((_gTier === 3) ? "oritech:nickel_plating_block" : "superbwarfare:steel_block");

  // A. Armored side track jambs (off = +-3 and +-4, dy = 0..6) sealing flush against the 9-wide gatehouse
  //    passage (towers start at +-5), so no 1-wide bypass remains beside the 5-wide blast leaf.
  let _jambOffs = [-4, -3, 3, 4];
  for (let _ji = 0; _ji < _jambOffs.length; _ji++) {
    let _jOff = _jambOffs[_ji];
    let _jx = _gx + (_axis === "x" ? _jOff : 0);
    let _jz = _gz + (_axis === "z" ? _jOff : 0);
    _sb_fillFoundationSkirt(_sb_lvl, _jx, _gy, _jz, true);
    for (let _jdy = 0; _jdy <= 6; _jdy++) {
      if (_jdy === 3) {
        _sb_safeSetBlock(_sb_lvl, _jx, _gy + _jdy, _jz, "minecraft:sea_lantern", "minecraft:sea_lantern");
      } else if (_jdy === 2 || _jdy === 4) {
        _sb_safeSetBlock(_sb_lvl, _jx, _gy + _jdy, _jz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
      } else {
        _sb_safeSetBlock(_sb_lvl, _jx, _gy + _jdy, _jz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
      }
    }
  }

  // B & C. 5-wide overhead shutter housing (dy = 5..6) + 5x5 armored blast gate leaf (dy = 0..4)
  for (let _off = -2; _off <= 2; _off++) {
    let _bx = _gx + (_axis === "x" ? _off : 0);
    let _bz = _gz + (_axis === "z" ? _off : 0);
    _sb_fillFoundationSkirt(_sb_lvl, _bx, _gy, _bz, false);

    // Overhead shutter housing (dy = 5..6) sealing up to the y+7 ceiling beam
    if (_off === 0) {
      let _curC6 = String(_sb_lvl.getBlock(_bx, _gy + 6, _bz).id || "");
      if (_sb_isAirId(_curC6)) {
        _sb_safeSetBlock(_sb_lvl, _bx, _gy + 6, _bz, "minecraft:sea_lantern", "minecraft:sea_lantern");
      }
      _sb_safeSetBlock(_sb_lvl, _bx, _gy + 5, _bz, "minecraft:sea_lantern", "minecraft:sea_lantern");
    } else {
      _sb_safeSetBlock(_sb_lvl, _bx, _gy + 6, _bz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
      if (Math.abs(_off) === 1) {
        _sb_safeSetBlock(_sb_lvl, _bx, _gy + 5, _bz, _headerTrim, _pal.fbSolid);
      } else {
        _sb_safeSetBlock(_sb_lvl, _bx, _gy + 5, _bz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
      }
    }

    // Blast shutter upper lip at dy = 4 (always present, forms 5x4 open doorway when raised)
    let _lipBlk = (Math.abs(_off) === 2 || _off === 0) ? _pal.top : _pal.rib;
    _sb_safeSetBlock(_sb_lvl, _bx, _gy + 4, _bz, _lipBlk, _pal.fbSolid);

    // Gate leaf body (dy = 0..3)
    if (_isBreached || _isOpen) {
      for (let _ody = 0; _ody <= 3; _ody++) {
        _sb_lvl.getBlock(_bx, _gy + _ody, _bz).set("minecraft:air");
      }
    } else {
      let _b0Blk = (Math.abs(_off) === 2 || _off === 0) ? _pal.sill : _pal.plate;
      let _b1Blk = (_off === 0) ? _pal.rib : _pal.plate;
      let _b2Blk = (Math.abs(_off) === 2) ? _pal.rib : ((_off === 0) ? _pal.core : _pal.slit);
      let _b2Fb = (Math.abs(_off) === 2) ? _pal.fbSolid : _pal.fbSlit;
      let _b3Blk = (_off === 0) ? _pal.rib : _pal.plate;
      _sb_safeSetBlock(_sb_lvl, _bx, _gy + 0, _bz, _b0Blk, _pal.fbSolid);
      _sb_safeSetBlock(_sb_lvl, _bx, _gy + 1, _bz, _b1Blk, _pal.fbSolid);
      _sb_safeSetBlock(_sb_lvl, _bx, _gy + 2, _bz, _b2Blk, _b2Fb);
      _sb_safeSetBlock(_sb_lvl, _bx, _gy + 3, _bz, _b3Blk, _pal.fbSolid);
    }
  }
  try {
    let _CtrlGp = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
    let _gMechId = "b1_" + String(_d.id || ("gate_" + _face));
    if (_CtrlGp) {
      if (_isBreached) {
        _CtrlGp.triggerBlastDoor(_sb_lvl, _gMechId, true);
      } else if (!_isOpen) {
        _CtrlGp.captureFootprintSnapshot(_sb_lvl, _gMechId);
      }
    }
  } catch (_eGpSnap) {}
  return true;
}

function _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _sb_wx, _sb_cy, _sb_wz, _sb_face, _sb_wallId, _sb_topDy, _sb_capBlk, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined && _sb_gateLv !== null) ? Number(_sb_gateLv) : 1;
  try {
    let _PosG = _sb_cls("net.minecraft.core.BlockPos");
    let _BlocksG = _sb_cls("net.minecraft.world.level.block.Blocks");
    let _airSt = _BlocksG.AIR.defaultBlockState();
    _sb_lvl.setBlock(new _PosG(_sb_wx, _sb_cy + 1, _sb_wz), _airSt, 18);
    _sb_lvl.setBlock(new _PosG(_sb_wx, _sb_cy, _sb_wz), _airSt, 18);
  } catch (_eAirG) {
    _sb_lvl.getBlock(_sb_wx, _sb_cy + 1, _sb_wz).set("minecraft:air");
    _sb_lvl.getBlock(_sb_wx, _sb_cy, _sb_wz).set("minecraft:air");
  }
  let _sill = (_glv >= 4) ? "securitycraft:reinforced_polished_blackstone_bricks" : ((_glv >= 2) ? "oritech:carbon_plating_block" : "superbwarfare:steel_block");
  let _plate = (_glv >= 4) ? "oritech:carbon_plating_block" : ((_glv === 3) ? "oritech:machine_plating_block" : ((_glv === 2) ? "superbwarfare:steel_block" : "oritech:iron_plating_block"));
  let _slit = (_glv >= 4) ? "minecraft:light_blue_stained_glass" : ((_glv === 3) ? "minecraft:cyan_stained_glass" : ((_glv === 2) ? "securitycraft:reinforced_iron_bars" : "minecraft:iron_bars"));
  _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 0, _sb_wz, _sill, "minecraft:polished_deepslate");
  _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 1, _sb_wz, _plate, "minecraft:polished_deepslate");
  _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 2, _sb_wz, _slit, "minecraft:iron_bars");
  _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 3, _sb_wz, _plate, "minecraft:polished_deepslate");
  _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 4, _sb_wz, _sill, "minecraft:polished_deepslate");
  _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 5, _sb_wz, _plate, "minecraft:polished_deepslate");
  _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 6, _sb_wz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
}

function _sb_isHandMetalDoorId(_id) {
  return _id === "minecraft:iron_door" ||
    _id === "mcwdoors:metal_reinforced_door" ||
    _id === "mcwdoors:metal_warning_door" ||
    _id === "mcwdoors:metal_hospital_door" ||
    _id === "mcwdoors:metal_door";
}

function _sb_setIronDoorPanelOpen(_sb_lvl, _sb_bx, _sb_by, _sb_bz, _sb_openBool) {
  try {
    let _sb_Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _sb_DoorBlock = _sb_cls("net.minecraft.world.level.block.DoorBlock");
    let _sb_Bool = _sb_cls("java.lang.Boolean");
    let _sb_pos = new _sb_Pos(_sb_bx, _sb_by, _sb_bz);
    let _sb_upPos = _sb_pos.above();
    let _sb_lowId = String(_sb_lvl.getBlock(_sb_bx, _sb_by, _sb_bz).id);
    let _sb_upId = String(_sb_lvl.getBlock(_sb_bx, _sb_by + 1, _sb_bz).id);
    if (!_sb_isHandMetalDoorId(_sb_lowId) || _sb_upId !== _sb_lowId) return false;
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
    if (_sb_isHandMetalDoorId(_sb_bid)) {
      return _sb_setIronDoorPanelOpen(_sb_lvl, _sb_bx, _sb_by, _sb_bz, _sb_openBool);
    }
    let _sb_Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _sb_TechDoor = _sb_cls("rearth.oritech.block.blocks.decorative.TechDoorBlock");
    let _sb_Bool = _sb_cls("java.lang.Boolean");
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
  let _sb_cancelDoor = false;
  try {
    let _sb_lvl = _sb_ev.level;
    if (!_sb_lvl || _sb_lvl.isClientSide()) return false;
    if (String(_sb_ev.hand) !== "MAIN_HAND") return false;
    let _sb_srvPre = _sb_ev.server;
    if (_sb_srvPre && _sb_ev.block) {
      let _pG = _sb_srvPre.persistentData;
      let _wlvG = _pG ? _pG.getInt("sb_wall_lv") : 0;
      let _bxG = Math.floor(Number(_sb_ev.block.x));
      let _byG = Math.floor(Number(_sb_ev.block.y));
      let _bzG = Math.floor(Number(_sb_ev.block.z));
      let _cxG = _pG.getInt("sb_core_x");
      let _cyG = _pG.getInt("sb_core_y");
      let _czG = _pG.getInt("sb_core_z");
      if (_wlvG >= 1) {
        let _rG = _sb_getWallRadius(_wlvG);
        let _glvG = Math.max(1, _pG.getInt("sb_gate_lv"));
        let _specsG = _sb_getGateSpecs(_cxG, _cyG, _czG, _wlvG, _pG);
        for (let _diG = 0; _diG < _specsG.length; _diG++) {
          let _dG = _specsG[_diG];
          if (!_dG) continue;
          let _gxG = Math.floor(Number(_dG.gx));
          let _gyG = (_dG.gy !== undefined) ? Math.floor(Number(_dG.gy)) : _cyG;
          let _gzG = Math.floor(Number(_dG.gz));
          if (_byG < _gyG || _byG > (_gyG + 5)) continue;
          let _axisG = _dG.axis || ((Math.abs(Number(_dG.ux || 0)) >= Math.abs(Number(_dG.uz || 0))) ? "z" : "x");
          let _inLeaf = (_axisG === "x")
            ? (Math.abs(_bxG - _gxG) <= 2 && Math.abs(_bzG - _gzG) <= 1)
            : (Math.abs(_bzG - _gzG) <= 2 && Math.abs(_bxG - _gxG) <= 1);
          if (!_inLeaf) continue;
          let _faceKeyG = _dG.dir || _dG.face || "north";
          let _hpKeyG = "sb_gate_hp_" + _faceKeyG;
          if (_pG.contains(_hpKeyG) && _pG.getInt(_hpKeyG) <= 0) break;
          let _gKeyG = _rG + "_" + _faceKeyG;
          let _nextOpenG = !Boolean(_sb_gateOpenMap[_gKeyG]);
          _sb_buildCardinalGatePortal(_sb_srvPre, _sb_lvl, _pG, _cxG, _gyG, _czG, _rG, _dG, _glvG, false, _nextOpenG);
          try {
            let _CtrlMg = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
            if (_CtrlMg) _CtrlMg.triggerBlastDoor(_sb_lvl, "b1_" + String(_dG.id || ("gate_" + _faceKeyG)), _nextOpenG);
          } catch (_eMg) {}
          _sb_gateOpenMap[_gKeyG] = _nextOpenG;
          let _lockDurG = _pG.getBoolean("sb_wartime_lockdown") ? 60 : 80;
          _sb_gateManualUntil[_gKeyG] = _nextOpenG ? (Number(_sb_srvPre.tickCount) + _lockDurG) : 0;
          let _sndG = _nextOpenG ? "minecraft:block.piston.extend" : "minecraft:block.piston.contract";
          _sb_srvPre.runCommandSilent("playsound " + _sndG + " block @a " + _gxG + " " + _gyG + " " + _gzG + " 0.85 " + (_nextOpenG ? "0.95" : "0.75"));
          return true;
        }
      }
    }
    let _sb_bid = String(_sb_ev.block.id);
    let _sb_isMetalHandDoor = _sb_isHandMetalDoorId(_sb_bid);
    if (
      _sb_bid !== "oritech:tech_door" &&
      _sb_bid !== "oritech:tech_door_hinge" &&
      _sb_bid !== "oritech:hangar_door" &&
      _sb_bid !== "oritech:hangar_door_helper" &&
      !_sb_isMetalHandDoor
    ) {
      return false;
    }

    let _sb_srv = _sb_ev.server;
    let _sb_Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _sb_Bool = _sb_cls("java.lang.Boolean");
    let _sb_bx = Math.floor(Number(_sb_ev.block.x));
    let _sb_by = Math.floor(Number(_sb_ev.block.y));
    let _sb_bz = Math.floor(Number(_sb_ev.block.z));

    if (_sb_isMetalHandDoor) {
      let _sb_DoorBlock = _sb_cls("net.minecraft.world.level.block.DoorBlock");
      let _sb_Props = _sb_cls("net.minecraft.world.level.block.state.properties.BlockStateProperties");
      let _sb_stClick = _sb_lvl.getBlockState(new _sb_Pos(_sb_bx, _sb_by, _sb_bz));
      if (!_sb_stClick.hasProperty(_sb_DoorBlock.OPEN)) return false;
      let _sb_half = _sb_stClick.hasProperty(_sb_Props.DOUBLE_BLOCK_HALF) ? String(_sb_stClick.getValue(_sb_Props.DOUBLE_BLOCK_HALF)).toLowerCase() : "lower";
      let _sb_baseY = (_sb_half === "upper") ? (_sb_by - 1) : _sb_by;
      if (String(_sb_lvl.getBlock(_sb_bx, _sb_baseY, _sb_bz).id) !== _sb_bid) return false;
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
        if (String(_sb_lvl.getBlock(_cur.x, _sb_baseY, _cur.z).id) !== _sb_bid) continue;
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
        let _sb_wlvD = Math.max(1, _sb_p.getInt("sb_wall_lv"));
        let _sb_rD = _sb_getWallRadius(_sb_wlvD);
        let _sb_gatesD = _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _sb_wlvD, _sb_p);
        for (let _di = 0; _di < _sb_gatesD.length; _di++) {
          let _d = _sb_gatesD[_di];
          if (!_d) continue;
          let _gy = (_d.gy !== undefined) ? Math.floor(Number(_d.gy)) : _sb_cy;
          if (Math.abs(_sb_baseY - _gy) <= 3 && Math.abs(_sb_bx - Number(_d.gx)) <= 3 && Math.abs(_sb_bz - Number(_d.gz)) <= 3) {
            let _gKey = _sb_rD + "_" + (_d.dir || _d.face);
            _sb_gateOpenMap[_gKey] = _sb_nextOpen;
            _sb_gateManualUntil[_gKey] = Number(_sb_srv.tickCount) + 80;
          }
        }
        let _sb_snd = _sb_nextOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
        _sb_srv.runCommandSilent("playsound " + _sb_snd + " block @a " + _sb_bx + " " + _sb_baseY + " " + _sb_bz + " 0.8 " + (_sb_nextOpen ? "1.1" : "0.9"));
      }
      _sb_cancelDoor = true;
    } else if (_sb_bid === "oritech:tech_door" || _sb_bid === "oritech:tech_door_hinge") {
      let _sb_baseY = (_sb_bid === "oritech:tech_door_hinge") ? (_sb_by - 1) : _sb_by;
      if (String(_sb_lvl.getBlock(_sb_bx, _sb_baseY, _sb_bz).id) !== "oritech:tech_door") return false;
      let _sb_TechDoor = _sb_cls("rearth.oritech.block.blocks.decorative.TechDoorBlock");
      let _sb_Props = _sb_cls("net.minecraft.world.level.block.state.properties.BlockStateProperties");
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
        let _sb_wlvT = Math.max(1, _sb_p.getInt("sb_wall_lv"));
        let _sb_rT = _sb_getWallRadius(_sb_wlvT);
        let _sb_gatesT = _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _sb_wlvT, _sb_p);
        for (let _di = 0; _di < _sb_gatesT.length; _di++) {
          let _d = _sb_gatesT[_di];
          if (!_d) continue;
          let _gx = Math.floor(Number(_d.gx));
          let _gy = (_d.gy !== undefined) ? Math.floor(Number(_d.gy)) : _sb_cy;
          let _gz = Math.floor(Number(_d.gz));
          if (Math.abs(_sb_baseY - _gy) <= 3 && Math.abs(_sb_bx - _gx) <= 3 && Math.abs(_sb_bz - _gz) <= 3) {
            let _gKey = _sb_rT + "_" + (_d.dir || _d.face);
            _sb_gateOpenMap[_gKey] = _sb_nextOpen;
            _sb_gateManualUntil[_gKey] = Number(_sb_srv.tickCount) + 80;
          }
        }
        let _sb_snd = _sb_nextOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
        _sb_srv.runCommandSilent("playsound " + _sb_snd + " block @a " + _sb_bx + " " + _sb_baseY + " " + _sb_bz + " 0.8 " + (_sb_nextOpen ? "1.1" : "0.9"));
      }
      _sb_cancelDoor = true;
    } else {
    // Hangar door / hangar door helper
    let _sb_HangarDoor = _sb_cls("rearth.oritech.block.blocks.decorative.HangarDoorBlock");
    let _sb_clickPos = new _sb_Pos(_sb_bx, _sb_by, _sb_bz);
    let _sb_clickSt = _sb_lvl.getBlockState(_sb_clickPos);
    let _sb_anchorPos = (_sb_bid === "oritech:hangar_door_helper")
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
      let _sb_p = _sb_srv.persistentData;
      let _zdH = (typeof _sb_getZoneAnchor === "function")
        ? _sb_getZoneAnchor(_sb_p, "zone_d_hangar", 17, 0, 15)
        : { x: _sb_p.getInt("sb_core_x") + 17, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") + 15, minX: _sb_p.getInt("sb_core_x") + 10, maxX: _sb_p.getInt("sb_core_x") + 24, minZ: _sb_p.getInt("sb_core_z") + 9, maxZ: _sb_p.getInt("sb_core_z") + 21 };
      if (
        Math.abs(_sb_anchorPos.getY() - _zdH.y) <= 6 &&
        _sb_anchorPos.getX() >= (_zdH.minX - 2) && _sb_anchorPos.getX() <= (_zdH.maxX + 2) &&
        _sb_anchorPos.getZ() >= (_zdH.minZ - 2) && _sb_anchorPos.getZ() <= (_zdH.maxZ + 2)
      ) {
        let _hKey = "hangar_zone_d";
        _sb_gateOpenMap[_hKey] = _sb_hNextOpen;
        _sb_gateManualUntil[_hKey] = Number(_sb_srv.tickCount) + 80;
      }
      let _sb_hsnd = _sb_hNextOpen ? "minecraft:block.iron_door.open" : "minecraft:block.iron_door.close";
      _sb_srv.runCommandSilent("playsound " + _sb_hsnd + " block @a " + _sb_bx + " " + _sb_by + " " + _sb_bz + " 0.9 " + (_sb_hNextOpen ? "0.9" : "0.7"));
    }
    _sb_cancelDoor = true;
    }
  } catch (_eHdc) {
    console.warn("[StarfallBastion] Door click error: " + _eHdc);
    return false;
  }
  return _sb_cancelDoor;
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

function _sb_configureRecruitGuard(_sb_ent, _sb_gx, _sb_gy, _sb_gz, _sb_wlv, _sb_ownerUuid, _sb_followMode, _sb_customTitle) {
  let _sb_Vec3 = _sb_cls("net.minecraft.world.phys.Vec3");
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
    _sb_cls("com.starfall.bridge.StarfallServerHotpaths").tickFriendlyGuards(_sb_overworld, _cx, _cy, _cz, _isPaused, Number(_sb_tick));
    if (!_isPaused && typeof _sb_getPlayerHiredGuards === "function" && _sb_srv.players) {
      let _ordAllHot = String(_sb_p.getString("sb_squad_order") || "hold");
      if (_ordAllHot === "follow" || _ordAllHot === "outpost") {
        for (let _hpi0 = 0; _hpi0 < _sb_srv.players.size(); _hpi0++) {
          let _hpl0 = _sb_srv.players.get(_hpi0);
          if (!_hpl0 || !_hpl0.isAlive() || _hpl0.isSpectator() || String(_hpl0.level.dimension) !== "minecraft:overworld") continue;
          let _hguards0 = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _hpl0);
          for (let _hgi0 = 0; _hgi0 < _hguards0.length; _hgi0++) {
            let _hg0 = _hguards0[_hgi0];
            if (!_hg0 || !_hg0.isAlive()) continue;
            if (_ordAllHot === "follow") {
              let _hd20 = Math.pow(Number(_hpl0.x) - Number(_hg0.x), 2) + Math.pow(Number(_hpl0.z) - Number(_hg0.z), 2);
              if (_hd20 > (28 * 28) || Math.abs(Number(_hpl0.y) - Number(_hg0.y)) > 12) {
                let _hx0 = Math.floor(Number(_hpl0.x)) - 2;
                let _hz0 = Math.floor(Number(_hpl0.z)) - 2;
                let _hy0 = Math.floor(Number(_hpl0.y));
                try {
                  if (typeof _sb_findSurfaceY === "function") {
                    let _hsy0 = _sb_findSurfaceY(_sb_overworld, _hx0, _hz0);
                    if (Math.abs(_hsy0 - Number(_hpl0.y)) <= 5) _hy0 = _hsy0;
                  }
                } catch (_eHsy0) {}
                try { _hg0.getNavigation().stop(); } catch (_eHns0) {}
                try { _hg0.setPosition(_hx0 + 0.5, _hy0 + 0.2, _hz0 + 0.5); } catch (_eHtp0) {}
                try { if (typeof _hg0.resetFallDistance === "function") _hg0.resetFallDistance(); } catch (_eHrf0) {}
              } else if (_hd20 > 25 && !_hg0.getTarget()) {
                try { _hg0.getNavigation().moveTo(Number(_hpl0.x), Number(_hpl0.y), Number(_hpl0.z), 1.15); } catch (_eNav0) {}
              }
            } else if (_ordAllHot === "outpost" && typeof _sb_buildWarfrontOutpostList === "function") {
              let _hops0 = _sb_buildWarfrontOutpostList(_sb_p);
              let _hop0 = null;
              for (let _hoi0 = 0; _hoi0 < _hops0.length; _hoi0++) {
                if (_hops0[_hoi0].owner === "friendly" && (!_hop0 || _hops0[_hoi0].tier >= _hop0.tier)) _hop0 = _hops0[_hoi0];
              }
              if (_hop0) {
                let _hoy0 = _sb_p.contains("sb_wf_y_" + _hop0.idx) ? _sb_p.getInt("sb_wf_y_" + _hop0.idx) : _cy;
                let _hd2o0 = Math.pow(_hop0.x - Number(_hg0.x), 2) + Math.pow(_hop0.z - Number(_hg0.z), 2);
                if (_hd2o0 > 64 && !_hg0.getTarget()) {
                  try { _hg0.getNavigation().moveTo(_hop0.x + 0.5, _hoy0, _hop0.z + 0.5, 1.15); } catch (_eHmo0) {}
                }
              }
            }
          }
        }
      }
    }
    return;
  } catch (_eHotFG) {}
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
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
        if (!_sb_hasEnemyFactionTag(_ent) && _ent.tags && _ent.tags.contains("sb_base_guard")) {
          _guards.push(_ent);
        } else if (!_isPaused && _sb_isHostileEnemy(_ent) && !_sb_isFriendlyDefender(_ent)) {
          _mobs.push(_ent);
        }
      }
    }

    for (let _gi = 0; _gi < _guards.length; _gi++) {
      let _g = _guards[_gi];
      try { _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_g)); } catch (_eTm) {}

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
        } else if (_g.tags && _g.tags.contains("sb_hired_guard")) {
          let _ord = String(_sb_p.getString("sb_squad_order") || "hold");
          let _navTx = null, _navTy = null, _navTz = null;
          let _inWaterG = false;
          try { _inWaterG = (typeof _g.isInWater === "function") && _g.isInWater(); } catch (_eIwG) {}
          if (_ord === "follow" && _sb_srv.players && _sb_srv.players.size() > 0) {
            let _bestP = null, _bestPD2 = 160 * 160;
            for (let _pj = 0; _pj < _sb_srv.players.size(); _pj++) {
              let _plF = _sb_srv.players.get(_pj);
              if (!_plF || !_plF.isAlive() || _plF.isSpectator() || String(_plF.level.dimension) !== "minecraft:overworld") continue;
              let _pdx = Number(_plF.x) - _gx, _pdz = Number(_plF.z) - _gz;
              let _pd2 = _pdx * _pdx + _pdz * _pdz;
              if (_pd2 < _bestPD2) { _bestPD2 = _pd2; _bestP = _plF; }
            }
            if (_bestP) {
              let _tpDistSq = (_inWaterG && _bestPD2 > 64) ? 64 : (28 * 28);
              if (_bestPD2 > _tpDistSq || Math.abs(Number(_bestP.y) - _gy) > 12) {
                let _bx = Math.floor(Number(_bestP.x)) - 2;
                let _bz = Math.floor(Number(_bestP.z)) - 2;
                let _by = Math.floor(Number(_bestP.y));
                try {
                  if (typeof _sb_findSurfaceY === "function") {
                    let _syF = _sb_findSurfaceY(_sb_overworld, _bx, _bz);
                    if (Math.abs(_syF - Number(_bestP.y)) <= 5) _by = _syF;
                  }
                } catch (_eSyF) {}
                try { _g.getNavigation().stop(); } catch (_eStG) {}
                try { _g.setPosition(_bx + 0.5, _by + 0.2, _bz + 0.5); } catch (_eTpG) {}
                try { if (typeof _g.resetFallDistance === "function") _g.resetFallDistance(); } catch (_eRfG) {}
              } else if (_bestPD2 > 25) {
                _navTx = Number(_bestP.x); _navTy = Number(_bestP.y); _navTz = Number(_bestP.z);
              }
            }
          } else if (_ord === "outpost" && typeof _sb_buildWarfrontOutpostList === "function") {
            try {
              let _opsF = _sb_buildWarfrontOutpostList(_sb_p);
              let _pickOp = null;
              for (let _oi = 0; _oi < _opsF.length; _oi++) {
                let _candOp = _opsF[_oi];
                if (_candOp.owner === "friendly") {
                  if (!_pickOp || _candOp.tier >= _pickOp.tier) _pickOp = _candOp;
                }
              }
              if (!_pickOp && _opsF.length > 0) _pickOp = _opsF[0];
              if (_pickOp) {
                let _oyG = _sb_p.contains("sb_wf_y_" + _pickOp.idx) ? _sb_p.getInt("sb_wf_y_" + _pickOp.idx) : (typeof _sb_findSurfaceY === "function" ? _sb_findSurfaceY(_sb_overworld, _pickOp.x, _pickOp.z) : _cy);
                let _odx = _pickOp.x - _gx, _odz = _pickOp.z - _gz;
                let _od2 = _odx * _odx + _odz * _odz;
                if (_inWaterG && _od2 > 144) {
                  let _stepL = Math.min(8.0, Math.sqrt(_od2));
                  let _nxG = Math.round(_gx + (_odx / Math.max(1.0, Math.sqrt(_od2))) * _stepL);
                  let _nzG = Math.round(_gz + (_odz / Math.max(1.0, Math.sqrt(_od2))) * _stepL);
                  let _nyG = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_sb_overworld, _nxG, _nzG) : _oyG;
                  try { _g.setPosition(_nxG + 0.5, _nyG + 0.25, _nzG + 0.5); } catch (_eTpW) {}
                } else if (_od2 > 36) {
                  _navTx = _pickOp.x + 0.5; _navTy = _oyG; _navTz = _pickOp.z + 0.5;
                }
              }
            } catch (_eWfNav) {}
          }
          if (_navTx != null) {
            try { _g.getNavigation().moveTo(_navTx, _navTy, _navTz, 1.15); } catch (_eNavOrd) {}
          }
        }
      }
    }

    // Also advance/rescue any hired escort guards outside the core AABB boxes
    if (typeof _sb_getPlayerHiredGuards === "function" && _sb_srv.players) {
      let _ordAll = String(_sb_p.getString("sb_squad_order") || "hold");
      if (_ordAll === "follow" || _ordAll === "outpost") {
        for (let _hpi = 0; _hpi < _sb_srv.players.size(); _hpi++) {
          let _hpl = _sb_srv.players.get(_hpi);
          if (!_hpl || !_hpl.isAlive() || _hpl.isSpectator() || String(_hpl.level.dimension) !== "minecraft:overworld") continue;
          let _hguards = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _hpl);
          for (let _hgi = 0; _hgi < _hguards.length; _hgi++) {
            let _hg = _hguards[_hgi];
            if (!_hg || !_hg.isAlive()) continue;
            let _huid = _sb_entityScoreKey(_hg);
            if (_huid && _seen[_huid]) continue;
            if (_huid) _seen[_huid] = true;
            if (_ordAll === "follow") {
              let _hd2 = Math.pow(Number(_hpl.x) - Number(_hg.x), 2) + Math.pow(Number(_hpl.z) - Number(_hg.z), 2);
              if (_hd2 > (28 * 28) || Math.abs(Number(_hpl.y) - Number(_hg.y)) > 12) {
                let _hx = Math.floor(Number(_hpl.x)) - 2;
                let _hz = Math.floor(Number(_hpl.z)) - 2;
                let _hy = Math.floor(Number(_hpl.y));
                try {
                  if (typeof _sb_findSurfaceY === "function") {
                    let _hsy = _sb_findSurfaceY(_sb_overworld, _hx, _hz);
                    if (Math.abs(_hsy - Number(_hpl.y)) <= 5) _hy = _hsy;
                  }
                } catch (_eHsy) {}
                try { _hg.getNavigation().stop(); } catch (_eHns) {}
                try { _hg.setPosition(_hx + 0.5, _hy + 0.2, _hz + 0.5); } catch (_eHtp) {}
                try { if (typeof _hg.resetFallDistance === "function") _hg.resetFallDistance(); } catch (_eHrf) {}
              }
            } else if (_ordAll === "outpost" && typeof _sb_buildWarfrontOutpostList === "function") {
              let _hops = _sb_buildWarfrontOutpostList(_sb_p);
              let _hop = null;
              for (let _hoi = 0; _hoi < _hops.length; _hoi++) {
                if (_hops[_hoi].owner === "friendly" && (!_hop || _hops[_hoi].tier >= _hop.tier)) _hop = _hops[_hoi];
              }
              if (_hop) {
                let _hoy = _sb_p.contains("sb_wf_y_" + _hop.idx) ? _sb_p.getInt("sb_wf_y_" + _hop.idx) : _cy;
                let _hd2o = Math.pow(_hop.x - Number(_hg.x), 2) + Math.pow(_hop.z - Number(_hg.z), 2);
                if (_hd2o > 64) {
                  try { _hg.getNavigation().moveTo(_hop.x + 0.5, _hoy, _hop.z + 0.5, 1.15); } catch (_eHmo) {}
                }
              }
            }
          }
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
    1: [{ type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_bowman", zh: "§e[基地衛隊] 偵察射手" }],
    2: [{ type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_assault", zh: "§f[基地衛隊] 突擊步兵" }],
    3: [{ type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_assault", zh: "§f[基地衛隊] 突擊步兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_bowman", zh: "§e[基地衛隊] 狙擊支援" }],
    4: [{ type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_assault", zh: "§f[基地衛隊] 突擊步兵" }, { type: "minecraft:iron_golem", roleTag: "sb_role_golem", zh: "§6§l[重裝機兵] 要塞支援鐵傀儡" }],
    5: [{ type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_shieldman", zh: "§b[基地衛隊] 突擊衛兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_crossbowman", zh: "§a[基地衛隊] 步槍兵" }, { type: "easy_npc:humanoid", roleTag: "sb_role_bowman", zh: "§e[基地衛隊] 狙擊支援" }, { type: "easy_npc:humanoid", roleTag: "sb_role_bowman", zh: "§e[基地衛隊] 狙擊支援" }, { type: "minecraft:iron_golem", roleTag: "sb_role_golem", zh: "§6§l[重裝機兵] 要塞支援鐵傀儡" }, { type: "minecraft:iron_golem", roleTag: "sb_role_golem", zh: "§6§l[重裝機兵] 要塞支援鐵傀儡" }]
  };
  let _sb_roster = _sb_rosters[_sb_wlv] || _sb_rosters[5];
  let _sb_wallLvG = Math.max(0, _sb_p.getInt("sb_wall_lv"));
  let _sb_wallRG = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(_sb_wallLvG) : 24;
  let _sb_polyG = (typeof _sb_getBasePolyProfile === "function") ? _sb_getBasePolyProfile(_sb_p, _sb_wallRG) : null;
  let _sb_leash = Math.max(24, _sb_wallRG - 2);
  let _sb_posts = [];
  let _sb_gatesG = _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, Math.max(1, _sb_wallLvG), _sb_p);
  for (let _giG = 0; _giG < _sb_gatesG.length; _giG++) {
    let _gsG = _sb_gatesG[_giG];
    if (!_gsG) continue;
    let _uxG = (_gsG.ux !== undefined) ? Number(_gsG.ux) : 0;
    let _uzG = (_gsG.uz !== undefined) ? Number(_gsG.uz) : 0;
    let _pxG = Math.round(Number(_gsG.gx) - _uxG * 4);
    let _pzG = Math.round(Number(_gsG.gz) - _uzG * 4);
    let _pyG = (_gsG.gy !== undefined) ? Math.floor(Number(_gsG.gy)) : _sb_cy;
    _sb_posts.push([_pxG, _pzG, _pyG]);
  }
  let _zKeysG = ["zone_b_armory", "zone_c_reactor", "zone_d_hangar", "zone_e_medbay_comms", "zone_a_core"];
  for (let _ziG = 0; _ziG < _zKeysG.length; _ziG++) {
    let _zaG = (typeof _sb_getZoneAnchor === "function") ? _sb_getZoneAnchor(_sb_p, _zKeysG[_ziG], 0, 0, 0) : { x: _sb_cx, y: _sb_cy, z: _sb_cz };
    _sb_posts.push([_zaG.x, _zaG.z, _zaG.y]);
  }
  if (_sb_posts.length === 0) _sb_posts.push([_sb_cx, _sb_cz - 16, _sb_cy], [_sb_cx, _sb_cz + 16, _sb_cy]);

  let _sb_alive = 0;
  let _sb_UUID = _sb_cls("java.util.UUID");
  let _sb_ownerUuid = _sb_UUID.fromString("00000000-0000-4000-8000-535441524641");
  try {
    if (_sb_srv.players && _sb_srv.players.size() > 0 && _sb_srv.players.get(0)) {
      _sb_ownerUuid = _sb_srv.players.get(0).uuid;
    }
  } catch (_eOw) {}

  try {
    let _sb_AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _sb_scanR = Math.max(72, _sb_wallRG + 14);
    let _sb_box = new _sb_AABB(_sb_cx - _sb_scanR, _sb_cy - 16, _sb_cz - _sb_scanR, _sb_cx + _sb_scanR, _sb_cy + 28, _sb_cz + _sb_scanR);
    let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
    for (let _i = 0; _i < _sb_list.size(); _i++) {
      let _ent = _sb_list.get(_i);
      if (_ent && _ent.isAlive() && _ent.tags && _ent.tags.contains("sb_base_guard")) {
        _sb_alive++;
        try { if (typeof _ent.setHunger === "function") _ent.setHunger(100.0); } catch (_eHng) {}
        let _dx = Number(_ent.x) - _sb_cx;
        let _dz = Number(_ent.z) - _sb_cz;
        let _outOfBounds = _sb_polyG
          ? !_sb_isInsideBasePoly(_dx * 0.95, _dz * 0.95, _sb_polyG)
          : ((_dx * _dx + _dz * _dz) > (_sb_leash * _sb_leash));
        if (_outOfBounds) {
          let _rp = _sb_posts[_sb_alive % _sb_posts.length];
          let _ryHint = (_rp.length > 2) ? _rp[2] : ((typeof _sb_queryBaseTerraceY === "function") ? _sb_queryBaseTerraceY(_sb_p, _rp[0], _rp[1], _sb_cy) : _sb_cy);
          if (Number(_sb_p.getInt("sb_base_outer_r") || 0) >= 120 && typeof _sb_snapNpcWalkablePos === "function") {
            let _snG0 = _sb_snapNpcWalkablePos(_sb_overworld, _rp[0] + 0.5, _ryHint, _rp[1] + 0.5);
            _ent.teleportTo(_snG0.x, _snG0.y, _snG0.z);
          } else {
            let _ry = Math.max(_ryHint - 2, _sb_findSurfaceY(_sb_overworld, _rp[0], _rp[1]));
            _ent.teleportTo(_rp[0] + 0.5, _ry, _rp[1] + 0.5);
          }
        }
      }
    }
  } catch (_eG) {}

  let _sb_spawned = 0;
  let _sb_attrCls = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
  let _sb_maxHpGolem = (_sb_wlv >= 5) ? 350.0 : 260.0;
  let _isV2Guards = (Number(_sb_p.getInt("sb_base_outer_r") || 0) >= 120);

  for (let _k = _sb_alive; _k < _sb_roster.length; _k++) {
    let _post = _sb_posts[_k % _sb_posts.length];
    let _gx = _post[0];
    let _gz = _post[1];
    let _gyHint = (_post.length > 2) ? _post[2] : ((typeof _sb_queryBaseTerraceY === "function") ? _sb_queryBaseTerraceY(_sb_p, _gx, _gz, _sb_cy) : _sb_cy);
    let _gy = _gyHint;
    if (_isV2Guards && typeof _sb_snapNpcWalkablePos === "function") {
      let _snGs = _sb_snapNpcWalkablePos(_sb_overworld, _gx + 0.5, _gyHint, _gz + 0.5);
      _gx = Math.floor(_snGs.x);
      _gy = _snGs.y;
      _gz = Math.floor(_snGs.z);
    } else {
      _gy = Math.max(_gyHint - 1, _sb_findSurfaceY(_sb_overworld, _gx, _gz));
    }
    let _specR = _sb_roster[_k];
    let _etype = _specR.type;
    let _guard = _sb_overworld.createEntity(_etype);
    if (!_guard && _etype !== "minecraft:iron_golem") {
      _etype = "minecraft:iron_golem";
      _guard = _sb_overworld.createEntity(_etype);
    }
    if (_guard) {
      _guard.addTag("sb_base_guard");
      if (_specR.roleTag) _guard.addTag(_specR.roleTag);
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
        let _zhRole = _specR.zh || "§b[基地衛隊] 堡壘守衛";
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

  if (typeof _sb_kind === "string" && _sb_kind.indexOf("slot_upg:") === 0) {
    let _slotTarget = _sb_kind.substring(9);
    return (typeof _sb_upgradeBaseSlot === "function") ? Boolean(_sb_upgradeBaseSlot(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _slotTarget)) : false;
  }
  if (typeof _sb_kind === "string" && _sb_kind.indexOf("wall_dir:") === 0) {
    let _wDirTarget = _sb_kind.substring(9);
    return (typeof _sb_upgradeDirectionalWall === "function") ? Boolean(_sb_upgradeDirectionalWall(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _wDirTarget)) : false;
  }
  if (typeof _sb_kind === "string" && _sb_kind.indexOf("gate_dir:") === 0) {
    let _gDirTarget = _sb_kind.substring(9);
    return (typeof _sb_upgradeDirectionalGate === "function") ? Boolean(_sb_upgradeDirectionalGate(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _gDirTarget)) : false;
  }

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
    if (typeof _sb_upgradeCoreMonument === "function") {
      try { _sb_upgradeCoreMonument(_sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_wlvC); } catch (_eCm) {}
    }
    _sb_updateCoreBossbar(_sb_srv, _sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
    _sb_srv.tell("§b§l[基地升級完成] §f" + _sb_pname + " 將堡壘核心強化至 §eLv" + _sb_nextLv + "（血量上限 " + _sb_newMax + " HP 並已回滿）！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "wall_gate") {
    let _sb_wlv = Math.max(0, _sb_p.getInt("sb_wall_lv"));
    let _sb_clv = Math.max(1, _sb_p.getInt("sb_core_lv"));
    let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
    if (_sb_wlv >= 5) {
      _sb_pl.tell("§e[基地擴建] §f基地已達最高等級 Lv5（121×121 終極要塞包覆 4 座礦點＋4 座發射井台＋10 名禁衛）！");
      return false;
    }
    let _sb_nextW = _sb_wlv + 1;
    if (_sb_nextW >= 3 && (_sb_clv < _sb_wlv || _sb_glv < _sb_wlv)) {
      _sb_pl.tell("§c[前置條件未達] §f基地擴建 Lv" + _sb_nextW + " 需先將核心與城門皆升至 §eLv" + _sb_wlv + "§f！");
      return false;
    }
    _sb_p.putInt("sb_wall_lv", _sb_nextW);
    let _bDirsW = ["north", "east", "south", "west"];
    for (let _bwi = 0; _bwi < _bDirsW.length; _bwi++) {
      let _bwk = "sb_wall_lv_" + _bDirsW[_bwi];
      _sb_p.putInt(_bwk, Math.max(_sb_p.contains(_bwk) ? _sb_p.getInt(_bwk) : 0, _sb_nextW));
    }
    _sb_p.putInt("sb_wall_upgrade_grace_until", Number(_sb_srv.tickCount || 0) + 120);
    _sb_p.putInt("sb_last_wall_alert_n", 0);
    _sb_p.putInt("sb_last_wall_alert_s", 0);
    _sb_p.putInt("sb_last_wall_alert_e", 0);
    _sb_p.putInt("sb_last_wall_alert_w", 0);
    if (typeof _sb_buildBaseCompoundV2 === "function") {
      _sb_buildBaseCompoundV2(_sb_srv, _sb_overworld, _sb_p, _sb_nextW);
    }
    _sb_p.putBoolean("sb_fortress_ladders_built", true);
    if (_sb_nextW >= 2) _sb_p.putBoolean("sb_b1_built", true);
    _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
    _sb_syncAllGateHolograms(_sb_srv, _sb_overworld, _sb_p);
    if (_sb_nextW === 1) {
      _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地建設 Lv1] §f" + _sb_pname + " 已築起 §e多邊形半徑 32m 戰術防禦圈、5 大錯落機能翼樓與 4 座道路對齊防爆城門§f！");
    } else if (_sb_nextW === 2) {
      _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地升級 Lv2] §f" + _sb_pname + " 完成 §e半徑 40m 強化多邊形防線、二層中樞作戰室、外圍拒馬與 B1 地堡§f，增援 §a4 名衛隊§f，並開放工程師／醫護官／防具商 Lv1 與 §dB1 AE2 終端機房§f！");
    } else if (_sb_nextW === 3) {
      _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地擴建 Lv3] §f" + _sb_pname + " 完成 §e半徑 50m 重裝多邊形要塞＋停機坪與外圍鐵刺防線§f，擴編至 §66 名鑽石裝衛隊§f，並開放「§c重裝軍火官§f」與「§b防具商 Lv2§f」！");
    } else if (_sb_nextW === 4) {
      _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地擴建 Lv4] §f" + _sb_pname + " 完成 §e半徑 60m 加固堡壘、重載具機庫與 13×13 停機坪§f，擴編至 §68 名精銳衛隊＋鐵傀儡§f，並開放「§6軍武載具官§f」與「§6防具商 Lv3§f」！");
    } else {
      _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.0");
      _sb_srv.tell("§6§l[基地擴建 Lv5 終極要塞] §f" + _sb_pname + " 建成 §e半徑 70m 鋼鐵終極多邊形要塞（包覆 4 座礦點＋4 座 7×7 發射井台）§f，並部署 §c10 名地獄合金禁衛駐軍§f！");
    }
    let _sb_newR = _sb_getWallRadius(_sb_nextW);
    _sb_reserveBaseLayoutSlots(_sb_p, _sb_cx, _sb_cy, _sb_cz, _sb_newR);
    try {
      let _hqHalf = _sb_newR + 24;
      _sb_cls("com.starfall.bridge.StarfallStructurizeBridge").setHqProtectionBounds(
        _sb_cx - _hqHalf, _sb_cy - 24, _sb_cz - _hqHalf,
        _sb_cx + _hqHalf, _sb_cy + 128, _sb_cz + _hqHalf
      );
    } catch (_eHqProtU) {}
    _sb_clearPlayerBlockMarksInBox(_sb_p, _sb_cx - _sb_newR - 6, _sb_cy - 8, _sb_cz - _sb_newR - 6, _sb_cx + _sb_newR + 6, _sb_cy + 32, _sb_cz + _sb_newR + 6);
    if (typeof _sb_ensureBaseCbcTurrets === "function") {
      try { _sb_ensureBaseCbcTurrets(_sb_overworld, _sb_p); } catch (_eBaseCbcU) {}
    }
    if (_sb_p.getBoolean("sb_mffs_shield_built") && typeof _sb_resyncMffsDomeScale === "function") {
      try { _sb_resyncMffsDomeScale(_sb_overworld, _sb_p); } catch (_eResMffsW) {}
    }
    _sb_ensureQuartermaster(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    if (_sb_p.getInt("sb_gunsmith_lv") >= 1 || _sb_p.getBoolean("sb_gunsmith_unlocked")) _sb_ensureGunsmithNpc(_sb_srv, _sb_overworld, _sb_p, true);
    if (_sb_p.getBoolean("sb_engineer_unlocked")) _sb_ensureEngineer(_sb_srv, _sb_overworld, _sb_p, true);
    if (_sb_p.getBoolean("sb_vehicle_unlocked")) _sb_ensureVehicleDealer(_sb_srv, _sb_overworld, _sb_p, true);
    if (_sb_p.getBoolean("sb_tech_trader_unlocked")) _sb_ensureTechTrader(_sb_srv, _sb_overworld, _sb_p, true);
    if (_sb_p.getBoolean("sb_heavy_arms_unlocked")) _sb_ensureHeavyArms(_sb_srv, _sb_overworld, _sb_p, true);
    if (_sb_p.getBoolean("sb_medic_unlocked")) _sb_ensureMedicTrader(_sb_srv, _sb_overworld, _sb_p, true);
    if (_sb_p.getInt("sb_armorer_lv") >= 1) _sb_ensureArmorer(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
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
    let _bDirsG = ["north", "east", "south", "west"];
    for (let _bgi = 0; _bgi < _bDirsG.length; _bgi++) {
      let _bgk = "sb_gate_lv_" + _bDirsG[_bgi];
      _sb_p.putInt(_bgk, Math.max(_sb_p.contains(_bgk) ? _sb_p.getInt(_bgk) : 1, _sb_nextG));
    }
    _sb_applyGateTierToAllWalls(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_syncAllGateHolograms(_sb_srv, _sb_overworld, _sb_p);
    let _gDesc = { 2: "Lv2 強化鐵門（近距自動開關＋可右鍵）", 3: "Lv3 Oritech 科技滑動防爆門", 4: "Lv4 重裝強化科技防爆門＋最外圍門側鐵尖刺" }[_sb_nextG];
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 1.2");
    _sb_srv.tell("§b§l[城門階級升級] §f" + _sb_pname + " 將基地最外圍城門全面換裝為 §e" + _gDesc + "§f！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "army_upgrade") {
    let _sb_alv = Math.max(1, _sb_p.getInt("sb_army_lv"));
    if (_sb_alv >= 5) {
      _sb_pl.tell("§e[兵營軍備] §f基地軍備已達最高等級 Lv5 (地獄合金終極禁衛)！");
      return false;
    }
    let _sb_nextAr = _sb_alv + 1;
    _sb_p.putInt("sb_army_lv", _sb_nextAr);
    _sb_p.putInt("sb_slot_lv_armory", Math.max(_sb_p.getInt("sb_slot_lv_armory"), _sb_nextAr));
    if (typeof _sb_syncBaseSlotsJson === "function") _sb_syncBaseSlotsJson(_sb_p);
    let _newTlv = _sb_getTroopLevel(_sb_p);
    let _gearDescMap = {
      2: "PASGT 戰術防彈頭盔＋IOTV 防彈甲（每路出兵 3 名／上限 42）",
      3: "PASGT 戰術盔＋鑽石裝＆連弩（每路出兵 4 名／上限 58）",
      4: "Oritech 動力外骨骼裝甲＋推線鐵傀儡（每路出兵 5 名／上限 76）",
      5: "滿編地獄合金終極禁衛（每路出兵 6 名／上限 96）"
    };
    let _descAr = _gearDescMap[_newTlv] || ("Lv" + _newTlv);
    try {
      let _UUIDar = _sb_cls("java.util.UUID");
      let _owUuidAr = _sb_pl.uuid || _UUIDar.fromString("00000000-0000-4000-8000-535441524641");
      let _AABBar = _sb_cls("net.minecraft.world.phys.AABB");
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
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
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
    if (_sb_p.getBoolean("sb_ae2_unlocked")) {
      _sb_pl.tell("§e[B1設施] §fB1 自供電 AE2 合成終端機房已經建造完成！");
      return false;
    }
    if (!_sb_p.getBoolean("sb_b1_built") && typeof _sb_buildB1BunkerV2 === "function") {
      _sb_buildB1BunkerV2(_sb_srv, _sb_overworld, _sb_p, _sb_cx, _sb_cy, _sb_cz);
      _sb_p.putBoolean("sb_b1_built", true);
    }
    let _aeOk = _sb_buildB1AE2Room(_sb_srv, _sb_overworld, _sb_p);
    if (!_aeOk) return false;
    _sb_p.putInt("sb_ae2_lv", Math.max(1, _sb_p.getInt("sb_ae2_lv")));
    _sb_p.putInt("sb_slot_lv_b1_storage", Math.max(1, _sb_p.getInt("sb_slot_lv_b1_storage")));
    if (typeof _sb_syncBaseSlotsJson === "function") _sb_syncBaseSlotsJson(_sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sb_cx + " " + (_sb_cy - 6) + " " + (_sb_cz - 6) + " 1.0 1.1");
    _sb_srv.tell("§d§l[AE2 終端機房落成・第 1 階] §f" + _sb_pname + " 已在 §eB1 地下室北牆玻璃機房 (" + (_sb_cx - 2) + ", " + (_sb_cy - 5) + ", " + (_sb_cz - 6) + ") §f架設完畢！CS 商店購買升級時將自動協助扣除倉庫內材料！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "ae2_lv2" || _sb_kind === "ae2_lv3") {
    let _tgtAeLv = (_sb_kind === "ae2_lv3") ? 3 : 2;
    return (typeof _sb_upgradeAe2Tier === "function") ? Boolean(_sb_upgradeAe2Tier(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _tgtAeLv)) : false;
  }

  if (_sb_kind === "ct_drone_hangar") {
    return (typeof _sb_upgradeCelesTechDroneHangar === "function") ? Boolean(_sb_upgradeCelesTechDroneHangar(_sb_srv, _sb_overworld, _sb_p, _sb_pl)) : false;
  }

  if (_sb_kind === "ct_weather_shield") {
    return (typeof _sb_unlockCelesTechWeatherShield === "function") ? Boolean(_sb_unlockCelesTechWeatherShield(_sb_srv, _sb_overworld, _sb_p, _sb_pl)) : false;
  }

  if (_sb_kind === "ct_stellar_cannon") {
    return (typeof _sb_buildCelesTechStellarCannon === "function") ? Boolean(_sb_buildCelesTechStellarCannon(_sb_srv, _sb_overworld, _sb_p, _sb_pl)) : false;
  }

  if (_sb_kind === "ct_rocket_shipyard") {
    return (typeof _sb_buildCelesTechRocketShipyard === "function") ? Boolean(_sb_buildCelesTechRocketShipyard(_sb_srv, _sb_overworld, _sb_p, _sb_pl)) : false;
  }

  if (_sb_kind === "mffs_gate_shield") {
    return (typeof _sb_buildMffsGateShield === "function") ? Boolean(_sb_buildMffsGateShield(_sb_srv, _sb_overworld, _sb_p, _sb_pl)) : false;
  }

  if (_sb_kind === "security_minefield") {
    return (typeof _sb_buildSecurityMinefield === "function") ? Boolean(_sb_buildSecurityMinefield(_sb_srv, _sb_overworld, _sb_p, _sb_pl)) : false;
  }

  if (_sb_kind === "tech_emp_tower" || _sb_kind === "tech_refinery" || _sb_kind === "tech_biodome" || _sb_kind === "tech_artillery") {
    let _w2Ok = (typeof _sb_executeWave2TechUpgrade === "function") ? Boolean(_sb_executeWave2TechUpgrade(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_kind)) : false;
    if (_w2Ok) _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    return _w2Ok;
  }

  if (_sb_kind === "repair_all_base") {
    if (typeof _sb_cmdUnifiedBaseRepair === "function") {
      let _repAll = _sb_cmdUnifiedBaseRepair(_sb_srv, _sb_overworld, _sb_p, _sb_pl, false);
      return Boolean(_repAll && _repAll.repaired);
    }
    return false;
  }

  if (_sb_kind === "early_med_tent" || _sb_kind === "early_watch_radar" || _sb_kind === "early_barbed_ring" || _sb_kind === "early_ammo_bench") {
    return (typeof _sb_executeV0702Upgrade === "function") ? Boolean(_sb_executeV0702Upgrade(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_kind)) : false;
  }

  if (_sb_kind === "res_miner_yield" || _sb_kind === "res_turret_overclock" || _sb_kind === "res_guard_augments") {
    return (typeof _sb_cmdResearch === "function") ? Boolean(_sb_cmdResearch(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_kind, true)) : false;
  }

  if (_sb_kind === "hire_shieldman" || _sb_kind === "hire_crossbowman" || _sb_kind === "hire_bowman") {
    let _roleMap = {
      hire_shieldman: { role: "shieldman", entId: "easy_npc:humanoid", zh: "盾衛兵" },
      hire_crossbowman: { role: "crossbowman", entId: "easy_npc:humanoid", zh: "連弩兵" },
      hire_bowman: { role: "bowman", entId: "easy_npc:humanoid", zh: "弓箭手" }
    };
    let _rMeta = _roleMap[_sb_kind];
    let _curGuards = _sb_getPlayerHiredGuards(_sb_srv, _sb_overworld, _sb_pl);
    if (_curGuards.counts[_rMeta.role] >= 2) {
      _sb_pl.tell("§c[衛隊編制已滿] §f你的「" + _rMeta.zh + "」已達上限 §e2/2 名§f！（每種兵種上限 2 名，共最多 6 名，保留空間給無人機）");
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
    _sb_pl.tell("§a§l[衛隊報到] §f已招募 1 名「" + _rMeta.zh + "」（目前 §e" + _newCnt + "/2 名§f｜防Lv" + _pgTiers.armorLv + "/武Lv" + _pgTiers.weaponLv + "）！" + (_isLv1Rookie ? " §7(初始為菜兵裝備，可於司令官升級個人衛隊防裝＆武器)" : ""));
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
    if (_sb_plv >= 5) {
      _sb_pl.tell("§e[電力系統] §f基地電網已達最高階 Lv5（星核彭羅斯電網 5000 kW）！");
      return false;
    }
    let _sb_nextP = _sb_plv + 1;
    if (typeof _sb_buildPowerSubstationV2 === "function") {
      _sb_buildPowerSubstationV2(_sb_srv, _sb_overworld, _sb_p, _sb_nextP);
    }
    let _pSpecNew = _sb_getPowerSpec(_sb_nextP);
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _sb_p.getInt("sb_power_x") + " " + _sb_p.getInt("sb_power_y") + " " + _sb_p.getInt("sb_power_z") + " 1.0 1.2");
    _sb_srv.tell("§e§l[" + (_sb_plv === 0 ? "基地發電廠落成 Lv1" : ("電力系統升級 Lv" + _sb_nextP)) + "] §f" + _sb_pname + " 建成「§b" + _pSpecNew.label + " (" + _pSpecNew.kw + " kW)§f」，" + (_sb_plv === 0 ? "基地正式啟動供電！" : "基地增益與抗襲能力全面提升！"));
    if (typeof _sb_syncAe2PowerFeed === "function") {
      try { _sb_syncAe2PowerFeed(_sb_srv, _sb_overworld, _sb_p, true); } catch (_eAeFeed) {}
    }
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "armorer") {
    let _sb_curA = Math.max(0, _sb_p.getInt("sb_armorer_lv"));
    if (_sb_curA >= 3) {
      _sb_pl.tell("§e[防具商升級] §f頂級裝甲大師已達最高等級 Lv3！");
      return false;
    }
    let _sb_nextA = _sb_curA + 1;
    _sb_p.putInt("sb_armorer_lv", _sb_nextA);
    let _armA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "npc_armorer", -19, 0, -12)
      : { x: _sb_cx - 19, y: _sb_cy, z: _sb_cz - 12 };
    if (_sb_curA > 0) {
      try {
        let _sb_AABB = _sb_cls("net.minecraft.world.phys.AABB");
        let _sb_box = new _sb_AABB(_sb_cx - 40, _sb_cy - 12, _sb_cz - 40, _sb_cx + 40, _sb_cy + 18, _sb_cz + 40);
        let _sb_list = _sb_overworld.getEntitiesWithin(_sb_box);
        for (let _i = 0; _i < _sb_list.size(); _i++) {
          let _ent = _sb_list.get(_i);
          if (_ent && _ent.tags && _ent.tags.contains("sb_armorer")) {
            _ent.discard();
          }
        }
      } catch (_eDiscA) {}
    }
    _sb_ensureArmorer(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _armA.x + " " + _armA.y + " " + _armA.z + " 1.0 1.1");
    _sb_srv.tell("§9§l[防具商" + (_sb_curA === 0 ? "進駐" : "升級 Lv" + _sb_nextA) + "] §f" + _sb_pname + " 開放「§b" + (_sb_nextA === 1 ? "戰術防具商 Lv1（附魔鐵甲/PASGT/鑽石裝/噴射背包）" : (_sb_nextA === 2 ? "外骨骼防具師 Lv2（Oritech動力外骨骼/地獄合金）" : "頂級裝甲大師 Lv3（保護IV修補神裝/終極外骨骼鞘翅）")) + "」於軍械兵營翼樓 §e(" + _armA.x + ", " + _armA.z + ")§f！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "gunsmith") {
    let _gsCur = Math.max(0, _sb_p.getInt("sb_gunsmith_lv"));
    if (_gsCur === 0 && _sb_p.getBoolean("sb_gunsmith_unlocked")) _gsCur = 1;
    let _gsA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "npc_gunsmith", -15, 0, -12)
      : { x: _sb_cx - 15, y: _sb_cy, z: _sb_cz - 12 };
    if (_gsCur >= 3) {
      _sb_pl.tell("§e[戰術槍匠官] §f槍匠官已達滿階 §bLv3§f（位於軍械兵營翼樓 " + _gsA.x + ", " + _gsA.z + "）！");
      return false;
    }
    let _gsNext = _gsCur + 1;
    _sb_p.putInt("sb_gunsmith_lv", _gsNext);
    _sb_p.putBoolean("sb_gunsmith_unlocked", true);
    _sb_ensureGunsmithNpc(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.place master @a " + _gsA.x + " " + _gsA.y + " " + _gsA.z + " 1.0 1.1");
    _sb_srv.tell("§e§l[戰術槍匠官" + (_gsCur === 0 ? "進駐" : "升級 Lv" + _gsNext) + "] §f" + _sb_pname + " " + (_gsCur === 0 ? "招募了「[戰術槍匠官 Lv1]」（販售 Glock/UMP/M4A1/AK-47/M700・基礎瞄具・回收賣槍）" : ("將槍匠官強化至 §bLv" + _gsNext + "§f（解鎖更多進階步槍/連狙/機槍與高階配件）")) + " 於軍械翼樓 §e(" + _gsA.x + ", " + _gsA.z + ")§f！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "heavy_arms") {
    let _haA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "npc_heavy_arms", -20, 0, -15)
      : { x: _sb_cx - 20, y: _sb_cy, z: _sb_cz - 15 };
    let _zbA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "zone_b_armory", -17, 0, -14)
      : { x: _sb_cx - 17, y: _sb_cy, z: _sb_cz - 14 };
    if (_sb_p.getBoolean("sb_heavy_arms_unlocked")) {
      _sb_pl.tell("§e[新軍需官] §f重裝軍火官已經進駐軍械兵營翼樓 (" + _haA.x + ", " + _haA.z + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_heavy_arms_unlocked", true);
    _sb_ensureHeavyArms(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_srv.runCommandSilent("setblock " + (_zbA.x - 5) + " " + _zbA.y + " " + (_zbA.z - 1) + ' tacz:workbench_c[facing=east,half=lower]{BlockId:"tacz:attachment_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_zbA.x - 5) + " " + (_zbA.y + 1) + " " + (_zbA.z - 1) + ' tacz:workbench_c[facing=east,half=upper]{BlockId:"tacz:attachment_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_zbA.x - 5) + " " + _zbA.y + " " + _zbA.z + ' tacz:workbench_a[facing=east]{BlockId:"tacz:ammo_workbench"} replace');
    _sb_srv.runCommandSilent("playsound minecraft:entity.player.levelup master @a " + _haA.x + " " + _haA.y + " " + _haA.z + " 1.0 1.0");
    _sb_srv.tell("§c§l[新軍需官進駐] §f" + _sb_pname + " 解鎖了「[重裝軍火官]」(" + _haA.x + ", " + _haA.z + ")！販售 RPG-7/M249/M134/高階砲塔，軍械翼樓內附設§e「配件台＆彈藥台」§f！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "medic_trader") {
    let _maA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "npc_medic_trader", -19, 0, 16)
      : { x: _sb_cx - 19, y: _sb_cy, z: _sb_cz + 16 };
    if (_sb_p.getBoolean("sb_medic_unlocked")) {
      _sb_pl.tell("§e[新軍需官] §f戰地醫護補給官已經進駐西南醫療通訊翼樓 (" + _maA.x + ", " + _maA.z + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_medic_unlocked", true);
    _sb_ensureMedicTrader(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.celebrate master @a " + _maA.x + " " + _maA.y + " " + _maA.z + " 1.0 1.0");
    _sb_srv.tell("§a§l[新軍需官進駐] §f" + _sb_pname + " 解鎖了「[戰地醫護補給官]」(" + _maA.x + ", " + _maA.z + ")！可購買強化藥水、醫療包、金蘋果、不死圖騰、精巧背包與彈藥箱！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "engineer") {
    let _eaA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "npc_engineer", 18, 0, 12)
      : { x: _sb_cx + 18, y: _sb_cy, z: _sb_cz + 12 };
    let _zdA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "zone_d_hangar", 17, 0, 15)
      : { x: _sb_cx + 17, y: _sb_cy, z: _sb_cz + 15 };
    if (_sb_p.getBoolean("sb_engineer_unlocked")) {
      _sb_pl.tell("§e[NPC解鎖] §f基地工程師已經進駐重載具機庫區 (" + _eaA.x + ", " + _eaA.z + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_engineer_unlocked", true);
    _sb_ensureEngineer(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_clearVolumeAir(_sb_overworld, _zdA.x + 3, _zdA.x + 4, _zdA.z - 5, _zdA.z - 5, _zdA.y, _zdA.y + 2);
    _sb_srv.runCommandSilent("setblock " + (_zdA.x + 3) + " " + _zdA.y + " " + (_zdA.z - 5) + ' tacz:workbench_b[facing=south,part=foot]{BlockId:"tacz_turrets:turret_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_zdA.x + 4) + " " + _zdA.y + " " + (_zdA.z - 5) + ' tacz:workbench_b[facing=south,part=head]{BlockId:"tacz_turrets:turret_workbench"} replace');
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.celebrate master @a " + _eaA.x + " " + _eaA.y + " " + _eaA.z + " 1.0 1.0");
    _sb_srv.tell("§a§l[NPC 解鎖] §f" + _sb_pname + " 召喚了「[基地工程師]」(" + _eaA.x + ", " + _eaA.z + ")，並於機庫內 (" + (_zdA.x + 3) + ", " + (_zdA.z - 5) + ") 架設 2×1 §e「砲塔工作台」§f！販售深層鑽礦機、終界雷射臂、目標設計器與 Pipez 管線！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "tech_trader") {
    let _taA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "npc_tech_trader", 16, 0, -15)
      : { x: _sb_cx + 16, y: _sb_cy, z: _sb_cz - 15 };
    if (_sb_p.getBoolean("sb_tech_trader_unlocked")) {
      _sb_pl.tell("§e[NPC解鎖] §f科技物資商已經進駐東北反應爐變電區 (" + _taA.x + ", " + _taA.z + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_tech_trader_unlocked", true);
    _sb_ensureTechTrader(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.celebrate master @a " + _taA.x + " " + _taA.y + " " + _taA.z + " 1.0 1.0");
    _sb_srv.tell("§d§l[NPC 解鎖] §f" + _sb_pname + " 召喚了「[科技物資商] 戰略科技原料商」(" + _taA.x + ", " + _taA.z + ")！可購買鎳／鉑／生體鋼／電路／矽／AE2 元件！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
    return true;
  }

  if (_sb_kind === "vehicle") {
    let _vaA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "npc_vehicle_dealer", 18, 0, 20)
      : { x: _sb_cx + 18, y: _sb_cy, z: _sb_cz + 20 };
    let _zdV = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "zone_d_hangar", 21, 0, 18)
      : { x: _sb_cx + 21, y: _sb_cy, z: _sb_cz + 18 };
    let _hpA = (typeof _sb_getZoneAnchor === "function")
      ? _sb_getZoneAnchor(_sb_p, "helipad", -26, 0, 33)
      : { x: _sb_cx - 26, y: _sb_cy, z: _sb_cz + 33 };
    if (_sb_p.getBoolean("sb_vehicle_unlocked")) {
      _sb_pl.tell("§e[載具解鎖] §f13×13 停機坪與「軍武載具官」已部署於重載具整備區 (" + _vaA.x + ", " + _vaA.z + ")！");
      return false;
    }
    _sb_p.putBoolean("sb_vehicle_unlocked", true);
    let _isV2Hangar = (Number(_sb_p.getInt("sb_base_outer_r") || 0) >= 120 || _sb_p.getBoolean("sb_master_npcs_active"));
    if (_isV2Hangar) {
      if (typeof _sb_syncBaseSlotsJson === "function") _sb_syncBaseSlotsJson(_sb_p);
      if (Number(_sb_p.getInt("sb_wall_lv") || 0) < 2 && typeof _sb_hotSwapMasterBaseSlot === "function") {
        _sb_hotSwapMasterBaseSlot(_sb_srv, _sb_overworld, _sb_p, "airpad_radar", 2);
      }
      _sb_safeSetBlock(_sb_overworld, _zdV.x - 2, _zdV.y, _zdV.z + 1, "automobility:auto_mechanic_table", "minecraft:crafting_table");
      _sb_safeSetBlock(_sb_overworld, _zdV.x - 2, _zdV.y, _zdV.z + 2, "superbwarfare:charging_station", "minecraft:iron_block");
      _sb_safeSetBlock(_sb_overworld, _zdV.x - 2, _zdV.y, _zdV.z + 3, "fcp:rearm_station", "superbwarfare:ammo_box");
    } else {
      if (typeof _sb_buildHelipadV2 === "function") {
        let _hpY = (typeof _sb_sampleZonePadY === "function") ? _sb_sampleZonePadY(_sb_overworld, _hpA.x, _hpA.z, _hpA.y, 0) : _hpA.y;
        _sb_buildHelipadV2(_sb_overworld, _hpA.x, _hpY, _hpA.z, _sb_p);
      }
      _sb_safeSetBlock(_sb_overworld, _zdV.x - 5, _zdV.y, _zdV.z + 2, "automobility:auto_mechanic_table", "minecraft:crafting_table");
      _sb_safeSetBlock(_sb_overworld, _zdV.x - 5, _zdV.y, _zdV.z + 3, "superbwarfare:charging_station", "minecraft:iron_block");
      _sb_safeSetBlock(_sb_overworld, _zdV.x - 5, _zdV.y, _zdV.z + 4, "fcp:rearm_station", "superbwarfare:ammo_box");
    }
    _sb_ensureVehicleDealer(_sb_srv, _sb_overworld, _sb_p, true);
    _sb_srv.runCommandSilent("playsound minecraft:entity.villager.celebrate master @a " + _vaA.x + " " + _vaA.y + " " + _vaA.z + " 1.0 1.0");
    _sb_srv.tell("§6§l[載具整備區解鎖] §f" + _sb_pname + " 啟用 13×13 停機坪 (" + _hpA.x + ", " + _hpA.z + ")＆「[軍武載具官]」(" + _vaA.x + ", " + _vaA.z + ")！機庫西側設有自動造車台、SBW 充電站與載具整補站！");
    _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p, true);
    try { _sb_cls("com.starfall.bridge.StarfallVirtualEconomy").broadcastHudSync(_sb_srv); } catch (_eSyncW) {}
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
  _sb_ensureGunsmithNpc(_sb_srv, _sb_lvl, _sb_p, false);
}

function _sb_ensureTurretWorkbench(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_p.getBoolean("sb_engineer_unlocked")) return;
  let _zdT = (typeof _sb_getZoneAnchor === "function")
    ? _sb_getZoneAnchor(_sb_p, "zone_d_hangar", 17, 0, 15)
    : { x: _sb_p.getInt("sb_core_x") + 17, y: _sb_p.getInt("sb_core_y"), z: _sb_p.getInt("sb_core_z") + 15 };
  let _sb_fx = _zdT.x + 3;
  let _sb_hx = _zdT.x + 4;
  let _sb_ty = _zdT.y;
  let _sb_tz = _zdT.z - 5;
  try {
    let _sb_fBlk = String(_sb_lvl.getBlock(_sb_fx, _sb_ty, _sb_tz).id);
    let _sb_hBlk = String(_sb_lvl.getBlock(_sb_hx, _sb_ty, _sb_tz).id);
    let _sb_needsFix = (_sb_fBlk !== "tacz:workbench_b" || _sb_hBlk !== "tacz:workbench_b");
    if (!_sb_needsFix) {
      let _sb_Pos = _sb_cls("net.minecraft.core.BlockPos");
      let _sb_be = _sb_lvl.getBlockEntity(new _sb_Pos(_sb_fx, _sb_ty, _sb_tz));
      if (!_sb_be || typeof _sb_be.getId !== "function" || _sb_be.getId() == null) {
        _sb_needsFix = true;
      }
    }
    if (_sb_needsFix) {
      _sb_lvl.getBlock(_sb_fx, _sb_ty, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_hx, _sb_ty, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_fx, _sb_ty + 1, _sb_tz).set("minecraft:air");
      _sb_lvl.getBlock(_sb_hx, _sb_ty + 1, _sb_tz).set("minecraft:air");
      _sb_srv.runCommandSilent("setblock " + _sb_fx + " " + _sb_ty + " " + _sb_tz + ' tacz:workbench_b[facing=south,part=foot]{BlockId:"tacz_turrets:turret_workbench"} replace');
      _sb_srv.runCommandSilent("setblock " + _sb_hx + " " + _sb_ty + " " + _sb_tz + ' tacz:workbench_b[facing=south,part=head]{BlockId:"tacz_turrets:turret_workbench"} replace');
    }
  } catch (_eTwb) {}
}

function _sb_checkPerimeterWallBreach(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz, _sb_tick) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return;
  let _graceUntil = _sb_p.getInt("sb_wall_upgrade_grace_until");
  if (_graceUntil > 0 && Number(_sb_srv.tickCount || _sb_tick || 0) < _graceUntil) return;
  let _sb_r = _sb_getWallRadius(_sb_wlv);
  let _poly = (typeof _sb_getBasePolyProfile === "function") ? _sb_getBasePolyProfile(_sb_p, _sb_r) : null;
  let _ext = _poly ? _poly.maxExtent : _sb_r;
  let _anchors = (_poly && typeof _sb_getBasePolyCornerAnchors === "function") ? _sb_getBasePolyCornerAnchors(_poly) : [];
  let _sb_expectedWallId = _sb_wlv >= 4 ? "minecraft:polished_blackstone_bricks" : (_sb_wlv >= 3 ? "factory_blocks:hazard" : (_sb_wlv >= 2 ? "minecraft:deepslate_bricks" : "minecraft:polished_deepslate"));
  let _sidesMeta = {
    sb_last_wall_alert_n: { zh: "北側", first: null, miss: 0 },
    sb_last_wall_alert_s: { zh: "南側", first: null, miss: 0 },
    sb_last_wall_alert_w: { zh: "西側", first: null, miss: 0 },
    sb_last_wall_alert_e: { zh: "東側", first: null, miss: 0 }
  };
  let _gatesChk = _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _sb_wlv, _sb_p);
  let _isSkippedFeature = function (_dx, _dz) {
    let _wxS = _sb_cx + _dx;
    let _wzS = _sb_cz + _dz;
    for (let _gi = 0; _gi < _gatesChk.length; _gi++) {
      if (Math.hypot(_wxS - _gatesChk[_gi].gx, _wzS - _gatesChk[_gi].gz) <= 4.2) return true;
    }
    for (let _ai = 0; _ai < _anchors.length; _ai++) {
      if (Math.max(Math.abs(_dx - _anchors[_ai][0]), Math.abs(_dz - _anchors[_ai][1])) <= 3) return true;
    }
    return false;
  };
  for (let _dx = -_ext; _dx <= _ext; _dx++) {
    for (let _dz = -_ext; _dz <= _ext; _dz++) {
      let _onWall = _poly
        ? _sb_isOnBasePolyWall(_dx, _dz, _poly)
        : ((Math.abs(_dx) === _sb_r && Math.abs(_dz) <= _sb_r) || (Math.abs(_dz) === _sb_r && Math.abs(_dx) <= _sb_r));
      if (!_onWall || _isSkippedFeature(_dx, _dz)) continue;
      let _sideKey = (Math.abs(_dz) >= Math.abs(_dx))
        ? ((_dz < 0) ? "sb_last_wall_alert_n" : "sb_last_wall_alert_s")
        : ((_dx < 0) ? "sb_last_wall_alert_w" : "sb_last_wall_alert_e");
      let _lastA = _sb_p.getInt(_sideKey);
      if (_lastA > 0 && (_sb_tick - _lastA) < 200) continue;
      let _sm = _sidesMeta[_sideKey];
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _wyBase = (typeof _sb_queryBaseTerraceY === "function")
        ? _sb_queryBaseTerraceY(_sb_p, _wx, _wz, _sb_cy)
        : _sb_cy;
      let _id1 = String(_sb_lvl.getBlock(_wx, _wyBase + 1, _wz).id);
      let _id2 = String(_sb_lvl.getBlock(_wx, _wyBase + 2, _wz).id);
      let _air1 = (_id1 === "minecraft:air" || _id1 === "minecraft:cave_air");
      let _air2 = (_id2 === "minecraft:air" || _id2 === "minecraft:cave_air");
      if (_air1 && _air2) {
        if (_sm.miss < 12) {
          _sb_recordDamagedBlock(_sb_p, _wx, _wyBase + 1, _wz, _sb_expectedWallId);
          _sb_recordDamagedBlock(_sb_p, _wx, _wyBase + 2, _wz, _sb_expectedWallId);
          _sm.miss++;
          if (_sm.first == null) _sm.first = [_wx, _wyBase + 1, _wz];
        }
      }
    }
  }
  let _sideKeys = ["sb_last_wall_alert_n", "sb_last_wall_alert_s", "sb_last_wall_alert_w", "sb_last_wall_alert_e"];
  for (let _si = 0; _si < _sideKeys.length; _si++) {
    let _sk = _sideKeys[_si];
    let _sm = _sidesMeta[_sk];
    if (_sm.first != null) {
      _sb_p.putInt(_sk, _sb_tick);
      _sb_urgentActionBarUntilTick = Math.max(_sb_urgentActionBarUntilTick, Number(_sb_srv.tickCount || _sb_tick || 0) + 100);
      _sb_sendActionBarAll(_sb_srv, "§4§l⚠ 【" + _sm.zh + "城牆遭破壞】出現缺口 (" + _sm.first[0] + ", " + _sm.first[2] + ")，請按 R 搶修！");
      _sb_emitAlert(_sb_srv, _sb_p, "crit", "§4§l[" + _sm.zh + "城牆遭破壞！] §f" + _sm.zh + "防禦牆 §e(" + _sm.first[0] + ", " + _sm.first[2] + ") §f出現缺口，已標記全息補牆輪廓（按 R 一鍵搶修）！");
      _sb_srv.runCommandSilent("playsound minecraft:block.note_block.pling hostile @a " + _sm.first[0] + " " + _sm.first[1] + " " + _sm.first[2] + " 1.0 0.7");
    }
  }
}

function _sb_canPlayerOpenShopHere(_sb_p, _sb_pl, _cat) {
  if (!_sb_pl || (typeof _sb_pl.isCreative === "function" && _sb_pl.isCreative())) return true;
  let _c = String(_cat || "");
  if (_c === "base_upgrade") {
    return true;
  }
  if (!_sb_p) return false;
  let _px = Number(_sb_pl.x), _pz = Number(_sb_pl.z);
  let _cx = _sb_p.getInt("sb_core_x"), _cz = _sb_p.getInt("sb_core_z");
  let _wlv = Math.max(0, _sb_p.getInt("sb_wall_lv"));
  let _wallR = (_wlv >= 1) ? _sb_getWallRadius(_wlv) : 26;
  if (Math.abs(_px - _cx) <= (_wallR + 12) && Math.abs(_pz - _cz) <= (_wallR + 12)) {
    return true;
  }
  if (typeof _sb_findNearestFriendlyOutpost === "function") {
    let _opS = _sb_findNearestFriendlyOutpost(_sb_p, _sb_pl, 40);
    if (_opS && _opS.owner === "friendly" && _sb_p.getBoolean("sb_wf_built_" + _opS.idx)) {
      let _mLv = _sb_p.contains("sb_wf_main_lv_" + _opS.idx) ? _sb_p.getInt("sb_wf_main_lv_" + _opS.idx) : Number(_opS.mainLv || 0);
      if (_mLv >= 1) return true;
    }
  }
  return false;
}

ItemEvents.rightClicked(_sb_ev => {
  let _sb_cancelHook = false;
  for (let _hii = 0; _hii < _SB_HOOKS.itemRightClick.length; _hii++) {
    try {
      if (_SB_HOOKS.itemRightClick[_hii](_sb_ev) === false) {
        _sb_cancelHook = true;
        break;
      }
    } catch (_eHi) {}
  }
  if (_sb_cancelHook) {
    _sb_ev.cancel();
  }
});
ItemEvents.rightClicked("minecraft:echo_shard", _sb_ev => {
  try {
    if (!_sb_ev.item || !_sb_ev.player || !_sb_ev.server) return;
    let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
    let _cd = _sb_ev.item.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
    if (_cd && _cd.copyTag().getBoolean("sb_communicator") && typeof _sb_m5_openNativeTerminal === "function") {
      _sb_m5_openNativeTerminal(_sb_ev.server, _sb_ev.player, "tactical_phone", null, -1, {});
      _sb_ev.cancel();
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
          let _Stats = _sb_cls("net.minecraft.stats.Stats");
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

ItemEvents.foodEaten("starfall_bastion:ration_can", _sb_ev => {
  try {
    let _pl = _sb_ev.player;
    if (!_pl) return;
    if (_pl.health < _pl.maxHealth) {
      _pl.heal(2.0);
    }
    _pl.displayClientMessage(Component.literal("§a[野戰口糧] §f已補充高熱量戰地配給"), true);
  } catch (_eRat) {}
});

BlockEvents.rightClicked(_sb_ev => {
  let _sb_cancelCrop = false;
  try {
    let _pl = _sb_ev.player;
    if (!_pl || _pl.isCreative() || !_sb_ev.item || !_sb_ev.block) return;
    let _iid = String(_sb_ev.item.id || "");
    let _bid = String(_sb_ev.block.id || "");
    if (_iid === "minecraft:bone_meal" || _iid.endsWith("_hoe")
        || ((_bid === "minecraft:farmland" || _bid === "minecraft:dirt" || _bid === "minecraft:grass_block")
            && (_iid === "minecraft:wheat_seeds" || _iid === "minecraft:beetroot_seeds"
                || _iid === "minecraft:melon_seeds" || _iid === "minecraft:pumpkin_seeds"
                || _iid === "minecraft:carrot" || _iid === "minecraft:potato"))) {
      _sb_cancelCrop = true;
      if (typeof _pl.displayClientMessage === "function") {
        _pl.displayClientMessage(Component.literal("§e[野戰補給規則] §f1.0 版已取消種田與畜牧勞務，請從基地補給或戰利品箱免費領取軍用口糧罐頭！"), true);
      }
    }
  } catch (_eCrop) {}
  if (_sb_cancelCrop) {
    _sb_ev.cancel();
  }
});

function _sb_getPlayerReviveServer() {
  try {
    return _sb_cls("team.creative.playerrevive.server.PlayerReviveServer");
  } catch (_ePrs) {
    return null;
  }
}

function _sb_countFreeMainSlots(_sb_pl) {
  if (!_sb_pl || !_sb_pl.inventory) return 36;
  let _free = 0;
  try {
    for (let _s = 0; _s < 36; _s++) {
      let _st = _sb_pl.inventory.getItem(_s);
      if (!_st || _st.isEmpty()) _free++;
    }
  } catch (_eFs) {
    return 36;
  }
  return _free;
}

function _sb_clearBossbarsAndHostiles(_sb_srv, _sb_overworld, _sb_p, _sb_includeCitadel) {
  if (!_sb_srv) return;
  try {
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    for (let _s = 0; _s < 3; _s++) {
      let _eb = _cbe.get(_RL.parse("starfall:elite_" + _s));
      if (_eb) {
        _eb.removeAllPlayers();
        _cbe.remove(_eb);
      }
      _sb_activeBossSlots[_s] = false;
    }
    for (let _oi = 0; _oi < 24; _oi++) {
      _sb_removeOutpostCapBossbar(_sb_srv, _oi);
    }
    if (_sb_includeCitadel) {
      _sb_removeCitadelBossbar(_sb_srv);
    }
  } catch (_eCbClr) {}

  if (_sb_overworld && _sb_p) {
    try {
      let _cx = _sb_p.getInt("sb_core_x");
      let _cz = _sb_p.getInt("sb_core_z");
      let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
      let _box = new _AABB(_cx - 128, -64, _cz - 128, _cx + 128, 320, _cz + 128);
      let _ents = _sb_overworld.getEntitiesWithin(_box);
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e || _e.isRemoved()) continue;
        if (String(_e.type || "") === "minecraft:player") continue;
        if (_sb_isFriendlyDefender(_e)) continue;
        let _hasWaveTag = Boolean(_e.tags && (
          _e.tags.contains("sb_tri_mob") ||
          _e.tags.contains("sb_cap_defender") ||
          _e.tags.contains("sb_lane_enemy")
        ));
        if (!_sb_isHostileMob(_e) && !_hasWaveTag) continue;
        if (!_sb_includeCitadel && _e.tags && (
          _e.tags.contains("sb_citadel_guard") ||
          _e.tags.contains("sb_citadel_boss") ||
          _e.tags.contains("sb_citadel_aa") ||
          _e.tags.contains("sb_apex_boss")
        )) {
          continue;
        }
        _e.discard();
      }
    } catch (_eClrH) {}
  }

  if (_sb_includeCitadel) {
    let _tagsAll = [
      "sb_apex_boss", "sb_citadel_boss", "sb_citadel_guard", "sb_citadel_aa",
      "sb_lane_enemy", "sb_lane_friendly", "sb_cap_defender", "sb_tri_mob"
    ];
    for (let _ti = 0; _ti < _tagsAll.length; _ti++) {
      _sb_srv.runCommandSilent("kill @e[tag=" + _tagsAll[_ti] + "]");
    }
  }
}

function _sb_recoverAllPlayersToCore(_sb_srv, _sb_overworld, _sb_p, _sb_medicalFeeCopper) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _PRS = _sb_getPlayerReviveServer();
  let _Bridge = null;
  let _VE = null;
  try { _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge"); } catch (_eBr) {}
  try { _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy"); } catch (_eVe) {}
  let _fee = Math.max(0, Math.floor(Number(_sb_medicalFeeCopper || 0)));
  let _pls = _sb_srv.players;
  if (!_pls) return;
  for (let _pi = 0; _pi < _pls.size(); _pi++) {
    let _pl = _pls.get(_pi);
    if (!_pl || _pl.isSpectator()) continue;
    let _pd = _pl.persistentData;
    if (_pd) {
      _pd.putBoolean("sb_downed_notified", false);
      _pd.putInt("sb_bleed_shift_ticks", 0);
    }
    try {
      if (_PRS && _pl.isAlive() && Number(_pl.getHealth()) > 0 && _PRS.isBleeding(_pl)) {
        _PRS.revive(_pl);
      }
    } catch (_eRev) {}
    if (_fee > 0 && _Bridge) {
      if (_pd) _pd.putBoolean("sb_pending_medical_settle", false);
      try {
        let _bal = Number(_Bridge.queryPlayerCopper(_pl));
        let _pay = Math.min(_bal, _fee);
        if (_pay > 0 && Boolean(_Bridge.chargePlayerCopper(_pl, _pay))) {
          let _remFmt = _VE ? String(_VE.formatCoins(Number(_Bridge.queryPlayerCopper(_pl)))) : (String(_bal - _pay) + " 銅");
          _pl.tell("§e[戰術醫療費] §f已扣除 §b" + _pay + " 銅§f（剩餘：" + _remFmt + "）。");
        } else {
          _pl.tell("§e[戰術醫療費] §f餘額不足，已免除本次戰術醫療費。");
        }
      } catch (_eFee) {}
    }
    if (!_pl.isAlive() || Number(_pl.getHealth()) <= 0) {
      if (_pd) _pd.putBoolean("sb_pending_core_respawn", true);
    } else {
      try { _pl.stopRiding(); } catch (_eRid) {}
      try { _pl.clearFire(); } catch (_eFir) {}
      _sb_srv.runCommandSilent("effect clear " + String(_pl.scoreboardName));
      try { _pl.setHealth(Math.max(1.0, Number(_pl.getMaxHealth()))); } catch (_eHp) {}
      try { _pl.getFoodData().setFoodLevel(20); } catch (_eFd) {}
      _pl.teleportTo("minecraft:overworld", _cx + 0.5, _cy + 1.0, _cz + 3.0, 0.0, 0.0);
    }
    if (_VE) {
      try { _VE.sendHudSync(_pl); } catch (_eHs) {}
    }
  }
}

function _sb_resetBattleToDawn(_sb_srv, _sb_overworld, _sb_p, _sb_dayTime, _sb_reason) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  let _dawnTick = Math.floor(Math.max(0, Number(_sb_dayTime)) / 24000) * 24000 + 1000;
  _sb_p.putInt("sb_core_hp", _sb_p.getInt("sb_core_max_hp"));
  _sb_startWeatherDisaster(_sb_srv, _sb_overworld, _sb_p, "calm", 0, true);

  _sb_p.putInt("sb_night_budget_day", 0);
  _sb_p.putInt("sb_night_spawned", 0);
  _sb_p.putInt("sb_night_quota", 0);
  _sb_p.putInt("sb_night_peak_players", 1);
  _sb_p.putInt("sb_night_wave_idx", 0);
  _sb_p.putInt("sb_night_last_wave_tick", 0);
  _sb_p.putBoolean("sb_night_cleared_announced", false);
  _sb_p.putInt("sb_last_alert_day", -1);
  _sb_p.putInt("sb_last_heal_day", -1);
  _sb_p.putInt("sb_wall_upgrade_grace_until", Number(_sb_srv.tickCount || 0) + 120);
  _sb_p.putInt("sb_weather_roll_day", 0);
  _sb_p.putInt("sb_attack_dirs_day", 0);
  _sb_p.putString("sb_attack_dirs", "");
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_p.putInt("sb_power_hp", 100);
  if (_sb_p.getInt("sb_power_built_lv") > 0) {
    _sb_setPowerLamps(_sb_overworld, _sb_p, true);
  }
  _sb_p.putBoolean("sb_nuke_active", false);
  _sb_p.putInt("sb_nuke_countdown_sec", -1);
  _sb_p.putInt("sb_party_wipe_ticks", 0);
  _sb_p.putBoolean("sb_party_wipe_settled", false);

  _sb_clearBossbarsAndHostiles(_sb_srv, _sb_overworld, _sb_p, false);
  _sb_applyPrepPause(_sb_srv, _sb_overworld, _sb_p, _dawnTick);
  _sb_recoverAllPlayersToCore(_sb_srv, _sb_overworld, _sb_p, 0);

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  _sb_repairFortressGates(_sb_overworld, _cx, _cy, _cz, _sb_p.getInt("sb_wall_lv"));
  _sb_resetAllGateHp(_sb_srv, _sb_overworld, _sb_p);

  _sb_updateCoreBossbar(_sb_srv, _sb_p);
  try { _sb_updateThreatBossbar(_sb_srv, _sb_overworld, _sb_p); } catch (_eTb) {}
  _sb_lastHudKey = "";
  _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
  try {
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    _VE.broadcastHudSync(_sb_srv);
    _sb_updateBaseVaultDisplay(_sb_srv, _sb_overworld, _sb_p, true);
  } catch (_eVh) {}
}

function _sb_handleCoreZeroDefeat(_sb_srv, _sb_overworld, _sb_p, _sb_dayTime) {
  _sb_resetBattleToDawn(_sb_srv, _sb_overworld, _sb_p, _sb_dayTime, "core_zero");
  let _dayNum = Math.floor(Math.max(0, Number(_sb_dayTime)) / 24000) + 1;
  _sb_srv.tell("§c§l[核心防線重整] §f堡壘核心歸零！已退回第 " + _dayNum + " 天黎明備戰並清除周邊敵群、清空天候、修復城門、全體隊員回滿狀態傳回基地（§a建築與裝備完整保留§f）。");
}

function _sb_getCampaignPhase(_sb_p) {
  try {
    let _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    if (_Store) return Number(_Store.getPhase());
  } catch (_ePh) {}
  return (_sb_p && _sb_p.contains("sb_wf_phase")) ? Number(_sb_p.getInt("sb_wf_phase")) : 0;
}

function _sb_buildHqObjForWarfront(_sb_p) {
  let _cx = _sb_p ? _sb_p.getInt("sb_core_x") : 0;
  let _cy = _sb_p ? _sb_p.getInt("sb_core_y") : 64;
  let _cz = _sb_p ? _sb_p.getInt("sb_core_z") : 0;
  let _mode = (_sb_p && _sb_p.contains("sb_hq_mode")) ? String(_sb_p.getString("sb_hq_mode") || "plains") : "plains";
  let _wlv = _sb_p ? Math.max(0, _sb_p.getInt("sb_wall_lv")) : 0;
  let _rawGates = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _sb_p) : [];
  let _gates = [];
  if (Array.isArray(_rawGates)) {
    for (let _gi = 0; _gi < _rawGates.length; _gi++) {
      let _g = _rawGates[_gi];
      if (!_g) continue;
      let _gx = Number(_g.x !== undefined ? _g.x : _g.gx);
      let _gy = Number(_g.y !== undefined ? _g.y : (_g.gy !== undefined ? _g.gy : _cy));
      let _gz = Number(_g.z !== undefined ? _g.z : _g.gz);
      if (!isFinite(_gx) || !isFinite(_gz)) continue;
      _gates.push({
        id: String(_g.id || _g.dir || ("gate_" + _gi)),
        x: Math.round(_gx),
        y: Math.round(isFinite(_gy) ? _gy : _cy),
        z: Math.round(_gz),
        ux: Number(_g.ux || 0),
        uz: Number(_g.uz || 0)
      });
    }
  }
  if (_gates.length < 4) {
    let _rFb = (typeof _sb_getWallRadius === "function") ? Math.max(24, Number(_sb_getWallRadius(Math.max(1, _wlv)) || 24)) : 24;
    _gates = [
      { id: "N", x: _cx, y: _cy, z: _cz - _rFb, ux: 0, uz: -1 },
      { id: "E", x: _cx + _rFb, y: _cy, z: _cz, ux: 1, uz: 0 },
      { id: "S", x: _cx, y: _cy, z: _cz + _rFb, ux: 0, uz: 1 },
      { id: "W", x: _cx - _rFb, y: _cy, z: _cz, ux: -1, uz: 0 }
    ];
  }
  return { x: _cx, y: _cy, z: _cz, mode: _mode, wall_lv: _wlv, gates: _gates };
}

function _sb_pickCitadelPosInRing(_sb_lvl, _cx, _cz, _angleRad, _radiusOpt) {
  let _r = Math.max(1000, Math.min(1300, Math.round(Number(_radiusOpt || 1150))));
  let _ang = Number(_angleRad !== undefined ? _angleRad : (Math.PI * 0.25));
  let _tx = Math.round(_cx + Math.cos(_ang) * _r);
  let _tz = Math.round(_cz + Math.sin(_ang) * _r);
  let _ty = 64;
  try {
    let _Scanner = _sb_cls("com.starfall.bridge.StarfallNoiseScanner");
    if (_Scanner && _sb_lvl) {
      let _bestRaw = String(_Scanner.findBestSiteJson(_sb_lvl, _tx, _tz, 0, 120, 12, "plains") || "");
      if (_bestRaw && _bestRaw.charAt(0) === "{") {
        let _best = JSON.parse(_bestRaw);
        if (_best && _best.x !== undefined && Number(_best.surfaceKind) === 0) {
          let _bx = Math.round(Number(_best.x));
          let _bz = Math.round(Number(_best.z));
          let _distFromHq = Math.hypot(_bx - _cx, _bz - _cz);
          if (_distFromHq >= 1000 && _distFromHq <= 1300) {
            _tx = _bx;
            _tz = _bz;
            _ty = Math.max(63, Math.min(160, Math.round(Number(_best.y || 64))));
          }
        }
      }
      if (_ty === 64) {
        let _colRaw = String(_Scanner.sampleColumnJson(_sb_lvl, _tx, _tz) || "");
        if (_colRaw && _colRaw.charAt(0) === "{") {
          let _col = JSON.parse(_colRaw);
          if (_col && _col.worldSurfaceY !== undefined) _ty = Math.max(63, Math.min(160, Math.round(Number(_col.worldSurfaceY))));
        }
      }
    }
  } catch (_eCitRing) {}
  return { x: _tx, y: _ty, z: _tz, radius: 38 };
}

function _sb_broadcastReplaceWaypoints(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv) return;
  try {
    let _list = [];
    let _cx = _sb_p ? _sb_p.getInt("sb_core_x") : 0;
    let _cy = _sb_p ? _sb_p.getInt("sb_core_y") : 64;
    let _cz = _sb_p ? _sb_p.getInt("sb_core_z") : 0;
    _list.push({ origin: "base", id: "hq_core", x: _cx, y: _cy, z: _cz, name: "星殞主堡核心", symbol: "堡", color: "AQUA", vis: "GLOBAL", active: true, tpCmd: "" });
    let _Store = null;
    try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eS) {}
    let _phase = _Store ? Number(_Store.getPhase()) : 0;
    let _pregenReady = Boolean(!_sb_p || _sb_p.getBoolean("sb_boot_pregen_done"));
    if (_phase >= 1 && _pregenReady) {
      let _citX = _sb_p ? _sb_p.getInt("sb_citadel_x") : (_cx + 1150);
      let _citY = _sb_p ? _sb_p.getInt("sb_citadel_y") : 64;
      let _citZ = _sb_p ? _sb_p.getInt("sb_citadel_z") : _cz;
      _list.push({ origin: "citadel", id: "enemy_citadel", x: _citX, y: _citY, z: _citZ, name: "敵方異變主堡", symbol: "敵", color: "DARK_RED", vis: "GLOBAL", active: Boolean(!_sb_p || _sb_p.getBoolean("sb_citadel_alive")), tpCmd: "" });
    }
    if (_sb_srv.players) {
      for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
        let _pl = _sb_srv.players.get(_pi);
        if (_pl) _pl.sendData("sb_world_waypoints", { replace: true, waypoints: _list });
      }
    }
    if (_phase >= 1 && _pregenReady && typeof _sb_syncWorldWaypoints === "function") {
      _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
    }
  } catch (_eWpB) {}
}

function _sb_planPhase0Preview(_sb_srv, _sb_lvl, _sb_p, _keepCitadel) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return null;
  let _tPlanStart = Date.now();
  let _msContour = 0;
  let _msWf = 0;
  let _msPoi = 0;
  let _Store = null;
  let _Scanner = null;
  try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}
  try { _Scanner = _sb_cls("com.starfall.bridge.StarfallNoiseScanner"); } catch (_eSc) {}

  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  if (_Store) {
    _Store.loadOrInit(_sb_lvl);
    _Store.setPhase(0);
    if (!_Store.getScale()) _Store.setScale("standard");
    _Store.setDifficulty(String(_sb_p.getString("sb_difficulty") || "standard"));
  }
  _sb_p.putInt("sb_wf_phase", 0);

  let _scale = _Store ? String(_Store.getScale() || "standard") : "standard";
  let _seed = _sb_p.getInt("sb_wf_seed");
  if (_seed === 0) {
    _seed = Math.floor(Math.random() * 1000000) + 1337;
    _sb_p.putInt("sb_wf_seed", _seed);
  }

  let _citObj = null;
  if (_keepCitadel && _sb_p.contains("sb_citadel_x") && _sb_p.contains("sb_citadel_z")) {
    let _rxK = _sb_p.getInt("sb_citadel_x");
    let _rzK = _sb_p.getInt("sb_citadel_z");
    if (Math.hypot(_rxK - _cx, _rzK - _cz) >= 950) {
      _citObj = { x: _rxK, y: _sb_p.getInt("sb_citadel_y") || 64, z: _rzK, radius: 38 };
    }
  }
  if (!_citObj) {
    let _ang = ((_seed % 360) * Math.PI) / 180.0;
    let _rRing = 1040 + (_seed % 240);
    _citObj = _sb_pickCitadelPosInRing(_sb_lvl, _cx, _cz, _ang, _rRing);
    _sb_p.putInt("sb_citadel_x", _citObj.x);
    _sb_p.putInt("sb_citadel_y", _citObj.y);
    _sb_p.putInt("sb_citadel_z", _citObj.z);
  }

  if (_Scanner) {
    let _tC0 = Date.now();
    try { _Scanner.scanAndBroadcastContour(_sb_lvl, _cx, _cz, 16); } catch (_eCnt) {}
    _msContour = Date.now() - _tC0;
  }

  let _hqObj = _sb_buildHqObjForWarfront(_sb_p);
  let _topo = null;
  if (typeof _sb_wfPlanPreviewTopology === "function") {
    let _tWf0 = Date.now();
    try {
      _topo = _sb_wfPlanPreviewTopology(_sb_srv, _sb_lvl, _hqObj, _citObj, _scale, _seed);
    } catch (_ePlan) {
      console.warn("[StarfallBastion] _sb_wfPlanPreviewTopology error: " + _ePlan);
    }
    _msWf = Date.now() - _tWf0;
  }
  if (_topo && Array.isArray(_topo.nodes)) {
    let _tPoi0 = Date.now();
    let _topoUpdated = false;
    if (typeof _sb_assignMiningOutposts === "function") {
      let _hasMining = false;
      for (let _ni = 0; _ni < _topo.nodes.length; _ni++) {
        if (_topo.nodes[_ni] && _topo.nodes[_ni].is_mining) { _hasMining = true; break; }
      }
      if (!_hasMining) {
        _sb_assignMiningOutposts(_topo.nodes, _hqObj);
        _topoUpdated = true;
      }
    }
    if (typeof _sb_spawnFlankPoisPureNoise === "function" && (!Array.isArray(_topo.pois) || _topo.pois.length === 0)) {
      _sb_spawnFlankPoisPureNoise(_sb_srv, _sb_lvl, _sb_p, _topo);
      _topoUpdated = true;
    }
    if (_topoUpdated && _Store) {
      try { _Store.setTopologyJsonAndFlush(_sb_lvl, JSON.stringify(_topo)); } catch (_eFl) {}
    }
    _msPoi = Date.now() - _tPoi0;
  }
  if (_Store) {
    try { _Store.broadcastSandTableState(_sb_lvl); } catch (_eBcSt) {}
  }
  _sb_broadcastReplaceWaypoints(_sb_srv, _sb_lvl, _sb_p);
  console.info("[StarfallBastion] plan_ms total=" + (Date.now() - _tPlanStart) + " contour=" + _msContour + " wf=" + _msWf + " poi=" + _msPoi);
  return _topo;
}

function _sb_enterPhase0Setup(_sb_srv, _sb_lvl, _sb_p, _preferredModeOpt, _keepHq) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  _sb_ensureDefaults(_sb_p);
  try {
    let _StoreP0 = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    if (_StoreP0 && typeof _StoreP0.setLegacyMigrationBlocked === "function") _StoreP0.setLegacyMigrationBlocked(false);
  } catch (_eLegP0) {}
  _sb_p.putBoolean("sb_legacy_migration_required", false);
  _sb_p.putBoolean("sb_started", false);
  _sb_p.putBoolean("sb_paused", true);
  _sb_p.putBoolean("sb_wf_initial_built", false);
  _sb_p.putBoolean("sb_wf_v3_built", false);
  _sb_p.putBoolean("sb_boot_pregen_done", false);
  _sb_p.putBoolean("sb_pregen_lock_active", false);
  _sb_p.putInt("sb_wf_phase", 0);

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  if (!_keepHq || !_sb_p.getBoolean("sb_core_built")) {
    let _site = (typeof _sb_selectHqSite3Mode === "function")
      ? _sb_selectHqSite3Mode(_sb_lvl, _cx, _cz, _preferredModeOpt || "auto")
      : (typeof _sb_findPlainsSpawn === "function" ? _sb_findPlainsSpawn(_sb_lvl, _cx, _cz) : { x: _cx, y: 64, z: _cz, mode: "plains" });
    _cx = Math.round(Number(_site.x || _cx));
    _cy = Math.max(63, Math.round(Number(_site.y || 64)));
    _cz = Math.round(Number(_site.z || _cz));
    let _mode = String(_site.mode || "plains");
    _sb_p.putInt("sb_core_x", _cx);
    _sb_p.putInt("sb_core_y", _cy);
    _sb_p.putInt("sb_core_z", _cz);
    _sb_p.putString("sb_hq_mode", _mode);
    _sb_p.putInt("sb_power_x", _cx + 14);
    _sb_p.putInt("sb_power_y", _cy);
    _sb_p.putInt("sb_power_z", _cz - 22);
    _sb_p.putInt("sb_vault_x", _cx - 14);
    _sb_p.putInt("sb_vault_y", _cy);
    _sb_p.putInt("sb_vault_z", _cz + 5);
    _sb_srv.runCommandSilent("forceload add " + (_cx - 32) + " " + (_cz - 32) + " " + (_cx + 32) + " " + (_cz + 32));
    _sb_buildCoreMonument(_sb_lvl, _cx, _cy, _cz);
    _sb_srv.runCommandSilent("setworldspawn " + _cx + " " + _cy + " " + _cz);
    _sb_p.putBoolean("sb_core_built", true);
    if (typeof _sb_buildBaseCompoundV2 === "function") {
      _sb_buildBaseCompoundV2(_sb_srv, _sb_lvl, _sb_p, 0);
    }
    _sb_clearPlayerBlockMarksInBox(_sb_p, _cx - 28, _cy - 8, _cz - 28, _cx + 28, _cy + 32, _cz + 28);
    _sb_p.putBoolean("sb_starter_fortress_built", true);
    _sb_p.putBoolean("sb_fortress_ladders_built", true);
    _sb_p.putBoolean("sb_outpost_markers_built", true);
    _sb_ensureQuartermaster(_sb_srv, _sb_lvl, _sb_p);
    _sb_ensureCoreTerminal(_sb_srv, _sb_lvl, _sb_p);
    _sb_ensureBaseGuards(_sb_srv, _sb_lvl, _sb_p);
    _sb_p.putBoolean("sb_quartermaster_stall_built", true);
    _sb_p.putBoolean("sb_core_terminal_built", true);
  }

  _sb_applyPrepPause(_sb_srv, _sb_lvl, _sb_p, 1000);
  _sb_planPhase0Preview(_sb_srv, _sb_lvl, _sb_p, false);
  _sb_srv.tell("§b§l[Phase 0 戰區戰術預覽就緒] §f主堡已部署（§e" + String(_sb_p.getString("sb_hq_mode") || "plains") + " 模式§f，安全半徑 §a" + _sb_getPhase0LockRadius(_sb_p) + "m§f）。請右鍵指揮官沙盤切換規模／免費重骰（T1/T2/T3）並確認戰役啟動！");
  return true;
}

function _sb_armBootPregenState(_startPhase) {
  if (typeof _sb_bootPregenState === "object" && _sb_bootPregenState) {
    _sb_bootPregenState.phase = _startPhase || "chunky_start";
    _sb_bootPregenState.chunkyStartedTick = 0;
    _sb_bootPregenState.opIdx = 0;
    _sb_bootPregenState.flOpIdx = -1;
    _sb_bootPregenState.citadelFl = false;
    _sb_bootPregenState.citPrep = {};
    _sb_bootPregenState.opPrep = {};
    _sb_bootPregenState.roadCursor = { pass: 10, idx: 0 };
    _sb_bootPregenState.lastRoadTellTick = 0;
    _sb_bootPregenState.done = false;
  }
}

function _sb_confirmPhase1(_sb_srv, _sb_lvl, _sb_p, _pl, _syncImmediateOpt) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _Store = null;
  try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}

  let _cx = _sb_p.getInt("sb_core_x");
  let _cz = _sb_p.getInt("sb_core_z");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _rz = _sb_p.getInt("sb_citadel_z");

  _sb_p.putBoolean("sb_wf_v3_built", true);
  _sb_p.putBoolean("sb_wf_initial_built", true);
  _sb_p.putBoolean("sb_campaign_started", true);
  _sb_p.putBoolean("sb_boot_pregen_done", false);
  _sb_p.putInt("sb_wf_phase", 1);
  if (_Store) {
    _Store.setPhase(1);
    _Store.saveNow(_sb_lvl);
  }
  if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();

  // Ensure Flank POIs are planned into topology (preserving phase=1!)
  try {
    if (_Store) {
      let _rawT = String(_Store.getTopologyJson() || "");
      if (_rawT && _rawT.charAt(0) === "{") {
        let _topo = JSON.parse(_rawT);
        _topo.phase = 1;
        if (_topo && Array.isArray(_topo.nodes) && typeof _sb_spawnFlankPoisPureNoise === "function" && (!Array.isArray(_topo.pois) || _topo.pois.length === 0)) {
          _sb_spawnFlankPoisPureNoise(_sb_srv, _sb_lvl, _sb_p, _topo);
          _Store.setTopologyJsonAndFlush(_sb_lvl, JSON.stringify(_topo));
          if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();
        }
      }
    }
  } catch (_ePoiP1) {}

  if (_syncImmediateOpt === true) {
    let _tP1 = Date.now();
    _sb_armBootPregenState("cleanup");
    _sb_bootPregenState.done = true;

    _sb_srv.runCommandSilent("forceload add " + (_rx - 40) + " " + (_rz - 40) + " " + (_rx + 40) + " " + (_rz + 40));
    try {
      if (typeof _sb_ensureCitadel === "function") _sb_ensureCitadel(_sb_srv, _sb_lvl, _sb_p);
    } finally {
      _sb_srv.runCommandSilent("forceload remove " + (_rx - 40) + " " + (_rz - 40) + " " + (_rx + 40) + " " + (_rz + 40));
    }
    let _msCit = Date.now() - _tP1;
    let _tOps = Date.now();
    let _nOps = 0;
    if (typeof _sb_buildWarfrontOutpostList === "function" && typeof _sb_materializeWarfrontOutpost === "function") {
      let _ops = _sb_buildWarfrontOutpostList(_sb_p);
      for (let _oi = 0; _oi < _ops.length; _oi++) {
        let _op = _ops[_oi];
        if (!_op) continue;
        if (_op.owner === "friendly" || Math.hypot(_op.x - _cx, _op.z - _cz) <= 265.0) {
          try {
            _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _op, false, { deferRoadResync: true });
            _nOps++;
          } catch (_eMatOp) {}
        }
      }
    }
    let _msOps = Date.now() - _tOps;
    let _tRds = Date.now();
    if (typeof _sb_wfBuildAllRoads === "function") {
      try { _sb_wfBuildAllRoads(_sb_srv, _sb_lvl); } catch (_eRds) { console.warn("[StarfallBastion] _sb_wfBuildAllRoads error: " + _eRds); }
    }
    console.info("[StarfallBastion] phase1_sync_ms citadel=" + _msCit + " outposts=" + _msOps + "(" + _nOps + ") roads=" + (Date.now() - _tRds) + " total=" + (Date.now() - _tP1));
    _sb_p.putBoolean("sb_boot_pregen_done", true);
    _sb_p.putBoolean("sb_pregen_lock_active", false);
    if (typeof _sb_cmdStart === "function") _sb_cmdStart(_sb_srv, _sb_p);
  } else {
    // Non-blocking time-sliced build: keep campaign timer/convoys/airdrops & HQ lockdown paused until pregen 3/3 finishes!
    _sb_p.putBoolean("sb_pregen_lock_active", true);
    _sb_p.putBoolean("sb_started", false);
    _sb_p.putBoolean("sb_paused", true);
    _sb_armBootPregenState("chunky_start");
  }

  if (_Store) {
    _Store.setPhase(1);
    _Store.saveNow(_sb_lvl);
  }
  _sb_p.putInt("sb_wf_phase", 1);
  if (_Store) {
    try { _Store.broadcastSandTableState(_sb_lvl); } catch (_eStB1) {}
  }
  _sb_broadcastReplaceWaypoints(_sb_srv, _sb_lvl, _sb_p);
  if (_syncImmediateOpt === true) {
    _sb_srv.tell(_sb_tr("phase.confirm_phase1_sync", "§a§l[Phase 1 戰役正式展開] §f備戰邊界封鎖已解除！全戰線前哨站、側翼探索點與 3D 戰備公路已建置啟動！"));
  } else {
    _sb_srv.tell(_sb_tr("phase.confirm_phase1_sliced", "§b§l[戰區預載施工啟動] §f正在分批生成全戰區區塊、敵我哨站與 3D 戰備公路（施工期間凍結戰役計時／空投／車隊，100% 完工後自動解除封鎖開戰）！"));
  }
  return true;
}

function _sb_handleSandTableAction(_player, _termType, _actionId, _payloadJson, _outpostIdx, _bx, _by, _bz) {
  try {
    if (String(_termType || "") !== "sand_table") return;
    let _srv = _player ? _player.server : null;
    if (!_srv) return;
    let _lvl = _srv.overworld();
    if (!_lvl) return;
    let _p = _srv.persistentData;
    _sb_ensureDefaults(_p);

    let _req = {};
    try {
      if (_payloadJson && String(_payloadJson).charAt(0) === "{") _req = JSON.parse(String(_payloadJson));
    } catch (_eParse) {}
    let _arg0 = String(_req.arg0 !== undefined ? _req.arg0 : (_req.scale || _req.difficulty || ""));
    let _arg1 = String(_req.arg1 !== undefined ? _req.arg1 : "");
    let _act = String(_actionId || "").trim().toLowerCase();

    let _Store = null;
    try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}
    let _phase = _Store ? Number(_Store.getPhase()) : _sb_getCampaignPhase(_p);

    if (_act === "set_scale") {
      if (_phase !== 0) {
        if (_player) _player.tell(_sb_tr("phase.phase0_locked_scale", "§c[沙盤鎖定] §f戰役啟動後無法更改戰場規模（請透過 /bastion campaign reset 重置）。"));
        return;
      }
      let _sc = (String(_arg0 || "").trim().toLowerCase() === "full") ? "full" : "standard";
      if (_Store) {
        _Store.loadOrInit(_lvl);
        _Store.setScale(_sc);
      }
      let _planTopo = _sb_planPhase0Preview(_srv, _lvl, _p, true);
      console.info("[StarfallBastion] sand_table set_scale=" + _sc + " nodes=" + (_planTopo && Array.isArray(_planTopo.nodes) ? _planTopo.nodes.length : -1));
      if (_player) _player.tell("§b[指揮官沙盤] §f戰場規模已切換為：" + (_sc === "full" ? "§d全面戰場 (20–26 據點)" : "§a標準戰場 (14–18 據點)"));
    } else if (_act === "set_diff") {
      let _diffMap = { recruit: "relaxed", veteran: "standard", expert: "nightmare", hell: "apocalypse" };
      let _dNorm = _diffMap[_arg0.toLowerCase()] || _arg0.toLowerCase();
      _sb_cmdDiff(_srv, _p, _player, _dNorm);
    } else if (_act === "reroll_t1") {
      if (_phase !== 0) {
        if (_player) _player.tell(_sb_tr("phase.phase0_locked_t1", "§c[沙盤鎖定] §f僅 Phase 0 備戰預覽可免費重骰敵方主堡方位。"));
        return;
      }
      let _cx = _p.getInt("sb_core_x");
      let _cz = _p.getInt("sb_core_z");
      let _oldCitX = _p.getInt("sb_citadel_x");
      let _oldCitZ = _p.getInt("sb_citadel_z");
      let _oldAng = Math.atan2(_oldCitZ - _cz, _oldCitX - _cx);
      let _newAng = _oldAng + ((55 + Math.random() * 140) * Math.PI / 180.0);
      let _newR = 1040 + Math.random() * 230;
      let _citObj = _sb_pickCitadelPosInRing(_lvl, _cx, _cz, _newAng, _newR);
      _p.putInt("sb_citadel_x", _citObj.x);
      _p.putInt("sb_citadel_y", _citObj.y);
      _p.putInt("sb_citadel_z", _citObj.z);
      _p.putInt("sb_wf_seed", _p.getInt("sb_wf_seed") + 1013);
      _sb_planPhase0Preview(_srv, _lvl, _p, true);
      _srv.tell("§6[沙盤 T1 重骰（免費）] §f已更換敵方主堡方位至 (" + _citObj.x + ", " + _citObj.z + ")，距離基地 " + Math.round(Math.hypot(_citObj.x - _cx, _citObj.z - _cz)) + "m！");
    } else if (_act === "reroll_t2") {
      if (_phase !== 0) {
        if (_player) _player.tell(_sb_tr("phase.phase0_locked_t2", "§c[沙盤鎖定] §f僅 Phase 0 備戰預覽可免費重刷哨站佈局。"));
        return;
      }
      _p.putInt("sb_wf_seed", _p.getInt("sb_wf_seed") + 7919);
      _sb_planPhase0Preview(_srv, _lvl, _p, true);
      _srv.tell("§6[沙盤 T2 重骰（免費）] §f已保持基地與敵方主堡座標並重刷全戰線哨站、礦場前哨與預覽公路！");
    } else if (_act === "reroll_t3") {
      if (_phase !== 0) {
        if (_player) _player.tell(_sb_tr("phase.phase0_relocate_tip", "§c[沙盤提示] §fPhase 1 期間請使用 /bastion relocate 進行熱搬遷。"));
        return;
      }
      _sb_relocateCampaign(_srv, _lvl, _p, _player, 0);
    } else if (_act === "confirm_phase1") {
      if (_phase >= 1) return;
      _sb_confirmPhase1(_srv, _lvl, _p, _player);
    } else if (_act === "widen_edge" || _act === "widen_lane" || _act === "inspect_damaged") {
      if (typeof _sb_wfHandleSandTableRoadAction === "function") {
        _sb_wfHandleSandTableRoadAction(_srv, _lvl, _player, _act, _arg0, _arg1);
      } else if (_player) {
        _player.tell("§e[戰線公路系統] §f道路擴寬／損毀檢視模組載入中...");
      }
    } else if (_act === "ping_node") {
      let _targetX = _p.getInt("sb_core_x");
      let _targetY = _p.getInt("sb_core_y");
      let _targetZ = _p.getInt("sb_core_z");
      let _label = "戰術標記點";
      if (_arg0 === "citadel") {
        _targetX = _p.getInt("sb_citadel_x");
        _targetY = _p.getInt("sb_citadel_y") || 68;
        _targetZ = _p.getInt("sb_citadel_z");
        _label = "敵方異變主堡";
      } else if (_Store) {
        let _nodes = _Store.getNodesSnapshot();
        let _idx = parseInt(_arg0, 10);
        if (_nodes && !isNaN(_idx) && _idx >= 0 && _idx < _nodes.size()) {
          let _nd = _nodes.get(_idx);
          if (_nd) {
            _targetX = Number(_nd.x);
            _targetY = Number(_nd.y || 68);
            _targetZ = Number(_nd.z);
            _label = String(_nd.code || _nd.name || ("OP" + (_idx + 1)));
          }
        }
      }
      _srv.runCommandSilent("particle minecraft:end_rod " + (_targetX + 0.5) + " " + (_targetY + 4.0) + " " + (_targetZ + 0.5) + " 0.5 6.0 0.5 0.02 40 force");
      _srv.tell("§b[沙盤戰術標記] §f" + (_player ? _player.scoreboardName : "指揮部") + " 標記了「§e" + _label + "§f」(" + Math.round(_targetX) + ", " + Math.round(_targetZ) + ")！");
    }
  } catch (_eSand) {
    console.warn("[StarfallBastion] sand_table handler error: " + _eSand);
  }
}

var _sb_sandTableKubeBound = false;
function _sb_bindSandTableKubeHandler() {
  if (_sb_sandTableKubeBound) return;
  try {
    if (typeof _SB_TERMINAL_HANDLERS === "object" && _SB_TERMINAL_HANDLERS) {
      _SB_TERMINAL_HANDLERS["sand_table:widen_edge"] = function (_s, _l, _p, _pl, _r) {
        if (typeof _sb_wfHandleSandTableRoadAction === "function") {
          _sb_wfHandleSandTableRoadAction(_s, _l, _pl, "widen_edge", String((_r && _r.arg0) || ""), String((_r && _r.arg1) || ""));
        }
      };
    }
    let _TR = _sb_cls("com.starfall.bridge.StarfallTerminalRouter");
    if (_TR && typeof _TR.registerKubeHandler === "function") {
      _TR.registerKubeHandler("sand_table", _sb_handleSandTableAction);
      _sb_sandTableKubeBound = true;
    }
  } catch (_eBindSt) {}
}

function _sb_resetCampaignForReplay(_sb_srv, _sb_overworld, _sb_p, _sb_target, _skipCitadelImmediate) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return false;
  try {
    let _StoreClrL = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    if (_StoreClrL && typeof _StoreClrL.setLegacyMigrationBlocked === "function") _StoreClrL.setLegacyMigrationBlocked(false);
  } catch (_eLegR) {}
  _sb_p.putBoolean("sb_legacy_migration_required", false);
  _sb_p.putBoolean("sb_victory", false);
  _sb_p.putBoolean("sb_started", false);
  _sb_p.putBoolean("sb_paused", true);
  _sb_p.putBoolean("sb_empty_paused", false);
  _sb_p.putInt("sb_frozen_daytime", 1000);
  _sb_p.putBoolean("sb_citadel_alive", true);
  _sb_p.putBoolean("sb_citadel_link_unlocked", false);
  _sb_p.putBoolean("sb_citadel_barrier_down", false);
  _sb_p.putBoolean("sb_citadel_outer_shield_on", false);
  _sb_p.putBoolean("sb_citadel_inner_shield_on", false);
  _sb_p.putBoolean("sb_mffs_shield_built", false);
  _sb_p.putInt("sb_mffs_lv", 0);
  _sb_p.putInt("sb_mffs_shield_hp", 0);
  _sb_p.putBoolean("sb_mffs_field_on", false);
  try {
    let _BridgeLinkR = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BridgeLinkR && typeof _BridgeLinkR.setCitadelLinkUnlocked === "function") {
      _BridgeLinkR.setCitadelLinkUnlocked(false);
    }
  } catch (_eBrLnkR) {}
  _sb_p.putBoolean("sb_nuke_active", false);
  _sb_p.putInt("sb_nuke_countdown_sec", -1);
  _sb_p.putInt("sb_core_hp", _sb_p.getInt("sb_core_max_hp"));
  _sb_p.putInt("sb_last_stage_announced", 1);
  _sb_p.putInt("sb_weather_events_triggered", 0);
  _sb_p.putInt("sb_aa_interceptions", 0);
  _sb_p.putInt("sb_party_wipe_ticks", 0);
  _sb_p.putBoolean("sb_party_wipe_settled", false);
  _sb_p.putInt("sb_campaign_reset_req_tick", 0);

  _sb_p.putInt("sb_night_budget_day", 0);
  _sb_p.putInt("sb_night_spawned", 0);
  _sb_p.putInt("sb_night_quota", 0);
  _sb_p.putInt("sb_night_peak_players", 1);
  _sb_p.putInt("sb_night_wave_idx", 0);
  _sb_p.putInt("sb_night_last_wave_tick", 0);
  _sb_p.putBoolean("sb_night_cleared_announced", false);
  _sb_p.putInt("sb_last_alert_day", -1);
  _sb_p.putInt("sb_last_heal_day", -1);
  _sb_p.putInt("sb_wall_upgrade_grace_until", Number(_sb_srv.tickCount || 0) + 120);
  _sb_p.putInt("sb_weather_roll_day", 0);
  _sb_p.putInt("sb_attack_dirs_day", 0);
  _sb_p.putString("sb_attack_dirs", "");
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_p.putInt("sb_power_hp", 100);
  if (_sb_p.getInt("sb_power_built_lv") > 0) {
    _sb_setPowerLamps(_sb_overworld, _sb_p, true);
  }

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  _sb_p.putBoolean("sb_citadel_built", false);
  _sb_p.putInt("sb_citadel_version", 0);
  _sb_p.putBoolean("sb_citadel_garrison_spawned", false);
  _sb_p.putInt("sb_citadel_turret_dead_mask", 0);
  _sb_p.putInt("sb_citadel_reinforce_waves", 0);
  _sb_p.putInt("sb_citadel_turret_shots", 0);
  _sb_p.putInt("sb_citadel_last_reinforce_tick", 0);
  _sb_p.putInt("sb_citadel_last_shield_msg", 0);
  _sb_p.putBoolean("sb_citadel_aa_offline_msg", false);
  _sb_p.putInt("sb_citadel_boss_phase", 1);
  _sb_p.putInt("sb_citadel_last_emp_tick", 0);

  try {
    let _CbcR = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge");
    if (_CbcR) _CbcR.despawnAllCbcTurrets(_sb_overworld, _sb_p);
  } catch (_eCbcReset) {}

  try {
    let _wfKeys = _sb_p.getAllKeys().toArray();
    for (let _wki = 0; _wki < _wfKeys.length; _wki++) {
      let _wk = String(_wfKeys[_wki]);
      if (_wk.startsWith("sb_wf_") || _wk.startsWith("sb_wfy_") || _wk.startsWith("sb_cbc_") || _wk.startsWith("sb_flank_poi_") || _wk.startsWith("sb_poi_") || _wk.startsWith("sb_op_crate_")) _sb_p.remove(_wk);
    }
  } catch (_eWkr) {}
  if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();
  _sb_p.putString("sb_cbc_turrets_json", "[]");
  _sb_p.putInt("sb_cbc_shots_total", 0);
  _sb_p.putInt("sb_cbc_blocked_player_ops", 0);
  if (typeof _sb_invalidateCbcTurretsCache === "function") _sb_invalidateCbcTurretsCache();
  _sb_p.putString("sb_wf_coords_json", "");
  _sb_p.putInt("sb_wf_seed", Math.floor(Math.random() * 900000) + 1000);
  _sb_p.putInt("sb_wf_resupply_ops", 0);
  _sb_p.putInt("sb_wf_last_wave_tick", 0);
  _sb_p.putBoolean("sb_wf_initial_built", false);
  _sb_p.putBoolean("sb_wf_v3_built", false);
  _sb_p.putBoolean("sb_boot_pregen_done", false);
  _sb_p.putBoolean("sb_pregen_lock_active", false);
  _sb_p.putInt("sb_wf_phase", 0);
  _sb_wfSegmentCache = { worldKey: "", segs: {}, waypointsByLane: {}, colsByLane: {}, stuckByUuid: {} };
  if (typeof _sb_bootPregenState === "object" && _sb_bootPregenState) {
    _sb_bootPregenState.phase = "cleanup";
    _sb_bootPregenState.done = true;
  }
  try {
    _sb_srv.runCommandSilent("chunky cancel");
    _sb_srv.runCommandSilent("chunky confirm");
  } catch (_eChkRst) {}

  try {
    let _StoreR = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    if (_StoreR) {
      _StoreR.resetAll(_sb_overworld, 5);
      _StoreR.clearVaultBoxes();
      _StoreR.clearChunkPassMasks();
    }
  } catch (_eStR) {}
  try {
    let _LogBrR = _sb_cls("com.starfall.bridge.StarfallLogisticsBridge");
    if (_LogBrR) _LogBrR.despawnPhysicalConvoyUnits(_sb_overworld);
  } catch (_eDespCR) {}
  _sb_p.putString("sb_convoy_state_json", "[]");
  _sb_p.putString("sb_convoys_json", "[]");
  _sb_p.putString("sb_arch_deco_boxes_json", "{}");
  _sb_p.putString("sb_base_terraces_json", "[]");
  _sb_p.putString("sb_base_polygon_json", "[]");
  _sb_p.putString("sb_sally_ports_json", "[]");
  _sb_p.putString("sb_patrol_waypoints_json", "{}");
  try {
    let _MffsClrR = _sb_cls("com.starfall.bridge.StarfallMffsFilterHelper");
    if (_MffsClrR) _MffsClrR.clearCitadelForceFieldZones();
  } catch (_eMffsR) {}
  try {
    let _MechClrR = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
    if (_MechClrR) _MechClrR.clearAllInDimension(_sb_overworld);
  } catch (_eMechR) {}
  try {
    let _FortDataR = _sb_cls("com.starfall.bridge.StarfallCorridorBridge$FortSitesSavedData");
    let _fsdR = _FortDataR ? _FortDataR.get(_sb_overworld) : null;
    if (_fsdR) {
      _fsdR.sites.clear();
      _fsdR.posToSite.clear();
      _fsdR.destroyedTacticalBlocks.clear();
      _fsdR.setDirty();
    }
  } catch (_eFsdR) {}
  try {
    let _PBDataR = _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData");
    if (_PBDataR) _PBDataR.clearInBox(_sb_srv, -30000000, -64, -30000000, 30000000, 320, 30000000);
  } catch (_ePbR) {}

  let _tResetStart = Date.now();
  _sb_startWeatherDisaster(_sb_srv, _sb_overworld, _sb_p, "calm", 0, true);
  _sb_clearBossbarsAndHostiles(_sb_srv, _sb_overworld, _sb_p, true);
  let _tHqStart = Date.now();
  if (typeof _sb_resetHqToStarterT0 === "function") {
    _sb_resetHqToStarterT0(_sb_srv, _sb_overworld, _sb_p);
  } else {
    _sb_repairFortressGates(_sb_overworld, _cx, _cy, _cz, _sb_p.getInt("sb_wall_lv"));
    _sb_resetAllGateHp(_sb_srv, _sb_overworld, _sb_p);
  }
  let _msHq = Date.now() - _tHqStart;
  _sb_overworld.setDayTime(1000);
  _sb_recoverAllPlayersToCore(_sb_srv, _sb_overworld, _sb_p, 0);

  let _tPhase0Start = Date.now();
  _sb_enterPhase0Setup(_sb_srv, _sb_overworld, _sb_p, null, true);
  let _msPhase0 = Date.now() - _tPhase0Start;
  console.info("[StarfallBastion] reset_ms hq=" + _msHq + " phase0=" + _msPhase0 + " tail=" + (Date.now() - _tResetStart));

  _sb_updateCoreBossbar(_sb_srv, _sb_p);
  try { _sb_updateThreatBossbar(_sb_srv, _sb_overworld, _sb_p); } catch (_eTbR) {}
  _sb_lastHudKey = "";
  _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
  try {
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    _VE.broadcastHudSync(_sb_srv);
    _sb_updateBaseVaultDisplay(_sb_srv, _sb_overworld, _sb_p, true);
  } catch (_eVhR) {}

  _sb_srv.tell("§a§l[戰役已重置 -> Phase 0] §f戰役已重置為 Day 1 Phase 0 戰略預覽！請於指揮官沙盤選規模／重骰並確認啟動！");
  return true;
}

function _sb_relocateCampaign(_sb_srv, _sb_overworld, _sb_p, _sb_target, _stepSeedOffset) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return false;
  _sb_ensureDefaults(_sb_p);

  // Step 1: Pause battle, cancel Chunky, and wait briefly for Chunky isRunning() == false
  _sb_p.putBoolean("sb_paused", true);
  _sb_p.putBoolean("sb_started", false);
  try {
    _sb_srv.runCommandSilent("chunky cancel");
    _sb_srv.runCommandSilent("chunky confirm");
    for (let _wi = 0; _wi < 12; _wi++) {
      let _running = _sb_isChunkyRunningOverworld();
      if (_running !== true) break;
      try { java.lang.Thread.sleep(50); } catch (_eSl) { break; }
    }
  } catch (_eChkC) {}

  // Step 2: Purge all old forceload chunks & reset StarfallWarfrontStore (schema v5)
  _sb_srv.runCommandSilent("forceload remove all");
  try {
    let _StoreRel = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
    if (_StoreRel) {
      _StoreRel.resetAll(_sb_overworld, 5);
      _StoreRel.clearVaultBoxes();
      _StoreRel.clearChunkPassMasks();
    }
  } catch (_eStRel) {}

  // Step 3: Discard tagged combat/convoy entities, despawn physical convoys, reset convoy state, clear CBC/MFFS & Create mechanisms
  _sb_clearBossbarsAndHostiles(_sb_srv, _sb_overworld, _sb_p, true);
  try {
    let _tagsDrop = ["sb_lane_friendly", "sb_lane_enemy", "sb_cap_defender", "sb_base_guard", "sb_hvt_boss", "sb_hvt_guard", "sb_convoy_unit", "sb_ai_convoy", "sb_tri_mob", "sb_tactical_ai", "sb_poi_guard", "sb_citadel_boss", "sb_citadel_garrison", "sb_officer_npc", "sb_quartermaster", "sb_ambient_crew", "sb_hired_guard", "sb_support_mech"];
    let _toDiscard = [];
    for (let _ent of _sb_overworld.getAllEntities()) {
      if (!_ent) continue;
      let _matched = false;
      try {
        if (_ent.persistentData && _ent.persistentData.getBoolean("sb_officer_npc")) _matched = true;
      } catch (_ePdN) {}
      if (!_matched && _ent.tags) {
        for (let _ti = 0; _ti < _tagsDrop.length; _ti++) {
          if (_ent.tags.contains(_tagsDrop[_ti])) { _matched = true; break; }
        }
        if (!_matched) {
          for (let _tg of _ent.tags) {
            let _ts = String(_tg);
            if (_ts.indexOf("sb_lane_") === 0 || _ts.indexOf("sb_hvt_") === 0 || _ts.indexOf("sb_convoy_") === 0) {
              _matched = true;
              break;
            }
          }
        }
      }
      if (_matched) _toDiscard.push(_ent);
    }
    for (let _di = 0; _di < _toDiscard.length; _di++) {
      try { _toDiscard[_di].ejectPassengers(); _toDiscard[_di].discard(); } catch (_eDsc) {}
    }
  } catch (_eEntWipe) {}
  try {
    let _LogBr = _sb_cls("com.starfall.bridge.StarfallLogisticsBridge");
    if (_LogBr) _LogBr.despawnPhysicalConvoyUnits(_sb_overworld);
  } catch (_eDespConv) {}
  _sb_p.putString("sb_convoy_state_json", "[]");
  _sb_p.putString("sb_convoys_json", "[]");
  _sb_p.putString("sb_arch_deco_boxes_json", "{}");
  _sb_p.putString("sb_base_terraces_json", "[]");
  _sb_p.putString("sb_base_polygon_json", "[]");
  _sb_p.putString("sb_sally_ports_json", "[]");
  _sb_p.putString("sb_patrol_waypoints_json", "{}");
  try {
    let _CbcRel = _sb_cls("com.starfall.bridge.StarfallCbcTurretBridge");
    if (_CbcRel) {
      _CbcRel.despawnAllCbcTurrets(_sb_overworld, _sb_p);
      try { if (typeof _CbcRel.despawnAllPlayerMgs === "function") _CbcRel.despawnAllPlayerMgs(_sb_overworld, _sb_p); } catch (_eMgDesp) {}
    }
  } catch (_eCbcRel) {}
  try {
    let _MffsRel = _sb_cls("com.starfall.bridge.StarfallMffsFilterHelper");
    if (_MffsRel) _MffsRel.clearCitadelForceFieldZones();
  } catch (_eMffsRel) {}
  try {
    let _MechRel = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
    if (_MechRel) _MechRel.clearAllInDimension(_sb_overworld);
  } catch (_eMechRel) {}

  // Step 4: Clear FortSitesSavedData & StarfallPlayerBlocksSavedData
  try {
    let _FortData = _sb_cls("com.starfall.bridge.StarfallCorridorBridge$FortSitesSavedData");
    let _fsd = _FortData ? _FortData.get(_sb_overworld) : null;
    if (_fsd) {
      _fsd.sites.clear();
      _fsd.posToSite.clear();
      _fsd.destroyedTacticalBlocks.clear();
      _fsd.setDirty();
    }
  } catch (_eFsdClr) {}
  try {
    let _PBData = _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData");
    if (_PBData) _PBData.clearInBox(_sb_srv, -30000000, -64, -30000000, 30000000, 320, 30000000);
  } catch (_ePbClr) {}

  // Reset per-campaign keys on server persistentData
  let _oldX = _sb_p.getInt("sb_core_x");
  let _oldZ = _sb_p.getInt("sb_core_z");
  let _relocMin = _sb_getDistCfg("campaignRelocateMin", 4200);
  let _relocSpan = Math.max(0, _sb_getDistCfg("campaignRelocateSpan", 700));
  let _relocDist = _relocMin + Math.floor(Math.random() * (_relocSpan + 1));
  let _relocBearing = (((_sb_p.getInt("sb_relocate_count") + 1) * 73) % 360) * Math.PI / 180.0;
  let _targetX = Math.round(_oldX + Math.cos(_relocBearing) * _relocDist);
  let _targetZ = Math.round(_oldZ + Math.sin(_relocBearing) * _relocDist);

  _sb_p.putInt("sb_core_x", _targetX);
  _sb_p.putInt("sb_core_y", 64);
  _sb_p.putInt("sb_core_z", _targetZ);
  _sb_p.putString("sb_hq_mode", "plains");
  _sb_p.putInt("sb_core_lv", 1);
  _sb_p.putInt("sb_core_max_hp", 1000);
  _sb_p.putInt("sb_core_hp", 1000);
  _sb_p.putInt("sb_wall_lv", 0);
  _sb_p.putInt("sb_base_outer_r", (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(0) : 24);
  _sb_p.putInt("sb_gate_lv", 1);
  _sb_p.putInt("sb_army_lv", 1);
  _sb_p.putInt("sb_qm_lv", 1);
  _sb_p.putInt("sb_turret_lv", 0);
  _sb_p.putInt("sb_power_lv", 0);
  _sb_p.putInt("sb_power_built_lv", 0);
  _sb_p.putInt("sb_power_x", _targetX + 18);
  _sb_p.putInt("sb_power_y", 64);
  _sb_p.putInt("sb_power_z", _targetZ - 13);
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_p.putBoolean("sb_vault_built", false);
  _sb_p.putBoolean("sb_b1_built", false);
  _sb_p.putBoolean("sb_core_built", false);
  _sb_p.putBoolean("sb_core_terminal_built", false);
  _sb_p.putBoolean("sb_starter_fortress_built", false);
  _sb_p.putBoolean("sb_fortress_ladders_built", false);
  _sb_p.putBoolean("sb_quartermaster_stall_built", false);
  _sb_p.putBoolean("sb_outpost_markers_built", false);
  _sb_p.putBoolean("sb_citadel_alive", true);
  _sb_p.putBoolean("sb_citadel_built", false);
  _sb_p.putBoolean("sb_citadel_link_unlocked", false);
  _sb_p.putBoolean("sb_victory", false);
  _sb_p.putBoolean("sb_mffs_shield_built", false);
  _sb_p.putBoolean("sb_mffs_field_on", false);
  _sb_p.putBoolean("sb_citadel_outer_shield_on", false);
  _sb_p.putBoolean("sb_citadel_inner_shield_on", false);
  _sb_p.putString("sb_player_blocks_json", "{}");
  _sb_p.putString("sb_batteries_json", "[]");
  _sb_p.putString("sb_mg_emplacements_json", "[]");
  _sb_p.putString("sb_base_layout_json", "{}");
  _sb_p.putString("sb_base_zones_json", "{}");
  _sb_p.putString("sb_base_gates_json", "[]");
  _sb_p.putString("sb_base_terraces_json", "[]");
  _sb_p.putString("sb_base_polygon_json", "[]");
  _sb_p.putString("sb_sally_ports_json", "[]");
  _sb_p.putString("sb_patrol_waypoints_json", "{}");
  _sb_p.putString("sb_arch_deco_boxes_json", "{}");
  _sb_p.putString("sb_citadel_pylon_hp_json", JSON.stringify({ "6": 2, "7": 2, "8": 2, "9": 2 }));

  try {
    let _allKeys = _sb_p.getAllKeys().toArray();
    for (let _ki = 0; _ki < _allKeys.length; _ki++) {
      let _k = String(_allKeys[_ki]);
      if (_k.startsWith("sb_ore_") || _k.startsWith("sb_poi_") || _k.startsWith("sb_rig_") || _k.startsWith("sb_miner_") || _k.startsWith("sb_wg_") || _k.startsWith("sb_wf_") || _k.startsWith("sb_wfy_") || _k.startsWith("sb_cbc_") || _k.startsWith("sb_flank_poi_") || _k.startsWith("sb_op_crate_")) {
        _sb_p.remove(_k);
      }
    }
  } catch (_eRelClr) {}
  if (typeof _sb_invalidateWarfrontCaches === "function") _sb_invalidateWarfrontCaches();
  _sb_p.putString("sb_cbc_turrets_json", "[]");
  _sb_p.putInt("sb_cbc_shots_total", 0);
  _sb_p.putInt("sb_cbc_blocked_player_ops", 0);
  if (typeof _sb_invalidateCbcTurretsCache === "function") _sb_invalidateCbcTurretsCache();
  _sb_p.putInt("sb_wf_seed", Math.floor(Math.random() * 900000) + 2000 + Number(_stepSeedOffset || 0));

  // Step 5: Scan & build new HQ +4000..+5000m away in Phase 0
  _sb_enterPhase0Setup(_sb_srv, _sb_overworld, _sb_p, null, false);
  let _newX = _sb_p.getInt("sb_core_x");
  let _newY = _sb_p.getInt("sb_core_y");
  let _newZ = _sb_p.getInt("sb_core_z");

  // Step 6 & 7: Increment sb_relocate_count, overwrite worldspawn + ServerPlayer.setRespawnPosition, and teleport players
  let _relocCnt = _sb_p.getInt("sb_relocate_count") + 1;
  _sb_p.putInt("sb_relocate_count", _relocCnt);
  _sb_p.putInt("sb_relocate_req_tick", 0);
  _sb_srv.runCommandSilent("setworldspawn " + _newX + " " + _newY + " " + _newZ);
  _sb_overworld.setDayTime(1000);
  _sb_repairFortressGates(_sb_overworld, _newX, _newY, _newZ, _sb_p.getInt("sb_wall_lv"));
  _sb_resetAllGateHp(_sb_srv, _sb_overworld, _sb_p);
  try {
    let _BP = _sb_cls("net.minecraft.core.BlockPos");
    let _newPos = new _BP(_newX, _newY, _newZ);
    if (_sb_srv.players) {
      for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
        let _pl = _sb_srv.players.get(_pi);
        if (!_pl) continue;
        try { _pl.stopRiding(); } catch (_eSrR) {}
        if (typeof _pl.setRespawnPosition === "function") {
          _pl.setRespawnPosition(_sb_overworld.dimension(), _newPos, 0.0, true, false);
        }
        if (_pl.persistentData) _pl.persistentData.putInt("sb_last_relocate_count", _relocCnt);
        _pl.teleportTo("minecraft:overworld", _newX + 0.5, _newY + 1.0, _newZ + 3.0, 0.0, 0.0);
      }
    }
  } catch (_eTpRel) {}

  _sb_p.putBoolean("sb_boot_pregen_done", false);
  _sb_armBootPregenState("cleanup");
  if (typeof _sb_bootPregenState === "object" && _sb_bootPregenState) {
    _sb_bootPregenState.done = true;
  }

  // Step 8: Broadcast { replace: true } sb_world_waypoints + HUD refresh
  _sb_broadcastReplaceWaypoints(_sb_srv, _sb_overworld, _sb_p);
  _sb_updateCoreBossbar(_sb_srv, _sb_p);
  _sb_lastHudKey = "";
  _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
  _sb_srv.tell("§b§l[熱搬遷完成 #" + _relocCnt + "] §f已原子遷建至新戰區 (" + _newX + ", " + _newY + ", " + _newZ + ")（距離 +" + Math.round(Math.hypot(_newX - _oldX, _newZ - _oldZ)) + "m），進入 Phase 0 戰略沙盤預覽！");
  return true;
}

function _sb_countActiveSurvivalPlayers(_sb_srv) {
  if (!_sb_srv || !_sb_srv.players) return 0;
  let _cnt = 0;
  for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
    let _pl = _sb_srv.players.get(_pi);
    if (!_pl || _pl.isCreative() || _pl.isSpectator()) continue;
    _cnt++;
  }
  return _cnt;
}

function _sb_trySoloSelfRevive(_sb_srv, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_pl) return false;
  let _PRS = _sb_getPlayerReviveServer();
  if (!_PRS || !_PRS.isBleeding(_sb_pl)) {
    _sb_pl.tell("§e[自救注射器] §f你目前未處於倒地瀕死狀態。");
    return false;
  }
  if (_sb_countActiveSurvivalPlayers(_sb_srv) > 1) {
    _sb_pl.tell("§e[自救提示] §f多人連線中請由隊友救援或使用 §b/bastion ransom " + String(_sb_pl.scoreboardName) + "§f！");
    return false;
  }
  let _tickNow = Number(_sb_srv.tickCount);
  let _pd = _sb_pl.persistentData;
  let _lastSr = _pd ? _pd.getInt("sb_last_selfrevive_tick") : 0;
  if (_lastSr > 0 && (_tickNow - _lastSr) < 600) {
    let _remS = Math.ceil((600 - (_tickNow - _lastSr)) / 20);
    _sb_pl.tell("§c[緊急自救冷卻中] §f還需等待 §e" + _remS + " 秒§f才能再次使用緊急自救！");
    return false;
  }

  let _usedKit = _sb_consumePlayerItem(_sb_pl, "superbwarfare:medical_kit", 1);
  let _paidCopper = 0;
  let _Bridge = null;
  let _VE = null;
  try { _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge"); } catch (_eBrS) {}
  try { _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy"); } catch (_eVeS) {}
  if (!_usedKit && _Bridge) {
    try {
      let _bal = Number(_Bridge.queryPlayerCopper(_sb_pl));
      let _pay = Math.min(_bal, 15);
      if (_pay > 0 && Boolean(_Bridge.chargePlayerCopper(_sb_pl, _pay))) {
        _paidCopper = _pay;
      }
    } catch (_eSrPay) {}
  }

  _PRS.revive(_sb_pl);
  if (typeof _sb_applyReviveGrace === "function") {
    _sb_applyReviveGrace(_sb_srv, _sb_srv.overworld(), _sb_p, _sb_pl, false);
  } else {
    try {
      if (Number(_sb_pl.getHealth()) < 10.0) _sb_pl.setHealth(10.0);
      let _MEI = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _ME = _sb_cls("net.minecraft.world.effect.MobEffects");
      _sb_pl.addEffect(new _MEI(_ME.DAMAGE_RESISTANCE, 100, 3, false, true));
    } catch (_eSrFx) {}
  }
  if (_pd) {
    _pd.putInt("sb_last_selfrevive_tick", _tickNow);
    _pd.putBoolean("sb_downed_notified", false);
    _pd.putInt("sb_bleed_shift_ticks", 0);
  }
  if (_VE) {
    try { _VE.sendHudSync(_sb_pl); } catch (_eHsS) {}
  }
  let _costDesc = _usedKit ? "消耗 1x 戰地醫療包" : (_paidCopper > 0 ? ("扣除 " + _paidCopper + " 銅緊急診療費") : "緊急賒帳免扣費");
  _sb_pl.tell("§a§l[單人緊急自救成功] §f已使用腎上腺素注射器恢復行動力（" + _costDesc + "，獲得 5 秒抗性 IV＋吸收護盾＋再生保護）！");
  return true;
}

function _sb_tryRansomTeammate(_sb_srv, _sb_p, _sb_payer, _sb_targetName) {
  if (!_sb_srv || !_sb_payer) return false;
  let _PRS = _sb_getPlayerReviveServer();
  if (!_PRS) return false;
  let _tName = String(_sb_targetName || "").trim();
  if (!_tName) {
    _sb_payer.tell("§c用法：/bastion ransom <隊友ID>");
    return false;
  }
  let _tgt = _sb_srv.playerList.getPlayerByName(_tName);
  if (!_tgt) {
    _sb_payer.tell("§c[救援失敗] §f找不到在線玩家「" + _tName + "」。");
    return false;
  }
  if (_PRS.isBleeding(_sb_payer) || !_sb_payer.isAlive()) {
    _sb_payer.tell("§c[救援失敗] §f你自己目前重傷倒地，無法支付救援費用。");
    return false;
  }
  if (!_PRS.isBleeding(_tgt)) {
    _sb_payer.tell("§e[救援提示] §f玩家「" + String(_tgt.scoreboardName) + "」目前未倒地。");
    return false;
  }

  let _charged = false;
  let _haveFmt = "0 銅";
  try {
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    _charged = Boolean(_Bridge.chargePlayerCopper(_sb_payer, 20));
    if (!_charged) {
      _haveFmt = String(_VE.formatCoins(Number(_Bridge.queryPlayerCopper(_sb_payer))));
    } else {
      _VE.sendHudSync(_sb_payer);
      if (_sb_srv.overworld()) _sb_updateBaseVaultDisplay(_sb_srv, _sb_srv.overworld(), _sb_p, true);
    }
  } catch (_eRan) {}

  if (!_charged) {
    _sb_payer.tell("§c[信用幣不足] §f支付戰場緊急救援需 §e20 銅§f（2 鐵幣），目前餘額：" + _haveFmt + "。");
    return false;
  }

  _PRS.revive(_tgt);
  let _revGrace = null;
  if (typeof _sb_applyReviveGrace === "function") {
    _revGrace = _sb_applyReviveGrace(_sb_srv, _sb_srv.overworld(), _sb_p, _tgt, true);
  } else {
    try {
      if (Number(_tgt.getHealth()) < 10.0) _tgt.setHealth(10.0);
      let _MEI = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _ME = _sb_cls("net.minecraft.world.effect.MobEffects");
      _tgt.addEffect(new _MEI(_ME.DAMAGE_RESISTANCE, 100, 3, false, true));
    } catch (_eRanFx) {}
  }
  if (_tgt.persistentData) {
    _tgt.persistentData.putBoolean("sb_downed_notified", false);
    _tgt.persistentData.putInt("sb_bleed_shift_ticks", 0);
  }
  let _shockHint = (_revGrace && _revGrace.pushed > 0) ? ("・醫療衝擊波擊退 " + _revGrace.pushed + " 敵") : "";
  _sb_srv.tell("§a§l[戰場緊急救援] §f" + String(_sb_payer.scoreboardName) + " 支付 §e20 銅§f 呼叫醫療無人機拉起了 §b" + String(_tgt.scoreboardName) + "§f（5 秒護盾保護" + _shockHint + "）！");
  return true;
}

function _sb_triggerPartyWipeSettlement(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  if (_sb_p.getBoolean("sb_party_wipe_settled")) return;
  _sb_p.putBoolean("sb_party_wipe_settled", true);
  _sb_p.putInt("sb_party_wipe_ticks", 0);
  _sb_recoverAllPlayersToCore(_sb_srv, _sb_overworld, _sb_p, 20);
  _sb_srv.tell("§c§l[全隊緊急醫療撤離] §f全體作戰人員已撤回基地核心（醫療費最高 20 銅，§a天數與戰局持續推進、建築與裝備完整保留§f；僅核心歸零會重置至黎明）。");
}

function _sb_tickDownedAndPartyWipe(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  let _PRS = _sb_getPlayerReviveServer();
  let _pls = _sb_srv.players;
  if (!_pls || _pls.size() === 0) {
    _sb_p.putInt("sb_party_wipe_ticks", 0);
    return;
  }

  let _activeCount = _sb_countActiveSurvivalPlayers(_sb_srv);
  if (_sb_tick % 5 === 0 && _PRS) {
    for (let _pi = 0; _pi < _pls.size(); _pi++) {
      let _pl = _pls.get(_pi);
      if (!_pl || _pl.isCreative() || _pl.isSpectator()) continue;
      let _pd = _pl.persistentData;
      if (!_pd) continue;
      let _isBleed = false;
      try { _isBleed = Boolean(_PRS.isBleeding(_pl)); } catch (_eB) {}
      if (_isBleed) {
        if (!_pd.getBoolean("sb_downed_notified")) {
          _pd.putBoolean("sb_downed_notified", true);
          _pd.putInt("sb_bleed_shift_ticks", 0);
          let _pname = String(_pl.scoreboardName);
          if (_activeCount <= 1) {
            _pl.tell("§c§l[倒地急救] §f你已重傷倒地！長按 Shift 2 秒可使用緊急自救注射器，或緩慢爬行進入掩體！");
          } else {
            _sb_srv.tell("§c§l[隊友倒地] §f" + _pname + " 重傷倒地！請靠近右鍵救援（Shift+右鍵可扛回戰壕掩體再急救）！");
          }
        }
        if (_activeCount <= 1) {
          if (_pl.isShiftKeyDown()) {
            let _st = _pd.getInt("sb_bleed_shift_ticks") + 5;
            if (_st >= 40) {
              _pd.putInt("sb_bleed_shift_ticks", 0);
              _sb_trySoloSelfRevive(_sb_srv, _sb_p, _pl);
            } else {
              _pd.putInt("sb_bleed_shift_ticks", _st);
            }
          } else if (_pd.getInt("sb_bleed_shift_ticks") !== 0) {
            _pd.putInt("sb_bleed_shift_ticks", 0);
          }
        }
      } else if (_pd.getBoolean("sb_downed_notified")) {
        _pd.putBoolean("sb_downed_notified", false);
        _pd.putInt("sb_bleed_shift_ticks", 0);
      }
    }
  }

  if (_sb_tick % 20 !== 0) return;
  if (!_sb_p.getBoolean("sb_started") || _sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) {
    _sb_p.putInt("sb_party_wipe_ticks", 0);
    return;
  }

  let _activePls = [];
  for (let _pi = 0; _pi < _pls.size(); _pi++) {
    let _pl = _pls.get(_pi);
    if (!_pl || _pl.isCreative() || _pl.isSpectator()) continue;
    _activePls.push(_pl);
  }
  if (_activePls.length === 0) {
    _sb_p.putInt("sb_party_wipe_ticks", 0);
    return;
  }

  let _incap = 0;
  let _deadCnt = 0;
  let _anySelfReviving = false;
  for (let _ai = 0; _ai < _activePls.length; _ai++) {
    let _apl = _activePls[_ai];
    let _isDead = (!_apl.isAlive() || Number(_apl.getHealth()) <= 0);
    let _isBl = false;
    if (!_isDead && _PRS) {
      try {
        _isBl = Boolean(_PRS.isBleeding(_apl));
        if (_isBl) {
          let _blObj = _PRS.getBleeding(_apl);
          if (_blObj && typeof _blObj.isSelfReviving === "function" && _blObj.isSelfReviving()) {
            _anySelfReviving = true;
          }
        }
      } catch (_eBl2) {}
    }
    if (_isDead) _deadCnt++;
    if (_isDead || _isBl) _incap++;
  }

  if (_deadCnt === 0 && _incap < _activePls.length) {
    if (_sb_p.getBoolean("sb_party_wipe_settled")) {
      _sb_p.putBoolean("sb_party_wipe_settled", false);
    }
  }

  if (_sb_p.getBoolean("sb_party_wipe_settled")) {
    _sb_p.putInt("sb_party_wipe_ticks", 0);
    return;
  }

  if (_activePls.length === 1) {
    if (_deadCnt === 1) {
      _sb_triggerPartyWipeSettlement(_sb_srv, _sb_overworld, _sb_p);
    } else {
      _sb_p.putInt("sb_party_wipe_ticks", 0);
    }
  } else {
    if (_incap === _activePls.length) {
      if (_deadCnt === _activePls.length) {
        _sb_triggerPartyWipeSettlement(_sb_srv, _sb_overworld, _sb_p);
      } else if (!_anySelfReviving) {
        let _wipeT = _sb_p.getInt("sb_party_wipe_ticks") + 20;
        if (_wipeT >= 100) {
          _sb_triggerPartyWipeSettlement(_sb_srv, _sb_overworld, _sb_p);
        } else {
          _sb_p.putInt("sb_party_wipe_ticks", _wipeT);
        }
      }
    } else {
      _sb_p.putInt("sb_party_wipe_ticks", 0);
    }
  }
}

var _sb_bootPregenState = {
  phase: "chunky_start",
  chunkyStartedTick: 0,
  opIdx: 0,
  flOpIdx: -1,
  citadelFl: false,
  citPrep: {},
  opPrep: {},
  roadCursor: { pass: 10, idx: 0 },
  lastRoadTellTick: 0,
  done: false
};

function _sb_isChunkyRunningOverworld() {
  try {
    let _CP = _sb_cls("org.popcraft.chunky.ChunkyProvider");
    let _chunky = _CP.get();
    if (_chunky && typeof _chunky.getApi === "function") {
      let _api = _chunky.getApi();
      if (_api && typeof _api.isRunning === "function") {
        return Boolean(_api.isRunning("minecraft:overworld"));
      }
    }
  } catch (_eChk) {}
  return null;
}

function _sb_areAllPregenTargetsBuilt(_sb_p) {
  if (!_sb_p) return false;
  if (!_sb_p.getBoolean("sb_citadel_built") || _sb_p.getInt("sb_citadel_version") < 3) return false;
  if (typeof _sb_buildWarfrontOutpostList === "function") {
    let _opsChk = _sb_buildWarfrontOutpostList(_sb_p);
    for (let _ci = 0; _ci < _opsChk.length; _ci++) {
      let _opC = _opsChk[_ci];
      if (_opC && !_sb_p.getBoolean("sb_wf_built_" + _opC.idx)) return false;
    }
  }
  return true;
}

function _sb_tickBootPregenPipeline(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_bootPregenState || _sb_bootPregenState.done) return;
  let _st = _sb_bootPregenState;
  if (_st.phase === "chunky_start" && _sb_p.getBoolean("sb_boot_pregen_done") && _sb_areAllPregenTargetsBuilt(_sb_p)) {
    _st.phase = "cleanup";
    _st.done = true;
    if (_sb_p.getBoolean("sb_pregen_lock_active")) {
      _sb_p.putBoolean("sb_pregen_lock_active", false);
      if (typeof _sb_cmdStart === "function") _sb_cmdStart(_sb_srv, _sb_p);
      _sb_broadcastReplaceWaypoints(_sb_srv, _sb_overworld, _sb_p);
    }
    return;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _rz = _sb_p.getInt("sb_citadel_z");

  if (_st.phase === "chunky_start") {
    let _midX = Math.round((_cx + _rx) * 0.5);
    let _midZ = Math.round((_cz + _rz) * 0.5);
    let _maxR = Math.hypot(_rx - _midX, _rz - _midZ);
    if (typeof _sb_buildWarfrontOutpostList === "function") {
      let _opsC = _sb_buildWarfrontOutpostList(_sb_p);
      for (let _ci = 0; _ci < _opsC.length; _ci++) {
        let _dOp = Math.hypot(_opsC[_ci].x - _midX, _opsC[_ci].z - _midZ);
        if (_dOp > _maxR) _maxR = _dOp;
      }
    }
    let _rad = Math.max(800, Math.ceil(_maxR) + 200);
    _sb_srv.runCommandSilent("chunky cancel");
    _sb_srv.runCommandSilent("chunky confirm");
    _sb_srv.runCommandSilent("chunky world minecraft:overworld");
    _sb_srv.runCommandSilent("chunky shape circle");
    _sb_srv.runCommandSilent("chunky center " + _midX + " " + _midZ);
    _sb_srv.runCommandSilent("chunky radius " + _rad);
    _sb_srv.runCommandSilent("chunky start");
    _sb_srv.runCommandSilent("chunky confirm");
    _st.chunkyStartedTick = _sb_tick;
    _st.phase = "chunky_wait";
    _sb_srv.tell("§b[伺服器啟動預載 1/3] §f正在執行 Chunky 全戰區區塊預載（中心 " + _midX + "," + _midZ + " 半徑 §e" + _rad + "m§f）...");
    return;
  }

  if (_st.phase === "chunky_wait") {
    if ((_sb_tick - _st.chunkyStartedTick) < 40) return;
    if ((_sb_tick % 20) !== 0) return;
    let _running = _sb_isChunkyRunningOverworld();
    if (_running === true) return;
    if (_running === null && (_sb_tick - _st.chunkyStartedTick) < 300) return;
    _st.phase = "citadel";
    _st.citPrep = {};
    _sb_srv.tell("§b[伺服器啟動預載 2/3] §fChunky 預載完成，正在分批無卡頓生成主堡與全部前哨站...");
    return;
  }

  if (_st.phase === "citadel") {
    let _needsCit = (!_sb_p.getBoolean("sb_citadel_built") || _sb_p.getInt("sb_citadel_version") < 3);
    if (_needsCit) {
      let _citDone = false;
      if (typeof _sb_stepBootCitadel === "function") {
        _citDone = Boolean(_sb_stepBootCitadel(_sb_srv, _sb_overworld, _sb_p, _st.citPrep || (_st.citPrep = {}), 18));
      } else if (typeof _sb_ensureCitadel === "function") {
        _sb_srv.runCommandSilent("forceload add " + (_rx - 40) + " " + (_rz - 40) + " " + (_rx + 40) + " " + (_rz + 40));
        try { _sb_ensureCitadel(_sb_srv, _sb_overworld, _sb_p); } finally { _sb_srv.runCommandSilent("forceload remove " + (_rx - 40) + " " + (_rz - 40) + " " + (_rx + 40) + " " + (_rz + 40)); }
        _citDone = true;
      } else {
        _citDone = true;
      }
      if (!_citDone) return;
    }
    _st.phase = "outposts";
    _st.opIdx = 0;
    _st.flOpIdx = -1;
    _st.opPrep = {};
    return;
  }

  if (_st.phase === "outposts") {
    if (typeof _sb_buildWarfrontOutpostList !== "function") {
      _st.phase = "road_trim";
      return;
    }
    let _ops = _sb_buildWarfrontOutpostList(_sb_p);
    while (_st.opIdx < _ops.length) {
      let _op = _ops[_st.opIdx];
      if (!_op || _sb_p.getBoolean("sb_wf_built_" + _op.idx)) {
        _st.opIdx++;
        continue;
      }
      let _opDone = false;
      if (typeof _sb_stepOutpostMaterializeSliced === "function") {
        _opDone = Boolean(_sb_stepOutpostMaterializeSliced(_sb_srv, _sb_overworld, _sb_p, _op, _st.opPrep || (_st.opPrep = {}), 18, { deferRoadResync: true }));
      } else if (typeof _sb_materializeWarfrontOutpost === "function") {
        _sb_materializeWarfrontOutpost(_sb_srv, _sb_overworld, _sb_p, _op, false, { deferRoadResync: true });
        _opDone = true;
      } else {
        _opDone = true;
      }
      if (!_opDone) return;
      _st.opIdx++;
      _st.opPrep = {};
      if ((_st.opIdx % 4) === 0 || _st.opIdx >= _ops.length) {
        _sb_srv.tell("§b[伺服器啟動預載 2/3] §f前哨站進度：" + _st.opIdx + "/" + _ops.length);
      }
      return;
    }
    _st.phase = "road_trim";
    _sb_srv.tell("§b[伺服器啟動預載 3/3] §f前哨站生成完成，正在進行全地圖戰線道路端點校正與分批鋪設...");
    return;
  }

  if (_st.phase === "road_trim") {
    if (typeof _sb_wfTrimAndRampAllEndpoints === "function") {
      try { _sb_wfTrimAndRampAllEndpoints(_sb_srv, _sb_overworld, _sb_p, false); } catch (_eTrimP) {}
    }
    _st.roadCursor = { pass: 10, idx: 0 };
    _st.lastRoadTellTick = _sb_tick;
    _st.phase = "roads";
    return;
  }

  if (_st.phase === "roads") {
    if (typeof _sb_wfTickChunkPasses !== "function") {
      _st.phase = "cleanup";
      return;
    }
    let _roadsDone = _sb_wfTickChunkPasses(_sb_srv, _sb_overworld, {
      loadWindow: true,
      budgetMs: 18,
      cursor: _st.roadCursor || (_st.roadCursor = { pass: 10, idx: 0 })
    });
    if (_roadsDone) {
      _st.phase = "cleanup";
    } else if ((_sb_tick - (_st.lastRoadTellTick || 0)) >= 200) {
      _st.lastRoadTellTick = _sb_tick;
      let _curPass = (_st.roadCursor && _st.roadCursor.pass) ? _st.roadCursor.pass : 10;
      _sb_srv.tell("§b[伺服器啟動預載 3/3] §f戰線道路分批鋪設中（Pass " + (_curPass - 9) + "/4）...");
    }
    return;
  }

  if (_st.phase === "cleanup") {
    _sb_srv.runCommandSilent("forceload remove all");
    _sb_srv.runCommandSilent("forceload add " + (_cx - 24) + " " + (_cz - 24) + " " + (_cx + 24) + " " + (_cz + 24));
    _sb_p.putBoolean("sb_boot_pregen_done", true);
    _st.done = true;
    let _wasPregenLock = _sb_p.getBoolean("sb_pregen_lock_active");
    _sb_p.putBoolean("sb_pregen_lock_active", false);
    if (_wasPregenLock || (_sb_p.getBoolean("sb_campaign_started") && !_sb_p.getBoolean("sb_started"))) {
      if (typeof _sb_cmdStart === "function") _sb_cmdStart(_sb_srv, _sb_p);
    }
    _sb_broadcastReplaceWaypoints(_sb_srv, _sb_overworld, _sb_p);
    if (typeof _sb_syncWorldWaypoints === "function") {
      _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
    }
    _sb_srv.tell(_sb_tr("phase.pregen_done", "§a§l[Phase 1 預載完成・戰役正式展開] §f全戰區區塊、敵我哨站與 3D 戰備公路已 100% 建置完畢，備戰邊界封鎖已解除！"));
  }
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
      if (typeof _sb_bindSandTableKubeHandler === "function") {
        _sb_bindSandTableKubeHandler();
      }
      if (_sb_p.getBoolean("sb_paused")) {
        _sb_applyPrepPause(_sb_srv, _sb_overworld, _sb_p, _sb_p.getInt("sb_frozen_daytime"));
      }
      _sb_srv.runCommandSilent("gamerule keepInventory true");
      _sb_srv.runCommandSilent("gamerule mobGriefing false");
      _sb_srv.runCommandSilent("gamerule playersSleepingPercentage 101");
      _sb_srv.runCommandSilent("gamerule announceAdvancements false");
      _sb_srv.runCommandSilent("gamerule doInsomnia false");
      _sb_srv.runCommandSilent("gamerule doDaylightCycle false");
      if (_sb_p.getBoolean("sb_core_built")) {
        if ((_sb_p.getBoolean("sb_pregen_lock_active") || _sb_p.getBoolean("sb_campaign_started")) && !_sb_p.getBoolean("sb_boot_pregen_done")) {
          try {
            let _WStoreBoot = _sb_cls("com.starfall.bridge.StarfallWarfrontStore");
            if (_WStoreBoot.getPhase(_sb_overworld) < 1) {
              _WStoreBoot.setPhase(_sb_overworld, 1);
            }
          } catch (_eBootPh) {}
        }
        try {
          let _cxL = _sb_p.getInt("sb_core_x");
          let _cyL = _sb_p.getInt("sb_core_y");
          let _czL = _sb_p.getInt("sb_core_z");
          let _hqHalfL = Math.max(24, _sb_getWallRadius(_sb_p.getInt("sb_wall_lv")) || 26) + 24;
          _sb_cls("com.starfall.bridge.StarfallStructurizeBridge").setHqProtectionBounds(
            _cxL - _hqHalfL, _cyL - 24, _czL - _hqHalfL,
            _cxL + _hqHalfL, _cyL + 128, _czL + _hqHalfL
          );
        } catch (_eHqProtL) {}
      }
    }
    _sb_syncWartimeLockdown(_sb_srv, _sb_overworld, _sb_p, _sb_tick);

    // Smooth 18m day / 7m night clock (0.5556x day, 1.4286x night) with 100% 0-player / AFK freeze
    if (_sb_p.getBoolean("sb_started") && !_sb_p.getBoolean("sb_paused") && !_sb_p.getBoolean("sb_empty_paused") && !_sb_p.getBoolean("sb_afk_paused") && !_sb_p.getBoolean("sb_victory")) {
      let _curT = Math.floor(Number(_sb_overworld.dayTime()));
      let _todNow = ((_curT % 24000) + 24000) % 24000;
      let _stepRate = (_todNow < 12000) ? (12000.0 / 21600.0) : (12000.0 / 8400.0);
      let _frac = Number(_sb_p.getDouble("sb_clock_frac") || 0.0) + _stepRate;
      let _whole = Math.floor(_frac);
      _sb_p.putDouble("sb_clock_frac", _frac - _whole);
      if (_whole > 0) {
        _sb_overworld.setDayTime(_curT + _whole);
      }
      // 70% slower hunger drain + unbreakable guns/sapper tools + non-shattering 0-durability armor
      if (_sb_srv.players) {
        let _doGear = (_sb_tick % 20) === 11;
        for (let _hpi = 0; _hpi < _sb_srv.players.size(); _hpi++) {
          let _hpl = _sb_srv.players.get(_hpi);
          if (!_hpl || _hpl.isSpectator() || _hpl.isCreative()) continue;
          try {
            let _fd = _hpl.getFoodData();
            if (_fd) {
              let _ex = Number(_fd.getExhaustionLevel());
              let _prevEx = Number(_hpl.persistentData.getFloat("sb_prev_ex") || 0.0);
              if (_ex > _prevEx) {
                let _scaled = _prevEx + (_ex - _prevEx) * 0.30;
                _fd.setExhaustion(_scaled);
                _hpl.persistentData.putFloat("sb_prev_ex", _scaled);
              } else {
                _hpl.persistentData.putFloat("sb_prev_ex", _ex);
              }
            }
          } catch (_eHung) {}
          if (_doGear) {
            try {
              let _inv = _hpl.inventory;
              for (let _si = 0; _si < _inv.getContainerSize(); _si++) {
                let _st = _inv.getItem(_si);
                if (!_st || _st.isEmpty() || !_st.isDamageableItem()) continue;
                let _sid = String(_st.id || "");
                if (_sid.indexOf("tacz:") === 0 || _sid.indexOf("superbwarfare:") === 0 || _sid.indexOf("starfall_bastion:") === 0) {
                  if (_st.damageValue > 0) _st.setDamageValue(0);
                }
              }
              let _armorSlots = [_hpl.headArmorItem, _hpl.chestArmorItem, _hpl.legsArmorItem, _hpl.feetArmorItem];
              for (let _ai = 0; _ai < _armorSlots.length; _ai++) {
                let _ast = _armorSlots[_ai];
                if (_ast && !_ast.isEmpty() && _ast.isDamageableItem()) {
                  let _maxD = _ast.maxDamage;
                  if (_maxD > 2 && _ast.damageValue >= _maxD - 1) {
                    _ast.setDamageValue(_maxD - 1);
                  }
                }
              }
            } catch (_eGear) {}
          }
        }
      }
    }

    if (_sb_p.getBoolean("sb_core_built") && _sb_p.getBoolean("sb_started") && !_sb_p.getBoolean("sb_paused") && !_sb_p.getBoolean("sb_empty_paused") && !_sb_p.getBoolean("sb_victory") && _sb_p.getInt("sb_core_hp") <= 0) {
      _sb_handleCoreZeroDefeat(_sb_srv, _sb_overworld, _sb_p, Number(_sb_overworld.dayTime()));
      return;
    }

    if (_sb_p.getBoolean("sb_legacy_migration_required")) {
      if ((_sb_tick % 200) === 40 && _sb_srv.players && _sb_srv.players.size() > 0) {
        _sb_srv.tell("§c[舊存檔升級提醒] §f戰線與敵襲已安全暫停，請執行 §e/bastion campaign reset §f重建新版 3D 戰場！");
      }
      return;
    }

    let _sb_campaignPhase = (typeof _sb_getCampaignPhase === "function") ? _sb_getCampaignPhase(_sb_p) : 1;

    if (!_sb_p.getBoolean("sb_core_built") && _sb_tick >= 2) {
      _sb_enterPhase0Setup(_sb_srv, _sb_overworld, _sb_p, null, false);
      _sb_campaignPhase = 0;
      if (_sb_srv.players) {
        let _cx0 = _sb_p.getInt("sb_core_x");
        let _cy0 = _sb_p.getInt("sb_core_y");
        let _cz0 = _sb_p.getInt("sb_core_z");
        for (let _pi0 = 0; _pi0 < _sb_srv.players.size(); _pi0++) {
          let _pl0 = _sb_srv.players.get(_pi0);
          if (_pl0) _pl0.teleportTo(_cx0 + 0.5, _cy0 + 1.0, _cz0 + 3.0);
        }
      }
    }

    if (typeof _sb_bindPhase0HooksIntoExisting === "function") {
      _sb_bindPhase0HooksIntoExisting();
    }
    // Phase 0 / Pregen 120m soft-lock boundary fallback if playerTick hook is not yet populated
    if ((_sb_campaignPhase === 0 || (_sb_p.getBoolean("sb_pregen_lock_active") && !_sb_p.getBoolean("sb_boot_pregen_done"))) && _sb_p.getBoolean("sb_core_built") && _sb_srv.players && (!Array.isArray(_SB_HOOKS.playerTick) || _SB_HOOKS.playerTick.length === 0 || !_SB_HOOKS.playerTick[0]._sbPhase0Wrapped)) {
      for (let _piL = 0; _piL < _sb_srv.players.size(); _piL++) {
        _sb_enforcePhase0PlayerBoundary(_sb_srv.players.get(_piL), _sb_ev);
      }
    }

    if (_sb_campaignPhase >= 1 && (!_sb_p.getBoolean("sb_citadel_built") || _sb_p.getInt("sb_citadel_version") < 3) && _sb_tick >= 6 && (!_sb_bootPregenState || _sb_bootPregenState.done)) {
      _sb_ensureCitadel(_sb_srv, _sb_overworld, _sb_p);
    }

    if (_sb_p.getBoolean("sb_starter_fortress_built") && !_sb_p.getBoolean("sb_vault_built") && _sb_tick >= 18) {
      _sb_buildBaseVault(_sb_srv, _sb_overworld, _sb_p, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
      if (_sb_p.getInt("sb_wall_lv") >= 1) {
        _sb_syncAllGateHolograms(_sb_srv, _sb_overworld, _sb_p);
      }
    }

    if (_sb_p.getBoolean("sb_starter_fortress_built") && _sb_p.getInt("sb_wall_lv") >= 1 && !_sb_p.getBoolean("sb_fortress_ladders_built") && _sb_tick >= 12) {
      _sb_p.putBoolean("sb_fortress_ladders_built", true);
    }

    for (let _hti = 0; _hti < _SB_HOOKS.serverTick.length; _hti++) {
      try { _SB_HOOKS.serverTick[_hti](_sb_ev); } catch (_eHt) {}
    }
    if ((_SB_HOOKS.playerTick.length > 0 || _SB_HOOKS.entityMount.length > 0) && _sb_srv.players) {
      for (let _hpiT = 0; _hpiT < _sb_srv.players.size(); _hpiT++) {
        let _hpl = _sb_srv.players.get(_hpiT);
        if (!_hpl) continue;
        for (let _hpti = 0; _hpti < _SB_HOOKS.playerTick.length; _hpti++) {
          try { _SB_HOOKS.playerTick[_hpti](_hpl, _sb_ev); } catch (_eHpt) {}
        }
        if (_SB_HOOKS.entityMount.length > 0) {
          let _vh = null;
          try { _vh = _hpl.getVehicle(); } catch (_eGv) {}
          let _curVeh = _vh ? String(_vh.uuid || "") : "";
          let _prevVeh = _hpl.persistentData ? String(_hpl.persistentData.getString("sb_hook_last_veh") || "") : "";
          if (_curVeh && _curVeh !== _prevVeh) {
            if (_hpl.persistentData) _hpl.persistentData.putString("sb_hook_last_veh", _curVeh);
            for (let _hmi = 0; _hmi < _SB_HOOKS.entityMount.length; _hmi++) {
              try { _SB_HOOKS.entityMount[_hmi](_hpl, _vh, _sb_ev); } catch (_eHm) {}
            }
          } else if (!_curVeh && _prevVeh) {
            if (_hpl.persistentData) _hpl.persistentData.putString("sb_hook_last_veh", "");
          }
        }
      }
    }

    if (_sb_p.getBoolean("sb_starter_fortress_built") && !_sb_p.getBoolean("sb_quartermaster_stall_built") && _sb_tick >= 14) {
      _sb_ensureQuartermaster(_sb_srv, _sb_overworld, _sb_p);
      _sb_ensureCoreTerminal(_sb_srv, _sb_overworld, _sb_p);
      _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
      _sb_p.putBoolean("sb_quartermaster_stall_built", true);
      _sb_p.putBoolean("sb_core_terminal_built", true);
      _sb_srv.tell("§6[基地軍需官＆核心終端] §f中樞內「堡壘司令官」、「基地軍需官」與村民衛隊已就位（西北軍械翼樓設有 4 張床可設重生點避夜魅）！");
    }

    if (typeof _sb_tickBootPregenPipeline === "function" && (_sb_campaignPhase >= 1 || (_sb_bootPregenState && !_sb_bootPregenState.done && _sb_bootPregenState.phase !== "idle")) && _sb_p.getBoolean("sb_wf_v3_built")) {
      try { _sb_tickBootPregenPipeline(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eBootPg) { console.warn("[StarfallBastion] Boot pregen error: " + _eBootPg); }
    }

    if (!_sb_p.getBoolean("sb_empty_paused") && !_sb_p.getBoolean("sb_afk_paused")) {
      if ((_sb_tick % 4) === 1) {
        _sb_checkGrabSelfRescue(_sb_srv, _sb_overworld, _sb_tick);
      }
      if ((_sb_tick % 4) === 3 && _sb_p.getBoolean("sb_core_built") && !_sb_p.getBoolean("sb_paused")) {
        try {
          _sb_cls("com.starfall.bridge.StarfallHordeSwarm").tickSwarm(
            _sb_overworld,
            _sb_p.getInt("sb_core_x"),
            _sb_p.getInt("sb_core_y"),
            _sb_p.getInt("sb_core_z"),
            _sb_tick
          );
        } catch (_eSwarm) {}
      }
      if ((_sb_tick % 5) === 4) {
        _sb_tickDownedAndPartyWipe(_sb_srv, _sb_overworld, _sb_p, _sb_tick - 4);
      }

      if (_sb_tick % 20 === 7) {
        _sb_tickMerchantInventoryGuard(_sb_srv);
      }

      if ((_sb_tick & 1) === 0) {
        _sb_tickAutoMilitaryGates(_sb_srv, _sb_overworld, _sb_p);
      }
      if ((_sb_tick % 5) === 3) {
        _sb_tickCoinMagnet(_sb_srv, _sb_overworld);
      }
      if ((_sb_tick % 10) === 4) {
        _sb_tickSupplyCrates(_sb_srv, _sb_overworld, _sb_tick);
      } else if ((_sb_tick % 10) === 9) {
        try { _sb_citadelDefenseTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick - 9); } catch (_eCitDef) {}
      }
      if (typeof _sb_tickCbcTurretNetwork === "function") {
        try { _sb_tickCbcTurretNetwork(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eCbcTick) {}
      }
    }

    if (_sb_p.getBoolean("sb_wf_v3_built") && !_sb_p.getBoolean("sb_v032_ladders_applied") && _sb_tick >= 40) {
      _sb_p.putBoolean("sb_v032_ladders_applied", true);
      try {
        let _PosRf = _sb_cls("net.minecraft.core.BlockPos");
        if (typeof _sb_buildWarfrontOutpostList === "function" && typeof _sb_buildOutpostApproachRamps === "function") {
          let _opsRf = _sb_buildWarfrontOutpostList(_sb_p);
          for (let _oi = 0; _oi < _opsRf.length; _oi++) {
            let _opRf = _opsRf[_oi];
            if (!_sb_p.getBoolean("sb_wf_built_" + _opRf.idx)) continue;
            let _oyRf = _sb_p.getInt("sb_wf_y_" + _opRf.idx);
            if (_oyRf > 0 && _sb_overworld.isLoaded(new _PosRf(_opRf.x, _oyRf, _opRf.z))) {
              _sb_buildOutpostApproachRamps(_sb_overworld, _opRf.x, _oyRf, _opRf.z, _opRf.lane, _sb_p, _opRf);
            }
          }
        }
      } catch (_eRetLad) {}
    }

    if (_sb_tick % 200 === 12 && _sb_p.getBoolean("sb_quartermaster_stall_built")) {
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
      var _sb_rfBoxCls = _sb_cls("net.minecraft.world.phys.AABB");
      var _sb_rfCx = _sb_p.getInt("sb_core_x");
      var _sb_rfCy = _sb_p.getInt("sb_core_y");
      var _sb_rfCz = _sb_p.getInt("sb_core_z");
      var _sb_recruitFeedList = _sb_overworld.getEntitiesWithin(new _sb_rfBoxCls(_sb_rfCx - 156, _sb_rfCy - 32, _sb_rfCz - 156, _sb_rfCx + 156, _sb_rfCy + 48, _sb_rfCz + 156));
      for (var _rfi = 0; _rfi < _sb_recruitFeedList.size(); _rfi++) {
        var _rfEnt = _sb_recruitFeedList.get(_rfi);
        if (_rfEnt && _rfEnt.isAlive() && (_rfEnt.getTags().contains("sb_base_guard") || _rfEnt.getTags().contains("sb_hired_guard"))) {
          if (typeof _rfEnt.setHunger === "function") {
            _rfEnt.setHunger(100.0);
          }
        }
      }
    }

    if (_sb_tick % 600 === 18 && _sb_p.getBoolean("sb_citadel_built")) {
      _sb_syncCitadelWaypoint(_sb_srv, _sb_p, null);
    }

    // Staggered 1-second timers (ticks 2, 6, 10, 14) so heavy BossBar, rig, player & HUD checks never spike on tick % 20 === 0
    let _sb_p20 = _sb_tick % 20;
    if (_sb_p20 === 2) {
      _sb_updateEmptyServerPause(_sb_srv, _sb_overworld, _sb_p);
      _sb_updateCoreBossbar(_sb_srv, _sb_p);
      let _sb_paused20 = _sb_p.getBoolean("sb_paused");
      let _sb_players20 = _sb_srv.players;
      for (let _sb_j = 0; _sb_j < _sb_players20.size(); _sb_j++) {
        let _sb_p20Ent = _sb_players20.get(_sb_j);
        _sb_syncPlayerPrepMode(_sb_srv, _sb_p20Ent, _sb_paused20);
        try {
          _sb_cls("com.starfall.bridge.StarfallServerHotpaths").clearPlayerEffectByPathSubstring(_sb_p20Ent, "infected");
        } catch (_eInf) {}
      }
      if (_sb_paused20) {
        let _sb_ft = _sb_p.getInt("sb_frozen_daytime");
        if (Number(_sb_overworld.dayTime()) !== _sb_ft) {
          _sb_overworld.setDayTime(_sb_ft);
        }
        _sb_purgePrepMobs(_sb_overworld, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_z"));
      }
    } else if (_sb_p20 === 6) {
      if (!_sb_p.getBoolean("sb_paused") && !_sb_p.getBoolean("sb_empty_paused") && !_sb_p.getBoolean("sb_afk_paused")) {
        try { _sb_updateThreatBossbar(_sb_srv, _sb_overworld, _sb_p, _sb_enforceStageMobCap(_sb_srv, _sb_overworld, _sb_p)); } catch (_sb_tbErr) {}
        try { _sb_updateEliteBossbars(_sb_srv, _sb_overworld); } catch (_sb_ebErr) {}
        try { _sb_updateCitadelBossbar(_sb_srv, _sb_overworld, _sb_p); } catch (_sb_cbbErr) {}
      }
    } else if (_sb_p20 === 10) {
      if (!_sb_p.getBoolean("sb_paused") && !_sb_p.getBoolean("sb_empty_paused") && !_sb_p.getBoolean("sb_afk_paused")) {
        try { _sb_tickWildernessDrops(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_sb_wdErr) {}
        if (_sb_p.getBoolean("sb_core_built")) {
          if (typeof _sb_tickMiningOutposts === "function") {
            try { _sb_tickMiningOutposts(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_sb_rigErr) { console.warn("[StarfallBastion] Mining outpost tick error: " + _sb_rigErr); }
          }
          try { _sb_updateBaseVaultDisplay(_sb_srv, _sb_overworld, _sb_p, false); } catch (_sb_vErr) {}
        }
      }
    } else if (_sb_p20 === 14) {
      let _sb_paused14 = _sb_p.getBoolean("sb_paused");
      let _sb_emptyPaused14 = _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_afk_paused");
      if (!_sb_paused14 && !_sb_emptyPaused14) {
        _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
      }
      if (_sb_p.getBoolean("sb_nuke_active") && !_sb_paused14 && !_sb_emptyPaused14) {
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
    }
    if (_sb_tick % 2400 === 15 && _sb_tick > 15 && !_sb_p.getBoolean("sb_paused") && !_sb_p.getBoolean("sb_empty_paused")) {
      _sb_emitAlert(_sb_srv, _sb_p, "info", _sb_formatMarqueeLine(_sb_overworld, _sb_p));
    }
    if (_sb_tick % 100 === 17 && (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused"))) {
      _sb_srv.runCommandSilent("function #pause_day_cycle:pause");
      _sb_srv.runCommandSilent("gamerule doDaylightCycle false");
      _sb_srv.runCommandSilent("gamerule doMobSpawning false");
    }

    let _sb_p40 = _sb_tick % 40;
    if ((_sb_p40 & 3) !== 0) return;
    let _sb_base40 = _sb_tick - _sb_p40;

    if (_sb_tick % 20 === 0) {
      _sb_processUpdateState(_sb_srv, _sb_tick);
    }

    let _sb_paused = _sb_p.getBoolean("sb_paused");
    let _sb_emptyPaused = _sb_p.getBoolean("sb_empty_paused");
    let _sb_dayTime = Number(_sb_overworld.dayTime());
    let _sb_dayNum = Math.floor(_sb_dayTime / 24000) + 1;
    let _sb_tod = _sb_dayTime % 24000;
    let _sb_cx = _sb_p.getInt("sb_core_x");
    let _sb_cy = _sb_p.getInt("sb_core_y");
    let _sb_cz = _sb_p.getInt("sb_core_z");
    let _sb_isNight = _sb_tod >= 12000;
    let _sb_isStorm = (String(_sb_p.getString("sb_weather_state") || "calm") !== "calm");
    let _sb_isBloodMoon = (_sb_dayNum % 5 === 0);

    if (_sb_paused) {
      if (_sb_p40 === 0) {
        _sb_updateRightHud(_sb_srv, _sb_overworld, _sb_p);
        _sb_sendActionBarAll(_sb_srv, "§b【備戰暫停】按住 R／右鍵戰術輪盤：看任務・佈防建設・點「開戰」啟動 Day 1");
      }
      return;
    }
    if (_sb_emptyPaused) return;

    if (_sb_p40 === 8) {
      if (_sb_tick % 80 === 8) {
        try { _sb_tickWorldFeatures(_sb_srv, _sb_overworld, _sb_p); } catch (_sb_wfErr) {}
      }
      _sb_sweepUndergroundBaseMobs(_sb_overworld, _sb_p, _sb_cx, _sb_cy, _sb_cz);
      if (!_sb_isNight && !_sb_isStorm) {
        _sb_retreatDaytimeSurfaceMobs(_sb_srv, _sb_overworld, _sb_p);
      }
      if (_sb_tick % 120 === 8) {
        _sb_savePlayerBlockMap(_sb_p);
      }
      return;
    }

    if (_sb_p40 === 16) {
      _sb_ensureAllPlayersAllied(_sb_srv);
      _sb_tickFriendlyGuards(_sb_srv, _sb_overworld, _sb_p, _sb_tick);
      return;
    }

    if (_sb_p40 === 24) {
      if (typeof _sb_bootPregenState !== "object" || !_sb_bootPregenState || _sb_bootPregenState.done) {
        try { _sb_tickWarfrontLane(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_tod); } catch (_eWfLane) { console.warn("[StarfallBastion] Warfront lane error: " + _eWfLane); }
      }
      return;
    }

    if (_sb_p40 === 32) {
      try { _sb_tickBaseTurretNetwork(_sb_srv, _sb_overworld, _sb_p, _sb_base40); } catch (_eTurTick) {}
      if (typeof _sb_tickMffsAndMinefield === "function") {
        try { _sb_tickMffsAndMinefield(_sb_srv, _sb_overworld, _sb_p, _sb_base40); } catch (_eMffsTick) {}
      }
      return;
    }

    if (_sb_p40 === 36) {
      if (typeof _sb_syncAllPlacedTurretsPowerAndStats === "function") {
        try { _sb_syncAllPlacedTurretsPowerAndStats(_sb_srv, _sb_overworld, _sb_p, _sb_tick, false); } catch (_eTurRof) {}
      }
      try { _sb_tickOutpostCapture(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eCapTick36) {}
      if (typeof _sb_tickOverdrive === "function") {
        try { _sb_tickOverdrive(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eOdTick36) {}
      }
      if (typeof _sb_tickHvtBounty === "function") {
        try { _sb_tickHvtBounty(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum, _sb_isNight); } catch (_eHvtTick36) {}
      }
      if (typeof _sb_tickDawnDefenseBonus === "function") {
        try { _sb_tickDawnDefenseBonus(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum, _sb_tod, _sb_isNight); } catch (_eDawnTick36) {}
      }
      if (typeof _sb_tickDroneWing === "function") {
        try { _sb_tickDroneWing(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eDroneTick36) {}
      }
      if (typeof _sb_tickOutpostSynergy === "function") {
        try { _sb_tickOutpostSynergy(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum, _sb_tod); } catch (_eSynTick36) {}
      }
      if (typeof _sb_tickEndlessBloodMoon === "function") {
        try { _sb_tickEndlessBloodMoon(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum, _sb_tod, _sb_isNight); } catch (_eEndTick36) {}
      }
      if (typeof _sb_tickComebackMonitor === "function") {
        try { _sb_tickComebackMonitor(_sb_srv, _sb_p); } catch (_eCbTick36) {}
      }
      if (typeof _sb_tickWeatherRedirector === "function") {
        try { _sb_tickWeatherRedirector(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eRdTick36) {}
      }
      if (typeof _sb_tickAcousticDecoy === "function") {
        try { _sb_tickAcousticDecoy(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eDcTick36) {}
      }
      if (typeof _sb_tickMunitionsFoundry === "function") {
        try { _sb_tickMunitionsFoundry(_sb_srv, _sb_p); } catch (_eFnTick36) {}
      }
      if (typeof _sb_tickNightModifier === "function") {
        try { _sb_tickNightModifier(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum, _sb_isNight); } catch (_eNmTick36) {}
      }
      if (typeof _sb_tickMorningReport === "function") {
        try { _sb_tickMorningReport(_sb_srv, _sb_p, _sb_dayNum, _sb_tod, _sb_isNight); } catch (_eMrTick36) {}
      }
      if (typeof _sb_tickAutoAegis === "function") {
        try { _sb_tickAutoAegis(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eAaTick36) {}
      }
      if (typeof _sb_tickUpkeep === "function") {
        try { _sb_tickUpkeep(_sb_srv, _sb_p, _sb_tick); } catch (_eUpTick36) {}
      }
      return;
    }

    if (_sb_p40 === 4) {
      try { _sb_pushTelemetryAll(_sb_srv, _sb_overworld, _sb_p); } catch (_eTelP) {}
      if (typeof _sb_tickWeatherPowerStrategy === "function") {
        try { _sb_tickWeatherPowerStrategy(_sb_srv, _sb_overworld, _sb_p, _sb_base40); } catch (_eWps) {}
      }
      if (typeof _sb_tickSpecializedOutposts === "function") {
        try { _sb_tickSpecializedOutposts(_sb_srv, _sb_overworld, _sb_p, _sb_base40); } catch (_eSo) {}
      }
      if (typeof _sb_tickOutpostResupply === "function") {
        try { _sb_tickOutpostResupply(_sb_srv, _sb_overworld, _sb_p, _sb_base40); } catch (_eOrs) {}
      }
      return;
    }

    if (_sb_p40 === 12) {
      if (typeof _sb_tickAntiArmorTroopers === "function") {
        try { _sb_tickAntiArmorTroopers(_sb_srv, _sb_overworld, _sb_p, _sb_tick, false); } catch (_eAat) {}
      }
      _sb_citadelAATick(_sb_srv, _sb_overworld, _sb_p);
      try { _sb_tickEnemyMortarBatteries(_sb_srv, _sb_overworld, _sb_p, _sb_base40, _sb_dayNum, _sb_isNight); } catch (_eBatTick) {}
      try { _sb_tickBloodMoonSappers(_sb_srv, _sb_overworld, _sb_p, _sb_base40, _sb_dayNum, _sb_isNight); } catch (_eBmSap) {}
      return;
    }

    if (_sb_p40 === 20) {
      if (typeof _sb_tickIncomingMissiles === "function") {
        try { _sb_tickIncomingMissiles(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eMsl) {}
      }
      if (_sb_isStorm) {
        _sb_weatherEffectsTick(_sb_srv, _sb_overworld, _sb_p, _sb_base40);
      }
      if (typeof _sb_tickCelesTechSystems === "function") {
        _sb_tickCelesTechSystems(_sb_srv, _sb_overworld, _sb_p, _sb_base40);
      }
      if (typeof _sb_tickHelipadService === "function") {
        try { _sb_tickHelipadService(_sb_srv, _sb_overworld, _sb_p, _sb_base40); } catch (_eHPadTick) {}
      }
      return;
    }

    if (_sb_p40 === 28) {
      if (_sb_tick % 200 === 28) {
        _sb_srv.runCommandSilent("gamerule playersSleepingPercentage 101");
        _sb_weatherTick(_sb_srv, _sb_overworld, _sb_p, _sb_base40);
        if (typeof _sb_tickDropPodCleanup === "function") {
          try { _sb_tickDropPodCleanup(_sb_srv, _sb_overworld, _sb_p, _sb_tick, false); } catch (_eDpc) {}
        }
      }
      if ((Math.floor(_sb_tick / 40) % 7 === 0) && typeof _sb_tickAe2AutoFabricator === "function") {
        try { _sb_tickAe2AutoFabricator(_sb_srv, _sb_overworld, _sb_p, _sb_tick, false); } catch (_eAeF) {}
      }
      if ((Math.floor(_sb_tick / 40) % 3 === 0) && typeof _sb_tickNightMobClarity === "function") {
        try { _sb_tickNightMobClarity(_sb_srv, _sb_overworld, _sb_p, _sb_tick); } catch (_eNmc) {}
      }
      _sb_highlightBaseThreats(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum);
      return;
    }

    // Phase 0 (_sb_p40 === 0): Citadel beacon integrity, power/contracts sync, stage evolution & night siege loop
    if (_sb_p.getBoolean("sb_citadel_alive") && _sb_p.getBoolean("sb_citadel_built") && !_sb_p.getBoolean("sb_victory")) {
      let _sb_crx = _sb_p.getInt("sb_citadel_x");
      let _sb_cry = _sb_p.getInt("sb_citadel_y");
      let _sb_crz = _sb_p.getInt("sb_citadel_z");
      let _sb_cblk = String(_sb_overworld.getBlock(_sb_crx, _sb_cry, _sb_crz).id);
      if (_sb_cblk !== "minecraft:beacon") {
        let _intactP = (_sb_p.getInt("sb_citadel_version") >= 2) ? _sb_countIntactShieldPylons(_sb_p, _sb_overworld) : 0;
        let _bossUp = (typeof _sb_isCitadelBossAlive === "function") ? _sb_isCitadelBossAlive(_sb_overworld, _sb_p) : false;
        if (_intactP > 0 || _bossUp) {
          _sb_overworld.getBlock(_sb_crx, _sb_cry, _sb_crz).set("minecraft:beacon");
          _sb_emitAlert(_sb_srv, _sb_p, "warn", "§c[主堡護盾] §f核心受護盾塔與指揮官保護已自動重建！請先摧毀護盾塔並擊敗主堡統領！");
        } else {
          _sb_triggerVictory(_sb_srv, _sb_p, "missile_impact");
        }
      }
    }

    _sb_processUpdateState(_sb_srv, _sb_tick);
    try { _sb_tickBasePowerGrid(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_dayNum, _sb_isNight); } catch (_ePwrTick) { console.warn("[StarfallBastion] Power tick error: " + _ePwrTick); }
    try { _sb_tickDayContracts(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_tod, _sb_dayNum); } catch (_eDayCon) {}
    let _sb_curStage = _sb_getScaledStageConfig(_sb_dayNum, _sb_srv, _sb_p);
    if (_sb_curStage.id > _sb_p.getInt("sb_last_stage_announced")) {
      _sb_p.putInt("sb_last_stage_announced", _sb_curStage.id);
      _sb_emitAlert(_sb_srv, _sb_p, "info", "§6§l[屍潮階段進化] §fDay " + _sb_dayNum + " 已進入「§e" + _sb_curStage.name + "§f」（基地周邊同場敵軍上限：" + _sb_curStage.mobCap + "）！");
    }

    // Dawn healing (+100 HP), guard garrison replenishment & daytime prep announcement
    if (_sb_tod < 400 && _sb_p.getInt("sb_last_heal_day") !== _sb_dayNum) {
      _sb_p.putInt("sb_last_heal_day", _sb_dayNum);
      let _sb_maxHp = _sb_p.getInt("sb_core_max_hp");
      let _sb_hp = _sb_p.getInt("sb_core_hp");
      if (_sb_hp < _sb_maxHp) {
        _sb_p.putInt("sb_core_hp", Math.min(_sb_maxHp, _sb_hp + 100));
      }
      _sb_emitAlert(_sb_srv, _sb_p, "info", "§e§l[黎明破曉・白天整備期] §f白晝降臨！地表屍群已全面退散，現在是安全的建設、採礦與升級時間，請為今晚做好準備！");
      let _sb_replenished = _sb_ensureBaseGuards(_sb_srv, _sb_overworld, _sb_p);
      if (_sb_replenished > 0) {
        _sb_emitAlert(_sb_srv, _sb_p, "info", "§b[基地駐軍補充] §f已補充 §e" + _sb_replenished + " 名基地守衛§f返回防線崗位！");
      }
    }

    // 2-minute pre-dusk wave alert
    if (_sb_tod >= 10800 && _sb_tod < 11000 && _sb_p.getInt("sb_last_alert_day") !== _sb_dayNum) {
      _sb_p.putInt("sb_last_alert_day", _sb_dayNum);
      _sb_getNightAttackDirs(_sb_p, _sb_dayNum, _sb_srv, true);
      if (_sb_dayNum >= 100) {
        _sb_emitAlert(_sb_srv, _sb_p, "warn", "§c[防衛警報] Day " + _sb_dayNum + "：巔峰總攻波次將於 2 分鐘後抵達，請全隊沿防線撤回基地迎戰！");
      } else if (_sb_dayNum % 5 === 0) {
        _sb_emitAlert(_sb_srv, _sb_p, "warn", "§c[血月警報] Day " + _sb_dayNum + "：星蝕屍潮將於 2 分鐘後進攻基地與外圍礦機！");
      } else {
        _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e[夜間預警] Day " + _sb_dayNum + " 即將入夜，請檢查城牆砲塔與電力。");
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
      _sb_emitAlert(_sb_srv, _sb_p, "info", "§d§l[第 " + _sb_dayNum + " 夜防衛開始" + _pTag + "] §f今夜總計 §e" + _q + " 隻§f敵軍將分波逼近，全部消滅即可安心度過剩餘夜晚！");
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
          _sb_emitAlert(_sb_srv, _sb_p, "info", "§e§l[在線人數增援調整] §f偵測到在線人數增至 §b" + _curPN + " 人§f，今夜敵軍總額動態上調至 §c" + _newQ + " 隻§f（" + _scN.quotaMult + "×）！");
        }
      }
    }
    if ((_sb_isNight || _sb_isStorm) && !_sb_p.getBoolean("sb_victory")) {
      let _lastWaveT = _sb_p.getInt("sb_night_last_wave_tick");
      if (_lastWaveT === 0 || (_sb_tick - _lastWaveT) >= 240) {
        _sb_p.putInt("sb_night_last_wave_tick", _sb_tick);
        _sb_spawnTriDomainWave(_sb_srv, _sb_overworld, _sb_p, _sb_dayNum, _sb_isBloodMoon, _sb_isStorm, false);
        try {
          if (_sb_isNight && (_sb_tick % 480 === 0)) {
            let _wfDir = { dx: 1, dz: 1 };
            let _bd = 68 + (Math.floor(_sb_tick / 480) % 4) * 8;
            let _bx = _sb_cx + _wfDir.dx * _bd;
            let _bz = _sb_cz + _wfDir.dz * _bd;
            let _by = _sb_findSurfaceY(_sb_overworld, _bx, _bz, _sb_cy + 12);
            let _bid = String(_sb_overworld.getBlock(_bx, _by, _bz).id);
            if (_bid.indexOf("mcwbridges:") === 0 || _bid.indexOf("factory_blocks:") === 0 || _bid.indexOf("chipped:") === 0) {
              _sb_overworld.getBlock(_bx, _by, _bz).set("minecraft:air");
              _sb_recordDamagedBlock(_sb_p, _bx, _by, _bz, _bid);
            }
          }
        } catch (_eBrgSab) {}
      }
      if (_sb_isNight && !_sb_p.getBoolean("sb_night_cleared_announced")) {
        let _qNow = _sb_p.getInt("sb_night_quota");
        let _spNow = _sb_p.getInt("sb_night_spawned");
        let _lastWaveAge = _sb_tick - _sb_p.getInt("sb_night_last_wave_tick");
        if (_qNow > 0 && _spNow >= _qNow && _lastWaveAge >= 60) {
          if (typeof _sb_hostileCacheTick !== "undefined") _sb_hostileCacheTick = -1;
        }
        if (_qNow > 0 && _spNow >= _qNow && _lastWaveAge >= 60 && _sb_countNearHostiles(_sb_overworld, _sb_cx, _sb_cy, _sb_cz, _sb_tick) === 0) {
          _sb_p.putBoolean("sb_night_cleared_announced", true);
          let _bonusCoins = Math.min(30, 6 + _sb_dayNum * 2);
          let _ammoResupply = (_sb_dayNum <= 5) ? 48 : 0;
          try {
            let _VEN = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
            let _VAN = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
            let _plsN = _sb_srv.players;
            for (let _ni = 0; _ni < _plsN.size(); _ni++) {
              let _plN = _plsN.get(_ni);
              if (!_plN || _plN.isSpectator()) continue;
              _VEN.addBalance(_plN, _bonusCoins);
              _VEN.sendHudSync(_plN);
              if (_ammoResupply > 0) {
                _VAN.addAmmo(_plN, "tacz:9mm", _ammoResupply);
                _VAN.syncPlayer(_plN);
              }
            }
          } catch (_eNcBon) {}
          let _bonTxt = _ammoResupply > 0
            ? ("｜全體獲得守夜獎勵 §e+" + _bonusCoins + " 銅幣 §b+" + _ammoResupply + "發 9mm虛擬彈藥")
            : ("｜全體獲得守夜獎勵 §e+" + _bonusCoins + " 銅幣");
          _sb_emitAlert(_sb_srv, _sb_p, "info", "§a§l[今夜屍潮全數殲滅！] §f第 " + _sb_dayNum + " 夜來犯敵軍已清空（共擊退 " + _qNow + " 隻），今夜不再刷怪" + _bonTxt + "！");
        }
      }
    }

    // Mob Siege Pathfinding & Perimeter Wall Breach Alerts (night, active storm, or advancing sb_lane_enemy siege)
    let _sb_hasDaySiege = false;
    if (!_sb_isNight && !_sb_isStorm) {
      try {
        let _sb_boxClsD = _sb_cls("net.minecraft.world.phys.AABB");
        let _sb_chkD = _sb_overworld.getEntitiesWithin(new _sb_boxClsD(_sb_cx - 164, _sb_cy - 24, _sb_cz - 164, _sb_cx + 164, _sb_cy + 40, _sb_cz + 164));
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
      let _sb_boxClass = _sb_cls("net.minecraft.world.phys.AABB");
      let _sb_mobClass = _sb_cls("net.minecraft.world.entity.monster.Monster");
      let _sb_attrClass = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
      let _sb_cfg = _sb_getDiffConfig(_sb_p.getString("sb_difficulty"));
      let _sb_wlv = _sb_p.getInt("sb_wall_lv");
      let _sb_wallR = _sb_getWallRadius(_sb_wlv);
      let _sb_scanR = Math.max(164, _sb_wallR + 32);
      let _sb_scanBox = new _sb_boxClass(_sb_cx - _sb_scanR, _sb_cy - 24, _sb_cz - _sb_scanR, _sb_cx + _sb_scanR, _sb_cy + 48, _sb_cz + _sb_scanR);
      let _sb_ents = _sb_overworld.getEntitiesWithin(_sb_scanBox);
      let _sb_polyS = (typeof _sb_getBasePolyProfile === "function") ? _sb_getBasePolyProfile(_sb_p, _sb_wallR) : null;
      let _sb_gates = _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, Math.max(1, _sb_wlv), _sb_p);
      let _sb_sideMeta = {
        north: { zh: "北側", key: "sb_last_wall_alert_n" },
        south: { zh: "南側", key: "sb_last_wall_alert_s" },
        west: { zh: "西側", key: "sb_last_wall_alert_w" },
        east: { zh: "東側", key: "sb_last_wall_alert_e" }
      };
      let _sb_coreHitCountThisPass = 0;
      let _sb_coreAttackerNames = [];
      let _sb_gateDmgThisPass = {};
      let _sb_MobEffInstCore = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _sb_MobEffectsCore = _sb_cls("net.minecraft.world.effect.MobEffects");
      for (let _sb_e = 0; _sb_e < _sb_ents.size(); _sb_e++) {
        let _sb_ent = _sb_ents.get(_sb_e);
        if (!(_sb_ent instanceof _sb_mobClass)) continue;
        let _sb_eid = String(_sb_ent.type);
        if (_sb_eid.indexOf("tacz_turrets:") !== -1 || (!_sb_hasEnemyFactionTag(_sb_ent) && _sb_isFriendlyDefender(_sb_ent))) continue;
        if (!_sb_isNight && !_sb_isStorm && !(_sb_ent.tags && (_sb_ent.tags.contains("sb_tri_mob") || _sb_ent.tags.contains("sb_lane_enemy")))) continue;

        let _sb_mdx = Number(_sb_ent.x) - (_sb_cx + 0.5);
        let _sb_mdz = Number(_sb_ent.z) - (_sb_cz + 0.5);
        let _sb_ey = Number(_sb_ent.y);
        let _sb_entTerrY = (typeof _sb_queryBaseTerraceY === "function") ? _sb_queryBaseTerraceY(_sb_p, _sb_ent.x, _sb_ent.z, _sb_cy) : _sb_cy;
        let _sb_inOuterBandS = _sb_polyS
          ? _sb_isInsideBasePoly(_sb_mdx * 0.9, _sb_mdz * 0.9, _sb_polyS)
          : (Math.hypot(_sb_mdx, _sb_mdz) <= (_sb_wallR + 6));

        // Relocate mobs trapped below base floor level to nearest outer attackable gate approach
        if (_sb_inOuterBandS && _sb_ey < (_sb_entTerrY - 4.0)) {
          let _isWaveM = Boolean(_sb_ent.tags && (_sb_ent.tags.contains("sb_tri_mob") || _sb_ent.tags.contains("sb_lane_enemy") || _sb_ent.tags.contains("sb_cap_defender")));
          if (_sb_ey < (_sb_cy - 14) && !_isWaveM) {
            _sb_ent.discard();
          } else {
            _sb_relocateToOuterApproach(_sb_overworld, _sb_ent, _sb_cx, _sb_cy, _sb_cz, _sb_wallR, _sb_tick);
          }
          continue;
        }

        let _sb_fr = _sb_ent.getAttribute(_sb_attrClass.FOLLOW_RANGE);
        if (_sb_fr && _sb_fr.getBaseValue() < 96.0) {
          _sb_fr.setBaseValue(96.0);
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

        // Strict inside-wall + terrace-aware elevation check to prevent false breach alerts
        let _sb_inBreachPoly = _sb_polyS
          ? _sb_isInsideBasePoly(_sb_mdx * 1.08, _sb_mdz * 1.08, _sb_polyS)
          : (Math.hypot(_sb_mdx, _sb_mdz) <= Math.max(6.0, _sb_wallR - 2.0));
        let _sb_sameLevel = Math.abs(_sb_ey - _sb_entTerrY) <= 4.0;
        if (_sb_wlv >= 1 && _sb_inBreachPoly && _sb_sameLevel && _sb_eid !== "minecraft:phantom") {
          let _sb_sDir = (Math.abs(_sb_mdx) >= Math.abs(_sb_mdz))
            ? (_sb_mdx < 0 ? "west" : "east")
            : (_sb_mdz < 0 ? "north" : "south");
          let _sb_meta = _sb_sideMeta[_sb_sDir];
          let _sb_lastW = _sb_p.getInt(_sb_meta.key);
          if (_sb_lastW === 0 || (_sb_tick - _sb_lastW) >= 120) {
            _sb_p.putInt(_sb_meta.key, _sb_tick);
            _sb_urgentActionBarUntilTick = Math.max(_sb_urgentActionBarUntilTick, Number(_sb_srv.tickCount || _sb_tick || 0) + 100);
            _sb_sendActionBarAll(_sb_srv, "§c§l⚠ 【" + _sb_meta.zh + "防線遭突破！】敵軍已闖入基地庭院，請立即回防！");
            _sb_emitAlert(_sb_srv, _sb_p, "crit", "§c§l[" + _sb_meta.zh + "防線遭突破！] §f敵軍已闖入基地" + _sb_meta.zh + "庭院 §e(" + Math.floor(_sb_ent.x) + ", " + Math.floor(_sb_ey) + ", " + Math.floor(_sb_ent.z) + ")§f！請立即回防！");
            _sb_srv.runCommandSilent("playsound minecraft:block.note_block.pling hostile @a " + Math.floor(_sb_ent.x) + " " + Math.floor(_sb_entTerrY) + " " + Math.floor(_sb_ent.z) + " 1.0 0.8");
          }
        }

        if (!_sb_chaseClosePlayer) {
          let _sb_insideWalls = (_sb_wlv <= 0) || (_sb_polyS
            ? _sb_isInsideBasePoly(_sb_mdx * 1.05, _sb_mdz * 1.05, _sb_polyS)
            : (Math.abs(_sb_mdx) <= (_sb_wallR - 1) && Math.abs(_sb_mdz) <= (_sb_wallR - 1)));
          if (_sb_insideWalls) {
            _sb_ent.getNavigation().moveTo(_sb_cx + 0.5, _sb_cy, _sb_cz + 0.5, 1.25);
          } else {
            let _sb_bestG = _sb_gates[0];
            let _sb_bestD2 = 1e9;
            for (let _gi = 0; _gi < _sb_gates.length; _gi++) {
              let _g = _sb_gates[_gi];
              if (!_g) continue;
              let _gdx = (Number(_g.gx) + 0.5) - Number(_sb_ent.x);
              let _gdz = (Number(_g.gz) + 0.5) - Number(_sb_ent.z);
              let _gd2 = _gdx * _gdx + _gdz * _gdz;
              if (_gd2 < _sb_bestD2) {
                _sb_bestD2 = _gd2;
                _sb_bestG = _g;
              }
            }
            let _sb_gx = _sb_bestG ? Number(_sb_bestG.gx) : _sb_cx;
            let _sb_gy = (_sb_bestG && _sb_bestG.gy !== undefined) ? Number(_sb_bestG.gy) : _sb_cy;
            let _sb_gz = _sb_bestG ? Number(_sb_bestG.gz) : (_sb_cz - _sb_wallR);
            let _sb_gDir = (_sb_bestG && (_sb_bestG.dir || _sb_bestG.face)) ? String(_sb_bestG.dir || _sb_bestG.face) : "north";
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
                _sb_ent.getNavigation().moveTo(_sb_gx + 0.5, _sb_gy, _sb_gz + 0.5, 1.25);
              }
              if (_sb_bestD2 <= 30.25 && Math.abs(Number(_sb_ent.y) - _sb_gy) <= 5.0) {
                let _ovPctBr = Math.max(0, Math.min(200, Number(_sb_p.getInt("sb_horde_overflow_pct") || 0)));
                let _ovMultBr = 1.0 + Math.min(1.5, (_ovPctBr / 100.0) * 0.60);
                let _gatePassCap = Math.round(36 * (1.0 + (_ovPctBr / 200.0)));
                let _usedDmg = _sb_gateDmgThisPass[_sb_gDir] || 0;
                if (_usedDmg < _gatePassCap) {
                  let _baseHitDmg = (_sb_eid.indexOf("mutant") !== -1 || _sb_eid.indexOf("heavy") !== -1 || _sb_eid.indexOf("ravager") !== -1) ? 18 : 8;
                  let _dirArmorBr = (typeof _sb_getDirBreachScale === "function") ? _sb_getDirBreachScale(_sb_p, _sb_gDir) : 1.0;
                  let _hitDmg = Math.max(1, Math.round(_baseHitDmg * _ovMultBr * _dirArmorBr));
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
          let _ovCorePct = Math.max(0, Math.min(200, Number(_sb_p.getInt("sb_horde_overflow_pct") || 0)));
          let _sb_dmg = Math.max(1, Math.round(_sb_cfg.breachDmg * (1.0 + Math.min(1.0, (_ovCorePct / 100.0) * 0.45))));
          let _sb_nhp = _sb_p.getInt("sb_core_hp") - _sb_dmg;
          _sb_coreHitCountThisPass++;
          try {
            let _sb_HandCore = _sb_cls("net.minecraft.world.InteractionHand");
            _sb_ent.swing(_sb_HandCore.MAIN_HAND);
          } catch (_eSwCore) {}
          try {
            _sb_ent.addEffect(new _sb_MobEffInstCore(_sb_MobEffectsCore.GLOWING, 120, 0, false, false));
          } catch (_eGlCore) {}
          if (_sb_coreAttackerNames.length < 3) {
            _sb_coreAttackerNames.push(_sb_mobZhName(_sb_eid) + "@(" + Math.floor(_sb_ent.x) + "," + Math.floor(_sb_ey) + "," + Math.floor(_sb_ent.z) + ")");
          }
          if (_sb_nhp <= 0) {
            _sb_coreHitCountThisPass = 0;
            if (typeof _sb_onV046CoreDamaged === "function") _sb_onV046CoreDamaged(_sb_p);
            if (typeof _sb_onV056CoreDamaged === "function") _sb_onV056CoreDamaged(_sb_srv, _sb_overworld, _sb_p);
            _sb_handleCoreZeroDefeat(_sb_srv, _sb_overworld, _sb_p, _sb_dayTime);
            break;
          } else {
            _sb_p.putInt("sb_core_hp", _sb_nhp);
            if (typeof _sb_onV046CoreDamaged === "function") _sb_onV046CoreDamaged(_sb_p);
            if (typeof _sb_onV056CoreDamaged === "function") _sb_onV056CoreDamaged(_sb_srv, _sb_overworld, _sb_p);
          }
        }
      }
      if (_sb_coreHitCountThisPass > 0) {
        _sb_srv.runCommandSilent("playsound minecraft:block.anvil.land hostile @a " + _sb_cx + " " + _sb_cy + " " + _sb_cz + " 1.0 0.6");
        _sb_srv.runCommandSilent("particle minecraft:damage_indicator " + (_sb_cx + 0.5) + " " + (_sb_cy + 1.6) + " " + (_sb_cz + 0.5) + " 0.6 0.6 0.6 0.1 12 force");
        let _sb_lastHit = _sb_p.getInt("sb_last_core_hit_alert");
        if (_sb_lastHit === 0 || (_sb_tick - _sb_lastHit) >= 120) {
          _sb_p.putInt("sb_last_core_hit_alert", _sb_tick);
          _sb_urgentActionBarUntilTick = Math.max(_sb_urgentActionBarUntilTick, Number(_sb_srv.tickCount || _sb_tick || 0) + 100);
          _sb_sendActionBarAll(_sb_srv, "§4§l⚠ 【核心受襲警報！】堡壘核心剩餘 " + _sb_p.getInt("sb_core_hp") + "/" + _sb_p.getInt("sb_core_max_hp") + " HP，立即回防！");
          _sb_emitAlert(_sb_srv, _sb_p, "crit", "§c§l[核心受襲警報] §f怪物 [" + _sb_coreAttackerNames.join(", ") + "] 正在攻擊堡壘核心（已高光標記）！剩餘血量：§e" + _sb_p.getInt("sb_core_hp") + " / " + _sb_p.getInt("sb_core_max_hp") + "§f！");
        }
        _sb_updateCoreBossbar(_sb_srv, _sb_p);
      }
    }
  } catch (_sb_tickErr) {
    console.error("[StarfallBastion] Tick error: " + _sb_tickErr);
  }
});

function _sb_cmdDebugConvoy(_s, _w, _p, _pl, _mode) {
  let _m = String(_mode || "once").toLowerCase();
  try {
    let _LB = _sb_cls("com.starfall.bridge.StarfallLogisticsBridge");
    if (!_LB || typeof _LB.convoyDebugCommand !== "function") {
      if (_pl) _pl.tell("§c[ConvoyDiag] 側載模組 StarfallLogisticsBridge 尚未更新（需冷更新 jar）。");
      return 0;
    }
    _LB.convoyDebugCommand(_pl, _m);
    if (_m !== "off") {
      let _cx = _p.getInt("sb_core_x"), _cy = _p.getInt("sb_core_y"), _cz = _p.getInt("sb_core_z");
      let _wlv = Math.max(1, _p.getInt("sb_wall_lv"));
      let _r = (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(_wlv) : 36;
      let _specs = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _p) : [];
      let _nowT = Number(_s.tickCount);
      for (let _i = 0; _i < _specs.length; _i++) {
        let _g = _specs[_i];
        let _gy = (_g.gy !== undefined) ? _g.gy : _cy;
        let _key = _r + "_" + _g.dir;
        let _blkId = _w ? String(_w.getBlock(_g.gx, _gy + 1, _g.gz).id || "") : "?";
        let _physOpen = (_blkId === "minecraft:air");
        let _manual = (typeof _sb_gateManualUntil !== "undefined" && (_sb_gateManualUntil[_key] || 0) > _nowT);
        let _gLine = "[ConvoyDiag] Gate " + _g.dir + " (" + _g.gx + "," + _gy + "," + _g.gz + ") physOpen=" + _physOpen + " blk=" + _blkId + " manualLock=" + _manual;
        console.info(_gLine);
        if (_pl) _pl.tell("§7" + _gLine);
      }
    }
  } catch (_eDbgCv) {
    if (_pl) _pl.tell("§c[ConvoyDiag] 執行失敗：" + _eDbgCv);
  }
  return 1;
}

function _sb_cmdDebugNpcPath(_pl, _mode, _radius) {
  if (!_pl) return 0;
  try {
    let _Nav = _sb_cls("com.starfall.bridge.StarfallRoadNav");
    if (!_Nav) {
      _pl.tell("§c[NPC路徑除錯] 側載模組 StarfallRoadNav 未載入（需冷更新側載 jar）。");
      return 0;
    }
    _Nav.debugCommand(_pl, String(_mode || "on"), Number(_radius || 64));
  } catch (_eDbgNav) {
    _pl.tell("§c[NPC路徑除錯] 執行失敗：" + _eDbgNav);
  }
  return 1;
}

function _sb_cmdDebugWallSeal(_w, _p, _pl) {
  if (typeof _sb_sealBasePerimeter !== "function") return 0;
  let _n = _sb_sealBasePerimeter(_w, _p);
  let _msg = (_n < 0)
    ? "§e[外牆封縫] §f基地外牆區塊尚未載入，請靠近基地後重試。"
    : ("§a[外牆封縫] §f已掃描八角外牆一圈，填補 §e" + _n + "§f 格缺口。");
  if (_pl) _pl.tell(_msg);
  else console.info("[StarfallBastion] " + _msg);
  return 1;
}

ServerEvents.commandRegistry(_sb_ev => {
  try {
    let _sb_Cmd = _sb_ev.commands;
    let _sb_StrArg = _sb_cls("com.mojang.brigadier.arguments.StringArgumentType");
    let _sb_IntArg = _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType");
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
        .then(
          _sb_Cmd.literal("sound")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchSound(_s, _p, _pl, "status")))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchSound(_s, _p, _pl, "status"))))
            .then(_sb_Cmd.literal("mute").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchSound(_s, _p, _pl, "mute"))))
            .then(_sb_Cmd.literal("low").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchSound(_s, _p, _pl, "low"))))
            .then(_sb_Cmd.literal("medium").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchSound(_s, _p, _pl, "medium"))))
            .then(_sb_Cmd.literal("full").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchSound(_s, _p, _pl, "full"))))
            .then(
              _sb_Cmd.argument("percent", _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").integer(0, 100))
                .executes(_sb_ctx => {
                  let _s = _sb_ctx.source.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _pl = null;
                  try { _pl = _sb_ctx.source.player; } catch (_e) {}
                  let _pct = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "percent"));
                  return _sb_cmdArchSound(_s, _p, _pl, String(_pct));
                })
            )
        )
        .then(
          _sb_Cmd.literal("architect")
            .requires(_sb_src => _sb_src.hasPermission(2))
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchitect(_s, _w, _p, _pl, "list")))
            .then(_sb_Cmd.literal("list").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchitect(_s, _w, _p, _pl, "list"))))
            .then(_sb_Cmd.literal("citadel_rebuild").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchitect(_s, _w, _p, _pl, "citadel_rebuild"))))
            .then(_sb_Cmd.literal("outpost_rebuild").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdArchitect(_s, _w, _p, _pl, "outpost_rebuild"))))
        )
        .then(
          _sb_Cmd.literal("debug")
            .requires(_sb_src => _sb_src.hasPermission(2))
            .then(_sb_Cmd.literal("wallseal").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugWallSeal(_w, _p, _pl))))
            .then(
              _sb_Cmd.literal("convoy")
                .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugConvoy(_s, _w, _p, _pl, "once")))
                .then(_sb_Cmd.literal("on").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugConvoy(_s, _w, _p, _pl, "on"))))
                .then(_sb_Cmd.literal("off").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugConvoy(_s, _w, _p, _pl, "off"))))
                .then(_sb_Cmd.literal("once").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugConvoy(_s, _w, _p, _pl, "once"))))
            )
            .then(
              _sb_Cmd.literal("npcpath")
                .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugNpcPath(_pl, "on", 64)))
                .then(_sb_Cmd.literal("off").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugNpcPath(_pl, "off", 64))))
                .then(_sb_Cmd.literal("once").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugNpcPath(_pl, "once", 64))))
                .then(
                  _sb_Cmd.literal("guard")
                    .then(_sb_Cmd.literal("on").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugNpcPath(_pl, "guard_on", 64))))
                    .then(_sb_Cmd.literal("off").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdDebugNpcPath(_pl, "guard_off", 64))))
                )
                .then(
                  _sb_Cmd.argument("radius", _sb_IntArg.integer(8, 160))
                    .executes(_sb_ctx => {
                      let _pl = null;
                      try { _pl = _sb_ctx.source.player; } catch (_e) {}
                      return _sb_cmdDebugNpcPath(_pl, "on", Number(_sb_IntArg.getInteger(_sb_ctx, "radius")));
                    })
                )
            )
        )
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
          _sb_Cmd.literal("campaign")
            .then(
              _sb_Cmd.literal("reset")
                .executes(_sb_ctx => {
                  let _src = _sb_ctx.source;
                  let _s = _src.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _pl = null;
                  try { _pl = _src.player; } catch (_e) {}
                  if (_src.hasPermission(2) || _p.getBoolean("sb_legacy_migration_required")) {
                    _sb_resetCampaignForReplay(_s, _s.overworld(), _p, _pl);
                    return 1;
                  }
                  if (_p.getBoolean("sb_victory")) {
                    _p.putInt("sb_campaign_reset_req_tick", Number(_s.tickCount));
                    _sb_replyTarget(_pl, "§e[戰役重開確認] §f請於 30 秒內輸入 §a/bastion campaign confirm§f 確認重置為 Day 1 備戰！");
                    return 1;
                  }
                  _sb_replyTarget(_pl, "§c僅限通關後或管理員可使用 /bastion campaign reset。");
                  return 0;
                })
                .then(
                  _sb_Cmd.literal("skip_citadel")
                    .requires(_src => _src.hasPermission(2))
                    .executes(_sb_ctx => {
                      let _src = _sb_ctx.source;
                      let _s = _src.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _pl = null;
                      try { _pl = _src.player; } catch (_e) {}
                      _sb_resetCampaignForReplay(_s, _s.overworld(), _p, _pl, true);
                      return 1;
                    })
                )
            )
            .then(
              _sb_Cmd.literal("confirm")
                .executes(_sb_ctx => {
                  let _src = _sb_ctx.source;
                  let _s = _src.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _pl = null;
                  try { _pl = _src.player; } catch (_e) {}
                  if (_src.hasPermission(2) || _p.getBoolean("sb_legacy_migration_required") || (_p.getBoolean("sb_victory") && _p.getInt("sb_campaign_reset_req_tick") > 0 && (Number(_s.tickCount) - _p.getInt("sb_campaign_reset_req_tick")) <= 600)) {
                    _sb_resetCampaignForReplay(_s, _s.overworld(), _p, _pl);
                    return 1;
                  }
                  _sb_replyTarget(_pl, "§c請先執行 /bastion campaign reset 再確認。");
                  return 0;
                })
            )
            .then(
              _sb_Cmd.literal("relocate")
                .executes(_sb_ctx => {
                  let _src = _sb_ctx.source;
                  let _s = _src.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _pl = null;
                  try { _pl = _src.player; } catch (_e) {}
                  if (_src.hasPermission(2)) {
                    _sb_relocateCampaign(_s, _s.overworld(), _p, _pl);
                    return 1;
                  }
                  _p.putInt("sb_relocate_req_tick", Number(_s.tickCount));
                  _sb_replyTarget(_pl, "§e[異地遷建確認] §f將於遠距未開發空域尋找新戰區重開基地，請於 30 秒內輸入 §a/bastion relocate confirm§f 確認！");
                  return 1;
                })
                .then(
                  _sb_Cmd.literal("arm")
                    .executes(_sb_ctx => {
                      let _src = _sb_ctx.source;
                      let _s = _src.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _pl = null;
                      try { _pl = _src.player; } catch (_e) {}
                      _p.putInt("sb_relocate_req_tick", Number(_s.tickCount));
                      _sb_replyTarget(_pl, "§e[異地遷建確認] §f將於遠距未開發空域尋找新戰區重開基地，請於 15 秒內再次點擊「確認搬遷」或輸入 §a/bastion relocate confirm§f 執行！");
                      return 1;
                    })
                )
                .then(
                  _sb_Cmd.literal("confirm")
                    .executes(_sb_ctx => {
                      let _src = _sb_ctx.source;
                      let _s = _src.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _pl = null;
                      try { _pl = _src.player; } catch (_e) {}
                      if (_src.hasPermission(2) || (_p.getInt("sb_relocate_req_tick") > 0 && (Number(_s.tickCount) - _p.getInt("sb_relocate_req_tick")) <= 600)) {
                        _sb_relocateCampaign(_s, _s.overworld(), _p, _pl);
                        return 1;
                      }
                      _sb_replyTarget(_pl, "§c請先執行 /bastion relocate 再確認。");
                      return 0;
                    })
                )
            )
        )
        .then(
          _sb_Cmd.literal("relocate")
            .executes(_sb_ctx => {
              let _src = _sb_ctx.source;
              let _s = _src.server;
              let _p = _s.persistentData;
              _sb_ensureDefaults(_p);
              let _pl = null;
              try { _pl = _src.player; } catch (_e) {}
              if (_src.hasPermission(2)) {
                _sb_relocateCampaign(_s, _s.overworld(), _p, _pl);
                return 1;
              }
              _p.putInt("sb_relocate_req_tick", Number(_s.tickCount));
              _sb_replyTarget(_pl, "§e[異地遷建確認] §f將於遠距未開發空域尋找新戰區重開基地，請於 30 秒內輸入 §a/bastion relocate confirm§f 確認！");
              return 1;
            })
            .then(
              _sb_Cmd.literal("arm")
                .executes(_sb_ctx => {
                  let _src = _sb_ctx.source;
                  let _s = _src.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _pl = null;
                  try { _pl = _src.player; } catch (_e) {}
                  _p.putInt("sb_relocate_req_tick", Number(_s.tickCount));
                  _sb_replyTarget(_pl, "§e[異地遷建確認] §f將於遠距未開發空域尋找新戰區重開基地，請於 15 秒內再次點擊「確認搬遷」或輸入 §a/bastion relocate confirm§f 執行！");
                  return 1;
                })
            )
            .then(
              _sb_Cmd.literal("confirm")
                .executes(_sb_ctx => {
                  let _src = _sb_ctx.source;
                  let _s = _src.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _pl = null;
                  try { _pl = _src.player; } catch (_e) {}
                  if (_src.hasPermission(2) || (_p.getInt("sb_relocate_req_tick") > 0 && (Number(_s.tickCount) - _p.getInt("sb_relocate_req_tick")) <= 600)) {
                    _sb_relocateCampaign(_s, _s.overworld(), _p, _pl);
                    return 1;
                  }
                  _sb_replyTarget(_pl, "§c請先執行 /bastion relocate 再確認。");
                  return 0;
                })
            )
        )
        .then(_sb_Cmd.literal("selfrevive").executes(_sb_exec((_s, _w, _p, _pl) => { if (_pl) _sb_trySoloSelfRevive(_s, _p, _pl); })))
        .then(
          _sb_Cmd.literal("ransom")
            .then(
              _sb_Cmd.argument("target", _sb_StrArg.word())
                .executes(_sb_ctx => {
                  try {
                    let _s = _sb_ctx.source.server;
                    let _p = _s.persistentData;
                    _sb_ensureDefaults(_p);
                    let _pl = null;
                    try { _pl = _sb_ctx.source.player; } catch (_e) {}
                    let _tName = String(_sb_StrArg.getString(_sb_ctx, "target"));
                    if (_pl) _sb_tryRansomTeammate(_s, _p, _pl, _tName);
                    return 1;
                  } catch (_eRanCmd) {
                    return 0;
                  }
                })
            )
        )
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
            .then(_sb_Cmd.literal("tp").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "tp"))))
            .then(_sb_Cmd.literal("ops").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdRadial(_s, _w, _p, _pl, "ops"))))
        )
        .then(
          _sb_Cmd.literal("guard")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuard(_s, _w, _p, _pl)))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuard(_s, _w, _p, _pl))))
            .then(
              _sb_Cmd.literal("order")
                .then(_sb_Cmd.literal("hold").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuardOrder(_s, _w, _p, _pl, "hold"))))
                .then(_sb_Cmd.literal("follow").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuardOrder(_s, _w, _p, _pl, "follow"))))
                .then(_sb_Cmd.literal("outpost").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuardOrder(_s, _w, _p, _pl, "outpost"))))
            )
            .then(
              _sb_Cmd.literal("recall")
                .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuardRecall(_s, _w, _p, _pl, false)))
                .then(_sb_Cmd.literal("force").requires(_src => _src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdGuardRecall(_s, _w, _p, _pl, true))))
            )
        )
        .then(
          _sb_Cmd.literal("repair")
            .then(_sb_Cmd.literal("scan").executes(_sb_exec((_s, _w, _p, _pl) => _sb_scanAndSyncDamagedGhosts(_s, _w, _p, _pl))))
            .then(_sb_Cmd.literal("confirm").executes(_sb_exec((_s, _w, _p, _pl) => _sb_confirmDroneRepair(_s, _w, _p, _pl))))
            .then(_sb_Cmd.literal("all").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUnifiedBaseRepair === "function") _sb_cmdUnifiedBaseRepair(_s, _w, _p, _pl, false);
            })))
            .then(_sb_Cmd.literal("preview").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUnifiedBaseRepair === "function") _sb_cmdUnifiedBaseRepair(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("pregen")
            .requires(_sb_src => _sb_src.hasPermission(2))
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              let _pcx = _p.getInt("sb_core_x");
              let _pcz = _p.getInt("sb_core_z");
              _s.runCommandSilent("chunky world minecraft:overworld");
              _s.runCommandSilent("chunky center " + _pcx + " " + _pcz);
              _s.runCommandSilent("chunky radius 800");
              _s.runCommandSilent("chunky start");
              _sb_replyTarget(_pl, "§b[Chunky 預載] §f已以基地核心 (" + _pcx + ", " + _pcz + ") 為中心啟動半徑 §e800 格§f主世界區塊預生成（可用 /bastion pregen cancel 中止）。");
            }))
            .then(_sb_Cmd.literal("cancel").executes(_sb_exec((_s, _w, _p, _pl) => {
              _s.runCommandSilent("chunky cancel");
              _sb_replyTarget(_pl, "§e[Chunky 預載] §f已送出預生成取消指令。");
            })))
            .then(
              _sb_Cmd.argument("radius", _sb_StrArg.word())
                .executes(_sb_ctx => {
                  let _s = _sb_ctx.source.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _pl = null;
                  try { _pl = _sb_ctx.source.player; } catch (_e) {}
                  let _rawR = String(_sb_StrArg.getString(_sb_ctx, "radius")).trim().toLowerCase();
                  if (_rawR === "cancel") {
                    _s.runCommandSilent("chunky cancel");
                    _sb_replyTarget(_pl, "§e[Chunky 預載] §f已送出預生成取消指令。");
                    return 1;
                  }
                  let _r = Math.max(200, Math.min(1600, parseInt(_rawR, 10) || 800));
                  let _pcx = _p.getInt("sb_core_x");
                  let _pcz = _p.getInt("sb_core_z");
                  _s.runCommandSilent("chunky world minecraft:overworld");
                  _s.runCommandSilent("chunky center " + _pcx + " " + _pcz);
                  _s.runCommandSilent("chunky radius " + _r);
                  _s.runCommandSilent("chunky start");
                  _sb_replyTarget(_pl, "§b[Chunky 預載] §f已啟動基地核心 (" + _pcx + ", " + _pcz + ") 半徑 §e" + _r + " 格§f主世界區塊預生成。");
                  return 1;
                })
            )
        )
        .then(
          _sb_Cmd.literal("ammo")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (!_pl) { _s.tell("§e[虛擬彈藥庫] 此指令需由玩家於遊戲內查詢。"); return; }
              let _VA = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
              _VA.syncPlayer(_pl);
              _pl.tell(_VA.formatSummary(_pl));
            }))
        )
        .then(
          _sb_Cmd.literal("economy")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
              let _teamC = Number(_VE.getTeamTotalCopper(_s));
              _sb_replyTarget(_pl || _s, "§6[基地統一金庫] §f統一金庫總額=" + _teamC + "銅 (" + _VE.formatCoins(_teamC) + ")");
              if (typeof _sb_formatPublicResourcesLines === "function") {
                let _poolEco = _sb_formatPublicResourcesLines(_s.overworld(), _p);
                _sb_replyTarget(_pl || _s, "§b[公共資源池] §f" + _poolEco.compact);
              }
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
              let _teamC = Number(_VE.getTeamTotalCopper(_s));
              _sb_replyTarget(_pl || _s, "§6[基地統一金庫] §f統一金庫總額=" + _teamC + "銅 (" + _VE.formatCoins(_teamC) + ")");
              if (typeof _sb_formatPublicResourcesLines === "function") {
                let _poolEco2 = _sb_formatPublicResourcesLines(_s.overworld(), _p);
                _sb_replyTarget(_pl || _s, "§b[公共資源池] §f" + _poolEco2.compact);
              }
            })))
            .then(
              _sb_Cmd.literal("add")
                .requires(_sb_src => _sb_src.hasPermission(2))
                .then(
                  _sb_Cmd.argument("amount", _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").integer(1, 1000000))
                    .executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _amt = _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "amount");
                      let _pl = null;
                      try { _pl = _sb_ctx.source.player; } catch (_e) {}
                      if (!_pl && _s.players.size() > 0) _pl = _s.players.get(0);
                      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
                      let _newBal = Number(_VE.addVaultBalance(_s, _amt));
                      _sb_updateBaseVaultDisplay(_s, _s.overworld(), _p, true);
                      _sb_replyTarget(_pl || _s, "§6[基地統一金庫] §f已匯入 §e" + _amt + " 銅§f，統一金庫總額=" + _newBal + " (" + _VE.formatCoins(_newBal) + ")");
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
                  _sb_Cmd.argument("dmg", _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").integer(1, 5000))
                    .executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _dir = String(_sb_StrArg.getString(_sb_ctx, "dir")).toLowerCase();
                      let _dmg = _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "dmg");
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
            .then(_sb_Cmd.literal("restart").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPower(_s, _w, _p, _pl, "restart"))))
            .then(_sb_Cmd.literal("battery").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_activateBackupBattery === "function") _sb_activateBackupBattery(_s, _w, _p, _pl, false);
            })))
            .then(_sb_Cmd.literal("upgrade").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPower(_s, _w, _p, _pl, "upgrade"))))
            .then(_sb_Cmd.literal("disaster").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdPower(_s, _w, _p, _pl, "disaster"))))
        )
        .then(
          _sb_Cmd.literal("turret")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdTurret(_s, _w, _p, _pl, "status", "")))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdTurret(_s, _w, _p, _pl, "status", ""))))
            .then(_sb_Cmd.literal("upgrade").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdTurret(_s, _w, _p, _pl, "upgrade", ""))))
            .then(
              _sb_Cmd.literal("mode")
                .then(_sb_Cmd.literal("balanced").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdTurret(_s, _w, _p, _pl, "mode", "balanced"))))
                .then(_sb_Cmd.literal("ap").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdTurret(_s, _w, _p, _pl, "mode", "ap"))))
                .then(_sb_Cmd.literal("aa").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdTurret(_s, _w, _p, _pl, "mode", "aa"))))
            )
            .then(
              _sb_Cmd.literal("resupply")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdTurretResupply === "function") _sb_cmdTurretResupply(_s, _w, _p, _pl, false);
                }))
                .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdTurretResupply === "function") _sb_cmdTurretResupply(_s, _w, _p, _pl, true);
                })))
            )
        )
        .then(
          _sb_Cmd.literal("bloodmoon")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdBloodMoon(_s, _w, _p, _pl, "status")))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdBloodMoon(_s, _w, _p, _pl, "status"))))
            .then(_sb_Cmd.literal("start").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdBloodMoon(_s, _w, _p, _pl, "start"))))
            .then(_sb_Cmd.literal("clear").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdBloodMoon(_s, _w, _p, _pl, "clear"))))
        )
        .then(
          _sb_Cmd.literal("contract")
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdContract(_s, _w, _p, _pl, "status", "")))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdContract(_s, _w, _p, _pl, "status", ""))))
            .then(
              _sb_Cmd.literal("accept")
                .executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdContract(_s, _w, _p, _pl, "accept", "nest_clearout")))
                .then(_sb_Cmd.literal("nest_clearout").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdContract(_s, _w, _p, _pl, "accept", "nest_clearout"))))
                .then(_sb_Cmd.literal("convoy_escort").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdContract(_s, _w, _p, _pl, "accept", "convoy_escort"))))
                .then(_sb_Cmd.literal("armored_push").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdContract(_s, _w, _p, _pl, "accept", "armored_push"))))
            )
            .then(_sb_Cmd.literal("abandon").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdContract(_s, _w, _p, _pl, "abandon", ""))))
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
            .then(_sb_Cmd.literal("ion").executes(_sb_exec((_s, _w, _p, _pl) => _sb_cmdWeather(_s, _w, _p, _pl, "thunder"))))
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
            .executes(_sb_exec((_s, _w, _p, _pl) => _sb_handleNukeCmd(_s, _p, _pl)))
        )
        .then(
          _sb_Cmd.literal("shop")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (_pl && typeof _sb_openCategoryShop === "function") {
                if (!_sb_canPlayerOpenShopHere(_p, _pl, "qm_tactical")) {
                  _pl.tell("§c[無法遠端交易] §f戰術手機不提供遠端商店，請返回主基地找 §e軍需官 NPC §f或前往 §b已升級的我方前哨站 (Lv1+) §f交易！");
                  return;
                }
                _sb_openCategoryShop(_s, _w, _p, _pl, "qm_tactical");
              }
            }))
            .then(
              _sb_Cmd.argument("cat", _sb_StrArg.word())
                .executes(_sb_ctx => {
                  try {
                    let _s = _sb_ctx.source.server;
                    let _p = _s.persistentData;
                    _sb_ensureDefaults(_p);
                    let _cat = String(_sb_StrArg.getString(_sb_ctx, "cat"));
                    let _pl = _sb_ctx.source.player;
                    if (_pl && !_sb_canPlayerOpenShopHere(_p, _pl, _cat)) {
                      _pl.tell("§c[無法遠端交易] §f戰術手機不提供遠端商店，請返回主基地找 §e軍需官 NPC §f或前往 §b已升級的我方前哨站 (Lv1+) §f交易！");
                      return 0;
                    }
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
        .then(
          _sb_Cmd.literal("shop_legacy")
            .then(
              _sb_Cmd.argument("cat", _sb_StrArg.word())
                .executes(_sb_ctx => {
                  try {
                    let _s = _sb_ctx.source.server;
                    let _p = _s.persistentData;
                    _sb_ensureDefaults(_p);
                    let _cat = String(_sb_StrArg.getString(_sb_ctx, "cat"));
                    let _pl = _sb_ctx.source.player;
                    if (_pl && typeof _pl.tell === "function") {
                      _pl.tell("§e[商店] §f傳統交易視窗已停用，直接開啟星殞購買面板。");
                    }
                    _sb_openCategoryShop(_s, _s.overworld(), _p, _pl, _cat);
                    return 1;
                  } catch (_eShL) {
                    return 0;
                  }
                })
            )
        )
        .then(
          _sb_Cmd.literal("shop_autobuy")
            .executes(_sb_ctx => {
              try {
                let _s = _sb_ctx.source.server;
                let _p = _s.persistentData;
                _sb_ensureDefaults(_p);
                let _pl = _sb_ctx.source.player;
                _sb_autoBuyLoadout(_s, _s.overworld(), _p, _pl, "qm_ammo");
                return 1;
              } catch (_eAb0) {
                console.warn("[StarfallBastion] Shop autobuy cmd error: " + _eAb0);
                return 0;
              }
            })
            .then(
              _sb_Cmd.argument("cat", _sb_StrArg.word())
                .executes(_sb_ctx => {
                  try {
                    let _s = _sb_ctx.source.server;
                    let _p = _s.persistentData;
                    _sb_ensureDefaults(_p);
                    let _cat = String(_sb_StrArg.getString(_sb_ctx, "cat"));
                    let _pl = _sb_ctx.source.player;
                    _sb_autoBuyLoadout(_s, _s.overworld(), _p, _pl, _cat);
                    return 1;
                  } catch (_eAb1) {
                    console.warn("[StarfallBastion] Shop autobuy cat cmd error: " + _eAb1);
                    return 0;
                  }
                })
            )
        )
        .then(
          _sb_Cmd.literal("shop_buy")
            .then(
              _sb_Cmd.argument("cat", _sb_StrArg.word())
                .then(
                  _sb_Cmd.argument("idx", _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").integer(0, 128))
                    .executes(_sb_ctx => {
                      try {
                        let _IntArg = _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType");
                        let _s = _sb_ctx.source.server;
                        let _p = _s.persistentData;
                        _sb_ensureDefaults(_p);
                        let _cat = String(_sb_StrArg.getString(_sb_ctx, "cat"));
                        let _idx = Number(_IntArg.getInteger(_sb_ctx, "idx"));
                        let _pl = _sb_ctx.source.player;
                        _sb_buyShopOffer(_s, _s.overworld(), _p, _pl, _cat, _idx, 1);
                        return 1;
                      } catch (_eSb1) {
                        console.warn("[StarfallBastion] Shop buy cmd error: " + _eSb1);
                        return 0;
                      }
                    })
                    .then(
                      _sb_Cmd.argument("qty", _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").integer(1, 16))
                        .executes(_sb_ctx => {
                          try {
                            let _IntArg2 = _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType");
                            let _s = _sb_ctx.source.server;
                            let _p = _s.persistentData;
                            _sb_ensureDefaults(_p);
                            let _cat = String(_sb_StrArg.getString(_sb_ctx, "cat"));
                            let _idx = Number(_IntArg2.getInteger(_sb_ctx, "idx"));
                            let _qty = Number(_IntArg2.getInteger(_sb_ctx, "qty"));
                            let _pl = _sb_ctx.source.player;
                            _sb_buyShopOffer(_s, _s.overworld(), _p, _pl, _cat, _idx, _qty);
                            return 1;
                          } catch (_eSb2) {
                            console.warn("[StarfallBastion] Shop buy qty cmd error: " + _eSb2);
                            return 0;
                          }
                        })
                    )
                )
            )
        )
        .then(
          _sb_Cmd.literal("stellar_strike")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_fireStellarCannonStrike === "function") {
                _sb_fireStellarCannonStrike(_s, _w, _p, _pl, false);
              }
            }))
        )
        .then(
          _sb_Cmd.literal("orbital_export")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_launchOrbitalOreExport === "function") {
                _sb_launchOrbitalOreExport(_s, _w, _p, _pl, false);
              }
            }))
        )
        .then(
          _sb_Cmd.literal("drop_crate")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (_p.getBoolean("sb_airdrop_active")) {
                let _ax = _p.getInt("sb_airdrop_x");
                let _ay = _p.getInt("sb_airdrop_y");
                let _az = _p.getInt("sb_airdrop_z");
                if (_pl) _pl.tell("§6[星殞空投信標] §f目前活躍座標：§e(" + _ax + ", " + _ay + ", " + _az + ")§f｜已奪取 §a" + _p.getInt("sb_airdrop_claim_count") + "§f 次");
              } else if (_pl) {
                _pl.tell("§7[星殞空投信標] §f目前場上無未領取空投（累計奪取 §e" + _p.getInt("sb_airdrop_claim_count") + "§f 次）。");
              }
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (_p.getBoolean("sb_airdrop_active")) {
                let _ax = _p.getInt("sb_airdrop_x");
                let _ay = _p.getInt("sb_airdrop_y");
                let _az = _p.getInt("sb_airdrop_z");
                if (_pl) _pl.tell("§6[星殞空投信標] §f目前活躍座標：§e(" + _ax + ", " + _ay + ", " + _az + ")§f｜已奪取 §a" + _p.getInt("sb_airdrop_claim_count") + "§f 次");
              } else if (_pl) {
                _pl.tell("§7[星殞空投信標] §f目前場上無未領取空投（累計奪取 §e" + _p.getInt("sb_airdrop_claim_count") + "§f 次）。");
              }
            })))
            .then(_sb_Cmd.literal("spawn").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_spawnStarfallAirdrop === "function") {
                _sb_spawnStarfallAirdrop(_s, _w, _p, true);
              }
            })))
        )
        .then(
          _sb_Cmd.literal("mvp")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              let _sum = _sb_formatMvpSummary(_p);
              let _msgM = "§b§l[星殞堡壘 MVP 戰功榜] §f" + _sum + " §7| §e砲塔擊殺:" + _p.getInt("sb_turret_kills") + " 恆星砲:" + _p.getInt("sb_ct_cannon_strikes") + " 軌道礦運:" + _p.getInt("sb_ct_orbital_exports") + " 空投奪取:" + _p.getInt("sb_airdrop_claim_count") + " 力場吸收:" + _p.getInt("sb_mffs_shield_absorbed") + " 地雷擊殺:" + _p.getInt("sb_minefield_kills") + " 載具維修:" + _p.getInt("sb_helipad_repairs") + " 維修槌:" + _p.getInt("sb_repair_hammer_uses");
              _s.tell(_msgM);
            }))
        )
        .then(
          _sb_Cmd.literal("tp")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              let _chk = _sb_validateTpPayload(_pl);
              if (!_chk.ok && _pl) { _pl.tell(_chk.reason); return; }
              if (typeof _sb_cmdOutpostHubTp === "function") _sb_cmdOutpostHubTp(_s, _w, _p, _pl, "list", "");
              else _sb_replyTarget(_pl || _s, "§b[前哨傳送樞紐] §f2.0 版改由前哨傳送樞紐發動躍遷（攜帶重型貨箱禁止傳送）。");
            }))
            .then(_sb_Cmd.literal("list").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostHubTp === "function") _sb_cmdOutpostHubTp(_s, _w, _p, _pl, "list", "");
              else _sb_replyTarget(_pl || _s, "§b[前哨傳送樞紐] §f2.0 版改由前哨傳送樞紐發動躍遷（攜帶重型貨箱禁止傳送）。");
            })))
            .then(_sb_Cmd.literal("core").executes(_sb_exec((_s, _w, _p, _pl) => {
              let _chk = _sb_validateTpPayload(_pl);
              if (!_chk.ok && _pl) { _pl.tell(_chk.reason); return; }
              if (typeof _sb_cmdOutpostHubTp === "function") _sb_cmdOutpostHubTp(_s, _w, _p, _pl, "core", "");
              else _sb_replyTarget(_pl || _s, "§b[前哨傳送樞紐] §f2.0 版改由前哨傳送樞紐發動躍遷（攜帶重型貨箱禁止傳送）。");
            })))
            .then(
              _sb_Cmd.literal("outpost")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  let _chk = _sb_validateTpPayload(_pl);
                  if (!_chk.ok && _pl) { _pl.tell(_chk.reason); return; }
                  if (typeof _sb_cmdOutpostHubTp === "function") _sb_cmdOutpostHubTp(_s, _w, _p, _pl, "outpost", "");
                  else _sb_replyTarget(_pl || _s, "§b[前哨傳送樞紐] §f2.0 版改由前哨傳送樞紐發動躍遷（攜帶重型貨箱禁止傳送）。");
                }))
                .then(_sb_Cmd.argument("target", _sb_StrArg.word()).executes(_sb_ctx => {
                  let _s = _sb_ctx.source.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _t = String(_sb_StrArg.getString(_sb_ctx, "target"));
                  let _pl = _sb_ctx.source.player;
                  let _chk = _sb_validateTpPayload(_pl);
                  if (!_chk.ok && _pl) { _pl.tell(_chk.reason); return 1; }
                  if (typeof _sb_cmdOutpostHubTp === "function") _sb_cmdOutpostHubTp(_s, _s.overworld(), _p, _pl, "outpost", _t);
                  else _sb_replyTarget(_pl || _s, "§b[前哨傳送樞紐] §f2.0 版改由前哨傳送樞紐發動躍遷（攜帶重型貨箱禁止傳送）。");
                  return 1;
                }))
            )
            .then(
              _sb_Cmd.literal("miner")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  let _chk = _sb_validateTpPayload(_pl);
                  if (!_chk.ok && _pl) { _pl.tell(_chk.reason); return; }
                  if (typeof _sb_cmdOutpostHubTp === "function") _sb_cmdOutpostHubTp(_s, _w, _p, _pl, "miner", "");
                  else _sb_replyTarget(_pl || _s, "§b[前哨傳送樞紐] §f2.0 版改由前哨傳送樞紐發動躍遷（攜帶重型貨箱禁止傳送）。");
                }))
                .then(_sb_Cmd.argument("target", _sb_StrArg.word()).executes(_sb_ctx => {
                  let _s = _sb_ctx.source.server;
                  let _p = _s.persistentData;
                  _sb_ensureDefaults(_p);
                  let _t = String(_sb_StrArg.getString(_sb_ctx, "target"));
                  let _pl = _sb_ctx.source.player;
                  let _chk = _sb_validateTpPayload(_pl);
                  if (!_chk.ok && _pl) { _pl.tell(_chk.reason); return 1; }
                  if (typeof _sb_cmdOutpostHubTp === "function") _sb_cmdOutpostHubTp(_s, _s.overworld(), _p, _pl, "miner", _t);
                  else _sb_replyTarget(_pl || _s, "§b[前哨傳送樞紐] §f2.0 版改由前哨傳送樞紐發動躍遷（攜帶重型貨箱禁止傳送）。");
                  return 1;
                }))
            )
        )
        .then(
          _sb_Cmd.literal("mining_outposts")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMiningOutpostsStatus === "function") _sb_cmdMiningOutpostsStatus(_s, _w, _p, _pl);
            }))
            .then(_sb_Cmd.literal("list").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMiningOutpostsStatus === "function") _sb_cmdMiningOutpostsStatus(_s, _w, _p, _pl);
            })))
        )
        .then(
          _sb_Cmd.literal("slot")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "status"); })))
            .then(_sb_Cmd.literal("power_grid").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "power_grid"); })))
            .then(_sb_Cmd.literal("armory").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "armory"); })))
            .then(_sb_Cmd.literal("medbay").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "medbay"); })))
            .then(_sb_Cmd.literal("hangar").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "hangar"); })))
            .then(_sb_Cmd.literal("b1_storage").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "b1_storage"); })))
            .then(_sb_Cmd.literal("mffs_shield").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "mffs_shield"); })))
            .then(_sb_Cmd.literal("turret_net").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdBaseSlots === "function") _sb_cmdBaseSlots(_s, _w, _p, _pl, "turret_net"); })))
        )
        .then(
          _sb_Cmd.literal("wall")
            .executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "wall", "status"); }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "wall", "status"); })))
            .then(_sb_Cmd.literal("north").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "wall", "north"); })))
            .then(_sb_Cmd.literal("east").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "wall", "east"); })))
            .then(_sb_Cmd.literal("south").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "wall", "south"); })))
            .then(_sb_Cmd.literal("west").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "wall", "west"); })))
        )
        .then(
          _sb_Cmd.literal("gate")
            .executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "gate", "status"); }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "gate", "status"); })))
            .then(_sb_Cmd.literal("north").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "gate", "north"); })))
            .then(_sb_Cmd.literal("east").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "gate", "east"); })))
            .then(_sb_Cmd.literal("south").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "gate", "south"); })))
            .then(_sb_Cmd.literal("west").executes(_sb_exec((_s, _w, _p, _pl) => { if (typeof _sb_cmdDirectionalPerimeter === "function") _sb_cmdDirectionalPerimeter(_s, _w, _p, _pl, "gate", "west"); })))
        )
        .then(
          _sb_Cmd.literal("research")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdResearch === "function") _sb_cmdResearch(_s, _w, _p, _pl, "list", false);
            }))
            .then(_sb_Cmd.literal("list").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdResearch === "function") _sb_cmdResearch(_s, _w, _p, _pl, "list", false);
            })))
            .then(_sb_Cmd.literal("miner_yield").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdResearch === "function") _sb_cmdResearch(_s, _w, _p, _pl, "miner_yield", false);
            })))
            .then(_sb_Cmd.literal("turret_overclock").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdResearch === "function") _sb_cmdResearch(_s, _w, _p, _pl, "turret_overclock", false);
            })))
            .then(_sb_Cmd.literal("guard_augments").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdResearch === "function") _sb_cmdResearch(_s, _w, _p, _pl, "guard_augments", false);
            })))
        )
        .then(
          _sb_Cmd.literal("mffs")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              let _shBuilt = _p.getBoolean("sb_mffs_shield_built");
              let _shHp = _p.getInt("sb_mffs_shield_hp");
              let _shMax = _p.getInt("sb_mffs_shield_max_hp");
              let _shAbs = _p.getInt("sb_mffs_shield_absorbed");
              let _mfBuilt = _p.getBoolean("sb_minefield_built");
              let _mfKills = _p.getInt("sb_minefield_kills");
              let _hpRep = _p.getInt("sb_helipad_repairs");
              _sb_replyTarget(_pl || _s, "§b[MFFS＆智慧防線] §f力場=" + (_shBuilt ? (_shHp + "/" + _shMax + "HP 累計吸收=" + _shAbs) : "未建") + " | 智慧雷區=" + (_mfBuilt ? ("已部署 擊殺=" + _mfKills) : "未建") + " | 停機坪維修=" + _hpRep + " 次");
            }))
        )
        .then(
          _sb_Cmd.literal("ae2")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              let _lvA = (typeof _sb_getAe2Level === "function") ? _sb_getAe2Level(_p) : (_p.getBoolean("sb_ae2_unlocked") ? 1 : 0);
              let _depA = Math.max(0, _p.getInt("sb_hq_alloy_crates_deposited"));
              let _alA = Math.max(0, _p.getInt("sb_team_alloy"));
              if (_pl) _pl.tell("§d[AE2 中樞倉儲] §f當前階級：§b第 " + _lvA + "/3 階§f｜車隊陸運累計入庫貨箱：§e" + _depA + " 箱§f｜團隊精煉合金儲備：§a" + _alA + " 錠");
            }))
            .then(_sb_Cmd.literal("terminal").executes(_sb_exec((_s, _w, _p, _pl) => {
              let _lvT = (typeof _sb_getAe2Level === "function") ? _sb_getAe2Level(_p) : 0;
              if (_lvT < 3) {
                if (_pl) _pl.tell("§e[AE2 中樞倉儲] §f第 1～2 階請至 §bB1 地下室北牆§f 操作本地終端（商店與建設已支援自動扣料）；升至 §b第 3 階§f 即可領取無線合成終端（礦哨產出須由車隊陸運回基地）！");
              } else if (_pl && _pl.inventory && _pl.inventory.find("ae2:wireless_crafting_terminal") === -1) {
                _pl.give(Item.of("ae2:wireless_crafting_terminal", 1));
                _pl.tell("§a[AE2 中樞倉儲] §f已補發 [無線合成終端]。");
              } else if (_pl) {
                _pl.tell("§a[AE2 中樞倉儲] §f你已持有 [無線合成終端]，右鍵即可開倉合成！");
              }
            })))
            .then(_sb_Cmd.literal("resupply").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_ae2FrontlineResupply === "function") {
                _sb_ae2FrontlineResupply(_s, _w, _p, _pl, false);
              }
            })))
            .then(_sb_Cmd.literal("fab").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Fab === "function") {
                _sb_cmdAe2Fab(_s, _w, _p, _pl);
              }
            })))
            .then(_sb_Cmd.literal("stock").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Stock === "function") {
                _sb_cmdAe2Stock(_s, _w, _p, _pl, false);
              }
            })))
        )
        .then(
          _sb_Cmd.literal("drop_pod")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_callOrbitalDropPod === "function") _sb_callOrbitalDropPod(_s, _w, _p, _pl, "here", false);
            }))
            .then(_sb_Cmd.literal("here").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_callOrbitalDropPod === "function") _sb_callOrbitalDropPod(_s, _w, _p, _pl, "here", false);
            })))
            .then(_sb_Cmd.literal("outpost").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_callOrbitalDropPod === "function") _sb_callOrbitalDropPod(_s, _w, _p, _pl, "outpost", false);
            })))
        )
        .then(
          _sb_Cmd.literal("outpost")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostStatus === "function") _sb_cmdOutpostStatus(_s, _w, _p, _pl);
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostStatus === "function") _sb_cmdOutpostStatus(_s, _w, _p, _pl);
            })))
            .then(_sb_Cmd.literal("shop").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (!_pl) { _sb_replyTarget(_s, "§c[前哨商店] 需由玩家執行。"); return; }
              let _opS = (typeof _sb_findNearestFriendlyOutpost === "function") ? _sb_findNearestFriendlyOutpost(_p, _pl, 40) : null;
              if (!_opS || _opS.owner !== "friendly" || !_p.getBoolean("sb_wf_built_" + _opS.idx)) {
                _pl.tell("§e[前哨建設商店] §f請靠近任一已奪取的我方前哨（40m 內）後開啟，或直接右鍵前哨核心！");
                if (typeof _sb_cmdOutpostStatus === "function") _sb_cmdOutpostStatus(_s, _w, _p, _pl);
                return;
              }
              if (typeof _sb_m5_openNativeTerminal === "function") {
                _sb_m5_openNativeTerminal(_s, _pl, "outpost", null, _opS.idx, {});
              }
            })))
            .then(_sb_Cmd.literal("fortify").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostFortify === "function") _sb_cmdOutpostFortify(_s, _w, _p, _pl);
            })))
            .then(
              _sb_Cmd.literal("main_upgrade")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostMain === "function") _sb_upgradeOutpostMain(_s, _w, _p, _pl, null, "cash", false);
                }))
                .then(_sb_Cmd.literal("cash").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostMain === "function") _sb_upgradeOutpostMain(_s, _w, _p, _pl, null, "cash", false);
                })))
                .then(_sb_Cmd.literal("res").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostMain === "function") _sb_upgradeOutpostMain(_s, _w, _p, _pl, null, "res", false);
                })))
                .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostMain === "function") _sb_upgradeOutpostMain(_s, _w, _p, _pl, null, "cash", true);
                })))
            )
            .then(
              _sb_Cmd.literal("branch")
                .then(_sb_Cmd.literal("bunker").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_chooseOutpostBranch === "function") _sb_chooseOutpostBranch(_s, _w, _p, _pl, null, "bunker");
                })))
                .then(_sb_Cmd.literal("medbay").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_chooseOutpostBranch === "function") _sb_chooseOutpostBranch(_s, _w, _p, _pl, null, "medbay");
                })))
                .then(_sb_Cmd.literal("mining").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_chooseOutpostBranch === "function") _sb_chooseOutpostBranch(_s, _w, _p, _pl, null, "mining");
                })))
                .then(_sb_Cmd.literal("motor_depot").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_chooseOutpostBranch === "function") _sb_chooseOutpostBranch(_s, _w, _p, _pl, null, "motor_depot");
                })))
            )
            .then(
              _sb_Cmd.literal("spec")
                .then(_sb_Cmd.literal("bunker").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_applyOutpostSpec === "function") _sb_applyOutpostSpec(_s, _w, _p, _pl, "bunker", null, false);
                })))
                .then(_sb_Cmd.literal("medbay").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_applyOutpostSpec === "function") _sb_applyOutpostSpec(_s, _w, _p, _pl, "medbay", null, false);
                })))
                .then(_sb_Cmd.literal("mining").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_applyOutpostSpec === "function") _sb_applyOutpostSpec(_s, _w, _p, _pl, "mining", null, false);
                })))
                .then(_sb_Cmd.literal("motor_depot").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_applyOutpostSpec === "function") _sb_applyOutpostSpec(_s, _w, _p, _pl, "motor_depot", null, false);
                })))
            )
            .then(
              _sb_Cmd.literal("upgrade")
                .then(_sb_Cmd.literal("garrison").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostGarrison === "function") _sb_upgradeOutpostGarrison(_s, _w, _p, _pl, null, false);
                })))
                .then(_sb_Cmd.literal("resupply").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostResupply === "function") _sb_upgradeOutpostResupply(_s, _w, _p, _pl, null, false);
                })))
                .then(
                  _sb_Cmd.argument("idx", _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").integer(0, 63))
                    .then(
                      _sb_Cmd.literal("garrison")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_upgradeOutpostGarrison === "function") _sb_upgradeOutpostGarrison(_s, _s.overworld(), _p, _pl, _idx, false);
                          return 1;
                        })
                        .then(
                          _sb_Cmd.literal("force")
                            .requires(_sb_src => _sb_src.hasPermission(2))
                            .executes(_sb_ctx => {
                              let _s = _sb_ctx.source.server;
                              let _p = _s.persistentData;
                              _sb_ensureDefaults(_p);
                              let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                              let _pl = _sb_ctx.source.player;
                              if (typeof _sb_upgradeOutpostGarrison === "function") _sb_upgradeOutpostGarrison(_s, _s.overworld(), _p, _pl, _idx, true);
                              return 1;
                            })
                        )
                    )
                    .then(
                      _sb_Cmd.literal("resupply")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_upgradeOutpostResupply === "function") _sb_upgradeOutpostResupply(_s, _s.overworld(), _p, _pl, _idx, false);
                          return 1;
                        })
                        .then(
                          _sb_Cmd.literal("force")
                            .requires(_sb_src => _sb_src.hasPermission(2))
                            .executes(_sb_ctx => {
                              let _s = _sb_ctx.source.server;
                              let _p = _s.persistentData;
                              _sb_ensureDefaults(_p);
                              let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                              let _pl = _sb_ctx.source.player;
                              if (typeof _sb_upgradeOutpostResupply === "function") _sb_upgradeOutpostResupply(_s, _s.overworld(), _p, _pl, _idx, true);
                              return 1;
                            })
                        )
                    )
                )
            )
            .then(
              _sb_Cmd.literal("ammo")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdOutpostBranchStatus === "function") _sb_cmdOutpostBranchStatus(_s, _p, _pl, null, "ammo");
                }))
                .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdOutpostBranchStatus === "function") _sb_cmdOutpostBranchStatus(_s, _p, _pl, null, "ammo");
                })))
                .then(_sb_Cmd.literal("upgrade_cash").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostAmmo === "function") _sb_upgradeOutpostAmmo(_s, _w, _p, _pl, null, "cash", false);
                })))
                .then(_sb_Cmd.literal("upgrade_res").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostAmmo === "function") _sb_upgradeOutpostAmmo(_s, _w, _p, _pl, null, "res", false);
                })))
                .then(_sb_Cmd.literal("buy_cash").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_buyOutpostAmmoStock === "function") _sb_buyOutpostAmmoStock(_s, _w, _p, _pl, null, "cash", false);
                })))
                .then(_sb_Cmd.literal("buy_res").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_buyOutpostAmmoStock === "function") _sb_buyOutpostAmmoStock(_s, _w, _p, _pl, null, "res", false);
                })))
                .then(
                  _sb_Cmd.argument("idx", _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").integer(0, 63))
                    .executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                      let _pl = _sb_ctx.source.player;
                      if (typeof _sb_cmdOutpostBranchStatus === "function") _sb_cmdOutpostBranchStatus(_s, _p, _pl, _idx, "ammo");
                      return 1;
                    })
                    .then(_sb_Cmd.literal("status").executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                      let _pl = _sb_ctx.source.player;
                      if (typeof _sb_cmdOutpostBranchStatus === "function") _sb_cmdOutpostBranchStatus(_s, _p, _pl, _idx, "ammo");
                      return 1;
                    }))
                    .then(
                      _sb_Cmd.literal("upgrade_cash")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_upgradeOutpostAmmo === "function") _sb_upgradeOutpostAmmo(_s, _s.overworld(), _p, _pl, _idx, "cash", false);
                          return 1;
                        })
                        .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_upgradeOutpostAmmo === "function") _sb_upgradeOutpostAmmo(_s, _s.overworld(), _p, _pl, _idx, "cash", true);
                          return 1;
                        }))
                    )
                    .then(
                      _sb_Cmd.literal("upgrade_res")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_upgradeOutpostAmmo === "function") _sb_upgradeOutpostAmmo(_s, _s.overworld(), _p, _pl, _idx, "res", false);
                          return 1;
                        })
                        .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_upgradeOutpostAmmo === "function") _sb_upgradeOutpostAmmo(_s, _s.overworld(), _p, _pl, _idx, "res", true);
                          return 1;
                        }))
                    )
                    .then(
                      _sb_Cmd.literal("buy_cash")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_buyOutpostAmmoStock === "function") _sb_buyOutpostAmmoStock(_s, _s.overworld(), _p, _pl, _idx, "cash", false);
                          return 1;
                        })
                        .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_buyOutpostAmmoStock === "function") _sb_buyOutpostAmmoStock(_s, _s.overworld(), _p, _pl, _idx, "cash", true);
                          return 1;
                        }))
                    )
                    .then(
                      _sb_Cmd.literal("buy_res")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_buyOutpostAmmoStock === "function") _sb_buyOutpostAmmoStock(_s, _s.overworld(), _p, _pl, _idx, "res", false);
                          return 1;
                        })
                        .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_buyOutpostAmmoStock === "function") _sb_buyOutpostAmmoStock(_s, _s.overworld(), _p, _pl, _idx, "res", true);
                          return 1;
                        }))
                    )
                )
            )
            .then(
              _sb_Cmd.literal("veh_depot")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdOutpostBranchStatus === "function") _sb_cmdOutpostBranchStatus(_s, _p, _pl, null, "veh_depot");
                }))
                .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdOutpostBranchStatus === "function") _sb_cmdOutpostBranchStatus(_s, _p, _pl, null, "veh_depot");
                })))
                .then(_sb_Cmd.literal("upgrade").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_upgradeOutpostVehDepot === "function") _sb_upgradeOutpostVehDepot(_s, _w, _p, _pl, null, false);
                })))
                .then(_sb_Cmd.literal("deploy_light").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_deployOutpostVehicle === "function") _sb_deployOutpostVehicle(_s, _w, _p, _pl, null, "light", false);
                })))
                .then(_sb_Cmd.literal("deploy_heavy").executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_deployOutpostVehicle === "function") _sb_deployOutpostVehicle(_s, _w, _p, _pl, null, "heavy", false);
                })))
                .then(
                  _sb_Cmd.argument("idx", _sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").integer(0, 63))
                    .executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                      let _pl = _sb_ctx.source.player;
                      if (typeof _sb_cmdOutpostBranchStatus === "function") _sb_cmdOutpostBranchStatus(_s, _p, _pl, _idx, "veh_depot");
                      return 1;
                    })
                    .then(_sb_Cmd.literal("status").executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                      let _pl = _sb_ctx.source.player;
                      if (typeof _sb_cmdOutpostBranchStatus === "function") _sb_cmdOutpostBranchStatus(_s, _p, _pl, _idx, "veh_depot");
                      return 1;
                    }))
                    .then(
                      _sb_Cmd.literal("upgrade")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_upgradeOutpostVehDepot === "function") _sb_upgradeOutpostVehDepot(_s, _s.overworld(), _p, _pl, _idx, false);
                          return 1;
                        })
                        .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_upgradeOutpostVehDepot === "function") _sb_upgradeOutpostVehDepot(_s, _s.overworld(), _p, _pl, _idx, true);
                          return 1;
                        }))
                    )
                    .then(
                      _sb_Cmd.literal("deploy_light")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_deployOutpostVehicle === "function") _sb_deployOutpostVehicle(_s, _s.overworld(), _p, _pl, _idx, "light", false);
                          return 1;
                        })
                        .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_deployOutpostVehicle === "function") _sb_deployOutpostVehicle(_s, _s.overworld(), _p, _pl, _idx, "light", true);
                          return 1;
                        }))
                    )
                    .then(
                      _sb_Cmd.literal("deploy_heavy")
                        .executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_deployOutpostVehicle === "function") _sb_deployOutpostVehicle(_s, _s.overworld(), _p, _pl, _idx, "heavy", false);
                          return 1;
                        })
                        .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_ctx => {
                          let _s = _sb_ctx.source.server;
                          let _p = _s.persistentData;
                          _sb_ensureDefaults(_p);
                          let _idx = Number(_sb_cls("com.mojang.brigadier.arguments.IntegerArgumentType").getInteger(_sb_ctx, "idx"));
                          let _pl = _sb_ctx.source.player;
                          if (typeof _sb_deployOutpostVehicle === "function") _sb_deployOutpostVehicle(_s, _s.overworld(), _p, _pl, _idx, "heavy", true);
                          return 1;
                        }))
                    )
                )
            )
        )
        .then(
          _sb_Cmd.literal("vehicle")
            .then(_sb_Cmd.literal("rearm").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehicleRearm === "function") _sb_cmdVehicleRearm(_s, _w, _p, _pl, false);
            })))
        )
        .then(
          _sb_Cmd.literal("missile_test")
            .requires(_sb_src => _sb_src.hasPermission(2))
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_launchIncomingMissile === "function") _sb_launchIncomingMissile(_s, _w, _p, true);
            }))
        )
        .then(
          _sb_Cmd.literal("hvt")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHvt === "function") _sb_cmdHvt(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHvt === "function") _sb_cmdHvt(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("spawn").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHvt === "function") _sb_cmdHvt(_s, _w, _p, _pl, "spawn");
            })))
        )
        .then(
          _sb_Cmd.literal("overdrive")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOverdrive === "function") _sb_cmdOverdrive(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOverdrive === "function") _sb_cmdOverdrive(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("drone")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDrone === "function") _sb_cmdDrone(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDrone === "function") _sb_cmdDrone(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("guard").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDrone === "function") _sb_cmdDrone(_s, _w, _p, _pl, "guard");
            })))
            .then(_sb_Cmd.literal("patrol").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDrone === "function") _sb_cmdDrone(_s, _w, _p, _pl, "patrol");
            })))
            .then(_sb_Cmd.literal("hunter").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDrone === "function") _sb_cmdDrone(_s, _w, _p, _pl, "hunter");
            })))
        )
        .then(
          _sb_Cmd.literal("flare")
            .then(
              _sb_Cmd.literal("rally")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdFlare === "function") _sb_cmdFlare(_s, _w, _p, _pl, "rally", false);
                }))
                .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdFlare === "function") _sb_cmdFlare(_s, _w, _p, _pl, "rally", true);
                })))
            )
            .then(
              _sb_Cmd.literal("strike")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdFlare === "function") _sb_cmdFlare(_s, _w, _p, _pl, "strike", false);
                }))
                .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdFlare === "function") _sb_cmdFlare(_s, _w, _p, _pl, "strike", true);
                })))
            )
        )
        .then(
          _sb_Cmd.literal("synergy")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSynergy === "function") _sb_cmdSynergy(_s, _w, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("endless")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEndless === "function") _sb_cmdEndless(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEndless === "function") _sb_cmdEndless(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("enable").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEndless === "function") _sb_cmdEndless(_s, _w, _p, _pl, "enable");
            })))
            .then(_sb_Cmd.literal("disable").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEndless === "function") _sb_cmdEndless(_s, _w, _p, _pl, "disable");
            })))
        )
        .then(
          _sb_Cmd.literal("eject")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_tryVehicleEject === "function") _sb_tryVehicleEject(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_tryVehicleEject === "function") _sb_tryVehicleEject(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("barrage")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBarrage === "function") _sb_cmdBarrage(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBarrage === "function") _sb_cmdBarrage(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("shuttle")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShuttle === "function") _sb_cmdShuttle(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShuttle === "function") _sb_cmdShuttle(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("dispatch").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShuttle === "function") _sb_cmdShuttle(_s, _w, _p, _pl, "dispatch");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShuttle === "function") _sb_cmdShuttle(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("comeback")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdComeback === "function") _sb_cmdComeback(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdComeback === "function") _sb_cmdComeback(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdComeback === "function") _sb_cmdComeback(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdComeback === "function") _sb_cmdComeback(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("radar")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRadar === "function") _sb_cmdRadar(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRadar === "function") _sb_cmdRadar(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("aegis")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegis === "function") _sb_cmdAegis(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegis === "function") _sb_cmdAegis(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("redirector")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRedirector === "function") _sb_cmdRedirector(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRedirector === "function") _sb_cmdRedirector(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("pulse").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRedirector === "function") _sb_cmdRedirector(_s, _w, _p, _pl, "pulse");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRedirector === "function") _sb_cmdRedirector(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("medevac")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMedevac === "function") _sb_cmdMedevac(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMedevac === "function") _sb_cmdMedevac(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("dividend")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDividend === "function") _sb_cmdDividend(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDividend === "function") _sb_cmdDividend(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("payout").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDividend === "function") _sb_cmdDividend(_s, _w, _p, _pl, "payout");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDividend === "function") _sb_cmdDividend(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("minefield_rearm")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinefieldRearm === "function") _sb_cmdMinefieldRearm(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinefieldRearm === "function") _sb_cmdMinefieldRearm(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("convoy")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConvoy === "function") _sb_cmdConvoy(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConvoy === "function") _sb_cmdConvoy(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("start").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConvoy === "function") _sb_cmdConvoy(_s, _w, _p, _pl, "start");
            })))
            .then(_sb_Cmd.literal("complete").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConvoy === "function") _sb_cmdConvoy(_s, _w, _p, _pl, "complete");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConvoy === "function") _sb_cmdConvoy(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("aa_grid")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAaGrid === "function") _sb_cmdAaGrid(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAaGrid === "function") _sb_cmdAaGrid(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("sweep").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAaGrid === "function") _sb_cmdAaGrid(_s, _w, _p, _pl, "sweep");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAaGrid === "function") _sb_cmdAaGrid(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("ammo_drop")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAmmoDrop === "function") _sb_cmdAmmoDrop(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAmmoDrop === "function") _sb_cmdAmmoDrop(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("threat")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdThreat === "function") _sb_cmdThreat(_s, _w, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("turret_relay")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretRelay === "function") _sb_cmdTurretRelay(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretRelay === "function") _sb_cmdTurretRelay(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretRelay === "function") _sb_cmdTurretRelay(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretRelay === "function") _sb_cmdTurretRelay(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("overclock")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOverclock === "function") _sb_cmdOverclock(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOverclock === "function") _sb_cmdOverclock(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("bunker_drop")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBunkerDrop === "function") _sb_cmdBunkerDrop(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBunkerDrop === "function") _sb_cmdBunkerDrop(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("logistics")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdLogistics === "function") _sb_cmdLogistics(_s, _w, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("decoy")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDecoy === "function") _sb_cmdDecoy(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDecoy === "function") _sb_cmdDecoy(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("grid_surge")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdGridSurge === "function") _sb_cmdGridSurge(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdGridSurge === "function") _sb_cmdGridSurge(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("armor_drop")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArmorDrop === "function") _sb_cmdArmorDrop(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArmorDrop === "function") _sb_cmdArmorDrop(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("salvo")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSalvo === "function") _sb_cmdSalvo(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSalvo === "function") _sb_cmdSalvo(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("airlift")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAirlift === "function") _sb_cmdAirlift(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAirlift === "function") _sb_cmdAirlift(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("illum")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdIllum === "function") _sb_cmdIllum(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdIllum === "function") _sb_cmdIllum(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("hub")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHub === "function") _sb_cmdHub(_s, _w, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("masonry")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMasonry === "function") _sb_cmdMasonry(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMasonry === "function") _sb_cmdMasonry(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("emp_dome")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEmpDome === "function") _sb_cmdEmpDome(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEmpDome === "function") _sb_cmdEmpDome(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("haste_cmd")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHasteCmd === "function") _sb_cmdHasteCmd(_s, _w, _p, _pl, false);
            }))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHasteCmd === "function") _sb_cmdHasteCmd(_s, _w, _p, _pl, true);
            })))
        )
        .then(
          _sb_Cmd.literal("foundry")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFoundry === "function") _sb_cmdFoundry(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFoundry === "function") _sb_cmdFoundry(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("collect").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFoundry === "function") _sb_cmdFoundry(_s, _w, _p, _pl, "collect");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFoundry === "function") _sb_cmdFoundry(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("night_mod")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNightMod === "function") _sb_cmdNightMod(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNightMod === "function") _sb_cmdNightMod(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("roll").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNightMod === "function") _sb_cmdNightMod(_s, _w, _p, _pl, "roll");
            })))
        )
        .then(
          _sb_Cmd.literal("ace")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAce === "function") _sb_cmdAce(_s, _w, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("last_stand")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdLastStand === "function") _sb_cmdLastStand(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdLastStand === "function") _sb_cmdLastStand(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdLastStand === "function") _sb_cmdLastStand(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdLastStand === "function") _sb_cmdLastStand(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("macro")
            .then(
              _sb_Cmd.literal("defense")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdMacro === "function") _sb_cmdMacro(_s, _w, _p, _pl, "defense", false);
                }))
                .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdMacro === "function") _sb_cmdMacro(_s, _w, _p, _pl, "defense", true);
                })))
            )
            .then(
              _sb_Cmd.literal("assault")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdMacro === "function") _sb_cmdMacro(_s, _w, _p, _pl, "assault", false);
                }))
                .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdMacro === "function") _sb_cmdMacro(_s, _w, _p, _pl, "assault", true);
                })))
            )
            .then(
              _sb_Cmd.literal("recovery")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdMacro === "function") _sb_cmdMacro(_s, _w, _p, _pl, "recovery", false);
                }))
                .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdMacro === "function") _sb_cmdMacro(_s, _w, _p, _pl, "recovery", true);
                })))
            )
        )
        .then(
          _sb_Cmd.literal("auto_aegis")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoAegis === "function") _sb_cmdAutoAegis(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoAegis === "function") _sb_cmdAutoAegis(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("on").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoAegis === "function") _sb_cmdAutoAegis(_s, _p, _pl, "on");
            })))
            .then(_sb_Cmd.literal("off").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoAegis === "function") _sb_cmdAutoAegis(_s, _p, _pl, "off");
            })))
        )
        .then(
          _sb_Cmd.literal("upkeep")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUpkeep === "function") _sb_cmdUpkeep(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUpkeep === "function") _sb_cmdUpkeep(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("on").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUpkeep === "function") _sb_cmdUpkeep(_s, _p, _pl, "on");
            })))
            .then(_sb_Cmd.literal("off").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUpkeep === "function") _sb_cmdUpkeep(_s, _p, _pl, "off");
            })))
            .then(_sb_Cmd.literal("run").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUpkeep === "function") _sb_cmdUpkeep(_s, _p, _pl, "run");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUpkeep === "function") _sb_cmdUpkeep(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("beacon")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBeacon === "function") _sb_cmdBeacon(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBeacon === "function") _sb_cmdBeacon(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("deploy").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBeacon === "function") _sb_cmdBeacon(_s, _w, _p, _pl, "deploy");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBeacon === "function") _sb_cmdBeacon(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("warchest")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarchest === "function") _sb_cmdWarchest(_s, _p, _pl, "status", 100);
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarchest === "function") _sb_cmdWarchest(_s, _p, _pl, "status", 100);
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarchest === "function") _sb_cmdWarchest(_s, _p, _pl, "force", 100);
            })))
        )
        .then(
          _sb_Cmd.literal("weakpoint")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWeakpoint === "function") _sb_cmdWeakpoint(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("volley")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVolley === "function") _sb_cmdVolley(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVolley === "function") _sb_cmdVolley(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVolley === "function") _sb_cmdVolley(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVolley === "function") _sb_cmdVolley(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("rally")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRally === "function") _sb_cmdRally(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRally === "function") _sb_cmdRally(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("call").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRally === "function") _sb_cmdRally(_s, _w, _p, _pl, "call");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRally === "function") _sb_cmdRally(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("ration")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRation === "function") _sb_cmdRation(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRation === "function") _sb_cmdRation(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRation === "function") _sb_cmdRation(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRation === "function") _sb_cmdRation(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("boss_cue")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBossCue === "function") _sb_cmdBossCue(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBossCue === "function") _sb_cmdBossCue(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("trigger").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBossCue === "function") _sb_cmdBossCue(_s, _w, _p, _pl, "trigger");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBossCue === "function") _sb_cmdBossCue(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("dispatch")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDispatch === "function") _sb_cmdDispatch(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDispatch === "function") _sb_cmdDispatch(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("send").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDispatch === "function") _sb_cmdDispatch(_s, _p, _pl, "send");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDispatch === "function") _sb_cmdDispatch(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("warroom")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarroom === "function") _sb_cmdWarroom(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("overpulse")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOverpulse === "function") _sb_cmdOverpulse(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOverpulse === "function") _sb_cmdOverpulse(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOverpulse === "function") _sb_cmdOverpulse(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOverpulse === "function") _sb_cmdOverpulse(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("mark_target")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMarkTarget === "function") _sb_cmdMarkTarget(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMarkTarget === "function") _sb_cmdMarkTarget(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("scan").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMarkTarget === "function") _sb_cmdMarkTarget(_s, _w, _p, _pl, "scan");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMarkTarget === "function") _sb_cmdMarkTarget(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("bulkhead")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBulkhead === "function") _sb_cmdBulkhead(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBulkhead === "function") _sb_cmdBulkhead(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("boost").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBulkhead === "function") _sb_cmdBulkhead(_s, _p, _pl, "boost");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBulkhead === "function") _sb_cmdBulkhead(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("salvage")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSalvage === "function") _sb_cmdSalvage(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSalvage === "function") _sb_cmdSalvage(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("convert").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSalvage === "function") _sb_cmdSalvage(_s, _p, _pl, "convert");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSalvage === "function") _sb_cmdSalvage(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("power_boost")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBoost === "function") _sb_cmdPowerBoost(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBoost === "function") _sb_cmdPowerBoost(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("ignite").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBoost === "function") _sb_cmdPowerBoost(_s, _p, _pl, "ignite");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBoost === "function") _sb_cmdPowerBoost(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("crate_drop")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCrateDrop === "function") _sb_cmdCrateDrop(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCrateDrop === "function") _sb_cmdCrateDrop(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("drop").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCrateDrop === "function") _sb_cmdCrateDrop(_s, _p, _pl, "drop");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCrateDrop === "function") _sb_cmdCrateDrop(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("warhorn")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarhorn === "function") _sb_cmdWarhorn(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarhorn === "function") _sb_cmdWarhorn(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("blow").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarhorn === "function") _sb_cmdWarhorn(_s, _p, _pl, "blow");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarhorn === "function") _sb_cmdWarhorn(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("siren")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiren === "function") _sb_cmdSiren(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiren === "function") _sb_cmdSiren(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("sound").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiren === "function") _sb_cmdSiren(_s, _w, _p, _pl, "sound");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiren === "function") _sb_cmdSiren(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("medtent")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMedtent === "function") _sb_cmdMedtent(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMedtent === "function") _sb_cmdMedtent(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("deploy").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMedtent === "function") _sb_cmdMedtent(_s, _p, _pl, "deploy");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMedtent === "function") _sb_cmdMedtent(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("tax")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTax === "function") _sb_cmdTax(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTax === "function") _sb_cmdTax(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("collect").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTax === "function") _sb_cmdTax(_s, _w, _p, _pl, "collect");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTax === "function") _sb_cmdTax(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("nanite")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNanite === "function") _sb_cmdNanite(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNanite === "function") _sb_cmdNanite(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("patch").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNanite === "function") _sb_cmdNanite(_s, _p, _pl, "patch");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNanite === "function") _sb_cmdNanite(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("smoke")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSmoke === "function") _sb_cmdSmoke(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSmoke === "function") _sb_cmdSmoke(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("pop").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSmoke === "function") _sb_cmdSmoke(_s, _w, _p, _pl, "pop");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSmoke === "function") _sb_cmdSmoke(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("readiness")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdReadiness === "function") _sb_cmdReadiness(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdReadiness === "function") _sb_cmdReadiness(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdReadiness === "function") _sb_cmdReadiness(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdReadiness === "function") _sb_cmdReadiness(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("pressure")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPressure === "function") _sb_cmdPressure(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("optics")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOptics === "function") _sb_cmdOptics(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOptics === "function") _sb_cmdOptics(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("engage").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOptics === "function") _sb_cmdOptics(_s, _w, _p, _pl, "engage");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOptics === "function") _sb_cmdOptics(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("gate_crew")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdGateCrew === "function") _sb_cmdGateCrew(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdGateCrew === "function") _sb_cmdGateCrew(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("deploy").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdGateCrew === "function") _sb_cmdGateCrew(_s, _p, _pl, "deploy");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdGateCrew === "function") _sb_cmdGateCrew(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("vault_div")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVaultDiv === "function") _sb_cmdVaultDiv(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVaultDiv === "function") _sb_cmdVaultDiv(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVaultDiv === "function") _sb_cmdVaultDiv(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVaultDiv === "function") _sb_cmdVaultDiv(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("momentum")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMomentum === "function") _sb_cmdMomentum(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("repulsor")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRepulsor === "function") _sb_cmdRepulsor(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRepulsor === "function") _sb_cmdRepulsor(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("pulse").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRepulsor === "function") _sb_cmdRepulsor(_s, _w, _p, _pl, "pulse");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRepulsor === "function") _sb_cmdRepulsor(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("mag_rush")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMagRush === "function") _sb_cmdMagRush(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMagRush === "function") _sb_cmdMagRush(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("send").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMagRush === "function") _sb_cmdMagRush(_s, _p, _pl, "send");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMagRush === "function") _sb_cmdMagRush(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("stabilizer")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStabilizer === "function") _sb_cmdStabilizer(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStabilizer === "function") _sb_cmdStabilizer(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStabilizer === "function") _sb_cmdStabilizer(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStabilizer === "function") _sb_cmdStabilizer(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("orbital_sweep")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOrbitalSweep === "function") _sb_cmdOrbitalSweep(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOrbitalSweep === "function") _sb_cmdOrbitalSweep(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOrbitalSweep === "function") _sb_cmdOrbitalSweep(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOrbitalSweep === "function") _sb_cmdOrbitalSweep(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("shield_bat")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldBat === "function") _sb_cmdShieldBat(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldBat === "function") _sb_cmdShieldBat(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("charge").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldBat === "function") _sb_cmdShieldBat(_s, _p, _pl, "charge");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldBat === "function") _sb_cmdShieldBat(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("stipend")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStipend === "function") _sb_cmdStipend(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStipend === "function") _sb_cmdStipend(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStipend === "function") _sb_cmdStipend(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStipend === "function") _sb_cmdStipend(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("cryo_vent")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCryoVent === "function") _sb_cmdCryoVent(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCryoVent === "function") _sb_cmdCryoVent(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("vent").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCryoVent === "function") _sb_cmdCryoVent(_s, _w, _p, _pl, "vent");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCryoVent === "function") _sb_cmdCryoVent(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("adrenaline")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAdrenaline === "function") _sb_cmdAdrenaline(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAdrenaline === "function") _sb_cmdAdrenaline(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("inject").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAdrenaline === "function") _sb_cmdAdrenaline(_s, _p, _pl, "inject");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAdrenaline === "function") _sb_cmdAdrenaline(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("ammo_voucher")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAmmoVoucher === "function") _sb_cmdAmmoVoucher(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAmmoVoucher === "function") _sb_cmdAmmoVoucher(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAmmoVoucher === "function") _sb_cmdAmmoVoucher(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAmmoVoucher === "function") _sb_cmdAmmoVoucher(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("mine_pulse")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinePulse === "function") _sb_cmdMinePulse(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinePulse === "function") _sb_cmdMinePulse(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("arm").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinePulse === "function") _sb_cmdMinePulse(_s, _w, _p, _pl, "arm");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinePulse === "function") _sb_cmdMinePulse(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("eng_surge")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEngSurge === "function") _sb_cmdEngSurge(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEngSurge === "function") _sb_cmdEngSurge(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("boost").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEngSurge === "function") _sb_cmdEngSurge(_s, _p, _pl, "boost");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEngSurge === "function") _sb_cmdEngSurge(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("armor_grant")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArmorGrant === "function") _sb_cmdArmorGrant(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArmorGrant === "function") _sb_cmdArmorGrant(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArmorGrant === "function") _sb_cmdArmorGrant(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArmorGrant === "function") _sb_cmdArmorGrant(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("arc_net")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArcNet === "function") _sb_cmdArcNet(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArcNet === "function") _sb_cmdArcNet(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArcNet === "function") _sb_cmdArcNet(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdArcNet === "function") _sb_cmdArcNet(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("trauma_kit")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTraumaKit === "function") _sb_cmdTraumaKit(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTraumaKit === "function") _sb_cmdTraumaKit(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("use").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTraumaKit === "function") _sb_cmdTraumaKit(_s, _p, _pl, "use");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTraumaKit === "function") _sb_cmdTraumaKit(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("repair_credit")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRepairCredit === "function") _sb_cmdRepairCredit(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRepairCredit === "function") _sb_cmdRepairCredit(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRepairCredit === "function") _sb_cmdRepairCredit(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRepairCredit === "function") _sb_cmdRepairCredit(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("nova_barrage")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNovaBarrage === "function") _sb_cmdNovaBarrage(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNovaBarrage === "function") _sb_cmdNovaBarrage(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNovaBarrage === "function") _sb_cmdNovaBarrage(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdNovaBarrage === "function") _sb_cmdNovaBarrage(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("aegis_charge")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegisCharge === "function") _sb_cmdAegisCharge(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegisCharge === "function") _sb_cmdAegisCharge(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("charge").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegisCharge === "function") _sb_cmdAegisCharge(_s, _p, _pl, "charge");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegisCharge === "function") _sb_cmdAegisCharge(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("cmd_crate")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCmdCrate === "function") _sb_cmdCmdCrate(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCmdCrate === "function") _sb_cmdCmdCrate(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCmdCrate === "function") _sb_cmdCmdCrate(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCmdCrate === "function") _sb_cmdCmdCrate(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("brief")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBrief === "function") _sb_cmdBrief(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("turret_prio")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPrio === "function") _sb_cmdTurretPrio(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPrio === "function") _sb_cmdTurretPrio(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("boss").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPrio === "function") _sb_cmdTurretPrio(_s, _p, _pl, "boss");
            })))
            .then(_sb_Cmd.literal("air").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPrio === "function") _sb_cmdTurretPrio(_s, _p, _pl, "air");
            })))
            .then(_sb_Cmd.literal("closest").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPrio === "function") _sb_cmdTurretPrio(_s, _p, _pl, "closest");
            })))
            .then(_sb_Cmd.literal("swarm").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPrio === "function") _sb_cmdTurretPrio(_s, _p, _pl, "swarm");
            })))
        )
        .then(
          _sb_Cmd.literal("turret_autoammo")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretAutoAmmo === "function") _sb_cmdTurretAutoAmmo(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretAutoAmmo === "function") _sb_cmdTurretAutoAmmo(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("on").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretAutoAmmo === "function") _sb_cmdTurretAutoAmmo(_s, _p, _pl, "on");
            })))
            .then(_sb_Cmd.literal("off").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretAutoAmmo === "function") _sb_cmdTurretAutoAmmo(_s, _p, _pl, "off");
            })))
            .then(_sb_Cmd.literal("refill").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretAutoAmmo === "function") _sb_cmdTurretAutoAmmo(_s, _p, _pl, "refill");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretAutoAmmo === "function") _sb_cmdTurretAutoAmmo(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("shield_warn")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldWarn === "function") _sb_cmdShieldWarn(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldWarn === "function") _sb_cmdShieldWarn(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("arm").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldWarn === "function") _sb_cmdShieldWarn(_s, _p, _pl, "arm");
            })))
            .then(_sb_Cmd.literal("test").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldWarn === "function") _sb_cmdShieldWarn(_s, _p, _pl, "test");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldWarn === "function") _sb_cmdShieldWarn(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("defense_diag")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseDiag === "function") _sb_cmdDefenseDiag(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("turret_cooling")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretCooling === "function") _sb_cmdTurretCooling(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretCooling === "function") _sb_cmdTurretCooling(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("flush").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretCooling === "function") _sb_cmdTurretCooling(_s, _p, _pl, "flush");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretCooling === "function") _sb_cmdTurretCooling(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("shield_cap")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldCap === "function") _sb_cmdShieldCap(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldCap === "function") _sb_cmdShieldCap(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("boost").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldCap === "function") _sb_cmdShieldCap(_s, _p, _pl, "boost");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldCap === "function") _sb_cmdShieldCap(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("perimeter_lock")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPerimeterLock === "function") _sb_cmdPerimeterLock(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPerimeterLock === "function") _sb_cmdPerimeterLock(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("seal").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPerimeterLock === "function") _sb_cmdPerimeterLock(_s, _p, _pl, "seal");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPerimeterLock === "function") _sb_cmdPerimeterLock(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("flak_screen")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFlakScreen === "function") _sb_cmdFlakScreen(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFlakScreen === "function") _sb_cmdFlakScreen(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFlakScreen === "function") _sb_cmdFlakScreen(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFlakScreen === "function") _sb_cmdFlakScreen(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("turret_matrix")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretMatrix === "function") _sb_cmdTurretMatrix(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretMatrix === "function") _sb_cmdTurretMatrix(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("sync").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretMatrix === "function") _sb_cmdTurretMatrix(_s, _p, _pl, "sync");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretMatrix === "function") _sb_cmdTurretMatrix(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("shield_regen")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldRegen === "function") _sb_cmdShieldRegen(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldRegen === "function") _sb_cmdShieldRegen(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("on").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldRegen === "function") _sb_cmdShieldRegen(_s, _p, _pl, "on");
            })))
            .then(_sb_Cmd.literal("off").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldRegen === "function") _sb_cmdShieldRegen(_s, _p, _pl, "off");
            })))
            .then(_sb_Cmd.literal("pulse").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldRegen === "function") _sb_cmdShieldRegen(_s, _p, _pl, "pulse");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShieldRegen === "function") _sb_cmdShieldRegen(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("citadel_jammer")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelJammer === "function") _sb_cmdCitadelJammer(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelJammer === "function") _sb_cmdCitadelJammer(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("pulse").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelJammer === "function") _sb_cmdCitadelJammer(_s, _w, _p, _pl, "pulse");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelJammer === "function") _sb_cmdCitadelJammer(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("aegis_overcharge")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegisOvercharge === "function") _sb_cmdAegisOvercharge(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegisOvercharge === "function") _sb_cmdAegisOvercharge(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("burst").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegisOvercharge === "function") _sb_cmdAegisOvercharge(_s, _p, _pl, "burst");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAegisOvercharge === "function") _sb_cmdAegisOvercharge(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("defense_stipend")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseStipend === "function") _sb_cmdDefenseStipend(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseStipend === "function") _sb_cmdDefenseStipend(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseStipend === "function") _sb_cmdDefenseStipend(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseStipend === "function") _sb_cmdDefenseStipend(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("apex_counter")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdApexCounter === "function") _sb_cmdApexCounter(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdApexCounter === "function") _sb_cmdApexCounter(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("deploy").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdApexCounter === "function") _sb_cmdApexCounter(_s, _p, _pl, "deploy");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdApexCounter === "function") _sb_cmdApexCounter(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("orbital_lance")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOrbitalLance === "function") _sb_cmdOrbitalLance(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOrbitalLance === "function") _sb_cmdOrbitalLance(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOrbitalLance === "function") _sb_cmdOrbitalLance(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOrbitalLance === "function") _sb_cmdOrbitalLance(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("citadel_recon")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelRecon === "function") _sb_cmdCitadelRecon(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("boss_bounty")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBossBounty === "function") _sb_cmdBossBounty(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBossBounty === "function") _sb_cmdBossBounty(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBossBounty === "function") _sb_cmdBossBounty(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBossBounty === "function") _sb_cmdBossBounty(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("siege_mortar")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiegeMortar === "function") _sb_cmdSiegeMortar(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiegeMortar === "function") _sb_cmdSiegeMortar(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiegeMortar === "function") _sb_cmdSiegeMortar(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiegeMortar === "function") _sb_cmdSiegeMortar(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("vanguard_rally")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVanguardRally === "function") _sb_cmdVanguardRally(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVanguardRally === "function") _sb_cmdVanguardRally(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("call").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVanguardRally === "function") _sb_cmdVanguardRally(_s, _p, _pl, "call");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVanguardRally === "function") _sb_cmdVanguardRally(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("war_chest_grant")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarChestGrant === "function") _sb_cmdWarChestGrant(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarChestGrant === "function") _sb_cmdWarChestGrant(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarChestGrant === "function") _sb_cmdWarChestGrant(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarChestGrant === "function") _sb_cmdWarChestGrant(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("blackhole_pulse")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlackholePulse === "function") _sb_cmdBlackholePulse(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlackholePulse === "function") _sb_cmdBlackholePulse(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlackholePulse === "function") _sb_cmdBlackholePulse(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlackholePulse === "function") _sb_cmdBlackholePulse(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("bastion_fortitude")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBastionFortitude === "function") _sb_cmdBastionFortitude(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBastionFortitude === "function") _sb_cmdBastionFortitude(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("activate").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBastionFortitude === "function") _sb_cmdBastionFortitude(_s, _p, _pl, "activate");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBastionFortitude === "function") _sb_cmdBastionFortitude(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("endgame_kit")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEndgameKit === "function") _sb_cmdEndgameKit(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEndgameKit === "function") _sb_cmdEndgameKit(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEndgameKit === "function") _sb_cmdEndgameKit(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdEndgameKit === "function") _sb_cmdEndgameKit(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("doomsday_salvo")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDoomsdaySalvo === "function") _sb_cmdDoomsdaySalvo(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDoomsdaySalvo === "function") _sb_cmdDoomsdaySalvo(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("fire").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDoomsdaySalvo === "function") _sb_cmdDoomsdaySalvo(_s, _w, _p, _pl, "fire");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDoomsdaySalvo === "function") _sb_cmdDoomsdaySalvo(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("zenith_aegis")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdZenithAegis === "function") _sb_cmdZenithAegis(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdZenithAegis === "function") _sb_cmdZenithAegis(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("engage").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdZenithAegis === "function") _sb_cmdZenithAegis(_s, _p, _pl, "engage");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdZenithAegis === "function") _sb_cmdZenithAegis(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("victory_stipend")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVictoryStipend === "function") _sb_cmdVictoryStipend(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVictoryStipend === "function") _sb_cmdVictoryStipend(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVictoryStipend === "function") _sb_cmdVictoryStipend(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVictoryStipend === "function") _sb_cmdVictoryStipend(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("console")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConsole === "function") _sb_cmdConsole(_s, _p, _pl, "overview");
            }))
            .then(_sb_Cmd.literal("overview").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConsole === "function") _sb_cmdConsole(_s, _p, _pl, "overview");
            })))
            .then(_sb_Cmd.literal("defense").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConsole === "function") _sb_cmdConsole(_s, _p, _pl, "defense");
            })))
            .then(_sb_Cmd.literal("strike").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConsole === "function") _sb_cmdConsole(_s, _p, _pl, "strike");
            })))
            .then(_sb_Cmd.literal("daily").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdConsole === "function") _sb_cmdConsole(_s, _p, _pl, "daily");
            })))
        )
        .then(
          _sb_Cmd.literal("daily_claim")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDailyClaim === "function") _sb_cmdDailyClaim(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDailyClaim === "function") _sb_cmdDailyClaim(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("claim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDailyClaim === "function") _sb_cmdDailyClaim(_s, _w, _p, _pl, "claim");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDailyClaim === "function") _sb_cmdDailyClaim(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("defense_hub")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseHub === "function") _sb_cmdDefenseHub(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseHub === "function") _sb_cmdDefenseHub(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseHub === "function") _sb_cmdDefenseHub(_s, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("fortify").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseHub === "function") _sb_cmdDefenseHub(_s, _p, _pl, "fortify");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseHub === "function") _sb_cmdDefenseHub(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("turret_preset")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPreset === "function") _sb_cmdTurretPreset(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPreset === "function") _sb_cmdTurretPreset(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("anti_boss").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPreset === "function") _sb_cmdTurretPreset(_s, _p, _pl, "anti_boss");
            })))
            .then(_sb_Cmd.literal("anti_air").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPreset === "function") _sb_cmdTurretPreset(_s, _p, _pl, "anti_air");
            })))
            .then(_sb_Cmd.literal("swarm_clear").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTurretPreset === "function") _sb_cmdTurretPreset(_s, _p, _pl, "swarm_clear");
            })))
        )
        .then(
          _sb_Cmd.literal("defense_alerts")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDefenseAlerts === "function") _sb_cmdDefenseAlerts(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("strike_hub")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStrikeHub === "function") _sb_cmdStrikeHub(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStrikeHub === "function") _sb_cmdStrikeHub(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStrikeHub === "function") _sb_cmdStrikeHub(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("auto").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStrikeHub === "function") _sb_cmdStrikeHub(_s, _w, _p, _pl, "auto");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStrikeHub === "function") _sb_cmdStrikeHub(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("squad_buff")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadBuff === "function") _sb_cmdSquadBuff(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadBuff === "function") _sb_cmdSquadBuff(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("boost").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadBuff === "function") _sb_cmdSquadBuff(_s, _p, _pl, "boost");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadBuff === "function") _sb_cmdSquadBuff(_s, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("strike_cd")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdStrikeCd === "function") _sb_cmdStrikeCd(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("master")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMaster === "function") _sb_cmdMaster(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMaster === "function") _sb_cmdMaster(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMaster === "function") _sb_cmdMaster(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("sync").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMaster === "function") _sb_cmdMaster(_s, _w, _p, _pl, "sync");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMaster === "function") _sb_cmdMaster(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("auto_defense")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoDefense === "function") _sb_cmdAutoDefense(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoDefense === "function") _sb_cmdAutoDefense(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("on").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoDefense === "function") _sb_cmdAutoDefense(_s, _w, _p, _pl, "on");
            })))
            .then(_sb_Cmd.literal("off").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoDefense === "function") _sb_cmdAutoDefense(_s, _w, _p, _pl, "off");
            })))
            .then(_sb_Cmd.literal("test").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoDefense === "function") _sb_cmdAutoDefense(_s, _w, _p, _pl, "test");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoDefense === "function") _sb_cmdAutoDefense(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("quick_menu")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuickMenu === "function") _sb_cmdQuickMenu(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("unified_report")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUnifiedReport === "function") _sb_cmdUnifiedReport(_s, _w, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("block_ux")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlockUx === "function") _sb_cmdBlockUx(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlockUx === "function") _sb_cmdBlockUx(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlockUx === "function") _sb_cmdBlockUx(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("scan").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlockUx === "function") _sb_cmdBlockUx(_s, _w, _p, _pl, "scan");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBlockUx === "function") _sb_cmdBlockUx(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("ui_mode")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUiScale === "function") _sb_cmdUiScale(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUiScale === "function") _sb_cmdUiScale(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("compact").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUiScale === "function") _sb_cmdUiScale(_s, _p, _pl, "compact");
            })))
            .then(_sb_Cmd.literal("detailed").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUiScale === "function") _sb_cmdUiScale(_s, _p, _pl, "detailed");
            })))
            .then(_sb_Cmd.literal("minimal").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUiScale === "function") _sb_cmdUiScale(_s, _p, _pl, "minimal");
            })))
        )
        .then(
          _sb_Cmd.literal("quest_guide")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestGuide === "function") _sb_cmdQuestGuide(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestGuide === "function") _sb_cmdQuestGuide(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("next").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestGuide === "function") _sb_cmdQuestGuide(_s, _w, _p, _pl, "next");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestGuide === "function") _sb_cmdQuestGuide(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestGuide === "function") _sb_cmdQuestGuide(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("quest_sync")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestSync === "function") _sb_cmdQuestSync(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestSync === "function") _sb_cmdQuestSync(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("sync").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestSync === "function") _sb_cmdQuestSync(_s, _w, _p, _pl, "sync");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestSync === "function") _sb_cmdQuestSync(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("quest_tips")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestTips === "function") _sb_cmdQuestTips(_s, _p, _pl, "core");
            }))
            .then(_sb_Cmd.literal("core").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestTips === "function") _sb_cmdQuestTips(_s, _p, _pl, "core");
            })))
            .then(_sb_Cmd.literal("defense").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestTips === "function") _sb_cmdQuestTips(_s, _p, _pl, "defense");
            })))
            .then(_sb_Cmd.literal("economy").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestTips === "function") _sb_cmdQuestTips(_s, _p, _pl, "economy");
            })))
            .then(_sb_Cmd.literal("citadel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdQuestTips === "function") _sb_cmdQuestTips(_s, _p, _pl, "citadel");
            })))
        )
        .then(
          _sb_Cmd.literal("hud_card")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHudCard === "function") _sb_cmdHudCard(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHudCard === "function") _sb_cmdHudCard(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHudCard === "function") _sb_cmdHudCard(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("compact").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHudCard === "function") _sb_cmdHudCard(_s, _w, _p, _pl, "compact");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdHudCard === "function") _sb_cmdHudCard(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("alert_filter")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAlertFilter === "function") _sb_cmdAlertFilter(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAlertFilter === "function") _sb_cmdAlertFilter(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("all").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAlertFilter === "function") _sb_cmdAlertFilter(_s, _p, _pl, "all");
            })))
            .then(_sb_Cmd.literal("warn_only").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAlertFilter === "function") _sb_cmdAlertFilter(_s, _p, _pl, "warn_only");
            })))
            .then(_sb_Cmd.literal("crit_only").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAlertFilter === "function") _sb_cmdAlertFilter(_s, _p, _pl, "crit_only");
            })))
        )
        .then(
          _sb_Cmd.literal("shortcuts")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdShortcutBar === "function") _sb_cmdShortcutBar(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("ux_hub")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUxHub === "function") _sb_cmdUxHub(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUxHub === "function") _sb_cmdUxHub(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUxHub === "function") _sb_cmdUxHub(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("apply").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUxHub === "function") _sb_cmdUxHub(_s, _w, _p, _pl, "apply");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdUxHub === "function") _sb_cmdUxHub(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("ae2_ops")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Status === "function") _sb_cmdAe2Status(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Status === "function") _sb_cmdAe2Status(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Status === "function") _sb_cmdAe2Status(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("audit").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Status === "function") _sb_cmdAe2Status(_s, _w, _p, _pl, "audit");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Status === "function") _sb_cmdAe2Status(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("auto_stock")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoStock === "function") _sb_cmdAutoStock(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoStock === "function") _sb_cmdAutoStock(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("balanced").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoStock === "function") _sb_cmdAutoStock(_s, _p, _pl, "balanced");
            })))
            .then(_sb_Cmd.literal("ammo_first").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoStock === "function") _sb_cmdAutoStock(_s, _p, _pl, "ammo_first");
            })))
            .then(_sb_Cmd.literal("build_first").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAutoStock === "function") _sb_cmdAutoStock(_s, _p, _pl, "build_first");
            })))
        )
        .then(
          _sb_Cmd.literal("miner_hub")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinerHub === "function") _sb_cmdMinerHub(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinerHub === "function") _sb_cmdMinerHub(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinerHub === "function") _sb_cmdMinerHub(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("boost").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinerHub === "function") _sb_cmdMinerHub(_s, _w, _p, _pl, "boost");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMinerHub === "function") _sb_cmdMinerHub(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("power_balance")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBalance === "function") _sb_cmdPowerBalance(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBalance === "function") _sb_cmdPowerBalance(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("defense").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBalance === "function") _sb_cmdPowerBalance(_s, _p, _pl, "defense");
            })))
            .then(_sb_Cmd.literal("industry").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBalance === "function") _sb_cmdPowerBalance(_s, _p, _pl, "industry");
            })))
            .then(_sb_Cmd.literal("balanced").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdPowerBalance === "function") _sb_cmdPowerBalance(_s, _p, _pl, "balanced");
            })))
        )
        .then(
          _sb_Cmd.literal("build_planner")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBuildPlanner === "function") _sb_cmdBuildPlanner(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBuildPlanner === "function") _sb_cmdBuildPlanner(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBuildPlanner === "function") _sb_cmdBuildPlanner(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("check").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBuildPlanner === "function") _sb_cmdBuildPlanner(_s, _w, _p, _pl, "check");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBuildPlanner === "function") _sb_cmdBuildPlanner(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("site_repair")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiteRepair === "function") _sb_cmdSiteRepair(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiteRepair === "function") _sb_cmdSiteRepair(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("patch").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiteRepair === "function") _sb_cmdSiteRepair(_s, _w, _p, _pl, "patch");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSiteRepair === "function") _sb_cmdSiteRepair(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("factory_master")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFactoryMaster === "function") _sb_cmdFactoryMaster(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFactoryMaster === "function") _sb_cmdFactoryMaster(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFactoryMaster === "function") _sb_cmdFactoryMaster(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("sync").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFactoryMaster === "function") _sb_cmdFactoryMaster(_s, _w, _p, _pl, "sync");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdFactoryMaster === "function") _sb_cmdFactoryMaster(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("exp_hub")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdExpeditionHub === "function") _sb_cmdExpeditionHub(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdExpeditionHub === "function") _sb_cmdExpeditionHub(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdExpeditionHub === "function") _sb_cmdExpeditionHub(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("rally").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdExpeditionHub === "function") _sb_cmdExpeditionHub(_s, _w, _p, _pl, "rally");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdExpeditionHub === "function") _sb_cmdExpeditionHub(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("squad_role")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadRole === "function") _sb_cmdSquadRole(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadRole === "function") _sb_cmdSquadRole(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("vanguard").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadRole === "function") _sb_cmdSquadRole(_s, _p, _pl, "vanguard");
            })))
            .then(_sb_Cmd.literal("medic").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadRole === "function") _sb_cmdSquadRole(_s, _p, _pl, "medic");
            })))
            .then(_sb_Cmd.literal("engineer").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadRole === "function") _sb_cmdSquadRole(_s, _p, _pl, "engineer");
            })))
            .then(_sb_Cmd.literal("driver").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSquadRole === "function") _sb_cmdSquadRole(_s, _p, _pl, "driver");
            })))
        )
        .then(
          _sb_Cmd.literal("outpost_supply")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostSupply === "function") _sb_cmdOutpostSupply(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostSupply === "function") _sb_cmdOutpostSupply(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostSupply === "function") _sb_cmdOutpostSupply(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("drop").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostSupply === "function") _sb_cmdOutpostSupply(_s, _w, _p, _pl, "drop");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostSupply === "function") _sb_cmdOutpostSupply(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("supply_route")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSupplyRoute === "function") _sb_cmdSupplyRoute(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSupplyRoute === "function") _sb_cmdSupplyRoute(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("north").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSupplyRoute === "function") _sb_cmdSupplyRoute(_s, _p, _pl, "north");
            })))
            .then(_sb_Cmd.literal("south").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSupplyRoute === "function") _sb_cmdSupplyRoute(_s, _p, _pl, "south");
            })))
            .then(_sb_Cmd.literal("east").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSupplyRoute === "function") _sb_cmdSupplyRoute(_s, _p, _pl, "east");
            })))
            .then(_sb_Cmd.literal("west").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdSupplyRoute === "function") _sb_cmdSupplyRoute(_s, _p, _pl, "west");
            })))
        )
        .then(
          _sb_Cmd.literal("outpost_board")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdOutpostBoard === "function") _sb_cmdOutpostBoard(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("veh_hub")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehHub === "function") _sb_cmdVehHub(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehHub === "function") _sb_cmdVehHub(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehHub === "function") _sb_cmdVehHub(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("tune").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehHub === "function") _sb_cmdVehHub(_s, _w, _p, _pl, "tune");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehHub === "function") _sb_cmdVehHub(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("veh_doctrine")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehDoctrine === "function") _sb_cmdVehDoctrine(_s, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehDoctrine === "function") _sb_cmdVehDoctrine(_s, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("assault").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehDoctrine === "function") _sb_cmdVehDoctrine(_s, _p, _pl, "assault");
            })))
            .then(_sb_Cmd.literal("escort").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehDoctrine === "function") _sb_cmdVehDoctrine(_s, _p, _pl, "escort");
            })))
            .then(_sb_Cmd.literal("recon").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdVehDoctrine === "function") _sb_cmdVehDoctrine(_s, _p, _pl, "recon");
            })))
        )
        .then(
          _sb_Cmd.literal("warfront_master")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarfrontMaster === "function") _sb_cmdWarfrontMaster(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarfrontMaster === "function") _sb_cmdWarfrontMaster(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarfrontMaster === "function") _sb_cmdWarfrontMaster(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("deploy").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarfrontMaster === "function") _sb_cmdWarfrontMaster(_s, _w, _p, _pl, "deploy");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWarfrontMaster === "function") _sb_cmdWarfrontMaster(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("lane_balance")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdLaneBalance === "function") _sb_cmdLaneBalance(_s, _w, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("citadel_dispatch")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelDispatch === "function") _sb_cmdCitadelDispatch(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelDispatch === "function") _sb_cmdCitadelDispatch(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("trigger").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelDispatch === "function") _sb_cmdCitadelDispatch(_s, _w, _p, _pl, "trigger");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCitadelDispatch === "function") _sb_cmdCitadelDispatch(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("core_kit")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCoreRepairKit === "function") _sb_cmdCoreRepairKit(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCoreRepairKit === "function") _sb_cmdCoreRepairKit(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCoreRepairKit === "function") _sb_cmdCoreRepairKit(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("buy").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCoreRepairKit === "function") _sb_cmdCoreRepairKit(_s, _w, _p, _pl, "buy");
            })))
            .then(_sb_Cmd.literal("use").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCoreRepairKit === "function") _sb_cmdCoreRepairKit(_s, _w, _p, _pl, "use");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCoreRepairKit === "function") _sb_cmdCoreRepairKit(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("core_regen")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdCoreRegen === "function") _sb_cmdCoreRegen(_s, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("balance_hub")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBalanceHub === "function") _sb_cmdBalanceHub(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBalanceHub === "function") _sb_cmdBalanceHub(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("panel").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBalanceHub === "function") _sb_cmdBalanceHub(_s, _w, _p, _pl, "panel");
            })))
            .then(_sb_Cmd.literal("audit").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBalanceHub === "function") _sb_cmdBalanceHub(_s, _w, _p, _pl, "audit");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdBalanceHub === "function") _sb_cmdBalanceHub(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("ae2_power")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Power === "function") _sb_cmdAe2Power(_s, _w, _p, _pl, "status");
            }))
            .then(_sb_Cmd.literal("status").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Power === "function") _sb_cmdAe2Power(_s, _w, _p, _pl, "status");
            })))
            .then(_sb_Cmd.literal("sync").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Power === "function") _sb_cmdAe2Power(_s, _w, _p, _pl, "sync");
            })))
            .then(_sb_Cmd.literal("force").requires(_sb_src => _sb_src.hasPermission(2)).executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAe2Power === "function") _sb_cmdAe2Power(_s, _w, _p, _pl, "force");
            })))
        )
        .then(
          _sb_Cmd.literal("hammer")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (_pl) {
                _pl.tell("§6§l========== 《修復鐵槌工程中樞》 ==========");
                _pl.tell("§f  • 按 §e右鍵§f 或 §eR§f：開啟 8 向工程輪盤（3D 城牆路防・升級主基地・據點商店・道路・機槍）；建牆預覽按 §e右鍵§f 建造／§dTab§f 換牆");
                _pl.tell("§f  • 按 §eShift+右鍵§f 城牆／載具／毀損機槍／受損自建方塊：即時戰地搶修｜§e左鍵§f 速拆沙包／鐵絲網");
                _pl.tell("§f  • 指令：§b/bastion upgrade §7| §b/bastion outpost shop §7| §b/bastion road §7| §b/bastion mg");
              }
            }))
        )
        .then(
          _sb_Cmd.literal("upgrade")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (_pl && typeof _sb_m5_openNativeTerminal === "function") {
                let _cxU = _p.getInt("sb_core_x"), _czU = _p.getInt("sb_core_z");
                let _wlvU = Math.max(0, _p.getInt("sb_wall_lv"));
                let _wallRU = (_wlvU >= 1) ? _sb_getWallRadius(_wlvU) : 26;
                let _outBase = (Math.abs(Number(_pl.x) - _cxU) > (_wallRU + 12)) || (Math.abs(Number(_pl.z) - _czU) > (_wallRU + 12));
                let _opNearU = (_outBase && typeof _sb_findNearestFriendlyOutpost === "function") ? _sb_findNearestFriendlyOutpost(_p, _pl, 40) : null;
                if (_opNearU && _opNearU.owner === "friendly" && _p.getBoolean("sb_wf_built_" + _opNearU.idx)) {
                  _sb_m5_openNativeTerminal(_s, _pl, "outpost", null, _opNearU.idx, {});
                } else {
                  _sb_m5_openNativeTerminal(_s, _pl, "command_hub", null, -1, {});
                }
              } else if (_pl) {
                _pl.tell("§e[基地升級] §f核心 Lv" + _p.getInt("sb_core_lv") + "｜圍牆 Lv" + _p.getInt("sb_wall_lv"));
              }
            }))
        )
        .then(
          _sb_Cmd.literal("mg")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMgEmplacement === "function") _sb_cmdMgEmplacement(_s, _w, _p, _pl, "auto");
            }))
            .then(_sb_Cmd.literal("deploy").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMgEmplacement === "function") _sb_cmdMgEmplacement(_s, _w, _p, _pl, "deploy");
            })))
            .then(_sb_Cmd.literal("resupply").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMgEmplacement === "function") _sb_cmdMgEmplacement(_s, _w, _p, _pl, "resupply");
            })))
            .then(_sb_Cmd.literal("reclaim").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMgEmplacement === "function") _sb_cmdMgEmplacement(_s, _w, _p, _pl, "reclaim");
            })))
            .then(_sb_Cmd.literal("repair").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMgEmplacement === "function") _sb_cmdMgEmplacement(_s, _w, _p, _pl, "repair");
            })))
            .then(_sb_Cmd.literal("list").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdMgEmplacement === "function") _sb_cmdMgEmplacement(_s, _w, _p, _pl, "list");
            })))
        )
        .then(
          _sb_Cmd.literal("road")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdWidenWarfrontRoad === "function") _sb_cmdWidenWarfrontRoad(_s, _w, _p, _pl, "");
              else if (typeof _sb_cmdRoadStatus === "function") _sb_cmdRoadStatus(_s, _p, _pl);
            }))
            .then(_sb_Cmd.literal("fix").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRoadClearanceFix === "function") _sb_cmdRoadClearanceFix(_s, _w, _p, _pl);
            })))
            .then(_sb_Cmd.literal("repair").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRoadClearanceFix === "function") _sb_cmdRoadClearanceFix(_s, _w, _p, _pl);
            })))
            .then(
              _sb_Cmd.literal("build")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_buildPlayerRoadStrip === "function") _sb_buildPlayerRoadStrip(_s, _w, _p, _pl, 48, 2);
                }))
                .then(
                  _sb_Cmd.argument("length", _sb_IntArg.integer(8, 256))
                    .executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _len = Number(_sb_IntArg.getInteger(_sb_ctx, "length"));
                      let _pl = null;
                      try { _pl = _sb_ctx.source.player; } catch (_eRplB) {}
                      if (typeof _sb_buildPlayerRoadStrip === "function") _sb_buildPlayerRoadStrip(_s, _s.overworld(), _p, _pl, _len, 2);
                      return 1;
                    })
                )
            )
            .then(
              _sb_Cmd.literal("widen")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdWidenWarfrontRoad === "function") _sb_cmdWidenWarfrontRoad(_s, _w, _p, _pl, "nearest");
                }))
                .then(
                  _sb_Cmd.argument("edge", _sb_StrArg.word())
                    .executes(_sb_ctx => {
                      let _s = _sb_ctx.source.server;
                      let _p = _s.persistentData;
                      _sb_ensureDefaults(_p);
                      let _edge = String(_sb_StrArg.getString(_sb_ctx, "edge"));
                      let _pl = null;
                      try { _pl = _sb_ctx.source.player; } catch (_eRpl) {}
                      if (typeof _sb_cmdWidenWarfrontRoad === "function") _sb_cmdWidenWarfrontRoad(_s, _s.overworld(), _p, _pl, _edge);
                      return 1;
                    })
                )
            )
        )
        .then(
          _sb_Cmd.literal("road_status")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRoadStatus === "function") _sb_cmdRoadStatus(_s, _p, _pl);
            }))
            .then(_sb_Cmd.literal("fix").executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdRoadClearanceFix === "function") _sb_cmdRoadClearanceFix(_s, _w, _p, _pl);
            })))
        )
        .then(
          _sb_Cmd.literal("tp_panel")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTpPanel === "function") _sb_cmdTpPanel(_s, _w, _p, _pl);
            }))
        )
        .then(
          _sb_Cmd.literal("drone_regroup")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdDroneRegroup === "function") _sb_cmdDroneRegroup(_s, _w, _p, _pl, "status");
            }))
            .then(
              _sb_Cmd.literal("status")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdDroneRegroup === "function") _sb_cmdDroneRegroup(_s, _w, _p, _pl, "status");
                }))
            )
            .then(
              _sb_Cmd.literal("regroup")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdDroneRegroup === "function") _sb_cmdDroneRegroup(_s, _w, _p, _pl, "regroup");
                }))
            )
            .then(
              _sb_Cmd.literal("force")
                .requires(_s => _s.hasPermission(2))
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdDroneRegroup === "function") _sb_cmdDroneRegroup(_s, _w, _p, _pl, "force");
                }))
            )
        )
        .then(
          _sb_Cmd.literal("brief")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdTacticalBrief === "function") _sb_cmdTacticalBrief(_s, _w, _p, _pl, "panel");
            }))
            .then(
              _sb_Cmd.literal("status")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdTacticalBrief === "function") _sb_cmdTacticalBrief(_s, _w, _p, _pl, "status");
                }))
            )
            .then(
              _sb_Cmd.literal("panel")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdTacticalBrief === "function") _sb_cmdTacticalBrief(_s, _w, _p, _pl, "panel");
                }))
            )
            .then(
              _sb_Cmd.literal("auto_on")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdTacticalBrief === "function") _sb_cmdTacticalBrief(_s, _w, _p, _pl, "auto_on");
                }))
            )
            .then(
              _sb_Cmd.literal("auto_off")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdTacticalBrief === "function") _sb_cmdTacticalBrief(_s, _w, _p, _pl, "auto_off");
                }))
            )
        )
        .then(
          _sb_Cmd.literal("airdrop_ping")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              if (typeof _sb_cmdAirdropPing === "function") _sb_cmdAirdropPing(_s, _w, _p, _pl, "ping");
            }))
            .then(
              _sb_Cmd.literal("status")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdAirdropPing === "function") _sb_cmdAirdropPing(_s, _w, _p, _pl, "status");
                }))
            )
            .then(
              _sb_Cmd.literal("ping")
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdAirdropPing === "function") _sb_cmdAirdropPing(_s, _w, _p, _pl, "ping");
                }))
            )
            .then(
              _sb_Cmd.literal("force")
                .requires(_s => _s.hasPermission(2))
                .executes(_sb_exec((_s, _w, _p, _pl) => {
                  if (typeof _sb_cmdAirdropPing === "function") _sb_cmdAirdropPing(_s, _w, _p, _pl, "force");
                }))
            )
        )
        .then(
          _sb_Cmd.literal("bug")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              _sb_replyTarget(_pl, "§e[問題回報] §f用法：§a/bastion bug <問題描述> §7（自動記錄座標、天數與版本並寫入排程信箱，每人冷卻 30 秒）");
            }))
            .then(
              _sb_Cmd.argument("message", _sb_StrArg.greedyString())
                .executes(_sb_ctx => {
                  try {
                    let _s = _sb_ctx.source.server;
                    let _w = _s.overworld();
                    let _p = _s.persistentData;
                    _sb_ensureDefaults(_p);
                    let _pl = null;
                    try { _pl = _sb_ctx.source.player; } catch (_e) {}
                    let _msg = String(_sb_StrArg.getString(_sb_ctx, "message") || "");
                    if (typeof _sb_cmdSubmitFeedback === "function") _sb_cmdSubmitFeedback(_s, _w, _p, _pl, "bug", _msg, false);
                    return 1;
                  } catch (_eBugCmd) {
                    return 0;
                  }
                })
            )
        )
        .then(
          _sb_Cmd.literal("idea")
            .executes(_sb_exec((_s, _w, _p, _pl) => {
              _sb_replyTarget(_pl, "§e[點子建議] §f用法：§a/bastion idea <建議內容> §7（自動寫入排程信箱供批次評估收錄，每人冷卻 30 秒）");
            }))
            .then(
              _sb_Cmd.argument("message", _sb_StrArg.greedyString())
                .executes(_sb_ctx => {
                  try {
                    let _s = _sb_ctx.source.server;
                    let _w = _s.overworld();
                    let _p = _s.persistentData;
                    _sb_ensureDefaults(_p);
                    let _pl = null;
                    try { _pl = _sb_ctx.source.player; } catch (_e) {}
                    let _msg = String(_sb_StrArg.getString(_sb_ctx, "message") || "");
                    if (typeof _sb_cmdSubmitFeedback === "function") _sb_cmdSubmitFeedback(_s, _w, _p, _pl, "idea", _msg, false);
                    return 1;
                  } catch (_eIdeaCmd) {
                    return 0;
                  }
                })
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
    let _sb_isOp = Boolean(_sb_ev.player && _sb_ev.player.hasPermissions(2));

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
      if (!_sb_isOp) _sb_ev.player.tell("§c[權限不足] §f此管理指令僅限 OP 使用。");
      else _sb_handleNukeCmd(_sb_srv, _sb_p, _sb_ev.player);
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
      if (!_sb_isOp) _sb_ev.player.tell("§c[權限不足] §f此管理指令僅限 OP 使用。");
      else _sb_cmdWeather(_sb_srv, _sb_overworld, _sb_p, _sb_ev.player, _sb_msg.replace("!bastion_weather ", ""));
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_update") {
      _sb_cmdUpdate(_sb_srv, _sb_ev.player, "check");
      _sb_handled = true;
    } else if (_sb_msg.startsWith("!bastion_update ")) {
      let _sb_updSub = String(_sb_msg.replace("!bastion_update ", "") || "").trim();
      if ((_sb_updSub === "now" || _sb_updSub === "now_wipe") && !_sb_isOp) {
        _sb_ev.player.tell("§c[權限不足] §f強制更新僅限 OP 使用。");
      } else {
        _sb_cmdUpdate(_sb_srv, _sb_ev.player, _sb_updSub);
      }
      _sb_handled = true;
    } else if (_sb_msg === "!bastion_triwave") {
      if (!_sb_isOp) _sb_ev.player.tell("§c[權限不足] §f此管理指令僅限 OP 使用。");
      else _sb_cmdTriwave(_sb_srv, _sb_overworld, _sb_p, _sb_ev.player);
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

function _sb_resetHqToStarterT0(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _cx = Number(_sb_p.getInt("sb_core_x"));
  let _cy = Number(_sb_p.getInt("sb_core_y"));
  let _cz = Number(_sb_p.getInt("sb_core_z"));
  _sb_p.putInt("sb_core_lv", 1);
  _sb_p.putInt("sb_core_max_hp", 1000);
  _sb_p.putInt("sb_core_hp", 1000);
  _sb_p.putInt("sb_wall_lv", 0);
  _sb_p.putInt("sb_gate_lv", 0);
  _sb_p.putInt("sb_power_lv", 0);
  _sb_p.putInt("sb_power_built_lv", 0);
  _sb_p.putInt("sb_power_x", _cx + 18);
  _sb_p.putInt("sb_power_y", _cy);
  _sb_p.putInt("sb_power_z", _cz - 13);
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_p.putBoolean("sb_b1_built", false);
  _sb_p.putBoolean("sb_ae2_unlocked", false);
  _sb_p.putInt("sb_ae2_lv", 0);
  _sb_p.putBoolean("sb_gunsmith_unlocked", false);
  _sb_p.putInt("sb_gunsmith_lv", 0);
  _sb_p.putBoolean("sb_engineer_unlocked", false);
  _sb_p.putBoolean("sb_medic_unlocked", false);
  _sb_p.putBoolean("sb_tech_trader_unlocked", false);
  _sb_p.putBoolean("sb_heavy_arms_unlocked", false);
  _sb_p.putBoolean("sb_vehicle_unlocked", false);
  _sb_p.putBoolean("sb_mffs_shield_built", false);
  _sb_p.putInt("sb_mffs_lv", 0);
  _sb_p.putBoolean("sb_mffs_field_on", false);
  _sb_p.putBoolean("sb_minefield_built", false);
  _sb_p.putInt("sb_ct_drone_lv", 0);
  _sb_p.putBoolean("sb_ct_weather_shield", false);
  _sb_p.putBoolean("sb_ct_cannon_built", false);
  _sb_p.putBoolean("sb_ct_shipyard_built", false);
  _sb_p.putString("sb_base_layout_json", "{}");
  _sb_p.putInt("sb_base_outer_r", (typeof _sb_getWallRadius === "function") ? _sb_getWallRadius(0) : 24);
  _sb_p.putString("sb_base_gates_json", "[]");
  _sb_p.putString("sb_base_zones_json", "{}");
  _sb_p.putString("sb_base_terraces_json", "[]");
  _sb_p.putString("sb_base_polygon_json", "[]");
  _sb_p.putString("sb_sally_ports_json", "[]");
  _sb_p.putString("sb_patrol_waypoints_json", "{}");
  _sb_p.putString("sb_arch_deco_boxes_json", "{}");
  try {
    let _tT0Start = Date.now();
    _sb_srv.runCommandSilent("kill @e[type=!player,tag=sb_base_guard]");
    _sb_srv.runCommandSilent("kill @e[type=!player,tag=sb_hired_guard]");
    _sb_srv.runCommandSilent("kill @e[type=!player,tag=sb_tri_mob]");
    _sb_srv.runCommandSilent("kill @e[type=!player,tag=sb_lane_friendly]");
    _sb_srv.runCommandSilent("kill @e[type=!player,tag=sb_lane_enemy]");
    let _msKill = Date.now() - _tT0Start;
    let _tCbc = Date.now();
    if (typeof _sb_despawnCbcTurretsBySource === "function") {
      _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, "hq");
    }
    let _msCbc = Date.now() - _tCbc;
    let _tMon = Date.now();
    if (typeof _sb_buildCoreMonument === "function") _sb_buildCoreMonument(_sb_lvl, _cx, _cy, _cz);
    let _msMon = Date.now() - _tMon;
    let _tV2 = Date.now();
    if (typeof _sb_buildBaseCompoundV2 === "function") _sb_buildBaseCompoundV2(_sb_srv, _sb_lvl, _sb_p, 0);
    let _msV2 = Date.now() - _tV2;
    let _tGate = Date.now();
    if (typeof _sb_resetAllGateHp === "function") _sb_resetAllGateHp(_sb_srv, _sb_lvl, _sb_p);
    let _msGate = Date.now() - _tGate;
    let _tPwr = Date.now();
    if (typeof _sb_syncBasePowerCapacity === "function") _sb_syncBasePowerCapacity(_sb_p, Number(_sb_srv.tickCount || 0));
    let _msPwr = Date.now() - _tPwr;
    if (typeof _sb_sweepStrayBuildDrops === "function") {
      _sb_sweepStrayBuildDrops(_sb_lvl, _cx, _cy, _cz, 80, true);
    }
    console.info("[StarfallBastion] hq_t0_ms kill=" + _msKill + " cbc=" + _msCbc + " mon=" + _msMon + " v2=" + _msV2 + " gateHp=" + _msGate + " pwr=" + _msPwr + " total=" + (Date.now() - _tT0Start));
  } catch (_eRstHqT0) {}
  return true;
}

// Immediately bind Priority-1 starfall_sys_*.js hooks/terminals synchronously on load & /reload (zero-tick window)
try {
  if (typeof _sb_bindSandTableKubeHandler === "function") _sb_bindSandTableKubeHandler();
  if (typeof _sb_registerM2Hooks === "function") _sb_registerM2Hooks();
  if (typeof _sb_m5_initHooksAndBindings === "function") _sb_m5_initHooksAndBindings();
  if (typeof _sb_m3BindHooksAndHandlers === "function") _sb_m3BindHooksAndHandlers();
  if (typeof _sb_m3BindPlaytestOverrides === "function") _sb_m3BindPlaytestOverrides();
  if (typeof _sb_registerM4TacticalHooks === "function") _sb_registerM4TacticalHooks();
  if (typeof _sb_bindPhase0HooksIntoExisting === "function") _sb_bindPhase0HooksIntoExisting();
} catch (_eCoreHookSync) {}

