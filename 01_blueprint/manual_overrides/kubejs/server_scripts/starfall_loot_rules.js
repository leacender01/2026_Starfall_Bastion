// 2026_Starfall_Bastion v0.22.1: 10x Horde Balanced Coin Drops + Mutant Tech Cores
// Clears vanilla junk drops and delegates coin drops to deterministic probability rates.

if (typeof LootJS !== "undefined" && typeof LootJS.modifiers === "function") {
  LootJS.modifiers(_sl_event => {
    try {
      let _sl_junk = [
        "minecraft:rotten_flesh",
        "minecraft:bone",
        "minecraft:string",
        "minecraft:spider_eye",
        "minecraft:poisonous_potato",
        "minecraft:arrow",
        "minecraft:bow",
        "minecraft:crossbow",
        "minecraft:trident",
        "minecraft:fishing_rod",
        "minecraft:stick",
        "minecraft:glass_bottle",
        "minecraft:sugar",
        "minecraft:glowstone_dust",
        "minecraft:feather",
        "minecraft:chicken",
        "minecraft:egg",
        "minecraft:ink_sac",
        "minecraft:glow_ink_sac",
        "minecraft:prismarine_shard",
        "minecraft:prismarine_crystals",
        "minecraft:nautilus_shell",
        "minecraft:slime_ball",
        "minecraft:magma_cream",
        "minecraft:phantom_membrane",
        "minecraft:fermented_spider_eye",
        "minecraft:rabbit_foot",
        "minecraft:rabbit_hide",
        "minecraft:leather",
        "minecraft:copper_ingot",
        "minecraft:potato",
        "minecraft:carrot",
        "minecraft:cod",
        "minecraft:salmon",
        "minecraft:tropical_fish",
        "minecraft:pufferfish",
        "minecraft:iron_helmet",
        "minecraft:iron_chestplate",
        "minecraft:iron_leggings",
        "minecraft:iron_boots",
        "minecraft:iron_sword",
        "minecraft:iron_shovel",
        "minecraft:iron_axe",
        "minecraft:iron_pickaxe",
        "minecraft:iron_hoe",
        "minecraft:leather_helmet",
        "minecraft:leather_chestplate",
        "minecraft:leather_leggings",
        "minecraft:leather_boots",
        "minecraft:chainmail_helmet",
        "minecraft:chainmail_chestplate",
        "minecraft:chainmail_leggings",
        "minecraft:chainmail_boots",
        "minecraft:golden_helmet",
        "minecraft:golden_chestplate",
        "minecraft:golden_leggings",
        "minecraft:golden_boots",
        "minecraft:wooden_sword",
        "minecraft:wooden_axe",
        "minecraft:wooden_pickaxe",
        "minecraft:wooden_shovel",
        "minecraft:wooden_hoe",
        "minecraft:stone_sword",
        "minecraft:stone_axe",
        "minecraft:stone_pickaxe",
        "minecraft:stone_shovel",
        "minecraft:stone_hoe",
        "minecraft:golden_sword",
        "minecraft:golden_axe",
        "minecraft:golden_pickaxe",
        "minecraft:golden_shovel",
        "minecraft:golden_hoe",
        "#c:seeds",
        "#minecraft:saplings",
        "#minecraft:flowers",
        "@create",
        "@createbigcannons",
        "@ritchiesprojectilelib",
        "framedblocks:framed_wrench",
        "framedblocks:framed_screwdriver",
        "framedblocks:framed_hammer",
        "framedblocks:framed_key",
        "framedblocks:framed_blueprint"
      ];

      let _LootType = _sb_cls("com.almostreliable.lootjs.core.LootType");
      try {
        let _entityMod = _sl_event.addTableModifier(_LootType.ENTITY);
        for (let _ei = 0; _ei < _sl_junk.length; _ei++) {
          _entityMod.removeLoot(_sl_junk[_ei]);
        }
      } catch (_eEntType) {
        let _sl_fallbackMobs = [
          "minecraft:zombie",
          "minecraft:skeleton",
          "minecraft:creeper",
          "minecraft:spider",
          "minecraft:husk",
          "minecraft:stray",
          "minecraft:drowned",
          "minecraft:witch",
          "minecraft:slime",
          "minecraft:magma_cube",
          "minecraft:phantom",
          "minecraft:blaze",
          "minecraft:ghast",
          "minecraft:guardian"
        ];
        for (let _fi = 0; _fi < _sl_fallbackMobs.length; _fi++) {
          let _sl_fmod = _sl_event.addEntityModifier(_sl_fallbackMobs[_fi]);
          for (let _fj = 0; _fj < _sl_junk.length; _fj++) {
            _sl_fmod.removeLoot(_sl_junk[_fj]);
          }
        }
      }

      // Mutant Tech Core progression drops (coins handled in EntityEvents.drops)
      _sl_event.addEntityModifier("mutantmonsters:mutant_creeper")
        .addLoot("mutantmonsters:creeper_shard");

      _sl_event.addEntityModifier("mutantmonsters:mutant_enderman")
        .addLoot("mutantmonsters:endersoul_hand");

      _sl_event.addEntityModifier("mutantmonsters:mutant_skeleton")
        .addLoot("mutantmonsters:mutant_skeleton_skull");

      _sl_event.addEntityModifier("mutantmonsters:mutant_zombie")
        .addLoot("mutantmonsters:creeper_shard");

      // v0.34.0 + R3: Keep guns/ammo, useless vanilla clutter, and Create/CBC/RPL out of world chests
      try {
        _sl_event.disableLootModification("tacz:loot_table_injector");
      } catch (_eDisTacz) {}
      try {
        let _chestMod = _sl_event.addTableModifier(_LootType.CHEST);
        let _stripChestItems = [
          "tacz:modern_kinetic_gun",
          "tacz:ammo",
          "tacz:attachment",
          "superbwarfare:rpg",
          "superbwarfare:javelin",
          "superbwarfare:awm",
          "superbwarfare:ammo_box",
          "superbwarfare:small_shell_he",
          "superbwarfare:medium_shell_he",
          "superbwarfare:medium_shell_ap",
          "superbwarfare:large_shell_he",
          "superbwarfare:large_shell_ap",
          "superbwarfare:rpg_rocket_standard",
          "superbwarfare:medium_rocket_he",
          "superbwarfare:medium_aerial_bomb",
          "superbwarfare:large_aerial_bomb",
          "superbwarfare:javelin_missile",
          "#c:seeds",
          "#minecraft:saplings",
          "#minecraft:flowers",
          "#c:music_discs",
          "#minecraft:creeper_drop_music_discs",
          "#minecraft:banners",
          "#minecraft:candles",
          "minecraft:wheat_seeds",
          "minecraft:beetroot_seeds",
          "minecraft:melon_seeds",
          "minecraft:pumpkin_seeds",
          "minecraft:torchflower_seeds",
          "minecraft:pitcher_pod",
          "minecraft:rotten_flesh",
          "minecraft:bone",
          "minecraft:string",
          "minecraft:spider_eye",
          "minecraft:poisonous_potato",
          "minecraft:cobweb",
          "minecraft:saddle",
          "minecraft:leather_horse_armor",
          "minecraft:iron_horse_armor",
          "minecraft:golden_horse_armor",
          "minecraft:diamond_horse_armor",
          "minecraft:name_tag",
          "minecraft:flint",
          "minecraft:gravel",
          "minecraft:beetroot",
          "minecraft:melon_slice",
          "minecraft:suspicious_stew",
          "minecraft:clay_ball",
          "minecraft:brick",
          "minecraft:leather_helmet",
          "minecraft:leather_chestplate",
          "minecraft:leather_leggings",
          "minecraft:leather_boots",
          "minecraft:chainmail_helmet",
          "minecraft:chainmail_chestplate",
          "minecraft:chainmail_leggings",
          "minecraft:chainmail_boots",
          "minecraft:golden_helmet",
          "minecraft:golden_chestplate",
          "minecraft:golden_leggings",
          "minecraft:golden_boots",
          "minecraft:wooden_sword",
          "minecraft:wooden_axe",
          "minecraft:wooden_pickaxe",
          "minecraft:wooden_shovel",
          "minecraft:wooden_hoe",
          "minecraft:stone_sword",
          "minecraft:stone_axe",
          "minecraft:stone_pickaxe",
          "minecraft:stone_shovel",
          "minecraft:stone_hoe",
          "minecraft:golden_sword",
          "minecraft:golden_axe",
          "minecraft:golden_pickaxe",
          "minecraft:golden_shovel",
          "minecraft:golden_hoe",
          "minecraft:crossbow",
          "minecraft:bow",
          "minecraft:arrow",
          "@create",
          "@createbigcannons",
          "@ritchiesprojectilelib",
          "framedblocks:framed_wrench",
          "framedblocks:framed_screwdriver",
          "framedblocks:framed_hammer",
          "framedblocks:framed_key",
          "framedblocks:framed_blueprint"
        ];
        for (let _ci = 0; _ci < _stripChestItems.length; _ci++) {
          _chestMod.removeLoot(_stripChestItems[_ci]);
        }
      } catch (_eChestStrip) {
        console.warn("[StarfallBastion] Chest loot strip fallback: " + _eChestStrip);
      }

      console.info("[StarfallBastion] LootJS R3 junk clearing, chest clutter/Create-CBC lock & mutant tech core drops registered.");
    } catch (_sl_err) {
      console.warn("[StarfallBastion] LootJS modifier fallback: " + _sl_err);
    }
  });
} else {
  console.info("[StarfallBastion] LootJS global helper inactive; using datapack loot overrides.");
}

function _sl_isHostileDropTarget(_sl_ent) {
  if (!_sl_ent) return false;
  let _sl_eid = String(_sl_ent.type);
  if (
    _sl_eid === "minecraft:player" ||
    _sl_eid === "minecraft:villager" ||
    _sl_eid === "minecraft:wandering_trader" ||
    _sl_eid === "minecraft:iron_golem" ||
    _sl_eid === "minecraft:snow_golem" ||
    _sl_eid.indexOf("tacz_turrets:") === 0 ||
    _sl_eid.indexOf("easy_npc:") === 0 ||
    _sl_eid.indexOf("superbwarfare:") === 0 ||
    _sl_eid.indexOf("fcp:") === 0
  ) {
    return false;
  }
  if (
    _sl_eid.indexOf("undead_revamp2:") === 0 ||
    _sl_eid.indexOf("mutantmonsters:") === 0 ||
    _sl_eid === "minecraft:phantom" ||
    _sl_eid === "minecraft:ghast" ||
    _sl_eid === "minecraft:slime" ||
    _sl_eid === "minecraft:magma_cube"
  ) {
    return true;
  }
  try {
    let _sl_enemyCls = _sb_cls("net.minecraft.world.entity.monster.Enemy");
    if (_sl_ent instanceof _sl_enemyCls) return true;
    let _sl_monCls = _sb_cls("net.minecraft.world.entity.monster.Monster");
    if (_sl_ent instanceof _sl_monCls) return true;
  } catch (_eCls) {}
  return false;
}

let _sl_mutantKeepItems = {
  "mutantmonsters:creeper_shard": true,
  "mutantmonsters:endersoul_hand": true,
  "mutantmonsters:mutant_skeleton_skull": true
};

let _sl_usefulKeepItems = {
  "lightmanscurrency:coin_copper": true,
  "lightmanscurrency:coin_iron": true,
  "lightmanscurrency:coin_gold": true,
  "lightmanscurrency:coin_emerald": true,
  "starfall_bastion:refined_alloy_ingot": true,
  "starfall_bastion:refined_alloy_crate": true,
  "celestech:telemetry_chip_1": true,
  "minecraft:gunpowder": true,
  "minecraft:ender_pearl": true,
  "minecraft:blaze_rod": true,
  "superbwarfare:armor_plate": true
};

let _sl_ironTierMobs = {
  "mutantmonsters:mutant_creeper": true,
  "minecraft:blaze": true,
  "minecraft:ghast": true,
  "minecraft:guardian": true,
  "minecraft:elder_guardian": true,
  "minecraft:ravager": true,
  "minecraft:evoker": true,
  "undead_revamp2:theheavy": true,
  "undead_revamp2:bigsucker": true,
  "undead_revamp2:thebeartamer": true,
  "undead_revamp2:thehorrors": true,
  "undead_revamp2:theimmortal": true,
  "undead_revamp2:lechery": true,
  "undead_revamp2:thepregnant": true,
  "undead_revamp2:slaveman": true,
  "undead_revamp2:thedungeon": true
};

let _sl_goldTierMobs = {
  "mutantmonsters:mutant_zombie": true,
  "mutantmonsters:mutant_skeleton": true,
  "mutantmonsters:mutant_enderman": true
};

EntityEvents.drops(_sl_ev => {
  try {
    let _sl_ent = _sl_ev.entity;
    if (!_sl_ent) return;
    let _sl_allDrops = _sl_ev.getDrops();
    if (_sl_allDrops) {
      for (let _ci = _sl_allDrops.size() - 1; _ci >= 0; _ci--) {
        let _ieC = _sl_allDrops.get(_ci);
        let _stC = _ieC ? _ieC.item : null;
        let _idC = _stC ? String(_stC.id) : "";
        let _dropBlocked = (
          _idC.indexOf("create:") === 0 ||
          _idC.indexOf("createbigcannons:") === 0 ||
          _idC.indexOf("ritchiesprojectilelib:") === 0 ||
          _idC === "framedblocks:framed_wrench" ||
          _idC === "framedblocks:framed_screwdriver" ||
          _idC === "framedblocks:framed_hammer" ||
          _idC === "framedblocks:framed_key" ||
          _idC === "framedblocks:framed_blueprint"
        );
        if (!_dropBlocked && (_idC === "superbwarfare:container" || _idC === "superbwarfare:small_container" || _idC === "superbwarfare:lucky_container")) {
          try {
            let _nbtStr = String(_stC.components || _stC.nbt || "");
            if (/superbwarfare:(a_10a|j_16|ac_130h|ju_87|kv_16|tom_6)\b/.test(_nbtStr)) {
              _dropBlocked = true;
            }
          } catch (_eJetNbt) {}
        }
        if (_dropBlocked) {
          _sl_allDrops.remove(_ci);
        }
      }
    }
    let _sl_eid = String(_sl_ent.type);
    let _sl_isFriendly = (
      _sl_ent.tags && (
        _sl_ent.tags.contains("sb_base_guard") ||
        _sl_ent.tags.contains("sb_lane_friendly") ||
        _sl_ent.tags.contains("sb_hired_guard") ||
        _sl_ent.tags.contains("sb_officer_npc") ||
        _sl_ent.tags.contains("sb_ambient_crew")
      )
    );
    if (_sl_isFriendly) {
      let _sl_fDrops = _sl_ev.getDrops();
      if (_sl_fDrops) _sl_fDrops.clear();
      return;
    }
    if (!_sl_isHostileDropTarget(_sl_ent)) return;
    let _sl_isMutant = _sl_eid.indexOf("mutantmonsters:") === 0;
    let _sl_drops = _sl_ev.getDrops();
    if (_sl_drops) {
      for (let _i = _sl_drops.size() - 1; _i >= 0; _i--) {
        let _sl_itemEnt = _sl_drops.get(_i);
        let _sl_st = _sl_itemEnt ? _sl_itemEnt.item : null;
        let _sl_id = _sl_st ? String(_sl_st.id) : "";
        let _sl_keep = (_sl_isMutant && _sl_mutantKeepItems[_sl_id]) || Boolean(_sl_usefulKeepItems[_sl_id]);
        if (!_sl_keep) {
          _sl_drops.remove(_i);
        }
      }
    }

    if (_sl_goldTierMobs[_sl_eid]) {
      _sl_ev.addDrop(Item.of("lightmanscurrency:coin_iron", 3));
    } else if (_sl_eid === "mutantmonsters:mutant_creeper") {
      _sl_ev.addDrop(Item.of("lightmanscurrency:coin_iron", 1));
    } else if (_sl_ironTierMobs[_sl_eid]) {
      if (Math.random() < 0.65) {
        _sl_ev.addDrop(Item.of("lightmanscurrency:coin_copper", 3));
      }
    } else {
      if (Math.random() < 0.35) {
        _sl_ev.addDrop(Item.of("lightmanscurrency:coin_copper", 1));
      }
    }
  } catch (_sl_dropErr) {
    console.warn("[StarfallBastion] Coin-only drop filter error: " + _sl_dropErr);
  }
});
