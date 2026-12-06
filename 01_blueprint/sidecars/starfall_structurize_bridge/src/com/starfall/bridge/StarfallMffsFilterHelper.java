package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.EntityCollisionContext;
import net.minecraft.world.scores.Team;

import java.util.List;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * B-01 one-way MFFS ForceField filter helper.
 * Allows friendly players, sb_allies NPCs/turrets, friendly vehicles (SBW/FCP/Automobility),
 * friendly VTOL drones, strategic crates, airdrop pods, active HQ ICBM skylight launches,
 * and positively verified outgoing friendly projectiles to pass through friendly MFFS shields
 * without collision or shock damage, while still blocking hostiles and enemy Citadel shields.
 */
public final class StarfallMffsFilterHelper {
    private static final List<AABB> CITADEL_SHIELD_ZONES = new CopyOnWriteArrayList<>();

    private StarfallMffsFilterHelper() {
    }

    public static void registerCitadelForceFieldZone(AABB bounds) {
        if (bounds != null) {
            CITADEL_SHIELD_ZONES.add(bounds);
        }
    }

    public static void clearCitadelForceFieldZones() {
        CITADEL_SHIELD_ZONES.clear();
    }

    public static boolean isEnemyCitadelField(BlockGetter bg, BlockPos pos) {
        if (pos == null || CITADEL_SHIELD_ZONES.isEmpty()) return false;
        double cx = pos.getX() + 0.5;
        double cy = pos.getY() + 0.5;
        double cz = pos.getZ() + 0.5;
        for (AABB zone : CITADEL_SHIELD_ZONES) {
            if (zone.contains(cx, cy, cz)) {
                return true;
            }
        }
        return false;
    }

    public static boolean shouldBypassCollision(BlockGetter bg, BlockPos pos, CollisionContext ctx) {
        if (ctx == null || ctx == CollisionContext.empty()) {
            // VirtualMissile (Ballistix) queries getCollisionShape with CollisionContext.empty()
            return pos != null
                    && !isEnemyCitadelField(bg, pos)
                    && StarfallCreateMechanismController.isOpenSiloSkylightColumn(pos);
        }
        if (!(ctx instanceof EntityCollisionContext ecc)) {
            return false;
        }
        Entity e = ecc.getEntity();
        if (e == null) return false;
        if (isEnemyCitadelField(bg, pos)) {
            return isExplicitEnemyEntity(e);
        }
        return isFriendlyPassThroughEntity(e);
    }

    public static boolean shouldCancelEntityInside(Level level, BlockPos pos, Entity e) {
        if (e == null) return false;
        if (isEnemyCitadelField(level, pos)) {
            return isExplicitEnemyEntity(e);
        }
        return isFriendlyPassThroughEntity(e);
    }

    private static boolean isExplicitEnemyEntity(Entity e) {
        if (e == null) return false;
        if (e instanceof LivingEntity le && StarfallServerHotpaths.isHostileEnemy(le)) {
            return true;
        }
        Set<String> tags = e.getTags();
        if (tags != null && (tags.contains("sb_enemy_soldier") || tags.contains("sb_lane_enemy")
                || tags.contains("sb_citadel_guard") || tags.contains("sb_cap_defender")
                || tags.contains("sb_enemy_turret") || tags.contains("sb_enemy_vehicle")
                || tags.contains("sb_enemy_drone") || tags.contains("sb_enemy_proj")
                || tags.contains("sb_enemy_missile"))) {
            return true;
        }
        Team t = e.getTeam();
        return t != null && "sb_enemies".equals(t.getName());
    }

    public static boolean isFriendlyPassThroughEntity(Entity e) {
        if (e == null) return false;
        if (isExplicitEnemyEntity(e)) return false;

        Set<String> tags = e.getTags();
        Team team = e.getTeam();
        if (team != null && "sb_allies".equals(team.getName())) {
            return true;
        }

        if (e instanceof Player) {
            return true;
        }
        if (e instanceof LivingEntity le && StarfallServerHotpaths.isFriendlyDefender(le)) {
            return true;
        }
        if (StarfallStructurizeBridge.isPlayerTurret(e)) {
            return true;
        }
        if (tags != null && (tags.contains("sb_ct_drone") || tags.contains("sb_airdrop_pod")
                || tags.contains("sb_strategic_crate") || tags.contains("sb_allies_proj")
                || tags.contains("sb_friendly_vehicle") || tags.contains("sb_friendly_missile"))) {
            return true;
        }

        if (e instanceof ItemEntity ie) {
            ResourceLocation itemKey = BuiltInRegistries.ITEM.getKey(ie.getItem().getItem());
            if (itemKey != null && "starfall_bastion".equals(itemKey.getNamespace())) {
                String path = itemKey.getPath();
                if (path.endsWith("_crate") || path.contains("crate") || path.contains("ration")) {
                    return true;
                }
            }
            return false;
        }

        ResourceLocation typeKey = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
        String ns = typeKey == null ? "" : typeKey.getNamespace();
        String path = typeKey == null ? "" : typeKey.getPath();

        // Friendly celestech combat drones & superbwarfare / fcp / automobility non-enemy vehicles
        if ("celestech".equals(ns) || "superbwarfare".equals(ns) || "fcp".equals(ns) || "automobility".equals(ns)) {
            if (e instanceof Projectile proj) {
                return isFriendlyProjectile(proj);
            }
            if ("fcp".equals(ns) || "automobility".equals(ns)
                    || path.contains("drone") || path.contains("vehicle")
                    || e.getPassengers().stream().anyMatch(p -> p instanceof Player)) {
                return true;
            }
            return true;
        }

        if ("tacz".equals(ns) || "tacz_turrets".equals(ns) || "createbigcannons".equals(ns) || "ballistix".equals(ns)) {
            if (e instanceof Projectile proj) {
                return isFriendlyProjectile(proj);
            }
            if ("ballistix".equals(ns)) {
                return tags == null || !tags.contains("sb_enemy_missile");
            }
            return false;
        }

        if (e instanceof Projectile proj) {
            return isFriendlyProjectile(proj);
        }

        return false;
    }

    private static boolean isFriendlyProjectile(Projectile proj) {
        if (proj == null) return false;
        Set<String> tags = proj.getTags();
        if (tags != null && tags.contains("sb_enemy_proj")) return false;
        if (tags != null && tags.contains("sb_allies_proj")) return true;

        Entity owner = proj.getOwner();
        if (owner == null) {
            // Require positive friendly proof: explicit tag or originating near a friendly turret
            try {
                AABB near = proj.getBoundingBox().inflate(3.0);
                List<Entity> nearby = proj.level().getEntities(proj, near,
                        ent -> StarfallStructurizeBridge.isPlayerTurret(ent) && !ent.getTags().contains("sb_enemy_turret"));
                return !nearby.isEmpty();
            } catch (Throwable ignored) {
                return false;
            }
        }
        if (owner instanceof Player) return true;
        if (owner instanceof LivingEntity le && StarfallServerHotpaths.isHostileEnemy(le)) return false;
        if (owner instanceof LivingEntity le && StarfallServerHotpaths.isFriendlyDefender(le)) return true;
        if (StarfallStructurizeBridge.isPlayerTurret(owner) && !owner.getTags().contains("sb_enemy_turret")) return true;
        Team team = owner.getTeam();
        if (team != null) {
            if ("sb_enemies".equals(team.getName())) return false;
            if ("sb_allies".equals(team.getName())) return true;
        }
        return false;
    }
}
