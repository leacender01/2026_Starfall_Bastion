package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.level.pathfinder.Path;
import net.minecraft.world.phys.AABB;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Squad Leader-Follower shared pathfinding for ground horde waves.
 *
 * Elects one Leader per squad to compute full A* navigation toward the Bastion core
 * once every 20 ticks, while Followers steer smoothly along the shared waypoint chain
 * with deterministic lateral spread and automatically hand back control to native /
 * Enhanced AI during close-range combat, core breach, or obstacle recovery.
 */
public final class StarfallHordeSwarm {
    private static final double PLAYER_HANDOFF_SQ = 10.0 * 10.0;
    private static final double CORE_HANDOFF_SQ = 12.0 * 12.0;
    private static final double TARGET_HANDOFF_SQ = 10.0 * 10.0;

    private static final Set<String> EXCLUDED_TAGS = Set.of(
            "sb_air_raider",
            "sb_sea_raider",
            "sb_apex_boss",
            "sb_citadel_boss",
            "sb_citadel_guard",
            "sb_citadel_aa",
            "sb_bm_sapper"
    );

    private static final Set<String> FLYING_IDS = Set.of(
            "minecraft:phantom",
            "minecraft:blaze",
            "minecraft:ghast",
            "minecraft:vex",
            "undead_revamp2:thespectre",
            "undead_revamp2:thesomnolence"
    );

    private static final class SquadState {
        UUID leaderUuid;
        long lastPathTick = -1000L;
        long lastSeenTick = 0L;
        final List<BlockPos> waypoints = new ArrayList<>();
    }

    private static final class MoveSample {
        double x;
        double y;
        double z;
        long lastMoveTick;
        long cooldownUntilTick;

        MoveSample(double x, double y, double z, long tick) {
            this.x = x;
            this.y = y;
            this.z = z;
            this.lastMoveTick = tick;
            this.cooldownUntilTick = -1L;
        }
    }

    private static final Map<String, SquadState> SQUADS = new HashMap<>();
    private static final Map<UUID, MoveSample> MOVE_SAMPLES = new HashMap<>();

    private static volatile int lastActiveSquads = 0;
    private static volatile int lastLeaders = 0;
    private static volatile int lastFollowersSteered = 0;
    private static volatile int lastReleasedCombat = 0;
    private static volatile long totalAStarSaved = 0L;

    private StarfallHordeSwarm() {
    }

    public static void init() {
        resetStats();
    }

    public static void resetStats() {
        SQUADS.clear();
        MOVE_SAMPLES.clear();
        lastActiveSquads = 0;
        lastLeaders = 0;
        lastFollowersSteered = 0;
        lastReleasedCombat = 0;
        totalAStarSaved = 0L;
    }

    public static int getLastActiveSquads() {
        return lastActiveSquads;
    }

    public static int getLastLeaders() {
        return lastLeaders;
    }

    public static int getLastFollowersSteered() {
        return lastFollowersSteered;
    }

    public static int getLastReleasedCombat() {
        return lastReleasedCombat;
    }

    public static long getTotalAStarSaved() {
        return totalAStarSaved;
    }

    public static boolean isEligibleGroundRaider(Mob mob) {
        if (mob == null || !mob.isAlive()) return false;
        Set<String> tags = mob.getTags();
        if (tags == null || tags.isEmpty()) return false;
        if (!tags.contains("sb_land_raider") && !tags.contains("sb_tri_mob")) return false;
        for (String ex : EXCLUDED_TAGS) {
            if (tags.contains(ex)) return false;
        }
        ResourceLocation id = BuiltInRegistries.ENTITY_TYPE.getKey(mob.getType());
        return id == null || !FLYING_IDS.contains(id.toString());
    }

    private static String resolveSquadKey(Mob mob) {
        for (String tag : mob.getTags()) {
            if (tag.startsWith("sb_squad_")) {
                return tag;
            }
        }
        return "sec_" + (mob.getBlockX() >> 4) + "_" + (mob.getBlockZ() >> 4);
    }

    private static boolean isNearActivePlayer(Mob mob, List<ServerPlayer> players) {
        for (int i = 0; i < players.size(); i++) {
            ServerPlayer sp = players.get(i);
            if (mob.distanceToSqr(sp) <= PLAYER_HANDOFF_SQ) {
                return true;
            }
        }
        return false;
    }

    private static boolean checkStuckCooldown(Mob mob, long tick) {
        UUID id = mob.getUUID();
        double mx = mob.getX();
        double my = mob.getY();
        double mz = mob.getZ();
        MoveSample ms = MOVE_SAMPLES.get(id);
        if (ms == null) {
            MOVE_SAMPLES.put(id, new MoveSample(mx, my, mz, tick));
            return false;
        }
        if (tick < ms.cooldownUntilTick) {
            return true;
        }
        double dx = mx - ms.x;
        double dy = my - ms.y;
        double dz = mz - ms.z;
        double distSq = dx * dx + dy * dy + dz * dz;
        if (distSq >= (0.35 * 0.35)) {
            ms.x = mx;
            ms.y = my;
            ms.z = mz;
            ms.lastMoveTick = tick;
            return false;
        }
        if (Math.abs(tick - ms.lastMoveTick) >= 40L) {
            ms.cooldownUntilTick = tick + 60L;
            ms.lastMoveTick = tick;
            return true;
        }
        return false;
    }

    private static BlockPos pickForwardWaypoint(Mob mob, List<BlockPos> waypoints) {
        int n = waypoints.size();
        if (n == 0) return null;
        int bestIdx = 0;
        double bestDistSq = Double.MAX_VALUE;
        double mx = mob.getX();
        double my = mob.getY();
        double mz = mob.getZ();
        for (int i = 0; i < n; i++) {
            BlockPos wp = waypoints.get(i);
            double dx = (wp.getX() + 0.5) - mx;
            double dy = wp.getY() - my;
            double dz = (wp.getZ() + 0.5) - mz;
            double d = dx * dx + dy * dy + dz * dz;
            if (d < bestDistSq) {
                bestDistSq = d;
                bestIdx = i;
            }
        }
        int targetIdx = Math.min(bestIdx + 2, n - 1);
        return waypoints.get(targetIdx);
    }

    public static int tickSwarm(ServerLevel level, int cx, int cy, int cz, long tick) {
        if (level == null) return 0;

        AABB box = new AABB(cx - 128.0, Math.max(-64.0, cy - 64.0), cz - 128.0, cx + 128.0, cy + 96.0, cz + 128.0);
        List<Mob> raiders = level.getEntitiesOfClass(Mob.class, box, StarfallHordeSwarm::isEligibleGroundRaider);
        if (raiders.isEmpty()) {
            lastActiveSquads = 0;
            lastLeaders = 0;
            lastFollowersSteered = 0;
            lastReleasedCombat = 0;
            return 0;
        }

        List<ServerPlayer> activePlayers = new ArrayList<>();
        for (ServerPlayer sp : level.players()) {
            if (sp != null && sp.isAlive() && !sp.isSpectator()) {
                activePlayers.add(sp);
            }
        }

        Map<String, List<Mob>> grouped = new HashMap<>();
        Set<UUID> aliveSet = new HashSet<>(raiders.size());
        for (int i = 0; i < raiders.size(); i++) {
            Mob m = raiders.get(i);
            aliveSet.add(m.getUUID());
            String key = resolveSquadKey(m);
            grouped.computeIfAbsent(key, k -> new ArrayList<>()).add(m);
        }

        int activeSquadCount = 0;
        int leaderCount = 0;
        int followersSteered = 0;
        int releasedCombat = 0;
        BlockPos coreTarget = new BlockPos(cx, cy, cz);

        for (Map.Entry<String, List<Mob>> entry : grouped.entrySet()) {
            List<Mob> members = entry.getValue();
            if (members.size() < 2) continue;

            activeSquadCount++;
            SquadState state = SQUADS.computeIfAbsent(entry.getKey(), k -> new SquadState());
            state.lastSeenTick = tick;

            Mob leader = null;
            if (state.leaderUuid != null) {
                for (int i = 0; i < members.size(); i++) {
                    if (state.leaderUuid.equals(members.get(i).getUUID())) {
                        leader = members.get(i);
                        break;
                    }
                }
            }
            if (leader == null) {
                double bestOuterSq = Double.MAX_VALUE;
                double bestAnySq = Double.MAX_VALUE;
                Mob bestOuter = null;
                Mob bestAny = null;
                for (int i = 0; i < members.size(); i++) {
                    Mob m = members.get(i);
                    double dx = m.getX() - (cx + 0.5);
                    double dz = m.getZ() - (cz + 0.5);
                    double d = dx * dx + dz * dz;
                    if (d < bestAnySq) {
                        bestAnySq = d;
                        bestAny = m;
                    }
                    if (d > CORE_HANDOFF_SQ && d < bestOuterSq) {
                        bestOuterSq = d;
                        bestOuter = m;
                    }
                }
                leader = (bestOuter != null) ? bestOuter : bestAny;
                if (leader != null) {
                    state.leaderUuid = leader.getUUID();
                }
            }
            if (leader == null) continue;
            leaderCount++;

            if (state.waypoints.isEmpty() || Math.abs(tick - state.lastPathTick) >= 20L) {
                state.lastPathTick = tick;
                state.waypoints.clear();
                try {
                    Path path = leader.getNavigation().createPath(coreTarget, 1);
                    if (path != null && path.getNodeCount() > 0) {
                        int count = path.getNodeCount();
                        for (int ni = 0; ni < count; ni++) {
                            state.waypoints.add(path.getNode(ni).asBlockPos());
                        }
                        leader.getNavigation().moveTo(path, 1.15);
                    } else {
                        state.waypoints.add(leader.blockPosition());
                        state.waypoints.add(coreTarget);
                    }
                } catch (Throwable ignored) {
                    state.waypoints.add(leader.blockPosition());
                    state.waypoints.add(coreTarget);
                }
            }

            UUID leaderId = leader.getUUID();
            for (int i = 0; i < members.size(); i++) {
                Mob follower = members.get(i);
                if (leaderId.equals(follower.getUUID())) continue;

                double cdx = follower.getX() - (cx + 0.5);
                double cdz = follower.getZ() - (cz + 0.5);
                boolean nearCore = (cdx * cdx + cdz * cdz) <= CORE_HANDOFF_SQ;
                LivingEntity target = follower.getTarget();
                boolean nearCombatTarget = target != null && target.isAlive() && follower.distanceToSqr(target) <= TARGET_HANDOFF_SQ;

                if (nearCore || nearCombatTarget || isNearActivePlayer(follower, activePlayers) || checkStuckCooldown(follower, tick)) {
                    releasedCombat++;
                    continue;
                }

                BlockPos wp = pickForwardWaypoint(follower, state.waypoints);
                if (wp == null) continue;

                try {
                    follower.getNavigation().stop();
                } catch (Throwable ignored) {
                }
                totalAStarSaved++;

                int idHash = Math.abs(follower.getId());
                double angle = (idHash % 7) * 0.9;
                double radius = 0.9 + ((idHash % 3) * 0.45);
                double tx = wp.getX() + 0.5 + Math.cos(angle) * radius;
                double ty = wp.getY();
                double tz = wp.getZ() + 0.5 + Math.sin(angle) * radius;

                follower.getMoveControl().setWantedPosition(tx, ty, tz, 1.15);
                if (follower.horizontalCollision && follower.onGround()) {
                    follower.getJumpControl().jump();
                }
                followersSteered++;
            }
        }

        if ((tick % 200L) < 4L) {
            Iterator<Map.Entry<String, SquadState>> sqIt = SQUADS.entrySet().iterator();
            while (sqIt.hasNext()) {
                SquadState st = sqIt.next().getValue();
                if (st == null || Math.abs(tick - st.lastSeenTick) > 200L) {
                    sqIt.remove();
                }
            }
            MOVE_SAMPLES.keySet().removeIf(uuid -> !aliveSet.contains(uuid));
        }

        lastActiveSquads = activeSquadCount;
        lastLeaders = leaderCount;
        lastFollowersSteered = followersSteered;
        lastReleasedCombat = releasedCombat;
        return followersSteered;
    }
}
