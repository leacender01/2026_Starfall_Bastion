# Starfall Bastion v0.39.0 階段成果報告與 v0.40.0 下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.39.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`136`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 一、v0.39.0 已實作項目（Phase 2 深度伺服器與網路優化）

### 1. Krypton FNP 網路堆疊優化 ＋ Enhanced AI A* 尋路預算壓降
- 新增 **`Krypton FNP`**（`krypton_fnp-neoforge-1.21.1-0.2.28.1-1.21.1.jar`，第 136 個模組）：優化 Netty 封包壓縮與刷新排程，降低多人連線戰鬥與 HUD 更新網路尖峰。
- 調優 [`config/enhancedai/server.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/enhancedai/server.toml)：將 `Max visited nodes multiplier` 從 `4.0` 降至 `1.5`（砍掉 62.5% 最壞情況 A* 節點擴展），並將一般近距離 `Follow range override` 與 `Alert Range` 調整為 `24.0–36.0` / `24`（遠距集結行軍交由 `StarfallHordeSwarm` 共用路徑接手）。

### 2. 戰線 NPC 推進共用路點（[`StarfallHordeSwarm.steerLaneSquad`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallHordeSwarm.java)）
- [`starfall_mod_warfront.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_warfront.js) 依 5 條戰線（`center`/`east`/`south`/`north`/`west`）與陣營將部隊分群交由 Java Sidecar：每條縱隊僅由 1 名領隊每 40 tick 計算橋面路點 A*，其餘隊員以 `MoveControl` 成縱隊陣形跟進，44m 內遭遇敵軍立即在原生 Java 中切換交戰；並保留落水救援機制。

### 3. 剩餘高頻 KubeJS 熱點遷移 Java ＋ BossBar 差量更新
- [`StarfallServerHotpaths.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallServerHotpaths.java) 新增電動門友軍掃描（`hasFriendlyNearGate`）、孤兒門方塊清理（`cleanOrphanGateBlocks`）與全基地砲塔電網升級同步（`syncAllPlacedTurretsPowerAndStats`）。
- [`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js) 核心與威脅 BossBar 改為 `_sb_lastCoreBarKey` / `_sb_lastThreatBarKey` 差量比對（未變動不重發封包），各高頻迴圈全面改用 `_sb_cls` 類別快取。

---

## 二、v0.40.0 下階段提案方向

### A. 實戰開服預先跑圖 + Spark 火焰圖實測調優（Phase 3）
- 視 `D:\server` 新世界開服狀態啟動核心周邊 `/bastion pregen 800` 背景預載並以 `spark` 驗證實戰 MSPT 數據與玩家體驗回饋。

### B. 依 `PROPOSAL_NEXT_PHASE` 推進玩法內容（無盡血月模式 / 無人機戰線巡邏 / 主堡多階段首領戰）
- 在高順暢度基礎上展開下一輪遊玩內容擴充。
