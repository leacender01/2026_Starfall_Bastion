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

    private long unifiedVaultCopper = 0L;

    public StarfallEconomySavedData() {
    }

    public static StarfallEconomySavedData load(CompoundTag tag, HolderLookup.Provider registries) {
        StarfallEconomySavedData data = new StarfallEconomySavedData();
        if (tag == null) {
            return data;
        }
        long legacySum = 0L;
        if (tag.contains("balances", 10)) {
            CompoundTag mapTag = tag.getCompound("balances");
            for (String key : mapTag.getAllKeys()) {
                try {
                    UUID.fromString(key);
                    legacySum += Math.max(0L, mapTag.getLong(key));
                } catch (IllegalArgumentException ignored) {
                }
            }
        }
        if (tag.contains("unified_vault_copper", 99)) {
            data.unifiedVaultCopper = Math.max(0L, tag.getLong("unified_vault_copper"));
        } else {
            data.unifiedVaultCopper = Math.max(0L, legacySum);
        }
        return data;
    }

    @Override
    public CompoundTag save(CompoundTag tag, HolderLookup.Provider registries) {
        tag.putLong("unified_vault_copper", Math.max(0L, unifiedVaultCopper));
        tag.put("balances", new CompoundTag());
        return tag;
    }

    public static StarfallEconomySavedData get(MinecraftServer server) {
        if (server == null) return null;
        ServerLevel overworld = server.overworld();
        if (overworld == null) return null;
        return overworld.getDataStorage().computeIfAbsent(FACTORY, DATA_NAME);
    }

    public synchronized long getUnifiedVault() {
        return Math.max(0L, unifiedVaultCopper);
    }

    public synchronized void setUnifiedVault(long value) {
        long clamped = Math.max(0L, value);
        if (this.unifiedVaultCopper != clamped) {
            this.unifiedVaultCopper = clamped;
            setDirty();
        }
    }

    public synchronized long getBalance(UUID uuid) {
        return getUnifiedVault();
    }

    public synchronized void setBalance(UUID uuid, long value) {
        setUnifiedVault(value);
    }

    public synchronized long getTeamTotal() {
        return getUnifiedVault();
    }

    public synchronized Map<UUID, Long> snapshot() {
        return Collections.unmodifiableMap(new LinkedHashMap<>());
    }
}
