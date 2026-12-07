package com.starfall.bridge.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallVehicleFleetHelper;
import net.minecraft.client.Camera;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.toasts.ToastComponent;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.client.gui.screens.DisconnectedScreen;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.client.gui.screens.multiplayer.JoinMultiplayerScreen;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import net.minecraft.core.BlockPos;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.phys.Vec3;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.client.event.RenderGuiLayerEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;
import net.neoforged.neoforge.client.gui.VanillaGuiLayers;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.entity.player.AttackEntityEvent;
import org.joml.Quaternionf;
import org.joml.Vector3f;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * M5 Tactical HUD Client:
 * - Registers SyncCorridorTelemetryPayload, Ping3DPayload, OpenTerminalPayload, SyncHudStatePayload, SyncTelemetryPayload.
 * - Top-HUD 10-min onboarding bar, Power Capacity bar, Mutant Pounce struggle bar,
 *   Blue Friendly-Fire warning X + audio cue, 120s Convoy SOS, AA lock warning, and 3D Pings.
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT)
public final class StarfallHudClient {
    private static volatile long personalCopper = 0L;
    private static volatile long teamCopper = 0L;
    private static volatile Map<String, Integer> cachedAmmo = Collections.emptyMap();
    private static volatile Map<String, Integer> cachedSharedPool = Collections.emptyMap();
    private static volatile StarfallHoloNetwork.SyncTelemetryPayload cachedTelemetry = null;
    private static volatile StarfallHoloNetwork.SyncCorridorTelemetryPayload cachedCorridor = null;
    private static volatile int telemetryTurretLv = 1;
    private static volatile String telemetryTurretMode = "auto";
    private static volatile int telemetryTurretKills = 0;
    private static volatile boolean telemetryBloodMoon = false;
    private static volatile int telemetryBatteriesAlive = 0;

    private static volatile long ffWarningUntilMs = 0L;
    private static volatile long onboardingStartMs = 0L;
    private static volatile int mutantPounceStruggleTicks = 0;
    private static volatile int voiceVolumePct = 100;
    private static volatile int combatVolumePct = 90;
    private static volatile int uiVolumePct = 85;
    private static final List<ActivePing> ACTIVE_PINGS = new CopyOnWriteArrayList<>();

    private static boolean initialized = false;
    private static final String E2E_AUTO_RECONNECT_ADDR = System.getProperty("starfall.e2e.autoReconnectAddr", "").trim();
    private static int e2eReconnectWaitTicks = 0;
    private static int e2eTitleConnectTicks = 0;
    private static boolean e2eBootConnected = false;
    private static Field toastVisibleField = null;
    private static Field toastQueuedField = null;
    private static Field toastInstanceToastField = null;
    private static boolean toastFieldsResolved = false;

    private record ActivePing(String sender, double x, double y, double z, String kind, long expiresAtMs) {
    }

    private StarfallHudClient() {
    }

    public static void init() {
        if (initialized) return;
        initialized = true;

        StarfallHoloNetwork.setClientHudConsumer(p -> {
            if (p != null) {
                applySync(p.personalCopper(), p.teamCopper(), p.ammoCounts());
            }
        });
        StarfallHoloNetwork.setClientDamagedConsumer(StarfallHoloBuilderClient::applyDamagedGhosts);
        StarfallHoloNetwork.setClientTelemetryConsumer(StarfallHudClient::applyTelemetry);
        StarfallHoloNetwork.registerCorridorTelemetryConsumer(StarfallHudClient::applyCorridorTelemetry);
        StarfallHoloNetwork.registerPing3DConsumer(StarfallHudClient::applyPing3D);
        StarfallHoloNetwork.registerOpenTerminalConsumer(StarfallHudClient::handleOpenTerminal);

        IEventBus bus = NeoForge.EVENT_BUS;
        bus.addListener(StarfallHudClient::onLogout);
        bus.addListener(StarfallHudClient::onRenderGui);
        bus.addListener(StarfallHudClient::onRenderGuiLayerPre);
        bus.addListener(StarfallHudClient::onClientTick);
        bus.addListener(StarfallHudClient::onScreenRenderPost);
    }

    public static void applyTelemetry(StarfallHoloNetwork.SyncTelemetryPayload p) {
        if (p == null) return;
        cachedTelemetry = p;
        telemetryTurretLv = p.turretLv();
        telemetryTurretMode = p.turretMode() == null ? "auto" : p.turretMode();
        telemetryTurretKills = p.turretKills();
        telemetryBloodMoon = p.bloodMoonActive();
        telemetryBatteriesAlive = p.enemyBatteriesAlive();
        if (onboardingStartMs == 0L) {
            onboardingStartMs = System.currentTimeMillis();
        }
    }

    public static void applyCorridorTelemetry(StarfallHoloNetwork.SyncCorridorTelemetryPayload p) {
        if (p == null) return;
        cachedCorridor = p;
    }

    public static void applyPing3D(StarfallHoloNetwork.Ping3DPayload p) {
        if (p == null) return;
        long ttlMs = Math.max(2500L, Math.min(30000L, p.ttlTicks() * 50L));
        ACTIVE_PINGS.add(new ActivePing(
                p.senderName() == null ? "" : p.senderName(),
                p.x(), p.y(), p.z(),
                p.kind() == null ? "objective" : p.kind(),
                System.currentTimeMillis() + ttlMs
        ));
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null) {
            mc.player.playSound(SoundEvents.UI_BUTTON_CLICK.value(), 0.45F, 1.45F);
        }
    }

    public static void handleOpenTerminal(StarfallHoloNetwork.OpenTerminalPayload payload) {
        if (payload == null) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc == null) return;
        mc.execute(() -> {
            String term = payload.terminalType() == null ? "" : payload.terminalType();
            BlockPos pos = payload.pos() == null ? BlockPos.ZERO : payload.pos();
            int opIdx = payload.outpostIdx();
            String json = payload.payloadJson() == null ? "{}" : payload.payloadJson();
            switch (term) {
                case "sand_table" -> mc.setScreen(new StarfallSandTableScreen(pos, json));
                case "armory" -> mc.setScreen(new StarfallArmoryClassScreen(pos, json));
                case "outpost" -> mc.setScreen(new StarfallOutpostTerminalScreen(pos, opIdx, json));
                case "quartermaster" -> mc.setScreen(new StarfallQuartermasterScreen(pos, opIdx, json));
                case "garage" -> mc.setScreen(new StarfallGarageScreen(pos, opIdx, json));
                case "tp_map" -> mc.setScreen(new StarfallTpMapScreen());
                case "tactical_phone" -> mc.setScreen(new StarfallTacticalPhoneScreen(pos, json));
                case "esc_settings" -> mc.setScreen(new StarfallEscSettingsScreen(mc.screen, json));
                case "downed" -> mc.setScreen(new StarfallDownedScreen(json));
                case "mvp" -> mc.setScreen(new StarfallVictoryMvpScreen(json));
                case "bastion_control" -> mc.setScreen(new StarfallBastionControlScreen());
                default -> mc.setScreen(new StarfallSandTableScreen(pos, json));
            }
        });
    }

    public static void applyLayeredAudioSettings(int voicePct, int combatPct, int uiPct) {
        voiceVolumePct = Math.max(0, Math.min(100, voicePct));
        combatVolumePct = Math.max(0, Math.min(100, combatPct));
        uiVolumePct = Math.max(0, Math.min(100, uiPct));
        Minecraft mc = Minecraft.getInstance();
        if (mc != null && mc.options != null) {
            try {
                mc.options.getSoundSourceOptionInstance(SoundSource.VOICE).set(voiceVolumePct / 100.0);
                mc.options.getSoundSourceOptionInstance(SoundSource.HOSTILE).set(combatVolumePct / 100.0);
                mc.options.getSoundSourceOptionInstance(SoundSource.PLAYERS).set(combatVolumePct / 100.0);
                mc.options.getSoundSourceOptionInstance(SoundSource.BLOCKS).set(uiVolumePct / 100.0);
                mc.options.save();
            } catch (Throwable ignored) {
            }
        }
    }

    public static int getVoiceVolumePct() { return voiceVolumePct; }
    public static int getCombatVolumePct() { return combatVolumePct; }
    public static int getUiVolumePct() { return uiVolumePct; }

    public static void triggerFriendlyFireWarning() {
        ffWarningUntilMs = System.currentTimeMillis() + 1200L;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null) {
            float vol = (uiVolumePct / 100.0F) * 0.7F;
            if (vol > 0.01F) {
                mc.player.playSound(SoundEvents.NOTE_BLOCK_BASS.value(), vol, 0.75F);
            }
        }
    }

    public static void applySync(long personal, long team, Map<String, Integer> ammo) {
        personalCopper = personal;
        teamCopper = team;
        cachedAmmo = ammo == null ? Collections.emptyMap() : new ConcurrentHashMap<>(ammo);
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
        return "公用銅幣 " + formatCoins(teamCopper);
    }

    public static StarfallHoloNetwork.SyncTelemetryPayload getCachedTelemetry() {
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

    public static String formatCoins(long amount) {
        if (amount >= 1_000_000L) return String.format("%.1fM", amount / 1_000_000.0);
        if (amount >= 10_000L) return String.format("%.1fK", amount / 1_000.0);
        return Long.toString(amount);
    }

    @SubscribeEvent
    public static void onAttackEntity(AttackEntityEvent event) {
        if (event.getEntity() == null || !event.getEntity().level().isClientSide()) return;
        Entity target = event.getTarget();
        if (target != null && StarfallClientPrefs.isFriendlyClientEntity(target)
                && !StarfallVehicleFleetHelper.isServerPvpFriendlyFire()) {
            triggerFriendlyFireWarning();
        }
    }

    private static void onLogout(ClientPlayerNetworkEvent.LoggingOut event) {
        personalCopper = 0L;
        teamCopper = 0L;
        cachedAmmo = Collections.emptyMap();
        cachedSharedPool = Collections.emptyMap();
        cachedTelemetry = null;
        cachedCorridor = null;
        onboardingStartMs = 0L;
        ffWarningUntilMs = 0L;
        ACTIVE_PINGS.clear();
    }

    private static void onRenderGuiLayerPre(RenderGuiLayerEvent.Pre event) {
        if (VanillaGuiLayers.EFFECTS.equals(event.getName())) {
            suppressVanillaToasts();
        }
    }

    private static void onClientTick(ClientTickEvent.Post event) {
        suppressVanillaToasts();
        long now = System.currentTimeMillis();
        ACTIVE_PINGS.removeIf(p -> p.expiresAtMs() <= now);

        Minecraft mc = Minecraft.getInstance();
        if (mc != null && !E2E_AUTO_RECONNECT_ADDR.isEmpty()
                && (E2E_AUTO_RECONNECT_ADDR.startsWith("127.0.0.1:") || E2E_AUTO_RECONNECT_ADDR.startsWith("localhost:"))) {
            if (mc.level != null) {
                e2eReconnectWaitTicks = 0;
                e2eTitleConnectTicks = 0;
                e2eBootConnected = true;
            } else if (mc.screen instanceof DisconnectedScreen) {
                e2eReconnectWaitTicks++;
                if (e2eReconnectWaitTicks >= 45) {
                    e2eReconnectWaitTicks = 0;
                    ServerAddress addr = ServerAddress.parseString(E2E_AUTO_RECONNECT_ADDR);
                    ServerData sdata = new ServerData("StarfallE2E", E2E_AUTO_RECONNECT_ADDR, ServerData.Type.OTHER);
                    ConnectScreen.startConnecting(new TitleScreen(), mc, addr, sdata, false, null);
                }
            } else if (!e2eBootConnected && (mc.screen instanceof TitleScreen || mc.screen instanceof JoinMultiplayerScreen)) {
                e2eTitleConnectTicks++;
                if (e2eTitleConnectTicks >= 40) {
                    e2eTitleConnectTicks = 0;
                    e2eBootConnected = true;
                    ServerAddress addr = ServerAddress.parseString(E2E_AUTO_RECONNECT_ADDR);
                    ServerData sdata = new ServerData("StarfallE2E", E2E_AUTO_RECONNECT_ADDR, ServerData.Type.OTHER);
                    ConnectScreen.startConnecting(mc.screen, mc, addr, sdata, false, null);
                }
            } else {
                e2eReconnectWaitTicks = 0;
            }
        }
        if (mc != null && mc.player != null) {
            int pounce = ((IEntityExtension) (Object) mc.player).getPersistentData().getInt("sb_grab_ticks");
            if (pounce <= 0) {
                pounce = ((IEntityExtension) (Object) mc.player).getPersistentData().getInt("sb_pounce_ticks");
            }
            if (pounce <= 0 && mc.player.getVehicle() != null) {
                String vehType = mc.player.getVehicle().getType().toShortString();
                if ("phantom".equals(vehType) || vehType.contains("mutant")) {
                    pounce = Math.max(8, mutantPounceStruggleTicks + 2);
                }
            }
            mutantPounceStruggleTicks = Math.max(0, pounce);
            // Close downed screen cleanly if player was revived or respawned
            if (mc.screen instanceof StarfallDownedScreen && !mc.player.isAlive()) {
                mc.setScreen(null);
            }
        }
    }

    private static void onScreenRenderPost(ScreenEvent.Render.Post event) {
        suppressVanillaToasts();
    }

    private static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.level == null) return;
        GuiGraphics gfx = event.getGuiGraphics();
        Font font = mc.font;
        int sw = mc.getWindow().getGuiScaledWidth();
        int sh = mc.getWindow().getGuiScaledHeight();

        render3DPings(gfx, font, mc, sw, sh);
        if (mc.screen != null) return;

        renderTopOnboardingAndPowerHud(gfx, font, sw);
        renderCorridorAlerts(gfx, font, sw);
        renderMutantPounceBar(gfx, font, sw, sh);
        renderFriendlyFireCrosshairX(gfx, font, sw, sh);
    }

    private static void renderTopOnboardingAndPowerHud(GuiGraphics gfx, Font font, int sw) {
        StarfallHoloNetwork.SyncTelemetryPayload tel = cachedTelemetry;
        int topY = 6;

        // 1. 10-min Onboarding Dynamic Objective Bar (during first 10 minutes or day <= 1)
        if (onboardingStartMs > 0L) {
            long elapsedSec = (System.currentTimeMillis() - onboardingStartMs) / 1000L;
            if (elapsedSec < 600L || (tel != null && tel.day() <= 1)) {
                long remainSec = Math.max(0L, 600L - elapsedSec);
                int barW = 240;
                int x = (sw - barW) / 2;
                gfx.fill(x, topY, x + barW, topY + 20, 0xCC0D131A);
                StarfallCelesTheme.drawOutline(gfx, x, topY, barW, 20, StarfallCelesTheme.STEEL_BORDER);
                String obj = (tel != null && tel.outpostsFriendly() > 0)
                        ? ("目標: 擴展戰線與能源網 (" + (remainSec / 60) + ":" + String.format("%02d", remainSec % 60) + ")")
                        : ("新手整備引導: 打開兵工廠切換職業並奪取前哨 (" + (remainSec / 60) + ":" + String.format("%02d", remainSec % 60) + ")");
                gfx.drawCenteredString(font, obj, sw / 2, topY + 6, StarfallCelesTheme.ACCENT);
                topY += 24;
            }
        }

        // 2. Power Capacity & Telemetry compact bar (top-left)
        int boxX = 8;
        int boxY = 8;
        int boxW = 166;
        int boxH = 42;
        gfx.fill(boxX, boxY, boxX + boxW, boxY + boxH, 0xB80E141B);
        StarfallCelesTheme.drawOutline(gfx, boxX, boxY, boxW, boxH, StarfallCelesTheme.STEEL_BORDER);
        gfx.drawString(font, "個人銅幣: " + formatCoins(personalCopper) + " | 公用: " + formatCoins(teamCopper),
                boxX + 6, boxY + 5, StarfallCelesTheme.COPPER, false);

        int powerLv = tel == null ? 1 : tel.powerLv();
        int powerKw = tel == null ? 100 : tel.powerKw();
        int powerCap = Math.max(100, powerLv * 250);
        boolean blackout = tel != null && tel.powerBlackout();
        float pRatio = Math.min(1.0F, Math.max(0.0F, (float) powerKw / powerCap));
        int barColor = blackout ? StarfallCelesTheme.RED : (pRatio < 0.25F ? StarfallCelesTheme.AMBER : StarfallCelesTheme.GREEN);
        gfx.drawString(font, blackout ? "電力過載斷電!" : ("電網容量 Lv" + powerLv + ": " + powerKw + "/" + powerCap + " kW"),
                boxX + 6, boxY + 17, blackout ? StarfallCelesTheme.RED : StarfallCelesTheme.TEXT_BRIGHT, false);
        StarfallCelesTheme.drawSegmentedBar(gfx, boxX + 6, boxY + 29, boxW - 12, 6, 12, pRatio, barColor, 0xFF1A222D);

        // If corridor telemetry active, show compact corridor distance chip
        if (cachedCorridor != null) {
            int cX = boxX;
            int cY = boxY + boxH + 4;
            String cText = cachedCorridor.inCorridor()
                    ? String.format("戰術走廊內 %.0fm / %dm", cachedCorridor.corridorDist(), cachedCorridor.safeLimit())
                    : String.format("偏離走廊 %.0fm! 請回線內", cachedCorridor.corridorDist());
            int cCol = cachedCorridor.inCorridor() ? StarfallCelesTheme.CYAN_INFO : StarfallCelesTheme.AMBER;
            gfx.fill(cX, cY, cX + boxW, cY + 14, 0xA80E141B);
            gfx.drawString(font, cText, cX + 6, cY + 3, cCol, false);
        }
    }

    private static void renderCorridorAlerts(GuiGraphics gfx, Font font, int sw) {
        StarfallHoloNetwork.SyncCorridorTelemetryPayload c = cachedCorridor;
        if (c == null) return;
        int y = 34;
        if (c.activeConvoyHalted() > 0) {
            boolean flash = ((System.currentTimeMillis() / 350L) % 2L) == 0L;
            int col = flash ? StarfallCelesTheme.AMBER : StarfallCelesTheme.RED;
            int bw = 270;
            int x = (sw - bw) / 2;
            gfx.fill(x, y, x + bw, y + 18, 0xD024120E);
            StarfallCelesTheme.drawOutline(gfx, x, y, bw, 18, col);
            gfx.drawCenteredString(font, "SOS: 護衛車隊受阻 (" + c.activeConvoyHalted() + " 輛) — 120s 內前往支援!",
                    sw / 2, y + 5, col);
            y += 22;
        }
        if (c.aaThreatDist() > 0) {
            int bw = 220;
            int x = (sw - bw) / 2;
            gfx.fill(x, y, x + bw, y + 16, 0xD02A0F14);
            StarfallCelesTheme.drawOutline(gfx, x, y, bw, 16, StarfallCelesTheme.RED);
            gfx.drawCenteredString(font, "防空鎖定警告! AA 砲火距離 " + c.aaThreatDist() + "m",
                    sw / 2, y + 4, StarfallCelesTheme.RED);
        }
    }

    private static void renderMutantPounceBar(GuiGraphics gfx, Font font, int sw, int sh) {
        if (mutantPounceStruggleTicks <= 0) return;
        int bw = 180;
        int x = (sw - bw) / 2;
        int y = sh / 2 + 34;
        float progress = Math.min(1.0F, mutantPounceStruggleTicks / 60.0F);
        gfx.fill(x - 4, y - 14, x + bw + 4, y + 14, 0xD01A0C10);
        StarfallCelesTheme.drawOutline(gfx, x - 4, y - 14, bw + 8, 28, StarfallCelesTheme.RED);
        gfx.drawCenteredString(font, "遭到變異體抓起撲咬！按 [SHIFT] 立刻掙脫自救", sw / 2, y - 10, StarfallCelesTheme.RED);
        StarfallCelesTheme.drawSegmentedBar(gfx, x, y + 2, bw, 7, 10, progress, StarfallCelesTheme.AMBER, 0xFF28181E);
    }

    private static void renderFriendlyFireCrosshairX(GuiGraphics gfx, Font font, int sw, int sh) {
        if (System.currentTimeMillis() > ffWarningUntilMs) return;
        int cx = sw / 2;
        int cy = sh / 2;
        int blue = 0xFF38BDF8;
        for (int d = -7; d <= 7; d++) {
            gfx.fill(cx + d - 1, cy + d - 1, cx + d + 1, cy + d + 1, blue);
            gfx.fill(cx + d - 1, cy - d - 1, cx + d + 1, cy - d + 1, blue);
        }
        gfx.drawCenteredString(font, "友軍火力禁止 (FF OFF)", cx, cy + 14, blue);
    }

    private static void render3DPings(GuiGraphics gfx, Font font, Minecraft mc, int sw, int sh) {
        if (ACTIVE_PINGS.isEmpty()) return;
        Camera cam = mc.gameRenderer.getMainCamera();
        Vec3 camPos = cam.getPosition();
        Quaternionf invCamRot = new Quaternionf(cam.rotation()).conjugate();
        double fovDeg = mc.options.fov().get();
        double tanHalfFov = Math.tan(Math.toRadians(fovDeg * 0.5));
        double aspect = (double) sw / Math.max(1.0, sh);

        for (ActivePing p : ACTIVE_PINGS) {
            Vector3f rel = new Vector3f(
                    (float) (p.x() - camPos.x),
                    (float) (p.y() - camPos.y),
                    (float) (p.z() - camPos.z)
            );
            rel.rotate(invCamRot);
            float depth = -rel.z;
            if (depth <= 0.3F) continue;
            float ndcX = (float) (rel.x / (depth * tanHalfFov * aspect));
            float ndcY = (float) (rel.y / (depth * tanHalfFov));
            int sx = (int) Math.max(24, Math.min(sw - 24, (ndcX * 0.5F + 0.5F) * sw));
            int sy = (int) Math.max(24, Math.min(sh - 24, (-ndcY * 0.5F + 0.5F) * sh));
            int col = switch (p.kind()) {
                case "enemy", "danger" -> StarfallCelesTheme.RED;
                case "medic" -> StarfallCelesTheme.GREEN;
                case "ammo" -> StarfallCelesTheme.AMBER;
                default -> StarfallCelesTheme.ACCENT;
            };
            gfx.fill(sx - 3, sy - 3, sx + 3, sy + 3, col);
            StarfallCelesTheme.drawOutline(gfx, sx - 5, sy - 5, 10, 10, 0xFFFFFFFF);
            int dist = (int) Math.round(Math.sqrt(
                    Math.pow(p.x() - camPos.x, 2) + Math.pow(p.y() - camPos.y, 2) + Math.pow(p.z() - camPos.z, 2)
            ));
            PoseStack pose = gfx.pose();
            pose.pushPose();
            pose.translate(sx, sy - 12, 0);
            pose.scale(0.75F, 0.75F, 1.0F);
            gfx.drawCenteredString(font, pingLabel(p.kind()) + " " + dist + "m", 0, 0, col);
            pose.popPose();
        }
    }

    private static String pingLabel(String kind) {
        return switch (kind) {
            case "enemy" -> "[敵軍]";
            case "danger" -> "[危險]";
            case "medic" -> "[醫療]";
            case "ammo" -> "[彈藥]";
            case "rally" -> "[集結]";
            default -> "[目標]";
        };
    }

    private static void suppressVanillaToasts() {
        try {
            Minecraft mc = Minecraft.getInstance();
            ToastComponent tc = mc.getToasts();
            if (tc == null) return;
            if (!toastFieldsResolved) {
                toastFieldsResolved = true;
                for (Field f : ToastComponent.class.getDeclaredFields()) {
                    f.setAccessible(true);
                    if (List.class.isAssignableFrom(f.getType())) {
                        if (toastVisibleField == null) toastVisibleField = f;
                    } else if (java.util.Queue.class.isAssignableFrom(f.getType())) {
                        toastQueuedField = f;
                    }
                }
            }
            if (toastVisibleField != null && toastVisibleField.get(tc) instanceof List<?> list) {
                list.clear();
            }
            if (toastQueuedField != null && toastQueuedField.get(tc) instanceof java.util.Queue<?> q) {
                q.clear();
            }
        } catch (Throwable ignored) {
        }
    }
}
