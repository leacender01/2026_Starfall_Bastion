package com.starfall.bridge.mixin;

import com.starfall.bridge.StarfallCarryState;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import team.creative.playerrevive.server.ReviveEventServer;

@Mixin(value = ReviveEventServer.class, remap = false)
public abstract class ReviveEventServerMixin {

    @Inject(method = "playerInteract", at = @At("HEAD"), cancellable = true)
    private void starfall$handleShiftShoulderCarry(PlayerInteractEvent.EntityInteract event, CallbackInfo ci) {
        if (event == null || event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (event.getHand() != InteractionHand.MAIN_HAND) return;
        if (!(event.getEntity() instanceof ServerPlayer carrier)) return;
        if (!carrier.isShiftKeyDown()) return;

        if (StarfallCarryState.isCarryingWounded(carrier)) {
            StarfallCarryState.dropCarriedWounded(carrier);
            event.setCancellationResult(InteractionResult.CONSUME);
            event.setCanceled(true);
            ci.cancel();
            return;
        }
        if (event.getTarget() instanceof ServerPlayer wounded) {
            if (StarfallCarryState.toggleCarry(carrier, wounded)) {
                event.setCancellationResult(InteractionResult.CONSUME);
                event.setCanceled(true);
                ci.cancel();
            }
        }
    }
}
