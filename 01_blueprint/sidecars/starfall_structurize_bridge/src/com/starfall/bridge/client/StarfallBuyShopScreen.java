package com.starfall.bridge.client;

import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallHoloNetwork.ShopOfferEntry;
import com.starfall.bridge.StarfallHoloNetwork.ShopTabEntry;
import com.starfall.bridge.StarfallHoloNetwork.SyncShopCatalogPayload;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.FormattedCharSequence;
import net.minecraft.world.item.ItemStack;
import net.neoforged.neoforge.network.PacketDistributor;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** CS-style tactical grid Buy Menu replacing cluttered villager trade slots & player inventory UI. */
public final class StarfallBuyShopScreen extends Screen {
    private static final int COLS = 2;
    private static final int VISIBLE_ROWS = 4;
    private static final Map<String, String> AMMO_SHORT = new LinkedHashMap<>();

    static {
        AMMO_SHORT.put("9mm", "9mm");
        AMMO_SHORT.put("45acp", ".45ACP");
        AMMO_SHORT.put("556x45", "5.56");
        AMMO_SHORT.put("762x39", "7.62");
        AMMO_SHORT.put("762x54", "7.62x54");
        AMMO_SHORT.put("308", ".308");
        AMMO_SHORT.put("12g", "12G");
        AMMO_SHORT.put("rpg_rocket", "RPG");
        AMMO_SHORT.put("40mm", "40mm");
    }

    private SyncShopCatalogPayload catalog;
    private int scrollRows = 0;
    private int hoveredOfferIdx = -1;
    private int hoveredTabIdx = -1;
    private boolean hoveredAutoBuy = false;
    private boolean hoveredClose = false;
    private ItemStack hoveredIconStack = ItemStack.EMPTY;
    private long lastClickSentMs = 0L;

    public StarfallBuyShopScreen(SyncShopCatalogPayload initial) {
        super(Component.literal("軍需戰術採購"));
        this.catalog = initial;
    }

    public static void registerClient() {
        StarfallHoloNetwork.setClientShopConsumer(StarfallBuyShopScreen::openOrUpdate);
    }

    public static void openOrUpdate(SyncShopCatalogPayload payload) {
        if (payload == null) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc == null) return;
        if (mc.screen instanceof StarfallBuyShopScreen existing) {
            existing.updateCatalog(payload);
        } else {
            mc.setScreen(new StarfallBuyShopScreen(payload));
        }
        String fb = payload.feedbackMsg();
        if (fb != null && !fb.isEmpty()) {
            if (payload.feedbackError()) {
                playError(mc);
            } else {
                playPurchaseSuccess(mc);
            }
        }
    }

    public void updateCatalog(SyncShopCatalogPayload next) {
        if (next == null) return;
        boolean sameCat = this.catalog != null && next.activeCat().equals(this.catalog.activeCat());
        this.catalog = next;
        if (!sameCat) {
            this.scrollRows = 0;
        }
        int totalRows = Math.max(0, (offerList().size() + COLS - 1) / COLS);
        int maxScroll = Math.max(0, totalRows - VISIBLE_ROWS);
        if (this.scrollRows > maxScroll) this.scrollRows = maxScroll;
    }

    private List<ShopTabEntry> tabList() {
        return (catalog != null && catalog.tabs() != null) ? catalog.tabs() : List.of();
    }

    private List<ShopOfferEntry> offerList() {
        return (catalog != null && catalog.offers() != null) ? catalog.offers() : List.of();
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
        int panelW = Math.min(560, this.width - 16);
        int panelH = Math.min(404, this.height - 14);
        int left = (this.width - panelW) / 2;
        int top = (this.height - panelH) / 2;

        hoveredOfferIdx = -1;
        hoveredTabIdx = -1;
        hoveredAutoBuy = false;
        hoveredClose = false;
        hoveredIconStack = ItemStack.EMPTY;

        // CelesTech OS Industrial Gunmetal Chassis + Amber-Orange Tactical Accents
        gg.fill(0, 0, this.width, this.height, StarfallCelesTheme.BG_BACKDROP);
        StarfallCelesTheme.drawChassis(gg, left, top, panelW, panelH, StarfallCelesTheme.ACCENT);

        // Header strip
        StarfallCelesTheme.drawHeaderBar(gg, left, top, panelW, 28, StarfallCelesTheme.ACCENT, false);

        // Close button, bag slots pill, and Point Q [F1] Auto-Buy button on header right
        boolean narrowHeader = (panelW < 460);
        int closeW = narrowHeader ? 36 : 44;
        int closeX = left + panelW - closeW - 8;
        int closeY = top + 5;
        hoveredClose = (mouseX >= closeX && mouseX < closeX + closeW && mouseY >= closeY && mouseY < closeY + 18);
        gg.fill(closeX, closeY, closeX + closeW, closeY + 18, hoveredClose ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
        drawOutline(gg, closeX, closeY, closeW, 18, StarfallCelesTheme.STEEL_BRIGHT);
        gg.drawCenteredString(this.font, "關閉", closeX + closeW / 2, closeY + 5, StarfallCelesTheme.TEXT_BRIGHT);

        int freeSlots = catalog != null ? catalog.freeSlots() : 36;
        String bagTxt = freeSlots <= 0 ? "滿(0)" : ("空位:" + freeSlots);
        int bagAccent = freeSlots <= 0 ? StarfallCelesTheme.RED : (freeSlots <= 3 ? StarfallCelesTheme.AMBER : StarfallCelesTheme.GREEN);
        int bagW = Math.max(narrowHeader ? 52 : 66, this.font.width(bagTxt) + 10);
        int bagX = closeX - bagW - 5;
        gg.fill(bagX, closeY, bagX + bagW, closeY + 18, StarfallCelesTheme.CARD_DIM);
        drawOutline(gg, bagX, closeY, bagW, 18, bagAccent);
        gg.drawCenteredString(this.font, bagTxt, bagX + bagW / 2, closeY + 5, bagAccent);

        String autoTxt = narrowHeader ? "[F1] 補彈" : "[F1] 一鍵補彈+板";
        int autoW = Math.max(narrowHeader ? 62 : 92, this.font.width(autoTxt) + 10);
        int autoX = bagX - autoW - 5;
        hoveredAutoBuy = (mouseX >= autoX && mouseX < autoX + autoW && mouseY >= closeY && mouseY < closeY + 18);
        gg.fill(autoX, closeY, autoX + autoW, closeY + 18, hoveredAutoBuy ? StarfallCelesTheme.CARD_HOVER : StarfallCelesTheme.CARD_BG);
        drawOutline(gg, autoX, closeY, autoW, 18, hoveredAutoBuy ? StarfallCelesTheme.ACCENT_2 : StarfallCelesTheme.ACCENT);
        gg.drawCenteredString(this.font, autoTxt, autoX + autoW / 2, closeY + 5, hoveredAutoBuy ? StarfallCelesTheme.TEXT_BRIGHT : StarfallCelesTheme.ACCENT_2);

        String titleStr = (catalog != null && !catalog.title().isEmpty()) ? catalog.title() : "§6§l[CS 戰術採購選單]";
        gg.drawString(this.font, trimToFit(titleStr, Math.max(70, autoX - left - 16)), left + 10, top + 9, StarfallCelesTheme.TEXT_BRIGHT);

        // Balance summary bar
        int balY = top + 31;
        gg.fill(left + 8, balY, left + panelW - 8, balY + 18, StarfallCelesTheme.SURFACE);
        drawOutline(gg, left + 8, balY, panelW - 16, 18, StarfallCelesTheme.STEEL_BORDER);
        String activeCat = catalog != null ? catalog.activeCat() : "";
        String subBadge = null;
        int subColor = StarfallCelesTheme.ACCENT;
        if (activeCat.startsWith("outpost_spec_")) {
            subBadge = "前哨升級";
            subColor = StarfallCelesTheme.CYAN_INFO;
        } else if (activeCat.startsWith("tur_")) {
            subBadge = "砲塔系統";
            subColor = StarfallCelesTheme.ACCENT;
        } else if (activeCat.endsWith("_implants")) {
            subBadge = "義體強化";
            subColor = StarfallCelesTheme.GREEN;
        }
        int subBadgeW = 0;
        if (subBadge != null) {
            subBadgeW = StarfallCelesTheme.drawPillBadge(gg, this.font, subBadge, left + panelW - 12, balY + 3, subColor, subColor) + 8;
        }
        long pCoins = catalog != null ? catalog.personalCopper() : StarfallHudClient.getPersonalCopper();
        long tCoins = catalog != null ? catalog.teamCopper() : StarfallHudClient.getTeamCopper();
        String balLine = "§6💰 個人資金：§e" + StarfallHudClient.formatCoins(pCoins)
                + "   §7|   §6🏦 團隊金庫：§f" + StarfallHudClient.formatCoins(tCoins)
                + "   §7|   §a[左鍵] 買1組  §e[Shift+左鍵] 買5組";
        gg.drawString(this.font, trimToFit(balLine, Math.max(80, panelW - 24 - subBadgeW)), left + 13, balY + 5, StarfallCelesTheme.TEXT_BRIGHT);

        // CS Category Tabs bar (1..4)
        int tabY = balY + 21;
        int tabH = 20;
        List<ShopTabEntry> tabs = tabList();
        if (!tabs.isEmpty()) {
            int gap = 5;
            int tabAreaW = panelW - 16;
            int tabW = (tabAreaW - gap * Math.max(0, tabs.size() - 1)) / tabs.size();
            for (int i = 0; i < tabs.size(); i++) {
                ShopTabEntry tab = tabs.get(i);
                int tx0 = left + 8 + i * (tabW + gap);
                boolean active = tab.catId().equalsIgnoreCase(activeCat);
                boolean hov = (mouseX >= tx0 && mouseX < tx0 + tabW && mouseY >= tabY && mouseY < tabY + tabH);
                if (hov) hoveredTabIdx = i;
                int bg = active ? StarfallCelesTheme.CARD_HOVER : (hov ? StarfallCelesTheme.CARD_BG : StarfallCelesTheme.SURFACE);
                int brd = active ? StarfallCelesTheme.ACCENT : (hov ? StarfallCelesTheme.STEEL_BRIGHT : StarfallCelesTheme.STEEL_BORDER);
                gg.fill(tx0, tabY, tx0 + tabW, tabY + tabH, bg);
                drawOutline(gg, tx0, tabY, tabW, tabH, brd);
                if (active) gg.fill(tx0, tabY, tx0 + tabW, tabY + 2, StarfallCelesTheme.ACCENT_2);
                String tLbl = "[" + (i + 1) + "] " + tab.label();
                gg.drawCenteredString(this.font, trimToFit(tLbl, tabW - 8), tx0 + tabW / 2, tabY + 6, active ? StarfallCelesTheme.TEXT_BRIGHT : StarfallCelesTheme.TEXT);
            }
        }

        // Virtual Ammo or Public Shared Resource Strip at bottom of Shop
        boolean showAmmoStrip = "qm_ammo".equalsIgnoreCase(activeCat) || "ha_ammo".equalsIgnoreCase(activeCat);
        List<ShopOfferEntry> offers = offerList();
        int totalRows = (offers.size() + COLS - 1) / COLS;
        int maxScroll = Math.max(0, totalRows - VISIBLE_ROWS);
        if (scrollRows > maxScroll) scrollRows = maxScroll;

        int footerH = (maxScroll > 0) ? 58 : 48;
        int gridTop = tabY + (tabs.isEmpty() ? 2 : tabH + 5);
        int gridBottom = top + panelH - footerH - 4;
        int gridH = Math.max(120, gridBottom - gridTop);

        int gapX = 8;
        int gapY = (gridH < 210) ? 4 : 6;
        int cardW = (panelW - 16 - gapX) / COLS;
        int cardH = Math.max(38, (gridH - gapY * (VISIBLE_ROWS - 1)) / VISIBLE_ROWS);

        int startIdx = scrollRows * COLS;
        int endIdx = Math.min(offers.size(), startIdx + COLS * VISIBLE_ROWS);
        ShopOfferEntry hoveredOffer = null;

        if (offers.isEmpty()) {
            int ecX = left + 16;
            int ecY = gridTop + 10;
            int ecW = panelW - 32;
            int ecH = Math.min(180, Math.max(96, gridH - 20));
            gg.fill(ecX, ecY, ecX + ecW, ecY + ecH, StarfallCelesTheme.CARD_BG);
            drawOutline(gg, ecX, ecY, ecW, ecH, StarfallCelesTheme.AMBER);
            StarfallCelesTheme.drawCornerBrackets(gg, ecX, ecY, ecW, ecH, 7, StarfallCelesTheme.AMBER);
            gg.fill(ecX, ecY, ecX + 3, ecY + ecH, StarfallCelesTheme.AMBER);
            gg.drawCenteredString(this.font, "§e⚠ 此分頁目前沒有可購買項目", ecX + ecW / 2, ecY + 14, StarfallCelesTheme.AMBER);

            String rawHint = (catalog != null && catalog.emptyHint() != null && !catalog.emptyHint().isEmpty())
                    ? catalog.emptyHint()
                    : "§f請先提升基地或軍需站等級；可點擊上方 [1]~[4] 切換分頁或查看各分區終端機。";
            List<FormattedCharSequence> wrapped = this.font.split(Component.literal(rawHint), Math.max(120, ecW - 32));
            int lineY = ecY + 36;
            int maxLines = Math.max(1, (ecH - 64) / 12);
            for (int li = 0; li < Math.min(maxLines, wrapped.size()); li++) {
                gg.drawString(this.font, wrapped.get(li), ecX + 16, lineY + li * 12, StarfallCelesTheme.TEXT);
            }
            gg.drawCenteredString(this.font, "§7[1]~[4] 切換分頁  |  [ESC / 右鍵] 關閉", ecX + ecW / 2, ecY + ecH - 18, StarfallCelesTheme.GRAY);
        }

        for (int idx = startIdx; idx < endIdx; idx++) {
            int rel = idx - startIdx;
            int col = rel % COLS;
            int row = rel / COLS;
            int cx0 = left + 8 + col * (cardW + gapX);
            int cy0 = gridTop + row * (cardH + gapY);

            ShopOfferEntry o = offers.get(idx);
            boolean hov = (mouseX >= cx0 && mouseX < cx0 + cardW && mouseY >= cy0 && mouseY < cy0 + cardH);
            if (hov) {
                hoveredOfferIdx = idx;
                hoveredOffer = o;
            }

            boolean enoughCoins = (pCoins >= o.copperCost());
            boolean needM1 = o.buyMat1() != null && !o.buyMat1().isEmpty();
            boolean needM2 = o.buyMat2() != null && !o.buyMat2().isEmpty();
            boolean enoughM1 = !needM1 || (o.ownedMat1() >= o.buyMat1().getCount());
            boolean enoughM2 = !needM2 || (o.ownedMat2() >= o.buyMat2().getCount());
            boolean spaceOk = o.isVirtualAmmo() || o.isInstantUpgrade() || o.canFitBag();
            boolean buyable = enoughCoins && enoughM1 && enoughM2 && spaceOk;

            int accent;
            String badgeTxt;
            String statusText;
            if (!spaceOk) {
                accent = StarfallCelesTheme.RED;
                badgeTxt = "背包已滿";
                statusText = "§c背包已滿（免扣款護欄）";
            } else if (!enoughCoins) {
                accent = StarfallCelesTheme.RED;
                badgeTxt = "餘額不足";
                statusText = "§c資金不足";
            } else if (!enoughM1 || !enoughM2) {
                accent = StarfallCelesTheme.AMBER;
                badgeTxt = "缺材料";
                statusText = "§e缺少升級材料";
            } else if (o.isVirtualAmmo()) {
                accent = StarfallCelesTheme.ACCENT;
                badgeTxt = "免格入庫";
                statusText = "§6點擊購買・直入虛擬彈藥庫";
            } else if (o.isInstantUpgrade()) {
                accent = StarfallCelesTheme.ACCENT_2;
                badgeTxt = "一鍵升級";
                statusText = "§e點擊執行即時升級";
            } else {
                accent = StarfallCelesTheme.GREEN;
                badgeTxt = "可購買";
                statusText = "§a點擊購買入背包";
            }

            int bg = hov
                    ? (buyable ? StarfallCelesTheme.CARD_HOVER : 0xFF23161B)
                    : (buyable ? StarfallCelesTheme.CARD_BG : StarfallCelesTheme.CARD_DIM);
            int brd = hov ? accent : StarfallCelesTheme.STEEL_BORDER;
            gg.fill(cx0, cy0, cx0 + cardW, cy0 + cardH, bg);
            drawOutline(gg, cx0, cy0, cardW, cardH, brd);
            gg.fill(cx0, cy0, cx0 + 3, cy0 + cardH, accent);
            if (hov) {
                StarfallCelesTheme.drawCornerBrackets(gg, cx0, cy0, cardW, cardH, 6, accent);
            }

            // 20x20 Framed ItemStack icon (suppress overlapping stack text since title includes ×count)
            int iconX = cx0 + 9;
            int iconY = cy0 + Math.max(4, (cardH - 16) / 2);
            gg.fill(iconX - 2, iconY - 2, iconX + 18, iconY + 18, StarfallCelesTheme.SURFACE);
            drawOutline(gg, iconX - 2, iconY - 2, 20, 20, (0x88000000) | (accent & 0xFFFFFF));
            if (o.sellStack() != null && !o.sellStack().isEmpty()) {
                gg.renderItem(o.sellStack(), iconX, iconY);
                gg.renderItemDecorations(this.font, o.sellStack(), iconX, iconY, "");
                if (mouseX >= iconX - 2 && mouseX < iconX + 18 && mouseY >= iconY - 2 && mouseY < iconY + 18) {
                    hoveredIconStack = o.sellStack();
                }
            }

            // Right-aligned status pill + trimmed title + price + guidance line + status line
            int tx = cx0 + 34;
            int maxTW = cardW - 40;
            int nameRowY = (cardH < 48) ? (cy0 + 4) : (cy0 + 6);
            int badgeW = StarfallCelesTheme.drawPillBadge(gg, this.font, badgeTxt, cx0 + cardW - 5, Math.max(cy0 + 3, nameRowY - 2), accent, accent);
            int maxNameW = Math.max(40, maxTW - badgeW - 6);
            String nameStr = o.displayName();
            if (o.sellStack() != null && o.sellStack().getCount() > 1 && !nameStr.contains("×")) {
                nameStr = nameStr + " §7×" + o.sellStack().getCount();
            }
            gg.drawString(this.font, trimToFit("§f" + nameStr, maxNameW), tx, nameRowY, buyable ? StarfallCelesTheme.TEXT_BRIGHT : StarfallCelesTheme.GRAY);

            StringBuilder priceSb = new StringBuilder();
            if (o.copperCost() > 0L) {
                priceSb.append(enoughCoins ? "§a" : "§c").append(StarfallHudClient.formatCoins(o.copperCost()));
            }
            if (needM1) {
                if (priceSb.length() > 0) priceSb.append(" §7+ ");
                priceSb.append(enoughM1 ? "§a" : "§c")
                        .append(o.buyMat1().getHoverName().getString())
                        .append("×").append(o.buyMat1().getCount())
                        .append("§7(").append(o.ownedMat1()).append(")");
            }
            if (needM2) {
                if (priceSb.length() > 0) priceSb.append(" §7+ ");
                priceSb.append(enoughM2 ? "§a" : "§c")
                        .append(o.buyMat2().getHoverName().getString())
                        .append("×").append(o.buyMat2().getCount())
                        .append("§7(").append(o.ownedMat2()).append(")");
            }
            int priceRowY = (cardH < 48) ? (cy0 + 16) : (cy0 + 19);
            gg.drawString(this.font, trimToFit(priceSb.toString(), maxTW), tx, priceRowY, StarfallCelesTheme.TEXT);

            String prereq = (o.prereqHint() != null) ? o.prereqHint().trim() : "";
            String desc = (o.description() != null) ? o.description().trim() : "";
            String cueLine = !prereq.isEmpty() ? prereq : desc;
            if (!cueLine.isEmpty()) {
                cueLine = cueLine.replace("・同型號限持 1 把", "")
                        .replace("同型號限持 1 把", "")
                        .replace("適用口徑 ", "口徑 ")
                        .trim();
            }
            if (cardH >= 52 && !cueLine.isEmpty()) {
                int cueColor = !prereq.isEmpty() ? StarfallCelesTheme.AMBER : 0xFFB0BAC5;
                gg.drawString(this.font, trimToFit(cueLine, maxTW), tx, cy0 + 31, cueColor);
            }

            if (cardH >= 40) {
                gg.drawString(this.font, trimToFit(statusText, maxTW), tx, cy0 + cardH - 10, StarfallCelesTheme.TEXT);
            }
        }

        // Scrollbar hint if > 8 items
        if (maxScroll > 0) {
            String scHint = "▲▼ 滾輪翻頁 (" + (scrollRows + 1) + "/" + (maxScroll + 1) + ")";
            gg.drawString(this.font, scHint, left + panelW - this.font.width(scHint) - 10, gridBottom + 1, StarfallCelesTheme.GRAY);
        }

        // Live strip above footer: Virtual Ammo on ammo tabs, Public Shared Resource Pool on all other tabs
        int footBarY = top + panelH - 25;
        int ammoY = footBarY - 22;
        gg.fill(left + 8, ammoY, left + panelW - 8, ammoY + 19, StarfallCelesTheme.SURFACE);
        drawOutline(gg, left + 8, ammoY, panelW - 16, 19, StarfallCelesTheme.STEEL_BORDER);
        gg.fill(left + 8, ammoY, left + 11, ammoY + 19, showAmmoStrip ? StarfallCelesTheme.ACCENT : StarfallCelesTheme.CYAN_INFO);
        String stripLine = showAmmoStrip
                ? buildCompactAmmoLine()
                : ("§b📦 公共資源池(商店自動扣用)：" + StarfallHudClient.formatCompactPublicResources());
        gg.drawString(this.font, trimToFit(stripLine, panelW - 26), left + 15, ammoY + 5, StarfallCelesTheme.TEXT);

        // Footer feedback (legacy villager merchant fallback removed in v0.34.0)
        String fb = (catalog != null && catalog.feedbackMsg() != null && !catalog.feedbackMsg().isEmpty())
                ? catalog.feedbackMsg()
                : "§7點擊商品直接從數位資金扣款・[F1] 依手中槍枝自動補彈與防彈板";
        int fbColor = (catalog != null && catalog.feedbackError()) ? StarfallCelesTheme.RED : StarfallCelesTheme.GREEN;
        gg.drawString(this.font, trimToFit(fb, Math.max(80, panelW - 20)), left + 10, footBarY + 5, fbColor);

        // Hover tooltip over item icon or full offer card guidance
        if (!hoveredIconStack.isEmpty()) {
            gg.renderTooltip(this.font, hoveredIconStack, mouseX, mouseY);
        } else if (hoveredOffer != null) {
            String dStr = hoveredOffer.description() != null ? hoveredOffer.description().trim() : "";
            String pStr = hoveredOffer.prereqHint() != null ? hoveredOffer.prereqHint().trim() : "";
            if (!dStr.isEmpty() || !pStr.isEmpty()) {
                List<Component> tip = new ArrayList<>();
                tip.add(Component.literal("§f§l" + hoveredOffer.displayName()));
                if (!dStr.isEmpty()) {
                    tip.add(Component.literal("§7" + dStr));
                }
                if (!pStr.isEmpty()) {
                    tip.add(Component.literal("§e前置/說明：§f" + pStr));
                }
                if (hoveredOffer.copperCost() > 0L) {
                    boolean okC = (pCoins >= hoveredOffer.copperCost());
                    tip.add(Component.literal((okC ? "§a" : "§c") + "費用：" + StarfallHudClient.formatCoins(hoveredOffer.copperCost())));
                }
                if (hoveredOffer.buyMat1() != null && !hoveredOffer.buyMat1().isEmpty()) {
                    int need1 = hoveredOffer.buyMat1().getCount();
                    boolean ok1 = hoveredOffer.ownedMat1() >= need1;
                    tip.add(Component.literal((ok1 ? "§a" : "§c") + "材料：" + hoveredOffer.buyMat1().getHoverName().getString()
                            + " ×" + need1 + " §7(背包+公共池 共 " + hoveredOffer.ownedMat1() + ")"));
                }
                if (hoveredOffer.buyMat2() != null && !hoveredOffer.buyMat2().isEmpty()) {
                    int need2 = hoveredOffer.buyMat2().getCount();
                    boolean ok2 = hoveredOffer.ownedMat2() >= need2;
                    tip.add(Component.literal((ok2 ? "§a" : "§c") + "材料2：" + hoveredOffer.buyMat2().getHoverName().getString()
                            + " ×" + need2 + " §7(背包+公共池 共 " + hoveredOffer.ownedMat2() + ")"));
                }
                gg.renderComponentTooltip(this.font, tip, mouseX, mouseY);
            }
        }
    }

    private String buildCompactAmmoLine() {
        Map<String, Integer> map = StarfallHudClient.getCachedAmmo();
        StringBuilder sb = new StringBuilder("§b虛擬彈藥庫(免格)：");
        int count = 0;
        for (Map.Entry<String, String> e : AMMO_SHORT.entrySet()) {
            String full = "tacz:" + e.getKey();
            int val = map.getOrDefault(full, map.getOrDefault(e.getKey(), 0));
            if (count > 0) sb.append(" §7| ");
            sb.append(val > 0 ? "§f" : "§7").append(e.getValue()).append(":").append(val > 0 ? "§e" : "§8").append(val);
            count++;
        }
        return sb.toString();
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double scrollX, double scrollY) {
        int totalRows = (offerList().size() + COLS - 1) / COLS;
        int maxScroll = Math.max(0, totalRows - VISIBLE_ROWS);
        if (maxScroll > 0) {
            if (scrollY < 0) scrollRows = Math.min(maxScroll, scrollRows + 1);
            else if (scrollY > 0) scrollRows = Math.max(0, scrollRows - 1);
            return true;
        }
        return super.mouseScrolled(mouseX, mouseY, scrollX, scrollY);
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

        if (hoveredClose) {
            playClick(mc);
            this.onClose();
            return true;
        }
        if (hoveredAutoBuy) {
            playClick(mc);
            String cat = (catalog != null && !catalog.activeCat().isEmpty()) ? catalog.activeCat() : "qm_ammo";
            sendCmd(mc, "bastion shop_autobuy " + cat);
            return true;
        }
        if (hoveredTabIdx >= 0 && hoveredTabIdx < tabList().size()) {
            playClick(mc);
            sendCmd(mc, "bastion shop " + tabList().get(hoveredTabIdx).catId());
            return true;
        }
        if (hoveredOfferIdx >= 0 && hoveredOfferIdx < offerList().size() && catalog != null) {
            long nowMs = System.currentTimeMillis();
            if ((nowMs - lastClickSentMs) < 60L) {
                return true;
            }
            lastClickSentMs = nowMs;
            playClick(mc);
            ShopOfferEntry o = offerList().get(hoveredOfferIdx);
            int qty = (!o.isInstantUpgrade() && Screen.hasShiftDown()) ? 5 : 1;
            sendCmd(mc, "bastion shop_buy " + catalog.activeCat() + " " + o.index() + " " + qty);
            return true;
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_F1) {
            playClick(this.minecraft);
            String cat = (catalog != null && !catalog.activeCat().isEmpty()) ? catalog.activeCat() : "qm_ammo";
            sendCmd(this.minecraft, "bastion shop_autobuy " + cat);
            return true;
        }
        if (keyCode >= GLFW.GLFW_KEY_1 && keyCode <= GLFW.GLFW_KEY_4) {
            int tIdx = keyCode - GLFW.GLFW_KEY_1;
            if (tIdx >= 0 && tIdx < tabList().size()) {
                playClick(this.minecraft);
                sendCmd(this.minecraft, "bastion shop " + tabList().get(tIdx).catId());
                return true;
            }
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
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

    private static void sendCmd(Minecraft mc, String cmd) {
        if (mc != null && mc.player != null && cmd != null && !cmd.isEmpty()) {
            String escaped = cmd.replace("\\", "\\\\").replace("\"", "\\\"");
            PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                    "shop", "execute", mc.player.blockPosition(), -1,
                    "{\"command\":\"" + escaped + "\"}"
            ));
        }
    }

    private static void playClick(Minecraft mc) {
        if (mc != null && mc.getSoundManager() != null) {
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.0F));
        }
    }

    private static void playPurchaseSuccess(Minecraft mc) {
        if (mc != null && mc.getSoundManager() != null) {
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.EXPERIENCE_ORB_PICKUP, 1.25F));
        }
    }

    private static void playError(Minecraft mc) {
        if (mc != null && mc.getSoundManager() != null) {
            mc.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.VILLAGER_NO, 1.0F));
        }
    }

    private static void drawOutline(GuiGraphics gg, int x, int y, int w, int h, int argb) {
        gg.fill(x, y, x + w, y + 1, argb);
        gg.fill(x, y + h - 1, x + w, y + h, argb);
        gg.fill(x, y, x + 1, y + h, argb);
        gg.fill(x + w - 1, y, x + w, y + h, argb);
    }
}
