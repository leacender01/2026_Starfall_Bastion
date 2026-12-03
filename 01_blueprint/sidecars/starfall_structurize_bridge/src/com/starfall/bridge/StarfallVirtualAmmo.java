package com.starfall.bridge;

import com.tacz.guns.api.TimelessAPI;
import com.tacz.guns.api.entity.IGunOperator;
import com.tacz.guns.api.event.common.GunFinishReloadEvent;
import com.tacz.guns.api.event.common.GunReloadEvent;
import com.tacz.guns.api.event.common.GunShootEvent;
import com.tacz.guns.api.item.IAmmo;
import com.tacz.guns.api.item.IAmmoBox;
import com.tacz.guns.api.item.IGun;
import com.tacz.guns.resource.pojo.data.gun.Bolt;
import net.minecraft.core.component.DataComponents;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.CustomData;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.common.util.TriState;
import net.neoforged.neoforge.event.entity.EntityJoinLevelEvent;
import net.neoforged.neoforge.event.entity.item.ItemTossEvent;
import net.neoforged.neoforge.event.entity.player.ItemEntityPickupEvent;
import net.neoforged.neoforge.event.entity.player.PlayerContainerEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;

import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

public final class StarfallVirtualAmmo {
    public static final String DATA_KEY = "sb_virtual_ammo";
    public static final String TAG_SYNCED = "sb_va_synced";
    private static final AtomicBoolean INITIALIZED = new AtomicBoolean(false);
    private static final Map<UUID, Long> RELOAD_GUARD_UNTIL_MS = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> DUP_GUN_WARN_AT_MS = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_SHOT_AT_MS = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_AUTO_BOLT_MS = new ConcurrentHashMap<>();
    private static final java.util.concurrent.atomic.AtomicInteger AUTO_BOLT_RECOVERIES = new java.util.concurrent.atomic.AtomicInteger(0);
    private static final long RELOAD_GUARD_TIMEOUT_MS = 12000L;
    private static final int[] INVENTORY_SLOTS;

    static {
        INVENTORY_SLOTS = new int[37];
        for (int i = 0; i < 36; i++) {
            INVENTORY_SLOTS[i] = i;
        }
        INVENTORY_SLOTS[36] = 40; // offhand
    }

    private StarfallVirtualAmmo() {
    }

    public static void init() {
        if (!INITIALIZED.compareAndSet(false, true)) return;
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualAmmo::onServerTick);
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, StarfallVirtualAmmo::onGunShoot);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallVirtualAmmo::onGunReload);
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, StarfallVirtualAmmo::onGunFinishReload);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallVirtualAmmo::onItemToss);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallVirtualAmmo::onItemPickupPre);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualAmmo::onMobJoinLevel);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualAmmo::onPlayerClone);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualAmmo::onPlayerLoggedIn);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallVirtualAmmo::onContainerClose);
    }

    private static CompoundTag getBank(ServerPlayer player) {
        CompoundTag root = ((IEntityExtension) (Object) player).getPersistentData();
        if (!root.contains(DATA_KEY, 10)) {
            root.put(DATA_KEY, new CompoundTag());
        }
        return root.getCompound(DATA_KEY);
    }

    public static int getAmmo(ServerPlayer player, String ammoId) {
        if (player == null || ammoId == null || ammoId.isEmpty()) return 0;
        return Math.max(0, getBank(player).getInt(ammoId));
    }

    public static int addAmmo(ServerPlayer player, String ammoId, int amount) {
        if (player == null || ammoId == null || ammoId.isEmpty() || amount == 0) {
            return (player != null && ammoId != null) ? getAmmo(player, ammoId) : 0;
        }
        CompoundTag bank = getBank(player);
        long next = Math.max(0L, Math.min(Integer.MAX_VALUE, (long) bank.getInt(ammoId) + (long) amount));
        bank.putInt(ammoId, (int) next);
        syncGunsOnly(player);
        StarfallVirtualEconomy.sendHudSync(player);
        return (int) next;
    }

    public static Map<String, Integer> getAmmoMap(ServerPlayer player) {
        Map<String, Integer> out = new LinkedHashMap<>();
        if (player == null) return out;
        CompoundTag bank = getBank(player);
        for (String key : bank.getAllKeys()) {
            int val = Math.max(0, bank.getInt(key));
            out.put(key, val);
        }
        return out;
    }

    public static String formatSummary(ServerPlayer player) {
        if (player == null) return "§e[虛擬彈藥庫] §f無法查詢";
        CompoundTag bank = getBank(player);
        StringBuilder sb = new StringBuilder();
        int shown = 0;
        for (String key : bank.getAllKeys()) {
            int val = bank.getInt(key);
            if (val <= 0) continue;
            if (shown > 0) sb.append(" §7| ");
            sb.append("§e").append(shortAmmoName(key)).append("§f:").append(val);
            shown++;
        }
        if (shown == 0) {
            return "§e[虛擬彈藥庫] §f目前庫存為 0（購買子彈將自動入庫、不佔背包，持槍按 R 即可換彈）";
        }
        return "§6[虛擬彈藥庫] " + sb;
    }

    private static String shortAmmoName(String ammoId) {
        int colon = ammoId.indexOf(':');
        return (colon >= 0 && colon + 1 < ammoId.length()) ? ammoId.substring(colon + 1) : ammoId;
    }

    private static ResourceLocation resolveGunAmmoId(IGun iGun, ItemStack stack) {
        try {
            ResourceLocation gunId = iGun.getGunId(stack);
            if (gunId == null) return null;
            return TimelessAPI.getCommonGunIndex(gunId)
                    .map(idx -> idx.getGunData() != null ? idx.getGunData().getAmmoId() : null)
                    .orElse(null);
        } catch (Throwable ignored) {
            return null;
        }
    }

    private static int readSyncedTag(ItemStack stack) {
        CustomData cd = stack.get(DataComponents.CUSTOM_DATA);
        if (cd == null) return -1;
        CompoundTag tag = cd.copyTag();
        return tag.contains(TAG_SYNCED) ? tag.getInt(TAG_SYNCED) : -1;
    }

    private static void writeSyncedTag(ItemStack stack, int value) {
        CustomData cd = stack.get(DataComponents.CUSTOM_DATA);
        CompoundTag tag = (cd != null) ? cd.copyTag() : new CompoundTag();
        tag.putInt(TAG_SYNCED, Math.max(0, value));
        stack.set(DataComponents.CUSTOM_DATA, CustomData.of(tag));
    }

    private static void clearSyncedTag(ItemStack stack) {
        CustomData cd = stack.get(DataComponents.CUSTOM_DATA);
        if (cd == null) return;
        CompoundTag tag = cd.copyTag();
        if (tag.contains(TAG_SYNCED)) {
            tag.remove(TAG_SYNCED);
            stack.set(DataComponents.CUSTOM_DATA, CustomData.of(tag));
        }
    }

    public static void syncPlayer(ServerPlayer player) {
        if (player == null || player.isRemoved()) return;
        try {
            Inventory inv = player.getInventory();
            if (inv == null) return;
            CompoundTag bank = getBank(player);
            Map<String, Integer> absorbed = null;
            boolean invDirty = false;

            // Pass 0: Strip synthetic DummyAmmo from any gun placed inside external chests/containers
            if (player.containerMenu != null && player.containerMenu != player.inventoryMenu) {
                sanitizeExternalContainerGuns(player, player.containerMenu);
            }

            // Pass 1: Absorb carried TaCZ ammo inside MerchantMenu & inventory TaCZ ammo into bank
            if (player.containerMenu instanceof net.minecraft.world.inventory.MerchantMenu) {
                ItemStack carried = player.containerMenu.getCarried();
                if (!carried.isEmpty() && carried.getItem() instanceof IAmmo carriedAmmo) {
                    ResourceLocation cid = carriedAmmo.getAmmoId(carried);
                    int cCnt = carried.getCount();
                    if (cid != null && cCnt > 0) {
                        String key = cid.toString();
                        long next = Math.max(0L, Math.min(Integer.MAX_VALUE, (long) bank.getInt(key) + (long) cCnt));
                        bank.putInt(key, (int) next);
                        player.containerMenu.setCarried(ItemStack.EMPTY);
                        invDirty = true;
                        if (absorbed == null) absorbed = new LinkedHashMap<>();
                        absorbed.merge(key, cCnt, Integer::sum);
                    }
                }
            }
            for (int slot : INVENTORY_SLOTS) {
                ItemStack stack = inv.getItem(slot);
                if (stack.isEmpty()) continue;

                if (stack.getItem() instanceof IAmmo iAmmo) {
                    ResourceLocation id = iAmmo.getAmmoId(stack);
                    int cnt = stack.getCount();
                    if (id != null && cnt > 0) {
                        String key = id.toString();
                        long next = Math.max(0L, Math.min(Integer.MAX_VALUE, (long) bank.getInt(key) + (long) cnt));
                        bank.putInt(key, (int) next);
                        inv.setItem(slot, ItemStack.EMPTY);
                        invDirty = true;
                        if (absorbed == null) absorbed = new LinkedHashMap<>();
                        absorbed.merge(key, cnt, Integer::sum);
                    }
                } else if (stack.getItem() instanceof IAmmoBox box && !box.isCreative(stack) && !box.isAllTypeCreative(stack)) {
                    int cnt = box.getAmmoCount(stack);
                    ResourceLocation id = box.getAmmoId(stack);
                    if (id != null && cnt > 0) {
                        String key = id.toString();
                        long next = Math.max(0L, Math.min(Integer.MAX_VALUE, (long) bank.getInt(key) + (long) cnt));
                        bank.putInt(key, (int) next);
                        box.setAmmoCount(stack, 0);
                        invDirty = true;
                        if (absorbed == null) absorbed = new LinkedHashMap<>();
                        absorbed.merge(key, cnt, Integer::sum);
                    }
                }
            }

            // Pass 2: Account for reload delta spent on any TaCZ gun in inventory
            boolean bankSpent = false;
            boolean guardMainhand = isReloadGuarded(player);
            int selectedSlot = inv.selected;
            for (int slot : INVENTORY_SLOTS) {
                if (guardMainhand && slot == selectedSlot) continue;
                ItemStack stack = inv.getItem(slot);
                if (stack.isEmpty() || !(stack.getItem() instanceof IGun iGun)) continue;
                ResourceLocation ammoId = resolveGunAmmoId(iGun, stack);
                if (ammoId == null) continue;
                String key = ammoId.toString();
                int synced = readSyncedTag(stack);
                int curDummy = iGun.useDummyAmmo(stack) ? iGun.getDummyAmmoAmount(stack) : -1;
                if (synced >= 0 && curDummy >= 0 && curDummy < synced) {
                    int spent = synced - curDummy;
                    int next = Math.max(0, bank.getInt(key) - spent);
                    bank.putInt(key, next);
                    writeSyncedTag(stack, curDummy);
                    bankSpent = true;
                } else if (synced < 0 && curDummy > 0) {
                    long next = Math.max(0L, Math.min(Integer.MAX_VALUE, (long) bank.getInt(key) + (long) curDummy));
                    bank.putInt(key, (int) next);
                    bankSpent = true;
                }
            }

            // Pass 3: Write authoritative balance onto every TaCZ gun's DummyAmmo reserve
            if (syncGunsOnly(player)) {
                invDirty = true;
            }
            if (invDirty) {
                inv.setChanged();
                if (player.containerMenu != null) {
                    player.containerMenu.broadcastChanges();
                }
            }
            if ((absorbed != null && !absorbed.isEmpty()) || bankSpent) {
                StarfallVirtualEconomy.sendHudSync(player);
            }
            if (absorbed != null && !absorbed.isEmpty()) {
                StringBuilder msg = new StringBuilder("§6[彈藥自動入庫] §f");
                int i = 0;
                for (Map.Entry<String, Integer> e : absorbed.entrySet()) {
                    if (i > 0) msg.append(" §7| ");
                    int bal = bank.getInt(e.getKey());
                    msg.append("+").append(e.getValue()).append(" 發 §e").append(shortAmmoName(e.getKey()))
                            .append(" §7(備彈 ").append(bal).append(")");
                    i++;
                }
                msg.append(" §a[免佔背包]");
                player.displayClientMessage(Component.literal(msg.toString()), true);
            }
        } catch (Throwable ignored) {
        }
    }

    private static boolean isReloadGuarded(ServerPlayer player) {
        if (player == null) return false;
        Long until = RELOAD_GUARD_UNTIL_MS.get(player.getUUID());
        if (until == null) return false;
        if (System.currentTimeMillis() >= until) {
            RELOAD_GUARD_UNTIL_MS.remove(player.getUUID());
            return false;
        }
        return true;
    }

    private static boolean syncGunsOnly(ServerPlayer player) {
        boolean changed = false;
        Inventory inv = player.getInventory();
        CompoundTag bank = getBank(player);
        boolean guardMainhand = isReloadGuarded(player);
        int selectedSlot = inv.selected;
        for (int slot : INVENTORY_SLOTS) {
            if (guardMainhand && slot == selectedSlot) continue;
            ItemStack stack = inv.getItem(slot);
            if (stack.isEmpty() || !(stack.getItem() instanceof IGun iGun)) continue;
            ResourceLocation ammoId = resolveGunAmmoId(iGun, stack);
            if (ammoId == null) continue;
            String key = ammoId.toString();
            int bal = Math.max(0, bank.getInt(key));
            int curDummy = iGun.useDummyAmmo(stack) ? iGun.getDummyAmmoAmount(stack) : -1;
            int synced = readSyncedTag(stack);
            if (curDummy != bal || synced != bal) {
                iGun.setDummyAmmoAmount(stack, bal);
                writeSyncedTag(stack, bal);
                changed = true;
            }
        }
        return changed;
    }

    private static void syncHeldOnly(ServerPlayer player) {
        if (player == null || player.isRemoved() || player.level().isClientSide()) return;
        try {
            Inventory inv = player.getInventory();
            CompoundTag bank = getBank(player);
            boolean guardMainhand = isReloadGuarded(player);
            int selectedSlot = inv.selected;
            boolean changed = false;
            int[] heldSlots = new int[]{selectedSlot, 40};
            for (int slot : heldSlots) {
                if (guardMainhand && slot == selectedSlot) continue;
                ItemStack stack = inv.getItem(slot);
                if (stack.isEmpty() || !(stack.getItem() instanceof IGun iGun)) continue;
                ResourceLocation ammoId = resolveGunAmmoId(iGun, stack);
                if (ammoId == null) continue;
                int bal = Math.max(0, bank.getInt(ammoId.toString()));
                int curDummy = iGun.useDummyAmmo(stack) ? iGun.getDummyAmmoAmount(stack) : -1;
                int synced = readSyncedTag(stack);
                if (curDummy != bal || synced != bal) {
                    iGun.setDummyAmmoAmount(stack, bal);
                    writeSyncedTag(stack, bal);
                    changed = true;
                }
            }
            if (changed) {
                inv.setChanged();
                if (player.containerMenu != null) {
                    player.containerMenu.broadcastChanges();
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private static void onServerTick(ServerTickEvent.Post event) {
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        int tick = srv.getTickCount();
        if ((tick % 2) == 0) {
            for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
                recoverStuckManualBolt(sp);
            }
        }
        if ((tick % 5) != 0) return;
        boolean fullSync = (tick % 10) == 0;
        boolean checkDupGuns = (tick % 20) == 0;
        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            if (checkDupGuns) {
                enforceUniqueGuns(sp);
            }
            if (fullSync) {
                syncPlayer(sp);
            } else {
                syncHeldOnly(sp);
            }
        }
    }

    private static void onGunShoot(GunShootEvent event) {
        if (event == null || event.getLogicalSide().isClient() || event.isCanceled()) return;
        if (event.getShooter() instanceof ServerPlayer sp) {
            LAST_SHOT_AT_MS.put(sp.getUUID(), System.currentTimeMillis());
        }
    }

    public static boolean isManualBoltGun(ItemStack stack) {
        if (stack == null || stack.isEmpty() || !(stack.getItem() instanceof IGun iGun)) return false;
        try {
            ResourceLocation gunId = iGun.getGunId(stack);
            if (gunId == null) return false;
            return TimelessAPI.getCommonGunIndex(gunId)
                    .map(idx -> idx.getGunData() != null && idx.getGunData().getBolt() == Bolt.MANUAL_ACTION)
                    .orElse(false);
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static int getAutoBoltRecoveries() {
        return AUTO_BOLT_RECOVERIES.get();
    }

    public static boolean recoverStuckManualBolt(ServerPlayer player) {
        if (player == null || player.isRemoved() || player.level().isClientSide()) return false;
        try {
            ItemStack main = player.getMainHandItem();
            if (main == null || main.isEmpty() || !(main.getItem() instanceof IGun iGun)) return false;
            if (!isManualBoltGun(main)) return false;
            if (iGun.hasBulletInBarrel(main)) return false;
            if (iGun.getCurrentAmmoCount(main) <= 0) return false;
            IGunOperator op = IGunOperator.fromLivingEntity(player);
            if (op == null) return false;
            if (op.getSynIsBolting()
                    || op.getSynReloadState().getStateType().isReloading()
                    || op.getSynShootCoolDown() > 0L
                    || op.getSynDrawCoolDown() > 0L) {
                return false;
            }
            long now = System.currentTimeMillis();
            Long lastShot = LAST_SHOT_AT_MS.get(player.getUUID());
            if (lastShot != null && (now - lastShot) < 120L) return false;
            Long lastBolt = LAST_AUTO_BOLT_MS.get(player.getUUID());
            if (lastBolt != null && (now - lastBolt) < 250L) return false;
            op.bolt();
            LAST_AUTO_BOLT_MS.put(player.getUUID(), now);
            AUTO_BOLT_RECOVERIES.incrementAndGet();
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    private static String extractGunId(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return "";
        if (stack.getItem() instanceof IGun iGun) {
            try {
                ResourceLocation rl = iGun.getGunId(stack);
                if (rl != null) return rl.toString().toLowerCase();
            } catch (Throwable ignored) {
            }
        }
        CustomData cd = stack.get(DataComponents.CUSTOM_DATA);
        if (cd != null) {
            String gid = cd.copyTag().getString("GunId");
            if (gid != null && !gid.isEmpty()) return gid.trim().toLowerCase();
        }
        return "";
    }

    private static boolean hasGunId(Inventory inv, String gunId) {
        if (inv == null || gunId == null || gunId.isEmpty()) return false;
        for (int slot : INVENTORY_SLOTS) {
            if (gunId.equals(extractGunId(inv.getItem(slot)))) return true;
        }
        return false;
    }

    private static void warnDupGun(ServerPlayer sp, String msg) {
        if (sp == null) return;
        long now = System.currentTimeMillis();
        Long prev = DUP_GUN_WARN_AT_MS.get(sp.getUUID());
        if (prev != null && (now - prev) < 2500L) return;
        DUP_GUN_WARN_AT_MS.put(sp.getUUID(), now);
        sp.displayClientMessage(Component.literal(msg), true);
    }

    private static void onItemPickupPre(ItemEntityPickupEvent.Pre event) {
        if (!(event.getPlayer() instanceof ServerPlayer sp) || sp.level().isClientSide()) return;
        ItemStack stack = event.getItemEntity().getItem();
        String gid = extractGunId(stack);
        if (gid.isEmpty()) return;
        if (hasGunId(sp.getInventory(), gid)) {
            event.setCanPickup(TriState.FALSE);
            warnDupGun(sp, "§e[槍械限持] 每種型號槍械身上限持 1 把，無法重複拾取！");
        }
    }

    public static void enforceUniqueGuns(ServerPlayer sp) {
        if (sp == null || sp.isRemoved() || sp.level().isClientSide()) return;
        Inventory inv = sp.getInventory();
        if (inv == null) return;
        int sel = Math.max(0, Math.min(8, inv.selected));
        int[] order = new int[INVENTORY_SLOTS.length];
        int idx = 0;
        order[idx++] = sel;
        for (int s = 0; s < 9; s++) {
            if (s != sel) order[idx++] = s;
        }
        order[idx++] = 40;
        for (int s = 9; s < 36; s++) {
            order[idx++] = s;
        }
        Set<String> seen = new HashSet<>();
        boolean droppedAny = false;
        for (int slot : order) {
            ItemStack stack = inv.getItem(slot);
            String gid = extractGunId(stack);
            if (gid.isEmpty()) continue;
            if (!seen.add(gid)) {
                ItemStack toDrop = stack.copy();
                inv.setItem(slot, ItemStack.EMPTY);
                dropSanitizedGun(sp, toDrop);
                droppedAny = true;
            } else if (stack.getCount() > 1) {
                ItemStack toDrop = stack.copyWithCount(stack.getCount() - 1);
                stack.setCount(1);
                dropSanitizedGun(sp, toDrop);
                droppedAny = true;
            }
        }
        if (droppedAny) {
            inv.setChanged();
            if (sp.containerMenu != null) sp.containerMenu.broadcastChanges();
            warnDupGun(sp, "§e[槍械限持] 同型號槍械身上限持 1 把，多餘副本已移出背包！");
        }
    }

    private static void dropSanitizedGun(ServerPlayer sp, ItemStack toDrop) {
        if (toDrop.getItem() instanceof IGun iGun) {
            iGun.setDummyAmmoAmount(toDrop, 0);
            clearSyncedTag(toDrop);
        }
        ItemEntity ie = new ItemEntity(sp.level(), sp.getX(), sp.getY() + 0.5, sp.getZ(), toDrop);
        ie.setPickUpDelay(40);
        sp.level().addFreshEntity(ie);
    }

    private static void onGunReload(GunReloadEvent event) {
        if (!event.getLogicalSide().isClient() && event.getEntity() instanceof ServerPlayer sp) {
            RELOAD_GUARD_UNTIL_MS.remove(sp.getUUID());
            syncPlayer(sp);
            RELOAD_GUARD_UNTIL_MS.put(sp.getUUID(), System.currentTimeMillis() + RELOAD_GUARD_TIMEOUT_MS);
        }
    }

    private static void onGunFinishReload(GunFinishReloadEvent event) {
        if (!event.getLogicalSide().isClient() && event.getEntity() instanceof ServerPlayer sp) {
            RELOAD_GUARD_UNTIL_MS.remove(sp.getUUID());
            syncPlayer(sp);
        }
    }

    private static void onPlayerLoggedIn(PlayerEvent.PlayerLoggedInEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp) {
            syncPlayer(sp);
        }
    }

    private static void sanitizeExternalContainerGuns(ServerPlayer sp, net.minecraft.world.inventory.AbstractContainerMenu menu) {
        if (sp == null || menu == null || menu == sp.inventoryMenu) return;
        Inventory inv = sp.getInventory();
        for (int i = 0; i < menu.slots.size(); i++) {
            net.minecraft.world.inventory.Slot slot = menu.slots.get(i);
            if (slot == null || slot.container == inv) continue;
            ItemStack st = slot.getItem();
            if (st.isEmpty() || !(st.getItem() instanceof IGun iGun)) continue;
            int synced = readSyncedTag(st);
            int curDummy = iGun.useDummyAmmo(st) ? iGun.getDummyAmmoAmount(st) : 0;
            if (synced >= 0 || curDummy > 0) {
                iGun.setDummyAmmoAmount(st, 0);
                clearSyncedTag(st);
                slot.setChanged();
            }
        }
    }

    private static void onContainerClose(PlayerContainerEvent.Close event) {
        if (event.getEntity() instanceof ServerPlayer sp && !sp.level().isClientSide()) {
            sanitizeExternalContainerGuns(sp, event.getContainer());
            syncPlayer(sp);
        }
    }

    private static void onPlayerClone(PlayerEvent.Clone event) {
        try {
            CompoundTag oldRoot = ((IEntityExtension) (Object) event.getOriginal()).getPersistentData();
            if (oldRoot.contains(DATA_KEY, 10)) {
                ((IEntityExtension) (Object) event.getEntity()).getPersistentData().put(DATA_KEY, oldRoot.getCompound(DATA_KEY).copy());
            }
        } catch (Throwable ignored) {
        }
    }

    private static void onMobJoinLevel(EntityJoinLevelEvent event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (event.getEntity() instanceof Mob mob && mob instanceof Enemy) {
            try {
                mob.setCanPickUpLoot(false);
            } catch (Throwable ignored) {
            }
        }
    }

    private static void onItemToss(ItemTossEvent event) {
        if (!(event.getPlayer() instanceof ServerPlayer sp) || sp.level().isClientSide()) return;
        ItemStack stack = event.getEntity().getItem();
        if (stack.isEmpty() || !(stack.getItem() instanceof IGun iGun)) return;
        if (!extractGunId(stack).isEmpty()) {
            try {
                event.setCanceled(true);
                ItemStack returned = stack.copy();
                if (!sp.getInventory().add(returned)) {
                    sp.drop(returned, false, true);
                } else {
                    sp.getInventory().setChanged();
                    if (sp.containerMenu != null) sp.containerMenu.broadcastChanges();
                }
                warnDupGun(sp, "§e[防誤丟保護] 槍械無法丟棄！請至東北「槍匠官」使用【回收賣槍】頁籤售出");
            } catch (Throwable ignored) {
            }
            return;
        }
        try {
            ResourceLocation ammoId = resolveGunAmmoId(iGun, stack);
            if (ammoId != null) {
                String key = ammoId.toString();
                int synced = readSyncedTag(stack);
                int curDummy = iGun.useDummyAmmo(stack) ? iGun.getDummyAmmoAmount(stack) : -1;
                if (synced >= 0 && curDummy >= 0 && curDummy < synced) {
                    CompoundTag bank = getBank(sp);
                    bank.putInt(key, Math.max(0, bank.getInt(key) - (synced - curDummy)));
                }
            }
            iGun.setDummyAmmoAmount(stack, 0);
            clearSyncedTag(stack);
        } catch (Throwable ignored) {
        }
    }
}
