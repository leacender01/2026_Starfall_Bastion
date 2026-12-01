package com.starfall.bridge;

import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.datafix.DataFixTypes;
import net.minecraft.world.level.saveddata.SavedData;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

public final class StarfallEconomySavedData extends SavedData {
    private static final String DATA_NAME = "starfall_economy";
    private static final SavedData.Factory<StarfallEconomySavedData> FACTORY = new SavedData.Factory<>(
            StarfallEconomySavedData::new,
            StarfallEconomySavedData::load,
            DataFixTypes.LEVEL
    );

    private final Map<UUID, Long> balances = new LinkedHashMap<>();

    public StarfallEconomySavedData() {
    }

    public static StarfallEconomySavedData load(CompoundTag tag, HolderLookup.Provider registries) {
        StarfallEconomySavedData data = new StarfallEconomySavedData();
        if (tag != null && tag.contains("balances", 10)) {
            CompoundTag mapTag = tag.getCompound("balances");
            for (String key : mapTag.getAllKeys()) {
                try {
                    UUID uuid = UUID.fromString(key);
                    long val = Math.max(0L, mapTag.getLong(key));
                    data.balances.put(uuid, val);
                } catch (IllegalArgumentException ignored) {
                }
            }
        }
        return data;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registries) {
        CompoundTag mapTag = new CompoundTag();
        for (Map.Entry<UUID, Long> e : balances.entrySet()) {
            if (e.getKey() != null && e.getValue() != null && e.getValue() > 0L) {
                mapTag.putLong(e.getKey().toString(), e.getValue());
            }
        }
        tag.put("balances", mapTag);
        return tag;
    }

    public static StarfallEconomySavedData get(MinecraftServer server) {
        if (server == null) return null;
        ServerLevel overworld = server.overworld();
        if (overworld == null) return null;
        return overworld.getDataStorage().computeIfAbsent(FACTORY, DATA_NAME);
    }

    public synchronized long getBalance(UUID uuid) {
        if (uuid == null) return 0L;
        return Math.max(0L, balances.getOrDefault(uuid, 0L));
    }

    public synchronized void setBalance(UUID uuid, long value) {
        if (uuid == null) return;
        long clamped = Math.max(0L, value);
        long prev = balances.getOrDefault(uuid, 0L);
        if (clamped == 0L) {
            balances.remove(uuid);
        } else {
            balances.put(uuid, clamped);
        }
        if (prev != clamped) {
            setDirty();
        }
    }

    public synchronized long getTeamTotal() {
        long sum = 0L;
        for (Long v : balances.values()) {
            if (v != null && v > 0L) {
                sum += v;
            }
        }
        return sum;
    }

    public synchronized Map<UUID, Long> snapshot() {
        return Collections.unmodifiableMap(new LinkedHashMap<>(balances));
    }
}
