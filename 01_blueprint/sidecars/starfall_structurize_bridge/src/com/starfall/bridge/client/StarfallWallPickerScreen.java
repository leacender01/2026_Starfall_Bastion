package com.starfall.bridge.client;

import com.starfall.bridge.StarfallWallPresets;
import com.starfall.bridge.StarfallWallPresets.WallPreset;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import org.lwjgl.glfw.GLFW;

import java.util.List;

public final class StarfallWallPickerScreen extends Screen {
    private static final String[] TIER_NAMES = {
            "Lv1 沙包",
            "Lv2 Hesco",
            "Lv3 深板岩",
            "Lv4 裝甲牆",
            "Lv5 星核堡"
    };

    private static final int[] TIER_COLORS = {
            0x94A3B8,
            0x38BDF8,
            0xA78BFA,
            0xF59E0B,
            0xF43F5E
    };

    private static int selectedTier = 1;

    private int hoveredTab = -1;
    private int hoveredCard = -1;
    private boolean hoveredClose = false;
    private boolean hoveredExitHolo = false;

    public StarfallWallPickerScreen() {
        super(Component.literal("全息戰術防線藍圖庫"));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        // Zero blur shader overlay so battlefield stays sharp behind panel
    }

    @Override
    public void render(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        int panelW = 368;
        int panelH = 266;
        int left = (this.width - panelW) / 2;
        int top = (this.height - panelH) / 2;

        gg.fill(0, 0, this.width, this.height, 0x55040810);

        // Panel body & crisp border
        gg.fill(left, top, left + panelW, top + panelH, 0xF50B1220);
        int accent = 0xFF000000 | TIER_COLORS[selectedTier - 1];
        drawOutline(gg, left, top, panelW, panelH, accent);
        gg.fill(left, top, left + panelW, top + 28, 0xFF111C30);
        gg.fill(left, top + 27, left + panelW, top + 28, accent);

        gg.drawString(this.font, "§b§l[星殞戰術工程] §f選擇防線等級與預設結構（免備料・準星即時鋪設）", left + 10, top + 10, 0xFFFFFFFF);

        // 5 Tier Tabs
        hoveredTab = -1;
        int tabGap = 6;
        int tabW = (panelW - 20 - tabGap * 4) / 5;
        int tabY = top + 36;
        int tabH = 22;
        for (int t = 1; t <= 5; t++) {
            int tx = left + 10 + (t - 1) * (tabW + tabGap);
            boolean active = (t == selectedTier);
            boolean hov = (mouseX >= tx && mouseX < tx + tabW && mouseY >= tabY && mouseY < tabY + tabH);
            if (hov) hoveredTab = t;
            int col = TIER_COLORS[t - 1];
            int bg = active ? (0xFF1A2B48) : (hov ? 0xFF152036 : 0xFF0E1626);
            int brd = active ? (0xFF000000 | col) : (hov ? (0xCC000000 | col) : 0xFF334155);
            gg.fill(tx, tabY, tx + tabW, tabY + tabH, bg);
            drawOutline(gg, tx, tabY, tabW, tabH, brd);
            if (active) gg.fill(tx, tabY, tx + tabW, tabY + 2, brd);
            gg.drawCenteredString(this.font, TIER_NAMES[t - 1], tx + tabW / 2, tabY + 7, active ? 0xFFFFFFFF : 0xFFCBD5E1);
        }

        // 5 Preset Cards for active tier
        List<WallPreset> presets = StarfallWallPresets.getByTier(selectedTier);
        hoveredCard = -1;
        int cardX = left + 10;
        int cardW = panelW - 20;
        int cardH = 31;
        int listStartY = tabY + tabH + 8;
        int tierRgb = TIER_COLORS[selectedTier - 1];

        for (int i = 0; i < presets.size(); i++) {
            WallPreset p = presets.get(i);
            int cy = listStartY + i * (cardH + 5);
            boolean hov = (mouseX >= cardX && mouseX < cardX + cardW && mouseY >= cy && mouseY < cy + cardH);
            if (hov) hoveredCard = i;

            int bg = hov ? 0xFF172844 : 0xFF0F1829;
            int brd = hov ? (0xFF000000 | tierRgb) : 0xFF283548;
            gg.fill(cardX, cy, cardX + cardW, cy + cardH, bg);
            drawOutline(gg, cardX, cy, cardW, cardH, brd);
            gg.fill(cardX, cy, cardX + 3, cy + cardH, 0xFF000000 | tierRgb);

            gg.drawString(this.font, p.title, cardX + 10, cy + 5, 0xFFFFFFFF);
            gg.drawString(this.font, p.subtitle + " | 尺寸 " + p.dimsLabel + " (" + p.blocks.size() + "格)", cardX + 10, cy + 18, 0xFF94A3B8);

            String costTxt = "造價 " + StarfallWallPresets.formatCoins(p.copperCost);
            int cw = this.font.width(costTxt);
            gg.drawString(this.font, costTxt, cardX + cardW - cw - 10, cy + 6, 0xFFFBBF24);
            String clickHint = hov ? "§a▶ 點擊進入預覽" : "§7點擊挑選";
            int hw = this.font.width(clickHint);
            gg.drawString(this.font, clickHint, cardX + cardW - hw - 10, cy + 18, 0xFFFFFFFF);
        }

        // Footer buttons + hint
        int footY = top + panelH - 28;
        gg.drawString(this.font, "§7預覽操作：§f右鍵建造・R旋轉・Shift+滾輪高低・Tab換牆", left + 10, footY + 6, 0xFFCBD5E1);

        int closeW = 48;
        int closeX = left + panelW - closeW - 10;
        hoveredClose = (mouseX >= closeX && mouseX < closeX + closeW && mouseY >= footY && mouseY < footY + 20);
        gg.fill(closeX, footY, closeX + closeW, footY + 20, hoveredClose ? 0xFF334155 : 0xFF1E293B);
        drawOutline(gg, closeX, footY, closeW, 20, 0xFF64748B);
        gg.drawCenteredString(this.font, "關閉", closeX + closeW / 2, footY + 6, 0xFFFFFFFF);

        hoveredExitHolo = false;
        if (StarfallHoloBuilderClient.isActive()) {
            int exitW = 72;
            int exitX = closeX - exitW - 6;
            hoveredExitHolo = (mouseX >= exitX && mouseX < exitX + exitW && mouseY >= footY && mouseY < footY + 20);
            gg.fill(exitX, footY, exitX + exitW, footY + 20, hoveredExitHolo ? 0xFF7F1D1D : 0xFF450A0A);
            drawOutline(gg, exitX, footY, exitW, 20, 0xFFF87171);
            gg.drawCenteredString(this.font, "退出建牆", exitX + exitW / 2, footY + 6, 0xFFFCA5A5);
        }
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        Minecraft mc = this.minecraft;
        if (hoveredTab >= 1 && hoveredTab <= 5) {
            selectedTier = hoveredTab;
            playClick(mc);
            return true;
        }
        if (hoveredCard >= 0) {
            List<WallPreset> presets = StarfallWallPresets.getByTier(selectedTier);
            if (hoveredCard < presets.size()) {
                WallPreset chosen = presets.get(hoveredCard);
                playClick(mc);
                this.onClose();
                StarfallHoloBuilderClient.activate(chosen);
                return true;
            }
        }
        if (hoveredExitHolo) {
            StarfallHoloBuilderClient.deactivate();
            playClick(mc);
            this.onClose();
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
        if (keyCode >= GLFW.GLFW_KEY_1 && keyCode <= GLFW.GLFW_KEY_5) {
            selectedTier = (keyCode - GLFW.GLFW_KEY_1) + 1;
            playClick(this.minecraft);
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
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
