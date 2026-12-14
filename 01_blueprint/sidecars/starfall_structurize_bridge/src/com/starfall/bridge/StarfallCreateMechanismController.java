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
    public static final String KIND_CONTAINER_GANTRY = "CONTAINER_GANTRY";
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
        volatile int animStep = 0;
        volatile int animTotalSteps = 0;
        volatile long nextAnimTick = -1L;
        volatile int currentPos = Integer.MIN_VALUE;
        volatile int craneDir = 1;
        volatile boolean containerCaptured = false;
        volatile int containerAxis = 0;
        volatile int containerMinPos = 0;
        volatile int containerMaxPos = 0;
        final Map<BlockPos, BlockState> containerTemplate = new HashMap<>();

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
                    rt.putInt("CurrentPos", r.currentPos);
                    rt.putInt("CraneDir", r.craneDir);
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
                if (rt.contains("CurrentPos")) r.currentPos = rt.getInt("CurrentPos");
                if (rt.contains("CraneDir")) r.craneDir = rt.getInt("CraneDir") == -1 ? -1 : 1;
                if (KIND_CONTAINER_GANTRY.equals(r.kind)) {
                    r.active = true;
                    r.nextAnimTick = 0L;
                } else if (KIND_B1_GANTRY_CRANE.equals(r.kind) && r.active) {
                    r.nextAnimTick = 0L;
                }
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
            if (KIND_B2_ELEVATOR.equals(region.kind)) {
                region.currentPos = region.minY;
                region.targetY = region.minY;
                initElevatorShaft(sl, region);
            } else if (KIND_CONTAINER_GANTRY.equals(region.kind)) {
                region.active = true;
                region.craneDir = 1;
                region.nextAnimTick = sl.getGameTime() + 10L;
            } else if (KIND_B1_GANTRY_CRANE.equals(region.kind)) {
                region.currentPos = region.minX;
                region.craneDir = 1;
                placeGantryBridgeAt(sl, region, region.currentPos);
            } else {
                captureFootprintSnapshot(sl, id);
            }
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

    private static String extractCardinalGateDir(String mechId) {
        if (mechId != null && mechId.startsWith("b1_gate_")) {
            return mechId.substring("b1_gate_".length());
        }
        return null;
    }

    private static boolean isGateBreached(ServerLevel level, String mechId) {
        String dir = extractCardinalGateDir(mechId);
        if (dir == null || level == null || level.getServer() == null) return false;
        CompoundTag sp = StarfallWallPresets.getKubeJsPersistentData(level.getServer());
        return sp != null && sp.contains("sb_gate_hp_" + dir) && sp.getInt("sb_gate_hp_" + dir) <= 0;
    }

    private static boolean isGateManuallyLocked(ServerLevel level, String mechId) {
        String dir = extractCardinalGateDir(mechId);
        if (dir == null || level == null || level.getServer() == null) return false;
        CompoundTag sp = StarfallWallPresets.getKubeJsPersistentData(level.getServer());
        return sp != null && sp.getBoolean("sb_gate_locked_" + dir);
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

        if (KIND_B2_BLAST_DOOR.equals(expectedKind) && !active && isGateBreached(level, r.id)) {
            r.active = true;
            r.autoRecloseAtTick = -1L;
            return false;
        }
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
            synchronized (r.footprintSnapshot) {
                if (r.footprintSnapshot.isEmpty()) {
                    captureFootprintSnapshot(level, r.id);
                }
            }
            if (KIND_B2_BLAST_DOOR.equals(expectedKind)) {
                r.animTotalSteps = Math.max(1, r.maxY - r.minY + 1);
            } else {
                r.animTotalSteps = Math.max(1, ((r.maxX - r.minX + 1) + 1) / 2);
            }
            r.animStep = 0;
            r.nextAnimTick = now;
            stepDoorOrHatchAnim(level, r, now);
        } else if (KIND_B2_ELEVATOR.equals(expectedKind)) {
            if (r.currentPos == Integer.MIN_VALUE || r.currentPos < r.minY || r.currentPos > r.maxY) {
                r.currentPos = r.minY;
                initElevatorShaft(level, r);
            }
            if (targetY >= r.minY && targetY <= r.maxY) {
                r.targetY = targetY;
            } else {
                r.targetY = (r.currentPos <= (r.minY + r.maxY) / 2) ? r.maxY : r.minY;
            }
            r.active = (r.currentPos != r.targetY);
            r.nextAnimTick = now;
        } else if (KIND_B1_GANTRY_CRANE.equals(expectedKind)) {
            if (r.currentPos == Integer.MIN_VALUE || r.currentPos < r.minX || r.currentPos > r.maxX) {
                r.currentPos = r.minX;
                r.craneDir = 1;
                placeGantryBridgeAt(level, r, r.currentPos);
            }
            r.nextAnimTick = now;
        } else if (KIND_B3_RADAR_ARRAY.equals(expectedKind)) {
            if (active) {
                try {
                    StarfallStructurizeBridge.activateKineticDeco(
                            level, r.minX - 1, r.minY - 1, r.minZ - 1, r.maxX + 1, r.maxY + 1, r.maxZ + 1);
                } catch (Throwable ignored) {
                }
            }
        }
        markDirty(level);
        return true;
    }


    private static void stepDoorOrHatchAnim(ServerLevel level, MechanismRegion r, long now) {
        if (level == null || r == null) return;
        int step = r.animStep;
        if (step >= r.animTotalSteps) {
            r.nextAnimTick = -1L;
            return;
        }
        if (step == 0) {
            BlockPos center = new BlockPos((r.minX + r.maxX) / 2, (r.minY + r.maxY) / 2, (r.minZ + r.maxZ) / 2);
            level.playSound(null, center,
                    r.active ? SoundEvents.PISTON_EXTEND : SoundEvents.PISTON_CONTRACT,
                    SoundSource.BLOCKS, 0.55f, r.active ? 1.05f : 0.85f);
        }
        if (KIND_B2_BLAST_DOOR.equals(r.kind)) {
            int targetY = r.active ? (r.minY + step) : (r.maxY - step);
            if (targetY >= r.minY && targetY <= r.maxY) {
                if (r.active) {
                    BlockPos.MutableBlockPos cursor = new BlockPos.MutableBlockPos();
                    for (int x = r.minX; x <= r.maxX; x++) {
                        for (int z = r.minZ; z <= r.maxZ; z++) {
                            cursor.set(x, targetY, z);
                            if (level.isLoaded(cursor) && !level.getBlockState(cursor).isAir()) {
                                level.setBlock(cursor, Blocks.AIR.defaultBlockState(), Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
                            }
                        }
                    }
                } else {
                    synchronized (r.footprintSnapshot) {
                        for (Map.Entry<BlockPos, BlockState> entry : r.footprintSnapshot.entrySet()) {
                            BlockPos pos = entry.getKey();
                            if (pos.getY() != targetY || !level.isLoaded(pos)) continue;
                            BlockState expected = entry.getValue();
                            if (!level.getBlockState(pos).equals(expected)) {
                                level.setBlock(pos, expected, Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
                            }
                        }
                    }
                }
            }
        } else if (KIND_B4_SILO_HATCH.equals(r.kind)) {
            int midX = (r.minX + r.maxX) / 2;
            int offset = r.active ? step : Math.max(0, (r.animTotalSteps - 1) - step);
            int xLeft = midX - offset;
            int xRight = midX + offset;
            if (r.active) {
                BlockPos.MutableBlockPos cursor = new BlockPos.MutableBlockPos();
                for (int x : (xLeft == xRight ? new int[]{xLeft} : new int[]{xLeft, xRight})) {
                    if (x < r.minX || x > r.maxX) continue;
                    for (int y = r.minY; y <= r.maxY; y++) {
                        for (int z = r.minZ; z <= r.maxZ; z++) {
                            cursor.set(x, y, z);
                            if (level.isLoaded(cursor) && !level.getBlockState(cursor).isAir()) {
                                level.setBlock(cursor, Blocks.AIR.defaultBlockState(), Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
                            }
                        }
                    }
                }
            } else {
                synchronized (r.footprintSnapshot) {
                    for (Map.Entry<BlockPos, BlockState> entry : r.footprintSnapshot.entrySet()) {
                        BlockPos pos = entry.getKey();
                        if ((pos.getX() != xLeft && pos.getX() != xRight) || !level.isLoaded(pos)) continue;
                        BlockState expected = entry.getValue();
                        if (!level.getBlockState(pos).equals(expected)) {
                            level.setBlock(pos, expected, Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
                        }
                    }
                }
            }
        }
        r.animStep = step + 1;
        r.nextAnimTick = (r.animStep < r.animTotalSteps) ? (now + 2L) : -1L;
    }

    private static void initElevatorShaft(ServerLevel level, MechanismRegion r) {
        if (level == null || r == null) return;
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        for (int x = r.minX; x <= r.maxX; x++) {
            for (int y = r.minY; y <= r.maxY + 2; y++) {
                for (int z = r.minZ; z <= r.maxZ; z++) {
                    mp.set(x, y, z);
                    if (!level.isLoaded(mp)) continue;
                    if (y == r.currentPos) {
                        boolean edge = (x == r.minX || x == r.maxX || z == r.minZ || z == r.maxZ);
                        BlockState st = edge ? Blocks.IRON_BLOCK.defaultBlockState() : Blocks.POLISHED_DEEPSLATE.defaultBlockState();
                        level.setBlock(mp, st, Block.UPDATE_ALL);
                    } else if (!level.getBlockState(mp).isAir()) {
                        level.setBlock(mp, Blocks.AIR.defaultBlockState(), Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
                    }
                }
            }
        }
    }

    private static void setElevatorPlatformAt(ServerLevel level, MechanismRegion r, int y, boolean place) {
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        for (int x = r.minX; x <= r.maxX; x++) {
            for (int z = r.minZ; z <= r.maxZ; z++) {
                mp.set(x, y, z);
                if (!level.isLoaded(mp)) continue;
                if (place) {
                    boolean edge = (x == r.minX || x == r.maxX || z == r.minZ || z == r.maxZ);
                    BlockState st = edge ? Blocks.IRON_BLOCK.defaultBlockState() : Blocks.POLISHED_DEEPSLATE.defaultBlockState();
                    level.setBlock(mp, st, Block.UPDATE_ALL);
                } else if (!level.getBlockState(mp).isAir()) {
                    level.setBlock(mp, Blocks.AIR.defaultBlockState(), Block.UPDATE_ALL);
                }
            }
        }
    }

    private static void stepElevatorAnim(ServerLevel level, MechanismRegion r, long now) {
        if (level == null || r == null) return;
        if (r.currentPos == r.targetY) {
            r.active = false;
            r.nextAnimTick = -1L;
            markDirty(level);
            return;
        }
        int step = (r.targetY > r.currentPos) ? 1 : -1;
        int nextY = r.currentPos + step;
        AABB riderBox = new AABB(r.minX - 0.35, r.currentPos - 0.4, r.minZ - 0.35,
                r.maxX + 1.35, r.currentPos + 2.8, r.maxZ + 1.35);
        List<Entity> riders = level.getEntities((Entity) null, riderBox, e -> !e.isSpectator());

        if (step > 0) {
            setElevatorPlatformAt(level, r, nextY, true);
            for (Entity e : riders) {
                double ty = Math.max(e.getY() + 1.0, nextY + 1.02);
                e.teleportTo(e.getX(), ty, e.getZ());
                e.resetFallDistance();
            }
            setElevatorPlatformAt(level, r, r.currentPos, false);
        } else {
            setElevatorPlatformAt(level, r, r.currentPos, false);
            setElevatorPlatformAt(level, r, nextY, true);
            for (Entity e : riders) {
                double ty = nextY + 1.02;
                e.teleportTo(e.getX(), ty, e.getZ());
                e.resetFallDistance();
            }
        }
        r.currentPos = nextY;
        BlockPos sndPos = new BlockPos((r.minX + r.maxX) / 2, nextY, (r.minZ + r.maxZ) / 2);
        level.playSound(null, sndPos, SoundEvents.PISTON_EXTEND, SoundSource.BLOCKS, 0.35f, step > 0 ? 1.0f : 0.8f);
        if (r.currentPos == r.targetY) {
            r.active = false;
            r.nextAnimTick = -1L;
            markDirty(level);
        } else {
            r.nextAnimTick = now + 3L;
        }
    }

    private static void placeGantryBridgeAt(ServerLevel level, MechanismRegion r, int gx) {
        if (level == null || r == null) return;
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        int midZ = (r.minZ + r.maxZ) / 2;
        for (int z = r.minZ; z <= r.maxZ; z++) {
            mp.set(gx, r.maxY, z);
            if (level.isLoaded(mp)) {
                level.setBlock(mp, Blocks.YELLOW_CONCRETE.defaultBlockState(), Block.UPDATE_ALL);
            }
            if (r.maxY - 1 >= r.minY && z == midZ) {
                mp.set(gx, r.maxY - 1, z);
                if (level.isLoaded(mp)) {
                    level.setBlock(mp, Blocks.IRON_BARS.defaultBlockState(), Block.UPDATE_ALL);
                }
            }
        }
    }

    private static void clearGantryBridgeAt(ServerLevel level, MechanismRegion r, int gx) {
        if (level == null || r == null) return;
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        for (int y = r.minY; y <= r.maxY; y++) {
            for (int z = r.minZ; z <= r.maxZ; z++) {
                mp.set(gx, y, z);
                if (level.isLoaded(mp) && !level.getBlockState(mp).isAir()) {
                    level.setBlock(mp, Blocks.AIR.defaultBlockState(), Block.UPDATE_ALL);
                }
            }
        }
    }

    private static void stepContainerGantryAnim(ServerLevel level, MechanismRegion r, long now) {
        if (level == null || r == null) return;
        if (!r.containerCaptured) {
            BlockPos carriagePos = null;
            BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
            for (int x = r.minX; x <= r.maxX && carriagePos == null; x++) {
                for (int y = r.minY; y <= r.maxY && carriagePos == null; y++) {
                    for (int z = r.minZ; z <= r.maxZ; z++) {
                        mp.set(x, y, z);
                        if (!level.isLoaded(mp)) { r.nextAnimTick = now + 20L; return; }
                        ResourceLocation bk = BuiltInRegistries.BLOCK.getKey(level.getBlockState(mp).getBlock());
                        if (bk != null && "create".equals(bk.getNamespace()) && "gantry_carriage".equals(bk.getPath())) {
                            carriagePos = mp.immutable();
                            break;
                        }
                    }
                }
            }
            if (carriagePos == null) {
                r.nextAnimTick = now + 40L;
                return;
            }
            int axis = ((r.maxX - r.minX) >= (r.maxZ - r.minZ)) ? 0 : 2;
            r.containerAxis = axis;
            r.currentPos = (axis == 0) ? carriagePos.getX() : carriagePos.getZ();
            r.containerMinPos = (axis == 0) ? (r.minX + 2) : (r.minZ + 2);
            r.containerMaxPos = (axis == 0) ? (r.maxX - 2) : (r.maxZ - 2);
            if (r.containerMaxPos <= r.containerMinPos) {
                r.nextAnimTick = -1L;
                return;
            }
            r.containerTemplate.clear();
            int cMinCross = (axis == 0) ? r.minZ : r.minX;
            int cMaxCross = (axis == 0) ? r.maxZ : r.maxX;
            for (int along = -1; along <= 1; along++) {
                int wAlong = r.currentPos + along;
                for (int y = r.minY; y <= r.maxY; y++) {
                    for (int cross = cMinCross; cross <= cMaxCross; cross++) {
                        int wx = (axis == 0) ? wAlong : cross;
                        int wz = (axis == 0) ? cross : wAlong;
                        mp.set(wx, y, wz);
                        BlockState st = level.getBlockState(mp);
                        if (st.isAir()) continue;
                        ResourceLocation bk = BuiltInRegistries.BLOCK.getKey(st.getBlock());
                        String path = bk != null ? bk.getPath() : "";
                        if ("gantry_shaft".equals(path) || "andesite_scaffolding".equals(path)) continue;
                        r.containerTemplate.put(new BlockPos(along, y, cross), st);
                    }
                }
            }
            if (r.containerTemplate.isEmpty()) {
                r.nextAnimTick = now + 40L;
                return;
            }
            r.containerCaptured = true;
            r.nextAnimTick = now + 6L;
            return;
        }
        int nextPos = r.currentPos + r.craneDir;
        if (nextPos > r.containerMaxPos) {
            r.craneDir = -1;
            nextPos = r.currentPos - 1;
        } else if (nextPos < r.containerMinPos) {
            r.craneDir = 1;
            nextPos = r.currentPos + 1;
        }
        if (nextPos == r.currentPos) {
            r.nextAnimTick = now + 10L;
            return;
        }
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        // Check all target chunks loaded
        for (BlockPos rel : r.containerTemplate.keySet()) {
            int wx = (r.containerAxis == 0) ? (nextPos + rel.getX()) : rel.getZ();
            int wz = (r.containerAxis == 0) ? rel.getZ() : (nextPos + rel.getX());
            mp.set(wx, rel.getY(), wz);
            if (!level.isLoaded(mp)) { r.nextAnimTick = now + 20L; return; }
        }
        BlockState air = Blocks.AIR.defaultBlockState();
        for (BlockPos rel : r.containerTemplate.keySet()) {
            int wx = (r.containerAxis == 0) ? (r.currentPos + rel.getX()) : rel.getZ();
            int wz = (r.containerAxis == 0) ? rel.getZ() : (r.currentPos + rel.getX());
            mp.set(wx, rel.getY(), wz);
            if (level.isLoaded(mp)) {
                level.setBlock(mp, air, Block.UPDATE_CLIENTS);
            }
        }
        for (Map.Entry<BlockPos, BlockState> e : r.containerTemplate.entrySet()) {
            BlockPos rel = e.getKey();
            int wx = (r.containerAxis == 0) ? (nextPos + rel.getX()) : rel.getZ();
            int wz = (r.containerAxis == 0) ? rel.getZ() : (nextPos + rel.getX());
            mp.set(wx, rel.getY(), wz);
            if (level.isLoaded(mp)) {
                level.setBlock(mp, e.getValue(), Block.UPDATE_CLIENTS);
            }
        }
        r.currentPos = nextPos;
        r.nextAnimTick = now + 6L;
    }

    private static void stepGantryCraneAnim(ServerLevel level, MechanismRegion r, long now) {
        if (level == null || r == null || r.maxX <= r.minX) return;
        int nextX = r.currentPos + r.craneDir;
        if (nextX > r.maxX) {
            r.craneDir = -1;
            nextX = r.currentPos - 1;
        } else if (nextX < r.minX) {
            r.craneDir = 1;
            nextX = r.currentPos + 1;
        }
        AABB riderBox = new AABB(r.currentPos - 0.2, r.maxY, r.minZ - 0.2,
                r.currentPos + 1.2, r.maxY + 2.2, r.maxZ + 1.2);
        List<Entity> riders = level.getEntities((Entity) null, riderBox, e -> !e.isSpectator());
        double dx = nextX - r.currentPos;
        placeGantryBridgeAt(level, r, nextX);
        for (Entity e : riders) {
            e.teleportTo(e.getX() + dx, e.getY(), e.getZ());
        }
        clearGantryBridgeAt(level, r, r.currentPos);
        r.currentPos = nextX;
        r.nextAnimTick = now + 4L;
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

            Map<String, MechanismRegion> regions = REGIONS_BY_DIM.get(dk);
            if (regions != null && !regions.isEmpty()) {
                for (MechanismRegion r : regions.values()) {
                    if (lockdown && KIND_B2_BLAST_DOOR.equals(r.kind) && r.active && r.autoRecloseAtTick > 0L && now >= r.autoRecloseAtTick && !isGateBreached(level, r.id)) {
                        setMechanismState(level, r.id, KIND_B2_BLAST_DOOR, false, 0);
                    }
                    if ((KIND_B2_BLAST_DOOR.equals(r.kind) || KIND_B4_SILO_HATCH.equals(r.kind))
                            && r.nextAnimTick >= 0L && now >= r.nextAnimTick && r.animStep < r.animTotalSteps) {
                        stepDoorOrHatchAnim(level, r, now);
                    } else if (KIND_B2_ELEVATOR.equals(r.kind) && r.nextAnimTick >= 0L && now >= r.nextAnimTick) {
                        stepElevatorAnim(level, r, now);
                    } else if (KIND_B1_GANTRY_CRANE.equals(r.kind) && r.active && r.nextAnimTick >= 0L && now >= r.nextAnimTick) {
                        stepGantryCraneAnim(level, r, now);
                    } else if (KIND_CONTAINER_GANTRY.equals(r.kind) && r.active && r.nextAnimTick >= 0L && now >= r.nextAnimTick) {
                        stepContainerGantryAnim(level, r, now);
                    }
                }
            }

            if (!doProximity) continue;

            Map<String, ProximityTrigger> proxMap = PROXIMITY_BY_DIM.get(dk);
            if (proxMap == null || proxMap.isEmpty()) continue;

            List<ServerPlayer> players = level.players();
            for (ProximityTrigger pt : new ArrayList<>(proxMap.values())) {
                boolean breachedGate = KIND_B2_BLAST_DOOR.equals(pt.kind) && isGateBreached(level, pt.mechanismId);
                boolean manualLocked = KIND_B2_BLAST_DOOR.equals(pt.kind) && isGateManuallyLocked(level, pt.mechanismId);
                boolean occupied = false;
                if (breachedGate) {
                    occupied = true;
                } else if (!manualLocked) {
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
                        List<Entity> vehicles = level.getEntities((Entity) null, scan, e ->
                                (!(e instanceof Player) && hasPlayerPassenger(e))
                                || e.getTags().contains("sb_convoy_unit")
                                || (!lockdown && e instanceof net.minecraft.world.entity.LivingEntity le && StarfallServerHotpaths.isFriendlyDefender(le)));
                        if (!vehicles.isEmpty()) {
                            occupied = true;
                        }
                    }
                }
                if (occupied != pt.lastOccupied && (breachedGate || (now - pt.lastSwitchTick) >= pt.cooldownTicks)) {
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
            if (KIND_B2_BLAST_DOOR.equals(r.kind) && isGateBreached(sl, r.id)) {
                r.pendingRestore = false;
                r.active = true;
                continue;
            }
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
