package com.starfall.bridge;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Cloud update bridge for starfall_mod_update_bridge.js.
 *
 * <p>Cold update (existing): manifest check + pending-update marker + /stop, applied by update_server.ps1.
 *
 * <p>Hot update (v0.75): when the release's server_cold_fingerprint equals the running server's, only
 * hot/client-class files differ (KubeJS server scripts, kubejs/data, *-server.toml, defaultconfigs).
 * stage (async download + sha256 verify) -> apply (backup to _hot_backups/, write, prune) -> /reload ->
 * verify the "Loaded N/M KubeJS server scripts ... with E errors" line in logs/latest.log from a Java
 * tick handler (survives the KubeJS reload) -> on failure restore the backup, /reload again and block
 * hot for that version so the next check falls back to the cold (restart) flow.
 */
public final class StarfallUpdateBridge {
    public static final String ALLOW_LOCALHOST_PROP = "starfall.update.allowLocalhost";
    private static final Logger LOGGER = LoggerFactory.getLogger("StarfallUpdateBridge");
    private static final AtomicBoolean CHECKING = new AtomicBoolean(false);
    private static final AtomicReference<String> RESULT = new AtomicReference<>(null);

    private static final Path META_PATH = Paths.get("config", "starfall_build_meta.json");
    private static final Path STAGE_DIR = Paths.get("_hot_staging");
    private static final Path BACKUP_ROOT = Paths.get("_hot_backups");
    private static final Path LOG_PATH = Paths.get("logs", "latest.log");
    private static final String META_REL = "config/starfall_build_meta.json";
    private static final long MAX_ZIP_BYTES = 256L * 1024L * 1024L;
    private static final int KEEP_BACKUPS = 5;
    private static final long VERIFY_TIMEOUT_MS = 90_000L;
    private static final String[] HOT_WRITE_PREFIXES = {"kubejs/", "config/", "defaultconfigs/", "tools/"};
    private static final Pattern KUBEJS_LOADED = Pattern.compile(
            "Loaded (\\d+)/(\\d+) KubeJS server scripts in [\\d.]+ s with (\\d+) errors");

    private static final AtomicBoolean REGISTERED = new AtomicBoolean(false);
    private static final AtomicBoolean HOT_STAGING = new AtomicBoolean(false);
    private static final AtomicReference<String> HOT_RESULT = new AtomicReference<>(null);

    private enum Phase { IDLE, RELOAD_REQUESTED, VERIFYING, ROLLBACK_VERIFYING }

    private static volatile Phase phase = Phase.IDLE;
    private static volatile long logOffset = 0L;
    private static volatile long verifyDeadline = 0L;
    private static volatile String hotFrom = "";
    private static volatile String hotTo = "";
    private static volatile String lastOutcome = "";

    private StarfallUpdateBridge() {}

    public static void init() {
        if (!REGISTERED.compareAndSet(false, true)) return;
        NeoForge.EVENT_BUS.addListener(StarfallUpdateBridge::onServerTickPost);
    }

    // ------------------------------------------------------------------ manifest check (cold + hot)

    public static boolean isLocalhostAllowed() {
        return Boolean.getBoolean(ALLOW_LOCALHOST_PROP);
    }

    public static boolean isManifestUrlAllowed(String manifestUrl) {
        if (manifestUrl == null || manifestUrl.isBlank()) {
            return false;
        }
        final URI uri;
        try {
            uri = URI.create(manifestUrl.trim());
        } catch (IllegalArgumentException ignored) {
            return false;
        }
        if (uri.getUserInfo() != null || uri.getScheme() == null || uri.getHost() == null) {
            return false;
        }
        String scheme = uri.getScheme().toLowerCase(Locale.ROOT);
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if ("https".equals(scheme) && "github.com".equals(host)) {
            return true;
        }
        if (isLocalhostAllowed()
                && "http".equals(scheme)
                && ("127.0.0.1".equals(host) || "localhost".equals(host))) {
            int port = uri.getPort();
            return port == -1 || (port >= 1 && port <= 65535);
        }
        return false;
    }

    public static String readBuildMetaJson() {
        try {
            if (!Files.exists(META_PATH)) {
                return "";
            }
            return Files.readString(META_PATH, StandardCharsets.UTF_8);
        } catch (Throwable t) {
            return "";
        }
    }

    public static boolean isChecking() {
        return CHECKING.get();
    }

    public static String pollManifestResult() {
        return RESULT.getAndSet(null);
    }

    private static HttpClient httpClient() {
        return HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NORMAL)
                .connectTimeout(Duration.ofSeconds(8))
                .build();
    }

    private static String fetchText(URI uri) throws IOException, InterruptedException {
        HttpRequest req = HttpRequest.newBuilder()
                .uri(uri)
                .timeout(Duration.ofSeconds(8))
                .header("User-Agent", "StarfallBastionServer/1.0")
                .GET()
                .build();
        HttpResponse<String> resp = httpClient().send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IOException("HTTP " + resp.statusCode());
        }
        return resp.body();
    }

    public static boolean startManifestCheckAsync(final String manifestUrl) {
        if (!isManifestUrlAllowed(manifestUrl)) {
            return false;
        }
        final URI targetUri = URI.create(manifestUrl.trim());
        if (!CHECKING.compareAndSet(false, true)) {
            return false;
        }
        RESULT.set(null);
        Thread worker = new Thread(() -> {
            try {
                RESULT.set("OK|" + fetchText(targetUri));
            } catch (Throwable t) {
                RESULT.set("ERR|" + t.getMessage());
            } finally {
                CHECKING.set(false);
            }
        }, "Starfall-CloudUpdateCheck");
        worker.setDaemon(true);
        worker.start();
        return true;
    }

    public static boolean writePendingUpdateMarker(boolean wipeWorld, String targetVersion) {
        try {
            String flagName = wipeWorld ? ".sb_pending_update_wipe" : ".sb_pending_update";
            Path flagPath = Paths.get(flagName);
            String payload = (targetVersion == null || targetVersion.isBlank()) ? "latest" : targetVersion;
            Files.writeString(flagPath, payload, StandardCharsets.UTF_8);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    // ------------------------------------------------------------------ hot update: stage

    private static String str(JsonObject o, String key) {
        JsonElement e = o == null ? null : o.get(key);
        return (e == null || e.isJsonNull()) ? "" : e.getAsString();
    }

    private static JsonObject localMeta() {
        try {
            String raw = readBuildMetaJson();
            return raw.isBlank() ? new JsonObject() : JsonParser.parseString(raw).getAsJsonObject();
        } catch (Throwable t) {
            return new JsonObject();
        }
    }

    private static String sha256Hex(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] dig = md.digest(data);
        StringBuilder sb = new StringBuilder(dig.length * 2);
        for (byte b : dig) sb.append(String.format(Locale.ROOT, "%02x", b));
        return sb.toString();
    }

    private static String sha256File(Path p) throws Exception {
        return sha256Hex(Files.readAllBytes(p));
    }

    private static Path serverRoot() {
        return Paths.get("").toAbsolutePath().normalize();
    }

    /** Resolve a manifest/zip relative path inside the server root, or null when unsafe. */
    static Path safeResolve(String rel) {
        if (rel == null || rel.isEmpty() || rel.startsWith("/") || rel.contains("\\") || rel.contains(":")) {
            return null;
        }
        for (String seg : rel.split("/")) {
            if (seg.isEmpty() || ".".equals(seg) || "..".equals(seg)) return null;
        }
        Path root = serverRoot();
        Path target = root.resolve(rel).normalize();
        return target.startsWith(root) ? target : null;
    }

    private static boolean isHotWritable(String rel) {
        for (String p : HOT_WRITE_PREFIXES) {
            if (rel.startsWith(p)) return true;
        }
        return false;
    }

    public static boolean isHotBlocked(String version) {
        return version != null && !version.isBlank()
                && Files.exists(BACKUP_ROOT.resolve("hot_blocked_" + version.replaceAll("[^0-9A-Za-z._-]", "_")));
    }

    public static boolean isHotStaging() {
        return HOT_STAGING.get();
    }

    public static String pollHotResult() {
        return HOT_RESULT.getAndSet(null);
    }

    public static String getHotPhase() {
        return phase.name();
    }

    public static String getLastHotOutcome() {
        return lastOutcome;
    }

    /**
     * Async: fetch manifest, decide hot eligibility, download + verify overrides_server.zip and stage the
     * changed hot/client files. Result via pollHotResult(): READY|json, COLD|reason or ERR|reason.
     */
    public static boolean startHotStageAsync(final String manifestUrl) {
        if (!isManifestUrlAllowed(manifestUrl) || phase != Phase.IDLE) {
            return false;
        }
        if (!HOT_STAGING.compareAndSet(false, true)) {
            return false;
        }
        HOT_RESULT.set(null);
        Thread worker = new Thread(() -> {
            try {
                HOT_RESULT.set(stageHotUpdate(URI.create(manifestUrl.trim())));
            } catch (Throwable t) {
                LOGGER.warn("[StarfallUpdateBridge] hot stage failed", t);
                HOT_RESULT.set("ERR|" + t);
            } finally {
                HOT_STAGING.set(false);
            }
        }, "Starfall-HotUpdateStage");
        worker.setDaemon(true);
        worker.start();
        return true;
    }

    private static String stageHotUpdate(URI manifestUri) throws Exception {
        JsonObject m = JsonParser.parseString(fetchText(manifestUri)).getAsJsonObject();
        JsonObject meta = localMeta();
        String toVer = str(m, "version");
        String fromVer = str(meta, "version");
        String remoteCold = str(m, "server_cold_fingerprint");
        String localCold = str(meta, "server_cold_fingerprint");
        if (remoteCold.isEmpty() || localCold.isEmpty()) {
            return "COLD|no_cold_fingerprint";
        }
        if (!remoteCold.equals(localCold)) {
            return "COLD|cold_fingerprint_changed";
        }
        if (isHotBlocked(toVer)) {
            return "COLD|hot_failed_before";
        }
        JsonArray modNames = m.has("server_mod_filenames") ? m.getAsJsonArray("server_mod_filenames") : new JsonArray();
        for (JsonElement e : modNames) {
            String fn = e.getAsString();
            if (fn.contains("/") || fn.contains("\\") || !Files.isRegularFile(Paths.get("mods", fn))) {
                return "COLD|missing_mod:" + fn;
            }
        }
        JsonObject files = m.has("server_files") ? m.getAsJsonObject("server_files") : null;
        JsonObject ovs = m.has("overrides_server") ? m.getAsJsonObject("overrides_server") : null;
        if (files == null || ovs == null) {
            return "COLD|manifest_without_server_files";
        }
        String zipUrl = str(ovs, "url");
        String zipSha = str(ovs, "sha256").toLowerCase(Locale.ROOT);
        if (!isManifestUrlAllowed(zipUrl) || zipSha.isEmpty()) {
            return "ERR|overrides_server url/sha256 not allowed";
        }
        byte[] zipBytes = downloadBytes(URI.create(zipUrl));
        String gotSha = sha256Hex(zipBytes);
        if (!gotSha.equals(zipSha)) {
            return "ERR|overrides_server sha256 mismatch";
        }

        // Fresh staging dir
        deleteTree(STAGE_DIR);
        Files.createDirectories(STAGE_DIR.resolve("files"));
        List<String> writes = new ArrayList<>();
        Set<String> wanted = new HashSet<>();
        for (Map.Entry<String, JsonElement> fe : files.entrySet()) {
            String cls = str(fe.getValue().getAsJsonObject(), "class");
            if ("hot".equals(cls) || "client".equals(cls)) wanted.add(fe.getKey());
        }
        boolean haveMeta = false;
        try (ZipInputStream zin = new ZipInputStream(new ByteArrayInputStream(zipBytes))) {
            ZipEntry ze;
            while ((ze = zin.getNextEntry()) != null) {
                if (ze.isDirectory()) continue;
                String rel = ze.getName();
                byte[] data = readAll(zin);
                if (META_REL.equals(rel)) {
                    Files.write(STAGE_DIR.resolve("meta.json"), data);
                    haveMeta = true;
                    continue;
                }
                if (!wanted.contains(rel)) continue; // cold files are never touched by a hot update
                Path local = safeResolve(rel);
                if (local == null || !isHotWritable(rel)) {
                    return "ERR|unsafe hot path " + rel;
                }
                String expect = str(files.getAsJsonObject(rel), "sha256").toLowerCase(Locale.ROOT);
                String sha = sha256Hex(data);
                if (!sha.equals(expect)) {
                    return "ERR|zip entry sha256 mismatch " + rel;
                }
                if (Files.isRegularFile(local) && sha.equals(sha256File(local))) continue;
                Path staged = STAGE_DIR.resolve("files").resolve(rel);
                Files.createDirectories(staged.getParent());
                Files.write(staged, data);
                writes.add(rel);
            }
        }
        if (!haveMeta) {
            return "ERR|overrides_server.zip has no " + META_REL;
        }
        List<String> deletes = new ArrayList<>();
        JsonArray pruneDirs = m.has("hot_prune_dirs") ? m.getAsJsonArray("hot_prune_dirs") : new JsonArray();
        for (JsonElement pd : pruneDirs) {
            String dirRel = pd.getAsString();
            Path dir = safeResolve(dirRel);
            if (dir == null || !isHotWritable(dirRel + "/") || !Files.isDirectory(dir)) continue;
            try (Stream<Path> walk = Files.walk(dir)) {
                for (Path p : (Iterable<Path>) walk.filter(Files::isRegularFile)::iterator) {
                    String rel = serverRoot().relativize(p.toAbsolutePath().normalize()).toString().replace('\\', '/');
                    if (!wanted.contains(rel)) deletes.add(rel);
                }
            }
        }
        JsonObject plan = new JsonObject();
        plan.addProperty("from", fromVer);
        plan.addProperty("to", toVer);
        JsonArray wArr = new JsonArray();
        writes.forEach(wArr::add);
        JsonArray dArr = new JsonArray();
        deletes.forEach(dArr::add);
        plan.add("writes", wArr);
        plan.add("deletes", dArr);
        Files.writeString(STAGE_DIR.resolve("plan.json"), plan.toString(), StandardCharsets.UTF_8);

        JsonObject summary = new JsonObject();
        summary.addProperty("from", fromVer);
        summary.addProperty("to", toVer);
        summary.addProperty("writes", writes.size());
        summary.addProperty("deletes", deletes.size());
        JsonArray sample = new JsonArray();
        for (int i = 0; i < Math.min(8, writes.size()); i++) sample.add(writes.get(i));
        summary.add("sample", sample);
        LOGGER.info("[StarfallUpdateBridge] hot update staged {} -> {}: {} writes, {} deletes", fromVer, toVer, writes.size(), deletes.size());
        return "READY|" + summary;
    }

    private static byte[] downloadBytes(URI uri) throws IOException, InterruptedException {
        HttpRequest req = HttpRequest.newBuilder()
                .uri(uri)
                .timeout(Duration.ofSeconds(120))
                .header("User-Agent", "StarfallBastionServer/1.0")
                .GET()
                .build();
        HttpResponse<InputStream> resp = httpClient().send(req, HttpResponse.BodyHandlers.ofInputStream());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IOException("HTTP " + resp.statusCode());
        }
        try (InputStream in = resp.body()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            long total = 0;
            int n;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > MAX_ZIP_BYTES) throw new IOException("overrides_server.zip too large");
                out.write(buf, 0, n);
            }
            return out.toByteArray();
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return out.toByteArray();
    }

    private static void deleteTree(Path dir) throws IOException {
        if (!Files.exists(dir)) return;
        try (Stream<Path> walk = Files.walk(dir)) {
            List<Path> all = new ArrayList<>();
            walk.forEach(all::add);
            all.sort(Comparator.reverseOrder());
            for (Path p : all) Files.deleteIfExists(p);
        }
    }

    // ------------------------------------------------------------------ hot update: apply / rollback

    /**
     * Server thread: back up + write the staged files, prune, swap build meta, then request /reload on the
     * next tick. Returns OK|backupDirName or ERR|reason (on ERR nothing is left half-applied).
     */
    public static String applyStagedHotUpdateAndReload() {
        if (phase != Phase.IDLE) return "ERR|busy:" + phase;
        Path backup = null;
        try {
            JsonObject plan = JsonParser.parseString(Files.readString(STAGE_DIR.resolve("plan.json"), StandardCharsets.UTF_8)).getAsJsonObject();
            String from = str(plan, "from");
            String to = str(plan, "to");
            if (!from.equals(str(localMeta(), "version"))) {
                return "ERR|local version changed since staging";
            }
            String ts = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss", Locale.ROOT));
            String name = ts + "_" + safeName(from) + "_to_" + safeName(to);
            backup = BACKUP_ROOT.resolve(name);
            Files.createDirectories(backup.resolve("files"));

            JsonArray changes = new JsonArray();
            List<String> writes = new ArrayList<>();
            plan.getAsJsonArray("writes").forEach(e -> writes.add(e.getAsString()));
            List<String> deletes = new ArrayList<>();
            plan.getAsJsonArray("deletes").forEach(e -> deletes.add(e.getAsString()));
            List<String> touched = new ArrayList<>(writes);
            touched.addAll(deletes);
            touched.add(META_REL);
            for (String rel : touched) {
                Path local = safeResolve(rel);
                if (local == null) throw new IOException("unsafe path " + rel);
                JsonObject c = new JsonObject();
                c.addProperty("path", rel);
                c.addProperty("existed", Files.isRegularFile(local));
                if (Files.isRegularFile(local)) {
                    Path dst = backup.resolve("files").resolve(rel);
                    Files.createDirectories(dst.getParent());
                    Files.copy(local, dst, StandardCopyOption.REPLACE_EXISTING);
                }
                changes.add(c);
            }
            JsonObject record = new JsonObject();
            record.addProperty("from", from);
            record.addProperty("to", to);
            record.addProperty("created", ts);
            record.add("changes", changes);
            Files.writeString(backup.resolve("changes.json"), record.toString(), StandardCharsets.UTF_8);

            for (String rel : writes) {
                Path local = safeResolve(rel);
                Files.createDirectories(local.getParent());
                Path tmp = local.resolveSibling(local.getFileName() + ".sbhot.tmp");
                Files.copy(STAGE_DIR.resolve("files").resolve(rel), tmp, StandardCopyOption.REPLACE_EXISTING);
                Files.move(tmp, local, StandardCopyOption.REPLACE_EXISTING);
            }
            for (String rel : deletes) {
                Files.deleteIfExists(safeResolve(rel));
            }
            Path metaTmp = META_PATH.resolveSibling("starfall_build_meta.json.sbhot.tmp");
            Files.copy(STAGE_DIR.resolve("meta.json"), metaTmp, StandardCopyOption.REPLACE_EXISTING);
            Files.move(metaTmp, META_PATH, StandardCopyOption.REPLACE_EXISTING);
            Files.writeString(BACKUP_ROOT.resolve("LAST"), name, StandardCharsets.UTF_8);
            pruneOldBackups();

            hotFrom = from;
            hotTo = to;
            lastOutcome = "APPLIED|" + from + "|" + to;
            logOffset = currentLogSize();
            phase = Phase.RELOAD_REQUESTED;
            LOGGER.info("[StarfallUpdateBridge] hot update applied {} -> {} ({} writes, {} deletes), backup {}", from, to, writes.size(), deletes.size(), name);
            return "OK|" + name;
        } catch (Throwable t) {
            LOGGER.error("[StarfallUpdateBridge] hot apply failed, restoring", t);
            if (backup != null && Files.exists(backup.resolve("changes.json"))) {
                try {
                    restoreBackup(backup);
                } catch (Throwable t2) {
                    LOGGER.error("[StarfallUpdateBridge] restore after failed apply also failed", t2);
                }
            }
            return "ERR|" + t;
        }
    }

    private static String safeName(String s) {
        return (s == null || s.isBlank()) ? "unknown" : s.replaceAll("[^0-9A-Za-z._-]", "_");
    }

    private static void restoreBackup(Path backup) throws Exception {
        JsonObject record = JsonParser.parseString(Files.readString(backup.resolve("changes.json"), StandardCharsets.UTF_8)).getAsJsonObject();
        for (JsonElement e : record.getAsJsonArray("changes")) {
            JsonObject c = e.getAsJsonObject();
            String rel = str(c, "path");
            Path local = safeResolve(rel);
            if (local == null) continue;
            if (c.get("existed").getAsBoolean()) {
                Files.createDirectories(local.getParent());
                Files.copy(backup.resolve("files").resolve(rel), local, StandardCopyOption.REPLACE_EXISTING);
            } else {
                Files.deleteIfExists(local);
            }
        }
    }

    /** Restore the newest hot-update backup (files + build meta). Caller must /reload afterwards. */
    public static String rollbackLastHotUpdate() {
        try {
            Path last = BACKUP_ROOT.resolve("LAST");
            if (!Files.exists(last)) return "ERR|no hot update to roll back";
            String name = Files.readString(last, StandardCharsets.UTF_8).trim();
            Path backup = BACKUP_ROOT.resolve(name).normalize();
            if (!backup.startsWith(BACKUP_ROOT) || !Files.exists(backup.resolve("changes.json"))) {
                return "ERR|backup missing: " + name;
            }
            restoreBackup(backup);
            Files.writeString(backup.resolve("ROLLED_BACK"), LocalDateTime.now().toString(), StandardCharsets.UTF_8);
            Files.deleteIfExists(last);
            return "OK|" + name;
        } catch (Throwable t) {
            LOGGER.error("[StarfallUpdateBridge] rollback failed", t);
            return "ERR|" + t;
        }
    }

    private static void pruneOldBackups() {
        try (DirectoryStream<Path> ds = Files.newDirectoryStream(BACKUP_ROOT, Files::isDirectory)) {
            List<Path> dirs = new ArrayList<>();
            ds.forEach(dirs::add);
            dirs.sort(Comparator.comparing(p -> p.getFileName().toString()));
            for (int i = 0; i < dirs.size() - KEEP_BACKUPS; i++) deleteTree(dirs.get(i));
        } catch (Throwable t) {
            LOGGER.warn("[StarfallUpdateBridge] backup prune warn: {}", t.toString());
        }
    }

    // ------------------------------------------------------------------ hot update: reload + verify (Java tick)

    private static long currentLogSize() {
        try {
            return Files.exists(LOG_PATH) ? Files.size(LOG_PATH) : 0L;
        } catch (IOException e) {
            return 0L;
        }
    }

    /** Last "Loaded N/M ... with E errors" since logOffset as int[]{N, M, E}, or null. */
    private static int[] scanReloadSummary() {
        if (!Files.exists(LOG_PATH)) return null;
        try (RandomAccessFile raf = new RandomAccessFile(LOG_PATH.toFile(), "r")) {
            long len = raf.length();
            if (len <= logOffset) return null;
            int size = (int) Math.min(len - logOffset, 8L * 1024L * 1024L);
            byte[] buf = new byte[size];
            raf.seek(len - size);
            raf.readFully(buf);
            Matcher mt = KUBEJS_LOADED.matcher(new String(buf, StandardCharsets.ISO_8859_1));
            int[] found = null;
            while (mt.find()) {
                found = new int[]{Integer.parseInt(mt.group(1)), Integer.parseInt(mt.group(2)), Integer.parseInt(mt.group(3))};
            }
            return found;
        } catch (Throwable t) {
            return null;
        }
    }

    private static void runReload(MinecraftServer srv) {
        srv.getCommands().performPrefixedCommand(srv.createCommandSourceStack().withSuppressedOutput(), "reload");
    }

    private static void broadcast(MinecraftServer srv, String msg) {
        LOGGER.info("[StarfallUpdateBridge] {}", msg.replaceAll("§.", ""));
        srv.getPlayerList().broadcastSystemMessage(Component.literal(msg), false);
    }

    private static void onServerTickPost(ServerTickEvent.Post event) {
        Phase ph = phase;
        if (ph == Phase.IDLE || event == null) return;
        MinecraftServer srv = event.getServer();
        if (srv == null) return;
        if (ph == Phase.RELOAD_REQUESTED) {
            verifyDeadline = System.currentTimeMillis() + VERIFY_TIMEOUT_MS;
            phase = Phase.VERIFYING;
            runReload(srv);
            return;
        }
        if (srv.getTickCount() % 10 != 0) return;
        int[] res = scanReloadSummary();
        boolean timedOut = System.currentTimeMillis() > verifyDeadline;
        if (res == null && !timedOut) return;
        boolean ok = res != null && res[0] == res[1] && res[2] == 0;
        String detail = res == null ? "timeout" : (res[0] + "/" + res[1] + " scripts, " + res[2] + " errors");
        if (ph == Phase.VERIFYING) {
            if (ok) {
                phase = Phase.IDLE;
                lastOutcome = "OK|" + hotFrom + "|" + hotTo + "|" + detail;
                broadcast(srv, "§a§l[熱更新完成] §f伺服器已升級至 §ev" + hotTo + "§f（未重啟，存檔與進度保留；" + detail + "）。");
                return;
            }
            String rb = rollbackLastHotUpdate();
            try {
                Files.createDirectories(BACKUP_ROOT);
                Files.writeString(BACKUP_ROOT.resolve("hot_blocked_" + safeName(hotTo)), detail, StandardCharsets.UTF_8);
            } catch (IOException ignored) {
            }
            lastOutcome = "ROLLED_BACK|" + hotFrom + "|" + hotTo + "|" + detail + "|" + rb;
            broadcast(srv, "§c§l[熱更新失敗] §fv" + hotTo + " 腳本載入異常（" + detail + "），已自動還原為 §ev" + hotFrom
                    + "§f。此版本將改用重啟更新（/bastion update confirm）。");
            logOffset = currentLogSize();
            verifyDeadline = System.currentTimeMillis() + VERIFY_TIMEOUT_MS;
            phase = Phase.ROLLBACK_VERIFYING;
            runReload(srv);
            return;
        }
        // ROLLBACK_VERIFYING
        phase = Phase.IDLE;
        if (!ok) {
            lastOutcome = lastOutcome + "|ROLLBACK_RELOAD_BAD:" + detail;
            broadcast(srv, "§4[熱更新] 還原後腳本仍異常（" + detail + "），請管理員檢查 logs/latest.log 與 _hot_backups/。");
        } else {
            lastOutcome = lastOutcome + "|ROLLBACK_RELOAD_OK";
        }
    }
}
