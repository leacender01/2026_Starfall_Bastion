package com.starfall.bridge.client;

import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;

/**
 * Shared industrial sci-fi UI palette & drawing primitives matching CelesTech OS
 * (dark gunmetal chassis #101318/#282D35, tactical amber-orange #FF9A3A, L-corner brackets & segmented gauges).
 */
public final class StarfallCelesTheme {
    public static final int BG_BACKDROP = 0x5C06080C;
    public static final int CHASSIS_OUTER = 0xFF282D35;
    public static final int CHASSIS_BG = 0xF5101318;
    public static final int SURFACE = 0xFF15181F;
    public static final int CARD_BG = 0xFF1B2028;
    public static final int CARD_DIM = 0xFF12161D;
    public static final int CARD_HOVER = 0xFF252C37;
    public static final int STEEL_BORDER = 0xFF323841;
    public static final int STEEL_BRIGHT = 0xFF5A626D;

    public static final int ACCENT = 0xFFFF9A3A;
    public static final int ACCENT_2 = 0xFFFFC24D;
    public static final int COPPER = 0xFFD08850;
    public static final int TEXT = 0xFFC8CDD3;
    public static final int TEXT_BRIGHT = 0xFFF1F5F9;
    public static final int GRAY = 0xFF8A919B;
    public static final int GREEN = 0xFF8FE3A8;
    public static final int RED = 0xFFFF6A5A;
    public static final int AMBER = 0xFFFFD27A;
    public static final int CYAN_INFO = 0xFF7DD3FC;

    private StarfallCelesTheme() {
    }

    public static void drawOutline(GuiGraphics gg, int x, int y, int w, int h, int argb) {
        if (w <= 0 || h <= 0) return;
        gg.fill(x, y, x + w, y + 1, argb);
        gg.fill(x, y + h - 1, x + w, y + h, argb);
        gg.fill(x, y, x + 1, y + h, argb);
        gg.fill(x + w - 1, y, x + w, y + h, argb);
    }

    /** CelesTech-style L-shaped targeting corner brackets (mirrors DibujoGui.esquinasCaja). */
    public static void drawCornerBrackets(GuiGraphics gg, int x, int y, int w, int h, int len, int color) {
        if (w < 6 || h < 6 || len <= 0) return;
        int lx = Math.min(len, w / 3);
        int ly = Math.min(len, h / 3);
        // Top-left
        gg.fill(x, y, x + lx, y + 1, color);
        gg.fill(x, y, x + 1, y + ly, color);
        // Top-right
        gg.fill(x + w - lx, y, x + w, y + 1, color);
        gg.fill(x + w - 1, y, x + w, y + ly, color);
        // Bottom-left
        gg.fill(x, y + h - 1, x + lx, y + h, color);
        gg.fill(x, y + h - ly, x + 1, y + h, color);
        // Bottom-right
        gg.fill(x + w - lx, y + h - 1, x + w, y + h, color);
        gg.fill(x + w - 1, y + h - ly, x + w, y + h, color);
    }

    /** Draws the full CelesTech OS gunmetal outer bezel, dark chassis fill, top accent bar & corner brackets. */
    public static void drawChassis(GuiGraphics gg, int x, int y, int w, int h, int accent) {
        gg.fill(x - 3, y - 3, x + w + 3, y + h + 3, CHASSIS_OUTER);
        drawOutline(gg, x - 3, y - 3, w + 6, h + 6, STEEL_BRIGHT);
        gg.fill(x, y, x + w, y + h, CHASSIS_BG);
        drawOutline(gg, x, y, w, h, STEEL_BORDER);
        gg.fill(x, y, x + w, y + 2, accent);
        drawCornerBrackets(gg, x - 3, y - 3, w + 6, h + 6, 12, accent);
    }

    /** Draws chamfered CelesTech header strip with crisp accent underline. */
    public static void drawHeaderBar(GuiGraphics gg, int x, int y, int w, int h, int accent, boolean alertMode) {
        gg.fill(x, y, x + w, y + h, alertMode ? 0xFF281216 : SURFACE);
        gg.fill(x, y, x + 4, y + h, accent);
        gg.fill(x, y + h - 1, x + w, y + h, (0xAA000000) | (accent & 0xFFFFFF));
    }

    /** Segmented tactical gauge mirroring DibujoGui.barraSegmentos. */
    public static void drawSegmentedBar(GuiGraphics gg, int x, int y, int w, int h, int segments, float ratio, int fillColor, int bgColor) {
        int segs = Math.max(1, Math.min(32, segments));
        float r = Math.max(0.0F, Math.min(1.0F, ratio));
        int gap = 2;
        int totalGap = gap * (segs - 1);
        int segW = Math.max(2, (w - totalGap) / segs);
        int litCount = Math.round(r * segs);
        if (r > 0.0F && litCount == 0) litCount = 1;
        for (int i = 0; i < segs; i++) {
            int sx = x + i * (segW + gap);
            int col = (i < litCount) ? fillColor : bgColor;
            gg.fill(sx, y, sx + segW, y + h, col);
        }
    }

    /** Draws a compact right-aligned pill badge and returns its pixel width. */
    public static int drawPillBadge(GuiGraphics gg, Font font, String text, int rightX, int y, int borderColor, int textColor) {
        int tw = font.width(text);
        int bw = tw + 8;
        int bh = 11;
        int x0 = rightX - bw;
        gg.fill(x0, y, x0 + bw, y + bh, SURFACE);
        drawOutline(gg, x0, y, bw, bh, (0xBB000000) | (borderColor & 0xFFFFFF));
        gg.drawString(font, text, x0 + 4, y + 2, textColor, false);
        return bw;
    }

    /** Compact CelesTech gunmetal HUD box with 3px left accent strip and subtle corner ticks. */
    public static void drawHudBox(GuiGraphics gg, int x, int y, int w, int h, int accent) {
        gg.fill(x, y, x + w, y + h, 0xCC101318);
        gg.fill(x, y, x + 3, y + h, accent);
        drawOutline(gg, x, y, w, h, STEEL_BORDER);
        gg.fill(x + w - 5, y, x + w, y + 1, accent);
        gg.fill(x + w - 1, y, x + w, y + 5, accent);
        gg.fill(x + w - 5, y + h - 1, x + w, y + h, accent);
        gg.fill(x + w - 1, y + h - 5, x + w, y + h, accent);
    }
}
