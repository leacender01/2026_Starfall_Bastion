# Starfall Bastion v0.35.0 階段成果報告與 v0.36.0 下階段提案

> 更新時間：2026-12-02｜建置版本：**`v0.35.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`129`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 一、v0.35.0 已實作項目（提案 D + E + F + G）

### 1. 提案 D｜CelesTech 軌道主軸 × AE2 自動後勤產線
- **CelesTech 軌道空降倉**（[`starfall_mod_v035_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v035_systems.js) ＋ [`StarfallBastionControlScreen.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallBastionControlScreen.java)）：解鎖太空船塢後，可消耗 `celestech:telemetry_chip_1 ×1` 或 40 銅於戰術手機 [MVP 戰報]／`/bastion drop_pod [here|outpost]` 召喚軌道空降倉，落地震波傷敵並部署 2 名戰術護衛＋防彈板×2＋急救包＋48 發虛擬彈藥。
- **AE2 自動後勤合成産線**（`/bastion ae2 fab` 與背景週期自動合成）：當 `B1 AE2` 在線供電時，自動以盈餘鐵錠／煤／銅合成並補滿庫存：`superbwarfare:armor_plate`（上限 32）、`oritech:basic_battery`（上限 16）、`superbwarfare:medical_kit`（Lv2+, 上限 16）。

### 2. 提案 E｜哨站 3 種戰術專精架構 ＋ 未來廢土建築翻新
- **前哨建築升級**（[`starfall_mod_warfront.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_warfront.js)）：前哨結構加入 Oritech 機械框架角柱、碳纖斜板頂冠與鋼鐵核心底座，強化未來軍工辨識度。
- **右鍵我方前哨綠寶石核心／`/bastion outpost spec`**（[`starfall_mod_shops.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_shops.js) ＋ [`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)）：可花費 40 銅選擇改裝：
  - **`bunker`（火力掩體哨站）**：架設碳纖／鋼鐵碉堡、外圍鐵刺與自帶無限彈供電的 `tacz_turrets` 自動砲塔（自動入隊防禦）。
  - **`medbay`（野戰機庫／醫護站）**：架設 `mffs:projector` 防護頂棚，站內自動提供回復 I、補充缺額防彈板與修補／充能附近 Superb Warfare 裝甲載具。
  - **`ae2_hub`（AE2／Tempad 前進補網點）**：架設 `ae2:controller`＋合成終端＋`tempad:timedoor_projector`，定時補充前線玩家虛擬彈藥並同步於 Xaero 地圖加註 `[火力]`／`[醫護]`／`[AE2]` 標記。

### 3. 提案 F｜Superb Warfare 載具整補 × T3+ 反裝甲兵 × Ballistix 預警飛彈攔截
- **載具野戰快速整補**：新增 `/bastion vehicle rearm`（20 銅）立即修補並充滿附近 14m 內所有 Superb Warfare 載具。
- **T3+ 反裝甲火箭兵**：Tier 3+ 前哨反擊與護衛反推小隊加入手持 `superbwarfare:rpg` 的「`[反裝甲火箭兵]`」。
- **Ballistix 夜間戰術導彈攻防**（Day 6+ 夜間／`/bastion missile_test`）：發射前發出 10 秒防空警鈴與空中火焰軌跡；若電網在線且具 `MFFS` 護盾／砲塔網路 Lv2+／`ballistix:ciwsturret`，將於半空煙火攔截擊落，否則對目標外圍城門造成攻城損傷。

### 4. 提案 G｜氣象×電力應變策略 ＋ 殘敵清理／高光雷達
- **離子風暴降載＋備用電池穩壓**：無氣象護盾遇到 `thunder_strike` 時，砲塔網供電降至 25%；透過戰術手機「備用電池穩壓」或 `/bastion power battery` 消耗 `oritech:basic_battery`／`celestech:battery_cell_1`／15 銅啟用 120 秒滿額穩壓。
- **酸雨腐蝕外牆＋氣象護盾反制**：無護盾遇到 `acid_storm` 會緩慢腐蝕外圍城門血量（下限保留 20% 避免偷家毀基地）。
- **殘敵高光與清場**：夜襲尾聲自動將地底／遠離防線的卡死散怪重定位至外圍攻擊圈，餘敵 `<= 6` 隻時全面套用高光與方位距離提示，徹底消除找不到怪卻一直聽到僵屍吼的問題。

---

## 二、v0.36.0 下階段提案方向

### A. CelesTech 介面設計語言統一（含 RTX 4090 實機視覺總檢）
- 啟動本機 RTX 4090 (`qwen2.5vl:7b`) 對實機遊戲畫面進行多場景截圖審查，依 CelesTech 原始機器 GUI 統一戰術手機、砲塔與前哨專精商店視覺質感，並實機檢查隧道道路與新型前哨建築是否無破圖／卡牆。

### B. 通關後無盡血月突圍模式（`/bastion endless`）
- 擊破敵方主堡勝利後除重置外，提供保留現有 Lv5 要塞、專精前哨、滿改砲塔與戰鬥義體的無盡守城模式與全隊 MVP 紀錄排行。

### C. 新載具／軌道科技延伸模組或實機武器系統平衡微調
- 依實測手感檢視反裝甲敵兵、載具耐打度與軌道空降冷卻節奏，並評估是否引入或替換更貼合「現代→未來末世」風格的擴充配件。
