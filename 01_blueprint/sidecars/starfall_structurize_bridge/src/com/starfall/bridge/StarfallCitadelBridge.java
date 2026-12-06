package com.starfall.bridge;

import ballistix.api.event.BlastEvent;
import ballistix.api.silo.ILauncherControlPanel;
import ballistix.api.silo.ILauncherPlatform;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.event.server.ServerStartingEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;

/**
 * M5 Asymmetric Citadel & Real Ballistix 1000-1300m ICBM Endgame Bridge.
 * - Path A: 180s CQB Core Holdout (requires player within 14m, freezes on sb_empty_paused / sb_afk_paused)
 * - Path B: Real Ballistix ICBM launch from (+-54, +-16) silos with Create B.3 dual-axis hatch open,
 *   MFFS skylight sync, full-flight (>=2400 tick) blast chunk tickets, and B-02 BlastEvent victory hook.
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge")
public final class StarfallCitadelBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger("StarfallCitadelBridge");
    private static final long ICBM_FLIGHT_TICKET_TIMEOUT = 2400L;
    private static final double PATH_A_HOLD_RADIUS_SQ = 14.0 * 14.0;

    private static volatile BlockPos citadelCorePos = null;
    private static volatile BlockPos activeSiloPanelPos = null;
    private static volatile String activeSiloMechId = "b3_silo_hatch_0";
    private static volatile boolean icbmLaunchActive = false;
    private static volatile long icbmLaunchTick = 0L;
    private static volatile int pathAHoldoutTicksRemaining = 0;
    private static volatile boolean pathAHoldoutActive = false;
    private static volatile boolean shieldZoneRestored = false;
    private static volatile Consumer<BlockPos> kubeStrikeCallback = null;

    private static final List<BlockPos> TICKETED_POSITIONS = new ArrayList<>();

    private StarfallCitadelBridge() {
    }

    private static CompoundTag getServerPdata(MinecraftServer srv) {
        return srv == null ? null : StarfallWallPresets.getKubeJsPersistentData(srv);
    }

    public static void configureCitadelBounds(int cx, int cy, int cz, int halfSize) {
        citadelCorePos = new BlockPos(cx, cy, cz);
        StarfallStructurizeBridge.setCitadelAnchor(true, cx, cy, cz);
        StarfallStructurizeBridge.setCitadelFoundationBounds(
                cx - halfSize, cy - 8, cz - halfSize,
                cx + halfSize, cy + 40, cz + halfSize
        );
        StarfallStructurizeBridge.setCitadelStrikeTarget(citadelCorePos, 52.0, pos -> handleCitadelImpact(null, pos));
    }

    public static void configureCitadelBounds(MinecraftServer srv, int cx, int cy, int cz, int halfSize) {
        configureCitadelBounds(cx, cy, cz, halfSize);
        CompoundTag pdata = getServerPdata(srv);
        if (pdata != null) {
            pdata.putInt("sb_citadel_x", cx);
            pdata.putInt("sb_citadel_y", cy);
            pdata.putInt("sb_citadel_z", cz);
        }
    }

    public static void registerStrikeCallback(Consumer<BlockPos> onImpact) {
        kubeStrikeCallback = onImpact;
        if (citadelCorePos != null) {
            StarfallStructurizeBridge.setCitadelStrikeTarget(citadelCorePos, 52.0, pos -> handleCitadelImpact(null, pos));
        }
    }

    @SubscribeEvent
    public static void onServerStarting(ServerStartingEvent event) {
        restoreFromServerPdata(event.getServer());
    }

    private static void restoreFromServerPdata(MinecraftServer srv) {
        if (srv == null) return;
        CompoundTag pdata = getServerPdata(srv);
        if (pdata == null) return;
        if (pdata.getBoolean("sb_citadel_alive") && (pdata.contains("sb_citadel_x") || pdata.contains("sb_citadel_z"))) {
            int cx = pdata.getInt("sb_citadel_x");
            int cy = pdata.contains("sb_citadel_y") ? pdata.getInt("sb_citadel_y") : 64;
            int cz = pdata.getInt("sb_citadel_z");
            if (cx != 0 || cz != 0) {
                configureCitadelBounds(cx, cy, cz, 32);
                if (pdata.getBoolean("sb_citadel_built")
                        && (pdata.getBoolean("sb_citadel_inner_shield_on") || pdata.getBoolean("sb_citadel_outer_shield_on"))) {
                    StarfallMffsFilterHelper.clearCitadelForceFieldZones();
                    StarfallMffsFilterHelper.registerCitadelForceFieldZone(
                            new AABB(cx - 35, cy - 6, cz - 35, cx + 35, cy + 44, cz + 35)
                    );
                    shieldZoneRestored = true;
                }
            }
        }
        if (pdata.getBoolean("sb_path_a_holdout_active")) {
            pathAHoldoutActive = true;
            int rem = pdata.getInt("sb_path_a_holdout_ticks");
            pathAHoldoutTicksRemaining = rem > 0 ? rem : 3600;
        }
    }

    public static void startPathAHoldout(ServerLevel level, int durationTicks) {
        pathAHoldoutActive = true;
        pathAHoldoutTicksRemaining = Math.max(200, durationTicks);
        if (level != null) {
            CompoundTag pdata = getServerPdata(level.getServer());
            if (pdata != null) {
                pdata.putBoolean("sb_path_a_holdout_active", true);
                pdata.putInt("sb_path_a_holdout_ticks", pathAHoldoutTicksRemaining);
            }
        }
    }

    public static void stopPathAHoldout(ServerLevel level) {
        pathAHoldoutActive = false;
        pathAHoldoutTicksRemaining = 0;
        if (level != null) {
            CompoundTag pdata = getServerPdata(level.getServer());
            if (pdata != null) {
                pdata.putBoolean("sb_path_a_holdout_active", false);
                pdata.putInt("sb_path_a_holdout_ticks", 0);
            }
        }
    }

    public static int getPathAHoldoutTicksRemaining() {
        return pathAHoldoutTicksRemaining;
    }

    public static boolean isPathAHoldoutActive() {
        return pathAHoldoutActive;
    }

    public static boolean requestLaunchFromTerminal(ServerPlayer sp, ServerLevel level, BlockPos siloPanelPos) {
        if (level == null || siloPanelPos == null) return false;
        CompoundTag pdata = getServerPdata(level.getServer());
        int cx = pdata != null ? pdata.getInt("sb_citadel_x") : 0;
        int cy = pdata != null ? pdata.getInt("sb_citadel_y") : 0;
        int cz = pdata != null ? pdata.getInt("sb_citadel_z") : 0;
        if (cx == 0 && cy == 0 && cz == 0) {
            if (citadelCorePos != null) {
                cx = citadelCorePos.getX();
                cy = citadelCorePos.getY();
                cz = citadelCorePos.getZ();
            } else {
                sp.displayClientMessage(Component.literal("§c[戰略打擊] 尚未鎖定終極要塞座標"), true);
                return false;
            }
        }
        // Locate real HQ silos around (sb_core_x +- 54, sb_core_z +- 16) if caller passed sand-table/player pos
        BlockPos resolvedSilo = siloPanelPos;
        if (findControlPanelNear(level, resolvedSilo, 6) == null && pdata != null) {
            int hqX = pdata.getInt("sb_core_x");
            int hqY = pdata.contains("sb_core_y") ? pdata.getInt("sb_core_y") : siloPanelPos.getY();
            int hqZ = pdata.getInt("sb_core_z");
            BlockPos[] candidates = new BlockPos[]{
                    new BlockPos(hqX + 54, hqY, hqZ + 16),
                    new BlockPos(hqX - 54, hqY, hqZ - 16),
                    new BlockPos(hqX + 54, hqY + 6, hqZ + 16),
                    new BlockPos(hqX - 54, hqY + 7, hqZ - 16)
            };
            for (BlockPos c : candidates) {
                if (findControlPanelNear(level, c, 6) != null) {
                    resolvedSilo = c;
                    break;
                }
            }
        }
        String hatchId = (pdata != null && resolvedSilo.getX() < pdata.getInt("sb_core_x"))
                ? "b3_silo_hatch_1" : "b3_silo_hatch_0";
        return launchRealIcbm(level, resolvedSilo, new BlockPos(cx, cy, cz), hatchId, kubeStrikeCallback);
    }

    /**
     * Launches a real Ballistix ICBM from the HQ silo at (+-54, +-16) to the Citadel 1000-1300m away.
     * Verifies ILauncherPlatform.hasMissile() BEFORE confirming launch, opens Create B.3 dual-axis hatch,
     * ensures MFFS skylight clearance, keeps blast chunk tickets alive for the full flight (>=2400 ticks),
     * and wires B-02 BlastEvent target interception.
     */
    public static boolean launchRealIcbm(ServerLevel level, BlockPos siloPanelPos, BlockPos targetPos,
                                         String siloHatchMechId, Consumer<BlockPos> onImpact) {
        if (level == null || siloPanelPos == null || targetPos == null) return false;
        configureCitadelBounds(level.getServer(), targetPos.getX(), targetPos.getY(), targetPos.getZ(), 32);
        activeSiloPanelPos = siloPanelPos;
        if (siloHatchMechId != null && !siloHatchMechId.isEmpty()) {
            activeSiloMechId = siloHatchMechId;
        }
        if (onImpact != null) {
            kubeStrikeCallback = onImpact;
        }

        // 1. Open Create B.3 dual-axis Lv5 silo hatch & clear skylight
        StarfallCreateMechanismController.triggerSiloHatch(level, activeSiloMechId, true);
        clearSiloSkylightColumn(level, siloPanelPos);

        // 2. Apply full-corridor chunk tickets (origin + mid-flight hops + target)
        clearTrackedTickets(level);
        addTicket(level, siloPanelPos);
        int hops = 5;
        for (int h = 1; h < hops; h++) {
            double t = (double) h / hops;
            int mx = (int) Math.round(siloPanelPos.getX() + (targetPos.getX() - siloPanelPos.getX()) * t);
            int my = Math.max(siloPanelPos.getY(), targetPos.getY());
            int mz = (int) Math.round(siloPanelPos.getZ() + (targetPos.getZ() - siloPanelPos.getZ()) * t);
            addTicket(level, new BlockPos(mx, my, mz));
        }
        addTicket(level, targetPos);

        // 3. Register target strike interception on StarfallStructurizeBridge (B-02)
        StarfallStructurizeBridge.setCitadelStrikeTarget(targetPos, 52.0, hitPos -> handleCitadelImpact(level, hitPos));

        // 4. Verify & trigger real Ballistix ILauncherControlPanel
        boolean launched = false;
        ILauncherControlPanel panel = findControlPanelNear(level, siloPanelPos, 6);
        if (panel != null) {
            try {
                panel.setTarget(targetPos);
                ILauncherPlatform platform = panel.getPlatform();
                if (platform != null && platform.hasMissile()) {
                    panel.launch();
                    launched = true;
                } else {
                    LOGGER.warn("Ballistix launch aborted: platform missing missile at {}", siloPanelPos);
                }
            } catch (Throwable t) {
                LOGGER.warn("Ballistix panel launch warning at {}", siloPanelPos, t);
            }
        } else {
            LOGGER.warn("Ballistix ILauncherControlPanel not found near {}", siloPanelPos);
        }

        if (!launched) {
            StarfallCreateMechanismController.triggerSiloHatch(level, activeSiloMechId, false);
            clearTrackedTickets(level);
            return false;
        }

        icbmLaunchActive = true;
        icbmLaunchTick = level.getGameTime();
        CompoundTag pdata = getServerPdata(level.getServer());
        if (pdata != null) {
            pdata.putBoolean("sb_icbm_in_flight", true);
            pdata.putLong("sb_icbm_launch_tick", icbmLaunchTick);
            pdata.putBoolean("sb_icbm_launched_real", true);
        }
        return true;
    }

    private static ILauncherControlPanel findControlPanelNear(ServerLevel level, BlockPos center, int radius) {
        for (int dx = -radius; dx <= radius; dx++) {
            for (int dy = -4; dy <= 6; dy++) {
                for (int dz = -radius; dz <= radius; dz++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    BlockEntity be = level.getBlockEntity(p);
                    if (be instanceof ILauncherControlPanel panel) {
                        return panel;
                    }
                }
            }
        }
        return null;
    }

    private static void clearSiloSkylightColumn(ServerLevel level, BlockPos origin) {
        int maxY = Math.min(level.getMaxBuildHeight() - 1, origin.getY() + 28);
        for (int y = origin.getY() + 2; y <= maxY; y++) {
            for (int dx = -1; dx <= 1; dx++) {
                for (int dz = -1; dz <= 1; dz++) {
                    BlockPos p = new BlockPos(origin.getX() + dx, y, origin.getZ() + dz);
                    BlockState bs = level.getBlockState(p);
                    String key = bs.getBlock().builtInRegistryHolder().key().location().toString();
                    if (key.startsWith("mffs:") || bs.is(Blocks.TINTED_GLASS) || bs.is(Blocks.IRON_BARS)) {
                        level.setBlockAndUpdate(p, Blocks.AIR.defaultBlockState());
                    }
                }
            }
        }
    }

    @SubscribeEvent
    public static void onBallistixBlast(BlastEvent event) {
        if (event == null || event.world == null || event.world.isClientSide()) return;
        if (!(event.world instanceof ServerLevel sl)) return;
        if (event.iExplosion == null || event.iExplosion.position == null) return;
        if (citadelCorePos == null) {
            restoreFromServerPdata(sl.getServer());
        }
        if (citadelCorePos == null) return;

        BlockPos hit = event.iExplosion.position;
        double dx = hit.getX() - citadelCorePos.getX();
        double dz = hit.getZ() - citadelCorePos.getZ();
        double distSq = dx * dx + dz * dz;
        if (distSq <= 58.0 * 58.0) {
            handleCitadelImpact(sl, hit);
        }
    }

    @SubscribeEvent
    public static void onServerTick(ServerTickEvent.Post event) {
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        ServerLevel ow = srv.overworld();
        if (ow == null) return;
        CompoundTag pdata = getServerPdata(srv);
        if (pdata == null) return;

        if ((citadelCorePos == null || !shieldZoneRestored) && (srv.getTickCount() % 40) == 0) {
            restoreFromServerPdata(srv);
        }

        boolean paused = pdata.getBoolean("sb_empty_paused") || pdata.getBoolean("sb_afk_paused");
        if (!paused && pathAHoldoutActive && pathAHoldoutTicksRemaining > 0 && citadelCorePos != null) {
            boolean playerHolding = false;
            for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
                if (sp == null || !sp.isAlive() || sp.isSpectator()) continue;
                if (!sp.level().dimension().equals(ow.dimension())) continue;
                double dx = sp.getX() - (citadelCorePos.getX() + 0.5);
                double dz = sp.getZ() - (citadelCorePos.getZ() + 0.5);
                double dy = Math.abs(sp.getY() - citadelCorePos.getY());
                if ((dx * dx + dz * dz) <= PATH_A_HOLD_RADIUS_SQ && dy <= 8.0) {
                    playerHolding = true;
                    break;
                }
            }
            if (playerHolding) {
                pathAHoldoutTicksRemaining--;
                if ((pathAHoldoutTicksRemaining % 20) == 0) {
                    pdata.putInt("sb_path_a_holdout_ticks", pathAHoldoutTicksRemaining);
                }
                if (pathAHoldoutTicksRemaining <= 0) {
                    pathAHoldoutActive = false;
                    pdata.putBoolean("sb_path_a_holdout_active", false);
                    pdata.putBoolean("sb_path_a_holdout_complete", true);
                }
            }
        }

        // Keep launch chunk tickets alive for the entire 1000-1300m flight (>= 2400 ticks)
        if (icbmLaunchActive && (ow.getGameTime() - icbmLaunchTick) >= ICBM_FLIGHT_TICKET_TIMEOUT) {
            icbmLaunchActive = false;
            pdata.putBoolean("sb_icbm_in_flight", false);
            StarfallCreateMechanismController.triggerSiloHatch(ow, activeSiloMechId, false);
            clearTrackedTickets(ow);
        }
    }

    private static void handleCitadelImpact(ServerLevel level, BlockPos hitPos) {
        icbmLaunchActive = false;
        if (level != null) {
            CompoundTag pdata = getServerPdata(level.getServer());
            if (pdata != null) {
                pdata.putBoolean("sb_icbm_in_flight", false);
                pdata.putBoolean("sb_citadel_icbm_impact", true);
                pdata.putInt("sb_citadel_impact_x", hitPos.getX());
                pdata.putInt("sb_citadel_impact_y", hitPos.getY());
                pdata.putInt("sb_citadel_impact_z", hitPos.getZ());
            }
            StarfallCreateMechanismController.triggerSiloHatch(level, activeSiloMechId, false);
            clearTrackedTickets(level);
        }
        Consumer<BlockPos> cb = kubeStrikeCallback;
        if (cb != null) {
            try {
                cb.accept(hitPos);
            } catch (Throwable t) {
                LOGGER.warn("Citadel strike callback failed", t);
            }
        }
    }

    private static void addTicket(ServerLevel level, BlockPos pos) {
        TICKETED_POSITIONS.add(pos);
        StarfallStructurizeBridge.setBlastChunkTicket(level, pos, true);
    }

    private static void clearTrackedTickets(ServerLevel level) {
        for (BlockPos p : TICKETED_POSITIONS) {
            StarfallStructurizeBridge.setBlastChunkTicket(level, p, false);
        }
        TICKETED_POSITIONS.clear();
    }
}
