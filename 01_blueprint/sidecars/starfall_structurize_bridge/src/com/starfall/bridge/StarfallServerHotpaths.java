package com.starfall.bridge;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.particles.ParticleType;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.particles.SimpleParticleType;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.numbers.BlankFormat;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.ServerScoreboard;
import net.minecraft.server.bossevents.CustomBossEvent;
import net.minecraft.server.bossevents.CustomBossEvents;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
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
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.scores.DisplaySlot;
import net.minecraft.world.scores.Objective;
import net.minecraft.world.scores.PlayerTeam;
import net.minecraft.world.scores.ScoreAccess;
import net.minecraft.world.scores.ScoreHolder;
import net.minecraft.world.scores.Team;
import net.minecraft.world.scores.criteria.ObjectiveCriteria;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.WeakHashMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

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
            "sb_bm_sapper"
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
            "sb_cap_defender",
            "sb_power_saboteur"
    );

    private static final Set<String> FRIENDLY_DEFENDER_TAGS = Set.of(
            "sb_base_guard",
            "sb_hired_guard",
            "sb_lane_ally",
            "sb_lane_friendly",
            "sb_miner_guard",
            "sb_support_mech",
            "sb_contract_convoy"
    );

    private static final Map<MinecraftServer, Map<String, Map<String, String>>> SIDEBAR_CACHE =
            Collections.synchronizedMap(new WeakHashMap<>());
    private static final Map<MinecraftServer, String[]> ELITE_BAR_CACHE =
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
            Map.entry("undead_revamp2:theimmortal", "特感・不朽腐屍")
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

    private static boolean hasAnyTag(Entity ent, Set<String> checkTags) {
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

    public static int countNearHostiles(ServerLevel level, int cx, int cy, int cz) {
        if (level == null) return 0;
        AABB box = new AABB(cx - 112.0, cy - 24.0, cz - 112.0, cx + 112.0, cy + 64.0, cz + 112.0);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, box, StarfallServerHotpaths::isHostileEnemy);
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
        AABB box = new AABB(cx - 112.0, cy - 24.0, cz - 112.0, cx + 112.0, cy + 64.0, cz + 112.0);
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
            return cap;
        }
        return kept.size();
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
            if (dayNum < 15 && !(isCitadel || (tags != null && tags.contains("sb_lane_enemy")))) {
                if (isEarlyGunItem(ent.getMainHandItem())) {
                    ent.setItemInHand(InteractionHand.MAIN_HAND, ItemStack.EMPTY);
                }
                if (isEarlyGunItem(ent.getOffhandItem())) {
                    ent.setItemInHand(InteractionHand.OFF_HAND, ItemStack.EMPTY);
                }
            }
            try {
                ent.addEffect(new MobEffectInstance(MobEffects.GLOWING, 80, 0, false, false));
                count++;
            } catch (Throwable ignored) {
            }
        }
        return count;
    }

    public static int retreatDaytimeSurfaceMobs(ServerLevel level, int cx, int cy, int cz) {
        if (level == null) return 0;
        AABB box = new AABB(cx - 96.0, cy - 12.0, cz - 96.0, cx + 96.0, cy + 56.0, cz + 96.0);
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
            if (Math.abs(pl.getY() - cy) > yTol) continue;
            double dx = pl.getX() - gxCenter;
            double dz = pl.getZ() - gzCenter;
            if ((dx * dx + dz * dz) <= threshSq) {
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
            if (e.isRemoved() || isHostileEnemy(e)) continue;
            Set<String> tags = e.getTags();
            if (tags == null || (!tags.contains("sb_base_guard") && !tags.contains("sb_hired_guard") && !tags.contains("sb_support_mech"))) {
                continue;
            }
            if (Math.abs(e.getY() - cy) > yTol) continue;
            double dx = e.getX() - gxCenter;
            double dz = e.getZ() - gzCenter;
            if ((dx * dx + dz * dz) <= threshSq) {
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
        for (int off = -1; off <= 1; off++) {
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
        String eid = entityIdOf(ent);
        if (eid.startsWith("recruits:")
                || eid.startsWith("tacz_turrets:")
                || eid.startsWith("easy_npc:")
                || "minecraft:villager".equals(eid)
                || "minecraft:iron_golem".equals(eid)) {
            return true;
        }
        return hasAnyTag(ent, FRIENDLY_DEFENDER_TAGS);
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
        for (Entity e : unique.values()) {
            String eid = entityIdOf(e);
            if ((eid.startsWith("recruits:") || e.getTags().contains("sb_base_guard")) && e instanceof Mob m) {
                guards.add(m);
            } else if (!isPaused && isHostileEnemy(e) && !isFriendlyDefender(e) && e instanceof LivingEntity le) {
                mobs.add(le);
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

            LivingEntity curTgt = g.getTarget();
            if (curTgt != null) {
                if (isPaused || (curTgt instanceof ServerPlayer) || isFriendlyDefender(curTgt) || !curTgt.isAlive()) {
                    g.setTarget(null);
                    g.setLastHurtByMob(null);
                    g.setLastHurtByPlayer(null);
                    curTgt = null;
                }
            }

            if (!isPaused && curTgt == null && !mobs.isEmpty()) {
                LivingEntity best = null;
                double bestD2 = 28.0 * 28.0;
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
                if (best != null) {
                    g.setTarget(best);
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
                if (!isSpecialInfected(ent)) continue;
                if (seen.putIfAbsent(ent.getUUID(), ent) != null) continue;
                double dx = ent.getX() - px;
                double dy = ent.getY() - py;
                double dz = ent.getZ() - pz;
                candidates.add(new EliteCandidate(ent, dx * dx + dy * dy + dz * dz));
            }
        }

        candidates.sort(Comparator.comparingDouble(EliteCandidate::distSq));
        int activeCount = Math.min(3, candidates.size());
        for (int slot = 0; slot < 3; slot++) {
            ResourceLocation barId = ResourceLocation.fromNamespaceAndPath("starfall", "elite_" + slot);
            if (slot < candidates.size()) {
                LivingEntity mob = candidates.get(slot).entity();
                String eid = entityIdOf(mob);
                String label = ELITE_NAMES_ZH.get(eid);
                if (label == null) {
                    Component dn = mob.getDisplayName();
                    label = "特感威脅・" + (dn != null ? dn.getString() : eid);
                }
                float rawHp = mob.getHealth();
                float rawMax = mob.getMaxHealth();
                if (!Float.isFinite(rawHp) || !Float.isFinite(rawMax) || rawMax <= 0.0f) continue;
                int hp = Math.max(0, Math.round(rawHp));
                int maxHp = Math.max(1, Math.round(rawMax));
                boolean isRed = mob.getTags().contains("sb_apex_boss") || maxHp >= 120;
                String titleText = (isRed ? "§c§l" : "§d§l") + label + " §f(" + hp + "/" + maxHp + ")";

                List<ServerPlayer> nearList = new ArrayList<>();
                StringBuilder uuidSb = new StringBuilder();
                double mx = mob.getX();
                double my = mob.getY();
                double mz = mob.getZ();
                for (int pj = 0; pj < allPlayers.size(); pj++) {
                    ServerPlayer pl2 = allPlayers.get(pj);
                    if (pl2 == null || pl2.isSpectator() || pl2.serverLevel() != level) continue;
                    double dx2 = pl2.getX() - mx;
                    double dy2 = pl2.getY() - my;
                    double dz2 = pl2.getZ() - mz;
                    if (dx2 * dx2 + dy2 * dy2 + dz2 * dz2 <= 52.0 * 52.0) {
                        nearList.add(pl2);
                        uuidSb.append(pl2.getUUID()).append(',');
                    }
                }

                String cacheKey = titleText + "|" + hp + "|" + maxHp + "|" + (isRed ? "R" : "P") + "|" + uuidSb;
                CustomBossEvent bar = cbe.get(barId);
                if (bar == null || !cacheKey.equals(slotCache[slot])) {
                    Component titleComp = Component.literal(titleText);
                    if (bar == null) {
                        bar = cbe.create(barId, titleComp);
                    } else {
                        bar.setName(titleComp);
                    }
                    bar.setColor(isRed ? BossEvent.BossBarColor.RED : BossEvent.BossBarColor.PURPLE);
                    bar.setOverlay(BossEvent.BossBarOverlay.NOTCHED_10);
                    bar.setMax(maxHp);
                    bar.setValue(hp);
                    bar.setVisible(true);
                    bar.setPlayers(nearList);
                    slotCache[slot] = cacheKey;
                }
                ACTIVE_ELITE_SLOTS[slot] = true;
            } else if (ACTIVE_ELITE_SLOTS[slot] || slotCache[slot] != null) {
                CustomBossEvent oldBar = cbe.get(barId);
                if (oldBar != null) {
                    oldBar.removeAllPlayers();
                    cbe.remove(oldBar);
                }
                slotCache[slot] = null;
                ACTIVE_ELITE_SLOTS[slot] = false;
            }
        }
        return activeCount;
    }

    public static int[] countOutpostEntities(ServerLevel level, int ox, int oy, int oz) {
        if (level == null || !level.isLoaded(new BlockPos(ox, oy, oz))) {
            return new int[]{0, 0, 0};
        }
        AABB box = new AABB(ox - 18.0, oy - 8.0, oz - 18.0, ox + 18.0, oy + 14.0, oz + 18.0);
        List<Entity> ents = level.getEntitiesOfClass(Entity.class, box, Entity::isAlive);
        int fIn = 0;
        int eIn = 0;
        int contested = 0;
        for (int i = 0; i < ents.size(); i++) {
            Entity e = ents.get(i);
            Set<String> tags = e.getTags();
            boolean isLaneEnemyOrCap = tags.contains("sb_lane_enemy") || tags.contains("sb_cap_defender");
            if (isLaneEnemyOrCap) {
                contested++;
            }
            if (tags.contains("sb_lane_friendly") || tags.contains("sb_base_guard") || tags.contains("sb_hired_guard")) {
                fIn++;
            } else if (isLaneEnemyOrCap || (isHostileEnemy(e) && !isFriendlyDefender(e))) {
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
        return false;
    }

    public static int ensureAllPlayersAllied(MinecraftServer srv) {
        if (srv == null) return 0;
        ServerScoreboard sb = srv.getScoreboard();
        if (sb == null) return 0;
        PlayerTeam team = sb.getPlayerTeam("sb_allies");
        if (team == null) {
            team = sb.addPlayerTeam("sb_allies");
            team.setAllowFriendlyFire(false);
            team.setCollisionRule(Team.CollisionRule.PUSH_OTHER_TEAMS);
        } else if (team.isAllowFriendlyFire()) {
            team.setAllowFriendlyFire(false);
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
        if (level == null || lv <= 0) return new int[]{0, 0};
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
            if ((ey < (cy - 10.0) || distCore > 68.0) && !nearPlayer) {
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
            for (int ri = 0; ri < raiders.size(); ri++) {
                LivingEntity re = raiders.get(ri);
                try {
                    re.addEffect(new MobEffectInstance(MobEffects.GLOWING, 140, 0, false, false));
                    highlighted++;
                } catch (Throwable ignored) {
                }
                if (ri == 0) {
                    double dx = re.getX() - cx;
                    double dz = re.getZ() - cz;
                    sampleDist = (int) Math.round(Math.hypot(dx, dz));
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
            AABB pBox = new AABB(pl.getX() - 36.0, pl.getY() - 24.0, pl.getZ() - 36.0, pl.getX() + 36.0, pl.getY() + 24.0, pl.getZ() + 36.0);
            for (LivingEntity e : level.getEntitiesOfClass(LivingEntity.class, pBox, Entity::isAlive)) {
                if (e.getTags().contains("sb_anti_armor") && seenIds.add(e.getId())) {
                    troopers.add(e);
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
            double bestD2 = 28.0 * 28.0;
            AABB scanBox = new AABB(tx - 28.0, ty - 12.0, tz - 28.0, tx + 28.0, ty + 16.0, tz + 28.0);
            for (Entity cand : level.getEntitiesOfClass(Entity.class, scanBox, Entity::isAlive)) {
                if (entityIdOf(cand).startsWith("superbwarfare:")
                        && (cand instanceof LivingEntity || lookupMethod(ENTITY_GET_MAX_HEALTH, cand.getClass(), "getMaxHealth") != null)) {
                    double d2 = (cand.getX() - tx) * (cand.getX() - tx) + (cand.getZ() - tz) * (cand.getZ() - tz);
                    if (d2 <= bestD2) {
                        bestD2 = d2;
                        target = cand;
                    }
                }
            }
            if (target == null) {
                double bestP2 = 24.0 * 24.0;
                for (int pi = 0; pi < pls.size(); pi++) {
                    ServerPlayer pl = pls.get(pi);
                    if (pl == null || !pl.isAlive() || pl.isSpectator()) continue;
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
                level.playSound(null, tx, ty, tz, SoundEvents.NOTE_BLOCK_PLING, SoundSource.MASTER, 1.0f, 1.8f);
                Component warnMsg = Component.literal("§c[反裝甲警報] §f敵方火箭兵已鎖定載具／防線（2 秒後發射）！");
                for (int pi = 0; pi < pls.size(); pi++) {
                    ServerPlayer pl = pls.get(pi);
                    if (pl != null && pl.isAlive()) {
                        double dxp = pl.getX() - tx;
                        double dzp = pl.getZ() - tz;
                        if ((dxp * dxp + dzp * dzp) <= 576.0) {
                            pl.sendSystemMessage(warnMsg);
                        }
                    }
                }
                continue;
            }

            if (force || tick >= lockUntil) {
                StarfallStructurizeBridge.setEntityInt(tr, "sb_aa_lock_tick", 0);
                StarfallStructurizeBridge.setEntityInt(tr, "sb_aa_cd_tick", tick + 120);
                shots++;
                spawnBeamParticles(level, tx, ty + 1.4, tz, kx, ky, kz, "minecraft:large_smoke", 8);
                spawnBeamParticles(level, tx, ty + 1.4, tz, kx, ky, kz, "minecraft:flame", 8);
                spawnParticleCloud(level, "minecraft:explosion", kx, ky, kz, 0.4, 0.4, 0.4, 0.05, 4);
                level.playSound(null, kx, ky, kz, SoundEvents.GENERIC_EXPLODE, SoundSource.MASTER, 1.1f, 0.9f);

                AABB impBox = new AABB(kx - 4.0, ky - 3.0, kz - 4.0, kx + 4.0, ky + 3.0, kz + 4.0);
                for (Entity ie : level.getEntitiesOfClass(Entity.class, impBox, Entity::isAlive)) {
                    double distImp = Math.hypot(ie.getX() - kx, ie.getZ() - kz);
                    if (entityIdOf(ie).startsWith("superbwarfare:")
                            && (ie instanceof LivingEntity || lookupMethod(ENTITY_GET_MAX_HEALTH, ie.getClass(), "getMaxHealth") != null)
                            && distImp <= 4.0) {
                        ie.hurt(level.damageSources().explosion(tr, tr), 28.0f);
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

    private static boolean repairAndChargeVehicle(Entity e, float minHeal, float fracHeal, boolean clearRepairCd) {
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
            if (eid.startsWith("superbwarfare:") && lookupMethod(ENTITY_GET_MAX_HEALTH, e.getClass(), "getMaxHealth") != null) {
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
            } else if (eid.startsWith("superbwarfare:") && lookupMethod(ENTITY_GET_MAX_HEALTH, e.getClass(), "getMaxHealth") != null) {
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
}
