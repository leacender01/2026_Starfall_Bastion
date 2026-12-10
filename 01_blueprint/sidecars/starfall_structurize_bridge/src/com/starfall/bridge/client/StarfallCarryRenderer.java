package com.starfall.bridge.client;

import com.crist.celestech.dron.DronCombate;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.math.Axis;
import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallHoloNetwork.SyncCarryStatePayload;
import com.starfall.bridge.StarfallLogisticsBridge;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.PlayerModel;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.block.BlockRenderDispatcher;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.Vec3;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.fml.event.lifecycle.FMLClientSetupEvent;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.client.event.RenderHandEvent;
import net.neoforged.neoforge.client.event.RenderLevelStageEvent;
import net.neoforged.neoforge.client.event.RenderLivingEvent;
import net.neoforged.neoforge.client.event.RenderPlayerEvent;
import net.neoforged.neoforge.common.NeoForge;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * M3 Client Visual Renderer:
 * 1. Native Two-Arm 3D Strategic Crate Carry (1st-person hands + crate block & 3rd-person outstretched arms + chest crate)
 * 2. Two-Arm / Shoulder Wounded Carry indicator & pose
 * 3. VTOL 18-22m Animated 3D Drones (4-rotor spin blades, Pitch/Roll tilt sync, searchlight beam & dive tracers)
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge", bus = EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public final class StarfallCarryRenderer {
    public record CarryVisualState(int carrierEntityId, int carriedEntityId, String carryKind, String crateItemId, long updatedAtMs) {
        boolean isCrate() {
            return "crate".equals(carryKind) && crateItemId != null && !crateItemId.isEmpty();
        }

        boolean isWounded() {
            return "wounded".equals(carryKind) && carriedEntityId >= 0;
        }
    }

    private static final Map<Integer, CarryVisualState> CARRY_STATES = new ConcurrentHashMap<>();
    private static volatile boolean initialized = false;

    private StarfallCarryRenderer() {
    }

    @SubscribeEvent
    public static void onClientSetup(FMLClientSetupEvent event) {
        event.enqueueWork(StarfallCarryRenderer::init);
    }

    public static void init() {
        if (initialized) return;
        initialized = true;
        StarfallHoloNetwork.registerCarryStateConsumer(StarfallCarryRenderer::onCarryStateSync);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCarryRenderer::onRenderHand);
        NeoForge.EVENT_BUS.addListener(StarfallCarryRenderer::onRenderPlayerPre);
        NeoForge.EVENT_BUS.addListener(StarfallCarryRenderer::onRenderPlayerPost);
        NeoForge.EVENT_BUS.addListener(StarfallCarryRenderer::onRenderLivingPost);
        NeoForge.EVENT_BUS.addListener(StarfallCarryRenderer::onRenderLevelStage);
        NeoForge.EVENT_BUS.addListener(StarfallCarryRenderer::onRenderGui);
        NeoForge.EVENT_BUS.addListener(StarfallCarryRenderer::onClientTick);
        NeoForge.EVENT_BUS.addListener(StarfallCarryRenderer::onLogout);
    }

    private static void onCarryStateSync(SyncCarryStatePayload payload) {
        if (payload == null) return;
        if (payload.carryKind() == null || payload.carryKind().isEmpty()) {
            CARRY_STATES.remove(payload.carrierEntityId());
            return;
        }
        CARRY_STATES.put(
                payload.carrierEntityId(),
                new CarryVisualState(
                        payload.carrierEntityId(),
                        payload.carriedEntityId(),
                        payload.carryKind(),
                        payload.crateItemId() == null ? "" : payload.crateItemId(),
                        System.currentTimeMillis()
                )
        );
    }

    public static CarryVisualState getCarryState(int entityId) {
        return CARRY_STATES.get(entityId);
    }

    public static boolean hasLocalCarry(Minecraft mc) {
        if (mc == null || mc.player == null) return false;
        CarryVisualState st = CARRY_STATES.get(mc.player.getId());
        return st != null && (st.isCrate() || st.isWounded());
    }

    private static BlockState resolveCrateBlockState(String crateItemId) {
        if (crateItemId != null && !crateItemId.isEmpty()) {
            ResourceLocation rl = ResourceLocation.tryParse(crateItemId);
            if (rl != null && BuiltInRegistries.BLOCK.containsKey(rl)) {
                Block b = BuiltInRegistries.BLOCK.get(rl);
                if (b != Blocks.AIR) return b.defaultBlockState();
            }
        }
        return Blocks.IRON_BLOCK.defaultBlockState();
    }

    private static void onLogout(ClientPlayerNetworkEvent.LoggingOut event) {
        CARRY_STATES.clear();
    }

    private static void onClientTick(ClientTickEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null) return;
        // Prune stale entries for vanished entities
        if ((mc.level.getGameTime() % 40L) == 0L && !CARRY_STATES.isEmpty()) {
            CARRY_STATES.entrySet().removeIf(e -> {
                Entity ent = mc.level.getEntity(e.getKey());
                return ent == null || !ent.isAlive();
            });
        }
        // Enhance Pitch/Roll tilt dynamics on airborne CelesTech VTOL drones
        for (Entity e : mc.level.entitiesForRendering()) {
            if (e instanceof DronCombate drone && drone.isAlive()) {
                Vec3 vel = drone.getDeltaMovement();
                double yawRad = Math.toRadians(drone.getYRot());
                double fwdX = -Math.sin(yawRad);
                double fwdZ = Math.cos(yawRad);
                double rightX = Math.cos(yawRad);
                double rightZ = Math.sin(yawRad);
                double fwdSpeed = vel.x * fwdX + vel.z * fwdZ;
                double latSpeed = vel.x * rightX + vel.z * rightZ;
                if (drone.visual != null) {
                    float targetPitch = (float) Mth.clamp(-fwdSpeed * 28.0, -18.0, 18.0);
                    float targetRoll = (float) Mth.clamp(latSpeed * 32.0, -22.0, 22.0);
                    drone.visual.cuerpoCabeceo = Mth.lerp(0.25f, drone.visual.cuerpoCabeceo, targetPitch);
                    drone.visual.cuerpoAlabeo = Mth.lerp(0.25f, drone.visual.cuerpoAlabeo, targetRoll);
                }
            }
        }
    }

    // ---------------------------------------------------------------------
    // 1st-Person Two-Arm Crate Carry
    // ---------------------------------------------------------------------

    private static void onRenderHand(RenderHandEvent event) {
        Minecraft mc = Minecraft.getInstance();
        AbstractClientPlayer player = mc.player;
        if (player == null) return;
        CarryVisualState st = CARRY_STATES.get(player.getId());
        if (st == null || !st.isCrate()) return;

        // Holster held weapon / item and render both arms cradling the 3D crate
        event.setCanceled(true);
        if (event.getHand() != InteractionHand.MAIN_HAND) {
            return;
        }

        if (!(mc.getEntityRenderDispatcher().getRenderer(player) instanceof PlayerRenderer playerRenderer)) {
            return;
        }

        PoseStack ps = event.getPoseStack();
        MultiBufferSource buf = event.getMultiBufferSource();
        int light = event.getPackedLight();
        float pt = event.getPartialTick();

        float walk = Mth.lerp(pt, player.walkDistO, player.walkDist);
        float speed = (float) Math.min(1.0, player.getDeltaMovement().horizontalDistance() * 4.5);
        float bobX = Mth.cos(walk * 3.2f) * 0.025f * speed;
        float bobY = Math.abs(Mth.sin(walk * 3.2f)) * 0.032f * speed;

        ps.pushPose();
        ps.translate(bobX, -0.44f - bobY, -0.78f);

        // Left arm cradling left side of crate
        ps.pushPose();
        ps.translate(-0.46f, -0.10f, 0.22f);
        ps.mulPose(Axis.XP.rotationDegrees(-62.0f));
        ps.mulPose(Axis.YP.rotationDegrees(18.0f));
        playerRenderer.renderLeftHand(ps, buf, light, player);
        ps.popPose();

        // Right arm cradling right side of crate
        ps.pushPose();
        ps.translate(0.46f, -0.10f, 0.22f);
        ps.mulPose(Axis.XP.rotationDegrees(-62.0f));
        ps.mulPose(Axis.YP.rotationDegrees(-18.0f));
        playerRenderer.renderRightHand(ps, buf, light, player);
        ps.popPose();

        // 3D Crate Block centered between both arms
        ps.pushPose();
        ps.translate(-0.26f, -0.02f, -0.26f);
        ps.scale(0.52f, 0.52f, 0.52f);
        BlockState crateState = resolveCrateBlockState(st.crateItemId());
        BlockRenderDispatcher brd = mc.getBlockRenderer();
        brd.renderSingleBlock(crateState, ps, buf, light, OverlayTexture.NO_OVERLAY);
        ps.popPose();

        ps.popPose();
    }

    // ---------------------------------------------------------------------
    // 3rd-Person Two-Arm Crate & Wounded Carry
    // ---------------------------------------------------------------------

    private static void onRenderPlayerPre(RenderPlayerEvent.Pre event) {
        Player pl = event.getEntity();
        CarryVisualState st = CARRY_STATES.get(pl.getId());
        if (st == null) return;
        PlayerModel<AbstractClientPlayer> model = event.getRenderer().getModel();
        if (st.isCrate()) {
            model.leftArmPose = HumanoidModel.ArmPose.CROSSBOW_HOLD;
            model.rightArmPose = HumanoidModel.ArmPose.CROSSBOW_HOLD;
        } else if (st.isWounded()) {
            model.rightArmPose = HumanoidModel.ArmPose.ITEM;
            model.leftArmPose = HumanoidModel.ArmPose.BOW_AND_ARROW;
        }
    }

    private static void onRenderPlayerPost(RenderPlayerEvent.Post event) {
        Player pl = event.getEntity();
        CarryVisualState st = CARRY_STATES.get(pl.getId());
        if (st == null || !st.isCrate()) return;

        Minecraft mc = Minecraft.getInstance();
        PoseStack ps = event.getPoseStack();
        MultiBufferSource buf = event.getMultiBufferSource();
        int light = event.getPackedLight();
        float pt = event.getPartialTick();

        float bodyYaw = Mth.rotLerp(pt, pl.yBodyRotO, pl.yBodyRot);
        double rad = Math.toRadians(bodyYaw);
        double fwdX = -Math.sin(rad) * 0.52;
        double fwdZ = Math.cos(rad) * 0.52;

        ps.pushPose();
        ps.translate(fwdX, 0.96, fwdZ);
        ps.mulPose(Axis.YP.rotationDegrees(-bodyYaw));
        ps.translate(-0.27f, -0.22f, -0.27f);
        ps.scale(0.54f, 0.54f, 0.54f);
        BlockState crateState = resolveCrateBlockState(st.crateItemId());
        mc.getBlockRenderer().renderSingleBlock(crateState, ps, buf, light, OverlayTexture.NO_OVERLAY);
        ps.popPose();
    }

    // ---------------------------------------------------------------------
    // VTOL 18-22m Animated 3D Drones (4-Rotor Spin + Searchlight + Dive Tracers)
    // ---------------------------------------------------------------------

    private static void onRenderLivingPost(RenderLivingEvent.Post<?, ?> event) {
        Entity ent = event.getEntity();
        if (!(ent instanceof DronCombate drone) || !drone.isAlive()) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null) return;

        PoseStack ps = event.getPoseStack();
        MultiBufferSource buf = event.getMultiBufferSource();
        float pt = event.getPartialTick();

        float spinAngle = ((drone.tickCount + pt) * 38.0f) % 360.0f;
        float pitchDeg = drone.visual != null ? drone.visual.cuerpoCabeceo : 0.0f;
        float rollDeg = drone.visual != null ? drone.visual.cuerpoAlabeo : 0.0f;

        // 4-Rotor Spinning Blades Overlay (high-speed quadrotor arcs at 4 corners)
        ps.pushPose();
        ps.translate(0.0, 0.36, 0.0);
        ps.mulPose(Axis.YP.rotationDegrees(-Mth.rotLerp(pt, drone.yBodyRotO, drone.yBodyRot)));
        ps.mulPose(Axis.XP.rotationDegrees(pitchDeg));
        ps.mulPose(Axis.ZP.rotationDegrees(rollDeg));

        VertexConsumer lineVc = buf.getBuffer(RenderType.lines());
        float[][] rotorOffsets = {
                {-0.42f, 0.05f, -0.42f},
                {0.42f, 0.05f, -0.42f},
                {-0.42f, 0.05f, 0.42f},
                {0.42f, 0.05f, 0.42f}
        };
        for (int i = 0; i < rotorOffsets.length; i++) {
            float[] off = rotorOffsets[i];
            float dir = (i == 0 || i == 3) ? 1.0f : -1.0f;
            ps.pushPose();
            ps.translate(off[0], off[1], off[2]);
            ps.mulPose(Axis.YP.rotationDegrees(spinAngle * dir));
            PoseStack.Pose pose = ps.last();
            // Crossed rotor blades
            lineVc.addVertex(pose, -0.26f, 0.0f, 0.0f).setColor(0.78f, 0.94f, 1.0f, 0.90f).setNormal(pose, 0.0f, 1.0f, 0.0f);
            lineVc.addVertex(pose, 0.26f, 0.0f, 0.0f).setColor(0.78f, 0.94f, 1.0f, 0.90f).setNormal(pose, 0.0f, 1.0f, 0.0f);
            lineVc.addVertex(pose, 0.0f, 0.0f, -0.26f).setColor(0.78f, 0.94f, 1.0f, 0.90f).setNormal(pose, 0.0f, 1.0f, 0.0f);
            lineVc.addVertex(pose, 0.0f, 0.0f, 0.26f).setColor(0.78f, 0.94f, 1.0f, 0.90f).setNormal(pose, 0.0f, 1.0f, 0.0f);
            ps.popPose();
        }
        ps.popPose();
    }

    private static void onRenderLevelStage(RenderLevelStageEvent event) {
        if (event.getStage() != RenderLevelStageEvent.Stage.AFTER_TRANSLUCENT_BLOCKS) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null || mc.player == null) return;

        Vec3 cam = event.getCamera().getPosition();
        PoseStack ps = event.getPoseStack();
        MultiBufferSource.BufferSource buf = mc.renderBuffers().bufferSource();
        float pt = event.getPartialTick().getGameTimeDeltaPartialTick(true);

        boolean anyBeam = false;
        ps.pushPose();
        ps.translate(-cam.x, -cam.y, -cam.z);

        VertexConsumer fillVc = buf.getBuffer(RenderType.debugFilledBox());
        VertexConsumer lineVc = buf.getBuffer(RenderType.lines());

        for (Entity e : mc.level.entitiesForRendering()) {
            if (!(e instanceof DronCombate drone) || !drone.isAlive()) continue;
            double dx = Mth.lerp(pt, drone.xo, drone.getX());
            double dy = Mth.lerp(pt, drone.yo, drone.getY());
            double dz = Mth.lerp(pt, drone.zo, drone.getZ());
            int groundY = mc.level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, (int) Math.floor(dx), (int) Math.floor(dz));
            if (dy <= groundY + 3.0) continue;
            anyBeam = true;

            double yawRad = Math.toRadians(Mth.rotLerp(pt, drone.yBodyRotO, drone.yBodyRot));
            double scanX = dx - Math.sin(yawRad) * 4.5;
            double scanZ = dz + Math.cos(yawRad) * 4.5;
            double scanY = Math.max(groundY + 0.1, dy - 18.0);

            // Belly Searchlight Cone (subtle translucent cyan/amber beam)
            PoseStack.Pose pose = ps.last();
            lineVc.addVertex(pose, (float) dx, (float) (dy - 0.15), (float) dz).setColor(0.45f, 0.92f, 1.0f, 0.42f).setNormal(pose, 0f, -1f, 0f);
            lineVc.addVertex(pose, (float) scanX, (float) scanY, (float) scanZ).setColor(0.45f, 0.92f, 1.0f, 0.08f).setNormal(pose, 0f, -1f, 0f);

            LevelRenderer.addChainedFilledBoxVertices(
                    ps, fillVc,
                    scanX - 1.1, scanY, scanZ - 1.1,
                    scanX + 1.1, scanY + 0.12, scanZ + 1.1,
                    0.35f, 0.88f, 1.0f, 0.16f
            );

            // Dive Tracers when descending or firing
            boolean firing = drone.visual != null && drone.visual.pulsoDisparo(pt) > 0.05f;
            boolean diving = drone.getDeltaMovement().y < -0.07;
            if (firing || diving) {
                double aimX = dx - Math.sin(yawRad) * 14.0;
                double aimY = Math.max(groundY + 0.5, dy - 12.0);
                double aimZ = dz + Math.cos(yawRad) * 14.0;
                lineVc.addVertex(pose, (float) (dx - 0.35), (float) (dy - 0.1), (float) dz).setColor(1.0f, 0.76f, 0.22f, 0.85f).setNormal(pose, 0f, -1f, 0f);
                lineVc.addVertex(pose, (float) aimX, (float) aimY, (float) aimZ).setColor(1.0f, 0.42f, 0.12f, 0.25f).setNormal(pose, 0f, -1f, 0f);
                lineVc.addVertex(pose, (float) (dx + 0.35), (float) (dy - 0.1), (float) dz).setColor(1.0f, 0.76f, 0.22f, 0.85f).setNormal(pose, 0f, -1f, 0f);
                lineVc.addVertex(pose, (float) aimX, (float) aimY, (float) aimZ).setColor(1.0f, 0.42f, 0.12f, 0.25f).setNormal(pose, 0f, -1f, 0f);
            }
        }

        ps.popPose();
        if (anyBeam) {
            buf.endBatch(RenderType.debugFilledBox());
            buf.endBatch(RenderType.lines());
        }
    }

    // ---------------------------------------------------------------------
    // Carry Status HUD Pill (zh-TW)
    // ---------------------------------------------------------------------

    private static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || mc.options == null || mc.options.hideGui) return;
        CarryVisualState st = CARRY_STATES.get(mc.player.getId());
        if (st == null) return;

        String msg;
        int accent;
        if (st.isCrate()) {
            String cname = StarfallLogisticsBridge.crateDisplayNameZh(st.crateItemId());
            msg = StarfallUiContent.fmt("shops_and_terminals.carry_crate_fmt", "§6§l[雙手搬運中] §f{0} §7｜ §a右鍵卡車裝車 §7/ §e潛行右鍵放下", cname);
            accent = StarfallCelesTheme.COPPER;
        } else if (st.isWounded()) {
            msg = StarfallUiContent.text("shops_and_terminals.carry_soldier", "§e§l[肩扛救援中] §f護送傷兵回掩體 §7｜ §a潛行右鍵放下急救");
            accent = StarfallCelesTheme.AMBER;
        } else {
            return;
        }

        GuiGraphics gg = event.getGuiGraphics();
        int sw = mc.getWindow().getGuiScaledWidth();
        int sh = mc.getWindow().getGuiScaledHeight();
        int rawTextW = mc.font.width(msg);
        int desiredW = Math.max(200, rawTextW + 20);
        int bottomY = StarfallHudClient.getCarryBannerBottomY(mc, sh);
        int y = bottomY - 18;
        int[] bounds = StarfallHudClient.computeBottomCenterBounds(sw, y, desiredW);
        int x = bounds[0];
        int w = bounds[1];
        float centerX = x + w * 0.5F;
        StarfallCelesTheme.drawHudBox(gg, x, y, w, 18, accent);
        float ts = (rawTextW + 20 > w) ? Math.max(0.62F, (float) (w - 14) / (float) Math.max(1, rawTextW)) : 1.0F;
        String drawMsg = StarfallHudClient.trimToWidth(mc.font, msg, Math.max(40, Math.round((w - 12) / ts)));
        if (ts < 0.99F) {
            gg.pose().pushPose();
            gg.pose().scale(ts, ts, 1.0F);
            gg.drawCenteredString(mc.font, drawMsg, Math.round(centerX / ts), Math.round((y + 5) / ts), StarfallCelesTheme.TEXT_BRIGHT);
            gg.pose().popPose();
        } else {
            gg.drawCenteredString(mc.font, drawMsg, Math.round(centerX), y + 5, StarfallCelesTheme.TEXT_BRIGHT);
        }
    }
}
