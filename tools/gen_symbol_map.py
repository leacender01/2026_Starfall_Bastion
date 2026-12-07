"""Auto-extract concise code SYMBOL_MAP.md from Python tools, KubeJS scripts, JSON schemas, and Java sidecar."""

from __future__ import annotations

import argparse
import ast
import json
import os
from pathlib import Path
import re
import sys
from typing import Any, Sequence

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from utils import (  # noqa: E402
    PACK_ROOT,
    configure_utf8_stdio,
    read_json_utf8,
    read_utf8,
    win_long_path,
    write_utf8,
)

_JS_FUNC_RE = re.compile(r"^function\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)", re.MULTILINE)
_JS_SB_KEY_RE = re.compile(r'"(sb_[A-Za-z0-9_]+)"')
_JS_EVENT_HOOK_RE = re.compile(r"^([A-Z][A-Za-z0-9_]*\.[A-Za-z0-9_]+)\s*\(", re.MULTILINE)
_JS_LITERAL_RE = re.compile(r'\.literal\("([A-Za-z0-9_]+)"\)')
_JS_CHAT_CMD_RE = re.compile(r'"(!bastion[A-Za-z0-9_]*)"')
_JAVA_CLASS_RE = re.compile(r"\b(?:public\s+)?(?:final\s+|abstract\s+)?(?:class|interface|enum|record)\s+([A-Za-z_][A-Za-z0-9_]*)")
_JAVA_PUBLIC_CONST_RE = re.compile(r"^\s*public\s+static\s+final\s+[A-Za-z0-9_<>\[\],\s]+\s+([A-Z][A-Z0-9_]+)\s*=", re.MULTILINE)
_JAVA_PUBLIC_METHOD_RE = re.compile(
    r"^\s*public\s+(?:static\s+)?(?:synchronized\s+)?(?:final\s+)?[A-Za-z0-9_<>\[\].,\s]+\s+([a-zA-Z_][A-Za-z0-9_]*)\s*\(([^)]*)\)",
    re.MULTILINE,
)
_JAVA_PACKET_ID_RE = re.compile(r'ResourceLocation\.fromNamespaceAndPath\("([^"]+)",\s*"([^"]+)"\)')


def _extract_json_schema_lines(pack_root: Path) -> list[str]:
    lines: list[str] = ["## 1. Core JSON & Config Schemas", ""]

    charter_p = pack_root / "00_pack_charter.json"
    if os.path.isfile(win_long_path(charter_p)):
        ch = read_json_utf8(charter_p)
        top_keys = ", ".join(f"`{k}`" for k in ch.keys())
        gp = ch.get("gameplay_specs")
        gp_keys = ", ".join(f"`{k}`" for k in gp.keys()) if isinstance(gp, dict) else ""
        lines.append(
            f"- `00_pack_charter.json` (`version={ch.get('version', '')}`, `mc={ch.get('mc_version', '')}`): {top_keys}"
        )
        if gp_keys:
            lines.append(f"  - `gameplay_specs`: {gp_keys}")

    mod_list_p = pack_root / "01_blueprint" / "mod_list.json"
    if os.path.isfile(win_long_path(mod_list_p)):
        ml = read_json_utf8(mod_list_p)
        notes = ml.get("_notes") if isinstance(ml.get("_notes"), dict) else {}
        mods = ml.get("mods") if isinstance(ml.get("mods"), list) else []
        sample = mods[0] if mods and isinstance(mods[0], dict) else {}
        notes_keys = ", ".join(f"`{k}`" for k in notes.keys())
        entry_keys = ", ".join(f"`{k}`" for k in sample.keys())
        both_c = sum(1 for m in mods if isinstance(m, dict) and str(m.get("side", "both")).lower() == "both")
        cli_c = sum(1 for m in mods if isinstance(m, dict) and str(m.get("side", "both")).lower() == "client")
        lines.append(
            f"- `01_blueprint/mod_list.json` (`total={len(mods)}`, `both={both_c}`, `client={cli_c}`): `_notes`({notes_keys}), `mods[]`({entry_keys})"
        )

    pr_p = pack_root / "01_blueprint" / "manual_overrides" / "config" / "playerrevive.json"
    if os.path.isfile(win_long_path(pr_p)):
        pr = read_json_utf8(pr_p)
        bleed_keys = ", ".join(f"`{k}`" for k in (pr.get("bleeding") or {}).keys())
        rev_keys = ", ".join(f"`{k}`" for k in (pr.get("revive") or {}).keys())
        lines.append(f"- `config/playerrevive.json`: `bleeding`({bleed_keys}), `revive`({rev_keys}), `bleedInSingleplayer`")

    meta_p = pack_root / "03_instance" / "server" / "config" / "starfall_build_meta.json"
    if os.path.isfile(win_long_path(meta_p)):
        meta = read_json_utf8(meta_p)
        meta_keys = ", ".join(f"`{k}`" for k in meta.keys())
    else:
        meta_keys = "`version`, `github_repo`, `manifest_url`, `client_mods_fingerprint`, `client_fingerprint`, `server_hot_fingerprint`, `server_cold_fingerprint`"
    lines.append(f"- `config/starfall_build_meta.json`: {meta_keys}")
    lines.append("")
    return lines


def _extract_python_lines(pack_root: Path) -> list[str]:
    lines: list[str] = ["## 2. Python Tooling (`tools/*.py` & `build_sidecar.py`)", ""]
    py_files = [
        p
        for p in sorted(
            (pack_root / "tools").rglob("*.py"),
            key=lambda p: p.relative_to(pack_root).as_posix().lower(),
        )
        if "__pycache__" not in p.parts
    ]
    sidecar_build = (
        pack_root / "01_blueprint" / "sidecars" / "starfall_structurize_bridge" / "build_sidecar.py"
    )
    if os.path.isfile(win_long_path(sidecar_build)):
        py_files.append(sidecar_build)

    for pf in py_files:
        src = read_utf8(pf)
        tree = ast.parse(src, filename=str(pf))
        consts: list[str] = []
        classes: list[str] = []
        funcs: list[str] = []
        for stmt in tree.body:
            if isinstance(stmt, ast.ClassDef):
                classes.append(stmt.name)
            elif isinstance(stmt, (ast.FunctionDef, ast.AsyncFunctionDef)):
                funcs.append(stmt.name)
            elif isinstance(stmt, ast.Assign):
                for tgt in stmt.targets:
                    if isinstance(tgt, ast.Name):
                        consts.append(tgt.id)
            elif isinstance(stmt, ast.AnnAssign) and isinstance(stmt.target, ast.Name):
                consts.append(stmt.target.id)
        rel = pf.relative_to(pack_root).as_posix()
        parts: list[str] = []
        if consts:
            parts.append("Consts: " + ", ".join(f"`{c}`" for c in consts))
        if classes:
            parts.append("Classes: " + ", ".join(f"`{c}`" for c in classes))
        if funcs:
            parts.append("Funcs: " + ", ".join(f"`{f}`" for f in funcs))
        lines.append(f"- `{rel}` — " + " | ".join(parts))
    lines.append("")
    return lines


def _extract_kubejs_lines(pack_root: Path) -> list[str]:
    lines: list[str] = ["## 3. KubeJS Scripts (Read-Only Extraction)", ""]
    kjs_root = pack_root / "01_blueprint" / "manual_overrides" / "kubejs"
    if not os.path.isdir(win_long_path(kjs_root)):
        lines.append("- *(none)*")
        lines.append("")
        return lines

    core_js = kjs_root / "server_scripts" / "starfall_bastion_core.js"
    if os.path.isfile(win_long_path(core_js)):
        src = read_utf8(core_js)
        sb_keys = sorted(set(_JS_SB_KEY_RE.findall(src)))
        funcs = [m.group(1) for m in _JS_FUNC_RE.finditer(src)]
        literals = sorted(set(_JS_LITERAL_RE.findall(src)))
        chat_cmds = sorted(set(_JS_CHAT_CMD_RE.findall(src)))
        hooks = sorted(set(_JS_EVENT_HOOK_RE.findall(src)))
        lines.append(f"### `kubejs/server_scripts/starfall_bastion_core.js` ({len(src.splitlines())} lines)")
        lines.append(f"- **Event Hooks**: {', '.join(f'`{h}`' for h in hooks)}")
        lines.append(f"- **`/bastion` Subcommands**: {', '.join(f'`{x}`' for x in literals)}")
        if chat_cmds:
            lines.append(f"- **Chat Commands**: {', '.join(f'`{c}`' for c in chat_cmds)}")
        lines.append(
            f"- **`persistentData` / `sb_*` Keys ({len(sb_keys)})**: "
            + ", ".join(f"`{k}`" for k in sb_keys)
        )
        lines.append(
            f"- **Top-Level Functions ({len(funcs)})**: "
            + ", ".join(f"`{fn}`" for fn in funcs)
        )
        lines.append("")

    other_js = [
        p
        for p in sorted(
            kjs_root.rglob("*.js"),
            key=lambda p: p.relative_to(kjs_root).as_posix().lower(),
        )
        if p.resolve() != core_js.resolve()
    ]
    if other_js:
        lines.append("### Other KubeJS Scripts")
        for jp in other_js:
            src = read_utf8(jp)
            rel = jp.relative_to(kjs_root).as_posix()
            hooks = sorted(set(_JS_EVENT_HOOK_RE.findall(src)))
            funcs = [m.group(1) for m in _JS_FUNC_RE.finditer(src)]
            sb_keys = sorted(set(_JS_SB_KEY_RE.findall(src)))
            segs: list[str] = [f"{len(src.splitlines())} lines"]
            if hooks:
                segs.append("Hooks: " + ", ".join(f"`{h}`" for h in hooks))
            if funcs:
                segs.append("Funcs: " + ", ".join(f"`{fn}`" for fn in funcs))
            if sb_keys and rel.startswith("server_scripts/starfall_mod_"):
                segs.append(f"Keys ({len(sb_keys)}): " + ", ".join(f"`{k}`" for k in sb_keys))
            lines.append(f"- `kubejs/{rel}` — " + " | ".join(segs))
        lines.append("")
    return lines


def _extract_java_sidecar_lines(pack_root: Path) -> list[str]:
    lines: list[str] = ["## 4. Java Sidecar (`starfall_structurize_bridge`)", ""]
    sidecar_dir = pack_root / "01_blueprint" / "sidecars" / "starfall_structurize_bridge"
    toml_p = sidecar_dir / "META-INF" / "neoforge.mods.toml"
    if os.path.isfile(win_long_path(toml_p)):
        toml_txt = read_utf8(toml_p)
        mod_id_m = re.search(r'modId\s*=\s*"([^"]+)"', toml_txt)
        ver_m = re.search(r'version\s*=\s*"([^"]+)"', toml_txt)
        mod_id = mod_id_m.group(1) if mod_id_m else "starfall_structurize_bridge"
        ver = ver_m.group(1) if ver_m else "1.0.0"
        lines.append(f"- **Mod Metadata**: `modId={mod_id}`, `version={ver}`")

    java_files = sorted(
        (sidecar_dir / "src").rglob("*.java"),
        key=lambda p: p.relative_to(sidecar_dir / "src").as_posix().lower(),
    )
    packet_ids: list[str] = []
    for jf in java_files:
        jtxt = read_utf8(jf)
        for ns, path_id in _JAVA_PACKET_ID_RE.findall(jtxt):
            pid = f"{ns}:{path_id}"
            if pid not in packet_ids:
                packet_ids.append(pid)
    if packet_ids:
        lines.append("- **Network Packets**: " + ", ".join(f"`{p}`" for p in packet_ids))

    for jf in java_files:
        jtxt = read_utf8(jf)
        rel = jf.relative_to(sidecar_dir / "src").as_posix()
        cls_names = list(dict.fromkeys(_JAVA_CLASS_RE.findall(jtxt)))
        pub_consts = list(dict.fromkeys(_JAVA_PUBLIC_CONST_RE.findall(jtxt)))
        pub_methods: list[str] = []
        for m in _JAVA_PUBLIC_METHOD_RE.finditer(jtxt):
            mname = m.group(1)
            if mname in cls_names or mname in ("if", "for", "while", "switch", "catch"):
                continue
            if mname not in pub_methods:
                pub_methods.append(mname)
        segs: list[str] = []
        if cls_names:
            segs.append("Types: " + ", ".join(f"`{c}`" for c in cls_names))
        if pub_consts:
            segs.append("Consts: " + ", ".join(f"`{c}`" for c in pub_consts))
        if pub_methods:
            segs.append("Public: " + ", ".join(f"`{m}()`" for m in pub_methods))
        lines.append(f"- `{rel}` — " + " | ".join(segs))

    lines.append("")
    return lines


def build_symbol_map_markdown(pack_root: Path | None = None) -> str:
    """Build deterministic SYMBOL_MAP.md content for the pack codebase."""
    root = pack_root or PACK_ROOT
    lines: list[str] = [
        "# 2026_Starfall_Bastion — Code SYMBOL_MAP.md (Auto-extracted — DO NOT EDIT MANUALLY)",
        "",
        "Generated by `tools/gen_symbol_map.py`. Covers JSON schemas, Python tools, KubeJS scripts, and Java sidecar APIs.",
        "Minecraft registry IDs remain in `02_truth_dump/SYMBOL_MAP.md`.",
        "",
    ]
    lines.extend(_extract_json_schema_lines(root))
    lines.extend(_extract_python_lines(root))
    lines.extend(_extract_kubejs_lines(root))
    lines.extend(_extract_java_sidecar_lines(root))
    return "\n".join(lines).rstrip() + "\n"


def generate_symbol_map(pack_root: Path | None = None) -> Path:
    """Write packs/2026_Starfall_Bastion/SYMBOL_MAP.md from current sources."""
    root = pack_root or PACK_ROOT
    content = build_symbol_map_markdown(root)
    out_path = root / "SYMBOL_MAP.md"
    return write_utf8(out_path, content)


def main(argv: Sequence[str] | None = None) -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Generate concise code SYMBOL_MAP.md for Starfall Bastion.")
    parser.add_argument("--check", action="store_true", help="Exit non-zero if SYMBOL_MAP.md is missing or stale.")
    args = parser.parse_args(argv)

    target = PACK_ROOT / "SYMBOL_MAP.md"
    expected = build_symbol_map_markdown(PACK_ROOT)
    if args.check:
        if not os.path.isfile(win_long_path(target)):
            print(f"[FAIL] Missing {target}", file=sys.stderr)
            return 1
        actual = read_utf8(target)
        if actual != expected:
            print(f"[FAIL] Stale {target}; re-run gen_symbol_map.py", file=sys.stderr)
            return 1
        print(f"[OK] SYMBOL_MAP.md is up-to-date ({len(expected.splitlines())} lines)")
        return 0

    out = generate_symbol_map(PACK_ROOT)
    print(f"[OK] Generated {out} ({len(expected.splitlines())} lines)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
