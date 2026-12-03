package com.starfall.bridge;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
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
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Reflection bridge for SophisticatedBackpacks + Curios + PlayerRevive:
 * 1. Pauses Feeding Upgrades while a player is bleeding out in PlayerRevive.
 * 2. Auto-equips / upgrades player backpacks in Curios "back" slot preserving contents.
 * 3. Installs backpack upgrades directly into the player's equipped/carried backpack.
 */
public final class StarfallBackpackBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger(StarfallBackpackBridge.class);
    private static final AtomicBoolean REGISTERED = new AtomicBoolean(false);
    private static final Set<UUID> PAUSED_BLEEDING_PLAYERS = ConcurrentHashMap.newKeySet();

    private static volatile boolean reflectionInit = false;
    private static Method mPrsIsBleeding;
    private static Method mCuriosGetInv;
    private static Method mCuriosGetStacksHandler;
    private static Method mCuriosSetEquipped;
    private static Method mHandlerGetStacks;
    private static Method mDynGetSlots;
    private static Method mDynGetStack;
    private static Method mDynSetStack;

    private static Class<?> clsBackpackItem;
    private static Method mBpItemGetSlots;
    private static Method mBpItemGetUpgSlots;
    private static Method mBpFromStack;
    private static Method mBpGetUpgradeHandler;
    private static Method mBpSetSlotNumbers;
    private static Method mBpGetContentsUuid;
    private static Method mBpSetContentsUuid;
    private static Method mBpOnContentsNbtUpdated;
    private static Method mUpgGetSlots;
    private static Method mUpgGetStack;
    private static Method mUpgSetStack;
    private static Method mUpgSaveInv;
    private static Method mUpgRefreshWrappers;
    private static Method mUpgGetSlotWrappers;
    private static Method mUpgRefreshTypeWrappers;

    private static Class<?> clsFeedingWrapper;
    private static Method mFeedIsEnabled;
    private static Method mFeedSetEnabled;

    private static int tickDiv = 0;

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
        try {
            clsBackpackItem = Class.forName("net.p3pp3rf1y.sophisticatedbackpacks.backpack.BackpackItem");
            mBpItemGetSlots = clsBackpackItem.getMethod("getNumberOfSlots");
            mBpItemGetUpgSlots = clsBackpackItem.getMethod("getNumberOfUpgradeSlots");

            Class<?> clsBw = Class.forName("net.p3pp3rf1y.sophisticatedbackpacks.backpack.wrapper.BackpackWrapper");
            mBpFromStack = clsBw.getMethod("fromStack", ItemStack.class);

            Class<?> clsIBw = Class.forName("net.p3pp3rf1y.sophisticatedbackpacks.backpack.wrapper.IBackpackWrapper");
            Class<?> clsISw = Class.forName("net.p3pp3rf1y.sophisticatedcore.api.IStorageWrapper");
            mBpGetUpgradeHandler = clsISw.getMethod("getUpgradeHandler");
            mBpSetSlotNumbers = clsIBw.getMethod("setSlotNumbers", int.class, int.class);
            mBpGetContentsUuid = clsISw.getMethod("getContentsUuid");
            mBpOnContentsNbtUpdated = clsISw.getMethod("onContentsNbtUpdated");
            mBpSetContentsUuid = clsIBw.getMethod("setContentsUuid", UUID.class);

            Class<?> clsUh = Class.forName("net.p3pp3rf1y.sophisticatedcore.upgrades.UpgradeHandler");
            mUpgGetSlots = clsUh.getMethod("getSlots");
            mUpgGetStack = clsUh.getMethod("getStackInSlot", int.class);
            mUpgSetStack = clsUh.getMethod("setStackInSlot", int.class, ItemStack.class);
            mUpgSaveInv = clsUh.getMethod("saveInventory");
            mUpgRefreshWrappers = clsUh.getMethod("refreshUpgradeWrappers");
            mUpgGetSlotWrappers = clsUh.getMethod("getSlotWrappers");
            mUpgRefreshTypeWrappers = clsUh.getMethod("refreshWrappersThatImplementAndTypeWrappers");

            clsFeedingWrapper = Class.forName("net.p3pp3rf1y.sophisticatedcore.upgrades.feeding.FeedingUpgradeWrapper");
            Class<?> clsBase = Class.forName("net.p3pp3rf1y.sophisticatedcore.upgrades.UpgradeWrapperBase");
            mFeedIsEnabled = clsBase.getMethod("isEnabled");
            mFeedSetEnabled = clsBase.getMethod("setEnabled", boolean.class);
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBackpackBridge] SophisticatedBackpacks reflection partial/unavailable: {}", t.toString());
        }
    }

    private static boolean isPlayerBleeding(ServerPlayer sp) {
        if (sp == null || mPrsIsBleeding == null) return false;
        try {
            return Boolean.TRUE.equals(mPrsIsBleeding.invoke(null, sp));
        } catch (Throwable ignored) {
            return false;
        }
    }

    private static void onServerTickPost(ServerTickEvent.Post event) {
        if (event == null || (++tickDiv % 5) != 0) return;
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        ensureReflection();
        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            if (sp == null) continue;
            UUID uid = sp.getUUID();
            boolean bleeding = isPlayerBleeding(sp);
            if (bleeding) {
                PAUSED_BLEEDING_PLAYERS.add(uid);
                setPlayerFeedingPaused(sp, true);
            } else if (PAUSED_BLEEDING_PLAYERS.remove(uid)) {
                setPlayerFeedingPaused(sp, false);
            }
        }
    }

    private static boolean isBackpackStack(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        if (clsBackpackItem != null && clsBackpackItem.isInstance(stack.getItem())) return true;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        return key != null && "sophisticatedbackpacks".equals(key.getNamespace()) && key.getPath().endsWith("backpack");
    }

    private record BackpackLoc(boolean inCurios, int slotIdx, ItemStack stack, Object curiosDynHandler) {
    }

    private static BackpackLoc findPlayerBackpack(ServerPlayer sp) {
        if (sp == null) return null;
        ensureReflection();
        if (mCuriosGetInv != null && mCuriosGetStacksHandler != null && mHandlerGetStacks != null && mDynGetSlots != null && mDynGetStack != null) {
            try {
                Optional<?> opt = (Optional<?>) mCuriosGetInv.invoke(null, sp);
                if (opt != null && opt.isPresent()) {
                    Object invH = opt.get();
                    Optional<?> optBack = (Optional<?>) mCuriosGetStacksHandler.invoke(invH, "back");
                    if (optBack != null && optBack.isPresent()) {
                        Object stacksH = mHandlerGetStacks.invoke(optBack.get());
                        int n = ((Number) mDynGetSlots.invoke(stacksH)).intValue();
                        for (int i = 0; i < n; i++) {
                            ItemStack st = (ItemStack) mDynGetStack.invoke(stacksH, i);
                            if (isBackpackStack(st)) {
                                return new BackpackLoc(true, i, st, stacksH);
                            }
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        Inventory inv = sp.getInventory();
        for (int i = 0; i < inv.getContainerSize(); i++) {
            ItemStack st = inv.getItem(i);
            if (isBackpackStack(st)) {
                return new BackpackLoc(false, i, st, null);
            }
        }
        return null;
    }

    private static List<BackpackLoc> findAllPlayerBackpacks(ServerPlayer sp) {
        List<BackpackLoc> list = new ArrayList<>();
        if (sp == null) return list;
        ensureReflection();
        if (mCuriosGetInv != null && mCuriosGetStacksHandler != null && mHandlerGetStacks != null && mDynGetSlots != null && mDynGetStack != null) {
            try {
                Optional<?> opt = (Optional<?>) mCuriosGetInv.invoke(null, sp);
                if (opt != null && opt.isPresent()) {
                    Object invH = opt.get();
                    Optional<?> optBack = (Optional<?>) mCuriosGetStacksHandler.invoke(invH, "back");
                    if (optBack != null && optBack.isPresent()) {
                        Object stacksH = mHandlerGetStacks.invoke(optBack.get());
                        int n = ((Number) mDynGetSlots.invoke(stacksH)).intValue();
                        for (int i = 0; i < n; i++) {
                            ItemStack st = (ItemStack) mDynGetStack.invoke(stacksH, i);
                            if (isBackpackStack(st)) {
                                list.add(new BackpackLoc(true, i, st, stacksH));
                            }
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        Inventory inv = sp.getInventory();
        for (int i = 0; i < inv.getContainerSize(); i++) {
            ItemStack st = inv.getItem(i);
            if (isBackpackStack(st)) {
                list.add(new BackpackLoc(false, i, st, null));
            }
        }
        return list;
    }

    private static void saveBackSlot(ServerPlayer sp, BackpackLoc loc, ItemStack updated) {
        if (loc == null) return;
        try {
            if (loc.inCurios() && loc.curiosDynHandler() != null && mDynSetStack != null) {
                mDynSetStack.invoke(loc.curiosDynHandler(), loc.slotIdx(), updated);
            } else if (!loc.inCurios()) {
                sp.getInventory().setItem(loc.slotIdx(), updated);
            }
        } catch (Throwable ignored) {
        }
    }

    public static int setPlayerFeedingPaused(ServerPlayer sp, boolean pause) {
        if (sp == null) return 0;
        ensureReflection();
        if (mBpFromStack == null || mBpGetUpgradeHandler == null || mUpgGetSlotWrappers == null || clsFeedingWrapper == null) {
            return 0;
        }
        int toggled = 0;
        boolean wantEnabled = !pause;
        for (BackpackLoc loc : findAllPlayerBackpacks(sp)) {
            try {
                Object bw = mBpFromStack.invoke(null, loc.stack());
                Object uh = mBpGetUpgradeHandler.invoke(bw);
                if (uh == null) continue;
                Map<?, ?> slotWrappers = (Map<?, ?>) mUpgGetSlotWrappers.invoke(uh);
                if (slotWrappers == null || slotWrappers.isEmpty()) continue;
                boolean changed = false;
                for (Object fw : slotWrappers.values()) {
                    if (fw == null || !clsFeedingWrapper.isInstance(fw)) continue;
                    boolean cur = Boolean.TRUE.equals(mFeedIsEnabled.invoke(fw));
                    if (cur != wantEnabled) {
                        mFeedSetEnabled.invoke(fw, wantEnabled);
                        toggled++;
                        changed = true;
                    }
                }
                if (changed) {
                    if (mUpgSaveInv != null) mUpgSaveInv.invoke(uh);
                    if (mUpgRefreshTypeWrappers != null) mUpgRefreshTypeWrappers.invoke(uh);
                    saveBackSlot(sp, loc, loc.stack());
                }
            } catch (Throwable ignored) {
            }
        }
        return toggled;
    }

    private static int backpackTierOf(String id) {
        if ("sophisticatedbackpacks:backpack".equals(id)) return 1;
        if ("sophisticatedbackpacks:iron_backpack".equals(id)) return 2;
        if ("sophisticatedbackpacks:gold_backpack".equals(id)) return 2;
        if ("sophisticatedbackpacks:diamond_backpack".equals(id)) return 3;
        if ("sophisticatedbackpacks:netherite_backpack".equals(id)) return 4;
        return 0;
    }

    private static void ensureBackpackStorageInitialized(Object bw) {
        if (bw == null || mBpGetContentsUuid == null || mBpSetContentsUuid == null) return;
        try {
            Optional<?> optUuid = (Optional<?>) mBpGetContentsUuid.invoke(bw);
            if (optUuid == null || optUuid.isEmpty()) {
                mBpSetContentsUuid.invoke(bw, UUID.randomUUID());
                if (mBpOnContentsNbtUpdated != null) {
                    mBpOnContentsNbtUpdated.invoke(bw);
                }
            }
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBackpackBridge] ensureBackpackStorageInitialized failed: {}", t.toString());
        }
    }

    public static String equipOrUpgradeBackpack(ServerPlayer sp, String targetItemId) {
        if (sp == null || targetItemId == null || targetItemId.isEmpty()) return "INVALID";
        ensureReflection();
        int targetTier = backpackTierOf(targetItemId);
        if (targetTier <= 0) return "INVALID";
        ResourceLocation rl = ResourceLocation.tryParse(targetItemId);
        Item item = rl != null ? BuiltInRegistries.ITEM.get(rl) : Items.AIR;
        if (item == Items.AIR) return "INVALID";

        BackpackLoc existing = findPlayerBackpack(sp);
        if (existing != null) {
            ResourceLocation curKey = BuiltInRegistries.ITEM.getKey(existing.stack().getItem());
            int curTier = backpackTierOf(curKey != null ? curKey.toString() : "");
            if (curTier >= targetTier) {
                return "ALREADY_OWNED";
            }
        }

        ItemStack newStack = new ItemStack(item, 1);
        boolean upgraded = false;
        if (existing != null && mBpFromStack != null) {
            try {
                newStack.applyComponents(existing.stack().getComponents());
                Object newBw = mBpFromStack.invoke(null, newStack);
                ensureBackpackStorageInitialized(newBw);
                if (clsBackpackItem != null && clsBackpackItem.isInstance(item) && mBpSetSlotNumbers != null) {
                    int slots = ((Number) mBpItemGetSlots.invoke(item)).intValue();
                    int upgSlots = ((Number) mBpItemGetUpgSlots.invoke(item)).intValue();
                    mBpSetSlotNumbers.invoke(newBw, slots, upgSlots);
                }
                upgraded = true;
            } catch (Throwable t) {
                LOGGER.warn("[StarfallBackpackBridge] Upgrade copy failed: {}", t.toString());
            }
        } else if (mBpFromStack != null) {
            try {
                Object newBw = mBpFromStack.invoke(null, newStack);
                ensureBackpackStorageInitialized(newBw);
                if (clsBackpackItem != null && clsBackpackItem.isInstance(item) && mBpSetSlotNumbers != null) {
                    int slots = ((Number) mBpItemGetSlots.invoke(item)).intValue();
                    int upgSlots = ((Number) mBpItemGetUpgSlots.invoke(item)).intValue();
                    mBpSetSlotNumbers.invoke(newBw, slots, upgSlots);
                }
            } catch (Throwable t) {
                LOGGER.warn("[StarfallBackpackBridge] Initial setup failed: {}", t.toString());
            }
        }

        boolean placedCurios = false;
        if (mCuriosGetInv != null && mCuriosSetEquipped != null && mCuriosGetStacksHandler != null && mHandlerGetStacks != null && mDynGetSlots != null && mDynGetStack != null) {
            try {
                Optional<?> opt = (Optional<?>) mCuriosGetInv.invoke(null, sp);
                if (opt != null && opt.isPresent()) {
                    Object invH = opt.get();
                    Optional<?> optBack = (Optional<?>) mCuriosGetStacksHandler.invoke(invH, "back");
                    if (optBack != null && optBack.isPresent()) {
                        Object stacksH = mHandlerGetStacks.invoke(optBack.get());
                        int n = ((Number) mDynGetSlots.invoke(stacksH)).intValue();
                        if (n > 0) {
                            if (existing != null && existing.inCurios()) {
                                mDynSetStack.invoke(existing.curiosDynHandler(), existing.slotIdx(), newStack);
                                placedCurios = true;
                            } else if (mDynSetStack != null) {
                                ItemStack cur0 = (ItemStack) mDynGetStack.invoke(stacksH, 0);
                                if (cur0.isEmpty()) {
                                    mDynSetStack.invoke(stacksH, 0, newStack);
                                    placedCurios = true;
                                }
                            } else if (mCuriosSetEquipped != null) {
                                ItemStack cur0 = (ItemStack) mDynGetStack.invoke(stacksH, 0);
                                if (cur0.isEmpty()) {
                                    mCuriosSetEquipped.invoke(invH, "back", 0, newStack);
                                    placedCurios = true;
                                }
                            }
                        }
                    }
                }
            } catch (Throwable t) {
                LOGGER.warn("[StarfallBackpackBridge] Curios equip failed: {}", t.toString());
            }
        }

        if (placedCurios) {
            if (existing != null && !existing.inCurios()) {
                sp.getInventory().setItem(existing.slotIdx(), ItemStack.EMPTY);
            }
        } else if (existing != null && !existing.inCurios()) {
            sp.getInventory().setItem(existing.slotIdx(), newStack);
        } else {
            if (!sp.getInventory().add(newStack)) {
                sp.drop(newStack, false);
            }
        }
        sp.getInventory().setChanged();
        if (sp.inventoryMenu != null) sp.inventoryMenu.broadcastChanges();
        return upgraded ? "OK_UPGRADED" : "OK_EQUIPPED";
    }

    public static String installBackpackUpgrade(ServerPlayer sp, String upgradeItemId) {
        if (sp == null || upgradeItemId == null || upgradeItemId.isEmpty()) return "INVALID";
        ensureReflection();
        if (mBpFromStack == null || mBpGetUpgradeHandler == null || mUpgGetSlots == null || mUpgGetStack == null || mUpgSetStack == null) {
            return "UNAVAILABLE";
        }
        BackpackLoc loc = findPlayerBackpack(sp);
        if (loc == null) return "NO_BACKPACK";

        ResourceLocation rl = ResourceLocation.tryParse(upgradeItemId);
        Item upgItem = rl != null ? BuiltInRegistries.ITEM.get(rl) : Items.AIR;
        if (upgItem == Items.AIR) return "INVALID";

        try {
            Object bw = mBpFromStack.invoke(null, loc.stack());
            ensureBackpackStorageInitialized(bw);
            Object uh = mBpGetUpgradeHandler.invoke(bw);
            if (uh == null) return "UNAVAILABLE";
            int n = ((Number) mUpgGetSlots.invoke(uh)).intValue();
            int freeSlot = -1;
            for (int i = 0; i < n; i++) {
                ItemStack cur = (ItemStack) mUpgGetStack.invoke(uh, i);
                if (cur.isEmpty()) {
                    if (freeSlot < 0) freeSlot = i;
                } else {
                    ResourceLocation curKey = BuiltInRegistries.ITEM.getKey(cur.getItem());
                    if (curKey != null && upgradeItemId.equals(curKey.toString())) {
                        return "ALREADY_INSTALLED";
                    }
                }
            }
            if (freeSlot < 0) return "SLOTS_FULL";
            mUpgSetStack.invoke(uh, freeSlot, new ItemStack(upgItem, 1));
            if (mUpgSaveInv != null) mUpgSaveInv.invoke(uh);
            if (mUpgRefreshWrappers != null) mUpgRefreshWrappers.invoke(uh);
            saveBackSlot(sp, loc, loc.stack());
            sp.getInventory().setChanged();
            if (sp.inventoryMenu != null) sp.inventoryMenu.broadcastChanges();
            return "OK_INSTALLED";
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBackpackBridge] installBackpackUpgrade failed: {}", t.toString());
            return "UNAVAILABLE";
        }
    }

    public static void clearPlayerBackpacks(ServerPlayer sp) {
        if (sp == null) return;
        ensureReflection();
        try {
            if (mCuriosGetInv != null && mCuriosGetStacksHandler != null && mHandlerGetStacks != null && mDynGetSlots != null && mDynGetStack != null && mDynSetStack != null) {
                Optional<?> opt = (Optional<?>) mCuriosGetInv.invoke(null, sp);
                if (opt != null && opt.isPresent()) {
                    Object invH = opt.get();
                    Optional<?> optBack = (Optional<?>) mCuriosGetStacksHandler.invoke(invH, "back");
                    if (optBack != null && optBack.isPresent()) {
                        Object stacksH = mHandlerGetStacks.invoke(optBack.get());
                        int n = ((Number) mDynGetSlots.invoke(stacksH)).intValue();
                        for (int i = 0; i < n; i++) {
                            ItemStack st = (ItemStack) mDynGetStack.invoke(stacksH, i);
                            if (isBackpackStack(st)) {
                                mDynSetStack.invoke(stacksH, i, ItemStack.EMPTY);
                            }
                        }
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        try {
            Inventory inv = sp.getInventory();
            for (int i = 0; i < 36; i++) {
                if (isBackpackStack(inv.getItem(i))) {
                    inv.setItem(i, ItemStack.EMPTY);
                }
            }
            inv.setChanged();
            if (sp.inventoryMenu != null) sp.inventoryMenu.broadcastChanges();
        } catch (Throwable ignored) {
        }
    }
}
