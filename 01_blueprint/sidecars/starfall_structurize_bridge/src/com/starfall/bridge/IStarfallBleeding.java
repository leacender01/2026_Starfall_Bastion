package com.starfall.bridge;

import net.minecraft.world.entity.player.Player;

/**
 * Mixin accessor bridge for team.creative.playerrevive.cap.Bleeding.
 * Advances revive progress for non-player AI medics without triggering
 * Bleeding.revivingPlayers Player-only casts.
 */
public interface IStarfallBleeding {
    boolean starfall$aiMedicReviveStep(Player downed, float step);

    float starfall$getProgress();
}
