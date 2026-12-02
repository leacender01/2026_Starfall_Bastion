package com.starfall.bridge;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.numbers.BlankFormat;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.ServerScoreboard;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Container;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Blocks;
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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.WeakHashMap;
import java.util.concurrent.ConcurrentHashMap;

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
            "sb_miner_guard"
    );

    private static final Map<MinecraftServer, Map<String, Map<String, String>>> SIDEBAR_CACHE =
            Collections.synchronizedMap(new WeakHashMap<>());
    private static final ConcurrentHashMap<Class<?>, Method> RECRUIT_GET_STATE = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> RECRUIT_SET_AGGRO = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> RECRUIT_GET_INV = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Class<?>, Method> INV_ADD_ITEM = new ConcurrentHashMap<>();
    private static final Method SENTINEL_NONE;

    static {
        Method m = null;
        try {
            m = StarfallServerHotpaths.class.getDeclaredMethod("sentinelNone");
        } catch (NoSuchMethodException ignored) {
        }
        SENTINEL_NONE = m;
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

    private record KeptHostile(LivingEntity ent, double distCoreSq, boolean nearPlayer) {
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
            String eid = entityIdOf(ent);
            if (!isMobAllowedForDay(eid, dayNum, allowAir, allowSea, allowMutant, allowLightUndead, allowMidUndead, allowHeavyUndead)) {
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
            kept.add(new KeptHostile(ent, distCoreSq, nearPlayer));
        }

        int cap = Math.max(0, mobCap);
        if (kept.size() > cap) {
            kept.sort(Comparator
                    .comparing(KeptHostile::nearPlayer)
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
            if (dayNum <= 10 && isFlyingMobId(eid) && !isCitadel) {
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
}
