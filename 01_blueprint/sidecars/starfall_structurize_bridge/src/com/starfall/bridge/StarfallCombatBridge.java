package com.starfall.bridge;

import com.atsuishio.superbwarfare.entity.projectile.HandGrenadeEntity;
import com.atsuishio.superbwarfare.entity.projectile.M18SmokeGrenadeEntity;
import com.atsuishio.superbwarfare.entity.projectile.RpgRocketStandardEntity;
import com.atsuishio.superbwarfare.entity.vehicle.base.VehicleEntity;
import com.atsuishio.superbwarfare.init.ModEntities;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.tacz.guns.api.entity.IGunOperator;
import com.tacz.guns.api.entity.ReloadState;
import com.tacz.guns.api.entity.ShootResult;
import com.tacz.guns.api.event.common.GunFireEvent;
import com.tacz.guns.api.item.IGun;
import com.tacz.guns.api.item.attachment.AttachmentType;
import com.tacz.guns.api.item.builder.GunItemBuilder;
import com.tacz.guns.api.item.gun.FireMode;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.DustParticleOptions;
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
import net.minecraft.world.InteractionHand;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.PathfinderMob;
import net.minecraft.world.entity.Pose;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.entity.EntityJoinLevelEvent;
import net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent;
import net.neoforged.neoforge.event.server.ServerStartedEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.joml.Vector3f;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import team.creative.playerrevive.server.PlayerReviveServer;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * M4 Tactical Combat Bridge:
 * - EasyNPC + TaCZ IGunOperator + SBW RPG/Grenade 5+1 tactical AI
 * - Cover-seeking + dynamic MSPT/distance AI LOD
 * - SyncNpcVisualStatePayload & squad-throttled NpcCalloutPayload
 * - 3D patrol waypoints, sally-port egress, gate exclusion (>= 8m), trench escape, wartime lockdown
 * - Spotted entity tracking (unsuppressed fire, 3D ping, radar/drone scan)
 * - Weather x AI sight/shelter/mortar interference, sb_friendly_fire toggle & 15s pounce immunity
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge")
public final class StarfallCombatBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger(StarfallCombatBridge.class);

    public static final String TAG_TACTICAL_AI = "sb_tactical_ai";
    public static final String TAG_ROLE_RIFLEMAN = "sb_role_rifleman";
    public static final String TAG_ROLE_HEAVY = "sb_role_heavy";
    public static final String TAG_ROLE_AT = "sb_role_at";
    public static final String TAG_ROLE_MEDIC = "sb_role_medic";
    public static final String TAG_ROLE_MARKSMAN = "sb_role_marksman";
    public static final String TAG_ROLE_SAPPER = "sb_role_sapper";
    public static final String TAG_ROLE_BREACHER = "sb_role_breacher";

    private static final int BUBBLE_SOFT_CAP = 32;
    private static final int IDLE_GC_TICKS = 12000; // 10 min
    private static final int SQUAD_CALLOUT_COOLDOWN_TICKS = 140; // >= 7s
    private static final int GRAB_IMMUNE_TICKS = 300; // 15s post-breakout immunity

    private static final Set<String> ALLOWED_CALLOUT_TYPES = Set.of(
            "grenade", "medic_revive", "at_lock", "retreat"
    );

    private enum TacticalRole {
        RIFLEMAN("rifleman", "tacz:m4a1", FireMode.AUTO, 30),
        HEAVY("heavy", "tacz:rpk", FireMode.AUTO, 45),
        AT("at", "tacz:ak47", FireMode.AUTO, 30),
        MEDIC("medic", "tacz:hk_mp5a5", FireMode.AUTO, 30),
        MARKSMAN("marksman", "tacz:m700", FireMode.SEMI, 5),
        SAPPER("sapper", "tacz:ump45", FireMode.AUTO, 25),
        BREACHER("breacher", "tacz:ak47", FireMode.AUTO, 30);

        final String id;
        final String gunId;
        final FireMode fireMode;
        final int magSize;

        TacticalRole(String id, String gunId, FireMode fireMode, int magSize) {
            this.id = id;
            this.gunId = gunId;
            this.fireMode = fireMode;
            this.magSize = magSize;
        }
    }

    private enum CoverState {
        PATROL("patrol"),
        SEEK_COVER("seek_cover"),
        CROUCH_DR("crouch_cover"),
        STAND_BURST("firing"),
        CROUCH_RELOAD("reloading"),
        AIMING("aiming"),
        REVIVING("reviving"),
        SALUTE("salute"),
        WORKING("working"),
        RETREAT("retreat"),
        LOD_STATIONARY("crouch_cover");

        final String poseId;

        CoverState(String poseId) {
            this.poseId = poseId;
        }
    }

    private static final class NpcBrainState {
        TacticalRole role = TacticalRole.RIFLEMAN;
        String faction = "ally";
        String squadId = "sq_default";
        CoverState state = CoverState.PATROL;
        boolean initializedGun = false;
        int stateUntilTick = 0;
        int burstShotsLeft = 0;
        int nextShotTick = 0;
        int nextGrenadeTick = 0;
        int nextRpgTick = 0;
        int nextSmokeTick = 0;
        int nextHealTick = 0;
        int nextSapperTick = 0;
        int nextMortarTick = 0;

        // Telegraphed windups
        int grenadeWarnTicksLeft = 0;
        double grenadeTargetX, grenadeTargetY, grenadeTargetZ;
        int grenadeEntityTargetId = -1;

        int laserLockTicksLeft = 0;
        double laserX, laserY, laserZ;
        int laserTargetId = -1;

        // Cover & Patrol memory
        BlockPos homePos = null;
        BlockPos coverPos = null;
        int coverSearchCdTick = 0;
        int wpIndex = 0;
        double lastMoveX, lastMoveZ;
        int stuckTicks = 0;
        int lastCombatTick = 0;
        int spawnTick = 0;
        int lastVisualSyncTick = 0;
        boolean retreatWarned = false;
    }

    private static final class SquadTracker {
        int initialCount = 1;
        int aliveCount = 0;
        int lastCalloutTick = -999;
        boolean retreating = false;
    }

    private record SpottedEntry(int expireTick, int sourcePriority) {}

    private record PendingPvpDamage(float originalAmount, long gameTime) {}

    private record PendingSpotterMortar(ServerLevel level, int impactTick, UUID spotterId, double ix, double iy, double iz, BlockPos impactPos) {}

    private static final List<PendingSpotterMortar> PENDING_MORTARS = new ArrayList<>();
    private static final Map<UUID, NpcBrainState> BRAIN_MAP = new ConcurrentHashMap<>();
    private static final Map<String, SquadTracker> SQUAD_MAP = new ConcurrentHashMap<>();
    private static final Map<Integer, SpottedEntry> SPOTTED_ENTITIES = new ConcurrentHashMap<>();
    private static final Map<String, PendingPvpDamage> PENDING_PVP_DAMAGE = new ConcurrentHashMap<>();
    private static final Map<UUID, Integer> LAST_FF_WARN_TICK = new ConcurrentHashMap<>();
    private static final Map<UUID, Boolean> LAST_GRAB_MOUNTED = new ConcurrentHashMap<>();

    private static volatile boolean highLoadLodActive = false;
    private static volatile String weatherOverride = "";
    private static volatile boolean pingHandlerRegistered = false;
    private static volatile int lastLockdownSyncTick = -999;
    private static volatile Boolean lastLockdownState = null;

    private StarfallCombatBridge() {
    }

    public static void setWeatherContext(String weatherState) {
        weatherOverride = weatherState == null ? "" : weatherState.trim().toLowerCase();
    }

    public static boolean isFriendlyFireEnabled(MinecraftServer srv) {
        if (srv == null) return true;
        CompoundTag sp = getServerPersistentData(srv);
        if (sp == null || !sp.contains("sb_friendly_fire")) {
            return true;
        }
        return sp.getBoolean("sb_friendly_fire");
    }

    public static void setFriendlyFireEnabled(MinecraftServer srv, boolean enabled) {
        CompoundTag sp = getServerPersistentData(srv);
        if (sp != null) {
            sp.putBoolean("sb_friendly_fire", enabled);
        }
        StarfallVehicleFleetHelper.setServerPvpFriendlyFire(enabled);
    }

    public static void markEntitySpotted(int entityId, int durationTicks, int priority) {
        if (entityId <= 0) return;
        int expire = currentTickApprox + Math.max(20, durationTicks);
        SPOTTED_ENTITIES.compute(entityId, (k, old) -> {
            if (old == null || expire > old.expireTick || priority > old.sourcePriority) {
                return new SpottedEntry(expire, priority);
            }
            return old;
        });
    }

    private static volatile int currentTickApprox = 0;

    @SubscribeEvent
    public static void onServerStarted(ServerStartedEvent event) {
        MinecraftServer srv = event.getServer();
        ensurePingHandlerRegistered(srv);
        CompoundTag sp = getServerPersistentData(srv);
        if (sp != null && !sp.contains("sb_friendly_fire")) {
            sp.putBoolean("sb_friendly_fire", true);
        }
        StarfallVehicleFleetHelper.setServerPvpFriendlyFire(isFriendlyFireEnabled(srv));
    }

    @SubscribeEvent
    public static void onServerStopped(ServerStoppedEvent event) {
        BRAIN_MAP.clear();
        SQUAD_MAP.clear();
        SPOTTED_ENTITIES.clear();
        PENDING_PVP_DAMAGE.clear();
        LAST_FF_WARN_TICK.clear();
        LAST_GRAB_MOUNTED.clear();
        synchronized (PENDING_MORTARS) {
            PENDING_MORTARS.clear();
        }
        lastLockdownState = null;
        lastLockdownSyncTick = -999;
        highLoadLodActive = false;
    }

    private static void ensurePingHandlerRegistered(MinecraftServer srv) {
        if (pingHandlerRegistered) return;
        pingHandlerRegistered = true;
        StarfallHoloNetwork.registerPing3DHandler((player, payload) -> {
            if (player == null || payload == null) return;
            ServerLevel lvl = player.serverLevel();
            if (lvl == null) return;
            AABB pingBox = new AABB(
                    payload.x() - 9.0, payload.y() - 6.0, payload.z() - 9.0,
                    payload.x() + 9.0, payload.y() + 6.0, payload.z() + 9.0
            );
            List<LivingEntity> near = lvl.getEntitiesOfClass(LivingEntity.class, pingBox, Entity::isAlive);
            int marked = 0;
            for (int i = 0; i < near.size(); i++) {
                LivingEntity le = near.get(i);
                if (StarfallServerHotpaths.isHostileEnemy(le) && !StarfallServerHotpaths.isFriendlyDefender(le)) {
                    markEntitySpotted(le.getId(), 140, 2);
                    marked++;
                }
            }
            if (marked > 0) {
                broadcastSpottedSnapshot(srv, lvl);
            }
        });
    }

    @SubscribeEvent
    public static void onEntityJoinLevel(EntityJoinLevelEvent event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        Entity ent = event.getEntity();
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(ent.getType());
        if (key == null) return;
        String eid = key.toString();
        if ("easy_npc:humanoid".equals(eid) || "easy_npc:humanoid_slim".equals(eid)) {
            if (ent instanceof PathfinderMob mob) {
                clampHumanoidMovementSpeed(mob);
                boolean isEnemy = StarfallServerHotpaths.hasAnyTag(mob, StarfallServerHotpaths.ENEMY_FACTION_TAGS);
                if (mob.getTags().contains(TAG_TACTICAL_AI) || isEnemy || mob.getTags().contains("sb_base_guard") || mob.getTags().contains("sb_lane_friendly")) {
                    ensureTacticalLoadout(mob);
                }
            }
        }
    }

    @SubscribeEvent
    public static void onGunFire(GunFireEvent event) {
        if (event.getLogicalSide().isClient()) return;
        LivingEntity shooter = event.getShooter();
        if (shooter == null || shooter.level().isClientSide()) return;
        ItemStack stack = event.getGunItemStack();
        boolean suppressed = isWeaponSuppressed(shooter.level(), stack);
        if (!suppressed) {
            markEntitySpotted(shooter.getId(), 60, 1); // 3s unsuppressed gun signature
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGH)
    public static void onLivingIncomingDamageHigh(LivingIncomingDamageEvent event) {
        Entity vic = event.getEntity();
        DamageSource src = event.getSource();
        if (vic == null || vic.level().isClientSide() || src == null) return;
        if (!(vic instanceof ServerPlayer vicPl)) return;
        Entity att = resolveAttacker(src);
        if (att instanceof ServerPlayer attPl && vicPl != attPl) {
            String key = vicPl.getUUID() + "->" + attPl.getUUID();
            PENDING_PVP_DAMAGE.put(key, new PendingPvpDamage(event.getAmount(), vicPl.level().getGameTime()));
        }
    }

    @SubscribeEvent(priority = EventPriority.LOWEST, receiveCanceled = true)
    public static void onLivingIncomingDamageLowest(LivingIncomingDamageEvent event) {
        Entity vic = event.getEntity();
        DamageSource src = event.getSource();
        if (vic == null || vic.level().isClientSide() || src == null) return;
        MinecraftServer srv = vic.level().getServer();
        if (srv == null) return;

        Entity att = resolveAttacker(src);

        // Enforce 100% ally NPC immunity from player/allied friendly fire
        if (!(vic instanceof Player) && StarfallServerHotpaths.isFriendlyDefender(vic)) {
            if (att instanceof Player || StarfallServerHotpaths.isFriendlyDefender(att)) {
                event.setAmount(0.0f);
                event.setCanceled(true);
                return;
            }
        }

        // Player-vs-Player Friendly Fire toggle (sb_friendly_fire)
        if (vic instanceof ServerPlayer vicPl && att instanceof ServerPlayer attPl && vicPl != attPl) {
            String key = vicPl.getUUID() + "->" + attPl.getUUID();
            PendingPvpDamage pending = PENDING_PVP_DAMAGE.remove(key);
            if (!isFriendlyFireEnabled(srv)) {
                event.setAmount(0.0f);
                event.setCanceled(true);
                return;
            }
            CompoundTag sp = getServerPersistentData(srv);
            if (sp != null && sp.getBoolean("sb_paused")) {
                event.setAmount(0.0f);
                event.setCanceled(true);
                return;
            }
            float baseAmt = pending != null && pending.gameTime() == vicPl.level().getGameTime()
                    ? pending.originalAmount()
                    : event.getAmount();
            if (baseAmt > 0.0f) {
                event.setCanceled(false);
                event.setAmount(Math.max(0.5f, baseAmt * 0.55f));
                int tickNow = srv.getTickCount();
                Integer lastWarn = LAST_FF_WARN_TICK.get(attPl.getUUID());
                if (lastWarn == null || (tickNow - lastWarn) >= 60) {
                    LAST_FF_WARN_TICK.put(attPl.getUUID(), tickNow);
                    attPl.displayClientMessage(Component.literal("§c[友軍誤擊警報] §f請注意射界！目前伺服器友軍傷害為 §e開啟"), true);
                    vicPl.displayClientMessage(Component.literal("§c[遭受友軍誤擊] §f來自 §e" + attPl.getScoreboardName() + " §f的誤傷！"), true);
                }
            }
        }
    }

    @SubscribeEvent
    public static void onServerTick(ServerTickEvent.Post event) {
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        int tickNow = srv.getTickCount();
        currentTickApprox = tickNow;
        ensurePingHandlerRegistered(srv);

        ServerLevel overworld = srv.overworld();
        if (overworld == null) return;
        CompoundTag sp = getServerPersistentData(srv);
        if (sp == null) return;

        boolean isPaused = sp.getBoolean("sb_paused") || sp.getBoolean("sb_empty_paused") || sp.getBoolean("sb_afk_paused");
        if (isPaused) {
            return;
        }

        // 1. Update Dynamic AI LOD based on rolling MSPT hysteresis (<32 normal, >38 high load)
        double mspt = srv.getAverageTickTimeNanos() / 1_000_000.0;
        if (!highLoadLodActive && mspt > 38.0) {
            highLoadLodActive = true;
        } else if (highLoadLodActive && mspt < 32.0) {
            highLoadLodActive = false;
        }

        // 2. Sync Wartime Lockdown state to Create mechanisms (night or active siege alert ONLY so dawn unlocks cleanly)
        if ((tickNow - lastLockdownSyncTick) >= 20) {
            lastLockdownSyncTick = tickNow;
            long dayTime = overworld.getDayTime();
            long tod = dayTime % 24000L;
            boolean isNight = tod >= 12000L;
            boolean siegeAlert = sp.getBoolean("sb_siege_alert") || sp.getBoolean("sb_bloodmoon_force") || sp.getBoolean("sb_endless_mode");
            boolean wantLock = isNight || siegeAlert;
            if (lastLockdownState == null || lastLockdownState != wantLock) {
                lastLockdownState = wantLock;
                sp.putBoolean("sb_wartime_lockdown", wantLock);
                try {
                    StarfallCreateMechanismController.setWartimeLockdown(overworld, wantLock);
                } catch (Throwable ignored) {
                }
            }
        }

        // 2b. Tick delayed Spotter Mortar impacts (+50 ticks fuse)
        tickPendingSpotterMortars(srv, overworld, sp, tickNow);

        // 3. Enforce 15s (300 ticks) Mutant Pounce & Grab Immunity on players
        tickGrabAndPounceImmunity(srv, overworld, tickNow);

        // 4. Read warfront context once per tick
        String weather = resolveWeather(sp);
        boolean isFog = "dense_fog".equals(weather);
        boolean isIonStorm = "ion_storm".equals(weather) || sp.getBoolean("sb_ion_storm_active");
        boolean isAcidStorm = "acid_storm".equals(weather);

        PatrolWaypoints patrolWaypoints = (tickNow % 2 == 0) ? parsePatrolWaypoints(sp) : null;
        List<BlockPos> sallyPorts = (tickNow % 2 == 0) ? parseSallyPorts(sp) : Collections.emptyList();
        List<BlockPos> gateCenters = (tickNow % 2 == 0) ? computeGateCenters(sp) : Collections.emptyList();

        // 5. Tick tactical EasyNPC units (staggered every 2 ticks for CPU stability)
        if (tickNow % 2 == 0) {
            tickTacticalNpcs(srv, overworld, sp, tickNow, isFog, isIonStorm, isAcidStorm, patrolWaypoints, sallyPorts, gateCenters);
        }

        // 6. Radar/drone auto-spot & Spotted Red Dots broadcast every 10 ticks
        if (tickNow % 10 == 0) {
            scanRadarsAndDrones(srv, overworld, sp, tickNow);
            pruneExpiredSpots(tickNow);
            broadcastSpottedSnapshot(srv, overworld);
        }

        // 7. Periodic cleanup of dead state
        if (tickNow % 200 == 0) {
            BRAIN_MAP.entrySet().removeIf(e -> overworld.getEntity(e.getKey()) == null);
            PENDING_PVP_DAMAGE.entrySet().removeIf(e -> (overworld.getGameTime() - e.getValue().gameTime()) > 20L);
        }
    }

    private static void tickGrabAndPounceImmunity(MinecraftServer srv, ServerLevel overworld, int tickNow) {
        List<ServerPlayer> pls = srv.getPlayerList().getPlayers();
        for (int i = 0; i < pls.size(); i++) {
            ServerPlayer pl = pls.get(i);
            if (pl == null || pl.isSpectator()) continue;
            Entity veh = pl.getVehicle();
            CompoundTag pd = getEntityPersistentData(pl);
            int immuneUntil = pd.getInt("sb_grab_immune_until");

            boolean grabbedByMob = false;
            if (veh != null) {
                ResourceLocation vKey = BuiltInRegistries.ENTITY_TYPE.getKey(veh.getType());
                String vid = vKey == null ? "" : vKey.toString();
                if (vid.equals("minecraft:phantom") || vid.startsWith("mutantmonsters:") || vid.startsWith("undead_revamp2:")) {
                    grabbedByMob = true;
                }
            }

            if (grabbedByMob) {
                if (tickNow < immuneUntil || pl.isShiftKeyDown()) {
                    pl.stopRiding();
                    if (veh != null && veh.isAlive()) {
                        Vec3 push = pl.position().subtract(veh.position()).normalize();
                        if (push.lengthSqr() < 0.01) push = new Vec3(0, 0.35, 1);
                        veh.setDeltaMovement(push.scale(-0.6).add(0, 0.25, 0));
                    }
                    pl.addEffect(new MobEffectInstance(MobEffects.SLOW_FALLING, 160, 0, true, false));
                    if (tickNow >= immuneUntil) {
                        pd.putInt("sb_grab_immune_until", tickNow + GRAB_IMMUNE_TICKS);
                        pl.displayClientMessage(Component.literal("§a[掙脫反制] §f成功掙脫突襲壓制！獲得 §e15 秒§f 防撲倒免疫！"), true);
                    }
                }
                LAST_GRAB_MOUNTED.put(pl.getUUID(), true);
            } else {
                Boolean wasGrabbed = LAST_GRAB_MOUNTED.remove(pl.getUUID());
                if (Boolean.TRUE.equals(wasGrabbed) && tickNow >= immuneUntil) {
                    pd.putInt("sb_grab_immune_until", tickNow + GRAB_IMMUNE_TICKS);
                }
            }
        }
    }

    private static void tickTacticalNpcs(
            MinecraftServer srv,
            ServerLevel level,
            CompoundTag sp,
            int tickNow,
            boolean isFog,
            boolean isIonStorm,
            boolean isAcidStorm,
            PatrolWaypoints waypoints,
            List<BlockPos> sallyPorts,
            List<BlockPos> gateCenters
    ) {
        List<ServerPlayer> players = level.players();

        // Gather tactical NPCs in loaded world around players, or across loaded chunks when unpaused without players
        Set<UUID> seenIds = new HashSet<>();
        List<PathfinderMob> activeNpcs = new ArrayList<>();
        if (!players.isEmpty()) {
            for (int pi = 0; pi < players.size(); pi++) {
                ServerPlayer spPl = players.get(pi);
                if (spPl == null || spPl.isSpectator()) continue;
                AABB box = spPl.getBoundingBox().inflate(160.0, 48.0, 160.0);
                List<PathfinderMob> near = level.getEntitiesOfClass(PathfinderMob.class, box, Entity::isAlive);
                for (int ni = 0; ni < near.size(); ni++) {
                    PathfinderMob mob = near.get(ni);
                    if (!isTacticalCandidate(mob)) continue;
                    if (seenIds.add(mob.getUUID())) {
                        activeNpcs.add(mob);
                    }
                }
            }
        } else {
            for (Entity ent : level.getAllEntities()) {
                if (ent instanceof PathfinderMob mob && mob.isAlive() && isTacticalCandidate(mob)) {
                    if (seenIds.add(mob.getUUID())) {
                        activeNpcs.add(mob);
                    }
                }
            }
        }
        if (activeNpcs.isEmpty()) return;

        // Update squad live counts for >50% casualty retreat check
        SQUAD_MAP.values().forEach(sq -> sq.aliveCount = 0);
        for (int i = 0; i < activeNpcs.size(); i++) {
            PathfinderMob npc = activeNpcs.get(i);
            NpcBrainState brain = getOrCreateBrain(npc, tickNow);
            SquadTracker sq = SQUAD_MAP.computeIfAbsent(brain.squadId, k -> new SquadTracker());
            sq.aliveCount++;
            if (sq.aliveCount > sq.initialCount) {
                sq.initialCount = sq.aliveCount;
            }
        }

        // Bubble soft cap + 10-min idle GC for orphaned non-base field units
        if (activeNpcs.size() > BUBBLE_SOFT_CAP) {
            int excess = activeNpcs.size() - BUBBLE_SOFT_CAP;
            for (int i = activeNpcs.size() - 1; i >= 0 && excess > 0; i--) {
                PathfinderMob npc = activeNpcs.get(i);
                if (npc.getTags().contains("sb_base_guard") || npc.getTags().contains("sb_hired_guard")) continue;
                NpcBrainState brain = BRAIN_MAP.get(npc.getUUID());
                if (!players.isEmpty() && brain != null && (tickNow - brain.lastCombatTick) > IDLE_GC_TICKS && nearestPlayerDistSq(npc, players) > (56.0 * 56.0)) {
                    npc.discard();
                    BRAIN_MAP.remove(npc.getUUID());
                    activeNpcs.remove(i);
                    excess--;
                }
            }
        }

        // Tick each tactical NPC
        for (int i = 0; i < activeNpcs.size(); i++) {
            PathfinderMob npc = activeNpcs.get(i);
            NpcBrainState brain = getOrCreateBrain(npc, tickNow);
            if (!brain.initializedGun) {
                ensureTacticalLoadout(npc);
                brain.initializedGun = true;
            }

            double nearestPlDist = players.isEmpty() ? 0.0 : Math.sqrt(Math.max(0.0, nearestPlayerDistSq(npc, players)));
            boolean useLowLod = highLoadLodActive || (!players.isEmpty() && nearestPlDist > 128.0);
            boolean isEnemy = "enemy".equals(brain.faction);

            // Check squad >50% casualty retreat condition (never force HQ defenders to abandon base core)
            SquadTracker sq = SQUAD_MAP.get(brain.squadId);
            boolean canRetreat = !npc.getTags().contains("sb_base_guard") && !npc.getTags().contains("sb_cap_defender");
            if (canRetreat && sq != null && sq.initialCount >= 3 && (sq.aliveCount * 2) < sq.initialCount) {
                brain.state = CoverState.RETREAT;
                sq.retreating = true;
                if (!brain.retreatWarned) {
                    brain.retreatWarned = true;
                    emitSquadCallout(level, npc, brain.squadId, "retreat",
                            isEnemy ? "敵軍潰退！" : "戰損過半，轉進重組！", 60, tickNow);
                }
            }

            // Trench escape detector (2-3 block deep pits)
            handleTrenchEscape(level, npc, brain, tickNow);

            // Acid storm shelter-seeking for tactical NPCs
            if (isAcidStorm && level.canSeeSky(npc.blockPosition()) && !useLowLod) {
                BlockPos shelter = findNearestCanopyOrGatehouse(level, npc.blockPosition(), 14);
                if (shelter != null) {
                    npc.getNavigation().moveTo(shelter.getX() + 0.5, shelter.getY(), shelter.getZ() + 0.5, 1.10);
                }
            }

            // Acquire combat target (respecting Dense Fog -50% sight unless target spotted)
            LivingEntity target = acquireTacticalTarget(level, npc, brain, isFog);

            // Medic special priority: revive downed bleeding player or heal wounded allies
            if (!isEnemy && brain.role == TacticalRole.MEDIC) {
                if (tickCombatMedic(level, npc, brain, players, tickNow)) {
                    syncNpcVisual(level, npc, brain, tickNow);
                    continue;
                }
            }

            // Friendly Sapper special priority: repair nearby damaged vehicles & roadblocks
            if (!isEnemy && brain.role == TacticalRole.SAPPER && tickNow >= brain.nextSapperTick) {
                brain.nextSapperTick = tickNow + 40;
                brain.state = CoverState.WORKING;
                tickFriendlySapper(level, npc, sp);
            }

            // Enemy Infested Breacher (AC3 wall ramming)
            if (isEnemy && brain.role == TacticalRole.BREACHER && (tickNow % 12 == 0)) {
                tickEnemyBreacherRam(level, npc, sp);
            }

            if (brain.state == CoverState.RETREAT) {
                BlockPos retreatGoal = computeRetreatDestination(sp, npc, isEnemy, sallyPorts);
                if (retreatGoal != null) {
                    npc.getNavigation().moveTo(retreatGoal.getX() + 0.5, retreatGoal.getY(), retreatGoal.getZ() + 0.5, 1.15);
                }
                syncNpcVisual(level, npc, brain, tickNow);
                continue;
            }

            if (target != null && target.isAlive()) {
                brain.lastCombatTick = tickNow;
                runCombatBehavior(level, sp, npc, brain, target, useLowLod, isIonStorm, tickNow);
            } else {
                // Clear telegraphs when idle
                brain.grenadeWarnTicksLeft = 0;
                brain.laserLockTicksLeft = 0;
                setNpcCrouch(npc, false);
                if (!npc.getTags().contains("sb_manifest_patrol") && (!isEnemy || (!npc.getTags().contains("sb_land_raider") && !npc.getTags().contains("sb_tri_mob")))) {
                    runPatrolBehavior(level, sp, npc, brain, waypoints, sallyPorts, gateCenters, tickNow);
                }
            }

            syncNpcVisual(level, npc, brain, tickNow);
        }
    }

    private static void runCombatBehavior(
            ServerLevel level,
            CompoundTag sp,
            PathfinderMob npc,
            NpcBrainState brain,
            LivingEntity target,
            boolean useLowLod,
            boolean isIonStorm,
            int tickNow
    ) {
        double dist = npc.distanceTo(target);
        boolean hasLos = npc.hasLineOfSight(target);
        npc.getLookControl().setLookAt(target, 30.0f, 30.0f);

        // Handle active grenade windup (2.5s = 50 ticks red blink)
        if (brain.grenadeWarnTicksLeft > 0) {
            brain.grenadeWarnTicksLeft = Math.max(0, brain.grenadeWarnTicksLeft - 2);
            brain.grenadeTargetX = target.getX();
            brain.grenadeTargetY = target.getY() + target.getBbHeight() * 0.5;
            brain.grenadeTargetZ = target.getZ();
            if (brain.grenadeWarnTicksLeft == 0) {
                throwRealHandGrenade(level, npc, brain.grenadeTargetX, brain.grenadeTargetY, brain.grenadeTargetZ);
            }
        }

        // Handle active marksman laser lock (1.5s = 30 ticks)
        if (brain.laserLockTicksLeft > 0) {
            brain.state = CoverState.AIMING;
            brain.laserLockTicksLeft = Math.max(0, brain.laserLockTicksLeft - 2);
            brain.laserX = target.getX();
            brain.laserY = target.getY() + target.getEyeHeight() * 0.8;
            brain.laserZ = target.getZ();
            if (brain.laserLockTicksLeft == 0 && hasLos) {
                brain.state = CoverState.STAND_BURST;
                fireTaCZBurst(level, npc, brain, target, 1);
                if ("enemy".equals(brain.faction) && !isIonStorm && tickNow >= brain.nextMortarTick) {
                    brain.nextMortarTick = tickNow + 240;
                    triggerEnemySpotterMortar(level, sp, npc, target);
                }
            }
            return;
        }

        // Role special abilities
        if (!useLowLod && hasLos) {
            if (brain.role == TacticalRole.RIFLEMAN && dist >= 8.0 && dist <= 26.0 && tickNow >= brain.nextGrenadeTick && brain.grenadeWarnTicksLeft == 0) {
                brain.nextGrenadeTick = tickNow + 260;
                brain.grenadeWarnTicksLeft = 50; // 2.5s red-blinking warning
                brain.grenadeTargetX = target.getX();
                brain.grenadeTargetY = target.getY() + 0.5;
                brain.grenadeTargetZ = target.getZ();
                emitSquadCallout(level, npc, brain.squadId, "grenade", "手榴彈預備！", 50, tickNow);
            } else if (brain.role == TacticalRole.AT && (((Entity) target) instanceof VehicleEntity || isArmoredOrTurretTarget(target)) && dist <= 48.0 && tickNow >= brain.nextRpgTick) {
                brain.nextRpgTick = tickNow + 140;
                emitSquadCallout(level, npc, brain.squadId, "at_lock", "反裝甲鎖定，RPG 發射！", 50, tickNow);
                fireRealRpgRocket(level, npc, target);
                return;
            } else if (brain.role == TacticalRole.MARKSMAN && dist >= 10.0 && dist <= 52.0 && brain.laserLockTicksLeft == 0 && tickNow >= brain.nextShotTick) {
                brain.laserLockTicksLeft = 30; // 1.5s red laser sight
                brain.laserX = target.getX();
                brain.laserY = target.getY() + target.getEyeHeight() * 0.8;
                brain.laserZ = target.getZ();
                brain.laserTargetId = target.getId();
                return;
            }
        }

        // High-Load / Far LOD: lightweight stationary crouch-shoot
        if (useLowLod) {
            brain.state = CoverState.LOD_STATIONARY;
            npc.getNavigation().stop();
            setNpcCrouch(npc, true);
            if (hasLos && tickNow >= brain.nextShotTick) {
                fireTaCZBurst(level, npc, brain, target, brain.role == TacticalRole.HEAVY ? 4 : 2);
                brain.nextShotTick = tickNow + (brain.role == TacticalRole.HEAVY ? 10 : 18);
            }
            return;
        }

        // Normal LOD Cover AI state machine: SEEK_COVER -> CROUCH_DR -> STAND_BURST -> CROUCH_RELOAD
        IGunOperator op = IGunOperator.fromLivingEntity(npc);
        if (op != null && op.getSynReloadState() != null && op.getSynReloadState().getStateType() != null && op.getSynReloadState().getStateType().isReloading()) {
            brain.state = CoverState.CROUCH_RELOAD;
            setNpcCrouch(npc, true);
            return;
        }

        // Actively advance / flank into line-of-sight or effective firing range so units never stall behind walls
        double engageRange = (brain.role == TacticalRole.MARKSMAN) ? 38.0 : 24.0;
        if (!hasLos || dist > engageRange) {
            brain.state = CoverState.SEEK_COVER;
            brain.coverPos = null;
            setNpcCrouch(npc, false);
            if (!npc.getNavigation().isInProgress() || (tickNow % 12 == 0)) {
                npc.getNavigation().moveTo(target, 1.12);
            }
            return;
        }

        if (brain.state == CoverState.PATROL || (brain.coverPos == null && tickNow >= brain.coverSearchCdTick)) {
            brain.coverSearchCdTick = tickNow + 60;
            brain.coverPos = findNearbyCoverPos(level, npc.blockPosition(), target.blockPosition(), 10);
            if (brain.coverPos != null && brain.coverPos.distSqr(npc.blockPosition()) > 4.0) {
                brain.state = CoverState.SEEK_COVER;
                brain.stateUntilTick = tickNow + 60;
                setNpcCrouch(npc, false);
                npc.getNavigation().moveTo(brain.coverPos.getX() + 0.5, brain.coverPos.getY(), brain.coverPos.getZ() + 0.5, 1.10);
                return;
            }
            brain.state = CoverState.CROUCH_DR;
            brain.stateUntilTick = tickNow + 24;
        }

        if (brain.state == CoverState.SEEK_COVER) {
            if (brain.coverPos == null || brain.coverPos.distSqr(npc.blockPosition()) <= 4.0 || tickNow >= brain.stateUntilTick) {
                brain.state = CoverState.CROUCH_DR;
                brain.stateUntilTick = tickNow + 24;
                npc.getNavigation().stop();
            }
            return;
        }

        if (brain.state == CoverState.CROUCH_DR) {
            setNpcCrouch(npc, true);
            npc.addEffect(new MobEffectInstance(MobEffects.DAMAGE_RESISTANCE, 30, 1, true, false));
            if (tickNow >= brain.stateUntilTick) {
                brain.state = CoverState.STAND_BURST;
                brain.burstShotsLeft = (brain.role == TacticalRole.HEAVY) ? 8 : ((brain.role == TacticalRole.MARKSMAN) ? 1 : 4);
                brain.stateUntilTick = tickNow + 36;
                setNpcCrouch(npc, false);
            }
            return;
        }

        if (brain.state == CoverState.STAND_BURST) {
            setNpcCrouch(npc, false);
            if (hasLos && brain.burstShotsLeft > 0 && tickNow >= brain.nextShotTick) {
                boolean fired = fireTaCZBurst(level, npc, brain, target, 1);
                if (fired) {
                    brain.burstShotsLeft--;
                    brain.nextShotTick = tickNow + (brain.role == TacticalRole.HEAVY ? 3 : 5);
                } else {
                    brain.burstShotsLeft = 0;
                }
            }
            if (brain.burstShotsLeft <= 0 || tickNow >= brain.stateUntilTick) {
                brain.state = CoverState.CROUCH_DR;
                brain.stateUntilTick = tickNow + 26;
                setNpcCrouch(npc, true);
            }
        }
    }

    private static boolean fireTaCZBurst(ServerLevel level, PathfinderMob npc, NpcBrainState brain, LivingEntity target, int rounds) {
        ItemStack gunStack = npc.getMainHandItem();
        IGun iGun = IGun.getIGunOrNull(gunStack);
        if (iGun == null) {
            ensureTacticalLoadout(npc);
            gunStack = npc.getMainHandItem();
            iGun = IGun.getIGunOrNull(gunStack);
            if (iGun == null) return false;
        }
        IGunOperator op = IGunOperator.fromLivingEntity(npc);
        if (op == null) return false;

        int curAmmo = iGun.getCurrentAmmoCount(gunStack);
        if (curAmmo <= 0 && !iGun.hasBulletInBarrel(gunStack)) {
            iGun.setCurrentAmmoCount(gunStack, brain.role.magSize);
            iGun.setBulletInBarrel(gunStack, true);
            op.reload();
            brain.state = CoverState.CROUCH_RELOAD;
            return false;
        }

        Vec3 eye = npc.getEyePosition();
        Vec3 tgtCenter = target.position().add(0.0, target.getBbHeight() * 0.55, 0.0);
        Vec3 delta = tgtCenter.subtract(eye);
        double horiz = Math.sqrt(delta.x * delta.x + delta.z * delta.z);
        float yaw = (float) (Math.atan2(delta.z, delta.x) * (180.0 / Math.PI)) - 90.0f;
        float pitch = (float) -(Math.atan2(delta.y, Math.max(0.001, horiz)) * (180.0 / Math.PI));

        npc.setYRot(yaw);
        npc.setYHeadRot(yaw);
        npc.setXRot(pitch);

        boolean anySuccess = false;
        for (int r = 0; r < rounds; r++) {
            op.aim(true);
            if (brain.role == TacticalRole.HEAVY) {
                op.nextBulletIsTracer(0);
            }
            ShootResult res = op.shoot(() -> pitch, () -> yaw);
            if (res == ShootResult.NOT_DRAW || res == ShootResult.UNKNOWN_FAIL) {
                op.initialData();
                final ItemStack drawStack = gunStack;
                op.draw(() -> drawStack);
                res = op.shoot(() -> pitch, () -> yaw);
            }
            if (res == ShootResult.NO_AMMO) {
                iGun.setCurrentAmmoCount(gunStack, brain.role.magSize);
                iGun.setBulletInBarrel(gunStack, true);
                op.reload();
                brain.state = CoverState.CROUCH_RELOAD;
                break;
            }
            if (res == ShootResult.SUCCESS) {
                anySuccess = true;
                if (brain.role == TacticalRole.HEAVY) {
                    spawnSuppressiveTracer(level, eye, tgtCenter);
                    if (npc.distanceTo(target) <= 45.0) {
                        target.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 30, 0, true, false));
                    }
                }
            } else if (res == ShootResult.NEED_BOLT) {
                op.bolt();
            }
        }
        return anySuccess;
    }

    private static void throwRealHandGrenade(ServerLevel level, PathfinderMob npc, double tx, double ty, double tz) {
        try {
            HandGrenadeEntity gren = new HandGrenadeEntity(npc, level);
            Vec3 start = npc.getEyePosition();
            gren.setPos(start.x, start.y, start.z);
            double dx = tx - start.x;
            double dy = (ty - start.y) + 0.15 * Math.hypot(dx, tz - start.z);
            double dz = tz - start.z;
            gren.shoot(dx, dy, dz, 1.15f, 2.5f);
            gren.setExplosionDestroy(false);
            level.addFreshEntity(gren);
            level.playSound(null, npc.blockPosition(), SoundEvents.SNOWBALL_THROW, SoundSource.NEUTRAL, 0.9f, 0.85f);
        } catch (Throwable ignored) {
        }
    }

    private static void fireRealRpgRocket(ServerLevel level, PathfinderMob npc, LivingEntity target) {
        try {
            RpgRocketStandardEntity rocket = new RpgRocketStandardEntity(ModEntities.RPG_ROCKET_STANDARD.get(), level);
            rocket.setOwner(npc);
            Vec3 start = npc.getEyePosition().add(npc.getLookAngle().scale(0.8));
            rocket.setPos(start.x, start.y, start.z);
            rocket.setDamage(48.0f);
            rocket.setExplosionDamage(58.0f);
            rocket.setExplosionRadius(3.5f);
            rocket.setExplosionDestroy(false);
            Vec3 aim = target.position().add(0.0, target.getBbHeight() * 0.5, 0.0).subtract(start);
            rocket.shoot(aim.x, aim.y, aim.z, 2.35f, 1.2f);
            level.addFreshEntity(rocket);
            level.playSound(null, npc.blockPosition(), SoundEvents.FIREWORK_ROCKET_LAUNCH, SoundSource.HOSTILE, 1.2f, 0.7f);
        } catch (Throwable ignored) {
        }
    }

    private static void throwRealSmokeGrenade(ServerLevel level, PathfinderMob npc, double tx, double ty, double tz) {
        try {
            M18SmokeGrenadeEntity smoke = new M18SmokeGrenadeEntity(npc, level, 80);
            Vec3 start = npc.getEyePosition();
            smoke.setPos(start.x, start.y, start.z);
            smoke.shoot(tx - start.x, ty - start.y + 1.2, tz - start.z, 0.9f, 2.0f);
            level.addFreshEntity(smoke);
        } catch (Throwable ignored) {
        }
    }

    private static boolean tickCombatMedic(ServerLevel level, PathfinderMob medic, NpcBrainState brain, List<ServerPlayer> players, int tickNow) {
        // Priority 1: Downed bleeding player within 28m
        ServerPlayer downedTarget = null;
        double bestDistSq = 28.0 * 28.0;
        for (int i = 0; i < players.size(); i++) {
            ServerPlayer pl = players.get(i);
            if (pl == null || !pl.isAlive() || pl.isSpectator()) continue;
            if (StarfallBackpackBridge.isPlayerBleeding(pl)) {
                double d2 = medic.distanceToSqr(pl);
                if (d2 < bestDistSq) {
                    bestDistSq = d2;
                    downedTarget = pl;
                }
            }
        }
        if (downedTarget != null) {
            if (bestDistSq > (3.2 * 3.2)) {
                medic.getNavigation().moveTo(downedTarget, 1.15);
                if (tickNow >= brain.nextSmokeTick) {
                    brain.nextSmokeTick = tickNow + 200;
                    throwRealSmokeGrenade(level, medic, downedTarget.getX(), downedTarget.getY(), downedTarget.getZ());
                    emitSquadCallout(level, medic, brain.squadId, "medic_revive", "投放煙霧彈掩護，前往救援倒地隊友！", 60, tickNow);
                }
                return true;
            }
            medic.getNavigation().stop();
            brain.state = CoverState.REVIVING;
            setNpcCrouch(medic, true);
            Object bObj = null;
            try {
                bObj = PlayerReviveServer.getBleeding(downedTarget);
            } catch (Throwable ignored) {
            }
            if (bObj instanceof IStarfallBleeding bleeding) {
                boolean revived = bleeding.starfall$aiMedicReviveStep(downedTarget, 2.0f);
                level.sendParticles(ParticleTypes.HEART, downedTarget.getX(), downedTarget.getY() + 1.1, downedTarget.getZ(), 2, 0.25, 0.25, 0.25, 0.02);
                emitSquadCallout(level, medic, brain.squadId, "medic_revive",
                        revived ? "隊友急救完成！" : "戰地醫護兵救援中...", 60, tickNow);
            }
            return true;
        }

        // Priority 2: Heal wounded nearby friendly defenders / players
        if (tickNow >= brain.nextHealTick) {
            brain.nextHealTick = tickNow + 50;
            AABB healBox = medic.getBoundingBox().inflate(10.0, 4.0, 10.0);
            List<LivingEntity> allies = level.getEntitiesOfClass(LivingEntity.class, healBox, Entity::isAlive);
            for (int i = 0; i < allies.size(); i++) {
                LivingEntity a = allies.get(i);
                if ((a instanceof Player || StarfallServerHotpaths.isFriendlyDefender(a)) && a.getHealth() < a.getMaxHealth() * 0.85f) {
                    a.heal(3.0f);
                    level.sendParticles(ParticleTypes.HAPPY_VILLAGER, a.getX(), a.getY() + 1.2, a.getZ(), 4, 0.3, 0.3, 0.3, 0.02);
                }
            }
        }
        return false;
    }

    private static void tickFriendlySapper(ServerLevel level, PathfinderMob sapper, CompoundTag sp) {
        AABB box = sapper.getBoundingBox().inflate(10.0, 4.0, 10.0);
        List<Entity> ents = level.getEntities(sapper, box, Entity::isAlive);
        for (int i = 0; i < ents.size(); i++) {
            Entity e = ents.get(i);
            if (e instanceof VehicleEntity) {
                if (StarfallServerHotpaths.repairAndChargeVehicle(e, 6.0f, 0.10f, false)) {
                    level.sendParticles(ParticleTypes.WAX_ON, e.getX(), e.getY() + 1.2, e.getZ(), 6, 0.5, 0.4, 0.5, 0.02);
                }
            }
        }
        // Repair broken sandbag gaps around friendly sapper
        BlockPos bp = sapper.blockPosition();
        BlockPos[] offsets = {bp.north(), bp.south(), bp.east(), bp.west()};
        Block sandbag = BuiltInRegistries.BLOCK.get(ResourceLocation.parse("superbwarfare:sandbag"));
        if (sandbag != Blocks.AIR) {
            for (BlockPos p : offsets) {
                if (level.getBlockState(p).isAir() && !level.getBlockState(p.below()).isAir()) {
                    BlockPos below = p.below();
                    ResourceLocation bKey = BuiltInRegistries.BLOCK.getKey(level.getBlockState(below).getBlock());
                    if (bKey != null && (bKey.toString().contains("concrete") || bKey.toString().contains("deepslate"))) {
                        if (level.random.nextInt(10) == 0) {
                            level.setBlock(p, sandbag.defaultBlockState(), 3);
                            break;
                        }
                    }
                }
            }
        }
    }

    private static void tickEnemyBreacherRam(ServerLevel level, PathfinderMob breacher, CompoundTag sp) {
        BlockPos bp = breacher.blockPosition();
        Vec3 look = breacher.getLookAngle();
        BlockPos front = BlockPos.containing(bp.getX() + 0.5 + look.x * 1.4, bp.getY() + 0.5, bp.getZ() + 0.5 + look.z * 1.4);
        BlockPos[] targets = {front, front.above()};
        int cx = sp.getInt("sb_core_x");
        int cz = sp.getInt("sb_core_z");
        for (BlockPos tp : targets) {
            if (Math.abs(tp.getX() - cx) <= 10 && Math.abs(tp.getZ() - cz) <= 10) continue;
            BlockState st = level.getBlockState(tp);
            if (st.isAir()) continue;
            ResourceLocation bKey = BuiltInRegistries.BLOCK.getKey(st.getBlock());
            String bid = bKey == null ? "" : bKey.toString();
            if (bid.contains("sandbag") || bid.contains("barbed_wire") || bid.contains("hesco") || bid.contains("fence") || bid.contains("door")) {
                level.destroyBlock(tp, false, breacher);
                level.playSound(null, tp, SoundEvents.ZOMBIE_BREAK_WOODEN_DOOR, SoundSource.HOSTILE, 0.8f, 0.85f);
                break;
            }
        }
    }

    private static void triggerEnemySpotterMortar(ServerLevel level, CompoundTag sp, PathfinderMob spotter, LivingEntity target) {
        double ix = target.getX();
        double iy = target.getY();
        double iz = target.getZ();
        level.sendParticles(ParticleTypes.FLAME, ix, iy + 0.25, iz, 14, 1.5, 0.1, 1.5, 0.02);
        level.playSound(null, target.blockPosition(), SoundEvents.TNT_PRIMED, SoundSource.HOSTILE, 1.1f, 0.9f);
        MinecraftServer srv = level.getServer();
        if (srv != null) {
            srv.getPlayerList().broadcastSystemMessage(Component.literal("§c[敵軍觀測砲擊] §f敵方偵察兵已標定目標 (" + Math.round(ix) + ", " + Math.round(iz) + ")，迫砲彈即將著陸！"), false);
        }
        // Delayed mortar impact (+50 ticks) without block griefing or 0-tick synchronous damage
        if (srv != null) {
            int impactDelay = 50;
            BlockPos impactPos = BlockPos.containing(ix, iy, iz);
            level.sendParticles(ParticleTypes.CAMPFIRE_COSY_SMOKE, ix, iy + 1.0, iz, 10, 0.5, 0.5, 0.5, 0.02);
            synchronized (PENDING_MORTARS) {
                PENDING_MORTARS.add(new PendingSpotterMortar(level, srv.getTickCount() + impactDelay, spotter.getUUID(), ix, iy, iz, impactPos));
            }
        }
    }

    private static void tickPendingSpotterMortars(MinecraftServer srv, ServerLevel overworld, CompoundTag sp, int tickNow) {
        List<PendingSpotterMortar> due = null;
        synchronized (PENDING_MORTARS) {
            if (PENDING_MORTARS.isEmpty()) return;
            for (int i = PENDING_MORTARS.size() - 1; i >= 0; i--) {
                PendingSpotterMortar m = PENDING_MORTARS.get(i);
                if (m.level() != overworld || (tickNow - m.impactTick()) > 80) {
                    PENDING_MORTARS.remove(i);
                    continue;
                }
                if (tickNow >= m.impactTick()) {
                    PENDING_MORTARS.remove(i);
                    if (due == null) due = new ArrayList<>(2);
                    due.add(m);
                } else if (tickNow % 5 == 0) {
                    overworld.sendParticles(ParticleTypes.FLAME, m.ix(), m.iy() + 0.25, m.iz(), 6, 1.2, 0.1, 1.2, 0.01);
                }
            }
        }
        if (due == null) return;
        for (int i = 0; i < due.size(); i++) {
            PendingSpotterMortar m = due.get(i);
            overworld.sendParticles(ParticleTypes.EXPLOSION_EMITTER, m.ix(), m.iy() + 0.5, m.iz(), 1, 0.2, 0.2, 0.2, 0.0);
            overworld.playSound(null, m.impactPos(), SoundEvents.GENERIC_EXPLODE.value(), SoundSource.HOSTILE, 1.2f, 0.85f);
            Entity spotter = overworld.getEntity(m.spotterId());
            AABB blastBox = new AABB(m.ix() - 3.5, m.iy() - 2.0, m.iz() - 3.5, m.ix() + 3.5, m.iy() + 3.0, m.iz() + 3.5);
            List<LivingEntity> hit = overworld.getEntitiesOfClass(LivingEntity.class, blastBox, Entity::isAlive);
            for (int hi = 0; hi < hit.size(); hi++) {
                LivingEntity le = hit.get(hi);
                if (!StarfallServerHotpaths.isHostileEnemy(le)) {
                    le.hurt(overworld.damageSources().explosion(spotter, spotter), 6.0f);
                }
            }
            sp.putInt("sb_last_enemy_mortar_x", m.impactPos().getX());
            sp.putInt("sb_last_enemy_mortar_z", m.impactPos().getZ());
            sp.putInt("sb_last_enemy_mortar_tick", tickNow);
        }
    }

    private static void handleTrenchEscape(ServerLevel level, PathfinderMob npc, NpcBrainState brain, int tickNow) {
        double moved = Math.hypot(npc.getX() - brain.lastMoveX, npc.getZ() - brain.lastMoveZ);
        if (moved > 0.25) {
            brain.lastMoveX = npc.getX();
            brain.lastMoveZ = npc.getZ();
            brain.stuckTicks = 0;
            return;
        }
        if (npc.getNavigation().isInProgress()) {
            brain.stuckTicks += 2;
        }
        if (brain.stuckTicks >= 40) {
            brain.stuckTicks = 0;
            BlockPos bp = npc.blockPosition();
            // Detect 2-3 block trench walls around NPC and jump/step out to nearest higher open rim
            BlockPos bestRim = null;
            for (int dy = 1; dy <= 3 && bestRim == null; dy++) {
                for (int r = 1; r <= 3 && bestRim == null; r++) {
                    BlockPos[] cands = {bp.offset(r, dy, 0), bp.offset(-r, dy, 0), bp.offset(0, dy, r), bp.offset(0, dy, -r)};
                    for (BlockPos c : cands) {
                        if (!level.getBlockState(c.below()).isAir() && level.getBlockState(c).isAir() && level.getBlockState(c.above()).isAir()) {
                            bestRim = c;
                            break;
                        }
                    }
                }
            }
            if (bestRim != null) {
                npc.setPos(bestRim.getX() + 0.5, bestRim.getY() + 0.1, bestRim.getZ() + 0.5);
                npc.resetFallDistance();
            } else if (npc.onGround()) {
                npc.setDeltaMovement(npc.getDeltaMovement().x, 0.45, npc.getDeltaMovement().z);
            }
        }
    }

    private static void runPatrolBehavior(
            ServerLevel level,
            CompoundTag sp,
            PathfinderMob npc,
            NpcBrainState brain,
            PatrolWaypoints waypoints,
            List<BlockPos> sallyPorts,
            List<BlockPos> gateCenters,
            int tickNow
    ) {
        if (waypoints == null) return;
        boolean isEnemy = "enemy".equals(brain.faction);
        List<BlockPos> route = isEnemy ? null : waypoints.hq;
        if (isEnemy || npc.getTags().contains("sb_cap_defender") || npc.getTags().contains("sb_lane_friendly")) {
            // Check nearest outpost waypoint list if available
            double bestD2 = Double.MAX_VALUE;
            for (List<BlockPos> opWps : waypoints.outposts.values()) {
                if (opWps.isEmpty()) continue;
                double d2 = npc.blockPosition().distSqr(opWps.get(0));
                if (d2 < bestD2 && d2 < (48.0 * 48.0)) {
                    bestD2 = d2;
                    route = opWps;
                }
            }
        }
        if ((route == null || route.isEmpty()) && brain.homePos != null) {
            BlockPos h = brain.homePos;
            route = List.of(
                    h.offset(6, 0, 0),
                    h.offset(0, 0, 6),
                    h.offset(-6, 0, 0),
                    h.offset(0, 0, -6)
            );
        }
        if (route == null || route.isEmpty()) return;

        BlockPos next = route.get(brain.wpIndex % route.size());
        // Gate exclusion discipline: patrol units stay >= 8m clear of main gates unless using sally port egress
        if (!isEnemy) {
            for (int gi = 0; gi < gateCenters.size(); gi++) {
                BlockPos gate = gateCenters.get(gi);
                if (next.distSqr(gate) < (8.0 * 8.0) && !isNearAny(next, sallyPorts, 6.0)) {
                    brain.wpIndex = (brain.wpIndex + 1) % route.size();
                    next = route.get(brain.wpIndex);
                    break;
                }
            }
        }
        if (npc.blockPosition().distSqr(next) <= 9.0) {
            brain.wpIndex = (brain.wpIndex + 1) % route.size();
            next = route.get(brain.wpIndex);
        } else if (npc.getNavigation().isInProgress() && (tickNow % 10 != 0)) {
            return;
        }
        brain.state = CoverState.PATROL;
        npc.getNavigation().moveTo(next.getX() + 0.5, next.getY(), next.getZ() + 0.5, 0.95);
    }

    private static LivingEntity acquireTacticalTarget(ServerLevel level, PathfinderMob npc, NpcBrainState brain, boolean isFog) {
        boolean isEnemy = "enemy".equals(brain.faction);
        double maxRange = (brain.role == TacticalRole.MARKSMAN) ? 56.0 : (npc.getTags().contains("sb_cap_defender") ? 48.0 : 40.0);
        if (isFog) {
            maxRange *= 0.5; // Weather x AI: Dense Fog halves sight range
        }

        LivingEntity cur = npc.getTarget();
        if (cur != null && cur.isAlive()) {
            double maxRangeWithSpot = (isFog && SPOTTED_ENTITIES.containsKey(cur.getId())) ? maxRange * 1.8 : maxRange;
            if (npc.distanceTo(cur) <= maxRangeWithSpot && isValidOpponent(npc, cur, isEnemy)) {
                return cur;
            }
            npc.setTarget(null);
        }

        double scanR = isFog ? Math.max(maxRange, 32.0) : maxRange;
        AABB box = npc.getBoundingBox().inflate(scanR, 14.0, scanR);
        List<LivingEntity> cands = level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive);
        LivingEntity best = null;
        double bestScore = Double.MAX_VALUE;
        for (int i = 0; i < cands.size(); i++) {
            LivingEntity cand = cands.get(i);
            if (!isValidOpponent(npc, cand, isEnemy)) continue;
            double d = npc.distanceTo(cand);
            boolean spotted = SPOTTED_ENTITIES.containsKey(cand.getId()) || isHoldingFlare(cand);
            double effRange = (isFog && !spotted) ? maxRange : (isFog ? maxRange * 1.8 : maxRange);
            if (d > effRange) continue;
            double score = d;
            if (brain.role == TacticalRole.AT && isArmoredOrTurretTarget(cand)) {
                score *= 0.45;
            }
            if (score < bestScore) {
                bestScore = score;
                best = cand;
            }
        }
        if (best != null) {
            npc.setTarget(best);
        }
        return best;
    }

    private static boolean isValidOpponent(PathfinderMob self, LivingEntity cand, boolean selfIsEnemy) {
        if (cand == null || cand == self || !cand.isAlive()) return false;
        if (cand instanceof Player pl && (pl.isSpectator() || pl.isCreative())) return false;
        if (selfIsEnemy) {
            return (cand instanceof Player) || StarfallServerHotpaths.isFriendlyDefender(cand);
        } else {
            return StarfallServerHotpaths.isHostileEnemy(cand) && !StarfallServerHotpaths.isFriendlyDefender(cand);
        }
    }

    private static void clearEnemyEasyNpcProtection(PathfinderMob mob) {
        if (mob == null) return;
        mob.setInvulnerable(false);
        try {
            java.lang.reflect.Method mData = mob.getClass().getMethod("getEasyNPCEntityData");
            Object data = mData.invoke(mob);
            if (data != null) {
                try {
                    java.lang.reflect.Method mAttr = data.getClass().getMethod("getEntityAttributes");
                    Object attrs = mAttr.invoke(data);
                    if (attrs != null) {
                        java.lang.reflect.Method mCombat = attrs.getClass().getMethod("getCombatAttributes");
                        Object combat = mCombat.invoke(attrs);
                        if (combat != null) {
                            for (java.lang.reflect.Method cm : combat.getClass().getMethods()) {
                                if (cm.getParameterCount() == 1 && cm.getParameterTypes()[0] == boolean.class) {
                                    String mn = cm.getName();
                                    if ("setInvulnerable".equals(mn)) cm.invoke(combat, false);
                                    else if ("setAttackableByPlayers".equals(mn) || "setAttackableByMonsters".equals(mn)) cm.invoke(combat, true);
                                }
                            }
                        }
                    }
                } catch (Throwable ignored) {}
                try {
                    java.lang.reflect.Method mAct = data.getClass().getMethod("getActionEventSet");
                    Object actSet = mAct.invoke(data);
                    if (actSet != null) {
                        for (java.lang.reflect.Method am : actSet.getClass().getMethods()) {
                            if ("clear".equals(am.getName()) && am.getParameterCount() == 0) {
                                am.invoke(actSet);
                            }
                        }
                    }
                } catch (Throwable ignored) {}
            }
        } catch (Throwable ignored) {}
    }

    public static void ensureTacticalLoadout(PathfinderMob mob) {
        if (mob == null) return;
        if (StarfallServerHotpaths.hasAnyTag(mob, StarfallServerHotpaths.ENEMY_FACTION_TAGS)) {
            clearEnemyEasyNpcProtection(mob);
        }
        TacticalRole role = resolveRole(mob);
        mob.addTag("sb_role_" + role.id);
        ItemStack held = mob.getMainHandItem();
        if (IGun.getIGunOrNull(held) == null) {
            try {
                ItemStack gun = GunItemBuilder.create()
                        .setId(ResourceLocation.parse(role.gunId))
                        .setFireMode(role.fireMode)
                        .setAmmoCount(role.magSize)
                        .setAmmoInBarrel(true)
                        .setCount(1)
                        .build(mob.level().registryAccess());
                if (!gun.isEmpty()) {
                    mob.setItemSlot(EquipmentSlot.MAINHAND, gun);
                    mob.setDropChance(EquipmentSlot.MAINHAND, 0.0f);
                }
            } catch (Throwable ignored) {
            }
        }
        IGunOperator op = IGunOperator.fromLivingEntity(mob);
        if (op != null) {
            try {
                op.initialData();
                final ItemStack drawStack = mob.getMainHandItem();
                if (!drawStack.isEmpty()) {
                    op.draw(() -> drawStack);
                }
            } catch (Throwable ignored) {
            }
        }
        AttributeInstance follow = mob.getAttribute(Attributes.FOLLOW_RANGE);
        if (follow != null && follow.getBaseValue() < 48.0) {
            follow.setBaseValue(52.0);
        }
        clampHumanoidMovementSpeed(mob);
    }

    private static void clampHumanoidMovementSpeed(PathfinderMob mob) {
        if (mob == null) return;
        AttributeInstance spd = mob.getAttribute(Attributes.MOVEMENT_SPEED);
        if (spd == null) return;
        TacticalRole role = resolveRole(mob);
        double targetSpd = (role == TacticalRole.HEAVY) ? 0.235 : ((role == TacticalRole.BREACHER || role == TacticalRole.MEDIC) ? 0.265 : 0.25);
        double cur = spd.getBaseValue();
        if (cur < 0.21 || cur > 0.28) {
            spd.setBaseValue(targetSpd);
        }
    }

    private static NpcBrainState getOrCreateBrain(PathfinderMob npc, int tickNow) {
        return BRAIN_MAP.computeIfAbsent(npc.getUUID(), id -> {
            NpcBrainState b = new NpcBrainState();
            b.role = resolveRole(npc);
            b.faction = StarfallServerHotpaths.hasAnyTag(npc, StarfallServerHotpaths.ENEMY_FACTION_TAGS) ? "enemy" : "ally";
            b.squadId = resolveSquadId(npc, b.faction);
            b.homePos = npc.blockPosition();
            b.spawnTick = tickNow;
            b.lastCombatTick = tickNow;
            b.lastMoveX = npc.getX();
            b.lastMoveZ = npc.getZ();
            return b;
        });
    }

    private static TacticalRole resolveRole(PathfinderMob mob) {
        Set<String> tags = mob.getTags();
        if (tags.contains(TAG_ROLE_HEAVY)) return TacticalRole.HEAVY;
        if (tags.contains(TAG_ROLE_AT)) return TacticalRole.AT;
        if (tags.contains(TAG_ROLE_MEDIC)) return TacticalRole.MEDIC;
        if (tags.contains(TAG_ROLE_MARKSMAN) || tags.contains("sb_role_crossbowman")) return TacticalRole.MARKSMAN;
        if (tags.contains(TAG_ROLE_SAPPER)) return TacticalRole.SAPPER;
        if (tags.contains(TAG_ROLE_BREACHER)) return TacticalRole.BREACHER;
        return TacticalRole.RIFLEMAN;
    }

    private static String resolveSquadId(PathfinderMob mob, String faction) {
        for (String tag : mob.getTags()) {
            if (tag.startsWith("sb_squad_")) return tag;
            if (tag.startsWith("sb_lane_id_")) return faction + "_" + tag;
        }
        return faction + "_core";
    }

    private static boolean isTacticalCandidate(PathfinderMob mob) {
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(mob.getType());
        if (key == null) return false;
        String eid = key.toString();
        if (!"easy_npc:humanoid".equals(eid) && !"easy_npc:humanoid_slim".equals(eid)) return false;
        Set<String> tags = mob.getTags();
        if (tags.contains("sb_convoy_unit") || tags.contains("sb_convoy_driver")) return false;
        return tags.contains(TAG_TACTICAL_AI)
                || tags.contains("sb_lane_friendly")
                || tags.contains("sb_lane_enemy")
                || tags.contains("sb_cap_defender")
                || tags.contains("sb_base_guard");
    }

    private static void syncNpcVisual(ServerLevel level, PathfinderMob npc, NpcBrainState brain, int tickNow) {
        if ((tickNow - brain.lastVisualSyncTick) < 4 && brain.grenadeWarnTicksLeft == 0 && brain.laserLockTicksLeft == 0) {
            return;
        }
        brain.lastVisualSyncTick = tickNow;
        String carriedId = "minecraft:air";
        ItemStack main = npc.getMainHandItem();
        if (!main.isEmpty()) {
            IGun ig = IGun.getIGunOrNull(main);
            if (ig != null) {
                ResourceLocation gunId = ig.getGunId(main);
                if (gunId != null) carriedId = gunId.toString();
            } else {
                ResourceLocation itKey = BuiltInRegistries.ITEM.getKey(main.getItem());
                if (itKey != null) carriedId = itKey.toString();
            }
        }
        StarfallHoloNetwork.broadcastNpcVisualState(
                level,
                npc.getId(),
                brain.state.poseId,
                brain.role.id,
                brain.faction,
                carriedId,
                brain.laserLockTicksLeft > 0,
                brain.laserX, brain.laserY, brain.laserZ,
                brain.grenadeWarnTicksLeft > 0,
                brain.grenadeTargetX, brain.grenadeTargetY, brain.grenadeTargetZ,
                brain.grenadeWarnTicksLeft
        );
    }

    private static void emitSquadCallout(
            ServerLevel level,
            PathfinderMob npc,
            String squadId,
            String eventType,
            String shortText,
            int ttlTicks,
            int tickNow
    ) {
        if (!ALLOWED_CALLOUT_TYPES.contains(eventType)) return;
        SquadTracker sq = SQUAD_MAP.computeIfAbsent(squadId, k -> new SquadTracker());
        if ((tickNow - sq.lastCalloutTick) < SQUAD_CALLOUT_COOLDOWN_TICKS) return;
        sq.lastCalloutTick = tickNow;
        StarfallHoloNetwork.broadcastNpcCallout(level, npc.getId(), squadId, eventType, shortText, ttlTicks);
    }

    private static void scanRadarsAndDrones(MinecraftServer srv, ServerLevel level, CompoundTag sp, int tickNow) {
        int radarTier = Math.max(0, sp.getInt("sb_radar_tier"));
        int cx = sp.getInt("sb_core_x");
        int cy = sp.getInt("sb_core_y");
        int cz = sp.getInt("sb_core_z");
        if (radarTier >= 1) {
            double r = 64.0 + radarTier * 28.0;
            AABB box = new AABB(cx - r, cy - 24, cz - r, cx + r, cy + 48, cz + r);
            List<LivingEntity> mobs = level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive);
            for (int i = 0; i < mobs.size(); i++) {
                LivingEntity m = mobs.get(i);
                if (StarfallServerHotpaths.isHostileEnemy(m) && !StarfallServerHotpaths.isFriendlyDefender(m)) {
                    markEntitySpotted(m.getId(), 40, 1);
                }
            }
        }
        // Combat/Recon drone entities spot nearby hostiles
        List<ServerPlayer> pls = level.players();
        for (int pi = 0; pi < pls.size(); pi++) {
            ServerPlayer pl = pls.get(pi);
            if (pl == null) continue;
            AABB pBox = pl.getBoundingBox().inflate(72.0, 32.0, 72.0);
            List<Entity> drones = level.getEntities(pl, pBox, e -> e.isAlive() && (e.getTags().contains("sb_recon_drone") || e.getTags().contains("sb_combat_drone")));
            for (int di = 0; di < drones.size(); di++) {
                Entity dr = drones.get(di);
                AABB scan = dr.getBoundingBox().inflate(32.0, 16.0, 32.0);
                List<LivingEntity> nearHostiles = level.getEntitiesOfClass(LivingEntity.class, scan, Entity::isAlive);
                for (int hi = 0; hi < nearHostiles.size(); hi++) {
                    LivingEntity h = nearHostiles.get(hi);
                    if (StarfallServerHotpaths.isHostileEnemy(h) && !StarfallServerHotpaths.isFriendlyDefender(h)) {
                        markEntitySpotted(h.getId(), 50, 2);
                    }
                }
            }
        }
    }

    private static void pruneExpiredSpots(int tickNow) {
        SPOTTED_ENTITIES.entrySet().removeIf(e -> tickNow >= e.getValue().expireTick());
    }

    private static void broadcastSpottedSnapshot(MinecraftServer srv, ServerLevel level) {
        if (srv == null || level == null) return;
        List<Integer> ids = new ArrayList<>(SPOTTED_ENTITIES.keySet());
        List<ServerPlayer> pls = level.players();
        for (int i = 0; i < pls.size(); i++) {
            ServerPlayer sp = pls.get(i);
            if (sp != null && !sp.isRemoved()) {
                StarfallHoloNetwork.sendSpottedEntities(sp, ids);
            }
        }
    }

    private static BlockPos findNearbyCoverPos(ServerLevel level, BlockPos origin, BlockPos threatPos, int radius) {
        Vec3 away = Vec3.atCenterOf(origin).subtract(Vec3.atCenterOf(threatPos)).normalize();
        BlockPos best = null;
        double bestScore = -1e9;
        for (int dx = -radius; dx <= radius; dx += 2) {
            for (int dz = -radius; dz <= radius; dz += 2) {
                if (dx * dx + dz * dz > radius * radius) continue;
                for (int dy = -2; dy <= 2; dy++) {
                    BlockPos p = origin.offset(dx, dy, dz);
                    if (!level.getBlockState(p).isAir() || !level.getBlockState(p.above()).isAir() || level.getBlockState(p.below()).isAir()) {
                        continue;
                    }
                    // Check if a low cover block stands between p and threatPos
                    BlockPos shieldCheck = p.offset((int) Math.round(-away.x), 0, (int) Math.round(-away.z));
                    BlockState shieldState = level.getBlockState(shieldCheck);
                    if (shieldState.isAir()) continue;
                    ResourceLocation key = BuiltInRegistries.BLOCK.getKey(shieldState.getBlock());
                    String bid = key == null ? "" : key.toString();
                    double sc = 10.0 - Math.sqrt(dx * dx + dz * dz);
                    if (bid.contains("sandbag") || bid.contains("hesco") || bid.contains("brick") || bid.contains("concrete") || bid.contains("wall")) {
                        sc += 25.0;
                    }
                    if (sc > bestScore) {
                        bestScore = sc;
                        best = p;
                    }
                }
            }
        }
        return best;
    }

    private static BlockPos findNearestCanopyOrGatehouse(ServerLevel level, BlockPos origin, int radius) {
        BlockPos best = null;
        double bestD2 = Double.MAX_VALUE;
        for (int dx = -radius; dx <= radius; dx += 2) {
            for (int dz = -radius; dz <= radius; dz += 2) {
                BlockPos cand = origin.offset(dx, 0, dz);
                if (!level.canSeeSky(cand) && level.getBlockState(cand).isAir() && !level.getBlockState(cand.below()).isAir()) {
                    double d2 = cand.distSqr(origin);
                    if (d2 < bestD2) {
                        bestD2 = d2;
                        best = cand;
                    }
                }
            }
        }
        return best;
    }

    private static void spawnSuppressiveTracer(ServerLevel level, Vec3 from, Vec3 to) {
        DustParticleOptions tracer = new DustParticleOptions(new Vector3f(1.0f, 0.72f, 0.18f), 0.9f);
        Vec3 dir = to.subtract(from);
        double len = dir.length();
        if (len < 0.5) return;
        Vec3 step = dir.scale(1.0 / len);
        int samples = Math.min(10, Math.max(3, (int) (len / 4.0)));
        for (int i = 1; i <= samples; i++) {
            double dist = (len * i) / (samples + 1);
            Vec3 pt = from.add(step.scale(dist));
            level.sendParticles(tracer, pt.x, pt.y, pt.z, 1, 0.0, 0.0, 0.0, 0.0);
        }
    }

    private static boolean isWeaponSuppressed(Level level, ItemStack stack) {
        IGun ig = IGun.getIGunOrNull(stack);
        if (ig == null || level == null) return false;
        try {
            ResourceLocation muzzleId = ig.getAttachmentId(stack, AttachmentType.MUZZLE);
            if (muzzleId != null) {
                String path = muzzleId.getPath().toLowerCase();
                return path.contains("silencer") || path.contains("suppressor") || path.contains("muzzle_s");
            }
        } catch (Throwable ignored) {
        }
        return false;
    }

    private static boolean isHoldingFlare(LivingEntity ent) {
        ResourceLocation mainKey = BuiltInRegistries.ITEM.getKey(ent.getMainHandItem().getItem());
        return mainKey != null && mainKey.getPath().contains("flare");
    }

    private static boolean isArmoredOrTurretTarget(LivingEntity target) {
        if (((Entity) target) instanceof VehicleEntity) return true;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(target.getType());
        if (key == null) return false;
        String eid = key.toString();
        return eid.startsWith("tacz_turrets:") || eid.startsWith("superbwarfare:") || eid.equals("minecraft:iron_golem") || eid.equals("minecraft:ravager");
    }

    private static void setNpcCrouch(PathfinderMob npc, boolean crouch) {
        if (crouch) {
            if (npc.getPose() != Pose.CROUCHING) npc.setPose(Pose.CROUCHING);
            npc.setShiftKeyDown(true);
        } else {
            if (npc.getPose() == Pose.CROUCHING) npc.setPose(Pose.STANDING);
            npc.setShiftKeyDown(false);
        }
    }

    private static Entity resolveAttacker(DamageSource src) {
        Entity att = src.getEntity();
        if (att == null && src.getDirectEntity() instanceof Projectile prj && prj.getOwner() != null) {
            att = prj.getOwner();
        }
        if (att == null) att = src.getDirectEntity();
        return att;
    }

    private static double nearestPlayerDistSq(Entity e, List<ServerPlayer> players) {
        double best = Double.MAX_VALUE;
        for (int i = 0; i < players.size(); i++) {
            ServerPlayer p = players.get(i);
            if (p != null && !p.isSpectator()) {
                double d2 = e.distanceToSqr(p);
                if (d2 < best) best = d2;
            }
        }
        return best;
    }

    private static boolean isNearAny(BlockPos p, List<BlockPos> list, double r) {
        double r2 = r * r;
        for (int i = 0; i < list.size(); i++) {
            if (p.distSqr(list.get(i)) <= r2) return true;
        }
        return false;
    }

    private static BlockPos computeRetreatDestination(CompoundTag sp, PathfinderMob npc, boolean isEnemy, List<BlockPos> sallyPorts) {
        int tx = isEnemy ? sp.getInt("sb_citadel_x") : sp.getInt("sb_core_x");
        int ty = isEnemy ? sp.getInt("sb_citadel_y") : sp.getInt("sb_core_y");
        int tz = isEnemy ? sp.getInt("sb_citadel_z") : sp.getInt("sb_core_z");
        if (!isEnemy && !sallyPorts.isEmpty()) {
            BlockPos nearestSp = null;
            double bestD2 = Double.MAX_VALUE;
            for (int i = 0; i < sallyPorts.size(); i++) {
                double d2 = npc.blockPosition().distSqr(sallyPorts.get(i));
                if (d2 < bestD2 && d2 > 25.0) {
                    bestD2 = d2;
                    nearestSp = sallyPorts.get(i);
                }
            }
            if (nearestSp != null && npc.distanceToSqr(tx, ty, tz) > 400.0) {
                return nearestSp;
            }
        }
        return new BlockPos(tx, ty, tz);
    }

    private static String resolveWeather(CompoundTag sp) {
        if (weatherOverride != null && !weatherOverride.isEmpty()) return weatherOverride;
        return sp.contains("sb_weather_state") ? sp.getString("sb_weather_state").toLowerCase() : "calm";
    }

    private record PatrolWaypoints(List<BlockPos> hq, Map<String, List<BlockPos>> outposts) {}

    private static PatrolWaypoints parsePatrolWaypoints(CompoundTag sp) {
        List<BlockPos> hq = new ArrayList<>();
        Map<String, List<BlockPos>> outposts = new HashMap<>();
        if (sp == null || !sp.contains("sb_patrol_waypoints_json")) {
            return new PatrolWaypoints(hq, outposts);
        }
        try {
            JsonObject root = JsonParser.parseString(sp.getString("sb_patrol_waypoints_json")).getAsJsonObject();
            if (root.has("hq") && root.get("hq").isJsonArray()) {
                readPosArray(root.getAsJsonArray("hq"), hq);
            }
            if (root.has("outposts") && root.get("outposts").isJsonObject()) {
                JsonObject opObj = root.getAsJsonObject("outposts");
                for (Map.Entry<String, JsonElement> entry : opObj.entrySet()) {
                    if (entry.getValue().isJsonArray()) {
                        List<BlockPos> list = new ArrayList<>();
                        readPosArray(entry.getValue().getAsJsonArray(), list);
                        outposts.put(entry.getKey(), list);
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        return new PatrolWaypoints(hq, outposts);
    }

    private static List<BlockPos> parseSallyPorts(CompoundTag sp) {
        List<BlockPos> list = new ArrayList<>();
        if (sp == null || !sp.contains("sb_sally_ports_json")) return list;
        try {
            JsonElement el = JsonParser.parseString(sp.getString("sb_sally_ports_json"));
            if (el.isJsonArray()) {
                readPosArray(el.getAsJsonArray(), list);
            } else if (el.isJsonObject()) {
                JsonObject obj = el.getAsJsonObject();
                for (Map.Entry<String, JsonElement> e : obj.entrySet()) {
                    if (e.getValue().isJsonObject()) {
                        JsonObject p = e.getValue().getAsJsonObject();
                        if (p.has("x") && p.has("y") && p.has("z")) {
                            list.add(new BlockPos(p.get("x").getAsInt(), p.get("y").getAsInt(), p.get("z").getAsInt()));
                        }
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        return list;
    }

    private static List<BlockPos> computeGateCenters(CompoundTag sp) {
        List<BlockPos> list = new ArrayList<>();
        if (sp != null && sp.contains("sb_base_gates_json")) {
            String rawGates = sp.getString("sb_base_gates_json");
            if (rawGates != null && !rawGates.isEmpty() && rawGates.charAt(0) == '[') {
                try {
                    JsonElement el = JsonParser.parseString(rawGates);
                    if (el.isJsonArray()) {
                        readPosArray(el.getAsJsonArray(), list);
                        if (!list.isEmpty()) {
                            return list;
                        }
                    }
                } catch (Throwable ignored) {
                }
            }
        }
        int cx = sp != null ? sp.getInt("sb_core_x") : 0;
        int cy = sp != null ? sp.getInt("sb_core_y") : 64;
        int cz = sp != null ? sp.getInt("sb_core_z") : 0;
        int r = (sp != null && sp.contains("sb_base_outer_r") && sp.getInt("sb_base_outer_r") >= 20)
                ? sp.getInt("sb_base_outer_r")
                : -1;
        if (r < 0) {
            int wlv = Math.max(1, Math.min(5, sp != null ? sp.getInt("sb_wall_lv") : 1));
            r = (wlv <= 2) ? 26 : (wlv == 3 ? 36 : (wlv == 4 ? 48 : 60));
        }
        list.add(new BlockPos(cx, cy, cz - r));
        list.add(new BlockPos(cx, cy, cz + r));
        list.add(new BlockPos(cx - r, cy, cz));
        list.add(new BlockPos(cx + r, cy, cz));
        return list;
    }

    private static void readPosArray(JsonArray arr, List<BlockPos> out) {
        for (int i = 0; i < arr.size(); i++) {
            JsonElement el = arr.get(i);
            if (el.isJsonObject()) {
                JsonObject obj = el.getAsJsonObject();
                if (obj.has("gx") && obj.has("gz")) {
                    int y = obj.has("gy") ? obj.get("gy").getAsInt() : (obj.has("y") ? obj.get("y").getAsInt() : 64);
                    out.add(new BlockPos(obj.get("gx").getAsInt(), y, obj.get("gz").getAsInt()));
                } else if (obj.has("x") && obj.has("z")) {
                    int y = obj.has("y") ? obj.get("y").getAsInt() : 64;
                    out.add(new BlockPos(obj.get("x").getAsInt(), y, obj.get("z").getAsInt()));
                }
            } else if (el.isJsonArray() && el.getAsJsonArray().size() >= 3) {
                JsonArray pa = el.getAsJsonArray();
                out.add(new BlockPos(pa.get(0).getAsInt(), pa.get(1).getAsInt(), pa.get(2).getAsInt()));
            }
        }
    }

    private static CompoundTag getServerPersistentData(MinecraftServer srv) {
        if (srv == null) return null;
        try {
            return StarfallWallPresets.getKubeJsPersistentData(srv);
        } catch (Throwable ignored) {
        }
        return null;
    }

    private static CompoundTag getEntityPersistentData(Entity ent) {
        try {
            var method = ent.getClass().getMethod("kjs$getPersistentData");
            Object res = method.invoke(ent);
            if (res instanceof CompoundTag tag) return tag;
        } catch (Throwable ignored) {
        }
        return ((IEntityExtension) (Object) ent).getPersistentData();
    }
}
