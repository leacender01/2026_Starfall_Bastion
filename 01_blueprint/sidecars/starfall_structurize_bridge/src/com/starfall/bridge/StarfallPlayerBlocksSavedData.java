package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.datafix.DataFixTypes;
import net.minecraft.world.level.saveddata.SavedData;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class StarfallPlayerBlocksSavedData extends SavedData {
    private static final String DATA_NAME = "starfall_player_blocks";
    private static final SavedData.Factory<StarfallPlayerBlocksSavedData> FACTORY = new SavedData.Factory<>(
            StarfallPlayerBlocksSavedData::new,
            StarfallPlayerBlocksSavedData::load,
            DataFixTypes.LEVEL
    );

    private final Set<Long> positions = new HashSet<>();
    private final Map<Long, int[]> hpMap = new HashMap<>();

    public StarfallPlayerBlocksSavedData() {
    }

    private static int crackBreakerId(BlockPos pos) {
        return (pos.hashCode() & 0x3FFFFFFF) | 0x40000000;
    }

    public static StarfallPlayerBlocksSavedData load(CompoundTag tag, HolderLookup.Provider registries) {
        StarfallPlayerBlocksSavedData data = new StarfallPlayerBlocksSavedData();
        if (tag != null && tag.contains("positions")) {
            long[] arr = tag.getLongArray("positions");
            for (long p : arr) {
                data.positions.add(p);
            }
        }
        if (tag != null && tag.contains("hpPos") && tag.contains("hpCur") && tag.contains("hpMax")) {
            long[] hpPos = tag.getLongArray("hpPos");
            int[] hpCur = tag.getIntArray("hpCur");
            int[] hpMax = tag.getIntArray("hpMax");
            int n = Math.min(hpPos.length, Math.min(hpCur.length, hpMax.length));
            for (int i = 0; i < n; i++) {
                int maxV = Math.max(1, hpMax[i]);
                int curV = Math.max(1, Math.min(maxV, hpCur[i]));
                if (curV < maxV) {
                    data.hpMap.put(hpPos[i], new int[] { curV, maxV });
                }
            }
        }
        return data;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registries) {
        long[] arr = new long[positions.size()];
        int i = 0;
        for (Long v : positions) {
            if (v != null) {
                arr[i++] = v;
            }
        }
        if (i < arr.length) {
            arr = java.util.Arrays.copyOf(arr, i);
        }
        tag.putLongArray("positions", arr);

        int hCount = hpMap.size();
        long[] hpPos = new long[hCount];
        int[] hpCur = new int[hCount];
        int[] hpMax = new int[hCount];
        int hi = 0;
        for (Map.Entry<Long, int[]> e : hpMap.entrySet()) {
            if (e.getKey() != null && e.getValue() != null && e.getValue().length >= 2) {
                hpPos[hi] = e.getKey();
                hpCur[hi] = e.getValue()[0];
                hpMax[hi] = e.getValue()[1];
                hi++;
            }
        }
        if (hi < hCount) {
            hpPos = java.util.Arrays.copyOf(hpPos, hi);
            hpCur = java.util.Arrays.copyOf(hpCur, hi);
            hpMax = java.util.Arrays.copyOf(hpMax, hi);
        }
        tag.putLongArray("hpPos", hpPos);
        tag.putIntArray("hpCur", hpCur);
        tag.putIntArray("hpMax", hpMax);
        return tag;
    }

    public static StarfallPlayerBlocksSavedData get(MinecraftServer server) {
        if (server == null) return null;
        ServerLevel overworld = server.overworld();
        if (overworld == null) return null;
        return overworld.getDataStorage().computeIfAbsent(FACTORY, DATA_NAME);
    }

    public static void markPlaced(MinecraftServer server, int x, int y, int z) {
        StarfallPlayerBlocksSavedData sd = get(server);
        if (sd == null) return;
        synchronized (sd) {
            if (sd.positions.add(BlockPos.asLong(x, y, z))) {
                sd.setDirty();
            }
        }
    }

    public static void markPlaced(ServerLevel level, BlockPos pos) {
        if (level == null || pos == null) return;
        markPlaced(level.getServer(), pos.getX(), pos.getY(), pos.getZ());
    }

    public static void unmarkPlaced(MinecraftServer server, int x, int y, int z) {
        StarfallPlayerBlocksSavedData sd = get(server);
        if (sd == null) return;
        long key = BlockPos.asLong(x, y, z);
        synchronized (sd) {
            boolean ch = sd.positions.remove(key);
            if (sd.hpMap.remove(key) != null) ch = true;
            if (ch) {
                sd.setDirty();
            }
        }
    }

    public static void unmarkPlaced(ServerLevel level, BlockPos pos) {
        if (level == null || pos == null) return;
        unmarkPlaced(level.getServer(), pos.getX(), pos.getY(), pos.getZ());
    }

    /** Apply breach damage to a player-placed block and sync crack stage. Returns {curHp, maxHp, destroyed(0/1)}. */
    public static int[] damageBlock(ServerLevel level, int x, int y, int z, int dmg, int defaultMaxHp) {
        if (level == null || level.getServer() == null) return new int[] { 0, 1, 1 };
        StarfallPlayerBlocksSavedData sd = get(level.getServer());
        int maxV = Math.max(2, defaultMaxHp);
        int hit = Math.max(1, dmg);
        BlockPos pos = new BlockPos(x, y, z);
        long key = pos.asLong();
        if (sd == null) return new int[] { 0, maxV, 1 };

        int curV;
        int actualMax;
        synchronized (sd) {
            int[] entry = sd.hpMap.get(key);
            if (entry == null || entry.length < 2) {
                entry = new int[] { maxV, maxV };
                sd.hpMap.put(key, entry);
            }
            entry[1] = Math.max(entry[1], maxV);
            entry[0] = entry[0] - hit;
            actualMax = entry[1];
            curV = entry[0];
            if (curV <= 0) {
                sd.hpMap.remove(key);
                sd.positions.remove(key);
                curV = 0;
            }
            sd.setDirty();
        }

        int breaker = crackBreakerId(pos);
        if (curV <= 0) {
            level.destroyBlockProgress(breaker, pos, -1);
            return new int[] { 0, actualMax, 1 };
        }
        int stage = Math.min(9, Math.max(0, (int) Math.floor(((actualMax - curV) / (double) actualMax) * 10.0)));
        level.destroyBlockProgress(breaker, pos, stage);
        return new int[] { curV, actualMax, 0 };
    }

    /** Repair nearby damaged player-placed blocks before destruction. Returns count of repaired blocks. */
    public static int repairNearbyDamagedBlocks(ServerLevel level, int cx, int cy, int cz, int radius, int healAmount) {
        if (level == null || level.getServer() == null) return 0;
        StarfallPlayerBlocksSavedData sd = get(level.getServer());
        if (sd == null) return 0;
        int r = Math.max(1, radius);
        int heal = Math.max(1, healAmount);
        List<long[]> updates = new ArrayList<>();
        synchronized (sd) {
            if (sd.hpMap.isEmpty()) return 0;
            boolean dirty = false;
            Iterator<Map.Entry<Long, int[]>> it = sd.hpMap.entrySet().iterator();
            while (it.hasNext()) {
                Map.Entry<Long, int[]> e = it.next();
                long packed = e.getKey();
                int bx = BlockPos.getX(packed);
                int by = BlockPos.getY(packed);
                int bz = BlockPos.getZ(packed);
                if (Math.abs(bx - cx) > r || Math.abs(by - cy) > r || Math.abs(bz - cz) > r) continue;
                BlockPos pos = new BlockPos(bx, by, bz);
                if (level.isLoaded(pos) && level.getBlockState(pos).isAir()) {
                    it.remove();
                    sd.positions.remove(packed);
                    updates.add(new long[] { packed, -1L, 0L });
                    dirty = true;
                    continue;
                }
                int[] val = e.getValue();
                if (val == null || val.length < 2) {
                    it.remove();
                    dirty = true;
                    continue;
                }
                int nextHp = Math.min(val[1], val[0] + heal);
                if (nextHp >= val[1]) {
                    it.remove();
                    updates.add(new long[] { packed, -1L, 1L });
                } else {
                    val[0] = nextHp;
                    int stage = Math.min(9, Math.max(0, (int) Math.floor(((val[1] - nextHp) / (double) val[1]) * 10.0)));
                    updates.add(new long[] { packed, stage, 1L });
                }
                dirty = true;
            }
            if (dirty) sd.setDirty();
        }
        int repaired = 0;
        for (long[] u : updates) {
            BlockPos pos = BlockPos.of(u[0]);
            int stage = (int) u[1];
            level.destroyBlockProgress(crackBreakerId(pos), pos, stage);
            if (u[2] == 1L) repaired++;
        }
        return repaired;
    }

    public static int[] getBlockHp(MinecraftServer server, int x, int y, int z) {
        StarfallPlayerBlocksSavedData sd = get(server);
        if (sd == null) return new int[0];
        synchronized (sd) {
            int[] v = sd.hpMap.get(BlockPos.asLong(x, y, z));
            return (v != null) ? new int[] { v[0], v[1] } : new int[0];
        }
    }

    public static boolean isPlayerPlaced(MinecraftServer server, int x, int y, int z) {
        StarfallPlayerBlocksSavedData sd = get(server);
        if (sd == null) return false;
        synchronized (sd) {
            return sd.positions.contains(BlockPos.asLong(x, y, z));
        }
    }

    public static void clearInBox(MinecraftServer server, int x1, int y1, int z1, int x2, int y2, int z2) {
        StarfallPlayerBlocksSavedData sd = get(server);
        if (sd == null) return;
        int minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
        int minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
        int minZ = Math.min(z1, z2), maxZ = Math.max(z1, z2);
        synchronized (sd) {
            boolean changed = false;
            Iterator<Long> it = sd.positions.iterator();
            while (it.hasNext()) {
                long packed = it.next();
                int bx = BlockPos.getX(packed);
                int by = BlockPos.getY(packed);
                int bz = BlockPos.getZ(packed);
                if (bx >= minX && bx <= maxX && by >= minY && by <= maxY && bz >= minZ && bz <= maxZ) {
                    it.remove();
                    sd.hpMap.remove(packed);
                    changed = true;
                }
            }
            if (changed) {
                sd.setDirty();
            }
        }
    }

    public static int count(MinecraftServer server) {
        StarfallPlayerBlocksSavedData sd = get(server);
        if (sd == null) return 0;
        synchronized (sd) {
            return sd.positions.size();
        }
    }
}
