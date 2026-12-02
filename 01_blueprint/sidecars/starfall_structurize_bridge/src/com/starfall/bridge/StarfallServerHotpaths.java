package com.starfall.bridge;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.AABB;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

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
}
