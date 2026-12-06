package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.Minecraft;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.scores.Team;

import java.util.Set;

/**
 * Client preferences and visibility predicates for B-06 Xaero Minimap & Neat Health Bars.
 */
public final class StarfallClientPrefs {
    public static volatile boolean lockNorth = false;
    public static volatile boolean showEnemyBarsOnlyOnLos = true;

    private StarfallClientPrefs() {
    }

    public static boolean isFriendlyClientEntity(Entity entity) {
        if (entity == null) return false;
        Set<String> tags = entity.getTags();
        if (tags != null && (tags.contains("sb_enemy_soldier") || tags.contains("sb_lane_enemy")
                || tags.contains("sb_citadel_guard") || tags.contains("sb_cap_defender")
                || tags.contains("sb_enemy_turret"))) {
            return false;
        }
        Team team = entity.getTeam();
        if (team != null) {
            if ("sb_enemies".equals(team.getName())) return false;
            if ("sb_allies".equals(team.getName())) return true;
        }
        if (entity instanceof Player) return true;
        if (tags != null && (tags.contains("sb_base_guard") || tags.contains("sb_hired_guard")
                || tags.contains("sb_support_mech") || tags.contains("sb_officer_npc")
                || tags.contains("sb_ambient_crew") || tags.contains("sb_patrol_deploy")
                || tags.contains("sb_lane_friendly") || tags.contains("sb_contract_convoy")
                || tags.contains("sb_sally_deploy"))) {
            return true;
        }
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(entity.getType());
        if (key != null && "tacz_turrets".equals(key.getNamespace())) {
            return true;
        }
        return false;
    }

    public static boolean shouldShowMinimapDot(Entity entity) {
        if (entity == null) return false;
        if (isFriendlyClientEntity(entity)) return true;
        if (!(entity instanceof LivingEntity)) return false;
        return StarfallHoloNetwork.isClientEntitySpotted(entity.getId());
    }

    /**
     * B-06 Neat Health Bar LOS + foliage/smoke occlusion filter.
     */
    public static boolean shouldAllowNeatPlate(LivingEntity target, Entity camera) {
        if (target == null || camera == null) return false;
        if (isFriendlyClientEntity(target)) return true;
        if (!showEnemyBarsOnlyOnLos) return true;
        Minecraft mc = Minecraft.getInstance();
        Level level = mc.level;
        if (level == null) return false;

        // Recently struck or spotted enemies show cleanly unless occluded by thick foliage/smoke
        double distSq = target.distanceToSqr(camera);
        if (distSq > 48.0 * 48.0) return false;

        Vec3 eye = camera.getEyePosition();
        Vec3 targetEye = target.getEyePosition();
        HitResult blockHit = level.clip(new ClipContext(
                eye, targetEye, ClipContext.Block.COLLIDER, ClipContext.Fluid.NONE, camera
        ));
        if (blockHit.getType() != HitResult.Type.MISS) {
            return false;
        }

        // Check if target is hidden behind tall grass / double plants / smoke
        if (isFoliageOccluded(level, eye, targetEye)) {
            return false;
        }

        // Non-boss hostiles require direct crosshair LOS (dot >= 0.94) or active hurt-time / spotted status
        if (target.hurtTime > 0 || StarfallHoloNetwork.isClientEntitySpotted(target.getId())) {
            return true;
        }
        Vec3 look = camera.getLookAngle().normalize();
        Vec3 dir = targetEye.subtract(eye).normalize();
        return look.dot(dir) >= 0.935;
    }

    private static boolean isFoliageOccluded(Level level, Vec3 from, Vec3 to) {
        Vec3 delta = to.subtract(from);
        double len = delta.length();
        if (len < 1.5) return false;
        int steps = Math.min(24, (int) Math.ceil(len * 1.5));
        int softFoliageHits = 0;
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        for (int i = 1; i < steps; i++) {
            double t = (double) i / (double) steps;
            double px = from.x + delta.x * t;
            double py = from.y + delta.y * t;
            double pz = from.z + delta.z * t;
            mpos.set((int) Math.floor(px), (int) Math.floor(py), (int) Math.floor(pz));
            BlockState st = level.getBlockState(mpos);
            if (st.isAir()) continue;
            Block b = st.getBlock();
            if (b == Blocks.TALL_GRASS || b == Blocks.LARGE_FERN || b == Blocks.SHORT_GRASS
                    || b == Blocks.FERN || b == Blocks.SUGAR_CANE || b == Blocks.VINE) {
                softFoliageHits++;
                if (softFoliageHits >= 2) return true;
            } else {
                ResourceLocation key = BuiltInRegistries.BLOCK.getKey(b);
                String path = key == null ? "" : key.getPath();
                if (path.contains("leaves") || path.contains("grass") || path.contains("smoke") || path.contains("bush")) {
                    softFoliageHits++;
                    if (softFoliageHits >= 2) return true;
                }
            }
        }
        return false;
    }
}
