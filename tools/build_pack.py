"""Stage 4: Blueprint compiler with zero-hallucination ID lock, Registry Diff & linting."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sys
from typing import Any, Sequence

ENGINE_DIR = Path(__file__).resolve().parent
COMPILERS_DIR = Path(__file__).resolve().parent
for _p in (str(ENGINE_DIR), str(COMPILERS_DIR)):
    if _p not in sys.path:
        sys.path.insert(0, _p)

from gen_symbol_map import generate_symbol_map  # noqa: E402
from preflight_lint import lint_directory, lint_single_file, run_blueprint_static_blindspot_gates  # noqa: E402
from truth_dump import compute_registry_diff, parse_symbol_map  # noqa: E402
from update_classes import NEOFORGE_VERSION, compute_server_update_info  # noqa: E402
from utils import (
    resolve_pack_dir,  # noqa: E402
    PACKS_DIR,
    configure_utf8_stdio,
    copy_file_long,
    ensure_dir,
    load_charter_and_verify_lock,
    read_json_utf8,
    read_utf8,
    win_long_path,
    write_json_utf8,
    write_utf8,
)


def _check_id(ref: str, kind: str, symbol_map: dict[str, set[str]], errors: list[str]) -> None:
    """Verify a single item/tag/biome/structure ID against SYMBOL_MAP.md."""
    cleaned = str(ref).strip()
    if not cleaned:
        return
    if cleaned.startswith("#"):
        tag_id = cleaned[1:]
        if tag_id not in symbol_map["tags"]:
            errors.append(f"Unknown tag '#{tag_id}'")
        return
    if cleaned not in symbol_map[kind]:
        errors.append(f"Unknown {kind[:-1]} '{cleaned}'")


def _collect_kubejs_custom_items(pack_dir: Path) -> set[str]:
    """Extract custom starfall_bastion:* item/block IDs declared in startup_scripts."""
    custom_ids: set[str] = set()
    startup_dir = pack_dir / "01_blueprint" / "manual_overrides" / "kubejs" / "startup_scripts"
    if not os.path.isdir(win_long_path(startup_dir)):
        return custom_ids
    for js_file in sorted(startup_dir.glob("*.js")):
        txt = read_utf8(js_file)
        for match in re.findall(r'event\.create\(\s*["\'](starfall_bastion:[a-z0-9_]+)["\']', txt):
            custom_ids.add(match)
    return custom_ids


def validate_blueprint_ids(pack_dir: Path, symbol_map: dict[str, set[str]]) -> None:
    """Enforce Guardrail #5: zero-hallucination ID check across all blueprint files."""
    bp = pack_dir / "01_blueprint"
    errors: list[str] = []
    custom_items = _collect_kubejs_custom_items(pack_dir)
    if custom_items:
        symbol_map = {k: set(v) for k, v in symbol_map.items()}
        symbol_map["items"].update(custom_items)

    ores_path = bp / "ores.json"
    if os.path.isfile(win_long_path(ores_path)):
        ores = read_json_utf8(ores_path)
        for ore in ores.get("ores", []):
            if isinstance(ore, dict):
                for k in ("id", "item", "drop"):
                    if ore.get(k):
                        _check_id(str(ore[k]), "items", symbol_map, errors)
                for b in ore.get("biomes", []):
                    _check_id(str(b), "biomes", symbol_map, errors)

    structs_path = bp / "structures.json"
    if os.path.isfile(win_long_path(structs_path)):
        structs = read_json_utf8(structs_path)
        for st in structs.get("structures", []):
            if isinstance(st, dict):
                if st.get("id"):
                    _check_id(str(st["id"]), "structures", symbol_map, errors)
                for b in st.get("biomes", []):
                    _check_id(str(b), "biomes", symbol_map, errors)

    recipes_path = bp / "recipes_override.json"
    if os.path.isfile(win_long_path(recipes_path)):
        rec_data = read_json_utf8(recipes_path)
        for item_id in rec_data.get("disabled_items", []):
            _check_id(str(item_id), "items", symbol_map, errors)
        for item_id in rec_data.get("base_materials", []):
            _check_id(str(item_id), "items", symbol_map, errors)
        for rec in rec_data.get("recipes", []):
            if not isinstance(rec, dict):
                continue
            for bucket in ("inputs", "outputs", "byproducts"):
                val = rec.get(bucket)
                if isinstance(val, dict):
                    for k in val:
                        _check_id(str(k), "items", symbol_map, errors)
                elif isinstance(val, list):
                    for elem in val:
                        if isinstance(elem, str):
                            _check_id(elem, "items", symbol_map, errors)
                        elif isinstance(elem, dict) and elem.get("item"):
                            _check_id(str(elem["item"]), "items", symbol_map, errors)

    # FTB Quests chapters retired in Starfall Bastion v1.0.0 (replaced by 3x3 Sand Table & Top-HUD onboarding)

    if errors:
        preview = "; ".join(errors[:20])
        raise ValueError(f"Guardrail #5 ID check failed ({len(errors)} error(s)): {preview}")


def _resolve_layered_keybinds(keybinds: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[str]]:
    """Guardrail #12: allow shared keys across contexts, clear same-context conflicts."""
    seen: dict[tuple[str, str], str] = {}
    resolved: list[dict[str, Any]] = []
    conflicts: list[str] = []

    for entry in keybinds:
        if not isinstance(entry, dict):
            continue
        action = str(entry.get("action") or "")
        key = str(entry.get("key") or "key.keyboard.unknown")
        context = str(entry.get("context") or "universal").lower()
        pair = (context, key)
        if key != "key.keyboard.unknown" and pair in seen:
            conflicts.append(
                f"Context '{context}' key '{key}' conflicted between '{seen[pair]}' and '{action}' -> unbound '{action}'"
            )
            resolved.append({"action": action, "context": context, "key": "key.keyboard.unknown"})
        else:
            seen[pair] = action
            resolved.append({"action": action, "context": context, "key": key})
    return resolved, conflicts


def _ftb_hex_id(seed: str) -> str:
    """Return deterministic positive 64-bit 16-char uppercase hex ID for FTB Quests 1.21.1."""
    val = int(hashlib.sha256(seed.encode("utf-8")).hexdigest()[:16], 16) & 0x7FFFFFFFFFFFFFFF
    if val == 0:
        val = 1
    return f"{val:016X}"


def _compile_chapter_snbt(
    ch_data: dict[str, Any],
    *,
    order_index: int = 0,
    filename: str = "",
    quest_id_map: dict[str, str] | None = None,
) -> tuple[str, dict[str, Any]]:
    """Render a blueprint chapter JSON dict into FTB Quests 2101 SNBT and lang entries."""
    raw_ch_id = str(ch_data.get("chapter_id") or f"chapter_{order_index + 1:02d}")
    ch_hex = _ftb_hex_id(f"chapter:{raw_ch_id}")
    ch_title = str(ch_data.get("title") or "Untitled Chapter")
    ch_filename = str(filename or raw_ch_id)
    lang_entries: dict[str, Any] = {f"chapter.{ch_hex}.title": ch_title}
    qmap = quest_id_map if quest_id_map is not None else {}

    quests_lines: list[str] = []
    for idx, q in enumerate(ch_data.get("quests", [])):
        raw_qid = str(q.get("id") or f"{raw_ch_id}_q_{idx + 1:03d}")
        q_hex = qmap.get(raw_qid) or _ftb_hex_id(f"quest:{raw_qid}")
        q_title = str(q.get("title") or f"Quest {idx + 1}")
        lang_entries[f"quest.{q_hex}.title"] = q_title
        q_desc = q.get("description")
        if isinstance(q_desc, list) and q_desc:
            lang_entries[f"quest.{q_hex}.quest_desc"] = [str(line) for line in q_desc]

        dep_hexes: list[str] = []
        for d in q.get("dependencies", []):
            d_str = str(d)
            if d_str in qmap:
                dep_hexes.append(qmap[d_str])
            elif len(d_str) == 16 and all(c in "0123456789ABCDEFabcdef" for c in d_str):
                dep_hexes.append(d_str.upper())

        task_blocks: list[str] = []
        for tidx, t in enumerate(q.get("tasks", [])):
            t_hex = _ftb_hex_id(f"task:{raw_qid}:{tidx}")
            item = json.dumps(str(t.get("item") or "minecraft:stone"), ensure_ascii=False)
            cnt = int(t.get("count", 1))
            task_blocks.append(
                "\n".join(
                    [
                        "\t\t\t\t{",
                        f'\t\t\t\t\tid: "{t_hex}"',
                        f"\t\t\t\t\titem: {{ count: {cnt}, id: {item} }}",
                        '\t\t\t\t\ttype: "item"',
                        "\t\t\t\t}",
                    ]
                )
            )
        tasks_str = "\n".join(task_blocks)
        q_fields = [
            "\t\t{",
        ]
        if dep_hexes:
            deps_str = ", ".join(json.dumps(dh, ensure_ascii=False) for dh in dep_hexes)
            q_fields.append(f"\t\t\tdependencies: [{deps_str}]")
        q_fields.extend(
            [
                f'\t\t\tid: "{q_hex}"',
                "\t\t\ttasks: [",
                tasks_str,
                "\t\t\t]",
                f"\t\t\tx: {idx * 3.0}d",
                "\t\t\ty: 0.0d",
                "\t\t}",
            ]
        )
        quests_lines.append("\n".join(q_fields))

    quests_body = "\n".join(quests_lines)
    snbt_text = "\n".join(
        [
            "{",
            "\tdefault_hide_dependency_lines: false",
            '\tdefault_quest_shape: ""',
            f"\tfilename: {json.dumps(ch_filename, ensure_ascii=False)}",
            '\tgroup: ""',
            f'\tid: "{ch_hex}"',
            "\timages: [ ]",
            f"\torder_index: {int(order_index)}",
            "\tquest_links: [ ]",
            "\tquests: [",
            quests_body,
            "\t]",
            "}",
            "",
        ]
    )
    return snbt_text, lang_entries


def _is_client_only_override(rel: Path) -> bool:
    """Return True for manual_overrides paths that belong strictly on the client."""
    rel_posix = rel.as_posix().lower()
    return (
        rel_posix.startswith(("resourcepacks", "shaderpacks"))
        or rel_posix.startswith("kubejs/client_scripts/")
        or rel_posix.startswith("config/defaultoptions/")
        or rel_posix == "config/defaultoptions-common.toml"
        or rel_posix.startswith("config/fancymenu/")
    )


GENERATED_KUBEJS_SCRIPTS: frozenset[str] = frozenset(
    {
        "kubejs/server_scripts/factory_recipes.js",
        "kubejs/client_scripts/factory_tooltips_and_hide.js",
    }
)


def _purge_stale_kubejs_scripts(bp_dir: Path, targets: Sequence[Path]) -> list[str]:
    """Delete instance KubeJS scripts that no longer exist in manual_overrides (renamed/merged files).

    Without this, a renamed or merged script would linger in 03_instance and be loaded twice
    (duplicate function definitions and double-registered event handlers).
    """
    overrides_dir = bp_dir / "manual_overrides"
    removed: list[str] = []
    for target_root in targets:
        for sub in ("server_scripts", "client_scripts"):
            inst_dir = target_root / "kubejs" / sub
            if not os.path.isdir(win_long_path(inst_dir)):
                continue
            for fp in sorted(inst_dir.glob("*.js")):
                rel_posix = f"kubejs/{sub}/{fp.name}"
                if rel_posix in GENERATED_KUBEJS_SCRIPTS:
                    continue
                if os.path.isfile(win_long_path(overrides_dir / "kubejs" / sub / fp.name)):
                    continue
                os.unlink(win_long_path(fp))
                removed.append(f"{target_root.name}/{rel_posix}")
    return removed


def _overlay_manual_overrides(bp_dir: Path, targets: Sequence[Path]) -> int:
    """Copy 01_blueprint/manual_overrides/ verbatim over compiled instance outputs."""
    overrides_dir = bp_dir / "manual_overrides"
    if not os.path.isdir(win_long_path(overrides_dir)):
        return 0
    _purge_stale_kubejs_scripts(bp_dir, targets)
    copied = 0
    for src_file in sorted(overrides_dir.rglob("*")):
        if not os.path.isfile(win_long_path(src_file)):
            continue
        rel = src_file.relative_to(overrides_dir)
        is_client_only = _is_client_only_override(rel)
        for target_root in targets:
            if is_client_only and target_root.name == "server":
                continue
            copy_file_long(src_file, target_root / rel)
        copied += 1
    return copied


def _lint_compiled_outputs(side_dir: Path, bp_dir: Path) -> dict[str, Any]:
    """Run pre-flight lint only on factory-compiled outputs and manual_overrides."""
    sub_targets = [
        side_dir / "kubejs",
        side_dir / "defaultconfigs",
        side_dir / "datapacks",
        side_dir / "config" / "ftbquests",
        side_dir / "config" / "defaultoptions",
        side_dir / "config" / "fancymenu",
    ]
    checked = {"js": 0, "json": 0, "snbt": 0}
    errors: list[str] = []
    seen_dirs: set[Path] = set()
    for target in sub_targets:
        abs_t = Path(os.path.abspath(os.fspath(target)))
        if abs_t in seen_dirs or not os.path.isdir(win_long_path(abs_t)):
            continue
        seen_dirs.add(abs_t)
        res = lint_directory(abs_t)
        for k in ("js", "json", "snbt"):
            checked[k] += res["checked"][k]
        errors.extend(res["errors"])

    overrides_dir = bp_dir / "manual_overrides"
    if os.path.isdir(win_long_path(overrides_dir)):
        for src_file in sorted(overrides_dir.rglob("*")):
            if not os.path.isfile(win_long_path(src_file)):
                continue
            rel = src_file.relative_to(overrides_dir)
            if side_dir.name == "server" and _is_client_only_override(rel):
                continue
            dest_file = Path(os.path.abspath(os.fspath(side_dir / rel)))
            if any(d in dest_file.parents for d in seen_dirs):
                continue
            kind, err = lint_single_file(dest_file, base_dir=side_dir)
            if kind is not None:
                checked[kind] += 1
            if err is not None:
                errors.append(err)

    return {"ok": len(errors) == 0, "checked": checked, "errors": errors}


def _compute_client_mods_fingerprint(pack_dir: Path) -> str:
    """Compute stable SHA-256 fingerprint over client/both mod filenames and hashes."""
    mod_list_p = pack_dir / "01_blueprint" / "mod_list.json"
    if not os.path.isfile(win_long_path(mod_list_p)):
        return ""
    mods_raw = read_json_utf8(mod_list_p).get("mods", [])
    items = []
    for m in mods_raw:
        if not isinstance(m, dict):
            continue
        side = str(m.get("side") or "both").lower()
        if side in ("both", "client"):
            fn = str(m.get("filename") or "")
            h = str(m.get("sha1") or m.get("sha512") or "").lower()
            items.append(f"{fn}:{h}")
    payload = "\n".join(sorted(items)).encode("utf-8")
    return hashlib.sha256(payload).hexdigest().lower()


def build_pack(pack_name: str = "2026_Starfall_Bastion") -> dict[str, Any]:
    """Compile a modpack blueprint to 03_instance/{server,client} and run preflight lint."""
    pack_dir = resolve_pack_dir(pack_name)
    charter = load_charter_and_verify_lock(pack_dir)
    truth_dir = pack_dir / "02_truth_dump"
    symbol_map_path = truth_dir / "SYMBOL_MAP.md"
    symbol_map = parse_symbol_map(symbol_map_path)

    # Guardrail #9: Registry Diff lock for already-released packs
    if charter.get("is_released") is True:
        prev_map = truth_dir / "SYMBOL_MAP_PREV.md"
        if os.path.isfile(win_long_path(prev_map)):
            removed = compute_registry_diff(prev_map, symbol_map_path)
            if removed.get("items"):
                raise RuntimeError(
                    f"Guardrail #9 Registry Diff blocked build! Removed released items: {removed['items'][:10]}"
                )

    # Guardrail #5: Zero-hallucination ID check
    validate_blueprint_ids(pack_dir, symbol_map)

    bp = pack_dir / "01_blueprint"
    server_dir = ensure_dir(pack_dir / "03_instance" / "server")
    client_dir = ensure_dir(pack_dir / "03_instance" / "client")

    ores_data = (
        read_json_utf8(bp / "ores.json")
        if os.path.isfile(win_long_path(bp / "ores.json"))
        else {"primary_worldgen_mod": "", "disabled_ore_mods": [], "ores": []}
    )
    structs_data = (
        read_json_utf8(bp / "structures.json")
        if os.path.isfile(win_long_path(bp / "structures.json"))
        else {"structures": []}
    )
    recipes_data = (
        read_json_utf8(bp / "recipes_override.json")
        if os.path.isfile(win_long_path(bp / "recipes_override.json"))
        else {"disabled_items": [], "tooltips": {}, "unified_tags": {}, "recipes": []}
    )
    keybinds_raw = (
        read_json_utf8(bp / "keybinds.json")
        if os.path.isfile(win_long_path(bp / "keybinds.json"))
        else []
    )

    # 1. Server KubeJS recipes script (shared to both sides)
    disabled_items = [str(x) for x in recipes_data.get("disabled_items", [])]
    recipes_js_lines = [
        "// Auto-generated by MC Modpack Factory (Stage 4)",
        "ServerEvents.recipes(event => {",
    ]
    for item_id in disabled_items:
        recipes_js_lines.append(f"  event.remove({{ output: {json.dumps(item_id)} }});")
    for rec in recipes_data.get("recipes", []):
        if not isinstance(rec, dict):
            continue
        outputs = rec.get("outputs") or {}
        inputs = rec.get("inputs") or {}
        if isinstance(outputs, dict) and outputs and isinstance(inputs, dict) and inputs:
            out_item, out_cnt = next(iter(outputs.items()))
            in_list = []
            for in_id, in_cnt in inputs.items():
                for _ in range(int(in_cnt)):
                    in_list.append(str(in_id))
            recipes_js_lines.append(
                f"  event.shapeless({json.dumps(f'{int(out_cnt)}x {out_item}')}, {json.dumps(in_list)});"
            )
    recipes_js_lines.append("});")
    recipes_js = "\n".join(recipes_js_lines) + "\n"
    write_utf8(server_dir / "kubejs" / "server_scripts" / "factory_recipes.js", recipes_js)
    write_utf8(client_dir / "kubejs" / "server_scripts" / "factory_recipes.js", recipes_js)

    # 2. Client KubeJS Tooltip + EMI/JEI Hide List (Guardrail #13)
    tooltips: dict[str, str] = dict(recipes_data.get("tooltips", {}))
    client_js_lines = [
        "// Auto-generated by MC Modpack Factory (Guardrail #13)",
        "ItemEvents.modifyTooltips(event => {",
    ]
    for item_id in disabled_items:
        tip = tooltips.get(item_id, "此物品已由模組包停用或統一整合。")
        client_js_lines.append(f"  event.add({json.dumps(item_id)}, [{json.dumps(tip, ensure_ascii=False)}]);")
    for item_id, tip in tooltips.items():
        if item_id not in disabled_items:
            client_js_lines.append(f"  event.add({json.dumps(item_id)}, [{json.dumps(tip, ensure_ascii=False)}]);")
    client_js_lines.append("});")
    client_js_lines.append('RecipeViewerEvents.removeEntries("item", event => {')
    for item_id in disabled_items:
        client_js_lines.append(f"  event.remove({json.dumps(item_id)});")
    client_js_lines.append("});")
    write_utf8(
        client_dir / "kubejs" / "client_scripts" / "factory_tooltips_and_hide.js",
        "\n".join(client_js_lines) + "\n",
    )

    # 3. Guardrail #7 & #10: Server configs exclusively under defaultconfigs/
    default_ores_cfg = {
        "primary_worldgen_mod": ores_data.get("primary_worldgen_mod", ""),
        "disable_duplicate_native_ores_for": ores_data.get("disabled_ore_mods", []),
        "ores": ores_data.get("ores", []),
    }
    write_json_utf8(server_dir / "defaultconfigs" / "factory_worldgen_ores.json", default_ores_cfg)
    write_json_utf8(client_dir / "defaultconfigs" / "factory_worldgen_ores.json", default_ores_cfg)

    # 4. Datapack skeleton
    for root_side in (server_dir, client_dir):
        dp_root = root_side / "datapacks" / "factory_worldgen"
        write_json_utf8(
            dp_root / "pack.mcmeta",
            {"pack": {"pack_format": 15, "description": f"{pack_name} Factory Datapack"}},
        )
        write_json_utf8(dp_root / "ores_override.json", ores_data)
        write_json_utf8(dp_root / "structures_override.json", structs_data)

    # 5. FTB Quests retired in v1.0.0: clean any stale compiled ftbquests chapters/lang dirs
    for root_side in (server_dir, client_dir):
        stale_ftb_dir = root_side / "config" / "ftbquests"
        if os.path.isdir(win_long_path(stale_ftb_dir)):
            shutil.rmtree(win_long_path(stale_ftb_dir))

    # 6. Context-layered keybinds (Guardrail #12) + FancyMenu watermark
    resolved_keys, key_conflicts = _resolve_layered_keybinds(
        keybinds_raw if isinstance(keybinds_raw, list) else []
    )
    keybind_lines = [f"{k['context']}|{k['action']}={k['key']}" for k in resolved_keys]
    stale_keybinds = client_dir / "config" / "defaultoptions" / "keybinds.txt"
    if os.path.isfile(win_long_path(stale_keybinds)):
        os.unlink(win_long_path(stale_keybinds))
    write_utf8(client_dir / "config" / "defaultoptions" / "keybindings.txt", "\n".join(keybind_lines) + "\n")

    wm_tpl = ENGINE_DIR / "templates" / "fancymenu_watermark.txt"
    if os.path.isfile(win_long_path(wm_tpl)):
        wm_text = read_utf8(wm_tpl)
        wm_text = wm_text.replace("{{PACK_NAME}}", str(charter["pack_name"])).replace(
            "{{VERSION}}", str(charter["version"])
        )
        write_utf8(client_dir / "config" / "fancymenu" / "factory_watermark.txt", wm_text)

    # 7. manual_overrides overlay (server build metadata is written after the overlay, see 7d)
    repo_slug = str(charter.get("github_repo") or "leacender01/2026_Starfall_Bastion")
    for root_side in (server_dir, client_dir):
        stale_bp_dir = root_side / "blueprints"
        if os.path.isdir(win_long_path(stale_bp_dir)):
            shutil.rmtree(win_long_path(stale_bp_dir))
    override_count = _overlay_manual_overrides(bp, (server_dir, client_dir))

    # 7b. Compile (when local JDK 21 + classpath jars exist; ~2ms when cached) & sync first-party sidecar jar
    sidecar_script = bp / "sidecars" / "starfall_structurize_bridge" / "build_sidecar.py"
    if os.path.isfile(win_long_path(sidecar_script)):
        import importlib.util as _ilu_sc
        _sc_spec = _ilu_sc.spec_from_file_location("starfall_build_sidecar", str(sidecar_script))
        if _sc_spec is not None and _sc_spec.loader is not None:
            _sc_mod = _ilu_sc.module_from_spec(_sc_spec)
            _sc_spec.loader.exec_module(_sc_mod)
            try:
                if _sc_mod._collect_classpath_jars():
                    _sc_mod.build_sidecar(sync_instances=False, update_mod_list=True, force=False)
            except FileNotFoundError:
                pass

    sidecar_jar = bp / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
    sidecar_synced = False
    if os.path.isfile(win_long_path(sidecar_jar)):
        copy_file_long(sidecar_jar, server_dir / "mods" / sidecar_jar.name)
        copy_file_long(sidecar_jar, client_dir / "mods" / sidecar_jar.name)
        sidecar_synced = True

    # 7b-prune. Remove stale third-party mod JARs not listed in 01_blueprint/mod_list.json
    mod_list_path = bp / "mod_list.json"
    if os.path.isfile(win_long_path(mod_list_path)):
        ml_data = read_json_utf8(mod_list_path)
        mods_list = [m for m in ml_data.get("mods", []) if isinstance(m, dict) and m.get("filename")]
        expected_by_side = {
            "server": {str(m["filename"]) for m in mods_list if str(m.get("side", "both")) in ("both", "server")},
            "client": {str(m["filename"]) for m in mods_list if str(m.get("side", "both")) in ("both", "client")},
        }
        expected_by_side["server"].add(sidecar_jar.name)
        expected_by_side["client"].add(sidecar_jar.name)
        for side_name, side_root in (("server", server_dir), ("client", client_dir)):
            mods_dir = side_root / "mods"
            if os.path.isdir(win_long_path(mods_dir)):
                allowed_jars = expected_by_side[side_name]
                for jar_path in sorted(mods_dir.glob("*.jar")):
                    if jar_path.name not in allowed_jars:
                        os.remove(win_long_path(jar_path))

    # 7d. Server build metadata for the in-game updater, incl. hot/cold fingerprints of the final tree
    updater_ps1 = pack_dir / "tools" / "update_server.ps1"
    extra_server = [("tools/update_server.ps1", updater_ps1)] if os.path.isfile(win_long_path(updater_ps1)) else []
    upd = compute_server_update_info(server_dir, pack_dir, NEOFORGE_VERSION, extra_server)
    write_json_utf8(
        server_dir / "config" / "starfall_build_meta.json",
        {
            "version": str(charter["version"]),
            "github_repo": repo_slug,
            "manifest_url": f"https://github.com/{repo_slug}/releases/latest/download/manifest.json",
            "client_mods_fingerprint": _compute_client_mods_fingerprint(pack_dir),
            "client_fingerprint": "",
            "server_hot_fingerprint": upd["server_hot_fingerprint"],
            "server_cold_fingerprint": upd["server_cold_fingerprint"],
        },
    )

    # 7c. Auto-regenerate concise code SYMBOL_MAP.md (Global Rule 1)
    symbol_map_out = generate_symbol_map(pack_dir)

    # 8. Guardrail #6: Pre-flight static lint on compiled server + client outputs + blueprint blind-spot checks
    server_lint = _lint_compiled_outputs(server_dir, bp)
    client_lint = _lint_compiled_outputs(client_dir, bp)
    bp_gates = run_blueprint_static_blindspot_gates(pack_dir)
    if not server_lint["ok"] or not client_lint["ok"] or not bp_gates["ok"]:
        all_errs = server_lint["errors"] + client_lint["errors"] + bp_gates["errors"]
        raise RuntimeError(f"Guardrail #6 pre-flight lint failed: {all_errs[:10]}")

    return {
        "ok": True,
        "pack_name": pack_name,
        "manual_overrides_copied": override_count,
        "sidecar_synced": sidecar_synced,
        "server_update_counts": upd["counts"],
        "symbol_map": str(symbol_map_out),
        "keybind_conflicts_resolved": len(key_conflicts),
        "server_lint": server_lint["checked"],
        "client_lint": client_lint["checked"],
        "bp_gates": {
            "id_refs_checked": bp_gates["id_refs_checked"],
            "sb_keys_checked": bp_gates["sb_keys_checked"],
            "js_no_undef_checked": bp_gates["js_no_undef_checked"],
        },
    }


def main(argv: Sequence[str] | None = None) -> int:
    """CLI entry point for Stage 4 pack compilation."""
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Stage 4: Compile blueprint to server & client.")
    parser.add_argument("pack_name", nargs="?", default="2026_Starfall_Bastion", help="Target modpack name under packs/.")
    args = parser.parse_args(argv)

    try:
        res = build_pack(args.pack_name)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    print(
        f"[OK] build_pack '{args.pack_name}': overrides={res['manual_overrides_copied']}, "
        f"server_lint={res['server_lint']}, client_lint={res['client_lint']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
