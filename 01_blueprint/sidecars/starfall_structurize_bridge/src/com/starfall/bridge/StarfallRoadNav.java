package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.DustParticleOptions;
import net.minecraft.core.particles.ParticleOptions;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.level.pathfinder.Node;
import net.minecraft.world.level.pathfinder.Path;
import net.minecraft.world.phys.AABB;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.joml.Vector3f;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Road-bound garrison navigation ("NPC守軍沿道路行走").
 *
 * Other drivers (CombatBridge tactical AI, HordeSwarm lane steering, KubeJS lane/patrol ticks,
 * vanilla goals) decide WHERE a garrison NPC wants to go; this guard decides HOW: every new
 * navigation path is validated node-by-node against the planned road deck
 * ({@link StarfallWarfrontStore#queryRoadDeckSample}). Paths that leave the road are replaced by a
 * Dijkstra route over the topology road graph and followed waypoint by waypoint. NPCs that end up
 * off the road walk back (or snap back) to the nearest road sample. Compounds (HQ, outposts,
 * citadel) have no road data and are exempt zones.
 *
 * Debug: {@code /bastion debug npcpath [radius|once|off|guard on|guard off]} renders roads, nav paths,
 * planned routes and per-NPC state/reason for the requesting player.
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge")
public final class StarfallRoadNav {
    private StarfallRoadNav() {
    }

    public static final String GUARD_OFF_KEY = "sb_road_guard_off";
    private static final String[] ROAD_BOUND_TAGS = {
            "sb_cap_defender", "sb_base_guard", "sb_lane_friendly", "sb_lane_enemy", "sb_manifest_patrol", "sb_road_bound"
    };
    private static final String[] ROAD_FREE_TAGS = {"sb_hired_guard", "sb_road_free"};
    private static final double SCAN_RADIUS = 160.0;
    private static final int ROUTE_STEP = 3;          // samples between route waypoints
    private static final int LOOKAHEAD_WP = 2;        // waypoints ahead per moveTo (~6 blocks)
    private static final double SNAP_DIST = 6.0;      // off-road distance that forces a snap-back teleport
    private static final int SNAP_TICKS = 60;         // off-road duration that forces a snap-back teleport

    /** Per-NPC road state (also the source of the debug "reason"). */
    public static final class RoadState {
        Path ourPath;
        Path lastSeenExternal;
        BlockPos goal;
        List<int[]> route = Collections.emptyList();
        int routeIdx;
        int offRoadTicks;
        int lastPlanTick;
        String reason = "init";
        int reasonTick;
        String status = "?";
        String roadSeg = "";
        double offRoadDist;
        int snapCount;
        int rerouteCount;
        int graphVersion = -1;
        double lastCheckX;
        double lastCheckZ;
        int stallTicks;
    }

    private static final Map<UUID, RoadState> STATES = new ConcurrentHashMap<>();
    private static final Map<UUID, int[]> DEBUG_VIEWERS = new ConcurrentHashMap<>(); // uuid -> {radius, untilTick}

    // ------------------------------------------------------------------
    // Road graph snapshot (rebuilt when StarfallWarfrontStore re-indexes)
    // ------------------------------------------------------------------
    private static final class Graph {
        int version = -2;
        List<StarfallWarfrontStore.RoadPolyline> lines = Collections.emptyList();
        Map<Long, List<int[]>> cells = new HashMap<>(); // cell -> {lineIdx, sampleIdx}
        Map<String, List<int[]>> nodeEnds = new HashMap<>(); // nodeId -> {lineIdx, end(0|1)}
    }

    private static volatile Graph GRAPH = new Graph();

    private static long cellKey(int cx, int cz) {
        return (((long) cx) << 32) | (cz & 0xFFFFFFFFL);
    }

    private static Graph graph() {
        int ver = StarfallWarfrontStore.getRoadGraphVersion();
        Graph g = GRAPH;
        if (g.version == ver) return g;
        Graph ng = new Graph();
        ng.version = ver;
        ng.lines = StarfallWarfrontStore.getRoadPolylines();
        for (int li = 0; li < ng.lines.size(); li++) {
            StarfallWarfrontStore.RoadPolyline pl = ng.lines.get(li);
            for (int si = 0; si < pl.size(); si++) {
                ng.cells.computeIfAbsent(cellKey(pl.xs()[si] >> 4, pl.zs()[si] >> 4), k -> new ArrayList<>()).add(new int[]{li, si});
            }
            ng.nodeEnds.computeIfAbsent(pl.a(), k -> new ArrayList<>()).add(new int[]{li, 0});
            ng.nodeEnds.computeIfAbsent(pl.b(), k -> new ArrayList<>()).add(new int[]{li, 1});
        }
        GRAPH = ng;
        return ng;
    }

    /** Nearest road sample {lineIdx, sampleIdx} within maxDist (cell ring search), or null. */
    private static int[] nearestSample(Graph g, double x, double z, double maxDist) {
        int cx = ((int) Math.floor(x)) >> 4;
        int cz = ((int) Math.floor(z)) >> 4;
        int maxRing = (int) Math.ceil(maxDist / 16.0) + 1;
        int[] best = null;
        double bestD2 = maxDist * maxDist;
        for (int ring = 0; ring <= maxRing; ring++) {
            for (int dx = -ring; dx <= ring; dx++) {
                for (int dz = -ring; dz <= ring; dz++) {
                    if (Math.max(Math.abs(dx), Math.abs(dz)) != ring) continue;
                    List<int[]> lst = g.cells.get(cellKey(cx + dx, cz + dz));
                    if (lst == null) continue;
                    for (int[] ref : lst) {
                        StarfallWarfrontStore.RoadPolyline pl = g.lines.get(ref[0]);
                        double ddx = pl.xs()[ref[1]] + 0.5 - x;
                        double ddz = pl.zs()[ref[1]] + 0.5 - z;
                        double d2 = ddx * ddx + ddz * ddz;
                        if (d2 < bestD2) {
                            bestD2 = d2;
                            best = ref;
                        }
                    }
                }
            }
            // Anything in ring r+1 is at least r*16 blocks away.
            if (best != null && Math.sqrt(bestD2) < ring * 16.0) break;
        }
        return best;
    }

    private static boolean isExempt(double x, double z) {
        for (StarfallWarfrontStore.RoadExemptZone zn : StarfallWarfrontStore.getRoadExemptZones()) {
            if (zn.contains(x, z)) return true;
        }
        return false;
    }

    private static String exemptId(double x, double z) {
        for (StarfallWarfrontStore.RoadExemptZone zn : StarfallWarfrontStore.getRoadExemptZones()) {
            if (zn.contains(x, z)) return zn.id();
        }
        return "";
    }

    private static boolean isWalkableRoadOrExempt(double x, double z) {
        if (isExempt(x, z)) return true;
        return StarfallWarfrontStore.queryRoadDeckSample((int) Math.floor(x), (int) Math.floor(z)).valid();
    }

    /** Dijkstra over the road graph; returns ordered waypoints {x,y,z} or empty list. */
    private static List<int[]> planRoute(Graph g, double fx, double fz, double gx, double gz) {
        int[] s = nearestSample(g, fx, fz, 64.0);
        int[] t = nearestSample(g, gx, gz, 160.0);
        if (s == null || t == null) return Collections.emptyList();
        List<int[]> out = new ArrayList<>();
        if (s[0] == t[0]) {
            appendSpan(g.lines.get(s[0]), s[1], t[1], out);
            return out;
        }
        // Graph nodes: endpoint ids. Virtual start "#S" and goal "#T".
        Map<String, Double> dist = new HashMap<>();
        Map<String, String> prevNode = new HashMap<>();
        Map<String, int[]> prevVia = new HashMap<>(); // node -> {lineIdx, fromEnd(0|1|-1 start)}
        PriorityQueue<Object[]> pq = new PriorityQueue<>((a, b) -> Double.compare((Double) a[1], (Double) b[1]));
        StarfallWarfrontStore.RoadPolyline sl = g.lines.get(s[0]);
        StarfallWarfrontStore.RoadPolyline tl = g.lines.get(t[0]);
        relax(dist, prevNode, prevVia, pq, sl.a(), s[1], "#S", new int[]{s[0], -1});
        relax(dist, prevNode, prevVia, pq, sl.b(), sl.size() - 1 - s[1], "#S", new int[]{s[0], -2});
        dist.put("#S", 0.0);
        String goalKey = "#T";
        while (!pq.isEmpty()) {
            Object[] cur = pq.poll();
            String u = (String) cur[0];
            double du = (Double) cur[1];
            if (du > dist.getOrDefault(u, Double.MAX_VALUE)) continue;
            if (u.equals(goalKey)) break;
            // Reaching goal from an endpoint of the goal line
            if (u.equals(tl.a())) relax(dist, prevNode, prevVia, pq, goalKey, du + t[1], u, new int[]{t[0], 0});
            if (u.equals(tl.b())) relax(dist, prevNode, prevVia, pq, goalKey, du + (tl.size() - 1 - t[1]), u, new int[]{t[0], 1});
            List<int[]> ends = g.nodeEnds.get(u);
            if (ends == null) continue;
            for (int[] e : ends) {
                StarfallWarfrontStore.RoadPolyline pl = g.lines.get(e[0]);
                if (pl.severed() || e[0] == t[0]) continue;
                String v = (e[1] == 0) ? pl.b() : pl.a();
                relax(dist, prevNode, prevVia, pq, v, du + pl.size(), u, new int[]{e[0], e[1]});
            }
        }
        if (!prevNode.containsKey(goalKey)) return Collections.emptyList();
        // Reconstruct node chain
        List<String> chain = new ArrayList<>();
        String cur = goalKey;
        int guard = 0;
        while (cur != null && guard++ < 256) {
            chain.add(0, cur);
            cur = prevNode.get(cur);
        }
        for (int ci = 1; ci < chain.size(); ci++) {
            String node = chain.get(ci);
            int[] via = prevVia.get(node);
            if (via == null) continue;
            StarfallWarfrontStore.RoadPolyline pl = g.lines.get(via[0]);
            if (via[1] == -1) appendSpan(pl, s[1], 0, out);                 // start -> a
            else if (via[1] == -2) appendSpan(pl, s[1], pl.size() - 1, out); // start -> b
            else if (node.equals(goalKey)) appendSpan(pl, via[1] == 0 ? 0 : pl.size() - 1, t[1], out);
            else appendSpan(pl, via[1] == 0 ? 0 : pl.size() - 1, via[1] == 0 ? pl.size() - 1 : 0, out);
        }
        return out;
    }

    private static void relax(Map<String, Double> dist, Map<String, String> prevNode, Map<String, int[]> prevVia,
                              PriorityQueue<Object[]> pq, String v, double d, String from, int[] via) {
        if (v == null || v.isEmpty()) return;
        if (d < dist.getOrDefault(v, Double.MAX_VALUE)) {
            dist.put(v, d);
            prevNode.put(v, from);
            prevVia.put(v, via);
            pq.add(new Object[]{v, d});
        }
    }

    private static void appendSpan(StarfallWarfrontStore.RoadPolyline pl, int from, int to, List<int[]> out) {
        int step = (to >= from) ? 1 : -1;
        int i = from;
        int n = 0;
        while (true) {
            if (n % ROUTE_STEP == 0 || i == to) out.add(new int[]{pl.xs()[i], pl.ys()[i], pl.zs()[i]});
            if (i == to) break;
            i += step;
            n++;
            if (n > 100000) break;
        }
    }

    // ------------------------------------------------------------------
    // Guard tick
    // ------------------------------------------------------------------
    public static boolean isRoadBound(Entity e) {
        if (!(e instanceof Mob m) || !m.isAlive() || m.isPassenger()) return false;
        Set<String> tags = m.getTags();
        if (tags.contains("sb_convoy_unit")) return false;
        for (String t : ROAD_FREE_TAGS) if (tags.contains(t)) return false;
        for (String t : ROAD_BOUND_TAGS) if (tags.contains(t)) return true;
        return false;
    }

    public static boolean isGuardEnabled(MinecraftServer srv) {
        CompoundTag p = StarfallWallPresets.getKubeJsPersistentData(srv);
        return p == null || !p.getBoolean(GUARD_OFF_KEY);
    }

    private static void setReason(RoadState st, String reason, int tick) {
        st.reason = reason;
        st.reasonTick = tick;
    }

    @SubscribeEvent(priority = EventPriority.LOWEST)
    public static void onServerTickPost(ServerTickEvent.Post event) {
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        ServerLevel level = srv.overworld();
        if (level == null) return;
        int tick = srv.getTickCount();
        try {
            if (isGuardEnabled(srv)) tickGuard(srv, level, tick);
        } catch (Throwable ignored) {
        }
        try {
            if ((tick % 10) == 0 && !DEBUG_VIEWERS.isEmpty()) tickDebugDraw(srv, level, tick);
        } catch (Throwable ignored) {
        }
        try {
            if ((tick % 10) == 0) tickNightAttackGuidance(srv, level, tick);
        } catch (Throwable ignored) {
        }
        if ((tick % 400) == 0) {
            STATES.entrySet().removeIf(en -> level.getEntity(en.getKey()) == null);
        }
    }

    private static List<Mob> collectRoadBound(ServerLevel level, double radius) {
        List<Mob> out = new ArrayList<>();
        Set<UUID> seen = new java.util.HashSet<>();
        for (ServerPlayer pl : level.players()) {
            if (pl == null || pl.isSpectator()) continue;
            AABB box = pl.getBoundingBox().inflate(radius, 48.0, radius);
            for (Mob m : level.getEntitiesOfClass(Mob.class, box, StarfallRoadNav::isRoadBound)) {
                if (seen.add(m.getUUID())) out.add(m);
            }
        }
        return out;
    }

    private static void tickGuard(MinecraftServer srv, ServerLevel level, int tick) {
        Graph g = graph();
        if (g.lines.isEmpty()) return;
        List<Mob> mobs = collectRoadBound(level, SCAN_RADIUS);
        for (Mob m : mobs) {
            RoadState st = STATES.computeIfAbsent(m.getUUID(), k -> new RoadState());
            if (st.graphVersion != g.version) {
                st.graphVersion = g.version;
                st.route = Collections.emptyList();
                st.ourPath = null;
            }
            // 1. Every tick: intercept freshly issued external paths that leave the road.
            Path p = m.getNavigation().getPath();
            if (p != null && p != st.ourPath && p != st.lastSeenExternal && !p.isDone()) {
                st.lastSeenExternal = p;
                handleExternalPath(m, st, p, g, tick);
            }
            // 2. Staggered full check (every 5 ticks per NPC).
            if (((tick + m.getId()) % 5) != 0) continue;
            double x = m.getX();
            double z = m.getZ();
            String ex = exemptId(x, z);
            StarfallWarfrontStore.RoadDeckHit hit = StarfallWarfrontStore.queryRoadDeckSample((int) Math.floor(x), (int) Math.floor(z));
            st.roadSeg = hit.valid() ? hit.segKey() : "";
            if (!ex.isEmpty()) {
                st.status = "EXEMPT:" + ex;
                st.offRoadTicks = 0;
            } else if (hit.valid()) {
                st.status = "ON_ROAD";
                st.offRoadTicks = 0;
                st.offRoadDist = 0.0;
            } else {
                st.status = "OFF_ROAD";
                st.offRoadTicks += 5;
                int[] ns = nearestSample(g, x, z, 96.0);
                if (ns == null) {
                    setReason(st, "off_road_no_road_nearby", tick);
                } else {
                    StarfallWarfrontStore.RoadPolyline pl = g.lines.get(ns[0]);
                    double sx = pl.xs()[ns[1]] + 0.5;
                    double sy = pl.ys()[ns[1]];
                    double sz = pl.zs()[ns[1]] + 0.5;
                    st.offRoadDist = Math.hypot(sx - x, sz - z);
                    if (st.offRoadDist > SNAP_DIST || st.offRoadTicks >= SNAP_TICKS) {
                        m.getNavigation().stop();
                        m.teleportTo(sx, sy + 0.1, sz);
                        m.resetFallDistance();
                        st.offRoadTicks = 0;
                        st.snapCount++;
                        st.ourPath = null;
                        setReason(st, String.format("snapback_tp(%.1fm)", st.offRoadDist), tick);
                    } else {
                        m.getNavigation().moveTo(sx, sy, sz, 1.0);
                        st.ourPath = m.getNavigation().getPath();
                        setReason(st, String.format("return_to_road(%.1fm)", st.offRoadDist), tick);
                    }
                    continue;
                }
            }
            // 3. Follow the planned road route.
            if (!st.route.isEmpty()) {
                advanceRoute(m, st, tick);
            }
        }
    }

    private static void handleExternalPath(Mob m, RoadState st, Path p, Graph g, int tick) {
        BlockPos target = p.getTarget();
        int bad = 0;
        for (int i = p.getNextNodeIndex(); i < p.getNodeCount(); i++) {
            Node nd = p.getNode(i);
            if (!isWalkableRoadOrExempt(nd.x + 0.5, nd.z + 0.5)) bad++;
        }
        boolean targetOk = isWalkableRoadOrExempt(target.getX() + 0.5, target.getZ() + 0.5);
        // Vanilla path recompute toward our own current route waypoint: adopt it, keep the route.
        if (!st.route.isEmpty()) {
            int[] w = st.route.get(Math.min(st.route.size() - 1, st.routeIdx + LOOKAHEAD_WP));
            if (Math.abs(w[0] - target.getX()) <= 2 && Math.abs(w[2] - target.getZ()) <= 2) {
                st.ourPath = p;
                return;
            }
        }
        if (bad == 0 && targetOk) {
            st.route = Collections.emptyList();
            st.goal = target;
            st.ourPath = p;
            setReason(st, "ext_path_ok", tick);
            return;
        }
        // Same goal as the current route: keep following, do not replan.
        if (!st.route.isEmpty() && st.goal != null && st.goal.distSqr(target) <= 16.0 && (tick - st.lastPlanTick) < 200) {
            issueRouteMove(m, st);
            setReason(st, "reroute_keep(bad=" + bad + ")", tick);
            return;
        }
        st.goal = target;
        st.lastPlanTick = tick;
        st.rerouteCount++;
        List<int[]> route = planRoute(g, m.getX(), m.getZ(), target.getX() + 0.5, target.getZ() + 0.5);
        if (route.isEmpty()) {
            m.getNavigation().stop();
            st.route = Collections.emptyList();
            st.ourPath = null;
            setReason(st, "hold_no_road_route(bad=" + bad + ")", tick);
            return;
        }
        st.route = route;
        st.routeIdx = closestRouteIdx(route, m.getX(), m.getZ());
        issueRouteMove(m, st);
        setReason(st, "road_route(bad=" + bad + ",wp=" + route.size() + ")", tick);
    }

    private static int closestRouteIdx(List<int[]> route, double x, double z) {
        int best = 0;
        double bd = Double.MAX_VALUE;
        int lim = Math.min(route.size(), 12);
        for (int i = 0; i < lim; i++) {
            double d = Math.hypot(route.get(i)[0] + 0.5 - x, route.get(i)[2] + 0.5 - z);
            if (d < bd) {
                bd = d;
                best = i;
            }
        }
        return best;
    }

    private static void issueRouteMove(Mob m, RoadState st) {
        if (st.route.isEmpty()) return;
        int i = Math.min(st.route.size() - 1, st.routeIdx + LOOKAHEAD_WP);
        int[] w = st.route.get(i);
        m.getNavigation().moveTo(w[0] + 0.5, w[1], w[2] + 0.5, 1.0);
        st.ourPath = m.getNavigation().getPath();
    }

    private static void advanceRoute(Mob m, RoadState st, int tick) {
        double x = m.getX();
        double z = m.getZ();
        double y = m.getY();
        while (st.routeIdx < st.route.size() - 1) {
            int[] w = st.route.get(st.routeIdx);
            double dh = Math.hypot(w[0] + 0.5 - x, w[2] + 0.5 - z);
            double dy = Math.abs(w[1] - y);
            if (dh <= 3.0 && dy <= 3.5) st.routeIdx++;
            else break;
        }
        int[] last = st.route.get(st.route.size() - 1);
        if (st.routeIdx >= st.route.size() - 1 && Math.hypot(last[0] + 0.5 - x, last[2] + 0.5 - z) <= 2.5) {
            st.route = Collections.emptyList();
            m.getNavigation().stop();
            st.ourPath = null;
            st.stallTicks = 0;
            setReason(st, "route_done_hold", tick);
            return;
        }
        double moved = Math.hypot(x - st.lastCheckX, z - st.lastCheckZ);
        if (moved < 0.35) {
            st.stallTicks += 5;
        } else {
            st.stallTicks = 0;
            st.lastCheckX = x;
            st.lastCheckZ = z;
        }
        if (m.getNavigation().isDone() || m.getNavigation().getPath() != st.ourPath || st.stallTicks >= 20) {
            if (st.stallTicks >= 20 && st.routeIdx < st.route.size() - 1) {
                int[] cur = st.route.get(st.routeIdx);
                if (Math.hypot(cur[0] + 0.5 - x, cur[2] + 0.5 - z) <= 4.5) {
                    st.routeIdx++;
                }
            }
            issueRouteMove(m, st);
            int targetIdx = Math.min(st.route.size() - 1, st.routeIdx + LOOKAHEAD_WP);
            int[] tw = st.route.get(targetIdx);
            if (st.stallTicks >= 20) {
                m.getMoveControl().setWantedPosition(tw[0] + 0.5, tw[1], tw[2] + 0.5, 1.05);
                if (st.stallTicks >= 35) {
                    double dx = tw[0] + 0.5 - x;
                    double dz = tw[2] + 0.5 - z;
                    double len = Math.hypot(dx, dz);
                    if (len > 0.1) {
                        double spd = 0.18;
                        m.setDeltaMovement(dx / len * spd, m.onGround() && tw[1] > y + 0.35 ? 0.42 : m.getDeltaMovement().y, dz / len * spd);
                    }
                    st.stallTicks = 15;
                }
                setReason(st, "road_unstuck(" + st.routeIdx + "/" + st.route.size() + ")", tick);
            } else {
                setReason(st, "road_follow(" + st.routeIdx + "/" + st.route.size() + ")", tick);
            }
        }
    }

    // ------------------------------------------------------------------
    // Debug command API (called from KubeJS /bastion debug npcpath)
    // ------------------------------------------------------------------
    /** mode: "on" (watch 5 min), "once", "off", "guard_on", "guard_off". Returns status text. */
    public static String debugCommand(ServerPlayer pl, String mode, int radius) {
        if (pl == null) return "no player";
        MinecraftServer srv = pl.getServer();
        int r = Math.max(8, Math.min(160, radius <= 0 ? 64 : radius));
        String md = mode == null ? "on" : mode.toLowerCase();
        int tick = srv == null ? 0 : srv.getTickCount();
        switch (md) {
            case "off" -> {
                DEBUG_VIEWERS.remove(pl.getUUID());
                pl.sendSystemMessage(Component.literal("§7[NPC路徑除錯] 已關閉顯示。"));
                return "off";
            }
            case "guard_on", "guard_off" -> {
                CompoundTag p = srv == null ? null : StarfallWallPresets.getKubeJsPersistentData(srv);
                if (p != null) p.putBoolean(GUARD_OFF_KEY, md.equals("guard_off"));
                pl.sendSystemMessage(Component.literal(md.equals("guard_off")
                        ? "§c[NPC路徑除錯] 道路約束已停用（守軍將使用原始 AI 路徑，用於對照）。"
                        : "§a[NPC路徑除錯] 道路約束已啟用（守軍只能沿道路行走）。"));
                return md;
            }
            case "once" -> {
                drawFor(pl, pl.serverLevel(), r);
                sendReport(pl, pl.serverLevel(), r, tick);
                return "once";
            }
            default -> {
                DEBUG_VIEWERS.put(pl.getUUID(), new int[]{r, tick + 20 * 300});
                sendReport(pl, pl.serverLevel(), r, tick);
                pl.sendSystemMessage(Component.literal("§b[NPC路徑除錯] §f持續顯示 5 分鐘（半徑 " + r + "m）。"
                        + "§a綠=道路中線 §d紫=豁免區邊界 §b青=目前導航路徑 §e黃=規劃道路路線 §c紅=偏離道路→最近路點 §f。"
                        + "§7/bastion debug npcpath off 關閉｜once 單次報告｜guard off/on 停用/啟用道路約束"));
                return "on";
            }
        }
    }

    /** Public road-graph waypoint planner for night waves & unified enemy AI. */
    public static List<BlockPos> planRoadWaypoints(double x0, double z0, double x1, double z1) {
        Graph g = graph();
        if (g.lines.isEmpty()) return Collections.emptyList();
        List<int[]> raw = planRoute(g, x0, z0, x1, z1);
        if (raw.isEmpty()) return Collections.emptyList();
        List<BlockPos> out = new ArrayList<>(raw.size());
        for (int[] w : raw) {
            out.add(new BlockPos(w[0], w[1], w[2]));
        }
        return out;
    }

    private static final ParticleOptions DUST_GUIDE_BEAM = new DustParticleOptions(new Vector3f(1.0f, 0.35f, 0.1f), 1.6f);
    private static final ParticleOptions DUST_GUIDE_PATH = new DustParticleOptions(new Vector3f(1.0f, 0.85f, 0.25f), 1.2f);

    private static void tickNightAttackGuidance(MinecraftServer srv, ServerLevel level, int tick) {
        CompoundTag sp = StarfallWallPresets.getKubeJsPersistentData(srv);
        if (sp == null || !sp.contains("sb_core_x") || !sp.contains("sb_core_z")) return;
        if (!sp.getBoolean("sb_started") || sp.getBoolean("sb_paused")) return;
        int cx = sp.getInt("sb_core_x");
        int cy = sp.getInt("sb_core_y");
        int cz = sp.getInt("sb_core_z");
        boolean nightActive = level.isNight() || sp.getBoolean("sb_bloodmoon_force");
        if (!nightActive) return;

        // Collect players inside base or on base-adjacent roads (<= 220m)
        List<ServerPlayer> nearPlayers = new ArrayList<>();
        for (ServerPlayer pl : level.players()) {
            if (pl == null || pl.isSpectator() || pl.level() != level) continue;
            if (Math.hypot(pl.getX() - cx, pl.getZ() - cz) <= 220.0) {
                nearPlayers.add(pl);
            }
        }
        if (nearPlayers.isEmpty()) return;

        int[][] gates = new int[][]{
                {cx, cy, cz - 104}, // north
                {cx, cy, cz + 112}, // south
                {cx - 132, cy, cz - 2}, // west
                {cx + 132, cy, cz - 2}  // east
        };
        int[] gateCounts = new int[4];
        AABB scanBox = new AABB(cx - 210, cy - 32, cz - 210, cx + 210, cy + 64, cz + 210);
        List<Mob> raiders = level.getEntitiesOfClass(Mob.class, scanBox,
                m -> m != null && m.isAlive() && (m.getTags().contains("sb_land_raider")
                        || m.getTags().contains("sb_tri_mob") || m.getTags().contains("sb_bm_sapper")));
        for (Mob r : raiders) {
            int bestG = 0;
            double bestD = Double.MAX_VALUE;
            for (int gi = 0; gi < 4; gi++) {
                double d = Math.hypot(r.getX() - gates[gi][0], r.getZ() - gates[gi][2]);
                if (d < bestD) { bestD = d; bestG = gi; }
            }
            gateCounts[bestG]++;
        }

        List<int[]> activeGates = new ArrayList<>();
        for (int gi = 0; gi < 4; gi++) {
            if (gateCounts[gi] > 0) activeGates.add(gates[gi]);
        }
        if (activeGates.isEmpty()) {
            String dirStr = sp.getString("sb_attack_dir").toLowerCase();
            if (dirStr.contains("north")) activeGates.add(gates[0]);
            if (dirStr.contains("south")) activeGates.add(gates[1]);
            if (dirStr.contains("west")) activeGates.add(gates[2]);
            if (dirStr.contains("east")) activeGates.add(gates[3]);
        }
        if (activeGates.isEmpty()) return;

        Graph g = graph();
        double animPhase = ((tick / 10) % 6) / 6.0;
        for (ServerPlayer pl : nearPlayers) {
            // Pick closest active attack gate to guide this player
            int[] targetGate = activeGates.get(0);
            double bestPlD = Double.MAX_VALUE;
            for (int[] ag : activeGates) {
                double d = Math.hypot(pl.getX() - ag[0], pl.getZ() - ag[2]);
                if (d < bestPlD) { bestPlD = d; targetGate = ag; }
            }
            // Skyward light pillar at the attacked gate(s)
            for (int[] ag : activeGates) {
                for (int h = 2; h <= 22; h += 4) {
                    dot(level, pl, ParticleTypes.END_ROD, ag[0] + 0.5, ag[1] + h, ag[2] + 0.5);
                    dot(level, pl, DUST_GUIDE_BEAM, ag[0] + 0.5, ag[1] + h + 1.5, ag[2] + 0.5);
                }
            }
            // Directional light trail along road or direct vector toward targetGate
            List<int[]> route = g.lines.isEmpty() ? Collections.emptyList()
                    : planRoute(g, pl.getX(), pl.getZ(), targetGate[0] + 0.5, targetGate[2] + 0.5);
            if (!route.isEmpty()) {
                int maxPts = Math.min(route.size(), 18);
                for (int ri = 0; ri < maxPts; ri++) {
                    int[] wp = route.get(ri);
                    double distP = Math.hypot(wp[0] + 0.5 - pl.getX(), wp[2] + 0.5 - pl.getZ());
                    if (distP > 96.0) continue;
                    boolean pulse = ((ri % 6) == (int) Math.floor(animPhase * 6.0));
                    dot(level, pl, pulse ? ParticleTypes.END_ROD : DUST_GUIDE_PATH,
                            wp[0] + 0.5, wp[1] + (pulse ? 1.4 : 0.7), wp[2] + 0.5);
                }
            } else {
                double dx = targetGate[0] + 0.5 - pl.getX();
                double dz = targetGate[2] + 0.5 - pl.getZ();
                double dist = Math.hypot(dx, dz);
                if (dist > 4.0) {
                    double ux = dx / dist;
                    double uz = dz / dist;
                    for (int step = 4; step <= Math.min(44, (int) dist); step += 4) {
                        boolean pulse = (((step / 4) % 6) == (int) Math.floor(animPhase * 6.0));
                        dot(level, pl, pulse ? ParticleTypes.END_ROD : DUST_GUIDE_PATH,
                                pl.getX() + ux * step, pl.getY() + (pulse ? 1.5 : 0.9), pl.getZ() + uz * step);
                    }
                }
            }
        }
    }

    private static void tickDebugDraw(MinecraftServer srv, ServerLevel level, int tick) {
        java.util.Iterator<Map.Entry<UUID, int[]>> it = DEBUG_VIEWERS.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<UUID, int[]> en = it.next();
            ServerPlayer pl = srv.getPlayerList().getPlayer(en.getKey());
            if (pl == null || tick > en.getValue()[1]) {
                it.remove();
                continue;
            }
            if (pl.level() != level) continue;
            drawFor(pl, level, en.getValue()[0]);
            if ((tick % 40) == 0) sendActionSummary(pl, level, en.getValue()[0]);
        }
    }

    private static final ParticleOptions DUST_ROAD = new DustParticleOptions(new Vector3f(0.2f, 1.0f, 0.2f), 0.9f);
    private static final ParticleOptions DUST_ZONE = new DustParticleOptions(new Vector3f(0.9f, 0.2f, 1.0f), 1.2f);
    private static final ParticleOptions DUST_NAV = new DustParticleOptions(new Vector3f(0.1f, 0.9f, 1.0f), 1.0f);
    private static final ParticleOptions DUST_ROUTE = new DustParticleOptions(new Vector3f(1.0f, 0.9f, 0.1f), 1.3f);
    private static final ParticleOptions DUST_OFF = new DustParticleOptions(new Vector3f(1.0f, 0.1f, 0.1f), 1.5f);

    private static void dot(ServerLevel lv, ServerPlayer pl, ParticleOptions opt, double x, double y, double z) {
        lv.sendParticles(pl, opt, true, x, y, z, 1, 0.0, 0.0, 0.0, 0.0);
    }

    private static void line(ServerLevel lv, ServerPlayer pl, ParticleOptions opt, double x0, double y0, double z0, double x1, double y1, double z1, double step) {
        double d = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0));
        int n = Math.max(1, Math.min(48, (int) Math.ceil(d / step)));
        for (int i = 0; i <= n; i++) {
            double t = (double) i / n;
            dot(lv, pl, opt, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t);
        }
    }

    private static void drawFor(ServerPlayer pl, ServerLevel level, int radius) {
        Graph g = graph();
        double px = pl.getX();
        double pz = pl.getZ();
        double r2 = (double) radius * radius;
        int budget = 900;
        // Road centre lines
        for (StarfallWarfrontStore.RoadPolyline line : g.lines) {
            for (int i = 0; i < line.size() && budget > 0; i += 2) {
                double dx = line.xs()[i] + 0.5 - px;
                double dz = line.zs()[i] + 0.5 - pz;
                if (dx * dx + dz * dz > r2) continue;
                dot(level, pl, DUST_ROAD, line.xs()[i] + 0.5, line.ys()[i] + 0.3, line.zs()[i] + 0.5);
                budget--;
            }
        }
        // Exempt zone borders near the player
        for (StarfallWarfrontStore.RoadExemptZone zn : StarfallWarfrontStore.getRoadExemptZones()) {
            for (int x = zn.x0(); x <= zn.x1() && budget > 0; x += 3) {
                for (int z : new int[]{zn.z0(), zn.z1()}) {
                    if ((x - px) * (x - px) + (z - pz) * (z - pz) > r2) continue;
                    dot(level, pl, DUST_ZONE, x + 0.5, pl.getY() + 0.5, z + 0.5);
                    budget--;
                }
            }
            for (int z = zn.z0(); z <= zn.z1() && budget > 0; z += 3) {
                for (int x : new int[]{zn.x0(), zn.x1()}) {
                    if ((x - px) * (x - px) + (z - pz) * (z - pz) > r2) continue;
                    dot(level, pl, DUST_ZONE, x + 0.5, pl.getY() + 0.5, z + 0.5);
                    budget--;
                }
            }
        }
        // NPCs
        AABB box = pl.getBoundingBox().inflate(radius, 48.0, radius);
        for (Mob m : level.getEntitiesOfClass(Mob.class, box, StarfallRoadNav::isRoadBound)) {
            if (budget <= 0) break;
            RoadState st = STATES.get(m.getUUID());
            Path p = m.getNavigation().getPath();
            if (p != null) {
                for (int i = p.getNextNodeIndex(); i < p.getNodeCount() && budget > 0; i++) {
                    Node nd = p.getNode(i);
                    dot(level, pl, DUST_NAV, nd.x + 0.5, nd.y + 0.6, nd.z + 0.5);
                    budget--;
                }
                BlockPos tgt = p.getTarget();
                level.sendParticles(pl, ParticleTypes.END_ROD, true, tgt.getX() + 0.5, tgt.getY() + 1.2, tgt.getZ() + 0.5, 1, 0, 0, 0, 0);
            }
            if (st != null && !st.route.isEmpty()) {
                for (int i = st.routeIdx; i < st.route.size() && budget > 0; i++) {
                    int[] w = st.route.get(i);
                    dot(level, pl, DUST_ROUTE, w[0] + 0.5, w[1] + 1.0, w[2] + 0.5);
                    budget--;
                }
            }
            String status = st == null ? "?" : st.status;
            ParticleOptions head = status.startsWith("ON_ROAD") ? DUST_ROAD : (status.startsWith("EXEMPT") ? DUST_ZONE : DUST_OFF);
            dot(level, pl, head, m.getX(), m.getY() + m.getBbHeight() + 0.6, m.getZ());
            if ("OFF_ROAD".equals(status)) {
                int[] ns = nearestSample(g, m.getX(), m.getZ(), 96.0);
                if (ns != null) {
                    StarfallWarfrontStore.RoadPolyline line = g.lines.get(ns[0]);
                    line(level, pl, DUST_OFF, m.getX(), m.getY() + 1.0, m.getZ(), line.xs()[ns[1]] + 0.5, line.ys()[ns[1]] + 1.0, line.zs()[ns[1]] + 0.5, 0.6);
                }
            }
        }
    }

    private static String typeShort(Entity e) {
        ResourceLocation k = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
        return k == null ? "?" : k.getPath();
    }

    private static String groupOf(Entity e) {
        Set<String> t = e.getTags();
        if (t.contains("sb_cap_defender")) return "敵哨駐防";
        if (t.contains("sb_lane_enemy")) return "敵戰線";
        if (t.contains("sb_lane_friendly")) return "友戰線";
        if (t.contains("sb_manifest_patrol")) return "建築巡邏";
        if (t.contains("sb_base_guard")) return "友守軍";
        return "道路單位";
    }

    private static void sendActionSummary(ServerPlayer pl, ServerLevel level, int radius) {
        int on = 0, off = 0, ex = 0;
        AABB box = pl.getBoundingBox().inflate(radius, 48.0, radius);
        for (Mob m : level.getEntitiesOfClass(Mob.class, box, StarfallRoadNav::isRoadBound)) {
            RoadState st = STATES.get(m.getUUID());
            String s = st == null ? "?" : st.status;
            if (s.startsWith("ON_ROAD")) on++;
            else if (s.startsWith("EXEMPT")) ex++;
            else off++;
        }
        String guard = isGuardEnabled(pl.getServer()) ? "§a約束ON" : "§c約束OFF";
        pl.displayClientMessage(Component.literal("§b[NPC路徑] " + guard + " §a道路上 " + on + " §d豁免區 " + ex + " §c偏離/未知 " + off), true);
    }

    private static void sendReport(ServerPlayer pl, ServerLevel level, int radius, int tick) {
        Graph g = graph();
        AABB box = pl.getBoundingBox().inflate(radius, 48.0, radius);
        List<Mob> list = level.getEntitiesOfClass(Mob.class, box, StarfallRoadNav::isRoadBound);
        list.sort((a, b) -> Double.compare(a.distanceToSqr(pl), b.distanceToSqr(pl)));
        pl.sendSystemMessage(Component.literal("§b§l[NPC路徑除錯] §f半徑 " + radius + "m 內道路約束單位 " + list.size()
                + " 名｜道路 " + g.lines.size() + " 段｜約束 " + (isGuardEnabled(pl.getServer()) ? "§a啟用" : "§c停用")));
        int shown = 0;
        for (Mob m : list) {
            if (shown++ >= 12) break;
            RoadState st = STATES.get(m.getUUID());
            String name = m.hasCustomName() ? m.getCustomName().getString() : typeShort(m);
            if (name.length() > 18) name = name.substring(0, 18);
            String status = st == null ? "未追蹤" : st.status;
            String col = status.startsWith("ON_ROAD") ? "§a" : (status.startsWith("EXEMPT") ? "§d" : "§c");
            StringBuilder sb = new StringBuilder();
            sb.append("§7#").append(shown).append(" §f").append(name).append(" §8(").append(groupOf(m)).append("/").append(typeShort(m)).append(")")
                    .append(String.format(" §7%dm §8@%d,%d,%d ", (int) Math.sqrt(m.distanceToSqr(pl)), m.getBlockX(), m.getBlockY(), m.getBlockZ()))
                    .append(col).append(status);
            if (st != null) {
                if (!st.roadSeg.isEmpty()) sb.append(" §8seg=").append(st.roadSeg);
                if (status.startsWith("OFF")) sb.append(String.format(" §c離路%.1fm/%dt", st.offRoadDist, st.offRoadTicks));
                sb.append(" §7原因=§e").append(st.reason).append(" §8(").append(Math.max(0, (tick - st.reasonTick) / 20)).append("s前)");
                if (!st.route.isEmpty()) sb.append(" §7路線=").append(st.routeIdx).append("/").append(st.route.size());
                if (st.goal != null) sb.append(" §7目標=").append(st.goal.getX()).append(",").append(st.goal.getZ());
                if (st.snapCount > 0 || st.rerouteCount > 0) sb.append(" §8拉回").append(st.snapCount).append("/改道").append(st.rerouteCount);
            }
            LivingEntity tgt = m.getTarget();
            if (tgt != null && tgt.isAlive()) sb.append(" §c交戰:").append(typeShort(tgt));
            sb.append(m.getNavigation().isInProgress() ? " §b導航中" : " §8待機");
            pl.sendSystemMessage(Component.literal(sb.toString()));
        }
        if (list.size() > 12) pl.sendSystemMessage(Component.literal("§8…其餘 " + (list.size() - 12) + " 名未列出（縮小半徑以檢視）"));
    }
}
