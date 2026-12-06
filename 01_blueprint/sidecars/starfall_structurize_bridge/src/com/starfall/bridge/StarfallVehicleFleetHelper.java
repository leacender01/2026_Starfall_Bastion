package com.starfall.bridge;

import com.simibubi.create.content.contraptions.AbstractContraptionEntity;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.GameRules;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;

/**
 * B-03 SuperbWarfare Vehicle persistence, strategic crate protection,
 * fleet cap slot release, and ally-safe roadkill filter helper.
 */
public final class StarfallVehicleFleetHelper {
    private static volatile Consumer<Entity> fleetReleaseCallback = null;
    private static volatile boolean serverPvpFriendlyFire = false;

    private StarfallVehicleFleetHelper() {
    }

    public static void registerFleetReleaseCallback(Consumer<Entity> callback) {
        fleetReleaseCallback = callback;
    }

    public static void setServerPvpFriendlyFire(boolean enabled) {
        serverPvpFriendlyFire = enabled;
    }

    public static boolean isServerPvpFriendlyFire() {
        return serverPvpFriendlyFire;
    }

    /**
     * @return true if VehicleEntity.remove() MUST skip dropping inventory stacks.
     */
    public static boolean shouldSuppressInventoryDropOnRemove(Entity vehicle, Entity.RemovalReason reason) {
        if (reason == null) return false;
        return reason == Entity.RemovalReason.UNLOADED_TO_CHUNK
                || reason == Entity.RemovalReason.CHANGED_DIMENSION
                || reason == Entity.RemovalReason.UNLOADED_WITH_PLAYER
                || reason == Entity.RemovalReason.DISCARDED;
    }

    public static void onVehicleDestroyedOrKilled(Entity vehicle) {
        if (vehicle == null) return;
        Consumer<Entity> cb = fleetReleaseCallback;
        if (cb != null) {
            try {
                cb.accept(vehicle);
            } catch (Throwable ignored) {
            }
        }
    }

    public static void protectSpawnedCrateDrop(ItemEntity ie) {
        if (ie == null) return;
        ItemStack st = ie.getItem();
        if (st.isEmpty()) return;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(st.getItem());
        if (key != null && "starfall_bastion".equals(key.getNamespace())) {
            String path = key.getPath();
            if (path.endsWith("_crate") || path.contains("crate") || path.contains("ration")) {
                ie.setUnlimitedLifetime();
                ie.setInvulnerable(true);
                ie.addTag("sb_strategic_crate");
            }
        }
    }

    public static boolean isPvpFriendlyFireAllowed(Entity vehicle, Player target) {
        if (target == null) return false;
        if (serverPvpFriendlyFire) return true;
        if (target.getTags().contains("sb_pvp_ff_on")) return true;
        if (vehicle != null && vehicle.level() != null) {
            MinecraftServer srv = vehicle.level().getServer();
            if (srv != null && !srv.isPvpAllowed()) {
                return false;
            }
        }
        return false;
    }

    public static List<Entity> filterCrushTargets(Entity vehicle, List<Entity> raw) {
        if (raw == null || raw.isEmpty()) return raw;
        List<Entity> filtered = new ArrayList<>(raw.size());
        for (int i = 0; i < raw.size(); i++) {
            Entity e = raw.get(i);
            if (e == null) continue;
            if (e instanceof AbstractContraptionEntity) continue;
            if (e instanceof LivingEntity le && StarfallServerHotpaths.isFriendlyDefender(le)) {
                continue;
            }
            if (e instanceof Player p) {
                if (!isPvpFriendlyFireAllowed(vehicle, p)) {
                    continue;
                }
            }
            if (StarfallStructurizeBridge.isPlayerTurret(e) && !e.getTags().contains("sb_enemy_turret")) {
                continue;
            }
            Set<String> tags = e.getTags();
            if (tags != null && (tags.contains("sb_officer_npc") || tags.contains("sb_ambient_crew") || tags.contains("sb_strategic_crate"))) {
                continue;
            }
            filtered.add(e);
        }
        return filtered;
    }
}
