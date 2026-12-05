r"""Live-server update classes (hot / cold / client) and server fingerprints.

Shared by build_pack.py (writes fingerprints into config/starfall_build_meta.json)
and export_github_release.py (writes them + per-file classes into manifest.json).
The in-game updater (StarfallUpdateBridge.java + starfall_mod_update_bridge.js)
applies a release HOT (copy files + /reload, no restart) only when the release's
server_cold_fingerprint equals the running server's; otherwise it falls back to
the existing cold update (pending marker + restart).

Rules live in tools/update_classes.json. A path that matches no rule is COLD.
"""

from __future__ import annotations

import fnmatch
import hashlib
import os
from pathlib import Path
from typing import Any, Iterable

from utils import read_json_utf8, win_long_path

TOOLS_DIR = Path(__file__).resolve().parent
RULES_PATH = TOOLS_DIR / "update_classes.json"

MANAGED_OVERRIDE_TREES: tuple[str, ...] = (
    "kubejs",
    "config",
    "datapacks",
    "defaultconfigs",
    "blueprints",
    "resourcepacks",
    "shaderpacks",
    "tacz",
)

SERVER_SKIP_PREFIXES: tuple[str, ...] = (
    "kubejs/client_scripts/",
    "config/defaultoptions/",
    "config/defaultoptions-common.toml",
    "config/fancymenu/",
    "resourcepacks/",
    "shaderpacks/",
)

# Written by a running server/client, never part of the pack (kept out of zips and fingerprints).
RUNTIME_OUTPUT_PREFIXES: tuple[str, ...] = (
    "kubejs/exported/",
    "config/spark/",
)

PRESERVE_USER_RELPATHS: set[str] = {
    "config/defaultoptions/keybindings.txt",
    "config/defaultoptions/options.txt",
}

BUILD_META_REL = "config/starfall_build_meta.json"
NEOFORGE_VERSION = "21.1.268"
CLASSES = ("hot", "cold", "client", "ignore")


def is_ignored_override(rel_posix: str, side: str) -> bool:
    low = rel_posix.lower()
    name = os.path.basename(low)
    if (
        (name == "options.txt" and low not in PRESERVE_USER_RELPATHS)
        or low == "config/defaultoptions/keybinds.txt"
        or name.endswith(".bak")
        or name.endswith(".tmp")
        or name.startswith("_verify_")
        or low.startswith(("mods/", "saves/", "world/", "logs/", "screenshots/", "xaero"))
        or low.startswith(RUNTIME_OUTPUT_PREFIXES)
    ):
        return True
    if side == "server" and low.startswith(SERVER_SKIP_PREFIXES):
        return True
    return False


def gather_override_files(instance_dir: Path, side: str, overrides_src: Path) -> list[tuple[str, Path]]:
    """Managed override files of a compiled instance as sorted (rel_posix, abs_path)."""
    items: list[tuple[str, Path]] = []
    for tree in MANAGED_OVERRIDE_TREES:
        root_tree = instance_dir / tree
        if not os.path.isdir(win_long_path(root_tree)):
            continue
        for root, _, files in os.walk(win_long_path(root_tree)):
            for fn in sorted(files):
                abs_p = Path(root) / fn
                rel_posix = os.path.relpath(abs_p, win_long_path(instance_dir)).replace("\\", "/")
                if is_ignored_override(rel_posix, side):
                    continue
                if tree == "tacz" and not os.path.isfile(win_long_path(overrides_src / rel_posix)):
                    continue
                items.append((rel_posix, abs_p))
    return sorted(items, key=lambda x: x[0])


def load_rules(path: Path = RULES_PATH) -> dict[str, Any]:
    data = read_json_utf8(path)
    for key in ("hot", "client", "ignore"):
        if not isinstance(data.get(key), list):
            raise ValueError(f"{path.name}: '{key}' must be a list of glob patterns")
    if "cold" in data and not isinstance(data.get("cold"), list):
        raise ValueError(f"{path.name}: 'cold' must be a list of glob patterns")
    data.setdefault("cold", [])
    if not isinstance(data.get("hot_prune_dirs"), list):
        raise ValueError(f"{path.name}: 'hot_prune_dirs' must be a list")
    return data


def _match(rel_low: str, patterns: Iterable[str]) -> bool:
    # fnmatch '*' also crosses '/', so 'kubejs/data/*' covers the whole subtree; single-level
    # patterns use '[!/]' classes explicitly (e.g. config/[!/]*-server.toml).
    return any(fnmatch.fnmatchcase(rel_low, p.lower()) for p in patterns)


def classify(rel_posix: str, rules: dict[str, Any]) -> str:
    low = rel_posix.replace("\\", "/").lower()
    if _match(low, rules["ignore"]):
        return "ignore"
    if _match(low, rules["client"]):
        return "client"
    if _match(low, rules.get("cold") or ()):
        return "cold"
    if _match(low, rules["hot"]):
        return "hot"
    return "cold"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(win_long_path(path), "rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 256), b""):
            h.update(chunk)
    return h.hexdigest().lower()


def _fp(lines: list[str]) -> str:
    return hashlib.sha256("\n".join(sorted(lines)).encode("utf-8")).hexdigest().lower()


def server_mod_lines(pack_dir: Path) -> list[str]:
    """filename:sha1 of every server-side (both/server) mod incl. the first-party sidecar."""
    mods_raw = read_json_utf8(pack_dir / "01_blueprint" / "mod_list.json").get("mods", [])
    out: list[str] = []
    for m in mods_raw:
        if not isinstance(m, dict):
            continue
        if str(m.get("side") or "both").lower() not in ("both", "server"):
            continue
        out.append(f"mod:{m.get('filename') or ''}:{str(m.get('sha1') or m.get('sha512') or '').lower()}")
    return out


def server_mod_filenames(pack_dir: Path) -> list[str]:
    return sorted(line.split(":", 2)[1] for line in server_mod_lines(pack_dir))


def compute_server_update_info(
    server_dir: Path,
    pack_dir: Path,
    neoforge_version: str,
    extra_entries: Iterable[tuple[str, Path]] = (),
) -> dict[str, Any]:
    """Classify every server override file and derive hot/cold fingerprints.

    server_cold_fingerprint = NeoForge version + server mods (filename:sha1) + every COLD file.
    server_hot_fingerprint  = every HOT file.
    Equal cold fingerprints => the delta between two builds is hot/client-only.
    """
    rules = load_rules()
    overrides_src = pack_dir / "01_blueprint" / "manual_overrides"
    entries = list(gather_override_files(server_dir, "server", overrides_src)) + list(extra_entries)
    files: dict[str, dict[str, str]] = {}
    hot_lines: list[str] = []
    cold_lines: list[str] = [f"neoforge:{neoforge_version}"] + server_mod_lines(pack_dir)
    for rel, abs_p in sorted(entries, key=lambda x: x[0]):
        cls = classify(rel, rules)
        if cls == "ignore":
            continue
        digest = sha256_file(abs_p)
        files[rel] = {"sha256": digest, "class": cls}
        if cls == "hot":
            hot_lines.append(f"{rel}:{digest}")
        elif cls == "cold":
            cold_lines.append(f"{rel}:{digest}")
    counts = {c: sum(1 for v in files.values() if v["class"] == c) for c in CLASSES}
    return {
        "server_hot_fingerprint": _fp(hot_lines),
        "server_cold_fingerprint": _fp(cold_lines),
        "server_files": files,
        "hot_prune_dirs": [str(d).strip("/") for d in rules["hot_prune_dirs"]],
        "server_mod_filenames": server_mod_filenames(pack_dir),
        "counts": counts,
    }


def diff_update_class(old_files: dict[str, Any], new_files: dict[str, Any]) -> dict[str, Any]:
    """Classify a release delta: 'hot' when only hot/client files changed, else 'cold'."""
    changed: dict[str, list[str]] = {c: [] for c in CLASSES}
    for rel in sorted(set(old_files) | set(new_files)):
        o, n = old_files.get(rel), new_files.get(rel)
        if o and n and o.get("sha256") == n.get("sha256"):
            continue
        cls = (n or o or {}).get("class", "cold")
        changed[cls].append(rel)
    return {"update_class": "cold" if changed["cold"] else "hot", "changed": changed}
