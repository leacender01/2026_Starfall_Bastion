# Starfall Bastion v0.37.0 階段成果報告與 v0.38.0 下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.37.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`129`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 一、v0.37.0 已實作項目（伺服器順暢度與零延遲操作優化）

### 1. 商店開窗／買槍／升級即時回應優化
- **SNBT 範本快取＋單次背包快照**（[`starfall_mod_shops.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_shops.js)）：
  - 新增 `_SB_SNBT_OFFER_CACHE` 與 `_sb_parseCachedRecipeTemplate`，每項商品 SNBT 只解析一次並永久快取；打開商店或連續點擊購買時，不再重複呼叫 `TagParser.parseTag`、`ItemStack.parseOptional` 與 `Java.loadClass`。
  - 新增 `_sb_buildShopInvSnap`，單趟掃描玩家背包計算所有品項可容納與材料數量；修復 `_sb_buyShopOffer` 動態升級分流（補齊 `outpost_spec:` 與 `vehicle_rearm`）並移除購買後重複的金幣吸收與重解析。
- **客戶端 60ms 連點防抖與即時音效回饋**（[`StarfallBuyShopScreen.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallBuyShopScreen.java)）：避免連點買彈藥／裝備送出多餘封包佇列，點擊當下即播放清脆音效。

### 2. KubeJS Tick 相位錯峰與計分板差量更新
- **打散 `ServerEvents.tick` 峰值塞車**（[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js) ＋ [`starfall_mod_v035_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v035_systems.js)）：
  - 原先全集中於 `% 20 === 0` 與 `% 40 === 0` 的 BossBar、礦機、HUD、哨站專精、反裝甲偵測、AE2 自動產線、殘敵雷達與氣象策略，全部打散錯峰至 `% 20 ∈ {2,6,10,14}` 與 `% 40 ∈ {0,4,8,12,16,20,24,28,32,36}`（同時對齊模組內部的 `%40`/`%200`/`%1200` 基準刻）。
  - `_sb_updateRightHud` 改為靜態狀態 vs 夜間倒數雙層差量更新，夜間倒數每秒只更新 `sb_cd` 一行；ActionBar 改用玩家直傳 `displayClientMessage(..., true)` 取代 `/title @a actionbar`。
  - 全域 `_sb_cls` / `_sb_v35Cls` Java 類別快取取代熱迴圈內重複 `Java.loadClass`。

### 3. Java Sidecar 與 Superb Warfare 網路負載減半
- **虛擬經濟／彈藥節流**（[`StarfallVirtualEconomy.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallVirtualEconomy.java) ＋ [`StarfallVirtualAmmo.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallVirtualAmmo.java)）：背景自動吸幣從每 2 tick 降為每 6 tick（購買仍即時觸發）；虛擬彈藥每 5 tick 僅同步主／副手持槍，每 10 tick 才掃全包。
- **Superb Warfare 網路與區塊壓降**（[`superbwarfare-server.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/superbwarfare-server.toml)）：`sync_entity_interval = 4`、`max_projectile_chunks_force_loaded = 64`、`max_projectile_chunks_loaded_each_tick = 8`。

---

## 二、v0.38.0 下階段提案方向

### A. 通關後無盡血月突圍模式（`/bastion endless`）＋ 團隊 MVP 戰績牆
- 擊破敵方主堡勝利後除重置外，提供保留現有 Lv5 要塞、專精前哨、滿改砲塔與戰鬥義體的無盡守城波次挑戰與總傷／擊殺／修牆 MVP 排行。

### B. 專精前哨無人機自動巡邏與跨點物資鏈
- 由 CelesTech 太空船塢與 AE2 前哨站協同派駐自動警戒無人機沿戰線橋樑巡邏，並於哨站之間低延遲同步基礎彈藥與醫療補給。

### C. 敵方主堡多階段首領戰與黑洞核打擊強化
- 強化敵方主堡破盾後的多階段菁英機制、防空反擊節奏與最終戰術核彈打擊視覺演出。
