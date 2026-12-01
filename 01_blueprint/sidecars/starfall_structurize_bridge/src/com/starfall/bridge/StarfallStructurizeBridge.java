package com.starfall.bridge;

import com.ldtteam.structurize.api.RotationMirror;
import com.ldtteam.structurize.api.Utils;
import com.ldtteam.structurize.blueprints.v1.Blueprint;
import com.ldtteam.structurize.management.Manager;
import com.ldtteam.structurize.operations.PlaceStructureOperation;
import com.ldtteam.structurize.placement.StructurePlacer;
import com.ldtteam.structurize.placement.structure.CreativeStructureHandler;
import com.ldtteam.structurize.placement.structure.IStructureHandler;
import com.ldtteam.structurize.storage.ISurvivalBlueprintHandler;
import com.ldtteam.structurize.storage.SurvivalBlueprintHandlers;
import com.ldtteam.structurize.util.BlockInfo;
import io.github.lightman314.lightmanscurrency.api.capability.money.IMoneyHandler;
import io.github.lightman314.lightmanscurrency.api.money.MoneyAPI;
import io.github.lightman314.lightmanscurrency.api.money.value.MoneyValue;
import io.github.lightman314.lightmanscurrency.api.money.value.builtin.CoinValue;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.goal.GoalSelector;
import net.minecraft.world.entity.ai.goal.WrappedGoal;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.AbstractArrow;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.event.lifecycle.FMLCommonSetupEvent;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.entity.EntityJoinLevelEvent;
import net.neoforged.neoforge.event.entity.ProjectileImpactEvent;
import net.neoforged.neoforge.event.entity.living.LivingDeathEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

@Mod("starfall_structurize_bridge")
public class StarfallStructurizeBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger(StarfallStructurizeBridge.class);
    private static final AtomicBoolean EXIT_WATCHDOG_ARMED = new AtomicBoolean(false);
    private static volatile String cachedCostLabel = "計算中...";
    private static final Field ARROW_PICKUP_FIELD;
    private static final Field ARROW_WEAPON_FIELD;
    private static final Field MOB_GOAL_SELECTOR_FIELD;
    private static final Field MOB_TARGET_SELECTOR_FIELD;

    static {
        Field pickupF = null;
        Field weaponF = null;
        try {
            Field[] itemFields = java.util.Arrays.stream(AbstractArrow.class.getDeclaredFields())
                    .filter(f -> f.getType() == ItemStack.class)
                    .toArray(Field[]::new);
            for (Field f : itemFields) {
                f.setAccessible(true);
                String n = f.getName();
                if ("pickupItemStack".equals(n)) pickupF = f;
                else if ("firedFromWeapon".equals(n)) weaponF = f;
            }
            if (pickupF == null && itemFields.length >= 1) pickupF = itemFields[0];
            if (weaponF == null && itemFields.length >= 2) weaponF = itemFields[1];
        } catch (Throwable ignored) {
        }
        ARROW_PICKUP_FIELD = pickupF;
        ARROW_WEAPON_FIELD = weaponF;

        Field goalF = null;
        Field targetF = null;
        try {
            Field[] gsFields = java.util.Arrays.stream(Mob.class.getDeclaredFields())
                    .filter(f -> f.getType() == GoalSelector.class)
                    .toArray(Field[]::new);
            for (Field f : gsFields) {
                f.setAccessible(true);
                String n = f.getName();
                if ("goalSelector".equals(n)) goalF = f;
                else if ("targetSelector".equals(n)) targetF = f;
            }
            if (goalF == null && gsFields.length >= 1) goalF = gsFields[0];
            if (targetF == null && gsFields.length >= 2) targetF = gsFields[1];
        } catch (Throwable ignored) {
        }
        MOB_GOAL_SELECTOR_FIELD = goalF;
        MOB_TARGET_SELECTOR_FIELD = targetF;
    }

    public StarfallStructurizeBridge(IEventBus modEventBus) {
        modEventBus.addListener(this::onCommonSetup);
        modEventBus.addListener(StarfallHoloNetwork::register);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onArrowJoinLevel);
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, StarfallStructurizeBridge::onRecruitSanitizeGoals);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onProjectileImpact);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onLivingDeath);
        StarfallVirtualAmmo.init();
        StarfallVirtualEconomy.init();
        if (FMLEnvironment.dist == Dist.CLIENT) {
            com.starfall.bridge.client.StarfallRadialClient.init(modEventBus);
            com.starfall.bridge.client.StarfallHoloBuilderClient.init();
            com.starfall.bridge.client.StarfallTickerClient.init();
            com.starfall.bridge.client.StarfallHudClient.init();
            com.starfall.bridge.client.StarfallAmmoShopHudClient.init();
        } else if (FMLEnvironment.dist == Dist.DEDICATED_SERVER) {
            NeoForge.EVENT_BUS.addListener(StarfallStructurizeBridge::onServerStopped);
        }
    }

    public static void sanitizeArrow(AbstractArrow arrow) {
        if (arrow == null) return;
        try {
            if (ARROW_PICKUP_FIELD != null) {
                ItemStack cur = (ItemStack) ARROW_PICKUP_FIELD.get(arrow);
                if (cur == null || cur.isEmpty()) {
                    ARROW_PICKUP_FIELD.set(arrow, new ItemStack(Items.ARROW));
                }
            }
            if (ARROW_WEAPON_FIELD != null) {
                ItemStack w = (ItemStack) ARROW_WEAPON_FIELD.get(arrow);
                if (w != null && w.isEmpty()) {
                    ARROW_WEAPON_FIELD.set(arrow, null);
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private static void onArrowJoinLevel(EntityJoinLevelEvent event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (event.getEntity() instanceof AbstractArrow arrow) {
            sanitizeArrow(arrow);
        }
    }

    private static void onProjectileImpact(ProjectileImpactEvent event) {
        if (event.getProjectile() instanceof AbstractArrow arrow && !arrow.level().isClientSide()) {
            sanitizeArrow(arrow);
        }
    }

    private static void onLivingDeath(LivingDeathEvent event) {
        if (event.getEntity() == null || event.getEntity().level().isClientSide() || event.getSource() == null) return;
        Entity direct = event.getSource().getDirectEntity();
        if (direct instanceof AbstractArrow arrow1) {
            sanitizeArrow(arrow1);
        }
        Entity src = event.getSource().getEntity();
        if (src instanceof AbstractArrow arrow2) {
            sanitizeArrow(arrow2);
        }
    }

    private static void stripImprovedMobsFromSelector(GoalSelector selector) {
        if (selector == null) return;
        List<Goal> bad = new ArrayList<>();
        for (WrappedGoal wg : selector.getAvailableGoals()) {
            if (wg != null && wg.getGoal() != null
                    && wg.getGoal().getClass().getName().toLowerCase().contains("improvedmobs")) {
                bad.add(wg.getGoal());
            }
        }
        for (Goal g : bad) {
            selector.removeGoal(g);
        }
    }

    public static void sanitizeRecruitGoals(Mob mob) {
        if (mob == null) return;
        String clsName = mob.getClass().getName();
        if (!clsName.startsWith("com.talhanation.recruits.")) return;
        try {
            if (MOB_GOAL_SELECTOR_FIELD != null) {
                stripImprovedMobsFromSelector((GoalSelector) MOB_GOAL_SELECTOR_FIELD.get(mob));
            }
            if (MOB_TARGET_SELECTOR_FIELD != null) {
                stripImprovedMobsFromSelector((GoalSelector) MOB_TARGET_SELECTOR_FIELD.get(mob));
            }
        } catch (Throwable ignored) {
        }
    }

    private static void onRecruitSanitizeGoals(EntityJoinLevelEvent event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (event.getEntity() instanceof Mob mob) {
            sanitizeRecruitGoals(mob);
        }
    }

    private static void onServerStopped(ServerStoppedEvent event) {
        if (!EXIT_WATCHDOG_ARMED.compareAndSet(false, true)) {
            return;
        }
        LOGGER.info("[StarfallBastion] Dedicated server stopped; arming clean-exit watchdog (3s) to prevent non-daemon thread hang (e.g. ftbbackups2 Quartz).");
        Thread watchdog = new Thread(() -> {
            try {
                Thread.sleep(3000L);
            } catch (InterruptedException ignored) {
                return;
            }
            LOGGER.info("[StarfallBastion] Clean-exit watchdog invoking System.exit(0) after server stop.");
            Thread failsafe = new Thread(() -> {
                try {
                    Thread.sleep(3000L);
                } catch (InterruptedException ignored) {
                    return;
                }
                Runtime.getRuntime().halt(0);
            }, "Starfall-CleanExitFailsafe");
            failsafe.setDaemon(true);
            failsafe.start();
            System.exit(0);
        }, "Starfall-CleanExitWatchdog");
        watchdog.setDaemon(true);
        watchdog.start();
    }

    public static long queryHandlerCopper(IMoneyHandler holder) {
        if (holder == null) return 0L;
        long total = 0L;
        try {
            for (MoneyValue mv : holder.getStoredMoney().allValues()) {
                if (mv != null) {
                    total += mv.getCoreValue();
                }
            }
        } catch (Throwable ignored) {
        }
        return total;
    }

    public static long queryPlayerCopper(Player player) {
        if (player == null) return 0L;
        long total = StarfallVirtualEconomy.getBalance(player);
        try {
            total += queryHandlerCopper(MoneyAPI.getApi().GetPlayersMoneyHandler(player));
        } catch (Throwable ignored) {
        }
        try {
            total += queryHandlerCopper(MoneyAPI.getApi().GetContainersMoneyHandler(player.getInventory(), player));
        } catch (Throwable ignored) {
        }
        return total;
    }

    private static boolean tryExtractFrom(IMoneyHandler handler, Item copperItem, long amount, boolean simulate) {
        if (handler == null || amount <= 0L) return false;
        MoneyValue val = CoinValue.fromNumber("main", amount);
        if (val == null || val.isEmpty()) {
            val = CoinValue.fromItemOrValue(copperItem, (int) Math.min(Integer.MAX_VALUE, amount), amount);
        }
        if (!handler.getStoredMoney().containsValue(val)) return false;
        MoneyValue unpaid = handler.extractMoney(val, simulate);
        return unpaid == null || unpaid.isEmpty();
    }

    public static boolean chargePlayerCopper(Player player, long copperCost) {
        if (player == null || copperCost <= 0L) return false;
        try {
            long digitalBal = StarfallVirtualEconomy.getBalance(player);
            if (digitalBal >= copperCost && StarfallVirtualEconomy.deductBalance(player, copperCost)) {
                return true;
            }
            Item copperItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("lightmanscurrency:coin_copper"));
            IMoneyHandler playerHandler = MoneyAPI.getApi().GetPlayersMoneyHandler(player);
            IMoneyHandler invHandler = MoneyAPI.getApi().GetContainersMoneyHandler(player.getInventory(), player);
            long walletBal = queryHandlerCopper(playerHandler);
            long invBal = queryHandlerCopper(invHandler);
            if (digitalBal + walletBal + invBal < copperCost) {
                return false;
            }
            long remCost = copperCost;
            if (digitalBal > 0L) {
                long takeDig = Math.min(digitalBal, remCost);
                if (StarfallVirtualEconomy.deductBalance(player, takeDig)) {
                    remCost -= takeDig;
                }
            }
            if (remCost <= 0L) return true;
            if (tryExtractFrom(playerHandler, copperItem, remCost, true)
                    && tryExtractFrom(playerHandler, copperItem, remCost, false)) {
                return true;
            }
            if (tryExtractFrom(invHandler, copperItem, remCost, true)
                    && tryExtractFrom(invHandler, copperItem, remCost, false)) {
                return true;
            }
            if (walletBal > 0L && walletBal < remCost && (walletBal + invBal) >= remCost) {
                long rem = remCost - walletBal;
                if (tryExtractFrom(playerHandler, copperItem, walletBal, true)
                        && tryExtractFrom(invHandler, copperItem, rem, true)) {
                    boolean pOk = tryExtractFrom(playerHandler, copperItem, walletBal, false);
                    boolean iOk = pOk && tryExtractFrom(invHandler, copperItem, rem, false);
                    if (iOk) return true;
                }
            }
            return false;
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] Failed charging player copper: " + t);
            return false;
        }
    }

    private void onCommonSetup(final FMLCommonSetupEvent event) {
        event.enqueueWork(() -> {
            SurvivalBlueprintHandlers.registerHandler(new CoinBuildHandler());
            SurvivalBlueprintHandlers.registerHandler(new CoinQuoteHandler());
            LOGGER.info("[StarfallBastion] Structurize coin-paid survival blueprint handlers registered.");
        });
    }

    private static final class CostQuote {
        final int solidBlocks;
        final long copperCost;
        final String label;

        CostQuote(int solidBlocks, long copperCost, String label) {
            this.solidBlocks = solidBlocks;
            this.copperCost = copperCost;
            this.label = label;
        }
    }

    private static String formatCoins(long copper) {
        long rem = Math.max(0L, copper);
        if (rem == 0L) return "0 銅";
        long diamond = rem / 10000L; rem %= 10000L;
        long emerald = rem / 1000L; rem %= 1000L;
        long gold = rem / 100L; rem %= 100L;
        long iron = rem / 10L; rem %= 10L;
        StringBuilder sb = new StringBuilder();
        if (diamond > 0) sb.append(diamond).append(" 鑽");
        if (emerald > 0) appendPart(sb, emerald + " 綠");
        if (gold > 0) appendPart(sb, gold + " 金");
        if (iron > 0) appendPart(sb, iron + " 鐵");
        if (rem > 0) appendPart(sb, rem + " 銅");
        return sb.toString();
    }

    private static void appendPart(StringBuilder sb, String part) {
        if (sb.length() > 0) sb.append(' ');
        sb.append(part);
    }

    private static CostQuote calcCost(Blueprint bp) {
        int solid = 0;
        if (bp != null) {
            try {
                List<BlockInfo> list = bp.getBlockInfoAsList();
                for (int i = 0; i < list.size(); i++) {
                    BlockInfo bi = list.get(i);
                    if (bi == null) continue;
                    BlockState st = bi.getState();
                    if (st == null || st.isAir()) continue;
                    ResourceLocation key = BuiltInRegistries.BLOCK.getKey(st.getBlock());
                    String bid = key.toString();
                    if (bid.startsWith("structurize:blocksubstitution")
                            || bid.startsWith("structurize:blocksolidsubstitution")
                            || bid.startsWith("structurize:blockfluidsubstitution")
                            || bid.startsWith("structurize:blocktagsubstitution")
                            || "minecraft:structure_void".equals(bid)) {
                        continue;
                    }
                    solid++;
                }
            } catch (Throwable t) {
                solid = 40;
            }
        }
        long cost = Math.max(4L, Math.min(2000L, (solid + 9L) / 10L));
        return new CostQuote(solid, cost, formatCoins(cost));
    }

    private static boolean overlapsProtectedCoreOrBedrock(Level level, BlockPos pos, Blueprint bp, RotationMirror rotMir) {
        try {
            Blueprint probe = bp;
            probe.setRotationMirror(rotMir, level);
            BlockPos off = probe.getPrimaryBlockOffset();
            int sx = probe.getSizeX();
            int sy = probe.getSizeY();
            int sz = probe.getSizeZ();
            int minX = pos.getX() - off.getX();
            int minY = pos.getY() - off.getY();
            int minZ = pos.getZ() - off.getZ();
            int maxX = Math.min(minX + sx, minX + 96);
            int maxY = Math.min(minY + sy, minY + 64);
            int maxZ = Math.min(minZ + sz, minZ + 96);
            BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
            for (int x = minX; x < maxX; x++) {
                for (int z = minZ; z < maxZ; z++) {
                    for (int y = minY; y < maxY; y++) {
                        mpos.set(x, y, z);
                        BlockState existing = level.getBlockState(mpos);
                        ResourceLocation bid = BuiltInRegistries.BLOCK.getKey(existing.getBlock());
                        String s = bid.toString();
                        if ("minecraft:bedrock".equals(s)
                                || "minecraft:beacon".equals(s)
                                || "oritech:machine_core_7".equals(s)) {
                            return true;
                        }
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        return false;
    }

    private static final class CoinBuildHandler implements ISurvivalBlueprintHandler {
        @Override
        public String getId() {
            return "starfall_bastion_coin_build";
        }

        @Override
        public Component getDisplayName() {
            return Component.literal("§a扣款直接建造 (" + cachedCostLabel + ")");
        }

        @Override
        public boolean canHandle(Blueprint bp, ClientLevel level, Player player, BlockPos pos, RotationMirror rotMir) {
            if (bp == null) return false;
            cachedCostLabel = calcCost(bp).label;
            return true;
        }

        @Override
        public void handle(Blueprint bp, String structurePackId, String blueprintPath, boolean clientPack,
                           Level level, Player player, BlockPos pos, RotationMirror rotMir) {
            if (bp == null || level == null || player == null || level.isClientSide()) return;
            if (clientPack) {
                player.displayClientMessage(Component.literal("§c[星殞工程隊] §f僅允許建造伺服器內建軍武／城防藍圖庫的建築！"), false);
                return;
            }
            if (overlapsProtectedCoreOrBedrock(level, pos, bp, rotMir)) {
                player.displayClientMessage(Component.literal("§c[星殞工程隊] §f此藍圖範圍重疊星殞堡壘核心或基岩，已取消建造！"), false);
                return;
            }
            CostQuote quote = calcCost(bp);
            long heldCopper = queryPlayerCopper(player);
            if (heldCopper < quote.copperCost) {
                player.displayClientMessage(Component.literal(
                        "§c[星殞工程隊] §f資金不足！建造此結構（" + quote.solidBlocks + " 方塊）需 §e" + quote.label
                                + "§f，目前持有 §7" + formatCoins(heldCopper)), false);
                return;
            }
            if (!chargePlayerCopper(player, quote.copperCost)) {
                player.displayClientMessage(Component.literal("§c[星殞工程隊] §f扣款失敗，請確認背包或錢包內的硬幣足夠。"), false);
                return;
            }

            bp.setRotationMirror(rotMir, level);
            IStructureHandler structure = new CreativeStructureHandler(level, pos, bp, rotMir, true);
            StructurePlacer placer = new StructurePlacer(structure);
            Manager.addToQueue(new PlaceStructureOperation(placer, player));
            Utils.playSuccessSound(player);
            player.displayClientMessage(Component.literal(
                    "§a[星殞工程隊] §f已扣除 §e" + quote.label + "§f，正在構築藍圖（"
                            + blueprintPath + "，共 " + quote.solidBlocks + " 實體方塊）！"), false);
        }
    }

    private static final class CoinQuoteHandler implements ISurvivalBlueprintHandler {
        @Override
        public String getId() {
            return "starfall_bastion_coin_quote";
        }

        @Override
        public Component getDisplayName() {
            return Component.literal("§e查詢造價（僅試算不扣款）");
        }

        @Override
        public boolean canHandle(Blueprint bp, ClientLevel level, Player player, BlockPos pos, RotationMirror rotMir) {
            return bp != null;
        }

        @Override
        public void handle(Blueprint bp, String structurePackId, String blueprintPath, boolean clientPack,
                           Level level, Player player, BlockPos pos, RotationMirror rotMir) {
            if (bp == null || level == null || player == null || level.isClientSide()) return;
            CostQuote quote = calcCost(bp);
            long held = queryPlayerCopper(player);
            player.displayClientMessage(Component.literal(
                    "§e[星殞工程估價] §f藍圖：§b" + blueprintPath
                            + " §7| §f實體方塊：§f" + quote.solidBlocks
                            + " §7| §f建造費用：§e" + quote.label
                            + " §7| §f目前資金：§a" + formatCoins(held)), false);
        }
    }
}
