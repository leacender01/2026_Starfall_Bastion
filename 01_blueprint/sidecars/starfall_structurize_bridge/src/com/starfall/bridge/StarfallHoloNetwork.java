package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;
import net.neoforged.neoforge.network.handling.IPayloadContext;
import net.neoforged.neoforge.network.registration.PayloadRegistrar;

public final class StarfallHoloNetwork {
    private StarfallHoloNetwork() {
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

    public static void register(RegisterPayloadHandlersEvent event) {
        PayloadRegistrar registrar = event.registrar("starfall_structurize_bridge").versioned("1");
        registrar.playToServer(
                PlaceHoloWallPayload.TYPE,
                PlaceHoloWallPayload.STREAM_CODEC,
                StarfallHoloNetwork::handlePlaceWall
        );
    }

    private static void handlePlaceWall(PlaceHoloWallPayload payload, IPayloadContext context) {
        context.enqueueWork(() -> {
            if (context.player() instanceof ServerPlayer sp && sp.level() instanceof ServerLevel sl) {
                StarfallWallPresets.placeOnServer(sl, sp, payload.presetId(), payload.origin(), payload.rotSteps());
            }
        });
    }
}
