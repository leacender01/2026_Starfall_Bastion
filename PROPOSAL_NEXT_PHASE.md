# Starfall Bastion v0.34.1 階段成果報告與 v0.35.0 下階段提案

> 更新時間：2026-12-02｜建置版本：**`v0.34.1`**（v0.34.0 緊急穩定性修補｜MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`129`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

### v0.34.1 緊急穩定性修補（提案 C 先行實作）
- **根除 Watchdog 60 秒卡死崩潰**：修正 `starfall_mod_warfront.js` 戰線士兵落水救援與脫困邏輯誤讀 `_prof.y`（實為 `groundY`）產生 `NaN` 座標、連帶觸發 `AbstractRecruitEntity` → `LookAtPlayerGoal` → `improvedmobs$onHasLoS` → `BlockGetter.clip` 無限 `-Z` 區塊生成的致命死鎖；同步修正 `_sb_wfSegmentCache.waypointsByLane` 欄位名，並於 `_sb_sampleTerrainProfile` 補齊 `.y` 別名與 `_sb_safeSetEntityPos()` 有限座標檢查。
- **Java 底層非有限座標防護**：於 `StarfallStructurizeBridge.onEntityTickPre`（`EntityTickEvent.Pre`, `EventPriority.HIGHEST`）攔截任何非有限（`NaN`/`Infinity`）座標實體，即時取消當幀 Tick 並清除或傳回出生點。
- **清理 LootJS 棄用警告**：將 `starfall_loot_rules.js` 由 `addTypeModifier(LootType.CHEST)` 升級為 `addTableModifier(LootType.CHEST)`。

---

## 一、v0.34.0 已實作項目與隔離伺服器實測數據

### 1. 移除重疊舊小地圖 ＋ 拔除傳統交易窗 ＋ HUD 視覺重排
- **停用 FTB Chunks 小地圖與死亡標記**（[`ftbchunks-client.snbt`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/ftbchunks-client.snbt) ＋ [`starfall_clean_keybinds.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/client_scripts/starfall_clean_keybinds.js)）：保留 Xaero 小地圖與 v0.33.0「標記設定」過濾 UI，停用 FTB Chunks 小地圖、路徑點與相關快捷鍵。
- **完全移除傳統交易窗**（[`StarfallBuyShopScreen.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallBuyShopScreen.java) ＋ [`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)）：刪除右下角「傳統交易窗」按鈕，`/bastion shop_legacy` 直接轉向新版星殞購買面板。
- **HUD 重新定位**：
  - **戰報跑馬燈**（[`StarfallTickerClient.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallTickerClient.java)）：移至上方中置、緊貼 Boss 血條正下方。
  - **個人／團隊金錢框**（[`StarfallHudClient.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallHudClient.java)）：由左下角移至右下角「插板＋彈藥」顯示正上方（`screenH - boxH - 46`）。

### 2. 修正哨站間道路「雲霄飛車」暴衝坡度 ＋ 倒地禁止佔領哨站
- **雙端點高度錨點與山岳隧道**（[`starfall_mod_warfront.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_warfront.js)）：路段高度限制在起訖點最高高度 `+5` 格內；遇高山直接開挖 5 格淨空隧道並加裝深板岩頂板與海晶燈照明，遇水域平滑降回水面 `+2` 格。
- **倒地不計佔領與修補**（[`starfall_mod_warfront.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_warfront.js)）：`_sb_tickOutpostCapture` 納入 `PlayerReviveServer.isBleeding(_pl)` 檢查，瀕死倒地期間不計入我方佔領人數與修復觸發。

### 3. 全寶箱清除槍彈 ＋ 專屬空砲塔右鍵升級介面（無限彈藥＋供電驅動）
- **世界與 POI 寶箱淨空槍械彈藥**（`data/starfall_bastion/loot_table/chests/*.json` ＋ [`starfall_loot_rules.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_loot_rules.js)）：清光 9 張自訂戰利品表之 TaCZ / SuperbWarfare 槍彈（改補銅鐵幣、插板與合金），並於 `LootJS` 停用 `tacz:loot_table_injector` 及全局過濾寶箱槍彈，回歸槍匠／軍需商店系統。
- **空砲塔放置＋右鍵 Starfall 砲塔介面＋供電／無限彈**（[`tacz_turrets-server.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/tacz_turrets-server.toml) ＋ [`StarfallStructurizeBridge.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallStructurizeBridge.java) ＋ [`starfall_mod_shops.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_shops.js) ＋ [`starfall_mod_turrets_bloodmoon.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_turrets_bloodmoon.js)）：
  - 放下即為**空砲塔且啟用無限彈藥**（破壞與回收均先卸槍防刷），右鍵直接開啟 3 分頁面板（**砲塔選槍 / 火力強化 / 火控維護**）。
  - 依砲塔座架（Scrap / Modern / Industrial / Tactical）與基地等級解鎖可用槍種，並可獨立升級 **傷害(+20%/階)、精準校準、高速伺服瞄速、射速超頻** 與現場底座升階。
  - 設定 `requirePower = true`，基地供電正常時自動無線充能；無電廠或停電時自動斷電停機。

### 4. 槍械火力強化 × 血量上限 × CelesTech 戰鬥義體加乘
- **醫官 / 科技商新增「義體強化」分頁**（[`starfall_mod_shops.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_shops.js) ＋ [`StarfallStructurizeBridge.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallStructurizeBridge.java)）：
  - 全數以永久跨重生加乘運作：`義體槍械火力 (Lv1–5, +12%/階)`、`強化心臟 (Lv1–5, +4 HP/階)`、`皮下裝甲 (Lv1–3, -8%傷/階)`、`伺服腿部 (Lv1–3, +6%移速/階)`、`神經瞄準 (Lv1–3, +10%暴擊率/階)`、`奈米吸血 (Lv1–3, 擊中回血)`。

---

## 二、建置與隔離 E2E 實測結果（已略過 4090 視覺 QA；Live `PID 51448` 全程未受影響）

- `build_sidecar.py` (`sha1=d0228221edb4bbc17d93da6ebec3d9a4badeee54`)、`build_pack.py` (`overrides=524`)、`gen_symbol_map.py` ([`SYMBOL_MAP.md`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/SYMBOL_MAP.md))、`ci_check.py` (`ast_checked=9, mods=129, soft_locks=0`)、`economy_sim.py` (`soft_locks=0`) 全數 `PASS`。
- 四層隔離伺服器 E2E（`--no-real-client --baseline-policy warn`）：
  - `Tier 1`：**`48 PASS / 0 FAIL_REGRESSION`**（`T1-B5` 含 `v34_pf=True`：`turEmptyOk`, `turInfOk`, `turGunMounted (tacz:glock_17)`, `turStatsOk`, `turPowered`, `turPickupOk`, `impOk`, `hpDelta=4`, `loot_clean=True`）
  - `Tier 2`：**`48 PASS / 0 FAIL_REGRESSION`**
  - `Tier 3`：**`7 PASS / 0 FAIL_REGRESSION`**
  - `Tier 4`：**`S1 / S3 (max_disp=9.25) / S4 PASS`**（`S2` 需實機、`S5` 4090 掃描依約略過）

---

## 三、v0.35.0 下階段提案方向

### A. CelesTech 介面設計語言統一（含戰術手機／砲塔面板／HUD 圖標化與 4090 實機視覺 QA）
- 啟動 4090 VLM 實機截圖掃描，一次檢視 `v0.33.0`＋`v0.34.0` 的實際排版與 CelesTech 原始機器 GUI，將戰術手機、砲塔面板與右上狀態欄全面統一為同一套 CelesTech 冷鋼工程介面。

### B. 賽後無盡屍潮挑戰模式（Endless Siege Mode）
- 擊破敵方主堡勝利後除 `/bastion campaign reset` 外，提供 `/bastion endless` 無盡模式：保留既建基地、滿級砲塔網、AE2 儲網與義體強化，挑戰無限階梯升溫的血月波次與 MVP 排行榜紀錄。
