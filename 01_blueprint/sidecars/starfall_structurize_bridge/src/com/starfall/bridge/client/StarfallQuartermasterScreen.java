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
 * v2.0 CelesTech OS Quartermaster & Medbay Terminal Screen.
 * Responsive for 1080p Scale 2 & Scale 3, consuming Contract #4 live stock & cooldown telemetry.
 */
public final class StarfallQuartermasterScreen extends Screen {
    private final BlockPos terminalPos;
    private final int outpostIdx;
    private int alloyStock = 0;
    private int techCoreStock = 0;
    private long teamCopper = 0L;
    private int ammoPoolTotal = 0;
    private int resupplyCooldownSec = 0;

    public StarfallQuartermasterScreen(BlockPos pos, int outpostIdx, String json) {
        super(Component.literal("後勤軍需與野戰醫療站"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        this.outpostIdx = outpostIdx;
        this.teamCopper = StarfallHudClient.getTeamCopper();
        parseSnapshot(json);
    }

    private void parseSnapshot(String json) {
        try {
            if (json == null || json.isEmpty()) return;
            JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
            if (obj.has("alloyStock")) alloyStock = Math.max(0, obj.get("alloyStock").getAsInt());
            if (obj.has("techCoreStock")) techCoreStock = Math.max(0, obj.get("techCoreStock").getAsInt());
            if (obj.has("teamCopper")) teamCopper = Math.max(0L, obj.get("teamCopper").getAsLong());
            if (obj.has("ammoPoolTotal")) ammoPoolTotal = Math.max(0, obj.get("ammoPoolTotal").getAsInt());
            if (obj.has("resupplyCooldownSec")) resupplyCooldownSec = Math.max(0, obj.get("resupplyCooldownSec").getAsInt());
        } catch (Throwable ignored) {
        }
    }

    private int panelW() {
        return Math.min(420, Math.max(260, this.width - 16));
    }

    private int panelH() {
        return Math.min(272, Math.max(200, this.height - 14));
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

        int teleH = Math.min(82, Math.max(66, ph - 164));
        int actTop = py + 28 + teleH + 10;
        int footTop = py + ph - 22;
        int availActH = Math.max(60, footTop - 6 - actTop);

        int gapX = 8;
        int gapY = 6;
        int btnW = (pw - 24 - gapX) / 2;
        int btnH = Math.max(24, Math.min(34, (availActH - gapY) / 2));

        String[] actions = {"medbay_heal", "refill_ammo_smart", "req_c4_breach", "claim_daily_ration"};
        String[] labels = {
                "✚ 醫療艙全員滿血／止血",
                "⚡ 智能領取主副手彈匣",
                "☄ 領取 C4 爆破包與煙霧彈",
                resupplyCooldownSec > 0
                        ? ("⌛ 戰備補給冷卻 (" + resupplyCooldownSec + "s)")
                        : "📦 領取每日戰備補給物資"
        };
        for (int i = 0; i < actions.length; i++) {
            final String act = actions[i];
            int col = i % 2;
            int row = i / 2;
            int bx = px + 12 + col * (btnW + gapX);
            int by = actTop + row * (btnH + gapY);
            this.addRenderableWidget(Button.builder(Component.literal(labels[i]), b ->
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "quartermaster", act, terminalPos, outpostIdx, "{}"
                    ))
            ).bounds(bx, by, btnW, btnH).build());
        }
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

        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, StarfallCelesTheme.RED);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 24, StarfallCelesTheme.RED, true);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "戰地醫療艙與後勤軍需站", pw - 40),
                px + 10, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);

        // Live Stock & Economy Telemetry Card
        int cardX = px + 10;
        int cardY = py + 28;
        int cardW = pw - 20;
        int teleH = Math.min(82, Math.max(66, ph - 164));
        gfx.fill(cardX, cardY, cardX + cardW, cardY + teleH, StarfallCelesTheme.SURFACE);
        StarfallCelesTheme.drawOutline(gfx, cardX, cardY, cardW, teleH, StarfallCelesTheme.STEEL_BORDER);
        StarfallCelesTheme.drawCornerBrackets(gfx, cardX, cardY, cardW, teleH, 6, StarfallCelesTheme.RED);

        String econLine = "個人銅幣: " + StarfallHudClient.formatCoins(StarfallHudClient.getPersonalCopper())
                + "  |  團隊金庫: " + StarfallHudClient.formatCoins(teamCopper);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, econLine, cardW - 16),
                cardX + 8, cardY + 8, StarfallCelesTheme.COPPER, false);

        // 3 Resource & Ammo Stock Chips
        int chipY = cardY + 24;
        int chipH = Math.max(26, teleH - 32);
        int gap = 6;
        int chipW = (cardW - 16 - gap * 2) / 3;
        String[] titles = {"精煉合金庫存", "科技核心儲備", "虛擬彈藥總量"};
        String[] vals = {alloyStock + " 個", techCoreStock + " 顆", ammoPoolTotal + " 發"};
        int[] cols = {StarfallCelesTheme.AMBER, StarfallCelesTheme.CYAN_INFO, StarfallCelesTheme.GREEN};
        for (int i = 0; i < 3; i++) {
            int cx = cardX + 8 + i * (chipW + gap);
            gfx.fill(cx, chipY, cx + chipW, chipY + chipH, StarfallCelesTheme.CARD_BG);
            StarfallCelesTheme.drawOutline(gfx, cx, chipY, chipW, chipH, StarfallCelesTheme.STEEL_BORDER);
            gfx.drawCenteredString(this.font, StarfallHudClient.trimToWidth(this.font, titles[i], chipW - 6),
                    cx + chipW / 2, chipY + 5, StarfallCelesTheme.GRAY);
            gfx.drawCenteredString(this.font, StarfallHudClient.trimToWidth(this.font, vals[i], chipW - 6),
                    cx + chipW / 2, chipY + chipH - 13, cols[i]);
        }

        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                "提示：智能補彈依主副手槍枝自動配發口徑彈匣；右鍵或 ESC 關閉。", pw - 20),
                px + 10, py + ph - 17, StarfallCelesTheme.GRAY, false);

        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
