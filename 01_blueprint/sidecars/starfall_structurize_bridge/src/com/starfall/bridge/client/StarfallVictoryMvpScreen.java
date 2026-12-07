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
 * M5 Surface 5B: Fullscreen Victory MVP Scoreboard (5 Honor Titles).
 */
public final class StarfallVictoryMvpScreen extends Screen {
    private String victoryPath = "Path B — 洲際彈道飛彈精準斬首";
    private String titleKiller = "主戰突擊手 (142 擊殺)";
    private String titleLogistics = "後勤車長 (64 箱運補)";
    private String titleEngineer = "工兵隊長 (38 條戰術路)";
    private String titleConqueror = "前線尖兵 (4 座前哨)";
    private String titleMedic = "戰地醫護 (12 次救援)";

    public StarfallVictoryMvpScreen(String json) {
        super(Component.literal("星殞戰役勝利結算 — 榮譽勳章榜"));
        try {
            if (json != null && !json.isEmpty()) {
                JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
                if (obj.has("victoryPath")) victoryPath = obj.get("victoryPath").getAsString();
                if (obj.has("killer")) titleKiller = obj.get("killer").getAsString();
                if (obj.has("logistics")) titleLogistics = obj.get("logistics").getAsString();
                if (obj.has("engineer")) titleEngineer = obj.get("engineer").getAsString();
                if (obj.has("conqueror")) titleConqueror = obj.get("conqueror").getAsString();
                if (obj.has("medic")) titleMedic = obj.get("medic").getAsString();
            }
        } catch (Throwable ignored) {
        }
    }

    private int panelW() {
        return Math.min(430, Math.max(280, this.width - 16));
    }

    private int panelH() {
        return Math.min(260, Math.max(210, this.height - 14));
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;

        int footY = py + ph - 34;
        int gap = 6;
        int btnW1 = (pw - 32 - gap * 2) * 32 / 100;
        int btnW2 = (pw - 32 - gap * 2) * 38 / 100;
        int btnW3 = pw - 32 - gap * 2 - btnW1 - btnW2;

        this.addRenderableWidget(Button.builder(Component.literal("Lv5 終局極限防衛"), b -> {
            sendSandTable("lv5_endgame");
            this.onClose();
        }).bounds(px + 16, footY, btnW1, 24).build());

        this.addRenderableWidget(Button.builder(Component.literal("遠征下一戰區 +3600m"), b -> {
            sendSandTable("next_zone_3600");
            this.onClose();
        }).bounds(px + 16 + btnW1 + gap, footY, btnW2, 24).build());

        this.addRenderableWidget(Button.builder(Component.literal("關閉結算"), b -> this.onClose())
                .bounds(px + 16 + btnW1 + btnW2 + gap * 2, footY, btnW3, 24).build());
    }

    private void sendSandTable(String actionId) {
        BlockPos p = minecraft != null && minecraft.player != null ? minecraft.player.blockPosition() : BlockPos.ZERO;
        PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                "sand_table", actionId, p, -1, "{}"
        ));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        gfx.fill(0, 0, this.width, this.height, 0xDD060A10);
    }

    @Override
    public void render(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        renderBackground(gfx, mouseX, mouseY, partialTick);
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, StarfallCelesTheme.AMBER);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 26, StarfallCelesTheme.AMBER, true);
        gfx.drawCenteredString(this.font, StarfallHudClient.trimToWidth(this.font, "★ 星殞戰役勝利 — 終極要塞已摧毀 ★", pw - 24),
                this.width / 2, py + 10, StarfallCelesTheme.TEXT_BRIGHT);
        gfx.drawCenteredString(this.font, StarfallHudClient.trimToWidth(this.font, "勝利途徑: " + victoryPath, pw - 24),
                this.width / 2, py + 36, StarfallCelesTheme.ACCENT);

        String[] titles = {"殲敵戰神", "後勤運箱車神", "首席修路工兵", "據點征服者", "戰地醫神"};
        String[] winners = {titleKiller, titleLogistics, titleEngineer, titleConqueror, titleMedic};
        int[] cols = {StarfallCelesTheme.RED, StarfallCelesTheme.AMBER, StarfallCelesTheme.CYAN_INFO, StarfallCelesTheme.ACCENT, StarfallCelesTheme.GREEN};
        int listTop = py + 52;
        int availH = Math.max(110, (py + ph - 40) - listTop);
        int rowStep = availH / 5;
        int rowH = Math.max(18, rowStep - 4);
        int labelColW = Math.min(126, (pw - 40) / 3);
        for (int i = 0; i < 5; i++) {
            int ry = listTop + i * rowStep;
            gfx.fill(px + 16, ry, px + pw - 16, ry + rowH, StarfallCelesTheme.CARD_BG);
            StarfallCelesTheme.drawOutline(gfx, px + 16, ry, pw - 32, rowH, cols[i]);
            gfx.drawString(this.font, "【" + titles[i] + "】", px + 22, ry + (rowH - 8) / 2, cols[i], false);
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, winners[i], pw - 44 - labelColW),
                    px + 22 + labelColW, ry + (rowH - 8) / 2, StarfallCelesTheme.TEXT_BRIGHT, false);
        }
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
