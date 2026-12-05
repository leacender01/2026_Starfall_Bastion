package com.starfall.bridge.client;

import net.minecraft.client.Minecraft;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class StarfallWaypointPrefs {
    private static final AtomicInteger VERSION = new AtomicInteger(1);
    public static final int[] RANGE_PRESETS = new int[] { 200, 400, 600, 1000, 1600, 0 };

    private static volatile boolean loaded = false;
    private static volatile boolean showBaseCitadel = true;
    private static volatile boolean showFriendlyOutposts = true;
    private static volatile boolean showEnemyOutposts = true;
    private static volatile boolean showOreNodes = true;
    private static volatile boolean showPois = true;
    private static volatile boolean showDeathPoints = false;
    private static volatile int maxRangeBlocks = 600;

    private StarfallWaypointPrefs() {
    }

    private static Path prefsPath() {
        Minecraft mc = Minecraft.getInstance();
        File root = (mc != null && mc.gameDirectory != null) ? mc.gameDirectory : new File(".");
        return root.toPath().resolve("config").resolve("starfall_waypoint_prefs.json");
    }

    private static boolean readBool(String raw, String key, boolean def) {
        if (raw == null) return def;
        Matcher m = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*(true|false)", Pattern.CASE_INSENSITIVE).matcher(raw);
        return m.find() ? Boolean.parseBoolean(m.group(1)) : def;
    }

    private static int readInt(String raw, String key, int def) {
        if (raw == null) return def;
        Matcher m = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*(\\d+)").matcher(raw);
        if (!m.find()) return def;
        try {
            return Math.max(0, Integer.parseInt(m.group(1)));
        } catch (NumberFormatException ignored) {
            return def;
        }
    }

    public static synchronized void ensureLoaded() {
        if (loaded) return;
        loaded = true;
        try {
            Path p = prefsPath();
            if (Files.isRegularFile(p)) {
                String raw = Files.readString(p, StandardCharsets.UTF_8);
                showBaseCitadel = readBool(raw, "showBaseCitadel", true);
                showFriendlyOutposts = readBool(raw, "showFriendlyOutposts", true);
                showEnemyOutposts = readBool(raw, "showEnemyOutposts", true);
                showOreNodes = readBool(raw, "showOreNodes", true);
                showPois = readBool(raw, "showPois", true);
                showDeathPoints = readBool(raw, "showDeathPoints", false);
                maxRangeBlocks = readInt(raw, "maxRangeBlocks", 600);
            } else {
                save();
            }
        } catch (Throwable ignored) {
        }
    }

    private static synchronized void save() {
        try {
            Path p = prefsPath();
            Files.createDirectories(p.getParent());
            StringBuilder sb = new StringBuilder();
            sb.append("{\n");
            sb.append("  \"showBaseCitadel\": ").append(showBaseCitadel).append(",\n");
            sb.append("  \"showFriendlyOutposts\": ").append(showFriendlyOutposts).append(",\n");
            sb.append("  \"showEnemyOutposts\": ").append(showEnemyOutposts).append(",\n");
            sb.append("  \"showOreNodes\": ").append(showOreNodes).append(",\n");
            sb.append("  \"showPois\": ").append(showPois).append(",\n");
            sb.append("  \"showDeathPoints\": ").append(showDeathPoints).append(",\n");
            sb.append("  \"maxRangeBlocks\": ").append(maxRangeBlocks).append("\n");
            sb.append("}\n");
            Files.writeString(p, sb.toString(), StandardCharsets.UTF_8);
        } catch (Throwable ignored) {
        }
    }

    public static boolean isShowBaseCitadel() { ensureLoaded(); return showBaseCitadel; }
    public static boolean isShowFriendlyOutposts() { ensureLoaded(); return showFriendlyOutposts; }
    public static boolean isShowEnemyOutposts() { ensureLoaded(); return showEnemyOutposts; }
    public static boolean isShowOreNodes() { ensureLoaded(); return showOreNodes; }
    public static boolean isShowPois() { ensureLoaded(); return showPois; }
    public static boolean isShowDeathPoints() { ensureLoaded(); return showDeathPoints; }
    public static int getMaxRangeBlocks() { ensureLoaded(); return maxRangeBlocks; }
    public static int getVersion() { ensureLoaded(); return VERSION.get(); }

    public static void toggleCategory(int idx) {
        ensureLoaded();
        switch (idx) {
            case 0 -> showBaseCitadel = !showBaseCitadel;
            case 1 -> showFriendlyOutposts = !showFriendlyOutposts;
            case 2 -> showEnemyOutposts = !showEnemyOutposts;
            case 3 -> showOreNodes = !showOreNodes;
            case 4 -> showPois = !showPois;
            case 5 -> showDeathPoints = !showDeathPoints;
            default -> { return; }
        }
        save();
        VERSION.incrementAndGet();
    }

    public static void setMaxRangeBlocks(int range) {
        ensureLoaded();
        maxRangeBlocks = Math.max(0, range);
        save();
        VERSION.incrementAndGet();
    }

    public static void bumpPurgeDeath() {
        ensureLoaded();
        showDeathPoints = false;
        save();
        VERSION.incrementAndGet();
    }

    public static final class MapWaypoint {
        public final String origin;
        public final String id;
        public final String name;
        public final String symbol;
        public final String color;
        public final int x;
        public final int y;
        public final int z;
        public final boolean active;
        public final String tpCmd;

        public MapWaypoint(String origin, String id, String name, String symbol, String color,
                           int x, int y, int z, boolean active, String tpCmd) {
            this.origin = origin == null ? "" : origin;
            this.id = id == null ? "" : id;
            this.name = name == null ? "" : name;
            this.symbol = symbol == null ? "*" : symbol;
            this.color = color == null ? "WHITE" : color;
            this.x = x;
            this.y = y;
            this.z = z;
            this.active = active;
            this.tpCmd = tpCmd == null ? "" : tpCmd;
        }
    }

    private static final CopyOnWriteArrayList<MapWaypoint> WAYPOINTS = new CopyOnWriteArrayList<>();

    public static void clearWaypoints() {
        WAYPOINTS.clear();
    }

    public static void upsertWaypoint(String origin, String id, String name, String symbol, String color,
                                      int x, int y, int z, boolean active, String tpCmd) {
        if (id == null || id.isEmpty()) return;
        for (int i = 0; i < WAYPOINTS.size(); i++) {
            MapWaypoint old = WAYPOINTS.get(i);
            if (old.origin.equals(origin) && old.id.equals(id)) {
                WAYPOINTS.set(i, new MapWaypoint(origin, id, name, symbol, color, x, y, z, active, tpCmd));
                return;
            }
        }
        WAYPOINTS.add(new MapWaypoint(origin, id, name, symbol, color, x, y, z, active, tpCmd));
    }

    public static List<MapWaypoint> getWaypoints() {
        return new ArrayList<>(WAYPOINTS);
    }
}
