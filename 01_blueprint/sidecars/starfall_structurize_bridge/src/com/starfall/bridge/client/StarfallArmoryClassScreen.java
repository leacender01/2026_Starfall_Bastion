package com.starfall.bridge.client;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.blaze3d.platform.InputConstants;
import com.starfall.bridge.StarfallHoloNetwork;
import com.tacz.guns.api.item.IGun;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.SubscribeEvent;
import net.neoforged.fml.common.EventBusSubscriber;
import net.neoforged.neoforge.client.event.InputEvent;
import net.neoforged.neoforge.client.event.RegisterKeyMappingsEvent;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

/**
 * M5 Surface 1: Armory & Class Rig Screen + Field (Z) Attachment Quick-Swap.
 * - 4-Class Switch (equipClassRig): assault, sapper, medic, heavy
 * - 1-Click Smart Caliber Ammo & Unbreakable Armor Plate Refill
 * - Free Attachment Modding (Scope, Muzzle, Grip, Mag)
 * - Keybind (Z) instant field sight / suppressor quick-swap
 */
public final class StarfallArmoryClassScreen extends Screen {
    private static final String[] CLASSES = {"assault", "sapper", "medic", "heavy"};
    private static final String[] CLASS_NAMES = {"突擊兵 Assault", "工兵 Sapper", "醫護兵 Medic", "重裝兵 Heavy"};
    private static final String[] SIGHTS = {"tacz:sight_sro_dot", "tacz:scope_acog_ta31", ""};
    private static final String[] SIGHT_NAMES = {"紅點瞄具 SRO", "ACOG 4x 瞄具", "卸下瞄具"};
    private static final String[] MUZZLES = {"tacz:muzzle_silence_mirage", "tacz:muzzle_compensator_trident", ""};
    private static final String[] MUZZLE_NAMES = {"幻影消音器", "制退補償器", "卸下槍口"};

    public static final KeyMapping KEY_FIELD_QUICK_SWAP = new KeyMapping(
            "key.starfall.quick_swap_attachment",
            InputConstants.Type.KEYSYM,
            GLFW.GLFW_KEY_Z,
            "key.categories.starfall_bastion"
    );

    private final BlockPos terminalPos;
    private String currentClass = "assault";
    private long copper = 0L;

    public StarfallArmoryClassScreen(BlockPos pos, String snapshotJson) {
        super(Component.literal("兵工廠與戰術配裝終端"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        try {
            if (snapshotJson != null && !snapshotJson.isEmpty()) {
                JsonObject obj = JsonParser.parseString(snapshotJson).getAsJsonObject();
                if (obj.has("playerClass")) currentClass = obj.get("playerClass").getAsString();
                if (obj.has("copper")) copper = obj.get("copper").getAsLong();
            }
        } catch (Throwable ignored) {
        }
    }

    @EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT, bus = EventBusSubscriber.Bus.MOD)
    public static final class ModBus {
        @SubscribeEvent
        public static void onRegisterKeys(RegisterKeyMappingsEvent event) {
            event.register(KEY_FIELD_QUICK_SWAP);
        }
    }

    @EventBusSubscriber(modid = "starfall_structurize_bridge", value = Dist.CLIENT)
    public static final class GameBus {
        @SubscribeEvent
        public static void onKeyInput(InputEvent.Key event) {
            Minecraft mc = Minecraft.getInstance();
            if (mc.player == null || mc.screen != null) return;
            if (KEY_FIELD_QUICK_SWAP.consumeClick()) {
                if (IGun.mainhandHoldGun(mc.player)) {
                    String mode = Screen.hasShiftDown() ? "muzzle" : "scope";
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "armory", "field_quick_swap", mc.player.blockPosition(), -1,
                            "{\"mode\":\"" + mode + "\"}"
                    ));
                }
            }
        }
    }

    private int panelW() {
        return Math.min(400, Math.max(280, this.width - 16));
    }

    private int panelH() {
        return Math.min(256, Math.max(210, this.height - 14));
    }

    @Override
    protected void init() {
        this.clearWidgets();
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;

        this.addRenderableWidget(Button.builder(Component.literal("✕"), b -> this.onClose())
                .bounds(px + pw - 26, py + 4, 20, 18).build());

        int gapX = 8;
        int clsW = (pw - 32 - gapX) / 2;
        int clsY = py + 48;
        int clsH = 22;
        for (int i = 0; i < CLASSES.length; i++) {
            final String clsId = CLASSES[i];
            String label = (clsId.equals(currentClass) ? "★ " : "") + CLASS_NAMES[i];
            this.addRenderableWidget(Button.builder(Component.literal(label), b -> {
                this.currentClass = clsId;
                sendAction("switch_class", "{\"classId\":\"" + clsId + "\"}");
                this.init();
            }).bounds(px + 16 + (i % 2) * (clsW + gapX), clsY + (i / 2) * 26, clsW, clsH).build());
        }

        // 1-Click Smart Caliber Ammo & Unbreakable Armor Plate Refill
        int refillY = clsY + 56;
        this.addRenderableWidget(Button.builder(Component.literal("⚡ 一鍵智能補彈＋防彈插板補滿"), b -> {
            sendAction("refill_smart", "{}");
        }).bounds(px + 16, refillY, pw - 32, 24).build());

        // Free Attachment Modding (Scopes & Muzzles)
        int attGap = 5;
        int attW = (pw - 32 - attGap * 2) / 3;
        int scopeY = refillY + 42;
        int muzzleY = scopeY + 26;
        for (int i = 0; i < SIGHTS.length; i++) {
            final String att = SIGHTS[i];
            this.addRenderableWidget(Button.builder(Component.literal(SIGHT_NAMES[i]), b -> {
                sendAction("toggle_attachment", "{\"slot\":\"SCOPE\",\"attachmentId\":\"" + att + "\"}");
            }).bounds(px + 16 + i * (attW + attGap), scopeY, attW, 22).build());
        }
        for (int i = 0; i < MUZZLES.length; i++) {
            final String att = MUZZLES[i];
            this.addRenderableWidget(Button.builder(Component.literal(MUZZLE_NAMES[i]), b -> {
                sendAction("toggle_attachment", "{\"slot\":\"MUZZLE\",\"attachmentId\":\"" + att + "\"}");
            }).bounds(px + 16 + i * (attW + attGap), muzzleY, attW, 22).build());
        }
    }

    private void sendAction(String actionId, String json) {
        PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                "armory", actionId, this.terminalPos, -1, json
        ));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        gfx.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
    }

    @Override
    public void render(GuiGraphics gfx, int mouseX, int mouseY, float partialTick) {
        renderBackground(gfx, mouseX, mouseY, partialTick);
        int pw = panelW();
        int ph = panelH();
        int px = (this.width - pw) / 2;
        int py = (this.height - ph) / 2;
        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, StarfallCelesTheme.GREEN);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 24, StarfallCelesTheme.GREEN, true);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, "戰術軍械兵工廠 — 職業切換 & 免費改槍", pw - 40),
                px + 12, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);

        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                "當前職業: " + currentClass.toUpperCase() + " | 銅幣: " + StarfallHudClient.formatCoins(copper), pw - 32),
                px + 16, py + 34, StarfallCelesTheme.TEXT, false);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                "免費配件改裝槽 (野外按 [Z] 速切瞄具，[Shift+Z] 速切槍口)：", pw - 32),
                px + 16, py + 134, StarfallCelesTheme.CYAN_INFO, false);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                "註：無線電／實戰補彈依主副手槍枝自動偵測口徑與補充防彈插板。", pw - 32),
                px + 16, py + ph - 18, StarfallCelesTheme.GRAY, false);
        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
