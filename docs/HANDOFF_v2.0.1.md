# 交接：v2.0.1 星殞包玩家回報修正（2026-12-12，給雲端／下一位 Agent）

> 本檔為本次修正的**唯一交接來源**（桌機 `F:\MC_Modpack_Factory\HANDOFF_STATE.md` 有同內容摘要，但雲端看不到）。
> 分支：`fix/v2.0.1-playtest`（基於 `main` @ `0170ab4`）。**尚未合併 main、未打標籤、未發版；正式服 `D:\server` 未更新。**

## 1. 使用者原始需求（全部已實作）

| # | 需求 | 實作位置 |
|---|---|---|
| 1 | 野外建築不應在新基地範圍內 | `starfall_mod_base_structures.js`：`_sb_isInsideHqFootprint*`、`_sb_isBaseOwnedArchStamp`（`_sb_placeArchTemplate` 統一拒絕非基地模板；道路設施 `parts/road_*`/`road_portal_*`/`rb_*` 豁免）；`starfall_mod_miners_worldgen.js`：側翼 POI 選址改用基地完整佔地、`_sb_purgeFlankPoiInsideBase`（舊存檔已生成於基地內的 POI 於玩家靠近時清除並重蓋受影響基地模板＋封牆）。正式服存檔實例：`POI_1_AIRLIFT_0`（墜毀運輸機，相對核心 dx=-54,dz=+98）。 |
| 2 | 新基地外牆完整無缺口 | `_sb_sealBasePerimeter`（沿八角牆中線補模組接縫，高度取兩側牆頂較低者）、城門側軌 `_jambOffs=[-4,-3,3,4]`（core.js `_sb_buildCardinalGatePortal`）、`_sb_rebuildPerimeterSector` 升級城牆後補回城門樓＋portal＋封縫、舊存檔首次靠近自動封一次（`sb_wall_seal_ver`）。 |
| 3 | 補給車隊完整模型 | `StarfallLogisticsBridge.ensureConvoyTruckBody`：隱形駕駛＋14 件 block_display 卡車＋text_display 名牌，每 tick 同步轉向，孤兒車體清除。 |
| 4 | NPC 路徑除錯指令 | `/bastion debug npcpath [8-160|once|off|guard on|guard off]`、`/bastion debug wallseal`（core.js 指令樹；Java `StarfallRoadNav.debugCommand`）。 |
| 5 | 守軍沿道路行走 | `StarfallRoadNav`（Java）：對 `sb_cap_defender/sb_base_guard/sb_lane_*/sb_manifest_patrol` 驗證導航路徑節點是否在道路上，離路改走道路圖 Dijkstra 路線、離路拉回；HQ／哨站／主堡為豁免區。 |

## 2. 同時修掉的既有問題（多數源自 `73dccc0` 換上 148m 八角基地後的殘留）

- 夜襲：`_sb_getEffectiveOuterR` 移除 70m 上限；`_sb_getHostileScanR` 與 Java `StarfallServerHotpaths.hostileScanRadius()`＝max(144, outerR+64) 用於計數／上限／黎明撤退；`StarfallHordeSwarm.tickSwarm` 掃描框同步改用（**最後一項未驗證**，見下）。
- 主堡勝利：`StarfallCorridorBridge.isInsideEnemyCitadel` 豁免地表下 8 格禁挖（v2 主堡尖塔使 findSurfaceY 誤判）。
- CelesTech：建造與升級呼叫 `_sb_activateCelesTechMultiblock`＋未成型時 `construirEstructuraParaPruebas`（**仍未成型**，見下）。
- Phase 0 半徑統一 `_sb_getPhase0LockRadius`＝max(120, outerR+18)。
- MFFS 背景執行緒 CME 會整服崩潰 → mixin `MffsInterdictionThreadGuardMixin`。
- 基地建造 forceload 超過 256 區塊無效 → 分兩段＋建造後釋放。
- 測試／工具：城門與門口改「座標＋面向外推→道路資料→逐格可走性」驗證；CBC／佔領減速／Phase0／支路／天然礦石／v39 掃描半徑／v32 修復格／廢墟修復（AE2 合金）等探針改符合八角基地；`release.py --waive-visual`（使用者同意略過 GUI／VQA，無頭仍須 0 失敗）；測試服 `max-tick-time=600000`（測試專用同步 `_sb_confirmPhase1(...,true)` 超過 120s 看門狗）；`run_e2e.py --clean-tmp` 前保留 `artifacts/shard_logs/`；Colab delta 帶 `tacz` 冷指紋檔與 `entityculling.json`。

## 3. 驗證狀態（本機無頭 `run_e2e.py --mode tier1 --no-real-client --cases …`）

- PASS：T1-B7、T1-F1、T1-F2、T1-F7、T1-G1~G5（需依序跑）、T1-K1~K4、T1-K7、WF5-A2、WF5-A6、T2-E2、T2-F1、T2-G4、`wf5_mining_ruins_pois_verify` 單測。
- **未解決／未驗證（下一步）**：
  1. **CelesTech（T1-K6 / `v078_1_verify`）**：`pos=(cx-60,cy,cz-28) blk=celestech:penrose_engine BE=GeneradorBE isFormado=false`，無錯誤。下一步用 `formaDeEstructura().validar(level,pos,dir,true)` 取 `Multibloque$Resultado` 失敗原因；懷疑 v2 `base/reactor_plant_t*` NBT 佔用多方塊體積（CelesTech 0.601.4 無 `volumenModelo()`），需先依 `formaDeEstructura().caja(dir)` 清空。
  2. **T1-B8 `zeroWallClipOk=false`**：`sb_ambient_crew` 生成在基地內部建築牆內（例 (-48,72,54)，核心 (15,72,25)），與外牆封縫無關；查 v2 NBT 槽位 `npc_anchors` 是否落牆內／生成避牆。
  3. **T1-B5 `v39_pf` activeSquads=0**：已改 `StarfallHordeSwarm.tickSwarm` 掃描半徑，**尚未重跑驗證**（重跑 `--cases T1-B5`）。
  4. 全套回歸（`run_e2e.py --mode full-parallel` 無 GUI 部分）與 `tests_e2e/scenario_hot_update.py`（H0：先 `tools/build_pack.py` 刷新 build meta）。

## 4. 發版流程（需桌機；雲端只能做靜態檢查）

1. 修完上述 → 只跑對應 `--cases`（T1-G4 必須連同 T1-G1~G5）→ 全綠後跑全套無頭＋熱更新。
2. 合併 `fix/v2.0.1-playtest` → `main`，`00_pack_charter.json` 版本改 `2.0.1`，`CHANGELOG.md` 頂端已有 v2.0.1 段落。
3. `python tools/release.py --tag v2.0.1 --colab-verified --waive-visual`（注意：`--waive-visual` 目前只接受 `--colab-verified`；若用本機報告需調整）。
4. 正式服冷更新（0 人在線可直接、保留 `world/`）。

## 5. 雲端 Agent 限制

- 雲端／手機 Agent 無 Prism、無 RTX 4090、無法跑 E2E：只能 `python tools/ci_check.py` 與 `python tools/export_github_release.py --tag ci-check --out /tmp/dist_ci --packwiz-out /tmp/packwiz_ci --dry-run`；**不要自行打標籤發版**（見 `AGENTS.md`）。
- 側載 jar 由 `01_blueprint/sidecars/starfall_structurize_bridge/build_sidecar.py` 建置（需 JDK 21）；改 Java 後需重建並一併提交 `dist/*.jar` 與 `mod_list.json`。
- 使用者規則：繁體中文（台灣）玩家文字；修改前查 `SYMBOL_MAP.md`；修 Bug 必加回歸檢查；`tests_e2e/_tmp_*` 不可提交。
