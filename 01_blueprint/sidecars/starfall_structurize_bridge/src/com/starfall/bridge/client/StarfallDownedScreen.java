package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * M5 Surface 5A: Minimal 2-Button Downed UI ([呼叫醫護兵] / [長按放棄回前哨]).
 */
public final class StarfallDownedScreen extends Screen {
    private static final int HOLD_REQUIRED_TICKS = 30;
    private boolean holdingGiveUp = false;
    private int holdTicks = 0;
    private boolean medicCalled = false;

    public StarfallDownedScreen(String json) {
        super(Component.literal("重傷倒地 — 等待救援"));
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int px = (this.width - 280) / 2;
        int py = this.height - 110;

        this.addRenderableWidget(Button.builder(
                Component.literal(medicCalled ? "✔ 已呼叫醫護兵支援" : "✚ 呼叫醫護兵救援"),
                b -> {
                    this.medicCalled = true;
                    BlockPos p = minecraft != null && minecraft.player != null ? minecraft.player.blockPosition() : BlockPos.ZERO;
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "downed", "call_medic", p, -1, "{}"
                    ));
                    this.init();
                }
        ).bounds(px + 12, py + 42, 124, 26).build());

        this.addRenderableWidget(Button.builder(
                Component.literal("☠ 長按放棄回前哨"),
                b -> {
                    // Handled via mouseReleased/tick hold for safety, plus instant confirm if held
                }
        ).bounds(px + 144, py + 42, 124, 26).build());
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        int px = (this.width - 280) / 2;
        int py = this.height - 110;
        if (button == 0 && mouseX >= px + 144 && mouseX <= px + 268 && mouseY >= py + 42 && mouseY <= py + 68) {
            this.holdingGiveUp = true;
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean mouseReleased(double mouseX, double mouseY, int button) {
        this.holdingGiveUp = false;
        this.holdTicks = 0;
        return super.mouseReleased(mouseX, mouseY, button);
    }

    @Override
    public void tick() {
        super.tick();
        if (holdingGiveUp) {
            holdTicks++;
            if (holdTicks >= HOLD_REQUIRED_TICKS) {
                holdingGiveUp = false;
                holdTicks = 0;
                BlockPos p = minecraft != null && minecraft.player != null ? minecraft.player.blockPosition() : BlockPos.ZERO;
                PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                        "downed", "give_up", p, -1, "{}"
                ));
                this.onClose();
            }
        }
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        gfx.fill(0, 0, this.width, this.height, 0x661C0608);
    }

    @Override
    public void render(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        renderBackground(gfx, mouseX, mouseY, partialTick);
        int px = (this.width - 280) / 2;
        int py = this.height - 110;
        StarfallCelesTheme.drawChassis(gfx, px, py, 280, 86, StarfallCelesTheme.RED);
        gfx.drawCenteredString(this.font, "重傷倒地 — 等待隊友或醫護兵救援", this.width / 2, py + 12, StarfallCelesTheme.RED);
        if (holdingGiveUp) {
            float prog = Math.min(1.0F, (float) holdTicks / HOLD_REQUIRED_TICKS);
            StarfallCelesTheme.drawSegmentedBar(gfx, px + 16, py + 28, 248, 6, 12, prog, StarfallCelesTheme.AMBER, 0xFF281216);
        } else {
            gfx.drawCenteredString(this.font, "按住「長按放棄回前哨」1.5 秒即可重新部署", this.width / 2, py + 26, StarfallCelesTheme.GRAY);
        }
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
