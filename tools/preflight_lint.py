"""Guardrail #6: 1-second static pre-flight syntax lint for JS, JSON, and SNBT."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from typing import Any, Sequence
import zipfile

ENGINE_DIR = Path(__file__).resolve().parent
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from truth_dump import parse_symbol_map  # noqa: E402
from utils import (  # noqa: E402
    PACK_ROOT,
    PACKS_DIR,
    configure_utf8_stdio,
    find_node_exe,
    get_removed_mod_namespaces,
    get_tool_cache_dir,
    read_json_utf8,
    read_utf8,
    win_long_path,
    write_json_utf8,
)

_CREATE_NO_WINDOW: int = getattr(subprocess, "CREATE_NO_WINDOW", 0)


def check_snbt_syntax(text: str) -> list[str]:
    """Validate balanced {}, [], and quotes in SNBT while ignoring escaped chars/comments."""
    errors: list[str] = []
    stack: list[tuple[str, int]] = []
    in_quote: str | None = None
    escaped = False
    line_num = 1
    i = 0
    n = len(text)
    pairs = {"{": "}", "[": "]"}
    closing = {"}": "{", "]": "["}

    while i < n:
        ch = text[i]
        if ch == "\n":
            if in_quote is not None:
                errors.append(f"Line {line_num}: unterminated string literal {in_quote}")
                in_quote = None
            escaped = False
            line_num += 1
            i += 1
            continue

        if in_quote is not None:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            i += 1
            continue

        # Skip line comments outside quotes
        if ch == "#" or (ch == "/" and i + 1 < n and text[i + 1] == "/"):
            while i < n and text[i] != "\n":
                i += 1
            continue

        if ch in ('"', "'"):
            in_quote = ch
        elif ch in pairs:
            stack.append((ch, line_num))
        elif ch in closing:
            if not stack or stack[-1][0] != closing[ch]:
                errors.append(f"Line {line_num}: unexpected closing '{ch}'")
            else:
                stack.pop()
        i += 1

    if in_quote is not None:
        errors.append(f"Line {line_num}: unterminated string literal {in_quote}")
    for opener, open_line in stack:
        errors.append(f"Line {open_line}: unclosed '{opener}'")
    return errors


_NODE_BATCH_VM_SCRIPT = (
    "const vm=require('vm'),fs=require('fs');"
    "const items=JSON.parse(fs.readFileSync(0,'utf8'));"
    "const out={};"
    "for(const it of items){"
    "try{new vm.Script(it.code,{filename:it.rel});out[it.sha1]='';}"
    "catch(e){out[it.sha1]=String((e&&e.stack)||e);}"
    "}"
    "process.stdout.write(JSON.stringify(out));"
)
_JS_SYNTAX_MEM_CACHE: dict[str, str] | None = None


def _load_js_syntax_cache() -> dict[str, str]:
    global _JS_SYNTAX_MEM_CACHE
    if _JS_SYNTAX_MEM_CACHE is not None:
        return _JS_SYNTAX_MEM_CACHE
    cache_p = get_tool_cache_dir(PACK_ROOT) / "js_syntax_cache.json"
    if os.path.isfile(win_long_path(cache_p)):
        try:
            raw = read_json_utf8(cache_p)
            if isinstance(raw, dict):
                _JS_SYNTAX_MEM_CACHE = {str(k): str(v) for k, v in raw.items()}
                return _JS_SYNTAX_MEM_CACHE
        except Exception:
            pass
    _JS_SYNTAX_MEM_CACHE = {}
    return _JS_SYNTAX_MEM_CACHE


def _save_js_syntax_cache(cache: dict[str, str]) -> None:
    cache_p = get_tool_cache_dir(PACK_ROOT) / "js_syntax_cache.json"
    try:
        # Keep bounded to recent 1000 hashes
        if len(cache) > 1000:
            keys = list(cache.keys())[-800:]
            trimmed = {k: cache[k] for k in keys}
            cache.clear()
            cache.update(trimmed)
        write_json_utf8(cache_p, cache)
    except Exception:
        pass


def lint_js_sources_batch(items: list[tuple[str | Path, str]]) -> list[str]:
    """Syntax-check multiple (rel_name, js_source) pairs in a single Node vm.Script batch with SHA-1 caching."""
    if not items:
        return []
    node_exe = find_node_exe()
    if not node_exe:
        return [f"{rel}: node.exe not found for JS syntax check" for rel, _ in items]

    cache = _load_js_syntax_cache()
    to_eval: list[dict[str, str]] = []
    seen_pending: set[str] = set()
    item_hashes: list[tuple[str, str]] = []
    eval_errors: dict[str, str] = {}

    for rel, code in items:
        rel_str = str(rel)
        # Strip optional shebang line just like `node --check`
        norm_code = code.split("\n", 1)[1] if code.startswith("#!") and "\n" in code else code
        digest = hashlib.sha1(norm_code.encode("utf-8", errors="surrogatepass")).hexdigest()
        item_hashes.append((rel_str, digest))
        if cache.get(digest) != "" and digest not in seen_pending:
            seen_pending.add(digest)
            to_eval.append({"sha1": digest, "rel": rel_str, "code": norm_code})

    if to_eval:
        proc = subprocess.run(
            [node_exe, "-e", _NODE_BATCH_VM_SCRIPT],
            input=json.dumps(to_eval, ensure_ascii=False),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=45,
            creationflags=_CREATE_NO_WINDOW,
        )
        if proc.returncode != 0:
            detail = (proc.stderr or proc.stdout).strip()[:400]
            return [f"node batch vm.Script failed (rc={proc.returncode}): {detail}"]
        parsed = json.loads(proc.stdout or "{}")
        cache_updated = False
        for k, v in parsed.items():
            key_s = str(k)
            val_s = str(v or "")
            if val_s == "":
                cache[key_s] = ""
                cache_updated = True
            else:
                eval_errors[key_s] = val_s
        if cache_updated:
            _save_js_syntax_cache(cache)

    errors: list[str] = []
    for rel_str, digest in item_hashes:
        err_msg = eval_errors.get(digest, "")
        if err_msg:
            errors.append(f"{rel_str}: {err_msg}")
    return errors


def lint_single_file(file_path: Path, base_dir: Path | None = None) -> tuple[str | None, str | None]:
    """Lint a single .js, .json, or .snbt file, returning (kind, error_or_none)."""
    suffix = file_path.suffix.lower()
    rel = str(file_path.relative_to(base_dir)) if base_dir else str(file_path)

    if suffix == ".js":
        errs = lint_js_sources_batch([(rel, read_utf8(file_path))])
        return "js", (errs[0] if errs else None)

    if suffix == ".json":
        try:
            json.loads(read_utf8(file_path))
        except Exception as exc:
            return "json", f"{rel}: invalid JSON ({exc})"
        return "json", None

    if suffix == ".snbt":
        snbt_errs = check_snbt_syntax(read_utf8(file_path))
        if snbt_errs:
            return "snbt", f"{rel}: {'; '.join(snbt_errs)}"
        return "snbt", None

    return None, None


def lint_directory(target_dir: Path) -> dict[str, Any]:
    """Lint all .js, .json, and .snbt files under target_dir using batched JS vm.Script compilation."""
    abs_dir = Path(os.path.abspath(os.fspath(target_dir)))
    if not os.path.isdir(win_long_path(abs_dir)):
        raise FileNotFoundError(f"Lint target directory does not exist: {abs_dir}")

    errors: list[str] = []
    checked = {"js": 0, "json": 0, "snbt": 0}
    js_batch: list[tuple[str, str]] = []

    for file_path in sorted(abs_dir.rglob("*")):
        if not os.path.isfile(win_long_path(file_path)):
            continue
        suffix = file_path.suffix.lower()
        if suffix == ".js":
            checked["js"] += 1
            js_batch.append((str(file_path.relative_to(abs_dir)), read_utf8(file_path)))
        elif suffix in (".json", ".snbt"):
            kind, err = lint_single_file(file_path, base_dir=abs_dir)
            if kind is not None:
                checked[kind] += 1
            if err is not None:
                errors.append(err)

    if js_batch:
        errors.extend(lint_js_sources_batch(js_batch))

    return {
        "ok": len(errors) == 0,
        "target": str(abs_dir),
        "checked": checked,
        "errors": errors,
    }


_LANG_ENTRY_ID_RE = re.compile(r"^(entity|block|item|effect|biome|enchantment|potion)\.([a-z0-9_]+)\.([a-z0-9_./-]+)$")
_OVERRIDE_ID_STR_RE = re.compile(r"""["']([a-z][a-z0-9_]*:[a-z0-9_.-]+)["']""")
_YAML_ITEM_ID_RE = re.compile(r"""^\s*-\s*['"]?([a-z][a-z0-9_]*:[a-z0-9_.-]+)['"]?\s*$""")
_SB_READ_KEY_RE = re.compile(r"""\.(?:getInt|getLong|getBoolean|getString|getDouble|getFloat|contains)\(\s*["'](sb_[a-z0-9_]+)["']\s*[),]""")
_SB_TAGS_CONTAINS_RE = re.compile(r"""\.tags\.contains\(\s*["'](sb_[a-z0-9_]+)["']\s*\)""")
_SB_WRITE_KEY_RE = re.compile(r"""\.(?:putInt|putLong|putBoolean|putString|putDouble|putFloat)\(\s*["'](sb_[a-z0-9_]+)["']\s*,""")
_SB_PREFIX_WRITE_RE = re.compile(r"""\.(?:putInt|putLong|putBoolean|putString|putDouble|putFloat|addTag)\(\s*["'](sb_[a-z0-9_]+_)["']\s*\+""")
_SB_TAG_LITERAL_RE = re.compile(r"""(?:addTag\(\s*|tags\s*(?:=|:)\s*\[[^\]]*|\[[^\]]*)["'](sb_[a-z0-9_]+)["']""")
_SB_SNBT_FIELD_RE = re.compile(r"""\b(sb_[a-z0-9_]+)\s*:""")

_SKIP_NAMESPACES: frozenset[str] = frozenset({
    "starfall",
    "starfall_bastion",
    "starfall_structurize_bridge",
    "typeof",
    "enhancedai",
    "improvedmobs",
    "playerrevive",
    "http",
    "https",
    "file",
    "kubejs",
    "server_scripts",
    "client_scripts",
    "startup_scripts",
    "neoforge",
    "forge",
    "c",
})

_REMOVED_MOD_NAMESPACES: frozenset[str] = get_removed_mod_namespaces(PACK_ROOT)

_KNOWN_VANILLA_AND_NON_LANG_IDS: frozenset[str] = frozenset({
    "minecraft:air",
    "minecraft:cave_air",
    "minecraft:void_air",
    "minecraft:water",
    "minecraft:lava",
    "minecraft:player",
    "minecraft:lightning_bolt",
    "minecraft:item",
    "minecraft:overworld",
    "minecraft:the_nether",
    "minecraft:the_end",
    "minecraft:generic",
    "minecraft:armorstand",
    "minecraft:firework_rocket",
    "minecraft:boat",
    "minecraft:chest_boat",
    "minecraft:tnt",
    "minecraft:falling_block",
    "minecraft:area_effect_cloud",
    "minecraft:marker",
    "minecraft:interaction",
    "minecraft:text_display",
    "minecraft:item_display",
    "minecraft:block_display",
    "minecraft:dust",
    "minecraft:flame",
    "minecraft:cloud",
    "minecraft:explosion",
    "minecraft:electric_spark",
    "minecraft:sonic_boom",
    "minecraft:large_smoke",
    "minecraft:happy_villager",
    "minecraft:smoke",
    "minecraft:crit",
    "minecraft:poof",
    "minecraft:heart",
    "minecraft:campfire_cosy_smoke",
    "minecraft:soul_fire_flame",
    "minecraft:enchant",
    "minecraft:portal",
    "minecraft:end_rod",
    "minecraft:totem_of_undying",
    "minecraft:flash",
    "minecraft:sweep_attack",
    "minecraft:damage_indicator",
    "minecraft:angry_villager",
    "minecraft:white_smoke",
    "minecraft:flowing_water",
    "minecraft:flowing_lava",
    "minecraft:redstone_wire",
    "minecraft:kelp_plant",
    "minecraft:tall_seagrass",
    "minecraft:fire",
    "minecraft:soul_fire",
    "minecraft:primed_tnt",
    "minecraft:work",
    "minecraft:idle",
    "minecraft:meet",
    "minecraft:strong_swiftness",
    "minecraft:harming",
    "minecraft:custom_data",
    "minecraft:custom_name",
    "minecraft:enchantment_glint_override",
    "minecraft:lore",
    "minecraft:attribute_modifiers",
    "minecraft:unbreakable",
    "minecraft:regeneration",
    "minecraft:weakness",
    "minecraft:slowness",
    "minecraft:poison",
    "minecraft:strength",
    "minecraft:invisibility",
    "minecraft:speed",
    "minecraft:resistance",
    "minecraft:night_vision",
    "minecraft:glowing",
    "minecraft:creeper",
    "oritech:tech_door_hinge",
    "oritech:hangar_door_helper",
    "minecraft:max_stack_size",
    "minecraft:item_name",
    "minecraft:damage",
    "minecraft:ash",
    "minecraft:block_entity_data",
    "minecraft:dyed_color",
    "minecraft:enchantments",
    "minecraft:potion_contents",
    "minecraft:healing",
    "minecraft:strong_healing",
    "minecraft:strong_strength",
    "minecraft:swiftness",
    "minecraft:long_swiftness",
    "minecraft:long_fire_resistance",
    "minecraft:long_night_vision",
    "minecraft:long_regeneration",
    "celestech:stellar_casing_2",
    "celestech:stellar_casing_3",
})

_JS_KEYWORDS: frozenset[str] = frozenset({
    "if", "else", "for", "while", "do", "switch", "case", "default", "break",
    "continue", "return", "throw", "try", "catch", "finally", "new", "delete",
    "typeof", "void", "in", "instanceof", "of", "function", "var", "let", "const",
    "class", "extends", "super", "import", "export", "from", "as", "async",
    "await", "yield", "static", "get", "set", "debugger", "with",
})

_KUBEJS_GLOBAL_ALLOWLIST: frozenset[str] = frozenset({
    # JS / Rhino builtins
    "Object", "Array", "String", "Number", "Boolean", "Math", "JSON", "Date",
    "RegExp", "Error", "TypeError", "RangeError", "ReferenceError", "SyntaxError",
    "Map", "Set", "WeakMap", "WeakSet", "Promise", "Symbol", "Proxy", "Reflect",
    "Int8Array", "Uint8Array", "Int32Array", "Float32Array", "Float64Array", "BigInt",
    "console", "parseInt", "parseFloat", "isNaN", "isFinite", "Infinity", "NaN",
    "undefined", "null", "true", "false", "this", "arguments", "globalThis",
    "encodeURIComponent", "decodeURIComponent", "encodeURI", "decodeURI", "eval",
    "Java", "Packages", "java", "net", "com", "org",
    # KubeJS globals & event buses
    "ServerEvents", "StartupEvents", "ClientEvents", "BlockEvents", "EntityEvents",
    "ItemEvents", "LevelEvents", "PlayerEvents", "NetworkEvents", "NativeEvents", "LootJS",
    "LootType", "RecipeViewerEvents", "JEIEvents", "REIEvents", "WorldgenEvents",
    "MoreJSEvents", "Item", "Block", "Fluid", "Ingredient", "Utils", "Text",
    "Component", "JsonIO", "NBT", "Vec3d", "Vec3i", "Vec3f", "BlockPos", "AABB",
    "Direction", "Platform", "Color", "UUID", "ResourceLocation", "Commands",
    "BlockProperties", "FluidProperties", "ItemProperties", "global", "KubeJS",
    "Client", "Minecraft", "GuiGraphics",
})


def load_extended_registry_truth(pack_dir: Path) -> tuple[set[str], set[str]]:
    """Load valid IDs & installed namespaces from SYMBOL_MAP, lang_extracted, tacz packs & mod JARs."""
    truth: set[str] = set(_KNOWN_VANILLA_AND_NON_LANG_IDS)
    namespaces: set[str] = {"minecraft"}

    sm_path = pack_dir / "02_truth_dump" / "SYMBOL_MAP.md"
    if os.path.isfile(win_long_path(sm_path)):
        sm = parse_symbol_map(sm_path)
        for bucket in ("items", "tags", "biomes", "structures"):
            for entry in sm.get(bucket, ()):
                truth.add(entry)
                if ":" in entry:
                    namespaces.add(entry.split(":", 1)[0])

    lang_root = pack_dir / "02_truth_dump" / "lang_extracted"
    if os.path.isdir(win_long_path(lang_root)):
        for ns_dir in lang_root.iterdir():
            if ns_dir.is_dir():
                namespaces.add(ns_dir.name)
        for jf in lang_root.rglob("*.json"):
            try:
                data = json.loads(read_utf8(jf))
            except Exception:
                continue
            if isinstance(data, dict):
                for k in data:
                    m = _LANG_ENTRY_ID_RE.match(str(k))
                    if m:
                        namespaces.add(m.group(2))
                        truth.add(f"{m.group(2)}:{m.group(3)}")

    for tacz_root in (
        pack_dir / "03_instance" / "server" / "tacz",
        pack_dir / "01_blueprint" / "manual_overrides" / "tacz",
    ):
        if os.path.isdir(win_long_path(tacz_root)):
            for idx_dir in tacz_root.rglob("index"):
                if not idx_dir.is_dir():
                    continue
                for sub in ("guns", "ammo", "attachments", "blocks"):
                    sp = idx_dir / sub
                    if sp.is_dir():
                        ns = sp.parent.parent.name
                        namespaces.add(ns)
                        for jf in sp.glob("*.json"):
                            truth.add(f"{ns}:{jf.stem}")

    # Extract non-lang vehicle/turret/block/loot-modifier registry IDs directly from bundled mod JARs
    seen_jars: set[str] = set()
    sbw_re = re.compile(r"^assets/superbwarfare/sbw/vehicles/([a-z0-9_.-]+)\.json$")
    tacz_blk_re = re.compile(r"^assets/tacz/custom/[^/]+/data/tacz/index/blocks/([a-z0-9_.-]+)\.json$")
    tacz_lm_re = re.compile(r"^data/tacz/loot_modifiers/([a-z0-9_.-]+)\.json$")
    oritech_bs_re = re.compile(r"^assets/oritech/blockstates/([a-z0-9_.-]+)\.json$")
    for mods_dir in (
        pack_dir / "03_instance" / "client" / "mods",
        pack_dir / "03_instance" / "server" / "mods",
    ):
        if not os.path.isdir(win_long_path(mods_dir)):
            continue
        for jar_p in mods_dir.glob("*.jar"):
            if jar_p.name in seen_jars:
                continue
            seen_jars.add(jar_p.name)
            nl = jar_p.name.lower()
            if not any(tag in nl for tag in ("superbwarfare", "tacz", "oritech")):
                continue
            try:
                with zipfile.ZipFile(win_long_path(jar_p)) as zf:
                    for member in zf.namelist():
                        for rx, ns_fixed in (
                            (sbw_re, "superbwarfare"),
                            (tacz_blk_re, "tacz"),
                            (tacz_lm_re, "tacz"),
                            (oritech_bs_re, "oritech"),
                        ):
                            mm = rx.match(member)
                            if mm:
                                truth.add(f"{ns_fixed}:{mm.group(1)}")
            except Exception:
                continue

    # Load vanilla 1.21.1 lang keys (block/entity/effect/biome/enchantment/potion) from MC extra jar (client or server)
    extra_jar_dirs: list[Path] = []
    appdata = os.environ.get("APPDATA", "").strip()
    if appdata:
        extra_jar_dirs.append(Path(appdata) / "PrismLauncher" / "libraries" / "net" / "minecraft" / "client")
    extra_jar_dirs.append(pack_dir / "03_instance" / "server" / "libraries" / "net" / "minecraft" / "server")
    for mc_lib_dir in extra_jar_dirs:
        if os.path.isdir(win_long_path(mc_lib_dir)):
            found_extra = sorted(mc_lib_dir.rglob("*-extra.jar"))
            if found_extra:
                try:
                    with zipfile.ZipFile(win_long_path(found_extra[-1])) as zf:
                        if "assets/minecraft/lang/en_us.json" in zf.namelist():
                            v_data = json.loads(zf.read("assets/minecraft/lang/en_us.json").decode("utf-8", errors="replace"))
                            if isinstance(v_data, dict):
                                for k in v_data:
                                    m = _LANG_ENTRY_ID_RE.match(str(k))
                                    if m:
                                        truth.add(f"{m.group(2)}:{m.group(3)}")
                            break
                except Exception:
                    pass

    return truth, namespaces


def lint_registry_ids_in_overrides(
    pack_dir: Path,
    *,
    extra_texts: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Blind-Spot Check A: validate modid:id literals in manual_overrides config & kubejs scripts."""
    lang_root = pack_dir / "02_truth_dump" / "lang_extracted"
    if not os.path.isdir(win_long_path(lang_root)):
        return {"ok": True, "refs_checked": 0, "skipped_no_lang_truth": True, "errors": []}
    truth, namespaces = load_extended_registry_truth(pack_dir)
    overrides_dir = pack_dir / "01_blueprint" / "manual_overrides"
    targets: list[tuple[str, str]] = []

    for sub in ("config", "kubejs"):
        base = overrides_dir / sub
        if os.path.isdir(win_long_path(base)):
            for fp in sorted(base.rglob("*")):
                if os.path.isfile(win_long_path(fp)) and fp.suffix.lower() in (".yml", ".yaml", ".toml", ".js"):
                    rel = fp.relative_to(overrides_dir).as_posix()
                    targets.append((rel, read_utf8(fp)))

    if extra_texts:
        for rel, body in extra_texts.items():
            targets.append((rel, body))

    removed_mod_ns = get_removed_mod_namespaces(pack_dir)
    errors: list[str] = []
    refs_checked = 0
    for rel, body in targets:
        is_js = rel.lower().endswith(".js")
        for lineno, line in enumerate(body.splitlines(), 1):
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or stripped.startswith("//"):
                continue
            candidates = list(_OVERRIDE_ID_STR_RE.findall(line))
            if not is_js:
                ym = _YAML_ITEM_ID_RE.match(line)
                if ym:
                    candidates.append(ym.group(1))
            for cand in candidates:
                ns, path = cand.split(":", 1)
                if ns in removed_mod_ns:
                    if "/" in path or "." in path or cand.endswith("_") or cand.endswith("-"):
                        continue
                    errors.append(f"{rel}:{lineno}: removed-mod registry ID '{cand}'")
                    continue
                if ns in _SKIP_NAMESPACES or ns not in namespaces:
                    continue
                if "/" in path or "." in path or cand.endswith("_") or cand.endswith("-"):
                    continue
                refs_checked += 1
                if cand not in truth:
                    errors.append(f"{rel}:{lineno}: unknown registry ID '{cand}'")

    return {"ok": len(errors) == 0, "refs_checked": refs_checked, "errors": errors}


def lint_sb_persistent_keys(
    pack_dir: Path,
    *,
    extra_js_texts: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Blind-Spot Check B: verify read sb_* persistentData keys have at least one writer or dynamic prefix."""
    kubejs_dir = pack_dir / "01_blueprint" / "manual_overrides" / "kubejs"
    sidecar_dir = pack_dir / "01_blueprint" / "sidecars"
    probe_dir = pack_dir / "tests_e2e" / "probes"

    js_sources: list[tuple[str, str]] = []
    if os.path.isdir(win_long_path(kubejs_dir)):
        for fp in sorted(kubejs_dir.rglob("*.js")):
            js_sources.append((fp.relative_to(pack_dir).as_posix(), read_utf8(fp)))
    if extra_js_texts:
        for rel, body in extra_js_texts.items():
            js_sources.append((rel, body))

    reads: dict[str, list[tuple[str, int]]] = {}
    writes: set[str] = set()
    write_prefixes: set[str] = set()

    for rel, body in js_sources:
        for lineno, line in enumerate(body.splitlines(), 1):
            tag_reads = set(_SB_TAGS_CONTAINS_RE.findall(line))
            for k in _SB_READ_KEY_RE.findall(line):
                if not k.endswith("_") and k not in tag_reads:
                    reads.setdefault(k, []).append((rel, lineno))
            for k in _SB_WRITE_KEY_RE.findall(line):
                if not k.endswith("_"):
                    writes.add(k)
            for pfx in _SB_PREFIX_WRITE_RE.findall(line):
                write_prefixes.add(pfx)
            for tag in _SB_TAG_LITERAL_RE.findall(line):
                writes.add(tag)
            for field in _SB_SNBT_FIELD_RE.findall(line):
                writes.add(field)

    if os.path.isdir(win_long_path(sidecar_dir)):
        for jfp in sidecar_dir.rglob("*.java"):
            txt = read_utf8(jfp)
            for k in re.findall(r"""["'](sb_[a-z0-9_]+)["']""", txt):
                if k.endswith("_"):
                    write_prefixes.add(k)
                else:
                    writes.add(k)

    # E2E probes may only satisfy test-only keys (sb_test_*). Counting their save/restore writes for real
    # gameplay keys used to mask orphaned readers after a writer feature was removed.
    if os.path.isdir(win_long_path(probe_dir)):
        for pfp in sorted(probe_dir.glob("*.js")):
            ptxt = read_utf8(pfp)
            for k in re.findall(r"""put(?:Int|Boolean|String|Double|Float)\(\s*["'](sb_test_[a-z0-9_]+)["']""", ptxt):
                writes.add(k)

    errors: list[str] = []
    for k, locs in sorted(reads.items()):
        if k in writes or any(k.startswith(pfx) for pfx in write_prefixes):
            continue
        rel0, ln0 = locs[0]
        errors.append(f"{rel0}:{ln0}: sb_* key '{k}' is read but never written anywhere (possible typo)")

    return {"ok": len(errors) == 0, "keys_checked": len(reads), "errors": errors}


def _scan_js_tokens(text: str) -> list[tuple[str, str, int]]:
    """Tokenize JS/KubeJS code while tracking lines and skipping comments/strings/regex literals."""
    tokens: list[tuple[str, str, int]] = []
    n = len(text)
    i = 0
    line = 1
    prev_tok_val = ""
    tpl_brace_stack: list[int] = []
    regex_prev = {
        "", "=", "(", "[", "{", ",", ";", ":", "?", "!", "&", "|", "^", "~",
        "+", "-", "*", "%", "<", ">", "return", "case", "throw", "typeof",
        "void", "delete", "in", "of", "new", "=>",
    }

    def _scan_template(start_idx: int, cur_line: int) -> tuple[int, int]:
        j = start_idx
        ln = cur_line
        while j < n:
            ch = text[j]
            if ch == "\n":
                ln += 1
                j += 1
            elif ch == "\\":
                if j + 1 < n and text[j + 1] == "\n":
                    ln += 1
                j += 2
            elif ch == "`":
                tokens.append(("STR", "`", ln))
                return j + 1, ln
            elif ch == "$" and j + 1 < n and text[j + 1] == "{":
                tpl_brace_stack.append(1)
                tokens.append(("PUNCT", "${", ln))
                return j + 2, ln
            else:
                j += 1
        return n, ln

    while i < n:
        ch = text[i]
        if ch in " \t\r":
            i += 1
            continue
        if ch == "\n":
            line += 1
            i += 1
            continue

        # Line comment
        if ch == "/" and i + 1 < n and text[i + 1] == "/":
            i += 2
            while i < n and text[i] != "\n":
                i += 1
            continue

        # Block comment
        if ch == "/" and i + 1 < n and text[i + 1] == "*":
            i += 2
            while i + 1 < n and not (text[i] == "*" and text[i + 1] == "/"):
                if text[i] == "\n":
                    line += 1
                i += 1
            i = min(n, i + 2)
            continue

        # String literal
        if ch in ('"', "'"):
            q = ch
            i += 1
            while i < n:
                c2 = text[i]
                if c2 == "\n":
                    line += 1
                    i += 1
                    break
                if c2 == "\\":
                    if i + 1 < n and text[i + 1] == "\n":
                        line += 1
                    i += 2
                    continue
                if c2 == q:
                    i += 1
                    break
                i += 1
            tokens.append(("STR", q, line))
            prev_tok_val = q
            continue

        # Template literal start
        if ch == "`":
            tokens.append(("STR", "`", line))
            prev_tok_val = "`"
            i, line = _scan_template(i + 1, line)
            continue

        # Regex literal heuristic
        if ch == "/" and prev_tok_val in regex_prev:
            i += 1
            in_cls = False
            while i < n:
                c2 = text[i]
                if c2 == "\n":
                    break
                if c2 == "\\":
                    i += 2
                    continue
                if c2 == "[":
                    in_cls = True
                elif c2 == "]" and in_cls:
                    in_cls = False
                elif c2 == "/" and not in_cls:
                    i += 1
                    while i < n and text[i].isalpha():
                        i += 1
                    break
                i += 1
            tokens.append(("STR", "/", line))
            prev_tok_val = "/"
            continue

        # Numbers
        if ch.isdigit() or (ch == "." and i + 1 < n and text[i + 1].isdigit()):
            j = i
            while j < n and (text[j].isalnum() or text[j] in "._"):
                j += 1
            tokens.append(("NUM", text[i:j], line))
            prev_tok_val = "0"
            i = j
            continue

        # Identifiers / keywords
        if ch.isalpha() or ch in ("_", "$"):
            j = i + 1
            while j < n and (text[j].isalnum() or text[j] in ("_", "$")):
                j += 1
            ident = text[i:j]
            kind = "KW" if ident in _JS_KEYWORDS else "ID"
            tokens.append((kind, ident, line))
            prev_tok_val = ident
            i = j
            continue

        # Template expression brace tracking
        if ch == "{":
            if tpl_brace_stack:
                tpl_brace_stack[-1] += 1
            tokens.append(("PUNCT", "{", line))
            prev_tok_val = "{"
            i += 1
            continue
        if ch == "}":
            if tpl_brace_stack:
                tpl_brace_stack[-1] -= 1
                if tpl_brace_stack[-1] == 0:
                    tpl_brace_stack.pop()
                    tokens.append(("PUNCT", "}", line))
                    prev_tok_val = "`"
                    i, line = _scan_template(i + 1, line)
                    continue
            tokens.append(("PUNCT", "}", line))
            prev_tok_val = "}"
            i += 1
            continue

        # Two-char operators we care about
        two = text[i:i + 2]
        if two in ("=>", "?.", "++", "--", "&&", "||", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/="):
            tokens.append(("PUNCT", two, line))
            prev_tok_val = two
            i += 2
            continue

        tokens.append(("PUNCT", ch, line))
        prev_tok_val = ch
        i += 1

    return tokens


def _collect_top_level_js_decls(tokens: list[tuple[str, str, int]]) -> set[str]:
    """Collect file/top-level var/let/const/function declarations shared across KubeJS scripts."""
    decls: set[str] = set()
    n = len(tokens)
    brace_depth = 0
    paren_depth = 0
    i = 0
    while i < n:
        kind, val, _ = tokens[i]
        if kind == "PUNCT":
            if val in ("{", "${"):
                brace_depth += 1
            elif val == "}":
                brace_depth = max(0, brace_depth - 1)
            elif val == "(":
                paren_depth += 1
            elif val == ")":
                paren_depth = max(0, paren_depth - 1)
            i += 1
            continue
        if brace_depth == 0 and paren_depth == 0 and kind == "KW":
            if val == "function" and i + 1 < n and tokens[i + 1][0] == "ID":
                decls.add(tokens[i + 1][1])
            elif val in ("var", "let", "const"):
                j = i + 1
                if j < n and tokens[j][0] == "ID":
                    decls.add(tokens[j][1])
                    # Also handle comma-separated top-level declarations
                    loc_paren = 0
                    loc_brace = 0
                    k = j + 1
                    while k < n:
                        tk, tv, _ = tokens[k]
                        if tk == "PUNCT":
                            if tv in ("(", "["):
                                loc_paren += 1
                            elif tv in (")", "]"):
                                loc_paren = max(0, loc_paren - 1)
                            elif tv == "{":
                                loc_brace += 1
                            elif tv == "}":
                                loc_brace = max(0, loc_brace - 1)
                            elif tv == ";" and loc_paren == 0 and loc_brace == 0:
                                break
                            elif tv == "," and loc_paren == 0 and loc_brace == 0:
                                if k + 1 < n and tokens[k + 1][0] == "ID":
                                    decls.add(tokens[k + 1][1])
                        k += 1
        i += 1
    return decls


def _scan_tokens_no_undef(
    rel: str,
    tokens: list[tuple[str, str, int]],
    shared_globals: set[str],
) -> list[str]:
    """Scope-aware JS undefined-identifier check over tokenized KubeJS source."""
    errors: list[str] = []
    n = len(tokens)

    # Precompute matching parens for arrow-function `(a, b) =>` detection
    paren_match: dict[int, int] = {}
    p_stack: list[int] = []
    for idx, (k, v, _) in enumerate(tokens):
        if k == "PUNCT" and v == "(":
            p_stack.append(idx)
        elif k == "PUNCT" and v == ")" and p_stack:
            paren_match[p_stack.pop()] = idx

    # Scope stack: list of (scope_set, is_brace_scoped)
    # Scope 0 holds builtins + shared top-level declarations across sibling scripts.
    scopes: list[set[str]] = [set(shared_globals)]
    brace_to_pop: list[int] = []  # number of extra pending scopes popped with next '{' -> '}'
    pending_func_params: set[str] = set()
    block_hoist_cache: dict[int, set[str]] = {}

    # Find top-level and block-level function declarations in each `{ ... }` block for hoisting
    b_stack: list[int] = [0]
    block_hoist_cache[0] = set()
    for idx, (k, v, _) in enumerate(tokens):
        if k == "PUNCT" and v in ("{", "${"):
            b_stack.append(idx)
            block_hoist_cache[idx] = set()
        elif k == "PUNCT" and v == "}" and len(b_stack) > 1:
            b_stack.pop()
        elif k == "KW" and v == "function" and idx + 1 < n and tokens[idx + 1][0] == "ID":
            prev_is_expr = idx > 0 and tokens[idx - 1][1] in ("=", "(", "[", "{", ",", ":", ";", "return")
            if not prev_is_expr:
                block_hoist_cache[b_stack[-1]].add(tokens[idx + 1][1])
    scopes[0].update(block_hoist_cache[0])

    def _is_defined(name: str) -> bool:
        return any(name in s for s in scopes)

    def _collect_destructure_names(start_idx: int) -> tuple[set[str], int]:
        names: set[str] = set()
        depth = 0
        k = start_idx
        while k < n:
            tk, tv, _ = tokens[k]
            if tk == "PUNCT" and tv in ("{", "["):
                depth += 1
            elif tk == "PUNCT" and tv in ("}", "]"):
                depth -= 1
                if depth <= 0:
                    return names, k + 1
            elif tk == "ID":
                if not (k + 1 < n and tokens[k + 1][1] == ":"):
                    names.add(tv)
            k += 1
        return names, k

    def _extract_param_names(lo: int, hi: int) -> set[str]:
        pnames: set[str] = set()
        k = lo
        br_depth = 0
        while k < hi:
            tk, tv, _ = tokens[k]
            if tk == "PUNCT" and tv in ("(", "[", "{"):
                br_depth += 1
            elif tk == "PUNCT" and tv in (")", "]", "}"):
                br_depth = max(0, br_depth - 1)
            elif tk == "ID" and br_depth == 0:
                if k + 1 >= hi or tokens[k + 1][1] in (",", "=", ")"):
                    pnames.add(tv)
            k += 1
        return pnames

    var_hoist_memo: dict[int, set[str]] = {}

    def _collect_block_var_hoists(open_brace_idx: int) -> set[str]:
        cached_h = var_hoist_memo.get(open_brace_idx)
        if cached_h is not None:
            return cached_h
        hoisted: set[str] = set(block_hoist_cache.get(open_brace_idx, set()))
        k = open_brace_idx + 1
        depth = 1
        fn_depth = 0
        while k < n and depth > 0:
            tk, tv, _ = tokens[k]
            if tk == "PUNCT" and tv in ("{", "${"):
                depth += 1
                if k > 0 and tokens[k - 1][1] == "=>":
                    fn_depth += 1
            elif tk == "PUNCT" and tv == "}":
                depth -= 1
                if fn_depth > 0:
                    fn_depth -= 1
            elif tk == "KW" and tv == "function":
                # Skip inside nested function bodies
                while k < n and tokens[k][1] != "{":
                    k += 1
                if k < n:
                    depth += 1
                    fn_depth += 1
            elif tk == "KW" and tv == "var" and fn_depth == 0:
                if k + 1 < n and tokens[k + 1][0] == "ID":
                    hoisted.add(tokens[k + 1][1])
            k += 1
        var_hoist_memo[open_brace_idx] = hoisted
        return hoisted

    # Precompute all arrow-expr vs arrow-block ranges? We handle expression arrows inline by pushing a local scope.
    arrow_expr_scopes: list[tuple[set[str], int, int]] = []  # (names, end_paren_depth, end_brace_depth)
    cur_brace_depth = 0
    cur_paren_depth = 0
    for_head_depth = -1
    ternary_depth = 0
    i = 0

    while i < n:
        kind, val, lineno = tokens[i]

        # Close expression-bodied arrow scopes when statement/arg separator is reached at matching depth
        if kind == "PUNCT":
            while arrow_expr_scopes and cur_paren_depth <= arrow_expr_scopes[-1][1] and cur_brace_depth <= arrow_expr_scopes[-1][2]:
                if (cur_paren_depth < arrow_expr_scopes[-1][1]) or (cur_brace_depth < arrow_expr_scopes[-1][2]) or (val in (",", ";", ")", "]", "}")):
                    arrow_expr_scopes.pop()
                else:
                    break

        if kind == "PUNCT":
            if val == "?":
                ternary_depth += 1
            elif val == ":" and ternary_depth > 0:
                ternary_depth -= 1
            elif val in ("{", "${"):
                cur_brace_depth += 1
                new_scope = set(pending_func_params)
                pending_func_params.clear()
                new_scope.update(_collect_block_var_hoists(i))
                scopes.append(new_scope)
                brace_to_pop.append(cur_brace_depth)
            elif val == "}":
                if brace_to_pop and brace_to_pop[-1] == cur_brace_depth:
                    brace_to_pop.pop()
                    if len(scopes) > 1:
                        scopes.pop()
                cur_brace_depth = max(0, cur_brace_depth - 1)
            elif val == "(":
                # Check arrow function `(params) =>`
                close_p = paren_match.get(i, -1)
                if close_p > i and close_p + 1 < n and tokens[close_p + 1][1] == "=>":
                    pnames = _extract_param_names(i + 1, close_p)
                    if close_p + 2 < n and tokens[close_p + 2][1] == "{":
                        pending_func_params.update(pnames)
                    else:
                        arrow_expr_scopes.append((pnames, cur_paren_depth, cur_brace_depth))
                    i = close_p + 2
                    continue
                cur_paren_depth += 1
            elif val == ")":
                cur_paren_depth = max(0, cur_paren_depth - 1)
                if for_head_depth >= 0 and cur_paren_depth == for_head_depth:
                    for_head_depth = -1
            i += 1
            continue

        if kind == "KW":
            if val == "for" and i + 1 < n and tokens[i + 1][1] == "(":
                for_head_depth = cur_paren_depth
                i += 1
                continue
            if val == "catch" and i + 1 < n and tokens[i + 1][1] == "(":
                close_c = paren_match.get(i + 1, -1)
                if close_c > i + 1:
                    pending_func_params.update(_extract_param_names(i + 2, close_c))
                    i = close_c + 1
                    continue
            if val == "function":
                k = i + 1
                if k < n and tokens[k][0] == "ID":
                    pending_func_params.add(tokens[k][1])
                    k += 1
                if k < n and tokens[k][1] == "(":
                    close_f = paren_match.get(k, -1)
                    if close_f > k:
                        pending_func_params.update(_extract_param_names(k + 1, close_f))
                        i = close_f + 1
                        continue
            if val in ("var", "let", "const"):
                target_scope = scopes[0] if (val == "var" and len(scopes) == 1) else scopes[-1]
                k = i + 1
                while k < n:
                    tk, tv, _ = tokens[k]
                    if tk == "PUNCT" and tv in ("{", "["):
                        dnames, next_k = _collect_destructure_names(k)
                        target_scope.update(dnames)
                        k = next_k
                    elif tk == "ID":
                        target_scope.add(tv)
                        k += 1
                    else:
                        break
                    # Skip initializer value while checking if `, anotherVar = ...` follows!
                    loc_p = 0
                    loc_b = 0
                    has_comma_next = False
                    scan_k = k
                    while scan_k < n:
                        sk, sv, _ = tokens[scan_k]
                        if sk == "PUNCT":
                            if sv in ("(", "["):
                                loc_p += 1
                            elif sv in (")", "]"):
                                loc_p = max(0, loc_p - 1)
                            elif sv in ("{", "${"):
                                loc_b += 1
                            elif sv == "}":
                                loc_b = max(0, loc_b - 1)
                            elif sv == "," and loc_p == 0 and loc_b == 0:
                                has_comma_next = True
                                break
                            elif sv == ";" and loc_p == 0 and loc_b == 0:
                                break
                        elif sk == "KW" and sv in ("in", "of") and loc_p == 0 and loc_b == 0:
                            break
                        scan_k += 1
                    if not has_comma_next:
                        break
                    # Only advance k to skip `,` if there's an initializer on RHS we STILL want checked;
                    # Wait: we DO want RHS identifiers checked! So just add comma-declared vars first and let main loop check RHS!
                    k = scan_k + 1
                # Re-add comma-declared vars into target_scope without skipping RHS expressions in main loop:
                # We already added all comma-separated LHS vars above, so just advance past `let`!
                i += 1
                continue
            i += 1
            continue

        if kind == "ID":
            # Single-param arrow function `x => ...`
            if i + 1 < n and tokens[i + 1][1] == "=>":
                if i + 2 < n and tokens[i + 2][1] == "{":
                    pending_func_params.add(val)
                else:
                    arrow_expr_scopes.append(({val}, cur_paren_depth, cur_brace_depth))
                i += 2
                continue

            # Skip member property accesses `obj.prop` / `obj?.prop`
            prev_val = tokens[i - 1][1] if i > 0 else ""
            if prev_val in (".", "?."):
                i += 1
                continue

            # Skip object literal keys `{ foo: 1, bar: 2 }` when not in ternary `? x : y`
            next_val = tokens[i + 1][1] if i + 1 < n else ""
            if next_val == ":" and ternary_depth == 0 and prev_val in ("{", ",", ""):
                i += 1
                continue

            # Skip statement labels `loopLabel: for (...)`
            if next_val == ":" and prev_val in ("", ";", "{", "}"):
                i += 1
                continue

            in_arrow = any(val in aset for aset, _, _ in arrow_expr_scopes)
            if not _is_defined(val) and not in_arrow:
                errors.append(f"{rel}:{lineno}: undefined identifier '{val}'")

        i += 1

    return errors


def lint_kubejs_no_undef(
    pack_dir: Path,
    *,
    extra_js_texts: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Blind-Spot Check C: scope-aware static undefined-identifier scan for server_scripts & client_scripts."""
    kubejs_dir = pack_dir / "01_blueprint" / "manual_overrides" / "kubejs"
    cache_p = get_tool_cache_dir(pack_dir) / "no_undef_cache.json"
    cache_data: dict[str, Any] = {}
    if not extra_js_texts and os.path.isfile(win_long_path(cache_p)):
        try:
            loaded = read_json_utf8(cache_p)
            if isinstance(loaded, dict):
                cache_data = loaded
        except Exception:
            cache_data = {}

    allow_sig = hashlib.sha1("\n".join(sorted(_KUBEJS_GLOBAL_ALLOWLIST)).encode("utf-8")).hexdigest()[:16]
    errors: list[str] = []
    files_checked = 0
    cache_dirty = False

    for sub in ("server_scripts", "client_scripts", "startup_scripts"):
        sub_dir = kubejs_dir / sub
        raw_files: list[tuple[str, str]] = []
        sub_hasher = hashlib.sha256()
        sub_hasher.update(f"allow={allow_sig};sub={sub}\n".encode("utf-8"))

        if os.path.isdir(win_long_path(sub_dir)):
            for fp in sorted(sub_dir.rglob("*.js")):
                rel = fp.relative_to(pack_dir).as_posix()
                body = read_utf8(fp)
                raw_files.append((rel, body))
                sub_hasher.update(rel.encode("utf-8"))
                sub_hasher.update(hashlib.sha1(body.encode("utf-8", errors="surrogatepass")).digest())

        if extra_js_texts:
            for rel, body in sorted(extra_js_texts.items()):
                norm_rel = rel.replace("\\", "/")
                matched_sub = None
                for cand_sub in ("server_scripts", "client_scripts", "startup_scripts"):
                    if f"/{cand_sub}/" in norm_rel or norm_rel.startswith(f"{cand_sub}/"):
                        matched_sub = cand_sub
                        break
                if (matched_sub or "server_scripts") == sub:
                    raw_files.append((rel, body))
                    sub_hasher.update(rel.encode("utf-8"))
                    sub_hasher.update(hashlib.sha1(body.encode("utf-8", errors="surrogatepass")).digest())

        files_checked += len(raw_files)
        sub_sig = sub_hasher.hexdigest()
        if not extra_js_texts and cache_data.get(sub) and isinstance(cache_data[sub], dict):
            if cache_data[sub].get("sig") == sub_sig and isinstance(cache_data[sub].get("errors"), list):
                errors.extend(str(e) for e in cache_data[sub]["errors"])
                continue

        parsed_files: list[tuple[str, list[tuple[str, str, int]]]] = []
        shared_globals: set[str] = set(_KUBEJS_GLOBAL_ALLOWLIST)
        for rel, body in raw_files:
            toks = _scan_js_tokens(body)
            shared_globals.update(_collect_top_level_js_decls(toks))
            parsed_files.append((rel, toks))

        sub_errs: list[str] = []
        for rel, toks in parsed_files:
            sub_errs.extend(_scan_tokens_no_undef(rel, toks, shared_globals))
        errors.extend(sub_errs)
        if not extra_js_texts:
            cache_data[sub] = {"sig": sub_sig, "errors": sub_errs}
            cache_dirty = True

    if cache_dirty and not extra_js_texts:
        try:
            write_json_utf8(cache_p, cache_data)
        except Exception:
            pass

    return {"ok": len(errors) == 0, "files_checked": files_checked, "errors": errors}


def run_blueprint_static_blindspot_gates(pack_dir: Path) -> dict[str, Any]:
    """Run all 3 blind-spot static checks (override IDs, sb_* keys, KubeJS no-undef)."""
    id_res = lint_registry_ids_in_overrides(pack_dir)
    sb_res = lint_sb_persistent_keys(pack_dir)
    undef_res = lint_kubejs_no_undef(pack_dir)
    errors = list(id_res["errors"]) + list(sb_res["errors"]) + list(undef_res["errors"])
    return {
        "ok": len(errors) == 0,
        "id_refs_checked": id_res["refs_checked"],
        "sb_keys_checked": sb_res["keys_checked"],
        "js_no_undef_checked": undef_res["files_checked"],
        "errors": errors,
    }


def main(argv: Sequence[str] | None = None) -> int:
    """CLI entry point for static pre-flight linting."""
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Pre-flight lint for JS, JSON, and SNBT.")
    parser.add_argument("target", help="Pack name under packs/ or explicit directory path.")
    args = parser.parse_args(argv)

    candidate = Path(args.target)
    if os.path.isdir(win_long_path(candidate)):
        target_dir = candidate
    else:
        target_dir = PACKS_DIR / args.target / "03_instance"

    try:
        res = lint_directory(target_dir)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    status = "PASS" if res["ok"] else "FAIL"
    print(f"[{status}] preflight_lint checked={res['checked']} errors={len(res['errors'])}")
    for err in res["errors"]:
        print(f"  - {err}", file=sys.stderr)
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
