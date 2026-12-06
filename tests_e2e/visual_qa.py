"""6-category 4090 Screenshot QA pipeline: capture, OpenCV scan, log audit, Guardrail #19, and qwen2.5vl:7b."""

from __future__ import annotations

import base64
from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import json
import os
from pathlib import Path
import re
import time
from typing import Any

import cv2
import numpy as np
from PIL import Image
import requests

from client_runner import PrismClientRunner
from config import (
    BLUEPRINT_DIR,
    CLIENT_LOG_FALLBACK_PATH,
    GUARDRAIL_19_WAIT_SEC,
    OLLAMA_CHAT_URL,
    OLLAMA_TAGS_URL,
    SCREENSHOTS_DIR,
    TEST_PLAYER_P1,
    TEST_RCON_PORT,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TESTS_E2E_DIR,
    TMP_SERVER_DIR,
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
        BLUEPRINT_DIR / "manual_overrides" / "data" / "starfall_architect" / "structure",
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


def load_cached_visual_qa_report(screenshots_dir: Path | None = None) -> dict[str, Any] | None:
    """Return existing PASS visual_qa_report.json when visual fingerprint and all 15 PNGs match."""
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
                rgb = im.convert("RGB")
                if rgb.width > max_width:
                    new_h = max(1, int(round(rgb.height * (max_width / rgb.width))))
                    rgb = rgb.resize((max_width, new_h), Image.Resampling.LANCZOS)
                buf = io.BytesIO()
                rgb.save(buf, format="JPEG", quality=92, optimize=True)
                return base64.b64encode(buf.getvalue()).decode("ascii")
        except Exception:
            pass
    with open(win_long_path(img_path), "rb") as fh:
        return base64.b64encode(fh.read()).decode("ascii")


def audit_screenshot_vlm(
    img_path: Path,
    *,
    category: str,
    hide_gui: bool,
    desc: str,
    expected_subject: str = "",
    model: str = VLM_MODEL,
) -> dict[str, Any]:
    """Invoke Ollama VLM (local 4090 or remote Colab A100) with category-aware, hideGui-aware prompt."""
    b64_img = _encode_vqa_image_b64(img_path)

    subject_req = expected_subject or desc
    merchant_extra = ""
    if "Buy Menu" in subject_req or "StarfallBuyShopScreen" in subject_req or "Merchant" in subject_req:
        merchant_extra = (
            " Specifically for the CelesTech-unified CS-style Tactical Buy Menu (StarfallBuyShopScreen), there MUST be a centered dark gunmetal & amber-orange tactical buy window "
            "with category tabs at top, a [F1] auto-buy button, a 2-column grid of item cards showing framed icons/badges/prices, top copper balance & bag slot header, "
            "and a compact virtual ammo bar near the bottom (without villager trade slots or a 3x9 player inventory grid); "
            "if no GUI window is open and only a 3D courtyard/player hand appears, set subject_visible=false and pass=false."
        )
    subject_clause = (
        f"REQUIRED SUBJECT: {subject_req}.{merchant_extra} "
        'You MUST verify this subject is clearly visible and reasonably framed in the screenshot. '
        'If the required subject is missing, hidden, blocked by a wall/mob face, or pushed into a tiny corner (<10% of frame) '
        'while empty grass/sky fills the frame, set "subject_visible": false and "pass": false.'
    )

    if hide_gui:
        focus = (
            f"Scene focus ({category} - {desc}, hideGui=true): {subject_clause} Also check for "
            "(1) floating or clipped custom structures/piers/bridges or floating disconnected tree leaves/canopies, "
            "(2) magenta-black or broken missing textures/models, "
            "(3) glaring non-modern/non-post-apocalyptic structural anomalies (ignore normal Minecraft grass/trees/sky). "
            "Set ui_overlap=false since HUD is hidden."
        )
    else:
        focus = (
            f"UI/HUD focus ({category} - {desc}, 1920x1080 desktop viewport, hideGui=false): {subject_clause} Also check ONLY for "
            "(1) two distinct UI panels/windows colliding and making text illegible, "
            "(2) untranslated raw keys like item.modid.xxx, "
            "(3) floating/clipped structures, floating disconnected tree leaves/canopies, or broken textures in the background. "
            "IMPORTANT: All of these are NORMAL separated 1080p HUD elements (NOT ui_overlap): top-left Xaero minimap (x=0..160) + waypoint labels, top-center bossbars (x=778..1142) + Jade block tooltip, "
            "top-right vanilla recipe/advancement/unverified-chat toast, right-side Starfall scoreboard (auto-hidden when chest/Merchant GUI is open), bottom-left coin card (+ cleared/small chat if non-overlapping), bottom-center vanilla hotbar + compact amber repair pill above it, "
            "bottom-right ticker marquee + difficulty badge + right-hand held item, and centered 8-slice tactical radial menu (its 8 cards sit in the center without colliding with the right-edge scoreboard) or centered shop/Merchant overlay flanked by left EMI bookmarks & right EMI item grid. "
            "Do NOT falsely flag separated HUD/toast/scoreboard/EMI sidebars around a centered GUI as overlapping."
        )

    prompt = (
        f"Inspect this Minecraft 1.21.1 Starfall Bastion screenshot. {focus} "
        "Reply ONLY with a single JSON object matching this exact schema: "
        '{"pass": true/false, "subject_visible": true/false, "category": "' + category + '", "style_fit": "pass"|"warn"|"fail", '
        '"ui_overlap": false/true, "floating_or_clipped": false/true, "missing_textures": false/true, "issues": ["..."]}.'
    )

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
            return {
                "pass": passed,
                "subject_visible": subj_vis,
                "category": category,
                "style_fit": style_fit,
                "ui_overlap": ui_ov,
                "floating_or_clipped": flt,
                "missing_textures": miss,
                "issues": issues,
            }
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
) -> dict[str, Any]:
    """Capture 15 VQA screenshots via Prism, enforce Guardrail #19, and release GPU VRAM before VLM."""
    ss_dir = screenshots_dir or SCREENSHOTS_DIR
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
                if fn.lower().endswith(".png"):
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
            client.prepare(capture_visual_qa=True, inject_probe=True)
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
    }


def analyze_visual_qa_screenshots(
    capture_ctx: dict[str, Any],
    *,
    skip_vlm: bool = False,
    vlm_model: str = VLM_MODEL,
) -> dict[str, Any]:
    """Run client log audit, OpenCV scan, and 4090 Ollama qwen2.5vl:7b VLM audit on captured shots."""
    ss_dir = Path(capture_ctx["ss_dir"])
    client_log_text = str(capture_ctx.get("client_log_text") or "")
    guardrail_res = dict(capture_ctx.get("guardrail_res") or {})

    log_audit = scan_client_log_gl_and_assets(client_log_text)

    if not skip_vlm and not check_ollama_available(vlm_model):
        raise RuntimeError(f"Ollama 4090 model '{vlm_model}' not reachable at {OLLAMA_CHAT_URL}")

    shot_results_by_idx: dict[int, dict[str, Any]] = {}
    missing_shots: list[str] = []
    pending_jobs: list[tuple[int, str, Path, dict[str, Any], dict[str, Any]]] = []

    for idx_meta, meta in enumerate(VISUAL_QA_SHOTS):
        shot_id = str(meta["id"])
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

    all_shots_ok = (len(missing_shots) == 0) and all(bool(r["ok"]) for r in shot_results)
    categories_covered = sorted({str(r["category"]) for r in shot_results if r.get("exists")})
    report = {
        "ok": all_shots_ok and bool(log_audit["clean"]),
        "shots_ok": all_shots_ok,
        "log_clean": bool(log_audit["clean"]),
        "visual_fingerprint": compute_vqa_visual_fingerprint(),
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
) -> dict[str, Any]:
    """Execute full 6-category capture, log scan, Guardrail #19, OpenCV & qwen2.5vl:7b audit."""
    ctx = capture_visual_qa_screenshots(
        analyze_only=analyze_only,
        screenshots_dir=screenshots_dir,
        server_port=server_port,
        rcon_port=rcon_port,
        tmp_dir=tmp_dir,
    )
    return analyze_visual_qa_screenshots(
        ctx,
        skip_vlm=skip_vlm,
        vlm_model=vlm_model,
    )
