"""Export / Validate / Re-import decoupled Starfall UI, copywriting, and tutorials for Cloud AI optimization."""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import shutil
import sys
import zipfile
from typing import Any

TOOLS_DIR = Path(__file__).resolve().parent
PACK_ROOT = TOOLS_DIR.parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from utils import (  # noqa: E402
    configure_utf8_stdio,
    ensure_dir,
    PACK_ROOT as _PR,
    read_json_utf8,
    read_utf8,
    win_long_path,
    write_json_utf8,
    write_utf8,
)

ASSETS_NS_DIR = PACK_ROOT / "01_blueprint" / "manual_overrides" / "kubejs" / "assets" / "starfall_bastion"
UI_CONTENT_DIR = ASSETS_NS_DIR / "ui_content"
LANG_FILE = ASSETS_NS_DIR / "lang" / "zh_tw.json"
DEFAULT_HANDOFF_DIR = PACK_ROOT / "cloud_ui_handoff"

UI_FILES = (
    "theme_and_layouts.json",
    "ui_texts.json",
    "tutorials_and_guides.json",
    "server_copywriting.json",
)
PLACEHOLDER_RX = re.compile(r"\{(\d+)\}")
HEX_COLOR_RX = re.compile(r"^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")

CLOUD_BRIEF_MD = r"""# Starfall Bastion — 雲端 UI / 文案 / 教學優化交接包

這份壓縮包（與資料夾）只包含 **純 JSON 設定與預覽工具**，已從遊戲核心邏輯完全解耦，可直接交給雲端 AI（Gemini / Claude 網頁版等）協助進行：
1. **UI 配色與版面微調**（`theme_and_layouts.json`）
2. **介面文案、按鈕、狀態提示與跑馬燈潤飾**（`ui_texts.json`、`zh_tw.json`）
3. **玩家教學手冊卡片與 `/bastion` 教學指令改寫**（`tutorials_and_guides.json`）
4. **伺服器廣播與開戰指引文案優化**（`server_copywriting.json`）

---

## 請連同以下規則貼給雲端 AI：

1. **僅修改 JSON 值（value），絕對不要隨意改動英文字母的 Key 名稱**（例如 `"control_terminal.header_title"` 結構需保留）。
2. **嚴禁刪除或改編 `{0}`、`{1}`、`{2}` 等動態佔位符**；可自由調整它們在句子中的先後位置。
3. **保留 Minecraft 色碼前綴**（如 `§a`、`§e`、`§f`、`§c`、`§7`、`§l`）。
4. **顏色規格**：`theme_and_layouts.json` 中的 `colors` 一律使用 `#AARRGGBB` 或 `#RRGGBB` 格式，與深色底維持高對比度。
5. **版面尺寸安全範圍**：面板 `panel_w` 建議 `320~560`、`panel_h` 建議 `220~400`（需兼容 Minecraft GUI Scale 2 與 Scale 3）。
6. **教學卡片結構 (`tutorials_and_guides.json` 的 `cards`)**：可增減卡片，`steps` 每張建議 3~5 條、每條簡潔易讀，遊戲內「戰術手機 3.0 → 教學手冊」分頁會即時呈現。

---

## 優化完成後的整合回遊戲方式

把雲端 AI 改好的 5 個 `.json` 存回 `cloud_ui_handoff/`（或直接丟進遊戲本機目錄），執行下列指令即可自動驗收佔位符、色碼、尺寸安全邊界並寫回藍圖重建：

```powershell
Set-Location "C:\MC_Modpack_Factory\packs\2026_Starfall_Bastion"
& "C:\MC_Modpack_Factory\.venv\Scripts\python.exe" tools/export_cloud_ui_bundle.py --import cloud_ui_handoff
& "C:\MC_Modpack_Factory\.venv\Scripts\python.exe" tools/build_pack.py
& "C:\MC_Modpack_Factory\.venv\Scripts\python.exe" tools/ci_check.py
```

在遊戲客戶端內按 **`F3 + T`** 即可即時重載畫面主題、按鈕文案與教學卡片；伺服端執行 **`/reload`** 即可更新伺服端文案與教學指令。
"""

PREVIEW_HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Starfall Bastion — UI / 文案 / 教學雲端預覽工作台</title>
  <style>
    :root {
      --bg-app: #0c1016;
      --surface: #141922;
      --card: #1a212d;
      --border: #313a48;
      --accent: #ff9a3a;
      --accent-soft: rgba(255, 154, 58, 0.16);
      --text-main: #eef2f6;
      --text-muted: #98a2b3;
      --ok: #5be39d;
      --warn: #ffd27a;
      --danger: #ff6a5a;
      --radius-lg: 10px;
      --radius-sm: 6px;
      font-family: "Microsoft JhengHei", "Segoe UI", system-ui, sans-serif;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100dvh;
      background: var(--bg-app); color: var(--text-main);
      overflow: hidden;
    }
    .shell {
      display: flex; flex-direction: column; height: 100dvh; width: 100%;
    }
    .topbar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 18px; background: var(--surface); border-bottom: 1px solid var(--border);
      gap: 12px; flex-shrink: 0;
    }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 15px; }
    .tabs { display: flex; gap: 8px; }
    .tab-btn {
      background: transparent; color: var(--text-muted); border: 1px solid var(--border);
      padding: 6px 14px; border-radius: var(--radius-sm); cursor: pointer; font-size: 13px;
      transition: background-color 140ms ease-out, color 140ms ease-out;
    }
    .tab-btn.active, .tab-btn:hover { background: var(--accent-soft); color: var(--text-main); border-color: var(--accent); }
    .main {
      display: grid; grid-template-columns: 320px minmax(0, 1fr);
      flex: 1 1 auto; min-height: 0; overflow: hidden;
    }
    .sidebar {
      border-right: 1px solid var(--border); background: var(--surface);
      padding: 16px; overflow-y: auto; min-height: 0; overscroll-behavior: contain;
    }
    .stage {
      padding: 20px; overflow-y: auto; min-height: 0; overscroll-behavior: contain;
      display: flex; flex-direction: column; gap: 18px;
    }
    .section-title { font-size: 12px; color: var(--text-muted); margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.04em; }
    .swatch-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-bottom: 16px; }
    .swatch {
      display: flex; align-items: center; gap: 8px; padding: 6px 8px; background: var(--card);
      border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 12px;
      font-variant-numeric: tabular-nums;
    }
    .swatch-dot { width: 16px; height: 16px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.22); flex-shrink: 0; }
    .mc-panel {
      border: 2px solid var(--steel-bright, #5a626d);
      background: var(--chassis-bg, #101318);
      border-radius: 4px; padding: 14px; max-width: 780px; width: 100%;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    }
    .mc-header {
      display: flex; align-items: center; justify-content: space-between;
      border-left: 4px solid var(--mc-accent, #ff9a3a);
      border-bottom: 1px solid var(--mc-accent, #ff9a3a);
      background: var(--mc-surface, #15181f); padding: 8px 12px; margin-bottom: 12px;
    }
    .mc-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    .mc-card {
      background: var(--mc-card, #1b2028); border: 1px solid var(--border);
      border-top: 2px solid var(--mc-accent, #ff9a3a); padding: 10px; font-size: 13px;
    }
    .mc-card h4 { margin: 0 0 6px 0; font-size: 14px; color: var(--mc-text-bright, #f1f5f9); }
    .mc-card p { margin: 0 0 4px 0; color: var(--mc-accent, #ff9a3a); font-size: 12px; }
    .mc-card span { color: var(--mc-text, #c8cdd3); font-size: 11px; }
    .tut-list { display: flex; flex-direction: column; gap: 12px; max-width: 780px; }
    .tut-card {
      background: var(--mc-surface, #15181f); border: 1px solid var(--border);
      border-left: 3px solid var(--mc-accent, #ff9a3a); padding: 14px; border-radius: var(--radius-sm);
    }
    .tut-card h3 { margin: 0 0 6px 0; font-size: 15px; }
    .tut-card ol { margin: 8px 0; padding-left: 20px; line-height: 1.55; font-size: 13px; color: var(--text-main); }
    .badge {
      display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px;
      background: var(--accent-soft); color: var(--accent); border: 1px solid var(--accent);
      margin-bottom: 6px; font-variant-numeric: tabular-nums;
    }
    textarea.json-box {
      width: 100%; min-height: 220px; background: #0a0d12; color: #dbe5f0;
      border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px;
      font-family: Consolas, monospace; font-size: 12px; resize: vertical;
    }
    .num { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <div class="shell">
    <header class="topbar">
      <div class="brand">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
        <span>Starfall Bastion UI / 文案 / 教學雲端預覽</span>
      </div>
      <nav class="tabs">
        <button class="tab-btn active" onclick="switchTab('control', this)">戰術終端預覽</button>
        <button class="tab-btn" onclick="switchTab('tutorials', this)">教學手冊預覽</button>
        <button class="tab-btn" onclick="switchTab('sandtable', this)">沙盤 / HUD 指標</button>
      </nav>
    </header>
    <div class="main">
      <aside class="sidebar">
        <p class="section-title">CelesTech 主題色票</p>
        <div id="swatches" class="swatch-grid"></div>
        <p class="section-title">版面關鍵參數 (<span class="num">px</span>)</p>
        <div id="metrics" class="swatch-grid"></div>
        <p class="section-title">貼上修改後 JSON 即時測試</p>
        <textarea id="pasteBox" class="json-box" placeholder="可貼上 theme_and_layouts / ui_texts / tutorials_and_guides JSON 內容後點擊套用..."></textarea>
        <button class="tab-btn active" style="margin-top:8px;width:100%" onclick="applyPastedJson()">套用貼上的 JSON 預覽</button>
      </aside>
      <main id="stage" class="stage"></main>
    </div>
  </div>
  <script>
    const INITIAL_BUNDLE = __INITIAL_BUNDLE_JSON__;
    let state = JSON.parse(JSON.stringify(INITIAL_BUNDLE));
    let currentTab = 'control';

    function stripMc(str) {
      return String(str || '').replace(/\u00a7[0-9a-fklmnor]/gi, '');
    }
    function argbToCss(hex) {
      const clean = String(hex || '').replace(/^#/, '');
      if (clean.length === 8) {
        const a = parseInt(clean.slice(0, 2), 16) / 255;
        const r = parseInt(clean.slice(2, 4), 16);
        const g = parseInt(clean.slice(4, 6), 16);
        const b = parseInt(clean.slice(6, 8), 16);
        return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
      }
      return '#' + clean;
    }
    function switchTab(tab, btn) {
      currentTab = tab;
      document.querySelectorAll('.tabs .tab-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      render();
    }
    function applyPastedJson() {
      try {
        const parsed = JSON.parse(document.getElementById('pasteBox').value);
        if (parsed.colors || parsed.layouts) state.theme = parsed;
        else if (parsed.cards) state.tutorials = parsed;
        else if (parsed.control_terminal || parsed.sand_table) state.texts = parsed;
        render();
      } catch (e) {
        alert('JSON 格式錯誤：' + e.message);
      }
    }
    function render() {
      const colors = (state.theme && state.theme.colors) || {};
      const layouts = (state.theme && state.theme.layouts) || {};
      const root = document.documentElement;
      if (colors.accent) root.style.setProperty('--mc-accent', argbToCss(colors.accent));
      if (colors.chassis_bg) root.style.setProperty('--chassis-bg', argbToCss(colors.chassis_bg));
      if (colors.surface) root.style.setProperty('--mc-surface', argbToCss(colors.surface));
      if (colors.card_bg) root.style.setProperty('--mc-card', argbToCss(colors.card_bg));

      const swEl = document.getElementById('swatches');
      swEl.innerHTML = Object.entries(colors).map(([k, v]) =>
        `<div class="swatch"><span class="swatch-dot" style="background:${argbToCss(v)}"></span><span>${k}</span></div>`
      ).join('');

      const ct = layouts.control_terminal || {};
      const st = layouts.sand_table || {};
      const tk = layouts.ticker || {};
      document.getElementById('metrics').innerHTML = [
        ['終端寬', ct.panel_w || 496], ['終端高', ct.panel_h || 392],
        ['沙盤寬', st.panel_w || 540], ['沙盤高', st.panel_h || 340],
        ['跑馬燈高', tk.height || 14], ['跑馬燈速', tk.speed_px_per_sec || 68]
      ].map(([k, v]) => `<div class="swatch"><span>${k}: <strong class="num">${v}</strong></span></div>`).join('');

      const stage = document.getElementById('stage');
      const texts = state.texts || {};
      const ctrl = texts.control_terminal || {};
      if (currentTab === 'control') {
        const cards = ctrl.cards || {};
        const keys = ['status', 'start', 'pause', 'guard', 'miner', 'citadel'];
        stage.innerHTML = `
          <div class="mc-panel">
            <div class="mc-header">
              <strong>${stripMc(ctrl.header_title || '戰術手機 3.0')}</strong>
              <span class="badge">${stripMc(ctrl.tab_control)} / ${stripMc(ctrl.tab_mvp)} / ${stripMc(ctrl.tab_waypoints)} / ${stripMc(ctrl.tab_tutorials)}</span>
            </div>
            <div class="mc-grid">
              ${keys.map((k, idx) => `
                <div class="mc-card">
                  <h4>[${idx + 1}] ${stripMc(cards[k + '_title'] || k)}</h4>
                  <p>${stripMc(cards[k + '_summary'] || '')}</p>
                  <span>${stripMc(cards[k + '_extra'] || '')}</span>
                </div>
              `).join('')}
            </div>
          </div>`;
      } else if (currentTab === 'tutorials') {
        const tutCards = (state.tutorials && state.tutorials.cards) || [];
        stage.innerHTML = `<div class="tut-list">${tutCards.map(c => `
          <article class="tut-card">
            <span class="badge">${stripMc(c.category)}</span>
            <h3>${stripMc(c.title)}</h3>
            <p style="margin:4px 0;color:var(--text-muted);font-size:13px">${stripMc(c.summary)}</p>
            <div style="font-size:12px;color:#7dd3fc">快捷鍵：${stripMc(c.keybinds)}</div>
            <ol>${(c.steps || []).map(s => `<li>${stripMc(s)}</li>`).join('')}</ol>
            ${c.tip ? `<div style="font-size:12px;color:var(--warn)">提示：${stripMc(c.tip)}</div>` : ''}
          </article>
        `).join('')}</div>`;
      } else {
        const sb = texts.sand_table || {};
        const hud = texts.hud || {};
        stage.innerHTML = `
          <div class="mc-panel">
            <div class="mc-header"><strong>${stripMc(sb.header_phase0 || '3x3 全息沙盤')}</strong></div>
            <p style="margin:4px 0">${stripMc(sb.legend_phase0)}</p>
            <p style="margin:4px 0">${stripMc(sb.legend_phase1)}</p>
            <hr style="border:0;border-top:1px solid var(--border);margin:12px 0" />
            <p style="margin:4px 0"><strong>HUD 資金列：</strong>${stripMc(hud.coin_line_fmt)}</p>
            <p style="margin:4px 0"><strong>HUD 電網列：</strong>${stripMc(hud.power_line_fmt)}</p>
            <p style="margin:4px 0"><strong>跑馬燈前綴數量：</strong><span class="num">${((texts.ticker || {}).marquee_prefixes || []).length}</span></p>
          </div>`;
      }
    }
    render();
  </script>
</body>
</html>
"""


def _check_no_control_chars(text: str, rel_label: str) -> None:
    bad = [idx for idx, ch in enumerate(text) if ord(ch) < 32 and ch not in ("\n", "\r", "\t")]
    if bad:
        raise ValueError(f"{rel_label}: disallowed control char at index {bad[0]}")


def _collect_placeholders(obj: Any, prefix: str = "", out: dict[str, set[str]] | None = None) -> dict[str, set[str]]:
    if out is None:
        out = {}
    if isinstance(obj, dict):
        for k, v in obj.items():
            if str(k).startswith("_"):
                continue
            fk = f"{prefix}.{k}" if prefix else str(k)
            _collect_placeholders(v, fk, out)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            _collect_placeholders(v, f"{prefix}[{i}]", out)
    elif isinstance(obj, str):
        ph = set(PLACEHOLDER_RX.findall(obj))
        if ph:
            out[prefix] = ph
    return out


def _flatten_strings(obj: Any, prefix: str = "", out: dict[str, str] | None = None) -> dict[str, str]:
    if out is None:
        out = {}
    if isinstance(obj, dict):
        for k, v in obj.items():
            if str(k).startswith("_"):
                continue
            fk = f"{prefix}.{k}" if prefix else str(k)
            _flatten_strings(v, fk, out)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            _flatten_strings(v, f"{prefix}[{i}]", out)
    elif isinstance(obj, str):
        out[prefix] = obj
    return out


def export_bundle(out_dir: Path, make_zip: bool = True) -> dict[str, Any]:
    ensure_dir(out_dir)
    exported: list[str] = []
    bundle_preview: dict[str, Any] = {}

    for fname in UI_FILES:
        src = UI_CONTENT_DIR / fname
        if not os.path.isfile(win_long_path(src)):
            raise FileNotFoundError(f"Missing decoupled UI asset: {src}")
        data = read_json_utf8(src)
        dst = out_dir / fname
        write_json_utf8(dst, data)
        exported.append(fname)
        if fname == "theme_and_layouts.json":
            bundle_preview["theme"] = data
        elif fname == "ui_texts.json":
            bundle_preview["texts"] = data
        elif fname == "tutorials_and_guides.json":
            bundle_preview["tutorials"] = data

    if os.path.isfile(win_long_path(LANG_FILE)):
        write_json_utf8(out_dir / "zh_tw.json", read_json_utf8(LANG_FILE))
        exported.append("zh_tw.json")

    write_utf8(out_dir / "CLOUD_AI_BRIEF.md", CLOUD_BRIEF_MD)
    exported.append("CLOUD_AI_BRIEF.md")

    html_out = PREVIEW_HTML_TEMPLATE.replace(
        "__INITIAL_BUNDLE_JSON__",
        json.dumps(bundle_preview, ensure_ascii=False),
    )
    write_utf8(out_dir / "ui_preview.html", html_out)
    exported.append("ui_preview.html")

    zip_path = out_dir.with_suffix(".zip")
    if make_zip:
        if os.path.isfile(win_long_path(zip_path)):
            os.remove(win_long_path(zip_path))
        with zipfile.ZipFile(win_long_path(zip_path), "w", compression=zipfile.ZIP_DEFLATED) as zf:
            for item in exported:
                zf.write(win_long_path(out_dir / item), arcname=item)

    return {"ok": True, "out_dir": str(out_dir), "zip": str(zip_path) if make_zip else "", "files": exported}


def _validate_theme_payload(data: dict[str, Any]) -> None:
    colors = data.get("colors")
    if not isinstance(colors, dict):
        raise ValueError("theme_and_layouts.json missing 'colors' object")
    for k, v in colors.items():
        if str(k).startswith("_"):
            continue
        if not isinstance(v, str) or not HEX_COLOR_RX.match(v.strip()):
            raise ValueError(f"theme_and_layouts.json invalid hex color colors.{k}={v!r}")
    layouts = data.get("layouts")
    if not isinstance(layouts, dict):
        raise ValueError("theme_and_layouts.json missing 'layouts' object")
    for section, sec_obj in layouts.items():
        if str(section).startswith("_") or not isinstance(sec_obj, dict):
            continue
        for k, v in sec_obj.items():
            if not isinstance(v, (int, float)):
                continue
            if (k == "panel_w" or k.endswith("_panel_w")) and not (240 <= float(v) <= 720):
                raise ValueError(f"layouts.{section}.{k}={v} out of safe bounds [240..720]")
            elif k.endswith("_w") and not (24 <= float(v) <= 720):
                raise ValueError(f"layouts.{section}.{k}={v} out of safe bounds [24..720]")
            elif (k == "panel_h" or k.endswith("_panel_h")) and not (100 <= float(v) <= 480):
                raise ValueError(f"layouts.{section}.{k}={v} out of safe bounds [100..480]")
            elif k.endswith("_h") and not (10 <= float(v) <= 480):
                raise ValueError(f"layouts.{section}.{k}={v} out of safe bounds [10..480]")


def import_bundle(src_path: Path) -> dict[str, Any]:
    tmp_extract: Path | None = None
    src_dir = src_path
    if os.path.isfile(win_long_path(src_path)) and src_path.suffix.lower() == ".zip":
        tmp_extract = PACK_ROOT / ".tmp_cloud_ui_import"
        if os.path.isdir(win_long_path(tmp_extract)):
            shutil.rmtree(win_long_path(tmp_extract))
        ensure_dir(tmp_extract)
        with zipfile.ZipFile(win_long_path(src_path), "r") as zf:
            zf.extractall(win_long_path(tmp_extract))
        src_dir = tmp_extract

    try:
        if not os.path.isdir(win_long_path(src_dir)):
            raise FileNotFoundError(f"Import source directory not found: {src_dir}")

        updated: list[str] = []
        candidates = [(fname, UI_CONTENT_DIR / fname) for fname in UI_FILES] + [("zh_tw.json", LANG_FILE)]
        staged: list[tuple[Path, dict[str, Any]]] = []

        for fname, dst in candidates:
            cand = src_dir / fname
            if not os.path.isfile(win_long_path(cand)):
                continue
            raw_txt = read_utf8(cand)
            _check_no_control_chars(raw_txt, fname)
            new_data = json.loads(raw_txt)
            if not isinstance(new_data, dict):
                raise ValueError(f"{fname} must decode to a JSON object")

            if fname == "theme_and_layouts.json":
                _validate_theme_payload(new_data)
            elif os.path.isfile(win_long_path(dst)):
                old_data = read_json_utf8(dst)
                old_ph = _collect_placeholders(old_data)
                new_str = _flatten_strings(new_data)
                for key_path, expected_ph in old_ph.items():
                    if key_path in new_str:
                        actual_ph = set(PLACEHOLDER_RX.findall(new_str[key_path]))
                        missing = sorted(expected_ph - actual_ph)
                        if missing:
                            raise ValueError(f"{fname}:{key_path} missing placeholders {missing}")
            staged.append((dst, new_data))
            updated.append(fname)

        if not staged:
            raise ValueError(f"No recognized UI JSON files found in {src_dir}")

        for dst, payload in staged:
            write_json_utf8(dst, payload)

        return {"ok": True, "imported_files": updated}
    finally:
        if tmp_extract is not None and os.path.isdir(win_long_path(tmp_extract)):
            shutil.rmtree(win_long_path(tmp_extract), ignore_errors=True)


def main() -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Export or re-import decoupled Starfall UI/text/tutorial bundle")
    parser.add_argument("--export", nargs="?", const=str(DEFAULT_HANDOFF_DIR), help="Export cloud UI handoff bundle to directory")
    parser.add_argument("--import", dest="import_src", default="", help="Validate and import cloud-edited directory or .zip")
    parser.add_argument("--no-zip", action="store_true", help="Skip creating .zip archive on export")
    args = parser.parse_args()

    if args.import_src:
        res = import_bundle(Path(args.import_src))
        print(f"[OK] Imported cloud UI bundle: {res}")
        return 0

    out_dir = Path(args.export) if args.export else DEFAULT_HANDOFF_DIR
    res = export_bundle(out_dir, make_zip=not args.no_zip)
    print(f"[OK] Exported cloud UI handoff bundle -> {res['out_dir']} ({len(res['files'])} files, zip={res['zip']})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
