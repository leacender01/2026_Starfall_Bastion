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
            "Lv5 星核堡",
            "路防藍圖"
    };

    private static final int[] TIER_COLORS = {
            0x94A3B8,
            0x38BDF8,
            0xA78BFA,
            0xF59E0B,
            0xF43F5E,
            0x22D3EE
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
        int panelW = Math.min(368, this.width - 16);
        int panelH = Math.min(266, this.height - 16);
        int left = (this.width - panelW) / 2;
        int top = (this.height - panelH) / 2;

        int accent = 0xFF000000 | TIER_COLORS[selectedTier - 1];
        gg.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);

        // CelesTech OS Industrial Gunmetal Chassis + Tier Segmented Gauge
        StarfallCelesTheme.drawChassis(gg, left, top, panelW, panelH, accent);
        StarfallCelesTheme.drawHeaderBar(gg, left, top, panelW, 26, accent, false);

        int segW = 48;
        int segX = left + panelW - segW - 10;
        StarfallCelesTheme.drawSegmentedBar(gg, segX, top + 9, segW, 7, 6, selectedTier / 6.0F, accent, StarfallCelesTheme.CARD_DIM);
        gg.drawString(this.font, trimToFit("§6§l[CelesTech 戰術工程] §f防線藍圖（準星即時鋪設）", Math.max(80, segX - left - 18)), left + 10, top + 9, StarfallCelesTheme.TEXT_BRIGHT);

        // 6 Tier Tabs
        hoveredTab = -1;
        int tabGap = 5;
        int tabW = (panelW - 20 - tabGap * 5) / 6;
        int tabY = top + 32;
        int tabH = 20;
        for (int t = 1; t <= 6; t++) {
            int tx = left + 10 + (t - 1) * (tabW + tabGap);
            boolean active = (t == selectedTier);
            boolean hov = (mouseX >= tx && mouseX < tx + tabW && mouseY >= tabY && mouseY < tabY + tabH);
            if (hov) hoveredTab = t;
            int col = TIER_COLORS[t - 1];
            int bg = active ? StarfallCelesTheme.CARD_HOVER : (hov ? StarfallCelesTheme.CARD_BG : StarfallCelesTheme.SURFACE);
            int brd = active ? (0xFF000000 | col) : (hov ? StarfallCelesTheme.STEEL_BRIGHT : StarfallCelesTheme.STEEL_BORDER);
            gg.fill(tx, tabY, tx + tabW, tabY + tabH, bg);
            StarfallCelesTheme.drawOutline(gg, tx, tabY, tabW, tabH, brd);
            if (active) gg.fill(tx, tabY, tx + tabW, tabY + 2, brd);
            gg.drawCenteredString(this.font, trimToFit(TIER_NAMES[t - 1], tabW - 4), tx + tabW / 2, tabY + 6, active ? StarfallCelesTheme.TEXT_BRIGHT : StarfallCelesTheme.TEXT);
        }

        // 5 Preset Cards for active tier
        List<WallPreset> presets = StarfallWallPresets.getByTier(selectedTier);
        hoveredCard = -1;
        int cardX = left + 10;
        int cardW = panelW - 20;
        int listStartY = tabY + tabH + 6;
        int footY = top + panelH - 26;
        int availCardsH = Math.max(100, footY - 6 - listStartY);
        int cardGap = (availCardsH < 150) ? 3 : 5;
        int cardH = Math.max(22, Math.min(31, (availCardsH - cardGap * 4) / 5));
        int tierRgb = TIER_COLORS[selectedTier - 1];

        for (int i = 0; i < presets.size(); i++) {
            WallPreset p = presets.get(i);
            int cy = listStartY + i * (cardH + cardGap);
            boolean hov = (mouseX >= cardX && mouseX < cardX + cardW && mouseY >= cy && mouseY < cy + cardH);
            if (hov) hoveredCard = i;

            int cardAccent = 0xFF000000 | tierRgb;
            int bg = hov ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG;
            int brd = hov ? cardAccent : StarfallCelesTheme.STEEL_BORDER;
            gg.fill(cardX, cy, cardX + cardW, cy + cardH, bg);
            StarfallCelesTheme.drawOutline(gg, cardX, cy, cardW, cardH, brd);
            gg.fill(cardX, cy, cardX + 3, cy + cardH, cardAccent);
            if (hov) {
                StarfallCelesTheme.drawCornerBrackets(gg, cardX, cy, cardW, cardH, 6, cardAccent);
            }

            String costTxt = "造價 " + StarfallWallPresets.formatCoins(p.copperCost);
            int cw = this.font.width(costTxt);
            String clickHint = hov ? "§a▶ 點擊進入預覽" : "§7點擊挑選";
            int hw = this.font.width(clickHint);
            int rightColW = Math.max(cw, hw) + 16;

            int row1Y = (cardH < 26) ? (cy + 3) : (cy + 5);
            int row2Y = (cardH < 26) ? (cy + 13) : (cy + 18);
            gg.drawString(this.font, trimToFit(p.title, cardW - rightColW - 14), cardX + 10, row1Y, StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawString(this.font, trimToFit(p.subtitle + " | 尺寸 " + p.dimsLabel + " (" + p.blocks.size() + "格)", cardW - rightColW - 14), cardX + 10, row2Y, StarfallCelesTheme.GRAY);

            gg.drawString(this.font, costTxt, cardX + cardW - cw - 10, row1Y, StarfallCelesTheme.ACCENT_2);
            gg.drawString(this.font, clickHint, cardX + cardW - hw - 10, row2Y, StarfallCelesTheme.TEXT_BRIGHT);
        }

        // Footer buttons + hint (strictly clamped to left of buttons)
        int closeW = 48;
        int closeX = left + panelW - closeW - 10;
        hoveredClose = (mouseX >= closeX && mouseX < closeX + closeW && mouseY >= footY && mouseY < footY + 20);
        gg.fill(closeX, footY, closeX + closeW, footY + 20, hoveredClose ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
        StarfallCelesTheme.drawOutline(gg, closeX, footY, closeW, 20, StarfallCelesTheme.STEEL_BRIGHT);
        gg.drawCenteredString(this.font, "關閉", closeX + closeW / 2, footY + 6, StarfallCelesTheme.TEXT_BRIGHT);

        int hintMaxX = closeX - 8;
        hoveredExitHolo = false;
        if (StarfallHoloBuilderClient.isActive()) {
            int exitW = 72;
            int exitX = closeX - exitW - 6;
            hoveredExitHolo = (mouseX >= exitX && mouseX < exitX + exitW && mouseY >= footY && mouseY < footY + 20);
            gg.fill(exitX, footY, exitX + exitW, footY + 20, hoveredExitHolo ? 0xFF3B1519 : StarfallCelesTheme.CARD_DIM);
            StarfallCelesTheme.drawOutline(gg, exitX, footY, exitW, 20, StarfallCelesTheme.RED);
            gg.drawCenteredString(this.font, "退出建牆", exitX + exitW / 2, footY + 6, StarfallCelesTheme.RED);
            hintMaxX = exitX - 8;
        }
        String hintTxt = trimToFit("§7操作：§f準星水平定位・右鍵建造・R旋轉・Shift+滾輪高低・Ctrl+滾輪遠近・Tab換牆", Math.max(40, hintMaxX - (left + 10)));
        gg.drawString(this.font, hintTxt, left + 10, footY + 6, StarfallCelesTheme.TEXT);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        Minecraft mc = this.minecraft;
        if (hoveredTab >= 1 && hoveredTab <= 6) {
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
        if (keyCode >= GLFW.GLFW_KEY_1 && keyCode <= GLFW.GLFW_KEY_6) {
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
}
