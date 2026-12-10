package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.item.ItemStack;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.network.PacketDistributor;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;
import net.neoforged.neoforge.network.handling.IPayloadContext;
import net.neoforged.neoforge.network.registration.PayloadRegistrar;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Consumer;

public final class StarfallHoloNetwork {
    private static volatile Consumer<SyncHudStatePayload> clientHudConsumer = null;
    private static volatile Consumer<SyncDamagedGhostsPayload> clientDamagedConsumer = null;
    private static volatile Consumer<SyncTelemetryPayload> clientTelemetryConsumer = null;
    private static volatile Consumer<SyncShopCatalogPayload> clientShopConsumer = null;
    private static volatile Consumer<OpenTerminalPayload> clientOpenTerminalConsumer = null;
    private static final List<Consumer<SyncCorridorTelemetryPayload>> clientCorridorTelemetryConsumers = new CopyOnWriteArrayList<>();
    private static volatile Consumer<SyncNpcVisualStatePayload> clientNpcVisualStateConsumer = null;
    private static volatile Consumer<NpcCalloutPayload> clientNpcCalloutConsumer = null;
    private static volatile Consumer<SyncCarryStatePayload> clientCarryStateConsumer = null;
    private static volatile Consumer<SyncSpottedEntitiesPayload> clientSpottedEntitiesConsumer = null;
    private static volatile Consumer<Ping3DPayload> clientPing3DConsumer = null;
    private static volatile Consumer<SyncContourGridPayload> clientContourGridConsumer = null;
    private static volatile Consumer<SyncSandTableStatePayload> clientSandTableStateConsumer = null;
    private static volatile Consumer<SyncHoloSpursPayload> clientHoloSpursConsumer = null;
    private static volatile TerminalActionHandler serverTerminalActionHandler = null;
    private static volatile HoloWallHandler serverHoloWallHandler = null;
    private static volatile SandTableActionHandler serverSandTableActionHandler = null;
    private static volatile HoloSpurActionHandler serverHoloSpurActionHandler = null;
    private static final List<Ping3DHandler> serverPing3DHandlers = new CopyOnWriteArrayList<>();
    private static final Set<Integer> CLIENT_SPOTTED_IDS = ConcurrentHashMap.newKeySet();

    @FunctionalInterface
    public interface TerminalActionHandler {
        void handle(ServerPlayer player, TerminalActionPayload payload);
    }

    @FunctionalInterface
    public interface HoloWallHandler {
        boolean handle(ServerLevel level, ServerPlayer player, PlaceHoloWallPayload payload);
    }

    @FunctionalInterface
    public interface Ping3DHandler {
        void handle(ServerPlayer player, Ping3DPayload payload);
    }

    @FunctionalInterface
    public interface SandTableActionHandler {
        void handle(ServerPlayer player, SandTableActionPayload payload);
    }

    @FunctionalInterface
    public interface HoloSpurActionHandler {
        void handle(ServerPlayer player, HoloSpurActionPayload payload);
    }

    private StarfallHoloNetwork() {
    }

    private static String clampUtf(String s, int maxLen) {
        if (s == null) return "";
        if (s.length() <= maxLen) return s;
        int end = maxLen;
        if (end > 0 && Character.isHighSurrogate(s.charAt(end - 1))) {
            end--;
        }
        return s.substring(0, end);
    }

    public static void setClientHudConsumer(Consumer<SyncHudStatePayload> consumer) {
        clientHudConsumer = consumer;
    }

    public static void setClientDamagedConsumer(Consumer<SyncDamagedGhostsPayload> consumer) {
        clientDamagedConsumer = consumer;
    }

    public static void setClientTelemetryConsumer(Consumer<SyncTelemetryPayload> consumer) {
        clientTelemetryConsumer = consumer;
    }

    public static void setClientShopConsumer(Consumer<SyncShopCatalogPayload> consumer) {
        clientShopConsumer = consumer;
    }

    public static void registerOpenTerminalConsumer(Consumer<OpenTerminalPayload> consumer) {
        clientOpenTerminalConsumer = consumer;
    }

    public static void registerCorridorTelemetryConsumer(Consumer<SyncCorridorTelemetryPayload> consumer) {
        if (consumer != null && !clientCorridorTelemetryConsumers.contains(consumer)) {
            clientCorridorTelemetryConsumers.add(consumer);
        }
    }

    public static void registerNpcVisualStateConsumer(Consumer<SyncNpcVisualStatePayload> consumer) {
        clientNpcVisualStateConsumer = consumer;
    }

    public static void registerNpcCalloutConsumer(Consumer<NpcCalloutPayload> consumer) {
        clientNpcCalloutConsumer = consumer;
    }

    public static void registerCarryStateConsumer(Consumer<SyncCarryStatePayload> consumer) {
        clientCarryStateConsumer = consumer;
    }

    public static void registerSpottedEntitiesConsumer(Consumer<SyncSpottedEntitiesPayload> consumer) {
        clientSpottedEntitiesConsumer = consumer;
    }

    public static void registerPing3DConsumer(Consumer<Ping3DPayload> consumer) {
        clientPing3DConsumer = consumer;
    }

    public static void registerPing3DHandler(Ping3DHandler handler) {
        if (handler != null && !serverPing3DHandlers.contains(handler)) {
            serverPing3DHandlers.add(handler);
        }
    }

    public static boolean isClientEntitySpotted(int entityId) {
        return CLIENT_SPOTTED_IDS.contains(entityId);
    }

    public static Set<Integer> getClientSpottedEntityIds() {
        return Collections.unmodifiableSet(CLIENT_SPOTTED_IDS);
    }

    public static void registerTerminalActionHandler(TerminalActionHandler handler) {
        serverTerminalActionHandler = handler;
    }

    public static void registerHoloWallHandler(HoloWallHandler handler) {
        serverHoloWallHandler = handler;
    }

    public static void registerContourGridConsumer(Consumer<SyncContourGridPayload> consumer) {
        clientContourGridConsumer = consumer;
    }

    public static void registerSandTableStateConsumer(Consumer<SyncSandTableStatePayload> consumer) {
        clientSandTableStateConsumer = consumer;
    }

    public static void registerHoloSpursConsumer(Consumer<SyncHoloSpursPayload> consumer) {
        clientHoloSpursConsumer = consumer;
    }

    public static void registerSandTableActionHandler(SandTableActionHandler handler) {
        serverSandTableActionHandler = handler;
    }

    public static void registerHoloSpurActionHandler(HoloSpurActionHandler handler) {
        serverHoloSpurActionHandler = handler;
    }

    public record SyncContourGridPayload(
            int campaignEpoch,
            int x0,
            int z0,
            int step,
            int width,
            int height,
            int yMin,
            int yMax,
            int seaLevel,
            byte[] gzipPayload
    ) implements CustomPacketPayload {
        public static final Type<SyncContourGridPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_contour_grid")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncContourGridPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncContourGridPayload decode(RegistryFriendlyByteBuf buf) {
                int epoch = buf.readVarInt();
                int x0 = buf.readInt();
                int z0 = buf.readInt();
                int step = buf.readVarInt();
                int w = buf.readVarInt();
                int h = buf.readVarInt();
                int yMin = buf.readVarInt();
                int yMax = buf.readVarInt();
                int seaLevel = buf.readVarInt();
                byte[] gz = buf.readByteArray(4096);
                return new SyncContourGridPayload(epoch, x0, z0, step, w, h, yMin, yMax, seaLevel, gz);
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncContourGridPayload val) {
                buf.writeVarInt(val.campaignEpoch());
                buf.writeInt(val.x0());
                buf.writeInt(val.z0());
                buf.writeVarInt(Math.max(1, val.step()));
                buf.writeVarInt(Math.max(1, val.width()));
                buf.writeVarInt(Math.max(1, val.height()));
                buf.writeVarInt(val.yMin());
                buf.writeVarInt(val.yMax());
                buf.writeVarInt(val.seaLevel());
                byte[] gz = val.gzipPayload() == null ? new byte[0] : val.gzipPayload();
                if (gz.length >= 4096) {
                    byte[] trimmed = new byte[4095];
                    System.arraycopy(gz, 0, trimmed, 0, 4095);
                    gz = trimmed;
                }
                buf.writeByteArray(gz);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SyncSandTableStatePayload(
            int phase,
            String scale,
            String difficulty,
            String hqMode,
            int hqX,
            int hqY,
            int hqZ,
            int citX,
            int citZ,
            String lockHolderName,
            int cooldownTicksLeft,
            String radarJson
    ) implements CustomPacketPayload {
        public static final Type<SyncSandTableStatePayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_sand_table_state")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncSandTableStatePayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncSandTableStatePayload decode(RegistryFriendlyByteBuf buf) {
                return new SyncSandTableStatePayload(
                        buf.readVarInt(),
                        buf.readUtf(32),
                        buf.readUtf(32),
                        buf.readUtf(32),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readUtf(64),
                        buf.readVarInt(),
                        buf.readUtf(65536)
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncSandTableStatePayload val) {
                buf.writeVarInt(Math.max(0, val.phase()));
                buf.writeUtf(clampUtf(val.scale() == null ? "standard" : val.scale(), 32), 32);
                buf.writeUtf(clampUtf(val.difficulty() == null ? "standard" : val.difficulty(), 32), 32);
                buf.writeUtf(clampUtf(val.hqMode() == null ? "plains" : val.hqMode(), 32), 32);
                buf.writeInt(val.hqX());
                buf.writeInt(val.hqY());
                buf.writeInt(val.hqZ());
                buf.writeInt(val.citX());
                buf.writeInt(val.citZ());
                buf.writeUtf(clampUtf(val.lockHolderName() == null ? "" : val.lockHolderName(), 64), 64);
                buf.writeVarInt(Math.max(0, val.cooldownTicksLeft()));
                buf.writeUtf(clampUtf(val.radarJson() == null ? "{}" : val.radarJson(), 65536), 65536);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SandTableActionPayload(String action, String arg0, String arg1) implements CustomPacketPayload {
        public static final Type<SandTableActionPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sand_table_action")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SandTableActionPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SandTableActionPayload decode(RegistryFriendlyByteBuf buf) {
                return new SandTableActionPayload(buf.readUtf(64), buf.readUtf(256), buf.readUtf(256));
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SandTableActionPayload val) {
                buf.writeUtf(clampUtf(val.action(), 64), 64);
                buf.writeUtf(clampUtf(val.arg0(), 256), 256);
                buf.writeUtf(clampUtf(val.arg1(), 256), 256);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record HoloSpurActionPayload(
            String action,
            int startX,
            int startY,
            int startZ,
            int endX,
            int endY,
            int endZ,
            float startYaw
    ) implements CustomPacketPayload {
        public static final Type<HoloSpurActionPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "holo_spur_action")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, HoloSpurActionPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public HoloSpurActionPayload decode(RegistryFriendlyByteBuf buf) {
                return new HoloSpurActionPayload(
                        buf.readUtf(64),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readInt(),
                        buf.readFloat()
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, HoloSpurActionPayload val) {
                buf.writeUtf(clampUtf(val.action(), 64), 64);
                buf.writeInt(val.startX());
                buf.writeInt(val.startY());
                buf.writeInt(val.startZ());
                buf.writeInt(val.endX());
                buf.writeInt(val.endY());
                buf.writeInt(val.endZ());
                buf.writeFloat(Float.isFinite(val.startYaw()) ? val.startYaw() : 0.0f);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SyncHoloSpursPayload(
            String previewStatus,
            String errorZh,
            float lengthMeters,
            int alloyCost,
            List<BlockPos> ghostPositions,
            String spursJson
    ) implements CustomPacketPayload {
        public static final Type<SyncHoloSpursPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_holo_spurs")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncHoloSpursPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncHoloSpursPayload decode(RegistryFriendlyByteBuf buf) {
                String status = buf.readUtf(64);
                String err = buf.readUtf(256);
                float len = buf.readFloat();
                int cost = buf.readVarInt();
                int cnt = Math.max(0, Math.min(512, buf.readVarInt()));
                List<BlockPos> ghosts = new ArrayList<>(cnt);
                for (int i = 0; i < cnt; i++) {
                    ghosts.add(BlockPos.STREAM_CODEC.decode(buf));
                }
                String spurs = buf.readUtf(65536);
                return new SyncHoloSpursPayload(status, err, len, cost, ghosts, spurs);
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncHoloSpursPayload val) {
                buf.writeUtf(clampUtf(val.previewStatus() == null ? "NONE" : val.previewStatus(), 64), 64);
                buf.writeUtf(clampUtf(val.errorZh() == null ? "" : val.errorZh(), 256), 256);
                buf.writeFloat(Float.isFinite(val.lengthMeters()) ? val.lengthMeters() : 0.0f);
                buf.writeVarInt(Math.max(0, val.alloyCost()));
                List<BlockPos> ghosts = val.ghostPositions();
                int cnt = ghosts == null ? 0 : Math.min(512, ghosts.size());
                buf.writeVarInt(cnt);
                if (ghosts != null) {
                    for (int i = 0; i < cnt; i++) {
                        BlockPos bp = ghosts.get(i);
                        BlockPos.STREAM_CODEC.encode(buf, bp == null ? BlockPos.ZERO : bp);
                    }
                }
                buf.writeUtf(clampUtf(val.spursJson() == null ? "[]" : val.spursJson(), 65536), 65536);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record OpenTerminalPayload(String terminalType, BlockPos pos, int outpostIdx, String payloadJson) implements CustomPacketPayload {
        public static final Type<OpenTerminalPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "open_terminal")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, OpenTerminalPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public OpenTerminalPayload decode(RegistryFriendlyByteBuf buf) {
                return new OpenTerminalPayload(
                        buf.readUtf(64),
                        BlockPos.STREAM_CODEC.decode(buf),
                        buf.readVarInt(),
                        buf.readUtf(8192)
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, OpenTerminalPayload val) {
                buf.writeUtf(clampUtf(val.terminalType(), 64), 64);
                BlockPos.STREAM_CODEC.encode(buf, val.pos() == null ? BlockPos.ZERO : val.pos());
                buf.writeVarInt(val.outpostIdx());
                buf.writeUtf(clampUtf(val.payloadJson(), 8192), 8192);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record TerminalActionPayload(String terminalType, String actionId, BlockPos pos, int outpostIdx, String payloadJson) implements CustomPacketPayload {
        public static final Type<TerminalActionPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "terminal_action")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, TerminalActionPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public TerminalActionPayload decode(RegistryFriendlyByteBuf buf) {
                return new TerminalActionPayload(
                        buf.readUtf(64),
                        buf.readUtf(64),
                        BlockPos.STREAM_CODEC.decode(buf),
                        buf.readVarInt(),
                        buf.readUtf(4096)
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, TerminalActionPayload val) {
                buf.writeUtf(clampUtf(val.terminalType(), 64), 64);
                buf.writeUtf(clampUtf(val.actionId(), 64), 64);
                BlockPos.STREAM_CODEC.encode(buf, val.pos() == null ? BlockPos.ZERO : val.pos());
                buf.writeVarInt(val.outpostIdx());
                buf.writeUtf(clampUtf(val.payloadJson(), 4096), 4096);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SyncCorridorTelemetryPayload(
            double corridorDist,
            boolean inCorridor,
            int safeLimit,
            int activeConvoyHalted,
            int aaThreatDist
    ) implements CustomPacketPayload {
        public static final Type<SyncCorridorTelemetryPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_corridor_telemetry")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncCorridorTelemetryPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncCorridorTelemetryPayload decode(RegistryFriendlyByteBuf buf) {
                return new SyncCorridorTelemetryPayload(
                        buf.readDouble(),
                        buf.readBoolean(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt()
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncCorridorTelemetryPayload val) {
                buf.writeDouble(Double.isFinite(val.corridorDist()) ? val.corridorDist() : 0.0);
                buf.writeBoolean(val.inCorridor());
                buf.writeVarInt(Math.max(0, val.safeLimit()));
                buf.writeVarInt(Math.max(0, val.activeConvoyHalted()));
                buf.writeVarInt(val.aaThreatDist());
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record PlaceHoloWallPayload(String presetId, BlockPos origin, int rotSteps) implements CustomPacketPayload {
        public static final Type<PlaceHoloWallPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "place_holo_wall")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, PlaceHoloWallPayload> STREAM_CODEC = StreamCodec.composite(
                ByteBufCodecs.STRING_UTF8,
                PlaceHoloWallPayload::presetId,
                BlockPos.STREAM_CODEC,
                PlaceHoloWallPayload::origin,
                ByteBufCodecs.VAR_INT,
                PlaceHoloWallPayload::rotSteps,
                PlaceHoloWallPayload::new
        );

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record UiCommandPayload(String command) implements CustomPacketPayload {
        public static final Type<UiCommandPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "ui_command")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, UiCommandPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public UiCommandPayload decode(RegistryFriendlyByteBuf buf) {
                return new UiCommandPayload(buf.readUtf(192));
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, UiCommandPayload val) {
                String c = val.command() == null ? "" : val.command();
                if (c.length() > 192) c = c.substring(0, 192);
                buf.writeUtf(c, 192);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SyncHudStatePayload(
            long personalCopper,
            long teamCopper,
            Map<String, Integer> ammoCounts,
            boolean hasCore,
            int coreX,
            int coreZ,
            int baseHalf
    ) implements CustomPacketPayload {
        public static final Type<SyncHudStatePayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_hud_state")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncHudStatePayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncHudStatePayload decode(RegistryFriendlyByteBuf buf) {
                long personal = buf.readVarLong();
                long team = buf.readVarLong();
                int count = Math.max(0, Math.min(128, buf.readVarInt()));
                Map<String, Integer> ammo = new LinkedHashMap<>();
                for (int i = 0; i < count; i++) {
                    String k = buf.readUtf(128);
                    int v = buf.readVarInt();
                    ammo.put(k, v);
                }
                boolean hasCore = buf.readBoolean();
                int coreX = buf.readInt();
                int coreZ = buf.readInt();
                int baseHalf = buf.readVarInt();
                return new SyncHudStatePayload(personal, team, ammo, hasCore, coreX, coreZ, baseHalf);
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncHudStatePayload val) {
                buf.writeVarLong(Math.max(0L, val.personalCopper()));
                buf.writeVarLong(Math.max(0L, val.teamCopper()));
                Map<String, Integer> map = val.ammoCounts();
                int count = (map == null) ? 0 : Math.min(128, map.size());
                buf.writeVarInt(count);
                if (map != null && count > 0) {
                    int written = 0;
                    for (Map.Entry<String, Integer> e : map.entrySet()) {
                        if (written >= count) break;
                        buf.writeUtf(clampUtf(e.getKey() == null ? "" : e.getKey(), 128), 128);
                        buf.writeVarInt(e.getValue() == null ? 0 : Math.max(0, e.getValue()));
                        written++;
                    }
                }
                buf.writeBoolean(val.hasCore());
                buf.writeInt(val.coreX());
                buf.writeInt(val.coreZ());
                buf.writeVarInt(Math.max(26, val.baseHalf()));
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record GhostEntry(BlockPos pos, String blockSpec) {
    }

    public record SyncDamagedGhostsPayload(List<GhostEntry> entries, long estimatedCopperCost) implements CustomPacketPayload {
        public static final Type<SyncDamagedGhostsPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_damaged_ghosts")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncDamagedGhostsPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncDamagedGhostsPayload decode(RegistryFriendlyByteBuf buf) {
                long cost = Math.max(0L, buf.readVarLong());
                int count = Math.max(0, Math.min(512, buf.readVarInt()));
                List<GhostEntry> list = new ArrayList<>(count);
                for (int i = 0; i < count; i++) {
                    BlockPos pos = BlockPos.STREAM_CODEC.decode(buf);
                    String spec = buf.readUtf(128);
                    list.add(new GhostEntry(pos, spec));
                }
                return new SyncDamagedGhostsPayload(list, cost);
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncDamagedGhostsPayload val) {
                buf.writeVarLong(Math.max(0L, val.estimatedCopperCost()));
                List<GhostEntry> list = val.entries();
                int count = (list == null) ? 0 : Math.min(512, list.size());
                buf.writeVarInt(count);
                if (list != null) {
                    for (int i = 0; i < count; i++) {
                        GhostEntry ge = list.get(i);
                        BlockPos.STREAM_CODEC.encode(buf, ge.pos() == null ? BlockPos.ZERO : ge.pos());
                        buf.writeUtf(clampUtf(ge.blockSpec() == null ? "minecraft:polished_deepslate" : ge.blockSpec(), 128), 128);
                    }
                }
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SyncTelemetryPayload(
            int day,
            boolean isNight,
            boolean isPaused,
            int coreHp,
            int coreMaxHp,
            int powerLv,
            int powerKw,
            boolean powerBlackout,
            String attackDirs,
            int outpostsFriendly,
            int outpostsTotal,
            int citadelPylons,
            int damagedCount,
            long damagedCost,
            int guardCount,
            String squadOrder,
            int turretLv,
            String turretMode,
            int turretKills,
            boolean bloodMoonActive,
            int enemyBatteriesAlive,
            boolean contractActive,
            String contractType,
            int contractProgress,
            int contractGoal,
            int contractTimerSec,
            int bloodMoonPhase,
            int bmSappersAlive,
            String mvpSummary,
            boolean shipyardBuilt,
            int orbitalExports,
            boolean airdropActive,
            String airdropPos,
            String convoyMode,
            int ambientCrewCount,
            int miningOutpostsFriendly,
            int miningOutpostsTotal,
            int miningCratesReady,
            int hqCratesDeposited,
            int activeConvoys,
            int haltedConvoys
    ) implements CustomPacketPayload {
        public static final Type<SyncTelemetryPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_telemetry")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncTelemetryPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncTelemetryPayload decode(RegistryFriendlyByteBuf buf) {
                return new SyncTelemetryPayload(
                        buf.readVarInt(),
                        buf.readBoolean(),
                        buf.readBoolean(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readBoolean(),
                        buf.readUtf(64),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarLong(),
                        buf.readVarInt(),
                        buf.readUtf(32),
                        buf.readVarInt(),
                        buf.readUtf(24),
                        buf.readVarInt(),
                        buf.readBoolean(),
                        buf.readVarInt(),
                        buf.readBoolean(),
                        buf.readUtf(32),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readUtf(256),
                        buf.readBoolean(),
                        buf.readVarInt(),
                        buf.readBoolean(),
                        buf.readUtf(64),
                        buf.readUtf(32),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readVarInt()
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncTelemetryPayload val) {
                buf.writeVarInt(val.day());
                buf.writeBoolean(val.isNight());
                buf.writeBoolean(val.isPaused());
                buf.writeVarInt(val.coreHp());
                buf.writeVarInt(Math.max(1, val.coreMaxHp()));
                buf.writeVarInt(val.powerLv());
                buf.writeVarInt(val.powerKw());
                buf.writeBoolean(val.powerBlackout());
                buf.writeUtf(clampUtf(val.attackDirs() == null ? "" : val.attackDirs(), 64), 64);
                buf.writeVarInt(val.outpostsFriendly());
                buf.writeVarInt(val.outpostsTotal());
                buf.writeVarInt(val.citadelPylons());
                buf.writeVarInt(val.damagedCount());
                buf.writeVarLong(Math.max(0L, val.damagedCost()));
                buf.writeVarInt(val.guardCount());
                buf.writeUtf(clampUtf(val.squadOrder() == null ? "hold" : val.squadOrder(), 32), 32);
                buf.writeVarInt(val.turretLv());
                buf.writeUtf(clampUtf(val.turretMode() == null ? "balanced" : val.turretMode(), 24), 24);
                buf.writeVarInt(val.turretKills());
                buf.writeBoolean(val.bloodMoonActive());
                buf.writeVarInt(val.enemyBatteriesAlive());
                buf.writeBoolean(val.contractActive());
                buf.writeUtf(clampUtf(val.contractType() == null ? "" : val.contractType(), 32), 32);
                buf.writeVarInt(Math.max(0, val.contractProgress()));
                buf.writeVarInt(Math.max(0, val.contractGoal()));
                buf.writeVarInt(Math.max(0, val.contractTimerSec()));
                buf.writeVarInt(Math.max(0, val.bloodMoonPhase()));
                buf.writeVarInt(Math.max(0, val.bmSappersAlive()));
                buf.writeUtf(clampUtf(val.mvpSummary() == null ? "" : val.mvpSummary(), 256), 256);
                buf.writeBoolean(val.shipyardBuilt());
                buf.writeVarInt(Math.max(0, val.orbitalExports()));
                buf.writeBoolean(val.airdropActive());
                buf.writeUtf(clampUtf(val.airdropPos() == null ? "" : val.airdropPos(), 64), 64);
                buf.writeUtf(clampUtf(val.convoyMode() == null ? "armed_escort" : val.convoyMode(), 32), 32);
                buf.writeVarInt(Math.max(0, val.ambientCrewCount()));
                buf.writeVarInt(Math.max(0, val.miningOutpostsFriendly()));
                buf.writeVarInt(Math.max(0, val.miningOutpostsTotal()));
                buf.writeVarInt(Math.max(0, val.miningCratesReady()));
                buf.writeVarInt(Math.max(0, val.hqCratesDeposited()));
                buf.writeVarInt(Math.max(0, val.activeConvoys()));
                buf.writeVarInt(Math.max(0, val.haltedConvoys()));
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SyncNpcVisualStatePayload(
            int entityId,
            String poseState,
            String role,
            String faction,
            String carriedItemId,
            boolean hasLaser,
            double laserX,
            double laserY,
            double laserZ,
            boolean hasGrenade,
            double grenadeX,
            double grenadeY,
            double grenadeZ,
            int grenadeWarnTicks
    ) implements CustomPacketPayload {
        public static final Type<SyncNpcVisualStatePayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_npc_visual_state")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncNpcVisualStatePayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncNpcVisualStatePayload decode(RegistryFriendlyByteBuf buf) {
                return new SyncNpcVisualStatePayload(
                        buf.readVarInt(),
                        buf.readUtf(32),
                        buf.readUtf(32),
                        buf.readUtf(32),
                        buf.readUtf(64),
                        buf.readBoolean(),
                        buf.readDouble(),
                        buf.readDouble(),
                        buf.readDouble(),
                        buf.readBoolean(),
                        buf.readDouble(),
                        buf.readDouble(),
                        buf.readDouble(),
                        buf.readVarInt()
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncNpcVisualStatePayload val) {
                buf.writeVarInt(val.entityId());
                buf.writeUtf(clampUtf(val.poseState(), 32), 32);
                buf.writeUtf(clampUtf(val.role(), 32), 32);
                buf.writeUtf(clampUtf(val.faction(), 32), 32);
                buf.writeUtf(clampUtf(val.carriedItemId(), 64), 64);
                buf.writeBoolean(val.hasLaser());
                buf.writeDouble(Double.isFinite(val.laserX()) ? val.laserX() : 0.0);
                buf.writeDouble(Double.isFinite(val.laserY()) ? val.laserY() : 0.0);
                buf.writeDouble(Double.isFinite(val.laserZ()) ? val.laserZ() : 0.0);
                buf.writeBoolean(val.hasGrenade());
                buf.writeDouble(Double.isFinite(val.grenadeX()) ? val.grenadeX() : 0.0);
                buf.writeDouble(Double.isFinite(val.grenadeY()) ? val.grenadeY() : 0.0);
                buf.writeDouble(Double.isFinite(val.grenadeZ()) ? val.grenadeZ() : 0.0);
                buf.writeVarInt(Math.max(0, val.grenadeWarnTicks()));
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record NpcCalloutPayload(
            int entityId,
            String squadId,
            String eventType,
            String shortText,
            int ttlTicks
    ) implements CustomPacketPayload {
        public static final Type<NpcCalloutPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "npc_callout")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, NpcCalloutPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public NpcCalloutPayload decode(RegistryFriendlyByteBuf buf) {
                return new NpcCalloutPayload(
                        buf.readVarInt(),
                        buf.readUtf(64),
                        buf.readUtf(64),
                        buf.readUtf(128),
                        buf.readVarInt()
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, NpcCalloutPayload val) {
                buf.writeVarInt(val.entityId());
                buf.writeUtf(clampUtf(val.squadId(), 64), 64);
                buf.writeUtf(clampUtf(val.eventType(), 64), 64);
                buf.writeUtf(clampUtf(val.shortText(), 128), 128);
                buf.writeVarInt(Math.max(0, val.ttlTicks()));
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SyncCarryStatePayload(
            int carrierEntityId,
            int carriedEntityId,
            String carryKind,
            String crateItemId
    ) implements CustomPacketPayload {
        public static final Type<SyncCarryStatePayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_carry_state")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncCarryStatePayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncCarryStatePayload decode(RegistryFriendlyByteBuf buf) {
                return new SyncCarryStatePayload(
                        buf.readVarInt(),
                        buf.readVarInt(),
                        buf.readUtf(32),
                        buf.readUtf(128)
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncCarryStatePayload val) {
                buf.writeVarInt(val.carrierEntityId());
                buf.writeVarInt(val.carriedEntityId());
                buf.writeUtf(clampUtf(val.carryKind(), 32), 32);
                buf.writeUtf(clampUtf(val.crateItemId(), 128), 128);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record SyncSpottedEntitiesPayload(List<Integer> spottedEntityIds) implements CustomPacketPayload {
        public static final Type<SyncSpottedEntitiesPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_spotted_entities")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncSpottedEntitiesPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncSpottedEntitiesPayload decode(RegistryFriendlyByteBuf buf) {
                int cnt = Math.max(0, Math.min(256, buf.readVarInt()));
                List<Integer> ids = new ArrayList<>(cnt);
                for (int i = 0; i < cnt; i++) {
                    ids.add(buf.readVarInt());
                }
                return new SyncSpottedEntitiesPayload(ids);
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncSpottedEntitiesPayload val) {
                List<Integer> ids = val.spottedEntityIds();
                int cnt = ids == null ? 0 : Math.min(256, ids.size());
                buf.writeVarInt(cnt);
                if (ids != null) {
                    for (int i = 0; i < cnt; i++) {
                        Integer id = ids.get(i);
                        buf.writeVarInt(id == null ? -1 : id);
                    }
                }
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record Ping3DPayload(
            String senderName,
            double x,
            double y,
            double z,
            String kind,
            int ttlTicks
    ) implements CustomPacketPayload {
        public static final Type<Ping3DPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "ping_3d")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, Ping3DPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public Ping3DPayload decode(RegistryFriendlyByteBuf buf) {
                return new Ping3DPayload(
                        buf.readUtf(64),
                        buf.readDouble(),
                        buf.readDouble(),
                        buf.readDouble(),
                        buf.readUtf(32),
                        buf.readVarInt()
                );
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, Ping3DPayload val) {
                buf.writeUtf(clampUtf(val.senderName(), 64), 64);
                buf.writeDouble(Double.isFinite(val.x()) ? val.x() : 0.0);
                buf.writeDouble(Double.isFinite(val.y()) ? val.y() : 0.0);
                buf.writeDouble(Double.isFinite(val.z()) ? val.z() : 0.0);
                buf.writeUtf(clampUtf(val.kind(), 32), 32);
                buf.writeVarInt(Math.max(0, Math.min(600, val.ttlTicks())));
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record ShopTabEntry(String catId, String label) {
    }

    public record ShopOfferEntry(
            int index,
            String displayName,
            ItemStack sellStack,
            long copperCost,
            ItemStack buyMat1,
            ItemStack buyMat2,
            int ownedMat1,
            int ownedMat2,
            boolean isVirtualAmmo,
            boolean isInstantUpgrade,
            boolean canFitBag,
            String description,
            String prereqHint
    ) {
    }

    public record SyncShopCatalogPayload(
            String activeCat,
            String title,
            long personalCopper,
            long teamCopper,
            int freeSlots,
            List<ShopTabEntry> tabs,
            List<ShopOfferEntry> offers,
            String feedbackMsg,
            boolean feedbackError,
            String emptyHint
    ) implements CustomPacketPayload {
        public static final Type<SyncShopCatalogPayload> TYPE = new Type<>(
                ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "sync_shop_catalog")
        );

        public static final StreamCodec<RegistryFriendlyByteBuf, SyncShopCatalogPayload> STREAM_CODEC = new StreamCodec<>() {
            @Override
            public SyncShopCatalogPayload decode(RegistryFriendlyByteBuf buf) {
                String activeCat = buf.readUtf(64);
                String title = buf.readUtf(128);
                long personal = buf.readVarLong();
                long team = buf.readVarLong();
                int freeSlots = buf.readVarInt();
                int tabCnt = Math.max(0, Math.min(16, buf.readVarInt()));
                List<ShopTabEntry> tabs = new ArrayList<>(tabCnt);
                for (int i = 0; i < tabCnt; i++) {
                    tabs.add(new ShopTabEntry(buf.readUtf(64), buf.readUtf(64)));
                }
                int offerCnt = Math.max(0, Math.min(64, buf.readVarInt()));
                List<ShopOfferEntry> offers = new ArrayList<>(offerCnt);
                for (int i = 0; i < offerCnt; i++) {
                    int idx = buf.readVarInt();
                    String dname = buf.readUtf(160);
                    ItemStack sell = ItemStack.OPTIONAL_STREAM_CODEC.decode(buf);
                    long cost = buf.readVarLong();
                    ItemStack m1 = ItemStack.OPTIONAL_STREAM_CODEC.decode(buf);
                    ItemStack m2 = ItemStack.OPTIONAL_STREAM_CODEC.decode(buf);
                    int om1 = buf.readVarInt();
                    int om2 = buf.readVarInt();
                    boolean vAmmo = buf.readBoolean();
                    boolean instUp = buf.readBoolean();
                    boolean fitBag = buf.readBoolean();
                    String desc = buf.readUtf(160);
                    String prereq = buf.readUtf(128);
                    offers.add(new ShopOfferEntry(idx, dname, sell, cost, m1, m2, om1, om2, vAmmo, instUp, fitBag, desc, prereq));
                }
                String fbMsg = buf.readUtf(256);
                boolean fbErr = buf.readBoolean();
                String emptyHint = buf.readUtf(320);
                return new SyncShopCatalogPayload(activeCat, title, personal, team, freeSlots, tabs, offers, fbMsg, fbErr, emptyHint);
            }

            @Override
            public void encode(RegistryFriendlyByteBuf buf, SyncShopCatalogPayload val) {
                buf.writeUtf(clampUtf(val.activeCat(), 64), 64);
                buf.writeUtf(clampUtf(val.title(), 128), 128);
                buf.writeVarLong(Math.max(0L, val.personalCopper()));
                buf.writeVarLong(Math.max(0L, val.teamCopper()));
                buf.writeVarInt(Math.max(0, val.freeSlots()));
                List<ShopTabEntry> tabs = val.tabs();
                int tabCnt = (tabs == null) ? 0 : Math.min(16, tabs.size());
                buf.writeVarInt(tabCnt);
                for (int i = 0; i < tabCnt; i++) {
                    ShopTabEntry t = tabs.get(i);
                    buf.writeUtf(clampUtf(t == null ? "" : t.catId(), 64), 64);
                    buf.writeUtf(clampUtf(t == null ? "" : t.label(), 64), 64);
                }
                List<ShopOfferEntry> offers = val.offers();
                int offerCnt = (offers == null) ? 0 : Math.min(64, offers.size());
                buf.writeVarInt(offerCnt);
                for (int i = 0; i < offerCnt; i++) {
                    ShopOfferEntry o = offers.get(i);
                    buf.writeVarInt(o.index());
                    buf.writeUtf(clampUtf(o.displayName(), 160), 160);
                    ItemStack.OPTIONAL_STREAM_CODEC.encode(buf, o.sellStack() == null ? ItemStack.EMPTY : o.sellStack());
                    buf.writeVarLong(Math.max(0L, o.copperCost()));
                    ItemStack.OPTIONAL_STREAM_CODEC.encode(buf, o.buyMat1() == null ? ItemStack.EMPTY : o.buyMat1());
                    ItemStack.OPTIONAL_STREAM_CODEC.encode(buf, o.buyMat2() == null ? ItemStack.EMPTY : o.buyMat2());
                    buf.writeVarInt(Math.max(0, o.ownedMat1()));
                    buf.writeVarInt(Math.max(0, o.ownedMat2()));
                    buf.writeBoolean(o.isVirtualAmmo());
                    buf.writeBoolean(o.isInstantUpgrade());
                    buf.writeBoolean(o.canFitBag());
                    buf.writeUtf(clampUtf(o.description(), 160), 160);
                    buf.writeUtf(clampUtf(o.prereqHint(), 128), 128);
                }
                buf.writeUtf(clampUtf(val.feedbackMsg(), 256), 256);
                buf.writeBoolean(val.feedbackError());
                buf.writeUtf(clampUtf(val.emptyHint(), 320), 320);
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static ShopTabEntry makeShopTab(String catId, String label) {
        return new ShopTabEntry(catId == null ? "" : catId, label == null ? "" : label);
    }

    public static ShopOfferEntry makeShopOffer(
            int index,
            String displayName,
            ItemStack sellStack,
            long copperCost,
            ItemStack buyMat1,
            ItemStack buyMat2,
            int ownedMat1,
            int ownedMat2,
            boolean isVirtualAmmo,
            boolean isInstantUpgrade,
            boolean canFitBag
    ) {
        return makeShopOffer(
                index, displayName, sellStack, copperCost,
                buyMat1, buyMat2, ownedMat1, ownedMat2,
                isVirtualAmmo, isInstantUpgrade, canFitBag,
                "", ""
        );
    }

    public static ShopOfferEntry makeShopOffer(
            int index,
            String displayName,
            ItemStack sellStack,
            long copperCost,
            ItemStack buyMat1,
            ItemStack buyMat2,
            int ownedMat1,
            int ownedMat2,
            boolean isVirtualAmmo,
            boolean isInstantUpgrade,
            boolean canFitBag,
            String description,
            String prereqHint
    ) {
        return new ShopOfferEntry(
                index,
                displayName == null ? "" : displayName,
                sellStack == null ? ItemStack.EMPTY : sellStack,
                Math.max(0L, copperCost),
                buyMat1 == null ? ItemStack.EMPTY : buyMat1,
                buyMat2 == null ? ItemStack.EMPTY : buyMat2,
                Math.max(0, ownedMat1),
                Math.max(0, ownedMat2),
                isVirtualAmmo,
                isInstantUpgrade,
                canFitBag,
                description == null ? "" : description,
                prereqHint == null ? "" : prereqHint
        );
    }

    public static void sendShopCatalog(
            ServerPlayer sp,
            String activeCat,
            String title,
            long personalCopper,
            long teamCopper,
            int freeSlots,
            List<ShopTabEntry> tabs,
            List<ShopOfferEntry> offers,
            String feedbackMsg,
            boolean feedbackError
    ) {
        sendShopCatalog(
                sp, activeCat, title, personalCopper, teamCopper, freeSlots,
                tabs, offers, feedbackMsg, feedbackError, ""
        );
    }

    public static void sendShopCatalog(
            ServerPlayer sp,
            String activeCat,
            String title,
            long personalCopper,
            long teamCopper,
            int freeSlots,
            List<ShopTabEntry> tabs,
            List<ShopOfferEntry> offers,
            String feedbackMsg,
            boolean feedbackError,
            String emptyHint
    ) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncShopCatalogPayload(
                    activeCat, title, personalCopper, teamCopper, freeSlots, tabs, offers, feedbackMsg, feedbackError,
                    emptyHint == null ? "" : emptyHint
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void register(RegisterPayloadHandlersEvent event) {
        PayloadRegistrar registrar = event.registrar("starfall_structurize_bridge").versioned("8");
        registrar.playToServer(
                PlaceHoloWallPayload.TYPE,
                PlaceHoloWallPayload.STREAM_CODEC,
                StarfallHoloNetwork::handlePlaceWall
        );
        registrar.optional().playToServer(
                UiCommandPayload.TYPE,
                UiCommandPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleUiCommand
        );
        registrar.playToServer(
                TerminalActionPayload.TYPE,
                TerminalActionPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleTerminalAction
        );
        registrar.playToClient(
                SyncHudStatePayload.TYPE,
                SyncHudStatePayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientHudSync
        );
        registrar.playToClient(
                SyncDamagedGhostsPayload.TYPE,
                SyncDamagedGhostsPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientDamagedSync
        );
        registrar.playToClient(
                SyncTelemetryPayload.TYPE,
                SyncTelemetryPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientTelemetrySync
        );
        registrar.playToClient(
                SyncShopCatalogPayload.TYPE,
                SyncShopCatalogPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientShopSync
        );
        registrar.playToClient(
                OpenTerminalPayload.TYPE,
                OpenTerminalPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientOpenTerminal
        );
        registrar.playToClient(
                SyncCorridorTelemetryPayload.TYPE,
                SyncCorridorTelemetryPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientCorridorTelemetry
        );
        registrar.playToClient(
                SyncNpcVisualStatePayload.TYPE,
                SyncNpcVisualStatePayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientNpcVisualState
        );
        registrar.playToClient(
                NpcCalloutPayload.TYPE,
                NpcCalloutPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientNpcCallout
        );
        registrar.playToClient(
                SyncCarryStatePayload.TYPE,
                SyncCarryStatePayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientCarryState
        );
        registrar.playToClient(
                SyncSpottedEntitiesPayload.TYPE,
                SyncSpottedEntitiesPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientSpottedEntities
        );
        registrar.playBidirectional(
                Ping3DPayload.TYPE,
                Ping3DPayload.STREAM_CODEC,
                StarfallHoloNetwork::handlePing3D
        );
        registrar.playToClient(
                SyncContourGridPayload.TYPE,
                SyncContourGridPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientContourGrid
        );
        registrar.playToClient(
                SyncSandTableStatePayload.TYPE,
                SyncSandTableStatePayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientSandTableState
        );
        registrar.playToServer(
                SandTableActionPayload.TYPE,
                SandTableActionPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleSandTableAction
        );
        registrar.playToServer(
                HoloSpurActionPayload.TYPE,
                HoloSpurActionPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleHoloSpurAction
        );
        registrar.playToClient(
                SyncHoloSpursPayload.TYPE,
                SyncHoloSpursPayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientHoloSpurs
        );
    }

    public static void sendContourGrid(
            ServerPlayer sp,
            int campaignEpoch,
            int x0,
            int z0,
            int step,
            int width,
            int height,
            int yMin,
            int yMax,
            int seaLevel,
            byte[] gzipPayload
    ) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncContourGridPayload(
                    campaignEpoch, x0, z0, step, width, height, yMin, yMax, seaLevel, gzipPayload
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void sendSandTableState(
            ServerPlayer sp,
            int phase,
            String scale,
            String difficulty,
            String hqMode,
            int hqX,
            int hqY,
            int hqZ,
            int citX,
            int citZ,
            String lockHolderName,
            int cooldownTicksLeft,
            String radarJson
    ) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncSandTableStatePayload(
                    phase, scale, difficulty, hqMode, hqX, hqY, hqZ, citX, citZ, lockHolderName, cooldownTicksLeft, radarJson
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void sendHoloSpurs(
            ServerPlayer sp,
            String previewStatus,
            String errorZh,
            float lengthMeters,
            int alloyCost,
            List<BlockPos> ghostPositions,
            String spursJson
    ) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncHoloSpursPayload(
                    previewStatus, errorZh, lengthMeters, alloyCost,
                    ghostPositions == null ? List.of() : ghostPositions,
                    spursJson == null ? "[]" : spursJson
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void sendHoloSpursEncoded(
            ServerPlayer sp,
            String previewStatus,
            String errorZh,
            double lengthMeters,
            int alloyCost,
            String encodedCoords,
            String spursJson
    ) {
        List<BlockPos> list = new ArrayList<>();
        if (encodedCoords != null && !encodedCoords.isEmpty()) {
            String[] lines = encodedCoords.split("[;\n]");
            for (int i = 0; i < lines.length && list.size() < 512; i++) {
                String ln = lines[i].trim();
                if (ln.isEmpty()) continue;
                String[] parts = ln.split(",");
                if (parts.length < 3) continue;
                try {
                    list.add(new BlockPos(
                            Integer.parseInt(parts[0].trim()),
                            Integer.parseInt(parts[1].trim()),
                            Integer.parseInt(parts[2].trim())
                    ));
                } catch (NumberFormatException ignored) {
                }
            }
        }
        sendHoloSpurs(sp, previewStatus, errorZh, (float) lengthMeters, alloyCost, list, spursJson);
    }

    public static void sendCarryState(ServerPlayer sp, int carrierEntityId, int carriedEntityId, String carryKind, String crateItemId) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncCarryStatePayload(
                    carrierEntityId, carriedEntityId,
                    carryKind == null ? "" : carryKind,
                    crateItemId == null ? "" : crateItemId
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void broadcastCarryState(ServerLevel level, int carrierEntityId, int carriedEntityId, String carryKind, String crateItemId) {
        if (level == null) return;
        SyncCarryStatePayload pkt = new SyncCarryStatePayload(
                carrierEntityId, carriedEntityId,
                carryKind == null ? "" : carryKind,
                crateItemId == null ? "" : crateItemId
        );
        for (ServerPlayer sp : level.players()) {
            if (sp == null || sp.isRemoved()) continue;
            try {
                PacketDistributor.sendToPlayer(sp, pkt);
            } catch (Throwable ignored) {
            }
        }
    }

    public static void sendSpottedEntities(ServerPlayer sp, List<Integer> spottedEntityIds) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncSpottedEntitiesPayload(
                    spottedEntityIds == null ? List.of() : spottedEntityIds
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void broadcastPing3D(ServerLevel level, String senderName, double x, double y, double z, String kind, int ttlTicks) {
        if (level == null) return;
        Ping3DPayload pkt = new Ping3DPayload(
                senderName == null ? "" : senderName, x, y, z,
                kind == null ? "danger" : kind, ttlTicks > 0 ? ttlTicks : 160
        );
        for (ServerPlayer sp : level.players()) {
            if (sp == null || sp.isRemoved()) continue;
            try {
                PacketDistributor.sendToPlayer(sp, pkt);
            } catch (Throwable ignored) {
            }
        }
    }

    public static void sendPing3DToServer(double x, double y, double z, String kind, int ttlTicks) {
        if (FMLEnvironment.dist != Dist.CLIENT) return;
        try {
            PacketDistributor.sendToServer(new Ping3DPayload("", x, y, z, kind == null ? "danger" : kind, ttlTicks > 0 ? ttlTicks : 160));
        } catch (Throwable ignored) {
        }
    }

    public static void sendNpcVisualState(
            ServerPlayer sp,
            int entityId,
            String poseState,
            String role,
            String faction,
            String carriedItemId,
            boolean hasLaser,
            double laserX,
            double laserY,
            double laserZ,
            boolean hasGrenade,
            double grenadeX,
            double grenadeY,
            double grenadeZ,
            int grenadeWarnTicks
    ) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncNpcVisualStatePayload(
                    entityId,
                    poseState == null ? "" : poseState,
                    role == null ? "" : role,
                    faction == null ? "" : faction,
                    carriedItemId == null ? "" : carriedItemId,
                    hasLaser, laserX, laserY, laserZ,
                    hasGrenade, grenadeX, grenadeY, grenadeZ,
                    Math.max(0, grenadeWarnTicks)
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void broadcastNpcVisualState(
            ServerLevel level,
            int entityId,
            String poseState,
            String role,
            String faction,
            String carriedItemId,
            boolean hasLaser,
            double laserX,
            double laserY,
            double laserZ,
            boolean hasGrenade,
            double grenadeX,
            double grenadeY,
            double grenadeZ,
            int grenadeWarnTicks
    ) {
        if (level == null || level.isClientSide()) return;
        SyncNpcVisualStatePayload payload = new SyncNpcVisualStatePayload(
                entityId,
                poseState == null ? "" : poseState,
                role == null ? "" : role,
                faction == null ? "" : faction,
                carriedItemId == null ? "" : carriedItemId,
                hasLaser, laserX, laserY, laserZ,
                hasGrenade, grenadeX, grenadeY, grenadeZ,
                Math.max(0, grenadeWarnTicks)
        );
        for (ServerPlayer sp : level.players()) {
            if (sp == null || sp.isRemoved()) continue;
            try {
                PacketDistributor.sendToPlayer(sp, payload);
            } catch (Throwable ignored) {
            }
        }
    }

    public static void sendNpcCallout(
            ServerPlayer sp,
            int entityId,
            String squadId,
            String eventType,
            String shortText,
            int ttlTicks
    ) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new NpcCalloutPayload(
                    entityId,
                    squadId == null ? "" : squadId,
                    eventType == null ? "" : eventType,
                    shortText == null ? "" : shortText,
                    Math.max(0, ttlTicks)
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void broadcastNpcCallout(
            ServerLevel level,
            int entityId,
            String squadId,
            String eventType,
            String shortText,
            int ttlTicks
    ) {
        if (level == null || level.isClientSide()) return;
        NpcCalloutPayload payload = new NpcCalloutPayload(
                entityId,
                squadId == null ? "" : squadId,
                eventType == null ? "" : eventType,
                shortText == null ? "" : shortText,
                Math.max(0, ttlTicks)
        );
        for (ServerPlayer sp : level.players()) {
            if (sp == null || sp.isRemoved()) continue;
            try {
                PacketDistributor.sendToPlayer(sp, payload);
            } catch (Throwable ignored) {
            }
        }
    }

    public static void sendOpenTerminal(ServerPlayer sp, String terminalType, BlockPos pos, int outpostIdx, String payloadJson) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new OpenTerminalPayload(
                    terminalType == null ? "" : terminalType,
                    pos == null ? BlockPos.ZERO : pos,
                    outpostIdx,
                    payloadJson == null ? "{}" : payloadJson
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void sendCorridorTelemetry(ServerPlayer sp, double corridorDist, boolean inCorridor, int safeLimit, int activeConvoyHalted, int aaThreatDist) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncCorridorTelemetryPayload(
                    corridorDist, inCorridor, Math.max(0, safeLimit), Math.max(0, activeConvoyHalted), aaThreatDist
            ));
        } catch (Throwable ignored) {
        }
    }

    public static void sendHudState(ServerPlayer sp, long personalCopper, long teamCopper, Map<String, Integer> ammoCounts) {
        if (sp == null || sp.isRemoved()) return;
        try {
            CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(sp.getServer());
            boolean hasCore = pdata != null && pdata.contains("sb_core_x") && pdata.getBoolean("sb_core_built");
            int coreX = hasCore ? pdata.getInt("sb_core_x") : 0;
            int coreZ = hasCore ? pdata.getInt("sb_core_z") : 0;
            int wallLv = (pdata != null) ? pdata.getInt("sb_wall_lv") : 1;
            int baseHalf = StarfallWallPresets.getWallRadiusForLevel(wallLv) + 4;
            PacketDistributor.sendToPlayer(sp, new SyncHudStatePayload(personalCopper, teamCopper, ammoCounts, hasCore, coreX, coreZ, baseHalf));
        } catch (Throwable ignored) {
        }
    }

    public static void sendDamagedGhosts(ServerPlayer sp, List<GhostEntry> entries, long estimatedCopperCost) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncDamagedGhostsPayload(entries, estimatedCopperCost));
        } catch (Throwable ignored) {
        }
    }

    /** KubeJS-friendly helper accepting newline-separated "x,y,z,blockId" records. */
    public static void sendDamagedGhostsEncoded(ServerPlayer sp, String encodedLines, long estimatedCopperCost) {
        if (sp == null || sp.isRemoved()) return;
        List<GhostEntry> list = new ArrayList<>();
        if (encodedLines != null && !encodedLines.isEmpty()) {
            String[] lines = encodedLines.split("\n");
            for (int i = 0; i < lines.length && list.size() < 512; i++) {
                String ln = lines[i].trim();
                if (ln.isEmpty()) continue;
                String[] parts = ln.split(",", 4);
                if (parts.length < 4) continue;
                try {
                    int x = Integer.parseInt(parts[0].trim());
                    int y = Integer.parseInt(parts[1].trim());
                    int z = Integer.parseInt(parts[2].trim());
                    String spec = parts[3].trim();
                    list.add(new GhostEntry(new BlockPos(x, y, z), spec));
                } catch (NumberFormatException ignored) {
                }
            }
        }
        sendDamagedGhosts(sp, list, estimatedCopperCost);
    }

    public static void sendTelemetry(
            ServerPlayer sp,
            int day,
            boolean isNight,
            boolean isPaused,
            int coreHp,
            int coreMaxHp,
            int powerLv,
            int powerKw,
            boolean powerBlackout,
            String attackDirs,
            int outpostsFriendly,
            int outpostsTotal,
            int citadelPylons,
            int damagedCount,
            long damagedCost,
            int guardCount,
            String squadOrder
    ) {
        sendTelemetry(
                sp, day, isNight, isPaused, coreHp, coreMaxHp,
                powerLv, powerKw, powerBlackout, attackDirs,
                outpostsFriendly, outpostsTotal, citadelPylons,
                damagedCount, damagedCost, guardCount, squadOrder,
                0, "balanced", 0, false, 0
        );
    }

    public static void sendTelemetry(
            ServerPlayer sp,
            int day,
            boolean isNight,
            boolean isPaused,
            int coreHp,
            int coreMaxHp,
            int powerLv,
            int powerKw,
            boolean powerBlackout,
            String attackDirs,
            int outpostsFriendly,
            int outpostsTotal,
            int citadelPylons,
            int damagedCount,
            long damagedCost,
            int guardCount,
            String squadOrder,
            int turretLv,
            String turretMode,
            int turretKills,
            boolean bloodMoonActive,
            int enemyBatteriesAlive
    ) {
        sendTelemetry(
                sp, day, isNight, isPaused, coreHp, coreMaxHp,
                powerLv, powerKw, powerBlackout, attackDirs,
                outpostsFriendly, outpostsTotal, citadelPylons,
                damagedCount, damagedCost, guardCount, squadOrder,
                turretLv, turretMode, turretKills, bloodMoonActive, enemyBatteriesAlive,
                false, "", 0, 0, 0, 0, 0,
                "", false, 0, false, ""
        );
    }

    public static void sendTelemetry(
            ServerPlayer sp,
            int day,
            boolean isNight,
            boolean isPaused,
            int coreHp,
            int coreMaxHp,
            int powerLv,
            int powerKw,
            boolean powerBlackout,
            String attackDirs,
            int outpostsFriendly,
            int outpostsTotal,
            int citadelPylons,
            int damagedCount,
            long damagedCost,
            int guardCount,
            String squadOrder,
            int turretLv,
            String turretMode,
            int turretKills,
            boolean bloodMoonActive,
            int enemyBatteriesAlive,
            boolean contractActive,
            String contractType,
            int contractProgress,
            int contractGoal,
            int contractTimerSec,
            int bloodMoonPhase,
            int bmSappersAlive
    ) {
        sendTelemetry(
                sp, day, isNight, isPaused, coreHp, coreMaxHp,
                powerLv, powerKw, powerBlackout, attackDirs,
                outpostsFriendly, outpostsTotal, citadelPylons,
                damagedCount, damagedCost, guardCount, squadOrder,
                turretLv, turretMode, turretKills, bloodMoonActive, enemyBatteriesAlive,
                contractActive, contractType, contractProgress, contractGoal, contractTimerSec, bloodMoonPhase, bmSappersAlive,
                "", false, 0, false, ""
        );
    }

    public static void sendTelemetry(
            ServerPlayer sp,
            int day,
            boolean isNight,
            boolean isPaused,
            int coreHp,
            int coreMaxHp,
            int powerLv,
            int powerKw,
            boolean powerBlackout,
            String attackDirs,
            int outpostsFriendly,
            int outpostsTotal,
            int citadelPylons,
            int damagedCount,
            long damagedCost,
            int guardCount,
            String squadOrder,
            int turretLv,
            String turretMode,
            int turretKills,
            boolean bloodMoonActive,
            int enemyBatteriesAlive,
            boolean contractActive,
            String contractType,
            int contractProgress,
            int contractGoal,
            int contractTimerSec,
            int bloodMoonPhase,
            int bmSappersAlive,
            String mvpSummary,
            boolean shipyardBuilt,
            int orbitalExports,
            boolean airdropActive,
            String airdropPos
    ) {
        sendTelemetry(
                sp, day, isNight, isPaused, coreHp, coreMaxHp,
                powerLv, powerKw, powerBlackout, attackDirs,
                outpostsFriendly, outpostsTotal, citadelPylons,
                damagedCount, damagedCost, guardCount, squadOrder,
                turretLv, turretMode, turretKills, bloodMoonActive, enemyBatteriesAlive,
                contractActive, contractType, contractProgress, contractGoal, contractTimerSec, bloodMoonPhase, bmSappersAlive,
                mvpSummary, shipyardBuilt, orbitalExports, airdropActive, airdropPos,
                "armed_escort", 4
        );
    }

    public static void sendTelemetry(
            ServerPlayer sp,
            int day,
            boolean isNight,
            boolean isPaused,
            int coreHp,
            int coreMaxHp,
            int powerLv,
            int powerKw,
            boolean powerBlackout,
            String attackDirs,
            int outpostsFriendly,
            int outpostsTotal,
            int citadelPylons,
            int damagedCount,
            long damagedCost,
            int guardCount,
            String squadOrder,
            int turretLv,
            String turretMode,
            int turretKills,
            boolean bloodMoonActive,
            int enemyBatteriesAlive,
            boolean contractActive,
            String contractType,
            int contractProgress,
            int contractGoal,
            int contractTimerSec,
            int bloodMoonPhase,
            int bmSappersAlive,
            String mvpSummary,
            boolean shipyardBuilt,
            int orbitalExports,
            boolean airdropActive,
            String airdropPos,
            String convoyMode,
            int ambientCrewCount
    ) {
        sendTelemetry(
                sp, day, isNight, isPaused, coreHp, coreMaxHp,
                powerLv, powerKw, powerBlackout, attackDirs,
                outpostsFriendly, outpostsTotal, citadelPylons,
                damagedCount, damagedCost, guardCount, squadOrder,
                turretLv, turretMode, turretKills, bloodMoonActive, enemyBatteriesAlive,
                contractActive, contractType, contractProgress, contractGoal, contractTimerSec, bloodMoonPhase, bmSappersAlive,
                mvpSummary, shipyardBuilt, orbitalExports, airdropActive, airdropPos,
                convoyMode, ambientCrewCount, 0, 0, 0, 0, 0, 0
        );
    }

    public static void sendTelemetry(
            ServerPlayer sp,
            int day,
            boolean isNight,
            boolean isPaused,
            int coreHp,
            int coreMaxHp,
            int powerLv,
            int powerKw,
            boolean powerBlackout,
            String attackDirs,
            int outpostsFriendly,
            int outpostsTotal,
            int citadelPylons,
            int damagedCount,
            long damagedCost,
            int guardCount,
            String squadOrder,
            int turretLv,
            String turretMode,
            int turretKills,
            boolean bloodMoonActive,
            int enemyBatteriesAlive,
            boolean contractActive,
            String contractType,
            int contractProgress,
            int contractGoal,
            int contractTimerSec,
            int bloodMoonPhase,
            int bmSappersAlive,
            String mvpSummary,
            boolean shipyardBuilt,
            int orbitalExports,
            boolean airdropActive,
            String airdropPos,
            String convoyMode,
            int ambientCrewCount,
            int miningOutpostsFriendly,
            int miningOutpostsTotal,
            int miningCratesReady,
            int hqCratesDeposited,
            int activeConvoys,
            int haltedConvoys
    ) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncTelemetryPayload(
                    day, isNight, isPaused, coreHp, Math.max(1, coreMaxHp),
                    powerLv, powerKw, powerBlackout, attackDirs,
                    outpostsFriendly, outpostsTotal, citadelPylons,
                    damagedCount, Math.max(0L, damagedCost), guardCount, squadOrder,
                    Math.max(0, turretLv), turretMode == null ? "balanced" : turretMode,
                    Math.max(0, turretKills), bloodMoonActive, Math.max(0, enemyBatteriesAlive),
                    contractActive, contractType == null ? "" : contractType,
                    Math.max(0, contractProgress), Math.max(0, contractGoal),
                    Math.max(0, contractTimerSec), Math.max(0, bloodMoonPhase),
                    Math.max(0, bmSappersAlive),
                    mvpSummary == null ? "" : mvpSummary,
                    shipyardBuilt, Math.max(0, orbitalExports),
                    airdropActive, airdropPos == null ? "" : airdropPos,
                    convoyMode == null ? "armed_escort" : convoyMode,
                    Math.max(0, ambientCrewCount),
                    Math.max(0, miningOutpostsFriendly),
                    Math.max(0, miningOutpostsTotal),
                    Math.max(0, miningCratesReady),
                    Math.max(0, hqCratesDeposited),
                    Math.max(0, activeConvoys),
                    Math.max(0, haltedConvoys)
            ));
        } catch (Throwable ignored) {
        }
    }

    private static void handlePlaceWall(PlaceHoloWallPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (context.player() instanceof ServerPlayer sp && sp.level() instanceof ServerLevel sl) {
                HoloWallHandler custom = serverHoloWallHandler;
                if (custom != null && custom.handle(sl, sp, payload)) {
                    return;
                }
                StarfallWallPresets.placeOnServer(sl, sp, payload.presetId(), payload.origin(), payload.rotSteps());
            }
        });
    }

    private static void handleTerminalAction(TerminalActionPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (context.player() instanceof ServerPlayer sp && serverTerminalActionHandler != null) {
                serverTerminalActionHandler.handle(sp, payload);
            }
        });
    }

    private static void handleUiCommand(UiCommandPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (!(context.player() instanceof ServerPlayer sp)) return;
            String raw = payload.command();
            if (raw == null) return;
            String cmd = raw.trim();
            if (cmd.startsWith("/")) cmd = cmd.substring(1).trim();
            if (cmd.length() < 8 || cmd.length() > 160) return;
            if (!cmd.startsWith("bastion ")) return;
            for (int i = 0; i < cmd.length(); i++) {
                char c = cmd.charAt(i);
                if (c < 32 || c == 127) return;
            }
            MinecraftServer srv = sp.getServer();
            if (srv == null) return;
            // Preserves exact player permission level while bypassing vanilla chatSpamTickCount
            // so rapid shop clicks never kick non-OP players for disconnect.spam.
            srv.getCommands().performPrefixedCommand(sp.createCommandSourceStack(), "/" + cmd);
        });
    }

    private static void handleClientHudSync(SyncHudStatePayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientHudConsumer != null) {
                clientHudConsumer.accept(payload);
            }
        });
    }

    private static void handleClientDamagedSync(SyncDamagedGhostsPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientDamagedConsumer != null) {
                clientDamagedConsumer.accept(payload);
            }
        });
    }

    private static void handleClientTelemetrySync(SyncTelemetryPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientTelemetryConsumer != null) {
                clientTelemetryConsumer.accept(payload);
            }
        });
    }

    private static void handleClientShopSync(SyncShopCatalogPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientShopConsumer != null) {
                clientShopConsumer.accept(payload);
            }
        });
    }

    private static void handleClientOpenTerminal(OpenTerminalPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientOpenTerminalConsumer != null) {
                clientOpenTerminalConsumer.accept(payload);
            }
        });
    }

    private static void handleClientCorridorTelemetry(SyncCorridorTelemetryPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && !clientCorridorTelemetryConsumers.isEmpty()) {
                for (Consumer<SyncCorridorTelemetryPayload> c : clientCorridorTelemetryConsumers) {
                    if (c != null) {
                        c.accept(payload);
                    }
                }
            }
        });
    }

    private static void handleClientNpcVisualState(SyncNpcVisualStatePayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientNpcVisualStateConsumer != null) {
                clientNpcVisualStateConsumer.accept(payload);
            }
        });
    }

    private static void handleClientNpcCallout(NpcCalloutPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientNpcCalloutConsumer != null) {
                clientNpcCalloutConsumer.accept(payload);
            }
        });
    }

    private static void handleClientCarryState(SyncCarryStatePayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientCarryStateConsumer != null) {
                clientCarryStateConsumer.accept(payload);
            }
        });
    }

    private static void handleClientSpottedEntities(SyncSpottedEntitiesPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT) {
                CLIENT_SPOTTED_IDS.clear();
                if (payload != null && payload.spottedEntityIds() != null) {
                    for (Integer id : payload.spottedEntityIds()) {
                        if (id != null && id >= 0) CLIENT_SPOTTED_IDS.add(id);
                    }
                }
                if (clientSpottedEntitiesConsumer != null) {
                    clientSpottedEntitiesConsumer.accept(payload);
                }
            }
        });
    }

    private static void handlePing3D(Ping3DPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (context.player() instanceof ServerPlayer sp && sp.level() instanceof ServerLevel sl) {
                Ping3DPayload stamped = new Ping3DPayload(
                        sp.getGameProfile().getName(),
                        payload.x(), payload.y(), payload.z(),
                        payload.kind(),
                        payload.ttlTicks() > 0 ? payload.ttlTicks() : 160
                );
                for (Ping3DHandler h : serverPing3DHandlers) {
                    if (h != null) {
                        h.handle(sp, stamped);
                    }
                }
                for (ServerPlayer ally : sl.players()) {
                    if (ally == null || ally.isRemoved()) continue;
                    try {
                        PacketDistributor.sendToPlayer(ally, stamped);
                    } catch (Throwable ignored) {
                    }
                }
            } else if (FMLEnvironment.dist == Dist.CLIENT && clientPing3DConsumer != null) {
                clientPing3DConsumer.accept(payload);
            }
        });
    }

    private static void handleClientContourGrid(SyncContourGridPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientContourGridConsumer != null) {
                clientContourGridConsumer.accept(payload);
            }
        });
    }

    private static void handleClientSandTableState(SyncSandTableStatePayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientSandTableStateConsumer != null) {
                clientSandTableStateConsumer.accept(payload);
            }
        });
    }

    private static void handleSandTableAction(SandTableActionPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (context.player() instanceof ServerPlayer sp && serverSandTableActionHandler != null) {
                serverSandTableActionHandler.handle(sp, payload);
            }
        });
    }

    private static void handleHoloSpurAction(HoloSpurActionPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (context.player() instanceof ServerPlayer sp && serverHoloSpurActionHandler != null) {
                serverHoloSpurActionHandler.handle(sp, payload);
            }
        });
    }

    private static void handleClientHoloSpurs(SyncHoloSpursPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientHoloSpursConsumer != null) {
                clientHoloSpursConsumer.accept(payload);
            }
        });
    }
}
