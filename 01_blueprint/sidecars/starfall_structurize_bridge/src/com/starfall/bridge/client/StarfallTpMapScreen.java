package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.client.StarfallWaypointPrefs.MapWaypoint;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.neoforged.neoforge.network.PacketDistributor;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Interactive tactical minimap / teleport network UI opened from the Communicator
 * radial wheel ("傳送網路") or `/bastion tp_panel`.
 */
public final class StarfallTpMapScreen extends Screen {
    private boolean showAllNodes = false;
    private int hoveredMapIndex = -1;
    private int hoveredListIndex = -1;
    private boolean hoveredScopeBtn = false;
    private boolean hoveredCloseBtn = false;
    private int scrollOffset = 0;

    private final List<MapWaypoint> renderedPins = new ArrayList<>();
    private final List<int[]> pinScreenCoords = new ArrayList<>();
    private final List<MapWaypoint> teleportList = new ArrayList<>();

    public StarfallTpMapScreen() {
        super(Component.literal("星殞戰術傳送地圖"));
    }

    public static void openScreen() {
        Minecraft mc = Minecraft.getInstance();
        if (mc != null) {
            mc.execute(() -> mc.setScreen(new StarfallTpMapScreen()));
        }
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        // Keep backdrop clean over live world
    }

    @Override
    public void render(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        int panelW = Math.min(436, this.width - 16);
        int panelH = Math.min(286, this.height - 14);
        int left = (this.width - panelW) / 2;
        int top = (this.height - panelH) / 2;

        gg.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
        StarfallCelesTheme.drawChassis(gg, left, top, panelW, panelH, StarfallCelesTheme.CYAN_INFO);
        StarfallCelesTheme.drawHeaderBar(gg, left, top, panelW, 24, StarfallCelesTheme.CYAN_INFO, false);

        gg.drawString(this.font, trimToFit("§b§l[星殞折躍網路] §f點擊友軍基地或據點傳送", panelW - 24), left + 10, top + 8, StarfallCelesTheme.TEXT_BRIGHT);

        int mapSize = Math.min(panelH - 58, 224);
        int mapX = left + 10;
        int mapY = top + 30;
        int listX = mapX + mapSize + 10;
        int listW = Math.max(110, (left + panelW - 10) - listX);
        int listY = mapY;
        int listH = mapSize;

        gg.fill(mapX, mapY, mapX + mapSize, mapY + mapSize, 0xFF0A0E14);
        StarfallCelesTheme.drawOutline(gg, mapX, mapY, mapSize, mapSize, StarfallCelesTheme.STEEL_BORDER);

        // Build filtered pin sets
        List<MapWaypoint> all = StarfallWaypointPrefs.getWaypoints();
        renderedPins.clear();
        pinScreenCoords.clear();
        teleportList.clear();

        int centerX = 0;
        int centerZ = 0;
        boolean foundCore = false;
        for (MapWaypoint w : all) {
            if ("base".equals(w.origin) && ("base_core".equals(w.id) || !foundCore)) {
                centerX = w.x;
                centerZ = w.z;
                foundCore = true;
            }
        }
        Minecraft mc = this.minecraft;
        if (!foundCore && mc != null && mc.player != null) {
            centerX = (int) Math.round(mc.player.getX());
            centerZ = (int) Math.round(mc.player.getZ());
        }

        double maxRadius = 220.0;
        for (MapWaypoint w : all) {
            boolean isTp = w.tpCmd != null && !w.tpCmd.isEmpty() && w.active;
            boolean isStrategic = "base".equals(w.origin) || "citadel".equals(w.origin) || "warfront".equals(w.origin)
                    || (w.origin.startsWith("ore_") && w.active);
            if (!showAllNodes && !isTp && !"citadel".equals(w.origin) && !"warfront".equals(w.origin)) continue;
            if (!isStrategic && !isTp) continue;
            renderedPins.add(w);
            if (isTp) teleportList.add(w);
            double dist = Math.max(Math.abs(w.x - centerX), Math.abs(w.z - centerZ));
            if (dist > maxRadius) maxRadius = dist;
        }
        teleportList.sort(Comparator.comparingInt((MapWaypoint w) -> {
            if ("base".equals(w.origin)) return 0;
            if ("warfront".equals(w.origin)) return 1;
            return 2;
        }).thenComparing(w -> w.name));

        double span = maxRadius * 1.15;
        int midX = mapX + mapSize / 2;
        int midY = mapY + mapSize / 2;

        // Tactical radar grid + compass labels
        for (int g = -2; g <= 2; g++) {
            int gx = midX + (g * mapSize) / 6;
            int gy = midY + (g * mapSize) / 6;
            int gcol = (g == 0) ? 0x5538BDF8 : 0x26283545;
            gg.fill(gx, mapY + 2, gx + 1, mapY + mapSize - 2, gcol);
            gg.fill(mapX + 2, gy, mapX + mapSize - 2, gy + 1, gcol);
        }
        gg.drawCenteredString(this.font, "N", midX, mapY + 4, 0xFF64748B);
        gg.drawCenteredString(this.font, "S", midX, mapY + mapSize - 12, 0xFF64748B);
        gg.drawString(this.font, "W", mapX + 4, midY - 4, 0xFF64748B);
        gg.drawString(this.font, "E", mapX + mapSize - 10, midY - 4, 0xFF64748B);

        // Compute pin coords and hovered pin
        hoveredMapIndex = -1;
        double bestHoverDist = 11.0;
        for (int i = 0; i < renderedPins.size(); i++) {
            MapWaypoint w = renderedPins.get(i);
            int px = midX + (int) Math.round(((w.x - centerX) / span) * (mapSize * 0.45));
            int py = midY + (int) Math.round(((w.z - centerZ) / span) * (mapSize * 0.45));
            px = Math.max(mapX + 8, Math.min(mapX + mapSize - 8, px));
            py = Math.max(mapY + 12, Math.min(mapY + mapSize - 12, py));
            pinScreenCoords.add(new int[] { px, py });

            if (w.tpCmd != null && !w.tpCmd.isEmpty()) {
                double md = Math.hypot(mouseX - px, mouseY - py);
                if (md < bestHoverDist) {
                    bestHoverDist = md;
                    hoveredMapIndex = i;
                }
            }
        }

        // Draw pins
        for (int i = 0; i < renderedPins.size(); i++) {
            MapWaypoint w = renderedPins.get(i);
            int[] sc = pinScreenCoords.get(i);
            int px = sc[0];
            int py = sc[1];
            boolean canTp = w.tpCmd != null && !w.tpCmd.isEmpty();
            boolean hov = (i == hoveredMapIndex);
            int col = pinColor(w);
            int r = hov ? 5 : (canTp ? 4 : 3);
            if (canTp) {
                StarfallCelesTheme.drawOutline(gg, px - r - 1, py - r - 1, (r + 1) * 2 + 1, (r + 1) * 2 + 1, hov ? 0xFFFFFFFF : (0xAA000000 | (col & 0xFFFFFF)));
            }
            gg.fill(px - r, py - r, px + r + 1, py + r + 1, col);
            String sym = (w.symbol == null || w.symbol.isEmpty()) ? "•" : w.symbol;
            if ("base".equals(w.origin) || "citadel".equals(w.origin) || hov) {
                gg.drawCenteredString(this.font, sym, px, py - r - 9, hov ? StarfallCelesTheme.TEXT_BRIGHT : col);
            }
        }

        // Player live indicator
        if (mc != null && mc.player != null) {
            int plx = midX + (int) Math.round(((mc.player.getX() - centerX) / span) * (mapSize * 0.45));
            int ply = midY + (int) Math.round(((mc.player.getZ() - centerZ) / span) * (mapSize * 0.45));
            plx = Math.max(mapX + 6, Math.min(mapX + mapSize - 6, plx));
            ply = Math.max(mapY + 6, Math.min(mapY + mapSize - 6, ply));
            gg.fill(plx - 2, ply - 2, plx + 3, ply + 3, 0xFFFFFFFF);
            gg.drawString(this.font, "我", plx + 4, ply - 4, 0xFFFFFFFF);
        }

        // Right-hand clickable node list
        gg.fill(listX, listY, listX + listW, listY + listH, StarfallCelesTheme.SURFACE);
        StarfallCelesTheme.drawOutline(gg, listX, listY, listW, listH, StarfallCelesTheme.STEEL_BORDER);
        gg.drawString(this.font, "§e可傳送目標 (" + teleportList.size() + ")", listX + 6, listY + 5, StarfallCelesTheme.AMBER);

        hoveredListIndex = -1;
        int rowH = 20;
        int maxRows = Math.max(1, (listH - 22) / rowH);
        scrollOffset = Math.max(0, Math.min(scrollOffset, Math.max(0, teleportList.size() - maxRows)));
        for (int rIdx = 0; rIdx < maxRows && (scrollOffset + rIdx) < teleportList.size(); rIdx++) {
            int idx = scrollOffset + rIdx;
            MapWaypoint w = teleportList.get(idx);
            int rx = listX + 4;
            int ry = listY + 18 + rIdx * rowH;
            int rw = listW - 8;
            int rh = rowH - 2;
            boolean hov = (mouseX >= rx && mouseX < rx + rw && mouseY >= ry && mouseY < ry + rh);
            if (hov) hoveredListIndex = idx;
            gg.fill(rx, ry, rx + rw, ry + rh, hov ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
            StarfallCelesTheme.drawOutline(gg, rx, ry, rw, rh, hov ? StarfallCelesTheme.CYAN_INFO : StarfallCelesTheme.STEEL_BORDER);
            gg.fill(rx + 2, ry + 3, rx + 5, ry + rh - 3, pinColor(w));
            String label = trimToFit(w.name + " (" + w.x + "," + w.z + ")", rw - 10);
            gg.drawString(this.font, label, rx + 8, ry + 5, hov ? StarfallCelesTheme.TEXT_BRIGHT : StarfallCelesTheme.TEXT);
        }

        if (teleportList.isEmpty()) {
            gg.drawString(this.font, "§7暫無節點（請先建置戰術傳送樞紐）", listX + 6, listY + 26, StarfallCelesTheme.GRAY);
        }

        // Bottom controls & hover tooltip
        int footY = top + panelH - 24;
        int closeW = 54;
        int closeX = left + panelW - closeW - 10;
        hoveredCloseBtn = (mouseX >= closeX && mouseX < closeX + closeW && mouseY >= footY && mouseY < footY + 18);
        gg.fill(closeX, footY, closeX + closeW, footY + 18, hoveredCloseBtn ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
        StarfallCelesTheme.drawOutline(gg, closeX, footY, closeW, 18, StarfallCelesTheme.STEEL_BRIGHT);
        gg.drawCenteredString(this.font, "關閉", closeX + closeW / 2, footY + 5, StarfallCelesTheme.TEXT_BRIGHT);

        int scopeW = 86;
        int scopeX = closeX - scopeW - 6;
        hoveredScopeBtn = (mouseX >= scopeX && mouseX < scopeX + scopeW && mouseY >= footY && mouseY < footY + 18);
        gg.fill(scopeX, footY, scopeX + scopeW, footY + 18, hoveredScopeBtn ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
        StarfallCelesTheme.drawOutline(gg, scopeX, footY, scopeW, 18, StarfallCelesTheme.STEEL_BORDER);
        gg.drawCenteredString(this.font, showAllNodes ? "顯示:全部地圖" : "顯示:可傳送+戰線", scopeX + scopeW / 2, footY + 5, StarfallCelesTheme.CYAN_INFO);

        String hint = "§7圖例: §a■基地/友哨 §6■礦機 §c■敵營 §d■主堡 §f■我";
        if (hoveredMapIndex >= 0 && hoveredMapIndex < renderedPins.size()) {
            MapWaypoint hw = renderedPins.get(hoveredMapIndex);
            hint = "§b[點擊傳送] §f" + hw.name + " §7(" + hw.x + ", " + hw.y + ", " + hw.z + ")";
        } else if (hoveredListIndex >= 0 && hoveredListIndex < teleportList.size()) {
            MapWaypoint hw = teleportList.get(hoveredListIndex);
            hint = "§b[點擊傳送] §f" + hw.name + " §7(" + hw.x + ", " + hw.y + ", " + hw.z + ")";
        }
        gg.drawString(this.font, trimToFit(hint, Math.max(60, scopeX - left - 16)), left + 10, footY + 5, StarfallCelesTheme.TEXT);
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double scrollX, double scrollY) {
        if (scrollY < 0) scrollOffset++;
        else if (scrollY > 0) scrollOffset = Math.max(0, scrollOffset - 1);
        return true;
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        Minecraft mc = this.minecraft;
        if (hoveredMapIndex >= 0 && hoveredMapIndex < renderedPins.size()) {
            MapWaypoint w = renderedPins.get(hoveredMapIndex);
            if (w.tpCmd != null && !w.tpCmd.isEmpty()) {
                playClick(mc);
                this.onClose();
                dispatchTpAction(mc, w);
                return true;
            }
        }
        if (hoveredListIndex >= 0 && hoveredListIndex < teleportList.size()) {
            MapWaypoint w = teleportList.get(hoveredListIndex);
            if (w.tpCmd != null && !w.tpCmd.isEmpty()) {
                playClick(mc);
                this.onClose();
                dispatchTpAction(mc, w);
                return true;
            }
        }
        if (hoveredScopeBtn) {
            showAllNodes = !showAllNodes;
            playClick(mc);
            return true;
        }
        if (hoveredCloseBtn) {
            playClick(mc);
            this.onClose();
            return true;
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    private static void dispatchTpAction(Minecraft mc, MapWaypoint w) {
        if (w == null) return;
        String escapedCmd = w.tpCmd == null ? "" : w.tpCmd.replace("\\", "\\\\").replace("\"", "\\\"");
        String escapedName = w.name == null ? "" : w.name.replace("\\", "\\\\").replace("\"", "\\\"");
        String json = "{\"x\":" + w.x + ",\"y\":" + w.y + ",\"z\":" + w.z
                + ",\"name\":\"" + escapedName + "\",\"command\":\"" + escapedCmd + "\"}";
        PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                "tp_map", "teleport_node", new BlockPos(w.x, w.y, w.z), -1, json
        ));
    }

    private static int pinColor(MapWaypoint w) {
        if ("base".equals(w.origin)) return 0xFF4ADE80;
        if ("citadel".equals(w.origin)) return 0xFFC084FC;
        if (w.origin.startsWith("ore_")) return 0xFFFBBF24;
        if ("warfront".equals(w.origin)) {
            return "GREEN".equalsIgnoreCase(w.color) ? 0xFF22D3EE : 0xFFF87171;
        }
        return 0xFF94A3B8;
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
