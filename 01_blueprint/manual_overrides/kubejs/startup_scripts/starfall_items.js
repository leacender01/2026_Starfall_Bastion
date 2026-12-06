// Priority: 1
// Custom Starfall Bastion v1.0.0 items & blocks registered at startup (cold update artifact).

StartupEvents.registry("item", event => {
  event.create("starfall_bastion:repair_hammer")
    .maxStackSize(1)
    .unstackable()
    .displayName("戰術工程維修槌")
    .texture("starfall_bastion:item/repair_hammer")
    .rarity("uncommon");

  event.create("starfall_bastion:sapper_shovel")
    .maxStackSize(1)
    .unstackable()
    .displayName("工兵戰術鍬")
    .texture("starfall_bastion:item/sapper_shovel")
    .rarity("uncommon");

  event.create("starfall_bastion:sapper_axe")
    .maxStackSize(1)
    .unstackable()
    .displayName("工兵破障斧")
    .texture("starfall_bastion:item/sapper_axe")
    .rarity("uncommon");

  event.create("starfall_bastion:refined_alloy_ingot")
    .maxStackSize(64)
    .displayName("精煉合金錠")
    .texture("starfall_bastion:item/refined_alloy_ingot")
    .rarity("uncommon");

  event.create("starfall_bastion:airdrop_beacon")
    .maxStackSize(16)
    .displayName("戰術空投信標")
    .texture("starfall_bastion:item/airdrop_beacon")
    .rarity("rare");

  event.create("starfall_bastion:artillery_beacon")
    .maxStackSize(16)
    .displayName("軌道砲擊信標")
    .texture("starfall_bastion:item/artillery_beacon")
    .rarity("rare");

  event.create("starfall_bastion:tactical_phone")
    .maxStackSize(1)
    .unstackable()
    .displayName("軍用戰術通訊終端")
    .texture("starfall_bastion:item/tactical_phone")
    .rarity("rare");

  event.create("starfall_bastion:timed_c4")
    .maxStackSize(8)
    .displayName("定時炸藥包 (C4)")
    .texture("starfall_bastion:item/timed_c4")
    .rarity("rare");

  event.create("starfall_bastion:ration_can")
    .maxStackSize(16)
    .displayName("軍用野戰口糧罐頭")
    .texture("starfall_bastion:item/ration_can")
    .food(6, 0.8)
    .rarity("common");

  event.create("starfall_bastion:flare")
    .maxStackSize(16)
    .displayName("戰術紅光照明彈")
    .texture("starfall_bastion:item/flare")
    .rarity("uncommon");

  event.create("starfall_bastion:nvg_goggles")
    .maxStackSize(1)
    .unstackable()
    .displayName("戰術雙目夜視儀")
    .texture("starfall_bastion:item/nvg_goggles")
    .rarity("rare");

  event.create("starfall_bastion:rig_assault")
    .maxStackSize(1)
    .unstackable()
    .displayName("突擊兵戰術背架")
    .texture("starfall_bastion:item/rig_assault")
    .rarity("uncommon");

  event.create("starfall_bastion:rig_sapper")
    .maxStackSize(1)
    .unstackable()
    .displayName("工兵破障工具背架")
    .texture("starfall_bastion:item/rig_sapper")
    .rarity("uncommon");

  event.create("starfall_bastion:rig_medic")
    .maxStackSize(1)
    .unstackable()
    .displayName("軍醫緊急救援背架")
    .texture("starfall_bastion:item/rig_medic")
    .rarity("uncommon");

  event.create("starfall_bastion:rig_heavy")
    .maxStackSize(1)
    .unstackable()
    .displayName("重火力彈藥供彈背架")
    .texture("starfall_bastion:item/rig_heavy")
    .rarity("uncommon");
});

StartupEvents.registry("block", event => {
  event.create("starfall_bastion:refined_alloy_crate")
    .displayName("精煉合金貨箱")
    .soundType("metal")
    .hardness(2.0)
    .resistance(6.0)
    .item(ib => ib.maxStackSize(1));

  event.create("starfall_bastion:ammo_supply_crate")
    .displayName("軍需彈藥補給箱")
    .soundType("metal")
    .hardness(2.0)
    .resistance(6.0)
    .item(ib => ib.maxStackSize(1));

  event.create("starfall_bastion:medical_supply_crate")
    .displayName("戰地醫療補給箱")
    .soundType("metal")
    .hardness(1.8)
    .resistance(5.0)
    .item(ib => ib.maxStackSize(1));

  event.create("starfall_bastion:foxhole_crate")
    .displayName("散兵坑工兵貨箱")
    .soundType("wood")
    .hardness(1.5)
    .resistance(4.0)
    .item(ib => ib.maxStackSize(1));

  event.create("starfall_bastion:fort_frame")
    .displayName("星殞預製工事框架")
    .soundType("metal")
    .hardness(1.5)
    .resistance(4.0)
    .noCollision()
    .defaultCutout()
    .item(ib => ib.maxStackSize(16));

  event.create("starfall_bastion:mg_emplacement")
    .displayName("重機槍陣地貨箱")
    .soundType("metal")
    .hardness(2.5)
    .resistance(8.0)
    .item(ib => ib.maxStackSize(1));

  event.create("starfall_bastion:field_artillery")
    .displayName("野戰火砲陣地貨箱")
    .soundType("metal")
    .hardness(3.0)
    .resistance(10.0)
    .item(ib => ib.maxStackSize(1));
});
