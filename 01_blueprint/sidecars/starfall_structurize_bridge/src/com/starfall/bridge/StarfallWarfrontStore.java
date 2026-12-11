package com.starfall.bridge;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.starfall.bridge.StarfallHoloNetwork.GhostEntry;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.storage.LevelResource;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.event.server.ServerStartingEvent;
import net.neoforged.neoforge.event.server.ServerStoppingEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Single source of truth for Warfront 3D campaign state:
 * - Persisted at world/data/starfall_warfront_3d.json (schema_version: 5)
 * - Hot in-memory cache + dirty-flag autosave every 100 ticks + ServerStoppingEvent atomic flush
 * - O(1) spatial hash index for queryRoadDeckAt(x, z) (zero natural-ground fallback)
 * - AC4 vault / retaining wall protection boxes
 * - Unlimited damaged_blueprints, player holo spurs, chunk pass bitmasks, and cross-chunk player vehicle tracking
 * - Atomic server-side coop Sand Table CAS lock + 200-tick (10s) global cooldown
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge")
public final class StarfallWarfrontStore {
    private static final Logger LOGGER = LoggerFactory.getLogger("StarfallWarfrontStore");
    private static final Gson GSON = new GsonBuilder().disableHtmlEscaping().create();
    public static final int CURRENT_SCHEMA_VERSION = 5;
    public static final int SAND_TABLE_COOLDOWN_TICKS = 200;

    private static final Object CACHE_LOCK = new Object();
    private static final AtomicBoolean DIRTY = new AtomicBoolean(false);
    private static volatile JsonObject rootCache = null;
    private static volatile Path storeFilePath = null;
    private static volatile MinecraftServer activeServer = null;
    private static volatile int campaignEpoch = 1;
    private static volatile boolean initializedV5 = false;
    private static volatile boolean legacyMigrationBlocked = false;

    // Spatial indexes rebuilt from rootCache
    private static final Map<Long, List<RoadDeckSegment>> ROAD_CELL_INDEX = new HashMap<>();
    private static final List<RoundaboutArea> ROUNDABOUT_AREAS = new CopyOnWriteArrayList<>();
    private static final List<VaultBox> VAULT_BOXES = new CopyOnWriteArrayList<>();

    // Coop Sand Table CAS + 10s global cooldown (no manual acquire/release leak)
    private static final Object SAND_TABLE_LOCK = new Object();
    private static final AtomicBoolean SAND_TABLE_IN_FLIGHT = new AtomicBoolean(false);
    private static volatile String sandTableLockHolder = "";
    private static volatile int sandTableCooldownTicks = 0;

    public record RoadDeckSample(int x, int y, int z, int halfWidth, boolean isBridge, boolean isTunnel, String segKey) {
    }

    private record RoadDeckSegment(
            int x1, int y1, int z1,
            int x2, int y2, int z2,
            boolean hasNext,
            int halfWidth,
            double effLimit,
            boolean isBridge,
            boolean isTunnel,
            String segKey
    ) {
    }

    public record RoadDeckHit(boolean valid, int y, int halfWidth, boolean isBridge, boolean isTunnel, String segKey) {
        public static final RoadDeckHit INVALID = new RoadDeckHit(false, 0, 0, false, false, "");

        public String toJson() {
            JsonObject o = new JsonObject();
            o.addProperty("valid", valid);
            o.addProperty("y", y);
            o.addProperty("halfWidth", halfWidth);
            o.addProperty("isBridge", isBridge);
            o.addProperty("isTunnel", isTunnel);
            o.addProperty("segKey", segKey == null ? "" : segKey);
            return o.toString();
        }
    }

    private record RoundaboutArea(int x, int y, int z, int radius, String id) {
    }

    /** Ordered road centre-line of one topology edge (samples a -> b), used by StarfallRoadNav. */
    public record RoadPolyline(String key, String a, String b, boolean severed, int halfWidth, int[] xs, int[] ys, int[] zs) {
        public int size() {
            return xs.length;
        }
    }

    /** Area with no road deck data where NPCs may move freely (HQ compound, outposts, citadel, roundabouts). */
    public record RoadExemptZone(String id, int x, int z, int x0, int z0, int x1, int z1) {
        public boolean contains(double px, double pz) {
            return px >= x0 && px <= x1 && pz >= z0 && pz <= z1;
        }
    }

    private static volatile List<RoadPolyline> ROAD_POLYLINES = Collections.emptyList();
    private static volatile List<RoadExemptZone> ROAD_EXEMPT_ZONES = Collections.emptyList();
    private static volatile int ROAD_GRAPH_VERSION = 0;

    public static List<RoadPolyline> getRoadPolylines() {
        return ROAD_POLYLINES;
    }

    public static List<RoadExemptZone> getRoadExemptZones() {
        return ROAD_EXEMPT_ZONES;
    }

    public static int getRoadGraphVersion() {
        return ROAD_GRAPH_VERSION;
    }

    private record VaultBox(int minX, int minY, int minZ, int maxX, int maxY, int maxZ) {
        boolean contains(int x, int y, int z) {
            return x >= minX && x <= maxX && y >= minY && y <= maxY && z >= minZ && z <= maxZ;
        }
    }

    private StarfallWarfrontStore() {
    }

    // -------------------------------------------------------------------------
    // Windows Long-Path Protection & Atomic Disk Persistence
    // -------------------------------------------------------------------------

    private static Path winLongPath(Path p) {
        if (p == null) return null;
        Path abs = p.toAbsolutePath().normalize();
        String s = abs.toString();
        if (s.length() >= 240 && s.charAt(1) == ':' && !s.startsWith("\\\\?\\")) {
            return Path.of("\\\\?\\" + s);
        }
        return abs;
    }

    private static Path resolveStorePath(MinecraftServer server) {
        if (server == null) return null;
        return server.getWorldPath(LevelResource.ROOT).resolve("data").resolve("starfall_warfront_3d.json");
    }

    private static JsonObject createEmptyStore(int schemaVersion) {
        JsonObject root = new JsonObject();
        root.addProperty("schema_version", schemaVersion);
        root.addProperty("phase", 0);
        root.addProperty("campaign_id", UUID.randomUUID().toString());
        root.addProperty("seed", System.currentTimeMillis());
        root.addProperty("scale", "standard");
        root.addProperty("difficulty", "standard");
        root.add("hq", new JsonObject());
        root.add("citadel", new JsonObject());
        root.add("contour_80x80", new JsonObject());
        root.add("nodes", new JsonArray());
        root.add("pois", new JsonArray());
        root.add("edges", new JsonArray());
        root.add("roundabouts", new JsonArray());
        root.add("chunk_passes", new JsonObject());
        root.add("damaged_blueprints", new JsonArray());
        root.add("spurs", new JsonArray());
        root.add("vault_boxes", new JsonArray());
        root.add("tracked_vehicles", new JsonObject());
        return root;
    }

    public static boolean isLoaded() {
        return rootCache != null;
    }

    public static boolean hasExistingFileOnDisk(MinecraftServer server) {
        Path p = resolveStorePath(server);
        return p != null && Files.isRegularFile(winLongPath(p));
    }

    public static int getDiskSchemaVersion(MinecraftServer server) {
        Path p = resolveStorePath(server);
        if (p == null || !Files.isRegularFile(winLongPath(p))) return 0;
        try (BufferedReader reader = Files.newBufferedReader(winLongPath(p), StandardCharsets.UTF_8)) {
            JsonElement el = JsonParser.parseReader(reader);
            if (el != null && el.isJsonObject()) {
                JsonObject obj = el.getAsJsonObject();
                return obj.has("schema_version") ? obj.get("schema_version").getAsInt() : 0;
            }
        } catch (Throwable ignored) {
        }
        return 0;
    }

    public static boolean isInitializedV5() {
        return initializedV5 && !legacyMigrationBlocked;
    }

    public static void setLegacyMigrationBlocked(boolean blocked) {
        legacyMigrationBlocked = blocked;
        if (blocked) {
            initializedV5 = false;
            DIRTY.set(false);
        }
    }

    public static boolean loadOrInit(ServerLevel level) {
        return loadOrInit(level == null ? null : level.getServer());
    }

    public static boolean loadOrInit(MinecraftServer server) {
        if (server == null) return false;
        synchronized (CACHE_LOCK) {
            Path prevPath = storeFilePath;
            MinecraftServer prevServer = activeServer;
            activeServer = server;
            Path path = resolveStorePath(server);
            storeFilePath = path;

            CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(server);
            boolean hasLegacyFlag = pdata != null && pdata.getBoolean("sb_legacy_migration_required");
            boolean hasV3Built = pdata != null && pdata.getBoolean("sb_wf_v3_built");
            boolean hasV5Disk = path != null && Files.isRegularFile(winLongPath(path)) && getDiskSchemaVersion(server) >= CURRENT_SCHEMA_VERSION;
            if (hasLegacyFlag || (hasV3Built && !hasV5Disk)) {
                legacyMigrationBlocked = true;
                initializedV5 = false;
                rootCache = createEmptyStore(CURRENT_SCHEMA_VERSION);
                rebuildIndexesLocked();
                DIRTY.set(false);
                LOGGER.warn("[StarfallWarfrontStore] Legacy pre-v5 save detected; skipping v5 store disk write until reset/relocate.");
                return false;
            }

            if (initializedV5 && !legacyMigrationBlocked && rootCache != null
                    && path != null && prevPath != null && path.equals(prevPath) && server == prevServer) {
                return true;
            }

            if (path != null && (prevPath == null || !path.equals(prevPath) || server != prevServer)) {
                rootCache = null;
            }

            legacyMigrationBlocked = false;
            boolean loadedFromDisk = false;
            if (path != null && Files.isRegularFile(winLongPath(path))) {
                try (BufferedReader reader = Files.newBufferedReader(winLongPath(path), StandardCharsets.UTF_8)) {
                    JsonElement el = JsonParser.parseReader(reader);
                    if (el != null && el.isJsonObject()) {
                        JsonObject obj = el.getAsJsonObject();
                        int ver = obj.has("schema_version") ? obj.get("schema_version").getAsInt() : 0;
                        if (ver < CURRENT_SCHEMA_VERSION) {
                            legacyMigrationBlocked = true;
                            initializedV5 = false;
                            rootCache = null;
                            rebuildIndexesLocked();
                            DIRTY.set(false);
                            return false;
                        }
                        ensureSchemaFields(obj);
                        rootCache = obj;
                        loadedFromDisk = true;
                    }
                } catch (Throwable t) {
                    LOGGER.error("[StarfallWarfrontStore] Failed reading {}, initializing clean store", path, t);
                }
            }
            if (rootCache == null) {
                rootCache = createEmptyStore(CURRENT_SCHEMA_VERSION);
                DIRTY.set(true);
            }
            initializedV5 = true;
            rebuildIndexesLocked();
            if (!loadedFromDisk) {
                saveNowLocked();
            }
            return true;
        }
    }

    private static void ensureSchemaFields(JsonObject root) {
        if (!root.has("schema_version")) root.addProperty("schema_version", CURRENT_SCHEMA_VERSION);
        if (!root.has("phase")) root.addProperty("phase", 0);
        if (!root.has("campaign_id")) root.addProperty("campaign_id", UUID.randomUUID().toString());
        if (!root.has("seed")) root.addProperty("seed", System.currentTimeMillis());
        if (!root.has("scale")) root.addProperty("scale", "standard");
        if (!root.has("difficulty")) root.addProperty("difficulty", "standard");
        if (!root.has("hq") || !root.get("hq").isJsonObject()) root.add("hq", new JsonObject());
        if (!root.has("citadel") || !root.get("citadel").isJsonObject()) root.add("citadel", new JsonObject());
        if (!root.has("contour_80x80") || !root.get("contour_80x80").isJsonObject()) root.add("contour_80x80", new JsonObject());
        if (!root.has("nodes") || !root.get("nodes").isJsonArray()) root.add("nodes", new JsonArray());
        if (!root.has("pois") || !root.get("pois").isJsonArray()) root.add("pois", new JsonArray());
        if (!root.has("edges") || !root.get("edges").isJsonArray()) root.add("edges", new JsonArray());
        if (!root.has("roundabouts") || !root.get("roundabouts").isJsonArray()) root.add("roundabouts", new JsonArray());
        if (!root.has("chunk_passes") || !root.get("chunk_passes").isJsonObject()) root.add("chunk_passes", new JsonObject());
        if (!root.has("damaged_blueprints") || !root.get("damaged_blueprints").isJsonArray()) root.add("damaged_blueprints", new JsonArray());
        if (!root.has("spurs") || !root.get("spurs").isJsonArray()) root.add("spurs", new JsonArray());
        if (!root.has("vault_boxes") || !root.get("vault_boxes").isJsonArray()) root.add("vault_boxes", new JsonArray());
        if (!root.has("tracked_vehicles") || !root.get("tracked_vehicles").isJsonObject()) root.add("tracked_vehicles", new JsonObject());
    }

    public static void markDirty() {
        DIRTY.set(true);
    }

    public static boolean saveNow(ServerLevel level) {
        return saveNow(level == null ? activeServer : level.getServer());
    }

    public static boolean saveNow(MinecraftServer server) {
        synchronized (CACHE_LOCK) {
            if (legacyMigrationBlocked || !initializedV5) {
                return false;
            }
            if (server != null) {
                activeServer = server;
                if (storeFilePath == null) {
                    storeFilePath = resolveStorePath(server);
                }
            }
            if (rootCache == null) {
                return false;
            }
            return saveNowLocked();
        }
    }

    private static boolean saveNowLocked() {
        if (legacyMigrationBlocked || !initializedV5) return false;
        Path target = storeFilePath;
        if (target == null && activeServer != null) {
            target = resolveStorePath(activeServer);
            storeFilePath = target;
        }
        if (target == null || rootCache == null) return false;

        try {
            Path safeTarget = winLongPath(target);
            Path parent = safeTarget.getParent();
            if (parent != null) {
                Files.createDirectories(parent);
            }
            Path tmp = winLongPath(target.resolveSibling(target.getFileName().toString() + ".tmp"));
            String serialized = GSON.toJson(rootCache);
            try (BufferedWriter writer = Files.newBufferedWriter(tmp, StandardCharsets.UTF_8)) {
                writer.write(serialized);
            }
            try {
                Files.move(tmp, safeTarget, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } catch (AtomicMoveNotSupportedException ex) {
                Files.move(tmp, safeTarget, StandardCopyOption.REPLACE_EXISTING);
            }
            DIRTY.set(false);
            return true;
        } catch (Throwable t) {
            LOGGER.error("[StarfallWarfrontStore] Atomic saveNow failed for {}", target, t);
            return false;
        }
    }

    public static void resetAll(ServerLevel level) {
        resetAll(level, CURRENT_SCHEMA_VERSION);
    }

    public static void resetAll(ServerLevel level, int schemaVersion) {
        resetAll(level == null ? activeServer : level.getServer(), schemaVersion);
    }

    public static void resetAll(MinecraftServer server, int schemaVersion) {
        synchronized (CACHE_LOCK) {
            if (server != null) {
                activeServer = server;
                storeFilePath = resolveStorePath(server);
            }
            legacyMigrationBlocked = false;
            initializedV5 = true;
            rootCache = createEmptyStore(Math.max(CURRENT_SCHEMA_VERSION, schemaVersion));
            campaignEpoch++;
            resetSandTableCooldown();
            rebuildIndexesLocked();
            DIRTY.set(true);
            saveNowLocked();
        }
    }

    private static JsonObject ensureRoot() {
        if (rootCache == null) {
            synchronized (CACHE_LOCK) {
                if (rootCache == null) {
                    rootCache = createEmptyStore(CURRENT_SCHEMA_VERSION);
                }
            }
        }
        return rootCache;
    }

    // -------------------------------------------------------------------------
    // Lifecycle Events (100-tick autosave + ServerStoppingEvent flush)
    // -------------------------------------------------------------------------

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onServerStarting(ServerStartingEvent event) {
        if (event != null && event.getServer() != null) {
            loadOrInit(event.getServer());
        }
    }

    @SubscribeEvent(priority = EventPriority.LOWEST)
    public static void onServerStopping(ServerStoppingEvent event) {
        MinecraftServer srv = event != null ? event.getServer() : activeServer;
        if (srv != null && initializedV5 && !legacyMigrationBlocked) {
            saveNow(srv);
        }
        StarfallNoiseScanner.clearCache();
        synchronized (CACHE_LOCK) {
            rootCache = null;
            initializedV5 = false;
            legacyMigrationBlocked = false;
            storeFilePath = null;
            activeServer = null;
            DIRTY.set(false);
            ROAD_CELL_INDEX.clear();
            ROUNDABOUT_AREAS.clear();
            VAULT_BOXES.clear();
        }
    }

    @SubscribeEvent
    public static void onServerTickPost(ServerTickEvent.Post event) {
        if (event == null || event.getServer() == null) return;
        MinecraftServer srv = event.getServer();
        activeServer = srv;

        synchronized (SAND_TABLE_LOCK) {
            if (sandTableCooldownTicks > 0) {
                sandTableCooldownTicks--;
                if (sandTableCooldownTicks == 0) {
                    sandTableLockHolder = "";
                }
            }
        }

        if ((srv.getTickCount() % 100) == 0 && DIRTY.get() && initializedV5 && !legacyMigrationBlocked) {
            saveNow(srv);
        }
    }

    // -------------------------------------------------------------------------
    // Spatial Indexing & queryRoadDeckAt (Zero natural-ground fallback)
    // -------------------------------------------------------------------------

    private static long cellKey(int cx, int cz) {
        return (((long) cx) << 32) | (cz & 0xFFFFFFFFL);
    }

    public static int halfWidthForRoadLv(int lv) {
        return switch (lv) {
            case 0 -> 2;
            case 1 -> 3;
            case 2 -> 3;
            default -> 4;
        };
    }

    private static void rebuildIndexesLocked() {
        ROAD_CELL_INDEX.clear();
        ROUNDABOUT_AREAS.clear();
        VAULT_BOXES.clear();

        JsonObject root = rootCache;
        if (root == null) {
            ROAD_POLYLINES = Collections.emptyList();
            ROAD_EXEMPT_ZONES = Collections.emptyList();
            ROAD_GRAPH_VERSION++;
            return;
        }
        List<RoadPolyline> polylines = new ArrayList<>();
        List<RoadExemptZone> zones = new ArrayList<>();

        if (root.has("edges") && root.get("edges").isJsonArray()) {
            for (JsonElement el : root.getAsJsonArray("edges")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject edge = el.getAsJsonObject();
                String key = getStr(edge, "key", "");
                int lv = edge.has("lv") ? edge.get("lv").getAsInt() : 1;
                int edgeHalfW = edge.has("half_width") ? Math.max(1, edge.get("half_width").getAsInt()) : halfWidthForRoadLv(lv);
                boolean edgeBridge = edge.has("has_bridge") && edge.get("has_bridge").getAsBoolean();
                boolean edgeTunnel = edge.has("has_tunnel") && edge.get("has_tunnel").getAsBoolean();

                if (!edge.has("samples") || !edge.get("samples").isJsonArray()) continue;
                JsonArray samplesArr = edge.getAsJsonArray("samples");
                int n = samplesArr.size();
                {
                    int[] pxs = new int[n];
                    int[] pys = new int[n];
                    int[] pzs = new int[n];
                    int m = 0;
                    for (int idx = 0; idx < n; idx++) {
                        JsonElement sel = samplesArr.get(idx);
                        if (sel == null || !sel.isJsonObject()) continue;
                        JsonObject s = sel.getAsJsonObject();
                        pxs[m] = (int) Math.round(getDouble(s, "x", 0.0));
                        pys[m] = (int) Math.round(getDouble(s, "y", 64.0));
                        pzs[m] = (int) Math.round(getDouble(s, "z", 0.0));
                        m++;
                    }
                    if (m >= 2) {
                        String ea = getStr(edge, "a", "");
                        String eb = getStr(edge, "b", "");
                        if ((ea.isEmpty() || eb.isEmpty()) && key.contains("__")) {
                            int cut = key.indexOf("__");
                            ea = key.substring(0, cut);
                            eb = key.substring(cut + 2);
                        }
                        boolean sev = edge.has("severed") && edge.get("severed").getAsBoolean();
                        polylines.add(new RoadPolyline(key, ea, eb, sev, edgeHalfW,
                                java.util.Arrays.copyOf(pxs, m), java.util.Arrays.copyOf(pys, m), java.util.Arrays.copyOf(pzs, m)));
                    }
                }
                for (int idx = 0; idx < n; idx++) {
                    JsonElement sel = samplesArr.get(idx);
                    if (sel == null || !sel.isJsonObject()) continue;
                    JsonObject s = sel.getAsJsonObject();
                    int sx = (int) Math.round(getDouble(s, "x", 0.0));
                    int sy = (int) Math.round(getDouble(s, "y", 64.0));
                    int sz = (int) Math.round(getDouble(s, "z", 0.0));
                    int hw = s.has("halfWidth") ? Math.max(1, s.get("halfWidth").getAsInt()) : edgeHalfW;
                    boolean br = s.has("bridge") ? s.get("bridge").getAsBoolean() : (edgeBridge && "bridge".equals(getStr(s, "kind", "")));
                    boolean tun = s.has("tunnel") ? s.get("tunnel").getAsBoolean() : (edgeTunnel && "tunnel".equals(getStr(s, "kind", "")));
                    boolean overWater = s.has("over_water") && s.get("over_water").getAsBoolean();
                    boolean isTurnout = (lv == 0) && ((idx % 24) >= 20) && !(br && overWater);
                    double effLimit = isTurnout ? Math.max(hw + 1.05, 3.60) : (hw + 1.05);

                    int nx = sx;
                    int ny = sy;
                    int nz = sz;
                    boolean hasNext = false;
                    if (idx + 1 < n) {
                        JsonElement nextEl = samplesArr.get(idx + 1);
                        if (nextEl != null && nextEl.isJsonObject()) {
                            JsonObject ns = nextEl.getAsJsonObject();
                            int cx2 = (int) Math.round(getDouble(ns, "x", sx));
                            int cy2 = (int) Math.round(getDouble(ns, "y", sy));
                            int cz2 = (int) Math.round(getDouble(ns, "z", sz));
                            double segLenSq = (double) (cx2 - sx) * (cx2 - sx) + (double) (cz2 - sz) * (cz2 - sz);
                            if (segLenSq > 0.0 && segLenSq <= 256.0) {
                                nx = cx2;
                                ny = cy2;
                                nz = cz2;
                                hasNext = true;
                            }
                        }
                    }

                    RoadDeckSegment seg = new RoadDeckSegment(sx, sy, sz, nx, ny, nz, hasNext, hw, effLimit, br, tun, key);

                    int pad = (int) Math.ceil(effLimit) + 2;
                    int minX = hasNext ? Math.min(sx, nx) : sx;
                    int maxX = hasNext ? Math.max(sx, nx) : sx;
                    int minZ = hasNext ? Math.min(sz, nz) : sz;
                    int maxZ = hasNext ? Math.max(sz, nz) : sz;
                    int minCx = (minX - pad) >> 4;
                    int maxCx = (maxX + pad) >> 4;
                    int minCz = (minZ - pad) >> 4;
                    int maxCz = (maxZ + pad) >> 4;
                    for (int cx = minCx; cx <= maxCx; cx++) {
                        for (int cz = minCz; cz <= maxCz; cz++) {
                            ROAD_CELL_INDEX.computeIfAbsent(cellKey(cx, cz), k -> new ArrayList<>()).add(seg);
                        }
                    }
                }
            }
        }

        if (root.has("roundabouts") && root.get("roundabouts").isJsonArray()) {
            for (JsonElement el : root.getAsJsonArray("roundabouts")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject rb = el.getAsJsonObject();
                int rx = getInt(rb, "x", 0);
                int ry = getInt(rb, "y", 64);
                int rz = getInt(rb, "z", 0);
                int rad = Math.max(6, getInt(rb, "radius", 12));
                String id = getStr(rb, "id", "rb");
                ROUNDABOUT_AREAS.add(new RoundaboutArea(rx, ry, rz, rad, id));
            }
        }

        // Road-free exempt zones: HQ Master Compound footprint, outposts, citadel
        if (root.has("hq") && root.get("hq").isJsonObject()) {
            JsonObject hq = root.getAsJsonObject("hq");
            if (hq.has("x") && hq.has("z")) {
                int hx = getInt(hq, "x", 0);
                int hz = getInt(hq, "z", 0);
                zones.add(new RoadExemptZone("hq", hx, hz, hx - 160, hz - 132, hx + 160, hz + 140));
            }
        }
        if (root.has("nodes") && root.get("nodes").isJsonArray()) {
            for (JsonElement el : root.getAsJsonArray("nodes")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject nd = el.getAsJsonObject();
                if (!nd.has("x") || !nd.has("z")) continue;
                int nx = getInt(nd, "x", 0);
                int nz = getInt(nd, "z", 0);
                String nid = nd.has("idx") ? ("op_" + getInt(nd, "idx", 0)) : getStr(nd, "id", "op");
                zones.add(new RoadExemptZone(nid, nx, nz, nx - 36, nz - 36, nx + 36, nz + 36));
            }
        }
        if (root.has("citadel") && root.get("citadel").isJsonObject()) {
            JsonObject ct = root.getAsJsonObject("citadel");
            if (ct.has("x") && ct.has("z")) {
                int tx = getInt(ct, "x", 0);
                int tz = getInt(ct, "z", 0);
                zones.add(new RoadExemptZone("citadel", tx, tz, tx - 56, tz - 56, tx + 56, tz + 56));
            }
        }
        ROAD_POLYLINES = Collections.unmodifiableList(polylines);
        ROAD_EXEMPT_ZONES = Collections.unmodifiableList(zones);
        ROAD_GRAPH_VERSION++;

        if (root.has("vault_boxes") && root.get("vault_boxes").isJsonArray()) {
            for (JsonElement el : root.getAsJsonArray("vault_boxes")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject b = el.getAsJsonObject();
                int minX = getInt(b, "minX", 0);
                int minY = getInt(b, "minY", 0);
                int minZ = getInt(b, "minZ", 0);
                int maxX = getInt(b, "maxX", 0);
                int maxY = getInt(b, "maxY", 0);
                int maxZ = getInt(b, "maxZ", 0);
                VAULT_BOXES.add(new VaultBox(
                        Math.min(minX, maxX), Math.min(minY, maxY), Math.min(minZ, maxZ),
                        Math.max(minX, maxX), Math.max(minY, maxY), Math.max(minZ, maxZ)
                ));
            }
        }
    }

    public static RoadDeckHit queryRoadDeckSample(int x, int z) {
        synchronized (CACHE_LOCK) {
            List<RoadDeckSegment> list = ROAD_CELL_INDEX.get(cellKey(x >> 4, z >> 4));
            RoadDeckSegment best = null;
            int bestY = 64;
            double bestDistSq = Double.MAX_VALUE;
            if (list != null) {
                for (int i = 0; i < list.size(); i++) {
                    RoadDeckSegment s = list.get(i);
                    double d2;
                    int hitY;
                    if (!s.hasNext() || (s.x1() == s.x2() && s.z1() == s.z2())) {
                        double dx = x - s.x1();
                        double dz = z - s.z1();
                        d2 = dx * dx + dz * dz;
                        hitY = s.y1();
                    } else {
                        double vx = s.x2() - s.x1();
                        double vz = s.z2() - s.z1();
                        double len2 = vx * vx + vz * vz;
                        double t = ((x - s.x1()) * vx + (z - s.z1()) * vz) / len2;
                        if (t < 0.0) t = 0.0;
                        else if (t > 1.0) t = 1.0;
                        double px = s.x1() + t * vx;
                        double pz = s.z1() + t * vz;
                        double dx = x - px;
                        double dz = z - pz;
                        d2 = dx * dx + dz * dz;
                        hitY = (int) Math.round(s.y1() + t * (s.y2() - s.y1()));
                    }
                    double limit = s.effLimit();
                    if (d2 <= limit * limit && d2 < bestDistSq) {
                        bestDistSq = d2;
                        best = s;
                        bestY = hitY;
                    }
                }
            }
            if (best != null) {
                return new RoadDeckHit(true, bestY, best.halfWidth(), best.isBridge(), best.isTunnel(), best.segKey());
            }
            for (int i = 0; i < ROUNDABOUT_AREAS.size(); i++) {
                RoundaboutArea rb = ROUNDABOUT_AREAS.get(i);
                double dx = x - rb.x();
                double dz = z - rb.z();
                double rLim = rb.radius() + 1.25;
                if ((dx * dx + dz * dz) <= rLim * rLim) {
                    return new RoadDeckHit(true, rb.y(), rb.radius(), false, false, rb.id());
                }
            }
            return RoadDeckHit.INVALID;
        }
    }

    /** KubeJS static API: returns JSON {valid, y, halfWidth, isBridge, isTunnel, segKey}. */
    public static String queryRoadDeckAt(int x, int z) {
        return queryRoadDeckSample(x, z).toJson();
    }

    /** Fast primitive KubeJS API: returns planned road deck Y or Integer.MIN_VALUE if invalid. */
    public static int queryRoadDeckY(int x, int z) {
        RoadDeckHit hit = queryRoadDeckSample(x, z);
        return hit.valid() ? hit.y() : Integer.MIN_VALUE;
    }

    // -------------------------------------------------------------------------
    // Phase / Scale / Difficulty / Topology Accessors
    // -------------------------------------------------------------------------

    public static int getCampaignEpoch() {
        return campaignEpoch;
    }

    public static int getPhase() {
        synchronized (CACHE_LOCK) {
            return getInt(ensureRoot(), "phase", 0);
        }
    }

    public static void setPhase(int phase) {
        int clamped = Math.max(0, Math.min(2, phase));
        synchronized (CACHE_LOCK) {
            ensureRoot().addProperty("phase", clamped);
            campaignEpoch++;
            DIRTY.set(true);
            if (clamped >= 1) {
                saveNowLocked();
            }
        }
    }

    public static String getScale() {
        synchronized (CACHE_LOCK) {
            String s = getStr(ensureRoot(), "scale", "standard");
            return "full".equalsIgnoreCase(s) ? "full" : "standard";
        }
    }

    public static void setScale(String scale) {
        String norm = "full".equalsIgnoreCase(scale) ? "full" : "standard";
        synchronized (CACHE_LOCK) {
            ensureRoot().addProperty("scale", norm);
            DIRTY.set(true);
            if (initializedV5 && !legacyMigrationBlocked) {
                saveNowLocked();
            }
        }
    }

    public static String getDifficulty() {
        synchronized (CACHE_LOCK) {
            return normalizeDifficulty(getStr(ensureRoot(), "difficulty", "standard"));
        }
    }

    public static void setDifficulty(String diff) {
        String norm = normalizeDifficulty(diff);
        synchronized (CACHE_LOCK) {
            ensureRoot().addProperty("difficulty", norm);
            DIRTY.set(true);
            if (initializedV5 && !legacyMigrationBlocked) {
                saveNowLocked();
            }
        }
    }

    private static String normalizeDifficulty(String raw) {
        if (raw == null) return "standard";
        return switch (raw.trim().toLowerCase()) {
            case "recruit", "relaxed" -> "relaxed";
            case "expert", "nightmare" -> "nightmare";
            case "hell", "apocalypse" -> "apocalypse";
            default -> "standard";
        };
    }

    public static String getTopologyJson() {
        synchronized (CACHE_LOCK) {
            return GSON.toJson(ensureRoot());
        }
    }

    public static boolean setTopologyJson(String json) {
        if (json == null || json.isEmpty()) return false;
        try {
            JsonElement el = JsonParser.parseString(json);
            if (el == null || !el.isJsonObject()) return false;
            JsonObject incoming = el.getAsJsonObject();
            synchronized (CACHE_LOCK) {
                legacyMigrationBlocked = false;
                initializedV5 = true;
                JsonObject cur = ensureRoot();
                int prevPhase = getInt(cur, "phase", 0);
                for (Map.Entry<String, JsonElement> entry : incoming.entrySet()) {
                    cur.add(entry.getKey(), entry.getValue());
                }
                int mergedPhase = Math.max(prevPhase, getInt(cur, "phase", 0));
                cur.addProperty("phase", mergedPhase);
                cur.addProperty("schema_version", CURRENT_SCHEMA_VERSION);
                ensureSchemaFields(cur);
                campaignEpoch++;
                rebuildIndexesLocked();
                DIRTY.set(true);
            }
            return true;
        } catch (Throwable t) {
            LOGGER.warn("[StarfallWarfrontStore] setTopologyJson failed", t);
            return false;
        }
    }

    public static boolean setTopologyJsonAndFlush(ServerLevel level, String json) {
        boolean ok = setTopologyJson(json);
        if (ok) {
            saveNow(level);
        }
        return ok;
    }

    public static int[] getHqPos() {
        synchronized (CACHE_LOCK) {
            JsonObject root = ensureRoot();
            if (root.has("hq") && root.get("hq").isJsonObject()) {
                JsonObject hq = root.getAsJsonObject("hq");
                if (hq.has("x") && hq.has("z")) {
                    return new int[] { getInt(hq, "x", 0), getInt(hq, "y", 64), getInt(hq, "z", 0) };
                }
            }
            return null;
        }
    }

    public static String getHqMode() {
        synchronized (CACHE_LOCK) {
            JsonObject root = ensureRoot();
            if (root.has("hq") && root.get("hq").isJsonObject()) {
                String m = getStr(root.getAsJsonObject("hq"), "mode", "plains");
                if ("sea".equals(m) || "mountain".equals(m)) return m;
            }
            return "plains";
        }
    }

    public static int[] getCitadelPos() {
        synchronized (CACHE_LOCK) {
            JsonObject root = ensureRoot();
            if (root.has("citadel") && root.get("citadel").isJsonObject()) {
                JsonObject cit = root.getAsJsonObject("citadel");
                if (cit.has("x") && cit.has("z")) {
                    return new int[] { getInt(cit, "x", 0), getInt(cit, "y", 64), getInt(cit, "z", 0) };
                }
            }
            return null;
        }
    }

    public static void setContourGridData(int x0, int z0, int step, int yMin, int yMax, int seaLevel, byte[] gzipBytes) {
        synchronized (CACHE_LOCK) {
            JsonObject root = ensureRoot();
            JsonObject c = new JsonObject();
            c.addProperty("x0", x0);
            c.addProperty("z0", z0);
            c.addProperty("step", step);
            c.addProperty("y_min", yMin);
            c.addProperty("y_max", yMax);
            c.addProperty("sea_level", seaLevel);
            c.addProperty("gzip_b64", gzipBytes == null ? "" : Base64.getEncoder().encodeToString(gzipBytes));
            root.add("contour_80x80", c);
            campaignEpoch++;
            DIRTY.set(true);
        }
    }

    // -------------------------------------------------------------------------
    // Node / Outpost / Corridor Queries (Used by M2 Migrated Bridges)
    // -------------------------------------------------------------------------

    public static List<int[]> readOutpostCenters(boolean friendlyOnly) {
        List<int[]> out = new ArrayList<>();
        synchronized (CACHE_LOCK) {
            JsonObject root = ensureRoot();
            if (!root.has("nodes") || !root.get("nodes").isJsonArray()) return out;
            for (JsonElement el : root.getAsJsonArray("nodes")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject nd = el.getAsJsonObject();
                if (friendlyOnly) {
                    String owner = getStr(nd, "owner", "");
                    if (!"friendly".equalsIgnoreCase(owner) && !"player".equalsIgnoreCase(owner)) continue;
                }
                out.add(new int[] { getInt(nd, "x", 0), getInt(nd, "y", 64), getInt(nd, "z", 0) });
            }
        }
        return out;
    }

    public static List<int[]> readMiningOutpostCenters() {
        List<int[]> out = new ArrayList<>();
        synchronized (CACHE_LOCK) {
            JsonObject root = ensureRoot();
            if (!root.has("nodes") || !root.get("nodes").isJsonArray()) return out;
            for (JsonElement el : root.getAsJsonArray("nodes")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject nd = el.getAsJsonObject();
                boolean isMining = nd.has("is_mining") && nd.get("is_mining").getAsBoolean();
                if (!isMining) continue;
                out.add(new int[] { getInt(nd, "x", 0), getInt(nd, "y", 64), getInt(nd, "z", 0) });
            }
        }
        return out;
    }

    public static int getFriendlyOutpostCount() {
        return readOutpostCenters(true).size();
    }

    public static int getTotalOutpostCount() {
        return readOutpostCenters(false).size();
    }

    public static JsonArray getNodesSnapshot() {
        synchronized (CACHE_LOCK) {
            return ensureRoot().getAsJsonArray("nodes").deepCopy();
        }
    }

    public static JsonArray getEdgesSnapshot() {
        synchronized (CACHE_LOCK) {
            return ensureRoot().getAsJsonArray("edges").deepCopy();
        }
    }

    public static double getCorridorDistance(double x, double z) {
        double best = 999999.0;
        synchronized (CACHE_LOCK) {
            JsonObject root = ensureRoot();
            if (root.has("hq") && root.get("hq").isJsonObject()) {
                JsonObject hq = root.getAsJsonObject("hq");
                if (hq.has("x") && hq.has("z")) {
                    best = Math.min(best, Math.hypot(x - getDouble(hq, "x", 0), z - getDouble(hq, "z", 0)));
                }
            }
            if (root.has("nodes") && root.get("nodes").isJsonArray()) {
                for (JsonElement el : root.getAsJsonArray("nodes")) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject nd = el.getAsJsonObject();
                    String owner = getStr(nd, "owner", "");
                    if ("friendly".equalsIgnoreCase(owner) || "player".equalsIgnoreCase(owner)) {
                        best = Math.min(best, Math.hypot(x - getDouble(nd, "x", 0), z - getDouble(nd, "z", 0)));
                    }
                }
            }
            // Also include road corridor edge samples connecting friendly territory
            if (root.has("edges") && root.get("edges").isJsonArray()) {
                Set<String> friendlyKeys = new HashSet<>();
                friendlyKeys.add("hq");
                if (root.has("nodes") && root.get("nodes").isJsonArray()) {
                    for (JsonElement el : root.getAsJsonArray("nodes")) {
                        if (el == null || !el.isJsonObject()) continue;
                        JsonObject nd = el.getAsJsonObject();
                        String owner = getStr(nd, "owner", "");
                        if ("friendly".equalsIgnoreCase(owner) || "player".equalsIgnoreCase(owner)) {
                            int idx = getInt(nd, "idx", -1);
                            if (idx >= 0) friendlyKeys.add("op_" + idx);
                            String code = getStr(nd, "code", "");
                            if (!code.isEmpty()) friendlyKeys.add(code);
                        }
                    }
                }
                for (JsonElement el : root.getAsJsonArray("edges")) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject edge = el.getAsJsonObject();
                    String a = getStr(edge, "a", "");
                    String b = getStr(edge, "b", "");
                    if (!friendlyKeys.contains(a) && !friendlyKeys.contains(b)) continue;
                    if (!edge.has("samples") || !edge.get("samples").isJsonArray()) continue;
                    JsonArray samples = edge.getAsJsonArray("samples");
                    int step = Math.max(1, samples.size() / 16);
                    for (int i = 0; i < samples.size(); i += step) {
                        JsonElement sel = samples.get(i);
                        if (sel != null && sel.isJsonObject()) {
                            JsonObject s = sel.getAsJsonObject();
                            best = Math.min(best, Math.hypot(x - getDouble(s, "x", 0), z - getDouble(s, "z", 0)));
                        }
                    }
                }
            }
        }
        return best;
    }

    // -------------------------------------------------------------------------
    // Chunk Pass Bitmask (0..15 for Pass 10..13)
    // -------------------------------------------------------------------------

    public static int getChunkPassMask(int cx, int cz) {
        synchronized (CACHE_LOCK) {
            JsonObject passes = ensureRoot().getAsJsonObject("chunk_passes");
            String key = cx + "," + cz;
            return passes.has(key) ? passes.get(key).getAsInt() : 0;
        }
    }

    public static void setChunkPassMask(int cx, int cz, int mask) {
        synchronized (CACHE_LOCK) {
            JsonObject passes = ensureRoot().getAsJsonObject("chunk_passes");
            passes.addProperty(cx + "," + cz, mask & 0xFFFF);
            DIRTY.set(true);
        }
    }

    public static void clearChunkPassMasks() {
        synchronized (CACHE_LOCK) {
            ensureRoot().add("chunk_passes", new JsonObject());
            DIRTY.set(true);
        }
    }

    // -------------------------------------------------------------------------
    // DAMAGED Blueprints (Unlimited list, survives core_zero dawn rollback)
    // -------------------------------------------------------------------------

    public static void recordDamagedBlock(int x, int y, int z, String blockId, String propsJson, String siteKey, String kind) {
        if (blockId == null || blockId.isEmpty() || "minecraft:air".equals(blockId)) return;
        synchronized (CACHE_LOCK) {
            JsonArray arr = ensureRoot().getAsJsonArray("damaged_blueprints");
            for (int i = 0; i < arr.size(); i++) {
                JsonElement el = arr.get(i);
                if (el == null || !el.isJsonObject()) continue;
                JsonObject o = el.getAsJsonObject();
                if (getInt(o, "x", 0) == x && getInt(o, "y", 0) == y && getInt(o, "z", 0) == z) {
                    return;
                }
            }
            JsonObject entry = new JsonObject();
            entry.addProperty("x", x);
            entry.addProperty("y", y);
            entry.addProperty("z", z);
            entry.addProperty("id", blockId);
            if (propsJson != null && !propsJson.isEmpty()) {
                try {
                    JsonElement parsed = JsonParser.parseString(propsJson);
                    entry.add("props", parsed.isJsonObject() ? parsed.getAsJsonObject() : new JsonObject());
                } catch (Throwable ignored) {
                    entry.add("props", new JsonObject());
                }
            } else {
                entry.add("props", new JsonObject());
            }
            entry.addProperty("site", siteKey == null ? "" : siteKey);
            entry.addProperty("kind", kind == null ? "road" : kind);
            arr.add(entry);
            DIRTY.set(true);
        }
    }

    public static int getDamagedCount() {
        synchronized (CACHE_LOCK) {
            return ensureRoot().getAsJsonArray("damaged_blueprints").size();
        }
    }

    public static String getDamagedBlocksJson() {
        synchronized (CACHE_LOCK) {
            return GSON.toJson(ensureRoot().getAsJsonArray("damaged_blueprints"));
        }
    }

    public static boolean removeDamagedBlock(int x, int y, int z) {
        synchronized (CACHE_LOCK) {
            JsonArray arr = ensureRoot().getAsJsonArray("damaged_blueprints");
            for (int i = 0; i < arr.size(); i++) {
                JsonElement el = arr.get(i);
                if (el != null && el.isJsonObject()) {
                    JsonObject o = el.getAsJsonObject();
                    if (getInt(o, "x", 0) == x && getInt(o, "y", 0) == y && getInt(o, "z", 0) == z) {
                        arr.remove(i);
                        DIRTY.set(true);
                        return true;
                    }
                }
            }
            return false;
        }
    }

    public static void clearDamagedBlocks() {
        synchronized (CACHE_LOCK) {
            ensureRoot().add("damaged_blueprints", new JsonArray());
            DIRTY.set(true);
        }
    }

    public static String popNextDamagedNear(int x, int z, int radius, int limit) {
        return popNextDamagedNear(x, 64, z, radius, limit);
    }

    public static String popNextDamagedNear(int x, int y, int z, int radius, int limit) {
        return queryDamagedNearInternal(x, y, z, radius, limit, true);
    }

    public static String peekDamagedNear(int x, int y, int z, int radius, int limit) {
        return queryDamagedNearInternal(x, y, z, radius, limit, false);
    }

    private static String queryDamagedNearInternal(int x, int y, int z, int radius, int limit, boolean remove) {
        int maxCount = Math.max(1, limit);
        double rSq = (double) Math.max(1, radius) * Math.max(1, radius);
        synchronized (CACHE_LOCK) {
            JsonArray arr = ensureRoot().getAsJsonArray("damaged_blueprints");
            List<int[]> matches = new ArrayList<>();
            for (int i = 0; i < arr.size(); i++) {
                JsonElement el = arr.get(i);
                if (el == null || !el.isJsonObject()) continue;
                JsonObject o = el.getAsJsonObject();
                int bx = getInt(o, "x", 0);
                int by = getInt(o, "y", 0);
                int bz = getInt(o, "z", 0);
                double dx = bx - x;
                double dz = bz - z;
                double d2 = dx * dx + dz * dz;
                if (d2 <= rSq) {
                    int dy = Math.abs(by - y);
                    matches.add(new int[] { i, (int) Math.min(Integer.MAX_VALUE, Math.round(d2 * 4.0 + dy * dy)) });
                }
            }
            matches.sort(Comparator.comparingInt(a -> a[1]));
            int take = Math.min(maxCount, matches.size());
            JsonArray out = new JsonArray();
            List<Integer> removeIndices = new ArrayList<>(take);
            for (int i = 0; i < take; i++) {
                int idx = matches.get(i)[0];
                out.add(arr.get(idx).deepCopy());
                if (remove) removeIndices.add(idx);
            }
            if (remove && !removeIndices.isEmpty()) {
                removeIndices.sort(Collections.reverseOrder());
                for (int idx : removeIndices) {
                    arr.remove(idx);
                }
                DIRTY.set(true);
            }
            return GSON.toJson(out);
        }
    }

    public static String getDamagedCoordsForEdge(String segKey, int limit) {
        JsonArray coords = new JsonArray();
        synchronized (CACHE_LOCK) {
            JsonArray arr = ensureRoot().getAsJsonArray("damaged_blueprints");
            for (int i = 0; i < arr.size() && coords.size() < Math.max(1, limit); i++) {
                JsonElement el = arr.get(i);
                if (el == null || !el.isJsonObject()) continue;
                JsonObject o = el.getAsJsonObject();
                String site = getStr(o, "site", "");
                if (segKey == null || segKey.isEmpty() || site.equals(segKey) || site.equals("edge:" + segKey)) {
                    JsonArray pt = new JsonArray();
                    pt.add(getInt(o, "x", 0));
                    pt.add(getInt(o, "y", 0));
                    pt.add(getInt(o, "z", 0));
                    coords.add(pt);
                }
            }
        }
        return GSON.toJson(coords);
    }

    public static void syncDamagedGhostsToClients(ServerLevel level) {
        if (level == null) return;
        List<GhostEntry> allEntries = new ArrayList<>();
        synchronized (CACHE_LOCK) {
            JsonArray arr = ensureRoot().getAsJsonArray("damaged_blueprints");
            for (int i = 0; i < arr.size(); i++) {
                JsonElement el = arr.get(i);
                if (el == null || !el.isJsonObject()) continue;
                JsonObject o = el.getAsJsonObject();
                BlockPos pos = new BlockPos(getInt(o, "x", 0), getInt(o, "y", 0), getInt(o, "z", 0));
                String id = getStr(o, "id", "minecraft:polished_deepslate");
                allEntries.add(new GhostEntry(pos, id));
            }
        }
        for (ServerPlayer sp : level.players()) {
            if (sp == null || sp.isRemoved()) continue;
            if (allEntries.isEmpty()) {
                StarfallHoloNetwork.sendDamagedGhosts(sp, List.of(), 0L);
                continue;
            }
            BlockPos pp = sp.blockPosition();
            List<GhostEntry> sorted = new ArrayList<>(allEntries);
            sorted.sort(Comparator.comparingDouble(g -> g.pos().distSqr(pp)));
            if (sorted.size() > 512) {
                sorted = sorted.subList(0, 512);
            }
            long alloyCost = Math.max(1L, (sorted.size() + 5L) / 6L);
            StarfallHoloNetwork.sendDamagedGhosts(sp, sorted, alloyCost);
        }
    }

    // -------------------------------------------------------------------------
    // Player Holo Spurs
    // -------------------------------------------------------------------------

    public static boolean markEdgeSevered(String segKey, boolean severed) {
        if (segKey == null || segKey.isEmpty()) return false;
        synchronized (CACHE_LOCK) {
            JsonArray edges = ensureRoot().getAsJsonArray("edges");
            for (int i = 0; i < edges.size(); i++) {
                JsonElement el = edges.get(i);
                if (el == null || !el.isJsonObject()) continue;
                JsonObject ed = el.getAsJsonObject();
                if (segKey.equals(getStr(ed, "key", ""))) {
                    boolean prev = ed.has("severed") && ed.get("severed").getAsBoolean();
                    if (prev != severed) {
                        ed.addProperty("severed", severed);
                        DIRTY.set(true);
                    }
                    return true;
                }
            }
            return false;
        }
    }

    public static String getSpursJson() {
        synchronized (CACHE_LOCK) {
            return GSON.toJson(ensureRoot().getAsJsonArray("spurs"));
        }
    }

    public static String getSpursSummaryJson() {
        synchronized (CACHE_LOCK) {
            JsonArray src = ensureRoot().getAsJsonArray("spurs");
            JsonArray out = new JsonArray();
            for (int i = 0; i < src.size(); i++) {
                JsonElement el = src.get(i);
                if (el == null || !el.isJsonObject()) continue;
                JsonObject sp = el.getAsJsonObject();
                JsonObject s = new JsonObject();
                s.addProperty("id", getStr(sp, "id", ""));
                s.addProperty("owner", getStr(sp, "owner", ""));
                s.addProperty("progress", getInt(sp, "progress", 0));
                s.addProperty("alloy_paid", getInt(sp, "alloy_paid", 0));
                s.addProperty("anchor_edge", getStr(sp, "anchor_edge", ""));
                if (sp.has("anchor_pos")) s.add("anchor_pos", sp.get("anchor_pos").deepCopy());
                if (sp.has("control_pts")) s.add("control_pts", sp.get("control_pts").deepCopy());
                if (sp.has("samples")) s.add("samples", decimateSpurPoints(sp.get("samples"), 16));
                out.add(s);
            }
            return GSON.toJson(out);
        }
    }

    private static JsonArray decimateSpurPoints(JsonElement srcEl, int maxPts) {
        JsonArray out = new JsonArray();
        if (srcEl == null || !srcEl.isJsonArray()) return out;
        JsonArray arr = srcEl.getAsJsonArray();
        int n = arr.size();
        int step = Math.max(1, n / Math.max(2, maxPts));
        for (int i = 0; i < n; i += step) {
            appendCompactSpurPt(out, arr.get(i));
        }
        if (n > 1 && ((n - 1) % step) != 0) {
            appendCompactSpurPt(out, arr.get(n - 1));
        }
        return out;
    }

    private static void appendCompactSpurPt(JsonArray out, JsonElement el) {
        if (el == null) return;
        if (el.isJsonArray()) {
            out.add(el.deepCopy());
        } else if (el.isJsonObject()) {
            JsonObject o = el.getAsJsonObject();
            JsonArray pt = new JsonArray();
            pt.add(getInt(o, "x", 0));
            pt.add(getInt(o, "y", 64));
            pt.add(getInt(o, "z", 0));
            out.add(pt);
        }
    }

    public static boolean upsertSpur(String json) {
        if (json == null || json.isEmpty()) return false;
        try {
            JsonElement el = JsonParser.parseString(json);
            if (el == null || !el.isJsonObject()) return false;
            JsonObject spur = el.getAsJsonObject();
            String id = getStr(spur, "id", "");
            if (id.isEmpty()) {
                id = "spur_" + System.currentTimeMillis();
                spur.addProperty("id", id);
            }
            synchronized (CACHE_LOCK) {
                JsonArray arr = ensureRoot().getAsJsonArray("spurs");
                boolean replaced = false;
                for (int i = 0; i < arr.size(); i++) {
                    JsonElement cur = arr.get(i);
                    if (cur != null && cur.isJsonObject() && id.equals(getStr(cur.getAsJsonObject(), "id", ""))) {
                        arr.set(i, spur);
                        replaced = true;
                        break;
                    }
                }
                if (!replaced) {
                    arr.add(spur);
                }
                DIRTY.set(true);
            }
            return true;
        } catch (Throwable t) {
            LOGGER.warn("[StarfallWarfrontStore] upsertSpur failed", t);
            return false;
        }
    }

    public static boolean removeSpur(String spurId) {
        if (spurId == null || spurId.isEmpty()) return false;
        synchronized (CACHE_LOCK) {
            JsonArray arr = ensureRoot().getAsJsonArray("spurs");
            for (int i = 0; i < arr.size(); i++) {
                JsonElement cur = arr.get(i);
                if (cur != null && cur.isJsonObject() && spurId.equals(getStr(cur.getAsJsonObject(), "id", ""))) {
                    arr.remove(i);
                    DIRTY.set(true);
                    return true;
                }
            }
            return false;
        }
    }

    // -------------------------------------------------------------------------
    // AC4 Vault & Retaining Wall Protection Boxes
    // -------------------------------------------------------------------------

    public static void registerVaultOrRetainingBox(int minX, int minY, int minZ, int maxX, int maxY, int maxZ) {
        VaultBox vb = new VaultBox(
                Math.min(minX, maxX), Math.min(minY, maxY), Math.min(minZ, maxZ),
                Math.max(minX, maxX), Math.max(minY, maxY), Math.max(minZ, maxZ)
        );
        synchronized (CACHE_LOCK) {
            for (VaultBox existing : VAULT_BOXES) {
                if (existing.equals(vb)) return;
            }
            VAULT_BOXES.add(vb);
            JsonArray arr = ensureRoot().getAsJsonArray("vault_boxes");
            JsonObject obj = new JsonObject();
            obj.addProperty("minX", vb.minX);
            obj.addProperty("minY", vb.minY);
            obj.addProperty("minZ", vb.minZ);
            obj.addProperty("maxX", vb.maxX);
            obj.addProperty("maxY", vb.maxY);
            obj.addProperty("maxZ", vb.maxZ);
            arr.add(obj);
            DIRTY.set(true);
        }
    }

    public static void clearVaultBoxes() {
        synchronized (CACHE_LOCK) {
            VAULT_BOXES.clear();
            ensureRoot().add("vault_boxes", new JsonArray());
            DIRTY.set(true);
        }
    }

    public static boolean isVaultOrRetainingProtected(BlockPos pos) {
        if (pos == null) return false;
        return isVaultOrRetainingProtected(pos.getX(), pos.getY(), pos.getZ());
    }

    public static boolean isVaultOrRetainingProtected(int x, int y, int z) {
        for (VaultBox vb : VAULT_BOXES) {
            if (vb != null && vb.contains(x, y, z)) {
                return true;
            }
        }
        return false;
    }

    // -------------------------------------------------------------------------
    // Atomic Coop Sand Table Lock + 200-tick (10s) Global Cooldown
    // -------------------------------------------------------------------------

    public static boolean tryBeginSandTableAction(ServerPlayer player) {
        if (player == null) return false;
        synchronized (SAND_TABLE_LOCK) {
            if (!SAND_TABLE_IN_FLIGHT.compareAndSet(false, true)) {
                player.displayClientMessage(Component.literal("§e[指揮官沙盤] §f其他指揮官正在操作沙盤，請稍候再試。"), true);
                return false;
            }
            try {
                if (sandTableCooldownTicks > 0) {
                    double sec = Math.max(0.1, sandTableCooldownTicks / 20.0);
                    String holder = sandTableLockHolder.isEmpty() ? "隊友" : sandTableLockHolder;
                    player.displayClientMessage(Component.literal(
                            String.format("§e[指揮官沙盤冷卻中] §f由 §b%s §f鎖定中，請於 §e%.1f 秒§f後再操作。", holder, sec)), true);
                    return false;
                }
                sandTableLockHolder = player.getScoreboardName();
                sandTableCooldownTicks = SAND_TABLE_COOLDOWN_TICKS;
                return true;
            } finally {
                SAND_TABLE_IN_FLIGHT.set(false);
            }
        }
    }

    public static String getSandTableLockHolder() {
        return sandTableLockHolder;
    }

    public static int getSandTableCooldownTicksLeft() {
        return Math.max(0, sandTableCooldownTicks);
    }

    public static void resetSandTableCooldown() {
        synchronized (SAND_TABLE_LOCK) {
            sandTableLockHolder = "";
            sandTableCooldownTicks = 0;
            SAND_TABLE_IN_FLIGHT.set(false);
        }
    }

    // -------------------------------------------------------------------------
    // Player Vehicle Tracking Across Unloaded Chunks
    // -------------------------------------------------------------------------

    public static void registerPlayerVehicle(String uuid, double x, double y, double z, String type, String dim) {
        if (uuid == null || uuid.isEmpty()) return;
        synchronized (CACHE_LOCK) {
            JsonObject map = ensureRoot().getAsJsonObject("tracked_vehicles");
            JsonObject v = new JsonObject();
            v.addProperty("uuid", uuid);
            v.addProperty("x", Math.round(x * 100.0) / 100.0);
            v.addProperty("y", Math.round(y * 100.0) / 100.0);
            v.addProperty("z", Math.round(z * 100.0) / 100.0);
            v.addProperty("type", type == null ? "" : type);
            v.addProperty("dim", dim == null ? "minecraft:overworld" : dim);
            map.add(uuid, v);
            DIRTY.set(true);
        }
    }

    public static void unregisterPlayerVehicle(String uuid) {
        if (uuid == null || uuid.isEmpty()) return;
        synchronized (CACHE_LOCK) {
            JsonObject map = ensureRoot().getAsJsonObject("tracked_vehicles");
            if (map.has(uuid)) {
                map.remove(uuid);
                DIRTY.set(true);
            }
        }
    }

    public static String getTrackedVehicle(String uuid) {
        if (uuid == null || uuid.isEmpty()) return "";
        synchronized (CACHE_LOCK) {
            JsonObject map = ensureRoot().getAsJsonObject("tracked_vehicles");
            if (map.has(uuid) && map.get(uuid).isJsonObject()) {
                return GSON.toJson(map.getAsJsonObject(uuid));
            }
            return "";
        }
    }

    public static String getTrackedVehiclesJson() {
        synchronized (CACHE_LOCK) {
            JsonObject map = ensureRoot().getAsJsonObject("tracked_vehicles");
            JsonArray arr = new JsonArray();
            for (Map.Entry<String, JsonElement> e : map.entrySet()) {
                if (e.getValue() != null && e.getValue().isJsonObject()) {
                    arr.add(e.getValue());
                }
            }
            return GSON.toJson(arr);
        }
    }

    // -------------------------------------------------------------------------
    // Sand Table Radar & Contour Network Sync Builders
    // -------------------------------------------------------------------------

    public static String buildSandTableRadarJson(MinecraftServer server) {
        JsonObject radar = new JsonObject();
        int maxNodeTier = 1;
        synchronized (CACHE_LOCK) {
            JsonObject root = ensureRoot();

            // Compact nodes
            JsonArray outNodes = new JsonArray();
            for (JsonElement el : root.getAsJsonArray("nodes")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject nd = el.getAsJsonObject();
                JsonObject c = new JsonObject();
                int nodeTier = Math.max(1, getInt(nd, "tier", 1));
                int mainLv = getInt(nd, "main_lv", 0);
                String owner = getStr(nd, "owner", "neutral");
                if ("friendly".equals(owner) || mainLv > 0) {
                    maxNodeTier = Math.max(maxNodeTier, Math.max(nodeTier, mainLv));
                }
                c.addProperty("idx", getInt(nd, "idx", 0));
                c.addProperty("code", getStr(nd, "code", ""));
                c.addProperty("name", getStr(nd, "name", ""));
                c.addProperty("lane", getStr(nd, "lane", "center"));
                c.addProperty("is_mining", nd.has("is_mining") && nd.get("is_mining").getAsBoolean());
                c.addProperty("crate_tier", getInt(nd, "crate_tier", 1));
                c.addProperty("x", getInt(nd, "x", 0));
                c.addProperty("y", getInt(nd, "y", 64));
                c.addProperty("z", getInt(nd, "z", 0));
                c.addProperty("terrain_mode", getStr(nd, "terrain_mode", "plains"));
                c.addProperty("owner", owner);
                c.addProperty("tier", nodeTier);
                c.addProperty("main_lv", mainLv);
                c.addProperty("ruin_lv0", nd.has("ruin_lv0") && nd.get("ruin_lv0").getAsBoolean());
                outNodes.add(c);
            }
            radar.add("nodes", outNodes);

            // Compact edges with decimated polylines so even 26-node full map fits well under 65536 chars
            JsonArray outEdges = new JsonArray();
            for (JsonElement el : root.getAsJsonArray("edges")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject ed = el.getAsJsonObject();
                JsonObject ce = new JsonObject();
                ce.addProperty("key", getStr(ed, "key", ""));
                ce.addProperty("a", getStr(ed, "a", ""));
                ce.addProperty("b", getStr(ed, "b", ""));
                ce.addProperty("lane", getStr(ed, "lane", "center"));
                ce.addProperty("lv", getInt(ed, "lv", 1));
                ce.addProperty("hp", getInt(ed, "hp", 100));
                ce.addProperty("severed", ed.has("severed") && ed.get("severed").getAsBoolean());
                ce.addProperty("has_bridge", ed.has("has_bridge") && ed.get("has_bridge").getAsBoolean());
                ce.addProperty("has_tunnel", ed.has("has_tunnel") && ed.get("has_tunnel").getAsBoolean());

                JsonArray pts = new JsonArray();
                if (ed.has("samples") && ed.get("samples").isJsonArray()) {
                    JsonArray samples = ed.getAsJsonArray("samples");
                    int n = samples.size();
                    int step = Math.max(1, n / 12);
                    for (int i = 0; i < n; i += step) {
                        appendCompactSample(pts, samples.get(i));
                    }
                    if (n > 1 && ((n - 1) % step) != 0) {
                        appendCompactSample(pts, samples.get(n - 1));
                    }
                }
                ce.add("pts", pts);
                outEdges.add(ce);
            }
            radar.add("edges", outEdges);

            // Roundabouts & POIs
            radar.add("roundabouts", root.getAsJsonArray("roundabouts").deepCopy());
            radar.add("pois", root.getAsJsonArray("pois").deepCopy());

            // Compact damagedCoords [[x,y,z], ...] up to 256 entries
            JsonArray dmgArr = root.getAsJsonArray("damaged_blueprints");
            JsonArray dmgCoords = new JsonArray();
            for (int i = 0; i < dmgArr.size() && dmgCoords.size() < 256; i++) {
                JsonElement el = dmgArr.get(i);
                if (el == null || !el.isJsonObject()) continue;
                JsonObject d = el.getAsJsonObject();
                JsonArray pt = new JsonArray();
                pt.add(getInt(d, "x", 0));
                pt.add(getInt(d, "y", 0));
                pt.add(getInt(d, "z", 0));
                String site = getStr(d, "site", "");
                if (!site.isEmpty()) pt.add(site);
                dmgCoords.add(pt);
            }
            radar.add("damagedCoords", dmgCoords);
            radar.addProperty("damagedTotal", dmgArr.size());

            // Compact spurs (supports both control_pts and samples)
            JsonArray outSpurs = new JsonArray();
            for (JsonElement el : root.getAsJsonArray("spurs")) {
                if (el == null || !el.isJsonObject()) continue;
                JsonObject sp = el.getAsJsonObject();
                JsonObject cs = new JsonObject();
                cs.addProperty("id", getStr(sp, "id", ""));
                cs.addProperty("owner", getStr(sp, "owner", ""));
                cs.addProperty("progress", getInt(sp, "progress", 0));
                if (sp.has("control_pts") && sp.get("control_pts").isJsonArray()) {
                    cs.add("control_pts", sp.get("control_pts").deepCopy());
                }
                if (sp.has("samples") && sp.get("samples").isJsonArray()) {
                    cs.add("samples", decimateSpurPoints(sp.get("samples"), 16));
                }
                outSpurs.add(cs);
            }
            radar.add("spurs", outSpurs);
        }

        // Convoys, threatTier, and citadelShieldUnlocked from KubeJS persistentData if present
        JsonArray convoysOut = new JsonArray();
        int threatTier = Math.max(1, maxNodeTier);
        boolean citadelShieldUnlocked = false;
        if (server != null) {
            CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(server);
            if (pdata != null) {
                int pThreat = pdata.getInt("sb_threat_tier");
                if (pThreat > 0) {
                    threatTier = pThreat;
                } else {
                    int wallLv = Math.max(1, pdata.getInt("sb_wall_lv"));
                    threatTier = Math.max(threatTier, Math.min(5, wallLv));
                }
                citadelShieldUnlocked = pdata.getBoolean("sb_citadel_link_unlocked");
                String rawConvoys = pdata.getString("sb_convoys_json");
                if (rawConvoys == null || rawConvoys.isEmpty()) {
                    rawConvoys = pdata.getString("sb_convoy_state_json");
                }
                if (rawConvoys != null && !rawConvoys.isEmpty()) {
                    try {
                        JsonElement cel = JsonParser.parseString(rawConvoys);
                        if (cel != null && cel.isJsonArray()) {
                            convoysOut = cel.getAsJsonArray();
                        } else if (cel != null && cel.isJsonObject() && cel.getAsJsonObject().has("convoys")) {
                            JsonElement inner = cel.getAsJsonObject().get("convoys");
                            if (inner != null && inner.isJsonArray()) convoysOut = inner.getAsJsonArray();
                        }
                    } catch (Throwable ignored) {
                    }
                }
            }
        }
        radar.addProperty("threatTier", threatTier);
        radar.addProperty("citadelShieldUnlocked", citadelShieldUnlocked);
        radar.add("convoys", convoysOut);

        String json = GSON.toJson(radar);
        if (json.length() > 65000) {
            radar.add("damagedCoords", new JsonArray());
            json = GSON.toJson(radar);
        }
        if (json.length() > 65000) {
            radar.add("convoys", new JsonArray());
            json = GSON.toJson(radar);
        }
        if (json.length() > 65000) {
            radar.add("spurs", new JsonArray());
            json = GSON.toJson(radar);
        }
        if (json.length() > 65000 && radar.has("edges") && radar.get("edges").isJsonArray()) {
            JsonArray edges = radar.getAsJsonArray("edges");
            for (JsonElement el : edges) {
                if (el != null && el.isJsonObject()) {
                    JsonObject ed = el.getAsJsonObject();
                    if (ed.has("pts") && ed.get("pts").isJsonArray()) {
                        JsonArray pts = ed.getAsJsonArray("pts");
                        if (pts.size() > 2) {
                            JsonArray slim = new JsonArray();
                            slim.add(pts.get(0));
                            slim.add(pts.get(pts.size() - 1));
                            ed.add("pts", slim);
                        }
                    }
                }
            }
            json = GSON.toJson(radar);
        }
        if (json.length() > 65000) {
            radar.add("pois", new JsonArray());
            radar.add("roundabouts", new JsonArray());
            json = GSON.toJson(radar);
        }
        if (json.length() > 65000 && radar.has("edges") && radar.get("edges").isJsonArray()) {
            for (JsonElement el : radar.getAsJsonArray("edges")) {
                if (el != null && el.isJsonObject()) {
                    el.getAsJsonObject().add("pts", new JsonArray());
                }
            }
            json = GSON.toJson(radar);
        }
        return json;
    }

    private static void appendCompactSample(JsonArray pts, JsonElement el) {
        if (el == null || !el.isJsonObject()) return;
        JsonObject s = el.getAsJsonObject();
        JsonArray pt = new JsonArray();
        pt.add(getInt(s, "x", 0));
        pt.add(getInt(s, "z", 0));
        boolean bridge = s.has("bridge") && s.get("bridge").getAsBoolean();
        boolean tunnel = s.has("tunnel") && s.get("tunnel").getAsBoolean();
        pt.add(tunnel ? 2 : (bridge ? 1 : 0));
        pts.add(pt);
    }

    public static void syncSandTableToPlayer(ServerPlayer sp) {
        if (sp == null || sp.isRemoved()) return;
        MinecraftServer srv = sp.getServer();
        int phase = getPhase();
        String scale = getScale();
        String diff = getDifficulty();
        String hqMode = getHqMode();
        int[] hq = getHqPos();
        int[] cit = getCitadelPos();
        int hqX = hq != null ? hq[0] : 0;
        int hqY = hq != null ? hq[1] : 64;
        int hqZ = hq != null ? hq[2] : 0;
        int citX = cit != null ? cit[0] : 0;
        int citZ = cit != null ? cit[2] : 0;
        String radarJson = buildSandTableRadarJson(srv);
        StarfallHoloNetwork.sendSandTableState(
                sp, phase, scale, diff, hqMode, hqX, hqY, hqZ, citX, citZ,
                getSandTableLockHolder(), getSandTableCooldownTicksLeft(), radarJson
        );
    }

    public static void broadcastSandTableState(ServerLevel level) {
        if (level == null) return;
        for (ServerPlayer sp : level.players()) {
            syncSandTableToPlayer(sp);
        }
    }

    public static void syncContourToPlayer(ServerPlayer sp) {
        if (sp == null || sp.isRemoved()) return;
        int x0, z0, step, yMin, yMax, seaLevel;
        byte[] gz;
        synchronized (CACHE_LOCK) {
            JsonObject c = ensureRoot().getAsJsonObject("contour_80x80");
            String b64 = getStr(c, "gzip_b64", "");
            if (b64.isEmpty()) return;
            x0 = getInt(c, "x0", -560);
            z0 = getInt(c, "z0", -560);
            step = Math.max(1, getInt(c, "step", 14));
            yMin = getInt(c, "y_min", 32);
            yMax = getInt(c, "y_max", 180);
            seaLevel = getInt(c, "sea_level", 63);
            try {
                gz = Base64.getDecoder().decode(b64);
            } catch (IllegalArgumentException ex) {
                return;
            }
        }
        if (gz.length > 0 && gz.length < 4096) {
            StarfallHoloNetwork.sendContourGrid(sp, campaignEpoch, x0, z0, step, 80, 80, yMin, yMax, seaLevel, gz);
        }
    }

    public static void broadcastContourGrid(ServerLevel level) {
        if (level == null) return;
        for (ServerPlayer sp : level.players()) {
            syncContourToPlayer(sp);
        }
    }

    // -------------------------------------------------------------------------
    // JSON Helpers
    // -------------------------------------------------------------------------

    private static String getStr(JsonObject o, String k, String def) {
        if (o == null || !o.has(k) || o.get(k).isJsonNull()) return def;
        try {
            return o.get(k).getAsString();
        } catch (Throwable ignored) {
            return def;
        }
    }

    private static int getInt(JsonObject o, String k, int def) {
        if (o == null || !o.has(k) || o.get(k).isJsonNull()) return def;
        try {
            return o.get(k).getAsInt();
        } catch (Throwable ignored) {
            return def;
        }
    }

    private static double getDouble(JsonObject o, String k, double def) {
        if (o == null || !o.has(k) || o.get(k).isJsonNull()) return def;
        try {
            return o.get(k).getAsDouble();
        } catch (Throwable ignored) {
            return def;
        }
    }
}
