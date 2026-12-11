// Starfall Bastion Module: Mining Resource Outposts (4-Tier Crates), Sea Platform, Ruin 30% Restore & Flank POIs
// Loaded alphabetically after starfall_bastion_core.js.

var _SB_WORLD_FEATURES = [
  // Strategic Wilderness Flank POI archetypes (placed 40-110m off road flanks during Phase 0/1 planning)
  { id: "POI_1_AIRLIFT", kind: "pois", x: 230, z: -190, name: "空運殘骸 [T2]", clearedName: "✓ 空運殘骸 (已探索)", symbol: "資", color: "GOLD", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t2_airlift", guards: ["undead_revamp2:thehunter", "undead_revamp2:thehunter", "undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:thespitter", "undead_revamp2:bomber"] },
  { id: "POI_2_BUNKER", kind: "pois", x: -255, z: 165, name: "前沿軍械地堡 [T2]", clearedName: "✓ 前沿軍械地堡 (已探索)", symbol: "資", color: "GOLD", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t2_armory", guards: ["undead_revamp2:theheavy", "undead_revamp2:neocrorines", "undead_revamp2:neocrorines", "minecraft:skeleton", "minecraft:skeleton", "undead_revamp2:clogger"] },
  { id: "POI_3_ORITECH", kind: "pois", x: -185, z: -455, name: "廢棄科研站 [T3]", clearedName: "✓ 廢棄科研站 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t3_oritech_lab", guards: ["mutantmonsters:mutant_creeper", "mutantmonsters:mutant_enderman", "undead_revamp2:thespectre", "undead_revamp2:thespectre", "undead_revamp2:thesmoker", "undead_revamp2:thesmoker"] },
  { id: "POI_4_ARTILLERY", kind: "pois", x: 490, z: 110, name: "遺棄重砲陣地 [T3]", clearedName: "✓ 遺棄重砲陣地 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t3_artillery", guards: ["mutantmonsters:mutant_skeleton", "undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:bomber", "undead_revamp2:bomber", "undead_revamp2:thespitter"] },
  { id: "POI_5_VAULT", kind: "pois", x: -465, z: 435, name: "封鎖金庫 [T4]", clearedName: "✓ 封鎖金庫 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t4_vault", guards: ["mutantmonsters:mutant_zombie", "mutantmonsters:mutant_skeleton", "undead_revamp2:theimmortal", "undead_revamp2:theimmortal", "undead_revamp2:thehorrors", "undead_revamp2:thehorrors", "undead_revamp2:bigsucker"] },
  { id: "POI_6_RADAR", kind: "pois", x: 748, z: 748, name: "雷達前哨 [FOB]", clearedName: "✓ 雷達前哨 (已探索)", symbol: "哨", color: "AQUA", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t4_citadel_fob", guards: ["mutantmonsters:mutant_zombie", "mutantmonsters:mutant_enderman", "undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:thebeartamer", "undead_revamp2:thebeartamer", "minecraft:blaze", "minecraft:blaze"] }
];

function _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_x, _sb_y, _sb_z, _sb_facing, _sb_lootTableId) {
  let _sb_blkId = "minecraft:chest";
  if (_sb_lvl) {
    try {
      let _Pos = _sb_cls("net.minecraft.core.BlockPos");
      let _Blocks = _sb_cls("net.minecraft.world.level.block.Blocks");
      let _pos = new _Pos(Math.floor(Number(_sb_x)), Math.floor(Number(_sb_y)), Math.floor(Number(_sb_z)));
      if (typeof _sb_clearBlockEntityAt === "function") {
        _sb_clearBlockEntityAt(_sb_lvl, _pos);
      } else {
        let _be = _sb_lvl.getBlockEntity(_pos);
        if (_be) {
          let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
          let _emptyStack = _ItemStack ? _ItemStack.EMPTY : Item.empty;
          try { if (typeof _be.setLootTable === "function") _be.setLootTable(null, 0); } catch (_eLt) {}
          try { if (typeof _be.clearContent === "function") _be.clearContent(); } catch (_eCc) {}
          try {
            if (typeof _be.getInternalInventory === "function") {
              let _inv = _be.getInternalInventory();
              if (_inv && typeof _inv.size === "function") {
                let _sz = Number(_inv.size());
                for (let _si = 0; _si < _sz; _si++) {
                  try {
                    if (typeof _inv.setItemDirect === "function") _inv.setItemDirect(_si, _emptyStack);
                    else if (typeof _inv.setStackInSlot === "function") _inv.setStackInSlot(_si, _emptyStack);
                  } catch (_eSd) {}
                }
              }
            }
          } catch (_eGi) {}
        }
      }
      _sb_lvl.setBlock(_pos, _Blocks.AIR.defaultBlockState(), 50);
    } catch (_eClrPc) {}
  }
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

// Mining Resource Outpost 4-tier physical crate specification (zero raw ores / zero smelting)
function _sb_getMiningOutpostCrateSpec(_mainLv) {
  let _lv = Math.max(1, Math.min(4, Number(_mainLv || 1)));
  if (_lv === 1) {
    return {
      tier: 1,
      name: "基礎精煉合金箱",
      crateId: "starfall_bastion:refined_alloy_crate",
      crateKind: "alloy_t1",
      alloyIngots: 16,
      intervalTicks: 600,
      extraItem: null,
      extraCnt: 0
    };
  }
  if (_lv === 2) {
    return {
      tier: 2,
      name: "高純度裝甲合金箱",
      crateId: "starfall_bastion:refined_alloy_crate",
      crateKind: "alloy_t2",
      alloyIngots: 32,
      intervalTicks: 480,
      extraItem: null,
      extraCnt: 0
    };
  }
  if (_lv === 3) {
    return {
      tier: 3,
      name: "戰術彈藥＆能源補給箱",
      crateId: "starfall_bastion:ammo_supply_crate",
      crateKind: "ammo_energy_t3",
      alloyIngots: 32,
      intervalTicks: 360,
      extraItem: "oritech:basic_battery",
      extraCnt: 1
    };
  }
  return {
    tier: 4,
    name: "稀土高階合金箱",
    crateId: "starfall_bastion:refined_alloy_crate",
    crateKind: "alloy_rare_t4",
    alloyIngots: 48,
    intervalTicks: 280,
    extraItem: "mutantmonsters:creeper_shard",
    extraCnt: 1
  };
}

function _sb_assignMiningOutposts(_nodes, _hqObj) {
  if (!Array.isArray(_nodes) || _nodes.length === 0) return _nodes;
  let _n = _nodes.length;
  let _hqX = Number((_hqObj && _hqObj.x) || 0);
  let _hqZ = Number((_hqObj && _hqObj.z) || 0);
  let _minCount = (_n <= 18) ? 4 : 6;
  let _lo25 = Math.ceil(_n * 0.25);
  let _hi30 = Math.floor(_n * 0.30);
  let _target = Math.max(_minCount, Math.round(_n * 0.275));
  if (_lo25 <= _hi30) _target = Math.max(_lo25, Math.min(_hi30, _target));
  _target = Math.min(_n, _target);

  for (let _i = 0; _i < _n; _i++) {
    let _nd = _nodes[_i];
    if (!_nd) continue;
    _nd.is_mining = false;
    _nd.crate_tier = 0;
    _nd.crate_outputs = [];
    if (_nd.ruin_lv0 === undefined) _nd.ruin_lv0 = false;
    if (_nd.max_hist_lv === undefined) _nd.max_hist_lv = Number(_nd.main_lv || 0);
  }

  let _ranked = [];
  for (let _j = 0; _j < _n; _j++) {
    let _nd2 = _nodes[_j];
    if (!_nd2) continue;
    let _d = Math.hypot(Number(_nd2.x || 0) - _hqX, Number(_nd2.z || 0) - _hqZ);
    let _isFriendly = (String(_nd2.owner || _nd2.defOwner || "enemy") === "friendly");
    _ranked.push({ idx: _j, dist: _d, friendly: _isFriendly });
  }

  // Guarantee at least 1 nearest initial friendly outpost is a Lv1 Mining Outpost
  let _friendlyFirst = _ranked.filter(function (r) { return r.friendly; });
  _friendlyFirst.sort(function (a, b) { return a.dist - b.dist; });
  let _assigned = {};
  let _assignedCnt = 0;
  if (_friendlyFirst.length > 0) {
    let _stIdx = _friendlyFirst[0].idx;
    let _stNode = _nodes[_stIdx];
    _stNode.is_mining = true;
    _stNode.main_lv = Math.max(1, Number(_stNode.main_lv || 1));
    _stNode.max_hist_lv = Math.max(1, Number(_stNode.max_hist_lv || 1));
    _stNode.crate_tier = Math.min(4, _stNode.main_lv);
    _stNode.crate_outputs = [_sb_getMiningOutpostCrateSpec(_stNode.crate_tier).crateId];
    _assigned[_stIdx] = true;
    _assignedCnt++;
  }

  // Spread remaining mining outposts evenly by distance bands
  let _nonAssigned = _ranked.filter(function (r) { return !_assigned[r.idx]; });
  _nonAssigned.sort(function (a, b) { return a.dist - b.dist; });
  let _remNeed = Math.max(0, _target - _assignedCnt);
  for (let _k = 0; _k < _remNeed && _nonAssigned.length > 0; _k++) {
    let _pos = Math.min(_nonAssigned.length - 1, Math.floor(((_k + 0.5) / _remNeed) * _nonAssigned.length));
    let _pick = _nonAssigned.splice(_pos, 1)[0];
    if (!_pick) continue;
    let _ndP = _nodes[_pick.idx];
    let _tLv = Math.max(1, Math.min(4, Number(_ndP.main_lv || _ndP.tier || 1)));
    _ndP.is_mining = true;
    _ndP.crate_tier = _tLv;
    _ndP.crate_outputs = [_sb_getMiningOutpostCrateSpec(_tLv).crateId];
    if (_ndP.owner === "friendly" && Number(_ndP.main_lv || 0) < 1) {
      _ndP.main_lv = 1;
      _ndP.max_hist_lv = Math.max(1, Number(_ndP.max_hist_lv || 1));
    }
    _assigned[_pick.idx] = true;
    _assignedCnt++;
  }
  return _nodes;
}

function _sb_computeCumulativeAlloyCost(_lv) {
  let _t = Math.max(0, Math.min(4, Math.floor(Number(_lv || 0))));
  return ([0, 4, 12, 24, 44])[_t] || 0;
}

function _sb_getRuinRestoreAlloyCost(_maxHistLv) {
  let _hist = Math.max(0, Math.min(4, Math.floor(Number(_maxHistLv || 0))));
  if (_hist <= 0) return 0;
  return Math.max(1, Math.round(_sb_computeCumulativeAlloyCost(_hist) * 0.30));
}

function _sb_restoreOutpostFromRuin(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdx) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, reason: "INVALID_CONTEXT" };
  let _Store = null;
  try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}
  if (!_Store) return { ok: false, reason: "NO_STORE" };
  let _idx = Number(_opIdx);
  if (isNaN(_idx) || _idx < 0) return { ok: false, reason: "BAD_INDEX" };

  let _topo = null;
  try {
    let _raw = String(_Store.getTopologyJson() || "");
    if (_raw && _raw.charAt(0) === "{") _topo = JSON.parse(_raw);
  } catch (_eTp) {}
  if (!_topo || !Array.isArray(_topo.nodes) || !_topo.nodes[_idx]) {
    return { ok: false, reason: "NODE_NOT_FOUND" };
  }
  let _node = _topo.nodes[_idx];
  let _owner = _sb_p.contains("sb_wf_owner_" + _idx) ? String(_sb_p.getString("sb_wf_owner_" + _idx)) : String(_node.owner || "enemy");
  let _mainLv = _sb_p.contains("sb_wf_main_lv_" + _idx) ? Number(_sb_p.getInt("sb_wf_main_lv_" + _idx)) : Number(_node.main_lv || 0);
  let _maxHist = Math.max(
    Number(_node.max_hist_lv || 0),
    _sb_p.contains("sb_wf_max_lv_" + _idx) ? Number(_sb_p.getInt("sb_wf_max_lv_" + _idx)) : 0
  );
  if (_owner !== "friendly") {
    if (_sb_pl) _sb_pl.tell("§c[廢墟修復] §f僅友軍已奪取的前哨廢墟可執行一鍵重建！");
    return { ok: false, reason: "NOT_FRIENDLY" };
  }
  if (_mainLv > 0 || _maxHist <= 0) {
    if (_sb_pl) _sb_pl.tell("§e[廢墟修復] §f此據點目前非待修復廢墟狀態。");
    return { ok: false, reason: "NOT_RUIN" };
  }

  let _costAlloy = _sb_getRuinRestoreAlloyCost(_maxHist);
  if (_sb_pl) {
    let _invHave = _sb_countPlayerItem(_sb_pl, "starfall_bastion:refined_alloy_ingot");
    let _poolHave = Math.max(0, Number(_sb_p.getInt("sb_team_alloy") || 0));
    if (_invHave >= _costAlloy) {
      _sb_consumePlayerItem(_sb_pl, "starfall_bastion:refined_alloy_ingot", _costAlloy);
    } else if (_invHave + _poolHave >= _costAlloy) {
      if (_invHave > 0) _sb_consumePlayerItem(_sb_pl, "starfall_bastion:refined_alloy_ingot", _invHave);
      _sb_p.putInt("sb_team_alloy", _poolHave - (_costAlloy - _invHave));
    } else {
      _sb_pl.tell("§c[廢墟修復失敗] §f重建 Lv" + _maxHist + " 廢墟需 30% 精煉合金 §e" + _costAlloy + " 錠§f（目前持有＋團隊庫存不足）。");
      return { ok: false, reason: "NO_ALLOY", need: _costAlloy };
    }
  }

  _node.main_lv = _maxHist;
  _node.max_hist_lv = _maxHist;
  _node.ruin_lv0 = false;
  if (_node.is_mining) {
    _node.crate_tier = Math.max(1, Math.min(4, _maxHist));
    _node.crate_outputs = [_sb_getMiningOutpostCrateSpec(_node.crate_tier).crateId];
  }
  _sb_p.putInt("sb_wf_main_lv_" + _idx, _maxHist);
  _sb_p.putInt("sb_wf_max_lv_" + _idx, _maxHist);
  try {
    _Store.setTopologyJsonAndFlush(_sb_lvl, JSON.stringify(_topo));
    _Store.broadcastSandTableState(_sb_lvl);
  } catch (_eSaveR) {}

  if (typeof _sb_materializeWarfrontOutpost === "function") {
    try {
      let _opObj = {
        idx: _idx,
        code: String(_node.code || ("OP" + (_idx + 1))),
        name: String(_node.name || "前哨"),
        x: Math.round(Number(_node.x || 0)),
        z: Math.round(Number(_node.z || 0)),
        owner: "friendly",
        mainLv: _maxHist,
        tier: Math.max(1, Number(_node.tier || 1)),
        lane: String(_node.lane || "center"),
        terrain_mode: String(_node.terrain_mode || "plains"),
        is_mining: Boolean(_node.is_mining),
        crate_tier: Number(_node.crate_tier || 1)
      };
      _sb_materializeWarfrontOutpost(_sb_srv, _sb_lvl, _sb_p, _opObj, true);
    } catch (_eMatR) {}
  }
  if (typeof _sb_syncWorldWaypoints === "function") {
    try { _sb_syncWorldWaypoints(_sb_srv, _sb_p, null); } catch (_eWpR) {}
  }
  _sb_srv.tell("§a§l[據點 30% 合金一鍵重建] §f「§e" + String(_node.name || ("OP" + (_idx + 1))) + "§f」已恢復至 §bLv" + _maxHist + "§f（保留採礦階級 Lv" + Number(_node.crate_tier || 1) + "，消耗精煉合金 ×" + _costAlloy + "）！");
  return { ok: true, restoredLv: _maxHist, costAlloy: _costAlloy };
}

function _sb_materializeSeaOutpostPlatform(_sb_srv, _sb_lvl, _sb_p, _sb_op, _sb_oy) {
  if (!_sb_srv || !_sb_lvl || !_sb_op) return _sb_oy || 65;
  let _Scanner = null;
  try { _Scanner = _sb_cls("com.starfall.bridge.StarfallNoiseScanner"); } catch (_eSc) {}
  let _ox = Math.round(Number(_sb_op.x || 0));
  let _oz = Math.round(Number(_sb_op.z || 0));
  let _seaLv = 63;
  let _deckY = Math.max(_seaLv + 2, Math.round(Number(_sb_oy || 65)));
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST["parts/outpost_sea_platform"] : null;
  let _crel = (_man && Array.isArray(_man.center_rel)) ? _man.center_rel : [12, 3, 12];
  let _px0 = _ox - Number(_crel[0] || 12);
  let _py0 = _deckY - Number(_crel[1] || 3);
  let _pz0 = _oz - Number(_crel[2] || 12);

  if (typeof _sb_placeArchTemplate === "function") {
    _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "parts/outpost_sea_platform", _px0, _py0, _pz0, "none", "sea_op_" + _sb_op.idx, true);
  }

  // Submerged pier legs down to OCEAN_FLOOR_WG
  let _legOffs = [-10, 0, 10];
  for (let _li = 0; _li < _legOffs.length; _li++) {
    for (let _lj = 0; _lj < _legOffs.length; _lj++) {
      if (_legOffs[_li] === 0 && _legOffs[_lj] === 0) continue;
      let _lx = _ox + _legOffs[_li];
      let _lz = _oz + _legOffs[_lj];
      let _floorY = _deckY - 12;
      if (_Scanner) {
        try {
          let _col = JSON.parse(String(_Scanner.sampleColumnJson(_sb_lvl, _lx, _lz) || "{}"));
          if (_col && _col.oceanFloorY !== undefined) _floorY = Math.max(30, Math.round(Number(_col.oceanFloorY)) - 1);
        } catch (_eCol) {}
      }
      for (let _ly = _floorY; _ly <= _py0 + 1; _ly++) {
        _sb_safeSetBlock(_sb_lvl, _lx, _ly, _lz, ((_ly - _floorY) % 4 === 0) ? "minecraft:iron_block" : "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
      }
    }
  }

  // Sea rescue ladders (seaLevel-1 .. deckY-1) with clear air at deck edge (zero top overhang)
  let _lads = [
    { x: _ox, z: _oz - 13, face: "north" },
    { x: _ox, z: _oz + 13, face: "south" },
    { x: _ox + 13, z: _oz, face: "east" },
    { x: _ox - 13, z: _oz, face: "west" }
  ];
  for (let _ldi = 0; _ldi < _lads.length; _ldi++) {
    let _ld = _lads[_ldi];
    let _bx = _ld.x - (_ld.face === "east" ? 1 : (_ld.face === "west" ? -1 : 0));
    let _bz = _ld.z - (_ld.face === "south" ? 1 : (_ld.face === "north" ? -1 : 0));
    _sb_lvl.getBlock(_ld.x, _deckY, _ld.z).set("minecraft:air");
    for (let _ly = _seaLv - 1; _ly < _deckY; _ly++) {
      _sb_safeSetBlock(_sb_lvl, _bx, _ly, _bz, "minecraft:deepslate_bricks", "minecraft:deepslate");
      try {
        _sb_lvl.getBlock(_ld.x, _ly, _ld.z).set("minecraft:ladder", { facing: _ld.face, waterlogged: (_ly <= _seaLv) });
      } catch (_eLad) {
        _sb_lvl.getBlock(_ld.x, _ly, _ld.z).set("minecraft:ladder");
      }
    }
  }
  return _deckY;
}

function _sb_spawnFlankPoisPureNoise(_sb_srv, _sb_lvl, _sb_p, _topo) {
  if (!_sb_lvl || !_topo || !Array.isArray(_topo.edges) || _topo.edges.length === 0) return [];
  let _Scanner = null;
  let _Store = null;
  try { _Scanner = _sb_cls("com.starfall.bridge.StarfallNoiseScanner"); } catch (_eSc) {}
  try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}

  let _hq = _topo.hq || { x: (_sb_p ? _sb_p.getInt("sb_core_x") : 0), z: (_sb_p ? _sb_p.getInt("sb_core_z") : 0) };
  let _cit = _topo.citadel || { x: (_sb_p ? _sb_p.getInt("sb_citadel_x") : 960), z: (_sb_p ? _sb_p.getInt("sb_citadel_z") : 960) };
  let _nodes = Array.isArray(_topo.nodes) ? _topo.nodes : [];
  let _edges = _topo.edges;

  let _templates = [
    { id: "POI_1_AIRLIFT", tpl: "archetypes/crashed_dropship_poi", name: "空運殘骸 [側翼POI]", loot: "starfall_bastion:chests/poi_t2_airlift", guards: ["undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:bomber"] },
    { id: "POI_2_BUNKER", tpl: "archetypes/subterranean_radar_lab_poi", name: "地下雷達實驗室 [側翼POI]", loot: "starfall_bastion:chests/poi_t2_armory", guards: ["undead_revamp2:theheavy", "undead_revamp2:neocrorines", "minecraft:skeleton"] },
    { id: "POI_3_ORITECH", tpl: "archetypes/apex_bio_hive_crater_poi", name: "高階異變生物巢坑 [側翼POI]", loot: "starfall_bastion:chests/poi_t3_oritech_lab", guards: ["mutantmonsters:mutant_creeper", "undead_revamp2:thespectre", "undead_revamp2:thesmoker"] },
    { id: "POI_4_ARTILLERY", tpl: "archetypes/crashed_dropship_poi", name: "遺棄重砲陣地 [側翼POI]", loot: "starfall_bastion:chests/poi_t3_artillery", guards: ["mutantmonsters:mutant_skeleton", "undead_revamp2:theheavy", "undead_revamp2:bomber"] }
  ];

  let _isRoadEnvelopeClear = function (_px, _pz) {
    if (_Store) {
      for (let _dx = -22; _dx <= 22; _dx += 4) {
        for (let _dz = -22; _dz <= 22; _dz += 4) {
          if ((_dx * _dx + _dz * _dz) > (22 * 22)) continue;
          try {
            let _qRaw = String(_Store.queryRoadDeckAt(_px + _dx, _pz + _dz) || "");
            if (_qRaw && _qRaw.charAt(0) === "{") {
              let _qObj = JSON.parse(_qRaw);
              if (_qObj && _qObj.valid) return false;
            }
          } catch (_eQ) {}
        }
      }
      // Also check exact cardinal ±22m rim & center
      let _rim = [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]];
      for (let _ri = 0; _ri < _rim.length; _ri++) {
        try {
          let _qRaw2 = String(_Store.queryRoadDeckAt(_px + _rim[_ri][0], _pz + _rim[_ri][1]) || "");
          if (_qRaw2 && _qRaw2.charAt(0) === "{") {
            let _qObj2 = JSON.parse(_qRaw2);
            if (_qObj2 && _qObj2.valid) return false;
          }
        } catch (_eQ2) {}
      }
    }
    return true;
  };

  let _minDistToRoad = function (_px, _pz) {
    let _best = 999999;
    for (let _ei = 0; _ei < _edges.length; _ei++) {
      let _ed = _edges[_ei];
      if (!_ed || !Array.isArray(_ed.samples)) continue;
      for (let _si = 0; _si < _ed.samples.length; _si++) {
        let _s = _ed.samples[_si];
        let _d = Math.hypot(_px - Number(_s.x || 0), _pz - Number(_s.z || 0));
        if (_d < _best) _best = _d;
      }
    }
    return _best;
  };

  let _isClearOfStructures = function (_px, _pz, _placed) {
    // Keep the whole POI (up to ~24m half-size) plus a 24m apron outside the HQ Master Compound footprint
    if (typeof _sb_isInsideHqFootprintAt === "function") {
      if (_sb_isInsideHqFootprintAt(Number(_hq.x || 0), Number(_hq.z || 0), _px - 24, _pz - 24, _px + 24, _pz + 24, 24)) return false;
    } else if (Math.hypot(_px - Number(_hq.x || 0), _pz - Number(_hq.z || 0)) < 210) {
      return false;
    }
    if (Math.hypot(_px - Number(_cit.x || 0), _pz - Number(_cit.z || 0)) < 76) return false;
    for (let _ni = 0; _ni < _nodes.length; _ni++) {
      let _nd = _nodes[_ni];
      if (_nd && Math.hypot(_px - Number(_nd.x || 0), _pz - Number(_nd.z || 0)) < 54) return false;
    }
    for (let _pi = 0; _pi < _placed.length; _pi++) {
      if (Math.hypot(_px - _placed[_pi].x, _pz - _placed[_pi].z) < 90) return false;
    }
    return true;
  };

  let _pois = [];
  let _stepEdge = Math.max(1, Math.floor(_edges.length / 4));
  let _edgeOrder = [];
  let _edgeUsed = {};
  for (let _ei = 0; _ei < _edges.length; _ei += _stepEdge) {
    _edgeOrder.push(_ei);
    _edgeUsed[_ei] = true;
  }
  for (let _ei2 = 0; _ei2 < _edges.length; _ei2++) {
    if (!_edgeUsed[_ei2]) _edgeOrder.push(_ei2);
  }
  let _tryEdgeSample = function (_samplePt, _tplIdx) {
    if (!_samplePt) return null;
    let _nx = Number(_samplePt.nx || 0);
    let _nz = Number(_samplePt.nz || 1);
    let _nLen = Math.hypot(_nx, _nz);
    if (_nLen < 0.01) { _nx = 0; _nz = 1; } else { _nx /= _nLen; _nz /= _nLen; }

    let _sides = [((_tplIdx % 2 === 0) ? 1 : -1), ((_tplIdx % 2 === 0) ? -1 : 1)];
    let _lats = [64, 82, 96, 52, 104];
    for (let _si2 = 0; _si2 < _sides.length; _si2++) {
      for (let _li = 0; _li < _lats.length; _li++) {
        let _lat = _lats[_li] * _sides[_si2];
        let _px = Math.round(Number(_samplePt.x || 0) + _nx * _lat);
        let _pz = Math.round(Number(_samplePt.z || 0) + _nz * _lat);
        let _dRoad = _minDistToRoad(_px, _pz);
        if (_dRoad < 40 || _dRoad > 110) continue;
        if (!_isClearOfStructures(_px, _pz, _pois)) continue;
        if (!_isRoadEnvelopeClear(_px, _pz)) continue;

        let _py = 64;
        if (!_Scanner) continue;
        let _dryOk = false;
        try {
          let _col = JSON.parse(String(_Scanner.sampleColumnJson(_sb_lvl, _px, _pz) || "{}"));
          if (_col && Number(_col.surfaceKind) === 0 && _col.worldSurfaceY !== undefined) {
            _py = Math.max(63, Math.min(160, Math.round(Number(_col.worldSurfaceY))));
            _dryOk = true;
          }
        } catch (_eColP) {}
        if (!_dryOk) continue;
        let _tp = _templates[_tplIdx % _templates.length];
        return {
          id: _tp.id + "_" + _pois.length,
          kind: "flank_poi",
          tpl: _tp.tpl,
          name: _tp.name,
          loot: _tp.loot,
          guards: _tp.guards,
          x: _px, y: _py, z: _pz,
          cleared: false,
          built: false
        };
      }
    }
    return null;
  };

  let _tIdx = 0;
  for (let _oi = 0; _oi < _edgeOrder.length && _pois.length < 4; _oi++) {
    let _ed = _edges[_edgeOrder[_oi]];
    if (!_ed || !Array.isArray(_ed.samples) || _ed.samples.length < 3) continue;
    let _mid = _ed.samples[Math.floor(_ed.samples.length / 2)];
    let _found = _tryEdgeSample(_mid, _tIdx);
    if (_found) {
      _pois.push(_found);
      _tIdx++;
    }
  }
  if (_pois.length < 4) {
    let _fallbackFracs = [0.2, 0.35, 0.65, 0.8];
    for (let _fi = 0; _fi < _fallbackFracs.length && _pois.length < 4; _fi++) {
      let _frac = _fallbackFracs[_fi];
      for (let _oi2 = 0; _oi2 < _edgeOrder.length && _pois.length < 4; _oi2++) {
        let _ed2 = _edges[_edgeOrder[_oi2]];
        if (!_ed2 || !Array.isArray(_ed2.samples) || _ed2.samples.length < 3) continue;
        let _sIdx = Math.max(1, Math.min(_ed2.samples.length - 2, Math.floor(_ed2.samples.length * _frac)));
        let _found2 = _tryEdgeSample(_ed2.samples[_sIdx], _tIdx);
        if (_found2) {
          _pois.push(_found2);
          _tIdx++;
        }
      }
    }
  }
  _topo.pois = _pois;
  return _pois;
}

function _sb_getFlankPoiBox(_poi) {
  let _px = Math.round(Number(_poi.x || 0));
  let _py = Math.max(63, Math.round(Number(_poi.y || 64)));
  let _pz = Math.round(Number(_poi.z || 0));
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST && _poi.tpl) ? _SB_ARCH_MANIFEST[_poi.tpl] : null;
  let _sx = (_man && Array.isArray(_man.size)) ? Number(_man.size[0]) : 20;
  let _sy = (_man && Array.isArray(_man.size)) ? Number(_man.size[1]) : 12;
  let _sz = (_man && Array.isArray(_man.size)) ? Number(_man.size[2]) : 20;
  let _hx = Math.floor(_sx / 2);
  let _hz = Math.floor(_sz / 2);
  let _yOff = (_man && _man.surface_y_offset) ? Number(_man.surface_y_offset) : 1;
  let _x0 = _px - _hx;
  let _y0 = _py - _yOff;
  let _z0 = _pz - _hz;
  return { px: _px, py: _py, pz: _pz, hx: _hx, hz: _hz, yOff: _yOff, x0: _x0, y0: _y0, z0: _z0, x1: _x0 + _sx - 1, y1: _y0 + Math.max(_sy, 14) + 2, z1: _z0 + _sz - 1 };
}

function _sb_isFlankPoiInsideHq(_sb_p, _poi) {
  if (!_poi || typeof _sb_isInsideHqFootprint !== "function") return false;
  let _b = _sb_getFlankPoiBox(_poi);
  return _sb_isInsideHqFootprint(_sb_p, _b.x0, _b.z0, _b.x1, _b.z1, 12);
}

// Remove a flank POI that was materialized inside the HQ Master Compound (legacy 76m keep-out bug):
// clear its blocks above the compound deck, discard its guards/chest, drop its deco box, then
// re-stamp every base template it overlapped and re-seal the wall ring.
function _sb_purgeFlankPoiInsideBase(_sb_srv, _sb_lvl, _sb_p, _poi) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_poi) return false;
  let _b = _sb_getFlankPoiBox(_poi);
  let _cy = _sb_p.getInt("sb_core_y");
  let _yFrom = Math.max(_b.y0, _cy);
  let _yTo = Math.max(_b.y1, _cy + 16);
  try {
    let _BrP = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrP && typeof _BrP.clearVolumeSuppressDrops === "function") {
      _BrP.clearVolumeSuppressDrops(_sb_lvl, _b.x0, _yFrom, _b.z0, _b.x1, _yTo, _b.z1, false, _cy - 1);
    } else {
      _sb_clearVolumeAir(_sb_lvl, _b.x0, _b.x1, _b.z0, _b.z1, _yFrom, _yTo);
    }
  } catch (_eClrPoi) {
    console.warn("[StarfallBastion] flank POI purge clear error: " + _eClrPoi);
  }
  try { _sb_safeSetBlock(_sb_lvl, _b.px + 2, _b.py, _b.pz - 1, "minecraft:air", "minecraft:air"); } catch (_eChP) {}
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _ents = _sb_lvl.getEntitiesWithin(new _AABB(_b.x0 - 32, _b.y0 - 16, _b.z0 - 32, _b.x1 + 32, _yTo + 16, _b.z1 + 32));
    let _tag = "sb_poi_" + String(_poi.id);
    for (let _ei = 0; _ei < _ents.size(); _ei++) {
      let _ent = _ents.get(_ei);
      if (_ent && _ent.tags && _ent.tags.contains(_tag)) _ent.discard();
    }
  } catch (_eEntP) {}
  try {
    let _rawD = _sb_p.contains("sb_arch_deco_boxes_json") ? String(_sb_p.getString("sb_arch_deco_boxes_json") || "{}") : "{}";
    let _objD = JSON.parse(_rawD);
    if (_objD && typeof _objD === "object" && _objD["flank_poi_" + _poi.id]) {
      delete _objD["flank_poi_" + _poi.id];
      _sb_p.putString("sb_arch_deco_boxes_json", JSON.stringify(_objD));
      if (typeof _sb_parseArchDecoBoxes === "function") _sb_parseArchDecoBoxes(_sb_p);
    }
  } catch (_eDecoP) {}
  let _restamped = 0;
  if (typeof _sb_restampBaseTemplatesInBox === "function") {
    _restamped = _sb_restampBaseTemplatesInBox(_sb_srv, _sb_lvl, _sb_p, _b.x0 - 2, _b.z0 - 2, _b.x1 + 2, _b.z1 + 2);
  }
  _sb_p.putBoolean("sb_flank_poi_purged_" + _poi.id, true);
  console.info("[StarfallBastion] purged flank POI " + _poi.id + " inside HQ footprint box=" + JSON.stringify([_b.x0, _yFrom, _b.z0, _b.x1, _yTo, _b.z1]) + " restamped=" + _restamped);
  _sb_srv.tell("§a[基地整備] §f已移除誤生成於主基地範圍內的野外建築「§e" + String(_poi.name || _poi.id) + "§f」，並已修復受影響的基地設施與外牆。");
  return true;
}

function _sb_materializeFlankPoiAt(_sb_srv, _sb_lvl, _sb_p, _poi) {
  if (!_sb_srv || !_sb_lvl || !_poi || _poi.built) return false;
  if (_sb_isFlankPoiInsideHq(_sb_p, _poi)) return false;
  let _px = Math.round(Number(_poi.x || 0));
  let _py = Math.max(63, Math.round(Number(_poi.y || 64)));
  let _pz = Math.round(Number(_poi.z || 0));
  if (typeof _sb_placeArchTemplate === "function" && _poi.tpl) {
    let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_poi.tpl] : null;
    let _hx = (_man && Array.isArray(_man.size)) ? Math.floor(Number(_man.size[0]) / 2) : 10;
    let _hz = (_man && Array.isArray(_man.size)) ? Math.floor(Number(_man.size[2]) / 2) : 10;
    let _yOff = (_man && _man.surface_y_offset) ? Number(_man.surface_y_offset) : 1;
    _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _poi.tpl, _px - _hx, _py - _yOff, _pz - _hz, "none", "flank_poi_" + _poi.id, true);
  }
  _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 2, _py, _pz - 1, "south", String(_poi.loot || "starfall_bastion:chests/poi_t2_armory"));
  let _guards = Array.isArray(_poi.guards) ? _poi.guards : ["undead_revamp2:thehunter", "undead_revamp2:theheavy", "minecraft:skeleton"];
  _sb_spawnFeatureGuards(_sb_lvl, _sb_p, _px, _py, _pz, _guards, ["sb_poi_guard", "sb_poi_" + String(_poi.id)]);
  _poi.built = true;
  if (_sb_p) {
    _sb_p.putBoolean("sb_flank_poi_built_" + _poi.id, true);
    _sb_p.putInt("sb_flank_poi_x_" + _poi.id, _px);
    _sb_p.putInt("sb_flank_poi_y_" + _poi.id, _py);
    _sb_p.putInt("sb_flank_poi_z_" + _poi.id, _pz);
  }
  return true;
}

function _sb_spawnMiningOutpostCrate(_sb_overworld, _sb_p, _op, _ox, _oy, _oz, _spec) {
  if (!_sb_overworld || !_spec) return false;
  let _placed = false;
  let _sx = _ox + 3;
  let _sy = _oy + 1;
  let _sz = _oz + 3;
  try {
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallLogisticsBridge");
    if (_Bridge) {
      let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
      let _ItemEnt = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
      let _nearby = _sb_overworld.getEntitiesOfClass(_ItemEnt, new _AABB(_sx - 4, _sy - 2, _sz - 4, _sx + 4, _sy + 4, _sz + 4));
      if (_nearby.size() < 6) {
        _Bridge.spawnProtectedCrateItem(_sb_overworld, _sx + 0.5, _sy + 0.25, _sz + 0.5, _spec.crateId);
        let _after = _sb_overworld.getEntitiesOfClass(_ItemEnt, new _AABB(_sx - 2, _sy - 1, _sz - 2, _sx + 2, _sy + 3, _sz + 2));
        let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
        let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
        let _CTag = _sb_cls("net.minecraft.nbt.CompoundTag");
        for (let _ii = 0; _ii < _after.size(); _ii++) {
          let _ie = _after.get(_ii);
          let _st = _ie ? _ie.getItem() : null;
          if (_st && !_st.isEmpty() && String(_st.id) === _spec.crateId) {
            let _cd = _st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
            let _tag = _cd ? _cd.copyTag() : new _CTag();
            if (!_tag.contains("sb_crate_tier")) {
              _tag.putInt("sb_crate_tier", _spec.tier);
              _tag.putString("sb_crate_kind", _spec.crateKind);
              _tag.putInt("sb_alloy_ingots", _spec.alloyIngots);
              if (_spec.extraItem) {
                _tag.putString("sb_extra_item", _spec.extraItem);
                _tag.putInt("sb_extra_cnt", Math.max(1, Number(_spec.extraCnt || 1)));
              }
              _st.set(_DC.CUSTOM_DATA, _CD.of(_tag));
              _ie.setItem(_st);
            }
          }
        }
        _placed = true;
      }
    }
  } catch (_eCrate) {}
  return _placed;
}

function _sb_tickMiningOutposts(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  if (_sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_afk_paused") || _sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_victory")) return;
  let _Store = null;
  try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}
  if (!_Store || Number(_Store.getPhase()) < 1) return;

  let _powerOnline = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _resDouble = Boolean(_sb_p.getBoolean("sb_res_miner_double"));
  let _hubOverdrive = (Number(_sb_p.getInt("sb_minerhub_cd_tick")) > _sb_tick);
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];
  if (!_ops || _ops.length === 0) return;
  let _BlockPos = _sb_cls("net.minecraft.core.BlockPos");

  for (let _i = 0; _i < _ops.length; _i++) {
    let _op = _ops[_i];
    if (!_op || _op.owner !== "friendly") continue;
    let _opSpec = String(_sb_p.getString("sb_wf_spec_" + _op.idx) || "");
    let _isMineSpec = (_opSpec === "mining");
    if (!_op.is_mining && !_isMineSpec) continue;
    let _mainLv = _sb_p.contains("sb_wf_main_lv_" + _op.idx) ? Number(_sb_p.getInt("sb_wf_main_lv_" + _op.idx)) : Number(_op.mainLv || 0);
    if (_mainLv < 1 || _op.ruin_lv0) continue;

    let _effTierLv = _op.is_mining ? _mainLv : Math.min(2, _mainLv);
    let _baseSpec = _sb_getMiningOutpostCrateSpec(_effTierLv);
    let _ingMult = (_resDouble ? 2.0 : 1.0) * (_isMineSpec ? 1.5 : 1.0);
    let _spec = {
      tier: _baseSpec.tier,
      name: _baseSpec.name,
      crateId: _baseSpec.crateId,
      crateKind: _baseSpec.crateKind,
      alloyIngots: Math.max(8, Math.round(_baseSpec.alloyIngots * _ingMult)),
      intervalTicks: _baseSpec.intervalTicks,
      extraItem: _baseSpec.extraItem,
      extraCnt: _baseSpec.extraCnt
    };
    let _intMult = (_powerOnline ? 0.80 : 1.0) * (_resDouble ? 0.55 : 1.0) * (_isMineSpec ? 0.65 : 1.0) * (_hubOverdrive ? 0.75 : 1.0);
    let _effInt = Math.max(80, Math.round(_spec.intervalTicks * _intMult));
    let _lastKey = "sb_wf_mine_last_" + _op.idx;
    let _last = _sb_p.getInt(_lastKey);
    if (_last > _sb_tick) {
      _last = _sb_tick;
      _sb_p.putInt(_lastKey, _last);
    }
    if ((_sb_tick - _last) < _effInt) continue;
    _sb_p.putInt(_lastKey, _sb_tick);

    let _ox = Math.round(Number(_op.x || 0));
    let _oz = Math.round(Number(_op.z || 0));
    let _oy = _sb_p.contains("sb_wf_y_" + _op.idx) ? _sb_p.getInt("sb_wf_y_" + _op.idx) : 64;
    let _stockKey = "sb_op_crate_stock_" + _op.idx;
    let _curStock = _sb_p.getInt(_stockKey);
    _sb_p.putInt(_stockKey, Math.min(8, _curStock + 1));
    _sb_p.putInt("sb_op_crate_tier_" + _op.idx, _spec.tier);
    _sb_p.putString("sb_op_crate_id_" + _op.idx, _spec.crateId);

    let _loaded = false;
    try { _loaded = _sb_overworld.isLoaded(new _BlockPos(_ox, _oy, _oz)); } catch (_eLd) {}
    if (_loaded) {
      _sb_spawnMiningOutpostCrate(_sb_overworld, _sb_p, _op, _ox, _oy, _oz, _spec);
    }
  }
}

function _sb_cmdMiningOutpostsStatus(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_p) return { ok: false, error: "missing_context" };
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];
  let _cvByOp = {};
  try {
    let _cvRaw = String(_sb_p.getString("sb_convoys_json") || "[]");
    if (_cvRaw.charAt(0) === "[") {
      let _cvArr = JSON.parse(_cvRaw);
      if (Array.isArray(_cvArr)) {
        for (let _ci = 0; _ci < _cvArr.length; _ci++) {
          let _c = _cvArr[_ci];
          if (_c && _c.opIdx !== undefined) _cvByOp[String(_c.opIdx)] = _c;
        }
      }
    }
  } catch (_eCvS) {}

  let _totalMine = 0;
  let _friendlyMine = 0;
  let _totalStock = 0;
  let _rows = [];
  for (let _i = 0; _i < _ops.length; _i++) {
    let _op = _ops[_i];
    let _sp = String(_sb_p.getString("sb_wf_spec_" + _op.idx) || "");
    if (!_op.is_mining && _sp !== "mining") continue;
    _totalMine++;
    let _isF = (_op.owner === "friendly");
    let _mlv = _sb_p.contains("sb_wf_main_lv_" + _op.idx) ? _sb_p.getInt("sb_wf_main_lv_" + _op.idx) : Number(_op.mainLv || 0);
    let _stk = _isF ? Math.max(0, _sb_p.getInt("sb_op_crate_stock_" + _op.idx)) : 0;
    if (_isF) {
      _friendlyMine++;
      _totalStock += _stk;
    }
    let _cSpec = _sb_getMiningOutpostCrateSpec(Math.max(1, _mlv || _op.tier || 1));
    let _cv = _cvByOp[String(_op.idx)];
    let _cvTag = !_isF ? "§c敵佔待奪回" : (_cv ? ("§b車隊:" + String(_cv.fsmState || "TRANSIT") + "(" + Math.round(Number(_cv.prog || 0)) + "%)") : "§7待派車隊");
    let _spTag = _sp === "mining" ? " §a[礦物開採專精]" : "";
    _rows.push(
      (_isF ? "§a■" : "§c□") + " §e" + _op.code + "§f (" + _op.x + "," + _op.z + ") " +
      (_isF ? ("§a我方Lv" + _mlv) : ("§c敵軍T" + _op.tier)) +
      "｜§6" + _cSpec.name + "§f｜待運:§e" + _stk + "/8箱§f｜" + _cvTag + _spTag
    );
  }
  let _dep = Math.max(0, _sb_p.getInt("sb_hq_alloy_crates_deposited"));
  let _alloy = Math.max(0, _sb_p.getInt("sb_team_alloy"));
  let _res2x = _sb_p.getBoolean("sb_res_miner_double") ? "§a已啟用(產能×2)" : "§7未解鎖";
  let _hdr = "§a§l[礦點哨站總覽] §f已佔領礦哨：§a" + _friendlyMine + "/" + _totalMine + " 座§f｜月台待運貨箱：§e" + _totalStock + " 箱§f｜主基地累計陸運入庫：§b" + _dep + " 箱§f（團隊精煉合金：§a" + _alloy + " 錠§f｜雙倍產能協議：" + _res2x + "§f）";
  let _tgt = _sb_pl || _sb_srv;
  _tgt.tell(_hdr);
  for (let _ri = 0; _ri < _rows.length; _ri++) {
    _tgt.tell("  " + _rows[_ri]);
  }
  _tgt.tell("§7提示：無遠端量子傳礦捷徑，所有礦點哨站產出之實體貨箱須由玩家駕駛卡車或 NPC 武裝護衛車隊沿 3D 戰備公路運抵主基地卸貨區入庫！");
  return { ok: true, friendly: _friendlyMine, total: _totalMine, stock: _totalStock, deposited: _dep };
}

function _sb_countPlayerItem(_sb_pl, _sb_itemId) {
  if (!_sb_pl || !_sb_pl.inventory || !_sb_itemId) return 0;
  let _canonItem = (typeof _sb_canonicalPoolItemId === "function") ? _sb_canonicalPoolItemId(String(_sb_itemId)) : String(_sb_itemId);
  let _tot = 0;
  try {
    let _inv = _sb_pl.inventory;
    for (let _s = 0; _s < 36; _s++) {
      let _st = _inv.getItem(_s);
      if (!_st || _st.isEmpty()) continue;
      let _sid = (typeof _sb_canonicalPoolItemId === "function") ? _sb_canonicalPoolItemId(String(_st.id)) : String(_st.id);
      if (_sid === _canonItem) {
        _tot += Number(_st.count);
      }
    }
    let _srv = _sb_pl.server;
    if (_srv) {
      if (typeof _sb_ae2CountItem === "function") {
        let _probe = Item.of(String(_sb_itemId), 1);
        if (_probe && !_probe.isEmpty()) {
          _tot += _sb_ae2CountItem(_srv.overworld(), _srv.persistentData, _probe);
        }
      }
    }
  } catch (_eCnt) {}
  return _tot;
}

function _sb_consumePlayerItem(_sb_pl, _sb_itemId, _sb_count) {
  let _rem = Math.floor(Number(_sb_count || 0));
  if (_rem <= 0) return true;
  if (!_sb_pl || !_sb_pl.inventory || _sb_countPlayerItem(_sb_pl, _sb_itemId) < _rem) return false;
  let _canonItemC = (typeof _sb_canonicalPoolItemId === "function") ? _sb_canonicalPoolItemId(String(_sb_itemId)) : String(_sb_itemId);
  try {
    let _inv = _sb_pl.inventory;
    for (let _s = 0; _s < 36 && _rem > 0; _s++) {
      let _st = _inv.getItem(_s);
      if (!_st || _st.isEmpty()) continue;
      let _sidC = (typeof _sb_canonicalPoolItemId === "function") ? _sb_canonicalPoolItemId(String(_st.id)) : String(_st.id);
      if (_sidC === _canonItemC) {
        let _take = Math.min(_rem, Number(_st.count));
        _st.shrink(_take);
        _rem -= _take;
      }
    }
    _inv.setChanged();
    if (_sb_pl.containerMenu) _sb_pl.containerMenu.broadcastChanges();
    if (_rem > 0 && _sb_pl.server) {
      let _srv = _sb_pl.server;
      if (typeof _sb_ae2ConsumeItem === "function") {
        let _probe = Item.of(String(_sb_itemId), 1);
        if (_probe && !_probe.isEmpty()) {
          _rem -= _sb_ae2ConsumeItem(_srv.overworld(), _srv.persistentData, _probe, _rem);
        }
      }
    }
    return (_rem <= 0);
  } catch (_eCon) {
    return false;
  }
}

function _sb_cmdOutpostFortify(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_opIdxOverride, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) {
    _sb_replyTarget(_sb_pl || _sb_srv, "§c[橋頭堡強化] 需於有效伺服器環境下執行。");
    return false;
  }
  if (typeof _sb_upgradeOutpostMain === "function") {
    let _resMain = _sb_upgradeOutpostMain(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_opIdxOverride, "cash", Boolean(_sb_force));
    return Boolean(_resMain && _resMain.ok);
  }
  let _ops = _sb_buildWarfrontOutpostList(_sb_p);
  let _best = null;
  if (_sb_opIdxOverride !== undefined && _sb_opIdxOverride !== null && Number(_sb_opIdxOverride) >= 0) {
    let _wantF = Number(_sb_opIdxOverride);
    for (let _fi = 0; _fi < _ops.length; _fi++) {
      if (_ops[_fi].idx === _wantF && _ops[_fi].owner === "friendly" && _sb_p.getBoolean("sb_wf_built_" + _ops[_fi].idx)) {
        _best = _ops[_fi];
        break;
      }
    }
  } else if (_sb_pl) {
    let _px = Number(_sb_pl.x), _pz = Number(_sb_pl.z);
    let _bestD2 = 28 * 28;
    for (let _i = 0; _i < _ops.length; _i++) {
      let _op = _ops[_i];
      if (_op.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _op.idx)) continue;
      let _dx = _px - _op.x, _dz = _pz - _op.z;
      let _d2 = _dx * _dx + _dz * _dz;
      if (_d2 <= _bestD2) { _bestD2 = _d2; _best = _op; }
    }
  }
  if (!_best) {
    if (_sb_pl) _sb_pl.tell("§e[橋頭堡強化] §f請靠近任一已奪取的我方前哨（28m 內）後再使用此指令強化橋頭碉堡！");
    return false;
  }
  if (_sb_p.getBoolean("sb_wf_fortified_" + _best.idx)) {
    if (_sb_pl) _sb_pl.tell("§a[橋頭堡強化] §f「" + _best.name + "」已完成橋頭堡現代化加固！");
    return false;
  }
  if (!_sb_force) {
    if (!_sb_pl) {
      _sb_replyTarget(_sb_srv, "§c[橋頭堡強化] 需由玩家於前哨旁執行。");
      return false;
    }
    let _cost = 30;
    try {
      let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      if (!_Bridge.chargePlayerCopper(_sb_pl, _cost)) {
        _sb_pl.tell("§c[信用幣不足] §f加固橋頭碉堡需 §e3 鐵幣 (30 銅)§f，目前持有 §7" + _VE.formatCoins(Number(_Bridge.queryPlayerCopper(_sb_pl))));
        return false;
      }
      _VE.sendHudSync(_sb_pl);
    } catch (_eFortC) {}
  }

  let _ox = _best.x, _oz = _best.z;
  let _oy = _sb_p.getInt("sb_wf_y_" + _best.idx) || _sb_findSurfaceY(_sb_lvl, _ox, _oz);
  let _corners = [[-6, -6], [6, -6], [-6, 6], [6, 6]];
  for (let _ci = 0; _ci < _corners.length; _ci++) {
    let _cx0 = _ox + _corners[_ci][0], _cz0 = _oz + _corners[_ci][1];
    for (let _dy = 0; _dy <= 3; _dy++) {
      _sb_safeSetBlock(_sb_lvl, _cx0, _oy + _dy, _cz0, "factory_blocks:large_plating", "superbwarfare:steel_block");
    }
    _sb_safeSetBlock(_sb_lvl, _cx0, _oy + 4, _cz0, "mcwlights:double_street_lamp", "minecraft:sea_lantern");
  }
  for (let _d = -5; _d <= 5; _d++) {
    if (Math.abs(_d) <= 1) continue;
    _sb_safeSetBlock(_sb_lvl, _ox + _d, _oy, _oz - 6, "chipped:bolted_gray_concrete", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _ox + _d, _oy, _oz + 6, "chipped:bolted_gray_concrete", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _ox - 6, _oy, _oz + _d, "chipped:bolted_gray_concrete", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _ox + 6, _oy, _oz + _d, "chipped:bolted_gray_concrete", "minecraft:polished_deepslate");
    if (Math.abs(_d) % 2 === 0) {
      _sb_safeSetBlock(_sb_lvl, _ox + _d, _oy + 1, _oz - 6, "factory_blocks:hazard", "superbwarfare:sandbag");
      _sb_safeSetBlock(_sb_lvl, _ox + _d, _oy + 1, _oz + 6, "factory_blocks:hazard", "superbwarfare:sandbag");
    }
  }
  _sb_p.putBoolean("sb_wf_fortified_" + _best.idx, true);
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _ox + " " + (_oy + 1) + " " + _oz + " 1.0 1.0");
  let _whoFort = _sb_pl ? String(_sb_pl.scoreboardName) : "指揮部";
  _sb_srv.tell("§b§l[橋頭堡落成] §f" + _whoFort + " 耗資 3 鐵幣於「§e" + _best.name + "§f」構築了鋼鐵裝甲橋頭碉堡與高桿探照燈！");
  return true;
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
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _py, _wz, Math.abs(_dx) === _rad || Math.abs(_dz) === _rad, 0);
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
          _sb_lvl.getBlock(_px + _dx, _py - 1, _pz + _dz).set("minecraft:polished_deepslate");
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
      if (Math.abs(_wz) >= 3) _sb_lvl.getBlock(_px, _py, _pz + _wz).set("minecraft:deepslate_tiles");
    }
    _sb_lvl.getBlock(_px - 4, _py, _pz).set("minecraft:campfire");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 2, _py, _pz - 1, "south", _sb_f.loot);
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
            let _blk = (_wy === 1 && Math.abs(_dx) <= 2 && Math.abs(_dz) <= 2) ? "minecraft:iron_bars" : "securitycraft:reinforced_deepslate_bricks";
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
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px, _py, _pz - 2, "south", _sb_f.loot);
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
    _sb_lvl.getBlock(_px, _py, _pz).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_px, _py + 1, _pz).set("oritech:ceiling_light");
    _sb_lvl.getBlock(_px + 1, _py, _pz).set("minecraft:iron_bars");
    _sb_lvl.getBlock(_px - 1, _py, _pz).set("minecraft:iron_bars");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px, _py, _pz - 4, "south", _sb_f.loot);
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
        _sb_lvl.getBlock(_px + _bx, _py, _pz + _bz).set("minecraft:polished_blackstone_bricks");
      }
    }
    _sb_lvl.getBlock(_px, _py + 1, _pz).set("minecraft:polished_blackstone_bricks");
    _sb_lvl.getBlock(_px, _py + 2, _pz).set("minecraft:polished_blackstone_bricks");
    _sb_lvl.getBlock(_px - 1, _py + 2, _pz).set("minecraft:polished_blackstone_bricks");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px - 4, _py, _pz + 4, "north", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 4, _py, _pz + 4, "north", _sb_f.loot);
  } else if (_sb_f.id === "POI_5_VAULT") {
    for (let _dx = -8; _dx <= 8; _dx++) {
      for (let _dz = -8; _dz <= 8; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        if (_r === 8 && Math.abs(_dx) > 2 && Math.abs(_dz) > 2) {
          _sb_lvl.getBlock(_px + _dx, _py, _pz + _dz).set("spikyspikes:diamond_spike");
        } else if (_r === 6) {
          if (_dz === 6 && Math.abs(_dx) <= 1) continue;
          for (let _wy = 0; _wy <= 3; _wy++) {
            _sb_lvl.getBlock(_px + _dx, _py + _wy, _pz + _dz).set((_wy === 0) ? "minecraft:polished_blackstone_bricks" : "securitycraft:reinforced_deepslate_bricks");
          }
        } else if (_r <= 5) {
          _sb_lvl.getBlock(_px + _dx, _py - 1, _pz + _dz).set("ae2:sky_stone_brick");
          _sb_lvl.getBlock(_px + _dx, _py + 3, _pz + _dz).set((_dx === 0 && _dz === 0) ? "minecraft:sea_lantern" : "securitycraft:reinforced_deepslate_bricks");
        }
      }
    }
    _sb_lvl.getBlock(_px, _py, _pz).set("minecraft:deepslate_tiles");
    _sb_lvl.getBlock(_px, _py + 1, _pz).set("minecraft:deepslate_tiles");
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px - 3, _py, _pz - 3, "south", _sb_f.loot);
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px + 3, _py, _pz + 3, "north", _sb_f.loot);
  } else if (_sb_f.id === "POI_6_RADAR") {
    for (let _dx = -7; _dx <= 7; _dx++) {
      for (let _dz = -7; _dz <= 7; _dz++) {
        let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
        _sb_lvl.getBlock(_px + _dx, _py - 1, _pz + _dz).set("minecraft:deepslate_tiles");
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
    _sb_placePoiChest(_sb_srv, _sb_lvl, _px, _py, _pz + 4, "north", _sb_f.loot);
  }

  _sb_spawnFeatureGuards(_sb_lvl, _sb_p, _px, _py, _pz, _sb_f.guards, ["sb_poi_guard", "sb_poi_" + _sb_f.id]);
  return _py;
}

function _sb_tickWorldFeatures(_sb_srv, _sb_overworld, _sb_p) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  // One-time wall-ring seal for compounds built before the perimeter seal existed
  if (_sb_p.getInt("sb_wall_seal_ver") < 1 && _sb_p.contains("sb_base_polygon_json") && typeof _sb_sealBasePerimeter === "function") {
    let _cxS = _sb_p.getInt("sb_core_x");
    let _czS = _sb_p.getInt("sb_core_z");
    let _plsS = _sb_srv.players;
    let _nearBase = false;
    for (let _ps = 0; _plsS && _ps < _plsS.size(); _ps++) {
      let _plS = _plsS.get(_ps);
      if (_plS && Math.pow(Number(_plS.x) - _cxS, 2) + Math.pow(Number(_plS.z) - _czS, 2) <= 176 * 176) { _nearBase = true; break; }
    }
    if (_nearBase) {
      try {
        let _sealed = _sb_sealBasePerimeter(_sb_overworld, _sb_p);
        if (_sealed >= 0) _sb_p.putInt("sb_wall_seal_ver", 1);
      } catch (_eSealMig) {
        console.warn("[StarfallBastion] perimeter seal migration error: " + _eSealMig);
      }
    }
  }
  let _Store = null;
  try { _Store = _sb_cls("com.starfall.bridge.StarfallWarfrontStore"); } catch (_eSt) {}
  if (_Store && Number(_Store.getPhase()) < 1) return;

  let _sb_players = _sb_srv.players;
  if (!_sb_players || _sb_players.size() === 0) return;
  let _sb_changed = false;

  if (_Store) {
    try {
      let _rawT = String(_Store.getTopologyJson() || "");
      if (_rawT && _rawT.charAt(0) === "{") {
        let _topo = JSON.parse(_rawT);
        if (_topo && Array.isArray(_topo.pois)) {
          let _topoDirty = false;
          for (let _pi = 0; _pi < _topo.pois.length; _pi++) {
            let _poi = _topo.pois[_pi];
            if (!_poi) continue;
            let _px = Math.round(Number(_poi.x || 0));
            let _pz = Math.round(Number(_poi.z || 0));
            let _py = Math.round(Number(_poi.y || 64));
            let _nearP = false;
            for (let _pj = 0; _pj < _sb_players.size(); _pj++) {
              let _pl = _sb_players.get(_pj);
              if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
              if ((Math.pow(Number(_pl.x) - _px, 2) + Math.pow(Number(_pl.z) - _pz, 2)) <= (144 * 144)) {
                _nearP = true;
                break;
              }
            }
            if (_sb_isFlankPoiInsideHq(_sb_p, _poi)) {
              let _wasBuilt = Boolean(_poi.built || _sb_p.getBoolean("sb_flank_poi_built_" + _poi.id));
              if (!_wasBuilt) {
                _poi._sbDrop = true;
                _topoDirty = true;
              } else if (_nearP) {
                _sb_purgeFlankPoiInsideBase(_sb_srv, _sb_overworld, _sb_p, _poi);
                _poi._sbDrop = true;
                _topoDirty = true;
                _sb_changed = true;
              }
              continue;
            }
            if (!_poi.built && !_sb_p.getBoolean("sb_flank_poi_built_" + _poi.id) && _nearP) {
              if (_sb_materializeFlankPoiAt(_sb_srv, _sb_overworld, _sb_p, _poi)) {
                _topoDirty = true;
                _sb_changed = true;
              }
            } else if ((_poi.built || _sb_p.getBoolean("sb_flank_poi_built_" + _poi.id)) && !_poi.cleared && !_sb_p.getBoolean("sb_poi_cleared_" + _poi.id)) {
              let _closeP = false;
              for (let _pj2 = 0; _pj2 < _sb_players.size(); _pj2++) {
                let _pl2 = _sb_players.get(_pj2);
                if (!_pl2 || _pl2.isSpectator() || String(_pl2.level.dimension) !== "minecraft:overworld") continue;
                if ((Math.pow(Number(_pl2.x) - _px, 2) + Math.pow(Number(_pl2.z) - _pz, 2)) <= (16 * 16)) {
                  _closeP = true;
                  break;
                }
              }
              if (_closeP) {
                try {
                  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
                  let _ents = _sb_overworld.getEntitiesWithin(new _AABB(_px - 28, _py - 12, _pz - 28, _px + 28, _py + 24, _pz + 28));
                  let _aliveG = 0;
                  let _tag = "sb_poi_" + String(_poi.id);
                  for (let _ei = 0; _ei < _ents.size(); _ei++) {
                    let _ent = _ents.get(_ei);
                    if (_ent && _ent.isAlive() && _ent.tags && _ent.tags.contains(_tag)) _aliveG++;
                  }
                  if (_aliveG === 0) {
                    _poi.cleared = true;
                    _sb_p.putBoolean("sb_poi_cleared_" + _poi.id, true);
                    _sb_srv.tell("§a[側翼探索完成] §f小隊已肅清「§e" + String(_poi.name || _poi.id) + "§f」！");
                    _topoDirty = true;
                    _sb_changed = true;
                  }
                } catch (_eClrP) {}
              }
            }
          }
          if (_topoDirty) {
            _topo.pois = _topo.pois.filter(function (_q) { return _q && !_q._sbDrop; });
            _Store.setTopologyJsonAndFlush(_sb_overworld, JSON.stringify(_topo));
          }
        }
      }
    } catch (_ePoiTop) {}
  }

  if (_sb_changed && typeof _sb_syncWorldWaypoints === "function") {
    _sb_syncWorldWaypoints(_sb_srv, _sb_p, null);
  }
}

