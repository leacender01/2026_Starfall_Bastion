package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

public final class StarfallRadialScreen extends Screen {
    public enum TriggerMode {
        HOLD_R,
        HOLD_USE
    }

    public enum WheelMode {
        COMMUNICATOR,
        HAMMER
    }

    public enum SliceAction {
        COMMAND,
        OPEN_WALL_BUILDER,
        OPEN_AIRDROP_PICKER,
        OPEN_COMMAND_MENU,
        OPEN_TP_MAP,
        OPEN_TACTICAL_PHONE,
        OPEN_ESC_SETTINGS,
        TOGGLE_HOLO_SPUR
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

    private static final Slice[] COMMUNICATOR_SLICES = new Slice[] {
            new Slice("戰術手機", "雷達・6信標・3D Ping", 0x38BDF8, "", SliceAction.OPEN_TACTICAL_PHONE),
            new Slice("戰術沙盤", "戰役總覽・科技・補給", 0xF59E0B, "", SliceAction.OPEN_COMMAND_MENU),
            new Slice("緊急空投", "挑選 4 種補給箱", 0x2DD4BF, "", SliceAction.OPEN_AIRDROP_PICKER),
            new Slice("護衛集結", "切換小隊作戰指令", 0xFBBF24, "bastion guard recall", SliceAction.COMMAND),
            new Slice("據點戰報", "查看戰線與前哨佔領", 0xFB923C, "bastion outpost status", SliceAction.COMMAND),
            new Slice("基地修繕", "無人機掃描搶修", 0xA78BFA, "bastion repair all", SliceAction.COMMAND),
            new Slice("傳送樞紐", "地圖點擊傳送", 0x22D3EE, "", SliceAction.OPEN_TP_MAP),
            new Slice("星殞設定", "光影・音訊・更新投票", 0x4ADE80, "", SliceAction.OPEN_ESC_SETTINGS)
    };

    private static final Slice[] HAMMER_SLICES = new Slice[] {
            new Slice("城牆路防", "Lv1-5 與路防藍圖", 0xF59E0B, "", SliceAction.OPEN_WALL_BUILDER),
            new Slice("升級基地/哨站", "主基地或身旁前哨擴建", 0x38BDF8, "bastion upgrade", SliceAction.COMMAND),
            new Slice("據點建設", "前哨擴建 / 分支商店", 0x22D3EE, "bastion outpost shop", SliceAction.COMMAND),
            new Slice("道路拓寬", "立即拓寬最近路段 (5→7→9格)", 0x94A3B8, "bastion road widen", SliceAction.COMMAND),
            new Slice("機槍陣地", "部署 / 補給 CBC 機槍", 0x4ADE80, "bastion mg", SliceAction.COMMAND),
            new Slice("回收陣地", "安全拆除保留路面", 0xF87171, "bastion mg reclaim", SliceAction.COMMAND),
            new Slice("搶修防線", "總修復城牆機槍電網", 0xFBBF24, "bastion repair all", SliceAction.COMMAND),
            new Slice("戰術支線 (全息)", "拖曳預覽平滑支線道路", 0x22D3EE, "", SliceAction.TOGGLE_HOLO_SPUR)
    };

    private final TriggerMode mode;
    private final WheelMode wheelMode;
    private int hoveredIndex = -1;
    private boolean executed = false;

    public StarfallRadialScreen(TriggerMode mode) {
        this(mode, WheelMode.COMMUNICATOR);
    }

    public StarfallRadialScreen(TriggerMode mode, WheelMode wheelMode) {
        super(Component.literal(wheelMode == WheelMode.HAMMER ? "修復鐵槌工程輪盤" : "戰術通信輪盤"));
        this.mode = mode;
        this.wheelMode = (wheelMode != null) ? wheelMode : WheelMode.COMMUNICATOR;
    }

    private Slice[] activeSlices() {
        return (this.wheelMode == WheelMode.HAMMER) ? HAMMER_SLICES : COMMUNICATOR_SLICES;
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
        boolean compactViewport = (this.height < 300);
        int cardHalfW = compactViewport ? 40 : 48;
        int cardHalfH = compactViewport ? 14 : 18;
        double orbitRX = compactViewport
                ? Math.min(138.0, Math.max(122.0, (this.width / 2.0) - cardHalfW - 10.0))
                : Math.min(156.0, Math.max(142.0, (this.width / 2.0) - cardHalfW - 16.0));
        double orbitRY = compactViewport
                ? Math.min(82.0, Math.max(54.0, (this.height / 2.0) - cardHalfH - 22.0))
                : Math.min(116.0, Math.max(82.0, (this.height / 2.0) - cardHalfH - 30.0));

        Slice[] slices = activeSlices();
        hoveredIndex = computeHoveredSector(mouseX - cx, mouseY - cy, orbitRX, orbitRY, cardHalfW, cardHalfH, slices.length);

        int hubR = compactViewport ? 28 : 34;
        int hubH = compactViewport ? 17 : 20;

        gg.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
        drawRingRect(gg, cx, cy, hubR + 4, hubH + 4, (this.wheelMode == WheelMode.HAMMER) ? 0x9938BDF8 : 0x99FF9A3A);
        drawEllipseOutline(gg, cx, cy, orbitRX, orbitRY, 0x665A626D);

        double stepRad = (Math.PI * 2.0) / slices.length;
        boolean compactText = (cardHalfW < 48 || cardHalfH < 18);

        for (int i = 0; i < slices.length; i++) {
            double ang = -Math.PI / 2.0 + i * stepRad;
            int bx = (int) Math.round(cx + Math.cos(ang) * orbitRX);
            int by = (int) Math.round(cy + Math.sin(ang) * orbitRY);
            Slice s = slices[i];
            boolean hov = (i == hoveredIndex);

            int bg = hov ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG;
            int border = (hov ? 0xFF000000 : 0xCC000000) | s.accentRgb;
            int x0 = bx - cardHalfW;
            int y0 = by - cardHalfH;
            int x1 = bx + cardHalfW;
            int y1 = by + cardHalfH;

            gg.fill(x0, y0, x1, y1, bg);
            gg.fill(x0, y0, x1, y0 + (hov ? 3 : 2), border);
            gg.fill(x0, y1 - 1, x1, y1, StarfallCelesTheme.STEEL_BORDER);
            gg.fill(x0, y0, x0 + 1, y1, StarfallCelesTheme.STEEL_BORDER);
            gg.fill(x1 - 1, y0, x1, y1, StarfallCelesTheme.STEEL_BORDER);
            if (hov) {
                StarfallCelesTheme.drawCornerBrackets(gg, x0, y0, x1 - x0, y1 - y0, 7, border);
            }

            if (compactText) {
                gg.pose().pushPose();
                float ts = 0.80f;
                gg.pose().scale(ts, ts, 1.0f);
                gg.drawCenteredString(this.font, s.title, Math.round(bx / ts), Math.round((by - 9) / ts), StarfallCelesTheme.TEXT_BRIGHT);
                gg.drawCenteredString(this.font, s.subtitle, Math.round(bx / ts), Math.round((by + 2) / ts), 0xFF000000 | s.accentRgb);
                gg.pose().popPose();
            } else {
                gg.drawCenteredString(this.font, s.title, bx, by - 10, StarfallCelesTheme.TEXT_BRIGHT);
                gg.drawCenteredString(this.font, s.subtitle, bx, by + 3, 0xFF000000 | s.accentRgb);
            }
        }

        gg.fill(cx - hubR, cy - hubH, cx + hubR, cy + hubH, StarfallCelesTheme.CHASSIS_BG);
        StarfallCelesTheme.drawOutline(gg, cx - hubR, cy - hubH, hubR * 2, hubH * 2, StarfallCelesTheme.STEEL_BORDER);
        int hubAccent = (hoveredIndex >= 0) ? (0xFF000000 | slices[hoveredIndex].accentRgb) : StarfallCelesTheme.ACCENT;
        gg.fill(cx - hubR, cy - hubH, cx + hubR, cy - hubH + 3, hubAccent);
        gg.fill(cx - hubR, cy + hubH - 3, cx + hubR, cy + hubH, hubAccent);
        StarfallCelesTheme.drawCornerBrackets(gg, cx - hubR, cy - hubH, hubR * 2, hubH * 2, 7, hubAccent);
        if (hoveredIndex >= 0) {
            gg.drawCenteredString(this.font, slices[hoveredIndex].title, cx, cy - 10, StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawCenteredString(this.font, "放開執行", cx, cy + 3, StarfallCelesTheme.ACCENT_2);
        } else {
            gg.drawCenteredString(this.font, (this.wheelMode == WheelMode.HAMMER) ? "工程輪盤" : "戰術輪盤", cx, cy - 10, StarfallCelesTheme.ACCENT);
            gg.drawCenteredString(this.font, "放開取消", cx, cy + 3, StarfallCelesTheme.TEXT);
        }

        int hintY = Math.min(this.height - 12, cy + (int) Math.round(orbitRY) + cardHalfH + 6);
        gg.drawCenteredString(this.font, "[移動準星選擇扇區・放開 R / 右鍵確認・左鍵直選]", cx, hintY, StarfallCelesTheme.TEXT);
    }

    private static void drawRingRect(GuiGraphics gg, int cx, int cy, int rx, int ry, int argb) {
        gg.fill(cx - rx, cy - ry, cx + rx, cy - ry + 1, argb);
        gg.fill(cx - rx, cy + ry - 1, cx + rx, cy + ry, argb);
        gg.fill(cx - rx, cy - ry, cx - rx + 1, cy + ry, argb);
        gg.fill(cx + rx - 1, cy - ry, cx + rx, cy + ry, argb);
    }

    private static void drawEllipseOutline(GuiGraphics gg, int cx, int cy, double rx, double ry, int argb) {
        int steps = 96;
        for (int i = 0; i < steps; i++) {
            double a = (Math.PI * 2.0 * i) / steps;
            int px = (int) Math.round(cx + Math.cos(a) * rx);
            int py = (int) Math.round(cy + Math.sin(a) * ry);
            gg.fill(px, py, px + 1, py + 1, argb);
        }
    }

    private static int computeHoveredSector(double dx, double dy, double orbitRX, double orbitRY, int cardHalfW, int cardHalfH, int sliceCount) {
        double dist = Math.hypot(dx, dy);
        if (dist < 22.0 || sliceCount <= 0) return -1;
        double stepRad = (Math.PI * 2.0) / sliceCount;
        for (int i = 0; i < sliceCount; i++) {
            double ang = -Math.PI / 2.0 + i * stepRad;
            int bx = (int) Math.round(Math.cos(ang) * orbitRX);
            int by = (int) Math.round(Math.sin(ang) * orbitRY);
            if (Math.abs(dx - bx) <= cardHalfW && Math.abs(dy - by) <= cardHalfH) {
                return i;
            }
        }
        double deg = Math.toDegrees(Math.atan2(dx / Math.max(1.0, orbitRX), -dy / Math.max(1.0, orbitRY)));
        if (deg < 0.0) deg += 360.0;
        double sectorSize = 360.0 / sliceCount;
        int idx = (int) Math.floor(((deg + sectorSize * 0.5) % 360.0) / sectorSize);
        if (idx < 0 || idx >= sliceCount) return -1;
        return idx;
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button == 0) {
            boolean compactViewport = (this.height < 300);
            int cardHalfW = compactViewport ? 40 : 48;
            int cardHalfH = compactViewport ? 14 : 18;
            double orbitRX = compactViewport
                    ? Math.min(138.0, Math.max(122.0, (this.width / 2.0) - cardHalfW - 10.0))
                    : Math.min(156.0, Math.max(142.0, (this.width / 2.0) - cardHalfW - 16.0));
            double orbitRY = compactViewport
                    ? Math.min(82.0, Math.max(54.0, (this.height / 2.0) - cardHalfH - 22.0))
                    : Math.min(116.0, Math.max(82.0, (this.height / 2.0) - cardHalfH - 30.0));
            hoveredIndex = computeHoveredSector(mouseX - (this.width / 2.0), mouseY - (this.height / 2.0), orbitRX, orbitRY, cardHalfW, cardHalfH, activeSlices().length);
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
        Slice[] slices = activeSlices();
        if (idx < 0 || idx >= slices.length || mc == null || mc.player == null) return;

        Slice s = slices[idx];
        if (s.action == SliceAction.OPEN_WALL_BUILDER) {
            mc.setScreen(new StarfallWallPickerScreen());
            return;
        } else if (s.action == SliceAction.OPEN_AIRDROP_PICKER) {
            mc.setScreen(new StarfallAirdropPickerScreen());
            return;
        } else if (s.action == SliceAction.OPEN_COMMAND_MENU) {
            mc.setScreen(new StarfallBastionControlScreen());
            return;
        } else if (s.action == SliceAction.OPEN_TP_MAP) {
            mc.setScreen(new StarfallTpMapScreen());
            return;
        } else if (s.action == SliceAction.OPEN_TACTICAL_PHONE) {
            mc.setScreen(new StarfallTacticalPhoneScreen(mc.player.blockPosition(), "{}"));
            return;
        } else if (s.action == SliceAction.OPEN_ESC_SETTINGS) {
            mc.setScreen(new StarfallEscSettingsScreen(null, "{}"));
            return;
        } else if (s.action == SliceAction.TOGGLE_HOLO_SPUR) {
            StarfallHoloBuilderClient.toggleHoloSpurMode();
            return;
        }
        if (s.command != null && !s.command.isEmpty()) {
            String escaped = s.command.replace("\\", "\\\\").replace("\"", "\\\"");
            BlockPos p = mc.player.blockPosition();
            PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                    "radial", "execute", p, -1, "{\"command\":\"" + escaped + "\"}"
            ));
        }
    }
}
