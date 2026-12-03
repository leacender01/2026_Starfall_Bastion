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

_PH_RE = re.compile(r"%(?:\d+\$)?[sd]")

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
    ("散弹", "霰彈"),
    ("霰弹", "霰彈"),
    ("护甲", "盔甲"),
    ("头盔", "頭盔"),
    ("胸甲", "胸甲"),
    ("护腿", "護腿"),
    ("靴子", "靴子"),
    ("伺服器", "伺服器"),
    ("默认", "預設"),
    ("设置", "設定"),
    ("加载", "載入"),
    ("背包", "背包"),
    ("硬盘", "硬碟"),
    ("软盘", "磁碟"),
    ("激光", "雷射"),
    ("无人机", "無人機"),
    ("导弹", "飛彈"),
    ("炮塔", "砲塔"),
    ("迫击炮", "迫擊砲"),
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


def _is_target_lang_key(key: str) -> bool:
    if key.startswith(TARGET_KEY_PREFIXES):
        return True
    return any(tok in key for tok in TARGET_KEY_CONTAINS)


def _clean_text(text: str) -> str:
    """Strip disallowed ASCII control characters (<32 except tab/newline)."""
    return "".join(ch for ch in text if ord(ch) >= 32 or ch in ("\n", "\r", "\t"))


def _normalize_tw_terms(text: str, converter: opencc.OpenCC) -> str:
    tw = converter.convert(text)
    for src, dst in _TW_TERM_REPLACEMENTS:
        tw = tw.replace(src, dst)
    return _clean_text(tw).strip()


def _placeholders_of(text: str) -> list[str]:
    return _PH_RE.findall(text)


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
        with open(win_long_path(path), "r", encoding="utf-8") as fh:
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
        "3. Preserve all formatting tokens (%s, %1$s, %d, §x) identically.\n"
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


def run_sync(wave: int, batch_size: int, max_ollama_batches: int) -> dict[str, Any]:
    mods_dir = PACK_ROOT / "03_instance" / "client" / "mods"
    tw_dir = PACK_ROOT / "01_blueprint" / "manual_overrides" / "resourcepacks" / "Factory_TW_Lang" / "assets"
    converter = opencc.OpenCC("s2twp")

    ns_en: dict[str, dict[str, str]] = {}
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
                    try:
                        en_raw = json.loads(zf.read(ef).decode("utf-8", errors="ignore"))
                    except Exception:
                        continue
                    if not isinstance(en_raw, dict):
                        continue
                    en_bucket = ns_en.setdefault(ns, {})
                    for k, v in en_raw.items():
                        if isinstance(v, str) and v.strip() and _is_target_lang_key(str(k)):
                            en_bucket[str(k)] = v

                    tw_entry = f"assets/{ns}/lang/zh_tw.json"
                    if tw_entry in names:
                        try:
                            tw_raw = json.loads(zf.read(tw_entry).decode("utf-8", errors="ignore"))
                            if isinstance(tw_raw, dict):
                                b = ns_jar_tw.setdefault(ns, {})
                                for k, v in tw_raw.items():
                                    if isinstance(v, str) and v.strip():
                                        b[str(k)] = v
                        except Exception:
                            pass

                    cn_entry = f"assets/{ns}/lang/zh_cn.json"
                    if cn_entry in names:
                        try:
                            cn_raw = json.loads(zf.read(cn_entry).decode("utf-8", errors="ignore"))
                            if isinstance(cn_raw, dict):
                                b = ns_cn.setdefault(ns, {})
                                for k, v in cn_raw.items():
                                    if isinstance(v, str) and v.strip():
                                        b[str(k)] = v
                        except Exception:
                            pass
        except Exception:
            continue

    pass1_converted = 0
    pass2_translated = 0
    ollama_batches_used = 0

    for ns in sorted(ns_en.keys()):
        if wave == 1 and ns in WAVE2_DEFER_NAMESPACES:
            continue
        en_map = ns_en[ns]
        cn_map = ns_cn.get(ns, {})
        jar_tw = ns_jar_tw.get(ns, {})
        ov_tw = _load_existing_override_lang(tw_dir, ns)

        merged_tw = dict(jar_tw)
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
                    dirty = False

        if dirty and ov_tw:
            _save_override_lang(tw_dir, ns, ov_tw)

    remaining_wave1 = 0
    for ns, en_map in ns_en.items():
        if ns in WAVE2_DEFER_NAMESPACES:
            continue
        merged = dict(ns_jar_tw.get(ns, {}))
        merged.update(_load_existing_override_lang(tw_dir, ns))
        for k, en_val in en_map.items():
            if _needs_translation(k, en_val, merged):
                remaining_wave1 += 1

    summary = {
        "ok": True,
        "wave": wave,
        "pass1_converted": pass1_converted,
        "pass2_translated": pass2_translated,
        "ollama_batches_used": ollama_batches_used,
        "remaining_wave1": remaining_wave1,
    }
    print("[OK] sync_tw_lang:", json.dumps(summary, ensure_ascii=False))
    return summary


def main(argv: Sequence[str] | None = None) -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Synchronize zh_tw item/block/entity translations.")
    parser.add_argument("--wave", type=int, default=1, choices=(1, 2), help="1=core mods, 2=all including chipped/citycraft")
    parser.add_argument("--batch-size", type=int, default=40, help="Keys per 4090 Ollama batch")
    parser.add_argument("--max-batches", type=int, default=200, help="Max Ollama batches per invocation")
    args = parser.parse_args(argv)
    run_sync(args.wave, args.batch_size, args.max_batches)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
