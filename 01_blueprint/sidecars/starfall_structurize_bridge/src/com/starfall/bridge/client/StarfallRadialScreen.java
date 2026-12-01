package com.starfall.bridge.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import org.lwjgl.glfw.GLFW;

public final class StarfallRadialScreen extends Screen {
    public enum TriggerMode {
        HOLD_R,
        HOLD_USE
    }

    public enum SliceAction {
        COMMAND,
        OPEN_QUESTS,
        OPEN_WALL_BUILDER,
        OPEN_AIRDROP_PICKER,
        OPEN_COMMAND_MENU
    }

    private static final class Slice {
        final String title;
        final String subtitle;
        final int accentRgb;
        final String command;
        final SliceAction action;

        Slice(String title, String subtitle, int accentRgb, String command, SliceAction action) {
            this.title = title;
            this.subtitle = subtitle;
            this.accentRgb = accentRgb;
            this.command = command;
            this.action = action;
        }
    }

    private static final Slice[] SLICES = new Slice[] {
            new Slice("任務書", "開啟 FTB Quests", 0x38BDF8, "ftbquests open_book", SliceAction.OPEN_QUESTS),
            new Slice("全息建牆", "Lv1-5 準星即時鋪設", 0xF59E0B, "", SliceAction.OPEN_WALL_BUILDER),
            new Slice("精準空襲", "2 鐵幣 / 信標", 0xF87171, "bastion radial airstrike", SliceAction.COMMAND),
            new Slice("緊急空投", "挑選 4 種補給箱", 0x2DD4BF, "", SliceAction.OPEN_AIRDROP_PICKER),
            new Slice("機甲增援", "2 鐵幣 / 信標", 0xFBBF24, "bastion radial reinforce", SliceAction.COMMAND),
            new Slice("礦點挖機", "呼叫建設 / 升級", 0xFB923C, "bastion radial miner", SliceAction.COMMAND),
            new Slice("戰情指揮", "戰報・開戰・暫停", 0xA78BFA, "", SliceAction.OPEN_COMMAND_MENU),
            new Slice("搶修 / 更新", "修電廠 / 查新版", 0x4ADE80, "bastion radial ops", SliceAction.COMMAND)
    };

    private final TriggerMode mode;
    private int hoveredIndex = -1;
    private boolean executed = false;

    public StarfallRadialScreen(TriggerMode mode) {
        super(Component.literal("戰術通信輪盤"));
        this.mode = mode;
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        // Disable MC 1.21.1 menu blur shader so radial wheel cards stay crystal clear
    }

    @Override
    public void tick() {
        super.tick();
        if (executed || this.minecraft == null) return;
        long win = this.minecraft.getWindow().getWindow();
        boolean held = (mode == TriggerMode.HOLD_R)
                ? (GLFW.glfwGetKey(win, GLFW.GLFW_KEY_R) == GLFW.GLFW_PRESS)
                : (GLFW.glfwGetMouseButton(win, GLFW.GLFW_MOUSE_BUTTON_RIGHT) == GLFW.GLFW_PRESS);
        if (!held) {
            triggerAndClose();
        }
    }

    @Override
    public void render(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        int cx = this.width / 2;
        int cy = this.height / 2;
        hoveredIndex = computeHoveredSector(mouseX - cx, mouseY - cy);

        gg.fill(0, 0, this.width, this.height, 0x38040810);
        drawRingBox(gg, cx, cy, 36, 0x9938BDF8);
        drawRingBox(gg, cx, cy, 170, 0x5564748B);

        double stepRad = (Math.PI * 2.0) / SLICES.length;
        int cardHalfW = 50;
        int cardHalfH = 21;
        double orbitR = 128.0;

        for (int i = 0; i < SLICES.length; i++) {
            double ang = -Math.PI / 2.0 + i * stepRad;
            int bx = (int) Math.round(cx + Math.cos(ang) * orbitR);
            int by = (int) Math.round(cy + Math.sin(ang) * orbitR);
            Slice s = SLICES[i];
            boolean hov = (i == hoveredIndex);

            int bg = hov ? 0xFA162642 : 0xF20B1220;
            int border = (hov ? 0xFF000000 : 0xCC000000) | s.accentRgb;
            int x0 = bx - cardHalfW;
            int y0 = by - cardHalfH;
            int x1 = bx + cardHalfW;
            int y1 = by + cardHalfH;

            gg.fill(x0, y0, x1, y1, bg);
            gg.fill(x0, y0, x1, y0 + (hov ? 4 : 3), border);
            gg.fill(x0, y1 - 1, x1, y1, border);
            gg.fill(x0, y0, x0 + 1, y1, border);
            gg.fill(x1 - 1, y0, x1, y1, border);

            gg.drawCenteredString(this.font, s.title, bx, by - 11, 0xFFFFFFFF);
            gg.drawCenteredString(this.font, s.subtitle, bx, by + 3, 0xFF000000 | s.accentRgb);
        }

        int hubR = 34;
        gg.fill(cx - hubR, cy - 20, cx + hubR, cy + 20, 0xF5090D16);
        int hubAccent = (hoveredIndex >= 0) ? (0xFF000000 | SLICES[hoveredIndex].accentRgb) : 0xFF38BDF8;
        gg.fill(cx - hubR, cy - 20, cx + hubR, cy - 17, hubAccent);
        gg.fill(cx - hubR, cy + 17, cx + hubR, cy + 20, hubAccent);
        if (hoveredIndex >= 0) {
            gg.drawCenteredString(this.font, SLICES[hoveredIndex].title, cx, cy - 10, 0xFFFFFFFF);
            gg.drawCenteredString(this.font, "放開執行", cx, cy + 3, 0xFFE2E8F0);
        } else {
            gg.drawCenteredString(this.font, "戰術輪盤", cx, cy - 10, 0xFF38BDF8);
            gg.drawCenteredString(this.font, "放開取消", cx, cy + 3, 0xFFCBD5E1);
        }

        gg.drawCenteredString(this.font, "[移動準星選擇扇區・放開 R / 右鍵確認・左鍵直選]", cx, cy + 166, 0xFFE2E8F0);
    }

    private static void drawRingBox(GuiGraphics gg, int cx, int cy, int r, int argb) {
        gg.fill(cx - r, cy - r, cx + r, cy - r + 1, argb);
        gg.fill(cx - r, cy + r - 1, cx + r, cy + r, argb);
        gg.fill(cx - r, cy - r, cx - r + 1, cy + r, argb);
        gg.fill(cx + r - 1, cy - r, cx + r, cy + r, argb);
    }

    private static int computeHoveredSector(double dx, double dy) {
        double dist = Math.hypot(dx, dy);
        if (dist < 28.0) return -1;
        double deg = Math.toDegrees(Math.atan2(dx, -dy));
        if (deg < 0.0) deg += 360.0;
        double sectorSize = 360.0 / SLICES.length;
        int idx = (int) Math.floor(((deg + sectorSize * 0.5) % 360.0) / sectorSize);
        if (idx < 0 || idx >= SLICES.length) return -1;
        return idx;
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button == 0) {
            hoveredIndex = computeHoveredSector(mouseX - (this.width / 2.0), mouseY - (this.height / 2.0));
            triggerAndClose();
            return true;
        }
        if (button == 1) {
            hoveredIndex = -1;
            executed = true;
            this.onClose();
            return true;
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    private void triggerAndClose() {
        if (executed) return;
        executed = true;
        int idx = hoveredIndex;
        Minecraft mc = this.minecraft;
        this.onClose();
        if (idx < 0 || idx >= SLICES.length || mc == null || mc.player == null) return;

        Slice s = SLICES[idx];
        if (s.action == SliceAction.OPEN_QUESTS) {
            try {
                Class<?> cls = Class.forName("dev.ftb.mods.ftbquests.client.FTBQuestsClient");
                cls.getMethod("openGui").invoke(null);
                return;
            } catch (Throwable ignored) {
            }
        } else if (s.action == SliceAction.OPEN_WALL_BUILDER) {
            mc.setScreen(new StarfallWallPickerScreen());
            return;
        } else if (s.action == SliceAction.OPEN_AIRDROP_PICKER) {
            mc.setScreen(new StarfallAirdropPickerScreen());
            return;
        } else if (s.action == SliceAction.OPEN_COMMAND_MENU) {
            mc.setScreen(new StarfallBastionControlScreen());
            return;
        }
        if (mc.player.connection != null && s.command != null && !s.command.isEmpty()) {
            mc.player.connection.sendCommand(s.command);
        }
    }
}
