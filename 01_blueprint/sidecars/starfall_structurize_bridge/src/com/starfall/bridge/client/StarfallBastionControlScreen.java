package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallHoloNetwork.SyncTelemetryPayload;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

public final class StarfallBastionControlScreen extends Screen {
    private static final class ActionPill {
        final String label;
        final int accentRgb;
        final String command;
        final String id;

        ActionPill(String id, String label, int accentRgb, String command) {
            this.id = id;
            this.label = label;
            this.accentRgb = accentRgb;
            this.command = command;
        }
    }

    private static final class ControlCard {
        final String keyLabel;
        final String title;
        final String summary;
        final String extra;
        final int accentRgb;
        final String command;

        ControlCard(String keyLabel, String title, String summary, String extra, int accentRgb, String command) {
            this.keyLabel = keyLabel;
            this.title = title;
            this.summary = summary;
            this.extra = extra;
            this.accentRgb = accentRgb;
            this.command = command;
        }
    }

    private static final ControlCard[] CARDS = new ControlCard[] {
            new ControlCard("[1]", "基地戰報", "推送最新戰況至上方跑馬燈", "天數・核心・電網・據點", 0x38BDF8, "bastion status"),
            new ControlCard("[2]", "立即開戰 / 繼續", "解除備戰鎖・啟動晝夜屍潮", "戰情終端一鍵啟動", 0x4ADE80, "bastion start"),
            new ControlCard("[3]", "基地暫停備戰", "白天非交戰期鎖時間整備", "戰情終端一鍵暫停", 0xFBBF24, "bastion pause"),
            new ControlCard("[4]", "個人衛隊總覽", "盾衛/連弩/弓手編制 (各上限2)", "查詢個人防裝與武器等級", 0xA78BFA, "bastion guard status"),
            new ControlCard("[5]", "挖礦機總覽", "全圖已架設挖機與獨立等級", "即時顯示礦點產能與等級", 0xFB923C, "bastion miner list"),
            new ControlCard("[6]", "敵堡偵察座標", "同步敵方主堡 Xaero 路徑點", "護盾塔・砲塔・守軍現況", 0xF87171, "bastion citadel")
    };

    private static final ActionPill[] SQUAD_ORDERS = new ActionPill[] {
            new ActionPill("hold", "固守城門", 0x38BDF8, "bastion guard order hold"),
            new ActionPill("follow", "跟隨護衛", 0x4ADE80, "bastion guard order follow"),
            new ActionPill("outpost", "支援前哨", 0xFB923C, "bastion guard order outpost"),
            new ActionPill("recall", "召喚衛隊", 0xA78BFA, "bastion guard recall")
    };

    private static final ActionPill[] REPAIR_ACTIONS = new ActionPill[] {
            new ActionPill("scan", "掃描損毀投影", 0xF59E0B, "bastion repair scan"),
            new ActionPill("confirm", "無人機搶修", 0x2DD4BF, "bastion repair confirm")
    };

    private static final ActionPill[] DIFFS = new ActionPill[] {
            new ActionPill("relaxed", "休閒", 0x4ADE80, "bastion diff relaxed"),
            new ActionPill("standard", "標準", 0x38BDF8, "bastion diff standard"),
            new ActionPill("nightmare", "噩夢", 0xF59E0B, "bastion diff nightmare"),
            new ActionPill("apocalypse", "天啟", 0xF87171, "bastion diff apocalypse")
    };

    private int activeTab = 0;
    private int hoveredTab = -1;
    private int hoveredMvpAction = -1;
    private int hoveredCard = -1;
    private int hoveredSquad = -1;
    private int hoveredRepair = -1;
    private int hoveredTurret = -1;
    private int hoveredContract = -1;
    private int hoveredDiff = -1;
    private int hoveredPrefCat = -1;
    private int hoveredPrefRange = -1;
    private boolean hoveredPurgeDeath = false;
    private boolean hoveredClose = false;
    private boolean hoveredRelocate = false;
    private long relocateConfirmUntilMs = 0L;

    private boolean isRelocateArmed() {
        return relocateConfirmUntilMs > System.currentTimeMillis();
    }

    public StarfallBastionControlScreen() {
        super(Component.literal("戰術手機指揮終端 2.0"));
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        // Keep backdrop sharp without blur shader
    }

    @Override
    public void render(GuiGraphics gg, int mouseX, int mouseY, float partialTick) {
        int panelW = Math.min(496, this.width - 16);
        int panelH = Math.min(392, this.height - 14);
        int left = (this.width - panelW) / 2;
        int top = (this.height - panelH) / 2;

        SyncTelemetryPayload tel = StarfallHudClient.getCachedTelemetry();
        boolean bmAlert = (tel != null) && (tel.bloodMoonActive() || tel.bloodMoonPhase() > 0);
        int headerColor = bmAlert ? StarfallCelesTheme.RED : StarfallCelesTheme.ACCENT;

        // CelesTech OS Industrial Gunmetal Chassis + Tactical Amber-Orange Accents
        gg.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
        StarfallCelesTheme.drawChassis(gg, left, top, panelW, panelH, headerColor);

        // Top CelesTech OS status header bar + [戰術控制] / [MVP 戰報] / [標記設定] tabs
        StarfallCelesTheme.drawHeaderBar(gg, left, top, panelW, 24, headerColor, bmAlert);
        hoveredTab = -1;
        String[] tabNames = new String[] { "戰術控制", "MVP 戰報", "標記設定" };
        int statusReserve = bmAlert ? 78 : 54;
        int tabGap = 4;
        int tabW = Math.min(54, Math.max(44, (panelW - statusReserve - 150) / 3));
        int tabBaseX = left + panelW - statusReserve - tabW * 3 - tabGap * 2 - 6;
        int titleMaxW = Math.max(48, tabBaseX - (left + 10) - 8);
        gg.drawString(this.font, trimToFit("§6§l[戰術手機 3.0] §f遙測・補給・標記篩選", titleMaxW), left + 10, top + 8, StarfallCelesTheme.TEXT_BRIGHT);
        for (int ti0 = 0; ti0 < 3; ti0++) {
            int tx0 = tabBaseX + ti0 * (tabW + tabGap);
            boolean hovTb = (mouseX >= tx0 && mouseX < tx0 + tabW && mouseY >= top + 4 && mouseY < top + 20);
            if (hovTb) hoveredTab = ti0;
            boolean actTb = (activeTab == ti0);
            gg.fill(tx0, top + 4, tx0 + tabW, top + 20, actTb ? StarfallCelesTheme.CARD_HOVER : (hovTb ? StarfallCelesTheme.CARD_BG : StarfallCelesTheme.SURFACE));
            drawOutline(gg, tx0, top + 4, tabW, 16, actTb ? StarfallCelesTheme.ACCENT : (hovTb ? StarfallCelesTheme.STEEL_BRIGHT : StarfallCelesTheme.STEEL_BORDER));
            gg.drawCenteredString(this.font, trimToFit(tabNames[ti0], tabW - 4), tx0 + tabW / 2, top + 8, actTb ? StarfallCelesTheme.ACCENT_2 : StarfallCelesTheme.TEXT);
        }
        if (bmAlert) {
            gg.drawString(this.font, "§c§l⚠ 血月警報", left + panelW - 76, top + 8, StarfallCelesTheme.RED);
        } else {
            String syncLbl = "§a● 同步";
            gg.drawString(this.font, syncLbl, left + panelW - this.font.width(syncLbl) - 10, top + 8, StarfallCelesTheme.GREEN);
        }

        if (activeTab == 1 || activeTab == 2) {
            hoveredCard = -1;
            hoveredSquad = -1;
            hoveredRepair = -1;
            hoveredTurret = -1;
            hoveredContract = -1;
            hoveredDiff = -1;
            hoveredRelocate = false;
            if (activeTab == 1) {
                hoveredPrefCat = -1;
                hoveredPrefRange = -1;
                hoveredPurgeDeath = false;
                renderMvpPage(gg, left, top, panelW, panelH, mouseX, mouseY, tel, headerColor);
            } else {
                hoveredMvpAction = -1;
                renderWaypointPrefsPage(gg, left, top, panelW, panelH, mouseX, mouseY, headerColor);
            }
            int footY = top + panelH - 26;
            int closeW = 84;
            int closeX = left + panelW - closeW - 10;
            hoveredClose = (mouseX >= closeX && mouseX < closeX + closeW && mouseY >= footY && mouseY < footY + 20);
            gg.fill(closeX, footY, closeX + closeW, footY + 20, hoveredClose ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
            drawOutline(gg, closeX, footY, closeW, 20, StarfallCelesTheme.STEEL_BRIGHT);
            gg.drawCenteredString(this.font, "關閉終端", closeX + closeW / 2, footY + 6, StarfallCelesTheme.TEXT_BRIGHT);
            int maxHintW = Math.max(40, closeX - (left + 10) - 8);
            String fHint = (activeTab == 1)
                    ? "提示：支援 AE2 量子直補前線彈藥＋防彈板・發射軌道礦運可累積遙測晶片"
                    : "提示：可開關各類 Xaero 地圖標記與顯示距離（預設關閉死亡標記）";
            gg.drawString(this.font, trimToFit(fHint, maxHintW), left + 10, footY + 6, StarfallCelesTheme.GRAY);
            return;
        }
        hoveredMvpAction = -1;
        hoveredPrefCat = -1;
        hoveredPrefRange = -1;
        hoveredPurgeDeath = false;

        // Live Telemetry Banner (4 lines + CelesTech Segmented Core HP Gauge)
        boolean compact = (panelH < 360);
        int teleY = top + 28;
        int teleH = compact ? 52 : 58;
        gg.fill(left + 10, teleY, left + panelW - 10, teleY + teleH, bmAlert ? 0xFF1E0B10 : StarfallCelesTheme.SURFACE);
        drawOutline(gg, left + 10, teleY, panelW - 20, teleH, bmAlert ? StarfallCelesTheme.RED : StarfallCelesTheme.STEEL_BORDER);
        StarfallCelesTheme.drawCornerBrackets(gg, left + 10, teleY, panelW - 20, teleH, 6, headerColor);

        float coreRatio = (tel != null && tel.coreMaxHp() > 0) ? Math.max(0.0F, Math.min(1.0F, (float) tel.coreHp() / (float) tel.coreMaxHp())) : 1.0F;
        int hpGaugeColor = coreRatio > 0.6F ? StarfallCelesTheme.GREEN : (coreRatio > 0.3F ? StarfallCelesTheme.AMBER : StarfallCelesTheme.RED);
        int gaugeW = 84;
        StarfallCelesTheme.drawSegmentedBar(gg, left + panelW - gaugeW - 18, teleY + 6, gaugeW, 6, 10, coreRatio, hpGaugeColor, 0xFF232832);

        String tLine1;
        String tLine2;
        String tLine3;
        String tLine4;
        if (tel != null) {
            String phaseStr = tel.isPaused() ? "§6暫停整備" : (bmAlert ? "§4§l血月警戒!" : (tel.isNight() ? "§c夜間警備" : "§e白晝巡防"));
            int hpPct = (tel.coreMaxHp() > 0) ? Math.round((tel.coreHp() * 100.0F) / tel.coreMaxHp()) : 100;
            String pwrStr = tel.powerBlackout() ? "§c電網斷電中!" : ("§aLv" + tel.powerLv() + " " + tel.powerKw() + "kW");
            String dirs = (tel.attackDirs() == null || tel.attackDirs().isEmpty()) ? "全向戒備" : tel.attackDirs();
            tLine1 = "§fDay " + tel.day() + " " + phaseStr + " §7| §a核心 §f" + hpPct + "% §7| " + pwrStr + " §7| §6方位: §e" + dirs;
            String dmgStr = (tel.damagedCount() > 0)
                    ? ("§c破損 " + tel.damagedCount() + " 格 (" + StarfallHudClient.formatCoins(tel.damagedCost()) + ")")
                    : "§a防線完好";
            tLine2 = "§6前哨 §f" + tel.outpostsFriendly() + "/" + tel.outpostsTotal()
                    + " §7| §e主堡護盾塔 §f" + tel.citadelPylons()
                    + " §7| §e衛隊 §f" + tel.guardCount()
                    + " §7| " + dmgStr;
            String mRaw = tel.turretMode() == null ? "balanced" : tel.turretMode();
            String mZh = "ap".equals(mRaw) ? "穿甲" : ("aa".equals(mRaw) ? "對空" : "均勻");
            tLine3 = "§6砲塔網路 §fLv" + tel.turretLv() + " §7[§e" + mZh + "§7] §7| §a累積擊殺 §f" + tel.turretKills()
                    + " §7| §c敵迫砲陣地 §f" + tel.enemyBatteriesAlive();
            String contractStr;
            if (tel.contractActive()) {
                String cZh = "convoy_escort".equals(tel.contractType()) ? "前線護送" : "清剿巢穴";
                contractStr = "§6合約: §e" + cZh + " §a" + tel.contractProgress() + "/" + tel.contractGoal()
                        + " §7(" + tel.contractTimerSec() + "s)";
            } else {
                contractStr = "§7合約: 待命中（白晝可接取）";
            }
            String bmStr = bmAlert
                    ? ("§c血月攻城: 工兵 " + tel.bmSappersAlive() + " / 迫砲 " + tel.enemyBatteriesAlive())
                    : "§a血月狀態: 平靜";
            tLine4 = contractStr + " §7| " + bmStr;
        } else {
            tLine1 = "§7Day --  §f遙測訊號連線中… §7(請進入戰局或移動觸發同步)";
            tLine2 = "§6提示：上方戰況與左下資金即時連線自伺服器端核心";
            tLine3 = "§7砲塔網路 Lv0 [均勻] | 累積擊殺 0 | 敵迫砲陣地 0";
            tLine4 = "§7合約: 待命中（白晝可接取） | 血月狀態: 平靜";
        }
        int lineStep = compact ? 12 : 13;
        int lineTop = teleY + (compact ? 4 : 5);
        gg.drawString(this.font, trimToFit(tLine1, panelW - gaugeW - 44), left + 16, lineTop, StarfallCelesTheme.TEXT_BRIGHT);
        gg.drawString(this.font, trimToFit(tLine2, panelW - 32), left + 16, lineTop + lineStep, StarfallCelesTheme.TEXT);
        gg.drawString(this.font, trimToFit(tLine3, panelW - 32), left + 16, lineTop + lineStep * 2, StarfallCelesTheme.TEXT);
        gg.drawString(this.font, trimToFit(tLine4, panelW - 32), left + 16, lineTop + lineStep * 3, StarfallCelesTheme.TEXT);

        // Dynamic bottom-up row positions so cards never collide with lower rows at 640x360
        int footY = top + panelH - 25;
        int footDiffY = footY - 24;
        int contractY = footDiffY - 23;
        int turretY = contractY - 23;
        int squadY = turretY - 23;

        // Core 6 cards grid
        hoveredCard = -1;
        int gapX = 8;
        int gapY = compact ? 4 : 6;
        int cardW = (panelW - 20 - gapX * 2) / 3;
        int startX = left + 10;
        int startY = teleY + teleH + (compact ? 4 : 6);
        int cardH = Math.max(38, Math.min(58, (squadY - 7 - startY - gapY) / 2));

        for (int i = 0; i < CARDS.length; i++) {
            int col = i % 3;
            int row = i / 3;
            int cx0 = startX + col * (cardW + gapX);
            int cy0 = startY + row * (cardH + gapY);
            boolean hov = (mouseX >= cx0 && mouseX < cx0 + cardW && mouseY >= cy0 && mouseY < cy0 + cardH);
            if (hov) hoveredCard = i;

            ControlCard c = CARDS[i];
            int accent = 0xFF000000 | c.accentRgb;
            int bg = hov ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG;
            int brd = hov ? accent : StarfallCelesTheme.STEEL_BORDER;

            gg.fill(cx0, cy0, cx0 + cardW, cy0 + cardH, bg);
            drawOutline(gg, cx0, cy0, cardW, cardH, brd);
            gg.fill(cx0, cy0, cx0 + cardW, cy0 + 2, accent);
            if (hov) StarfallCelesTheme.drawCornerBrackets(gg, cx0, cy0, cardW, cardH, 6, accent);

            gg.drawString(this.font, trimToFit(c.keyLabel + " " + c.title, cardW - 12), cx0 + 6, cy0 + 5, StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawString(this.font, trimToFit(c.summary, cardW - 12), cx0 + 6, cy0 + 17, accent);
            if (cardH >= 54) {
                gg.drawString(this.font, trimToFit(c.extra, cardW - 12), cx0 + 6, cy0 + 30, StarfallCelesTheme.TEXT);
            }
            gg.drawString(this.font, hov ? "▶ 點擊執行" : "戰術指令", cx0 + 6, cy0 + cardH - 11, hov ? StarfallCelesTheme.ACCENT_2 : StarfallCelesTheme.GRAY);
        }

        // Row 1 below grid: Squad Tactics + Perimeter Repair
        gg.fill(left + 10, squadY - 4, left + panelW - 10, squadY - 3, StarfallCelesTheme.STEEL_BORDER);
        gg.drawString(this.font, "小隊：", left + 10, squadY + 5, StarfallCelesTheme.TEXT);
        hoveredSquad = -1;
        String activeOrder = (tel != null && tel.squadOrder() != null) ? tel.squadOrder() : "hold";
        int sqX = left + 46;
        int sqGap = 3;
        int sqW = Math.min(48, Math.max(38, (panelW - 196) / 4));
        for (int i = 0; i < SQUAD_ORDERS.length; i++) {
            ActionPill p = SQUAD_ORDERS[i];
            int px0 = sqX + i * (sqW + sqGap);
            boolean hov = (mouseX >= px0 && mouseX < px0 + sqW && mouseY >= squadY && mouseY < squadY + 18);
            if (hov) hoveredSquad = i;
            boolean active = p.id.equalsIgnoreCase(activeOrder);
            int ac = 0xFF000000 | p.accentRgb;
            gg.fill(px0, squadY, px0 + sqW, squadY + 18, active ? StarfallCelesTheme.CARD_HOVER : (hov ? StarfallCelesTheme.CARD_BG : StarfallCelesTheme.SURFACE));
            drawOutline(gg, px0, squadY, sqW, 18, (active || hov) ? ac : StarfallCelesTheme.STEEL_BORDER);
            gg.drawCenteredString(this.font, trimToFit(p.label, sqW - 6), px0 + sqW / 2, squadY + 5, (active || hov) ? StarfallCelesTheme.TEXT_BRIGHT : ac);
        }

        hoveredRepair = -1;
        int repX = sqX + SQUAD_ORDERS.length * (sqW + sqGap) + 6;
        int repW = Math.max(58, (left + panelW - 10 - repX - 4) / 2);
        for (int i = 0; i < REPAIR_ACTIONS.length; i++) {
            ActionPill p = REPAIR_ACTIONS[i];
            int px0 = repX + i * (repW + 4);
            boolean hov = (mouseX >= px0 && mouseX < px0 + repW && mouseY >= squadY && mouseY < squadY + 18);
            if (hov) hoveredRepair = i;
            int ac = 0xFF000000 | p.accentRgb;
            gg.fill(px0, squadY, px0 + repW, squadY + 18, hov ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.SURFACE);
            drawOutline(gg, px0, squadY, repW, 18, hov ? ac : StarfallCelesTheme.STEEL_BORDER);
            gg.drawCenteredString(this.font, trimToFit(p.label, repW - 6), px0 + repW / 2, squadY + 5, hov ? StarfallCelesTheme.TEXT_BRIGHT : ac);
        }

        // Row 2: Turret Network controls
        gg.drawString(this.font, "砲塔：", left + 10, turretY + 5, StarfallCelesTheme.TEXT);
        hoveredTurret = -1;
        int tLvNow = (tel != null) ? tel.turretLv() : 0;
        String[] tLabels = new String[] {
                tLvNow >= 3 ? "砲塔已滿階(Lv3)" : ("升級砲塔網路 (Lv" + tLvNow + "→" + (tLvNow + 1) + ")"),
                "切換模式 (均勻/穿甲/對空)",
                "恆星砲軌道打擊"
        };
        int[] tColors = new int[] { StarfallCelesTheme.ACCENT, StarfallCelesTheme.ACCENT_2, StarfallCelesTheme.RED };
        int turGap = 6;
        int turW = Math.max(76, (left + panelW - 10 - (left + 46) - turGap * 2) / 3);
        for (int ti = 0; ti < 3; ti++) {
            int px0 = (left + 46) + ti * (turW + turGap);
            boolean hovT = (mouseX >= px0 && mouseX < px0 + turW && mouseY >= turretY && mouseY < turretY + 18);
            if (hovT) hoveredTurret = ti;
            int ac = tColors[ti];
            gg.fill(px0, turretY, px0 + turW, turretY + 18, hovT ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.SURFACE);
            drawOutline(gg, px0, turretY, turW, 18, hovT ? ac : StarfallCelesTheme.STEEL_BORDER);
            gg.drawCenteredString(this.font, trimToFit(tLabels[ti], turW - 8), px0 + turW / 2, turretY + 5, hovT ? StarfallCelesTheme.TEXT_BRIGHT : ac);
        }

        // Row 3: Daytime Contracts
        gg.drawString(this.font, "合約：", left + 10, contractY + 5, StarfallCelesTheme.TEXT);
        hoveredContract = -1;
        boolean hasContract = (tel != null) && tel.contractActive();
        String[] cLabels = new String[] {
                "清剿巢穴合約",
                "前線護送合約",
                hasContract ? "放棄進行中合約" : "查詢合約戰報"
        };
        int[] cColors = new int[] { StarfallCelesTheme.ACCENT, StarfallCelesTheme.GREEN, hasContract ? StarfallCelesTheme.RED : StarfallCelesTheme.ACCENT_2 };
        int conGap = 6;
        int conW = Math.max(76, (left + panelW - 10 - (left + 46) - conGap * 2) / 3);
        for (int ci = 0; ci < 3; ci++) {
            int px0 = (left + 46) + ci * (conW + conGap);
            boolean hovC = (mouseX >= px0 && mouseX < px0 + conW && mouseY >= contractY && mouseY < contractY + 18);
            if (hovC) hoveredContract = ci;
            int ac = cColors[ci];
            gg.fill(px0, contractY, px0 + conW, contractY + 18, hovC ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.SURFACE);
            drawOutline(gg, px0, contractY, conW, 18, hovC ? ac : StarfallCelesTheme.STEEL_BORDER);
            gg.drawCenteredString(this.font, trimToFit(cLabels[ci], conW - 8), px0 + conW / 2, contractY + 5, hovC ? StarfallCelesTheme.TEXT_BRIGHT : ac);
        }

        // Row 4: Difficulty switcher + Two-step Relocate-and-Restart button
        gg.drawString(this.font, "難度：", left + 10, footDiffY + 5, StarfallCelesTheme.TEXT);
        hoveredDiff = -1;
        int pillStartX = left + 46;
        int relocW = Math.min(138, Math.max(96, (left + panelW - 10 - pillStartX) / 3));
        int relocX = left + panelW - 10 - relocW;
        int diffAvailW = Math.max(140, relocX - pillStartX - 8);
        int pillGap = 4;
        int pillW = Math.min(68, Math.max(32, (diffAvailW - pillGap * 3) / 4));
        for (int di = 0; di < DIFFS.length; di++) {
            ActionPill d = DIFFS[di];
            int px0 = pillStartX + di * (pillW + pillGap);
            boolean hovD = (mouseX >= px0 && mouseX < px0 + pillW && mouseY >= footDiffY && mouseY < footDiffY + 18);
            if (hovD) hoveredDiff = di;
            int accentD = 0xFF000000 | d.accentRgb;
            gg.fill(px0, footDiffY, px0 + pillW, footDiffY + 18, hovD ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.SURFACE);
            drawOutline(gg, px0, footDiffY, pillW, 18, hovD ? accentD : StarfallCelesTheme.STEEL_BORDER);
            gg.drawCenteredString(this.font, d.label, px0 + pillW / 2, footDiffY + 5, hovD ? StarfallCelesTheme.TEXT_BRIGHT : accentD);
        }

        boolean armed = isRelocateArmed();
        hoveredRelocate = (mouseX >= relocX && mouseX < relocX + relocW && mouseY >= footDiffY && mouseY < footDiffY + 18);
        if (armed) {
            int remSec = Math.max(1, (int) Math.ceil((relocateConfirmUntilMs - System.currentTimeMillis()) / 1000.0));
            gg.fill(relocX, footDiffY, relocX + relocW, footDiffY + 18, hoveredRelocate ? 0xFF5A161D : 0xFF3A1216);
            drawOutline(gg, relocX, footDiffY, relocW, 18, StarfallCelesTheme.RED);
            gg.drawCenteredString(this.font, trimToFit("⚠ 確認搬遷 (" + remSec + "s)", relocW - 8), relocX + relocW / 2, footDiffY + 5, StarfallCelesTheme.TEXT_BRIGHT);
        } else {
            gg.fill(relocX, footDiffY, relocX + relocW, footDiffY + 18, hoveredRelocate ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.SURFACE);
            drawOutline(gg, relocX, footDiffY, relocW, 18, hoveredRelocate ? StarfallCelesTheme.RED : StarfallCelesTheme.AMBER);
            gg.drawCenteredString(this.font, trimToFit("搬遷地圖重開", relocW - 8), relocX + relocW / 2, footDiffY + 5, hoveredRelocate ? StarfallCelesTheme.TEXT_BRIGHT : StarfallCelesTheme.AMBER);
        }

        // Footer bar
        int closeW = 84;
        int closeX = left + panelW - closeW - 10;
        hoveredClose = (mouseX >= closeX && mouseX < closeX + closeW && mouseY >= footY && mouseY < footY + 20);
        gg.fill(closeX, footY, closeX + closeW, footY + 20, hoveredClose ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
        drawOutline(gg, closeX, footY, closeW, 20, StarfallCelesTheme.STEEL_BRIGHT);
        gg.drawCenteredString(this.font, "關閉終端", closeX + closeW / 2, footY + 6, StarfallCelesTheme.TEXT_BRIGHT);
        int maxHintW = Math.max(40, closeX - (left + 10) - 8);
        String footHint = armed
                ? "§c⚠ 異地搬遷已解鎖：再點一次將平移 +3600 格重開全新基地、礦點、前哨站與敵方主堡！"
                : (hoveredRelocate
                        ? "§e提示：平移 +3600 格尋找新平原重開全新戰區（免手動刪檔，需點擊兩次確認）"
                        : "提示：按 1~6 快速執行・損毀掃描後可於世界內看見 3D 實景搶修投影");
        gg.drawString(this.font, trimToFit(footHint, maxHintW), left + 10, footY + 6, StarfallCelesTheme.GRAY);
    }

    private void renderMvpPage(
            GuiGraphics gg,
            int left,
            int top,
            int panelW,
            int panelH,
            int mouseX,
            int mouseY,
            SyncTelemetryPayload tel,
            int headerColor
    ) {
        int bodyY = top + 30;
        int footY = top + panelH - 26;
        int cardW = panelW - 20;
        int availBodyH = Math.max(180, footY - 6 - bodyY - 26);

        int gap = availBodyH < 210 ? 5 : 8;
        int mvpH = Math.min(82, Math.max(58, (availBodyH * 36) / 100));
        int shipH = Math.min(74, Math.max(52, (availBodyH * 32) / 100));
        int dropH = Math.min(74, Math.max(52, availBodyH - mvpH - shipH - gap * 2));

        // Card 1: Team MVP Standings
        gg.fill(left + 10, bodyY, left + 10 + cardW, bodyY + mvpH, StarfallCelesTheme.SURFACE);
        drawOutline(gg, left + 10, bodyY, cardW, mvpH, StarfallCelesTheme.STEEL_BORDER);
        StarfallCelesTheme.drawCornerBrackets(gg, left + 10, bodyY, cardW, mvpH, 6, headerColor);
        int step1 = mvpH < 70 ? 13 : 16;
        gg.drawString(this.font, "§6§l[黎明戰報・全隊 MVP 戰功總覽]", left + 18, bodyY + 6, StarfallCelesTheme.TEXT_BRIGHT);
        String mvpSum = (tel != null && tel.mvpSummary() != null && !tel.mvpSummary().isEmpty())
                ? tel.mvpSummary()
                : "待統計（擊殺 / 搶修 / 奪取據點空投將即時累計）";
        gg.drawString(this.font, trimToFit("§f排行: §e" + mvpSum, cardW - 18), left + 18, bodyY + 6 + step1, StarfallCelesTheme.TEXT_BRIGHT);
        int tKills = (tel != null) ? tel.turretKills() : 0;
        int guards = (tel != null) ? tel.guardCount() : 0;
        int outF = (tel != null) ? tel.outpostsFriendly() : 0;
        int outT = (tel != null) ? tel.outpostsTotal() : 23;
        gg.drawString(this.font, trimToFit("§a砲塔擊殺: §f" + tKills + " §7| §b友軍衛隊: §f" + guards + " §7| §e前哨控制: §f" + outF + "/" + outT, cardW - 18), left + 18, bodyY + 6 + step1 * 2, StarfallCelesTheme.TEXT);
        if (mvpH >= 66) {
            int pylons = (tel != null) ? tel.citadelPylons() : 4;
            gg.drawString(this.font, trimToFit("§c敵方主堡剩餘護盾塔: §f" + pylons + " §7(可用戰術頁「恆星砲軌道打擊」遠程削弱)", cardW - 18), left + 18, bodyY + 6 + step1 * 3, StarfallCelesTheme.GRAY);
        }

        // Card 2: CelesTech Rocket Shipyard & Orbital Export
        int shipY = bodyY + mvpH + gap;
        gg.fill(left + 10, shipY, left + 10 + cardW, shipY + shipH, StarfallCelesTheme.CARD_BG);
        drawOutline(gg, left + 10, shipY, cardW, shipH, StarfallCelesTheme.STEEL_BORDER);
        int step2 = shipH < 64 ? 14 : 18;
        gg.drawString(this.font, "§b§l[CelesTech 太空船塢・軌道礦運]", left + 18, shipY + 6, StarfallCelesTheme.TEXT_BRIGHT);
        boolean shipBuilt = (tel != null) && tel.shipyardBuilt();
        int exports = (tel != null) ? tel.orbitalExports() : 0;
        String shipStatus = shipBuilt
                ? ("§a已就緒 §7| 累計發射: §e" + exports + " 次 §7(每次耗 32 礦換 +120~180 銅＋偶數次贈火箭組件)")
                : "§e尚未建成（請於核心擴建商店解鎖「CelesTech 太空船塢」）";
        gg.drawString(this.font, trimToFit(shipStatus, cardW - 18), left + 18, shipY + 6 + step2, StarfallCelesTheme.TEXT);
        gg.drawString(this.font, trimToFit("§7支援 B1 AE2 倉儲自動抽礦，AE2 滿階加成每次 +180 銅", cardW - 18), left + 18, shipY + 6 + step2 * 2, StarfallCelesTheme.GRAY);

        // Card 3: Point M Supply Airdrop Telemetry
        int dropY = shipY + shipH + gap;
        gg.fill(left + 10, dropY, left + 10 + cardW, dropY + dropH, StarfallCelesTheme.CARD_BG);
        drawOutline(gg, left + 10, dropY, cardW, dropH, StarfallCelesTheme.STEEL_BORDER);
        int step3 = dropH < 64 ? 14 : 18;
        gg.drawString(this.font, "§6§l[點子 M｜星殞戰術空投信標]", left + 18, dropY + 6, StarfallCelesTheme.TEXT_BRIGHT);
        boolean adActive = (tel != null) && tel.airdropActive();
        String adPos = (tel != null && tel.airdropPos() != null) ? tel.airdropPos() : "";
        String adLine = adActive
                ? ("§a⚠ 活躍補給艙座標: §e(" + adPos + ") §7— 靠近即可領取 +60 銅 / 9mm×96 / 防彈板×2")
                : "§7目前無待領空投（白晝 2000–8500 tick 自動投放）";
        gg.drawString(this.font, trimToFit(adLine, cardW - 18), left + 18, dropY + 6 + step3, StarfallCelesTheme.TEXT);
        gg.drawString(this.font, trimToFit("§7若已開啟 B1 AE2 網路，空投精煉鐵錠將自動直入倉儲", cardW - 18), left + 18, dropY + 6 + step3 * 2, StarfallCelesTheme.GRAY);

        // Action row (5 buttons)
        hoveredMvpAction = -1;
        int actY = Math.min(footY - 26, dropY + dropH + gap);
        String[] actLabels = new String[] { "發射軌道礦運", "軌道空降倉", "AE2 量子補給", "備用電池穩壓", "全隊 MVP 戰報" };
        int[] actColors = new int[] { StarfallCelesTheme.CYAN_INFO, StarfallCelesTheme.ACCENT_2, StarfallCelesTheme.AMBER, StarfallCelesTheme.ACCENT, StarfallCelesTheme.GREEN };
        int actGap = 5;
        int actW = (cardW - actGap * 4) / 5;
        for (int ai = 0; ai < 5; ai++) {
            int ax0 = left + 10 + ai * (actW + actGap);
            boolean hovA = (mouseX >= ax0 && mouseX < ax0 + actW && mouseY >= actY && mouseY < actY + 22);
            if (hovA) hoveredMvpAction = ai;
            int ac = actColors[ai];
            gg.fill(ax0, actY, ax0 + actW, actY + 22, hovA ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.SURFACE);
            drawOutline(gg, ax0, actY, actW, 22, hovA ? ac : StarfallCelesTheme.STEEL_BORDER);
            gg.drawCenteredString(this.font, trimToFit(actLabels[ai], actW - 6), ax0 + actW / 2, actY + 7, hovA ? StarfallCelesTheme.TEXT_BRIGHT : ac);
        }
    }

    private void renderWaypointPrefsPage(
            GuiGraphics gg,
            int left,
            int top,
            int panelW,
            int panelH,
            int mouseX,
            int mouseY,
            int headerColor
    ) {
        int bodyY = top + 30;
        int footY = top + panelH - 26;
        int cardW = panelW - 20;
        boolean compact = (panelH < 360);

        gg.fill(left + 10, bodyY, left + 10 + cardW, bodyY + 32, StarfallCelesTheme.SURFACE);
        drawOutline(gg, left + 10, bodyY, cardW, 32, StarfallCelesTheme.STEEL_BORDER);
        StarfallCelesTheme.drawCornerBrackets(gg, left + 10, bodyY, cardW, 32, 6, headerColor);
        gg.drawString(this.font, "§b§l[呼叫機・地圖標記顯示與距離濾鏡設定]", left + 18, bodyY + 5, StarfallCelesTheme.TEXT_BRIGHT);
        gg.drawString(this.font, trimToFit("§7點擊切換顯示類別；超出設定範圍的路徑點將自動隱藏（基地座標常駐）", cardW - 24), left + 18, bodyY + 18, StarfallCelesTheme.GRAY);

        boolean[] states = new boolean[] {
                StarfallWaypointPrefs.isShowBaseCitadel(),
                StarfallWaypointPrefs.isShowFriendlyOutposts(),
                StarfallWaypointPrefs.isShowEnemyOutposts(),
                StarfallWaypointPrefs.isShowOreNodes(),
                StarfallWaypointPrefs.isShowPois(),
                StarfallWaypointPrefs.isShowDeathPoints()
        };
        String[] titles = new String[] {
                "核心與敵方主堡",
                "我方戰線前哨",
                "敵方戰線據點",
                "露天礦機礦點",
                "野外廢墟遺跡",
                "死亡地點標記"
        };
        String[] descs = new String[] {
                "基地核心＋敵方異變主堡座標",
                "已奪取的友軍前哨與增援線",
                "尚未攻克之敵軍前哨座標",
                "內圍／一～三環露天採礦節點",
                "空投場與探索寶箱據點標記",
                "關閉後自動隱藏／清理死亡點"
        };

        hoveredPrefCat = -1;
        int gridY = bodyY + 38;
        int gapX = 8;
        int gapY = compact ? 5 : 8;
        int availGridH = Math.max(108, footY - 56 - gridY);
        int cW = (cardW - gapX) / 2;
        int cH = Math.max(32, Math.min(44, (availGridH - gapY * 2) / 3));
        for (int i = 0; i < 6; i++) {
            int col = i % 2;
            int row = i / 2;
            int cx0 = left + 10 + col * (cW + gapX);
            int cy0 = gridY + row * (cH + gapY);
            boolean hov = (mouseX >= cx0 && mouseX < cx0 + cW && mouseY >= cy0 && mouseY < cy0 + cH);
            if (hov) hoveredPrefCat = i;
            boolean on = states[i];
            int ac = on ? StarfallCelesTheme.GREEN : StarfallCelesTheme.RED;
            gg.fill(cx0, cy0, cx0 + cW, cy0 + cH, hov ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
            drawOutline(gg, cx0, cy0, cW, cH, hov ? ac : StarfallCelesTheme.STEEL_BORDER);
            gg.fill(cx0, cy0, cx0 + 3, cy0 + cH, ac);
            int titleY = cy0 + (cH < 36 ? 5 : 8);
            int descY = cy0 + cH - (cH < 36 ? 13 : 16);
            gg.drawString(this.font, trimToFit(titles[i], cW - 58), cx0 + 10, titleY, StarfallCelesTheme.TEXT_BRIGHT);
            gg.drawString(this.font, on ? "§a[開啟]" : "§c[關閉]", cx0 + cW - 44, titleY, ac);
            gg.drawString(this.font, trimToFit(descs[i], cW - 18), cx0 + 10, descY, StarfallCelesTheme.GRAY);
        }

        // Display Range selector pills
        int rangeY = gridY + 3 * (cH + gapY) + (compact ? 4 : 8);
        gg.drawString(this.font, "§f標記顯示距離上限：", left + 12, rangeY + 6, StarfallCelesTheme.TEXT_BRIGHT);
        int curRange = StarfallWaypointPrefs.getMaxRangeBlocks();
        hoveredPrefRange = -1;
        int pillStartX = left + 122;
        int pillGap = 6;
        int pillW = (left + 10 + cardW - pillStartX - pillGap * 5) / 6;
        for (int ri = 0; ri < StarfallWaypointPrefs.RANGE_PRESETS.length; ri++) {
            int val = StarfallWaypointPrefs.RANGE_PRESETS[ri];
            int px0 = pillStartX + ri * (pillW + pillGap);
            boolean hovR = (mouseX >= px0 && mouseX < px0 + pillW && mouseY >= rangeY && mouseY < rangeY + 20);
            if (hovR) hoveredPrefRange = ri;
            boolean actR = (curRange == val);
            gg.fill(px0, rangeY, px0 + pillW, rangeY + 20, actR ? StarfallCelesTheme.CARD_HOVER : (hovR ? StarfallCelesTheme.CARD_BG : StarfallCelesTheme.SURFACE));
            drawOutline(gg, px0, rangeY, pillW, 20, (actR || hovR) ? StarfallCelesTheme.CYAN_INFO : StarfallCelesTheme.STEEL_BORDER);
            String lbl = (val <= 0) ? "無限" : (val + "m");
            gg.drawCenteredString(this.font, lbl, px0 + pillW / 2, rangeY + 6, (actR || hovR) ? StarfallCelesTheme.TEXT_BRIGHT : StarfallCelesTheme.TEXT);
        }

        // Immediate purge death waypoints button
        int purgeY = Math.min(footY - 24, rangeY + 26);
        int purgeW = 190;
        hoveredPurgeDeath = (mouseX >= left + 10 && mouseX < left + 10 + purgeW && mouseY >= purgeY && mouseY < purgeY + 20);
        gg.fill(left + 10, purgeY, left + 10 + purgeW, purgeY + 20, hoveredPurgeDeath ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.SURFACE);
        drawOutline(gg, left + 10, purgeY, purgeW, 20, hoveredPurgeDeath ? StarfallCelesTheme.RED : StarfallCelesTheme.STEEL_BORDER);
        gg.drawCenteredString(this.font, "§c[立即關閉並清除所有死亡標記]", left + 10 + purgeW / 2, purgeY + 6, hoveredPurgeDeath ? StarfallCelesTheme.TEXT_BRIGHT : StarfallCelesTheme.RED);
        gg.drawString(this.font, trimToFit("§7目前距離設定：" + (curRange <= 0 ? "§b全地圖顯示" : ("§a半徑 " + curRange + " 格內")), left + panelW - 10 - (left + purgeW + 22)), left + purgeW + 22, purgeY + 6, StarfallCelesTheme.TEXT);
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

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        Minecraft mc = this.minecraft;
        if (button == 1) {
            playClick(mc);
            this.onClose();
            return true;
        }
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        if (hoveredTab >= 0 && hoveredTab <= 2) {
            playClick(mc);
            activeTab = hoveredTab;
            relocateConfirmUntilMs = 0L;
            return true;
        }
        if (activeTab == 1 && hoveredMvpAction >= 0 && hoveredMvpAction <= 4) {
            String[] cmds = new String[] { "bastion orbital_export", "bastion drop_pod", "bastion ae2 resupply", "bastion power battery", "bastion mvp" };
            dispatchCommand(cmds[hoveredMvpAction]);
            return true;
        }
        if (activeTab == 2) {
            if (hoveredPrefCat >= 0 && hoveredPrefCat < 6) {
                playClick(mc);
                StarfallWaypointPrefs.toggleCategory(hoveredPrefCat);
                return true;
            }
            if (hoveredPrefRange >= 0 && hoveredPrefRange < StarfallWaypointPrefs.RANGE_PRESETS.length) {
                playClick(mc);
                StarfallWaypointPrefs.setMaxRangeBlocks(StarfallWaypointPrefs.RANGE_PRESETS[hoveredPrefRange]);
                return true;
            }
            if (hoveredPurgeDeath) {
                playSuccess(mc);
                StarfallWaypointPrefs.bumpPurgeDeath();
                return true;
            }
        }
        if (hoveredCard >= 0 && hoveredCard < CARDS.length) {
            dispatchCommand(CARDS[hoveredCard].command);
            return true;
        }
        if (hoveredSquad >= 0 && hoveredSquad < SQUAD_ORDERS.length) {
            dispatchCommand(SQUAD_ORDERS[hoveredSquad].command);
            return true;
        }
        if (hoveredRepair >= 0 && hoveredRepair < REPAIR_ACTIONS.length) {
            dispatchCommand(REPAIR_ACTIONS[hoveredRepair].command);
            return true;
        }
        if (hoveredTurret == 0) {
            dispatchCommand("bastion turret upgrade");
            return true;
        }
        if (hoveredTurret == 1) {
            SyncTelemetryPayload telC = StarfallHudClient.getCachedTelemetry();
            String curM = (telC != null && telC.turretMode() != null) ? telC.turretMode() : "balanced";
            String nxtM = "balanced".equals(curM) ? "ap" : ("ap".equals(curM) ? "aa" : "balanced");
            dispatchCommand("bastion turret mode " + nxtM);
            return true;
        }
        if (hoveredTurret == 2) {
            dispatchCommand("bastion stellar_strike");
            return true;
        }
        if (hoveredContract == 0) {
            dispatchCommand("bastion contract accept nest_clearout");
            return true;
        }
        if (hoveredContract == 1) {
            dispatchCommand("bastion contract accept convoy_escort");
            return true;
        }
        if (hoveredContract == 2) {
            SyncTelemetryPayload telK = StarfallHudClient.getCachedTelemetry();
            boolean hasC = (telK != null) && telK.contractActive();
            dispatchCommand(hasC ? "bastion contract abandon" : "bastion contract status");
            return true;
        }
        if (hoveredDiff >= 0 && hoveredDiff < DIFFS.length) {
            dispatchCommand(DIFFS[hoveredDiff].command);
            return true;
        }
        if (activeTab == 0 && hoveredRelocate) {
            if (!isRelocateArmed()) {
                relocateConfirmUntilMs = System.currentTimeMillis() + 15000L;
                playClick(mc);
                if (mc != null) {
                    dispatchCommand("bastion relocate arm");
                }
                return true;
            }
            relocateConfirmUntilMs = 0L;
            playSuccess(mc);
            this.onClose();
            if (mc != null) {
                dispatchCommand("bastion relocate confirm");
            }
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
        if (keyCode >= GLFW.GLFW_KEY_1 && keyCode <= GLFW.GLFW_KEY_6) {
            int idx = keyCode - GLFW.GLFW_KEY_1;
            if (idx >= 0 && idx < CARDS.length) {
                dispatchCommand(CARDS[idx].command);
                return true;
            }
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private void dispatchCommand(String command) {
        Minecraft mc = this.minecraft;
        if (command != null && (command.contains("upgrade") || command.contains("contract accept") || command.contains("repair confirm") || command.contains("recall"))) {
            playSuccess(mc);
        } else {
            playClick(mc);
        }
        this.onClose();
        if (mc != null && mc.player != null && command != null && !command.isEmpty()) {
            String escaped = command.replace("\\", "\\\\").replace("\"", "\\\"");
            PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                    "bastion_control", "execute", mc.player.blockPosition(), -1,
                    "{\"command\":\"" + escaped + "\"}"
            ));
        }
    }

    private static void playClick(Minecraft mc) {
        if (mc != null && mc.getSoundManager() != null) {
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.0F));
        }
    }

    private static void playSuccess(Minecraft mc) {
        if (mc != null && mc.getSoundManager() != null) {
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.EXPERIENCE_ORB_PICKUP, 1.15F));
        }
    }

    private static void drawOutline(GuiGraphics gg, int x, int y, int w, int h, int argb) {
        gg.fill(x, y, x + w, y + 1, argb);
        gg.fill(x, y + h - 1, x + w, y + h, argb);
        gg.fill(x, y, x + 1, y + h, argb);
        gg.fill(x + w - 1, y, x + w, y + h, argb);
    }
}
