# Starfall Bastion v0.38.0 階段成果報告與 v0.39.0 下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.38.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`135`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 一、v0.38.0 已實作項目（屍潮共用小隊尋路 AI ＋ 高頻 Java 遷移 ＋ 區塊／AI 效能模組陣列）

### 1. 屍潮小隊共用尋路 AI（[`StarfallHordeSwarm.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallHordeSwarm.java)）
- **領隊－跟隨者分群尋路**：`_sb_spawnTriDomainWave` 為同批登陸聚落加上 `sb_squad_<波次>_<聚落>` 標籤；每支小隊僅由 1 名 **Leader** 每 20 tick 計算一次完整 A* 路徑並抽出共用路徑點鏈，其餘 **Followers** 停止個別 A* 計算改以 `MoveControl.setWantedPosition` 搭配確定性側向展開陣形集體前進（遇阻自動跳躍）。
- **交戰與脫困自動交還原生 AI**：接近玩家 10m 內、接近核心 12m 內、鎖定近戰目標 10m 內、或連續 40 tick 位移 `< 0.35m` 時，立刻交還原生／Enhanced AI 進行貼臉包夾與翻越。

### 2. 高頻 KubeJS 熱迴圈遷移至原生 Java（[`StarfallServerHotpaths.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallServerHotpaths.java)）
- 將 `_sb_tickCoinMagnet`（每 5 tick）、`_sb_countNearHostiles`、`_sb_enforceStageMobCap`（每 20 tick 全域 224×88×224 敵怪掃描與排序裁剪）、`_sb_highlightBaseThreats`（每 40 tick 掃描＋發光＋繳械）、`_sb_retreatDaytimeSurfaceMobs`（含原生 `sendParticles(ParticleTypes.POOF)` 取代 `runCommandSilent("particle ...")`）與 `hordes:infected` 狀態清除（取代 `runCommandSilent("effect clear ...")`）全面移入已編譯 Java 類別。

### 3. 新增 5+1 伺服器／區塊效能優化模組與 `/bastion pregen`
- 新增 **`Noisium`**（同步無鎖化區塊調色盤與地形生成加速，替代實測與 `ZombieAwareness` off-thread NBT 互斥鎖死之 `c2me-neoforge` alpha）、**`Alternate Current`**（O(n) 紅石更新降耗）、**`ServerCore`**（動態實體／生怪節流，並於 [`config/servercore/`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/servercore) 白名單保護友軍、NPC 與砲塔）、**`Chunky`**（`side=server` 專屬，支援 `/bastion pregen [半徑|cancel]` 以基地為中心背景預先跑圖，並避開客戶端 `DistantHorizons` 偵測衝突）、**`Let Me Despawn` ＋ `Almanac`**（回收撿裝備怪物避免卡死怪物上限）。

---

## 二、v0.39.0 下階段提案方向（深度優化 Phase 2）

### A. 戰線 NPC 推進共用路點 ＋ 剩餘高頻 KubeJS (`warfront` / `base_structures` / `citadel`) 全面遷入 Java Sidecar
- 將三線友軍／敵軍推線尋路與城牆掃描／砲塔網路熱迴圈移至 Java，進一步大幅削減 `runCommandSilent` 與 `getEntitiesWithin` 的 Rhino JS 開銷。

### B. 實機 Spark 火焰圖分析 ＋ Enhanced AI 高耗能模組裁切與實體密度動態上限
- 結合多人／大量怪物實戰壓測，針對性調整 `Enhanced AI` 高耗能尋路項目與高強度波次同場存活上限。
