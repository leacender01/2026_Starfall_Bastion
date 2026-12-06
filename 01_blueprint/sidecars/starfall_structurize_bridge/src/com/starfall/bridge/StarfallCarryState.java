package com.starfall.bridge;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.Vec3;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.event.entity.living.LivingDeathEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * B-06 PlayerRevive Shoulder-Carry state manager.
 * Allows Shift + Right-Click on a bleeding teammate to hoist them onto the carrier's shoulder,
 * and Shift + Right-Click (item/block/entity) to set them down, syncing carry state via StarfallHoloNetwork.
 */
@EventBusSubscriber(modid = "starfall_structurize_bridge")
public final class StarfallCarryState {
    public static final String NBT_CARRYING_UUID = "sb_carrying_wounded";
    public static final String NBT_CARRIED_BY_UUID = "sb_carried_by";

    private static final Map<UUID, UUID> CARRIER_TO_WOUNDED = new ConcurrentHashMap<>();
    private static final Map<UUID, UUID> WOUNDED_TO_CARRIER = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> CARRY_PICKUP_TICK = new ConcurrentHashMap<>();

    private StarfallCarryState() {
    }

    public static boolean isCarryingWounded(Player carrier) {
        if (carrier == null) return false;
        return CARRIER_TO_WOUNDED.containsKey(carrier.getUUID());
    }

    public static boolean isBeingCarried(Player wounded) {
        if (wounded == null) return false;
        return WOUNDED_TO_CARRIER.containsKey(wounded.getUUID());
    }

    public static boolean toggleCarry(ServerPlayer carrier, ServerPlayer wounded) {
        if (carrier == null || wounded == null || carrier == wounded) return false;
        if (!StarfallBackpackBridge.isPlayerBleeding(wounded)) {
            return false;
        }
        if (StarfallBackpackBridge.isPlayerBleeding(carrier)) {
            return false;
        }
        UUID existing = CARRIER_TO_WOUNDED.get(carrier.getUUID());
        if (existing != null) {
            dropCarriedWounded(carrier);
            return true;
        }
        if (WOUNDED_TO_CARRIER.containsKey(wounded.getUUID())) {
            return false;
        }
        if (carrier.isPassenger() || carrier.distanceToSqr(wounded) > 16.0) {
            return false;
        }

        CARRIER_TO_WOUNDED.put(carrier.getUUID(), wounded.getUUID());
        WOUNDED_TO_CARRIER.put(wounded.getUUID(), carrier.getUUID());
        if (carrier.level() != null) {
            CARRY_PICKUP_TICK.put(carrier.getUUID(), carrier.level().getGameTime());
        }

        CompoundTag cData = ((IEntityExtension) carrier).getPersistentData();
        cData.putString(NBT_CARRYING_UUID, wounded.getUUID().toString());
        ((IEntityExtension) wounded).getPersistentData().putString(NBT_CARRIED_BY_UUID, carrier.getUUID().toString());

        if (carrier.level() instanceof ServerLevel sl) {
            StarfallHoloNetwork.broadcastCarryState(sl, carrier.getId(), wounded.getId(), "wounded", "");
        }
        carrier.displayClientMessage(Component.literal("§e已背起倒地隊友 " + wounded.getGameProfile().getName() + "（潛行右鍵放下）"), true);
        wounded.displayClientMessage(Component.literal("§e正被隊友 " + carrier.getGameProfile().getName() + " 背負轉移至掩體"), true);
        return true;
    }

    public static void dropCarriedWounded(ServerPlayer carrier) {
        if (carrier == null) return;
        UUID woundedId = CARRIER_TO_WOUNDED.remove(carrier.getUUID());
        CARRY_PICKUP_TICK.remove(carrier.getUUID());
        ((IEntityExtension) carrier).getPersistentData().remove(NBT_CARRYING_UUID);
        if (woundedId != null) {
            WOUNDED_TO_CARRIER.remove(woundedId);
            MinecraftServer srv = carrier.getServer();
            if (srv != null) {
                ServerPlayer wounded = srv.getPlayerList().getPlayer(woundedId);
                if (wounded != null) {
                    ((IEntityExtension) wounded).getPersistentData().remove(NBT_CARRIED_BY_UUID);
                    wounded.setDeltaMovement(Vec3.ZERO);
                    wounded.fallDistance = 0.0f;
                }
            }
        }
        if (carrier.level() instanceof ServerLevel sl) {
            StarfallHoloNetwork.broadcastCarryState(sl, carrier.getId(), -1, "", "");
        }
    }

    @SubscribeEvent
    public static void onRightClickItem(PlayerInteractEvent.RightClickItem event) {
        if (event == null || event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (event.getHand() != InteractionHand.MAIN_HAND) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        if (!sp.isShiftKeyDown() || !isCarryingWounded(sp)) return;
        long now = event.getLevel().getGameTime();
        long pickup = CARRY_PICKUP_TICK.getOrDefault(sp.getUUID(), 0L);
        if (now - pickup < 10L) return;
        dropCarriedWounded(sp);
        event.setCancellationResult(InteractionResult.CONSUME);
        event.setCanceled(true);
    }

    @SubscribeEvent
    public static void onRightClickBlock(PlayerInteractEvent.RightClickBlock event) {
        if (event == null || event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (event.getHand() != InteractionHand.MAIN_HAND) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        if (!sp.isShiftKeyDown() || !isCarryingWounded(sp)) return;
        long now = event.getLevel().getGameTime();
        long pickup = CARRY_PICKUP_TICK.getOrDefault(sp.getUUID(), 0L);
        if (now - pickup < 10L) return;
        dropCarriedWounded(sp);
        event.setCancellationResult(InteractionResult.CONSUME);
        event.setCanceled(true);
    }

    @SubscribeEvent
    public static void onServerTickPost(ServerTickEvent.Post event) {
        if (event == null || CARRIER_TO_WOUNDED.isEmpty()) return;
        MinecraftServer srv = event.getServer();
        if (srv == null) return;

        for (Map.Entry<UUID, UUID> entry : Map.copyOf(CARRIER_TO_WOUNDED).entrySet()) {
            ServerPlayer carrier = srv.getPlayerList().getPlayer(entry.getKey());
            ServerPlayer wounded = srv.getPlayerList().getPlayer(entry.getValue());
            if (carrier == null || wounded == null || carrier.isRemoved() || wounded.isRemoved()
                    || !carrier.isAlive() || carrier.isPassenger() || carrier.isSpectator()
                    || StarfallBackpackBridge.isPlayerBleeding(carrier)
                    || !StarfallBackpackBridge.isPlayerBleeding(wounded)) {
                CARRIER_TO_WOUNDED.remove(entry.getKey());
                CARRY_PICKUP_TICK.remove(entry.getKey());
                WOUNDED_TO_CARRIER.remove(entry.getValue());
                if (carrier != null) {
                    ((IEntityExtension) carrier).getPersistentData().remove(NBT_CARRYING_UUID);
                    if (carrier.level() instanceof ServerLevel sl) {
                        StarfallHoloNetwork.broadcastCarryState(sl, carrier.getId(), -1, "", "");
                    }
                }
                if (wounded != null) {
                    ((IEntityExtension) wounded).getPersistentData().remove(NBT_CARRIED_BY_UUID);
                }
                continue;
            }
            if (carrier.level() != wounded.level()) {
                dropCarriedWounded(carrier);
                continue;
            }
            float yawRad = (float) Math.toRadians(carrier.getYRot());
            double backX = Math.sin(yawRad) * 0.45;
            double backZ = -Math.cos(yawRad) * 0.45;
            double tx = carrier.getX() + backX;
            double ty = carrier.getY() + 0.95;
            double tz = carrier.getZ() + backZ;
            wounded.setDeltaMovement(Vec3.ZERO);
            wounded.fallDistance = 0.0f;
            wounded.teleportTo((ServerLevel) carrier.level(), tx, ty, tz, carrier.getYRot(), carrier.getXRot());
        }
    }

    @SubscribeEvent
    public static void onPlayerLoggedOut(PlayerEvent.PlayerLoggedOutEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp) {
            if (CARRIER_TO_WOUNDED.containsKey(sp.getUUID())) {
                dropCarriedWounded(sp);
            }
            UUID carrierId = WOUNDED_TO_CARRIER.remove(sp.getUUID());
            if (carrierId != null && sp.getServer() != null) {
                ServerPlayer carrier = sp.getServer().getPlayerList().getPlayer(carrierId);
                if (carrier != null) {
                    dropCarriedWounded(carrier);
                } else {
                    CARRIER_TO_WOUNDED.remove(carrierId);
                    CARRY_PICKUP_TICK.remove(carrierId);
                }
            }
        }
    }

    @SubscribeEvent
    public static void onLivingDeath(LivingDeathEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp) {
            if (CARRIER_TO_WOUNDED.containsKey(sp.getUUID())) {
                dropCarriedWounded(sp);
            }
            UUID carrierId = WOUNDED_TO_CARRIER.remove(sp.getUUID());
            if (carrierId != null && sp.getServer() != null) {
                ServerPlayer carrier = sp.getServer().getPlayerList().getPlayer(carrierId);
                if (carrier != null) {
                    dropCarriedWounded(carrier);
                } else {
                    CARRIER_TO_WOUNDED.remove(carrierId);
                    CARRY_PICKUP_TICK.remove(carrierId);
                }
            }
        }
    }
}
