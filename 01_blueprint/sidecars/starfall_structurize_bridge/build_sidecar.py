"""Repeatable JDK 21 build script for the starfall_structurize_bridge NeoForge sidecar."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from typing import Any, Sequence
import zipfile

SIDECAR_DIR = Path(__file__).resolve().parent
BP_DIR = SIDECAR_DIR.parent.parent
PACK_ROOT = BP_DIR.parent
FACTORY_ROOT = PACK_ROOT.parent.parent if PACK_ROOT.parent.name == "packs" else PACK_ROOT
TOOLS_DIR = PACK_ROOT / "tools"
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from utils import (  # noqa: E402
    configure_utf8_stdio,
    copy_file_long,
    ensure_dir,
    get_tool_cache_dir,
    read_json_utf8,
    scan_local_java_paths,
    win_long_path,
    write_json_utf8,
)

JAR_NAME = "starfall_structurize_bridge-1.0.0.jar"
FIXED_ZIP_TIME = (2026, 1, 1, 0, 0, 0)


def read_text_safe(path: Path) -> str:
    try:
        with open(win_long_path(path), "r", encoding="utf-8", errors="replace") as fh:
            return fh.read()
    except OSError:
        return ""


def find_jdk21_javac() -> str:
    """Locate JDK 21 javac executable."""
    exe_name = "javac.exe" if os.name == "nt" else "javac"
    java_home = os.environ.get("JAVA_HOME", "").strip()
    if java_home:
        cand = Path(java_home) / "bin" / exe_name
        rel_file = Path(java_home) / "release"
        # JAVA_HOME often points at JDK 17 on this machine; only accept it when it really is 21.
        is_21 = os.path.isfile(win_long_path(rel_file)) and 'JAVA_VERSION="21' in read_text_safe(rel_file)
        if is_21 and os.path.isfile(win_long_path(cand)):
            return str(cand)

    try:
        java_info = scan_local_java_paths()
        jdk21_java = str(java_info.get("jdk_21") or "").strip()
        if jdk21_java:
            cand = Path(jdk21_java).parent / exe_name
            if os.path.isfile(win_long_path(cand)):
                return str(cand)
    except Exception:
        pass

    localappdata = os.environ.get("LOCALAPPDATA", "").strip()
    if localappdata:
        cand = Path(localappdata) / "Programs" / "EclipseAdoptium" / "jdk-21" / "bin" / exe_name
        if os.path.isfile(win_long_path(cand)):
            return str(cand)

    found = shutil.which("javac")
    if found and os.path.isfile(win_long_path(found)):
        return str(Path(found).resolve())

    raise FileNotFoundError("JDK 21 javac not found. Set JAVA_HOME or install EclipseAdoptium jdk-21.")


def _collect_classpath_jars() -> list[str]:
    """Collect Minecraft 1.21.1, NeoForge 21.1.268, LWJGL, and mod dependency jars."""
    raw_jars: list[Path] = []

    client_libs = PACK_ROOT / "03_instance" / "client" / "libraries"
    if os.path.isdir(win_long_path(client_libs)):
        for p in sorted(client_libs.rglob("*.jar")):
            name_low = p.name.lower()
            if "natives" in name_low or name_low.endswith("-slim.jar") or name_low == "minecraft-1.21.1-client.jar":
                continue
            raw_jars.append(p)

    prism_env = os.environ.get("PRISM_LIBRARIES", "").strip()
    appdata = os.environ.get("APPDATA", "").strip()
    prism_libs = Path(prism_env) if prism_env else (Path(appdata) / "PrismLauncher" / "libraries" if appdata else None)
    if prism_libs is not None and os.path.isdir(win_long_path(prism_libs)):
        mc_client_dir = prism_libs / "net" / "minecraft" / "client"
        if os.path.isdir(win_long_path(mc_client_dir)):
            for p in sorted(mc_client_dir.rglob("*.jar")):
                nl = p.name.lower()
                if nl.endswith("-srg.jar") or nl.endswith("-extra.jar"):
                    raw_jars.append(p)
        nf_dir = prism_libs / "net" / "neoforged" / "neoforge" / "21.1.268"
        if os.path.isdir(win_long_path(nf_dir)):
            for p in sorted(nf_dir.glob("*.jar")):
                raw_jars.append(p)
        allow_tokens = (
            "lwjgl-glfw",
            "lwjgl/3.3",
            "joml",
            "datafixerupper",
            "authlib",
            "brigadier",
            "guava",
            "gson",
            "slf4j",
            "fastutil",
            "commons",
            "annotations",
            "fancymodloader",
            "/bus/",
            "mergetool",
        )
        for p in sorted(prism_libs.rglob("*.jar")):
            posix_low = p.as_posix().lower()
            name_low = p.name.lower()
            if "natives" in name_low or name_low.endswith("-slim.jar") or name_low == "minecraft-1.21.1-client.jar":
                continue
            if any(tok in posix_low for tok in allow_tokens):
                raw_jars.append(p)

    server_libs = PACK_ROOT / "03_instance" / "server" / "libraries"
    if os.path.isdir(win_long_path(server_libs)):
        for p in sorted(server_libs.rglob("*.jar")):
            name_low = p.name.lower()
            if "server-" in name_low or "neoforge-" in name_low or "natives" in name_low:
                continue
            raw_jars.append(p)

    mod_dirs = [
        PACK_ROOT / "03_instance" / "server" / "mods",
        PACK_ROOT / "03_instance" / "client" / "mods",
        FACTORY_ROOT / "_engine" / "_mod_cache",
    ]
    for mdir in mod_dirs:
        if os.path.isdir(win_long_path(mdir)):
            for p in sorted(mdir.glob("*.jar")):
                if p.name.lower().startswith("starfall_structurize_bridge"):
                    continue
                raw_jars.append(p)

    seen: set[str] = set()
    uniq: list[str] = []
    for p in raw_jars:
        if not os.path.isfile(win_long_path(p)):
            continue
        if p.name.lower().endswith("-installer.jar"):
            # The NeoForge installer shades an ancient gson that shadows gson-2.10.1 at compile time.
            continue
        posix = p.resolve().as_posix()
        if posix not in seen:
            seen.add(posix)
            uniq.append(posix)
    return uniq


def _compute_sha1(path: Path) -> str:
    h = hashlib.sha1()
    with open(win_long_path(path), "rb") as fh:
        while True:
            chunk = fh.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest().lower()


def _write_deterministic_jar(cls_dir: Path, toml_path: Path, dist_jar: Path) -> None:
    ensure_dir(dist_jar.parent)
    tmp_jar = dist_jar.with_suffix(".jar.tmp")
    entries: list[tuple[str, Path]] = [("META-INF/neoforge.mods.toml", toml_path)]
    mixins_json = SIDECAR_DIR / "starfall_structurize_bridge.mixins.json"
    if os.path.isfile(win_long_path(mixins_json)):
        entries.append(("starfall_structurize_bridge.mixins.json", mixins_json))
    ss_plugin = SIDECAR_DIR / "shouldersurfing_plugin.json"
    if os.path.isfile(win_long_path(ss_plugin)):
        entries.append(("shouldersurfing_plugin.json", ss_plugin))
    for cpath in sorted(cls_dir.rglob("*.class")):
        arc = cpath.relative_to(cls_dir).as_posix()
        entries.append((arc, cpath))
    entries.sort(key=lambda item: item[0])

    with zipfile.ZipFile(win_long_path(tmp_jar), "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for arc, src in entries:
            zinfo = zipfile.ZipInfo(arc, date_time=FIXED_ZIP_TIME)
            zinfo.compress_type = zipfile.ZIP_DEFLATED
            with open(win_long_path(src), "rb") as fh:
                zf.writestr(zinfo, fh.read())

    with zipfile.ZipFile(win_long_path(tmp_jar), "r") as zf:
        bad = zf.testzip()
        if bad is not None:
            raise RuntimeError(f"Corrupt jar entry in {tmp_jar}: {bad}")

    os.replace(win_long_path(tmp_jar), win_long_path(dist_jar))


def _compute_sidecar_input_fingerprint(java_srcs: list[Path], toml_path: Path) -> str:
    h = hashlib.sha256()
    meta_files = [
        Path(__file__).resolve(),
        toml_path,
        SIDECAR_DIR / "starfall_structurize_bridge.mixins.json",
        SIDECAR_DIR / "shouldersurfing_plugin.json",
        BP_DIR / "mod_list.json",
    ]
    for mf in meta_files:
        if os.path.isfile(win_long_path(mf)):
            rel = mf.name
            if mf.name == "mod_list.json":
                # Hash mod_list excluding our own sidecar sha1 entry so updating sha1 doesn't self-invalidate
                ml = read_json_utf8(mf)
                mods_clean = [
                    {k: v for k, v in m.items() if not (m.get("slug") == "starfall-structurize-bridge" and k == "sha1")}
                    for m in ml.get("mods", [])
                    if isinstance(m, dict)
                ]
                h.update(b"mod_list:")
                h.update(json.dumps(mods_clean, sort_keys=True).encode("utf-8"))
            else:
                h.update(f"M:{rel}:{_compute_sha1(mf)}\n".encode("utf-8"))
    for js in java_srcs:
        rel_j = js.relative_to(SIDECAR_DIR).as_posix()
        h.update(f"J:{rel_j}:{_compute_sha1(js)}\n".encode("utf-8"))
    return h.hexdigest()


def build_sidecar(
    *,
    sync_instances: bool = True,
    update_mod_list: bool = True,
    force: bool = False,
) -> dict[str, Any]:
    """Compile all sidecar Java sources, package jar, update mod_list.json sha1, and sync instances."""
    src_dir = SIDECAR_DIR / "src"
    toml_path = SIDECAR_DIR / "META-INF" / "neoforge.mods.toml"
    if not os.path.isfile(win_long_path(toml_path)):
        raise FileNotFoundError(f"Missing mods.toml: {toml_path}")

    java_srcs = sorted(src_dir.rglob("*.java"))
    if not java_srcs:
        raise FileNotFoundError(f"No .java files found under {src_dir}")

    dist_jar = SIDECAR_DIR / "dist" / JAR_NAME
    cache_path = get_tool_cache_dir(PACK_ROOT) / "sidecar_build_cache.json"
    input_fp = _compute_sidecar_input_fingerprint(java_srcs, toml_path)

    if not force and os.path.isfile(win_long_path(dist_jar)) and os.path.isfile(win_long_path(cache_path)):
        try:
            cached = read_json_utf8(cache_path)
            cur_jar_sha1 = _compute_sha1(dist_jar)
            if (
                isinstance(cached, dict)
                and cached.get("input_fingerprint") == input_fp
                and cached.get("jar_sha1") == cur_jar_sha1
            ):
                if update_mod_list:
                    mod_list_path = BP_DIR / "mod_list.json"
                    if os.path.isfile(win_long_path(mod_list_path)):
                        ml = read_json_utf8(mod_list_path)
                        dirty_ml = False
                        for m in ml.get("mods", []):
                            if isinstance(m, dict) and (
                                m.get("slug") == "starfall-structurize-bridge" or m.get("filename") == JAR_NAME
                            ):
                                if str(m.get("sha1") or "").lower() != cur_jar_sha1:
                                    m["sha1"] = cur_jar_sha1
                                    dirty_ml = True
                        if dirty_ml:
                            write_json_utf8(mod_list_path, ml)
                synced_c: list[str] = []
                if sync_instances:
                    for side in ("server", "client"):
                        mods_dir = PACK_ROOT / "03_instance" / side / "mods"
                        if os.path.isdir(win_long_path(mods_dir)):
                            dst = mods_dir / JAR_NAME
                            copy_file_long(dist_jar, dst)
                            synced_c.append(str(dst))
                return {
                    "ok": True,
                    "cached": True,
                    "java_files": len(java_srcs),
                    "class_files": int(cached.get("class_files") or 0),
                    "jar_path": str(dist_jar),
                    "size_bytes": os.path.getsize(win_long_path(dist_jar)),
                    "sha1": cur_jar_sha1,
                    "synced": synced_c,
                }
        except Exception:
            pass

    javac_exe = find_jdk21_javac()

    jars = _collect_classpath_jars()
    if not jars:
        raise RuntimeError("No classpath jars found for compiling starfall_structurize_bridge.")

    cls_dir = SIDECAR_DIR / "_build_cls"
    if os.path.exists(win_long_path(cls_dir)):
        shutil.rmtree(win_long_path(cls_dir))
    ensure_dir(cls_dir)

    # Extract jar-in-jar dependencies (e.g., SmartBrainLib inside tacz_turrets) for javac classpath only.
    nested_dir = cls_dir / "_nested_jars"
    ensure_dir(nested_dir)
    for jp in list(jars):
        if not jp.lower().endswith(".jar"):
            continue
        try:
            with zipfile.ZipFile(win_long_path(Path(jp)), "r") as zf:
                for name in zf.namelist():
                    low = name.lower()
                    if low.startswith("meta-inf/jars/") and low.endswith(".jar") and "smartbrainlib" in low:
                        out_jar = nested_dir / Path(name).name
                        with open(win_long_path(out_jar), "wb") as out_fh:
                            out_fh.write(zf.read(name))
                        jars.append(out_jar.resolve().as_posix())
        except Exception:
            pass

    dist_jar = SIDECAR_DIR / "dist" / JAR_NAME
    class_count = 0
    try:
        argfile = cls_dir / "args.txt"
        lines = [
            "--release 21",
            "-proc:none",
            "-encoding UTF-8",
            '-cp "' + os.pathsep.join(jars) + '"',
            '-d "' + cls_dir.resolve().as_posix() + '"',
        ]
        for js in java_srcs:
            lines.append('"' + js.resolve().as_posix() + '"')
        with open(win_long_path(argfile), "w", encoding="utf-8", newline="\n") as fh:
            fh.write("\n".join(lines) + "\n")

        proc = subprocess.run(
            [javac_exe, f"@{argfile}"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        if proc.stdout:
            print(proc.stdout.strip())
        if proc.stderr:
            print(proc.stderr.strip(), file=sys.stderr)
        if proc.returncode != 0:
            raise RuntimeError(f"javac failed with exit code {proc.returncode}")

        class_count = len(list(cls_dir.rglob("*.class")))
        _write_deterministic_jar(cls_dir, toml_path, dist_jar)
    finally:
        if os.path.exists(win_long_path(cls_dir)):
            shutil.rmtree(win_long_path(cls_dir), ignore_errors=True)

    sha1 = _compute_sha1(dist_jar)
    size_bytes = os.path.getsize(win_long_path(dist_jar))

    if update_mod_list:
        mod_list_path = BP_DIR / "mod_list.json"
        if os.path.isfile(win_long_path(mod_list_path)):
            ml = read_json_utf8(mod_list_path)
            updated = False
            for m in ml.get("mods", []):
                if isinstance(m, dict) and (
                    m.get("slug") == "starfall-structurize-bridge" or m.get("filename") == JAR_NAME
                ):
                    m["sha1"] = sha1
                    updated = True
            if updated:
                write_json_utf8(mod_list_path, ml)

    synced: list[str] = []
    if sync_instances:
        for side in ("server", "client"):
            mods_dir = PACK_ROOT / "03_instance" / side / "mods"
            if os.path.isdir(win_long_path(mods_dir)):
                dst = mods_dir / JAR_NAME
                copy_file_long(dist_jar, dst)
                synced.append(str(dst))

    try:
        write_json_utf8(
            cache_path,
            {
                "input_fingerprint": input_fp,
                "jar_sha1": sha1,
                "class_files": class_count,
                "java_files": len(java_srcs),
            },
        )
    except Exception:
        pass

    return {
        "ok": True,
        "cached": False,
        "java_files": len(java_srcs),
        "class_files": class_count,
        "jar_path": str(dist_jar),
        "size_bytes": size_bytes,
        "sha1": sha1,
        "synced": synced,
    }


def main(argv: Sequence[str] | None = None) -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Build starfall_structurize_bridge sidecar jar.")
    parser.add_argument("--no-sync", action="store_true", help="Do not copy jar into 03_instance/{server,client}/mods.")
    parser.add_argument("--no-modlist", action="store_true", help="Do not update sha1 in 01_blueprint/mod_list.json.")
    parser.add_argument("--force", action="store_true", help="Bypass input fingerprint cache and recompile unconditionally.")
    args = parser.parse_args(argv)

    res = build_sidecar(
        sync_instances=not args.no_sync,
        update_mod_list=not args.no_modlist,
        force=args.force,
    )
    print(f"[OK] build_sidecar: {json.dumps(res, ensure_ascii=False)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
