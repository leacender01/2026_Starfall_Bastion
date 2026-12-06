package com.starfall.bridge.mixin;

import com.starfall.bridge.client.StarfallClientPrefs;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import xaero.common.minimap.render.MinimapRenderer;

@Mixin(value = MinimapRenderer.class, remap = false)
public abstract class XaeroMinimapRendererMixin {

    @Inject(method = "getRenderAngle", at = @At("HEAD"), cancellable = true)
    private void starfall$respectLockNorth(boolean lockedNorth, CallbackInfoReturnable<Double> cir) {
        if (StarfallClientPrefs.lockNorth) {
            cir.setReturnValue(90.0D);
        }
    }
}
