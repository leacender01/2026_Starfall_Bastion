# Starfall Bastion v0.36.0 階段成果報告與 v0.37.0 下階段提案

> 更新時間：2026-12-02｜建置版本：**`v0.36.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`129`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 一、v0.36.0 已實作項目（提案 A + 提案 C）

### 1. 提案 A｜CelesTech UI 設計語言全面統一 ＋ RTX 4090 實機視覺總檢
- **選單與全息介面統一**（[`StarfallCelesTheme.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallCelesTheme.java)）：
  - [`StarfallAirdropPickerScreen.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallAirdropPickerScreen.java) 與 [`StarfallWallPickerScreen.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallWallPickerScreen.java) 全面切換為 CelesTech OS 深槍鐵外框、橘金頂條、瞄準角標與 5 段式分段進度條。
  - [`StarfallHoloBuilderClient.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallHoloBuilderClient.java) 破損搶修條與全息投影提示條改用 CelesTech HUD 邊框。
  - [`StarfallBuyShopScreen.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/client/StarfallBuyShopScreen.java) 餘額列右緣補上子系統識別膠囊（`OUTPOST SPEC` / `TURRET SYS` / `CYBERNETICS`）。

### 2. 提案 C｜戰場載具與實戰節奏調優
- **Superb Warfare 伺服器參數校準**（[`superbwarfare-server.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/superbwarfare-server.toml)）：關閉爆炸拆牆與破壞地形（`explosion_destroy = false` / `extra_explosion_effect = false`），開啟煙霧彈斷敵仇恨（`smoke_hide_target = true`），調整載具毀損乘員傷害為可控範圍（`16`/`18`），提高載具自修速率與防彈插板等級上限。
- **軌道空降倉高階強化與自動清理**（[`starfall_mod_v035_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v035_systems.js)）：Core Lv4+ 或 AE2 Lv2+ 冷卻縮短為 60 秒；落地衝擊波隨核心等級成長並附帶緩速 II；空降 90 秒後自動清除臨時底座防止阻塞路網。
- **反裝甲火箭兵預警實彈攻防**：`sb_anti_armor` 敵兵每 40 tick 掃描 28m 內載具或防線，先發射火焰預警線與提示音，2 秒後發射不炸毀方塊的高威脅反裝甲火箭。
- **軍需與載具商店擴充**（[`starfall_mod_shops.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_shops.js)）：新增 `M18 煙霧彈×3`、`RGO 破片手榴彈×2` 與載具官「一鍵戰地滿血＋滿電整補」。

---

## 二、v0.37.0 下階段提案方向

### A. 通關後無盡血月突圍模式（`/bastion endless`）＋ 團隊 MVP 戰績牆
- 擊破敵方主堡勝利後除重置外，提供保留現有 Lv5 要塞、專精前哨、滿改砲塔與戰鬥義體的無盡守城波次挑戰與總傷/擊殺/修牆 MVP 排行。

### B. 專精前哨無人機自動巡邏與跨點物資鏈
- 由 CelesTech 太空船塢與 AE2 前哨站協同派駐自動警戒無人機沿戰線橋樑巡邏，並於哨站之間低延遲同步基礎彈藥與醫療補給。

### C. 敵方主堡多階段首領戰與黑洞核打擊強化
- 強化敵方主堡破盾後的多階段菁英機制、防空反擊節奏與最終戰術核彈打擊視覺演出。
