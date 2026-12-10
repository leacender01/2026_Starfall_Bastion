package com.starfall.bridge.mixin;

import com.starfall.bridge.client.StarfallImeGuardClient;
import net.minecraft.client.KeyboardHandler;
import org.lwjgl.glfw.GLFW;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Recovers physical GLFW keys from OS scancodes when Windows IME sends GLFW_KEY_UNKNOWN (-1) during gameplay.
 */
@Mixin(value = KeyboardHandler.class, remap = false)
public abstract class KeyboardHandlerImeMixin {
    @Unique
    private static final ThreadLocal<Boolean> STARFALL_RECOVERING = ThreadLocal.withInitial(() -> Boolean.FALSE);

    @Inject(method = "keyPress", at = @At("HEAD"), cancellable = true)
    private void starfall$recoverUnknownImeKey(long window, int key, int scancode, int action, int modifiers, CallbackInfo ci) {
        if (Boolean.TRUE.equals(STARFALL_RECOVERING.get())) return;
        if (key == GLFW.GLFW_KEY_UNKNOWN && scancode != 0 && StarfallImeGuardClient.shouldRecoverGameplayKey()) {
            int recovered = StarfallImeGuardClient.recoverGlfwKey(scancode);
            if (recovered != GLFW.GLFW_KEY_UNKNOWN) {
                ci.cancel();
                STARFALL_RECOVERING.set(Boolean.TRUE);
                try {
                    ((KeyboardHandler) (Object) this).keyPress(window, recovered, scancode, action, modifiers);
                } finally {
                    STARFALL_RECOVERING.set(Boolean.FALSE);
                }
            }
        }
    }
}
