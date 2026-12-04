# 星殞堡壘 `2026_Starfall_Bastion`

Minecraft 1.21.1 · NeoForge 21.1.268 · 多人合作軍武科技塔防模組包

- **倉庫原則**：全文字化、零第三方 `.jar`、零密鑰。139 個模組（114 個雙端、24 個純客戶端）全部直連 Modrinth／CurseForge 官方 CDN 下載；倉庫只收錄自製橋接模組 `starfall_structurize_bridge` 與內嵌光影包。
- **開發狀態**：自 v0.73.0 起**功能凍結**，只修 Bug、調整數值與打磨穩定度。每版變更請看 [CHANGELOG.md](CHANGELOG.md)。

## 玩法概要

- **防守核心**：白天在 Factorio 式露天礦點部署挖礦機、用全息藍圖建牆與砲塔，夜晚抵抗逐日增強的陸、空、海三棲屍潮；核心被毀或全隊陣亡會回溯到當日黎明。
- **科技與經濟**：信用幣（彈藥、補給、建築）與突變核心／加密晶片（科技解鎖）雙軌經濟；CelesTech 五階恆星電網、AE2 物流、Oritech 自動開採。
- **戰線與載具**：五條戰線上的前哨可駐守佔領、升級駐軍與自動補給；Superb Warfare 與 FCP 軍用載具、TaCZ／DTO 槍械、C4 破城。
- **終局**：升滿第 5 階以戰略核彈或正面強襲摧毀遠方的敵方異變主堡；Day 120 未通關時超強主宰 Boss 降臨。
- **多人體驗**：倒地救援（隊友免費、單人可自救）、零友傷、核心可在白天暫停、全繁體中文介面，遊戲內 `/bastion bug`、`/bastion idea` 直接回報問題。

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
python tools/release.py --tag v0.74.1         # 發版：全套 E2E → 打標籤 → 推送 → 確認 Release 資產
```

推上 `v*` 標籤後，GitHub Actions 會自動建立 Release 差分包並更新 GitHub Pages 的 packwiz 站，玩家下次啟動即自動更新。
