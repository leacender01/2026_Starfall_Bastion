package com.starfall.bridge.mixin;

import com.starfall.bridge.client.StarfallClientInteractLatch;
import com.tacz.guns.client.input.AimKey;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(value = AimKey.class, remap = false)
public abstract class AimKeyMixin {

    @Inject(method = "onAimPress", at = @At("HEAD"), cancellable = true)
    private static void starfall$blockAimPressOnInteract(CallbackInfoReturnable<Boolean> cir) {
        if (StarfallClientInteractLatch.isAimSuppressed() || StarfallClientInteractLatch.isCrosshairOnInteractable()) {
            if (StarfallClientInteractLatch.isCrosshairOnInteractable()) {
                StarfallClientInteractLatch.latchInteractSuppression();
            }
            cir.setReturnValue(false);
        }
    }

    @Inject(method = "onAimHoldingPreInput", at = @At("HEAD"), cancellable = true)
    private static void starfall$blockAimHoldingOnInteract(ClientTickEvent.Post event, CallbackInfo ci) {
        if (StarfallClientInteractLatch.isAimSuppressed()) {
            ci.cancel();
        }
    }

    @Inject(method = "onAimInput", at = @At("HEAD"), cancellable = true)
    private static void starfall$blockAimInputOnInteract(boolean isPress, CallbackInfoReturnable<Boolean> cir) {
        if (StarfallClientInteractLatch.isAimSuppressed()) {
            cir.setReturnValue(false);
        }
    }
}
