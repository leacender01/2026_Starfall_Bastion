package com.starfall.bridge;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.lang.reflect.Method;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Curios + PlayerRevive bridge for Starfall Bastion 1.0:
 * 1. Equips the 4 tactical class visual rigs ("assault", "sapper", "medic", "heavy")
 *    into the Curios "class_rig" slot (tag: sb_class_rig + sb_class_<id>).
 * 2. Replaces retired SophisticatedBackpacks helpers cleanly while preserving
 *    PlayerRevive bleeding status queries for AI medics & carry mechanics.
 */
public final class StarfallBackpackBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger(StarfallBackpackBridge.class);
    private static final AtomicBoolean REGISTERED = new AtomicBoolean(false);
    private static final String CURIOS_CLASS_RIG_SLOT = "class_rig";
    private static final String CURIOS_LEGACY_BACK_SLOT = "back";

    private static final Map<String, String> CLASS_RIG_ITEMS = Map.of(
            "assault", "starfall_bastion:rig_assault",
            "sapper", "starfall_bastion:rig_sapper",
            "medic", "starfall_bastion:rig_medic",
            "heavy", "starfall_bastion:rig_heavy"
    );
    private static final Set<String> CLASS_TAGS = Set.of(
            "sb_class_assault", "sb_class_sapper", "sb_class_medic", "sb_class_heavy"
    );

    private static volatile boolean reflectionInit = false;
    private static Method mPrsIsBleeding;
    private static Method mCuriosGetInv;
    private static Method mCuriosGetStacksHandler;
    private static Method mCuriosSetEquipped;
    private static Method mHandlerGetStacks;
    private static Method mDynGetSlots;
    private static Method mDynGetStack;
    private static Method mDynSetStack;

    private StarfallBackpackBridge() {
    }

    public static void init() {
        if (!REGISTERED.compareAndSet(false, true)) return;
        ensureReflection();
        NeoForge.EVENT_BUS.addListener(StarfallBackpackBridge::onServerTickPost);
    }

    private static synchronized void ensureReflection() {
        if (reflectionInit) return;
        reflectionInit = true;
        try {
            Class<?> prs = Class.forName("team.creative.playerrevive.server.PlayerReviveServer");
            mPrsIsBleeding = prs.getMethod("isBleeding", Player.class);
        } catch (Throwable ignored) {
        }
        try {
            Class<?> cApi = Class.forName("top.theillusivec4.curios.api.CuriosApi");
            mCuriosGetInv = cApi.getMethod("getCuriosInventory", LivingEntity.class);
            Class<?> cInv = Class.forName("top.theillusivec4.curios.api.type.capability.ICuriosItemHandler");
            mCuriosGetStacksHandler = cInv.getMethod("getStacksHandler", String.class);
            mCuriosSetEquipped = cInv.getMethod("setEquippedCurio", String.class, int.class, ItemStack.class);
            Class<?> cStacks = Class.forName("top.theillusivec4.curios.api.type.inventory.ICurioStacksHandler");
            mHandlerGetStacks = cStacks.getMethod("getStacks");
            Class<?> cDyn = Class.forName("top.theillusivec4.curios.api.type.inventory.IDynamicStackHandler");
            mDynGetSlots = cDyn.getMethod("getSlots");
            mDynGetStack = cDyn.getMethod("getStackInSlot", int.class);
            mDynSetStack = cDyn.getMethod("setStackInSlot", int.class, ItemStack.class);
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBackpackBridge] Curios reflection partial/unavailable: {}", t.toString());
        }
    }

    public static boolean isPlayerBleeding(ServerPlayer sp) {
        if (sp == null) return false;
        ensureReflection();
        if (mPrsIsBleeding == null) return false;
        try {
            return Boolean.TRUE.equals(mPrsIsBleeding.invoke(null, sp));
        } catch (Throwable ignored) {
            return false;
        }
    }

    private static void onServerTickPost(ServerTickEvent.Post event) {
        if (event == null) return;
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        if ((srv.getTickCount() % 20) != 0) return;
        // Periodically clear any legacy overlapping back-slot Oritech exo battery if a class rig is active
        ensureReflection();
        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            if (sp == null || !sp.getTags().contains("sb_class_rig")) continue;
            hideOverlappingBackBattery(sp);
        }
    }

    private static void hideOverlappingBackBattery(ServerPlayer sp) {
        if (sp == null || mCuriosGetInv == null || mCuriosGetStacksHandler == null
                || mHandlerGetStacks == null || mDynGetSlots == null || mDynGetStack == null || mDynSetStack == null) {
            return;
        }
        try {
            Optional<?> opt = (Optional<?>) mCuriosGetInv.invoke(null, sp);
            if (opt == null || opt.isEmpty()) return;
            Object invH = opt.get();
            Optional<?> optBack = (Optional<?>) mCuriosGetStacksHandler.invoke(invH, CURIOS_LEGACY_BACK_SLOT);
            if (optBack == null || optBack.isEmpty()) return;
            Object stacksH = mHandlerGetStacks.invoke(optBack.get());
            int n = ((Number) mDynGetSlots.invoke(stacksH)).intValue();
            for (int i = 0; i < n; i++) {
                ItemStack st = (ItemStack) mDynGetStack.invoke(stacksH, i);
                if (st == null || st.isEmpty()) continue;
                ResourceLocation key = BuiltInRegistries.ITEM.getKey(st.getItem());
                if (key != null && "oritech".equals(key.getNamespace()) && key.getPath().startsWith("exo_")) {
                    mDynSetStack.invoke(stacksH, i, ItemStack.EMPTY);
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private static boolean isRigItemStack(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        return key != null && "starfall_bastion".equals(key.getNamespace()) && key.getPath().startsWith("rig_");
    }

    /**
     * Equip the 4-class visual rig ("assault", "sapper", "medic", "heavy") into Curios "class_rig".
     */
    public static String equipClassRig(ServerPlayer sp, String classId) {
        if (sp == null || classId == null || classId.isBlank()) return "INVALID";
        String norm = classId.trim().toLowerCase(Locale.ROOT);
        String itemId = CLASS_RIG_ITEMS.get(norm);
        if (itemId == null) return "INVALID";

        ensureReflection();
        ResourceLocation rl = ResourceLocation.tryParse(itemId);
        Item item = rl != null ? BuiltInRegistries.ITEM.get(rl) : Items.AIR;
        if (item == Items.AIR) {
            LOGGER.warn("[StarfallBackpackBridge] Rig item missing from registry: {}", itemId);
            return "UNAVAILABLE";
        }

        ItemStack rigStack = new ItemStack(item, 1);
        boolean placedCurios = false;
        if (mCuriosGetInv != null && mCuriosGetStacksHandler != null && mHandlerGetStacks != null && mDynGetSlots != null) {
            try {
                Optional<?> opt = (Optional<?>) mCuriosGetInv.invoke(null, sp);
                if (opt != null && opt.isPresent()) {
                    Object invH = opt.get();
                    Optional<?> optRig = (Optional<?>) mCuriosGetStacksHandler.invoke(invH, CURIOS_CLASS_RIG_SLOT);
                    if (optRig != null && optRig.isPresent()) {
                        Object stacksH = mHandlerGetStacks.invoke(optRig.get());
                        int n = ((Number) mDynGetSlots.invoke(stacksH)).intValue();
                        if (n > 0) {
                            if (mDynSetStack != null) {
                                mDynSetStack.invoke(stacksH, 0, rigStack);
                                placedCurios = true;
                            } else if (mCuriosSetEquipped != null) {
                                mCuriosSetEquipped.invoke(invH, CURIOS_CLASS_RIG_SLOT, 0, rigStack);
                                placedCurios = true;
                            }
                        }
                    }
                }
            } catch (Throwable t) {
                LOGGER.warn("[StarfallBackpackBridge] equipClassRig Curios failed: {}", t.toString());
            }
        }

        for (String oldTag : CLASS_TAGS) {
            sp.removeTag(oldTag);
        }
        sp.addTag("sb_class_" + norm);
        sp.addTag("sb_class_rig");
        hideOverlappingBackBattery(sp);

        if (!placedCurios) {
            // Clean fallback: remove old rig items in inventory before placing if Curios slot unavailable
            Inventory inv = sp.getInventory();
            for (int i = 0; i < inv.getContainerSize(); i++) {
                if (isRigItemStack(inv.getItem(i))) {
                    inv.setItem(i, ItemStack.EMPTY);
                }
            }
            if (!inv.add(rigStack)) {
                sp.drop(rigStack, false);
            }
        }
        sp.getInventory().setChanged();
        if (sp.inventoryMenu != null) sp.inventoryMenu.broadcastChanges();
        return "OK_EQUIPPED";
    }

    public static void clearPlayerRigs(ServerPlayer sp) {
        if (sp == null) return;
        ensureReflection();
        try {
            if (mCuriosGetInv != null && mCuriosGetStacksHandler != null
                    && mHandlerGetStacks != null && mDynGetSlots != null && mDynGetStack != null && mDynSetStack != null) {
                Optional<?> opt = (Optional<?>) mCuriosGetInv.invoke(null, sp);
                if (opt != null && opt.isPresent()) {
                    Object invH = opt.get();
                    for (String slotId : new String[]{CURIOS_CLASS_RIG_SLOT, CURIOS_LEGACY_BACK_SLOT}) {
                        Optional<?> optSlot = (Optional<?>) mCuriosGetStacksHandler.invoke(invH, slotId);
                        if (optSlot != null && optSlot.isPresent()) {
                            Object stacksH = mHandlerGetStacks.invoke(optSlot.get());
                            int n = ((Number) mDynGetSlots.invoke(stacksH)).intValue();
                            for (int i = 0; i < n; i++) {
                                ItemStack st = (ItemStack) mDynGetStack.invoke(stacksH, i);
                                if (isRigItemStack(st)) {
                                    mDynSetStack.invoke(stacksH, i, ItemStack.EMPTY);
                                }
                            }
                        }
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        try {
            Inventory inv = sp.getInventory();
            for (int i = 0; i < inv.getContainerSize(); i++) {
                if (isRigItemStack(inv.getItem(i))) {
                    inv.setItem(i, ItemStack.EMPTY);
                }
            }
            for (String oldTag : CLASS_TAGS) {
                sp.removeTag(oldTag);
            }
            sp.removeTag("sb_class_rig");
            inv.setChanged();
            if (sp.inventoryMenu != null) sp.inventoryMenu.broadcastChanges();
        } catch (Throwable ignored) {
        }
    }

    /**
     * Compatibility alias kept so any Stage-1/Stage-2 caller clearing carried rigs works cleanly.
     */
    public static void clearPlayerBackpacks(ServerPlayer sp) {
        clearPlayerRigs(sp);
    }

    /**
     * Compatibility no-op for legacy backpack upgrade callers; routes to equipClassRig when matching.
     */
    public static String equipOrUpgradeBackpack(ServerPlayer sp, String targetId) {
        if (targetId != null && CLASS_RIG_ITEMS.containsKey(targetId.trim().toLowerCase(Locale.ROOT))) {
            return equipClassRig(sp, targetId);
        }
        return "UNAVAILABLE";
    }
}
