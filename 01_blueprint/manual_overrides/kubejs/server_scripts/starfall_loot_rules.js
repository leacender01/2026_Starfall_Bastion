// 2026_Starfall_Bastion v0.2.0: Unified Dual-Track Loot Rules (Tactical Credits + Tech Cores)
// Clears vanilla junk drops and replaces with Lightman's Currency coins + mutant tech cores.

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
        _sl_mod.addLoot("lightmanscurrency:coin_copper");
      }

      // Tri-Domain Air & Sea Raiders dual-track drops
      let _sl_triTrack = [
        {
          id: "minecraft:phantom",
          remove: _sl_junk,
          coin: "lightmanscurrency:coin_copper"
        },
        {
          id: "minecraft:blaze",
          remove: _sl_junk,
          coin: "lightmanscurrency:coin_iron"
        },
        {
          id: "minecraft:ghast",
          remove: _sl_junk,
          coin: "lightmanscurrency:coin_iron"
        },
        {
          id: "minecraft:guardian",
          remove: ["minecraft:cod", "minecraft:salmon", "minecraft:tropical_fish", "minecraft:pufferfish"],
          coin: "lightmanscurrency:coin_iron"
        }
      ];
      for (let _k = 0; _k < _sl_triTrack.length; _k++) {
        let _sl_entry = _sl_triTrack[_k];
        let _sl_triMod = _sl_event.addEntityModifier(_sl_entry.id);
        for (let _r = 0; _r < _sl_entry.remove.length; _r++) {
          _sl_triMod.removeLoot(_sl_entry.remove[_r]);
        }
        _sl_triMod.addLoot(_sl_entry.coin);
      }

      // Mutant Tech Core & Coin guaranteed progression drops
      _sl_event.addEntityModifier("mutantmonsters:mutant_creeper")
        .addLoot("mutantmonsters:creeper_shard")
        .addLoot("lightmanscurrency:coin_iron");

      _sl_event.addEntityModifier("mutantmonsters:mutant_enderman")
        .addLoot("mutantmonsters:endersoul_hand")
        .addLoot("lightmanscurrency:coin_gold");

      _sl_event.addEntityModifier("mutantmonsters:mutant_skeleton")
        .addLoot("mutantmonsters:mutant_skeleton_skull")
        .addLoot("lightmanscurrency:coin_gold");

      _sl_event.addEntityModifier("mutantmonsters:mutant_zombie")
        .addLoot("lightmanscurrency:coin_gold")
        .addLoot("mutantmonsters:creeper_shard");

      // Special Infected (undead_revamp2) tactical coin drops for Base Quartermaster
      let _sl_siCopper = [
        "undead_revamp2:thehunter",
        "undead_revamp2:thespitter",
        "undead_revamp2:bomber",
        "undead_revamp2:sucker",
        "undead_revamp2:thelurker",
        "undead_revamp2:thesomnolence",
        "undead_revamp2:thespectre",
        "undead_revamp2:thebidy",
        "undead_revamp2:clogger"
      ];
      for (let _c = 0; _c < _sl_siCopper.length; _c++) {
        _sl_event.addEntityModifier(_sl_siCopper[_c])
          .addLoot("lightmanscurrency:coin_copper");
      }
      let _sl_siIron = [
        "undead_revamp2:theheavy",
        "undead_revamp2:bigsucker",
        "undead_revamp2:thebeartamer",
        "undead_revamp2:thehorrors",
        "undead_revamp2:theimmortal",
        "undead_revamp2:lechery"
      ];
      for (let _n = 0; _n < _sl_siIron.length; _n++) {
        _sl_event.addEntityModifier(_sl_siIron[_n])
          .addLoot("lightmanscurrency:coin_iron");
      }

      console.info("[StarfallBastion] LootJS v0.2.0 dual-track + tri-domain + mutant & special infected coin drops registered.");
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
    let _sl_enemyCls = Java.loadClass("net.minecraft.world.entity.monster.Enemy");
    if (_sl_ent instanceof _sl_enemyCls) return true;
    let _sl_monCls = Java.loadClass("net.minecraft.world.entity.monster.Monster");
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
    if (!_sl_isHostileDropTarget(_sl_ent)) return;
    let _sl_eid = String(_sl_ent.type);
    let _sl_isMutant = _sl_eid.indexOf("mutantmonsters:") === 0;
    let _sl_drops = _sl_ev.getDrops();
    let _sl_hasCoin = false;

    if (_sl_drops) {
      for (let _i = _sl_drops.size() - 1; _i >= 0; _i--) {
        let _sl_itemEnt = _sl_drops.get(_i);
        let _sl_st = _sl_itemEnt ? _sl_itemEnt.item : null;
        let _sl_id = _sl_st ? String(_sl_st.id) : "";
        let _sl_isRealCoin = (_sl_id.indexOf("lightmanscurrency:coin_") === 0) && (_sl_id.indexOf("lightmanscurrency:coin_chocolate_") !== 0);
        let _sl_keep = _sl_isRealCoin || (_sl_isMutant && _sl_mutantKeepItems[_sl_id]);
        if (_sl_isRealCoin) {
          _sl_hasCoin = true;
        }
        if (!_sl_keep) {
          _sl_drops.remove(_i);
        }
      }
    }

    if (!_sl_hasCoin) {
      let _sl_coinId = _sl_goldTierMobs[_sl_eid]
        ? "lightmanscurrency:coin_gold"
        : (_sl_ironTierMobs[_sl_eid] ? "lightmanscurrency:coin_iron" : "lightmanscurrency:coin_copper");
      _sl_ev.addDrop(Item.of(_sl_coinId));
    }
  } catch (_sl_dropErr) {
    console.warn("[StarfallBastion] Coin-only drop filter error: " + _sl_dropErr);
  }
});
