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
        "minecraft:arrow"
      ];
      let _sl_baseMobs = [
        "minecraft:zombie",
        "minecraft:skeleton",
        "minecraft:creeper",
        "minecraft:spider",
        "minecraft:husk",
        "minecraft:stray",
        "minecraft:drowned"
      ];
      for (let _i = 0; _i < _sl_baseMobs.length; _i++) {
        let _sl_mob = _sl_baseMobs[_i];
        let _sl_mod = _sl_event.addEntityModifier(_sl_mob);
        for (let _j = 0; _j < _sl_junk.length; _j++) {
          _sl_mod.removeLoot(_sl_junk[_j]);
        }
      }

      // Tri-Domain Air & Sea Raiders junk removal
      let _sl_triTrack = [
        {
          id: "minecraft:phantom",
          remove: _sl_junk
        },
        {
          id: "minecraft:blaze",
          remove: _sl_junk
        },
        {
          id: "minecraft:ghast",
          remove: _sl_junk
        },
        {
          id: "minecraft:guardian",
          remove: ["minecraft:cod", "minecraft:salmon", "minecraft:tropical_fish", "minecraft:pufferfish"]
        }
      ];
      for (let _k = 0; _k < _sl_triTrack.length; _k++) {
        let _sl_entry = _sl_triTrack[_k];
        let _sl_triMod = _sl_event.addEntityModifier(_sl_entry.id);
        for (let _r = 0; _r < _sl_entry.remove.length; _r++) {
          _sl_triMod.removeLoot(_sl_entry.remove[_r]);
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

      // v0.34.0: Keep guns & ammo out of world chests (purchase firearms/ammo strictly from Gunsmith/Quartermaster)
      try {
        _sl_event.disableLootModification("tacz:loot_table_injector");
      } catch (_eDisTacz) {}
      try {
        let _LootType = _sb_cls("com.almostreliable.lootjs.core.LootType");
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
          "superbwarfare:javelin_missile"
        ];
        for (let _ci = 0; _ci < _stripChestItems.length; _ci++) {
          _chestMod.removeLoot(_stripChestItems[_ci]);
        }
      } catch (_eChestStrip) {
        console.warn("[StarfallBastion] Chest gun/ammo strip fallback: " + _eChestStrip);
      }

      console.info("[StarfallBastion] LootJS v0.22.1 junk clearing, chest gun/ammo lock & mutant tech core drops registered.");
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
    _sl_eid.indexOf("recruits:") === 0 ||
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
    let _sl_eid = String(_sl_ent.type);
    let _sl_isFriendly = (
      _sl_eid.indexOf("recruits:") === 0 ||
      (_sl_ent.tags && (
        _sl_ent.tags.contains("sb_base_guard") ||
        _sl_ent.tags.contains("sb_lane_friendly") ||
        _sl_ent.tags.contains("sb_hired_guard")
      ))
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
        let _sl_keep = (_sl_isMutant && _sl_mutantKeepItems[_sl_id]);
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
