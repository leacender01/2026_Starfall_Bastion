package com.starfall.bridge.client;

import net.minecraft.client.Minecraft;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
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

    public static boolean isTacticalPhoneStack(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        if (key != null && "starfall_bastion:tactical_phone".equals(key.toString())) {
            return true;
        }
        CustomData cd = stack.get(DataComponents.CUSTOM_DATA);
        return cd != null && (cd.copyTag().getBoolean("sb_tactical_phone") || cd.copyTag().getBoolean("sb_communicator"));
    }

    public static boolean isCommunicatorStack(ItemStack stack) {
        return isTacticalPhoneStack(stack);
    }

    public static boolean isHoldingCommunicator(Player player) {
        if (player == null) return false;
        return isCommunicatorStack(player.getMainHandItem()) || isCommunicatorStack(player.getOffhandItem());
    }

    public static boolean isRepairHammerStack(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        if (key != null && "starfall_bastion:repair_hammer".equals(key.toString())) {
            return true;
        }
        CustomData cd = stack.get(DataComponents.CUSTOM_DATA);
        return cd != null && cd.copyTag().getBoolean("sb_repair_hammer");
    }

    public static boolean isHoldingRepairHammer(Player player) {
        if (player == null) return false;
        return isRepairHammerStack(player.getMainHandItem()) || isRepairHammerStack(player.getOffhandItem());
    }

    private static void onKeyInput(InputEvent.Key event) {
        if (StarfallHoloBuilderClient.isActive()) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null) return;
        if (event.getKey() == GLFW.GLFW_KEY_R && event.getAction() == GLFW.GLFW_PRESS) {
            if (isHoldingRepairHammer(mc.player)) {
                mc.setScreen(new StarfallRadialScreen(StarfallRadialScreen.TriggerMode.HOLD_R, StarfallRadialScreen.WheelMode.HAMMER));
            } else if (isHoldingCommunicator(mc.player)) {
                mc.setScreen(new StarfallRadialScreen(StarfallRadialScreen.TriggerMode.HOLD_R, StarfallRadialScreen.WheelMode.COMMUNICATOR));
            }
        }
    }

    private static void onInteractionKey(InputEvent.InteractionKeyMappingTriggered event) {
        if (StarfallHoloBuilderClient.isActive()) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || !event.isUseItem()) return;
        if (isHoldingRepairHammer(mc.player) && !mc.player.isShiftKeyDown()) {
            event.setCanceled(true);
            event.setSwingHand(false);
            mc.setScreen(new StarfallRadialScreen(StarfallRadialScreen.TriggerMode.HOLD_USE, StarfallRadialScreen.WheelMode.HAMMER));
        } else if (isHoldingCommunicator(mc.player)) {
            event.setCanceled(true);
            event.setSwingHand(false);
            mc.setScreen(new StarfallTacticalPhoneScreen(mc.player.blockPosition(), "{}"));
        }
    }
}
