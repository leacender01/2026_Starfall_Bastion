"""Shared low-level utilities and guardrails for MC Modpack Factory."""

from __future__ import annotations

from collections import deque
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import threading
import time
from typing import Any, Iterable, Optional, Sequence, Union

try:
    import winreg  # type: ignore[import-not-found]
except ImportError:
    winreg = None  # type: ignore[assignment]


ENGINE_DIR: Path = Path(__file__).resolve().parent
PACK_ROOT: Path = ENGINE_DIR.parent
FACTORY_ROOT: Path = PACK_ROOT.parent.parent if PACK_ROOT.parent.name == "packs" else PACK_ROOT
PACKS_DIR: Path = PACK_ROOT.parent
MANAGED_JAVA_PIDS_FILE: Path = ENGINE_DIR / ".managed_java_pids.json"


def resolve_pack_dir(pack_name: str = "") -> Path:
    """Resolve pack directory cleanly in both standalone repo and multi-pack factory layouts."""
    if os.path.isfile(win_long_path(PACK_ROOT / "00_pack_charter.json")):
        if not pack_name or pack_name in (PACK_ROOT.name, "2026_Starfall_Bastion"):
            return PACK_ROOT
    return (PACKS_DIR / pack_name) if pack_name else PACK_ROOT

_CREATE_NO_WINDOW: int = getattr(subprocess, "CREATE_NO_WINDOW", 0)
_PID_LOCK = threading.Lock()


def win_long_path(path: Union[str, os.PathLike[str]]) -> str:
    """Return a Windows extended-length path (\\\\?\\...) when running on Windows."""
    raw = os.fspath(path)
    if os.name != "nt":
        return raw
    if raw.startswith("\\\\?\\") or raw.startswith("\\\\.\\"):
        return raw
    abs_path = os.path.abspath(raw)
    if abs_path.startswith("\\\\"):
        return "\\\\?\\UNC\\" + abs_path[2:]
    return "\\\\?\\" + abs_path


def _path_exists(path: Union[str, os.PathLike[str]]) -> bool:
    """Check path existence with Windows long-path protection."""
    return os.path.exists(win_long_path(path))


def ensure_dir(path: Union[str, os.PathLike[str]]) -> Path:
    """Ensure a directory exists using Windows long-path protection."""
    os.makedirs(win_long_path(path), exist_ok=True)
    return Path(os.path.abspath(os.fspath(path)))


def read_utf8(path: Union[str, os.PathLike[str]]) -> str:
    """Read a text file strictly in UTF-8 with Windows long-path protection."""
    with open(win_long_path(path), "r", encoding="utf-8") as fh:
        return fh.read()


def write_utf8(
    path: Union[str, os.PathLike[str]],
    content: str,
    newline: str = "\n",
) -> Path:
    """Write a text file strictly in UTF-8 with Windows long-path protection."""
    abs_target = os.path.abspath(os.fspath(path))
    parent = os.path.dirname(abs_target)
    if parent:
        ensure_dir(parent)
    with open(win_long_path(abs_target), "w", encoding="utf-8", newline=newline) as fh:
        fh.write(content)
    return Path(abs_target)


def read_json_utf8(path: Union[str, os.PathLike[str]]) -> Any:
    """Read and parse a UTF-8 JSON file."""
    return json.loads(read_utf8(path))


def write_json_utf8(
    path: Union[str, os.PathLike[str]],
    data: Any,
    indent: int = 2,
) -> Path:
    """Serialize data as UTF-8 JSON (preserve non-ASCII characters) with trailing newline."""
    payload = json.dumps(data, ensure_ascii=False, indent=indent) + "\n"
    return write_utf8(path, payload)


def load_charter_and_verify_lock(pack_dir: Union[str, os.PathLike[str]]) -> dict[str, Any]:
    """Load 00_pack_charter.json and enforce Stage 0 human sign-off lock."""
    charter_path = Path(os.path.abspath(os.fspath(pack_dir))) / "00_pack_charter.json"
    if not _path_exists(charter_path):
        raise FileNotFoundError(f"Pack charter not found: {charter_path}")
    charter = read_json_utf8(charter_path)
    if not isinstance(charter, dict):
        raise ValueError(f"Invalid charter format in {charter_path}")
    if charter.get("charter_locked") is not True:
        raise PermissionError(
            f"Stage 0 charter lock is NOT enabled in {charter_path}. "
            "Human review must set 'charter_locked' to true before running engine tools."
        )
    return charter


def _parse_java_major_version(version_output: str) -> tuple[Optional[int], str]:
    """Parse major Java version and first version line from `java -version` output."""
    lines = [ln.strip() for ln in version_output.splitlines() if ln.strip()]
    raw_line = lines[0] if lines else ""
    match = re.search(r'version\s+"([^"]+)"', version_output)
    if not match:
        match = re.search(r"\b(\d+(?:\.\d+)*)\b", raw_line)
    if not match:
        return None, raw_line
    ver_str = match.group(1)
    parts = re.split(r"[._+-]", ver_str)
    if not parts or not parts[0].isdigit():
        return None, raw_line
    first = int(parts[0])
    if first == 1 and len(parts) > 1 and parts[1].isdigit():
        return int(parts[1]), raw_line
    return first, raw_line


def _probe_java_executable(java_exe: str) -> Optional[dict[str, Any]]:
    """Invoke `java -version` safely to extract major version metadata."""
    try:
        proc = subprocess.run(
            [java_exe, "-version"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=5,
            creationflags=_CREATE_NO_WINDOW,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    combined = "\n".join(part for part in (proc.stderr, proc.stdout) if part)
    major, raw_line = _parse_java_major_version(combined)
    if major is None:
        return None
    return {
        "major": major,
        "raw_version": raw_line,
        "path": java_exe,
    }


def _collect_registry_java_homes() -> list[str]:
    """Collect JavaHome paths from standard Windows Registry keys."""
    if winreg is None:
        return []
    reg_paths = (
        r"SOFTWARE\JavaSoft\JDK",
        r"SOFTWARE\JavaSoft\Java Development Kit",
        r"SOFTWARE\JavaSoft\JRE",
        r"SOFTWARE\Eclipse Adoptium\JDK",
        r"SOFTWARE\AdoptOpenJDK\JDK",
        r"SOFTWARE\Azul Systems\Zulu",
        r"SOFTWARE\Microsoft\JDK",
        r"SOFTWARE\BellSoft\Liberica",
        r"SOFTWARE\Amazon\Corretto",
    )
    homes: list[str] = []
    for subkey in reg_paths:
        for hive in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
            try:
                with winreg.OpenKey(hive, subkey) as key:
                    idx = 0
                    while True:
                        try:
                            child_name = winreg.EnumKey(key, idx)
                            idx += 1
                        except OSError:
                            break
                        try:
                            with winreg.OpenKey(key, child_name) as child:
                                for value_name in ("JavaHome", "Path", "InstallationPath"):
                                    try:
                                        val, _ = winreg.QueryValueEx(child, value_name)
                                        if isinstance(val, str) and val.strip():
                                            homes.append(val.strip())
                                    except OSError:
                                        pass
                        except OSError:
                            pass
            except OSError:
                continue
    return homes


def _find_java_exes_under(root_dir: str, max_depth: int = 4) -> list[str]:
    """Walk up to `max_depth` levels under `root_dir` to locate `java.exe`."""
    results: list[str] = []
    if not _path_exists(root_dir):
        return results
    base_depth = os.path.abspath(root_dir).rstrip("\\/").count(os.sep)
    try:
        for dirpath, dirnames, filenames in os.walk(root_dir):
            cur_depth = os.path.abspath(dirpath).rstrip("\\/").count(os.sep) - base_depth
            if cur_depth >= max_depth:
                dirnames[:] = []
            for fname in filenames:
                if fname.lower() == "java.exe":
                    results.append(os.path.join(dirpath, fname))
    except OSError:
        pass
    return results


def _select_preferred_java(candidates: list[dict[str, Any]], target_major: int) -> Optional[str]:
    """Select the best matching java.exe for `target_major` (prefer full JDK over JRE)."""
    matching = [item for item in candidates if item.get("major") == target_major]
    if not matching:
        return None

    def _score(item: dict[str, Any]) -> tuple[int, int, str]:
        p = str(item["path"])
        parent_bin = os.path.dirname(p)
        has_javac = 1 if _path_exists(os.path.join(parent_bin, "javac.exe")) else 0
        is_runtime = 1 if ("runtime" in p.lower() or "jre" in p.lower()) else 0
        return (has_javac, -is_runtime, -len(p))

    matching.sort(key=_score, reverse=True)
    return str(matching[0]["path"])


def scan_local_java_paths() -> dict[str, Any]:
    """Scan local Windows environment for installed JDK/JRE 17 and 21 paths."""
    candidate_exes: list[str] = []

    java_home = os.environ.get("JAVA_HOME", "").strip()
    if java_home:
        candidate_exes.append(os.path.join(java_home, "bin", "java.exe"))

    which_java = shutil.which("java")
    if which_java:
        candidate_exes.append(which_java)

    for reg_home in _collect_registry_java_homes():
        candidate_exes.append(os.path.join(reg_home, "bin", "java.exe"))
        candidate_exes.extend(_find_java_exes_under(reg_home, max_depth=3))

    userprofile = os.environ.get("USERPROFILE", "")
    localappdata = os.environ.get("LOCALAPPDATA", "")
    appdata = os.environ.get("APPDATA", "")
    search_roots = [
        r"C:\Program Files\Java",
        r"C:\Program Files\Eclipse Adoptium",
        r"C:\Program Files\AdoptOpenJDK",
        r"C:\Program Files\Microsoft",
        r"C:\Program Files\Zulu",
        r"C:\Program Files\Amazon Corretto",
        r"C:\Program Files\BellSoft",
        r"C:\Program Files\Semeru",
        r"C:\Program Files (x86)\Java",
        r"C:\Program Files (x86)\Minecraft Launcher\runtime",
        r"C:\XboxGames\Minecraft Launcher",
        os.path.join(userprofile, ".jdks") if userprofile else "",
        os.path.join(userprofile, "scoop", "apps") if userprofile else "",
        os.path.join(userprofile, "curseforge", "minecraft", "Install", "runtime") if userprofile else "",
        os.path.join(localappdata, "Programs") if localappdata else "",
        os.path.join(
            localappdata,
            "Packages",
            "Microsoft.4297127D64EC6_8wekyb3d8bbwe",
            "LocalCache",
            "Local",
            "runtime",
        )
        if localappdata
        else "",
        os.path.join(appdata, ".minecraft", "runtime") if appdata else "",
        os.path.join(appdata, "PrismLauncher", "java") if appdata else "",
        os.path.join(appdata, "ModrinthApp", "meta", "java_versions") if appdata else "",
        os.path.join(localappdata, "ModrinthApp", "meta", "java_versions") if localappdata else "",
    ]
    for root_dir in search_roots:
        if root_dir:
            candidate_exes.extend(_find_java_exes_under(root_dir, max_depth=5))

    seen: set[str] = set()
    unique_exes: list[str] = []
    for exe in candidate_exes:
        if not exe:
            continue
        norm = os.path.abspath(exe)
        key = norm.lower()
        if key not in seen and _path_exists(norm):
            seen.add(key)
            unique_exes.append(norm)

    detected_all: list[dict[str, Any]] = []
    for exe in unique_exes:
        info = _probe_java_executable(exe)
        if info is not None:
            detected_all.append(info)

    jdk_17 = _select_preferred_java(detected_all, 17)
    jdk_21 = _select_preferred_java(detected_all, 21)

    notes: list[str] = []
    if jdk_17 is None:
        notes.append("JDK 17 not found; please install Eclipse Temurin 17 and re-scan.")
    if jdk_21 is None:
        notes.append("JDK 21 not found; please install Eclipse Temurin 21 and re-scan.")

    return {
        "jdk_17": jdk_17,
        "jdk_21": jdk_21,
        "detected_all": detected_all,
        "mc_version_mapping": {
            "1.18.x": "jdk_17",
            "1.19.x": "jdk_17",
            "1.20.0-1.20.4": "jdk_17",
            "1.20.5+": "jdk_21",
            "1.21.x": "jdk_21",
        },
        "scanned_at": datetime.now(timezone.utc).isoformat(),
        "notes": notes,
    }


def _load_managed_java_pids() -> set[int]:
    """Load tracked Java PIDs owned by MC Modpack Factory."""
    with _PID_LOCK:
        if not _path_exists(MANAGED_JAVA_PIDS_FILE):
            return set()
        try:
            data = read_json_utf8(MANAGED_JAVA_PIDS_FILE)
        except (OSError, ValueError):
            return set()
        if not isinstance(data, list):
            return set()
        return {int(x) for x in data if isinstance(x, int) or (isinstance(x, str) and x.isdigit())}


def _save_managed_java_pids(pids: Iterable[int]) -> None:
    """Persist tracked Java PIDs owned by MC Modpack Factory."""
    with _PID_LOCK:
        cleaned = sorted({int(p) for p in pids if int(p) > 0})
        write_json_utf8(MANAGED_JAVA_PIDS_FILE, cleaned)


def _register_managed_java_pid(pid: int) -> None:
    pids = _load_managed_java_pids()
    pids.add(int(pid))
    _save_managed_java_pids(pids)


def _unregister_managed_java_pid(pid: int) -> None:
    pids = _load_managed_java_pids()
    if int(pid) in pids:
        pids.discard(int(pid))
        _save_managed_java_pids(pids)


def _list_windows_java_processes() -> list[dict[str, Any]]:
    """Query active java.exe / javaw.exe processes on Windows via CIM."""
    if os.name != "nt":
        return []
    ps_script = (
        "$ErrorActionPreference = 'Continue'; "
        "$procs = Get-CimInstance Win32_Process -Filter \"Name='java.exe' OR Name='javaw.exe'\" "
        "| Select-Object ProcessId,Name,CommandLine,ExecutablePath; "
        "if ($null -eq $procs) { '[]' } else { $procs | ConvertTo-Json -Compress }"
    )
    try:
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_script],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=10,
            creationflags=_CREATE_NO_WINDOW,
        )
    except (OSError, subprocess.SubprocessError):
        return []
    raw = proc.stdout.strip()
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
    except ValueError:
        return []
    if isinstance(parsed, dict):
        return [parsed]
    if isinstance(parsed, list):
        return [item for item in parsed if isinstance(item, dict)]
    return []


def kill_project_java(
    project_root: Optional[Union[str, os.PathLike[str]]] = None,
    extra_pids: Optional[Iterable[int]] = None,
    wait_seconds: float = 0.0,
) -> list[int]:
    """Terminate only Java processes spawned by or scoped to this project.

    Never kills unrelated Java processes belonging to other tools or games.
    """
    if os.name != "nt":
        return []

    root_abs = os.path.abspath(os.fspath(project_root or FACTORY_ROOT))
    root_variants = {
        root_abs.lower(),
        root_abs.replace("\\", "/").lower(),
    }
    tracked_pids = _load_managed_java_pids()
    if extra_pids:
        tracked_pids.update(int(p) for p in extra_pids if int(p) > 0)

    active_java = _list_windows_java_processes()
    active_pids: set[int] = set()
    to_kill: list[int] = []

    for proc in active_java:
        pid_val = proc.get("ProcessId")
        if pid_val is None:
            continue
        try:
            pid = int(pid_val)
        except (TypeError, ValueError):
            continue
        active_pids.add(pid)
        cmdline = str(proc.get("CommandLine") or "").lower()
        is_tracked = pid in tracked_pids
        has_marker = "-dmc.factory.managed=1" in cmdline
        has_root = any(variant in cmdline for variant in root_variants)
        if is_tracked or has_marker or has_root:
            to_kill.append(pid)

    killed: list[int] = []
    for pid in sorted(set(to_kill)):
        try:
            res = subprocess.run(
                ["taskkill", "/PID", str(pid), "/T", "/F"],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=10,
                creationflags=_CREATE_NO_WINDOW,
            )
            if res.returncode == 0:
                killed.append(pid)
        except (OSError, subprocess.SubprocessError):
            pass

    remaining_tracked = (tracked_pids & active_pids) - set(killed)
    _save_managed_java_pids(remaining_tracked)

    if wait_seconds > 0:
        time.sleep(wait_seconds)
    return killed


def _kill_process_tree(proc: subprocess.Popen[str]) -> None:
    """Forcefully terminate a subprocess and any child processes."""
    if os.name == "nt":
        try:
            subprocess.run(
                ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=10,
                creationflags=_CREATE_NO_WINDOW,
            )
        except (OSError, subprocess.SubprocessError):
            pass
    try:
        if proc.poll() is None:
            proc.kill()
    except OSError:
        pass


def run_with_watchdog(
    cmd: Sequence[str],
    *,
    cwd: Optional[Union[str, os.PathLike[str]]] = None,
    timeout_sec: float = 300.0,
    max_retries: int = 1,
    retry_backoff_sec: float = 2.0,
    env: Optional[dict[str, str]] = None,
    success_pattern: Optional[str] = None,
    kill_java_on_timeout: bool = False,
    project_root: Optional[Union[str, os.PathLike[str]]] = None,
    log_tail_lines: int = 50,
) -> dict[str, Any]:
    """Run a command with UTF-8 log capture, timeout watchdog, and retry support."""
    if not cmd:
        raise ValueError("cmd must be a non-empty sequence of arguments")
    if max_retries < 1:
        raise ValueError("max_retries must be >= 1")

    effective_root = os.path.abspath(os.fspath(project_root or FACTORY_ROOT))
    effective_cwd = os.path.abspath(os.fspath(cwd)) if cwd is not None else None
    merged_env = os.environ.copy()
    if env:
        merged_env.update(env)
    merged_env["MC_FACTORY_MANAGED"] = "1"
    merged_env["MC_FACTORY_ROOT"] = effective_root
    merged_env.setdefault("PYTHONUTF8", "1")
    merged_env.setdefault("PYTHONIOENCODING", "utf-8")

    pattern_re = re.compile(success_pattern) if success_pattern else None
    exe_name = os.path.basename(cmd[0]).lower()
    is_java_cmd = exe_name in {"java", "java.exe", "javaw", "javaw.exe"}

    last_result: dict[str, Any] = {
        "ok": False,
        "returncode": None,
        "timed_out": False,
        "attempts": 0,
        "matched_success": False,
        "tail": [],
        "output": "",
    }

    for attempt in range(1, max_retries + 1):
        tail_buf: deque[str] = deque(maxlen=max(1, log_tail_lines))
        all_lines: list[str] = []
        matched_event = threading.Event()
        timed_out = False
        returncode: Optional[int] = None
        proc: Optional[subprocess.Popen[str]] = None

        try:
            proc = subprocess.Popen(
                list(cmd),
                cwd=effective_cwd,
                env=merged_env,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                encoding="utf-8",
                errors="replace",
                bufsize=1,
                creationflags=_CREATE_NO_WINDOW,
            )
            if is_java_cmd:
                _register_managed_java_pid(proc.pid)

            def _reader() -> None:
                assert proc is not None
                if proc.stdout is None:
                    return
                for raw_line in proc.stdout:
                    line = raw_line.rstrip("\r\n")
                    all_lines.append(line)
                    tail_buf.append(line)
                    if pattern_re is not None and pattern_re.search(line):
                        matched_event.set()

            reader_thread = threading.Thread(target=_reader, daemon=True)
            reader_thread.start()

            try:
                returncode = proc.wait(timeout=timeout_sec)
            except subprocess.TimeoutExpired:
                timed_out = True
                _kill_process_tree(proc)
                if kill_java_on_timeout:
                    kill_project_java(project_root=effective_root, extra_pids=[proc.pid])
                try:
                    returncode = proc.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    returncode = -1
            finally:
                reader_thread.join(timeout=2.0)
                if proc.stdout is not None:
                    try:
                        proc.stdout.close()
                    except OSError:
                        pass
        finally:
            if proc is not None and is_java_cmd:
                _unregister_managed_java_pid(proc.pid)

        matched_success = matched_event.is_set() if pattern_re is not None else True
        ok = (not timed_out) and (returncode == 0) and matched_success
        last_result = {
            "ok": ok,
            "returncode": returncode,
            "timed_out": timed_out,
            "attempts": attempt,
            "matched_success": matched_success,
            "tail": list(tail_buf),
            "output": "\n".join(all_lines),
        }
        if ok:
            return last_result
        if attempt < max_retries and retry_backoff_sec > 0:
            time.sleep(retry_backoff_sec * attempt)

    return last_result


def configure_utf8_stdio() -> None:
    """Reconfigure stdout/stderr to UTF-8 to avoid Windows CP950 encoding errors."""
    for stream in (sys.stdout, sys.stderr):
        reconf = getattr(stream, "reconfigure", None)
        if callable(reconf):
            reconf(encoding="utf-8", errors="replace")


def load_env_keys() -> dict[str, str]:
    """Load API keys from _engine/.env (fallback to environment variables)."""
    env_path = ENGINE_DIR / ".env"
    values: dict[str, str] = {}
    if _path_exists(env_path):
        try:
            from dotenv import dotenv_values
            raw_vals = dotenv_values(win_long_path(env_path))
            for k, v in raw_vals.items():
                if v is not None:
                    values[str(k)] = str(v)
        except ImportError:
            for line in read_utf8(env_path).splitlines():
                stripped = line.strip()
                if not stripped or stripped.startswith("#") or "=" not in stripped:
                    continue
                k, v = stripped.split("=", 1)
                v = v.strip()
                if (v.startswith("'") and v.endswith("'")) or (v.startswith('"') and v.endswith('"')):
                    v = v[1:-1]
                values[k.strip()] = v
    return {
        "CURSEFORGE_API_KEY": values.get("CURSEFORGE_API_KEY") or os.environ.get("CURSEFORGE_API_KEY", ""),
        "MODRINTH_TOKEN": values.get("MODRINTH_TOKEN") or os.environ.get("MODRINTH_TOKEN", ""),
    }


def _parse_mc_version_tuple(mc_version: str) -> tuple[int, int, int]:
    """Parse MC version string like '1.20.1' or '1.21' into a 3-int tuple."""
    nums = [int(x) for x in re.findall(r"\d+", mc_version)[:3]]
    while len(nums) < 3:
        nums.append(0)
    return (nums[0], nums[1], nums[2])


def get_java_for_mc_version(mc_version: str) -> str:
    """Resolve the matching JDK 17 or JDK 21 java.exe path from _engine/java_paths.json."""
    java_paths_file = ENGINE_DIR / "java_paths.json"
    if not _path_exists(java_paths_file):
        raise FileNotFoundError(f"Missing {java_paths_file}; run utils.py to scan Java installations.")
    data = read_json_utf8(java_paths_file)
    ver_tuple = _parse_mc_version_tuple(mc_version)
    key = "jdk_21" if ver_tuple >= (1, 20, 5) else "jdk_17"
    java_exe = data.get(key)
    if not java_exe or not _path_exists(str(java_exe)):
        raise FileNotFoundError(
            f"Required {key} for MC {mc_version} is not configured or missing at '{java_exe}'."
        )
    return str(java_exe)


def get_jvm_flags(role: str) -> list[str]:
    """Return Guardrail #17 JVM memory & GC flags for 'server' or 'client'."""
    norm = role.strip().lower()
    if norm == "server":
        return ["-Xms6G", "-Xmx8G", "-XX:+UseG1GC", "-Dmc.factory.managed=1"]
    if norm == "client":
        return ["-Xms8G", "-Xmx10G", "-XX:+UseG1GC", "-Dmc.factory.managed=1"]
    raise ValueError(f"Unknown JVM role '{role}'; expected 'server' or 'client'.")


def hash_file(path: Union[str, os.PathLike[str]], algo: str = "sha256") -> str:
    """Compute hex digest of a file using Windows long-path protection."""
    h = hashlib.new(algo.lower())
    with open(win_long_path(path), "rb") as fh:
        while True:
            chunk = fh.read(1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def copy_file_long(
    src: Union[str, os.PathLike[str]],
    dst: Union[str, os.PathLike[str]],
) -> Path:
    """Copy a file with Windows long-path protection, skipping redundant writes when bytes match."""
    abs_dst = os.path.abspath(os.fspath(dst))
    lp_src = win_long_path(src)
    lp_dst = win_long_path(abs_dst)
    if os.path.isfile(lp_dst):
        try:
            st_s = os.stat(lp_src)
            st_d = os.stat(lp_dst)
            if st_s.st_size == st_d.st_size:
                if st_s.st_mtime_ns == st_d.st_mtime_ns:
                    return Path(abs_dst)
                if st_s.st_size <= 4 * 1024 * 1024:
                    with open(lp_src, "rb") as fs, open(lp_dst, "rb") as fd:
                        if fs.read() == fd.read():
                            return Path(abs_dst)
        except OSError:
            pass
    parent = os.path.dirname(abs_dst)
    if parent:
        ensure_dir(parent)
    shutil.copy2(lp_src, lp_dst)
    return Path(abs_dst)


def load_checkpoint(path: Union[str, os.PathLike[str]]) -> dict[str, Any]:
    """Load a UTF-8 JSON checkpoint dictionary, returning {} if absent."""
    if not _path_exists(path):
        return {}
    try:
        data = read_json_utf8(path)
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def save_checkpoint(path: Union[str, os.PathLike[str]], data: dict[str, Any]) -> Path:
    """Persist a UTF-8 JSON checkpoint dictionary."""
    return write_json_utf8(path, data)


def request_with_retry(
    method: str,
    url: str,
    *,
    headers: Optional[dict[str, str]] = None,
    params: Optional[dict[str, Any]] = None,
    json_body: Any = None,
    stream: bool = False,
    timeout: float = 30.0,
    max_retries: int = 4,
    backoff_sec: float = 2.0,
) -> Any:
    """Execute an HTTP request with 429 Retry-After and transient error backoff."""
    import requests

    last_exc: Optional[Exception] = None
    for attempt in range(1, max(1, max_retries) + 1):
        try:
            resp = requests.request(
                method=method.upper(),
                url=url,
                headers=headers,
                params=params,
                json=json_body,
                stream=stream,
                timeout=timeout,
            )
            if resp.status_code == 429 or 500 <= resp.status_code < 600:
                if attempt >= max_retries:
                    resp.raise_for_status()
                retry_after = resp.headers.get("Retry-After")
                wait_s = backoff_sec * attempt
                if retry_after:
                    try:
                        wait_s = max(wait_s, float(retry_after))
                    except ValueError:
                        pass
                resp.close()
                time.sleep(wait_s)
                continue
            return resp
        except requests.RequestException as exc:
            last_exc = exc
            if attempt >= max_retries:
                raise
            time.sleep(backoff_sec * attempt)
    if last_exc is not None:
        raise last_exc
    raise RuntimeError(f"Request failed unexpectedly for {url}")


def find_node_exe() -> Optional[str]:
    """Locate node.exe on PATH or in user-space %LOCALAPPDATA%\\Programs\\nodejs."""
    found = shutil.which("node")
    if found and _path_exists(found):
        return os.path.abspath(found)
    localappdata = os.environ.get("LOCALAPPDATA", "")
    candidates = [
        os.path.join(localappdata, "Programs", "nodejs", "node.exe") if localappdata else "",
        r"C:\Program Files\nodejs\node.exe",
    ]
    for cand in candidates:
        if cand and _path_exists(cand):
            return os.path.abspath(cand)
    return None


def find_prism_exe() -> Optional[str]:
    """Locate prismlauncher.exe on PATH or standard install locations."""
    found = shutil.which("prismlauncher")
    if found and _path_exists(found):
        return os.path.abspath(found)
    localappdata = os.environ.get("LOCALAPPDATA", "")
    candidates = [
        os.path.join(localappdata, "Programs", "PrismLauncher", "prismlauncher.exe")
        if localappdata
        else "",
        r"C:\Program Files\PrismLauncher\prismlauncher.exe",
    ]
    for cand in candidates:
        if cand and _path_exists(cand):
            return os.path.abspath(cand)
    return None


def git_auto_snapshot(
    message: str,
    cwd: Optional[Union[str, os.PathLike[str]]] = None,
) -> bool:
    """Create a Git snapshot commit before blueprint mutations (excluding secrets/binaries)."""
    repo_dir = os.path.abspath(os.fspath(cwd or FACTORY_ROOT))
    if not _path_exists(os.path.join(repo_dir, ".git")):
        return False
    status_proc = subprocess.run(
        ["git", "status", "--porcelain"],
        cwd=repo_dir,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        creationflags=_CREATE_NO_WINDOW,
    )
    if status_proc.returncode != 0 or not status_proc.stdout.strip():
        return False
    add_proc = subprocess.run(
        ["git", "add", "-A"],
        cwd=repo_dir,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        creationflags=_CREATE_NO_WINDOW,
    )
    if add_proc.returncode != 0:
        return False
    commit_proc = subprocess.run(
        ["git", "commit", "-m", message],
        cwd=repo_dir,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        creationflags=_CREATE_NO_WINDOW,
    )
    return commit_proc.returncode == 0


class FailureBreaker:
    """Guardrail #15 3-strike consecutive failure circuit breaker."""

    def __init__(
        self,
        state_file: Optional[Union[str, os.PathLike[str]]] = None,
        max_failures: int = 3,
    ) -> None:
        self.state_file = Path(os.path.abspath(os.fspath(state_file or (ENGINE_DIR / ".failure_breaker.json"))))
        self.max_failures = max(1, int(max_failures))

    def _key(self, pack_name: str, stage: str, error_signature: str) -> str:
        return f"{pack_name}::{stage}::{error_signature}"

    def record_failure(self, pack_name: str, stage: str, error_signature: str) -> int:
        """Increment failure count and raise RuntimeError once max_failures is reached."""
        state = load_checkpoint(self.state_file)
        k = self._key(pack_name, stage, error_signature)
        count = int(state.get(k, 0)) + 1
        state[k] = count
        save_checkpoint(self.state_file, state)
        if count >= self.max_failures:
            raise RuntimeError(
                f"Circuit breaker tripped ({count}/{self.max_failures}) for {k}. "
                "Human intervention required before retrying."
            )
        return count

    def reset(self, pack_name: str, stage: str, error_signature: Optional[str] = None) -> None:
        """Reset failure count(s) after a successful run."""
        state = load_checkpoint(self.state_file)
        if not state:
            return
        if error_signature is not None:
            state.pop(self._key(pack_name, stage, error_signature), None)
        else:
            prefix = f"{pack_name}::{stage}::"
            for key in [k for k in state if k.startswith(prefix)]:
                state.pop(key, None)
        save_checkpoint(self.state_file, state)


_DEFAULT_REMOVED_MOD_NAMESPACES: frozenset[str] = frozenset(
    {
        "structurize",
        "buildinggadgets2",
        "tempad",
        "blockui",
        "domum_ornamentum",
        "sophisticatedbackpacks",
        "sophisticatedcore",
        "ftbultimine",
        "bridgingmod",
        "ftbessentials",
        "ftbquests",
        "ftbchunks",
        "ftbteams",
        "ftblibrary",
        "abandoned_city_buildings",
        "recruits",
        "corpse",
        "lootr",
        "craftingtweaks",
        "polymorph",
        "longerdays",
        "roadweaver",
        "incontrol",
        "hordes",
        "atlaslib",
    }
)


def get_removed_mod_namespaces(pack_dir: Optional[Union[str, os.PathLike[str]]] = None) -> frozenset[str]:
    """Load canonical removed mod namespaces from 00_pack_charter.json (with fallback)."""
    root = Path(os.path.abspath(os.fspath(pack_dir))) if pack_dir is not None else PACK_ROOT
    charter_p = root / "00_pack_charter.json"
    if _path_exists(charter_p):
        try:
            raw = read_json_utf8(charter_p).get("removed_mod_namespaces")
            if isinstance(raw, list) and raw:
                return frozenset(str(x).strip().lower() for x in raw if str(x).strip())
        except Exception:
            pass
    return _DEFAULT_REMOVED_MOD_NAMESPACES


def get_tool_cache_dir(pack_dir: Optional[Union[str, os.PathLike[str]]] = None) -> Path:
    """Return gitignored local tool cache directory under tests_e2e/artifacts/_tool_cache."""
    root = Path(os.path.abspath(os.fspath(pack_dir))) if pack_dir is not None else PACK_ROOT
    return ensure_dir(root / "tests_e2e" / "artifacts" / "_tool_cache")


def _normalized_charter_bytes(charter_path: Path) -> bytes:
    """Return canonical charter bytes with only the release version string masked out."""
    try:
        obj = read_json_utf8(charter_path)
        if isinstance(obj, dict):
            norm = dict(obj)
            norm["version"] = ""
            return json.dumps(norm, sort_keys=True, ensure_ascii=False).encode("utf-8")
    except Exception:
        pass
    with open(win_long_path(charter_path), "rb") as fh:
        return fh.read()


_RUNTIME_TOOL_FILES: frozenset[str] = frozenset(
    {
        "build_pack.py",
        "economy_sim.py",
        "preflight_lint.py",
        "update_classes.py",
        "update_classes.json",
        "update_server.ps1",
    }
)


def compute_source_tree_sha256(pack_dir: Optional[Union[str, os.PathLike[str]]] = None) -> str:
    """Compute deterministic SHA-256 over runtime pack blueprint, core build/update scripts, and E2E suite/probes."""
    root = Path(os.path.abspath(os.fspath(pack_dir))) if pack_dir is not None else PACK_ROOT
    h = hashlib.sha256()

    charter_sf = root / "00_pack_charter.json"
    if _path_exists(charter_sf) and os.path.isfile(win_long_path(charter_sf)):
        h.update(b"F:00_pack_charter.json\n")
        h.update(_normalized_charter_bytes(charter_sf))

    tools_dir = root / "tools"
    for tf_name in sorted(_RUNTIME_TOOL_FILES):
        tf_p = tools_dir / tf_name
        if _path_exists(tf_p) and os.path.isfile(win_long_path(tf_p)):
            h.update(f"F:tools/{tf_name}\n".encode("utf-8"))
            with open(win_long_path(tf_p), "rb") as fh:
                for chunk in iter(lambda: fh.read(65536), b""):
                    h.update(chunk)

    skip_dirs = {
        "__pycache__",
        ".git",
        "node_modules",
        "_build_cls",
        ".cache",
        "artifacts",
        "_world_snapshot_cache",
        "_tmp_server",
        "_tmp_server_s5",
        "_tmp_fast_server",
        "_tmp_hot_server",
    }
    walk_roots = [
        root / "01_blueprint",
        root / "tests_e2e",
    ]
    entries: list[tuple[str, str]] = []
    for wr in walk_roots:
        lp_wr = win_long_path(wr)
        if not os.path.isdir(lp_wr):
            continue
        for cur_root, dirs, files in os.walk(lp_wr):
            dirs[:] = sorted(
                d
                for d in dirs
                if d not in skip_dirs and not d.startswith("_tmp_")
            )
            clean_cur = cur_root[4:] if cur_root.startswith("\\\\?\\") else cur_root
            for fn in sorted(files):
                if fn.endswith((".pyc", ".pyo", ".tmp", ".bak", ".lock")) or fn in (
                    ".managed_java_pids.json",
                    ".failure_breaker.json",
                ):
                    continue
                fp_abs = os.path.join(clean_cur, fn)
                rel_p = os.path.relpath(fp_abs, os.path.abspath(os.fspath(root))).replace("\\", "/")
                entries.append((rel_p, win_long_path(fp_abs)))

    for rel_p, lp_fp in sorted(entries, key=lambda x: x[0]):
        h.update(f"F:{rel_p}\n".encode("utf-8"))
        try:
            with open(lp_fp, "rb") as fh:
                for chunk in iter(lambda: fh.read(65536), b""):
                    h.update(chunk)
        except OSError:
            pass
    return h.hexdigest()


def compute_build_fingerprint_info(pack_dir: Optional[Union[str, os.PathLike[str]]] = None) -> dict[str, Any]:
    """Compute canonical build_fingerprint + source_tree_sha256 for release/E2E report verification."""
    root = Path(os.path.abspath(os.fspath(pack_dir))) if pack_dir is not None else PACK_ROOT
    meta_path = root / "03_instance" / "server" / "config" / "starfall_build_meta.json"
    charter_path = root / "00_pack_charter.json"
    dist_jar = root / "01_blueprint" / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
    srv_jar = root / "03_instance" / "server" / "mods" / "starfall_structurize_bridge-1.0.0.jar"
    meta = read_json_utf8(meta_path) if os.path.isfile(win_long_path(meta_path)) else {}
    charter_sha256 = (
        hashlib.sha256(_normalized_charter_bytes(charter_path)).hexdigest().lower()
        if os.path.isfile(win_long_path(charter_path))
        else ""
    )
    sidecar_jar = dist_jar if os.path.isfile(win_long_path(dist_jar)) else srv_jar
    sidecar_sha1 = hash_file(sidecar_jar, "sha1").lower() if os.path.isfile(win_long_path(sidecar_jar)) else ""
    components = {
        "server_hot_fingerprint": str(meta.get("server_hot_fingerprint") or ""),
        "server_cold_fingerprint": str(meta.get("server_cold_fingerprint") or ""),
        "client_mods_fingerprint": str(meta.get("client_mods_fingerprint") or ""),
        "charter_sha256": charter_sha256,
        "sidecar_sha1": sidecar_sha1,
    }
    digest = hashlib.sha256(json.dumps(components, sort_keys=True).encode("utf-8")).hexdigest()
    return {
        "build_fingerprint": digest,
        "source_tree_sha256": compute_source_tree_sha256(root),
        "components": components,
    }


if __name__ == "__main__":
    print(json.dumps(scan_local_java_paths(), ensure_ascii=False, indent=2))
