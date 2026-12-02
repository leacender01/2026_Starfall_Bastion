package com.starfall.bridge;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

public final class StarfallUpdateBridge {
    public static final String ALLOW_LOCALHOST_PROP = "starfall.update.allowLocalhost";
    private static final AtomicBoolean CHECKING = new AtomicBoolean(false);
    private static final AtomicReference<String> RESULT = new AtomicReference<>(null);

    private StarfallUpdateBridge() {}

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
            Path metaPath = Paths.get("config", "starfall_build_meta.json");
            if (!Files.exists(metaPath)) {
                return "";
            }
            return Files.readString(metaPath, StandardCharsets.UTF_8);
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
                HttpClient client = HttpClient.newBuilder()
                        .followRedirects(HttpClient.Redirect.NORMAL)
                        .connectTimeout(Duration.ofSeconds(8))
                        .build();
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(targetUri)
                        .timeout(Duration.ofSeconds(8))
                        .header("User-Agent", "StarfallBastionServer/1.0")
                        .GET()
                        .build();
                HttpResponse<String> resp = client.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                int code = resp.statusCode();
                if (code < 200 || code >= 300) {
                    RESULT.set("ERR|HTTP " + code);
                } else {
                    RESULT.set("OK|" + resp.body());
                }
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
}
