package com.starfall.bridge.mixin;

import com.starfall.bridge.client.StarfallClientInteractLatch;
import com.tacz.guns.client.event.ClientPreventGunClick;
import net.neoforged.neoforge.client.event.InputEvent;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = ClientPreventGunClick.class, remap = false)
public abstract class ClientPreventGunClickMixin {

    @Inject(method = "onClickInput", at = @At("HEAD"), cancellable = true)
    private static void starfall$latchInteractOverGunUse(
            InputEvent.InteractionKeyMappingTriggered event,
            CallbackInfo ci
    ) {
        if (event != null && event.isUseItem() && StarfallClientInteractLatch.isCrosshairOnInteractable()) {
            StarfallClientInteractLatch.latchInteractSuppression();
            ci.cancel();
        }
    }
}
