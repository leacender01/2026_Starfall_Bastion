// Starfall Bastion Module: Day-50 Enemy Citadel, Shield Pylons, Defense & Nuke Victory
// Loaded alphabetically after starfall_bastion_core.js.

var _SB_CITADEL_TURRETS = [
  { bit: 0, kind: "ciws", dx: -26, dy: 11, dz: -26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (西北)" },
  { bit: 1, kind: "ciws", dx: 26, dy: 11, dz: -26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (東北)" },
  { bit: 2, kind: "ciws", dx: -26, dy: 11, dz: 26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (西南)" },
  { bit: 3, kind: "ciws", dx: 26, dy: 11, dz: 26, range: 64, minRange: 0, interval: 15, pref: "ballistix:ciwsturret", fb: "superbwarfare:cannon_core", name: "外城角樓 CIWS 機砲塔 (東南)" },
  { bit: 4, kind: "artillery", dx: 18, dy: 3, dz: -18, range: 96, minRange: 16, interval: 140, pref: "ballistix:railgunturret", fb: "superbwarfare:cannon_core", name: "中城重型迫擊砲陣地 (東北)" },
  { bit: 5, kind: "artillery", dx: -18, dy: 3, dz: 18, range: 96, minRange: 16, interval: 140, pref: "ballistix:railgunturret", fb: "superbwarfare:cannon_core", name: "中城重型迫擊砲陣地 (西南)" },
  { bit: 6, kind: "laser_pylon", dx: -11, dy: 10, dz: -11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (西北)" },
  { bit: 7, kind: "laser_pylon", dx: 11, dy: 10, dz: -11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (東北)" },
  { bit: 8, kind: "laser_pylon", dx: -11, dy: 10, dz: 11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (西南)" },
  { bit: 9, kind: "laser_pylon", dx: 11, dy: 10, dz: 11, range: 52, minRange: 0, interval: 25, pref: "ballistix:laserturret", fb: "minecraft:respawn_anchor", name: "內城護盾雷射塔 (東南)" }
];

var _SB_CITADEL_BIOVAT = { bit: 10, dx: -18, dy: 1, dz: -18, name: "西北異變培育槽" };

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
      let _bid10 = String(_sb_lvl.getBlock(_rx + _t.dx, _ry + _t.dy, _rz + _t.dz).id);
      let _bid9 = String(_sb_lvl.getBlock(_rx + _t.dx, _ry + 9, _rz + _t.dz).id);
      if (_sb_isAirId(_bid10) || _sb_isAirId(_bid9)) {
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

function _sb_prepareCitadelColumn(_sb_lvl, _sb_rx, _sb_ry, _sb_rz, _dx, _dz, _n, _mp) {
  let _wx = _sb_rx + _dx;
  let _wz = _sb_rz + _dz;
  let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
  _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_ry, _wz, _r >= 26, 0, _mp);
  _mp.set(_wx, _sb_ry - 1, _wz);
  let _fStC = _sb_lvl.getBlockState(_mp);
  if (_fStC.isAir() || _sb_isReplaceable(String(_n.Reg.BLOCK.getKey(_fStC.getBlock()).toString()))) {
    _sb_lvl.setBlock(_mp, _n.DEEPSLATE_BRICKS, 2);
  }
  _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_ry, _sb_ry + 44, _mp);
}

function _sb_stepBootCitadel(_sb_srv, _sb_lvl, _sb_p, _citState, _budgetMs) {
  if (!_sb_lvl || !_sb_p || !_citState) return true;
  if (_sb_p.getBoolean("sb_citadel_built") && _sb_p.getInt("sb_citadel_version") >= 3) return true;
  let _rx = _sb_p.contains("sb_citadel_x") ? _sb_p.getInt("sb_citadel_x") : 960;
  let _rz = _sb_p.contains("sb_citadel_z") ? _sb_p.getInt("sb_citadel_z") : 960;
  let _budget = Math.max(8, Number(_budgetMs || 18));
  let _t0 = Date.now();
  if (!_citState.stage) {
    _citState.stage = "load";
    _citState.flAdded = false;
    _citState.cMinX = Math.floor((_rx - 40) / 16);
    _citState.cMaxX = Math.floor((_rx + 40) / 16);
    _citState.cMinZ = Math.floor((_rz - 40) / 16);
    _citState.cMaxZ = Math.floor((_rz + 40) / 16);
    _citState.cx = _citState.cMinX;
    _citState.cz = _citState.cMinZ;
  }
  if (_citState.stage === "load") {
    if (!_citState.flAdded && _sb_srv) {
      _sb_srv.runCommandSilent("forceload add " + (_rx - 40) + " " + (_rz - 40) + " " + (_rx + 40) + " " + (_rz + 40));
      _citState.flAdded = true;
      return false;
    }
    let _PosC = _sb_cls("net.minecraft.core.BlockPos");
    while (_citState.cx <= _citState.cMaxX) {
      while (_citState.cz <= _citState.cMaxZ) {
        let _wpx = _citState.cx * 16 + 8;
        let _wpz = _citState.cz * 16 + 8;
        if (!_PosC || !_sb_lvl.isLoaded(new _PosC(_wpx, 64, _wpz))) {
          try { _sb_lvl.getChunk(_citState.cx, _citState.cz); } catch (_eChC) {}
        }
        _citState.cz++;
        if ((Date.now() - _t0) >= _budget) return false;
      }
      _citState.cx++;
      _citState.cz = _citState.cMinZ;
    }
    _citState.ry = (_sb_p.getBoolean("sb_citadel_built") && _sb_p.getInt("sb_citadel_built_x") === _rx && _sb_p.getInt("sb_citadel_built_z") === _rz && _sb_p.contains("sb_citadel_built_y"))
      ? _sb_p.getInt("sb_citadel_built_y")
      : _sb_findSafeBuildY(_sb_lvl, _rx, _rz).y;
    _citState.stage = "cols";
    _citState.dx = -32;
    _citState.dz = -32;
    return false;
  }
  if (_citState.stage === "cols") {
    let _n = _sb_nat();
    let _mp = new _n.MBP();
    let _doneCols = 0;
    while (_citState.dx <= 32) {
      while (_citState.dz <= 32) {
        _sb_prepareCitadelColumn(_sb_lvl, _rx, _citState.ry, _rz, _citState.dx, _citState.dz, _n, _mp);
        _citState.dz++;
        _doneCols++;
        if ((_doneCols & 3) === 0 && (Date.now() - _t0) >= _budget) return false;
      }
      _citState.dx++;
      _citState.dz = -32;
    }
    _citState.stage = "finish";
    return false;
  }
  try {
    _sb_ensureCitadel(_sb_srv, _sb_lvl, _sb_p, { skipColumnPrep: true, builtY: _citState.ry });
  } finally {
    if (_citState.flAdded && _sb_srv) {
      _sb_srv.runCommandSilent("forceload remove " + (_rx - 40) + " " + (_rz - 40) + " " + (_rx + 40) + " " + (_rz + 40));
      _citState.flAdded = false;
    }
  }
  return true;
}

function _sb_ensureCitadel(_sb_srv, _sb_lvl, _sb_p, _opts) {
  if (!_sb_p && _sb_srv) _sb_p = _sb_srv.persistentData;
  let _skipPrep = Boolean(_opts && _opts.skipColumnPrep);
  let _sb_rx = _sb_p.contains("sb_citadel_x") ? _sb_p.getInt("sb_citadel_x") : 960;
  let _sb_rz = _sb_p.contains("sb_citadel_z") ? _sb_p.getInt("sb_citadel_z") : 960;
  if (_sb_srv && !_skipPrep) {
    _sb_srv.runCommandSilent("forceload add " + (_sb_rx - 40) + " " + (_sb_rz - 40) + " " + (_sb_rx + 40) + " " + (_sb_rz + 40));
  }
  // Synchronously force-load all chunks covering the 65x65 Citadel footprint before sampling height & placing templates
  if (_sb_lvl && !_skipPrep) {
    let _cMinX = Math.floor((_sb_rx - 40) / 16), _cMaxX = Math.floor((_sb_rx + 40) / 16);
    let _cMinZ = Math.floor((_sb_rz - 40) / 16), _cMaxZ = Math.floor((_sb_rz + 40) / 16);
    for (let _cx = _cMinX; _cx <= _cMaxX; _cx++) {
      for (let _cz = _cMinZ; _cz <= _cMaxZ; _cz++) {
        try { _sb_lvl.getChunk(_cx, _cz); } catch (_eCh) {}
      }
    }
  }
  let _sb_ry = (_opts && _opts.builtY !== undefined && isFinite(Number(_opts.builtY)))
    ? Math.round(Number(_opts.builtY))
    : ((_sb_p.getBoolean("sb_citadel_built") && _sb_p.getInt("sb_citadel_built_x") === _sb_rx && _sb_p.getInt("sb_citadel_built_z") === _sb_rz && _sb_p.contains("sb_citadel_built_y"))
      ? _sb_p.getInt("sb_citadel_built_y")
      : _sb_findSafeBuildY(_sb_lvl, _sb_rx, _sb_rz).y);

  // Clear old guards and Citadel CBC turrets if rebuilding
  if (typeof _sb_despawnCbcTurretsBySource === "function") {
    try { _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, "citadel"); } catch (_eDcC) {}
  }
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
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

  // 1. Clear surface foliage/debris & extend solid foundations down to Y=0 before stamping 65x65 Citadel complex
  if (!_skipPrep) {
    for (let _dx = -32; _dx <= 32; _dx++) {
      for (let _dz = -32; _dz <= 32; _dz++) {
        _sb_prepareCitadelColumn(_sb_lvl, _sb_rx, _sb_ry, _sb_rz, _dx, _dz, _n, _mp);
      }
    }
  }
  let _placedCitTpl = false;
  if (typeof _sb_placeArchTemplate === "function") {
    _placedCitTpl = Boolean(_sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "citadel/complex", _sb_rx, _sb_ry - 1, _sb_rz, "none", "citadel", false));
  }
  if (!_placedCitTpl && _sb_srv) {
    let _citQuads = [
      ["starfall_architect:citadel/quad_0", -32, 0, -32],
      ["starfall_architect:citadel/quad_1", 1, 0, -32],
      ["starfall_architect:citadel/quad_2", -32, 0, 1],
      ["starfall_architect:citadel/quad_3", 1, 0, 1]
    ];
    try {
      let _smC = _sb_lvl.getStructureManager();
      let _RLC = _sb_cls("net.minecraft.resources.ResourceLocation");
      let _PosC = _sb_cls("net.minecraft.core.BlockPos");
      let _SPSC = _sb_cls("net.minecraft.world.level.levelgen.structure.templatesystem.StructurePlaceSettings");
      for (let _qi = 0; _qi < _citQuads.length; _qi++) {
        let _q = _citQuads[_qi];
        let _optQ = _smC.get(_RLC.tryParse(_q[0]));
        if (_optQ && _optQ.isPresent()) {
          let _qp = new _PosC(_sb_rx + _q[1], _sb_ry - 1 + _q[2], _sb_rz + _q[3]);
          _optQ.get().placeInWorld(_sb_lvl, _qp, _qp, (new _SPSC()).setIgnoreEntities(true), _sb_lvl.getRandom(), 2);
        } else {
          _sb_srv.runCommandSilent("place template " + _q[0] + " " + (_sb_rx + _q[1]) + " " + (_sb_ry - 1 + _q[2]) + " " + (_sb_rz + _q[3]) + " none none 1.0 0");
        }
      }
    } catch (_eCitFb) {}
  }
  if (typeof _sb_registerArchDecoBoxes === "function") {
    let _citMan = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST["citadel/complex"] : null;
    let _citBoxes = (_citMan && Array.isArray(_citMan.deco_boxes)) ? _citMan.deco_boxes : [[-20, 1, -21, -16, 3, -16], [16, 3, 15, 20, 5, 20], [-7, 1, -8, 9, 3, 9]];
    _sb_registerArchDecoBoxes(_sb_p, "citadel", _citBoxes, _sb_rx, _sb_ry - 1, _sb_rz, "none");
  }

  // 2. Re-stamp & register ALL 18 gameplay sockets cleanly onto the Hivemind Citadel architecture
  let _sb_cornerSign = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (let _ci = 0; _ci < _sb_cornerSign.length; _ci++) {
    let _tcx = _sb_rx + _sb_cornerSign[_ci][0] * 26;
    let _tcz = _sb_rz + _sb_cornerSign[_ci][1] * 26;
    _sb_safeSetBlock(_sb_lvl, _tcx, _sb_ry + 10, _tcz, "superbwarfare:tungsten_block", "minecraft:obsidian");
    _sb_safeSetBlock(_sb_lvl, _tcx, _sb_ry + 11, _tcz, "ballistix:ciwsturret", "superbwarfare:cannon_core");
    if (typeof _sb_registerOrSpawnCbcTurret === "function") {
      let _aaFace = (_sb_cornerSign[_ci][1] < 0) ? "north" : "south";
      _sb_registerOrSpawnCbcTurret(_sb_lvl, _sb_p, "citadel_aa_" + _ci, "enemy_aa", _tcx, _sb_ry + 11, _tcz, _aaFace, "citadel");
    }
  }

  // NW (-18, -18) Bio-Vat crystal core & FOB chest
  let _nwx = _sb_rx - 18, _nwz = _sb_rz - 18;
  _sb_lvl.getBlock(_nwx, _sb_ry, _nwz).set("minecraft:crying_obsidian");
  _sb_lvl.getBlock(_nwx, _sb_ry + 1, _nwz).set("minecraft:shroomlight");
  _sb_lvl.getBlock(_nwx, _sb_ry + 2, _nwz).set("minecraft:red_stained_glass");
  _sb_lvl.getBlock(_nwx, _sb_ry + 3, _nwz).set("minecraft:crying_obsidian");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _nwx - 2, _sb_ry, _nwz - 2, "south", "starfall_bastion:chests/poi_t4_citadel_fob");

  // NE (+18, -18) & SW (-18, +18) Railgun + CBC AG batteries & artillery chests
  let _artCoords = [[18, -18], [-18, 18]];
  for (let _ai = 0; _ai < _artCoords.length; _ai++) {
    let _ax0 = _sb_rx + _artCoords[_ai][0];
    let _az0 = _sb_rz + _artCoords[_ai][1];
    _sb_safeSetBlock(_sb_lvl, _ax0, _sb_ry + 2, _az0, "superbwarfare:cemented_carbide_block", "minecraft:obsidian");
    _sb_safeSetBlock(_sb_lvl, _ax0, _sb_ry + 3, _az0, "ballistix:railgunturret", "superbwarfare:cannon_core");
    if (typeof _sb_registerOrSpawnCbcTurret === "function") {
      let _agFace = (_ai === 0) ? "north" : "south";
      _sb_registerOrSpawnCbcTurret(_sb_lvl, _sb_p, "citadel_ag_" + _ai, "enemy_ag", _ax0, _sb_ry + 3, _az0, _agFace, "citadel");
    }
    _sb_placePoiChest(_sb_srv, _sb_lvl, _ax0 + 2, _sb_ry, _az0 + 2, "north", "starfall_bastion:chests/poi_t3_artillery");
  }

  // SE (+18, +18) Fire Control Radar, Air Raid Siren & Vault chest
  let _sex = _sb_rx + 18, _sez = _sb_rz + 18;
  _sb_safeSetBlock(_sb_lvl, _sex, _sb_ry + 12, _sez, "ballistix:firecontrolradar", "celestech:star_radar");
  _sb_safeSetBlock(_sb_lvl, _sex + 1, _sb_ry + 11, _sez, "ballistix:airraidsiren", "minecraft:redstone_lamp");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sex + 2, _sb_ry, _sez + 2, "north", "starfall_bastion:chests/poi_t4_vault");

  // 4 Corner Shield Laser Pylons (+-11, +10, +-11) backed by real MFFS Capacitors (+8) & Projectors (+9)
  let _BrCitMffs = null;
  try { _BrCitMffs = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge"); } catch (_eBrCitM) {}
  for (let _pi = 0; _pi < _sb_cornerSign.length; _pi++) {
    let _px = _sb_rx + _sb_cornerSign[_pi][0] * 11;
    let _pz = _sb_rz + _sb_cornerSign[_pi][1] * 11;
    _sb_safeSetBlock(_sb_lvl, _px, _sb_ry + 8, _pz, "mffs:fortron_capacitor", "minecraft:crying_obsidian");
    _sb_safeSetBlock(_sb_lvl, _px, _sb_ry + 9, _pz, "mffs:projector", "minecraft:crying_obsidian");
    _sb_safeSetBlock(_sb_lvl, _px, _sb_ry + 10, _pz, "ballistix:laserturret", "minecraft:respawn_anchor");
    if (_BrCitMffs) {
      try {
        _BrCitMffs.configureMffsBlock(_sb_lvl, _px, _sb_ry + 8, _pz, 2002, false, 0);
        _BrCitMffs.configureMffsBlock(_sb_lvl, _px, _sb_ry + 9, _pz, 2002, true, 4);
      } catch (_eCfgCitM) {}
    }
  }

  // Central Beacon Core & Flanking Vault Chests
  _sb_safeSetBlock(_sb_lvl, _sb_rx, _sb_ry - 1, _sb_rz, "minecraft:redstone_block", "minecraft:redstone_block");
  _sb_safeSetBlock(_sb_lvl, _sb_rx, _sb_ry, _sb_rz, "minecraft:beacon", "minecraft:beacon");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_rx - 5, _sb_ry, _sb_rz, "east", "starfall_bastion:chests/poi_t4_vault");
  _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_rx + 5, _sb_ry, _sb_rz, "west", "starfall_bastion:chests/poi_t4_vault");

  _sb_p.putInt("sb_citadel_x", _sb_rx);
  _sb_p.putInt("sb_citadel_y", _sb_ry);
  _sb_p.putInt("sb_citadel_z", _sb_rz);
  _sb_p.putInt("sb_citadel_built_x", _sb_rx);
  _sb_p.putInt("sb_citadel_built_y", _sb_ry);
  _sb_p.putInt("sb_citadel_built_z", _sb_rz);
  _sb_p.putBoolean("sb_citadel_built", true);
  _sb_p.putInt("sb_citadel_version", 3);
  _sb_p.putBoolean("sb_citadel_garrison_spawned", false);
  _sb_p.putInt("sb_citadel_turret_dead_mask", 0);
  _sb_p.putInt("sb_citadel_reinforce_waves", 0);
  _sb_p.putInt("sb_citadel_last_reinforce_tick", 0);
  _sb_p.putInt("sb_citadel_last_shield_msg", 0);
  _sb_p.putBoolean("sb_citadel_aa_offline_msg", false);
  _sb_p.putInt("sb_citadel_boss_phase", 1);
  _sb_p.putInt("sb_citadel_last_emp_tick", 0);
  _sb_p.putBoolean("sb_citadel_outer_shield_on", false);
  _sb_p.putBoolean("sb_citadel_inner_shield_on", false);
  _sb_p.putString("sb_citadel_pylon_hp_json", JSON.stringify({ "6": 2, "7": 2, "8": 2, "9": 2 }));
  try {
    let _BrCit = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrCit) _BrCit.setCitadelAnchor(true, _sb_rx, _sb_ry, _sb_rz);
  } catch (_eCitAnch) {}
  try {
    let _MffsH = _sb_cls("com.starfall.bridge.StarfallMffsFilterHelper");
    let _AABBCit = _sb_cls("net.minecraft.world.phys.AABB");
    if (_MffsH && _AABBCit) {
      _MffsH.clearCitadelForceFieldZones();
      _MffsH.registerCitadelForceFieldZone(new _AABBCit(_sb_rx - 35, _sb_ry - 6, _sb_rz - 35, _sb_rx + 35, _sb_ry + 44, _sb_rz + 35));
    }
  } catch (_eMffsZ) {}
  try {
    let _CB = _sb_cls("com.starfall.bridge.StarfallCitadelBridge");
    if (_CB) {
      if (_sb_srv) _CB.configureCitadelBounds(_sb_srv, _sb_rx, _sb_ry, _sb_rz, 32);
      else _CB.configureCitadelBounds(_sb_rx, _sb_ry, _sb_rz, 32);
    }
  } catch (_eCbB) {}
  if (_sb_srv) {
    _sb_srv.runCommandSilent("forceload remove " + (_sb_rx - 40) + " " + (_sb_rz - 40) + " " + (_sb_rx + 40) + " " + (_sb_rz + 40));
    _sb_syncCitadelWaypoint(_sb_srv, _sb_p, null);
  }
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

  if (typeof _sb_despawnCbcTurretsBySource === "function") {
    try { _sb_despawnCbcTurretsBySource(_sb_lvl, _sb_p, "citadel"); } catch (_eDcCv) {}
  }
  try {
    let _MffsClr = _sb_cls("com.starfall.bridge.StarfallMffsFilterHelper");
    if (_MffsClr) _MffsClr.clearCitadelForceFieldZones();
  } catch (_eMffsClr) {}

  _sb_triggerVictory(_sb_srv, _sb_p, _sb_mode);
  _sb_m5_broadcastMvpVictory(_sb_srv, _sb_p, _sb_mode);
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
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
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
      let _Comp = _sb_cls("net.minecraft.network.chat.Component");
      _m.setCustomName(_Comp.literal(_sb_name));
      _m.setCustomNameVisible(true);
    }
    let _Attrs = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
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
      let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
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
  _sb_p.putInt("sb_citadel_boss_phase", 1);
  _sb_p.putInt("sb_citadel_last_emp_tick", 0);
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");
  try {
    let _BrCit2 = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrCit2) _BrCit2.setCitadelAnchor(true, _rx, _ry, _rz);
  } catch (_eCitAnch2) {}
  let _mult = _sb_getCitadelDiffMult(_sb_p);
  let _sc = _sb_getPlayerMobScale(_sb_srv, _sb_p);
  let _cnt = 0;

  let _roster = [
    // 14 Outer Perimeter & Rampart Special Infected (courtyard +-23 clear of r=30 landmines & r=27 wall)
    { t: "undead_revamp2:theheavy", dx: 0, dy: 0, dz: -23, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: 0, dy: 0, dz: 23, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: -23, dy: 0, dz: 0, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:theheavy", dx: 23, dy: 0, dz: 0, hp: 160, arm: 10, atk: 12, name: "§c[主堡重衛] 裝甲狂屍" },
    { t: "undead_revamp2:thespitter", dx: -16, dy: 4, dz: -25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: 16, dy: 4, dz: -25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: -16, dy: 4, dz: 25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thespitter", dx: 16, dy: 4, dz: 25, hp: 90, arm: 4, atk: 8, name: "§2[城牆毒哨] 腐蝕噴吐者" },
    { t: "undead_revamp2:thehunter", dx: -14, dy: 0, dz: -23, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:thehunter", dx: 14, dy: 0, dz: 23, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:thehunter", dx: 23, dy: 0, dz: -14, hp: 110, arm: 4, atk: 11, name: "§e[外廓獵殺] 嗜血獵手" },
    { t: "undead_revamp2:bomber", dx: -10, dy: 0, dz: 23, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
    { t: "undead_revamp2:bomber", dx: 10, dy: 0, dz: -23, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
    { t: "undead_revamp2:bomber", dx: -23, dy: 0, dz: 14, hp: 80, arm: 2, atk: 10, name: "§6[外廓爆破] 自爆屍鬼" },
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
      let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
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

function _sb_isCitadelBossAlive(_sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p) return false;
  if (!_sb_p.getBoolean("sb_citadel_garrison_spawned")) return true;
  try {
    let _rx = _sb_p.getInt("sb_citadel_x");
    let _ry = _sb_p.getInt("sb_citadel_y");
    let _rz = _sb_p.getInt("sb_citadel_z");
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _box = new _AABB(_rx - 128, _ry - 32, _rz - 128, _rx + 128, _ry + 64, _rz + 128);
    let _list = _sb_lvl.getEntitiesWithin(_box);
    for (let _i = 0; _i < _list.size(); _i++) {
      let _e = _list.get(_i);
      if (_e && _e.isAlive() && _e.tags && _e.tags.contains("sb_citadel_boss")) {
        return true;
      }
    }
  } catch (_eCb) {}
  return false;
}

function _sb_countAliveCitadelGuards(_sb_lvl, _sb_rx, _sb_ry, _sb_rz) {
  try {
    return Number(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").countAliveCitadelGuards(_sb_lvl, _sb_rx, _sb_ry, _sb_rz));
  } catch (_eCgHot) {}
  let _cnt = 0;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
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
    let _ArrayList = _sb_cls("java.util.ArrayList");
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
    let _bPhase = Math.max(1, _sb_p.getInt("sb_citadel_boss_phase") || 1);
    let _phaseTag = (_bPhase >= 3) ? "P3 狂暴" : ((_bPhase === 2) ? "P2 EMP" : "P1 護盾");
    let _cbe = _sb_srv.getCustomBossEvents();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _Comp = _sb_cls("net.minecraft.network.chat.Component");
    let _Color = _sb_cls("net.minecraft.world.BossEvent$BossBarColor");
    let _Overlay = _sb_cls("net.minecraft.world.BossEvent$BossBarOverlay");
    let _rl = _RL.parse("starfall:citadel_assault");
    let _title = _Comp.literal("§4§l敵方異變主堡 §f| 統領: §6" + _phaseTag + " §f| 護盾塔: §e" + _pylons + "/4 §f| 砲塔: §c" + _turrets + "/10 §f| 守軍: §d" + _guards);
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

function _sb_spawnCitadelAirdropWave(_sb_srv, _sb_lvl, _sb_rx, _sb_ry, _sb_rz, _sb_phase, _sb_mult) {
  if (!_sb_srv || !_sb_lvl) return 0;
  let _waveTypes = (_sb_phase >= 3)
    ? ["undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:thehunter", "undead_revamp2:thespectre"]
    : ["undead_revamp2:theheavy", "undead_revamp2:thehunter", "undead_revamp2:thespitter"];
  let _HPd = null;
  try { _HPd = _sb_cls("com.starfall.bridge.StarfallServerHotpaths"); } catch (_eHpd) {}
  let _dropped = 0;
  for (let _wi = 0; _wi < _waveTypes.length; _wi++) {
    let _ang = (_wi * Math.PI * 2.0) / _waveTypes.length + (_sb_phase * 0.4);
    let _rad = 9 + (_wi % 3);
    let _dx = Math.round(Math.cos(_ang) * _rad);
    let _dz = Math.round(Math.sin(_ang) * _rad);
    let _dy = (_waveTypes[_wi] === "undead_revamp2:thespectre") ? 4 : 1;
    let _hp = (_waveTypes[_wi] === "undead_revamp2:theheavy") ? 170 : 115;
    let _arm = (_waveTypes[_wi] === "undead_revamp2:theheavy") ? 10 : 5;
    let _name = (_sb_phase >= 3) ? "§4[毀滅空降] 精銳特感" : "§6[主堡空降] 突擊護衛";
    if (_HPd) {
      try {
        _HPd.spawnBeamParticles(_sb_lvl, _sb_rx + _dx + 0.5, _sb_ry + 24.0, _sb_rz + _dz + 0.5, _sb_rx + _dx + 0.5, _sb_ry + _dy, _sb_rz + _dz + 0.5, "minecraft:flame", 10);
        _HPd.spawnParticleCloud(_sb_lvl, "minecraft:explosion", _sb_rx + _dx + 0.5, _sb_ry + _dy + 0.5, _sb_rz + _dz + 0.5, 0.4, 0.4, 0.4, 0.05, 3);
      } catch (_eFx) {}
    }
    if (_sb_spawnCitadelMob(_sb_srv, _sb_lvl, _waveTypes[_wi], _sb_rx + _dx, _sb_ry + _dy, _sb_rz + _dz, _hp, _arm, 12, _name, null, _sb_mult)) {
      _dropped++;
    }
  }
  _sb_playRadioAlert(_sb_srv, "night_surge");
  return _dropped;
}

function _sb_computeSmoothOutpostTier(_dNorm, _dayNum, _difficulty) {
  let _d = Math.max(0.0, Math.min(1.0, Number(_dNorm || 0)));
  let _day = Math.max(1, Number(_dayNum || 1));
  let _diff = String(_difficulty || "standard").toLowerCase();
  let _diffBias = ({ relaxed: -0.06, standard: 0.0, nightmare: 0.08, apocalypse: 0.14 })[_diff] || 0.0;
  let _dayBias = Math.min(0.18, (_day - 1) * 0.004);
  let _score = _d + _diffBias + _dayBias;
  if (_score < 0.24) return 1;
  if (_score < 0.44) return 2;
  if (_score < 0.66) return 3;
  if (_score < 0.84) return 4;
  return 5;
}

function _sb_syncCitadelDualShields(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");
  try {
    let _PosC = _sb_cls("net.minecraft.core.BlockPos");
    if (!_sb_lvl.isLoaded(new _PosC(_rx, _ry, _rz))) return;
  } catch (_eLc) {}

  let _linkOk = (typeof _sb_hasFriendlyCitadelLink === "function") ? _sb_hasFriendlyCitadelLink(_sb_p) : false;
  let _pylonsLeft = _sb_countIntactShieldPylons(_sb_p, _sb_lvl);
  let _wantOuter = !_linkOk;
  let _wantInner = (_pylonsLeft > 0);
  let _wasOuter = Boolean(_sb_p.getBoolean("sb_citadel_outer_shield_on"));
  let _wasInner = Boolean(_sb_p.getBoolean("sb_citadel_inner_shield_on"));
  try {
    let _BrCit = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrCit) _BrCit.setCitadelLinkUnlocked(Boolean(_linkOk));
  } catch (_eBrLink) {}

  let _setFieldRing = function (_rad, _minDy, _maxDy, _enable, _withRoofCap) {
    let _n = _sb_nat();
    let _mp = new _n.MBP();
    for (let _dx = -_rad; _dx <= _rad; _dx++) {
      for (let _dz = -_rad; _dz <= _rad; _dz++) {
        let _cheb = Math.max(Math.abs(_dx), Math.abs(_dz));
        let _isWall = (_cheb === _rad);
        if (!_isWall && !_withRoofCap) continue;
        for (let _dy = _minDy; _dy <= _maxDy; _dy++) {
          if (!_isWall && _dy !== _maxDy) continue;
          let _wx = _rx + _dx, _wy = _ry + _dy, _wz = _rz + _dz;
          _mp.set(_wx, _wy, _wz);
          if (!_sb_lvl.isLoaded(_mp)) continue;
          let _blk = _sb_lvl.getBlock(_wx, _wy, _wz);
          let _bid = String(_blk.id || "");
          if (_enable) {
            if (_bid === "minecraft:air" || _bid === "minecraft:cave_air") {
              _blk.set("mffs:force_field");
            }
          } else {
            if (_bid === "mffs:force_field") {
              _blk.set("minecraft:air");
            }
          }
        }
      }
    }
  };

  if (_wasOuter !== _wantOuter) {
    _setFieldRing(34, 0, 5, _wantOuter, false);
    _sb_p.putBoolean("sb_citadel_outer_shield_on", _wantOuter);
    if (_wasOuter && !_wantOuter) {
      _sb_srv.tell("§a§l[戰線護盾瓦解] §f友軍前哨連線已抵達敵方主堡，主堡外層力場封鎖已解除（進攻 4 座護盾塔吧）！");
    }
  }
  if (_wasInner !== _wantInner) {
    _setFieldRing(8, 0, 6, _wantInner, true);
    _sb_p.putBoolean("sb_citadel_inner_shield_on", _wantInner);
  }

  // Keep Citadel inner MFFS projectors energized while pylons stand
  if ((_sb_tick % 40) === 0 && _wantInner) {
    try {
      let _BrM = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      if (_BrM) {
        let _mask = _sb_p.getInt("sb_citadel_turret_dead_mask");
        for (let _ti = 0; _ti < _SB_CITADEL_TURRETS.length; _ti++) {
          let _t = _SB_CITADEL_TURRETS[_ti];
          if (_t.kind === "laser_pylon" && (_mask & (1 << _t.bit)) === 0) {
            _BrM.tickMffsBlock(_sb_lvl, _rx + _t.dx, _ry + 9, _rz + _t.dz, true, 0);
            _BrM.tickMffsBlock(_sb_lvl, _rx + _t.dx, _ry + 8, _rz + _t.dz, true, 0);
          }
        }
      }
    } catch (_eTickCMffs) {}
  }

  // Repel non-creative players breaching active outer / inner MFFS shells
  if ((_sb_tick % 5) === 0 && (_wantOuter || _wantInner) && _sb_srv.players) {
    for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
      let _pl = _sb_srv.players.get(_pi);
      if (!_pl || _pl.isSpectator() || (typeof _pl.isCreative === "function" && _pl.isCreative())) continue;
      if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _pdx = Number(_pl.x) - (_rx + 0.5);
      let _pdz = Number(_pl.z) - (_rz + 0.5);
      let _pdy = Number(_pl.y) - _ry;
      if (_pdy < -4 || _pdy > 24) continue;
      let _cheb = Math.max(Math.abs(_pdx), Math.abs(_pdz));
      if (_wantOuter && _cheb <= 34.5) {
        let _len = Math.max(0.5, Math.hypot(_pdx, _pdz));
        _pl.teleportTo(_sb_lvl, _rx + (_pdx / _len) * 37.0, _ry + 1.2, _rz + (_pdz / _len) * 37.0, Number(_pl.yaw || 0), Number(_pl.pitch || 0));
        if (typeof _pl.displayClientMessage === "function") {
          _pl.displayClientMessage(Component.literal("§c§l[主堡外層戰線力場] §f須先建立直達敵方主堡的友軍前哨連線，才能突破外層 MFFS 封鎖！"), true);
        }
      } else if (_wantInner && _cheb <= 8.5) {
        let _len2 = Math.max(0.5, Math.hypot(_pdx, _pdz));
        _pl.teleportTo(_sb_lvl, _rx + (_pdx / _len2) * 10.5, _ry + 1.2, _rz + (_pdz / _len2) * 10.5, Number(_pl.yaw || 0), Number(_pl.pitch || 0));
        if (typeof _pl.displayClientMessage === "function") {
          _pl.displayClientMessage(Component.literal("§d§l[主堡核心內層力場] §f仍有 §e" + _pylonsLeft + "/4 §d座護盾雷射塔供能中，請先摧毀四角護盾塔！"), true);
        }
      }
    }
  }
}

function _sb_citadelDefenseTick(_sb_srv, _sb_overworld, _sb_p, _sb_tick, _sb_testPl) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  if (!_sb_p.getBoolean("sb_citadel_alive") || _sb_p.getBoolean("sb_victory") || _sb_p.getBoolean("sb_paused")) return;
  if (!_sb_p.getBoolean("sb_citadel_built")) return;
  if ((_sb_tick % 40) === 0 && typeof _sb_syncCitadelLinkFlag === "function") {
    _sb_syncCitadelLinkFlag(_sb_p);
  }
  if ((_sb_tick % 5) === 0) {
    _sb_syncCitadelDualShields(_sb_srv, _sb_overworld, _sb_p, _sb_tick);
  }

  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");

  try {
    let _HPc = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    if (_HPc) {
      let _mask0 = _sb_p.getInt("sb_citadel_turret_dead_mask");
      let _dMultJ = _sb_getCitadelDiffMult(_sb_p);
      let _waves0 = _sb_p.getInt("sb_citadel_reinforce_waves");
      let _res = _HPc.tickCitadelDefense(_sb_srv, _sb_overworld, _rx, _ry, _rz, _sb_tick, _mask0, _dMultJ, _waves0, _sb_testPl || null);
      if (_res && _res.length >= 6) {
        let _newMask = Number(_res[0]);
        let _shots = Number(_res[1]);
        let _inRange = Number(_res[2]);
        let _pylons = Number(_res[3]);
        let _trigReinf = Number(_res[4]);
        let _artAlert = Number(_res[5]);
        if (_newMask !== _mask0) {
          _sb_p.putInt("sb_citadel_turret_dead_mask", _newMask);
        }
        if (_inRange === 0) return;
        if (!_sb_p.getBoolean("sb_citadel_garrison_spawned")) {
          _sb_spawnCitadelGarrison(_sb_srv, _sb_overworld, _sb_p);
        }
        if (_shots > 0) {
          _sb_p.putInt("sb_citadel_turret_shots", _sb_p.getInt("sb_citadel_turret_shots") + _shots);
        }
        if (_trigReinf > 0) {
          let _rTypesJ = ["undead_revamp2:theheavy", "undead_revamp2:thehunter", (_waves0 % 2 === 0) ? "undead_revamp2:thespitter" : "undead_revamp2:bomber"];
          for (let _kj = 0; _kj < _rTypesJ.length; _kj++) {
            _sb_spawnCitadelMob(_sb_srv, _sb_overworld, _rTypesJ[_kj], _rx - 18 + (_kj - 1) * 2, _ry + 1, _rz - 18 + (_kj % 2) * 2, 130, 8, 12, "§c[培育增援] 異變特感", null, _dMultJ);
          }
          _waves0++;
          _sb_p.putInt("sb_citadel_reinforce_waves", _waves0);
          _sb_p.putInt("sb_citadel_last_reinforce_tick", _sb_tick);
          _sb_srv.tell("§c[主堡增援] 西北異變培育槽釋放出增援特感小隊！(第 " + _waves0 + "/12 波 — 摧毀培育槽可中斷增援)");
        }
        let _curBossPh = Math.max(1, _sb_p.getInt("sb_citadel_boss_phase") || 1);
        let _lastEmp = _sb_p.getInt("sb_citadel_last_emp_tick");
        let _bRes = _HPc.tickCitadelBossPhases(_sb_srv, _sb_overworld, _rx, _ry, _rz, _sb_tick, _curBossPh, _pylons, _dMultJ, _lastEmp);
        if (_bRes && _bRes.length >= 5) {
          let _nextPh = Number(_bRes[0]);
          let _empFired = Number(_bRes[2]);
          let _airWave = Number(_bRes[3]);
          if (_nextPh !== _curBossPh) {
            _sb_p.putInt("sb_citadel_boss_phase", _nextPh);
          }
          if (_empFired > 0) {
            _sb_p.putInt("sb_citadel_last_emp_tick", _sb_tick);
          }
          if (_airWave >= 2) {
            _sb_spawnCitadelAirdropWave(_sb_srv, _sb_overworld, _rx, _ry, _rz, _airWave, _dMultJ);
            _sb_playRadioAlert(_sb_srv, "core_hit");
          }
        }
        return;
      }
    }
  } catch (_eJavaCitDef) {}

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

  // Draw glowing shield energy tether beams from intact pylons to Citadel core every 20 ticks
  if (_sb_tick % 20 === 0) {
    for (let _piL = 0; _piL < _SB_CITADEL_TURRETS.length; _piL++) {
      let _pt = _SB_CITADEL_TURRETS[_piL];
      if (_pt.kind !== "laser_pylon" || (_mask & (1 << _pt.bit)) !== 0) continue;
      _sb_spawnBeamParticles(_sb_srv, _rx + _pt.dx + 0.5, _ry + _pt.dy + 1.0, _rz + _pt.dz + 0.5, _rx + 0.5, _ry + 2.5, _rz + 0.5, "minecraft:dust{color:[0.85,0.2,1.0],scale:1.2}", 6);
    }
  }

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
          if (!_ItemEntity) _ItemEntity = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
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
  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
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
          let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
          let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
          if (typeof _best.addEffect === "function") {
            _best.addEffect(new _MobEff(_MobEffs.WEAKNESS, 60, 0, false, true));
          }
        } catch (_eWk) {}
      } else if (_t.kind === "artillery") {
        let _ix = _bx, _iy = Number(_best.y), _iz = _bz;
        let _drawCitTelegraph = function (_fracC) {
          let _fC = Math.max(0.0, Math.min(1.0, _fracC));
          let _inR = Math.max(0.5, 4.2 * _fC);
          let _gCol = (0.85 * _fC).toFixed(2);
          for (let _ri = 0; _ri < 18; _ri++) {
            let _a = (_ri * Math.PI * 2.0) / 18.0;
            _sb_srv.runCommandSilent("particle minecraft:dust{color:[1.0,0.05,0.05],scale:2.5} " + (_ix + Math.cos(_a) * 4.2).toFixed(1) + " " + (_iy + 0.35).toFixed(1) + " " + (_iz + Math.sin(_a) * 4.2).toFixed(1) + " 0 0 0 0 1 force");
          }
          for (let _r2 = 0; _r2 < 14; _r2++) {
            let _a2 = (_r2 * Math.PI * 2.0) / 14.0;
            _sb_srv.runCommandSilent("particle minecraft:dust{color:[1.0," + _gCol + ",0.05],scale:2.3} " + (_ix + Math.cos(_a2) * _inR).toFixed(1) + " " + (_iy + 0.60).toFixed(1) + " " + (_iz + Math.sin(_a2) * _inR).toFixed(1) + " 0 0 0 0 1 force");
          }
          for (let _py = 0; _py < 10; _py++) {
            _sb_srv.runCommandSilent("particle minecraft:dust{color:[1.0," + (0.55 * _fC).toFixed(2) + ",0.05],scale:2.8} " + _ix.toFixed(1) + " " + (_iy + 0.6 + _py * 1.4).toFixed(1) + " " + _iz.toFixed(1) + " 0.04 0.04 0.04 0 1 force");
          }
          _sb_srv.runCommandSilent("particle minecraft:flame " + _ix.toFixed(1) + " " + (_iy + 0.7).toFixed(1) + " " + _iz.toFixed(1) + " 0.15 0.4 0.15 0.01 3 force");
        };
        let _notifyCitSec = function (_secC) {
          let _pitchC = (0.75 + (5 - Math.min(5, _secC)) * 0.18).toFixed(2);
          _sb_srv.runCommandSilent("playsound minecraft:block.note_block.pling hostile @a " + _ix.toFixed(1) + " " + (_iy + 1.0).toFixed(1) + " " + _iz.toFixed(1) + " 1.6 " + _pitchC);
          if (_secC <= 2) {
            _sb_srv.runCommandSilent("playsound minecraft:entity.tnt.primed hostile @a " + _ix.toFixed(1) + " " + _iy.toFixed(1) + " " + _iz.toFixed(1) + " 1.4 " + (_secC === 1 ? "1.2" : "0.9"));
          }
        };
        for (let _stC = 0; _stC <= 90; _stC += 10) {
          let _fNow = (100 - _stC) / 100.0;
          let _sNow = (_stC % 20 === 0) ? (5 - Math.floor(_stC / 20)) : 0;
          if (_stC === 0) {
            _drawCitTelegraph(_fNow);
            if (_sNow > 0) _notifyCitSec(_sNow);
          } else {
            _sb_srv.scheduleInTicks(_stC, () => {
              try {
                if (!_sb_srv.persistentData.getBoolean("sb_citadel_alive")) return;
                _drawCitTelegraph(_fNow);
                if (_sNow > 0) _notifyCitSec(_sNow);
              } catch (_eRc) {}
            });
          }
        }
        let _artDmg = 16.0 * _dMult;
        _sb_srv.scheduleInTicks(100, () => {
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
  try {
    let _HPa = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    if (_HPa) {
      let _interA = Number(_HPa.tickCitadelAA(_sb_srv, _sb_overworld, _sb_rx, _sb_ry, _sb_rz));
      if (_interA > 0) {
        _sb_p.putInt("sb_aa_interceptions", _sb_p.getInt("sb_aa_interceptions") + _interA);
      }
      return;
    }
  } catch (_eJavaAaC) {}

  let _sb_boxClass = _sb_cls("net.minecraft.world.phys.AABB");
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

    let _sb_vecClass = _sb_cls("net.minecraft.world.phys.Vec3");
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
  let _bPh = Math.max(1, _sb_p.getInt("sb_citadel_boss_phase") || 1);
  _sb_replyTarget(_sb_target,
    "§d[偵察座標] §f敵方異變主堡位於 (" +
    _sb_p.getInt("sb_citadel_x") + ", " +
    _sb_p.getInt("sb_citadel_y") + ", " +
    _sb_p.getInt("sb_citadel_z") + ") | 存活=" + _sb_p.getBoolean("sb_citadel_alive") +
    " | 統領階段=P" + _bPh +
    " | 護盾塔=" + _pylons + "/4 | 砲塔=" + _turrets + "/10 | 培育槽=" + (_bioIntact ? "運作中" : "已毀") +
    " | 特感守軍=" + _guards + " §7(已同步至 Xaero 地圖)"
  );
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

// ==== M5: Asymmetric Citadel (Path A 180s CQB Holdout / Path B Ballistix Real 1000-1300m ICBM) & MVP Scoreboard ====
function _sb_m5_ensureCitadelKeys(_sb_p) {
  if (!_sb_p) return;
  if (!_sb_p.contains("sb_citadel_barrier_down")) _sb_p.putBoolean("sb_citadel_barrier_down", false);
  if (!_sb_p.contains("sb_citadel_link_unlocked")) _sb_p.putBoolean("sb_citadel_link_unlocked", false);
  if (!_sb_p.contains("sb_citadel_shields_alive")) _sb_p.putInt("sb_citadel_shields_alive", 4);
  if (!_sb_p.contains("sb_path_a_holdout_active")) _sb_p.putBoolean("sb_path_a_holdout_active", false);
  if (!_sb_p.contains("sb_path_a_holdout_complete")) _sb_p.putBoolean("sb_path_a_holdout_complete", false);
  if (!_sb_p.contains("sb_citadel_icbm_impact")) _sb_p.putBoolean("sb_citadel_icbm_impact", false);
  if (!_sb_p.contains("sb_victory_achieved")) _sb_p.putBoolean("sb_victory_achieved", false);
  if (!_sb_p.contains("sb_total_kills")) _sb_p.putInt("sb_total_kills", 0);
}

function _sb_m5_broadcastMvpVictory(_sb_srv, _sb_p, _sb_mode) {
  if (!_sb_srv || !_sb_p) return;
  _sb_m5_ensureCitadelKeys(_sb_p);
  _sb_p.putBoolean("sb_victory_achieved", true);
  try {
    let _HN = _sb_cls("com.starfall.bridge.StarfallHoloNetwork");
    let _BP = _sb_cls("net.minecraft.core.BlockPos");
    if (!_HN || !_BP) return;
    let _pathName = (_sb_mode === "missile_impact" || _sb_mode === "nuke")
      ? "Path B — 洲際彈道飛彈精準斬首 (Ballistix ICBM)"
      : "Path A — 180 秒近戰破盾強攻核心 (CQB Holdout)";
    let _players = _sb_srv.playerList.players;
    let _topName = (_players && _players.size() > 0) ? String(_players.get(0).scoreboardName) : "指揮官";
    let _mvp = {
      victoryPath: _pathName,
      killer: _topName + " (" + Math.max(12, Number(_sb_p.getInt("sb_total_kills"))) + " 擊殺)",
      logistics: _topName + " (" + Math.max(4, Number(_sb_p.getInt("sb_opsup_drops"))) + " 次運補)",
      engineer: _topName + " (" + Math.max(1, Number(_sb_p.getInt("sb_wall_lv"))) + " 階防線)",
      conqueror: _topName + " (" + Math.max(1, Number(_sb_p.getInt("sb_outpost_count"))) + " 座前哨)",
      medic: _topName + " (" + Math.max(1, Number(_sb_p.getInt("sb_daily_all_claims"))) + " 次協同)"
    };
    let _json = JSON.stringify(_mvp);
    if (_players) {
      for (let _i = 0; _i < _players.size(); _i++) {
        let _pl = _players.get(_i);
        _HN.sendOpenTerminal(_pl, "mvp", _pl.blockPosition(), -1, _json);
      }
    }
  } catch (_eMvp) {}
}

function _sb_launchPathBIcbm(_sb_srv, _sb_lvl, _sb_p, _siloIdx) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  _sb_m5_ensureCitadelKeys(_sb_p);
  try {
    let _CB = _sb_cls("com.starfall.bridge.StarfallCitadelBridge");
    let _BP = _sb_cls("net.minecraft.core.BlockPos");
    if (!_CB || !_BP) return false;
    let _cx = _sb_p.getInt("sb_core_x"), _cy = _sb_p.getInt("sb_core_y"), _cz = _sb_p.getInt("sb_core_z");
    let _rx = _sb_p.getInt("sb_citadel_x"), _ry = _sb_p.getInt("sb_citadel_y"), _rz = _sb_p.getInt("sb_citadel_z");
    _CB.configureCitadelBounds(_sb_srv, _rx, _ry, _rz, 32);
    let _sx = (Number(_siloIdx || 0) % 2 === 0) ? (_cx + 54) : (_cx - 54);
    let _sz = (Number(_siloIdx || 0) % 2 === 0) ? (_cz + 16) : (_cz - 16);
    let _hatchId = (Number(_siloIdx || 0) % 2 === 0) ? "b3_silo_hatch_0" : "b3_silo_hatch_1";
    let _plList = (_sb_srv.playerList && _sb_srv.playerList.players) ? _sb_srv.playerList.players : null;
    if (_plList && _plList.size() > 0 && typeof _CB.requestLaunchFromTerminal === "function") {
      try {
        if (Boolean(_CB.requestLaunchFromTerminal(_plList.get(0), _sb_lvl, new _BP(_sx, _cy, _sz)))) {
          return true;
        }
      } catch (_eReq) {}
    }
    let _yOffsets = [0, 6, 7, 5, 4, 8, 3, 2, 1, -1];
    for (let _yi = 0; _yi < _yOffsets.length; _yi++) {
      if (_CB.launchRealIcbm(_sb_lvl, new _BP(_sx, _cy + _yOffsets[_yi], _sz), new _BP(_rx, _ry, _rz), _hatchId, null)) {
        return true;
      }
    }
    return false;
  } catch (_eIcbm) {
    return false;
  }
}

var _sb_m5CitadelBound = false;
var _sb_m5CitadelShieldRestored = false;
function _sb_m5_restoreCitadelForceFieldZone(_sb_p) {
  if (!_sb_p) return;
  try {
    if (_sb_p.getBoolean("sb_citadel_built") && _sb_p.getBoolean("sb_citadel_alive") && (_sb_p.getBoolean("sb_citadel_inner_shield_on") || _sb_p.getInt("sb_citadel_shields_alive") > 0)) {
      let _rx = _sb_p.getInt("sb_citadel_x"), _ry = _sb_p.getInt("sb_citadel_y"), _rz = _sb_p.getInt("sb_citadel_z");
      let _MffsR = _sb_cls("com.starfall.bridge.StarfallMffsFilterHelper");
      let _AABBR = _sb_cls("net.minecraft.world.phys.AABB");
      if (_MffsR && _AABBR) {
        _MffsR.registerCitadelForceFieldZone(new _AABBR(_rx - 35, _ry - 6, _rz - 35, _rx + 35, _ry + 44, _rz + 35));
        _sb_m5CitadelShieldRestored = true;
      }
    }
  } catch (_eMffsRest) {}
}

function _sb_m5_initCitadelAsymmetric(_srvLoad) {
  if (_srvLoad && _srvLoad.persistentData) {
    _sb_m5_restoreCitadelForceFieldZone(_srvLoad.persistentData);
  }
  if (_sb_m5CitadelBound) return;
  try {
    if (typeof _SB_TERMINAL_HANDLERS !== "undefined" && _SB_TERMINAL_HANDLERS) {
      let _icbmHandler = function (_srv, _lvl, _p, _pl, _payload) {
        let _siloIdx = (_payload && _payload.siloIdx !== undefined) ? Number(_payload.siloIdx) : 0;
        let _ok = _sb_launchPathBIcbm(_srv, _lvl, _p, _siloIdx);
        if (_pl) {
          let _Comp = _sb_cls("net.minecraft.network.chat.Component");
          let _msg = _ok ? "§6[洲際彈道飛彈] §f發射井蓋已開啟，Path B ICBM 實彈已點火升空！" : "§c[洲際彈道飛彈] §f發射台尚未裝填實彈飛彈或核心目標未就緒！";
          if (_Comp && typeof _pl.displayClientMessage === "function") _pl.displayClientMessage(_Comp.literal(_msg), true);
        }
        return { ok: _ok };
      };
      _SB_TERMINAL_HANDLERS["citadel_icbm"] = _icbmHandler;
      _SB_TERMINAL_HANDLERS["citadel_icbm:launch_icbm"] = _icbmHandler;
      _SB_TERMINAL_HANDLERS["launch_icbm"] = _icbmHandler;
    }
    if (typeof _SB_HOOKS !== "undefined" && _SB_HOOKS && Array.isArray(_SB_HOOKS.serverTick)) {
      _sb_m5CitadelBound = true;
      _SB_HOOKS.serverTick.push(function (_ev, _lvlArg, _pArg) {
        let _srv = (_ev && _ev.server) ? _ev.server : _ev;
        let _lvl = _lvlArg || (_srv ? _srv.overworld() : null);
        let _p = _pArg || (_srv ? _srv.persistentData : null);
        if (!_srv || !_lvl || !_p) return;
        _sb_m5_ensureCitadelKeys(_p);
        if (!_sb_m5CitadelShieldRestored) {
          _sb_m5_restoreCitadelForceFieldZone(_p);
        }
        if (_p.getBoolean("sb_citadel_alive") && (_p.getInt("sb_citadel_built_x") !== _p.getInt("sb_citadel_x") || _p.getInt("sb_citadel_built_z") !== _p.getInt("sb_citadel_z"))) {
          _sb_ensureCitadel(_srv, _lvl, _p);
        }
        if ((Number(_srv.tickCount) % 20) !== 0) return;
        if (!_p.getBoolean("sb_citadel_alive")) return;
        if (_p.getBoolean("sb_empty_paused") || _p.getBoolean("sb_afk_paused")) return;

        let _rx = _p.getInt("sb_citadel_x"), _ry = _p.getInt("sb_citadel_y"), _rz = _p.getInt("sb_citadel_z");
        let _pylonsAlive = _sb_countIntactShieldPylons(_p, _lvl);
        _p.putInt("sb_citadel_shields_alive", _pylonsAlive);
        let _shieldsOrBarrierUp = (_pylonsAlive > 0 || !_p.getBoolean("sb_citadel_barrier_down"));
        if (_p.getBoolean("sb_citadel_built") && _shieldsOrBarrierUp) {
          try {
            let _PosS = _sb_cls("net.minecraft.core.BlockPos");
            if (_PosS && _lvl.isLoaded(new _PosS(_rx, _ry, _rz))) {
              let _curBid = String(_lvl.getBlock(_rx, _ry, _rz).id || "");
              let _decoRaw = String(_p.getString("sb_arch_deco_boxes_json") || "{}");
              if (_curBid !== "minecraft:beacon" || _decoRaw.indexOf("\"citadel\"") < 0) {
                _sb_ensureCitadel(_srv, _lvl, _p);
              }
            }
          } catch (_eSelfH) {}
        }

        // Connected friendly outpost link drops outer barrier & physically clears outer MFFS force-field ring
        if ((_p.getBoolean("sb_citadel_link_unlocked") || (typeof _sb_hasFriendlyCitadelLink === "function" && _sb_hasFriendlyCitadelLink(_p))) && !_p.getBoolean("sb_citadel_barrier_down")) {
          _p.putBoolean("sb_citadel_barrier_down", true);
          _p.putBoolean("sb_citadel_link_unlocked", true);
          _sb_syncCitadelDualShields(_srv, _lvl, _p, Number(_srv.tickCount || 0));
          // Ensure physical outer force-field blocks (r=34) are cleared even if shield flag transitioned earlier
          let _nCit = _sb_nat();
          let _mpCit = new _nCit.MBP();
          for (let _dxC = -34; _dxC <= 34; _dxC++) {
            for (let _dzC = -34; _dzC <= 34; _dzC++) {
              if (Math.max(Math.abs(_dxC), Math.abs(_dzC)) !== 34) continue;
              for (let _dyC = 0; _dyC <= 5; _dyC++) {
                _mpCit.set(_rx + _dxC, _ry + _dyC, _rz + _dzC);
                if (_lvl.isLoaded(_mpCit) && String(_lvl.getBlock(_rx + _dxC, _ry + _dyC, _rz + _dzC).id || "") === "mffs:force_field") {
                  _lvl.getBlock(_rx + _dxC, _ry + _dyC, _rz + _dzC).set("minecraft:air");
                }
              }
            }
          }
          _p.putBoolean("sb_citadel_outer_shield_on", false);
        }

        // Check Ballistix real ICBM impact (Path B via StarfallCitadelBridge B-02 BlastEvent)
        if (_p.getBoolean("sb_citadel_icbm_impact")) {
          _p.putBoolean("sb_citadel_icbm_impact", false);
          _sb_completeCitadelVictory(_srv, _lvl, _p, "missile_impact");
          return;
        }

        // Check Path A 180s CQB Core Holdout
        let _CB = _sb_cls("com.starfall.bridge.StarfallCitadelBridge");
        if (_CB && _p.getBoolean("sb_path_a_holdout_complete")) {
          _p.putBoolean("sb_path_a_holdout_complete", false);
          _sb_completeCitadelVictory(_srv, _lvl, _p, "core_breach");
          return;
        }
        if (_CB && _pylonsAlive === 0 && !_p.getBoolean("sb_path_a_holdout_active") && _p.getBoolean("sb_citadel_barrier_down")) {
          let _players = _srv.playerList.players;
          for (let _pi = 0; _pi < _players.size(); _pi++) {
            let _pl = _players.get(_pi);
            if (_pl && !_pl.isSpectator() && Math.hypot(Number(_pl.x) - _rx, Number(_pl.z) - _rz) <= 14.0 && Math.abs(Number(_pl.y) - _ry) <= 8.0) {
              _CB.configureCitadelBounds(_srv, _rx, _ry, _rz, 32);
              _CB.startPathAHoldout(_lvl, 3600); // 180s CQB Core Holdout
              break;
            }
          }
        }
      });
    }
  } catch (_eInitCit) {}
}

var _sb_m5CitadelReloadSynced = false;
_sb_m5_initCitadelAsymmetric(null);

ServerEvents.loaded(_ev => {
  _sb_m5CitadelReloadSynced = true;
  _sb_m5_initCitadelAsymmetric(_ev ? _ev.server : null);
});

ServerEvents.tick(_ev => {
  if (!_sb_m5CitadelBound || !_sb_m5CitadelReloadSynced) {
    _sb_m5CitadelReloadSynced = true;
    _sb_m5_initCitadelAsymmetric(_ev ? _ev.server : null);
  }
});


