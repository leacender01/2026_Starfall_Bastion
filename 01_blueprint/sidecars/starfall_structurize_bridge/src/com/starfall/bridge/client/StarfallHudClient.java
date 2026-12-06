package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallHoloNetwork.SyncTelemetryPayload;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.toasts.AdvancementToast;
import net.minecraft.client.gui.components.toasts.RecipeToast;
import net.minecraft.client.gui.components.toasts.Toast;
import net.minecraft.client.gui.components.toasts.ToastComponent;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.client.gui.screens.inventory.MerchantScreen;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.client.event.RenderGuiLayerEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;
import net.neoforged.neoforge.client.gui.VanillaGuiLayers;
import net.neoforged.neoforge.common.NeoForge;

import java.lang.reflect.Field;
import java.util.Collections;
import java.util.Deque;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class StarfallHudClient {
    private static volatile long personalCopper = 0L;
    private static volatile long teamCopper = 0L;
    private static volatile Map<String, Integer> cachedAmmo = Collections.emptyMap();
    private static volatile Map<String, Integer> cachedSharedPool = Collections.emptyMap();
    private static volatile SyncTelemetryPayload cachedTelemetry = null;
    private static volatile int telemetryTurretLv = 0;
    private static volatile String telemetryTurretMode = "balanced";
    private static volatile int telemetryTurretKills = 0;
    private static volatile boolean telemetryBloodMoon = false;
    private static volatile int telemetryBatteriesAlive = 0;
    private static boolean initialized = false;
    private static Field toastVisibleField = null;
    private static Field toastQueuedField = null;
    private static Field toastInstanceToastField = null;
    private static boolean toastFieldsResolved = false;

    private StarfallHudClient() {
    }

    public static void init() {
        if (initialized) return;
        initialized = true;
        StarfallHoloNetwork.setClientHudConsumer(payload -> {
            applySync(payload.personalCopper(), payload.teamCopper(), payload.ammoCounts());
            com.starfall.bridge.StarfallWallPresets.setClientMainBaseBounds(
                    payload.hasCore(), payload.coreX(), payload.coreZ(), payload.baseHalf()
            );
        });
        StarfallHoloNetwork.setClientDamagedConsumer(StarfallHoloBuilderClient::applyDamagedGhosts);
        StarfallHoloNetwork.setClientTelemetryConsumer(StarfallHudClient::applyTelemetry);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onRenderGui);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onRenderGuiLayerPre);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onScreenRenderPost);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onClientTick);
        NeoForge.EVENT_BUS.addListener(StarfallHudClient::onLogout);
    }

    private static void onRenderGuiLayerPre(RenderGuiLayerEvent.Pre event) {
        if (VanillaGuiLayers.ARMOR_LEVEL.equals(event.getName())) {
            event.setCanceled(true);
            return;
        }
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
            cachedSharedPool = Collections.emptyMap();
        } else {
            Map<String, Integer> pureAmmo = new LinkedHashMap<>();
            Map<String, Integer> pool = new LinkedHashMap<>();
            for (Map.Entry<String, Integer> e : ammo.entrySet()) {
                String k = e.getKey();
                Integer v = e.getValue();
                if (k == null || v == null) continue;
                if (k.startsWith("pool:")) {
                    String itemKey = k.substring(5);
                    if (!itemKey.isEmpty() && v > 0) pool.put(itemKey, v);
                } else {
                    pureAmmo.put(k, v);
                }
            }
            cachedAmmo = pureAmmo.isEmpty() ? Collections.emptyMap() : Collections.unmodifiableMap(pureAmmo);
            cachedSharedPool = pool.isEmpty() ? Collections.emptyMap() : Collections.unmodifiableMap(pool);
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

    public static Map<String, Integer> getCachedSharedPool() {
        return cachedSharedPool;
    }

    public static String formatCompactPublicResources() {
        Map<String, Integer> pool = cachedSharedPool;
        if (pool == null || pool.isEmpty()) return "§7暫無存量";
        String[][] specs = {
                {"minecraft:iron_ingot", "鐵", "§f"},
                {"minecraft:copper_ingot", "銅", "§6"},
                {"minecraft:gold_ingot", "金", "§e"},
                {"minecraft:redstone", "紅石", "§c"},
                {"minecraft:diamond", "鑽", "§b"},
                {"oritech:nickel_ingot", "鎳", "§b"},
                {"oritech:platinum_ingot", "鉑", "§d"},
                {"oritech:steel_ingot", "鋼", "§7"},
                {"minecraft:netherite_ingot", "獄髓", "§5"},
                {"minecraft:coal", "煤", "§8"},
                {"minecraft:lapis_lazuli", "青金", "§9"},
                {"minecraft:quartz", "石英", "§f"},
                {"minecraft:emerald", "綠寶", "§a"},
                {"oritech:uranium_crystal", "鈾", "§a"},
                {"oritech:raw_uranium", "粗鈾", "§2"},
                {"celestech:titanium_ingot", "鈦", "§b"},
                {"celestech:lithium_ingot", "鋰", "§d"},
                {"create:zinc_ingot", "鋅", "§a"},
                {"superbwarfare:tungsten_ingot", "鎢", "§7"},
                {"superbwarfare:silver_ingot", "銀", "§f"},
                {"superbwarfare:lead_ingot", "鉛", "§8"},
                {"celestech:invar_ingot", "殷鋼", "§7"},
                {"oritech:electrum_ingot", "琥珀金", "§e"},
                {"minecraft:netherite_scrap", "獄碎", "§5"}
        };
        StringBuilder sb = new StringBuilder();
        for (String[] sp : specs) {
            int val = pool.getOrDefault(sp[0], 0);
            if ("oritech:nickel_ingot".equals(sp[0])) {
                val += pool.getOrDefault("celestech:nickel_ingot", 0);
            } else if ("oritech:steel_ingot".equals(sp[0])) {
                val += pool.getOrDefault("celestech:steel_ingot", 0)
                        + pool.getOrDefault("superbwarfare:steel_ingot", 0)
                        + pool.getOrDefault("createbigcannons:steel_ingot", 0)
                        + pool.getOrDefault("mffs:steel_ingot", 0);
            }
            if (val <= 0) continue;
            if (sb.length() > 0) sb.append(" §7| ");
            sb.append("§f").append(sp[1]).append(":").append(sp[2]).append(val);
        }
        return sb.length() == 0 ? "§7暫無存量" : sb.toString();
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
        cachedSharedPool = Collections.emptyMap();
        com.starfall.bridge.StarfallWallPresets.setClientMainBaseBounds(false, 0, 0, 30);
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
    }

    @SuppressWarnings("unchecked")
    private static void onClientTick(ClientTickEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (mc == null) return;
        ToastComponent tc = mc.getToasts();
        if (tc == null) return;
        try {
            if (!toastFieldsResolved) {
                toastFieldsResolved = true;
                for (Field f : ToastComponent.class.getDeclaredFields()) {
                    if (List.class.isAssignableFrom(f.getType())) {
                        f.setAccessible(true);
                        toastVisibleField = f;
                    } else if (Deque.class.isAssignableFrom(f.getType())) {
                        f.setAccessible(true);
                        toastQueuedField = f;
                    }
                }
            }
            if (toastQueuedField != null) {
                Object qObj = toastQueuedField.get(tc);
                if (qObj instanceof Deque<?> q && !q.isEmpty()) {
                    Iterator<?> it = q.iterator();
                    while (it.hasNext()) {
                        Object t = it.next();
                        if (t instanceof AdvancementToast || t instanceof RecipeToast) {
                            it.remove();
                        }
                    }
                }
            }
            if (toastVisibleField != null) {
                Object vObj = toastVisibleField.get(tc);
                if (vObj instanceof List<?> vList && !vList.isEmpty()) {
                    Iterator<?> it = vList.iterator();
                    while (it.hasNext()) {
                        Object inst = it.next();
                        if (inst == null) continue;
                        if (toastInstanceToastField == null) {
                            for (Field inf : inst.getClass().getDeclaredFields()) {
                                if (Toast.class.isAssignableFrom(inf.getType())) {
                                    inf.setAccessible(true);
                                    toastInstanceToastField = inf;
                                    break;
                                }
                            }
                        }
                        if (toastInstanceToastField != null) {
                            Object toastObj = toastInstanceToastField.get(inst);
                            if (toastObj instanceof AdvancementToast || toastObj instanceof RecipeToast) {
                                it.remove();
                            }
                        }
                    }
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private static void onScreenRenderPost(ScreenEvent.Render.Post event) {
        if (!(event.getScreen() instanceof AbstractContainerScreen<?> scr)) return;
        if (scr instanceof MerchantScreen) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.player == null) return;

        int screenW = scr.width;
        int screenH = scr.height;
        GuiGraphics gg = event.getGuiGraphics();

        String line1Hud = "§6💰 個人資金：§e" + formatCoins(personalCopper);
        String line2Hud = "§b🏦 團隊金庫：§f" + formatCoins(teamCopper);
        boolean hasPool = cachedSharedPool != null && !cachedSharedPool.isEmpty();
        String line3Hud = hasPool ? ("§b📦 公共：§f" + formatCompactPublicResources()) : "";
        int maxBoxW = Math.min(240, Math.max(126, screenW / 3));
        int minBoxW = 120;
        int w1 = mc.font.width(line1Hud);
        int w2 = mc.font.width(line2Hud);
        int w3 = hasPool ? mc.font.width(line3Hud) : 0;
        if (Math.max(w1, w2) + 18 > maxBoxW) {
            line1Hud = "§6💰 個人：§e" + formatCoins(personalCopper);
            line2Hud = "§b🏦 團隊：§f" + formatCoins(teamCopper);
            w1 = mc.font.width(line1Hud);
            w2 = mc.font.width(line2Hud);
        }

        int maxTextW = Math.max(Math.max(w1, w2), w3);
        int availTextW = Math.max(88, maxBoxW - 16);
        float textScale = (maxTextW > availTextW)
                ? Math.max(0.68f, (float) availTextW / (float) Math.max(1, maxTextW))
                : 1.0f;
        int boxW = Math.min(maxBoxW, Math.max(minBoxW, Math.round(maxTextW * textScale) + 16));
        int boxH = hasPool ? 40 : 28;
        int x0 = screenW - boxW - 8;
        int y0 = screenH - boxH - 12;

        gg.pose().pushPose();
        gg.pose().translate(0.0f, 0.0f, 360.0f);
        StarfallCelesTheme.drawHudBox(gg, x0, y0, boxW, boxH, StarfallCelesTheme.ACCENT);

        if (textScale < 0.99f) {
            gg.pose().pushPose();
            gg.pose().scale(textScale, textScale, 1.0f);
            gg.drawString(mc.font, line1Hud, Math.round((x0 + 7) / textScale), Math.round((y0 + 5) / textScale), StarfallCelesTheme.TEXT_BRIGHT, true);
            gg.drawString(mc.font, line2Hud, Math.round((x0 + 7) / textScale), Math.round((y0 + 16) / textScale), StarfallCelesTheme.TEXT, true);
            if (hasPool) {
                gg.drawString(mc.font, line3Hud, Math.round((x0 + 7) / textScale), Math.round((y0 + 27) / textScale), StarfallCelesTheme.TEXT, true);
            }
            gg.pose().popPose();
        } else {
            gg.drawString(mc.font, line1Hud, x0 + 8, y0 + 4, StarfallCelesTheme.TEXT_BRIGHT, true);
            gg.drawString(mc.font, line2Hud, x0 + 8, y0 + 16, StarfallCelesTheme.TEXT, true);
            if (hasPool) {
                gg.drawString(mc.font, line3Hud, x0 + 8, y0 + 28, StarfallCelesTheme.TEXT, true);
            }
        }
        gg.pose().popPose();
    }
}
