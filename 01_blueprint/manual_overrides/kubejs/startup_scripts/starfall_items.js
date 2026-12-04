// Priority: 1
// Custom Starfall Bastion items registered at startup (cold update artifact).
StartupEvents.registry("item", event => {
  event.create("starfall_bastion:repair_hammer")
    .maxStackSize(1)
    .unstackable()
    .displayName("戰術工程維修槌")
    .texture("starfall_bastion:item/repair_hammer")
    .rarity("uncommon");
});
