package com.starfall.bridge;

import com.ldtteam.structurize.api.RotationMirror;
import com.ldtteam.structurize.api.Utils;
import com.ldtteam.structurize.blueprints.v1.Blueprint;
import com.ldtteam.structurize.management.Manager;
import com.ldtteam.structurize.operations.PlaceStructureOperation;
import com.ldtteam.structurize.placement.StructurePlacer;
import com.ldtteam.structurize.placement.structure.CreativeStructureHandler;
import com.ldtteam.structurize.placement.structure.IStructureHandler;
import com.ldtteam.structurize.storage.ISurvivalBlueprintHandler;
import com.ldtteam.structurize.storage.SurvivalBlueprintHandlers;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;

import java.util.List;

/**
 * Isolated Structurize survival blueprint handlers.
 * Kept outside the @Mod entrypoint class so dedicated servers avoid eager ClientLevel loading.
 */
public final class StarfallStructurizeHandlers {
    private static volatile String cachedCostLabel = "計算中...";
    private static final java.util.Map<String, Long> RECENT_BLUEPRINT_BUILDS = new java.util.concurrent.ConcurrentHashMap<>();

    private StarfallStructurizeHandlers() {
    }

    public static void registerAll() {
        SurvivalBlueprintHandlers.registerHandler(new CoinBuildHandler());
        SurvivalBlueprintHandlers.registerHandler(new CoinQuoteHandler());
    }

    private static final class CoinBuildHandler implements ISurvivalBlueprintHandler {
        @Override
        public String getId() {
            return "starfall_bastion_coin_build";
        }

        @Override
        public Component getDisplayName() {
            return Component.literal("§a扣款直接建造 (" + cachedCostLabel + ")");
        }

        @Override
        public boolean canHandle(Blueprint bp, ClientLevel level, Player player, BlockPos pos, RotationMirror rotMir) {
            if (bp == null) return false;
            cachedCostLabel = StarfallStructurizeBridge.calcCost(bp).label;
            return true;
        }

        @Override
        public void handle(Blueprint bp, String structurePackId, String blueprintPath, boolean clientPack,
                           Level level, Player player, BlockPos pos, RotationMirror rotMir) {
            if (bp == null || level == null || player == null || pos == null || level.isClientSide()) return;
            if (!player.isAlive() || player.isSpectator()) return;
            if (!Level.OVERWORLD.equals(level.dimension())) {
                player.displayClientMessage(Component.literal("§c[星殞工程隊] §f僅允許於主世界建造藍圖！"), false);
                return;
            }
            if (player.blockPosition().distSqr(pos) > (36.0 * 36.0)) {
                player.displayClientMessage(Component.literal("§c[星殞工程隊] §f目標距離過遠（上限 36 格），已取消建造！"), false);
                return;
            }
            if (clientPack) {
                player.displayClientMessage(Component.literal("§c[星殞工程隊] §f僅允許建造伺服器內建軍武／城防藍圖庫的建築！"), false);
                return;
            }
            if (StarfallStructurizeBridge.overlapsProtectedCoreOrBedrock(level, pos, bp, rotMir)) {
                player.displayClientMessage(Component.literal("§c[星殞工程隊] §f此藍圖範圍重疊星殞堡壘核心或基岩，已取消建造！"), false);
                return;
            }
            if (level instanceof ServerLevel sl) {
                List<BlockPos> worldPositions = StarfallStructurizeBridge.collectBlueprintWorldPositions(bp, pos, rotMir, sl);
                if (StarfallWallPresets.overlapsProtectedEntitiesPositions(sl, worldPositions)) {
                    player.displayClientMessage(Component.literal("§c[星殞工程隊] §f此藍圖範圍內有友軍衛隊或基地軍官 NPC，已取消建造！"), false);
                    return;
                }
                String structReason = StarfallWallPresets.findProtectedStructureReasonPositions(sl, worldPositions);
                if (structReason != null) {
                    player.displayClientMessage(Component.literal("§c[星殞工程隊] §f此藍圖範圍重疊受保護設施（" + structReason + "），已取消建造！"), false);
                    return;
                }
                if (StarfallWallPresets.violatesSkyBridgeLimitPositions(sl, worldPositions)) {
                    player.displayClientMessage(Component.literal("§c[星殞工程隊] §f基地外高空超過地表 18 格禁止透過藍圖空中搭橋（防空禁建）！"), false);
                    return;
                }
                String bKey = pos.asLong() + ":" + blueprintPath + ":" + (rotMir != null ? rotMir.name() : "NONE");
                long nowTick = sl.getGameTime();
                Long prevTick = RECENT_BLUEPRINT_BUILDS.get(bKey);
                if (prevTick != null && (nowTick - prevTick) < 200L) {
                    player.displayClientMessage(Component.literal("§e[星殞工程隊] §f該位置正在構築或剛完成相同藍圖，已自動阻擋重複扣款！"), false);
                    return;
                }
                if (StarfallStructurizeBridge.isBlueprintAlreadyBuilt(bp, pos, rotMir, sl)) {
                    player.displayClientMessage(Component.literal("§e[星殞工程隊] §f該位置已有相同建築結構，已自動阻擋重複扣款！"), false);
                    return;
                }
            }
            StarfallStructurizeBridge.CostQuote quote = StarfallStructurizeBridge.calcCost(bp);
            long heldCopper = StarfallStructurizeBridge.queryPlayerCopper(player);
            if (heldCopper < quote.copperCost) {
                player.displayClientMessage(Component.literal(
                        "§c[星殞工程隊] §f資金不足！建造此結構（" + quote.solidBlocks + " 方塊）需 §e" + quote.label
                                + "§f，目前持有 §7" + StarfallStructurizeBridge.formatCoins(heldCopper)), false);
                return;
            }
            if (!StarfallStructurizeBridge.chargePlayerCopper(player, quote.copperCost)) {
                player.displayClientMessage(Component.literal("§c[星殞工程隊] §f扣款失敗，請確認背包或錢包內的硬幣足夠。"), false);
                return;
            }
            if (level instanceof ServerLevel slRec) {
                String bKeyRec = pos.asLong() + ":" + blueprintPath + ":" + (rotMir != null ? rotMir.name() : "NONE");
                if (RECENT_BLUEPRINT_BUILDS.size() > 256) {
                    RECENT_BLUEPRINT_BUILDS.clear();
                }
                RECENT_BLUEPRINT_BUILDS.put(bKeyRec, slRec.getGameTime());
            }

            bp.setRotationMirror(rotMir, level);
            IStructureHandler structure = new CreativeStructureHandler(level, pos, bp, rotMir, true) {
                @Override
                public void triggerSuccess(BlockPos localPos, List<ItemStack> requiredItems, boolean placement) {
                    super.triggerSuccess(localPos, requiredItems, placement);
                    if (!placement || !(getWorld() instanceof ServerLevel sl) || localPos == null) {
                        return;
                    }
                    BlockPos worldPos = getProgressPosInWorld(localPos);
                    if (worldPos == null || sl.isOutsideBuildHeight(worldPos)) {
                        return;
                    }
                    BlockState placed = sl.getBlockState(worldPos);
                    if (placed != null && !placed.isAir() && !StarfallWallPresets.isProtectedBlockState(placed)) {
                        StarfallPlayerBlocksSavedData.markPlaced(sl, worldPos);
                    } else {
                        StarfallPlayerBlocksSavedData.unmarkPlaced(sl, worldPos);
                    }
                }
            };
            StructurePlacer placer = new StructurePlacer(structure);
            Manager.addToQueue(new PlaceStructureOperation(placer, player));
            Utils.playSuccessSound(player);
            player.displayClientMessage(Component.literal(
                    "§a[已扣除] §e" + quote.label + "§f，正在構築藍圖（"
                            + blueprintPath + "，共 " + quote.solidBlocks + " 實體方塊）！"), false);
        }
    }

    private static final class CoinQuoteHandler implements ISurvivalBlueprintHandler {
        @Override
        public String getId() {
            return "starfall_bastion_coin_quote";
        }

        @Override
        public Component getDisplayName() {
            return Component.literal("§e查詢造價（僅試算不扣款）");
        }

        @Override
        public boolean canHandle(Blueprint bp, ClientLevel level, Player player, BlockPos pos, RotationMirror rotMir) {
            return bp != null;
        }

        @Override
        public void handle(Blueprint bp, String structurePackId, String blueprintPath, boolean clientPack,
                           Level level, Player player, BlockPos pos, RotationMirror rotMir) {
            if (bp == null || level == null || player == null || level.isClientSide()) return;
            StarfallStructurizeBridge.CostQuote quote = StarfallStructurizeBridge.calcCost(bp);
            long held = StarfallStructurizeBridge.queryPlayerCopper(player);
            player.displayClientMessage(Component.literal(
                    "§e[星殞工程估價] §f藍圖：§b" + blueprintPath
                            + " §7| §f實體方塊：§f" + quote.solidBlocks
                            + " §7| §f建造費用：§e" + quote.label
                            + " §7| §f目前資金：§a" + StarfallStructurizeBridge.formatCoins(held)), false);
        }
    }
}
