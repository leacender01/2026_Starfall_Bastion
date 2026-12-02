# Starfall Bastion v0.31.0 驗收報告與 v0.32.0 下階段提案

> 更新時間：2026-12-02｜建置版本：**`v0.31.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`128`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`（`20` Java / `49` Class，`sha1=0b97e93177f02baa03dbeb8adce7d7579f881105`）

---

## 一、v0.31.0 已完成項目與歷史新高實測數據

### 1. CelesTech 太空船塢＆軌道礦運合約（`starfall_mod_celestech_ae2.js`＋`starfall_mod_shops.js`）
- 新增 `ct_rocket_shipyard` 核心擴建解鎖（於核心西南平台架設 `celestech:rocket_shipyard`＋`cargo_bay_module`＋`surveillance_radar`）。
- 支援 `/bastion orbital_export` 及手機端一鍵發射：自動掃描 B1 AE2 ME 倉庫（與背包備援）中滿 `32` 個之盈餘礦物發射升空，每次入帳 `+120 銅`（AE2 Tier 3 加成為 **`+180 銅`**），偶數次額外獲贈 `celestech:rocket_part`（`T1-B5` 實測 `exported=32, rewardCopper=180, totalExports=1` 通過）。

### 2. 點子 M：星殞戰術空投補給艙（`starfall_mod_celestech_ae2.js`＋`/bastion drop_crate`）
- 白晝於基地外圍 `45–75m` 乾燥地表自動墜落附帶 `celestech:star_radar` 信標之空投補給艙（玩家靠近 `3.5m` 內自動回收），頒發 `+60 銅幣`、虛擬 `9mm +96`、`防彈板 ×2` 與 `鐵錠 ×8`（有 AE2 則直入 B1 倉儲）（`T1-B5` 實測 `claimCount=1, activeAfter=false` 通過）。

### 3. 點子 P：黎明／戰役 MVP 遙測看板＆戰術手機 2.0 雙分頁（`StarfallHoloNetwork.java`＋`StarfallBastionControlScreen.java`）
- 後端即時記錄擊殺（`sb_mvp_kills_json`）、無人機搶修（`sb_mvp_repairs_json`）與據點／空投奪取（`sb_mvp_captures_json`），新增 `/bastion mvp` 與擴充 `SyncTelemetryPayload` 至 34 欄位。
- 戰術手機 2.0 標題列右側新增 **`[戰術控制]` / `[MVP 戰報]`** 雙分頁：第二頁即時展示全隊 MVP 排行、砲塔擊殺、太空船塢發射與活躍空投座標按鈕。

### 4. `T3-P7 / T3-P9 / T3-P10` 測試隔離加固 ＋ 完整 E2E 創下 `123 / 124 PASS`
- `--mode full --baseline-policy fail` 實測：**`123 / 124 PASS`**、**`FAIL_REGRESSION = 0`**、**`FAIL_HARNESS = 0`**、`d_server_ok = True`！
- **`T1`–`T4` 自有系統全數過關**：`T3` **`12 / 12 PASS`**、`S1–S5` 全 **`PASS`**、4090 Visual QA **`15 / 15 PASS`**（`shots_ok=True, log_clean=True, gl_65539=0, missing_assets=0`）。
- 唯一非 PASS 項目為 `T1-F6`（`FAIL_BASELINE_V0220`：既有第三方模組專用服啟動 `RuntimeDistCleaner` 日誌 `30` 筆）。

---

## 二、v0.32.0 下階段提案方向

### A. 實機雙分頁與終局體驗擴充
- 為戰術手機 2.0 `[MVP 戰報]` 分頁納入 E2E 截圖審查（加拍切換分頁畫面驗證），並在每日黎明自動廣播昨夜 MVP 頭號功臣與守夜收益總結。

### B. CelesTech 星際科研高階武裝串接
- 善用軌道礦運累積的 `celestech:rocket_part` 與 `telemetry_chip_1`，開放 CS 商店或 B1 合成換取進階戰術裝備（例如 `hyperadvanced_neural_visor` 折扣組裝或支援火箭軌道空投火力）。

### C. 點子 O：末世環境與槍戰音效強化模組（事前報備・尚未下載）
- 若您確定想強化臨場音效，可評估納入 `Sound Physics Remastered`（建築／地堡真實槍聲迴響與隔牆衰減，約 ~160 KB）與 `AmbientSounds 6`＋`CreativeCore`（荒野風聲／霧夜氛圍，合計約 ~3–4 MB）；下載前須經您明確同意。
