"""Real PrismLauncher client automation, delta sync, reconnect, and guaranteed backup/restore."""

from __future__ import annotations

import gzip
import io
import os
from pathlib import Path
import re
import shutil
import subprocess
import time
from typing import Any, IO, Optional

try:
    import msvcrt  # type: ignore[import-not-found]
except ImportError:
    msvcrt = None  # type: ignore[assignment]

try:
    import fcntl  # type: ignore[import-not-found]
except ImportError:
    fcntl = None  # type: ignore[assignment]

try:
    import nbtlib
except ImportError:
    nbtlib = None  # type: ignore[assignment]

from config import (
    PRISM_EXE,
    PRISM_INSTANCE_NAME,
    PRISM_INSTANCE_ROOT,
    PRISM_MINECRAFT_DIR,
    SCREENSHOTS_DIR,
    SOURCE_CLIENT_DIR,
    TEST_JVM_MARKER,
    TEST_PLAYER_P1,
    TEST_SERVER_HOST,
    TEST_SERVER_PORT,
    TESTS_E2E_DIR,
)
from probe_bridge import PROBE_CLI_FILENAME, build_client_probe_js
from safety import (
    _is_protected_java,
    copy_file_long,
    ensure_dir,
    is_dir,
    is_file,
    kill_test_java,
    list_windows_java_processes,
    list_windows_prism_processes,
    path_exists,
    read_text_utf8,
    win_long_path,
    write_text_utf8,
)
from server_manager import IsolatedServerManager

_CREATE_NO_WINDOW: int = getattr(subprocess, "CREATE_NO_WINDOW", 0)
_CLEAN_JVM_ARGS: str = 'JvmArgs="-XX:+UseG1GC -Dmc.factory.managed=1"'
_CLEAN_OVERRIDE_COMMANDS: str = "OverrideCommands=true"
_CLEAN_PRELAUNCH_CMD: str = (
    'PreLaunchCommand="\\"$INST_JAVA\\" -jar packwiz-installer-bootstrap.jar '
    'https://leacender01.github.io/2026_Starfall_Bastion/pack.toml"'
)
_E2E_SERVER_ADDR_RE = re.compile(r"^127\.0\.0\.1:255(?:7[7-9]|8[0-5])$")
_PRISM_LOCK_PATH: Path = TESTS_E2E_DIR / ".prism_instance.lock"


def _read_bytes_long(path: Path) -> Optional[bytes]:
    if not is_file(path):
        return None
    with open(win_long_path(path), "rb") as fh:
        return fh.read()


def _write_bytes_long(path: Path, data: bytes) -> None:
    ensure_dir(path.parent)
    with open(win_long_path(path), "wb") as fh:
        fh.write(data)


def _snapshot_tree_bytes(root_dir: Path) -> dict[str, bytes]:
    snap: dict[str, bytes] = {}
    if not is_dir(root_dir):
        return snap
    for cur_root, _dirs, files in os.walk(win_long_path(root_dir)):
        for fn in sorted(files):
            fp = Path(cur_root) / fn
            rel = os.path.relpath(win_long_path(fp), win_long_path(root_dir)).replace("\\", "/")
            raw = _read_bytes_long(fp)
            if raw is not None:
                snap[rel] = raw
    return snap


def _restore_tree_bytes(root_dir: Path, snap: dict[str, bytes]) -> None:
    if is_dir(root_dir):
        for cur_root, _dirs, files in os.walk(win_long_path(root_dir)):
            for fn in files:
                fp = Path(cur_root) / fn
                rel = os.path.relpath(win_long_path(fp), win_long_path(root_dir)).replace("\\", "/")
                if rel not in snap:
                    os.remove(win_long_path(fp))
    for rel, raw in snap.items():
        _write_bytes_long(root_dir / rel, raw)


def _sanitize_instance_cfg_bytes(raw: Optional[bytes]) -> Optional[bytes]:
    """Strip leftover E2E JVM markers / OverrideCommands=false from a backup instance.cfg."""
    if raw is None:
        return None
    text = raw.decode("utf-8", errors="replace")
    is_dirty = (
        "-Dstarfall.tests_e2e=1" in text
        or "-Dstarfall.e2e.run_id=" in text
        or "-Dstarfall.e2e.autoReconnectAddr=" in text
        or "OverrideCommands=false" in text
        or "PreLaunchCommand=" not in text
    )
    if not is_dirty:
        return raw

    new_lines: list[str] = []
    in_general = False
    seen_jvm = False
    seen_override = False
    seen_prelaunch = False
    for ln in text.splitlines():
        stripped = ln.strip()
        if stripped.startswith("["):
            if in_general:
                if not seen_jvm:
                    new_lines.append(_CLEAN_JVM_ARGS)
                    seen_jvm = True
                if not seen_override:
                    new_lines.append(_CLEAN_OVERRIDE_COMMANDS)
                    seen_override = True
                if not seen_prelaunch:
                    new_lines.append(_CLEAN_PRELAUNCH_CMD)
                    seen_prelaunch = True
            in_general = stripped == "[General]"
            new_lines.append(ln)
            continue
        if in_general and ln.startswith("JvmArgs="):
            new_lines.append(_CLEAN_JVM_ARGS)
            seen_jvm = True
        elif in_general and ln.startswith("OverrideCommands="):
            new_lines.append(_CLEAN_OVERRIDE_COMMANDS)
            seen_override = True
            if not seen_prelaunch:
                new_lines.append(_CLEAN_PRELAUNCH_CMD)
                seen_prelaunch = True
        elif in_general and ln.startswith("PreLaunchCommand="):
            if not seen_prelaunch:
                new_lines.append(_CLEAN_PRELAUNCH_CMD)
                seen_prelaunch = True
        else:
            new_lines.append(ln)

    if in_general or not any(l.strip() == "[General]" for l in new_lines):
        if not seen_jvm:
            new_lines.append(_CLEAN_JVM_ARGS)
        if not seen_override:
            new_lines.append(_CLEAN_OVERRIDE_COMMANDS)
        if not seen_prelaunch:
            new_lines.append(_CLEAN_PRELAUNCH_CMD)

    return ("\n".join(new_lines) + "\n").encode("utf-8")


def _sanitize_servers_dat_bytes(raw: Optional[bytes]) -> Optional[bytes]:
    """Strip E2E probe entries (Starfall E2E Local / 127.0.0.1:25577-25585) from servers.dat backup."""
    if raw is None:
        return None
    try:
        is_gz = raw[:2] == b"\x1f\x8b"
        if is_gz:
            with gzip.GzipFile(fileobj=io.BytesIO(raw), mode="rb") as gz:
                nbt_file = nbtlib.File.parse(gz)
        else:
            nbt_file = nbtlib.File.parse(io.BytesIO(raw))
    except Exception:
        return raw

    servers = nbt_file.get("servers")
    if not isinstance(servers, list):
        return raw
    kept = []
    removed = False
    for entry in servers:
        name = str(entry.get("name", "")) if hasattr(entry, "get") else ""
        ip = str(entry.get("ip", "")).strip() if hasattr(entry, "get") else ""
        if name == "Starfall E2E Local" or _E2E_SERVER_ADDR_RE.match(ip):
            removed = True
            continue
        kept.append(entry)
    if not removed:
        return raw
    clean_file = nbtlib.File({"servers": nbtlib.List(kept)})
    out_buf = io.BytesIO()
    if is_gz:
        with gzip.GzipFile(fileobj=out_buf, mode="wb") as gz:
            clean_file.write(gz)
    else:
        clean_file.write(out_buf)
    return out_buf.getvalue()


def _sanitize_options_txt_bytes(raw: Optional[bytes]) -> Optional[bytes]:
    """Normalize stale 1280x720 options.txt backup to 1920x1080 so crashed 720p runs never persist."""
    if raw is None:
        return None
    text = raw.decode("utf-8", errors="replace")
    lines = text.splitlines()
    if "overrideWidth:1280" in lines and "overrideHeight:720" in lines:
        out = []
        for ln in lines:
            if ln == "overrideWidth:1280":
                out.append("overrideWidth:1920")
            elif ln == "overrideHeight:720":
                out.append("overrideHeight:1080")
            else:
                out.append(ln)
        return ("\n".join(out) + "\n").encode("utf-8")
    return raw


class PrismClientRunner:
    """Manages real PrismLauncher client runs with 100% deterministic restore in finally:."""

    def __init__(
        self,
        *,
        server_addr: str = f"{TEST_SERVER_HOST}:{TEST_SERVER_PORT}",
        account: str = TEST_PLAYER_P1,
        run_id: str | None = None,
    ) -> None:
        self.server_addr = server_addr
        self.account = account
        self.run_id = run_id or f"cli_{int(time.time())}"
        self._proc: Optional[subprocess.Popen[str]] = None
        self._tracked_pids: set[int] = set()
        self._pre_launch_java_pids: set[int] = set()
        self._backups: dict[str, Any] = {}
        self._active = False
        self._preexisting_shots: set[str] = set()
        self._launch_time: float = 0.0
        self._log_line_offset: int = 0
        self._lock_fh: Optional[IO[bytes]] = None
        self._e2e_added_mods: list[str] = []

    @property
    def tracked_pids(self) -> set[int]:
        return set(self._tracked_pids)

    def _capture_spawned_client_pids(self) -> None:
        for proc in list_windows_java_processes():
            pid_raw = proc.get("ProcessId")
            if pid_raw is None:
                continue
            try:
                pid = int(pid_raw)
            except (TypeError, ValueError):
                continue
            if pid in self._pre_launch_java_pids:
                continue
            cmd_low = str(proc.get("CommandLine") or "").lower()
            exe_low = str(proc.get("ExecutablePath") or "").lower()
            if _is_protected_java(pid, cmd_low, exe_low):
                continue
            if "nogui" in cmd_low or "win_args.txt" in cmd_low:
                continue
            if "org.prismlauncher.entrypoint" in cmd_low or f"-dstarfall.e2e.run_id={self.run_id.lower()}" in cmd_low:
                self._tracked_pids.add(pid)

    def _backup_prism_state(self) -> None:
        cfg_path = PRISM_INSTANCE_ROOT / "instance.cfg"
        servers_dat = PRISM_MINECRAFT_DIR / "servers.dat"
        servers_dat_old = PRISM_MINECRAFT_DIR / "servers.dat_old"
        options_txt = PRISM_MINECRAFT_DIR / "options.txt"
        sidecar_jar = PRISM_MINECRAFT_DIR / "mods" / "starfall_structurize_bridge-1.0.0.jar"
        keybinds_json = PRISM_MINECRAFT_DIR / "config" / "starfall_keybinds_v5.json"
        default_keys_txt = PRISM_MINECRAFT_DIR / "config" / "defaultoptions" / "keybindings.txt"
        roadweaver_cfg = PRISM_MINECRAFT_DIR / "config" / "roadweaver" / "roadweaver.json"
        soundphys_cfg = PRISM_MINECRAFT_DIR / "config" / "sound_physics_remastered" / "soundphysics.properties"
        enhancedai_cfg = PRISM_MINECRAFT_DIR / "config" / "enhancedai" / "server.toml"
        create_common_cfg = PRISM_MINECRAFT_DIR / "config" / "create-common.toml"
        hordes_common_cfg = PRISM_MINECRAFT_DIR / "config" / "hordes-common.toml"
        improvedmobs_cfg = PRISM_MINECRAFT_DIR / "config" / "improvedmobs" / "common.toml"
        improvedmobs_cli_cfg = PRISM_MINECRAFT_DIR / "config" / "improvedmobs" / "client.toml"
        playerrevive_cfg = PRISM_MINECRAFT_DIR / "config" / "playerrevive.json"
        cli_scripts_dir = PRISM_MINECRAFT_DIR / "kubejs" / "client_scripts"
        srv_scripts_dir = PRISM_MINECRAFT_DIR / "kubejs" / "server_scripts"
        startup_scripts_dir = PRISM_MINECRAFT_DIR / "kubejs" / "startup_scripts"
        assets_dir = PRISM_MINECRAFT_DIR / "kubejs" / "assets"
        ss_dir = PRISM_MINECRAFT_DIR / "screenshots"

        self._preexisting_shots = (
            {f for f in os.listdir(win_long_path(ss_dir)) if f.endswith(".png")}
            if is_dir(ss_dir)
            else set()
        )

        self._backups = {
            "instance.cfg": _sanitize_instance_cfg_bytes(_read_bytes_long(cfg_path)),
            "servers.dat": _sanitize_servers_dat_bytes(_read_bytes_long(servers_dat)),
            "servers.dat_old": _sanitize_servers_dat_bytes(_read_bytes_long(servers_dat_old)),
            "options.txt": _sanitize_options_txt_bytes(_read_bytes_long(options_txt)),
            "sidecar_jar": _read_bytes_long(sidecar_jar),
            "keybinds_json": _read_bytes_long(keybinds_json),
            "default_keys_txt": _read_bytes_long(default_keys_txt),
            "roadweaver_cfg": _read_bytes_long(roadweaver_cfg),
            "soundphys_cfg": _read_bytes_long(soundphys_cfg),
            "enhancedai_cfg": _read_bytes_long(enhancedai_cfg),
            "create_common_cfg": _read_bytes_long(create_common_cfg),
            "hordes_common_cfg": _read_bytes_long(hordes_common_cfg),
            "improvedmobs_cfg": _read_bytes_long(improvedmobs_cfg),
            "improvedmobs_cli_cfg": _read_bytes_long(improvedmobs_cli_cfg),
            "playerrevive_cfg": _read_bytes_long(playerrevive_cfg),
            "client_scripts": _snapshot_tree_bytes(cli_scripts_dir),
            "server_scripts": _snapshot_tree_bytes(srv_scripts_dir),
            "startup_scripts": _snapshot_tree_bytes(startup_scripts_dir),
            "kubejs_assets": _snapshot_tree_bytes(assets_dir),
        }

    def _acquire_instance_lock(self) -> None:
        if self._lock_fh is not None:
            return
        ensure_dir(_PRISM_LOCK_PATH.parent)
        fh = open(win_long_path(_PRISM_LOCK_PATH), "a+b")
        try:
            fh.seek(0, os.SEEK_END)
            if fh.tell() == 0:
                fh.write(b"1")
                fh.flush()
            fh.seek(0)
            if msvcrt is not None:
                msvcrt.locking(fh.fileno(), msvcrt.LK_NBLCK, 1)
            elif fcntl is not None:
                fcntl.flock(fh.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            fh.close()
            raise RuntimeError(
                f"Another PrismClientRunner instance holds lock {_PRISM_LOCK_PATH}: {exc}"
            ) from exc
        self._lock_fh = fh

    def _release_instance_lock(self) -> None:
        fh = self._lock_fh
        self._lock_fh = None
        if fh is None:
            return
        try:
            fh.seek(0)
            if msvcrt is not None:
                msvcrt.locking(fh.fileno(), msvcrt.LK_UNLCK, 1)
            elif fcntl is not None:
                fcntl.flock(fh.fileno(), fcntl.LOCK_UN)
        except OSError:
            pass
        try:
            fh.close()
        except OSError:
            pass

    def _assert_no_non_e2e_client_jvm(self) -> None:
        for proc in list_windows_java_processes():
            pid_raw = proc.get("ProcessId")
            if pid_raw is None:
                continue
            try:
                pid = int(pid_raw)
            except (TypeError, ValueError):
                continue
            if pid in self._tracked_pids:
                continue
            cmd_low = str(proc.get("CommandLine") or "").lower()
            exe_low = str(proc.get("ExecutablePath") or "").lower()
            if _is_protected_java(pid, cmd_low, exe_low):
                continue
            if "nogui" in cmd_low or "win_args.txt" in cmd_low:
                continue
            if TEST_JVM_MARKER.lower() in cmd_low:
                continue
            if (
                "prismlauncher" in cmd_low
                or "2026_starfall_bastion" in cmd_low
                or "net.minecraft" in cmd_low
                or "cpw.mods.bootstraplauncher" in cmd_low
            ):
                raise RuntimeError(
                    f"Non-E2E Minecraft client JVM already running (PID={pid}); aborting to avoid collision."
                )

    def _close_idle_prism_gui(self, *, wait_sec: float = 5.0) -> None:
        self._assert_no_non_e2e_client_jvm()
        prism_procs = list_windows_prism_processes()
        if not prism_procs:
            return
        # Ensure no E2E MC client JVM is still attached before terminating Prism GUI
        for proc in list_windows_java_processes():
            pid_raw = proc.get("ProcessId")
            if pid_raw is None:
                continue
            pid = int(pid_raw)
            cmd_low = str(proc.get("CommandLine") or "").lower()
            exe_low = str(proc.get("ExecutablePath") or "").lower()
            if _is_protected_java(pid, cmd_low, exe_low):
                continue
            if "nogui" not in cmd_low and "win_args.txt" not in cmd_low and TEST_JVM_MARKER.lower() in cmd_low:
                raise RuntimeError(f"E2E client JVM (PID={pid}) still active while closing Prism GUI.")

        for p in prism_procs:
            pid_raw = p.get("ProcessId")
            if pid_raw is None:
                continue
            try:
                pid = int(pid_raw)
                subprocess.run(
                    ["taskkill", "/PID", str(pid), "/T", "/F"],
                    capture_output=True,
                    text=True,
                    encoding="utf-8",
                    errors="replace",
                    timeout=10,
                    creationflags=_CREATE_NO_WINDOW,
                )
            except (TypeError, ValueError, OSError, subprocess.SubprocessError):
                pass
        deadline = time.monotonic() + wait_sec
        while time.monotonic() < deadline:
            if not list_windows_prism_processes():
                return
            time.sleep(0.25)
        if list_windows_prism_processes():
            raise RuntimeError("Failed to close idle prismlauncher.exe GUI before instance.cfg mutation.")

    def _patch_prism_for_e2e(
        self,
        *,
        capture_visual_qa: bool,
        inject_probe: bool,
        shot_ids: list[str] | set[str] | None = None,
    ) -> None:
        # 1. Disable PreLaunchCommand packwiz auto-overwrite, enforce 1920x1080 window under [General], and tag JVM
        cfg_path = PRISM_INSTANCE_ROOT / "instance.cfg"
        raw_cfg = read_text_utf8(cfg_path)
        new_lines: list[str] = []
        in_general = False
        seen_general = False
        seen_override = False
        seen_jvm = False
        seen_owin = False
        seen_ww = False
        seen_wh = False
        seen_prelaunch = False

        def _flush_general_defaults() -> None:
            nonlocal seen_override, seen_jvm, seen_owin, seen_ww, seen_wh, seen_prelaunch
            if not seen_override:
                new_lines.append("OverrideCommands=false")
                seen_override = True
            if not seen_jvm:
                new_lines.append(
                    f'JvmArgs="-XX:+UseG1GC -Dstarfall.tests_e2e=1 -Dstarfall.e2e.run_id={self.run_id} '
                    f'-Dstarfall.e2e.autoReconnectAddr={self.server_addr}"'
                )
                seen_jvm = True
            if not seen_owin:
                new_lines.append("OverrideWindow=true")
                seen_owin = True
            if not seen_ww:
                new_lines.append("MinecraftWinWidth=1920")
                seen_ww = True
            if not seen_wh:
                new_lines.append("MinecraftWinHeight=1080")
                seen_wh = True
            if not seen_prelaunch:
                new_lines.append(_CLEAN_PRELAUNCH_CMD)
                seen_prelaunch = True

        for ln in raw_cfg.splitlines():
            stripped = ln.strip()
            if stripped.startswith("["):
                if in_general:
                    _flush_general_defaults()
                in_general = (stripped == "[General]")
                if in_general:
                    seen_general = True
                new_lines.append(ln)
                continue
            if in_general or not seen_general:
                if ln.startswith("OverrideCommands="):
                    new_lines.append("OverrideCommands=false")
                    seen_override = True
                    continue
                if ln.startswith("JvmArgs="):
                    new_lines.append(
                        f'JvmArgs="-XX:+UseG1GC -Dstarfall.tests_e2e=1 -Dstarfall.e2e.run_id={self.run_id} '
                        f'-Dstarfall.e2e.autoReconnectAddr={self.server_addr}"'
                    )
                    seen_jvm = True
                    continue
                if ln.startswith("OverrideWindow="):
                    new_lines.append("OverrideWindow=true")
                    seen_owin = True
                    continue
                if ln.startswith("MinecraftWinWidth="):
                    new_lines.append("MinecraftWinWidth=1920")
                    seen_ww = True
                    continue
                if ln.startswith("MinecraftWinHeight="):
                    new_lines.append("MinecraftWinHeight=1080")
                    seen_wh = True
                    continue
                if ln.startswith("PreLaunchCommand="):
                    seen_prelaunch = True
            new_lines.append(ln)
        if not seen_general:
            new_lines.insert(0, "[General]")
        if in_general or not seen_general:
            _flush_general_defaults()
        else:
            # Ensure defaults were flushed if raw_cfg had [General] followed by another section
            _flush_general_defaults()
        write_text_utf8(cfg_path, "\n".join(new_lines) + "\n")

        # 2. Differential sync of 03_instance/client/mods + sidecar + KubeJS scripts/assets + key configs into Prism
        self._e2e_added_mods = []
        mods_src_dir = SOURCE_CLIENT_DIR / "mods"
        mods_dst_dir = PRISM_MINECRAFT_DIR / "mods"
        mods_bak_dir = PRISM_INSTANCE_ROOT / "_e2e_mods_backup"
        ensure_dir(mods_dst_dir)
        if is_dir(mods_src_dir):
            src_mods = {
                fn: (mods_src_dir / fn)
                for fn in os.listdir(win_long_path(mods_src_dir))
                if is_file(mods_src_dir / fn)
            }
            for fn in os.listdir(win_long_path(mods_dst_dir)):
                dst_f = mods_dst_dir / fn
                if fn == "starfall_structurize_bridge-1.0.0.jar" or not is_file(dst_f):
                    continue
                src_f = src_mods.get(fn)
                need_bak = (src_f is None) or (os.path.getsize(win_long_path(dst_f)) != os.path.getsize(win_long_path(src_f)))
                if need_bak:
                    ensure_dir(mods_bak_dir)
                    bak_f = mods_bak_dir / fn
                    if not is_file(bak_f):
                        shutil.move(win_long_path(dst_f), win_long_path(bak_f))
                    else:
                        os.remove(win_long_path(dst_f))
            for fn, src_f in src_mods.items():
                if fn == "starfall_structurize_bridge-1.0.0.jar":
                    continue
                dst_f = mods_dst_dir / fn
                if not is_file(dst_f):
                    copy_file_long(src_f, dst_f)
                    self._e2e_added_mods.append(fn)

        src_jar = SOURCE_CLIENT_DIR / "mods" / "starfall_structurize_bridge-1.0.0.jar"
        if is_file(src_jar):
            copy_file_long(src_jar, PRISM_MINECRAFT_DIR / "mods" / "starfall_structurize_bridge-1.0.0.jar")

        for folder in ("client_scripts", "server_scripts", "startup_scripts", "assets"):
            src_sub = SOURCE_CLIENT_DIR / "kubejs" / folder
            dst_sub = PRISM_MINECRAFT_DIR / "kubejs" / folder
            if is_dir(src_sub):
                snap = _snapshot_tree_bytes(src_sub)
                _restore_tree_bytes(dst_sub, snap)

        for rel_cfg in (
            ("defaultoptions", "keybindings.txt"),
            ("roadweaver", "roadweaver.json"),
            ("sound_physics_remastered", "soundphysics.properties"),
            ("enhancedai", "server.toml"),
            ("create-common.toml",),
            ("hordes-common.toml",),
            ("improvedmobs", "common.toml"),
            ("improvedmobs", "client.toml"),
            ("playerrevive.json",),
        ):
            src_cfg = SOURCE_CLIENT_DIR.joinpath("config", *rel_cfg)
            dst_cfg = PRISM_MINECRAFT_DIR.joinpath("config", *rel_cfg)
            if is_file(src_cfg):
                copy_file_long(src_cfg, dst_cfg)

        # 3. Ensure servers.dat includes isolated 127.0.0.1:25577 entry
        servers_dat = PRISM_MINECRAFT_DIR / "servers.dat"
        srv_entry = nbtlib.Compound(
            {
                "ip": nbtlib.String(self.server_addr),
                "name": nbtlib.String("Starfall E2E Local"),
                "acceptTextures": nbtlib.Byte(1),
            }
        )
        nbt_file = nbtlib.File({"servers": nbtlib.List([srv_entry])})
        ensure_dir(servers_dat.parent)
        nbt_file.save(win_long_path(servers_dat))

        # 4. Ensure stable window & pauseOnLostFocus=false in options.txt
        opt_path = PRISM_MINECRAFT_DIR / "options.txt"
        if is_file(opt_path):
            opt_lines = read_text_utf8(opt_path).splitlines()
            updates = {
                "pauseOnLostFocus": "false",
                "fullscreen": "false",
                "overrideWidth": "1920",
                "overrideHeight": "1080",
                "lang": "zh_tw",
                "guiScale": "2",
            }
            out_opts: list[str] = []
            seen_keys: set[str] = set()
            for ln in opt_lines:
                if ":" in ln:
                    k, _v = ln.split(":", 1)
                    if k in updates:
                        out_opts.append(f"{k}:{updates[k]}")
                        seen_keys.add(k)
                        continue
                out_opts.append(ln)
            for k, v in updates.items():
                if k not in seen_keys:
                    out_opts.append(f"{k}:{v}")
            write_text_utf8(opt_path, "\n".join(out_opts) + "\n")

        # 5. Inject temporary client probe script if requested
        if inject_probe:
            probe_path = PRISM_MINECRAFT_DIR / "kubejs" / "client_scripts" / PROBE_CLI_FILENAME
            write_text_utf8(
                probe_path,
                build_client_probe_js(
                    capture_visual_qa=capture_visual_qa,
                    shot_ids=shot_ids,
                ),
            )

    def _restore_prism_state(self) -> None:
        if not self._backups:
            return
        cfg_path = PRISM_INSTANCE_ROOT / "instance.cfg"
        servers_dat = PRISM_MINECRAFT_DIR / "servers.dat"
        servers_dat_old = PRISM_MINECRAFT_DIR / "servers.dat_old"
        options_txt = PRISM_MINECRAFT_DIR / "options.txt"
        sidecar_jar = PRISM_MINECRAFT_DIR / "mods" / "starfall_structurize_bridge-1.0.0.jar"
        keybinds_json = PRISM_MINECRAFT_DIR / "config" / "starfall_keybinds_v5.json"
        default_keys_txt = PRISM_MINECRAFT_DIR / "config" / "defaultoptions" / "keybindings.txt"
        roadweaver_cfg = PRISM_MINECRAFT_DIR / "config" / "roadweaver" / "roadweaver.json"
        soundphys_cfg = PRISM_MINECRAFT_DIR / "config" / "sound_physics_remastered" / "soundphysics.properties"
        enhancedai_cfg = PRISM_MINECRAFT_DIR / "config" / "enhancedai" / "server.toml"
        create_common_cfg = PRISM_MINECRAFT_DIR / "config" / "create-common.toml"
        hordes_common_cfg = PRISM_MINECRAFT_DIR / "config" / "hordes-common.toml"
        improvedmobs_cfg = PRISM_MINECRAFT_DIR / "config" / "improvedmobs" / "common.toml"
        improvedmobs_cli_cfg = PRISM_MINECRAFT_DIR / "config" / "improvedmobs" / "client.toml"
        playerrevive_cfg = PRISM_MINECRAFT_DIR / "config" / "playerrevive.json"

        single_files = [
            ("instance.cfg", cfg_path),
            ("servers.dat", servers_dat),
            ("servers.dat_old", servers_dat_old),
            ("options.txt", options_txt),
            ("sidecar_jar", sidecar_jar),
            ("keybinds_json", keybinds_json),
            ("default_keys_txt", default_keys_txt),
            ("roadweaver_cfg", roadweaver_cfg),
            ("soundphys_cfg", soundphys_cfg),
            ("enhancedai_cfg", enhancedai_cfg),
            ("create_common_cfg", create_common_cfg),
            ("hordes_common_cfg", hordes_common_cfg),
            ("improvedmobs_cfg", improvedmobs_cfg),
            ("improvedmobs_cli_cfg", improvedmobs_cli_cfg),
            ("playerrevive_cfg", playerrevive_cfg),
        ]
        for key, target in single_files:
            raw = self._backups.get(key)
            if raw is not None:
                _write_bytes_long(target, raw)
            elif is_file(target):
                os.remove(win_long_path(target))

        mods_dst_dir = PRISM_MINECRAFT_DIR / "mods"
        for fn in self._e2e_added_mods:
            added_f = mods_dst_dir / fn
            if is_file(added_f):
                os.remove(win_long_path(added_f))
        self._e2e_added_mods = []
        mods_bak_dir = PRISM_INSTANCE_ROOT / "_e2e_mods_backup"
        if is_dir(mods_bak_dir):
            for fn in os.listdir(win_long_path(mods_bak_dir)):
                bak_f = mods_bak_dir / fn
                dst_f = mods_dst_dir / fn
                if is_file(bak_f):
                    if is_file(dst_f):
                        os.remove(win_long_path(dst_f))
                    shutil.move(win_long_path(bak_f), win_long_path(dst_f))
            try:
                os.rmdir(win_long_path(mods_bak_dir))
            except OSError:
                pass

        _restore_tree_bytes(PRISM_MINECRAFT_DIR / "kubejs" / "client_scripts", self._backups.get("client_scripts", {}))
        _restore_tree_bytes(PRISM_MINECRAFT_DIR / "kubejs" / "server_scripts", self._backups.get("server_scripts", {}))
        _restore_tree_bytes(PRISM_MINECRAFT_DIR / "kubejs" / "startup_scripts", self._backups.get("startup_scripts", {}))
        _restore_tree_bytes(PRISM_MINECRAFT_DIR / "kubejs" / "assets", self._backups.get("kubejs_assets", {}))

        # Remove any temp _e2e_* saves or screenshots created during run
        saves_dir = PRISM_MINECRAFT_DIR / "saves"
        if is_dir(saves_dir):
            for entry in os.listdir(win_long_path(saves_dir)):
                if entry.startswith("_e2e_"):
                    ep = saves_dir / entry
                    if is_dir(ep):
                        from safety import rmtree_long
                        rmtree_long(ep)

        ss_dir = PRISM_MINECRAFT_DIR / "screenshots"
        if is_dir(ss_dir):
            for fn in os.listdir(win_long_path(ss_dir)):
                if fn.endswith(".png") and fn not in self._preexisting_shots:
                    os.remove(win_long_path(ss_dir / fn))

        self._backups = {}

    def __enter__(self) -> "PrismClientRunner":
        self.prepare()
        return self

    def __exit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
        self.cleanup()

    def prepare(
        self,
        *,
        capture_visual_qa: bool = False,
        inject_probe: bool = True,
        shot_ids: list[str] | set[str] | None = None,
    ) -> None:
        if not path_exists(PRISM_EXE):
            raise FileNotFoundError(f"PrismLauncher executable not found: {PRISM_EXE}")
        if not is_dir(PRISM_MINECRAFT_DIR):
            raise FileNotFoundError(f"Prism instance minecraft dir not found: {PRISM_MINECRAFT_DIR}")
        self._acquire_instance_lock()
        try:
            self._close_idle_prism_gui(wait_sec=5.0)
            if not self._active:
                self._backup_prism_state()
                self._active = True
            self._patch_prism_for_e2e(
                capture_visual_qa=capture_visual_qa,
                inject_probe=inject_probe,
                shot_ids=shot_ids,
            )
        except Exception:
            if not self._active:
                self._release_instance_lock()
            raise

    def launch(self) -> None:
        if not self._active:
            self.prepare()
        else:
            self._assert_no_non_e2e_client_jvm()
        # Clear any orphaned E2E Prism client JVM from this run/marker before launching
        kill_test_java(
            tracked_pids=self._tracked_pids,
            run_id=self.run_id,
            include_prism_client=True,
            client_only=True,
            wait_seconds=0.5,
        )
        # Ensure no stale prismlauncher.exe GUI intercepts --launch IPC with cached INI settings
        self._close_idle_prism_gui(wait_sec=5.0)
        self._pre_launch_java_pids = {
            int(p["ProcessId"])
            for p in list_windows_java_processes()
            if p.get("ProcessId") is not None
        }
        log_path = PRISM_MINECRAFT_DIR / "logs" / "latest.log"
        self._launch_time = time.time()
        self._log_line_offset = len(read_text_utf8(log_path).splitlines()) if is_file(log_path) else 0
        cmd = [
            str(PRISM_EXE),
            "--launch",
            PRISM_INSTANCE_NAME,
            "--server",
            self.server_addr,
            "--profile",
            self.account,
        ]
        self._proc = subprocess.Popen(
            cmd,
            cwd=str(PRISM_MINECRAFT_DIR),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            text=True,
            creationflags=_CREATE_NO_WINDOW,
        )
        self._tracked_pids.add(int(self._proc.pid))

    def wait_for_server_join(
        self,
        server: IsolatedServerManager,
        *,
        since_cursor: int = 0,
        timeout_sec: float = 180.0,
    ) -> bool:
        log_path = PRISM_MINECRAFT_DIR / "logs" / "latest.log"
        deadline = time.monotonic() + timeout_sec
        join_pat = rf"{self.account}.*joined the game"
        while time.monotonic() < deadline:
            rem = max(0.2, min(1.5, deadline - time.monotonic()))
            line = server.wait_for_log(join_pat, timeout=rem, since_cursor=since_cursor)
            if line is not None:
                self._capture_spawned_client_pids()
                return True
            if is_file(log_path):
                try:
                    mtime = os.stat(win_long_path(log_path)).st_mtime
                    if mtime >= self._launch_time - 1.0:
                        lines = read_text_utf8(log_path).splitlines()
                        start_idx = self._log_line_offset if len(lines) >= self._log_line_offset else 0
                        recent = "\n".join(lines[start_idx:])
                        if (
                            "[EARLYDISPLAY/]: ERROR DISPLAY" in recent
                            or "Failed to initialize the mod loading system and display" in recent
                            or "---- Minecraft Crash Report ----" in recent
                        ):
                            raise RuntimeError(
                                "Prism client aborted during window/mod init before joining server "
                                "(check if primary DisplayPort monitors are in Windows DPMS sleep): "
                                + recent[-320:].replace("\n", " | ")
                            )
                except OSError:
                    pass
        return False

    def wait_for_client_log_marker(self, marker: str, *, timeout_sec: float = 180.0) -> Optional[str]:
        log_path = PRISM_MINECRAFT_DIR / "logs" / "latest.log"
        deadline = time.monotonic() + timeout_sec
        while time.monotonic() < deadline:
            if is_file(log_path):
                mtime = os.stat(win_long_path(log_path)).st_mtime
                if mtime >= self._launch_time - 1.0:
                    lines = read_text_utf8(log_path).splitlines()
                    # If latest.log was truncated/rotated for new launch, read from 0
                    start_idx = self._log_line_offset if len(lines) >= self._log_line_offset else 0
                    for ln in lines[start_idx:]:
                        if marker in ln:
                            return ln
            time.sleep(0.5)
        return None

    def collect_screenshots(self, dest_dir: Path | None = None) -> list[Path]:
        target_dir = dest_dir or SCREENSHOTS_DIR
        ensure_dir(target_dir)
        ss_dir = PRISM_MINECRAFT_DIR / "screenshots"
        copied: list[Path] = []
        if not is_dir(ss_dir):
            return copied
        for fn in sorted(os.listdir(win_long_path(ss_dir))):
            if fn.endswith(".png") and fn not in self._preexisting_shots:
                src = ss_dir / fn
                deadline = time.monotonic() + 5.0
                while time.monotonic() < deadline:
                    try:
                        if os.path.getsize(win_long_path(src)) > 0:
                            break
                    except OSError:
                        pass
                    time.sleep(0.2)
                dst = copy_file_long(src, target_dir / fn)
                copied.append(dst)
        return copied

    def read_client_latest_log(self) -> str:
        log_path = PRISM_MINECRAFT_DIR / "logs" / "latest.log"
        if is_file(log_path):
            return read_text_utf8(log_path)
        return ""

    def stop_client(self, *, wait_seconds: float = 2.0) -> list[int]:
        if self._launch_time > 0.0:
            self._capture_spawned_client_pids()
        killed = kill_test_java(
            tracked_pids=self._tracked_pids,
            run_id=self.run_id,
            include_prism_client=True,
            client_only=True,
            wait_seconds=wait_seconds,
        )
        if self._proc is not None:
            try:
                if self._proc.poll() is None:
                    self._proc.terminate()
            except OSError:
                pass
            self._proc = None
        return killed

    def cleanup(self) -> None:
        try:
            self.stop_client(wait_seconds=2.5)
            # Wait briefly for spawned prismlauncher.exe to flush and exit, then close idle GUI before restoring
            deadline = time.monotonic() + 3.0
            while time.monotonic() < deadline:
                if not list_windows_prism_processes():
                    break
                time.sleep(0.25)
            self._close_idle_prism_gui(wait_sec=4.0)
        finally:
            try:
                cfg_bak = self._backups.get("instance.cfg")
                self._restore_prism_state()
                if cfg_bak is not None:
                    cfg_path = PRISM_INSTANCE_ROOT / "instance.cfg"
                    if _read_bytes_long(cfg_path) != cfg_bak:
                        _write_bytes_long(cfg_path, cfg_bak)
                # Re-verify restored instance.cfg & servers.dat on disk are clean
                cfg_path = PRISM_INSTANCE_ROOT / "instance.cfg"
                if is_file(cfg_path):
                    cfg_txt = read_text_utf8(cfg_path)
                    if "-Dstarfall.tests_e2e=1" in cfg_txt or "OverrideCommands=false" in cfg_txt:
                        clean_bytes = _sanitize_instance_cfg_bytes(_read_bytes_long(cfg_path))
                        if clean_bytes is not None:
                            _write_bytes_long(cfg_path, clean_bytes)
                srv_dat = PRISM_MINECRAFT_DIR / "servers.dat"
                if is_file(srv_dat):
                    clean_srv = _sanitize_servers_dat_bytes(_read_bytes_long(srv_dat))
                    if clean_srv is not None and clean_srv != _read_bytes_long(srv_dat):
                        _write_bytes_long(srv_dat, clean_srv)
                self._active = False
            finally:
                self._release_instance_lock()
