package com.starfall.bridge;

import io.github.lightman314.lightmanscurrency.api.capability.money.IMoneyHandler;
import io.github.lightman314.lightmanscurrency.api.money.MoneyAPI;
import io.github.lightman314.lightmanscurrency.api.money.value.MoneyValue;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.npc.AbstractVillager;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.DoorHingeSide;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraft.world.phys.AABB;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class StarfallWallPresets {
    public static final int ROLE_BODY = 0;
    public static final int ROLE_FRAME = 1;
    public static final int ROLE_ACCESS = 2;
    public static final int ROLE_LIGHT = 3;
    public static final int ROLE_DEFENSE = 4;

    public static final class BlockPlacement {
        public final int dx;
        public final int dy;
        public final int dz;
        public final String blockId;
        public final String fallbackId;
        public final int role;

        public BlockPlacement(int dx, int dy, int dz, String blockId, String fallbackId, int role) {
            this.dx = dx;
            this.dy = dy;
            this.dz = dz;
            this.blockId = blockId;
            this.fallbackId = fallbackId;
            this.role = role;
        }
    }

    public static final class WallPreset {
        public final String id;
        public final int tier;
        public final String archetype;
        public final String title;
        public final String subtitle;
        public final String dimsLabel;
        public final long copperCost;
        public final List<BlockPlacement> blocks;

        public WallPreset(String id, int tier, String archetype, String title, String subtitle, String dimsLabel, long copperCost, List<BlockPlacement> blocks) {
            this.id = id;
            this.tier = tier;
            this.archetype = archetype;
            this.title = title;
            this.subtitle = subtitle;
            this.dimsLabel = dimsLabel;
            this.copperCost = copperCost;
            this.blocks = Collections.unmodifiableList(blocks);
        }

        public int getAlloyCost() {
            return Math.max(2, Math.min(18, (int) Math.ceil(this.copperCost / 8.0)));
        }

        public List<BlockPlacement> getRotatedBlocks(int rotSteps) {
            int steps = rotSteps & 3;
            if (steps == 0) return blocks;
            List<BlockPlacement> out = new ArrayList<>(blocks.size());
            for (int i = 0; i < blocks.size(); i++) {
                BlockPlacement b = blocks.get(i);
                int rx;
                int rz;
                switch (steps) {
                    case 1 -> { rx = -b.dz; rz = b.dx; }
                    case 2 -> { rx = -b.dx; rz = -b.dz; }
                    case 3 -> { rx = b.dz; rz = -b.dx; }
                    default -> { rx = b.dx; rz = b.dz; }
                }
                out.add(new BlockPlacement(rx, b.dy, rz, b.blockId, b.fallbackId, b.role));
            }
            return out;
        }
    }

    private static final class TierStyle {
        final int tier;
        final String label;
        final int height;
        final String footing;
        final String wallBody;
        final String wallUpper;
        final String pillar;
        final String cap;
        final String window;
        final String light;
        final String doorLower;
        final String doorUpper;
        final String trapOuter;

        TierStyle(int tier, String label, int height, String footing, String wallBody, String wallUpper,
                  String pillar, String cap, String window, String light,
                  String doorLower, String doorUpper, String trapOuter) {
            this.tier = tier;
            this.label = label;
            this.height = height;
            this.footing = footing;
            this.wallBody = wallBody;
            this.wallUpper = wallUpper;
            this.pillar = pillar;
            this.cap = cap;
            this.window = window;
            this.light = light;
            this.doorLower = doorLower;
            this.doorUpper = doorUpper;
            this.trapOuter = trapOuter;
        }
    }

    private static final List<WallPreset> ALL_PRESETS = new ArrayList<>();
    private static final Map<String, WallPreset> BY_ID = new LinkedHashMap<>();
    private static final Map<String, Long> RECENT_PRESET_PLACEMENTS = new java.util.concurrent.ConcurrentHashMap<>();

    static {
        TierStyle[] styles = new TierStyle[] {
                new TierStyle(1, "戰術沙包", 3,
                        "chipped:bolted_gray_concrete", "superbwarfare:sandbag", "superbwarfare:sandbag",
                        "minecraft:polished_deepslate", "minecraft:polished_deepslate_slab", "minecraft:tinted_glass", "mcwlights:square_wall_lamp",
                        "mcwdoors:metal_reinforced_door", "mcwdoors:metal_reinforced_door", null),
                new TierStyle(2, "Hesco 防爆", 4,
                        "chipped:bolted_gray_concrete", "fcp:hesco_sand", "superbwarfare:sandbag",
                        "superbwarfare:steel_block", "minecraft:deepslate_brick_slab", "minecraft:tinted_glass", "mcwlights:square_wall_lamp",
                        "mcwdoors:metal_reinforced_door", "mcwdoors:metal_reinforced_door", null),
                new TierStyle(3, "工業重裝牆", 4,
                        "factory_blocks:large_plating", "factory_blocks:factory", "oritech:iron_plating_block",
                        "superbwarfare:steel_block", "factory_blocks:hazard", "ae2:quartz_glass", "mcwlights:white_ceiling_light",
                        "mcwdoors:metal_warning_door", "mcwdoors:metal_warning_door", "spikyspikes:iron_spike"),
                new TierStyle(4, "強化裝甲牆", 5,
                        "chipped:bolted_black_concrete", "securitycraft:reinforced_deepslate_bricks", "oritech:iron_plating_block",
                        "superbwarfare:steel_block", "oritech:iron_plating_slab", "ae2:quartz_glass", "mcwlights:white_ceiling_light",
                        "oritech:tech_door", "oritech:tech_door_hinge", "spikyspikes:iron_spike"),
                new TierStyle(5, "星核複合堡", 6,
                        "chipped:black_concrete_panel", "securitycraft:reinforced_deepslate_bricks", "oritech:carbon_plating_block",
                        "superbwarfare:steel_block", "oritech:carbon_plating_slab", "ae2:quartz_vibrant_glass", "mcwlights:white_ceiling_light",
                        "oritech:tech_door", "oritech:tech_door_hinge", "superbwarfare:dragon_teeth")
        };

        long[] straightCosts = { 4, 8, 14, 24, 40 };
        long[] longCosts = { 7, 14, 24, 40, 66 };
        long[] cornerCosts = { 6, 12, 22, 36, 58 };
        long[] gateCosts = { 8, 16, 28, 46, 74 };
        long[] towerCosts = { 12, 24, 38, 65, 100 };

        for (int idx = 0; idx < styles.length; idx++) {
            TierStyle s = styles[idx];
            register(buildStraightWall(s, 3, "straight_7", "7格標準直牆", "7×" + (s.height + 1) + "×1", straightCosts[idx]));
            register(buildStraightWall(s, 6, "long_13", "13格長距防線", "13×" + (s.height + 1) + "×1", longCosts[idx]));
            register(buildCornerWall(s, cornerCosts[idx]));
            register(buildGatehouse(s, gateCosts[idx]));
            register(buildWatchtower(s, towerCosts[idx]));
        }
        register(buildRoadblockDragonTeeth());
        register(buildRoadsideMgNest());
        register(buildRoadsideCheckpoint());
    }

    private static void register(WallPreset p) {
        ALL_PRESETS.add(p);
        BY_ID.put(p.id, p);
    }

    private static WallPreset buildStraightWall(TierStyle s, int halfLen, String arch, String title, String dims, long cost) {
        List<BlockPlacement> list = new ArrayList<>();
        for (int dx = -halfLen; dx <= halfLen; dx++) {
            boolean isPillar = (Math.abs(dx) % 3 == 0);
            list.add(new BlockPlacement(dx, -1, 0, s.footing, "minecraft:polished_deepslate", ROLE_FRAME));
            for (int dy = 0; dy < s.height; dy++) {
                String blk;
                String fb = "minecraft:deepslate_bricks";
                int role = isPillar ? ROLE_FRAME : ROLE_BODY;
                if (isPillar) {
                    blk = s.pillar;
                    fb = "minecraft:polished_deepslate";
                } else if (dy >= s.height - 1) {
                    blk = s.wallUpper;
                } else {
                    blk = s.wallBody;
                }
                list.add(new BlockPlacement(dx, dy, 0, blk, fb, role));
            }
            if (isPillar) {
                list.add(new BlockPlacement(dx, s.height, 0, s.light, "minecraft:sea_lantern", ROLE_LIGHT));
            } else if ((Math.abs(dx) % 2) == 1) {
                list.add(new BlockPlacement(dx, s.height, 0, s.cap, "minecraft:polished_deepslate_slab", ROLE_FRAME));
            }
            if (s.trapOuter != null && (Math.abs(dx) % 2 == 0)) {
                list.add(new BlockPlacement(dx, 0, -1, s.trapOuter, "spikyspikes:iron_spike", ROLE_DEFENSE));
            }
        }
        return new WallPreset(
                "lv" + s.tier + "_" + arch,
                s.tier,
                arch,
                "Lv" + s.tier + " " + title,
                s.label + "・自動面向",
                dims,
                cost,
                list
        );
    }

    private static WallPreset buildCornerWall(TierStyle s, long cost) {
        List<BlockPlacement> list = new ArrayList<>();
        for (int dx = -3; dx <= 3; dx++) {
            for (int dz = -3; dz <= 3; dz++) {
                boolean onNorthEdge = (dz == -3);
                boolean onWestEdge = (dx == -3);
                boolean inPlatform = (dx <= -1 && dz <= -1);
                if (!onNorthEdge && !onWestEdge && !inPlatform) continue;
                list.add(new BlockPlacement(dx, -1, dz, s.footing, "minecraft:polished_deepslate", ROLE_FRAME));
                if (onNorthEdge || onWestEdge) {
                    boolean isCorner = (dx == -3 && dz == -3) || (dx == 3 && dz == -3) || (dx == -3 && dz == 3);
                    for (int dy = 0; dy < s.height; dy++) {
                        list.add(new BlockPlacement(
                                dx, dy, dz,
                                isCorner ? s.pillar : ((dy >= s.height - 1) ? s.wallUpper : s.wallBody),
                                "minecraft:deepslate_bricks",
                                isCorner ? ROLE_FRAME : ROLE_BODY
                        ));
                    }
                    if (isCorner) {
                        list.add(new BlockPlacement(dx, s.height, dz, s.light, "minecraft:sea_lantern", ROLE_LIGHT));
                    }
                } else {
                    list.add(new BlockPlacement(dx, Math.max(1, s.height - 2), dz, s.pillar, "minecraft:polished_deepslate", ROLE_FRAME));
                }
            }
        }
        return new WallPreset(
                "lv" + s.tier + "_corner_7",
                s.tier,
                "corner_7",
                "Lv" + s.tier + " 7×7 轉角陣地",
                s.label + "・附角樓射台",
                "7×" + (s.height + 1) + "×7",
                cost,
                list
        );
    }

    private static WallPreset buildGatehouse(TierStyle s, long cost) {
        List<BlockPlacement> list = new ArrayList<>();
        int archTop = Math.max(3, s.height);
        for (int dx = -3; dx <= 3; dx++) {
            for (int dz = -1; dz <= 1; dz++) {
                list.add(new BlockPlacement(dx, -1, dz, s.footing, "minecraft:gray_concrete", ROLE_FRAME));
            }
            boolean inGate = (Math.abs(dx) <= 1);
            if (inGate) {
                list.add(new BlockPlacement(dx, 0, 0, s.doorLower, "minecraft:iron_door", ROLE_ACCESS));
                list.add(new BlockPlacement(dx, 1, 0, s.doorUpper, "minecraft:iron_door", ROLE_ACCESS));
                for (int dy = 2; dy <= archTop; dy++) {
                    String blk = (dy == 2 && dx == 0) ? s.light : s.pillar;
                    list.add(new BlockPlacement(dx, dy, 0, blk, "minecraft:polished_deepslate", (dy == 2 && dx == 0) ? ROLE_LIGHT : ROLE_FRAME));
                }
            } else {
                boolean isSidePillar = (Math.abs(dx) == 2 || Math.abs(dx) == 3);
                for (int dy = 0; dy <= archTop; dy++) {
                    String blk = (dy == archTop && Math.abs(dx) == 3)
                            ? s.light
                            : (isSidePillar ? s.pillar : s.wallBody);
                    int role = (dy == archTop && Math.abs(dx) == 3) ? ROLE_LIGHT : ROLE_FRAME;
                    list.add(new BlockPlacement(dx, dy, 0, blk, "minecraft:deepslate_bricks", role));
                }
            }
        }
        return new WallPreset(
                "lv" + s.tier + "_gate_7",
                s.tier,
                "gate_7",
                "Lv" + s.tier + " 三寬戰術大門",
                s.label + "・可過載具哨兵",
                "7×" + (archTop + 1) + "×3",
                cost,
                list
        );
    }

    private static WallPreset buildWatchtower(TierStyle s, long cost) {
        List<BlockPlacement> list = new ArrayList<>();
        int deckY = 3;
        int wallTop = Math.max(4, s.height);
        for (int dx = -2; dx <= 2; dx++) {
            for (int dz = -2; dz <= 2; dz++) {
                boolean isEdge = (Math.abs(dx) == 2 || Math.abs(dz) == 2);
                boolean isCorner = (Math.abs(dx) == 2 && Math.abs(dz) == 2);
                list.add(new BlockPlacement(dx, -1, dz, s.footing, "minecraft:gray_concrete", ROLE_FRAME));

                // Ground bunker walls + south entry doorway
                if (isEdge) {
                    if (dx == 0 && dz == 2) {
                        list.add(new BlockPlacement(dx, 0, dz, s.doorLower, "minecraft:iron_door", ROLE_ACCESS));
                        list.add(new BlockPlacement(dx, 1, dz, s.doorUpper, "minecraft:iron_door", ROLE_ACCESS));
                        list.add(new BlockPlacement(dx, 2, dz, s.pillar, "minecraft:polished_deepslate", ROLE_FRAME));
                    } else {
                        for (int dy = 0; dy < deckY; dy++) {
                            boolean isSlit = (dy == 1 && !isCorner && !(dx == 0 && dz == -2));
                            String blk = isCorner ? s.pillar : (isSlit ? s.window : s.wallBody);
                            int role = isCorner ? ROLE_FRAME : (isSlit ? ROLE_ACCESS : ROLE_BODY);
                            list.add(new BlockPlacement(dx, dy, dz, blk, isSlit ? "minecraft:tinted_glass" : "minecraft:deepslate_bricks", role));
                        }
                    }
                }

                // Elevated firing deck at deckY (leave hatch above interior ladder open)
                if (!(dx == 0 && dz == -1)) {
                    list.add(new BlockPlacement(dx, deckY, dz, isEdge ? s.pillar : s.footing, "minecraft:polished_deepslate", ROLE_FRAME));
                }

                // Parapet + corner floodlights above deckY
                if (isEdge) {
                    if (isCorner) {
                        for (int dy = deckY + 1; dy <= wallTop; dy++) {
                            list.add(new BlockPlacement(dx, dy, dz, s.pillar, "minecraft:polished_deepslate", ROLE_FRAME));
                        }
                        list.add(new BlockPlacement(dx, wallTop + 1, dz, s.light, "minecraft:sea_lantern", ROLE_LIGHT));
                    } else if ((Math.abs(dx) + Math.abs(dz)) % 2 == 1) {
                        list.add(new BlockPlacement(dx, deckY + 1, dz, s.wallUpper, "minecraft:deepslate_bricks", ROLE_BODY));
                    } else {
                        list.add(new BlockPlacement(dx, deckY + 1, dz, s.cap, "minecraft:deepslate_brick_slab", ROLE_FRAME));
                    }
                }
            }
        }
        // Interior ladder up to 2F firing deck + interior pressure plate for exiting doorway
        for (int dy = 0; dy <= deckY; dy++) {
            list.add(new BlockPlacement(0, dy, -1, "minecraft:ladder", "minecraft:ladder", ROLE_ACCESS));
        }
        list.add(new BlockPlacement(0, 0, 1, "minecraft:stone_pressure_plate", "minecraft:stone_pressure_plate", ROLE_ACCESS));
        return new WallPreset(
                "lv" + s.tier + "_tower_5",
                s.tier,
                "tower_5",
                "Lv" + s.tier + " 5×5 雙層碉堡塔",
                s.label + "・上層射擊平台",
                "5×" + (wallTop + 2) + "×5",
                cost,
                list
        );
    }

    private static WallPreset buildRoadblockDragonTeeth() {
        List<BlockPlacement> list = new ArrayList<>();
        String footing = "chipped:bolted_gray_concrete";
        String body = "minecraft:polished_deepslate";
        String tooth = "minecraft:deepslate_brick_wall";
        String hazard = "factory_blocks:hazard";
        String light = "mcwlights:square_wall_lamp";
        for (int dx = -3; dx <= 3; dx++) {
            for (int dz = -1; dz <= 1; dz++) {
                boolean staggered = ((dx + dz) & 1) == 0;
                if (Math.abs(dx) == 3 && dz == 0) {
                    list.add(new BlockPlacement(dx, -1, dz, footing, "minecraft:gray_concrete", ROLE_FRAME));
                    list.add(new BlockPlacement(dx, 0, dz, hazard, "minecraft:polished_deepslate", ROLE_FRAME));
                    list.add(new BlockPlacement(dx, 1, dz, light, "minecraft:sea_lantern", ROLE_LIGHT));
                } else if (staggered) {
                    list.add(new BlockPlacement(dx, -1, dz, footing, "minecraft:gray_concrete", ROLE_FRAME));
                    list.add(new BlockPlacement(dx, 0, dz, body, "minecraft:polished_deepslate", ROLE_BODY));
                    if (dz == 0 || Math.abs(dx) <= 2) {
                        list.add(new BlockPlacement(dx, 1, dz, tooth, "minecraft:deepslate_brick_wall", ROLE_DEFENSE));
                    }
                    if (dz == -1) {
                        list.add(new BlockPlacement(dx, 0, -2, "spikyspikes:iron_spike", "spikyspikes:iron_spike", ROLE_DEFENSE));
                    }
                }
            }
        }
        return new WallPreset(
                "lv6_dragon_teeth",
                6,
                "roadblock_dragon_teeth",
                "反坦克龍齒路障",
                "無 Create 路防・遲滯載具與屍潮",
                "7×2×4",
                60L,
                list
        );
    }

    private static WallPreset buildRoadsideMgNest() {
        List<BlockPlacement> list = new ArrayList<>();
        String footing = "chipped:bolted_gray_concrete";
        String sandbag = "superbwarfare:sandbag";
        String pillar = "minecraft:polished_deepslate";
        String cap = "minecraft:polished_deepslate_slab";
        String light = "mcwlights:square_wall_lamp";
        for (int dx = -2; dx <= 2; dx++) {
            for (int dz = -2; dz <= 2; dz++) {
                list.add(new BlockPlacement(dx, -1, dz, footing, "minecraft:gray_concrete", ROLE_FRAME));
                boolean isCorner = (Math.abs(dx) == 2 && Math.abs(dz) == 2);
                boolean isFront = (dz == -2);
                boolean isSide = (Math.abs(dx) == 2 && dz < 2);
                boolean isRearWing = (dz == 2 && Math.abs(dx) == 2);
                if (isCorner) {
                    list.add(new BlockPlacement(dx, 0, dz, pillar, "minecraft:polished_deepslate", ROLE_FRAME));
                    list.add(new BlockPlacement(dx, 1, dz, cap, "minecraft:polished_deepslate_slab", ROLE_FRAME));
                    if (dz == -2) {
                        list.add(new BlockPlacement(dx, 2, dz, light, "minecraft:sea_lantern", ROLE_LIGHT));
                    }
                } else if (isFront) {
                    list.add(new BlockPlacement(dx, 0, dz, sandbag, "minecraft:deepslate_bricks", ROLE_BODY));
                    if (Math.abs(dx) == 1) {
                        list.add(new BlockPlacement(dx, 1, dz, cap, "minecraft:polished_deepslate_slab", ROLE_FRAME));
                    }
                } else if (isSide || isRearWing) {
                    list.add(new BlockPlacement(dx, 0, dz, sandbag, "minecraft:deepslate_bricks", ROLE_BODY));
                }
            }
        }
        return new WallPreset(
                "lv6_mg_nest",
                6,
                "roadside_mg_nest",
                "路邊沙包機槍巢",
                "無 Create 掩體・搭配 /bastion mg",
                "5×3×5",
                120L,
                list
        );
    }

    private static WallPreset buildRoadsideCheckpoint() {
        List<BlockPlacement> list = new ArrayList<>();
        String footing = "chipped:bolted_gray_concrete";
        String pillar = "superbwarfare:steel_block";
        String wall = "oritech:iron_plating_block";
        String cap = "minecraft:polished_deepslate_slab";
        String light = "mcwlights:white_ceiling_light";
        String glass = "ae2:quartz_glass";
        for (int dx = -4; dx <= 4; dx++) {
            for (int dz = -2; dz <= 2; dz++) {
                boolean isRoadClear = (Math.abs(dx) <= 2);
                if (!isRoadClear) {
                    list.add(new BlockPlacement(dx, -1, dz, footing, "minecraft:gray_concrete", ROLE_FRAME));
                    boolean isPillar = (Math.abs(dx) == 3 && Math.abs(dz) == 2) || (Math.abs(dx) == 4 && Math.abs(dz) == 2);
                    for (int dy = 0; dy <= 3; dy++) {
                        if (dx == -3 && dz == 0 && dy <= 1) {
                            list.add(new BlockPlacement(dx, dy, dz, "mcwdoors:metal_reinforced_door", "minecraft:iron_door", ROLE_ACCESS));
                        } else if (Math.abs(dx) == 3 && dy == 1 && Math.abs(dz) == 1) {
                            list.add(new BlockPlacement(dx, dy, dz, glass, "minecraft:tinted_glass", ROLE_ACCESS));
                        } else if (isPillar) {
                            list.add(new BlockPlacement(dx, dy, dz, pillar, "minecraft:polished_deepslate", ROLE_FRAME));
                        } else if (Math.abs(dx) == 4 || Math.abs(dz) == 2) {
                            list.add(new BlockPlacement(dx, dy, dz, wall, "minecraft:deepslate_bricks", ROLE_BODY));
                        }
                    }
                }
                if (Math.abs(dz) <= 1 || !isRoadClear) {
                    list.add(new BlockPlacement(dx, 4, dz, cap, "minecraft:polished_deepslate_slab", ROLE_FRAME));
                }
                if (dz == 0 && (dx == -2 || dx == 0 || dx == 2)) {
                    list.add(new BlockPlacement(dx, 3, dz, light, "minecraft:sea_lantern", ROLE_LIGHT));
                }
            }
        }
        return new WallPreset(
                "lv6_checkpoint",
                6,
                "roadside_checkpoint",
                "雙車道哨卡檢查站",
                "5格車道淨空・裝甲哨亭頂棚",
                "9×5×5",
                240L,
                list
        );
    }

    public static List<WallPreset> getAll() {
        return Collections.unmodifiableList(ALL_PRESETS);
    }

    public static List<WallPreset> getByTier(int tier) {
        List<WallPreset> res = new ArrayList<>();
        for (int i = 0; i < ALL_PRESETS.size(); i++) {
            WallPreset p = ALL_PRESETS.get(i);
            if (p.tier == tier) res.add(p);
        }
        return res;
    }

    public static WallPreset getById(String id) {
        return id == null ? null : BY_ID.get(id);
    }

    public static Rotation rotationFromSteps(int rotSteps) {
        return switch (rotSteps & 3) {
            case 1 -> Rotation.CLOCKWISE_90;
            case 2 -> Rotation.CLOCKWISE_180;
            case 3 -> Rotation.COUNTERCLOCKWISE_90;
            default -> Rotation.NONE;
        };
    }

    public static String facingLabel(int rotSteps) {
        return switch (rotSteps & 3) {
            case 1 -> "向西 (90°)";
            case 2 -> "向北 (180°)";
            case 3 -> "向東 (270°)";
            default -> "向南 (0°)";
        };
    }

    public static String formatCoins(long copper) {
        long rem = Math.max(0L, copper);
        if (rem == 0L) return "0 銅";
        long diamond = rem / 10000L; rem %= 10000L;
        long emerald = rem / 1000L; rem %= 1000L;
        long gold = rem / 100L; rem %= 100L;
        long iron = rem / 10L; rem %= 10L;
        StringBuilder sb = new StringBuilder();
        if (diamond > 0) sb.append(diamond).append(" 鑽");
        if (emerald > 0) appendPart(sb, emerald + " 綠");
        if (gold > 0) appendPart(sb, gold + " 金");
        if (iron > 0) appendPart(sb, iron + " 鐵");
        if (rem > 0) appendPart(sb, rem + " 銅");
        return sb.toString();
    }

    private static void appendPart(StringBuilder sb, String part) {
        if (sb.length() > 0) sb.append(' ');
        sb.append(part);
    }

    private static final Set<String> PROTECTED_ENTITY_TAGS = Set.of(
            "sb_officer_npc",
            "sb_base_guard",
            "sb_hired_guard",
            "sb_lane_friendly",
            "sb_support_mech"
    );

    private static volatile boolean clientHasCore = false;
    private static volatile int clientCoreX = 0;
    private static volatile int clientCoreZ = 0;
    private static volatile int clientBaseHalf = 30;

    public static void setClientMainBaseBounds(boolean hasCore, int cx, int cz, int baseHalf) {
        clientHasCore = hasCore;
        clientCoreX = cx;
        clientCoreZ = cz;
        clientBaseHalf = Math.max(26, baseHalf);
    }

    public static boolean isProtectedBlockState(BlockState st) {
        if (st == null || st.isAir()) return false;
        String id = BuiltInRegistries.BLOCK.getKey(st.getBlock()).toString();
        return "minecraft:bedrock".equals(id)
                || "minecraft:beacon".equals(id)
                || "oritech:machine_core_7".equals(id);
    }

    public static boolean overlapsProtected(Level level, BlockPos origin, WallPreset preset, int rotSteps) {
        if (level == null || origin == null || preset == null) return true;
        List<BlockPlacement> rotBlocks = preset.getRotatedBlocks(rotSteps);
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        for (int i = 0; i < rotBlocks.size(); i++) {
            BlockPlacement b = rotBlocks.get(i);
            int bx = origin.getX() + b.dx;
            int bz = origin.getZ() + b.dz;
            if (level.isClientSide() && clientHasCore
                    && Math.abs(bx - clientCoreX) <= clientBaseHalf
                    && Math.abs(bz - clientCoreZ) <= clientBaseHalf) {
                return true;
            }
            mpos.set(bx, origin.getY() + b.dy, bz);
            if (isProtectedBlockState(level.getBlockState(mpos))) {
                return true;
            }
        }
        return false;
    }

    public static boolean isProtectedEntity(LivingEntity ent) {
        if (ent == null || !ent.isAlive()) return false;
        if (ent instanceof AbstractVillager) return true;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(ent.getType());
        if (key != null) {
            String ns = key.getNamespace();
            if ("easy_npc".equals(ns)) {
                return true;
            }
        }
        for (String tag : PROTECTED_ENTITY_TAGS) {
            if (ent.getTags().contains(tag)) {
                return true;
            }
        }
        return false;
    }

    public static boolean overlapsProtectedEntities(Level level, BlockPos origin, WallPreset preset, int rotSteps) {
        if (level == null || origin == null || preset == null) return false;
        return overlapsProtectedEntities(level, origin, preset.getRotatedBlocks(rotSteps));
    }

    public static boolean overlapsProtectedEntities(Level level, BlockPos origin, List<BlockPlacement> rotBlocks) {
        if (level == null || origin == null || rotBlocks == null || rotBlocks.isEmpty()) return false;
        int minX = Integer.MAX_VALUE, minY = Integer.MAX_VALUE, minZ = Integer.MAX_VALUE;
        int maxX = Integer.MIN_VALUE, maxY = Integer.MIN_VALUE, maxZ = Integer.MIN_VALUE;
        for (int i = 0; i < rotBlocks.size(); i++) {
            BlockPlacement b = rotBlocks.get(i);
            int bx = origin.getX() + b.dx;
            int by = origin.getY() + b.dy;
            int bz = origin.getZ() + b.dz;
            if (bx < minX) minX = bx;
            if (by < minY) minY = by;
            if (bz < minZ) minZ = bz;
            if (bx > maxX) maxX = bx;
            if (by > maxY) maxY = by;
            if (bz > maxZ) maxZ = bz;
        }
        AABB scanBox = new AABB(minX, minY, minZ, maxX + 1.0, maxY + 1.0, maxZ + 1.0).inflate(1.0);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, scanBox, StarfallWallPresets::isProtectedEntity);
        if (ents.isEmpty()) return false;
        for (int e = 0; e < ents.size(); e++) {
            AABB entBox = ents.get(e).getBoundingBox().inflate(0.20);
            for (int i = 0; i < rotBlocks.size(); i++) {
                BlockPlacement b = rotBlocks.get(i);
                double bx = origin.getX() + b.dx;
                double by = origin.getY() + b.dy;
                double bz = origin.getZ() + b.dz;
                if (entBox.intersects(bx, by, bz, bx + 1.0, by + 1.0, bz + 1.0)) {
                    return true;
                }
            }
        }
        return false;
    }

    public static boolean overlapsProtectedEntitiesPositions(Level level, List<BlockPos> worldPositions) {
        if (level == null || worldPositions == null || worldPositions.isEmpty()) return false;
        int minX = Integer.MAX_VALUE, minY = Integer.MAX_VALUE, minZ = Integer.MAX_VALUE;
        int maxX = Integer.MIN_VALUE, maxY = Integer.MIN_VALUE, maxZ = Integer.MIN_VALUE;
        for (int i = 0; i < worldPositions.size(); i++) {
            BlockPos p = worldPositions.get(i);
            int bx = p.getX(), by = p.getY(), bz = p.getZ();
            if (bx < minX) minX = bx;
            if (by < minY) minY = by;
            if (bz < minZ) minZ = bz;
            if (bx > maxX) maxX = bx;
            if (by > maxY) maxY = by;
            if (bz > maxZ) maxZ = bz;
        }
        AABB scanBox = new AABB(minX, minY, minZ, maxX + 1.0, maxY + 1.0, maxZ + 1.0).inflate(1.0);
        List<LivingEntity> ents = level.getEntitiesOfClass(LivingEntity.class, scanBox, StarfallWallPresets::isProtectedEntity);
        if (ents.isEmpty()) return false;
        for (int e = 0; e < ents.size(); e++) {
            AABB entBox = ents.get(e).getBoundingBox().inflate(0.20);
            for (int i = 0; i < worldPositions.size(); i++) {
                BlockPos p = worldPositions.get(i);
                double bx = p.getX(), by = p.getY(), bz = p.getZ();
                if (entBox.intersects(bx, by, bz, bx + 1.0, by + 1.0, bz + 1.0)) {
                    return true;
                }
            }
        }
        return false;
    }

    public static CompoundTag getKubeJsPersistentData(MinecraftServer server) {
        if (server == null) return null;
        try {
            Method m = server.getClass().getMethod("kjs$getPersistentData");
            Object res = m.invoke(server);
            if (res instanceof CompoundTag tag) {
                return tag;
            }
        } catch (Throwable ignored) {
        }
        return null;
    }

    public static List<int[]> readOutpostCenters(CompoundTag pdata) {
        List<int[]> out = new ArrayList<>();
        if (pdata == null) return out;
        String rawTopo = pdata.getString("sb_wf_topology_json");
        if (rawTopo != null && !rawTopo.isEmpty()) {
            try {
                com.google.gson.JsonObject topo = com.google.gson.JsonParser.parseString(rawTopo).getAsJsonObject();
                if (topo != null && topo.has("nodes") && topo.get("nodes").isJsonArray()) {
                    for (com.google.gson.JsonElement el : topo.getAsJsonArray("nodes")) {
                        if (el == null || !el.isJsonObject()) continue;
                        com.google.gson.JsonObject nd = el.getAsJsonObject();
                        int idx = nd.has("idx") ? nd.get("idx").getAsInt() : -1;
                        String owner = "";
                        if (idx >= 0 && pdata.contains("sb_wf_owner_" + idx)) {
                            owner = pdata.getString("sb_wf_owner_" + idx);
                        } else if (nd.has("owner")) {
                            owner = nd.get("owner").getAsString();
                        } else if (nd.has("defOwner")) {
                            owner = nd.get("defOwner").getAsString();
                        }
                        if (!"friendly".equalsIgnoreCase(owner) && !"player".equalsIgnoreCase(owner)) {
                            continue;
                        }
                        int ox = (idx >= 0 && pdata.contains("sb_wf_x_" + idx)) ? pdata.getInt("sb_wf_x_" + idx)
                                : (nd.has("x") ? nd.get("x").getAsInt() : 0);
                        int oy = (idx >= 0 && pdata.contains("sb_wf_y_" + idx)) ? pdata.getInt("sb_wf_y_" + idx)
                                : (nd.has("y") ? nd.get("y").getAsInt() : 64);
                        int oz = (idx >= 0 && pdata.contains("sb_wf_z_" + idx)) ? pdata.getInt("sb_wf_z_" + idx)
                                : (nd.has("z") ? nd.get("z").getAsInt() : 0);
                        out.add(new int[] { ox, oy, oz });
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return out;
    }

    public static List<int[]> readMineCenters(CompoundTag pdata) {
        return collectMiningRigCenters(pdata);
    }

    public static boolean isInsideSubterraneanRadarPoi(CompoundTag pdata, int bx, int bz) {
        if (pdata == null) return false;
        String radarJson = pdata.getString("sb_flank_poi_radar_json");
        if (radarJson != null && !radarJson.isEmpty()) {
            try {
                com.google.gson.JsonElement el = com.google.gson.JsonParser.parseString(radarJson);
                if (el != null && el.isJsonObject()) {
                    com.google.gson.JsonObject o = el.getAsJsonObject();
                    if (o.has("minX") && o.has("maxX") && o.has("minZ") && o.has("maxZ")) {
                        if (bx >= o.get("minX").getAsInt() && bx <= o.get("maxX").getAsInt()
                                && bz >= o.get("minZ").getAsInt() && bz <= o.get("maxZ").getAsInt()) {
                            return true;
                        }
                    } else if (o.has("x") && o.has("z")) {
                        int rad = o.has("radius") ? Math.max(8, o.get("radius").getAsInt()) : 16;
                        if (Math.abs(bx - o.get("x").getAsInt()) <= rad && Math.abs(bz - o.get("z").getAsInt()) <= rad) {
                            return true;
                        }
                    }
                } else if (el != null && el.isJsonArray()) {
                    com.google.gson.JsonArray arr = el.getAsJsonArray();
                    if (arr.size() >= 6) {
                        int minX = arr.get(0).getAsInt();
                        int minZ = arr.get(2).getAsInt();
                        int maxX = arr.get(3).getAsInt();
                        int maxZ = arr.get(5).getAsInt();
                        if (bx >= minX && bx <= maxX && bz >= minZ && bz <= maxZ) {
                            return true;
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        if (pdata.contains("sb_flank_poi_x_subterranean_radar_lab") && pdata.contains("sb_flank_poi_z_subterranean_radar_lab")) {
            int px = pdata.getInt("sb_flank_poi_x_subterranean_radar_lab");
            int pz = pdata.getInt("sb_flank_poi_z_subterranean_radar_lab");
            if (Math.abs(bx - px) <= 16 && Math.abs(bz - pz) <= 16) {
                return true;
            }
        }
        return false;
    }

    private static List<int[]> collectMiningRigCenters(CompoundTag pdata) {
        List<int[]> rigs = new ArrayList<>();
        if (pdata == null) return rigs;
        for (String key : pdata.getAllKeys()) {
            if (!key.startsWith("sb_rig_lv_")) continue;
            if (pdata.getInt(key) <= 0) continue;
            String id = key.substring("sb_rig_lv_".length());
            if (!pdata.contains("sb_rig_x_" + id) || !pdata.contains("sb_rig_y_" + id) || !pdata.contains("sb_rig_z_" + id)) {
                continue;
            }
            rigs.add(new int[] {
                    pdata.getInt("sb_rig_x_" + id),
                    pdata.getInt("sb_rig_y_" + id),
                    pdata.getInt("sb_rig_z_" + id)
            });
        }
        return rigs;
    }

    private static List<int[]> collectOutpostCores(CompoundTag pdata) {
        List<int[]> out = new ArrayList<>();
        if (pdata == null) return out;
        if (pdata.contains("sb_wf_coords_json")) {
            try {
                String raw = pdata.getString("sb_wf_coords_json");
                if (raw != null && !raw.isEmpty()) {
                    for (String part : raw.split(";")) {
                        String[] nums = part.trim().split(",");
                        if (nums.length >= 3) {
                            out.add(new int[] {
                                    Integer.parseInt(nums[0].trim()),
                                    Integer.parseInt(nums[1].trim()),
                                    Integer.parseInt(nums[2].trim())
                            });
                        }
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return out;
    }

    private static List<int[]> collectCbcTurretMounts(CompoundTag pdata) {
        List<int[]> out = new ArrayList<>();
        if (pdata == null || !pdata.contains("sb_cbc_turrets_json")) return out;
        try {
            String raw = pdata.getString("sb_cbc_turrets_json");
            if (raw == null || raw.isEmpty() || "[]".equals(raw)) return out;
            var el = com.google.gson.JsonParser.parseString(raw);
            if (!el.isJsonArray()) return out;
            for (var item : el.getAsJsonArray()) {
                if (!item.isJsonObject()) continue;
                var obj = item.getAsJsonObject();
                if (obj.has("alive") && !obj.get("alive").getAsBoolean()) continue;
                if (obj.has("mx") && obj.has("my") && obj.has("mz")) {
                    out.add(new int[] {
                            obj.get("mx").getAsInt(),
                            obj.get("my").getAsInt(),
                            obj.get("mz").getAsInt()
                    });
                }
            }
        } catch (Throwable ignored) {
        }
        return out;
    }

    public static int getWallRadiusForLevel(int wlv) {
        return switch (wlv) {
            case 3 -> 36;
            case 4 -> 48;
            case 5 -> 60;
            default -> 26;
        };
    }

    private static String checkProtectedBlockAgainstPdata(
            CompoundTag pdata, List<int[]> rigs, List<int[]> outposts, List<int[]> cbcTurrets,
            boolean hasCore, int cx, int cy, int cz, int wallRadius,
            boolean hasVault, int vx, int vy, int vz,
            boolean hasPower, int px, int py, int pz,
            boolean hasCitadel, int citX, int citY, int citZ,
            int bx, int by, int bz) {
        for (int t = 0; t < cbcTurrets.size(); t++) {
            int[] tc = cbcTurrets.get(t);
            if (Math.abs(bx - tc[0]) <= 3 && Math.abs(bz - tc[2]) <= 3 && by >= (tc[1] - 2) && by <= (tc[1] + 5)) {
                return "系統防空／反裝甲砲塔陣地";
            }
        }
        if (hasCore) {
            if ((Math.abs(bx - cx) <= 1 && Math.abs(bz - cz) <= 1 && by >= (cy - 2) && by <= (cy + 3))
                    || (bx == cx && bz == cz && by >= cy)) {
                return "星殞核心與信標光束";
            }
            // Protect the 4 base gates + Lv4+ south hangar doorway
            boolean atNorthSouthGate = (Math.abs(bz - (cz - wallRadius)) <= 1 || Math.abs(bz - (cz + wallRadius)) <= 1)
                    && Math.abs(bx - cx) <= 2 && by >= (cy - 1) && by <= (cy + 4);
            boolean atEastWestGate = (Math.abs(bx - (cx - wallRadius)) <= 1 || Math.abs(bx - (cx + wallRadius)) <= 1)
                    && Math.abs(bz - cz) <= 2 && by >= (cy - 1) && by <= (cy + 4);
            boolean atHangarDoor = Math.abs(bz - (cz + wallRadius)) <= 1
                    && bx >= (cx + 11) && bx <= (cx + 17) && by >= (cy - 1) && by <= (cy + 6);
            if (atNorthSouthGate || atEastWestGate || atHangarDoor) {
                return "基地城門與停機坪機庫門";
            }
            int baseHalf = wallRadius + 4;
            if (Math.abs(bx - cx) <= baseHalf && Math.abs(bz - cz) <= baseHalf) {
                return "主基地防線內（禁止蓋快速建築，請至基地外圍或前哨站建構）";
            }
        }
        if (hasVault) {
            if (Math.abs(bx - vx) <= 2 && Math.abs(bz - vz) <= 2 && by >= (vy - 1) && by <= (vy + 4)) {
                return "基地團隊金庫";
            }
        }
        if (hasPower) {
            if (Math.abs(bx - px) <= 2 && Math.abs(bz - pz) <= 2 && by >= (py - 1) && by <= (py + 3)) {
                return "基地電網發電站";
            }
        }
        for (int r = 0; r < rigs.size(); r++) {
            int[] rc = rigs.get(r);
            if (Math.abs(bx - rc[0]) <= 1 && Math.abs(bz - rc[2]) <= 1 && by >= (rc[1] - 1) && by <= (rc[1] + 3)) {
                return "露天自動挖礦機";
            }
        }
        for (int o = 0; o < outposts.size(); o++) {
            int[] oc = outposts.get(o);
            if (Math.abs(bx - oc[0]) <= 2 && Math.abs(bz - oc[2]) <= 2 && by >= (oc[1] - 1) && by <= (oc[1] + 5)) {
                return "戰線前哨據點核心";
            }
        }
        if (hasCitadel) {
            if (Math.abs(bx - citX) <= 26 && Math.abs(bz - citZ) <= 26 && by >= (citY - 2) && by <= (citY + 18)) {
                return "敵方異變主堡核心／護盾與砲塔區";
            }
        }
        return null;
    }

    public static String findProtectedStructureReason(ServerLevel level, BlockPos origin, List<BlockPlacement> rotBlocks) {
        if (level == null || origin == null || rotBlocks == null || rotBlocks.isEmpty()) return null;
        CompoundTag pdata = getKubeJsPersistentData(level.getServer());
        if (pdata == null) return null;
        boolean hasCore = pdata.contains("sb_core_x");
        int cx = hasCore ? pdata.getInt("sb_core_x") : 0;
        int cy = hasCore ? pdata.getInt("sb_core_y") : 0;
        int cz = hasCore ? pdata.getInt("sb_core_z") : 0;
        int wallRadius = getWallRadiusForLevel(pdata.getInt("sb_wall_lv"));
        boolean hasVault = pdata.getBoolean("sb_vault_built");
        int vx = hasVault ? pdata.getInt("sb_vault_x") : 0;
        int vy = hasVault ? pdata.getInt("sb_vault_y") : 0;
        int vz = hasVault ? pdata.getInt("sb_vault_z") : 0;
        boolean hasPower = pdata.getInt("sb_power_lv") > 0 && pdata.getInt("sb_power_built_lv") > 0;
        int px = hasPower ? pdata.getInt("sb_power_x") : 0;
        int py = hasPower ? pdata.getInt("sb_power_y") : 0;
        int pz = hasPower ? pdata.getInt("sb_power_z") : 0;
        boolean hasCitadel = pdata.getBoolean("sb_citadel_built") && pdata.getBoolean("sb_citadel_alive");
        int citX = hasCitadel ? pdata.getInt("sb_citadel_x") : 0;
        int citY = hasCitadel ? pdata.getInt("sb_citadel_y") : 0;
        int citZ = hasCitadel ? pdata.getInt("sb_citadel_z") : 0;
        List<int[]> rigs = collectMiningRigCenters(pdata);
        List<int[]> outposts = collectOutpostCores(pdata);
        List<int[]> cbcTurrets = collectCbcTurretMounts(pdata);
        for (int i = 0; i < rotBlocks.size(); i++) {
            BlockPlacement b = rotBlocks.get(i);
            String reason = checkProtectedBlockAgainstPdata(
                    pdata, rigs, outposts, cbcTurrets,
                    hasCore, cx, cy, cz, wallRadius,
                    hasVault, vx, vy, vz,
                    hasPower, px, py, pz,
                    hasCitadel, citX, citY, citZ,
                    origin.getX() + b.dx, origin.getY() + b.dy, origin.getZ() + b.dz
            );
            if (reason != null) return reason;
        }
        return null;
    }

    public static String findProtectedStructureReasonPositions(ServerLevel level, List<BlockPos> worldPositions) {
        if (level == null || worldPositions == null || worldPositions.isEmpty()) return null;
        CompoundTag pdata = getKubeJsPersistentData(level.getServer());
        if (pdata == null) return null;
        boolean hasCore = pdata.contains("sb_core_x");
        int cx = hasCore ? pdata.getInt("sb_core_x") : 0;
        int cy = hasCore ? pdata.getInt("sb_core_y") : 0;
        int cz = hasCore ? pdata.getInt("sb_core_z") : 0;
        int wallRadius = getWallRadiusForLevel(pdata.getInt("sb_wall_lv"));
        boolean hasVault = pdata.getBoolean("sb_vault_built");
        int vx = hasVault ? pdata.getInt("sb_vault_x") : 0;
        int vy = hasVault ? pdata.getInt("sb_vault_y") : 0;
        int vz = hasVault ? pdata.getInt("sb_vault_z") : 0;
        boolean hasPower = pdata.getInt("sb_power_lv") > 0 && pdata.getInt("sb_power_built_lv") > 0;
        int px = hasPower ? pdata.getInt("sb_power_x") : 0;
        int py = hasPower ? pdata.getInt("sb_power_y") : 0;
        int pz = hasPower ? pdata.getInt("sb_power_z") : 0;
        boolean hasCitadel = pdata.getBoolean("sb_citadel_built") && pdata.getBoolean("sb_citadel_alive");
        int citX = hasCitadel ? pdata.getInt("sb_citadel_x") : 0;
        int citY = hasCitadel ? pdata.getInt("sb_citadel_y") : 0;
        int citZ = hasCitadel ? pdata.getInt("sb_citadel_z") : 0;
        List<int[]> rigs = collectMiningRigCenters(pdata);
        List<int[]> outposts = collectOutpostCores(pdata);
        List<int[]> cbcTurrets = collectCbcTurretMounts(pdata);
        for (int i = 0; i < worldPositions.size(); i++) {
            BlockPos p = worldPositions.get(i);
            String reason = checkProtectedBlockAgainstPdata(
                    pdata, rigs, outposts, cbcTurrets,
                    hasCore, cx, cy, cz, wallRadius,
                    hasVault, vx, vy, vz,
                    hasPower, px, py, pz,
                    hasCitadel, citX, citY, citZ,
                    p.getX(), p.getY(), p.getZ()
            );
            if (reason != null) return reason;
        }
        return null;
    }

    private static boolean isSurfaceIgnored(String id) {
        if (id == null) return true;
        return "minecraft:air".equals(id)
                || "minecraft:cave_air".equals(id)
                || "minecraft:void_air".equals(id)
                || id.contains("leaves")
                || id.contains("log")
                || id.contains("wood")
                || id.contains("sapling")
                || (id.contains("grass") && !"minecraft:grass_block".equals(id))
                || id.contains("fern")
                || id.contains("flower")
                || id.contains("vine")
                || "minecraft:snow".equals(id)
                || "minecraft:dandelion".equals(id)
                || "minecraft:poppy".equals(id);
    }

    public static int findSurfaceY(ServerLevel level, int x, int z) {
        if (level == null) return 64;
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        MinecraftServer srv = level.getServer();
        for (int y = 200; y >= 48; y--) {
            mpos.set(x, y, z);
            BlockState st = level.getBlockState(mpos);
            if (st == null || st.isAir()) continue;
            String id = BuiltInRegistries.BLOCK.getKey(st.getBlock()).toString();
            if (isSurfaceIgnored(id)) continue;
            if (srv != null && StarfallPlayerBlocksSavedData.isPlayerPlaced(srv, x, y, z)) continue;
            return y + 1;
        }
        return 64;
    }

    public static int computeAlloyCost(WallPreset preset) {
        return preset == null ? 2 : preset.getAlloyCost();
    }

    public static boolean isInsideBaseOrOutpost(CompoundTag pdata, int bx, int bz) {
        if (pdata == null) return false;
        if (pdata.contains("sb_core_x")) {
            int cx = pdata.getInt("sb_core_x");
            int cz = pdata.getInt("sb_core_z");
            int wallRadius = getWallRadiusForLevel(pdata.getInt("sb_wall_lv"));
            if (Math.abs(bx - cx) <= (wallRadius + 4) && Math.abs(bz - cz) <= (wallRadius + 4)) {
                return true;
            }
        }
        List<int[]> outposts = readOutpostCenters(pdata);
        for (int i = 0; i < outposts.size(); i++) {
            int[] oc = outposts.get(i);
            int dx = bx - oc[0];
            int dz = bz - oc[2];
            if ((dx * dx + dz * dz) <= (24 * 24)) {
                return true;
            }
        }
        return false;
    }

    public static boolean violatesSkyBridgeLimit(ServerLevel level, BlockPos origin, List<BlockPlacement> rotBlocks) {
        if (level == null || origin == null || rotBlocks == null || rotBlocks.isEmpty()) return false;
        CompoundTag pdata = getKubeJsPersistentData(level.getServer());
        Map<Long, Integer> surfaceCache = new HashMap<>();
        int maxSurfY = Integer.MIN_VALUE;
        boolean hasExternalBlock = false;
        for (int i = 0; i < rotBlocks.size(); i++) {
            BlockPlacement b = rotBlocks.get(i);
            int bx = origin.getX() + b.dx;
            int bz = origin.getZ() + b.dz;
            if (isInsideBaseOrOutpost(pdata, bx, bz)) continue;
            hasExternalBlock = true;
            long key = (((long) bx) << 32) | (bz & 0xFFFFFFFFL);
            Integer cached = surfaceCache.get(key);
            int surfY = (cached != null) ? cached : findSurfaceY(level, bx, bz);
            if (cached == null) {
                surfaceCache.put(key, surfY);
            }
            if (surfY > maxSurfY) {
                maxSurfY = surfY;
            }
        }
        if (!hasExternalBlock) return false;
        return origin.getY() >= maxSurfY + 8;
    }

    public static boolean violatesSkyBridgeLimitPositions(ServerLevel level, List<BlockPos> worldPositions) {
        if (level == null || worldPositions == null || worldPositions.isEmpty()) return false;
        CompoundTag pdata = getKubeJsPersistentData(level.getServer());
        Map<Long, Integer> surfaceCache = new HashMap<>();
        int minBaseY = Integer.MAX_VALUE;
        int maxSurfY = Integer.MIN_VALUE;
        boolean hasExternalBlock = false;
        for (int i = 0; i < worldPositions.size(); i++) {
            BlockPos p = worldPositions.get(i);
            int bx = p.getX(), by = p.getY(), bz = p.getZ();
            if (isInsideBaseOrOutpost(pdata, bx, bz)) continue;
            hasExternalBlock = true;
            if (by < minBaseY) minBaseY = by;
            long key = (((long) bx) << 32) | (bz & 0xFFFFFFFFL);
            Integer cached = surfaceCache.get(key);
            int surfY = (cached != null) ? cached : findSurfaceY(level, bx, bz);
            if (cached == null) {
                surfaceCache.put(key, surfY);
            }
            if (surfY > maxSurfY) {
                maxSurfY = surfY;
            }
        }
        if (!hasExternalBlock) return false;
        return minBaseY >= maxSurfY + 8;
    }

    public static BlockState resolveBlockState(String preferredId, String fallbackId, Rotation rot, boolean isUpperHalf, int doorIndex) {
        Block blk = null;
        if (preferredId != null) {
            ResourceLocation rl = ResourceLocation.tryParse(preferredId);
            if (rl != null && BuiltInRegistries.BLOCK.containsKey(rl)) {
                blk = BuiltInRegistries.BLOCK.get(rl);
            }
        }
        if ((blk == null || blk == Blocks.AIR) && fallbackId != null) {
            ResourceLocation fl = ResourceLocation.tryParse(fallbackId);
            if (fl != null && BuiltInRegistries.BLOCK.containsKey(fl)) {
                blk = BuiltInRegistries.BLOCK.get(fl);
            }
        }
        if (blk == null || blk == Blocks.AIR) {
            blk = Blocks.POLISHED_DEEPSLATE;
        }
        BlockState st = blk.defaultBlockState();
        if (st.hasProperty(BlockStateProperties.HORIZONTAL_FACING)) {
            st = st.setValue(BlockStateProperties.HORIZONTAL_FACING, rot.rotate(Direction.SOUTH));
        } else if (st.hasProperty(DoorBlock.FACING)) {
            st = st.setValue(DoorBlock.FACING, rot.rotate(Direction.SOUTH));
        } else {
            st = st.rotate(rot);
        }
        if (st.hasProperty(BlockStateProperties.DOUBLE_BLOCK_HALF)) {
            st = st.setValue(BlockStateProperties.DOUBLE_BLOCK_HALF, isUpperHalf ? DoubleBlockHalf.UPPER : DoubleBlockHalf.LOWER);
        }
        if (st.hasProperty(DoorBlock.HINGE)) {
            st = st.setValue(DoorBlock.HINGE, (doorIndex >= 1) ? DoorHingeSide.RIGHT : DoorHingeSide.LEFT);
        }
        return st;
    }

    public static boolean isPresetAlreadyBuilt(ServerLevel level, BlockPos origin, WallPreset preset, int rotSteps) {
        if (level == null || origin == null || preset == null) return false;
        List<BlockPlacement> rotBlocks = preset.getRotatedBlocks(rotSteps);
        if (rotBlocks.isEmpty()) return false;
        Rotation rot = rotationFromSteps(rotSteps);
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        long total = 0L;
        long matching = 0L;
        for (int i = 0; i < rotBlocks.size(); i++) {
            BlockPlacement b = rotBlocks.get(i);
            mpos.set(origin.getX() + b.dx, origin.getY() + b.dy, origin.getZ() + b.dz);
            boolean isUpperDoor = (b.role == ROLE_ACCESS && b.dy == 1);
            int doorIdx = (b.dx + b.dz);
            BlockState targetSt = resolveBlockState(b.blockId, b.fallbackId, rot, isUpperDoor, doorIdx);
            total++;
            if (level.getBlockState(mpos).getBlock() == targetSt.getBlock()) {
                matching++;
            }
        }
        return total > 0L && (matching * 100L >= total * 90L);
    }

    public static boolean placeOnServer(ServerLevel level, ServerPlayer player, String presetId, BlockPos origin, int rotSteps) {
        if (level == null || player == null || !player.isAlive() || player.isSpectator()) return false;
        if (!Level.OVERWORLD.equals(level.dimension())) {
            player.displayClientMessage(Component.literal("§c[全息建牆] 僅限於主世界使用！"), true);
            return false;
        }
        WallPreset preset = getById(presetId);
        if (preset == null) {
            player.displayClientMessage(Component.literal("§c[全息建牆] 找不到藍圖預設：" + presetId), true);
            return false;
        }
        double distSq = player.blockPosition().distSqr(origin);
        if (distSq > (36.0 * 36.0)) {
            player.displayClientMessage(Component.literal("§c[全息建牆] 目標距離過遠（上限 36 格）！"), true);
            return false;
        }
        List<BlockPlacement> rotBlocks = preset.getRotatedBlocks(rotSteps);
        if (overlapsProtected(level, origin, preset, rotSteps)) {
            player.displayClientMessage(Component.literal("§c[全息建牆] 重疊基地核心烽火台或基岩，已取消建造！"), true);
            return false;
        }
        if (overlapsProtectedEntities(level, origin, rotBlocks)) {
            player.displayClientMessage(Component.literal("§c[全息建牆] 範圍內有友軍衛隊或基地軍官 NPC，已取消建造！"), true);
            return false;
        }
        String structReason = findProtectedStructureReason(level, origin, rotBlocks);
        if (structReason != null) {
            player.displayClientMessage(Component.literal("§c[全息建牆] 範圍重疊受保護設施（" + structReason + "），已取消建造！"), true);
            return false;
        }
        if (violatesSkyBridgeLimit(level, origin, rotBlocks)) {
            player.displayClientMessage(Component.literal("§c[全息建牆] 基地外高空超過當地地表 8 格禁止建造防線（防空禁建）！"), true);
            return false;
        }

        String dedupeKey = player.getUUID() + ":" + presetId + ":" + origin.asLong() + ":" + (rotSteps & 3);
        long nowTick = level.getGameTime();
        Long prevTick = RECENT_PRESET_PLACEMENTS.get(dedupeKey);
        if (prevTick != null && (nowTick - prevTick) < 20L) {
            player.displayClientMessage(Component.literal("§e[全息建牆] 剛於此位置建造過相同結構，已阻擋重複扣款！"), true);
            return false;
        }
        if (isPresetAlreadyBuilt(level, origin, preset, rotSteps)) {
            player.displayClientMessage(Component.literal("§e[全息建牆] 該位置已有相同建築結構，已自動阻擋重複扣款！"), true);
            return false;
        }

        if (!StarfallStructurizeBridge.chargePlayerCopper(player, preset.copperCost)) {
            long held = StarfallStructurizeBridge.queryPlayerCopper(player);
            player.displayClientMessage(Component.literal(
                    "§c[全息建牆] 資金不足！需要 §e" + formatCoins(preset.copperCost) + "§c，目前持有 §7" + formatCoins(held)), true);
            return false;
        }
        if (RECENT_PRESET_PLACEMENTS.size() > 256) {
            RECENT_PRESET_PLACEMENTS.clear();
        }
        RECENT_PRESET_PLACEMENTS.put(dedupeKey, nowTick);

        Rotation rot = rotationFromSteps(rotSteps);
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        if ("tower_5".equals(preset.archetype)) {
            for (int ix = -1; ix <= 1; ix++) {
                for (int iz = -1; iz <= 1; iz++) {
                    for (int iy = 0; iy <= 2; iy++) {
                        mpos.set(origin.getX() + ix, origin.getY() + iy, origin.getZ() + iz);
                        BlockState curSt = level.getBlockState(mpos);
                        if (!curSt.isAir() && !isProtectedBlockState(curSt)) {
                            level.setBlock(mpos, Blocks.AIR.defaultBlockState(), 2 | 16);
                            StarfallPlayerBlocksSavedData.unmarkPlaced(level, mpos);
                        }
                    }
                }
            }
        }
        for (int i = 0; i < rotBlocks.size(); i++) {
            BlockPlacement b = rotBlocks.get(i);
            mpos.set(origin.getX() + b.dx, origin.getY() + b.dy, origin.getZ() + b.dz);
            boolean isUpperDoor = (b.role == ROLE_ACCESS && b.dy == 1);
            int doorIdx = (b.dx + b.dz);
            BlockState st = resolveBlockState(b.blockId, b.fallbackId, rot, isUpperDoor, doorIdx);
            level.setBlock(mpos, st, 2 | 16);
            if (!st.isAir()) {
                StarfallPlayerBlocksSavedData.markPlaced(level, mpos);
            } else {
                StarfallPlayerBlocksSavedData.unmarkPlaced(level, mpos);
            }
        }

        level.playSound(null, origin, SoundEvents.ANVIL_PLACE, SoundSource.BLOCKS, 0.65F, 1.15F);
        player.displayClientMessage(Component.literal(
                "§a[已建造 " + preset.title + "] §f扣除 §e" + formatCoins(preset.copperCost) + " §7| §b可繼續右鍵連續鋪設"), true);
        return true;
    }
}
