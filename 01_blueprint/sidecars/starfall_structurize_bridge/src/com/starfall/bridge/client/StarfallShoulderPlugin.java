package com.starfall.bridge.client;

import com.github.exopandora.shouldersurfing.api.client.event.ComputePlayerAimStateEvent;
import com.github.exopandora.shouldersurfing.api.client.event.ComputeTemporaryFirstPersonStateEvent;
import com.github.exopandora.shouldersurfing.api.event.IEventBus;
import com.github.exopandora.shouldersurfing.api.plugin.IShoulderSurfingPlugin;
import com.tacz.guns.api.client.gameplay.IClientPlayerGunOperator;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.LocalPlayer;

/**
 * B-05 ShoulderSurfing 5.3.1 plugin registered via shouldersurfing_plugin.json.
 * Forces ADS shoulder-aim / first-person scope view ONLY when TaCZ isAim() is genuinely active
 * and NOT suppressed by interact-latch.
 */
public final class StarfallShoulderPlugin implements IShoulderSurfingPlugin {
    public StarfallShoulderPlugin() {
    }

    @Override
    public void register(IEventBus eventBus) {
        eventBus.register(this::onComputePlayerAimState);
        eventBus.register(this::onComputeTemporaryFirstPerson);
    }

    private void onComputePlayerAimState(ComputePlayerAimStateEvent event) {
        if (event == null) return;
        Minecraft mc = Minecraft.getInstance();
        LocalPlayer lp = mc == null ? null : mc.player;
        if (lp == null || event.getEntity() != lp) return;
        if (StarfallClientInteractLatch.isAimSuppressed()) {
            event.setResult(false);
            return;
        }
        try {
            IClientPlayerGunOperator op = IClientPlayerGunOperator.fromLocalPlayer(lp);
            if (op != null && op.isAim()) {
                event.setResult(true);
            }
        } catch (Throwable ignored) {
        }
    }

    private void onComputeTemporaryFirstPerson(ComputeTemporaryFirstPersonStateEvent event) {
        if (event == null) return;
        Minecraft mc = Minecraft.getInstance();
        LocalPlayer lp = mc == null ? null : mc.player;
        if (lp == null) return;
        if (StarfallClientInteractLatch.isAimSuppressed()) {
            event.setResult(false);
            return;
        }
        try {
            IClientPlayerGunOperator op = IClientPlayerGunOperator.fromLocalPlayer(lp);
            if (op != null && op.isAim() && op.getClientAimingProgress(1.0f) >= 0.45f) {
                event.setResult(true);
            }
        } catch (Throwable ignored) {
        }
    }
}
