package com.starfall.bridge.client;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.minecraft.client.Minecraft;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.packs.resources.Resource;
import net.minecraft.server.packs.resources.ResourceManager;
import net.minecraft.server.packs.resources.ResourceManagerReloadListener;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.neoforge.client.event.RegisterClientReloadListenersEvent;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Decoupled client UI content registry loading theme tokens, layout metrics, UI texts,
 * and structured tutorial cards from {@code assets/starfall_bastion/ui_content/*.json}.
 *
 * <p>Supports live hot-reload via F3+T ({@link RegisterClientReloadListenersEvent}) and
 * always falls back safely to compiled defaults when any JSON key is missing.
 */
public final class StarfallUiContent {
    public static final class TutorialCard {
        public final String id;
        public final String category;
        public final String title;
        public final String summary;
        public final String keybinds;
        public final List<String> steps;
        public final String tip;

        public TutorialCard(String id, String category, String title, String summary,
                            String keybinds, List<String> steps, String tip) {
            this.id = id;
            this.category = category;
            this.title = title;
            this.summary = summary;
            this.keybinds = keybinds;
            this.steps = steps;
            this.tip = tip;
        }
    }

    private static final String NS = "starfall_bastion";
    private static final Path DISK_UI_DIR = Paths.get("kubejs", "assets", NS, "ui_content");

    private static final Map<String, String> TEXTS = new ConcurrentHashMap<>();
    private static final Map<String, List<String>> LISTS = new ConcurrentHashMap<>();
    private static final Map<String, Integer> COLORS = new ConcurrentHashMap<>();
    private static final Map<String, Double> LAYOUT_NUMS = new ConcurrentHashMap<>();
    private static final Map<String, Boolean> LAYOUT_BOOLS = new ConcurrentHashMap<>();
    private static volatile List<TutorialCard> TUTORIALS = Collections.emptyList();
    private static volatile boolean loadedOnce = false;
    private static boolean initialized = false;

    private StarfallUiContent() {}

    public static void init(IEventBus modEventBus) {
        if (initialized) return;
        initialized = true;
        loadFromDiskFallback();
        if (modEventBus != null) {
            modEventBus.addListener(StarfallUiContent::onRegisterReloadListeners);
        }
    }

    private static void onRegisterReloadListeners(RegisterClientReloadListenersEvent event) {
        event.registerReloadListener((ResourceManagerReloadListener) rm -> reloadFromResourceManager(rm));
    }

    private static synchronized void ensureLoaded() {
        if (!loadedOnce) {
            loadedOnce = true;
            Minecraft mc = Minecraft.getInstance();
            if (mc != null && mc.getResourceManager() != null) {
                reloadFromResourceManager(mc.getResourceManager());
            } else {
                loadFromDiskFallback();
            }
        }
    }

    public static synchronized void reloadFromResourceManager(ResourceManager rm) {
        loadedOnce = true;
        JsonObject themeObj = readJsonFromResourcesOrDisk(rm, "theme_and_layouts.json");
        JsonObject textsObj = readJsonFromResourcesOrDisk(rm, "ui_texts.json");
        JsonObject tutObj = readJsonFromResourcesOrDisk(rm, "tutorials_and_guides.json");
        applyParsedContent(themeObj, textsObj, tutObj);
    }

    public static synchronized void loadFromDiskFallback() {
        loadedOnce = true;
        JsonObject themeObj = readJsonFromDisk("theme_and_layouts.json");
        JsonObject textsObj = readJsonFromDisk("ui_texts.json");
        JsonObject tutObj = readJsonFromDisk("tutorials_and_guides.json");
        applyParsedContent(themeObj, textsObj, tutObj);
    }

    private static void applyParsedContent(JsonObject themeObj, JsonObject textsObj, JsonObject tutObj) {
        loadedOnce = true;
        if (themeObj != null) {
            COLORS.clear();
            LAYOUT_NUMS.clear();
            LAYOUT_BOOLS.clear();
            JsonElement colorsEl = themeObj.get("colors");
            if (colorsEl != null && colorsEl.isJsonObject()) {
                for (Map.Entry<String, JsonElement> e : colorsEl.getAsJsonObject().entrySet()) {
                    if (e.getKey().startsWith("_")) continue;
                    Integer parsed = parseColorElement(e.getValue());
                    if (parsed != null) {
                        COLORS.put(e.getKey(), parsed);
                    }
                }
            }
            JsonElement layoutsEl = themeObj.get("layouts");
            if (layoutsEl != null && layoutsEl.isJsonObject()) {
                flattenLayoutObject("", layoutsEl.getAsJsonObject());
            }
            StarfallCelesTheme.applyFromUiContent();
        }
        if (textsObj != null) {
            TEXTS.clear();
            LISTS.clear();
            flattenTextsObject("", textsObj);
        }
        if (tutObj != null) {
            List<TutorialCard> cards = new ArrayList<>();
            JsonElement cardsEl = tutObj.get("cards");
            if (cardsEl != null && cardsEl.isJsonArray()) {
                for (JsonElement el : cardsEl.getAsJsonArray()) {
                    if (!el.isJsonObject()) continue;
                    JsonObject o = el.getAsJsonObject();
                    List<String> steps = new ArrayList<>();
                    JsonElement stEl = o.get("steps");
                    if (stEl != null && stEl.isJsonArray()) {
                        for (JsonElement s : stEl.getAsJsonArray()) {
                            if (s.isJsonPrimitive()) steps.add(s.getAsString());
                        }
                    }
                    cards.add(new TutorialCard(
                            strField(o, "id", ""),
                            strField(o, "category", "一般"),
                            strField(o, "title", ""),
                            strField(o, "summary", ""),
                            strField(o, "keybinds", ""),
                            Collections.unmodifiableList(steps),
                            strField(o, "tip", "")
                    ));
                }
            }
            TUTORIALS = Collections.unmodifiableList(cards);
            if (tutObj.has("tutorial_messages") && tutObj.get("tutorial_messages").isJsonObject()) {
                flattenTextsObject("tutorial_messages", tutObj.getAsJsonObject("tutorial_messages"));
            }
        }
        loadedOnce = true;
    }

    private static String strField(JsonObject obj, String key, String fallback) {
        JsonElement el = obj.get(key);
        return (el != null && el.isJsonPrimitive()) ? el.getAsString() : fallback;
    }

    private static void flattenTextsObject(String prefix, JsonObject obj) {
        for (Map.Entry<String, JsonElement> e : obj.entrySet()) {
            String k = e.getKey();
            if (k.startsWith("_")) continue;
            String fullKey = prefix.isEmpty() ? k : (prefix + "." + k);
            JsonElement v = e.getValue();
            if (v.isJsonObject()) {
                flattenTextsObject(fullKey, v.getAsJsonObject());
            } else if (v.isJsonArray()) {
                List<String> items = new ArrayList<>();
                for (JsonElement item : v.getAsJsonArray()) {
                    if (item.isJsonPrimitive()) {
                        items.add(item.getAsString());
                    }
                }
                LISTS.put(fullKey, Collections.unmodifiableList(items));
            } else if (v.isJsonPrimitive()) {
                TEXTS.put(fullKey, v.getAsString());
            }
        }
    }

    private static void flattenLayoutObject(String prefix, JsonObject obj) {
        for (Map.Entry<String, JsonElement> e : obj.entrySet()) {
            String k = e.getKey();
            if (k.startsWith("_")) continue;
            String fullKey = prefix.isEmpty() ? k : (prefix + "." + k);
            JsonElement v = e.getValue();
            if (v.isJsonObject()) {
                flattenLayoutObject(fullKey, v.getAsJsonObject());
            } else if (v.isJsonPrimitive()) {
                if (v.getAsJsonPrimitive().isBoolean()) {
                    LAYOUT_BOOLS.put(fullKey, v.getAsBoolean());
                } else if (v.getAsJsonPrimitive().isNumber()) {
                    LAYOUT_NUMS.put(fullKey, v.getAsDouble());
                } else if (v.getAsJsonPrimitive().isString()) {
                    Integer col = parseColorElement(v);
                    if (col != null) {
                        COLORS.put(fullKey, col);
                    }
                }
            }
        }
    }

    private static Integer parseColorElement(JsonElement el) {
        if (el == null || !el.isJsonPrimitive()) return null;
        if (el.getAsJsonPrimitive().isNumber()) {
            return el.getAsInt();
        }
        String raw = el.getAsString().trim();
        if (raw.isEmpty()) return null;
        if (raw.startsWith("#")) raw = raw.substring(1);
        else if (raw.startsWith("0x") || raw.startsWith("0X")) raw = raw.substring(2);
        try {
            long val = Long.parseLong(raw, 16);
            if (raw.length() <= 6) {
                val |= 0xFF000000L;
            }
            return (int) val;
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    private static JsonObject readJsonFromResourcesOrDisk(ResourceManager rm, String fileName) {
        if (rm != null) {
            try {
                ResourceLocation loc = ResourceLocation.fromNamespaceAndPath(NS, "ui_content/" + fileName);
                Optional<Resource> res = rm.getResource(loc);
                if (res.isPresent()) {
                    try (InputStream in = res.get().open();
                         InputStreamReader reader = new InputStreamReader(in, StandardCharsets.UTF_8)) {
                        JsonElement el = JsonParser.parseReader(reader);
                        if (el != null && el.isJsonObject()) return el.getAsJsonObject();
                    }
                }
            } catch (Throwable ignored) {
            }
        }
        return readJsonFromDisk(fileName);
    }

    private static JsonObject readJsonFromDisk(String fileName) {
        try {
            Path p = DISK_UI_DIR.resolve(fileName);
            if (Files.isRegularFile(p)) {
                String raw = Files.readString(p, StandardCharsets.UTF_8);
                JsonElement el = JsonParser.parseString(raw);
                if (el != null && el.isJsonObject()) return el.getAsJsonObject();
            }
        } catch (Throwable ignored) {
        }
        return null;
    }

    public static String text(String key, String fallback) {
        ensureLoaded();
        String val = TEXTS.get(key);
        return (val != null) ? val : fallback;
    }

    public static String fmt(String key, String fallback, Object... args) {
        String tpl = text(key, fallback);
        if (args == null || args.length == 0) return tpl;
        String out = tpl;
        for (int i = 0; i < args.length; i++) {
            out = out.replace("{" + i + "}", String.valueOf(args[i]));
        }
        return out;
    }

    public static String[] stringList(String key, String[] fallback) {
        ensureLoaded();
        List<String> list = LISTS.get(key);
        if (list == null || list.isEmpty()) return fallback;
        return list.toArray(new String[0]);
    }

    public static int color(String key, int fallbackArgb) {
        ensureLoaded();
        return COLORS.getOrDefault(key, fallbackArgb);
    }

    public static int rgb(String key, int fallbackRgb) {
        return color(key, 0xFF000000 | (fallbackRgb & 0x00FFFFFF)) & 0x00FFFFFF;
    }

    public static int layoutInt(String key, int fallback) {
        ensureLoaded();
        Double v = LAYOUT_NUMS.get(key);
        return (v != null) ? (int) Math.round(v) : fallback;
    }

    public static float layoutFloat(String key, float fallback) {
        ensureLoaded();
        Double v = LAYOUT_NUMS.get(key);
        return (v != null) ? v.floatValue() : fallback;
    }

    public static boolean layoutBool(String key, boolean fallback) {
        ensureLoaded();
        return LAYOUT_BOOLS.getOrDefault(key, fallback);
    }

    public static List<TutorialCard> getTutorials() {
        ensureLoaded();
        return TUTORIALS;
    }
}
