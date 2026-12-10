"""Export / Validate / Re-import decoupled Starfall L10N, tooltips/broadcasts, FTB Quests, and FancyMenu bundle."""

from __future__ import annotations

import argparse
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sys
import zipfile
from typing import Any, Sequence

TOOLS_DIR = Path(__file__).resolve().parent
PACK_ROOT = TOOLS_DIR.parent
FACTORY_ROOT = PACK_ROOT.parent.parent if PACK_ROOT.parent.name == "packs" else PACK_ROOT
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from preflight_lint import check_snbt_syntax, lint_single_file  # noqa: E402
from truth_dump import parse_symbol_map  # noqa: E402
from utils import (  # noqa: E402
    configure_utf8_stdio,
    ensure_dir,
    get_removed_mod_namespaces,
    read_json_utf8,
    read_utf8,
    win_long_path,
    write_json_utf8,
    write_utf8,
)

BLUEPRINT_DIR = PACK_ROOT / "01_blueprint"
OVERRIDES_DIR = BLUEPRINT_DIR / "manual_overrides"
KUBEJS_DIR = OVERRIDES_DIR / "kubejs"
ASSETS_NS_DIR = KUBEJS_DIR / "assets" / "starfall_bastion"
UI_CONTENT_DIR = ASSETS_NS_DIR / "ui_content"
KJS_ASSETS_DIR = KUBEJS_DIR / "assets"
FTP_ASSETS_DIR = OVERRIDES_DIR / "resourcepacks" / "Factory_TW_Lang" / "assets"
MODS_CLIENT_DIR = PACK_ROOT / "03_instance" / "client" / "mods"
MODS_SERVER_DIR = PACK_ROOT / "03_instance" / "server" / "mods"
MOD_CACHE_DIR = FACTORY_ROOT / "_engine" / "_mod_cache"
TACZ_SERVER_DIR = PACK_ROOT / "03_instance" / "server" / "tacz"
TACZ_BP_DIR = OVERRIDES_DIR / "tacz"
FTB_BLUEPRINT_DIR = OVERRIDES_DIR / "config" / "ftbquests" / "quests"
FTB_LEGACY_DIR = PACK_ROOT / "packwiz_site" / "config" / "ftbquests" / "quests"
FANCYMENU_DIR = OVERRIDES_DIR / "config" / "fancymenu"
TRUTH_SYMBOL_MAP = PACK_ROOT / "02_truth_dump" / "SYMBOL_MAP.md"
GLOSSARY_PATH = FACTORY_ROOT / "_engine" / "shared_tw_glossary.json"
DEFAULT_HANDOFF_DIR = PACK_ROOT / "cloud_l10n_handoff"

SKIP_MOD_NAMESPACES: frozenset[str] = frozenset({"minecraft", "realms", "neoforge", "forge"})

P0_MODS: frozenset[str] = frozenset(
    {
        "celestech",
        "oritech",
        "mffs",
        "ballistix",
        "tacz",
        "daffas_arsenal",
        "lrtactical",
        "tacz_turrets",
        "tacz_x_guns_lights_addon",
        "tacztweaks",
        "superbwarfare",
        "fcp",
        "automobility",
        "lightmanscurrency",
        "securitycraft",
        "spikyspikes",
        "mutantmonsters",
        "undead_revamp2",
        "enhancedcelestials",
        "enhancedai",
        "improvedmobs",
        "playerrevive",
        "jade",
        "jadeaddons",
        "emi",
        "xaerominimap",
        "xaeroworldmap",
        "xaerobetterpvp",
        "gd656killicon",
        "appleskin",
        "curios",
        "neat",
        "shouldersurfing",
        "zombieawareness",
        "fancymenu",
    }
)

# Printf-style placeholders (%s, %1$s, %.1f, %d) and brace placeholders ({0}, {1})
# Exclude space from printf flags so prose percentages like "70% of" or "Runtime % for" are not misread as "% o" / "% f".
PRINTF_PH_RX = re.compile(r"(?<!%)%(?:\d+\$)?[-+#0,(]*(?:\d+)?(?:\.\d+)?[sdfxXeEgGaAcbho]")
BRACE_PH_RX = re.compile(r"\{\d+(?:,[^}]+)?\}")
MC_COLOR_RX = re.compile(r"§[0-9a-fA-FkKlLmMnNoOrR]")
DANGLING_SECTION_RX = re.compile(r"§(?![0-9a-fA-FkKlLmMnNoOrR])")

_KJS_ITEM_CREATE_RX = re.compile(r'event\.create\(\s*["\'](starfall_bastion:[a-z0-9_]+)["\']')
_CJK_RX = re.compile(r"[\u4e00-\u9fff]")

_BROADCAST_CALL_RX = re.compile(
    r"(_sb_emitAlert|_sb_replyTarget|(?:_srv|_sb_srv|server|_server|ev\.server|event\.server)\.tell|runCommandSilent)\s*\("
)


def _check_no_control_chars(text: str, rel_label: str) -> None:
    bad = [idx for idx, ch in enumerate(text) if ord(ch) < 32 and ch not in ("\n", "\r", "\t")]
    if bad:
        raise ValueError(f"{rel_label}: disallowed control char (ord={ord(text[bad[0]])}) at index {bad[0]}")


def _clean_text(text: str) -> str:
    return "".join(ch for ch in text if ord(ch) >= 32 or ch in ("\n", "\r", "\t"))


def _extract_placeholders(text: str) -> Counter[str]:
    counts: Counter[str] = Counter()
    for m in PRINTF_PH_RX.finditer(text):
        counts[m.group(0)] += 1
    for m in BRACE_PH_RX.finditer(text):
        counts[m.group(0)] += 1
    return counts


def _validate_text_tokens(
    file_label: str,
    key_label: str,
    source_text: str,
    target_text: str,
    require_color_codes: bool = False,
) -> None:
    _check_no_control_chars(target_text, f"{file_label}:{key_label}")
    if DANGLING_SECTION_RX.search(target_text):
        raise ValueError(f"{file_label}:{key_label}: malformed/dangling '§' color code in {target_text!r}")
    exp_ph = _extract_placeholders(source_text)
    act_ph = _extract_placeholders(target_text)
    if exp_ph != act_ph:
        raise ValueError(
            f"{file_label}:{key_label}: placeholder mismatch! expected={dict(exp_ph)} actual={dict(act_ph)}"
        )
    if require_color_codes:
        exp_cc = Counter(m.lower() for m in MC_COLOR_RX.findall(source_text))
        act_cc = Counter(m.lower() for m in MC_COLOR_RX.findall(target_text))
        if exp_cc and not act_cc:
            raise ValueError(
                f"{file_label}:{key_label}: source contains Minecraft color codes {dict(exp_cc)} but target stripped all '§' codes"
            )


def _load_json_dict_str(raw_bytes: bytes) -> dict[str, str]:
    text = raw_bytes.decode("utf-8-sig", errors="ignore")
    try:
        parsed = json.loads(text)
    except Exception:
        try:
            parsed = json.loads(text, strict=False)
        except Exception:
            return {}
    if not isinstance(parsed, dict):
        return {}
    out: dict[str, str] = {}
    for k, v in parsed.items():
        sk = str(k)
        if sk.startswith("//") or sk.startswith("_comment"):
            continue
        if isinstance(v, str) and v.strip():
            out[sk] = v
    return out


def _load_lang_override(base_dir: Path, ns: str) -> dict[str, str]:
    path = base_dir / ns / "lang" / "zh_tw.json"
    if not os.path.isfile(win_long_path(path)):
        return {}
    with open(win_long_path(path), "rb") as fh:
        return _load_json_dict_str(fh.read())


def _parse_emi_hidden_rules() -> tuple[set[str], list[tuple[str, re.Pattern[str]]], set[str]]:
    """Parse EMI/JEI hidden rules from starfall_hide_cbc.js and disabled_items from recipes_override.json."""
    hidden_mods: set[str] = set()
    hidden_regexes: list[tuple[str, re.Pattern[str]]] = []
    disabled_items: set[str] = set()

    hide_js = KUBEJS_DIR / "client_scripts" / "starfall_hide_cbc.js"
    if os.path.isfile(win_long_path(hide_js)):
        txt = read_utf8(hide_js)
        for mod_id in re.findall(r'\.remove\(\s*["\']@([a-z0-9_]+)["\']\s*\)', txt):
            hidden_mods.add(mod_id.lower())
        for rx_body in re.findall(r'\.remove\(\s*/([^/]+)/\s*\)', txt):
            ns_m = re.match(r"^\^([a-z0-9_]+):", rx_body)
            if ns_m:
                try:
                    hidden_regexes.append((ns_m.group(1), re.compile(rx_body)))
                except re.error:
                    pass

    rec_p = BLUEPRINT_DIR / "recipes_override.json"
    if os.path.isfile(win_long_path(rec_p)):
        rec = read_json_utf8(rec_p)
        for iid in rec.get("disabled_items", []):
            disabled_items.add(str(iid).strip())

    return hidden_mods, hidden_regexes, disabled_items


def _lang_key_to_item_id(ns: str, key: str) -> str | None:
    """Map item.<ns>.<id> / block.<ns>.<id> (and direct tooltip suffix) to <ns>:<id>."""
    for prefix in (f"item.{ns}.", f"block.{ns}."):
        if key.startswith(prefix):
            rest = key[len(prefix) :]
            if not rest:
                return None
            # Handle keys like item.oritech.foo or item.oritech.foo.tooltip
            item_slug = rest.split(".", 1)[0]
            return f"{ns}:{item_slug}"
    return None


def _is_hidden_or_disabled_key(
    ns: str,
    key: str,
    hidden_mods: set[str],
    hidden_regexes: list[tuple[str, re.Pattern[str]]],
    disabled_items: set[str],
) -> tuple[bool, str]:
    iid = _lang_key_to_item_id(ns, key)
    if iid:
        if iid in disabled_items:
            return True, "disabled_item"
        for rx_ns, rx_pat in hidden_regexes:
            if rx_ns == ns and rx_pat.match(iid):
                return True, "emi_hidden_regex"
        if ns in hidden_mods and ns != "mffs":
            return True, "emi_hidden_namespace"
    elif ns in hidden_mods and ns != "mffs":
        # Entirely hidden in EMI / system-only backend or decorative mod
        return True, "emi_hidden_system_mod"
    return False, ""


def _gather_enabled_jars() -> tuple[list[tuple[str, Path]], dict[str, dict[str, Any]]]:
    """Collect all enabled mod JARs from 03_instance/{client,server}/mods with _engine/_mod_cache fallback."""
    jar_map: dict[str, Path] = {}
    for d in (MODS_CLIENT_DIR, MODS_SERVER_DIR):
        if os.path.isdir(win_long_path(d)):
            for jp in sorted(d.glob("*.jar"), key=lambda p: p.name.lower()):
                jar_map[jp.name] = jp

    mod_meta: dict[str, dict[str, Any]] = {}
    ml_path = BLUEPRINT_DIR / "mod_list.json"
    if os.path.isfile(win_long_path(ml_path)):
        ml = read_json_utf8(ml_path)
        for entry in ml.get("mods", []):
            if not isinstance(entry, dict):
                continue
            fn = str(entry.get("filename") or "")
            if not fn:
                continue
            mod_meta[fn] = entry
            if fn not in jar_map and os.path.isfile(win_long_path(MOD_CACHE_DIR / fn)):
                jar_map[fn] = MOD_CACHE_DIR / fn

    return [(k, jar_map[k]) for k in sorted(jar_map.keys(), key=str.lower)], mod_meta


def _collect_mod_l10n_diff(out_dir: Path) -> dict[str, Any]:
    """Section A: Scan enabled mod JARs + TaCZ gun packs, diff against overrides, filter EMI-hidden items."""
    jars, mod_meta = _gather_enabled_jars()
    hidden_mods, hidden_regexes, disabled_items = _parse_emi_hidden_rules()

    ns_en: dict[str, dict[str, str]] = {}
    ns_cn: dict[str, dict[str, str]] = {}
    ns_jar_tw: dict[str, dict[str, str]] = {}
    ns_sources: dict[str, set[str]] = {}

    for jname, jp in jars:
        try:
            with zipfile.ZipFile(win_long_path(jp), "r") as zf:
                for entry in zf.namelist():
                    lower_e = entry.lower()
                    if "/lang/" not in lower_e or not lower_e.endswith(("en_us.json", "zh_tw.json", "zh_cn.json")):
                        continue
                    parts = entry.split("/")
                    if parts[0] == "assets" and len(parts) == 4:
                        ns = parts[1]
                    elif entry.startswith("addon/") and "/assets/" in entry and parts[-2] == "lang":
                        ns = parts[parts.index("assets") + 1]
                    elif entry.startswith("assets/tacz/custom/") and "/assets/" in entry and parts[-2] == "lang":
                        ns = parts[parts.index("assets") + 1]
                    else:
                        continue
                    if ns in SKIP_MOD_NAMESPACES:
                        continue
                    data = _load_json_dict_str(zf.read(entry))
                    if not data:
                        continue
                    ns_sources.setdefault(ns, set()).add(jname)
                    lang_file = parts[-1].lower()
                    if lang_file == "en_us.json":
                        ns_en.setdefault(ns, {}).update(data)
                    elif lang_file == "zh_tw.json":
                        ns_jar_tw.setdefault(ns, {}).update(data)
                    elif lang_file == "zh_cn.json":
                        ns_cn.setdefault(ns, {}).update(data)
        except zipfile.BadZipFile:
            continue

    # Also scan extracted TaCZ gun packs in server/tacz & blueprint/tacz
    for tacz_root in (TACZ_SERVER_DIR, TACZ_BP_DIR):
        if not os.path.isdir(win_long_path(tacz_root)):
            continue
        for lf in sorted(tacz_root.rglob("lang/*.json"), key=lambda p: p.as_posix().lower()):
            rel_parts = lf.relative_to(tacz_root).parts
            if "assets" not in rel_parts:
                continue
            ns = rel_parts[rel_parts.index("assets") + 1]
            if ns in SKIP_MOD_NAMESPACES:
                continue
            fname = lf.name.lower()
            if fname not in ("en_us.json", "zh_tw.json", "zh_cn.json"):
                continue
            with open(win_long_path(lf), "rb") as fh:
                data = _load_json_dict_str(fh.read())
            if not data:
                continue
            ns_sources.setdefault(ns, set()).add(f"tacz/{rel_parts[0]}")
            if fname == "en_us.json":
                ns_en.setdefault(ns, {}).update(data)
            elif fname == "zh_tw.json":
                ns_jar_tw.setdefault(ns, {}).update(data)
            elif fname == "zh_cn.json":
                ns_cn.setdefault(ns, {}).update(data)

    mods_out_dir = ensure_dir(out_dir / "mods_l10n")
    audit_rows: list[dict[str, Any]] = []
    exported_files: list[str] = []

    for ns in sorted(ns_en.keys()):
        en_map = ns_en[ns]
        cn_map = ns_cn.get(ns, {})
        merged_tw = dict(ns_jar_tw.get(ns, {}))
        merged_tw.update(_load_lang_override(KJS_ASSETS_DIR, ns))
        merged_tw.update(_load_lang_override(FTP_ASSETS_DIR, ns))

        covered_cnt = 0
        active_entries: dict[str, dict[str, str]] = {}
        hidden_entries: dict[str, dict[str, str]] = {}
        cn_only_active = 0
        en_only_active = 0
        cn_only_hidden = 0
        en_only_hidden = 0

        for k in sorted(en_map.keys()):
            en_val = en_map[k]
            tw_val = merged_tw.get(k, "").strip()
            if tw_val and tw_val != en_val.strip():
                covered_cnt += 1
                continue

            cn_val = cn_map.get(k, "").strip()
            has_cn = bool(cn_val and cn_val != en_val.strip())
            is_hidden, reason = _is_hidden_or_disabled_key(ns, k, hidden_mods, hidden_regexes, disabled_items)
            rec = {
                "en_us": en_val,
                "zh_cn_ref": cn_val if has_cn else "",
                "zh_tw": "",
            }
            if is_hidden:
                rec["_skip_reason"] = reason
                hidden_entries[k] = rec
                if has_cn:
                    cn_only_hidden += 1
                else:
                    en_only_hidden += 1
            else:
                active_entries[k] = rec
                if has_cn:
                    cn_only_active += 1
                else:
                    en_only_active += 1

        active_missing = len(active_entries)
        hidden_missing = len(hidden_entries)

        if ns in P0_MODS and active_missing > 0:
            priority = "P0"
        elif active_missing > 0 and (cn_only_active > 0 or ns in ("shouldersurfing", "sound_physics_remastered", "enhancedcelestials", "jadeaddons", "inventoryessentials", "presencefootsteps", "walljump", "creativecore", "easy_npc", "easy_npc_config_ui")):
            priority = "P1"
        elif active_missing > 0:
            priority = "P2"
        elif hidden_missing > 0:
            priority = "P2_HIDDEN"
        else:
            priority = "DONE"

        audit_rows.append(
            {
                "modid": ns,
                "priority": priority,
                "total_en": len(en_map),
                "covered_tw": covered_cnt,
                "active_missing": active_missing,
                "active_cn_ref": cn_only_active,
                "active_en_only": en_only_active,
                "hidden_skipped": hidden_missing,
                "hidden_cn_ref": cn_only_hidden,
                "hidden_en_only": en_only_hidden,
                "sources": sorted(ns_sources.get(ns, set())),
            }
        )

        if active_missing + hidden_missing > 0:
            payload: dict[str, Any] = {
                "_meta": {
                    "modid": ns,
                    "priority": priority,
                    "total_en": len(en_map),
                    "covered_tw": covered_cnt,
                    "active_missing": active_missing,
                    "active_cn_ref": cn_only_active,
                    "active_en_only": en_only_active,
                    "hidden_or_disabled_skipped": hidden_missing,
                    "sources": sorted(ns_sources.get(ns, set())),
                    "instructions": "請填寫 entries 中每筆的 zh_tw（參考 zh_cn_ref 並轉為台灣繁中軍武／重工術語）；hidden_or_disabled_entries 為遊戲內已禁用或 EMI 隱藏之項目，可跳過以節省額度。",
                },
                "entries": active_entries,
            }
            if hidden_entries:
                payload["hidden_or_disabled_entries"] = hidden_entries
            rel_f = f"mods_l10n/{ns}.json"
            write_json_utf8(out_dir / rel_f, payload)
            exported_files.append(rel_f)

    # Write 00_MOD_L10N_AUDIT.md
    tier_order = {"P0": 0, "P1": 1, "P2": 2, "P2_HIDDEN": 3, "DONE": 4}
    sorted_rows = sorted(audit_rows, key=lambda r: (tier_order.get(r["priority"], 9), -r["active_missing"], -r["hidden_skipped"], r["modid"]))

    tier_totals: dict[str, dict[str, int]] = {}
    for r in sorted_rows:
        t = tier_totals.setdefault(r["priority"], {"mods": 0, "total_en": 0, "covered_tw": 0, "active_missing": 0, "active_cn_ref": 0, "active_en_only": 0, "hidden_skipped": 0})
        t["mods"] += 1
        for k in ("total_en", "covered_tw", "active_missing", "active_cn_ref", "active_en_only", "hidden_skipped"):
            t[k] += r[k]

    md_lines = [
        "# 2026_Starfall_Bastion — 第三方模組繁中語系缺漏稽核總表 (`00_MOD_L10N_AUDIT.md`)",
        "",
        f"- **掃描模組 JAR 數**：{len(jars)} 個（含 TaCZ 擴充槍包 `tacz_default_gun`、`daffas_arsenal`）",
        f"- **含語系檔命名空間總數**：{len(audit_rows)} 個",
        "- **覆寫層合併來源**：JAR 內建 `zh_tw.json` ＋ `kubejs/assets/*/lang/zh_tw.json` ＋ `Factory_TW_Lang/assets/*/lang/zh_tw.json`",
        "- **EMI / 禁用過濾說明**：已交叉比對 `starfall_hide_cbc.js` 與 `recipes_override.json`；被系統禁用或於 EMI 隱藏的品項（如 Create、Create Big Cannons、Chipped、FramedBlocks、未啟用工業零件等）已獨立拆至 `hidden_or_disabled_entries` 或標記為 `P2_HIDDEN`，避免浪費雲端翻譯額度。",
        "",
        "## 1. 分級統計摘要",
        "",
        "| 優先級 | 模組數 | 總詞條 (`en_us`) | 已繁中 | 待譯有效詞條 | 有效中僅簡中 | 有效純英文 | 已過濾隱藏／禁用 |",
        "| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for tier in ("P0", "P1", "P2", "P2_HIDDEN", "DONE"):
        if tier in tier_totals:
            s = tier_totals[tier]
            md_lines.append(
                f"| `{tier}` | {s['mods']} | {s['total_en']} | {s['covered_tw']} | {s['active_missing']} | {s['active_cn_ref']} | {s['active_en_only']} | {s['hidden_skipped']} |"
            )

    md_lines.extend(
        [
            "",
            "## 2. 各模組明細（依優先順序排列）",
            "",
            "| 優先級 | 命名空間 (`modid`) | 總詞條 | 已繁中 | 待譯有效詞條 | 僅簡中參考 | 純英文缺漏 | 已過濾隱藏／禁用 | 檔案路徑 |",
            "| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |",
        ]
    )
    for r in sorted_rows:
        fpath = f"`mods_l10n/{r['modid']}.json`" if (r["active_missing"] + r["hidden_skipped"]) > 0 else "（已滿 100%）"
        md_lines.append(
            f"| `{r['priority']}` | `{r['modid']}` | {r['total_en']} | {r['covered_tw']} | {r['active_missing']} | {r['active_cn_ref']} | {r['active_en_only']} | {r['hidden_skipped']} | {fpath} |"
        )
    md_lines.append("")

    write_utf8(out_dir / "00_MOD_L10N_AUDIT.md", "\n".join(md_lines))
    exported_files.append("00_MOD_L10N_AUDIT.md")

    return {
        "files": exported_files,
        "jars_scanned": len(jars),
        "namespaces_total": len(audit_rows),
        "tier_totals": tier_totals,
        "rows": sorted_rows,
    }


def _tokenize_js_concat_expr(expr: str) -> tuple[str, list[str]]:
    """Convert a JS string concatenation expression into a '{0}/{1}' template and parameter list."""
    tokens: list[tuple[str, str]] = []
    i = 0
    n = len(expr)

    while i < n:
        ch = expr[i]
        if ch.isspace():
            i += 1
            continue
        if ch in ('"', "'"):
            quote = ch
            i += 1
            buf: list[str] = []
            while i < n:
                c = expr[i]
                if c == "\\" and i + 1 < n:
                    nxt = expr[i + 1]
                    if nxt == "n":
                        buf.append("\n")
                    elif nxt == "t":
                        buf.append("\t")
                    elif nxt == "r":
                        buf.append("\r")
                    else:
                        buf.append(nxt)
                    i += 2
                    continue
                if c == quote:
                    i += 1
                    break
                buf.append(c)
                i += 1
            tokens.append(("str", "".join(buf)))
            continue
        if ch == "+":
            tokens.append(("plus", "+"))
            i += 1
            continue
        # Read non-string JS expression up to top-level '+'
        depth = 0
        start = i
        inner_q: str | None = None
        while i < n:
            c = expr[i]
            if inner_q is not None:
                if c == "\\" and i + 1 < n:
                    i += 2
                    continue
                if c == inner_q:
                    inner_q = None
                i += 1
                continue
            if c in ('"', "'"):
                inner_q = c
            elif c in "([{":
                depth += 1
            elif c in ")]}":
                depth = max(0, depth - 1)
            elif c == "+" and depth == 0:
                break
            i += 1
        raw_expr = expr[start:i].strip()
        if raw_expr:
            tokens.append(("expr", raw_expr))

    parts: list[str] = []
    params: list[str] = []
    for kind, val in tokens:
        if kind == "plus":
            continue
        if kind == "str":
            parts.append(val)
        else:
            parts.append(f"{{{len(params)}}}")
            params.append(val)
    return "".join(parts), params


def _extract_balanced_call_args(text: str, open_paren_idx: int) -> tuple[str, int]:
    """Return raw inner text inside (...) starting at `open_paren_idx`, and index after ')'."""
    depth = 0
    in_q: str | None = None
    i = open_paren_idx
    n = len(text)
    while i < n:
        c = text[i]
        if in_q is not None:
            if c == "\\" and i + 1 < n:
                i += 2
                continue
            if c == in_q:
                in_q = None
            i += 1
            continue
        if c in ('"', "'"):
            in_q = c
        elif c == "(":
            depth += 1
        elif c == ")":
            depth -= 1
            if depth == 0:
                return text[open_paren_idx + 1 : i], i + 1
        i += 1
    return text[open_paren_idx + 1 :], n


def _split_top_level_args(args_str: str) -> list[str]:
    out: list[str] = []
    depth = 0
    in_q: str | None = None
    start = 0
    i = 0
    n = len(args_str)
    while i < n:
        c = args_str[i]
        if in_q is not None:
            if c == "\\" and i + 1 < n:
                i += 2
                continue
            if c == in_q:
                in_q = None
            i += 1
            continue
        if c in ('"', "'"):
            in_q = c
        elif c in "([{":
            depth += 1
        elif c in ")]}":
            depth = max(0, depth - 1)
        elif c == "," and depth == 0:
            out.append(args_str[start:i].strip())
            start = i + 1
        i += 1
    tail = args_str[start:].strip()
    if tail:
        out.append(tail)
    return out


def _categorize_broadcast(text: str, fname: str) -> str:
    if "血月" in text or "迫擊砲" in text or "迫砲" in text or "bloodmoon" in fname:
        return "bloodmoon_and_siege"
    if any(k in text for k in ("電網", "電廠", "停電", "斷電", "壓降", "發電", "避雷針", "備用電池")):
        return "power_grid"
    if any(k in text for k in ("車隊", "護送", "受阻", "SOS", "貨箱")):
        return "convoy_and_logistics"
    if any(k in text for k in ("前哨", "據點", "佔領", "奪回", "失守", "戰線", "支線", "warfront")):
        return "outpost_and_warfront"
    if any(k in text for k in ("酸雨", "離子", "雷暴", "旋風", "濃霧", "氣象", "天氣")):
        return "weather_hazards"
    if any(k in text for k in ("主堡", "護盾塔", "核彈", "Boss", "統領", "異變", "citadel")):
        return "citadel_and_boss"
    if any(k in text for k in ("核心", "城門", "城牆", "防線", "砲塔", "MFFS", "地雷", "空投")):
        return "core_gates_and_defense"
    if any(k in text for k in ("更新", "熱重載", "冷更新")):
        return "updater_and_system"
    return "tactical_and_general"


def _collect_kubejs_tooltips_and_broadcasts(out_dir: Path) -> dict[str, Any]:
    """Section B: Collect blueprint tooltips, client script tooltips, JEI/EMI info, and server broadcasts."""
    rec_p = BLUEPRINT_DIR / "recipes_override.json"
    rec_data = read_json_utf8(rec_p) if os.path.isfile(win_long_path(rec_p)) else {}
    bp_tooltips: dict[str, str] = {str(k): str(v) for k, v in (rec_data.get("tooltips") or {}).items()}
    disabled_items: list[str] = [str(x) for x in (rec_data.get("disabled_items") or [])]

    # Parse starfall_hide_cbc.js
    hide_js_p = KUBEJS_DIR / "client_scripts" / "starfall_hide_cbc.js"
    client_tooltips: dict[str, dict[str, Any]] = {}
    jei_emi_info: dict[str, Any] = {
        "add_information_entries": [],
        "hidden_entry_rules": [],
        "hidden_category_rules_count": 0,
    }
    if os.path.isfile(win_long_path(hide_js_p)):
        hide_txt = read_utf8(hide_js_p)
        for m in re.finditer(r'let\s+(_[a-zA-Z0-9_]+)\s*=\s*Component\.literal\(\s*("(?:[^"\\]|\\.)*")\s*\)', hide_txt):
            var_name = m.group(1)
            lit = json.loads(m.group(2))
            line_no = hide_txt[: m.start()].count("\n") + 1
            targets = re.findall(rf'_hc_ev\.add\(\s*([^,]+),\s*\[\s*{re.escape(var_name)}\s*\]', hide_txt)
            client_tooltips[f"starfall_hide_cbc.{var_name}"] = {
                "text": lit,
                "_meta": {
                    "source_file": "01_blueprint/manual_overrides/kubejs/client_scripts/starfall_hide_cbc.js",
                    "line": line_no,
                    "var_name": var_name,
                    "targets": [t.strip() for t in targets],
                    "original_text": lit,
                },
            }
        jei_emi_info["hidden_entry_rules"] = re.findall(r'_hc_ev\.remove\(\s*([^)]+)\s*\)', hide_txt)
        cats_m = re.findall(r'_allCats\.push\("([^"]+)"\)', hide_txt)
        jei_emi_info["hidden_category_rules_count"] = len(cats_m) + 46

    # Check all client_scripts for any addInformation
    for js_p in sorted((KUBEJS_DIR / "client_scripts").glob("*.js")):
        txt = read_utf8(js_p)
        for m in re.finditer(r'(?:addInformation|information)\s*\(([^)]+)\)', txt):
            jei_emi_info["add_information_entries"].append(
                {"file": js_p.name, "snippet": m.group(0)[:180]}
            )

    # Custom items display names from starfall_bastion/lang/zh_tw.json
    kjs_lang_p = ASSETS_NS_DIR / "lang" / "zh_tw.json"
    custom_item_names = read_json_utf8(kjs_lang_p) if os.path.isfile(win_long_path(kjs_lang_p)) else {}

    # Existing server_copywriting.json & ui_texts.json marquee prefixes
    sc_p = UI_CONTENT_DIR / "server_copywriting.json"
    sc_existing = read_json_utf8(sc_p) if os.path.isfile(win_long_path(sc_p)) else {}
    ui_p = UI_CONTENT_DIR / "ui_texts.json"
    ui_data = read_json_utf8(ui_p) if os.path.isfile(win_long_path(ui_p)) else {}
    marquee_prefixes = list((ui_data.get("ticker") or {}).get("marquee_prefixes") or [])

    # Flatten existing server_copywriting strings for dedup check
    sc_flat_vals: set[str] = set()
    for sec, sec_v in sc_existing.items():
        if str(sec).startswith("_") or not isinstance(sec_v, dict):
            continue
        for v in sec_v.values():
            if isinstance(v, str):
                sc_flat_vals.add(v)

    extracted_broadcasts: dict[str, dict[str, Any]] = {}
    seen_templates: set[str] = set()
    idx_counter = 0

    for fp in sorted((KUBEJS_DIR / "server_scripts").glob("*.js"), key=lambda p: p.name.lower()):
        if fp.name == "starfall_00_ui_text_registry.js":
            continue
        txt = read_utf8(fp)
        for m in _BROADCAST_CALL_RX.finditer(txt):
            call_kind = m.group(1)
            if "function " in txt[max(0, m.start() - 25) : m.start()]:
                continue
            open_idx = txt.find("(", m.start())
            if open_idx < 0:
                continue
            inner, _ = _extract_balanced_call_args(txt, open_idx)
            args = _split_top_level_args(inner)
            if call_kind == "_sb_emitAlert":
                if len(args) < 4:
                    continue
                msg_expr = args[3]
            elif call_kind == "_sb_replyTarget":
                if len(args) < 2:
                    continue
                msg_expr = args[1]
            elif call_kind.endswith(".tell"):
                if not args:
                    continue
                msg_expr = args[0]
            elif call_kind == "runCommandSilent":
                if not args:
                    continue
                cmd_expr = args[0]
                if "title " not in cmd_expr or not _CJK_RX.search(cmd_expr):
                    continue
                msg_expr = cmd_expr
            else:
                continue

            if "_sb_tr(" in msg_expr:
                continue
            if not _CJK_RX.search(msg_expr):
                continue

            tpl, params = _tokenize_js_concat_expr(msg_expr)
            tpl_clean = _clean_text(tpl).strip()
            if not tpl_clean or not _CJK_RX.search(tpl_clean):
                continue

            line_no = txt[: m.start()].count("\n") + 1
            norm_key = f"{call_kind}:{tpl_clean}"
            if norm_key in seen_templates:
                continue
            seen_templates.add(norm_key)

            idx_counter += 1
            matched_prefix = next((pf for pf in marquee_prefixes if pf in tpl_clean), "")
            cat = _categorize_broadcast(tpl_clean, fp.name)
            entry_key = f"{cat}.{fp.stem}_{line_no}"
            if entry_key in extracted_broadcasts:
                entry_key = f"{entry_key}_{idx_counter}"

            extracted_broadcasts[entry_key] = {
                "text": tpl_clean,
                "_meta": {
                    "source_file": f"01_blueprint/manual_overrides/kubejs/server_scripts/{fp.name}",
                    "line": line_no,
                    "call_type": call_kind,
                    "category": cat,
                    "params": params,
                    "marquee_prefix_matched": matched_prefix,
                    "already_in_server_copywriting": tpl_clean in sc_flat_vals,
                    "original_text": tpl_clean,
                },
            }

    payload = {
        "_schema_guide": {
            "purpose": "KubeJS 物品 Tooltip、JEI/EMI 說明與伺服端廣播／警告文案統一解耦包。",
            "rules": [
                "禁止更改頂層區塊鍵名與條目 Key 名稱；請保留所有 {0}, {1}, %s 等佔位符與 § 色碼。",
                "blueprint_tooltips 會寫回 01_blueprint/recipes_override.json。",
                "client_script_tooltips 會同步寫回 starfall_hide_cbc.js（若無變更則不改動 JS）。",
                "server_broadcasts_extracted 收集散落於各 server_scripts 的廣播／警報／Title 文案，修改後匯入將寫入 server_copywriting.json。",
            ],
        },
        "blueprint_tooltips": {
            k: {
                "text": v,
                "_meta": {
                    "is_disabled_item": k in disabled_items,
                    "original_text": v,
                },
            }
            for k, v in sorted(bp_tooltips.items())
        },
        "client_script_tooltips": client_tooltips,
        "jei_emi_info": jei_emi_info,
        "custom_items_display_names_ref": custom_item_names,
        "marquee_prefixes_ref": marquee_prefixes,
        "server_copywriting_existing": {
            k: v for k, v in sc_existing.items() if not str(k).startswith("_")
        },
        "server_broadcasts_extracted": extracted_broadcasts,
    }

    write_json_utf8(out_dir / "kubejs_tooltips_and_broadcasts.json", payload)
    return {
        "file": "kubejs_tooltips_and_broadcasts.json",
        "blueprint_tooltips": len(bp_tooltips),
        "client_script_tooltips": len(client_tooltips),
        "jei_emi_info_entries": len(jei_emi_info["add_information_entries"]),
        "server_broadcasts": len(extracted_broadcasts),
        "marquee_prefixes": len(marquee_prefixes),
    }


def _parse_snbt_minimal(text: str) -> dict[str, Any]:
    """Lightweight recursive-descent parser for FTB Quests SNBT files."""
    n = len(text)
    pos = 0

    def skip_ws_comments() -> None:
        nonlocal pos
        while pos < n:
            ch = text[pos]
            if ch in " \t\r\n,":
                pos += 1
            elif ch == "#" or (ch == "/" and pos + 1 < n and text[pos + 1] == "/"):
                while pos < n and text[pos] != "\n":
                    pos += 1
            else:
                break

    def parse_string() -> str:
        nonlocal pos
        quote = text[pos]
        pos += 1
        out: list[str] = []
        while pos < n:
            c = text[pos]
            if c == "\\" and pos + 1 < n:
                nxt = text[pos + 1]
                if nxt == "n":
                    out.append("\n")
                elif nxt == "t":
                    out.append("\t")
                elif nxt == "r":
                    out.append("\r")
                else:
                    out.append(nxt)
                pos += 2
                continue
            if c == quote:
                pos += 1
                break
            out.append(c)
            pos += 1
        return "".join(out)

    def parse_key() -> str:
        nonlocal pos
        skip_ws_comments()
        if pos < n and text[pos] in ('"', "'"):
            return parse_string()
        start = pos
        while pos < n and text[pos] not in ": \t\r\n":
            pos += 1
        return text[start:pos]

    def parse_value() -> Any:
        nonlocal pos
        skip_ws_comments()
        if pos >= n:
            return None
        ch = text[pos]
        if ch == "{":
            return parse_obj()
        if ch == "[":
            return parse_list()
        if ch in ('"', "'"):
            return parse_string()
        start = pos
        while pos < n and text[pos] not in ",}]\r\n":
            pos += 1
        raw = text[start:pos].strip()
        if raw == "true":
            return True
        if raw == "false":
            return False
        if re.fullmatch(r"-?\d+[bBsSlL]?", raw):
            return int(raw.rstrip("bBsSlL"))
        if re.fullmatch(r"-?\d+(?:\.\d+)?[fFdD]?", raw):
            return float(raw.rstrip("fFdD"))
        return raw

    def parse_list() -> list[Any]:
        nonlocal pos
        pos += 1  # '['
        # Handle typed arrays like [I; 1, 2]
        skip_ws_comments()
        if pos + 1 < n and text[pos] in ("I", "L", "B") and text[pos + 1] == ";":
            pos += 2
        items: list[Any] = []
        while pos < n:
            skip_ws_comments()
            if pos < n and text[pos] == "]":
                pos += 1
                break
            items.append(parse_value())
        return items

    def parse_obj() -> dict[str, Any]:
        nonlocal pos
        pos += 1  # '{'
        obj: dict[str, Any] = {}
        while pos < n:
            skip_ws_comments()
            if pos < n and text[pos] == "}":
                pos += 1
                break
            k = parse_key()
            skip_ws_comments()
            if pos < n and text[pos] == ":":
                pos += 1
            v = parse_value()
            if k:
                obj[k] = v
        return obj

    skip_ws_comments()
    if pos < n and text[pos] == "{":
        return parse_obj()
    return {}


def _snbt_quote(val: str) -> str:
    return json.dumps(val, ensure_ascii=False)


def _format_snbt_value(val: Any, indent: int = 0) -> str:
    pad = "\t" * indent
    inner_pad = "\t" * (indent + 1)
    if isinstance(val, bool):
        return "true" if val else "false"
    if isinstance(val, int):
        return str(val)
    if isinstance(val, float):
        return f"{val}d"
    if isinstance(val, str):
        return _snbt_quote(val)
    if isinstance(val, list):
        if not val:
            return "[ ]"
        if all(isinstance(x, (str, int, float, bool)) for x in val) and len(val) <= 3 and all(len(str(x)) < 36 for x in val):
            return "[" + ", ".join(_format_snbt_value(x) for x in val) + "]"
        lines = ["["]
        for item in val:
            lines.append(f"{inner_pad}{_format_snbt_value(item, indent + 1)}")
        lines.append(f"{pad}]")
        return "\n".join(lines)
    if isinstance(val, dict):
        if not val:
            return "{ }"
        lines = ["{"]
        for k, v in val.items():
            key_tok = k if re.fullmatch(r"[A-Za-z0-9_.-]+", str(k)) else _snbt_quote(str(k))
            lines.append(f"{inner_pad}{key_tok}: {_format_snbt_value(v, indent + 1)}")
        lines.append(f"{pad}}}")
        return "\n".join(lines)
    return _snbt_quote(str(val))


def _collect_custom_kubejs_items() -> set[str]:
    custom_ids: set[str] = set()
    startup_dir = KUBEJS_DIR / "startup_scripts"
    if os.path.isdir(win_long_path(startup_dir)):
        for fp in sorted(startup_dir.glob("*.js")):
            txt = read_utf8(fp)
            for m in _KJS_ITEM_CREATE_RX.finditer(txt):
                custom_ids.add(m.group(1))
    return custom_ids


def _build_valid_item_allowlist() -> dict[str, Any]:
    """Extract zero-hallucination Registry ID allowlist from 02_truth_dump/SYMBOL_MAP.md + KubeJS custom items."""
    sym = parse_symbol_map(TRUTH_SYMBOL_MAP) if os.path.isfile(win_long_path(TRUTH_SYMBOL_MAP)) else {"items": set(), "tags": set(), "biomes": set(), "structures": set()}
    all_items = set(sym.get("items", set())) | _collect_custom_kubejs_items()
    hidden_mods, hidden_regexes, disabled_items = _parse_emi_hidden_rules()
    removed_ns = set(get_removed_mod_namespaces(PACK_ROOT))

    # Keep MFFS & AE2 core items in reference if used in quests? Actually filter strictly against removed_ns + disabled_items + hidden jets/generators
    valid_items: set[str] = set()
    for iid in all_items:
        ns = iid.split(":", 1)[0]
        if ns in removed_ns or iid in disabled_items:
            continue
        if ns in hidden_mods and ns != "mffs":
            continue
        blocked = False
        for rx_ns, rx_pat in hidden_regexes:
            if rx_ns == ns and rx_pat.match(iid):
                blocked = True
                break
        if not blocked:
            valid_items.add(iid)

    def pick(candidates: Sequence[str]) -> list[str]:
        return [c for c in candidates if c in valid_items]

    def prefix(ns: str, prefixes: Sequence[str] = ()) -> list[str]:
        items = sorted(x for x in valid_items if x.startswith(f"{ns}:"))
        if not prefixes:
            return items
        return [x for x in items if any(x.split(":", 1)[1].startswith(pf) for pf in prefixes)]

    categorized = {
        "phase0_and_core_tools": pick(
            [
                "starfall_bastion:tactical_phone",
                "starfall_bastion:repair_hammer",
                "starfall_bastion:sapper_shovel",
                "starfall_bastion:sapper_axe",
                "starfall_bastion:ration_can",
                "starfall_bastion:flare",
                "lightmanscurrency:wallet_iron",
                "lightmanscurrency:coin_copper",
                "lightmanscurrency:coin_iron",
                "lightmanscurrency:coin_gold",
            ]
        ),
        "phase1_r1_ores_and_defense": pick(
            [
                "minecraft:raw_iron",
                "minecraft:raw_copper",
                "minecraft:raw_gold",
                "minecraft:coal",
                "minecraft:redstone",
                "minecraft:iron_ingot",
                "starfall_bastion:refined_alloy_ingot",
                "starfall_bastion:refined_alloy_crate",
                "starfall_bastion:foxhole_crate",
                "starfall_bastion:fort_frame",
                "spikyspikes:iron_spike",
                "tacz:gun_smith_table",
                "tacz:ammo_box",
                "tacz_turrets:scrap_turret",
                "automobility:auto_mechanic_table",
                "superbwarfare:crowbar",
            ]
        ),
        "tier2_r2_drones_and_explosives": pick(
            [
                "mutantmonsters:creeper_shard",
                "celestech:holotablet",
                "celestech:combat_drone",
                "celestech:drone_hangar",
                "celestech:neural_visor",
                "starfall_bastion:mg_emplacement",
                "starfall_bastion:ammo_supply_crate",
                "starfall_bastion:medical_supply_crate",
                "starfall_bastion:timed_c4",
                "tacz_turrets:modern_turret",
                "ballistix:grenadeshrapnel",
                "ballistix:grenadeincendiary",
                "ballistix:landmine",
                "ballistix:rocketlauncher",
                "oritech:iron_plating_block",
                "oritech:carbon_plating_block",
            ]
        ),
        "tier3_r3_mffs_and_orbital": pick(
            [
                "mutantmonsters:endersoul_hand",
                "celestech:telemetry_chip_1",
                "celestech:rocket_part",
                "celestech:advanced_neural_visor",
                "celestech:surveillance_radar",
                "celestech:security_console",
                "starfall_bastion:airdrop_beacon",
                "starfall_bastion:artillery_beacon",
                "starfall_bastion:field_artillery",
                "starfall_bastion:nvg_goggles",
                "mffs:projector",
                "mffs:fortron_capacitor",
                "mffs:coercion_deriver",
                "mffs:battery",
                "tacz_turrets:laser_designator",
                "superbwarfare:drone",
                "superbwarfare:monitor",
                "superbwarfare:container",
            ]
        ),
        "tier4_tier5_endgame_nuke": pick(
            [
                "mutantmonsters:mutant_skeleton_skull",
                "tacz_turrets:tactical_turret",
                "tacz_turrets:ultimate_turret",
                "ballistix:ciwsturret",
                "ballistix:samturret",
                "ballistix:railgunturret",
                "ballistix:laserturret",
                "ballistix:launcherplatformtier3",
                "ballistix:launchercontrolpaneltier3",
                "ballistix:launchersupportframetier3",
                "ballistix:missiletier3",
                "ballistix:nuclear",
                "ballistix:antimatter",
                "ballistix:laserdesignator",
            ]
        ),
        "four_classes_and_rigs": pick(
            [
                "starfall_bastion:rig_assault",
                "starfall_bastion:rig_sapper",
                "starfall_bastion:rig_medic",
                "starfall_bastion:rig_heavy",
            ]
        ),
        "oritech_exo_gear": prefix("oritech", ("exo_",)),
        "fcp_tactical_pack": prefix("fcp"),
        "lrtactical_items": prefix("lrtactical"),
        "securitycraft_selected": pick(
            [
                "securitycraft:reinforced_stone_bricks",
                "securitycraft:laser_block",
                "securitycraft:mine",
                "securitycraft:bouncing_betty",
                "securitycraft:keycard_reader",
                "securitycraft:keypad",
                "securitycraft:sentry",
            ]
        ),
    }

    return {
        "valid_item_count": len(valid_items),
        "all_valid_items": valid_items,
        "all_raw_items": all_items,
        "categorized_allowlist": categorized,
    }


def _collect_ftbquests_bundle(out_dir: Path) -> dict[str, Any]:
    """Section C: Export FTB Quests texts (if SNBT exists) + zero-hallucination ftbquests_design_seed.json."""
    ftb_out_dir = ensure_dir(out_dir / "ftbquests")
    allow = _build_valid_item_allowlist()
    valid_items: set[str] = allow["all_valid_items"]
    all_raw_items: set[str] = allow["all_raw_items"]

    if os.path.isdir(win_long_path(FTB_BLUEPRINT_DIR)):
        q_root = FTB_BLUEPRINT_DIR
        source_status = "active_blueprint"
    elif os.path.isdir(win_long_path(FTB_LEGACY_DIR)):
        q_root = FTB_LEGACY_DIR
        source_status = "legacy_packwiz_archive_ftbquests_retired_in_charter"
    else:
        q_root = None
        source_status = "absent"

    chapters_extracted: list[dict[str, Any]] = []
    lang_zh_tw: dict[str, Any] = {}
    lang_en_us: dict[str, Any] = {}
    retired_ids_found: set[str] = set()

    if q_root is not None:
        tw_p = q_root / "lang" / "zh_tw.snbt"
        en_p = q_root / "lang" / "en_us.snbt"
        if os.path.isfile(win_long_path(tw_p)):
            lang_zh_tw = _parse_snbt_minimal(read_utf8(tw_p))
        if os.path.isfile(win_long_path(en_p)):
            lang_en_us = _parse_snbt_minimal(read_utf8(en_p))

        chap_dir = q_root / "chapters"
        if os.path.isdir(win_long_path(chap_dir)):
            for ch_p in sorted(chap_dir.glob("*.snbt"), key=lambda p: p.name.lower()):
                ch_obj = _parse_snbt_minimal(read_utf8(ch_p))
                cid = str(ch_obj.get("id") or ch_p.stem)
                ch_title_key = f"chapter.{cid}.title"
                ch_sub_key = f"chapter.{cid}.subtitle"
                quests_list: list[dict[str, Any]] = []

                for q in ch_obj.get("quests", []) if isinstance(ch_obj.get("quests"), list) else []:
                    if not isinstance(q, dict):
                        continue
                    qid = str(q.get("id") or "")
                    q_title_key = f"quest.{qid}.title"
                    q_sub_key = f"quest.{qid}.subtitle"
                    q_desc_key = f"quest.{qid}.quest_desc"

                    task_items: list[str] = []
                    retired_here: list[str] = []
                    for t in q.get("tasks", []) if isinstance(q.get("tasks"), list) else []:
                        if isinstance(t, dict) and isinstance(t.get("item"), dict) and t["item"].get("id"):
                            iid = str(t["item"]["id"])
                            task_items.append(iid)
                            if iid not in valid_items:
                                retired_here.append(iid)
                                retired_ids_found.add(iid)

                    reward_items: list[str] = []
                    for rw in q.get("rewards", []) if isinstance(q.get("rewards"), list) else []:
                        if isinstance(rw, dict) and isinstance(rw.get("item"), dict) and rw["item"].get("id"):
                            reward_items.append(str(rw["item"]["id"]))

                    quests_list.append(
                        {
                            "id": qid,
                            "title": lang_zh_tw.get(q_title_key, q.get("title", "")),
                            "subtitle": lang_zh_tw.get(q_sub_key, q.get("subtitle", "")),
                            "description": lang_zh_tw.get(q_desc_key, q.get("description", [])),
                            "_meta": {
                                "en_title": lang_en_us.get(q_title_key, ""),
                                "en_description": lang_en_us.get(q_desc_key, []),
                                "dependencies": list(q.get("dependencies") or []),
                                "task_items": task_items,
                                "retired_or_invalid_items": retired_here,
                                "reward_items": reward_items,
                                "x": q.get("x", 0.0),
                                "y": q.get("y", 0.0),
                            },
                        }
                    )

                chapters_extracted.append(
                    {
                        "id": cid,
                        "filename": ch_p.name,
                        "group": str(ch_obj.get("group") or ""),
                        "order_index": ch_obj.get("order_index", 0),
                        "title": lang_zh_tw.get(ch_title_key, ch_obj.get("title", "")),
                        "subtitle": lang_zh_tw.get(ch_sub_key, ch_obj.get("subtitle", "")),
                        "_meta": {
                            "en_title": lang_en_us.get(ch_title_key, ""),
                            "quest_count": len(quests_list),
                        },
                        "quests": quests_list,
                    }
                )

    texts_payload = {
        "_meta": {
            "source_status": source_status,
            "source_dir": str(q_root.relative_to(PACK_ROOT)).replace("\\", "/") if q_root else "",
            "chapter_count": len(chapters_extracted),
            "quest_count": sum(len(c["quests"]) for c in chapters_extracted),
            "retired_item_ids_detected": sorted(retired_ids_found),
            "note": (
                "目前 01_blueprint 尚未啟用 config/ftbquests/（1.0 版曾以 3x3 沙盤與教學手冊取代）；"
                "此檔由 packwiz_site 歷史任務檔抽出作為文案參考，並標出已退役模組物品 ID。"
                if source_status != "active_blueprint"
                else "由現役 config/ftbquests/quests/ 抽出之純 UTF-8 文案與唯讀任務脈絡。"
            ),
        },
        "chapters": chapters_extracted,
    }
    write_json_utf8(ftb_out_dir / "ftbquests_texts.json", texts_payload)

    charter = read_json_utf8(PACK_ROOT / "00_pack_charter.json") if os.path.isfile(win_long_path(PACK_ROOT / "00_pack_charter.json")) else {}
    seed_payload = {
        "_meta": {
            "purpose": "Starfall Bastion 零幻覺 FTB Quests 任務設計種子與真實可用物品白名單",
            "pack_version": str(charter.get("version") or "1.2.0"),
            "mc_version": str(charter.get("mc_version") or "1.21.1"),
            "truth_source": "02_truth_dump/SYMBOL_MAP.md + kubejs/startup_scripts/starfall_items.js + 01_blueprint/recipes_override.json",
            "valid_item_total": allow["valid_item_count"],
            "design_pillars": charter.get("core_pillars", []),
            "retired_mods_never_use": sorted(get_removed_mod_namespaces(PACK_ROOT)),
            "usage": "雲端 AI 可參考此白名單與下方的 chapter_schema 編寫全新任務書並存於 chapters_draft，再透過 --import 自動編譯為合法 SNBT。",
        },
        "progression_blueprint": {
            "phase0_prep": "登陸基地核心整備、小隊編組、難度選擇、120m 安全準備圈、點擊戰術通訊終端/沙盤開戰",
            "phase1_tiers": [
                "T0/Lv1 立足防線：R1 近郊礦脈 (鐵/銅/煤/金/紅石)、精煉合金錠、維修槌、工兵工具、散兵坑貨箱、廢鐵砲塔",
                "T1/Lv2 機械擴建：B1 基地地堡、突變苦力怕碎片、CelesTech 戰鬥無人機機庫、Ballistix 手雷與地雷、鋼鐵砲塔",
                "T2/Lv3 太空礦運與力場：R3 鉑金礦脈與終界魂手、CelesTech 軌道遙測與空投／砲擊信標、雙層 MFFS 能量力場護盾、180m 動態戰線走廊前哨擴張",
                "T3/Lv4 裝甲協同與前哨專精：四大兵種背架（突擊/工兵/醫護/重裝）、四大前哨專精（砲塔/軍火/補給/載具）、Superb Warfare 裝甲載具與偵察無人機",
                "T4/Lv5 終極要塞與 Path A/B 雙結局：突變骷髏頭骨、Ballistix CIWS/SAM/電磁軌砲、戰略核彈與雷射標定器、強襲敵方異變主堡 4 座護盾塔（Path A 正面破盾 / Path B 洲際核平）",
            ],
            "mining_rings": {
                "R1": "近基地礦圈 (~82m)：鐵、銅、煤、金、紅石",
                "R2": "中距礦圈 (204–252m)：鎳礦、突變精英",
                "R3": "遠距礦圈 (462–566m)：鉑金礦脈、高威脅前哨、遠古殘骸",
            },
        },
        "registry_id_allowlist": allow["categorized_allowlist"],
        "chapter_schema_template": {
            "chapters": [
                {
                    "id": "16位16進位大寫字串或留空自動生成",
                    "filename": "ch00_phase0_prep",
                    "order_index": 0,
                    "title": "第 0 章：星殞登陸與核心整備",
                    "subtitle": "Phase 0 備戰鎖與戰術終端啟用",
                    "quests": [
                        {
                            "id": "16位16進位大寫字串或留空自動生成",
                            "x": 0.0,
                            "y": 0.0,
                            "dependencies": [],
                            "title": "啟用軍用戰術通訊終端",
                            "subtitle": "開啟 3x3 戰略沙盤與教學手冊",
                            "description": ["使用手中的軍用戰術通訊終端 (starfall_bastion:tactical_phone) 確認基地周邊礦脈與戰線狀態。"],
                            "tasks": [{"type": "item", "item": "starfall_bastion:tactical_phone", "count": 1}],
                            "rewards": [{"type": "item", "item": "starfall_bastion:ration_can", "count": 4}],
                        }
                    ],
                }
            ]
        },
        "chapters_draft": [],
    }
    write_json_utf8(ftb_out_dir / "ftbquests_design_seed.json", seed_payload)

    return {
        "files": ["ftbquests/ftbquests_texts.json", "ftbquests/ftbquests_design_seed.json"],
        "source_status": source_status,
        "chapters": len(chapters_extracted),
        "quests": sum(len(c["quests"]) for c in chapters_extracted),
        "retired_ids_count": len(retired_ids_found),
        "allowlist_total": allow["valid_item_count"],
        "raw_items_total": len(all_raw_items),
    }


def _collect_fancymenu_texts(out_dir: Path) -> dict[str, Any]:
    """Section D1: Extract player-visible FancyMenu layout / watermark strings."""
    elements: dict[str, dict[str, Any]] = {}
    if os.path.isdir(win_long_path(FANCYMENU_DIR)):
        title_p = FANCYMENU_DIR / "customization" / "starfall_title_layout.txt"
        if os.path.isfile(win_long_path(title_p)):
            txt = read_utf8(title_p)
            for block_m in re.finditer(r"element\s*\{([^}]+)\}", txt, re.S):
                block = block_m.group(1)
                id_m = re.search(r"instance_identifier\s*=\s*([^\r\n]+)", block)
                src_m = re.search(r"(?m)^\s*source\s*=\s*([^\r\n]+)", block)
                if id_m and src_m:
                    eid = id_m.group(1).strip()
                    val = src_m.group(1).strip()
                    elements[f"title_screen.{eid}"] = {
                        "text": val,
                        "_meta": {
                            "file": "01_blueprint/manual_overrides/config/fancymenu/customization/starfall_title_layout.txt",
                            "instance_identifier": eid,
                            "field": "source",
                            "original_text": val,
                        },
                    }
        wm_p = FANCYMENU_DIR / "factory_watermark.txt"
        if os.path.isfile(win_long_path(wm_p)):
            txt = read_utf8(wm_p)
            id_m = re.search(r"item_identifier\s*=\s*([^\r\n]+)", txt)
            txt_m = re.search(r"(?m)^\s*text\s*=\s*([^\r\n]+)", txt)
            if id_m and txt_m:
                eid = id_m.group(1).strip()
                val = txt_m.group(1).strip()
                elements[f"watermark.{eid}"] = {
                    "text": val,
                    "_meta": {
                        "file": "01_blueprint/manual_overrides/config/fancymenu/factory_watermark.txt",
                        "item_identifier": eid,
                        "field": "text",
                        "original_text": val,
                    },
                }

    payload = {
        "_schema_guide": {
            "purpose": "FancyMenu 主選單標題、副標題與左下角浮水印文案。",
            "rules": ["僅修改 text 欄位，勿改動 key 與 _meta。"],
        },
        "elements": elements,
    }
    write_json_utf8(out_dir / "fancymenu_texts.json", payload)
    return {"file": "fancymenu_texts.json", "elements": len(elements)}


def _build_cloud_brief_md(audit_stats: dict[str, Any], b_stats: dict[str, Any], c_stats: dict[str, Any], d_stats: dict[str, Any]) -> str:
    return (
        "# Starfall Bastion — 語系、Tooltip、廣播與 FTB Quests 雲端交接包 (`CLOUD_L10N_BRIEF.md`)\n\n"
        "本交接包已將《2026_Starfall_Bastion》所有玩家可見之第三方模組語系缺漏、KubeJS Tooltip／伺服端廣播、FTB Quests 任務文案／設計白名單與 FancyMenu 主選單文字從核心遊戲邏輯完整解耦。\n\n"
        "## 一、檔案結構與分工說明\n\n"
        f"1. **`00_MOD_L10N_AUDIT.md` + `mods_l10n/*.json`**（共掃描 {audit_stats['jars_scanned']} 個模組 JAR、{audit_stats['namespaces_total']} 個命名空間）：\n"
        "   - 請依 `00_MOD_L10N_AUDIT.md` 優先順序從 `P0` → `P1` → `P2` 填寫 `entries.<key>.zh_tw`。\n"
        "   - 若有 `zh_cn_ref`，請參考並轉譯為自然、地道之**台灣繁體中文（軍武／科幻重工術語）**。\n"
        "   - **`hidden_or_disabled_entries` 區段為已被本包禁用或於 EMI 隱藏的物品，無須翻譯以節省額度**。\n"
        f"2. **`kubejs_tooltips_and_broadcasts.json`**（藍圖 Tooltip {b_stats['blueprint_tooltips']} 條、Client Tooltip {b_stats['client_script_tooltips']} 條、伺服端抽出廣播 {b_stats['server_broadcasts']} 條）：\n"
        "   - 潤飾遊戲內物品階級限制、禁用提醒、血月警報、電網壓降／斷電、車隊求救、前哨攻防與氣象災害提示。\n"
        f"3. **`ftbquests/ftbquests_texts.json` + `ftbquests/ftbquests_design_seed.json`**（來源狀態：`{c_stats['source_status']}`，已驗證可用物品白名單 {c_stats['allowlist_total']} 項）：\n"
        "   - `ftbquests_texts.json` 可直接編輯既有章節與任務的 `title`、`subtitle`、`description`。\n"
        "   - 若要為 v1.2+ 重新設計現代化任務樹，請嚴格使用 `ftbquests_design_seed.json` 的 `registry_id_allowlist` 填入 `chapters_draft`（禁止憑記憶編造已移除之 `structurize`、`buildinggadgets2`、`tempad` 等物品 ID）。\n"
        f"4. **`fancymenu_texts.json`**（{d_stats['elements']} 組主選單文字）與 **`shared_tw_glossary.json`**（台灣 MC 專有名詞鎖定辭典）。\n\n"
        "## 二、雲端 AI 強制規範（違反將被匯入閘門攔截）\n\n"
        "1. **嚴禁更動 JSON Key 名稱與 `_meta` 結構**：只能編輯 `zh_tw`、`text`、`title`、`subtitle`、`description` 等文案欄位。\n"
        "2. **100% 保留格式化佔位符**：`%s`、`%1$s`、`%2$s`、`%.1f`、`%d`、`{0}`、`{1}`、`{2}` 的**數量與型別**必須與原文完全一致（語序可依中文習慣調整）。\n"
        "3. **保留 Minecraft 色碼**：如 `§a`、`§c`、`§e`、`§f`、`§l`、`§r`，禁止留下孤立的 `§`。\n"
        "4. **台灣 Minecraft 專有名詞對齊 `shared_tw_glossary.json`**：\n"
        "   - 必須使用：終界、地獄、苦力怕、紅石、工作台、鐵砧、箱子、發射器、生態域、生怪磚、界伏盒、伏守者、模組包、資料包。\n"
        "   - 軍武重工用語：飛彈（非導彈）、戰車（非坦克）、霰彈（非散彈）、雷射（非激光）、無人機、彈匣、滅音器、砲塔。\n"
        "5. **禁止插入控制字元**：僅允許 UTF-8 無 BOM 純文字與標準換行。\n\n"
        "## 三、匯回本機與單行驗收指令\n\n"
        "將雲端編輯完成的資料夾（或 `.zip`）存回 `cloud_l10n_handoff/` 後，於本機執行：\n\n"
        "```powershell\n"
        'Set-Location "F:\\MC_Modpack_Factory\\packs\\2026_Starfall_Bastion"; & "F:\\MC_Modpack_Factory\\.venv\\Scripts\\python.exe" tools/export_cloud_l10n_bundle.py --import cloud_l10n_handoff; & "F:\\MC_Modpack_Factory\\.venv\\Scripts\\python.exe" tools/sync_tw_lang.py --verify-placeholders; & "F:\\MC_Modpack_Factory\\.venv\\Scripts\\python.exe" tools/ci_check.py\n'
        "```\n"
    )


def export_bundle(out_dir: Path, make_zip: bool = True) -> dict[str, Any]:
    ensure_dir(out_dir)
    exported: list[str] = []

    audit_stats = _collect_mod_l10n_diff(out_dir)
    exported.extend(audit_stats["files"])

    b_stats = _collect_kubejs_tooltips_and_broadcasts(out_dir)
    exported.append(b_stats["file"])

    c_stats = _collect_ftbquests_bundle(out_dir)
    exported.extend(c_stats["files"])

    d_stats = _collect_fancymenu_texts(out_dir)
    exported.append(d_stats["file"])

    if os.path.isfile(win_long_path(GLOSSARY_PATH)):
        write_json_utf8(out_dir / "shared_tw_glossary.json", read_json_utf8(GLOSSARY_PATH))
        exported.append("shared_tw_glossary.json")

    brief_md = _build_cloud_brief_md(audit_stats, b_stats, c_stats, d_stats)
    write_utf8(out_dir / "CLOUD_L10N_BRIEF.md", brief_md)
    exported.append("CLOUD_L10N_BRIEF.md")

    zip_path = out_dir.with_suffix(".zip")
    if make_zip:
        if os.path.isfile(win_long_path(zip_path)):
            os.remove(win_long_path(zip_path))
        with zipfile.ZipFile(win_long_path(zip_path), "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for item in sorted(exported):
                zf.write(win_long_path(out_dir / item), arcname=item)

    return {
        "ok": True,
        "out_dir": str(out_dir),
        "zip": str(zip_path) if make_zip else "",
        "files": exported,
        "audit": audit_stats,
        "kubejs": b_stats,
        "ftbquests": c_stats,
        "fancymenu": d_stats,
    }


def _stable_quest_hex(seed: str) -> str:
    return hashlib.sha1(seed.encode("utf-8")).hexdigest()[:16].upper()


def _compile_ftbquests_to_snbt(
    chapters_data: list[dict[str, Any]],
    valid_items: set[str],
    existing_chapters_dir: Path | None,
) -> tuple[dict[str, str], str, list[str]]:
    """Compile JSON chapters into FTB Quests .snbt chapter files + lang/zh_tw.snbt."""
    snbt_chapters: dict[str, str] = {}
    lang_map: dict[str, Any] = {}
    errors: list[str] = []

    for idx, ch in enumerate(chapters_data):
        if not isinstance(ch, dict):
            continue
        fname = str(ch.get("filename") or f"ch_{idx:02d}")
        if not fname.endswith(".snbt"):
            fname_snbt = f"{fname}.snbt"
            fname_stem = fname
        else:
            fname_snbt = fname
            fname_stem = fname[:-5]

        cid = str(ch.get("id") or _stable_quest_hex(f"chapter:{fname_stem}")).upper()
        ch_title = str(ch.get("title") or "").strip()
        ch_sub = str(ch.get("subtitle") or "").strip()
        if ch_title:
            lang_map[f"chapter.{cid}.title"] = ch_title
        if ch_sub:
            lang_map[f"chapter.{cid}.subtitle"] = ch_sub

        # Load existing chapter SNBT structure if present to preserve non-text metadata
        src_snbt_p = (existing_chapters_dir / fname_snbt) if existing_chapters_dir else None
        if src_snbt_p is not None and os.path.isfile(win_long_path(src_snbt_p)):
            ch_obj = _parse_snbt_minimal(read_utf8(src_snbt_p))
            existing_q_map = {str(q.get("id")): q for q in ch_obj.get("quests", []) if isinstance(q, dict)}
        else:
            ch_obj = {
                "default_hide_dependency_lines": False,
                "default_quest_shape": "",
                "filename": fname_stem,
                "group": str(ch.get("group") or ""),
                "id": cid,
                "images": [],
                "order_index": int(ch.get("order_index", idx)),
                "quest_links": [],
                "quests": [],
            }
            existing_q_map = {}

        compiled_quests: list[dict[str, Any]] = []
        for q_idx, q in enumerate(ch.get("quests", []) if isinstance(ch.get("quests"), list) else []):
            if not isinstance(q, dict):
                continue
            qid = str(q.get("id") or _stable_quest_hex(f"quest:{cid}:{q_idx}")).upper()
            q_title = str(q.get("title") or "").strip()
            q_sub = str(q.get("subtitle") or "").strip()
            q_desc = q.get("description")
            if q_title:
                lang_map[f"quest.{qid}.title"] = q_title
            if q_sub:
                lang_map[f"quest.{qid}.subtitle"] = q_sub
            if isinstance(q_desc, list) and q_desc:
                lang_map[f"quest.{qid}.quest_desc"] = [str(line) for line in q_desc]
            elif isinstance(q_desc, str) and q_desc.strip():
                lang_map[f"quest.{qid}.quest_desc"] = q_desc.splitlines()

            if qid in existing_q_map:
                compiled_quests.append(existing_q_map[qid])
            else:
                tasks_out: list[dict[str, Any]] = []
                for t_idx, t in enumerate(q.get("tasks", []) if isinstance(q.get("tasks"), list) else []):
                    if not isinstance(t, dict):
                        continue
                    tid = str(t.get("id") or _stable_quest_hex(f"task:{qid}:{t_idx}")).upper()
                    t_item = t.get("item")
                    if isinstance(t_item, str):
                        if t_item not in valid_items:
                            errors.append(f"ftbquests:{fname_stem}:{qid}: unknown/retired item '{t_item}'")
                        tasks_out.append({"id": tid, "item": {"count": int(t.get("count", 1)), "id": t_item}, "type": str(t.get("type") or "item")})
                    elif isinstance(t_item, dict) and t_item.get("id"):
                        iid = str(t_item["id"])
                        if iid not in valid_items:
                            errors.append(f"ftbquests:{fname_stem}:{qid}: unknown/retired item '{iid}'")
                        tasks_out.append({"id": tid, "item": t_item, "type": str(t.get("type") or "item")})

                rewards_out: list[dict[str, Any]] = []
                for r_idx, rw in enumerate(q.get("rewards", []) if isinstance(q.get("rewards"), list) else []):
                    if not isinstance(rw, dict):
                        continue
                    rid = str(rw.get("id") or _stable_quest_hex(f"reward:{qid}:{r_idx}")).upper()
                    r_item = rw.get("item")
                    if isinstance(r_item, str):
                        if r_item not in valid_items:
                            errors.append(f"ftbquests:{fname_stem}:{qid}: unknown/retired reward '{r_item}'")
                        rewards_out.append({"id": rid, "item": {"count": int(rw.get("count", 1)), "id": r_item}, "type": str(rw.get("type") or "item")})
                    elif isinstance(r_item, dict) and r_item.get("id"):
                        iid = str(r_item["id"])
                        if iid not in valid_items:
                            errors.append(f"ftbquests:{fname_stem}:{qid}: unknown/retired reward '{iid}'")
                        rewards_out.append({"id": rid, "item": r_item, "type": str(rw.get("type") or "item")})

                q_snbt: dict[str, Any] = {
                    "id": qid,
                    "x": float(q.get("x", q_idx * 3.0)),
                    "y": float(q.get("y", 0.0)),
                }
                if q.get("dependencies"):
                    q_snbt["dependencies"] = [str(d) for d in q["dependencies"]]
                if tasks_out:
                    q_snbt["tasks"] = tasks_out
                if rewards_out:
                    q_snbt["rewards"] = rewards_out
                compiled_quests.append(q_snbt)

        ch_obj["quests"] = compiled_quests
        snbt_text = _format_snbt_value(ch_obj, 0) + "\n"
        syn_errs = check_snbt_syntax(snbt_text)
        if syn_errs:
            errors.extend(f"ftbquests:{fname_snbt}: {e}" for e in syn_errs)
        snbt_chapters[fname_snbt] = snbt_text

    lang_snbt = _format_snbt_value(lang_map, 0) + "\n"
    lang_errs = check_snbt_syntax(lang_snbt)
    if lang_errs:
        errors.extend(f"ftbquests:lang/zh_tw.snbt: {e}" for e in lang_errs)

    return snbt_chapters, lang_snbt, errors


def import_bundle(src_path: Path, dry_run: bool = False) -> dict[str, Any]:
    """Validate placeholders, color codes, key completeness, and re-import cloud-edited L10N files."""
    tmp_extract: Path | None = None
    src_dir = src_path
    if os.path.isfile(win_long_path(src_path)) and src_path.suffix.lower() == ".zip":
        tmp_extract = PACK_ROOT / ".tmp_cloud_l10n_import"
        if os.path.isdir(win_long_path(tmp_extract)):
            shutil.rmtree(win_long_path(tmp_extract))
        ensure_dir(tmp_extract)
        with zipfile.ZipFile(win_long_path(src_path), "r") as zf:
            zf.extractall(win_long_path(tmp_extract))
        src_dir = tmp_extract

    try:
        if not os.path.isdir(win_long_path(src_dir)):
            raise FileNotFoundError(f"Import source directory not found: {src_dir}")

        staged_json_writes: list[tuple[Path, Any]] = []
        staged_text_writes: list[tuple[Path, str]] = []
        stats = {
            "mods_checked": 0,
            "mod_keys_applied": 0,
            "tooltips_updated": 0,
            "broadcasts_updated": 0,
            "ftbquests_compiled": 0,
            "fancymenu_updated": 0,
            "dry_run": dry_run,
        }

        # 1. Validate & stage mods_l10n/*.json
        mods_dir = src_dir / "mods_l10n"
        if os.path.isdir(win_long_path(mods_dir)):
            for mod_json in sorted(mods_dir.glob("*.json"), key=lambda p: p.name.lower()):
                ns = mod_json.stem
                rel_lbl = f"mods_l10n/{mod_json.name}"
                raw_txt = read_utf8(mod_json)
                _check_no_control_chars(raw_txt, rel_lbl)
                data = json.loads(raw_txt)
                if not isinstance(data, dict) or not isinstance(data.get("entries"), dict):
                    raise ValueError(f"{rel_lbl}: invalid JSON structure (missing 'entries' object)")
                stats["mods_checked"] += 1

                # Load existing kubejs & Factory_TW_Lang overrides to update in lockstep (preventing FTP en_us masking)
                kjs_lang_p = KJS_ASSETS_DIR / ns / "lang" / "zh_tw.json"
                cur_kjs = _load_lang_override(KJS_ASSETS_DIR, ns)
                new_kjs = dict(cur_kjs)
                changed = False

                ftp_lang_p = FTP_ASSETS_DIR / ns / "lang" / "zh_tw.json"
                has_ftp_file = os.path.isfile(win_long_path(ftp_lang_p))
                cur_ftp = _load_lang_override(FTP_ASSETS_DIR, ns) if has_ftp_file else {}
                new_ftp = dict(cur_ftp)
                ftp_changed = False

                for bucket_name in ("entries", "hidden_or_disabled_entries"):
                    bucket = data.get(bucket_name)
                    if bucket is None:
                        continue
                    if not isinstance(bucket, dict):
                        raise ValueError(f"{rel_lbl}: '{bucket_name}' must be a JSON object")
                    for k, item in bucket.items():
                        if not isinstance(item, dict) or "en_us" not in item or "zh_tw" not in item:
                            raise ValueError(f"{rel_lbl}:{k}: entry must contain 'en_us' and 'zh_tw'")
                        en_val = str(item["en_us"])
                        tw_val = _clean_text(str(item["zh_tw"])).strip()
                        if not tw_val:
                            continue
                        _validate_text_tokens(rel_lbl, k, en_val, tw_val, require_color_codes=True)
                        if tw_val != en_val.strip():
                            if new_kjs.get(k) != tw_val:
                                new_kjs[k] = tw_val
                                changed = True
                                stats["mod_keys_applied"] += 1
                            if has_ftp_file and k in new_ftp and new_ftp.get(k) != tw_val:
                                new_ftp[k] = tw_val
                                ftp_changed = True
                        elif has_ftp_file and k in new_ftp and new_ftp[k].strip() == en_val.strip():
                            del new_ftp[k]
                            ftp_changed = True

                if changed:
                    ordered = {k: new_kjs[k] for k in sorted(new_kjs.keys())}
                    staged_json_writes.append((kjs_lang_p, ordered))
                if has_ftp_file and ftp_changed:
                    ordered_ftp = {k: new_ftp[k] for k in sorted(new_ftp.keys())}
                    staged_json_writes.append((ftp_lang_p, ordered_ftp))

        # 2. Validate & stage kubejs_tooltips_and_broadcasts.json
        kb_p = src_dir / "kubejs_tooltips_and_broadcasts.json"
        if os.path.isfile(win_long_path(kb_p)):
            raw_kb = read_utf8(kb_p)
            _check_no_control_chars(raw_kb, "kubejs_tooltips_and_broadcasts.json")
            kb = json.loads(raw_kb)
            if not isinstance(kb, dict):
                raise ValueError("kubejs_tooltips_and_broadcasts.json must be a JSON object")

            # Blueprint tooltips -> 01_blueprint/recipes_override.json
            rec_p = BLUEPRINT_DIR / "recipes_override.json"
            rec_data = read_json_utf8(rec_p) if os.path.isfile(win_long_path(rec_p)) else {}
            orig_bp_tt = rec_data.get("tooltips") or {}
            in_bp_tt = kb.get("blueprint_tooltips")
            if not isinstance(in_bp_tt, dict):
                raise ValueError("kubejs_tooltips_and_broadcasts.json: missing 'blueprint_tooltips'")
            if set(orig_bp_tt.keys()) - set(in_bp_tt.keys()):
                missing_k = sorted(set(orig_bp_tt.keys()) - set(in_bp_tt.keys()))
                raise ValueError(f"kubejs_tooltips_and_broadcasts.json: missing blueprint_tooltips keys {missing_k[:5]}")

            new_bp_tt = dict(orig_bp_tt)
            bp_changed = False
            for k, entry in in_bp_tt.items():
                if not isinstance(entry, dict) or "text" not in entry:
                    raise ValueError(f"kubejs_tooltips_and_broadcasts.json:blueprint_tooltips.{k}: missing 'text'")
                orig_txt = str((entry.get("_meta") or {}).get("original_text") or orig_bp_tt.get(k, ""))
                new_txt = _clean_text(str(entry["text"]))
                _validate_text_tokens("kubejs_tooltips_and_broadcasts.json", f"blueprint_tooltips.{k}", orig_txt, new_txt, require_color_codes=True)
                if new_bp_tt.get(k) != new_txt:
                    new_bp_tt[k] = new_txt
                    bp_changed = True
                    stats["tooltips_updated"] += 1
            if bp_changed:
                rec_out = dict(rec_data)
                rec_out["tooltips"] = new_bp_tt
                staged_json_writes.append((rec_p, rec_out))

            # Client script tooltips -> starfall_hide_cbc.js
            hide_js_p = KUBEJS_DIR / "client_scripts" / "starfall_hide_cbc.js"
            if os.path.isfile(win_long_path(hide_js_p)):
                hide_txt = read_utf8(hide_js_p)
                hide_changed = False
                in_client_tt = kb.get("client_script_tooltips") or {}
                for k, entry in in_client_tt.items():
                    if not isinstance(entry, dict) or "text" not in entry:
                        raise ValueError(f"kubejs_tooltips_and_broadcasts.json:client_script_tooltips.{k}: missing 'text'")
                    meta = entry.get("_meta") or {}
                    orig_txt = str(meta.get("original_text") or "")
                    new_txt = _clean_text(str(entry["text"]))
                    _validate_text_tokens("kubejs_tooltips_and_broadcasts.json", f"client_script_tooltips.{k}", orig_txt, new_txt, require_color_codes=True)
                    if new_txt != orig_txt and orig_txt:
                        var_name = str(meta.get("var_name") or "")
                        old_lit = json.dumps(orig_txt, ensure_ascii=False)
                        new_lit = json.dumps(new_txt, ensure_ascii=False)
                        if var_name and old_lit in hide_txt:
                            hide_txt = hide_txt.replace(old_lit, new_lit, 1)
                            hide_changed = True
                            stats["tooltips_updated"] += 1
                if hide_changed:
                    staged_text_writes.append((hide_js_p, hide_txt))

            # Server copywriting + extracted broadcasts -> server_copywriting.json
            sc_p = UI_CONTENT_DIR / "server_copywriting.json"
            sc_cur = read_json_utf8(sc_p) if os.path.isfile(win_long_path(sc_p)) else {}
            sc_out = dict(sc_cur)
            sc_changed = False

            in_sc_ex = kb.get("server_copywriting_existing") or {}
            for sec, sec_obj in in_sc_ex.items():
                if not isinstance(sec_obj, dict):
                    continue
                cur_sec = sc_cur.get(sec) if isinstance(sc_cur.get(sec), dict) else {}
                if set(cur_sec.keys()) - set(sec_obj.keys()):
                    missing_k = sorted(set(cur_sec.keys()) - set(sec_obj.keys()))
                    raise ValueError(f"kubejs_tooltips_and_broadcasts.json: server_copywriting_existing.{sec} missing keys {missing_k}")
                new_sec = dict(cur_sec)
                for k, v in sec_obj.items():
                    new_v = _clean_text(str(v))
                    orig_v = str(cur_sec.get(k, new_v))
                    _validate_text_tokens("kubejs_tooltips_and_broadcasts.json", f"server_copywriting_existing.{sec}.{k}", orig_v, new_v, require_color_codes=True)
                    if new_sec.get(k) != new_v:
                        new_sec[k] = new_v
                        sc_changed = True
                        stats["broadcasts_updated"] += 1
                sc_out[sec] = new_sec

            in_bc = kb.get("server_broadcasts_extracted") or {}
            extracted_sec: dict[str, dict[str, str]] = {}
            for k, entry in in_bc.items():
                if not isinstance(entry, dict) or "text" not in entry:
                    raise ValueError(f"kubejs_tooltips_and_broadcasts.json:server_broadcasts_extracted.{k}: missing 'text'")
                meta = entry.get("_meta") or {}
                orig_txt = str(meta.get("original_text") or "")
                new_txt = _clean_text(str(entry["text"]))
                _validate_text_tokens("kubejs_tooltips_and_broadcasts.json", f"server_broadcasts_extracted.{k}", orig_txt, new_txt, require_color_codes=True)
                if new_txt != orig_txt:
                    cat = str(meta.get("category") or "general")
                    extracted_sec.setdefault(cat, {})[k.split(".", 1)[-1]] = new_txt
                    sc_changed = True
                    stats["broadcasts_updated"] += 1
            if extracted_sec:
                prev_ext = sc_out.get("extracted_broadcasts") if isinstance(sc_out.get("extracted_broadcasts"), dict) else {}
                for cat, kv in extracted_sec.items():
                    prev_ext.setdefault(cat, {}).update(kv)
                sc_out["extracted_broadcasts"] = prev_ext

            if sc_changed:
                staged_json_writes.append((sc_p, sc_out))

        # 3. Validate & stage FTB Quests (ftbquests_texts.json / ftbquests_design_seed.json)
        ftb_dir = src_dir / "ftbquests"
        if os.path.isdir(win_long_path(ftb_dir)):
            allow = _build_valid_item_allowlist()
            valid_items = allow["all_valid_items"]

            texts_p = ftb_dir / "ftbquests_texts.json"
            if os.path.isfile(win_long_path(texts_p)):
                raw_ft = read_utf8(texts_p)
                _check_no_control_chars(raw_ft, "ftbquests/ftbquests_texts.json")
                ft_obj = json.loads(raw_ft)
                if not isinstance(ft_obj, dict) or not isinstance(ft_obj.get("chapters"), list):
                    raise ValueError("ftbquests/ftbquests_texts.json: invalid structure")
                for ch in ft_obj["chapters"]:
                    cid = str(ch.get("id") or "")
                    for q in ch.get("quests", []):
                        qid = str(q.get("id") or "")
                        desc = q.get("description")
                        desc_str = "\n".join(str(x) for x in desc) if isinstance(desc, list) else str(desc or "")
                        _validate_text_tokens("ftbquests/ftbquests_texts.json", f"{cid}.{qid}.title", str(q.get("title") or ""), str(q.get("title") or ""))
                        _check_no_control_chars(desc_str, f"ftbquests/ftbquests_texts.json:{cid}.{qid}.description")

            seed_p = ftb_dir / "ftbquests_design_seed.json"
            if os.path.isfile(win_long_path(seed_p)):
                raw_sd = read_utf8(seed_p)
                _check_no_control_chars(raw_sd, "ftbquests/ftbquests_design_seed.json")
                sd_obj = json.loads(raw_sd)
                if not isinstance(sd_obj, dict):
                    raise ValueError("ftbquests/ftbquests_design_seed.json: invalid JSON object")
                draft_chapters = sd_obj.get("chapters_draft") or []
                if isinstance(draft_chapters, list) and draft_chapters:
                    existing_ch_dir = FTB_BLUEPRINT_DIR / "chapters" if os.path.isdir(win_long_path(FTB_BLUEPRINT_DIR / "chapters")) else None
                    snbt_chapters, lang_snbt, q_errs = _compile_ftbquests_to_snbt(draft_chapters, valid_items, existing_ch_dir)
                    if q_errs:
                        raise ValueError("FTB Quests compile failed: " + "; ".join(q_errs[:10]))
                    for fname_snbt, snbt_txt in snbt_chapters.items():
                        staged_text_writes.append((FTB_BLUEPRINT_DIR / "chapters" / fname_snbt, snbt_txt))
                    staged_text_writes.append((FTB_BLUEPRINT_DIR / "lang" / "zh_tw.snbt", lang_snbt))
                    stats["ftbquests_compiled"] = len(snbt_chapters)

        # 4. Validate & stage FancyMenu texts
        fm_p = src_dir / "fancymenu_texts.json"
        if os.path.isfile(win_long_path(fm_p)):
            raw_fm = read_utf8(fm_p)
            _check_no_control_chars(raw_fm, "fancymenu_texts.json")
            fm_obj = json.loads(raw_fm)
            if not isinstance(fm_obj, dict) or not isinstance(fm_obj.get("elements"), dict):
                raise ValueError("fancymenu_texts.json: invalid structure")
            file_updates: dict[Path, list[tuple[str, str, str]]] = {}
            for k, entry in fm_obj["elements"].items():
                if not isinstance(entry, dict) or "text" not in entry:
                    raise ValueError(f"fancymenu_texts.json:{k}: missing 'text'")
                meta = entry.get("_meta") or {}
                orig_txt = str(meta.get("original_text") or "")
                new_txt = _clean_text(str(entry["text"]))
                _validate_text_tokens("fancymenu_texts.json", k, orig_txt, new_txt)
                if new_txt != orig_txt and meta.get("file"):
                    target_p = PACK_ROOT / str(meta["file"])
                    field = str(meta.get("field") or "source")
                    file_updates.setdefault(target_p, []).append((field, orig_txt, new_txt))
                    stats["fancymenu_updated"] += 1
            for target_p, reps in file_updates.items():
                if os.path.isfile(win_long_path(target_p)):
                    cur_txt = read_utf8(target_p)
                    for field, orig_v, new_v in reps:
                        cur_txt = re.sub(
                            rf"(?m)^(\s*{re.escape(field)}\s*=\s*){re.escape(orig_v)}\s*$",
                            rf"\g<1>{new_v}",
                            cur_txt,
                            count=1,
                        )
                    staged_text_writes.append((target_p, cur_txt))

        if not dry_run:
            for dst_p, payload in staged_json_writes:
                write_json_utf8(dst_p, payload)
            for dst_p, txt in staged_text_writes:
                write_utf8(dst_p, txt)
                if dst_p.suffix.lower() == ".js":
                    _, err = lint_single_file(dst_p, base_dir=PACK_ROOT)
                    if err is not None:
                        raise RuntimeError(f"Post-write JS syntax check failed for {dst_p}: {err}")

        return {"ok": True, **stats, "files_written": 0 if dry_run else (len(staged_json_writes) + len(staged_text_writes))}
    finally:
        if tmp_extract is not None and os.path.isdir(win_long_path(tmp_extract)):
            shutil.rmtree(win_long_path(tmp_extract), ignore_errors=True)


def main(argv: Sequence[str] | None = None) -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Export or re-import decoupled Starfall L10N, tooltips/broadcasts, FTB Quests, and FancyMenu bundle")
    parser.add_argument("--export", nargs="?", const=str(DEFAULT_HANDOFF_DIR), help="Export cloud L10N handoff bundle to directory")
    parser.add_argument("--import", dest="import_src", default="", help="Validate and import cloud-edited directory or .zip")
    parser.add_argument("--dry-run", action="store_true", help="Run all import validation checks without writing files")
    parser.add_argument("--no-zip", action="store_true", help="Skip creating .zip archive on export")
    args = parser.parse_args(argv)

    if args.import_src:
        res = import_bundle(Path(args.import_src), dry_run=args.dry_run)
        print(f"[OK] Imported cloud L10N bundle (dry_run={args.dry_run}): {json.dumps(res, ensure_ascii=False)}")
        return 0

    out_dir = Path(args.export) if args.export else DEFAULT_HANDOFF_DIR
    res = export_bundle(out_dir, make_zip=not args.no_zip)
    summary = {
        "ok": res["ok"],
        "out_dir": res["out_dir"],
        "zip": res["zip"],
        "file_count": len(res["files"]),
        "tier_totals": res["audit"]["tier_totals"],
        "kubejs": res["kubejs"],
        "ftbquests": res["ftbquests"],
        "fancymenu": res["fancymenu"],
    }
    print("[OK] Exported cloud L10N handoff bundle:", json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
