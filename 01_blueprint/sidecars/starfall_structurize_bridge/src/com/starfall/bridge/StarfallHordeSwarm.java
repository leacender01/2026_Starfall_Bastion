package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.level.levelgen.Heightmap;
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
    private static volatile int lastLaneFollowersSteered = 0;
    private static volatile long totalLaneAStarSaved = 0L;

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
        lastLaneFollowersSteered = 0;
        totalLaneAStarSaved = 0L;
    }

    public static int getLastLaneFollowersSteered() {
        return lastLaneFollowersSteered;
    }

    public static long getTotalLaneAStarSaved() {
        return totalLaneAStarSaved;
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

    private static boolean isBarbedWireAt(ServerLevel level, int x, int y, int z) {
        for (int dy = 0; dy <= 1; dy++) {
            BlockPos bp = new BlockPos(x, y + dy, z);
            if (!level.isLoaded(bp)) continue;
            ResourceLocation key = BuiltInRegistries.BLOCK.getKey(level.getBlockState(bp).getBlock());
            if (key != null && "superbwarfare:barbed_wire".equals(key.toString())) {
                return true;
            }
        }
        return false;
    }

    /** If a hostile mob is about to step into barbed wire and not jammed by >=6 peers, steer +-2..4 laterally. */
    private static boolean steerAroundBarbedWire(ServerLevel level, Mob mob, double targetX, double targetY, double targetZ, double speed) {
        if (level == null || mob == null || !mob.isAlive()) return false;
        double mx = mob.getX();
        double mz = mob.getZ();
        int my = (int) Math.floor(mob.getY());
        double vx = targetX - mx;
        double vz = targetZ - mz;
        double len = Math.sqrt(vx * vx + vz * vz);
        if (len < 0.5) return false;
        double ux = vx / len;
        double uz = vz / len;

        int aheadX = (int) Math.floor(mx + ux * 1.45);
        int aheadZ = (int) Math.floor(mz + uz * 1.45);
        int step2X = (int) Math.floor(mx + ux * 2.4);
        int step2Z = (int) Math.floor(mz + uz * 2.4);
        int feetX = (int) Math.floor(mx);
        int feetZ = (int) Math.floor(mz);
        boolean wireAhead = isBarbedWireAt(level, aheadX, my, aheadZ)
                || isBarbedWireAt(level, step2X, my, step2Z)
                || isBarbedWireAt(level, feetX, my, feetZ);
        if (!wireAhead) return false;

        List<Mob> nearby = level.getEntitiesOfClass(Mob.class, mob.getBoundingBox().inflate(3.5));
        if (nearby.size() >= 6) {
            return false; // Overwhelming crowd pushes through
        }

        double px = -uz;
        double pz = ux;
        int prefSign = ((mob.getId() & 1) == 0) ? 1 : -1;
        int[] dists = new int[] { 2, 3, 4 };
        for (int dist : dists) {
            for (int s = 0; s < 2; s++) {
                int sign = (s == 0) ? prefSign : -prefSign;
                double candX = mx + px * (dist * sign) + ux * 0.6;
                double candZ = mz + pz * (dist * sign) + uz * 0.6;
                int cbx = (int) Math.floor(candX);
                int cbz = (int) Math.floor(candZ);
                if (!isBarbedWireAt(level, cbx, my, cbz)) {
                    mob.getMoveControl().setWantedPosition(candX, targetY, candZ, speed);
                    return true;
                }
            }
        }
        return false;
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
        if (Math.abs(tick - ms.lastMoveTick) >= 20L) {
            ms.cooldownUntilTick = tick + 10L;
            ms.lastMoveTick = tick;
            // Active sidestep + jump recovery so followers escape 1-2 block corners immediately
            try {
                double yawRad = Math.toRadians(mob.getYRot());
                double sideSign = ((mob.getId() & 1) == 0) ? 1.0 : -1.0;
                double sideX = Math.cos(yawRad) * 2.0 * sideSign - Math.sin(yawRad) * 1.2;
                double sideZ = Math.sin(yawRad) * 2.0 * sideSign + Math.cos(yawRad) * 1.2;
                mob.getMoveControl().setWantedPosition(mx + sideX, my, mz + sideZ, 1.15);
                if (mob.onGround()) {
                    mob.getJumpControl().jump();
                }
            } catch (Throwable ignored) {
            }
            return true;
        }
        return false;
    }

    private static BlockPos computeIntermediateTarget(ServerLevel level, BlockPos from, BlockPos goal, double maxSegmentDist) {
        if (from == null || goal == null || level == null) return goal;
        double dx = goal.getX() - from.getX();
        double dz = goal.getZ() - from.getZ();
        double horiz = Math.hypot(dx, dz);
        if (horiz <= 40.0) {
            return goal;
        }
        double scale = Math.min(maxSegmentDist, horiz) / Math.max(1.0, horiz);
        int tx = (int) Math.round(from.getX() + dx * scale);
        int tz = (int) Math.round(from.getZ() + dz * scale);
        int ty = goal.getY();
        try {
            if (level.isLoaded(new BlockPos(tx, from.getY(), tz))) {
                int h = level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, tx, tz);
                if (h > level.getMinBuildHeight() && h < level.getMaxBuildHeight()) {
                    ty = h;
                }
            }
        } catch (Throwable ignored) {
        }
        return new BlockPos(tx, ty, tz);
    }

    private static void populateFallbackSubWaypoints(ServerLevel level, BlockPos from, BlockPos segTarget, List<BlockPos> out) {
        out.add(from);
        double dx = segTarget.getX() - from.getX();
        double dz = segTarget.getZ() - from.getZ();
        double dist = Math.hypot(dx, dz);
        int steps = Math.max(1, Math.min(6, (int) Math.ceil(dist / 8.0)));
        for (int s = 1; s <= steps; s++) {
            double t = (double) s / (double) steps;
            int sx = (int) Math.round(from.getX() + dx * t);
            int sz = (int) Math.round(from.getZ() + dz * t);
            int sy = (int) Math.round(from.getY() + (segTarget.getY() - from.getY()) * t);
            try {
                if (level != null && level.isLoaded(new BlockPos(sx, sy, sz))) {
                    int h = level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, sx, sz);
                    if (h > level.getMinBuildHeight() && h < level.getMaxBuildHeight()) sy = h;
                }
            } catch (Throwable ignored) {
            }
            out.add(new BlockPos(sx, sy, sz));
        }
    }

    private static boolean hasClearGroundStep(ServerLevel level, Mob mob, BlockPos wp) {
        if (level == null || mob == null || wp == null) return false;
        if (!level.isLoaded(wp)) return false;
        try {
            if (level.getBlockState(wp).blocksMotion() && level.getBlockState(wp.above()).blocksMotion()) {
                return false;
            }
            BlockPos cur = mob.blockPosition();
            int dx = wp.getX() - cur.getX();
            int dz = wp.getZ() - cur.getZ();
            int steps = Math.max(1, Math.min(6, (int) Math.ceil(Math.hypot(dx, dz))));
            for (int i = 1; i <= steps; i++) {
                double t = (double) i / (double) steps;
                int bx = (int) Math.round(cur.getX() + dx * t);
                int bz = (int) Math.round(cur.getZ() + dz * t);
                BlockPos check = new BlockPos(bx, cur.getY(), bz);
                if (!level.isLoaded(check)) return false;
                if (level.getBlockState(check).blocksMotion() && level.getBlockState(check.above()).blocksMotion()) {
                    return false;
                }
            }
            return true;
        } catch (Throwable ignored) {
            return false;
        }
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

        // Must cover the night-wave ring outside the 148m Master Compound (outerR+24..+48): shared scan radius.
        double swR = StarfallServerHotpaths.hostileScanRadius(level);
        AABB box = new AABB(cx - swR, Math.max(-64.0, cy - 64.0), cz - swR, cx + swR, cy + 96.0, cz + swR);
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

        // Unified Enemy AI: acquire nearest player or friendly defender within 24m for all ground raiders
        for (int ri = 0; ri < raiders.size(); ri++) {
            Mob rm = raiders.get(ri);
            LivingEntity curTgt = rm.getTarget();
            if (curTgt == null || !curTgt.isAlive()) {
                LivingEntity bestTgt = null;
                double bestD2 = 24.0 * 24.0;
                for (int pi = 0; pi < activePlayers.size(); pi++) {
                    ServerPlayer sp = activePlayers.get(pi);
                    if (sp.isCreative()) continue;
                    double d2 = rm.distanceToSqr(sp);
                    if (d2 < bestD2) { bestD2 = d2; bestTgt = sp; }
                }
                AABB fBox = rm.getBoundingBox().inflate(22.0, 8.0, 22.0);
                List<LivingEntity> allies = level.getEntitiesOfClass(LivingEntity.class, fBox,
                        e -> e != null && e.isAlive() && StarfallServerHotpaths.isFriendlyDefender(e));
                for (int ai = 0; ai < allies.size(); ai++) {
                    LivingEntity al = allies.get(ai);
                    double d2 = rm.distanceToSqr(al);
                    if (d2 < bestD2) { bestD2 = d2; bestTgt = al; }
                }
                if (bestTgt != null) {
                    rm.setTarget(bestTgt);
                }
            }
        }

        // Base Wall & All-4-Gate Siege HP Tracking (every 40 ticks = 2s)
        if ((tick % 40L) == 0L && level.getServer() != null) {
            net.minecraft.nbt.CompoundTag spData = StarfallWallPresets.getKubeJsPersistentData(level.getServer());
            if (spData != null) {
                String[] dirs = new String[]{"north", "south", "west", "east"};
                int[][] gateCoords = new int[][]{
                        {cx, cz - 104},
                        {cx, cz + 112},
                        {cx - 132, cz - 2},
                        {cx + 132, cz - 2}
                };
                if (spData.contains("sb_base_gates_json")) {
                    try {
                        String rawG = spData.getString("sb_base_gates_json");
                        if (rawG != null && rawG.startsWith("[")) {
                            com.google.gson.JsonArray arr = com.google.gson.JsonParser.parseString(rawG).getAsJsonArray();
                            for (int gi = 0; gi < arr.size(); gi++) {
                                com.google.gson.JsonObject go = arr.get(gi).getAsJsonObject();
                                String gd = go.has("dir") ? go.get("dir").getAsString() : "";
                                int gxVal = go.has("gx") ? go.get("gx").getAsInt() : (go.has("x") ? go.get("x").getAsInt() : cx);
                                int gzVal = go.has("gz") ? go.get("gz").getAsInt() : (go.has("z") ? go.get("z").getAsInt() : cz);
                                for (int di = 0; di < 4; di++) {
                                    if (dirs[di].equals(gd)) {
                                        gateCoords[di][0] = gxVal;
                                        gateCoords[di][1] = gzVal;
                                    }
                                }
                            }
                        }
                    } catch (Throwable ignored) {}
                }
                int[] gateAtk = new int[4];
                int[] wallAtk = new int[4];
                for (int ri = 0; ri < raiders.size(); ri++) {
                    Mob rm = raiders.get(ri);
                    double rx = rm.getX();
                    double rz = rm.getZ();
                    int bestG = 0;
                    double bestGd = Double.MAX_VALUE;
                    for (int gi = 0; gi < 4; gi++) {
                        double gd = Math.hypot(rx - gateCoords[gi][0], rz - gateCoords[gi][1]);
                        if (gd < bestGd) { bestGd = gd; bestG = gi; }
                    }
                    if (bestGd <= 10.5) {
                        gateAtk[bestG]++;
                    } else {
                        double coreDist = Math.hypot(rx - (cx + 0.5), rz - (cz + 0.5));
                        if (coreDist >= 98.0 && coreDist <= 156.0) {
                            double dx = rx - cx;
                            double dz = rz - cz;
                            int wDir = (Math.abs(dz) >= Math.abs(dx)) ? (dz < 0 ? 0 : 1) : (dx < 0 ? 2 : 3);
                            wallAtk[wDir]++;
                        }
                    }
                }
                for (int di = 0; di < 4; di++) {
                    if (gateAtk[di] > 0) {
                        String gKey = "sb_gate_hp_" + dirs[di];
                        int cur = spData.contains(gKey) ? spData.getInt(gKey) : 120;
                        if (cur > 0) {
                            int dmg = Math.min(cur, Math.max(2, gateAtk[di] * 2));
                            int nextHp = Math.max(0, cur - dmg);
                            spData.putInt(gKey, nextHp);
                            if (nextHp == 0) {
                                try {
                                    StarfallCreateMechanismController.triggerBlastDoor(level, "b1_gate_" + dirs[di], true);
                                } catch (Throwable ignored) {}
                            }
                        }
                    }
                    if (wallAtk[di] > 0) {
                        String wKey = "sb_wall_hp_" + dirs[di];
                        int curW = spData.contains(wKey) ? spData.getInt(wKey) : 1000;
                        if (curW > 0) {
                            int dmgW = Math.min(curW, Math.max(2, wallAtk[di] * 2));
                            spData.putInt(wKey, Math.max(0, curW - dmgW));
                        }
                    }
                }
            }
        }

        int[][] cardinalGates = new int[][]{
                {cx, cy, cz - 104},
                {cx, cy, cz + 112},
                {cx - 132, cy, cz - 2},
                {cx + 132, cy, cz - 2}
        };

        for (Map.Entry<String, List<Mob>> entry : grouped.entrySet()) {
            List<Mob> members = entry.getValue();
            if (members.isEmpty()) continue;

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
                BlockPos lPos = leader.blockPosition();
                double distToCore = Math.hypot(leader.getX() - (cx + 0.5), leader.getZ() - (cz + 0.5));
                BlockPos routeGoal = coreTarget;
                if (distToCore > 108.0) {
                    int[] bestG = cardinalGates[0];
                    double bestGd = Double.MAX_VALUE;
                    for (int[] g : cardinalGates) {
                        double gd = Math.hypot(leader.getX() - g[0], leader.getZ() - g[2]);
                        if (gd < bestGd) { bestGd = gd; bestG = g; }
                    }
                    if (bestGd > 10.0) {
                        routeGoal = new BlockPos(bestG[0], bestG[1], bestG[2]);
                    }
                }
                List<BlockPos> roadWps = StarfallRoadNav.planRoadWaypoints(leader.getX(), leader.getZ(), routeGoal.getX() + 0.5, routeGoal.getZ() + 0.5);
                if (!roadWps.isEmpty()) {
                    state.waypoints.addAll(roadWps);
                    BlockPos stepWp = pickForwardWaypoint(leader, state.waypoints);
                    if (stepWp != null) {
                        leader.getNavigation().moveTo(stepWp.getX() + 0.5, stepWp.getY(), stepWp.getZ() + 0.5, 1.15);
                    }
                } else {
                    BlockPos segTarget = computeIntermediateTarget(level, lPos, routeGoal, 36.0);
                    try {
                        Path path = leader.getNavigation().createPath(segTarget, 1);
                        if (path != null && path.getNodeCount() > 0) {
                            int count = path.getNodeCount();
                            for (int ni = 0; ni < count; ni++) {
                                state.waypoints.add(path.getNode(ni).asBlockPos());
                            }
                            leader.getNavigation().moveTo(path, 1.15);
                        } else {
                            populateFallbackSubWaypoints(level, lPos, segTarget, state.waypoints);
                            leader.getNavigation().moveTo(segTarget.getX() + 0.5, segTarget.getY(), segTarget.getZ() + 0.5, 1.15);
                        }
                    } catch (Throwable ignored) {
                        populateFallbackSubWaypoints(level, lPos, segTarget, state.waypoints);
                    }
                }
            }
            steerAroundBarbedWire(level, leader, cx + 0.5, cy, cz + 0.5, 1.15);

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

                if (!hasClearGroundStep(level, follower, wp)) {
                    follower.getNavigation().moveTo(wp.getX() + 0.5, wp.getY(), wp.getZ() + 0.5, 1.15);
                    followersSteered++;
                    continue;
                }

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

                if (!steerAroundBarbedWire(level, follower, tx, ty, tz, 1.15)) {
                    follower.getMoveControl().setWantedPosition(tx, ty, tz, 1.15);
                }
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

    /**
     * Shared lane-squad pathfinding for warfront friendly/enemy marching columns.
     * Scans opponents within 44 blocks first; non-engaged units share a single
     * Leader A* waypoint chain per lane squad while Followers column-march via MoveControl.
     */
    public static int steerLaneSquad(
            ServerLevel level,
            List<?> rawUnits,
            List<?> rawOpponents,
            String squadKey,
            double targetX,
            double targetY,
            double targetZ,
            double speed,
            long tick
    ) {
        if (level == null || rawUnits == null || rawUnits.isEmpty()) return 0;

        List<Mob> units = new ArrayList<>(rawUnits.size());
        for (int i = 0; i < rawUnits.size(); i++) {
            Object o = rawUnits.get(i);
            if (o instanceof Mob m && m.isAlive()) {
                units.add(m);
            }
        }
        if (units.isEmpty()) return 0;

        List<Mob> opponents = new ArrayList<>();
        if (rawOpponents != null) {
            for (int i = 0; i < rawOpponents.size(); i++) {
                Object o = rawOpponents.get(i);
                if (o instanceof Mob m && m.isAlive()) {
                    opponents.add(m);
                }
            }
        }

        List<Mob> marching = new ArrayList<>(units.size());
        for (int i = 0; i < units.size(); i++) {
            Mob u = units.get(i);
            LivingEntity curTgt = u.getTarget();
            if (curTgt != null && curTgt.isAlive()) {
                continue;
            }
            Mob bestOpp = null;
            double bestD2 = 44.0 * 44.0;
            for (int j = 0; j < opponents.size(); j++) {
                Mob cand = opponents.get(j);
                double dx = cand.getX() - u.getX();
                double dz = cand.getZ() - u.getZ();
                double d2 = dx * dx + dz * dz;
                if (d2 < bestD2) {
                    bestD2 = d2;
                    bestOpp = cand;
                }
            }
            if (bestOpp != null) {
                u.setTarget(bestOpp);
                u.getNavigation().moveTo(bestOpp, speed);
            } else {
                marching.add(u);
            }
        }

        if (marching.isEmpty()) return 0;
        if (marching.size() == 1) {
            Mob single = marching.get(0);
            if (!steerAroundBarbedWire(level, single, targetX, targetY, targetZ, speed)) {
                single.getNavigation().moveTo(targetX, targetY, targetZ, speed);
            }
            return 0;
        }

        String key = "lane_" + (squadKey != null ? squadKey : "default");
        SquadState state = SQUADS.computeIfAbsent(key, k -> new SquadState());
        state.lastSeenTick = tick;

        Mob leader = null;
        if (state.leaderUuid != null) {
            for (int i = 0; i < marching.size(); i++) {
                if (state.leaderUuid.equals(marching.get(i).getUUID())) {
                    leader = marching.get(i);
                    break;
                }
            }
        }
        if (leader == null) {
            double bestSq = Double.MAX_VALUE;
            for (int i = 0; i < marching.size(); i++) {
                Mob m = marching.get(i);
                double dx = m.getX() - targetX;
                double dz = m.getZ() - targetZ;
                double d = dx * dx + dz * dz;
                if (d < bestSq) {
                    bestSq = d;
                    leader = m;
                }
            }
            if (leader != null) {
                state.leaderUuid = leader.getUUID();
            }
        }
        if (leader == null) return 0;

        BlockPos targetPos = BlockPos.containing(targetX, targetY, targetZ);
        BlockPos segTarget = computeIntermediateTarget(level, leader.blockPosition(), targetPos, 36.0);
        if (state.waypoints.isEmpty() || Math.abs(tick - state.lastPathTick) >= 40L) {
            state.lastPathTick = tick;
            state.waypoints.clear();
            try {
                Path path = leader.getNavigation().createPath(segTarget, 1);
                if (path != null && path.getNodeCount() > 0) {
                    int cnt = path.getNodeCount();
                    for (int ni = 0; ni < cnt; ni++) {
                        state.waypoints.add(path.getNode(ni).asBlockPos());
                    }
                    leader.getNavigation().moveTo(path, speed);
                } else {
                    populateFallbackSubWaypoints(level, leader.blockPosition(), segTarget, state.waypoints);
                    leader.getNavigation().moveTo(segTarget.getX() + 0.5, segTarget.getY(), segTarget.getZ() + 0.5, speed);
                }
            } catch (Throwable ignored) {
                populateFallbackSubWaypoints(level, leader.blockPosition(), segTarget, state.waypoints);
            }
        } else {
            if (!leader.getNavigation().isInProgress()) {
                leader.getNavigation().moveTo(segTarget.getX() + 0.5, segTarget.getY(), segTarget.getZ() + 0.5, speed);
            }
        }
        steerAroundBarbedWire(level, leader, segTarget.getX() + 0.5, segTarget.getY(), segTarget.getZ() + 0.5, speed);

        UUID leaderId = leader.getUUID();
        int steered = 0;
        for (int i = 0; i < marching.size(); i++) {
            Mob follower = marching.get(i);
            if (leaderId.equals(follower.getUUID())) continue;

            if (follower.isInWater() || checkStuckCooldown(follower, tick)) {
                BlockPos fSeg = computeIntermediateTarget(level, follower.blockPosition(), targetPos, 36.0);
                follower.getNavigation().moveTo(fSeg.getX() + 0.5, fSeg.getY(), fSeg.getZ() + 0.5, speed);
                continue;
            }

            BlockPos wp = pickForwardWaypoint(follower, state.waypoints);
            if (wp == null) continue;

            if (!hasClearGroundStep(level, follower, wp)) {
                follower.getNavigation().moveTo(wp.getX() + 0.5, wp.getY(), wp.getZ() + 0.5, speed);
                steered++;
                continue;
            }

            try {
                follower.getNavigation().stop();
            } catch (Throwable ignored) {
            }
            totalLaneAStarSaved++;

            int idHash = Math.abs(follower.getId());
            double angle = (idHash % 5) * 1.25;
            double radius = 0.7 + ((idHash % 3) * 0.35);
            double tx = wp.getX() + 0.5 + Math.cos(angle) * radius;
            double ty = wp.getY();
            double tz = wp.getZ() + 0.5 + Math.sin(angle) * radius;

            if (!steerAroundBarbedWire(level, follower, tx, ty, tz, speed)) {
                follower.getMoveControl().setWantedPosition(tx, ty, tz, speed);
            }
            if (follower.horizontalCollision && follower.onGround()) {
                follower.getJumpControl().jump();
            }
            steered++;
        }
        lastLaneFollowersSteered = steered;
        return steered;
    }
}
