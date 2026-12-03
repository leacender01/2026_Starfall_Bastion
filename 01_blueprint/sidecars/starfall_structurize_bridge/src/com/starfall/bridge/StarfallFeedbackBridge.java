package com.starfall.bridge;

import net.minecraft.server.level.ServerPlayer;
import net.neoforged.fml.loading.FMLPaths;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Append-only live player feedback inbox bridge (/bastion bug, /bastion idea).
 * Writes JSONL records outside world/ into GAMEDIR/starfall_feedback_inbox.jsonl
 * so world resets never erase player reports and overnight triage can freeze batches cleanly.
 */
public final class StarfallFeedbackBridge {
    private static final Object FILE_LOCK = new Object();
    private static final long COOLDOWN_MS = 30_000L;
    private static final ConcurrentHashMap<String, Long> PLAYER_COOLDOWNS = new ConcurrentHashMap<>();
    private static final Pattern FB_ID_PATTERN = Pattern.compile("\"id\"\\s*:\\s*\"FB-(\\d+)\"");

    private StarfallFeedbackBridge() {
    }

    public static Path getInboxPath() {
        return FMLPaths.GAMEDIR.get().resolve("starfall_feedback_inbox.jsonl");
    }

    public static String getInboxPathString() {
        return getInboxPath().toAbsolutePath().toString();
    }

    public static int countFeedbackEntries() {
        synchronized (FILE_LOCK) {
            Path p = getInboxPath();
            if (!Files.exists(p)) {
                return 0;
            }
            try {
                List<String> lines = Files.readAllLines(p, StandardCharsets.UTF_8);
                int count = 0;
                for (String line : lines) {
                    if (line != null && !line.trim().isEmpty()) {
                        count++;
                    }
                }
                return count;
            } catch (IOException ignored) {
                return 0;
            }
        }
    }

    public static String submitFeedback(
            Object playerObj,
            String kind,
            String rawMsg,
            String packVersion,
            int day,
            int x,
            int y,
            int z,
            boolean bypassCooldown
    ) {
        String playerName = "Console";
        String playerUuid = "00000000-0000-0000-0000-000000000000";
        if (playerObj instanceof ServerPlayer sp) {
            try {
                String n = sp.getScoreboardName();
                if (n != null && !n.trim().isEmpty()) {
                    playerName = n.trim();
                }
            } catch (Exception ignored) {
            }
            try {
                String u = sp.getStringUUID();
                if (u != null && !u.trim().isEmpty()) {
                    playerUuid = u.trim();
                }
            } catch (Exception ignored) {
            }
        }

        String normKind = "idea".equalsIgnoreCase(kind == null ? "" : kind.trim()) ? "idea" : "bug";
        String cleaned = sanitizeMessage(rawMsg);
        if (cleaned.length() < 2) {
            return "ERR:TOO_SHORT";
        }
        if (cleaned.length() > 280) {
            cleaned = cleaned.substring(0, 280);
        }

        long now = System.currentTimeMillis();
        if (!bypassCooldown) {
            Long lastTs = PLAYER_COOLDOWNS.get(playerUuid);
            if (lastTs != null && (now - lastTs) < COOLDOWN_MS) {
                long remainSec = (COOLDOWN_MS - (now - lastTs) + 999L) / 1000L;
                return "ERR:COOLDOWN:" + remainSec;
            }
        }

        String safeVer = (packVersion == null || packVersion.trim().isEmpty()) ? "unknown" : packVersion.trim();
        synchronized (FILE_LOCK) {
            Path inbox = getInboxPath();
            try {
                Path parent = inbox.getParent();
                if (parent != null && !Files.exists(parent)) {
                    Files.createDirectories(parent);
                }
                int maxNum = 0;
                int nonEmpty = 0;
                if (Files.exists(inbox)) {
                    List<String> lines = Files.readAllLines(inbox, StandardCharsets.UTF_8);
                    for (String line : lines) {
                        if (line == null || line.trim().isEmpty()) {
                            continue;
                        }
                        nonEmpty++;
                        Matcher m = FB_ID_PATTERN.matcher(line);
                        if (m.find()) {
                            try {
                                int num = Integer.parseInt(m.group(1));
                                if (num > maxNum) {
                                    maxNum = num;
                                }
                            } catch (NumberFormatException ignored) {
                            }
                        }
                    }
                }
                int nextNum = Math.max(maxNum, nonEmpty) + 1;
                String fbId = String.format("FB-%04d", nextNum);
                String ts = Instant.now().toString();

                StringBuilder sb = new StringBuilder(256);
                sb.append("{\"id\":\"").append(jsonEscape(fbId)).append("\"");
                sb.append(",\"ts\":\"").append(jsonEscape(ts)).append("\"");
                sb.append(",\"kind\":\"").append(jsonEscape(normKind)).append("\"");
                sb.append(",\"player\":\"").append(jsonEscape(playerName)).append("\"");
                sb.append(",\"uuid\":\"").append(jsonEscape(playerUuid)).append("\"");
                sb.append(",\"pack_version\":\"").append(jsonEscape(safeVer)).append("\"");
                sb.append(",\"day\":").append(day);
                sb.append(",\"pos\":[").append(x).append(",").append(y).append(",").append(z).append("]");
                sb.append(",\"message\":\"").append(jsonEscape(cleaned)).append("\"");
                sb.append(",\"status\":\"new\"");
                sb.append(",\"batch\":\"\"}");
                sb.append('\n');

                Files.writeString(
                        inbox,
                        sb.toString(),
                        StandardCharsets.UTF_8,
                        StandardOpenOption.CREATE,
                        StandardOpenOption.APPEND
                );

                if (!bypassCooldown) {
                    PLAYER_COOLDOWNS.put(playerUuid, now);
                }
                return "OK:" + fbId;
            } catch (IOException e) {
                return "ERR:IO:" + sanitizeMessage(e.getMessage());
            }
        }
    }

    private static String sanitizeMessage(String raw) {
        if (raw == null) {
            return "";
        }
        StringBuilder out = new StringBuilder(raw.length());
        boolean prevSpace = false;
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\r' || c == '\n' || c == '\t') {
                c = ' ';
            } else if (c < 32 || c == 127) {
                continue;
            }
            if (c == ' ') {
                if (!prevSpace && out.length() > 0) {
                    out.append(' ');
                    prevSpace = true;
                }
            } else {
                out.append(c);
                prevSpace = false;
            }
        }
        int len = out.length();
        if (len > 0 && out.charAt(len - 1) == ' ') {
            out.setLength(len - 1);
        }
        return out.toString();
    }

    private static String jsonEscape(String s) {
        if (s == null || s.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder(s.length() + 8);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '\\' -> sb.append("\\\\");
                case '"' -> sb.append("\\\"");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (c < 32) {
                        sb.append(String.format("\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
                }
            }
        }
        return sb.toString();
    }
}
