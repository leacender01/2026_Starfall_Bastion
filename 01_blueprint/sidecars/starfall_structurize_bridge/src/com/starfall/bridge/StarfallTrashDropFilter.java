package com.starfall.bridge;

import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.entity.EntityJoinLevelEvent;
import net.neoforged.neoforge.event.entity.living.LivingDropsEvent;

import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Global filter suppressing wild seeds, foliage clutter, and un-named mob junk gear
 * (leather/chainmail/golden armor & low-tier weapons), while preserving custom-named items,
 * attribute-modified tactical gear, coins, and player-dropped items.
 */
public final class StarfallTrashDropFilter {
    private static final AtomicBoolean INITIALIZED = new AtomicBoolean(false);
    private static final AtomicInteger FILTERED_COUNT = new AtomicInteger(0);

    private static final Set<String> WILD_SEED_AND_FOLIAGE_TRASH = Set.of(
            "minecraft:wheat_seeds",
            "minecraft:beetroot_seeds",
            "minecraft:melon_seeds",
            "minecraft:pumpkin_seeds",
            "minecraft:torchflower_seeds",
            "minecraft:pitcher_pod",
            "minecraft:short_grass",
            "minecraft:tall_grass",
            "minecraft:fern",
            "minecraft:large_fern",
            "minecraft:dead_bush",
            "minecraft:vine",
            "minecraft:dandelion",
            "minecraft:poppy",
            "minecraft:blue_orchid",
            "minecraft:allium",
            "minecraft:azure_bluet",
            "minecraft:red_tulip",
            "minecraft:orange_tulip",
            "minecraft:white_tulip",
            "minecraft:pink_tulip",
            "minecraft:oxeye_daisy",
            "minecraft:cornflower",
            "minecraft:lily_of_the_valley",
            "minecraft:sunflower",
            "minecraft:lilac",
            "minecraft:rose_bush",
            "minecraft:peony",
            "minecraft:pink_petals",
            "minecraft:oak_sapling",
            "minecraft:birch_sapling",
            "minecraft:spruce_sapling",
            "minecraft:jungle_sapling",
            "minecraft:acacia_sapling",
            "minecraft:dark_oak_sapling",
            "minecraft:cherry_sapling",
            "minecraft:mangrove_propagule"
    );

    private static final Set<String> MOB_JUNK_ARMOR_AND_GEAR = Set.of(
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
            "minecraft:rotten_flesh",
            "minecraft:poisonous_potato"
    );

    private static final Set<String> MOB_ONLY_EXTRA_JUNK = Set.of(
            "minecraft:bow",
            "minecraft:crossbow",
            "minecraft:trident",
            "minecraft:fishing_rod",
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
            "minecraft:iron_helmet",
            "minecraft:iron_chestplate",
            "minecraft:iron_leggings",
            "minecraft:iron_boots",
            "minecraft:iron_sword",
            "minecraft:iron_shovel",
            "minecraft:iron_axe",
            "minecraft:iron_pickaxe",
            "minecraft:iron_hoe",
            "minecraft:arrow",
            "minecraft:bone",
            "minecraft:string",
            "minecraft:spider_eye",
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
            "minecraft:pufferfish"
    );

    private static final Set<String> SEALED_FIXED_WING_JETS = Set.of(
            "superbwarfare:a_10a",
            "superbwarfare:j_16",
            "superbwarfare:ac_130h",
            "superbwarfare:ju_87",
            "superbwarfare:kv_16",
            "superbwarfare:tom_6"
    );

    private StarfallTrashDropFilter() {
    }

    public static void init() {
        if (!INITIALIZED.compareAndSet(false, true)) return;
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, StarfallTrashDropFilter::onLivingDrops);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallTrashDropFilter::onItemJoinLevel);
    }

    private static boolean isProtectedCustomItem(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return true;
        if (stack.has(DataComponents.CUSTOM_NAME) || stack.has(DataComponents.CUSTOM_DATA)) {
            return true;
        }
        var attrPatch = stack.getComponentsPatch().get(DataComponents.ATTRIBUTE_MODIFIERS);
        return attrPatch != null && attrPatch.isPresent();
    }

    public static boolean isBlockedCbcOrCreateNamespace(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        if (key == null) return false;
        String ns = key.getNamespace();
        return "create".equals(ns) || "createbigcannons".equals(ns) || "ritchiesprojectilelib".equals(ns);
    }

    public static boolean isSealedFixedWingJet(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        if (key == null) return false;
        String id = key.toString();
        if (SEALED_FIXED_WING_JETS.contains(id)) return true;
        if ("superbwarfare:container".equals(id) || "superbwarfare:small_container".equals(id)) {
            var beData = stack.get(DataComponents.BLOCK_ENTITY_DATA);
            if (beData != null) {
                String entType = beData.copyTag().getString("EntityType");
                if (SEALED_FIXED_WING_JETS.contains(entType)) return true;
            }
            var entData = stack.get(DataComponents.ENTITY_DATA);
            if (entData != null) {
                String entType = entData.copyTag().getString("id");
                if (SEALED_FIXED_WING_JETS.contains(entType)) return true;
            }
        }
        return false;
    }

    public static boolean isWildTrashDrop(ItemStack stack) {
        if (isBlockedCbcOrCreateNamespace(stack) || isSealedFixedWingJet(stack)) return true;
        if (isProtectedCustomItem(stack)) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        String id = key.toString();
        if (WILD_SEED_AND_FOLIAGE_TRASH.contains(id) || MOB_JUNK_ARMOR_AND_GEAR.contains(id)) {
            return true;
        }
        return "minecraft".equals(key.getNamespace()) && key.getPath().endsWith("_seeds");
    }

    public static boolean isMobTrashDrop(ItemStack stack) {
        if (isBlockedCbcOrCreateNamespace(stack) || isSealedFixedWingJet(stack)) return true;
        if (isProtectedCustomItem(stack)) return false;
        if (isWildTrashDrop(stack)) return true;
        String id = BuiltInRegistries.ITEM.getKey(stack.getItem()).toString();
        return MOB_ONLY_EXTRA_JUNK.contains(id);
    }

    public static int getFilteredCount() {
        return FILTERED_COUNT.get();
    }

    private static void onLivingDrops(LivingDropsEvent event) {
        if (event == null || event.getEntity() == null || event.getEntity() instanceof Player) return;
        if (event.getEntity().level().isClientSide()) return;
        var drops = event.getDrops();
        if (drops == null || drops.isEmpty()) return;
        drops.removeIf(ie -> {
            if (ie == null) return false;
            if (isMobTrashDrop(ie.getItem())) {
                FILTERED_COUNT.incrementAndGet();
                return true;
            }
            return false;
        });
    }

    private static void onItemJoinLevel(EntityJoinLevelEvent event) {
        if (event == null || event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ItemEntity ie)) return;
        if (isBlockedCbcOrCreateNamespace(ie.getItem()) || isSealedFixedWingJet(ie.getItem())) {
            event.setCanceled(true);
            FILTERED_COUNT.incrementAndGet();
            return;
        }
        if (ie.getOwner() instanceof Player) return;
        if (isWildTrashDrop(ie.getItem())) {
            event.setCanceled(true);
            FILTERED_COUNT.incrementAndGet();
        }
    }
}
