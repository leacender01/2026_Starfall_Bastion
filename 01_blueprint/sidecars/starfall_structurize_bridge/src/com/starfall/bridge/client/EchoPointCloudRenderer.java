package com.starfall.bridge.client;

import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;

/**
 * The Division ECHO 3-Layer Y-Axis Exploded Wireframe + Orange/Gold Point-Cloud Renderer.
 * Entire 3D stage possesses a direct-click collision hitbox & hover highlight to dispatch
 * the building/facility's primary upgrade or primary action packet.
 */
public final class EchoPointCloudRenderer {
    public enum ModelKind {
        FORTRESS,
        GATE,
        CYBER,
        TURRET,
        REACTOR,
        SHIELD,
        SILO,
        ROCKET,
        OUTPOST,
        DRONE
    }

    private EchoPointCloudRenderer() {
    }

    public static boolean isHovered(int stageX, int stageY, int stageW, int stageH, double mouseX, double mouseY) {
        return mouseX >= stageX && mouseX <= (stageX + stageW)
                && mouseY >= stageY && mouseY <= (stageY + stageH);
    }

    public static void render(
            GuiGraphics gg, Font font,
            int x, int y, int w, int h,
            ModelKind kind, int tier,
            boolean alertMode, boolean hovered, boolean clickable,
            String topCaption, String hoverActionHint
    ) {
        ModelKind effKind = kind == null ? ModelKind.FORTRESS : kind;
        int effTier = Math.max(0, Math.min(5, tier));
        boolean hi = hovered && clickable;

        if (hi) {
            gg.fill(x, y, x + w, y + h, 0x301B2A1A);
            StarfallCelesTheme.drawCornerBrackets(gg, x, y, w, h, 8, StarfallCelesTheme.ACCENT);
        } else {
            StarfallCelesTheme.drawCornerBrackets(gg, x, y, w, h, 6, StarfallCelesTheme.withAlpha(StarfallCelesTheme.CYAN_INFO, 105));
        }

        // Header micro-hint above 3D exploded volume
        if (topCaption != null && !topCaption.isEmpty()) {
            gg.pose().pushPose();
            float ts = 0.78F;
            gg.pose().scale(ts, ts, 1.0F);
            String cap = StarfallCelesTheme.trimToFit(font, topCaption, Math.round((w - 8) / ts));
            gg.drawString(font, cap, Math.round((x + 4) / ts), Math.round((y + 3) / ts),
                    hi ? StarfallCelesTheme.ACCENT : StarfallCelesTheme.GRAY, false);
            gg.pose().popPose();
        }

        float phase = (System.currentTimeMillis() % 12000L) / 1000.0F;
        float ca = (float) Math.cos(phase * 0.65F);
        float sa = (float) Math.sin(phase * 0.65F);
        float cx = x + w * 0.5F;
        float cy = y + h * 0.79F;
        float scale = Math.min(w / 220.0F, h / 126.0F);

        // Central vertical dashed explosion axis
        int axisCol = alertMode
                ? StarfallCelesTheme.withAlpha(StarfallCelesTheme.RED, 145)
                : StarfallCelesTheme.withAlpha(hi ? StarfallCelesTheme.ACCENT : StarfallCelesTheme.CYAN_INFO, 130);
        StarfallCelesTheme.drawDashedLine(gg, cx, y + 13.0F, cx, y + h - 6.0F, 3.0F, 3.0F, 1.0F, axisCol);

        float gap = (15.5F + (float) Math.sin(phase * 1.6F) * 2.2F + (hi ? 3.2F : 0.0F)) * scale;

        int cBase = hi ? StarfallCelesTheme.ACCENT : StarfallCelesTheme.CYAN_INFO;
        int cMid = hi ? StarfallCelesTheme.ACCENT : StarfallCelesTheme.ACCENT_2;
        int cMidTeal = hi ? StarfallCelesTheme.ACCENT : StarfallCelesTheme.GREEN;
        int cTop = StarfallCelesTheme.ACCENT;
        int dBase = hi ? 0xFFFFFFFF : 0xFF7DD3FC;
        int dMid = hi ? 0xFFFFFFFF : StarfallCelesTheme.ACCENT;
        int dTop = 0xFFFFFFFF;

        switch (effKind) {
            case GATE -> {
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, 0, 0, 38, 6, 18, cBase, dBase, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, gap / scale, 0, 22, 15 + effTier * 1.5F, 7, cMidTeal, dMid, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, -24, (gap * 2) / scale + 11, 0, 10, 9 + effTier * 1.8F, 10, cMid, dTop, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 24, (gap * 2) / scale + 11, 0, 10, 9 + effTier * 1.8F, 10, cMid, dTop, alertMode, hi);
            }
            case CYBER -> {
                drawEchoSlab(gg, cx, cy, ca, sa, scale, -8, 0, 0, 5, 15, 5, cBase, dBase, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 8, 0, 0, 5, 15, 5, cBase, dBase, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, 23, 0, 14, 19, 8, cMid, dMid, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, 50, 0, 8, 11, 8, cTop, dTop, alertMode, hi);
            }
            case TURRET -> {
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, 0, 0, 24, 5, 24, cBase, dBase, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, gap / scale, 0, 14, 12, 14, cMid, dMid, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 10, (gap * 2) / scale + 6, 0, 24, 5, 5, cTop, dTop, alertMode, hi);
            }
            case REACTOR, SHIELD -> {
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, 0, 0, 32, 7, 26, cBase, dBase, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, gap / scale + 2, 0, 18, 15 + effTier * 1.8F, 18, cMidTeal, dMid, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, (gap * 2) / scale + 15, 0, 10, 10, 10, cTop, dTop, alertMode, hi);
            }
            case ROCKET, SILO -> {
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, 0, 0, 26, 6, 26, cBase, dBase, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, gap / scale + 2, 0, 13, 18 + effTier * 2.0F, 13, cMid, dMid, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, (gap * 2) / scale + 18, 0, 7, 13, 7, cTop, dTop, alertMode, hi);
            }
            case DRONE -> {
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, 0, 0, 28, 5, 28, cBase, dBase, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, gap / scale + 3, 0, 18, 8, 18, cMidTeal, dMid, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, -14, (gap * 2) / scale + 10, -10, 6, 4, 6, cTop, dTop, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 14, (gap * 2) / scale + 10, 10, 6, 4, 6, cTop, dTop, alertMode, hi);
            }
            default -> {
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, 0, 0, 35, 7, 25, cBase, dBase, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, gap / scale + 2, 0, 23, 12 + effTier * 1.8F, 17, cMid, dMid, alertMode, hi);
                drawEchoSlab(gg, cx, cy, ca, sa, scale, 0, (gap * 2) / scale + 13 + effTier * 1.6F, 0, 12, 8 + effTier, 12, cTop, dTop, alertMode, hi);
            }
        }

        if (hi && hoverActionHint != null && !hoverActionHint.isEmpty()) {
            String badge = StarfallCelesTheme.trimToFit(font, "▲ " + hoverActionHint, w - 10);
            int bw = font.width(badge) + 8;
            int bx = x + (w - bw) / 2;
            int by = y + h - 13;
            gg.fill(bx, by, bx + bw, by + 11, 0xE006121C);
            gg.fill(bx, by, bx + bw, by + 1, StarfallCelesTheme.ACCENT);
            gg.fill(bx, by + 10, bx + bw, by + 11, StarfallCelesTheme.ACCENT);
            gg.drawCenteredString(font, badge, x + w / 2, by + 2, StarfallCelesTheme.ACCENT);
        }
    }

    private static void drawEchoSlab(
            GuiGraphics gg,
            float cx, float cy, float ca, float sa, float scale,
            float bx, float by, float bz,
            float bw, float bh, float bd,
            int strokeColor, int dotColor,
            boolean alertMode, boolean hovered
    ) {
        int stroke = alertMode ? StarfallCelesTheme.RED : strokeColor;
        int dot = alertMode ? 0xFFFDA4AF : dotColor;
        int fill = alertMode
                ? 0x38881337
                : (hovered ? 0x36FACC15 : 0x1CFB923C);
        float lineW = hovered ? 1.45F : 1.05F;
        float topDotS = hovered ? 3.4F : 2.8F;
        float botDotS = hovered ? 2.8F : 2.2F;

        float[][] corners = {
                {bx - bw, bz - bd},
                {bx + bw, bz - bd},
                {bx + bw, bz + bd},
                {bx - bw, bz + bd}
        };
        float[][] basePts = new float[4][2];
        float[][] topPts = new float[4][2];
        float yBaseOff = by * scale;
        float yTopOff = (by + bh) * scale;
        for (int i = 0; i < 4; i++) {
            float rx = corners[i][0] * scale;
            float rz = corners[i][1] * scale;
            float px = cx + rx * ca - rz * sa;
            float py = cy + (rx * sa + rz * ca) * 0.38F;
            basePts[i][0] = px;
            basePts[i][1] = py - yBaseOff;
            topPts[i][0] = px;
            topPts[i][1] = py - yTopOff;
        }

        // Top translucent plane
        StarfallCelesTheme.drawQuad(
                gg,
                topPts[0][0], topPts[0][1],
                topPts[1][0], topPts[1][1],
                topPts[2][0], topPts[2][1],
                topPts[3][0], topPts[3][1],
                fill
        );
        // Base & top wireframe loops
        StarfallCelesTheme.drawPolyOutline(gg, basePts, lineW * 0.85F, StarfallCelesTheme.withAlpha(stroke, 165));
        StarfallCelesTheme.drawPolyOutline(gg, topPts, lineW, stroke);

        // 4 vertical struts + 8 point-cloud vertex cubes
        for (int i = 0; i < 4; i++) {
            StarfallCelesTheme.drawLine(gg, basePts[i][0], basePts[i][1], topPts[i][0], topPts[i][1], lineW * 0.9F, stroke);
            StarfallCelesTheme.drawVertexDot(gg, topPts[i][0], topPts[i][1], topDotS, dot);
            StarfallCelesTheme.drawVertexDot(gg, basePts[i][0], basePts[i][1], botDotS, StarfallCelesTheme.withAlpha(dot, 200));
        }
    }
}
