package com.starfall.bridge.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import org.lwjgl.glfw.GLFW;

public final class StarfallBastionControlScreen extends Screen {
    private static final class ControlCard {
        final String keyLabel;
        final String title;
        final String summary;
        final String extra;
        final int accentRgb;
        final String command;

        ControlCard(String keyLabel, String title, String summary, String extra, int accentRgb, String command) {
            this.keyLabel = keyLabel;
            this.title = title;
            this.summary = summary;
            this.extra = extra;
            this.accentRgb = accentRgb;
            this.command = command;
        }
    }

    private static final class DiffPill {
        final String label;
        final int accentRgb;
        final String command;

        DiffPill(String label, int accentRgb, String command) {
            this.label = label;
            this.accentRgb = accentRgb;
            this.command = command;
        }
    }

    private static final ControlCard[] CARDS = new ControlCard[] {
            new ControlCard("[1]", "基地戰報", "推送最新戰況至上方跑馬燈", "天數・核心・電網・據點", 0x38BDF8, "bastion status"),
            new ControlCard("[2]", "立即開戰 / 繼續", "解除備戰鎖・啟動晝夜屍潮", "等同 /bastion start", 0x4ADE80, "bastion start"),
            new ControlCard("[3]", "基地暫停備戰", "白天非交戰期鎖時間整備", "等同 /bastion pause", 0xFBBF24, "bastion pause"),
            new ControlCard("[4]", "個人衛隊總覽", "盾衛/連弩/弓手編制 (各上限5)", "查詢個人防裝與武器等級", 0xA78BFA, "bastion guard status"),
            new ControlCard("[5]", "挖礦機總覽", "全圖已架設挖機與獨立等級", "等同 /bastion miner list", 0xFB923C, "bastion miner list"),
            new ControlCard("[6]", "敵堡偵察座標", "同步敵方主堡 Xaero 路徑點", "護盾塔・砲塔・守軍現況", 0xF87171, "bastion citadel")
    };

    private static final DiffPill[] DIFFS = new DiffPill[] {
            new DiffPill("休閒", 0x4ADE80, "bastion diff relaxed"),
            new DiffPill("標準", 0x38BDF8, "bastion diff standard"),
            new DiffPill("噩夢", 0xF59E0B, "bastion diff nightmare"),
            new DiffPill("天啟", 0xF87171, "bastion diff apocalypse")
    };

    private int hoveredCard = -1;
    private int hoveredDiff = -1;
    private boolean hoveredClose = false;

    public StarfallBastionControlScreen() {
        super(Component.literal("戰情指揮中心"));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        // Keep backdrop sharp without blur shader
    }

    @Override
    public void render(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        int panelW = 420;
        int panelH = 248;
        int left = (this.width - panelW) / 2;
        int top = (this.height - panelH) / 2;

        gg.fill(0, 0, this.width, this.height, 0x55040810);
        gg.fill(left, top, left + panelW, top + panelH, 0xF50B1220);
        drawOutline(gg, left, top, panelW, panelH, 0xFFA78BFA);
        gg.fill(left, top, left + panelW, top + 28, 0xFF13192E);
        gg.fill(left, top + 27, left + panelW, top + 28, 0xFFA78BFA);

        gg.drawString(this.font, "§d§l[戰情指揮中心] §f戰報跑馬燈・開戰／暫停・難度・衛隊＆礦機總覽", left + 10, top + 10, 0xFFFFFFFF);

        hoveredCard = -1;
        int gapX = 8;
        int gapY = 8;
        int cardW = (panelW - 20 - gapX * 2) / 3;
        int cardH = 68;
        int startX = left + 10;
        int startY = top + 36;

        for (int i = 0; i < CARDS.length; i++) {
            int col = i % 3;
            int row = i / 3;
            int cx0 = startX + col * (cardW + gapX);
            int cy0 = startY + row * (cardH + gapY);
            boolean hov = (mouseX >= cx0 && mouseX < cx0 + cardW && mouseY >= cy0 && mouseY < cy0 + cardH);
            if (hov) hoveredCard = i;

            ControlCard c = CARDS[i];
            int accent = 0xFF000000 | c.accentRgb;
            int bg = hov ? 0xFF172642 : 0xFF0E1729;
            int brd = hov ? accent : (0x99000000 | c.accentRgb);

            gg.fill(cx0, cy0, cx0 + cardW, cy0 + cardH, bg);
            drawOutline(gg, cx0, cy0, cardW, cardH, brd);
            gg.fill(cx0, cy0, cx0 + cardW, cy0 + 3, accent);

            gg.drawString(this.font, c.keyLabel + " " + c.title, cx0 + 7, cy0 + 9, 0xFFFFFFFF);
            gg.drawString(this.font, trimToFit(c.summary, cardW - 14), cx0 + 7, cy0 + 26, accent);
            gg.drawString(this.font, trimToFit(c.extra, cardW - 14), cx0 + 7, cy0 + 40, 0xFFCBD5E1);
            gg.drawString(this.font, hov ? "▶ 點擊立即執行" : "戰術終端指令", cx0 + 7, cy0 + 54, hov ? 0xFFFEF08A : 0xFF94A3B8);
        }

        // Difficulty quick-select row
        int footDiffY = top + panelH - 54;
        gg.fill(left + 10, footDiffY - 4, left + panelW - 10, footDiffY - 3, 0x55334155);
        gg.drawString(this.font, "難度切換：", left + 12, footDiffY + 5, 0xFFE2E8F0);
        hoveredDiff = -1;
        int pillW = 62;
        int pillGap = 8;
        int pillStartX = left + 78;
        for (int di = 0; di < DIFFS.length; di++) {
            DiffPill d = DIFFS[di];
            int px0 = pillStartX + di * (pillW + pillGap);
            int py0 = footDiffY;
            boolean hovD = (mouseX >= px0 && mouseX < px0 + pillW && mouseY >= py0 && mouseY < py0 + 18);
            if (hovD) hoveredDiff = di;
            int accentD = 0xFF000000 | d.accentRgb;
            gg.fill(px0, py0, px0 + pillW, py0 + 18, hovD ? 0xFF1E293B : 0xFF111827);
            drawOutline(gg, px0, py0, pillW, 18, hovD ? accentD : (0x99000000 | d.accentRgb));
            gg.drawCenteredString(this.font, d.label, px0 + pillW / 2, py0 + 5, hovD ? 0xFFFFFFFF : accentD);
        }

        int footY = top + panelH - 28;
        int closeW = 84;
        int closeX = left + panelW - closeW - 10;
        hoveredClose = (mouseX >= closeX && mouseX < closeX + closeW && mouseY >= footY && mouseY < footY + 20);
        gg.fill(closeX, footY, closeX + closeW, footY + 20, hoveredClose ? 0xFF334155 : 0xFF1E293B);
        drawOutline(gg, closeX, footY, closeW, 20, 0xFF64748B);
        gg.drawCenteredString(this.font, "取消 / 關閉", closeX + closeW / 2, footY + 6, 0xFFFFFFFF);
        gg.drawString(this.font, "提示：按 1~6 快速執行・基地戰報改由上方血條下跑馬燈顯示", left + 10, footY + 6, 0xFF94A3B8);
    }

    private String trimToFit(String s, int maxW) {
        if (s == null) return "";
        if (this.font.width(s) <= maxW) return s;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (this.font.width(sb.toString() + ch + "…") > maxW) break;
            sb.append(ch);
        }
        return sb.append("…").toString();
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        Minecraft mc = this.minecraft;
        if (button == 1) {
            playClick(mc);
            this.onClose();
            return true;
        }
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        if (hoveredCard >= 0 && hoveredCard < CARDS.length) {
            dispatchCommand(CARDS[hoveredCard].command);
            return true;
        }
        if (hoveredDiff >= 0 && hoveredDiff < DIFFS.length) {
            dispatchCommand(DIFFS[hoveredDiff].command);
            return true;
        }
        if (hoveredClose) {
            playClick(mc);
            this.onClose();
            return true;
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode >= GLFW.GLFW_KEY_1 && keyCode <= GLFW.GLFW_KEY_6) {
            int idx = keyCode - GLFW.GLFW_KEY_1;
            if (idx >= 0 && idx < CARDS.length) {
                dispatchCommand(CARDS[idx].command);
                return true;
            }
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private void dispatchCommand(String command) {
        Minecraft mc = this.minecraft;
        playClick(mc);
        this.onClose();
        if (mc != null && mc.player != null && mc.player.connection != null && command != null && !command.isEmpty()) {
            mc.player.connection.sendCommand(command);
        }
    }

    private static void playClick(Minecraft mc) {
        if (mc != null && mc.getSoundManager() != null) {
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.0F));
        }
    }

    private static void drawOutline(GuiGraphics gg, int x, int y, int w, int h, int argb) {
        gg.fill(x, y, x + w, y + 1, argb);
        gg.fill(x, y + h - 1, x + w, y + h, argb);
        gg.fill(x, y, x + 1, y + h, argb);
        gg.fill(x + w - 1, y, x + w, y + h, argb);
    }
}
