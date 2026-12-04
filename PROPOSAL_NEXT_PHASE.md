# Starfall Bastion v0.73.0 階段成果報告與功能凍結宣告（Feature Freeze）

> **本次版本定位**：**Minor Milestone 暨「功能凍結（Feature Freeze）」里程碑**（整併 `m1`～`m3` 與敵堡核心信標破拆修復，通過 124 項全套 E2E ＋ RTX 4090 1080p 視覺驗收後發佈 GitHub Release `v0.73.0`，並將正式服 `D:\server` 直接升級至 `v0.73.0` 重置世界開新局）。
> **後續階段最高原則（2026-12-04 負責人拍板）**：**全面停止新增玩法與新系統**（`POLL-001` 之「第 6 階升級」與「夜戰結算寶箱」正式否決結案）；`v0.73.1+` 僅針對實測回報 Bug、相容性異常、數值失衡與穩定度進行修復與打磨。

## v0.73.0 實作與修復明細（彙整 `m1`～`m3` ＋ 終局修復）

| # | 模組 / 項目 | 狀態 | 說明 |
|---|---|---|---|
| 1 | **`m1`：全模組 `zh_tw` 覆蓋修正與預設啟用 (`defaultoptions/options.txt` + `sync_tw_lang.py`)** | ✅ 實作 | 解除資源包與 KubeJS 語系遮蔽問題、新實例預設自動啟用繁體中文 (`zh_tw`)，並補齊 KubeJS 伺服器端動態顯示字串本地化。 |
| 2 | **`m2`：夜戰警報清晰化、5 格寬載具城門與有界 5×4 車道清障 (`StarfallTickerClient.java` + `starfall_mod_v071_5_road_audit.js`)** | ✅ 實作 | 明確提示夜戰受襲方向與剩餘敵軍數量；將基地載具城門拓寬至 5 格寬；擴充 `/bastion road_status [fix]` 有界 5×4 淨空掃描與自然障礙清除（保留玩家方塊與建築）。 |
| 3 | **`m3`：商店「下一步購買引導」與前哨站駐軍／自動補給升級 (`StarfallBuyShopScreen.java` + `starfall_mod_shops.js` + `starfall_mod_v035_systems.js`)** | ✅ 實作 | 於購買介面與空白分頁明確提示下一步推薦解鎖目標與前置條件；開放友方前哨站升級（擴編駐軍上限＋前線自動補給）。 |
| 4 | **敵方主堡無護盾核心信標破拆豁免與 `T2-G4` 暫停隔離修復 (`starfall_bastion_core.js` + `tier2_boundaries.py`)** | ✅ 修復 | 豁免敵堡核心信標不受通用「地圖建築不可挖掘」攔截，使 4 座護盾塔全毀後生存模式敲碎信標不再誤彈防拆提示；並修復 `T2-F5` 未解除暫停對 `T2-G4` 造成的冒險模式競態污染。 |

---

# Starfall Bastion v0.72.0 & v0.71.0 里程碑整併紀錄

- **`v0.72.0`（正式版）**：整併 `v0.71.1`～`v0.71.5`（Wave 2 裝飾與城市方塊繁中化 8,430 條、台灣用語校對 827 條、`fcp`/`tacz` 載具槍械中文類型描述、消除訊息英文 `Tier` 與物品 ID、修正 `±36` 礦點與 180 發開局彈藥說明、新增實地 `/bastion road_status [fix]` 車道清障）。124 項 E2E `123 PASS / 0 回歸`、4090 視覺檢查 `15/15 PASS`。
- **`v0.71.0`（正式版）**：整併 `v0.70.1`～`v0.70.3`（救起抗性護盾＋醫療衝擊波、主堡迫擊砲地面收縮警示環、內嵌 `ComplementaryUnbound_r5.10.zip`、氣象護盾 120m 抗火抗性、`/bastion ae2 stock`、`/bastion repair all`、早期 T0/Lv1 四大基地設施、Wave 1 核心模組繁中化、`/bastion bug` & `idea` 玩家回報信箱）。

---

# Starfall Bastion v0.70.3 階段成果報告與下階段提案

> **本次版本定位**：Mode B 體驗打磨補丁 `#3/3`（準備跨入 `v0.71.0` 全套驗收與線上更新；本輪僅本地快速驗證與提交，**不中斷線上 `D:\server`**）。聚焦四大核心體驗支柱：**全核心模組物品大規模繁體中文化 (Wave 1)**、**戰線道路／橋樑／隧道寬敞平滑暢通**、**消除殘留英文代號與過時提示**、**直覺化的階段解鎖與購買引導**。

## 本次提案點子與分級篩選（共 6 項）

| # | 點子 | 複雜度 | 本版狀態 | 說明 |
|---|---|---|---|---|
| 1 | **核心模組物品／方塊／實體大規模繁體中文化 Wave 1 (`tools/sync_tw_lang.py` + `Factory_TW_Lang`)** | Med | ✅ 實作 | 以 `opencc (s2twp)`＋台灣 MC 術語表自動轉換 JAR 內含簡中翻譯，並透過本機 RTX 4090 `qwen3-coder:30b` 批次補齊 `tacz` / `fcp` / `ballistix` / `factory_blocks` / `framedblocks` / `adorn` / `structurize` / `oracle_index` 等核心玩法命名空間（排除極龐大純裝飾方塊包至 Wave 2）。 |
| 2 | **戰線道路、斜坡與隧道載具暢通打磨 (`starfall_mod_warfront.js`)** | Low-Med | ✅ 實作 | 修正對角上坡段半磚接縫、將隧道挑高放寬至 `+6` 格、開放路面淨空放寬至 `+10` 格、路肩擴大清掃垂落樹葉樹幹，並避免對角橋面填補生成阻擋車道的護欄牆。 |
| 3 | **零英文 ID 洩漏＋過時提示同步 (`starfall_mod_celestech_ae2.js` + `starfall_bastion_core.js`)** | Low | ✅ 實作 | 移除無人機機庫與恆星軌道砲公告中的 `celestech:*` 英文代號、將「戰術手機 2.0」更新為「戰術手機 3.0」，並於 `/bastion help` 補齊 `/bastion ae2 stock` 與 `/bastion repair all`。 |
| 4 | **商店購買與進階解鎖直覺標題引導 (`starfall_mod_shops.js` + `starfall_mod_v070_3_polish.js`)** | Low | ✅ 實作 | 讓司令官「擴建＆設施」與「駐地軍官」分頁標題直接提示當前解鎖進展與目標條件，所有按鈕名稱純中文且不混入無效假商品。 |
| 5 | 純裝飾大模組（`chipped` 6,974 項 / `citycraft` 1,285 項）繁體中文化 Wave 2 ＋ Client 3D 著彈著色器 | Med-High | ⏭ 留待 `v0.71.1+` | Wave 1 優先涵蓋全部戰術、工業、建築工具與軍火載具命名空間；純千種裝飾方塊材質變體排入 `v0.71.1` 專章批翻。 |
| 6 | **正式服玩家即時回報信箱＋批次凍結分流 (`StarfallFeedbackBridge.java` + `/bastion bug` / `idea` + `tools/triage_feedback.py`)** | Low-Med | ✅ 實作 (使用者新增) | 玩家於線上直接輸入 `/bastion bug`／`idea` 寫入 `GAMEDIR/starfall_feedback_inbox.jsonl`（不進 `world/`、30 秒防洗頻、`FB-xxxx` 單號），搭配批次凍結工具限定每輪上限避免無限延期。 |

---

# Starfall Bastion v0.70.2 階段成果報告與下階段提案

> **本次版本定位**：Mode B 快速迭代補丁 `#2/3`（僅限隔離環境快速驗證與本地提交，**完全不中斷線上 `D:\server`**）。聚焦使用者選定的 4 項重點功能：氣象護盾 120m 防雷抗性護持、地面 `/bastion ae2 stock` 庫存查詢、戰後 `/bastion repair all` 統一修復結算，以及為 T0／Lv1 早期基地大幅擴充 4 座可建築與被動加成設施。

## 本次提案點子與分級篩選（共 6 項＋使用者新增 1 項）

| # | 點子 | 複雜度 | 本版狀態 | 說明 |
|---|---|---|---|---|
| 1 | 「一鍵補給整裝」擴充補滿防彈板×8＋醫療包×2 | Low | ⏭ 使用者略過 | 依使用者挑選，本版不納入。 |
| 2 | **CelesTech 氣象護盾供電時附加 120m 友軍抗火與減傷護持 (`starfall_mod_celestech_ae2.js` + `starfall_mod_v070_2_base_expansion.js`)** | Low-Med | ✅ 實作 (使用者選定) | 當基地氣象護盾開啟且有供電時，120m 內線上玩家與 64m 內所有基地衛兵／機甲常駐獲得 `抗火 I`＋`抗性 I` 護持，讓護盾在極端天氣與夜戰中具備實質戰術收益。 |
| 3 | **地面一鍵查詢 B1 AE2 倉儲核心礦錠與晶片餘量 (`/bastion ae2 stock`)** | Low-Med | ✅ 實作 (使用者選定) | 無需下 B1 地下室或升至 Tier 3，在地面透過 `/bastion ae2 stock` 或戰備簡報按鈕即可一次查閱 AE2 內鐵、銅、紅石、金、鎳、鉑、遙測晶片與火箭組件存量。 |
| 4 | **戰後一鍵總體修復基地城門、電力塔與損毀方塊結算 (`/bastion repair all` ＋商店選項)** | Low-Med | ✅ 實作 (使用者選定) | 新增 `_sb_cmdUnifiedBaseRepair`，統一掃描 4 扇城門、基地發電廠損傷／跳電與破損防線方塊並只扣一次總額銅幣一次修滿（無損壞時自動退回零扣款）。 |
| 5 | 攻佔前哨／擊毀主堡防禦塔即時全隊軍費紅利與推進播報 | Low-Med | ⏭ 使用者略過 | 依使用者挑選，本版不納入。 |
| 6 | Client 端敵方主堡砲彈來襲地面動態 3D 著彈倒數光環著色器 | High | ⏭ 延後至 `v0.71.0+` | 專屬 Client 著色器渲染留待後續大版本評估。 |
| 7 | **低等級 T0／Lv1 基地新增 4 座可建置戰術設施與被動增益 (`starfall_mod_v070_2_base_expansion.js` + `starfall_mod_shops.js`)** | Med | ✅ 實作 (使用者新增) | 於基地核心「擴建＆設施」開放早期建設：<br>① **戰地急救站 (T0+)**：12m 內受傷自動給予再生 I 回血<br>② **前哨探照雷達塔 (T0+)**：每 60t 自動標記 48m 內敵軍發光輪廓<br>③ **鐵絲網外圍拒馬陣 (Lv1+)**：於四側城門兩翼架設不擋車道之阻敵鐵絲網帶<br>④ **彈藥整備作坊 (Lv1+)**：建造即發補給並每日黎明自動入庫 `9mm+32` 與 `5.56mm+24`。 |

---

# Starfall Bastion v0.70.1 階段成果報告與下階段提案

> **本次版本定位**：Mode B 快速迭代補丁 `#1/3`（僅限隔離環境快速驗證與本地提交，**完全不中斷線上 `D:\server`**）。聚焦使用者選定的 3 項戰場生存與補給強化：救起抗性護盾＋醫療衝擊波、主堡迫擊砲地面收縮警示環＋引信音、大量醫療包與防彈板補給。

## 本次提案點子與分級篩選（共 6 項）

| # | 點子 | 複雜度 | 本版狀態 | 說明 |
|---|---|---|---|---|
| 1 | **救起／自救抗性護盾＋醫療無人機衝擊波退敵 (`playerrevive.json` + `starfall_mod_v070_1_combat_qol.js`)** | Low-Med | ✅ 實作 (使用者選定) | 將隊友徒手救起改為 `10 HP` 與 4 秒抗性 III／再生 II（移除減速），單人自救與 20 銅遠程救援新增 `_sb_applyReviveGrace`（`>=12 HP`＋5 秒抗性 IV＋吸收 II＋再生 II＋疾跑 I），遠程醫療無人機同時觸發 6.5m 醫療衝擊波推開周圍敵軍並附加緩速／發光，徹底避免剛被拉起即遭二次秒殺。 |
| 2 | 隊友倒地位置羅盤方位＋座標＋提示音 | Low | ⏭ 使用者略過 | 依使用者挑選，本版不納入。 |
| 3 | **敵方主堡迫擊砲持續地面收縮警示環＋迫近哨音 (`StarfallServerHotpaths.java`)** | Low-Med | ✅ 實作 (使用者選定) | 於 `tickCitadelDefense` 砲彈飛行期間每 4 ticks 依據剩餘飛行比例於落點持續生成由 `4.0m` 收縮至 `1.0m` 的橘紅→深紅粒子警示環（`getArtilleryWarningRingsSpawned()`），並於 `rem <= 36` 與 `rem <= 14` 發出局部尖銳來襲引信提示音。 |
| 4 | `/bastion frontline` 前線據點情資指令與簡報按鈕 | Low | ⏭ 使用者略過 | 依使用者挑選，本版不納入。 |
| 5 | **醫療包 ×4 與裝甲板 ×16 大包裝戰鬥補給上架 (`starfall_mod_shops.js`)** | Low | ✅ 實作 (使用者選定) | 於戰地醫護「圖騰背包」分頁新增 `2 鐵幣 → 戰地醫療包 ×4` 與 `3 鐵幣 → 防彈裝甲板 ×16` 批次補給，減少高強度戰鬥前反覆點擊購買次數。 |
| 6 | Client 敵方主堡砲彈來襲地面動態 3D 著彈倒數光環著色器 | High | ⏭ 延後至 `v0.71.0+` | 本輪先以 Server 端收縮警示環＋局部引信音效達成清晰預警；專用 Client 著色器渲染層留待大版本評估。 |
| 7 | **將 `ComplementaryUnbound_r5.10.zip` 直接打包進 `overrides_client.zip` 與 Packwiz (`manual_overrides/shaderpacks/` + `export_github_release.py`)** | Low | ✅ 實作 (使用者選定) | 直接內嵌 567 KB 光影包至客戶端覆寫與 Packwiz（不再僅靠 Modrinth 額外下載，避免光影包清單因 CDN 失靈變空；同步跳過重複 `.pw.toml` 衝突並確保 `overrides_server.zip` 維持不含光影包）。 |

---

# Starfall Bastion v0.70.0 里程碑整併與發佈

> **本次版本定位**：**Minor Milestone（總整併 `v0.69.1` 實測修正與 DTO／配件整合，並執行 124 項全套 E2E ＋ RTX 4090 1080p 視覺驗收、GitHub Release `v0.70.0` 與線上 `D:\server` 原地保留世界升級）**。

---

# Starfall Bastion v0.69.1 階段成果報告與下階段提案

> **本次版本定位**：Mode B 實測 10 項玩家回報問題修復＋DTO（`daffas_arsenal`）槍械與全系列配件補給整合補丁（僅限隔離環境快速驗證與本地提交，不中斷目前連線遊玩的 `D:\server`）。

## 本次提案點子與分級篩選（共 11 項）

| # | 點子 | 複雜度 | 本版狀態 | 說明 |
|---|---|---|---|---|
| 1 | **倒地暫停背包自動餵食 (`StarfallBackpackBridge.java`)** | Low-Med | ✅ 實作 | 透過反射串接 `PlayerReviveServer.isBleeding` 與 `FeedingUpgradeWrapper.setEnabled`，玩家倒地期間自動暫停背包餵食升級，復活後自動恢復，徹底停止倒地狂吃食物。 |
| 2 | **背包＆升級改為個人自動裝備與整合 (`StarfallBackpackBridge.java` + `starfall_mod_shops.js`)** | Med | ✅ 實作 | 醫護官「圖騰背包」改為個人化立即升級：購買精巧／鐵／鑽石／地獄合金背包自動保留舊包內容升級並裝入 Curios 背部槽；購買磁鐵／餵食升級自動嵌入現有背包升級槽。 |
| 3 | **金蘋果大包裝購買 (`starfall_mod_shops.js`)** | Low | ✅ 實作 | 戰地醫護新增 `4 鐵幣 → 金蘋果 ×16`、`7 鐵幣 → 金蘋果 ×32` 組合，軍需官同步新增 `2 鐵幣 → 金蘋果 ×8`。 |
| 4 | **敵方主堡迫擊砲砲擊重製＋彈道軌跡＋先破掩體再傷人＋範圍隔音 (`StarfallServerHotpaths.java` + `starfall_mod_citadel.js`)** | Med | ✅ 實作 | 迫擊砲冷卻放慢為 `140` ticks（7 秒）、飛行 `44` ticks 且每 2 tick 噴射真實拋物線火焰煙霧彈道軌跡；落地先破壞頭頂掩體方塊並按掩體吸傷減免玩家傷害（`25%`）；取消全服廣播改為僅通知主堡 120 格內玩家，杜絕多人千里砲擊感。 |
| 5 | **修正「反裝甲警報」無限跳訊 (`StarfallServerHotpaths.java` + `starfall_mod_v035_systems.js`)** | Low | ✅ 實作 | 要求反裝甲火箭兵須具實際視線（`hasLineOfSight`）、冷卻拉長至 `200` ticks、移除永久保留標記並為每名玩家加上 `300` ticks Actionbar 節流提示（區分載具與步兵鎖定）。 |
| 6 | **消除戰線空中懸浮隧道與多餘人工屋頂 (`starfall_mod_warfront.js`)** | Low-Med | ✅ 實作 | 僅在上方確實有實心山體覆蓋時保留路面以上 4 格挖空與邊緣矮柱光源，徹底移除懸空石牆與人工隧道屋頂結構。 |
| 7 | **上架 C4／引爆器＋C4 高效爆破敵方主堡牆體、砲塔、護盾塔與核心 (`StarfallStructurizeBridge.java` + `starfall_mod_shops.js`)** | Med | ✅ 實作 | 軍需官／重裝軍火上架 `superbwarfare:c4_bomb` 與 `detonator`；於 `ExplosionEvent.Detonate` 新增主堡專屬爆破穿透，C4 可在無鎬情況下直接炸毀黑曜石／鎢鋼堡壘牆與 10 座砲塔／護盾塔（1～2 顆即毀，護盾全破後可直接炸毀核心信標通關）。 |
| 8 | **上架 DTO（`daffas_arsenal`）槍械分頁＋完整槍托／彈匣／消音／改槍台 (`starfall_mod_shops.js`)** | Low-Med | ✅ 實作 | 戰術槍匠官新增「DTO軍火」分頁（15 把分級 DTO 名槍）與全系列輕型/霰彈擴容彈匣、槍托、消音器、DTO 瞄具、TACZ 改槍台；同步擴充一鍵補彈口徑映射。 |
| 9 | Client 敵方主堡砲彈來襲地面動態 3D 著彈倒數光環著色器 | High | ⏭ 延後至 `v0.70.0+` | 需額外撰寫 Client 端渲染層與封包同步，延後至大版本評估。 |

---

# Starfall Bastion v0.69.0 階段成果報告與下階段提案

> **本次版本定位**：**Minor Milestone（總整併 `v0.68.1`–`v0.68.3` 並一次徹底根治實測回報的 17 項痛點）**。本次先於本地完成打包、Sidecar 重編譯、靜態閘門與 `--mode fast` 驗證並本地提交；在獲得使用者確認後，再執行 124-case `--mode full` + RTX 4090 1080p Visual QA、GitHub Release 與 `D:\server` 更新（保護目前連線中的正式服）。

## 本次提案點子與分級篩選（共 18 項）

| # | 點子 | 複雜度 | 本版狀態 | 說明 |
|---|---|---|---|---|
| 1 | **移除 EnhancedAI Angry Creeper 的 John Cena 爆音音效 (`config/enhancedai/server.toml`)** | Low | ✅ 實作 | 將 `[Creepers."Creeper swell".Angry]` 下方的 `Sounds = "CENA"` 改為 `Sounds = "NONE"`，徹底停止「將C那」突兀音效。 |
| 2 | **修正菁英怪頭頂血條名稱遞迴堆疊異常 (`StarfallServerHotpaths.java`)** | Med | ✅ 實作 | 補齊 `undead_revamp2` 全菁英中文名稱表、實作 `sanitizeEliteBaseLabel`＋`ELITE_BASE_TITLE_CACHE` 與舊髒名字自動淨化，徹底消除 `特感・特感・... [hp/max] [hp/max]` 無限疊字。 |
| 3 | **根治區塊載入／卸載造成的戰線怪物大量堆積 (`StarfallServerHotpaths.java` + `starfall_mod_warfront.js`)** | Med | ✅ 實作 | 移除拋棄式敵軍 `setPersistenceRequired()`、新增單哨站 36 格內局部上限 (`<= 8`)，並在 Java 端實作 `pruneChunkLoadedMobPiles`（每 100 ticks 自動清理遠離玩家 `>115m` 之停滯戰線敵軍、單區塊上限 `<= 10` 與全域載入上限 `<= 42`）。 |
| 4 | **消除戰線哨站高地差過大導致橋樑斷層 (`starfall_mod_warfront.js`)** | Med | ✅ 實作 | 限制哨站實體化高度與前一個戰線錨點間平均坡度（最大 `1:5`）、在起訖哨站高度已知前暫停末端橋段鋪設，並依剩餘距離自適應切換 `1:3 / 1:2 / 1:1` 半磚過渡坡道＋`dist=12` 平齊門檻確保 `deckY === _B.yHint` 零斷層。 |
| 5 | **5×5 碉堡塔可手動開關鐵門＋直上 2F 爬梯 (`StarfallWallPresets.java` + `starfall_bastion_core.js`)** | Med | ✅ 實作 | 開放 `mcwdoors:metal_reinforced_door` / `metal_warning_door` 右鍵雙半格開關＋門內側石質壓力板，建造時清空 3×3×3 室內並於北牆中軸加設 4 階 `minecraft:ladder` 與 2F 頂蓋開口直上射擊平台。 |
| 6 | **城門被進攻 3D 聲源警鐘＋方位 Actionbar 提示 (`starfall_bastion_core.js`)** | Low | ✅ 實作 | `_sb_damageBaseGate` 受擊與 MFFS 擋傷時於精確城門 3D 座標播放高音量警鐘 (`bell.use` vol 3.5)＋鐵砧聲 (`anvil.land`) 與火焰信號煙柱，並於每位玩家 Actionbar 顯示相對 8 方位羅盤與距離。 |
| 7 | **建築蓋在同一個地方防重複扣錢 (`StarfallWallPresets.java` + `StarfallStructurizeHandlers.java`)** | Low-Med | ✅ 實作 | 全息建牆與 Structurize 藍圖兩條建置路徑扣款前皆先比對世界既有結構（≥90% 相同方塊直接擋下）＋同座標連點防抖（全息 20 ticks／藍圖 200 ticks），杜絕同位置重複建造被連扣硬幣。 |
| 8 | **修復 Iris 光影包選擇介面損壞／無法顯示 (`config/immediatelyfast.json`)** | Low | ✅ 實作 | 停用 `ImmediatelyFast` 預設 `hud_batching: true`（改為 `false`），解決 1.21.1 NeoForge 下在遊戲內開啟 Iris 1.8.12 `ShaderPackScreen` 時按鈕與文字被隱藏或畫面失真的衝突。 |
| 9 | **戰術手機一鍵「召喚衛隊」＋走失衛隊重召不重複 (`StarfallBastionControlScreen.java` + `starfall_bastion_core.js`)** | Low-Med | ✅ 實作 | 於戰術手機 3.0 小隊列新增「召喚衛隊」按鈕（`/bastion guard recall`），除即時將現場已載入個人衛隊傳送回身邊並切為「跟隨護衛」外，亦偵測卡在未載入區塊的失聯衛隊 UUID 就地重召，並由 100-tick 排程自動回收遲到出現的舊實體，同時修正手機介面原 `各上限5` 過時文字。 |
| 10 | **天氣立場氣象護盾生效消雨＋防重疊遷移 (`starfall_mod_celestech_ae2.js` + `starfall_mod_weather_waves.js`)** | Low-Med | ✅ 實作 | 將 Lv1 氣象盾從 NW 司令部淨空區 `(-4,0,-6)` 遷至北側空曠廣場 `(-1,0,-11)`、Lv2+ 遷至 2F 裝甲屋頂東北角 `(-7,+9,-13)` 避免與雷達柱／機庫重疊；解鎖與運作期間強制 `setWeatherParameters(24000,0,false,false)` 消散風雨與災害並清除玩家闇黑／中毒負面狀態。 |
| 11 | **近基地 4 座礦點升級基地不覆蓋保護 (`starfall_mod_miners_worldgen.js` + `starfall_mod_base_structures.js`)** | Low-Med | ✅ 實作 | 將 `INNER_NW/NE/SW/SE` 礦點外擴至 `(±36, ±36)`（完全閃過 Lv3 圍牆與鐵刺區並穩坐 Lv4 廣場內），`_sb_isInnerOrePad` 擴大保護 7×7 礦區並於 Lv3／Lv4／Lv5 擴建迴圈跳過礦盤與已架設礦機網格，擴建收尾自動呼叫 `_sb_restoreProtectedInnerRigs` 確保採礦塔零損毀。 |
| 12 | **AE2 磁碟機原生寫入 4×64k 硬碟＋自動補齊 (`starfall_mod_base_structures.js` + `starfall_mod_v067_2_ae2_power_dir.js`)** | Low-Med | ✅ 實作 | 新增 `_sb_ensureAe2DriveCells`，透過原生物品註冊與 `setItemDirect` + `sendChangeNotification` + `markForUpdate` 確保 B1 AE2 磁碟機確實裝入 `4× 64k` 儲存元件（Tier 2/3 同步升至 8×／10× `256k`），並由每 100 ticks 巡檢自動補滿空磁碟機，解決「有電沒硬碟無法存物」問題。 |
| 13 | **霰彈槍連續開槍修復：手動拉栓死鎖恢復＋換彈保護延長＋SPAS-12 半自動預設 (`StarfallVirtualAmmo.java` + `starfall_mod_shops.js`)** | Low-Med | ✅ 實作 | 將 SPAS-12 商店出廠開火模式預設為 `BURST`（TaCZ 內建半自動連發無須每發手動拉栓，可按 `B` 切換高傷泵動），延長 `RELOAD_GUARD_TIMEOUT_MS` 至 `12000ms` 避免 6–8s 逐顆裝填中途改寫 `CUSTOM_DATA`，並於每 2 tick 偵測 `Bolt.MANUAL_ACTION` 槍械死鎖自動補栓恢復。 |
| 14 | **全域種子／花草／非自訂皮革鎖鏈金裝與怪物垃圾掉落過濾 (`StarfallTrashDropFilter.java`)** | Low-Med | ✅ 實作 | 於 Java Sidecar 新增 `StarfallTrashDropFilter`（`LivingDropsEvent` 清除怪物掉落之皮革／鎖鏈／黃金盔甲與木石金工具／弓箭／腐肉等，`EntityJoinLevelEvent` 攔截野外種子、野草花卉、樹苗與未命名低階盔甲），同時嚴格保留自訂名稱／屬性戰術裝備、金幣及玩家主動丟棄物。 |
| 15 | **禁止野生怪物佔領據點 (`StarfallServerHotpaths.java` + `starfall_mod_warfront.js`)** | Low-Med | ✅ 實作 | 新增 `isWarfrontOutpostCapturer` 嚴格限定僅戰線進攻單位（`sb_lane_enemy`、`sb_cap_defender`、`sb_citadel_raider`、`sb_aa_trooper`）可計入前哨反攻佔領人數與 `contested`，徹底阻止隨機自然生成的野生夜怪靠近就偷佔據點。 |
| 16 | **基地守衛／戰線村民自動回防與馳援機制 (`StarfallServerHotpaths.java` + `starfall_mod_warfront.js`)** | Med | ✅ 實作 | 擴大基地守衛索敵至 42m、自動放棄追殺 72m 外殘敵改回防基地、城內遭襲時調動閒置守衛馳援（`nearestCoreThreat`），並於離城 >34m／>80m 主動走回或重返崗位；戰線友軍遇我方前哨遭反攻（`sb_wf_ecap_fp > 0`）或城門受襲（`sb_last_gate_bash_alert`）時自動折返優先協防。 |
| 17 | **敵軍哨站反龜縮破拆＋沙包／玩家掩體血量條 (`starfall_mod_warfront.js`)** | Low-Med | ✅ 實作 | 新增 `_sb_tickOutpostEnemyBlockBreach`：玩家於敵軍哨站內以沙包、鐵絲網或玩家方塊圍築龜縮時，敵軍主動揮手破壞阻擋與頂蓋工事，搭配裂痕與 Actionbar 10 格視覺血量條（`40/40 HP` 沙包、`30/30 HP` 鐵絲網），耐久歸零即碎裂。 |
| 18 | Client Sidecar 3D 戰線橋樑高程預覽疊圖 | High | ⏭ 延後至 `v0.70.0+` | 需額外編寫客戶端 WorldRenderer 渲染層，依規則延後至後續 Minor Milestone 評估。 |

---

# Starfall Bastion v0.68.3 階段成果報告與下階段提案

> **本次版本定位**：Mode B 連續迭代本地補丁（Patch #3/3，**僅限本地驗證與提交，不觸發遠端推播與 live `D:\server` 更新**），承接 `v0.68.1` 基地落地佈局與 `v0.68.2` 設施互動面板後，補齊入夜前「黃昏戰備簡報與空投信標重發指引（Tactical Readiness Brief & Active Airdrop Beacon Ping）」，下一站即可進入 `v0.69.0` Minor Milestone 全套驗收。

## 本次提案點子與分級篩選（共 5 項）

| # | 點子 | 複雜度 | 本版狀態 | 說明 |
|---|---|---|---|---|
| 1 | **整合式黃昏戰備簡報與快捷面板（`/bastion brief [status\|panel\|auto_on\|auto_off]`）** | Low-Med | ✅ 實作 | 一行整合今夜天數、敵襲方向、電網與 AE2 狀態、空投座標方向、天台無人機數量，並附 `tellraw` 可點擊捷徑按鈕（Tempad 傳送／無人機整隊／重發空投信標／防禦中樞／AE2 供電）。 |
| 2 | **入夜前自動黃昏戰備播報（`ServerEvents.tick`）** | Low-Med | ✅ 實作 | 每 100 ticks 節流檢查；開戰後每日於 `tod ∈ [11500, 11950]` 自動向線上玩家發送當夜戰備簡報與快捷面板（可用 `/bastion brief auto_off` 關閉）。 |
| 3 | **進行中空投信標重發指引（`/bastion airdrop_ping [status\|ping\|force]`）** | Low | ✅ 實作 | 查詢目前尚未領取之補給艙 8 方位與距離，並觸發 `_sb_spawnAirdropFlareFx` 煙火/煙柱定位（含 200 tick 冷卻），防止玩家錯過白晝補給。 |
| 4 | **`/bastion help` 補齊 `v0.68.1`–`v0.68.3` 新指令導覽** | Low | ✅ 實作 | 於 `_sb_sendHelp` 納入 `brief`、`tp_panel`、`drone_regroup`、`airdrop_ping`、`layout_check` 說明。 |
| 5 | Client Sidecar 3D 黃昏戰備羅盤疊圖 HUD | High | ⏭ 延後至 `v0.69.0+` | 需額外編寫客戶端 RenderGuiLayer 與封包同步，依 Mode B 分級延後至後續 Minor Milestone 評估。 |

---

# Starfall Bastion v0.68.2 階段成果報告與下階段提案

> **本次版本定位**：Mode B 連續迭代本地補丁（Patch #2/3，**僅限本地驗證與提交，不觸發遠端推播與 live `D:\server` 更新**），承接 `v0.68.1` 基地設施分離與天台落地修正，進一步強化「基地設施互動體驗（Base Facility Interactive UX）」。

## 本次提案點子與分級篩選（共 5 項）

| # | 點子 | 複雜度 | 本版狀態 | 說明 |
|---|---|---|---|---|
| 1 | **Tempad 可點擊傳送面板（右鍵投影儀 / `/bastion tp_panel`）** | Low-Med | ✅ 實作 | 右鍵基地 `tempad:timedoor_projector` 或執行 `/bastion tp_panel` 時顯示含 8 方位＋距離之 `tellraw` 可點擊傳送清單，點擊直接執行 `/bastion tp core/outpost/miner`。 |
| 2 | **天台無人機召回整隊指令（`/bastion drone_regroup`）** | Low-Med | ✅ 實作 | 支援 `status` / `regroup`（600 tick 冷卻）/ `force`，將所有 `sb_ct_drone` 巡邏無人機重新綁定並召回至 2F 裝甲天台停機坪 `(_cx - 9, _cy + 10.2, _cz - 11)`。 |
| 3 | **基地關鍵設施非創造模式防誤拆保護** | Low | ✅ 實作 | 透過 `BlockEvents.broken` 保護基地 24 格內之 `tempad:timedoor_projector`、`celestech:drone_hangar`、`celestech:stellar_cannon`、`celestech:chip_bank`，非創造模式玩家無法誤拆。 |
| 4 | **`/bastion tp list` 補齊 8 方位與距離標籤** | Low | ✅ 實作 | 沿用 `_sb_formatDirFromCore`，在 `/bastion tp list` 的友軍前哨清單中直接標示距離與 8 方位羅盤標籤。 |
| 5 | 自訂原版 Tempad Screen/Button Client Mixin GUI | High | ⏭ 延後至 `v0.69.0+` | 需額外編寫客戶端 Screen Mixin 與封包同步，依 Mode B 分級延後至下一 Minor Milestone 評估。 |

---

# Starfall Bastion v0.68.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.68.1`**（Mode B 基地佈局與懸空結構修復 Patch #1/3 — 僅本機快驗；後續 `v0.68.2`–`v0.68.3` 後於 **`v0.69.0`** 執行 124-case Full E2E + 4090 Visual QA 後發布並更新正式服）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.68.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**修正傳送門／醫護官重疊與無人機機庫／天線塔懸空問題（基地設施貼合著陸化）**
- **本版 5 項提案與複雜度評估**：
  1. **錯開 Tempad 傳送陣與戰地醫護官位置 (`starfall_mod_v032_systems.js`)**（低複雜度 → **本版實作**）：將 `_sb_buildTempadNetwork` 由 `(+8, 0, +8)`（與 `sb_medic_trader` 完全重疊）遷至基地西南廣場 `(-3, 0, +8)`，確保與司令官、醫護官、太空船塢與砲塔工作台完全分區無干涉。
  2. **將 CelesTech 無人機機庫與巡航無人機落地安置於 2F 司令部裝甲屋頂 (`starfall_mod_celestech_ae2.js`)**（中複雜度 → **本版實作**）：將原本誤設在東北庭院半空的 `(+6, +6, -6)` 機庫平台與無人機生成點全面改至實心 NW 2F 司令部裝甲屋頂 `(-9, +9, -11)`，降低起飛生成高度至 `_hy + 1.2` 並以屋頂機庫為巡航圓心。
  3. **恆星砲、氣象護盾塔全面貼合實體建築＋MFFS 投影器錯開軍需官 (`starfall_mod_celestech_ae2.js` + `starfall_mod_v032_systems.js`)**（低複雜度 → **本版實作**）：恆星砲遷至 2F 屋頂 `(-13, +9, -9)`、氣象護盾塔依基地規模落於 2F 屋頂 `(-13, +9, -12)` 或地面鋼鐵基座 `(-4, 0, -6)`、MFFS 投影器移至東北空地 `(+11, 0, -8)`，消除全基地懸空或貼臉物件。
  4. **基地設施與屋頂防重疊稽核指令 `/bastion layout_check` (`starfall_mod_v068_1_base_layout.js`)**（低複雜度 → **本版實作**）：自動驗算各 NPC 攤位與機能設施最小曼哈頓距離及 2F 屋頂承托範圍。
  5. **全息互動式基地設施搬遷配置面板（Client Sidecar 獨立 GUI）**（高複雜度／需 Java GUI 重編譯 → **延後至 `v0.69.0` 評估**）。

---

## 零之零、v0.68.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.68.0`**（Mode B 實測 13 項體驗總整併 Minor Milestone — 完成 `v0.67.1`–`v0.67.3` 並補齊 Boss 頭頂血條、補給艙直接入庫入袋、遠距路線來襲信標、僅菁英發光與隱藏多餘護甲圖示，執行 124-case Full E2E + RTX 4090 1080p Visual QA 後發布並重建正式服地圖）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.68.0 創意發想、複雜度評估與實作明細（Minor Milestone）

- **主題方向（Mode B 已核准）**：**實測 13 項玩家體驗總整併與 HUD／戰場清淨化（Minor Milestone）**
- **本版 5 項提案與複雜度評估**：
  1. **Boss 血條改為僅顯示於實體頭頂＋隱藏血條上方多餘護甲圖示 (`StarfallServerHotpaths.java` + `StarfallHudClient.java`)**（中複雜度／Sidecar 重編譯 → **本版實作**）：取消佔滿畫面上方的 `starfall:elite_0..2` 全域 BossBar，改為直接刷新菁英／Boss 頭頂自訂血量名稱條；並於 `RenderGuiLayerEvent.Pre` 隱藏 `VanillaGuiLayers.ARMOR_LEVEL` 多餘護甲衣服圖示。
  2. **夜間取消大量小怪發光，改為僅菁英／高血量威脅發光＋遠距路線來襲集結信號彈 (`StarfallServerHotpaths.java` + `starfall_mod_weather_waves.js` + `starfall_bastion_core.js`)**（中複雜度 → **本版實作**）：`highlightBaseThreats` 僅標記特感／Boss／電網破壞者；夜襲改從圍牆外 `42~68` 格依戰術方向成群集結並升起火光推進信標（掃描框擴大至 `±112` 格、索敵追蹤 `96` 格），呈現清晰進攻路線感。
  3. **空投補給艙直接金庫入帳＋物資直進背包＋突變巨屍／不朽腐屍復活上限 3 次 (`starfall_mod_celestech_ae2.js` + `starfall_mod_v068_0_polish_milestone.js`)**（中複雜度 → **本版實作**）：補上右鍵桶／雷達即時觸發攔截、放寬 5.5 格即時領取並直接把 `+60 銅幣` 入庫且鐵錠/防彈板/醫療包送達背包；同時鎖定 `mutant_zombie` 與 `theimmortal` 最多復活 **3 次**，防止無限不死拖戰。
  4. **整合檢核指令 `/bastion polish_audit`**（低複雜度 → **本版實作**）：一鍵核對 `v0.67.1`–`v0.68.0` 全 13 項實測修正狀態並納入 `v068_0_verify` 與 124 項全套 E2E 驗收。
  5. **自訂小地圖 3D 敵軍來襲路徑箭頭（Minecraft WorldRenderer Mixin）**（高複雜度／需重寫渲染 Mixin → **延後評估**）。

---

## 零之零、v0.67.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.67.3`**（Mode B 實測痛點總修復 Patch #3/3 — 僅本機快驗；下一版進入 **`v0.68.0`** 執行 124-case Full E2E + 4090 Visual QA 後發布並重建正式服地圖）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.67.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實測痛點總修復（1:3 雙向半磚緩坡道路／橋樑與全路網貫通＋移除哨站連線掩體缺口）**
- **本版 5 項提案與複雜度評估**：
  1. **哨站連線處移除掩體與外圍刺釘，全面打開 5 格寬通路缺口 (`starfall_mod_warfront.js`)**（中複雜度 → **本版實作**）：實作 `_sb_isOutpostRoadGap(_dx, _dz, _lane)`，將四向主路缺口放寬至 5 格（`±2`）、修正外圍防禦 `||` 條件誤擋出入口的 Bug，並為中路對角線打開 NW/SE 對角缺口、取消中路 `[-11,-11]`/`[11,11]` 柱體阻擋，同時在漸進修復迴圈套用相同規則避免戰損後把路堵死。
  2. **戰線道路 1:3 緩坡＋上下坡雙向半磚過渡＋高兩格階差消除 (`starfall_mod_warfront.js`)**（中複雜度 → **本版實作**）：改為每 3 格至多升降 1 格並強制鎖死單步高低差 `[-1, +1]`，於下坡與上坡雙向鋪設 `deepslate_tile_slab[type=bottom]`；接駁坡道同步拓寬至 5 格 1:2 緩坡＋半磚過渡。
  3. **打通道路至哨站連線並加速全路段貫通 (`_sb_isProtectedInfraCoord` + `_budget 16 -> 48`)**（低複雜度 → **本版實作**）：將哨站核心保護半徑縮至 `<= 10` 使路面緊密接軌 `r = 11` 哨站平台，並提升每輪鋪路預算至 `48` 與主動半徑至 `360` 格，消除道路鋪一半中斷問題。
  4. **路網貫通與緩坡稽核指令 `/bastion road_status`**（低複雜度 → **本版實作**）：即時檢查 5 條戰線進度、哨站連線狀態與 1:3 雙向半磚坡度參數。
  5. **道路系統全自動即時照明感應與動態號誌燈柱（Client 光影粒子強化）**（高複雜度／需 Visual QA 與獨立著色器調校 → **延後評估**）。

---

## 零之零、v0.67.2 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.67.2`**（Mode B 實測痛點總修復 Patch #2/3 — 僅本機快驗；後續 `v0.67.3` 後於 **`v0.68.0`** 執行 124-case Full E2E + 4090 Visual QA 後發布並重建正式服地圖）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.67.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實測痛點總修復（AE2 基地電網同步供電＋據點失守／奪還 8 方位羅盤與距離通報）**
- **本版 5 項提案與複雜度評估**：
  1. **修正 B1 AE2 雙共振發電機互鎖並改為基地電網連動供電 (`starfall_mod_base_structures.js` + `starfall_mod_v067_2_ae2_power_dir.js`)**（中複雜度 → **本版實作**）：移除 `(_sb_cx, _by, _bz)` 第二顆 `ae2:crystal_resonance_generator` 改為 `ae2:dense_energy_cell` 徹底解除 AE2 1.21.1 雙共振機停機問題；升級 `power_grid` 或每 100 ticks 自動同步 `(_sb_cx - 4, _by, _bz)` 為基地電網供電來源（正常供電 `creative_energy_cell`／襲擊停電降為 `energy_cell`／Lv0 單顆 `crystal_resonance_generator`）。
  2. **據點失守與攻佔 8 方位羅盤＋距離動態播報 (`starfall_mod_warfront.js`)**（低複雜度 → **本版實作**）：實作 `_sb_formatDirFromCore(_p, _tx, _tz, _lane)`，於 Title 副標與全服聊天同步顯示「基地東南方約 240 格（中路） (`x, z`)」，玩家不再只看到冰冷座標。
  3. **AE2 供電與據點方位診斷指令 `/bastion ae2_power [status|sync|force]`**（低複雜度 → **本版實作**）：可隨時手動檢視或強制同步 B1 AE2 供電方塊與測試 8 方位格式輸出。
  4. **既有存檔 B1 AE2 自動熱修復保護**（低複雜度 → **本版實作**）：`_sb_syncAe2PowerFeed` 每 100 ticks 自動將舊結構殘留的第二顆共振發電機替換為高密度能量單元，確保載入舊圖也能立即恢復供電。
  5. **AE2 終端無線顯示當前全基地 kW 負載 HUD 條（Java Client HUD 重繪）**（高複雜度／需重編譯 Client Sidecar → **延後評估**）。

---

## 零之零、v0.67.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.67.1`**（Mode B 實測七大痛點總修復 Patch #1/3 — 僅本機快驗；後續 `v0.67.2`–`v0.67.3` 後於 **`v0.68.0`** 執行 124-case Full E2E + 4090 Visual QA 後發布並重建正式服地圖）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.67.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實測痛點總修復（友軍無屍體／防偷武器／單一義體 NPC／倒地限手槍手榴彈(3顆)與急救包／AE2供電／據點8方位／道路半磚緩坡＆掩體缺口）**
- **本版 5 項提案與複雜度評估**：
  1. **停用 EnhancedAI 釣魚怪偷手部武器 (`enhancedai/server.toml`)**（低複雜度 → **本版實作**）：將 `"Enable Fisher mobs"` 設為 `false`，並將 `"Equip fishing rod chance"` 與 `"Hook hands chance"` 歸零 `0.0`，徹底根除手持武器被怪物勾掉問題。
  2. **停用友軍士兵屍體與戰死掉落物 (`recruits-server.toml` + `starfall_loot_rules.js`)**（中複雜度 → **本版實作**）：將 `config/` 與 `defaultconfigs/` 的 `recruits-server.toml` 設為 `CompatCorpseMod = false`，並在 `EntityEvents.drops` 清空 `recruits:` 與 `sb_base_guard` / `sb_lane_friendly` / `sb_hired_guard` 掉落物，避免地上堆滿不可撿／雜訊屍體與裝備。
  3. **義體強化 NPC 單一專職整合 (`starfall_mod_shops.js`)**（低複雜度 → **本版實作**）：移除科技物資商重複的 `tech_implants` 分頁，全基地統一由戰地醫護官負責 `med_implants` 義體強化。
  4. **倒地作戰武器限制與手榴彈 3 顆上限 (`starfall_mod_v067_1_qol_fixes.js` + `/bastion qol_check`)**（中複雜度 → **本版實作**）：倒地流血期間（`PlayerReviveServer.isBleeding`）封鎖主槍、步槍、狙擊、火箭筒與重近戰武器並自動切換離手，僅可使用手槍、手榴彈（每輪倒地限丟 3 顆）或急救包／治療物品。
  5. **Client 武器防誤丟熱鍵鎖與屍體圖示自訂過濾 GUI（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後評估**）。

---

## 零之零、v0.67.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.67.0`**（Mode B 戰線平衡＋主堡出兵＋隨從限縮＋核心維修包與自然回血 Minor Milestone — 完成 `v0.66.1`–`v0.67.0` 整併並執行 124-case Full E2E + RTX 4090 1080p Visual QA 後發布 Release）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.67.0 創意發想、複雜度評估與實作明細（Minor Milestone）

- **主題方向（Mode B 已核准）**：**戰線推進平衡、主堡派兵、個人隨從精簡與核心回血機制**
- **本版 5 項提案與複雜度評估**：
  1. **戰區與核心平衡總控 `/bastion balance_hub [status|panel|audit|force]`**（中複雜度 → **本版實作**）：將 Day 1 戰線平衡 (`lane_balance`)、主堡定期派兵 (`citadel_dispatch`)、個人 6 隨從限額及核心維修包／自然回血 (`core_kit` / `core_regen`) 整併為單一可點擊面板與綜合體檢。
  2. **跨系統戰線／修復互通按鈕列**（低複雜度 → **本版實作**）：於 `balance_hub panel` 內直連購買核心維修包、檢視自然回血、手動檢修戰線與查閱主堡派兵狀態。
  3. **E2E 全鏈整合驗收 (`v067_0_verify`)**（低複雜度 → **本版實作**）：確保隨從新上限 `6` 名、Day 1 保護與據點易手防雪球、主堡出兵與核心修復同時通過 124 項 Full E2E。
  4. **自動化冷卻與狀態復原保護**（低複雜度 → **本版實作**）：保護 `audit` 冷卻與 `force` 無冷卻驗證路徑。
  5. **Client 全新戰線平衡＋核心修復獨立互動式設定視窗（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與跨版本回歸 → **延後評估**）。

---

## 零之零、v0.66.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.66.3`**（Mode B 戰線平衡＋主堡出兵＋隨從限縮＋核心維修包與自然回血 Patch #3/3 — 僅本機快驗；下一版進入 **`v0.67.0`** 中版執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.66.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**戰線推進平衡、主堡派兵、個人隨從精簡與核心回血機制**
- **本版 5 項提案與複雜度評估**：
  1. **可購買手動「核心維修包」`/bastion core_kit [status|panel|buy|use|force]`**（中複雜度 → **本版實作**）：玩家可用 80 銅幣購買專屬實體道具 `[核心維修包] (+250 核心HP)`，手持直接右鍵核心烽火台即可現場搶修核心血量 `+250 HP`（滿血不浪費道具），亦支援可點擊操作面板。
  2. **中後期核心自然回血系統（核心 Lv3 或電廠 Lv2 解鎖）**（中複雜度 → **本版實作**）：每 10 秒自動偵測核心／電廠科技等級，中後期分別以 `+8 / +16 / +25 HP / 10s` 為未毀核心持續恢復耐久，並累計修復量。
  3. **核心自然回血狀態表 `/bastion core_regen`**（低複雜度 → **本版實作**）：即時查詢目前解鎖階段、回血速率、累積自癒量與解鎖條件。
  4. **核心滿血保護與 15 秒施放冷卻防誤觸**（低複雜度 → **本版實作**）：滿血手持維修包右鍵不會誤扣道具。
  5. **Client 核心烽火台 3D 修復雷射特效與獨立自訂物品材質（Java Sidecar + 貼圖生成）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.67.0` 評估**）。

---

## 零之零、v0.66.2 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.66.2`**（Mode B 戰線平衡＋主堡出兵＋隨從限縮＋核心維修包與自然回血 Patch #2/3 — 僅本機快驗；`v0.67.0` 中版再統一執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.66.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**戰線推進平衡、主堡派兵、個人隨從精簡與核心回血機制**
- **本版 5 項提案與複雜度評估**：
  1. **個人隨從上限精簡（15 → 6 名，各兵種 5 → 2 名）**（低複雜度 → **本版實作**）：調整 `starfall_bastion_core.js` 與 E2E 邊界測試，將單人可攜帶盾衛／連弩／弓手由各 5 名降為各 2 名（共 6 名），避免後期疊加無人機過度擁擠。
  2. **異星主堡定期派兵脈衝 `/bastion citadel_dispatch [status|trigger|force]`**（中複雜度 → **本版實作**）：Day 3 起只要遊戲進行中且主堡存活，每 `2400` ticks 主堡主動派出 3 名中路增援精兵（場上並存上限 9 名），補足「Day 1 不壓家、中後期主堡真出兵」之戰略節奏。
  3. **主堡出兵 E2E 確定性檢核 (`v066_2_verify`)**（低複雜度 → **本版實作**）：加入 `citadel_dispatch force` 驗證並自動恢復派兵次數／時間戳計數。
  4. **衛隊狀態提示文案同步更新 (`/2` 與 `/6`)**（低複雜度 → **本版實作**）：同步顯示每位玩家最新個人衛隊上限與無人機預留空間。
  5. **Client 隨從總數與無人機編隊面板 GUI（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.67.0` 評估**）。

---

## 零之零、v0.66.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.66.1`**（Mode B 戰線平衡＋主堡出兵＋隨從限縮＋核心維修包與自然回血 Patch #1/3 — 僅本機快驗；後續 `v0.66.2`–`v0.66.3` 後於 **`v0.67.0`** 執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.66.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**戰線推進平衡、主堡派兵、個人隨從精簡與核心回血機制**
- **本版 5 項提案與複雜度評估**：
  1. **Day 1 白晝戰線保護與敵營刷怪曲線重平衡**（中複雜度 → **本版實作**）：於 `_sb_tickWarfrontLane` 新增第 1 天白晝休整保護（不生敵營推線兵也不觸發自動重甲反撲），並將 Day 1–2 敵營上限與單波數下調為 `22 / 2`（Day 3 為 `32 / 3`，Day 4+ 恢復全額）。
  2. **前線據點早期反撲降壓＋易手後防連環滾雪球冷卻 (`_sb_enemyCaptureOutpost` / `_sb_spawnOutpostGuardRepulse`)**（中複雜度 → **本版實作**）：Day 1–2 且 Tier ≤ 1 改派殭屍＋骷髏＋掠奪者；據點遭敵軍反攻易手時強制設定冷卻並將殘餘友軍後撤重組 36 格，反擊冷卻延長至 900 ticks（45s）且附近菁英上限降至 5，杜絕易手瞬間連刷菁英軍團一路逆推。
  3. **戰線平衡檢視指令 `/bastion lane_balance`**（低複雜度 → **本版實作**）：即時顯示目前天數、白晝保護狀態與各階段敵我推線上限對照。
  4. **預設難度戰線緩衝透明提示**（低複雜度 → **本版實作**）：於 `/bastion lane_balance` 內整合當前階段配額讀數。
  5. **Client 戰線實時兵力對比動態 HUD 血條覆寫（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.67.0` 評估**）。

---

## 零之零、v0.66.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.66.0`**（Mode B 多人遠征、前線據點補給與載具作戰體驗 Minor Milestone — 完成 `v0.65.1`–`v0.66.0` 整併並執行 124-case Full E2E + RTX 4090 1080p Visual QA 後發布 Release）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.66.0 創意發想、複雜度評估與實作明細（Minor Milestone）

- **主題方向（Mode B 已核准）**：**多人遠征、前線據點補給與載具作戰體驗**
- **本版 5 項提案與複雜度評估**：
  1. **前線戰區總控指揮中心 `/bastion warfront_master [status|panel|deploy|force]`**（中複雜度 → **本版實作**）：將遠征集結 (`exp_hub`)、據點補給線 (`outpost_supply`) 與載具作戰整補 (`veh_hub`) 整合為單一戰區聯防調度總控，支援一鍵出征部署 (`deploy`) 與 `force` 確定性檢核。
  2. **戰區遠征總覽稽核 `/bastion warfront_audit`**（低複雜度 → **本版實作**）：單行彙整遠征職能、補給走廊、載具準則及累積出勤次數。
  3. **跨系統遠征載具聯動面板**（低複雜度 → **本版實作**）：在 `warfront_master panel` 提供直連三大戰區中樞與總體檢的快速點擊列。
  4. **自動化冷卻與戰區狀態隔離**（低複雜度 → **本版實作**）：確保 `deploy` 冷卻保護與 E2E `force` 狀態完整復原。
  5. **Client 全息戰線行進路線 3D 地圖疊層（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與跨版本回歸 → **延後評估**）。

---

## 零之零、v0.65.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.65.3`**（Mode B 多人遠征、前線據點補給與載具作戰體驗 Patch #3/3 — 僅本機快驗；下一版進入 **`v0.66.0`** 中版執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.65.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**多人遠征、前線據點補給與載具作戰體驗**
- **本版 5 項提案與複雜度評估**：
  1. **載具作戰整備中樞 `/bastion veh_hub [status|panel|tune|force]`**（中複雜度 → **本版實作**）：花費 55 銅幣對線上車組員執行火抗與夜視（45 秒）戰術整補，支援可點擊載具面板與 `force` 確定性檢核。
  2. **裝甲車隊作戰準則切換 `/bastion veh_doctrine [status|assault|escort|recon]`**（低複雜度 → **本版實作**）：在突擊 / 護航 / 偵察三種車隊戰術準則間即時切換。
  3. **車隊與補給日誌 `/bastion convoy_log`**（低複雜度 → **本版實作**）：單行彙整載具整備次數、作戰準則、前線空投與遠征集結總次數。
  4. **載具與前線補給跨面板聯動**（低複雜度 → **本版實作**）：在 `veh_hub panel` 串接 `outpost_supply panel`、`exp_hub panel` 與準則切換按鈕。
  5. **Client SuperbWarfare 載具儀表板與夜視瞄具 UI 重編譯（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.66.0` 評估**）。

---

## 零之零、v0.65.2 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.65.2`**（Mode B 多人遠征、前線據點補給與載具作戰體驗 Patch #2/3 — 僅本機快驗；`v0.66.0` 中版再統一執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.65.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**多人遠征、前線據點補給與載具作戰體驗**
- **本版 5 項提案與複雜度評估**：
  1. **前線據點空投補給 `/bastion outpost_supply [status|panel|drop|force]`**（中複雜度 → **本版實作**）：花費 60 銅幣即時為前線玩家補充虛擬 `9mm+64` / `5.56+32` 彈藥與傷害吸收 I（30 秒），支援可點擊補給盤與 `force` 確定性驗證。
  2. **四向補給走廊設定 `/bastion supply_route [status|north|south|east|west]`**（低複雜度 → **本版實作**）：指定當前主動戰線方向（北 / 南 / 東 / 西），協同空投與小隊集結方針。
  3. **前線補給簡報板 `/bastion outpost_board`**（低複雜度 → **本版實作**）：單行彙整空投次數、主戰線走廊、已奪取空投艙總數與磁石集結互動次數。
  4. **補給與集結面板雙向連結**（低複雜度 → **本版實作**）：在 `outpost_supply panel` 串聯四向補給路線按鈕與 `exp_hub rally`。
  5. **Client 空投降落傘 3D 軌跡光束與地面標記渲染（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.66.0` 評估**）。

---

## 零之零、v0.65.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.65.1`**（Mode B 多人遠征、前線據點補給與載具作戰體驗 Patch #1/3 — 僅本機快驗；後續 `v0.65.2`–`v0.65.3` 後於 **`v0.66.0`** 執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.65.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**多人遠征、前線據點補給與載具作戰體驗**
- **本版 5 項提案與複雜度評估**：
  1. **遠征集結指揮中樞 `/bastion exp_hub [status|panel|rally|force]`**（中複雜度 → **本版實作**）：匯聚線上玩家位置並發出遠征集結廣播，賦予小隊短效疾走與夜視協同，支援可點擊面版與 `force` 確定性檢核。
  2. **多人遠征職能編組 `/bastion squad_role [status|vanguard|medic|engineer|driver]`**（低複雜度 → **本版實作**）：切換玩家／小隊當前主要職能（先鋒 / 醫療 / 工兵 / 駕駛員），便於前線分工。
  3. **磁石方塊實機集結互動（`Shift + 右鍵 minecraft:lodestone`）**（中複雜度 → **本版實作**）：保留原本指南針綁定操作，蹲下右鍵磁石即時開啟 `/bastion exp_hub panel` 遠征面板。
  4. **前線玩家在線人數統計連動**（低複雜度 → **本版實作**）：集結時同步紀錄 online 玩家人數與小隊職能於 `sb_exphub_last`。
  5. **Client 3D 遠征路線全息浮空箭頭與小地圖塗鴉層（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.66.0` 評估**）。

---

## 零之零、v0.65.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.65.0`**（Mode B 實機建築／AE2 自動化與基地生產鏈體驗最佳化 Minor Milestone — 完成 `v0.64.1`–`v0.65.0` 整併並執行 124-case Full E2E + RTX 4090 1080p Visual QA 後發布 Release）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.65.0 創意發想、複雜度評估與實作明細（Minor Milestone）

- **主題方向（Mode B 已核准）**：**實機建築／AE2 自動化與基地生產鏈體驗最佳化**
- **本版 5 項提案與複雜度評估**：
  1. **工業總成指揮中心 `/bastion factory_master [status|panel|sync|force]`**（中複雜度 → **本版實作**）：將 AE2 產線體檢、採礦電力調度與實機建築規劃整合為頂層工業總控面板，支援一鍵全鏈同步 (`sync`) 與 `force` 確定性檢核。
  2. **工業與產線體檢報告 `/bastion factory_audit`**（低複雜度 → **本版實作**）：單行彙整 AE2 狀態、備料策略、配電策略、電廠與圍牆等級之綜合報告。
  3. **跨系統工業面板互通連結**（低複雜度 → **本版實作**）：在 `factory_master panel` 內提供直連 `ae2_ops`、`miner_hub`、`build_planner` 與 `factory_audit` 之可點擊按鈕。
  4. **自動化冷卻與安全隔離**（低複雜度 → **本版實作**）：統一管理工業同步指令冷卻與狀態紀錄。
  5. **Client 全息工廠產線 3D 拓撲圖介面（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與跨版本回歸 → **延後評估**）。

---

## 零之零、v0.64.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.64.3`**（Mode B 實機建築／AE2 自動化與基地生產鏈體驗最佳化 Patch #3/3 — 僅本機快驗；下一版進入 **`v0.65.0`** 中版執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.64.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實機建築／AE2 自動化與基地生產鏈體驗最佳化**
- **本版 5 項提案與複雜度評估**：
  1. **實機建築階段規劃儀 `/bastion build_planner [status|panel|check|force]`**（中複雜度 → **本版實作**）：依據圍牆、城門、核心等級與 B1 地堡狀態計算下一階建築優先序，提供可點擊施工面板與階段檢核。
  2. **基地現場建築搶修隊 `/bastion site_repair [status|patch|force]`**（中複雜度 → **本版實作**）：花費 45 銅幣一鍵為四向城門同步搶修 +35 HP（上限 1400），支援 `force` 確定性測試。
  3. **施工與 AE2 互動日誌 `/bastion build_log`**（低複雜度 → **本版實作**）：單行彙整規劃檢核、現場搶修與 AE2 控制器實機點擊總數。
  4. **建築與工業快捷連動**（低複雜度 → **本版實作**）：在 `build_planner panel` 連動 `site_repair patch`、`miner_hub panel` 與 `ae2_ops panel`。
  5. **Client 藍圖投影預覽即時著色（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.65.0` 評估**）。

---

## 零之零、v0.64.2 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.64.2`**（Mode B 實機建築／AE2 自動化與基地生產鏈體驗最佳化 Patch #2/3 — 僅本機快驗；`v0.65.0` 中版再統一執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.64.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實機建築／AE2 自動化與基地生產鏈體驗最佳化**
- **本版 5 項提案與複雜度評估**：
  1. **基地採礦陣列調度中樞 `/bastion miner_hub [status|panel|boost|force]`**（中複雜度 → **本版實作**）：彙整電廠等級、電網耐久與戰備金庫狀態，提供單一採礦陣列超頻激勵與可點擊工業面板。
  2. **能源配電模式切換 `/bastion power_balance [status|defense|industry|balanced]`**（低複雜度 → **本版實作**）：在「防禦優先 / 工業產能 / 均衡調度」三種負載策略間一鍵切換。
  3. **產線總產能簡報 `/bastion prod_summary`**（低複雜度 → **本版實作**）：單行匯報目前電廠、採礦中樞累積調度、配電策略與金庫礦運存量。
  4. **採礦與 AE2 面板雙向連結**（低複雜度 → **本版實作**）：在 `miner_hub panel` 串接 `ae2_ops panel`、`power_balance` 與 `prod_summary` 捷徑。
  5. **Client 電網即時耗電波形圖 HUD（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.65.0` 評估**）。

---

## 零之零、v0.64.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.64.1`**（Mode B 實機建築／AE2 自動化與基地生產鏈體驗最佳化 Patch #1/3 — 僅本機快驗；後續 `v0.64.2`–`v0.64.3` 後於 **`v0.65.0`** 執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.64.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實機建築／AE2 自動化與基地生產鏈體驗最佳化**
- **本版 5 項提案與複雜度評估**：
  1. **AE2 產線體檢指令 `/bastion ae2_ops [status|panel|audit|force]`**（中複雜度 → **本版實作**）：檢查 B1 AE2 解鎖狀態、軌道礦運出口累計數與自動化產線負載摘要，支援 `panel` 可點擊產線操作卡與 `audit` 體檢。
  2. **自動化備料優先序切換 `/bastion auto_stock [status|balanced|ammo_first|build_first]`**（低複雜度 → **本版實作**）：切換基地自動化補給資源分配傾向（均衡 / 彈藥優先 / 建材優先）。
  3. **AE2 控制器實機快捷面版（`Shift + 右鍵 ae2:controller`）**（中複雜度 → **本版實作**）：保留預設方塊開啟與檢查功能，蹲下右鍵 AE2 控制器即時叫出 `/bastion ae2_ops panel` 操作面板。
  4. **產線快捷導引整合**（低複雜度 → **本版實作**）：於 AE2 面板連動 `/bastion auto_stock` 與軌道經濟概況。
  5. **Client AE2 合成樹 3D 全息投影疊層（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.65.0` 評估**）。

---

## 零之零、v0.64.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.64.0`**（Mode B 實機方塊互動 / FTB Quests / UI 視覺可讀性與系統整併 Minor Milestone — 完成 `v0.63.1`–`v0.64.0` 整併並執行 124-case Full E2E + RTX 4090 1080p Visual QA 後發布 Release）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.64.0 創意發想、複雜度評估與實作明細（Minor Milestone）

- **主題方向（Mode B 已核准）**：**實機方塊互動 / FTB Quests / UI 視覺可讀性與系統整併**
- **本版 5 項提案與複雜度評估**：
  1. **UX 總成中樞 `/bastion ux_hub [status|panel|apply|force]`**（中複雜度 → **本版實作**）：把 `ui_mode`、`alert_filter`、`quest_guide` 與實機方塊互動入口整合為單一操作面板，並支援一鍵套用清晰精簡高對比組態。
  2. **UX 可讀性與互動體檢 `/bastion ux_audit`**（低複雜度 → **本版實作**）：彙整當前顯示密度、警報過濾等級、章節階段與實機互動總數為精簡體檢摘要。
  3. **高對比狀態卡＋捷徑列聯動強化**（低複雜度 → **本版實作**）：於 `ux_hub panel` 串接 `hud_card`、`shortcuts`、`block_ux` 與 `quest_guide`。
  4. **無冷卻測試介面整合 (`force`)**（低複雜度 → **本版實作**）：支援管理權限 `force` 確定性驗收並保留玩家原有設定。
  5. **Client 全新原生側邊設定面板＋即時字體縮放（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與跨版本回歸 → **延後評估**）。

---

## 零之零、v0.63.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.63.3`**（Mode B 實機方塊互動 / FTB Quests / UI 視覺可讀性 Patch #3/3 — 僅本機快驗；下一版進入 **`v0.64.0`** 中版執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.63.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實機方塊互動 / FTB Quests / UI 視覺可讀性與系統整併**
- **本版 5 項提案與複雜度評估**：
  1. **高對比狀態資訊卡 `/bastion hud_card [status|panel|compact|force]`**（中複雜度 → **本版實作**）：依據 `sb_ui_mode` 動態排版（極簡 / 精簡 / 詳細），整合核心血量、最危城門、警報過濾等級與即時進度摘要。
  2. **戰情雜訊過濾開關 `/bastion alert_filter [status|all|warn_only|crit_only]`**（低複雜度 → **本版實作**）：讓玩家依戰鬥張力過濾提示等級，避免低優先級訊息洗版。
  3. **單行五捷徑互動列 `/bastion shortcuts`**（低複雜度 → **本版實作**）：單行高亮可點擊選單直接串聯總控、任務導引、防禦中樞、火力中樞與高對比狀態卡。
  4. **預設精簡對比色彩規格**（低複雜度 → **本版實作**）：高對比色碼與單行摘要欄位統一規範。
  5. **Client HUD 文字陰影與字體縮放自訂 GUI（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.64.0` 評估**）。

---

## 零之零、v0.63.2 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.63.2`**（Mode B 實機方塊互動 / FTB Quests / UI 視覺可讀性 Patch #2/3 — 僅本機快驗；`v0.64.0` 中版再統一執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.63.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實機方塊互動 / FTB Quests / UI 視覺可讀性與系統整併**
- **本版 5 項提案與複雜度評估**：
  1. **FTB Quests 進度引導卡 `/bastion quest_guide [status|next|panel|force]`**（中複雜度 → **本版實作**）：依據開戰狀態、城牆等級、B1 地堡、AE2 解鎖與主堡存活自動判定當前章節，並輸出可點擊下一步目標卡片。
  2. **里程碑進度條同步器 `/bastion quest_sync [status|sync|force]`**（中複雜度 → **本版實作**）：以高可讀進度條同步檢視核心階段完成率與待辦項目。
  3. **分章節戰術提示卡 `/bastion quest_tips [core|defense|economy|citadel]`**（低複雜度 → **本版實作**）：提供四大主題快速提示與對應實機操作指令連結。
  4. **預設進度導引連動**（低複雜度 → **本版實作**）：與 `v0.63.1` UI 密度設定相容，於 `panel` 模式呈現點擊導引按鈕。
  5. **Client FTB Quests 任務書側欄常駐 HUD 覆寫（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.64.0` 評估**）。

---

## 零之零、v0.63.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.63.1`**（Mode B 實機方塊互動 / FTB Quests / UI 視覺可讀性 Patch #1/3 — 僅本機快驗；下一輪進入 `v0.63.2`–`v0.63.3` 後於 **`v0.64.0`** 執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.63.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**實機方塊互動 / FTB Quests / UI 視覺可讀性與系統整併**
- **本版 5 項提案與複雜度評估**：
  1. **實機方塊互動掃描儀 `/bastion block_ux [status|panel|scan|force]`**（中複雜度 → **本版實作**）：一鍵掃描並整合核心烽火台、電動城門與 48 格內補給木桶等可互動實機設施。
  2. **UI 資訊密度切換 `/bastion ui_mode [status|compact|detailed|minimal]`**（低複雜度 → **本版實作**）：讓玩家自由切換文字版面密度（精簡 / 詳細 / 極簡），提升高對比可讀性。
  3. **實機互動統計儀表 `/bastion interact_log`**（低複雜度 → **本版實作**）：彙整信標、城門、通信機與補給木桶 `Shift+右鍵` 實機互動次數。
  4. **補給木桶實機快捷補給（`Shift + 右鍵核心 48 格內木桶`）**（中複雜度 → **本版實作**）：保留原本開啟木桶儲物功能，蹲下右鍵直接彈出可點擊的彈藥／戰情快捷補貨列。
  5. **Client 3D 浮空方塊投影提示渲染（Java Sidecar + Sodium/Iris 著色器整合）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.64.0` 評估**）。

---

## 零之零、v0.63.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.63.0`**（Mode B 系統整併與實機 UI／方塊互動化 Minor Milestone — 完成 `v0.62.1`–`v0.63.0` 整併並執行 124-case Full E2E + RTX 4090 1080p Visual QA 後發布 Release）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.63.0 創意發想、複雜度評估與實作明細（Minor Milestone）

- **主題方向（Mode B 已核准）**：**系統整併與實機 UI／方塊互動化**
- **本版 5 項提案與複雜度評估**：
  1. **總控指揮中心 `/bastion master [status|panel|sync|force]`**（中複雜度 → **本版實作**）：將 `console`、`defense_hub` 與 `strike_hub` 串接為頂層總控入口，支援一鍵同步各中樞狀態與全域戰術面板。
  2. **自動防禦連動閘 `/bastion auto_defense [status|on|off|test|force]`**（中複雜度 → **本版實作**）：整合城門危機感測與砲塔自動響應開關，並支援 `test`/`force` 確定性驗證自動聯防觸發與冷卻。
  3. **五合一快捷指令盤 `/bastion quick_menu`**（低複雜度 → **本版實作**）：以精簡 `tellraw` 可點擊按鈕整合總控、防禦、火力、每日補給與整合戰報，大幅減少指令記憶負擔。
  4. **單頁整合戰情總報 `/bastion unified_report`**（低複雜度 → **本版實作**）：彙整核心、四向城門、砲塔／城牆／部隊等級與關鍵冷卻秒數為單行/精簡整合戰報。
  5. **Client 原生全息熱鍵設定視窗＋Java Sidecar 動態 HUD 疊層重編譯**（高複雜度／需重編譯 Client JAR 與跨版本回歸 → **延後評估**）。

---

## 零之零、v0.62.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.62.3`**（Mode B 系統整併與實機 UI／方塊互動化 Patch #3/3 — 僅本機快驗；下一版進入 **`v0.63.0`** 中版執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.62.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**系統整併與實機 UI／方塊互動化**
- **本版 5 項提案與複雜度評估**：
  1. **整合打擊中樞 `/bastion strike_hub [status|panel|auto|force]`**（中複雜度 → **本版實作**）：將新星齊射、防空彈幕與軌道支援整併為單一按鈕選單與智慧 `auto` 56 格打擊。
  2. **小隊作戰強化整併 `/bastion squad_buff [status|boost|force]`**（低複雜度 → **本版實作**）：把多種單一藥水支援整合為「力量 II＋抗性 I＋速度 I（30 秒）」單鍵啟動。
  3. **火力冷卻總覽牌 `/bastion strike_cd`**（低複雜度 → **本版實作**）：單行列出主要火力與防禦技能剩餘冷卻秒數。
  4. **戰術通信機快捷互動（`Shift + 右鍵戰術通信機`）**（中複雜度 → **本版實作**）：不更動原本左／右鍵輪盤操作，改以蹲下右鍵 `sb_communicator` 直接彈出 `/bastion console` 快捷選單。
  5. **Client 戰術輪盤動態頁籤切換（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.63.0` 評估**）。

---

## 零之零、v0.62.2 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.62.2`**（Mode B 系統整併與實機 UI／方塊互動化 Patch #2/3 — 僅本機快驗；`v0.63.0` 中版再統一跑 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.62.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**系統整併與實機 UI／方塊互動化**
- **本版 5 項提案與複雜度評估**：
  1. **整合防禦中樞 `/bastion defense_hub [status|panel|fortify|force]`**（中複雜度 → **本版實作**）：將 MFFS 護盾、四向城門補強與砲塔清膛清待機整併為單一快捷按鈕面板與一鍵防禦加固。
  2. **砲塔戰術預設集 `/bastion turret_preset [status|anti_boss|anti_air|swarm_clear]`**（低複雜度 → **本版實作**）：一鍵同步砲塔預設模式與優先目標權。
  3. **紅黃警報篩選儀 `/bastion defense_alerts`**（低複雜度 → **本版實作**）：僅列出現正處於紅燈或黃燈的防線異常，並附帶一鍵修復快捷鍵。
  4. **城門方塊實機檢修互動（`Shift + 右鍵防禦電動門`）**（中複雜度 → **本版實作**）：蹲下右鍵 `oritech:tech_door_hinge` 直接顯示四門耐久讀數與可點擊搶修按鈕。
  5. **Client MFFS/砲塔實機方塊頂部全息血條覆寫（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.63.0` 評估**）。

---

## 零之零、v0.62.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.62.1`**（Mode B 系統整併與實機 UI／方塊互動化 Patch #1/3 — 僅本機快驗；`v0.63.0` 中版再統一跑 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.62.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**系統整併與實機 UI／方塊互動化**
- **本版 5 項提案與複雜度評估**：
  1. **統一戰術主控面板 `/bastion console [overview|defense|strike|daily]`**（中複雜度 → **本版實作**）：把龐雜子系統整理成防禦、打擊、每日補給與總覽 4 大分頁的可點擊聊天交互按鈕。
  2. **每日一鍵合領 `/bastion daily_claim [status|claim|force]`**（低複雜度 → **本版實作**）：整併多種重複每日津貼與補給指令，一次發放個人 `+80` 銅幣、金庫 `+80` 銅幣、`9mm +128`、`5.56 +64` 並補強四門各 `+20 HP`。
  3. **精簡三行總覽儀表板 `/bastion overview`**（低複雜度 → **本版實作**）：單次列出核心／MFFS／電廠／砲塔／四門／金庫核心指標。
  4. **星殞核心信標實機互動（`Shift + 右鍵核心信標方塊`）**（中複雜度 → **本版實作**）：透過 `BlockEvents.rightClicked("minecraft:beacon")` 讓玩家蹲下右鍵主核心方塊直接彈出可點擊 `/bastion console` 面板。
  5. **Client 自訂原創 GUI Screen 重繪（Java Sidecar + Texture）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.63.0` 評估**）。

---

## 零之零、v0.62.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.62.0`**（Mode B Boss／終局戰役與主堡攻防強化 Milestone — 累計 `v0.61.1 ~ v0.62.0` 後執行 124-case Full E2E + 4090 Visual QA 並發布 GitHub Release / Packwiz Pages）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.62.0 創意發想、複雜度評估與實作明細（Minor Milestone）

- **主題方向（Mode B 已核准）**：**Boss／終局戰役與主堡攻防強化（收官里程碑）**
- **本版 5 項提案與複雜度評估**：
  1. **末日軌道齊射 `/bastion doomsday_salvo [status|fire|force]`**（中複雜度 → **本版實作**）：花費 `80` 銅幣（`180s` 冷卻）掃描核心 `60` 格範圍內敵軍，造成 `15` 點終局魔傷並施加 `10` 秒緩速 III＋發光標記。
  2. **至高核心天盾 `/bastion zenith_aegis [status|engage|force]`**（中複雜度 → **本版實作**）：花費 `65` 銅幣（`150s` 冷卻）同步回復核心 `+140 HP`、MFFS 護盾 `+350 HP`，並賦予全隊 `30` 秒傷害吸收 III＋抗性 II。
  3. **每日決戰勝利津貼 `/bastion victory_stipend [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，發放個人 `30 + min(5, powerLv) × 6` 銅幣並撥入戰備金庫 `+35` 銅幣。
  4. **終局戰役總結戰報 `/bastion endgame_brief`**（低複雜度 → **本版實作**）：整合 APEX 階段、末日齊射／天盾紀錄、核武備戰與核心血量輸出 `v0.62.0` 終局戰報。
  5. **Client 終局勝利過場動畫 HUD（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR → **保留至 `v0.63.0+` 視需求啟動**）。

---

## 零之零、v0.61.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.61.3`**（Mode B Boss／終局戰役與主堡攻防強化 Patch #3/3 — 僅本機快驗；下一版進入 **`v0.62.0`** 中版執行 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.61.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**Boss／終局戰役與主堡攻防強化**
- **本版 5 項提案與複雜度評估**：
  1. **黑洞奇點重力脈衝 `/bastion blackhole_pulse [status|fire|force]`**（中複雜度 → **本版實作**）：花費 `70` 銅幣（`150s` 冷卻）掃描核心 `56` 格範圍內敵軍，造成 `12` 點魔傷並施加 `8` 秒虛弱 II＋緩速 II。
  2. **堡壘不屈護壁 `/bastion bastion_fortitude [status|activate|force]`**（中低複雜度 → **本版實作**）：花費 `55` 銅幣（`150s` 冷卻）回復核心 `+90 HP`、MFFS 護盾 `+220 HP`，並賦予全隊 `25` 秒傷害吸收 II。
  3. **APEX 終局遙測儀 `/bastion apex_telemetry`**（低複雜度 → **本版實作**）：彙整 APEX 階段、反制矩陣次數、核彈狀態與主堡存活狀態輸出遙測報告。
  4. **每日終局突擊補給包 `/bastion endgame_kit [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，發放個人 `+30` 銅幣、`9mm x64` 與 `5.56 x48`，並撥入戰備金庫 `+30` 銅幣。
  5. **Client 彭羅斯黑洞引擎終局光柱 Skybox 特效（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.62.0` 評估**）。

---

## 零之零、v0.61.2 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.61.2`**（Mode B Boss／終局戰役與主堡攻防強化 Patch #2/3 — 僅本機快驗；`v0.62.0` 中版再統一跑 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.61.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**Boss／終局戰役與主堡攻防強化**
- **本版 5 項提案與複雜度評估**：
  1. **攻城重迫砲齊射 `/bastion siege_mortar [status|fire|force]`**（中複雜度 → **本版實作**）：花費 `65` 銅幣（`150s` 冷卻）砲擊核心 `52` 格範圍內敵軍，造成 `11` 點爆破魔傷並附加 `8` 秒緩速 II。
  2. **先鋒強攻集結號 `/bastion vanguard_rally [status|call|force]`**（低複雜度 → **本版實作**）：花費 `50` 銅幣（`120s` 冷卻）賦予全隊 `30` 秒速度 II 與再生 II，強化攻塔機動與續戰。
  3. **終局核武備戰評估 `/bastion nuke_readiness`**（低複雜度 → **本版實作**）：檢查電廠階級、金庫餘額與敵方主堡狀態，輸出核平備戰百分比與戰況標籤。
  4. **每日戰備金庫核撥 `/bastion war_chest_grant [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，發放個人 `+25` 銅幣並直接對戰備金庫注入 `+45` 銅幣。
  5. **Client 軌道轟炸地裂粒子特效（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.62.0` 評估**）。

---

## 零之零、v0.61.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.61.1`**（Mode B Boss／終局戰役與主堡攻防強化 Patch #1/3 — 僅本機快驗；`v0.62.0` 中版再統一跑 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.61.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**Boss／終局戰役與主堡攻防強化**
- **本版 5 項提案與複雜度評估**：
  1. **APEX 反制矩陣部署 `/bastion apex_counter [status|deploy|force]`**（中複雜度 → **本版實作**）：花費 `60` 銅幣（`150s` 冷卻）強化終局反制力場，給予全隊 30 秒力量 II＋抗性 I，並同步追蹤 `sb_apex_phase`。
  2. **軌道長矛精準打擊 `/bastion orbital_lance [status|fire|force]`**（中複雜度 → **本版實作**）：花費 `70` 銅幣（`150s` 冷卻）鎖定核心 56 格內高威脅敵軍／Boss，造成 14 點軌道穿透魔傷與發光標記。
  3. **敵方主堡高空偵察 `/bastion citadel_recon`**（低複雜度 → **本版實作**）：即時回報敵方主堡座標、存活狀態、APEX 階段與距離，寫入戰情紀錄 `sb_recon_last`。
  4. **每日懸賞獵殺撥款 `/bastion boss_bounty [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，發放個人 `35` 銅幣與 `5.56 x32` 彈藥，並撥入戰備金庫 `+30` 銅幣。
  5. **Client APEX Boss 多階段過場特效（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.62.0` 評估**）。

---

## 零之零、v0.61.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.61.0`**（Mode B 戰術防禦與自動化砲塔強化 Milestone — 累計 `v0.60.1 ~ v0.61.0` 後執行 124-case Full E2E + 4090 Visual QA 並發布 GitHub Release / Packwiz Pages）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.61.0 創意發想、複雜度評估與實作明細（Minor Milestone）

- **主題方向（Mode B 已核准）**：**戰術防禦與自動化砲塔強化（收官里程碑）**
- **本版 5 項提案與複雜度評估**：
  1. **主堡電子脈衝干擾陣 `/bastion citadel_jammer [status|pulse|force]`**（中複雜度 → **本版實作**）：花費 `65` 銅幣（`150s` 冷卻）掃描核心 `52` 格範圍內敵軍，造成 `9` 點魔傷並施加 `8` 秒緩速 II 與虛弱 I。
  2. **核心神盾超限過載 `/bastion aegis_overcharge [status|burst|force]`**（中複雜度 → **本版實作**）：花費 `60` 銅幣（`150s` 冷卻）即時回復核心 `+120 HP`、MFFS 護盾 `+300 HP`，並給予全隊 `25` 秒傷害吸收 II 與抗性 I。
  3. **每日防務駐防津貼 `/bastion defense_stipend [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，發放個人 `25 + min(5, wallLv) × 5` 銅幣並撥入戰備金庫 `+25` 銅幣。
  4. **防禦體系里程碑總評 `/bastion defense_milestone`**（低複雜度 → **本版實作**）：綜合砲塔等級、MFFS 護盾、四向城門、防空命中與核心血量輸出 `S/A/B/C` 評等。
  5. **Client 3D 全息防禦火力網疊圖（Java Sidecar 重編譯）**（高複雜度／需修改 Sidecar 渲染管線 → **保留至 `v0.62.0+` 視需求啟動**）。

---

## 零之零、v0.60.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.60.3`**（Mode B 戰術防禦與自動化砲塔強化 Patch #3/3 — 僅本機快驗；下一版進入 **`v0.61.0`** 中版執行 124-case Full E2E + 4090 Visual QA 後統一發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.60.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**戰術防禦與自動化砲塔強化**
- **本版 5 項提案與複雜度評估**：
  1. **近迫防空彈幕網 `/bastion flak_screen [status|fire|force]`**（中複雜度 → **本版實作**）：花費 `50` 銅幣（`120s` 冷卻）掃描核心 `48` 格範圍內敵軍，造成 `7` 點魔法傷害並標記發光 `8` 秒。
  2. **砲塔火控矩陣同步 `/bastion turret_matrix [status|sync|force]`**（低複雜度 → **本版實作**）：花費 `45` 銅幣（`120s` 冷卻）校準描準／射速模組並賦予線上全員 `30` 秒力量 I。
  3. **MFFS 護盾脈衝再生 `/bastion shield_regen [status|on|off|pulse|force]`**（中低複雜度 → **本版實作**）：切換護盾自動再生排程，或花費 `35` 銅幣（`90s` 冷卻）即時注入 `+180 HP` 脈衝回充。
  4. **護盾吸收與警戒紀錄 `/bastion shield_log`**（低複雜度 → **本版實作**）：統整 MFFS 護盾現況、累計吸收傷害、警戒觸發次數、電容擴容與彈幕次數。
  5. **Client 砲塔火控雷達 HUD 扇形小窗（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.61.0` 評估**）。

---

## 零之零、v0.60.2 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.60.2`**（Mode B 戰術防禦與自動化砲塔強化 Patch #2/3 — 僅本機快驗；`v0.61.0` 中版再統一跑 124-case Full E2E + 4090 Visual QA 後發布）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**

---

## 零、v0.60.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**戰術防禦與自動化砲塔強化**
- **本版 5 項提案與複雜度評估**：
  1. **砲塔液冷清膛 `/bastion turret_cooling [status|flush|force]`**（低複雜度 → **本版實作**）：花費 `40` 銅幣（`120s` 冷卻）解除砲塔待機（`sb_tur_standby = 0`），並賦予全隊 20 秒急迫 I。
  2. **MFFS 護盾電容擴容 `/bastion shield_cap [status|boost|force]`**（中低複雜度 → **本版實作**）：花費 `55` 銅幣（`150s` 冷卻）提升 `sb_mffs_shield_max_hp` `+200`（上限 `4000`）並同步充能護盾 `+200 HP`。
  3. **外牆門禁緊急鎖固 `/bastion perimeter_lock [status|seal|force]`**（低複雜度 → **本版實作**）：花費 `45` 銅幣（`120s` 冷卻）一次補強四向城門（`N/S/E/W`）各 `+30 HP`（上限 `1400`）。
  4. **砲塔戰損與彈耗稽核 `/bastion turret_audit`**（低複雜度 → **本版實作**）：輸出砲塔等級、累計擊殺、彈藥消耗、目標優先權、自動補彈與冷卻次數總表。
  5. **Client 動態 MFFS 能量波紋著色器（Java Sidecar + Iris Shader Hook）**（高複雜度／需重編譯 JAR 與視覺驗收 → **延後至 `v0.61.0` 評估**）。

---

## 零之零、v0.60.1 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.60.1`**（Mode B 戰術防禦與自動化砲塔強化 Patch #1/3 — 僅本機快驗；`v0.61.0` 中版再統一跑 124-case Full E2E + 4090 Visual QA 後發布 GitHub Release 與更新正式服）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.60.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Local Fast Cycle）

- **主題方向（Mode B 已核准）**：**戰術防禦與自動化砲塔強化**
- **本版 5 項提案與複雜度評估**：
  1. **砲塔目標優先權切換 `/bastion turret_prio [status|boss|air|closest|swarm]`**（低複雜度 → **本版實作**）：切換全基地砲塔目標模式（`boss` / `air` / `closest` / `swarm`），持久化寫入 `sb_turret_priority` 並累計切換次數。
  2. **砲塔自動補彈調度 `/bastion turret_autoammo [status|on|off|refill|force]`**（低複雜度 → **本版實作**）：開關自動補彈狀態，或花費 `40` 銅幣（`120s` 冷卻）透過 `StarfallVirtualAmmo` 為玩家／彈藥庫補充 `9mm +120` 與 `5.56 +60`。
  3. **MFFS 護盾過載預警與緊急緩衝 `/bastion shield_warn [status|arm|test|force]`**（中複雜度 → **本版實作**）：開關護盾低電量預警武裝；觸發緊急緩衝（花費 `45` 銅幣或 `force`）可回充 MFFS 護盾 `+250 HP`（上限 `max(2000, max_hp)`）並向線上隊員廣播防線與四門預警。
  4. **防線總覽診斷儀表板 `/bastion defense_diag`**（低複雜度 → **本版實作**）：一次輸出砲塔等級／目標優先權／自動補彈、MFFS 護盾百分比與預警狀態、四向城門、電廠與星殞核心綜合戰備讀數。
  5. **Client 3D 全息砲塔射界網格渲染（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.61.0` 評估**）。

---

## 零之零、v0.59.3 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.59.3`**（Patch #3/3 — 僅本機快驗完成；下一版進入 **`v0.60.0`** Minor 里程碑執行 124-case Full E2E + 4090 Visual QA 後再統一發布 GitHub Release / Packwiz Pages）｜MC 1.21.1 / NeoForge 21.1.268｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.59.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **本版 5 項提案與複雜度評估**：
  1. **核心電弧反制網 `/bastion arc_net [status|fire|force]`**（中低複雜度 → **本版實作**）：花費 40 銅幣（90s 冷卻）掃描核心 32 格內敵軍，造成 6 點魔法傷害並附帶 6 秒發光標記。
  2. **戰地創傷急救包 `/bastion trauma_kit [status|use|force]`**（中低複雜度 → **本版實作**）：花費 35 銅幣（90s 冷卻）為線上全員施放瞬間治療與 15 秒回復 II。
  3. **每日搶修補貼 `/bastion repair_credit [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，戰備金庫入帳 `+35 銅幣` 且四向城門回復 `+10 HP`。
  4. **堡壘戰備指數 `/bastion readiness_idx`**（低複雜度 → **本版實作**）：加權核心／電廠／四門完整度、我方據點數與金庫加成輸出 `0..100` 綜合指數。
  5. **Client 電弧閃電渲染器（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.60.0` 評估**）。
- **本機驗證結果**（嚴守小版不上傳規則）：`gen_symbol_map.py` (107 lines)、`build_pack.py` (`overrides=558`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3735`, `js_no_undef_checked=44`, `soft_locks=0`)、`--mode static` (`errors=0`)、`--mode fast --probes state,v059_2_verify,v059_3_verify` (`PASS=1`, `elapsed=45.56s`, `v059_2_verify.ok=True`, `v059_3_verify.ok=True`, `d_server_ok=True`)。

---

## 零之一、v0.59.2 階段成果報告與下階段提案

- **本版 5 項提案與複雜度評估**：
  1. **雷區脈衝引信 `/bastion mine_pulse [status|arm|force]`**（中低複雜度 → **本版實作**）：花費 35 銅幣（120s 冷卻）引爆核心 36 格雷區震波，使敵軍緩速 II 8 秒並造成 4 點魔法傷害。
  2. **野戰工程突擊搶修 `/bastion eng_surge [status|boost|force]`**（中低複雜度 → **本版實作**）：花費 45 銅幣（120s 冷卻）同步為電廠回復 `+25%` 與四向城門回復 `+25 HP`。
  3. **每日裝甲整補 `/bastion armor_grant [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，四向城門強化 `+15 HP` 並給予線上隊員 60 秒抗性 I。
  4. **防禦電網總檢 `/bastion grid_report`**（低複雜度 → **本版實作**）：綜合砲塔／城牆等級與電廠血量計算 `0..100` 防禦網格評分。
  5. **Client 雷區熱感疊層（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.60.0` 評估**）。
- **本機驗證結果**（嚴守小版不上傳規則）：`gen_symbol_map.py` (106 lines)、`build_pack.py` (`overrides=557`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3732`, `js_no_undef_checked=43`, `soft_locks=0`)、`--mode static` (`errors=0`)、`--mode fast --probes state,v059_1_verify,v059_2_verify` (`PASS=1`, `elapsed=44.23s`, `v059_1_verify.ok=True`, `v059_2_verify.ok=True`, `d_server_ok=True`)。

---

## 零之一、v0.59.1 階段成果報告與下階段提案

- **本版 5 項提案與複雜度評估**：
  1. **核心冷凍排氣 `/bastion cryo_vent [status|vent|force]`**（中低複雜度 → **本版實作**）：花費 35 銅幣（90s 冷卻）使核心 30 格內敵軍獲 10 秒緩速 III 與 6 秒虛弱，並為核心回復 `+50 HP`。
  2. **小隊腎上腺素 `/bastion adrenaline [status|inject|force]`**（中低複雜度 → **本版實作**）：花費 30 銅幣（90s 冷卻）為線上全員賦予 20 秒迅捷 II 與急迫 II。
  3. **每日彈藥兌換券 `/bastion ammo_voucher [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，直入 `5.56 x64` 與 `12G x24` 虛擬彈藥。
  4. **國庫比重檢查 `/bastion treasury_check`**（低複雜度 → **本版實作**）：透過 `StarfallVirtualEconomy.getTeamTotalCopper` 比對玩家銅幣與戰備金庫佔比及累計軍餉。
  5. **Client 冰霜風暴粒子渲染（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.60.0` 評估**）。
- **本機驗證結果**（嚴守小版不上傳規則）：`gen_symbol_map.py` (105 lines)、`build_pack.py` (`overrides=556`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3730`, `js_no_undef_checked=42`, `soft_locks=0`)、`--mode static` (`errors=0`)、`--mode fast --probes state,v059_0_verify,v059_1_verify` (`PASS=1`, `elapsed=46.22s`, `v059_0_verify.ok=True`, `v059_1_verify.ok=True`, `d_server_ok=True`)。

---

## 零之一、v0.59.0 階段成果報告與下階段提案

- **本版 5 項提案與複雜度評估**：
  1. **軌道掃射雷射 `/bastion orbital_sweep [status|fire|force]`**（中複雜度 → **本版實作**）：花費 65 銅幣（150s 冷卻）掃描核心 44 格內敵軍，造成 8 點魔傷並標記發光 5 秒，同步全隊廣播。
  2. **小隊護盾電池 `/bastion shield_bat [status|charge|force]`**（中低複雜度 → **本版實作**）：花費 45 銅幣（120s 冷卻）為線上全員賦予 25 秒傷害吸收 III 與抗性 I。
  3. **每日軍餉津貼 `/bastion stipend [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日一次，按星殞核心等級（`20 + min(5, coreLv) × 10`）發放每日軍餉。
  4. **系統綜合健檢 `/bastion health_check`**（低複雜度 → **本版實作**）：計算核心、電廠與四門平均血量（`GREEN/AMBER/RED` 燈號）並附帶現行版號。
  5. **Client Holo Alert Widget（Java Sidecar 重編譯）**（高複雜度／需重編譯 JAR → **延後至 `v0.60.0` 評估**）。
- **完整驗證結果（`v0.58.1 ~ v0.59.0` 累積一次全檢）**：
  - 靜態＋冒煙：`build_pack.py` (`overrides=555`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3724`, `js_no_undef_checked=41`, `soft_locks=0`)、`--mode fast` (`v058_3_verify.ok=True`, `v059_0_verify.ok=True`)。
  - **`run_e2e.py --mode full`**：`PASS=122/124`, `FAIL_REGRESSION=0`, `FAIL_HARNESS=0`, `FAIL_BASELINE_V0220=2`（`T1-F4` 守衛開門基線時序與 `T1-F6 RuntimeDistCleaner` 警告）, `elapsed=554.29s`, `d_server_ok=True`。
  - **RTX 4090 1080p Visual QA (`S5`)**：`shots=15/15`, `shots_ok=True`, `gl_65539=0`, `missing_assets=0`, `kubejs_error_count=0`, `guardrail_19.ok=True`；截圖已封存至 `%LOCALAPPDATA%\TaskMonitor\Shared_Data\vqa_archive\v0.59.0\`。

---

## 零之一、v0.58.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **本版 5 項提案與複雜度評估**：
  1. **核心動能斥力脈衝 `/bastion repulsor [status|pulse|force]`**（中低複雜度 → **本版實作**）：花費 35 銅幣（90s 冷卻）掃描核心 28 格內敵對怪物，施加 6 秒虛弱 II 與緩速 II 並造成 5 點魔法傷害。
  2. **緊急彈匣快遞 `/bastion mag_rush [status|send|force]`**（中低複雜度 → **本版實作**）：花費 30 銅幣（90s 冷卻）為線上全員直入 `9mm +128` 與 `5.56 +64` 虛擬彈藥。
  3. **核心穩定維護劑 `/bastion stabilizer [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每日一次免費為星殞核心恢復 `+60 HP` 並為電廠恢復 `+15%`。
  4. **快速戰備稽核 `/bastion quick_audit`**（低複雜度 → **本版實作**）：單行回報核心／城牆／砲塔等級、四門最低血量、電廠 HP 與戰備金庫餘額。
  5. **Client 軌道打擊圓環特效（Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.59.0` 評估**）。
- **本機驗證結果**（嚴守小版不上傳規則）：`gen_symbol_map.py` (103 lines)、`build_pack.py` (`overrides=554`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3721`, `js_no_undef_checked=40`, `soft_locks=0`)、`--mode static` (`errors=0`)、`--mode fast --probes state,v058_2_verify,v058_3_verify` (`PASS=1`, `elapsed=46.82s`, `v058_2_verify.ok=True`, `v058_3_verify.ok=True`, `d_server_ok=True`)。

---

## 零之一、v0.58.2 階段成果報告與下階段提案

- **本版 5 項提案與複雜度評估**：
  1. **狙擊觀測光學 `/bastion optics [status|engage|force]`**（中低複雜度 → **本版實作**）：花費 25 銅幣（90s 冷卻）給予全隊 30 秒夜視與急迫，並鎖定核心 56 格內最多 8 名敵軍發光 15 秒。
  2. **城門搶修班 `/bastion gate_crew [status|deploy|force]`**（中低複雜度 → **本版實作**）：花費 40 銅幣（120s 冷卻）自動排序四門血量並對最受損的 2 座城門各自優先搶修 `+40 HP`（上限 `120`）。
  3. **戰備金庫孳息 `/bastion vault_div [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每日一次結算金庫 10% 孳息（保底 15、上限 100）直接滾入 `sb_warchest_copper`。
  4. **前線推進勢能檢查 `/bastion momentum`**（低複雜度 → **本版實作**）：即時統計我方／敵方據點比例與推進百分比。
  5. **彈道拋物線 HUD 渲染（Client Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.59.0` 評估**）。
- **本機驗證結果**（嚴守小版不上傳規則）：`gen_symbol_map.py` (102 lines)、`build_pack.py` (`overrides=553`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3717`, `js_no_undef_checked=39`, `soft_locks=0`)、`--mode static` (`errors=0`)、`--mode fast --probes state,v058_1_verify,v058_2_verify` (`PASS=1`, `elapsed=45.11s`, `v058_1_verify.ok=True`, `v058_2_verify.ok=True`, `d_server_ok=True`)。

---

## 零之一、v0.58.1 階段成果報告與下階段提案

- **本版 5 項提案與複雜度評估**：
  1. **核心緊急奈米修補 `/bastion nanite [status|patch|force]`**（中低複雜度 → **本版實作**）：花費 50 銅幣（120s 冷卻）立即為星殞核心補充 `+150 HP`（不超上限）。
  2. **戰術煙霧掩護 `/bastion smoke [status|pop|force]`**（中低複雜度 → **本版實作**）：花費 25 銅幣（90s 冷卻）賦予全隊 15 秒迅捷與隱身，並致盲核心 32 格內逼近敵軍 8 秒。
  3. **每日戰備獎金 `/bastion readiness [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數檢查四門 `>=100 HP` 與電廠 `>=80%` 達標狀況，每日限領一次 `+40 銅幣`。
  4. **後勤壓力診斷 `/bastion pressure`**（低複雜度 → **本版實作**）：依四門損耗、核心失血、電廠缺口與戰備金庫緩衝計算 `0..100` 壓力指數與 `LOW/MEDIUM/HIGH/CRITICAL` 分級。
  5. **Holo 全像週界掃描特效（Client Java Sidecar）**（高複雜度／需重編譯 JAR 與 1080p Visual QA → **延後至 `v0.59.0` 評估**）。
- **本機驗證結果**（嚴守小版不上傳規則）：`gen_symbol_map.py` (101 lines)、`build_pack.py` (`overrides=552`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3714`, `js_no_undef_checked=38`, `soft_locks=0`)、`--mode static` (`errors=0`)、`--mode fast --probes state,v058_0_verify,v058_1_verify` (`PASS=1`, `elapsed=47.16s`, `v058_0_verify.ok=True`, `v058_1_verify.ok=True`, `d_server_ok=True`)。

---

## 零之一、v0.58.0 階段成果報告與下階段提案

- **本版 5 項提案與複雜度評估**：
  1. **全城防空警報與照明彈 `/bastion siren [status|sound|force]`**（中複雜度 → **本版實作**）：花費 25 銅幣（90s 冷卻）全城廣播警報、賦予線上隊員 30 秒夜視並對核心 48 格內敵對怪物施加 15 秒發光標記。
  2. **野戰醫療帳篷脈衝 `/bastion medtent [status|deploy|force]`**（中低複雜度 → **本版實作**）：花費 40 銅幣（120s 冷卻）為全隊施放即時治療與 20 秒傷害吸收 II。
  3. **前線據點稅收徵收 `/bastion tax [status|collect|force]`**（中低複雜度 → **本版實作**）：依世界日數每人每日一次，按我方據點數（`20 × max(1, 據點數)`）發放前線稅收銅幣並同步 HUD。
  4. **星殞總戰報 `/bastion sitrep`**（低複雜度 → **本版實作**）：彙整當前發版號、核心／電廠 HP、戰備金庫與最近防禦評級。
  5. **Client 3D 軌道光束渲染（Java Client Sidecar 重編譯）**（高複雜度／需重編譯 `starfall_structurize_bridge-1.0.0.jar` → **延後至 `v0.59.0` 評估**）。
- **完整驗證結果（`v0.57.1 ~ v0.58.0` 累積一次全檢）**：
  - 靜態＋冒煙：`build_pack.py` (`overrides=551`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3711`, `js_no_undef_checked=37`, `soft_locks=0`)、`--mode fast` (`v057_3_verify.ok=True`, `v058_0_verify.ok=True`)。
  - **`run_e2e.py --mode full`**：`PASS=123/124`, `FAIL_REGRESSION=0`, `FAIL_HARNESS=0`, `FAIL_BASELINE_V0220=1`（既有關卡前 `T1-F6 RuntimeDistCleaner` 警告）, `elapsed=559.74s`, `d_server_ok=True`。
  - **RTX 4090 1080p Visual QA (`S5`)**：`shots=15/15`, `shots_ok=True`, `gl_65539=0`, `missing_assets=0`, `kubejs_error_count=0`, `guardrail_19.ok=True`；截圖已封存至 `%LOCALAPPDATA%\TaskMonitor\Shared_Data\vqa_archive\v0.58.0\`。

---

## 零之一、v0.57.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Local Fast Cycle）

- **本版 5 項提案與複雜度評估**：
  1. **電網緊急超頻 `/bastion power_boost [status|ignite|force]`**（中低複雜度 → **本版實作**）：花費 35 銅幣（90s 冷卻）立即將發電廠恢復至 `100/100` HP 並開啟 60 秒超頻運轉。
  2. **小隊彈藥空投 `/bastion crate_drop [status|drop|force]`**（中低複雜度 → **本版實作**）：花費 55 銅幣（120s 冷卻）透過 `StarfallVirtualAmmo` 為全隊成員直入虛擬彈藥（`9mm +96` / `5.56 +48` / `12G +24`）。
  3. **堡壘戰吼號角 `/bastion warhorn [status|blow|force]`**（中低複雜度 → **本版實作**）：花費 30 銅幣（90s 冷卻）賦予全體線上成員 30 秒力量 I 與回復 I。
  4. **四向城門健檢報告 `/bastion gate_report`**（低複雜度 → **本版實作**）：即時計算東南西北四門完整度平均百分比與受損門數。
  5. **血月天空染色與警報視覺特效（Client Sidecar）**（高複雜度／需重編譯 `starfall_structurize_bridge-1.0.0.jar` 並進 4090 Visual QA → **延後至 `v0.58.0` 評估**）。
- **本機驗證結果**（嚴守小版不上傳規則）：`gen_symbol_map.py` (99 lines)、`build_pack.py` (`overrides=550`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`id_refs_checked=3707`, `js_no_undef_checked=36`, `soft_locks=0`)、`--mode static` (`errors=0`)、`--mode fast --probes state,v057_1_verify,v057_3_verify` (`PASS=1`, `elapsed=44.22s`, `v057_1_verify.ok=True`, `v057_3_verify.ok=True`, `d_server_ok=True`)。

---

## 零之一、v0.57.2 階段成果報告與下階段提案

- **雲端更新公告強化**（[starfall_mod_update_bridge.js](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_update_bridge.js)）：
  - 當偵測到新版時，於伺服器廣播含 4 顆可點擊按鈕之公告：`[同意更新並重啟(保留存檔)]`、 `[同意更新＋重洗地圖]`、`[查看更新內容/同步客戶端]`（開啟 `https://github.com/leacender01/2026_Starfall_Bastion/releases/latest`）與 `[取消]`。
  - 統一設定 `_sb_updateState.clientNeed = "required"`，無論模組或腳本／設定檔更新皆明確提示客戶端同步至與伺服器完全一致之版本（重開 Prism 自動同步或執行 `Starfall_Bastion_Updater.zip`）。
  - 玩家登入時顯示伺服器現行版號與客戶端對齊提示，伺服器關機重啟倒數歸零時亦再次提醒同步客戶端。
- **發行驗證**：`gen_symbol_map.py` (98 lines)、`build_pack.py` (`overrides=549`)、`economy_sim.py` (`PASS`)、`ci_check.py` (`soft_locks=0`)、`--mode static` (`errors=0`) 與 `--mode fast --probes state,v057_1_verify` (`PASS=1`, `elapsed=45.02s`) 全數通過。

---

## 零之一、v0.57.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Fast Verification Cycle）

- **本版 5 項提案與複雜度評估**：
  1. **戰術目標標記 `/bastion mark_target [status|scan|force]`**（中低複雜度 → **本版實作**）：花費 20 銅幣（45s 冷卻）掃描核心 48 格內最高 HP 敵對怪物並賦予 20 秒發光與虛弱標記。
  2. **城門艙壁強化 `/bastion bulkhead [status|boost|force]`**（中低複雜度 → **本版實作**）：花費 45 銅幣（120s 冷卻）立即將四向城門補滿至 `120/120` 並開啟 60 秒結構穩固期。
  3. **戰場殘骸回收兌換 `/bastion salvage [status|convert|force]`**（低複雜度 → **本版實作**）：追蹤 `sb_night_spawned` 尚未結算波次敵軍，按比例兌換軍費入帳虛擬銅幣。
  4. **氣象與夜襲預報 `/bastion forecast`**（低複雜度 → **本版實作**）：精準呼叫 `_lvl.dayTime()` 推算日夜換班剩餘秒數，彙整天候、血月階段與夜襲生成量。
  5. **Client Java Mini-Radar HUD（Sidecar 重編譯）**（高複雜度／需重編譯 JAR 並跑 1080p Visual QA → **延後至 `v0.58.0` 完整版里程碑**）。
- **Guardrail #6 攔截紀錄**：靜態檢查即時攔截 `sb_night_kills` 為未寫入鍵名，改用核心既有寫入鍵 `sb_night_spawned` 後全數通過。
- **驗證結果**：`gen_symbol_map.py` (`SYMBOL_MAP.md` 98 lines)、`build_pack.py` (`overrides=549`)、`ci_check.py` (`ast_checked=9`, `js_no_undef_checked=35`, `soft_locks=0`)、`run_e2e.py --mode static` (`ok=True`, `errors=0`)、`run_e2e.py --mode fast --probes state,v057_0_verify,v057_1_verify` (`PASS=1`, `elapsed=46.13s`, `v057_0_verify.ok=True`, `v057_1_verify.ok=True`, `d_server_ok=True`)；fast daemon 已停止。

---

## 零之一、v0.57.0 創意發想、複雜度評估與實作明細（Minor Milestone — Full E2E + 4090 Visual QA）

- **本版 5 項提案與複雜度評估**：
  1. **血月首領預警與演出階段 `/bastion boss_cue [status|trigger|force]`**（中複雜度／承接自 `v0.56.3` → **本版實作**）：推進 1～3 階段高空掃描、重砲蓄能與核能脈衝廣播預警並記錄累計觸發數。
  2. **前線據點補給車隊調度 `/bastion dispatch [status|send|force]`**（中複雜度／承接自 `v0.56.1` → **本版實作**）：花費 60 銅幣（150s 冷卻），依我方前線據點數修復星殞核心（`+15 × max(1, 據點數)`）與四向城門（`+20`，上限 `120`）。
  3. **戰情室綜合摘要 `/bastion warroom`**（中低複雜度 → **本版實作**）：整合神盾自動閥、後勤維護、戰備金庫餘額、防禦評級與最近掃描弱點輸出單行高資訊摘要。
  4. **神盾超脈衝震波 `/bastion overpulse [status|fire|force]`**（中低複雜度 → **本版實作**）：於 Aegis 護盾啟動期間（90s 冷卻）掃描核心 24 格內敵軍，施加 8 秒緩速 III 與 4 點魔法傷害。
  5. **戰線實時戰術疊層 HUD（Client Java Sidecar 重編譯）**（高複雜度／需重編譯 `starfall_structurize_bridge-1.0.0.jar` → **延後至 `v0.58.0` 評估**）。
- **完整驗證結果（`v0.56.1 ~ v0.57.0` 累積一次全檢）**：
  - 四道靜態閘門 + `--mode fast` 冒煙：`errors=0`, `soft_locks=0`, `v056_3_verify.ok=True`, `v057_0_verify.ok=True`。
  - **`run_e2e.py --mode full`**：`PASS=123/124`, `FAIL_REGRESSION=0`, `FAIL_HARNESS=0`, `FAIL_BASELINE_V0220=1`（既有關卡前 `RuntimeDistCleaner` 模組相容性紀錄）, `elapsed=555.17s`, `d_server_ok=True`。
  - **RTX 4090 1080p Visual QA (`S5`)**：`shots=15/15`, `shots_ok=True`, `gl_65539=0`, `missing_assets=0`, `kubejs_error_count=0`, `guardrail_19.ok=True`。已歸檔 `17` 張 PNG 與 `visual_qa_report.json` 至 `%LOCALAPPDATA%\TaskMonitor\Shared_Data\vqa_archive\v0.57.0\`。

---

## 零之一、v0.56.3 創意發想、複雜度評估與實作明細（Patch #3/3 — Fast Verification Cycle）

- **本版 5 項提案與複雜度評估**：
  1. **砲塔超載齊射 `/bastion volley [status|fire|force]`**（中低複雜度 → **本版實作**）：花費 50 銅幣（90s 冷卻），以星殞核心為中心 40 格掃描敵對怪物並依砲塔等級造成魔傷齊射。
  2. **小隊集結回防 `/bastion rally [status|call|force]`**（中低複雜度 → **本版實作**）：花費 30 銅幣（120s 冷卻），將線上隊員安全傳送回星殞核心並給予 10 秒抗性 II。
  3. **每日配給券 `/bastion ration [status|claim|force]`**（低複雜度 → **本版實作**）：依世界日數每人每日限領一次 `+30 銅幣` 與 `9mm x64 / 5.56 x32` 虛擬彈藥，擋同日重複領取。
  4. **防禦綜合評級 `/bastion rating`**（低複雜度 → **本版實作**）：綜合核心／城牆／砲塔等級、電廠／四向城門血量與前線我方據點數計算 `0..100` 戰備分數與 `S/A/B/C/D` 評級。
  5. **血月 Boss 視覺預告與演出編排**（高複雜度／需 1080p Visual QA 實機檢查 → **延後至 `v0.57.0` 完整版里程碑**）。
- **實作修正紀錄**：實機快驗一度攔截到 `_lvl.dayTime` 為函式需改 `_lvl.dayTime()` 的 `NaN` 轉型錯誤，已修正並重驗通過。
- **驗證結果**：`gen_symbol_map.py` (`SYMBOL_MAP.md` 96 lines)、`build_pack.py` (`overrides=547`)、`ci_check.py` (`ast_checked=9`, `js_no_undef_checked=33`, `soft_locks=0`)、`run_e2e.py --mode static` (`ok=True`, `errors=0`)、`run_e2e.py --mode fast --probes state,v056_2_verify,v056_3_verify` (`PASS=1`, `elapsed=43.66s`, `v056_2_verify.ok=True`, `v056_3_verify.ok=True`, `d_server_ok=True`)；fast daemon 已停止。

---

## 零之一、v0.56.2 創意發想、複雜度評估與實作明細（Patch #2/3 — Fast Verification Cycle）

- **本版 5 項提案與複雜度評估**：
  1. **後勤自動維護基金 `/bastion upkeep [status|on|off|run|force]`**（中低複雜度 → **本版實作**）：定時或手動檢查四向城門（`<96/120`）與電廠（`<80/100`），消耗團隊成員銅幣（25 銅/目標）自動修復並記錄支出／次數。
  2. **戰術補給信標 `/bastion beacon [status|deploy|force]`**（中低複雜度 → **本版實作**）：花費 40 銅幣（120s 冷卻）於 48 格半徑賦予線上玩家 45 秒速度、抗性與夜視增益。
  3. **緊急戰備金庫 `/bastion warchest [status|deposit|withdraw|force]`**（低複雜度 → **本版實作**）：將個人銅幣存入共用戰備池或自金庫提領應急，與 `StarfallVirtualEconomy` HUD 同步。
  4. **弱點診斷雷達 `/bastion weakpoint`**（低複雜度 → **本版實作**）：比對核心、電廠與四向城門血量百分比並統計我方前線據點數，鎖定最脆弱防線回報。
  5. **戰線實時戰術疊層 HUD（Client Java HUD）**（高複雜度／需 1080p Visual QA 驗證排版 → **延後至 `v0.57.0` 完整版里程碑**）。
- **驗證結果**：`gen_symbol_map.py` (`SYMBOL_MAP.md` 95 lines)、`build_pack.py` (`overrides=546`)、`ci_check.py` (`ast_checked=9`, `js_no_undef_checked=32`, `soft_locks=0`)、`run_e2e.py --mode static` (`ok=True`, `errors=0`)、`run_e2e.py --mode fast --probes state,v057_verify,v056_2_verify` (`PASS=1`, `elapsed=44.98s`, `v057_verify.ok=True`, `v056_2_verify.ok=True`, `d_server_ok=True`)；fast daemon 已停止。

---

## 零之一、v0.56.1 創意發想、複雜度評估與實作明細（Patch #1/3 — Fast Verification Cycle）

- **SemVer 節奏調整確認**：自 `v0.56.1` 起改採「小版號快驗（`.1 / .2 / .3` 僅跑靜態閘門 + `--mode fast`）、滿 3 批進入次版號大里程碑（`v0.57.0` 執行 124-case `--mode full` + RTX 4090 1080p Visual QA 與截圖封存）」。
- **本版 5 項提案與複雜度評估**：
  1. **核心背水過載砲 `/bastion last_stand`**（中低複雜度 → **本版實作**）：當核心 HP 低於門檻（或指定 `force` 測試），消耗團隊銅幣發射過載衝擊波清除周遭敵軍並暫停攻勢壓迫。
  2. **一鍵戰術巨集 `/bastion macro <defense|assault|recovery>`**（中低複雜度 → **本版實作**）：單一指令連動既有防禦修復、前線補給／彈藥補充與醫療撤離流程，降低團戰操作負擔。
  3. **黎明戰報自動廣播 `_sb_tickMorningReport`**（低複雜度 → **本版實作**）：每日清晨固定刻點彙整昨夜擊殺數、破城警戒與經濟概況並廣播給線上玩家。
  4. **核心自動神盾閥 `/bastion auto_aegis`**（中低複雜度 → **本版實作**）：核心 HP 跌破保護線且團隊銅幣足夠時自動開啟 Aegis 護盾防暴斃。
  5. **跨據點動態補給車隊 3D 實體護送事件**（高複雜度／涉及實體 AI 與路徑 Visual QA → **延後至 `v0.57.0` 完整版里程碑**）。
- **驗證結果**：`gen_symbol_map.py` (`SYMBOL_MAP.md` 94 lines)、`build_pack.py`、`ci_check.py` (`ast_checked=9`, `soft_locks=0`)、`run_e2e.py --mode static` (`ok=True`, `errors=0`)、`run_e2e.py --mode fast --probes state,v056_verify,v057_verify` (`PASS=1`, `elapsed=44.12s`, `v056_verify.ok=True`, `v057_verify.ok=True`, `d_server_ok=True`)；fast daemon 已停止。

---

## 零之二、v0.56.0 創意發想、複雜度評估與實作明細（Fast Verification Cycle）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **前哨彈藥鑄造廠（Outpost Munitions Foundry）** | 中 | **本版實作 (`v0.56.0`)** | `/bastion foundry [status\|collect\|force]`：開戰期間自動依友軍前哨數積累 9mm 與 5.56 虛擬彈藥庫存（最高 600 / 300），一鍵直入彈藥庫。 |
| 2 | **動態夜間戰場詞條（Dynamic Night Battlefield Modifiers）** | 中–高 | **本版實作 (`v0.56.0`)** | `/bastion night_mod [status\|roll]`：每晚自動輪替「電網過載護盾 / 戰地懸賞狂熱 / 濃霧突擊警戒 / 快速後勤週期」並真實驅動護盾回充或冷卻縮減。 |
| 3 | **核心神盾受擊反彈衝擊波（Core Aegis Reactive Shockwave）** | 中 | **本版實作 (`v0.56.0`)** | 核心開啟神盾（`sb_aegis_until`）期間遭到敵軍貼臉攻擊時自動觸發 14m 震退衝擊波與 8 魔傷。 |
| 4 | **夜戰王牌統計與破曉表揚（Nightly Battlefield Ace）** | 低–中 | **本版實作 (`v0.56.0`)** | `/bastion ace`：追蹤最高夜間擊殺領先者並於破曉自動廣播授勳表揚。 |
| 5 | **核心決戰過載砲（Core Last-Stand Overcharge Cannon）** | 高 | **延後至 `v0.57.0`** | 納入下一第 3 版（`v0.57.0`）隨完整 124 測項＋RTX 4090 視覺驗收進行整合。 |
| 6 | **Bastion 控制面板戰術能力整合（Bastion Control GUI Tactical Integration）** | 高 | **延後至 `v0.57.0`** | 將高頻戰術功能整合至可視化面板與 4090 視覺截圖驗收。 |

### 2. `v0.56.0` 新增檔案與驗證結果
- **實作檔**：[`starfall_mod_v056_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v056_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（擊殺王牌／核心受擊反射／`_sb_p40 === 36` 與指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v056_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=544`）、`ci_check.py`（`id_refs_checked=3693, sb_keys_checked=333, js_no_undef_checked=30, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速實機驗證（`--mode fast --probes state,v055_verify,v056_verify`）**：`ok=True`（`cold_boot` 43.547s），`v055_verify` 與 `v056_verify`（`foundryOk=True, nightModOk=True, aegisReflectOk=True, aceOk=True`）皆為 `ok=True`，`D:\server` 完整性檢查 `ok=True`（`immutable_checked=461`）。

---

# Starfall Bastion v0.55.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.55.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.55.0 創意發想、複雜度評估與實作明細（Fast Verification Cycle）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **前哨自動砌牆修繕無人機（Outpost Auto-Masonry Drone）** | 中 | **本版實作 (`v0.55.0`)** | `/bastion masonry [force]`：消耗 `40` 銅幣（冷卻 90 秒）自動復原至多 24 格受損建築方塊（`_sb_loadDamagedBlocks`）並補強四門 `+10%`。 |
| 2 | **全防線 EMP 衝擊力場（EMP Shockwave Dome）** | 中–高 | **本版實作 (`v0.55.0`)** | `/bastion emp_dome [force]`：消耗 `70` 銅幣（冷卻 120 秒）於核心 36m 內放射 EMP 震退並施加緩速 III＋虛弱 II＋高光與 6 魔傷。 |
| 3 | **戰術冷卻加速器（Tactical Cooldown Accelerator）** | 低–中 | **本版實作 (`v0.55.0`)** | `/bastion haste_cmd [force]`：消耗 `60` 銅幣（冷卻 180 秒）將超頻／砲塔補給／信號彈／轟炸／神盾等進行中冷卻統一縮減 20 秒。 |
| 4 | **防線低補給與損壞預警檢查（Perimeter Low-Supply Alert Check）** | 低 | **本版實作 (`v0.55.0`)** | `/bastion alert_check`：彙檢核心 <70%、城門 <50%、電網停電中與團隊銅幣 <100 等風險指標。 |
| 5 | **前哨彈藥鑄造廠（Outpost Munitions Foundry）** | 中 | **延後至 `v0.56.0`** | 連動前哨數定期鑄造步槍／狙擊步槍虛擬彈藥。 |
| 6 | **核心決戰過載砲（Core Last-Stand Overcharge Cannon）** | 高 | **延後至 `v0.57.0`** | 核心生命危險時解鎖的全防線終極反擊砲，留待下第 3 版完整 124 測項＋4090 視覺驗收。 |

### 2. `v0.55.0` 新增檔案與驗證結果
- **實作檔**：[`starfall_mod_v055_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v055_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v055_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=543`）、`ci_check.py`（`id_refs_checked=3690, sb_keys_checked=320, js_no_undef_checked=29, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速實機驗證（`--mode fast --probes state,v054_verify,v055_verify`）**：`ok=True`（`cold_boot` 43.687s），`v054_verify` 與 `v055_verify`（`masonryOk=True, empDomeOk=True, hasteCmdOk=True, alertOk=True`）皆為 `ok=True`，`D:\server` 完整性檢查 `ok=True`（`immutable_checked=461`）。

---

# Starfall Bastion v0.54.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.54.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.54.0 創意發想、複雜度評估與實作明細（Full 124-Case + 4090 Visual QA Milestone）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **敵方主堡軌道齊射支援（Citadel Siege Orbital Salvo）** | 高 | **本版實作 (`v0.54.0`)** | `/bastion salvo [force]`：消耗 `120` 銅幣（冷卻 4 分鐘），鎖定已載入主堡（或周邊座標）48m 內最多 12 名敵軍發射軌道重力砲覆蓋打擊（18 魔傷＋零方塊破壞）。 |
| 2 | **載具緊急空運吊掛救援（Emergency Field Vehicle Airlift）** | 中–高 | **本版實作 (`v0.54.0`)** | `/bastion airlift [force]`：消耗 `45` 銅幣（冷卻 90 秒），將 160m 內最多 2 輛 `superbwarfare:*` 載具空運吊回基地停機坪並滿血修復。 |
| 3 | **夜間照明彈矩陣（Night Illumination Flare Grid）** | 低 | **本版實作 (`v0.54.0`)** | `/bastion illum [force]`：消耗 `20` 銅幣（冷卻 60 秒）為全隊提供 60 秒夜視並高光標記基地 96m 內存活敵軍 20 秒。 |
| 4 | **Bastion 指令中樞索引（Bastion Command Hub Index）** | 低 | **本版實作 (`v0.54.0`)** | `/bastion hub`：依戰鬥／防禦／後勤／偵察分類回傳精簡高頻 `/bastion` 指令速查面板。 |
| 5 | **前哨自動砌牆修繕無人機（Outpost Auto-Masonry Drone）** | 中 | **延後至 `v0.55.0`** | 連動前哨修復與基地結構維護排程。 |
| 6 | **全防線 EMP 衝擊力場（EMP Shockwave Dome）** | 中–高 | **延後至 `v0.55.0`** | 核心周邊短時間癱瘓並擊退高速突進敵軍與轟炸工兵。 |

### 2. `v0.54.0` 新增檔案、驗證修正與完整驗收結果
- **實作檔**：[`starfall_mod_v054_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v054_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v054_verify` ＋ 同步修正 `v039_spawn` 敵軍戰線距友軍從剛好 `44.0m` 臨界距放寬至 `52m`，消除 `laneFollowersSteered=3` 邊界抖動）。
- **三道靜態閘門**：`build_pack.py`（`overrides=542`）、`ci_check.py`（`id_refs_checked=3688, sb_keys_checked=311, js_no_undef_checked=28, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速探針預檢（`--mode fast --probes state,v052_verify,v053_verify,v054_verify`）**：`ok=True`（`cold_boot` 41.781s），四組探針皆為 `ok=True`。
- **完整 124 測項 E2E ＋ RTX 4090 1080p 視覺 QA（`--mode full`）**：
  - 總耗時 **`556.81s`（9 分 17 秒）**，`ok=True`，**`PASS=123/124`**、`FAIL_BASELINE_V0220=1`、`FAIL_HARNESS=0`、`FAIL_REGRESSION=0`（`v39_pf.laneFollowersSteered=4, stressOk=True`）。
  - **S5 4090 視覺 QA**：`15/15` 截圖全數通過 OpenCV 缺貼圖檢查＋`qwen2.5vl:7b` VLM 審查（`gl_65539=0, missing_assets=0, kubejs_error_count=0, vlm_overlap_sec=26.77, guardrail_19.ok=True`），新鮮截圖（`17` 張＋報告共 `18` 檔）已歸檔至 `%LOCALAPPDATA%\TaskMonitor\Shared_Data\vqa_archive\v0.54.0\`。
  - **`D:\server` 完整性檢查**：`ok=True`（`immutable_checked=461, region_count=29->29, diffs=[]`）。

---

# Starfall Bastion v0.53.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.53.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.53.0 創意發想、複雜度評估與實作明細（Fast Verification Cycle）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **聲學誘餌信標（Acoustic Decoy Beacon）** | 中–高 | **本版實作 (`v0.53.0`)** | `/bastion decoy [force]`：消耗 `35` 銅幣（冷卻 60 秒）架設 20 秒低頻聲波信標，將 32m 內敵軍推向熱點並高光標記。 |
| 2 | **發電廠緊急併聯過載（Power Plant Emergency Surge）** | 低–中 | **本版實作 (`v0.53.0`)** | `/bastion grid_surge [force]`：消耗 `50` 銅幣（冷卻 120 秒）立即清除停電狀態、啟動 60 秒備用電池並搶修發電廠耐久 `+25%`（上限 100%）。 |
| 3 | **戰術裝甲板空投（Tactical Armor Plate Surge）** | 低 | **本版實作 (`v0.53.0`)** | `/bastion armor_drop [force]`：消耗 `40` 銅幣（冷卻 90 秒）為全隊提供 30 秒 傷害吸收 II＋抗性＋抗火 防護。 |
| 4 | **防線戰備稽核評分（Perimeter Readiness Audit）** | 低 | **本版實作 (`v0.53.0`)** | `/bastion audit`：依核心耐久、四門耐久、MFFS 建造、電網未停電與前哨協同計算 0–100 戰備評分（`sb_audit_score`）。 |
| 5 | **敵方主堡軌道齊射支援（Citadel Siege Orbital Salvo）** | 高 | **延後至 `v0.54.0`** | 納入下一第 3 版隨完整 124 測項＋RTX 4090 視覺驗收進行整合。 |
| 6 | **載具緊急空運吊掛救援（Emergency Field Vehicle Airlift）** | 中–高 | **延後至 `v0.54.0`** | 將基地周邊受困載具緊急空運回停機坪整補，排入 `v0.54.0` Full QA。 |

### 2. `v0.53.0` 新增檔案與驗證結果
- **實作檔**：[`starfall_mod_v053_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v053_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（`_sb_p40 === 36` 誘餌吸引與指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v053_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=541`）、`ci_check.py`（`id_refs_checked=3688, sb_keys_checked=302, js_no_undef_checked=27, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速實機驗證（`--mode fast --probes state,v052_verify,v053_verify`）**：`ok=True`（`cold_boot` 43.234s），`v052_verify` 與 `v053_verify`（`decoyOk=True, gridSurgeOk=True, armorDropOk=True, auditOk=True`）皆為 `ok=True`，`D:\server` 完整性檢查 `ok=True`（`immutable_checked=461`）。

---

# Starfall Bastion v0.52.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.52.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.52.0 創意發想、複雜度評估與實作明細（Fast Verification Cycle）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **前哨自動防禦砲塔中繼（Outpost Automated Defense Turret Relay）** | 中–高 | **本版實作 (`v0.52.0`)** | `/bastion turret_relay [status\|fire\|force]`：花費 `30` 銅幣（冷卻 40 秒）聯動至多 4 座已載入友軍前哨的防禦火網，對前哨 32m 內敵軍實施電弧齊射。 |
| 2 | **義體超頻爆發模組（Cybernetic Implant Overclock Burst）** | 中 | **本版實作 (`v0.52.0`)** | `/bastion overclock [force]`：消耗 `65` 銅幣（冷卻 120 秒）為全隊施加 25 秒 速度 II / 急迫 II / 力量 I / 夜視 戰鬥超頻。 |
| 3 | **戰地工程搶修空投（Field Engineer Instant Fortify）** | 低–中 | **本版實作 (`v0.52.0`)** | `/bastion bunker_drop [force]`：消耗 `45` 銅幣（冷卻 90 秒）為四門緊急搶修 `+15%` HP、MFFS 回充 `+200 HP` 並強化 48m 內友軍守衛抗性。 |
| 4 | **基地後勤與經濟即時總覽（Base Logistics Snapshot）** | 低 | **本版實作 (`v0.52.0`)** | `/bastion logistics`：彙總團隊總銅幣、友軍前哨數、運輸班次、分紅獎金池與 AE2 / 砲塔網路階級。 |
| 5 | **聲學誘餌信標（Acoustic Decoy Beacon）** | 中–高 | **延後至 `v0.53.0`** | 吸引防線外敵軍聚集指定熱點，搭配砲塔或轟炸集中清理。 |
| 6 | **敵方主堡軌道齊射支援（Citadel Siege Orbital Salvo）** | 高 | **延後至 `v0.54.0`** | 排入第 3 版（`v0.54.0`）隨完整 124 測項＋RTX 4090 視覺驗收里程碑一併實測。 |

### 2. `v0.52.0` 新增檔案與驗證結果
- **實作檔**：[`starfall_mod_v052_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v052_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v052_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=540`）、`ci_check.py`（`id_refs_checked=3688, sb_keys_checked=291, js_no_undef_checked=26, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速實機驗證（`--mode fast --probes state,v051_verify,v052_verify`）**：`ok=True`（`cold_boot` 43.36s），`v051_verify` 與 `v052_verify`（`relayOk=True, overclockOk=True, bunkerOk=True, logisticsOk=True`）皆為 `ok=True`，`D:\server` 完整性檢查 `ok=True`（`immutable_checked=461`）。

---

# Starfall Bastion v0.51.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.51.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.51.0 創意發想、複雜度評估與實作明細（Full 124-Case + 4090 Visual QA Milestone）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **裝甲補給護航車隊 v2（Armored Supply Convoy Escort v2）** | 高 | **本版實作 (`v0.51.0`)** | `/bastion convoy [status\|start\|complete\|force]`：三段式路線推進（每 400 tick 前進一段），完成護航後發放 `+140` 銅幣＋`+128` 9mm 虛擬彈藥。 |
| 2 | **軌道雷射防空網（Orbital Laser Anti-Air Grid）** | 中–高 | **本版實作 (`v0.51.0`)** | `/bastion aa_grid [status\|sweep\|force]`：消耗 `40` 銅幣（冷卻 30 秒）掃描 140m 高空／飛行敵軍，發射光束並造成 16 魔法傷害。 |
| 3 | **全隊緊急彈藥空投（Emergency Squad Ammo Resupply Drop）** | 低–中 | **本版實作 (`v0.51.0`)** | `/bastion ammo_drop [force]`：消耗 `55` 銅幣（冷卻 90 秒）為全隊直接補充 `+120` 9mm、`+60` 5.56、`+32` 7.62 虛擬彈藥。 |
| 4 | **防線 DEFCON 威脅評估（Perimeter DEFCON Threat Assessment）** | 低 | **本版實作 (`v0.51.0`)** | `/bastion threat`：依核心血量比、血月／無盡模式與核心 96m 內存活敵軍數計算 DEFCON 1–5 警戒等級（`sb_threat_defcon`）。 |
| 5 | **前哨自動防禦砲塔中繼（Outpost Automated Defense Turret Relay）** | 中–高 | **延後至 `v0.52.0`** | 連動友軍前哨與砲塔防空火網，支援 `/bastion turret_relay`。 |
| 6 | **義體超頻爆發模組（Cybernetic Implant Overclock Burst）** | 中 | **延後至 `v0.52.0`** | 消耗銅幣於短時間內倍增已裝配義體戰鬥屬性。 |

### 2. `v0.51.0` 新增檔案與完整驗收結果
- **實作檔**：[`starfall_mod_v051_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v051_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（`_sb_p40 === 36` 護航推進與指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v051_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=539`）、`ci_check.py`（`id_refs_checked=3688, sb_keys_checked=282, js_no_undef_checked=25, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速探針預檢（`--mode fast --probes state,v049_verify,v050_verify,v051_verify`）**：`ok=True`（`cold_boot` 42.234s），四組探針皆為 `ok=True`。
- **完整 124 測項 E2E ＋ RTX 4090 1080p 視覺 QA（`--mode full`）**：
  - 總耗時 **`556.44s`（9 分 16 秒）**，`ok=True`，**`PASS=123/124`**、`FAIL_BASELINE_V0220=1`、`FAIL_HARNESS=0`、`FAIL_REGRESSION=0`。
  - **S5 4090 視覺 QA**：`15/15` 截圖全數通過 OpenCV 缺貼圖檢查＋`qwen2.5vl:7b` VLM 審查（`gl_65539=0, missing_assets=0, kubejs_error_count=0, vlm_overlap_sec=26.58, guardrail_19.ok=True`），新鮮截圖（`17` 張＋報告共 `18` 檔）已歸檔至 `%LOCALAPPDATA%\TaskMonitor\Shared_Data\vqa_archive\v0.51.0\`。
  - **`D:\server` 完整性檢查**：`ok=True`（`immutable_checked=461, region_count=29->29, diffs=[]`）。

---

# Starfall Bastion v0.50.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.50.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.50.0 創意發想、複雜度評估與實作明細（Fast Verification Cycle）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **天候護盾引雷轉能器（Weather Shield Lightning Redirector）** | 中–高 | **本版實作 (`v0.50.0`)** | `/bastion redirector [status\|pulse\|force]`：在天候護盾上線且非晴朗天候時自動每 10 秒將雷電導向敵軍（最多 6 隻、12 魔傷），並為 MFFS 護盾回充 `+150 HP`。 |
| 2 | **戰地醫療無人機（Field Medevac Drone）** | 低–中 | **本版實作 (`v0.50.0`)** | `/bastion medevac [force]`：花費 `45` 銅幣（冷卻 90 秒）為全隊恢復滿血、透過 Java 熱路徑清除毒素／凋零／虛弱／緩速／黑暗負面狀態並施加 12 秒再生＋傷害吸收。 |
| 3 | **戰線分紅獎金池（Squad Bounty Dividend Pool）** | 低 | **本版實作 (`v0.50.0`)** | `/bastion dividend [status\|payout\|force]`：每次擊殺敵軍自動累積 `+5` 銅幣進公共獎金池（上限 `2000`），執行發放後均分全隊（`_sb_onV050HostileDeath`）。 |
| 4 | **智慧雷區即時重裝（Smart Minefield Instant Rearm）** | 低–中 | **本版實作 (`v0.50.0`)** | `/bastion minefield_rearm [force]`：花費 `50` 銅幣（冷卻 120 秒）一鍵重置所有地雷冷卻與方塊並保留既有 `sb_minefield_kills` 紀錄。 |
| 5 | **裝甲補給護航車隊 v2（Armored Supply Convoy Escort v2）** | 高 | **延後至 `v0.51.0`** | 納入下一第 3 版隨完整 124 測項＋RTX 4090 視覺驗收進行總整合與 1080p 實機檢視。 |
| 6 | **軌道雷射防空網（Orbital Laser Anti-Air Grid）** | 中–高 | **延後至 `v0.51.0`** | 鎖定高空飛行襲擊單位（幻翼／飛行特感），排入 `v0.51.0` 完整驗收週期。 |

### 2. `v0.50.0` 新增檔案與驗證結果
- **實作檔**：[`starfall_mod_v050_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v050_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（擊殺獎金池 Hook、`_sb_p40 === 36` 與指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v050_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=538`）、`ci_check.py`（`id_refs_checked=3684, sb_keys_checked=272, js_no_undef_checked=24, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速實機驗證（`--mode fast --probes state,v049_verify,v050_verify`）**：`ok=True`（`cold_boot` 42.563s），`v049_verify` 與 `v050_verify`（`redirectorOk=True, medevacOk=True, dividendOk=True, mineRearmOk=True`）皆為 `ok=True`，`D:\server` 完整性檢查 `ok=True`（`immutable_checked=461`）。

---

# Starfall Bastion v0.49.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.49.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.49.0 創意發想、複雜度評估與實作明細（Fast Verification Cycle）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **前哨後勤運輸機自動調撥（Outpost Logistics Shuttle）** | 中 | **本版實作 (`v0.49.0`)** | `/bastion shuttle [status\|dispatch\|force]`：依控制友軍前哨數發放 `owned*12` 銅幣，若已解鎖 B1 AE2 同步注入 `owned*4` 鐵錠（冷卻 120 秒）。 |
| 2 | **防線士氣逆境空投補給（Adaptive Comeback Supply Drop）** | 中 | **本版實作 (`v0.49.0`)** | `/bastion comeback [status\|claim\|force]`：核心低於 50% 或城門破防時解鎖領取，全隊獲得 `+75` 銅幣、`+96` 9mm 虛擬彈藥與 20 秒抗性／再生。 |
| 3 | **戰術雷達全向掃描（Tactical Radar Recon Pulse）** | 低 | **本版實作 (`v0.49.0`)** | `/bastion radar [force]`：消耗 `25` 銅幣掃描方圓 128m 敵軍數量、空中單位與東西南北方位分布，並施加 16 秒高光標記。 |
| 4 | **核心緊急神盾過載（Core Emergency Aegis Overcharge）** | 低–中 | **本版實作 (`v0.49.0`)** | `/bastion aegis [force]`：消耗 `80` 銅幣（冷卻 4 分鐘）緊急修復核心 `+15%` 生命並展開 30 秒神盾防護場，同步刷新核心 BossBar。 |
| 5 | **天候護盾引雷轉能器（Weather Shield Lightning Redirector）** | 中–高 | **延後至 `v0.50.0`** | 連動 `sb_ct_weather_shield` 與 `sb_weather_state`，於惡劣天候下轉化為基地防護與資源紅利。 |
| 6 | **裝甲補給護航車隊 v2（Armored Supply Convoy Escort v2）** | 高 | **延後至 `v0.51.0`** | 複雜的多波護航路徑＋敵軍伏擊邏輯，排入下一版完整 124 測項＋4090 視覺驗收里程碑。 |

### 2. `v0.49.0` 新增檔案與驗證結果
- **實作檔**：[`starfall_mod_v049_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v049_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（城門破防 Hook、`_sb_p40 === 36` 與指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v049_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=537`）、`ci_check.py`（`id_refs_checked=3682, sb_keys_checked=262, js_no_undef_checked=23, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速實機驗證（`--mode fast --probes state,v048_verify,v049_verify`）**：`ok=True`（`cold_boot` 42.875s），`v048_verify` 與 `v049_verify`（`shuttleOk=True, comebackOk=True, radarOk=True, aegisOk=True`）皆為 `ok=True`，`D:\server` 完整性檢查 `ok=True`（`immutable_checked=461`）。

---

# Starfall Bastion v0.48.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.48.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.48.0 創意發想、複雜度評估與實作明細（Full 124-Case + 4090 Visual QA Milestone）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **無盡血月模式與主堡多階段首領（Endless Blood Moon）** | 高 | **本版實作 (`v0.48.0`)** | `/bastion endless <status\|enable\|disable>`：夜間強制血月並強化主堡首領（抗性＋力量），破曉累計波次與紀錄並發放 `120 + 25*wave` 銅幣紅利（Day > 120 亦自動啟動）。 |
| 2 | **載具緊急彈射座椅與自動降落傘（Vehicle Eject Seat）** | 中–高 | **本版實作 (`v0.48.0`)** | `/bastion eject [force]` ＋ `EntityEvents.beforeHurt` 致死自動彈射：搭乘 `superbwarfare:*` 載具瀕死或手動觸發時脫離載具上拋並附加緩降（16s）、抗性與傷害吸收。 |
| 3 | **戰術精準轟炸（Tactical Precision Barrage）** | 中 | **本版實作 (`v0.48.0`)** | `/bastion barrage [force]`：花費 `95` 銅幣（冷卻 3 分鐘）呼叫三波 22m 精準覆蓋打擊（高光＋14 魔法傷害，零方塊破壞、不傷友軍）。 |
| 4 | **指揮官戰報總覽與軍階（Bastion Combat Digest）** | 低 | **本版實作 (`v0.48.0`)** | `/bastion digest`：整合連殺峰值、HVT 擊破、零破防夜、無人機指令、補給與無盡波次計算戰功分與軍階（新兵／士官長／戰術指揮官／星墜元帥）。 |
| 5 | **前哨後勤運輸機自動調撥（Outpost Logistics Shuttle）** | 中 | **延後至 `v0.49.0`** | 與前哨協同 Tier 2+ 串接，定期把前哨產出直轉 B1 基地金庫或 AE2。 |
| 6 | **防線士氣逆境空投補給（Adaptive Comeback Drop）** | 中 | **延後至 `v0.49.0`** | 核心或城門危急損血時自動觸發低冷卻緊急物資支援。 |

### 2. `v0.48.0` 新增檔案與完整驗收結果
- **實作檔**：[`starfall_mod_v048_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v048_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（`beforeHurt` 瀕死彈射、`_sb_p40 === 36`、指令註冊）與 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v048_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=536`）、`ci_check.py`（`id_refs_checked=3680, sb_keys_checked=252, js_no_undef_checked=22, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速探針預檢（`--mode fast --probes state,v046_verify,v047_verify,v048_verify`）**：`ok=True`（`cold_boot` 42.0s），三版探針皆為 `ok=True`。
- **完整 124 測項 E2E ＋ RTX 4090 1080p 視覺 QA（`--mode full`）**：
  - 總耗時 **`553.94s`（9 分 14 秒）**，`ok=True`，`PASS=122/124`、`FAIL_BASELINE_V0220=2`、`FAIL_HARNESS=0`、`FAIL_REGRESSION=0`。
  - **S5 4090 視覺 QA**：`15/15` 截圖全數通過 OpenCV 缺貼圖檢查＋`qwen2.5vl:7b` VLM 審查（`gl_65539=0, missing_assets=0, kubejs_error_count=0, vlm_overlap_sec=26.94, guardrail_19.ok=True`），新鮮截圖（`17` 張＋報告共 `18` 檔）已歸檔至 `%LOCALAPPDATA%\TaskMonitor\Shared_Data\vqa_archive\v0.48.0\`。
  - **`D:\server` 完整性檢查**：`ok=True`（`immutable_checked=461, region_count=29->29, diffs=[]`）。

---

# Starfall Bastion v0.47.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.47.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.47.0 創意發想、複雜度評估與實作明細（Fast Verification Cycle）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **CelesTech 自主巡邏無人機編隊（Autonomous Patrol Wing）** | 中 | **本版實作 (`v0.47.0`)** | `/bastion drone <status\|guard\|patrol\|hunter>` 切換巡邏姿態（抗性／速度／力量＋加速），由 `_sb_tickDroneWing` 於基地 110m 內自動增益 `sb_ct_drone`。 |
| 2 | **砲塔一鍵彈藥與電力補給（Turret Ammo & Power Resupply）** | 低 | **本版實作 (`v0.47.0`)** | `/bastion turret resupply [force]`：消耗 `35` 銅幣（冷卻 60 秒）一次搶修全基地 140m 內玩家砲塔血量、補滿 `4000` FE 並解除待機模式。 |
| 3 | **戰術信號彈（Tactical Flare Beacon）** | 中 | **本版實作 (`v0.47.0`)** | `/bastion flare <rally\|strike> [force]`：`rally`（`40` 銅幣）治療並增益 24m 友軍與玩家；`strike`（`75` 銅幣）高光虛弱並以魔法衝擊波打擊 20m 敵軍。 |
| 4 | **前哨補給線協同（Outpost Supply Line Synergy）** | 低–中 | **本版實作 (`v0.47.0`)** | `/bastion synergy` 依控制友軍前哨數量（Tier 1: 1–2、Tier 2: 3–4、Tier 3: 5+）提供基地光環增益與每日黎明後勤紅利（`+15/+35/+60` 銅幣）。 |
| 5 | **無盡血月模式與主堡多階段首領** | 高 | **延後至 `v0.48.0`** | 併入第 3 版隨完整 124 測項＋4090 1080p 視覺驗收進行總測試。 |
| 6 | **載具緊急彈射座椅與自動降落傘** | 中–高 | **延後至 `v0.48.0`** | 涉及載具卸離與緩降觸發整合，留待第 3 版整合驗收。 |

### 2. `v0.47.0` 新增檔案與驗證結果
- **實作檔**：[`starfall_mod_v047_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v047_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（`_sb_p40 === 36` 與指令註冊）及 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v047_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=535`）、`ci_check.py`（`id_refs_checked=3679, sb_keys_checked=243, js_no_undef_checked=21, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速實機驗證（`--mode fast --probes state,v046_verify,v047_verify`）**：`ok=True`（`cold_boot` 40.766s），`v046_verify` 與 `v047_verify`（`droneOk=True, resupplyOk=True, flareOk=True, synergyOk=True`）皆為 `ok=True`，`D:\server` 完整性檢查 `ok=True`（`immutable_checked=461`）。

---

# Starfall Bastion v0.46.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.46.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 零、v0.46.0 創意發想、複雜度評估與實作明細（Fast Verification Cycle）

### 1. 本版 6 項點子與複雜度決策表

| # | 點子與機制 | 實作複雜度 | 決策 | 說明 / 模組歸屬 |
| --- | --- | --- | --- | --- |
| 1 | **連殺激勵與戰術狂潮（Killstreak Momentum）** | 低 | **本版實作 (`v0.46.0`)** | 12 秒窗口累積擊殺，於 `10 / 25 / 50` 連殺發放速度/挖掘/再生/吸收增益與 `15 / 40 / 100` 銅幣。 |
| 2 | **動態高價值目標懸賞（Dynamic HVT Bounty）** | 低–中 | **本版實作 (`v0.46.0`)** | Day 2+ 夜晚自動於防線外標記發光 `[通緝 HVT] 敵軍高價值目標`（`sb_hvt_target`），擊破賞 `80` 銅幣；附 `/bastion hvt [status\|spawn]`。 |
| 3 | **防線緊急超頻（Emergency Perimeter Overdrive）** | 中 | **本版實作 (`v0.46.0`)** | `/bastion overdrive [force]`：花費 `60` 銅幣（冷卻 5 分鐘），立即搶修四門 `+25%` 生命、對門前 10m 敵軍施放電磁擊退並持續 45 秒強化友軍守衛。 |
| 4 | **黎明零破防獎勵（Dawn Zero-Breach Bonus）** | 低 | **本版實作 (`v0.46.0`)** | 夜間核心與四門未曾破防/受損時，於破曉自動發放 `50` 銅幣防守紅利、修復四門微損 `+15%` 並累計 `sb_zero_breach_nights`。 |
| 5 | **CelesTech 自主巡邏無人機編隊（Autonomous Patrol Wing）** | 中 | **延後至 `v0.47.0`** | 整合 `/bastion drone <guard\|patrol\|hunter>` 與編隊 AI 巡邏排程。 |
| 6 | **無盡血月模式與主堡多階段首領** | 高 | **延後至 `v0.48.0`** | 涉及第 120 天後無限波次與 Boss 階段切換，留待第 3 版隨完整 124 測項 + 4090 視覺驗收一併推進。 |

### 2. `v0.46.0` 新增檔案與驗證結果
- **實作檔**：[`starfall_mod_v046_systems.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_mod_v046_systems.js)、[`starfall_bastion_core.js`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/01_blueprint/manual_overrides/kubejs/server_scripts/starfall_bastion_core.js)（含 `sb_hvt_target` 生成標籤豁免）與 [`probe_bridge.py`](file:///f:/MC_Modpack_Factory/packs/2026_Starfall_Bastion/tests_e2e/probe_bridge.py)（`v046_verify`）。
- **三道靜態閘門**：`build_pack.py`（`overrides=534`）、`ci_check.py`（`id_refs_checked=3676, sb_keys_checked=236, js_no_undef_checked=20, soft_locks=0`）、`run_e2e.py --mode static`（`ok=True, files=16, errors=0`）。
- **快速實機驗證（`--mode fast --daemon-serve --probes state,v046_verify`）**：`ok=True`（`cold_boot` 41.516s），`v046_verify` 四項子驗證全數通過（`ksOk=True, hvtOk=True, odOk=True, dawnOk=True, spawnedHvt=True, hvtFound=True`），`D:\server` 完整性檢查 `ok=True`（`immutable_checked=461`）。

---

# Starfall Bastion v0.45.0 階段成果報告與下階段提案

> 更新時間：2026-12-03｜建置版本：**`v0.45.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`139`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`

---

## 一、v0.45.0 已實作項目（自動化驗收兩階段大提速 Phase 1–2 ＋ 熱修復）

### 1. Phase 1：全量 E2E 瘦身與 3 道靜態盲區閘門（19m → 9m56s）
- **世界快照雜湊解耦**（`tests_e2e/server_manager.py`）：僅對種子、礦物／結構定義、datapacks 與世界生成 JS/Java 雜湊，純戰鬥／UI／商店腳本異動 100% 重用既有 `.mca` 快照。
- **3 道靜態盲區閘門**（`tools/preflight_lint.py`）：`modid:id` 註冊存在性（`3,673` 處）、`sb_*` 跨檔讀寫一致性（`222` 鍵）與 KubeJS 零未定義變數掃描（`19` 支腳本）。
- **S5 4090 VLM 平行重疊 ＋ 雙伺服器合併拓樸**（`tests_e2e/run_e2e.py`、`visual_qa.py`）：`--mode full` 壓縮至 **`596.36s`（9m 56s）**，`PASS=122/124`、`FAIL_REGRESSION=0`。

### 2. Phase 2：`--mode fast` 常駐熱重載開發通道（`10.9s` 熱驗證）
- **`tests_e2e/run_e2e.py --mode fast`**（Port `25578` / RCON `25588`）：純 reload-safe `server_scripts/*.js` 變更走 RCON `kubejs reload server_scripts`（實測 **`10.906s`**），其餘設定／世界生成腳本／Java 變更自動退回 `cold_boot`，滿 10 次或腳本報錯觸發斷路器自動重啟測試 JVM；同步升級 `_engine/qa_pipeline/headless_runner.py --mode reload` 為常駐 daemon 管理。

---

## 二、v0.44.0 前期重點回顧（Phase 7 EntityCulling 客戶端調優 / 40-Tick 分相平衡＋4 項基地設施與主堡防空原生 Java 熱路徑）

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
