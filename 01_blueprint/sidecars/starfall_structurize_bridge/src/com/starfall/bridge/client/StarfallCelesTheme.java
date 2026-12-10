package com.starfall.bridge.client;

import com.mojang.blaze3d.vertex.VertexConsumer;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.world.item.ItemStack;
import org.joml.Matrix4f;

/**
 * CHIRAL-ECHO Spatial UI Palette & Primitives
 * (The Division ECHO 3-Layer Exploded Point-Cloud x Death Stranding Bridges Zero-Box Spatial Field & 3D Chiral Data Pillars).
 */
public final class StarfallCelesTheme {
    public static final int MAX_OPEN_FIELD_W = 604;
    public static final int MAX_OPEN_FIELD_H = 322;

    public static int BG_BACKDROP = 0x5203080D;
    public static int CHASSIS_OUTER = 0x00000000;
    public static int CHASSIS_BG = 0xC805101A;
    public static int SURFACE = 0xD9081622;
    public static int CARD_BG = 0x8C091926;
    public static int CARD_DIM = 0x5906111B;
    public static int CARD_HOVER = 0x590D2234;
    public static int STEEL_BORDER = 0x4767E8F9;
    public static int STEEL_BRIGHT = 0xFF38BDF8;
    public static int HUD_BOX_BG = 0xB8040C14;
    public static int CORNER_BRACKET_LEN = 12;

    public static int ACCENT = 0xFFFACC15;    // Chiral Gold
    public static int ACCENT_2 = 0xFFFB923C;  // ECHO Point-Cloud Orange
    public static int COPPER = 0xFFFACC15;
    public static int TEXT = 0xFFD6E8F5;
    public static int TEXT_BRIGHT = 0xFFF8FAFC;
    public static int GRAY = 0xFF94AEBF;
    public static int GREEN = 0xFF2DD4BF;     // Chiral Teal
    public static int RED = 0xFFFB7185;       // Tar Alert Red
    public static int AMBER = 0xFFFACC15;
    public static int CYAN_INFO = 0xFF38BDF8; // Bridges Holo Blue

    private StarfallCelesTheme() {
    }

    public static void applyFromUiContent() {
        BG_BACKDROP = StarfallUiContent.color("bg_backdrop", 0x5203080D);
        CHASSIS_OUTER = StarfallUiContent.color("chassis_outer", 0x00000000);
        CHASSIS_BG = StarfallUiContent.color("chassis_bg", 0xC805101A);
        SURFACE = StarfallUiContent.color("surface", 0xD9081622);
        CARD_BG = StarfallUiContent.color("card_bg", 0x8C091926);
        CARD_DIM = StarfallUiContent.color("card_dim", 0x5906111B);
        CARD_HOVER = StarfallUiContent.color("card_hover", 0x590D2234);
        STEEL_BORDER = StarfallUiContent.color("steel_border", 0x4767E8F9);
        STEEL_BRIGHT = StarfallUiContent.color("steel_bright", 0xFF38BDF8);
        HUD_BOX_BG = StarfallUiContent.color("hud_box_bg", 0xB8040C14);
        CORNER_BRACKET_LEN = Math.max(4, Math.min(24, StarfallUiContent.layoutInt("global.corner_bracket_len", 12)));

        ACCENT = StarfallUiContent.color("accent", 0xFFFACC15);
        ACCENT_2 = StarfallUiContent.color("accent_2", 0xFFFB923C);
        COPPER = StarfallUiContent.color("copper", 0xFFFACC15);
        TEXT = StarfallUiContent.color("text", 0xFFD6E8F5);
        TEXT_BRIGHT = StarfallUiContent.color("text_bright", 0xFFF8FAFC);
        GRAY = StarfallUiContent.color("gray", 0xFF94AEBF);
        GREEN = StarfallUiContent.color("green", 0xFF2DD4BF);
        RED = StarfallUiContent.color("red", 0xFFFB7185);
        AMBER = StarfallUiContent.color("amber", 0xFFFACC15);
        CYAN_INFO = StarfallUiContent.color("cyan_info", 0xFF38BDF8);
    }

    public static int clampOpenFieldWidth(int viewportW, int desiredW) {
        int maxAllowed = Math.min(MAX_OPEN_FIELD_W, Math.max(260, viewportW - 16));
        return Math.min(maxAllowed, Math.max(260, desiredW));
    }

    public static int clampOpenFieldHeight(int viewportH, int desiredH) {
        int maxAllowed = Math.min(MAX_OPEN_FIELD_H, Math.max(190, viewportH - 16));
        return Math.min(maxAllowed, Math.max(190, desiredH));
    }

    public static int withAlpha(int rgbOrArgb, int alpha0To255) {
        int a = Math.max(0, Math.min(255, alpha0To255));
        return (a << 24) | (rgbOrArgb & 0x00FFFFFF);
    }

    public static String trimToFit(Font font, String text, int maxW) {
        if (text == null || font == null) return "";
        if (maxW <= 8 || font.width(text) <= maxW) return text;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            if (font.width(sb.toString() + ch + "…") > maxW) break;
            sb.append(ch);
        }
        return sb.append("…").toString();
    }

    /**
     * Emits an arbitrary convex quad via RenderType.gui() with automatic screen-space front-face winding
     * (0% circles, single-pass translucent alpha).
     */
    public static void drawQuad(
            GuiGraphics gg,
            float x0, float y0,
            float x1, float y1,
            float x2, float y2,
            float x3, float y3,
            int argb
    ) {
        if (((argb >>> 24) & 0xFF) == 0) return;
        Matrix4f mat = gg.pose().last().pose();
        VertexConsumer vc = gg.bufferSource().getBuffer(RenderType.gui());
        float cross = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
        if (cross <= 0.0F) {
            vc.addVertex(mat, x0, y0, 0.0F).setColor(argb);
            vc.addVertex(mat, x1, y1, 0.0F).setColor(argb);
            vc.addVertex(mat, x2, y2, 0.0F).setColor(argb);
            vc.addVertex(mat, x3, y3, 0.0F).setColor(argb);
        } else {
            vc.addVertex(mat, x0, y0, 0.0F).setColor(argb);
            vc.addVertex(mat, x3, y3, 0.0F).setColor(argb);
            vc.addVertex(mat, x2, y2, 0.0F).setColor(argb);
            vc.addVertex(mat, x1, y1, 0.0F).setColor(argb);
        }
    }

    /** Draws an arbitrary-angle straight line segment as a crisp quad. */
    public static void drawLine(GuiGraphics gg, float x0, float y0, float x1, float y1, float thickness, int argb) {
        if (((argb >>> 24) & 0xFF) == 0) return;
        float dx = x1 - x0;
        float dy = y1 - y0;
        float len = (float) Math.hypot(dx, dy);
        if (len < 0.05F) return;
        float half = Math.max(0.45F, thickness * 0.5F);
        float nx = (-dy / len) * half;
        float ny = (dx / len) * half;
        drawQuad(
                gg,
                x0 + nx, y0 + ny,
                x0 - nx, y0 - ny,
                x1 - nx, y1 - ny,
                x1 + nx, y1 + ny,
                argb
        );
    }

    /** Draws a dashed straight line segment for ECHO exploded axes and Chiral strand connectors. */
    public static void drawDashedLine(
            GuiGraphics gg,
            float x0, float y0,
            float x1, float y1,
            float dashLen, float gapLen,
            float thickness, int argb
    ) {
        float dx = x1 - x0;
        float dy = y1 - y0;
        float total = (float) Math.hypot(dx, dy);
        if (total < 0.5F) return;
        float ux = dx / total;
        float uy = dy / total;
        float step = Math.max(2.0F, dashLen + gapLen);
        for (float d = 0.0F; d < total; d += step) {
            float e = Math.min(total, d + Math.max(1.0F, dashLen));
            drawLine(gg, x0 + ux * d, y0 + uy * d, x0 + ux * e, y0 + uy * e, thickness, argb);
        }
    }

    /** Draws a closed straight-segment polygon outline (e.g. trapezoid / isometric diamond / ECHO slab). */
    public static void drawPolyOutline(GuiGraphics gg, float[][] pts, float thickness, int argb) {
        if (pts == null || pts.length < 2) return;
        for (int i = 0; i < pts.length; i++) {
            float[] a = pts[i];
            float[] b = pts[(i + 1) % pts.length];
            drawLine(gg, a[0], a[1], b[0], b[1], thickness, argb);
        }
    }

    /** Draws a sub-pixel point-cloud square vertex dot centered at (cx, cy). */
    public static void drawVertexDot(GuiGraphics gg, float cx, float cy, float size, int argb) {
        float h = Math.max(0.8F, size * 0.5F);
        drawQuad(gg, cx - h, cy - h, cx - h, cy + h, cx + h, cy + h, cx + h, cy - h, argb);
    }

    public static void drawOutline(GuiGraphics gg, int x, int y, int w, int h, int argb) {
        if (w <= 0 || h <= 0) return;
        gg.fill(x, y, x + w, y + 1, argb);
        gg.fill(x, y + h - 1, x + w, y + h, argb);
        gg.fill(x, y, x + 1, y + h, argb);
        gg.fill(x + w - 1, y, x + w, y + h, argb);
    }

    /** Open L-shaped targeting corner brackets. */
    public static void drawCornerBrackets(GuiGraphics gg, int x, int y, int w, int h, int len, int color) {
        if (w < 6 || h < 6 || len <= 0) return;
        int lx = Math.min(len, w / 3);
        int ly = Math.min(len, h / 3);
        gg.fill(x, y, x + lx, y + 1, color);
        gg.fill(x, y, x + 1, y + ly, color);
        gg.fill(x + w - lx, y, x + w, y + 1, color);
        gg.fill(x + w - 1, y, x + w, y + ly, color);
        gg.fill(x, y + h - 1, x + lx, y + h, color);
        gg.fill(x, y + h - ly, x + 1, y + h, color);
        gg.fill(x + w - lx, y + h - 1, x + w, y + h, color);
        gg.fill(x + w - 1, y + h - ly, x + w, y + h, color);
    }

    /**
     * CHIRAL-ECHO Zero-Box Open Spatial Field:
     * When CHASSIS_OUTER alpha is 0 (#00000000), omits closed outer bezels and renders only open targeting
     * corner brackets, top/bottom Bridges hairlines, and ambient Chiral vertical filaments.
     */
    public static void drawChassis(GuiGraphics gg, int x, int y, int w, int h, int accent) {
        if (((CHASSIS_OUTER >>> 24) & 0xFF) > 0) {
            gg.fill(x - 3, y - 3, x + w + 3, y + h + 3, CHASSIS_OUTER);
            drawOutline(gg, x - 3, y - 3, w + 6, h + 6, STEEL_BRIGHT);
        }
        gg.fill(x, y, x + w, y + h, CHASSIS_BG);
        gg.fill(x, y, x + w, y + 1, withAlpha(accent, 210));
        gg.fill(x, y + h - 1, x + w, y + h, STEEL_BORDER);
        drawAmbientChiralFilaments(gg, x, y, w, h, accent, false);
        drawCornerBrackets(gg, x - 2, y - 2, w + 4, h + 4, CORNER_BRACKET_LEN, accent);
    }

    /** Full CHIRAL-ECHO open spatial field with top Bridges header hairline, code tag, title, and right telemetry badge. */
    public static void drawChiralSpatialField(
            GuiGraphics gg, Font font,
            int x, int y, int w, int h,
            String codeTag, String title, String rightTelemetry,
            int accent, boolean alertMode
    ) {
        int effAccent = alertMode ? RED : accent;
        gg.fill(x, y, x + w, y + h, alertMode ? 0xCC16070C : CHASSIS_BG);
        drawAmbientChiralFilaments(gg, x, y, w, h, effAccent, alertMode);
        drawCornerBrackets(gg, x - 2, y - 2, w + 4, h + 4, CORNER_BRACKET_LEN, effAccent);

        // Top Bridges dual-hairline header strip (zero closed box)
        int hh = 22;
        gg.fill(x, y, x + w, y + hh, alertMode ? 0x99260B12 : withAlpha(SURFACE, 180));
        gg.fill(x, y, x + w, y + 1, withAlpha(effAccent, 215));
        gg.fill(x, y + hh - 1, x + w, y + hh, withAlpha(STEEL_BRIGHT, 96));
        drawVertexDot(gg, x + 3.0F, y + 3.0F, 2.5F, effAccent);
        drawVertexDot(gg, x + w - 3.0F, y + 3.0F, 2.5F, effAccent);

        int cursorX = x + 8;
        if (codeTag != null && !codeTag.isEmpty()) {
            String tag = "[" + codeTag + "]";
            gg.drawString(font, tag, cursorX, y + 7, effAccent, false);
            cursorX += font.width(tag) + 6;
        }
        int rightW = 0;
        if (rightTelemetry != null && !rightTelemetry.isEmpty()) {
            String rt = trimToFit(font, rightTelemetry, Math.max(60, w / 2 - 24));
            rightW = font.width(rt) + 12;
            gg.drawString(font, rt, x + w - rightW - 22, y + 7, alertMode ? RED : ACCENT, false);
        }
        int availTitleW = Math.max(48, (x + w - rightW - 30) - cursorX);
        gg.drawString(font, trimToFit(font, title, availTitleW), cursorX, y + 7, TEXT_BRIGHT, false);

        // Bottom subtle grounding strand hairline
        gg.fill(x, y + h - 1, x + w, y + h, withAlpha(effAccent, 110));
    }

    /** Ambient rising Death Stranding Chiral strands (reversing to falling tar-red strands during power disaster). */
    public static void drawAmbientChiralFilaments(GuiGraphics gg, int x, int y, int w, int h, int accent, boolean alertMode) {
        long ms = System.currentTimeMillis();
        float phase = (ms % 4000L) / 4000.0F;
        int count = Math.max(4, Math.min(10, w / 64));
        int strandCol = withAlpha(alertMode ? RED : CYAN_INFO, alertMode ? 48 : 30);
        int tipCol = withAlpha(alertMode ? RED : ACCENT, alertMode ? 150 : 115);
        for (int i = 0; i < count; i++) {
            float fx = x + 18.0F + ((w - 36.0F) * (i + 0.5F)) / count;
            float local = (phase + i * 0.19F) % 1.0F;
            float fy = alertMode ? (y + 10.0F + local * (h - 24.0F)) : (y + h - 10.0F - local * (h - 24.0F));
            float tail = alertMode ? Math.max(y + 4, fy - 20.0F) : Math.min(y + h - 4, fy + 20.0F);
            drawLine(gg, fx, fy, fx, tail, 0.85F, strandCol);
            drawVertexDot(gg, fx, fy, 2.0F, tipCol);
        }
    }

    /**
     * Bridges Frameless Dual-Hairline Strand Button:
     * Top & bottom 1px strand lines with zero left/right enclosing borders (`[ ── 指令 ── ]`).
     */
    public static void drawStrandButton(
            GuiGraphics gg, Font font,
            int x, int y, int w, int h,
            String label, int accentArgb,
            boolean hovered, boolean enabled
    ) {
        int stroke = !enabled ? withAlpha(GRAY, 90) : (hovered ? ACCENT : withAlpha(accentArgb, 185));
        int fill = !enabled ? 0x33050C14 : (hovered ? 0x8810263A : 0x44071420);
        gg.fill(x, y, x + w, y + h, fill);
        gg.fill(x, y, x + w, y + 1, stroke);
        gg.fill(x, y + h - 1, x + w, y + h, stroke);
        if (hovered && enabled) {
            drawVertexDot(gg, x + 2.0F, y + 0.5F, 2.4F, TEXT_BRIGHT);
            drawVertexDot(gg, x + w - 2.0F, y + 0.5F, 2.4F, TEXT_BRIGHT);
            drawVertexDot(gg, x + 2.0F, y + h - 0.5F, 2.4F, TEXT_BRIGHT);
            drawVertexDot(gg, x + w - 2.0F, y + h - 0.5F, 2.4F, TEXT_BRIGHT);
        }
        String raw = label == null ? "" : label.trim();
        String decorated = (raw.startsWith("[") || w < 88) ? raw : ("[ ── " + raw + " ── ]");
        String fitted = trimToFit(font, decorated, w - 8);
        int textCol = !enabled ? GRAY : (hovered ? ACCENT : TEXT_BRIGHT);
        gg.drawCenteredString(font, fitted, x + w / 2, y + Math.max(2, (h - 8) / 2), textCol);
    }

    /** Frameless bottom-strand Bridges tab button. */
    public static void drawStrandTab(
            GuiGraphics gg, Font font,
            int x, int y, int w, int h,
            String label, int accentArgb,
            boolean active, boolean hovered
    ) {
        int bg = active ? 0x7A0E2438 : (hovered ? 0x4D0A1B2A : 0x22050E17);
        int line = active ? ACCENT : (hovered ? CYAN_INFO : withAlpha(accentArgb, 95));
        gg.fill(x, y, x + w, y + h, bg);
        gg.fill(x, y + h - (active ? 2 : 1), x + w, y + h, line);
        if (active) {
            drawVertexDot(gg, x + 2.0F, y + h - 1.0F, 2.4F, ACCENT);
            drawVertexDot(gg, x + w - 2.0F, y + h - 1.0F, 2.4F, ACCENT);
        }
        String fitted = trimToFit(font, label, w - 6);
        gg.drawCenteredString(font, fitted, x + w / 2, y + Math.max(2, (h - 8) / 2), active ? ACCENT : (hovered ? TEXT_BRIGHT : TEXT));
    }

    /**
     * Mandatory 34x34 Chiral Gold Floating Item Shelf (for S05 Officer Catalog, S20 Turret Weapon Mount, S21 Airdrop 4-Pick):
     * Renders a 34x34 Chiral gold micro-glow pedestal + isometric diamond base + native ItemStack & stack count.
     */
    public static void drawChiralItemShelf(
            GuiGraphics gg, Font font,
            int x, int y,
            ItemStack stack, String countOverride,
            boolean hovered, boolean selected
    ) {
        int size = 34;
        int accent = selected ? ACCENT : (hovered ? ACCENT_2 : withAlpha(ACCENT, 155));
        int bg = selected ? 0x701B2918 : (hovered ? 0x66122436 : 0x3D07131E);
        gg.fill(x, y, x + size, y + size, bg);
        gg.fill(x, y, x + size, y + 1, accent);
        gg.fill(x, y + size - 1, x + size, y + size, accent);

        // Isometric Chiral gold levitation diamond under the item icon
        float cx = x + 17.0F;
        float cy = y + 27.0F;
        drawQuad(gg, cx, cy - 4.0F, cx - 12.0F, cy, cx, cy + 4.0F, cx + 12.0F, cy, withAlpha(ACCENT, selected || hovered ? 84 : 42));
        float[][] diamond = {
                {cx, cy - 4.0F},
                {cx + 12.0F, cy},
                {cx, cy + 4.0F},
                {cx - 12.0F, cy}
        };
        drawPolyOutline(gg, diamond, 0.9F, accent);
        drawVertexDot(gg, x + 2.0F, y + 2.0F, 2.2F, selected ? TEXT_BRIGHT : ACCENT);
        drawVertexDot(gg, x + size - 2.0F, y + 2.0F, 2.2F, selected ? TEXT_BRIGHT : ACCENT);

        if (stack != null && !stack.isEmpty()) {
            int iconX = x + 9;
            int iconY = y + 6;
            gg.renderItem(stack, iconX, iconY);
            gg.renderItemDecorations(font, stack, iconX, iconY, countOverride);
        }
    }

    /** Draws chamfered header strip with crisp accent underline. */
    public static void drawHeaderBar(GuiGraphics gg, int x, int y, int w, int h, int accent, boolean alertMode) {
        gg.fill(x, y, x + w, y + h, alertMode ? 0xCC281216 : withAlpha(SURFACE, 195));
        gg.fill(x, y, x + 3, y + h, accent);
        gg.fill(x, y + h - 1, x + w, y + h, withAlpha(accent, 170));
    }

    /** Segmented tactical gauge. */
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
        gg.fill(x0, y, x0 + bw, y + 1, withAlpha(borderColor, 185));
        gg.fill(x0, y + bh - 1, x0 + bw, y + bh, withAlpha(borderColor, 185));
        gg.drawString(font, text, x0 + 4, y + 2, textColor, false);
        return bw;
    }

    /** Compact HUD box with 3px left accent strip and subtle corner ticks. */
    public static void drawHudBox(GuiGraphics gg, int x, int y, int w, int h, int accent) {
        gg.fill(x, y, x + w, y + h, HUD_BOX_BG);
        gg.fill(x, y, x + 3, y + h, accent);
        gg.fill(x, y, x + w, y + 1, STEEL_BORDER);
        gg.fill(x, y + h - 1, x + w, y + h, STEEL_BORDER);
        gg.fill(x + w - 5, y, x + w, y + 1, accent);
        gg.fill(x + w - 1, y, x + w, y + 5, accent);
        gg.fill(x + w - 5, y + h - 1, x + w, y + h, accent);
        gg.fill(x + w - 1, y + h - 5, x + w, y + h, accent);
    }
}
