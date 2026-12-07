package com.starfall.bridge.mixin;

import com.starfall.bridge.client.StarfallClientPrefs;
import net.minecraft.client.gui.GuiGraphics;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.ModifyVariable;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import xaero.common.graphics.CustomVertexConsumers;
import xaero.common.minimap.MinimapProcessor;
import xaero.common.minimap.render.MinimapRenderer;
import xaero.hud.minimap.module.MinimapSession;

@Mixin(value = MinimapRenderer.class, remap = false)
public abstract class XaeroMinimapRendererMixin {
    @Unique
    private static final int STARFALL_MINIMAP_X = 6;
    @Unique
    private static final int STARFALL_MINIMAP_Y = 6;
    @Unique
    private static final int STARFALL_MINIMAP_MAX_BOX = 144;
    @Unique
    private boolean starfall$scaledPose = false;

    @Inject(method = "getRenderAngle", at = @At("HEAD"), cancellable = true)
    private void starfall$respectLockNorth(boolean lockedNorth, CallbackInfoReturnable<Double> cir) {
        if (StarfallClientPrefs.lockNorth) {
            cir.setReturnValue(90.0D);
        }
    }

    @ModifyVariable(method = "renderMinimap", at = @At("HEAD"), argsOnly = true, ordinal = 0)
    private int starfall$enforceTopLeftX(int x, MinimapSession session, GuiGraphics gfx, MinimapProcessor minimap) {
        if (minimap == null || !minimap.isEnlargedMap()) {
            return STARFALL_MINIMAP_X;
        }
        return x;
    }

    @ModifyVariable(method = "renderMinimap", at = @At("HEAD"), argsOnly = true, ordinal = 1)
    private int starfall$enforceTopLeftY(int y, MinimapSession session, GuiGraphics gfx, MinimapProcessor minimap) {
        if (minimap == null || !minimap.isEnlargedMap()) {
            return STARFALL_MINIMAP_Y;
        }
        return y;
    }

    @Inject(method = "renderMinimap", at = @At("HEAD"))
    private void starfall$clampMinimapSizeHead(
            MinimapSession minimapSession,
            GuiGraphics guiGraphics,
            MinimapProcessor minimap,
            int x,
            int y,
            int width,
            int height,
            double scale,
            int size,
            float partial,
            CustomVertexConsumers cvc,
            CallbackInfo ci
    ) {
        this.starfall$scaledPose = false;
        if (guiGraphics != null && (minimap == null || !minimap.isEnlargedMap()) && size > STARFALL_MINIMAP_MAX_BOX) {
            float s = (float) STARFALL_MINIMAP_MAX_BOX / (float) size;
            guiGraphics.pose().pushPose();
            guiGraphics.pose().translate(STARFALL_MINIMAP_X, STARFALL_MINIMAP_Y, 0.0F);
            guiGraphics.pose().scale(s, s, 1.0F);
            guiGraphics.pose().translate(-STARFALL_MINIMAP_X, -STARFALL_MINIMAP_Y, 0.0F);
            this.starfall$scaledPose = true;
        }
    }

    @Inject(method = "renderMinimap", at = @At("RETURN"))
    private void starfall$clampMinimapSizeReturn(
            MinimapSession minimapSession,
            GuiGraphics guiGraphics,
            MinimapProcessor minimap,
            int x,
            int y,
            int width,
            int height,
            double scale,
            int size,
            float partial,
            CustomVertexConsumers cvc,
            CallbackInfo ci
    ) {
        if (this.starfall$scaledPose && guiGraphics != null) {
            guiGraphics.pose().popPose();
            this.starfall$scaledPose = false;
        }
    }
}
