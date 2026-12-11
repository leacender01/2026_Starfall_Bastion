"""Isolated _tmp_server stager, launcher, log watcher, and clean shutdown manager."""

from __future__ import annotations

from collections import deque
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import threading
import time
from typing import Any, Optional, Sequence
import uuid

from config import (
    COPY_DIRS,
    COPY_ROOT_FILES,
    JAVA_21_EXE,
    JUNCTION_DIRS,
    NEOFORGE_PLATFORM_ARGS_REL,
    PACK_DIR,
    SOURCE_SERVER_DIR,
    TEST_JVM_MARKER,
    TEST_LEVEL_SEED,
    TEST_PLAYER_P1,
    TEST_PLAYER_P2,
    TEST_RCON_HOST,
    TEST_RCON_PASSWORD,
    TEST_RCON_PORT,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TMP_SERVER_DIR,
    WORLD_SNAPSHOT_CACHE_DIR,
)
from rcon_client import RconClient, RconError
from safety import (
    assert_not_protected_target,
    check_port_free,
    copy_file_long,
    ensure_dir,
    is_dir,
    is_file,
    is_link_or_junction,
    kill_test_java,
    path_exists,
    read_json_utf8,
    read_text_utf8,
    rmtree_long,
    win_long_path,
    write_json_utf8,
    write_text_utf8,
)

_CREATE_NO_WINDOW: int = getattr(subprocess, "CREATE_NO_WINDOW", 0)

WORLDGEN_SNAPSHOT_SERVER_SCRIPTS: tuple[str, ...] = (
    "starfall_mod_base_structures.js",
    "starfall_mod_warfront.js",
    "starfall_mod_citadel.js",
    "starfall_mod_miners_worldgen.js",
)

WORLDGEN_SNAPSHOT_SIDECAR_SOURCES: tuple[str, ...] = (
    "StarfallWallPresets.java",
    "StarfallStructurizeHandlers.java",
)


def _create_ntfs_junction(link_path: Path, target_path: Path) -> None:
    assert_not_protected_target(link_path)
    abs_link = os.path.abspath(os.fspath(link_path))
    abs_target = os.path.abspath(os.fspath(target_path))
    lp_link = win_long_path(abs_link)
    if os.path.lexists(lp_link):
        if is_link_or_junction(lp_link):
            try:
                cur_target = os.path.realpath(abs_link)
                if os.path.normcase(os.path.abspath(cur_target)) == os.path.normcase(abs_target):
                    return
            except OSError:
                pass
            if os.name == "nt":
                os.rmdir(lp_link)
            else:
                os.unlink(lp_link)
        else:
            rmtree_long(abs_link)
    ensure_dir(os.path.dirname(abs_link))
    if os.name != "nt":
        os.symlink(abs_target, abs_link, target_is_directory=True)
        return
    res = subprocess.run(
        ["cmd", "/c", "mklink", "/J", abs_link, abs_target],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=15,
        creationflags=_CREATE_NO_WINDOW,
    )
    if res.returncode != 0:
        raise RuntimeError(f"Failed to create NTFS junction {abs_link} -> {abs_target}: {res.stdout} {res.stderr}")


def _copy_tree_long(src_dir: Path, dst_dir: Path, *, exclude_names: frozenset[str] = frozenset()) -> None:
    assert_not_protected_target(dst_dir)
    if path_exists(dst_dir):
        rmtree_long(dst_dir)
    ensure_dir(dst_dir)
    for root, dirs, files in os.walk(win_long_path(src_dir)):
        rel = os.path.relpath(root, win_long_path(src_dir))
        target_root = dst_dir if rel == "." else (dst_dir / rel)
        ensure_dir(target_root)
        for d in dirs:
            ensure_dir(target_root / d)
        for fname in files:
            if fname in exclude_names:
                continue
            copy_file_long(os.path.join(root, fname), target_root / fname)


def compute_layer0_terrain_fingerprint(level_seed: str = TEST_LEVEL_SEED) -> str:
    """Hash ONLY pure worldgen/terrain inputs (seed, third-party mods, ores/structures, worldgen datapacks).

    Decoupled from KubeJS gameplay/structure scripts and sidecar Java edits so terrain chunks survive JS/Java work.
    """
    h = hashlib.sha1()
    h.update(f"layer0_seed={level_seed}\n".encode("utf-8"))

    mod_list_p = PACK_DIR / "01_blueprint" / "mod_list.json"
    if is_file(mod_list_p):
        try:
            ml = read_json_utf8(mod_list_p)
            mods_ter = [
                f"{m.get('filename')}:{m.get('sha1') or m.get('sha512')}"
                for m in ml.get("mods", [])
                if isinstance(m, dict)
                and m.get("slug") != "starfall-structurize-bridge"
                and str(m.get("side", "both")) in ("both", "server")
            ]
            h.update("\n".join(sorted(mods_ter)).encode("utf-8"))
        except Exception:
            pass

    for bp_name in ("ores.json", "structures.json"):
        bp_file = PACK_DIR / "01_blueprint" / bp_name
        if is_file(bp_file):
            h.update(bp_name.encode("utf-8"))
            h.update(read_text_utf8(bp_file).encode("utf-8", errors="replace"))

    for wg_root in (
        SOURCE_SERVER_DIR / "datapacks",
        SOURCE_SERVER_DIR / "kubejs" / "data",
    ):
        if is_dir(wg_root):
            for dp_file in sorted(wg_root.rglob("*")):
                if not is_file(dp_file):
                    continue
                rel = dp_file.relative_to(wg_root).as_posix()
                if wg_root.name == "data" and "/worldgen/" not in f"/{rel}":
                    continue
                h.update(rel.encode("utf-8"))
                with open(win_long_path(dp_file), "rb") as fh:
                    h.update(hashlib.sha1(fh.read()).digest())

    return h.hexdigest()[:12]


def compute_world_snapshot_fingerprint(level_seed: str = TEST_LEVEL_SEED) -> str:
    """Hash Layer-0 terrain + initial T0/Citadel structure scripts & sidecar handlers."""
    h = hashlib.sha1()
    h.update(f"layer0={compute_layer0_terrain_fingerprint(level_seed)}\n".encode("utf-8"))

    datapacks_dir = SOURCE_SERVER_DIR / "datapacks"
    if is_dir(datapacks_dir):
        for dp_file in sorted(datapacks_dir.rglob("*")):
            if is_file(dp_file):
                rel = dp_file.relative_to(datapacks_dir).as_posix()
                h.update(rel.encode("utf-8"))
                with open(win_long_path(dp_file), "rb") as fh:
                    h.update(hashlib.sha1(fh.read()).digest())

    arch_dir = SOURCE_SERVER_DIR / "kubejs" / "data" / "starfall_architect" / "structure"
    if is_dir(arch_dir):
        for nbt_f in sorted(arch_dir.rglob("*.nbt")):
            if is_file(nbt_f):
                rel_n = nbt_f.relative_to(arch_dir).as_posix()
                h.update(rel_n.encode("utf-8"))
                with open(win_long_path(nbt_f), "rb") as fh:
                    h.update(hashlib.sha1(fh.read()).digest())

    scripts_dir = SOURCE_SERVER_DIR / "kubejs" / "server_scripts"
    for js_name in WORLDGEN_SNAPSHOT_SERVER_SCRIPTS:
        jp = scripts_dir / js_name
        if is_file(jp):
            h.update(js_name.encode("utf-8"))
            h.update(read_text_utf8(jp).encode("utf-8", errors="replace"))

    sidecar_src_dir = PACK_DIR / "01_blueprint" / "sidecars" / "starfall_structurize_bridge" / "src" / "com" / "starfall" / "bridge"
    for java_name in WORLDGEN_SNAPSHOT_SIDECAR_SOURCES:
        jvp = sidecar_src_dir / java_name
        if is_file(jvp):
            h.update(java_name.encode("utf-8"))
            h.update(read_text_utf8(jvp).encode("utf-8", errors="replace"))

    return h.hexdigest()[:12]


def ensure_layer0_terrain_snapshot(
    *,
    level_seed: str = TEST_LEVEL_SEED,
    tmp_dir: Path = TMP_SERVER_DIR,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
) -> Path:
    """Ensure a Layer-0 pure terrain world snapshot (before Starfall T0/Citadel stamp) exists."""
    fp0 = compute_layer0_terrain_fingerprint(level_seed)
    snap0_root = WORLD_SNAPSHOT_CACHE_DIR / f"layer0_{fp0}"
    snap0_world = snap0_root / "world"
    if is_file(snap0_world / "level.dat"):
        return snap0_world

    ensure_dir(snap0_root)
    builder = IsolatedServerManager(
        tmp_dir=tmp_dir,
        server_port=server_port,
        rcon_port=rcon_port,
        level_seed=level_seed,
        view_distance=6,
    )
    builder.stage_clone(clean_world=True, use_world_snapshot=False)
    # Strip starfall_*.js temporarily so NeoForge generates pure terrain + spawn chunks without stamping T0
    srv_scripts = tmp_dir / "kubejs" / "server_scripts"
    if is_dir(srv_scripts):
        for js_p in list(srv_scripts.glob("starfall_*.js")):
            os.remove(win_long_path(js_p))
    try:
        builder.start()
        time.sleep(1.5)
        try:
            builder.rcon_command("save-all flush")
        except Exception:
            pass
    finally:
        builder.stop()

    src_world = tmp_dir / "world"
    if not is_file(src_world / "level.dat"):
        raise RuntimeError(f"Layer-0 terrain builder did not generate world/level.dat at {src_world}")
    _copy_tree_long(src_world, snap0_world, exclude_names=frozenset({"session.lock"}))
    write_json_utf8(snap0_root / "snapshot_meta.json", {"layer": 0, "fingerprint": fp0, "seed": level_seed, "created_ts": int(time.time())})
    return snap0_world


def ensure_clean_world_snapshot(
    *,
    level_seed: str = TEST_LEVEL_SEED,
    tmp_dir: Path = TMP_SERVER_DIR,
    server_port: int = TEST_SERVER_PORT,
    rcon_port: int = TEST_RCON_PORT,
) -> Path:
    """Ensure a clean Layer-1 seeded T0 world snapshot exists; seed from Layer-0 terrain on miss."""
    fp0 = compute_layer0_terrain_fingerprint(level_seed)
    fp = compute_world_snapshot_fingerprint(level_seed)
    keep_names = {fp, f"layer0_{fp0}"}
    snap_root = WORLD_SNAPSHOT_CACHE_DIR / fp
    snap_world = snap_root / "world"
    if is_file(snap_world / "level.dat"):
        return snap_world

    # Prune outdated snapshot hashes while preserving current Layer-0 + Layer-1
    if is_dir(WORLD_SNAPSHOT_CACHE_DIR):
        for old_dir in list(WORLD_SNAPSHOT_CACHE_DIR.iterdir()):
            if old_dir.name not in keep_names and path_exists(old_dir):
                rmtree_long(old_dir)

    snap0_world = WORLD_SNAPSHOT_CACHE_DIR / f"layer0_{fp0}" / "world"
    ensure_dir(snap_root)
    builder = IsolatedServerManager(
        tmp_dir=tmp_dir,
        server_port=server_port,
        rcon_port=rcon_port,
        level_seed=level_seed,
        view_distance=6,
    )
    builder.stage_clone(clean_world=True, use_world_snapshot=False)
    if is_file(snap0_world / "level.dat"):
        _copy_tree_long(snap0_world, tmp_dir / "world", exclude_names=frozenset({"session.lock"}))
    try:
        builder.start()
        builder.wait_for_log(r"戰地前哨|基地金庫", timeout=15.0)
        time.sleep(2.5)
        try:
            builder.rcon_command("save-all flush")
            # If Layer-0 was not cached yet, we still get Layer-1 in a single JVM boot!
        except Exception:
            pass
    finally:
        builder.stop()

    src_world = tmp_dir / "world"
    if not is_file(src_world / "level.dat"):
        raise RuntimeError(f"Snapshot builder did not generate world/level.dat at {src_world}")
    _copy_tree_long(src_world, snap_world, exclude_names=frozenset({"session.lock"}))
    write_json_utf8(snap_root / "snapshot_meta.json", {"layer": 1, "fingerprint": fp, "layer0": fp0, "seed": level_seed, "created_ts": int(time.time())})
    return snap_world


def _offline_uuid_str(username: str) -> str:
    data = bytearray(uuid.uuid3(uuid.NAMESPACE_DNS, f"OfflinePlayer:{username}").bytes)
    return str(uuid.UUID(bytes=bytes(data)))


class IsolatedServerManager:
    """Stages and runs an isolated NeoForge test server under tests_e2e/_tmp_server."""

    def __init__(
        self,
        *,
        tmp_dir: Path | None = None,
        server_port: int = TEST_SERVER_PORT,
        rcon_port: int = TEST_RCON_PORT,
        rcon_password: str = TEST_RCON_PASSWORD,
        level_seed: str = TEST_LEVEL_SEED,
        view_distance: int | None = None,
    ) -> None:
        self.tmp_dir = tmp_dir or TMP_SERVER_DIR
        assert_not_protected_target(self.tmp_dir)
        self.server_port = int(server_port)
        self.rcon_port = int(rcon_port)
        self.rcon_password = rcon_password
        self.level_seed = level_seed
        self.view_distance = int(view_distance) if view_distance is not None else None
        self.run_id = f"e2e_{int(time.time())}_{os.getpid()}_{self.server_port}"

        self._proc: Optional[subprocess.Popen[str]] = None
        self._reader_thread: Optional[threading.Thread] = None
        self._lines: list[str] = []
        self._tail: deque[str] = deque(maxlen=400)
        self._lock = threading.Lock()
        self._done_event = threading.Event()
        self._rcon_event = threading.Event()
        self._core_event = threading.Event()
        self._tracked_pids: set[int] = set()
        self._rcon: Optional[RconClient] = None
        self._e2e_overload_debt_sec: float = 0.0
        self._e2e_last_heavy_t: float = 0.0
        self._e2e_last_rcon_dt: float = 0.0

    def record_overload_work(self, dt_sec: float) -> None:
        """Accumulate elapsed heavy-tick seconds toward Watchdog breather threshold."""
        if dt_sec >= 1.5:
            self._e2e_overload_debt_sec += float(dt_sec)
            self._e2e_last_heavy_t = time.monotonic()

    def reset_overload_debt(self) -> None:
        """Clear accumulated Watchdog overload debt after a steady-pace breather."""
        self._e2e_overload_debt_sec = 0.0
        self._e2e_last_heavy_t = 0.0

    @property
    def tracked_pids(self) -> set[int]:
        return set(self._tracked_pids)

    def stage_clone(
        self,
        *,
        clean_world: bool = True,
        copy_mods: bool = False,
        build_meta_override: dict[str, Any] | None = None,
        extra_server_scripts: dict[str, str] | None = None,
        use_world_snapshot: bool = True,
    ) -> Path:
        """Clone 03_instance/server into tests_e2e/_tmp_server cleanly."""
        if not is_dir(SOURCE_SERVER_DIR):
            raise FileNotFoundError(f"Source server directory missing: {SOURCE_SERVER_DIR}")
        assert_not_protected_target(self.tmp_dir)
        ensure_dir(self.tmp_dir)

        for jdir in JUNCTION_DIRS:
            src = SOURCE_SERVER_DIR / jdir
            dst = self.tmp_dir / jdir
            if not is_dir(src):
                continue
            if jdir == "mods" and copy_mods:
                _copy_tree_long(src, dst)
            else:
                _create_ntfs_junction(dst, src)

        obsolete_bp = self.tmp_dir / "blueprints"
        if os.path.lexists(win_long_path(obsolete_bp)):
            rmtree_long(obsolete_bp)

        for cdir in COPY_DIRS:
            src = SOURCE_SERVER_DIR / cdir
            dst = self.tmp_dir / cdir
            if is_dir(src):
                _copy_tree_long(src, dst)

        for fname in COPY_ROOT_FILES:
            src = SOURCE_SERVER_DIR / fname
            if is_file(src):
                copy_file_long(src, self.tmp_dir / fname)

        write_text_utf8(self.tmp_dir / "eula.txt", "eula=true\n")
        self._write_ops_json()
        self._write_server_properties()

        if build_meta_override is not None:
            meta_path = self.tmp_dir / "config" / "starfall_build_meta.json"
            base_meta: dict[str, Any] = read_json_utf8(meta_path) if is_file(meta_path) else {}
            base_meta.update(build_meta_override)
            write_json_utf8(meta_path, base_meta)

        if extra_server_scripts:
            scripts_dir = self.tmp_dir / "kubejs" / "server_scripts"
            ensure_dir(scripts_dir)
            for script_name, script_body in extra_server_scripts.items():
                write_text_utf8(scripts_dir / script_name, script_body)

        if clean_world:
            self.clean_world()
            if use_world_snapshot:
                fp = compute_world_snapshot_fingerprint(self.level_seed)
                snap_world = WORLD_SNAPSHOT_CACHE_DIR / fp / "world"
                if is_file(snap_world / "level.dat"):
                    _copy_tree_long(snap_world, self.tmp_dir / "world", exclude_names=frozenset({"session.lock"}))
        else:
            self._clean_runtime_markers()
        return self.tmp_dir

    def _clean_runtime_markers(self) -> None:
        for marker in (".sb_pending_update", ".sb_pending_update_wipe"):
            mp = self.tmp_dir / marker
            if is_file(mp):
                os.remove(win_long_path(mp))

    def clean_world(self) -> None:
        """Delete ONLY tests_e2e/_tmp_server/world* and runtime logs/markers."""
        assert_not_protected_target(self.tmp_dir)
        for sub in ("world", "world_nether", "world_the_end", "logs", "crash-reports", "backups", "local"):
            target = self.tmp_dir / sub
            if path_exists(target):
                rmtree_long(target)
        self._clean_runtime_markers()

    def _write_ops_json(self) -> None:
        ops_path = self.tmp_dir / "ops.json"
        existing: list[dict[str, Any]] = []
        if is_file(ops_path):
            try:
                loaded = read_json_utf8(ops_path)
                if isinstance(loaded, list):
                    existing = loaded
            except ValueError:
                existing = []
        known_names = {str(item.get("name", "")).lower() for item in existing if isinstance(item, dict)}
        for player_name in (TEST_PLAYER_P1, TEST_PLAYER_P2):
            if player_name.lower() not in known_names:
                existing.append(
                    {
                        "uuid": _offline_uuid_str(player_name),
                        "name": player_name,
                        "level": 4,
                        "bypassesPlayerLimit": False,
                    }
                )
        write_json_utf8(ops_path, existing)

    def _write_server_properties(self) -> None:
        src_props = SOURCE_SERVER_DIR / "server.properties"
        lines = read_text_utf8(src_props).splitlines() if is_file(src_props) else []
        overrides = {
            "server-port": str(self.server_port),
            "query.port": str(self.server_port),
            "rcon.port": str(self.rcon_port),
            "enable-rcon": "true",
            "rcon.password": self.rcon_password,
            "online-mode": "false",
            "enforce-secure-profile": "false",
            "allow-flight": "true",
            "level-seed": self.level_seed,
            "level-name": "world",
            "enable-command-block": "true",
            # Test-only synchronous helpers (e.g. _sb_confirmPhase1(..., true): citadel + all outposts + all roads in
            # ONE tick) legitimately exceed vanilla's watchdog on slower cloud CPUs; production uses the sliced path.
            "max-tick-time": "600000",
            "spawn-protection": "0",
            "broadcast-rcon-to-ops": "true",
            "broadcast-console-to-ops": "true",
        }
        if self.view_distance is not None:
            overrides["view-distance"] = str(self.view_distance)
        out: list[str] = []
        seen: set[str] = set()
        for ln in lines:
            stripped = ln.strip()
            if not stripped or stripped.startswith("#") or "=" not in ln:
                out.append(ln)
                continue
            key, _val = ln.split("=", 1)
            k_norm = key.strip()
            if k_norm in overrides:
                out.append(f"{k_norm}={overrides[k_norm]}")
                seen.add(k_norm)
            else:
                out.append(ln)
        for k, v in overrides.items():
            if k not in seen:
                out.append(f"{k}={v}")
        write_text_utf8(self.tmp_dir / "server.properties", "\n".join(out) + "\n")

    def start(
        self,
        *,
        extra_jvm_flags: Sequence[str] | None = (),
        startup_timeout_sec: float | None = None,
    ) -> None:
        """Start the isolated NeoForge server and wait until RCON + Core controller are ready."""
        if startup_timeout_sec is None:
            startup_timeout_sec = float(
                os.environ.get("STARFALL_STARTUP_TIMEOUT_SEC", "210.0" if os.name == "nt" else "420.0")
            )
        if self._proc is not None and self._proc.poll() is None:
            raise RuntimeError("Isolated test server is already running")
        if not is_file(JAVA_21_EXE):
            raise FileNotFoundError(f"JDK 21 executable not found: {JAVA_21_EXE}")
        if not check_port_free(TEST_SERVER_HOST, self.server_port):
            raise RuntimeError(f"Test game port {self.server_port} is already occupied")
        if not check_port_free(TEST_RCON_HOST, self.rcon_port):
            raise RuntimeError(f"Test RCON port {self.rcon_port} is already occupied")

        with self._lock:
            self._lines.clear()
            self._tail.clear()
        self._done_event.clear()
        self._rcon_event.clear()
        self._core_event.clear()
        self.reset_overload_debt()

        cmd = [
            str(JAVA_21_EXE),
            TEST_JVM_MARKER,
            f"-Dstarfall.e2e.run={self.run_id}",
            f"-Dstarfall.e2e.run_id={self.run_id}",
            "-Dstdout.encoding=UTF-8",
            "-Dstderr.encoding=UTF-8",
            *list(extra_jvm_flags or ()),
            "@user_jvm_args.txt",
            NEOFORGE_PLATFORM_ARGS_REL,
            "nogui",
        ]
        env = os.environ.copy()
        env["PYTHONUTF8"] = "1"
        env["MC_FACTORY_E2E"] = "1"

        self._proc = subprocess.Popen(
            cmd,
            cwd=str(self.tmp_dir),
            env=env,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
            creationflags=_CREATE_NO_WINDOW,
        )
        self._tracked_pids.add(int(self._proc.pid))

        self._reader_thread = threading.Thread(target=self._read_stdout_loop, daemon=True, name="E2E-ServerStdout")
        self._reader_thread.start()

        deadline = time.monotonic() + startup_timeout_sec
        while time.monotonic() < deadline:
            if self._proc.poll() is not None:
                tail = "\n".join(self.get_tail(40))
                raise RuntimeError(f"Test server exited prematurely (rc={self._proc.returncode}):\n{tail}")
            if self._done_event.is_set() and self._rcon_event.is_set():
                break
            time.sleep(0.25)

        if not (self._done_event.is_set() and self._rcon_event.is_set()):
            tail = "\n".join(self.get_tail(40))
            self.stop(force_on_timeout=True)
            raise TimeoutError(f"Test server startup timed out after {startup_timeout_sec}s:\n{tail}")

        # Wait briefly for Core controller confirmation log and initial tick 1-18 worldgen
        self._core_event.wait(timeout=15.0)
        self.wait_for_log(r"基地金庫|戰地前哨|Core controller", timeout=30.0)
        time.sleep(1.5)
        self._rcon = RconClient(TEST_RCON_HOST, self.rcon_port, self.rcon_password, timeout=120.0)
        self._rcon.connect(retries=10, retry_delay=2.0)

    def _read_stdout_loop(self) -> None:
        proc = self._proc
        if proc is None or proc.stdout is None:
            return
        done_re = re.compile(r"Done \([^)]+\)! For help, type \"help\"")
        rcon_re = re.compile(r"RCON running on ")
        core_re = re.compile(r"\[StarfallBastion\] Core controller v")
        try:
            for raw in proc.stdout:
                line = raw.rstrip("\r\n")
                with self._lock:
                    self._lines.append(line)
                    self._tail.append(line)
                if done_re.search(line):
                    self._done_event.set()
                if rcon_re.search(line):
                    self._rcon_event.set()
                if core_re.search(line):
                    self._core_event.set()
        except OSError:
            pass

    def is_running(self) -> bool:
        return self._proc is not None and self._proc.poll() is None

    def rcon_command(self, cmd: str) -> str:
        if not self.is_running():
            raise RconError("Isolated server process is not running")
        if self._rcon is None:
            self._rcon = RconClient(TEST_RCON_HOST, self.rcon_port, self.rcon_password, timeout=120.0)
            self._rcon.connect(retries=8, retry_delay=1.5)
        cmd_lower = cmd.strip().lower()
        t0 = time.monotonic()
        try:
            resp = self._rcon.command(cmd)
        except RconError:
            if not self.is_running():
                raise
            # Fallback reconnect once
            self._rcon.close()
            self._rcon.connect(retries=8, retry_delay=1.5)
            resp = self._rcon.command(cmd)
        dt = time.monotonic() - t0
        self._e2e_last_rcon_dt = dt
        if cmd_lower not in ("save-all", "stop", "e2e_probe state"):
            self.record_overload_work(dt)
        return resp

    def send_stdin(self, line: str) -> None:
        if self._proc is not None and self._proc.stdin is not None and self.is_running():
            self._proc.stdin.write(line.rstrip("\r\n") + "\n")
            self._proc.stdin.flush()

    def log_cursor(self) -> int:
        with self._lock:
            return len(self._lines)

    def get_logs_since(self, cursor: int = 0) -> list[str]:
        with self._lock:
            return list(self._lines[cursor:])

    def get_tail(self, n: int = 50) -> list[str]:
        with self._lock:
            return list(self._tail)[-n:]

    def wait_for_log(self, pattern: str, *, timeout: float = 15.0, since_cursor: int = 0) -> Optional[str]:
        rx = re.compile(pattern)
        deadline = time.monotonic() + timeout
        idx = since_cursor
        while time.monotonic() < deadline:
            with self._lock:
                slice_lines = self._lines[idx:]
                idx = len(self._lines)
            for ln in slice_lines:
                if rx.search(ln):
                    return ln
            if not self.is_running():
                break
            time.sleep(0.15)
        return None

    def read_latest_log(self) -> str:
        lp = self.tmp_dir / "logs" / "latest.log"
        if is_file(lp):
            return read_text_utf8(lp)
        with self._lock:
            return "\n".join(self._lines)

    def read_pending_update_marker(self) -> dict[str, Optional[str]]:
        out: dict[str, Optional[str]] = {"update": None, "update_wipe": None}
        p1 = self.tmp_dir / ".sb_pending_update"
        p2 = self.tmp_dir / ".sb_pending_update_wipe"
        if is_file(p1):
            out["update"] = read_text_utf8(p1).strip()
        if is_file(p2):
            out["update_wipe"] = read_text_utf8(p2).strip()
        return out

    def wait_for_clean_exit(self, timeout_sec: float = 35.0) -> Optional[int]:
        if self._proc is None:
            return 0
        try:
            rc = self._proc.wait(timeout=timeout_sec)
            return int(rc)
        except subprocess.TimeoutExpired:
            return None

    def stop(self, *, timeout_sec: float = 35.0, force_on_timeout: bool = True) -> Optional[int]:
        """Gracefully stop isolated test server via RCON/stdin, then clean fallback."""
        rc: Optional[int] = None
        if self._rcon is not None:
            try:
                if self.is_running():
                    try:
                        self._rcon.command("save-all")
                    except RconError:
                        pass
                    try:
                        self._rcon.command("stop")
                    except RconError:
                        self.send_stdin("stop")
            finally:
                self._rcon.close()
                self._rcon = None
        elif self.is_running():
            self.send_stdin("stop")

        if self._proc is not None:
            try:
                rc = self._proc.wait(timeout=timeout_sec)
            except subprocess.TimeoutExpired:
                if force_on_timeout:
                    kill_test_java(tracked_pids=self._tracked_pids, run_id=self.run_id, include_prism_client=False)
                    try:
                        rc = self._proc.wait(timeout=5.0)
                    except subprocess.TimeoutExpired:
                        rc = -1
            if self._reader_thread is not None:
                self._reader_thread.join(timeout=2.0)
            if self._proc.stdout is not None:
                try:
                    self._proc.stdout.close()
                except OSError:
                    pass
            if self._proc.stdin is not None:
                try:
                    self._proc.stdin.close()
                except OSError:
                    pass
            self._proc = None
        return rc
