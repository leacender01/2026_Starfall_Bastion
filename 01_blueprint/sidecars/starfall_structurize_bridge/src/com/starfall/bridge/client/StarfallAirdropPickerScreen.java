package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

public final class StarfallAirdropPickerScreen extends Screen {
    private static final class AirdropOption {
        final String keyLabel;
        final String title;
        final String summary;
        final String extra;
        final int accentRgb;
        final String command;

        AirdropOption(String keyLabel, String title, String summary, String extra, int accentRgb, String command) {
            this.keyLabel = keyLabel;
            this.title = title;
            this.summary = summary;
            this.extra = extra;
            this.accentRgb = accentRgb;
            this.command = command;
        }
    }

    private static final AirdropOption[] OPTIONS = new AirdropOption[] {
            new AirdropOption("[1]", "彈藥火力空投", "9mm / 5.56 / 7.62 / 12g", "含 .308 與破片手榴彈", 0xF59E0B, "bastion radial supply_ammo"),
            new AirdropOption("[2]", "醫療防彈空投", "醫療包×4・防彈插板×6", "金蘋果・強化治療／抗性藥水", 0x4ADE80, "bastion radial supply_medical"),
            new AirdropOption("[3]", "建材礦物空投", "鐵/銅/紅石/煤・深板岩磚", "沙包・Lv2+ 附鉑/鎳戰略礦", 0x38BDF8, "bastion radial supply_materials"),
            new AirdropOption("[4]", "重裝爆破空投", "HE砲彈・RPG火箭彈・迫擊砲彈", "地雷・載具大電池・重裝彈藥", 0xF87171, "bastion radial supply_ordnance")
    };

    private int hoveredCard = -1;
    private boolean hoveredClose = false;

    public StarfallAirdropPickerScreen() {
        super(Component.literal("選擇戰術空投種類"));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        // Zero blur shader overlay so battlefield remains sharp behind picker
    }

    @Override
    public void render(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        int panelW = Math.min(380, this.width - 16);
        int panelH = Math.min(236, this.height - 14);
        int left = (this.width - panelW) / 2;
        int top = (this.height - panelH) / 2;

        // CelesTech OS Industrial Gunmetal Chassis + Amber-Orange Tactical Accents
        gg.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
        StarfallCelesTheme.drawChassis(gg, left, top, panelW, panelH, StarfallCelesTheme.ACCENT);
        StarfallCelesTheme.drawHeaderBar(gg, left, top, panelW, 28, StarfallCelesTheme.ACCENT, false);

        gg.drawString(this.font, trimToFit("§6§l[CelesTech 緊急空投] §f選擇補給箱種類（1 鐵幣 / 信標・零雷擊）", panelW - 24), left + 10, top + 10, StarfallCelesTheme.TEXT_BRIGHT);

        hoveredCard = -1;
        int gapX = 10;
        int gapY = 10;
        int cardW = (panelW - 20 - gapX) / 2;
        int startX = left + 10;
        int startY = top + 38;
        int footY = top + panelH - 30;
        int cardH = Math.max(54, Math.min(66, (footY - 8 - startY - gapY) / 2));

        for (int i = 0; i < OPTIONS.length; i++) {
            int colIdx = i % 2;
            int rowIdx = i / 2;
            int cx0 = startX + colIdx * (cardW + gapX);
            int cy0 = startY + rowIdx * (cardH + gapY);
            boolean hov = (mouseX >= cx0 && mouseX < cx0 + cardW && mouseY >= cy0 && mouseY < cy0 + cardH);
            if (hov) hoveredCard = i;

            AirdropOption opt = OPTIONS[i];
            int accent = 0xFF000000 | opt.accentRgb;
            int bg = hov ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG;
            int brd = hov ? accent : StarfallCelesTheme.STEEL_BORDER;

            gg.fill(cx0, cy0, cx0 + cardW, cy0 + cardH, bg);
            StarfallCelesTheme.drawOutline(gg, cx0, cy0, cardW, cardH, brd);
            gg.fill(cx0, cy0, cx0 + cardW, cy0 + 3, accent);
            if (hov) {
                StarfallCelesTheme.drawCornerBrackets(gg, cx0, cy0, cardW, cardH, 6, accent);
            }

            int badgeW = StarfallCelesTheme.drawPillBadge(gg, this.font, opt.keyLabel, cx0 + cardW - 6, cy0 + 6, accent, accent);
            gg.drawString(this.font, trimToFit(opt.title, cardW - 20 - badgeW), cx0 + 8, cy0 + 8, StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawString(this.font, trimToFit(opt.summary, cardW - 14), cx0 + 8, cy0 + 22, accent);
            if (cardH >= 58) {
                gg.drawString(this.font, trimToFit(opt.extra, cardW - 14), cx0 + 8, cy0 + 35, StarfallCelesTheme.TEXT);
            }
            gg.drawString(this.font, hov ? "▶ 點擊呼叫空投" : "1 鐵幣 / 信標", cx0 + 8, cy0 + cardH - 13, hov ? StarfallCelesTheme.ACCENT_2 : StarfallCelesTheme.GRAY);
        }

        int closeW = 84;
        int closeX = left + panelW - closeW - 10;
        hoveredClose = (mouseX >= closeX && mouseX < closeX + closeW && mouseY >= footY && mouseY < footY + 20);
        gg.fill(closeX, footY, closeX + closeW, footY + 20, hoveredClose ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
        StarfallCelesTheme.drawOutline(gg, closeX, footY, closeW, 20, StarfallCelesTheme.STEEL_BRIGHT);
        gg.drawCenteredString(this.font, "取消 / 關閉", closeX + closeW / 2, footY + 6, StarfallCelesTheme.TEXT_BRIGHT);
        int maxHintW = Math.max(40, closeX - (left + 10) - 8);
        gg.drawString(this.font, trimToFit("按 1~4 快速選取・遠征 300m/600m 自動加碼", maxHintW), left + 10, footY + 6, StarfallCelesTheme.GRAY);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        Minecraft mc = this.minecraft;
        if (button == 1) {
            playClick(mc);
            this.onClose();
            return true;
        }
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        if (hoveredCard >= 0 && hoveredCard < OPTIONS.length) {
            dispatchOption(OPTIONS[hoveredCard]);
            return true;
        }
        if (hoveredClose) {
            playClick(mc);
            this.onClose();
            return true;
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode >= GLFW.GLFW_KEY_1 && keyCode <= GLFW.GLFW_KEY_4) {
            int idx = keyCode - GLFW.GLFW_KEY_1;
            if (idx >= 0 && idx < OPTIONS.length) {
                dispatchOption(OPTIONS[idx]);
                return true;
            }
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private void dispatchOption(AirdropOption opt) {
        Minecraft mc = this.minecraft;
        playClick(mc);
        this.onClose();
        if (mc != null && mc.player != null && opt != null && opt.command != null && !opt.command.isEmpty()) {
            String escaped = opt.command.replace("\\", "\\\\").replace("\"", "\\\"");
            BlockPos p = mc.player.blockPosition();
            PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                    "airdrop_picker", "dispatch", p, -1, "{\"command\":\"" + escaped + "\"}"
            ));
        }
    }

    private static void playClick(Minecraft mc) {
        if (mc != null && mc.getSoundManager() != null) {
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.0F));
        }
    }

    private String trimToFit(String s, int maxW) {
        if (s == null) return "";
        if (this.font.width(s) <= maxW) return s;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (this.font.width(sb.toString() + ch + "…") > maxW) break;
            sb.append(ch);
        }
        return sb.append("…").toString();
    }
}
