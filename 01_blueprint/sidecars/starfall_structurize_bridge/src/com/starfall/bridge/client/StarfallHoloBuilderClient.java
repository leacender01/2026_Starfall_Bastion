package com.starfall.bridge.client;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.blaze3d.platform.InputConstants;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.starfall.bridge.StarfallHoloNetwork.GhostEntry;
import com.starfall.bridge.StarfallHoloNetwork.HoloSpurActionPayload;
import com.starfall.bridge.StarfallHoloNetwork.PlaceHoloWallPayload;
import com.starfall.bridge.StarfallHoloNetwork.SyncCorridorTelemetryPayload;
import com.starfall.bridge.StarfallHoloNetwork.SyncDamagedGhostsPayload;
import com.starfall.bridge.StarfallHoloNetwork.SyncHoloSpursPayload;
import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallWallPresets;
import com.starfall.bridge.StarfallWallPresets.BlockPlacement;
import com.starfall.bridge.StarfallWallPresets.WallPreset;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.block.BlockRenderDispatcher;
import net.minecraft.client.renderer.block.ModelBlockRenderer;
import net.minecraft.client.renderer.block.model.BakedQuad;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.client.resources.model.BakedModel;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.fml.event.lifecycle.FMLClientSetupEvent;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.InputEvent;
import net.neoforged.neoforge.client.event.RenderGuiEvent;
import net.neoforged.neoforge.client.event.RenderGuiLayerEvent;
import net.neoforged.neoforge.client.event.RenderLevelStageEvent;
import net.neoforged.neoforge.client.event.ScreenEvent;
import net.neoforged.neoforge.client.gui.VanillaGuiLayers;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.List;

@EventBusSubscriber(modid = "starfall_structurize_bridge", bus = EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public final class StarfallHoloBuilderClient {
    private static final class DamagedGhost {
        final BlockPos pos;
        final BlockState state;

        DamagedGhost(BlockPos pos, BlockState state) {
            this.pos = pos;
            this.state = state;
        }
    }

    /** Translucent vertex proxy rendering actual 3D block models as semi-transparent holograms. */
    private static final class GhostAlphaVertexConsumer implements VertexConsumer {
        private final VertexConsumer delegate;
        private final float tintR;
        private final float tintG;
        private final float tintB;
        private final float alphaMult;

        GhostAlphaVertexConsumer(VertexConsumer delegate, float tintR, float tintG, float tintB, float alphaMult) {
            this.delegate = delegate;
            this.tintR = tintR;
            this.tintG = tintG;
            this.tintB = tintB;
            this.alphaMult = alphaMult;
        }

        private int modRgb(int c, float m) {
            return Math.max(0, Math.min(255, Math.round(c * m)));
        }

        private int modPackedColor(int argb) {
            int a = modRgb((argb >>> 24) & 0xFF, alphaMult);
            int r = modRgb((argb >>> 16) & 0xFF, tintR);
            int g = modRgb((argb >>> 8) & 0xFF, tintG);
            int b = modRgb(argb & 0xFF, tintB);
            return (a << 24) | (r << 16) | (g << 8) | b;
        }

        @Override
        public VertexConsumer addVertex(float x, float y, float z) {
            delegate.addVertex(x, y, z);
            return this;
        }

        @Override
        public VertexConsumer setColor(int r, int g, int b, int a) {
            delegate.setColor(modRgb(r, tintR), modRgb(g, tintG), modRgb(b, tintB), modRgb(a, alphaMult));
            return this;
        }

        @Override
        public VertexConsumer setUv(float u, float v) {
            delegate.setUv(u, v);
            return this;
        }

        @Override
        public VertexConsumer setUv1(int u, int v) {
            delegate.setUv1(u, v);
            return this;
        }

        @Override
        public VertexConsumer setUv2(int u, int v) {
            delegate.setUv2(u, v);
            return this;
        }

        @Override
        public VertexConsumer setNormal(float x, float y, float z) {
            delegate.setNormal(x, y, z);
            return this;
        }

        @Override
        public void addVertex(float x, float y, float z, int color, float u, float v, int packedOverlay, int packedLight, float nx, float ny, float nz) {
            delegate.addVertex(x, y, z, modPackedColor(color), u, v, packedOverlay, packedLight, nx, ny, nz);
        }

        @Override
        public void putBulkData(PoseStack.Pose pose, BakedQuad quad, float r, float g, float b, float a, int packedLight, int packedOverlay) {
            delegate.putBulkData(pose, quad, r * tintR, g * tintG, b * tintB, a * alphaMult, packedLight, packedOverlay);
        }

        @Override
        public void putBulkData(PoseStack.Pose pose, BakedQuad quad, float[] brightness, float r, float g, float b, float a, int[] lightmap, int packedOverlay, boolean readAlpha) {
            delegate.putBulkData(pose, quad, brightness, r * tintR, g * tintG, b * tintB, a * alphaMult, lightmap, packedOverlay, true);
        }
    }

    private static boolean initialized = false;
    private static boolean keybindSanitized = false;
    private static WallPreset activePreset = null;
    private static int rotSteps = 0;
    private static int yOffset = 0;
    private static int airAimDist = 8;

    private static volatile List<DamagedGhost> damagedGhosts = List.of();
    private static volatile long damagedEstimatedCost = 0L;
    private static volatile long damagedExpiresAtMs = 0L;

    private static volatile double corridorDist = 0.0;
    private static volatile boolean inCorridor = true;
    private static volatile int corridorSafeLimit = 180;
    private static volatile int activeConvoyHalted = 0;
    private static volatile int aaThreatDist = -1;

    // Create-style Holo Spur Mode state
    private static boolean holoSpurMode = false;
    private static BlockPos spurStartPos = null;
    private static float spurStartYaw = 0.0f;
    private static BlockPos spurLastEndPos = null;
    private static long lastSpurValidateMs = 0L;
    private static volatile String spurPreviewStatus = "NONE";
    private static volatile String spurErrorZh = "";
    private static volatile float spurLengthMeters = 0.0f;
    private static volatile int spurAlloyCost = 0;
    private static volatile List<BlockPos> spurServerGhosts = List.of();
    private static volatile List<BlockPos> spurUnfinishedGhosts = List.of();

    private StarfallHoloBuilderClient() {
    }

    @SubscribeEvent
    public static void onClientSetup(FMLClientSetupEvent event) {
        init();
    }

    public static void init() {
        if (initialized) return;
        initialized = true;
        StarfallHoloNetwork.setClientDamagedConsumer(StarfallHoloBuilderClient::applyDamagedGhosts);
        StarfallHoloNetwork.registerCorridorTelemetryConsumer(StarfallHoloBuilderClient::applyCorridorTelemetry);
        StarfallHoloNetwork.registerHoloSpursConsumer(StarfallHoloBuilderClient::applyHoloSpursSync);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onRenderLevel);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onRenderGui);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onRenderGuiLayer);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallHoloBuilderClient::onKeyInput);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onMouseScroll);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onInteraction);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onClientTick);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onScreenOpening);
        NeoForge.EVENT_BUS.addListener(StarfallHoloBuilderClient::onLogout);
    }

    public static void applyCorridorTelemetry(SyncCorridorTelemetryPayload payload) {
        if (payload == null) return;
        corridorDist = Double.isFinite(payload.corridorDist()) ? Math.max(0.0, payload.corridorDist()) : 0.0;
        inCorridor = payload.inCorridor();
        corridorSafeLimit = payload.safeLimit() > 0 ? payload.safeLimit() : 180;
        activeConvoyHalted = Math.max(0, payload.activeConvoyHalted());
        aaThreatDist = payload.aaThreatDist();
    }

    public static double getCorridorDist() {
        return corridorDist;
    }

    public static boolean isInCorridor() {
        return inCorridor;
    }

    public static int getCorridorSafeLimit() {
        return corridorSafeLimit;
    }

    public static int getActiveConvoyHalted() {
        return activeConvoyHalted;
    }

    public static int getAaThreatDist() {
        return aaThreatDist;
    }

    public static boolean isActive() {
        return activePreset != null || holoSpurMode;
    }

    public static boolean isHoloSpurMode() {
        return holoSpurMode;
    }

    public static void toggleHoloSpurMode() {
        if (holoSpurMode) {
            deactivateHoloSpurMode();
        } else {
            activateHoloSpurMode();
        }
    }

    public static void activateHoloSpurMode() {
        activePreset = null;
        holoSpurMode = true;
        spurStartPos = null;
        spurLastEndPos = null;
        spurPreviewStatus = "NONE";
        spurErrorZh = "";
        spurLengthMeters = 0.0f;
        spurAlloyCost = 0;
        spurServerGhosts = List.of();
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null) {
            mc.player.displayClientMessage(Component.literal(
                    "§b[全息戰術支線] §f請瞄準系統道路或支線端點 (6m 內自動切線吸附) §e[右鍵]鎖定起點 → 拖曳終點 → [右鍵]鋪設 0% 骨架"), true);
        }
    }

    public static void deactivateHoloSpurMode() {
        if (holoSpurMode || spurStartPos != null) {
            holoSpurMode = false;
            spurStartPos = null;
            spurLastEndPos = null;
            spurPreviewStatus = "NONE";
            spurErrorZh = "";
            spurLengthMeters = 0.0f;
            spurAlloyCost = 0;
            spurServerGhosts = List.of();
            Minecraft mc = Minecraft.getInstance();
            if (mc.player != null) {
                if (mc.getConnection() != null) {
                    PacketDistributor.sendToServer(new HoloSpurActionPayload("cancel_spur", 0, 0, 0, 0, 0, 0, 0.0f));
                }
                mc.player.displayClientMessage(Component.literal("§7[全息戰術支線] 已退出支線設計模式。"), true);
            }
        }
    }

    public static void applyHoloSpursSync(SyncHoloSpursPayload payload) {
        if (payload == null) return;
        spurPreviewStatus = payload.previewStatus() == null ? "NONE" : payload.previewStatus();
        spurErrorZh = payload.errorZh() == null ? "" : payload.errorZh();
        spurLengthMeters = payload.lengthMeters();
        spurAlloyCost = Math.max(0, payload.alloyCost());
        spurServerGhosts = payload.ghostPositions() == null ? List.of() : List.copyOf(payload.ghostPositions());

        List<BlockPos> unfinished = new ArrayList<>();
        String sJson = payload.spursJson();
        if (sJson != null && !sJson.isEmpty() && sJson.startsWith("[")) {
            try {
                JsonArray arr = JsonParser.parseString(sJson).getAsJsonArray();
                for (JsonElement el : arr) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject sp = el.getAsJsonObject();
                    int prog = sp.has("progress") ? sp.get("progress").getAsInt() : 100;
                    if (prog >= 100) continue;
                    if (sp.has("blocks") && sp.get("blocks").isJsonArray()) {
                        for (JsonElement bel : sp.getAsJsonArray("blocks")) {
                            if (bel != null && bel.isJsonObject()) {
                                JsonObject b = bel.getAsJsonObject();
                                if (b.has("x") && b.has("y") && b.has("z")) {
                                    unfinished.add(new BlockPos(b.get("x").getAsInt(), b.get("y").getAsInt(), b.get("z").getAsInt()));
                                }
                            }
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        spurUnfinishedGhosts = List.copyOf(unfinished);
    }

    public static boolean hasDamagedGhosts() {
        return damagedGhosts != null && !damagedGhosts.isEmpty();
    }

    public static void applyDamagedGhosts(SyncDamagedGhostsPayload payload) {
        if (payload == null || payload.entries() == null || payload.entries().isEmpty()) {
            damagedGhosts = List.of();
            damagedEstimatedCost = 0L;
            damagedExpiresAtMs = 0L;
            return;
        }
        List<DamagedGhost> parsed = new ArrayList<>(payload.entries().size());
        for (int i = 0; i < payload.entries().size(); i++) {
            GhostEntry ge = payload.entries().get(i);
            if (ge == null || ge.pos() == null) continue;
            BlockState st = parseGhostBlockSpec(ge.blockSpec());
            parsed.add(new DamagedGhost(ge.pos(), st));
        }
        damagedGhosts = List.copyOf(parsed);
        damagedEstimatedCost = Math.max(0L, payload.estimatedCopperCost());
        damagedExpiresAtMs = System.currentTimeMillis() + 90_000L;
    }

    private static BlockState parseGhostBlockSpec(String spec) {
        if (spec == null || spec.isEmpty()) {
            return Blocks.POLISHED_DEEPSLATE.defaultBlockState();
        }
        String[] segs = spec.split("\\|");
        String idPart = segs[0].trim();
        ResourceLocation rl = ResourceLocation.tryParse(idPart);
        Block blk = (rl != null && BuiltInRegistries.BLOCK.containsKey(rl)) ? BuiltInRegistries.BLOCK.get(rl) : Blocks.POLISHED_DEEPSLATE;
        if (blk == null || blk == Blocks.AIR) {
            blk = Blocks.POLISHED_DEEPSLATE;
        }
        BlockState st = blk.defaultBlockState();
        if (segs.length > 1) {
            Direction facing = Direction.byName(segs[1].trim().toLowerCase());
            if (facing != null && facing.getAxis().isHorizontal()) {
                if (st.hasProperty(BlockStateProperties.HORIZONTAL_FACING)) {
                    st = st.setValue(BlockStateProperties.HORIZONTAL_FACING, facing);
                } else if (st.hasProperty(BlockStateProperties.FACING)) {
                    st = st.setValue(BlockStateProperties.FACING, facing);
                }
            }
        }
        return st;
    }

    private static BlockPos computeSpurAimPos(Minecraft mc) {
        if (mc == null || mc.player == null || mc.level == null) return null;
        HitResult hr = mc.player.pick(64.0, 0.0F, false);
        if (hr != null && hr.getType() == HitResult.Type.BLOCK) {
            BlockHitResult bhr = (BlockHitResult) hr;
            return (bhr.getDirection() == Direction.UP) ? bhr.getBlockPos() : bhr.getBlockPos().relative(bhr.getDirection());
        }
        Vec3 eye = mc.player.getEyePosition();
        Vec3 look = mc.player.getLookAngle();
        Vec3 pt = eye.add(look.scale(24.0));
        return BlockPos.containing(pt.x, mc.player.getY(), pt.z);
    }

    private static List<BlockPos> computeLocalSplinePreview(BlockPos start, float startYawDeg, BlockPos end) {
        if (start == null || end == null) return List.of();
        double dx = end.getX() - start.getX();
        double dz = end.getZ() - start.getZ();
        double dist = Math.hypot(dx, dz);
        if (dist < 1.0) return List.of(start);
        double rad = Math.toRadians(startYawDeg);
        double tx = -Math.sin(rad);
        double tz = Math.cos(rad);
        double handle = Math.min(24.0, dist * 0.38);
        double p0x = start.getX(), p0y = start.getY(), p0z = start.getZ();
        double p1x = p0x + tx * handle, p1y = p0y, p1z = p0z + tz * handle;
        double p3x = end.getX(), p3y = end.getY(), p3z = end.getZ();
        double p2x = p3x - (dx / dist) * handle, p2y = p3y, p2z = p3z - (dz / dist) * handle;

        int steps = Math.max(8, Math.min(180, (int) Math.ceil(dist * 1.4)));
        List<BlockPos> out = new ArrayList<>(steps * 3);
        java.util.HashSet<Long> seen = new java.util.HashSet<>();
        for (int i = 0; i <= steps; i++) {
            double t = (double) i / (double) steps;
            double u = 1.0 - t;
            double b0 = u * u * u;
            double b1 = 3 * u * u * t;
            double b2 = 3 * u * t * t;
            double b3 = t * t * t;
            double cx = b0 * p0x + b1 * p1x + b2 * p2x + b3 * p3x;
            double cy = b0 * p0y + b1 * p1y + b2 * p2y + b3 * p3y;
            double cz = b0 * p0z + b1 * p1z + b2 * p2z + b3 * p3z;
            double dxdt = 3 * u * u * (p1x - p0x) + 6 * u * t * (p2x - p1x) + 3 * t * t * (p3x - p2x);
            double dzdt = 3 * u * u * (p1z - p0z) + 6 * u * t * (p2z - p1z) + 3 * t * t * (p3z - p2z);
            double dLen = Math.hypot(dxdt, dzdt);
            double nx = dLen > 0.001 ? (-dzdt / dLen) : 0.0;
            double nz = dLen > 0.001 ? (dxdt / dLen) : 1.0;
            int iy = (int) Math.round(cy);
            for (int w = -1; w <= 1; w++) {
                int bx = (int) Math.round(cx + nx * w);
                int bz = (int) Math.round(cz + nz * w);
                BlockPos bp = new BlockPos(bx, iy, bz);
                if (seen.add(bp.asLong())) {
                    out.add(bp);
                }
            }
        }
        return out;
    }

    public static void activate(WallPreset preset) {
        holoSpurMode = false;
        spurStartPos = null;
        activePreset = preset;
        yOffset = 0;
        airAimDist = 8;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player != null) {
            rotSteps = stepsFromDirection(mc.player.getDirection());
            mc.player.displayClientMessage(Component.literal(
                    StarfallUiContent.fmt("holo_builder.wall_start_fmt",
                            "§b[全息建牆已開啟] §f{0} §7| §e準星水平移動・右鍵建造・R旋轉・Shift+滾輪高低・Ctrl+滾輪遠近・左鍵退出",
                            preset.title)), true);
        }
    }

    public static void deactivate() {
        if (activePreset != null) {
            activePreset = null;
            Minecraft mc = Minecraft.getInstance();
            if (mc.player != null) {
                mc.player.displayClientMessage(Component.literal(StarfallUiContent.text("holo_builder.wall_exit", "§7[全息建牆] 已退出建牆預覽模式。")), true);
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

    private static void sanitizeCriticalKeybinds(Minecraft mc) {
        if (keybindSanitized || mc == null || mc.options == null || mc.options.keyMappings == null) return;
        keybindSanitized = true;
        boolean changed = false;
        for (KeyMapping km : mc.options.keyMappings) {
            if (km == null) continue;
            String name = km.getName();
            if ("key.gd656killicon.open_scoreboard".equals(name) && km.matches(GLFW.GLFW_KEY_TAB, 0)) {
                km.setKey(InputConstants.UNKNOWN);
                changed = true;
            } else if ("key.celestech.ver".equals(name) && km.isUnbound()) {
                km.setKey(InputConstants.Type.KEYSYM.getOrCreate(GLFW.GLFW_KEY_F9));
                changed = true;
            } else if ("key.celestech.ver_mundo".equals(name) && km.isUnbound()) {
                km.setKey(InputConstants.Type.KEYSYM.getOrCreate(GLFW.GLFW_KEY_F10));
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

    private static void onScreenOpening(ScreenEvent.Opening event) {
        sanitizeCriticalKeybinds(Minecraft.getInstance());
    }

    private static void onLogout(ClientPlayerNetworkEvent.LoggingOut event) {
        activePreset = null;
        holoSpurMode = false;
        spurStartPos = null;
        spurLastEndPos = null;
        spurServerGhosts = List.of();
        spurUnfinishedGhosts = List.of();
        damagedGhosts = List.of();
        damagedEstimatedCost = 0L;
        damagedExpiresAtMs = 0L;
    }

    private static void onClientTick(ClientTickEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        sanitizeCriticalKeybinds(mc);
        if (!damagedGhosts.isEmpty() && damagedExpiresAtMs > 0L && System.currentTimeMillis() > damagedExpiresAtMs) {
            damagedGhosts = List.of();
            damagedEstimatedCost = 0L;
        }
        if (holoSpurMode) {
            if (mc.player == null || mc.level == null || !StarfallRadialClient.isHoldingRepairHammer(mc.player)) {
                holoSpurMode = false;
                spurStartPos = null;
            } else if (spurStartPos != null && mc.screen == null) {
                BlockPos aim = computeSpurAimPos(mc);
                long nowMs = System.currentTimeMillis();
                if (aim != null && (!aim.equals(spurLastEndPos) || (nowMs - lastSpurValidateMs) >= 400L)
                        && (nowMs - lastSpurValidateMs) >= 140L) {
                    spurLastEndPos = aim;
                    lastSpurValidateMs = nowMs;
                    PacketDistributor.sendToServer(new HoloSpurActionPayload(
                            "validate_preview",
                            spurStartPos.getX(), spurStartPos.getY(), spurStartPos.getZ(),
                            aim.getX(), aim.getY(), aim.getZ(),
                            spurStartYaw
                    ));
                }
            }
        }
        if (activePreset == null) return;
        if (mc.options != null && mc.options.keyPlayerList != null) {
            mc.options.keyPlayerList.setDown(false);
        }
        if (mc.player == null || mc.level == null || !StarfallRadialClient.isHoldingRepairHammer(mc.player)) {
            activePreset = null;
        }
    }

    private static void onRenderGuiLayer(RenderGuiLayerEvent.Pre event) {
        if (activePreset != null && VanillaGuiLayers.TAB_LIST.equals(event.getName())) {
            event.setCanceled(true);
        }
    }

    private static void renderBlockModelGhost(
            PoseStack ps,
            BlockRenderDispatcher brd,
            VertexConsumer ghostVc,
            BlockPos pos,
            BlockState st,
            float tintR,
            float tintG,
            float tintB
    ) {
        if (st == null || st.isAir()) return;
        BakedModel model = brd.getBlockModel(st);
        if (model == null) return;
        ModelBlockRenderer mbr = brd.getModelRenderer();
        ps.pushPose();
        ps.translate(pos.getX() + 0.002, pos.getY() + 0.002, pos.getZ() + 0.002);
        ps.scale(0.996F, 0.996F, 0.996F);
        mbr.renderModel(ps.last(), ghostVc, st, model, tintR, tintG, tintB, LightTexture.FULL_BRIGHT, OverlayTexture.NO_OVERLAY);
        ps.popPose();
    }

    private static void onRenderLevel(RenderLevelStageEvent event) {
        if (event.getStage() != RenderLevelStageEvent.Stage.AFTER_TRANSLUCENT_BLOCKS) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.level == null) return;

        boolean hasWall = (activePreset != null && StarfallRadialClient.isHoldingRepairHammer(mc.player));
        boolean hasSpur = (holoSpurMode && StarfallRadialClient.isHoldingRepairHammer(mc.player));
        List<BlockPos> unfinishedSpurs = spurUnfinishedGhosts;
        boolean hasUnfinishedSpur = (unfinishedSpurs != null && !unfinishedSpurs.isEmpty());
        List<DamagedGhost> dmgList = damagedGhosts;
        boolean hasDamaged = (dmgList != null && !dmgList.isEmpty());
        if (!hasWall && !hasSpur && !hasUnfinishedSpur && !hasDamaged) return;

        Vec3 cam = event.getCamera().getPosition();
        PoseStack ps = event.getPoseStack();
        MultiBufferSource.BufferSource buf = mc.renderBuffers().bufferSource();
        BlockRenderDispatcher brd = mc.getBlockRenderer();

        ps.pushPose();
        ps.translate(-cam.x, -cam.y, -cam.z);

        // 1. Render actual translucent 3D block models for Wall Builder preview
        if (hasWall) {
            BlockPos origin = computeTargetOrigin(mc);
            if (origin != null) {
                boolean blocked = StarfallWallPresets.overlapsProtected(mc.level, origin, activePreset, rotSteps);
                Rotation rot = StarfallWallPresets.rotationFromSteps(rotSteps);
                List<BlockPlacement> blocks = activePreset.getRotatedBlocks(rotSteps);

                VertexConsumer rawTrans = buf.getBuffer(RenderType.translucent());
                VertexConsumer ghostVc = blocked
                        ? new GhostAlphaVertexConsumer(rawTrans, 1.00F, 0.34F, 0.34F, 0.56F)
                        : new GhostAlphaVertexConsumer(rawTrans, 0.86F, 0.96F, 1.00F, 0.58F);

                for (int i = 0; i < blocks.size(); i++) {
                    BlockPlacement b = blocks.get(i);
                    BlockPos bp = origin.offset(b.dx, b.dy, b.dz);
                    boolean isUpperDoor = (b.role == StarfallWallPresets.ROLE_ACCESS && b.dy == 1);
                    int doorIdx = (b.dx + b.dz);
                    BlockState st = StarfallWallPresets.resolveBlockState(b.blockId, b.fallbackId, rot, isUpperDoor, doorIdx);
                    renderBlockModelGhost(ps, brd, ghostVc, bp, st, 1.0F, 1.0F, 1.0F);
                }
                buf.endBatch(RenderType.translucent());

                // Front orientation tile marker (+2 outward along rotated SOUTH) + blocked wireframe warning
                VertexConsumer fillVc = buf.getBuffer(RenderType.debugFilledBox());
                Direction front = rot.rotate(Direction.SOUTH);
                double fx0 = origin.getX() + front.getStepX() * 2 + 0.25;
                double fy0 = origin.getY() + 0.04;
                double fz0 = origin.getZ() + front.getStepZ() * 2 + 0.25;
                LevelRenderer.addChainedFilledBoxVertices(ps, fillVc, fx0, fy0, fz0, fx0 + 0.5, fy0 + 0.14, fz0 + 0.5, 0.2F, 1.0F, 0.55F, 0.72F);
                buf.endBatch(RenderType.debugFilledBox());

                if (blocked) {
                    VertexConsumer lineVc = buf.getBuffer(RenderType.lines());
                    for (int i = 0; i < blocks.size(); i++) {
                        BlockPlacement b = blocks.get(i);
                        double x0 = origin.getX() + b.dx + 0.01;
                        double y0 = origin.getY() + b.dy + 0.01;
                        double z0 = origin.getZ() + b.dz + 0.01;
                        LevelRenderer.renderLineBox(ps, lineVc, x0, y0, z0, x0 + 0.98, y0 + 0.98, z0 + 0.98, 1.0F, 0.22F, 0.22F, 0.95F);
                    }
                    buf.endBatch(RenderType.lines());
                }
            }
        }

        // 2. Render Create-style Holo Spur spline preview & unfinished spurs
        if (hasSpur) {
            BlockPos aim = computeSpurAimPos(mc);
            List<BlockPos> previewList;
            if (spurStartPos == null) {
                previewList = aim != null ? List.of(aim) : List.of();
            } else if (!spurServerGhosts.isEmpty()) {
                previewList = spurServerGhosts;
            } else if (aim != null) {
                previewList = computeLocalSplinePreview(spurStartPos, spurStartYaw, aim);
            } else {
                previewList = List.of();
            }

            boolean invalid = spurStartPos != null && !"NONE".equals(spurPreviewStatus) && !"OK".equals(spurPreviewStatus);
            VertexConsumer rawTrans = buf.getBuffer(RenderType.translucent());
            VertexConsumer spurVc = invalid
                    ? new GhostAlphaVertexConsumer(rawTrans, 1.00F, 0.28F, 0.28F, 0.62F)
                    : new GhostAlphaVertexConsumer(rawTrans, 0.25F, 0.94F, 0.88F, 0.58F);
            BlockState slabSt = Blocks.POLISHED_DEEPSLATE.defaultBlockState();
            for (int i = 0; i < previewList.size(); i++) {
                renderBlockModelGhost(ps, brd, spurVc, previewList.get(i), slabSt, 1.0F, 1.0F, 1.0F);
            }
            buf.endBatch(RenderType.translucent());

            if (invalid && !previewList.isEmpty()) {
                VertexConsumer lineVc = buf.getBuffer(RenderType.lines());
                int step = Math.max(1, previewList.size() / 48);
                for (int i = 0; i < previewList.size(); i += step) {
                    BlockPos bp = previewList.get(i);
                    LevelRenderer.renderLineBox(ps, lineVc, bp.getX() + 0.02, bp.getY() + 0.02, bp.getZ() + 0.02,
                            bp.getX() + 0.98, bp.getY() + 0.98, bp.getZ() + 0.98, 1.0F, 0.2F, 0.2F, 0.95F);
                }
                buf.endBatch(RenderType.lines());
            }
        }

        if (hasUnfinishedSpur) {
            VertexConsumer rawTrans = buf.getBuffer(RenderType.translucent());
            VertexConsumer unfVc = new GhostAlphaVertexConsumer(rawTrans, 1.00F, 0.68F, 0.24F, 0.48F);
            BlockState frameSt = Blocks.SCAFFOLDING.defaultBlockState();
            for (int i = 0; i < unfinishedSpurs.size() && i < 256; i++) {
                renderBlockModelGhost(ps, brd, unfVc, unfinishedSpurs.get(i), frameSt, 1.0F, 1.0F, 1.0F);
            }
            buf.endBatch(RenderType.translucent());
        }

        // 3. Render actual translucent 3D block models for damaged perimeter/bridge blocks
        if (hasDamaged) {
            float pulse = 0.50F + 0.16F * (float) Math.sin((System.currentTimeMillis() % 2000L) / 2000.0 * Math.PI * 2.0);
            VertexConsumer rawTrans = buf.getBuffer(RenderType.translucent());
            VertexConsumer dmgVc = new GhostAlphaVertexConsumer(rawTrans, 1.00F, 0.56F, 0.24F, pulse);
            for (int i = 0; i < dmgList.size(); i++) {
                DamagedGhost dg = dmgList.get(i);
                renderBlockModelGhost(ps, brd, dmgVc, dg.pos, dg.state, 1.0F, 1.0F, 1.0F);
            }
            buf.endBatch(RenderType.translucent());
        }

        ps.popPose();
    }

    private static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || mc.options == null || mc.options.hideGui) return;

        GuiGraphics gg = event.getGuiGraphics();
        int sw = mc.getWindow().getGuiScaledWidth();
        int sh = mc.getWindow().getGuiScaledHeight();

        if (!damagedGhosts.isEmpty()) {
            String dText = StarfallUiContent.fmt("holo_builder.damaged_fmt",
                    "§6[破損 {0} 處] §e{1} §7| §aR 鍵搶修",
                    damagedGhosts.size(), StarfallHudClient.formatCoins(damagedEstimatedCost));
            int desiredDw = Math.min(220, mc.font.width(dText) + 18);
            int dy = StarfallHudClient.getDamagedGhostBottomY(mc, sh) - 16;
            int[] dBounds = StarfallHudClient.computeBottomCenterBounds(sw, dy, desiredDw);
            int dx = dBounds[0];
            int dw = dBounds[1];
            StarfallCelesTheme.drawHudBox(gg, dx, dy, dw, 16, StarfallCelesTheme.ACCENT);
            gg.drawCenteredString(mc.font, StarfallHudClient.trimToWidth(mc.font, dText, dw - 12), dx + dw / 2, dy + 4, StarfallCelesTheme.TEXT_BRIGHT);
        }

        if (holoSpurMode && StarfallRadialClient.isHoldingRepairHammer(mc.player)) {
            renderHoloSpurHud(mc, gg, sw, sh);
            return;
        }

        if (activePreset == null || !StarfallRadialClient.isHoldingRepairHammer(mc.player)) return;

        int alloyCost = activePreset.getAlloyCost();
        String corridorTag = inCorridor
                ? StarfallUiContent.fmt("holo_builder.corridor_ok_fmt", "§a走廊內 {0}/{1}m", (int) Math.round(corridorDist), corridorSafeLimit)
                : StarfallUiContent.fmt("holo_builder.corridor_bad_fmt", "§c超出走廊 {0}/{1}m（禁建）", (int) Math.round(corridorDist), corridorSafeLimit);
        String line1 = "§b§l[全息工程框 0%] §f" + activePreset.title
                + " §7| §e" + alloyCost + " 精煉合金"
                + " §7| " + corridorTag
                + " §7| §a朝向 " + StarfallWallPresets.facingLabel(rotSteps)
                + " §7| §fY偏移 " + (yOffset >= 0 ? "+" + yOffset : yOffset);
        String line2 = StarfallUiContent.text("holo_builder.wall_line2",
                "§a[右鍵] §f鋪設工程框   §e[R] §f轉90°   §b[Shift+滾輪] §f高低   §b[Ctrl+滾輪] §f遠近   §d[Tab] §f換藍圖   §7[完工後長按3s回收]");

        int holoBottomY = StarfallHudClient.getHoloBuilderBottomY(mc, sh);
        int prelimTopY = holoBottomY - ((sw < 700) ? 28 : 32);
        int maxAllowedW = StarfallHudClient.computeBottomCenterBounds(sw, prelimTopY, sw)[1];
        int rawTextW = Math.max(mc.font.width(line1), mc.font.width(line2));
        float ts = (sw < 700) ? 0.78F : 1.0F;
        if (Math.round(rawTextW * ts) + 20 > maxAllowedW) {
            ts = Math.max(0.56F, (float) (maxAllowedW - 20) / (float) Math.max(1, rawTextW));
        }
        int desiredW = Math.min(maxAllowedW, Math.round(rawTextW * ts) + 20);
        int h = (ts < 0.90F) ? 28 : 32;
        int y = holoBottomY - h;
        int[] hBounds = StarfallHudClient.computeBottomCenterBounds(sw, y, desiredW);
        int x = hBounds[0];
        int w = hBounds[1];
        float centerX = x + w * 0.5F;
        int maxScaledW = Math.max(40, Math.round((w - 12) / ts));
        String dLine1 = StarfallHudClient.trimToWidth(mc.font, line1, maxScaledW);
        String dLine2 = StarfallHudClient.trimToWidth(mc.font, line2, maxScaledW);

        StarfallCelesTheme.drawHudBox(gg, x, y, w, h, StarfallCelesTheme.CYAN_INFO);
        if (ts < 0.99F) {
            gg.pose().pushPose();
            gg.pose().scale(ts, ts, 1.0F);
            gg.drawCenteredString(mc.font, dLine1, Math.round(centerX / ts), Math.round((y + 5) / ts), StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawCenteredString(mc.font, dLine2, Math.round(centerX / ts), Math.round((y + 15) / ts), StarfallCelesTheme.TEXT);
            gg.pose().popPose();
        } else {
            gg.drawCenteredString(mc.font, dLine1, Math.round(centerX), y + 6, StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawCenteredString(mc.font, dLine2, Math.round(centerX), y + 18, StarfallCelesTheme.TEXT);
        }
    }

    private static void renderHoloSpurHud(Minecraft mc, GuiGraphics gg, int sw, int sh) {
        BlockPos aim = computeSpurAimPos(mc);
        double localLen = (spurStartPos != null && aim != null)
                ? Math.sqrt(spurStartPos.distSqr(aim))
                : 0.0;
        double dispLen = spurLengthMeters > 0.1f ? spurLengthMeters : localLen;
        int dispCost = spurAlloyCost > 0 ? spurAlloyCost : Math.max(2, (int) Math.ceil(dispLen / 8.0));

        boolean isErr = spurStartPos != null && !"NONE".equals(spurPreviewStatus) && !"OK".equals(spurPreviewStatus);
        String statusStr;
        if (spurStartPos == null) {
            statusStr = StarfallUiContent.text("holo_builder.spur_aim_hint", "§e請瞄準道路/支線端點 (6m 切線吸附)");
        } else if (isErr) {
            statusStr = "§c✖ " + (spurErrorZh.isEmpty() ? spurPreviewStatus : spurErrorZh);
        } else {
            statusStr = StarfallUiContent.text("holo_builder.spur_valid", "§a✔ 路徑有效");
        }
        String line1 = String.format("§b§l[全息戰術支線] §f長度 %.1fm §7| §e預估 %d 精煉合金 §7| %s",
                dispLen, dispCost, statusStr);
        String line2 = (spurStartPos == null)
                ? StarfallUiContent.text("holo_builder.spur_line2_start", "§a[右鍵] §f鎖定支線起點   §c[左鍵 / ESC] §f退出支線模式")
                : StarfallUiContent.text("holo_builder.spur_line2_end", "§a[右鍵] §f確認鋪設 0% 支線骨架   §e[Shift+右鍵] §f重選起點   §c[左鍵 / ESC] §f取消");

        int holoBottomY = StarfallHudClient.getHoloBuilderBottomY(mc, sh);
        int prelimTopY = holoBottomY - 32;
        int maxAllowedW = StarfallHudClient.computeBottomCenterBounds(sw, prelimTopY, sw)[1];
        int rawTextW = Math.max(mc.font.width(line1), mc.font.width(line2));
        float ts = (sw < 700) ? 0.78F : 1.0F;
        if (Math.round(rawTextW * ts) + 20 > maxAllowedW) {
            ts = Math.max(0.56F, (float) (maxAllowedW - 20) / (float) Math.max(1, rawTextW));
        }
        int desiredW = Math.min(maxAllowedW, Math.round(rawTextW * ts) + 20);
        int h = (ts < 0.90F) ? 28 : 32;
        int y = holoBottomY - h;
        int[] hBounds = StarfallHudClient.computeBottomCenterBounds(sw, y, desiredW);
        int x = hBounds[0];
        int w = hBounds[1];
        float centerX = x + w * 0.5F;
        int maxScaledW = Math.max(40, Math.round((w - 12) / ts));
        String dLine1 = StarfallHudClient.trimToWidth(mc.font, line1, maxScaledW);
        String dLine2 = StarfallHudClient.trimToWidth(mc.font, line2, maxScaledW);

        StarfallCelesTheme.drawHudBox(gg, x, y, w, h, isErr ? StarfallCelesTheme.RED : StarfallCelesTheme.CYAN_INFO);
        if (ts < 0.99F) {
            gg.pose().pushPose();
            gg.pose().scale(ts, ts, 1.0F);
            gg.drawCenteredString(mc.font, dLine1, Math.round(centerX / ts), Math.round((y + 5) / ts), StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawCenteredString(mc.font, dLine2, Math.round(centerX / ts), Math.round((y + 15) / ts), StarfallCelesTheme.TEXT);
            gg.pose().popPose();
        } else {
            gg.drawCenteredString(mc.font, dLine1, Math.round(centerX), y + 6, StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawCenteredString(mc.font, dLine2, Math.round(centerX), y + 18, StarfallCelesTheme.TEXT);
        }
    }

    private static void onKeyInput(InputEvent.Key event) {
        if (event.getAction() != GLFW.GLFW_PRESS) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || !StarfallRadialClient.isHoldingRepairHammer(mc.player)) return;
        int key = event.getKey();
        if (holoSpurMode) {
            if (key == GLFW.GLFW_KEY_ESCAPE) {
                deactivateHoloSpurMode();
            }
            return;
        }
        if (activePreset == null) return;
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
        if (mc.player == null || mc.screen != null || !StarfallRadialClient.isHoldingRepairHammer(mc.player)) return;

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
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.screen != null || !StarfallRadialClient.isHoldingRepairHammer(mc.player)) return;

        if (holoSpurMode) {
            if (event.isUseItem()) {
                event.setCanceled(true);
                event.setSwingHand(true);
                BlockPos aim = computeSpurAimPos(mc);
                if (aim == null) return;
                if (mc.player.isShiftKeyDown() && spurStartPos != null) {
                    spurStartPos = null;
                    spurLastEndPos = null;
                    spurPreviewStatus = "NONE";
                    spurErrorZh = "";
                    spurServerGhosts = List.of();
                    playClick(mc);
                    return;
                }
                if (spurStartPos == null) {
                    spurStartPos = aim;
                    spurStartYaw = mc.player.getYRot();
                    spurLastEndPos = aim;
                    spurPreviewStatus = "OK";
                    spurErrorZh = "";
                    playClick(mc);
                    PacketDistributor.sendToServer(new HoloSpurActionPayload(
                            "validate_preview",
                            aim.getX(), aim.getY(), aim.getZ(),
                            aim.getX(), aim.getY(), aim.getZ(),
                            spurStartYaw
                    ));
                } else {
                    PacketDistributor.sendToServer(new HoloSpurActionPayload(
                            "commit_spur",
                            spurStartPos.getX(), spurStartPos.getY(), spurStartPos.getZ(),
                            aim.getX(), aim.getY(), aim.getZ(),
                            spurStartYaw
                    ));
                    playClick(mc);
                    spurStartPos = null;
                    spurLastEndPos = null;
                }
            } else if (event.isAttack()) {
                event.setCanceled(true);
                event.setSwingHand(false);
                deactivateHoloSpurMode();
            }
            return;
        }

        if (activePreset == null) return;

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
