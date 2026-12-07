"""Process safety, D:\\server protection, Guardrail #19, win_long_path, and AST static gate."""

from __future__ import annotations

import ast
import builtins
import hashlib
import json
import os
from pathlib import Path
import py_compile
import re
import shutil
import signal
import socket
import subprocess
import time
from typing import Any, Iterable, Sequence, Union

from config import (
    GUARDRAIL_19_WAIT_SEC,
    PROTECTED_LIVE_SERVER_DIR,
    PROTECTED_PIDS,
    TEST_JVM_MARKER,
    TESTS_E2E_DIR,
)

_CREATE_NO_WINDOW: int = getattr(subprocess, "CREATE_NO_WINDOW", 0)

_BUILTIN_NAMES: set[str] = set(dir(builtins)) | {
    "__file__",
    "__name__",
    "__doc__",
    "__package__",
    "__spec__",
    "__annotations__",
}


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


def path_exists(path: Union[str, os.PathLike[str]]) -> bool:
    return os.path.exists(win_long_path(path))


def is_file(path: Union[str, os.PathLike[str]]) -> bool:
    return os.path.isfile(win_long_path(path))


def is_dir(path: Union[str, os.PathLike[str]]) -> bool:
    return os.path.isdir(win_long_path(path))


def ensure_dir(path: Union[str, os.PathLike[str]]) -> Path:
    abs_path = os.path.abspath(os.fspath(path))
    os.makedirs(win_long_path(abs_path), exist_ok=True)
    return Path(abs_path)


def read_text_utf8(path: Union[str, os.PathLike[str]]) -> str:
    with open(win_long_path(path), "r", encoding="utf-8") as fh:
        return fh.read()


def write_text_utf8(path: Union[str, os.PathLike[str]], content: str, newline: str = "\n") -> Path:
    abs_path = os.path.abspath(os.fspath(path))
    parent = os.path.dirname(abs_path)
    if parent:
        ensure_dir(parent)
    with open(win_long_path(abs_path), "w", encoding="utf-8", newline=newline) as fh:
        fh.write(content)
    return Path(abs_path)


def read_json_utf8(path: Union[str, os.PathLike[str]]) -> Any:
    return json.loads(read_text_utf8(path))


def write_json_utf8(path: Union[str, os.PathLike[str]], data: Any, indent: int = 2) -> Path:
    payload = json.dumps(data, ensure_ascii=False, indent=indent) + "\n"
    return write_text_utf8(path, payload)


def copy_file_long(src: Union[str, os.PathLike[str]], dst: Union[str, os.PathLike[str]]) -> Path:
    assert_not_protected_target(dst)
    abs_dst = os.path.abspath(os.fspath(dst))
    parent = os.path.dirname(abs_dst)
    if parent:
        ensure_dir(parent)
    shutil.copy2(win_long_path(src), win_long_path(abs_dst))
    return Path(abs_dst)


def is_link_or_junction(path: Union[str, os.PathLike[str]]) -> bool:
    lp = win_long_path(path)
    is_junc = getattr(os.path, "isjunction", None)
    return bool(os.path.islink(lp) or (callable(is_junc) and is_junc(lp)))


def _unlink_link_or_junction(lp: str) -> None:
    if os.name == "nt":
        os.rmdir(lp)
    else:
        os.unlink(lp)


def rmtree_long(path: Union[str, os.PathLike[str]]) -> None:
    assert_not_protected_target(path)
    lp = win_long_path(path)
    if not os.path.lexists(lp):
        return
    if is_link_or_junction(lp):
        _unlink_link_or_junction(lp)
        return
    # Remove NTFS directory junctions / POSIX symlinks safely without descending into link targets
    for root, dirs, _files in os.walk(lp, topdown=True, followlinks=False):
        keep_dirs: list[str] = []
        for d in dirs:
            dp = os.path.join(root, d)
            if is_link_or_junction(dp):
                _unlink_link_or_junction(dp)
            else:
                keep_dirs.append(d)
        dirs[:] = keep_dirs
    if os.path.lexists(lp):
        def _clear_ro_retry(func: Any, target_p: str, exc: BaseException) -> None:
            try:
                os.chmod(target_p, 0o777)
                func(target_p)
                return
            except PermissionError:
                raise exc

        last_exc: PermissionError | None = None
        for attempt in range(10):
            try:
                shutil.rmtree(lp, onexc=_clear_ro_retry)
                last_exc = None
                break
            except PermissionError as exc:
                last_exc = exc
                if attempt == 9:
                    raise
                time.sleep(0.5)
        if last_exc is not None:
            raise last_exc


def assert_not_protected_target(path: Union[str, os.PathLike[str]]) -> None:
    """Abort immediately if any write/delete targets D:\\server."""
    abs_target = os.path.abspath(os.fspath(path)).lower().rstrip("\\/")
    protected = os.path.abspath(os.fspath(PROTECTED_LIVE_SERVER_DIR)).lower().rstrip("\\/")
    if abs_target == protected or abs_target.startswith(protected + os.sep):
        raise PermissionError(f"REFUSED write/delete on protected live server path: {path}")


def hash_file(path: Union[str, os.PathLike[str]]) -> str:
    h = hashlib.sha256()
    with open(win_long_path(path), "rb") as fh:
        while True:
            chunk = fh.read(1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


LIVE_MUTABLE_ROOT_FILES = frozenset({"ops.json"})


def snapshot_d_server() -> dict[str, Any]:
    """Capture read-only baseline hashes/mtimes of D:\\server and D:\\server\\world."""
    base = PROTECTED_LIVE_SERVER_DIR
    if not is_dir(base):
        return {"exists": False, "immutable": {}, "world": {}, "pending_markers": [], "pid_2068_alive": False}

    immutable_files: dict[str, dict[str, Any]] = {}
    immutable_roots = ["mods", "config", "kubejs", "datapacks", "defaultconfigs"]
    root_files = ["run.bat", "server.properties", "user_jvm_args.txt", "ops.json", "eula.txt"]

    for rf in root_files:
        fp = base / rf
        if is_file(fp):
            st = os.stat(win_long_path(fp))
            immutable_files[rf] = {
                "size": int(st.st_size),
                "mtime_ns": int(st.st_mtime_ns),
                "sha256": hash_file(fp),
            }

    for sub in immutable_roots:
        sub_dir = base / sub
        if not is_dir(sub_dir):
            continue
        for root_dir, _dirs, files in os.walk(win_long_path(sub_dir), followlinks=False):
            for fname in sorted(files):
                full_p = os.path.join(root_dir, fname)
                rel = os.path.relpath(full_p, win_long_path(base)).replace("\\", "/")
                if (
                    rel.startswith("config/ftbquests/quests/")
                    or rel.startswith("config/spark/")
                    or rel.startswith("config/chunky/tasks/")
                    or rel.startswith("config/roadweaver/structure_cache")
                ):
                    # Written by the running live server itself (quest saves, /spark profiler, Chunky pregen, RoadWeaver cache).
                    continue
                st = os.stat(full_p)
                immutable_files[rel] = {
                    "size": int(st.st_size),
                    "mtime_ns": int(st.st_mtime_ns),
                    "sha256": hash_file(full_p),
                }

    world_info: dict[str, Any] = {"exists": is_dir(base / "world"), "region_count": 0, "files": {}}
    if world_info["exists"]:
        for wf in ("level.dat", "session.lock"):
            wp = base / "world" / wf
            if is_file(wp):
                st = os.stat(win_long_path(wp))
                meta: dict[str, Any] = {"size": int(st.st_size), "mtime_ns": int(st.st_mtime_ns)}
                if wf == "level.dat":
                    try:
                        with open(win_long_path(wp), "rb") as fh:
                            hdr = fh.read(2)
                        meta["is_gzip"] = (hdr == b"\x1f\x8b")
                    except OSError:
                        meta["is_gzip"] = False
                world_info["files"][wf] = meta
        reg_dir = base / "world" / "region"
        if is_dir(reg_dir):
            mcas = [f for f in os.listdir(win_long_path(reg_dir)) if f.endswith(".mca")]
            world_info["region_count"] = len(mcas)

    pending = [
        name
        for name in (".sb_pending_update", ".sb_pending_update_wipe")
        if path_exists(base / name)
    ]

    java_procs = list_windows_java_processes()
    pid_alive = any(
        (int(p.get("ProcessId", -1)) in PROTECTED_PIDS)
        or ("d:\\server" in str(p.get("CommandLine", "")).lower())
        for p in java_procs
    )
    if (not pid_alive) and os.name == "nt" and java_procs:
        ppids = {int(p["ParentProcessId"]) for p in java_procs if p.get("ParentProcessId")}
        if ppids:
            try:
                p_chk = subprocess.run(
                    [
                        "powershell",
                        "-NoProfile",
                        "-Command",
                        "$ErrorActionPreference = 'Continue'; "
                        "Get-CimInstance Win32_Process -Filter \"Name='cmd.exe'\" "
                        "| Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress",
                    ],
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    errors="replace",
                    timeout=10,
                    creationflags=_CREATE_NO_WINDOW,
                )
                raw_cmds = p_chk.stdout.strip()
                if raw_cmds:
                    parsed_cmds = json.loads(raw_cmds)
                    if isinstance(parsed_cmds, dict):
                        parsed_cmds = [parsed_cmds]
                    if isinstance(parsed_cmds, list):
                        pid_alive = any(
                            int(c.get("ProcessId", -1)) in ppids
                            and "d:\\server" in str(c.get("CommandLine", "")).lower()
                            for c in parsed_cmds
                            if isinstance(c, dict)
                        )
            except (OSError, subprocess.SubprocessError, ValueError):
                pass

    return {
        "exists": True,
        "immutable": immutable_files,
        "world": world_info,
        "pending_markers": pending,
        "pid_2068_alive": pid_alive,
    }


def verify_d_server_untouched(before: dict[str, Any]) -> dict[str, Any]:
    """Compare post-run D:\\server state against pre-run baseline snapshot."""
    if not before.get("exists"):
        return {"ok": True, "note": "D:\\server absent", "diffs": []}

    after = snapshot_d_server()
    diffs: list[str] = []

    b_imm = before.get("immutable", {})
    a_imm = after.get("immutable", {})
    live_running = bool(before.get("pid_2068_alive") and after.get("pid_2068_alive"))
    notes: list[str] = []
    for k, v in b_imm.items():
        if k not in a_imm:
            diffs.append(f"Deleted immutable file: {k}")
        elif a_imm[k]["sha256"] != v["sha256"]:
            msg = f"Modified sha256 on {k}: {v['sha256']} != {a_imm[k]['sha256']}"
            if live_running and k in LIVE_MUTABLE_ROOT_FILES:
                # /op, /deop, /ban on the running live server rewrite these; E2E never writes D:\server.
                notes.append(msg + " (live server admin command)")
            else:
                diffs.append(msg)
    for k in a_imm:
        if k not in b_imm:
            diffs.append(f"Unexpected new immutable file: {k}")

    if before.get("world", {}).get("exists") and not after.get("world", {}).get("exists"):
        diffs.append("D:\\server\\world disappeared")
    b_reg = int(before.get("world", {}).get("region_count", 0))
    a_reg = int(after.get("world", {}).get("region_count", 0))
    if a_reg < b_reg:
        diffs.append(f"D:\\server\\world\\region count dropped: {b_reg} -> {a_reg}")

    b_wf = before.get("world", {}).get("files", {})
    a_wf = after.get("world", {}).get("files", {})
    live_autosave = bool(before.get("pid_2068_alive") and after.get("pid_2068_alive"))
    for wf, b_meta in b_wf.items():
        if wf not in a_wf:
            diffs.append(f"Deleted world file: world/{wf}")
            continue
        a_meta = a_wf[wf]
        if wf == "level.dat" and live_autosave:
            if int(a_meta.get("size", 0)) <= 0:
                diffs.append(f"Corrupted/empty world/level.dat during live PID 2068: size={a_meta.get('size')}")
            elif b_meta.get("is_gzip") and not a_meta.get("is_gzip", False):
                diffs.append("Modified world/level.dat: invalid gzip header")
            elif abs(int(a_meta.get("size", 0)) - int(b_meta.get("size", 0))) > 2048:
                diffs.append(
                    f"Modified world/level.dat size beyond autosave delta: {b_meta.get('size')} -> {a_meta.get('size')}"
                )
        else:
            if a_meta.get("size") != b_meta.get("size") or a_meta.get("mtime_ns") != b_meta.get("mtime_ns"):
                diffs.append(
                    f"Modified world/{wf}: size {b_meta.get('size')}->{a_meta.get('size')}, "
                    f"mtime_ns {b_meta.get('mtime_ns')}->{a_meta.get('mtime_ns')}"
                )
    for wf in a_wf:
        if wf not in b_wf:
            diffs.append(f"Unexpected world file: world/{wf}")

    if after.get("pending_markers") != before.get("pending_markers"):
        diffs.append(f"Pending update markers changed: {before.get('pending_markers')} -> {after.get('pending_markers')}")

    if before.get("pid_2068_alive") and not after.get("pid_2068_alive"):
        diffs.append(f"Protected live server PID(s) {sorted(PROTECTED_PIDS)} is no longer running!")

    return {
        "ok": len(diffs) == 0,
        "immutable_checked": len(b_imm),
        "region_count_before": b_reg,
        "region_count_after": a_reg,
        "pid_2068_alive": after.get("pid_2068_alive", False),
        "diffs": diffs,
        "notes": notes,
    }


def _list_posix_java_processes() -> list[dict[str, Any]]:
    proc_root = Path("/proc")
    if not proc_root.is_dir():
        return []
    out: list[dict[str, Any]] = []
    for entry in proc_root.iterdir():
        if not entry.name.isdigit():
            continue
        pid = int(entry.name)
        try:
            raw_cmd = (entry / "cmdline").read_bytes()
            if not raw_cmd:
                continue
            parts = [p.decode("utf-8", errors="replace") for p in raw_cmd.split(b"\x00") if p]
            if not parts:
                continue
            exe_name = os.path.basename(parts[0])
            if not (exe_name == "java" or exe_name.startswith("java")):
                continue
            ppid = 0
            try:
                stat_txt = (entry / "stat").read_text(encoding="utf-8", errors="replace")
                rparen = stat_txt.rfind(")")
                if rparen != -1:
                    fields = stat_txt[rparen + 2 :].split()
                    if len(fields) >= 2 and fields[1].isdigit():
                        ppid = int(fields[1])
            except OSError:
                ppid = 0
            try:
                exe_path = os.readlink(str(entry / "exe"))
            except OSError:
                exe_path = parts[0]
            out.append(
                {
                    "ProcessId": pid,
                    "ParentProcessId": ppid,
                    "Name": exe_name,
                    "CommandLine": " ".join(parts),
                    "ExecutablePath": exe_path,
                }
            )
        except OSError:
            continue
    return out


def list_windows_java_processes() -> list[dict[str, Any]]:
    """Query active java processes via PowerShell CIM on Windows or /proc on Linux."""
    if os.name != "nt":
        return _list_posix_java_processes()
    ps_script = (
        "$ErrorActionPreference = 'Continue'; "
        "$procs = Get-CimInstance Win32_Process -Filter \"Name='java.exe' OR Name='javaw.exe'\" "
        "| Select-Object ProcessId,ParentProcessId,Name,CommandLine,ExecutablePath; "
        "if ($null -eq $procs) { '[]' } else { $procs | ConvertTo-Json -Compress }"
    )
    try:
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_script],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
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


def list_windows_prism_processes() -> list[dict[str, Any]]:
    """Query active prismlauncher.exe processes via PowerShell CIM (no 2>$null)."""
    if os.name != "nt":
        return []
    ps_script = (
        "$ErrorActionPreference = 'Continue'; "
        "$procs = Get-CimInstance Win32_Process -Filter \"Name='prismlauncher.exe'\" "
        "| Select-Object ProcessId,ParentProcessId,Name,CommandLine,ExecutablePath; "
        "if ($null -eq $procs) { '[]' } else { $procs | ConvertTo-Json -Compress }"
    )
    try:
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_script],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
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


def _is_protected_java(pid: int, cmdline_low: str, exe_low: str) -> bool:
    if pid in PROTECTED_PIDS:
        return True
    if "d:\\server" in cmdline_low or "d:/server" in cmdline_low:
        return True
    if "d:\\server" in exe_low or "d:/server" in exe_low:
        return True
    if "-dstarfall.m2_verify=1" in cmdline_low:
        return True
    return False


def _is_e2e_test_java(
    pid: int,
    cmdline_low: str,
    tracked_pids: set[int],
    include_prism_client: bool,
    run_id: str | None = None,
    client_only: bool = False,
) -> bool:
    if client_only:
        if "nogui" in cmdline_low or "win_args.txt" in cmdline_low or "unix_args.txt" in cmdline_low:
            return False
        if pid in tracked_pids:
            return True
        if run_id:
            return f"-dstarfall.e2e.run_id={run_id.lower()}" in cmdline_low
        return TEST_JVM_MARKER.lower() in cmdline_low

    if pid in tracked_pids:
        return True
    if run_id:
        if f"-dstarfall.e2e.run_id={run_id.lower()}" in cmdline_low:
            return True
        if include_prism_client and ("prismlauncher" in cmdline_low or "2026_starfall_bastion" in cmdline_low) and f"-dstarfall.e2e.run_id={run_id.lower()}" in cmdline_low:
            return True
        return False
    if not include_prism_client and ("prismlauncher" in cmdline_low or "org.prismlauncher.entrypoint" in cmdline_low) and "nogui" not in cmdline_low:
        return False
    if TEST_JVM_MARKER.lower() in cmdline_low:
        return True
    if "tests_e2e" in cmdline_low or "_tmp_server" in cmdline_low:
        return True
    if include_prism_client and TEST_JVM_MARKER.lower() in cmdline_low and (
        ("prismlauncher" in cmdline_low and "2026_starfall_bastion" in cmdline_low)
        or ("2026_starfall_bastion" in cmdline_low and "--server 127.0.0.1:2557" in cmdline_low)
    ):
        return True
    return False


def kill_test_java(
    tracked_pids: Iterable[int] = (),
    *,
    run_id: str | None = None,
    include_prism_client: bool = True,
    client_only: bool = False,
    wait_seconds: float = 0.0,
) -> list[int]:
    """Terminate ONLY E2E-scoped Java processes for this run; NEVER PID 2068, D:\\server, or M2 verify."""
    tracked_set = {int(p) for p in tracked_pids if int(p) > 0} - set(PROTECTED_PIDS)
    procs = list_windows_java_processes()
    to_kill: list[int] = []

    for proc in procs:
        pid_raw = proc.get("ProcessId")
        if pid_raw is None:
            continue
        try:
            pid = int(pid_raw)
        except (TypeError, ValueError):
            continue
        cmd_low = str(proc.get("CommandLine") or "").lower()
        exe_low = str(proc.get("ExecutablePath") or "").lower()
        if _is_protected_java(pid, cmd_low, exe_low):
            continue
        if _is_e2e_test_java(pid, cmd_low, tracked_set, include_prism_client, run_id=run_id, client_only=client_only):
            to_kill.append(pid)

    killed: list[int] = []
    for pid in sorted(set(to_kill)):
        if pid in PROTECTED_PIDS:
            continue
        if os.name == "nt":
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
        else:
            try:
                os.kill(pid, signal.SIGTERM)
                deadline = time.monotonic() + 3.0
                while time.monotonic() < deadline and os.path.exists(f"/proc/{pid}"):
                    time.sleep(0.15)
                if os.path.exists(f"/proc/{pid}"):
                    os.kill(pid, signal.SIGKILL)
                killed.append(pid)
            except OSError:
                pass

    if wait_seconds > 0.0:
        time.sleep(wait_seconds)
    return killed


def enforce_guardrail_19(
    tracked_pids: Iterable[int] = (),
    *,
    run_id: str | None = None,
    client_run_id: str | None = None,
) -> dict[str, Any]:
    """Kill all E2E test MC Java processes and sleep 5.0s before calling 4090 Ollama VLM."""
    killed_cli = kill_test_java(
        tracked_pids=tracked_pids,
        run_id=client_run_id,
        include_prism_client=True,
        client_only=True,
        wait_seconds=0.0,
    )
    killed = kill_test_java(
        tracked_pids=tracked_pids,
        run_id=run_id,
        include_prism_client=True,
        wait_seconds=GUARDRAIL_19_WAIT_SEC,
    )
    killed_all = sorted(set(killed_cli) | set(killed))
    remaining = []
    tracked_set = {int(p) for p in tracked_pids if int(p) > 0} - set(PROTECTED_PIDS)
    for proc in list_windows_java_processes():
        pid = int(proc.get("ProcessId") or 0)
        cmd_low = str(proc.get("CommandLine") or "").lower()
        exe_low = str(proc.get("ExecutablePath") or "").lower()
        if _is_protected_java(pid, cmd_low, exe_low):
            continue
        if _is_e2e_test_java(pid, cmd_low, tracked_set, True, run_id=run_id) or _is_e2e_test_java(
            pid, cmd_low, tracked_set, True, run_id=client_run_id, client_only=True
        ):
            remaining.append(pid)
    return {
        "killed_pids": killed_all,
        "waited_sec": GUARDRAIL_19_WAIT_SEC,
        "remaining_test_java_pids": remaining,
        "ok": len(remaining) == 0,
    }


def check_port_free(host: str, port: int) -> bool:
    """Return True if TCP host:port is not currently accepting connections."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.6)
        return sock.connect_ex((host, port)) != 0


def _collect_assigned_names(node: ast.AST) -> set[str]:
    names: set[str] = set()
    if isinstance(node, ast.Name):
        names.add(node.id)
    elif isinstance(node, (ast.Tuple, ast.List)):
        for elt in node.elts:
            names.update(_collect_assigned_names(elt))
    elif isinstance(node, ast.Starred):
        names.update(_collect_assigned_names(node.value))
    return names


def _collect_stmt_defs(stmts: Sequence[ast.stmt], target: set[str]) -> None:
    for stmt in stmts:
        if isinstance(stmt, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            target.add(stmt.name)
        elif isinstance(stmt, ast.Import):
            for alias in stmt.names:
                target.add(alias.asname or alias.name.split(".")[0])
        elif isinstance(stmt, ast.ImportFrom):
            for alias in stmt.names:
                if alias.name != "*":
                    target.add(alias.asname or alias.name)
        elif isinstance(stmt, ast.Assign):
            for t in stmt.targets:
                target.update(_collect_assigned_names(t))
        elif isinstance(stmt, ast.AnnAssign):
            target.update(_collect_assigned_names(stmt.target))
        elif isinstance(stmt, ast.For):
            target.update(_collect_assigned_names(stmt.target))
            _collect_stmt_defs(stmt.body + stmt.orelse, target)
        elif isinstance(stmt, ast.While):
            _collect_stmt_defs(stmt.body + stmt.orelse, target)
        elif isinstance(stmt, ast.If):
            _collect_stmt_defs(stmt.body + stmt.orelse, target)
        elif isinstance(stmt, ast.With):
            for item in stmt.items:
                if item.optional_vars is not None:
                    target.update(_collect_assigned_names(item.optional_vars))
            _collect_stmt_defs(stmt.body, target)
        elif isinstance(stmt, ast.Try):
            _collect_stmt_defs(stmt.body + stmt.orelse + stmt.finalbody, target)
            for h in stmt.handlers:
                if h.name:
                    target.add(h.name)
                _collect_stmt_defs(h.body, target)


def scan_undefined_symbols(tree: ast.Module) -> list[tuple[int, str]]:
    """Scope-aware AST check for undefined symbols in a Python module."""
    global_names: set[str] = set(_BUILTIN_NAMES)
    _collect_stmt_defs(tree.body, global_names)
    errors: list[tuple[int, str]] = []

    class ScopeChecker(ast.NodeVisitor):
        def __init__(self, scopes: list[set[str]]) -> None:
            self.scopes = scopes

        def is_defined(self, name: str) -> bool:
            return any(name in s for s in self.scopes)

        def visit_Name(self, node: ast.Name) -> None:
            if isinstance(node.ctx, ast.Load) and not self.is_defined(node.id):
                errors.append((node.lineno, node.id))

        def visit_AugAssign(self, node: ast.AugAssign) -> None:
            if isinstance(node.target, ast.Name) and not self.is_defined(node.target.id):
                errors.append((node.lineno, node.target.id))
            self.generic_visit(node)

        def _visit_func(self, node: ast.FunctionDef | ast.AsyncFunctionDef) -> None:
            local: set[str] = set()
            for arg in node.args.posonlyargs + node.args.args + node.args.kwonlyargs:
                local.add(arg.arg)
            if node.args.vararg:
                local.add(node.args.vararg.arg)
            if node.args.kwarg:
                local.add(node.args.kwarg.arg)

            class LocalCollector(ast.NodeVisitor):
                def visit_FunctionDef(self, n: ast.FunctionDef) -> None:
                    local.add(n.name)

                def visit_AsyncFunctionDef(self, n: ast.AsyncFunctionDef) -> None:
                    local.add(n.name)

                def visit_ClassDef(self, n: ast.ClassDef) -> None:
                    local.add(n.name)

                def visit_Assign(self, n: ast.Assign) -> None:
                    for t in n.targets:
                        local.update(_collect_assigned_names(t))

                def visit_AnnAssign(self, n: ast.AnnAssign) -> None:
                    local.update(_collect_assigned_names(n.target))

                def visit_For(self, n: ast.For) -> None:
                    local.update(_collect_assigned_names(n.target))
                    self.generic_visit(n)

                def visit_AsyncFor(self, n: ast.AsyncFor) -> None:
                    local.update(_collect_assigned_names(n.target))
                    self.generic_visit(n)

                def visit_With(self, n: ast.With) -> None:
                    for item in n.items:
                        if item.optional_vars is not None:
                            local.update(_collect_assigned_names(item.optional_vars))
                    self.generic_visit(n)

                def visit_ExceptHandler(self, n: ast.ExceptHandler) -> None:
                    if n.name:
                        local.add(n.name)
                    self.generic_visit(n)

                def visit_Import(self, n: ast.Import) -> None:
                    for a in n.names:
                        local.add(a.asname or a.name.split(".")[0])

                def visit_ImportFrom(self, n: ast.ImportFrom) -> None:
                    for a in n.names:
                        local.add(a.asname or a.name)

                def visit_NamedExpr(self, n: ast.NamedExpr) -> None:
                    local.add(n.target.id)
                    self.generic_visit(n)

            for stmt in node.body:
                LocalCollector().visit(stmt)
            for d in node.args.defaults + [x for x in node.args.kw_defaults if x is not None]:
                self.visit(d)
            for dec in node.decorator_list:
                self.visit(dec)
            if node.returns is not None:
                self.visit(node.returns)

            inner = ScopeChecker(self.scopes + [local])
            for stmt in node.body:
                inner.visit(stmt)

        def visit_FunctionDef(self, node: ast.FunctionDef) -> None:
            self._visit_func(node)

        def visit_AsyncFunctionDef(self, node: ast.AsyncFunctionDef) -> None:
            self._visit_func(node)

        def visit_Lambda(self, node: ast.Lambda) -> None:
            local: set[str] = set()
            for arg in node.args.posonlyargs + node.args.args + node.args.kwonlyargs:
                local.add(arg.arg)
            if node.args.vararg:
                local.add(node.args.vararg.arg)
            if node.args.kwarg:
                local.add(node.args.kwarg.arg)
            ScopeChecker(self.scopes + [local]).visit(node.body)

        def _visit_comp(
            self,
            node: ast.ListComp | ast.SetComp | ast.GeneratorExp | ast.DictComp,
            elts: list[ast.AST],
        ) -> None:
            local: set[str] = set()
            for gen in node.generators:
                self.visit(gen.iter)
                local.update(_collect_assigned_names(gen.target))
                inner = ScopeChecker(self.scopes + [local])
                for cond in gen.ifs:
                    inner.visit(cond)
            inner = ScopeChecker(self.scopes + [local])
            for elt in elts:
                inner.visit(elt)

        def visit_ListComp(self, node: ast.ListComp) -> None:
            self._visit_comp(node, [node.elt])

        def visit_SetComp(self, node: ast.SetComp) -> None:
            self._visit_comp(node, [node.elt])

        def visit_GeneratorExp(self, node: ast.GeneratorExp) -> None:
            self._visit_comp(node, [node.elt])

        def visit_DictComp(self, node: ast.DictComp) -> None:
            self._visit_comp(node, [node.key, node.value])

        def visit_ClassDef(self, node: ast.ClassDef) -> None:
            for base in node.bases:
                self.visit(base)
            for kw in node.keywords:
                self.visit(kw.value)
            for dec in node.decorator_list:
                self.visit(dec)
            class_scope: set[str] = set()
            _collect_stmt_defs(node.body, class_scope)
            inner = ScopeChecker(self.scopes + [class_scope])
            for stmt in node.body:
                inner.visit(stmt)

    ScopeChecker([global_names]).visit(tree)
    return errors


_CTRL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")


def run_static_gate(root_dir: Path | None = None) -> dict[str, Any]:
    """Run control-char (<32), py_compile, AST zero-undefined, and probe JS syntax checks across tests_e2e."""
    scan_root = root_dir or TESTS_E2E_DIR
    py_files = sorted(
        p
        for p in scan_root.rglob("*.py")
        if not any(part.startswith("_tmp_") for part in p.parts)
        and "artifacts" not in p.parts
        and "_world_snapshot_cache" not in p.parts
        and "__pycache__" not in p.parts
    )
    errors: list[str] = []
    checked: list[str] = []

    for pf in py_files:
        rel = pf.relative_to(scan_root).as_posix()
        checked.append(rel)
        src = read_text_utf8(pf)
        if _CTRL_CHAR_RE.search(src):
            bad_ctrl = [(m.start() + 1, ord(m.group(0))) for m in _CTRL_CHAR_RE.finditer(src)]
            errors.append(f"{rel}: control chars {bad_ctrl[:5]}")
        try:
            py_compile.compile(win_long_path(pf), doraise=True)
        except py_compile.PyCompileError as exc:
            errors.append(f"{rel}: py_compile error: {exc}")
            continue
        tree = ast.parse(src, filename=str(pf))
        undef = scan_undefined_symbols(tree)
        if undef:
            errors.append(f"{rel}: undefined symbols {undef[:10]}")

    # Also check raw & assembled probe JS files (<32 control chars + Node vm.Script syntax)
    probes_dir = scan_root / "probes"
    if is_dir(probes_dir):
        js_items: list[tuple[str, str]] = []
        for jf in sorted(probes_dir.rglob("*.js")):
            if not is_file(jf):
                continue
            rel_j = jf.relative_to(scan_root).as_posix()
            checked.append(rel_j)
            j_src = read_text_utf8(jf)
            if _CTRL_CHAR_RE.search(j_src):
                bad_j = [(m.start() + 1, ord(m.group(0))) for m in _CTRL_CHAR_RE.finditer(j_src)]
                errors.append(f"{rel_j}: control chars {bad_j[:5]}")
            if jf.name == "client_probe.js":
                assembled_cli = (
                    "// Ephemeral E2E client probe\n"
                    'let _e2e_targetAddr = "127.0.0.1:25577";\n'
                    "let _e2e_captureEnabled = true;\n"
                    + j_src
                )
                js_items.append(("_e2e_probe_cli.js", assembled_cli))
            else:
                js_items.append((rel_j, j_src))

        if js_items:
            node_exe = shutil.which("node")
            if not node_exe and os.name == "nt":
                localappdata = os.environ.get("LOCALAPPDATA", "")
                for cand in (
                    os.path.join(localappdata, "Programs", "nodejs", "node.exe") if localappdata else "",
                    r"C:\Program Files\nodejs\node.exe",
                ):
                    if cand and path_exists(cand):
                        node_exe = cand
                        break
            if node_exe:
                vm_script = (
                    "const vm=require('vm'),fs=require('fs');"
                    "const items=JSON.parse(fs.readFileSync(0,'utf8'));"
                    "const errs=[];"
                    "for(const it of items){"
                    "try{new vm.Script(it.code,{filename:it.rel});}"
                    "catch(e){errs.push(it.rel+': '+String((e&&e.stack)||e));}"
                    "}"
                    "process.stdout.write(JSON.stringify(errs));"
                )
                payload = [{"rel": r, "code": c} for r, c in js_items]
                proc = subprocess.run(
                    [node_exe, "-e", vm_script],
                    input=json.dumps(payload, ensure_ascii=False),
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    errors="replace",
                    timeout=30,
                    creationflags=_CREATE_NO_WINDOW,
                )
                if proc.returncode != 0:
                    errors.append(f"probe JS vm.Script runner failed: {(proc.stderr or proc.stdout).strip()[:300]}")
                else:
                    for e in json.loads(proc.stdout or "[]"):
                        errors.append(str(e))

    return {
        "ok": len(errors) == 0,
        "files_checked": len(checked),
        "files": checked,
        "errors": errors,
    }
