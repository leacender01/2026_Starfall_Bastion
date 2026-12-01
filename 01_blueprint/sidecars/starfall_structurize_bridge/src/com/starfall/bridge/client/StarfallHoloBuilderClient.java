package com.starfall.bridge.client;

import com.mojang.blaze3d.platform.InputConstants;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.starfall.bridge.StarfallHoloNetwork.PlaceHoloWallPayload;
import com.starfall.bridge.StarfallWallPresets;
import com.starfall.bridge.StarfallWallPresets.BlockPlacement;
import com.starfall.bridge.StarfallWallPresets.WallPreset;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.InputEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.client.event.RenderGuiLayerEvent;
import net.neoforged.neoforge.client.event.RenderLevelStageEvent;
import net.neoforged.neoforge.client.gui.VanillaGuiLayers;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

import java.util.List;

public final class StarfallHoloBuilderClient {
    private static boolean initialized = false;
    private static boolean tabScoreboardCleaned = false;
    private static WallPreset activePreset = null;
    private static int rotSteps = 0;
    private static int yOffset = 0;
    private static int airAimDist = 8;

    private StarfallHoloBuilderClient() {
    }

    public static void init() {
        if (initialized) return;
        initialized = true;
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onRenderLevel);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onRenderGui);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onRenderGuiLayer);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallHoloBuilderClient::onKeyInput);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onMouseScroll);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onInteraction);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onClientTick);
    }

    public static boolean isActive() {
        return activePreset != null;
    }

    public static void activate(WallPreset preset) {
        activePreset = preset;
        yOffset = 0;
        airAimDist = 8;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null) {
            rotSteps = stepsFromDirection(mc.player.getDirection());
            mc.player.displayClientMessage(Component.literal(
                    "§b[全息建牆已開啟] §f" + preset.title + " §7| §e右鍵建造・R旋轉・Shift+滾輪調高低・左鍵退出"), true);
        }
    }

    public static void deactivate() {
        if (activePreset != null) {
            activePreset = null;
            Minecraft mc = Minecraft.getInstance();
            if (mc.player != null) {
                mc.player.displayClientMessage(Component.literal("§7[全息建牆] 已退出建牆預覽模式。"), true);
            }
        }
    }

    private static int stepsFromDirection(Direction dir) {
        return switch (dir) {
            case WEST -> 1;
            case NORTH -> 2;
            case EAST -> 3;
            default -> 0;
        };
    }

    private static BlockPos computeTargetOrigin(Minecraft mc) {
        if (mc == null || mc.player == null || mc.level == null) return null;
        HitResult hr = mc.player.pick(24.0, 0.0F, false);
        if (hr != null && hr.getType() == HitResult.Type.BLOCK) {
            BlockHitResult bhr = (BlockHitResult) hr;
            BlockPos base = (bhr.getDirection() == Direction.UP)
                    ? bhr.getBlockPos().above()
                    : bhr.getBlockPos().relative(bhr.getDirection());
            return base.offset(0, yOffset, 0);
        }
        Vec3 eye = mc.player.getEyePosition();
        Vec3 look = mc.player.getLookAngle();
        Vec3 pt = eye.add(look.scale(airAimDist));
        return BlockPos.containing(pt.x, mc.player.getY() + yOffset, pt.z);
    }

    private static void onClientTick(ClientTickEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (!tabScoreboardCleaned && mc.options != null && mc.options.keyMappings != null) {
            tabScoreboardCleaned = true;
            boolean changed = false;
            for (KeyMapping km : mc.options.keyMappings) {
                if (km != null && "key.gd656killicon.open_scoreboard".equals(km.getName())
                        && km.matches(GLFW.GLFW_KEY_TAB, 0)) {
                    km.setKey(InputConstants.UNKNOWN);
                    changed = true;
                }
            }
            if (changed) {
                KeyMapping.resetMapping();
                try {
                    mc.options.save();
                } catch (Throwable ignored) {
                }
            }
        }
        if (activePreset == null) return;
        if (mc.options != null && mc.options.keyPlayerList != null) {
            mc.options.keyPlayerList.setDown(false);
        }
        if (mc.player == null || mc.level == null || !StarfallRadialClient.isHoldingCommunicator(mc.player)) {
            activePreset = null;
        }
    }

    private static void onRenderGuiLayer(RenderGuiLayerEvent.Pre event) {
        if (activePreset != null && VanillaGuiLayers.TAB_LIST.equals(event.getName())) {
            event.setCanceled(true);
        }
    }

    private static void onRenderLevel(RenderLevelStageEvent event) {
        if (activePreset == null || event.getStage() != RenderLevelStageEvent.Stage.AFTER_TRANSLUCENT_BLOCKS) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.level == null || !StarfallRadialClient.isHoldingCommunicator(mc.player)) return;

        BlockPos origin = computeTargetOrigin(mc);
        if (origin == null) return;

        boolean blocked = StarfallWallPresets.overlapsProtected(mc.level, origin, activePreset, rotSteps);
        Vec3 cam = event.getCamera().getPosition();
        PoseStack ps = event.getPoseStack();
        MultiBufferSource.BufferSource buf = mc.renderBuffers().bufferSource();
        VertexConsumer fillVc = buf.getBuffer(RenderType.debugFilledBox());

        List<BlockPlacement> blocks = activePreset.getRotatedBlocks(rotSteps);
        ps.pushPose();
        ps.translate(-cam.x, -cam.y, -cam.z);

        for (int i = 0; i < blocks.size(); i++) {
            BlockPlacement b = blocks.get(i);
            double x0 = origin.getX() + b.dx + 0.02;
            double y0 = origin.getY() + b.dy + 0.02;
            double z0 = origin.getZ() + b.dz + 0.02;
            double x1 = x0 + 0.96;
            double y1 = y0 + 0.96;
            double z1 = z0 + 0.96;

            float[] rgba = colorForRole(b.role, blocked);
            LevelRenderer.addChainedFilledBoxVertices(ps, fillVc, x0, y0, z0, x1, y1, z1, rgba[0], rgba[1], rgba[2], rgba[3]);
        }

        // Front facing marker arrow tile (+2 blocks outward along rotated SOUTH)
        Direction front = StarfallWallPresets.rotationFromSteps(rotSteps).rotate(Direction.SOUTH);
        double fx0 = origin.getX() + front.getStepX() * 2 + 0.25;
        double fy0 = origin.getY() + 0.05;
        double fz0 = origin.getZ() + front.getStepZ() * 2 + 0.25;
        LevelRenderer.addChainedFilledBoxVertices(ps, fillVc, fx0, fy0, fz0, fx0 + 0.5, fy0 + 0.18, fz0 + 0.5, 0.2F, 1.0F, 0.55F, 0.65F);

        buf.endBatch(RenderType.debugFilledBox());

        VertexConsumer lineVc = buf.getBuffer(RenderType.lines());
        for (int i = 0; i < blocks.size(); i++) {
            BlockPlacement b = blocks.get(i);
            double x0 = origin.getX() + b.dx + 0.01;
            double y0 = origin.getY() + b.dy + 0.01;
            double z0 = origin.getZ() + b.dz + 0.01;
            double x1 = x0 + 0.98;
            double y1 = y0 + 0.98;
            double z1 = z0 + 0.98;
            float[] rgba = colorForRole(b.role, blocked);
            LevelRenderer.renderLineBox(ps, lineVc, x0, y0, z0, x1, y1, z1, rgba[0], rgba[1], rgba[2], 0.9F);
        }
        buf.endBatch(RenderType.lines());
        ps.popPose();
    }

    private static float[] colorForRole(int role, boolean blocked) {
        if (blocked) {
            return new float[] { 0.96F, 0.18F, 0.22F, 0.42F };
        }
        return switch (role) {
            case StarfallWallPresets.ROLE_FRAME -> new float[] { 0.98F, 0.75F, 0.14F, 0.34F };
            case StarfallWallPresets.ROLE_ACCESS -> new float[] { 0.20F, 0.88F, 0.58F, 0.36F };
            case StarfallWallPresets.ROLE_LIGHT -> new float[] { 1.00F, 0.95F, 0.50F, 0.44F };
            case StarfallWallPresets.ROLE_DEFENSE -> new float[] { 0.98F, 0.45F, 0.18F, 0.38F };
            default -> new float[] { 0.16F, 0.72F, 0.98F, 0.30F };
        };
    }

    private static void onRenderGui(RenderGuiEvent.Post event) {
        if (activePreset == null) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || !StarfallRadialClient.isHoldingCommunicator(mc.player)) return;

        GuiGraphics gg = event.getGuiGraphics();
        int sw = mc.getWindow().getGuiScaledWidth();
        int sh = mc.getWindow().getGuiScaledHeight();

        String line1 = "§b§l[全息建牆] §f" + activePreset.title
                + " §7| §e" + StarfallWallPresets.formatCoins(activePreset.copperCost)
                + " §7| §a朝向 " + StarfallWallPresets.facingLabel(rotSteps)
                + " §7| §fY偏移 " + (yOffset >= 0 ? "+" + yOffset : yOffset);
        String line2 = "§a[右鍵] §f建造   §e[R] §f轉90°   §b[Shift+滾輪] §f高低   §d[Tab] §f換牆型   §c[左鍵] §f退出";

        int w = Math.max(mc.font.width(line1), mc.font.width(line2)) + 20;
        int x = (sw - w) / 2;
        int y = sh - 74;

        gg.fill(x, y, x + w, y + 32, 0xD80A1220);
        gg.fill(x, y, x + w, y + 2, 0xFF38BDF8);
        gg.drawCenteredString(mc.font, line1, sw / 2, y + 6, 0xFFFFFFFF);
        gg.drawCenteredString(mc.font, line2, sw / 2, y + 18, 0xFFE2E8F0);
    }

    private static void onKeyInput(InputEvent.Key event) {
        if (activePreset == null || event.getAction() != GLFW.GLFW_PRESS) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || !StarfallRadialClient.isHoldingCommunicator(mc.player)) return;

        int key = event.getKey();
        if (key == GLFW.GLFW_KEY_R) {
            rotSteps = (rotSteps + 1) & 3;
            playClick(mc);
        } else if (key == GLFW.GLFW_KEY_TAB) {
            if (mc.options != null && mc.options.keyPlayerList != null) {
                mc.options.keyPlayerList.setDown(false);
            }
            mc.execute(() -> {
                if (activePreset != null) {
                    mc.setScreen(new StarfallWallPickerScreen());
                }
            });
        } else if (key == GLFW.GLFW_KEY_ESCAPE) {
            deactivate();
        } else if (key == GLFW.GLFW_KEY_RIGHT_BRACKET) {
            yOffset = Math.min(8, yOffset + 1);
            playClick(mc);
        } else if (key == GLFW.GLFW_KEY_LEFT_BRACKET) {
            yOffset = Math.max(-4, yOffset - 1);
            playClick(mc);
        }
    }

    private static void onMouseScroll(InputEvent.MouseScrollingEvent event) {
        if (activePreset == null) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || !StarfallRadialClient.isHoldingCommunicator(mc.player)) return;

        long win = mc.getWindow().getWindow();
        boolean shift = GLFW.glfwGetKey(win, GLFW.GLFW_KEY_LEFT_SHIFT) == GLFW.GLFW_PRESS
                || GLFW.glfwGetKey(win, GLFW.GLFW_KEY_RIGHT_SHIFT) == GLFW.GLFW_PRESS;
        boolean ctrl = GLFW.glfwGetKey(win, GLFW.GLFW_KEY_LEFT_CONTROL) == GLFW.GLFW_PRESS
                || GLFW.glfwGetKey(win, GLFW.GLFW_KEY_RIGHT_CONTROL) == GLFW.GLFW_PRESS;
        double delta = event.getScrollDeltaY();
        if (delta == 0.0) return;

        if (shift) {
            yOffset = Math.max(-4, Math.min(8, yOffset + (delta > 0 ? 1 : -1)));
            playClick(mc);
            event.setCanceled(true);
        } else if (ctrl) {
            airAimDist = Math.max(4, Math.min(20, airAimDist + (delta > 0 ? 1 : -1)));
            playClick(mc);
            event.setCanceled(true);
        }
    }

    private static void onInteraction(InputEvent.InteractionKeyMappingTriggered event) {
        if (activePreset == null) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || !StarfallRadialClient.isHoldingCommunicator(mc.player)) return;

        if (event.isUseItem()) {
            event.setCanceled(true);
            event.setSwingHand(true);
            BlockPos origin = computeTargetOrigin(mc);
            if (origin != null) {
                PacketDistributor.sendToServer(new PlaceHoloWallPayload(activePreset.id, origin, rotSteps));
            }
        } else if (event.isAttack()) {
            event.setCanceled(true);
            event.setSwingHand(false);
            deactivate();
        }
    }

    private static void playClick(Minecraft mc) {
        if (mc != null && mc.getSoundManager() != null) {
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.2F));
        }
    }
}
