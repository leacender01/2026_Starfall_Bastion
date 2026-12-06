package com.starfall.bridge.client;

import com.starfall.bridge.StarfallServerHotpaths;
import net.minecraft.client.Minecraft;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.MenuProvider;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.TrapDoorBlock;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraft.world.phys.HitResult;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.ClientTickEvent;

/**
 * B-05 Client interact-vs-ADS release latch.
 * When a player right-clicks an interactable block (door, crate, terminal, button)
 * or entity (NPC, vehicle, downed teammate) while holding a TaCZ gun, AimKey is latched
 * off until the right-mouse key is physically released.
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT)
public final class StarfallClientInteractLatch {
    private static volatile boolean aimSuppressed = false;
    private static volatile int latchTicks = 0;

    private StarfallClientInteractLatch() {
    }

    public static void latchInteractSuppression() {
        aimSuppressed = true;
        latchTicks = 60;
    }

    public static boolean isAimSuppressed() {
        return aimSuppressed;
    }

    public static boolean isCrosshairOnInteractable() {
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.player == null || mc.level == null || mc.hitResult == null) {
            return false;
        }
        HitResult hr = mc.hitResult;
        if (hr.getType() == HitResult.Type.ENTITY && hr instanceof EntityHitResult ehr) {
            Entity target = ehr.getEntity();
            if (target == null) return false;
            if (hasEnemyTag(target)) return false;
            if (target instanceof Player) return true; // revive / carry interaction
            ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(target.getType());
            String ns = key == null ? "" : key.getNamespace();
            return "easy_npc".equals(ns) || "superbwarfare".equals(ns) || "tacz_turrets".equals(ns) || "celestech".equals(ns);
        }
        if (hr.getType() == HitResult.Type.BLOCK && hr instanceof BlockHitResult bhr) {
            BlockPos pos = bhr.getBlockPos();
            BlockState st = mc.level.getBlockState(pos);
            if (st.getBlock() instanceof DoorBlock || st.getBlock() instanceof TrapDoorBlock) return true;
            if (st.getMenuProvider(mc.level, pos) != null) return true;
            BlockEntity be = mc.level.getBlockEntity(pos);
            if (be instanceof MenuProvider) return true;
            ResourceLocation key = BuiltInRegistries.BLOCK.getKey(st.getBlock());
            if (key != null) {
                String ns = key.getNamespace();
                String path = key.getPath();
                if ("starfall_bastion".equals(ns) || "lightmanscurrency".equals(ns) || "create".equals(ns) || "mffs".equals(ns)) {
                    return true;
                }
                if (path.contains("button") || path.contains("lever") || path.contains("chest")
                        || path.contains("barrel") || path.contains("crate") || path.contains("door")
                        || path.contains("terminal") || path.contains("sand_table")) {
                    return true;
                }
            }
        }
        return false;
    }

    private static boolean hasEnemyTag(Entity target) {
        if (target == null) return false;
        java.util.Set<String> tags = target.getTags();
        if (tags != null && (tags.contains("sb_enemy_soldier") || tags.contains("sb_lane_enemy")
                || tags.contains("sb_citadel_guard") || tags.contains("sb_cap_defender")
                || tags.contains("sb_enemy_humanoid") || tags.contains("sb_enemy_turret")
                || tags.contains("sb_enemy_vehicle"))) {
            return true;
        }
        if (target.getTeam() != null && "sb_enemies".equals(target.getTeam().getName())) {
            return true;
        }
        return target instanceof LivingEntity le && StarfallServerHotpaths.isHostileEnemy(le);
    }

    @SubscribeEvent
    public static void onClientTickPost(ClientTickEvent.Post event) {
        if (!aimSuppressed) return;
        Minecraft mc = Minecraft.getInstance();
        boolean useDown = mc != null && mc.options != null && mc.options.keyUse.isDown();
        if (!useDown || (--latchTicks <= 0)) {
            aimSuppressed = false;
            latchTicks = 0;
        }
    }
}
