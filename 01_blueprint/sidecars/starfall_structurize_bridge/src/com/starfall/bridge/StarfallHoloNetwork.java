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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

public final class StarfallHoloNetwork {
    private static volatile Consumer<SyncHudStatePayload> clientHudConsumer = null;
    private static volatile Consumer<SyncDamagedGhostsPayload> clientDamagedConsumer = null;
    private static volatile Consumer<SyncTelemetryPayload> clientTelemetryConsumer = null;
    private static volatile Consumer<SyncShopCatalogPayload> clientShopConsumer = null;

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
                        buf.writeUtf(e.getKey() == null ? "" : e.getKey(), 128);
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
                        buf.writeUtf(ge.blockSpec() == null ? "minecraft:polished_deepslate" : ge.blockSpec(), 128);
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
            String airdropPos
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
                        buf.readUtf(64)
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
                buf.writeUtf(val.attackDirs() == null ? "" : val.attackDirs(), 64);
                buf.writeVarInt(val.outpostsFriendly());
                buf.writeVarInt(val.outpostsTotal());
                buf.writeVarInt(val.citadelPylons());
                buf.writeVarInt(val.damagedCount());
                buf.writeVarLong(Math.max(0L, val.damagedCost()));
                buf.writeVarInt(val.guardCount());
                buf.writeUtf(val.squadOrder() == null ? "hold" : val.squadOrder(), 32);
                buf.writeVarInt(val.turretLv());
                buf.writeUtf(val.turretMode() == null ? "balanced" : val.turretMode(), 24);
                buf.writeVarInt(val.turretKills());
                buf.writeBoolean(val.bloodMoonActive());
                buf.writeVarInt(val.enemyBatteriesAlive());
                buf.writeBoolean(val.contractActive());
                buf.writeUtf(val.contractType() == null ? "" : val.contractType(), 32);
                buf.writeVarInt(Math.max(0, val.contractProgress()));
                buf.writeVarInt(Math.max(0, val.contractGoal()));
                buf.writeVarInt(Math.max(0, val.contractTimerSec()));
                buf.writeVarInt(Math.max(0, val.bloodMoonPhase()));
                buf.writeVarInt(Math.max(0, val.bmSappersAlive()));
                buf.writeUtf(val.mvpSummary() == null ? "" : val.mvpSummary(), 256);
                buf.writeBoolean(val.shipyardBuilt());
                buf.writeVarInt(Math.max(0, val.orbitalExports()));
                buf.writeBoolean(val.airdropActive());
                buf.writeUtf(val.airdropPos() == null ? "" : val.airdropPos(), 64);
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
        PayloadRegistrar registrar = event.registrar("starfall_structurize_bridge").versioned("5");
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
                    airdropActive, airdropPos == null ? "" : airdropPos
            ));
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
}
