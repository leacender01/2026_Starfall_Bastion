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
 * M5 Surface 1: Garage & Fleet Terminal Screen (Fleet Cap + Remote Empty-Vehicle Tow).
 */
public final class StarfallGarageScreen extends Screen {
    private final BlockPos terminalPos;
    private final int outpostIdx;
    private int fleetUsed = 0;
    private int fleetCap = 3;

    public StarfallGarageScreen(BlockPos pos, int outpostIdx, String json) {
        super(Component.literal("重裝載具機庫終端"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        this.outpostIdx = outpostIdx;
        try {
            if (json != null && !json.isEmpty()) {
                JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
                if (obj.has("fleetUsed")) fleetUsed = obj.get("fleetUsed").getAsInt();
                if (obj.has("fleetCap")) fleetCap = Math.max(1, obj.get("fleetCap").getAsInt());
            }
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int px = (this.width - 350) / 2;
        int py = (this.height - 220) / 2;
        this.addRenderableWidget(Button.builder(Component.literal("✕"), b -> this.onClose())
                .bounds(px + 324, py + 6, 20, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("部署偵察越野車 / 補給卡車"), b ->
                send("spawn_scout_jeep")
        ).bounds(px + 20, py + 68, 310, 24).build());

        this.addRenderableWidget(Button.builder(Component.literal("部署裝甲突擊戰車 (Lv2+ 解鎖)"), b ->
                send("spawn_armored_apc")
        ).bounds(px + 20, py + 98, 310, 24).build());

        this.addRenderableWidget(Button.builder(Component.literal("遠程拖吊場上無人空載具回機庫"), b ->
                send("tow_empty_vehicles")
        ).bounds(px + 20, py + 136, 310, 26).build());

        this.addRenderableWidget(Button.builder(Component.literal("啟動 B.1 7×4 機庫電動鐵捲門"), b ->
                send("toggle_hangar_door")
        ).bounds(px + 20, py + 172, 310, 24).build());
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
        int px = (this.width - 350) / 2;
        int py = (this.height - 220) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, 350, 220, StarfallCelesTheme.AMBER);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, 346, 24, StarfallCelesTheme.AMBER, true);
        gfx.drawString(this.font, "黃黑警戒機庫與載具調度終端", px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);
        gfx.drawString(this.font, "活躍載具編制上限: " + fleetUsed + " / " + fleetCap + " 台 (空車不自動爆炸，可隨時拖吊回收)",
                px + 20, py + 40, StarfallCelesTheme.TEXT, false);
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
