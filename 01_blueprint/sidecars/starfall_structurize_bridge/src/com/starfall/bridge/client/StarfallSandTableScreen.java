package com.starfall.bridge.client;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.network.PacketDistributor;

import java.util.HashSet;
import java.util.Set;

/**
 * v2.0 3x3 Strategic Sand Table Command Terminal.
 * Responsive for 1080p Scale 2 (960x540) and Scale 3 (640x360),
 * consuming Contract #4 live snapshot fields with zero overlapping labels/controls.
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
    private int mffsLv = 0;
    private int powerLv = 1;
    private int turretLv = 1;
    private int ae2Lv = 0;
    private int icbmCooldownSec = 0;
    private int overdriveCooldownSec = 0;
    private final Set<String> unlockedTechs = new HashSet<>();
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
            if (obj.has("difficulty") && !obj.get("difficulty").isJsonNull()) difficulty = obj.get("difficulty").getAsString();
            if (obj.has("hqLevel")) hqLevel = Math.max(1, obj.get("hqLevel").getAsInt());
            if (obj.has("outpostCount")) outpostCount = Math.max(0, obj.get("outpostCount").getAsInt());
            if (obj.has("citadelShields")) citadelShields = Math.max(0, obj.get("citadelShields").getAsInt());
            if (obj.has("citadelBarrierDown")) citadelBarrierDown = obj.get("citadelBarrierDown").getAsBoolean();
            if (obj.has("convoyMode") && !obj.get("convoyMode").isJsonNull()) convoyMode = obj.get("convoyMode").getAsString();
            if (obj.has("ambientCrewCap")) ambientCrewCap = obj.get("ambientCrewCap").getAsInt();
            if (obj.has("pvpFf")) pvpFf = obj.get("pvpFf").getAsBoolean();
            if (obj.has("copper")) copper = obj.get("copper").getAsLong();
            if (obj.has("mffsLv")) mffsLv = Math.max(0, obj.get("mffsLv").getAsInt());
            if (obj.has("powerLv")) powerLv = Math.max(1, obj.get("powerLv").getAsInt());
            if (obj.has("turretLv")) turretLv = Math.max(0, obj.get("turretLv").getAsInt());
            if (obj.has("ae2Lv")) ae2Lv = Math.max(0, obj.get("ae2Lv").getAsInt());
            if (obj.has("icbmCooldownSec")) icbmCooldownSec = Math.max(0, obj.get("icbmCooldownSec").getAsInt());
            if (obj.has("overdriveCooldownSec")) overdriveCooldownSec = Math.max(0, obj.get("overdriveCooldownSec").getAsInt());
            unlockedTechs.clear();
            if (obj.has("unlockedTechs") && obj.get("unlockedTechs").isJsonArray()) {
                JsonArray arr = obj.getAsJsonArray("unlockedTechs");
                for (JsonElement el : arr) {
                    if (el != null && !el.isJsonNull()) {
                        unlockedTechs.add(el.getAsString());
                    }
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private int panelW() {
        return Math.min(460, Math.max(300, this.width - 16));
    }

    private int panelH() {
        return Math.min(312, Math.max(230, this.height - 14));
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("✕"), b -> this.onClose())
                .bounds(px + pw - 26, py + 4, 20, 18).build());

        if (!campaignStarted) {
            int gap = 6;
            int diffW = (pw - 24 - gap * 3) / 4;
            int diffY = py + Math.min(130, ph - 102);
            for (int i = 0; i < DIFFS.length; i++) {
                final String diffId = DIFFS[i];
                final String label = (diffId.equals(difficulty) ? "▶ " : "") + DIFF_LABELS[i];
                this.addRenderableWidget(Button.builder(Component.literal(label), b -> {
                    this.difficulty = diffId;
                    sendAction("set_difficulty", "{\"difficulty\":\"" + diffId + "\"}");
                    this.init();
                }).bounds(px + 12 + i * (diffW + gap), diffY, diffW, 24).build());
            }
            int ctaW = Math.min(220, pw - 40);
            this.addRenderableWidget(Button.builder(Component.literal("▶ 正式啟動星殞戰役"), b -> {
                sendAction("start_campaign", "{\"difficulty\":\"" + this.difficulty + "\"}");
                this.campaignStarted = true;
                this.onClose();
            }).bounds(px + (pw - ctaW) / 2, py + ph - 46, ctaW, 28).build());
            return;
        }

        // Post-start tabs
        int tabY = py + 29;
        int tabW = 112;
        this.addRenderableWidget(Button.builder(Component.literal((activeTab == 0 ? "▶ " : "") + "戰略總覽與編隊"), b -> {
            this.activeTab = 0;
            this.init();
        }).bounds(px + 12, tabY, tabW, 20).build());

        this.addRenderableWidget(Button.builder(Component.literal((activeTab == 1 ? "▶ " : "") + "科技研發樹"), b -> {
            this.activeTab = 1;
            this.init();
        }).bounds(px + 12 + tabW + 6, tabY, 100, 20).build());

        if (activeTab == 0) {
            int cardTop = tabY + 24;
            int cardH = Math.min(72, Math.max(58, ph - 216));
            int ctrlTop = cardTop + cardH + 8;

            int leftColW = (pw - 30) / 2;
            int rightColX = px + 12 + leftColW + 6;
            int rightColW = pw - 24 - leftColW - 6;

            // Row 1: Convoy Mode (Left) + Ambient Crew Selector (Right, placed below its label)
            String convoyLabel = "AI車隊: " + ("armed_escort".equals(convoyMode) ? "武裝護衛" : "背景直達");
            this.addRenderableWidget(Button.builder(Component.literal(convoyLabel), b -> {
                this.convoyMode = "armed_escort".equals(this.convoyMode) ? "background_direct" : "armed_escort";
                sendAction("set_convoy_mode", "{\"mode\":\"" + this.convoyMode + "\"}");
                this.init();
            }).bounds(px + 12, ctrlTop + 14, leftColW, 22).build());

            int crewGap = 3;
            int crewBtnW = (rightColW - crewGap * 3) / 4;
            for (int i = 0; i < CREW_PRESETS.length; i++) {
                final int cnt = CREW_PRESETS[i];
                String tag = (ambientCrewCap == cnt ? "[" : "") + cnt + "人" + (ambientCrewCap == cnt ? "]" : "");
                this.addRenderableWidget(Button.builder(Component.literal(tag), b -> {
                    this.ambientCrewCap = cnt;
                    sendAction("set_ambient_crew", "{\"count\":" + cnt + "}");
                    this.init();
                }).bounds(rightColX + i * (crewBtnW + crewGap), ctrlTop + 14, crewBtnW, 22).build());
            }

            // Row 2: PvP FF Toggle (Left) + HQ Upgrade (Right)
            int row2Y = ctrlTop + 42;
            this.addRenderableWidget(Button.builder(Component.literal("友軍誤傷 (FF): " + (pvpFf ? "開啟" : "關閉")), b -> {
                this.pvpFf = !this.pvpFf;
                sendAction("toggle_pvp_ff", "{\"enabled\":" + this.pvpFf + "}");
                this.init();
            }).bounds(px + 12, row2Y, leftColW, 22).build());

            String upgLabel = hqLevel >= 5
                    ? "主基地已達最高階 (Lv5)"
                    : ("升級主基地 (Lv" + hqLevel + " → Lv" + Math.min(5, hqLevel + 1) + ")");
            this.addRenderableWidget(Button.builder(Component.literal(upgLabel), b -> sendAction("upgrade_hq", "{}"))
                    .bounds(rightColX, row2Y, rightColW, 22).build());

            // Row 3: ICBM or Victory Endgame CTAs
            int row3Y = row2Y + 28;
            if (!victoryAchieved && hqLevel >= 5 && citadelBarrierDown) {
                String icbmLabel = icbmCooldownSec > 0
                        ? ("Path B 洲際飛彈冷卻中 (" + icbmCooldownSec + "s)")
                        : "☢ 發射 Path B 洲際彈道飛彈 (ICBM)";
                this.addRenderableWidget(Button.builder(Component.literal(icbmLabel), b -> {
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "citadel_icbm", "launch_icbm", this.terminalPos, -1, "{}"
                    ));
                    this.onClose();
                }).bounds(px + 12, row3Y, pw - 24, 22).build());
            } else if (victoryAchieved) {
                this.addRenderableWidget(Button.builder(Component.literal("Lv5 終局極限防衛"), b -> {
                    sendAction("lv5_endgame", "{}");
                    this.onClose();
                }).bounds(px + 12, row3Y, leftColW, 24).build());

                this.addRenderableWidget(Button.builder(Component.literal("遠征下一戰區 (+3600m)"), b -> {
                    sendAction("next_zone_3600", "{}");
                    this.onClose();
                }).bounds(rightColX, row3Y, rightColW, 24).build());
            }
        } else {
            // Tech tree tiers
            String[] techIds = {"tech_corridor", "tech_mech_bay", "tech_armor_plate", "tech_icbm_link"};
            String[] techNames = {
                    "I. 180m 戰術走廊擴展",
                    "II. 機械動力閘門 (B.1-B.3)",
                    "III. 無限耐久插板工藝",
                    "IV. 終極要塞彈道鏈路"
            };
            int listTop = tabY + 28;
            int availH = Math.max(110, (py + ph - 26) - listTop);
            int gap = 6;
            int btnH = Math.max(22, Math.min(34, (availH - gap * 3) / 4));
            for (int i = 0; i < techIds.length; i++) {
                final String tid = techIds[i];
                boolean done = unlockedTechs.contains(tid);
                String lbl = (done ? "✔ [已解鎖] " : "▶ 研發/部署: ") + techNames[i];
                this.addRenderableWidget(Button.builder(Component.literal(lbl), b ->
                        sendAction("unlock_tech", "{\"techId\":\"" + tid + "\"}")
                ).bounds(px + 16, listTop + i * (btnH + gap), pw - 32, btnH).build());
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
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;

        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, StarfallCelesTheme.AMBER);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 24, StarfallCelesTheme.AMBER, true);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "3×3 全息戰略沙盤 — 指揮中心", pw - 44),
                px + 10, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);

        if (!campaignStarted) {
            int cardX = px + 12;
            int cardW = pw - 24;
            int cardY = py + 34;
            int cardH = Math.max(54, (py + Math.min(130, ph - 102)) - cardY - 12);
            gfx.fill(cardX, cardY, cardX + cardW, cardY + cardH, StarfallCelesTheme.SURFACE);
            StarfallCelesTheme.drawOutline(gfx, cardX, cardY, cardW, cardH, StarfallCelesTheme.STEEL_BORDER);
            StarfallCelesTheme.drawCornerBrackets(gfx, cardX, cardY, cardW, cardH, 6, StarfallCelesTheme.AMBER);
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "戰役簡報：建立 180m 戰術補給走廊，奪取前哨並摧毀終極要塞。", cardW - 16),
                    cardX + 8, cardY + 8, StarfallCelesTheme.TEXT_BRIGHT, false);
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "正式啟動前，怪物生成與血月計時將保持凍結安全狀態。", cardW - 16),
                    cardX + 8, cardY + 24, StarfallCelesTheme.CYAN_INFO, false);
            gfx.drawString(this.font, "請選擇戰役難度：", cardX + 8, cardY + cardH - 16, StarfallCelesTheme.AMBER, false);
        } else if (activeTab == 0) {
            StarfallHoloNetwork.SyncTelemetryPayload tel = StarfallHudClient.getCachedTelemetry();
            int day = tel != null ? tel.day() : 1;
            int opFriendly = tel != null ? tel.outpostsFriendly() : outpostCount;
            int opTotal = tel != null ? tel.outpostsTotal() : Math.max(3, opFriendly);

            int tabY = py + 29;
            int cardTop = tabY + 24;
            int cardH = Math.min(72, Math.max(58, ph - 216));
            int cardX = px + 12;
            int cardW = pw - 24;
            gfx.fill(cardX, cardTop, cardX + cardW, cardTop + cardH, StarfallCelesTheme.SURFACE);
            StarfallCelesTheme.drawOutline(gfx, cardX, cardTop, cardW, cardH, StarfallCelesTheme.STEEL_BORDER);
            StarfallCelesTheme.drawCornerBrackets(gfx, cardX, cardTop, cardW, cardH, 6, StarfallCelesTheme.AMBER);

            String line1 = "Day " + day + " | 主基地 Lv" + hqLevel + " | 已控制前哨 " + opFriendly + "/" + opTotal
                    + " | 銅幣 " + StarfallHudClient.formatCoins(copper);
            String line2 = "敵堡外盾: " + (citadelBarrierDown ? "已解除" : "封鎖中")
                    + " | 護盾塔: " + citadelShields + " 座"
                    + (overdriveCooldownSec > 0 ? (" | 超載冷卻 " + overdriveCooldownSec + "s") : "");
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, line1, cardW - 16),
                    cardX + 8, cardTop + 6, StarfallCelesTheme.TEXT_BRIGHT, false);
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, line2, cardW - 16),
                    cardX + 8, cardTop + 19, StarfallCelesTheme.ACCENT, false);

            // 4 Subsystem Level Pills inside card
            int subY = cardTop + cardH - 22;
            int subGap = 5;
            int subW = (cardW - 16 - subGap * 3) / 4;
            String[] sysNames = {"電網 Lv" + powerLv, "砲塔 Lv" + turretLv, "MFFS Lv" + mffsLv, "AE2 Lv" + ae2Lv};
            int[] sysCols = {StarfallCelesTheme.GREEN, StarfallCelesTheme.ACCENT, StarfallCelesTheme.CYAN_INFO, StarfallCelesTheme.AMBER};
            for (int i = 0; i < 4; i++) {
                int sx = cardX + 8 + i * (subW + subGap);
                gfx.fill(sx, subY, sx + subW, subY + 15, StarfallCelesTheme.CARD_BG);
                StarfallCelesTheme.drawOutline(gfx, sx, subY, subW, 15, StarfallCelesTheme.STEEL_BORDER);
                gfx.drawCenteredString(this.font, StarfallHudClient.trimToWidth(this.font, sysNames[i], subW - 4), sx + subW / 2, subY + 4, sysCols[i]);
            }

            // Dedicated clear labels strictly above Row 1 controls
            int ctrlTop = cardTop + cardH + 8;
            int leftColW = (pw - 30) / 2;
            int rightColX = px + 12 + leftColW + 6;
            gfx.drawString(this.font, "後勤車隊作戰模式：", px + 12, ctrlTop + 2, StarfallCelesTheme.GRAY, false);
            gfx.drawString(this.font, "基地環境人員上限 (" + ambientCrewCap + " 名)：", rightColX, ctrlTop + 2, StarfallCelesTheme.GRAY, false);

            if (!victoryAchieved && !(hqLevel >= 5 && citadelBarrierDown)) {
                gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                        "提示：推進戰術走廊至敵方主堡，或升至 Lv5 解除外盾後啟動 ICBM。", pw - 24),
                        px + 12, py + ph - 18, StarfallCelesTheme.GRAY, false);
            }
        } else {
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                    "已解鎖科技項目：" + unlockedTechs.size() + " / 4  |  點擊項目立即研發或部署", pw - 24),
                    px + 12, py + ph - 18, StarfallCelesTheme.CYAN_INFO, false);
        }

        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
