package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.datafix.DataFixTypes;
import net.minecraft.world.level.saveddata.SavedData;

import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;

public final class StarfallPlayerBlocksSavedData extends SavedData {
    private static final String DATA_NAME = "starfall_player_blocks";
    private static final SavedData.Factory<StarfallPlayerBlocksSavedData> FACTORY = new SavedData.Factory<>(
            StarfallPlayerBlocksSavedData::new,
            StarfallPlayerBlocksSavedData::load,
            DataFixTypes.LEVEL
    );

    private final Set<Long> positions = new HashSet<>();

    public StarfallPlayerBlocksSavedData() {
    }

    public static StarfallPlayerBlocksSavedData load(CompoundTag tag, HolderLookup.Provider registries) {
        StarfallPlayerBlocksSavedData data = new StarfallPlayerBlocksSavedData();
        if (tag != null && tag.contains("positions")) {
            long[] arr = tag.getLongArray("positions");
            for (long p : arr) {
                data.positions.add(p);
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
        synchronized (sd) {
            if (sd.positions.remove(BlockPos.asLong(x, y, z))) {
                sd.setDirty();
            }
        }
    }

    public static void unmarkPlaced(ServerLevel level, BlockPos pos) {
        if (level == null || pos == null) return;
        unmarkPlaced(level.getServer(), pos.getX(), pos.getY(), pos.getZ());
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
