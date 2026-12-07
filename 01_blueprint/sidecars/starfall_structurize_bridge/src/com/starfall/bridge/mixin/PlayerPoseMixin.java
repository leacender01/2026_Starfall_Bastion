package com.starfall.bridge.mixin;

import net.minecraft.world.entity.Pose;
import net.minecraft.world.entity.player.Player;
import net.neoforged.neoforge.attachment.IAttachmentHolder;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import team.creative.playerrevive.PlayerRevive;

/**
 * Enforces physical prone/crawl pose (Pose.SWIMMING -> 0.6m hitbox) on both
 * client and server whenever a player is bleeding/downed via PlayerRevive.
 */
@Mixin(value = Player.class, remap = false)
public abstract class PlayerPoseMixin {

    @Inject(method = "updatePlayerPose", at = @At("TAIL"))
    private void starfall$enforceDownedCrawlPose(CallbackInfo ci) {
        Player self = (Player) (Object) this;
        if (self == null) return;
        try {
            IAttachmentHolder holder = (IAttachmentHolder) (Object) self;
            if (PlayerRevive.BLEEDING != null
                    && holder.hasData(PlayerRevive.BLEEDING)
                    && holder.getData(PlayerRevive.BLEEDING).isBleeding()) {
                if (self.getPose() != Pose.SWIMMING) {
                    self.setPose(Pose.SWIMMING);
                }
                if (self.isSprinting()) {
                    self.setSprinting(false);
                }
            }
        } catch (Throwable ignored) {
        }
    }
}
