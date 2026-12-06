package com.starfall.bridge.mixin;

import com.starfall.bridge.client.StarfallClientPrefs;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.world.entity.Entity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import xaero.hud.minimap.element.render.MinimapElementRenderInfo;
import xaero.hud.minimap.radar.render.element.RadarRenderer;

@Mixin(value = RadarRenderer.class, remap = false)
public abstract class XaeroRadarRendererMixin {

    @Inject(
            method = "renderElement(Lnet/minecraft/world/entity/Entity;ZZDFDDLxaero/hud/minimap/element/render/MinimapElementRenderInfo;Lnet/minecraft/client/gui/GuiGraphics;Lnet/minecraft/client/renderer/MultiBufferSource$BufferSource;)Z",
            at = @At("HEAD"),
            cancellable = true
    )
    private void starfall$filterUnspottedHostiles(
            Entity entity,
            boolean highlighted,
            boolean outOfBounds,
            double optionalDepth,
            float optionalScale,
            double partialX,
            double partialY,
            MinimapElementRenderInfo renderInfo,
            GuiGraphics guiGraphics,
            MultiBufferSource.BufferSource vanillaBufferSource,
            CallbackInfoReturnable<Boolean> cir
    ) {
        if (!StarfallClientPrefs.shouldShowMinimapDot(entity)) {
            cir.setReturnValue(false);
        }
    }
}
