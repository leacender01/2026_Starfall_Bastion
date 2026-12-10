package com.starfall.bridge;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.simibubi.create.content.contraptions.glue.SuperGlueEntity;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.DustParticleOptions;
import net.minecraft.core.particles.ParticleOptions;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.piston.PistonStructureResolver;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.BooleanProperty;
import net.minecraft.world.level.block.state.properties.Property;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.entity.player.AttackEntityEvent;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import net.neoforged.neoforge.event.level.BlockEvent;
import net.neoforged.neoforge.event.level.ExplosionEvent;
import net.neoforged.neoforge.event.level.LevelEvent;
import net.neoforged.neoforge.event.level.PistonEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import com.entropy.tacz_turrets.turret.TurretEntity;
import com.entropy.tacz_turrets.util.TurretAllies;
import com.entropy.tacz_turrets.util.TurretEnergyStorage;
import org.joml.Vector3f;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import rbasamoyai.createbigcannons.cannon_control.contraption.PitchOrientedContraptionEntity;
import rbasamoyai.createbigcannons.munitions.autocannon.ammo_container.AutocannonAmmoContainerItem;
import rbasamoyai.createbigcannons.munitions.autocannon.ammo_container.AutocannonAmmoContainerItemContainer;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * R6 System-Only Create Big Cannons Turret Bridge & Player-Side Create/CBC Blockade.
 * Handles programmatic CannonMount assembly, SuperGlue welding, direct yaw/pitch aiming,
 * zero-griefing combat volleys, watchdog reassembly, and complete survival blockade.
 */
public final class StarfallCbcTurretBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger(StarfallCbcTurretBridge.class);
    private static final AtomicBoolean INITIALIZED = new AtomicBoolean(false);
    private static final AtomicInteger BLOCKED_OPS = new AtomicInteger(0);
    private static final Map<UUID, Long> LAST_BLOCK_WARN_MS = new ConcurrentHashMap<>();
    private static final Map<UUID, float[]> LAST_SEATED_LOOK = new ConcurrentHashMap<>();
    private static final Map<String, Integer> LAST_MG_FIRE_TICK = new ConcurrentHashMap<>();
    private static final List<PendingEnemyShell> PENDING_SHELLS = new ArrayList<>();
    private static final int ENEMY_AG_FUSE_TICKS = 100;
    private static volatile boolean hasPendingShells = false;

    private static volatile Class<?> MOUNT_BE_CLASS;
    private static volatile Class<?> CANNON_BE_INTERFACE;
    private static volatile Method CANNON_BEHAVIOR_METHOD;
    private static volatile Method SET_CONNECTED_FACE_METHOD;
    private static volatile Method SET_WELDED_METHOD;
    private static volatile Method ASSEMBLE_METHOD;
    private static volatile Method DISASSEMBLE_METHOD;
    private static volatile Method IS_RUNNING_METHOD;
    private static volatile Method GET_CONTRAPTION_METHOD;
    private static volatile Method SET_YAW_METHOD;
    private static volatile Method SET_PITCH_METHOD;
    private static volatile Method APPLY_ROTATION_METHOD;
    private static volatile Method SEND_DATA_METHOD;
    private static volatile java.lang.reflect.Field CANNON_YAW_FIELD;
    private static volatile java.lang.reflect.Field CANNON_PITCH_FIELD;
    private static volatile boolean reflectionInit = false;

    private static final class PendingEnemyShell {
        final ServerLevel level;
        final int launchTick;
        final int impactTick;
        final int fuseTicks;
        final double sx, sy, sz;
        final double ix, iy, iz;
        final float damage;
        int lastCountdownSec;

        PendingEnemyShell(ServerLevel level, int launchTick, int impactTick, double sx, double sy, double sz,
                          double ix, double iy, double iz, float damage, int initialCountdownSec) {
            this.level = level;
            this.launchTick = launchTick;
            this.impactTick = impactTick;
            this.fuseTicks = Math.max(1, impactTick - launchTick);
            this.sx = sx;
            this.sy = sy;
            this.sz = sz;
            this.ix = ix;
            this.iy = iy;
            this.iz = iz;
            this.damage = damage;
            this.lastCountdownSec = initialCountdownSec;
        }
    }

    private StarfallCbcTurretBridge() {
    }

    public static void init() {
        if (!INITIALIZED.compareAndSet(false, true)) return;
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onEntityInteract);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onEntityInteractSpecific);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onAttackEntity);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onRightClickBlock);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onRightClickItem);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onLeftClickBlock);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onBlockBreak);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onBlockPlace);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onExplosionDetonate);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCbcTurretBridge::onPistonPre);
        NeoForge.EVENT_BUS.addListener(StarfallCbcTurretBridge::onLevelUnload);
        NeoForge.EVENT_BUS.addListener(StarfallCbcTurretBridge::onServerStopped);
        NeoForge.EVENT_BUS.addListener(StarfallCbcTurretBridge::onServerTickPost);
    }

    private static final Map<UUID, Integer> LAST_TURRET_SHOT_TICK = new ConcurrentHashMap<>();
    private static volatile java.lang.reflect.Field TURRET_LAST_SHOT_FIELD = null;
    private static volatile java.lang.reflect.Field TURRET_ENERGY_FIELD = null;
    private static volatile boolean turretWearReflectionInit = false;

    private static void ensureTurretWearReflection() {
        if (turretWearReflectionInit) return;
        turretWearReflectionInit = true;
        try {
            TURRET_LAST_SHOT_FIELD = TurretEntity.class.getDeclaredField("lastShotTick");
            TURRET_LAST_SHOT_FIELD.setAccessible(true);
            TURRET_ENERGY_FIELD = TurretEntity.class.getDeclaredField("energy");
            TURRET_ENERGY_FIELD.setAccessible(true);
        } catch (Throwable ignored) {
        }
    }

    private static void onServerTickPost(ServerTickEvent.Post event) {
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        int tickNow = srv.getTickCount();
        ServerLevel overworld = srv.overworld();
        if (overworld == null) return;
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(srv);
        if (pdata != null && (pdata.getBoolean("sb_paused") || pdata.getBoolean("sb_empty_paused") || pdata.getBoolean("sb_afk_paused"))) {
            return;
        }
        tickSeatedPlayerEmplacements(srv, overworld, tickNow);
        if (tickNow % 10 != 0) return;
        tickTaczTurretsWearAndAllies(srv, overworld, pdata, tickNow);
        if (tickNow % 40 == 0 && pdata != null) {
            tickFrontlineMgCrateResupply(srv, overworld, pdata);
        }
    }

    private static void tickTaczTurretsWearAndAllies(MinecraftServer srv, ServerLevel level, CompoundTag pdata, int tickNow) {
        ensureTurretWearReflection();
        List<ServerPlayer> pls = level.players();
        if (pls.isEmpty()) return;
        boolean baseBlackout = pdata != null && pdata.getInt("sb_power_blackout_until") > tickNow;
        int coreX = pdata != null ? pdata.getInt("sb_core_x") : 0;
        int coreZ = pdata != null ? pdata.getInt("sb_core_z") : 0;
        TurretAllies alliesData = null;
        try {
            alliesData = TurretAllies.get(srv);
        } catch (Throwable ignored) {
        }
        Set<UUID> seen = new java.util.HashSet<>();
        for (int pi = 0; pi < pls.size(); pi++) {
            ServerPlayer sp = pls.get(pi);
            if (sp == null || sp.isSpectator()) continue;
            AABB box = sp.getBoundingBox().inflate(72.0, 32.0, 72.0);
            List<TurretEntity> turrets = level.getEntitiesOfClass(TurretEntity.class, box, Entity::isAlive);
            for (int ti = 0; ti < turrets.size(); ti++) {
                TurretEntity te = turrets.get(ti);
                if (!seen.add(te.getUUID())) continue;
                // Sync all online players as allies so tacz_turrets never target players/allies
                if (alliesData != null && te.owner != null) {
                    for (int ai = 0; ai < pls.size(); ai++) {
                        ServerPlayer ap = pls.get(ai);
                        if (ap != null && !ap.getUUID().equals(te.owner) && !alliesData.isAlly(te.owner, ap.getUUID())) {
                            alliesData.addAlly(te.owner, ap.getUUID());
                        }
                    }
                }
                if (te.getTarget() != null && (te.getTarget() instanceof Player || StarfallServerHotpaths.isFriendlyDefender(te.getTarget()) || !te.getTarget().isAlive())) {
                    te.setTarget(null);
                }

                // Track finite barrel wear & battery consumption
                CompoundTag pd = ((IEntityExtension) (Object) te).getPersistentData();
                if (!pd.contains("sb_tur_barrel_hp")) pd.putInt("sb_tur_barrel_hp", 100);
                if (!pd.contains("sb_tur_battery")) pd.putInt("sb_tur_battery", 1000);
                int barrelHp = pd.getInt("sb_tur_barrel_hp");
                int battery = pd.getInt("sb_tur_battery");

                if (TURRET_LAST_SHOT_FIELD != null) {
                    try {
                        int shotTick = TURRET_LAST_SHOT_FIELD.getInt(te);
                        Integer prev = LAST_TURRET_SHOT_TICK.put(te.getUUID(), shotTick);
                        if (prev != null && shotTick > prev) {
                            barrelHp = Math.max(0, barrelHp - 1);
                            battery = Math.max(0, battery - 4);
                            pd.putInt("sb_tur_barrel_hp", barrelHp);
                            pd.putInt("sb_tur_battery", battery);
                            if (TURRET_ENERGY_FIELD != null && TURRET_ENERGY_FIELD.get(te) instanceof TurretEnergyStorage tes) {
                                tes.consume(15);
                            }
                        }
                    } catch (Throwable ignored) {
                    }
                }
                boolean inBaseBlackout = baseBlackout && Math.hypot(te.getX() - coreX, te.getZ() - coreZ) <= 140.0;
                if (inBaseBlackout) {
                    te.setTarget(null);
                    if (TURRET_ENERGY_FIELD != null) {
                        try {
                            if (TURRET_ENERGY_FIELD.get(te) instanceof TurretEnergyStorage tes) {
                                tes.consume(tes.getEnergyStored());
                            }
                        } catch (Throwable ignored) {
                        }
                    }
                    continue;
                }
                if (barrelHp <= 0 || battery <= 0) {
                    te.setTarget(null);
                    if (tickNow % 40 == 0) {
                        level.sendParticles(ParticleTypes.SMOKE, te.getX(), te.getY() + 1.2, te.getZ(), 4, 0.25, 0.2, 0.25, 0.01);
                    }
                } else if (te.getTarget() == null) {
                    double scanR = Math.max(20.0, Math.min(48.0, te.getRange()));
                    AABB tgtBox = te.getBoundingBox().inflate(scanR, 16.0, scanR);
                    List<LivingEntity> cands = level.getEntitiesOfClass(LivingEntity.class, tgtBox, Entity::isAlive);
                    LivingEntity bestHostile = null;
                    double bestDistSq = Double.MAX_VALUE;
                    for (int ci = 0; ci < cands.size(); ci++) {
                        LivingEntity cand = cands.get(ci);
                        if (cand instanceof Player || StarfallServerHotpaths.isFriendlyDefender(cand)) continue;
                        if (!(StarfallServerHotpaths.isHostileEnemy(cand) || StarfallServerHotpaths.hasAnyTag(cand, StarfallServerHotpaths.ENEMY_FACTION_TAGS))) continue;
                        double d2 = te.distanceToSqr(cand);
                        if (d2 < bestDistSq && te.hasLineOfSight(cand)) {
                            bestDistSq = d2;
                            bestHostile = cand;
                        }
                    }
                    if (bestHostile != null) {
                        te.setTarget(bestHostile);
                    }
                }
            }
        }
    }

    public static boolean repairAndMaintainTaczTurret(ServerLevel level, Entity turret, boolean fullRestore) {
        if (level == null || !(turret instanceof TurretEntity te) || !te.isAlive()) return false;
        CompoundTag pd = ((IEntityExtension) (Object) te).getPersistentData();
        int barrel = pd.getInt("sb_tur_barrel_hp");
        int bat = pd.getInt("sb_tur_battery");
        int newBarrel = fullRestore ? 100 : Math.min(100, barrel + 45);
        int newBat = fullRestore ? 1000 : Math.min(1000, bat + 450);
        pd.putInt("sb_tur_barrel_hp", newBarrel);
        pd.putInt("sb_tur_battery", newBat);
        ensureTurretWearReflection();
        if (TURRET_ENERGY_FIELD != null) {
            try {
                if (TURRET_ENERGY_FIELD.get(te) instanceof TurretEnergyStorage tes) {
                    tes.setEnergy(Math.max(tes.getEnergyStored(), newBat * 10));
                }
            } catch (Throwable ignored) {
            }
        }
        level.sendParticles(ParticleTypes.ELECTRIC_SPARK, te.getX(), te.getY() + 1.1, te.getZ(), 8, 0.3, 0.3, 0.3, 0.04);
        return true;
    }

    private static void tickFrontlineMgCrateResupply(MinecraftServer srv, ServerLevel level, CompoundTag pdata) {
        List<MgCoord> mgs = loadPlayerMgEmplacements(srv);
        for (int i = 0; i < mgs.size(); i++) {
            MgCoord mg = mgs.get(i);
            if (!mg.isAlive()) continue;
            BlockPos mp = new BlockPos(mg.mx, mg.my, mg.mz);
            if (!level.isLoaded(mp)) continue;
            int curAmmo = getPlayerMgAmmoCount(level, mg.mx, mg.my, mg.mz);
            if (curAmmo >= 0 && curAmmo < 24) {
                if (consumeNearbyAmmoCrate(level, pdata, mg.mx, mg.my, mg.mz)) {
                    refillPlayerMgAmmo(level, mg.mx, mg.my, mg.mz, 128);
                    level.sendParticles(ParticleTypes.HAPPY_VILLAGER, mg.mx + 0.5, mg.my + 1.2, mg.mz + 0.5, 6, 0.4, 0.3, 0.4, 0.02);
                }
            }
        }
    }

    public static boolean consumeNearbyAmmoCrate(ServerLevel level, CompoundTag pdata, int mx, int my, int mz) {
        if (level == null) return false;
        // 1. Check nearby container blocks for starfall_bastion:ammo_supply_crate or superbwarfare:ammo_box
        BlockPos center = new BlockPos(mx, my, mz);
        for (int dx = -6; dx <= 6; dx++) {
            for (int dz = -6; dz <= 6; dz++) {
                for (int dy = -2; dy <= 2; dy++) {
                    BlockPos p = center.offset(dx, dy, dz);
                    if (!level.isLoaded(p)) continue;
                    BlockEntity be = level.getBlockEntity(p);
                    if (be instanceof net.minecraft.world.Container cont) {
                        for (int slot = 0; slot < cont.getContainerSize(); slot++) {
                            ItemStack st = cont.getItem(slot);
                            if (st.isEmpty()) continue;
                            ResourceLocation rk = BuiltInRegistries.ITEM.getKey(st.getItem());
                            String sid = rk == null ? "" : rk.toString();
                            if ("starfall_bastion:ammo_supply_crate".equals(sid) || "superbwarfare:ammo_box".equals(sid)) {
                                st.shrink(1);
                                cont.setChanged();
                                return true;
                            }
                        }
                    }
                }
            }
        }
        // 2. Fallback: consume from HQ / outpost virtual crate stock if present
        if (pdata != null && pdata.getInt("sb_frontline_crate_stock") > 0) {
            pdata.putInt("sb_frontline_crate_stock", pdata.getInt("sb_frontline_crate_stock") - 1);
            return true;
        }
        return false;
    }

    public static void clearPendingEnemyShells() {
        synchronized (PENDING_SHELLS) {
            PENDING_SHELLS.clear();
            hasPendingShells = false;
        }
    }

    private static void onLevelUnload(LevelEvent.Unload event) {
        if (!(event.getLevel() instanceof ServerLevel sl)) return;
        synchronized (PENDING_SHELLS) {
            for (int i = PENDING_SHELLS.size() - 1; i >= 0; i--) {
                if (PENDING_SHELLS.get(i).level == sl) {
                    PENDING_SHELLS.remove(i);
                }
            }
            hasPendingShells = !PENDING_SHELLS.isEmpty();
        }
        LAST_BLOCK_WARN_MS.clear();
        LAST_SEATED_LOOK.clear();
    }

    private static void onServerStopped(ServerStoppedEvent event) {
        clearPendingEnemyShells();
        LAST_BLOCK_WARN_MS.clear();
        LAST_SEATED_LOOK.clear();
        LAST_TURRET_SHOT_TICK.clear();
    }

    private static void ensureReflection() {
        if (reflectionInit) return;
        reflectionInit = true;
        try {
            Class<?> cls = Class.forName("rbasamoyai.createbigcannons.cannon_control.cannon_mount.CannonMountBlockEntity");
            MOUNT_BE_CLASS = cls;
            ASSEMBLE_METHOD = cls.getDeclaredMethod("assemble");
            ASSEMBLE_METHOD.setAccessible(true);
            DISASSEMBLE_METHOD = cls.getMethod("disassemble");
            IS_RUNNING_METHOD = cls.getMethod("isRunning");
            GET_CONTRAPTION_METHOD = cls.getMethod("getContraption");
            SET_YAW_METHOD = cls.getMethod("setYaw", float.class);
            SET_PITCH_METHOD = cls.getMethod("setPitch", float.class);
            APPLY_ROTATION_METHOD = cls.getDeclaredMethod("applyRotation");
            APPLY_ROTATION_METHOD.setAccessible(true);
            SEND_DATA_METHOD = cls.getMethod("sendData");
            try {
                CANNON_YAW_FIELD = cls.getDeclaredField("cannonYaw");
                CANNON_YAW_FIELD.setAccessible(true);
                CANNON_PITCH_FIELD = cls.getDeclaredField("cannonPitch");
                CANNON_PITCH_FIELD.setAccessible(true);
            } catch (Throwable ignoredFields) {
            }
        } catch (Throwable t) {
            LOGGER.warn("[StarfallCbcTurretBridge] Failed reflecting CannonMountBlockEntity methods: " + t);
        }
        try {
            Class<?> icbe = Class.forName("rbasamoyai.createbigcannons.cannons.ICannonBlockEntity");
            CANNON_BE_INTERFACE = icbe;
            CANNON_BEHAVIOR_METHOD = icbe.getMethod("cannonBehavior");
            Class<?> cbCls = Class.forName("rbasamoyai.createbigcannons.cannons.CannonBehavior");
            SET_CONNECTED_FACE_METHOD = cbCls.getMethod("setConnectedFace", Direction.class, boolean.class);
            SET_WELDED_METHOD = cbCls.getMethod("setWelded", Direction.class, boolean.class);
        } catch (Throwable t) {
            LOGGER.warn("[StarfallCbcTurretBridge] Failed reflecting CannonBehavior methods: " + t);
        }
    }

    private static void connectCannonBlockPair(ServerLevel level, BlockPos posA, BlockPos posB, Direction dirAtoB) {
        if (CANNON_BE_INTERFACE == null || CANNON_BEHAVIOR_METHOD == null || SET_CONNECTED_FACE_METHOD == null) return;
        BlockEntity beA = level.getBlockEntity(posA);
        BlockEntity beB = level.getBlockEntity(posB);
        try {
            if (CANNON_BE_INTERFACE.isInstance(beA)) {
                Object behA = CANNON_BEHAVIOR_METHOD.invoke(beA);
                if (behA != null) {
                    SET_CONNECTED_FACE_METHOD.invoke(behA, dirAtoB, true);
                    if (SET_WELDED_METHOD != null) SET_WELDED_METHOD.invoke(behA, dirAtoB, true);
                    beA.setChanged();
                }
            }
            if (CANNON_BE_INTERFACE.isInstance(beB)) {
                Object behB = CANNON_BEHAVIOR_METHOD.invoke(beB);
                if (behB != null) {
                    SET_CONNECTED_FACE_METHOD.invoke(behB, dirAtoB.getOpposite(), true);
                    if (SET_WELDED_METHOD != null) SET_WELDED_METHOD.invoke(behB, dirAtoB.getOpposite(), true);
                    beB.setChanged();
                }
            }
        } catch (Throwable t) {
            LOGGER.warn("[StarfallCbcTurretBridge] connectCannonBlockPair failed: " + t);
        }
    }

    private static boolean isCannonMountBe(BlockEntity be) {
        ensureReflection();
        return be != null && MOUNT_BE_CLASS != null && MOUNT_BE_CLASS.isInstance(be);
    }

    private static boolean isMountRunning(BlockEntity be) {
        if (!isCannonMountBe(be) || IS_RUNNING_METHOD == null) return false;
        try {
            return Boolean.TRUE.equals(IS_RUNNING_METHOD.invoke(be));
        } catch (Throwable t) {
            return false;
        }
    }

    private static PitchOrientedContraptionEntity getMountContraption(BlockEntity be) {
        if (!isCannonMountBe(be) || GET_CONTRAPTION_METHOD == null) return null;
        try {
            Object res = GET_CONTRAPTION_METHOD.invoke(be);
            return (res instanceof PitchOrientedContraptionEntity pce) ? pce : null;
        } catch (Throwable t) {
            return null;
        }
    }

    private static void disassembleMount(BlockEntity be) {
        if (!isCannonMountBe(be) || DISASSEMBLE_METHOD == null) return;
        try {
            DISASSEMBLE_METHOD.invoke(be);
        } catch (Throwable ignored) {
        }
    }

    public static int getBlockedOpsCount() {
        return BLOCKED_OPS.get();
    }

    private static boolean isBlockedNamespace(String ns) {
        return "create".equals(ns) || "createbigcannons".equals(ns) || "ritchiesprojectilelib".equals(ns);
    }

    public static boolean isBlockedItemStack(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        return key != null && isBlockedNamespace(key.getNamespace());
    }

    public static boolean isBlockedBlockState(BlockState state) {
        if (state == null || state.isAir()) return false;
        ResourceLocation key = BuiltInRegistries.BLOCK.getKey(state.getBlock());
        return key != null && isBlockedNamespace(key.getNamespace());
    }

    private static boolean isCbcContraptionOrGlueEntity(Entity target) {
        if (target == null) return false;
        if (StarfallCreateMechanismController.isSystemMechanismEntity(target)) {
            return false;
        }
        if (target instanceof PitchOrientedContraptionEntity || target instanceof SuperGlueEntity) {
            return true;
        }
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(target.getType());
        if (key != null && "createbigcannons".equals(key.getNamespace())) {
            return true;
        }
        return key != null && isBlockedNamespace(key.getNamespace());
    }

    private record MgCoord(String id, int mx, int my, int mz, String facing, String state, String kind, int ammo) {
        boolean isAlive() {
            return "alive".equals(state);
        }
    }

    private static List<MgCoord> loadPlayerMgEmplacements(MinecraftServer server) {
        List<MgCoord> list = new ArrayList<>();
        if (server == null) return list;
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(server);
        if (pdata == null || !pdata.contains("sb_mg_emplacements_json")) return list;
        String raw = pdata.getString("sb_mg_emplacements_json");
        if (raw == null || raw.isEmpty() || "[]".equals(raw)) return list;
        try {
            JsonElement el = JsonParser.parseString(raw);
            if (!el.isJsonArray()) return list;
            for (JsonElement item : el.getAsJsonArray()) {
                if (!item.isJsonObject()) continue;
                JsonObject obj = item.getAsJsonObject();
                if (!obj.has("mx") || !obj.has("my") || !obj.has("mz")) continue;
                String id = obj.has("id") ? obj.get("id").getAsString() : "";
                String facing = obj.has("facing") ? obj.get("facing").getAsString() : "north";
                String state = obj.has("state") ? obj.get("state").getAsString() : "alive";
                String kind = obj.has("kind") ? obj.get("kind").getAsString() : "mg";
                int ammo = obj.has("ammo") ? obj.get("ammo").getAsInt() : ("artillery".equals(kind) ? 12 : 128);
                list.add(new MgCoord(
                        id,
                        obj.get("mx").getAsInt(),
                        obj.get("my").getAsInt(),
                        obj.get("mz").getAsInt(),
                        facing,
                        state,
                        kind,
                        ammo
                ));
            }
        } catch (Throwable ignored) {
        }
        return list;
    }

    private static MgCoord findAliveMgNearPos(MinecraftServer server, BlockPos pos, int horizRadius) {
        if (server == null || pos == null) return null;
        List<MgCoord> mgs = loadPlayerMgEmplacements(server);
        for (int i = 0; i < mgs.size(); i++) {
            MgCoord mg = mgs.get(i);
            if (!mg.isAlive()) continue;
            if (Math.abs(pos.getX() - mg.mx) <= horizRadius
                    && Math.abs(pos.getZ() - mg.mz) <= horizRadius
                    && pos.getY() >= (mg.my - 2) && pos.getY() <= (mg.my + 5)) {
                return mg;
            }
        }
        return null;
    }

    private static void markPlayerMgDestroyedInPdata(MinecraftServer server, int mx, int my, int mz) {
        if (server == null) return;
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(server);
        if (pdata == null || !pdata.contains("sb_mg_emplacements_json")) return;
        String raw = pdata.getString("sb_mg_emplacements_json");
        if (raw == null || raw.isEmpty() || "[]".equals(raw)) return;
        try {
            JsonElement el = JsonParser.parseString(raw);
            if (!el.isJsonArray()) return;
            JsonArray arr = el.getAsJsonArray();
            boolean changed = false;
            for (JsonElement item : arr) {
                if (!item.isJsonObject()) continue;
                JsonObject obj = item.getAsJsonObject();
                if (!obj.has("mx") || !obj.has("my") || !obj.has("mz")) continue;
                if (obj.get("mx").getAsInt() == mx && obj.get("my").getAsInt() == my && obj.get("mz").getAsInt() == mz) {
                    String curState = obj.has("state") ? obj.get("state").getAsString() : "alive";
                    if (!"destroyed".equals(curState)) {
                        obj.addProperty("state", "destroyed");
                        obj.addProperty("hp", 0);
                        changed = true;
                    }
                }
            }
            if (changed) {
                pdata.putString("sb_mg_emplacements_json", arr.toString());
            }
        } catch (Throwable ignored) {
        }
    }

    private static boolean isWhitelistedPlayerMgEntity(MinecraftServer server, Entity target) {
        if (target == null) return false;
        if (!(target instanceof PitchOrientedContraptionEntity)) {
            return false;
        }
        if (target.getTags().contains("sb_player_mg") || target.getTags().contains("sb_player_artillery")) {
            return server == null || findAliveMgNearPos(server, target.blockPosition(), 3) != null;
        }
        if (server == null) return false;
        return findAliveMgNearPos(server, target.blockPosition(), 3) != null;
    }

    private static List<TurretCoord> loadRegisteredTurrets(MinecraftServer server) {
        List<TurretCoord> list = new ArrayList<>();
        if (server == null) return list;
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(server);
        if (pdata == null || !pdata.contains("sb_cbc_turrets_json")) return list;
        String raw = pdata.getString("sb_cbc_turrets_json");
        if (raw == null || raw.isEmpty() || "[]".equals(raw)) return list;
        try {
            JsonElement el = JsonParser.parseString(raw);
            if (!el.isJsonArray()) return list;
            for (JsonElement item : el.getAsJsonArray()) {
                if (!item.isJsonObject()) continue;
                JsonObject obj = item.getAsJsonObject();
                if (obj.has("alive") && !obj.get("alive").getAsBoolean()) continue;
                if (!obj.has("mx") || !obj.has("my") || !obj.has("mz")) continue;
                String role = obj.has("role") ? obj.get("role").getAsString() : "friendly_aa";
                list.add(new TurretCoord(
                        obj.get("mx").getAsInt(),
                        obj.get("my").getAsInt(),
                        obj.get("mz").getAsInt(),
                        role
                ));
            }
        } catch (Throwable ignored) {
        }
        return list;
    }

    private static void markTurretDeadInPdata(MinecraftServer server, int mx, int my, int mz) {
        if (server == null) return;
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(server);
        if (pdata == null || !pdata.contains("sb_cbc_turrets_json")) return;
        String raw = pdata.getString("sb_cbc_turrets_json");
        if (raw == null || raw.isEmpty() || "[]".equals(raw)) return;
        try {
            JsonElement el = JsonParser.parseString(raw);
            if (!el.isJsonArray()) return;
            JsonArray arr = el.getAsJsonArray();
            boolean changed = false;
            for (JsonElement item : arr) {
                if (!item.isJsonObject()) continue;
                JsonObject obj = item.getAsJsonObject();
                if (!obj.has("mx") || !obj.has("my") || !obj.has("mz")) continue;
                if (obj.get("mx").getAsInt() == mx && obj.get("my").getAsInt() == my && obj.get("mz").getAsInt() == mz) {
                    boolean wasAlive = !obj.has("alive") || obj.get("alive").getAsBoolean();
                    boolean wasAssembled = !obj.has("assembled") || obj.get("assembled").getAsBoolean();
                    if (wasAlive || wasAssembled) {
                        obj.addProperty("alive", false);
                        obj.addProperty("assembled", false);
                        changed = true;
                    }
                }
            }
            if (changed) {
                pdata.putString("sb_cbc_turrets_json", arr.toString());
            }
        } catch (Throwable ignored) {
        }
    }

    private record TurretCoord(int mx, int my, int mz, String role) {
        boolean isFriendly() {
            return role != null && role.startsWith("friendly");
        }
    }

    private static TurretCoord findNearTurret(MinecraftServer server, BlockPos pos, int radXZ, int dyBelow, int dyAbove) {
        if (server == null || pos == null) return null;
        List<TurretCoord> turrets = loadRegisteredTurrets(server);
        int bx = pos.getX(), by = pos.getY(), bz = pos.getZ();
        for (int i = 0; i < turrets.size(); i++) {
            TurretCoord t = turrets.get(i);
            if (Math.abs(bx - t.mx) <= radXZ && Math.abs(bz - t.mz) <= radXZ
                    && by >= (t.my - dyBelow) && by <= (t.my + dyAbove)) {
                return t;
            }
        }
        return null;
    }

    private static void recordBlockedOp(ServerPlayer sp, String msg) {
        if (sp == null) return;
        BLOCKED_OPS.incrementAndGet();
        long now = System.currentTimeMillis();
        Long prev = LAST_BLOCK_WARN_MS.get(sp.getUUID());
        boolean countHere = (prev == null || (now - prev) >= 120L);
        if (countHere) {
            LAST_BLOCK_WARN_MS.put(sp.getUUID(), now);
            if (sp.server != null) {
                CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(sp.server);
                if (pdata != null) {
                    pdata.putInt("sb_cbc_blocked_player_ops", pdata.getInt("sb_cbc_blocked_player_ops") + 1);
                }
            }
            if (msg != null && !msg.isEmpty()) {
                sp.displayClientMessage(Component.literal(msg), true);
            }
        }
    }

    private static int confiscateBlockedInventory(ServerPlayer sp) {
        if (sp == null || sp.isCreative()) return 0;
        int removed = 0;
        Inventory inv = sp.getInventory();
        for (int i = 0; i < inv.getContainerSize(); i++) {
            ItemStack st = inv.getItem(i);
            if (isBlockedItemStack(st)) {
                removed += st.getCount();
                inv.setItem(i, ItemStack.EMPTY);
            }
        }
        ItemStack carried = sp.containerMenu != null ? sp.containerMenu.getCarried() : ItemStack.EMPTY;
        if (isBlockedItemStack(carried)) {
            removed += carried.getCount();
            sp.containerMenu.setCarried(ItemStack.EMPTY);
        }
        if (removed > 0) {
            sp.inventoryMenu.broadcastChanges();
        }
        return removed;
    }

    private static boolean isRepairHammerStack(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        return key != null && "starfall_bastion:repair_hammer".equals(key.toString());
    }

    private static boolean shouldBypassEmplacementMount(ServerPlayer sp, ItemStack stack) {
        if (sp != null && sp.isShiftKeyDown()) return true;
        if (isRepairHammerStack(stack)) return true;
        return sp != null && isRepairHammerStack(sp.getMainHandItem());
    }

    private static void onEntityInteract(PlayerInteractEvent.EntityInteract event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp) || sp.isCreative()) return;
        Entity target = event.getTarget();
        ItemStack stack = event.getItemStack();
        if (isWhitelistedPlayerMgEntity(sp.server, target) && !isBlockedItemStack(stack)) {
            if (shouldBypassEmplacementMount(sp, stack)) return;
            if (target instanceof PitchOrientedContraptionEntity && sp.level() instanceof ServerLevel sl) {
                MgCoord mg = findAliveMgNearPos(sp.server, target.blockPosition(), 3);
                if (mg != null) {
                    seatPlayerOnEmplacement(sl, sp, mg);
                    event.setCanceled(true);
                    event.setCancellationResult(InteractionResult.SUCCESS);
                }
            }
            return;
        }
        if (isCbcContraptionOrGlueEntity(target) || isBlockedItemStack(stack)) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.FAIL);
            confiscateBlockedInventory(sp);
            recordBlockedOp(sp, "§c[系統禁制] Create／CBC 砲塔為系統自動駕駛武裝，玩家無法手動操作！");
        }
    }

    private static void onEntityInteractSpecific(PlayerInteractEvent.EntityInteractSpecific event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp) || sp.isCreative()) return;
        Entity target = event.getTarget();
        ItemStack stack = event.getItemStack();
        if (isWhitelistedPlayerMgEntity(sp.server, target) && !isBlockedItemStack(stack)) {
            if (shouldBypassEmplacementMount(sp, stack)) return;
            if (target instanceof PitchOrientedContraptionEntity && sp.level() instanceof ServerLevel sl) {
                MgCoord mg = findAliveMgNearPos(sp.server, target.blockPosition(), 3);
                if (mg != null) {
                    seatPlayerOnEmplacement(sl, sp, mg);
                    event.setCanceled(true);
                    event.setCancellationResult(InteractionResult.SUCCESS);
                }
            }
            return;
        }
        if (isCbcContraptionOrGlueEntity(target) || isBlockedItemStack(stack)) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.FAIL);
            confiscateBlockedInventory(sp);
            recordBlockedOp(sp, "§c[系統禁制] Create／CBC 砲塔為系統自動駕駛武裝，玩家無法手動操作！");
        }
    }

    private static void onAttackEntity(AttackEntityEvent event) {
        if (event.getEntity() == null || event.getEntity().level().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp) || sp.isCreative()) return;
        Entity target = event.getTarget();
        if (isWhitelistedPlayerMgEntity(sp.server, target)) {
            event.setCanceled(true);
            recordBlockedOp(sp, "§c[陣地保護] 請使用修復鐵槌選單「回收機槍陣地」指令安全回收，不可直接敲毀！");
        } else if (isCbcContraptionOrGlueEntity(target)) {
            event.setCanceled(true);
            recordBlockedOp(sp, "§c[系統禁制] Create／CBC 砲塔為系統自動駕駛武裝，玩家無法摧毀！");
        }
    }

    private static void onRightClickBlock(PlayerInteractEvent.RightClickBlock event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp) || sp.isCreative()) return;
        BlockPos pos = event.getPos();
        BlockState st = event.getLevel().getBlockState(pos);
        ItemStack stack = event.getItemStack();
        boolean blockedHold = isBlockedItemStack(stack);
        if (!blockedHold && sp.level() instanceof ServerLevel sl) {
            MgCoord mg = findAliveMgNearPos(sp.server, pos, 2);
            if (mg != null) {
                ResourceLocation blkKey = BuiltInRegistries.BLOCK.getKey(st.getBlock());
                String blkId = blkKey == null ? "" : blkKey.toString();
                if (isCannonMountBe(sl.getBlockEntity(pos))
                        || "createbigcannons:yaw_controller".equals(blkId)
                        || "createbigcannons:cannon_mount".equals(blkId)) {
                    if (shouldBypassEmplacementMount(sp, stack)) return;
                    seatPlayerOnEmplacement(sl, sp, mg);
                    event.setCanceled(true);
                    event.setCancellationResult(InteractionResult.SUCCESS);
                    return;
                }
            }
        }
        boolean blockedBlock = isBlockedBlockState(st);
        boolean nearTurret = findNearTurret(sp.server, pos, 3, 2, 5) != null;
        if (blockedHold || blockedBlock || nearTurret) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.FAIL);
            confiscateBlockedInventory(sp);
            recordBlockedOp(sp, "§c[系統禁制] 系統自動砲塔與 Create／CBC 方塊禁止玩家操作或複製！");
        }
    }

    private static void onRightClickItem(PlayerInteractEvent.RightClickItem event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp) || sp.isCreative()) return;
        ItemStack stack = event.getItemStack();
        if (isBlockedItemStack(stack)) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.FAIL);
            confiscateBlockedInventory(sp);
            recordBlockedOp(sp, "§c[系統禁制] Create／CBC 物件僅供系統砲塔驅動，已自動回收。");
            return;
        }
    }

    private static void onLeftClickBlock(PlayerInteractEvent.LeftClickBlock event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp) || sp.isCreative()) return;
        BlockPos pos = event.getPos();
        BlockState st = event.getLevel().getBlockState(pos);
        if (isBlockedBlockState(st) || findNearTurret(sp.server, pos, 3, 2, 5) != null || findAliveMgNearPos(sp.server, pos, 1) != null) {
            event.setCanceled(true);
            recordBlockedOp(sp, "§c[系統禁制] 系統 CBC 砲塔陣地受裝甲保護（敵方砲塔請使用 C4／RPG／戰車砲轟毀）！");
        }
    }

    private static void onBlockBreak(BlockEvent.BreakEvent event) {
        if (!(event.getLevel() instanceof ServerLevel sl)) return;
        Player player = event.getPlayer();
        if (player != null && player.isCreative()) return;
        BlockPos pos = event.getPos();
        BlockState st = event.getState();
        if (isBlockedBlockState(st) || findNearTurret(sl.getServer(), pos, 3, 2, 5) != null || findAliveMgNearPos(sl.getServer(), pos, 1) != null) {
            event.setCanceled(true);
            if (player instanceof ServerPlayer sp) {
                recordBlockedOp(sp, "§c[系統禁制] Create／CBC 砲塔結構不可手工挖掘！");
            }
        }
    }

    private static void onBlockPlace(BlockEvent.EntityPlaceEvent event) {
        if (!(event.getLevel() instanceof ServerLevel sl)) return;
        Entity placer = event.getEntity();
        if (placer instanceof Player p && p.isCreative()) return;
        BlockPos pos = event.getPos();
        BlockState placed = event.getPlacedBlock();
        boolean blockedBlk = isBlockedBlockState(placed);
        boolean nearTurret = findNearTurret(sl.getServer(), pos, 3, 2, 5) != null || findAliveMgNearPos(sl.getServer(), pos, 1) != null;
        if (blockedBlk || nearTurret) {
            event.setCanceled(true);
            if (placer instanceof ServerPlayer sp) {
                confiscateBlockedInventory(sp);
                recordBlockedOp(sp, "§c[系統禁制] 禁止於生存模式放置 Create／CBC 方塊或覆蓋系統砲塔！");
            }
        }
    }

    private static void destroyPlayerMgAt(ServerLevel sl, int mx, int my, int mz) {
        despawnPlayerMgEmplacement(sl, mx, my, mz);
        markPlayerMgDestroyedInPdata(sl.getServer(), mx, my, mz);
        sl.sendParticles(ParticleTypes.EXPLOSION_EMITTER, mx + 0.5, my + 1.0, mz + 0.5, 1, 0.3, 0.3, 0.3, 0.0);
        sl.sendParticles(ParticleTypes.LARGE_SMOKE, mx + 0.5, my + 1.0, mz + 0.5, 12, 0.4, 0.4, 0.4, 0.03);
        sl.playSound(null, mx + 0.5, my + 1.0, mz + 0.5, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.BLOCKS, 1.1f, 0.85f);
    }

    private static void onExplosionDetonate(ExplosionEvent.Detonate event) {
        if (!(event.getLevel() instanceof ServerLevel sl)) return;
        List<TurretCoord> turrets = loadRegisteredTurrets(sl.getServer());
        List<MgCoord> mgs = loadPlayerMgEmplacements(sl.getServer());
        if (turrets.isEmpty() && mgs.isEmpty()) return;
        List<BlockPos> affected = event.getAffectedBlocks();
        if (affected != null && !affected.isEmpty() && !turrets.isEmpty()) {
            Iterator<BlockPos> it = affected.iterator();
            while (it.hasNext()) {
                BlockPos bp = it.next();
                int bx = bp.getX(), by = bp.getY(), bz = bp.getZ();
                for (int i = 0; i < turrets.size(); i++) {
                    TurretCoord t = turrets.get(i);
                    if (Math.abs(bx - t.mx) <= 3 && Math.abs(bz - t.mz) <= 3 && by >= (t.my - 2) && by <= (t.my + 5)) {
                        if (t.isFriendly()) {
                            it.remove();
                            break;
                        }
                    }
                }
            }
        }
        Vec3 center = event.getExplosion().center();
        float radius = event.getExplosion().radius();
        Entity direct = event.getExplosion().getDirectSourceEntity();
        Entity indirect = event.getExplosion().getIndirectSourceEntity();
        boolean playerOrFriendlyBlast = (indirect instanceof Player)
                || (direct != null && BuiltInRegistries.ENTITY_TYPE.getKey(direct.getType()).toString().contains("superbwarfare"))
                || (direct != null && BuiltInRegistries.ENTITY_TYPE.getKey(direct.getType()).toString().contains("c4"))
                || (radius >= 2.5f);
        if (playerOrFriendlyBlast && !turrets.isEmpty()) {
            double killR2 = Math.max(16.0, (radius + 2.5) * (radius + 2.5));
            for (int i = 0; i < turrets.size(); i++) {
                TurretCoord t = turrets.get(i);
                if (t.isFriendly()) continue;
                double d2 = center.distanceToSqr(t.mx + 0.5, t.my + 1.0, t.mz + 0.5);
                if (d2 <= killR2) {
                    despawnAndClearTurret(sl, t.mx, t.my, t.mz);
                    markTurretDeadInPdata(sl.getServer(), t.mx, t.my, t.mz);
                    sl.sendParticles(ParticleTypes.EXPLOSION_EMITTER, t.mx + 0.5, t.my + 1.5, t.mz + 0.5, 1, 0.3, 0.3, 0.3, 0.0);
                    sl.playSound(null, t.mx + 0.5, t.my + 1.5, t.mz + 0.5, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.BLOCKS, 1.2f, 0.9f);
                }
            }
        }
        boolean enemyBlast = (indirect != null && !(indirect instanceof Player))
                || (direct != null && (direct instanceof Enemy || isEnemyFactionEntity(direct)));
        if (enemyBlast && !mgs.isEmpty()) {
            double mgKillR2 = Math.max(16.0, (radius + 2.5) * (radius + 2.5));
            for (int i = 0; i < mgs.size(); i++) {
                MgCoord mg = mgs.get(i);
                if (!mg.isAlive()) continue;
                double d2 = center.distanceToSqr(mg.mx + 0.5, mg.my + 1.0, mg.mz + 0.5);
                if (d2 <= mgKillR2) {
                    destroyPlayerMgAt(sl, mg.mx, mg.my, mg.mz);
                }
            }
        }
    }

    private static boolean isProtectedForPiston(ServerLevel sl, BlockPos pos, List<TurretCoord> turrets) {
        if (pos == null) return false;
        if (isBlockedBlockState(sl.getBlockState(pos))) return true;
        int bx = pos.getX(), by = pos.getY(), bz = pos.getZ();
        for (int i = 0; i < turrets.size(); i++) {
            TurretCoord t = turrets.get(i);
            if (Math.abs(bx - t.mx) <= 4 && Math.abs(bz - t.mz) <= 4 && by >= (t.my - 3) && by <= (t.my + 6)) {
                return true;
            }
        }
        return false;
    }

    private static void onPistonPre(PistonEvent.Pre event) {
        if (!(event.getLevel() instanceof ServerLevel sl)) return;
        List<TurretCoord> turrets = loadRegisteredTurrets(sl.getServer());
        BlockPos pistonPos = event.getPos();
        Direction dir = event.getDirection();
        BlockPos headPos = event.getFaceOffsetPos();
        if (isProtectedForPiston(sl, pistonPos, turrets)
                || isProtectedForPiston(sl, headPos, turrets)
                || isProtectedForPiston(sl, headPos.relative(dir), turrets)) {
            event.setCanceled(true);
            return;
        }
        PistonStructureResolver helper = event.getStructureHelper();
        if (helper != null && helper.resolve()) {
            Direction pushDir = helper.getPushDirection();
            List<BlockPos> toPush = helper.getToPush();
            for (int i = 0; i < toPush.size(); i++) {
                BlockPos p = toPush.get(i);
                if (isProtectedForPiston(sl, p, turrets) || isProtectedForPiston(sl, p.relative(pushDir), turrets)) {
                    event.setCanceled(true);
                    return;
                }
            }
            List<BlockPos> toDestroy = helper.getToDestroy();
            for (int i = 0; i < toDestroy.size(); i++) {
                if (isProtectedForPiston(sl, toDestroy.get(i), turrets)) {
                    event.setCanceled(true);
                    return;
                }
            }
        }
    }

    private static Block blockOf(String id, Block fallback) {
        ResourceLocation rl = ResourceLocation.tryParse(id);
        if (rl != null && BuiltInRegistries.BLOCK.containsKey(rl)) {
            Block b = BuiltInRegistries.BLOCK.get(rl);
            if (b != null && b != Blocks.AIR) return b;
        }
        return fallback;
    }

    private static void safeSet(ServerLevel level, int x, int y, int z, String blockId, Block fallback) {
        Block blk = blockOf(blockId, fallback);
        level.setBlock(new BlockPos(x, y, z), blk.defaultBlockState(), 3);
    }

    private static void safeSetDirectional(ServerLevel level, BlockPos pos, String blockId, Direction facing) {
        Block blk = blockOf(blockId, Blocks.IRON_BLOCK);
        BlockState st = blk.defaultBlockState();
        if (st.hasProperty(BlockStateProperties.FACING)) {
            st = st.setValue(BlockStateProperties.FACING, facing);
        } else if (st.hasProperty(BlockStateProperties.HORIZONTAL_FACING)) {
            st = st.setValue(BlockStateProperties.HORIZONTAL_FACING, facing);
        }
        level.setBlock(pos, st, 3);
    }

    private static Direction parseHorizontalFacing(String facingStr) {
        if (facingStr == null) return Direction.NORTH;
        return switch (facingStr.trim().toLowerCase()) {
            case "south" -> Direction.SOUTH;
            case "east" -> Direction.EAST;
            case "west" -> Direction.WEST;
            default -> Direction.NORTH;
        };
    }

    private static void placeRolePedestal(ServerLevel level, int mx, int my, int mz, String role) {
        String r = role == null ? "friendly_aa" : role;
        for (int dx = -1; dx <= 1; dx++) {
            for (int dz = -1; dz <= 1; dz++) {
                for (int dy = 1; dy <= 5; dy++) {
                    BlockPos p = new BlockPos(mx + dx, my + dy, mz + dz);
                    if (!level.getBlockState(p).isAir()) {
                        level.setBlock(p, Blocks.AIR.defaultBlockState(), 3);
                    }
                }
            }
        }

        if ("friendly_aa".equals(r)) {
            for (int dx = -1; dx <= 1; dx++) {
                for (int dz = -1; dz <= 1; dz++) {
                    boolean corner = (Math.abs(dx) == 1 && Math.abs(dz) == 1);
                    safeSet(level, mx + dx, my - 2, mz + dz, "oritech:iron_plating_block", Blocks.IRON_BLOCK);
                    safeSet(level, mx + dx, my - 1, mz + dz, corner ? "oritech:iron_plating_block" : "minecraft:cyan_concrete", Blocks.CYAN_CONCRETE);
                    if (dx != 0 || dz != 0) {
                        level.setBlock(new BlockPos(mx + dx, my, mz + dz), Blocks.AIR.defaultBlockState(), 3);
                    }
                }
            }
            safeSet(level, mx - 1, my, mz - 1, "celestech:star_radar", Blocks.SEA_LANTERN);
            safeSet(level, mx + 1, my, mz + 1, "minecraft:sea_lantern", Blocks.SEA_LANTERN);
            safeSet(level, mx - 1, my, mz + 1, "minecraft:cyan_concrete", Blocks.CYAN_CONCRETE);
            safeSet(level, mx + 1, my, mz - 1, "minecraft:cyan_concrete", Blocks.CYAN_CONCRETE);
        } else if ("friendly_ag".equals(r)) {
            for (int dx = -1; dx <= 1; dx++) {
                for (int dz = -1; dz <= 1; dz++) {
                    boolean corner = (Math.abs(dx) == 1 && Math.abs(dz) == 1);
                    safeSet(level, mx + dx, my - 2, mz + dz, "oritech:carbon_plating_block", Blocks.POLISHED_DEEPSLATE);
                    safeSet(level, mx + dx, my - 1, mz + dz, corner ? "securitycraft:reinforced_deepslate_bricks" : "superbwarfare:steel_block", Blocks.IRON_BLOCK);
                    if (dx != 0 || dz != 0) {
                        level.setBlock(new BlockPos(mx + dx, my, mz + dz), Blocks.AIR.defaultBlockState(), 3);
                    }
                }
            }
            safeSet(level, mx - 1, my, mz - 1, "securitycraft:reinforced_deepslate_bricks", Blocks.DEEPSLATE_BRICKS);
            safeSet(level, mx + 1, my, mz - 1, "securitycraft:reinforced_deepslate_bricks", Blocks.DEEPSLATE_BRICKS);
            safeSet(level, mx - 1, my, mz + 1, "minecraft:emerald_block", Blocks.EMERALD_BLOCK);
            safeSet(level, mx + 1, my, mz + 1, "minecraft:emerald_block", Blocks.EMERALD_BLOCK);
        } else if ("enemy_aa".equals(r)) {
            for (int dx = -1; dx <= 1; dx++) {
                for (int dz = -1; dz <= 1; dz++) {
                    boolean corner = (Math.abs(dx) == 1 && Math.abs(dz) == 1);
                    safeSet(level, mx + dx, my - 2, mz + dz, "minecraft:obsidian", Blocks.OBSIDIAN);
                    safeSet(level, mx + dx, my - 1, mz + dz, corner ? "minecraft:obsidian" : "securitycraft:reinforced_polished_blackstone_bricks", Blocks.POLISHED_BLACKSTONE_BRICKS);
                    if (dx != 0 || dz != 0) {
                        level.setBlock(new BlockPos(mx + dx, my, mz + dz), Blocks.AIR.defaultBlockState(), 3);
                    }
                }
            }
            safeSet(level, mx - 1, my, mz - 1, "superbwarfare:dragon_teeth", Blocks.OBSIDIAN);
            safeSet(level, mx + 1, my, mz + 1, "superbwarfare:dragon_teeth", Blocks.OBSIDIAN);
            safeSet(level, mx - 1, my, mz + 1, "minecraft:redstone_block", Blocks.REDSTONE_BLOCK);
            safeSet(level, mx + 1, my, mz - 1, "minecraft:redstone_block", Blocks.REDSTONE_BLOCK);
        } else {
            for (int dx = -1; dx <= 1; dx++) {
                for (int dz = -1; dz <= 1; dz++) {
                    boolean corner = (Math.abs(dx) == 1 && Math.abs(dz) == 1);
                    safeSet(level, mx + dx, my - 2, mz + dz, "minecraft:polished_blackstone_bricks", Blocks.POLISHED_BLACKSTONE_BRICKS);
                    safeSet(level, mx + dx, my - 1, mz + dz, corner ? "minecraft:crying_obsidian" : "minecraft:polished_blackstone_bricks", Blocks.CRYING_OBSIDIAN);
                    if (dx != 0 || dz != 0) {
                        level.setBlock(new BlockPos(mx + dx, my, mz + dz), Blocks.AIR.defaultBlockState(), 3);
                    }
                }
            }
            safeSet(level, mx - 1, my, mz - 1, "superbwarfare:barbed_wire", Blocks.COBWEB);
            safeSet(level, mx + 1, my, mz + 1, "superbwarfare:barbed_wire", Blocks.COBWEB);
            safeSet(level, mx - 1, my, mz + 1, "minecraft:shroomlight", Blocks.SHROOMLIGHT);
            safeSet(level, mx + 1, my, mz - 1, "minecraft:redstone_block", Blocks.REDSTONE_BLOCK);
        }
    }

    private static String[] barrelBlocksForRole(String role) {
        if ("friendly_aa".equals(role) || "enemy_aa".equals(role)) {
            return new String[] {
                    "createbigcannons:steel_autocannon_breech",
                    "createbigcannons:steel_autocannon_recoil_spring",
                    "createbigcannons:steel_autocannon_barrel",
                    "createbigcannons:steel_autocannon_barrel"
            };
        }
        if ("enemy_ag".equals(role)) {
            return new String[] {
                    "createbigcannons:nethersteel_screw_breech",
                    "createbigcannons:nethersteel_cannon_chamber",
                    "createbigcannons:nethersteel_cannon_barrel",
                    "createbigcannons:nethersteel_cannon_barrel"
            };
        }
        return new String[] {
                "createbigcannons:steel_sliding_breech",
                "createbigcannons:steel_cannon_chamber",
                "createbigcannons:steel_cannon_barrel",
                "createbigcannons:steel_cannon_barrel"
        };
    }

    private static void removeContraptionsAndGlueNear(ServerLevel level, int mx, int my, int mz, int radius) {
        AABB box = new AABB(mx - radius, my - 4, mz - radius, mx + radius + 1, my + 8, mz + radius + 1);
        List<PitchOrientedContraptionEntity> cList = level.getEntitiesOfClass(PitchOrientedContraptionEntity.class, box);
        for (PitchOrientedContraptionEntity pce : cList) {
            if (StarfallCreateMechanismController.isSystemMechanismEntity(pce)) {
                continue;
            }
            try {
                pce.disassemble();
            } catch (Throwable ignored) {
            }
            pce.discard();
        }
        List<SuperGlueEntity> gList = level.getEntitiesOfClass(SuperGlueEntity.class, box);
        for (SuperGlueEntity glue : gList) {
            if (StarfallCreateMechanismController.isSystemMechanismEntity(glue)) {
                continue;
            }
            glue.discard();
        }
    }

    private static BlockState configureMountBlockState(Block mountBlk, Direction facing) {
        BlockState st = mountBlk.defaultBlockState();
        if (st.hasProperty(BlockStateProperties.HORIZONTAL_FACING)) {
            st = st.setValue(BlockStateProperties.HORIZONTAL_FACING, facing);
        }
        if (st.hasProperty(BlockStateProperties.VERTICAL_DIRECTION)) {
            st = st.setValue(BlockStateProperties.VERTICAL_DIRECTION, Direction.DOWN);
        }
        for (Property<?> prop : st.getProperties()) {
            if (prop instanceof BooleanProperty bp) {
                String pname = bp.getName();
                if ("assembly_powered".equals(pname) || "fire_powered".equals(pname)) {
                    st = st.setValue(bp, false);
                }
            }
        }
        return st;
    }

    public static boolean spawnAndAssembleCbcTurret(
            ServerLevel level, int mx, int my, int mz,
            String role, String facingStr, float initYaw, float initPitch
    ) {
        if (level == null || level.isClientSide()) return false;
        BlockPos mountPos = new BlockPos(mx, my, mz);
        if (!level.isLoaded(mountPos)) return false;

        ensureReflection();
        Direction facing = parseHorizontalFacing(facingStr);

        BlockEntity existingBe = level.getBlockEntity(mountPos);
        if (isMountRunning(existingBe)) {
            disassembleMount(existingBe);
        }
        removeContraptionsAndGlueNear(level, mx, my, mz, 6);

        placeRolePedestal(level, mx, my, mz, role);

        Block mountBlk = blockOf("createbigcannons:cannon_mount", Blocks.IRON_BLOCK);
        level.setBlock(mountPos, configureMountBlockState(mountBlk, facing), 3);

        level.setBlock(mountPos.above(1), Blocks.AIR.defaultBlockState(), 3);
        String[] barrelIds = barrelBlocksForRole(role);
        BlockPos startPos = mountPos.above(2);
        BlockPos endPos = startPos;
        for (int i = 0; i < barrelIds.length; i++) {
            BlockPos bPos = startPos.relative(facing, i);
            level.setBlock(bPos.below(1), Blocks.AIR.defaultBlockState(), 3);
            level.setBlock(bPos.above(1), Blocks.AIR.defaultBlockState(), 3);
            safeSetDirectional(level, bPos, barrelIds[i], facing);
            if (i > 0) {
                connectCannonBlockPair(level, startPos.relative(facing, i - 1), bPos, facing);
            }
            endPos = bPos;
        }

        AABB glueBox = SuperGlueEntity.span(startPos, endPos);
        SuperGlueEntity glue = new SuperGlueEntity(level, glueBox);
        glue.addTag("sb_cbc_turret");
        glue.setInvulnerable(true);
        level.addFreshEntity(glue);

        BlockEntity be = level.getBlockEntity(mountPos);
        if (!isCannonMountBe(be)) {
            LOGGER.warn("[StarfallCbcTurretBridge] Missing CannonMountBlockEntity at {}", mountPos);
            return false;
        }
        try {
            if (ASSEMBLE_METHOD != null) {
                ASSEMBLE_METHOD.invoke(be);
            }
        } catch (Throwable t) {
            Throwable cause = (t.getCause() != null) ? t.getCause() : t;
            LOGGER.warn("[StarfallCbcTurretBridge] assemble() failed at {}: {} ({})", mountPos, cause.toString(), cause.getMessage());
            return false;
        }

        PitchOrientedContraptionEntity contraption = getMountContraption(be);
        if (!isMountRunning(be) || contraption == null || !contraption.isAlive()) {
            LOGGER.warn("[StarfallCbcTurretBridge] Mount not running after assemble at {}", mountPos);
            return false;
        }

        contraption.addTag("sb_cbc_turret");
        contraption.addTag("sb_cbc_role_" + (role == null ? "friendly_aa" : role));
        contraption.setInvulnerable(true);

        rotateAndAimTurret(level, mx, my, mz, initYaw, initPitch);
        return true;
    }

    public static boolean isTurretMountIntact(ServerLevel level, int mx, int my, int mz) {
        if (level == null || level.isClientSide()) return false;
        BlockPos pos = new BlockPos(mx, my, mz);
        if (!level.isLoaded(pos)) return true;
        return isCannonMountBe(level.getBlockEntity(pos));
    }

    public static boolean ensureTurretAssembled(
            ServerLevel level, int mx, int my, int mz, String role, String facingStr
    ) {
        if (level == null || level.isClientSide()) return false;
        BlockPos pos = new BlockPos(mx, my, mz);
        if (!level.isLoaded(pos)) return false;
        BlockEntity be = level.getBlockEntity(pos);
        if (!isCannonMountBe(be)) {
            if (role != null && role.startsWith("friendly")) {
                return spawnAndAssembleCbcTurret(level, mx, my, mz, role, facingStr, 0.0f, role.endsWith("_aa") ? 45.0f : 0.0f);
            }
            return false;
        }
        PitchOrientedContraptionEntity contraption = getMountContraption(be);
        if (isMountRunning(be) && contraption != null && contraption.isAlive()) {
            if (!contraption.getTags().contains("sb_cbc_turret")) {
                contraption.addTag("sb_cbc_turret");
                contraption.setInvulnerable(true);
            }
            return true;
        }
        return spawnAndAssembleCbcTurret(level, mx, my, mz, role, facingStr, 0.0f, role != null && role.endsWith("_aa") ? 45.0f : 0.0f);
    }

    public static boolean rotateAndAimTurret(ServerLevel level, int mx, int my, int mz, float yawDeg, float pitchDeg) {
        if (level == null || level.isClientSide()) return false;
        BlockPos pos = new BlockPos(mx, my, mz);
        if (!level.isLoaded(pos)) return false;
        BlockEntity be = level.getBlockEntity(pos);
        if (!isCannonMountBe(be)) return false;
        PitchOrientedContraptionEntity contraption = getMountContraption(be);
        if (!isMountRunning(be) || contraption == null) return false;

        ensureReflection();
        float normYaw = Mth.wrapDegrees(yawDeg);
        float clampedPitch = Mth.clamp(pitchDeg, -contraption.maximumDepression(), contraption.maximumElevation());

        Direction dir = contraption.getInitialOrientation();
        float sign = ((dir.getAxisDirection() == Direction.AxisDirection.POSITIVE) == (dir.getAxis() == Direction.Axis.X)) ? 1.0f : -1.0f;
        float prevYaw = contraption.yaw;
        float prevPitch = contraption.pitch * sign;
        boolean beMatches = true;
        try {
            if (CANNON_YAW_FIELD != null && CANNON_PITCH_FIELD != null) {
                float beYaw = CANNON_YAW_FIELD.getFloat(be);
                float bePitch = CANNON_PITCH_FIELD.getFloat(be);
                beMatches = Math.abs(Mth.wrapDegrees(normYaw - beYaw)) < 0.25f && Math.abs(clampedPitch - bePitch) < 0.25f;
            }
        } catch (Throwable ignoredBeChk) {
        }
        if (beMatches && Math.abs(Mth.wrapDegrees(normYaw - prevYaw)) < 0.25f && Math.abs(clampedPitch - prevPitch) < 0.25f) {
            return true;
        }

        try {
            if (SET_YAW_METHOD != null) SET_YAW_METHOD.invoke(be, normYaw);
            if (SET_PITCH_METHOD != null) SET_PITCH_METHOD.invoke(be, clampedPitch);
            if (CANNON_YAW_FIELD != null) CANNON_YAW_FIELD.setFloat(be, normYaw);
            if (CANNON_PITCH_FIELD != null) CANNON_PITCH_FIELD.setFloat(be, clampedPitch);

            contraption.yaw = normYaw;
            contraption.prevYaw = normYaw;
            contraption.pitch = clampedPitch * sign;
            contraption.prevPitch = clampedPitch * sign;
            contraption.setYRot(normYaw);
            contraption.yRotO = normYaw;
            contraption.setXRot(clampedPitch);
            contraption.xRotO = clampedPitch;

            if (APPLY_ROTATION_METHOD != null) APPLY_ROTATION_METHOD.invoke(be);
            if (CANNON_YAW_FIELD != null) CANNON_YAW_FIELD.setFloat(be, normYaw);
            if (CANNON_PITCH_FIELD != null) CANNON_PITCH_FIELD.setFloat(be, clampedPitch);
            be.setChanged();
            if (SEND_DATA_METHOD != null) SEND_DATA_METHOD.invoke(be);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    public static float[] aimTurretAtTarget(ServerLevel level, int mx, int my, int mz, double tx, double ty, double tz) {
        if (level == null || level.isClientSide()) return null;
        BlockPos pos = new BlockPos(mx, my, mz);
        if (!level.isLoaded(pos)) return null;
        BlockEntity be = level.getBlockEntity(pos);
        if (!isCannonMountBe(be)) return null;
        PitchOrientedContraptionEntity contraption = getMountContraption(be);
        if (!isMountRunning(be) || contraption == null) return null;

        double px = mx + 0.5;
        double py = my + 2.5;
        double pz = mz + 0.5;
        double dx = tx - px;
        double dy = ty - py;
        double dz = tz - pz;
        double horiz = Math.hypot(dx, dz);
        if (horiz < 0.05 && Math.abs(dy) < 0.05) return null;

        float worldYaw = (float) Math.toDegrees(Math.atan2(-dx, dz));
        float initYaw = contraption.getInitialYaw();
        float relYaw = Mth.wrapDegrees(worldYaw - initYaw);
        float elevDeg = (float) Math.toDegrees(Math.atan2(dy, Math.max(0.05, horiz)));

        Direction initDir = contraption.getInitialOrientation();
        float sign = ((initDir.getAxisDirection() == Direction.AxisDirection.POSITIVE) == (initDir.getAxis() == Direction.Axis.X)) ? 1.0f : -1.0f;
        float origYaw = contraption.yaw;
        float origPrevYaw = contraption.prevYaw;
        float origPitch = contraption.pitch;
        float origPrevPitch = contraption.prevPitch;
        float maxDep = contraption.maximumDepression();
        float maxElev = contraption.maximumElevation();

        Vec3 localFwd = Vec3.atLowerCornerOf(initDir.getNormal());
        float bestYaw = relYaw;
        float bestPitch = Mth.clamp(elevDeg, -maxDep, maxElev);
        Vec3 targetDir = new Vec3(dx, dy, dz).normalize();

        double bestDot = -2.0;
        float[] yawCands = new float[] { relYaw, Mth.wrapDegrees(-relYaw), Mth.wrapDegrees(worldYaw) };
        float[] pitchCands = new float[] { elevDeg, -elevDeg };
        for (float yc : yawCands) {
            float ny = Mth.wrapDegrees(yc);
            for (float pc : pitchCands) {
                float cp = Mth.clamp(pc, -maxDep, maxElev);
                contraption.yaw = ny;
                contraption.prevYaw = ny;
                contraption.pitch = cp * sign;
                contraption.prevPitch = cp * sign;
                Vec3 rotated = contraption.applyRotation(localFwd, 1.0f);
                if (rotated.lengthSqr() > 1.0E-6) {
                    double dot = rotated.normalize().dot(targetDir);
                    if (dot > bestDot + 1.0E-4) {
                        bestDot = dot;
                        bestYaw = ny;
                        bestPitch = cp;
                    }
                }
            }
        }
        contraption.yaw = origYaw;
        contraption.prevYaw = origPrevYaw;
        contraption.pitch = origPitch;
        contraption.prevPitch = origPrevPitch;
        if (bestDot < 0.5) {
            bestYaw = relYaw;
            bestPitch = Mth.clamp(elevDeg, -maxDep, maxElev);
        }
        rotateAndAimTurret(level, mx, my, mz, bestYaw, bestPitch);
        return new float[] { bestYaw, bestPitch };
    }

    private static void spawnTracerBeam(ServerLevel level, double x1, double y1, double z1,
                                        double x2, double y2, double z2,
                                        float r, float g, float b, float scale, int steps, boolean withCrit) {
        DustParticleOptions dust = new DustParticleOptions(new Vector3f(r, g, b), scale);
        for (int s = 1; s <= steps; s++) {
            double t = (double) s / (steps + 1);
            double px = x1 + (x2 - x1) * t;
            double py = y1 + (y2 - y1) * t;
            double pz = z1 + (z2 - z1) * t;
            level.sendParticles(dust, px, py, pz, 1, 0.02, 0.02, 0.02, 0.0);
            if (withCrit && (s % 2 == 0)) {
                level.sendParticles(ParticleTypes.CRIT, px, py, pz, 1, 0.04, 0.04, 0.04, 0.01);
            }
        }
    }

    private static void sendLongParticle(ServerLevel level, ParticleOptions particle,
                                         double x, double y, double z,
                                         int count, double dx, double dy, double dz, double speed) {
        if (level == null || particle == null) return;
        for (ServerPlayer sp : level.players()) {
            if (sp == null) continue;
            double ddx = sp.getX() - x;
            double ddz = sp.getZ() - z;
            if ((ddx * ddx + ddz * ddz) <= 192.0 * 192.0) {
                level.sendParticles(sp, particle, true, x, y, z, count, dx, dy, dz, speed);
            }
        }
    }

    private static void spawnArtilleryTelegraph(ServerLevel level, double cx, double cy, double cz,
                                                double blastRadius, double frac) {
        double f = Math.max(0.0, Math.min(1.0, frac));
        // 1. Fixed outer blast perimeter ring (ground + elevated ring so snow/grass never hides it)
        DustParticleOptions outerRed = new DustParticleOptions(new Vector3f(1.0f, 0.05f, 0.05f), 2.5f);
        for (int i = 0; i < 24; i++) {
            double ang = (i * Math.PI * 2.0) / 24.0;
            sendLongParticle(level, outerRed, cx + Math.cos(ang) * blastRadius, cy + 0.35, cz + Math.sin(ang) * blastRadius, 1, 0.0, 0.0, 0.0, 0.0);
        }
        DustParticleOptions outerAmber = new DustParticleOptions(new Vector3f(1.0f, 0.28f, 0.04f), 2.0f);
        for (int i = 0; i < 12; i++) {
            double ang = (i * Math.PI * 2.0) / 12.0;
            sendLongParticle(level, outerAmber, cx + Math.cos(ang) * blastRadius, cy + 1.05, cz + Math.sin(ang) * blastRadius, 1, 0.0, 0.0, 0.0, 0.0);
        }

        // 2. Shrinking inner countdown ring (yellow -> orange -> crimson)
        double innerR = Math.max(0.45, blastRadius * f);
        DustParticleOptions innerDust = new DustParticleOptions(new Vector3f(1.0f, (float) (0.85 * f), 0.05f), 2.4f);
        for (int i = 0; i < 18; i++) {
            double ang = (i * Math.PI * 2.0) / 18.0;
            sendLongParticle(level, innerDust, cx + Math.cos(ang) * innerR, cy + 0.55, cz + Math.sin(ang) * innerR, 1, 0.0, 0.0, 0.0, 0.0);
        }
        if (f <= 0.4) {
            for (int i = 0; i < 6; i++) {
                double ang = (i * Math.PI * 2.0) / 6.0;
                sendLongParticle(level, ParticleTypes.FLAME, cx + Math.cos(ang) * innerR, cy + 0.65, cz + Math.sin(ang) * innerR, 1, 0.02, 0.05, 0.02, 0.01);
            }
        }

        // 3. Tall vertical target beacon pillar (13m high, visible from afar)
        DustParticleOptions pillarDust = new DustParticleOptions(new Vector3f(1.0f, (float) (0.55 * f), 0.05f), 2.8f);
        for (int p = 0; p < 10; p++) {
            sendLongParticle(level, pillarDust, cx, cy + 0.6 + p * 1.3, cz, 1, 0.04, 0.04, 0.04, 0.0);
        }
        sendLongParticle(level, ParticleTypes.END_ROD, cx, cy + 2.0, cz, 1, 0.04, 0.1, 0.04, 0.01);
        sendLongParticle(level, ParticleTypes.END_ROD, cx, cy + 6.0, cz, 1, 0.04, 0.1, 0.04, 0.01);
        sendLongParticle(level, ParticleTypes.END_ROD, cx, cy + 10.0, cz, 1, 0.04, 0.1, 0.04, 0.01);
        sendLongParticle(level, ParticleTypes.FLAME, cx, cy + 0.6, cz, 3, 0.15, 0.4, 0.15, 0.01);
    }

    private static void notifyArtilleryCountdown(ServerLevel level, double ix, double iy, double iz,
                                                 int secLeft, double dangerRadius) {
        if (level == null) return;
        float pitch = 0.75f + (5 - Math.min(5, Math.max(1, secLeft))) * 0.18f;
        level.playSound(null, ix, iy + 1.0, iz, SoundEvents.NOTE_BLOCK_PLING.value(), SoundSource.HOSTILE, 1.6f, pitch);
        if (secLeft <= 2) {
            level.playSound(null, ix, iy + 1.0, iz, SoundEvents.TNT_PRIMED, SoundSource.HOSTILE, 1.3f, 0.9f + (2 - secLeft) * 0.3f);
        }
        Component nearMsg = Component.literal("§4§l⚠ 砲擊落點預警！【" + secLeft + " 秒後引爆】快離開紅圈！");
        Component farMsg = Component.literal("§c⚠ 敵軍砲擊倒數【" + secLeft + " 秒】注意避開紅圈光柱");
        double closeRad = dangerRadius + 2.5;
        for (ServerPlayer sp : level.players()) {
            if (sp == null || !sp.isAlive() || sp.isSpectator() || sp.isCreative()) continue;
            double d = Math.hypot(sp.getX() - ix, sp.getZ() - iz);
            if (d <= closeRad) {
                sp.displayClientMessage(nearMsg, true);
            } else if (d <= 20.0) {
                sp.displayClientMessage(farMsg, true);
            }
        }
    }

    private static boolean isFriendlyEntity(Entity e) {
        if (e == null) return false;
        if (e instanceof Player) return true;
        Set<String> tags = e.getTags();
        if (tags.contains("sb_base_guard") || tags.contains("sb_hired_guard")
                || tags.contains("sb_lane_friendly") || tags.contains("sb_support_mech")
                || tags.contains("sb_officer_npc") || tags.contains("sb_cbc_turret")) {
            return true;
        }
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
        String id = key != null ? key.toString() : "";
        return id.startsWith("easy_npc:") || id.startsWith("tacz_turrets:");
    }

    private static boolean isEnemyFactionEntity(Entity e) {
        if (e == null) return false;
        Set<String> tags = e.getTags();
        return tags.contains("sb_lane_enemy") || tags.contains("sb_cap_defender")
                || tags.contains("sb_citadel_guard") || tags.contains("sb_citadel_boss")
                || tags.contains("sb_citadel_aa") || tags.contains("sb_night_raider")
                || tags.contains("sb_bm_sapper") || tags.contains("sb_tri_air");
    }

    public static boolean fireTurretVolley(
            ServerLevel level, int mx, int my, int mz, String role,
            Entity target, double tx, double ty, double tz, float damage, int tickNow
    ) {
        if (level == null || level.isClientSide()) return false;
        aimTurretAtTarget(level, mx, my, mz, tx, ty, tz);

        double px = mx + 0.5;
        double py = my + 2.5;
        double pz = mz + 0.5;
        Vec3 dir = new Vec3(tx - px, ty - py, tz - pz);
        double dist = dir.length();
        Vec3 unit = dist > 1.0E-4 ? dir.scale(1.0 / dist) : new Vec3(0, 0, -1);
        double muzX = px + unit.x * 3.1;
        double muzY = py + unit.y * 3.1;
        double muzZ = pz + unit.z * 3.1;

        String r = role == null ? "friendly_aa" : role;
        if ("friendly_aa".equals(r)) {
            level.sendParticles(ParticleTypes.FLAME, muzX, muzY, muzZ, 6, 0.12, 0.12, 0.12, 0.03);
            level.sendParticles(ParticleTypes.CLOUD, muzX, muzY, muzZ, 4, 0.15, 0.15, 0.15, 0.02);
            spawnTracerBeam(level, muzX, muzY, muzZ, tx, ty, tz, 0.15f, 0.90f, 1.0f, 1.1f, 10, true);
            level.sendParticles(ParticleTypes.EXPLOSION, tx, ty, tz, 2, 0.25, 0.25, 0.25, 0.01);
            level.playSound(null, px, py, pz, SoundEvents.FIREWORK_ROCKET_BLAST, SoundSource.BLOCKS, 1.05f, 1.35f);
            if (target != null && target.isAlive() && !isFriendlyEntity(target)) {
                target.hurt(level.damageSources().generic(), damage);
            }
            return true;
        }

        if ("friendly_ag".equals(r)) {
            if (level.getServer() != null) {
                CompoundTag spAg = StarfallWallPresets.getKubeJsPersistentData(level.getServer());
                if (spAg != null) {
                    int volleyCnt = spAg.getInt("sb_ag_volley_wear_" + mx + "_" + mz) + 1;
                    if (volleyCnt >= 4) {
                        consumeNearbyAmmoCrate(level, spAg, mx, my, mz);
                        volleyCnt = 0;
                    }
                    spAg.putInt("sb_ag_volley_wear_" + mx + "_" + mz, volleyCnt);
                }
            }
            level.sendParticles(ParticleTypes.EXPLOSION, muzX, muzY, muzZ, 2, 0.2, 0.2, 0.2, 0.02);
            level.sendParticles(ParticleTypes.LARGE_SMOKE, muzX, muzY, muzZ, 8, 0.2, 0.2, 0.2, 0.04);
            spawnTracerBeam(level, muzX, muzY, muzZ, tx, ty, tz, 1.0f, 0.65f, 0.12f, 1.5f, 12, true);
            level.sendParticles(ParticleTypes.EXPLOSION_EMITTER, tx, ty, tz, 1, 0.2, 0.2, 0.2, 0.0);
            level.playSound(null, px, py, pz, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.BLOCKS, 1.25f, 0.78f);
            level.playSound(null, tx, ty, tz, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.BLOCKS, 1.0f, 0.95f);
            if (target != null && target.isAlive() && !isFriendlyEntity(target)) {
                target.hurt(level.damageSources().generic(), damage);
            }
            AABB splashBox = new AABB(tx - 3.5, ty - 2.5, tz - 3.5, tx + 3.5, ty + 3.5, tz + 3.5);
            List<LivingEntity> hits = level.getEntitiesOfClass(LivingEntity.class, splashBox, LivingEntity::isAlive);
            for (LivingEntity le : hits) {
                if (le == target || isFriendlyEntity(le)) continue;
                double d = Math.hypot(le.getX() - tx, le.getZ() - tz);
                if (d <= 3.5) {
                    float falloff = (d <= 1.5) ? 1.0f : (float) Math.max(0.45, 1.0 - (d / 5.0));
                    le.hurt(level.damageSources().generic(), damage * falloff);
                }
            }
            return true;
        }

        if ("enemy_aa".equals(r)) {
            level.sendParticles(ParticleTypes.FLAME, muzX, muzY, muzZ, 6, 0.12, 0.12, 0.12, 0.03);
            spawnTracerBeam(level, muzX, muzY, muzZ, tx, ty, tz, 1.0f, 0.18f, 0.15f, 1.2f, 10, true);
            level.sendParticles(ParticleTypes.EXPLOSION, tx, ty, tz, 2, 0.3, 0.3, 0.3, 0.01);
            level.playSound(null, px, py, pz, SoundEvents.FIREWORK_ROCKET_BLAST, SoundSource.HOSTILE, 1.1f, 1.15f);
            if (target != null && target.isAlive() && !isEnemyFactionEntity(target)) {
                target.hurt(level.damageSources().generic(), damage);
                Vec3 curVel = target.getDeltaMovement();
                target.setDeltaMovement(curVel.x * 0.8, Math.min(curVel.y, -0.35), curVel.z * 0.8);
                target.hurtMarked = true;
            }
            return true;
        }

        double groundY = ty - 1.0;
        sendLongParticle(level, ParticleTypes.LARGE_SMOKE, muzX, muzY, muzZ, 8, 0.25, 0.25, 0.25, 0.04);
        level.playSound(null, px, py, pz, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.HOSTILE, 1.2f, 0.65f);
        level.playSound(null, tx, groundY, tz, SoundEvents.TNT_PRIMED, SoundSource.HOSTILE, 1.1f, 0.85f);
        spawnArtilleryTelegraph(level, tx, groundY, tz, 3.5, 1.0);
        notifyArtilleryCountdown(level, tx, groundY, tz, 5, 3.5);
        synchronized (PENDING_SHELLS) {
            PENDING_SHELLS.add(new PendingEnemyShell(level, tickNow, tickNow + ENEMY_AG_FUSE_TICKS, muzX, muzY, muzZ, tx, groundY, tz, damage, 5));
            hasPendingShells = true;
        }
        return true;
    }

    public static int tickPendingEnemyShells(ServerLevel level, int tickNow) {
        if (!hasPendingShells || level == null || level.isClientSide()) return 0;
        int detonated = 0;
        synchronized (PENDING_SHELLS) {
            if (PENDING_SHELLS.isEmpty()) {
                hasPendingShells = false;
                return 0;
            }
            for (int i = PENDING_SHELLS.size() - 1; i >= 0; i--) {
                PendingEnemyShell s = PENDING_SHELLS.get(i);
                if (s.level != level || (s.impactTick - tickNow) > 260 || (tickNow - s.impactTick) > 60) {
                    PENDING_SHELLS.remove(i);
                    continue;
                }
                int rem = s.impactTick - tickNow;
                if (rem > 0) {
                    double frac = Math.max(0.0, Math.min(1.0, (double) rem / (double) s.fuseTicks));
                    if ((tickNow % 4) == 0) {
                        spawnArtilleryTelegraph(level, s.ix, s.iy, s.iz, 3.5, frac);
                    }
                    int secLeft = (rem + 19) / 20;
                    if (secLeft < s.lastCountdownSec && secLeft >= 1) {
                        s.lastCountdownSec = secLeft;
                        notifyArtilleryCountdown(level, s.ix, s.iy, s.iz, secLeft, 3.5);
                    }
                    double u = 1.0 - frac;
                    double ax = s.sx + (s.ix - s.sx) * u;
                    double az = s.sz + (s.iz - s.sz) * u;
                    double ay = s.sy + (s.iy - s.sy) * u + 16.0 * 4.0 * u * (1.0 - u);
                    sendLongParticle(level, ParticleTypes.FLAME, ax, ay, az, 4, 0.08, 0.08, 0.08, 0.01);
                    sendLongParticle(level, ParticleTypes.LARGE_SMOKE, ax, ay, az, 2, 0.10, 0.10, 0.10, 0.01);
                    sendLongParticle(level, ParticleTypes.LAVA, ax, ay, az, 1, 0.06, 0.06, 0.06, 0.02);
                    continue;
                }
                PENDING_SHELLS.remove(i);
                detonated++;
                sendLongParticle(level, ParticleTypes.EXPLOSION_EMITTER, s.ix, s.iy + 0.5, s.iz, 1, 0.25, 0.25, 0.25, 0.0);
                level.playSound(null, s.ix, s.iy + 0.5, s.iz, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.HOSTILE, 1.3f, 0.85f);
                AABB splash = new AABB(s.ix - 3.5, s.iy - 2.0, s.iz - 3.5, s.ix + 3.5, s.iy + 4.0, s.iz + 3.5);
                List<Entity> hits = level.getEntitiesOfClass(Entity.class, splash, Entity::isAlive);
                for (Entity he : hits) {
                    if (isEnemyFactionEntity(he) || isCbcContraptionOrGlueEntity(he)) continue;
                    if (he instanceof ServerPlayer sp && (sp.isCreative() || sp.isSpectator())) continue;
                    double d = Math.hypot(he.getX() - s.ix, he.getZ() - s.iz);
                    if (d <= 3.5) {
                        he.hurt(level.damageSources().generic(), s.damage);
                    }
                }
                List<MgCoord> mgs = loadPlayerMgEmplacements(level.getServer());
                for (int mi = 0; mi < mgs.size(); mi++) {
                    MgCoord mg = mgs.get(mi);
                    if (!mg.isAlive()) continue;
                    if (Math.hypot(mg.mx + 0.5 - s.ix, mg.mz + 0.5 - s.iz) <= 4.5 && Math.abs(mg.my - s.iy) <= 4.0) {
                        destroyPlayerMgAt(level, mg.mx, mg.my, mg.mz);
                    }
                }
            }
            hasPendingShells = !PENDING_SHELLS.isEmpty();
        }
        return detonated;
    }

    public static boolean despawnAndClearTurret(ServerLevel level, int mx, int my, int mz) {
        if (level == null || level.isClientSide()) return false;
        BlockPos mountPos = new BlockPos(mx, my, mz);
        if (level.isLoaded(mountPos)) {
            BlockEntity be = level.getBlockEntity(mountPos);
            if (isMountRunning(be)) {
                disassembleMount(be);
            }
            removeContraptionsAndGlueNear(level, mx, my, mz, 8);
            BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
            for (int dx = -4; dx <= 4; dx++) {
                for (int dz = -4; dz <= 4; dz++) {
                    for (int dy = -2; dy <= 5; dy++) {
                        mpos.set(mx + dx, my + dy, mz + dz);
                        BlockState st = level.getBlockState(mpos);
                        if (st.isAir()) continue;
                        if (isBlockedBlockState(st) || (Math.abs(dx) <= 1 && Math.abs(dz) <= 1 && dy >= -2 && dy <= 4)) {
                            level.setBlock(mpos, Blocks.AIR.defaultBlockState(), 2 | 16);
                        }
                    }
                }
            }
        } else {
            removeContraptionsAndGlueNear(level, mx, my, mz, 8);
        }
        return true;
    }

    public static int despawnAllCbcTurrets(ServerLevel level, CompoundTag pdata) {
        if (level == null || level.isClientSide()) return 0;
        int cleared = 0;
        synchronized (PENDING_SHELLS) {
            PENDING_SHELLS.clear();
            hasPendingShells = false;
        }
        if (pdata != null && pdata.contains("sb_cbc_turrets_json")) {
            try {
                String raw = pdata.getString("sb_cbc_turrets_json");
                if (raw != null && !raw.isEmpty() && !"[]".equals(raw)) {
                    JsonElement el = JsonParser.parseString(raw);
                    if (el.isJsonArray()) {
                        for (JsonElement item : el.getAsJsonArray()) {
                            if (!item.isJsonObject()) continue;
                            JsonObject obj = item.getAsJsonObject();
                            if (obj.has("mx") && obj.has("my") && obj.has("mz")) {
                                despawnAndClearTurret(level, obj.get("mx").getAsInt(), obj.get("my").getAsInt(), obj.get("mz").getAsInt());
                                cleared++;
                            }
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        List<Entity> toDiscard = new ArrayList<>();
        for (Entity e : level.getAllEntities()) {
            if (e != null && (e.getTags().contains("sb_cbc_turret") || e instanceof PitchOrientedContraptionEntity)) {
                toDiscard.add(e);
            }
        }
        for (Entity e : toDiscard) {
            try {
                if (e instanceof PitchOrientedContraptionEntity pce) {
                    pce.disassemble();
                }
            } catch (Throwable ignored) {
            }
            e.discard();
        }
        return cleared;
    }

    private static BlockState applyFacing(BlockState state, Direction facing) {
        if (state == null) return null;
        if (state.hasProperty(BlockStateProperties.FACING)) {
            state = state.setValue(BlockStateProperties.FACING, facing);
        } else if (state.hasProperty(BlockStateProperties.HORIZONTAL_FACING)) {
            state = state.setValue(BlockStateProperties.HORIZONTAL_FACING, facing);
        }
        return state;
    }

    private static ItemStack buildMgMagazine(int ammoCount) {
        int total = Math.max(0, Math.min(128, ammoCount));
        var containerItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("createbigcannons:autocannon_ammo_container"));
        var roundItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("createbigcannons:machine_gun_round"));
        ItemStack mag = new ItemStack(containerItem, 1);
        AutocannonAmmoContainerItemContainer cont = new AutocannonAmmoContainerItemContainer(mag);
        int mainCnt = Math.min(64, total);
        int traceCnt = Math.min(64, Math.max(0, total - mainCnt));
        if (mainCnt > 0) cont.setItem(0, new ItemStack(roundItem, mainCnt));
        if (traceCnt > 0) cont.setItem(1, new ItemStack(roundItem, traceCnt));
        cont.setChanged();
        return mag;
    }

    private static void applyBreechMagazineReflective(Object breechBe, ItemStack mag) {
        if (breechBe == null || mag == null) return;
        try {
            Class<?> cls = breechBe.getClass();
            cls.getMethod("setMagazine", ItemStack.class).invoke(breechBe, mag);
            cls.getMethod("setSeatColor", DyeColor.class).invoke(breechBe, DyeColor.BLACK);
            cls.getMethod("setFireRate", int.class).invoke(breechBe, 12);
            cls.getMethod("setChanged").invoke(breechBe);
        } catch (Throwable t) {
            LOGGER.warn("[StarfallCbcTurretBridge] applyBreechMagazineReflective failed: " + t);
        }
    }

    public static boolean spawnPlayerMgEmplacement(ServerLevel level, int mx, int my, int mz, String facingStr, int ammoCount) {
        return spawnPlayerEmplacementInternal(level, mx, my, mz, facingStr, ammoCount, "mg");
    }

    public static boolean spawnPlayerArtilleryEmplacement(ServerLevel level, int mx, int my, int mz, String facingStr, int ammoCount) {
        return spawnPlayerEmplacementInternal(level, mx, my, mz, facingStr, ammoCount, "artillery");
    }

    private static boolean spawnPlayerEmplacementInternal(
            ServerLevel level, int mx, int my, int mz, String facingStr, int ammoCount, String kind
    ) {
        if (level == null || level.isClientSide()) return false;
        ensureReflection();
        despawnPlayerMgEmplacement(level, mx, my, mz);

        boolean isArtillery = "artillery".equalsIgnoreCase(kind);
        Direction facing = parseHorizontalFacing(facingStr);
        BlockPos yawPos = new BlockPos(mx, my, mz);
        BlockPos mountPos = yawPos.above();

        // Compact anchored pedestal: polished_deepslate (my-1) -> CBC yaw_controller (my) -> CBC cannon_mount (my+1)
        safeSet(level, mx, my - 1, mz, "minecraft:polished_deepslate", Blocks.POLISHED_DEEPSLATE);
        safeSet(level, mx, my, mz, "createbigcannons:yaw_controller", Blocks.IRON_BLOCK);

        Block mountBlk = blockOf("createbigcannons:cannon_mount", Blocks.IRON_BLOCK);
        level.setBlock(mountPos, configureMountBlockState(mountBlk, facing), 2 | 16);

        level.setBlock(mountPos.above(1), Blocks.AIR.defaultBlockState(), 2 | 16);
        String[] barrelIds = isArtillery
                ? new String[] {
                        "createbigcannons:steel_autocannon_breech",
                        "createbigcannons:steel_autocannon_recoil_spring",
                        "createbigcannons:steel_autocannon_barrel",
                        "createbigcannons:steel_autocannon_barrel"
                }
                : new String[] {
                        "createbigcannons:cast_iron_autocannon_breech",
                        "createbigcannons:cast_iron_autocannon_recoil_spring",
                        "createbigcannons:cast_iron_autocannon_barrel"
                };
        BlockPos startPos = mountPos.above(2);
        BlockPos endPos = startPos;
        for (int i = 0; i < barrelIds.length; i++) {
            BlockPos bPos = startPos.relative(facing, i);
            level.setBlock(bPos.below(1), Blocks.AIR.defaultBlockState(), 2 | 16);
            level.setBlock(bPos.above(1), Blocks.AIR.defaultBlockState(), 2 | 16);
            safeSetDirectional(level, bPos, barrelIds[i], facing);
            if (i > 0) {
                connectCannonBlockPair(level, startPos.relative(facing, i - 1), bPos, facing);
            }
            endPos = bPos;
        }

        String posTag = "sb_mg_" + mx + "_" + my + "_" + mz;
        String kindTag = isArtillery ? "sb_player_artillery" : "sb_player_mg";
        AABB glueBox = SuperGlueEntity.span(startPos, endPos);
        SuperGlueEntity glue = new SuperGlueEntity(level, glueBox);
        glue.addTag("sb_player_mg");
        glue.addTag(kindTag);
        glue.addTag(posTag);
        glue.setInvulnerable(true);
        level.addFreshEntity(glue);

        // Configure magazine + native CBC breech seat (DyeColor.BLACK) BEFORE assemble() on BOTH mg and artillery
        BlockEntity be0 = level.getBlockEntity(startPos);
        if (be0 != null) {
            int defaultMag = isArtillery ? 12 : 128;
            ItemStack mag = buildMgMagazine(ammoCount <= 0 ? defaultMag : ammoCount);
            applyBreechMagazineReflective(be0, mag);
        }

        BlockEntity mountBe = level.getBlockEntity(mountPos);
        if (!isCannonMountBe(mountBe)) {
            LOGGER.warn("[StarfallCbcTurretBridge] Missing CannonMountBlockEntity at {}", mountPos);
            return false;
        }
        try {
            if (ASSEMBLE_METHOD != null) {
                ASSEMBLE_METHOD.invoke(mountBe);
            }
        } catch (Throwable t) {
            LOGGER.warn("[StarfallCbcTurretBridge] assemble() failed for player emplacement at {},{},{}: {}", mx, my, mz, t.toString());
            return false;
        }

        PitchOrientedContraptionEntity contraption = getMountContraption(mountBe);
        if (!isMountRunning(mountBe) || contraption == null || !contraption.isAlive()) {
            LOGGER.warn("[StarfallCbcTurretBridge] Mount not running after assemble for player emplacement at {},{},{}", mx, my, mz);
            return false;
        }
        contraption.addTag("sb_player_mg");
        contraption.addTag(kindTag);
        contraption.addTag(posTag);
        contraption.setInvulnerable(true);
        contraption.setDeltaMovement(Vec3.ZERO);
        rotateAndAimTurret(level, mountPos.getX(), mountPos.getY(), mountPos.getZ(), 0.0f, isArtillery ? 15.0f : 0.0f);
        return true;
    }

    private static PitchOrientedContraptionEntity findPlayerEmplacementContraption(ServerLevel level, MgCoord mg) {
        if (level == null || mg == null) return null;
        BlockPos mountPos = new BlockPos(mg.mx, mg.my + 1, mg.mz);
        if (level.isLoaded(mountPos)) {
            BlockEntity be = level.getBlockEntity(mountPos);
            PitchOrientedContraptionEntity pce = getMountContraption(be);
            if (pce != null && pce.isAlive()) {
                return pce;
            }
        }
        AABB box = new AABB(mg.mx - 3, mg.my - 1, mg.mz - 3, mg.mx + 4, mg.my + 6, mg.mz + 4);
        for (PitchOrientedContraptionEntity pce : level.getEntitiesOfClass(PitchOrientedContraptionEntity.class, box)) {
            if (pce != null && pce.isAlive()) return pce;
        }
        return null;
    }

    private static void seatPlayerOnEmplacement(ServerLevel level, ServerPlayer sp, MgCoord mg) {
        if (level == null || sp == null || mg == null) return;
        BlockPos mountPos = new BlockPos(mg.mx, mg.my + 1, mg.mz);
        if (!level.isLoaded(mountPos)) return;
        PitchOrientedContraptionEntity contraption = findPlayerEmplacementContraption(level, mg);
        if (contraption == null) {
            boolean ok = "artillery".equalsIgnoreCase(mg.kind)
                    ? spawnPlayerArtilleryEmplacement(level, mg.mx, mg.my, mg.mz, mg.facing, mg.ammo)
                    : spawnPlayerMgEmplacement(level, mg.mx, mg.my, mg.mz, mg.facing, mg.ammo);
            if (!ok) return;
            contraption = findPlayerEmplacementContraption(level, mg);
        }
        if (contraption == null || !contraption.isAlive()) return;
        if (contraption.getControllingPassenger() == null) {
            boolean seated = false;
            try {
                if (contraption.getContraption() != null
                        && contraption.getContraption().getSeats() != null
                        && !contraption.getContraption().getSeats().isEmpty()) {
                    contraption.addSittingPassenger(sp, 0);
                    seated = sp.isPassenger() && sp.getVehicle() == contraption;
                }
            } catch (Throwable ignored) {
            }
            if (!seated) {
                sp.startRiding(contraption, true);
            }
            if (sp.isPassenger() && sp.getVehicle() == contraption) {
                LAST_SEATED_LOOK.put(sp.getUUID(), new float[] { sp.getYRot(), sp.getXRot() });
            }
        } else if (contraption.getControllingPassenger() != sp) {
            sp.displayClientMessage(Component.literal("§e[陣地武裝] 砲手席位已由隊友操作中！"), true);
        }
    }

    private static void tickSeatedPlayerEmplacements(MinecraftServer srv, ServerLevel level, int tickNow) {
        if (srv == null || level == null) return;
        List<ServerPlayer> pls = level.players();
        if (pls.isEmpty()) return;
        for (int i = 0; i < pls.size(); i++) {
            ServerPlayer sp = pls.get(i);
            if (sp == null) continue;
            if (!sp.isPassenger()) {
                LAST_SEATED_LOOK.remove(sp.getUUID());
                continue;
            }
            Entity veh = sp.getVehicle();
            if (!(veh instanceof PitchOrientedContraptionEntity pce)) {
                LAST_SEATED_LOOK.remove(sp.getUUID());
                continue;
            }
            MgCoord mg = findAliveMgNearPos(srv, pce.blockPosition(), 3);
            if (mg == null) continue;

            pce.setDeltaMovement(Vec3.ZERO);
            double expectedX = mg.mx + 0.5;
            double expectedY = mg.my + 2.0;
            double expectedZ = mg.mz + 0.5;
            if (Math.hypot(pce.getX() - expectedX, pce.getZ() - expectedZ) > 0.25) {
                pce.setPos(expectedX, expectedY, expectedZ);
            }

            float curYRot = sp.getYRot();
            float curXRot = sp.getXRot();
            float[] prevLook = LAST_SEATED_LOOK.get(sp.getUUID());
            if (prevLook == null) {
                LAST_SEATED_LOOK.put(sp.getUUID(), new float[] { curYRot, curXRot });
            } else if (Math.abs(Mth.wrapDegrees(curYRot - prevLook[0])) > 0.25f || Math.abs(curXRot - prevLook[1]) > 0.25f) {
                prevLook[0] = curYRot;
                prevLook[1] = curXRot;
                Vec3 lookPt = sp.getEyePosition().add(sp.getLookAngle().scale(40.0));
                aimTurretAtTarget(level, mg.mx, mg.my + 1, mg.mz, lookPt.x, lookPt.y, lookPt.z);
            }

            if (sp.swinging && sp.swingTime == 0) {
                fireSeatedEmplacement(sp);
            }
        }
    }

    public static boolean fireSeatedEmplacement(ServerPlayer sp) {
        if (sp == null || !(sp.level() instanceof ServerLevel level) || sp.server == null) return false;
        Entity veh = sp.getVehicle();
        if (!(veh instanceof PitchOrientedContraptionEntity pce)) return false;
        MgCoord mg = findAliveMgNearPos(sp.server, pce.blockPosition(), 3);
        if (mg == null) return false;

        int tickNow = sp.server.getTickCount();
        boolean isArtillery = "artillery".equalsIgnoreCase(mg.kind);
        int cdTicks = isArtillery ? 45 : 4;
        String cdKey = mg.mx + "_" + mg.my + "_" + mg.mz;
        Integer lastTick = LAST_MG_FIRE_TICK.get(cdKey);
        if (lastTick != null && (tickNow - lastTick) < cdTicks) {
            return false;
        }

        if (!consumeEmplacementAmmo(level, sp.server, mg, isArtillery)) {
            sp.displayClientMessage(Component.literal("§e[陣地武裝] 彈藥已耗盡，請使用彈藥箱或修復鐵槌補給！"), true);
            return false;
        }
        LAST_MG_FIRE_TICK.put(cdKey, tickNow);

        Vec3 look = sp.getLookAngle().normalize();
        Vec3 muzzle = new Vec3(mg.mx + 0.5 + look.x * 2.2, mg.my + 3.2 + look.y * 2.2, mg.mz + 0.5 + look.z * 2.2);
        double maxRange = isArtillery ? 110.0 : 84.0;
        Vec3 end = muzzle.add(look.scale(maxRange));
        BlockHitResult bhr = level.clip(new ClipContext(muzzle, end, ClipContext.Block.COLLIDER, ClipContext.Fluid.NONE, sp));
        Vec3 hitPos = bhr.getType() == HitResult.Type.MISS ? end : bhr.getLocation();

        if (!isArtillery) {
            LivingEntity bestTarget = null;
            double bestDist = muzzle.distanceTo(hitPos);
            AABB rayBox = new AABB(muzzle, hitPos).inflate(1.5);
            for (LivingEntity le : level.getEntitiesOfClass(LivingEntity.class, rayBox, Entity::isAlive)) {
                if (le == sp || isFriendlyEntity(le)) continue;
                var hitOpt = le.getBoundingBox().inflate(0.35).clip(muzzle, hitPos);
                if (hitOpt.isPresent()) {
                    double d = muzzle.distanceTo(hitOpt.get());
                    if (d < bestDist) {
                        bestDist = d;
                        bestTarget = le;
                        hitPos = hitOpt.get();
                    }
                }
            }
            level.sendParticles(ParticleTypes.FLAME, muzzle.x, muzzle.y, muzzle.z, 3, 0.08, 0.08, 0.08, 0.02);
            spawnTracerBeam(level, muzzle.x, muzzle.y, muzzle.z, hitPos.x, hitPos.y, hitPos.z, 1.0f, 0.85f, 0.25f, 0.9f, 10, true);
            level.playSound(null, mg.mx + 0.5, mg.my + 2.5, mg.mz + 0.5, SoundEvents.CROSSBOW_SHOOT, SoundSource.PLAYERS, 1.15f, 0.65f);
            if (bestTarget != null) {
                bestTarget.hurt(level.damageSources().playerAttack(sp), 18.0f);
            }
        } else {
            level.sendParticles(ParticleTypes.EXPLOSION, muzzle.x, muzzle.y, muzzle.z, 2, 0.2, 0.2, 0.2, 0.02);
            level.sendParticles(ParticleTypes.LARGE_SMOKE, muzzle.x, muzzle.y, muzzle.z, 8, 0.25, 0.25, 0.25, 0.03);
            spawnTracerBeam(level, muzzle.x, muzzle.y, muzzle.z, hitPos.x, hitPos.y, hitPos.z, 1.0f, 0.55f, 0.10f, 1.5f, 14, true);
            sendLongParticle(level, ParticleTypes.EXPLOSION_EMITTER, hitPos.x, hitPos.y + 0.3, hitPos.z, 1, 0.2, 0.2, 0.2, 0.0);
            level.playSound(null, mg.mx + 0.5, mg.my + 2.5, mg.mz + 0.5, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.PLAYERS, 1.4f, 0.72f);
            level.playSound(null, hitPos.x, hitPos.y, hitPos.z, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.PLAYERS, 1.2f, 0.9f);
            AABB splash = new AABB(hitPos.x - 4.5, hitPos.y - 3.0, hitPos.z - 4.5, hitPos.x + 4.5, hitPos.y + 4.5, hitPos.z + 4.5);
            for (LivingEntity le : level.getEntitiesOfClass(LivingEntity.class, splash, Entity::isAlive)) {
                if (le == sp || isFriendlyEntity(le)) continue;
                double d = Math.hypot(le.getX() - hitPos.x, le.getZ() - hitPos.z);
                if (d <= 4.5) {
                    float falloff = (d <= 1.8) ? 1.0f : (float) Math.max(0.45, 1.0 - (d / 6.0));
                    le.hurt(level.damageSources().explosion(sp, sp), 38.0f * falloff);
                }
            }
        }
        return true;
    }

    private static boolean consumeEmplacementAmmo(ServerLevel level, MinecraftServer srv, MgCoord mg, boolean isArtillery) {
        Object breech = findMountedMgBreechReflective(level, mg.mx, mg.my + 1, mg.mz);
        if (breech != null) {
            int cur = getPlayerMgAmmoCount(level, mg.mx, mg.my + 1, mg.mz);
            if (cur <= 0) return false;
            if (cur > 1) {
                applyBreechMagazineReflective(breech, buildMgMagazine(cur - 1));
            } else {
                applyBreechMagazineReflective(breech, ItemStack.EMPTY);
            }
            syncPdataMgAmmo(srv, mg.mx, mg.my, mg.mz, cur - 1);
            return true;
        }
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(srv);
        if (pdata == null || !pdata.contains("sb_mg_emplacements_json")) return true;
        try {
            JsonElement el = JsonParser.parseString(pdata.getString("sb_mg_emplacements_json"));
            if (!el.isJsonArray()) return true;
            JsonArray arr = el.getAsJsonArray();
            for (JsonElement item : arr) {
                if (!item.isJsonObject()) continue;
                JsonObject obj = item.getAsJsonObject();
                if (obj.has("mx") && obj.get("mx").getAsInt() == mg.mx
                        && obj.has("my") && obj.get("my").getAsInt() == mg.my
                        && obj.has("mz") && obj.get("mz").getAsInt() == mg.mz) {
                    int ammo = obj.has("ammo") ? obj.get("ammo").getAsInt() : (isArtillery ? 12 : 128);
                    if (ammo <= 0) return false;
                    obj.addProperty("ammo", ammo - 1);
                    pdata.putString("sb_mg_emplacements_json", arr.toString());
                    return true;
                }
            }
        } catch (Throwable ignored) {
        }
        return true;
    }

    private static void syncPdataMgAmmo(MinecraftServer srv, int mx, int my, int mz, int nextAmmo) {
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(srv);
        if (pdata == null || !pdata.contains("sb_mg_emplacements_json")) return;
        try {
            JsonElement el = JsonParser.parseString(pdata.getString("sb_mg_emplacements_json"));
            if (!el.isJsonArray()) return;
            JsonArray arr = el.getAsJsonArray();
            for (JsonElement item : arr) {
                if (!item.isJsonObject()) continue;
                JsonObject obj = item.getAsJsonObject();
                if (obj.has("mx") && obj.get("mx").getAsInt() == mx
                        && obj.has("my") && obj.get("my").getAsInt() == my
                        && obj.has("mz") && obj.get("mz").getAsInt() == mz) {
                    obj.addProperty("ammo", Math.max(0, nextAmmo));
                    pdata.putString("sb_mg_emplacements_json", arr.toString());
                    return;
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private static Object findMountedMgBreechReflective(ServerLevel level, int mx, int my, int mz) {
        if (level == null || level.isClientSide()) return null;
        AABB box = new AABB(mx - 4, my - 2, mz - 4, mx + 5, my + 5, mz + 5);
        List<PitchOrientedContraptionEntity> cList = level.getEntitiesOfClass(PitchOrientedContraptionEntity.class, box);
        for (int i = 0; i < cList.size(); i++) {
            PitchOrientedContraptionEntity pce = cList.get(i);
            try {
                Object contraption = pce.getClass().getMethod("getContraption").invoke(pce);
                if (contraption == null) continue;
                Object beMapObj = null;
                for (Class<?> c = contraption.getClass(); c != null; c = c.getSuperclass()) {
                    try {
                        var fld = c.getField("presentBlockEntities");
                        beMapObj = fld.get(contraption);
                        break;
                    } catch (NoSuchFieldException ignored) {
                    }
                }
                if (beMapObj instanceof Map<?, ?> map) {
                    for (Object be : map.values()) {
                        if (be != null && "AbstractAutocannonBreechBlockEntity".equals(be.getClass().getSuperclass().getSimpleName())
                                || (be != null && be.getClass().getName().contains("AutocannonBreechBlockEntity"))) {
                            return be;
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return null;
    }

    public static int getPlayerMgAmmoCount(ServerLevel level, int mx, int my, int mz) {
        Object breech = findMountedMgBreechReflective(level, mx, my + 1, mz);
        if (breech == null) breech = findMountedMgBreechReflective(level, mx, my, mz);
        if (breech != null) {
            try {
                Object res = breech.getClass().getMethod("getMagazine").invoke(breech);
                if (!(res instanceof ItemStack mag) || mag.isEmpty()) return 0;
                return AutocannonAmmoContainerItem.getTotalAmmoCount(mag);
            } catch (Throwable ignored) {
            }
        }
        if (level != null && level.getServer() != null) {
            MgCoord mg = findAliveMgNearPos(level.getServer(), new BlockPos(mx, my, mz), 1);
            if (mg != null) return mg.ammo;
        }
        return -1;
    }

    public static boolean refillPlayerMgAmmo(ServerLevel level, int mx, int my, int mz, int targetAmmo) {
        int nextAmmo = targetAmmo <= 0 ? 128 : targetAmmo;
        if (level != null && level.getServer() != null) {
            syncPdataMgAmmo(level.getServer(), mx, my, mz, nextAmmo);
        }
        Object breech = findMountedMgBreechReflective(level, mx, my + 1, mz);
        if (breech == null) breech = findMountedMgBreechReflective(level, mx, my, mz);
        if (breech == null) {
            return level != null && level.getServer() != null && findAliveMgNearPos(level.getServer(), new BlockPos(mx, my, mz), 2) != null;
        }
        ItemStack mag = buildMgMagazine(nextAmmo);
        applyBreechMagazineReflective(breech, mag);
        return true;
    }

    public static boolean despawnPlayerMgEmplacement(ServerLevel level, int mx, int my, int mz) {
        if (level == null || level.isClientSide()) return false;
        BlockPos mountPos = new BlockPos(mx, my + 1, mz);
        if (level.isLoaded(mountPos)) {
            BlockEntity be = level.getBlockEntity(mountPos);
            if (isMountRunning(be)) {
                disassembleMount(be);
            }
        }
        AABB box = new AABB(mx - 4, my - 2, mz - 4, mx + 5, my + 6, mz + 5);
        for (PitchOrientedContraptionEntity pce : level.getEntitiesOfClass(PitchOrientedContraptionEntity.class, box)) {
            pce.ejectPassengers();
            try {
                pce.disassemble();
            } catch (Throwable ignored) {
            }
            pce.discard();
        }
        for (SuperGlueEntity glue : level.getEntitiesOfClass(SuperGlueEntity.class, box)) {
            glue.discard();
        }
        for (Entity e : level.getEntities((Entity) null, box, Entity::isAlive)) {
            ResourceLocation ek = BuiltInRegistries.ENTITY_TYPE.getKey(e.getType());
            if (ek != null && "createbigcannons".equals(ek.getNamespace())) {
                e.ejectPassengers();
                e.discard();
            }
        }
        BlockPos center = new BlockPos(mx, my, mz);
        if (level.isLoaded(center)) {
            BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
            for (int dx = -3; dx <= 3; dx++) {
                for (int dz = -3; dz <= 3; dz++) {
                    for (int dy = -1; dy <= 4; dy++) {
                        mpos.set(mx + dx, my + dy, mz + dz);
                        BlockState st = level.getBlockState(mpos);
                        if (st.isAir()) continue;
                        ResourceLocation rk = BuiltInRegistries.BLOCK.getKey(st.getBlock());
                        if (rk != null && ("createbigcannons".equals(rk.getNamespace())
                                || (dx == 0 && dz == 0 && dy == -1 && "minecraft:polished_deepslate".equals(rk.toString())))) {
                            level.setBlock(mpos, Blocks.AIR.defaultBlockState(), 2 | 16);
                        }
                    }
                }
            }
        }
        return true;
    }
}
