package com.starfall.bridge.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.Camera;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.phys.Vec3;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.fml.event.lifecycle.FMLClientSetupEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import org.joml.Quaternionf;
import org.joml.Vector3f;

import java.util.Iterator;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * M5 Borderless Tactical Callout Overlay.
 * Consumes NpcCalloutPayload with strict anti-clutter caps:
 * - Max 2 simultaneous callout bubbles
 * - >= 7s cooldown per squadId
 * - Hidden when entity is > 24m from player
 * - 0.75x scale borderless projected text
 */
public final class StarfallCalloutOverlay {
    private static final int MAX_SIMULTANEOUS = 2;
    private static final long SQUAD_COOLDOWN_MS = 7000L;
    private static final double MAX_RANGE_SQ = 24.0 * 24.0;
    private static final float TEXT_SCALE = 0.75F;

    private static final List<ActiveCallout> ACTIVE_CALLOUTS = new LinkedList<>();
    private static final Map<String, Long> SQUAD_LAST_MS = new ConcurrentHashMap<>();

    private record ActiveCallout(int entityId, String squadId, String text, int color, long expiresAtMs) {
    }

    private StarfallCalloutOverlay() {
    }

    @EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT, bus = EventBusSubscriber.Bus.MOD)
    public static final class ModBus {
        @SubscribeEvent
        public static void onClientSetup(FMLClientSetupEvent event) {
            StarfallHoloNetwork.registerNpcCalloutConsumer(StarfallCalloutOverlay::onCallout);
        }
    }

    @EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT)
    public static final class GameBus {
        @SubscribeEvent
        public static void onRenderGuiPost(RenderGuiEvent.Post event) {
            renderOverlay(event.getGuiGraphics());
        }
    }

    private static synchronized void onCallout(StarfallHoloNetwork.NpcCalloutPayload payload) {
        if (payload == null || payload.shortText() == null || payload.shortText().isEmpty()) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null || mc.player == null) return;

        Entity speaker = mc.level.getEntity(payload.entityId());
        if (speaker == null || speaker.distanceToSqr(mc.player) > MAX_RANGE_SQ) {
            return;
        }

        long now = System.currentTimeMillis();
        String squad = (payload.squadId() == null || payload.squadId().isEmpty()) ? ("ent_" + payload.entityId()) : payload.squadId();
        Long last = SQUAD_LAST_MS.get(squad);
        if (last != null && (now - last) < SQUAD_COOLDOWN_MS) {
            return;
        }

        pruneExpired(now);
        // Replace existing from same speaker if present, otherwise enforce max 2
        ACTIVE_CALLOUTS.removeIf(c -> c.entityId() == payload.entityId());
        while (ACTIVE_CALLOUTS.size() >= MAX_SIMULTANEOUS) {
            ACTIVE_CALLOUTS.remove(0);
        }

        long ttlMs = Math.max(1800L, Math.min(4500L, payload.ttlTicks() * 50L));
        int color = colorForEvent(payload.eventType());
        ACTIVE_CALLOUTS.add(new ActiveCallout(payload.entityId(), squad, payload.shortText(), color, now + ttlMs));
        SQUAD_LAST_MS.put(squad, now);
    }

    private static int colorForEvent(String eventType) {
        if (eventType == null) return StarfallCelesTheme.TEXT_BRIGHT;
        return switch (eventType.toUpperCase()) {
            case "MEDIC_SOS", "RELOAD_COVER", "GRENADE" -> StarfallCelesTheme.AMBER;
            case "FLANK", "SPOTTER" -> StarfallCelesTheme.RED;
            case "REVIVE", "HEAL" -> StarfallCelesTheme.GREEN;
            default -> StarfallCelesTheme.ACCENT;
        };
    }

    private static void pruneExpired(long now) {
        Iterator<ActiveCallout> it = ACTIVE_CALLOUTS.iterator();
        while (it.hasNext()) {
            if (it.next().expiresAtMs() <= now) {
                it.remove();
            }
        }
    }

    private static void renderOverlay(GuiGraphics gfx) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null || mc.player == null || mc.screen != null) return;

        List<ActiveCallout> snapshot;
        long now = System.currentTimeMillis();
        synchronized (StarfallCalloutOverlay.class) {
            pruneExpired(now);
            if (ACTIVE_CALLOUTS.isEmpty()) return;
            snapshot = List.copyOf(ACTIVE_CALLOUTS);
        }

        Camera cam = mc.gameRenderer.getMainCamera();
        Vec3 camPos = cam.getPosition();
        Quaternionf invCamRot = new Quaternionf(cam.rotation()).conjugate();
        int sw = mc.getWindow().getGuiScaledWidth();
        int sh = mc.getWindow().getGuiScaledHeight();
        double fovDeg = mc.options.fov().get();
        double tanHalfFov = Math.tan(Math.toRadians(fovDeg * 0.5));
        double aspect = (double) sw / Math.max(1.0, sh);
        Font font = mc.font;

        for (ActiveCallout c : snapshot) {
            Entity ent = mc.level.getEntity(c.entityId());
            if (ent == null || ent.distanceToSqr(mc.player) > MAX_RANGE_SQ) continue;

            Vec3 target = ent.position().add(0.0, ent.getBbHeight() + 0.52, 0.0);
            Vector3f rel = new Vector3f(
                    (float) (target.x - camPos.x),
                    (float) (target.y - camPos.y),
                    (float) (target.z - camPos.z)
            );
            rel.rotate(invCamRot);
            // In camera space, forward is -Z
            float depth = -rel.z;
            if (depth <= 0.35F) continue;

            float ndcX = (float) (rel.x / (depth * tanHalfFov * aspect));
            float ndcY = (float) (rel.y / (depth * tanHalfFov));
            if (Math.abs(ndcX) > 1.05F || Math.abs(ndcY) > 1.05F) continue;

            float sx = (ndcX * 0.5F + 0.5F) * sw;
            float sy = (-ndcY * 0.5F + 0.5F) * sh;

            PoseStack pose = gfx.pose();
            pose.pushPose();
            pose.translate(sx, sy, 0.0F);
            pose.scale(TEXT_SCALE, TEXT_SCALE, 1.0F);
            int tw = font.width(c.text());
            gfx.drawString(font, c.text(), -tw / 2, -4, c.color(), true);
            pose.popPose();
        }
    }
}
