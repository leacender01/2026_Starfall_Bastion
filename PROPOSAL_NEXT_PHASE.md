# Starfall Bastion v0.32.0 階段成果報告與 v0.33.0 下階段提案

> 更新時間：2026-12-02｜建置版本：**`v0.32.0`**（MC 1.21.1 / NeoForge 21.1.268）｜模組總數：**`129`**｜側掛 `starfall_structurize_bridge-1.0.0.jar`（`sha1=fcd299cd7741453ae3dbe2935f17bee7a8618619`）

---

## 一、v0.32.0 已實作項目與隔離伺服器實測數據

### 1. 點子 T：MFFS 城門力場護盾 ＋ 零誤傷 SecurityCraft 智慧雷區（`starfall_mod_v032_systems.js`＋`starfall_bastion_core.js`）
- 新增司令官 `core_expand` 擴建項目 **`mffs_gate_shield`**：於基地東北陣列放置 `mffs:projector`、`mffs:fortron_capacitor`、`mffs:coercion_deriver`，啟用 **`2000 HP`** 能量力場護盾。有電時優先於 `_sb_damageBaseGate` 吸收傷害（每次回充 `+100 HP / 40t`）。
- 新增 **`security_minefield`**：於四方城門柱掛載 `securitycraft:alarm` 並在門外 5 格部署 **`12` 組** 敵我識別感應雷（`securitycraft:portable_radar`＋強化鐵塊底座），僅針對 `_sb_isHostileEnemy && !_sb_isFriendlyDefender` 引爆（嚴格遵守設計紅線 #5 零友傷），觸發後自動裝填。
- `T1-B5` 隔離服實測：`bShield=True`, `bMine=True`, `northHpBefore=1400 -> northHpAfter=1400`（護盾 100% 吸傷），`shieldHp: 2000 -> 1750`, `shieldAbsorbed=250`, `mfCount=12`；且 `T1-C1` 無護盾裸門測試 `1400 -> 1350` 同步 `PASS`。

### 2. 點子 U：Tempad 前線時間門傳送網路（`/bastion tp`）
- 新增司令官 `core_expand` 擴建項目 **`tempad_network`**：於基地東南平台建置 `tempad:timedoor_projector`、`tempad:workstation`、`tempad:chronomark`。
- 新增 `/bastion tp <list|core|outpost [編號]|miner [礦點ID]>`：隨時支援核心緊急撤退（回血 + 清除緩速與失明）、友軍前哨增援與礦機巡檢。
- `T1-B5` 隔離服實測：`bTp=True`, `tpCoreOk=True`, `uses=1`, `distToCore=2.83`。

### 3. 點子 W：SE 停機坪載具自動維修整補網 ＋ `armored_push` 裝甲合約（`starfall_mod_day_contracts.js`）
- 基地升至 Lv4（或解鎖載具官）且供電正常時，每 `40t` 自動掃描 SE 停機坪 `(cx+14, cy, cz+35)` 半徑 9 格內 `superbwarfare:*` 載具，自動治療 **15% 最大 HP** 與補滿電能；站上停機坪的人員低於 192 發時自動補給 `+16` 發 9mm 虛擬彈藥。
- 新增白天戰術合約 **`/bastion contract accept armored_push`**：於戰線推進區生成 6 名重裝突擊體，殲滅後頒發 `+260` 銅幣＋合金＋`superbwarfare:ammo_box`＋`2× armor_plate`。
- `T1-B5` 隔離服實測：`vehType=superbwarfare:lav_150`, `vehBefore=135 -> vehAfter=175.5`, `repairs=1`, `armOk=True`, `armType=armored_push`, `armGoal=6`。

### 4. 點子 X：CelesTech 全域軌道研發 ＋ 全 6 章 FTB Quests 現代化
- 新增 **`/bastion research <list|miner_yield|turret_overclock|guard_augments>`** 與商店對應項目（消耗 `2× celestech:rocket_part` 或 `telemetry_chip_1`），分別解鎖 **礦機產量 ×2**、**砲塔傷害 +35% 且齊射 +1 目標**、**友軍衛兵常駐抗性 I＋迅捷 I**，並提供防具商高階神經護目鏡折價。
- 全面重寫 `01_blueprint/chapters/ch00_onboarding.json`–`ch05_tier5_blackhole_nuke.json` 全 6 章任務描述，與 CS 購買選單、`[F1]`、虛擬系統、戰術手機 2.0、CelesTech／AE2 三階、MFFS、Tempad 與停機坪系統完全對齊。
- `T1-B5` 隔離服實測：`res=[True, True, True]`；`build_pack`、`gen_symbol_map`、`ci_check`、`economy_sim` 全數 `PASS`。

### 5. Live 實戰 11 項急診修復（已全部編譯進 `v0.32.0` 待驗收上線）
1. **戰線高低差與爬坡梯**（`starfall_mod_warfront.js`）：前哨入口自動鋪設 3 格寬緩坡斜道＋外牆爬梯與山壁削平，道路終端平滑銜接窗口擴張至 `_remSteps <= 26` 且陡階兩側自動補梯。
2. **前哨核心柱／寶箱防爆 ＋ 哨站內緩慢自動修復**（`starfall_mod_warfront.js`＋`starfall_bastion_core.js`）：爆炸後保護前哨旗柱與 Lootr 寶箱不被炸成浮空殘骸；站進友好前哨 18m 內且敵人少時以 `4 格/秒` 自動緩慢修補，奪回瞬間補修 120 格。
3. **前期武器解鎖加速**（`starfall_mod_shops.js`）：Day 1 軍需官 `qm_defense` 即提供 `M4A1`、`AK-47`、`M700` 與 `.308` 彈藥，重武商解鎖門檻降至 Wall Lv2。
4. **幽靈遠距殭屍吼聲靜音**（`config/zombieawareness/Features.toml`）：關閉 `noisyZombies`、`soundAlerts`、`soundInvestigates` 與相關音量，消除空曠無怪時的假殭屍吼叫。
5. **TaCZ 空包彈／連射無傷害修正**（`config/tacz-server.toml`＋`StarfallVirtualAmmo.java`）：關閉 `ServerShootNetworkCheck`／`ServerShootCooldownCheck` 誤殺；新增換彈 `4500ms` 主手鎖護欄與虛擬彈藥頻率節流（`% 5`）。
6. **8 大商店 NPC 右鍵直進 CS 購買選單**（`StarfallStructurizeBridge.java`）：以 `EventPriority.HIGHEST` ＋ `180ms` 防抖攔截互動事件直開各店員對應 CS 分頁，跳過 EasyNPC 對話分類層。
7. **伺服器 Tick 錯峰分流與即時領槍同步**（`starfall_bastion_core.js`＋`starfall_mod_warfront.js`＋`starfall_mod_shops.js`）：17 項重型 Tick 系統拆成 `% 40` 六組相位（`0,8,16,24,32,36`），造路單刻預算 `48 -> 16`，買槍當下立即 `inventory.setChanged()`＋`broadcastChanges()`＋`StarfallVirtualAmmo.syncPlayer()`。
8. **苦力怕碎片禁炸建築方塊**（`StarfallStructurizeBridge.java`）：攔截 `mutantmonsters:creeper_shard` 爆炸並清空 `affectedBlocks()`，保留怪物傷害但禁止破壞基地／前哨方塊或白嫖鐵磚。
9. **孤立礦點柱四面補梯 ＋ 舊檔自動補建**（`starfall_bastion_core.js`＋`starfall_mod_miners_worldgen.js`）：水中與峭壁表面礦脈／Ring 2／Ring 3 礦點柱四面自動從水面或地面架設 `minecraft:ladder`，並於升版後透過 `sb_v032_ladders_applied` 對現有 `D:\server\world` 自動補梯與哨站斜坡。（另確認包內目前 128 模組尚無獨立爬牆模組，可依玩家意願另行選配 `ParCool!` 或 `Wall-Jump! TXF`）。
10. **連點買子彈不再被 `disconnect.spam` 踢出**（`StarfallHoloNetwork.java`＋`StarfallClientCommands.java`）：新增可選 C2S 通道 `starfall_structurize_bridge:ui_command`（保持版本號 `"4"` 向後相容，並檢核僅允許 `bastion ` 指令與字元安全後於伺服端直接派發），將 4 個客戶端 GUI 指令改走自訂封包，完全繞開原版非 OP `chatSpamTickCount`。
11. **降低 Sound Physics Remastered 過度迴音**（`config/sound_physics_remastered/soundphysics.properties`）：將 `reverb_gain` 調至 `0.18`、`default_block_reflectivity=0.18`、`reverb_distance=0.6`、`environment_evaluation_ray_bounces=2`，並關閉環境音折射與無遮蔽折射，呈現乾淨俐落槍聲而不悶罐回音。
12. **敵營反推菁英反撲機制**（`starfall_mod_warfront.js`）：適度收斂我方戰線兵力上限 `[18,28,38,50,64]`，並於敵方據點 26m 內偵測到 `>= 2` 名我方衛兵時派出一支 `3–5` 名菁英反推部隊（衛道士隊長＋重甲掠奪者＋劫掠獸＋突變殭屍），殲滅滲透兵後沿路線反壓回我方哨站。
13. **新增爬牆模組 `Wall-Jump! TXF`**（`128 -> 129` 模組）：納入 `walljump-1.21.1-1.3.8-neoforge.jar`，預設啟用連續蹬牆、峭壁附著與階梯輔助，克服河流礦柱與陡峭山壁地形。
14. **初期槍械紅點與基礎倍鏡商店**（`starfall_mod_shops.js`）：軍需官新增 `qm_sights`（`基礎瞄具`）分頁，Day 1 即可以銅／鐵幣購入 Coyote 紅點、EOTech 552 全息、手槍紅點與 2× / 4× ACOG / 1-6× LPVO / 8× 瞄具。
15. **同型號槍械身上限持 1 把**（`starfall_mod_shops.js`＋`StarfallVirtualAmmo.java`）：商店購買與地面拾取／背包 Tick 全面檢核 `GunId`，每種型號槍械身上限持 1 把（可同時攜帶不同型號如手槍＋步槍＋狙擊槍），重複購買不扣款、重複撿起禁止、強行從箱子拿取則保留 1 把並將多餘副本退回地面。

### 6. 驗證與部署狀態（已略過 4090 視覺 QA）
- `build_sidecar` (`sha1=fcd299cd7741453ae3dbe2935f17bee7a8618619`)、`build_pack` (`overrides=522`)、`gen_symbol_map`、`ci_check` (`ast_checked=9, mods=129, soft_locks=0`)、`economy_sim` (`soft_locks=0`)、`run_e2e.py --mode static` (`16 files, errors=0`) 全數 `PASS`。
- 四層隔離服 E2E（`--no-real-client --baseline-policy warn`）全數 **`FAIL_REGRESSION = 0`**：
  - `Tier 1`：`47 / 47` 非實機項全過（含 `T1-B5` 點子 T/U/W/X + `Wall-Jump! TXF` + `qm_sights` + 限槍 4 項 + 敵營菁英反推，`T1-D3` 礦機全過）
  - `Tier 2`：`48 / 48` 非實機項全過
  - `Tier 3`：`7 / 7` 非實機項全過
  - `Tier 4`：`4 / 4` 非實機項全過
- 已將 `D:\server` 舊存檔備份後切換為 **全新世界 (`v0.32.0`)** 上線啟動、同步本機 Prism 實例，並完成 Git 提交與標籤推送。

---

## 二、v0.33.0 下階段提案方向

### A. 戰術手機 3.0：UI 深度視覺統一 ＋ Tempad / MFFS / 研發一鍵面板
- 依循 CelesTech 工業冷鋼 HUD 視覺語彙統一戰術手機與選單按鈕配置，直接在 `[戰術控制]` 與 `[MVP 戰報]` 納入 **Tempad 一鍵傳送（核心 / 友軍前哨 / 礦機）**、**MFFS 護盾即時電量／吸傷條** 與 **CelesTech 研發開關按鈕**，減少指令輸入需求。

### B. 沉浸音效與氛圍微調（現成模組調校，不新增 JAR）
- 目前包內已預裝 `sound-physics-remastered`（真實建築迴響與隔牆衰減）與 `ambientsounds`（環境風聲氛圍），可直接調優相關 config 參數，強化地堡內外槍戰迴響與夜襲警示氛圍。

### C. 賽後無盡屍潮挑戰模式（Endless Siege Mode）
- 在擊破敵方主堡勝利後，除 `/bastion campaign reset` 重玩外，另提供 `/bastion endless` 選項：保留現有堡壘、AE2、CelesTech 研發與載具，挑戰逐日指數升溫的無盡血月波次與 MVP 排行榜紀錄。
