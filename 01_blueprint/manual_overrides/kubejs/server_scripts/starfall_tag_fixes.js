// Fix CelesTech 0.1.12 Spanish typo item tags -> actual registered English celestech:* item IDs.
// Uses _tf_* prefix to prevent KubeJS 2101 Rhino collisions.

ServerEvents.tags("item", _tf_ev => {
  let _tf_map = {
    "c:ingots/invar": ["celestech:invar_ingot"],
    "c:ingots/lithium": ["celestech:lithium_ingot"],
    "c:ingots/nickel": ["celestech:nickel_ingot"],
    "c:ingots/steel": ["celestech:steel_ingot"],
    "c:ingots/titanium": ["celestech:titanium_ingot"],
    "c:ores": [
      "celestech:pentlandite_ore",
      "celestech:deepslate_pentlandite_ore",
      "celestech:spodumene_ore",
      "celestech:deepslate_spodumene_ore",
      "celestech:ilmenite_ore",
      "celestech:deepslate_ilmenite_ore"
    ],
    "c:ores/lithium": ["celestech:spodumene_ore", "celestech:deepslate_spodumene_ore"],
    "c:ores/nickel": ["celestech:pentlandite_ore", "celestech:deepslate_pentlandite_ore"],
    "c:ores/titanium": ["celestech:ilmenite_ore", "celestech:deepslate_ilmenite_ore"],
    "c:ores_in_ground/deepslate": [
      "celestech:deepslate_pentlandite_ore",
      "celestech:deepslate_spodumene_ore",
      "celestech:deepslate_ilmenite_ore"
    ],
    "c:ores_in_ground/stone": [
      "celestech:pentlandite_ore",
      "celestech:spodumene_ore",
      "celestech:ilmenite_ore"
    ],
    "c:plates/degenerate_matter": ["celestech:degenerate_plate"],
    "c:plates/iridium": ["celestech:iridium_plate"],
    "c:plates/nickel": ["celestech:nickel_plate"],
    "c:plates/solar_alloy": ["celestech:solar_alloy_plate"],
    "c:plates/steel": ["celestech:steel_plate"],
    "c:plates/titanium": ["celestech:titanium_plate"],
    "c:raw_materials/lithium": ["celestech:spodumene"],
    "c:raw_materials/nickel": ["celestech:pentlandite"],
    "c:raw_materials/titanium": ["celestech:ilmenite"],
    "c:silicon": ["celestech:silicon"],
    "curios:charm": ["celestech:security_chip", "celestech:chip_bank"],
    "curios:curio": ["celestech:security_chip", "celestech:chip_bank"],
    "curios:visor": [
      "celestech:neural_visor",
      "celestech:advanced_neural_visor",
      "celestech:hyperadvanced_neural_visor"
    ],
    "curios:class_rig": [
      "starfall_bastion:rig_assault",
      "starfall_bastion:rig_sapper",
      "starfall_bastion:rig_medic",
      "starfall_bastion:rig_heavy"
    ],
    "starfall_bastion:heavy_crates": [
      "starfall_bastion:refined_alloy_crate",
      "starfall_bastion:ammo_supply_crate",
      "starfall_bastion:medical_supply_crate",
      "starfall_bastion:foxhole_crate",
      "starfall_bastion:mg_emplacement",
      "starfall_bastion:field_artillery"
    ],
    "starfall_bastion:sapper_tools": [
      "starfall_bastion:sapper_shovel",
      "starfall_bastion:sapper_axe",
      "starfall_bastion:repair_hammer"
    ],
    "starfall_bastion:tactical_beacons": [
      "starfall_bastion:airdrop_beacon",
      "starfall_bastion:artillery_beacon"
    ]
  };

  let _tf_keys = Object.keys(_tf_map);
  for (let _tf_i = 0; _tf_i < _tf_keys.length; _tf_i++) {
    let _tf_tag = _tf_keys[_tf_i];
    let _tf_items = _tf_map[_tf_tag];
    for (let _tf_j = 0; _tf_j < _tf_items.length; _tf_j++) {
      _tf_ev.add(_tf_tag, _tf_items[_tf_j]);
    }
  }
});

ServerEvents.tags("entity_type", _tf_eev => {
  let _tf_nonHostile = [
    "tacz_turrets:turret",
    "tacz_turrets:sentry_turret",
    "easy_npc:humanoid"
  ];
  for (let _tf_ei = 0; _tf_ei < _tf_nonHostile.length; _tf_ei++) {
    _tf_eev.add("improvedmobs:non_hostile_mobs", _tf_nonHostile[_tf_ei]);
  }
});
