package com.starfall.bridge;

import io.github.lightman314.lightmanscurrency.api.capability.money.IMoneyHandler;
import io.github.lightman314.lightmanscurrency.api.money.MoneyAPI;
import io.github.lightman314.lightmanscurrency.api.money.value.MoneyValue;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import net.minecraft.world.level.block.state.properties.DoorHingeSide;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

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

    static {
        TierStyle[] styles = new TierStyle[] {
                new TierStyle(1, "臨時沙包", 3,
                        "minecraft:polished_andesite", "superbwarfare:sandbag", "superbwarfare:sandbag",
                        "minecraft:polished_deepslate", "minecraft:stone_brick_slab", "minecraft:glass_pane", "minecraft:lantern",
                        "minecraft:oak_door", "minecraft:oak_door", null),
                new TierStyle(2, "Hesco 防爆", 4,
                        "minecraft:gray_concrete", "fcp:hesco_sand", "superbwarfare:sandbag",
                        "superbwarfare:steel_block", "minecraft:deepslate_brick_slab", "minecraft:tinted_glass", "minecraft:sea_lantern",
                        "minecraft:iron_door", "minecraft:iron_door", null),
                new TierStyle(3, "深板岩重牆", 4,
                        "minecraft:polished_deepslate", "minecraft:deepslate_bricks", "oritech:iron_plating_block",
                        "superbwarfare:steel_block", "superbwarfare:sandbag", "ae2:quartz_glass", "minecraft:sea_lantern",
                        "minecraft:iron_door", "minecraft:iron_door", "spikyspikes:iron_spike"),
                new TierStyle(4, "強化裝甲牆", 5,
                        "minecraft:polished_blackstone_bricks", "securitycraft:reinforced_deepslate_bricks", "oritech:iron_plating_block",
                        "superbwarfare:steel_block", "oritech:iron_plating_slab", "ae2:quartz_glass", "minecraft:sea_lantern",
                        "oritech:tech_door", "oritech:tech_door_hinge", "spikyspikes:iron_spike"),
                new TierStyle(5, "星核複合堡", 6,
                        "minecraft:obsidian", "securitycraft:reinforced_deepslate_bricks", "oritech:carbon_plating_block",
                        "superbwarfare:steel_block", "oritech:carbon_plating_slab", "ae2:quartz_vibrant_glass", "minecraft:sea_lantern",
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
                list.add(new BlockPlacement(dx, s.height, 0, s.light, "minecraft:lantern", ROLE_LIGHT));
            } else if ((Math.abs(dx) % 2) == 1) {
                list.add(new BlockPlacement(dx, s.height, 0, s.cap, "minecraft:deepslate_brick_slab", ROLE_FRAME));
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
                        list.add(new BlockPlacement(dx, s.height, dz, s.light, "minecraft:lantern", ROLE_LIGHT));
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
                            boolean isSlit = (dy == 1 && !isCorner);
                            String blk = isCorner ? s.pillar : (isSlit ? s.window : s.wallBody);
                            int role = isCorner ? ROLE_FRAME : (isSlit ? ROLE_ACCESS : ROLE_BODY);
                            list.add(new BlockPlacement(dx, dy, dz, blk, isSlit ? "minecraft:glass_pane" : "minecraft:deepslate_bricks", role));
                        }
                    }
                }

                // Elevated firing deck at deckY
                list.add(new BlockPlacement(dx, deckY, dz, isEdge ? s.pillar : s.footing, "minecraft:polished_deepslate", ROLE_FRAME));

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
            mpos.set(origin.getX() + b.dx, origin.getY() + b.dy, origin.getZ() + b.dz);
            if (isProtectedBlockState(level.getBlockState(mpos))) {
                return true;
            }
        }
        return false;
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
        if (overlapsProtected(level, origin, preset, rotSteps)) {
            player.displayClientMessage(Component.literal("§c[全息建牆] 重疊基地核心烽火台或基岩，已取消建造！"), true);
            return false;
        }

        if (!StarfallStructurizeBridge.chargePlayerCopper(player, preset.copperCost)) {
            long held = StarfallStructurizeBridge.queryPlayerCopper(player);
            player.displayClientMessage(Component.literal(
                    "§c[全息建牆] 資金不足！需要 §e" + formatCoins(preset.copperCost) + "§c，目前持有 §7" + formatCoins(held)), true);
            return false;
        }

        Rotation rot = rotationFromSteps(rotSteps);
        List<BlockPlacement> rotBlocks = preset.getRotatedBlocks(rotSteps);
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        for (int i = 0; i < rotBlocks.size(); i++) {
            BlockPlacement b = rotBlocks.get(i);
            mpos.set(origin.getX() + b.dx, origin.getY() + b.dy, origin.getZ() + b.dz);
            boolean isUpperDoor = (b.role == ROLE_ACCESS && b.dy == 1);
            int doorIdx = (b.dx + b.dz);
            BlockState st = resolveBlockState(b.blockId, b.fallbackId, rot, isUpperDoor, doorIdx);
            level.setBlock(mpos, st, 2 | 16);
            if (!st.isAir()) {
                StarfallPlayerBlocksSavedData.markPlaced(level.getServer(), mpos.getX(), mpos.getY(), mpos.getZ());
            } else {
                StarfallPlayerBlocksSavedData.unmarkPlaced(level.getServer(), mpos.getX(), mpos.getY(), mpos.getZ());
            }
        }

        level.playSound(null, origin, SoundEvents.ANVIL_PLACE, SoundSource.BLOCKS, 0.65F, 1.15F);
        player.displayClientMessage(Component.literal(
                "§a[已建造 " + preset.title + "] §f扣除 §e" + formatCoins(preset.copperCost) + " §7| §b可繼續右鍵連續鋪設"), true);
        return true;
    }
}
