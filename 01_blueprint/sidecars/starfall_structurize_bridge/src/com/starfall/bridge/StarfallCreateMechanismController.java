package com.starfall.bridge;

import com.simibubi.create.content.contraptions.AbstractContraptionEntity;
import com.simibubi.create.content.contraptions.elevator.ElevatorContactBlock;
import com.simibubi.create.content.contraptions.elevator.ElevatorContraption;
import com.simibubi.create.content.contraptions.glue.SuperGlueEntity;
import net.minecraft.core.BlockPos;
import net.minecraft.core.HolderLookup;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.NbtUtils;
import net.minecraft.nbt.Tag;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.saveddata.SavedData;
import net.minecraft.world.phys.AABB;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import net.neoforged.neoforge.event.level.ChunkEvent;
import net.neoforged.neoforge.event.level.LevelEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Spatial registry (with SavedData persistence), zero-drop contraption teardown/snapshot restoration,
 * dual-axis silo hatches, 7x4 hangar blast doors, elevator floor exemptions, and chunk-safe B.1-B.4 controller.
 */
public final class StarfallCreateMechanismController {
    private static final Logger LOGGER = LoggerFactory.getLogger("StarfallCreateMechanismController");
    private static final AtomicBoolean INITIALIZED = new AtomicBoolean(false);
    private static final String SAVED_DATA_NAME = "starfall_mechanisms";

    public static final String MECHANISM_TAG = "sb_sys_mechanism";
    public static final String KIND_B1_GANTRY_CRANE = "B1_GANTRY_CRANE";
    public static final String KIND_B2_BLAST_DOOR = "B2_BLAST_DOOR";
    public static final String KIND_B2_ELEVATOR = "B2_ELEVATOR";
    public static final String KIND_B3_RADAR_ARRAY = "B3_RADAR_ARRAY";
    public static final String KIND_B4_SILO_HATCH = "B4_SILO_HATCH";
    public static final int LOCKDOWN_AUTO_RECLOSE_TICKS = 60;

    private static final class MechanismRegion {
        final String dimId;
        final String id;
        final String kind;
        final int minX, minY, minZ;
        final int maxX, maxY, maxZ;
        final AABB bounds;
        final Map<BlockPos, BlockState> footprintSnapshot = new HashMap<>();
        volatile boolean active = false;
        volatile boolean pendingRestore = false;
        volatile int targetY = 0;
        volatile long lastTriggerTick = -1000L;
        volatile long autoRecloseAtTick = -1L;

        MechanismRegion(String dimId, String id, String kind,
                        int x1, int y1, int z1, int x2, int y2, int z2) {
            this.dimId = dimId;
            this.id = id;
            this.kind = kind == null ? "GENERIC" : kind;
            this.minX = Math.min(x1, x2);
            this.minY = Math.min(y1, y2);
            this.minZ = Math.min(z1, z2);
            this.maxX = Math.max(x1, x2);
            this.maxY = Math.max(y1, y2);
            this.maxZ = Math.max(z1, z2);
            this.bounds = new AABB(minX, minY, minZ, maxX + 1.0, maxY + 1.0, maxZ + 1.0);
        }

        boolean contains(int x, int y, int z) {
            return x >= minX && x <= maxX && y >= minY && y <= maxY && z >= minZ && z <= maxZ;
        }
    }

    private static final class ProximityTrigger {
        final String dimId;
        final String mechanismId;
        final String kind;
        final double cx, cy, cz;
        final double radiusSq;
        final int cooldownTicks;
        volatile boolean lastOccupied = false;
        volatile long lastSwitchTick = -1000L;

        ProximityTrigger(String dimId, String mechanismId, String kind,
                         double cx, double cy, double cz, double radius, int cooldownTicks) {
            this.dimId = dimId;
            this.mechanismId = mechanismId;
            this.kind = kind == null ? KIND_B2_BLAST_DOOR : kind;
            this.cx = cx;
            this.cy = cy;
            this.cz = cz;
            this.radiusSq = Math.max(1.0, radius * radius);
            this.cooldownTicks = Math.max(10, cooldownTicks);
        }
    }

    private static final class ButtonTrigger {
        final String dimId;
        final String mechanismId;
        final String kind;
        final BlockPos buttonPos;

        ButtonTrigger(String dimId, String mechanismId, String kind, BlockPos buttonPos) {
            this.dimId = dimId;
            this.mechanismId = mechanismId;
            this.kind = kind == null ? KIND_B2_ELEVATOR : kind;
            this.buttonPos = buttonPos.immutable();
        }
    }

    public static final class MechanismSavedData extends SavedData {
        private final String dimId;

        public MechanismSavedData(String dimId) {
            this.dimId = dimId;
        }

        @Override
        public CompoundTag save(CompoundTag tag, HolderLookup.Provider registries) {
            tag.putBoolean("Lockdown", Boolean.TRUE.equals(LOCKDOWN_BY_DIM.get(dimId)));

            ListTag regionsTag = new ListTag();
            Map<String, MechanismRegion> rmap = REGIONS_BY_DIM.get(dimId);
            if (rmap != null) {
                for (MechanismRegion r : rmap.values()) {
                    CompoundTag rt = new CompoundTag();
                    rt.putString("Id", r.id);
                    rt.putString("Kind", r.kind);
                    rt.putInt("MinX", r.minX);
                    rt.putInt("MinY", r.minY);
                    rt.putInt("MinZ", r.minZ);
                    rt.putInt("MaxX", r.maxX);
                    rt.putInt("MaxY", r.maxY);
                    rt.putInt("MaxZ", r.maxZ);
                    rt.putBoolean("Active", r.active);
                    rt.putBoolean("PendingRestore", r.pendingRestore);
                    rt.putInt("TargetY", r.targetY);
                    ListTag snap = new ListTag();
                    synchronized (r.footprintSnapshot) {
                        for (Map.Entry<BlockPos, BlockState> e : r.footprintSnapshot.entrySet()) {
                            CompoundTag bt = new CompoundTag();
                            bt.putInt("X", e.getKey().getX());
                            bt.putInt("Y", e.getKey().getY());
                            bt.putInt("Z", e.getKey().getZ());
                            bt.put("State", NbtUtils.writeBlockState(e.getValue()));
                            snap.add(bt);
                        }
                    }
                    rt.put("Snapshot", snap);
                    regionsTag.add(rt);
                }
            }
            tag.put("Regions", regionsTag);

            ListTag proxTag = new ListTag();
            Map<String, ProximityTrigger> pmap = PROXIMITY_BY_DIM.get(dimId);
            if (pmap != null) {
                for (ProximityTrigger p : pmap.values()) {
                    CompoundTag pt = new CompoundTag();
                    pt.putString("Id", p.mechanismId);
                    pt.putString("Kind", p.kind);
                    pt.putDouble("Cx", p.cx);
                    pt.putDouble("Cy", p.cy);
                    pt.putDouble("Cz", p.cz);
                    pt.putDouble("RadiusSq", p.radiusSq);
                    pt.putInt("Cooldown", p.cooldownTicks);
                    proxTag.add(pt);
                }
            }
            tag.put("Proximity", proxTag);

            ListTag btnTag = new ListTag();
            Map<BlockPos, ButtonTrigger> bmap = BUTTONS_BY_DIM.get(dimId);
            if (bmap != null) {
                for (ButtonTrigger b : bmap.values()) {
                    CompoundTag bt = new CompoundTag();
                    bt.putString("Id", b.mechanismId);
                    bt.putString("Kind", b.kind);
                    bt.putInt("X", b.buttonPos.getX());
                    bt.putInt("Y", b.buttonPos.getY());
                    bt.putInt("Z", b.buttonPos.getZ());
                    btnTag.add(bt);
                }
            }
            tag.put("Buttons", btnTag);
            return tag;
        }

        public static MechanismSavedData load(String dimId, CompoundTag tag, HolderLookup.Provider registries) {
            MechanismSavedData data = new MechanismSavedData(dimId);
            LOCKDOWN_BY_DIM.put(dimId, tag.getBoolean("Lockdown"));

            Map<String, MechanismRegion> rmap = REGIONS_BY_DIM.computeIfAbsent(dimId, k -> new ConcurrentHashMap<>());
            ListTag regionsTag = tag.getList("Regions", Tag.TAG_COMPOUND);
            for (int i = 0; i < regionsTag.size(); i++) {
                CompoundTag rt = regionsTag.getCompound(i);
                String id = rt.getString("Id");
                if (id.isEmpty()) continue;
                MechanismRegion r = new MechanismRegion(
                        dimId, id, rt.getString("Kind"),
                        rt.getInt("MinX"), rt.getInt("MinY"), rt.getInt("MinZ"),
                        rt.getInt("MaxX"), rt.getInt("MaxY"), rt.getInt("MaxZ")
                );
                r.active = rt.getBoolean("Active");
                r.pendingRestore = rt.getBoolean("PendingRestore");
                r.targetY = rt.getInt("TargetY");
                ListTag snap = rt.getList("Snapshot", Tag.TAG_COMPOUND);
                synchronized (r.footprintSnapshot) {
                    for (int j = 0; j < snap.size(); j++) {
                        CompoundTag bt = snap.getCompound(j);
                        BlockPos bp = new BlockPos(bt.getInt("X"), bt.getInt("Y"), bt.getInt("Z"));
                        BlockState st = NbtUtils.readBlockState(BuiltInRegistries.BLOCK.asLookup(), bt.getCompound("State"));
                        if (!st.isAir()) {
                            r.footprintSnapshot.put(bp, st);
                        }
                    }
                }
                rmap.put(id, r);
            }

            Map<String, ProximityTrigger> pmap = PROXIMITY_BY_DIM.computeIfAbsent(dimId, k -> new ConcurrentHashMap<>());
            ListTag proxTag = tag.getList("Proximity", Tag.TAG_COMPOUND);
            for (int i = 0; i < proxTag.size(); i++) {
                CompoundTag pt = proxTag.getCompound(i);
                String id = pt.getString("Id");
                if (id.isEmpty()) continue;
                double rad = Math.sqrt(Math.max(1.0, pt.getDouble("RadiusSq")));
                pmap.put(id, new ProximityTrigger(
                        dimId, id, pt.getString("Kind"),
                        pt.getDouble("Cx"), pt.getDouble("Cy"), pt.getDouble("Cz"),
                        rad, pt.getInt("Cooldown")
                ));
            }

            Map<BlockPos, ButtonTrigger> bmap = BUTTONS_BY_DIM.computeIfAbsent(dimId, k -> new ConcurrentHashMap<>());
            ListTag btnTag = tag.getList("Buttons", Tag.TAG_COMPOUND);
            for (int i = 0; i < btnTag.size(); i++) {
                CompoundTag bt = btnTag.getCompound(i);
                String id = bt.getString("Id");
                if (id.isEmpty()) continue;
                BlockPos bp = new BlockPos(bt.getInt("X"), bt.getInt("Y"), bt.getInt("Z")).immutable();
                bmap.put(bp, new ButtonTrigger(dimId, id, bt.getString("Kind"), bp));
            }
            return data;
        }
    }

    private static final Map<String, Map<String, MechanismRegion>> REGIONS_BY_DIM = new ConcurrentHashMap<>();
    private static final Map<String, Map<String, ProximityTrigger>> PROXIMITY_BY_DIM = new ConcurrentHashMap<>();
    private static final Map<String, Map<BlockPos, ButtonTrigger>> BUTTONS_BY_DIM = new ConcurrentHashMap<>();
    private static final Map<String, Boolean> LOCKDOWN_BY_DIM = new ConcurrentHashMap<>();
    private static final Map<String, MechanismSavedData> SAVED_DATA_BY_DIM = new ConcurrentHashMap<>();
    private static int tickCounter = 0;

    private StarfallCreateMechanismController() {
    }

    public static void init() {
        if (!INITIALIZED.compareAndSet(false, true)) return;
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallCreateMechanismController::onRightClickBlock);
        NeoForge.EVENT_BUS.addListener(StarfallCreateMechanismController::onServerTickPost);
        NeoForge.EVENT_BUS.addListener(StarfallCreateMechanismController::onChunkLoad);
        NeoForge.EVENT_BUS.addListener(StarfallCreateMechanismController::onChunkUnload);
        NeoForge.EVENT_BUS.addListener(StarfallCreateMechanismController::onLevelLoad);
        NeoForge.EVENT_BUS.addListener(StarfallCreateMechanismController::onLevelUnload);
        NeoForge.EVENT_BUS.addListener(StarfallCreateMechanismController::onServerStopped);
        LOGGER.info("[StarfallCreateMechanismController] Initialized persistent sb_sys_mechanism registry & controller.");
    }

    private static String dimKey(Level level) {
        return level == null ? "" : level.dimension().location().toString();
    }

    private static void ensureSavedData(ServerLevel level) {
        if (level == null) return;
        String dk = dimKey(level);
        if (SAVED_DATA_BY_DIM.containsKey(dk)) return;
        try {
            MechanismSavedData data = level.getDataStorage().computeIfAbsent(
                    new SavedData.Factory<>(
                            () -> new MechanismSavedData(dk),
                            (tag, regs) -> MechanismSavedData.load(dk, tag, regs),
                            null
                    ),
                    SAVED_DATA_NAME
            );
            SAVED_DATA_BY_DIM.put(dk, data);
        } catch (Throwable ignored) {
        }
    }

    private static void markDirty(Level level) {
        if (!(level instanceof ServerLevel sl)) return;
        ensureSavedData(sl);
        MechanismSavedData data = SAVED_DATA_BY_DIM.get(dimKey(sl));
        if (data != null) {
            data.setDirty();
        }
    }

    public static void registerMechanismBox(Level level, String id, String kind,
                                            int minX, int minY, int minZ,
                                            int maxX, int maxY, int maxZ) {
        if (level == null || id == null || id.isEmpty()) return;
        if (level instanceof ServerLevel sl) ensureSavedData(sl);
        String dk = dimKey(level);
        MechanismRegion region = new MechanismRegion(dk, id, kind, minX, minY, minZ, maxX, maxY, maxZ);
        REGIONS_BY_DIM.computeIfAbsent(dk, k -> new ConcurrentHashMap<>()).put(id, region);
        if (level instanceof ServerLevel sl) {
            captureFootprintSnapshot(sl, id);
            markDirty(sl);
        }
    }

    public static void registerMechanismBox(Level level, String id, String kind, AABB bounds) {
        if (bounds == null) return;
        registerMechanismBox(
                level, id, kind,
                (int) Math.floor(bounds.minX), (int) Math.floor(bounds.minY), (int) Math.floor(bounds.minZ),
                (int) Math.floor(bounds.maxX - 0.0001), (int) Math.floor(bounds.maxY - 0.0001), (int) Math.floor(bounds.maxZ - 0.0001)
        );
    }

    public static void unregisterMechanismBox(Level level, String id) {
        if (level == null || id == null || id.isEmpty()) return;
        String dk = dimKey(level);
        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dk);
        if (map != null) map.remove(id);
        Map<String, ProximityTrigger> prox = PROXIMITY_BY_DIM.get(dk);
        if (prox != null) prox.remove(id);
        Map<BlockPos, ButtonTrigger> btns = BUTTONS_BY_DIM.get(dk);
        if (btns != null) {
            btns.entrySet().removeIf(e -> id.equals(e.getValue().mechanismId));
        }
        markDirty(level);
    }

    public static void clearAllInDimension(Level level) {
        if (level == null) return;
        String dk = dimKey(level);
        Map<String, MechanismRegion> existing = REGIONS_BY_DIM.get(dk);
        if (existing != null && level instanceof ServerLevel sl) {
            for (MechanismRegion r : new ArrayList<>(existing.values())) {
                try {
                    disassembleAllInBounds(sl, r.bounds);
                } catch (Throwable ignored) {
                }
            }
        }
        REGIONS_BY_DIM.remove(dk);
        PROXIMITY_BY_DIM.remove(dk);
        BUTTONS_BY_DIM.remove(dk);
        LOCKDOWN_BY_DIM.remove(dk);
        markDirty(level);
    }

    public static boolean isSystemMechanismCoord(Level level, int x, int y, int z) {
        if (level == null) return false;
        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dimKey(level));
        if (map == null || map.isEmpty()) return false;
        for (MechanismRegion r : map.values()) {
            if (r.contains(x, y, z)) return true;
        }
        return false;
    }

    public static boolean isSystemMechanismCoord(Level level, BlockPos pos) {
        if (level == null || pos == null) return false;
        return isSystemMechanismCoord(level, pos.getX(), pos.getY(), pos.getZ());
    }

    /**
     * Returns true if pos sits within or above an actively open HQ silo hatch column (for Ballistix VirtualMissile MFFS bypass).
     */
    public static boolean isOpenSiloSkylightColumn(BlockPos pos) {
        if (pos == null || REGIONS_BY_DIM.isEmpty()) return false;
        int x = pos.getX();
        int y = pos.getY();
        int z = pos.getZ();
        for (Map<String, MechanismRegion> map : REGIONS_BY_DIM.values()) {
            if (map == null || map.isEmpty()) continue;
            for (MechanismRegion r : map.values()) {
                if (KIND_B4_SILO_HATCH.equals(r.kind) && r.active
                        && x >= (r.minX - 1) && x <= (r.maxX + 1)
                        && z >= (r.minZ - 1) && z <= (r.maxZ + 1)
                        && y >= r.minY) {
                    return true;
                }
            }
        }
        return false;
    }

    public static boolean isSystemMechanismEntity(Entity entity) {
        if (entity == null || entity instanceof Player) return false;
        try {
            if (entity.getTags().contains(MECHANISM_TAG)) return true;
        } catch (Throwable ignored) {
        }
        if (entity instanceof AbstractContraptionEntity ace && ace.getContraption() instanceof ElevatorContraption) {
            return true;
        }
        boolean isContraptionLike = (entity instanceof AbstractContraptionEntity) || (entity instanceof SuperGlueEntity);
        if (!isContraptionLike) {
            try {
                ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(entity.getType());
                if (key != null) {
                    String ns = key.getNamespace();
                    isContraptionLike = "create".equals(ns) || "createbigcannons".equals(ns);
                }
            } catch (Throwable ignored) {
            }
        }
        if (!isContraptionLike) return false;
        return isSystemMechanismCoord(entity.level(), entity.blockPosition());
    }

    public static void markSystemMechanismEntity(Entity entity) {
        if (entity == null || entity instanceof Player) return;
        try {
            entity.addTag(MECHANISM_TAG);
        } catch (Throwable ignored) {
        }
    }

    public static int captureFootprintSnapshot(ServerLevel level, String id) {
        if (level == null || id == null || id.isEmpty()) return 0;
        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dimKey(level));
        if (map == null) return 0;
        MechanismRegion region = map.get(id);
        if (region == null) return 0;

        boolean includeCreateLeaves = KIND_B2_BLAST_DOOR.equals(region.kind) || KIND_B4_SILO_HATCH.equals(region.kind);
        synchronized (region.footprintSnapshot) {
            region.footprintSnapshot.clear();
            BlockPos.MutableBlockPos cursor = new BlockPos.MutableBlockPos();
            for (int x = region.minX; x <= region.maxX; x++) {
                for (int y = region.minY; y <= region.maxY; y++) {
                    for (int z = region.minZ; z <= region.maxZ; z++) {
                        cursor.set(x, y, z);
                        if (!level.isLoaded(cursor)) continue;
                        BlockState st = level.getBlockState(cursor);
                        if (!st.isAir()) {
                            if (includeCreateLeaves) {
                                region.footprintSnapshot.put(cursor.immutable(), st);
                            } else {
                                ResourceLocation blockId = BuiltInRegistries.BLOCK.getKey(st.getBlock());
                                String ns = blockId == null ? "" : blockId.getNamespace();
                                if (!"create".equals(ns) && !"createbigcannons".equals(ns)) {
                                    region.footprintSnapshot.put(cursor.immutable(), st);
                                }
                            }
                        }
                    }
                }
            }
            markDirty(level);
            return region.footprintSnapshot.size();
        }
    }

    public static int disassembleRegionById(ServerLevel level, String id) {
        if (level == null || id == null || id.isEmpty()) return 0;
        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dimKey(level));
        if (map == null) return 0;
        MechanismRegion region = map.get(id);
        if (region == null) return 0;
        int cleared = disassembleAllInBounds(level, region.bounds);
        restoreSnapshotInternal(level, region);
        return cleared;
    }

    public static int disassembleAllInBounds(ServerLevel level, AABB bounds) {
        if (level == null || bounds == null) return 0;
        AABB search = bounds.inflate(1.5);
        int cleared = 0;

        List<AbstractContraptionEntity> contraptions = level.getEntitiesOfClass(AbstractContraptionEntity.class, search);
        for (AbstractContraptionEntity ace : contraptions) {
            try {
                ace.disassemble();
            } catch (Throwable ignored) {
            }
            try {
                ace.discard();
                cleared++;
            } catch (Throwable ignored) {
            }
        }

        List<SuperGlueEntity> glues = level.getEntitiesOfClass(SuperGlueEntity.class, search);
        for (SuperGlueEntity glue : glues) {
            try {
                glue.discard();
                cleared++;
            } catch (Throwable ignored) {
            }
        }

        List<Entity> tagged = level.getEntities((Entity) null, search, e -> !(e instanceof Player) && e.getTags().contains(MECHANISM_TAG));
        for (Entity e : tagged) {
            try {
                e.discard();
                cleared++;
            } catch (Throwable ignored) {
            }
        }

        List<ItemEntity> drops = level.getEntitiesOfClass(ItemEntity.class, search.inflate(1.5));
        for (ItemEntity ie : drops) {
            try {
                ResourceLocation itemKey = BuiltInRegistries.ITEM.getKey(ie.getItem().getItem());
                if (itemKey != null) {
                    String ns = itemKey.getNamespace();
                    if ("create".equals(ns) || "createbigcannons".equals(ns) || "ritchiesprojectilelib".equals(ns)
                            || ie.getTags().contains(MECHANISM_TAG)) {
                        ie.discard();
                    }
                }
            } catch (Throwable ignored) {
            }
        }

        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dimKey(level));
        if (map != null) {
            for (MechanismRegion region : map.values()) {
                if (region.bounds.intersects(bounds)) {
                    restoreSnapshotInternal(level, region);
                }
            }
        }
        return cleared;
    }

    private static void openRegionInternal(ServerLevel level, MechanismRegion region) {
        if (level == null || region == null) return;
        synchronized (region.footprintSnapshot) {
            if (region.footprintSnapshot.isEmpty()) {
                captureFootprintSnapshot(level, region.id);
            }
            BlockPos.MutableBlockPos cursor = new BlockPos.MutableBlockPos();
            for (int x = region.minX; x <= region.maxX; x++) {
                for (int y = region.minY; y <= region.maxY; y++) {
                    for (int z = region.minZ; z <= region.maxZ; z++) {
                        cursor.set(x, y, z);
                        if (!level.isLoaded(cursor)) continue;
                        if (!level.getBlockState(cursor).isAir()) {
                            level.setBlock(cursor, Blocks.AIR.defaultBlockState(), Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
                        }
                    }
                }
            }
        }
    }

    private static void restoreSnapshotInternal(ServerLevel level, MechanismRegion region) {
        if (level == null || region == null) return;
        boolean skippedUnloaded = false;
        synchronized (region.footprintSnapshot) {
            if (region.footprintSnapshot.isEmpty()) return;
            for (Map.Entry<BlockPos, BlockState> entry : region.footprintSnapshot.entrySet()) {
                BlockPos pos = entry.getKey();
                if (!level.isLoaded(pos)) {
                    skippedUnloaded = true;
                    continue;
                }
                BlockState expected = entry.getValue();
                BlockState current = level.getBlockState(pos);
                if (current.isAir() || isCreateArtifactBlock(current)
                        || KIND_B2_BLAST_DOOR.equals(region.kind)
                        || KIND_B4_SILO_HATCH.equals(region.kind)) {
                    if (!current.equals(expected)) {
                        level.setBlock(pos, expected, Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
                    }
                }
            }
        }
        region.pendingRestore = skippedUnloaded;
        if (skippedUnloaded) {
            markDirty(level);
        }
    }

    private static boolean isCreateArtifactBlock(BlockState state) {
        if (state == null || state.isAir()) return false;
        ResourceLocation id = BuiltInRegistries.BLOCK.getKey(state.getBlock());
        if (id == null) return false;
        String ns = id.getNamespace();
        return "create".equals(ns) || "createbigcannons".equals(ns);
    }

    public static void registerProximitySensor(ServerLevel level, String id, String kind,
                                               double cx, double cy, double cz,
                                               double radius, int cooldownTicks) {
        if (level == null || id == null || id.isEmpty()) return;
        ensureSavedData(level);
        String dk = dimKey(level);
        PROXIMITY_BY_DIM.computeIfAbsent(dk, k -> new ConcurrentHashMap<>())
                .put(id, new ProximityTrigger(dk, id, kind, cx, cy, cz, radius, cooldownTicks));
        markDirty(level);
    }

    public static void registerButtonTrigger(ServerLevel level, String id, String kind, int bx, int by, int bz) {
        if (level == null || id == null || id.isEmpty()) return;
        ensureSavedData(level);
        String dk = dimKey(level);
        BlockPos pos = new BlockPos(bx, by, bz).immutable();
        BUTTONS_BY_DIM.computeIfAbsent(dk, k -> new ConcurrentHashMap<>())
                .put(pos, new ButtonTrigger(dk, id, kind, pos));
        markDirty(level);
    }

    public static boolean triggerGantryCrane(ServerLevel level, String id, boolean active) {
        return setMechanismState(level, id, KIND_B1_GANTRY_CRANE, active, 0);
    }

    public static boolean triggerBlastDoor(ServerLevel level, String id, boolean open) {
        return setMechanismState(level, id, KIND_B2_BLAST_DOOR, open, 0);
    }

    public static boolean triggerBlastDoorForEntity(ServerLevel level, String id, Entity actor, boolean open) {
        if (level == null || id == null || id.isEmpty()) return false;
        if (isWartimeLockdown(level)) {
            if (actor == null || (!(actor instanceof Player) && !hasPlayerPassenger(actor))) {
                return false;
            }
        }
        return triggerBlastDoor(level, id, open);
    }

    public static boolean isWartimeLockdown(Level level) {
        if (level == null) return false;
        return Boolean.TRUE.equals(LOCKDOWN_BY_DIM.get(dimKey(level)));
    }

    public static void setWartimeLockdown(ServerLevel level, boolean locked) {
        if (level == null) return;
        ensureSavedData(level);
        String dk = dimKey(level);
        boolean wasLocked = Boolean.TRUE.equals(LOCKDOWN_BY_DIM.get(dk));
        if (wasLocked == locked) return;
        LOCKDOWN_BY_DIM.put(dk, locked);

        Map<String, MechanismRegion> regions = REGIONS_BY_DIM.get(dk);
        Map<String, ProximityTrigger> prox = PROXIMITY_BY_DIM.get(dk);
        if (locked) {
            if (regions != null) {
                long now = level.getGameTime();
                for (MechanismRegion r : regions.values()) {
                    if (KIND_B2_BLAST_DOOR.equals(r.kind) && r.active) {
                        r.active = false;
                        r.autoRecloseAtTick = -1L;
                        r.lastTriggerTick = now;
                        restoreSnapshotInternal(level, r);
                    }
                }
            }
            if (prox != null) {
                for (ProximityTrigger pt : prox.values()) {
                    if (KIND_B2_BLAST_DOOR.equals(pt.kind)) {
                        pt.lastOccupied = false;
                    }
                }
            }
        } else if (prox != null) {
            for (ProximityTrigger pt : prox.values()) {
                if (KIND_B2_BLAST_DOOR.equals(pt.kind)) {
                    pt.lastSwitchTick = -1000L;
                }
            }
        }
        markDirty(level);
    }

    private static boolean hasPlayerPassenger(Entity entity) {
        if (entity == null) return false;
        try {
            if (entity.getControllingPassenger() instanceof Player) return true;
            for (Entity passenger : entity.getPassengers()) {
                if (passenger instanceof Player) return true;
            }
        } catch (Throwable ignored) {
        }
        return false;
    }

    public static boolean triggerElevator(ServerLevel level, String id, int targetY) {
        return setMechanismState(level, id, KIND_B2_ELEVATOR, true, targetY);
    }

    public static boolean triggerRadarArray(ServerLevel level, String id, boolean active) {
        return setMechanismState(level, id, KIND_B3_RADAR_ARRAY, active, 0);
    }

    public static boolean triggerSiloHatch(ServerLevel level, String id, boolean open) {
        return setMechanismState(level, id, KIND_B4_SILO_HATCH, open, 0);
    }

    public static boolean getMechanismState(ServerLevel level, String id) {
        if (level == null || id == null) return false;
        ensureSavedData(level);
        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dimKey(level));
        if (map == null) return false;
        MechanismRegion r = map.get(id);
        return r != null && r.active;
    }

    private static boolean setMechanismState(ServerLevel level, String id, String expectedKind, boolean active, int targetY) {
        if (level == null || id == null || id.isEmpty()) return false;
        ensureSavedData(level);
        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dimKey(level));
        if (map == null) return false;
        MechanismRegion r = map.get(id);
        if (r == null) return false;

        long now = level.getGameTime();
        r.active = active;
        r.targetY = targetY;
        r.lastTriggerTick = now;

        if (KIND_B2_BLAST_DOOR.equals(expectedKind) || KIND_B4_SILO_HATCH.equals(expectedKind)) {
            if (KIND_B2_BLAST_DOOR.equals(expectedKind) && active && isWartimeLockdown(level)) {
                r.autoRecloseAtTick = now + LOCKDOWN_AUTO_RECLOSE_TICKS;
            } else {
                r.autoRecloseAtTick = -1L;
            }
            if (active) {
                openRegionInternal(level, r);
            } else {
                restoreSnapshotInternal(level, r);
            }
        }
        markDirty(level);
        return true;
    }

    private static void onRightClickBlock(PlayerInteractEvent.RightClickBlock event) {
        if (!(event.getLevel() instanceof ServerLevel level)) return;
        if (!(event.getEntity() instanceof ServerPlayer player)) return;

        // Exempt Create ElevatorContraption riding & ElevatorContactBlock floor selection
        if (player.getVehicle() instanceof AbstractContraptionEntity ace
                && ace.getContraption() instanceof ElevatorContraption) {
            return;
        }
        BlockState clicked = level.getBlockState(event.getPos());
        if (clicked.getBlock() instanceof ElevatorContactBlock) {
            return;
        }
        ResourceLocation blockKey = BuiltInRegistries.BLOCK.getKey(clicked.getBlock());
        if (blockKey != null && "create".equals(blockKey.getNamespace())) {
            return;
        }

        ensureSavedData(level);
        Map<BlockPos, ButtonTrigger> btns = BUTTONS_BY_DIM.get(dimKey(level));
        if (btns == null || btns.isEmpty()) return;

        ButtonTrigger trigger = btns.get(event.getPos());
        if (trigger == null) return;
        if (KIND_B2_ELEVATOR.equals(trigger.kind) && blockKey != null && blockKey.getPath().contains("elevator")) {
            return;
        }

        Map<String, MechanismRegion> regions = REGIONS_BY_DIM.get(trigger.dimId);
        if (regions == null) return;
        MechanismRegion region = regions.get(trigger.mechanismId);
        if (region == null) return;

        long now = level.getGameTime();
        if (now - region.lastTriggerTick < 10L) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.SUCCESS);
            return;
        }

        boolean nextActive = !region.active;
        setMechanismState(level, region.id, region.kind, nextActive, region.targetY);
        level.playSound(null, event.getPos(), SoundEvents.IRON_DOOR_OPEN, SoundSource.BLOCKS, 0.7f, nextActive ? 1.15f : 0.85f);

        if (clicked.is(Blocks.STONE_BUTTON) || clicked.is(Blocks.POLISHED_BLACKSTONE_BUTTON) || clicked.is(Blocks.LEVER)) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.SUCCESS);
        }
    }

    private static void onServerTickPost(ServerTickEvent.Post event) {
        tickCounter++;
        boolean doProximity = (tickCounter & 3) == 0;

        for (ServerLevel level : event.getServer().getAllLevels()) {
            String dk = dimKey(level);
            boolean lockdown = Boolean.TRUE.equals(LOCKDOWN_BY_DIM.get(dk));
            long now = level.getGameTime();

            if (lockdown) {
                Map<String, MechanismRegion> regions = REGIONS_BY_DIM.get(dk);
                if (regions != null && !regions.isEmpty()) {
                    for (MechanismRegion r : regions.values()) {
                        if (KIND_B2_BLAST_DOOR.equals(r.kind) && r.active && r.autoRecloseAtTick > 0L && now >= r.autoRecloseAtTick) {
                            setMechanismState(level, r.id, KIND_B2_BLAST_DOOR, false, 0);
                        }
                    }
                }
            }

            if (!doProximity) continue;

            Map<String, ProximityTrigger> proxMap = PROXIMITY_BY_DIM.get(dk);
            if (proxMap == null || proxMap.isEmpty()) continue;

            List<ServerPlayer> players = level.players();
            for (ProximityTrigger pt : new ArrayList<>(proxMap.values())) {
                boolean occupied = false;
                for (ServerPlayer sp : players) {
                    if (sp.isSpectator()) continue;
                    double dx = sp.getX() - pt.cx;
                    double dy = sp.getY() - pt.cy;
                    double dz = sp.getZ() - pt.cz;
                    if (dx * dx + dy * dy + dz * dz <= pt.radiusSq) {
                        occupied = true;
                        break;
                    }
                }
                if (!occupied && KIND_B2_BLAST_DOOR.equals(pt.kind)) {
                    double rad = Math.sqrt(pt.radiusSq);
                    AABB scan = new AABB(pt.cx - rad, pt.cy - 2.0, pt.cz - rad, pt.cx + rad, pt.cy + 3.0, pt.cz + rad);
                    List<Entity> vehicles = level.getEntities((Entity) null, scan, e -> !(e instanceof Player) && hasPlayerPassenger(e));
                    if (!vehicles.isEmpty()) {
                        occupied = true;
                    }
                }
                if (occupied != pt.lastOccupied && (now - pt.lastSwitchTick) >= pt.cooldownTicks) {
                    pt.lastOccupied = occupied;
                    pt.lastSwitchTick = now;
                    setMechanismState(level, pt.mechanismId, pt.kind, occupied, 0);
                }
            }
        }
    }

    private static void onChunkLoad(ChunkEvent.Load event) {
        if (!(event.getLevel() instanceof ServerLevel sl)) return;
        ensureSavedData(sl);
        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dimKey(sl));
        if (map == null || map.isEmpty()) return;
        ChunkPos cp = event.getChunk().getPos();
        int cMinX = cp.getMinBlockX();
        int cMaxX = cp.getMaxBlockX();
        int cMinZ = cp.getMinBlockZ();
        int cMaxZ = cp.getMaxBlockZ();
        for (MechanismRegion r : map.values()) {
            if (r.maxX < cMinX || r.minX > cMaxX || r.maxZ < cMinZ || r.minZ > cMaxZ) continue;
            if (r.pendingRestore || (!r.active && (KIND_B2_BLAST_DOOR.equals(r.kind) || KIND_B4_SILO_HATCH.equals(r.kind) || KIND_B1_GANTRY_CRANE.equals(r.kind)))) {
                restoreSnapshotInternal(sl, r);
            }
        }
    }

    private static void onChunkUnload(ChunkEvent.Unload event) {
        if (!(event.getLevel() instanceof ServerLevel sl)) return;
        Map<String, MechanismRegion> map = REGIONS_BY_DIM.get(dimKey(sl));
        if (map == null || map.isEmpty()) return;
        ChunkPos cp = event.getChunk().getPos();
        int cMinX = cp.getMinBlockX();
        int cMaxX = cp.getMaxBlockX();
        int cMinZ = cp.getMinBlockZ();
        int cMaxZ = cp.getMaxBlockZ();
        for (MechanismRegion r : map.values()) {
            if (r.maxX < cMinX || r.minX > cMaxX || r.maxZ < cMinZ || r.minZ > cMaxZ) continue;
            if (!r.active && (KIND_B2_BLAST_DOOR.equals(r.kind) || KIND_B4_SILO_HATCH.equals(r.kind))) {
                r.pendingRestore = true;
                markDirty(sl);
            }
        }
    }

    private static void onLevelLoad(LevelEvent.Load event) {
        if (event.getLevel() instanceof ServerLevel sl) {
            ensureSavedData(sl);
        }
    }

    private static void onLevelUnload(LevelEvent.Unload event) {
        if (event.getLevel() instanceof ServerLevel sl) {
            String dk = dimKey(sl);
            MechanismSavedData data = SAVED_DATA_BY_DIM.remove(dk);
            if (data != null) {
                data.setDirty();
            }
            REGIONS_BY_DIM.remove(dk);
            PROXIMITY_BY_DIM.remove(dk);
            BUTTONS_BY_DIM.remove(dk);
            LOCKDOWN_BY_DIM.remove(dk);
        }
    }

    private static void onServerStopped(ServerStoppedEvent event) {
        SAVED_DATA_BY_DIM.clear();
        REGIONS_BY_DIM.clear();
        PROXIMITY_BY_DIM.clear();
        BUTTONS_BY_DIM.clear();
        LOCKDOWN_BY_DIM.clear();
        tickCounter = 0;
    }
}
