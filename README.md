# 星殞堡壘 `2026_Starfall_Bastion`

Minecraft 1.21.1 · NeoForge 21.1.268 · 多人合作軍武科技塔防模組包

- **倉庫原則**：全文字化、零第三方 `.jar`、零密鑰。141 個模組（116 個雙端、25 個純客戶端）全部直連 Modrinth／CurseForge 官方 CDN 下載；倉庫只收錄自製橋接模組 `starfall_structurize_bridge` 與內嵌光影包。
- **開發狀態**：積極擴建中（現版本 **`v0.77.0`**），全面導入 `_architect_engine` v2 星海附屬前哨、雙輪盤工程建牆與現代軍武聯防。每版變更請看 [CHANGELOG.md](CHANGELOG.md)。

## 玩法概要

- **防守核心與雙輪盤工程**：白天在 Factorio 式露天礦點部署挖礦機、持 **戰術工程維修槌（`starfall_bastion:repair_hammer`）** 按 `R` / `Shift+右鍵` 開啟全息建牆（含第 6 頁路防藍圖：龍牙拒馬／機槍掩體／路檢哨）、道路拓寬、前哨管理與 **CBC 座式機槍陣地** 部署／無損回收（平按右鍵即刻修繕城牆與戰車）；「戰術通信機」專責戰情／空襲／經濟／傳送；核心被毀或全隊陣亡會回溯到當日黎明。
- **科技、全礦物池與智慧補給**：信用幣與 35 種全礦物公共資源池（含基底與 HQ/B1 熔爐 40t 自動從公共池補煤＋`Shift+右鍵`手動補煤、手持礦物右鍵金庫直存）、CelesTech 五階恆星電網、AE2 物流、Oritech 自動開採；呼叫補給空投會依玩家攜帶武器智慧匹配口徑產生 **TaCZ 彈藥庫（`tacz:ammo_storage`）** ＋ **徒手即可開啟** 的 `superbwarfare:small_container` 軍需箱。
- **戰線 v2 哨站、道路拓寬與 7×4 機庫**：五條戰線具備隨山坡地形展開的 **Lv0–Lv4 我方哨站 & T1–T5 敵方要塞**（雙向 4 大變體：`火力/醫護/AE2/裝甲` vs `碉堡/防空砲陣/蟲巢中繼/裝甲集結場`），含 10 分鐘雙向護盾鎖定、歷史重建 5 折、5→7→9 格重坦大道分階拓寬，以及基地東南角升級 **7×4 雙開機庫門與南向裝甲延伸道**；支援無地底 7 格挑高 T1–T5 城門與 `/bastion relocate` 異地搬遷重開。
- **終局與多人體驗**：升滿第 5 階以戰略核彈或正面強襲摧毀具備直連解除保護的敵方異變主堡（Day 120 未通關時超強主宰 Boss 降臨）；倒地救援（隊友免費、單人可自救）、零友傷、白天暫停、全繁體中文介面，遊戲內 `/bastion bug`、`/bastion idea` 直接回報。

舊版逐版功能說明已移到 [docs/archive/README_feature_history.md](docs/archive/README_feature_history.md)。

---

## 一、玩家更新與遊玩方式

### 方法 1：Prism Launcher 玩家（最推薦：點啟動就全自動更新）
1. 到右側 **Releases** 下載最新版的 **`Starfall_Bastion_Prism_Bootstrap.zip`**（約 150 KB）。
2. 打開 Prism Launcher → **新增實例 → 從壓縮檔匯入** → 選擇該 `.zip`。
3. 之後**每次按「啟動遊戲」都會在 1～3 秒內差分同步最新腳本與模組**（保留你的 `options.txt`、存檔與 Xaero 小地圖標記）。

### 方法 2：官方 Minecraft 啟動器玩家（GUI 一鍵差分更新）
1. 若從未開過「官方 Minecraft 啟動器」，請先開一次登入微軟帳號後關掉。
2. 到右側 **Releases** 下載 **`Starfall_Bastion_Updater.zip`**，右鍵「全部解壓縮」到任意資料夾。
3. 雙擊 **`Starfall_Bastion_Updater.bat`** → 點 **【一鍵安裝 / 差分更新】**。
   - 自動安裝 Java 21、NeoForge `21.1.268` 並偵測記憶體。
   - 更新時只下載有變動的模組與 2～8 MB 設定差分包，**保留個人設定與存檔**。

### 方法 3：專用伺服器更新（保留存檔與白名單）
1. 先在伺服器後台輸入 `stop` 停服。
2. 把本倉庫的 `Update_Server.bat` 與 `tools/update_server.ps1` 放進伺服器目錄並執行 **`Update_Server.bat`**。
   - 自動同步伺服器端模組（略過純客戶端模組）與 `overrides_server.zip`，完整保留 `world/`、`server.properties`、`whitelist.json`。

---

## 二、維護者發版

日常開發與發版流程（本機與手機遠端皆適用）見 [AGENTS.md](AGENTS.md)。摘要：

```bash
python tools/ci_check.py                      # 靜態閘門（含覆蓋率閘門）
python tests_e2e/run_e2e.py --mode fast       # 日常改動用的熱重載快驗
python tools/release.py --tag v0.77.0         # 發版：全套 E2E → 打標籤 → 推送 → 確認 Release 資產
```

推上 `v*` 標籤後，GitHub Actions 會自動建立 Release 差分包並更新 GitHub Pages 的 packwiz 站，玩家下次啟動即自動更新。
