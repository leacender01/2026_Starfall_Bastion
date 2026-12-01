package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.network.PacketDistributor;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;
import net.neoforged.neoforge.network.handling.IPayloadContext;
import net.neoforged.neoforge.network.registration.PayloadRegistrar;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Consumer;

public final class StarfallHoloNetwork {
    private static volatile Consumer<SyncHudStatePayload> clientHudConsumer = null;

    private StarfallHoloNetwork() {
    }

    public static void setClientHudConsumer(Consumer<SyncHudStatePayload> consumer) {
        clientHudConsumer = consumer;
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

    public record SyncHudStatePayload(long personalCopper, long teamCopper, Map<String, Integer> ammoCounts) implements CustomPacketPayload {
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
                return new SyncHudStatePayload(personal, team, ammo);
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
                        buf.writeUtf(e.getKey() == null ? "" : e.getKey(), 128);
                        buf.writeVarInt(e.getValue() == null ? 0 : Math.max(0, e.getValue()));
                        written++;
                    }
                }
            }
        };

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void register(RegisterPayloadHandlersEvent event) {
        PayloadRegistrar registrar = event.registrar("starfall_structurize_bridge").versioned("1");
        registrar.playToServer(
                PlaceHoloWallPayload.TYPE,
                PlaceHoloWallPayload.STREAM_CODEC,
                StarfallHoloNetwork::handlePlaceWall
        );
        registrar.playToClient(
                SyncHudStatePayload.TYPE,
                SyncHudStatePayload.STREAM_CODEC,
                StarfallHoloNetwork::handleClientHudSync
        );
    }

    public static void sendHudState(ServerPlayer sp, long personalCopper, long teamCopper, Map<String, Integer> ammoCounts) {
        if (sp == null || sp.isRemoved()) return;
        try {
            PacketDistributor.sendToPlayer(sp, new SyncHudStatePayload(personalCopper, teamCopper, ammoCounts));
        } catch (Throwable ignored) {
        }
    }

    private static void handlePlaceWall(PlaceHoloWallPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (context.player() instanceof ServerPlayer sp && sp.level() instanceof ServerLevel sl) {
                StarfallWallPresets.placeOnServer(sl, sp, payload.presetId(), payload.origin(), payload.rotSteps());
            }
        });
    }

    private static void handleClientHudSync(SyncHudStatePayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (FMLEnvironment.dist == Dist.CLIENT && clientHudConsumer != null) {
                clientHudConsumer.accept(payload);
            }
        });
    }
}
