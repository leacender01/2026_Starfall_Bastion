package com.starfall.bridge;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.particles.DustParticleOptions;
import net.minecraft.core.particles.ParticleOptions;
import net.minecraft.core.particles.ParticleType;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.particles.SimpleParticleType;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.numbers.BlankFormat;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.ServerScoreboard;
import net.minecraft.server.bossevents.CustomBossEvent;
import net.minecraft.server.bossevents.CustomBossEvents;
import net.minecraft.server.level.ServerChunkCache;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.level.TicketType;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.BossEvent;
import net.minecraft.world.Container;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LightningBolt;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.goal.GoalSelector;
import net.minecraft.world.entity.ai.goal.WrappedGoal;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.scores.DisplaySlot;
import net.minecraft.world.scores.Objective;
import net.minecraft.world.scores.PlayerTeam;
import net.minecraft.world.scores.ScoreAccess;
import net.minecraft.world.scores.ScoreHolder;
import net.minecraft.world.scores.Team;
import net.minecraft.world.scores.criteria.ObjectiveCriteria;
import org.joml.Vector3f;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.WeakHashMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.locks.LockSupport;

/**
 * Compiled Java implementations of high-frequency KubeJS tick loops to minimize
 * Rhino JS overhead, repeated Java.loadClass lookups, and runCommandSilent dispatch.
 */
public final class StarfallServerHotpaths {
    private static final Set<String> PASSIVE_PREFIXES = Set.of(
            "tacz_turrets:",
            "recruits:",
            "easy_npc:"
    );

    private static final Set<String> NON_HOSTILE_IDS = Set.of(
            "minecraft:villager",
            "minecraft:iron_golem",
            "undead_revamp2:propball_1",
            "undead_revamp2:crackleball",
            "undead_revamp2:weakspot"
    );

    private static final Set<String> FLYING_IDS = Set.of(
            "minecraft:phantom",
            "minecraft:blaze",
            "minecraft:ghast",
            "minecraft:vex",
            "undead_revamp2:thespectre",
            "undead_revamp2:thesomnolence"
    );

    private static final Set<String> LIGHT_UNDEAD_SET = Set.of(
            "undead_revamp2:neocrorines",
            "undead_revamp2:thesmoker",
            "undead_revamp2:thehunter",
            "undead_revamp2:thespitter"
    );

    private static final Set<String> HEAVY_UNDEAD_SET = Set.of(
            "undead_revamp2:theheavy",
            "undead_revamp2:thehorrors",
            "undead_revamp2:thehorrorsdecoys",
            "undead_revamp2:bigsucker",
            "undead_revamp2:thebeartamer",
            "undead_revamp2:theimmortal",
            "undead_revamp2:invisiimmortal",
            "undead_revamp2:thepregnant",
            "undead_revamp2:slaveman",
            "undead_revamp2:thedungeon",
            "undead_revamp2:lechery",
            "undead_revamp2:invisilehcery"
    );

    private static final Set<String> EARLY_BLOCKED_IDS = Set.of(
            "minecraft:witch",
            "minecraft:enderman",
            "minecraft:pillager",
            "minecraft:vindicator",
            "minecraft:evoker",
            "minecraft:ravager"
    );

    private static final Set<String> CAP_EXCLUDED_TAGS = Set.of(
            "sb_apex_boss",
            "sb_citadel_aa",
            "sb_citadel_guard",
            "sb_citadel_boss",
            "sb_lane_enemy",
            "sb_cap_defender",
            "sb_contract_target",
            "sb_bm_sapper",
            "sb_forced_tri_wave"
    );

    private static final Set<String> PREP_PURGE_EXCLUDED_TAGS = Set.of(
            "sb_citadel_guard",
            "sb_citadel_boss",
            "sb_citadel_aa",
            "sb_apex_boss",
            "sb_lane_enemy"
    );

    private static final Set<String> UNDERGROUND_KEEP_TAGS = Set.of(
            "sb_apex_boss",
            "sb_citadel_aa",
            "sb_citadel_guard",
            "sb_citadel_boss"
    );

    private static final Set<String> UNDERGROUND_WAVE_TAGS = Set.of(
            "sb_tri_mob",
            "sb_lane_enemy",
            "sb_cap_defender"
    );

    public static final Set<String> ENEMY_FACTION_TAGS = Set.of(
            "sb_enemy_soldier",
            "sb_lane_enemy",
            "sb_citadel_guard",
            "sb_cap_defender"
    );

    private static final Set<String> FRIENDLY_DEFENDER_TAGS = Set.of(
            "sb_base_guard",
            "sb_hired_guard",
            "sb_lane_ally",
            "sb_lane_friendly",
            "sb_miner_guard",
            "sb_support_mech",
            "sb_contract_convoy",
            "sb_officer_npc",
            "sb_ambient_crew",
            "sb_convoy_unit",
            "sb_friendly_npc"
    );

    private static final Set<String> PILE_EXCLUDED_TAGS = Set.of(
            "sb_apex_boss",
            "sb_citadel_boss",
            "sb_citadel_aa",
            "sb_citadel_guard",
            "sb_contract_target",
            "sb_poi_guard",
            "sb_base_guard",
            "sb_hired_guard",
            "sb_ct_drone",
            "sb_support_mech"
    );

    private static final Map<MinecraftServer, Map<String, Map<String, String>>> SIDEBAR_CACHE =
            Collections.synchronizedMap(new WeakHashMap<>());
    private static final Map<ServerLevel, Set<Long>> ACTIVE_WAVE_CHUNKS =
            Collections.synchronizedMap(new WeakHashMap<>());
    private static final int MAX_ACTIVE_WAVE_CHUNKS = 48;
    private static int waveSpawnDepth = 0;
    private static final Map<MinecraftServer, String[]> ELITE_BAR_CACHE =
            Collections.synchronizedMap(new WeakHashMap<>());
    private static final Map<LivingEntity, String> ELITE_BASE_TITLE_CACHE =
            Collections.synchronizedMap(new WeakHashMap<>());
    private static final boolean[] ACTIVE_ELITE_SLOTS = new boolean[3];
    private static final Map<String, String> ELITE_NAMES_ZH = Map.ofEntries(
            Map.entry("mutantmonsters:mutant_zombie", "特感・突變巨屍"),
            Map.entry("mutantmonsters:mutant_skeleton", "特感・突變骸骨射手"),
            Map.entry("mutantmonsters:mutant_creeper", "特感・突變苦力怕"),
            Map.entry("mutantmonsters:mutant_enderman", "特感・突變終界使"),
            Map.entry("undead_revamp2:thehunter", "特感・嗜血獵手"),
            Map.entry("undead_revamp2:thespitter", "特感・腐蝕噴吐者"),
            Map.entry("undead_revamp2:bomber", "特感・自爆屍鬼"),
            Map.entry("undead_revamp2:theheavy", "特感・重裝狂屍"),
            Map.entry("undead_revamp2:bigsucker", "特感・巨型吸噬者"),
            Map.entry("undead_revamp2:thebeartamer", "特感・馴獸重屍"),
            Map.entry("undead_revamp2:thehorrors", "特感・極懼異體"),
            Map.entry("undead_revamp2:theimmortal", "特感・不朽腐屍"),
            Map.entry("undead_revamp2:neocrorines", "特感・死靈行者"),
            Map.entry("undead_revamp2:thesmoker", "特感・煙霧屍鬼"),
            Map.entry("undead_revamp2:thepregnant", "特感・孕囊母屍"),
            Map.entry("undead_revamp2:slaveman", "特感・鎖鏈苦工"),
            Map.entry("undead_revamp2:thedungeon", "特感・地牢巨怪"),
            Map.entry("undead_revamp2:lechery", "特感・貪婪腐屍"),
            Map.entry("undead_revamp2:invisilehcery", "特感・隱形腐屍"),
            Map.entry("undead_revamp2:thehorrorsdecoys", "特感・幻影誘餌"),
            Map.entry("undead_revamp2:thespectre", "特感・幽魂襲擊者"),
            Map.entry("undead_revamp2:thesomnolence", "特感・夢魘飛屍"),
            Map.entry("undead_revamp2:invisiimmortal", "特感・再生殘靈")
    );
    private static final Set<String> GUARD_AURA_TAGS = Set.of(
            "sb_base_guard",
            "sb_hired_guard",
            "sb_lane_friendly"
    );
    private static final ConcurrentHashMap<Class<?>, Method> RECRUIT_GET_STATE = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> RECRUIT_SET_AGGRO = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> RECRUIT_GET_INV = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> INV_ADD_ITEM = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_GET_OWNER = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_GET_MAX_HEALTH = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_GET_HEALTH = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_SET_HEALTH = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_HEAL = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_SET_REPAIR_CD = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_HAS_ENERGY = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_GET_ENERGY = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_GET_MAX_ENERGY = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> ENTITY_SET_ENERGY = new ConcurrentHashMap<>();
    private static final Method SENTINEL_NONE;
    private static final Method GRAB_PHANTOM_RELEASE;

    static {
        Method m = null;
        try {
            m = StarfallServerHotpaths.class.getDeclaredMethod("sentinelNone");
        } catch (NoSuchMethodException ignored) {
        }
        SENTINEL_NONE = m;

        Method gr = null;
        try {
            Class<?> gpCls = Class.forName("insane96mcp.enhancedai.module.phantom.GrabbingPhantoms");
            try {
                gr = gpCls.getMethod("release", Entity.class);
            } catch (NoSuchMethodException ignored2) {
                try {
                    gr = gpCls.getMethod("release", LivingEntity.class);
                } catch (NoSuchMethodException ignored3) {
                }
            }
        } catch (Throwable ignored) {
        }
        GRAB_PHANTOM_RELEASE = gr;

        Method vrSvc = null;
        Method vrFill = null;
        try {
            Class<?> vrCls = Class.forName("frontline.combat.fcp.balance.VehicleRearm");
            Class<?> vehBaseCls = Class.forName("com.atsuishio.superbwarfare.entity.vehicle.base.VehicleEntity");
            vrSvc = vrCls.getMethod("service", vehBaseCls, int.class);
            vrFill = vrCls.getMethod("fillCombatLoad", vehBaseCls);
        } catch (Throwable ignored) {
        }
        VEHICLE_REARM_SERVICE = vrSvc;
        VEHICLE_REARM_FILL = vrFill;
    }

    private static final Method VEHICLE_REARM_SERVICE;
    private static final Method VEHICLE_REARM_FILL;

    public static boolean isSupportedVehicleId(String eid) {
        return eid != null && (eid.startsWith("superbwarfare:") || eid.startsWith("fcp:"));
    }

    public static boolean rearmVehicleFull(Entity e) {
        if (e == null || !e.isAlive() || VEHICLE_REARM_FILL == null) return false;
        try {
            VEHICLE_REARM_FILL.invoke(null, e);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    @SuppressWarnings("unused")
    private static void sentinelNone() {
    }

    private StarfallServerHotpaths() {
    }

    private static String entityIdOf(Entity ent) {
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(ent.getType());
        return key != null ? key.toString() : "";
    }

    public static boolean hasAnyTag(Entity ent, Set<String> checkTags) {
        Set<String> tags = ent.getTags();
        if (tags == null || tags.isEmpty()) return false;
        for (String t : checkTags) {
            if (tags.contains(t)) return true;
        }
        return false;
    }

    public static boolean isFlyingMobId(String id) {
        return id != null && FLYING_IDS.contains(id);
    }

    public static boolean isHostileEnemy(Entity ent) {
        if (!(ent instanceof LivingEntity) || !ent.isAlive()) return false;
        if (hasAnyTag(ent, ENEMY_FACTION_TAGS)) return true;
        if (hasAnyTag(ent, FRIENDLY_DEFENDER_TAGS)) return false;
        String eid = entityIdOf(ent);
        for (String pref : PASSIVE_PREFIXES) {
            if (eid.startsWith(pref)) return false;
        }
        if (NON_HOSTILE_IDS.contains(eid)) return false;
        if (isFlyingMobId(eid)
                || "minecraft:slime".equals(eid)
                || "minecraft:magma_cube".equals(eid)
                || eid.startsWith("undead_revamp2:")
                || eid.startsWith("mutantmonsters:")) {
            return true;
        }
        if (ent instanceof Enemy) return true;
        return ent.getType().getCategory().isFriendly() == false
                && !"minecraft:armor_stand".equals(eid)
                && !"minecraft:player".equals(eid);
    }

    public static boolean isMobAllowedForDay(
            String eid,
            int dayNum,
            boolean allowAir,
            boolean allowSea,
            boolean allowMutant,
            boolean allowLightUndead,
            boolean allowMidUndead,
            boolean allowHeavyUndead
    ) {
        if (eid == null) return true;
        if ("undead_revamp2:propball_1".equals(eid)
                || "undead_revamp2:crackleball".equals(eid)
                || "undead_revamp2:weakspot".equals(eid)) {
            return true;
        }
        if (!allowAir && isFlyingMobId(eid)) return false;
        if (!allowSea && ("minecraft:guardian".equals(eid) || "minecraft:elder_guardian".equals(eid))) return false;
        if (!allowMutant && eid.startsWith("mutantmonsters:")) return false;
        if (eid.startsWith("undead_revamp2:")) {
            if (!allowLightUndead) return false;
            if (!allowMidUndead && !LIGHT_UNDEAD_SET.contains(eid)) return false;
            if (!allowHeavyUndead && HEAVY_UNDEAD_SET.contains(eid)) return false;
        }
        if (dayNum <= 3 && EARLY_BLOCKED_IDS.contains(eid)) {
            return false;
        }
        return true;
    }

    public static int tickCoinMagnet(ServerLevel level) {
        if (level == null) return 0;
        List<ServerPlayer> players = level.players();
        if (players.isEmpty()) return 0;
        int pulled = 0;
        for (int pi = 0; pi < players.size(); pi++) {
            ServerPlayer sp = players.get(pi);
            if (sp == null || !sp.isAlive() || sp.isSpectator()) continue;
            double px = sp.getX();
            double py = sp.getY();
            double pz = sp.getZ();
            AABB box = new AABB(px - 12.0, py - 6.0, pz - 12.0, px + 12.0, py + 6.0, pz + 12.0);
            List<ItemEntity> items = level.getEntitiesOfClass(ItemEntity.class, box, Entity::isAlive);
            for (int i = 0; i < items.size(); i++) {
                ItemEntity ie = items.get(i);
                ItemStack stack = ie.getItem();
                if (stack.isEmpty()) continue;
                ResourceLocation itemKey = BuiltInRegistries.ITEM.getKey(stack.getItem());
                if (itemKey == null) continue;
                String id = itemKey.toString();
                if (!id.startsWith("lightmanscurrency:coin_") || id.startsWith("lightmanscurrency:coin_chocolate_")) continue;

                double dx = px - ie.getX();
                double dy = (py + 0.65) - ie.getY();
                double dz = pz - ie.getZ();
                double distSq = dx * dx + dy * dy + dz * dz;
                if (distSq <= (2.2 * 2.2)) {
                    ie.setNoPickUpDelay();
                    ie.setPos(px, py + 0.3, pz);
                    pulled++;
                } else if (distSq > (0.05 * 0.05)) {
                    double dist = Math.sqrt(distSq);
                    ie.setDeltaMovement((dx / dist) * 0.55, (dy / dist) * 0.4 + 0.06, (dz / dist) * 0.55);
                    ie.hurtMarked = true;
                    pulled++;
                }
            }
        }
        return pulled;
    }

    private static boolean promoteChunkEntityTicking(ServerLevel level, int chunkX, int chunkZ) {
        if (level == null || !level.getServer().isSameThread()) return false;
        ChunkPos cp = new ChunkPos(chunkX, chunkZ);
        BlockPos ticketKey = new BlockPos(cp.getMinBlockX(), 0, cp.getMinBlockZ());
        ServerChunkCache chunkSource = level.getChunkSource();
        chunkSource.addRegionTicket(TicketType.PORTAL, cp, 3, ticketKey);
        level.resetEmptyTime();
        if (level.isPositionEntityTicking(ticketKey)) return true;
        chunkSource.pollTask();
        for (int dx = -2; dx <= 2; dx++) {
            for (int dz = -2; dz <= 2; dz++) {
                level.getChunk(cp.x + dx, cp.z + dz);
            }
        }
        long deadlineNanos = System.nanoTime() + 250_000_000L;
        while (!level.isPositionEntityTicking(ticketKey) && System.nanoTime() < deadlineNanos) {
            if (!chunkSource.pollTask()) {
                Thread.onSpinWait();
                LockSupport.parkNanos(100_000L);
            }
        }
        return level.isPositionEntityTicking(ticketKey);
    }

    private static void trackActiveWaveChunk(ServerLevel level, long cpKey) {
        if (level == null) return;
        Set<Long> set = ACTIVE_WAVE_CHUNKS.computeIfAbsent(
                level, k -> Collections.synchronizedSet(new LinkedHashSet<>())
        );
        synchronized (set) {
            if (!set.contains(cpKey) && set.size() >= MAX_ACTIVE_WAVE_CHUNKS) {
                Long first = set.iterator().next();
                set.remove(first);
            }
            set.add(cpKey);
        }
    }

    public static void clearActiveWaveChunks(ServerLevel level) {
        if (level != null) {
            ACTIVE_WAVE_CHUNKS.remove(level);
        }
    }

    public static void beginWaveSpawn() {
        waveSpawnDepth++;
    }

    public static void endWaveSpawn() {
        if (waveSpawnDepth > 0) {
            waveSpawnDepth--;
        }
    }

    public static void trackSpawnedWaveEntity(ServerLevel level, Entity ent) {
        if (level == null || ent == null || !ent.isAlive() || ent.isRemoved()) return;
        trackActiveWaveChunk(level, ChunkPos.asLong(ent.blockPosition()));
    }

    /**
     * Hostile scan half-extent around the core: the octagonal Master Compound has outerR=148 and night
     * waves spawn on the outerR+24..+48 ring, so a fixed +-144 box never saw them. max(144, outerR+64).
     */
    public static int hostileScanRadius(ServerLevel level) {
        int outer = 0;
        try {
            CompoundTag p = (level != null && level.getServer() != null) ? StarfallWallPresets.getKubeJsPersistentData(level.getServer()) : null;
            if (p != null && p.contains("sb_base_outer_r")) outer = p.getInt("sb_base_outer_r");
        } catch (Throwable ignored) {
        }
        return Math.max(144, outer + 64);
    }

    private static void refreshActiveWaveChunksNear(ServerLevel level, int cx, int cz) {
        if (level == null || !level.getServer().isSameThread() || waveSpawnDepth > 0) return;
        Set<Long> set = ACTIVE_WAVE_CHUNKS.get(level);
        if (set == null || set.isEmpty()) return;
        int keepR = hostileScanRadius(level) + 32;
        List<Long> snap;
        synchronized (set) {
            snap = new ArrayList<>(set);
        }
        for (int i = 0; i < snap.size(); i++) {
            long ck = snap.get(i);
            int chX = ChunkPos.getX(ck);
            int chZ = ChunkPos.getZ(ck);
            int midX = (chX << 4) + 8;
            int midZ = (chZ << 4) + 8;
            if (Math.abs(midX - cx) > keepR || Math.abs(midZ - cz) > keepR) {
                set.remove(ck);
                continue;
            }
            promoteChunkEntityTicking(level, chX, chZ);
        }
    }

    private static void reconcileActiveWaveChunks(ServerLevel level, List<LivingEntity> ents) {
        if (level == null || waveSpawnDepth > 0) return;
        Set<Long> set = ACTIVE_WAVE_CHUNKS.get(level);
        Set<Long> occupied = new HashSet<>();
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity ent = ents.get(i);
            if (ent == null || !ent.isAlive() || ent.isRemoved()) continue;
            Set<String> tags = ent.getTags();
            boolean forcedTri = tags != null && tags.contains("sb_forced_tri_wave");
            boolean isTri = tags != null && tags.contains("sb_tri_mob");
            if (!forcedTri && hasAnyTag(ent, CAP_EXCLUDED_TAGS)) continue;
            long ek = ChunkPos.asLong(ent.blockPosition());
            occupied.add(ek);
            if (isTri || forcedTri) {
                trackActiveWaveChunk(level, ek);
            }
        }
        set = ACTIVE_WAVE_CHUNKS.get(level);
        if (set != null) {
            synchronized (set) {
                set.retainAll(occupied);
            }
        }
    }

    public static boolean ensureWaveChunkAccessible(ServerLevel level, int x, int y, int z) {
        if (level == null || !level.getServer().isSameThread()) return false;
        int chunkX = x >> 4;
        int chunkZ = z >> 4;
        trackActiveWaveChunk(level, ChunkPos.asLong(chunkX, chunkZ));
        return promoteChunkEntityTicking(level, chunkX, chunkZ);
    }

    public static int countNearHostiles(ServerLevel level, int cx, int cy, int cz) {
        if (level == null) return 0;
        refreshActiveWaveChunksNear(level, cx, cz);
        double sr = hostileScanRadius(level);
        AABB box = new AABB(cx - sr, cy - 24.0, cz - sr, cx + sr, cy + 96.0, cz + sr);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, StarfallServerHotpaths::isHostileEnemy);
        reconcileActiveWaveChunks(level, ents);
        int cnt = 0;
        for (int i = 0; i < ents.size(); i++) {
            if (!hasAnyTag(ents.get(i), CAP_EXCLUDED_TAGS)) {
                cnt++;
            }
        }
        return cnt;
    }

    private record KeptHostile(LivingEntity ent, double distCoreSq, boolean nearPlayer, boolean isTriMob) {
    }

    public static int enforceStageMobCap(
            ServerLevel level,
            int cx,
            int cy,
            int cz,
            int mobCap,
            int dayNum,
            boolean allowAir,
            boolean allowSea,
            boolean allowMutant,
            boolean allowLightUndead,
            boolean allowMidUndead,
            boolean allowHeavyUndead
    ) {
        if (level == null) return 0;
        refreshActiveWaveChunksNear(level, cx, cz);
        double srCap = hostileScanRadius(level);
        AABB box = new AABB(cx - srCap, cy - 24.0, cz - srCap, cx + srCap, cy + 96.0, cz + srCap);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, StarfallServerHotpaths::isHostileEnemy);
        List<ServerPlayer> players = new ArrayList<>();
        for (ServerPlayer sp : level.players()) {
            if (sp != null && sp.isAlive() && !sp.isSpectator()) {
                players.add(sp);
            }
        }

        List<KeptHostile> kept = new ArrayList<>(ents.size());
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity ent = ents.get(i);
            if (hasAnyTag(ent, CAP_EXCLUDED_TAGS)) continue;
            Set<String> tags = ent.getTags();
            boolean forcedTri = tags != null && tags.contains("sb_forced_tri_wave");
            boolean isTriMob = tags != null && tags.contains("sb_tri_mob");
            String eid = entityIdOf(ent);
            if (!forcedTri && !isMobAllowedForDay(eid, dayNum, allowAir, allowSea, allowMutant, allowLightUndead, allowMidUndead, allowHeavyUndead)) {
                ent.discard();
                continue;
            }
            double ex = ent.getX();
            double ez = ent.getZ();
            double distCoreSq = (ex - cx) * (ex - cx) + (ez - cz) * (ez - cz);
            boolean nearPlayer = false;
            for (int pi = 0; pi < players.size(); pi++) {
                ServerPlayer sp = players.get(pi);
                double pdx = ex - sp.getX();
                double pdz = ez - sp.getZ();
                if ((pdx * pdx + pdz * pdz) <= 196.0) {
                    nearPlayer = true;
                    break;
                }
            }
            kept.add(new KeptHostile(ent, distCoreSq, nearPlayer, isTriMob));
        }

        int cap = Math.max(0, mobCap);
        if (kept.size() > cap) {
            kept.sort(Comparator
                    .comparing(KeptHostile::nearPlayer)
                    .thenComparing(KeptHostile::isTriMob)
                    .thenComparing((KeptHostile k) -> -k.distCoreSq()));
            int excess = kept.size() - cap;
            for (int i = 0; i < excess; i++) {
                try {
                    kept.get(i).ent().discard();
                } catch (Throwable ignored) {
                }
            }
            reconcileActiveWaveChunks(level, ents);
            return cap;
        }
        reconcileActiveWaveChunks(level, ents);
        return kept.size();
    }

    private record GlobalHostileEntry(
            LivingEntity ent,
            boolean nearPlayer,
            boolean keepPriority,
            boolean isLaneEnemy,
            double minDistSq
    ) {
    }

    public static int enforceGlobalHostileCap(ServerLevel level, int cx, int cz, int maxTotalHostiles) {
        if (level == null) return 0;
        int cap = Math.max(1, maxTotalHostiles);
        List<LivingEntity> hostiles = new ArrayList<>(96);
        for (Entity ent : level.getAllEntities()) {
            if (!(ent instanceof LivingEntity le) || !le.isAlive() || (ent instanceof Player)) continue;
            if (isFriendlyDefender(ent) || !isHostileEnemy(ent)) continue;
            hostiles.add(le);
        }
        int total = hostiles.size();
        if (total <= cap) {
            return total;
        }

        List<ServerPlayer> players = new ArrayList<>();
        for (ServerPlayer sp : level.players()) {
            if (sp != null && sp.isAlive() && !sp.isSpectator()) {
                players.add(sp);
            }
        }

        int bossCount = 0;
        List<GlobalHostileEntry> trimmables = new ArrayList<>(total);
        for (int i = 0; i < total; i++) {
            LivingEntity le = hostiles.get(i);
            Set<String> tags = le.getTags();
            boolean isProtectedBoss = tags != null && (tags.contains("sb_apex_boss")
                    || tags.contains("sb_citadel_boss")
                    || tags.contains("sb_contract_target")
                    || tags.contains("sb_hvt_target"));
            if (isProtectedBoss) {
                bossCount++;
                continue;
            }
            double ex = le.getX();
            double ez = le.getZ();
            boolean nearPlayer = false;
            double minDistSq = Double.MAX_VALUE;
            if (!players.isEmpty()) {
                for (int pi = 0; pi < players.size(); pi++) {
                    ServerPlayer sp = players.get(pi);
                    double dx = ex - sp.getX();
                    double dz = ez - sp.getZ();
                    double d2 = dx * dx + dz * dz;
                    if (d2 < minDistSq) minDistSq = d2;
                    if (d2 <= 256.0) {
                        nearPlayer = true;
                    }
                }
            } else {
                double dx = ex - cx;
                double dz = ez - cz;
                minDistSq = dx * dx + dz * dz;
            }
            boolean keepPriority = tags != null && (tags.contains("sb_citadel_guard")
                    || tags.contains("sb_citadel_aa")
                    || tags.contains("sb_bm_sapper")
                    || tags.contains("sb_poi_guard")
                    || tags.contains("sb_cap_defender")
                    || tags.contains("sb_forced_tri_wave"));
            boolean isLaneEnemy = tags != null && (tags.contains("sb_lane_enemy")
                    || tags.contains("sb_cap_defender"));
            trimmables.add(new GlobalHostileEntry(le, nearPlayer, keepPriority, isLaneEnemy, minDistSq));
        }

        int effectiveTotal = bossCount + trimmables.size();
        if (effectiveTotal > cap && !trimmables.isEmpty()) {
            trimmables.sort(Comparator
                    .comparing(GlobalHostileEntry::nearPlayer)
                    .thenComparing(GlobalHostileEntry::keepPriority)
                    .thenComparing(GlobalHostileEntry::isLaneEnemy)
                    .thenComparingDouble((GlobalHostileEntry g) -> -g.minDistSq()));
            int toDiscard = Math.min(trimmables.size(), effectiveTotal - cap);
            int discarded = 0;
            for (int i = 0; i < toDiscard; i++) {
                try {
                    trimmables.get(i).ent().discard();
                    discarded++;
                } catch (Throwable ignored) {
                }
            }
            effectiveTotal -= discarded;
        }
        return effectiveTotal;
    }

    private static final ResourceLocation DAY_CURVE_HP_MOD = ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "day_curve_hp");
    private static final ResourceLocation DAY_CURVE_SPEED_MOD = ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "day_curve_speed");
    private static final ResourceLocation DAY_CURVE_ATK_SPD_MOD = ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "day_curve_atk_speed");
    private static final ResourceLocation DAY_CURVE_ATK_DMG_MOD = ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "day_curve_atk_damage");
    private static final ResourceLocation DAY_CURVE_ARMOR_MOD = ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "day_curve_armor");
    private static final ResourceLocation DAY_CURVE_KB_MOD = ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "day_curve_kb_res");
    private static final Field HOTPATH_MOB_GOAL_SELECTOR;

    static {
        Field gsF = null;
        try {
            for (Field f : Mob.class.getDeclaredFields()) {
                if (f.getType() == GoalSelector.class) {
                    f.setAccessible(true);
                    if ("goalSelector".equals(f.getName())) {
                        gsF = f;
                        break;
                    }
                    if (gsF == null) gsF = f;
                }
            }
        } catch (Throwable ignored) {
        }
        HOTPATH_MOB_GOAL_SELECTOR = gsF;
    }

    public static int stripEarlyBurstGoals(LivingEntity ent) {
        if (ent == null) return 0;
        int removed = 0;
        if (ent instanceof Mob mob && HOTPATH_MOB_GOAL_SELECTOR != null) {
            try {
                GoalSelector selector = (GoalSelector) HOTPATH_MOB_GOAL_SELECTOR.get(mob);
                if (selector != null) {
                    List<Goal> bad = new ArrayList<>();
                    for (WrappedGoal wg : selector.getAvailableGoals()) {
                        if (wg == null || wg.getGoal() == null) continue;
                        String cn = wg.getGoal().getClass().getName();
                        if (cn.contains("LungeAtTargetGoal") || cn.contains("SprintGoal")) {
                            bad.add(wg.getGoal());
                        }
                    }
                    for (Goal g : bad) {
                        selector.removeGoal(g);
                        removed++;
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        AttributeInstance spdAttr = ent.getAttribute(Attributes.MOVEMENT_SPEED);
        if (spdAttr != null) {
            List<ResourceLocation> toRem = new ArrayList<>();
            for (AttributeModifier mod : spdAttr.getModifiers()) {
                if (mod != null && mod.id() != null && "enhancedai".equals(mod.id().getNamespace())) {
                    toRem.add(mod.id());
                }
            }
            for (ResourceLocation rid : toRem) {
                spdAttr.removeModifier(rid);
            }
        }
        return removed;
    }

    private static int getEarlyAttackCooldownTicks(int dayNum) {
        int d = Math.max(1, dayNum);
        if (d <= 3) return 45;
        if (d <= 7) return 35;
        if (d <= 14) return 25;
        return 0;
    }

    private static CompoundTag getServerKjsPersistentData(MinecraftServer srv) {
        if (srv == null) return null;
        try {
            Method m = srv.getClass().getMethod("kjs$getPersistentData");
            Object res = m.invoke(srv);
            if (res instanceof CompoundTag ct) return ct;
        } catch (Throwable ignored) {
        }
        return null;
    }

    public static boolean applyDayMobCurve(LivingEntity mob, int dayNum, double diffHpMult, boolean isElite) {
        if (mob == null || !mob.isAlive()) return false;
        if (mob instanceof Player || isFriendlyDefender(mob)) return false;

        int rawDay = Math.max(1, dayNum);
        int threatScore = 0;
        int overflowPct = 0;
        if (mob.level() != null && mob.level().getServer() != null) {
            CompoundTag kjsPd = getServerKjsPersistentData(mob.level().getServer());
            if (kjsPd != null) {
                if (kjsPd.contains("sb_threat_score")) {
                    threatScore = Math.max(0, Math.min(100, kjsPd.getInt("sb_threat_score")));
                }
                if (kjsPd.contains("sb_horde_overflow_pct")) {
                    overflowPct = Math.max(0, Math.min(200, kjsPd.getInt("sb_horde_overflow_pct")));
                }
            }
        }
        // 80% base/outpost/combat threat + 20% day count when sb_threat_score is active
        double blendedDay = (threatScore > 0)
                ? (0.80 * Math.max(1.0, threatScore * 1.2) + 0.20 * rawDay)
                : rawDay;
        int d = Math.max(1, (int) Math.round(blendedDay));
        double hpMult;
        double speedMult;
        double atkSpeedMult;
        double dmgMult;
        double armorAdd = 0.0;
        double kbResAdd = 0.0;

        if (d <= 3) {
            double t = (d - 1) / 2.0;
            hpMult = 1.15 + t * 0.15;
            speedMult = 0.85 + t * 0.10;
            atkSpeedMult = 0.40;
            dmgMult = 0.65;
        } else if (d <= 7) {
            double t = (d - 4) / 3.0;
            hpMult = 1.35 + t * 0.20;
            speedMult = 0.95 + t * 0.05;
            atkSpeedMult = 0.55;
            dmgMult = 0.80;
        } else if (d <= 14) {
            double t = (d - 8) / 6.0;
            hpMult = 1.65 + t * 0.35;
            speedMult = 1.00 + t * 0.05;
            atkSpeedMult = 0.72;
            dmgMult = 0.95;
        } else if (d <= 30) {
            double t = (d - 15) / 15.0;
            hpMult = 2.15 + t * 0.65;
            speedMult = 1.05 + t * 0.07;
            atkSpeedMult = 0.90;
            dmgMult = 1.10;
        } else if (d <= 60) {
            double t = (d - 31) / 29.0;
            hpMult = 2.90 + t * 0.85;
            speedMult = 1.12 + t * 0.06;
            atkSpeedMult = 1.10;
            dmgMult = 1.25;
            armorAdd = 4.0 + t * 4.0;
            kbResAdd = 0.25 + t * 0.15;
        } else if (d <= 99) {
            double t = (d - 61) / 38.0;
            hpMult = 3.90 + t * 0.85;
            speedMult = 1.18 + t * 0.07;
            atkSpeedMult = 1.22;
            dmgMult = 1.40;
            armorAdd = 8.0 + t * 4.0;
            kbResAdd = 0.45;
        } else {
            double t = Math.min(1.0, (d - 100) / 20.0);
            hpMult = 5.00 + t * 0.80;
            speedMult = 1.25 + t * 0.05;
            atkSpeedMult = 1.35;
            dmgMult = 1.55;
            armorAdd = 12.0;
            kbResAdd = 0.60;
        }

        Set<String> tags = mob.getTags();
        boolean isApexOrCitadelBoss = tags != null && (tags.contains("sb_apex_boss") || tags.contains("sb_citadel_boss"));
        boolean firstApply = tags == null || !tags.contains("sb_day_curve_applied");

        // Dynamic horde cap overflow -> convert excess threat count into zombie stats & special/mutant intensity
        double ov = (d > 3 || threatScore > 0) ? (overflowPct / 100.0) : 0.0;
        if (ov > 0.0 && !isApexOrCitadelBoss) {
            hpMult *= (1.0 + ov * (isElite ? 0.60 : 0.45));
            speedMult *= (1.0 + Math.min(0.22, ov * 0.11));
            dmgMult *= (1.0 + ov * (isElite ? 0.45 : 0.35));
            armorAdd += ov * (isElite ? 5.0 : 3.5);
            kbResAdd = Math.min(0.95, kbResAdd + ov * 0.18);
        }

        if (!isApexOrCitadelBoss) {
            double safeDiff = Math.max(0.5, Math.min(3.0, diffHpMult));
            double totalHpMult = hpMult * safeDiff * (isElite ? 1.20 : 1.0);
            AttributeInstance hpAttr = mob.getAttribute(Attributes.MAX_HEALTH);
            if (hpAttr != null) {
                hpAttr.addOrReplacePermanentModifier(new AttributeModifier(
                        DAY_CURVE_HP_MOD, totalHpMult - 1.0, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));
                if (firstApply || mob.tickCount <= 2) {
                    mob.setHealth(mob.getMaxHealth());
                }
            }
        }

        AttributeInstance spdAttr = mob.getAttribute(Attributes.MOVEMENT_SPEED);
        if (spdAttr != null) {
            spdAttr.addOrReplacePermanentModifier(new AttributeModifier(
                    DAY_CURVE_SPEED_MOD, speedMult - 1.0, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));
        }

        AttributeInstance atkSpdAttr = mob.getAttribute(Attributes.ATTACK_SPEED);
        if (atkSpdAttr != null) {
            atkSpdAttr.addOrReplacePermanentModifier(new AttributeModifier(
                    DAY_CURVE_ATK_SPD_MOD, atkSpeedMult - 1.0, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));
        }

        AttributeInstance atkDmgAttr = mob.getAttribute(Attributes.ATTACK_DAMAGE);
        if (atkDmgAttr != null) {
            atkDmgAttr.addOrReplacePermanentModifier(new AttributeModifier(
                    DAY_CURVE_ATK_DMG_MOD, dmgMult - 1.0, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL));
        }

        AttributeInstance armAttr = mob.getAttribute(Attributes.ARMOR);
        if (armAttr != null) {
            if (armorAdd > 0.0) {
                armAttr.addOrReplacePermanentModifier(new AttributeModifier(
                        DAY_CURVE_ARMOR_MOD, armorAdd, AttributeModifier.Operation.ADD_VALUE));
            } else {
                armAttr.removeModifier(DAY_CURVE_ARMOR_MOD);
            }
        }

        AttributeInstance kbAttr = mob.getAttribute(Attributes.KNOCKBACK_RESISTANCE);
        if (kbAttr != null) {
            if (kbResAdd > 0.0) {
                kbAttr.addOrReplacePermanentModifier(new AttributeModifier(
                        DAY_CURVE_KB_MOD, kbResAdd, AttributeModifier.Operation.ADD_VALUE));
            } else {
                kbAttr.removeModifier(DAY_CURVE_KB_MOD);
            }
        }

        if (d < 15) {
            stripEarlyBurstGoals(mob);
        }

        int cdTicks = getEarlyAttackCooldownTicks(d);
        StarfallStructurizeBridge.setEntityInt(mob, "sb_early_slow_atk", cdTicks);
        mob.addTag("sb_day_curve_applied");
        return true;
    }

    public static boolean shouldThrottleEarlyMobAttack(Entity victim, DamageSource source, int dayNum) {
        int minCd = getEarlyAttackCooldownTicks(dayNum);
        if (minCd <= 0 || victim == null || source == null) return false;
        Entity att = source.getEntity();
        if (att == null) {
            Entity imm = source.getDirectEntity();
            if (imm instanceof Projectile proj && proj.getOwner() != null) {
                att = proj.getOwner();
            } else {
                att = imm;
            }
        }
        if (!(att instanceof LivingEntity mob) || (att instanceof Player) || isFriendlyDefender(att) || !isHostileEnemy(att)) {
            return false;
        }
        int nowTick = Math.max(0, mob.tickCount);
        int storedPlusOne = StarfallStructurizeBridge.getEntityInt(mob, "sb_mob_atk_cd");
        if (storedPlusOne > 0) {
            int lastTick = storedPlusOne - 1;
            if (nowTick >= lastTick && (nowTick - lastTick) < minCd) {
                return true;
            }
        }
        StarfallStructurizeBridge.setEntityInt(mob, "sb_mob_atk_cd", nowTick + 1);
        return false;
    }

    private static boolean isEarlyGunItem(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        if (key == null) return false;
        String ns = key.getNamespace();
        return "tacz".equals(ns) || "superbwarfare".equals(ns) || "lrtactical".equals(ns);
    }

    public static int highlightBaseThreats(ServerLevel level, int cx, int cy, int cz, int dayNum) {
        if (level == null) return 0;
        AABB box = new AABB(cx - 72.0, cy - 24.0, cz - 72.0, cx + 72.0, cy + 48.0, cz + 72.0);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, StarfallServerHotpaths::isHostileEnemy);
        int count = 0;
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity ent = ents.get(i);
            String eid = entityIdOf(ent);
            Set<String> tags = ent.getTags();
            boolean isCitadel = tags != null && (tags.contains("sb_citadel_aa") || tags.contains("sb_citadel_guard") || tags.contains("sb_citadel_boss"));
            boolean forcedTri = tags != null && tags.contains("sb_forced_tri_wave");
            if (dayNum <= 10 && isFlyingMobId(eid) && !isCitadel && !forcedTri) {
                ent.discard();
                continue;
            }
            boolean isEliteHighlight = isSpecialInfected(ent)
                    || ent.getMaxHealth() >= 80.0f
                    || (tags != null && (tags.contains("sb_apex_boss")
                    || tags.contains("sb_citadel_boss")));
            if (isEliteHighlight) {
                try {
                    ent.addEffect(new MobEffectInstance(MobEffects.GLOWING, 60, 0, false, false));
                    count++;
                } catch (Throwable ignored) {
                }
            }
        }
        return count;
    }

    public static int retreatDaytimeSurfaceMobs(ServerLevel level, int cx, int cy, int cz) {
        if (level == null) return 0;
        refreshActiveWaveChunksNear(level, cx, cz);
        double srRet = hostileScanRadius(level);
        AABB box = new AABB(cx - srRet, cy - 12.0, cz - srRet, cx + srRet, cy + 96.0, cz + srRet);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, StarfallServerHotpaths::isHostileEnemy);
        int retreated = 0;
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity ent = ents.get(i);
            if (hasAnyTag(ent, CAP_EXCLUDED_TAGS)) continue;
            boolean isSurface = ent.getY() >= (cy - 10);
            if (!isSurface) {
                try {
                    isSurface = level.canSeeSky(ent.blockPosition());
                } catch (Throwable ignored) {
                }
            }
            if (isSurface) {
                if (retreated < 8) {
                    level.sendParticles(ParticleTypes.POOF, ent.getX(), ent.getY() + 1.0, ent.getZ(), 6, 0.3, 0.4, 0.3, 0.02);
                }
                ent.discard();
                retreated++;
            }
        }
        reconcileActiveWaveChunks(level, ents);
        return retreated;
    }

    public static boolean clearPlayerEffectByPathSubstring(ServerPlayer player, String substring) {
        if (player == null || substring == null || substring.isEmpty()) return false;
        String needle = substring.toLowerCase();
        List<Holder<MobEffect>> toRemove = null;
        for (MobEffectInstance inst : player.getActiveEffects()) {
            if (inst == null) continue;
            Holder<MobEffect> holder = inst.getEffect();
            ResourceLocation key = BuiltInRegistries.MOB_EFFECT.getKey(holder.value());
            if (key != null && key.toString().toLowerCase().contains(needle)) {
                if (toRemove == null) toRemove = new ArrayList<>(2);
                toRemove.add(holder);
            }
        }
        if (toRemove == null) return false;
        boolean removed = false;
        for (Holder<MobEffect> h : toRemove) {
            if (player.removeEffect(h)) {
                removed = true;
            }
        }
        return removed;
    }

    public static boolean hasFriendlyNearGate(
            ServerLevel level,
            double gxCenter,
            int cy,
            double gzCenter,
            double yTol,
            double threshSq,
            double boxPad
    ) {
        if (level == null) return false;
        List<ServerPlayer> players = level.players();
        for (int pi = 0; pi < players.size(); pi++) {
            ServerPlayer pl = players.get(pi);
            if (pl == null || pl.isSpectator()) continue;
            boolean riding = pl.isPassenger();
            double effYTol = riding ? (yTol + 1.5) : yTol;
            if (Math.abs(pl.getY() - cy) > effYTol) continue;
            double effThreshSq = riding
                    ? Math.max(threshSq, threshSq >= 60.0 ? (13.5 * 13.5) : (threshSq >= 45.0 ? (11.5 * 11.5) : (threshSq >= 30.0 ? (11.0 * 11.0) : (9.5 * 9.5))))
                    : threshSq;
            double dx = pl.getX() - gxCenter;
            double dz = pl.getZ() - gzCenter;
            if ((dx * dx + dz * dz) <= effThreshSq) {
                return true;
            }
        }
        AABB box = new AABB(
                gxCenter - boxPad, cy - yTol, gzCenter - boxPad,
                gxCenter + boxPad, cy + yTol, gzCenter + boxPad
        );
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive);
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity e = ents.get(i);
            if (e.isRemoved()) continue;
            Set<String> tags = e.getTags();
            boolean isConvoy = tags != null && tags.contains("sb_convoy_unit");
            if (!isConvoy && isHostileEnemy(e)) continue;
            if (tags == null || (!isConvoy && !tags.contains("sb_patrol_deploy") && !tags.contains("sb_lane_friendly")
                    && !tags.contains("sb_contract_convoy") && !tags.contains("sb_sally_deploy"))) {
                continue;
            }
            if (Math.abs(e.getY() - cy) > (isConvoy ? (yTol + 1.5) : yTol)) continue;
            double effThreshSq = isConvoy ? Math.max(threshSq, 11.5 * 11.5) : threshSq;
            double dx = e.getX() - gxCenter;
            double dz = e.getZ() - gzCenter;
            if ((dx * dx + dz * dz) <= effThreshSq) {
                return true;
            }
        }
        return false;
    }

    public static int cleanOrphanGateBlocks(ServerLevel level, int gx, int cy, int gz, boolean axisX) {
        if (level == null) return 0;
        int cleaned = 0;
        BlockPos.MutableBlockPos botPos = new BlockPos.MutableBlockPos();
        BlockPos.MutableBlockPos topPos = new BlockPos.MutableBlockPos();
        for (int off = -2; off <= 2; off++) {
            int bx = gx + (axisX ? off : 0);
            int bz = gz + (!axisX ? off : 0);
            botPos.set(bx, cy, bz);
            topPos.set(bx, cy + 1, bz);
            String botId = BuiltInRegistries.BLOCK.getKey(level.getBlockState(botPos).getBlock()).toString();
            String topId = BuiltInRegistries.BLOCK.getKey(level.getBlockState(topPos).getBlock()).toString();
            if (("oritech:tech_door".equals(botId) || "minecraft:iron_door".equals(botId))
                    && "minecraft:air".equals(topId)) {
                level.setBlock(botPos, Blocks.AIR.defaultBlockState(), 3);
                cleaned++;
            } else if (("oritech:tech_door_hinge".equals(topId) || "minecraft:iron_door".equals(topId))
                    && "minecraft:air".equals(botId)) {
                level.setBlock(topPos, Blocks.AIR.defaultBlockState(), 3);
                cleaned++;
            }
        }
        return cleaned;
    }

    public static int syncAllPlacedTurretsPowerAndStats(
            ServerLevel level,
            int cx,
            int cy,
            int cz,
            int pLv,
            boolean powerHealthy,
            boolean brownout,
            boolean chargePower
    ) {
        if (level == null) return 0;
        AABB box = new AABB(cx - 140.0, cy - 24.0, cz - 140.0, cx + 140.0, cy + 48.0, cz + 140.0);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, box, Entity::isAlive);
        int synced = 0;
        int clampedLv = Math.max(0, pLv);
        int fullFe = 800 * clampedLv;
        for (int i = 0; i < ents.size(); i++) {
            Entity e = ents.get(i);
            if (!StarfallStructurizeBridge.isPlayerTurret(e)) continue;
            int aimLv = Math.max(0, StarfallStructurizeBridge.getEntityInt(e, "sb_tur_aim_lv"));
            int rofLv = Math.max(0, StarfallStructurizeBridge.getEntityInt(e, "sb_tur_rof_lv"));
            boolean standby = StarfallStructurizeBridge.getEntityBool(e, "sb_tur_standby");
            int addFe = (chargePower && powerHealthy && !standby) ? (brownout ? (fullFe / 4) : fullFe) : 0;
            boolean drain = (chargePower && (!powerHealthy || standby));
            if (StarfallStructurizeBridge.applyTurretUpgrades(e, aimLv, rofLv, addFe, drain, standby)) {
                synced++;
            }
        }
        return synced;
    }

    public static boolean updateSidebarHud(
            MinecraftServer srv,
            String objectiveName,
            String titleLegacy,
            String[] keys,
            String[] textsLegacy,
            int[] scores
    ) {
        if (srv == null || objectiveName == null || keys == null || textsLegacy == null || scores == null) {
            return false;
        }
        ServerScoreboard sb = srv.getScoreboard();
        if (sb == null) return false;
        Map<String, Map<String, String>> srvMap = SIDEBAR_CACHE.computeIfAbsent(srv, s -> new HashMap<>());
        Map<String, String> lineCache = srvMap.computeIfAbsent(objectiveName, k -> new HashMap<>());

        Objective obj = sb.getObjective(objectiveName);
        if (obj == null) {
            obj = sb.addObjective(
                    objectiveName,
                    ObjectiveCriteria.DUMMY,
                    Component.literal(titleLegacy != null ? titleLegacy : objectiveName),
                    ObjectiveCriteria.RenderType.INTEGER,
                    true,
                    BlankFormat.INSTANCE
            );
            sb.setDisplayObjective(DisplaySlot.SIDEBAR, obj);
            lineCache.clear();
        } else {
            if (sb.getDisplayObjective(DisplaySlot.SIDEBAR) != obj) {
                sb.setDisplayObjective(DisplaySlot.SIDEBAR, obj);
            }
            if (obj.numberFormat() == null) {
                obj.setNumberFormat(BlankFormat.INSTANCE);
            }
        }

        int n = Math.min(keys.length, Math.min(textsLegacy.length, scores.length));
        for (int i = 0; i < n; i++) {
            String key = keys[i];
            if (key == null || key.isEmpty()) continue;
            String text = textsLegacy[i] != null ? textsLegacy[i] : "";
            String prev = lineCache.get(key);
            ScoreHolder holder = ScoreHolder.forNameOnly(key);
            if (text.isEmpty()) {
                if (prev == null || !prev.isEmpty()) {
                    sb.resetSinglePlayerScore(holder, obj);
                    lineCache.put(key, "");
                }
            } else if (!text.equals(prev)) {
                ScoreAccess access = sb.getOrCreatePlayerScore(holder, obj);
                access.set(scores[i]);
                access.display(Component.literal(text));
                lineCache.put(key, text);
            }
        }
        return true;
    }

    public static int purgePrepMobs(ServerLevel level, int cx, int cz, int radius) {
        if (level == null) return 0;
        int r = Math.max(16, radius);
        AABB box = new AABB(cx - r, -64.0, cz - r, cx + r, 320.0, cz + r);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, box, Entity::isAlive);
        int purged = 0;
        for (int i = 0; i < ents.size(); i++) {
            Entity e = ents.get(i);
            if (!isHostileEnemy(e)) continue;
            if (hasAnyTag(e, PREP_PURGE_EXCLUDED_TAGS)) continue;
            e.discard();
            purged++;
        }
        return purged;
    }

    public static List<Entity> sweepUndergroundBaseMobs(ServerLevel level, int cx, int cy, int cz, int wallR) {
        List<Entity> toRelocate = new ArrayList<>();
        if (level == null) return toRelocate;
        int scanR = Math.max(16, wallR + 14);
        AABB box = new AABB(cx - scanR, -64.0, cz - scanR, cx + scanR, cy - 3.0, cz + scanR);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, box, Entity::isAlive);
        for (int i = 0; i < ents.size(); i++) {
            Entity e = ents.get(i);
            if (!isHostileEnemy(e)) continue;
            if (hasAnyTag(e, UNDERGROUND_KEEP_TAGS)) continue;
            boolean isWaveMob = hasAnyTag(e, UNDERGROUND_WAVE_TAGS);
            boolean deepUg = e.getY() < (cy - 14.0);
            if (deepUg && !isWaveMob && !level.canSeeSky(e.blockPosition())) {
                e.discard();
                continue;
            }
            toRelocate.add(e);
        }
        return toRelocate;
    }

    public static boolean isFriendlyDefender(Entity ent) {
        if (ent == null || !ent.isAlive()) return false;
        if (hasAnyTag(ent, ENEMY_FACTION_TAGS)) return false;
        if (hasAnyTag(ent, FRIENDLY_DEFENDER_TAGS)) return true;
        String eid = entityIdOf(ent);
        return eid.startsWith("recruits:")
                || eid.startsWith("tacz_turrets:")
                || eid.startsWith("easy_npc:")
                || "minecraft:villager".equals(eid)
                || "minecraft:iron_golem".equals(eid);
    }

    private static Method lookupMethod(ConcurrentHashMap<Class<?>, Method> cache, Class<?> cls, String name, Class<?>... params) {
        Method cached = cache.get(cls);
        if (cached != null) return cached == SENTINEL_NONE ? null : cached;
        try {
            Method found = cls.getMethod(name, params);
            cache.put(cls, found);
            return found;
        } catch (NoSuchMethodException e) {
            cache.put(cls, SENTINEL_NONE);
            return null;
        }
    }

    public static int tickFriendlyGuards(ServerLevel level, int cx, int cy, int cz, boolean isPaused, int tickCount) {
        if (level == null) return 0;
        MinecraftServer srv = level.getServer();
        ServerScoreboard sb = srv != null ? srv.getScoreboard() : null;
        PlayerTeam alliesTeam = null;
        if (sb != null) {
            alliesTeam = sb.getPlayerTeam("sb_allies");
            if (alliesTeam == null) {
                alliesTeam = sb.addPlayerTeam("sb_allies");
                alliesTeam.setAllowFriendlyFire(false);
                alliesTeam.setSeeFriendlyInvisibles(true);
                alliesTeam.setColor(ChatFormatting.AQUA);
            } else if (alliesTeam.isAllowFriendlyFire()) {
                alliesTeam.setAllowFriendlyFire(false);
            }
        }

        List<AABB> boxes = new ArrayList<>();
        boxes.add(new AABB(cx - 96.0, cy - 16.0, cz - 96.0, cx + 96.0, cy + 32.0, cz + 96.0));
        for (ServerPlayer pl : level.players()) {
            if (pl == null) continue;
            boxes.add(new AABB(pl.getX() - 32.0, pl.getY() - 16.0, pl.getZ() - 32.0,
                    pl.getX() + 32.0, pl.getY() + 24.0, pl.getZ() + 32.0));
        }

        Map<UUID, Entity> unique = new LinkedHashMap<>();
        for (int bi = 0; bi < boxes.size(); bi++) {
            List<Entity> found = level.getEntitiesOfClass(Entity.class, boxes.get(bi), Entity::isAlive);
            for (int ei = 0; ei < found.size(); ei++) {
                Entity e = found.get(ei);
                unique.putIfAbsent(e.getUUID(), e);
            }
        }

        List<Mob> guards = new ArrayList<>();
        List<LivingEntity> mobs = new ArrayList<>();
        LivingEntity nearestCoreThreat = null;
        double bestCoreD2 = 68.0 * 68.0;
        for (Entity e : unique.values()) {
            String eid = entityIdOf(e);
            if (!hasAnyTag(e, ENEMY_FACTION_TAGS) && (eid.startsWith("recruits:") || e.getTags().contains("sb_base_guard")) && e instanceof Mob m) {
                guards.add(m);
            } else if (!isPaused && isHostileEnemy(e) && !isFriendlyDefender(e) && e instanceof LivingEntity le) {
                mobs.add(le);
                if (le.getY() >= (cy - 4.0) && Math.abs(le.getY() - cy) <= 14.0) {
                    double cdx = le.getX() - (cx + 0.5);
                    double cdz = le.getZ() - (cz + 0.5);
                    double cd2 = cdx * cdx + cdz * cdz;
                    if (cd2 < bestCoreD2) {
                        bestCoreD2 = cd2;
                        nearestCoreThreat = le;
                    }
                }
            }
        }

        int processed = 0;
        boolean checkArrows = (tickCount % 400 == 0);
        for (int gi = 0; gi < guards.size(); gi++) {
            Mob g = guards.get(gi);
            String gt = entityIdOf(g);
            if (alliesTeam != null) {
                Team curTeam = g.getTeam();
                if (curTeam == null || !"sb_allies".equals(curTeam.getName())) {
                    String sk = g.getScoreboardName();
                    if (sk != null && !sk.isEmpty()) {
                        sb.addPlayerToTeam(sk, alliesTeam);
                    }
                }
            }
            if (gt.startsWith("recruits:")) {
                Method mGetState = lookupMethod(RECRUIT_GET_STATE, g.getClass(), "getState");
                Method mSetAggro = lookupMethod(RECRUIT_SET_AGGRO, g.getClass(), "setAggroState", int.class);
                if (mGetState != null && mSetAggro != null) {
                    try {
                        Object st = mGetState.invoke(g);
                        if (st instanceof Number num && num.intValue() != 1) {
                            mSetAggro.invoke(g, 1);
                        }
                    } catch (Throwable ignored) {
                    }
                }
                if (checkArrows && ("recruits:bowman".equals(gt) || "recruits:crossbowman".equals(gt))) {
                    Method mGetInv = lookupMethod(RECRUIT_GET_INV, g.getClass(), "getInventory");
                    if (mGetInv != null) {
                        try {
                            Object invObj = mGetInv.invoke(g);
                            if (invObj instanceof Container inv) {
                                if (inv.countItem(Items.ARROW) < 16) {
                                    Method mAdd = lookupMethod(INV_ADD_ITEM, invObj.getClass(), "addItem", ItemStack.class);
                                    if (mAdd != null) {
                                        mAdd.invoke(invObj, new ItemStack(Items.ARROW, 64));
                                    }
                                }
                            }
                        } catch (Throwable ignored) {
                        }
                    }
                }
            }

            Set<String> gTags = g.getTags();
            boolean isBaseGuard = gTags.contains("sb_base_guard")
                    && !gTags.contains("sb_hired_guard")
                    && !gTags.contains("sb_lane_friendly")
                    && !gTags.contains("sb_tactical_ai");

            if (!isPaused && isBaseGuard) {
                double hDist = Math.hypot(g.getX() - (cx + 0.5), g.getZ() - (cz + 0.5));
                if (hDist > 80.0) {
                    double rx = cx + ((gi % 2 == 0) ? 14.5 : -14.5);
                    double rz = cz + (((gi / 2) % 2 == 0) ? 14.5 : -14.5);
                    g.setTarget(null);
                    g.getNavigation().stop();
                    g.setPos(rx, cy + 0.2, rz);
                    g.resetFallDistance();
                }
            }

            LivingEntity curTgt = g.getTarget();
            if (curTgt != null) {
                boolean dropDistant = false;
                if (isBaseGuard && curTgt.isAlive()) {
                    double tgtDist = Math.hypot(curTgt.getX() - (cx + 0.5), curTgt.getZ() - (cz + 0.5));
                    if (tgtDist > 72.0) {
                        dropDistant = true;
                    }
                }
                if (isPaused || (curTgt instanceof ServerPlayer) || isFriendlyDefender(curTgt) || !curTgt.isAlive() || dropDistant) {
                    g.setTarget(null);
                    g.setLastHurtByMob(null);
                    g.setLastHurtByPlayer(null);
                    curTgt = null;
                    if (dropDistant) {
                        g.getNavigation().moveTo(cx + 0.5, cy, cz + 0.5, 1.18);
                    }
                }
            }

            if (!isPaused && curTgt == null) {
                LivingEntity best = null;
                if (!mobs.isEmpty()) {
                    double bestD2 = 42.0 * 42.0;
                    double gx = g.getX();
                    double gy = g.getY();
                    double gz = g.getZ();
                    for (int mi = 0; mi < mobs.size(); mi++) {
                        LivingEntity m = mobs.get(mi);
                        if (m.getY() < (cy - 3.0) || Math.abs(m.getY() - gy) > 8.0) continue;
                        double dx = m.getX() - gx;
                        double dz = m.getZ() - gz;
                        double d2 = dx * dx + dz * dz;
                        if (d2 < bestD2) {
                            bestD2 = d2;
                            best = m;
                        }
                    }
                }
                if (best != null) {
                    g.setTarget(best);
                } else if (isBaseGuard) {
                    if (nearestCoreThreat != null) {
                        g.setTarget(nearestCoreThreat);
                        g.getNavigation().moveTo(nearestCoreThreat, 1.22);
                    } else {
                        double hDist = Math.hypot(g.getX() - (cx + 0.5), g.getZ() - (cz + 0.5));
                        if (hDist > 34.0 && (tickCount % 20 == 0 || !g.getNavigation().isInProgress())) {
                            g.getNavigation().moveTo(cx + 0.5, cy, cz + 0.5, 1.15);
                        }
                    }
                }
            }
            processed++;
        }
        return processed;
    }

    private static boolean isSpecialInfected(Entity ent) {
        if (!(ent instanceof LivingEntity le) || !le.isAlive()) return false;
        String eid = entityIdOf(ent);
        if (eid.startsWith("mutantmonsters:")) return true;
        if (eid.startsWith("undead_revamp2:")) {
            return !"undead_revamp2:propball_1".equals(eid)
                    && !"undead_revamp2:crackleball".equals(eid)
                    && !"undead_revamp2:weakspot".equals(eid);
        }
        if (ent.getTags().contains("sb_apex_boss")) return true;
        return (ent instanceof Monster) && le.getMaxHealth() >= 60.0f;
    }

    private record EliteCandidate(LivingEntity entity, double distSq) {
    }

    public static String sanitizeEliteBaseLabel(String raw, String fallback) {
        String safeFallback = (fallback != null && !fallback.isBlank()) ? fallback.trim() : "Elite";
        if (raw == null || raw.isBlank()) return safeFallback;
        String clean = raw
                .replaceAll("§[0-9a-fk-orA-FK-OR]", "")
                .replaceAll("(?:\\s*\\[\\d+/\\d+\\])+", "")
                .replaceAll("^(?:特感・\\s*)+", "")
                .trim();
        if (clean.isEmpty() || clean.length() > 40) {
            return safeFallback;
        }
        return clean;
    }

    private static String resolveCleanEliteLabel(LivingEntity mob, String eid) {
        String mapped = ELITE_NAMES_ZH.get(eid);
        if (mapped != null) return mapped;
        String cached = ELITE_BASE_TITLE_CACHE.get(mob);
        if (cached != null && !cached.isEmpty()
                && !cached.contains("特感・特感・")
                && !cached.matches(".*\\[\\d+/\\d+\\].*")) {
            return cached;
        }
        String typeFallback = mob.getType().getDescription().getString();
        String raw = (mob.hasCustomName() && mob.getCustomName() != null)
                ? mob.getCustomName().getString()
                : typeFallback;
        String clean = sanitizeEliteBaseLabel(raw, typeFallback);
        String finalLabel = clean.startsWith("[") ? clean : ("特感・" + clean);
        ELITE_BASE_TITLE_CACHE.put(mob, finalLabel);
        return finalLabel;
    }

    private static void repairCorruptedMobNameIfNeeded(LivingEntity mob) {
        if (mob == null || !mob.hasCustomName() || mob.getCustomName() == null) return;
        String nameStr = mob.getCustomName().getString();
        if (nameStr == null || nameStr.isEmpty()) return;
        boolean looksCorrupted = nameStr.contains("特感・特感・")
                || nameStr.matches(".*\\[\\d+/\\d+\\].*\\[\\d+/\\d+\\].*");
        if (!looksCorrupted) return;
        String eid = entityIdOf(mob);
        String label = resolveCleanEliteLabel(mob, eid);
        float rawHp = mob.getHealth();
        float rawMax = mob.getMaxHealth();
        if (!Float.isFinite(rawHp) || !Float.isFinite(rawMax) || rawMax <= 0.0f) {
            mob.setCustomName(Component.literal(label));
            return;
        }
        int hp = Math.max(0, Math.round(rawHp));
        int maxHp = Math.max(1, Math.round(rawMax));
        boolean isRed = mob.getTags().contains("sb_apex_boss") || maxHp >= 120;
        mob.setCustomName(Component.literal((isRed ? "§c§l" : "§d§l") + label + " §f[" + hp + "/" + maxHp + "]"));
    }

    public static int updateEliteBossbars(MinecraftServer srv, ServerLevel level) {
        if (srv == null || level == null) return 0;
        CustomBossEvents cbe = srv.getCustomBossEvents();
        if (cbe == null) return 0;
        String[] slotCache = ELITE_BAR_CACHE.computeIfAbsent(srv, s -> new String[3]);

        List<ServerPlayer> allPlayers = srv.getPlayerList().getPlayers();
        if (allPlayers == null || allPlayers.isEmpty()) {
            for (int s = 0; s < 3; s++) {
                ResourceLocation barId = ResourceLocation.fromNamespaceAndPath("starfall", "elite_" + s);
                CustomBossEvent oldBar = cbe.get(barId);
                if (oldBar != null) {
                    oldBar.removeAllPlayers();
                    cbe.remove(oldBar);
                }
                slotCache[s] = null;
                ACTIVE_ELITE_SLOTS[s] = false;
            }
            return 0;
        }

        Map<UUID, LivingEntity> seen = new HashMap<>();
        List<EliteCandidate> candidates = new ArrayList<>();
        for (int pi = 0; pi < allPlayers.size(); pi++) {
            ServerPlayer pl = allPlayers.get(pi);
            if (pl == null || pl.isSpectator() || pl.serverLevel() != level) continue;
            double px = pl.getX();
            double py = pl.getY();
            double pz = pl.getZ();
            AABB box = new AABB(px - 48.0, py - 24.0, pz - 48.0, px + 48.0, py + 32.0, pz + 48.0);
            List<LivingEntity> list = level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive);
            for (int ei = 0; ei < list.size(); ei++) {
                LivingEntity ent = list.get(ei);
                repairCorruptedMobNameIfNeeded(ent);
                if (!isSpecialInfected(ent)) continue;
                if (seen.putIfAbsent(ent.getUUID(), ent) != null) continue;
                double dx = ent.getX() - px;
                double dy = ent.getY() - py;
                double dz = ent.getZ() - pz;
                candidates.add(new EliteCandidate(ent, dx * dx + dy * dy + dz * dz));
            }
        }

        candidates.sort(Comparator.comparingDouble(EliteCandidate::distSq));
        for (int slot = 0; slot < 3; slot++) {
            ResourceLocation barId = ResourceLocation.fromNamespaceAndPath("starfall", "elite_" + slot);
            CustomBossEvent oldBar = cbe.get(barId);
            if (oldBar != null) {
                oldBar.removeAllPlayers();
                cbe.remove(oldBar);
            }
            slotCache[slot] = null;
            ACTIVE_ELITE_SLOTS[slot] = false;
        }
        int updatedHeads = Math.min(8, candidates.size());
        for (int ci = 0; ci < updatedHeads; ci++) {
            LivingEntity mob = candidates.get(ci).entity();
            String eid = entityIdOf(mob);
            String label = resolveCleanEliteLabel(mob, eid);
            float rawHp = mob.getHealth();
            float rawMax = mob.getMaxHealth();
            if (!Float.isFinite(rawHp) || !Float.isFinite(rawMax) || rawMax <= 0.0f) continue;
            int hp = Math.max(0, Math.round(rawHp));
            int maxHp = Math.max(1, Math.round(rawMax));
            boolean isRed = mob.getTags().contains("sb_apex_boss") || maxHp >= 120;
            String titleText = (isRed ? "§c§l" : "§d§l") + label + " §f[" + hp + "/" + maxHp + "]";
            if (!mob.hasCustomName() || mob.getCustomName() == null || !titleText.equals(mob.getCustomName().getString())) {
                mob.setCustomName(Component.literal(titleText));
            }
            mob.setCustomNameVisible(true);
        }
        return candidates.size();
    }

    private record PileEntry(LivingEntity ent, double distSq, float maxHp) {
    }

    public static int pruneChunkLoadedMobPiles(ServerLevel level, int maxPerChunk, int maxLaneEnemies, int maxLaneFriendlies) {
        if (level == null) return 0;
        List<ServerPlayer> players = new ArrayList<>();
        for (ServerPlayer sp : level.players()) {
            if (sp != null && sp.isAlive() && !sp.isSpectator()) {
                players.add(sp);
            }
        }

        List<PileEntry> laneEnemies = new ArrayList<>();
        List<PileEntry> laneFriendlies = new ArrayList<>();
        Map<Long, List<PileEntry>> byChunk = new HashMap<>();
        int pruned = 0;

        for (Entity ent : level.getAllEntities()) {
            if (!(ent instanceof LivingEntity le) || !le.isAlive() || ent instanceof Player) continue;
            if (hasAnyTag(ent, PILE_EXCLUDED_TAGS)) continue;
            Set<String> tags = ent.getTags();
            double ex = ent.getX();
            double ez = ent.getZ();
            double minPlDistSq = players.isEmpty() ? 0.0 : Double.MAX_VALUE;
            for (int pi = 0; pi < players.size(); pi++) {
                ServerPlayer pl = players.get(pi);
                double dx = ex - pl.getX();
                double dz = ez - pl.getZ();
                double d2 = dx * dx + dz * dz;
                if (d2 < minPlDistSq) minPlDistSq = d2;
            }
            boolean isLaneE = tags != null && (tags.contains("sb_lane_enemy") || tags.contains("sb_cap_defender"));
            if (isLaneE && !players.isEmpty() && minPlDistSq > (115.0 * 115.0)) {
                try {
                    le.discard();
                    pruned++;
                } catch (Throwable ignored) {
                }
                continue;
            }
            float mhp = le.getMaxHealth();
            PileEntry entry = new PileEntry(le, minPlDistSq, Float.isFinite(mhp) ? mhp : 20.0f);
            if (isLaneE) {
                laneEnemies.add(entry);
            } else if (tags != null && tags.contains("sb_lane_friendly")) {
                laneFriendlies.add(entry);
            }
            if (isHostileEnemy(ent)) {
                long cKey = (((long) (ent.getBlockX() >> 4)) << 32) ^ ((ent.getBlockZ() >> 4) & 0xffffffffL);
                byChunk.computeIfAbsent(cKey, k -> new ArrayList<>()).add(entry);
            }
        }

        Comparator<PileEntry> evictOrder = Comparator
                .comparingDouble((PileEntry p) -> -p.distSq())
                .thenComparingDouble(PileEntry::maxHp);

        int chunkCap = Math.max(4, maxPerChunk);
        for (List<PileEntry> chunkList : byChunk.values()) {
            if (chunkList.size() <= chunkCap) continue;
            chunkList.sort(evictOrder);
            int excess = chunkList.size() - chunkCap;
            for (int i = 0; i < excess; i++) {
                LivingEntity target = chunkList.get(i).ent();
                if (!target.isAlive()) continue;
                try {
                    target.discard();
                    pruned++;
                } catch (Throwable ignored) {
                }
            }
        }

        int enemyCap = Math.max(12, maxLaneEnemies);
        if (laneEnemies.size() > enemyCap) {
            laneEnemies.sort(evictOrder);
            int excessE = laneEnemies.size() - enemyCap;
            for (int i = 0; i < excessE; i++) {
                LivingEntity target = laneEnemies.get(i).ent();
                if (!target.isAlive()) continue;
                try {
                    target.discard();
                    pruned++;
                } catch (Throwable ignored) {
                }
            }
        }

        int friendlyCap = Math.max(12, maxLaneFriendlies);
        if (laneFriendlies.size() > friendlyCap) {
            laneFriendlies.sort(evictOrder);
            int excessF = laneFriendlies.size() - friendlyCap;
            for (int i = 0; i < excessF; i++) {
                LivingEntity target = laneFriendlies.get(i).ent();
                if (!target.isAlive()) continue;
                try {
                    target.discard();
                    pruned++;
                } catch (Throwable ignored) {
                }
            }
        }

        return pruned;
    }

    public static boolean isWarfrontOutpostCapturer(Entity e) {
        if (e == null || !e.isAlive()) return false;
        Set<String> tags = e.getTags();
        return tags.contains("sb_lane_enemy")
                || tags.contains("sb_cap_defender")
                || tags.contains("sb_citadel_raider")
                || tags.contains("sb_aa_trooper");
    }

    public static int[] countOutpostEntities(ServerLevel level, int ox, int oy, int oz) {
        if (level == null || !level.isLoaded(new BlockPos(ox, oy, oz))) {
            return new int[]{0, 0, 0};
        }
        AABB box = new AABB(ox - 18.0, oy - 2.0, oz - 18.0, ox + 18.0, oy + 14.0, oz + 18.0);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, box, Entity::isAlive);
        int fIn = 0;
        int eIn = 0;
        int contested = 0;
        for (int i = 0; i < ents.size(); i++) {
            Entity e = ents.get(i);
            if (e.getY() < oy - 1.5) continue;
            Set<String> tags = e.getTags();
            boolean isWarfrontCapturer = isWarfrontOutpostCapturer(e);
            if (isWarfrontCapturer) {
                contested++;
            }
            if (tags.contains("sb_lane_friendly") || tags.contains("sb_base_guard") || tags.contains("sb_hired_guard")) {
                fIn++;
            } else if (isWarfrontCapturer) {
                eIn++;
            }
        }
        return new int[]{fIn, eIn, contested};
    }

    public static int applyGuardAugmentAura(ServerLevel level, int cx, int cy, int cz) {
        if (level == null) return 0;
        AABB box = new AABB(cx - 96.0, cy - 16.0, cz - 96.0, cx + 96.0, cy + 32.0, cz + 96.0);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive);
        int buffed = 0;
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity le = ents.get(i);
            if (!hasAnyTag(le, GUARD_AURA_TAGS)) continue;
            le.addEffect(new MobEffectInstance(MobEffects.DAMAGE_RESISTANCE, 100, 0, false, false));
            le.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 100, 0, false, false));
            buffed++;
        }
        return buffed;
    }

    public static int applyVisorRecon(ServerLevel level, ServerPlayer player, int tier) {
        if (level == null || player == null || !player.isAlive()) return 0;
        player.addEffect(new MobEffectInstance(MobEffects.NIGHT_VISION, 300, 0, false, false));
        if (tier < 2) return 0;
        double rad = tier >= 3 ? 72.0 : 48.0;
        AABB box = new AABB(
                player.getX() - rad, player.getY() - 24.0, player.getZ() - rad,
                player.getX() + rad, player.getY() + 28.0, player.getZ() + rad
        );
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive);
        int lit = 0;
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity le = ents.get(i);
            if (isHostileEnemy(le) && !isFriendlyDefender(le)) {
                if (!le.hasGlowingTag()) {
                    le.setGlowingTag(true);
                }
                lit++;
            }
        }
        return lit;
    }

    public static int triggerMineAt(ServerLevel level, double mx, double my, double mz, float damage) {
        if (level == null || !level.isLoaded(BlockPos.containing(mx, my, mz))) return -1;
        AABB trigBox = new AABB(mx - 2.3, my - 1.0, mz - 2.3, mx + 3.3, my + 3.0, mz + 3.3);
        List<LivingEntity> trigEnts = level.getEntitiesOfClass(LivingEntity.class, trigBox, Entity::isAlive);
        boolean hasHostile = false;
        for (int i = 0; i < trigEnts.size(); i++) {
            LivingEntity e = trigEnts.get(i);
            if (e instanceof ServerPlayer) continue;
            String eid = entityIdOf(e);
            if (eid.startsWith("superbwarfare:") || isFriendlyDefender(e)) continue;
            if (isHostileEnemy(e)) {
                hasHostile = true;
                break;
            }
        }
        if (!hasHostile) return -1;

        AABB blastBox = new AABB(mx - 4.0, my - 1.5, mz - 4.0, mx + 5.0, my + 4.0, mz + 5.0);
        List<LivingEntity> blastEnts = level.getEntitiesOfClass(LivingEntity.class, blastBox, Entity::isAlive);
        int kills = 0;
        for (int i = 0; i < blastEnts.size(); i++) {
            LivingEntity be = blastEnts.get(i);
            if (be instanceof ServerPlayer) continue;
            String beid = entityIdOf(be);
            if (beid.startsWith("superbwarfare:") || isFriendlyDefender(be)) continue;
            if (!isHostileEnemy(be)) continue;
            be.hurt(level.damageSources().generic(), damage);
            if (!be.isAlive() || be.getHealth() <= 0.0f) {
                kills++;
            }
        }
        level.sendParticles(ParticleTypes.EXPLOSION, mx + 0.5, my + 0.8, mz + 0.5, 4, 0.6, 0.4, 0.6, 0.05);
        level.sendParticles(ParticleTypes.FLAME, mx + 0.5, my + 0.5, mz + 0.5, 16, 1.4, 0.5, 1.4, 0.08);
        return kills;
    }

    private static SimpleParticleType resolveSimpleParticle(String particleId) {
        if (particleId == null || particleId.isBlank()) return null;
        ResourceLocation rl = ResourceLocation.tryParse(particleId.trim());
        if (rl == null) return null;
        ParticleType<?> pt = BuiltInRegistries.PARTICLE_TYPE.get(rl);
        return (pt instanceof SimpleParticleType spt) ? spt : null;
    }

    public static boolean spawnBeamParticles(
            ServerLevel level,
            double x1,
            double y1,
            double z1,
            double x2,
            double y2,
            double z2,
            String particleId,
            int steps
    ) {
        if (level == null || steps <= 0) return false;
        SimpleParticleType spt = resolveSimpleParticle(particleId);
        if (spt == null) return false;
        for (int s = 1; s <= steps; s++) {
            double t = (double) s / (steps + 1);
            double px = x1 + (x2 - x1) * t;
            double py = y1 + (y2 - y1) * t;
            double pz = z1 + (z2 - z1) * t;
            level.sendParticles(spt, px, py, pz, 1, 0.0, 0.0, 0.0, 0.0);
        }
        return true;
    }

    public static boolean spawnParticleRing(
            ServerLevel level,
            String particleId,
            double cx,
            double cy,
            double cz,
            double radius,
            int count
    ) {
        if (level == null || count <= 0) return false;
        SimpleParticleType spt = resolveSimpleParticle(particleId);
        if (spt == null) return false;
        for (int i = 0; i < count; i++) {
            double ang = ((double) i / count) * Math.PI * 2.0;
            double px = cx + Math.cos(ang) * radius;
            double pz = cz + Math.sin(ang) * radius;
            level.sendParticles(spt, px, cy, pz, 1, 0.1, 0.2, 0.1, 0.01);
        }
        return true;
    }

    public static boolean shouldCancelFriendlyFire(Entity victim, DamageSource source) {
        if (victim == null || source == null) return false;
        Entity att = source.getEntity();
        if (att == null) {
            Entity imm = source.getDirectEntity();
            if (imm != null) {
                if (imm instanceof Projectile proj && proj.getOwner() != null) {
                    att = proj.getOwner();
                } else {
                    Method mOwner = lookupMethod(ENTITY_GET_OWNER, imm.getClass(), "getOwner");
                    if (mOwner != null) {
                        try {
                            Object o = mOwner.invoke(imm);
                            if (o instanceof Entity oe) att = oe;
                        } catch (Throwable ignored) {
                        }
                    }
                    if (att == null) att = imm;
                }
            }
        }
        if (att == null) return false;

        boolean vicIsPl = victim instanceof Player;
        boolean attIsPl = att instanceof Player;
        boolean vicFr = isFriendlyDefender(victim);
        boolean attFr = isFriendlyDefender(att);

        if (vicFr && (attIsPl || attFr)) {
            if (victim instanceof Mob mob) mob.setTarget(null);
            if (victim instanceof LivingEntity le) {
                le.setLastHurtByMob(null);
                le.setLastHurtByPlayer(null);
            }
            return true;
        }
        if ((vicIsPl && attIsPl && victim != att) || (vicIsPl && attFr)) {
            if (attFr) {
                if (att instanceof Mob mob) mob.setTarget(null);
                if (att instanceof LivingEntity le) {
                    le.setLastHurtByMob(null);
                    le.setLastHurtByPlayer(null);
                }
                Method mSetAggro = lookupMethod(RECRUIT_SET_AGGRO, att.getClass(), "setAggroState", int.class);
                if (mSetAggro != null) {
                    try {
                        mSetAggro.invoke(att, 1);
                    } catch (Throwable ignored) {
                    }
                }
            }
            return true;
        }
        boolean vicHostile = !vicIsPl && !vicFr && isHostileEnemy(victim);
        boolean attHostile = !attIsPl && !attFr && isHostileEnemy(att);
        if (vicHostile && attHostile && victim != att) {
            if (victim instanceof Mob mob) mob.setTarget(null);
            if (victim instanceof LivingEntity le) {
                le.setLastHurtByMob(null);
                le.setLastHurtByPlayer(null);
            }
            if (att instanceof Mob am && am.getTarget() == victim) {
                am.setTarget(null);
            }
            return true;
        }
        return false;
    }

    public static int ensureAllPlayersAllied(MinecraftServer srv) {
        if (srv == null) return 0;
        ServerScoreboard sb = srv.getScoreboard();
        if (sb == null) return 0;
        CompoundTag kjsPd = getServerKjsPersistentData(srv);
        boolean ffEnabled = (kjsPd == null || !kjsPd.contains("sb_friendly_fire"))
                ? true
                : kjsPd.getBoolean("sb_friendly_fire");
        StarfallVehicleFleetHelper.setServerPvpFriendlyFire(ffEnabled);
        PlayerTeam team = sb.getPlayerTeam("sb_allies");
        if (team == null) {
            team = sb.addPlayerTeam("sb_allies");
            team.setAllowFriendlyFire(ffEnabled);
            team.setCollisionRule(Team.CollisionRule.PUSH_OTHER_TEAMS);
        } else if (team.isAllowFriendlyFire() != ffEnabled) {
            team.setAllowFriendlyFire(ffEnabled);
        }
        int checked = 0;
        List<ServerPlayer> players = srv.getPlayerList().getPlayers();
        for (int i = 0; i < players.size(); i++) {
            ServerPlayer pl = players.get(i);
            if (pl == null) continue;
            Team cur = pl.getTeam();
            if (cur == null || !"sb_allies".equals(cur.getName())) {
                String sk = pl.getScoreboardName();
                if (sk != null && !sk.isEmpty()) {
                    sb.addPlayerToTeam(sk, team);
                }
            }
            checked++;
        }
        return checked;
    }

    private record TurretTarget(LivingEntity entity, double score) {
    }

    public static int[] tickBaseTurretNetwork(
            ServerLevel level,
            int cx,
            int cy,
            int cz,
            int wallR,
            int lv,
            String mode,
            boolean powered,
            float dmg,
            int maxShots
    ) {
        if (level == null || lv <= 0 || !powered) return new int[]{0, 0};
        int range = wallR + 18 + lv * 8;
        AABB box = new AABB(cx - range, cy - 12.0, cz - range, cx + range, cy + 44.0, cz + range);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive);
        List<TurretTarget> targets = new ArrayList<>();
        String m = mode != null ? mode : "balanced";
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity e = ents.get(i);
            String eid = entityIdOf(e);
            if (e instanceof Player || isFriendlyDefender(e)) {
                if (powered && eid.startsWith("tacz_turrets:")) {
                    float ch = e.getHealth();
                    float mh = e.getMaxHealth();
                    if (ch > 0.0f && ch < mh) {
                        e.setHealth(Math.min(mh, ch + lv * 1.5f));
                    }
                }
                continue;
            }
            if (!isHostileEnemy(e)) continue;
            double score = 100.0;
            if ("aa".equals(m)) {
                if (e.getY() >= cy + 5.0 || e.getTags().contains("sb_tri_air")) {
                    score += 200.0;
                }
            } else if ("ap".equals(m)) {
                score += Math.min(250.0, e.getHealth() * 3.0);
            }
            targets.add(new TurretTarget(e, score));
        }
        if (targets.isEmpty() || maxShots <= 0) return new int[]{0, 0};
        targets.sort((a, b) -> Double.compare(b.score(), a.score()));

        int shots = Math.min(maxShots, targets.size());
        int kills = 0;
        for (int si = 0; si < shots; si++) {
            LivingEntity t = targets.get(si).entity();
            double tx = t.getX();
            double ty = t.getY() + 1.0;
            double tz = t.getZ();
            int sx = cx + (tx >= cx ? wallR : -wallR);
            int sz = cz + (tz >= cz ? wallR : -wallR);
            spawnBeamParticles(level, sx + 0.5, cy + 6.0, sz + 0.5, tx, ty, tz, "minecraft:crit", 6);
            t.hurt(level.damageSources().generic(), dmg);
            if (!t.isAlive() || t.getHealth() <= 0.0f) {
                kills++;
            }
        }
        return new int[]{shots, kills};
    }

    public static int countAliveCitadelGuards(ServerLevel level, int rx, int ry, int rz) {
        if (level == null || !level.isLoaded(new BlockPos(rx, ry, rz))) return 0;
        AABB box = new AABB(rx - 80.0, ry - 24.0, rz - 80.0, rx + 80.0, ry + 48.0, rz + 80.0);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, box, Entity::isAlive);
        int cnt = 0;
        for (int i = 0; i < ents.size(); i++) {
            Set<String> tags = ents.get(i).getTags();
            if (tags.contains("sb_citadel_guard") || tags.contains("sb_citadel_boss")) {
                cnt++;
            }
        }
        return cnt;
    }

    public static boolean spawnParticleCloud(
            ServerLevel level,
            String particleId,
            double x,
            double y,
            double z,
            double dx,
            double dy,
            double dz,
            double speed,
            int count
    ) {
        if (level == null || count <= 0) return false;
        SimpleParticleType spt = resolveSimpleParticle(particleId);
        if (spt == null) return false;
        level.sendParticles(spt, x, y, z, count, dx, dy, dz, speed);
        return true;
    }

    public static boolean spawnVortexParticles(ServerLevel level, double vx, double vy, double vz, int tick) {
        if (level == null) return false;
        SimpleParticleType spt = resolveSimpleParticle("minecraft:cloud");
        if (spt == null) return false;
        for (int step = 0; step < 14; step++) {
            double ang = (tick * 0.35) + (step * 0.85);
            double r = 1.2 + (step * 0.24);
            double px = vx + 0.5 + Math.cos(ang) * r;
            double py = vy + 0.6 + step;
            double pz = vz + 0.5 + Math.sin(ang) * r;
            level.sendParticles(spt, px, py, pz, 3, 0.3, 0.2, 0.3, 0.02);
        }
        return true;
    }

    public static int applyVortexSwirlToHostiles(ServerLevel level, double vx, double vy, double vz) {
        if (level == null) return 0;
        AABB box = new AABB(vx - 14.0, vy - 4.0, vz - 14.0, vx + 14.0, vy + 16.0, vz + 14.0);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, StarfallServerHotpaths::isHostileEnemy);
        int swirled = 0;
        for (int i = 0; i < ents.size(); i++) {
            LivingEntity ent = ents.get(i);
            if (isFriendlyDefender(ent)) continue;
            double dx = ent.getX() - (vx + 0.5);
            double dz = ent.getZ() - (vz + 0.5);
            double d = Math.max(1.0, Math.sqrt(dx * dx + dz * dz));
            ent.setDeltaMovement((-dz / d) * 0.45, 0.62, (dx / d) * 0.45);
            ent.hurtMarked = true;
            swirled++;
        }
        return swirled;
    }

    public static int[] tickNightMobClarity(
            ServerLevel level,
            int cx,
            int cy,
            int cz,
            int wallR,
            String[] dirs,
            boolean enableFinalRadar
    ) {
        if (level == null) return new int[]{0, 0, 0, 0, 0};
        AABB box = new AABB(cx - 96.0, cy - 32.0, cz - 96.0, cx + 96.0, cy + 48.0, cz + 96.0);
        List<LivingEntity> list = level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive);
        List<ServerPlayer> pls = level.players();
        List<LivingEntity> raiders = new ArrayList<>();
        int relocated = 0;
        int highlighted = 0;
        ThreadLocalRandom rng = ThreadLocalRandom.current();

        for (int i = 0; i < list.size(); i++) {
            LivingEntity e = list.get(i);
            if (!isHostileEnemy(e) || isFriendlyDefender(e)) continue;
            if (hasAnyTag(e, CAP_EXCLUDED_TAGS)) continue;
            double ex = e.getX();
            double ey = e.getY();
            double ez = e.getZ();
            if (!Double.isFinite(ex) || !Double.isFinite(ey) || !Double.isFinite(ez)) continue;
            double distCore = Math.hypot(ex - cx, ez - cz);
            boolean nearPlayer = false;
            for (int pi = 0; pi < pls.size(); pi++) {
                ServerPlayer pl = pls.get(pi);
                if (pl != null && pl.isAlive()) {
                    double dxp = pl.getX() - ex;
                    double dzp = pl.getZ() - ez;
                    if ((dxp * dxp + dzp * dzp) <= 1024.0) {
                        nearPlayer = true;
                        break;
                    }
                }
            }
            if ((ey < (cy - 10.0) || distCore > Math.max(68.0, wallR + 22.0)) && !nearPlayer) {
                String d = (dirs != null && dirs.length > 0) ? dirs[rng.nextInt(dirs.length)] : "south";
                int rMin = wallR + 10;
                int rMax = wallR + 18;
                double dist = rMin + rng.nextInt(Math.max(1, rMax - rMin + 1));
                double baseAng = switch (d != null ? d : "south") {
                    case "east" -> 0.0;
                    case "west" -> Math.PI;
                    case "north" -> -Math.PI * 0.5;
                    default -> Math.PI * 0.5;
                };
                double jitter = (rng.nextDouble() - 0.5) * 0.9;
                int px = (int) Math.round(cx + Math.cos(baseAng + jitter) * dist);
                int pz = (int) Math.round(cz + Math.sin(baseAng + jitter) * dist);
                if (level.isLoaded(new BlockPos(px, cy, pz))) {
                    int py = Math.max(50, level.getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, px, pz));
                    e.teleportTo(px + 0.5, py + 0.2, pz + 0.5);
                    e.setDeltaMovement(0.0, 0.0, 0.0);
                    relocated++;
                }
            }
            raiders.add(e);
        }

        int sampleDirCode = 0;
        int sampleDist = 0;
        if (enableFinalRadar && raiders.size() >= 1 && raiders.size() <= 6) {
            double bestDist = Double.MAX_VALUE;
            for (int ri = 0; ri < raiders.size(); ri++) {
                LivingEntity re = raiders.get(ri);
                try {
                    re.addEffect(new MobEffectInstance(MobEffects.GLOWING, 140, 0, false, false));
                    highlighted++;
                } catch (Throwable ignored) {
                }
                double dx = re.getX() - cx;
                double dz = re.getZ() - cz;
                double dist = Math.hypot(dx, dz);
                if (dist < bestDist) {
                    bestDist = dist;
                    sampleDist = (int) Math.round(dist);
                    if (Math.abs(dx) >= Math.abs(dz)) {
                        sampleDirCode = dx >= 0.0 ? 1 : 2;
                    } else {
                        sampleDirCode = dz >= 0.0 ? 3 : 4;
                    }
                }
            }
        }
        return new int[]{raiders.size(), relocated, highlighted, sampleDirCode, sampleDist};
    }

    private static final ConcurrentHashMap<UUID, Integer> AA_WARN_LAST_TICK = new ConcurrentHashMap<>();

    public static int[] tickAntiArmorTroopers(
            ServerLevel level,
            int cx,
            int cy,
            int cz,
            int tick,
            boolean force
    ) {
        if (level == null) return new int[]{0, 0, 0};
        Set<Integer> seenIds = new HashSet<>();
        List<LivingEntity> troopers = new ArrayList<>();
        AABB baseBox = new AABB(cx - 96.0, cy - 48.0, cz - 96.0, cx + 96.0, cy + 48.0, cz + 96.0);
        for (LivingEntity e : level.getEntitiesOfClass(LivingEntity.class, baseBox, Entity::isAlive)) {
            if (e.getTags().contains("sb_anti_armor") && seenIds.add(e.getId())) {
                troopers.add(e);
            }
        }
        List<ServerPlayer> pls = level.players();
        for (int pi = 0; pi < pls.size(); pi++) {
            ServerPlayer pl = pls.get(pi);
            if (pl == null || !pl.isAlive()) continue;
            AABB pBox = new AABB(pl.getX() - 64.0, pl.getY() - 32.0, pl.getZ() - 64.0, pl.getX() + 64.0, pl.getY() + 32.0, pl.getZ() + 64.0);
            for (LivingEntity e : level.getEntitiesOfClass(LivingEntity.class, pBox, Entity::isAlive)) {
                if (e.getTags().contains("sb_anti_armor") && seenIds.add(e.getId())) {
                    troopers.add(e);
                }
            }
        }
        if (force) {
            for (Entity e : level.getAllEntities()) {
                if (e instanceof LivingEntity le && le.isAlive()
                        && le.getTags().contains("sb_anti_armor") && seenIds.add(le.getId())) {
                    troopers.add(le);
                }
            }
        }

        int locks = 0;
        int shots = 0;
        for (int ti = 0; ti < troopers.size(); ti++) {
            LivingEntity tr = troopers.get(ti);
            double tx = tr.getX();
            double ty = tr.getY();
            double tz = tr.getZ();
            if (!Double.isFinite(tx) || !Double.isFinite(ty) || !Double.isFinite(tz)) continue;

            if (!force && StarfallStructurizeBridge.getEntityInt(tr, "sb_aa_cd_tick") > tick) continue;

            Entity target = null;
            boolean targetIsVehicle = false;
            double bestD2 = 28.0 * 28.0;
            AABB scanBox = new AABB(tx - 28.0, ty - 12.0, tz - 28.0, tx + 28.0, ty + 16.0, tz + 28.0);
            for (Entity cand : level.getEntitiesOfClass(Entity.class, scanBox, Entity::isAlive)) {
                if (isSupportedVehicleId(entityIdOf(cand))
                        && (cand instanceof LivingEntity || lookupMethod(ENTITY_GET_MAX_HEALTH, cand.getClass(), "getMaxHealth") != null)) {
                    if (!(cand instanceof LivingEntity)) {
                        Method mGetH = lookupMethod(ENTITY_GET_HEALTH, cand.getClass(), "getHealth");
                        if (mGetH != null) {
                            try {
                                if (((Number) mGetH.invoke(cand)).floatValue() <= 0.0f) continue;
                            } catch (Throwable ignored) {
                            }
                        }
                    }
                    if (!force && !tr.hasLineOfSight(cand)) continue;
                    double d2 = (cand.getX() - tx) * (cand.getX() - tx) + (cand.getZ() - tz) * (cand.getZ() - tz);
                    if (d2 <= bestD2) {
                        bestD2 = d2;
                        target = cand;
                        targetIsVehicle = true;
                    }
                }
            }
            if (target == null) {
                double bestP2 = 24.0 * 24.0;
                for (int pi = 0; pi < pls.size(); pi++) {
                    ServerPlayer pl = pls.get(pi);
                    if (pl == null || !pl.isAlive() || pl.isSpectator() || pl.isCreative()) continue;
                    if (!force && !tr.hasLineOfSight(pl)) continue;
                    double d2 = (pl.getX() - tx) * (pl.getX() - tx) + (pl.getZ() - tz) * (pl.getZ() - tz);
                    if (d2 <= bestP2) {
                        bestP2 = d2;
                        target = pl;
                    }
                }
            }
            if (target == null) {
                StarfallStructurizeBridge.setEntityInt(tr, "sb_aa_lock_tick", 0);
                continue;
            }

            double kx = target.getX();
            double ky = target.getY() + 1.0;
            double kz = target.getZ();
            int lockUntil = StarfallStructurizeBridge.getEntityInt(tr, "sb_aa_lock_tick");
            if (!force && lockUntil == 0) {
                StarfallStructurizeBridge.setEntityInt(tr, "sb_aa_lock_tick", tick + 40);
                locks++;
                spawnBeamParticles(level, tx, ty + 1.4, tz, kx, ky, kz, "minecraft:flame", 6);
                level.playSound(null, tx, ty, tz, SoundEvents.NOTE_BLOCK_PLING, SoundSource.HOSTILE, 0.85f, 1.8f);
                Component warnMsg = Component.literal(targetIsVehicle
                        ? "§c[反裝甲警報] §f火箭兵已鎖定你的載具（2 秒後發射）！"
                        : "§c[火箭兵鎖定] §f敵方火箭兵正瞄準你，請閃避！");
                for (int pi = 0; pi < pls.size(); pi++) {
                    ServerPlayer pl = pls.get(pi);
                    if (pl != null && pl.isAlive() && !pl.isSpectator()) {
                        double dxp = pl.getX() - tx;
                        double dzp = pl.getZ() - tz;
                        if ((dxp * dxp + dzp * dzp) <= 576.0) {
                            Integer lastW = AA_WARN_LAST_TICK.get(pl.getUUID());
                            if (lastW == null || (tick - lastW) >= 300 || tick < lastW) {
                                AA_WARN_LAST_TICK.put(pl.getUUID(), tick);
                                pl.displayClientMessage(warnMsg, true);
                            }
                        }
                    }
                }
                continue;
            }

            if (force || tick >= lockUntil) {
                StarfallStructurizeBridge.setEntityInt(tr, "sb_aa_lock_tick", 0);
                StarfallStructurizeBridge.setEntityInt(tr, "sb_aa_cd_tick", tick + 200);
                shots++;
                spawnBeamParticles(level, tx, ty + 1.4, tz, kx, ky, kz, "minecraft:large_smoke", 8);
                spawnBeamParticles(level, tx, ty + 1.4, tz, kx, ky, kz, "minecraft:flame", 8);
                spawnParticleCloud(level, "minecraft:explosion", kx, ky, kz, 0.4, 0.4, 0.4, 0.05, 4);
                level.playSound(null, kx, ky, kz, SoundEvents.GENERIC_EXPLODE, SoundSource.MASTER, 1.1f, 0.9f);

                AABB impBox = new AABB(kx - 4.0, ky - 3.0, kz - 4.0, kx + 4.0, ky + 3.0, kz + 4.0);
                for (Entity ie : level.getEntitiesOfClass(Entity.class, impBox, Entity::isAlive)) {
                    double distImp = Math.hypot(ie.getX() - kx, ie.getZ() - kz);
                    if (isSupportedVehicleId(entityIdOf(ie))
                            && (ie instanceof LivingEntity || lookupMethod(ENTITY_GET_MAX_HEALTH, ie.getClass(), "getMaxHealth") != null)
                            && distImp <= 4.0) {
                        Method mGetH = (ie instanceof LivingEntity) ? null : lookupMethod(ENTITY_GET_HEALTH, ie.getClass(), "getHealth");
                        float hpBefore = -1.0f;
                        if (ie instanceof LivingEntity leVeh) {
                            hpBefore = leVeh.getHealth();
                        } else if (mGetH != null) {
                            try {
                                hpBefore = ((Number) mGetH.invoke(ie)).floatValue();
                            } catch (Throwable ignored) {
                            }
                        }
                        boolean hurtOk = ie.hurt(level.damageSources().explosion(tr, tr), 28.0f);
                        float hpAfter = hpBefore;
                        if (ie instanceof LivingEntity leVeh) {
                            hpAfter = leVeh.getHealth();
                        } else if (mGetH != null) {
                            try {
                                hpAfter = ((Number) mGetH.invoke(ie)).floatValue();
                            } catch (Throwable ignored) {
                            }
                        }
                        if (!hurtOk || (hpBefore > 0.0f && hpAfter >= hpBefore)) {
                            hurtOk = ie.hurt(level.damageSources().explosion(null, null), 28.0f);
                            if (ie instanceof LivingEntity leVeh) {
                                hpAfter = leVeh.getHealth();
                            } else if (mGetH != null) {
                                try {
                                    hpAfter = ((Number) mGetH.invoke(ie)).floatValue();
                                } catch (Throwable ignored) {
                                }
                            }
                            if (!hurtOk || (hpBefore > 0.0f && hpAfter >= hpBefore)) {
                                ie.hurt(level.damageSources().generic(), 36.0f);
                            }
                        }
                    } else if (ie instanceof ServerPlayer sp && !sp.isSpectator() && !sp.isCreative() && distImp <= 3.0) {
                        sp.hurt(level.damageSources().explosion(tr, tr), 6.5f);
                    }
                }
            }
        }
        return new int[]{troopers.size(), locks, shots};
    }

    public static int checkGrabSelfRescue(MinecraftServer srv, ServerLevel level, int tick) {
        if (srv == null || level == null) return 0;
        List<ServerPlayer> pls = srv.getPlayerList().getPlayers();
        if (pls.isEmpty()) return 0;
        int grabbed = 0;
        Component barMsg = Component.literal("§c§l【遭夜魅抓起！】按 Shift 鍵立刻掙脫自救（3秒後自動脫困）！");
        Component freedMsg = Component.literal("§a[掙脫自救] §f已成功掙脫夜魅並啟動 8 秒緩降與 5 秒防抓保護！");

        for (int i = 0; i < pls.size(); i++) {
            ServerPlayer pl = pls.get(i);
            if (pl == null || pl.isSpectator()) continue;
            Entity veh = pl.getVehicle();
            if (veh != null && ("minecraft:phantom".equals(entityIdOf(veh)) || isHostileEnemy(veh))) {
                grabbed++;
                int immuneUntil = StarfallStructurizeBridge.getEntityInt(pl, "sb_grab_immune_until");
                int grabTicks = StarfallStructurizeBridge.getEntityInt(pl, "sb_grab_ticks") + 4;
                StarfallStructurizeBridge.setEntityInt(pl, "sb_grab_ticks", grabTicks);

                if ((grabTicks <= 4 || (grabTicks % 12) < 4) && tick >= immuneUntil) {
                    pl.displayClientMessage(barMsg, true);
                }

                boolean sneaking = pl.isShiftKeyDown() || pl.isCrouching();
                if (tick < immuneUntil || sneaking || grabTicks >= 60) {
                    if (GRAB_PHANTOM_RELEASE != null) {
                        try {
                            GRAB_PHANTOM_RELEASE.invoke(null, veh);
                        } catch (Throwable ignored) {
                        }
                    }
                    try {
                        veh.ejectPassengers();
                    } catch (Throwable ignored) {
                    }
                    try {
                        pl.stopRiding();
                    } catch (Throwable ignored) {
                    }
                    pl.addEffect(new MobEffectInstance(MobEffects.SLOW_FALLING, 160, 0, false, false));
                    try {
                        veh.hurt(level.damageSources().playerAttack(pl), 6.0f);
                        veh.setDeltaMovement(0.0, 1.0, 0.0);
                    } catch (Throwable ignored) {
                    }
                    StarfallStructurizeBridge.setEntityInt(pl, "sb_grab_ticks", 0);
                    StarfallStructurizeBridge.setEntityInt(pl, "sb_grab_immune_until", tick + 100);
                    if (tick >= immuneUntil) {
                        pl.sendSystemMessage(freedMsg);
                    }
                }
            } else if (StarfallStructurizeBridge.getEntityInt(pl, "sb_grab_ticks") > 0) {
                StarfallStructurizeBridge.setEntityInt(pl, "sb_grab_ticks", 0);
            }
        }
        return grabbed;
    }

    public static boolean repairAndChargeVehicle(Entity e, float minHeal, float fracHeal, boolean clearRepairCd) {
        if (e == null || !e.isAlive()) return false;
        Class<?> cls = e.getClass();
        Method mMaxH = lookupMethod(ENTITY_GET_MAX_HEALTH, cls, "getMaxHealth");
        Method mGetH = lookupMethod(ENTITY_GET_HEALTH, cls, "getHealth");
        if (mMaxH == null || mGetH == null) return false;
        boolean didSvc = false;
        try {
            float curH = ((Number) mGetH.invoke(e)).floatValue();
            float maxH = ((Number) mMaxH.invoke(e)).floatValue();
            if (maxH > 0.0f && curH > 0.0f && curH < maxH) {
                float step = Math.max(minHeal, maxH * fracHeal);
                Method mHeal = lookupMethod(ENTITY_HEAL, cls, "heal", float.class);
                if (mHeal != null) {
                    mHeal.invoke(e, step);
                } else {
                    Method mSetH = lookupMethod(ENTITY_SET_HEALTH, cls, "setHealth", float.class);
                    if (mSetH != null) {
                        mSetH.invoke(e, Math.min(maxH, curH + step));
                    }
                }
                if (clearRepairCd) {
                    Method mCd = lookupMethod(ENTITY_SET_REPAIR_CD, cls, "setRepairCoolDown", int.class);
                    if (mCd != null) {
                        mCd.invoke(e, 0);
                    }
                }
                didSvc = true;
            }
        } catch (Throwable ignored) {
        }
        try {
            Method mHasEn = lookupMethod(ENTITY_HAS_ENERGY, cls, "hasEnergyStorage");
            Method mGetEn = lookupMethod(ENTITY_GET_ENERGY, cls, "getEnergy");
            Method mMaxEn = lookupMethod(ENTITY_GET_MAX_ENERGY, cls, "getMaxEnergy");
            Method mSetEn = lookupMethod(ENTITY_SET_ENERGY, cls, "setEnergy", int.class);
            if (mHasEn != null && mGetEn != null && mMaxEn != null && mSetEn != null) {
                if (Boolean.TRUE.equals(mHasEn.invoke(e))) {
                    int curE = ((Number) mGetEn.invoke(e)).intValue();
                    int maxE = ((Number) mMaxEn.invoke(e)).intValue();
                    if (maxE > 0 && curE < maxE) {
                        mSetEn.invoke(e, maxE);
                        didSvc = true;
                    }
                }
            }
        } catch (Throwable ignored) {
        }
        if (VEHICLE_REARM_SERVICE != null) {
            try {
                VEHICLE_REARM_SERVICE.invoke(null, e, 40);
                didSvc = true;
            } catch (Throwable ignored) {
            }
        }
        return didSvc;
    }

    public static int tickCitadelAA(MinecraftServer srv, ServerLevel level, int rx, int ry, int rz) {
        if (srv == null || level == null) return 0;
        List<ServerPlayer> pls = srv.getPlayerList().getPlayers();
        boolean anyClose = false;
        for (int pi = 0; pi < pls.size(); pi++) {
            ServerPlayer pl = pls.get(pi);
            if (pl == null || pl.isSpectator() || pl.level() != level) continue;
            double dx = pl.getX() - (rx + 0.5);
            double dz = pl.getZ() - (rz + 0.5);
            if ((dx * dx + dz * dz) <= (280.0 * 280.0)) {
                anyClose = true;
                break;
            }
        }
        if (!anyClose) return 0;
        if (!level.isLoaded(new BlockPos(rx, ry, rz))) return 0;

        AABB aaBox = new AABB(rx - 240.0, ry - 64.0, rz - 240.0, rx + 240.0, ry + 256.0, rz + 240.0);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, aaBox, Entity::isAlive);
        int aaMobCount = 0;
        for (int i = 0; i < ents.size(); i++) {
            if (ents.get(i).getTags().contains("sb_citadel_aa")) {
                aaMobCount++;
            }
        }

        int intercepted = 0;
        Component playerWarn = Component.literal("§4[主堡防空網] §c警告！已闖入敵方異變主堡 240 格高空防空警戒區（高於主堡 +18 格），防空砲火攔截中！");
        for (int i = 0; i < ents.size(); i++) {
            Entity ent = ents.get(i);
            String eid = entityIdOf(ent);
            boolean isPl = ent instanceof ServerPlayer;
            boolean isAir = eid.startsWith("superbwarfare:") || eid.startsWith("fcp:");
            if (!isPl && !isAir) continue;
            if (isPl && ((ServerPlayer) ent).isSpectator()) continue;

            double dx = ent.getX() - (rx + 0.5);
            double dz = ent.getZ() - (rz + 0.5);
            if ((dx * dx + dz * dz) > (240.0 * 240.0)) continue;
            if (ent.getY() <= (ry + 18.0)) continue;

            if (isPl) {
                ((ServerPlayer) ent).sendSystemMessage(playerWarn);
            } else {
                Component airWarn = Component.literal("§4[主堡防空網] §c防空雷達鎖定高空載具 (" + eid + ")，高射火網開火攔截！");
                for (int pi = 0; pi < pls.size(); pi++) {
                    ServerPlayer sp = pls.get(pi);
                    if (sp != null) sp.sendSystemMessage(airWarn);
                }
            }

            ent.setDeltaMovement(0.0, -1.2, 0.0);
            ent.hurtMarked = true;
            try {
                ent.hurt(level.damageSources().generic(), 4.0f);
            } catch (Throwable ignored) {
            }
            try {
                LightningBolt bolt = EntityType.LIGHTNING_BOLT.create(level);
                if (bolt != null) {
                    bolt.setPos(ent.getX(), ent.getY(), ent.getZ());
                    bolt.setVisualOnly(true);
                    level.addFreshEntity(bolt);
                }
            } catch (Throwable ignored) {
            }

            for (int k = 0; k < 2 && aaMobCount < 6; k++) {
                EntityType<?> et = (k == 0) ? EntityType.PHANTOM : EntityType.BLAZE;
                Entity aaMob = et.create(level);
                if (aaMob != null) {
                    aaMob.setPos(
                            ent.getX() + (k == 0 ? 4.0 : -4.0),
                            ent.getY() + 2.0,
                            ent.getZ() + (k == 0 ? -4.0 : 4.0)
                    );
                    aaMob.addTag("sb_citadel_aa");
                    level.addFreshEntity(aaMob);
                    aaMobCount++;
                }
            }
            intercepted++;
        }
        return intercepted;
    }

    public static int[] tickHelipadService(ServerLevel level, int hx, int cy, int hz, int tick) {
        if (level == null || !level.isLoaded(new BlockPos(hx, cy, hz))) return new int[]{0, 0};
        AABB padBox = new AABB(hx - 9.0, cy - 2.0, hz - 9.0, hx + 9.0, cy + 10.0, hz + 9.0);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, padBox, Entity::isAlive);
        int repairs = 0;
        int rearms = 0;
        Component rearmMsg = Component.literal("§a[停機坪整補] §f自動補給 §e+16 發 9mm 虛擬彈藥§f！");

        for (int i = 0; i < ents.size(); i++) {
            Entity e = ents.get(i);
            String eid = entityIdOf(e);
            if (isSupportedVehicleId(eid) && lookupMethod(ENTITY_GET_MAX_HEALTH, e.getClass(), "getMaxHealth") != null) {
                if (repairAndChargeVehicle(e, 5.0f, 0.15f, true)) {
                    repairs++;
                    double ex = e.getX(), ey = e.getY() + 1.2, ez = e.getZ();
                    spawnParticleCloud(level, "minecraft:happy_villager", ex, ey, ez, 1.0, 0.6, 1.0, 0.05, 12);
                    spawnParticleCloud(level, "minecraft:electric_spark", ex, ey, ez, 1.0, 0.6, 1.0, 0.05, 8);
                    level.playSound(null, ex, e.getY(), ez, SoundEvents.ANVIL_USE, SoundSource.BLOCKS, 0.45f, 1.5f);
                }
            } else if (e instanceof ServerPlayer sp && !sp.isSpectator()) {
                int lastRearm = StarfallStructurizeBridge.getEntityInt(sp, "sb_helipad_rearm_tick");
                if (lastRearm == 0 || (tick - lastRearm) >= 200) {
                    int cur9 = StarfallVirtualAmmo.getAmmo(sp, "tacz:9mm");
                    if (cur9 < 192) {
                        StarfallVirtualAmmo.addAmmo(sp, "tacz:9mm", 16);
                        StarfallVirtualAmmo.syncPlayer(sp);
                        StarfallStructurizeBridge.setEntityInt(sp, "sb_helipad_rearm_tick", tick);
                        sp.sendSystemMessage(rearmMsg);
                        rearms++;
                    }
                }
            }
        }
        return new int[]{repairs, rearms};
    }

    public static int[] tickMedbayOutpost(ServerLevel level, int ox, int oy, int oz, int tick) {
        if (level == null || !level.isLoaded(new BlockPos(ox, oy, oz))) return new int[]{0, 0};
        AABB box = new AABB(ox - 18.0, oy - 6.0, oz - 18.0, ox + 18.0, oy + 12.0, oz + 18.0);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, box, Entity::isAlive);
        int ticks = 0;
        int vehRepairs = 0;
        Item plateItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("superbwarfare:armor_plate"));
        Component plateMsg = Component.literal("§a[前哨醫護站] §f戰地補充 §e防彈板×1§f！");

        for (int i = 0; i < ents.size(); i++) {
            Entity e = ents.get(i);
            String eid = entityIdOf(e);
            if (e instanceof ServerPlayer || isFriendlyDefender(e)) {
                if (e instanceof LivingEntity le) {
                    le.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 60, 0, true, false));
                }
                if (e instanceof ServerPlayer sp && !sp.isSpectator() && (tick % 1200) == 0 && plateItem != Items.AIR) {
                    Inventory inv = sp.getInventory();
                    if (inv.countItem(plateItem) == 0) {
                        inv.add(new ItemStack(plateItem, 1));
                        sp.sendSystemMessage(plateMsg);
                    }
                }
                ticks++;
            } else if (isSupportedVehicleId(eid) && lookupMethod(ENTITY_GET_MAX_HEALTH, e.getClass(), "getMaxHealth") != null) {
                if (repairAndChargeVehicle(e, 4.0f, 0.12f, false)) {
                    vehRepairs++;
                    ticks++;
                }
            }
        }
        return new int[]{ticks, vehRepairs};
    }

    public static int[] tickPowerPlantBuffsAndZap(
            MinecraftServer srv,
            ServerLevel level,
            int cx,
            int cz,
            int wallR,
            int pLv,
            int px,
            int py,
            int pz
    ) {
        if (srv == null || level == null || pLv < 2) return new int[]{0, 0};
        int buffed = 0;
        int zapped = 0;
        int range = wallR + 14;
        List<ServerPlayer> pls = srv.getPlayerList().getPlayers();
        for (int pi = 0; pi < pls.size(); pi++) {
            ServerPlayer pl = pls.get(pi);
            if (pl == null || pl.isSpectator() || pl.level() != level) continue;
            if (Math.abs(pl.getX() - cx) <= range && Math.abs(pl.getZ() - cz) <= range) {
                pl.addEffect(new MobEffectInstance(MobEffects.DIG_SPEED, 100, pLv >= 5 ? 1 : 0, true, false));
                if (pLv >= 3) {
                    pl.addEffect(new MobEffectInstance(MobEffects.DAMAGE_RESISTANCE, 100, 0, true, false));
                }
                if (pLv >= 4) {
                    pl.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 100, 0, true, false));
                }
                if (pLv >= 5) {
                    pl.addEffect(new MobEffectInstance(MobEffects.DAMAGE_BOOST, 100, 0, true, false));
                }
                buffed++;
            }
        }
        if (pLv >= 5 && level.isLoaded(new BlockPos(px, py, pz))) {
            AABB zBox = new AABB(px - 4.5, py - 1.0, pz - 4.5, px + 4.5, py + 4.0, pz + 4.5);
            List<LivingEntity> zList = level.getEntitiesOfClass(LivingEntity.class, zBox, Entity::isAlive);
            for (int zi = 0; zi < zList.size(); zi++) {
                LivingEntity ze = zList.get(zi);
                if (isHostileEnemy(ze) && !isFriendlyDefender(ze)) {
                    ze.hurt(level.damageSources().magic(), 4.0f);
                    zapped++;
                }
            }
        }
        return new int[]{buffed, zapped};
    }

    private static final class CitadelTurretDef {
        final int bit;
        final int kind; // 0 = ciws, 1 = artillery, 2 = laser_pylon
        final int dx;
        final int dy;
        final int dz;
        final int range;
        final int minRange;
        final int interval;
        final String name;

        CitadelTurretDef(int bit, int kind, int dx, int dy, int dz, int range, int minRange, int interval, String name) {
            this.bit = bit;
            this.kind = kind;
            this.dx = dx;
            this.dy = dy;
            this.dz = dz;
            this.range = range;
            this.minRange = minRange;
            this.interval = interval;
            this.name = name;
        }
    }

    private static final class PendingCitadelArtillery {
        final ServerLevel level;
        final int launchTick;
        final int impactTick;
        final double sx;
        final double sy;
        final double sz;
        final double ix;
        final double iy;
        final double iz;
        final float dmg;
        boolean ring8Done;
        boolean ring16Done;
        int lastCountdownSec = 6;

        PendingCitadelArtillery(
                ServerLevel level,
                int launchTick,
                int impactTick,
                double sx,
                double sy,
                double sz,
                double ix,
                double iy,
                double iz,
                float dmg
        ) {
            this.level = level;
            this.launchTick = launchTick;
            this.impactTick = impactTick;
            this.sx = sx;
            this.sy = sy;
            this.sz = sz;
            this.ix = ix;
            this.iy = iy;
            this.iz = iz;
            this.dmg = dmg;
        }
    }

    private static final int CITADEL_BIOVAT_BIT = 10;
    private static final int CITADEL_BIOVAT_DX = -18;
    private static final int CITADEL_BIOVAT_DY = 1;
    private static final int CITADEL_BIOVAT_DZ = -18;

    private static final CitadelTurretDef[] CITADEL_TURRETS = new CitadelTurretDef[]{
            new CitadelTurretDef(0, 0, -26, 11, -26, 64, 0, 15, "外城角樓 CIWS 機砲塔 (西北)"),
            new CitadelTurretDef(1, 0, 26, 11, -26, 64, 0, 15, "外城角樓 CIWS 機砲塔 (東北)"),
            new CitadelTurretDef(2, 0, -26, 11, 26, 64, 0, 15, "外城角樓 CIWS 機砲塔 (西南)"),
            new CitadelTurretDef(3, 0, 26, 11, 26, 64, 0, 15, "外城角樓 CIWS 機砲塔 (東南)"),
            new CitadelTurretDef(4, 1, 18, 3, -18, 96, 16, 140, "中城重型迫擊砲陣地 (東北)"),
            new CitadelTurretDef(5, 1, -18, 3, 18, 96, 16, 140, "中城重型迫擊砲陣地 (西南)"),
            new CitadelTurretDef(6, 2, -11, 10, -11, 52, 0, 25, "內城護盾雷射塔 (西北)"),
            new CitadelTurretDef(7, 2, 11, 10, -11, 52, 0, 25, "內城護盾雷射塔 (東北)"),
            new CitadelTurretDef(8, 2, -11, 10, 11, 52, 0, 25, "內城護盾雷射塔 (西南)"),
            new CitadelTurretDef(9, 2, 11, 10, 11, 52, 0, 25, "內城護盾雷射塔 (東南)")
    };

    public static int getCitadelArtilleryInterval() {
        return 140;
    }

    public static int countIntactCitadelPylons(ServerLevel level, int rx, int ry, int rz) {
        if (level == null) return 0;
        int intact = 0;
        for (CitadelTurretDef t : CITADEL_TURRETS) {
            if (t.kind != 2) continue;
            BlockPos bp = new BlockPos(rx + t.dx, ry + t.dy, rz + t.dz);
            if (!level.getBlockState(bp).isAir()) {
                intact++;
            }
        }
        return intact;
    }

    public static int[][] getCitadelTurretOffsets() {
        int[][] out = new int[CITADEL_TURRETS.length + 1][3];
        for (int i = 0; i < CITADEL_TURRETS.length; i++) {
            out[i][0] = CITADEL_TURRETS[i].dx;
            out[i][1] = CITADEL_TURRETS[i].dy;
            out[i][2] = CITADEL_TURRETS[i].dz;
        }
        out[CITADEL_TURRETS.length][0] = CITADEL_BIOVAT_DX;
        out[CITADEL_TURRETS.length][1] = CITADEL_BIOVAT_DY;
        out[CITADEL_TURRETS.length][2] = CITADEL_BIOVAT_DZ;
        return out;
    }

    private static boolean isBreakableArtilleryCover(ServerLevel level, BlockPos bp) {
        BlockState st = level.getBlockState(bp);
        if (st.isAir() || st.canBeReplaced()) return false;
        ResourceLocation key = BuiltInRegistries.BLOCK.getKey(st.getBlock());
        String bid = key != null ? key.toString() : "";
        if ("minecraft:bedrock".equals(bid) || "minecraft:beacon".equals(bid)
                || "minecraft:chest".equals(bid) || bid.startsWith("lootr:") || bid.startsWith("ballistix:")) {
            return false;
        }
        return st.getDestroySpeed(level, bp) >= 0.0f;
    }

    public static int enqueueCitadelArtilleryForTest(
            ServerLevel level,
            int launchTick,
            int impactTick,
            double sx,
            double sy,
            double sz,
            double ix,
            double iy,
            double iz,
            float dmg
    ) {
        if (level == null) return 0;
        synchronized (PENDING_CITADEL_ARTILLERY) {
            PENDING_CITADEL_ARTILLERY.add(new PendingCitadelArtillery(level, launchTick, impactTick, sx, sy, sz, ix, iy, iz, dmg));
            return PENDING_CITADEL_ARTILLERY.size();
        }
    }

    private static final List<PendingCitadelArtillery> PENDING_CITADEL_ARTILLERY = new ArrayList<>();
    private static volatile int artilleryWarningRingsSpawned = 0;

    public static int getArtilleryWarningRingsSpawned() {
        return artilleryWarningRingsSpawned;
    }

    private static void spawnDustBeam(
            ServerLevel level,
            double x1, double y1, double z1,
            double x2, double y2, double z2,
            float r, float g, float b, float scale, int steps
    ) {
        if (level == null || steps <= 0) return;
        DustParticleOptions opts = new DustParticleOptions(new Vector3f(r, g, b), scale);
        for (int s = 1; s <= steps; s++) {
            double t = (double) s / (steps + 1);
            double px = x1 + (x2 - x1) * t;
            double py = y1 + (y2 - y1) * t;
            double pz = z1 + (z2 - z1) * t;
            level.sendParticles(opts, px, py, pz, 1, 0.0, 0.0, 0.0, 0.0);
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

    private static void spawnDustRing(
            ServerLevel level,
            double cx, double cy, double cz,
            double radius, int points,
            float r, float g, float b, float scale
    ) {
        if (level == null || points <= 0) return;
        DustParticleOptions opts = new DustParticleOptions(new Vector3f(r, g, b), scale);
        for (int i = 0; i < points; i++) {
            double ang = (i * Math.PI * 2.0) / points;
            double px = cx + Math.cos(ang) * radius;
            double pz = cz + Math.sin(ang) * radius;
            sendLongParticle(level, opts, px, cy, pz, 1, 0.0, 0.0, 0.0, 0.0);
        }
    }

    private static void spawnCitadelArtilleryTelegraph(ServerLevel level, double ix, double iy, double iz, double frac) {
        double f = Math.max(0.0, Math.min(1.0, frac));
        // 1. Fixed outer blast perimeter ring (r = 4.2m, lower + elevated so terrain never hides it)
        spawnDustRing(level, ix, iy + 0.35, iz, 4.2, 26, 1.0f, 0.05f, 0.05f, 2.5f);
        spawnDustRing(level, ix, iy + 1.05, iz, 4.2, 12, 1.0f, 0.28f, 0.04f, 2.0f);
        // 2. Shrinking inner countdown ring (yellow -> orange -> crimson)
        double innerR = Math.max(0.5, 4.2 * f);
        spawnDustRing(level, ix, iy + 0.55, iz, innerR, 18, 1.0f, (float) (0.85 * f), 0.05f, 2.4f);
        if (f <= 0.4) {
            for (int i = 0; i < 6; i++) {
                double ang = (i * Math.PI * 2.0) / 6.0;
                sendLongParticle(level, ParticleTypes.FLAME, ix + Math.cos(ang) * innerR, iy + 0.65, iz + Math.sin(ang) * innerR, 1, 0.02, 0.05, 0.02, 0.01);
            }
        }
        // 3. Tall vertical target beacon pillar (14m high)
        DustParticleOptions pillarDust = new DustParticleOptions(new Vector3f(1.0f, (float) (0.55 * f), 0.05f), 2.8f);
        for (int p = 0; p < 10; p++) {
            sendLongParticle(level, pillarDust, ix, iy + 0.6 + p * 1.4, iz, 1, 0.04, 0.04, 0.04, 0.0);
        }
        sendLongParticle(level, ParticleTypes.END_ROD, ix, iy + 2.0, iz, 1, 0.04, 0.1, 0.04, 0.01);
        sendLongParticle(level, ParticleTypes.END_ROD, ix, iy + 6.5, iz, 1, 0.04, 0.1, 0.04, 0.01);
        sendLongParticle(level, ParticleTypes.END_ROD, ix, iy + 11.0, iz, 1, 0.04, 0.1, 0.04, 0.01);
        sendLongParticle(level, ParticleTypes.FLAME, ix, iy + 0.6, iz, 3, 0.15, 0.4, 0.15, 0.01);
    }

    private static int countCitadelPylonsFromMask(int mask) {
        int intact = 0;
        for (int i = 0; i < CITADEL_TURRETS.length; i++) {
            CitadelTurretDef t = CITADEL_TURRETS[i];
            if (t.kind == 2 && (mask & (1 << t.bit)) == 0) {
                intact++;
            }
        }
        return intact;
    }

    private static boolean isCitadelDefenseTarget(Entity e) {
        if (e == null || !e.isAlive()) return false;
        Set<String> tags = e.getTags();
        if (tags.contains("sb_citadel_guard") || tags.contains("sb_citadel_boss") || tags.contains("sb_citadel_aa")) {
            return false;
        }
        if (e instanceof ServerPlayer sp) {
            return !sp.isSpectator() && !sp.isCreative();
        }
        if (tags.contains("sb_base_guard") || tags.contains("sb_hired_guard") || tags.contains("sb_support_mech")) {
            return true;
        }
        String eid = entityIdOf(e);
        return (eid.startsWith("superbwarfare:") || eid.startsWith("fcp:"))
                && (e instanceof LivingEntity || lookupMethod(ENTITY_GET_MAX_HEALTH, e.getClass(), "getMaxHealth") != null);
    }

    public static int[] tickCitadelDefense(
            MinecraftServer srv,
            ServerLevel level,
            int rx,
            int ry,
            int rz,
            int tick,
            int deadMask,
            double diffMult,
            int reinforceWaves,
            Entity testPlayer
    ) {
        if (srv == null || level == null) {
            return new int[]{deadMask, 0, 0, countCitadelPylonsFromMask(deadMask), 0, 0};
        }

        StarfallStructurizeBridge.setCitadelAnchor(true, rx, ry, rz);
        List<ServerPlayer> pls = srv.getPlayerList().getPlayers();
        synchronized (PENDING_CITADEL_ARTILLERY) {
            for (int i = PENDING_CITADEL_ARTILLERY.size() - 1; i >= 0; i--) {
                PendingCitadelArtillery p = PENDING_CITADEL_ARTILLERY.get(i);
                if (p.level != level || (p.impactTick - tick) > 260 || (tick - p.impactTick) > 100) {
                    PENDING_CITADEL_ARTILLERY.remove(i);
                    continue;
                }
                int rem = p.impactTick - tick;
                if (rem > 0 && (tick % 2) == 0) {
                    double span = Math.max(1.0, (double) (p.impactTick - p.launchTick));
                    double u = Math.max(0.0, Math.min(1.0, (tick - p.launchTick) / span));
                    double ax = p.sx + (p.ix - p.sx) * u;
                    double az = p.sz + (p.iz - p.sz) * u;
                    double ay = p.sy + (p.iy - p.sy) * u + 16.0 * 4.0 * u * (1.0 - u);
                    sendLongParticle(level, ParticleTypes.FLAME, ax, ay, az, 4, 0.08, 0.08, 0.08, 0.01);
                    sendLongParticle(level, ParticleTypes.LARGE_SMOKE, ax, ay, az, 3, 0.12, 0.12, 0.12, 0.01);
                    sendLongParticle(level, ParticleTypes.LAVA, ax, ay, az, 1, 0.06, 0.06, 0.06, 0.02);
                }
                if (rem > 0 && (tick % 4) == 0) {
                    double span = Math.max(1.0, (double) (p.impactTick - p.launchTick));
                    double frac = Math.max(0.0, Math.min(1.0, (double) rem / span));
                    spawnCitadelArtilleryTelegraph(level, p.ix, p.iy, p.iz, frac);
                    artilleryWarningRingsSpawned++;
                }
                if (rem > 0) {
                    int secLeft = (rem + 19) / 20;
                    if (secLeft < p.lastCountdownSec && secLeft >= 1) {
                        p.lastCountdownSec = secLeft;
                        float pitch = 0.75f + (5 - Math.min(5, secLeft)) * 0.18f;
                        level.playSound(null, p.ix, p.iy + 1.0, p.iz, SoundEvents.NOTE_BLOCK_PLING.value(), SoundSource.HOSTILE, 1.6f, pitch);
                        if (secLeft <= 2) {
                            level.playSound(null, p.ix, p.iy + 1.0, p.iz, SoundEvents.TNT_PRIMED, SoundSource.HOSTILE, 1.4f, 0.9f + (2 - secLeft) * 0.3f);
                        }
                        Component cdMsg = Component.literal("§4§l⚠ [主堡迫擊砲倒數] §e" + secLeft + " 秒後引爆！§f快找掩體或閃離紅圈光柱！");
                        for (int pi = 0; pi < pls.size(); pi++) {
                            ServerPlayer pl = pls.get(pi);
                            if (pl != null && pl.isAlive() && !pl.isSpectator() && !pl.isCreative()) {
                                if (Math.hypot(pl.getX() - p.ix, pl.getZ() - p.iz) <= 22.0) {
                                    pl.displayClientMessage(cdMsg, true);
                                }
                            }
                        }
                    }
                }
                if (rem <= 36 && !p.ring8Done) {
                    p.ring8Done = true;
                    spawnDustRing(level, p.ix, p.iy + 0.35, p.iz, 2.2, 10, 1.0f, 0.20f, 0.08f, 1.7f);
                    level.playSound(null, p.ix, p.iy + 2.0, p.iz, SoundEvents.TNT_PRIMED, SoundSource.HOSTILE, 1.4f, 0.75f);
                }
                if (rem <= 14 && !p.ring16Done) {
                    p.ring16Done = true;
                    spawnDustRing(level, p.ix, p.iy + 0.35, p.iz, 1.1, 10, 1.0f, 0.05f, 0.05f, 1.8f);
                    level.playSound(null, p.ix, p.iy + 2.0, p.iz, SoundEvents.TNT_PRIMED, SoundSource.HOSTILE, 1.4f, 1.25f);
                }
                if (tick >= p.impactTick) {
                    PENDING_CITADEL_ARTILLERY.remove(i);
                    int iBx = (int) Math.floor(p.ix);
                    int iBy = (int) Math.floor(p.iy);
                    int iBz = (int) Math.floor(p.iz);
                    int coverBroken = 0;
                    boolean overheadCover = false;
                    BlockPos.MutableBlockPos cPos = new BlockPos.MutableBlockPos();
                    for (int cyCheck = iBy + 6; cyCheck >= iBy + 2 && coverBroken < 12; cyCheck--) {
                        cPos.set(iBx, cyCheck, iBz);
                        if (isBreakableArtilleryCover(level, cPos)) {
                            level.destroyBlock(cPos, false);
                            overheadCover = true;
                            coverBroken++;
                        }
                    }
                    for (int dxC = -2; dxC <= 2 && coverBroken < 12; dxC++) {
                        for (int dyC = 0; dyC <= 3 && coverBroken < 12; dyC++) {
                            for (int dzC = -2; dzC <= 2 && coverBroken < 12; dzC++) {
                                if ((dxC * dxC + dyC * dyC + dzC * dzC) > 6) continue;
                                cPos.set(iBx + dxC, iBy + dyC, iBz + dzC);
                                if (isBreakableArtilleryCover(level, cPos)) {
                                    if (dyC >= 2) overheadCover = true;
                                    level.destroyBlock(cPos, false);
                                    coverBroken++;
                                }
                            }
                        }
                    }

                    try {
                        level.explode(null, p.ix, p.iy + 0.5, p.iz, 2.8f, Level.ExplosionInteraction.NONE);
                    } catch (Throwable ignored) {
                    }
                    AABB bBox = new AABB(p.ix - 4.2, p.iy - 2.5, p.iz - 4.2, p.ix + 4.2, p.iy + 4.2, p.iz + 4.2);
                    List<Entity> hits = level.getEntitiesOfClass(Entity.class, bBox, Entity::isAlive);
                    float effDmg = overheadCover ? Math.min(3.0f, p.dmg * 0.25f) : Math.min(12.0f, p.dmg);
                    for (int hi = 0; hi < hits.size(); hi++) {
                        Entity he = hits.get(hi);
                        double heDx = he.getX() - rx;
                        double heDz = he.getZ() - rz;
                        if ((heDx * heDx + heDz * heDz) > (112.0 * 112.0)) continue;
                        Set<String> hTags = he.getTags();
                        if (hTags.contains("sb_citadel_guard") || hTags.contains("sb_citadel_boss") || hTags.contains("sb_citadel_aa")) {
                            continue;
                        }
                        try {
                            he.hurt(level.damageSources().explosion(null, null), effDmg);
                        } catch (Throwable ignored) {
                        }
                    }
                }
            }
        }

        double minPlDistSq = Double.MAX_VALUE;
        for (int pi = 0; pi < pls.size(); pi++) {
            ServerPlayer pl = pls.get(pi);
            if (pl == null || pl.isSpectator() || pl.level() != level) continue;
            double dx = pl.getX() - rx;
            double dz = pl.getZ() - rz;
            double d2 = dx * dx + dz * dz;
            if (d2 < minPlDistSq) minPlDistSq = d2;
        }
        if (testPlayer != null && testPlayer.isAlive()) {
            double tdx = testPlayer.getX() - rx;
            double tdz = testPlayer.getZ() - rz;
            double td2 = tdx * tdx + tdz * tdz;
            if (td2 < minPlDistSq) minPlDistSq = td2;
        }
        if (minPlDistSq > (160.0 * 160.0)) {
            return new int[]{deadMask, 0, 0, countCitadelPylonsFromMask(deadMask), 0, 0};
        }
        if (!level.isLoaded(new BlockPos(rx, ry, rz))) {
            return new int[]{deadMask, 0, 1, countCitadelPylonsFromMask(deadMask), 0, 0};
        }

        int mask = deadMask;
        if ((tick % 20) == 0) {
            for (int piL = 0; piL < CITADEL_TURRETS.length; piL++) {
                CitadelTurretDef pt = CITADEL_TURRETS[piL];
                if (pt.kind != 2 || (mask & (1 << pt.bit)) != 0) continue;
                spawnDustBeam(level,
                        rx + pt.dx + 0.5, ry + pt.dy + 1.0, rz + pt.dz + 0.5,
                        rx + 0.5, ry + 2.5, rz + 0.5,
                        0.85f, 0.2f, 1.0f, 1.2f, 6);
            }
        }

        if ((tick % 10) == 0) {
            Item coinGold = BuiltInRegistries.ITEM.get(ResourceLocation.parse("lightmanscurrency:coin_gold"));
            Item coinIron = BuiltInRegistries.ITEM.get(ResourceLocation.parse("lightmanscurrency:coin_iron"));
            for (int ti = 0; ti < CITADEL_TURRETS.length; ti++) {
                CitadelTurretDef t = CITADEL_TURRETS[ti];
                if ((mask & (1 << t.bit)) != 0) continue;
                BlockPos tPos = new BlockPos(rx + t.dx, ry + t.dy, rz + t.dz);
                if (level.getBlockState(tPos).isAir()) {
                    mask |= (1 << t.bit);
                    double tx = tPos.getX() + 0.5;
                    double ty = tPos.getY() + 0.5;
                    double tz = tPos.getZ() + 0.5;
                    try {
                        level.explode(null, tx, ty, tz, 2.0f, Level.ExplosionInteraction.NONE);
                    } catch (Throwable ignored) {
                    }
                    Item rw = (t.kind == 2) ? coinGold : coinIron;
                    if (rw != Items.AIR) {
                        int cnt = (t.kind == 2) ? 1 : 4;
                        ItemEntity drop = new ItemEntity(level, tx, ty + 0.3, tz, new ItemStack(rw, cnt));
                        level.addFreshEntity(drop);
                    }
                    int pylonsLeft = countCitadelPylonsFromMask(mask);
                    Component msg = (t.kind == 2)
                            ? Component.literal("§e[護盾雷射塔摧毀] §f已破壞「§c" + t.name + "§f」！剩餘護盾塔：§e" + pylonsLeft + "/4")
                            : Component.literal("§6[要塞砲塔摧毀] §f已破壞「§e" + t.name + "§f」！");
                    for (int pi = 0; pi < pls.size(); pi++) {
                        ServerPlayer sp = pls.get(pi);
                        if (sp != null) sp.sendSystemMessage(msg);
                    }
                    if (t.kind == 2 && pylonsLeft == 0) {
                        Component unshield = Component.literal("§a§l[護盾解除] 敵方主堡 4 座內城護盾雷射塔全數摧毀！中央主堡核心信標已暴露，立即摧毀或核平！");
                        for (int pi = 0; pi < pls.size(); pi++) {
                            ServerPlayer sp = pls.get(pi);
                            if (sp != null) sp.sendSystemMessage(unshield);
                        }
                    }
                }
            }

            if ((mask & (1 << CITADEL_BIOVAT_BIT)) == 0) {
                BlockPos bPos = new BlockPos(rx + CITADEL_BIOVAT_DX, ry + CITADEL_BIOVAT_DY, rz + CITADEL_BIOVAT_DZ);
                if (level.getBlockState(bPos).isAir()) {
                    mask |= (1 << CITADEL_BIOVAT_BIT);
                    try {
                        level.explode(null, bPos.getX() + 0.5, bPos.getY() + 0.5, bPos.getZ() + 0.5, 2.5f, Level.ExplosionInteraction.NONE);
                    } catch (Throwable ignored) {
                    }
                    Component bioMsg = Component.literal("§a[異變培育槽摧毀] §f已破壞西北異變培育槽！敵方主堡特感增援已永久切斷！");
                    for (int pi = 0; pi < pls.size(); pi++) {
                        ServerPlayer sp = pls.get(pi);
                        if (sp != null) sp.sendSystemMessage(bioMsg);
                    }
                }
            }
        }

        AABB tgtBox = new AABB(rx - 104.0, ry - 24.0, rz - 104.0, rx + 104.0, ry + 64.0, rz + 104.0);
        List<Entity> rawEnts = level.getEntitiesOfClass(Entity.class, tgtBox, Entity::isAlive);
        List<Entity> targets = new ArrayList<>();
        for (int ei = 0; ei < rawEnts.size(); ei++) {
            Entity cand = rawEnts.get(ei);
            if (isCitadelDefenseTarget(cand)) {
                targets.add(cand);
            }
        }

        int shotsFired = 0;
        int artilleryAlert = 0;
        if (!targets.isEmpty()) {
            for (int ti = 0; ti < CITADEL_TURRETS.length; ti++) {
                CitadelTurretDef t = CITADEL_TURRETS[ti];
                if ((mask & (1 << t.bit)) != 0 || (tick % t.interval) != 0) continue;

                double tx = rx + t.dx + 0.5;
                double ty = ry + t.dy + 0.8;
                double tz = rz + t.dz + 0.5;
                Entity best = null;
                double bestD2 = (double) t.range * t.range;
                double minD2 = (double) t.minRange * t.minRange;

                for (int j = 0; j < targets.size(); j++) {
                    Entity cand = targets.get(j);
                    double dx = cand.getX() - tx;
                    double dy = (cand.getY() + 1.0) - ty;
                    double dz = cand.getZ() - tz;
                    double d2 = dx * dx + dy * dy + dz * dz;
                    if (d2 <= bestD2 && d2 >= minD2) {
                        bestD2 = d2;
                        best = cand;
                    }
                }
                if (best == null) continue;

                double bx = best.getX();
                double by = best.getY() + 1.0;
                double bz = best.getZ();
                if (t.kind == 0) {
                    spawnBeamParticles(level, tx, ty, tz, bx, by, bz, "minecraft:flame", 8);
                    level.playSound(null, tx, ty, tz, SoundEvents.FIREWORK_ROCKET_BLAST, SoundSource.HOSTILE, 1.2f, 1.4f);
                    best.hurt(level.damageSources().generic(), (float) (8.0 * diffMult));
                } else if (t.kind == 2) {
                    spawnDustBeam(level, tx, ty, tz, bx, by, bz, 1.0f, 0.1f, 0.2f, 1.4f, 12);
                    level.playSound(null, tx, ty, tz, SoundEvents.GUARDIAN_ATTACK, SoundSource.HOSTILE, 1.0f, 0.8f);
                    best.hurt(level.damageSources().generic(), (float) (12.0 * diffMult));
                    if (best instanceof LivingEntity le) {
                        le.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, 60, 0, false, true));
                    }
                } else if (t.kind == 1) {
                    double iy = best.getY();
                    spawnCitadelArtilleryTelegraph(level, bx, iy, bz, 1.0);
                    level.playSound(null, tx, ty + 1.0, tz, SoundEvents.GENERIC_EXPLODE, SoundSource.HOSTILE, 1.1f, 0.65f);
                    level.playSound(null, bx, iy, bz, SoundEvents.NOTE_BLOCK_PLING.value(), SoundSource.HOSTILE, 1.6f, 0.75f);
                    sendLongParticle(level, ParticleTypes.LARGE_SMOKE, tx, ty + 1.5, tz, 6, 0.4, 0.4, 0.4, 0.04);
                    Component artMsg = Component.literal("§4§l⚠ [主堡迫擊砲來襲] §e5 秒後引爆！§f快找掩體或閃離紅圈光柱！");
                    for (int pi = 0; pi < pls.size(); pi++) {
                        ServerPlayer pl = pls.get(pi);
                        if (pl != null && pl.isAlive()) {
                            double dxA = pl.getX() - rx;
                            double dzA = pl.getZ() - rz;
                            if ((dxA * dxA + dzA * dzA) <= (120.0 * 120.0)) {
                                pl.displayClientMessage(artMsg, true);
                            }
                        }
                    }
                    synchronized (PENDING_CITADEL_ARTILLERY) {
                        PENDING_CITADEL_ARTILLERY.add(new PendingCitadelArtillery(
                                level, tick, tick + 100, tx, ty + 1.5, tz, bx, iy, bz, (float) (12.0 * diffMult)
                        ));
                    }
                    artilleryAlert = 1;
                }
                shotsFired++;
            }
        }

        int triggerReinforce = 0;
        if ((tick % 300) == 0 && minPlDistSq <= (112.0 * 112.0)
                && (mask & (1 << CITADEL_BIOVAT_BIT)) == 0 && reinforceWaves < 12) {
            if (countAliveCitadelGuards(level, rx, ry, rz) < 18) {
                triggerReinforce = 1;
            }
        }

        return new int[]{mask, shotsFired, 1, countCitadelPylonsFromMask(mask), triggerReinforce, artilleryAlert};
    }

    private static final class OutpostBlockDmg {
        int dmg;
        int lastTick;
        int entityId;
    }

    private static final ConcurrentHashMap<Long, OutpostBlockDmg> OUTPOST_BLOCK_DAMAGE =
            new ConcurrentHashMap<>();

    public static int tickOutpostEnemyBlockBreach(
            ServerLevel level,
            int ox,
            int oy,
            int oz,
            List<?> targets,
            String difficulty,
            int tickCount
    ) {
        if (level == null || targets == null || targets.isEmpty()) return 0;
        double[] coords = new double[targets.size() * 3];
        int valid = 0;
        List<ServerPlayer> notifyPlayers = new ArrayList<>();
        for (int i = 0; i < targets.size(); i++) {
            Object obj = targets.get(i);
            if (obj instanceof Entity ent) {
                coords[valid * 3] = ent.getX();
                coords[valid * 3 + 1] = ent.getY();
                coords[valid * 3 + 2] = ent.getZ();
                valid++;
                if (ent instanceof ServerPlayer sp) {
                    notifyPlayers.add(sp);
                }
            }
        }
        if (valid == 0) return 0;
        if (valid < targets.size()) {
            coords = java.util.Arrays.copyOf(coords, valid * 3);
        }
        return tickOutpostEnemyBlockBreachCore(level, ox, oy, oz, coords, notifyPlayers, difficulty, tickCount, false);
    }

    public static int tickOutpostEnemyBlockBreachPoint(
            ServerLevel level,
            int ox,
            int oy,
            int oz,
            double tx,
            double ty,
            double tz,
            String difficulty,
            int tickCount
    ) {
        if (level == null) return 0;
        return tickOutpostEnemyBlockBreachCore(
                level,
                ox,
                oy,
                oz,
                new double[]{tx, ty, tz},
                Collections.emptyList(),
                difficulty,
                tickCount,
                true
        );
    }

    private static int tickOutpostEnemyBlockBreachCore(
            ServerLevel level,
            int ox,
            int oy,
            int oz,
            double[] targetCoords,
            List<ServerPlayer> notifyPlayers,
            String difficulty,
            int tickCount,
            boolean allowUnmarkedBarricades
    ) {
        if (level == null || targetCoords == null || targetCoords.length < 3) return 0;
        if (OUTPOST_BLOCK_DAMAGE.size() > 128) {
            OUTPOST_BLOCK_DAMAGE.entrySet().removeIf(
                    entry -> entry.getValue() == null
                            || (tickCount - entry.getValue().lastTick) > 600
                            || tickCount < entry.getValue().lastTick
            );
        }

        AABB box = new AABB(ox - 20.0, oy - 6.0, oz - 20.0, ox + 20.0, oy + 14.0, oz + 20.0);
        List<Mob> mobs = level.getEntitiesOfClass(
                Mob.class,
                box,
                m -> m != null && m.isAlive() && isWarfrontOutpostCapturer(m)
        );
        if (mobs.isEmpty()) return 0;

        String diff = difficulty != null ? difficulty.toLowerCase() : "standard";
        double diffFactor = ("hard".equals(diff) || "nightmare".equals(diff) || "apocalypse".equals(diff))
                ? 1.35
                : ("easy".equals(diff) || "relaxed".equals(diff) ? 0.85 : 1.0);
        MinecraftServer srv = level.getServer();
        int broken = 0;
        int breachers = 0;

        for (int ei = 0; ei < mobs.size() && breachers < 8; ei++) {
            Mob mob = mobs.get(ei);
            String eid = entityIdOf(mob);
            if (isFlyingMobId(eid)) continue;

            double mx = mob.getX();
            int my = (int) Math.floor(mob.getY());
            double mz = mob.getZ();

            int bestIdx = -1;
            double bestDist = Double.MAX_VALUE;
            for (int ti = 0; ti + 2 < targetCoords.length; ti += 3) {
                double dx = targetCoords[ti] - mx;
                double dz = targetCoords[ti + 2] - mz;
                double d = Math.hypot(dx, dz);
                if (d < bestDist) {
                    bestDist = d;
                    bestIdx = ti;
                }
            }
            if (bestIdx < 0) continue;

            double px = targetCoords[bestIdx];
            int py = (int) Math.floor(targetCoords[bestIdx + 1]);
            double pz = targetCoords[bestIdx + 2];
            double vx = px - mx;
            double vz = pz - mz;
            double vlen = Math.hypot(vx, vz);
            if (vlen < 0.05) continue;
            double ux = vx / vlen;
            double uz = vz / vlen;

            List<int[]> cands = new ArrayList<>(18);
            int bx1 = (int) Math.floor(mx + ux * 1.1);
            int bz1 = (int) Math.floor(mz + uz * 1.1);
            cands.add(new int[]{bx1, my + 1, bz1});
            cands.add(new int[]{bx1, my, bz1});
            cands.add(new int[]{bx1, my + 2, bz1});

            int bx075 = (int) Math.floor(mx + ux * 0.75);
            int bz075 = (int) Math.floor(mz + uz * 0.75);
            cands.add(new int[]{bx075, my + 1, bz075});
            cands.add(new int[]{bx075, my, bz075});

            if (bestDist <= 4.5) {
                int exB = (int) Math.floor(px - ux * 0.9);
                int ezB = (int) Math.floor(pz - uz * 0.9);
                cands.add(new int[]{exB, py + 1, ezB});
                cands.add(new int[]{exB, py, ezB});
                cands.add(new int[]{(int) Math.floor(px), py + 2, (int) Math.floor(pz)});
            }
            if (bestDist <= 3.5) {
                int pBx = (int) Math.floor(px);
                int pBz = (int) Math.floor(pz);
                int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
                for (int[] dir : dirs) {
                    cands.add(new int[]{pBx + dir[0], py + 1, pBz + dir[1]});
                    cands.add(new int[]{pBx + dir[0], py, pBz + dir[1]});
                }
            }

            Set<Long> seenPos = new HashSet<>();
            BlockPos pickedPos = null;
            String pickedId = "";
            float pickedHardness = 1.0f;

            for (int ci = 0; ci < cands.size(); ci++) {
                int[] c = cands.get(ci);
                int cxB = c[0];
                int cyB = c[1];
                int czB = c[2];
                long packed = BlockPos.asLong(cxB, cyB, czB);
                if (!seenPos.add(packed)) continue;
                if (cxB == ox && czB == oz && (cyB == oy || cyB == oy + 1)) continue;

                BlockPos bp = new BlockPos(cxB, cyB, czB);
                BlockState st = level.getBlockState(bp);
                if (st.isAir() || st.canBeReplaced()) continue;

                ResourceLocation key = BuiltInRegistries.BLOCK.getKey(st.getBlock());
                String bid = key != null ? key.toString() : "";
                if ("minecraft:chest".equals(bid) || bid.startsWith("lootr:") || "minecraft:bedrock".equals(bid)) {
                    continue;
                }
                float hd = st.getDestroySpeed(level, bp);
                if (hd < 0.0f) continue;

                boolean isPlayerPlaced = (srv != null && StarfallPlayerBlocksSavedData.isPlayerPlaced(srv, cxB, cyB, czB));
                boolean isBreachable = isPlayerPlaced
                        || (allowUnmarkedBarricades && ("superbwarfare:sandbag".equals(bid) || "superbwarfare:barbed_wire".equals(bid)));
                if (!isBreachable) continue;

                pickedPos = bp;
                pickedId = bid;
                pickedHardness = hd;
                break;
            }
            if (pickedPos == null) continue;

            breachers++;
            int maxHp;
            if ("superbwarfare:sandbag".equals(pickedId)) {
                maxHp = 40;
            } else if ("superbwarfare:barbed_wire".equals(pickedId)) {
                maxHp = 30;
            } else {
                maxHp = Math.max(20, Math.min(160, Math.round(Math.max(0.2f, pickedHardness) * 16.0f)));
            }

            Set<String> mobTags = mob.getTags();
            int baseDmg = (mob.getMaxHealth() >= 80.0f || (mobTags != null && (mobTags.contains("sb_apex_boss") || mobTags.contains("sb_citadel_boss"))))
                    ? 20
                    : (mob.getMaxHealth() >= 40.0f ? 12 : 8);
            int dmg = Math.max(6, Math.min(40, (int) Math.round(baseDmg * diffFactor)));

            long packedPicked = pickedPos.asLong();
            OutpostBlockDmg entry = OUTPOST_BLOCK_DAMAGE.get(packedPicked);
            if (entry == null || (tickCount - entry.lastTick) > 600 || tickCount < entry.lastTick) {
                entry = new OutpostBlockDmg();
                entry.entityId = mob.getId();
            }
            entry.dmg += dmg;
            entry.lastTick = tickCount;
            entry.entityId = mob.getId();
            OUTPOST_BLOCK_DAMAGE.put(packedPicked, entry);

            try {
                mob.swing(InteractionHand.MAIN_HAND);
            } catch (Throwable ignored) {
            }

            String label = "superbwarfare:sandbag".equals(pickedId)
                    ? "沙包"
                    : ("superbwarfare:barbed_wire".equals(pickedId) ? "鐵絲網" : "玩家掩體");

            if (entry.dmg >= maxHp) {
                level.destroyBlockProgress(mob.getId(), pickedPos, -1);
                level.destroyBlock(pickedPos, false);
                OUTPOST_BLOCK_DAMAGE.remove(packedPicked);
                if (srv != null) {
                    StarfallPlayerBlocksSavedData.unmarkPlaced(srv, pickedPos.getX(), pickedPos.getY(), pickedPos.getZ());
                }
                level.playSound(
                        null,
                        pickedPos.getX() + 0.5,
                        pickedPos.getY() + 0.5,
                        pickedPos.getZ() + 0.5,
                        "superbwarfare:sandbag".equals(pickedId) ? SoundEvents.SAND_BREAK : SoundEvents.STONE_BREAK,
                        SoundSource.HOSTILE,
                        0.9f,
                        0.9f
                );
                level.sendParticles(
                        ParticleTypes.CRIT,
                        pickedPos.getX() + 0.5,
                        pickedPos.getY() + 0.5,
                        pickedPos.getZ() + 0.5,
                        8,
                        0.35,
                        0.35,
                        0.35,
                        0.08
                );
                Component brokenMsg = Component.literal("§4[工事被破！] §f敵軍拆除了哨站內的 §e" + label + "§f！");
                for (int pi = 0; pi < notifyPlayers.size(); pi++) {
                    ServerPlayer sp = notifyPlayers.get(pi);
                    if (sp != null) sp.displayClientMessage(brokenMsg, true);
                }
                broken++;
            } else {
                int stage = Math.min(9, Math.max(0, (int) Math.floor(((double) entry.dmg / maxHp) * 10.0)));
                level.destroyBlockProgress(mob.getId(), pickedPos, stage);
                level.playSound(
                        null,
                        pickedPos.getX() + 0.5,
                        pickedPos.getY() + 0.5,
                        pickedPos.getZ() + 0.5,
                        "superbwarfare:sandbag".equals(pickedId) ? SoundEvents.SAND_HIT : SoundEvents.STONE_HIT,
                        SoundSource.HOSTILE,
                        0.65f,
                        0.95f
                );
                int remHp = Math.max(1, maxHp - entry.dmg);
                int filled = Math.max(1, Math.min(10, Math.round(((float) remHp / maxHp) * 10.0f)));
                StringBuilder bar = new StringBuilder(10);
                for (int biBar = 0; biBar < 10; biBar++) {
                    bar.append(biBar < filled ? '█' : '░');
                }
                Component hitMsg = Component.literal("§c[敵軍破拆工事] §f" + label + " 耐久 §e" + remHp + "/" + maxHp + " HP §7[" + bar + "]");
                for (int pi = 0; pi < notifyPlayers.size(); pi++) {
                    ServerPlayer sp = notifyPlayers.get(pi);
                    if (sp != null) sp.displayClientMessage(hitMsg, true);
                }
            }
        }

        return broken;
    }

    public static int[] tickCitadelBossPhases(
            MinecraftServer srv,
            ServerLevel level,
            int rx,
            int ry,
            int rz,
            int tick,
            int curPhase,
            int pylonsIntact,
            double diffMult,
            int lastEmpTick
    ) {
        int basePhase = Math.max(1, curPhase);
        if (srv == null || level == null || !level.isLoaded(new BlockPos(rx, ry, rz))) {
            return new int[]{basePhase, 0, 0, 0, 100};
        }

        AABB box = new AABB(rx - 96.0, ry - 24.0, rz - 96.0, rx + 96.0, ry + 48.0, rz + 96.0);
        LivingEntity boss = null;
        double lowestHpPct = Double.MAX_VALUE;
        for (LivingEntity e : level.getEntitiesOfClass(LivingEntity.class, box, Entity::isAlive)) {
            if (e.getTags().contains("sb_citadel_boss")) {
                double hpPctCand = (double) e.getHealth() / Math.max(1.0, (double) e.getMaxHealth());
                if (boss == null || hpPctCand < lowestHpPct) {
                    boss = e;
                    lowestHpPct = hpPctCand;
                }
            }
        }
        if (boss == null) {
            return new int[]{basePhase, 0, 0, 0, 0};
        }

        int hpPct = (int) Math.round(100.0 * boss.getHealth() / Math.max(1.0, boss.getMaxHealth()));
        int targetPhase = basePhase;
        if (basePhase < 2 && (hpPct <= 70 || pylonsIntact <= 2)) {
            targetPhase = 2;
        }
        if (basePhase < 3 && (hpPct <= 35 || pylonsIntact <= 0)) {
            targetPhase = 3;
        }

        double bx = boss.getX();
        double by = boss.getY();
        double bz = boss.getZ();

        if (pylonsIntact > 0 && (tick % 20) == 0) {
            spawnDustBeam(level, rx + 0.5, ry + 2.5, rz + 0.5, bx, by + 1.8, bz, 0.95f, 0.35f, 1.0f, 1.3f, 8);
            int resAmp = pylonsIntact >= 3 ? 2 : 1;
            boss.addEffect(new MobEffectInstance(MobEffects.DAMAGE_RESISTANCE, 80, resAmp, true, false));
        }

        List<ServerPlayer> pls = srv.getPlayerList().getPlayers();
        boolean transitioned = targetPhase > basePhase;
        int airdropWave = 0;
        boolean doEmp = false;

        if (transitioned) {
            if (targetPhase == 2) {
                Component msg = Component.literal("§4§l[主堡統領・第二階段：EMP 脈衝過載] §f異變要塞指揮官釋放高壓電磁脈衝，並呼叫空降突擊護衛！");
                for (int pi = 0; pi < pls.size(); pi++) {
                    ServerPlayer sp = pls.get(pi);
                    if (sp != null) sp.sendSystemMessage(msg);
                }
                level.playSound(null, bx, by, bz, SoundEvents.BEACON_DEACTIVATE, SoundSource.HOSTILE, 1.5f, 0.7f);
                spawnDustRing(level, bx, by + 0.8, bz, 8.0, 16, 0.15f, 0.85f, 1.0f, 1.8f);
                spawnDustRing(level, bx, by + 1.2, bz, 14.0, 20, 0.15f, 0.85f, 1.0f, 1.8f);
                boss.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 600, 0, false, true));
                airdropWave = 2;
                doEmp = true;
            } else if (targetPhase == 3) {
                Component msg = Component.literal("§4§l[主堡統領・最終階段：毀滅協議] §f護盾崩潰！指揮官進入終極狂暴，移速與攻擊飆升並啟動最終空降總攻！");
                for (int pi = 0; pi < pls.size(); pi++) {
                    ServerPlayer sp = pls.get(pi);
                    if (sp != null) sp.sendSystemMessage(msg);
                }
                level.playSound(null, bx, by, bz, SoundEvents.ENDER_DRAGON_GROWL, SoundSource.HOSTILE, 1.5f, 0.85f);
                spawnDustRing(level, bx, by + 0.8, bz, 10.0, 18, 1.0f, 0.12f, 0.12f, 2.0f);
                spawnDustRing(level, bx, by + 1.4, bz, 18.0, 24, 1.0f, 0.12f, 0.12f, 2.0f);
                boss.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 1200, 1, false, true));
                boss.addEffect(new MobEffectInstance(MobEffects.DAMAGE_BOOST, 1200, 0, false, true));
                airdropWave = 3;
                doEmp = true;
            }
        }

        int empFired = 0;
        if (targetPhase >= 2 && (doEmp || (tick - lastEmpTick) >= 260)) {
            empFired = 1;
            spawnDustRing(level, bx, by + 0.6, bz, 6.0, 14, 0.15f, 0.85f, 1.0f, 1.6f);
            spawnDustRing(level, bx, by + 0.6, bz, 12.0, 20, 0.15f, 0.85f, 1.0f, 1.6f);
            spawnParticleCloud(level, "minecraft:electric_spark", bx, by + 1.5, bz, 3.0, 1.5, 3.0, 0.12, 28);
            level.playSound(null, bx, by, bz, SoundEvents.WARDEN_SONIC_BOOM, SoundSource.HOSTILE, 1.2f, 1.15f);

            for (int pi = 0; pi < pls.size(); pi++) {
                ServerPlayer sp = pls.get(pi);
                if (sp == null || sp.isSpectator() || sp.isCreative() || sp.level() != level) continue;
                double dx = sp.getX() - bx;
                double dz = sp.getZ() - bz;
                double dist = Math.hypot(dx, dz);
                if (dist <= 16.0) {
                    if (dist > 0.1) {
                        sp.push((dx / dist) * 0.85, 0.35, (dz / dist) * 0.85);
                        sp.hurtMarked = true;
                    }
                    sp.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 80, 0, false, true));
                    sp.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, 80, 0, false, true));
                    sp.hurt(level.damageSources().magic(), (float) (5.0 * diffMult));
                }
            }

            AABB empBox = new AABB(bx - 16.0, by - 8.0, bz - 16.0, bx + 16.0, by + 12.0, bz + 16.0);
            for (Entity ve : level.getEntitiesOfClass(Entity.class, empBox, Entity::isAlive)) {
                if (!isSupportedVehicleId(entityIdOf(ve))) continue;
                Class<?> vCls = ve.getClass();
                Method mHasEn = lookupMethod(ENTITY_HAS_ENERGY, vCls, "hasEnergyStorage");
                Method mGetEn = lookupMethod(ENTITY_GET_ENERGY, vCls, "getEnergy");
                Method mSetEn = lookupMethod(ENTITY_SET_ENERGY, vCls, "setEnergy", int.class);
                if (mHasEn != null && mGetEn != null && mSetEn != null) {
                    try {
                        if (Boolean.TRUE.equals(mHasEn.invoke(ve))) {
                            int curE = ((Number) mGetEn.invoke(ve)).intValue();
                            if (curE > 0) {
                                int drain = Math.max(1, (int) Math.round(curE * 0.15));
                                mSetEn.invoke(ve, Math.max(0, curE - drain));
                            }
                        }
                    } catch (Throwable ignored) {
                    }
                }
            }
        }

        return new int[]{targetPhase, transitioned ? 1 : 0, empFired, airdropWave, hpPct};
    }
}
