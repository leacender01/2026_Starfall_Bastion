"""Google Colab A100 High-RAM Multi-Worker Parallel E2E & VLM QA Orchestrator.

Offloads heavy NeoForge 1.21.1 server E2E shards and multi-threaded VLM screenshot QA
onto a single high-memory Google Colab GPU VM (AI Ultra / Colab Pro+), keeping local
RTX 4090 VRAM, DDR5 memory bandwidth, SSD I/O, and home upload bandwidth near 0%
so competitive FPS games (e.g. Rainbow Six Siege) experience zero frame-time stutter.
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
from typing import Any, Sequence

TESTS_ROOT = Path(__file__).resolve().parent
if str(TESTS_ROOT) not in sys.path:
    sys.path.insert(0, str(TESTS_ROOT))

from config import (
    ARTIFACTS_DIR,
    CLIENT_LOG_FALLBACK_PATH,
    COPY_DIRS,
    COPY_ROOT_FILES,
    E2E_REPORT_PATH,
    GUI_CLIENT_ONLY_CASES,
    PACK_DIR,
    SCREENSHOTS_DIR,
    SOURCE_CLIENT_DIR,
    SOURCE_SERVER_DIR,
    VISUAL_QA_REPORT_PATH,
    WORLD_SNAPSHOT_CACHE_DIR,
)
from server_manager import compute_world_snapshot_fingerprint
from safety import (
    ensure_dir,
    is_dir,
    is_file,
    read_json_utf8,
    run_static_gate,
    snapshot_d_server,
    verify_d_server_untouched,
    win_long_path,
    write_json_utf8,
    write_text_utf8,
)

DEFAULT_SESSION_NAME: str = "starfall-ultra-qa"
DEFAULT_GPU_TIER: str = "A100"
SUPPORTED_GPUS: tuple[str, ...] = ("A100", "H100", "G4", "L4", "T4")
MAX_SINGLE_UPLOAD_BYTES: int = 9 * 1024 * 1024
COLAB_REPORT_PATH: Path = ARTIFACTS_DIR / "colab_parallel_report.json"

_CREATE_NO_WINDOW: int = getattr(subprocess, "CREATE_NO_WINDOW", 0)
_BALANCE_RE = re.compile(r"Current balance:\s*([0-9.]+)\s*compute units", re.IGNORECASE)
_RATE_RE = re.compile(r"Usage rate:\s*([0-9.]+)/hr", re.IGNORECASE)


def resolve_colab_exe() -> str:
    """Locate official google-colab-cli executable on Windows or POSIX."""
    env_p = os.environ.get("COLAB_CLI_EXE", "").strip()
    if env_p and is_file(env_p):
        return env_p
    which_p = shutil.which("colab")
    if which_p and is_file(which_p):
        return which_p
    user_home = Path.home()
    candidates = [
        user_home / ".local" / "bin" / ("colab.exe" if os.name == "nt" else "colab"),
        Path(os.environ.get("APPDATA", "")) / "uv" / "tools" / "google-colab-cli" / "Scripts" / "colab.exe",
    ]
    for cand in candidates:
        if str(cand) and is_file(cand):
            return str(cand)
    raise FileNotFoundError(
        "google-colab-cli ('colab') not found. Install via `uv tool install --python 3.12 google-colab-cli`."
    )


def run_colab_cli(
    colab_exe: str,
    args: Sequence[str],
    *,
    timeout_sec: float = 300.0,
    stream_output: bool = False,
    check: bool = True,
) -> subprocess.CompletedProcess[str]:
    """Invoke colab CLI safely with UTF-8 decoding and optional live streaming."""
    cmd = [colab_exe, *list(args)]
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"

    if not stream_output:
        try:
            proc = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=timeout_sec,
                env=env,
                creationflags=_CREATE_NO_WINDOW,
            )
        except subprocess.TimeoutExpired as exc:
            if check:
                raise
            return subprocess.CompletedProcess(cmd, -1, "", str(exc))
        if check and proc.returncode != 0:
            detail = (proc.stderr or "") + "\n" + (proc.stdout or "")
            raise RuntimeError(f"colab {' '.join(args[:4])} failed (rc={proc.returncode}): {detail.strip()[-1200:]}")
        return proc

    out_lines: list[str] = []
    p = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
        bufsize=1,
        env=env,
        creationflags=_CREATE_NO_WINDOW,
    )
    deadline = time.monotonic() + timeout_sec
    assert p.stdout is not None
    try:
        for raw in p.stdout:
            line = raw.rstrip("\r\n")
            out_lines.append(line)
            print(f"  [COLAB] {line}", flush=True)
            if time.monotonic() > deadline:
                p.kill()
                raise TimeoutError(f"colab {' '.join(args[:3])} exceeded wall timeout {timeout_sec}s")
        rc = p.wait(timeout=30.0)
    finally:
        if p.poll() is None:
            p.kill()
    joined = "\n".join(out_lines)
    res = subprocess.CompletedProcess(cmd, rc, joined, "")
    if check and rc != 0:
        raise RuntimeError(f"colab {' '.join(args[:4])} failed (rc={rc}): {joined[-1200:]}")
    return res


def query_compute_units(colab_exe: str) -> dict[str, Any]:
    """Query Colab compute-unit balance and current burn rate."""
    proc = run_colab_cli(colab_exe, ["usage"], timeout_sec=30.0, check=False)
    txt = (proc.stdout or "") + "\n" + (proc.stderr or "")
    m_bal = _BALANCE_RE.search(txt)
    m_rate = _RATE_RE.search(txt)
    return {
        "balance_cu": float(m_bal.group(1)) if m_bal else None,
        "usage_rate_cu_per_hr": float(m_rate.group(1)) if m_rate else None,
        "raw": txt.strip(),
    }


def has_active_session(colab_exe: str, session_name: str) -> bool:
    """Return True if `session_name` is already active on Colab."""
    proc = run_colab_cli(colab_exe, ["sessions"], timeout_sec=30.0, check=False)
    txt = (proc.stdout or "") + "\n" + (proc.stderr or "")
    if "No active sessions" in txt:
        return False
    return any(session_name in ln for ln in txt.splitlines())


def stop_colab_session(colab_exe: str, session_name: str) -> bool:
    """Tear down Colab VM session with retry so zero compute units leak."""
    for attempt in range(3):
        proc = run_colab_cli(colab_exe, ["stop", "-s", session_name], timeout_sec=45.0, check=False)
        if proc.returncode == 0 or not has_active_session(colab_exe, session_name):
            return True
        time.sleep(2.0 * (attempt + 1))
    return not has_active_session(colab_exe, session_name)


def probe_session_hardware(colab_exe: str, session_name: str) -> dict[str, Any]:
    """Probe remote Colab VM vCPU count and RAM GiB plus CLI session status."""
    probe_code = (
        "import json, os\n"
        "mem_kb = int([l.split()[1] for l in open('/proc/meminfo') if l.startswith('MemTotal:')][0])\n"
        "print(json.dumps({'cpus': os.cpu_count() or 0, 'ram_gb': round(mem_kb / 1048576, 2)}))\n"
    )
    st = run_colab_cli(colab_exe, ["status", "-s", session_name], timeout_sec=30.0, check=False)
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as tf:
        tf.write(probe_code)
        probe_script = Path(tf.name)
    try:
        ex = run_colab_cli(
            colab_exe,
            ["exec", "-s", session_name, "--timeout", "30", "-f", str(probe_script)],
            timeout_sec=45.0,
            check=False,
        )
    finally:
        try:
            os.remove(win_long_path(probe_script))
        except OSError:
            pass
    hw: dict[str, Any] = {"cpus": 0, "ram_gb": 0.0, "status": (st.stdout or "").strip()}
    if ex.returncode == 0:
        for ln in reversed((ex.stdout or "").splitlines()):
            s = ln.strip()
            if s.startswith("{") and s.endswith("}"):
                try:
                    parsed = json.loads(s)
                    hw["cpus"] = int(parsed.get("cpus") or 0)
                    hw["ram_gb"] = float(parsed.get("ram_gb") or 0.0)
                    break
                except Exception:
                    pass
    return hw


def _is_high_ram_hw(hw: dict[str, Any]) -> bool:
    return int(hw.get("cpus") or 0) >= 6 and float(hw.get("ram_gb") or 0.0) >= 32.0


def ensure_colab_session(
    colab_exe: str,
    session_name: str,
    *,
    gpu: str = DEFAULT_GPU_TIER,
    high_mem: bool = True,
) -> dict[str, Any]:
    """Reuse a verified High-RAM warm session or provision strictly High-RAM GPU VMs (3 rounds max)."""
    if has_active_session(colab_exe, session_name):
        hw = probe_session_hardware(colab_exe, session_name)
        if _is_high_ram_hw(hw):
            print(
                f"[COLAB] Reusing active High-RAM session '{session_name}' "
                f"(cpus={hw['cpus']}, ram_gb={hw['ram_gb']}).",
                flush=True,
            )
            return {
                "session": session_name,
                "reused_warm": True,
                "gpu_requested": gpu,
                "hardware": hw,
                "status": hw.get("status", ""),
            }
        print(
            f"[COLAB] Evicting undersized warm session '{session_name}' "
            f"(cpus={hw['cpus']}, ram_gb={hw['ram_gb']}; requires >=6 vCPU & >=32.0 GB RAM).",
            flush=True,
        )
        stop_colab_session(colab_exe, session_name)

    gpu_norm = gpu.strip().upper()
    ordered_tiers: list[str] = []
    for t in (gpu_norm, "A100", "H100", "G4", "L4", "T4"):
        if t in SUPPORTED_GPUS and t not in ordered_tiers:
            ordered_tiers.append(t)

    # Fast single-try timeout per tier so HTTP 503 regional capacity limits fall back in seconds
    prev_retries = os.environ.get("COLAB_CLI_ASSIGN_RETRIES")
    prev_req_to = os.environ.get("COLAB_CLI_REQUEST_TIMEOUT")
    os.environ["COLAB_CLI_ASSIGN_RETRIES"] = "0"
    os.environ["COLAB_CLI_REQUEST_TIMEOUT"] = "35"
    last_err: Exception | None = None
    try:
        for round_idx in range(3):
            for tier in ordered_tiers:
                cmd_args = ["new", "-s", session_name, "--gpu", tier, "--high-mem"]
                intra_tries = 3 if tier in ("A100", "H100", "G4") else 1
                for intra_idx in range(intra_tries):
                    try:
                        print(
                            f"[COLAB] Provisioning High-RAM VM (round {round_idx + 1}/3, {tier} try {intra_idx + 1}/{intra_tries}): "
                            f"colab {' '.join(cmd_args)} ...",
                            flush=True,
                        )
                        proc = run_colab_cli(colab_exe, cmd_args, timeout_sec=60.0, check=True)
                        hw = probe_session_hardware(colab_exe, session_name)
                        if not _is_high_ram_hw(hw):
                            print(
                                f"[COLAB] Tier {tier} --high-mem yielded low-spec VM "
                                f"(cpus={hw['cpus']}, ram_gb={hw['ram_gb']}); evicting...",
                                flush=True,
                            )
                            stop_colab_session(colab_exe, session_name)
                            last_err = RuntimeError(
                                f"Low-spec VM rejected (cpus={hw['cpus']}, ram_gb={hw['ram_gb']})"
                            )
                        else:
                            return {
                                "session": session_name,
                                "reused_warm": False,
                                "provision_args": cmd_args,
                                "hardware": hw,
                                "stdout": proc.stdout.strip(),
                                "status": hw.get("status", ""),
                            }
                    except Exception as exc:
                        last_err = exc
                        print(
                            f"[COLAB] Tier {tier} --high-mem busy/unavailable (try {intra_idx + 1}/{intra_tries})...",
                            flush=True,
                        )
                        stop_colab_session(colab_exe, session_name)
                    if intra_idx + 1 < intra_tries:
                        time.sleep(4.0)
            if round_idx < 2:
                print("[COLAB] All High-RAM pools busy/undersized in round; sleeping 20s before retry...", flush=True)
                time.sleep(20.0)
    finally:
        if prev_retries is None:
            os.environ.pop("COLAB_CLI_ASSIGN_RETRIES", None)
        else:
            os.environ["COLAB_CLI_ASSIGN_RETRIES"] = prev_retries
        if prev_req_to is None:
            os.environ.pop("COLAB_CLI_REQUEST_TIMEOUT", None)
        else:
            os.environ["COLAB_CLI_REQUEST_TIMEOUT"] = prev_req_to
    stop_colab_session(colab_exe, session_name)
    raise RuntimeError(f"All High-RAM Colab pools full after 3 rounds: {last_err}")


def upload_file_chunked(
    colab_exe: str,
    session_name: str,
    local_file: Path,
    remote_path: str,
) -> int:
    """Upload a local file to Colab, automatically splitting >9MB archives into safe parts."""
    lp = win_long_path(local_file)
    total_size = os.path.getsize(lp)
    remote_clean = remote_path.lstrip("/")
    if total_size <= MAX_SINGLE_UPLOAD_BYTES:
        run_colab_cli(colab_exe, ["upload", "-s", session_name, str(local_file), remote_clean], timeout_sec=180.0)
        return 1

    parts_uploaded = 0
    with tempfile.TemporaryDirectory(prefix="sf_colab_chunks_") as tmp_d:
        with open(lp, "rb") as fh:
            idx = 0
            while True:
                buf = fh.read(MAX_SINGLE_UPLOAD_BYTES)
                if not buf:
                    break
                part_local = Path(tmp_d) / f"chunk_{idx:03d}.bin"
                with open(win_long_path(part_local), "wb") as pfh:
                    pfh.write(buf)
                part_remote = f"{remote_clean}.part{idx:03d}"
                run_colab_cli(
                    colab_exe,
                    ["upload", "-s", session_name, str(part_local), part_remote],
                    timeout_sec=180.0,
                )
                idx += 1
                parts_uploaded += 1

    join_code = (
        "import glob, os\n"
        f"dst = '/{remote_clean}'\n"
        "os.makedirs(os.path.dirname(dst), exist_ok=True)\n"
        "parts = sorted(glob.glob(dst + '.part*'))\n"
        "assert parts, f'No uploaded parts found for {dst}'\n"
        "with open(dst, 'wb') as out:\n"
        "    for p in parts:\n"
        "        with open(p, 'rb') as inp:\n"
        "            out.write(inp.read())\n"
        "        os.remove(p)\n"
        "print(f'Joined {len(parts)} parts -> {dst} ({os.path.getsize(dst)} bytes)')\n"
    )
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as tf:
        tf.write(join_code)
        join_script = Path(tf.name)
    try:
        run_colab_cli(colab_exe, ["exec", "-s", session_name, "--timeout", "120", "-f", str(join_script)], timeout_sec=150.0)
    finally:
        try:
            os.remove(win_long_path(join_script))
        except OSError:
            pass
    return parts_uploaded


def _add_file_to_tar(tf: tarfile.TarFile, src_path: Path, arcname: str) -> None:
    lp = win_long_path(src_path)
    st = os.stat(lp)
    ti = tarfile.TarInfo(name=arcname.replace("\\", "/"))
    ti.size = st.st_size
    ti.mtime = int(st.st_mtime)
    ti.mode = 0o755 if arcname.endswith(".sh") else 0o644
    with open(lp, "rb") as fh:
        tf.addfile(ti, fh)


def _add_dir_to_tar(
    tf: tarfile.TarFile,
    src_dir: Path,
    arc_prefix: str,
    *,
    skip_dirs: frozenset[str] = frozenset({"__pycache__", ".git", "node_modules", "_tmp_server", "_tmp_fast_server", "_world_snapshot_cache", "artifacts"}),
    skip_suffixes: tuple[str, ...] = (".pyc", ".pyo", ".class"),
) -> None:
    if not is_dir(src_dir):
        return
    base_lp = win_long_path(src_dir)
    for root, dirs, files in os.walk(base_lp, followlinks=False):
        dirs[:] = sorted(d for d in dirs if d not in skip_dirs and not d.startswith("_tmp_"))
        rel_root = os.path.relpath(root, base_lp)
        for fname in sorted(files):
            if fname.endswith(skip_suffixes):
                continue
            full_p = Path(root[4:] if root.startswith("\\\\?\\") else root) / fname
            rel_arc = fname if rel_root == "." else f"{rel_root}/{fname}"
            _add_file_to_tar(tf, full_p, f"{arc_prefix}/{rel_arc}")


def build_pack_delta_tarball(out_tar_gz: Path, *, include_vqa_assets: bool = True) -> dict[str, Any]:
    """Build compact (~5-8 MB) code + config + sidecar delta archive (zero 800MB mod bloat)."""
    ensure_dir(out_tar_gz.parent)
    pack_arc = "packs/2026_Starfall_Bastion"
    files_added = 0

    with open(win_long_path(out_tar_gz), "wb") as raw_fh:
        with tarfile.open(fileobj=raw_fh, mode="w:gz", compresslevel=6) as tf:
            charter = PACK_DIR / "00_pack_charter.json"
            if is_file(charter):
                _add_file_to_tar(tf, charter, f"{pack_arc}/00_pack_charter.json")
                files_added += 1

            sym_map = PACK_DIR / "SYMBOL_MAP.md"
            if is_file(sym_map):
                _add_file_to_tar(tf, sym_map, f"{pack_arc}/SYMBOL_MAP.md")
                files_added += 1

            _add_dir_to_tar(tf, PACK_DIR / "01_blueprint", f"{pack_arc}/01_blueprint", skip_suffixes=(".pyc", ".pyo"))
            _add_dir_to_tar(tf, PACK_DIR / "02_truth_dump", f"{pack_arc}/02_truth_dump")
            _add_dir_to_tar(tf, PACK_DIR / "tools", f"{pack_arc}/tools")
            _add_dir_to_tar(tf, PACK_DIR / "tests_e2e", f"{pack_arc}/tests_e2e")

            # Server lightweight configs, kubejs, root files, and custom local sidecar jar
            for cdir in (*COPY_DIRS, "resourcepacks"):
                _add_dir_to_tar(tf, SOURCE_SERVER_DIR / cdir, f"{pack_arc}/03_instance/server/{cdir}")
            for rf in (*COPY_ROOT_FILES, "server.properties", "run.sh"):
                rf_p = SOURCE_SERVER_DIR / rf
                if is_file(rf_p):
                    _add_file_to_tar(tf, rf_p, f"{pack_arc}/03_instance/server/{rf}")
                    files_added += 1

            sidecar_jar = SOURCE_SERVER_DIR / "mods" / "starfall_structurize_bridge-1.0.0.jar"
            # tacz/ is a junction dir that is never shipped whole, but its manual_overrides files are COLD
            # fingerprint inputs (update_classes.py) -> ship exactly those so Colab's cold fingerprint matches meta.
            tacz_ov = PACK_DIR / "01_blueprint" / "manual_overrides" / "tacz"
            if is_dir(tacz_ov):
                for root, _dirs, fnames in os.walk(win_long_path(tacz_ov)):
                    root_p = Path(root[4:] if root.startswith("\\\\?\\") else root)
                    rel_root = root_p.relative_to(tacz_ov).as_posix()
                    for fname in fnames:
                        rel = fname if rel_root == "." else f"{rel_root}/{fname}"
                        srv_f = SOURCE_SERVER_DIR / "tacz" / rel
                        if is_file(srv_f):
                            _add_file_to_tar(tf, srv_f, f"{pack_arc}/03_instance/server/tacz/{rel}")
                            files_added += 1
            # Client config read by T1-B5 (entity culling whitelist for NPCs)
            ec_cfg = SOURCE_CLIENT_DIR / "config" / "entityculling.json"
            if is_file(ec_cfg):
                _add_file_to_tar(tf, ec_cfg, f"{pack_arc}/03_instance/client/config/entityculling.json")
                files_added += 1
            if is_file(sidecar_jar):
                _add_file_to_tar(
                    tf,
                    sidecar_jar,
                    f"{pack_arc}/03_instance/server/mods/starfall_structurize_bridge-1.0.0.jar",
                )
                files_added += 1

            # Client kubejs assets checked by T1-H5
            _add_dir_to_tar(
                tf,
                SOURCE_CLIENT_DIR / "kubejs" / "assets",
                f"{pack_arc}/03_instance/client/kubejs/assets",
            )

            if include_vqa_assets:
                if is_file(CLIENT_LOG_FALLBACK_PATH):
                    _add_file_to_tar(
                        tf,
                        CLIENT_LOG_FALLBACK_PATH,
                        f"{pack_arc}/tests_e2e/artifacts/client_latest.log",
                    )

    size_mb = round(os.path.getsize(win_long_path(out_tar_gz)) / (1024 * 1024), 2)
    return {"tar_path": str(out_tar_gz), "size_mb": size_mb, "root_files_added": files_added}


def build_world_snapshot_tarball(out_tar_gz: Path) -> dict[str, Any]:
    """Bundle pre-seeded local _world_snapshot_cache/<fp> (~20 MB) so Colab skips 4-min RoadWeaver cold worldgen."""
    fp = compute_world_snapshot_fingerprint()
    snap_dir = WORLD_SNAPSHOT_CACHE_DIR / fp
    if not is_file(snap_dir / "world" / "level.dat"):
        return {"present": False, "fingerprint": fp, "size_mb": 0.0}
    ensure_dir(out_tar_gz.parent)
    arc_prefix = f"packs/2026_Starfall_Bastion/tests_e2e/_world_snapshot_cache/{fp}"
    with open(win_long_path(out_tar_gz), "wb") as raw_fh:
        with tarfile.open(fileobj=raw_fh, mode="w:gz", compresslevel=6) as tf:
            _add_dir_to_tar(tf, snap_dir, arc_prefix, skip_dirs=frozenset(), skip_suffixes=())
    size_mb = round(os.path.getsize(win_long_path(out_tar_gz)) / (1024 * 1024), 2)
    return {"present": True, "fingerprint": fp, "tar_path": str(out_tar_gz), "size_mb": size_mb}


def build_screenshots_tarball(out_tar: Path) -> dict[str, Any]:
    """Bundle existing 1080p screenshots + capture_manifest.json with content SHA-256 marker for --keep-warm."""
    ensure_dir(out_tar.parent)
    count = 0
    h_all = hashlib.sha256()
    pack_arc = "packs/2026_Starfall_Bastion/tests_e2e/artifacts/screenshots"
    with open(win_long_path(out_tar), "wb") as raw_fh:
        with tarfile.open(fileobj=raw_fh, mode="w") as tf:
            if is_dir(SCREENSHOTS_DIR):
                for fn in sorted(os.listdir(win_long_path(SCREENSHOTS_DIR))):
                    low = fn.lower()
                    if low.endswith(".png") or fn == "capture_manifest.json":
                        src_p = SCREENSHOTS_DIR / fn
                        if not is_file(src_p):
                            continue
                        _add_file_to_tar(tf, src_p, f"{pack_arc}/{fn}")
                        h_all.update(fn.encode("utf-8"))
                        with open(win_long_path(src_p), "rb") as fh_s:
                            h_all.update(hashlib.sha256(fh_s.read()).digest())
                        if low.endswith(".png"):
                            count += 1
            shots_sha = h_all.hexdigest()[:24]
            marker_name = f"_shots_sha256_{shots_sha}.marker"
            if count > 0:
                ti = tarfile.TarInfo(name=f"{pack_arc}/{marker_name}")
                ti.size = 0
                ti.mtime = int(time.time())
                ti.mode = 0o644
                tf.addfile(ti, io.BytesIO(b""))
    size_mb = round(os.path.getsize(win_long_path(out_tar)) / (1024 * 1024), 2)
    return {
        "tar_path": str(out_tar),
        "shot_count": count,
        "size_mb": size_mb,
        "shots_sha256": shots_sha,
        "marker_name": marker_name,
    }


REMOTE_WORKER_DRIVER_PY: str = r"""from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import threading
import time
import urllib.request

WS = Path(os.environ.get("SF_REMOTE_WS", "/content/sf_ws"))
PACK_DIR = WS / "packs" / "2026_Starfall_Bastion"
SRV_DIR = PACK_DIR / "03_instance" / "server"
E2E_DIR = PACK_DIR / "tests_e2e"
REPORTS_DIR = WS / "reports"

NEOFORGE_URL = (
    "https://maven.neoforged.net/releases/net/neoforged/neoforge/"
    "21.1.268/neoforge-21.1.268-installer.jar"
)


def log(msg: str) -> None:
    print(f"[REMOTE {time.strftime('%H:%M:%S')}] {msg}", flush=True)


def run_cmd(cmd: list[str], *, cwd: Path | None = None, env: dict[str, str] | None = None, check: bool = True) -> subprocess.CompletedProcess[str]:
    proc = subprocess.run(
        cmd,
        cwd=str(cwd) if cwd else None,
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if check and proc.returncode != 0:
        raise RuntimeError(f"Command {cmd[:4]} failed (rc={proc.returncode}):\n{proc.stdout[-800:]}\n{proc.stderr[-800:]}")
    return proc


def detect_vm_specs() -> dict[str, object]:
    gpu_info = "CPU"
    vram_mb = 0
    p_smi = run_cmd(
        ["nvidia-smi", "--query-gpu=name,memory.total,memory.free", "--format=csv,noheader"],
        check=False,
    )
    if p_smi.returncode == 0 and p_smi.stdout.strip():
        gpu_info = p_smi.stdout.strip().splitlines()[0]
        parts = [x.strip() for x in gpu_info.split(",")]
        if len(parts) >= 2:
            digits = "".join(ch for ch in parts[1] if ch.isdigit())
            if digits:
                vram_mb = int(digits)
    mem_gb = 0.0
    if Path("/proc/meminfo").is_file():
        for ln in Path("/proc/meminfo").read_text("utf-8").splitlines():
            if ln.startswith("MemTotal:"):
                kb = int(ln.split()[1])
                mem_gb = round(kb / (1024 * 1024), 1)
                break
    return {
        "gpu": gpu_info,
        "vram_mb": vram_mb,
        "cpu_threads": os.cpu_count() or 1,
        "ram_gb": mem_gb,
    }


def unpack_archives() -> None:
    WS.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    delta_tar = Path("/content/sf_delta.tar.gz")
    if delta_tar.is_file():
        log(f"Extracting delta bundle ({delta_tar.stat().st_size // 1024} KB)...")
        # Mirror (not merge) script/data trees so stale COLD files from earlier deltas cannot skew fingerprints
        srv_dir = WS / "packs" / "2026_Starfall_Bastion" / "03_instance" / "server"
        for sub in ("kubejs", "datapacks", "defaultconfigs"):
            if (srv_dir / sub).is_dir() and not (srv_dir / sub).is_symlink():
                shutil.rmtree(srv_dir / sub, ignore_errors=True)
        with tarfile.open(delta_tar, "r:gz") as tf:
            tf.extractall(WS, filter="data")
    shots_tar = Path("/content/sf_shots.tar")
    if shots_tar.is_file():
        log(f"Extracting VQA screenshots ({shots_tar.stat().st_size // (1024 * 1024)} MB)...")
        shots_dst = E2E_DIR / "artifacts" / "screenshots"
        if shots_dst.is_dir():
            shutil.rmtree(shots_dst, ignore_errors=True)
        with tarfile.open(shots_tar, "r") as tf:
            tf.extractall(WS, filter="data")
        shots_tar.unlink(missing_ok=True)
    snap_tar = Path("/content/sf_world_snap.tar.gz")
    if snap_tar.is_file():
        log(f"Extracting pre-seeded world snapshot ({snap_tar.stat().st_size // (1024 * 1024)} MB)...")
        with tarfile.open(snap_tar, "r:gz") as tf:
            tf.extractall(WS, filter="data")
        snap_tar.unlink(missing_ok=True)


def ensure_system_packages(*, need_java: bool, need_ollama: bool, need_cv2: bool) -> None:
    apt_pkgs: list[str] = []
    if need_java and not Path("/usr/lib/jvm/java-21-openjdk-amd64/bin/java").is_file():
        apt_pkgs.append("openjdk-21-jdk-headless")
    if need_ollama and not shutil.which("lspci"):
        apt_pkgs.extend(["pciutils", "zstd"])
    if need_java and not shutil.which("node"):
        apt_pkgs.append("nodejs")

    if apt_pkgs:
        log(f"Installing system packages via apt: {apt_pkgs} ...")
        env_apt = {**os.environ, "DEBIAN_FRONTEND": "noninteractive"}
        run_cmd(["apt-get", "update", "-qq"], env=env_apt)
        run_cmd(["apt-get", "install", "-y", "-qq", *apt_pkgs], env=env_apt)

    if need_cv2:
        chk = run_cmd([sys.executable, "-c", "import cv2, PIL, requests, numpy, dotenv, nbtlib"], check=False)
        if chk.returncode != 0:
            log("Installing opencv-python-headless, pillow, requests, python-dotenv, nbtlib ...")
            run_cmd(
                [
                    sys.executable,
                    "-m",
                    "pip",
                    "install",
                    "-q",
                    "opencv-python-headless",
                    "pillow",
                    "requests",
                    "numpy",
                    "python-dotenv",
                    "nbtlib",
                ]
            )


def ensure_ollama_and_model(model: str, concurrency: int) -> None:
    if not shutil.which("ollama"):
        log("Installing Ollama binary on Colab VM...")
        run_cmd(["bash", "-c", "curl -fsSL https://ollama.com/install.sh | sh"])

    env_ol = {
        **os.environ,
        "OLLAMA_HOST": "127.0.0.1:11434",
        "OLLAMA_NUM_PARALLEL": str(max(1, concurrency)),
        "OLLAMA_MAX_LOADED_MODELS": "2",
        "OLLAMA_KEEP_ALIVE": "30m",
        "OLLAMA_FLASH_ATTENTION": "1",
    }
    chk = run_cmd(["curl", "-sf", "http://127.0.0.1:11434/api/tags"], check=False)
    if chk.returncode != 0:
        log(f"Starting ollama serve (OLLAMA_NUM_PARALLEL={concurrency})...")
        log_fh = open("/content/ollama_serve.log", "a", encoding="utf-8")
        subprocess.Popen(
            ["ollama", "serve"],
            env=env_ol,
            stdout=log_fh,
            stderr=subprocess.STDOUT,
            start_new_session=True,
        )
        for _ in range(40):
            if run_cmd(["curl", "-sf", "http://127.0.0.1:11434/api/tags"], check=False).returncode == 0:
                break
            time.sleep(0.5)

    tags_raw = run_cmd(["curl", "-sf", "http://127.0.0.1:11434/api/tags"], check=True).stdout
    tags_obj = json.loads(tags_raw)
    existing = [str(m.get("name", "")) for m in tags_obj.get("models", [])]
    if not any(model in name for name in existing):
        log(f"Pulling VLM model '{model}' onto Colab GPU...")
        p = subprocess.Popen(["ollama", "pull", model], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        last_beat = time.monotonic()
        assert p.stdout is not None
        for _ln in p.stdout:
            if time.monotonic() - last_beat >= 5.0:
                log(f"  still pulling {model}...")
                last_beat = time.monotonic()
        if p.wait() != 0:
            raise RuntimeError(f"ollama pull {model} failed")
    log(f"Ollama model '{model}' ready (parallel={concurrency}).")


def ensure_neoforge_and_cdn_mods() -> dict[str, object]:
    java_bin = "/usr/lib/jvm/java-21-openjdk-amd64/bin/java"
    if not Path(java_bin).is_file():
        java_bin = shutil.which("java") or "java"

    unix_args = SRV_DIR / "libraries" / "net" / "neoforged" / "neoforge" / "21.1.268" / "unix_args.txt"
    SRV_DIR.mkdir(parents=True, exist_ok=True)
    if not unix_args.is_file():
        inst_jar = WS / "neoforge-21.1.268-installer.jar"
        if not inst_jar.is_file():
            log("Downloading NeoForge 21.1.268 installer from Maven...")
            urllib.request.urlretrieve(NEOFORGE_URL, inst_jar)
        log("Running NeoForge --installServer (cloud gigabit fetch)...")
        run_cmd([java_bin, "-jar", str(inst_jar), "--installServer"], cwd=SRV_DIR)

    mods_dir = SRV_DIR / "mods"
    mods_dir.mkdir(parents=True, exist_ok=True)
    mod_list = json.loads((PACK_DIR / "01_blueprint" / "mod_list.json").read_text("utf-8"))
    to_fetch: list[dict[str, str]] = []
    for m in mod_list.get("mods", []):
        if m.get("side") == "client":
            continue
        fn = str(m["filename"])
        url = str(m.get("download_url") or "").strip()
        sha1_exp = str(m.get("sha1") or "").strip().lower()
        dst = mods_dir / fn
        if dst.is_file() and dst.stat().st_size > 0:
            if not sha1_exp:
                continue
            h = hashlib.sha1(dst.read_bytes()).hexdigest().lower()
            if h == sha1_exp:
                continue
        if url:
            to_fetch.append({"filename": fn, "url": url, "sha1": sha1_exp})

    missing_after: list[str] = []
    if to_fetch:
        log(f"Fetching {len(to_fetch)} server mod jars via 16-thread cloud CDN pool...")

        def _dl_one(item: dict[str, str]) -> str | None:
            dst = mods_dir / item["filename"]
            for attempt in range(3):
                try:
                    req = urllib.request.Request(item["url"], headers={"User-Agent": "StarfallColabQA/1.0"})
                    with urllib.request.urlopen(req, timeout=45) as resp:
                        data = resp.read()
                    if item["sha1"]:
                        got = hashlib.sha1(data).hexdigest().lower()
                        if got != item["sha1"]:
                            raise ValueError(f"SHA1 mismatch for {item['filename']}: {got} != {item['sha1']}")
                    dst.write_bytes(data)
                    return None
                except Exception:
                    time.sleep(1.0 * (attempt + 1))
            return item["filename"]

        with ThreadPoolExecutor(max_workers=16) as pool:
            for err_fn in pool.map(_dl_one, to_fetch):
                if err_fn:
                    missing_after.append(err_fn)

    # Tune JVM heap per isolated worker so 3-4 parallel servers fit comfortably in VM RAM
    jvm_args_p = SRV_DIR / "user_jvm_args.txt"
    jvm_args_p.write_text("-Xms3G\n-Xmx6G\n-XX:+UseG1GC\n", encoding="utf-8")
    return {
        "mods_total_present": len(list(mods_dir.glob("*.jar"))),
        "mods_fetched_now": len(to_fetch),
        "mods_failed": missing_after,
    }


def ensure_shared_world_snapshot(base_env: dict[str, str]) -> float:
    t0 = time.monotonic()
    code = (
        "import sys; sys.path.insert(0, 'tests_e2e'); "
        "from server_manager import ensure_clean_world_snapshot; "
        "from pathlib import Path; "
        "p = ensure_clean_world_snapshot(tmp_dir=Path('/content/sf_ws/tmp_snap'), server_port=25575, rcon_port=25585); "
        "print('SNAPSHOT_READY:', p)"
    )
    p = subprocess.Popen(
        [sys.executable, "-c", code],
        cwd=str(PACK_DIR),
        env=base_env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    last_beat = time.monotonic()
    out_buf: list[str] = []
    assert p.stdout is not None
    for ln in p.stdout:
        out_buf.append(ln.rstrip())
        if time.monotonic() - last_beat >= 6.0:
            log("  building/verifying seeded NeoForge world snapshot...")
            last_beat = time.monotonic()
    if p.wait() != 0:
        raise RuntimeError("Snapshot pre-build failed:\n" + "\n".join(out_buf[-40:]))
    return round(time.monotonic() - t0, 2)


def run_vqa_worker(base_env: dict[str, str], vlm_model: str) -> dict[str, object]:
    t0 = time.monotonic()
    code = (
        "import json, sys; sys.path.insert(0, 'tests_e2e'); "
        "from pathlib import Path; "
        "from visual_qa import analyze_visual_qa_screenshots; "
        "cli_log = Path('tests_e2e/artifacts/client_latest.log'); "
        "txt = cli_log.read_text('utf-8', errors='replace') if cli_log.is_file() else ''; "
        "ctx = {'ss_dir': Path('tests_e2e/artifacts/screenshots'), 'client_log_text': txt, 'guardrail_res': {'ok': True, 'mode': 'colab_cloud'}}; "
        f"rep = analyze_visual_qa_screenshots(ctx, skip_vlm=False, vlm_model={vlm_model!r}); "
        "print('VQA_SUMMARY:', rep['ok'], rep['captured_shots'], rep['shots_ok'])"
    )
    proc = run_cmd([sys.executable, "-c", code], cwd=PACK_DIR, env=base_env, check=True)
    vqa_p = E2E_DIR / "artifacts" / "visual_qa_report.json"
    rep_data = json.loads(vqa_p.read_text("utf-8"))
    shutil.copy2(vqa_p, REPORTS_DIR / "visual_qa_report.json")
    return {
        "ok": bool(rep_data.get("ok")),
        "captured_shots": rep_data.get("captured_shots", 0),
        "shots_ok": rep_data.get("shots_ok", False),
        "elapsed_sec": round(time.monotonic() - t0, 2),
        "stdout_tail": proc.stdout.strip().splitlines()[-3:],
    }


def run_e2e_shard(shard: dict[str, object], base_env: dict[str, str]) -> dict[str, object]:
    name = str(shard["name"])
    t0 = time.monotonic()
    env = {
        **base_env,
        "STARFALL_LIVE_STATUS_PATH": str(REPORTS_DIR / f"live_{name}.json"),
    }
    rep_out = REPORTS_DIR / f"report_{name}.json"
    if shard.get("kind") == "hot_update":
        cmd = [sys.executable, "tests_e2e/scenario_hot_update.py"]
        log(f"Starting shard '{name}' (scenario_hot_update.py on {shard['port']}/{shard['rcon_port']}) ...")
        p = subprocess.Popen(cmd, cwd=str(PACK_DIR), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        lines_h: list[str] = []
        assert p.stdout is not None
        for ln in p.stdout:
            s = ln.rstrip("\r\n")
            lines_h.append(s)
            if "[PASS]" in s or "[FAIL" in s or "[SUMMARY]" in s:
                log(f"  [{name}] {s.strip()}")
        rc_h = p.wait()
        elapsed_h = round(time.monotonic() - t0, 2)
        hot_src = E2E_DIR / "artifacts" / "hot_update_report.json"
        hot_data = json.loads(hot_src.read_text("utf-8")) if hot_src.is_file() else {"ok": False}
        if hot_src.is_file():
            shutil.copy2(hot_src, REPORTS_DIR / "hot_update_report.json")
        return {
            "shard": name,
            "kind": "hot_update",
            "rc": rc_h,
            "elapsed_sec": elapsed_h,
            "summary": {"ok": bool(hot_data.get("ok")), "checks": len(hot_data.get("checks", []))},
            "results": [],
            "hot_update_ok": bool(hot_data.get("ok")),
            "tail": lines_h[-25:],
        }
    elif shard.get("kind") == "scenarios_s1_s3_s4":
        code = "\n".join(
            [
                "import json, sys",
                "from pathlib import Path",
                "sys.path.insert(0, 'tests_e2e')",
                "from config import get_next_patch_version",
                "from mock_update_server import MockUpdateServer",
                "from probe_bridge import PROBE_SRV_FILENAME, build_server_probe_js",
                "from run_e2e import summarize_results",
                "from server_manager import IsolatedServerManager",
                "from suites.tier4_scenarios import run_s1_s3_on_server, run_s4_on_server",
                "next_ver = get_next_patch_version()",
                f"tmp_d = Path({str(shard['tmp_dir'])!r})",
                "with MockUpdateServer(version=next_ver) as mock_s:",
                f"    srv = IsolatedServerManager(tmp_dir=tmp_d, server_port={int(shard['port'])}, rcon_port={int(shard['rcon_port'])})",
                "    srv.stage_clone(clean_world=True, build_meta_override={'version': '0.22.1', 'manifest_url': mock_s.manifest_url}, extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()})",
                "    try:",
                "        srv.start(extra_jvm_flags=['-Dstarfall.update.allowLocalhost=true'])",
                "        r13 = run_s1_s3_on_server(srv)",
                "        r4 = run_s4_on_server(srv, mock_s, next_ver)",
                "    finally:",
                "        srv.stop()",
                "res = [*r13, r4]",
                "summary = summarize_results(res, 'fail')",
                f"Path({str(rep_out)!r}).write_text(json.dumps({{'shard': {name!r}, 'summary': summary, 'results': res}}, ensure_ascii=False, indent=2), 'utf-8')",
            ]
        )
        cmd = [sys.executable, "-c", code]
    else:
        cmd = [
            sys.executable,
            "tests_e2e/run_e2e.py",
            *list(shard["cli_args"]),
            "--port",
            str(shard["port"]),
            "--rcon-port",
            str(shard["rcon_port"]),
            "--tmp-dir",
            str(shard["tmp_dir"]),
            "--report-path",
            str(rep_out),
            "--clean-tmp",
        ]

    log(f"Starting shard '{name}' on port {shard['port']}/{shard['rcon_port']} ...")
    p = subprocess.Popen(
        cmd,
        cwd=str(PACK_DIR),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    lines: list[str] = []
    assert p.stdout is not None
    for ln in p.stdout:
        s = ln.rstrip("\r\n")
        lines.append(s)
        if "[PASS]" in s or "[FAIL" in s or "[SUMMARY]" in s:
            log(f"  [{name}] {s.strip()}")
    rc = p.wait()
    elapsed = round(time.monotonic() - t0, 2)
    payload = json.loads(rep_out.read_text("utf-8")) if rep_out.is_file() else {}
    return {
        "shard": name,
        "rc": rc,
        "elapsed_sec": elapsed,
        "summary": payload.get("summary", {}),
        "results": payload.get("results", []),
        "tail": lines[-25:],
    }


def main() -> int:
    cfg = json.loads(Path("/content/sf_job_config.json").read_text("utf-8"))
    mode = str(cfg["mode"])
    vlm_model = str(cfg["vlm_model"])
    vlm_conc = int(cfg["vlm_concurrency"])
    workers = int(cfg["workers"])
    run_vqa = bool(cfg["run_vqa"])

    t_start = time.monotonic()
    specs = detect_vm_specs()
    vram_mb = int(specs.get("vram_mb") or 0)
    ram_gb = float(specs.get("ram_gb") or 0.0)
    if 0 < vram_mb < 22000 and vlm_conc > 2:
        log(f"Auto-clamping VLM concurrency {vlm_conc} -> 2 for {vram_mb} MiB GPU VRAM safety.")
        vlm_conc = 2
    if 0.0 < ram_gb < 28.0 and workers > 2:
        log(f"Auto-clamping server workers {workers} -> 2 for {ram_gb} GiB system RAM safety.")
        workers = 2
    log(f"VM Specs: {specs} (active workers={workers}, vlm_concurrency={vlm_conc})")
    unpack_archives()

    need_java = mode != "vqa_only"
    ensure_system_packages(need_java=need_java, need_ollama=run_vqa, need_cv2=run_vqa or need_java)

    base_env = {
        **os.environ,
        "PYTHONUTF8": "1",
        "STARFALL_JAVA_21_EXE": "/usr/lib/jvm/java-21-openjdk-amd64/bin/java",
        "STARFALL_OLLAMA_BASE_URL": "http://127.0.0.1:11434",
        "STARFALL_VLM_MODEL": vlm_model,
        "STARFALL_VLM_CONCURRENCY": str(vlm_conc),
        "STARFALL_VLM_MAX_WIDTH": "1920",
        "STARFALL_STARTUP_TIMEOUT_SEC": "420.0",
        "STARFALL_CLIENT_LOG_PATH": str(E2E_DIR / "artifacts" / "client_latest.log"),
        "STARFALL_PREVERIFIED_CI_HASH": str(cfg.get("preverified_ci_hash") or ""),
    }

    if run_vqa:
        ensure_ollama_and_model(vlm_model, vlm_conc)

    cdn_stats: dict[str, object] = {}
    if need_java:
        cdn_stats = ensure_neoforge_and_cdn_mods()
        log(f"Server runtime ready: {cdn_stats}")
        if cdn_stats.get("mods_failed"):
            Path("/content/sf_missing_mods.json").write_text(json.dumps(cdn_stats["mods_failed"]), "utf-8")
            return 42
        (SRV_DIR / "user_jvm_args.txt").write_text("-Xms3G\n-Xmx6G\n-XX:+UseG1GC\n", encoding="utf-8")
        base_env["STARFALL_SKIP_FAST_BUILD"] = "1"

    # Run VQA first if T2-H5 will inspect visual_qa_report.json, or overlap with snapshot build!
    vqa_res: dict[str, object] | None = None
    snap_sec = 0.0

    if mode == "vqa_only":
        vqa_res = run_vqa_worker(base_env, vlm_model)
        shard_outputs: list[dict[str, object]] = []
    else:
        # Overlap A100 GPU VQA audit IN PARALLEL with CPU NeoForge world snapshot build!
        with ThreadPoolExecutor(max_workers=2) as pre_pool:
            fut_vqa = pre_pool.submit(run_vqa_worker, base_env, vlm_model) if run_vqa else None
            fut_snap = pre_pool.submit(ensure_shared_world_snapshot, base_env) if mode != "smoke" else None

            # Heartbeat while pre-stage runs
            while (fut_vqa and not fut_vqa.done()) or (fut_snap and not fut_snap.done()):
                time.sleep(5.0)
                log("  [pre-stage] parallel A100 VLM audit + world snapshot warmup in progress...")

            if fut_vqa:
                vqa_res = fut_vqa.result()
                log(f"Parallel A100 VQA finished in {vqa_res['elapsed_sec']}s (ok={vqa_res['ok']})")
            if fut_snap:
                snap_sec = fut_snap.result()
                log(f"Shared world snapshot ready in {snap_sec}s")

        shards: list[dict[str, object]] = []
        if mode == "smoke":
            shards.append(
                {
                    "name": "smoke",
                    "port": 25577,
                    "rcon_port": 25587,
                    "tmp_dir": "/content/sf_ws/tmp_w0",
                    "cli_args": ["--mode", "smoke"],
                }
            )
        elif mode == "fast":
            shards.append(
                {
                    "name": "fast_all_domains",
                    "port": 25578,
                    "rcon_port": 25588,
                    "tmp_dir": "/content/sf_ws/tmp_fast",
                    "cli_args": ["--mode", "fast", "--probes", str(cfg.get("probes", "all_domains")), "--force-cold"],
                }
            )
        elif mode == "custom_cases":
            cases_list = [c.strip().upper() for c in str(cfg.get("cases", "")).split(",") if c.strip()]
            by_tier: dict[str, list[str]] = {"tier1": [], "tier2": [], "tier3": [], "smoke": []}
            want_fast = False
            for c in cases_list:
                if c in ("FAST", "ALL_DOMAINS", "FAST-CHANNEL"):
                    want_fast = True
                elif c.startswith("T2-"):
                    by_tier["tier2"].append(c)
                elif c.startswith("T3-"):
                    by_tier["tier3"].append(c)
                elif c.startswith("SMOKE-"):
                    by_tier["smoke"].append(c)
                else:
                    by_tier["tier1"].append(c)

            idx_b = 0
            if want_fast:
                shards.append(
                    {
                        "name": "fast_all_domains",
                        "port": 25578,
                        "rcon_port": 25588,
                        "tmp_dir": "/content/sf_ws/tmp_fast",
                        "cli_args": ["--mode", "fast", "--probes", str(cfg.get("probes", "all_domains")), "--force-cold"],
                    }
                )
            for t_mode, t_cases in by_tier.items():
                if not t_cases:
                    continue
                shards.append(
                    {
                        "name": f"{t_mode}_w{idx_b}",
                        "port": 25577 + idx_b * 20,
                        "rcon_port": 25587 + idx_b * 20,
                        "tmp_dir": f"/content/sf_ws/tmp_w{idx_b}",
                        "cli_args": ["--mode", t_mode, "--no-real-client", "--exclude-gui-cases", "--cases", ",".join(t_cases)],
                    }
                )
                idx_b += 1
        else:
            # parallel_e2e: 3 balanced single-wave shards across --workers=3 NeoForge JVMs (zero wave-2 tail)!
            shards = [
                {
                    "name": "e2e_headless_a",
                    "port": 25577,
                    "rcon_port": 25587,
                    "tmp_dir": "/content/sf_ws/tmp_w0",
                    "cli_args": ["--mode", "tier1", "--no-real-client", "--exclude-gui-cases"],
                },
                {
                    "name": "e2e_headless_b",
                    "port": 25597,
                    "rcon_port": 25607,
                    "tmp_dir": "/content/sf_ws/tmp_w1",
                    "cli_args": ["--mode", "full", "--no-real-client", "--exclude-gui-cases", "--exclude-tiers", "T1,V1"],
                },
                {
                    "name": "hot_update",
                    "kind": "hot_update",
                    "port": 25579,
                    "rcon_port": 25589,
                    "tmp_dir": "/content/sf_ws/tmp_hot",
                },
            ]

        log(f"Launching {len(shards)} E2E shards across {workers} concurrent NeoForge server workers...")
        shard_outputs = []
        stop_hb = threading.Event()

        def _hb() -> None:
            while not stop_hb.wait(8.0):
                log("  [parallel-shards] workers active...")

        hb_t = threading.Thread(target=_hb, daemon=True)
        hb_t.start()
        try:
            with ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
                futs = {pool.submit(run_e2e_shard, sh, base_env): sh["name"] for sh in shards}
                for fut in as_completed(futs):
                    res_sh = fut.result()
                    shard_outputs.append(res_sh)
                    log(
                        f"Shard '{res_sh['shard']}' finished in {res_sh['elapsed_sec']}s: "
                        f"summary={res_sh.get('summary')}"
                    )
        finally:
            stop_hb.set()

    # Stop fast daemon cleanly if started
    if need_java:
        run_cmd([sys.executable, "tests_e2e/run_e2e.py", "--stop-fast-daemon"], cwd=PACK_DIR, env=base_env, check=False)

    all_results: list[dict[str, object]] = []
    for sh_out in shard_outputs:
        for r in sh_out.get("results", []):
            if isinstance(r, dict):
                all_results.append(r)

    counts: dict[str, int] = {"PASS": 0, "FAIL_BASELINE_V0220": 0, "FAIL_HARNESS": 0, "FAIL_REGRESSION": 0}
    for r in all_results:
        st = str(r.get("status", "FAIL_HARNESS"))
        counts[st] = counts.get(st, 0) + 1

    hot_shards = [s for s in shard_outputs if s.get("kind") == "hot_update"]
    hot_ok = all(bool(s.get("hot_update_ok")) and int(s.get("rc", 1)) == 0 for s in hot_shards) if hot_shards else True
    e2e_ok = (counts["FAIL_HARNESS"] == 0 and counts["FAIL_REGRESSION"] == 0 and counts["FAIL_BASELINE_V0220"] == 0) and hot_ok
    if vqa_res is None:
        cached_vqa = REPORTS_DIR / "visual_qa_report.json"
        if cached_vqa.is_file():
            rep_c = json.loads(cached_vqa.read_text("utf-8"))
            vqa_res = {
                "ok": bool(rep_c.get("ok")),
                "captured_shots": rep_c.get("captured_shots", 0),
                "shots_ok": rep_c.get("shots_ok", False),
                "reused_cached_vqa": True,
            }
    vqa_ok = True if (vqa_res is None and not run_vqa) else bool((vqa_res or {}).get("ok"))
    overall_ok = e2e_ok and vqa_ok

    combined = {
        "ok": overall_ok,
        "mode": mode,
        "vm_specs": specs,
        "cdn_bootstrap": cdn_stats,
        "snapshot_warmup_sec": snap_sec,
        "vqa": vqa_res,
        "workers": workers,
        "shard_summaries": [
            {"shard": s["shard"], "rc": s["rc"], "elapsed_sec": s["elapsed_sec"], "summary": s["summary"]}
            for s in shard_outputs
        ],
        "counts": counts,
        "total_cases_executed": len(all_results),
        "deferred_local_gui_cases": sorted(cfg.get("gui_only_cases", [])),
        "remote_wall_sec": round(time.monotonic() - t_start, 2),
        "results": all_results,
    }
    out_json = REPORTS_DIR / "colab_combined_result.json"
    out_json.write_text(json.dumps(combined, ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"Remote job complete in {combined['remote_wall_sec']}s -> ok={overall_ok} counts={counts}")
    return 0 if overall_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
"""


def build_arg_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Offload parallel Starfall Bastion E2E & VLM QA onto Colab A100 High-RAM")
    p.add_argument(
        "--mode",
        choices=("parallel_e2e", "fast", "smoke", "vqa_only", "custom_cases"),
        default="parallel_e2e",
        help="Cloud execution mode (default: parallel_e2e = 3-way balanced sharded E2E + 4-way parallel A100 VQA)",
    )
    p.add_argument("--gpu", default=DEFAULT_GPU_TIER, choices=SUPPORTED_GPUS, help="Colab GPU tier (default: A100)")
    p.add_argument("--high-mem", dest="high_mem", action="store_true", default=True, help="Request High-RAM VM shape (default)")
    p.add_argument("--no-high-mem", dest="high_mem", action="store_false", help="Use standard RAM VM shape")
    p.add_argument("--workers", type=int, default=3, help="Concurrent NeoForge server JVMs inside the Colab VM (default: 3)")
    p.add_argument("--vlm-model", default="qwen2.5vl:7b", help="Ollama VLM model on Colab GPU (e.g. qwen2.5vl:7b or qwen2.5vl:32b)")
    p.add_argument("--vlm-concurrency", type=int, default=4, help="Parallel VLM requests on Colab GPU (default: 4)")
    p.add_argument("--skip-vqa", action="store_true", help="Skip VLM screenshot QA during parallel_e2e/vqa_only modes")
    p.add_argument("--with-vqa", action="store_true", help="Explicitly enable VLM screenshot QA in fast/smoke/custom_cases modes")
    p.add_argument("--probes", default="all_domains", help="Probes for --mode fast (default: all_domains)")
    p.add_argument("--cases", default="", help="Comma-separated test IDs for --mode custom_cases")
    p.add_argument("--session", default=DEFAULT_SESSION_NAME, help="Colab session name")
    p.add_argument("--keep-warm", action="store_true", help="Keep Colab VM alive after run for instant follow-up runs")
    p.add_argument("--stop-only", action="store_true", help="Stop active Colab session and print remaining Compute Units")
    p.add_argument("--seed-remaining-report", action="store_true", help="Write PASS headless cases to e2e_report.json so local `--mode full --remaining` only runs the 14 GUI cases")
    return p


def main(argv: Sequence[str] | None = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        reconf = getattr(stream, "reconfigure", None)
        if callable(reconf):
            reconf(encoding="utf-8", errors="replace")

    args = build_arg_parser().parse_args(argv)
    colab_exe = resolve_colab_exe()

    if args.stop_only:
        stopped = stop_colab_session(colab_exe, args.session)
        cu = query_compute_units(colab_exe)
        print(json.dumps({"stopped": stopped, "session": args.session, "compute_units": cu}, ensure_ascii=False, indent=2))
        return 0

    static_res = run_static_gate()
    if not static_res["ok"]:
        print(f"[STATIC GATE FAILED] {static_res['errors']}", file=sys.stderr)
        return 1

    d_before = snapshot_d_server()
    cu_before = query_compute_units(colab_exe)
    t0 = time.time()
    run_vqa = (not args.skip_vqa) and (args.mode in ("parallel_e2e", "vqa_only") or args.with_vqa)

    print(
        f"[COLAB-QA] Starting mode={args.mode} gpu={args.gpu} high_mem={args.high_mem} "
        f"workers={args.workers} vlm={args.vlm_model}(x{args.vlm_concurrency}) "
        f"CU_before={cu_before.get('balance_cu')}",
        flush=True,
    )

    session_info: dict[str, Any] = {}
    remote_payload: dict[str, Any] = {}
    stopped_cleanly = False

    try:
        # Compile blueprint locally once (0.8s CPU, 0 JVM) so delta bundle is always fresh & pre-linted
        tools_dir_str = str(PACK_DIR / "tools")
        if tools_dir_str not in sys.path:
            sys.path.insert(0, tools_dir_str)
        from build_pack import build_pack  # type: ignore[import-not-found]
        from utils import compute_build_fingerprint_info  # type: ignore[import-not-found]

        build_pack("2026_Starfall_Bastion")
        fp_stamps = compute_build_fingerprint_info(PACK_DIR)

        session_info = ensure_colab_session(colab_exe, args.session, gpu=args.gpu, high_mem=args.high_mem)

        with tempfile.TemporaryDirectory(prefix="sf_colab_stage_") as stage_dir_str:
            stage_dir = Path(stage_dir_str)
            delta_tar = stage_dir / "sf_delta.tar.gz"
            delta_meta = build_pack_delta_tarball(delta_tar, include_vqa_assets=True)
            print(f"[COLAB-QA] Uploading compact delta ({delta_meta['size_mb']} MB) -> /content/sf_delta.tar.gz ...", flush=True)
            upload_file_chunked(colab_exe, args.session, delta_tar, "content/sf_delta.tar.gz")

            if args.mode != "vqa_only":
                snap_tar = stage_dir / "sf_world_snap.tar.gz"
                snap_meta = build_world_snapshot_tarball(snap_tar)
                if snap_meta["present"]:
                    chk_snap = run_colab_cli(
                        colab_exe,
                        [
                            "ls",
                            "-s",
                            args.session,
                            f"content/sf_ws/packs/2026_Starfall_Bastion/tests_e2e/_world_snapshot_cache/{snap_meta['fingerprint']}/world",
                        ],
                        timeout_sec=20.0,
                        check=False,
                    )
                    if chk_snap.returncode != 0 or "level.dat" not in (chk_snap.stdout or ""):
                        print(
                            f"[COLAB-QA] Uploading pre-seeded world snapshot {snap_meta['fingerprint']} ({snap_meta['size_mb']} MB) ...",
                            flush=True,
                        )
                        upload_file_chunked(colab_exe, args.session, snap_tar, "content/sf_world_snap.tar.gz")
                    else:
                        print(f"[COLAB-QA] Reusing cached world snapshot {snap_meta['fingerprint']} on Colab VM.", flush=True)

            if run_vqa:
                shots_tar = stage_dir / "sf_shots.tar"
                shots_meta = build_screenshots_tarball(shots_tar)
                if shots_meta["shot_count"] > 0:
                    chk_shots = run_colab_cli(
                        colab_exe,
                        ["ls", "-s", args.session, "content/sf_ws/packs/2026_Starfall_Bastion/tests_e2e/artifacts/screenshots"],
                        timeout_sec=20.0,
                        check=False,
                    )
                    marker_name = str(shots_meta["marker_name"])
                    if chk_shots.returncode != 0 or marker_name not in (chk_shots.stdout or ""):
                        print(
                            f"[COLAB-QA] Uploading {shots_meta['shot_count']} VQA screenshots ({shots_meta['size_mb']} MB, sha={shots_meta['shots_sha256'][:12]}) ...",
                            flush=True,
                        )
                        upload_file_chunked(colab_exe, args.session, shots_tar, "content/sf_shots.tar")
                    else:
                        print(f"[COLAB-QA] Reusing verified VQA screenshots on Colab VM (sha={shots_meta['shots_sha256'][:12]}).", flush=True)

            job_cfg = {
                "mode": args.mode,
                "workers": max(1, int(args.workers)),
                "vlm_model": args.vlm_model,
                "vlm_concurrency": max(1, int(args.vlm_concurrency)),
                "run_vqa": run_vqa,
                "probes": args.probes,
                "cases": args.cases,
                "gui_only_cases": sorted(set(GUI_CLIENT_ONLY_CASES) | {"T2-H5", "S5"}),
                "preverified_ci_hash": fp_stamps["source_tree_sha256"],
            }
            cfg_file = stage_dir / "sf_job_config.json"
            write_json_utf8(cfg_file, job_cfg)
            upload_file_chunked(colab_exe, args.session, cfg_file, "content/sf_job_config.json")

            driver_file = stage_dir / "sf_remote_driver.py"
            write_text_utf8(driver_file, REMOTE_WORKER_DRIVER_PY)

            rc_exec = run_colab_cli(
                colab_exe,
                ["exec", "-s", args.session, "--timeout", "900", "-f", str(driver_file)],
                timeout_sec=3600.0,
                stream_output=True,
                check=False,
            )

            # Fallback upload if any single CDN mod jar returned 403 on cloud
            if rc_exec.returncode == 42:
                miss_local = stage_dir / "sf_missing_mods.json"
                run_colab_cli(
                    colab_exe,
                    ["download", "-s", args.session, "content/sf_missing_mods.json", str(miss_local)],
                    timeout_sec=60.0,
                )
                missing_jars = read_json_utf8(miss_local)
                for fn in missing_jars:
                    src_jar = SOURCE_SERVER_DIR / "mods" / str(fn)
                    if is_file(src_jar):
                        print(f"[COLAB-QA] Uploading fallback mod jar {fn} ...", flush=True)
                        upload_file_chunked(
                            colab_exe,
                            args.session,
                            src_jar,
                            f"content/sf_ws/packs/2026_Starfall_Bastion/03_instance/server/mods/{fn}",
                        )
                rc_exec = run_colab_cli(
                    colab_exe,
                    ["exec", "-s", args.session, "--timeout", "900", "-f", str(driver_file)],
                    timeout_sec=3600.0,
                    stream_output=True,
                    check=False,
                )

            ensure_dir(ARTIFACTS_DIR)
            dl_combined = stage_dir / "colab_combined_result.json"
            dl_proc = run_colab_cli(
                colab_exe,
                ["download", "-s", args.session, "content/sf_ws/reports/colab_combined_result.json", str(dl_combined)],
                timeout_sec=90.0,
                check=False,
            )
            if dl_proc.returncode == 0 and is_file(dl_combined):
                remote_payload = read_json_utf8(dl_combined)

            if run_vqa:
                dl_vqa = run_colab_cli(
                    colab_exe,
                    ["download", "-s", args.session, "content/sf_ws/reports/visual_qa_report.json", str(VISUAL_QA_REPORT_PATH)],
                    timeout_sec=90.0,
                    check=False,
                )
                if dl_vqa.returncode == 0 and is_file(VISUAL_QA_REPORT_PATH):
                    vqa_obj = read_json_utf8(VISUAL_QA_REPORT_PATH)
                    vqa_obj["build_fingerprint"] = fp_stamps["build_fingerprint"]
                    vqa_obj["source_tree_sha256"] = fp_stamps["source_tree_sha256"]
                    write_json_utf8(VISUAL_QA_REPORT_PATH, vqa_obj)

            if args.mode == "parallel_e2e":
                hot_dst = ARTIFACTS_DIR / "hot_update_report.json"
                dl_hot = run_colab_cli(
                    colab_exe,
                    ["download", "-s", args.session, "content/sf_ws/reports/hot_update_report.json", str(hot_dst)],
                    timeout_sec=90.0,
                    check=False,
                )
                if dl_hot.returncode == 0 and is_file(hot_dst):
                    hot_obj = read_json_utf8(hot_dst)
                    hot_obj["build_fingerprint"] = fp_stamps["build_fingerprint"]
                    hot_obj["source_tree_sha256"] = fp_stamps["source_tree_sha256"]
                    write_json_utf8(hot_dst, hot_obj)
    finally:
        if args.keep_warm:
            print(f"[COLAB-QA] Keeping session '{args.session}' warm (--keep-warm). Remember to run `--stop-only` when finished!", flush=True)
        else:
            print(f"[COLAB-QA] Stopping Colab session '{args.session}' to preserve Compute Units...", flush=True)
            stopped_cleanly = stop_colab_session(colab_exe, args.session)

    cu_after = query_compute_units(colab_exe)
    d_verify = verify_d_server_untouched(d_before)
    cu_spent: float | None = None
    if cu_before.get("balance_cu") is not None and cu_after.get("balance_cu") is not None:
        cu_spent = round(max(0.0, float(cu_before["balance_cu"]) - float(cu_after["balance_cu"])), 4)

    final_ok = bool(remote_payload.get("ok")) and bool(d_verify["ok"])
    final_report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "ok": final_ok,
        "mode": args.mode,
        "session": session_info,
        "kept_warm": bool(args.keep_warm),
        "stopped_cleanly": stopped_cleanly,
        "total_wall_sec": round(time.time() - t0, 2),
        "compute_units": {
            "before": cu_before.get("balance_cu"),
            "after": cu_after.get("balance_cu"),
            "spent": cu_spent,
        },
        "d_server_integrity": d_verify,
        "remote": remote_payload,
    }
    write_json_utf8(COLAB_REPORT_PATH, final_report)

    if args.seed_remaining_report and remote_payload.get("results"):
        seeded = {
            "generated_at": final_report["generated_at"],
            "mode": "colab_headless_seed",
            "build_fingerprint": fp_stamps["build_fingerprint"],
            "source_tree_sha256": fp_stamps["source_tree_sha256"],
            "total_elapsed_sec": final_report["total_wall_sec"],
            "report_path": str(E2E_REPORT_PATH),
            "static_gate": static_res,
            "d_server_integrity": d_verify,
            "summary": {
                "ok": final_ok,
                "baseline_policy": "fail",
                "total": remote_payload.get("total_cases_executed", 0),
                "counts": remote_payload.get("counts", {}),
            },
            "results": remote_payload.get("results", []),
        }
        write_json_utf8(E2E_REPORT_PATH, seeded)

    print(
        f"\n[COLAB-SUMMARY] ok={final_ok} mode={args.mode} wall={final_report['total_wall_sec']}s "
        f"CU_spent={cu_spent} (remaining={cu_after.get('balance_cu')}) "
        f"counts={remote_payload.get('counts')} vqa={remote_payload.get('vqa', {}).get('ok') if remote_payload.get('vqa') else 'skipped'} "
        f"d_server_ok={d_verify['ok']}"
    )
    return 0 if final_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
