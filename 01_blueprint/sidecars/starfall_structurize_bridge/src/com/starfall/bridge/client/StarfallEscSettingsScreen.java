package com.starfall.bridge.client;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallVehicleFleetHelper;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.PauseScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.ScreenEvent;
import net.neoforged.neoforge.network.PacketDistributor;

import java.lang.reflect.Method;

/**
 * M5 Surface 4: ESC -> 星殞設定 (Starfall Settings Screen).
 * Hooks directly into vanilla PauseScreen via ScreenEvent.Init.Post.
 * Controls:
 *  - Team AFK Pause
 *  - Layered Tactical Audio Sliders (Voice / Combat / Radio)
 *  - Cold-Update Vote / Confirm
 *  - Bug / Idea Feedback Submission
 *  - Iris Shader / Quality Toggle
 *  - Distant Horizons LOD Toggle
 *  - Minimap Rotate-vs-Lock-North Toggle
 *  - PvP Friendly Fire Toggle
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT)
public final class StarfallEscSettingsScreen extends Screen {
    private static volatile int audioVoicePct = StarfallHudClient.getVoiceVolumePct();
    private static volatile int audioCombatPct = StarfallHudClient.getCombatVolumePct();
    private static volatile int audioUiPct = StarfallHudClient.getUiVolumePct();
    private static volatile boolean dhLodEnabled = true;

    private final Screen parent;
    private boolean afkPaused = false;
    private boolean pvpFf = StarfallVehicleFleetHelper.isServerPvpFriendlyFire();
    private EditBox feedbackBox;
    private String statusToast = "";

    public StarfallEscSettingsScreen(Screen parent, String json) {
        super(Component.literal("星殞戰役設定 (Starfall Settings)"));
        this.parent = parent;
        try {
            if (json != null && !json.isEmpty()) {
                JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
                if (obj.has("afkPaused")) afkPaused = obj.get("afkPaused").getAsBoolean();
                if (obj.has("pvpFf")) pvpFf = obj.get("pvpFf").getAsBoolean();
            }
        } catch (Throwable ignored) {
        }
    }

    @SubscribeEvent
    public static void onPauseScreenInit(ScreenEvent.Init.Post event) {
        if (!(event.getScreen() instanceof PauseScreen pause)) return;
        int w = pause.width;
        event.addListener(Button.builder(Component.literal("★ 星殞設定"), b ->
                Minecraft.getInstance().setScreen(new StarfallEscSettingsScreen(pause, "{}"))
        ).bounds(w / 2 - 102, 16, 204, 20).build());
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int px = (this.width - 390) / 2;
        int py = (this.height - 260) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("返回"), b -> this.minecraft.setScreen(parent))
                .bounds(px + 332, py + 6, 48, 18).build());

        // Row 1: AFK Pause & PvP FF
        this.addRenderableWidget(Button.builder(Component.literal("小隊掛機暫停: " + (afkPaused ? "已暫停" : "運行中")), b -> {
            afkPaused = !afkPaused;
            send("toggle_afk_pause", "{}");
            this.init();
        }).bounds(px + 16, py + 38, 175, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("PvP 友軍誤傷: " + (pvpFf ? "開啟" : "關閉")), b -> {
            pvpFf = !pvpFf;
            send("toggle_pvp_ff", "{}");
            this.init();
        }).bounds(px + 199, py + 38, 175, 22).build());

        // Row 2: Iris Shaders & Distant Horizons
        boolean irisOn = queryIrisShadersEnabled();
        this.addRenderableWidget(Button.builder(Component.literal("Iris 光影開關: " + (irisOn ? "開啟" : "關閉")), b -> {
            toggleIrisShaders(!queryIrisShadersEnabled());
            this.statusToast = "已切換 Iris 光影狀態";
            this.init();
        }).bounds(px + 16, py + 66, 175, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("遠景 LOD (DH): " + (dhLodEnabled ? "開啟" : "關閉")), b -> {
            dhLodEnabled = !dhLodEnabled;
            applyDistantHorizonsLod(dhLodEnabled);
            this.statusToast = "已切換 Distant Horizons LOD";
            this.init();
        }).bounds(px + 199, py + 66, 175, 22).build());

        // Row 3: Minimap Lock-North vs Rotate + Cold Update Vote
        this.addRenderableWidget(Button.builder(
                Component.literal("小地圖方向: " + (StarfallClientPrefs.lockNorth ? "鎖定正北" : "隨視角旋轉")), b -> {
                    StarfallClientPrefs.lockNorth = !StarfallClientPrefs.lockNorth;
                    this.init();
                }).bounds(px + 16, py + 94, 175, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("冷更新投票 / 確認套用"), b -> {
            send("vote_cold_update", "{}");
            this.statusToast = "已送出冷更新就緒確認票";
        }).bounds(px + 199, py + 94, 175, 22).build());

        // Row 4: Layered Tactical Audio Sliders (stepped 0..100%)
        this.addRenderableWidget(Button.builder(Component.literal("語音呼喊音量: " + audioVoicePct + "%"), b -> {
            audioVoicePct = (audioVoicePct + 25) % 125;
            StarfallHudClient.applyLayeredAudioSettings(audioVoicePct, audioCombatPct, audioUiPct);
            this.statusToast = "已套用語音音量 " + audioVoicePct + "%";
            this.init();
        }).bounds(px + 16, py + 128, 114, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("槍戰爆破音: " + audioCombatPct + "%"), b -> {
            audioCombatPct = (audioCombatPct + 25) % 125;
            StarfallHudClient.applyLayeredAudioSettings(audioVoicePct, audioCombatPct, audioUiPct);
            this.statusToast = "已套用戰鬥音量 " + audioCombatPct + "%";
            this.init();
        }).bounds(px + 138, py + 128, 114, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("電台與UI音: " + audioUiPct + "%"), b -> {
            audioUiPct = (audioUiPct + 25) % 125;
            StarfallHudClient.applyLayeredAudioSettings(audioVoicePct, audioCombatPct, audioUiPct);
            this.statusToast = "已套用電台音量 " + audioUiPct + "%";
            this.init();
        }).bounds(px + 260, py + 128, 114, 22).build());

        // Row 5: Bug / Idea Feedback Box
        this.feedbackBox = new EditBox(this.font, px + 16, py + 174, 260, 22, Component.literal("輸入 Bug 回報或建議..."));
        this.feedbackBox.setMaxLength(180);
        this.feedbackBox.setHint(Component.literal("輸入 Bug 回報或遊戲建議..."));
        this.addRenderableWidget(this.feedbackBox);

        this.addRenderableWidget(Button.builder(Component.literal("送出回報"), b -> {
            String msg = this.feedbackBox.getValue().trim();
            if (!msg.isEmpty()) {
                String escaped = msg.replace("\\", "\\\\").replace("\"", "\\\"");
                send("submit_feedback", "{\"category\":\"player_ui\",\"message\":\"" + escaped + "\"}");
                this.feedbackBox.setValue("");
                this.statusToast = "已成功寫入回饋收件匣！";
            }
        }).bounds(px + 282, py + 174, 92, 22).build());
    }

    private void send(String actionId, String json) {
        BlockPos pos = this.minecraft != null && this.minecraft.player != null
                ? this.minecraft.player.blockPosition() : BlockPos.ZERO;
        PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                "esc_settings", actionId, pos, -1, json
        ));
    }

    private static boolean queryIrisShadersEnabled() {
        try {
            Class<?> apiCls = Class.forName("net.irisshaders.iris.api.v0.IrisApi");
            Object api = apiCls.getMethod("getInstance").invoke(null);
            Object cfg = apiCls.getMethod("getConfig").invoke(api);
            return (Boolean) cfg.getClass().getMethod("areShadersEnabled").invoke(cfg);
        } catch (Throwable t) {
            return false;
        }
    }

    private static void toggleIrisShaders(boolean enable) {
        try {
            Class<?> apiCls = Class.forName("net.irisshaders.iris.api.v0.IrisApi");
            Object api = apiCls.getMethod("getInstance").invoke(null);
            Object cfg = apiCls.getMethod("getConfig").invoke(api);
            cfg.getClass().getMethod("setShadersEnabledAndApply", boolean.class).invoke(cfg, enable);
        } catch (Throwable ignored) {
        }
    }

    private static void applyDistantHorizonsLod(boolean enable) {
        try {
            Class<?> cfgCls = Class.forName("com.seibel.distanthorizons.core.config.Config");
            Object clientObj = cfgCls.getField("Client").get(null);
            Object advObj = clientObj.getClass().getField("Advanced").get(clientObj);
            Object graphicsObj = advObj.getClass().getField("Graphics").get(advObj);
            Object qualityObj = graphicsObj.getClass().getField("Quality").get(graphicsObj);
            Object drawDist = qualityObj.getClass().getField("lodChunkRenderDistanceRadius").get(qualityObj);
            Method setM = drawDist.getClass().getMethod("set", Object.class);
            setM.invoke(drawDist, enable ? 128 : 16);
        } catch (Throwable ignored) {
        }
    }

    @Override
    public void renderBackground(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        gfx.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
    }

    @Override
    public void render(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        renderBackground(gfx, mouseX, mouseY, partialTick);
        int px = (this.width - 390) / 2;
        int py = (this.height - 260) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, 390, 260, StarfallCelesTheme.ACCENT);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, 386, 24, StarfallCelesTheme.ACCENT, true);
        gfx.drawString(this.font, "星殞設定 (ESC 戰術系統面板)", px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);
        gfx.drawString(this.font, "開發團隊回饋 / Bug 回報：", px + 16, py + 160, StarfallCelesTheme.TEXT, false);
        if (!statusToast.isEmpty()) {
            gfx.drawString(this.font, statusToast, px + 16, py + 212, StarfallCelesTheme.GREEN, false);
        }
        gfx.drawString(this.font, "所有切換即時生效，無需重開客戶端或編輯設定檔。", px + 16, py + 234, StarfallCelesTheme.GRAY, false);
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
