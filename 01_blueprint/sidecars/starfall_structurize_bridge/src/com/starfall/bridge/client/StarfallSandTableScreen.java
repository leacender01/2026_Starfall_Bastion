package com.starfall.bridge.client;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * M5 Surface 1: 3x3 Strategic Sand Table Screen.
 * Supports 3 campaign lifecycle modes:
 *  - Day-0 Pre-Start: Campaign briefing, 4-difficulty selector, [正式啟動星殞戰役]
 *  - Post-Start: Strategic overview, integrated Tech Tree (replacing FTB Quests),
 *    AI Convoy Mode (armed_escort vs background_direct), Ambient Crew slider (0/4/8/12), PvP FF toggle
 *  - Post-Victory: [Lv5 終局極限防衛] & [遠征下一戰區 +3600m]
 */
public final class StarfallSandTableScreen extends Screen {
    private static final String[] DIFFS = {"relaxed", "standard", "nightmare", "apocalypse"};
    private static final String[] DIFF_LABELS = {"休閒", "標準", "噩夢", "天啟"};
    private static final int[] CREW_PRESETS = {0, 4, 8, 12};

    private final BlockPos terminalPos;
    private boolean campaignStarted;
    private boolean victoryAchieved;
    private String difficulty = "standard";
    private int hqLevel = 1;
    private int outpostCount = 0;
    private int citadelShields = 4;
    private boolean citadelBarrierDown = false;
    private String convoyMode = "armed_escort";
    private int ambientCrewCap = 8;
    private boolean pvpFf = false;
    private long copper = 0L;
    private int activeTab = 0; // 0=Overview/Ops, 1=TechTree

    public StarfallSandTableScreen(BlockPos pos, String snapshotJson) {
        super(Component.literal("3×3 全息戰略沙盤"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        parseSnapshot(snapshotJson);
    }

    private void parseSnapshot(String json) {
        try {
            if (json == null || json.isEmpty()) return;
            JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
            if (obj.has("campaignStarted")) campaignStarted = obj.get("campaignStarted").getAsBoolean();
            if (obj.has("victoryAchieved")) victoryAchieved = obj.get("victoryAchieved").getAsBoolean();
            if (obj.has("difficulty")) difficulty = obj.get("difficulty").getAsString();
            if (obj.has("hqLevel")) hqLevel = Math.max(1, obj.get("hqLevel").getAsInt());
            if (obj.has("outpostCount")) outpostCount = obj.get("outpostCount").getAsInt();
            if (obj.has("citadelShields")) citadelShields = obj.get("citadelShields").getAsInt();
            if (obj.has("citadelBarrierDown")) citadelBarrierDown = obj.get("citadelBarrierDown").getAsBoolean();
            if (obj.has("convoyMode")) convoyMode = obj.get("convoyMode").getAsString();
            if (obj.has("ambientCrewCap")) ambientCrewCap = obj.get("ambientCrewCap").getAsInt();
            if (obj.has("pvpFf")) pvpFf = obj.get("pvpFf").getAsBoolean();
            if (obj.has("copper")) copper = obj.get("copper").getAsLong();
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int px = (this.width - 380) / 2;
        int py = (this.height - 250) / 2;

        // Close button
        this.addRenderableWidget(Button.builder(Component.literal("✕"), b -> this.onClose())
                .bounds(px + 354, py + 6, 20, 18).build());

        if (!campaignStarted) {
            // Day-0 Difficulty buttons
            for (int i = 0; i < DIFFS.length; i++) {
                final String diffId = DIFFS[i];
                final String label = (diffId.equals(difficulty) ? "▶ " : "") + DIFF_LABELS[i];
                this.addRenderableWidget(Button.builder(Component.literal(label), b -> {
                    this.difficulty = diffId;
                    sendAction("set_difficulty", "{\"difficulty\":\"" + diffId + "\"}");
                    this.init();
                }).bounds(px + 20 + i * 86, py + 118, 80, 22).build());
            }
            // Start campaign CTA
            this.addRenderableWidget(Button.builder(Component.literal("▶ 正式啟動星殞戰役"), b -> {
                sendAction("start_campaign", "{\"difficulty\":\"" + this.difficulty + "\"}");
                this.campaignStarted = true;
                this.onClose();
            }).bounds(px + 95, py + 195, 190, 28).build());
            return;
        }

        // Post-start tabs
        this.addRenderableWidget(Button.builder(Component.literal("戰略總覽與編隊"), b -> {
            this.activeTab = 0;
            this.init();
        }).bounds(px + 16, py + 32, 115, 20).build());

        this.addRenderableWidget(Button.builder(Component.literal("科技研發樹"), b -> {
            this.activeTab = 1;
            this.init();
        }).bounds(px + 136, py + 32, 105, 20).build());

        if (activeTab == 0) {
            // Convoy Mode toggle
            String convoyLabel = "AI車隊模式: " + ("armed_escort".equals(convoyMode) ? "武裝護衛 (預設)" : "背景直達");
            this.addRenderableWidget(Button.builder(Component.literal(convoyLabel), b -> {
                this.convoyMode = "armed_escort".equals(this.convoyMode) ? "background_direct" : "armed_escort";
                sendAction("set_convoy_mode", "{\"mode\":\"" + this.convoyMode + "\"}");
                this.init();
            }).bounds(px + 18, py + 122, 175, 22).build());

            // Ambient Crew presets 0 / 4 / 8 / 12
            for (int i = 0; i < CREW_PRESETS.length; i++) {
                final int cnt = CREW_PRESETS[i];
                String tag = (ambientCrewCap == cnt ? "[" : "") + cnt + "人" + (ambientCrewCap == cnt ? "]" : "");
                this.addRenderableWidget(Button.builder(Component.literal(tag), b -> {
                    this.ambientCrewCap = cnt;
                    sendAction("set_ambient_crew", "{\"count\":" + cnt + "}");
                    this.init();
                }).bounds(px + 204 + i * 40, py + 122, 37, 22).build());
            }

            // PvP FF toggle
            this.addRenderableWidget(Button.builder(Component.literal("友軍誤傷 (FF): " + (pvpFf ? "開啟" : "關閉")), b -> {
                this.pvpFf = !this.pvpFf;
                sendAction("toggle_pvp_ff", "{\"enabled\":" + this.pvpFf + "}");
                this.init();
            }).bounds(px + 18, py + 150, 175, 22).build());

            // HQ Upgrade button
            this.addRenderableWidget(Button.builder(Component.literal("升級主基地防線 (Lv" + hqLevel + " → Lv" + Math.min(5, hqLevel + 1) + ")"), b -> {
                sendAction("upgrade_hq", "{}");
            }).bounds(px + 204, py + 150, 160, 22).build());

            if (!victoryAchieved && hqLevel >= 5 && citadelBarrierDown) {
                this.addRenderableWidget(Button.builder(Component.literal("發射 Path B 洲際彈道飛彈 (ICBM)"), b -> {
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "citadel_icbm", "launch_icbm", this.terminalPos, -1, "{}"
                    ));
                    this.onClose();
                }).bounds(px + 18, py + 180, 346, 22).build());
            }

            if (victoryAchieved) {
                this.addRenderableWidget(Button.builder(Component.literal("Lv5 終局極限防衛"), b -> {
                    sendAction("lv5_endgame", "{}");
                    this.onClose();
                }).bounds(px + 18, py + 204, 165, 26).build());

                this.addRenderableWidget(Button.builder(Component.literal("遠征下一戰區 (+3600m)"), b -> {
                    sendAction("next_zone_3600", "{}");
                    this.onClose();
                }).bounds(px + 196, py + 204, 168, 26).build());
            }
        } else {
            // Tech tree tiers replacing FTB Quests
            String[] techIds = {"tech_corridor", "tech_mech_bay", "tech_armor_plate", "tech_icbm_link"};
            String[] techNames = {"I. 180m 戰術走廊擴展", "II. 機械動力閘門 (B.1-B.3)", "III. 無限耐久插板工藝", "IV. 終極要塞彈道鏈路"};
            for (int i = 0; i < techIds.length; i++) {
                final String tid = techIds[i];
                this.addRenderableWidget(Button.builder(Component.literal("研發/部署: " + techNames[i]), b -> {
                    sendAction("unlock_tech", "{\"techId\":\"" + tid + "\"}");
                }).bounds(px + 24, py + 68 + i * 34, 332, 26).build());
            }
        }
    }

    private void sendAction(String actionId, String json) {
        PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                "sand_table", actionId, this.terminalPos, -1, json
        ));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        gfx.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
    }

    @Override
    public void render(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        renderBackground(gfx, mouseX, mouseY, partialTick);
        int px = (this.width - 380) / 2;
        int py = (this.height - 250) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, 380, 250, StarfallCelesTheme.AMBER);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, 376, 24, StarfallCelesTheme.AMBER, true);
        gfx.drawString(this.font, "3×3 全息戰略沙盤 — 指揮中心", px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);

        if (!campaignStarted) {
            gfx.drawString(this.font, "戰役簡報：建立 180m 戰術補給走廊，奪取前哨並摧毀終極要塞。", px + 20, py + 44, StarfallCelesTheme.TEXT, false);
            gfx.drawString(this.font, "在正式啟動前，世界怪物生成與血月計時將保持凍結安全狀態。", px + 20, py + 60, StarfallCelesTheme.CYAN_INFO, false);
            gfx.drawString(this.font, "請選擇戰役難度：", px + 20, py + 96, StarfallCelesTheme.AMBER, false);
        } else if (activeTab == 0) {
            StarfallHoloNetwork.SyncTelemetryPayload tel = StarfallHudClient.getCachedTelemetry();
            int day = tel != null ? tel.day() : 1;
            int opFriendly = tel != null ? tel.outpostsFriendly() : outpostCount;
            int opTotal = tel != null ? tel.outpostsTotal() : Math.max(3, opFriendly);
            gfx.drawString(this.font, "戰役第 " + day + " 日 | 主基地 Lv" + hqLevel + " | 已控制前哨 " + opFriendly + "/" + opTotal,
                    px + 18, py + 64, StarfallCelesTheme.TEXT_BRIGHT, false);
            gfx.drawString(this.font, "終極要塞外盾: " + (citadelBarrierDown ? "已解除" : "封鎖中")
                    + " | 內層護盾塔: " + citadelShields + " 座 | 銅幣: " + StarfallHudClient.formatCoins(copper),
                    px + 18, py + 82, StarfallCelesTheme.ACCENT, false);
            gfx.drawString(this.font, "環境後勤人員上限 (Ambient Crew): " + ambientCrewCap + " 名",
                    px + 204, py + 108, StarfallCelesTheme.GRAY, false);
            if (!victoryAchieved) {
                gfx.drawString(this.font, "提示：透過戰術走廊推進至終極要塞，或啟動 Path B 洲際彈道飛彈。",
                        px + 18, py + 210, StarfallCelesTheme.GRAY, false);
            }
        }
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
