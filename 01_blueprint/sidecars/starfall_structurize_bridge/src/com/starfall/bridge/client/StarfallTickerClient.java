package com.starfall.bridge.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.BossHealthOverlay;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.client.event.ClientChatReceivedEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.common.NeoForge;

import java.lang.reflect.Field;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;

public final class StarfallTickerClient {
    private static final class TickerItem {
        final String displayText;
        final String plainText;
        final boolean alert;

        TickerItem(String displayText, String plainText, boolean alert) {
            this.displayText = displayText;
            this.plainText = plainText;
            this.alert = alert;
        }
    }

    private static final String[] KEEP_IN_CHAT_ALERT_PREFIXES = {};

    private static final String[] MARQUEE_PREFIXES = {
            "[核心受襲警報]",
            "[北門",
            "[南門",
            "[東門",
            "[西門",
            "[城門",
            "[血月警報]",
            "[血月迫擊砲陣地警報！]",
            "[血月菁英事件鏈",
            "[工兵破門警告]",
            "[防衛警報]",
            "[基地發電廠",
            "[電廠受襲]",
            "[電網突襲警訊]",
            "[飛彈命中防線！]",
            "[Ballistix 空襲預警！]",
            "[反裝甲警報]",
            "[離子風暴壓降警告！]",
            "[酸雨腐蝕",
            "[末日酸雨警報]",
            "[高壓雷暴警報]",
            "[高壓落雷",
            "[旋風氣旋警報]",
            "[濃霧沙塵暴警報]",
            "[進攻方位鎖定]",
            "[最終警報]",
            "[星殞戰報]",
            "[星殞核心]",
            "[星殞堡壘]",
            "[星殞氣象]",
            "[星殞警報]",
            "[測試快進]",
            "[戰地據點",
            "[據點",
            "[前哨",
            "[全域多戰線開啟]",
            "[基地軍需官",
            "[防衛通知]",
            "[核心升級",
            "[核心防線重整]",
            "[核心決戰",
            "[礦點哨站",
            "[武裝護衛車隊",
            "[車隊返抵卸貨",
            "[採礦陣列",
            "[第 ",
            "[今夜屍潮",
            "[屍潮",
            "[黎明破曉",
            "[夜間預警]",
            "[夜間戰場",
            "[昨日夜戰王牌",
            "[黃昏戰備提醒",
            "[雷達掃蕩]",
            "[電網",
            "[電廠",
            "[緊急空投",
            "[荒野空投",
            "[戰術空襲]",
            "[空降增援]",
            "[兵營軍備",
            "[基地升級",
            "[基地擴建",
            "[基地砲塔",
            "[避雷針攔截]",
            "[CelesTech 氣象護盾",
            "[防空系統攔截成功！]",
            "[備用電池組併網穩壓！]",
            "[基地駐軍補充]",
            "[基地金庫]",
            "[基地建設",
            "[防禦工事遭破拆]",
            "[MFFS",
            "[軌道掃射]",
            "[新星齊射]",
            "[砲塔目標",
            "[護盾過載",
            "[裝甲護航",
            "[全隊彈藥空投",
            "[軌道雷射",
            "[遠程戰報]",
            "[遠程失守]",
            "[迫擊砲陣地",
            "[血月反攻",
            "[主堡增援]",
            "[NPC 解鎖]",
            "[新軍需官",
            "[T0 設施",
            "[Lv1 防線",
            "[工程無人機",
            "[冷戰保護]",
            "[公共資源池]"
    };

    private static final Deque<TickerItem> QUEUE = new ArrayDeque<>();
    private static boolean initialized = false;
    private static Field bossMapField = null;
    private static boolean bossFieldResolved = false;

    private static TickerItem currentItem = null;
    private static long itemStartNanos = 0L;
    private static int currentTextWidthPx = 0;

    private StarfallTickerClient() {
    }

    public static void init() {
        if (initialized) return;
        initialized = true;
        NeoForge.EVENT_BUS.addListener(ClientChatReceivedEvent.System.class, StarfallTickerClient::onChatReceived);
        NeoForge.EVENT_BUS.addListener(StarfallTickerClient::onRenderGui);
    }

    private static void onChatReceived(ClientChatReceivedEvent event) {
        if (event == null || event.getMessage() == null) return;
        if (event instanceof ClientChatReceivedEvent.System sys && sys.isOverlay()) return;
        Component comp = event.getMessage();
        String raw = comp.getString();
        if (raw == null || raw.isEmpty()) return;
        String plain = stripColors(raw).trim();
        if (plain.isEmpty()) return;

        // Dedicated marquee-only feed pushed by Starfall core/periodic status ticker
        if (plain.startsWith("[戰報跑馬燈]")) {
            String strippedDisplay = removeTickerTag(raw).trim();
            String strippedPlain = plain.substring("[戰報跑馬燈]".length()).trim();
            if (!strippedPlain.isEmpty()) {
                enqueue(strippedDisplay.isEmpty() ? strippedPlain : strippedDisplay, strippedPlain, isAlertText(strippedPlain));
            }
            event.setCanceled(true);
            return;
        }

        if (isKeepInChatAlert(plain)) {
            enqueue(raw.trim(), plain, true);
            return;
        }

        if (shouldCapture(plain)) {
            enqueue(raw.trim(), plain, isAlertText(plain));
            event.setCanceled(true);
        }
    }

    private static String normalizeForPrefix(String plain) {
        if (plain == null) return "";
        int i = 0;
        int n = plain.length();
        while (i < n) {
            char c = plain.charAt(i);
            if (c == '\u26A0' || c == '\uFE0F' || Character.isWhitespace(c)) {
                i++;
            } else {
                break;
            }
        }
        return i > 0 ? plain.substring(i) : plain;
    }

    private static boolean isKeepInChatAlert(String plain) {
        return false;
    }

    private static boolean shouldCapture(String plain) {
        if (plain.contains("防線遭突破") || plain.contains("遭攻破") || plain.contains("城牆遭破壞")) {
            return true;
        }
        String norm = normalizeForPrefix(plain);
        String[] prefixes = StarfallUiContent.stringList("ticker.marquee_prefixes", MARQUEE_PREFIXES);
        for (String pfx : prefixes) {
            if (plain.startsWith(pfx) || norm.startsWith(pfx)) {
                return true;
            }
        }
        return false;
    }

    private static boolean isAlertText(String plain) {
        return plain.contains("警報")
                || plain.contains("失守")
                || plain.contains("突破")
                || plain.contains("攻破")
                || plain.contains("突襲")
                || plain.contains("跳電")
                || plain.contains("血月")
                || plain.contains("落雷")
                || plain.contains("空襲");
    }

    private static String stripColors(String s) {
        return s.replaceAll("§.", "");
    }

    private static String removeTickerTag(String raw) {
        return raw.replaceFirst("(?:§.)*\\[戰報跑馬燈\\]\\s*", "");
    }

    private static synchronized void enqueue(String display, String plain, boolean alert) {
        if (currentItem != null && currentItem.plainText.equals(plain)) {
            return;
        }
        for (TickerItem existing : QUEUE) {
            if (existing.plainText.equals(plain)) {
                return;
            }
        }
        int maxItems = Math.max(2, Math.min(20, StarfallUiContent.layoutInt("ticker.max_items", 8)));
        while (QUEUE.size() >= maxItems) {
            TickerItem oldestNonAlert = null;
            for (TickerItem existing : QUEUE) {
                if (!existing.alert) {
                    oldestNonAlert = existing;
                    break;
                }
            }
            if (oldestNonAlert != null) {
                QUEUE.remove(oldestNonAlert);
            } else if (alert) {
                QUEUE.pollFirst();
            } else {
                return;
            }
        }
        QUEUE.addLast(new TickerItem(display, plain, alert));
    }

    private static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.player == null || mc.options == null || mc.options.hideGui) return;
        if (mc.screen != null) return;

        TickerItem active;
        synchronized (StarfallTickerClient.class) {
            if (currentItem == null && !QUEUE.isEmpty()) {
                currentItem = QUEUE.pollFirst();
                itemStartNanos = System.nanoTime();
                currentTextWidthPx = mc.font.width(currentItem.displayText);
            }
            active = currentItem;
        }
        if (active == null) return;

        int screenW = mc.getWindow().getGuiScaledWidth();
        int screenH = mc.getWindow().getGuiScaledHeight();
        int bossCount = Math.max(1, getActiveBossBarCount(mc));
        int barW = Math.min(340, Math.max(180, screenW / 2));
        int barH = Math.max(11, Math.min(28, StarfallUiContent.layoutInt("ticker.height", 14)));
        int x0 = (screenW - barW) / 2;
        int marginTop = Math.max(2, Math.min(16, StarfallUiContent.layoutInt("ticker.margin_top", 4)));
        int y0 = Math.min(screenH - 60, 12 + bossCount * 19 + marginTop);

        float scale = 0.78f;
        int scaledBarInnerW = Math.round((barW - 12) / scale);
        double elapsedSec = (System.nanoTime() - itemStartNanos) / 1_000_000_000.0;
        double speedPxPerSec = Math.max(24.0, Math.min(200.0, StarfallUiContent.layoutFloat("ticker.speed_px_per_sec", 68.0f)));
        double scrolledUnscaled = elapsedSec * speedPxPerSec;

        if (scrolledUnscaled > (scaledBarInnerW + currentTextWidthPx + 24)) {
            synchronized (StarfallTickerClient.class) {
                currentItem = QUEUE.pollFirst();
                if (currentItem != null) {
                    itemStartNanos = System.nanoTime();
                    currentTextWidthPx = mc.font.width(currentItem.displayText);
                }
            }
            return;
        }

        GuiGraphics gg = event.getGuiGraphics();
        int accent = active.alert ? StarfallCelesTheme.RED : StarfallCelesTheme.ACCENT;
        StarfallCelesTheme.drawHudBox(gg, x0, y0, barW, barH, accent);

        gg.enableScissor(x0 + 6, y0 + 1, x0 + barW - 6, y0 + barH - 1);
        gg.pose().pushPose();
        gg.pose().scale(scale, scale, 1.0f);
        float drawX = (x0 + barW - 6) / scale - (float) scrolledUnscaled;
        float drawY = (y0 + 3.5f) / scale;
        gg.drawString(mc.font, active.displayText, Math.round(drawX), Math.round(drawY), 0xFFF8FAFC, true);
        gg.pose().popPose();
        gg.disableScissor();
    }

    private static int getActiveBossBarCount(Minecraft mc) {
        try {
            BossHealthOverlay overlay = mc.gui.getBossOverlay();
            if (overlay == null) return 0;
            if (!bossFieldResolved) {
                bossFieldResolved = true;
                for (Field f : BossHealthOverlay.class.getDeclaredFields()) {
                    if (Map.class.isAssignableFrom(f.getType())) {
                        f.setAccessible(true);
                        bossMapField = f;
                        break;
                    }
                }
            }
            if (bossMapField != null) {
                Object val = bossMapField.get(overlay);
                if (val instanceof Map<?, ?> map) {
                    return map.size();
                }
            }
        } catch (Throwable ignored) {
        }
        return 1;
    }

    /**
     * Returns the bottom Y coordinate (in scaled GUI pixels) occupied by BossBar + active Ticker marquee.
     * Used by StarfallHudClient.renderCorridorAlerts to stack dynamically with zero overlap.
     */
    public static int getActiveBottomY(Minecraft mc) {
        if (mc == null || mc.options == null || mc.options.hideGui || mc.screen != null) {
            return 32;
        }
        int screenH = mc.getWindow().getGuiScaledHeight();
        int bossCount = Math.max(1, getActiveBossBarCount(mc));
        boolean hasTicker;
        synchronized (StarfallTickerClient.class) {
            hasTicker = (currentItem != null);
        }
        if (hasTicker) {
            int y0 = Math.min(screenH - 60, 12 + bossCount * 19 + 4);
            return y0 + 14;
        }
        return 12 + bossCount * 19;
    }
}
