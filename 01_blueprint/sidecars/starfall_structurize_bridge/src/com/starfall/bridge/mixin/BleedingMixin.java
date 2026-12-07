package com.starfall.bridge.mixin;

import com.starfall.bridge.IStarfallBleeding;
import com.starfall.bridge.StarfallCarryState;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Pose;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import team.creative.playerrevive.PlayerRevive;
import team.creative.playerrevive.cap.Bleeding;
import team.creative.playerrevive.server.PlayerReviveServer;

@Mixin(value = Bleeding.class, remap = false)
public abstract class BleedingMixin implements IStarfallBleeding {
    @Unique
    private static final ResourceLocation STARFALL_CRAWL_PACE_ID =
            ResourceLocation.fromNamespaceAndPath("starfall_bridge", "downed_crawl_pace");

    @Shadow
    private boolean bleeding;
    @Shadow
    private float progress;

    @Shadow
    public abstract boolean revived();

    @Override
    public boolean starfall$aiMedicReviveStep(Player downed, float step) {
        if (!this.bleeding || downed == null || downed.isRemoved()) return false;
        double targetProg = PlayerRevive.CONFIG != null && PlayerRevive.CONFIG.revive != null
                ? Math.max(1.0, PlayerRevive.CONFIG.revive.requiredReviveProgress)
                : 100.0;
        this.progress = Math.min((float) targetProg, this.progress + Math.max(0.0f, step));
        if (this.revived()) {
            PlayerReviveServer.revive(downed);
            return true;
        }
        PlayerReviveServer.sendUpdatePacket(downed);
        return false;
    }

    @Override
    public float starfall$getProgress() {
        return this.progress;
    }

    @Inject(method = "tick", at = @At("HEAD"))
    private void starfall$onBleedingTick(Player player, CallbackInfo ci) {
        if (player == null) return;
        if (this.bleeding) {
            if (player.getPose() != Pose.SWIMMING) {
                player.setPose(Pose.SWIMMING);
            }
            if (!player.level().isClientSide()) {
                if (StarfallCarryState.isBeingCarried(player)) {
                    player.fallDistance = 0.0f;
                }
                if (player.hasEffect(MobEffects.MOVEMENT_SLOWDOWN)) {
                    player.removeEffect(MobEffects.MOVEMENT_SLOWDOWN);
                }
                AttributeInstance moveAttr = player.getAttribute(Attributes.MOVEMENT_SPEED);
                if (moveAttr != null && !moveAttr.hasModifier(STARFALL_CRAWL_PACE_ID)) {
                    moveAttr.addTransientModifier(new AttributeModifier(
                            STARFALL_CRAWL_PACE_ID, 0.35, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));
                }
            }
        } else if (!player.level().isClientSide()) {
            AttributeInstance moveAttr = player.getAttribute(Attributes.MOVEMENT_SPEED);
            if (moveAttr != null && moveAttr.hasModifier(STARFALL_CRAWL_PACE_ID)) {
                moveAttr.removeModifier(STARFALL_CRAWL_PACE_ID);
            }
        }
    }

    @Inject(method = "revive", at = @At("TAIL"))
    private void starfall$onReviveCleanup(Player player, CallbackInfo ci) {
        if (player == null || player.level().isClientSide()) return;
        try {
            Player.class.getMethod("setForcedPose", Pose.class).invoke(player, (Object) null);
        } catch (Throwable ignored) {
        }
        if (player.getPose() == Pose.SWIMMING) {
            player.setPose(Pose.STANDING);
        }
        AttributeInstance moveAttr = player.getAttribute(Attributes.MOVEMENT_SPEED);
        if (moveAttr != null && moveAttr.hasModifier(STARFALL_CRAWL_PACE_ID)) {
            moveAttr.removeModifier(STARFALL_CRAWL_PACE_ID);
        }
    }
}
