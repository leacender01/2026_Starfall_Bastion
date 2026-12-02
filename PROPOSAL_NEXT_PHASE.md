# Starfall Bastion v0.44.0 階段成果報告與 v0.45.0 下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.44.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 一、v0.44.0 已實作項目（Phase 7 EntityCulling 客戶端調優 / 40-Tick 分相平衡＋4 項基地設施與主堡防空原生 Java 熱路徑）

### 1. `EntityCulling` 客戶端異步遮擋剔除調優
- 新增 [`config/entityculling.json`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/entityculling.json)：關閉穿牆名條算繪（`renderNametagsThroughWalls: false`）、追蹤距離調至 `96`，並將防禦塔、戰鬥無人機、空中／地面載具與全息展示實體納入 `entityWhitelist` / `tickCullingWhitelist`，在不影響視覺與戰鬥判定的前提下顯著減輕客戶端渲染壓力。

### 2. `_sb_p40` 40-Tick 負載分相錯峰 ＋ 4 項原生 Java 熱路徑（[`StarfallServerHotpaths.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallServerHotpaths.java)）
- 錯峰排程（[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)）：將原本全擠在 `_sb_p40 === 32` 的 8 套系統平均分散至 `12`、`20`、`28`、`32` 相位，保持每系統 40 tick 精確週期同時消除單 tick 尖峰。
- **`tickCitadelAA`**：加入 `O(1)` 玩家距離快篩（無玩家接近 280m 直接 0 開銷返回），徹底免除基地期間每 40 tick 掃描 900 區塊的主堡防空大範圍 AABB 查詢。
- **`tickHelipadService`**：停機坪載具修復、充能與玩家 9mm 自動整補全面於 Java 原生層完成，並改用 `spawnParticleCloud` 與原生 `Level.playSound(ANVIL_USE)`。
- **`tickMedbayOutpost`**：前哨醫護站再生光環、每 60 秒自動配發防彈板與友軍載具戰地搶修移入 Java。
- **`tickPowerPlantBuffsAndZap`**：電網 Lv2–5 範圍光環 Buff 與 Lv5 電弧反傷全數改由原生 Java 派發。

---

## 二、v0.43.0 前期重點回顧（Phase 6 ServerCore 實體白名單修復 / Hordes & ImprovedMobs 調優＋5 項高頻天候／反裝甲／掃蕩／自救 Java 熱路徑）

### 1. `ServerCore` 實體白名單修復與 `The Hordes` / `ImprovedMobs` 效能調優
- 更新 [`config/servercore/config.yml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/servercore/config.yml)：修正無效實體 ID `'superbwarfare:speed_boat'` 為 `'superbwarfare:speedboat'`，徹底消除 ServerCore 解析警告並確保動態 MSPT / `activation-range` 正常生效；同步增列 `superbwarfare:ztz_99a`、`m_1a_2`、`mi_28`、`lav_ad`、`sodayo_pick_up_hmg`、`ac_130h` 與 `drone` 至豁免清單。
- 更新 [`config/hordes-common.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/hordes-common.toml)：將 `hordePathingInterval` 由 `25` 調至 `60`（降低 2.4 倍冗餘尋路重算）、`hordeSpawnChecks` 降為 `12`、`hordeSpawnMax` 收斂至 `90`（避免與夜間屍潮疊加尖峰）。
- 更新 [`config/improvedmobs/common.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/improvedmobs/common.toml)：將 `"celestech"` 加入 `Entity Configs` 黑名單。

### 2. 新增 5 項原生 Java 熱路徑（[`StarfallServerHotpaths.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallServerHotpaths.java)）
- **`spawnParticleCloud` & `spawnVortexParticles` & `applyVortexSwirlToHostiles`**：以原生 `ServerLevel.sendParticles` 與 AABB 螺旋速度推擠取代旋風（每 tick 14 筆 `/particle` 指令＝最高 280 筆/秒）與濃霧天氣高頻指令派發，並改用原生 `MobEffects.DARKNESS` / `SLOW_FALLING`。
- **`tickNightMobClarity`**：夜間殘敵定位、自動轉移地下／過遠卡牆怪至防線外緣及最終 1–6 隻雷達高光標記全部於 Java 原生層完成。
- **`tickAntiArmorTroopers`**：反裝甲火箭兵目標掃描、鎖定警告音效／提示與爆裂濺射傷害全面原生化。
- **`checkGrabSelfRescue`**：快取 `GrabbingPhantoms.release` 反射端點，每 4 tick 檢查夜魅抓人掙脫與 8 秒緩降保護，零 JS 重複迴圈。

---

## 二、v0.42.0 前期重點回顧（Phase 5 Recruits/ServerCore 調優＋4 項高頻戰鬥／同盟／砲塔／主堡原生 Java 化）

### 1. `Recruits` 與 `ServerCore` 實體／區塊調優
- 新增 [`config/recruits-server.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/recruits-server.toml)：停用 `UpdateCheckerServerside`、`RecruitsChunkLoading = false`（防止戰線遠端士兵永久強制載入多餘區塊）與 `RecruitsUpdateHungerAndMorale = false`（消除 50+ 士兵每 tick 飢餓與士氣運算）。
- 更新 [`config/servercore/config.yml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/servercore/config.yml) 與 [`config/servercore/optimizations.yml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/servercore/optimizations.yml)：薄地殼世界清零無效環境生物配額（`AMBIENT/AXOLOTLS/UNDERGROUND_WATER_CREATURE` `mobcap=0`）、將 `MONSTER` 生成間隔調整為 `2`、白名單豁免 CelesTech 戰鬥無人機與 SuperbWarfare 載具免受降頻影響，並啟用 `cancel-duplicate-fluid-ticks: true`。

### 2. 新增 4 項高頻戰鬥／定期巡檢 Java 熱路徑（[`StarfallServerHotpaths.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallServerHotpaths.java)）
- **`shouldCancelFriendlyFire`**：取代槍戰／砲塔齊射期間每秒數百次觸發的 `EntityEvents.beforeHurt` 腳本解析。
- **`ensureAllPlayersAllied`**：直接操作 `ServerScoreboard` 隊伍狀態，全面清除 `sb_allies` 指令開銷。
- **`tickBaseTurretNetwork`**：基地防禦砲塔修復、目標計分排序與原生光束粒子射擊全面於 Java 執行。
- **`countAliveCitadelGuards`**：加入未載入區塊 `O(1)` 保護的主堡特感守軍計數。

---

## 二、v0.41.0 前期重點回顧（Phase 4 AI／記憶體設定調優＋6 項高頻事件原生 Java 化）

### 1. `ModernFix` 與 `ZombieAwareness` AI／記憶體精細調優
- 新增 [`config/modernfix-mixins.properties`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/modernfix-mixins.properties)：啟用 `skip_redundant_saves`、`packet_leak`、`deduplicate_location`、`deduplicate_climate_parameters`、`clear_mixin_classinfo` 與 `faster_item_rendering`（保持 `dynamic_resources=false` 確保槍械／建築模型相容）。
- 新增 [`config/zombieawareness/General.toml`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/config/zombieawareness/General.toml)：將 `tickRateAILoop` 從 `5` 調至 `20`（AI 感測掃描頻率降 4 倍）、`maxPFRangeSense`/`scentStrength`/`soundStrength` 從 `64/60` 降至 `32`（長程軍團推進統一交由 `StarfallHordeSwarm`）、`frequentSoundThreshold` 調高至 `2000`、`extraScentCutoffRange` 調至 `8.0`，並停用每 tick 挖礦聲波感測與非玩家方塊破壞感測（`blockBreakEvent_PlayersOnly = true`）。

### 2. 新增 6 項原生 Java 熱路徑（[`StarfallServerHotpaths.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallServerHotpaths.java)）
- **`updateEliteBossbars`**：每 20 tick 掃描並以每格快取差量比對（未變動零重繪）更新最多 3 槽特感／Boss 血條。
- **`countOutpostEntities`**：前哨佔領區友軍／敵軍計數加上未載入區塊 `O(1)` 保護，消除 JS AABB 迴圈。
- **`applyGuardAugmentAura` & `applyVisorRecon`**：透過原生 `LivingEntity.addEffect` 與 `setGlowingTag` 取代每秒最高 60+ 筆 `effect give` 指令解析。
- **`triggerMineAt`**：智慧地雷觸發判定、範圍傷害、擊殺計數與爆炸粒子全面於 Java 完成。
- **`spawnBeamParticles` & `spawnParticleRing`**：以原生 `ServerLevel.sendParticles` 取代逐點 `/particle` 指令字串派發。

---

## 二、v0.40.0 前期重點回顧（Phase 3 渲染光照＋原生記分板／衛隊熱路徑）

### 1. NeoForge 1.21.1 效能三件套 (`ImmediatelyFast`, `BadOptimizations`, `ScalableLux`)
- **`ImmediatelyFast`**（`1.6.15+1.21.1`，Client 端）：批次化實體／HUD／文字與地圖立即模式渲染繪製呼叫，提升大量砲塔、小隊與 HUD 同時顯示時的客戶端 FPS。
- **`BadOptimizations`**（`3.0.1`，Client 端）：最佳化客戶端粒子剔除、光度快取、除錯與 Toast 等非渲染邏輯開銷。
- **`ScalableLux`**（`0.3.0-alpha.0.8`，Client ＋ Server 雙端）：導入基於 Starlight 的高效能方塊與天空光照引擎，大幅降低建牆、轟炸、建築重建與跑圖時的光照更新卡頓。

### 2. 新增 4 項原生 Java 熱路徑（[`StarfallServerHotpaths.java`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/sidecars/starfall_structurize_bridge/src/com/starfall/bridge/StarfallServerHotpaths.java)）
- **`updateSidebarHud`**：直接操作 `ServerScoreboard` + `ScoreAccess` + `BlankFormat.INSTANCE` 並於 Java 層做每行快取差量比對，將原本每次變動高達 24 條 `runCommandSilent` 記分板指令徹底歸零。
- **`purgePrepMobs`**：備戰暫停清怪改由原生 Java `AABB` 掃描與淘汰，不再於 Rhino JS 中迴圈逐隻過濾。
- **`sweepUndergroundBaseMobs`**：地下與淺坑怪物清理、深度判定與淘汰全部在 Java 完成，僅將極少數需外推重定位的實體交回重定位函式。
- **`tickFriendlyGuards`**：守衛掃描、去重、`sb_allies` 隊伍檢查、Recruits 狀態與彈藥補給及 28m 索敵全面改由原生 Java 執行。

### 3. 全伺服器 KubeJS `Java.loadClass` 零重複掃描 ＋ Client Tick 優化
- 全服 14 支 `server_scripts/*.js` 完成 **`Java.loadClass(...)` -> `_sb_cls(...)`** 全面替換（移除 345 處函式內重複類別反射查詢）。
- 客戶端 `starfall_ui_polish.js` 與 `starfall_citadel_waypoint.js` 改用靜態類別快取，並將無異動時的路徑點輪詢週期從 40 tick 降為 200 tick（有異動仍即時刷新）。

---

## 二、v0.39.0 前期重點回顧（Phase 2 深度伺服器與網路優化）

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
