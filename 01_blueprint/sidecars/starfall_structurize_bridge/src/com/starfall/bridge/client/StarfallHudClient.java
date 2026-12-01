package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.common.NeoForge;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public final class StarfallHudClient {
    private static volatile long personalCopper = 0L;
    private static volatile long teamCopper = 0L;
    private static volatile Map<String, Integer> cachedAmmo = Collections.emptyMap();
    private static boolean initialized = false;

    private StarfallHudClient() {
    }

    public static void init() {
        if (initialized) return;
        initialized = true;
        StarfallHoloNetwork.setClientHudConsumer(payload -> applySync(payload.personalCopper(), payload.teamCopper(), payload.ammoCounts()));
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onRenderGui);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onLogout);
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
    }

    private static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.player == null || mc.options == null || mc.options.hideGui) return;
        if (mc.screen != null) return;

        String line1 = "§6💰 個人資金：§e" + formatCoins(personalCopper);
        String line2 = "§b🏦 團隊金庫：§f" + formatCoins(teamCopper);
        int w1 = mc.font.width(line1);
        int w2 = mc.font.width(line2);
        int boxW = Math.max(138, Math.max(w1, w2) + 18);
        int boxH = 28;
        int screenH = mc.getWindow().getGuiScaledHeight();
        int x0 = 8;
        int y0 = screenH - boxH - 8;

        GuiGraphics gg = event.getGuiGraphics();
        gg.fill(x0, y0, x0 + boxW, y0 + boxH, 0xC809101D);
        gg.fill(x0, y0, x0 + 3, y0 + boxH, 0xFFF59E0B);
        gg.fill(x0, y0, x0 + boxW, y0 + 1, 0x99F59E0B);
        gg.fill(x0, y0 + boxH - 1, x0 + boxW, y0 + boxH, 0x9938BDF8);
        gg.fill(x0 + boxW - 1, y0, x0 + boxW, y0 + boxH, 0x6638BDF8);

        gg.drawString(mc.font, line1, x0 + 8, y0 + 4, 0xFFF8FAFC, true);
        gg.drawString(mc.font, line2, x0 + 8, y0 + 16, 0xFFE2E8F0, true);
    }
}
