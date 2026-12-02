package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.Minecraft;
import net.neoforged.neoforge.common.extensions.ICommonPacketListener;
import net.neoforged.neoforge.network.PacketDistributor;

public final class StarfallClientCommands {
    private StarfallClientCommands() {
    }

    public static void sendBastionCommand(String rawCmd) {
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.player == null || mc.player.connection == null || rawCmd == null) return;
        String cmd = rawCmd.trim();
        if (cmd.startsWith("/")) cmd = cmd.substring(1).trim();
        if (cmd.isEmpty()) return;
        Object conn = mc.player.connection;
        if (cmd.startsWith("bastion ")
                && conn instanceof ICommonPacketListener cpl
                && cpl.hasChannel(StarfallHoloNetwork.UiCommandPayload.TYPE)) {
            PacketDistributor.sendToServer(new StarfallHoloNetwork.UiCommandPayload(cmd));
        } else {
            mc.player.connection.sendCommand(cmd);
        }
    }
}
