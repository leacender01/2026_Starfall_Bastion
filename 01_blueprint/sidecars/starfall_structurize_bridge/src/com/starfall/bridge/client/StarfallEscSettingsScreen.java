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
        int bw = Math.min(204, Math.max(120, w - 16));
        event.addListener(Button.builder(Component.literal("★ 星殞設定"), b ->
                Minecraft.getInstance().setScreen(new StarfallEscSettingsScreen(pause, "{}"))
        ).bounds(w / 2 - bw / 2, 16, bw, 20).build());
    }

    private int panelW() {
        return Math.min(410, Math.max(280, this.width - 16));
    }

    private int panelH() {
        return Math.min(266, Math.max(220, this.height - 14));
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("返回"), b -> {
            if (this.minecraft != null) this.minecraft.setScreen(parent);
        }).bounds(px + pw - 56, py + 4, 48, 18).build());

        int gapX = 8;
        int col2W = (pw - 32 - gapX) / 2;
        int col2X = px + 16 + col2W + gapX;

        // Row 1: AFK Pause & PvP FF
        this.addRenderableWidget(Button.builder(Component.literal("小隊掛機暫停: " + (afkPaused ? "已暫停" : "運行中")), b -> {
            afkPaused = !afkPaused;
            send("toggle_afk_pause", "{}");
            this.init();
        }).bounds(px + 16, py + 36, col2W, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("PvP 友軍誤傷: " + (pvpFf ? "開啟" : "關閉")), b -> {
            pvpFf = !pvpFf;
            send("toggle_pvp_ff", "{}");
            this.init();
        }).bounds(col2X, py + 36, col2W, 22).build());

        // Row 2: Iris Shaders & Distant Horizons
        boolean irisOn = queryIrisShadersEnabled();
        this.addRenderableWidget(Button.builder(Component.literal("Iris 光影開關: " + (irisOn ? "開啟" : "關閉")), b -> {
            toggleIrisShaders(!queryIrisShadersEnabled());
            this.statusToast = "已切換 Iris 光影狀態";
            this.init();
        }).bounds(px + 16, py + 64, col2W, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("遠景 LOD (DH): " + (dhLodEnabled ? "開啟" : "關閉")), b -> {
            dhLodEnabled = !dhLodEnabled;
            applyDistantHorizonsLod(dhLodEnabled);
            this.statusToast = "已切換 Distant Horizons LOD";
            this.init();
        }).bounds(col2X, py + 64, col2W, 22).build());

        // Row 3: Minimap Lock-North vs Rotate + Cold Update Vote
        this.addRenderableWidget(Button.builder(
                Component.literal("小地圖方向: " + (StarfallClientPrefs.lockNorth ? "鎖定正北" : "隨視角旋轉")), b -> {
                    StarfallClientPrefs.lockNorth = !StarfallClientPrefs.lockNorth;
                    this.init();
                }).bounds(px + 16, py + 92, col2W, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("冷更新投票 / 確認套用"), b -> {
            send("vote_cold_update", "{}");
            this.statusToast = "已送出冷更新就緒確認票";
        }).bounds(col2X, py + 92, col2W, 22).build());

        // Row 4: Layered Tactical Audio Sliders (stepped 0..100%)
        int col3Gap = 6;
        int col3W = (pw - 32 - col3Gap * 2) / 3;
        this.addRenderableWidget(Button.builder(Component.literal("語音音量: " + audioVoicePct + "%"), b -> {
            audioVoicePct = (audioVoicePct + 25) % 125;
            StarfallHudClient.applyLayeredAudioSettings(audioVoicePct, audioCombatPct, audioUiPct);
            this.statusToast = "已套用語音音量 " + audioVoicePct + "%";
            this.init();
        }).bounds(px + 16, py + 124, col3W, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("戰鬥音量: " + audioCombatPct + "%"), b -> {
            audioCombatPct = (audioCombatPct + 25) % 125;
            StarfallHudClient.applyLayeredAudioSettings(audioVoicePct, audioCombatPct, audioUiPct);
            this.statusToast = "已套用戰鬥音量 " + audioCombatPct + "%";
            this.init();
        }).bounds(px + 16 + col3W + col3Gap, py + 124, col3W, 22).build());

        this.addRenderableWidget(Button.builder(Component.literal("電台/UI: " + audioUiPct + "%"), b -> {
            audioUiPct = (audioUiPct + 25) % 125;
            StarfallHudClient.applyLayeredAudioSettings(audioVoicePct, audioCombatPct, audioUiPct);
            this.statusToast = "已套用電台音量 " + audioUiPct + "%";
            this.init();
        }).bounds(px + 16 + (col3W + col3Gap) * 2, py + 124, col3W, 22).build());

        // Row 5: Bug / Idea Feedback Box
        int sendW = 86;
        int boxW = pw - 32 - sendW - 6;
        int fbY = py + 170;
        this.feedbackBox = new EditBox(this.font, px + 16, fbY, boxW, 22, Component.literal("輸入 Bug 回報或建議..."));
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
        }).bounds(px + 16 + boxW + 6, fbY, sendW, 22).build());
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
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, StarfallCelesTheme.ACCENT);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 24, StarfallCelesTheme.ACCENT, true);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "星殞設定 (ESC 戰術系統面板)", pw - 76),
                px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);
        gfx.drawString(this.font, "開發團隊回饋 / Bug 回報：", px + 16, py + 156, StarfallCelesTheme.TEXT, false);
        if (!statusToast.isEmpty()) {
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, statusToast, pw - 32),
                    px + 16, py + ph - 42, StarfallCelesTheme.GREEN, false);
        }
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "所有切換即時生效，無需重開客戶端或編輯設定檔。", pw - 32),
                px + 16, py + ph - 20, StarfallCelesTheme.GRAY, false);
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
