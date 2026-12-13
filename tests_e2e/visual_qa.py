"""VQA 2.0 14-shot 4090 Screenshot QA pipeline: capture, OpenCV scan, log audit, Guardrail #19, and qwen2.5vl:7b."""

from __future__ import annotations

import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import json
import os
from pathlib import Path
import re
import sys
import threading
import time
from typing import Any

import cv2
import numpy as np
from PIL import Image
import requests

from client_runner import PrismClientRunner
from config import (
    ARTIFACTS_DIR,
    BLUEPRINT_DIR,
    CLIENT_LOG_FALLBACK_PATH,
    GUARDRAIL_19_WAIT_SEC,
    OLLAMA_CHAT_URL,
    OLLAMA_TAGS_URL,
    PACK_DIR,
    SCREENSHOTS_DIR,
    TEST_PLAYER_P1,
    TEST_RCON_PORT,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TESTS_E2E_DIR,
    TMP_SERVER_DIR,
    TOOLS_DIR,
    VISUAL_QA_REPORT_PATH,
    VISUAL_QA_SHOTS,
    VLM_CONCURRENCY,
    VLM_MAX_WIDTH,
    VLM_MODEL,
)
from probe_bridge import PROBE_SRV_FILENAME, build_server_probe_js, run_probe
from safety import (
    assert_not_protected_target,
    enforce_guardrail_19,
    ensure_dir,
    is_dir,
    is_file,
    kill_test_java,
    read_json_utf8,
    read_text_utf8,
    win_long_path,
    write_json_utf8,
)
from server_manager import IsolatedServerManager

_LOG_GL_65539_RE = re.compile(r"GL ERROR.*65539|Invalid key -1", re.IGNORECASE)
_LOG_MISSING_ASSET_RE = re.compile(
    r"(Missing model|Unable to load model|Using missing texture|Broken texture|Missing tacz_sounds resource|FileNotFoundException.*textures/)",
    re.IGNORECASE,
)
_LOG_KUBEJS_ERR_RE = re.compile(r"(\[KubeJS[^\]]*\]/ERROR|ReferenceError:|TypeError:|KubeJS.*(?:Exception|Script error))")
_LOG_SOUND_ERR_RE = re.compile(
    r"(OpenAL.*(?:error|fail)|AL lib:.*error|SoundManager.*(?:Exception|ERROR)|SoundEngine.*(?:Exception|ERROR)|AmbientSounds.*ERROR|PresenceFootsteps.*ERROR|Unable to play unknown soundEvent.*starfall)",
    re.IGNORECASE,
)
_LOG_SOUND_WARN_RE = re.compile(
    r"(Unable to play unknown soundEvent|Missing sound for event)",
    re.IGNORECASE,
)


def scan_missing_texture_magenta_black(img_path: Path) -> dict[str, Any]:
    """Detect Minecraft magenta-black missing-texture checkerboards via OpenCV."""
    raw = np.fromfile(win_long_path(img_path), dtype=np.uint8)
    bgr = cv2.imdecode(raw, cv2.IMREAD_COLOR)
    if bgr is None:
        raise ValueError(f"Failed to decode screenshot image: {img_path}")

    total_pixels = int(bgr.shape[0] * bgr.shape[1])
    b_ch, g_ch, r_ch = bgr[:, :, 0], bgr[:, :, 1], bgr[:, :, 2]

    magenta_mask = ((r_ch >= 210) & (g_ch <= 40) & (b_ch >= 210)).astype(np.uint8)
    black_mask = ((r_ch <= 25) & (g_ch <= 25) & (b_ch <= 25)).astype(np.uint8)

    kernel = np.ones((5, 5), dtype=np.uint8)
    dilated_magenta = cv2.dilate(magenta_mask, kernel, iterations=1)
    adjacent_pairs = int(np.count_nonzero(dilated_magenta & black_mask))

    magenta_ratio = float(np.count_nonzero(magenta_mask)) / max(1, total_pixels)
    adjacent_ratio = float(adjacent_pairs) / max(1, total_pixels)
    has_missing_texture = (magenta_ratio >= 0.002) and (adjacent_ratio >= 0.001)

    return {
        "has_missing_texture": has_missing_texture,
        "magenta_ratio": round(magenta_ratio, 6),
        "adjacent_checker_ratio": round(adjacent_ratio, 6),
        "width": int(bgr.shape[1]),
        "height": int(bgr.shape[0]),
    }


def scan_client_log_gl_and_assets(log_text: str) -> dict[str, Any]:
    """Scan Prism client latest.log for GL 65539, Invalid key -1, missing models/textures, audio & KubeJS errors."""
    gl_65539_count = 0
    missing_assets: list[str] = []
    kubejs_errors: list[str] = []
    sound_errors: list[str] = []
    sound_warns: list[str] = []

    for line in log_text.splitlines():
        if _LOG_GL_65539_RE.search(line):
            gl_65539_count += 1
        if _LOG_MISSING_ASSET_RE.search(line):
            missing_assets.append(line.strip())
        if _LOG_KUBEJS_ERR_RE.search(line):
            kubejs_errors.append(line.strip())
        if _LOG_SOUND_ERR_RE.search(line):
            sound_errors.append(line.strip())
        elif _LOG_SOUND_WARN_RE.search(line):
            sound_warns.append(line.strip())

    # Deduplicate sample lines while preserving exact totals
    unique_assets = list(dict.fromkeys(missing_assets))
    unique_kjs = list(dict.fromkeys(kubejs_errors))
    unique_sound = list(dict.fromkeys(sound_errors))
    unique_sound_warns = list(dict.fromkeys(sound_warns))
    return {
        "gl_65539_invalid_key_count": gl_65539_count,
        "missing_asset_count": len(missing_assets),
        "missing_asset_samples": unique_assets[:25],
        "kubejs_error_count": len(kubejs_errors),
        "kubejs_error_samples": unique_kjs[:15],
        "sound_error_count": len(sound_errors),
        "sound_error_samples": unique_sound[:15],
        "sound_warn_count": len(sound_warns),
        "sound_warn_samples": unique_sound_warns[:15],
        "clean": (gl_65539_count == 0 and len(missing_assets) == 0 and len(kubejs_errors) == 0 and len(sound_errors) == 0),
    }


def compute_vqa_visual_fingerprint() -> str:
    """Compute a deterministic SHA-256 over all visual assets, schematics, sidecar renderers, and VQA shot definitions."""
    h = hashlib.sha256()
    h.update(json.dumps(VISUAL_QA_SHOTS, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    scan_roots = [
        BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "assets",
        BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "startup_scripts",
        BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "client_scripts",
        BLUEPRINT_DIR / "manual_overrides" / "kubejs" / "data" / "starfall_architect" / "structure",
        BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist",
    ]
    single_files = [
        TESTS_E2E_DIR / "probes" / "client_probe.js",
    ]
    for root in scan_roots:
        if not is_dir(root):
            continue
        entries: list[tuple[str, str]] = []
        for cur_r, _dirs, files in os.walk(win_long_path(root)):
            for fn in sorted(files):
                fp = os.path.join(cur_r, fn)
                rel = os.path.relpath(fp, win_long_path(BLUEPRINT_DIR)).replace("\\", "/")
                entries.append((rel, fp))
        for rel, fp in sorted(entries, key=lambda item: item[0]):
            h.update(rel.encode("utf-8"))
            with open(fp, "rb") as fh:
                while True:
                    chunk = fh.read(65536)
                    if not chunk:
                        break
                    h.update(chunk)
    for sf in single_files:
        if is_file(sf):
            h.update(sf.name.encode("utf-8"))
            with open(win_long_path(sf), "rb") as fh:
                h.update(fh.read())
    return h.hexdigest()[:24]


CAPTURE_MANIFEST_FILENAME = "capture_manifest.json"


def _sha256_file_hex(path: Path) -> str:
    h = hashlib.sha256()
    with open(win_long_path(path), "rb") as fh:
        while True:
            chunk = fh.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def write_vqa_capture_manifest(
    screenshots_dir: Path | None = None,
    *,
    full_capture: bool = True,
    visual_fingerprint: str | None = None,
) -> dict[str, Any]:
    """Record screenshot SHA-256s + visual_fingerprint at actual Prism capture time (prevents --analyze-only laundering)."""
    ss_dir = screenshots_dir or SCREENSHOTS_DIR
    ensure_dir(ss_dir)
    manifest_path = ss_dir / CAPTURE_MANIFEST_FILENAME
    prev_fp = ""
    if not full_capture and is_file(manifest_path):
        try:
            prev_obj = read_json_utf8(manifest_path)
            if isinstance(prev_obj, dict):
                prev_fp = str(prev_obj.get("visual_fingerprint") or "")
        except Exception:
            prev_fp = ""

    shot_hashes: dict[str, str] = {}
    if is_dir(ss_dir):
        for fn in sorted(os.listdir(win_long_path(ss_dir))):
            if fn.lower().endswith(".png"):
                p = ss_dir / fn
                if is_file(p):
                    shot_hashes[fn] = _sha256_file_hex(p)

    stamped_fp = (visual_fingerprint or compute_vqa_visual_fingerprint()) if full_capture else prev_fp
    payload: dict[str, Any] = {
        "visual_fingerprint": stamped_fp,
        "captured_at": int(time.time()),
        "full_capture": bool(full_capture),
        "shot_sha256": shot_hashes,
    }
    write_json_utf8(manifest_path, payload)
    return payload


def read_verified_capture_fingerprint(screenshots_dir: Path | None = None) -> str:
    """Return the capture-bound visual_fingerprint only if capture_manifest.json matches all 14 VQA 2.0 PNGs on disk."""
    ss_dir = screenshots_dir or SCREENSHOTS_DIR
    manifest_path = ss_dir / CAPTURE_MANIFEST_FILENAME
    if not is_file(manifest_path):
        return ""
    try:
        manifest = read_json_utf8(manifest_path)
        if not isinstance(manifest, dict):
            return ""
        fp = str(manifest.get("visual_fingerprint") or "")
        hashes = manifest.get("shot_sha256")
        if not fp or not isinstance(hashes, dict):
            return ""
        for meta in VISUAL_QA_SHOTS:
            fn = f"{meta['id']}.png"
            png_p = ss_dir / fn
            if not is_file(png_p):
                return ""
            if str(hashes.get(fn) or "") != _sha256_file_hex(png_p):
                return ""
        return fp
    except Exception:
        return ""


def load_cached_visual_qa_report(screenshots_dir: Path | None = None) -> dict[str, Any] | None:
    """Return existing PASS visual_qa_report.json when capture-bound visual fingerprint and all 14 VQA 2.0 PNGs match."""
    ss_dir = screenshots_dir or SCREENSHOTS_DIR
    if not is_file(VISUAL_QA_REPORT_PATH):
        return None
    try:
        rep = read_json_utf8(VISUAL_QA_REPORT_PATH)
        if not isinstance(rep, dict):
            return None
        if not (bool(rep.get("ok")) and bool(rep.get("shots_ok")) and bool(rep.get("log_clean"))):
            return None
        cur_fp = compute_vqa_visual_fingerprint()
        if str(rep.get("visual_fingerprint") or "") != cur_fp:
            return None
        try:
            from utils import compute_build_fingerprint_info
            rep_bfp = str(rep.get("build_fingerprint") or "")
            if rep_bfp and rep_bfp != str(compute_build_fingerprint_info().get("build_fingerprint") or ""):
                return None
        except Exception:
            pass
        manifest_path = ss_dir / CAPTURE_MANIFEST_FILENAME
        if is_file(manifest_path) and read_verified_capture_fingerprint(ss_dir) != cur_fp:
            return None
        for meta in VISUAL_QA_SHOTS:
            if not is_file(ss_dir / f"{meta['id']}.png"):
                return None
        cached = dict(rep)
        cached["reused_fingerprint_cache"] = True
        return cached
    except Exception:
        return None


def check_ollama_available(model: str = VLM_MODEL) -> bool:
    try:
        resp = requests.get(OLLAMA_TAGS_URL, timeout=5.0)
        if resp.status_code != 200:
            return False
        models = [str(m.get("name", "")) for m in resp.json().get("models", [])]
        return any(model in name for name in models)
    except requests.RequestException:
        return False


def _encode_vqa_image_b64(img_path: Path, max_width: int = VLM_MAX_WIDTH) -> str:
    if max_width > 0:
        try:
            with Image.open(win_long_path(img_path)) as im:
                if im.width > max_width:
                    rgb = im.convert("RGB")
                    new_h = max(1, int(round(rgb.height * (max_width / rgb.width))))
                    rgb = rgb.resize((max_width, new_h), Image.Resampling.LANCZOS)
                    buf = io.BytesIO()
                    rgb.save(buf, format="PNG", optimize=True)
                    return base64.b64encode(buf.getvalue()).decode("ascii")
        except Exception:
            pass
    with open(win_long_path(img_path), "rb") as fh:
        return base64.b64encode(fh.read()).decode("ascii")


_VLM_CACHE_LOCK = threading.Lock()
_VLM_AUDIT_CACHE_PATH = ARTIFACTS_DIR / "_tool_cache" / "vlm_audit_cache.json"


def _load_vlm_audit_cache() -> dict[str, dict[str, Any]]:
    if not is_file(_VLM_AUDIT_CACHE_PATH):
        return {}
    try:
        raw = read_json_utf8(_VLM_AUDIT_CACHE_PATH)
        return {str(k): dict(v) for k, v in raw.items() if isinstance(v, dict)} if isinstance(raw, dict) else {}
    except Exception:
        return {}


def _save_vlm_audit_cache(cache: dict[str, dict[str, Any]]) -> None:
    try:
        ensure_dir(_VLM_AUDIT_CACHE_PATH.parent)
        if len(cache) > 600:
            keys = list(cache.keys())[-450:]
            cache = {k: cache[k] for k in keys}
        write_json_utf8(_VLM_AUDIT_CACHE_PATH, cache)
    except Exception:
        pass


def audit_screenshot_vlm(
    img_path: Path,
    *,
    category: str,
    hide_gui: bool,
    desc: str,
    expected_subject: str = "",
    model: str = VLM_MODEL,
) -> dict[str, Any]:
    """Invoke Ollama VLM (local 4090 or remote Colab A100) with category-aware, hideGui-aware prompt & SHA-256 cache."""
    with open(win_long_path(img_path), "rb") as raw_fh:
        png_sha256 = hashlib.sha256(raw_fh.read()).hexdigest()
    b64_img = _encode_vqa_image_b64(img_path)

    subject_req = expected_subject or desc
    shot_name = img_path.stem.replace("__alt", "")
    extra_rules = ""

    if shot_name == "vqa2_01_base_overhead_panorama" or "Direct top-down overhead" in subject_req:
        extra_rules += (
            " OVERHEAD LAYOUT CRITICAL CHECK: You MUST verify the base is an asymmetric, staggered multi-zone compound "
            "with chamfered polygonal perimeter walls and connecting ramps/roads meeting gates cleanly. "
            "If you see a rigid symmetric square '田' grid or an orthogonal '+' crossroad highway bisecting the base "
            "into 4 identical square quadrants, set \"style_fit\": \"fail\" and \"pass\": false immediately."
        )
    if shot_name == "vqa2_04_hud_full_open_overlap" or "HUD Full-Open Overlap" in subject_req:
        extra_rules += (
            " STRICT HUD OVERLAP AUDIT: Inspect EVERY visible HUD element simultaneously — Top-Left Xaero Minimap, "
            "Left-Column Resource/Power card + Corridor chip + Onboarding bar below the minimap, Top-Center BossBar + "
            "Ticker Marquee + Corridor Alert, Top-Right difficulty label, Middle-Right Scoreboard, and Bottom-Center "
            "Hotbar + ActionBar + Status Pill / Holo preview. If ANY two panels, cards, or text labels overlap or clip "
            "each other, you MUST set \"ui_overlap\": true and \"pass\": false."
        )
    if shot_name == "vqa2_02_base_3d_buildings_ground":
        extra_rules += (
            " Check that buildings have layered 3D sci-fi silhouettes (NO flat rectangular matchboxes), solid retaining "
            "foundations grounded on terrain (NO floating corners or buried 1F entrances), and smooth door-to-road ramps."
        )
    if shot_name == "vqa2_03_base_1f_interior_clear":
        extra_rules += (
            " Check that the 1F building interior floor and doorway are 100% clear and walkable with NO natural dirt, "
            "stone, grass, or tree leaves intruding inside the room."
        )
    if shot_name == "vqa2_05_outpost_upgraded_clean":
        extra_rules += (
            " Check that the upgraded outpost apron is clean with NO stray old-tier leftover wall/block clutter and "
            "NO dropped ItemEntity items scattered on the ground."
        )
    if shot_name == "vqa2_07_turret_pedestal_seat":
        extra_rules += (
            " Check that the player sits directly on the CBC autocannon breech native seat (eye-level with barrel, "
            "above a fixed createbigcannons:yaw_controller + cannon_mount pedestal). "
            "If a wooden wheeled cannon carriage (cannon_carriage) OR a ground-level create:gray_seat appears, "
            "set \"style_fit\": \"fail\" and \"pass\": false."
        )
    if shot_name == "vqa2_08_friendly_tactical_skins_anim":
        extra_rules += (
            " Check that friendly soldiers wear custom dark sci-fi armored tactical skins with helmets/visors and role "
            "colors. If ANY soldier renders with the default vanilla Minecraft Steve skin, set \"style_fit\": \"fail\" and \"pass\": false."
        )
    if shot_name == "vqa2_09_downed_crawl_action":
        extra_rules += (
            " Check that the player is visibly prone in a SWIMMING crawl pose on the ground AND a non-blocking downed "
            "tactical HUD prompt is shown without a full-screen modal dialog locking movement."
        )
    if shot_name in ("vqa2_10_gui_bastion_control", "vqa2_11_gui_outpost_terminal", "vqa2_12_gui_sand_table", "vqa2_13_gui_buy_shop", "vqa2_15_sandtable_phase0_contour", "vqa2_16_sandtable_phase1_radar") or "StarfallBuyShopScreen" in subject_req:
        extra_rules += (
            " GUI TERMINAL AUDIT: The centered CelesTech OS GUI window MUST be open and legible with ZERO clipped cards, "
            "zero text overflowing button borders, and zero overlapping panels/labels. If no GUI window is open and only "
            "a 3D world/hand appears, set \"subject_visible\": false and \"pass\": false."
        )
    if shot_name == "vqa2_17_switchback_and_tunnel_portal":
        extra_rules += (
            " TUNNEL PORTAL AUDIT: The 9x6 armored tunnel portal opening MUST be visibly illuminated inside and clear of "
            "terrain blockage. If dirt/stone completely plugs the tunnel mouth, set \"subject_visible\": false and \"pass\": false."
        )
    if shot_name == "vqa2_18_overpass_roundabout_bunker":
        extra_rules += (
            " OVERPASS & ROUNDABOUT AUDIT: An elevated bridge overpass must visibly span cleanly above a lower road (no "
            "piers blocking the lower roadway) next to an octagonal bunker."
        )
    if shot_name == "vqa2_19_offshore_sea_base_and_ladders":
        extra_rules += (
            " SEA BASE AUDIT: The maritime deck must sit cleanly on submerged caisson pillars over water with rescue ladders "
            "reaching the waterline cleanly without a top railing overhanging the ladder exit."
        )

    subject_clause = (
        f"REQUIRED SUBJECT: {subject_req}.{extra_rules} "
        'You MUST verify this subject is clearly visible and reasonably framed in the screenshot. '
        'If the required subject is missing, hidden, blocked by a wall/mob face, or pushed into a tiny corner (<10% of frame) '
        'while empty grass/sky fills the frame, set "subject_visible": false and "pass": false.'
    )

    if hide_gui:
        focus = (
            f"Scene focus ({category} - {desc}, hideGui=true): {subject_clause} Also check for "
            "(1) floating or clipped custom structures/piers/bridges or floating disconnected tree leaves/canopies, "
            "(2) magenta-black or broken missing textures/models, "
            "(3) glaring non-modern/non-sci-fi-military structural anomalies (ignore normal Minecraft grass/trees/sky). "
            "Set ui_overlap=false since HUD is hidden."
        )
    else:
        strict_hud_note = (
            "Any collision between any two HUD boxes or text labels MUST set ui_overlap=true and pass=false."
            if shot_name == "vqa2_04_hud_full_open_overlap"
            else "Do NOT falsely flag properly separated safe-zone HUD/toast/scoreboard/EMI sidebars around a centered GUI as overlapping; ONLY flag real colliding/clipped panels or illegible overlapping text."
        )
        focus = (
            f"UI/HUD focus ({category} - {desc}, 1920x1080 desktop viewport, hideGui=false): {subject_clause} Also check for "
            "(1) any two UI panels/windows/HUD badges colliding or text overflowing/clipping, "
            "(2) untranslated raw keys like item.modid.xxx, "
            "(3) floating/clipped structures, floating disconnected tree leaves/canopies, or broken textures in the background. "
            "v2.0 Safe-Zone HUD layout: Top-Left Xaero minimap (x=6..158, y=6..158), Left Column below minimap (x=6..164, y=166..256) "
            "holding Resource/Power card + Corridor chip + Onboarding chip, Top-Center Tier 1 BossHealthOverlay (y=12..), "
            "Top-Center Tier 2 StarfallTickerClient marquee strictly below BossBars, Top-Center Tier 3 Corridor Alert strictly below Ticker, "
            "Top-Right difficulty label, Middle-Right Starfall scoreboard (auto-hidden when centered GUI is open), and "
            "Bottom-Center stack (vanilla Hotbar -> ActionBar -> unified Status Pill -> HoloBuilder preview bar). "
            + strict_hud_note
        )

    prompt = (
        f"Inspect this Minecraft 1.21.1 Starfall Bastion screenshot. {focus} "
        "Reply ONLY with a single JSON object matching this exact schema: "
        '{"pass": true/false, "subject_visible": true/false, "category": "' + category + '", "style_fit": "pass"|"warn"|"fail", '
        '"ui_overlap": false/true, "floating_or_clipped": false/true, "missing_textures": false/true, "issues": ["..."]}.'
    )

    prompt_sha256 = hashlib.sha256(prompt.encode("utf-8")).hexdigest()[:24]
    cache_key = f"{png_sha256[:32]}:{prompt_sha256}:{model}:w{VLM_MAX_WIDTH}"
    with _VLM_CACHE_LOCK:
        vlm_cache = _load_vlm_audit_cache()
        cached_entry = vlm_cache.get(cache_key)
    if isinstance(cached_entry, dict) and "pass" in cached_entry:
        out_cached = dict(cached_entry)
        out_cached["cached"] = True
        return out_cached

    last_err: Exception | None = None
    for attempt in range(2):
        try:
            resp = requests.post(
                OLLAMA_CHAT_URL,
                json={
                    "model": model,
                    "stream": False,
                    "format": "json",
                    "messages": [{"role": "user", "content": prompt, "images": [b64_img]}],
                },
                timeout=120.0,
            )
            resp.raise_for_status()
            content = resp.json().get("message", {}).get("content", "{}")
            parsed = json.loads(content)
            subj_vis = bool(parsed.get("subject_visible", True))
            ui_ov = bool(parsed.get("ui_overlap", False))
            flt = bool(parsed.get("floating_or_clipped", False))
            miss = bool(parsed.get("missing_textures", False))
            style_fit = str(parsed.get("style_fit", "pass")).lower()
            if style_fit not in ("pass", "warn", "fail"):
                style_fit = "warn"
            issues = [str(x) for x in parsed.get("issues", [])] if isinstance(parsed.get("issues"), list) else []
            passed = bool(parsed.get("pass", True)) and subj_vis and (not ui_ov) and (not flt) and (not miss) and (style_fit != "fail")
            verdict = {
                "pass": passed,
                "subject_visible": subj_vis,
                "category": category,
                "style_fit": style_fit,
                "ui_overlap": ui_ov,
                "floating_or_clipped": flt,
                "missing_textures": miss,
                "issues": issues,
            }
            if passed:
                with _VLM_CACHE_LOCK:
                    latest_cache = _load_vlm_audit_cache()
                    latest_cache[cache_key] = verdict
                    _save_vlm_audit_cache(latest_cache)
            return verdict
        except (requests.RequestException, ValueError, KeyError) as exc:
            last_err = exc
            if attempt == 0:
                time.sleep(2.0)
    raise RuntimeError(f"Ollama VLM request failed for {img_path.name}: {last_err}")


def capture_visual_qa_screenshots(
    *,
    analyze_only: bool = False,
    screenshots_dir: Path | None = None,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
    tmp_dir: Path | None = None,
    keep_server_alive: bool = False,
    build_meta_override: dict[str, Any] | None = None,
    extra_jvm_flags: list[str] | None = None,
    shot_ids: set[str] | None = None,
) -> dict[str, Any]:
    """Capture VQA screenshots via Prism, enforce Guardrail #19, and release GPU VRAM before VLM."""
    ss_dir = screenshots_dir or SCREENSHOTS_DIR
    wanted_shots = {s.strip() for s in shot_ids if s.strip()} if shot_ids else None
    client_log_text = ""
    tracked_pids: set[int] = set()
    client_pids: set[int] = set()
    active_run_id: str | None = None
    client_run_id: str | None = None
    kept_server: IsolatedServerManager | None = None

    if not analyze_only:
        if is_dir(ss_dir):
            assert_not_protected_target(ss_dir)
            for fn in os.listdir(win_long_path(ss_dir)):
                if not fn.lower().endswith(".png"):
                    continue
                if wanted_shots is None or any(fn == f"{sid}.png" or fn == f"{sid}__alt.png" for sid in wanted_shots):
                    os.remove(win_long_path(ss_dir / fn))
        srv = IsolatedServerManager(
            tmp_dir=tmp_dir or TMP_SERVER_DIR,
            server_port=server_port,
            rcon_port=rcon_port,
        )
        active_run_id = srv.run_id
        client_run_id = f"cli_{srv.run_id}"
        srv.stage_clone(
            clean_world=True,
            build_meta_override=build_meta_override,
            extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
        )
        client = PrismClientRunner(
            server_addr=f"{TEST_SERVER_HOST}:{server_port}",
            run_id=client_run_id,
        )
        capture_failed = False
        try:
            srv.start(extra_jvm_flags=extra_jvm_flags)
            tracked_pids.update(srv.tracked_pids)
            # Ensure base core is booted and player has OP + clean daytime
            cursor = srv.log_cursor()
            client.prepare(capture_visual_qa=True, inject_probe=True, shot_ids=wanted_shots)
            client.launch()
            joined = client.wait_for_server_join(srv, since_cursor=cursor, timeout_sec=180.0)
            if not joined:
                raise TimeoutError(f"Prism client '{TEST_PLAYER_P1}' failed to join isolated server on {server_port}")

            # Wait briefly so initial world & chunk generation stabilizes, then let client probe capture all configured key shots
            time.sleep(3.0)
            srv.rcon_command(f"op {TEST_PLAYER_P1}")
            done_line = client.wait_for_client_log_marker("ALL_SHOTS_COMPLETE", timeout_sec=360.0)
            if done_line is None:
                # Copy whatever partial shots exist for diagnostics
                client.collect_screenshots(ss_dir)
                raise TimeoutError("Client visual QA capture timed out waiting for ALL_SHOTS_COMPLETE")

            client.collect_screenshots(ss_dir)
            all_expected_ids = {str(m["id"]) for m in VISUAL_QA_SHOTS}
            is_full_cap = (wanted_shots is None) or (all_expected_ids.issubset(wanted_shots))
            write_vqa_capture_manifest(ss_dir, full_capture=is_full_cap)
            client_log_text = client.read_client_latest_log()
        except Exception:
            capture_failed = True
            raise
        finally:
            try:
                client.cleanup()
                client_pids.update(client.tracked_pids)
                tracked_pids.update(client.tracked_pids)
            finally:
                tracked_pids.update(srv.tracked_pids)
                if keep_server_alive and not capture_failed:
                    kept_server = srv
                else:
                    srv.stop()

    # Guardrail #19: terminate this run's test GPU client (or all test Java when server stopped) + sleep 5.0s before Ollama
    if keep_server_alive and kept_server is not None and not analyze_only:
        killed_cli = kill_test_java(
            tracked_pids=client_pids,
            run_id=client_run_id,
            include_prism_client=True,
            client_only=True,
            wait_seconds=GUARDRAIL_19_WAIT_SEC,
        )
        guardrail_res = {
            "killed_pids": killed_cli,
            "waited_sec": GUARDRAIL_19_WAIT_SEC,
            "remaining_test_java_pids": [],
            "ok": True,
            "client_only_vram_released": True,
        }
    else:
        kill_test_java(
            tracked_pids=tracked_pids,
            run_id=client_run_id,
            include_prism_client=True,
            client_only=True,
            wait_seconds=0.0,
        )
        guardrail_res = enforce_guardrail_19(
            tracked_pids=tracked_pids,
            run_id=active_run_id,
            client_run_id=client_run_id,
        )
        if not guardrail_res["ok"]:
            raise RuntimeError(f"Guardrail #19 failed: test MC Java still running: {guardrail_res}")

    if not client_log_text:
        if is_file(CLIENT_LOG_FALLBACK_PATH):
            client_log_text = read_text_utf8(CLIENT_LOG_FALLBACK_PATH)

    return {
        "ss_dir": ss_dir,
        "client_log_text": client_log_text,
        "guardrail_res": guardrail_res,
        "server": kept_server,
        "client_tracked_pids": sorted(client_pids),
        "client_run_id": client_run_id,
        "server_run_id": active_run_id,
        "shot_ids": sorted(wanted_shots) if wanted_shots else None,
        "fresh_full_capture": (not analyze_only) and (
            wanted_shots is None or {str(m["id"]) for m in VISUAL_QA_SHOTS}.issubset(wanted_shots)
        ),
    }


def analyze_visual_qa_screenshots(
    capture_ctx: dict[str, Any],
    *,
    skip_vlm: bool = False,
    vlm_model: str = VLM_MODEL,
    shot_ids: set[str] | None = None,
) -> dict[str, Any]:
    """Run client log audit, OpenCV scan, and 4090 Ollama qwen2.5vl:7b VLM audit on captured shots."""
    ss_dir = Path(capture_ctx["ss_dir"])
    client_log_text = str(capture_ctx.get("client_log_text") or "")
    guardrail_res = dict(capture_ctx.get("guardrail_res") or {})
    ctx_shots = capture_ctx.get("shot_ids")
    wanted_shots = (
        {s.strip() for s in shot_ids if s.strip()}
        if shot_ids
        else ({str(s) for s in ctx_shots} if isinstance(ctx_shots, list) and ctx_shots else None)
    )

    prev_by_id: dict[str, dict[str, Any]] = {}
    prev_visual_fp = ""
    if is_file(VISUAL_QA_REPORT_PATH):
        try:
            prev_rep = read_json_utf8(VISUAL_QA_REPORT_PATH)
            if isinstance(prev_rep, dict):
                prev_visual_fp = str(prev_rep.get("visual_fingerprint") or "")
                if wanted_shots and isinstance(prev_rep.get("results"), list):
                    for r in prev_rep["results"]:
                        if isinstance(r, dict) and r.get("id"):
                            prev_by_id[str(r["id"])] = r
        except Exception:
            prev_by_id = {}

    log_audit = scan_client_log_gl_and_assets(client_log_text)

    if not skip_vlm and not check_ollama_available(vlm_model):
        raise RuntimeError(f"Ollama 4090 model '{vlm_model}' not reachable at {OLLAMA_CHAT_URL}")

    shot_results_by_idx: dict[int, dict[str, Any]] = {}
    missing_shots: list[str] = []
    pending_jobs: list[tuple[int, str, Path, dict[str, Any], dict[str, Any]]] = []

    for idx_meta, meta in enumerate(VISUAL_QA_SHOTS):
        shot_id = str(meta["id"])
        if wanted_shots is not None and shot_id not in wanted_shots and shot_id in prev_by_id:
            shot_results_by_idx[idx_meta] = prev_by_id[shot_id]
            continue
        png_path = ss_dir / f"{shot_id}.png"
        if not is_file(png_path):
            missing_shots.append(f"{shot_id}.png")
            shot_results_by_idx[idx_meta] = {
                "id": shot_id,
                "category": meta["category"],
                "hide_gui": meta["hide_gui"],
                "exists": False,
                "ok": False,
                "error": "missing_screenshot_file",
            }
            continue

        hard = scan_missing_texture_magenta_black(png_path)
        pending_jobs.append((idx_meta, shot_id, png_path, meta, hard))

    def _eval_one_job(job: tuple[int, str, Path, dict[str, Any], dict[str, Any]]) -> tuple[int, dict[str, Any]]:
        idx_meta, shot_id, png_path, meta, hard = job
        if skip_vlm:
            vlm = {
                "pass": True,
                "category": meta["category"],
                "style_fit": "pass",
                "ui_overlap": False,
                "floating_or_clipped": False,
                "missing_textures": False,
                "issues": [],
                "skipped": True,
            }
        else:
            vlm = audit_screenshot_vlm(
                png_path,
                category=str(meta["category"]),
                hide_gui=bool(meta["hide_gui"]),
                desc=str(meta["desc"]),
                expected_subject=str(meta.get("expected_subject", meta["desc"])),
                model=vlm_model,
            )
        item_ok = (not hard["has_missing_texture"]) and bool(vlm["pass"])
        used_backup = False
        primary_vlm_failed: dict[str, Any] | None = None

        # Dual-angle backup: if primary angle failed due to angle/smoke/terrain occlusion, evaluate <shot_id>__alt.png
        if not item_ok and not skip_vlm:
            alt_path = ss_dir / f"{shot_id}__alt.png"
            if is_file(alt_path):
                alt_hard = scan_missing_texture_magenta_black(alt_path)
                if not alt_hard["has_missing_texture"]:
                    alt_vlm = audit_screenshot_vlm(
                        alt_path,
                        category=str(meta["category"]),
                        hide_gui=bool(meta["hide_gui"]),
                        desc=str(meta["desc"]),
                        expected_subject=str(meta.get("expected_subject", meta["desc"])),
                        model=vlm_model,
                    )
                    if bool(alt_vlm["pass"]):
                        primary_vlm_failed = vlm
                        hard = alt_hard
                        vlm = alt_vlm
                        png_path = alt_path
                        item_ok = True
                        used_backup = True

        rec_out: dict[str, Any] = {
            "id": shot_id,
            "file": png_path.name,
            "category": meta["category"],
            "hide_gui": meta["hide_gui"],
            "exists": True,
            "ok": item_ok,
            "used_backup_angle": used_backup,
            "opencv_defect": hard,
            "vlm_audit": vlm,
        }
        if primary_vlm_failed is not None:
            rec_out["primary_vlm_audit"] = primary_vlm_failed
        return idx_meta, rec_out

    workers = 1 if skip_vlm else max(1, int(VLM_CONCURRENCY))
    if workers > 1 and len(pending_jobs) > 1:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            for idx_done, rec in pool.map(_eval_one_job, pending_jobs):
                shot_results_by_idx[idx_done] = rec
    else:
        for job in pending_jobs:
            idx_done, rec = _eval_one_job(job)
            shot_results_by_idx[idx_done] = rec

    shot_results: list[dict[str, Any]] = [
        shot_results_by_idx[i] for i in range(len(VISUAL_QA_SHOTS))
    ]

    if str(TOOLS_DIR) not in sys.path:
        sys.path.insert(0, str(TOOLS_DIR))
    from utils import compute_build_fingerprint_info  # type: ignore[import-not-found]

    fp_stamps = compute_build_fingerprint_info(PACK_DIR)
    all_shots_ok = (len(missing_shots) == 0) and all(bool(r["ok"]) for r in shot_results)
    categories_covered = sorted({str(r["category"]) for r in shot_results if r.get("exists")})
    if bool(capture_ctx.get("fresh_full_capture")):
        stamped_visual_fp = compute_vqa_visual_fingerprint()
    else:
        manifest_fp = read_verified_capture_fingerprint(ss_dir)
        stamped_visual_fp = manifest_fp if manifest_fp else prev_visual_fp
    report = {
        "ok": all_shots_ok and bool(log_audit["clean"]),
        "shots_ok": all_shots_ok,
        "log_clean": bool(log_audit["clean"]),
        "visual_fingerprint": stamped_visual_fp,
        "build_fingerprint": fp_stamps["build_fingerprint"],
        "source_tree_sha256": fp_stamps["source_tree_sha256"],
        "viewport": {"target_width": 1920, "target_height": 1080, "gui_scale": 2},
        "guardrail_19": guardrail_res,
        "categories_covered": categories_covered,
        "total_expected_shots": len(VISUAL_QA_SHOTS),
        "captured_shots": sum(1 for r in shot_results if r.get("exists")),
        "missing_shots": missing_shots,
        "log_audit": log_audit,
        "results": shot_results,
    }
    write_json_utf8(VISUAL_QA_REPORT_PATH, report)
    return report


def run_visual_qa_pipeline(
    *,
    analyze_only: bool = False,
    skip_vlm: bool = False,
    screenshots_dir: Path | None = None,
    vlm_model: str = VLM_MODEL,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
    tmp_dir: Path | None = None,
    shot_ids: set[str] | None = None,
) -> dict[str, Any]:
    """Execute full or targeted 6-category capture, log scan, Guardrail #19, OpenCV & qwen2.5vl:7b audit."""
    ctx = capture_visual_qa_screenshots(
        analyze_only=analyze_only,
        screenshots_dir=screenshots_dir,
        server_port=server_port,
        rcon_port=rcon_port,
        tmp_dir=tmp_dir,
        shot_ids=shot_ids,
    )
    return analyze_visual_qa_screenshots(
        ctx,
        skip_vlm=skip_vlm,
        vlm_model=vlm_model,
        shot_ids=shot_ids,
    )


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Starfall Bastion 1080p Visual QA Pipeline")
    ap.add_argument("--analyze-only", action="store_true", help="Audit existing screenshots without launching Prism")
    ap.add_argument("--skip-vlm", action="store_true", help="Skip Ollama VLM inference")
    ap.add_argument("--shots", default="", help="Comma-separated shot IDs for targeted recapture/re-audit")
    ap.add_argument("--port", type=int, default=TEST_SERVER_PORT)
    ap.add_argument("--rcon-port", type=int, default=TEST_RCON_PORT)
    args = ap.parse_args(argv)
    wanted = {s.strip() for s in args.shots.split(",") if s.strip()} or None
    rep = run_visual_qa_pipeline(
        analyze_only=args.analyze_only,
        skip_vlm=args.skip_vlm,
        server_port=args.port,
        rcon_port=args.rcon_port,
        shot_ids=wanted,
    )
    print(f"[VISUAL_QA] ok={rep['ok']} shots={rep['captured_shots']}/{rep['total_expected_shots']} log_clean={rep['log_clean']}")
    return 0 if rep["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
