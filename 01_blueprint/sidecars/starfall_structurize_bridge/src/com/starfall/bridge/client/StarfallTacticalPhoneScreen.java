package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.neoforged.neoforge.network.PacketDistributor;

import java.util.List;

/**
 * M5 Surface 3: Tactical Phone Screen (starfall_bastion:tactical_phone).
 * Features:
 *  - Tactical Radar Map (HQ, Outposts, Threat Direction, Squad)
 *  - 6 Commander Beacons (集結/推進/防禦/空投/醫療/撤離)
 *  - Battlefield-style Crosshair 3D Ping (Ping3DPayload)
 */
public final class StarfallTacticalPhoneScreen extends Screen {
    private static final String[] BEACON_KINDS = {"strafe", "white_phosphorus", "emp", "kinetic_lance", "mffs_overload", "combat_drones"};
    private static final String[] BEACON_LABELS = {"1. 戰機機砲掃射", "2. 白磷彈幕覆蓋", "3. EMP 電磁脈衝", "4. 軌道動能長矛", "5. MFFS 護盾過載", "6. 支援無人機兵"};

    private final BlockPos playerPos;
    private String selectedPingKind = "objective";

    public StarfallTacticalPhoneScreen(BlockPos pos, String json) {
        super(Component.literal("單兵戰術手機"));
        this.playerPos = pos == null ? BlockPos.ZERO : pos;
    }

    private int panelW() {
        return Math.min(410, Math.max(300, this.width - 16));
    }

    private int panelH() {
        return Math.min(266, Math.max(210, this.height - 14));
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("✕"), b -> this.onClose())
                .bounds(px + pw - 26, py + 4, 20, 18).build());

        int rs = Math.max(112, Math.min(160, ph - 96));
        int leftColW = rs;
        int rightX = px + 14 + leftColW + 10;
        int rightW = Math.max(130, (px + pw - 12) - rightX);

        // Crosshair 3D Ping CTA (Battlefield style)
        int pingY = py + 34;
        this.addRenderableWidget(Button.builder(Component.literal("⌖ 準心 3D 戰術標記 (Ping)"), b -> {
            emitCrosshairPing();
            this.onClose();
        }).bounds(rightX, pingY, rightW, 22).build());

        // 6 Commander Beacons evenly spaced in right column
        int beaconTop = pingY + 28;
        int beaconAvailH = Math.max(120, (py + ph - 10) - beaconTop);
        int bGap = 4;
        int bH = Math.max(18, Math.min(24, (beaconAvailH - bGap * 5) / 6));
        for (int i = 0; i < BEACON_KINDS.length; i++) {
            final String kind = BEACON_KINDS[i];
            this.addRenderableWidget(Button.builder(Component.literal(BEACON_LABELS[i]), b -> {
                this.selectedPingKind = kind;
                PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                        "tactical_phone", "commander_beacon", playerPos, -1,
                        "{\"kind\":\"" + kind + "\",\"x\":" + playerPos.getX() + ",\"y\":" + (playerPos.getY() + 2) + ",\"z\":" + playerPos.getZ() + "}"
                ));
                this.onClose();
            }).bounds(rightX, beaconTop + i * (bH + bGap), rightW, bH).build());
        }

        // Bottom-left controls strictly below radar label (no 4px squeeze!)
        int botBtn2Y = py + ph - 28;
        int botBtn1Y = botBtn2Y - 22;
        this.addRenderableWidget(Button.builder(Component.literal("開啟戰術傳送樞紐地圖"), b -> {
            if (this.minecraft != null) {
                this.minecraft.setScreen(new StarfallTpMapScreen());
            }
        }).bounds(px + 14, botBtn1Y, leftColW, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal("發射 Path B 洲際彈道飛彈"), b -> {
            PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                    "citadel_icbm", "launch_icbm", playerPos, -1, "{}"
            ));
            this.onClose();
        }).bounds(px + 14, botBtn2Y, leftColW, 18).build());
    }

    private void emitCrosshairPing() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null) return;
        HitResult hit = mc.player.pick(128.0, 1.0F, false);
        Vec3 loc = hit != null && hit.getType() != HitResult.Type.MISS
                ? hit.getLocation()
                : mc.player.getEyePosition().add(mc.player.getLookAngle().scale(48.0));
        StarfallHoloNetwork.sendPing3DToServer(loc.x, loc.y + 0.35, loc.z, selectedPingKind, 240);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        gfx.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
    }

    @Override
    public void render(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        renderBackground(gfx, mouseX, mouseY, partialTick);
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, StarfallCelesTheme.CYAN_INFO);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 24, StarfallCelesTheme.CYAN_INFO, true);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "單兵戰術終端 (Tactical Phone)", pw - 40),
                px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);

        // Tactical Radar Canvas (left side)
        int rx = px + 14;
        int ry = py + 34;
        int rs = Math.max(112, Math.min(160, ph - 96));
        gfx.fill(rx, ry, rx + rs, ry + rs, 0xFF0A1118);
        StarfallCelesTheme.drawOutline(gfx, rx, ry, rs, rs, StarfallCelesTheme.STEEL_BORDER);
        int rcx = rx + rs / 2;
        int rcy = ry + rs / 2;
        gfx.fill(rcx - 1, ry + 4, rcx + 1, ry + rs - 4, 0x4438BDF8);
        gfx.fill(rx + 4, rcy - 1, rx + rs - 4, rcy + 1, 0x4438BDF8);

        // Plot cached waypoints onto radar centered on player
        List<StarfallWaypointPrefs.MapWaypoint> wps = StarfallWaypointPrefs.getWaypoints();
        Minecraft mc = Minecraft.getInstance();
        double pxPos = mc.player != null ? mc.player.getX() : 0.0;
        double pzPos = mc.player != null ? mc.player.getZ() : 0.0;
        for (StarfallWaypointPrefs.MapWaypoint wp : wps) {
            int dx = (int) Math.round((wp.x - pxPos) * 0.08);
            int dz = (int) Math.round((wp.z - pzPos) * 0.08);
            int mx = Math.max(rx + 6, Math.min(rx + rs - 6, rcx + dx));
            int my = Math.max(ry + 6, Math.min(ry + rs - 6, rcy + dz));
            int col = "citadel".equals(wp.origin) ? StarfallCelesTheme.RED
                    : ("base".equals(wp.origin) ? StarfallCelesTheme.GREEN : StarfallCelesTheme.ACCENT);
            gfx.fill(mx - 2, my - 2, mx + 2, my + 2, col);
        }
        // Self marker
        gfx.fill(rcx - 2, rcy - 2, rcx + 2, rcy + 2, 0xFFFFFFFF);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "戰術雷達掃描 (180m 走廊)", rs),
                rx + 4, ry + rs + 4, StarfallCelesTheme.GRAY, false);

        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
