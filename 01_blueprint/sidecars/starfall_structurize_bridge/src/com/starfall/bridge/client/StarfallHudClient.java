package com.starfall.bridge.client;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.blaze3d.platform.InputConstants;
import com.mojang.blaze3d.vertex.PoseStack;
import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallVehicleFleetHelper;
import net.minecraft.client.Camera;
import net.minecraft.client.KeyMapping;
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
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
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
import net.neoforged.neoforge.client.event.RegisterKeyMappingsEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.client.event.RenderGuiLayerEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;
import net.neoforged.neoforge.client.gui.VanillaGuiLayers;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.entity.player.AttackEntityEvent;
import net.neoforged.neoforge.network.PacketDistributor;
import org.joml.Quaternionf;
import org.joml.Vector3f;
import org.lwjgl.glfw.GLFW;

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

    private static volatile boolean downedActive = false;
    private static volatile int downedTimeLeftSec = 75;
    private static volatile long downedLastSyncMs = 0L;
    private static volatile boolean downedMedicCalled = false;
    private static int downedGiveUpHoldTicks = 0;
    private static boolean downedMedicKeyWasDown = false;
    private static final int DOWNED_GIVE_UP_REQUIRED_TICKS = 30;

    public static final KeyMapping KEY_DOWNED_CALL_MEDIC = new KeyMapping(
            "key.starfall.downed_call_medic",
            InputConstants.Type.KEYSYM,
            GLFW.GLFW_KEY_G,
            "key.categories.starfall_bastion"
    );
    public static final KeyMapping KEY_DOWNED_GIVE_UP = new KeyMapping(
            "key.starfall.downed_give_up",
            InputConstants.Type.KEYSYM,
            GLFW.GLFW_KEY_X,
            "key.categories.starfall_bastion"
    );

    @EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT, bus = EventBusSubscriber.Bus.MOD)
    public static final class ModBus {
        @SubscribeEvent
        public static void onRegisterKeys(RegisterKeyMappingsEvent event) {
            event.register(KEY_DOWNED_CALL_MEDIC);
            event.register(KEY_DOWNED_GIVE_UP);
        }
    }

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
        StarfallHoloNetwork.registerContourGridConsumer(StarfallSandTableScreen::applyContourGrid);
        StarfallHoloNetwork.registerSandTableStateConsumer(StarfallSandTableScreen::applySandTableState);
        StarfallHoloNetwork.registerHoloSpursConsumer(StarfallHoloBuilderClient::applyHoloSpursSync);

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
                case "command_hub" -> mc.setScreen(new StarfallCommandHubScreen(pos, opIdx, json));
                case "sand_table" -> mc.setScreen(new StarfallSandTableScreen(pos, json));
                case "tp_map", "tp_ring" -> mc.setScreen(new StarfallTpMapScreen(pos, json));
                case "armory" -> mc.setScreen(new StarfallArmoryClassScreen(pos, opIdx, json));
                case "shop_catalog", "shop" -> mc.setScreen(new StarfallBuyShopScreen(pos, json));
                case "garage" -> mc.setScreen(new StarfallGarageScreen(pos, opIdx, json));
                case "power_grid" -> mc.setScreen(new StarfallPowerGridScreen(pos, opIdx, json));
                case "logistics_dock" -> mc.setScreen(new StarfallLogisticsDockScreen(pos, opIdx, json));
                case "cybernetics", "medbay" -> mc.setScreen(new StarfallCyberneticsScreen(pos, opIdx, json));
                case "barracks" -> mc.setScreen(new StarfallBarracksOpsScreen(pos, opIdx, json));
                case "cardinal_defense" -> mc.setScreen(new StarfallCardinalDefenseScreen(pos, opIdx, json));
                case "missile_silo", "citadel_icbm" -> mc.setScreen(new StarfallMissileSiloScreen(pos, opIdx, json));
                case "orbital_shipyard" -> mc.setScreen(new StarfallOrbitalShipyardScreen(pos, opIdx, json));
                case "mffs_shield" -> mc.setScreen(new StarfallMffsShieldScreen(pos, opIdx, json));
                case "drone_radar" -> mc.setScreen(new StarfallDroneRadarScreen(pos, opIdx, json));
                case "stellar_cannon" -> mc.setScreen(new StarfallStellarCannonScreen(pos, opIdx, json));
                case "outer_support" -> mc.setScreen(new StarfallOuterSupportPadScreen(pos, opIdx, json));
                case "outpost" -> mc.setScreen(new StarfallOutpostTerminalScreen(pos, opIdx, json));
                case "mine_dock" -> mc.setScreen(new StarfallMineOutpostDockScreen(pos, opIdx, json));
                case "turret_ctrl" -> mc.setScreen(new StarfallTurretControlScreen(pos, opIdx, json));
                case "tactical_phone" -> mc.setScreen(new StarfallTacticalPhoneScreen(pos, json));
                case "airdrop_picker" -> mc.setScreen(new StarfallAirdropPickerScreen());
                case "radial", "radial_holo" -> mc.setScreen(new StarfallRadialScreen(StarfallRadialScreen.TriggerMode.TAP_TOGGLE));
                case "wall_picker" -> mc.setScreen(new StarfallWallPickerScreen());
                case "esc_settings" -> mc.setScreen(new StarfallEscSettingsScreen(mc.screen, json));
                case "mvp" -> mc.setScreen(new StarfallVictoryMvpScreen(json));
                case "quartermaster" -> mc.setScreen(new StarfallQuartermasterScreen(pos, opIdx, json));
                case "downed" -> applyDownedState(mc, json);
                    default -> mc.setScreen(new StarfallCommandHubScreen(pos, opIdx, json));
            }
        });
    }

    private static void applyDownedState(Minecraft mc, String json) {
        boolean bleeding = true;
        int timeLeft = 75;
        try {
            if (json != null && !json.isEmpty()) {
                JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
                if (obj.has("bleeding")) bleeding = obj.get("bleeding").getAsBoolean();
                if (obj.has("timeLeft")) timeLeft = Math.max(0, obj.get("timeLeft").getAsInt());
            }
        } catch (Throwable ignored) {
        }
        if (bleeding) {
            if (!downedActive) {
                downedMedicCalled = false;
                downedGiveUpHoldTicks = 0;
                downedMedicKeyWasDown = false;
            }
            downedActive = true;
            downedTimeLeftSec = timeLeft;
            downedLastSyncMs = System.currentTimeMillis();
            if (mc != null && mc.screen instanceof StarfallDownedScreen) {
                mc.setScreen(null);
            }
        } else {
            downedActive = false;
            downedGiveUpHoldTicks = 0;
            downedMedicCalled = false;
            downedMedicKeyWasDown = false;
            if (mc != null && mc.screen instanceof StarfallDownedScreen) {
                mc.setScreen(null);
            }
        }
    }

    public static boolean isDownedActive() {
        return downedActive;
    }

    public static int getDownedBannerHeight() {
        if (!downedActive) return 0;
        return downedGiveUpHoldTicks > 0 ? 30 : 24;
    }

    public static int getCarryBannerBottomY(Minecraft mc, int sh) {
        return sh - 76;
    }

    public static int getDownedBannerBottomY(Minecraft mc, int sh) {
        int y = sh - 76;
        if (StarfallCarryRenderer.hasLocalCarry(mc)) {
            y -= 22;
        }
        return y;
    }

    public static int getDamagedGhostBottomY(Minecraft mc, int sh) {
        int y = getDownedBannerBottomY(mc, sh);
        if (downedActive) {
            y -= (getDownedBannerHeight() + 4);
        }
        return y;
    }

    public static int getHoloBuilderBottomY(Minecraft mc, int sh) {
        int y = getDamagedGhostBottomY(mc, sh);
        if (StarfallHoloBuilderClient.hasDamagedGhosts()) {
            y -= 20;
        }
        return y;
    }

    /**
     * Computes horizontal [x, w] bounds for bottom-center HUD pills/bars.
     * When topY < 260 on narrow viewports (sw < 760), keeps bounds strictly clear of
     * Left-Column HUD (x=6..164, y=166..256) inside [170 .. sw - 10].
     */
    public static int[] computeBottomCenterBounds(int sw, int topY, int desiredW) {
        boolean avoidLeftCol = (sw < 760 && topY < 260);
        int minX = avoidLeftCol ? 170 : 12;
        int maxRight = avoidLeftCol ? (sw - 10) : (sw - 12);
        int maxW = Math.max(80, maxRight - minX);
        int w = Math.min(maxW, Math.max(80, desiredW));
        int x = minX + Math.max(0, (maxW - w) / 2);
        return new int[]{x, w};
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
        return "統一金庫 " + formatCoins(teamCopper);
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
        downedActive = false;
        downedGiveUpHoldTicks = 0;
        downedMedicCalled = false;
        downedMedicKeyWasDown = false;
        ACTIVE_PINGS.clear();
        StarfallSandTableScreen.clearClientCaches();
    }

    private static boolean isStarfallFullScreenOpen(Minecraft mc) {
        if (mc == null || mc.screen == null) return false;
        String cn = mc.screen.getClass().getName();
        return cn.startsWith("com.starfall.bridge.client.Starfall")
                && !(mc.screen instanceof StarfallRadialScreen);
    }

    private static void onRenderGuiLayerPre(RenderGuiLayerEvent.Pre event) {
        if (VanillaGuiLayers.EFFECTS.equals(event.getName())) {
            suppressVanillaToasts();
        }
        if (VanillaGuiLayers.BOSS_OVERLAY.equals(event.getName()) && isStarfallFullScreenOpen(Minecraft.getInstance())) {
            event.setCanceled(true);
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
            if (!mc.player.isAlive()) {
                downedActive = false;
                downedGiveUpHoldTicks = 0;
                downedMedicCalled = false;
                downedMedicKeyWasDown = false;
                if (mc.screen instanceof StarfallDownedScreen) {
                    mc.setScreen(null);
                }
            } else if (downedActive && mc.screen == null) {
                long win = mc.getWindow().getWindow();
                boolean medicDown = KEY_DOWNED_CALL_MEDIC.isDown()
                        || (KEY_DOWNED_CALL_MEDIC.matches(GLFW.GLFW_KEY_G, 0)
                        && GLFW.glfwGetKey(win, GLFW.GLFW_KEY_G) == GLFW.GLFW_PRESS);
                if (medicDown && !downedMedicKeyWasDown) {
                    downedMedicCalled = true;
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "downed", "call_medic", mc.player.blockPosition(), -1, "{}"
                    ));
                    if (mc.getSoundManager() != null) {
                        mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.2F));
                    }
                }
                downedMedicKeyWasDown = medicDown;

                boolean giveUpDown = KEY_DOWNED_GIVE_UP.isDown()
                        || (KEY_DOWNED_GIVE_UP.matches(GLFW.GLFW_KEY_X, 0)
                        && GLFW.glfwGetKey(win, GLFW.GLFW_KEY_X) == GLFW.GLFW_PRESS);
                if (giveUpDown) {
                    downedGiveUpHoldTicks++;
                    if (downedGiveUpHoldTicks >= DOWNED_GIVE_UP_REQUIRED_TICKS) {
                        downedGiveUpHoldTicks = 0;
                        downedActive = false;
                        PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                                "downed", "give_up", mc.player.blockPosition(), -1, "{}"
                        ));
                    }
                } else {
                    downedGiveUpHoldTicks = 0;
                }
            } else {
                downedGiveUpHoldTicks = 0;
                downedMedicKeyWasDown = false;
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

        if (mc.screen != null) return;

        render3DPings(gfx, font, mc, sw, sh);
        renderLeftColumnTelemetryAndOnboarding(gfx, font, sw, sh);
        renderCorridorAlerts(gfx, font, mc, sw);
        renderDownedBanner(gfx, font, mc, sw, sh);
        renderMutantPounceBar(gfx, font, sw, sh);
        renderFriendlyFireCrosshairX(gfx, font, sw, sh);
    }

    private static void renderLeftColumnTelemetryAndOnboarding(GuiGraphics gfx, Font font, int sw, int sh) {
        StarfallHoloNetwork.SyncTelemetryPayload tel = cachedTelemetry;

        // 1. Power Capacity & Currency compact card strictly below Minimap
        int boxX = Math.max(2, StarfallUiContent.layoutInt("hud.margin_x", 6));
        int boxY = 166;
        int boxW = 158;
        int boxH = 44;
        StarfallCelesTheme.drawHudBox(gfx, boxX, boxY, boxW, boxH, StarfallCelesTheme.COPPER);
        String coinLine = trimToWidth(font, StarfallUiContent.fmt("hud.team_copper_fmt", "統一金庫 {0}", formatCoins(teamCopper)), boxW - 12);
        gfx.drawString(font, coinLine, boxX + 7, boxY + 5, StarfallCelesTheme.COPPER, false);

        int powerLv = tel == null ? 1 : tel.powerLv();
        int powerKw = tel == null ? 100 : tel.powerKw();
        int powerCap = Math.max(100, powerLv * 250);
        boolean blackout = tel != null && tel.powerBlackout();
        float pRatio = Math.min(1.0F, Math.max(0.0F, (float) powerKw / powerCap));
        int barColor = blackout ? StarfallCelesTheme.RED : (pRatio < 0.25F ? StarfallCelesTheme.AMBER : StarfallCelesTheme.GREEN);
        String pwrLine = trimToWidth(font, blackout
                ? StarfallUiContent.text("hud.power_blackout", "電力過載斷電!")
                : StarfallUiContent.fmt("hud.power_line_fmt", "電網 Lv{0}: {1}/{2}kW", powerLv, powerKw, powerCap), boxW - 12);
        gfx.drawString(font, pwrLine, boxX + 7, boxY + 17, blackout ? StarfallCelesTheme.RED : StarfallCelesTheme.TEXT_BRIGHT, false);
        StarfallCelesTheme.drawSegmentedBar(gfx, boxX + 7, boxY + 30, boxW - 14, 6, 12, pRatio, barColor, 0xFF1A222D);

        // 2. Corridor Telemetry Chip
        if (cachedCorridor != null) {
            int cX = boxX;
            int cY = 214;
            String cText = cachedCorridor.inCorridor()
                    ? StarfallUiContent.fmt("hud.corridor_in_fmt", "戰術走廊 {0}m / {1}m", Math.round(cachedCorridor.corridorDist()), cachedCorridor.safeLimit())
                    : StarfallUiContent.fmt("hud.corridor_out_fmt", "偏離走廊 {0}m! 請回線內", Math.round(cachedCorridor.corridorDist()));
            int cCol = cachedCorridor.inCorridor() ? StarfallCelesTheme.CYAN_INFO : StarfallCelesTheme.AMBER;
            StarfallCelesTheme.drawHudBox(gfx, cX, cY, boxW, 14, cCol);
            gfx.drawString(font, trimToWidth(font, cText, boxW - 12), cX + 7, cY + 3, cCol, false);
        }

        // 3. 10-min Onboarding Objective Chip
        if (onboardingStartMs > 0L && StarfallUiContent.layoutBool("hud.show_tutorial_hint", true)) {
            long elapsedSec = (System.currentTimeMillis() - onboardingStartMs) / 1000L;
            if (elapsedSec < 600L || (tel != null && tel.day() <= 1)) {
                long remainSec = Math.max(0L, 600L - elapsedSec);
                int oX = boxX;
                int oY = 232;
                int oH = 24;
                if (oY + oH <= sh - 8) {
                    StarfallCelesTheme.drawHudBox(gfx, oX, oY, boxW, oH, StarfallCelesTheme.ACCENT);
                    String timer = (remainSec / 60) + ":" + String.format("%02d", remainSec % 60);
                    String l1 = StarfallUiContent.fmt("hud.goal_title_fmt", "戰備目標 ({0})", timer);
                    String l2 = (tel != null && tel.outpostsFriendly() > 0)
                            ? StarfallUiContent.text("hud.goal_expand", "擴展戰線與能源網")
                            : StarfallUiContent.text("hud.goal_armory", "打開兵工廠換職奪前哨");
                    gfx.drawString(font, trimToWidth(font, l1, boxW - 12), oX + 7, oY + 3, StarfallCelesTheme.ACCENT_2, false);
                    gfx.drawString(font, trimToWidth(font, l2, boxW - 12), oX + 7, oY + 13, StarfallCelesTheme.TEXT_BRIGHT, false);
                }
            }
        }
    }

    private static void renderCorridorAlerts(GuiGraphics gfx, Font font, Minecraft mc, int sw) {
        StarfallHoloNetwork.SyncCorridorTelemetryPayload c = cachedCorridor;
        if (c == null) return;
        int y = Math.max(35, StarfallTickerClient.getActiveBottomY(mc) + 3);
        if (c.activeConvoyHalted() > 0) {
            boolean flash = ((System.currentTimeMillis() / 350L) % 2L) == 0L;
            int col = flash ? StarfallCelesTheme.AMBER : StarfallCelesTheme.RED;
            int bw = Math.min(270, sw - 24);
            int x = (sw - bw) / 2;
            gfx.fill(x, y, x + bw, y + 18, 0xD024120E);
            StarfallCelesTheme.drawOutline(gfx, x, y, bw, 18, col);
            gfx.drawCenteredString(font, trimToWidth(font, StarfallUiContent.fmt("hud.convoy_sos_fmt", "SOS: 護衛車隊受阻 ({0} 輛) — 120s 內支援!", c.activeConvoyHalted()), bw - 12),
                    sw / 2, y + 5, col);
            y += 21;
        }
        if (c.aaThreatDist() > 0) {
            int bw = Math.min(220, sw - 24);
            int x = (sw - bw) / 2;
            gfx.fill(x, y, x + bw, y + 16, 0xD02A0F14);
            StarfallCelesTheme.drawOutline(gfx, x, y, bw, 16, StarfallCelesTheme.RED);
            gfx.drawCenteredString(font, trimToWidth(font, StarfallUiContent.fmt("hud.aa_warn_fmt", "防空鎖定警告! AA 砲火距離 {0}m", c.aaThreatDist()), bw - 12),
                    sw / 2, y + 4, StarfallCelesTheme.RED);
        }
    }

    private static void renderDownedBanner(GuiGraphics gfx, Font font, Minecraft mc, int sw, int sh) {
        if (!downedActive) return;
        int h = getDownedBannerHeight();
        int bottomY = getDownedBannerBottomY(mc, sh);
        int topY = bottomY - h;

        long elapsed = Math.max(0L, (System.currentTimeMillis() - downedLastSyncMs) / 1000L);
        int remSec = Math.max(0, downedTimeLeftSec - (int) elapsed);
        String line1 = StarfallUiContent.fmt("hud.downed_line1_fmt", "§c§l[重傷倒地爬行中] §f剩餘 {0}s  §7|  WASD 移動尋掩蔽", remSec);
        String medicPart = downedMedicCalled
                ? StarfallUiContent.text("hud.downed_medic_called", "§a✔ 已呼叫醫護兵")
                : StarfallUiContent.text("hud.downed_medic_call", "§e[G] 呼叫醫護兵救援");
        String line2 = medicPart + "  §7|  " + StarfallUiContent.text("hud.downed_giveup", "§c按住 [X] 1.5s 放棄回前哨");

        int rawTextW = Math.max(font.width(line1), font.width(line2));
        int desiredW = Math.max(220, rawTextW + 20);
        int[] bounds = computeBottomCenterBounds(sw, topY, desiredW);
        int x = bounds[0];
        int bw = bounds[1];
        float centerX = x + bw * 0.5F;
        StarfallCelesTheme.drawHudBox(gfx, x, topY, bw, h, StarfallCelesTheme.RED);
        float ts = (rawTextW + 20 > bw) ? Math.max(0.58F, (float) (bw - 12) / (float) Math.max(1, rawTextW)) : (sw < 700 ? 0.85F : 1.0F);
        int maxScaledW = Math.max(40, Math.round((bw - 10) / ts));
        String d1 = trimToWidth(font, line1, maxScaledW);
        String d2 = trimToWidth(font, line2, maxScaledW);
        if (ts < 0.99F) {
            gfx.pose().pushPose();
            gfx.pose().scale(ts, ts, 1.0F);
            gfx.drawCenteredString(font, d1, Math.round(centerX / ts), Math.round((topY + 3) / ts), StarfallCelesTheme.TEXT_BRIGHT);
            gfx.drawCenteredString(font, d2, Math.round(centerX / ts), Math.round((topY + 13) / ts), StarfallCelesTheme.TEXT);
            gfx.pose().popPose();
        } else {
            gfx.drawCenteredString(font, d1, Math.round(centerX), topY + 3, StarfallCelesTheme.TEXT_BRIGHT);
            gfx.drawCenteredString(font, d2, Math.round(centerX), topY + 13, StarfallCelesTheme.TEXT);
        }
        if (downedGiveUpHoldTicks > 0) {
            float prog = Math.min(1.0F, (float) downedGiveUpHoldTicks / DOWNED_GIVE_UP_REQUIRED_TICKS);
            StarfallCelesTheme.drawSegmentedBar(gfx, x + 8, topY + h - 6, bw - 16, 4, 14, prog, StarfallCelesTheme.AMBER, 0xFF281216);
        }
    }

    public static String trimToWidth(Font font, String s, int maxW) {
        if (s == null || font == null) return "";
        if (maxW <= 8 || font.width(s) <= maxW) return s;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (font.width(sb.toString() + ch + "…") > maxW) break;
            sb.append(ch);
        }
        return sb.append("…").toString();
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
