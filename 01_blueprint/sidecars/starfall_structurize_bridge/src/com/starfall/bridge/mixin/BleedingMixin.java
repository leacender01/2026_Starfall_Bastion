package com.starfall.bridge.mixin;

import com.starfall.bridge.IStarfallBleeding;
import com.starfall.bridge.StarfallCarryState;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import team.creative.playerrevive.PlayerRevive;
import team.creative.playerrevive.cap.Bleeding;
import team.creative.playerrevive.server.PlayerReviveServer;

@Mixin(value = Bleeding.class, remap = false)
public abstract class BleedingMixin implements IStarfallBleeding {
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
        if (player != null && !player.level().isClientSide() && StarfallCarryState.isBeingCarried(player)) {
            player.fallDistance = 0.0f;
        }
    }
}
