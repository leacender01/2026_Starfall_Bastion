package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * M5 Surface 1: Quartermaster & Medbay Terminal Screen.
 */
public final class StarfallQuartermasterScreen extends Screen {
    private final BlockPos terminalPos;
    private final int outpostIdx;

    public StarfallQuartermasterScreen(BlockPos pos, int outpostIdx, String json) {
        super(Component.literal("後勤軍需與野戰醫療站"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        this.outpostIdx = outpostIdx;
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int px = (this.width - 340) / 2;
        int py = (this.height - 210) / 2;
        this.addRenderableWidget(Button.builder(Component.literal("✕"), b -> this.onClose())
                .bounds(px + 314, py + 6, 20, 18).build());

        String[] actions = {"medbay_heal", "refill_ammo_smart", "req_c4_breach", "claim_daily_ration"};
        String[] labels = {"醫療艙全員滿血／消除流血", "按槍型智能領取主副彈匣", "領取 C4 爆破包與煙霧彈", "領取每日戰備補給物資"};
        for (int i = 0; i < actions.length; i++) {
            final String act = actions[i];
            this.addRenderableWidget(Button.builder(Component.literal(labels[i]), b ->
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "quartermaster", act, terminalPos, outpostIdx, "{}"
                    ))
            ).bounds(px + 20, py + 62 + i * 32, 300, 24).build());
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
        StarfallCelesTheme.drawChassis(gfx, px, py, 340, 210, StarfallCelesTheme.RED);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, 336, 24, StarfallCelesTheme.RED, true);
        gfx.drawString(this.font, "白紅醫療艙／軍需補給站", px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);
        gfx.drawString(this.font, "公用銅幣: " + StarfallHudClient.formatCoins(StarfallHudClient.getTeamCopper())
                + " | 個人銅幣: " + StarfallHudClient.formatCoins(StarfallHudClient.getPersonalCopper()),
                px + 20, py + 38, StarfallCelesTheme.COPPER, false);
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
