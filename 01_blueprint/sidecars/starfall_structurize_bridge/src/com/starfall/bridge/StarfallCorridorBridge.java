package com.starfall.bridge;

import com.starfall.bridge.StarfallHoloNetwork.PlaceHoloWallPayload;
import com.starfall.bridge.StarfallWallPresets.BlockPlacement;
import com.starfall.bridge.StarfallWallPresets.WallPreset;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.HolderGetter;
import net.minecraft.core.HolderLookup;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.NbtUtils;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.BlockTags;
import net.minecraft.tags.TagKey;
import net.minecraft.util.datafix.DataFixTypes;
import net.minecraft.world.Clearable;
import net.minecraft.world.Container;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.npc.AbstractVillager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BambooSaplingBlock;
import net.minecraft.world.level.block.BambooStalkBlock;
import net.minecraft.world.level.block.BaseRailBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.BushBlock;
import net.minecraft.world.level.block.CarpetBlock;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.SnowLayerBlock;
import net.minecraft.world.level.block.SugarCaneBlock;
import net.minecraft.world.level.block.TorchBlock;
import net.minecraft.world.level.block.VineBlock;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.Property;
import net.minecraft.world.level.saveddata.SavedData;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.fml.event.lifecycle.FMLCommonSetupEvent;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.entity.ProjectileImpactEvent;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import net.neoforged.neoforge.event.level.BlockEvent;
import net.neoforged.neoforge.event.level.ExplosionEvent;
import net.neoforged.neoforge.event.server.ServerStartingEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@EventBusSubscriber(modid = "starfall_structurize_bridge")
public final class StarfallCorridorBridge {
    public static final double CORRIDOR_SAFE_LIMIT = 180.0;
    public static final double ROAD_SPUR_SNAP_RADIUS = 6.0;
    public static final double PREP_PHASE_LOCKDOWN_RADIUS = 120.0;
    public static final double AIRDROP_EXPEDITION_TIER1_DIST = 300.0;
    public static final double AIRDROP_EXPEDITION_TIER2_DIST = 600.0;
    public static final int CAMPAIGN_RELOCATE_MIN_DIST = 4200;
    public static final int CAMPAIGN_RELOCATE_SPAN_DIST = 700;
    public static final int LOCAL_DIG_MAX_DEPTH = 8;
    public static final int SAPPER_TRENCH_MAX_DEPTH = 3;
    public static final int SALVAGE_HOLD_TICKS = 60;

    private static final String FORT_FRAME_ID = "starfall_bastion:fort_frame";
    private static final String REFINED_ALLOY_ID = "starfall_bastion:refined_alloy_ingot";
    private static final String REPAIR_HAMMER_ID = "starfall_bastion:repair_hammer";
    private static final String SAPPER_SHOVEL_ID = "starfall_bastion:sapper_shovel";
    private static final String SAPPER_AXE_ID = "starfall_bastion:sapper_axe";
    private static final String FOXHOLE_CRATE_ID = "starfall_bastion:foxhole_crate";
    private static final String TIMED_C4_ID = "starfall_bastion:timed_c4";

    private static final TagKey<Block> TAG_TACTICAL_BEACONS_BLOCK = TagKey.create(
            Registries.BLOCK, ResourceLocation.fromNamespaceAndPath("starfall_bastion", "tactical_beacons"));
    private static final TagKey<Item> TAG_TACTICAL_BEACONS_ITEM = TagKey.create(
            Registries.ITEM, ResourceLocation.fromNamespaceAndPath("starfall_bastion", "tactical_beacons"));

    private static final Map<UUID, SalvageHoldState> SALVAGE_HOLDS = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_STRIKE_TICK = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_GUARD_MSG_MS = new ConcurrentHashMap<>();
    private static final List<PendingC4> PENDING_C4 = new ArrayList<>();
    private static volatile boolean handlerRegistered = false;

    private StarfallCorridorBridge() {
    }

    @EventBusSubscriber(modid = "starfall_structurize_bridge", bus = EventBusSubscriber.Bus.MOD)
    public static final class ModBusSubscriber {
        @SubscribeEvent
        public static void onCommonSetup(FMLCommonSetupEvent event) {
            ensureHoloWallHandler();
        }
    }

    public static void ensureHoloWallHandler() {
        StarfallHoloNetwork.registerHoloWallHandler(StarfallCorridorBridge::handlePlaceHoloWall);
        handlerRegistered = true;
    }

    @SubscribeEvent
    public static void onServerStarting(ServerStartingEvent event) {
        ensureHoloWallHandler();
        SALVAGE_HOLDS.clear();
        LAST_STRIKE_TICK.clear();
        synchronized (PENDING_C4) {
            PENDING_C4.clear();
        }
    }

    private static final class SalvageHoldState {
        String siteId;
        long startTick;
        long lastSeenTick;
        long lastNotifyTick;
    }

    private static final class PendingC4 {
        BlockPos pos;
        long explodeAtTick;
        UUID placerUuid;
    }

    public static final class FortSite {
        public String siteId;
        public BlockPos origin;
        public String presetId;
        public int rotSteps;
        public int progress;
        public int alloyPaid;
        public int hp;
        public int maxHp;
        public boolean damagedVisualApplied;
        public long lastStrikeTick;
        public String lastStrikerUuid = "";
        public long prevOtherStrikeTick;
        public String prevOtherStrikerUuid = "";
        public int minYRel;
        public int maxYRel;
        public final List<BlockPos> trackedBlocks = new ArrayList<>();

        public CompoundTag toTag() {
            CompoundTag t = new CompoundTag();
            t.putString("siteId", siteId == null ? "" : siteId);
            t.putLong("origin", origin == null ? 0L : origin.asLong());
            t.putString("presetId", presetId == null ? "" : presetId);
            t.putInt("rotSteps", rotSteps & 3);
            t.putInt("progress", Math.max(0, Math.min(100, progress)));
            t.putInt("alloyPaid", Math.max(0, alloyPaid));
            t.putInt("hp", Math.max(0, hp));
            t.putInt("maxHp", Math.max(1, maxHp));
            t.putBoolean("damagedVisualApplied", damagedVisualApplied);
            t.putLong("lastStrikeTick", lastStrikeTick);
            t.putString("lastStrikerUuid", lastStrikerUuid == null ? "" : lastStrikerUuid);
            t.putLong("prevOtherStrikeTick", prevOtherStrikeTick);
            t.putString("prevOtherStrikerUuid", prevOtherStrikerUuid == null ? "" : prevOtherStrikerUuid);
            t.putInt("minYRel", minYRel);
            t.putInt("maxYRel", maxYRel);
            long[] arr = new long[trackedBlocks.size()];
            for (int i = 0; i < trackedBlocks.size(); i++) {
                arr[i] = trackedBlocks.get(i).asLong();
            }
            t.putLongArray("trackedBlocks", arr);
            return t;
        }

        public static FortSite fromTag(CompoundTag t) {
            if (t == null || !t.contains("siteId")) return null;
            FortSite s = new FortSite();
            s.siteId = t.getString("siteId");
            s.origin = BlockPos.of(t.getLong("origin"));
            s.presetId = t.getString("presetId");
            s.rotSteps = t.getInt("rotSteps") & 3;
            s.progress = Math.max(0, Math.min(100, t.getInt("progress")));
            s.alloyPaid = Math.max(0, t.getInt("alloyPaid"));
            s.maxHp = Math.max(1, t.getInt("maxHp"));
            s.hp = Math.max(0, Math.min(s.maxHp, t.getInt("hp")));
            s.damagedVisualApplied = t.getBoolean("damagedVisualApplied");
            s.lastStrikeTick = t.getLong("lastStrikeTick");
            s.lastStrikerUuid = t.getString("lastStrikerUuid");
            s.prevOtherStrikeTick = t.getLong("prevOtherStrikeTick");
            s.prevOtherStrikerUuid = t.getString("prevOtherStrikerUuid");
            s.minYRel = t.getInt("minYRel");
            s.maxYRel = t.getInt("maxYRel");
            long[] arr = t.getLongArray("trackedBlocks");
            for (long l : arr) {
                s.trackedBlocks.add(BlockPos.of(l));
            }
            return s;
        }
    }

    public static final class FortSitesSavedData extends SavedData {
        private static final String DATA_NAME = "starfall_corridor_fort_sites";
        private static final SavedData.Factory<FortSitesSavedData> FACTORY = new SavedData.Factory<>(
                FortSitesSavedData::new,
                FortSitesSavedData::load,
                DataFixTypes.LEVEL
        );

        public final Map<String, FortSite> sites = new LinkedHashMap<>();
        public final Map<Long, String> posToSite = new HashMap<>();
        public final Map<Long, CompoundTag> destroyedTacticalBlocks = new HashMap<>();

        public static FortSitesSavedData get(ServerLevel level) {
            if (level == null || level.getServer() == null) return null;
            ServerLevel ow = level.getServer().overworld();
            if (ow == null) ow = level;
            return ow.getDataStorage().computeIfAbsent(FACTORY, DATA_NAME);
        }

        public static FortSitesSavedData load(CompoundTag tag, HolderLookup.Provider registries) {
            FortSitesSavedData d = new FortSitesSavedData();
            if (tag == null) return d;
            ListTag list = tag.getList("sites", Tag.TAG_COMPOUND);
            for (int i = 0; i < list.size(); i++) {
                FortSite fs = FortSite.fromTag(list.getCompound(i));
                if (fs != null && fs.siteId != null && !fs.siteId.isEmpty()) {
                    d.sites.put(fs.siteId, fs);
                    for (BlockPos p : fs.trackedBlocks) {
                        d.posToSite.put(p.asLong(), fs.siteId);
                    }
                }
            }
            ListTag dest = tag.getList("destroyed", Tag.TAG_COMPOUND);
            for (int i = 0; i < dest.size(); i++) {
                CompoundTag item = dest.getCompound(i);
                if (item.contains("pos") && item.contains("state")) {
                    d.destroyedTacticalBlocks.put(item.getLong("pos"), item.getCompound("state").copy());
                }
            }
            return d;
        }

        @Override
        public CompoundTag save(CompoundTag tag, HolderLookup.Provider registries) {
            ListTag list = new ListTag();
            for (FortSite fs : sites.values()) {
                if (fs != null) {
                    list.add(fs.toTag());
                }
            }
            tag.put("sites", list);

            ListTag dest = new ListTag();
            for (Map.Entry<Long, CompoundTag> e : destroyedTacticalBlocks.entrySet()) {
                if (e.getKey() == null || e.getValue() == null) continue;
                CompoundTag item = new CompoundTag();
                item.putLong("pos", e.getKey());
                item.put("state", e.getValue().copy());
                dest.add(item);
            }
            tag.put("destroyed", dest);
            return tag;
        }

        public FortSite findSiteAt(BlockPos pos) {
            if (pos == null) return null;
            String id = posToSite.get(pos.asLong());
            if (id == null) return null;
            return sites.get(id);
        }

        public void registerSite(FortSite site) {
            if (site == null || site.siteId == null) return;
            sites.put(site.siteId, site);
            for (BlockPos p : site.trackedBlocks) {
                posToSite.put(p.asLong(), site.siteId);
            }
            setDirty();
        }

        public void removeSite(String siteId) {
            if (siteId == null) return;
            FortSite removed = sites.remove(siteId);
            if (removed != null) {
                for (BlockPos p : removed.trackedBlocks) {
                    String cur = posToSite.get(p.asLong());
                    if (siteId.equals(cur)) {
                        posToSite.remove(p.asLong());
                    }
                }
            }
            posToSite.entrySet().removeIf(e -> siteId.equals(e.getValue()));
            setDirty();
        }
    }

    // -------------------------------------------------------------------------
    // Corridor distance calculation (matches KubeJS _sb_getFrontlineCorridorDistance)
    // -------------------------------------------------------------------------

    public static double getCorridorDistance(ServerLevel level, double x, double z) {
        if (level == null || level.getServer() == null) return 0.0;
        double best = StarfallWarfrontStore.getCorridorDistance(x, z);
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(level.getServer());
        if (pdata != null && pdata.contains("sb_core_x") && pdata.contains("sb_core_z")) {
            double dx = x - pdata.getInt("sb_core_x");
            double dz = z - pdata.getInt("sb_core_z");
            best = Math.min(best, Math.hypot(dx, dz));
        }
        return best > 900000.0 ? 0.0 : best;
    }

    public static boolean isInsideCorridor(ServerLevel level, double x, double z) {
        return getCorridorDistance(level, x, z) <= CORRIDOR_SAFE_LIMIT;
    }

    // -------------------------------------------------------------------------
    // Refined Alloy counting / charging / refunding
    // -------------------------------------------------------------------------

    private static Item getAlloyItem() {
        return BuiltInRegistries.ITEM.get(ResourceLocation.parse(REFINED_ALLOY_ID));
    }

    public static int countPlayerAlloy(Player player) {
        if (player == null) return 0;
        Item alloyItem = getAlloyItem();
        if (alloyItem == Items.AIR) return 0;
        int total = 0;
        for (int i = 0; i < player.getInventory().getContainerSize(); i++) {
            ItemStack st = player.getInventory().getItem(i);
            if (!st.isEmpty() && st.getItem() == alloyItem) {
                total += st.getCount();
            }
        }
        return total;
    }

    public static boolean consumePlayerAlloy(Player player, int amount) {
        if (player == null || amount <= 0) return true;
        if (player.isCreative()) return true;
        Item alloyItem = getAlloyItem();
        if (alloyItem == Items.AIR) return false;
        if (countPlayerAlloy(player) < amount) return false;
        int rem = amount;
        for (int i = 0; i < player.getInventory().getContainerSize() && rem > 0; i++) {
            ItemStack st = player.getInventory().getItem(i);
            if (!st.isEmpty() && st.getItem() == alloyItem) {
                int take = Math.min(rem, st.getCount());
                st.shrink(take);
                rem -= take;
                if (st.isEmpty()) {
                    player.getInventory().setItem(i, ItemStack.EMPTY);
                }
            }
        }
        player.getInventory().setChanged();
        return rem <= 0;
    }

    public static void refundPlayerAlloy(ServerPlayer player, int amount) {
        if (player == null || amount <= 0) return;
        Item alloyItem = getAlloyItem();
        if (alloyItem == Items.AIR) return;
        int rem = amount;
        while (rem > 0) {
            int batch = Math.min(64, rem);
            ItemStack stack = new ItemStack(alloyItem, batch);
            if (!player.getInventory().add(stack)) {
                player.drop(stack, false);
            }
            rem -= batch;
        }
        player.getInventory().setChanged();
    }

    // -------------------------------------------------------------------------
    // HoloWallHandler: strictly 180m + 0% fort_frame + Refined Alloy flow
    // -------------------------------------------------------------------------

    public static boolean handlePlaceHoloWall(ServerLevel level, ServerPlayer player, PlaceHoloWallPayload payload) {
        if (level == null || player == null || payload == null) return true;
        if (!Level.OVERWORLD.equals(level.dimension())) {
            player.displayClientMessage(Component.literal("§c[全息防線] 僅限於主世界地面架設戰術防線！"), true);
            return true;
        }
        WallPreset preset = StarfallWallPresets.getById(payload.presetId());
        if (preset == null) {
            player.displayClientMessage(Component.literal("§c[全息防線] 未知的防禦結構藍圖！"), true);
            return true;
        }
        BlockPos origin = payload.origin();
        int rotSteps = payload.rotSteps() & 3;
        List<BlockPlacement> rotBlocks = preset.getRotatedBlocks(rotSteps);

        // 0. Phase 0 120m HQ outer-zone build ban
        if (!player.isCreative() && StarfallWarfrontStore.getPhase() == 0) {
            int[] hq = StarfallWarfrontStore.getHqPos();
            if (hq != null && Math.hypot(origin.getX() + 0.5 - hq[0], origin.getZ() + 0.5 - hq[2]) > 120.0) {
                player.displayClientMessage(Component.literal(
                        "§c戰役尚未啟動：請返回指揮官沙盤確認戰線佈局（Phase 0 活動半徑與建造限制 120m）"), true);
                return true;
            }
        }

        // 1. Dynamic 180m frontline corridor enforcement
        if (!player.isCreative()) {
            double originDist = getCorridorDistance(level, origin.getX() + 0.5, origin.getZ() + 0.5);
            if (originDist > CORRIDOR_SAFE_LIMIT) {
                player.displayClientMessage(Component.literal(
                        "§c[全息防線] 超出 180m 前線補給走廊安全範圍（距離 " + (int) Math.round(originDist) + "m），無法架設防線！"), true);
                return true;
            }
            for (BlockPlacement b : rotBlocks) {
                double d = getCorridorDistance(level, origin.getX() + b.dx + 0.5, origin.getZ() + b.dz + 0.5);
                if (d > CORRIDOR_SAFE_LIMIT) {
                    player.displayClientMessage(Component.literal("§c[全息防線] 部分結構超出 180m 前線走廊邊界，已取消架設！"), true);
                    return true;
                }
            }
        }

        // 2. Protected base / facility overlap guard
        String structReason = StarfallWallPresets.findProtectedStructureReason(level, origin, rotBlocks);
        if (structReason != null) {
            player.displayClientMessage(Component.literal("§c[全息防線] 範圍重疊受保護設施（" + structReason + "），已取消建造！"), true);
            return true;
        }

        // 3. Skybridge / local surface elevation lock (+8m max for fort_frame)
        if (!player.isCreative() && StarfallWallPresets.violatesSkyBridgeLimit(level, origin, rotBlocks)) {
            player.displayClientMessage(Component.literal("§c[全息防線] 超過當地地表 +8 格防空上限，禁止空中搭橋！"), true);
            return true;
        }

        FortSitesSavedData data = FortSitesSavedData.get(level);
        if (data == null) return true;

        // 4. Prevent duplicate overlapping fort site
        for (BlockPlacement b : rotBlocks) {
            BlockPos bp = origin.offset(b.dx, b.dy, b.dz);
            if (data.findSiteAt(bp) != null) {
                player.displayClientMessage(Component.literal("§e[全息防線] 該處已有工事或藍圖工程框，請用工程錘敲擊或先回收！"), true);
                return true;
            }
        }

        // 5. Charge Refined Alloy ingots
        int alloyCost = StarfallWallPresets.computeAlloyCost(preset);
        int heldAlloy = countPlayerAlloy(player);
        if (!player.isCreative() && heldAlloy < alloyCost) {
            player.displayClientMessage(Component.literal(
                    "§c[全息防線] 精煉合金不足！需要 §e" + alloyCost + " §c個精煉合金錠（目前持有 §7" + heldAlloy + "§c）"), true);
            return true;
        }
        if (!consumePlayerAlloy(player, alloyCost)) {
            player.displayClientMessage(Component.literal("§c[全息防線] 扣除精煉合金失敗！"), true);
            return true;
        }

        // 6. Stamp 0% pass-through .noCollision() starfall_bastion:fort_frame
        Block fortFrame = BuiltInRegistries.BLOCK.get(ResourceLocation.parse(FORT_FRAME_ID));
        BlockState frameState = (fortFrame != null && fortFrame != Blocks.AIR)
                ? fortFrame.defaultBlockState()
                : Blocks.SCAFFOLDING.defaultBlockState();

        FortSite site = new FortSite();
        site.siteId = origin.asLong() + ":" + preset.id + ":" + rotSteps + ":" + level.getGameTime();
        site.origin = origin.immutable();
        site.presetId = preset.id;
        site.rotSteps = rotSteps;
        site.progress = 0;
        site.alloyPaid = player.isCreative() ? 0 : alloyCost;
        site.maxHp = Math.max(80, Math.min(400, preset.tier * 60 + 40));
        site.hp = site.maxHp;
        site.minYRel = Integer.MAX_VALUE;
        site.maxYRel = Integer.MIN_VALUE;

        for (BlockPlacement b : rotBlocks) {
            if ("minecraft:air".equals(b.blockId)) continue;
            site.minYRel = Math.min(site.minYRel, b.dy);
            site.maxYRel = Math.max(site.maxYRel, b.dy);
            BlockPos bp = origin.offset(b.dx, b.dy, b.dz);
            BlockState existing = level.getBlockState(bp);
            if (!existing.isAir() && isProtectedTerrainOrCore(existing)) {
                continue;
            }
            level.setBlock(bp, frameState, 2 | 16);
            StarfallPlayerBlocksSavedData.markPlaced(level, bp);
            site.trackedBlocks.add(bp);
        }
        if (site.minYRel == Integer.MAX_VALUE) {
            site.minYRel = 0;
            site.maxYRel = 3;
        }
        data.registerSite(site);

        level.playSound(null, origin, SoundEvents.SCAFFOLDING_PLACE, SoundSource.BLOCKS, 0.9F, 1.15F);
        level.sendParticles(ParticleTypes.END_ROD, origin.getX() + 0.5, origin.getY() + 1.0, origin.getZ() + 0.5,
                16, 1.5, 1.0, 1.5, 0.02);
        player.displayClientMessage(Component.literal(
                "§b[全息施工 0%] §f已鋪設「" + preset.title + "」無碰撞工程框（耗 §e" + alloyCost
                        + " §f精煉合金）§7| §e手持工程錘連續敲擊完工！"), true);
        return true;
    }

    // -------------------------------------------------------------------------
    // Construction progress: 0% -> 1% relocate -> 1..99% rebar growth -> 100% -> salvage
    // -------------------------------------------------------------------------

    public static boolean isPosInFortSite(ServerLevel level, BlockPos pos) {
        if (level == null || pos == null) return false;
        FortSitesSavedData data = FortSitesSavedData.get(level);
        return data != null && data.findSiteAt(pos) != null;
    }

    public static boolean tryHammerInteract(ServerLevel level, ServerPlayer player, BlockPos pos, boolean isSneaking) {
        if (level == null || player == null || pos == null) return false;
        FortSitesSavedData data = FortSitesSavedData.get(level);
        if (data == null) return false;
        FortSite site = data.findSiteAt(pos);
        if (site == null) return false;

        long nowTick = level.getGameTime();
        if (site.progress < 100) {
            Long prevStrike = LAST_STRIKE_TICK.get(player.getUUID());
            if (prevStrike != null && (nowTick - prevStrike) < 6L) {
                return true;
            }
            LAST_STRIKE_TICK.put(player.getUUID(), nowTick);
            advanceSiteProgress(level, data, site, player, pos);
            return true;
        }

        // Completed bunker: damage repair first if HP < maxHp, OR 3s hold-hammer lossless salvage
        if (site.hp < site.maxHp && isSneaking) {
            int heal = Math.min(site.maxHp - site.hp, 35);
            site.hp += heal;
            data.setDirty();
            updateSiteDamageVisual(level, data, site);
            level.playSound(null, pos, SoundEvents.ANVIL_USE, SoundSource.BLOCKS, 0.75F, 1.25F);
            level.sendParticles(ParticleTypes.HAPPY_VILLAGER, pos.getX() + 0.5, pos.getY() + 0.8, pos.getZ() + 0.5,
                    10, 0.4, 0.4, 0.4, 0.03);
            player.displayClientMessage(Component.literal(
                    "§a[工事搶修] §f堡壘耐久恢復 §e" + site.hp + "/" + site.maxHp), true);
            return true;
        }

        // Track 3.0s (60 ticks) continuous hold-hammer lossless salvage
        SalvageHoldState hold = SALVAGE_HOLDS.get(player.getUUID());
        if (hold == null || !site.siteId.equals(hold.siteId) || (nowTick - hold.lastSeenTick) > 12L) {
            hold = new SalvageHoldState();
            hold.siteId = site.siteId;
            hold.startTick = nowTick;
            hold.lastSeenTick = nowTick;
            hold.lastNotifyTick = 0L;
            SALVAGE_HOLDS.put(player.getUUID(), hold);
            player.displayClientMessage(Component.literal(
                    "§e[無損拆解準備] §f持續按住工程錘 3 秒即可 100% 回收 §b" + site.alloyPaid + " §f精煉合金…"), true);
            return true;
        }

        hold.lastSeenTick = nowTick;
        long elapsed = nowTick - hold.startTick;
        if (elapsed >= SALVAGE_HOLD_TICKS) {
            SALVAGE_HOLDS.remove(player.getUUID());
            salvageSiteLossless(level, data, site, player);
            return true;
        }
        if ((nowTick - hold.lastNotifyTick) >= 8L) {
            hold.lastNotifyTick = nowTick;
            double sec = elapsed / 20.0;
            int pct = (int) Math.min(99, (elapsed * 100L) / SALVAGE_HOLD_TICKS);
            level.playSound(null, pos, SoundEvents.IRON_DOOR_OPEN, SoundSource.BLOCKS, 0.35F, 1.4F + (pct / 200.0F));
            player.displayClientMessage(Component.literal(
                    String.format("§e[無損回收工期 %.1fs / 3.0s] §f(%d%%) §7鬆手即中斷防誤拆", sec, pct)), true);
        }
        return true;
    }

    private static void advanceSiteProgress(ServerLevel level, FortSitesSavedData data, FortSite site, ServerPlayer player, BlockPos hitPos) {
        long nowTick = level.getGameTime();
        String strikerId = player.getUUID().toString();
        boolean multiPlayerBoost = !site.lastStrikerUuid.isEmpty()
                && !site.lastStrikerUuid.equals(strikerId)
                && (nowTick - site.lastStrikeTick) <= 60L;
        int gain = multiPlayerBoost ? 35 : 25;

        int oldProgress = site.progress;
        int newProgress = Math.min(100, oldProgress + gain);
        site.prevOtherStrikerUuid = site.lastStrikerUuid;
        site.prevOtherStrikeTick = site.lastStrikeTick;
        site.lastStrikerUuid = strikerId;
        site.lastStrikeTick = nowTick;
        site.progress = newProgress;

        if (oldProgress == 0 && newProgress > 0) {
            relocateEntitiesFromSite(level, site);
        }

        WallPreset preset = StarfallWallPresets.getById(site.presetId);
        if (preset == null) {
            data.removeSite(site.siteId);
            return;
        }
        List<BlockPlacement> rotBlocks = preset.getRotatedBlocks(site.rotSteps);
        Rotation rot = StarfallWallPresets.rotationFromSteps(site.rotSteps);

        if (newProgress < 100) {
            renderConstructionScaffoldStage(level, site, rotBlocks, newProgress);
            level.playSound(null, hitPos, SoundEvents.ANVIL_USE, SoundSource.BLOCKS, 0.85F, 1.0F + (newProgress / 250.0F));
            level.sendParticles(ParticleTypes.ELECTRIC_SPARK, hitPos.getX() + 0.5, hitPos.getY() + 0.8, hitPos.getZ() + 0.5,
                    14, 0.6, 0.6, 0.6, 0.08);
            player.displayClientMessage(Component.literal(
                    "§e[工事施工中 " + newProgress + "%] "
                            + (multiPlayerBoost ? "§b(多人協作 +35%!) " : "")
                            + "§f繼續敲擊工程錘推進進度"), true);
        } else {
            // 100% completion: remove scaffolding & stamp finished bunker
            stampCompletedPreset(level, site, rotBlocks, rot);
            site.hp = site.maxHp;
            site.damagedVisualApplied = false;
            level.playSound(null, site.origin, SoundEvents.ANVIL_PLACE, SoundSource.BLOCKS, 1.0F, 1.1F);
            level.sendParticles(ParticleTypes.HAPPY_VILLAGER, site.origin.getX() + 0.5, site.origin.getY() + 1.5, site.origin.getZ() + 0.5,
                    24, 1.8, 1.2, 1.8, 0.04);
            player.displayClientMessage(Component.literal(
                    "§a[工事完工 100%] §f「" + preset.title + "」已就緒！§7(長按工程錘 3 秒可全額無損拆解)"), true);
        }
        data.setDirty();
    }

    private static void relocateEntitiesFromSite(ServerLevel level, FortSite site) {
        if (site.trackedBlocks.isEmpty()) return;
        int minX = Integer.MAX_VALUE, minY = Integer.MAX_VALUE, minZ = Integer.MAX_VALUE;
        int maxX = Integer.MIN_VALUE, maxY = Integer.MIN_VALUE, maxZ = Integer.MIN_VALUE;
        for (BlockPos p : site.trackedBlocks) {
            minX = Math.min(minX, p.getX());
            minY = Math.min(minY, p.getY());
            minZ = Math.min(minZ, p.getZ());
            maxX = Math.max(maxX, p.getX());
            maxY = Math.max(maxY, p.getY());
            maxZ = Math.max(maxZ, p.getZ());
        }
        AABB box = new AABB(minX - 0.5, minY - 0.5, minZ - 0.5, maxX + 1.5, maxY + 2.0, maxZ + 1.5);
        double cx = (minX + maxX + 1) * 0.5;
        double cz = (minZ + maxZ + 1) * 0.5;
        double pushDist = Math.max(maxX - minX, maxZ - minZ) * 0.5 + 2.2;
        List<LivingEntity> list = level.getEntitiesOfClass(LivingEntity.class, box);
        long safeUntil = level.getGameTime() + 60L;

        for (LivingEntity le : list) {
            if (le == null || !le.isAlive()) continue;
            boolean isFriendly = (le instanceof Player) || (le instanceof AbstractVillager)
                    || StarfallServerHotpaths.isFriendlyDefender(le);
            if (!isFriendly) continue;

            double vx = le.getX() - cx;
            double vz = le.getZ() - cz;
            double len = Math.hypot(vx, vz);
            if (len < 0.05) {
                vx = 0.0;
                vz = 1.0;
                len = 1.0;
            }
            double tx = cx + (vx / len) * pushDist;
            double tz = cz + (vz / len) * pushDist;
            int ty = StarfallWallPresets.findSurfaceY(level, (int) Math.floor(tx), (int) Math.floor(tz));
            try {
                CompoundTag tag = ((IEntityExtension) (Object) le).getPersistentData();
                tag.putLong("sb_reloc_safe_until", safeUntil);
                le.addTag("sb_reloc_safe");
            } catch (Throwable ignored) {
            }
            if (le instanceof ServerPlayer sp) {
                sp.teleportTo(tx, ty + 0.1, tz);
                sp.displayClientMessage(Component.literal("§e[施工安全警示] 已將您移出施工支架範圍，防卡牆保護中"), true);
            } else {
                le.teleportTo(tx, ty + 0.1, tz);
            }
        }
    }

    private static void renderConstructionScaffoldStage(ServerLevel level, FortSite site, List<BlockPlacement> rotBlocks, int progress) {
        Block rebarBlk = BuiltInRegistries.BLOCK.get(ResourceLocation.parse("superbwarfare:steel_block"));
        if (rebarBlk == Blocks.AIR) rebarBlk = Blocks.IRON_BARS;
        BlockState rebarState = rebarBlk.defaultBlockState();
        BlockState scaffoldState = Blocks.SCAFFOLDING.defaultBlockState();
        Block fortFrame = BuiltInRegistries.BLOCK.get(ResourceLocation.parse(FORT_FRAME_ID));
        BlockState frameState = (fortFrame != null && fortFrame != Blocks.AIR)
                ? fortFrame.defaultBlockState()
                : Blocks.SCAFFOLDING.defaultBlockState();

        int spanY = Math.max(1, site.maxYRel - site.minYRel);
        int activeTopDy = site.minYRel + (int) Math.floor(spanY * (progress / 100.0));
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();

        for (BlockPlacement b : rotBlocks) {
            if ("minecraft:air".equals(b.blockId)) continue;
            mpos.set(site.origin.getX() + b.dx, site.origin.getY() + b.dy, site.origin.getZ() + b.dz);
            BlockState placed;
            if (b.dy <= activeTopDy) {
                if (b.role == StarfallWallPresets.ROLE_FRAME || b.dy == site.minYRel) {
                    placed = rebarState;
                } else {
                    placed = scaffoldState;
                }
            } else {
                placed = frameState;
            }
            level.setBlock(mpos, placed, 2 | 16);
            StarfallPlayerBlocksSavedData.markPlaced(level, mpos);
        }
    }

    private static void stampCompletedPreset(ServerLevel level, FortSite site, List<BlockPlacement> rotBlocks, Rotation rot) {
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        for (BlockPlacement b : rotBlocks) {
            mpos.set(site.origin.getX() + b.dx, site.origin.getY() + b.dy, site.origin.getZ() + b.dz);
            boolean isUpperDoor = (b.role == StarfallWallPresets.ROLE_ACCESS && b.dy == 1);
            int doorIdx = (b.dx + b.dz);
            BlockState st = StarfallWallPresets.resolveBlockState(b.blockId, b.fallbackId, rot, isUpperDoor, doorIdx);
            level.setBlock(mpos, st, 2 | 16);
            if (!st.isAir()) {
                StarfallPlayerBlocksSavedData.markPlaced(level, mpos);
            } else {
                StarfallPlayerBlocksSavedData.unmarkPlaced(level, mpos);
            }
        }
    }

    private static void updateSiteDamageVisual(ServerLevel level, FortSitesSavedData data, FortSite site) {
        if (site == null || site.progress < 100) return;
        boolean shouldBeDamaged = site.hp < (site.maxHp / 2);
        if (shouldBeDamaged == site.damagedVisualApplied) return;
        WallPreset preset = StarfallWallPresets.getById(site.presetId);
        if (preset == null) return;
        List<BlockPlacement> rotBlocks = preset.getRotatedBlocks(site.rotSteps);
        Rotation rot = StarfallWallPresets.rotationFromSteps(site.rotSteps);
        BlockState crackedStone = Blocks.CRACKED_STONE_BRICKS.defaultBlockState();
        BlockState crackedDeep = Blocks.CRACKED_DEEPSLATE_BRICKS.defaultBlockState();
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();

        for (BlockPlacement b : rotBlocks) {
            if (b.role != StarfallWallPresets.ROLE_BODY) continue;
            mpos.set(site.origin.getX() + b.dx, site.origin.getY() + b.dy, site.origin.getZ() + b.dz);
            BlockState cur = level.getBlockState(mpos);
            if (cur.isAir()) continue;
            if (shouldBeDamaged) {
                BlockState charred = ((b.dx + b.dy + b.dz) & 1) == 0 ? crackedDeep : crackedStone;
                level.setBlock(mpos, charred, 2 | 16);
            } else {
                BlockState orig = StarfallWallPresets.resolveBlockState(b.blockId, b.fallbackId, rot, false, b.dx + b.dz);
                if (!orig.isAir()) {
                    level.setBlock(mpos, orig, 2 | 16);
                }
            }
        }
        site.damagedVisualApplied = shouldBeDamaged;
        data.setDirty();
    }

    private static void salvageSiteLossless(ServerLevel level, FortSitesSavedData data, FortSite site, ServerPlayer player) {
        for (BlockPos bp : site.trackedBlocks) {
            BlockState cur = level.getBlockState(bp);
            if (!cur.isAir() && !isProtectedTerrainOrCore(cur)) {
                level.setBlock(bp, Blocks.AIR.defaultBlockState(), 2 | 16);
            }
            StarfallPlayerBlocksSavedData.unmarkPlaced(level, bp);
        }
        int refund = Math.max(0, site.alloyPaid);
        data.removeSite(site.siteId);
        if (refund > 0) {
            refundPlayerAlloy(player, refund);
        }
        level.playSound(null, site.origin, SoundEvents.ANVIL_BREAK, SoundSource.BLOCKS, 0.85F, 1.2F);
        level.sendParticles(ParticleTypes.CLOUD, site.origin.getX() + 0.5, site.origin.getY() + 1.0, site.origin.getZ() + 0.5,
                16, 1.2, 0.8, 1.2, 0.04);
        player.displayClientMessage(Component.literal(
                "§a[無損回收完成] §f已拆除工事並全額退還 §b" + refund + " §f個精煉合金錠！"), true);
    }

    // -------------------------------------------------------------------------
    // ServerTick: smoke particles on <50% HP fort sites, salvage timeout & C4 fuse
    // -------------------------------------------------------------------------

    @SubscribeEvent
    public static void onServerTickPost(ServerTickEvent.Post event) {
        if (event == null || event.getServer() == null) return;
        ServerLevel ow = event.getServer().overworld();
        if (ow == null) return;
        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(event.getServer());
        if (pdata != null && (pdata.getBoolean("sb_empty_paused") || pdata.getBoolean("sb_afk_paused") || pdata.getBoolean("sb_paused"))) {
            return;
        }
        long nowTick = ow.getGameTime();

        // Check C4 fuses
        List<PendingC4> toDetonate = null;
        synchronized (PENDING_C4) {
            if (!PENDING_C4.isEmpty()) {
                Iterator<PendingC4> it = PENDING_C4.iterator();
                while (it.hasNext()) {
                    PendingC4 c4 = it.next();
                    if (nowTick >= c4.explodeAtTick) {
                        it.remove();
                        if (toDetonate == null) toDetonate = new ArrayList<>();
                        toDetonate.add(c4);
                    } else if ((nowTick % 10L) == 0L && c4.pos != null) {
                        ow.sendParticles(ParticleTypes.FLAME,
                                c4.pos.getX() + 0.5, c4.pos.getY() + 0.35, c4.pos.getZ() + 0.5,
                                3, 0.12, 0.12, 0.12, 0.01);
                        ow.sendParticles(ParticleTypes.SMOKE,
                                c4.pos.getX() + 0.5, c4.pos.getY() + 0.45, c4.pos.getZ() + 0.5,
                                2, 0.08, 0.08, 0.08, 0.01);
                        ow.playSound(null, c4.pos, SoundEvents.NOTE_BLOCK_HAT.value(), SoundSource.BLOCKS, 0.55F, 1.6F);
                    }
                }
            }
        }
        if (toDetonate != null) {
            for (PendingC4 c4 : toDetonate) {
                Player placer = c4.placerUuid != null ? ow.getPlayerByUUID(c4.placerUuid) : null;
                detonateTimedC4(ow, c4.pos, placer);
            }
        }

        // Clean stale hold timers
        if ((nowTick % 10L) == 0L && !SALVAGE_HOLDS.isEmpty()) {
            SALVAGE_HOLDS.entrySet().removeIf(e -> e.getValue() == null || (nowTick - e.getValue().lastSeenTick) > 14L);
        }

        // Emit black smoke for damaged fort sites (<50% HP)
        if ((nowTick % 15L) == 0L) {
            FortSitesSavedData data = FortSitesSavedData.get(ow);
            if (data != null && !data.sites.isEmpty()) {
                for (FortSite site : data.sites.values()) {
                    if (site == null || site.progress < 100) continue;
                    if (site.hp < (site.maxHp / 2)) {
                        updateSiteDamageVisual(ow, data, site);
                        ow.sendParticles(ParticleTypes.LARGE_SMOKE,
                                site.origin.getX() + 0.5,
                                site.origin.getY() + Math.max(1, site.maxYRel) + 0.3,
                                site.origin.getZ() + 0.5,
                                5, 1.4, 0.4, 1.4, 0.02);
                    }
                }
            }
        }
    }

    // -------------------------------------------------------------------------
    // Local > 8m Dig Guard, Sapper Shovel/Axe SurfY-3, & Block Place Lock
    // -------------------------------------------------------------------------

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onBlockBreak(BlockEvent.BreakEvent event) {
        if (event == null || !(event.getLevel() instanceof ServerLevel level)) return;
        if (!Level.OVERWORLD.equals(level.dimension())) return;
        Player player = event.getPlayer();
        BlockPos pos = event.getPos();
        if (pos == null) return;

        // If breaking a fort site frame/block in survival, cancel & redirect to 3s hammer salvage
        FortSitesSavedData data = FortSitesSavedData.get(level);
        if (data != null) {
            FortSite site = data.findSiteAt(pos);
            if (site != null && player != null && !player.isCreative()) {
                event.setCanceled(true);
                notifyRateLimited(player, "§e[工事保護] 請手持工程錘長按 3 秒進行無損回收（返還 100% 精煉合金）！");
                return;
            }
        }

        if (player == null || player.isCreative()) return;

        BlockState st = event.getState();
        if (st != null && getArmorTier(level, pos, st) == 4) {
            event.setCanceled(true);
            notifyRateLimited(player, "§c[AC4 承重骨架] 核心結構與承重骨架不可破壞！");
            return;
        }

        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(level.getServer());
        if (StarfallWallPresets.isInsideBaseOrOutpost(pdata, pos.getX(), pos.getZ())
                || StarfallWallPresets.isInsideSubterraneanRadarPoi(pdata, pos.getX(), pos.getZ())
                || isInsideEnemyCitadel(pdata, pos.getX(), pos.getZ())) {
            return;
        }

        int surfY = StarfallWallPresets.findSurfaceY(level, pos.getX(), pos.getZ());
        ItemStack tool = player.getMainHandItem();
        String toolId = tool.isEmpty() ? "" : BuiltInRegistries.ITEM.getKey(tool.getItem()).toString();
        boolean isSapperTool = SAPPER_SHOVEL_ID.equals(toolId) || SAPPER_AXE_ID.equals(toolId);

        if (isSapperTool && pos.getY() < (surfY - SAPPER_TRENCH_MAX_DEPTH)) {
            event.setCanceled(true);
            notifyRateLimited(player, "§c[工兵挖壕限制] 工兵鏟／工兵斧最深僅可挖掘至當地地表下 3 格（防深洞塌方）！");
            return;
        }
        if (pos.getY() < (surfY - LOCAL_DIG_MAX_DEPTH)) {
            event.setCanceled(true);
            notifyRateLimited(player, "§c[地質薄殼禁令] 當地地表深逾 8 格（Y<" + (surfY - LOCAL_DIG_MAX_DEPTH) + "），禁止地下隧道掘進！");
        }
    }

    /**
     * Enemy citadel v2 spire roofs sit ~45 blocks above the beacon, so findSurfaceY() reports the roof and the
     * geology dig-depth rule cancelled breaking the citadel beacon (no victory). The citadel interior is a
     * combat structure, not terrain: exempt its footprint (matches the citadel forceload box, +-46).
     */
    static boolean isInsideEnemyCitadel(CompoundTag pdata, int x, int z) {
        if (pdata == null || !pdata.contains("sb_citadel_x") || !pdata.contains("sb_citadel_z")) return false;
        int cx = pdata.getInt("sb_citadel_x");
        int cz = pdata.getInt("sb_citadel_z");
        return Math.abs(x - cx) <= 46 && Math.abs(z - cz) <= 46;
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onEntityPlaceBlock(BlockEvent.EntityPlaceEvent event) {
        if (event == null || !(event.getLevel() instanceof ServerLevel level)) return;
        if (!Level.OVERWORLD.equals(level.dimension())) return;
        if (!(event.getEntity() instanceof ServerPlayer player) || player.isCreative()) return;
        BlockPos pos = event.getPos();
        BlockState placed = event.getPlacedBlock();
        if (pos == null || placed == null) return;

        String blockId = BuiltInRegistries.BLOCK.getKey(placed.getBlock()).toString();
        boolean isExemptBeaconOrCrate = placed.is(TAG_TACTICAL_BEACONS_BLOCK)
                || FOXHOLE_CRATE_ID.equals(blockId)
                || TIMED_C4_ID.equals(blockId);
        if (isExemptBeaconOrCrate) {
            if (TIMED_C4_ID.equals(blockId)) {
                scheduleTimedC4(level, pos, player);
            }
            return;
        }

        if (!player.isCreative() && StarfallWarfrontStore.getPhase() == 0) {
            int[] hq = StarfallWarfrontStore.getHqPos();
            if (hq != null && Math.hypot(pos.getX() + 0.5 - hq[0], pos.getZ() + 0.5 - hq[2]) > 120.0) {
                event.setCanceled(true);
                notifyRateLimited(player, "§c戰役尚未啟動：請返回指揮官沙盤確認戰線佈局（Phase 0 活動半徑與建造限制 120m）");
                return;
            }
        }

        CompoundTag pdata = StarfallWallPresets.getKubeJsPersistentData(level.getServer());
        if (!isInsideCorridor(level, pos.getX() + 0.5, pos.getZ() + 0.5)) {
            if (pdata != null) {
                pdata.putInt("sb_skybridge_blocked_count", pdata.getInt("sb_skybridge_blocked_count") + 1);
            }
            event.setCanceled(true);
            notifyRateLimited(player, "§c[180m 戰線走廊封鎖] 超出 180m 安全走廊，僅允許投放戰術信標／散兵坑箱／C4！");
            return;
        }

        if (!StarfallWallPresets.isInsideBaseOrOutpost(pdata, pos.getX(), pos.getZ())) {
            int surfY = StarfallWallPresets.findSurfaceY(level, pos.getX(), pos.getZ());
            int maxHeight = FORT_FRAME_ID.equals(blockId) ? 8 : 4;
            if (pos.getY() >= surfY + maxHeight) {
                if (pdata != null) {
                    pdata.putInt("sb_skybridge_blocked_count", pdata.getInt("sb_skybridge_blocked_count") + 1);
                }
                event.setCanceled(true);
                notifyRateLimited(player, "§c[防空天橋鎖] 當地地表上方超過 " + maxHeight + " 格禁止堆疊架設！");
            }
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onRightClickBlock(PlayerInteractEvent.RightClickBlock event) {
        if (event == null || event.getLevel().isClientSide() || !(event.getLevel() instanceof ServerLevel level)) return;
        if (!(event.getEntity() instanceof ServerPlayer player)) return;
        if (event.getHand() != InteractionHand.MAIN_HAND) return;

        ItemStack held = player.getMainHandItem();
        if (held.isEmpty()) return;
        String itemId = BuiltInRegistries.ITEM.getKey(held.getItem()).toString();
        BlockPos pos = event.getPos();

        if (REPAIR_HAMMER_ID.equals(itemId)) {
            if (tryHammerInteract(level, player, pos, player.isShiftKeyDown())) {
                event.setCanceled(true);
                event.setCancellationResult(InteractionResult.CONSUME);
                return;
            }
        } else if (TIMED_C4_ID.equals(itemId)) {
            BlockPos placePos = pos.relative(event.getFace() != null ? event.getFace() : Direction.UP);
            BlockState curAt = level.getBlockState(placePos);
            if (!curAt.canBeReplaced()) {
                return;
            }
            Block c4Blk = BuiltInRegistries.BLOCK.get(ResourceLocation.parse(TIMED_C4_ID));
            if (c4Blk != null && c4Blk != Blocks.AIR) {
                level.setBlock(placePos, c4Blk.defaultBlockState(), 3);
            }
            scheduleTimedC4(level, placePos, player);
            if (!player.isCreative()) {
                held.shrink(1);
            }
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            return;
        }
    }

    @SubscribeEvent(priority = EventPriority.HIGHEST)
    public static void onLeftClickBlock(PlayerInteractEvent.LeftClickBlock event) {
        if (event == null || event.getLevel().isClientSide() || !(event.getLevel() instanceof ServerLevel level)) return;
        if (!(event.getEntity() instanceof ServerPlayer player)) return;
        ItemStack held = player.getMainHandItem();
        if (held.isEmpty()) return;
        String itemId = BuiltInRegistries.ITEM.getKey(held.getItem()).toString();
        if (REPAIR_HAMMER_ID.equals(itemId)) {
            FortSitesSavedData data = FortSitesSavedData.get(level);
            if (data != null) {
                FortSite site = data.findSiteAt(event.getPos());
                if (site != null && site.progress < 100) {
                    tryHammerInteract(level, player, event.getPos(), player.isShiftKeyDown());
                    event.setCanceled(true);
                }
            }
        }
    }

    // -------------------------------------------------------------------------
    // 3-Tier Tactical Destruction (AC1 - AC4) & Zero Drops & Auto-Restore
    // -------------------------------------------------------------------------

    /**
     * Armor class:
     * 1 = AC1 fragile (glass, panes, bio-vat stained glass, lamps, screens)
     * 2 = AC2 interior partitions / wood / wire / sandbag
     * 3 = AC3 concrete / dark steel / blast doors / bunker masonry
     * 4 = AC4 load-bearing pillars, bedrock, reinforced slabs/floors, iron-table cover, terminals
     * 0 = natural terrain / other
     */
    public static int getArmorTier(ServerLevel level, BlockPos pos, BlockState state) {
        if (state == null || state.isAir()) return 0;
        ResourceLocation rl = BuiltInRegistries.BLOCK.getKey(state.getBlock());
        String id = rl != null ? rl.toString() : "";

        // Roadbed driving deck blocks remain destructible (AC3) into DAMAGED blueprints BEFORE vault checks
        if (pos != null && !"minecraft:bedrock".equals(id) && !"minecraft:reinforced_deepslate".equals(id)) {
            StarfallWarfrontStore.RoadDeckHit roadHit = StarfallWarfrontStore.queryRoadDeckSample(pos.getX(), pos.getZ());
            if (roadHit.valid() && (pos.getY() == (roadHit.y() - 1) || pos.getY() == roadHit.y())) {
                return 3;
            }
        }
        if (pos != null && StarfallWarfrontStore.isVaultOrRetainingProtected(pos)) {
            return 4;
        }

        // AC4: Indestructible load-bearing pillars, floors, terminals, core, iron-table cover
        if ("minecraft:bedrock".equals(id)
                || "minecraft:reinforced_deepslate".equals(id)
                || "minecraft:polished_deepslate".equals(id)
                || "minecraft:deepslate_brick_slab".equals(id)
                || "minecraft:heavy_weighted_pressure_plate".equals(id)
                || "minecraft:command_block".equals(id)
                || id.startsWith("starfall_bastion:bastion_core")
                || id.startsWith("starfall_bastion:outpost_terminal")
                || id.startsWith("starfall_bastion:turret_mount")
                || id.startsWith("starfall_bastion:refined_alloy_crate")
                || id.startsWith("starfall_bastion:ammo_supply_crate")
                || id.startsWith("starfall_bastion:medical_supply_crate")
                || id.startsWith("starfall_bastion:foxhole_crate")
                || id.startsWith("starfall_bastion:mg_emplacement")
                || id.startsWith("starfall_bastion:field_artillery")
                || id.startsWith("framedblocks:")) {
            return 4;
        }
        if ("minecraft:deepslate_bricks".equals(id) && isLoadBearingColumn(level, pos)) {
            return 4;
        }

        // AC1: Fragile glass, screens, bio-vats, lights
        if (id.contains("glass")
                || id.contains("pane")
                || id.contains("sea_lantern")
                || id.contains("redstone_lamp")
                || id.contains("glowstone")
                || id.contains("monitor")
                || id.contains("screen")) {
            return 1;
        }

        // AC2: Interior partitions, wood, barbed wire, sandbags, fences
        if (id.contains("planks")
                || id.contains("wooden")
                || id.contains("fence")
                || id.contains("barbed_wire")
                || id.contains("sandbag")
                || id.contains("wool")
                || id.contains("carpet")
                || id.contains("door") && id.contains("oak")
                || id.contains("trapdoor") && !id.contains("iron")
                || id.contains("stripped_") && !id.contains("dark_oak")
                || id.contains("scaffolding")
                || id.equals(FORT_FRAME_ID)) {
            return 2;
        }

        // AC3: Concrete, dark steel, bunker walls, iron/blast doors
        if (id.contains("concrete")
                || id.contains("steel_block")
                || id.contains("iron_block")
                || id.contains("iron_door")
                || id.contains("hangar_door")
                || id.contains("blast_door")
                || id.contains("stone_bricks")
                || id.contains("deepslate_bricks")
                || id.contains("deepslate_tiles")
                || id.contains("blackstone")
                || id.contains("cobbled_deepslate")) {
            return 3;
        }
        return 0;
    }

    private static boolean isLoadBearingColumn(ServerLevel level, BlockPos pos) {
        if (level == null || pos == null) return false;
        BlockState above = level.getBlockState(pos.above());
        BlockState below = level.getBlockState(pos.below());
        String aid = BuiltInRegistries.BLOCK.getKey(above.getBlock()).toString();
        String bid = BuiltInRegistries.BLOCK.getKey(below.getBlock()).toString();
        return "minecraft:deepslate_bricks".equals(aid) && "minecraft:deepslate_bricks".equals(bid);
    }

    private static boolean isProtectedTerrainOrCore(BlockState st) {
        if (st == null) return false;
        String id = BuiltInRegistries.BLOCK.getKey(st.getBlock()).toString();
        return "minecraft:bedrock".equals(id)
                || "minecraft:reinforced_deepslate".equals(id)
                || id.startsWith("starfall_bastion:bastion_core")
                || id.startsWith("starfall_bastion:outpost_terminal")
                || id.startsWith("starfall_bastion:turret_mount");
    }

    @SubscribeEvent(priority = EventPriority.HIGH)
    public static void onProjectileImpact(ProjectileImpactEvent event) {
        if (event == null || event.getProjectile() == null) return;
        Projectile proj = event.getProjectile();
        if (!(proj.level() instanceof ServerLevel level)) return;
        if (!(event.getRayTraceResult() instanceof BlockHitResult bhr)) return;
        if (bhr.getType() != HitResult.Type.BLOCK) return;

        BlockPos pos = bhr.getBlockPos();
        BlockState st = level.getBlockState(pos);
        if (st.isAir()) return;

        int tier = getArmorTier(level, pos, st);
        if (tier == 1) {
            recordAndDestroyTacticalBlock(level, pos, st);
            String id = BuiltInRegistries.BLOCK.getKey(st.getBlock()).toString();
            level.playSound(null, pos, SoundEvents.GLASS_BREAK, SoundSource.BLOCKS, 0.9F, 1.15F);
            level.sendParticles(ParticleTypes.ELECTRIC_SPARK, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5,
                    12, 0.3, 0.3, 0.3, 0.08);
            if (id.contains("lime") || id.contains("green") || id.contains("magenta")) {
                // Bio-vat glass shattered: release toxin cloud
                level.sendParticles(ParticleTypes.SNEEZE, pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5,
                        18, 0.8, 0.6, 0.8, 0.02);
                AABB cloud = new AABB(pos).inflate(2.5);
                for (LivingEntity le : level.getEntitiesOfClass(LivingEntity.class, cloud)) {
                    if (le != null && le.isAlive()) {
                        le.addEffect(new MobEffectInstance(MobEffects.POISON, 60, 0));
                    }
                }
            }
        }
    }

    @SubscribeEvent(priority = EventPriority.LOW)
    public static void onExplosionDetonateTactical(ExplosionEvent.Detonate event) {
        if (event == null || !(event.getLevel() instanceof ServerLevel level)) return;
        if (event.getExplosion() == null) return;
        List<BlockPos> blocks = event.getAffectedBlocks();
        if (blocks == null || blocks.isEmpty()) return;

        float radius = event.getExplosion().radius();
        Entity direct = event.getExplosion().getDirectSourceEntity();
        Entity indirect = event.getExplosion().getIndirectSourceEntity();
        int forceTier = resolveExplosionForceTier(radius, direct, indirect);

        FortSitesSavedData data = FortSitesSavedData.get(level);
        Set<String> damagedSites = new HashSet<>();
        boolean anyBlueprintDamaged = false;

        Iterator<BlockPos> it = blocks.iterator();
        while (it.hasNext()) {
            BlockPos pos = it.next();
            if (pos == null) {
                it.remove();
                continue;
            }
            BlockState st = level.getBlockState(pos);
            if (st.isAir()) {
                it.remove();
                continue;
            }
            int armorTier = getArmorTier(level, pos, st);
            if (armorTier == 4) {
                it.remove();
                continue;
            }
            if (armorTier > 0) {
                if (forceTier >= armorTier) {
                    if (recordAndDestroyTacticalBlock(level, pos, st)) {
                        anyBlueprintDamaged = true;
                    }
                    if (data != null) {
                        FortSite fs = data.findSiteAt(pos);
                        if (fs != null) {
                            damagedSites.add(fs.siteId);
                        }
                    }
                }
                // Always remove from vanilla explosion block list -> ZERO block drops!
                it.remove();
            }
        }

        if (data != null && !damagedSites.isEmpty()) {
            for (String siteId : damagedSites) {
                FortSite fs = data.sites.get(siteId);
                if (fs != null && fs.progress >= 100) {
                    fs.hp = Math.max(0, fs.hp - Math.max(25, Math.round(radius * 18.0F)));
                    updateSiteDamageVisual(level, data, fs);
                }
            }
            data.setDirty();
        }
        if (anyBlueprintDamaged) {
            StarfallWarfrontStore.syncDamagedGhostsToClients(level);
            StarfallWarfrontStore.broadcastSandTableState(level);
        }
    }

    private static int resolveExplosionForceTier(float radius, Entity direct, Entity indirect) {
        if (direct != null) {
            String dName = BuiltInRegistries.ENTITY_TYPE.getKey(direct.getType()).toString().toLowerCase();
            if (direct.getTags().contains("sb_l3_breach")
                    || direct.getTags().contains("sb_breacher")
                    || dName.contains("shell")
                    || dName.contains("cannon")
                    || dName.contains("artillery")
                    || dName.contains("tank")
                    || dName.contains("c4")) {
                return 3;
            }
        }
        if (indirect != null && (indirect.getTags().contains("sb_l3_breach") || indirect.getTags().contains("sb_breacher"))) {
            return 3;
        }
        if (radius >= 3.6F) return 3;
        if (radius >= 1.5F) return 2;
        return 1;
    }

    public static void scheduleTimedC4(ServerLevel level, BlockPos pos, Player placer) {
        if (level == null || pos == null) return;
        synchronized (PENDING_C4) {
            for (PendingC4 existing : PENDING_C4) {
                if (existing.pos.equals(pos)) return;
            }
            PendingC4 entry = new PendingC4();
            entry.pos = pos.immutable();
            entry.explodeAtTick = level.getGameTime() + 60L;
            entry.placerUuid = placer != null ? placer.getUUID() : null;
            PENDING_C4.add(entry);
        }
        level.playSound(null, pos, SoundEvents.UI_BUTTON_CLICK.value(), SoundSource.BLOCKS, 0.8F, 1.8F);
        if (placer instanceof ServerPlayer sp) {
            sp.displayClientMessage(Component.literal("§c[定時 C4 已啟動] §f3 秒後實施 L3 重型破牆爆破（零掉落物、不傷承重骨架）！"), true);
        }
    }

    public static int detonateTimedC4(ServerLevel level, BlockPos center, Player placer) {
        if (level == null || center == null) return 0;
        int breached = 0;
        BlockState curCenter = level.getBlockState(center);
        String cId = BuiltInRegistries.BLOCK.getKey(curCenter.getBlock()).toString();
        if (TIMED_C4_ID.equals(cId)) {
            level.setBlock(center, Blocks.AIR.defaultBlockState(), 3);
        }
        int r = 3;
        boolean anyBlueprintDamaged = false;
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        for (int dx = -r; dx <= r; dx++) {
            for (int dy = -2; dy <= 3; dy++) {
                for (int dz = -r; dz <= r; dz++) {
                    if ((dx * dx + dy * dy + dz * dz) > 11) continue;
                    mpos.set(center.getX() + dx, center.getY() + dy, center.getZ() + dz);
                    BlockState st = level.getBlockState(mpos);
                    if (st.isAir()) continue;
                    int tier = getArmorTier(level, mpos, st);
                    if (tier >= 1 && tier <= 3) {
                        if (recordAndDestroyTacticalBlock(level, mpos.immutable(), st)) {
                            anyBlueprintDamaged = true;
                        }
                        breached++;
                    }
                }
            }
        }
        if (anyBlueprintDamaged) {
            StarfallWarfrontStore.syncDamagedGhostsToClients(level);
            StarfallWarfrontStore.broadcastSandTableState(level);
        }
        level.playSound(null, center, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.BLOCKS, 1.4F, 0.9F);
        level.sendParticles(ParticleTypes.EXPLOSION_EMITTER, center.getX() + 0.5, center.getY() + 0.5, center.getZ() + 0.5,
                2, 0.4, 0.4, 0.4, 0.0);
        AABB dmgBox = new AABB(center).inflate(4.5);
        for (LivingEntity le : level.getEntitiesOfClass(LivingEntity.class, dmgBox)) {
            if (le == null || !le.isAlive()) continue;
            if (le instanceof Player || StarfallServerHotpaths.isFriendlyDefender(le)) continue;
            le.hurt(level.damageSources().explosion(placer, placer), 28.0F);
        }
        return breached;
    }

    @SuppressWarnings("unchecked")
    private static <T extends Comparable<T>> String propertyValueName(Property<T> prop, Comparable<?> val) {
        return prop.getName((T) val);
    }

    private static String stateToPropsJson(BlockState state) {
        if (state == null || state.getValues().isEmpty()) return "{}";
        com.google.gson.JsonObject props = new com.google.gson.JsonObject();
        for (Map.Entry<Property<?>, Comparable<?>> entry : state.getValues().entrySet()) {
            Property<?> prop = entry.getKey();
            props.addProperty(prop.getName(), propertyValueName(prop, entry.getValue()));
        }
        return props.toString();
    }

    private static boolean recordAndDestroyTacticalBlock(ServerLevel level, BlockPos pos, BlockState state) {
        if (level == null || pos == null || state == null || state.isAir()) return false;
        MinecraftServer srv = level.getServer();
        boolean isPlayerPlaced = srv != null && StarfallPlayerBlocksSavedData.isPlayerPlaced(srv, pos.getX(), pos.getY(), pos.getZ());
        FortSitesSavedData data = FortSitesSavedData.get(level);
        FortSite fortSite = data != null ? data.findSiteAt(pos) : null;
        if (!isPlayerPlaced) {
            if (data != null && data.destroyedTacticalBlocks.size() < 32768) {
                data.destroyedTacticalBlocks.putIfAbsent(pos.asLong(), NbtUtils.writeBlockState(state));
                data.setDirty();
            }
        } else {
            StarfallPlayerBlocksSavedData.unmarkPlaced(level, pos);
        }

        ResourceLocation bk = BuiltInRegistries.BLOCK.getKey(state.getBlock());
        String bid = bk != null ? bk.toString() : "minecraft:polished_deepslate";
        String propsJson = stateToPropsJson(state);

        StarfallWarfrontStore.RoadDeckHit roadHit = StarfallWarfrontStore.queryRoadDeckSample(pos.getX(), pos.getZ());
        boolean recordedInStore = false;
        if (roadHit.valid()) {
            String kind = roadHit.isBridge() ? "bridge" : (roadHit.isTunnel() ? "tunnel" : "road");
            if (bid.contains("ladder")) kind = "ladder";
            else if (bid.contains("lamp") || bid.contains("lantern") || bid.contains("light")) kind = "lamp";
            else if (pos.getY() < roadHit.y() - 1) kind = "pier";
            StarfallWarfrontStore.recordDamagedBlock(
                    pos.getX(), pos.getY(), pos.getZ(), bid, propsJson, "edge:" + roadHit.segKey(), kind
            );
            if (pos.getY() >= (roadHit.y() - 1) && pos.getY() <= roadHit.y() && !roadHit.segKey().isEmpty()) {
                StarfallWarfrontStore.markEdgeSevered(roadHit.segKey(), true);
            }
            recordedInStore = true;
        } else if (fortSite != null) {
            StarfallWarfrontStore.recordDamagedBlock(
                    pos.getX(), pos.getY(), pos.getZ(), bid, propsJson, "fort:" + fortSite.siteId, "fort"
            );
            recordedInStore = true;
        } else if (!isPlayerPlaced || getArmorTier(level, pos, state) > 0) {
            StarfallWarfrontStore.recordDamagedBlock(
                    pos.getX(), pos.getY(), pos.getZ(), bid, propsJson, isPlayerPlaced ? "player" : "tactical", "tactical"
            );
            recordedInStore = true;
        }
        level.setBlock(pos, Blocks.AIR.defaultBlockState(), 3);
        return recordedInStore;
    }

    /** Auto-restore all AC1-AC3 tactical blocks destroyed inside an outpost / zone upon friendly capture. */
    public static int restoreDestroyedBlocksInBounds(ServerLevel level, int cx, int cy, int cz, int radius) {
        if (level == null) return 0;
        return restoreDestroyedBlocksInBox(level, cx - radius, cy - 16, cz - radius, cx + radius, cy + 32, cz + radius);
    }

    public static int restoreDestroyedBlocksInBox(ServerLevel level, int minX, int minY, int minZ, int maxX, int maxY, int maxZ) {
        if (level == null) return 0;
        FortSitesSavedData data = FortSitesSavedData.get(level);
        if (data == null || data.destroyedTacticalBlocks.isEmpty()) return 0;
        HolderGetter<Block> blockLookup = level.holderLookup(Registries.BLOCK);
        int restored = 0;
        Iterator<Map.Entry<Long, CompoundTag>> it = data.destroyedTacticalBlocks.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<Long, CompoundTag> e = it.next();
            BlockPos bp = BlockPos.of(e.getKey());
            if (bp.getX() < minX || bp.getX() > maxX
                    || bp.getY() < minY || bp.getY() > maxY
                    || bp.getZ() < minZ || bp.getZ() > maxZ) {
                continue;
            }
            try {
                BlockState st = NbtUtils.readBlockState(blockLookup, e.getValue());
                if (st != null && !st.isAir()) {
                    level.setBlock(bp, st, 2 | 16);
                    restored++;
                }
            } catch (Throwable ignored) {
            }
            it.remove();
        }
        if (restored > 0) {
            data.setDirty();
        }
        return restored;
    }

    private static void clearBlockEntityInventory(ServerLevel level, BlockPos pos) {
        BlockEntity be = level.getBlockEntity(pos);
        if (be != null) {
            Clearable.tryClear(be);
            if (be instanceof Container c) {
                c.clearContent();
            }
        }
    }

    private static boolean isRoadSkirtOverwritable(BlockState st) {
        if (st == null || st.isAir()) return true;
        if (!st.getFluidState().isEmpty()) return true;
        if (st.canBeReplaced()) return true;
        if (st.is(Blocks.ICE) || st.is(Blocks.PACKED_ICE) || st.is(Blocks.BLUE_ICE) || st.is(Blocks.FROSTED_ICE)) {
            return true;
        }
        if (st.is(BlockTags.LEAVES) || st.is(BlockTags.FLOWERS) || st.is(BlockTags.SAPLINGS) || st.is(BlockTags.CROPS)) {
            return true;
        }
        return st.is(Blocks.VINE) || st.is(Blocks.GLOW_LICHEN) || st.is(Blocks.MOSS_CARPET)
                || st.is(Blocks.SNOW) || st.is(Blocks.SUGAR_CANE) || st.is(Blocks.BAMBOO)
                || st.is(Blocks.KELP) || st.is(Blocks.KELP_PLANT)
                || st.is(Blocks.SEAGRASS) || st.is(Blocks.TALL_SEAGRASS);
    }

    private static boolean isAttachedAboveEnvelope(BlockState st) {
        if (st == null || st.isAir()) return false;
        if (st.is(BlockTags.FLOWERS) || st.is(BlockTags.REPLACEABLE_BY_TREES)
                || st.is(BlockTags.SNOW) || st.is(BlockTags.RAILS)
                || st.is(BlockTags.CANDLES) || st.is(BlockTags.WOOL_CARPETS)
                || st.is(BlockTags.SAPLINGS) || st.is(BlockTags.CROPS)) {
            return true;
        }
        Block b = st.getBlock();
        return (b instanceof BushBlock)
                || (b instanceof SnowLayerBlock)
                || (b instanceof VineBlock)
                || (b instanceof BaseRailBlock)
                || (b instanceof TorchBlock)
                || (b instanceof CarpetBlock)
                || (b instanceof SugarCaneBlock)
                || (b instanceof BambooStalkBlock)
                || (b instanceof BambooSaplingBlock)
                || st.is(Blocks.MOSS_CARPET)
                || st.is(Blocks.GLOW_LICHEN);
    }

    public static void applyRoadColumnFast(
            ServerLevel level,
            int wx, int wz,
            int airStartY, int airEndY,
            int deckY,
            BlockState deckState,
            BlockState subState,
            boolean isBridge,
            boolean isCurb,
            boolean stepDown,
            BlockState slabState,
            int skirtBottomY
    ) {
        if (level == null) return;
        final int flag = 50; // Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE | Block.UPDATE_SUPPRESS_DROPS
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        BlockState airState = Blocks.AIR.defaultBlockState();

        // 1. Pre-clear fragile attached blocks at airEndY + 1 (+2 for tall plants/bamboo/cane), then clear [airEndY..airStartY] TOP-DOWN
        if (airEndY >= airStartY) {
            mp.set(wx, airEndY + 1, wz);
            BlockState above1 = level.getBlockState(mp);
            if (!above1.isAir() && isAttachedAboveEnvelope(above1)) {
                mp.set(wx, airEndY + 2, wz);
                BlockState above2 = level.getBlockState(mp);
                if (!above2.isAir() && isAttachedAboveEnvelope(above2)) {
                    if (above2.hasBlockEntity()) {
                        clearBlockEntityInventory(level, mp);
                    }
                    level.setBlock(mp, airState, flag);
                }
                mp.set(wx, airEndY + 1, wz);
                if (above1.hasBlockEntity()) {
                    clearBlockEntityInventory(level, mp);
                }
                level.setBlock(mp, airState, flag);
            }

            for (int y = airEndY; y >= airStartY; y--) {
                mp.set(wx, y, wz);
                BlockState curSt = level.getBlockState(mp);
                if (stepDown && slabState != null && y == deckY && curSt.equals(slabState)) {
                    continue;
                }
                if (!curSt.isAir()) {
                    if (curSt.hasBlockEntity()) {
                        clearBlockEntityInventory(level, mp);
                    }
                    level.setBlock(mp, airState, flag);
                }
            }
        }

        // 2. Place road deck at deckY - 1
        if (deckState != null) {
            mp.set(wx, deckY - 1, wz);
            BlockState curDeck = level.getBlockState(mp);
            if (!curDeck.equals(deckState)) {
                if (curDeck.hasBlockEntity()) {
                    clearBlockEntityInventory(level, mp);
                }
                level.setBlock(mp, deckState, flag);
            }
        }

        // 3. Place bridge sub-deck at deckY - 2 if provided
        if (subState != null) {
            mp.set(wx, deckY - 2, wz);
            BlockState curSub = level.getBlockState(mp);
            if (!curSub.equals(subState)) {
                if (curSub.hasBlockEntity()) {
                    clearBlockEntityInventory(level, mp);
                }
                level.setBlock(mp, subState, flag);
            }
        }

        // 4. Fill foundation skirt for non-bridge columns from deckY - 2 down to max(-56, skirtBottomY)
        if (!isBridge && deckState != null) {
            int bottomY = Math.max(-56, skirtBottomY);
            BlockState skirtState = isCurb ? Blocks.POLISHED_DEEPSLATE.defaultBlockState() : Blocks.DEEPSLATE_BRICKS.defaultBlockState();
            int solid = 0;
            for (int py = deckY - 2; py >= bottomY; py--) {
                if (py == deckY - 2 && subState != null) {
                    solid++;
                    continue;
                }
                mp.set(wx, py, wz);
                BlockState curSt = level.getBlockState(mp);
                if (isRoadSkirtOverwritable(curSt)) {
                    if (!curSt.equals(skirtState)) {
                        if (curSt.hasBlockEntity()) {
                            clearBlockEntityInventory(level, mp);
                        }
                        level.setBlock(mp, skirtState, flag);
                    }
                    solid = 0;
                } else {
                    solid++;
                    if (solid >= 2 && (deckY - py) >= 3) {
                        break;
                    }
                }
            }
        }

        // 5. Place step-down slab at deckY
        if (stepDown && slabState != null) {
            mp.set(wx, deckY, wz);
            BlockState curSlab = level.getBlockState(mp);
            if (!curSlab.equals(slabState)) {
                if (curSlab.hasBlockEntity()) {
                    clearBlockEntityInventory(level, mp);
                }
                level.setBlock(mp, slabState, flag);
            }
        }
    }

    private static void notifyRateLimited(Player player, String msg) {
        if (player == null || msg == null) return;
        long now = System.currentTimeMillis();
        Long prev = LAST_GUARD_MSG_MS.get(player.getUUID());
        if (prev != null && (now - prev) < 1200L) return;
        LAST_GUARD_MSG_MS.put(player.getUUID(), now);
        player.displayClientMessage(Component.literal(msg), true);
    }
}
