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
                JsonObject obj = new JsonObject();
                obj.addProperty("bleeding", true);
                obj.addProperty("timeLeft", 60);
                StarfallHoloNetwork.sendOpenTerminal(sp, "downed", sp.blockPosition(), -1, obj.toString());
            } else if (!bleeding && wasDowned) {
                spData.putBoolean("sb_ui_downed_active", false);
            }
        }
    }

    public static void openTerminalWithState(ServerPlayer sp, String terminalType, BlockPos pos, int outpostIdx, String extraJson) {
        if (sp == null || terminalType == null) return;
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
                    sl, target.getId(), "SALUTE", role, "bastion", "",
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
        return root.toString();
    }

    private static int countFriendlyOutposts(CompoundTag pdata) {
        if (pdata == null) return 0;
        String rawTopo = pdata.getString("sb_wf_topology_json");
        if (rawTopo != null && !rawTopo.isEmpty() && rawTopo.charAt(0) == '{') {
            try {
                JsonObject topo = JsonParser.parseString(rawTopo).getAsJsonObject();
                if (topo.has("nodes") && topo.get("nodes").isJsonArray()) {
                    int count = 0;
                    for (JsonElement item : topo.getAsJsonArray("nodes")) {
                        if (!item.isJsonObject()) continue;
                        JsonObject nd = item.getAsJsonObject();
                        String own = nd.has("owner") && !nd.get("owner").isJsonNull() ? nd.get("owner").getAsString() : "";
                        if ("friendly".equals(own) || "player".equals(own)) {
                            count++;
                        }
                    }
                    return count;
                }
            } catch (Throwable ignored) {
            }
        }
        return pdata.getInt("sb_outpost_count");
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
