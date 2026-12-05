# 星殞堡壘 `2026_Starfall_Bastion`

Minecraft 1.21.1 · NeoForge 21.1.268 · 多人合作軍武科技塔防模組包

- **倉庫原則**：全文字化、零第三方 `.jar`、零密鑰。141 個模組（116 個雙端、25 個純客戶端）全部直連 Modrinth／CurseForge 官方 CDN 下載；倉庫只收錄自製橋接模組 `starfall_structurize_bridge` 與內嵌光影包。
- **開發狀態**：積極擴建中（現版本 **`v0.78.0`**），全面實裝不規則多邊形星殞主基地、工程鐵槌全息建牆修復＆商店化前哨建設、CelesTech 非互動電網、通信機互動小地圖傳送與雙層 MFFS 力場。每版變更請看 [CHANGELOG.md](CHANGELOG.md)。

## 玩法概要

- **防守核心與雙輪盤工程**：白天在 Factorio 式露天礦點（近基地四角已外移至 `±68, ±68`、`R1` 外推至 `94–112m`，確保不與 `Lv5` 不規則要塞重疊）部署挖礦機；持 **戰術工程維修槌（`starfall_bastion:repair_hammer`）** 按 **右鍵 / `R`** 開啟工程輪盤（全息建牆含第 6 頁路防藍圖、主基地擴建、**直開前哨建設商店**、道路拓寬、**CBC 座式機槍陣地** 部署／無損回收），建牆預覽按 `Tab` 換牆型、右鍵扣幣建造，平時 **`Shift+右鍵` 搶修城牆／城門／載具與遭攻擊毀損前之玩家自建方塊**，左鍵快速拆除沙包與鐵絲網；**戰術通信機** 掌管戰情／空襲／經濟與 **2D 互動小地圖傳送面板（`StarfallTpMapScreen`）**；核心被毀或全隊陣亡會回溯到當日黎明。
- **科技、全礦物池與智慧補給**：信用幣與 35 種全礦物公共資源池（含基底與 HQ/B1 熔爐 40t 自動從公共池補煤＋`Shift+右鍵`手動補煤、手持礦物右鍵金庫直存、金庫全息完整顯示包含 **鉛** 在內的全 35 種礦物）、**CelesTech Lv1–5 非互動動態發電廠**（熱電→太陽能→儲能→矮星反應爐→彭羅斯引擎）、真正升起 `mffs:force_field` 的基地 MFFS 護盾、AE2 物流與 Oritech 自動開採；呼叫補給空投智慧匹配武器口徑產生 **TaCZ 彈藥庫（`tacz:ammo_storage`）** ＋ **徒手開啟** 的軍需補給箱。
- **不規則主基地、戰線 v2 哨站與雙層護盾敵主堡**：主基地牆體採種子驅動不規則稜角斜切＋非對稱突出稜堡翼部（同時完整對齊 4 向 7 格城門與 SE 7×4 機庫門）；五條戰線具備隨山坡地形展開的 **Lv0–Lv4 我方哨站 & T1–T5 敵方要塞**（雙向 4 大專精可在前哨核心右鍵或鐵槌輪盤商店一鍵升級與轉職）；敵方異變主堡具備 **外層戰線連線鎖定力場 + 內層 4 座護盾塔力場** 雙層防護。
- **終局與多人體驗**：升滿第 5 階以戰略核彈或逐層解除雙層力場後正面強襲摧毀敵方異變主堡（Day 120 未通關時超強主宰 Boss 降臨）；倒地救援（隊友免費、單人可自救）、零友傷、白天暫停、全繁體中文介面，遊戲內 `/bastion bug`、`/bastion idea` 直接回報。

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
python tools/release.py --tag v0.78.0         # 發版：全套 E2E → 打標籤 → 推送 → 確認 Release 資產
```

推上 `v*` 標籤後，GitHub Actions 會自動建立 Release 差分包並更新 GitHub Pages 的 packwiz 站，玩家下次啟動即自動更新。
