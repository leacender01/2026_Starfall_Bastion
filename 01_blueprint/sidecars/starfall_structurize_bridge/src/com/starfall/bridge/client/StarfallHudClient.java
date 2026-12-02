package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallHoloNetwork.SyncTelemetryPayload;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.client.event.RenderGuiLayerEvent;
import net.neoforged.neoforge.client.gui.VanillaGuiLayers;
import net.neoforged.neoforge.common.NeoForge;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public final class StarfallHudClient {
    private static volatile long personalCopper = 0L;
    private static volatile long teamCopper = 0L;
    private static volatile Map<String, Integer> cachedAmmo = Collections.emptyMap();
    private static volatile SyncTelemetryPayload cachedTelemetry = null;
    private static volatile int telemetryTurretLv = 0;
    private static volatile String telemetryTurretMode = "balanced";
    private static volatile int telemetryTurretKills = 0;
    private static volatile boolean telemetryBloodMoon = false;
    private static volatile int telemetryBatteriesAlive = 0;
    private static boolean initialized = false;

    private StarfallHudClient() {
    }

    public static void init() {
        if (initialized) return;
        initialized = true;
        StarfallHoloNetwork.setClientHudConsumer(payload -> applySync(payload.personalCopper(), payload.teamCopper(), payload.ammoCounts()));
        StarfallHoloNetwork.setClientDamagedConsumer(StarfallHoloBuilderClient::applyDamagedGhosts);
        StarfallHoloNetwork.setClientTelemetryConsumer(StarfallHudClient::applyTelemetry);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onRenderGui);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onRenderGuiLayerPre);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onLogout);
    }

    private static void onRenderGuiLayerPre(RenderGuiLayerEvent.Pre event) {
        if (VanillaGuiLayers.SCOREBOARD_SIDEBAR.equals(event.getName())) {
            Minecraft mc = Minecraft.getInstance();
            if (mc.screen instanceof AbstractContainerScreen<?> || mc.screen instanceof StarfallBuyShopScreen) {
                event.setCanceled(true);
            }
        }
    }

    public static void applyTelemetry(SyncTelemetryPayload payload) {
        cachedTelemetry = payload;
        if (payload == null) {
            telemetryTurretLv = 0;
            telemetryTurretMode = "balanced";
            telemetryTurretKills = 0;
            telemetryBloodMoon = false;
            telemetryBatteriesAlive = 0;
            return;
        }
        telemetryTurretLv = Math.max(0, payload.turretLv());
        telemetryTurretMode = payload.turretMode() == null ? "balanced" : payload.turretMode();
        telemetryTurretKills = Math.max(0, payload.turretKills());
        telemetryBloodMoon = payload.bloodMoonActive();
        telemetryBatteriesAlive = Math.max(0, payload.enemyBatteriesAlive());
    }

    public static void applySync(long personal, long team, Map<String, Integer> ammo) {
        personalCopper = Math.max(0L, personal);
        teamCopper = Math.max(0L, team);
        if (ammo == null || ammo.isEmpty()) {
            cachedAmmo = Collections.emptyMap();
        } else {
            cachedAmmo = Collections.unmodifiableMap(new LinkedHashMap<>(ammo));
        }
    }

    public static long getPersonalCopper() {
        return personalCopper;
    }

    public static long getTeamCopper() {
        return teamCopper;
    }

    public static Map<String, Integer> getCachedAmmo() {
        return cachedAmmo;
    }

    public static SyncTelemetryPayload getCachedTelemetry() {
        return cachedTelemetry;
    }

    public static int getTelemetryTurretLv() {
        return telemetryTurretLv;
    }

    public static String getTelemetryTurretMode() {
        return telemetryTurretMode;
    }

    public static int getTelemetryTurretKills() {
        return telemetryTurretKills;
    }

    public static boolean isTelemetryBloodMoon() {
        return telemetryBloodMoon;
    }

    public static int getTelemetryBatteriesAlive() {
        return telemetryBatteriesAlive;
    }

    public static String formatCoins(long copper) {
        long rem = Math.max(0L, copper);
        if (rem == 0L) return "0 銅";
        long gold = rem / 100L;
        rem %= 100L;
        long iron = rem / 10L;
        long cop = rem % 10L;
        StringBuilder sb = new StringBuilder();
        if (gold > 0L) sb.append(gold).append(" 金");
        if (iron > 0L) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(iron).append(" 鐵");
        }
        if (cop > 0L) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(cop).append(" 銅");
        }
        return sb.toString();
    }

    private static void onLogout(ClientPlayerNetworkEvent.LoggingOut event) {
        personalCopper = 0L;
        teamCopper = 0L;
        cachedAmmo = Collections.emptyMap();
        applyTelemetry(null);
    }

    private static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.player == null || mc.options == null || mc.options.hideGui) return;
        if (mc.screen != null) return;

        int screenW = mc.getWindow().getGuiScaledWidth();
        int screenH = mc.getWindow().getGuiScaledHeight();
        GuiGraphics gg = event.getGuiGraphics();

        if (telemetryBloodMoon) {
            int outer = 0x16660000;
            int inner = 0x34880000;
            gg.fill(0, 0, screenW, 14, outer);
            gg.fill(0, screenH - 14, screenW, screenH, outer);
            gg.fill(0, 14, 14, screenH - 14, outer);
            gg.fill(screenW - 14, 14, screenW, screenH - 14, outer);
            gg.fill(0, 0, screenW, 6, inner);
            gg.fill(0, screenH - 6, screenW, screenH, inner);
            gg.fill(0, 6, 6, screenH - 6, inner);
            gg.fill(screenW - 6, 6, screenW, screenH - 6, inner);
        }
        int x0 = 8;
        int spaceLeftOfOffhand = (screenW / 2) - 126 - x0;
        boolean stackAboveHotbar = (spaceLeftOfOffhand < 120);
        int maxAllowedRight = stackAboveHotbar
                ? Math.min(screenW - 8, (screenW / 2) - 96)
                : ((screenW / 2) - 126);
        int minBoxW = stackAboveHotbar ? 96 : 120;
        int maxBoxW = Math.max(minBoxW, maxAllowedRight - x0);

        String line1 = "§6💰 個人資金：§e" + formatCoins(personalCopper);
        String line2 = "§b🏦 團隊金庫：§f" + formatCoins(teamCopper);
        int w1 = mc.font.width(line1);
        int w2 = mc.font.width(line2);
        if (Math.max(w1, w2) + 18 > maxBoxW) {
            line1 = "§6💰 個人：§e" + formatCoins(personalCopper);
            line2 = "§b🏦 團隊：§f" + formatCoins(teamCopper);
            w1 = mc.font.width(line1);
            w2 = mc.font.width(line2);
        }

        int maxTextW = Math.max(w1, w2);
        int availTextW = Math.max(80, maxBoxW - 16);
        float textScale = (maxTextW > availTextW)
                ? Math.max(0.68f, (float) availTextW / (float) Math.max(1, maxTextW))
                : 1.0f;
        int boxW = Math.min(maxBoxW, Math.max(minBoxW, Math.round(maxTextW * textScale) + 16));
        int boxH = 28;
        int y0 = stackAboveHotbar ? (screenH - boxH - 28) : (screenH - boxH - 8);

        StarfallCelesTheme.drawHudBox(gg, x0, y0, boxW, boxH, StarfallCelesTheme.ACCENT);

        if (textScale < 0.99f) {
            gg.pose().pushPose();
            gg.pose().scale(textScale, textScale, 1.0f);
            gg.drawString(mc.font, line1, Math.round((x0 + 7) / textScale), Math.round((y0 + 5) / textScale), StarfallCelesTheme.TEXT_BRIGHT, true);
            gg.drawString(mc.font, line2, Math.round((x0 + 7) / textScale), Math.round((y0 + 16) / textScale), StarfallCelesTheme.TEXT, true);
            gg.pose().popPose();
        } else {
            gg.drawString(mc.font, line1, x0 + 8, y0 + 4, StarfallCelesTheme.TEXT_BRIGHT, true);
            gg.drawString(mc.font, line2, x0 + 8, y0 + 16, StarfallCelesTheme.TEXT, true);
        }
    }
}
