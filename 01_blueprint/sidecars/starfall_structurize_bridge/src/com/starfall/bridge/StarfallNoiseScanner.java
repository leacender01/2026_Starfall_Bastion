package com.starfall.bridge;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.QuartPos;
import net.minecraft.server.level.ServerChunkCache;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.FluidTags;
import net.minecraft.world.level.NoiseColumn;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.level.levelgen.RandomState;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.zip.GZIPOutputStream;

/**
 * Pure-noise ChunkGenerator terrain scanner (zero chunk generation):
 * - Detects dry / water / ice / lava using OCEAN_FLOOR_WG vs WORLD_SURFACE_WG + conditional NoiseColumn probe
 * - Generates 80x80 contour grid & GZIP payload strictly < 4096 bytes (with 2m/4m fallback quantization if > 3800B)
 * - Fast 5x5 slope variance candidate scoring & plains/mountain/sea classification for KubeJS M3/M4
 */
public final class StarfallNoiseScanner {
    private static final Gson GSON = new GsonBuilder().disableHtmlEscaping().create();

    public static final int SURFACE_DRY = 0;
    public static final int SURFACE_WATER = 1;
    public static final int SURFACE_ICE = 2;
    public static final int SURFACE_LAVA = 3;

    public static final int GRID_SIZE = 80;
    public static final int GZIP_SOFT_THRESHOLD = 3800;
    public static final int GZIP_HARD_LIMIT = 4096;
    public static final int MAX_COLUMN_CACHE_SIZE = 131072;

    private record CachedContour(
            long worldSeed,
            String dimId,
            int centerX,
            int centerZ,
            int step,
            int x0,
            int z0,
            int yMin,
            int yMax,
            int seaLevel,
            byte[] gzipBytes,
            String resultJson
    ) {
    }

    private static final int WORKER_THREADS = Math.min(8, Math.max(2, Runtime.getRuntime().availableProcessors() - 1));
    private static final ExecutorService NOISE_POOL = Executors.newFixedThreadPool(WORKER_THREADS, r -> {
        Thread t = new Thread(r, "StarfallNoiseScanner-Worker");
        t.setDaemon(true);
        return t;
    });

    private static final ConcurrentHashMap<Long, ColumnSample> COLUMN_CACHE = new ConcurrentHashMap<>(16384);
    private static final Object CACHE_RESET_LOCK = new Object();
    private static volatile long cachedWorldSeed = Long.MIN_VALUE;
    private static volatile String cachedDimId = "";
    private static volatile CachedContour lastContour = null;

    public record ColumnSample(int oceanFloorY, int worldSurfaceY, int surfaceKind, int waterTopY, int seaLevel) {
        public String toJson() {
            JsonObject o = new JsonObject();
            o.addProperty("oceanFloorY", oceanFloorY);
            o.addProperty("worldSurfaceY", worldSurfaceY);
            o.addProperty("surfaceKind", surfaceKind);
            o.addProperty("waterTopY", waterTopY);
            o.addProperty("seaLevel", seaLevel);
            return o.toString();
        }
    }

    public record SiteScore(
            int x,
            int y,
            int z,
            double dist,
            int variance,
            int minY,
            int maxY,
            double waterRatio,
            int surfaceKind,
            String mode,
            double score
    ) {
        public JsonObject toJsonObj() {
            JsonObject o = new JsonObject();
            o.addProperty("x", x);
            o.addProperty("y", y);
            o.addProperty("z", z);
            o.addProperty("dist", Math.round(dist * 10.0) / 10.0);
            o.addProperty("variance", variance);
            o.addProperty("minY", minY);
            o.addProperty("maxY", maxY);
            o.addProperty("waterRatio", Math.round(waterRatio * 1000.0) / 1000.0);
            o.addProperty("surfaceKind", surfaceKind);
            o.addProperty("mode", mode);
            o.addProperty("score", Math.round(score * 100.0) / 100.0);
            return o;
        }
    }

    private StarfallNoiseScanner() {
    }

    private static long packXZ(int x, int z) {
        return (((long) x) << 32) | (z & 0xFFFFFFFFL);
    }

    private static void ensureCacheValid(ServerLevel level) {
        if (level == null) return;
        long seed = level.getSeed();
        String dim = level.dimension().location().toString();
        if (seed != cachedWorldSeed || !dim.equals(cachedDimId) || COLUMN_CACHE.size() >= MAX_COLUMN_CACHE_SIZE) {
            synchronized (CACHE_RESET_LOCK) {
                if (seed != cachedWorldSeed || !dim.equals(cachedDimId)) {
                    COLUMN_CACHE.clear();
                    lastContour = null;
                    cachedWorldSeed = seed;
                    cachedDimId = dim;
                } else if (COLUMN_CACHE.size() >= MAX_COLUMN_CACHE_SIZE) {
                    COLUMN_CACHE.clear();
                }
            }
        }
    }

    public static void clearCache() {
        synchronized (CACHE_RESET_LOCK) {
            COLUMN_CACHE.clear();
            lastContour = null;
            cachedWorldSeed = Long.MIN_VALUE;
            cachedDimId = "";
        }
    }

    public static int getCacheSize() {
        return COLUMN_CACHE.size();
    }

    public static ColumnSample sampleColumn(ServerLevel level, int x, int z) {
        if (level == null) {
            return new ColumnSample(64, 64, SURFACE_DRY, -999, 63);
        }
        ensureCacheValid(level);
        long key = packXZ(x, z);
        ColumnSample cached = COLUMN_CACHE.get(key);
        if (cached != null) {
            return cached;
        }
        ColumnSample computed = computeColumnSample(level, x, z);
        COLUMN_CACHE.putIfAbsent(key, computed);
        return computed;
    }

    private static ColumnSample computeColumnSample(ServerLevel level, int x, int z) {
        ServerChunkCache chunkSource = level.getChunkSource();
        ChunkGenerator gen = chunkSource.getGenerator();
        RandomState rs = chunkSource.randomState();
        int seaLevel = gen.getSeaLevel();
        int minY = level.getMinBuildHeight();
        int maxY = level.getMaxBuildHeight();

        NoiseColumn col = gen.getBaseColumn(x, z, level, rs);
        int oceanFloorY = minY;
        int worldSurfaceY = minY;

        if (col != null) {
            var worldPred = Heightmap.Types.WORLD_SURFACE_WG.isOpaque();
            var oceanPred = Heightmap.Types.OCEAN_FLOOR_WG.isOpaque();
            boolean foundWorld = false;
            boolean foundOcean = false;
            for (int y = maxY - 1; y >= minY; y--) {
                BlockState bs = col.getBlock(y);
                if (bs == null || bs.isAir()) continue;
                if (!foundWorld && worldPred.test(bs)) {
                    worldSurfaceY = y + 1;
                    foundWorld = true;
                }
                if (!foundOcean && oceanPred.test(bs)) {
                    oceanFloorY = y + 1;
                    foundOcean = true;
                    break;
                }
            }
        } else {
            oceanFloorY = gen.getFirstFreeHeight(x, z, Heightmap.Types.OCEAN_FLOOR_WG, level, rs);
            worldSurfaceY = gen.getFirstFreeHeight(x, z, Heightmap.Types.WORLD_SURFACE_WG, level, rs);
        }

        int surfaceKind = SURFACE_DRY;
        int waterTopY = -999;

        if (worldSurfaceY != oceanFloorY || worldSurfaceY <= seaLevel + 1) {
            if (col == null) {
                col = gen.getBaseColumn(x, z, level, rs);
            }
            if (col != null) {
                int yStart = Math.max(minY, Math.min(seaLevel - 1, worldSurfaceY - 1));
                int yEnd = Math.min(maxY - 1, Math.max(seaLevel, worldSurfaceY));
                boolean hasWater = false;
                boolean hasIce = false;
                boolean hasLava = false;
                int highestFluidY = oceanFloorY;

                for (int y = yStart; y <= yEnd; y++) {
                    BlockState bs = col.getBlock(y);
                    if (bs == null || bs.isAir()) continue;
                    if (bs.is(Blocks.LAVA) || bs.getFluidState().is(FluidTags.LAVA)) {
                        hasLava = true;
                        highestFluidY = Math.max(highestFluidY, y + 1);
                    } else if (bs.is(Blocks.ICE) || bs.is(Blocks.PACKED_ICE) || bs.is(Blocks.BLUE_ICE) || bs.is(Blocks.FROSTED_ICE)) {
                        hasIce = true;
                        highestFluidY = Math.max(highestFluidY, y + 1);
                    } else if (bs.is(Blocks.WATER) || bs.getFluidState().is(FluidTags.WATER)) {
                        hasWater = true;
                        highestFluidY = Math.max(highestFluidY, y + 1);
                    }
                }

                if (hasLava) {
                    surfaceKind = SURFACE_LAVA;
                    waterTopY = Math.max(highestFluidY, seaLevel);
                } else if (hasIce) {
                    surfaceKind = SURFACE_ICE;
                    waterTopY = Math.max(highestFluidY, seaLevel);
                } else if (hasWater || worldSurfaceY > oceanFloorY) {
                    surfaceKind = SURFACE_WATER;
                    waterTopY = Math.max(highestFluidY, Math.max(worldSurfaceY, seaLevel));
                }
            } else if (worldSurfaceY > oceanFloorY) {
                surfaceKind = SURFACE_WATER;
                waterTopY = Math.max(worldSurfaceY, seaLevel);
            }
        }

        return new ColumnSample(oceanFloorY, worldSurfaceY, surfaceKind, waterTopY, seaLevel);
    }

    public static int prefetchColumns(ServerLevel level, int[] xs, int[] zs) {
        if (level == null || xs == null || zs == null) return 0;
        int n = Math.min(xs.length, zs.length);
        if (n <= 0) return 0;
        ensureCacheValid(level);

        long[] missingKeys = new long[n];
        int missingCount = 0;
        Set<Long> seen = new HashSet<>(Math.max(16, n));
        for (int i = 0; i < n; i++) {
            long key = packXZ(xs[i], zs[i]);
            if (seen.add(key) && !COLUMN_CACHE.containsKey(key)) {
                missingKeys[missingCount++] = key;
            }
        }
        return prefetchMissingKeys(level, missingKeys, missingCount);
    }

    public static int prefetchColumns(ServerLevel level, List<?> xs, List<?> zs) {
        if (level == null || xs == null || zs == null) return 0;
        int n = Math.min(xs.size(), zs.size());
        if (n <= 0) return 0;
        int[] ax = new int[n];
        int[] az = new int[n];
        for (int i = 0; i < n; i++) {
            Object ox = xs.get(i);
            Object oz = zs.get(i);
            ax[i] = (ox instanceof Number nx) ? (int) Math.round(nx.doubleValue()) : 0;
            az[i] = (oz instanceof Number nz) ? (int) Math.round(nz.doubleValue()) : 0;
        }
        return prefetchColumns(level, ax, az);
    }

    public static int prefetchColumnsFlat(ServerLevel level, int[] xzPairs) {
        if (level == null || xzPairs == null || xzPairs.length < 2) return 0;
        int n = xzPairs.length >> 1;
        int[] ax = new int[n];
        int[] az = new int[n];
        for (int i = 0; i < n; i++) {
            ax[i] = xzPairs[i << 1];
            az[i] = xzPairs[(i << 1) | 1];
        }
        return prefetchColumns(level, ax, az);
    }

    public static int prefetchColumnsCsv(ServerLevel level, String xzCsv) {
        if (level == null || xzCsv == null || xzCsv.isEmpty()) return 0;
        String[] parts = xzCsv.split(";");
        int[] ax = new int[parts.length];
        int[] az = new int[parts.length];
        int cnt = 0;
        for (String part : parts) {
            if (part == null || part.isEmpty()) continue;
            int comma = part.indexOf(',');
            if (comma <= 0) continue;
            try {
                ax[cnt] = Integer.parseInt(part.substring(0, comma).trim());
                az[cnt] = Integer.parseInt(part.substring(comma + 1).trim());
                cnt++;
            } catch (NumberFormatException ignored) {
            }
        }
        if (cnt == 0) return 0;
        ensureCacheValid(level);
        long[] missingKeys = new long[cnt];
        int missingCount = 0;
        Set<Long> seen = new HashSet<>(Math.max(16, cnt));
        for (int i = 0; i < cnt; i++) {
            long key = packXZ(ax[i], az[i]);
            if (seen.add(key) && !COLUMN_CACHE.containsKey(key)) {
                missingKeys[missingCount++] = key;
            }
        }
        return prefetchMissingKeys(level, missingKeys, missingCount);
    }

    private static int prefetchMissingKeys(ServerLevel level, long[] missingKeys, int missingCount) {
        if (missingCount <= 0) return 0;
        if (COLUMN_CACHE.size() + missingCount >= MAX_COLUMN_CACHE_SIZE) {
            synchronized (CACHE_RESET_LOCK) {
                if (COLUMN_CACHE.size() + missingCount >= MAX_COLUMN_CACHE_SIZE) {
                    COLUMN_CACHE.clear();
                }
            }
        }
        if (missingCount < 16 || WORKER_THREADS <= 1) {
            for (int i = 0; i < missingCount; i++) {
                long key = missingKeys[i];
                if (!COLUMN_CACHE.containsKey(key)) {
                    int wx = (int) (key >> 32);
                    int wz = (int) key;
                    COLUMN_CACHE.putIfAbsent(key, computeColumnSample(level, wx, wz));
                }
            }
            return missingCount;
        }

        int threads = Math.min(WORKER_THREADS, missingCount);
        int chunkSize = (missingCount + threads - 1) / threads;
        List<Future<Boolean>> futures = new ArrayList<>(threads);
        for (int t = 0; t < threads; t++) {
            final int start = t * chunkSize;
            final int end = Math.min(missingCount, start + chunkSize);
            if (start >= end) break;
            futures.add(NOISE_POOL.submit((Callable<Boolean>) () -> {
                for (int i = start; i < end; i++) {
                    long key = missingKeys[i];
                    if (COLUMN_CACHE.containsKey(key)) continue;
                    int wx = (int) (key >> 32);
                    int wz = (int) key;
                    ColumnSample computed = computeColumnSample(level, wx, wz);
                    COLUMN_CACHE.putIfAbsent(key, computed);
                }
                return Boolean.TRUE;
            }));
        }

        boolean anyFailed = false;
        for (Future<Boolean> f : futures) {
            try {
                if (!Boolean.TRUE.equals(f.get())) {
                    anyFailed = true;
                }
            } catch (Throwable t) {
                anyFailed = true;
            }
        }
        if (anyFailed) {
            for (int i = 0; i < missingCount; i++) {
                long key = missingKeys[i];
                if (!COLUMN_CACHE.containsKey(key)) {
                    int wx = (int) (key >> 32);
                    int wz = (int) key;
                    COLUMN_CACHE.putIfAbsent(key, computeColumnSample(level, wx, wz));
                }
            }
        }
        return missingCount;
    }

    public static String sampleColumnJson(ServerLevel level, int x, int z) {
        return sampleColumn(level, x, z).toJson();
    }

    public static String scanContourGrid(ServerLevel level, int centerX, int centerZ, int stepBlocks) {
        int step = Math.max(4, Math.min(48, stepBlocks));
        int x0 = centerX - (GRID_SIZE / 2) * step;
        int z0 = centerZ - (GRID_SIZE / 2) * step;

        if (level == null) {
            return "{\"x0\":" + x0 + ",\"z0\":" + z0 + ",\"step\":" + step + ",\"gzipBytes\":0}";
        }

        ensureCacheValid(level);
        long seed = level.getSeed();
        String dim = level.dimension().location().toString();
        CachedContour cached = lastContour;
        if (cached != null
                && cached.worldSeed() == seed
                && cached.dimId().equals(dim)
                && cached.centerX() == centerX
                && cached.centerZ() == centerZ
                && cached.step() == step) {
            StarfallWarfrontStore.setContourGridData(
                    cached.x0(), cached.z0(), cached.step(),
                    cached.yMin(), cached.yMax(), cached.seaLevel(), cached.gzipBytes());
            return cached.resultJson();
        }

        ServerChunkCache chunkSource = level.getChunkSource();
        ChunkGenerator gen = chunkSource.getGenerator();
        int seaLevel = gen.getSeaLevel();

        int total = GRID_SIZE * GRID_SIZE;
        int[] gridXs = new int[total];
        int[] gridZs = new int[total];
        for (int gz = 0; gz < GRID_SIZE; gz++) {
            int wz = z0 + gz * step;
            for (int gx = 0; gx < GRID_SIZE; gx++) {
                int idx = gz * GRID_SIZE + gx;
                gridXs[idx] = x0 + gx * step;
                gridZs[idx] = wz;
            }
        }
        prefetchColumns(level, gridXs, gridZs);

        int[] heights = new int[total];
        byte[] kinds = new byte[total];
        int yMin = Integer.MAX_VALUE;
        int yMax = Integer.MIN_VALUE;

        for (int idx = 0; idx < total; idx++) {
            ColumnSample cs = sampleColumn(level, gridXs[idx], gridZs[idx]);
            int kind = cs.surfaceKind();
            int displayY = (kind != SURFACE_DRY)
                    ? Math.max(cs.oceanFloorY(), Math.max(cs.worldSurfaceY(), Math.max(cs.waterTopY(), cs.seaLevel())))
                    : cs.oceanFloorY();
            heights[idx] = displayY;
            kinds[idx] = (byte) kind;
            if (displayY < yMin) yMin = displayY;
            if (displayY > yMax) yMax = displayY;
        }

        if (yMin == Integer.MAX_VALUE) {
            yMin = 32;
            yMax = 128;
        }

        byte[] gz = compressContourGrid(heights, kinds, yMin, yMax);
        StarfallWarfrontStore.setContourGridData(x0, z0, step, yMin, yMax, seaLevel, gz);

        JsonObject out = new JsonObject();
        out.addProperty("x0", x0);
        out.addProperty("z0", z0);
        out.addProperty("step", step);
        out.addProperty("width", GRID_SIZE);
        out.addProperty("height", GRID_SIZE);
        out.addProperty("yMin", yMin);
        out.addProperty("yMax", yMax);
        out.addProperty("seaLevel", seaLevel);
        out.addProperty("gzipBytes", gz.length);
        out.addProperty("gzip_b64", Base64.getEncoder().encodeToString(gz));
        String json = GSON.toJson(out);
        lastContour = new CachedContour(seed, dim, centerX, centerZ, step, x0, z0, yMin, yMax, seaLevel, gz, json);
        return json;
    }

    public static String scanAndBroadcastContour(ServerLevel level, int centerX, int centerZ, int stepBlocks) {
        String json = scanContourGrid(level, centerX, centerZ, stepBlocks);
        if (level != null) {
            StarfallWarfrontStore.broadcastContourGrid(level);
        }
        return json;
    }

    public static byte[] compressContourGrid(int[] heights, byte[] kinds, int yMin, int yMax) {
        int span = Math.max(1, yMax - yMin);
        int startStep = span > 255 ? 2 : 1;
        // Try full 80x80 (stride=1), mode 0 (8-bit height + 4-bit kind nibbles)
        byte[] gz = packAndGzip(heights, kinds, yMin, yMax, startStep, 0, 0);
        if (gz.length > GZIP_SOFT_THRESHOLD && startStep < 2) {
            gz = packAndGzip(heights, kinds, yMin, yMax, 2, 0, 0);
        }
        if (gz.length >= 3950) {
            // Try full 80x80 (stride=1), mode 1 (4-bit height + 4-bit kind packed 1 byte/cell = 6402B raw)
            int q4Step = Math.max(1, (span + 14) / 15);
            gz = packAndGzip(heights, kinds, yMin, yMax, q4Step, 0, 1);
        }
        if (gz.length >= 3950) {
            // Downsample 2x2 -> 40x40, mode 0 (2402B raw)
            gz = packAndGzip(heights, kinds, yMin, yMax, Math.max(1, span > 255 ? 2 : 1), 1, 0);
        }
        if (gz.length >= 3950) {
            // Downsample 2x2 -> 40x40, mode 1 (1602B raw)
            int q4Step = Math.max(1, (span + 14) / 15);
            gz = packAndGzip(heights, kinds, yMin, yMax, q4Step, 1, 1);
        }
        if (gz.length >= 3950) {
            // Downsample 4x4 -> 20x20, mode 0 (602B raw -> guaranteed < 4096B even on pure white noise)
            gz = packAndGzip(heights, kinds, yMin, yMax, Math.max(1, span > 255 ? 2 : 1), 2, 0);
        }
        if (gz.length >= 3950) {
            // Downsample 4x4 -> 20x20, mode 1 (402B raw)
            int q4Step = Math.max(1, (span + 14) / 15);
            gz = packAndGzip(heights, kinds, yMin, yMax, q4Step, 2, 1);
        }
        return gz;
    }

    /**
     * Header format (2 bytes):
     *   raw[0] = flags: ((strideShift & 0x03) << 4) | (mode & 0x0F)
     *            strideShift: 0->1 (80x80), 1->2 (40x40), 2->4 (20x20)
     *            mode: 0 = 8-bit height + 4-bit kind nibbles; 1 = 4-bit height + 4-bit kind packed 1B/cell
     *   raw[1] = qStep (1..255)
     */
    private static byte[] packAndGzip(int[] heights, byte[] kinds, int yMin, int yMax, int qStep, int strideShift, int mode) {
        int stride = 1 << (strideShift & 0x03);
        int sw = (GRID_SIZE + stride - 1) / stride;
        int sh = (GRID_SIZE + stride - 1) / stride;
        int count = sw * sh;
        int safeQ = Math.max(1, Math.min(255, qStep));

        byte[] raw;
        if (mode == 1) {
            raw = new byte[2 + count];
            raw[0] = (byte) (((strideShift & 0x03) << 4) | 1);
            raw[1] = (byte) safeQ;
            for (int sz = 0; sz < sh; sz++) {
                int gz = Math.min(GRID_SIZE - 1, sz * stride);
                for (int sx = 0; sx < sw; sx++) {
                    int gx = Math.min(GRID_SIZE - 1, sx * stride);
                    int srcIdx = gz * GRID_SIZE + gx;
                    int q4 = Math.max(0, Math.min(15, (heights[srcIdx] - yMin) / safeQ));
                    int k4 = kinds[srcIdx] & 0x0F;
                    raw[2 + sz * sw + sx] = (byte) ((q4 << 4) | k4);
                }
            }
        } else {
            int nibbleBytes = (count + 1) / 2;
            raw = new byte[2 + count + nibbleBytes];
            raw[0] = (byte) ((strideShift & 0x03) << 4);
            raw[1] = (byte) safeQ;
            for (int sz = 0; sz < sh; sz++) {
                int gz = Math.min(GRID_SIZE - 1, sz * stride);
                for (int sx = 0; sx < sw; sx++) {
                    int gx = Math.min(GRID_SIZE - 1, sx * stride);
                    int dstIdx = sz * sw + sx;
                    int srcIdx = gz * GRID_SIZE + gx;
                    int q = Math.max(0, Math.min(255, (heights[srcIdx] - yMin) / safeQ));
                    raw[2 + dstIdx] = (byte) q;
                    int k4 = kinds[srcIdx] & 0x0F;
                    int byteIdx = 2 + count + (dstIdx >> 1);
                    if ((dstIdx & 1) == 0) {
                        raw[byteIdx] = (byte) k4;
                    } else {
                        raw[byteIdx] = (byte) ((raw[byteIdx] & 0x0F) | (k4 << 4));
                    }
                }
            }
        }
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream(2048);
             GZIPOutputStream gzos = new GZIPOutputStream(baos)) {
            gzos.write(raw);
            gzos.finish();
            return baos.toByteArray();
        } catch (Throwable t) {
            return new byte[0];
        }
    }

    // -------------------------------------------------------------------------
    // Candidate Terrain Scoring & 3-Mode Classification (plains / mountain / sea)
    // -------------------------------------------------------------------------

    public static SiteScore scoreCandidateSite(ServerLevel level, int cx, int cz, double originX, double originZ) {
        if (level == null) {
            return new SiteScore(cx, 64, cz, Math.hypot(cx - originX, cz - originZ), 0, 64, 64, 0.0, SURFACE_DRY, "plains", 0.0);
        }
        ServerChunkCache chunkSource = level.getChunkSource();
        ChunkGenerator gen = chunkSource.getGenerator();
        int seaLevel = gen.getSeaLevel();

        int minY = Integer.MAX_VALUE;
        int maxY = Integer.MIN_VALUE;
        int waterSamples = 0;
        int totalSamples = 25;
        int centerY = 64;
        int centerKind = SURFACE_DRY;

        for (int gx = -2; gx <= 2; gx++) {
            for (int gz = -2; gz <= 2; gz++) {
                int sx = cx + gx * 6;
                int sz = cz + gz * 6;
                ColumnSample s = sampleColumn(level, sx, sz);
                if (gx == 0 && gz == 0) {
                    centerY = s.surfaceKind() != SURFACE_DRY ? s.waterTopY() : s.oceanFloorY();
                    centerKind = s.surfaceKind();
                    if (s.surfaceKind() != SURFACE_DRY) waterSamples++;
                } else {
                    if (s.surfaceKind() != SURFACE_DRY || s.worldSurfaceY() != s.oceanFloorY() || s.worldSurfaceY() <= seaLevel) {
                        waterSamples++;
                    }
                }
                minY = Math.min(minY, s.oceanFloorY());
                maxY = Math.max(maxY, s.oceanFloorY());
            }
        }

        int variance = Math.max(0, maxY - minY);
        double waterRatio = (double) waterSamples / (double) totalSamples;
        String mode;
        if (centerKind != SURFACE_DRY || waterRatio >= 0.45) {
            mode = "sea";
        } else if (variance >= 14 || centerY >= seaLevel + 32) {
            mode = "mountain";
        } else {
            mode = "plains";
        }

        double dist = Math.hypot(cx - originX, cz - originZ);
        double score = variance + waterRatio * 60.0 + (centerKind == SURFACE_LAVA ? 500.0 : 0.0);
        return new SiteScore(cx, centerY, cz, dist, variance, minY, maxY, waterRatio, centerKind, mode, score);
    }

    public static String findCandidateSitesJson(
            ServerLevel level,
            int centerX,
            int centerZ,
            int minRadius,
            int maxRadius,
            int sampleCount,
            String preferredMode
    ) {
        if (level == null) return "[]";
        int minR = Math.max(0, minRadius);
        int maxR = Math.max(minR + 16, maxRadius);
        int count = Math.max(8, Math.min(96, sampleCount));
        String pref = preferredMode == null ? "auto" : preferredMode.trim().toLowerCase();

        List<SiteScore> all = new ArrayList<>(count);
        long baseSeed = level.getSeed() ^ (((long) centerX) * 73856093L) ^ (((long) centerZ) * 19349663L);
        double goldenAngle = 2.399963229728653;

        int[] candXs = new int[count];
        int[] candZs = new int[count];
        int[] batchXs = new int[count * 25];
        int[] batchZs = new int[count * 25];
        int bIdx = 0;
        for (int i = 0; i < count; i++) {
            double frac = (count <= 1) ? 0.5 : (double) i / (double) (count - 1);
            double r = minR + (maxR - minR) * frac;
            double ang = i * goldenAngle + ((baseSeed & 0xFF) * 0.024);
            int sx = centerX + (int) Math.round(Math.cos(ang) * r);
            int sz = centerZ + (int) Math.round(Math.sin(ang) * r);
            candXs[i] = sx;
            candZs[i] = sz;
            for (int gx = -2; gx <= 2; gx++) {
                for (int gz = -2; gz <= 2; gz++) {
                    batchXs[bIdx] = sx + gx * 6;
                    batchZs[bIdx] = sz + gz * 6;
                    bIdx++;
                }
            }
        }
        prefetchColumns(level, batchXs, batchZs);

        for (int i = 0; i < count; i++) {
            all.add(scoreCandidateSite(level, candXs[i], candZs[i], centerX, centerZ));
        }

        // Same-radius (±64m bucket) flatness sorting with mode preference
        all.sort(Comparator
                .comparingInt((SiteScore s) -> modePriority(s, pref))
                .thenComparingInt(s -> (int) Math.round(s.dist() / 64.0))
                .thenComparingDouble(SiteScore::score));

        JsonArray arr = new JsonArray();
        for (SiteScore s : all) {
            arr.add(s.toJsonObj());
        }
        return GSON.toJson(arr);
    }

    public static String findBestSiteJson(
            ServerLevel level,
            int centerX,
            int centerZ,
            int minRadius,
            int maxRadius,
            int sampleCount,
            String preferredMode
    ) {
        String arrStr = findCandidateSitesJson(level, centerX, centerZ, minRadius, maxRadius, sampleCount, preferredMode);
        try {
            JsonArray arr = GSON.fromJson(arrStr, JsonArray.class);
            if (arr != null && !arr.isEmpty()) {
                return GSON.toJson(arr.get(0));
            }
        } catch (Throwable ignored) {
        }
        return "{}";
    }

    private static int modePriority(SiteScore s, String pref) {
        if ("sea".equals(pref)) {
            return "sea".equals(s.mode()) ? 0 : 1;
        }
        if ("mountain".equals(pref)) {
            return "mountain".equals(s.mode()) ? 0 : ("plains".equals(s.mode()) ? 1 : 2);
        }
        // Default: strongly prefer dry plains, then terraced mountain, then sea carrier (never lava center)
        if (s.surfaceKind() == SURFACE_LAVA) return 4;
        if ("plains".equals(s.mode())) return 0;
        if ("mountain".equals(s.mode())) return 1;
        return 2;
    }
}
