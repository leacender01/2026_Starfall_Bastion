"""Synchronize and batch-translate mod item/block/entity names into Taiwan Traditional Chinese (zh_tw)."""

from __future__ import annotations

import argparse
import glob
import json
import os
from pathlib import Path
import re
import sys
from typing import Any, Sequence
import urllib.error
import urllib.request
import zipfile

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import opencc  # noqa: E402

from utils import (  # noqa: E402
    PACK_ROOT,
    configure_utf8_stdio,
    ensure_dir,
    win_long_path,
    write_utf8,
)

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
OLLAMA_MODEL = "qwen3-coder:30b"

SKIP_NAMESPACES = {"minecraft", "realms", "neoforge", "forge"}
WAVE2_DEFER_NAMESPACES = {"chipped", "citycraft"}

TARGET_KEY_PREFIXES = (
    "item.",
    "block.",
    "entity.",
    "itemGroup.",
    "creativetab.",
    "tooltip.",
)

TARGET_KEY_CONTAINS = (".gun.", ".ammo.", ".attachment.")

UI_KEY_PREFIXES = (
    "weapon.fcp.",
    "tips.",
    "des.fcp.",
    "fcp.trailer.",
    "americantab.",
    "russiantab.",
    "fcptab.",
    "key.fcp.",
    "key.categories.fcp",
    "gui.fcp.",
    "frame.automobility.",
    "attachment.",
    "automobile_control.",
    "container.",
    "controlify.binding.",
    "ballistix.",
    "gui.ballistix.",
    "chat.ballistix.",
    "effect.ballistix.",
    "guidebook.ballistix.",
    "subtitles.ballistix.",
    "death.attack.",
    "advancements.mffs.",
    "screen.mffs.",
    "info.mffs.",
    "fluid_type.mffs.",
    "oracle_index.title.mffs",
    "subtitles.undead_revamp2.",
    "attribute.",
    "commands.superbwarfare.",
)

_PH_RE = re.compile(r"%(?:\d+\$)?[sdf]")

_TW_TERM_REPLACEMENTS: tuple[tuple[str, str], ...] = (
    ("方块", "方塊"),
    ("下界合金", "地獄合金"),
    ("下界", "地獄"),
    ("末地", "終界"),
    ("末影", "終界"),
    ("僵尸", "殭屍"),
    ("工作台", "工作台"),
    ("红石", "紅石"),
    ("弹匣", "彈匣"),
    ("弹药", "彈藥"),
    ("散弹", "霰彈"),
    ("霰弹", "霰彈"),
    ("护甲", "盔甲"),
    ("装甲", "裝甲"),
    ("载具", "載具"),
    ("头盔", "頭盔"),
    ("胸甲", "胸甲"),
    ("护腿", "護腿"),
    ("靴子", "靴子"),
    ("伺服器", "伺服器"),
    ("默认", "預設"),
    ("设置", "設定"),
    ("設置", "設定"),
    ("加载", "載入"),
    ("背包", "背包"),
    ("揹包", "背包"),
    ("全域性", "全域"),
    ("硬盘", "硬碟"),
    ("软盘", "磁碟"),
    ("激光", "雷射"),
    ("鐳射", "雷射"),
    ("无人机", "無人機"),
    ("导弹", "飛彈"),
    ("導彈", "飛彈"),
    ("反坦克", "反戰車"),
    ("主戰坦克", "主力戰車"),
    ("坦克", "戰車"),
    ("幹擾器", "干擾器"),
    ("艾布拉姆斯", "艾布蘭"),
    ("光棱", "光稜"),
    ("佈雷德利", "布萊德雷"),
    ("火箭弹", "火箭彈"),
    ("发射器", "發射器"),
    ("炮塔", "砲塔"),
    ("炮臺", "砲台"),
    ("砲臺", "砲台"),
    ("火炮", "火砲"),
    ("機炮", "機砲"),
    ("迫击炮", "迫擊砲"),
    ("迫擊炮", "迫擊砲"),
    ("滑膛炮", "滑膛砲"),
    ("火箭筒", "火箭發射器"),
    ("消音器", "滅音器"),
    ("倍镜", "倍鏡"),
    ("瞄准镜", "瞄準鏡"),
    ("扳手", "扳手"),
    ("齿轮", "齒輪"),
    ("电缆", "電纜"),
    ("导管", "導管"),
    ("储罐", "儲槽"),
    ("熔炉", "熔爐"),
    ("高炉", "高爐"),
    ("铁砧", "鐵砧"),
    ("信标", "信標"),
    ("箱子", "儲物箱"),
)


def _is_target_lang_key(key: str, include_ui_prefixes: bool = False) -> bool:
    if key.startswith(TARGET_KEY_PREFIXES):
        return True
    if include_ui_prefixes and key.startswith(UI_KEY_PREFIXES):
        return True
    return any(tok in key for tok in TARGET_KEY_CONTAINS)


def _load_jar_json(raw_bytes: bytes) -> dict[str, Any] | None:
    text = raw_bytes.decode("utf-8-sig", errors="ignore")
    try:
        parsed = json.loads(text)
    except Exception:
        try:
            parsed = json.loads(text, strict=False)
        except Exception:
            return None
    return parsed if isinstance(parsed, dict) else None


def _clean_text(text: str) -> str:
    """Strip disallowed ASCII control characters (<32 except tab/newline)."""
    return "".join(ch for ch in text if ord(ch) >= 32 or ch in ("\n", "\r", "\t"))


def _normalize_tw_terms(text: str, converter: opencc.OpenCC) -> str:
    tw = converter.convert(text)
    for src, dst in _TW_TERM_REPLACEMENTS:
        tw = tw.replace(src, dst)
    return _clean_text(tw).strip()


def _placeholders_of(text: str) -> list[str]:
    toks = _PH_RE.findall(text)
    return sorted(toks) if (toks and all("$" in t for t in toks)) else toks


def _needs_translation(key: str, en_val: str, tw_map: dict[str, str]) -> bool:
    cur = tw_map.get(key)
    if not isinstance(cur, str):
        return True
    s_cur = cur.strip()
    if not s_cur:
        return True
    return s_cur == en_val.strip()


def _load_existing_override_lang(tw_dir: Path, ns: str) -> dict[str, str]:
    path = tw_dir / ns / "lang" / "zh_tw.json"
    if not os.path.isfile(win_long_path(path)):
        return {}
    try:
        with open(win_long_path(path), "r", encoding="utf-8-sig") as fh:
            data = json.load(fh)
        if isinstance(data, dict):
            return {str(k): str(v) for k, v in data.items() if isinstance(v, str)}
    except Exception:
        return {}
    return {}


def _save_override_lang(tw_dir: Path, ns: str, data: dict[str, str]) -> None:
    out_dir = tw_dir / ns / "lang"
    ensure_dir(out_dir)
    out_path = out_dir / "zh_tw.json"
    ordered = {k: _clean_text(str(data[k])) for k in sorted(data.keys())}
    write_utf8(out_path, json.dumps(ordered, indent=2, ensure_ascii=False) + "\n", newline="\n")


def _extract_json_object(raw_text: str) -> dict[str, str]:
    txt = raw_text.strip()
    if txt.startswith("```"):
        lines = [ln for ln in txt.splitlines() if not ln.strip().startswith("```")]
        txt = "\n".join(lines).strip()
    try:
        parsed = json.loads(txt)
        if isinstance(parsed, dict):
            return {str(k): str(v) for k, v in parsed.items() if isinstance(v, (str, int, float))}
    except Exception:
        pass
    lo = txt.find("{")
    hi = txt.rfind("}")
    if lo >= 0 and hi > lo:
        try:
            parsed = json.loads(txt[lo : hi + 1])
            if isinstance(parsed, dict):
                return {str(k): str(v) for k, v in parsed.items() if isinstance(v, (str, int, float))}
        except Exception:
            return {}
    return {}


def _call_ollama_translate(ns: str, batch: list[tuple[str, str]]) -> dict[str, str]:
    payload_map = {k: v for k, v in batch}
    prompt = (
        f"You are translating Minecraft NeoForge 1.21.1 mod '{ns}' strings into concise, natural "
        "Taiwan Traditional Chinese (繁體中文, Taiwan Minecraft terminology such as 方塊, 地獄, 終界, 盔甲, 彈匣, 雷射, 無人機, 飛彈).\n"
        "Rules:\n"
        "1. Output ONLY a JSON object mapping the exact input keys to translated strings.\n"
        "2. Keep weapon/vehicle codes (e.g. AK-47, HK416, M1A2, LAV-150, BMP-2, RPG-7) and units intact alongside Chinese nouns.\n"
        "3. Preserve all formatting tokens (%s, %1$s, %d, %f, §x) identically.\n"
        "4. Never output Simplified Chinese characters if a Traditional Chinese equivalent exists.\n\n"
        "Input JSON:\n"
        + json.dumps(payload_map, ensure_ascii=False, indent=2)
    )
    req_body = json.dumps(
        {
            "model": OLLAMA_MODEL,
            "prompt": prompt,
            "format": "json",
            "stream": False,
            "options": {"temperature": 0.1, "num_ctx": 8192},
        },
        ensure_ascii=False,
    ).encode("utf-8")

    for attempt in range(2):
        req = urllib.request.Request(
            OLLAMA_URL,
            data=req_body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                body = json.loads(resp.read().decode("utf-8", errors="replace"))
            raw_resp = str(body.get("response") or "")
            parsed = _extract_json_object(raw_resp)
            if parsed:
                return parsed
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            if attempt == 1:
                print(f"  [WARN] Ollama batch failed for {ns}: {exc}", file=sys.stderr)
    return {}


def _sync_kubejs_ns(
    kjs_dir: Path,
    ns: str,
    ov_tw: dict[str, str],
    en_all: dict[str, str],
) -> None:
    kjs_tw = _load_existing_override_lang(kjs_dir, ns)
    for k, v in ov_tw.items():
        sv = _clean_text(str(v)).strip()
        if not sv:
            continue
        if k in en_all and sv == en_all[k].strip():
            continue
        kjs_tw[k] = sv
    cleaned: dict[str, str] = {}
    for k, v in kjs_tw.items():
        sv = _clean_text(str(v)).strip()
        if not sv:
            continue
        if k in en_all and sv == en_all[k].strip():
            continue
        cleaned[k] = sv
    if cleaned or os.path.isfile(win_long_path(kjs_dir / ns / "lang" / "zh_tw.json")):
        _save_override_lang(kjs_dir, ns, cleaned)


def run_sync(
    wave: int,
    batch_size: int,
    max_ollama_batches: int,
    namespaces: str = "",
    include_ui_prefixes: bool = False,
    sync_kubejs: bool = False,
) -> dict[str, Any]:
    mods_dir = PACK_ROOT / "03_instance" / "client" / "mods"
    tw_dir = PACK_ROOT / "01_blueprint" / "manual_overrides" / "resourcepacks" / "Factory_TW_Lang" / "assets"
    kjs_dir = PACK_ROOT / "01_blueprint" / "manual_overrides" / "kubejs" / "assets"
    converter = opencc.OpenCC("s2twp")
    ns_filter = {s.strip() for s in namespaces.split(",") if s.strip()} if namespaces else set()

    ns_en: dict[str, dict[str, str]] = {}
    ns_en_all: dict[str, dict[str, str]] = {}
    ns_cn: dict[str, dict[str, str]] = {}
    ns_jar_tw: dict[str, dict[str, str]] = {}

    for jar_path in sorted(glob.glob(os.path.join(os.fspath(mods_dir), "*.jar"))):
        try:
            with zipfile.ZipFile(win_long_path(jar_path), "r") as zf:
                names = set(zf.namelist())
                for ef in [n for n in names if n.startswith("assets/") and n.endswith("/lang/en_us.json")]:
                    ns = ef.split("/")[1]
                    if ns in SKIP_NAMESPACES:
                        continue
                    en_raw = _load_jar_json(zf.read(ef))
                    if en_raw is None:
                        continue
                    en_bucket = ns_en.setdefault(ns, {})
                    all_bucket = ns_en_all.setdefault(ns, {})
                    for k, v in en_raw.items():
                        if isinstance(v, str) and v.strip():
                            sk = str(k)
                            all_bucket[sk] = v
                            if _is_target_lang_key(sk, include_ui_prefixes=include_ui_prefixes):
                                en_bucket[sk] = v

                    tw_entry = f"assets/{ns}/lang/zh_tw.json"
                    if tw_entry in names:
                        tw_raw = _load_jar_json(zf.read(tw_entry))
                        if tw_raw is not None:
                            b = ns_jar_tw.setdefault(ns, {})
                            for k, v in tw_raw.items():
                                if isinstance(v, str) and v.strip():
                                    b[str(k)] = v

                    cn_entry = f"assets/{ns}/lang/zh_cn.json"
                    if cn_entry in names:
                        cn_raw = _load_jar_json(zf.read(cn_entry))
                        if cn_raw is not None:
                            b = ns_cn.setdefault(ns, {})
                            for k, v in cn_raw.items():
                                if isinstance(v, str) and v.strip():
                                    b[str(k)] = v
        except Exception:
            continue

    pass1_converted = 0
    pass2_translated = 0
    ollama_batches_used = 0

    for ns in sorted(ns_en.keys()):
        if ns_filter and ns not in ns_filter:
            continue
        if wave == 1 and not ns_filter and ns in WAVE2_DEFER_NAMESPACES:
            continue
        en_map = ns_en[ns]
        en_all = ns_en_all.get(ns, {})
        cn_map = ns_cn.get(ns, {})
        jar_tw = ns_jar_tw.get(ns, {})
        ov_tw = _load_existing_override_lang(tw_dir, ns)
        kjs_tw = _load_existing_override_lang(kjs_dir, ns)

        merged_tw = dict(jar_tw)
        merged_tw.update(kjs_tw)
        merged_tw.update(ov_tw)
        dirty = False

        # Pass 1: opencc s2twp from zh_cn.json inside mod jar
        for k, en_val in en_map.items():
            if not _needs_translation(k, en_val, merged_tw):
                continue
            cn_val = cn_map.get(k)
            if isinstance(cn_val, str) and cn_val.strip() and cn_val.strip() != en_val.strip():
                if _placeholders_of(cn_val) != _placeholders_of(en_val):
                    continue
                tw_val = _normalize_tw_terms(cn_val, converter)
                if tw_val and _placeholders_of(tw_val) == _placeholders_of(en_val):
                    ov_tw[k] = tw_val
                    merged_tw[k] = tw_val
                    pass1_converted += 1
                    dirty = True

        # Pass 2: 4090 Ollama translation for remaining EN-only keys
        remaining = [(k, en_val) for k, en_val in sorted(en_map.items()) if _needs_translation(k, en_val, merged_tw)]
        if remaining and ollama_batches_used < max_ollama_batches:
            print(f"[sync_tw_lang] Ollama translating {len(remaining)} keys for '{ns}'...")
            for idx in range(0, len(remaining), batch_size):
                if ollama_batches_used >= max_ollama_batches:
                    break
                chunk = remaining[idx : idx + batch_size]
                ollama_batches_used += 1
                res_map = _call_ollama_translate(ns, chunk)
                for k, en_val in chunk:
                    tr_val = res_map.get(k)
                    if not isinstance(tr_val, str):
                        continue
                    tr_clean = _normalize_tw_terms(tr_val, converter)
                    if not tr_clean:
                        continue
                    if _placeholders_of(tr_clean) != _placeholders_of(en_val):
                        continue
                    ov_tw[k] = tr_clean
                    merged_tw[k] = tr_clean
                    pass2_translated += 1
                    dirty = True
                if dirty:
                    _save_override_lang(tw_dir, ns, ov_tw)
                    if sync_kubejs:
                        _sync_kubejs_ns(kjs_dir, ns, ov_tw, en_all)
                    dirty = False

        if dirty and ov_tw:
            _save_override_lang(tw_dir, ns, ov_tw)
        if sync_kubejs and (ov_tw or kjs_tw):
            _sync_kubejs_ns(kjs_dir, ns, ov_tw, en_all)

    remaining_wave1 = 0
    for ns, en_map in ns_en.items():
        if ns_filter and ns not in ns_filter:
            continue
        if ns in WAVE2_DEFER_NAMESPACES and not ns_filter:
            continue
        merged = dict(ns_jar_tw.get(ns, {}))
        merged.update(_load_existing_override_lang(kjs_dir, ns))
        merged.update(_load_existing_override_lang(tw_dir, ns))
        for k, en_val in en_map.items():
            if _needs_translation(k, en_val, merged):
                remaining_wave1 += 1

    summary = {
        "ok": True,
        "wave": wave,
        "namespaces": sorted(ns_filter) if ns_filter else "all",
        "include_ui_prefixes": include_ui_prefixes,
        "sync_kubejs": sync_kubejs,
        "pass1_converted": pass1_converted,
        "pass2_translated": pass2_translated,
        "ollama_batches_used": ollama_batches_used,
        "remaining_wave1": remaining_wave1,
    }
    print("[OK] sync_tw_lang:", json.dumps(summary, ensure_ascii=False))
    return summary


def verify_placeholders() -> dict[str, Any]:
    """Audit all kubejs/assets and Factory_TW_Lang zh_tw.json files against local mod JARs."""
    mods_dir = PACK_ROOT / "03_instance" / "client" / "mods"
    tw_dir = PACK_ROOT / "01_blueprint" / "manual_overrides" / "resourcepacks" / "Factory_TW_Lang" / "assets"
    kjs_dir = PACK_ROOT / "01_blueprint" / "manual_overrides" / "kubejs" / "assets"

    ns_en: dict[str, dict[str, str]] = {}
    ns_jar_tw: dict[str, dict[str, str]] = {}
    for jar_path in sorted(glob.glob(os.path.join(os.fspath(mods_dir), "*.jar"))):
        try:
            with zipfile.ZipFile(win_long_path(jar_path), "r") as zf:
                names = set(zf.namelist())
                for ef in [n for n in names if n.startswith("assets/") and n.endswith("/lang/en_us.json")]:
                    ns = ef.split("/")[1]
                    en_raw = _load_jar_json(zf.read(ef))
                    if en_raw is not None:
                        bucket = ns_en.setdefault(ns, {})
                        for k, v in en_raw.items():
                            if isinstance(v, str) and v.strip():
                                bucket[str(k)] = v
                    tw_entry = f"assets/{ns}/lang/zh_tw.json"
                    if tw_entry in names:
                        tw_raw = _load_jar_json(zf.read(tw_entry))
                        if tw_raw is not None:
                            tb = ns_jar_tw.setdefault(ns, {})
                            for k, v in tw_raw.items():
                                if isinstance(v, str) and v.strip():
                                    tb[str(k)] = v
        except Exception:
            continue

    invalid_json: list[str] = []
    ctrl_bad: list[str] = []
    ph_mismatches: list[str] = []
    kjs_eq_en = 0
    mask_ftp = 0
    mask_kjs = 0

    layers: dict[str, dict[str, dict[str, str]]] = {"kjs": {}, "ftp": {}}
    for layer_name, base_dir in (("kjs", kjs_dir), ("ftp", tw_dir)):
        if not os.path.isdir(win_long_path(base_dir)):
            continue
        for json_path in sorted(base_dir.glob("*/lang/zh_tw.json")):
            ns = json_path.parent.parent.name
            try:
                with open(win_long_path(json_path), "r", encoding="utf-8-sig") as fh:
                    raw = json.load(fh)
                if not isinstance(raw, dict) or any(not isinstance(v, str) for v in raw.values()):
                    invalid_json.append(str(json_path))
                    continue
            except Exception:
                invalid_json.append(str(json_path))
                continue
            layers[layer_name][ns] = raw
            en_map = ns_en.get(ns, {})
            for k, v in raw.items():
                if any(ord(ch) < 32 and ch not in ("\n", "\r", "\t") for ch in v):
                    ctrl_bad.append(f"{layer_name}/{ns}:{k}")
                if k in en_map and _placeholders_of(v) != _placeholders_of(en_map[k]):
                    ph_mismatches.append(f"{layer_name}/{ns}:{k}")

    for ns, en_map in ns_en.items():
        k_map = layers["kjs"].get(ns, {})
        f_map = layers["ftp"].get(ns, {})
        j_map = ns_jar_tw.get(ns, {})
        for k, ev in en_map.items():
            ev_s = ev.strip()
            kv = k_map.get(k)
            fv = f_map.get(k)
            jv = j_map.get(k)
            if isinstance(kv, str) and kv.strip() == ev_s:
                kjs_eq_en += 1
                if (isinstance(fv, str) and fv.strip() != ev_s) or (isinstance(jv, str) and jv.strip() != ev_s):
                    mask_kjs += 1
            if isinstance(fv, str) and fv.strip() == ev_s:
                if (isinstance(kv, str) and kv.strip() != ev_s) or (isinstance(jv, str) and jv.strip() != ev_s):
                    mask_ftp += 1

    ok = (
        not invalid_json
        and not ctrl_bad
        and not ph_mismatches
        and kjs_eq_en == 0
        and mask_ftp == 0
        and mask_kjs == 0
    )
    res = {
        "ok": ok,
        "invalid_json": len(invalid_json),
        "ctrl_bad": len(ctrl_bad),
        "global_strict_ph_mismatches": len(ph_mismatches),
        "kjs_eq_en": kjs_eq_en,
        "mask_ftp": mask_ftp,
        "mask_kjs": mask_kjs,
        "sample_ph_mismatches": ph_mismatches[:10],
    }
    print(("[OK]" if ok else "[FAIL]") + " verify_placeholders:", json.dumps(res, ensure_ascii=False))
    return res


def main(argv: Sequence[str] | None = None) -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Synchronize zh_tw item/block/entity translations.")
    parser.add_argument("--wave", type=int, default=1, choices=(1, 2), help="1=core mods, 2=all including chipped/citycraft")
    parser.add_argument("--batch-size", type=int, default=40, help="Keys per 4090 Ollama batch")
    parser.add_argument("--max-batches", type=int, default=200, help="Max Ollama batches per invocation")
    parser.add_argument("--namespaces", default="", help="Comma-separated mod namespaces to sync")
    parser.add_argument("--include-ui-prefixes", action="store_true", help="Also include weapon/tips/gui/automobility/ballistix UI prefixes")
    parser.add_argument("--sync-kubejs", action="store_true", help="Mirror translated priority namespaces into kubejs/assets and strip en_us duplicates")
    parser.add_argument("--verify-placeholders", action="store_true", help="Audit all zh_tw.json files against local mod JARs and exit non-zero on error")
    args = parser.parse_args(argv)
    if args.verify_placeholders:
        res = verify_placeholders()
        return 0 if res["ok"] else 1
    run_sync(
        args.wave,
        args.batch_size,
        args.max_batches,
        namespaces=args.namespaces,
        include_ui_prefixes=args.include_ui_prefixes,
        sync_kubejs=args.sync_kubejs,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
