package com.starfall.bridge.client;

import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;

import java.util.List;

/**
 * Death Stranding Bridges 45-Degree Isometric 3D Chiral Data Pillar Renderer.
 *
 * <p>Replaces flat horizontal progress bars with vertical translucent 3D data pillars mounted on an
 * isometric diamond platform. Every single pillar possesses an independent direct-click hitbox
 * (minimum width >= 40px including pillar body and bottom label), hover glow frame, and top action
 * symbol (▲ / + / ▶). During power-grid disasters (alertMode), pillars turn tar-red (#FFFB7185) with
 * downward-falling alert strands.
 */
public final class ChiralPillarRenderer {
    public record PillarSpec(
            String label,
            String valueText,
            float ratio,
            int accentArgb,
            String glyph,
            String actionId,
            String payloadJson,
            String tooltip
    ) {
        public boolean isInteractive() {
            return actionId != null && !actionId.isEmpty();
        }
    }

    private ChiralPillarRenderer() {
    }

    public static float pillarCenterX(int stageX, int stageW, int count, int index) {
        if (count <= 1) return stageX + stageW * 0.5F;
        float margin = Math.max(24.0F, Math.min(34.0F, stageW * 0.14F));
        float span = Math.max(40.0F, stageW - margin * 2.0F);
        return stageX + margin + (span * index) / (count - 1);
    }

    /**
     * Returns independent direct-click hitbox [hx, hy, hw, hh] for pillar {@code index}.
     * Guarantees hit width >= 40px when stage allows (without overlapping neighboring pillars).
     */
    public static int[] computePillarHitBox(int stageX, int stageY, int stageW, int stageH, int count, int index) {
        float cx = pillarCenterX(stageX, stageW, count, index);
        int hitW = 44;
        if (count > 1) {
            float margin = Math.max(24.0F, Math.min(34.0F, stageW * 0.14F));
            float step = Math.max(1.0F, (stageW - margin * 2.0F) / (count - 1));
            if (step < 44.0F) {
                // Keep >= 40px hitbox; clamp edge borders gently so neighbors share clean split boundary
                hitW = Math.max(40, Math.round(step));
            }
        }
        int hx = Math.round(cx - hitW * 0.5F);
        return new int[]{hx, stageY + 2, hitW, Math.max(24, stageH - 4)};
    }

    public static int findHoveredPillar(
            int stageX, int stageY, int stageW, int stageH,
            List<PillarSpec> pillars, double mouseX, double mouseY
    ) {
        if (pillars == null || pillars.isEmpty()) return -1;
        if (mouseY < stageY || mouseY > stageY + stageH || mouseX < stageX - 6 || mouseX > stageX + stageW + 6) {
            return -1;
        }
        int bestIdx = -1;
        double bestDist = Double.MAX_VALUE;
        int n = pillars.size();
        for (int i = 0; i < n; i++) {
            int[] box = computePillarHitBox(stageX, stageY, stageW, stageH, n, i);
            if (mouseX >= box[0] && mouseX <= box[0] + box[2] && mouseY >= box[1] && mouseY <= box[1] + box[3]) {
                double d = Math.abs(mouseX - pillarCenterX(stageX, stageW, n, i));
                if (d < bestDist) {
                    bestDist = d;
                    bestIdx = i;
                }
            }
        }
        return bestIdx;
    }

    public static void render(
            GuiGraphics gg, Font font,
            int x, int y, int w, int h,
            List<PillarSpec> pillars,
            boolean alertMode,
            int hoveredIndex
    ) {
        float midX = x + w * 0.5F;
        float topIsoY = y + h * 0.54F;
        float midIsoY = y + h * 0.75F;
        float botIsoY = y + h * 0.95F;

        // 45-degree isometric perspective diamond ground stage
        int deckFill = alertMode ? 0x52260B12 : 0x5C0C2436;
        int deckStroke = alertMode
                ? StarfallCelesTheme.withAlpha(StarfallCelesTheme.RED, 115)
                : StarfallCelesTheme.withAlpha(StarfallCelesTheme.CYAN_INFO, 95);
        StarfallCelesTheme.drawQuad(
                gg,
                midX, topIsoY,
                x + 6.0F, midIsoY,
                midX, botIsoY,
                x + w - 6.0F, midIsoY,
                deckFill
        );
        float[][] deckPoly = {
                {midX, topIsoY},
                {x + w - 6.0F, midIsoY},
                {midX, botIsoY},
                {x + 6.0F, midIsoY}
        };
        StarfallCelesTheme.drawPolyOutline(gg, deckPoly, 0.95F, deckStroke);
        StarfallCelesTheme.drawLine(
                gg,
                x + w * 0.27F, (topIsoY + midIsoY) * 0.5F,
                x + w * 0.73F, (midIsoY + botIsoY) * 0.5F,
                0.75F, StarfallCelesTheme.withAlpha(deckStroke, 46)
        );
        StarfallCelesTheme.drawLine(
                gg,
                x + w * 0.73F, (topIsoY + midIsoY) * 0.5F,
                x + w * 0.27F, (midIsoY + botIsoY) * 0.5F,
                0.75F, StarfallCelesTheme.withAlpha(deckStroke, 46)
        );

        if (pillars == null || pillars.isEmpty()) return;

        int n = pillars.size();
        float baseY = y + h - 19.0F;
        float maxBarH = Math.max(24.0F, h - 42.0F);
        float animPhase = (System.currentTimeMillis() % 2400L) / 2400.0F;

        for (int i = 0; i < n; i++) {
            PillarSpec p = pillars.get(i);
            boolean hov = (i == hoveredIndex);
            float cx = pillarCenterX(x, w, n, i);
            float ratio = Math.max(0.0F, Math.min(1.0F, p.ratio()));
            float ph = Math.max(8.0F, ratio * maxBarH);

            int baseCol = alertMode ? StarfallCelesTheme.RED : (p.accentArgb() != 0 ? p.accentArgb() : StarfallCelesTheme.ACCENT);
            int strokeC = hov ? StarfallCelesTheme.ACCENT : baseCol;
            int fillC = StarfallCelesTheme.withAlpha(strokeC, hov ? 132 : (alertMode ? 112 : 92));

            // Hover glowing outer hitbox frame (>= 40px wide)
            if (hov) {
                int[] hb = computePillarHitBox(x, y, w, h, n, i);
                gg.fill(hb[0], hb[1], hb[0] + hb[2], hb[1] + hb[3], 0x26FACC15);
                StarfallCelesTheme.drawCornerBrackets(gg, hb[0], hb[1], hb[2], hb[3], 5, StarfallCelesTheme.ACCENT);
            }

            // Vertical dashed Chiral guide strand + animated rising (or tar-red falling) particle
            StarfallCelesTheme.drawDashedLine(
                    gg, cx, baseY, cx, y + 8.0F,
                    2.0F, 2.0F, 0.9F,
                    StarfallCelesTheme.withAlpha(strokeC, hov ? 155 : 85)
            );
            float pLocal = (animPhase + i * 0.27F) % 1.0F;
            float strandY = alertMode
                    ? (y + 10.0F + pLocal * Math.max(12.0F, baseY - y - 12.0F))
                    : (baseY - pLocal * Math.max(12.0F, baseY - y - 12.0F));
            StarfallCelesTheme.drawVertexDot(gg, cx, strandY, hov ? 2.8F : 2.0F, hov ? 0xFFFFFFFF : strokeC);

            // Isometric diamond pedestal socket at baseY
            StarfallCelesTheme.drawQuad(
                    gg,
                    cx, baseY - 4.2F,
                    cx - 11.5F, baseY,
                    cx, baseY + 4.2F,
                    cx + 11.5F, baseY,
                    0xD8081826
            );
            float[][] baseDiamond = {
                    {cx, baseY - 4.2F},
                    {cx + 11.5F, baseY},
                    {cx, baseY + 4.2F},
                    {cx - 11.5F, baseY}
            };
            StarfallCelesTheme.drawPolyOutline(gg, baseDiamond, 0.9F, StarfallCelesTheme.withAlpha(strokeC, 175));

            // 3D translucent vertical pillar body (left/right dual-shaded isometric faces)
            float hw = hov ? 9.5F : 8.5F;
            float topY = baseY - ph;
            StarfallCelesTheme.drawQuad(
                    gg,
                    cx - hw, topY,
                    cx - hw, baseY,
                    cx, baseY + 3.2F,
                    cx, topY + 3.2F,
                    fillC
            );
            StarfallCelesTheme.drawQuad(
                    gg,
                    cx, topY + 3.2F,
                    cx, baseY + 3.2F,
                    cx + hw, baseY,
                    cx + hw, topY,
                    StarfallCelesTheme.withAlpha(strokeC, hov ? 102 : 68)
            );
            StarfallCelesTheme.drawLine(gg, cx - hw, baseY, cx - hw, topY, hov ? 1.35F : 1.0F, strokeC);
            StarfallCelesTheme.drawLine(gg, cx + hw, baseY, cx + hw, topY, hov ? 1.35F : 1.0F, strokeC);
            StarfallCelesTheme.drawLine(gg, cx, baseY + 3.2F, cx, topY + 3.2F, 0.85F, StarfallCelesTheme.withAlpha(strokeC, 180));

            // Top isometric glowing cap diamond
            StarfallCelesTheme.drawQuad(
                    gg,
                    cx, topY - 3.6F,
                    cx - hw, topY,
                    cx, topY + 3.6F,
                    cx + hw, topY,
                    StarfallCelesTheme.withAlpha(strokeC, hov ? 235 : 195)
            );

            // Top action glyph (▲ / + / ▶) + value telemetry
            String glyph = (p.glyph() == null || p.glyph().isEmpty()) ? "▲" : p.glyph();
            String valStr = (p.isInteractive() ? glyph : "") + (p.valueText() == null ? "" : p.valueText());
            gg.pose().pushPose();
            float vs = 0.76F;
            gg.pose().scale(vs, vs, 1.0F);
            gg.drawCenteredString(
                    font,
                    valStr,
                    Math.round(cx / vs),
                    Math.round((topY - 11.0F) / vs),
                    hov ? 0xFFFFFFFF : 0xFFFEF08A
            );
            String lbl = StarfallCelesTheme.trimToFit(font, p.label(), 58);
            gg.drawCenteredString(
                    font,
                    lbl,
                    Math.round(cx / vs),
                    Math.round((baseY + 7.0F) / vs),
                    hov ? StarfallCelesTheme.ACCENT : 0xFFBAE6FD
            );
            gg.pose().popPose();
        }
    }
}
