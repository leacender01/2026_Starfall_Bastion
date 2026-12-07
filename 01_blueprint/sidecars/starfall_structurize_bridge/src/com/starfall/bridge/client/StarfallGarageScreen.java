package com.starfall.bridge.client;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * v2.0 CelesTech OS Heavy Vehicle Hangar & Fleet Terminal Screen.
 * Responsive for 1080p Scale 2 & Scale 3, displaying Contract #4 fleet breakdown,
 * convoy alerts, and deployment/tow controls with zero overlap.
 */
public final class StarfallGarageScreen extends Screen {
    private final BlockPos terminalPos;
    private final int outpostIdx;
    private int fleetUsed = 0;
    private int fleetCap = 3;
    private int activeTrucks = 0;
    private int activeTanks = 0;
    private int activeHelis = 0;
    private int airdropCooldownSec = 0;
    private int garageSpawnCooldownSec = 0;
    private int convoyHaltedCount = 0;

    public StarfallGarageScreen(BlockPos pos, int outpostIdx, String json) {
        super(Component.literal("重裝載具機庫終端"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        this.outpostIdx = outpostIdx;
        parseSnapshot(json);
    }

    private void parseSnapshot(String json) {
        try {
            if (json == null || json.isEmpty()) return;
            JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
            if (obj.has("fleetUsed")) fleetUsed = Math.max(0, obj.get("fleetUsed").getAsInt());
            if (obj.has("fleetCap")) fleetCap = Math.max(1, obj.get("fleetCap").getAsInt());
            if (obj.has("activeTrucks")) activeTrucks = Math.max(0, obj.get("activeTrucks").getAsInt());
            if (obj.has("activeTanks")) activeTanks = Math.max(0, obj.get("activeTanks").getAsInt());
            if (obj.has("activeHelis")) activeHelis = Math.max(0, obj.get("activeHelis").getAsInt());
            if (obj.has("airdropCooldownSec")) airdropCooldownSec = Math.max(0, obj.get("airdropCooldownSec").getAsInt());
            if (obj.has("garageSpawnCooldownSec")) garageSpawnCooldownSec = Math.max(0, obj.get("garageSpawnCooldownSec").getAsInt());
            if (obj.has("convoyHaltedCount")) convoyHaltedCount = Math.max(0, obj.get("convoyHaltedCount").getAsInt());
        } catch (Throwable ignored) {
        }
    }

    private int panelW() {
        return Math.min(430, Math.max(260, this.width - 16));
    }

    private int panelH() {
        return Math.min(280, Math.max(205, this.height - 14));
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

        int teleH = Math.min(88, Math.max(70, ph - 166));
        int actTop = py + 28 + teleH + 10;
        int footTop = py + ph - 22;
        int availActH = Math.max(60, footTop - 6 - actTop);

        int gapX = 8;
        int gapY = 6;
        int btnW = (pw - 24 - gapX) / 2;
        int btnH = Math.max(24, Math.min(34, (availActH - gapY) / 2));

        String cdTag = garageSpawnCooldownSec > 0 ? (" (" + garageSpawnCooldownSec + "s)") : "";
        String[] actions = {"spawn_scout_jeep", "spawn_armored_apc", "tow_empty_vehicles", "toggle_hangar_door"};
        String[] labels = {
                "🚙 部署偵察車 / 補給卡車" + cdTag,
                "🛡 部署裝甲突擊戰車 (Lv2+)" + cdTag,
                "🪝 遠程拖吊無人空載具回庫",
                "🚪 切換 B.1 機庫電動鐵捲門"
        };
        for (int i = 0; i < actions.length; i++) {
            final String act = actions[i];
            int col = i % 2;
            int row = i / 2;
            int bx = px + 12 + col * (btnW + gapX);
            int by = actTop + row * (btnH + gapY);
            this.addRenderableWidget(Button.builder(Component.literal(labels[i]), b -> send(act))
                    .bounds(bx, by, btnW, btnH).build());
        }
    }

    private void send(String actionId) {
        PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                "garage", actionId, terminalPos, outpostIdx, "{}"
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

        boolean halted = convoyHaltedCount > 0;
        int accent = halted ? StarfallCelesTheme.RED : StarfallCelesTheme.AMBER;

        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, accent);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 24, accent, halted);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "重裝載具機庫與車隊調度終端", pw - 96),
                px + 10, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);
        if (halted) {
            StarfallCelesTheme.drawPillBadge(gfx, this.font, "車隊受阻 " + convoyHaltedCount, px + pw - 32, py + 7, StarfallCelesTheme.RED, StarfallCelesTheme.RED);
        }

        // Fleet Telemetry Card
        int cardX = px + 10;
        int cardY = py + 28;
        int cardW = pw - 20;
        int teleH = Math.min(88, Math.max(70, ph - 166));
        gfx.fill(cardX, cardY, cardX + cardW, cardY + teleH, StarfallCelesTheme.SURFACE);
        StarfallCelesTheme.drawOutline(gfx, cardX, cardY, cardW, teleH, StarfallCelesTheme.STEEL_BORDER);
        StarfallCelesTheme.drawCornerBrackets(gfx, cardX, cardY, cardW, teleH, 6, accent);

        float ratio = Math.min(1.0F, (float) fleetUsed / Math.max(1, fleetCap));
        int barCol = fleetUsed >= fleetCap ? StarfallCelesTheme.RED : StarfallCelesTheme.GREEN;
        String capText = "現役載具編制: " + fleetUsed + " / " + fleetCap + " 台"
                + (airdropCooldownSec > 0 ? ("  |  空投冷卻 " + airdropCooldownSec + "s") : "  |  空投就緒");
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, capText, cardW - 16),
                cardX + 8, cardY + 7, StarfallCelesTheme.TEXT_BRIGHT, false);
        StarfallCelesTheme.drawSegmentedBar(gfx, cardX + 8, cardY + 19, cardW - 16, 6, 14, ratio, barCol, 0xFF1F2630);

        // 3 Fleet Type Chips
        int chipY = cardY + 30;
        int chipH = Math.max(24, teleH - 38);
        int gap = 6;
        int chipW = (cardW - 16 - gap * 2) / 3;
        String[] fTitles = {"輪式/卡車", "裝甲戰車", "旋翼直升機"};
        int[] fCounts = {activeTrucks, activeTanks, activeHelis};
        int[] fCols = {StarfallCelesTheme.CYAN_INFO, StarfallCelesTheme.AMBER, StarfallCelesTheme.GREEN};
        for (int i = 0; i < 3; i++) {
            int cx = cardX + 8 + i * (chipW + gap);
            gfx.fill(cx, chipY, cx + chipW, chipY + chipH, StarfallCelesTheme.CARD_BG);
            StarfallCelesTheme.drawOutline(gfx, cx, chipY, chipW, chipH, StarfallCelesTheme.STEEL_BORDER);
            gfx.drawCenteredString(this.font, StarfallHudClient.trimToWidth(this.font, fTitles[i], chipW - 6),
                    cx + chipW / 2, chipY + 4, StarfallCelesTheme.GRAY);
            gfx.drawCenteredString(this.font, fCounts[i] + " 台",
                    cx + chipW / 2, chipY + chipH - 12, fCols[i]);
        }

        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                "提示：空載具不會自爆，可使用遠程拖吊回收編制名額；右鍵或 ESC 關閉。", pw - 20),
                px + 10, py + ph - 17, StarfallCelesTheme.GRAY, false);

        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
