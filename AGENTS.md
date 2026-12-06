# AGENTS.md — 開發協作規範（本機 Agent 與手機／雲端 Agent 共用）

> **Starfall Bastion 正式版 (`v1.0.0`) 架構規範**：已移除 `Structurize`、`Building Gadgets`、`Tempad`、`BlockUI`、`Domum Ornamentum` 與定翼噴射機；改用原生 NeoForge GUI、重型工兵貨箱與工兵工具、3 資源經濟（戰術信用幣／精煉合金／科技核心）、180m 動態戰線走廊、礦區支路與護送車隊。仍須遵守 `00_pack_charter.json` `design_redlines`、模組化目錄規範與 E2E／覆蓋率閘門；Bug 修復與平衡調整亦持續參考玩家回報（`/bastion bug`、`/bastion idea`）與實測。

---

## 一、可編輯範圍與單一真實來源

- **可編輯**：`01_blueprint/`（`mod_list.json`、`chapters/*.json`、`manual_overrides/**` 等）、`00_pack_charter.json`、`tools/`、`tests_e2e/`、文件。
- **不可手改**：`03_instance/`（由 `tools/build_pack.py` 產生，不入 Git）、`02_truth_dump/`（由 `tools/truth_dump.py` 產生）。
- **伺服器腳本結構**（`01_blueprint/manual_overrides/kubejs/server_scripts/`）：
  - `starfall_bastion_core.js`：核心狀態、所有 `/bastion` 指令樹、主 tick 迴圈、`_SB_HOOKS` 與 `_SB_TERMINAL_HANDLERS` 分發匯流排。
  - `starfall_mod_*.js`：基地、戰線（含 `mine_<id>` 礦區支路）、主堡、商店、礦機、天氣等大系統。
  - `starfall_sys_*.js`：六個功能模組（基地防禦、工業物流、戰術行動、面板與 UX、戰線遠征、實測修正）。**修改請直接改這些檔案，不要再新增 `starfall_mod_v0xx_*.js` 這種一版一支的檔案。**
- **Java 側載模組**（`01_blueprint/sidecars/starfall_structurize_bridge/`）：純 NeoForge 原生預製建廠、CBC 砲塔橋接、原生 GUI 終端網路（`v6` 封包）與熱路徑，不依賴任何已移除之藍圖或傳送模組。
- **修改前先核對真實名稱**：物品／方塊／標籤 ID 查 `02_truth_dump/SYMBOL_MAP.md`；函式、`sb_*` 狀態鍵、指令查 `SYMBOL_MAP.md`。禁止憑記憶猜。
- **玩家可見文字一律台灣繁體中文**（例如「地獄合金」而非「下界合金」）；禁止魔法與違反 `00_pack_charter.json` `design_redlines` 的內容（Create 僅允許系統端自動生成並驅動 Create Big Cannons 現代軍工多方塊砲塔與裝飾視覺機構；嚴禁玩家取得、合成、放置、拆解或手動操作任何 Create／CBC 物品與方塊，亦嚴禁定翼噴射機）。

---

## 二、日常開發流程（修一個 Bug）

1. 重現問題，找出原因（必要時先寫一條會失敗的探針或測試）。
2. 修改程式。
3. 跑閘門：
   ```bash
   python tools/ci_check.py                    # AST、控制字元、lint、經濟模擬、覆蓋率閘門
   python tests_e2e/run_e2e.py --mode fast --probes state,verify_<模組>
   ```
   `--mode fast` 會沿用常駐測試服並熱重載腳本，日常改動用這個就好。
4. **每個修好的 Bug 都要留下一條回歸檢查**：加進對應模組的驗證（`tests_e2e/probes/server_probe.js` 中 `_E2E_DOMAIN_CHECKS` 所列的檢查），讓全套 E2E 之後都會跑到。
5. 提交到 `main`（或功能分支），在 `CHANGELOG.md` 最上方未發布的版本段落加一行。

> 新增或改名 `starfall_sys_*.js` 模組時，必須在 `_E2E_DOMAIN_CHECKS` 加上 `verify_<模組>`，並在 `tests_e2e/suites/tier1_features.py` 的 Area K 呼叫它；否則 `ci_check.py` 的覆蓋率閘門會擋下。

---

## 三、發版

- **版號**：修補版（`0.75.x`）用於修 Bug 與平衡調整，中版（`0.76.0`+）用於新玩法系統或大型建築擴充，只從 `main` 發版。
- **流程**：在 `main` 上更新 `00_pack_charter.json` 的 `version` 並提交，然後：
  ```bash
  python tools/release.py --tag v0.75.3 --dry-run   # 先檢查前置條件與靜態閘門
  python tools/release.py --tag v0.75.3             # 全套 E2E + 4090 視覺驗收 → 附註標籤 → 推送 → 確認 6 項 Release 資產
  ```
  `release.py` 只在 `FAIL_REGRESSION=0`、`FAIL_HARNESS=0`、視覺驗收通過、熱更新情境（`tests_e2e/scenario_hot_update.py`）通過時才會推送，最後印出本版對正式服是「熱更新」或「冷更新」。
- **熱／冷更新（v0.75 起）**：分類規則在 `tools/update_classes.json`（優先序：`ignore > client > cold > hot`，未列出的路徑一律視為冷更新）。
  - 熱：`kubejs/server_scripts/*`、`kubejs/data/*`（排除 `worldgen/*`）、`config/[!/]*-server.toml`、`config/enhancedai/server.toml`、`defaultconfigs/*`、`tools/update_server.ps1`。
  - 冷：模組／側載 jar、`startup_scripts`、`kubejs/data/*/worldgen/*`、`datapacks/*`（地形生成需重啟）、`config/ftbquests/*`、非純客戶／非伺服器設定檔、`tacz/*`、NeoForge 版本。
  - 用戶端／忽略：純用戶端設定與資源歸 `client`、`roadweaver/structure_cache_*.json` 等測試快取與備份歸 `ignore`（皆不計入伺服器冷指紋）。
  - 判定方式：新版 manifest 的 `server_cold_fingerprint` 與正式服 `config/starfall_build_meta.json` 相同 → 熱更新。
  - > **更新與發版條件（統一規範）**：正式服每 5 分鐘檢查一次 GitHub。
    > - **熱更新**：不用詢問直接更新（公告 30 秒後自動 `/reload`、不重啟；夜襲中延到白天；載入出錯自動還原並改走冷更新）。
    > - **冷更新**：線上 **0 位玩家在線（或已離線）**時直接執行不用詢問（**一律保留存檔**，`v0.75.1+` 自動於 3 秒後存檔重開套用）；**有玩家在線**時必須詢問使用者或由線上玩家投票 `/bastion update confirm` 決定。
    > - **刷新地圖**：僅在使用者明確提出刷新／重洗地圖時才重開 `world/`（先備份至 `_world_backups/`）。
    > - 發版依上述條件執行：純熱更新或空服保留存檔冷更新可直接發；影響在線玩家的冷更新或重洗地圖先問使用者或交由玩家投票。
- **手機／雲端 Agent**（沒有 Prism 與 RTX 4090）：只能跑 `ci_check.py` 與
  `python tools/export_github_release.py --tag ci-check --out /tmp/dist_ci --packwiz-out /tmp/packwiz_ci --dry-run`，
  不能執行全套 E2E，因此**不要自行打標籤發版**；提交後請使用者回到桌機執行 `tools/release.py`。

---

## 四、正式服 `D:\server`（熱／冷更新與地圖紅線）

- **熱更新／無人自動冷更新（保留存檔）**：熱更新不用問直接套用；當正式服需要冷更新且線上無任何玩家（或 `D:\server` 本身已離線未監聽 `25565`）時，直接執行冷更新不用詢問（`v0.75.1+` 遊戲內透過 `_sb_shouldAutoColdUpdateEmpty` 自動 3 秒存檔重開套用，若玩家倒數期間進服會自動中止改為投票；離線時直接執行 `tools\deploy_live_server.ps1 -Confirm -Start`）。
- **有玩家在線冷更新**：必須詢問使用者或交由線上玩家投票 `/bastion update confirm`。
- **地圖刷新／重洗／遷建紅線**：**嚴禁自動清空或重洗地圖！** 僅在使用者明確提出刷新地圖時，才使用 `-WipeWorld`、`/bastion update confirm_wipe`（需 OP 權限 level 2）或 `/bastion relocate`（舊世界一律先備份至 `D:\server\_world_backups\`）。
- **程序安全**：禁止強行結束或砍殺運行中的 `D:\server` Java 程序（僅能透過遊戲內 `/stop`、`/bastion update now` 或自動存檔關服）。
- 手動部署指令（預設一律保留 `world/`）：
  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\deploy_live_server.ps1 -Confirm            # 保留世界
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\deploy_live_server.ps1 -Confirm -WipeWorld # 重置世界（僅在使用者明確提出刷新地圖時使用；舊世界先移到 _world_backups）
  ```
  腳本在 Port 25565 仍在監聽時會拒絕執行（請先在遊戲內 `/stop`），且從不結束任何程序。加 `-Start` 會順便開服；由 Agent 執行時必須以常駐（daemon）方式啟動，否則指令結束時伺服器會被一併關閉。
- 所有測試只在 `tests_e2e/_tmp_server*`、`_tmp_fast_server`、`_tmp_hot_server`（Port 25577／25578／25579）執行，並在前後比對 `D:\server` 檔案雜湊。
- 熱更新備份在正式服的 `_hot_backups/`（保留最近 5 份）；`hot_blocked_<版號>` 表示該版熱更新失敗過，會改走冷更新。

---

## 五、絕對禁止

- 提交第三方 `.jar`、`world/`、`saves/`、`.env` 或 API 金鑰。
- 移除 `tools/` 內的 Windows 長路徑保護（`win_long_path`）或跨平台路徑處理。
- 在雲端無頭環境宣稱已完成實機或視覺驗收。
