package com.starfall.bridge.client;

import com.starfall.bridge.StarfallVirtualEconomy;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.client.gui.screens.inventory.MerchantScreen;
import net.minecraft.world.entity.player.Inventory;
import net.neoforged.neoforge.client.event.ScreenEvent;
import net.neoforged.neoforge.common.NeoForge;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class StarfallAmmoShopHudClient {
    private static boolean initialized = false;
    private static Field leftPosField = null;
    private static Field topPosField = null;
    private static boolean posFieldsResolved = false;

    private static final Map<String, String> AMMO_LABELS = new LinkedHashMap<>();

    static {
        AMMO_LABELS.put("9mm", "9mm 手槍彈");
        AMMO_LABELS.put("45acp", ".45 ACP");
        AMMO_LABELS.put("556x45", "5.56步槍彈");
        AMMO_LABELS.put("762x39", "7.62突擊彈");
        AMMO_LABELS.put("762x54", "7.62x54狙擊");
        AMMO_LABELS.put("308", ".308 狙擊彈");
        AMMO_LABELS.put("12g", "12G 霰彈");
        AMMO_LABELS.put("50bmg", ".50 BMG");
        AMMO_LABELS.put("50ae", ".50 AE");
        AMMO_LABELS.put("338", ".338 麥格農");
        AMMO_LABELS.put("rpg_rocket", "RPG 火箭彈");
        AMMO_LABELS.put("40mm", "40mm 榴彈");
    }

    private StarfallAmmoShopHudClient() {
    }

    public static void init() {
        if (initialized) return;
        initialized = true;
        NeoForge.EVENT_BUS.addListener(StarfallAmmoShopHudClient::onScreenRenderPost);
    }

    private static void resolvePosFields() {
        if (posFieldsResolved) return;
        posFieldsResolved = true;
        try {
            leftPosField = AbstractContainerScreen.class.getDeclaredField("leftPos");
            leftPosField.setAccessible(true);
            topPosField = AbstractContainerScreen.class.getDeclaredField("topPos");
            topPosField.setAccessible(true);
        } catch (Throwable t) {
            for (Field f : AbstractContainerScreen.class.getDeclaredFields()) {
                if (f.getType() == int.class) {
                    f.setAccessible(true);
                    if (f.getName().contains("left")) leftPosField = f;
                    else if (f.getName().contains("top")) topPosField = f;
                }
            }
        }
    }

    private static int[] getGuiOrigin(MerchantScreen ms) {
        resolvePosFields();
        try {
            if (leftPosField != null && topPosField != null) {
                return new int[]{leftPosField.getInt(ms), topPosField.getInt(ms)};
            }
        } catch (Throwable ignored) {
        }
        return new int[]{(ms.width - 276) / 2, (ms.height - 166) / 2};
    }

    private static String friendlyAmmoLabel(String rawKey) {
        String k = rawKey;
        int colon = k.indexOf(':');
        if (colon >= 0 && colon + 1 < k.length()) k = k.substring(colon + 1);
        String mapped = AMMO_LABELS.get(k);
        if (mapped != null) return mapped;
        return (k.length() > 11) ? k.substring(0, 11) : k;
    }

    private static long computeLivePersonalCopper(Minecraft mc, MerchantScreen ms) {
        long base = StarfallHudClient.getPersonalCopper();
        long heldCoins = 0L;
        try {
            Inventory inv = mc.player.getInventory();
            if (inv != null) {
                for (int i = 0; i < 36; i++) {
                    heldCoins += StarfallVirtualEconomy.getCoinValue(inv.getItem(i));
                }
                heldCoins += StarfallVirtualEconomy.getCoinValue(inv.getItem(40));
            }
            if (ms.getMenu() != null) {
                heldCoins += StarfallVirtualEconomy.getCoinValue(ms.getMenu().getCarried());
            }
        } catch (Throwable ignored) {
        }
        return base + heldCoins;
    }

    private static void onScreenRenderPost(ScreenEvent.Render.Post event) {
        if (!(event.getScreen() instanceof MerchantScreen ms)) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.player == null) return;

        int[] pos = getGuiOrigin(ms);
        int leftPos = pos[0];
        int topPos = pos[1];
        GuiGraphics gg = event.getGuiGraphics();

        // Compact digital balance badge centered above merchant window & clamped to viewport
        long livePersonal = computeLivePersonalCopper(mc, ms);
        long teamTotal = StarfallHudClient.getTeamCopper();
        String balText = "§6💰 個人總資金：§e" + StarfallHudClient.formatCoins(livePersonal)
                + "  §7|  §b🏦 團隊金庫：§f" + StarfallHudClient.formatCoins(teamTotal);
        int maxBadgeW = Math.max(160, Math.min(276, ms.width - 12));
        int rawBalW = mc.font.width(balText);
        float badgeScale = (rawBalW + 14 > maxBadgeW)
                ? Math.max(0.68f, (float) (maxBadgeW - 14) / (float) Math.max(1, rawBalW))
                : 1.0f;
        int badgeW = Math.min(maxBadgeW, Math.max(176, Math.round(rawBalW * badgeScale) + 14));
        int bx0 = Math.max(6, Math.min(ms.width - badgeW - 6, leftPos + (276 - badgeW) / 2));
        int by0 = Math.max(2, topPos - 18);
        gg.pose().pushPose();
        gg.pose().translate(0.0f, 0.0f, 360.0f);
        gg.fill(bx0, by0, bx0 + badgeW, by0 + 15, StarfallCelesTheme.CHASSIS_BG);
        gg.fill(bx0, by0, bx0 + 3, by0 + 15, StarfallCelesTheme.ACCENT);
        StarfallCelesTheme.drawOutline(gg, bx0, by0, badgeW, 15, StarfallCelesTheme.STEEL_BORDER);
        gg.fill(bx0, by0, bx0 + badgeW, by0 + 1, StarfallCelesTheme.ACCENT_2);
        if (badgeScale < 0.99f) {
            gg.pose().pushPose();
            gg.pose().scale(badgeScale, badgeScale, 1.0f);
            gg.drawString(mc.font, balText, Math.round((bx0 + 7) / badgeScale), Math.round((by0 + 4) / badgeScale), 0xFFF8FAFC, true);
            gg.pose().popPose();
        } else {
            gg.drawString(mc.font, balText, bx0 + 7, by0 + 3, 0xFFF8FAFC, true);
        }
        gg.pose().popPose();

        // Display Virtual Ammo Inventory below MerchantScreen so player inventory slots stay completely unobstructed
        String title = ms.getTitle() != null ? ms.getTitle().getString() : "";
        if (!title.contains("彈藥入庫") && !title.contains("大批發彈藥")) return;

        Map<String, Integer> ammoMap = StarfallHudClient.getCachedAmmo();
        List<Map.Entry<String, Integer>> rows = new ArrayList<>();
        for (Map.Entry<String, Integer> e : ammoMap.entrySet()) {
            if (e.getKey() != null && e.getKey().startsWith("pool:")) continue;
            if (e.getValue() != null && e.getValue() > 0) {
                rows.add(e);
            }
        }
        for (String defKey : AMMO_LABELS.keySet()) {
            if (rows.size() >= 12) break;
            boolean exists = false;
            for (Map.Entry<String, Integer> e : rows) {
                String shortK = e.getKey();
                int c = shortK.indexOf(':');
                if (c >= 0) shortK = shortK.substring(c + 1);
                if (shortK.equals(defKey)) {
                    exists = true;
                    break;
                }
            }
            if (!exists) {
                rows.add(Map.entry(defKey, 0));
            }
        }

        boolean placeBelowFull = (topPos + 166 + 68 <= ms.height - 4);
        boolean placeBelowCompact = (!placeBelowFull && topPos + 166 + 34 <= ms.height - 2);
        int rightWingSpace = ms.width - (leftPos + 276) - 10;
        int leftWingSpace = leftPos - 10;
        boolean sideWing = (!placeBelowFull && !placeBelowCompact);

        int w;
        int x0;
        int y0;
        int h;
        int cols;
        int maxItems;
        int rowStep;
        if (placeBelowFull) {
            w = Math.min(276, ms.width - 12);
            x0 = Math.max(6, Math.min(ms.width - w - 6, leftPos));
            y0 = topPos + 169;
            h = 66;
            cols = 3;
            maxItems = 12;
            rowStep = 12;
        } else if (placeBelowCompact) {
            w = Math.min(276, ms.width - 12);
            x0 = Math.max(6, Math.min(ms.width - w - 6, leftPos));
            y0 = topPos + 167;
            h = 33;
            cols = 4;
            maxItems = 8;
            rowStep = 9;
        } else if (rightWingSpace >= 132) {
            w = Math.min(168, rightWingSpace);
            x0 = leftPos + 276 + 6;
            y0 = Math.max(6, topPos);
            h = Math.min(166, ms.height - y0 - 6);
            cols = 1;
            maxItems = 10;
            rowStep = 13;
        } else if (leftWingSpace >= 132) {
            w = Math.min(168, leftWingSpace);
            x0 = leftPos - w - 6;
            y0 = Math.max(6, topPos);
            h = Math.min(166, ms.height - y0 - 6);
            cols = 1;
            maxItems = 10;
            rowStep = 13;
        } else {
            w = Math.min(276, ms.width - 12);
            x0 = Math.max(6, Math.min(ms.width - w - 6, leftPos));
            y0 = Math.max(2, ms.height - 28);
            h = 26;
            cols = 4;
            maxItems = 4;
            rowStep = 9;
        }

        gg.pose().pushPose();
        gg.pose().translate(0.0f, 0.0f, 350.0f);

        int hdrH = (placeBelowCompact || (sideWing && h < 60)) ? 11 : 14;
        gg.fill(x0, y0, x0 + w, y0 + h, StarfallCelesTheme.CHASSIS_BG);
        gg.fill(x0, y0, x0 + w, y0 + hdrH, StarfallCelesTheme.SURFACE);
        gg.fill(x0, y0, x0 + 3, y0 + h, StarfallCelesTheme.ACCENT);
        StarfallCelesTheme.drawOutline(gg, x0, y0, w, h, StarfallCelesTheme.STEEL_BORDER);
        gg.fill(x0, y0, x0 + w, y0 + 1, StarfallCelesTheme.ACCENT);
        gg.fill(x0, y0 + hdrH - 1, x0 + w, y0 + hdrH, StarfallCelesTheme.ACCENT);
        String hdrTitle = sideWing ? "§b§l虛擬彈藥庫" : "§b§l虛擬彈藥庫總覽 §7(免佔格・點擊直充)";
        if (placeBelowCompact || sideWing) {
            gg.pose().pushPose();
            float hs = 0.78f;
            gg.pose().scale(hs, hs, 1.0f);
            gg.drawString(mc.font, hdrTitle, Math.round((x0 + 5) / hs), Math.round((y0 + 2) / hs), 0xFFF8FAFC, true);
            gg.pose().popPose();
        } else {
            gg.drawString(mc.font, hdrTitle, x0 + 5, y0 + 3, 0xFFF8FAFC, true);
        }

        int colW = (w - 8) / cols;
        int startY = y0 + hdrH + 3;
        float s = (placeBelowCompact || (sideWing && h < 60)) ? 0.72f : 0.78f;
        for (int i = 0; i < Math.min(maxItems, rows.size()); i++) {
            int col = i % cols;
            int row = i / cols;
            int rx = x0 + 5 + col * colW;
            int ry = startY + row * rowStep;
            if (ry + 7 > y0 + h - 2) break;
            Map.Entry<String, Integer> entry = rows.get(i);
            int cnt = entry.getValue();
            String label = friendlyAmmoLabel(entry.getKey());
            String txt = (cnt > 0 ? "§f" : "§7") + label + ": " + (cnt > 0 ? "§e" : "§8") + cnt;

            gg.pose().pushPose();
            gg.pose().scale(s, s, 1.0f);
            gg.drawString(mc.font, txt, Math.round(rx / s), Math.round(ry / s), 0xFFF8FAFC, false);
            gg.pose().popPose();
        }

        gg.pose().popPose();
    }
}
