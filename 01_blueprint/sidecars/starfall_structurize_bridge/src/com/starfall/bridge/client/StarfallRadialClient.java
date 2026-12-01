package com.starfall.bridge.client;

import net.minecraft.client.Minecraft;
import net.minecraft.core.component.DataComponents;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.CustomData;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.neoforge.client.event.InputEvent;
import net.neoforged.neoforge.common.NeoForge;
import org.lwjgl.glfw.GLFW;

public final class StarfallRadialClient {
    private static boolean initialized = false;

    private StarfallRadialClient() {
    }

    public static void init(IEventBus modEventBus) {
        if (initialized) return;
        initialized = true;
        NeoForge.EVENT_BUS.addListener(StarfallRadialClient::onKeyInput);
        NeoForge.EVENT_BUS.addListener(StarfallRadialClient::onInteractionKey);
    }

    public static boolean isCommunicatorStack(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        CustomData cd = stack.get(DataComponents.CUSTOM_DATA);
        return cd != null && cd.copyTag().getBoolean("sb_communicator");
    }

    public static boolean isHoldingCommunicator(Player player) {
        if (player == null) return false;
        return isCommunicatorStack(player.getMainHandItem()) || isCommunicatorStack(player.getOffhandItem());
    }

    private static void onKeyInput(InputEvent.Key event) {
        if (StarfallHoloBuilderClient.isActive()) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null) return;
        if (event.getKey() == GLFW.GLFW_KEY_R && event.getAction() == GLFW.GLFW_PRESS && isHoldingCommunicator(mc.player)) {
            mc.setScreen(new StarfallRadialScreen(StarfallRadialScreen.TriggerMode.HOLD_R));
        }
    }

    private static void onInteractionKey(InputEvent.InteractionKeyMappingTriggered event) {
        if (StarfallHoloBuilderClient.isActive()) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || !event.isUseItem()) return;
        if (isHoldingCommunicator(mc.player)) {
            event.setCanceled(true);
            event.setSwingHand(false);
            mc.setScreen(new StarfallRadialScreen(StarfallRadialScreen.TriggerMode.HOLD_USE));
        }
    }
}
