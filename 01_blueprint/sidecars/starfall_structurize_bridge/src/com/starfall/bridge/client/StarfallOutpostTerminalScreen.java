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
 * M5 Surface 1: Outpost Terminal Screen.
 */
public final class StarfallOutpostTerminalScreen extends Screen {
    private final BlockPos terminalPos;
    private final int outpostIdx;
    private int outpostLv = 1;
    private String stateLabel = "已佔領";

    public StarfallOutpostTerminalScreen(BlockPos pos, int outpostIdx, String json) {
        super(Component.literal("前哨戰術終端"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        this.outpostIdx = outpostIdx;
        try {
            if (json != null && !json.isEmpty()) {
                JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
                if (obj.has("hqLevel")) outpostLv = Math.max(1, obj.get("hqLevel").getAsInt());
                if (obj.has("stateLabel")) stateLabel = obj.get("stateLabel").getAsString();
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int px = (this.width - 340) / 2;
        int py = (this.height - 210) / 2;
        this.addRenderableWidget(Button.builder(Component.literal("✕"), b -> this.onClose())
                .bounds(px + 314, py + 6, 20, 18).build());

        String[] actions = {"upgrade_outpost", "repair_garrison", "dispatch_convoy", "open_tp_hub"};
        String[] labels = {"升級前哨防線與營房", "一鍵修復前哨受損設施", "發起前哨補給車隊", "開啟戰術傳送樞紐地圖"};
        for (int i = 0; i < actions.length; i++) {
            final String act = actions[i];
            this.addRenderableWidget(Button.builder(Component.literal(labels[i]), b -> {
                if ("open_tp_hub".equals(act)) {
                    this.minecraft.setScreen(new StarfallTpMapScreen());
                } else {
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "outpost", act, terminalPos, outpostIdx, "{}"
                    ));
                }
            }).bounds(px + 20, py + 64 + i * 32, 300, 24).build());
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
        int px = (this.width - 340) / 2;
        int py = (this.height - 210) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, 340, 210, StarfallCelesTheme.ACCENT);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, 336, 24, StarfallCelesTheme.ACCENT, true);
        gfx.drawString(this.font, "前哨戰術終端 #" + Math.max(0, outpostIdx), px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);
        gfx.drawString(this.font, "座標: " + terminalPos.toShortString() + " | 狀態: " + stateLabel + " | 階層 Lv" + outpostLv,
                px + 20, py + 38, StarfallCelesTheme.TEXT, false);
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
