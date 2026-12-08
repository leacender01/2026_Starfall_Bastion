package com.starfall.bridge;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.tacz.guns.api.item.IGun;
import com.tacz.guns.api.item.attachment.AttachmentType;
import net.minecraft.core.BlockPos;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.component.CustomData;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import net.neoforged.neoforge.event.server.ServerStartingEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import team.creative.playerrevive.server.PlayerReviveServer;

import java.lang.reflect.Method;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * M5 Server-side Native Terminal Router & Zero-Chat Staff Bridge.
 * Persists all shared campaign state on server.persistentData via StarfallWallPresets.getKubeJsPersistentData.
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge")
public final class StarfallTerminalRouter {
    private static final Logger LOGGER = LoggerFactory.getLogger("StarfallTerminalRouter");
    private static final Map<String, KubeTerminalCallback> KUBE_HANDLERS = new ConcurrentHashMap<>();
    private static final Map<String, String> LAST_TERMINAL_SNAPSHOT = new ConcurrentHashMap<>();

    private static volatile boolean registered = false;
    private static volatile long lastInteractStamp = 0L;

    @FunctionalInterface
    public interface KubeTerminalCallback {
        void handle(ServerPlayer player, String terminalType, String actionId, String payloadJson, int outpostIdx, int x, int y, int z);
    }

    static {
        ensureRegistered();
    }

    private StarfallTerminalRouter() {
    }

    private static CompoundTag getServerPdata(MinecraftServer srv) {
        if (srv == null) return new CompoundTag();
        CompoundTag kjs = StarfallWallPresets.getKubeJsPersistentData(srv);
        return kjs != null ? kjs : new CompoundTag();
    }

    public static void ensureRegistered() {
        if (registered) return;
        registered = true;
        StarfallHoloNetwork.registerTerminalActionHandler(StarfallTerminalRouter::handleTerminalAction);
        StarfallHoloNetwork.registerSandTableActionHandler(StarfallTerminalRouter::handleSandTableAction);
        StarfallHoloNetwork.registerHoloSpurActionHandler(StarfallTerminalRouter::handleHoloSpurAction);
        StarfallHoloNetwork.registerPing3DHandler(StarfallTerminalRouter::handlePing3D);
        StarfallStructurizeBridge.registerTerminalNpcHandler(StarfallTerminalRouter::handleNpcInteract);
    }

    public static void registerKubeHandler(String terminalType, KubeTerminalCallback callback) {
        if (terminalType == null || terminalType.isEmpty() || callback == null) return;
        ensureRegistered();
        KUBE_HANDLERS.put(terminalType, callback);
    }

    @SubscribeEvent
    public static void onServerStarting(ServerStartingEvent event) {
        ensureRegistered();
    }

    @SubscribeEvent
    public static void onRightClickItem(PlayerInteractEvent.RightClickItem event) {
        if (event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        ItemStack stack = event.getItemStack();
        if (stack.isEmpty()) return;
        ResourceLocation id = BuiltInRegistries.ITEM.getKey(stack.getItem());
        if (id != null && "starfall_bastion".equals(id.getNamespace()) && "tactical_phone".equals(id.getPath())) {
            event.setCanceled(true);
            openTerminalWithState(sp, "tactical_phone", sp.blockPosition(), -1, buildLiveSnapshotJson(sp, "tactical_phone", -1));
        }
    }

    @SubscribeEvent
    public static void onServerTick(ServerTickEvent.Post event) {
        MinecraftServer srv = event.getServer();
        if (srv == null || (srv.getTickCount() % 20) != 0) return;
        CompoundTag data = getServerPdata(srv);

        boolean afkPaused = data.getBoolean("sb_afk_paused");
        if (afkPaused && srv.getPlayerCount() > 0) {
            boolean anyMoving = false;
            for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
                if (sp.getDeltaMovement().horizontalDistanceSqr() > 0.002) {
                    anyMoving = true;
                    break;
                }
            }
            if (anyMoving) {
                data.putBoolean("sb_afk_paused", false);
            }
        }

        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            boolean bleeding = StarfallBackpackBridge.isPlayerBleeding(sp);
            CompoundTag spData = ((IEntityExtension) (Object) sp).getPersistentData();
            boolean wasDowned = spData.getBoolean("sb_ui_downed_active");
            if (bleeding && !wasDowned) {
                spData.putBoolean("sb_ui_downed_active", true);
                int secLeft = 60;
                try {
                    int ticksLeft = PlayerReviveServer.timeLeft(sp);
                    if (ticksLeft > 0) secLeft = Math.max(1, (ticksLeft + 19) / 20);
                } catch (Throwable ignored) {
                }
                JsonObject obj = new JsonObject();
                obj.addProperty("bleeding", true);
                obj.addProperty("timeLeft", secLeft);
                StarfallHoloNetwork.sendOpenTerminal(sp, "downed", sp.blockPosition(), -1, obj.toString());
            } else if (!bleeding && wasDowned) {
                spData.putBoolean("sb_ui_downed_active", false);
                spData.putBoolean("sb_medic_requested", false);
                try {
                    net.minecraft.world.entity.player.Player.class
                            .getMethod("setForcedPose", net.minecraft.world.entity.Pose.class)
                            .invoke(sp, (Object) null);
                    if (sp.getPose() == net.minecraft.world.entity.Pose.SWIMMING) {
                        sp.setPose(net.minecraft.world.entity.Pose.STANDING);
                    }
                } catch (Throwable ignored) {
                }
                JsonObject obj = new JsonObject();
                obj.addProperty("bleeding", false);
                obj.addProperty("timeLeft", 0);
                StarfallHoloNetwork.sendOpenTerminal(sp, "downed", sp.blockPosition(), -1, obj.toString());
            }
        }
    }

    public static void openTerminalWithState(ServerPlayer sp, String terminalType, BlockPos pos, int outpostIdx, String extraJson) {
        if (sp == null || terminalType == null) return;
        if ("sand_table".equals(terminalType)) {
            StarfallWarfrontStore.syncContourToPlayer(sp);
            StarfallWarfrontStore.syncSandTableToPlayer(sp);
        }
        String payload = (extraJson == null || extraJson.isEmpty() || "{}".equals(extraJson))
                ? buildLiveSnapshotJson(sp, terminalType, outpostIdx)
                : extraJson;
        LAST_TERMINAL_SNAPSHOT.put(sp.getUUID() + ":" + terminalType, payload);
        StarfallHoloNetwork.sendOpenTerminal(sp, terminalType, pos == null ? sp.blockPosition() : pos, outpostIdx, payload);
    }

    public static boolean handleNpcInteract(ServerPlayer sp, Entity target, InteractionHand hand) {
        if (sp == null || target == null || hand != InteractionHand.MAIN_HAND) return false;
        CompoundTag pdata = ((IEntityExtension) (Object) target).getPersistentData();
        boolean isOfficer = pdata.getBoolean("sb_officer_npc")
                || target.getTags().contains("sb_officer_npc")
                || pdata.contains("sb_bay_role");
        boolean isAmbient = pdata.getBoolean("sb_ambient_crew")
                || target.getTags().contains("sb_ambient_crew");
        if (isAmbient) {
            return true;
        }
        if (!isOfficer) return false;

        long now = System.currentTimeMillis();
        if (now - lastInteractStamp < 200L) return true;
        lastInteractStamp = now;

        String role = pdata.getString("sb_bay_role");
        if (role.isEmpty()) role = pdata.getString("sb_npc_role");
        String terminalType = mapRoleToTerminal(role);
        int outpostIdx = pdata.contains("sb_outpost_idx") ? pdata.getInt("sb_outpost_idx") : -1;

        if (sp.level() instanceof ServerLevel sl) {
            StarfallHoloNetwork.broadcastNpcVisualState(
                    sl, target.getId(), "salute", role, "bastion", "",
                    false, 0, 0, 0, false, 0, 0, 0, 0
            );
        }
        openTerminalWithState(sp, terminalType, target.blockPosition(), outpostIdx, buildLiveSnapshotJson(sp, terminalType, outpostIdx));
        return true;
    }

    private static String mapRoleToTerminal(String role) {
        if (role == null) return "sand_table";
        String r = role.toLowerCase();
        if (r.contains("armory") || r.contains("ordnance") || r.contains("weapons")) return "armory";
        if (r.contains("medic") || r.contains("quarter") || r.contains("supply")) return "quartermaster";
        if (r.contains("garage") || r.contains("mech") || r.contains("vehicle")) return "garage";
        if (r.contains("tp") || r.contains("portal") || r.contains("relay")) return "tp_map";
        if (r.contains("outpost")) return "outpost";
        return "sand_table";
    }

    public static void handlePing3D(ServerPlayer sp, StarfallHoloNetwork.Ping3DPayload payload) {
        // Broadcast already performed by StarfallHoloNetwork.handlePing3D; StarfallCombatBridge handles nearby spotting.
    }

    public static void handleSandTableAction(ServerPlayer sp, StarfallHoloNetwork.SandTableActionPayload payload) {
        if (sp == null || payload == null) return;
        String action = payload.action() == null ? "" : payload.action();
        String arg0 = payload.arg0() == null ? "" : payload.arg0();
        String arg1 = payload.arg1() == null ? "" : payload.arg1();

        boolean phase0Only = switch (action) {
            case "set_scale", "reroll_t1", "reroll_t2", "reroll_t3", "confirm_phase1" -> true;
            default -> false;
        };
        boolean phase1Only = switch (action) {
            case "widen_edge", "widen_lane" -> true;
            default -> false;
        };

        int curPhase = StarfallWarfrontStore.getPhase();
        if (phase0Only && curPhase != 0) {
            sp.displayClientMessage(Component.literal("§e[指揮官沙盤] §f戰役已進入 Phase 1，該佈局指令僅限開戰前使用。"), true);
            StarfallWarfrontStore.syncSandTableToPlayer(sp);
            return;
        }
        if (phase1Only && curPhase < 1) {
            sp.displayClientMessage(Component.literal("§e[指揮官沙盤] §f請先確認開戰進入 Phase 1 後再進行道路拓寬。"), true);
            StarfallWarfrontStore.syncSandTableToPlayer(sp);
            return;
        }

        boolean mutating = phase0Only || phase1Only || "set_diff".equals(action);
        if (mutating) {
            if (!StarfallWarfrontStore.tryBeginSandTableAction(sp)) {
                StarfallWarfrontStore.syncSandTableToPlayer(sp);
                return;
            }
        }

        if ("inspect_damaged".equals(action)) {
            String coordsJson = StarfallWarfrontStore.getDamagedCoordsForEdge(arg0, 32);
            JsonObject msgObj = new JsonObject();
            msgObj.addProperty("edge", arg0);
            msgObj.addProperty("coords", coordsJson);
            sp.displayClientMessage(Component.literal(
                    "§e[沙盤報修座標] §f路段 §b" + arg0 + " §f待修位置: §7" + coordsJson), false);
        }

        JsonObject req = new JsonObject();
        req.addProperty("arg0", arg0);
        req.addProperty("arg1", arg1);
        String jsonStr = req.toString();
        BlockPos pos = sp.blockPosition();

        boolean handledKube = false;
        KubeTerminalCallback cb = KUBE_HANDLERS.get("sand_table");
        if (cb != null) {
            try {
                cb.handle(sp, "sand_table", action, jsonStr, -1, pos.getX(), pos.getY(), pos.getZ());
                handledKube = true;
            } catch (Throwable t) {
                LOGGER.warn("KubeJS sand_table handler error action={}", action, t);
            }
        }
        KubeTerminalCallback wildcard = KUBE_HANDLERS.get("*");
        if (wildcard != null) {
            try {
                wildcard.handle(sp, "sand_table", action, jsonStr, -1, pos.getX(), pos.getY(), pos.getZ());
                handledKube = true;
            } catch (Throwable t) {
                LOGGER.warn("KubeJS wildcard sand_table handler error action={}", action, t);
            }
        }

        // Fallback only if no KubeJS sand_table handler is registered
        if (!handledKube) {
            if ("set_scale".equals(action)) {
                StarfallWarfrontStore.setScale(arg0);
            } else if ("set_diff".equals(action)) {
                StarfallWarfrontStore.setDifficulty(arg0);
                CompoundTag pdata = getServerPdata(sp.getServer());
                pdata.putString("sb_difficulty", StarfallWarfrontStore.getDifficulty());
            } else if ("confirm_phase1".equals(action)) {
                StarfallWarfrontStore.setPhase(1);
            }
        }

        if (sp.level() instanceof ServerLevel sl) {
            StarfallWarfrontStore.broadcastSandTableState(sl);
        }
    }

    public static void handleHoloSpurAction(ServerPlayer sp, StarfallHoloNetwork.HoloSpurActionPayload payload) {
        if (sp == null || payload == null) return;
        String action = payload.action() == null ? "validate_preview" : payload.action();
        JsonObject req = new JsonObject();
        req.addProperty("action", action);
        req.addProperty("startX", payload.startX());
        req.addProperty("startY", payload.startY());
        req.addProperty("startZ", payload.startZ());
        req.addProperty("endX", payload.endX());
        req.addProperty("endY", payload.endY());
        req.addProperty("endZ", payload.endZ());
        req.addProperty("startYaw", payload.startYaw());
        String jsonStr = req.toString();

        KubeTerminalCallback cb = KUBE_HANDLERS.get("holo_spur");
        if (cb != null) {
            try {
                cb.handle(sp, "holo_spur", action, jsonStr, -1, payload.endX(), payload.endY(), payload.endZ());
                return;
            } catch (Throwable t) {
                LOGGER.warn("KubeJS holo_spur handler error action={}", action, t);
            }
        }

        // Built-in fallback validation if KubeJS M5 handler is not yet registered
        double dx = payload.endX() - payload.startX();
        double dy = payload.endY() - payload.startY();
        double dz = payload.endZ() - payload.startZ();
        double horiz = Math.hypot(dx, dz);
        double len = Math.sqrt(dx * dx + dy * dy + dz * dz);
        String status = "OK";
        String errZh = "";
        if (horiz > 80.0) {
            status = "TOO_LONG";
            errZh = "支線長度超過 80m 上限";
        } else if (horiz > 1.0 && Math.abs(dy) / horiz > 0.34) {
            status = "SLOPE_EXCEEDED";
            errZh = "坡度過陡（超過 1:3 上限）";
        } else if (sp.level() instanceof ServerLevel sl
                && !StarfallCorridorBridge.isInsideCorridor(sl, payload.endX() + 0.5, payload.endZ() + 0.5)) {
            status = "OUTSIDE_CORRIDOR";
            errZh = "終點超出 180m 戰術走廊範圍";
        }
        int alloyCost = Math.max(2, (int) Math.ceil(len / 8.0));
        StarfallHoloNetwork.sendHoloSpurs(sp, status, errZh, (float) len, alloyCost, java.util.List.of(), StarfallWarfrontStore.getSpursSummaryJson());
    }

    public static void handleTerminalAction(ServerPlayer sp, StarfallHoloNetwork.TerminalActionPayload payload) {
        if (sp == null || payload == null) return;
        String term = payload.terminalType() == null ? "" : payload.terminalType();
        String action = payload.actionId() == null ? "" : payload.actionId();
        String jsonStr = payload.payloadJson() == null || payload.payloadJson().isEmpty() ? "{}" : payload.payloadJson();
        BlockPos pos = payload.pos() == null ? sp.blockPosition() : payload.pos();
        int opIdx = payload.outpostIdx();

        boolean handledBuiltIn = false;
        if (!"citadel_icbm".equals(term)) {
            try {
                handledBuiltIn = handleBuiltInAction(sp, term, action, jsonStr, pos);
            } catch (Throwable t) {
                LOGGER.warn("Built-in action error term={} action={}", term, action, t);
            }
        }

        boolean handledKube = false;
        if (!handledBuiltIn) {
            KubeTerminalCallback cb = KUBE_HANDLERS.get(term);
            if (cb != null) {
                try {
                    cb.handle(sp, term, action, jsonStr, opIdx, pos.getX(), pos.getY(), pos.getZ());
                    handledKube = true;
                } catch (Throwable t) {
                    LOGGER.warn("KubeJS handler error term={} action={}", term, action, t);
                }
            }
            KubeTerminalCallback wildcard = KUBE_HANDLERS.get("*");
            if (wildcard != null) {
                try {
                    wildcard.handle(sp, term, action, jsonStr, opIdx, pos.getX(), pos.getY(), pos.getZ());
                    handledKube = true;
                } catch (Throwable t) {
                    LOGGER.warn("KubeJS wildcard handler error term={} action={}", term, action, t);
                }
            }
        }

        if ("citadel_icbm".equals(term) && !handledKube) {
            try {
                handleBuiltInAction(sp, term, action, jsonStr, pos);
                handledBuiltIn = true;
            } catch (Throwable t) {
                LOGGER.warn("Fallback citadel_icbm launch error", t);
            }
        }

        if (!handledBuiltIn && !handledKube && ("radial".equals(term) || "bastion_control".equals(term) || "shop".equals(term) || "tp_map".equals(term) || "airdrop_picker".equals(term))) {
            JsonObject req = safeParseJson(jsonStr);
            String cmd = getJsonStr(req, "command", "");
            if (cmd.startsWith("bastion ") && sp.getServer() != null) {
                sp.getServer().getCommands().performPrefixedCommand(sp.createCommandSourceStack(), cmd);
            }
        }
    }

    private static boolean handleBuiltInAction(ServerPlayer sp, String term, String action, String jsonStr, BlockPos pos) {
        MinecraftServer srv = sp.getServer();
        CompoundTag pdata = getServerPdata(srv);
        JsonObject req = safeParseJson(jsonStr);

        switch (term) {
            case "armory" -> {
                if ("switch_class".equals(action)) {
                    String cls = getJsonStr(req, "classId", "assault");
                    StarfallBackpackBridge.equipClassRig(sp, cls);
                    ((IEntityExtension) (Object) sp).getPersistentData().putString("sb_player_class", cls);
                    return true;
                } else if ("field_quick_swap".equals(action)) {
                    performFieldAttachmentQuickSwap(sp, getJsonStr(req, "mode", "scope"));
                    return true;
                } else if ("toggle_attachment".equals(action)) {
                    applyGunAttachment(sp, getJsonStr(req, "slot", "SCOPE"), getJsonStr(req, "attachmentId", ""));
                    return true;
                }
            }
            case "esc_settings" -> {
                if ("toggle_afk_pause".equals(action)) {
                    boolean next = !pdata.getBoolean("sb_afk_paused");
                    pdata.putBoolean("sb_afk_paused", next);
                    pdata.putString("sb_afk_pause_actor", sp.getName().getString());
                    return true;
                } else if ("toggle_pvp_ff".equals(action)) {
                    boolean next = !pdata.getBoolean("sb_friendly_fire");
                    syncFriendlyFireState(srv, pdata, next);
                    return true;
                } else if ("submit_feedback".equals(action)) {
                    String cat = getJsonStr(req, "category", "player_ui");
                    String msg = getJsonStr(req, "message", "");
                    if (!msg.isEmpty()) {
                        int day = (int) Math.max(1L, (sp.level().getDayTime() / 24000L) + 1L);
                        StarfallFeedbackBridge.submitFeedback(sp, cat, msg, "1.0.0", day,
                                pos.getX(), pos.getY(), pos.getZ(), false);
                    }
                    return true;
                }
            }
            case "turret_fire" -> {
                if ("fire".equals(action) || "turret_fire".equals(action) || action.isEmpty()) {
                    StarfallCbcTurretBridge.fireSeatedEmplacement(sp);
                    return true;
                }
            }
            case "downed" -> {
                if ("call_medic".equals(action)) {
                    ((IEntityExtension) (Object) sp).getPersistentData().putBoolean("sb_medic_requested", true);
                    if (sp.level() instanceof ServerLevel sl) {
                        StarfallHoloNetwork.broadcastNpcCallout(sl, sp.getId(), "player_squad", "MEDIC_SOS",
                                sp.getName().getString() + " 需要醫療支援！", 100);
                    }
                    return true;
                } else if ("give_up".equals(action)) {
                    invokePlayerReviveKill(sp);
                    return true;
                }
            }
            case "sand_table" -> {
                if ("set_convoy_mode".equals(action)) {
                    pdata.putString("sb_convoy_mode", getJsonStr(req, "mode", "armed_escort"));
                    return false; // Let KubeJS M3 handler also sync feedback
                } else if ("set_ambient_crew".equals(action)) {
                    int count = req.has("count") ? req.get("count").getAsInt() : 8;
                    pdata.putInt("sb_ambient_crew_count", Math.max(0, Math.min(12, count)));
                    return false;
                } else if ("toggle_pvp_ff".equals(action)) {
                    boolean next = !pdata.getBoolean("sb_friendly_fire");
                    syncFriendlyFireState(srv, pdata, next);
                    return true;
                } else if ("set_difficulty".equals(action)) {
                    String diff = normalizeDifficulty(getJsonStr(req, "difficulty", "standard"));
                    pdata.putString("sb_difficulty", diff);
                    return false;
                }
            }
            case "citadel_icbm" -> {
                if ("launch_icbm".equals(action) && sp.level() instanceof ServerLevel sl) {
                    return StarfallCitadelBridge.requestLaunchFromTerminal(sp, sl, pos);
                }
            }
            default -> {
            }
        }
        return false;
    }

    private static void syncFriendlyFireState(MinecraftServer srv, CompoundTag pdata, boolean enabled) {
        pdata.putBoolean("sb_friendly_fire", enabled);
        StarfallVehicleFleetHelper.setServerPvpFriendlyFire(enabled);
        try {
            Class<?> cb = Class.forName("com.starfall.bridge.StarfallCombatBridge");
            Method m = cb.getMethod("setFriendlyFireEnabled", MinecraftServer.class, boolean.class);
            m.invoke(null, srv, enabled);
        } catch (Throwable ignored) {
        }
    }

    private static String normalizeDifficulty(String raw) {
        if (raw == null) return "standard";
        return switch (raw.trim().toLowerCase()) {
            case "recruit", "relaxed" -> "relaxed";
            case "veteran", "standard" -> "standard";
            case "expert", "nightmare" -> "nightmare";
            case "hell", "apocalypse" -> "apocalypse";
            default -> "standard";
        };
    }

    private static void performFieldAttachmentQuickSwap(ServerPlayer sp, String mode) {
        ItemStack gun = sp.getMainHandItem();
        if (gun.isEmpty()) return;
        IGun iGun = IGun.getIGunOrNull(gun);
        if (iGun == null) {
            sp.displayClientMessage(Component.literal("[軍械] 主手需持 TaCZ 槍械才能快速切換配件"), true);
            return;
        }
        AttachmentType slot = "muzzle".equalsIgnoreCase(mode) ? AttachmentType.MUZZLE : AttachmentType.SCOPE;
        ResourceLocation cur = iGun.getAttachmentId(gun, slot);
        String curStr = cur == null ? "" : cur.toString();
        String targetAttId;
        if (slot == AttachmentType.SCOPE) {
            targetAttId = curStr.contains("sro_dot") ? "tacz:scope_acog_ta31"
                    : (curStr.contains("acog") ? "" : "tacz:sight_sro_dot");
        } else {
            targetAttId = curStr.contains("silence") ? "" : "tacz:muzzle_silence_mirage";
        }
        applyGunAttachment(sp, slot.name(), targetAttId);
    }

    private static void applyGunAttachment(ServerPlayer sp, String slotName, String attIdStr) {
        ItemStack gun = sp.getMainHandItem();
        if (gun.isEmpty()) return;
        IGun iGun = IGun.getIGunOrNull(gun);
        if (iGun == null) return;
        AttachmentType slot;
        try {
            slot = AttachmentType.valueOf(slotName.toUpperCase());
        } catch (IllegalArgumentException e) {
            slot = AttachmentType.SCOPE;
        }
        if (attIdStr == null || attIdStr.isEmpty()) {
            iGun.unloadAttachment(sp.registryAccess(), gun, slot);
            sp.displayClientMessage(Component.literal("[軍械] 已卸下 " + slot.name() + " 配件"), true);
            return;
        }
        Item attItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("tacz:attachment"));
        ItemStack attStack = new ItemStack(attItem);
        CompoundTag tag = new CompoundTag();
        tag.putString("AttachmentId", attIdStr);
        attStack.set(DataComponents.CUSTOM_DATA, CustomData.of(tag));
        if (iGun.allowAttachment(gun, attStack)) {
            iGun.installAttachment(sp.registryAccess(), gun, attStack);
            sp.displayClientMessage(Component.literal("[軍械] 已裝配: " + attIdStr), true);
        } else {
            sp.displayClientMessage(Component.literal("[軍械] 該槍型不相容此配件"), true);
        }
    }

    private static void invokePlayerReviveKill(ServerPlayer sp) {
        try {
            Class<?> prs = Class.forName("team.creative.playerrevive.server.PlayerReviveServer");
            Method kill = prs.getMethod("kill", net.minecraft.world.entity.player.Player.class);
            kill.invoke(null, sp);
        } catch (Throwable t) {
            sp.hurt(sp.damageSources().genericKill(), Float.MAX_VALUE);
        }
    }

    public static String buildLiveSnapshotJson(ServerPlayer sp, String terminalType, int outpostIdx) {
        JsonObject root = new JsonObject();
        MinecraftServer srv = sp.getServer();
        CompoundTag pdata = getServerPdata(srv);

        int friendlyOps = countFriendlyOutposts(pdata);
        pdata.putInt("sb_outpost_count", friendlyOps);

        int[] fleet = queryFleetUsage(sp, srv);

        root.addProperty("terminalType", terminalType);
        root.addProperty("outpostIdx", outpostIdx);
        root.addProperty("campaignStarted", pdata.getBoolean("sb_started") || pdata.getBoolean("sb_campaign_started"));
        root.addProperty("victoryAchieved", pdata.getBoolean("sb_victory") || pdata.getBoolean("sb_victory_achieved"));
        root.addProperty("difficulty", pdata.getString("sb_difficulty").isEmpty() ? "standard" : pdata.getString("sb_difficulty"));
        root.addProperty("hqLevel", Math.max(1, pdata.getInt("sb_wall_lv")));
        root.addProperty("copper", StarfallStructurizeBridge.queryPlayerCopper(sp));
        root.addProperty("convoyMode", pdata.getString("sb_convoy_mode").isEmpty() ? "armed_escort" : pdata.getString("sb_convoy_mode"));
        root.addProperty("ambientCrewCap", pdata.contains("sb_ambient_crew_count") ? pdata.getInt("sb_ambient_crew_count") : 4);
        root.addProperty("pvpFf", pdata.contains("sb_friendly_fire") ? pdata.getBoolean("sb_friendly_fire") : StarfallVehicleFleetHelper.isServerPvpFriendlyFire());
        root.addProperty("afkPaused", pdata.getBoolean("sb_afk_paused"));
        root.addProperty("citadelShields", pdata.getInt("sb_citadel_shields_alive"));
        root.addProperty("citadelBarrierDown", pdata.getBoolean("sb_citadel_barrier_down") || pdata.getBoolean("sb_citadel_link_unlocked"));
        String playerCls = ((IEntityExtension) (Object) sp).getPersistentData().getString("sb_player_class");
        root.addProperty("playerClass", playerCls.isEmpty() ? "assault" : playerCls);
        root.addProperty("powerUsed", pdata.getInt("sb_power_load_kw"));
        root.addProperty("powerCap", Math.max(60, pdata.getInt("sb_power_max_kw")));
        root.addProperty("coldUpdateVotes", pdata.getInt("sb_cold_update_votes"));
        root.addProperty("outpostCount", friendlyOps);
        root.addProperty("fleetUsed", fleet[0]);
        root.addProperty("fleetCap", fleet[1]);

        long serverTick = srv != null ? srv.getTickCount() : 0L;
        int dayCount = (int) Math.max(1L, (sp.level().getDayTime() / 24000L) + 1L);
        String wavePhase = pdata.getString("sb_wave_phase");
        if (wavePhase.isEmpty()) {
            wavePhase = sp.level().isNight() ? "night_assault" : "day_prep";
        }
        long personalCopper = StarfallStructurizeBridge.queryPlayerCopper(sp);
        long teamCopper = pdata.contains("sb_team_copper") ? pdata.getLong("sb_team_copper") : personalCopper;

        // Warfront topology + Sand-Table schema (backed by StarfallWarfrontStore)
        JsonArray wfNodes = StarfallWarfrontStore.getNodesSnapshot();
        JsonArray wfEdges = StarfallWarfrontStore.getEdgesSnapshot();

        JsonArray unlockedTechs = new JsonArray();
        for (String key : pdata.getAllKeys()) {
            if (key.startsWith("sb_res_") && pdata.getBoolean(key)) {
                unlockedTechs.add(key.substring("sb_res_".length()));
            }
        }
        int mffsLv = Math.max(0, pdata.getInt("sb_mffs_lv"));
        int powerLv = Math.max(0, pdata.getInt("sb_power_lv"));
        int turretLv = Math.max(0, pdata.getInt("sb_turret_lv"));
        int ae2Lv = pdata.contains("sb_ae2_lv")
                ? Math.max(0, pdata.getInt("sb_ae2_lv"))
                : (pdata.getBoolean("sb_ae2_unlocked") ? 1 : 0);
        if (mffsLv > 0 || pdata.getBoolean("sb_mffs_shield_built")) unlockedTechs.add("mffs");
        if (ae2Lv > 0 || pdata.getBoolean("sb_ae2_unlocked")) unlockedTechs.add("ae2");
        if (pdata.getInt("sb_tech_emp_lv") > 0) unlockedTechs.add("emp_tower");
        if (pdata.getInt("sb_tech_refinery_lv") > 0) unlockedTechs.add("refinery");
        if (pdata.getInt("sb_tech_biodome_lv") > 0) unlockedTechs.add("biodome");
        if (pdata.getInt("sb_tech_artillery_lv") > 0) unlockedTechs.add("artillery");

        int icbmCooldownSec = remainingCooldownSec(pdata, serverTick, "sb_citadel_icbm_cd_tick", "sb_icbm_cd_tick", "sb_ct_orbital_cd_tick");
        int overdriveCooldownSec = remainingCooldownSec(pdata, serverTick, "sb_overdrive_cd_tick", "sb_def_hub_cd_tick", null);

        root.add("warfrontNodes", wfNodes);
        root.add("warfrontEdges", wfEdges);
        root.add("baseZones", safeParseJsonArray(pdata.getString("sb_base_zones_json")));
        root.addProperty("baseOuterR", pdata.contains("sb_base_outer_r") ? Math.max(24, pdata.getInt("sb_base_outer_r")) : 26);
        root.add("activeConvoys", safeParseJsonArray(pdata.getString("sb_convoys_json")));
        root.add("activePings", safeParseJsonArray(pdata.getString("sb_active_pings_json")));
        root.addProperty("dayCount", dayCount);
        root.addProperty("wavePhase", wavePhase);
        root.add("unlockedTechs", unlockedTechs);
        root.addProperty("mffsLv", mffsLv);
        root.addProperty("powerLv", powerLv);
        root.addProperty("turretLv", turretLv);
        root.addProperty("ae2Lv", ae2Lv);
        root.addProperty("icbmCooldownSec", icbmCooldownSec);
        root.addProperty("overdriveCooldownSec", overdriveCooldownSec);

        // Outpost terminal schema (Contract #4)
        JsonObject opNode = null;
        if (outpostIdx >= 0 && outpostIdx < wfNodes.size() && wfNodes.get(outpostIdx).isJsonObject()) {
            opNode = wfNodes.get(outpostIdx).getAsJsonObject();
        } else if (outpostIdx >= 0) {
            for (JsonElement el : wfNodes) {
                if (el.isJsonObject()) {
                    JsonObject cand = el.getAsJsonObject();
                    if (cand.has("idx") && cand.get("idx").getAsInt() == outpostIdx) {
                        opNode = cand;
                        break;
                    }
                }
            }
        }
        String opName = opNode != null
                ? getJsonStr(opNode, "name", getJsonStr(opNode, "label", "前哨站 #" + (Math.max(0, outpostIdx) + 1)))
                : (outpostIdx >= 0 ? "前哨站 #" + (outpostIdx + 1) : "前哨陣地");
        String opOwner = opNode != null ? getJsonStr(opNode, "owner", "neutral") : "neutral";
        if (outpostIdx >= 0 && !pdata.getString("sb_wf_owner_" + outpostIdx).isEmpty()) {
            opOwner = pdata.getString("sb_wf_owner_" + outpostIdx);
        }
        int outpostLv = (outpostIdx >= 0 && pdata.contains("sb_wf_main_lv_" + outpostIdx))
                ? Math.max(0, pdata.getInt("sb_wf_main_lv_" + outpostIdx))
                : getNodeInt(opNode, "outpostLv", "lv", (outpostIdx >= 0 && pdata.getBoolean("sb_wf_built_" + outpostIdx)) ? 1 : 0);
        int upkeepPct = (outpostIdx >= 0 && pdata.contains("sb_wf_upkeep_" + outpostIdx))
                ? Math.max(0, Math.min(100, pdata.getInt("sb_wf_upkeep_" + outpostIdx)))
                : Math.max(0, Math.min(100, getNodeInt(opNode, "upkeepPct", "upkeep", 100)));
        int resupplyLv = (outpostIdx >= 0 && pdata.contains("sb_wf_resupply_lv_" + outpostIdx))
                ? Math.max(0, pdata.getInt("sb_wf_resupply_lv_" + outpostIdx))
                : getNodeInt(opNode, "resupplyLv", "resupply_lv", 0);
        int ammoLv = (outpostIdx >= 0 && pdata.contains("sb_wf_ammo_lv_" + outpostIdx))
                ? Math.max(0, pdata.getInt("sb_wf_ammo_lv_" + outpostIdx))
                : getNodeInt(opNode, "ammoLv", "ammo_lv", 0);
        int vehDepotLv = (outpostIdx >= 0 && pdata.contains("sb_wf_veh_depot_lv_" + outpostIdx))
                ? Math.max(0, pdata.getInt("sb_wf_veh_depot_lv_" + outpostIdx))
                : getNodeInt(opNode, "vehDepotLv", "vehicleLv", 0);
        String specBranch = (outpostIdx >= 0 && !pdata.getString("sb_op_spec_" + outpostIdx).isEmpty())
                ? pdata.getString("sb_op_spec_" + outpostIdx)
                : getJsonStr(opNode, "specBranch", getJsonStr(opNode, "spec", "none"));
        if (specBranch.isEmpty()) specBranch = "none";
        int garrisonCount = (outpostIdx >= 0 && pdata.contains("sb_wf_garrison_lv_" + outpostIdx))
                ? Math.max(0, pdata.getInt("sb_wf_garrison_lv_" + outpostIdx))
                : getNodeInt(opNode, "garrisonCount", "guardCount", 0);
        int garrisonCap = Math.max(2, getNodeInt(opNode, "garrisonCap", "guardCap", 4));
        int roadTier = outpostIdx >= 0 && pdata.contains("sb_road_tier_" + outpostIdx)
                ? Math.max(1, pdata.getInt("sb_road_tier_" + outpostIdx))
                : Math.max(1, getNodeInt(opNode, "roadTier", "road_tier", 1));
        int minSubLv = Math.min(resupplyLv, Math.min(ammoLv, vehDepotLv));
        int nextUpgradeCost = opNode != null && opNode.has("nextUpgradeCost")
                ? opNode.get("nextUpgradeCost").getAsInt()
                : (160 + minSubLv * 140);

        root.addProperty("outpostName", opName);
        root.addProperty("outpostOwner", opOwner);
        root.addProperty("outpostLv", outpostLv);
        root.addProperty("upkeepPct", upkeepPct);
        root.addProperty("resupplyLv", resupplyLv);
        root.addProperty("ammoLv", ammoLv);
        root.addProperty("vehDepotLv", vehDepotLv);
        root.addProperty("vehicleLv", vehDepotLv);
        root.addProperty("specBranch", specBranch);
        root.addProperty("garrisonCount", garrisonCount);
        root.addProperty("guardCount", garrisonCount);
        root.addProperty("garrisonCap", garrisonCap);
        root.addProperty("guardCap", garrisonCap);
        root.addProperty("roadTier", roadTier);
        root.addProperty("nextUpgradeCost", nextUpgradeCost);

        // Quartermaster schema (Contract #4)
        int resupplyCooldownSec = remainingCooldownSec(pdata, serverTick, "sb_qm_supply_cd_until", "sb_turret_resupply_cd", "sb_qm_resupply_cd_tick");
        int medkitStock = Math.max(0, pdata.getInt("sb_medkit_stock")) + countPlayerMedkits(sp);
        int alloyStock = pdata.contains("sb_team_alloy")
                ? Math.max(0, pdata.getInt("sb_team_alloy"))
                : Math.max(0, pdata.getInt("sb_hq_alloy_crates_deposited"));
        int techCoreStock = pdata.contains("sb_tech_core_stock")
                ? Math.max(0, pdata.getInt("sb_tech_core_stock"))
                : Math.max(0, pdata.getInt("sb_team_tech_core"));
        int ammoPoolTotal = queryTotalVirtualAmmo(sp);
        root.addProperty("teamCopper", teamCopper);
        root.addProperty("personalCopper", personalCopper);
        root.addProperty("alloyStock", alloyStock);
        root.addProperty("techCoreStock", techCoreStock);
        root.addProperty("ammoPoolTotal", ammoPoolTotal);
        root.addProperty("resupplyCooldownSec", resupplyCooldownSec);
        root.addProperty("supplyCooldownSec", resupplyCooldownSec);
        root.addProperty("medkitStock", medkitStock);
        root.add("activeBuffs", safeParseJsonArray(pdata.getString("sb_active_buffs_json")));

        // Garage schema (Contract #4)
        int repairCooldownSec = remainingCooldownSec(pdata, serverTick, "sb_garage_repair_cd_until", null, null);
        int airdropCooldownSec = remainingCooldownSec(pdata, serverTick, "sb_airdrop_cd_tick", "sb_airdrop_cd_until", null);
        int garageSpawnCooldownSec = remainingCooldownSec(pdata, serverTick, "sb_garage_spawn_cd_tick", "sb_garage_cd_tick", "sb_garage_repair_cd_until");
        int[] vCounts = countActiveVehicleClasses(sp.level());
        JsonArray ownedVehicles = safeParseJsonArray(pdata.getString("sb_garage_vehicles_json"));
        if (ownedVehicles.isEmpty()) {
            ownedVehicles = safeParseJsonArray(pdata.getString("sb_vehicle_fleet_json"));
        }
        boolean depotUnlocked = pdata.getBoolean("sb_garage_unlocked")
                || pdata.getBoolean("sb_garage_depot_unlocked")
                || pdata.getInt("sb_wall_lv") >= 2;
        root.add("ownedVehicles", ownedVehicles);
        root.addProperty("depotUnlocked", depotUnlocked);
        root.addProperty("repairCooldownSec", repairCooldownSec);
        root.addProperty("activeTrucks", vCounts[0]);
        root.addProperty("activeTanks", vCounts[1]);
        root.addProperty("activeHelis", vCounts[2]);
        root.addProperty("airdropCooldownSec", airdropCooldownSec);
        root.addProperty("garageSpawnCooldownSec", garageSpawnCooldownSec);
        root.addProperty("convoyHaltedCount", Math.max(0, pdata.getInt("sb_convoy_halted_count")));

        return root.toString();
    }

    private static int remainingCooldownSec(CompoundTag pdata, long serverTick, String k1, String k2, String k3) {
        if (pdata == null) return 0;
        long bestUntil = 0L;
        for (String k : new String[]{k1, k2, k3}) {
            if (k != null && pdata.contains(k)) {
                long v = pdata.getLong(k);
                if (v == 0L) v = pdata.getInt(k);
                if (v > bestUntil) bestUntil = v;
            }
        }
        return bestUntil > serverTick ? (int) ((bestUntil - serverTick + 19L) / 20L) : 0;
    }

    private static int queryTotalVirtualAmmo(ServerPlayer sp) {
        if (sp == null) return 0;
        try {
            Map<String, Integer> map = StarfallVirtualAmmo.getAmmoMap(sp);
            int sum = 0;
            if (map != null) {
                for (Integer v : map.values()) {
                    if (v != null && v > 0) sum += v;
                }
            }
            return sum;
        } catch (Throwable ignored) {
            return 0;
        }
    }

    private static int[] countActiveVehicleClasses(net.minecraft.world.level.Level lvl) {
        int trucks = 0;
        int tanks = 0;
        int helis = 0;
        if (!(lvl instanceof ServerLevel sl)) return new int[]{0, 0, 0};
        try {
            for (Entity e : sl.getAllEntities()) {
                if (e == null || !e.isAlive()) continue;
                ResourceLocation id = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
                if (id == null) continue;
                String ns = id.getNamespace();
                if (!"superbwarfare".equals(ns) && !"fcp".equals(ns) && !"automobility".equals(ns)) continue;
                String path = id.getPath().toLowerCase();
                if (path.contains("heli") || path.contains("vtol") || path.contains("ah_") || path.contains("mi_")
                        || path.contains("drone") || path.contains("plane") || path.contains("jet") || path.contains("annihilator")) {
                    helis++;
                } else if (path.contains("tank") || path.contains("yx_") || path.contains("bmp") || path.contains("apc")
                        || path.contains("ifv") || path.contains("lav") || path.contains("m1a") || path.contains("t90")
                        || path.contains("bradley") || path.contains("prism")) {
                    tanks++;
                } else if (path.contains("truck") || path.contains("car") || path.contains("rover") || path.contains("jeep")
                        || path.contains("automobile") || path.contains("wheel") || path.contains("buggy") || path.contains("sedan")) {
                    trucks++;
                }
            }
        } catch (Throwable ignored) {
        }
        return new int[]{trucks, tanks, helis};
    }

    private static JsonArray safeParseJsonArray(String json) {
        try {
            if (json == null || json.isEmpty()) return new JsonArray();
            JsonElement el = JsonParser.parseString(json);
            return el.isJsonArray() ? el.getAsJsonArray() : new JsonArray();
        } catch (Throwable t) {
            return new JsonArray();
        }
    }

    private static int getNodeInt(JsonObject node, String k1, String k2, int def) {
        if (node == null) return def;
        if (node.has(k1) && !node.get(k1).isJsonNull()) {
            try { return node.get(k1).getAsInt(); } catch (Throwable ignored) {}
        }
        if (k2 != null && node.has(k2) && !node.get(k2).isJsonNull()) {
            try { return node.get(k2).getAsInt(); } catch (Throwable ignored) {}
        }
        return def;
    }

    private static int countPlayerMedkits(ServerPlayer sp) {
        if (sp == null) return 0;
        int total = 0;
        for (int i = 0; i < sp.getInventory().getContainerSize(); i++) {
            ItemStack st = sp.getInventory().getItem(i);
            if (st.isEmpty()) continue;
            ResourceLocation id = BuiltInRegistries.ITEM.getKey(st.getItem());
            if (id != null && ("superbwarfare:medical_kit".equals(id.toString())
                    || "minecraft:golden_apple".equals(id.toString()))) {
                total += st.getCount();
            }
        }
        return total;
    }

    private static int countFriendlyOutposts(CompoundTag pdata) {
        int storeFriendly = StarfallWarfrontStore.getFriendlyOutpostCount();
        if (storeFriendly > 0 || StarfallWarfrontStore.getTotalOutpostCount() > 0) {
            return storeFriendly;
        }
        return pdata == null ? 0 : pdata.getInt("sb_outpost_count");
    }

    private static int[] queryFleetUsage(ServerPlayer sp, MinecraftServer srv) {
        int used = 0;
        int cap = srv != null ? Math.max(3, srv.getPlayerCount() * 2 + 1) : 3;
        try {
            Class<?> lb = Class.forName("com.starfall.bridge.StarfallLogisticsBridge");
            if (sp != null && sp.level() instanceof ServerLevel sl) {
                Object cntObj = lb.getMethod("getActivePlayerVehicleCount", ServerLevel.class).invoke(null, sl);
                if (cntObj instanceof Number n) used = n.intValue();
            }
            if (srv != null) {
                Object capObj = lb.getMethod("getFleetCap", MinecraftServer.class).invoke(null, srv);
                if (capObj instanceof Number n) cap = Math.max(1, n.intValue());
            }
            return new int[]{used, cap};
        } catch (Throwable ignored) {
        }
        return new int[]{used, cap};
    }

    private static JsonObject safeParseJson(String json) {
        try {
            if (json == null || json.isEmpty()) return new JsonObject();
            return JsonParser.parseString(json).getAsJsonObject();
        } catch (Throwable t) {
            return new JsonObject();
        }
    }

    private static String getJsonStr(JsonObject obj, String key, String def) {
        return obj != null && obj.has(key) && !obj.get(key).isJsonNull() ? obj.get(key).getAsString() : def;
    }
}
