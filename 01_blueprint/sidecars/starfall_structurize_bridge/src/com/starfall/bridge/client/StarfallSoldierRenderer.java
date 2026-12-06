package com.starfall.bridge.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.starfall.bridge.StarfallHoloNetwork;
import com.tacz.guns.api.entity.IGunOperator;
import com.tacz.guns.api.item.IGun;
import de.markusbordihn.easynpc.client.renderer.entity.standard.PlayerRenderer;
import de.markusbordihn.easynpc.entity.ModEntityType;
import de.markusbordihn.easynpc.entity.ModNPCEntityType;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.PlayerModel;
import net.minecraft.client.model.geom.ModelLayers;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.layers.ItemInHandLayer;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.PathfinderMob;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.fml.event.lifecycle.FMLClientSetupEvent;
import net.neoforged.neoforge.client.event.EntityRenderersEvent;
import net.neoforged.neoforge.common.extensions.IEntityExtension;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * M5 Tactical Soldier Renderer.
 * - Registers after EasyNPCClient (LOWEST priority) on HUMANOID / HUMANOID_SLIM.
 * - Preserves sb_officer_npc static skins via super.getTextureLocation(entity).
 * - Drives TaCZ/SBW 3D gun poses via vanilla ItemInHandLayer + IGunOperator aim progress
 *   + post-setupAnim pose re-application (PATROL, AIMING, CROUCH_COVER, FIRING, RELOADING, REVIVING, SALUTE, WORKING).
 * - Renders 1.5s Spotter laser beam & 2.5s blinking grenade telegraph.
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT, bus = EventBusSubscriber.Bus.MOD)
public class StarfallSoldierRenderer extends PlayerRenderer<PathfinderMob> {
    private static final long VISUAL_TTL_MS = 3500L;
    private static final long LASER_DURATION_MS = 1500L;
    private static final Map<Integer, VisualStateEntry> VISUAL_STATES = new ConcurrentHashMap<>();

    private record VisualStateEntry(StarfallHoloNetwork.SyncNpcVisualStatePayload payload, long updatedAtMs) {
    }

    public StarfallSoldierRenderer(EntityRendererProvider.Context ctx, boolean slim) {
        super(ctx, slim);
        this.model = new StarfallSoldierModel(
                ctx.bakeLayer(slim ? ModelLayers.PLAYER_SLIM : ModelLayers.PLAYER),
                slim
        );
        if (this.layers.stream().noneMatch(l -> l instanceof ItemInHandLayer<?, ?>)) {
            this.addLayer(new ItemInHandLayer<>(this, ctx.getItemInHandRenderer()));
        }
    }

    @SubscribeEvent
    public static void onClientSetup(FMLClientSetupEvent event) {
        StarfallHoloNetwork.registerNpcVisualStateConsumer(StarfallSoldierRenderer::onVisualState);
    }

    @SuppressWarnings("unchecked")
    @SubscribeEvent(priority = EventPriority.LOWEST)
    public static void onRegisterRenderers(EntityRenderersEvent.RegisterRenderers event) {
        EntityType<PathfinderMob> humanoid = (EntityType<PathfinderMob>) (EntityType<?>) ModEntityType.getEntityType(ModNPCEntityType.HUMANOID);
        EntityType<PathfinderMob> humanoidSlim = (EntityType<PathfinderMob>) (EntityType<?>) ModEntityType.getEntityType(ModNPCEntityType.HUMANOID_SLIM);
        if (humanoid != null) {
            event.registerEntityRenderer(humanoid, ctx -> new StarfallSoldierRenderer(ctx, false));
        }
        if (humanoidSlim != null) {
            event.registerEntityRenderer(humanoidSlim, ctx -> new StarfallSoldierRenderer(ctx, true));
        }
    }

    private static void onVisualState(StarfallHoloNetwork.SyncNpcVisualStatePayload payload) {
        if (payload == null) return;
        VISUAL_STATES.put(payload.entityId(), new VisualStateEntry(payload, System.currentTimeMillis()));
    }

    public static StarfallHoloNetwork.SyncNpcVisualStatePayload getActiveVisualState(int entityId) {
        VisualStateEntry entry = VISUAL_STATES.get(entityId);
        if (entry == null) return null;
        if (System.currentTimeMillis() - entry.updatedAtMs() > VISUAL_TTL_MS) {
            VISUAL_STATES.remove(entityId);
            return null;
        }
        return entry.payload();
    }

    @Override
    public ResourceLocation getTextureLocation(PathfinderMob entity) {
        return super.getTextureLocation(entity);
    }

    @Override
    public void render(PathfinderMob entity, float entityYaw, float partialTick, PoseStack poseStack,
                       MultiBufferSource bufferSource, int packedLight) {
        super.render(entity, entityYaw, partialTick, poseStack, bufferSource, packedLight);

        VisualStateEntry entry = VISUAL_STATES.get(entity.getId());
        if (entry == null) return;
        long ageMs = System.currentTimeMillis() - entry.updatedAtMs();
        if (ageMs > VISUAL_TTL_MS) {
            VISUAL_STATES.remove(entity.getId());
            return;
        }
        StarfallHoloNetwork.SyncNpcVisualStatePayload st = entry.payload();

        double ex = Mth.lerp(partialTick, entity.xo, entity.getX());
        double ey = Mth.lerp(partialTick, entity.yo, entity.getY());
        double ez = Mth.lerp(partialTick, entity.zo, entity.getZ());

        if (st.hasLaser() && ageMs <= LASER_DURATION_MS) {
            renderSpotterLaser(poseStack, bufferSource,
                    0.0F, entity.getEyeHeight() - 0.14F, 0.0F,
                    (float) (st.laserX() - ex),
                    (float) (st.laserY() - ey),
                    (float) (st.laserZ() - ez));
        }

        if (st.hasGrenade() && st.grenadeWarnTicks() > 0) {
            renderBlinkingGrenade(poseStack, bufferSource,
                    (float) (st.grenadeX() - ex),
                    (float) (st.grenadeY() - ey) + 0.15F,
                    (float) (st.grenadeZ() - ez),
                    entity.tickCount);
        }
    }

    private static void renderSpotterLaser(PoseStack poseStack, MultiBufferSource bufferSource,
                                           float x0, float y0, float z0,
                                           float x1, float y1, float z1) {
        VertexConsumer vc = bufferSource.getBuffer(RenderType.lines());
        PoseStack.Pose pose = poseStack.last();
        float dx = x1 - x0;
        float dy = y1 - y0;
        float dz = z1 - z0;
        float len = Mth.sqrt(dx * dx + dy * dy + dz * dz);
        float nx = len > 0.001F ? dx / len : 0.0F;
        float ny = len > 0.001F ? dy / len : 1.0F;
        float nz = len > 0.001F ? dz / len : 0.0F;
        vc.addVertex(pose, x0, y0, z0).setColor(255, 64, 48, 220).setNormal(pose, nx, ny, nz);
        vc.addVertex(pose, x1, y1, z1).setColor(255, 190, 64, 240).setNormal(pose, nx, ny, nz);
    }

    private static void renderBlinkingGrenade(PoseStack poseStack, MultiBufferSource bufferSource,
                                              float gx, float gy, float gz, int tickCount) {
        boolean flash = ((tickCount / 3) % 2) == 0;
        int r = 255;
        int g = flash ? 40 : 210;
        int b = flash ? 40 : 60;
        float rad = flash ? 0.36F : 0.24F;
        VertexConsumer vc = bufferSource.getBuffer(RenderType.lines());
        PoseStack.Pose pose = poseStack.last();
        drawCrossAxis(vc, pose, gx, gy, gz, rad, r, g, b, 255);
    }

    private static void drawCrossAxis(VertexConsumer vc, PoseStack.Pose pose,
                                      float cx, float cy, float cz, float rad,
                                      int r, int g, int b, int a) {
        vc.addVertex(pose, cx - rad, cy, cz).setColor(r, g, b, a).setNormal(pose, 1, 0, 0);
        vc.addVertex(pose, cx + rad, cy, cz).setColor(r, g, b, a).setNormal(pose, 1, 0, 0);
        vc.addVertex(pose, cx, cy - rad, cz).setColor(r, g, b, a).setNormal(pose, 0, 1, 0);
        vc.addVertex(pose, cx, cy + rad, cz).setColor(r, g, b, a).setNormal(pose, 0, 1, 0);
        vc.addVertex(pose, cx, cy, cz - rad).setColor(r, g, b, a).setNormal(pose, 0, 0, 1);
        vc.addVertex(pose, cx, cy, cz + rad).setColor(r, g, b, a).setNormal(pose, 0, 0, 1);
    }

    private static final class StarfallSoldierModel extends PlayerModel<PathfinderMob> {
        StarfallSoldierModel(ModelPart root, boolean slim) {
            super(root, slim);
        }

        @Override
        public void setupAnim(PathfinderMob entity, float limbSwing, float limbSwingAmount,
                              float ageInTicks, float netHeadYaw, float headPitch) {
            String pose = resolvePose(entity);
            boolean holdingGun = false;
            float aimProgress = 0.0F;
            try {
                holdingGun = IGun.mainhandHoldGun(entity);
                IGunOperator op = IGunOperator.fromLivingEntity(entity);
                if (op != null) {
                    aimProgress = op.getSynAimingProgress();
                    if (op.getSynIsAiming() && "PATROL".equals(pose)) {
                        pose = "AIMING";
                    }
                }
            } catch (Throwable ignored) {
            }

            if (holdingGun) {
                this.rightArmPose = ("AIMING".equals(pose) || "FIRING".equals(pose) || aimProgress > 0.35F)
                        ? HumanoidModel.ArmPose.BOW_AND_ARROW
                        : HumanoidModel.ArmPose.CROSSBOW_HOLD;
            }

            super.setupAnim(entity, limbSwing, limbSwingAmount, ageInTicks, netHeadYaw, headPitch);

            float headPitchRad = headPitch * Mth.DEG_TO_RAD;
            float headYawRad = this.head.yRot;

            switch (pose) {
                case "AIMING" -> {
                    this.rightArm.xRot = -Mth.HALF_PI + headPitchRad;
                    this.rightArm.yRot = headYawRad - 0.08F;
                    this.leftArm.xRot = -Mth.HALF_PI + headPitchRad - 0.08F;
                    this.leftArm.yRot = headYawRad + 0.56F;
                }
                case "FIRING" -> {
                    float kick = Mth.sin(ageInTicks * 2.2F) * 0.08F;
                    this.rightArm.xRot = -Mth.HALF_PI + headPitchRad - Math.abs(kick);
                    this.rightArm.yRot = headYawRad - 0.06F;
                    this.leftArm.xRot = -Mth.HALF_PI + headPitchRad - 0.08F - Math.abs(kick) * 0.6F;
                    this.leftArm.yRot = headYawRad + 0.54F;
                }
                case "CROUCH_COVER" -> {
                    this.body.xRot = 0.35F;
                    this.rightLeg.xRot = -0.45F;
                    this.leftLeg.xRot = -0.35F;
                    this.rightArm.xRot = -1.15F + headPitchRad * 0.5F;
                    this.rightArm.yRot = headYawRad - 0.1F;
                    this.leftArm.xRot = -1.2F + headPitchRad * 0.5F;
                    this.leftArm.yRot = headYawRad + 0.5F;
                }
                case "RELOADING" -> {
                    float magPulse = Mth.sin(ageInTicks * 0.55F) * 0.22F;
                    this.rightArm.xRot = -1.05F;
                    this.rightArm.yRot = -0.25F;
                    this.leftArm.xRot = -1.22F + magPulse;
                    this.leftArm.yRot = 0.62F;
                }
                case "REVIVING" -> {
                    float work = Mth.sin(ageInTicks * 0.45F) * 0.14F;
                    this.body.xRot = 0.52F;
                    this.rightArm.xRot = -0.95F + work;
                    this.leftArm.xRot = -0.95F - work;
                    this.rightArm.yRot = -0.15F;
                    this.leftArm.yRot = 0.15F;
                }
                case "SALUTE" -> {
                    this.rightArm.xRot = -2.05F;
                    this.rightArm.yRot = -0.35F;
                    this.rightArm.zRot = -0.38F;
                    this.leftArm.xRot = 0.04F;
                    this.leftArm.yRot = 0.0F;
                    this.leftArm.zRot = 0.05F;
                }
                case "WORKING" -> {
                    float weld = Mth.sin(ageInTicks * 0.38F) * 0.2F;
                    this.rightArm.xRot = -0.95F + weld;
                    this.leftArm.xRot = -0.72F - weld * 0.5F;
                    this.rightArm.yRot = -0.18F;
                    this.leftArm.yRot = 0.35F;
                }
                case "PATROL" -> {
                    if (holdingGun) {
                        this.rightArm.xRot = -0.78F;
                        this.rightArm.yRot = -0.14F;
                        this.leftArm.xRot = -0.88F;
                        this.leftArm.yRot = 0.48F;
                    }
                }
                default -> {
                }
            }
            this.rightSleeve.copyFrom(this.rightArm);
            this.leftSleeve.copyFrom(this.leftArm);
            this.jacket.copyFrom(this.body);
        }

        private static String resolvePose(PathfinderMob entity) {
            StarfallHoloNetwork.SyncNpcVisualStatePayload st = getActiveVisualState(entity.getId());
            if (st != null && st.poseState() != null && !st.poseState().isEmpty()) {
                return st.poseState().toUpperCase();
            }
            var pdata = ((IEntityExtension) (Object) entity).getPersistentData();
            String tagPose = pdata.getString("sb_pose");
            if (!tagPose.isEmpty()) {
                return tagPose.toUpperCase();
            }
            if (pdata.getBoolean("sb_officer_npc")) {
                return "PATROL";
            }
            return "PATROL";
        }
    }
}
