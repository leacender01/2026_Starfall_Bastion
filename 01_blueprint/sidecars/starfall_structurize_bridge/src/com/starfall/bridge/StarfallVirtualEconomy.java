package com.starfall.bridge;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.MerchantMenu;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.entity.player.PlayerContainerEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

public final class StarfallVirtualEconomy {
    public static final String DATA_KEY = "sb_coins_copper";
    private static final AtomicBoolean INITIALIZED = new AtomicBoolean(false);
    private static final Map<String, Long> COIN_VALUES = new LinkedHashMap<>();
    private static final int[] INVENTORY_SLOTS;

    static {
        COIN_VALUES.put("lightmanscurrency:coin_copper", 1L);
        COIN_VALUES.put("lightmanscurrency:coin_iron", 10L);
        COIN_VALUES.put("lightmanscurrency:coin_gold", 100L);
        COIN_VALUES.put("lightmanscurrency:coin_emerald", 1000L);
        COIN_VALUES.put("lightmanscurrency:coin_diamond", 10000L);
        COIN_VALUES.put("lightmanscurrency:coin_netherite", 100000L);

        INVENTORY_SLOTS = new int[37];
        for (int i = 0; i < 36; i++) {
            INVENTORY_SLOTS[i] = i;
        }
        INVENTORY_SLOTS[36] = 40;
    }

    private StarfallVirtualEconomy() {
    }

    public static void init() {
        if (!INITIALIZED.compareAndSet(false, true)) return;
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualEconomy::onServerTick);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualEconomy::onContainerOpen);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualEconomy::onContainerClose);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualEconomy::onPlayerLoggedIn);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualEconomy::onPlayerLoggedOut);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallVirtualEconomy::onPlayerClone);
    }

    public static long getCoinValue(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return 0L;
        ResourceLocation id = BuiltInRegistries.ITEM.getKey(stack.getItem());
        if (id == null) return 0L;
        Long unit = COIN_VALUES.get(id.toString());
        return (unit != null && unit > 0L) ? unit * stack.getCount() : 0L;
    }

    private static long readTagBalance(Player player) {
        if (player == null) return 0L;
        CompoundTag root = ((IEntityExtension) (Object) player).getPersistentData();
        return Math.max(0L, root.getLong(DATA_KEY));
    }

    private static void writeBalanceInternal(Player player, long copper) {
        if (player == null) return;
        long clamped = Math.max(0L, copper);
        ((IEntityExtension) (Object) player).getPersistentData().putLong(DATA_KEY, clamped);
        MinecraftServer srv = player.getServer();
        if (srv != null) {
            StarfallEconomySavedData sd = StarfallEconomySavedData.get(srv);
            if (sd != null) {
                sd.setBalance(player.getUUID(), clamped);
            }
        }
    }

    public static long getBalance(Player player) {
        if (player == null) return 0L;
        MinecraftServer srv = player.getServer();
        if (srv != null) {
            StarfallEconomySavedData sd = StarfallEconomySavedData.get(srv);
            if (sd != null) {
                long sdBal = sd.getBalance(player.getUUID());
                long tagBal = readTagBalance(player);
                if (tagBal > sdBal && sdBal == 0L) {
                    sd.setBalance(player.getUUID(), tagBal);
                    return tagBal;
                }
                return sdBal;
            }
        }
        return readTagBalance(player);
    }

    public static long addBalance(Player player, long deltaCopper) {
        if (player == null) return 0L;
        long cur = getBalance(player);
        long next = Math.max(0L, cur + deltaCopper);
        writeBalanceInternal(player, next);
        if (player.getServer() != null) {
            broadcastHudSync(player.getServer());
        }
        return next;
    }

    public static boolean deductBalance(Player player, long costCopper) {
        if (player == null || costCopper <= 0L) return false;
        long cur = getBalance(player);
        if (cur < costCopper) return false;
        writeBalanceInternal(player, cur - costCopper);
        if (player.getServer() != null) {
            broadcastHudSync(player.getServer());
        }
        return true;
    }

    public static long getTeamTotalCopper(MinecraftServer srv) {
        if (srv == null) return 0L;
        StarfallEconomySavedData sd = StarfallEconomySavedData.get(srv);
        long total = (sd != null) ? sd.getTeamTotal() : 0L;
        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            Inventory inv = sp.getInventory();
            if (inv != null) {
                for (int slot : INVENTORY_SLOTS) {
                    total += getCoinValue(inv.getItem(slot));
                }
            }
            if (sp.containerMenu != null) {
                total += getCoinValue(sp.containerMenu.getCarried());
            }
        }
        return Math.max(0L, total);
    }

    public static String formatCoins(long copper) {
        long rem = Math.max(0L, copper);
        if (rem == 0L) return "0 銅";
        long gold = rem / 100L;
        rem %= 100L;
        long iron = rem / 10L;
        long cop = rem % 10L;
        StringBuilder sb = new StringBuilder();
        if (gold > 0L) sb.append(gold).append(" 金");
        if (iron > 0L) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(iron).append(" 鐵");
        }
        if (cop > 0L) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(cop).append(" 銅");
        }
        return sb.toString();
    }

    public static long absorbPlayerCoins(ServerPlayer sp, boolean includeCarried, boolean notifyActionbar) {
        if (sp == null || sp.isRemoved()) return 0L;
        Inventory inv = sp.getInventory();
        if (inv == null) return 0L;

        long gained = 0L;
        boolean changed = false;
        for (int slot : INVENTORY_SLOTS) {
            ItemStack st = inv.getItem(slot);
            long val = getCoinValue(st);
            if (val > 0L) {
                gained += val;
                inv.setItem(slot, ItemStack.EMPTY);
                changed = true;
            }
        }
        if (includeCarried && sp.containerMenu != null) {
            ItemStack carried = sp.containerMenu.getCarried();
            long cVal = getCoinValue(carried);
            if (cVal > 0L) {
                gained += cVal;
                sp.containerMenu.setCarried(ItemStack.EMPTY);
                changed = true;
            }
        }
        if (gained > 0L) {
            long cur = getBalance(sp);
            long next = Math.max(0L, cur + gained);
            writeBalanceInternal(sp, next);
            if (notifyActionbar) {
                sp.displayClientMessage(
                        Component.literal("§6[入帳] §e+" + formatCoins(gained) + " §7(個人 " + formatCoins(next) + ")"),
                        true
                );
            }
        }
        if (changed) {
            inv.setChanged();
            if (sp.containerMenu != null) {
                sp.containerMenu.broadcastChanges();
            }
        }
        return gained;
    }

    private static Item getItem(String id) {
        Item item = BuiltInRegistries.ITEM.get(ResourceLocation.parse(id));
        return (item == null || item == Items.AIR) ? null : item;
    }

    private static void materializeForMerchant(ServerPlayer sp) {
        if (sp == null || sp.isRemoved()) return;
        absorbPlayerCoins(sp, false, false);
        long balance = getBalance(sp);
        if (balance <= 0L) {
            sendHudSync(sp);
            return;
        }
        Inventory inv = sp.getInventory();
        if (inv == null) return;

        int freeSlots = 0;
        for (int i = 0; i < 36; i++) {
            if (inv.getItem(i).isEmpty()) freeSlots++;
        }
        int stackBudget = Math.max(0, freeSlots - 1);
        if (stackBudget <= 0) {
            sendHudSync(sp);
            return;
        }

        Item copperItem = getItem("lightmanscurrency:coin_copper");
        Item ironItem = getItem("lightmanscurrency:coin_iron");
        Item goldItem = getItem("lightmanscurrency:coin_gold");
        Item emeraldItem = getItem("lightmanscurrency:coin_emerald");
        Item diamondItem = getItem("lightmanscurrency:coin_diamond");
        if (copperItem == null || ironItem == null || goldItem == null) return;

        // Allocate small denominations first so copper/iron/gold merchant slots can always be paid directly
        long targetCopper = Math.min(19L, balance % 10L + (balance >= 20L ? 10L : 0L));
        long rem = balance - targetCopper;
        long targetIron = 0L;
        if (rem >= 10L) {
            long maxIronUnits = Math.min(20L, rem / 10L);
            targetIron = (rem % 100L) / 10L;
            if (targetIron < 10L && maxIronUnits >= 10L) {
                targetIron += 10L;
            }
            if (targetIron * 10L > rem) {
                targetIron = rem / 10L;
            }
            rem -= targetIron * 10L;
        }

        // Convert remaining value into gold stacks (then emerald/diamond if massive wealth)
        long targetGold = rem / 100L;
        long changeAfterGold = rem % 100L;
        if (changeAfterGold >= 10L) {
            long extraIron = changeAfterGold / 10L;
            targetIron += extraIron;
            changeAfterGold -= extraIron * 10L;
        }
        targetCopper += changeAfterGold;

        long targetEmerald = 0L;
        long targetDiamond = 0L;
        if (targetGold > 192L && diamondItem != null) {
            long keepGold = 128L;
            long excessGold = targetGold - keepGold;
            targetDiamond = excessGold / 100L;
            targetGold = keepGold + (excessGold % 100L);
        }
        if (targetGold > 192L && emeraldItem != null) {
            long keepGold = 128L;
            long excessGold = targetGold - keepGold;
            targetEmerald = excessGold / 10L;
            targetGold = keepGold + (excessGold % 10L);
        }

        long spent = 0L;
        // Place highest-value stacks first into reverse main inventory slots (35 -> 9, keeping 0..8 clear)
        long[][] plan = {
                {targetDiamond, 10000L},
                {targetEmerald, 1000L},
                {targetGold, 100L},
                {targetIron, 10L},
                {targetCopper, 1L}
        };
        Item[] items = {diamondItem, emeraldItem, goldItem, ironItem, copperItem};

        for (int idx = 0; idx < plan.length && stackBudget > 0; idx++) {
            Item item = items[idx];
            long count = plan[idx][0];
            long unitVal = plan[idx][1];
            if (item == null || count <= 0L) continue;
            while (count > 0L && stackBudget > 0) {
                int slot = findBackEmptySlot(inv);
                if (slot < 0) break;
                int give = (int) Math.min(64L, count);
                inv.setItem(slot, new ItemStack(item, give));
                count -= give;
                spent += (long) give * unitVal;
                stackBudget--;
            }
        }

        if (spent > 0L) {
            writeBalanceInternal(sp, Math.max(0L, balance - spent));
            inv.setChanged();
            if (sp.containerMenu != null) {
                sp.containerMenu.broadcastChanges();
            }
            if (sp.getServer() != null) {
                broadcastHudSync(sp.getServer());
            }
        }
    }

    private static int findBackEmptySlot(Inventory inv) {
        for (int i = 35; i >= 9; i--) {
            if (inv.getItem(i).isEmpty()) return i;
        }
        for (int i = 8; i >= 0; i--) {
            if (inv.getItem(i).isEmpty()) return i;
        }
        return -1;
    }

    private static Map<String, Integer> mergeSharedPoolIntoHudMap(MinecraftServer srv, Map<String, Integer> ammo) {
        Map<String, Integer> merged = new LinkedHashMap<>();
        if (ammo != null && !ammo.isEmpty()) {
            merged.putAll(ammo);
        }
        if (srv != null) {
            try {
                CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(srv);
                if (pdata != null && pdata.contains("sb_shared_pool_json")) {
                    String raw = pdata.getString("sb_shared_pool_json");
                    if (raw != null && raw.startsWith("{")) {
                        JsonElement el = JsonParser.parseString(raw);
                        if (el.isJsonObject()) {
                            JsonObject obj = el.getAsJsonObject();
                            for (Map.Entry<String, JsonElement> e : obj.entrySet()) {
                                if (e.getKey() == null || e.getValue() == null || !e.getValue().isJsonPrimitive()) continue;
                                int val = 0;
                                try { val = e.getValue().getAsInt(); } catch (Throwable ignored) {}
                                if (val > 0) {
                                    merged.put("pool:" + e.getKey(), val);
                                }
                            }
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return merged;
    }

    public static void sendHudSync(ServerPlayer sp) {
        if (sp == null || sp.isRemoved()) return;
        MinecraftServer srv = sp.getServer();
        long personal = getBalance(sp);
        long team = (srv != null) ? getTeamTotalCopper(srv) : personal;
        Map<String, Integer> ammo = mergeSharedPoolIntoHudMap(srv, StarfallVirtualAmmo.getAmmoMap(sp));
        StarfallHoloNetwork.sendHudState(sp, personal, team, ammo);
    }

    public static void broadcastHudSync(MinecraftServer srv) {
        if (srv == null) return;
        long team = getTeamTotalCopper(srv);
        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            if (sp == null || sp.isRemoved()) continue;
            Map<String, Integer> merged = mergeSharedPoolIntoHudMap(srv, StarfallVirtualAmmo.getAmmoMap(sp));
            StarfallHoloNetwork.sendHudState(sp, getBalance(sp), team, merged);
        }
    }

    private static void onServerTick(ServerTickEvent.Post event) {
        MinecraftServer srv = event.getServer();
        if (srv == null || (srv.getTickCount() % 6) != 0) return;
        boolean anyGained = false;
        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            if (sp == null || sp.isRemoved()) continue;
            if (sp.containerMenu instanceof MerchantMenu) continue;
            if (absorbPlayerCoins(sp, false, true) > 0L) {
                anyGained = true;
            }
        }
        if (anyGained) {
            broadcastHudSync(srv);
        }
    }

    private static void onContainerOpen(PlayerContainerEvent.Open event) {
        if (event.getEntity() instanceof ServerPlayer sp && !sp.level().isClientSide()) {
            if (event.getContainer() instanceof MerchantMenu) {
                materializeForMerchant(sp);
            }
        }
    }

    private static void onContainerClose(PlayerContainerEvent.Close event) {
        if (event.getEntity() instanceof ServerPlayer sp && !sp.level().isClientSide()) {
            long gained = absorbPlayerCoins(sp, true, false);
            if (event.getContainer() instanceof MerchantMenu || gained > 0L) {
                if (sp.getServer() != null) {
                    broadcastHudSync(sp.getServer());
                } else {
                    sendHudSync(sp);
                }
            }
        }
    }

    private static void onPlayerLoggedIn(PlayerEvent.PlayerLoggedInEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp && !sp.level().isClientSide()) {
            // Ensure tag <-> SavedData reconciliation
            long bal = getBalance(sp);
            writeBalanceInternal(sp, bal);
            absorbPlayerCoins(sp, false, false);
            if (sp.getServer() != null) {
                broadcastHudSync(sp.getServer());
            } else {
                sendHudSync(sp);
            }
        }
    }

    private static void onPlayerLoggedOut(PlayerEvent.PlayerLoggedOutEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp && !sp.level().isClientSide()) {
            long gained = absorbPlayerCoins(sp, true, false);
            if (gained > 0L && sp.getServer() != null) {
                broadcastHudSync(sp.getServer());
            }
        }
    }

    private static void onPlayerClone(PlayerEvent.Clone event) {
        try {
            CompoundTag oldRoot = ((IEntityExtension) (Object) event.getOriginal()).getPersistentData();
            if (oldRoot.contains(DATA_KEY)) {
                ((IEntityExtension) (Object) event.getEntity()).getPersistentData().putLong(DATA_KEY, Math.max(0L, oldRoot.getLong(DATA_KEY)));
            }
        } catch (Throwable ignored) {
        }
    }
}
