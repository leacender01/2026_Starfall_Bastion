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

    private static final class Slice {
        final String title;
        final String subtitle;
        final int accentRgb;
        final String command;
        final boolean opensQuests;

        Slice(String title, String subtitle, int accentRgb, String command, boolean opensQuests) {
            this.title = title;
            this.subtitle = subtitle;
            this.accentRgb = accentRgb;
            this.command = command;
            this.opensQuests = opensQuests;
        }
    }

    private static final Slice[] SLICES = new Slice[] {
            new Slice("任務書", "開啟 FTB Quests", 0x38BDF8, "ftbquests open_book", true),
            new Slice("精準空襲", "2 鐵幣 / 信標", 0xF87171, "bastion radial airstrike", false),
            new Slice("緊急空投", "1 鐵幣 / 信標", 0x2DD4BF, "bastion radial supply", false),
            new Slice("機甲增援", "2 鐵幣 / 信標", 0xFBBF24, "bastion radial reinforce", false),
            new Slice("基地戰報", "電網・方位・核心", 0xA78BFA, "bastion status", false),
            new Slice("搶修 / 更新", "修電廠 / 查新版", 0x4ADE80, "bastion radial ops", false)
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

        // Soft backdrop scrim & concentric HUD ring guides
        gg.fill(0, 0, this.width, this.height, 0x48050A14);
        drawRingBox(gg, cx, cy, 30, 0x8038BDF8);
        drawRingBox(gg, cx, cy, 134, 0x4064748B);

        // Render 6 radial wedge cards clockwise from top
        double stepRad = (Math.PI * 2.0) / SLICES.length;
        int cardHalfW = 46;
        int cardHalfH = 20;
        double orbitR = 92.0;

        for (int i = 0; i < SLICES.length; i++) {
            double ang = -Math.PI / 2.0 + i * stepRad;
            int bx = (int) Math.round(cx + Math.cos(ang) * orbitR);
            int by = (int) Math.round(cy + Math.sin(ang) * orbitR);
            Slice s = SLICES[i];
            boolean hov = (i == hoveredIndex);

            int bg = hov ? 0xE6142038 : 0xCC0B1220;
            int border = (hov ? 0xFF000000 : 0xAA000000) | s.accentRgb;
            int x0 = bx - cardHalfW;
            int y0 = by - cardHalfH;
            int x1 = bx + cardHalfW;
            int y1 = by + cardHalfH;

            gg.fill(x0, y0, x1, y1, bg);
            // Crisp 1px/2px border + top accent strip
            gg.fill(x0, y0, x1, y0 + (hov ? 3 : 2), border);
            gg.fill(x0, y1 - 1, x1, y1, border);
            gg.fill(x0, y0, x0 + 1, y1, border);
            gg.fill(x1 - 1, y0, x1, y1, border);

            int titleColor = hov ? 0xFFFFFF : 0xE2E8F0;
            int subColor = 0xFF000000 | s.accentRgb;
            gg.drawCenteredString(this.font, s.title, bx, by - 11, titleColor);
            gg.drawCenteredString(this.font, s.subtitle, bx, by + 2, subColor);
        }

        // Center deadzone hub badge
        int hubR = 27;
        gg.fill(cx - hubR, cy - 18, cx + hubR, cy + 18, 0xDF090D16);
        int hubAccent = (hoveredIndex >= 0) ? (0xFF000000 | SLICES[hoveredIndex].accentRgb) : 0xFF64748B;
        gg.fill(cx - hubR, cy - 18, cx + hubR, cy - 16, hubAccent);
        gg.fill(cx - hubR, cy + 16, cx + hubR, cy + 18, hubAccent);
        if (hoveredIndex >= 0) {
            gg.drawCenteredString(this.font, SLICES[hoveredIndex].title, cx, cy - 9, 0xFFFFFF);
            gg.drawCenteredString(this.font, "放開執行", cx, cy + 2, 0x94A3B8);
        } else {
            gg.drawCenteredString(this.font, "戰術輪盤", cx, cy - 9, 0x38BDF8);
            gg.drawCenteredString(this.font, "放開取消", cx, cy + 2, 0x94A3B8);
        }

        gg.drawCenteredString(this.font, "§7[移動準星選擇扇區・放開 R / 右鍵確認・左鍵直選]", cx, cy + 144, 0xCBD5E1);
        super.render(gg, mouseX, mouseY, partialTick);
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
        // Shift so 0 deg points straight up (-Y), increasing clockwise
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
        if (s.opensQuests) {
            try {
                Class<?> cls = Class.forName("dev.ftb.mods.ftbquests.client.FTBQuestsClient");
                cls.getMethod("openGui").invoke(null);
                return;
            } catch (Throwable ignored) {
            }
        }
        if (mc.player.connection != null) {
            mc.player.connection.sendCommand(s.command);
        }
    }
}
