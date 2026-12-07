// Starfall Bastion Module: Mining Rigs, Resource Clusters (R1-R3) & Strategic POIs
// Loaded alphabetically after starfall_bastion_core.js.

var _SB_WORLD_FEATURES = [
  // T1/T2 Ring 1: Safe Outer Starter Clusters (94-112m, clear of Lv5 60m walls & +-68 inner ores)
  { id: "R1_N", kind: "ore_r1", tierNum: 1, x: 0, z: -96, name: "T1 北區鐵煤礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_iron", nodeB: "oritech:resource_node_coal", oreA: "minecraft:iron_ore", oreB: "minecraft:coal_ore" },
  { id: "R1_NE", kind: "ore_r1", tierNum: 1, x: 94, z: -94, name: "T1 東北銅煤礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_copper", nodeB: "oritech:resource_node_coal", oreA: "minecraft:copper_ore", oreB: "minecraft:coal_ore" },
  { id: "R1_E", kind: "ore_r1", tierNum: 1, x: 102, z: 8, name: "T1 東區鐵銅礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_iron", nodeB: "oritech:resource_node_copper", oreA: "minecraft:iron_ore", oreB: "minecraft:copper_ore" },
  { id: "R1_SE", kind: "ore_r1", tierNum: 2, x: 96, z: 98, name: "T2 東南紅石鐵礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_redstone", nodeB: "oritech:resource_node_iron", oreA: "minecraft:redstone_ore", oreB: "minecraft:iron_ore" },
  { id: "R1_S", kind: "ore_r1", tierNum: 1, x: -8, z: 102, name: "T1 南區煤銅礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_coal", nodeB: "oritech:resource_node_copper", oreA: "minecraft:coal_ore", oreB: "minecraft:copper_ore" },
  { id: "R1_SW", kind: "ore_r1", tierNum: 2, x: -98, z: 96, name: "T2 西南青金銅礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_lapis", nodeB: "oritech:resource_node_copper", oreA: "minecraft:lapis_ore", oreB: "minecraft:copper_ore" },
  { id: "R1_W", kind: "ore_r1", tierNum: 1, x: -104, z: -8, name: "T1 西區銅煤礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_copper", nodeB: "oritech:resource_node_coal", oreA: "minecraft:copper_ore", oreB: "minecraft:coal_ore" },
  { id: "R1_NW", kind: "ore_r1", tierNum: 2, x: -96, z: -98, name: "T2 西北紅石鐵礦點", symbol: "礦", color: "GREEN", vis: "LOCAL", nodeA: "oritech:resource_node_redstone", nodeB: "oritech:resource_node_iron", oreA: "minecraft:redstone_ore", oreB: "minecraft:iron_ore" },

  // T2-T4 Mid/Outer Ore Nodes (165-395m; T2 Gold/Redstone, T3 Nickel, T4 Diamond/Uranium)
  { id: "R2_NNE", kind: "ore_r2", tierNum: 2, x: 88, z: -158, name: "T2 金銅近郊礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_gold", nodeB: "oritech:resource_node_copper", ores: ["minecraft:gold_ore", "minecraft:copper_ore", "minecraft:iron_ore"], guards: ["undead_revamp2:thehunter", "undead_revamp2:thespitter", "minecraft:skeleton"] },
  { id: "R2_SSW", kind: "ore_r2", tierNum: 2, x: -96, z: 162, name: "T2 紅石石英礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_redstone", nodeB: "oritech:resource_node_gold", ores: ["minecraft:nether_quartz_ore", "minecraft:deepslate_redstone_ore", "minecraft:gold_ore"], guards: ["undead_revamp2:thesmoker", "minecraft:skeleton", "minecraft:zombie"] },
  { id: "R2_ENE", kind: "ore_r2", tierNum: 3, x: 208, z: -92, name: "T3 鎳鐵軍工礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_iron", ores: ["oritech:nickel_ore", "oritech:deepslate_nickel_ore", "minecraft:iron_ore"], guards: ["undead_revamp2:bomber", "undead_revamp2:neocrorines", "undead_revamp2:neocrorines"] },
  { id: "R2_SSE", kind: "ore_r2", tierNum: 3, x: 112, z: 218, name: "T3 銅鎳合金礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_copper", ores: ["oritech:nickel_ore", "minecraft:copper_ore"], guards: ["undead_revamp2:thespitter", "undead_revamp2:thelurker", "undead_revamp2:thelurker"] },
  { id: "R2_WSW", kind: "ore_r2", tierNum: 3, x: -224, z: 84, name: "T3 鎳銅電能礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_copper", ores: ["oritech:deepslate_nickel_ore", "minecraft:copper_ore"], guards: ["undead_revamp2:bigsucker", "undead_revamp2:clogger", "undead_revamp2:clogger"] },
  { id: "R2_WNW", kind: "ore_r2", tierNum: 3, x: -212, z: -108, name: "T3 鎳金裝甲礦場", symbol: "工", color: "YELLOW", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_nickel", nodeB: "oritech:resource_node_gold", ores: ["oritech:deepslate_nickel_ore", "minecraft:deepslate_gold_ore", "minecraft:iron_ore"], guards: ["undead_revamp2:theheavy", "undead_revamp2:thespitter"] },
  { id: "R2_ESE", kind: "ore_r2", tierNum: 4, x: 330, z: 120, name: "T4 鑽鎳高能礦場", symbol: "鑽", color: "AQUA", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_diamond", nodeB: "oritech:resource_node_nickel", ores: ["minecraft:deepslate_diamond_ore", "oritech:deepslate_nickel_ore"], guards: ["undead_revamp2:theheavy", "undead_revamp2:thehunter", "undead_revamp2:thehunter"] },
  { id: "R2_NNW", kind: "ore_r2", tierNum: 4, x: -140, z: -340, name: "T4 鈾鎳核能礦場", symbol: "鈾", color: "AQUA", vis: "WORLD_MAP_LOCAL", nodeA: "oritech:resource_node_uranium", nodeB: "oritech:resource_node_nickel", ores: ["oritech:deepslate_uranium_ore", "oritech:deepslate_nickel_ore", "minecraft:deepslate_diamond_ore"], guards: ["mutantmonsters:mutant_creeper", "undead_revamp2:thehunter", "undead_revamp2:thehunter"] },

  // T5 Ring 3: 6 Platinum & Rare Resource Craters (462-566m)
  { id: "R3_N", kind: "ore_r3", tierNum: 5, x: -42, z: -460, name: "T5 北境賽特斯鉑坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: true, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_diamond", ores: ["oritech:deepslate_platinum_ore", "minecraft:nether_quartz_ore", "minecraft:deepslate_diamond_ore"], guards: ["mutantmonsters:mutant_enderman", "undead_revamp2:theimmortal", "undead_revamp2:theimmortal", "undead_revamp2:thespitter"] },
  { id: "R3_ENE", kind: "ore_r3", tierNum: 5, x: 435, z: -195, name: "T5 東北核能鈾鉑坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: false, nodeA: "oritech:resource_node_uranium", nodeB: "oritech:resource_node_platinum", ores: ["oritech:deepslate_uranium_ore", "oritech:deepslate_platinum_ore"], guards: ["mutantmonsters:mutant_creeper", "undead_revamp2:theheavy", "undead_revamp2:bomber", "undead_revamp2:bomber"] },
  { id: "R3_SE", kind: "ore_r3", tierNum: 5, x: 395, z: 385, name: "T5 東南遠古鉑金坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: false, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_diamond", ores: ["oritech:deepslate_platinum_ore", "minecraft:ancient_debris", "minecraft:deepslate_diamond_ore"], guards: ["mutantmonsters:mutant_zombie", "undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:thehorrors"] },
  { id: "R3_S", kind: "ore_r3", tierNum: 5, x: -65, z: 525, name: "T5 南境鉑鎳戰略坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: false, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_nickel", ores: ["oritech:deepslate_platinum_ore", "oritech:deepslate_nickel_ore", "minecraft:deepslate_redstone_ore"], guards: ["mutantmonsters:mutant_skeleton", "undead_revamp2:thebeartamer", "undead_revamp2:thehunter", "undead_revamp2:thehunter"] },
  { id: "R3_WSW", kind: "ore_r3", tierNum: 5, x: -485, z: 180, name: "T5 西南重裝鉑鐵坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: false, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_iron", ores: ["oritech:deepslate_platinum_ore", "minecraft:deepslate_gold_ore", "minecraft:deepslate_iron_ore"], guards: ["mutantmonsters:mutant_zombie", "undead_revamp2:bigsucker", "undead_revamp2:theheavy", "undead_revamp2:theheavy"] },
  { id: "R3_NW", kind: "ore_r3", tierNum: 5, x: -410, z: -390, name: "T5 西北完美鉑金坑", symbol: "稀", color: "PURPLE", vis: "WORLD_MAP_GLOBAL", ae2: true, nodeA: "oritech:resource_node_platinum", nodeB: "oritech:resource_node_platinum", ores: ["oritech:deepslate_platinum_ore", "minecraft:ancient_debris"], guards: ["mutantmonsters:mutant_enderman", "mutantmonsters:mutant_skeleton", "undead_revamp2:lechery", "undead_revamp2:lechery"] },

  // 6 High-Value Handcrafted Strategic POIs (298-1058m)
  { id: "POI_1_AIRLIFT", kind: "pois", x: 230, z: -190, name: "空運殘骸 [T2]", clearedName: "✓ 空運殘骸 (已探索)", symbol: "資", color: "GOLD", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t2_airlift", guards: ["undead_revamp2:thehunter", "undead_revamp2:thehunter", "undead_revamp2:thehunter", "undead_revamp2:thespitter", "undead_revamp2:thespitter", "undead_revamp2:bomber"] },
  { id: "POI_2_BUNKER", kind: "pois", x: -255, z: 165, name: "前沿軍械地堡 [T2]", clearedName: "✓ 前沿軍械地堡 (已探索)", symbol: "資", color: "GOLD", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t2_armory", guards: ["undead_revamp2:theheavy", "undead_revamp2:neocrorines", "undead_revamp2:neocrorines", "minecraft:skeleton", "minecraft:skeleton", "undead_revamp2:clogger"] },
  { id: "POI_3_ORITECH", kind: "pois", x: -185, z: -455, name: "廢棄科研站 [T3]", clearedName: "✓ 廢棄科研站 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t3_oritech_lab", guards: ["mutantmonsters:mutant_creeper", "mutantmonsters:mutant_enderman", "undead_revamp2:thespectre", "undead_revamp2:thespectre", "undead_revamp2:thesmoker", "undead_revamp2:thesmoker"] },
  { id: "POI_4_ARTILLERY", kind: "pois", x: 490, z: 110, name: "遺棄重砲陣地 [T3]", clearedName: "✓ 遺棄重砲陣地 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t3_artillery", guards: ["mutantmonsters:mutant_skeleton", "undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:bomber", "undead_revamp2:bomber", "undead_revamp2:thespitter"] },
  { id: "POI_5_VAULT", kind: "pois", x: -465, z: 435, name: "封鎖金庫 [T4]", clearedName: "✓ 封鎖金庫 (已探索)", symbol: "險", color: "PURPLE", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t4_vault", guards: ["mutantmonsters:mutant_zombie", "mutantmonsters:mutant_skeleton", "undead_revamp2:theimmortal", "undead_revamp2:theimmortal", "undead_revamp2:thehorrors", "undead_revamp2:thehorrors", "undead_revamp2:bigsucker"] },
  { id: "POI_6_RADAR", kind: "pois", x: 748, z: 748, name: "雷達前哨 [FOB]", clearedName: "✓ 雷達前哨 (已探索)", symbol: "哨", color: "AQUA", vis: "GLOBAL", loot: "starfall_bastion:chests/poi_t4_citadel_fob", guards: ["mutantmonsters:mutant_zombie", "mutantmonsters:mutant_enderman", "undead_revamp2:theheavy", "undead_revamp2:theheavy", "undead_revamp2:thebeartamer", "undead_revamp2:thebeartamer", "minecraft:blaze", "minecraft:blaze"] }
];

function _sb_placePoiChest(_sb_srv, _sb_lvl, _sb_x, _sb_y, _sb_z, _sb_facing, _sb_lootTableId) {
  let _sb_blkId = "minecraft:chest";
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
  let _srv = _sb_lvl ? _sb_lvl.server : null;
  if (_srv) {
    _srv.runCommandSilent("forceload add " + (_sb_cx - 124) + " " + (_sb_cz - 124) + " " + (_sb_cx + 124) + " " + (_sb_cz + 124));
  }
  let _innerSpecs = [
    { id: "INNER_NW", dx: -68, dz: -68, nA: "oritech:resource_node_iron", nB: "oritech:resource_node_coal", oA: "minecraft:iron_ore", oB: "minecraft:coal_ore" },
    { id: "INNER_NE", dx: 68, dz: -68, nA: "oritech:resource_node_copper", nB: "oritech:resource_node_coal", oA: "minecraft:copper_ore", oB: "minecraft:coal_ore" },
    { id: "INNER_SW", dx: -68, dz: 68, nA: "oritech:resource_node_copper", nB: "oritech:resource_node_iron", oA: "minecraft:copper_ore", oB: "minecraft:iron_ore" },
    { id: "INNER_SE", dx: 68, dz: 68, nA: "oritech:resource_node_iron", nB: "oritech:resource_node_coal", oA: "minecraft:iron_ore", oB: "minecraft:coal_ore" }
  ];
  for (let _ii = 0; _ii < _innerSpecs.length; _ii++) {
    let _is = _innerSpecs[_ii];
    let _ix = _sb_cx + _is.dx;
    let _iz = _sb_cz + _is.dz;
    let _sVals = [];
    for (let _gx = -3; _gx <= 3; _gx += 3) {
      for (let _gz = -3; _gz <= 3; _gz += 3) {
        let _pf = _sb_sampleTerrainProfile(_sb_lvl, _ix + _gx, _iz + _gz);
        if (_pf && !_pf.isWater && isFinite(Number(_pf.groundY))) _sVals.push(Number(_pf.groundY));
      }
    }
    let _targetInnerY = _sb_cy;
    if (_sVals.length > 0) {
      _sVals.sort((a, b) => a - b);
      let _medI = Math.round(_sVals[Math.floor(_sVals.length / 2)]);
      _targetInnerY = Math.max(Math.max(60, _sb_cy - 3), Math.min(_sb_cy + 4, _medI));
    }
    let _placedY = _sb_placeSurfaceVein(_sb_lvl, _ix, _iz, _is.nA, _is.nB, _is.oA, _is.oB, 3, _targetInnerY);
    if (_sb_p) _sb_p.putInt("sb_wfy_" + _is.id, _placedY);
  }

  // Ring 1: 8 Safe Outer Starter Clusters (94-112m) built immediately at world boot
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
  if (_srv) {
    _srv.runCommandSilent("forceload remove " + (_sb_cx - 124) + " " + (_sb_cz - 124) + " " + (_sb_cx + 124) + " " + (_sb_cz + 124));
    if (_sb_p && _sb_p.getBoolean("sb_core_built")) {
      _srv.runCommandSilent("forceload add " + (_sb_cx - 24) + " " + (_sb_cz - 24) + " " + (_sb_cx + 24) + " " + (_sb_cz + 24));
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
  if (_id === "oritech:resource_node_lapis") return "minecraft:lapis_lazuli";
  return "minecraft:raw_iron";
}

function _sb_getAllOreNodes(_sb_p) {
  let _cx = _sb_p ? _sb_p.getInt("sb_core_x") : 0;
  let _cy = _sb_p ? _sb_p.getInt("sb_core_y") : 64;
  let _cz = _sb_p ? _sb_p.getInt("sb_core_z") : 0;
  let _innerY = function (_iid) {
    return (_sb_p && _sb_p.contains("sb_wfy_" + _iid)) ? _sb_p.getInt("sb_wfy_" + _iid) : _cy;
  };
  let _nodes = [
    { id: "INNER_NW", x: _cx - 68, z: _cz - 68, name: "T1 基地西北 鐵煤礦點", tier: "inner", tierNum: 1, outputs: ["minecraft:raw_iron", "minecraft:coal"], defaultY: _innerY("INNER_NW"), feature: null },
    { id: "INNER_NE", x: _cx + 68, z: _cz - 68, name: "T1 基地東北 銅煤礦點", tier: "inner", tierNum: 1, outputs: ["minecraft:raw_copper", "minecraft:coal"], defaultY: _innerY("INNER_NE"), feature: null },
    { id: "INNER_SW", x: _cx - 68, z: _cz + 68, name: "T1 基地西南 銅鐵礦點", tier: "inner", tierNum: 1, outputs: ["minecraft:raw_copper", "minecraft:raw_iron"], defaultY: _innerY("INNER_SW"), feature: null },
    { id: "INNER_SE", x: _cx + 68, z: _cz + 68, name: "T1 基地東南 鐵煤礦點", tier: "inner", tierNum: 1, outputs: ["minecraft:raw_iron", "minecraft:coal"], defaultY: _innerY("INNER_SE"), feature: null }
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
      tierNum: Number(_f.tierNum || (_f.kind === "ore_r3" ? 5 : (_f.kind === "ore_r2" ? 3 : 1))),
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
    1: { lv: 1, name: "簡易泵壓鑽機", intervalTicks: 600, amount: 1, machineBlock: "oritech:pump_block", accentBlock: "minecraft:iron_bars", topBlock: "minecraft:sea_lantern", costCopper: 10, matId: null, matCnt: 0, matLabel: "無", matShort: "無" },
    2: { lv: 2, name: "工業粉碎鑽機", intervalTicks: 440, amount: 2, machineBlock: "oritech:pulverizer_block", accentBlock: "minecraft:copper_block", topBlock: "minecraft:redstone_lamp", costCopper: 30, matId: "minecraft:iron_ingot", matCnt: 8, matLabel: "鐵錠×8", matShort: "鐵錠" },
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
  try { _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy"); } catch (_eVe) {}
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

function _sb_insertIntoBarrel(_sb_lvl, _sb_bx, _sb_by, _sb_bz, _sb_itemId, _sb_count) {
  let _rem = Math.floor(Number(_sb_count || 0));
  if (_rem <= 0 || !_sb_lvl) return 0;
  try {
    let _BlockPos = _sb_cls("net.minecraft.core.BlockPos");
    let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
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
  let _p = _sb_srv ? _sb_srv.persistentData : null;
  let _nid = _sb_node ? String(_sb_node.id) : (_sb_rx + "_" + _sb_rz);
  // M3: Place bespoke 3D open-pit gantry mine archetype centered on mine_ore_pit_center [11,1,14]
  let _ox = Math.floor(_sb_rx - 11);
  let _oy = Math.floor(_sb_ry - 1);
  let _oz = Math.floor(_sb_rz - 14);
  let _dockX = _ox + 27;
  let _dockY = _oy + 7;
  let _dockZ = _oz + 14;
  if (_p) {
    _p.putInt("sb_rig_dock_x_" + _nid, _dockX);
    _p.putInt("sb_rig_dock_y_" + _nid, _dockY);
    _p.putInt("sb_rig_dock_z_" + _nid, _dockZ);
    if (!_p.getBoolean("sb_rig_gantry_built_" + _nid)) {
      if (typeof _sb_relocateNpcsBeforeBuild === "function") {
        try {
          _sb_relocateNpcsBeforeBuild(_sb_lvl, _ox - 1, _oy - 1, _oz - 1, _ox + 34, _oy + 23, _oz + 30, null);
        } catch (_eReloc) {}
      }
      if (typeof _sb_placeArchTemplate === "function") {
        try {
          let _placedArch = _sb_placeArchTemplate(_sb_srv, _sb_lvl, _p, "archetypes/open_pit_gantry_mine", _ox, _oy, _oz, "none", "mine_" + _nid, true);
          if (_placedArch) {
            _p.putBoolean("sb_rig_gantry_built_" + _nid, true);
          }
        } catch (_eArch) {}
      }
    }
  }
  try {
    let _MechCtrl = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
    if (_MechCtrl) {
      _MechCtrl.registerMechanismBox(
        _sb_lvl,
        "mine_gantry_" + _nid,
        String(_MechCtrl.KIND_B1_GANTRY_CRANE),
        _ox + 20, _oy + 8, _oz + 10,
        _ox + 31, _oy + 16, _oz + 18
      );
    }
  } catch (_eMechReg) {}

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
  try { _BridgeCls = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge"); } catch (_eBr) {}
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

function _sb_spawnMinerPhysicalCrate(_sb_overworld, _sb_p, _n, _rx, _ry, _rz) {
  let _nid = String(_n.id);
  let _dockX = _sb_p.contains("sb_rig_dock_x_" + _nid) ? _sb_p.getInt("sb_rig_dock_x_" + _nid) : (_rx + 2);
  let _dockY = _sb_p.contains("sb_rig_dock_y_" + _nid) ? _sb_p.getInt("sb_rig_dock_y_" + _nid) : _ry;
  let _dockZ = _sb_p.contains("sb_rig_dock_z_" + _nid) ? _sb_p.getInt("sb_rig_dock_z_" + _nid) : _rz;
  let _BlockPos = _sb_cls("net.minecraft.core.BlockPos");
  let _placed = false;
  try {
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallLogisticsBridge");
    if (_Bridge) {
      let _offsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]];
      for (let _oi = 0; _oi < _offsets.length; _oi++) {
        let _cx = _dockX + _offsets[_oi][0];
        let _cz = _dockZ + _offsets[_oi][1];
        let _curId = String(_sb_overworld.getBlock(_cx, _dockY, _cz).id);
        if (_curId === "minecraft:air" || _curId === "minecraft:cave_air" || _curId === "minecraft:short_grass") {
          if (_Bridge.placeCrateBlock(_sb_overworld, new _BlockPos(_cx, _dockY, _cz), "starfall_bastion:refined_alloy_crate")) {
            _placed = true;
            break;
          }
        }
      }
      if (!_placed) {
        // Check if waiting crates at dock are below cap (<= 6 items nearby) before dropping protected item
        let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
        let _ItemEnt = _sb_cls("net.minecraft.world.entity.item.ItemEntity");
        let _nearbyItems = _sb_overworld.getEntitiesOfClass(_ItemEnt, new _AABB(_dockX - 3, _dockY - 2, _dockZ - 3, _dockX + 4, _dockY + 4, _dockZ + 4));
        if (_nearbyItems.size() < 6) {
          _Bridge.spawnProtectedCrateItem(_sb_overworld, _dockX + 0.5, _dockY + 0.35, _dockZ + 0.5, "starfall_bastion:refined_alloy_crate");
          _placed = true;
        }
      }
    }
  } catch (_eSpCr) {}
  if (_placed) {
    _sb_p.putInt("sb_rig_crates_emitted_" + _nid, _sb_p.getInt("sb_rig_crates_emitted_" + _nid) + 1);
    try {
      let _MechCtrl = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
      if (_MechCtrl) {
        _MechCtrl.triggerGantryCrane(_sb_overworld, "mine_gantry_" + _nid, true);
        let _activeNow = _sb_p.contains("sb_m3_active_ticks") ? Number(_sb_p.getLong("sb_m3_active_ticks")) : Number(_sb_overworld && _sb_overworld.server ? _sb_overworld.server.tickCount : 0);
        _sb_p.putInt("sb_rig_gantry_active_until_" + _nid, _activeNow + 80);
      }
    } catch (_eTrg) {}
  }
  return _placed;
}

function _sb_tickMiningRigs(_sb_srv, _sb_overworld, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_overworld || !_sb_p) return;
  // M3: Zero-player / AFK / tactical pause freeze
  if (_sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_afk_paused") || _sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_victory")) return;
  let _BlockPos = _sb_cls("net.minecraft.core.BlockPos");
  let _powerLv = Math.max(0, _sb_p.getInt("sb_power_lv"));
  let _powerOnline = (_powerLv >= 1 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _activeNowTick = _sb_p.contains("sb_m3_active_ticks") ? Number(_sb_p.getLong("sb_m3_active_ticks")) : Number(_sb_tick || 0);
  let _nodes = _sb_getAllOreNodes(_sb_p);
  for (let _i = 0; _i < _nodes.length; _i++) {
    let _n = _nodes[_i];
    let _lv = _sb_p.getInt("sb_rig_lv_" + _n.id);
    if (_lv <= 0) continue;
    let _rx = _sb_p.getInt("sb_rig_x_" + _n.id);
    let _ry = _sb_p.getInt("sb_rig_y_" + _n.id);
    let _rz = _sb_p.getInt("sb_rig_z_" + _n.id);

    // Auto-release gantry crane animation once active window expires
    let _gUntil = _sb_p.getInt("sb_rig_gantry_active_until_" + _n.id);
    if (_gUntil > 0 && _activeNowTick >= _gUntil) {
      _sb_p.putInt("sb_rig_gantry_active_until_" + _n.id, 0);
      try {
        let _MechCtrlOff = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
        if (_MechCtrlOff) _MechCtrlOff.triggerGantryCrane(_sb_overworld, "mine_gantry_" + _n.id, false);
      } catch (_eOff) {}
    }

    let _isLoaded = true;
    try {
      _isLoaded = _sb_overworld.isLoaded(new _BlockPos(_rx, _ry, _rz));
    } catch (_eLd) { _isLoaded = false; }

    let _spec = _sb_getMinerTierSpec(_lv);
    let _mult = (_powerOnline && _powerLv >= _lv) ? 0.75 : (_powerOnline ? 0.85 : 1.0);
    let _effInt = Math.max(60, Math.round(_spec.intervalTicks * _mult));
    let _last = _sb_p.getInt("sb_rig_last_" + _n.id);
    if (_last > _sb_tick) {
      _last = _sb_tick;
      _sb_p.putInt("sb_rig_last_" + _n.id, _last);
    }
    if ((_sb_tick - _last) < _effInt) continue;
    _sb_p.putInt("sb_rig_last_" + _n.id, _sb_tick);

    let _resMult = _sb_p.getBoolean("sb_res_miner_double") ? 2 : 1;
    let _effAmount = _spec.amount * _resMult;

    // Hybrid chunk simulation: accumulate unloaded mine output into buffer (cap 128) without chunk-loading
    if (!_isLoaded) {
      let _buf = _sb_p.getInt("sb_rig_unloaded_buf_" + _n.id);
      if (_buf < 128) {
        _sb_p.putInt("sb_rig_unloaded_buf_" + _n.id, Math.min(128, _buf + _effAmount));
      }
      continue;
    }

    // Flush unloaded buffer once chunk loads
    let _pendingBuf = _sb_p.getInt("sb_rig_unloaded_buf_" + _n.id);
    if (_pendingBuf > 0) {
      let _flushStep = Math.min(32, _pendingBuf);
      _effAmount += _flushStep;
      _sb_p.putInt("sb_rig_unloaded_buf_" + _n.id, _pendingBuf - _flushStep);
    }

    let _bx = _rx + 1;
    let _by = _ry;
    let _bz = _rz;
    if (String(_sb_overworld.getBlock(_bx, _by, _bz).id) !== "minecraft:barrel") {
      _sb_overworld.getBlock(_bx, _by, _bz).set("minecraft:barrel", { facing: "up" });
    }
    // M3: Strictly physical local output (zero wireless AE2 quantum teleport)
    let _routeMinerOut = function (_itemId, _cnt) {
      if (_cnt <= 0) return 0;
      return _sb_insertIntoBarrel(_sb_overworld, _bx, _by, _bz, _itemId, _cnt);
    };
    let _outs = _n.outputs || ["minecraft:raw_iron"];
    let _totBefore = _sb_p.getInt("sb_rig_total_" + _n.id);
    let _gained = 0;
    if (_outs.length <= 1) {
      _gained += _routeMinerOut(_outs[0], _effAmount);
    } else if (_outs[1] === "minecraft:diamond" || _outs[0] === "minecraft:diamond") {
      let _diaIdx = (_outs[0] === "minecraft:diamond") ? 0 : 1;
      let _otherIdx = 1 - _diaIdx;
      let _diaCnt = (_effAmount === 1) ? ((_totBefore % 3 === 2) ? 1 : 0) : Math.max(1, Math.floor(_effAmount * 0.25));
      let _otherCnt = _effAmount - _diaCnt;
      if (_otherCnt > 0) _gained += _routeMinerOut(_outs[_otherIdx], _otherCnt);
      if (_diaCnt > 0) _gained += _routeMinerOut(_outs[_diaIdx], _diaCnt);
    } else if (_effAmount === 1) {
      let _pick = _outs[_totBefore % _outs.length];
      _gained += _routeMinerOut(_pick, 1);
    } else {
      let _cntA = Math.ceil(_effAmount / 2);
      let _cntB = _effAmount - _cntA;
      _gained += _routeMinerOut(_outs[0], _cntA);
      if (_cntB > 0) _gained += _routeMinerOut(_outs[1], _cntB);
    }
    if (_gained > 0) {
      _sb_p.putInt("sb_rig_total_" + _n.id, _totBefore + _gained);
      let _crateProg = _sb_p.getInt("sb_rig_crate_prog_" + _n.id) + _gained;
      while (_crateProg >= 16) {
        if (!_sb_spawnMinerPhysicalCrate(_sb_overworld, _sb_p, _n, _rx, _ry, _rz)) break;
        _crateProg -= 16;
      }
      _sb_p.putInt("sb_rig_crate_prog_" + _n.id, Math.min(31, _crateProg));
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
  if (typeof _sb_mountPillarLadders === "function") {
    _sb_mountPillarLadders(_sb_lvl, _vx, _vy, _vz, 3, 5, 3, 3);
  }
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
  _sb_lvl.getBlock(_vx - 6, _vy + 2, _vz - 6).set("minecraft:sea_lantern");
  _sb_lvl.getBlock(_vx + 6, _vy + 2, _vz - 6).set("minecraft:sea_lantern");
  _sb_lvl.getBlock(_vx - 6, _vy + 2, _vz + 6).set("minecraft:sea_lantern");
  _sb_lvl.getBlock(_vx + 6, _vy + 2, _vz + 6).set("minecraft:sea_lantern");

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
  if (typeof _sb_mountPillarLadders === "function") {
    _sb_mountPillarLadders(_sb_lvl, _vx, _vy, _vz, 6, 6, 6, 6);
  }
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
          let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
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

