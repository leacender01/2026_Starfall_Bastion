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

    @Override
    protected void init() {
        this.clearWidgets();
        int px = (this.width - 420) / 2;
        int py = (this.height - 250) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("Lv5 終局極限防衛"), b -> {
            sendSandTable("lv5_endgame");
            this.onClose();
        }).bounds(px + 20, py + 208, 124, 26).build());

        this.addRenderableWidget(Button.builder(Component.literal("遠征下一戰區 +3600m"), b -> {
            sendSandTable("next_zone_3600");
            this.onClose();
        }).bounds(px + 152, py + 208, 140, 26).build());

        this.addRenderableWidget(Button.builder(Component.literal("關閉結算"), b -> this.onClose())
                .bounds(px + 300, py + 208, 100, 26).build());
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
        int px = (this.width - 420) / 2;
        int py = (this.height - 250) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, 420, 250, StarfallCelesTheme.AMBER);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, 416, 28, StarfallCelesTheme.AMBER, true);
        gfx.drawCenteredString(this.font, "★ 星殞戰役勝利 — 終極要塞已摧毀 ★", this.width / 2, py + 11, StarfallCelesTheme.TEXT_BRIGHT);
        gfx.drawCenteredString(this.font, "勝利途徑: " + victoryPath, this.width / 2, py + 40, StarfallCelesTheme.ACCENT);

        String[] titles = {"殲敵戰神", "後勤運箱車神", "首席修路工兵", "據點征服者", "戰地醫神"};
        String[] winners = {titleKiller, titleLogistics, titleEngineer, titleConqueror, titleMedic};
        int[] cols = {StarfallCelesTheme.RED, StarfallCelesTheme.AMBER, StarfallCelesTheme.CYAN_INFO, StarfallCelesTheme.ACCENT, StarfallCelesTheme.GREEN};
        for (int i = 0; i < 5; i++) {
            int ry = py + 62 + i * 27;
            gfx.fill(px + 20, ry, px + 400, ry + 22, StarfallCelesTheme.CARD_BG);
            StarfallCelesTheme.drawOutline(gfx, px + 20, ry, 380, 22, cols[i]);
            gfx.drawString(this.font, "【" + titles[i] + "】", px + 28, ry + 7, cols[i], false);
            gfx.drawString(this.font, winners[i], px + 148, ry + 7, StarfallCelesTheme.TEXT_BRIGHT, false);
        }
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
