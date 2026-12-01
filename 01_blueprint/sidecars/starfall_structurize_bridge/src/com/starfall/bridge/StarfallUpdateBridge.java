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
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

public final class StarfallUpdateBridge {
    private static final AtomicBoolean CHECKING = new AtomicBoolean(false);
    private static final AtomicReference<String> RESULT = new AtomicReference<>(null);

    private StarfallUpdateBridge() {}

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
        if (manifestUrl == null || !manifestUrl.startsWith("https://github.com/")) {
            return false;
        }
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
                        .uri(URI.create(manifestUrl))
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
