package com.starfall.bridge.client;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.starfall.bridge.StarfallHoloNetwork;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.network.PacketDistributor;

/**
 * v2.0 CelesTech OS Tactical Outpost Terminal Screen.
 * Responsive for 1080p Scale 2 (960x540) and Scale 3 (640x360),
 * rendering live Contract #4 outpost telemetry (level, upkeep, branch, garrison, sub-depots).
 */
public final class StarfallOutpostTerminalScreen extends Screen {
    private final BlockPos terminalPos;
    private final int outpostIdx;
    private String outpostName = "";
    private String outpostOwner = "friendly";
    private int outpostLv = 1;
    private int upkeepPct = 100;
    private int ammoLv = 0;
    private int vehDepotLv = 0;
    private int resupplyLv = 0;
    private String specBranch = "none";
    private int garrisonCount = 0;
    private int garrisonCap = 4;
    private String stateLabel = "已佔領";

    public StarfallOutpostTerminalScreen(BlockPos pos, int outpostIdx, String json) {
        super(Component.literal("前哨戰術終端"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        this.outpostIdx = outpostIdx;
        parseSnapshot(json);
    }

    private void parseSnapshot(String json) {
        try {
            if (json == null || json.isEmpty()) return;
            JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
            if (obj.has("outpostName") && !obj.get("outpostName").isJsonNull()) {
                outpostName = obj.get("outpostName").getAsString();
            }
            if (obj.has("outpostOwner") && !obj.get("outpostOwner").isJsonNull()) {
                outpostOwner = obj.get("outpostOwner").getAsString();
            }
            if (obj.has("outpostLv")) {
                outpostLv = Math.max(0, Math.min(4, obj.get("outpostLv").getAsInt()));
            } else if (obj.has("hqLevel")) {
                outpostLv = Math.max(1, obj.get("hqLevel").getAsInt());
            }
            if (obj.has("upkeepPct")) upkeepPct = Math.max(0, Math.min(100, obj.get("upkeepPct").getAsInt()));
            if (obj.has("ammoLv")) ammoLv = Math.max(0, Math.min(3, obj.get("ammoLv").getAsInt()));
            if (obj.has("vehDepotLv")) vehDepotLv = Math.max(0, Math.min(3, obj.get("vehDepotLv").getAsInt()));
            if (obj.has("resupplyLv")) resupplyLv = Math.max(0, Math.min(3, obj.get("resupplyLv").getAsInt()));
            if (obj.has("specBranch") && !obj.get("specBranch").isJsonNull()) {
                specBranch = obj.get("specBranch").getAsString();
            }
            if (obj.has("garrisonCount")) garrisonCount = Math.max(0, obj.get("garrisonCount").getAsInt());
            if (obj.has("garrisonCap")) garrisonCap = Math.max(1, obj.get("garrisonCap").getAsInt());
            if (obj.has("stateLabel") && !obj.get("stateLabel").isJsonNull()) {
                stateLabel = obj.get("stateLabel").getAsString();
            } else {
                stateLabel = switch (outpostOwner) {
                    case "enemy" -> "敵方佔領";
                    case "neutral" -> "中立據點";
                    default -> "友軍控制";
                };
            }
        } catch (Throwable ignored) {
        }
    }

    private int panelW() {
        return Math.min(440, Math.max(260, this.width - 16));
    }

    private int panelH() {
        return Math.min(286, Math.max(210, this.height - 14));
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

        int bodyTop = py + 28;
        int teleH = Math.min(96, Math.max(76, ph - 166));
        int actTop = bodyTop + teleH + 8;
        int footTop = py + ph - 22;
        int availActH = Math.max(60, footTop - 6 - actTop);

        int gapX = 8;
        int gapY = 6;
        int btnW = (pw - 24 - gapX) / 2;
        int btnH = Math.max(22, Math.min(32, (availActH - gapY) / 2));

        String[] actions = {"upgrade_outpost", "repair_garrison", "dispatch_convoy", "open_tp_hub"};
        String[] labels = {
                "▲ 升級前哨防線 (Lv" + outpostLv + "→" + Math.min(4, outpostLv + 1) + ")",
                "⚒ 一鍵修復前哨受損設施",
                "⚑ 發起前哨武裝補給車隊",
                "⌖ 開啟戰術傳送樞紐地圖"
        };
        for (int i = 0; i < actions.length; i++) {
            final String act = actions[i];
            int col = i % 2;
            int row = i / 2;
            int bx = px + 12 + col * (btnW + gapX);
            int by = actTop + row * (btnH + gapY);
            this.addRenderableWidget(Button.builder(Component.literal(labels[i]), b -> {
                if ("open_tp_hub".equals(act)) {
                    if (this.minecraft != null) {
                        this.minecraft.setScreen(new StarfallTpMapScreen());
                    }
                } else {
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "outpost", act, terminalPos, outpostIdx, "{}"
                    ));
                }
            }).bounds(bx, by, btnW, btnH).build());
        }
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

        boolean isEnemy = "enemy".equalsIgnoreCase(outpostOwner);
        int accent = isEnemy ? StarfallCelesTheme.RED : ("neutral".equalsIgnoreCase(outpostOwner) ? StarfallCelesTheme.AMBER : StarfallCelesTheme.ACCENT);

        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, accent);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 24, accent, isEnemy);

        String displayTitle = (outpostName != null && !outpostName.isEmpty())
                ? ("前哨終端 — " + outpostName + " (#" + Math.max(0, outpostIdx) + ")")
                : ("前哨戰術終端 #" + Math.max(0, outpostIdx));
        int badgeRight = px + pw - 32;
        int badgeW = StarfallCelesTheme.drawPillBadge(gfx, this.font, stateLabel, badgeRight, py + 7, accent, accent);
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, displayTitle, Math.max(60, badgeRight - badgeW - px - 18)),
                px + 10, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);

        // Telemetry Card
        int bodyTop = py + 28;
        int teleH = Math.min(96, Math.max(76, ph - 166));
        int cardX = px + 10;
        int cardW = pw - 20;
        gfx.fill(cardX, bodyTop, cardX + cardW, bodyTop + teleH, StarfallCelesTheme.SURFACE);
        StarfallCelesTheme.drawOutline(gfx, cardX, bodyTop, cardW, teleH, StarfallCelesTheme.STEEL_BORDER);
        StarfallCelesTheme.drawCornerBrackets(gfx, cardX, bodyTop, cardW, teleH, 6, accent);

        String branchLabel = switch (specBranch.toLowerCase()) {
            case "bunker" -> "裝甲堡壘";
            case "medbay" -> "野戰醫療站";
            case "ae2_hub" -> "AE2 量子樞紐";
            case "motor_depot" -> "載具維修站";
            default -> "標準綜合型";
        };
        String metaLine = "座標 " + terminalPos.toShortString() + "  |  階層 Lv" + outpostLv + "/4  |  特化: " + branchLabel;
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, metaLine, cardW - 16),
                cardX + 8, bodyTop + 7, StarfallCelesTheme.TEXT_BRIGHT, false);

        // Two segmented gauges side-by-side: Upkeep % & Garrison
        int halfW = (cardW - 24) / 2;
        int gaugeY = bodyTop + 23;
        float upkeepRatio = upkeepPct / 100.0F;
        int upkeepCol = upkeepPct >= 65 ? StarfallCelesTheme.GREEN : (upkeepPct >= 30 ? StarfallCelesTheme.AMBER : StarfallCelesTheme.RED);
        gfx.drawString(this.font, "補給維持度: " + upkeepPct + "%", cardX + 8, gaugeY, upkeepCol, false);
        StarfallCelesTheme.drawSegmentedBar(gfx, cardX + 8, gaugeY + 11, halfW, 6, 12, upkeepRatio, upkeepCol, 0xFF1F2630);

        int garX = cardX + 16 + halfW;
        float garRatio = Math.min(1.0F, (float) garrisonCount / Math.max(1, garrisonCap));
        int garCol = garrisonCount > 0 ? StarfallCelesTheme.CYAN_INFO : StarfallCelesTheme.AMBER;
        gfx.drawString(this.font, "前哨駐軍: " + garrisonCount + " / " + garrisonCap + " 名", garX, gaugeY, garCol, false);
        StarfallCelesTheme.drawSegmentedBar(gfx, garX, gaugeY + 11, halfW, 6, 10, garRatio, garCol, 0xFF1F2630);

        // Sub-Facilities Strip (3 chips inside Telemetry Card)
        int subY = bodyTop + teleH - 24;
        int subGap = 6;
        int subW = (cardW - 16 - subGap * 2) / 3;
        String[] subTitles = {
                "彈藥庫 Lv" + ammoLv,
                "載具坪 Lv" + vehDepotLv,
                "補給站 Lv" + resupplyLv
        };
        int[] subLvs = {ammoLv, vehDepotLv, resupplyLv};
        for (int i = 0; i < 3; i++) {
            int sx = cardX + 8 + i * (subW + subGap);
            int sc = subLvs[i] > 0 ? StarfallCelesTheme.GREEN : StarfallCelesTheme.GRAY;
            gfx.fill(sx, subY, sx + subW, subY + 16, StarfallCelesTheme.CARD_BG);
            StarfallCelesTheme.drawOutline(gfx, sx, subY, subW, 16, subLvs[i] > 0 ? StarfallCelesTheme.STEEL_BRIGHT : StarfallCelesTheme.STEEL_BORDER);
            gfx.drawCenteredString(this.font, StarfallHudClient.trimToWidth(this.font, subTitles[i], subW - 6), sx + subW / 2, subY + 4, sc);
        }

        // Footer hint
        int footY = py + ph - 17;
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                "提示：升級前哨可提升駐軍編制與補給維持度上限；右鍵或 ESC 關閉。", pw - 20),
                px + 10, footY, StarfallCelesTheme.GRAY, false);

        super.render(gfx, mouseX, mouseY, partialTick);
    }
}
