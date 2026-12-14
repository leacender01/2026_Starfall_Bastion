package com.starfall.bridge;

import ballistix.api.blast.IBlast;
import ballistix.api.event.BlastEvent;
import io.github.lightman314.lightmanscurrency.api.capability.money.IMoneyHandler;
import io.github.lightman314.lightmanscurrency.api.money.MoneyAPI;
import io.github.lightman314.lightmanscurrency.api.money.value.MoneyValue;
import io.github.lightman314.lightmanscurrency.api.money.value.builtin.CoinValue;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageTypes;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.Goal;
import net.minecraft.world.entity.ai.goal.GoalSelector;
import net.minecraft.world.entity.ai.goal.WrappedGoal;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.projectile.AbstractArrow;
import net.minecraft.world.entity.projectile.Projectile;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.CustomData;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.scores.PlayerTeam;
import net.minecraft.world.scores.Scoreboard;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.EventPriority;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.loading.FMLEnvironment;
import net.neoforged.neoforge.capabilities.Capabilities;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.extensions.IEntityExtension;
import net.neoforged.neoforge.energy.IEnergyStorage;
import net.neoforged.neoforge.event.entity.EntityJoinLevelEvent;
import net.neoforged.neoforge.event.entity.ProjectileImpactEvent;
import net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent;
import net.neoforged.neoforge.event.entity.living.LivingDeathEvent;
import net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.entity.player.PlayerInteractEvent;
import net.neoforged.neoforge.event.level.BlockEvent;
import net.neoforged.neoforge.event.level.ExplosionEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import net.neoforged.neoforge.event.server.ServerStoppingEvent;
import net.neoforged.neoforge.event.tick.EntityTickEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import voltaic.api.radiation.RadiationSystem;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicBoolean;

@Mod("starfall_structurize_bridge")
public class StarfallStructurizeBridge {
    private static final Logger LOGGER = LoggerFactory.getLogger(StarfallStructurizeBridge.class);
    private static final AtomicBoolean EXIT_WATCHDOG_ARMED = new AtomicBoolean(false);
    private static final Map<UUID, Long> LAST_NPC_SHOP_MS = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_REPAIR_HAMMER_MS = new ConcurrentHashMap<>();
    private static final Map<UUID, ShardUse> RECENT_SHARD_USES = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_VAMP_HEAL_MS = new ConcurrentHashMap<>();

    private static final ResourceLocation IMPLANT_HP_MOD_ID = ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "implant_max_health");
    private static final ResourceLocation IMPLANT_SPD_MOD_ID = ResourceLocation.fromNamespaceAndPath("starfall_structurize_bridge", "implant_move_speed");
    private static final String[] IMPLANT_KEYS = new String[] {
            "sb_imp_gun_dmg_lv",
            "sb_imp_hp_lv",
            "sb_imp_armor_lv",
            "sb_imp_speed_lv",
            "sb_imp_crit_lv",
            "sb_imp_vamp_lv"
    };

    private static Class<?> turretClass;
    private static Field turretRotSpeedField;
    private static Field turretEnergyField;
    private static Field turretLastShotField;
    private static Method turretSetEnergyMethod;
    private static boolean turretReflectionDone = false;

    private record ShardUse(Vec3 pos, long timestampMs) {
    }
    private static final Field ARROW_PICKUP_FIELD;
    private static final Field ARROW_WEAPON_FIELD;
    private static final Field MOB_GOAL_SELECTOR_FIELD;
    private static final Field MOB_TARGET_SELECTOR_FIELD;

    static {
        Field pickupF = null;
        Field weaponF = null;
        try {
            Field[] itemFields = java.util.Arrays.stream(AbstractArrow.class.getDeclaredFields())
                    .filter(f -> f.getType() == ItemStack.class)
                    .toArray(Field[]::new);
            for (Field f : itemFields) {
                f.setAccessible(true);
                String n = f.getName();
                if ("pickupItemStack".equals(n)) pickupF = f;
                else if ("firedFromWeapon".equals(n)) weaponF = f;
            }
            if (pickupF == null && itemFields.length >= 1) pickupF = itemFields[0];
            if (weaponF == null && itemFields.length >= 2) weaponF = itemFields[1];
        } catch (Throwable ignored) {
        }
        ARROW_PICKUP_FIELD = pickupF;
        ARROW_WEAPON_FIELD = weaponF;

        Field goalF = null;
        Field targetF = null;
        try {
            Field[] gsFields = java.util.Arrays.stream(Mob.class.getDeclaredFields())
                    .filter(f -> f.getType() == GoalSelector.class)
                    .toArray(Field[]::new);
            for (Field f : gsFields) {
                f.setAccessible(true);
                String n = f.getName();
                if ("goalSelector".equals(n)) goalF = f;
                else if ("targetSelector".equals(n)) targetF = f;
            }
            if (goalF == null && gsFields.length >= 1) goalF = gsFields[0];
            if (targetF == null && gsFields.length >= 2) targetF = gsFields[1];
        } catch (Throwable ignored) {
        }
        MOB_GOAL_SELECTOR_FIELD = goalF;
        MOB_TARGET_SELECTOR_FIELD = targetF;
    }

    @FunctionalInterface
    public interface TerminalNpcInteractHandler {
        boolean handle(ServerPlayer sp, Entity target, InteractionHand hand);
    }

    private static volatile TerminalNpcInteractHandler terminalNpcHandler = null;

    public static void registerTerminalNpcHandler(TerminalNpcInteractHandler handler) {
        terminalNpcHandler = handler;
    }

    public StarfallStructurizeBridge(IEventBus modEventBus) {
        modEventBus.addListener(StarfallHoloNetwork::register);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onArrowJoinLevel);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onEntityTickPre);
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, StarfallStructurizeBridge::onRecruitSanitizeGoals);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onProjectileImpact);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onLivingDeath);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onNpcEntityInteract);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onNpcEntityInteractSpecific);
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, StarfallStructurizeBridge::onDoorRightClickBlock);
        NeoForge.EVENT_BUS.addListener(StarfallStructurizeBridge::onDoorSyncServerTick);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onCreeperShardRightClick);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onExplosionDetonate);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onBallistixBlast);
        NeoForge.EVENT_BUS.addListener(StarfallStructurizeBridge::onPostBlastRadWipeTick);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onPortalSpawn);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onTurretJoinLevel);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onLivingChangeTarget);
        NeoForge.EVENT_BUS.addListener(EventPriority.NORMAL, StarfallStructurizeBridge::onLivingIncomingDamage);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onPlayerClone);
        NeoForge.EVENT_BUS.addListener(StarfallStructurizeBridge::onPlayerLoggedIn);
        NeoForge.EVENT_BUS.addListener(StarfallStructurizeBridge::onPlayerRespawn);
        NeoForge.EVENT_BUS.addListener(EventPriority.HIGHEST, StarfallStructurizeBridge::onBreakSpeed);
        NeoForge.EVENT_BUS.addListener(EventPriority.LOWEST, StarfallStructurizeBridge::onServerStoppingFlush);
        StarfallVirtualAmmo.init();
        StarfallVirtualEconomy.init();
        StarfallHordeSwarm.init();
        StarfallTrashDropFilter.init();
        StarfallBackpackBridge.init();
        StarfallUpdateBridge.init();
        StarfallCbcTurretBridge.init();
        StarfallCreateMechanismController.init();
        if (FMLEnvironment.dist == Dist.CLIENT) {
            com.starfall.bridge.client.StarfallImeGuardClient.init();
            com.starfall.bridge.client.StarfallUiContent.init(modEventBus);
            com.starfall.bridge.client.StarfallRadialClient.init(modEventBus);
            com.starfall.bridge.client.StarfallHoloBuilderClient.init();
            com.starfall.bridge.client.StarfallTickerClient.init();
            com.starfall.bridge.client.StarfallHudClient.init();
            com.starfall.bridge.client.StarfallAmmoShopHudClient.init();
            com.starfall.bridge.client.StarfallBuyShopScreen.registerClient();
        } else if (FMLEnvironment.dist == Dist.DEDICATED_SERVER) {
            NeoForge.EVENT_BUS.addListener(StarfallStructurizeBridge::onServerStopped);
        }
    }

    /** Push NeoForge Energy (FE) from the Base Power Grid to nearby MFFS / Oritech / Flux machines. */
    public static int pushEnergyToAdjacent(ServerLevel level, int cx, int cy, int cz, int radius, int amountFe) {
        if (level == null || amountFe <= 0 || radius <= 0) return 0;
        int remaining = amountFe;
        int delivered = 0;
        int r = Math.min(16, radius);
        BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
        for (int dx = -r; dx <= r && remaining > 0; dx++) {
            for (int dz = -r; dz <= r && remaining > 0; dz++) {
                for (int dy = -2; dy <= 5 && remaining > 0; dy++) {
                    mpos.set(cx + dx, cy + dy, cz + dz);
                    BlockEntity be = level.getBlockEntity(mpos);
                    if (be == null) continue;
                    BlockState st = level.getBlockState(mpos);
                    IEnergyStorage storage = Capabilities.EnergyStorage.BLOCK.getCapability(level, mpos, st, be, Direction.UP);
                    if (storage == null) {
                        storage = Capabilities.EnergyStorage.BLOCK.getCapability(level, mpos, st, be, null);
                    }
                    if (storage != null && storage.canReceive()) {
                        int accepted = storage.receiveEnergy(remaining, false);
                        if (accepted > 0) {
                            remaining -= accepted;
                            delivered += accepted;
                        }
                    }
                }
            }
        }
        return delivered;
    }

    /** Configure an MFFS FortronBlockEntity (CoercionDeriver / FortronCapacitor / Projector) with shared frequency card & modules. */
    @SuppressWarnings("unchecked")
    public static boolean configureMffsBlock(ServerLevel level, int x, int y, int z, int frequency, boolean isProjector, int scaleCount) {
        if (level == null) return false;
        BlockPos pos = new BlockPos(x, y, z);
        if (!level.isLoaded(pos)) return false;
        BlockEntity be = level.getBlockEntity(pos);
        if (be == null) return false;
        try {
            Class<?> fortronBeCls = Class.forName("dev.su5ed.mffs.blockentity.FortronBlockEntity");
            if (!fortronBeCls.isInstance(be)) return false;

            Object fortronStorage = fortronBeCls.getField("fortronStorage").get(be);
            if (fortronStorage != null) {
                fortronStorage.getClass().getMethod("setFrequency", int.class).invoke(fortronStorage, frequency);
            }

            Item freqItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:frequency_card"));
            if (freqItem != Items.AIR) {
                ItemStack card = new ItemStack(freqItem, 1);
                try {
                    Class<?> modCapsCls = Class.forName("dev.su5ed.mffs.setup.ModCapabilities");
                    Object cardCap = modCapsCls.getField("FREQUENCY_CARD").get(null);
                    if (cardCap != null) {
                        Method getCap = ItemStack.class.getMethod("getCapability", Class.forName("net.neoforged.neoforge.capabilities.ItemCapability"));
                        Object capObj = getCap.invoke(card, cardCap);
                        if (capObj != null) {
                            capObj.getClass().getMethod("setFrequency", int.class).invoke(capObj, frequency);
                        }
                    }
                } catch (Throwable ignored) {
                }
                Object freqSlot = fortronBeCls.getField("frequencySlot").get(be);
                if (freqSlot != null) {
                    freqSlot.getClass().getMethod("setItem", ItemStack.class).invoke(freqSlot, card);
                }
            }

            if (isProjector) {
                Class<?> projCls = Class.forName("dev.su5ed.mffs.blockentity.ProjectorBlockEntity");
                if (projCls.isInstance(be)) {
                    Item modeItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:cube_mode"));
                    if (modeItem != Items.AIR) {
                        Object modeSlot = projCls.getField("projectorModeSlot").get(be);
                        if (modeSlot != null) {
                            modeSlot.getClass().getMethod("setItem", ItemStack.class).invoke(modeSlot, new ItemStack(modeItem, 1));
                        }
                    }
                    Item scaleItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:scale_module"));
                    if (scaleItem != Items.AIR && scaleCount > 0) {
                        ItemStack scaleStack = new ItemStack(scaleItem, Math.min(64, scaleCount));
                        boolean placed = false;
                        Object upgradeListObj = projCls.getField("upgradeSlots").get(be);
                        if (upgradeListObj instanceof java.util.List<?> uList) {
                            for (Object slot : uList) {
                                if (slot == null) continue;
                                boolean accepts = (Boolean) slot.getClass().getMethod("accepts", ItemStack.class).invoke(slot, scaleStack);
                                if (accepts) {
                                    slot.getClass().getMethod("setItem", ItemStack.class).invoke(slot, scaleStack);
                                    placed = true;
                                    break;
                                }
                            }
                        }
                        if (!placed) {
                            Object fieldMapObj = projCls.getField("fieldModuleSlots").get(be);
                            if (fieldMapObj != null) {
                                Object values = fieldMapObj.getClass().getMethod("values").invoke(fieldMapObj);
                                if (values instanceof java.util.Collection<?> fList) {
                                    for (Object slot : fList) {
                                        if (slot == null) continue;
                                        boolean accepts = (Boolean) slot.getClass().getMethod("accepts", ItemStack.class).invoke(slot, scaleStack);
                                        if (accepts) {
                                            slot.getClass().getMethod("setItem", ItemStack.class).invoke(slot, scaleStack);
                                            break;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            be.setChanged();
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    /** Configures the main base MFFS Projector as an elevated hemisphere dome centered on base core. */
    public static boolean configureMffsDomeProjector(
            ServerLevel level,
            int x,
            int y,
            int z,
            int frequency,
            int radius,
            int translateX,
            int translateZ
    ) {
        if (level == null) return false;
        BlockPos pos = new BlockPos(x, y, z);
        if (!level.isLoaded(pos)) return false;
        BlockEntity be = level.getBlockEntity(pos);
        if (be == null) return false;
        try {
            Class<?> fortronBeCls = Class.forName("dev.su5ed.mffs.blockentity.FortronBlockEntity");
            Class<?> projCls = Class.forName("dev.su5ed.mffs.blockentity.ProjectorBlockEntity");
            if (!fortronBeCls.isInstance(be) || !projCls.isInstance(be)) return false;

            Object fortronStorage = fortronBeCls.getField("fortronStorage").get(be);
            if (fortronStorage != null) {
                fortronStorage.getClass().getMethod("setFrequency", int.class).invoke(fortronStorage, frequency);
            }
            Item freqItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:frequency_card"));
            if (freqItem != Items.AIR) {
                ItemStack card = new ItemStack(freqItem, 1);
                try {
                    Class<?> modCapsCls = Class.forName("dev.su5ed.mffs.setup.ModCapabilities");
                    Object cardCap = modCapsCls.getField("FREQUENCY_CARD").get(null);
                    if (cardCap != null) {
                        Method getCap = ItemStack.class.getMethod("getCapability", Class.forName("net.neoforged.neoforge.capabilities.ItemCapability"));
                        Object capObj = getCap.invoke(card, cardCap);
                        if (capObj != null) {
                            capObj.getClass().getMethod("setFrequency", int.class).invoke(capObj, frequency);
                        }
                    }
                } catch (Throwable ignored) {
                }
                Object freqSlot = fortronBeCls.getField("frequencySlot").get(be);
                if (freqSlot != null) {
                    freqSlot.getClass().getMethod("setItem", ItemStack.class).invoke(freqSlot, card);
                }
            }

            try {
                projCls.getMethod("destroyField").invoke(be);
            } catch (Throwable ignored) {
            }

            Item modeItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:sphere_mode"));
            if (modeItem != Items.AIR) {
                Object modeSlot = projCls.getField("projectorModeSlot").get(be);
                if (modeSlot != null) {
                    modeSlot.getClass().getMethod("setItem", ItemStack.class).invoke(modeSlot, new ItemStack(modeItem, 1));
                }
            }

            Object upgradeListObj = projCls.getField("upgradeSlots").get(be);
            java.util.List<?> uList = (upgradeListObj instanceof java.util.List<?> l) ? l : java.util.Collections.emptyList();
            for (Object slot : uList) {
                if (slot != null) {
                    slot.getClass().getMethod("setItem", ItemStack.class).invoke(slot, ItemStack.EMPTY);
                }
            }

            Object fieldMapObj = projCls.getField("fieldModuleSlots").get(be);
            if (fieldMapObj != null) {
                Object values = fieldMapObj.getClass().getMethod("values").invoke(fieldMapObj);
                if (values instanceof java.util.Collection<?> fList) {
                    for (Object slot : fList) {
                        if (slot != null) {
                            slot.getClass().getMethod("setItem", ItemStack.class).invoke(slot, ItemStack.EMPTY);
                        }
                    }
                }
            }

            int clampedR = Math.max(12, Math.min(96, radius));
            java.util.List<ItemStack> wantedUpgrades = new java.util.ArrayList<>();
            Item domeItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:dome_module"));
            if (domeItem != Items.AIR) wantedUpgrades.add(new ItemStack(domeItem, 1));
            Item silenceItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:silence_module"));
            if (silenceItem != Items.AIR) wantedUpgrades.add(new ItemStack(silenceItem, 1));
            Item speedItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:speed_module"));
            if (speedItem != Items.AIR) wantedUpgrades.add(new ItemStack(speedItem, 24));
            Item scaleItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:scale_module"));
            if (scaleItem != Items.AIR) {
                int remScale = clampedR;
                while (remScale > 0) {
                    int chunk = Math.min(64, remScale);
                    wantedUpgrades.add(new ItemStack(scaleItem, chunk));
                    remScale -= chunk;
                }
            }

            int uIdx = 0;
            for (ItemStack stUp : wantedUpgrades) {
                boolean placed = false;
                while (uIdx < uList.size()) {
                    Object slot = uList.get(uIdx++);
                    if (slot == null) continue;
                    boolean accepts = (Boolean) slot.getClass().getMethod("accepts", ItemStack.class).invoke(slot, stUp);
                    if (accepts) {
                        slot.getClass().getMethod("setItem", ItemStack.class).invoke(slot, stUp);
                        placed = true;
                        break;
                    }
                }
                if (!placed && fieldMapObj != null) {
                    for (Direction fallbackDir : new Direction[]{Direction.UP, Direction.DOWN}) {
                        Object dirListObj = fieldMapObj.getClass().getMethod("get", Object.class).invoke(fieldMapObj, fallbackDir);
                        if (dirListObj instanceof java.util.Collection<?> dSlots) {
                            for (Object slot : dSlots) {
                                if (slot == null) continue;
                                ItemStack cur = (ItemStack) slot.getClass().getMethod("getItem").invoke(slot);
                                if (cur != null && !cur.isEmpty()) continue;
                                boolean accepts = (Boolean) slot.getClass().getMethod("accepts", ItemStack.class).invoke(slot, stUp);
                                if (accepts) {
                                    slot.getClass().getMethod("setItem", ItemStack.class).invoke(slot, stUp);
                                    placed = true;
                                    break;
                                }
                            }
                        }
                        if (placed) break;
                    }
                }
            }

            Item transItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("mffs:translation_module"));
            if (transItem != Items.AIR && fieldMapObj != null) {
                java.util.Map<Direction, Integer> transWanted = new java.util.EnumMap<>(Direction.class);
                if (translateX > 0) transWanted.put(Direction.EAST, Math.min(64, translateX));
                else if (translateX < 0) transWanted.put(Direction.WEST, Math.min(64, -translateX));
                if (translateZ > 0) transWanted.put(Direction.SOUTH, Math.min(64, translateZ));
                else if (translateZ < 0) transWanted.put(Direction.NORTH, Math.min(64, -translateZ));

                for (java.util.Map.Entry<Direction, Integer> entry : transWanted.entrySet()) {
                    int cnt = entry.getValue();
                    if (cnt <= 0) continue;
                    Object dirListObj = fieldMapObj.getClass().getMethod("get", Object.class).invoke(fieldMapObj, entry.getKey());
                    if (dirListObj instanceof java.util.Collection<?> dSlots) {
                        ItemStack transStack = new ItemStack(transItem, cnt);
                        for (Object slot : dSlots) {
                            if (slot == null) continue;
                            boolean accepts = (Boolean) slot.getClass().getMethod("accepts", ItemStack.class).invoke(slot, transStack);
                            if (accepts) {
                                slot.getClass().getMethod("setItem", ItemStack.class).invoke(slot, transStack);
                                break;
                            }
                        }
                    }
                }
            }

            try {
                be.getClass().getMethod("clearCache").invoke(be);
            } catch (Throwable ignored) {
            }
            be.setChanged();
            tickMffsBlock(level, x, y, z, true, 0);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    /** Keeps an MFFS Fortron array (CoercionDeriver / Capacitor / Projector) active & energized cleanly. */
    public static boolean tickMffsBlock(ServerLevel level, int x, int y, int z, boolean active, int radiusScale) {
        if (level == null) return false;
        BlockPos pos = new BlockPos(x, y, z);
        if (!level.isLoaded(pos)) return false;
        BlockEntity be = level.getBlockEntity(pos);
        if (be == null) return false;
        try {
            Class<?> fortronBeCls = Class.forName("dev.su5ed.mffs.blockentity.FortronBlockEntity");
            if (!fortronBeCls.isInstance(be)) return false;
            try {
                fortronBeCls.getMethod("setActive", boolean.class).invoke(be, active);
            } catch (Throwable ignored) {
            }
            try {
                fortronBeCls.getMethod("setMarkSendFortron", boolean.class).invoke(be, active);
            } catch (Throwable ignored) {
            }
            Object fortronStorage = fortronBeCls.getField("fortronStorage").get(be);
            if (fortronStorage != null) {
                int cap = (Integer) fortronStorage.getClass().getMethod("getFortronCapacity").invoke(fortronStorage);
                int target = active ? Math.max(1000, cap) : 0;
                fortronStorage.getClass().getMethod("setStoredFortron", int.class).invoke(fortronStorage, target);
            }
            be.setChanged();
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static boolean tickMffsArray(ServerLevel level, int px, int py, int pz, boolean active) {
        if (level == null) return false;
        boolean any = false;
        any |= tickMffsBlock(level, px, py, pz, active, 0);
        any |= tickMffsBlock(level, px, py + 5, pz, active, 0);
        any |= tickMffsBlock(level, px + 1, py, pz, active, 0);
        any |= tickMffsBlock(level, px, py, pz - 1, active, 0);
        if (active) {
            pushEnergyToAdjacent(level, px, py, pz - 1, 4, 4000);
        }
        return any;
    }

    public static void sanitizeArrow(AbstractArrow arrow) {
        if (arrow == null) return;
        try {
            if (ARROW_PICKUP_FIELD != null) {
                ItemStack cur = (ItemStack) ARROW_PICKUP_FIELD.get(arrow);
                if (cur == null || cur.isEmpty()) {
                    ARROW_PICKUP_FIELD.set(arrow, new ItemStack(Items.ARROW));
                }
            }
            if (ARROW_WEAPON_FIELD != null) {
                ItemStack w = (ItemStack) ARROW_WEAPON_FIELD.get(arrow);
                if (w != null && w.isEmpty()) {
                    ARROW_WEAPON_FIELD.set(arrow, null);
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private static void onArrowJoinLevel(EntityJoinLevelEvent event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (event.getEntity() instanceof AbstractArrow arrow) {
            sanitizeArrow(arrow);
        }
    }

    private static void onProjectileImpact(ProjectileImpactEvent event) {
        if (event.getProjectile() instanceof AbstractArrow arrow && !arrow.level().isClientSide()) {
            sanitizeArrow(arrow);
        }
    }

    private static void onLivingDeath(LivingDeathEvent event) {
        if (event.getEntity() == null || event.getEntity().level().isClientSide() || event.getSource() == null) return;
        Entity direct = event.getSource().getDirectEntity();
        if (direct instanceof AbstractArrow arrow1) {
            sanitizeArrow(arrow1);
        }
        Entity src = event.getSource().getEntity();
        if (src instanceof AbstractArrow arrow2) {
            sanitizeArrow(arrow2);
        }
    }

    private static String resolveMerchantDefaultCat(Entity target) {
        if (target == null) return null;
        var tags = target.getTags();
        if (tags == null || tags.isEmpty()) return null;
        if (tags.contains("sb_quartermaster")) return "qm_ammo";
        if (tags.contains("sb_gunsmith")) return "gs_guns";
        if (tags.contains("sb_heavy_arms")) return "ha_weapons";
        if (tags.contains("sb_engineer")) return "eng_mining";
        if (tags.contains("sb_vehicle_dealer")) return "veh_ground";
        if (tags.contains("sb_tech_trader")) return "tech_ores";
        if (tags.contains("sb_medic_trader")) return "med_potions";
        if (tags.contains("sb_armorer")) return "arm_iron";
        return null;
    }

    private static void handleMerchantDirectClick(ServerPlayer sp, Entity target, InteractionHand hand) {
        if (hand != InteractionHand.MAIN_HAND || sp.server == null) return;
        String cat = resolveMerchantDefaultCat(target);
        if (cat == null) return;
        long now = System.currentTimeMillis();
        Long prev = LAST_NPC_SHOP_MS.get(sp.getUUID());
        if (prev != null && (now - prev) < 180L) return;
        LAST_NPC_SHOP_MS.put(sp.getUUID(), now);
        try {
            sp.server.getCommands().performPrefixedCommand(
                    sp.server.createCommandSourceStack().withSuppressedOutput().withPermission(4),
                    "bastion shop " + cat + " " + sp.getScoreboardName()
            );
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] Direct NPC shop open failed: " + t);
        }
    }

    private static boolean isHoldingRepairHammer(Player pl) {
        if (pl == null) return false;
        ItemStack main = pl.getMainHandItem();
        if (main == null || main.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(main.getItem());
        return key != null && "starfall_bastion:repair_hammer".equals(key.toString());
    }

    public static void onBreakSpeed(PlayerEvent.BreakSpeed event) {
        if (event == null || event.getEntity() == null) return;
        Player player = event.getEntity();
        if (!isHoldingRepairHammer(player)) return;
        BlockState st = event.getState();
        if (st == null) return;
        ResourceLocation key = BuiltInRegistries.BLOCK.getKey(st.getBlock());
        if (key == null) return;
        String id = key.toString();
        if ("superbwarfare:sandbag".equals(id) || "superbwarfare:barbed_wire".equals(id)) {
            if (event.getNewSpeed() < 24.0F) {
                event.setNewSpeed(24.0F);
            }
        }
    }

    private static boolean isRepairableVehicleOrTurret(Entity target) {
        if (target == null || !target.isAlive()) return false;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(target.getType());
        if (key == null) return false;
        String ns = key.getNamespace();
        if ("superbwarfare".equals(ns) || "fcp".equals(ns) || "automobility".equals(ns)) {
            return true;
        }
        return "tacz_turrets".equals(ns) && isPlayerTurret(target);
    }

    private static void handleRepairHammerEntityInteract(ServerPlayer sp, Entity target, InteractionHand hand) {
        if (hand != InteractionHand.MAIN_HAND || sp == null || target == null || sp.server == null) return;
        long nowMs = System.currentTimeMillis();
        Long prevMs = LAST_REPAIR_HAMMER_MS.get(sp.getUUID());
        if (prevMs != null && (nowMs - prevMs) < 120L) return;
        LAST_REPAIR_HAMMER_MS.put(sp.getUUID(), nowMs);

        CompoundTag pd = persistentTag(sp);
        int tickNow = sp.server.getTickCount();
        int cdTick = pd.getInt("sb_rh_cd_tick");
        if (cdTick > (tickNow + 200)) {
            cdTick = 0;
            pd.putInt("sb_rh_cd_tick", 0);
        }
        if (cdTick > tickNow) {
            double waitSec = (cdTick - tickNow) / 20.0;
            sp.displayClientMessage(Component.literal("§e[維修槌] §f工具冷卻中（" + String.format("%.1f", waitSec) + "s）"), true);
            return;
        }

        double hpGain = 0.0;
        int feGain = 0;
        Class<?> cls = target.getClass();
        try {
            Method mMaxH = cls.getMethod("getMaxHealth");
            Method mGetH = cls.getMethod("getHealth");
            float curH = ((Number) mGetH.invoke(target)).floatValue();
            float maxH = ((Number) mMaxH.invoke(target)).floatValue();
            if (maxH > 0.0f && curH > 0.0f && curH < maxH) {
                float healAmt = Math.max(15.0f, maxH * 0.25f);
                float nextH = Math.min(maxH, curH + healAmt);
                hpGain = Math.max(0.0, Math.round((nextH - curH) * 10.0) / 10.0);
                try {
                    cls.getMethod("heal", float.class).invoke(target, healAmt);
                } catch (NoSuchMethodException noHeal) {
                    cls.getMethod("setHealth", float.class).invoke(target, nextH);
                }
                try {
                    cls.getMethod("setRepairCoolDown", int.class).invoke(target, 0);
                } catch (Throwable ignored) {
                }
            }
        } catch (Throwable ignored) {
        }

        try {
            boolean energyDone = false;
            try {
                Method mHasEn = cls.getMethod("hasEnergyStorage");
                if (Boolean.TRUE.equals(mHasEn.invoke(target))) {
                    int curE = ((Number) cls.getMethod("getEnergy").invoke(target)).intValue();
                    int maxE = ((Number) cls.getMethod("getMaxEnergy").invoke(target)).intValue();
                    if (maxE > 0 && curE < maxE) {
                        int addE = Math.max(1, Math.round(maxE * 0.15f));
                        int nextE = Math.min(maxE, curE + addE);
                        feGain = Math.max(0, nextE - curE);
                        cls.getMethod("setEnergy", int.class).invoke(target, nextE);
                    }
                    energyDone = true;
                }
            } catch (NoSuchMethodException ignored) {
            }
            if (!energyDone) {
                try {
                    Object esObj = cls.getMethod("getEnergyStorage").invoke(target);
                    if (esObj instanceof IEnergyStorage es) {
                        int curE = es.getEnergyStored();
                        int maxE = es.getMaxEnergyStored();
                        if (maxE > 0 && curE < maxE) {
                            int addE = Math.max(1, Math.round(maxE * 0.15f));
                            int nextE = Math.min(maxE, curE + addE);
                            feGain = Math.max(0, nextE - curE);
                            esObj.getClass().getMethod("setEnergy", int.class).invoke(esObj, nextE);
                        }
                        energyDone = true;
                    }
                } catch (NoSuchMethodException ignored) {
                }
            }
            if (!energyDone) {
                IEnergyStorage capEs = Capabilities.EnergyStorage.ENTITY.getCapability(target, null);
                if (capEs != null && capEs.canReceive()) {
                    int maxE = capEs.getMaxEnergyStored();
                    int curE = capEs.getEnergyStored();
                    if (maxE > 0 && curE < maxE) {
                        int addE = Math.max(1, Math.round(maxE * 0.15f));
                        feGain = capEs.receiveEnergy(addE, false);
                    }
                }
            }
        } catch (Throwable ignored) {
        }

        if (hpGain > 0.0 || feGain > 0) {
            pd.putInt("sb_rh_cd_tick", tickNow + 20);
            pd.putInt("sb_repair_hammer_uses", pd.getInt("sb_repair_hammer_uses") + 1);
            try {
                Method mKjsPd = sp.server.getClass().getMethod("kjs$getPersistentData");
                if (mKjsPd.invoke(sp.server) instanceof CompoundTag srvPd) {
                    srvPd.putInt("sb_repair_hammer_uses", srvPd.getInt("sb_repair_hammer_uses") + 1);
                }
            } catch (Throwable ignored) {
            }
            if (target.level() instanceof ServerLevel sl) {
                sl.playSound(null, target.blockPosition(), SoundEvents.ANVIL_USE, SoundSource.BLOCKS, 0.85f, 1.25f);
                sl.sendParticles(ParticleTypes.HAPPY_VILLAGER, target.getX(), target.getY() + 1.0, target.getZ(), 14, 0.6, 0.5, 0.6, 0.05);
                sl.sendParticles(ParticleTypes.ELECTRIC_SPARK, target.getX(), target.getY() + 1.0, target.getZ(), 10, 0.6, 0.5, 0.6, 0.05);
            }
            StringBuilder msg = new StringBuilder("§a[維修槌] §f已戰地搶修目標（§e");
            if (hpGain > 0.0) {
                msg.append("耐久 +").append(hpGain).append(" HP");
                if (feGain > 0) msg.append("、");
            }
            if (feGain > 0) {
                msg.append("電量 +").append(feGain).append(" FE");
            }
            msg.append("§f）！");
            sp.displayClientMessage(Component.literal(msg.toString()), true);
        } else {
            sp.displayClientMessage(Component.literal("§e[維修槌] §f該載具／砲塔目前狀態良好，無需修復。"), true);
        }
    }

    private static void onNpcEntityInteract(PlayerInteractEvent.EntityInteract event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        if (event.getHand() == InteractionHand.MAIN_HAND && isHoldingRepairHammer(sp) && isRepairableVehicleOrTurret(event.getTarget())) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            handleRepairHammerEntityInteract(sp, event.getTarget(), event.getHand());
            return;
        }
        if (isPlayerTurret(event.getTarget())) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            handleTurretDirectClick(sp, event.getTarget(), event.getHand());
            return;
        }
        if (StarfallServerHotpaths.isHostileEnemy(event.getTarget())) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.PASS);
            return;
        }
        if (event.getTarget() != null && event.getTarget().getTags().contains("sb_core_terminal")) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            if (event.getHand() == InteractionHand.MAIN_HAND) {
                StarfallTerminalRouter.openTerminalWithState(sp, "command_hub", event.getTarget().blockPosition(), -1, null);
            }
            return;
        }
        TerminalNpcInteractHandler customHandler = terminalNpcHandler;
        if (customHandler != null && customHandler.handle(sp, event.getTarget(), event.getHand())) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            return;
        }
        String cat = resolveMerchantDefaultCat(event.getTarget());
        if (cat == null) return;
        event.setCanceled(true);
        event.setCancellationResult(InteractionResult.CONSUME);
        handleMerchantDirectClick(sp, event.getTarget(), event.getHand());
    }

    private static void onNpcEntityInteractSpecific(PlayerInteractEvent.EntityInteractSpecific event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        if (event.getHand() == InteractionHand.MAIN_HAND && isHoldingRepairHammer(sp) && isRepairableVehicleOrTurret(event.getTarget())) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            handleRepairHammerEntityInteract(sp, event.getTarget(), event.getHand());
            return;
        }
        if (isPlayerTurret(event.getTarget())) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            handleTurretDirectClick(sp, event.getTarget(), event.getHand());
            return;
        }
        if (StarfallServerHotpaths.isHostileEnemy(event.getTarget())) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.PASS);
            return;
        }
        if (event.getTarget() != null && event.getTarget().getTags().contains("sb_core_terminal")) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            if (event.getHand() == InteractionHand.MAIN_HAND) {
                StarfallTerminalRouter.openTerminalWithState(sp, "command_hub", event.getTarget().blockPosition(), -1, null);
            }
            return;
        }
        TerminalNpcInteractHandler customHandler = terminalNpcHandler;
        if (customHandler != null && customHandler.handle(sp, event.getTarget(), event.getHand())) {
            event.setCanceled(true);
            event.setCancellationResult(InteractionResult.CONSUME);
            return;
        }
        String cat = resolveMerchantDefaultCat(event.getTarget());
        if (cat == null) return;
        event.setCanceled(true);
        event.setCancellationResult(InteractionResult.CONSUME);
        handleMerchantDirectClick(sp, event.getTarget(), event.getHand());
    }

    private static CompoundTag persistentTag(Entity ent) {
        return ((IEntityExtension) (Object) ent).getPersistentData();
    }

    public static int getEntityInt(Entity ent, String key) {
        if (ent == null || key == null) return 0;
        return persistentTag(ent).getInt(key);
    }

    public static void setEntityInt(Entity ent, String key, int value) {
        if (ent == null || key == null) return;
        persistentTag(ent).putInt(key, value);
    }

    public static String getEntityStr(Entity ent, String key) {
        if (ent == null || key == null) return "";
        return persistentTag(ent).getString(key);
    }

    public static void setEntityStr(Entity ent, String key, String value) {
        if (ent == null || key == null) return;
        persistentTag(ent).putString(key, value == null ? "" : value);
    }

    public static boolean getEntityBool(Entity ent, String key) {
        if (ent == null || key == null) return false;
        return persistentTag(ent).getBoolean(key);
    }

    public static void setEntityBool(Entity ent, String key, boolean value) {
        if (ent == null || key == null) return;
        persistentTag(ent).putBoolean(key, value);
    }

    private static void ensureTurretReflection() {
        if (turretReflectionDone) return;
        turretReflectionDone = true;
        try {
            turretClass = Class.forName("com.entropy.tacz_turrets.turret.TurretEntity");
            turretRotSpeedField = turretClass.getDeclaredField("ROTATION_SPEED");
            turretRotSpeedField.setAccessible(true);
            turretEnergyField = turretClass.getDeclaredField("energy");
            turretEnergyField.setAccessible(true);
            turretLastShotField = turretClass.getDeclaredField("lastShotTick");
            turretLastShotField.setAccessible(true);
            Class<?> tesCls = Class.forName("com.entropy.tacz_turrets.util.TurretEnergyStorage");
            turretSetEnergyMethod = tesCls.getMethod("setEnergy", int.class);
        } catch (Throwable ignored) {
        }
    }

    public static boolean isPlayerTurret(Entity target) {
        if (target == null) return false;
        ResourceLocation key = BuiltInRegistries.ENTITY_TYPE.getKey(target.getType());
        if (key == null || !"tacz_turrets".equals(key.getNamespace())) return false;
        try {
            Method mSentry = target.getClass().getMethod("isSentry");
            Object res = mSentry.invoke(target);
            if (res instanceof Boolean b && b) return false;
        } catch (Throwable ignored) {
        }
        return true;
    }

    private static void handleTurretDirectClick(ServerPlayer sp, Entity turret, InteractionHand hand) {
        if (hand != InteractionHand.MAIN_HAND || sp.server == null || turret == null) return;
        if (sp.distanceToSqr(turret) > (12.5 * 12.5)) return;
        long now = System.currentTimeMillis();
        Long prev = LAST_NPC_SHOP_MS.get(sp.getUUID());
        if (prev != null && (now - prev) < 180L) return;
        LAST_NPC_SHOP_MS.put(sp.getUUID(), now);
        try {
            StarfallTerminalRouter.openTerminalWithState(sp, "turret_ctrl", turret.blockPosition(), turret.getId(), null);
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] Direct S20 turret terminal open failed: " + t);
        }
    }

    private static void onTurretJoinLevel(EntityJoinLevelEvent event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        Entity ent = event.getEntity();
        if (!isPlayerTurret(ent)) return;
        try {
            ent.getClass().getMethod("setInfiniteAmmo", boolean.class).invoke(ent, false);
            assignTurretScoreboardTeam(ent);
            CompoundTag pd = persistentTag(ent);
            if (!pd.contains("sb_tur_gun_id")) {
                ent.getClass().getMethod("setGunStack", ItemStack.class).invoke(ent, ItemStack.EMPTY);
            } else {
                String savedGun = pd.getString("sb_tur_gun_id");
                Method mHasGun = ent.getClass().getMethod("hasGun");
                if (Boolean.FALSE.equals(mHasGun.invoke(ent)) && !savedGun.isEmpty()) {
                    configureTurretGun(ent, savedGun, pd.getInt("sb_tur_acc_lv"));
                }
            }
            applyTurretUpgrades(ent, pd.getInt("sb_tur_aim_lv"), pd.getInt("sb_tur_rof_lv"), 0, false, false);
        } catch (Throwable ignored) {
        }
    }

    private static void assignTurretScoreboardTeam(Entity turret) {
        if (turret == null || !(turret.level() instanceof ServerLevel sl)) return;
        try {
            Scoreboard sb = sl.getScoreboard();
            String teamId = turret.getTags().contains("sb_enemy_turret") ? "sb_enemies" : "sb_allies";
            PlayerTeam team = sb.getPlayerTeam(teamId);
            if (team == null) {
                team = sb.addPlayerTeam(teamId);
            }
            String entry = turret.getScoreboardName();
            if (sb.getPlayersTeam(entry) != team) {
                sb.addPlayerToTeam(entry, team);
            }
        } catch (Throwable ignored) {
        }
    }

    public static String getTurretTypeId(Entity turret) {
        if (!isPlayerTurret(turret)) return "scrap";
        try {
            Object tType = turret.getClass().getMethod("getTurretType").invoke(turret);
            if (tType != null) {
                Object id = tType.getClass().getMethod("id").invoke(tType);
                if (id != null) return id.toString().toLowerCase();
            }
        } catch (Throwable ignored) {
        }
        return "scrap";
    }

    @SuppressWarnings({"rawtypes", "unchecked"})
    public static boolean setTurretChassisType(Entity turret, String typeId) {
        if (!isPlayerTurret(turret) || typeId == null || typeId.isEmpty()) return false;
        try {
            Class<? extends Enum> enumCls = (Class<? extends Enum>) Class.forName("com.entropy.tacz_turrets.turret.TurretType");
            Enum<?> targetVal = Enum.valueOf(enumCls, typeId.toUpperCase());
            turret.getClass().getMethod("setTurretType", enumCls).invoke(turret, targetVal);
            return true;
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] setTurretChassisType failed: " + t);
            return false;
        }
    }

    public static boolean configureTurretGun(Entity turret, String gunId, int accLv) {
        if (!isPlayerTurret(turret) || gunId == null || gunId.isEmpty()) return false;
        try {
            Item gunItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("tacz:modern_kinetic_gun"));
            if (gunItem == Items.AIR) return false;
            ItemStack st = new ItemStack(gunItem, 1);
            CompoundTag tag = new CompoundTag();
            tag.putString("GunId", gunId);
            tag.putInt("GunCurrentAmmoCount", 30);
            tag.putString("GunFireMode", "AUTO");
            tag.putBoolean("HasBulletInBarrel", true);
            tag.putInt("sb_turret_acc_lv", Math.max(0, accLv));
            st.set(DataComponents.CUSTOM_DATA, CustomData.of(tag));
            turret.getClass().getMethod("setGunStack", ItemStack.class).invoke(turret, st);
            turret.getClass().getMethod("setInfiniteAmmo", boolean.class).invoke(turret, false);
            persistentTag(turret).putString("sb_tur_gun_id", gunId);
            return true;
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] configureTurretGun failed: " + t);
            return false;
        }
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    public static boolean applyTurretUpgrades(Entity turret, int aimLv, int rofLv, int addEnergy, boolean drainPower, boolean forceStandby) {
        if (!isPlayerTurret(turret)) return false;
        ensureTurretReflection();
        try {
            turret.getClass().getMethod("setInfiniteAmmo", boolean.class).invoke(turret, false);
            if (turretRotSpeedField != null) {
                Object accObj = turretRotSpeedField.get(null);
                if (accObj instanceof EntityDataAccessor<?> acc) {
                    float spd = 4.0f + Math.max(0, Math.min(5, aimLv)) * 1.6f;
                    turret.getEntityData().set((EntityDataAccessor<Float>) acc, spd);
                }
            }
            if (turretEnergyField != null && turretSetEnergyMethod != null) {
                Object engObj = turretEnergyField.get(turret);
                if (engObj instanceof IEnergyStorage es) {
                    int maxE = Math.max(1000, es.getMaxEnergyStored());
                    int curE = Math.max(0, es.getEnergyStored());
                    if (drainPower) {
                        turretSetEnergyMethod.invoke(engObj, 0);
                    } else if (addEnergy > 0) {
                        turretSetEnergyMethod.invoke(engObj, Math.min(maxE, curE + addEnergy));
                    }
                }
            }
            if (rofLv > 0 && turretLastShotField != null) {
                int last = turretLastShotField.getInt(turret);
                int shift = Math.min(6, Math.max(1, rofLv));
                if (turret.tickCount - last >= Math.max(1, 8 - shift)) {
                    turretLastShotField.setInt(turret, Math.max(0, last - shift));
                }
            }
            Class<? extends Enum> enCls = (Class<? extends Enum>) Class.forName("com.entropy.tacz_turrets.turret.TurretEnableType");
            Enum<?> modeEnum = Enum.valueOf(enCls, forceStandby ? "NEVER" : "ALWAYS");
            turret.getClass().getMethod("setEnableType", enCls).invoke(turret, modeEnum);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    public static boolean pickupTurretSafely(Entity turret, ServerPlayer sp) {
        if (!isPlayerTurret(turret) || sp == null) return false;
        try {
            turret.getClass().getMethod("setGunStack", ItemStack.class).invoke(turret, ItemStack.EMPTY);
            Object droppedObj = turret.getClass().getMethod("toItem").invoke(turret);
            if (droppedObj instanceof ItemStack stack && !stack.isEmpty()) {
                if (!sp.getInventory().add(stack)) {
                    sp.drop(stack, false);
                }
            }
            turret.discard();
            return true;
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] pickupTurretSafely failed: " + t);
            return false;
        }
    }

    private static boolean isGunOrVehicleProjectileDamage(net.minecraft.world.damagesource.DamageSource source, ServerPlayer shooter) {
        if (source == null) return false;
        Entity direct = source.getDirectEntity();
        if (direct != null) {
            ResourceLocation k = BuiltInRegistries.ENTITY_TYPE.getKey(direct.getType());
            if (k != null) {
                String ks = k.toString();
                if (ks.contains("tacz") || ks.contains("superbwarfare") || ks.contains("bullet")) return true;
            }
        }
        String msg = String.valueOf(source.getMsgId()).toLowerCase();
        if (msg.contains("tacz") || msg.contains("bullet") || msg.contains("gun")) return true;
        if (shooter != null) {
            ItemStack main = shooter.getMainHandItem();
            if (!main.isEmpty()) {
                ResourceLocation mk = BuiltInRegistries.ITEM.getKey(main.getItem());
                if (mk != null && "tacz:modern_kinetic_gun".equals(mk.toString())) return true;
            }
        }
        return false;
    }

    private static void onLivingChangeTarget(LivingChangeTargetEvent event) {
        if (event == null || event.getEntity() == null || event.getEntity().level().isClientSide()) return;
        LivingEntity entity = event.getEntity();
        LivingEntity target = event.getNewAboutToBeSetTarget();
        if (target == null) return;
        if (entity instanceof Player || target instanceof Player) return;
        if (StarfallServerHotpaths.isFriendlyDefender(entity) || StarfallServerHotpaths.isFriendlyDefender(target)) return;
        if (StarfallServerHotpaths.isHostileEnemy(entity) && StarfallServerHotpaths.isHostileEnemy(target)) {
            event.setNewAboutToBeSetTarget(null);
            event.setCanceled(true);
        }
    }

    private static void onLivingIncomingDamage(LivingIncomingDamageEvent event) {
        if (event.getEntity() == null || event.getEntity().level().isClientSide() || event.getSource() == null) return;
        if (event.getSource().is(DamageTypes.IN_WALL)) {
            CompoundTag relocPd = persistentTag(event.getEntity());
            long nowTick = event.getEntity().level().getGameTime();
            long safeUntil = relocPd.getLong("sb_reloc_safe_until");
            if (safeUntil > nowTick || (event.getEntity().getTags().contains("sb_reloc_safe") && safeUntil >= nowTick)) {
                event.setAmount(0.0f);
                event.setCanceled(true);
                return;
            }
        }
        if (StarfallServerHotpaths.shouldCancelFriendlyFire(event.getEntity(), event.getSource())) {
            event.setAmount(0.0f);
            event.setCanceled(true);
            return;
        }
        if (citadelAliveCache && !citadelLinkUnlockedCache) {
            Entity vic = event.getEntity();
            java.util.Set<String> vTags = vic.getTags();
            if (vTags != null && (vTags.contains("sb_citadel_boss") || vTags.contains("sb_citadel_guard"))) {
                Entity attCit = event.getSource().getEntity();
                if (attCit == null && event.getSource().getDirectEntity() instanceof Projectile prj && prj.getOwner() != null) {
                    attCit = prj.getOwner();
                }
                if (attCit instanceof Player || StarfallServerHotpaths.isFriendlyDefender(attCit)) {
                    event.setAmount(0.0f);
                    event.setCanceled(true);
                    if (attCit instanceof ServerPlayer spCit) {
                        long nowMs = System.currentTimeMillis();
                        Long prevMs = LAST_CITADEL_LOCK_MSG_MS.get(spCit.getUUID());
                        if (prevMs == null || (nowMs - prevMs) >= 2000L) {
                            LAST_CITADEL_LOCK_MSG_MS.put(spCit.getUUID(), nowMs);
                            spCit.displayClientMessage(Component.literal("§c§l[戰線封鎖] 敵方主堡受戰線補給護盾保護！請先打通至少一條直達主堡的前哨站連線！"), true);
                        }
                    }
                    return;
                }
            }
        }
        float dmg = event.getAmount();
        Entity attacker = event.getSource().getEntity();
        if (isPlayerTurret(attacker)) {
            int dmgLv = Math.max(0, Math.min(5, persistentTag(attacker).getInt("sb_tur_dmg_lv")));
            if (dmgLv > 0) {
                dmg *= (1.0f + 0.20f * dmgLv);
                event.setAmount(dmg);
            }
        } else if (attacker instanceof ServerPlayer sp && event.getEntity() != sp) {
            if (isGunOrVehicleProjectileDamage(event.getSource(), sp)) {
                CompoundTag pd = persistentTag(sp);
                int gunDmgLv = Math.max(0, Math.min(5, pd.getInt("sb_imp_gun_dmg_lv")));
                int critLv = Math.max(0, Math.min(3, pd.getInt("sb_imp_crit_lv")));
                int vampLv = Math.max(0, Math.min(3, pd.getInt("sb_imp_vamp_lv")));
                if (gunDmgLv > 0) {
                    dmg *= (1.0f + 0.12f * gunDmgLv);
                }
                if (critLv > 0 && ThreadLocalRandom.current().nextDouble() < (0.10 * critLv)) {
                    dmg *= 1.50f;
                }
                event.setAmount(dmg);
                if (vampLv > 0) {
                    long now = System.currentTimeMillis();
                    Long prev = LAST_VAMP_HEAL_MS.get(sp.getUUID());
                    if (prev == null || (now - prev) >= 1000L) {
                        LAST_VAMP_HEAL_MS.put(sp.getUUID(), now);
                        sp.heal(0.5f * vampLv);
                    }
                }
            }
        }

        if (event.getEntity() instanceof ServerPlayer victim) {
            int armLv = Math.max(0, Math.min(3, persistentTag(victim).getInt("sb_imp_armor_lv")));
            if (armLv > 0) {
                dmg *= Math.max(0.50f, 1.0f - 0.08f * armLv);
                event.setAmount(dmg);
            }
        }
    }

    private static void onPlayerClone(PlayerEvent.Clone event) {
        if (!(event.getEntity() instanceof ServerPlayer newP) || !(event.getOriginal() instanceof ServerPlayer oldP)) return;
        CompoundTag oldPd = persistentTag(oldP);
        CompoundTag newPd = persistentTag(newP);
        for (String key : IMPLANT_KEYS) {
            if (oldPd.contains(key)) {
                newPd.putInt(key, oldPd.getInt(key));
            }
        }
        applyPlayerImplantAttributes(newP);
    }

    private static void onPlayerLoggedIn(PlayerEvent.PlayerLoggedInEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp) {
            applyPlayerImplantAttributes(sp);
        }
    }

    private static void onPlayerRespawn(PlayerEvent.PlayerRespawnEvent event) {
        if (event.getEntity() instanceof ServerPlayer sp) {
            applyPlayerImplantAttributes(sp);
        }
    }

    public static void applyPlayerImplantAttributes(ServerPlayer sp) {
        if (sp == null) return;
        try {
            CompoundTag pd = persistentTag(sp);
            int hpLv = Math.max(0, Math.min(5, pd.getInt("sb_imp_hp_lv")));
            int spdLv = Math.max(0, Math.min(3, pd.getInt("sb_imp_speed_lv")));

            AttributeInstance maxHpAttr = sp.getAttribute(Attributes.MAX_HEALTH);
            if (maxHpAttr != null) {
                if (hpLv > 0) {
                    maxHpAttr.addOrReplacePermanentModifier(
                            new AttributeModifier(IMPLANT_HP_MOD_ID, 4.0 * hpLv, AttributeModifier.Operation.ADD_VALUE)
                    );
                } else {
                    maxHpAttr.removeModifier(IMPLANT_HP_MOD_ID);
                }
                if (sp.getHealth() > sp.getMaxHealth()) {
                    sp.setHealth(sp.getMaxHealth());
                }
            }

            AttributeInstance spdAttr = sp.getAttribute(Attributes.MOVEMENT_SPEED);
            if (spdAttr != null) {
                if (spdLv > 0) {
                    spdAttr.addOrReplacePermanentModifier(
                            new AttributeModifier(IMPLANT_SPD_MOD_ID, 0.06 * spdLv, AttributeModifier.Operation.ADD_MULTIPLIED_TOTAL)
                    );
                } else {
                    spdAttr.removeModifier(IMPLANT_SPD_MOD_ID);
                }
            }
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] applyPlayerImplantAttributes failed: " + t);
        }
    }

    private static boolean isCreeperShard(ItemStack stack) {
        if (stack == null || stack.isEmpty()) return false;
        ResourceLocation key = BuiltInRegistries.ITEM.getKey(stack.getItem());
        return key != null && "mutantmonsters:creeper_shard".equals(key.toString());
    }

    private static void onCreeperShardRightClick(PlayerInteractEvent.RightClickItem event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getEntity() instanceof ServerPlayer sp)) return;
        if (isCreeperShard(event.getItemStack())) {
            RECENT_SHARD_USES.put(sp.getUUID(), new ShardUse(sp.position(), System.currentTimeMillis()));
        }
    }

    private static boolean isCitadelArmoredBlock(String bid) {
        return "minecraft:obsidian".equals(bid)
                || "minecraft:crying_obsidian".equals(bid)
                || "superbwarfare:cemented_carbide_block".equals(bid)
                || "superbwarfare:tungsten_block".equals(bid)
                || "superbwarfare:steel_block".equals(bid)
                || "oritech:carbon_plating_block".equals(bid)
                || "oritech:iron_plating_block".equals(bid)
                || "minecraft:polished_blackstone_bricks".equals(bid)
                || "minecraft:polished_deepslate".equals(bid)
                || "fcp:hesco_dirt".equals(bid)
                || "superbwarfare:sandbag".equals(bid)
                || "minecraft:red_stained_glass".equals(bid);
    }

    private static boolean isC4OrHeavyExplosive(ExplosionEvent.Detonate event) {
        if (event == null || event.getExplosion() == null) return false;
        Entity direct = event.getExplosion().getDirectSourceEntity();
        Entity indirect = event.getExplosion().getIndirectSourceEntity();
        if (direct != null) {
            ResourceLocation k = BuiltInRegistries.ENTITY_TYPE.getKey(direct.getType());
            if (k != null && (k.toString().contains("c4") || k.toString().contains("bomb") || k.toString().contains("missile") || "minecraft:tnt".equals(k.toString()))) {
                return true;
            }
        }
        if (indirect instanceof LivingEntity le) {
            for (ItemStack hand : new ItemStack[]{le.getMainHandItem(), le.getOffhandItem()}) {
                if (hand == null || hand.isEmpty()) continue;
                ResourceLocation ik = BuiltInRegistries.ITEM.getKey(hand.getItem());
                if (ik != null && (ik.toString().contains("c4") || ik.toString().contains("detonator") || ik.toString().contains("rpg"))) {
                    return true;
                }
            }
        }
        return event.getExplosion().radius() >= 3.0f;
    }

    private static volatile boolean citadelAliveCache = false;
    private static volatile boolean citadelLinkUnlockedCache = false;
    private static volatile int citadelXCache = 0;
    private static volatile int citadelYCache = 64;
    private static volatile int citadelZCache = 0;
    private static final ConcurrentHashMap<UUID, Long> LAST_CITADEL_LOCK_MSG_MS = new ConcurrentHashMap<>();

    public static void setCitadelAnchor(boolean alive, int rx, int ry, int rz) {
        citadelAliveCache = alive;
        citadelXCache = rx;
        citadelYCache = ry;
        citadelZCache = rz;
    }

    public static void setCitadelLinkUnlocked(boolean unlocked) {
        citadelLinkUnlockedCache = unlocked;
    }

    /**
     * Allows C4 and siege explosives to breach reinforced Enemy Citadel blocks,
     * destroy turrets/shield pylons within 5.5m, and shatter the central beacon once shields drop.
     */
    public static int applyCitadelExplosionDamage(
            ServerLevel level,
            double ex,
            double ey,
            double ez,
            float radius,
            boolean isC4,
            List<BlockPos> affectedBlocks
    ) {
        return applyCitadelExplosionDamageAt(
                level,
                citadelXCache,
                citadelYCache,
                citadelZCache,
                citadelAliveCache,
                ex,
                ey,
                ez,
                radius,
                isC4,
                affectedBlocks
        );
    }

    public static int applyCitadelExplosionDamageSimple(
            ServerLevel level,
            int rx,
            int ry,
            int rz,
            boolean citadelAlive,
            double ex,
            double ey,
            double ez,
            double radius,
            boolean isC4
    ) {
        try {
            return applyCitadelExplosionDamageAt(
                    level, rx, ry, rz, citadelAlive, ex, ey, ez, (float) radius, isC4, null
            );
        } catch (Throwable t) {
            LOGGER.error("[StarfallStructurizeBridge] applyCitadelExplosionDamageSimple failed", t);
            return -1;
        }
    }

    public static int applyCitadelExplosionDamageAt(
            ServerLevel level,
            int rx,
            int ry,
            int rz,
            boolean citadelAlive,
            double ex,
            double ey,
            double ez,
            float radius,
            boolean isC4,
            List<BlockPos> affectedBlocks
    ) {
        if (!citadelAlive || level == null || !Level.OVERWORLD.equals(level.dimension())) return 0;
        double dxC = ex - rx;
        double dzC = ez - rz;
        if ((dxC * dxC + dzC * dzC) > (56.0 * 56.0)) return 0;

        int broken = 0;
        int[][] turretOffs = StarfallServerHotpaths.getCitadelTurretOffsets();
        for (int[] off : turretOffs) {
            int tx = rx + off[0];
            int ty = ry + off[1];
            int tz = rz + off[2];
            double dx = (tx + 0.5) - ex;
            double dy = (ty + 0.5) - ey;
            double dz = (tz + 0.5) - ez;
            if ((dx * dx + dy * dy + dz * dz) <= 30.25) {
                BlockPos tp = new BlockPos(tx, ty, tz);
                if (!level.getBlockState(tp).isAir()) {
                    level.setBlock(tp, Blocks.AIR.defaultBlockState(), 3);
                    level.sendParticles(ParticleTypes.EXPLOSION, tx + 0.5, ty + 0.5, tz + 0.5, 4, 0.3, 0.3, 0.3, 0.05);
                    broken++;
                }
            }
        }

        if (isC4 || radius >= 3.0f) {
            int cx = (int) Math.floor(ex);
            int cy = (int) Math.floor(ey);
            int cz = (int) Math.floor(ez);
            BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
            for (int bx = cx - 3; bx <= cx + 3; bx++) {
                for (int by = cy - 2; by <= cy + 3; by++) {
                    for (int bz = cz - 3; bz <= cz + 3; bz++) {
                        double dx = (bx + 0.5) - ex;
                        double dy = (by + 0.5) - ey;
                        double dz = (bz + 0.5) - ez;
                        if ((dx * dx + dy * dy + dz * dz) > 12.25) continue;
                        if (bx == rx && by == ry && bz == rz) continue;
                        mpos.set(bx, by, bz);
                        BlockState st = level.getBlockState(mpos);
                        if (st.isAir()) continue;
                        ResourceLocation bk = BuiltInRegistries.BLOCK.getKey(st.getBlock());
                        String bid = bk != null ? bk.toString() : "";
                        if (isCitadelArmoredBlock(bid)) {
                            level.setBlock(mpos, Blocks.AIR.defaultBlockState(), 3);
                            broken++;
                        }
                    }
                }
            }
        }

        BlockPos corePos = new BlockPos(rx, ry, rz);
        double cdx = (rx + 0.5) - ex;
        double cdy = (ry + 0.5) - ey;
        double cdz = (rz + 0.5) - ez;
        if ((cdx * cdx + cdy * cdy + cdz * cdz) <= 30.25) {
            int intactPylons = StarfallServerHotpaths.countIntactCitadelPylons(level, rx, ry, rz);
            if (intactPylons > 0) {
                if (affectedBlocks != null) {
                    affectedBlocks.remove(corePos);
                }
                Component shieldMsg = Component.literal("§c§l[主堡護盾防護] 仍有 §e" + intactPylons + "/4 §c座內城護盾雷射塔運作中！請先用 C4 炸毀四角護盾塔再爆破核心！");
                for (ServerPlayer sp : level.players()) {
                    if (sp != null && sp.isAlive()) {
                        double pdx = sp.getX() - ex;
                        double pdz = sp.getZ() - ez;
                        if ((pdx * pdx + pdz * pdz) <= (48.0 * 48.0)) {
                            sp.displayClientMessage(shieldMsg, true);
                        }
                    }
                }
            } else if (!level.getBlockState(corePos).isAir()) {
                level.setBlock(corePos, Blocks.AIR.defaultBlockState(), 3);
                level.sendParticles(ParticleTypes.EXPLOSION_EMITTER, rx + 0.5, ry + 1.0, rz + 0.5, 2, 0.5, 0.5, 0.5, 0.0);
                broken++;
            }
        }
        return broken;
    }

    private static boolean isLandmineExplosion(ServerLevel level, ExplosionEvent.Detonate event) {
        if (event == null || event.getExplosion() == null) return false;
        Entity direct = event.getExplosion().getDirectSourceEntity();
        Entity indirect = event.getExplosion().getIndirectSourceEntity();
        for (Entity src : new Entity[]{direct, indirect}) {
            if (src == null) continue;
            ResourceLocation k = BuiltInRegistries.ENTITY_TYPE.getKey(src.getType());
            String ks = k != null ? k.toString().toLowerCase() : "";
            String cls = src.getClass().getName().toLowerCase();
            if (ks.contains("landmine") || ks.contains("mine") || cls.contains("landmine")) {
                return true;
            }
        }
        if (direct == null && indirect == null) {
            if (event.getAffectedBlocks() != null) {
                for (BlockPos bp : event.getAffectedBlocks()) {
                    if (bp == null) continue;
                    ResourceLocation bk = BuiltInRegistries.BLOCK.getKey(level.getBlockState(bp).getBlock());
                    if (bk != null && "ballistix:landmine".equals(bk.toString())) {
                        return true;
                    }
                }
            }
            Vec3 center = event.getExplosion().center();
            int cx = (int) Math.floor(center.x);
            int cy = (int) Math.floor(center.y);
            int cz = (int) Math.floor(center.z);
            BlockPos.MutableBlockPos mpos = new BlockPos.MutableBlockPos();
            for (int dx = -2; dx <= 2; dx++) {
                for (int dy = -2; dy <= 2; dy++) {
                    for (int dz = -2; dz <= 2; dz++) {
                        mpos.set(cx + dx, cy + dy, cz + dz);
                        ResourceLocation bk = BuiltInRegistries.BLOCK.getKey(level.getBlockState(mpos).getBlock());
                        if (bk != null && "ballistix:landmine".equals(bk.toString())) {
                            return true;
                        }
                    }
                }
            }
            if (citadelAliveCache) {
                double dxC = center.x - citadelXCache;
                double dzC = center.z - citadelZCache;
                if ((dxC * dxC + dzC * dzC) <= (56.0 * 56.0)) {
                    return true;
                }
            }
        }
        return false;
    }

    private static void onExplosionDetonate(ExplosionEvent.Detonate event) {
        if (event.getLevel() == null || event.getLevel().isClientSide() || event.getExplosion() == null) return;
        boolean fromShard = false;
        Entity direct = event.getExplosion().getDirectSourceEntity();
        Entity indirect = event.getExplosion().getIndirectSourceEntity();
        if (direct instanceof LivingEntity leD && (isCreeperShard(leD.getMainHandItem()) || isCreeperShard(leD.getOffhandItem()))) {
            fromShard = true;
        }
        if (!fromShard && indirect instanceof LivingEntity leI && (isCreeperShard(leI.getMainHandItem()) || isCreeperShard(leI.getOffhandItem()))) {
            fromShard = true;
        }
        if (!fromShard && !RECENT_SHARD_USES.isEmpty()) {
            long now = System.currentTimeMillis();
            Vec3 center = event.getExplosion().center();
            var it = RECENT_SHARD_USES.entrySet().iterator();
            while (it.hasNext()) {
                ShardUse u = it.next().getValue();
                if (u == null || (now - u.timestampMs()) > 1500L) {
                    it.remove();
                    continue;
                }
                if (u.pos().distanceToSqr(center) <= 576.0) {
                    fromShard = true;
                    break;
                }
            }
        }
        if (fromShard) {
            event.getAffectedBlocks().clear();
            return;
        }
        if (event.getLevel() instanceof ServerLevel srvLevel) {
            boolean isLandmine = isLandmineExplosion(srvLevel, event);
            boolean isHostileMobExplosion = (direct != null && StarfallServerHotpaths.isHostileEnemy(direct) && !StarfallServerHotpaths.isFriendlyDefender(direct))
                    || (indirect != null && StarfallServerHotpaths.isHostileEnemy(indirect) && !StarfallServerHotpaths.isFriendlyDefender(indirect));
            if (isLandmine || isHostileMobExplosion) {
                MinecraftServer srv = srvLevel.getServer();
                if (event.getAffectedBlocks() != null) {
                    event.getAffectedBlocks().removeIf(pos -> pos == null || srv == null || !StarfallPlayerBlocksSavedData.isPlayerPlaced(srv, pos.getX(), pos.getY(), pos.getZ()));
                }
                if (event.getAffectedEntities() != null) {
                    event.getAffectedEntities().removeIf(e -> e != null && StarfallServerHotpaths.isHostileEnemy(e) && !StarfallServerHotpaths.isFriendlyDefender(e));
                }
                return;
            }
            Vec3 c = event.getExplosion().center();
            if (citadelAliveCache && !citadelLinkUnlockedCache) {
                double dxLock = c.x - citadelXCache;
                double dzLock = c.z - citadelZCache;
                if ((dxLock * dxLock + dzLock * dzLock) <= (56.0 * 56.0)) {
                    MinecraftServer srvLock = srvLevel.getServer();
                    if (event.getAffectedBlocks() != null) {
                        event.getAffectedBlocks().removeIf(pos -> pos == null || srvLock == null || !StarfallPlayerBlocksSavedData.isPlayerPlaced(srvLock, pos.getX(), pos.getY(), pos.getZ()));
                    }
                    if (event.getAffectedEntities() != null) {
                        event.getAffectedEntities().removeIf(e -> e != null && e.getTags() != null && (e.getTags().contains("sb_citadel_boss") || e.getTags().contains("sb_citadel_guard")));
                    }
                    Component lockMsg = Component.literal("§c§l[戰線封鎖] 必須先佔領至少一條由基地直達敵方主堡的據點連線，才能摧毀敵方主堡與護盾塔！");
                    for (ServerPlayer sp : srvLevel.players()) {
                        if (sp != null && sp.isAlive()) {
                            double pdx = sp.getX() - c.x;
                            double pdz = sp.getZ() - c.z;
                            if ((pdx * pdx + pdz * pdz) <= (64.0 * 64.0)) {
                                sp.displayClientMessage(lockMsg, true);
                            }
                        }
                    }
                    return;
                }
            }
            applyCitadelExplosionDamage(
                    srvLevel,
                    c.x,
                    c.y,
                    c.z,
                    event.getExplosion().radius(),
                    isC4OrHeavyExplosive(event),
                    event.getAffectedBlocks()
            );
        }
    }

    private static void stripImprovedMobsFromSelector(GoalSelector selector) {
        if (selector == null) return;
        List<Goal> bad = new ArrayList<>();
        for (WrappedGoal wg : selector.getAvailableGoals()) {
            if (wg != null && wg.getGoal() != null
                    && wg.getGoal().getClass().getName().toLowerCase().contains("improvedmobs")) {
                bad.add(wg.getGoal());
            }
        }
        for (Goal g : bad) {
            selector.removeGoal(g);
        }
    }

    public static void sanitizeRecruitGoals(Mob mob) {
        if (mob == null) return;
        String clsName = mob.getClass().getName();
        if (!clsName.startsWith("com.talhanation.recruits.")) return;
        try {
            if (MOB_GOAL_SELECTOR_FIELD != null) {
                stripImprovedMobsFromSelector((GoalSelector) MOB_GOAL_SELECTOR_FIELD.get(mob));
            }
            if (MOB_TARGET_SELECTOR_FIELD != null) {
                stripImprovedMobsFromSelector((GoalSelector) MOB_TARGET_SELECTOR_FIELD.get(mob));
            }
        } catch (Throwable ignored) {
        }
    }

    private static void onRecruitSanitizeGoals(EntityJoinLevelEvent event) {
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (event.getEntity() instanceof Mob mob) {
            sanitizeRecruitGoals(mob);
        }
    }

    private static void onServerStoppingFlush(ServerStoppingEvent event) {
        if (event != null && event.getServer() != null) {
            StarfallWarfrontStore.saveNow(event.getServer());
        }
    }

    private static void onServerStopped(ServerStoppedEvent event) {
        if (!EXIT_WATCHDOG_ARMED.compareAndSet(false, true)) {
            return;
        }
        LOGGER.info("[StarfallBastion] Dedicated server stopped; arming clean-exit watchdog (3s) to prevent non-daemon thread hang (e.g. ftbbackups2 Quartz).");
        Thread watchdog = new Thread(() -> {
            try {
                Thread.sleep(3000L);
            } catch (InterruptedException ignored) {
                return;
            }
            LOGGER.info("[StarfallBastion] Clean-exit watchdog invoking System.exit(0) after server stop.");
            Thread failsafe = new Thread(() -> {
                try {
                    Thread.sleep(3000L);
                } catch (InterruptedException ignored) {
                    return;
                }
                Runtime.getRuntime().halt(0);
            }, "Starfall-CleanExitFailsafe");
            failsafe.setDaemon(true);
            failsafe.start();
            System.exit(0);
        }, "Starfall-CleanExitWatchdog");
        watchdog.setDaemon(true);
        watchdog.start();
    }

    public static long queryHandlerCopper(IMoneyHandler holder) {
        if (holder == null) return 0L;
        long total = 0L;
        try {
            for (MoneyValue mv : holder.getStoredMoney().allValues()) {
                if (mv != null) {
                    total += mv.getCoreValue();
                }
            }
        } catch (Throwable ignored) {
        }
        return total;
    }

    public static long queryPlayerCopper(Player player) {
        if (player == null) return 0L;
        long total = StarfallVirtualEconomy.getBalance(player);
        try {
            total += queryHandlerCopper(MoneyAPI.getApi().GetPlayersMoneyHandler(player));
        } catch (Throwable ignored) {
        }
        try {
            total += queryHandlerCopper(MoneyAPI.getApi().GetContainersMoneyHandler(player.getInventory(), player));
        } catch (Throwable ignored) {
        }
        return total;
    }

    private static boolean tryExtractFrom(IMoneyHandler handler, Item copperItem, long amount, boolean simulate) {
        if (handler == null || amount <= 0L) return false;
        MoneyValue val = CoinValue.fromNumber("main", amount);
        if (val == null || val.isEmpty()) {
            val = CoinValue.fromItemOrValue(copperItem, (int) Math.min(Integer.MAX_VALUE, amount), amount);
        }
        if (!handler.getStoredMoney().containsValue(val)) return false;
        MoneyValue unpaid = handler.extractMoney(val, simulate);
        return unpaid == null || unpaid.isEmpty();
    }

    public static boolean chargePlayerCopper(Player player, long copperCost) {
        if (player == null || copperCost <= 0L) return false;
        try {
            long digitalBal = StarfallVirtualEconomy.getBalance(player);
            if (digitalBal >= copperCost && StarfallVirtualEconomy.deductBalance(player, copperCost)) {
                return true;
            }
            Item copperItem = BuiltInRegistries.ITEM.get(ResourceLocation.parse("lightmanscurrency:coin_copper"));
            IMoneyHandler playerHandler = MoneyAPI.getApi().GetPlayersMoneyHandler(player);
            IMoneyHandler invHandler = MoneyAPI.getApi().GetContainersMoneyHandler(player.getInventory(), player);
            long walletBal = queryHandlerCopper(playerHandler);
            long invBal = queryHandlerCopper(invHandler);
            if (digitalBal + walletBal + invBal < copperCost) {
                return false;
            }
            long remCost = copperCost;
            if (digitalBal > 0L) {
                long takeDig = Math.min(digitalBal, remCost);
                if (StarfallVirtualEconomy.deductBalance(player, takeDig)) {
                    remCost -= takeDig;
                }
            }
            if (remCost <= 0L) return true;
            if (tryExtractFrom(playerHandler, copperItem, remCost, true)
                    && tryExtractFrom(playerHandler, copperItem, remCost, false)) {
                return true;
            }
            if (tryExtractFrom(invHandler, copperItem, remCost, true)
                    && tryExtractFrom(invHandler, copperItem, remCost, false)) {
                return true;
            }
            if (walletBal > 0L && walletBal < remCost && (walletBal + invBal) >= remCost) {
                long rem = remCost - walletBal;
                if (tryExtractFrom(playerHandler, copperItem, walletBal, true)
                        && tryExtractFrom(invHandler, copperItem, rem, true)) {
                    boolean pOk = tryExtractFrom(playerHandler, copperItem, walletBal, false);
                    boolean iOk = pOk && tryExtractFrom(invHandler, copperItem, rem, false);
                    if (iOk) return true;
                }
            }
            return false;
        } catch (Throwable t) {
            LOGGER.warn("[StarfallBastion] Failed charging player copper: " + t);
            return false;
        }
    }

    static String formatCoins(long copper) {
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

    /** Guard server entities against non-finite coordinates that hang AI line-of-sight raycasts. */
    private static void onEntityTickPre(EntityTickEvent.Pre event) {
        if (event == null) return;
        Entity ent = event.getEntity();
        if (ent == null || ent.level().isClientSide()) return;
        double x = ent.getX();
        double y = ent.getY();
        double z = ent.getZ();
        if (Double.isFinite(x) && Double.isFinite(y) && Double.isFinite(z)) return;
        event.setCanceled(true);
        if (ent instanceof ServerPlayer sp) {
            BlockPos spawn = sp.serverLevel().getSharedSpawnPos();
            sp.teleportTo(spawn.getX() + 0.5, spawn.getY() + 1.0, spawn.getZ() + 0.5);
            LOGGER.warn("Teleported ServerPlayer {} from non-finite pos ({}, {}, {}) back to spawn", sp.getScoreboardName(), x, y, z);
        } else {
            LOGGER.warn("Discarded entity {} with non-finite pos ({}, {}, {}) before AI raycast", ent.getType(), x, y, z);
            ent.discard();
        }
    }

    // --- B-02 Ballistix Intercept + Radiation Wipe + Dynamic Silo/Citadel Tickets ---
    private static volatile AABB hqProtectionBounds = new AABB(-85.0, -64.0, -85.0, 85.0, 320.0, 85.0);
    private static volatile AABB citadelFoundationBounds = null;
    private static volatile BlockPos citadelStrikeCenter = null;
    private static volatile double citadelStrikeRadiusSq = 56.0 * 56.0;
    private static volatile java.util.function.Consumer<BlockPos> citadelNuclearStrikeCallback = null;
    private static volatile int postBlastRadWipeTicks = 0;

    private static void onPostBlastRadWipeTick(ServerTickEvent.Post event) {
        if (event == null || postBlastRadWipeTicks <= 0) return;
        postBlastRadWipeTicks--;
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        for (ServerLevel sl : srv.getAllLevels()) {
            try {
                RadiationSystem.wipeAllSources(sl);
            } catch (Throwable ignored) {
            }
        }
    }

    public static void setHqProtectionBounds(double minX, double minY, double minZ, double maxX, double maxY, double maxZ) {
        hqProtectionBounds = new AABB(minX, minY, minZ, maxX, maxY, maxZ);
    }

    public static void setCitadelFoundationBounds(double minX, double minY, double minZ, double maxX, double maxY, double maxZ) {
        citadelFoundationBounds = new AABB(minX, minY, minZ, maxX, maxY, maxZ);
    }

    public static void setCitadelStrikeTarget(BlockPos center, double radius, java.util.function.Consumer<BlockPos> onStrike) {
        citadelStrikeCenter = center == null ? null : center.immutable();
        citadelStrikeRadiusSq = Math.max(16.0, radius) * Math.max(16.0, radius);
        citadelNuclearStrikeCallback = onStrike;
    }

    public static void setBlastChunkTicket(ServerLevel level, BlockPos pos, boolean add) {
        if (level == null || pos == null) return;
        try {
            ChunkPos cp = new ChunkPos(pos);
            level.setChunkForced(cp.x, cp.z, add);
        } catch (Throwable ignored) {
        }
    }

    private static void onBallistixBlast(BlastEvent event) {
        if (event == null || !(event.world instanceof ServerLevel sl) || event.iExplosion == null) return;
        BlockPos pos = event.iExplosion.position;
        if (pos == null) return;

        // Clear all Voltaic/Ballistix radiation sources immediately + for 60 post-blast ticks
        postBlastRadWipeTicks = Math.max(postBlastRadWipeTicks, 60);
        try {
            RadiationSystem.wipeAllSources(sl);
        } catch (Throwable ignored) {
        }

        // Protect HQ core & foundations from accidental friendly or enemy Ballistix blasts
        AABB hq = hqProtectionBounds;
        if (hq != null && hq.inflate(16.0).contains(pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5)) {
            event.setCanceled(true);
            sl.playSound(null, pos, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.BLOCKS, 1.5f, 0.85f);
            return;
        }

        // Check Citadel direct nuclear/ICBM strike
        BlockPos citCenter = citadelStrikeCenter;
        if (citCenter != null) {
            double dx = (pos.getX() + 0.5) - (citCenter.getX() + 0.5);
            double dz = (pos.getZ() + 0.5) - (citCenter.getZ() + 0.5);
            if ((dx * dx + dz * dz) <= citadelStrikeRadiusSq) {
                java.util.function.Consumer<BlockPos> cb = citadelNuclearStrikeCallback;
                if (cb != null) {
                    try {
                        cb.accept(pos);
                    } catch (Throwable t) {
                        LOGGER.warn("[StarfallBastion] Citadel nuclear strike callback error: " + t);
                    }
                }
            }
        }

        // Protect AC4 Citadel structural foundation ring
        AABB citBox = citadelFoundationBounds;
        if (citBox != null && citBox.contains(pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5)) {
            IBlast blastType = event.iExplosion.getBlastType();
            String id = blastType != null && blastType.id() != null ? blastType.id().toString() : "";
            if (!id.contains("nuclear") && !id.contains("antimatter")) {
                event.setCanceled(true);
            }
        }
    }

    private static void onPortalSpawn(BlockEvent.PortalSpawnEvent event) {
        if (event != null) {
            event.setCanceled(true);
        }
    }

    public static boolean isInsideMasterOctagon(int dx, int dz, int pad) {
        // 4 external 13x14 gate road departure plazas
        if (Math.abs(dx) <= (6 + pad) && dz >= (-118 - pad) && dz <= (-104 + pad)) return true;
        if (Math.abs(dx) <= (6 + pad) && dz >= (112 - pad) && dz <= (126 + pad)) return true;
        if (dx >= (-146 - pad) && dx <= (-132 + pad) && dz >= (-8 - pad) && dz <= (4 + pad)) return true;
        if (dx >= (132 - pad) && dx <= (146 + pad) && dz >= (-8 - pad) && dz <= (4 + pad)) return true;
        if (dx < (-132 - pad) || dx > (132 + pad) || dz < (-104 - pad) || dz > (112 + pad)) return false;
        int diagPad = pad * 2;
        if (-dx - dz > (190 + diagPad)) return false;
        if (dx - dz > (190 + diagPad)) return false;
        if (-dx + dz > (198 + diagPad)) return false;
        if (dx + dz > (198 + diagPad)) return false;
        return true;
    }

    private static void clearBeInventoryQuiet(ServerLevel level, BlockPos pos, BlockState st) {
        if (st == null || st.isAir() || !st.hasBlockEntity()) return;
        try {
            BlockEntity be = level.getBlockEntity(pos);
            if (be instanceof net.minecraft.world.Clearable cl) {
                cl.clearContent();
            }
            if (be instanceof net.minecraft.world.Container cont) {
                cont.clearContent();
            }
            level.removeBlockEntity(pos);
        } catch (Throwable ignored) {
        }
    }

    /** Fast compiled volume clear (flag=50, zero item drops) for hot-swapping Master Base facility & perimeter slots. */
    public static int clearVolumeSuppressDrops(
            ServerLevel level,
            int x0, int y0, int z0,
            int x1, int y1, int z1,
            boolean restoreSubfloor,
            int deckSurfaceY
    ) {
        if (level == null) return 0;
        int minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
        int minY = Math.max(level.getMinBuildHeight() + 1, Math.min(y0, y1));
        int maxY = Math.min(level.getMaxBuildHeight() - 1, Math.max(y0, y1));
        int minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
        for (int cx = (minX >> 4); cx <= (maxX >> 4); cx++) {
            for (int cz = (minZ >> 4); cz <= (maxZ >> 4); cz++) {
                try {
                    level.getChunk(cx, cz);
                } catch (Throwable ignored) {
                }
            }
        }
        BlockState air = Blocks.AIR.defaultBlockState();
        BlockState deepslate = Blocks.DEEPSLATE.defaultBlockState();
        BlockState tuff = Blocks.TUFF.defaultBlockState();
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        int changed = 0;
        for (int x = minX; x <= maxX; x++) {
            for (int z = minZ; z <= maxZ; z++) {
                for (int y = maxY; y >= minY; y--) {
                    mp.set(x, y, z);
                    BlockState cur = level.getBlockState(mp);
                    if (restoreSubfloor && y <= deckSurfaceY) {
                        BlockState target = (y == deckSurfaceY) ? tuff : deepslate;
                        if (cur != target) {
                            clearBeInventoryQuiet(level, mp, cur);
                            level.setBlock(mp, target, 50);
                            changed++;
                        }
                    } else if (!cur.isAir()) {
                        clearBeInventoryQuiet(level, mp, cur);
                        level.setBlock(mp, air, 50);
                        changed++;
                    }
                }
            }
        }
        return changed;
    }

    /** Fast compiled grading & foundation skirt builder for the 307x259 octagonal Master Compound + 4 Gate Departure Plazas. */
    public static int gradeOctagonalMasterCompound(ServerLevel level, int cx, int cy, int cz, boolean isSea) {
        if (level == null) return 0;
        int minCx = (cx - 156) >> 4, maxCx = (cx + 156) >> 4;
        int minCz = (cz - 128) >> 4, maxCz = (cz + 136) >> 4;
        for (int ccx = minCx; ccx <= maxCx; ccx++) {
            for (int ccz = minCz; ccz <= maxCz; ccz++) {
                try {
                    level.getChunk(ccx, ccz);
                } catch (Throwable ignored) {
                }
            }
        }
        BlockState air = Blocks.AIR.defaultBlockState();
        BlockState deepslate = Blocks.DEEPSLATE.defaultBlockState();
        BlockState dsBricks = Blocks.DEEPSLATE_BRICKS.defaultBlockState();
        BlockState iron = Blocks.IRON_BLOCK.defaultBlockState();
        BlockState grass = Blocks.GRASS_BLOCK.defaultBlockState();
        BlockState dirt = Blocks.DIRT.defaultBlockState();
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        int minBuildY = Math.max(level.getMinBuildHeight() + 2, -56);
        int topClearY = Math.min(level.getMaxBuildHeight() - 2, cy + 56);
        int touchedCols = 0;

        for (int dx = -154; dx <= 154; dx++) {
            int wx = cx + dx;
            for (int dz = -126; dz <= 134; dz++) {
                if (!isInsideMasterOctagon(dx, dz, 8)) continue;
                int wz = cz + dz;
                boolean inCore = isInsideMasterOctagon(dx, dz, 0);
                boolean onRim = inCore && !isInsideMasterOctagon(dx, dz, -2);
                touchedCols++;

                if (inCore) {
                    for (int y = topClearY; y >= cy - 1; y--) {
                        mp.set(wx, y, wz);
                        BlockState cur = level.getBlockState(mp);
                        if (!cur.isAir()) {
                            clearBeInventoryQuiet(level, mp, cur);
                            level.setBlock(mp, air, 50);
                        }
                    }
                    if (isSea) {
                        for (int y = cy - 2; y >= cy - 4; y--) {
                            mp.set(wx, y, wz);
                            level.setBlock(mp, (y == cy - 2 && onRim) ? iron : dsBricks, 50);
                        }
                        if (onRim ? ((Math.abs(dx) + Math.abs(dz)) % 8 == 0) : (Math.abs(dx) % 16 == 0 && Math.abs(dz) % 16 == 0)) {
                            for (int y = cy - 5; y >= Math.max(30, minBuildY); y--) {
                                mp.set(wx, y, wz);
                                BlockState st = level.getBlockState(mp);
                                if (!st.isAir() && st.getFluidState().isEmpty() && st.isSolidRender(level, mp)) break;
                                level.setBlock(mp, (y % 4 == 0) ? iron : dsBricks, 50);
                            }
                        }
                    } else {
                        int minSubY = Math.max(minBuildY, cy - 17);
                        for (int y = cy - 2; y >= minBuildY; y--) {
                            mp.set(wx, y, wz);
                            BlockState cur = level.getBlockState(mp);
                            boolean solidGround = !cur.isAir() && cur.getFluidState().isEmpty() && cur.isSolidRender(level, mp);
                            if (y < minSubY && solidGround) {
                                break;
                            }
                            if (!solidGround || onRim) {
                                clearBeInventoryQuiet(level, mp, cur);
                                level.setBlock(mp, onRim ? dsBricks : deepslate, 50);
                            }
                        }
                    }
                } else if (!isSea) {
                    // Smooth 1:2 outer transition apron (pad 1..8) outside walls & gate departure plazas
                    int band = 1;
                    while (band < 8 && !isInsideMasterOctagon(dx, dz, band)) band++;
                    int rise = Math.max(0, band / 2);
                    int maxTerY = cy - 1 + rise;
                    int minTerY = cy - 1 - rise;
                    // Clear foliage, fluids, and cut steep overhanging terrain above maxTerY
                    for (int y = topClearY; y > maxTerY; y--) {
                        mp.set(wx, y, wz);
                        BlockState cur = level.getBlockState(mp);
                        if (!cur.isAir()) {
                            clearBeInventoryQuiet(level, mp, cur);
                            level.setBlock(mp, air, 50);
                        }
                    }
                    mp.set(wx, maxTerY, wz);
                    BlockState topSt = level.getBlockState(mp);
                    if (!topSt.isAir() && topSt.getFluidState().isEmpty() && topSt != grass && band >= 3) {
                        level.setBlock(mp, grass, 50);
                    }
                    // Fill steep drops below minTerY so gate approaches never drop off cliffs
                    mp.set(wx, minTerY, wz);
                    BlockState lowSt = level.getBlockState(mp);
                    if (lowSt.isAir()) {
                        for (int y = minTerY; y >= Math.max(minBuildY, cy - 24); y--) {
                            mp.set(wx, y, wz);
                            BlockState cur = level.getBlockState(mp);
                            if (!cur.isAir() && cur.getFluidState().isEmpty() && cur.isSolidRender(level, mp)) break;
                            level.setBlock(mp, (y == minTerY) ? (band <= 2 ? dsBricks : grass) : (band <= 2 ? deepslate : dirt), 50);
                        }
                    }
                }
            }
        }
        return touchedCols;
    }

    /**
     * Eradicates residual mountain water/waterlogging inside a stamped system building AND
     * activates Create kinetic decorations (water_wheel -> creative_motor, plus axis-aligned
     * creative_motor attachment for unpowered flywheel/cogwheel/fan/bearing clusters).
     */
    private static final java.util.List<java.util.AbstractMap.SimpleEntry<ServerLevel, BlockPos>> PENDING_DOOR_SYNCS =
            new java.util.concurrent.CopyOnWriteArrayList<>();

    private static void onDoorRightClickBlock(PlayerInteractEvent.RightClickBlock event) {
        if (event.isCanceled()) return;
        if (event.getLevel() == null || event.getLevel().isClientSide()) return;
        if (!(event.getLevel() instanceof ServerLevel sl)) return;
        BlockPos pos = event.getPos();
        BlockState st = sl.getBlockState(pos);
        if (st.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.DOUBLE_BLOCK_HALF)
                && st.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.OPEN)) {
            PENDING_DOOR_SYNCS.add(new java.util.AbstractMap.SimpleEntry<>(sl, pos.immutable()));
        }
    }

    private static void onDoorSyncServerTick(ServerTickEvent.Post event) {
        if (PENDING_DOOR_SYNCS.isEmpty()) return;
        java.util.List<java.util.AbstractMap.SimpleEntry<ServerLevel, BlockPos>> batch =
                new java.util.ArrayList<>(PENDING_DOOR_SYNCS);
        PENDING_DOOR_SYNCS.clear();
        for (java.util.AbstractMap.SimpleEntry<ServerLevel, BlockPos> entry : batch) {
            ServerLevel sl = entry.getKey();
            BlockPos pos = entry.getValue();
            if (sl == null || pos == null || !sl.isLoaded(pos)) continue;
            syncDoorPairAt(sl, pos, false);
        }
    }

    private static boolean syncDoorPairAt(ServerLevel level, BlockPos pos, boolean preferLower) {
        BlockState st = level.getBlockState(pos);
        if (!st.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.DOUBLE_BLOCK_HALF)) {
            return false;
        }
        var halfProp = net.minecraft.world.level.block.state.properties.BlockStateProperties.DOUBLE_BLOCK_HALF;
        var half = st.getValue(halfProp);
        BlockPos otherPos = (half == net.minecraft.world.level.block.state.properties.DoubleBlockHalf.LOWER)
                ? pos.above() : pos.below();
        if (!level.isLoaded(otherPos)) return false;
        BlockState other = level.getBlockState(otherPos);
        if (other.getBlock() != st.getBlock() || !other.hasProperty(halfProp)) return false;
        if (other.getValue(halfProp) == half) return false;
        BlockState master = preferLower
                ? ((half == net.minecraft.world.level.block.state.properties.DoubleBlockHalf.LOWER) ? st : other)
                : st;
        BlockPos slavePos = (master == st) ? otherPos : pos;
        BlockState slaveCur = (master == st) ? other : st;
        var slaveHalf = (master.getValue(halfProp) == net.minecraft.world.level.block.state.properties.DoubleBlockHalf.LOWER)
                ? net.minecraft.world.level.block.state.properties.DoubleBlockHalf.UPPER
                : net.minecraft.world.level.block.state.properties.DoubleBlockHalf.LOWER;
        BlockState synced = master.setValue(halfProp, slaveHalf);
        if (!synced.equals(slaveCur)) {
            level.setBlock(slavePos, synced, 18);
            return true;
        }
        return false;
    }

    public static int activateKineticDeco(ServerLevel level, int x0, int y0, int z0, int x1, int y1, int z1) {
        if (level == null) return 0;
        net.minecraft.world.level.block.Block waterWheelBlk = BuiltInRegistries.BLOCK.get(ResourceLocation.parse("create:water_wheel"));
        net.minecraft.world.level.block.Block motorBlk = BuiltInRegistries.BLOCK.get(ResourceLocation.parse("create:creative_motor"));
        net.minecraft.world.level.block.Block redstoneLinkBlk = BuiltInRegistries.BLOCK.get(ResourceLocation.parse("create:redstone_link"));
        BlockState air = Blocks.AIR.defaultBlockState();

        int minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
        int minY = Math.max(level.getMinBuildHeight(), Math.min(y0, y1));
        int maxY = Math.min(level.getMaxBuildHeight() - 1, Math.max(y0, y1));
        int minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
        BlockPos.MutableBlockPos mp = new BlockPos.MutableBlockPos();
        BlockPos.MutableBlockPos np = new BlockPos.MutableBlockPos();
        java.util.HashSet<Long> poweredCells = new java.util.HashSet<>();
        int activated = 0;

        // Pass 1: Strip any residual water / waterlogged=true inside stamped building volume
        for (int x = minX; x <= maxX; x++) {
            for (int z = minZ; z <= maxZ; z++) {
                if (!level.isLoaded(mp.set(x, minY, z))) continue;
                for (int y = minY; y <= maxY; y++) {
                    mp.set(x, y, z);
                    BlockState st = level.getBlockState(mp);
                    if (st.getBlock() == Blocks.WATER || (redstoneLinkBlk != Blocks.AIR && st.getBlock() == redstoneLinkBlk)) {
                        level.setBlock(mp, air, 50);
                    } else if (st.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.WATERLOGGED)
                            && Boolean.TRUE.equals(st.getValue(net.minecraft.world.level.block.state.properties.BlockStateProperties.WATERLOGGED))) {
                        level.setBlock(mp, st.setValue(net.minecraft.world.level.block.state.properties.BlockStateProperties.WATERLOGGED, false), 50);
                    }
                    if (st.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.DOUBLE_BLOCK_HALF)
                            && st.getValue(net.minecraft.world.level.block.state.properties.BlockStateProperties.DOUBLE_BLOCK_HALF)
                                == net.minecraft.world.level.block.state.properties.DoubleBlockHalf.LOWER) {
                        syncDoorPairAt(level, mp, true);
                    }
                }
            }
        }

        if (motorBlk == Blocks.AIR) return 0;

        java.util.Set<String> kineticPaths = java.util.Set.of(
                "shaft", "cogwheel", "large_cogwheel", "gearbox", "vertical_gearbox",
                "gearshift", "clutch", "encased_chain_drive", "adjustable_chain_gearshift",
                "flywheel", "encased_fan", "mechanical_bearing", "windmill_bearing",
                "clockwork_bearing", "sticky_mechanical_piston", "mechanical_piston",
                "gantry_shaft", "rope_pulley", "belt"
        );

        // Pass 2: Replace dry create:water_wheel with axis-aligned create:creative_motor facing a real kinetic block,
        // and attach axis-aligned create:creative_motor to unpowered kinetic clusters.
        for (int x = minX; x <= maxX; x++) {
            for (int z = minZ; z <= maxZ; z++) {
                if (!level.isLoaded(mp.set(x, minY, z))) continue;
                for (int y = minY; y <= maxY; y++) {
                    mp.set(x, y, z);
                    BlockState st = level.getBlockState(mp);
                    if (st.getBlock() == waterWheelBlk && waterWheelBlk != Blocks.AIR) {
                        net.minecraft.core.Direction bestDir = net.minecraft.core.Direction.UP;
                        boolean foundKinetic = false;
                        for (net.minecraft.core.Direction d : net.minecraft.core.Direction.values()) {
                            np.set(x + d.getStepX(), y + d.getStepY(), z + d.getStepZ());
                            ResourceLocation nid = BuiltInRegistries.BLOCK.getKey(level.getBlockState(np).getBlock());
                            if (nid != null && "create".equals(nid.getNamespace()) && kineticPaths.contains(nid.getPath())) {
                                bestDir = d;
                                foundKinetic = true;
                                break;
                            }
                        }
                        if (!foundKinetic && st.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.AXIS)) {
                            net.minecraft.core.Direction.Axis ax = st.getValue(net.minecraft.world.level.block.state.properties.BlockStateProperties.AXIS);
                            bestDir = (ax == net.minecraft.core.Direction.Axis.X) ? net.minecraft.core.Direction.EAST
                                    : (ax == net.minecraft.core.Direction.Axis.Z ? net.minecraft.core.Direction.SOUTH : net.minecraft.core.Direction.UP);
                        }
                        BlockState mState = motorBlk.defaultBlockState();
                        if (mState.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.FACING)) {
                            mState = mState.setValue(net.minecraft.world.level.block.state.properties.BlockStateProperties.FACING, bestDir);
                        }
                        level.setBlock(mp, mState, 3);
                        level.blockUpdated(mp, motorBlk);
                        poweredCells.add((((long) (x >> 3)) << 40) ^ (((long) (y >> 3)) << 20) ^ ((long) (z >> 3) & 0xFFFFFL));
                        activated++;
                        continue;
                    }
                    ResourceLocation id = BuiltInRegistries.BLOCK.getKey(st.getBlock());
                    if (id == null || !"create".equals(id.getNamespace())) continue;
                    String path = id.getPath();
                    if (!path.equals("flywheel") && !path.equals("encased_fan") && !path.equals("cogwheel")
                            && !path.equals("large_cogwheel") && !path.equals("mechanical_bearing")
                            && !path.equals("shaft") && !path.equals("gearbox") && !path.equals("gearshift")
                            && !path.equals("encased_chain_drive") && !path.equals("gantry_shaft")) {
                        continue;
                    }
                    long cellKey = (((long) (x >> 3)) << 40) ^ (((long) (y >> 3)) << 20) ^ ((long) (z >> 3) & 0xFFFFFL);
                    if (poweredCells.contains(cellKey)) continue;
                    net.minecraft.core.Direction[] axisDirs;
                    if (st.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.AXIS)) {
                        net.minecraft.core.Direction.Axis ax = st.getValue(net.minecraft.world.level.block.state.properties.BlockStateProperties.AXIS);
                        axisDirs = (ax == net.minecraft.core.Direction.Axis.X)
                                ? new net.minecraft.core.Direction[]{net.minecraft.core.Direction.EAST, net.minecraft.core.Direction.WEST}
                                : (ax == net.minecraft.core.Direction.Axis.Z
                                ? new net.minecraft.core.Direction[]{net.minecraft.core.Direction.SOUTH, net.minecraft.core.Direction.NORTH}
                                : new net.minecraft.core.Direction[]{net.minecraft.core.Direction.DOWN, net.minecraft.core.Direction.UP});
                    } else if (st.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.FACING)) {
                        net.minecraft.core.Direction f = st.getValue(net.minecraft.world.level.block.state.properties.BlockStateProperties.FACING);
                        axisDirs = new net.minecraft.core.Direction[]{f.getOpposite()};
                    } else {
                        axisDirs = new net.minecraft.core.Direction[]{net.minecraft.core.Direction.DOWN};
                    }
                    for (net.minecraft.core.Direction d : axisDirs) {
                        np.set(x + d.getStepX(), y + d.getStepY(), z + d.getStepZ());
                        BlockState nSt = level.getBlockState(np);
                        if (nSt.isAir()) {
                            BlockState mState = motorBlk.defaultBlockState();
                            if (mState.hasProperty(net.minecraft.world.level.block.state.properties.BlockStateProperties.FACING)) {
                                mState = mState.setValue(net.minecraft.world.level.block.state.properties.BlockStateProperties.FACING, d.getOpposite());
                            }
                            level.setBlock(np, mState, 3);
                            level.blockUpdated(np, motorBlk);
                            poweredCells.add(cellKey);
                            activated++;
                            break;
                        }
                    }
                }
            }
        }
        return activated;
    }
}
