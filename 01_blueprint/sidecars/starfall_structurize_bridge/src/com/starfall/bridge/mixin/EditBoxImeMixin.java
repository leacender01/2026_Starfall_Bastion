package com.starfall.bridge.mixin;

import com.starfall.bridge.StarfallTextNormalizer;
import net.minecraft.client.gui.components.EditBox;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/**
 * Normalizes full-width ASCII letters, digits, slash (／ -> /), and full-width spaces in all EditBoxes.
 */
@Mixin(value = EditBox.class, remap = false)
public abstract class EditBoxImeMixin {

    @Shadow
    public abstract String getValue();

    @ModifyVariable(method = "charTyped", at = @At("HEAD"), argsOnly = true, ordinal = 0)
    private char starfall$normalizeFullWidthChar(char codePoint) {
        return StarfallTextNormalizer.normalizeTypedChar(codePoint, this.getValue());
    }

    @ModifyVariable(method = "insertText", at = @At("HEAD"), argsOnly = true, ordinal = 0)
    private String starfall$normalizeFullWidthInsert(String textToWrite) {
        return StarfallTextNormalizer.normalizeInsertedText(textToWrite, this.getValue());
    }
}
