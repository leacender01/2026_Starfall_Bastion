package com.starfall.bridge;

import com.ldtteam.structurize.api.RotationMirror;
import com.ldtteam.structurize.blueprints.v1.Blueprint;
import com.ldtteam.structurize.util.BlockInfo;
import io.github.lightman314.lightmanscurrency.api.capability.money.IMoneyHandler;
import io.github.lightman314.lightmanscurrency.api.money.MoneyAPI;
import io.github.lightman314.lightmanscurrency.api.money.value.MoneyValue;
import io.github.lightman314.lightmanscurrency.api.money.value.builtin.CoinValue;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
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
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.Vec3;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.event.lifecycle.FMLCommonSetupEvent;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.capabilities.Capabilities;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.energy.IEnergyStorage;
import net.neoforged.neoforge.event.entity.EntityJoinLevelEvent;
import net.neoforged.neoforge.event.entity.ProjectileImpactEvent;
import net.neoforged.neoforge.event.entity.living.LivingDeathEvent;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import net.neoforged.neoforge.event.level.ExplosionEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

@Mod("starfall_structurize_bridge")
public class StarfallStructurizeBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger(StarfallStructurizeBridge.class);
    private static final AtomicBoolean EXIT_WATCHDOG_ARMED = new AtomicBoolean(false);
    private static final Map<UUID, Long> LAST_NPC_SHOP_MS = new ConcurrentHashMap<>();
    private static final Map<UUID, ShardUse> RECENT_SHARD_USES = new ConcurrentHashMap<>();

    private record ShardUse(Vec3 pos, long timestampMs) {
    }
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
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onNpcEntityInteract);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onNpcEntityInteractSpecific);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onCreeperShardRightClick);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onExplosionDetonate);
        StarfallVirtualAmmo.init();
        StarfallVirtualEconomy.init();
        if (FMLEnvironment.dist == Dist.CLIENT) {
            com.starfall.bridge.client.StarfallRadialClient.init(modEventBus);
            com.starfall.bridge.client.StarfallHoloBuilderClient.init();
            com.starfall.bridge.client.StarfallTickerClient.init();
            com.starfall.bridge.client.StarfallHudClient.init();
            com.starfall.bridge.client.StarfallAmmoShopHudClient.init();
            com.starfall.bridge.client.StarfallBuyShopScreen.registerClient();
        } else if (FMLEnvironment.dist == Dist.DEDICATED_SERVER) {
            NeoForge.EVENT_BUS.addListener(StarfallStructurizeBridge::onServerStopped);
        }
    }

    /** Push NeoForge Energy (FE) from the Base Power Grid to nearby MFFS / Oritech / Flux machines. */
    public static int pushEnergyToAdjacent(ServerLevel level, int cx, int cy, int cz, int radius, int amountFe) {
        if (level == null || amountFe <= 0 || radius <= 0) return 0;
        int remaining = amountFe;
        int delivered = 0;
        int r = Math.min(16, radius);
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        for (int dx = -r; dx <= r && remaining > 0; dx++) {
            for (int dz = -r; dz <= r && remaining > 0; dz++) {
                for (int dy = -2; dy <= 5 && remaining > 0; dy++) {
                    mpos.set(cx + dx, cy + dy, cz + dz);
                    BlockEntity be = level.getBlockEntity(mpos);
                    if (be == null) continue;
                    BlockState st = level.getBlockState(mpos);
                    IEnergyStorage storage = Capabilities.EnergyStorage.BLOCK.getCapability(level, mpos, st, be, Direction.UP);
                    if (storage == null) {
                        storage = Capabilities.EnergyStorage.BLOCK.getCapability(level, mpos, st, be, null);
                    }
                    if (storage != null && storage.canReceive()) {
                        int accepted = storage.receiveEnergy(remaining, false);
                        if (accepted > 0) {
                            remaining -= accepted;
                            delivered += accepted;
                        }
                    }
                }
            }
        }
        return delivered;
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

    private static String resolveMerchantDefaultCat(Entity target) {
        if (target == null) return null;
        var tags = target.getTags();
        if (tags == null || tags.isEmpty()) return null;
        if (tags.contains("sb_quartermaster")) return "qm_ammo";
        if (tags.contains("sb_gunsmith")) return "gs_guns";
        if (tags.contains("sb_heavy_arms")) return "ha_weapons";
        if (tags.contains("sb_core_terminal")) return "core_expand";
        if (tags.contains("sb_engineer")) return "eng_mining";
        if (tags.contains("sb_vehicle_dealer")) return "veh_ground";
        if (tags.contains("sb_tech_trader")) return "tech_ores";
        if (tags.contains("sb_medic_trader")) return "med_potions";
        if (tags.contains("sb_armorer")) return "arm_iron";
        return null;
    }

    private static void handleMerchantDirectClick(ServerPlayer sp, Entity target, InteractionHand hand) {
        if (hand != InteractionHand.MAIN_HAND || sp.server == null) return;
        String cat = resolveMerchantDefaultCat(target);
        if (cat == null) return;
        long now = System.currentTimeMillis();
        Long prev = LAST_NPC_SHOP_MS.get(sp.getUUID());
        if (prev != null && (now - prev) < 180L) return;
        LAST_NPC_SHOP_MS.put(sp.getUUID(), now);
        try {
            sp.server.getCommands().performPrefixedCommand(
                    sp.server.createCommandSourceStack().withSuppressedOutput().withPermission(4),
                    "bastion shop " + cat + " " + sp.getScoreboardName()
            );
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] Direct NPC shop open failed: " + t);
        }
    }

    private static void onNpcEntityInteract(PlayerInteractEvent.EntityInteract event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        String cat = resolveMerchantDefaultCat(event.getTarget());
        if (cat == null) return;
        event.setCanceled(true);
        event.setCancellationResult(InteractionResult.CONSUME);
        handleMerchantDirectClick(sp, event.getTarget(), event.getHand());
    }

    private static void onNpcEntityInteractSpecific(PlayerInteractEvent.EntityInteractSpecific event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        String cat = resolveMerchantDefaultCat(event.getTarget());
        if (cat == null) return;
        event.setCanceled(true);
        event.setCancellationResult(InteractionResult.CONSUME);
        handleMerchantDirectClick(sp, event.getTarget(), event.getHand());
    }

    private static boolean isCreeperShard(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        return key != null && "mutantmonsters:creeper_shard".equals(key.toString());
    }

    private static void onCreeperShardRightClick(PlayerInteractEvent.RightClickItem event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        if (isCreeperShard(event.getItemStack())) {
            RECENT_SHARD_USES.put(sp.getUUID(), new ShardUse(sp.position(), System.currentTimeMillis()));
        }
    }

    private static void onExplosionDetonate(ExplosionEvent.Detonate event) {
        if (event.getLevel() == null || event.getLevel().isClientSide() || event.getExplosion() == null) return;
        boolean fromShard = false;
        Entity direct = event.getExplosion().getDirectSourceEntity();
        Entity indirect = event.getExplosion().getIndirectSourceEntity();
        if (direct instanceof LivingEntity leD && (isCreeperShard(leD.getMainHandItem()) || isCreeperShard(leD.getOffhandItem()))) {
            fromShard = true;
        }
        if (!fromShard && indirect instanceof LivingEntity leI && (isCreeperShard(leI.getMainHandItem()) || isCreeperShard(leI.getOffhandItem()))) {
            fromShard = true;
        }
        if (!fromShard && !RECENT_SHARD_USES.isEmpty()) {
            long now = System.currentTimeMillis();
            Vec3 center = event.getExplosion().center();
            var it = RECENT_SHARD_USES.entrySet().iterator();
            while (it.hasNext()) {
                ShardUse u = it.next().getValue();
                if (u == null || (now - u.timestampMs()) > 1500L) {
                    it.remove();
                    continue;
                }
                if (u.pos().distanceToSqr(center) <= 576.0) {
                    fromShard = true;
                    break;
                }
            }
        }
        if (fromShard) {
            event.getAffectedBlocks().clear();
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
            StarfallStructurizeHandlers.registerAll();
            LOGGER.info("[StarfallBastion] Structurize coin-paid survival blueprint handlers registered.");
        });
    }

    static final class CostQuote {
        final int solidBlocks;
        final long copperCost;
        final String label;

        CostQuote(int solidBlocks, long copperCost, String label) {
            this.solidBlocks = solidBlocks;
            this.copperCost = copperCost;
            this.label = label;
        }
    }

    static String formatCoins(long copper) {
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

    static CostQuote calcCost(Blueprint bp) {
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

    static boolean overlapsProtectedCoreOrBedrock(Level level, BlockPos pos, Blueprint bp, RotationMirror rotMir) {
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

    static List<BlockPos> collectBlueprintWorldPositions(Blueprint bp, BlockPos pos, RotationMirror rotMir, Level level) {
        List<BlockPos> out = new ArrayList<>();
        if (bp == null || pos == null || level == null) return out;
        try {
            bp.setRotationMirror(rotMir, level);
            BlockPos base = pos.subtract(bp.getPrimaryBlockOffset());
            List<BlockInfo> list = bp.getBlockInfoAsList();
            for (int i = 0; i < list.size(); i++) {
                BlockInfo bi = list.get(i);
                if (bi == null || bi.getPos() == null) continue;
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
                out.add(base.offset(bi.getPos()));
            }
        } catch (Throwable ignored) {
        }
        return out;
    }
}
