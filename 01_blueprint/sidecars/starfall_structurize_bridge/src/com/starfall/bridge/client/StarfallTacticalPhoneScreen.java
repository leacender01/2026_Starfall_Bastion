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

    @Override
    protected void init() {
        this.clearWidgets();
        int px = (this.width - 390) / 2;
        int py = (this.height - 250) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("✕"), b -> this.onClose())
                .bounds(px + 364, py + 6, 20, 18).build());

        // Crosshair 3D Ping CTA (Battlefield style)
        this.addRenderableWidget(Button.builder(Component.literal("⌖ 對準心視線發出 3D 戰術標記 (Ping)"), b -> {
            emitCrosshairPing();
            this.onClose();
        }).bounds(px + 186, py + 36, 190, 24).build());

        // 6 Commander Beacons
        for (int i = 0; i < BEACON_KINDS.length; i++) {
            final String kind = BEACON_KINDS[i];
            this.addRenderableWidget(Button.builder(Component.literal(BEACON_LABELS[i]), b -> {
                this.selectedPingKind = kind;
                PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                        "tactical_phone", "commander_beacon", playerPos, -1,
                        "{\"kind\":\"" + kind + "\",\"x\":" + playerPos.getX() + ",\"y\":" + (playerPos.getY() + 2) + ",\"z\":" + playerPos.getZ() + "}"
                ));
                this.onClose();
            }).bounds(px + 186, py + 68 + i * 26, 190, 22).build());
        }

        // Open TP Hub Map directly
        this.addRenderableWidget(Button.builder(Component.literal("開啟戰術傳送樞紐地圖"), b -> {
            this.minecraft.setScreen(new StarfallTpMapScreen());
        }).bounds(px + 14, py + 204, 162, 18).build());

        // Path B ICBM launch trigger from tactical phone when ready
        this.addRenderableWidget(Button.builder(Component.literal("發射 Path B 洲際彈道飛彈"), b -> {
            PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                    "citadel_icbm", "launch_icbm", playerPos, -1, "{}"
            ));
            this.onClose();
        }).bounds(px + 14, py + 224, 162, 18).build());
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
        int px = (this.width - 390) / 2;
        int py = (this.height - 250) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, 390, 250, StarfallCelesTheme.CYAN_INFO);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, 386, 24, StarfallCelesTheme.CYAN_INFO, true);
        gfx.drawString(this.font, "單兵戰術終端 (Tactical Phone)", px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);

        // Tactical Radar Canvas (left side)
        int rx = px + 14;
        int ry = py + 36;
        int rs = 162;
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
        gfx.drawString(this.font, "戰術雷達掃描 (180m 走廊)", rx + 6, ry + rs + 4, StarfallCelesTheme.GRAY, false);

        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
