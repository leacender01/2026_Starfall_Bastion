// Starfall Bastion v1.0.0 Curated Military EMI Codex & Blacklist (M1.3)
// Hides system-only Create/CBC/RPL/AE2/MFFS/EasyNPC/BridgeMaker, industrial internals,
// fixed-wing jets, FramedBlocks tamper tools, and decorative building clutter while preserving
// the tactical combat & CelesTech player allowlist.

RecipeViewerEvents.removeEntries("item", _hc_ev => {
  try {
    _hc_ev.remove("@create");
    _hc_ev.remove("@createbigcannons");
    _hc_ev.remove("@ritchiesprojectilelib");
    _hc_ev.remove("@ae2");
    _hc_ev.remove("@mffs");
    _hc_ev.remove("@easy_npc");
    _hc_ev.remove("@easy_npc_config_ui");
    _hc_ev.remove("@bridge_maker");
    _hc_ev.remove("@chipped");
    _hc_ev.remove("@adorn");
    _hc_ev.remove("@citycraft");
    _hc_ev.remove("@factory_blocks");
    _hc_ev.remove("@framedblocks");
    _hc_ev.remove("@mcwdoors");
    _hc_ev.remove("@mcwlights");
    _hc_ev.remove("@mcwbridges");
    _hc_ev.remove("@mcwfences");
    _hc_ev.remove("@industrialforegoing");
    _hc_ev.remove("@pneumaticcraft");
    _hc_ev.remove("@fluxnetworks");
    _hc_ev.remove("@laserio");
    _hc_ev.remove("@pipez");
    _hc_ev.remove("@voltaic");
    _hc_ev.remove(/^superbwarfare:(a_10a|j_16|ac_130h|ju_87|kv_16|tom_6)$/);
    _hc_ev.remove(/^oritech:(?!exo_|iron_plating_block$|carbon_plating_block$).*/);
    _hc_ev.remove(/^celestech:(?!combat_drone$|holotablet$|drone_hangar$|neural_visor$|advanced_neural_visor$|surveillance_radar$|security_console$|telemetry_chip_1$|rocket_part$).*/);
  } catch (_hc_e1) {
    console.warn("[StarfallBastion] RecipeViewer removeEntries warning: " + _hc_e1);
  }
});

RecipeViewerEvents.removeCategories(_hc_ev => {
  try {
    let _createCats = [
      "milling",
      "crushing",
      "pressing",
      "fan_washing",
      "fan_smoking",
      "fan_blasting",
      "fan_haunting",
      "mixing",
      "automatic_shapeless",
      "automatic_brewing",
      "packing",
      "automatic_packing",
      "sawing",
      "block_cutting",
      "wood_cutting",
      "sandpaper_polishing",
      "item_application",
      "deploying",
      "spout_filling",
      "draining",
      "automatic_shaped",
      "mechanical_crafting",
      "sequenced_assembly",
      "mystery_conversion",
      "conversion",
      "toolbox_dyeing",
      "item_copying",
      "ponder"
    ];
    let _cbcCats = [
      "melting",
      "cannon_casting",
      "built_up_heating",
      "drill_boring",
      "incomplete_cannon_blocks",
      "ponder"
    ];
    let _oritechCats = [
      "assembler",
      "atomic_forge",
      "centrifuge",
      "foundry",
      "fuel_generator",
      "bio_generator",
      "lava_generator",
      "pulverizer",
      "cooler",
      "particle_collision",
      "laser_arm"
    ];
    let _ae2Cats = [
      "inscriber",
      "charger",
      "transform",
      "condenser",
      "entropy",
      "attunement"
    ];
    let _allCats = [];
    for (let _i = 0; _i < _createCats.length; _i++) {
      _allCats.push("create:" + _createCats[_i]);
    }
    for (let _j = 0; _j < _cbcCats.length; _j++) {
      _allCats.push("createbigcannons:" + _cbcCats[_j]);
    }
    for (let _k = 0; _k < _oritechCats.length; _k++) {
      _allCats.push("oritech:" + _oritechCats[_k]);
    }
    for (let _m = 0; _m < _ae2Cats.length; _m++) {
      _allCats.push("ae2:" + _ae2Cats[_m]);
    }
    _allCats.push("ponder:ponder");
    _allCats.push("ritchiesprojectilelib:ponder");
    _hc_ev.remove(_allCats);
  } catch (_hc_e2) {
    console.warn("[StarfallBastion] RecipeViewer removeCategories warning: " + _hc_e2);
  }
});

ItemEvents.modifyTooltips(_hc_ev => {
  try {
    let _warnLine = Component.literal("§c【系統專用】Create Big Cannons 僅作為系統自動砲塔結構，玩家無法合成、取得或操作。");
    let _indLine = Component.literal("§c【系統後方工業模組】1.0 版已簡化為三資源實體後勤，此工業零件／礦石已由基地與車隊自動接管。");
    let _jetLine = Component.literal("§c【空域封印】定翼噴射戰機已於 1.0 版封印停用，請使用直升機或地面裝甲載具協同作戰。");
    _hc_ev.add("@create", [_warnLine]);
    _hc_ev.add("@createbigcannons", [_warnLine]);
    _hc_ev.add("@ritchiesprojectilelib", [_warnLine]);
    _hc_ev.add("@ae2", [_indLine]);
    _hc_ev.add("@bridge_maker", [_indLine]);
    _hc_ev.add(/^oritech:(?!exo_|iron_plating_block$|carbon_plating_block$).*/, [_indLine]);
    _hc_ev.add(/^celestech:(?!combat_drone$|holotablet$|drone_hangar$|neural_visor$|advanced_neural_visor$|surveillance_radar$|security_console$|telemetry_chip_1$|rocket_part$).*/, [_indLine]);
    _hc_ev.add(/^superbwarfare:(a_10a|j_16|ac_130h|ju_87|kv_16|tom_6)$/, [_jetLine]);
  } catch (_hc_e3) {
    console.warn("[StarfallBastion] Tooltip modify warning: " + _hc_e3);
  }
});
