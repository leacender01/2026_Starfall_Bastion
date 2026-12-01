# AGENTS.md — 雲端／手機 Antigravity Remote 協作規範

> 本文件專供 **Antigravity Remote（手機／雲端 Agent）** 讀取。當你在無 Prism GUI 與無本機 RTX 4090 的純 Linux 環境協助使用者修改本模組包時，請嚴格遵守下列規則。

---

## 一、單一真實來源 (SSOT) 與可編輯範圍

- **唯一可編輯區**：`01_blueprint/`（包含 `mod_list.json`、`extras_list.json`、`ores.json`、`structures.json`、`recipes_override.json`、`keybinds.json`、`chapters/*.json`、`manual_overrides/**`）與 `00_pack_charter.json`。
- **嚴禁直接手改 `03_instance/`**：該目錄由 `tools/build_pack.py` 編譯產出且不入 Git。
- **修改前強制核對真實 ID / 鍵名**：
  - 所有物品、方塊、標籤、生態域、結構 ID 與 KubeJS 函式符號，**必須**先搜尋 `02_truth_dump/SYMBOL_MAP.md` 與 `01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js` 核對實際名稱，禁止憑記憶猜測。
  - 若需要為既有物品調整材質或配方，先用搜尋指令確認現存條目。
- **語言與用語紅線**：
  - 玩家可見文字（KubeJS、任務、Tooltip、商店名稱）一律使用**台灣繁體中文**（例如使用 **「地獄合金」**，禁止使用簡轉繁字眼「下界合金」）。
  - 禁止引入魔法系統、Create（機械動力）或任何違反 `00_pack_charter.json` `design_redlines` 之模組。

---

## 二、雲端驗證閘門（每次修改後必跑）

在推送或打 Tag 前，於倉庫根目錄執行以下驗證（僅需 Python 3.12 + Node 20）：

```bash
python3 tools/ci_check.py
python3 tools/export_github_release.py --tag ci-check --out /tmp/dist_ci --packwiz-out /tmp/packwiz_ci --dry-run
```

上述命令會自動驗證：
1. `01_blueprint/` 內所有物品 ID 存在於 `02_truth_dump/SYMBOL_MAP.md`（Guardrail #5）。
2. `build_pack.py` 編譯與 Node.js JS 語法檢查、JSON 合法性、FTB Quests SNBT 括號檢查（Guardrail #6）。
3. `economy_sim.py` 確認 `loops=0`、`soft_locks=0`。
4. 所有 `.js` / `.json` / `.snbt` / `.py` / `.ps1` 檔不含非法控制字元（`< 32` 且非 `\n\r\t`）。
5. 跨平台差分包與 `packwiz` 產生器可正常打包且不損毀。

---

## 三、如何應對「手機遠端發版」請求

當使用者在手機端告訴你「改完就幫我發新版」時：
1. 更新 `00_pack_charter.json` 的 `"version"`（例如 `"0.8.1"`）。
2. 跑過上述兩條雲端驗證指令並確認全部 `PASS`。
3. 提交並建立新版 Tag 推送：
   ```bash
   git add -A
   git commit -m "release: v0.8.1 <修改摘要>"
   git tag v0.8.1
   git push origin main --follow-tags
   ```
4. 提醒使用者：GitHub Actions（`release-pack.yml`）將於約 30–60 秒內自動更新 **GitHub Releases** 與 **GitHub Pages (`packwiz`)**，所有玩家下次啟動遊戲即可自動收到新版。

---

## 四、絕對禁止事項

- 嚴禁將任何第三方 `.jar`（從 Modrinth / CurseForge 下載的模組）、`world/`、`saves/`、`.env` 或 API 金鑰提交進 Git。
- 嚴禁修改 `tools/` 內的 Windows 長路徑保護 (`win_long_path`) 或跨平台路徑解析邏輯，以免破壞本機與雲端雙向相容性。
- 若任務需要啟動 Minecraft 客戶端實機截圖或本機 RTX 4090 VLM 審圖，誠實告知使用者目前處於雲端無頭環境，已完成 `ci_check.py` 與打包驗證，實機視覺審查可回到桌面端進行。
