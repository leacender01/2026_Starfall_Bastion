package com.starfall.bridge;

import com.atsuishio.superbwarfare.data.vehicle.subdata.VehicleType;
import com.atsuishio.superbwarfare.entity.vehicle.base.VehicleEntity;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.component.DataComponentMap;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;
import net.minecraft.nbt.ByteArrayTag;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.DoubleTag;
import net.minecraft.nbt.FloatTag;
import net.minecraft.nbt.IntArrayTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.LongArrayTag;
import net.minecraft.nbt.NumericTag;
import net.minecraft.nbt.StringTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.Container;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.PathfinderMob;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.CustomData;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.entity.PersistentEntitySectionManager;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.CommandEvent;
import net.neoforged.neoforge.event.entity.EntityJoinLevelEvent;
import net.neoforged.neoforge.event.entity.EntityLeaveLevelEvent;
import net.neoforged.neoforge.event.entity.EntityMountEvent;
import net.neoforged.neoforge.event.entity.living.LivingDeathEvent;
import net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent;
import net.neoforged.neoforge.event.entity.player.AttackEntityEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import net.neoforged.neoforge.event.level.ExplosionEvent;
import net.neoforged.neoforge.event.server.ServerStoppingEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * M3 Logistics & Carry Bridge:
 * - Native Two-Arm 3D Strategic Crate Carry (weapon holstered, slowness, truck bed load/unload, HQ forge & outpost upkeep hook)
 * - Anti-cheese rally/suicide-home guard, disconnect/death crate drop, and tri-protection (fire/blast/no-despawn)
 * - Charter Row 7 airlift ban (#starfall_bastion:heavy_crates rejected on aircraft)
 * - Highway speed buff (Lv2/Lv3) & Lv0 mud drag
 * - Foxhole proximity auto-refuel & 3s Repair Hammer vehicle flip
 * - Independent player fleet cap & Garage remote empty-vehicle tow + 15m unattended road-blocker auto-tow
 * - VTOL 18-22m clearance layer controller & radar spotting sync for CelesTech drones
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge")
public final class StarfallLogisticsBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger("StarfallLogisticsBridge");

    public static final String CRATE_ALLOY = "starfall_bastion:refined_alloy_crate";
    public static final String CRATE_AMMO = "starfall_bastion:ammo_supply_crate";
    public static final String CRATE_MEDICAL = "starfall_bastion:medical_supply_crate";
    public static final String CRATE_FOXHOLE = "starfall_bastion:foxhole_crate";
    public static final String CRATE_MG = "starfall_bastion:mg_emplacement";
    public static final String CRATE_ARTILLERY = "starfall_bastion:field_artillery";

    public static final Set<String> CARRYABLE_CRATES = Set.of(
            CRATE_ALLOY,
            CRATE_AMMO,
            CRATE_MEDICAL
    );

    public static final Set<String> HEAVY_CRATES = Set.of(
            CRATE_ALLOY,
            CRATE_AMMO,
            CRATE_MEDICAL,
            CRATE_FOXHOLE,
            CRATE_MG,
            CRATE_ARTILLERY
    );

    public static final String NBT_CARRYING_CRATE = "sb_carrying_crate";
    public static final String NBT_CARRYING_CRATE_DATA = "sb_carrying_crate_data";
    public static final String NBT_TRUCK_CRATES = "sb_truck_crates";
    public static final String NBT_TRUCK_CRATE_DATA = "sb_truck_crate_data";
    public static final String NBT_LAST_COMBAT_TICK = "sb_last_combat_tick";
    public static final String NBT_ROAD_IDLE_TICKS = "sb_road_idle_ticks";
    public static final String NBT_FLEET_OWNER = "sb_fleet_owner";

    public static final int TRUCK_MIN_CAPACITY = 4;
    public static final int TRUCK_DEFAULT_CAPACITY = 8;
    public static final int TRUCK_MAX_CAPACITY = 12;

    private record CarriedCrateInfo(String crateId, CompoundTag customData) {
    }

    private record OutpostUnloadInfo(int x, int z, String crateId, CompoundTag customData) {
    }

    private static final Map<UUID, CarriedCrateInfo> CARRIED_CRATE_BY_PLAYER = new ConcurrentHashMap<>();
    private static final Map<UUID, FlipProgress> FLIP_PROGRESS = new ConcurrentHashMap<>();
    private static final Map<UUID, Integer> PENDING_FORGE_DEPOSITS = new ConcurrentHashMap<>();
    private static final Map<UUID, List<CarriedCrateInfo>> PENDING_FORGE_DEPOSIT_DETAILS = new ConcurrentHashMap<>();
    private static final Map<UUID, List<OutpostUnloadInfo>> PENDING_OUTPOST_UNLOADS = new ConcurrentHashMap<>();
    private static volatile Field fServerLevelEntityManager = null;
    private static volatile boolean entityManagerChecked = false;

    private static volatile boolean fleetCallbackRegistered = false;
    private static volatile Class<?> dronCombateClass = null;
    private static volatile boolean dronReflectionChecked = false;
    private static volatile Method mDronEstado = null;
    private static volatile Method mDronOrigenPatrulla = null;
    private static volatile Method mDronSetOrigenPatrulla = null;
    private static volatile Method mDronHangar = null;
    private static volatile Method mDronRegresando = null;
    private static volatile Field fDronObjetivo = null;

    private static final class FlipProgress {
        UUID vehicleUuid;
        long lastInteractTick;
        int holdTicks;
    }

    static {
        ensureFleetCallbackRegistered();
    }

    private StarfallLogisticsBridge() {
    }

    private static void ensureFleetCallbackRegistered() {
        if (fleetCallbackRegistered) return;
        fleetCallbackRegistered = true;
        StarfallVehicleFleetHelper.registerFleetReleaseCallback(StarfallLogisticsBridge::handleVehicleCombatDestroy);
    }

    // ---------------------------------------------------------------------
    // Two-Arm Carry Public APIs
    // ---------------------------------------------------------------------

    public static boolean isCarryableCrateId(String id) {
        return id != null && CARRYABLE_CRATES.contains(id);
    }

    public static boolean isHeavyCrateId(String id) {
        return id != null && HEAVY_CRATES.contains(id);
    }

    public static boolean isHeavyCrateStack(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        return key != null && isHeavyCrateId(key.toString());
    }

    public static boolean isCarryingCrate(Player player) {
        if (player == null) return false;
        CarriedCrateInfo info = CARRIED_CRATE_BY_PLAYER.get(player.getUUID());
        if (info != null && info.crateId() != null && !info.crateId().isEmpty()) return true;
        try {
            CompoundTag pd = ((IEntityExtension) player).getPersistentData();
            String nbtCrate = pd.getString(NBT_CARRYING_CRATE);
            if (!nbtCrate.isEmpty() && isCarryableCrateId(nbtCrate)) {
                CompoundTag data = pd.contains(NBT_CARRYING_CRATE_DATA, Tag.TAG_COMPOUND)
                        ? pd.getCompound(NBT_CARRYING_CRATE_DATA).copy()
                        : new CompoundTag();
                CARRIED_CRATE_BY_PLAYER.put(player.getUUID(), new CarriedCrateInfo(nbtCrate, data));
                return true;
            }
        } catch (Throwable ignored) {
        }
        return false;
    }

    public static String getCarriedCrateId(Player player) {
        if (player == null) return "";
        CarriedCrateInfo info = CARRIED_CRATE_BY_PLAYER.get(player.getUUID());
        if (info != null && info.crateId() != null && !info.crateId().isEmpty()) return info.crateId();
        try {
            CompoundTag pd = ((IEntityExtension) player).getPersistentData();
            String nbtCrate = pd.getString(NBT_CARRYING_CRATE);
            if (!nbtCrate.isEmpty() && isCarryableCrateId(nbtCrate)) {
                CompoundTag data = pd.contains(NBT_CARRYING_CRATE_DATA, Tag.TAG_COMPOUND)
                        ? pd.getCompound(NBT_CARRYING_CRATE_DATA).copy()
                        : new CompoundTag();
                CARRIED_CRATE_BY_PLAYER.put(player.getUUID(), new CarriedCrateInfo(nbtCrate, data));
                return nbtCrate;
            }
        } catch (Throwable ignored) {
        }
        return "";
    }

    public static CompoundTag getCarriedCrateData(Player player) {
        if (player == null) return new CompoundTag();
        CarriedCrateInfo info = CARRIED_CRATE_BY_PLAYER.get(player.getUUID());
        if (info != null && info.customData() != null && !info.customData().isEmpty()) {
            return info.customData().copy();
        }
        try {
            CompoundTag pd = ((IEntityExtension) player).getPersistentData();
            if (pd.contains(NBT_CARRYING_CRATE_DATA, Tag.TAG_COMPOUND)) {
                return pd.getCompound(NBT_CARRYING_CRATE_DATA).copy();
            }
        } catch (Throwable ignored) {
        }
        return new CompoundTag();
    }

    public static String getCarriedCrateDataJson(Player player) {
        return compoundTagToJsonString(getCarriedCrateData(player));
    }

    private static JsonElement nbtTagToJson(Tag tag) {
        if (tag == null) return null;
        if (tag instanceof CompoundTag ct) {
            return compoundTagToJsonObject(ct);
        }
        if (tag instanceof ListTag lt) {
            JsonArray arr = new JsonArray();
            for (Tag el : lt) {
                JsonElement je = nbtTagToJson(el);
                if (je != null) arr.add(je);
            }
            return arr;
        }
        if (tag instanceof FloatTag || tag instanceof DoubleTag) {
            return new JsonPrimitive(((NumericTag) tag).getAsDouble());
        }
        if (tag instanceof NumericTag nt) {
            return new JsonPrimitive(nt.getAsLong());
        }
        if (tag instanceof StringTag st) {
            return new JsonPrimitive(st.getAsString());
        }
        if (tag instanceof ByteArrayTag bat) {
            JsonArray arr = new JsonArray();
            for (byte b : bat.getAsByteArray()) arr.add(b);
            return arr;
        }
        if (tag instanceof IntArrayTag iat) {
            JsonArray arr = new JsonArray();
            for (int v : iat.getAsIntArray()) arr.add(v);
            return arr;
        }
        if (tag instanceof LongArrayTag lat) {
            JsonArray arr = new JsonArray();
            for (long v : lat.getAsLongArray()) arr.add(v);
            return arr;
        }
        return new JsonPrimitive(tag.getAsString());
    }

    public static JsonObject compoundTagToJsonObject(CompoundTag tag) {
        JsonObject obj = new JsonObject();
        if (tag == null || tag.isEmpty()) return obj;
        for (String key : tag.getAllKeys()) {
            Tag val = tag.get(key);
            JsonElement je = nbtTagToJson(val);
            if (je != null) {
                obj.add(key, je);
            }
        }
        return obj;
    }

    public static String compoundTagToJsonString(CompoundTag tag) {
        return compoundTagToJsonObject(tag).toString();
    }

    public static boolean hasHeavyCratePayload(Player player) {
        if (player == null) return false;
        if (isCarryingCrate(player)) return true;
        Inventory inv = player.getInventory();
        for (int i = 0; i < inv.getContainerSize(); i++) {
            if (isHeavyCrateStack(inv.getItem(i))) {
                return true;
            }
        }
        return isHeavyCrateStack(player.getOffhandItem());
    }

    public static String findFirstHeavyCrateId(Player player) {
        if (player == null) return "";
        String carried = getCarriedCrateId(player);
        if (!carried.isEmpty()) return carried;
        Inventory inv = player.getInventory();
        for (int i = 0; i < inv.getContainerSize(); i++) {
            ItemStack st = inv.getItem(i);
            if (isHeavyCrateStack(st)) {
                ResourceLocation key = BuiltInRegistries.ITEM.getKey(st.getItem());
                return key == null ? "" : key.toString();
            }
        }
        return "";
    }

    public static String crateDisplayNameZh(String crateId) {
        if (CRATE_ALLOY.equals(crateId)) return "精煉合金貨箱";
        if (CRATE_AMMO.equals(crateId)) return "軍需彈藥補給箱";
        if (CRATE_MEDICAL.equals(crateId)) return "戰地醫療補給箱";
        if (CRATE_FOXHOLE.equals(crateId)) return "散兵坑工兵貨箱";
        if (CRATE_MG.equals(crateId)) return "重機槍陣地貨箱";
        if (CRATE_ARTILLERY.equals(crateId)) return "野戰火砲陣地貨箱";
        return "戰略貨箱";
    }

    public static boolean setCarriedCrate(ServerPlayer sp, String crateId) {
        return startCarryCrate(sp, crateId, null);
    }

    public static boolean startCarryCrate(ServerPlayer sp, String crateId) {
        return startCarryCrate(sp, crateId, null);
    }

    public static boolean startCarryCrateFromStack(ServerPlayer sp, ItemStack stack) {
        if (sp == null || stack == null || stack.isEmpty()) return false;
        ResourceLocation rl = BuiltInRegistries.ITEM.getKey(stack.getItem());
        if (rl == null) return false;
        String crateId = rl.toString();
        CustomData cd = stack.get(DataComponents.CUSTOM_DATA);
        CompoundTag customTag = (cd != null && !cd.isEmpty()) ? cd.copyTag() : null;
        return startCarryCrate(sp, crateId, customTag);
    }

    public static boolean startCarryCrate(ServerPlayer sp, String crateId, CompoundTag customData) {
        if (sp == null || !isCarryableCrateId(crateId)) return false;
        if (isCarryingCrate(sp) || StarfallCarryState.isCarryingWounded(sp)) return false;
        if (sp.isPassenger() || sp.isSpectator()) return false;

        CompoundTag safeData = (customData != null && !customData.isEmpty()) ? customData.copy() : new CompoundTag();
        CARRIED_CRATE_BY_PLAYER.put(sp.getUUID(), new CarriedCrateInfo(crateId, safeData));
        CompoundTag pd = ((IEntityExtension) sp).getPersistentData();
        pd.putString(NBT_CARRYING_CRATE, crateId);
        if (!safeData.isEmpty()) {
            pd.put(NBT_CARRYING_CRATE_DATA, safeData.copy());
        } else {
            pd.remove(NBT_CARRYING_CRATE_DATA);
        }
        if (sp.level() instanceof ServerLevel sl) {
            StarfallHoloNetwork.broadcastCarryState(sl, sp.getId(), -1, "crate", crateId);
            sl.playSound(null, sp.blockPosition(), SoundEvents.ARMOR_EQUIP_IRON.value(), SoundSource.PLAYERS, 0.75f, 0.9f);
        }
        sp.displayClientMessage(Component.literal("§6[雙手搬運] §f已抱起 §e" + crateDisplayNameZh(crateId) + "§f（對卡車右鍵裝車／潛行右鍵放下）"), true);
        return true;
    }

    public static boolean clearCarriedCrate(ServerPlayer sp) {
        if (sp == null) return false;
        boolean had = isCarryingCrate(sp);
        clearCarryCrateState(sp);
        return had;
    }

    public static void clearCarryCrateState(ServerPlayer sp) {
        if (sp == null) return;
        CARRIED_CRATE_BY_PLAYER.remove(sp.getUUID());
        CompoundTag pd = ((IEntityExtension) sp).getPersistentData();
        pd.remove(NBT_CARRYING_CRATE);
        pd.remove(NBT_CARRYING_CRATE_DATA);
        if (sp.level() instanceof ServerLevel sl) {
            StarfallHoloNetwork.broadcastCarryState(sl, sp.getId(), -1, "", "");
        }
    }

    public static boolean dropCarriedCrate(ServerPlayer sp, boolean tryPlaceBlock) {
        if (sp == null) return false;
        String crateId = getCarriedCrateId(sp);
        if (crateId.isEmpty()) return false;
        CompoundTag customData = getCarriedCrateData(sp);
        clearCarryCrateState(sp);

        if (sp.level() instanceof ServerLevel sl) {
            BlockPos feet = sp.blockPosition();
            if (tryPlaceBlock && (customData == null || customData.isEmpty())) {
                BlockPos target = findSafeCratePlacePos(sl, feet, sp.getDirection());
                if (target != null && placeCrateBlock(sl, target, crateId)) {
                    sl.playSound(null, target, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.85f, 0.95f);
                    sp.displayClientMessage(Component.literal("§e[已放下貨箱] §f" + crateDisplayNameZh(crateId)), true);
                    return true;
                }
            }
            spawnProtectedCrateItem(sl, sp.getX(), sp.getY() + 0.2, sp.getZ(), crateId, customData);
            sl.playSound(null, feet, SoundEvents.ITEM_PICKUP, SoundSource.PLAYERS, 0.7f, 0.85f);
        }
        return true;
    }

    private static BlockPos findSafeCratePlacePos(ServerLevel sl, BlockPos center, Direction facing) {
        BlockPos[] candidates = new BlockPos[]{
                center.relative(facing),
                center,
                center.north(),
                center.south(),
                center.east(),
                center.west(),
                center.above()
        };
        for (BlockPos p : candidates) {
            if (!sl.isLoaded(p)) continue;
            BlockState cur = sl.getBlockState(p);
            if (cur.isAir() || cur.canBeReplaced()) {
                BlockState below = sl.getBlockState(p.below());
                if (!below.isAir() || p.equals(center)) {
                    return p;
                }
            }
        }
        return null;
    }

    public static boolean placeCrateBlock(ServerLevel sl, BlockPos pos, String crateId) {
        if (sl == null || pos == null || !isHeavyCrateId(crateId)) return false;
        ResourceLocation rl = ResourceLocation.tryParse(crateId);
        if (rl == null || !BuiltInRegistries.BLOCK.containsKey(rl)) return false;
        Block blk = BuiltInRegistries.BLOCK.get(rl);
        if (blk == Blocks.AIR) return false;
        return sl.setBlock(pos, blk.defaultBlockState(), Block.UPDATE_ALL);
    }

    public static ItemEntity spawnProtectedCrateItem(ServerLevel sl, double x, double y, double z, String crateId) {
        return spawnProtectedCrateItem(sl, x, y, z, crateId, null);
    }

    public static ItemEntity spawnProtectedCrateItem(ServerLevel sl, double x, double y, double z, String crateId, CompoundTag customData) {
        if (sl == null || !isHeavyCrateId(crateId)) return null;
        ResourceLocation rl = ResourceLocation.tryParse(crateId);
        Item item = rl != null ? BuiltInRegistries.ITEM.get(rl) : Items.AIR;
        if (item == Items.AIR) return null;
        ItemStack stack = new ItemStack(item, 1);
        if (customData != null && !customData.isEmpty()) {
            stack.set(DataComponents.CUSTOM_DATA, CustomData.of(customData.copy()));
        }
        ItemEntity ie = new ItemEntity(sl, x, y, z, stack);
        ie.setDefaultPickUpDelay();
        protectCrateItemEntity(ie);
        sl.addFreshEntity(ie);
        return ie;
    }

    public static void protectCrateItemEntity(ItemEntity ie) {
        if (ie == null) return;
        ItemStack st = ie.getItem();
        if (!isHeavyCrateStack(st)) {
            StarfallVehicleFleetHelper.protectSpawnedCrateDrop(ie);
            return;
        }
        ie.setUnlimitedLifetime();
        ie.setInvulnerable(true);
        ie.clearFire();
        ie.addTag("sb_strategic_crate");
    }

    /** Consumed by KubeJS M3 loop to credit 16+ refined alloy ingots per deposited crate into HQ shared pool. */
    public static int pollPendingForgeDeposits(Player player) {
        if (player == null) return 0;
        Integer val = PENDING_FORGE_DEPOSITS.remove(player.getUUID());
        return val == null ? 0 : val;
    }

    /** Consumed by KubeJS M3/M5 loop to inspect tiered crate CUSTOM_DATA (sb_crate_tier, sb_alloy_ingots, sb_extra_item). */
    public static String pollPendingForgeDepositJson(Player player) {
        if (player == null) return "[]";
        List<CarriedCrateInfo> list = PENDING_FORGE_DEPOSIT_DETAILS.remove(player.getUUID());
        if (list == null || list.isEmpty()) return "[]";
        JsonArray arr = new JsonArray();
        for (CarriedCrateInfo info : list) {
            JsonObject o = new JsonObject();
            o.addProperty("id", info.crateId());
            CompoundTag tag = info.customData();
            o.addProperty("data", compoundTagToJsonString(tag));
            if (tag != null && !tag.isEmpty()) {
                if (tag.contains("sb_crate_tier")) o.addProperty("tier", tag.getInt("sb_crate_tier"));
                if (tag.contains("sb_alloy_ingots")) o.addProperty("alloy", tag.getInt("sb_alloy_ingots"));
                if (tag.contains("sb_extra_item")) o.addProperty("extra_item", tag.getString("sb_extra_item"));
                if (tag.contains("sb_extra_count")) o.addProperty("extra_count", tag.getInt("sb_extra_count"));
                if (tag.contains("sb_crate_kind")) o.addProperty("kind", tag.getString("sb_crate_kind"));
            }
            arr.add(o);
        }
        return arr.toString();
    }

    /** Consumed by KubeJS M3 loop to fill friendly outpost upkeep to 100%; element index >= 3 carries full CUSTOM_DATA JSON. */
    public static List<String> pollPendingOutpostUnloads(Player player) {
        if (player == null) return Collections.emptyList();
        List<OutpostUnloadInfo> list = PENDING_OUTPOST_UNLOADS.remove(player.getUUID());
        if (list == null || list.isEmpty()) return Collections.emptyList();
        List<String> out = new ArrayList<>(list.size());
        for (OutpostUnloadInfo info : list) {
            out.add(info.x() + "," + info.z() + "," + info.crateId() + "," + compoundTagToJsonString(info.customData()));
        }
        return out;
    }

    /** JSON variant of pollPendingOutpostUnloads returning [{"x":...,"z":...,"id":"...","data":"{...}"}]. */
    public static String pollPendingOutpostUnloadsJson(Player player) {
        if (player == null) return "[]";
        List<OutpostUnloadInfo> list = PENDING_OUTPOST_UNLOADS.remove(player.getUUID());
        if (list == null || list.isEmpty()) return "[]";
        JsonArray arr = new JsonArray();
        for (OutpostUnloadInfo info : list) {
            JsonObject o = new JsonObject();
            o.addProperty("x", info.x());
            o.addProperty("z", info.z());
            o.addProperty("id", info.crateId());
            o.addProperty("data", compoundTagToJsonString(info.customData()));
            arr.add(o);
        }
        return arr.toString();
    }

    // ---------------------------------------------------------------------
    // Truck Cargo Bed (4-12 crates) & Fleet / Vehicle Utilities
    // ---------------------------------------------------------------------

    public static boolean isCargoTruckEntity(Entity entity) {
        if (entity == null || !entity.isAlive()) return false;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(entity.getType());
        if (key == null) return false;
        String id = key.toString();
        if (id.contains("truck")) return true;
        if (entity instanceof VehicleEntity ve) {
            VehicleType vt = ve.getVehicleType();
            return vt == VehicleType.CAR || vt == VehicleType.APC;
        }
        return false;
    }

    public static boolean isAircraftEntity(Entity entity) {
        if (entity == null) return false;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(entity.getType());
        String id = key == null ? "" : key.toString().toLowerCase(Locale.ROOT);
        if (id.contains("heli") || id.contains("mi_28") || id.contains("ah_6") || id.contains("uh_60")
                || id.contains("ka_52") || id.contains("ch_47") || id.contains("drone")
                || id.contains("a_10") || id.contains("j_16") || id.contains("ac_130")
                || id.contains("ju_87") || id.contains("kv_16") || id.contains("tom_6")
                || id.contains("airplane") || id.contains("plane") || id.contains("airship")) {
            return true;
        }
        if (entity instanceof VehicleEntity ve) {
            VehicleType vt = ve.getVehicleType();
            return vt == VehicleType.HELICOPTER || vt == VehicleType.AIRPLANE
                    || vt == VehicleType.DRONE || vt == VehicleType.AIRSHIP;
        }
        return false;
    }

    public static int getTruckCapacity(Entity vehicle) {
        if (vehicle == null) return TRUCK_DEFAULT_CAPACITY;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(vehicle.getType());
        String id = key == null ? "" : key.toString();
        if (id.contains("truck")) return TRUCK_MAX_CAPACITY; // 12 crates for dedicated logistics truck
        if (vehicle instanceof VehicleEntity ve) {
            VehicleType vt = ve.getVehicleType();
            if (vt == VehicleType.APC) return 6;
            if (vt == VehicleType.CAR) return TRUCK_MIN_CAPACITY;
        }
        return TRUCK_MIN_CAPACITY;
    }

    public static List<String> getVehicleCrateList(Entity vehicle) {
        if (vehicle == null) return new ArrayList<>();
        CompoundTag pd = ((IEntityExtension) vehicle).getPersistentData();
        ListTag list = pd.getList(NBT_TRUCK_CRATES, Tag.TAG_STRING);
        List<String> out = new ArrayList<>(list.size());
        for (int i = 0; i < list.size(); i++) {
            String cid = list.getString(i);
            if (!cid.isEmpty() && isHeavyCrateId(cid)) {
                out.add(cid);
            }
        }
        return out;
    }

    private static void saveVehicleCrateList(Entity vehicle, List<String> crates) {
        if (vehicle == null) return;
        CompoundTag pd = ((IEntityExtension) vehicle).getPersistentData();
        ListTag list = new ListTag();
        for (String c : crates) {
            if (isHeavyCrateId(c)) list.add(StringTag.valueOf(c));
        }
        pd.put(NBT_TRUCK_CRATES, list);
    }

    private static List<CompoundTag> getVehicleCrateDataList(Entity vehicle, int expectedSize) {
        List<CompoundTag> out = new ArrayList<>(Math.max(0, expectedSize));
        if (vehicle != null) {
            CompoundTag pd = ((IEntityExtension) vehicle).getPersistentData();
            ListTag list = pd.getList(NBT_TRUCK_CRATE_DATA, Tag.TAG_COMPOUND);
            for (int i = 0; i < list.size(); i++) {
                out.add(list.getCompound(i).copy());
            }
        }
        while (out.size() < expectedSize) {
            out.add(new CompoundTag());
        }
        return out;
    }

    private static void saveVehicleCrateDataList(Entity vehicle, List<CompoundTag> dataList) {
        if (vehicle == null) return;
        CompoundTag pd = ((IEntityExtension) vehicle).getPersistentData();
        ListTag list = new ListTag();
        for (CompoundTag t : dataList) {
            list.add(t == null ? new CompoundTag() : t.copy());
        }
        pd.put(NBT_TRUCK_CRATE_DATA, list);
    }

    public static int getVehicleCrateCount(Entity vehicle) {
        int count = getVehicleCrateList(vehicle).size();
        if (vehicle instanceof VehicleEntity ve) {
            try {
                int csize = ve.getContainerSize();
                for (int i = 0; i < csize; i++) {
                    ItemStack st = ve.getItem(i);
                    if (isHeavyCrateStack(st)) {
                        count += Math.max(1, st.getCount());
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return count;
    }

    public static boolean loadCrateIntoVehicle(ServerPlayer sp, Entity vehicle, String crateId) {
        if (sp == null || vehicle == null || !isCarryableCrateId(crateId)) return false;
        if (isAircraftEntity(vehicle)) {
            sp.displayClientMessage(Component.literal("§c[禁空運規範] §f嚴禁將重型戰略貨箱裝載至任何飛行器！請改用卡車或陸地裝甲運輸。"), true);
            return false;
        }
        int cap = getTruckCapacity(vehicle);
        List<String> crates = getVehicleCrateList(vehicle);
        List<CompoundTag> crateData = getVehicleCrateDataList(vehicle, crates.size());
        int curTotal = getVehicleCrateCount(vehicle);
        if (curTotal >= cap) {
            sp.displayClientMessage(Component.literal("§c[貨斗已滿] §f該車輛貨斗容量已達上限 §e(" + curTotal + "/" + cap + " 箱)§f！"), true);
            return false;
        }
        crates.add(crateId);
        crateData.add(getCarriedCrateData(sp));
        saveVehicleCrateList(vehicle, crates);
        saveVehicleCrateDataList(vehicle, crateData);
        clearCarryCrateState(sp);
        if (vehicle.level() instanceof ServerLevel sl) {
            sl.playSound(null, vehicle.blockPosition(), SoundEvents.IRON_DOOR_CLOSE, SoundSource.PLAYERS, 0.8f, 1.1f);
            sl.sendParticles(ParticleTypes.CRIT, vehicle.getX(), vehicle.getY() + 1.2, vehicle.getZ(), 8, 0.5, 0.3, 0.5, 0.02);
        }
        sp.displayClientMessage(Component.literal("§a[裝車完成] §f已將 §e" + crateDisplayNameZh(crateId) + "§f 裝入車斗（§b" + (curTotal + 1) + "/" + cap + " 箱§f）"), true);
        return true;
    }

    private static CarriedCrateInfo unloadOneCrateInfoFromVehicle(Entity vehicle) {
        if (vehicle == null) return null;
        List<String> crates = getVehicleCrateList(vehicle);
        if (!crates.isEmpty()) {
            List<CompoundTag> crateData = getVehicleCrateDataList(vehicle, crates.size());
            int lastIdx = crates.size() - 1;
            String popped = crates.remove(lastIdx);
            CompoundTag poppedTag = (lastIdx < crateData.size()) ? crateData.remove(lastIdx) : new CompoundTag();
            saveVehicleCrateList(vehicle, crates);
            saveVehicleCrateDataList(vehicle, crateData);
            return new CarriedCrateInfo(popped, poppedTag);
        }
        if (vehicle instanceof VehicleEntity ve) {
            try {
                int csize = ve.getContainerSize();
                for (int i = 0; i < csize; i++) {
                    ItemStack st = ve.getItem(i);
                    if (isHeavyCrateStack(st)) {
                        ResourceLocation rl = BuiltInRegistries.ITEM.getKey(st.getItem());
                        String id = rl == null ? "" : rl.toString();
                        CustomData cd = st.get(DataComponents.CUSTOM_DATA);
                        CompoundTag tag = (cd != null && !cd.isEmpty()) ? cd.copyTag() : new CompoundTag();
                        st.shrink(1);
                        ve.setItem(i, st.isEmpty() ? ItemStack.EMPTY : st);
                        return new CarriedCrateInfo(id, tag);
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return null;
    }

    public static String unloadOneCrateFromVehicle(Entity vehicle) {
        CarriedCrateInfo info = unloadOneCrateInfoFromVehicle(vehicle);
        return info == null ? "" : info.crateId();
    }

    private static List<CarriedCrateInfo> unloadAllCrateInfosOfType(Entity vehicle, Set<String> wantedTypes) {
        if (vehicle == null || wantedTypes == null || wantedTypes.isEmpty()) return Collections.emptyList();
        List<CarriedCrateInfo> purgedInfos = new ArrayList<>();
        List<String> crates = getVehicleCrateList(vehicle);
        List<CompoundTag> crateData = getVehicleCrateDataList(vehicle, crates.size());
        List<String> keptCrates = new ArrayList<>(crates.size());
        List<CompoundTag> keptData = new ArrayList<>(crates.size());
        boolean listModified = false;

        for (int i = 0; i < crates.size(); i++) {
            String cid = crates.get(i);
            CompoundTag tag = (i < crateData.size()) ? crateData.get(i) : new CompoundTag();
            if (wantedTypes.contains(cid)) {
                purgedInfos.add(new CarriedCrateInfo(cid, tag == null ? new CompoundTag() : tag.copy()));
                listModified = true;
            } else {
                keptCrates.add(cid);
                keptData.add(tag == null ? new CompoundTag() : tag.copy());
            }
        }
        if (listModified) {
            saveVehicleCrateList(vehicle, keptCrates);
            saveVehicleCrateDataList(vehicle, keptData);
        }

        if (vehicle instanceof VehicleEntity ve) {
            try {
                int csize = ve.getContainerSize();
                for (int i = 0; i < csize; i++) {
                    ItemStack st = ve.getItem(i);
                    if (st.isEmpty()) continue;
                    ResourceLocation rl = BuiltInRegistries.ITEM.getKey(st.getItem());
                    if (rl != null && wantedTypes.contains(rl.toString())) {
                        String id = rl.toString();
                        CustomData cd = st.get(DataComponents.CUSTOM_DATA);
                        CompoundTag tag = (cd != null && !cd.isEmpty()) ? cd.copyTag() : new CompoundTag();
                        int cnt = Math.max(1, st.getCount());
                        for (int c = 0; c < cnt; c++) {
                            purgedInfos.add(new CarriedCrateInfo(id, tag.copy()));
                        }
                        ve.setItem(i, ItemStack.EMPTY);
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return purgedInfos;
    }

    public static int unloadAllCratesOfType(Entity vehicle, Set<String> wantedTypes) {
        return unloadAllCrateInfosOfType(vehicle, wantedTypes).size();
    }

    public static List<String> unloadAllCrateIdsOfType(Entity vehicle, Set<String> wantedTypes) {
        List<CarriedCrateInfo> infos = unloadAllCrateInfosOfType(vehicle, wantedTypes);
        if (infos.isEmpty()) return Collections.emptyList();
        List<String> out = new ArrayList<>(infos.size());
        for (CarriedCrateInfo info : infos) {
            out.add(info.crateId());
        }
        return out;
    }

    public static String unloadAllCratesWithDataJson(Entity truck, String targetCrateId) {
        if (truck == null) return "[]";
        Set<String> wanted;
        if (targetCrateId == null || targetCrateId.trim().isEmpty() || "*".equals(targetCrateId.trim())) {
            wanted = HEAVY_CRATES;
        } else if (targetCrateId.indexOf(',') >= 0) {
            Set<String> set = new java.util.HashSet<>();
            for (String part : targetCrateId.split(",")) {
                String trimmed = part.trim();
                if (!trimmed.isEmpty()) set.add(trimmed);
            }
            wanted = set;
        } else {
            wanted = Set.of(targetCrateId.trim());
        }
        return unloadAllCratesWithDataJson(truck, wanted);
    }

    public static String unloadAllCratesWithDataJson(Entity truck, Set<String> wantedTypes) {
        List<CarriedCrateInfo> infos = unloadAllCrateInfosOfType(truck, wantedTypes);
        if (infos.isEmpty()) return "[]";
        JsonArray arr = new JsonArray();
        for (CarriedCrateInfo info : infos) {
            JsonObject o = new JsonObject();
            o.addProperty("id", info.crateId());
            o.addProperty("data", compoundTagToJsonString(info.customData()));
            arr.add(o);
        }
        return arr.toString();
    }

    private static void handleVehicleCombatDestroy(Entity vehicle) {
        if (vehicle == null || !(vehicle.level() instanceof ServerLevel sl)) return;
        StarfallWarfrontStore.unregisterPlayerVehicle(vehicle.getUUID().toString());
        List<CarriedCrateInfo> allDrops = unloadAllCrateInfosOfType(vehicle, HEAVY_CRATES);
        for (int i = 0; i < allDrops.size(); i++) {
            double ox = ((i % 3) - 1) * 0.65;
            double oz = ((i / 3) - 1) * 0.65;
            CarriedCrateInfo info = allDrops.get(i);
            spawnProtectedCrateItem(sl, vehicle.getX() + ox, vehicle.getY() + 0.4, vehicle.getZ() + oz, info.crateId(), info.customData());
        }
    }

    // ---------------------------------------------------------------------
    // Independent Player Fleet Cap & Garage Remote Tow Helpers
    // ---------------------------------------------------------------------

    public static int getFleetCap(MinecraftServer srv) {
        if (srv == null) return 2;
        CompoundTag p = StarfallWallPresets.getKubeJsPersistentData(srv);
        if (p == null) return 2;
        int wallLv = Math.max(1, p.getInt("sb_wall_lv"));
        int garageLv = Math.max(wallLv, p.getInt("sb_garage_lv"));
        return Math.max(2, Math.min(8, garageLv + 1));
    }

    public static boolean isTrackedPlayerVehicle(Entity e) {
        if (e == null || !e.isAlive()) return false;
        if (e.getTags().contains("sb_ai_convoy") || e.getTags().contains("sb_enemy_vehicle")) return false;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
        if (key == null) return false;
        String eid = key.toString();
        if (!StarfallServerHotpaths.isSupportedVehicleId(eid) && !eid.startsWith("automobility:")) return false;
        if (e instanceof VehicleEntity ve) {
            return !ve.isWreck() && ve.getVehicleType() != VehicleType.DEFENSE;
        }
        return true;
    }

    private static void syncVehicleToStore(Entity e) {
        if (e == null || e.level() == null) return;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
        String eid = key == null ? "" : key.toString();
        String dim = e.level().dimension().location().toString();
        StarfallWarfrontStore.registerPlayerVehicle(e.getUUID().toString(), e.getX(), e.getY(), e.getZ(), eid, dim);
    }

    public static List<Entity> getActivePlayerVehicles(ServerLevel sl) {
        List<Entity> out = new ArrayList<>();
        if (sl == null) return out;
        for (Entity e : sl.getAllEntities()) {
            if (isTrackedPlayerVehicle(e)) {
                out.add(e);
            }
        }
        return out;
    }

    public static int getActivePlayerVehicleCount(ServerLevel sl) {
        return getActivePlayerVehicles(sl).size();
    }

    public static boolean canSpawnPlayerVehicle(ServerLevel sl) {
        if (sl == null) return true;
        return getActivePlayerVehicleCount(sl) < getFleetCap(sl.getServer());
    }

    public static String canRemoteTowVehicle(ServerLevel sl, Entity vehicle, long nowTick) {
        if (sl == null || vehicle == null || !vehicle.isAlive()) return "INVALID_VEHICLE";
        if (vehicle instanceof VehicleEntity ve && ve.isWreck()) return "INVALID_VEHICLE";
        if (!vehicle.getPassengers().isEmpty()) return "OCCUPIED";
        CompoundTag pd = ((IEntityExtension) vehicle).getPersistentData();
        long lastCombat = pd.getLong(NBT_LAST_COMBAT_TICK);
        if (lastCombat > 0L && (nowTick - lastCombat) < 1200L) {
            return "IN_COMBAT";
        }
        return "OK";
    }

    /**
     * Extracts NBT_TRUCK_CRATES + VehicleEntity container items into a placed minecraft:chest
     * ("戰地遺物箱") at chestPos, returning number of item stacks archived.
     */
    public static int extractCargoToRelicChest(ServerLevel sl, Entity vehicle, BlockPos chestPos) {
        if (sl == null || vehicle == null || chestPos == null) return 0;
        List<ItemStack> items = new ArrayList<>();
        List<String> crates = getVehicleCrateList(vehicle);
        List<CompoundTag> crateData = getVehicleCrateDataList(vehicle, crates.size());
        if (!crates.isEmpty()) {
            for (int i = 0; i < crates.size(); i++) {
                String cid = crates.get(i);
                ResourceLocation rl = ResourceLocation.tryParse(cid);
                Item item = rl != null ? BuiltInRegistries.ITEM.get(rl) : Items.AIR;
                if (item != Items.AIR) {
                    ItemStack st = new ItemStack(item, 1);
                    CompoundTag tag = (i < crateData.size()) ? crateData.get(i) : null;
                    if (tag != null && !tag.isEmpty()) {
                        st.set(DataComponents.CUSTOM_DATA, CustomData.of(tag.copy()));
                    }
                    items.add(st);
                }
            }
            saveVehicleCrateList(vehicle, Collections.emptyList());
            saveVehicleCrateDataList(vehicle, Collections.emptyList());
        }
        if (vehicle instanceof VehicleEntity ve) {
            try {
                int csize = ve.getContainerSize();
                for (int i = 0; i < csize; i++) {
                    ItemStack st = ve.getItem(i);
                    if (st != null && !st.isEmpty()) {
                        items.add(st.copy());
                        ve.setItem(i, ItemStack.EMPTY);
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        if (items.isEmpty()) return 0;

        BlockPos targetPos = chestPos;
        if (!sl.getBlockState(targetPos).isAir() && !sl.getBlockState(targetPos).canBeReplaced()) {
            BlockPos above = targetPos.above();
            if (sl.getBlockState(above).isAir() || sl.getBlockState(above).canBeReplaced()) {
                targetPos = above;
            }
        }
        sl.setBlock(targetPos, Blocks.CHEST.defaultBlockState(), Block.UPDATE_ALL);
        BlockEntity be = sl.getBlockEntity(targetPos);
        if (be instanceof Container cont) {
            DataComponentMap updated = DataComponentMap.builder()
                    .addAll(be.components())
                    .set(DataComponents.CUSTOM_NAME, Component.literal("§6[戰地遺物箱]"))
                    .build();
            be.setComponents(updated);
            int slot = 0;
            for (ItemStack st : items) {
                if (slot >= cont.getContainerSize()) {
                    ItemEntity ie = new ItemEntity(sl, targetPos.getX() + 0.5, targetPos.getY() + 1.1, targetPos.getZ() + 0.5, st);
                    ie.setUnlimitedLifetime();
                    ie.setInvulnerable(true);
                    sl.addFreshEntity(ie);
                } else {
                    cont.setItem(slot++, st);
                }
            }
            be.setChanged();
        }
        return items.size();
    }

    private static PersistentEntitySectionManager<?> getServerLevelEntityManager(ServerLevel sl) {
        if (!entityManagerChecked) {
            entityManagerChecked = true;
            try {
                for (Field f : ServerLevel.class.getDeclaredFields()) {
                    if (PersistentEntitySectionManager.class.isAssignableFrom(f.getType())) {
                        f.setAccessible(true);
                        fServerLevelEntityManager = f;
                        break;
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        if (fServerLevelEntityManager != null && sl != null) {
            try {
                return (PersistentEntitySectionManager<?>) fServerLevelEntityManager.get(sl);
            } catch (Throwable ignored) {
            }
        }
        return null;
    }

    /**
     * Tows an empty player vehicle across unloaded chunks via transient 1-chunk setChunkForced,
     * draining pending chunk entity loads and extracting any cargo into a Field Relic Chest ("戰地遺物箱").
     */
    public static String towEmptyVehicleAcrossChunks(ServerLevel ow, String uuidStr, double destX, double destY, double destZ, long activeTick) {
        if (ow == null || uuidStr == null || uuidStr.isEmpty()) return "INVALID_VEHICLE";
        UUID uuid;
        try {
            uuid = UUID.fromString(uuidStr);
        } catch (IllegalArgumentException ex) {
            return "INVALID_VEHICLE";
        }

        Entity vehicle = ow.getEntity(uuid);
        ChunkPos forcedChunk = null;
        try {
            if (vehicle == null) {
                String trackedJson = StarfallWarfrontStore.getTrackedVehicle(uuidStr);
                if (trackedJson == null || trackedJson.isEmpty()) return "NOT_FOUND";
                com.google.gson.JsonObject obj = com.google.gson.JsonParser.parseString(trackedJson).getAsJsonObject();
                double vx = obj.has("x") ? obj.get("x").getAsDouble() : 0.0;
                double vz = obj.has("z") ? obj.get("z").getAsDouble() : 0.0;
                forcedChunk = new ChunkPos(((int) Math.floor(vx)) >> 4, ((int) Math.floor(vz)) >> 4);
                ow.setChunkForced(forcedChunk.x, forcedChunk.z, true);
                ow.getChunk(forcedChunk.x, forcedChunk.z);
                PersistentEntitySectionManager<?> em = getServerLevelEntityManager(ow);
                long chunkLong = forcedChunk.toLong();
                for (int step = 0; step < 50; step++) {
                    ow.getChunkSource().pollTask();
                    if (em != null) {
                        em.tick();
                    }
                    vehicle = ow.getEntity(uuid);
                    if (vehicle != null || ow.areEntitiesLoaded(chunkLong)) {
                        break;
                    }
                }
                if (vehicle == null) {
                    vehicle = ow.getEntity(uuid);
                }
            }
            if (vehicle == null) return "NOT_FOUND";

            String check = canRemoteTowVehicle(ow, vehicle, activeTick);
            if (!"OK".equals(check)) return check;

            BlockPos strandedPos = vehicle.blockPosition();
            extractCargoToRelicChest(ow, vehicle, strandedPos);
            vehicle.teleportTo(ow, destX, destY, destZ, Collections.emptySet(), vehicle.getYRot(), 0.0f);
            ((IEntityExtension) vehicle).getPersistentData().putInt(NBT_ROAD_IDLE_TICKS, 0);
            syncVehicleToStore(vehicle);
            return "OK";
        } catch (Throwable t) {
            LOGGER.warn("[StarfallLogisticsBridge] towEmptyVehicleAcrossChunks failed for {}", uuidStr, t);
            return "ERROR";
        } finally {
            if (forcedChunk != null) {
                try {
                    ow.setChunkForced(forcedChunk.x, forcedChunk.z, false);
                } catch (Throwable ignored) {
                }
            }
        }
    }

    public static boolean isVehicleOutOfCombat(Entity vehicle, long nowTick) {
        if (vehicle == null) return false;
        long lastCombat = ((IEntityExtension) vehicle).getPersistentData().getLong(NBT_LAST_COMBAT_TICK);
        return lastCombat <= 0L || (nowTick - lastCombat) >= 1200L;
    }

    // ---------------------------------------------------------------------
    // NeoForge Event Listeners
    // ---------------------------------------------------------------------

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onEntityJoinLevel(EntityJoinLevelEvent event) {
        if (event.getLevel().isClientSide()) return;
        Entity ent = event.getEntity();
        if (ent instanceof ItemEntity ie) {
            if (isHeavyCrateStack(ie.getItem())) {
                protectCrateItemEntity(ie);
            } else {
                StarfallVehicleFleetHelper.protectSpawnedCrateDrop(ie);
            }
        } else if (isTrackedPlayerVehicle(ent)) {
            syncVehicleToStore(ent);
        }
    }

    @SubscribeEvent
    public static void onEntityLeaveLevel(EntityLeaveLevelEvent event) {
        if (event.getLevel().isClientSide()) return;
        Entity ent = event.getEntity();
        if (ent == null) return;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(ent.getType());
        String eid = key == null ? "" : key.toString();
        if (!StarfallServerHotpaths.isSupportedVehicleId(eid) && !eid.startsWith("automobility:")) return;
        if (ent.getTags().contains("sb_ai_convoy") || ent.getTags().contains("sb_enemy_vehicle")) return;
        Entity.RemovalReason rr = ent.getRemovalReason();
        if (rr == null || !rr.shouldDestroy()) {
            syncVehicleToStore(ent);
        } else {
            StarfallWarfrontStore.unregisterPlayerVehicle(ent.getUUID().toString());
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onExplosionDetonate(ExplosionEvent.Detonate event) {
        if (event.getLevel().isClientSide()) return;
        event.getAffectedEntities().removeIf(ent -> {
            if (ent == null) return false;
            if (ent.getTags().contains("sb_strategic_crate")) return true;
            return (ent instanceof ItemEntity ie) && isHeavyCrateStack(ie.getItem());
        });
        Level lvl = event.getLevel();
        event.getAffectedBlocks().removeIf(pos -> {
            BlockState st = lvl.getBlockState(pos);
            ResourceLocation key = BuiltInRegistries.BLOCK.getKey(st.getBlock());
            return key != null && isHeavyCrateId(key.toString());
        });
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onLivingIncomingDamage(LivingIncomingDamageEvent event) {
        if (event.getEntity().level().isClientSide()) return;
        LivingEntity target = event.getEntity();
        // Spawn protection check
        long spawnProt = ((IEntityExtension) target).getPersistentData().getLong("sb_spawn_prot_until");
        if (spawnProt > 0L && target.level().getGameTime() < spawnProt) {
            event.setCanceled(true);
            return;
        }
        // Prevent carrying-crate player from attacking with melee
        if (event.getSource() != null && event.getSource().getEntity() instanceof Player attacker) {
            if (isCarryingCrate(attacker)) {
                event.setCanceled(true);
            }
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onAttackEntity(AttackEntityEvent event) {
        if (event.getEntity().level().isClientSide()) return;
        if (isCarryingCrate(event.getEntity())) {
            event.setCanceled(true);
        }
    }

    private static boolean isBlockedCarryCommand(String rawInput) {
        if (rawInput == null || rawInput.isEmpty()) return false;
        String cmd = rawInput.trim().toLowerCase(Locale.ROOT);
        if (cmd.startsWith("/")) cmd = cmd.substring(1).trim();
        int runIdx = cmd.lastIndexOf(" run ");
        if (runIdx >= 0 && (cmd.startsWith("execute ") || cmd.startsWith("minecraft:execute "))) {
            cmd = cmd.substring(runIdx + 5).trim();
            if (cmd.startsWith("/")) cmd = cmd.substring(1).trim();
        }
        if (cmd.startsWith("minecraft:")) {
            cmd = cmd.substring("minecraft:".length()).trim();
        }
        return cmd.startsWith("bastion rally")
                || cmd.startsWith("bastion tp")
                || cmd.equals("kill") || cmd.startsWith("kill ")
                || cmd.equals("tp") || cmd.startsWith("tp ")
                || cmd.equals("teleport") || cmd.startsWith("teleport ");
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onCommand(CommandEvent event) {
        if (event.getParseResults() == null || event.getParseResults().getContext() == null) return;
        var src = event.getParseResults().getContext().getSource();
        if (src == null) return;
        Entity ent = src.getEntity();
        if (!(ent instanceof ServerPlayer sp)) return;
        String raw = event.getParseResults().getReader().getString();
        if (hasHeavyCratePayload(sp) || StarfallCarryState.isCarryingWounded(sp)) {
            if (isBlockedCarryCommand(raw)) {
                event.setCanceled(true);
                sp.displayClientMessage(Component.literal("§c[防偷渡護欄] §f攜帶戰略貨箱或背負傷兵期間禁止使用集結／傳送／自殺回城！請先放下或交由卡車運送。"), false);
            }
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onEntityMount(EntityMountEvent event) {
        if (!event.isMounting() || event.getLevel().isClientSide()) return;
        Entity rider = event.getEntityMounting();
        Entity vehicle = event.getEntityBeingMounted();
        if (rider instanceof ServerPlayer sp && vehicle != null) {
            if (isTrackedPlayerVehicle(vehicle)) {
                syncVehicleToStore(vehicle);
            }
            if (isCarryingCrate(sp)) {
                event.setCanceled(true);
                sp.displayClientMessage(Component.literal("§e[無法上車] §f雙手抱著戰略貨箱時無法直接駕駛載具！請先對卡車裝載或潛行右鍵放下。"), true);
                return;
            }
            if (isAircraftEntity(vehicle) && hasHeavyCratePayload(sp)) {
                event.setCanceled(true);
                sp.displayClientMessage(Component.literal("§c[憲章第 7 條禁空運] §f嚴禁攜帶重型戰略貨箱搭乘任何飛行器／直升機！請改走公路卡車運輸。"), false);
            }
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onRightClickBlock(PlayerInteractEvent.RightClickBlock event) {
        if (event.getLevel().isClientSide() || !(event.getEntity() instanceof ServerPlayer sp)) return;
        if (event.getHand() != InteractionHand.MAIN_HAND) return;
        if (!(event.getLevel() instanceof ServerLevel sl)) return;

        BlockPos pos = event.getPos();
        BlockState st = sl.getBlockState(pos);
        ResourceLocation blkKey = BuiltInRegistries.BLOCK.getKey(st.getBlock());
        String bid = blkKey == null ? "" : blkKey.toString();

        // 1. If already carrying a crate:
        if (isCarryingCrate(sp)) {
            String crateId = getCarriedCrateId(sp);
            CompoundTag crateTag = getCarriedCrateData(sp);
            // Deposit refined alloy crate at HQ Forge / Blast Furnace / Vault
            if (CRATE_ALLOY.equals(crateId) && isHqForgeBlock(sl, pos, bid)) {
                clearCarryCrateState(sp);
                PENDING_FORGE_DEPOSITS.merge(sp.getUUID(), 1, Integer::sum);
                PENDING_FORGE_DEPOSIT_DETAILS.computeIfAbsent(sp.getUUID(), k -> new ArrayList<>())
                        .add(new CarriedCrateInfo(crateId, crateTag));
                sl.playSound(null, pos, SoundEvents.ANVIL_USE, SoundSource.BLOCKS, 0.9f, 1.15f);
                sl.sendParticles(ParticleTypes.FLAME, pos.getX() + 0.5, pos.getY() + 1.0, pos.getZ() + 0.5, 16, 0.4, 0.4, 0.4, 0.03);
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.CONSUME);
                return;
            }
            // Unload ammo/medical supply crate at Outpost Core / Resupply Barrel
            if ((CRATE_AMMO.equals(crateId) || CRATE_MEDICAL.equals(crateId)) && isOutpostSupplyPoint(sl, pos, bid)) {
                clearCarryCrateState(sp);
                PENDING_OUTPOST_UNLOADS.computeIfAbsent(sp.getUUID(), k -> new ArrayList<>())
                        .add(new OutpostUnloadInfo(pos.getX(), pos.getZ(), crateId, crateTag == null ? new CompoundTag() : crateTag.copy()));
                sl.playSound(null, pos, SoundEvents.IRON_DOOR_OPEN, SoundSource.BLOCKS, 0.85f, 1.2f);
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.CONSUME);
                return;
            }
            // Otherwise place crate down on Shift+RightClick or normal block click
            BlockPos placeAt = st.canBeReplaced() ? pos : pos.relative(event.getFace() == null ? Direction.UP : event.getFace());
            if ((crateTag == null || crateTag.isEmpty()) && (sl.getBlockState(placeAt).isAir() || sl.getBlockState(placeAt).canBeReplaced())) {
                clearCarryCrateState(sp);
                placeCrateBlock(sl, placeAt, crateId);
                sl.playSound(null, placeAt, SoundEvents.WOOD_PLACE, SoundSource.BLOCKS, 0.85f, 0.95f);
                sp.displayClientMessage(Component.literal("§e[已放置貨箱] §f" + crateDisplayNameZh(crateId)), true);
            } else {
                // Drop as protected ItemEntity so tiered CUSTOM_DATA is never lost
                clearCarryCrateState(sp);
                spawnProtectedCrateItem(sl, sp.getX(), sp.getY() + 0.2, sp.getZ(), crateId, crateTag);
                sl.playSound(null, pos, SoundEvents.ITEM_PICKUP, SoundSource.PLAYERS, 0.7f, 0.85f);
            }
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            return;
        }

        // 2. If not carrying a crate and right-clicking a carryable crate block: pick up into Two-Arm Carry!
        if (isCarryableCrateId(bid)) {
            if (StarfallCarryState.isCarryingWounded(sp)) {
                sp.displayClientMessage(Component.literal("§c[雙手佔用] §f背負傷兵期間無法抱起戰略貨箱！"), true);
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.FAIL);
                return;
            }
            CompoundTag blockCustomData = null;
            BlockEntity crateBe = sl.getBlockEntity(pos);
            if (crateBe != null) {
                CustomData cd = crateBe.components().get(DataComponents.CUSTOM_DATA);
                if (cd != null && !cd.isEmpty()) {
                    blockCustomData = cd.copyTag();
                }
            }
            if (startCarryCrate(sp, bid, blockCustomData)) {
                sl.setBlock(pos, Blocks.AIR.defaultBlockState(), Block.UPDATE_ALL);
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.CONSUME);
            }
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onRightClickItem(PlayerInteractEvent.RightClickItem event) {
        if (event.getLevel().isClientSide() || !(event.getEntity() instanceof ServerPlayer sp)) return;
        if (!isCarryingCrate(sp)) return;
        if (sp.isShiftKeyDown()) {
            dropCarriedCrate(sp, true);
        } else {
            sp.displayClientMessage(Component.literal("§e[武器已收起] §f雙手抱箱中無法使用武器或道具（對卡車右鍵裝載／潛行右鍵放下）"), true);
        }
        event.setCanceled(true);
        event.setCancellationResult(InteractionResult.CONSUME);
    }

    private static final java.util.Map<java.util.UUID, Long> LAST_CRATE_LOAD_TICK = new java.util.concurrent.ConcurrentHashMap<>();

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onEntityInteractSpecific(PlayerInteractEvent.EntityInteractSpecific event) {
        if (event.getLevel().isClientSide() || !(event.getEntity() instanceof ServerPlayer sp)) return;
        Entity target = event.getTarget();
        if (target == null) return;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(target.getType());
        String eid = key == null ? "" : key.toString();
        boolean isVeh = StarfallServerHotpaths.isSupportedVehicleId(eid) || eid.startsWith("automobility:");
        if (!isVeh) return;

        long nowTick = sp.level().getGameTime();
        Long lastLoad = LAST_CRATE_LOAD_TICK.get(sp.getUUID());
        if (lastLoad != null && (nowTick - lastLoad) <= 6L) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            return;
        }
        if (isCarryingCrate(sp)) {
            if (event.getHand() == InteractionHand.MAIN_HAND) {
                String crateId = getCarriedCrateId(sp);
                if (isCargoTruckEntity(target)) {
                    if (loadCrateIntoVehicle(sp, target, crateId)) {
                        LAST_CRATE_LOAD_TICK.put(sp.getUUID(), nowTick);
                    }
                } else if (isAircraftEntity(target)) {
                    sp.displayClientMessage(Component.literal("§c[憲章第 7 條禁空運] §f嚴禁將重型戰略貨箱裝載至直升機／飛行器！"), true);
                } else {
                    sp.displayClientMessage(Component.literal("§e[載具類型不符] §f請使用後勤卡車或裝甲運輸車裝載戰略貨箱。"), true);
                }
            }
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onEntityInteract(PlayerInteractEvent.EntityInteract event) {
        if (event.getLevel().isClientSide() || !(event.getEntity() instanceof ServerPlayer sp)) return;
        Entity target = event.getTarget();
        if (target == null) return;

        ResourceLocation keyPre = BuiltInRegistries.ENTITY_TYPE.getKey(target.getType());
        String eidPre = keyPre == null ? "" : keyPre.toString();
        boolean isVehPre = StarfallServerHotpaths.isSupportedVehicleId(eidPre) || eidPre.startsWith("automobility:");
        long nowTickPre = sp.level().getGameTime();
        if (isVehPre) {
            Long lastLoad = LAST_CRATE_LOAD_TICK.get(sp.getUUID());
            if (lastLoad != null && (nowTickPre - lastLoad) <= 6L) {
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.CONSUME);
                return;
            }
            if (isCarryingCrate(sp) && event.getHand() != InteractionHand.MAIN_HAND) {
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.CONSUME);
                return;
            }
        }
        if (event.getHand() != InteractionHand.MAIN_HAND) return;

        // 1. Carrying crate + right-clicking a vehicle -> load into cargo bed (or reject if aircraft)
        if (isCarryingCrate(sp)) {
            String crateId = getCarriedCrateId(sp);
            if (isVehPre) {
                if (isCargoTruckEntity(target)) {
                    if (loadCrateIntoVehicle(sp, target, crateId)) {
                        LAST_CRATE_LOAD_TICK.put(sp.getUUID(), nowTickPre);
                    }
                } else if (isAircraftEntity(target)) {
                    sp.displayClientMessage(Component.literal("§c[憲章第 7 條禁空運] §f嚴禁將重型戰略貨箱裝載至直升機／飛行器！"), true);
                } else {
                    sp.displayClientMessage(Component.literal("§e[載具類型不符] §f請使用後勤卡車或裝甲運輸車裝載戰略貨箱。"), true);
                }
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.CONSUME);
                return;
            }
        }

        // 2. Empty-handed Shift+RightClick on truck rear/body -> unload one crate into Two-Arm Carry
        if (!isCarryingCrate(sp) && !StarfallCarryState.isCarryingWounded(sp) && sp.isShiftKeyDown() && isCargoTruckEntity(target)) {
            if (getVehicleCrateCount(target) > 0) {
                CarriedCrateInfo unloaded = unloadOneCrateInfoFromVehicle(target);
                if (unloaded != null && !unloaded.crateId().isEmpty()) {
                    if (isCarryableCrateId(unloaded.crateId())) {
                        startCarryCrate(sp, unloaded.crateId(), unloaded.customData());
                    } else if (sp.level() instanceof ServerLevel sl) {
                        spawnProtectedCrateItem(sl, sp.getX(), sp.getY() + 0.2, sp.getZ(), unloaded.crateId(), unloaded.customData());
                    }
                    event.setCanceled(true);
                    event.setCancellationResult(InteractionResult.CONSUME);
                    return;
                }
            }
        }

        // 3. Holding Repair Hammer on flipped/stuck vehicle -> 3s (60t) hydraulic upright flip
        if (isHoldingRepairHammer(sp) && isFlippableVehicle(target)) {
            boolean needsFlip = isVehicleFlippedOrStuck(target);
            if (needsFlip) {
                long nowTick = sp.server != null ? sp.server.getTickCount() : target.level().getGameTime();
                FlipProgress fp = FLIP_PROGRESS.computeIfAbsent(sp.getUUID(), k -> new FlipProgress());
                if (fp.vehicleUuid == null || !fp.vehicleUuid.equals(target.getUUID()) || (nowTick - fp.lastInteractTick) > 25L) {
                    fp.vehicleUuid = target.getUUID();
                    fp.holdTicks = 0;
                }
                fp.lastInteractTick = nowTick;
                fp.holdTicks += 10; // each right-click/hold step advances 0.5s toward 3.0s (60 ticks)
                int pct = Math.min(100, Math.round((fp.holdTicks / 60.0f) * 100.0f));
                if (fp.holdTicks >= 60) {
                    FLIP_PROGRESS.remove(sp.getUUID());
                    performVehicleUprightFlip(sp, target);
                } else {
                    sp.displayClientMessage(Component.literal("§e[工程槌液壓頂升翻正] §f進度 §b" + pct + "%§f（持續按住右鍵達 3 秒翻正脫困）"), true);
                    if (target.level() instanceof ServerLevel sl) {
                        sl.playSound(null, target.blockPosition(), SoundEvents.PISTON_EXTEND, SoundSource.PLAYERS, 0.55f, 1.1f);
                    }
                }
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.CONSUME);
            }
        }
    }

    @SubscribeEvent
    public static void onPlayerLoggedOut(PlayerEvent.PlayerLoggedOutEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp) {
            FLIP_PROGRESS.remove(sp.getUUID());
            PENDING_FORGE_DEPOSITS.remove(sp.getUUID());
            PENDING_FORGE_DEPOSIT_DETAILS.remove(sp.getUUID());
            PENDING_OUTPOST_UNLOADS.remove(sp.getUUID());
            if (isCarryingCrate(sp)) {
                dropCarriedCrate(sp, true);
            }
        }
    }

    @SubscribeEvent
    public static void onLivingDeath(LivingDeathEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp) {
            FLIP_PROGRESS.remove(sp.getUUID());
            if (isCarryingCrate(sp)) {
                dropCarriedCrate(sp, true);
            }
        }
    }

    @SubscribeEvent
    public static void onServerStopping(ServerStoppingEvent event) {
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            if (isCarryingCrate(sp)) {
                dropCarriedCrate(sp, true);
            }
        }
        CARRIED_CRATE_BY_PLAYER.clear();
        FLIP_PROGRESS.clear();
    }

    @SubscribeEvent
    public static void onServerTickPost(ServerTickEvent.Post event) {
        if (event == null || event.getServer() == null) return;
        ensureFleetCallbackRegistered();
        MinecraftServer srv = event.getServer();
        CompoundTag p = StarfallWallPresets.getKubeJsPersistentData(srv);
        boolean emptyPaused = p != null && p.getBoolean("sb_empty_paused");
        boolean paused = p != null && p.getBoolean("sb_paused");
        boolean afkPaused = p != null && p.getBoolean("sb_afk_paused");
        int tick = srv.getTickCount();
        long activeTick = (p != null && p.getLong("sb_m3_active_ticks") > 0L) ? p.getLong("sb_m3_active_ticks") : tick;

        // 1. Carrying crate slowness, PlayerRevive bleeding auto-drop, vehicle eject, and sync
        for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
            if (sp == null || sp.isRemoved()) continue;
            if (isCarryingCrate(sp)) {
                if (StarfallBackpackBridge.isPlayerBleeding(sp)) {
                    dropCarriedCrate(sp, true);
                    continue;
                }
                if ((tick % 10) == 0) {
                    sp.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 25, 0, true, false, true));
                    if (sp.level() instanceof ServerLevel sl) {
                        StarfallHoloNetwork.broadcastCarryState(sl, sp.getId(), -1, "crate", getCarriedCrateId(sp));
                    }
                }
                if (sp.isPassenger() && sp.getVehicle() != null) {
                    sp.stopRiding();
                    dropCarriedCrate(sp, true);
                }
            }
            // Also check Charter Row 7 airlift ban if a player inside an aircraft picks up a heavy crate
            if ((tick % 10) == 5 && sp.isPassenger() && isAircraftEntity(sp.getVehicle()) && hasHeavyCratePayload(sp)) {
                ejectHeavyCratesFromPlayerToGround(sp);
                sp.displayClientMessage(Component.literal("§c[憲章第 7 條禁空運] §f飛行器禁止搭載重型戰略貨箱，貨箱已安全卸落地面！"), true);
            }
        }

        try {
            tickConvoyTruckBodies(srv, tick);
        } catch (Throwable ignored) {
        }

        if (emptyPaused || paused || afkPaused) return;

        ServerLevel ow = srv.overworld();
        if (ow == null) return;

        // 2. Vehicle highway buff (Lv2/Lv3) vs Lv0 drag + aircraft heavy_crate cargo ban + road-blocker timer
        if ((tick % 4) == 2) {
            tickVehiclesHighwayAndCargo(srv, ow, p, tick, activeTick);
        }

        // 3. VTOL 18-22m high-altitude drone clearance & radar spotting
        if ((tick % 4) == 0) {
            tickVtolCombatDrones(srv, ow, p, tick);
        }

        // 4. Strategic ground ItemEntity fireproof protection
        if ((tick % 20) == 13) {
            for (Entity e : ow.getAllEntities()) {
                if (e instanceof ItemEntity ie && isHeavyCrateStack(ie.getItem())) {
                    protectCrateItemEntity(ie);
                }
            }
        }
    }

    // ---------------------------------------------------------------------
    // Internal Helpers: Highway Buff, Aircraft Cargo Purge, Flip, VTOL Drones
    // ---------------------------------------------------------------------

    private static void ejectHeavyCratesFromPlayerToGround(ServerPlayer sp) {
        if (!(sp.level() instanceof ServerLevel sl)) return;
        Inventory inv = sp.getInventory();
        for (int i = 0; i < inv.getContainerSize(); i++) {
            ItemStack st = inv.getItem(i);
            if (!isHeavyCrateStack(st)) continue;
            ResourceLocation key = BuiltInRegistries.ITEM.getKey(st.getItem());
            String id = key == null ? "" : key.toString();
            CustomData cd = st.get(DataComponents.CUSTOM_DATA);
            CompoundTag tag = (cd != null && !cd.isEmpty()) ? cd.copyTag() : null;
            int cnt = Math.max(1, st.getCount());
            inv.setItem(i, ItemStack.EMPTY);
            for (int c = 0; c < cnt; c++) {
                spawnProtectedCrateItem(sl, sp.getX(), sp.getY() + 0.3, sp.getZ(), id, tag);
            }
        }
        inv.setChanged();
        if (sp.inventoryMenu != null) sp.inventoryMenu.broadcastChanges();
    }

    private static void tickVehiclesHighwayAndCargo(MinecraftServer srv, ServerLevel ow, CompoundTag p, long tick, long activeTick) {
        int maxRoadLv = 1;
        if (p != null) {
            for (String k : p.getAllKeys()) {
                if (k.startsWith("sb_wf_road_lv_")) {
                    maxRoadLv = Math.max(maxRoadLv, p.getInt(k));
                }
            }
        }
        for (Entity e : ow.getAllEntities()) {
            if (e == null || !e.isAlive()) continue;
            if (e instanceof VehicleEntity veW && veW.isWreck()) continue;
            ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
            if (key == null) continue;
            String eid = key.toString();
            boolean isVeh = StarfallServerHotpaths.isSupportedVehicleId(eid) || eid.startsWith("automobility:");
            if (!isVeh) continue;

            // Aircraft heavy crate cargo rejection (preserves exact purged crate IDs & CUSTOM_DATA)
            if (isAircraftEntity(e)) {
                List<CarriedCrateInfo> purged = unloadAllCrateInfosOfType(e, HEAVY_CRATES);
                if (!purged.isEmpty()) {
                    for (int i = 0; i < purged.size(); i++) {
                        double ox = ((i % 3) - 1) * 0.4;
                        double oz = ((i / 3) - 1) * 0.4;
                        CarriedCrateInfo info = purged.get(i);
                        spawnProtectedCrateItem(ow, e.getX() + ox, e.getY() + 0.3, e.getZ() + oz, info.crateId(), info.customData());
                    }
                    if (e.getControllingPassenger() instanceof ServerPlayer sp) {
                        sp.displayClientMessage(Component.literal("§c[禁空運] §f飛行器貨艙嚴禁裝載重型戰略貨箱，已自動卸出！"), true);
                    }
                }
                continue;
            }

            // Track combat damage timestamp & update vehicle pos in StarfallWarfrontStore
            if ((tick % 20) == 2 && isTrackedPlayerVehicle(e)) {
                syncVehicleToStore(e);
            }
            if ((tick % 20) == 2 && e instanceof VehicleEntity veDmg) {
                CompoundTag pdDmg = ((IEntityExtension) e).getPersistentData();
                float curHp = veDmg.getHealth();
                if (!pdDmg.contains("sb_prev_hull_hp")) {
                    pdDmg.putFloat("sb_prev_hull_hp", curHp);
                } else {
                    float prevHp = pdDmg.getFloat("sb_prev_hull_hp");
                    if (curHp + 0.05f < prevHp) {
                        pdDmg.putLong(NBT_LAST_COMBAT_TICK, activeTick);
                    }
                    pdDmg.putFloat("sb_prev_hull_hp", curHp);
                }
            }

            // Road speed buff / mud drag when driven
            if (e.getControllingPassenger() instanceof Player) {
                BlockPos below = e.blockPosition().below();
                BlockState floorSt = ow.getBlockState(below);
                ResourceLocation floorKey = BuiltInRegistries.BLOCK.getKey(floorSt.getBlock());
                String floorId = floorKey == null ? "" : floorKey.toString();
                Vec3 vel = e.getDeltaMovement();
                double hSpeedSq = vel.x * vel.x + vel.z * vel.z;
                if (hSpeedSq > 0.002 && hSpeedSq < 1.8) {
                    boolean isHighwayBlock = "minecraft:gray_concrete".equals(floorId)
                            || "minecraft:black_concrete".equals(floorId)
                            || "factory_blocks:hazard".equals(floorId)
                            || floorId.startsWith("citycraft:");
                    boolean isMudOrCrater = "minecraft:mud".equals(floorId)
                            || "minecraft:coarse_dirt".equals(floorId)
                            || "minecraft:packed_mud".equals(floorId);
                    if (isHighwayBlock) {
                        double mult = (maxRoadLv >= 3) ? 1.24 : 1.15;
                        e.setDeltaMovement(vel.x * mult, vel.y, vel.z * mult);
                        e.hurtMarked = true;
                    } else if (isMudOrCrater) {
                        e.setDeltaMovement(vel.x * 0.78, vel.y, vel.z * 0.78);
                        e.hurtMarked = true;
                    }
                }
            }

            // Track unattended road-blocker idle ticks (15m = 18000t)
            if ((tick % 20) == 2 && !e.getTags().contains("sb_ai_convoy")) {
                boolean empty = e.getPassengers().isEmpty() && getVehicleCrateCount(e) == 0;
                CompoundTag pd = ((IEntityExtension) e).getPersistentData();
                if (!empty) {
                    pd.putInt(NBT_ROAD_IDLE_TICKS, 0);
                } else {
                    boolean playerNear = false;
                    for (ServerPlayer sp : ow.players()) {
                        if (!sp.isSpectator() && sp.distanceToSqr(e) <= (32.0 * 32.0)) {
                            playerNear = true;
                            break;
                        }
                    }
                    if (playerNear) {
                        pd.putInt(NBT_ROAD_IDLE_TICKS, 0);
                    } else {
                        BlockPos below = e.blockPosition().below();
                        ResourceLocation fk = BuiltInRegistries.BLOCK.getKey(ow.getBlockState(below).getBlock());
                        String fid = fk == null ? "" : fk.toString();
                        boolean onRoad = "minecraft:gray_concrete".equals(fid)
                                || "minecraft:black_concrete".equals(fid)
                                || "minecraft:polished_andesite".equals(fid)
                                || "minecraft:cobblestone".equals(fid)
                                || "factory_blocks:hazard".equals(fid)
                                || fid.startsWith("citycraft:");
                        if (onRoad) {
                            int nextIdle = pd.getInt(NBT_ROAD_IDLE_TICKS) + 20;
                            pd.putInt(NBT_ROAD_IDLE_TICKS, nextIdle);
                            if (nextIdle >= 18000 && p != null && p.getBoolean("sb_core_built")
                                    && "OK".equals(canRemoteTowVehicle(ow, e, activeTick))) {
                                double hqX = p.getInt("sb_core_x") + 16.5;
                                double hqY = p.getInt("sb_core_y") + 1.0;
                                double hqZ = p.getInt("sb_core_z") + 16.5;
                                if (e.distanceToSqr(hqX, hqY, hqZ) > (40.0 * 40.0)) {
                                    e.teleportTo(ow, hqX, hqY, hqZ, Collections.emptySet(), e.getYRot(), 0.0f);
                                    pd.putInt(NBT_ROAD_IDLE_TICKS, 0);
                                    p.putInt("sb_autotow_count", p.getInt("sb_autotow_count") + 1);
                                    if (srv != null) {
                                        srv.getPlayerList().broadcastSystemMessage(
                                                Component.literal("§7[道路清障自動拖吊] §f偵測到無主空車阻塞公路超過 15 分鐘，已自動拖回主堡車場！"), false);
                                    }
                                }
                            }
                        } else {
                            pd.putInt(NBT_ROAD_IDLE_TICKS, 0);
                        }
                    }
                }
            }
        }
    }

    private static void tickVtolCombatDrones(MinecraftServer srv, ServerLevel ow, CompoundTag p, int tick) {
        ensureDronReflection();
        List<Integer> spottedIds = (tick % 20 == 0) ? new ArrayList<>() : null;

        for (Entity e : ow.getAllEntities()) {
            if (e == null || !e.isAlive()) continue;
            ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
            boolean isCtDrone = key != null && "celestech:combat_drone".equals(key.toString());
            if (!isCtDrone && !e.getTags().contains("sb_ct_drone")) continue;

            int surfY = ow.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, e.getBlockX(), e.getBlockZ());
            double layerMin = surfY + 18.0;
            double layerTarget = surfY + 20.0;
            double layerMax = surfY + 22.0;

            boolean returning = false;
            boolean hasCombatTarget = false;
            LivingEntity combatTarget = null;
            BlockPos hangarPos = null;
            String stateName = "";

            if (dronCombateClass != null && dronCombateClass.isInstance(e)) {
                try {
                    Object stObj = mDronEstado != null ? mDronEstado.invoke(e) : null;
                    stateName = stObj == null ? "" : stObj.toString();
                    returning = mDronRegresando != null && Boolean.TRUE.equals(mDronRegresando.invoke(e));
                    hangarPos = mDronHangar != null ? (BlockPos) mDronHangar.invoke(e) : null;
                    combatTarget = fDronObjetivo != null ? (LivingEntity) fDronObjetivo.get(e) : null;
                    hasCombatTarget = combatTarget != null && combatTarget.isAlive();

                    if (mDronOrigenPatrulla != null && mDronSetOrigenPatrulla != null) {
                        Vec3 orig = (Vec3) mDronOrigenPatrulla.invoke(e);
                        if (orig != null && orig.y < layerMin) {
                            mDronSetOrigenPatrulla.invoke(e, new Vec3(orig.x, layerTarget, orig.z));
                        }
                    }
                } catch (Throwable ignored) {
                }
            }

            Vec3 vel = e.getDeltaMovement();
            double y = e.getY();

            if (returning && hangarPos != null) {
                double dx = (hangarPos.getX() + 0.5) - e.getX();
                double dz = (hangarPos.getZ() + 0.5) - e.getZ();
                double hDist = Math.hypot(dx, dz);
                if (hDist <= 3.5) {
                    // VTOL vertical landing descent onto hangar pad
                    double dy = (hangarPos.getY() + 1.0) - y;
                    e.setDeltaMovement(dx * 0.12, Math.max(-0.28, Math.min(0.18, dy * 0.25)), dz * 0.12);
                    e.hurtMarked = true;
                    continue;
                }
            }

            if (!returning && !"APARCADO".equals(stateName) && !"MUERTO".equals(stateName)) {
                if (y < layerMin - 0.5 && !hasCombatTarget) {
                    // VTOL vertical climb straight to 18-22m clearance layer
                    e.setDeltaMovement(vel.x * 0.25, 0.42, vel.z * 0.25);
                    e.hurtMarked = true;
                } else if (!hasCombatTarget) {
                    if (y < layerMin) {
                        e.setDeltaMovement(vel.x, Math.max(vel.y, 0.22), vel.z);
                        e.hurtMarked = true;
                    } else if (y > layerMax + 2.0) {
                        e.setDeltaMovement(vel.x, Math.min(vel.y, -0.14), vel.z);
                        e.hurtMarked = true;
                    }
                } else {
                    // Combat dive engagement: stay above target + 8m, dive tracers when closing
                    double minAttackY = Math.max(surfY + 10.0, combatTarget.getY() + 8.0);
                    if (y < minAttackY) {
                        e.setDeltaMovement(vel.x, 0.28, vel.z);
                        e.hurtMarked = true;
                    }
                    if ((tick % 8) == 0 && e.distanceToSqr(combatTarget) <= (42.0 * 42.0)) {
                        ow.sendParticles(ParticleTypes.END_ROD, e.getX(), e.getY() - 0.2, e.getZ(), 2, 0.1, 0.1, 0.1, 0.02);
                    }
                }
            }

            if (spottedIds != null) {
                AABB scan = new AABB(e.getX() - 32, e.getY() - 28, e.getZ() - 32, e.getX() + 32, e.getY() + 12, e.getZ() + 32);
                for (LivingEntity le : ow.getEntitiesOfClass(LivingEntity.class, scan)) {
                    if (le != null && le.isAlive() && StarfallServerHotpaths.isHostileEnemy(le) && !StarfallServerHotpaths.isFriendlyDefender(le)) {
                        spottedIds.add(le.getId());
                    }
                }
            }
        }

        if (spottedIds != null && !spottedIds.isEmpty()) {
            List<Integer> limited = spottedIds.size() > 128 ? spottedIds.subList(0, 128) : spottedIds;
            for (ServerPlayer sp : srv.getPlayerList().getPlayers()) {
                StarfallHoloNetwork.sendSpottedEntities(sp, limited);
            }
        }
    }

    private static void ensureDronReflection() {
        if (dronReflectionChecked) return;
        dronReflectionChecked = true;
        try {
            Class<?> cls = Class.forName("com.crist.celestech.dron.DronCombate");
            dronCombateClass = cls;
            mDronEstado = cls.getMethod("estado");
            mDronOrigenPatrulla = cls.getMethod("origenPatrulla");
            mDronSetOrigenPatrulla = cls.getMethod("setOrigenPatrulla", Vec3.class);
            mDronHangar = cls.getMethod("hangar");
            mDronRegresando = cls.getMethod("regresando");
            fDronObjetivo = cls.getDeclaredField("objetivoCombate");
            fDronObjetivo.setAccessible(true);
        } catch (Throwable ignored) {
        }
    }

    private static boolean isHoldingRepairHammer(Player pl) {
        if (pl == null) return false;
        ItemStack st = pl.getMainHandItem();
        if (st.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(st.getItem());
        return key != null && "starfall_bastion:repair_hammer".equals(key.toString());
    }

    private static boolean isFlippableVehicle(Entity target) {
        if (target == null || !target.isAlive()) return false;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(target.getType());
        if (key == null) return false;
        String eid = key.toString();
        return StarfallServerHotpaths.isSupportedVehicleId(eid) || eid.startsWith("automobility:");
    }

    public static boolean isVehicleFlippedOrStuck(Entity target) {
        if (target == null) return false;
        if (Math.abs(target.getXRot()) > 25.0f) return true;
        if (target instanceof VehicleEntity ve) {
            if (Math.abs(ve.getRoll()) > 25.0f || Math.abs(ve.getRollAngle()) > 25.0f) return true;
        }
        return target.horizontalCollision || target.isInWall();
    }

    public static void performVehicleUprightFlip(ServerPlayer sp, Entity target) {
        if (target == null || !(target.level() instanceof ServerLevel sl)) return;
        target.setXRot(0.0f);
        target.xRotO = 0.0f;
        if (target instanceof VehicleEntity ve) {
            try {
                ve.setRoll(0.0f);
                ve.setPrevRoll(0.0f);
                ve.setRollAngle(0.0f);
                ve.setRollVelocity(0.0f);
            } catch (Throwable ignored) {
            }
        }
        target.setDeltaMovement(0.0, 0.25, 0.0);
        target.teleportTo(target.getX(), target.getY() + 0.85, target.getZ());
        target.hurtMarked = true;
        sl.playSound(null, target.blockPosition(), SoundEvents.ANVIL_USE, SoundSource.PLAYERS, 0.9f, 1.0f);
        sl.sendParticles(ParticleTypes.CLOUD, target.getX(), target.getY() + 0.6, target.getZ(), 14, 0.6, 0.25, 0.6, 0.04);
        if (sp != null) {
            sp.displayClientMessage(Component.literal("§a[千斤頂翻正完成] §f載具已安全翻正並脫離彈坑！"), true);
        }
    }

    private static boolean isHqForgeBlock(ServerLevel sl, BlockPos pos, String blockId) {
        if (!"minecraft:blast_furnace".equals(blockId) && !"minecraft:anvil".equals(blockId)
                && !"minecraft:smithing_table".equals(blockId) && !"oritech:machine_core_4".equals(blockId)
                && !"oritech:foundry_block".equals(blockId)) {
            return false;
        }
        CompoundTag p = StarfallWallPresets.getKubeJsPersistentData(sl.getServer());
        if (p == null || !p.getBoolean("sb_core_built")) return false;
        double dx = pos.getX() - p.getInt("sb_core_x");
        double dz = pos.getZ() - p.getInt("sb_core_z");
        return (dx * dx + dz * dz) <= (64.0 * 64.0);
    }

    private static boolean isOutpostSupplyPoint(ServerLevel sl, BlockPos pos, String blockId) {
        if (!"minecraft:barrel".equals(blockId) && !"oritech:small_storage_block".equals(blockId)
                && !"minecraft:beacon".equals(blockId) && !"minecraft:emerald_block".equals(blockId)) {
            return false;
        }
        CompoundTag p = StarfallWallPresets.getKubeJsPersistentData(sl.getServer());
        if (p == null) return false;
        double dx = pos.getX() - p.getInt("sb_core_x");
        double dz = pos.getZ() - p.getInt("sb_core_z");
        return (dx * dx + dz * dz) > (80.0 * 80.0);
    }

    // ---------------------------------------------------------------------
    // Physical Escort Convoy Unit Management (armed_escort mode)
    // ---------------------------------------------------------------------

    private static volatile boolean CONVOY_DIAG_ENABLED = false;
    private static final java.util.Map<java.util.UUID, String> CONVOY_DIAG_STATE = new java.util.concurrent.ConcurrentHashMap<>();

    public static boolean isConvoyDiagEnabled() {
        return CONVOY_DIAG_ENABLED;
    }

    public static String convoyDebugCommand(ServerPlayer pl, String mode) {
        String m = (mode == null) ? "once" : mode.trim().toLowerCase(java.util.Locale.ROOT);
        if ("on".equals(m)) {
            CONVOY_DIAG_ENABLED = true;
            String msg = "§a[ConvoyDiag] §f車隊即時遙測日誌已 §a開啟§f（每 2 秒及狀態切換時寫入 latest.log）。";
            if (pl != null) pl.sendSystemMessage(Component.literal(msg));
            LOGGER.info("[ConvoyDiag] Telemetry ENABLED by {}", pl != null ? pl.getName().getString() : "console");
        } else if ("off".equals(m)) {
            CONVOY_DIAG_ENABLED = false;
            String msg = "§e[ConvoyDiag] §f車隊即時遙測日誌已 §c關閉§f。";
            if (pl != null) pl.sendSystemMessage(Component.literal(msg));
            LOGGER.info("[ConvoyDiag] Telemetry DISABLED by {}", pl != null ? pl.getName().getString() : "console");
            return msg;
        }
        StringBuilder sb = new StringBuilder();
        int count = 0;
        for (Entity d : CONVOY_DRIVERS) {
            if (d == null || !d.isAlive() || d.isRemoved()) continue;
            count++;
            String cid = "?";
            for (String tg : d.getTags()) {
                if (tg.startsWith("sb_convoy_id_")) {
                    cid = tg.substring("sb_convoy_id_".length());
                    break;
                }
            }
            double[] tgt = CONVOY_TARGET_STATE.get(d.getUUID());
            String st = CONVOY_DIAG_STATE.getOrDefault(d.getUUID(), "INIT");
            String typeId = BuiltInRegistries.ENTITY_TYPE.getKey(d.getType()).toString();
            String tgtStr = (tgt != null)
                    ? String.format(java.util.Locale.ROOT, "(%.1f, %.1f, %.1f) spd=%.2f", tgt[0], tgt[1], tgt[2], tgt[3])
                    : "none";
            double dist = (tgt != null) ? Math.hypot(tgt[0] - d.getX(), tgt[2] - d.getZ()) : -1.0;
            String line = String.format(
                    java.util.Locale.ROOT,
                    "[ConvoyDiag] #%s [%s] pos=(%.1f, %.1f, %.1f) yaw=%.1f tgt=%s dist=%.1f state=%s pas=%d",
                    cid, typeId, d.getX(), d.getY(), d.getZ(), d.getYRot(), tgtStr, dist, st, d.getPassengers().size()
            );
            LOGGER.info(line);
            if (pl != null) {
                pl.sendSystemMessage(Component.literal("§b" + line));
            }
            if (sb.length() > 0) sb.append("\n");
            sb.append(line);
        }
        if (count == 0) {
            String empty = "[ConvoyDiag] 目前沒有活躍的實體車隊（CONVOY_DRIVERS=0）。";
            LOGGER.info(empty);
            if (pl != null) pl.sendSystemMessage(Component.literal("§e" + empty));
            return empty;
        }
        return sb.toString();
    }

    public static boolean pausePhysicalConvoyUnit(ServerLevel level, String convoyId) {
        if (level == null || level.isClientSide() || convoyId == null || convoyId.isEmpty()) return false;
        String idTag = "sb_convoy_id_" + convoyId;
        boolean pausedAny = false;
        for (Entity e : level.getAllEntities()) {
            if (e == null || !e.isAlive() || !e.getTags().contains("sb_convoy_unit") || !e.getTags().contains(idTag)) {
                continue;
            }
            double[] tgt = CONVOY_TARGET_STATE.get(e.getUUID());
            if (tgt != null) {
                tgt[3] = 0.0;
            }
            e.setDeltaMovement(0.0, e.getDeltaMovement().y, 0.0);
            CONVOY_DIAG_STATE.put(e.getUUID(), "HALTED_SOS");
            pausedAny = true;
        }
        return pausedAny;
    }

    public static Entity spawnOrSyncPhysicalConvoyUnit(
            ServerLevel level,
            String convoyId,
            double x,
            double y,
            double z,
            double targetX,
            double targetZ,
            double speed
    ) {
        if (level == null || level.isClientSide() || convoyId == null || convoyId.isEmpty()) return null;
        String idTag = "sb_convoy_id_" + convoyId;
        Entity existing = null;
        for (Entity e : level.getAllEntities()) {
            if (e != null && e.isAlive() && e.getTags().contains("sb_convoy_unit") && e.getTags().contains(idTag)) {
                if (e instanceof VehicleEntity ve && ve.isWreck()) {
                    continue;
                }
                existing = e;
                break;
            }
        }
        if (existing != null) {
            existing.removeTag("sb_tactical_ai");
            if (existing instanceof Mob m) {
                clearConvoyMobGoals(m);
            }
            ensureConvoyTruckBody(level, existing, convoyId);
            drivePhysicalConvoyUnit(level, convoyId, targetX, y, targetZ, speed);
            return existing;
        }
        BlockPos spawnPos = BlockPos.containing(x, y, z);
        if (!level.isLoaded(spawnPos)) {
            return null;
        }
        int resolvedY = resolveGroundOrRoadY(level, spawnPos.getX(), spawnPos.getZ(), y);
        spawnPos = new BlockPos(spawnPos.getX(), resolvedY, spawnPos.getZ());
        EntityType<?> type = BuiltInRegistries.ENTITY_TYPE.get(ResourceLocation.parse("superbwarfare:sodayo_pick_up_hmg"));
        if (type == null || type == EntityType.PIG) {
            type = BuiltInRegistries.ENTITY_TYPE.get(ResourceLocation.parse("superbwarfare:truck"));
        }
        if (type == null || type == EntityType.PIG) {
            type = EntityType.IRON_GOLEM;
        }
        Entity created = type.create(level, null, spawnPos, MobSpawnType.EVENT, true, false);
        if (created == null) return null;
        created.moveTo(spawnPos.getX() + 0.5, spawnPos.getY(), spawnPos.getZ() + 0.5, 0.0f, 0.0f);
        created.addTag("sb_convoy_unit");
        created.addTag(idTag);
        created.addTag("sb_friendly_npc");
        created.setCustomName(Component.literal("§b[武裝補給車隊 #" + convoyId + "]"));
        created.setCustomNameVisible(true);
        if (created instanceof Mob m) {
            m.setPersistenceRequired();
            clearConvoyMobGoals(m);
        }
        level.addFreshEntity(created);
        ensureConvoyTruckBody(level, created, convoyId);
        drivePhysicalConvoyUnit(level, convoyId, targetX, spawnPos.getY(), targetZ, speed);
        if (CONVOY_DIAG_ENABLED) {
            LOGGER.info("[ConvoyDiag] Spawned convoy #{} type={} at ({}, {}, {}) -> target=({}, {})",
                    convoyId, BuiltInRegistries.ENTITY_TYPE.getKey(created.getType()),
                    spawnPos.getX() + 0.5, spawnPos.getY(), spawnPos.getZ() + 0.5, targetX, targetZ);
        }
        return created;
    }

    // ---------------------------------------------------------------------
    // Convoy truck body: block_display/text_display passengers riding the driver.
    // Local frame: +Z forward, origin = driver feet. Each part {block, cx, y0, cz, sx, sy, sz}.
    // ---------------------------------------------------------------------
    public static final String CONVOY_BODY_TAG = "sb_convoy_body";
    private static final Object[][] CONVOY_TRUCK_PARTS = new Object[][]{
            {"minecraft:black_concrete", 0.0, 0.45, 0.0, 2.2, 0.40, 5.4},          // chassis
            {"minecraft:green_terracotta", 0.0, 0.85, 1.9, 2.2, 1.45, 1.6},        // cab
            {"minecraft:light_blue_stained_glass", 0.0, 1.55, 2.71, 1.9, 0.6, 0.06}, // windshield
            {"minecraft:gray_concrete", 0.0, 0.55, 2.75, 2.2, 0.35, 0.12},          // bumper
            {"minecraft:sea_lantern", 0.75, 1.0, 2.73, 0.35, 0.25, 0.06},           // headlight R
            {"minecraft:sea_lantern", -0.75, 1.0, 2.73, 0.35, 0.25, 0.06},          // headlight L
            {"minecraft:green_wool", 0.0, 0.85, -1.0, 2.3, 1.85, 3.4},             // canvas cargo box
            {"minecraft:redstone_lamp", 0.0, 0.9, -2.73, 1.6, 0.2, 0.06},           // tail lights
            {"minecraft:coal_block", 1.15, 0.0, 1.95, 0.35, 0.9, 0.9},              // wheels
            {"minecraft:coal_block", -1.15, 0.0, 1.95, 0.35, 0.9, 0.9},
            {"minecraft:coal_block", 1.15, 0.0, -0.9, 0.35, 0.9, 0.9},
            {"minecraft:coal_block", -1.15, 0.0, -0.9, 0.35, 0.9, 0.9},
            {"minecraft:coal_block", 1.15, 0.0, -2.0, 0.35, 0.9, 0.9},
            {"minecraft:coal_block", -1.15, 0.0, -2.0, 0.35, 0.9, 0.9}
    };
    private static final java.util.Set<Entity> CONVOY_DRIVERS = java.util.Collections.newSetFromMap(new java.util.concurrent.ConcurrentHashMap<>());
    private static final java.util.Map<java.util.UUID, double[]> CONVOY_STUCK_STATE = new java.util.concurrent.ConcurrentHashMap<>();
    private static final java.util.Map<java.util.UUID, double[]> CONVOY_TARGET_STATE = new java.util.concurrent.ConcurrentHashMap<>();
    private static final java.util.Map<java.util.UUID, java.util.ArrayDeque<double[]>> CONVOY_PATH_QUEUE = new java.util.concurrent.ConcurrentHashMap<>();
    private static final java.lang.reflect.Field CONVOY_GOAL_SELECTOR_FIELD;
    private static final java.lang.reflect.Field CONVOY_TARGET_SELECTOR_FIELD;
    static {
        java.lang.reflect.Field gf = null;
        java.lang.reflect.Field tf = null;
        try {
            java.lang.reflect.Field[] gsFields = java.util.Arrays.stream(Mob.class.getDeclaredFields())
                    .filter(f -> f.getType() == net.minecraft.world.entity.ai.goal.GoalSelector.class)
                    .toArray(java.lang.reflect.Field[]::new);
            for (java.lang.reflect.Field f : gsFields) {
                f.setAccessible(true);
                String n = f.getName();
                if ("goalSelector".equals(n)) gf = f;
                else if ("targetSelector".equals(n)) tf = f;
            }
            if (gf == null && gsFields.length >= 1) gf = gsFields[0];
            if (tf == null && gsFields.length >= 2) tf = gsFields[1];
        } catch (Throwable ignored) {}
        CONVOY_GOAL_SELECTOR_FIELD = gf;
        CONVOY_TARGET_SELECTOR_FIELD = tf;
    }

    private static void clearConvoyMobGoals(Mob m) {
        if (m == null) return;
        try {
            if (CONVOY_GOAL_SELECTOR_FIELD != null) {
                Object gs = CONVOY_GOAL_SELECTOR_FIELD.get(m);
                if (gs instanceof net.minecraft.world.entity.ai.goal.GoalSelector g) {
                    g.removeAllGoals(goal -> true);
                }
            }
            if (CONVOY_TARGET_SELECTOR_FIELD != null) {
                Object ts = CONVOY_TARGET_SELECTOR_FIELD.get(m);
                if (ts instanceof net.minecraft.world.entity.ai.goal.GoalSelector g) {
                    g.removeAllGoals(goal -> true);
                }
            }
        } catch (Throwable ignored) {}
    }

    public static int convoyTruckPartCount() {
        return 1; // 1 invisible sb_convoy_driver seated on real SuperbWarfare pickup truck
    }

    private static ListTag floatList(double... v) {
        ListTag l = new ListTag();
        for (double d : v) l.add(FloatTag.valueOf((float) d));
        return l;
    }

    private static CompoundTag displayTransform(double tx, double ty, double tz, double sx, double sy, double sz) {
        CompoundTag t = new CompoundTag();
        t.put("left_rotation", floatList(0, 0, 0, 1));
        t.put("right_rotation", floatList(0, 0, 0, 1));
        t.put("translation", floatList(tx, ty, tz));
        t.put("scale", floatList(sx, sy, sz));
        return t;
    }

    private static int countConvoyBodyParts(Entity driver) {
        int n = 0;
        for (Entity pas : driver.getPassengers()) {
            if (pas != null && pas.getTags().contains(CONVOY_BODY_TAG)) n++;
        }
        return n;
    }

    public static int ensureConvoyTruckBody(ServerLevel level, Entity vehicle, String convoyId) {
        if (level == null || vehicle == null || !vehicle.isAlive()) return 0;
        CONVOY_DRIVERS.add(vehicle);
        // Clean up any legacy block_display/text_display shell parts.
        for (Entity pas : new ArrayList<>(vehicle.getPassengers())) {
            if (pas != null && pas.getTags().contains(CONVOY_BODY_TAG)) {
                pas.stopRiding();
                pas.discard();
            }
        }
        // Reserve Seat 0 (driver seat) with an invisible, silent, invulnerable AI driver so
        // players who right-click the pickup automatically board passenger/HMG seats (Seat 1+).
        if (vehicle instanceof VehicleEntity) {
            boolean hasDriver = false;
            for (Entity pas : vehicle.getPassengers()) {
                if (pas != null && pas.isAlive() && pas.getTags().contains("sb_convoy_driver")) {
                    hasDriver = true;
                    break;
                }
            }
            if (!hasDriver) {
                EntityType<?> drvType = BuiltInRegistries.ENTITY_TYPE.get(ResourceLocation.parse("easy_npc:humanoid"));
                if (drvType == null || drvType == EntityType.PIG) {
                    drvType = EntityType.VILLAGER;
                }
                Entity drv = drvType.create(level, null, vehicle.blockPosition(), MobSpawnType.EVENT, false, false);
                if (drv != null) {
                    drv.moveTo(vehicle.getX(), vehicle.getY(), vehicle.getZ(), vehicle.getYRot(), 0.0f);
                    drv.addTag("sb_convoy_driver");
                    drv.addTag("sb_convoy_id_" + convoyId);
                    drv.addTag("sb_friendly_npc");
                    drv.addTag("sb_event_mob");
                    drv.addTag("sb_role_sapper");
                    drv.setInvulnerable(true);
                    drv.setSilent(true);
                    drv.setInvisible(false);
                    drv.setCustomName(Component.literal("§a[車隊駕駛員]"));
                    drv.setCustomNameVisible(false);
                    if (drv instanceof Mob dm) {
                        dm.setNoAi(true);
                        dm.setPersistenceRequired();
                    }
                    level.addFreshEntity(drv);
                    if (!drv.startRiding(vehicle, true)) {
                        drv.discard();
                    }
                }
            }
        }
        return 1;
    }

    /** Per-tick: deterministic waypoint kinematics for convoy vehicles + [ConvoyDiag] telemetry. */
    private static void tickConvoyTruckBodies(MinecraftServer srv, int tick) {
        java.util.Iterator<Entity> it = CONVOY_DRIVERS.iterator();
        while (it.hasNext()) {
            Entity d = it.next();
            boolean wrecked = (d instanceof VehicleEntity ve && ve.isWreck());
            if (d == null || d.isRemoved() || !d.isAlive() || wrecked) {
                if (d != null) {
                    for (Entity pas : new ArrayList<>(d.getPassengers())) {
                        if (pas != null && (pas.getTags().contains(CONVOY_BODY_TAG) || pas.getTags().contains("sb_convoy_driver"))) {
                            pas.stopRiding();
                            pas.discard();
                        }
                    }
                    CONVOY_TARGET_STATE.remove(d.getUUID());
                    CONVOY_STUCK_STATE.remove(d.getUUID());
                    CONVOY_DIAG_STATE.remove(d.getUUID());
                    CONVOY_PATH_QUEUE.remove(d.getUUID());
                }
                it.remove();
                continue;
            }
            if (d.level() instanceof ServerLevel sl && sl.isLoaded(d.blockPosition())) {
                // Ensure Seat 0 is always occupied by sb_convoy_driver so players board Seat 1+ (HMG/passenger)
                if (d instanceof VehicleEntity) {
                    List<Entity> curPas = d.getPassengers();
                    boolean driverFirst = !curPas.isEmpty() && curPas.get(0) != null && curPas.get(0).getTags().contains("sb_convoy_driver");
                    if (!driverFirst) {
                        List<Player> displacedPlayers = new ArrayList<>();
                        for (Entity pas : new ArrayList<>(curPas)) {
                            if (pas instanceof Player pl) {
                                pl.stopRiding();
                                displacedPlayers.add(pl);
                            }
                        }
                        String cidTmp = "0";
                        for (String tg : d.getTags()) {
                            if (tg.startsWith("sb_convoy_id_")) { cidTmp = tg.substring("sb_convoy_id_".length()); break; }
                        }
                        ensureConvoyTruckBody(sl, d, cidTmp);
                        for (Player pl : displacedPlayers) {
                            pl.startRiding(d, true);
                        }
                    }
                }
                double[] tgt = CONVOY_TARGET_STATE.get(d.getUUID());
                String prevState = CONVOY_DIAG_STATE.getOrDefault(d.getUUID(), "INIT");
                String nextState = prevState;
                if (tgt == null) {
                    nextState = "NO_TARGET";
                } else if (tgt[3] <= 0.01) {
                    nextState = "HALTED_SOS";
                    d.setDeltaMovement(0.0, d.getDeltaMovement().y, 0.0);
                } else {
                    double dx = tgt[0] - d.getX();
                    double dz = tgt[2] - d.getZ();
                    double horiz = Math.hypot(dx, dz);
                    // Seamlessly advance through queued waypoints on the same tick (zero corner/gate pause!)
                    java.util.ArrayDeque<double[]> q = CONVOY_PATH_QUEUE.get(d.getUUID());
                    while (horiz <= 3.0 && q != null && !q.isEmpty()) {
                        double[] nxt = q.pollFirst();
                        if (nxt != null && nxt.length >= 2) {
                            tgt[0] = nxt[0];
                            tgt[2] = nxt[1];
                            dx = tgt[0] - d.getX();
                            dz = tgt[2] - d.getZ();
                            horiz = Math.hypot(dx, dz);
                        }
                    }
                    if (horiz <= 2.0) {
                        nextState = "AT_WAYPOINT";
                        d.setDeltaMovement(0.0, d.getDeltaMovement().y, 0.0);
                    } else {
                        double ux = dx / horiz;
                        double uz = dz / horiz;
                        // Check 2.8m ahead along center ray (y+1.2 & y+2.0) to avoid snagging on gate pillars
                        BlockPos aheadPos = BlockPos.containing(d.getX() + ux * 2.8, d.getY() + 1.2, d.getZ() + uz * 2.8);
                        boolean blockedAhead = sl.isLoaded(aheadPos)
                                && sl.getBlockState(aheadPos).blocksMotion()
                                && sl.getBlockState(aheadPos.above()).blocksMotion();
                        if (blockedAhead) {
                            double[] stuck = CONVOY_STUCK_STATE.computeIfAbsent(d.getUUID(), k -> new double[]{0.0, 0.0});
                            if (stuck.length < 2) {
                                stuck = new double[]{stuck[0], 0.0};
                                CONVOY_STUCK_STATE.put(d.getUUID(), stuck);
                            }
                            if (stuck[1] > 0.0) {
                                // Active bypass window to clear gate pillar/threshold cleanly
                                stuck[1] -= 1.0;
                                blockedAhead = false;
                            } else {
                                stuck[0] += 1.0;
                                if (stuck[0] >= 40.0) {
                                    // Enter 25-tick bypass window after 2s snag
                                    blockedAhead = false;
                                    stuck[0] = 0.0;
                                    stuck[1] = 25.0;
                                }
                            }
                        } else {
                            double[] stuck = CONVOY_STUCK_STATE.get(d.getUUID());
                            if (stuck != null && stuck.length >= 2 && stuck[1] > 0.0) {
                                stuck[1] -= 1.0;
                            } else {
                                CONVOY_STUCK_STATE.remove(d.getUUID());
                            }
                        }
                        if (blockedAhead) {
                            nextState = "WAITING_GATE";
                            d.setDeltaMovement(0.0, d.getDeltaMovement().y, 0.0);
                        } else {
                            nextState = "MOVING";
                            float targetYaw = (float) (Math.atan2(-dx, dz) * 180.0 / Math.PI);
                            float curYaw = d.getYRot();
                            float diff = targetYaw - curYaw;
                            while (diff > 180.0f) diff -= 360.0f;
                            while (diff < -180.0f) diff += 360.0f;
                            float maxTurn = 22.0f;
                            float newYaw = curYaw + Math.max(-maxTurn, Math.min(maxTurn, diff));
                            double stepDist = Math.max(0.18, Math.min(0.42, tgt[3] * 0.20));
                            double nx = d.getX() + ux * stepDist;
                            double nz = d.getZ() + uz * stepDist;
                            int groundY = resolveGroundOrRoadY(sl, (int) Math.floor(nx), (int) Math.floor(nz), d.getY());
                            double ny = d.getY();
                            double dyGround = groundY - ny;
                            if (Math.abs(dyGround) <= 2.5) {
                                ny += Math.max(-0.35, Math.min(0.35, dyGround));
                            }
                            d.setYRot(newYaw);
                            d.yRotO = newYaw;
                            d.setDeltaMovement(ux * stepDist, 0.0, uz * stepDist);
                            d.moveTo(nx, ny, nz, newYaw, 0.0f);
                            d.hurtMarked = true;
                        }
                    }
                }
                CONVOY_DIAG_STATE.put(d.getUUID(), nextState);
                if (CONVOY_DIAG_ENABLED && (!nextState.equals(prevState) || (tick % 40) == 0)) {
                    String cid = "?";
                    for (String tg : d.getTags()) {
                        if (tg.startsWith("sb_convoy_id_")) {
                            cid = tg.substring("sb_convoy_id_".length());
                            break;
                        }
                    }
                    double dist = (tgt != null) ? Math.hypot(tgt[0] - d.getX(), tgt[2] - d.getZ()) : -1.0;
                    LOGGER.info(String.format(
                            java.util.Locale.ROOT,
                            "[ConvoyDiag] #%s state=%s->%s pos=(%.1f,%.1f,%.1f) tgt=%s dist=%.1f yaw=%.1f pas=%d",
                            cid, prevState, nextState, d.getX(), d.getY(), d.getZ(),
                            tgt != null ? String.format(java.util.Locale.ROOT, "(%.1f,%.1f)", tgt[0], tgt[2]) : "none",
                            dist, d.getYRot(), d.getPassengers().size()
                    ));
                }
            }
        }
        if ((tick % 40) == 17) {
            for (ServerLevel lv : srv.getAllLevels()) {
                List<Entity> orphans = new ArrayList<>();
                for (Entity e : lv.getAllEntities()) {
                    if (e != null && (e.getTags().contains(CONVOY_BODY_TAG) || e.getTags().contains("sb_convoy_driver")) && e.getVehicle() == null) {
                        orphans.add(e);
                    }
                }
                for (Entity e : orphans) e.discard();
            }
        }
    }

    private static int resolveGroundOrRoadY(ServerLevel level, int bx, int bz, double hintY) {
        StarfallWarfrontStore.RoadDeckHit roadHit = StarfallWarfrontStore.queryRoadDeckSample(bx, bz);
        if (roadHit.valid()) {
            return roadHit.y();
        }
        int baseY = (int) Math.round(hintY);
        int minY = level.getMinBuildHeight() + 1;
        int maxY = level.getMaxBuildHeight() - 3;
        int[] offsets = {0, -1, 1, -2, 2, -3, 3};
        for (int off : offsets) {
            int cy = baseY + off;
            if (cy < minY || cy > maxY) continue;
            BlockPos pos = new BlockPos(bx, cy, bz);
            if (!level.isLoaded(pos)) continue;
            if (level.getBlockState(pos.below()).blocksMotion()
                    && !level.getBlockState(pos).blocksMotion()
                    && !level.getBlockState(pos.above()).blocksMotion()) {
                return cy;
            }
        }
        int sy = level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, bx, bz);
        if (sy > level.getMinBuildHeight() && sy < level.getMaxBuildHeight() && sy <= hintY + 4.0) {
            return sy;
        }
        return baseY;
    }

    public static boolean drivePhysicalConvoyUnit(
            ServerLevel level,
            String convoyId,
            double wx,
            double wy,
            double wz,
            double speed
    ) {
        if (level == null || level.isClientSide() || convoyId == null || convoyId.isEmpty()) return false;
        String idTag = "sb_convoy_id_" + convoyId;
        boolean droveAny = false;
        for (Entity e : level.getAllEntities()) {
            if (e == null || !e.isAlive() || !e.getTags().contains("sb_convoy_unit") || !e.getTags().contains(idTag)) {
                continue;
            }
            if (e instanceof VehicleEntity ve && ve.isWreck()) {
                continue;
            }
            if (!level.isLoaded(e.blockPosition())) {
                continue;
            }
            CONVOY_DRIVERS.add(e);
            CONVOY_TARGET_STATE.put(e.getUUID(), new double[]{wx, wy, wz, speed});
            droveAny = true;
        }
        return droveAny;
    }

    public static int despawnPhysicalConvoyUnits(ServerLevel level) {
        return despawnPhysicalConvoyUnits(level, null);
    }

    public static int despawnPhysicalConvoyUnits(ServerLevel level, String convoyId) {
        if (level == null || level.isClientSide()) return 0;
        String idTag = (convoyId != null && !convoyId.isEmpty()) ? ("sb_convoy_id_" + convoyId) : null;
        List<Entity> toRemove = new ArrayList<>();
        for (Entity e : level.getAllEntities()) {
            if (e != null && (e.getTags().contains("sb_convoy_unit") || e.getTags().contains(CONVOY_BODY_TAG) || e.getTags().contains("sb_convoy_driver"))) {
                if (idTag == null || e.getTags().contains(idTag)) {
                    toRemove.add(e);
                }
            }
        }
        for (Entity e : toRemove) {
            CONVOY_DRIVERS.remove(e);
            CONVOY_STUCK_STATE.remove(e.getUUID());
            CONVOY_TARGET_STATE.remove(e.getUUID());
            CONVOY_DIAG_STATE.remove(e.getUUID());
            e.ejectPassengers();
            e.discard();
        }
        return toRemove.size();
    }

    public static boolean setConvoyWaypoints(
            ServerLevel level,
            String convoyId,
            String csvXZ,
            double speed
    ) {
        if (level == null || level.isClientSide() || convoyId == null || convoyId.isEmpty() || csvXZ == null || csvXZ.isEmpty()) {
            return false;
        }
        String[] parts = csvXZ.split(",");
        if (parts.length < 2) return false;
        double[] flatXZ = new double[(parts.length / 2) * 2];
        int validLen = 0;
        for (int i = 0; i + 1 < parts.length; i += 2) {
            try {
                flatXZ[validLen++] = Double.parseDouble(parts[i].trim());
                flatXZ[validLen++] = Double.parseDouble(parts[i + 1].trim());
            } catch (NumberFormatException ignored) {
            }
        }
        if (validLen < 2) return false;
        String idTag = "sb_convoy_id_" + convoyId;
        boolean updated = false;
        for (Entity e : level.getAllEntities()) {
            if (e == null || !e.isAlive() || !e.getTags().contains("sb_convoy_unit") || !e.getTags().contains(idTag)) {
                continue;
            }
            if (e instanceof VehicleEntity ve && ve.isWreck()) continue;
            java.util.ArrayDeque<double[]> q = new java.util.ArrayDeque<>();
            for (int i = 0; i + 1 < validLen; i += 2) {
                q.addLast(new double[]{flatXZ[i], flatXZ[i + 1]});
            }
            // Skip waypoints already right under/behind the vehicle to keep smooth forward flow
            while (q.size() > 1) {
                double[] head = q.peekFirst();
                if (head != null && Math.hypot(head[0] - e.getX(), head[1] - e.getZ()) <= 3.0) {
                    q.pollFirst();
                } else {
                    break;
                }
            }
            double[] first = q.pollFirst();
            if (first != null) {
                CONVOY_DRIVERS.add(e);
                CONVOY_TARGET_STATE.put(e.getUUID(), new double[]{first[0], e.getY(), first[1], Math.max(0.0, speed)});
                CONVOY_PATH_QUEUE.put(e.getUUID(), q);
                updated = true;
            }
        }
        return updated;
    }

    public static boolean isAnyConvoyNear(
            ServerLevel level,
            double gx,
            int gy,
            double gz,
            double radius,
            double yTol
    ) {
        if (level == null || CONVOY_DRIVERS.isEmpty()) return false;
        double rSq = radius * radius;
        for (Entity e : CONVOY_DRIVERS) {
            if (e == null || !e.isAlive() || e.isRemoved() || e.level() != level) continue;
            if (e instanceof VehicleEntity ve && ve.isWreck()) continue;
            if (Math.abs(e.getY() - gy) > yTol) continue;
            double dx = e.getX() - gx;
            double dz = e.getZ() - gz;
            if ((dx * dx + dz * dz) <= rSq) {
                return true;
            }
        }
        return false;
    }
}
