// R6: Hide all Create, Create Big Cannons, and Ritchie's Projectile Library items & categories from EMI/JEI/Ponder
// and mark any inspected items as system-only turret components.

RecipeViewerEvents.removeEntries("item", _hc_ev => {
  try {
    _hc_ev.remove("@create");
    _hc_ev.remove("@createbigcannons");
    _hc_ev.remove("@ritchiesprojectilelib");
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
    let _allCats = [];
    for (let _i = 0; _i < _createCats.length; _i++) {
      _allCats.push("create:" + _createCats[_i]);
    }
    for (let _j = 0; _j < _cbcCats.length; _j++) {
      _allCats.push("createbigcannons:" + _cbcCats[_j]);
    }
    _allCats.push("ponder:" + "ponder");
    _allCats.push("ritchiesprojectilelib:" + "ponder");
    _hc_ev.remove(_allCats);
  } catch (_hc_e2) {
    console.warn("[StarfallBastion] RecipeViewer removeCategories warning: " + _hc_e2);
  }
});

ItemEvents.modifyTooltips(_hc_ev => {
  try {
    let _warnLine = Component.literal("§c【系統專用】Create Big Cannons 僅作為系統自動砲塔結構，玩家無法合成、取得或操作。");
    _hc_ev.add("@create", [_warnLine]);
    _hc_ev.add("@createbigcannons", [_warnLine]);
    _hc_ev.add("@ritchiesprojectilelib", [_warnLine]);
  } catch (_hc_e3) {
    console.warn("[StarfallBastion] Tooltip modify warning: " + _hc_e3);
  }
});
