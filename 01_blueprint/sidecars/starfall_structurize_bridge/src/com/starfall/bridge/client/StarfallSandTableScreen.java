package com.starfall.bridge.client;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.starfall.bridge.StarfallHoloNetwork;
import com.starfall.bridge.StarfallHoloNetwork.SandTableActionPayload;
import com.starfall.bridge.StarfallHoloNetwork.SyncContourGridPayload;
import com.starfall.bridge.StarfallHoloNetwork.SyncSandTableStatePayload;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.neoforged.neoforge.network.PacketDistributor;

import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.zip.GZIPInputStream;

/**
 * 3x3 Strategic Sand Table Command Terminal (v5):
 * - Phase 0 (phase == 0): 80x80 noise contour map + water/ice/lava shading + 3-mode HQ + Enemy Citadel +
 *   Outposts/Mining Outposts + switchback curves/tunnels/roundabouts + coop 10s CAS lock/cooldown +
 *   standard/full scale + difficulty + 3-tier free rerolls + Confirm Phase 1.
 * - Phase 1 (phase == 1): Live tactical radar (Blue=Friendly, Green=Mining, Red=Enemy, Yellow Flash=DAMAGED,
 *   convoys, player spurs) + clickable road segments for remote single/lane widening & inspect_damaged,
 *   plus Base Ops & Tech Tree tab.
 */
public final class StarfallSandTableScreen extends Screen {
    private static final String[] DIFFS = {"relaxed", "standard", "nightmare", "apocalypse"};
    private static final String[] DIFF_LABELS = {"休閒", "標準", "噩夢", "天啟"};
    private static final int[] CREW_PRESETS = {0, 4, 8, 12};

    // Network-synced caches shared across screen opens
    private static volatile SyncContourGridPayload cachedContour = null;
    private static volatile int cachedContourEpoch = -1;
    private static volatile int[] decodedHeights = null;
    private static volatile byte[] decodedKinds = null;
    private static volatile SyncSandTableStatePayload cachedSandTable = null;

    private final BlockPos terminalPos;

    // Parsed state
    private int phase = 0;
    private String scale = "standard";
    private String difficulty = "standard";
    private String hqMode = "plains";
    private int hqX = 0;
    private int hqY = 64;
    private int hqZ = 0;
    private int citX = 900;
    private int citZ = 0;
    private String lockHolderName = "";
    private int cooldownTicksLeft = 0;
    private long lastSyncMs = 0L;

    // Legacy snapshot / Ops fields
    private boolean victoryAchieved = false;
    private int hqLevel = 1;
    private int outpostCount = 0;
    private int citadelShields = 4;
    private boolean citadelBarrierDown = false;
    private String convoyMode = "armed_escort";
    private int ambientCrewCap = 8;
    private boolean pvpFf = false;
    private long copper = 0L;
    private int mffsLv = 0;
    private int powerLv = 1;
    private int turretLv = 1;
    private int ae2Lv = 0;
    private int icbmCooldownSec = 0;
    private int overdriveCooldownSec = 0;
    private final Set<String> unlockedTechs = new HashSet<>();

    // Parsed radar geometry
    private final List<RadarNode> radarNodes = new ArrayList<>();
    private final List<RadarEdge> radarEdges = new ArrayList<>();
    private final List<RadarRoundabout> radarRoundabouts = new ArrayList<>();
    private final List<RadarPoi> radarPois = new ArrayList<>();
    private final List<int[]> damagedCoords = new ArrayList<>();
    private final List<String> damagedSites = new ArrayList<>();
    private final List<RadarSpur> radarSpurs = new ArrayList<>();
    private final List<RadarConvoy> radarConvoys = new ArrayList<>();

    // Interactive selection state
    private int activeTab = 0; // 0=Sand Table / Radar, 1=Ops & Tech
    private int opsSubTab = 0; // 0=Ops, 1=Tech
    private String selectedEdgeKey = "";
    private String selectedEdgeLane = "";
    private int selectedEdgeLv = 1;
    private int selectedEdgeHp = 100;
    private boolean selectedEdgeSevered = false;
    private String selectedNodeCode = "";
    private String inspectedCoordsText = "";

    private static final class RadarNode {
        final String code, name, lane, owner, terrainMode;
        final boolean isMining, ruinLv0;
        final int idx, x, y, z, tier, mainLv, crateTier;

        RadarNode(int idx, String code, String name, String lane, boolean isMining, int crateTier,
                  int x, int y, int z, String terrainMode, String owner, int tier, int mainLv, boolean ruinLv0) {
            this.idx = idx;
            this.code = code;
            this.name = name;
            this.lane = lane;
            this.isMining = isMining;
            this.crateTier = crateTier;
            this.x = x;
            this.y = y;
            this.z = z;
            this.terrainMode = terrainMode;
            this.owner = owner;
            this.tier = tier;
            this.mainLv = mainLv;
            this.ruinLv0 = ruinLv0;
        }
    }

    private static final class RadarEdge {
        final String key, a, b, lane;
        final int lv, hp;
        final boolean severed, hasBridge, hasTunnel;
        final List<int[]> pts; // [x, z, kind(0=road,1=bridge,2=tunnel)]

        RadarEdge(String key, String a, String b, String lane, int lv, int hp, boolean severed,
                  boolean hasBridge, boolean hasTunnel, List<int[]> pts) {
            this.key = key;
            this.a = a;
            this.b = b;
            this.lane = lane;
            this.lv = lv;
            this.hp = hp;
            this.severed = severed;
            this.hasBridge = hasBridge;
            this.hasTunnel = hasTunnel;
            this.pts = pts;
        }
    }

    private record RadarRoundabout(String id, int x, int z, int radius) {
    }

    private record RadarPoi(String id, String kind, int x, int z, boolean cleared) {
    }

    private record RadarSpur(String id, String owner, int progress, List<int[]> pts) {
    }

    private record RadarConvoy(String id, String state, int x, int z) {
    }

    public StarfallSandTableScreen(BlockPos pos, String snapshotJson) {
        super(Component.literal("3×3 全息戰略沙盤"));
        this.terminalPos = pos == null ? BlockPos.ZERO : pos;
        parseSnapshot(snapshotJson);
        applyCachedSandTableFields();
    }

    public static void applyContourGrid(SyncContourGridPayload payload) {
        if (payload == null) return;
        cachedContour = payload;
        if (payload.campaignEpoch() != cachedContourEpoch || decodedHeights == null) {
            cachedContourEpoch = payload.campaignEpoch();
            decodeContourPayload(payload);
        }
    }

    public static void applySandTableState(SyncSandTableStatePayload payload) {
        if (payload == null) return;
        cachedSandTable = payload;
        Minecraft mc = Minecraft.getInstance();
        if (mc != null && mc.screen instanceof StarfallSandTableScreen screen) {
            mc.execute(screen::refreshFromNetwork);
        }
    }

    public static void clearClientCaches() {
        cachedContour = null;
        cachedContourEpoch = -1;
        decodedHeights = null;
        decodedKinds = null;
        cachedSandTable = null;
    }

    private static void decodeContourPayload(SyncContourGridPayload p) {
        byte[] gz = p.gzipPayload();
        if (gz == null || gz.length == 0) return;
        try (GZIPInputStream gis = new GZIPInputStream(new ByteArrayInputStream(gz))) {
            byte[] raw = gis.readAllBytes();
            int gw = Math.max(1, p.width());
            int gh = Math.max(1, p.height());
            int n = gw * gh;
            if (raw.length < 3) return;

            int flags = raw[0] & 0xFF;
            int strideShift = (flags >>> 4) & 0x03;
            int mode = flags & 0x0F;
            int stride = 1 << strideShift;
            int qStep = Math.max(1, raw[1] & 0xFF);
            int sw = (gw + stride - 1) / stride;
            int sh = (gh + stride - 1) / stride;
            int sCount = sw * sh;

            int[] sHeights = new int[sCount];
            byte[] sKinds = new byte[sCount];
            if (mode == 1) {
                if (raw.length < 2 + sCount) return;
                for (int i = 0; i < sCount; i++) {
                    int b = raw[2 + i] & 0xFF;
                    sHeights[i] = p.yMin() + ((b >>> 4) & 0x0F) * qStep;
                    sKinds[i] = (byte) (b & 0x0F);
                }
            } else {
                if (raw.length < 2 + sCount) return;
                for (int i = 0; i < sCount; i++) {
                    sHeights[i] = p.yMin() + (raw[2 + i] & 0xFF) * qStep;
                }
                int nibbleStart = 2 + sCount;
                for (int i = 0; i < sCount; i += 2) {
                    int byteIdx = nibbleStart + (i >> 1);
                    if (byteIdx >= raw.length) break;
                    int packed = raw[byteIdx] & 0xFF;
                    sKinds[i] = (byte) (packed & 0x0F);
                    if (i + 1 < sCount) {
                        sKinds[i + 1] = (byte) ((packed >>> 4) & 0x0F);
                    }
                }
            }

            if (stride == 1 && sw == gw && sh == gh) {
                decodedHeights = sHeights;
                decodedKinds = sKinds;
                return;
            }

            // Smooth bilinear upscale for height + nearest-neighbor for surfaceKind
            int[] heights = new int[n];
            byte[] kinds = new byte[n];
            for (int gzIdx = 0; gzIdx < gh; gzIdx++) {
                double fz = (double) gzIdx / (double) stride;
                int sz0 = Math.min(sh - 1, (int) Math.floor(fz));
                int sz1 = Math.min(sh - 1, sz0 + 1);
                double tz = fz - sz0;
                int szNear = Math.min(sh - 1, (int) Math.round(fz));
                for (int gxIdx = 0; gxIdx < gw; gxIdx++) {
                    double fx = (double) gxIdx / (double) stride;
                    int sx0 = Math.min(sw - 1, (int) Math.floor(fx));
                    int sx1 = Math.min(sw - 1, sx0 + 1);
                    double tx = fx - sx0;
                    int sxNear = Math.min(sw - 1, (int) Math.round(fx));

                    double h00 = sHeights[sz0 * sw + sx0];
                    double h10 = sHeights[sz0 * sw + sx1];
                    double h01 = sHeights[sz1 * sw + sx0];
                    double h11 = sHeights[sz1 * sw + sx1];
                    double hTop = h00 + (h10 - h00) * tx;
                    double hBot = h01 + (h11 - h01) * tx;
                    heights[gzIdx * gw + gxIdx] = (int) Math.round(hTop + (hBot - hTop) * tz);
                    kinds[gzIdx * gw + gxIdx] = sKinds[szNear * sw + sxNear];
                }
            }
            decodedHeights = heights;
            decodedKinds = kinds;
        } catch (Throwable ignored) {
        }
    }

    private void refreshFromNetwork() {
        applyCachedSandTableFields();
        this.init();
    }

    private void applyCachedSandTableFields() {
        SyncSandTableStatePayload st = cachedSandTable;
        if (st == null) return;
        this.phase = st.phase();
        this.scale = (st.scale() == null || st.scale().isEmpty()) ? "standard" : st.scale();
        this.difficulty = (st.difficulty() == null || st.difficulty().isEmpty()) ? "standard" : st.difficulty();
        this.hqMode = (st.hqMode() == null || st.hqMode().isEmpty()) ? "plains" : st.hqMode();
        this.hqX = st.hqX();
        this.hqY = st.hqY();
        this.hqZ = st.hqZ();
        this.citX = st.citX();
        this.citZ = st.citZ();
        this.lockHolderName = st.lockHolderName() == null ? "" : st.lockHolderName();
        this.cooldownTicksLeft = Math.max(0, st.cooldownTicksLeft());
        this.lastSyncMs = System.currentTimeMillis();
        parseRadarJson(st.radarJson());
    }

    private void parseSnapshot(String json) {
        try {
            if (json == null || json.isEmpty()) return;
            JsonObject obj = JsonParser.parseString(json).getAsJsonObject();
            if (obj.has("campaignStarted")) {
                this.phase = obj.get("campaignStarted").getAsBoolean() ? 1 : 0;
            }
            if (obj.has("victoryAchieved")) victoryAchieved = obj.get("victoryAchieved").getAsBoolean();
            if (obj.has("difficulty") && !obj.get("difficulty").isJsonNull()) difficulty = obj.get("difficulty").getAsString();
            if (obj.has("hqLevel")) hqLevel = Math.max(1, obj.get("hqLevel").getAsInt());
            if (obj.has("outpostCount")) outpostCount = Math.max(0, obj.get("outpostCount").getAsInt());
            if (obj.has("citadelShields")) citadelShields = Math.max(0, obj.get("citadelShields").getAsInt());
            if (obj.has("citadelBarrierDown")) citadelBarrierDown = obj.get("citadelBarrierDown").getAsBoolean();
            if (obj.has("convoyMode") && !obj.get("convoyMode").isJsonNull()) convoyMode = obj.get("convoyMode").getAsString();
            if (obj.has("ambientCrewCap")) ambientCrewCap = obj.get("ambientCrewCap").getAsInt();
            if (obj.has("pvpFf")) pvpFf = obj.get("pvpFf").getAsBoolean();
            if (obj.has("copper")) copper = obj.get("copper").getAsLong();
            if (obj.has("mffsLv")) mffsLv = Math.max(0, obj.get("mffsLv").getAsInt());
            if (obj.has("powerLv")) powerLv = Math.max(1, obj.get("powerLv").getAsInt());
            if (obj.has("turretLv")) turretLv = Math.max(0, obj.get("turretLv").getAsInt());
            if (obj.has("ae2Lv")) ae2Lv = Math.max(0, obj.get("ae2Lv").getAsInt());
            if (obj.has("icbmCooldownSec")) icbmCooldownSec = Math.max(0, obj.get("icbmCooldownSec").getAsInt());
            if (obj.has("overdriveCooldownSec")) overdriveCooldownSec = Math.max(0, obj.get("overdriveCooldownSec").getAsInt());
            unlockedTechs.clear();
            if (obj.has("unlockedTechs") && obj.get("unlockedTechs").isJsonArray()) {
                for (JsonElement el : obj.getAsJsonArray("unlockedTechs")) {
                    if (el != null && !el.isJsonNull()) unlockedTechs.add(el.getAsString());
                }
            }
            if (cachedSandTable == null && (obj.has("warfrontNodes") || obj.has("warfrontEdges"))) {
                JsonObject fallbackRadar = new JsonObject();
                if (obj.has("warfrontNodes")) fallbackRadar.add("nodes", obj.get("warfrontNodes"));
                if (obj.has("warfrontEdges")) fallbackRadar.add("edges", obj.get("warfrontEdges"));
                if (obj.has("activeConvoys")) fallbackRadar.add("convoys", obj.get("activeConvoys"));
                parseRadarJson(fallbackRadar.toString());
            }
        } catch (Throwable ignored) {
        }
    }

    private void parseRadarJson(String radarJson) {
        radarNodes.clear();
        radarEdges.clear();
        radarRoundabouts.clear();
        radarPois.clear();
        damagedCoords.clear();
        damagedSites.clear();
        radarSpurs.clear();
        radarConvoys.clear();
        if (radarJson == null || radarJson.isEmpty()) return;
        try {
            JsonObject r = JsonParser.parseString(radarJson).getAsJsonObject();
            if (r.has("nodes") && r.get("nodes").isJsonArray()) {
                for (JsonElement el : r.getAsJsonArray("nodes")) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject nd = el.getAsJsonObject();
                    radarNodes.add(new RadarNode(
                            getInt(nd, "idx", 0),
                            getStr(nd, "code", "OP"),
                            getStr(nd, "name", "前哨"),
                            getStr(nd, "lane", "center"),
                            nd.has("is_mining") && nd.get("is_mining").getAsBoolean(),
                            getInt(nd, "crate_tier", 1),
                            getInt(nd, "x", 0),
                            getInt(nd, "y", 64),
                            getInt(nd, "z", 0),
                            getStr(nd, "terrain_mode", "plains"),
                            getStr(nd, "owner", "neutral"),
                            getInt(nd, "tier", 1),
                            getInt(nd, "main_lv", 0),
                            nd.has("ruin_lv0") && nd.get("ruin_lv0").getAsBoolean()
                    ));
                }
            }
            if (r.has("edges") && r.get("edges").isJsonArray()) {
                for (JsonElement el : r.getAsJsonArray("edges")) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject ed = el.getAsJsonObject();
                    List<int[]> pts = new ArrayList<>();
                    if (ed.has("pts") && ed.get("pts").isJsonArray()) {
                        for (JsonElement pel : ed.getAsJsonArray("pts")) {
                            if (pel != null && pel.isJsonArray()) {
                                JsonArray pa = pel.getAsJsonArray();
                                if (pa.size() >= 2) {
                                    pts.add(new int[]{
                                            pa.get(0).getAsInt(),
                                            pa.get(1).getAsInt(),
                                            pa.size() >= 3 ? pa.get(2).getAsInt() : 0
                                    });
                                }
                            }
                        }
                    }
                    String eKey = getStr(ed, "key", "");
                    RadarEdge edgeObj = new RadarEdge(
                            eKey,
                            getStr(ed, "a", ""),
                            getStr(ed, "b", ""),
                            getStr(ed, "lane", "center"),
                            getInt(ed, "lv", 1),
                            getInt(ed, "hp", 100),
                            ed.has("severed") && ed.get("severed").getAsBoolean(),
                            ed.has("has_bridge") && ed.get("has_bridge").getAsBoolean(),
                            ed.has("has_tunnel") && ed.get("has_tunnel").getAsBoolean(),
                            pts
                    );
                    radarEdges.add(edgeObj);
                    if (eKey.equals(selectedEdgeKey)) {
                        selectedEdgeLv = edgeObj.lv;
                        selectedEdgeHp = edgeObj.hp;
                        selectedEdgeSevered = edgeObj.severed;
                        selectedEdgeLane = edgeObj.lane;
                    }
                }
            }
            if (r.has("roundabouts") && r.get("roundabouts").isJsonArray()) {
                for (JsonElement el : r.getAsJsonArray("roundabouts")) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject rb = el.getAsJsonObject();
                    radarRoundabouts.add(new RadarRoundabout(
                            getStr(rb, "id", "rb"),
                            getInt(rb, "x", 0),
                            getInt(rb, "z", 0),
                            getInt(rb, "radius", 12)
                    ));
                }
            }
            if (r.has("pois") && r.get("pois").isJsonArray()) {
                for (JsonElement el : r.getAsJsonArray("pois")) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject po = el.getAsJsonObject();
                    radarPois.add(new RadarPoi(
                            getStr(po, "id", "POI"),
                            getStr(po, "kind", "flank_poi"),
                            getInt(po, "x", 0),
                            getInt(po, "z", 0),
                            po.has("cleared") && po.get("cleared").getAsBoolean()
                    ));
                }
            }
            if (r.has("damagedCoords") && r.get("damagedCoords").isJsonArray()) {
                for (JsonElement el : r.getAsJsonArray("damagedCoords")) {
                    if (el == null || !el.isJsonArray()) continue;
                    JsonArray pa = el.getAsJsonArray();
                    if (pa.size() >= 3) {
                        damagedCoords.add(new int[]{pa.get(0).getAsInt(), pa.get(1).getAsInt(), pa.get(2).getAsInt()});
                        damagedSites.add(pa.size() >= 4 ? pa.get(3).getAsString() : "");
                    }
                }
            }
            if (r.has("spurs") && r.get("spurs").isJsonArray()) {
                for (JsonElement el : r.getAsJsonArray("spurs")) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject sp = el.getAsJsonObject();
                    List<int[]> pts = new ArrayList<>();
                    JsonElement srcPts = (sp.has("samples") && sp.get("samples").isJsonArray() && !sp.getAsJsonArray("samples").isEmpty())
                            ? sp.get("samples")
                            : sp.get("control_pts");
                    if (srcPts != null && srcPts.isJsonArray()) {
                        for (JsonElement pel : srcPts.getAsJsonArray()) {
                            if (pel == null) continue;
                            if (pel.isJsonArray() && pel.getAsJsonArray().size() >= 3) {
                                JsonArray pa = pel.getAsJsonArray();
                                pts.add(new int[]{pa.get(0).getAsInt(), pa.get(2).getAsInt()});
                            } else if (pel.isJsonArray() && pel.getAsJsonArray().size() >= 2) {
                                JsonArray pa = pel.getAsJsonArray();
                                pts.add(new int[]{pa.get(0).getAsInt(), pa.get(1).getAsInt()});
                            } else if (pel.isJsonObject()) {
                                JsonObject po = pel.getAsJsonObject();
                                pts.add(new int[]{getInt(po, "x", 0), getInt(po, "z", 0)});
                            }
                        }
                    }
                    radarSpurs.add(new RadarSpur(getStr(sp, "id", ""), getStr(sp, "owner", ""), getInt(sp, "progress", 0), pts));
                }
            }
            if (r.has("convoys") && r.get("convoys").isJsonArray()) {
                for (JsonElement el : r.getAsJsonArray("convoys")) {
                    if (el == null || !el.isJsonObject()) continue;
                    JsonObject cv = el.getAsJsonObject();
                    radarConvoys.add(new RadarConvoy(
                            getStr(cv, "id", "C"),
                            getStr(cv, "state", "TRANSIT_REROUTE"),
                            getInt(cv, "x", 0),
                            getInt(cv, "z", 0)
                    ));
                }
            }
        } catch (Throwable ignored) {
        }
    }

    private int panelW() {
        return Math.min(540, Math.max(320, this.width - 16));
    }

    private int panelH() {
        return Math.min(340, Math.max(240, this.height - 14));
    }

    private int liveCooldownTicks() {
        if (cooldownTicksLeft <= 0) return 0;
        long elapsedTicks = Math.max(0L, (System.currentTimeMillis() - lastSyncMs) / 50L);
        return (int) Math.max(0L, cooldownTicksLeft - elapsedTicks);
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

        if (phase == 0) {
            initPhase0Controls(px, py, pw, ph);
            return;
        }

        // Phase 1 top tabs: [戰術雷達沙盤] vs [基地運維與科技]
        int tabY = py + 5;
        this.addRenderableWidget(Button.builder(Component.literal((activeTab == 0 ? "▶ " : "") + "戰術雷達"), b -> {
            this.activeTab = 0;
            this.init();
        }).bounds(px + pw - 190, tabY, 74, 18).build());

        this.addRenderableWidget(Button.builder(Component.literal((activeTab == 1 ? "▶ " : "") + "運維科技"), b -> {
            this.activeTab = 1;
            this.init();
        }).bounds(px + pw - 110, tabY, 74, 18).build());

        if (activeTab == 0) {
            initPhase1RadarControls(px, py, pw, ph);
        } else {
            initOpsAndTechControls(px, py, pw, ph);
        }
    }

    private void initPhase0Controls(int px, int py, int pw, int ph) {
        int mapSize = Math.min(248, Math.max(150, ph - 58));
        int ctrlX = px + 10 + mapSize + 10;
        int ctrlW = Math.max(120, (px + pw - 10) - ctrlX);
        int y = py + 52;

        // Scale selector: standard (14-18) vs full (20-26)
        int halfW = (ctrlW - 4) / 2;
        String stdLbl = ("standard".equals(scale) ? "▶ " : "") + "標準(14-18)";
        String fullLbl = ("full".equals(scale) ? "▶ " : "") + "全圖(20-26)";
        this.addRenderableWidget(Button.builder(Component.literal(stdLbl), b -> sendSandTableAction("set_scale", "standard", ""))
                .bounds(ctrlX, y, halfW, 20).build());
        this.addRenderableWidget(Button.builder(Component.literal(fullLbl), b -> sendSandTableAction("set_scale", "full", ""))
                .bounds(ctrlX + halfW + 4, y, halfW, 20).build());
        y += 32;

        // Difficulty selector (2x2 grid)
        for (int i = 0; i < DIFFS.length; i++) {
            final String dId = DIFFS[i];
            int bx = ctrlX + (i % 2) * (halfW + 4);
            int by = y + (i / 2) * 21;
            String lbl = (dId.equals(difficulty) ? "▶ " : "") + DIFF_LABELS[i];
            this.addRenderableWidget(Button.builder(Component.literal(lbl), b -> sendSandTableAction("set_diff", dId, ""))
                    .bounds(bx, by, halfW, 19).build());
        }
        y += 52;

        // 3-Tier Free Rerolls (guarded by server 10s CAS lock/cooldown)
        this.addRenderableWidget(Button.builder(Component.literal("↻ T1 換敵主堡方向 (免費)"), b -> sendSandTableAction("reroll_t1", "", ""))
                .bounds(ctrlX, y, ctrlW, 20).build());
        y += 23;
        this.addRenderableWidget(Button.builder(Component.literal("↻ T2 重刷哨站點與路線 (免費)"), b -> sendSandTableAction("reroll_t2", "", ""))
                .bounds(ctrlX, y, ctrlW, 20).build());
        y += 23;
        this.addRenderableWidget(Button.builder(Component.literal("↻ T3 刷新地圖 (Chunky熱搬遷)"), b -> sendSandTableAction("reroll_t3", "", ""))
                .bounds(ctrlX, y, ctrlW, 20).build());

        // Confirm Phase 1 CTA at bottom of right column
        this.addRenderableWidget(Button.builder(Component.literal("▶ 確認開戰 (Phase 1)"), b -> {
            sendSandTableAction("confirm_phase1", "", "");
            this.onClose();
        }).bounds(ctrlX, py + ph - 34, ctrlW, 24).build());
    }

    private void initPhase1RadarControls(int px, int py, int pw, int ph) {
        int mapSize = Math.min(248, Math.max(150, ph - 58));
        int ctrlX = px + 10 + mapSize + 10;
        int ctrlW = Math.max(120, (px + pw - 10) - ctrlX);
        int btnY = py + 116;

        if (!selectedEdgeKey.isEmpty()) {
            String nextLvText = selectedEdgeLv >= 3
                    ? "路段已滿階 (Lv3)"
                    : ("拓寬此路段 (Lv" + selectedEdgeLv + "→Lv" + (selectedEdgeLv + 1) + ")");
            this.addRenderableWidget(Button.builder(Component.literal(nextLvText),
                    b -> sendSandTableAction("widen_edge", selectedEdgeKey, ""))
                    .bounds(ctrlX, btnY, ctrlW, 20).build());
            btnY += 23;

            this.addRenderableWidget(Button.builder(Component.literal("整條戰線批次拓寬 (" + selectedEdgeLane + ")"),
                    b -> sendSandTableAction("widen_lane", selectedEdgeLane, ""))
                    .bounds(ctrlX, btnY, ctrlW, 20).build());
            btnY += 23;

            this.addRenderableWidget(Button.builder(Component.literal("檢視報修座標 (DAMAGED)"),
                    b -> {
                        updateInspectedCoordsText();
                        sendSandTableAction("inspect_damaged", selectedEdgeKey, "");
                    })
                    .bounds(ctrlX, btnY, ctrlW, 20).build());
            btnY += 23;
        }

        if (!selectedNodeCode.isEmpty()) {
            this.addRenderableWidget(Button.builder(Component.literal("⌖ 標記節點 Ping (" + selectedNodeCode + ")"),
                    b -> sendSandTableAction("ping_node", selectedNodeCode, ""))
                    .bounds(ctrlX, Math.min(py + ph - 32, btnY), ctrlW, 20).build());
        }
    }

    private void initOpsAndTechControls(int px, int py, int pw, int ph) {
        int subY = py + 30;
        this.addRenderableWidget(Button.builder(Component.literal((opsSubTab == 0 ? "▶ " : "") + "基地運維指令"), b -> {
            this.opsSubTab = 0;
            this.init();
        }).bounds(px + 12, subY, 112, 18).build());
        this.addRenderableWidget(Button.builder(Component.literal((opsSubTab == 1 ? "▶ " : "") + "戰略科技樹"), b -> {
            this.opsSubTab = 1;
            this.init();
        }).bounds(px + 130, subY, 100, 18).build());

        if (opsSubTab == 0) {
            int ctrlTop = subY + 86;
            int leftColW = (pw - 30) / 2;
            int rightColX = px + 12 + leftColW + 6;
            int rightColW = pw - 24 - leftColW - 6;

            String convoyLabel = "AI車隊: " + ("armed_escort".equals(convoyMode) ? "武裝護衛" : "背景直達");
            this.addRenderableWidget(Button.builder(Component.literal(convoyLabel), b -> {
                this.convoyMode = "armed_escort".equals(this.convoyMode) ? "background_direct" : "armed_escort";
                sendTerminalAction("set_convoy_mode", "{\"mode\":\"" + this.convoyMode + "\"}");
                this.init();
            }).bounds(px + 12, ctrlTop + 14, leftColW, 22).build());

            int crewGap = 3;
            int crewBtnW = (rightColW - crewGap * 3) / 4;
            for (int i = 0; i < CREW_PRESETS.length; i++) {
                final int cnt = CREW_PRESETS[i];
                String tag = (ambientCrewCap == cnt ? "[" : "") + cnt + "人" + (ambientCrewCap == cnt ? "]" : "");
                this.addRenderableWidget(Button.builder(Component.literal(tag), b -> {
                    this.ambientCrewCap = cnt;
                    sendTerminalAction("set_ambient_crew", "{\"count\":" + cnt + "}");
                    this.init();
                }).bounds(rightColX + i * (crewBtnW + crewGap), ctrlTop + 14, crewBtnW, 22).build());
            }

            int row2Y = ctrlTop + 42;
            this.addRenderableWidget(Button.builder(Component.literal("友軍誤傷 (FF): " + (pvpFf ? "開啟" : "關閉")), b -> {
                this.pvpFf = !this.pvpFf;
                sendTerminalAction("toggle_pvp_ff", "{\"enabled\":" + this.pvpFf + "}");
                this.init();
            }).bounds(px + 12, row2Y, leftColW, 22).build());

            String upgLabel = hqLevel >= 5 ? "主基地已達最高階 (Lv5)" : ("升級主基地 (Lv" + hqLevel + " → Lv" + Math.min(5, hqLevel + 1) + ")");
            this.addRenderableWidget(Button.builder(Component.literal(upgLabel), b -> sendTerminalAction("upgrade_hq", "{}"))
                    .bounds(rightColX, row2Y, rightColW, 22).build());

            int row3Y = row2Y + 28;
            if (!victoryAchieved && hqLevel >= 5 && citadelBarrierDown) {
                String icbmLabel = icbmCooldownSec > 0
                        ? ("Path B 洲際飛彈冷卻中 (" + icbmCooldownSec + "s)")
                        : "☢ 發射 Path B 洲際彈道飛彈 (ICBM)";
                this.addRenderableWidget(Button.builder(Component.literal(icbmLabel), b -> {
                    PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                            "citadel_icbm", "launch_icbm", this.terminalPos, -1, "{}"
                    ));
                    this.onClose();
                }).bounds(px + 12, row3Y, pw - 24, 22).build());
            } else if (victoryAchieved) {
                this.addRenderableWidget(Button.builder(Component.literal("Lv5 終局極限防衛"), b -> {
                    sendTerminalAction("lv5_endgame", "{}");
                    this.onClose();
                }).bounds(px + 12, row3Y, leftColW, 24).build());

                this.addRenderableWidget(Button.builder(Component.literal("遠征下一戰區 (熱搬遷)"), b -> {
                    sendTerminalAction("next_zone_3600", "{}");
                    this.onClose();
                }).bounds(rightColX, row3Y, rightColW, 24).build());
            }
        } else {
            String[] techIds = {"tech_corridor", "tech_mech_bay", "tech_armor_plate", "tech_icbm_link"};
            String[] techNames = {
                    "I. 180m 戰術走廊擴展",
                    "II. 機械動力閘門 (B.1-B.3)",
                    "III. 無限耐久插板工藝",
                    "IV. 終極要塞彈道鏈路"
            };
            int listTop = subY + 26;
            int availH = Math.max(110, (py + ph - 26) - listTop);
            int gap = 6;
            int btnH = Math.max(22, Math.min(34, (availH - gap * 3) / 4));
            for (int i = 0; i < techIds.length; i++) {
                final String tid = techIds[i];
                boolean done = unlockedTechs.contains(tid);
                String lbl = (done ? "✔ [已解鎖] " : "▶ 研發/部署: ") + techNames[i];
                this.addRenderableWidget(Button.builder(Component.literal(lbl), b ->
                        sendTerminalAction("unlock_tech", "{\"techId\":\"" + tid + "\"}")
                ).bounds(px + 16, listTop + i * (btnH + gap), pw - 32, btnH).build());
            }
        }
    }

    private void sendSandTableAction(String action, String arg0, String arg1) {
        PacketDistributor.sendToServer(new SandTableActionPayload(action, arg0, arg1));
    }

    private void sendTerminalAction(String actionId, String json) {
        PacketDistributor.sendToServer(new StarfallHoloNetwork.TerminalActionPayload(
                "sand_table", actionId, this.terminalPos, -1, json
        ));
    }

    private void updateInspectedCoordsText() {
        StringBuilder sb = new StringBuilder();
        int shown = 0;
        for (int i = 0; i < damagedCoords.size() && shown < 4; i++) {
            String site = i < damagedSites.size() ? damagedSites.get(i) : "";
            if (selectedEdgeKey.isEmpty() || site.isEmpty() || site.equals(selectedEdgeKey) || site.equals("edge:" + selectedEdgeKey)) {
                int[] c = damagedCoords.get(i);
                if (sb.length() > 0) sb.append(" ");
                sb.append("(").append(c[0]).append(",").append(c[1]).append(",").append(c[2]).append(")");
                shown++;
            }
        }
        inspectedCoordsText = sb.length() > 0 ? sb.toString() : "此路段目前無破損方塊";
    }

    // -------------------------------------------------------------------------
    // World <-> Map Coordinate Projection
    // -------------------------------------------------------------------------

    private double[] computeWorldBounds() {
        SyncContourGridPayload c = cachedContour;
        if (c != null && c.step() > 0) {
            double x0 = c.x0();
            double z0 = c.z0();
            double x1 = x0 + c.width() * c.step();
            double z1 = z0 + c.height() * c.step();
            return new double[]{x0, z0, x1, z1};
        }
        double minX = Math.min(hqX, citX) - 220;
        double maxX = Math.max(hqX, citX) + 220;
        double minZ = Math.min(hqZ, citZ) - 220;
        double maxZ = Math.max(hqZ, citZ) + 220;
        for (RadarNode nd : radarNodes) {
            minX = Math.min(minX, nd.x - 120);
            maxX = Math.max(maxX, nd.x + 120);
            minZ = Math.min(minZ, nd.z - 120);
            maxZ = Math.max(maxZ, nd.z + 120);
        }
        double span = Math.max(400.0, Math.max(maxX - minX, maxZ - minZ));
        double cx = (minX + maxX) * 0.5;
        double cz = (minZ + maxZ) * 0.5;
        return new double[]{cx - span * 0.5, cz - span * 0.5, cx + span * 0.5, cz + span * 0.5};
    }

    private int[] worldToMap(double wx, double wz, int mapX, int mapY, int mapSize, double[] bounds) {
        double rx = (wx - bounds[0]) / Math.max(1.0, bounds[2] - bounds[0]);
        double rz = (wz - bounds[1]) / Math.max(1.0, bounds[3] - bounds[1]);
        int mx = mapX + (int) Math.round(Math.max(0.02, Math.min(0.98, rx)) * mapSize);
        int my = mapY + (int) Math.round(Math.max(0.02, Math.min(0.98, rz)) * mapSize);
        return new int[]{mx, my};
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button == 0 && (phase == 0 || activeTab == 0)) {
            int pw = panelW();
            int ph = panelH();
            int px = (this.width - pw) / 2;
            int py = (this.height - ph) / 2;
            int mapX = px + 10;
            int mapY = py + 32;
            int mapSize = Math.min(248, Math.max(150, ph - 58));

            if (mouseX >= mapX && mouseX <= mapX + mapSize && mouseY >= mapY && mouseY <= mapY + mapSize) {
                double[] bounds = computeWorldBounds();

                // Check node click first (<= 8px)
                RadarNode hitNode = null;
                double bestNodeD = 64.0;
                for (RadarNode nd : radarNodes) {
                    int[] mp = worldToMap(nd.x, nd.z, mapX, mapY, mapSize, bounds);
                    double d2 = (mouseX - mp[0]) * (mouseX - mp[0]) + (mouseY - mp[1]) * (mouseY - mp[1]);
                    if (d2 < bestNodeD) {
                        bestNodeD = d2;
                        hitNode = nd;
                    }
                }
                if (hitNode != null) {
                    selectedNodeCode = hitNode.code;
                }

                // Check nearest road segment (<= 10px)
                RadarEdge hitEdge = null;
                double bestEdgeD = 100.0;
                for (RadarEdge ed : radarEdges) {
                    for (int i = 0; i + 1 < ed.pts.size(); i++) {
                        int[] p0 = worldToMap(ed.pts.get(i)[0], ed.pts.get(i)[1], mapX, mapY, mapSize, bounds);
                        int[] p1 = worldToMap(ed.pts.get(i + 1)[0], ed.pts.get(i + 1)[1], mapX, mapY, mapSize, bounds);
                        double d2 = pointToSegDistSq(mouseX, mouseY, p0[0], p0[1], p1[0], p1[1]);
                        if (d2 < bestEdgeD) {
                            bestEdgeD = d2;
                            hitEdge = ed;
                        }
                    }
                }
                if (hitEdge != null) {
                    selectedEdgeKey = hitEdge.key;
                    selectedEdgeLane = hitEdge.lane;
                    selectedEdgeLv = hitEdge.lv;
                    selectedEdgeHp = hitEdge.hp;
                    selectedEdgeSevered = hitEdge.severed;
                    inspectedCoordsText = "";
                }
                if (hitNode != null || hitEdge != null) {
                    this.init();
                    return true;
                }
            }
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    private static double pointToSegDistSq(double px, double py, double x1, double y1, double x2, double y2) {
        double dx = x2 - x1;
        double dy = y2 - y1;
        double lenSq = dx * dx + dy * dy;
        if (lenSq < 0.001) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
        double t = Math.max(0.0, Math.min(1.0, ((px - x1) * dx + (py - y1) * dy) / lenSq));
        double projX = x1 + t * dx;
        double projY = y1 + t * dy;
        return (px - projX) * (px - projX) + (py - projY) * (py - projY);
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

        StarfallCelesTheme.drawChassis(gfx, px, py, pw, ph, StarfallCelesTheme.AMBER);
        StarfallCelesTheme.drawHeaderBar(gfx, px + 2, py + 2, pw - 4, 24, StarfallCelesTheme.AMBER, false);
        String headerTitle = (phase == 0)
                ? "3×3 全息沙盤 — Phase 0 地形偵察與開戰部署"
                : "3×3 全息沙盤 — Phase 1 即時戰術雷達與工務調度";
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, headerTitle, pw - 220),
                px + 10, py + 9, StarfallCelesTheme.TEXT_BRIGHT, false);

        if (phase == 0 || activeTab == 0) {
            int mapX = px + 10;
            int mapY = py + 32;
            int mapSize = Math.min(248, Math.max(150, ph - 58));
            renderContourAndRadarCanvas(gfx, mapX, mapY, mapSize);
            renderRightColumnInfo(gfx, px, py, pw, ph, mapX + mapSize + 10);
        } else {
            renderOpsAndTechHeader(gfx, px, py, pw, ph);
        }

        super.render(gfx, mouseX, mouseY, partialTick);
    }

    private void renderContourAndRadarCanvas(GuiGraphics gfx, int mapX, int mapY, int mapSize) {
        gfx.fill(mapX, mapY, mapX + mapSize, mapY + mapSize, 0xFF0A1118);

        // 1. Render 80x80 contour isolines & water/ice/lava shading
        SyncContourGridPayload c = cachedContour;
        int[] hGrid = decodedHeights;
        byte[] kGrid = decodedKinds;
        if (c != null && hGrid != null && kGrid != null && c.width() == 80 && c.height() == 80) {
            int gw = 80;
            int gh = 80;
            int ySpan = Math.max(16, c.yMax() - c.yMin());
            for (int gz = 0; gz < gh; gz++) {
                int py0 = mapY + (gz * mapSize) / gh;
                int py1 = mapY + ((gz + 1) * mapSize) / gh;
                for (int gx = 0; gx < gw; gx++) {
                    int px0 = mapX + (gx * mapSize) / gw;
                    int px1 = mapX + ((gx + 1) * mapSize) / gw;
                    int idx = gz * gw + gx;
                    int kind = kGrid[idx] & 0xFF;
                    int hy = hGrid[idx];
                    int col;
                    if (kind == 1) {
                        col = 0xFF154370; // Water
                    } else if (kind == 2) {
                        col = 0xFF72BCD8; // Ice / Frozen Ocean
                    } else if (kind == 3) {
                        col = 0xFFD94B1E; // Lava
                    } else {
                        float t = Math.max(0.0F, Math.min(1.0F, (float) (hy - c.yMin()) / (float) ySpan));
                        int r = 18 + Math.round(t * 64);
                        int g = 30 + Math.round(t * 72);
                        int b = 26 + Math.round(t * 48);
                        boolean isoline = false;
                        int band = hy >> 3;
                        if (gx + 1 < gw && (hGrid[idx + 1] >> 3) != band) isoline = true;
                        if (gz + 1 < gh && (hGrid[idx + gw] >> 3) != band) isoline = true;
                        if (isoline) {
                            r = Math.min(255, r + 42);
                            g = Math.min(255, g + 46);
                            b = Math.min(255, b + 36);
                        }
                        col = 0xFF000000 | (r << 16) | (g << 8) | b;
                    }
                    gfx.fill(px0, py0, Math.max(px0 + 1, px1), Math.max(py0 + 1, py1), col);
                }
            }
        }

        double[] bounds = computeWorldBounds();
        boolean flashOn = ((System.currentTimeMillis() / 350L) & 1L) == 0L;

        // 2. Render road edges (solid/dashed tunnel/bridge/damaged)
        for (RadarEdge ed : radarEdges) {
            boolean isSel = ed.key.equals(selectedEdgeKey);
            int baseCol = ed.severed ? (flashOn ? 0xFFFFD84D : 0xFFFF4B4B)
                    : (ed.hasTunnel ? 0xFF22D3EE
                    : (ed.hasBridge ? 0xFF60A5FA
                    : switch (ed.lv) {
                        case 0 -> 0xFF94A3B8;
                        case 1 -> 0xFFE2E8F0;
                        case 2 -> 0xFFFDE047;
                        default -> 0xFFFF9A3A;
                    }));
            if (isSel) baseCol = 0xFFFFFFFF;
            int thickness = isSel ? 3 : (ed.lv >= 2 ? 2 : 1);
            for (int i = 0; i + 1 < ed.pts.size(); i++) {
                int[] p0 = worldToMap(ed.pts.get(i)[0], ed.pts.get(i)[1], mapX, mapY, mapSize, bounds);
                int[] p1 = worldToMap(ed.pts.get(i + 1)[0], ed.pts.get(i + 1)[1], mapX, mapY, mapSize, bounds);
                boolean dashed = (ed.pts.get(i)[2] == 2) || ed.hasTunnel;
                drawSegmentLine(gfx, p0[0], p0[1], p1[0], p1[1], baseCol, thickness, dashed);
            }
        }

        // 3. Render player spurs
        for (RadarSpur sp : radarSpurs) {
            int col = sp.progress() >= 100 ? 0xFF2DD4BF : 0xFFFBBF24;
            for (int i = 0; i + 1 < sp.pts().size(); i++) {
                int[] p0 = worldToMap(sp.pts().get(i)[0], sp.pts().get(i)[1], mapX, mapY, mapSize, bounds);
                int[] p1 = worldToMap(sp.pts().get(i + 1)[0], sp.pts().get(i + 1)[1], mapX, mapY, mapSize, bounds);
                drawSegmentLine(gfx, p0[0], p0[1], p1[0], p1[1], col, 1, true);
            }
        }

        // 4. Roundabouts & POIs
        for (RadarRoundabout rb : radarRoundabouts) {
            int[] mp = worldToMap(rb.x(), rb.z(), mapX, mapY, mapSize, bounds);
            StarfallCelesTheme.drawOutline(gfx, mp[0] - 3, mp[1] - 3, 7, 7, 0xFFF59E0B);
        }
        for (RadarPoi poi : radarPois) {
            int[] mp = worldToMap(poi.x(), poi.z(), mapX, mapY, mapSize, bounds);
            int col = poi.cleared() ? 0xFF64748B : 0xFFC084FC;
            gfx.fill(mp[0] - 1, mp[1] - 1, mp[0] + 2, mp[1] + 2, col);
        }

        // 5. Outposts & Mining Outposts (Phase 1: Blue=Friendly, Green=Mining, Red=Enemy)
        for (RadarNode nd : radarNodes) {
            int[] mp = worldToMap(nd.x, nd.z, mapX, mapY, mapSize, bounds);
            boolean friendly = "friendly".equalsIgnoreCase(nd.owner) || "player".equalsIgnoreCase(nd.owner);
            int col;
            if (nd.isMining) {
                col = 0xFF4ADE80; // Green = Mining Outpost
            } else if (friendly) {
                col = 0xFF38BDF8; // Blue = Friendly Outpost
            } else {
                col = 0xFFFF5A5A; // Red = Enemy Outpost
            }
            if (nd.ruinLv0) {
                StarfallCelesTheme.drawOutline(gfx, mp[0] - 3, mp[1] - 3, 6, 6, 0xFF94A3B8);
            } else {
                gfx.fill(mp[0] - 3, mp[1] - 3, mp[0] + 3, mp[1] + 3, col);
                if (nd.isMining && friendly) {
                    StarfallCelesTheme.drawOutline(gfx, mp[0] - 4, mp[1] - 4, 8, 8, 0xFF38BDF8);
                }
            }
            if (nd.code.equals(selectedNodeCode)) {
                StarfallCelesTheme.drawOutline(gfx, mp[0] - 5, mp[1] - 5, 10, 10, 0xFFFFFFFF);
            }
        }

        // 6. HQ (3-mode icon) & Enemy Citadel
        int[] hqMp = worldToMap(hqX, hqZ, mapX, mapY, mapSize, bounds);
        int hqCol = "sea".equals(hqMode) ? 0xFF22D3EE : ("mountain".equals(hqMode) ? 0xFFFBBF24 : 0xFF4ADE80);
        gfx.fill(hqMp[0] - 4, hqMp[1] - 4, hqMp[0] + 5, hqMp[1] + 5, hqCol);
        StarfallCelesTheme.drawOutline(gfx, hqMp[0] - 5, hqMp[1] - 5, 11, 11, 0xFFFFFFFF);

        int[] citMp = worldToMap(citX, citZ, mapX, mapY, mapSize, bounds);
        gfx.fill(citMp[0] - 4, citMp[1] - 4, citMp[0] + 5, citMp[1] + 5, 0xFFDC2626);
        StarfallCelesTheme.drawOutline(gfx, citMp[0] - 5, citMp[1] - 5, 11, 11, 0xFFFCA5A5);

        // 7. DAMAGED yellow flash markers & moving convoys
        if (flashOn) {
            for (int[] dc : damagedCoords) {
                int[] mp = worldToMap(dc[0], dc[2], mapX, mapY, mapSize, bounds);
                gfx.fill(mp[0] - 2, mp[1] - 2, mp[0] + 3, mp[1] + 3, 0xFFFFEA00);
            }
        }
        for (RadarConvoy cv : radarConvoys) {
            int[] mp = worldToMap(cv.x(), cv.z(), mapX, mapY, mapSize, bounds);
            int cCol = "HALTED_SOS".equals(cv.state()) ? 0xFFFF6A5A : 0xFFFFFFFF;
            gfx.fill(mp[0] - 2, mp[1] - 2, mp[0] + 2, mp[1] + 2, cCol);
        }

        StarfallCelesTheme.drawOutline(gfx, mapX, mapY, mapSize, mapSize, StarfallCelesTheme.STEEL_BRIGHT);
        StarfallCelesTheme.drawCornerBrackets(gfx, mapX, mapY, mapSize, mapSize, 8, StarfallCelesTheme.AMBER);

        // Map legend footer
        String legend = (phase == 0)
                ? "§a■HQ(" + hqMode + ") §c■敵堡 §b■友哨 §a■礦哨 §3~水 §b~冰 §6~熔岩"
                : "§b■友哨 §a■礦哨 §c■敵哨 §e■斷橋閃爍 §f●車隊 §7[點擊路段拓寬]";
        gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, legend, mapSize + 10),
                mapX, mapY + mapSize + 5, StarfallCelesTheme.TEXT, false);
    }

    private void renderRightColumnInfo(GuiGraphics gfx, int px, int py, int pw, int ph, int ctrlX) {
        int ctrlW = Math.max(120, (px + pw - 10) - ctrlX);
        int liveCd = liveCooldownTicks();

        if (phase == 0) {
            String lockLine = liveCd > 0
                    ? String.format("§e🔒 %s 鎖定冷卻 (%.1fs)", lockHolderName.isEmpty() ? "隊友" : lockHolderName, liveCd / 20.0)
                    : "§a🔓 沙盤就緒 (10s 協作鎖・免費重骰)";
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, lockLine, ctrlW),
                    ctrlX, py + 32, StarfallCelesTheme.TEXT_BRIGHT, false);
            gfx.drawString(this.font, "戰役規模 (" + radarNodes.size() + " 哨站)：",
                    ctrlX, py + 42, StarfallCelesTheme.GRAY, false);
            gfx.drawString(this.font, "難度設定：",
                    ctrlX, py + 74, StarfallCelesTheme.GRAY, false);
            gfx.drawString(this.font, "Phase 0 三階重骰：",
                    ctrlX, py + 126, StarfallCelesTheme.GRAY, false);
            String modeDesc = switch (hqMode) {
                case "sea" -> "HQ 模式: 海上鋼鐵航母 (sea)";
                case "mountain" -> "HQ 模式: 山地階梯擋土牆 (mountain)";
                default -> "HQ 模式: 平原基地 (plains)";
            };
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, modeDesc, ctrlW),
                    ctrlX, py + ph - 50, StarfallCelesTheme.CYAN_INFO, false);
        } else {
            // Phase 1 info card above action strip
            int cardY = py + 32;
            int cardH = 78;
            gfx.fill(ctrlX, cardY, ctrlX + ctrlW, cardY + cardH, StarfallCelesTheme.SURFACE);
            StarfallCelesTheme.drawOutline(gfx, ctrlX, cardY, ctrlW, cardH, StarfallCelesTheme.STEEL_BORDER);

            String lockNote = liveCd > 0
                    ? String.format("§e冷卻 %.1fs (%s)", liveCd / 20.0, lockHolderName)
                    : "§a操作就緒";
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                    "總破損: " + damagedCoords.size() + " 處 | " + lockNote, ctrlW - 10),
                    ctrlX + 5, cardY + 5, StarfallCelesTheme.TEXT_BRIGHT, false);

            if (selectedEdgeKey.isEmpty()) {
                gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                        "請點擊左側地圖上的道路線段", ctrlW - 10),
                        ctrlX + 5, cardY + 20, StarfallCelesTheme.AMBER, false);
                gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                        "以進行遠端拓寬或檢視報修座標。", ctrlW - 10),
                        ctrlX + 5, cardY + 33, StarfallCelesTheme.GRAY, false);
            } else {
                String segStatus = selectedEdgeSevered ? "§c中斷/破損" : "§a暢通";
                gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                        "路段: " + selectedEdgeKey + " (Lv" + selectedEdgeLv + ") " + segStatus, ctrlW - 10),
                        ctrlX + 5, cardY + 19, StarfallCelesTheme.CYAN_INFO, false);
                gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                        "耐久: " + selectedEdgeHp + "% | 戰線: " + selectedEdgeLane, ctrlW - 10),
                        ctrlX + 5, cardY + 32, StarfallCelesTheme.TEXT, false);
                if (!inspectedCoordsText.isEmpty()) {
                    gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                            "報修: " + inspectedCoordsText, ctrlW - 10),
                            ctrlX + 5, cardY + 46, StarfallCelesTheme.AMBER, false);
                }
            }
            if (!selectedNodeCode.isEmpty()) {
                gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font,
                        "選中節點: " + selectedNodeCode, ctrlW - 10),
                        ctrlX + 5, cardY + 61, StarfallCelesTheme.GREEN, false);
            }
        }
    }

    private void renderOpsAndTechHeader(GuiGraphics gfx, int px, int py, int pw, int ph) {
        if (opsSubTab == 0) {
            StarfallHoloNetwork.SyncTelemetryPayload tel = StarfallHudClient.getCachedTelemetry();
            int day = tel != null ? tel.day() : 1;
            int opFriendly = tel != null ? tel.outpostsFriendly() : outpostCount;
            int opTotal = tel != null ? tel.outpostsTotal() : Math.max(3, opFriendly);

            int cardTop = py + 52;
            int cardH = 54;
            int cardX = px + 12;
            int cardW = pw - 24;
            gfx.fill(cardX, cardTop, cardX + cardW, cardTop + cardH, StarfallCelesTheme.SURFACE);
            StarfallCelesTheme.drawOutline(gfx, cardX, cardTop, cardW, cardH, StarfallCelesTheme.STEEL_BORDER);
            String line1 = "Day " + day + " | 主基地 Lv" + hqLevel + " | 前哨 " + opFriendly + "/" + opTotal
                    + " | 銅幣 " + StarfallHudClient.formatCoins(copper);
            String line2 = "敵堡外盾: " + (citadelBarrierDown ? "已解除" : "封鎖中")
                    + " | 護盾塔: " + citadelShields + " 座"
                    + (overdriveCooldownSec > 0 ? (" | 超載冷卻 " + overdriveCooldownSec + "s") : "");
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, line1, cardW - 16),
                    cardX + 8, cardTop + 6, StarfallCelesTheme.TEXT_BRIGHT, false);
            gfx.drawString(this.font, StarfallHudClient.trimToWidth(this.font, line2, cardW - 16),
                    cardX + 8, cardTop + 19, StarfallCelesTheme.ACCENT, false);

            int subY = cardTop + cardH - 18;
            int subGap = 5;
            int subW = (cardW - 16 - subGap * 3) / 4;
            String[] sysNames = {"電網 Lv" + powerLv, "砲塔 Lv" + turretLv, "MFFS Lv" + mffsLv, "AE2 Lv" + ae2Lv};
            int[] sysCols = {StarfallCelesTheme.GREEN, StarfallCelesTheme.ACCENT, StarfallCelesTheme.CYAN_INFO, StarfallCelesTheme.AMBER};
            for (int i = 0; i < 4; i++) {
                int sx = cardX + 8 + i * (subW + subGap);
                gfx.fill(sx, subY, sx + subW, subY + 14, StarfallCelesTheme.CARD_BG);
                gfx.drawCenteredString(this.font, StarfallHudClient.trimToWidth(this.font, sysNames[i], subW - 4), sx + subW / 2, subY + 3, sysCols[i]);
            }

            int ctrlTop = py + 116;
            int leftColW = (pw - 30) / 2;
            int rightColX = px + 12 + leftColW + 6;
            gfx.drawString(this.font, "後勤車隊作戰模式：", px + 12, ctrlTop + 2, StarfallCelesTheme.GRAY, false);
            gfx.drawString(this.font, "基地環境人員上限 (" + ambientCrewCap + " 名)：", rightColX, ctrlTop + 2, StarfallCelesTheme.GRAY, false);
        } else {
            gfx.drawString(this.font, "已解鎖科技項目：" + unlockedTechs.size() + " / 4",
                    px + 12, py + ph - 18, StarfallCelesTheme.CYAN_INFO, false);
        }
    }

    private static void drawSegmentLine(GuiGraphics gfx, int x0, int y0, int x1, int y1, int argb, int thickness, boolean dashed) {
        int dx = x1 - x0;
        int dy = y1 - y0;
        int steps = Math.max(1, Math.max(Math.abs(dx), Math.abs(dy)));
        int half = thickness / 2;
        for (int i = 0; i <= steps; i++) {
            if (dashed && ((i / 3) & 1) == 1) continue;
            int x = x0 + (dx * i) / steps;
            int y = y0 + (dy * i) / steps;
            gfx.fill(x - half, y - half, x - half + thickness, y - half + thickness, argb);
        }
    }

    private static String getStr(JsonObject o, String k, String def) {
        if (o == null || !o.has(k) || o.get(k).isJsonNull()) return def;
        try {
            return o.get(k).getAsString();
        } catch (Throwable ignored) {
            return def;
        }
    }

    private static int getInt(JsonObject o, String k, int def) {
        if (o == null || !o.has(k) || o.get(k).isJsonNull()) return def;
        try {
            return o.get(k).getAsInt();
        } catch (Throwable ignored) {
            return def;
        }
    }
}
