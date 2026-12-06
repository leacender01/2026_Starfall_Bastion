package com.starfall.bridge.mixin;

import com.atsuishio.superbwarfare.entity.vehicle.base.VehicleEntity;
import com.starfall.bridge.StarfallLogisticsBridge;
import com.starfall.bridge.StarfallVehicleFleetHelper;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.Redirect;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = VehicleEntity.class, remap = false)
public abstract class SuperbWarfareVehicleMixin {
    @Unique
    private static final ThreadLocal<Entity.RemovalReason> STARFALL_REMOVE_REASON = new ThreadLocal<>();

    @Inject(method = "remove", at = @At("HEAD"))
    private void starfall$captureRemoveReason(Entity.RemovalReason reason, CallbackInfo ci) {
        STARFALL_REMOVE_REASON.set(reason);
    }

    @Redirect(
            method = "remove",
            at = @At(
                    value = "INVOKE",
                    target = "Lcom/atsuishio/superbwarfare/entity/vehicle/base/VehicleEntity;spawnAtLocation(Lnet/minecraft/world/item/ItemStack;F)Lnet/minecraft/world/entity/item/ItemEntity;"
            )
    )
    private ItemEntity starfall$guardRemoveDrops(VehicleEntity self, ItemStack stack, float yOffset) {
        Entity.RemovalReason reason = STARFALL_REMOVE_REASON.get();
        if (StarfallVehicleFleetHelper.shouldSuppressInventoryDropOnRemove(self, reason)) {
            return null;
        }
        if (reason == Entity.RemovalReason.KILLED && StarfallLogisticsBridge.isHeavyCrateStack(stack)) {
            return null;
        }
        ItemEntity dropped = self.spawnAtLocation(stack, yOffset);
        StarfallVehicleFleetHelper.protectSpawnedCrateDrop(dropped);
        return dropped;
    }

    @Inject(method = "remove", at = @At("RETURN"))
    private void starfall$clearRemoveReason(Entity.RemovalReason reason, CallbackInfo ci) {
        STARFALL_REMOVE_REASON.remove();
        if (reason == Entity.RemovalReason.KILLED) {
            StarfallVehicleFleetHelper.onVehicleDestroyedOrKilled((Entity) (Object) this);
        }
    }

    @Inject(method = "destroy", at = @At("TAIL"))
    private void starfall$onCombatDestroy(CallbackInfo ci) {
        StarfallVehicleFleetHelper.onVehicleDestroyedOrKilled((Entity) (Object) this);
    }
}
