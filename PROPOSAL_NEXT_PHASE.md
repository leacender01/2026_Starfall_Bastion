# Starfall Bastion v0.33.0 階段成果報告與 v0.34.0 下階段提案

> 更新時間：2026-12-02｜建置版本：**`v0.33.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`129`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`（`sha1=7180be69b1813b8592536cc007d2672e2098d93e`）

---

## 一、v0.33.0 已實作項目與隔離伺服器實測數據

### 1. Proposal B：CelesTech 軌道衛星網 × AE2 量子彈藥補給網深度耦合
- **軌道礦運與遙測閉環**（[`starfall_mod_celestech_ae2.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_celestech_ae2.js)）：
  - 每次啟動軌道礦運升空均自動將 `1× celestech:telemetry_chip_1`（每第 2 次額外加碼 `1× celestech:rocket_part`）直接寫入 B1 AE2 倉儲網，供研發與高階升級使用。
  - 建置船塢與 AE2 Lv2+ 且倉儲備足 `>= 32` 礦錠時，每 `3600t` 自動觸發一次軌道出口。
  - **恆星軌道砲超載轟炸**：消耗 AE2 或隨身 `celestech:rocket_part` 時發射超載光束（爆破威力 `6.0`、範圍魔傷 `55.0`、冷卻減免 `40%` 至 `1440t`）。
- **AE2 量子彈藥網與前線空投補給**（[`starfall_mod_celestech_ae2.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_celestech_ae2.js) ＋ [`starfall_mod_turrets_bloodmoon.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_turrets_bloodmoon.js)）：
  - AE2 Lv2+ 且基地有電時，砲塔自動量子連動（`+1` 額外同時射擊目標、`1.25x` 傷害倍率）。
  - 基地核心 64m 內每 `120t` 依主武器口徑自動補齊虛擬彈藥至 `192` 發（Lv2 消耗 1 鐵錠，Lv3 免費）。
  - 新增 **`/bastion ae2 resupply`** 與戰術手機 `[MVP 戰報]` 頁「**AE2 量子補給**」按鈕，60s 冷卻隨時傳送 `+64` 虛擬彈藥、`2× armor_plate` 與 `4× cooked_beef`。

### 2. 戰術手機「標記設定」＋ 關閉 Xaero 死亡標記
- **新增客戶端偏好設定**（[`StarfallWaypointPrefs.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallWaypointPrefs.java) ＋ [`StarfallBastionControlScreen.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallBastionControlScreen.java) ＋ [`starfall_citadel_waypoint.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/client_scripts/starfall_citadel_waypoint.js)）：
  - 戰術手機新增第 3 分頁「**標記設定**」，支援 6 類標記分類獨立切換（基地／主堡、友軍哨站、敵營據點、礦脈節點、設施 POI、死亡標記）與顯示距離過濾（`200 / 400 / 600 / 1000 / 1600 / 全地圖`）。
  - 預設關閉死亡標記並自動掃描清除 Xaero 既有的死亡路徑點。

### 3. 戰術槍匠官 3 階專賣 × 防誤丟槍 × 禁怪偷槍
- **戰術槍匠官（Gunsmith Lv1–Lv3）與軍需官分工**（[`starfall_mod_shops.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_shops.js) ＋ [`StarfallStructurizeBridge.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallStructurizeBridge.java)）：
  - 東北區域設置 Lv1–Lv3 **戰術槍匠官**，右鍵直開 `gs_guns`（槍械）、`gs_sights`（倍鏡與戰術配件）、`gs_sell`（60% 回收賣槍）。
  - **軍需官 `qm_defense`** 移除槍枝，改售 `superbwarfare:armor_plate ×4`（對齊自動補給消耗）、梯子 ×16、沙包 ×16 與防禦設施。
- **防誤丟與防怪偷槍**（[`StarfallVirtualAmmo.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallVirtualAmmo.java) ＋ [`improvedmobs/common.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/improvedmobs/common.toml)）：
  - 按 `Q` 丟棄槍械會自動取消並退回玩家背包，引導至槍匠官回收頁販售。
  - ImprovedMobs 黑名單全面禁止 `STEAL` 與 `tacz / superbwarfare / celestech / ae2`，且敵對生物生成時強制 `setCanPickUpLoot(false)`。

### 4. AI 尋路卡頓修復與跨區敵營推線
- **護衛隊跟隨／前哨命令修復**（[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)）：修正 `% 40 === 0` 死碼與錯誤 `JSON.parse(sb_wf_coords_json)`，改用 `_sb_buildWarfrontOutpostList` 與 `_sb_getPlayerHiredGuards`，落後超過 `28m` 或落水時自動傳送／引導至主人或最前線友好前哨。
- **落水脫困與跨區反推**（[`starfall_mod_warfront.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_warfront.js)）：水滯留救援門檻降至 `40t` 並新增交戰期間落水陸化脫困；玩家距離前哨 `>265m` 時每 `200t` 推進遠端敵營奪回值 `sb_wf_ecap_fp_<idx>`（50% 預警、100% 反奪並延後至靠近時實體化）。

---

## 二、驗證狀態（已略過 4090 視覺 QA；Live `D:\server` `PID 33392` 全程未受干擾）

- `build_sidecar` (`22` java / `54` class, `sha1=7180be69b1813b8592536cc007d2672e2098d93e`)、`build_pack` (`overrides=522`)、`gen_symbol_map` (`79` lines)、`ci_check` (`ast_checked=9, mods=129, soft_locks=0`)、`economy_sim` (`soft_locks=0`)、`run_e2e.py --mode static` (`16 files, errors=0`) 全數 `PASS`。
- 隔離伺服器 E2E（`--no-real-client --baseline-policy warn`）：
  - `Tier 1`：**`48 PASS / 0 FAIL_REGRESSION`**（含 `T1-B5` `v32_pf=True`、`v33_pf=True`、`exp.bonusChipAe2Inserted=True`、`improvedmobs` `"STEAL"` 配置驗證）
  - `Tier 2`：**`48 PASS / 0 FAIL_REGRESSION`**
  - `Tier 3`：**`7 PASS / 0 FAIL_REGRESSION`**
  - `Tier 4`：**`S1 / S3 / S4 PASS`**（僅 `S2` 需實機、`S5` 4090 視覺掃描依設定略過）

---

## 三、v0.34.0 下階段提案方向

### A. CelesTech 介面設計語言統一（戰術手機 ＋ 商店 ＋ HUD 全面升級）
- 參照 CelesTech 原版工業冷鋼藍圖／終端機視覺語彙（低飽和鋼青邊框、掃描線格點、電量/訊號狀態指示條），先以 4090 實機擷取 CelesTech 原始 GUI 畫面分析細節，再統一設計 `StarfallBastionControlScreen`、`StarfallRadialScreen`、`StarfallShopScreen` 與右上戰術 HUD。

### B. 賽後無盡屍潮挑戰模式（Endless Siege Mode）
- 擊破敵方主堡勝利後除 `/bastion campaign reset` 外，提供 `/bastion endless` 接關模式：保留既建基地、AE2、CelesTech 科技與載具，挑戰逐日升溫的無盡血月波次與 MVP 排行。
