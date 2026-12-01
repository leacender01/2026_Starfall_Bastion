# 星殞堡壘 `2026_Starfall_Bastion`（Minecraft 1.21.1 NeoForge 21.1.268）

多人在線軍武科技塔防 × Factorio 式地表採礦 × `Superb Warfare` + `FCP` 載具 × `Structurize` 23 套軍武藍圖基地模組包。

- **倉庫原則**：全文字化、零第三方 `.jar` 二進位、零密鑰（所有 108 個模組直連官方 Modrinth／CurseForge CDN 下載，僅收錄自製原生橋接 `starfall_structurize_bridge`）。
- **FPS 擊殺圖示回饋（v0.11.1）**：納入 `GD656Killicon`（客戶端＋伺服端同步），連攜 TaCZ 槍械爆頭／連殺／遠距擊殺圖示、音效與計分板反饋。
- **三軌防跳關經濟（v0.9.0）**：信用幣（日常彈藥耗材） ＋ 5 大戰略礦（`R0/R1 鐵・銅・紅石` → `R2 鎳` → `R3 鉑`） ＋ 3 大突變體卡關核心（`苦力怕碎片`／`終界魂手`／`突變骷髏頭骨`，NPC 絕不直賣）。
- **敵方異變主堡要塞全武裝化（v0.11.0）**：`(960, 960)` 敵方主堡由孤立信標擴建為 `65×65` Day-50 終局軍事要塞，配備外層反載具龍牙與地雷帶、`55×55` 黑曜鋼城牆與城垛走廊、10 座實戰砲塔（4 座外圍 CIWS、2 座中城重型迫擊砲、4 座內城護盾雷射塔）、西北異變培育槽（可炸毀斷援）、東南防空雷達站與 **35 隻常駐特感／突變體守軍＋【主堡統領】Boss**；正面強襲需先摧毀 4 座內城護盾雷射塔方能破壞核心信標（或直接發射 Ballistix 核彈夷平）。
- **戰術通信機輪盤＆多向進攻＋5 階電力系統（v0.10.0）**：開局配備 `[戰術通信機]`（手持按住 `R` 或右鍵開啟 6 向戰術輪盤，一鍵呼叫任務書／空襲／空投／機甲增援／戰報／搶修）；敵潮進攻由 Day 1-5 單方向 → Day 6-10 雙方向 → Day 11+ 四面合圍；基地外庭新增可升 5 階（隨基地等級解鎖）之露天發電廠，具全體加成與低頻率突襲斷電搶修機制。
- **多人零誤傷同盟＆核心防線（v0.9.3）**：修復多人新進玩家／備戰期基地村民衛隊誤判敵對射殺問題（全體玩家與 `recruits` 衛隊出生即納入 `sb_allies` 無友傷同盟）；支援核心僅限實體接觸扣血、玩家圍牆依難度強度破拆、系統基地無敵防爆與零地底刷怪清掃。
- **夜間隨機動態氣象＆遊戲內確認自動更新（v0.9.1）**：白天風平浪靜；夜晚隨機觸發濃霧、旋風氣旋捲飛（零毀方塊）、高壓雷暴（銅避雷針 100% 吸收）與酸雨；伺服器支援自動檢查新版、判別客戶端是否必更，並於玩家 `/bastion update confirm` 後存檔自動更新重開。
- **全自動雙軌更新**：推上 `v*` 版本 Tag 後，GitHub Actions 會自動驗證語法、建立 GitHub Release 差分包，並部署 GitHub Pages `packwiz` 靜態站。

---

## 一、玩家更新與遊玩方式

### 方法 1：Prism Launcher 玩家（最推薦：點啟動就全自動更新）
1. 至右側 **Releases** 下載最新版的 **`Starfall_Bastion_Prism_Bootstrap.zip`**（僅約 150 KB）。
2. 打開 Prism Launcher → **新增實例 → 從壓縮檔匯入** → 選擇該 `.zip`。
3. 以後**每次按「啟動遊戲」皆會自動在 1～3 秒內差分同步最新腳本與模組**（自動保留你的 `options.txt`、存檔與 Xaero 小地圖標記）。

### 方法 2：官方 Minecraft 啟動器玩家（GUI 一鍵差分更新）
1. 若從未開過「官方 Minecraft 啟動器」，請先開一次登入微軟帳號後關掉。
2. 至右側 **Releases** 下載 **`Starfall_Bastion_Updater.zip`**，按右鍵「全部解壓縮」至任意資料夾。
3. 雙擊 **`Starfall_Bastion_Updater.bat`** → 點擊 **【一鍵安裝 / 差分更新】**。
   - 支援自動安裝 Java 21、NeoForge `21.1.268` 與自動偵測記憶體。
   - 更新新版時只抓取變動的模組與 2～8 MB 設定差分包，**不重抓整包、保留個人設定與存檔**。

### 方法 3：專用伺服器更新（保留存檔與白名單）
1. 先於伺服器後台輸入 `stop` 停服。
2. 將本倉庫的 `Update_Server.bat` 與 `tools/update_server.ps1` 放入伺服器目錄並執行 **`Update_Server.bat`**（或於 Releases 下載更新包）。
   - 自動同步伺服器端模組（略過 `MouseTweaks` 等純客戶端模組）與 `overrides_server.zip`，完整保留 `world/`、`server.properties`、`whitelist.json`。

---

## 二、維護者／手機 Antigravity Remote 發版指南

1. 修改 `01_blueprint/` 內腳本、商店、礦點或任務（詳見 [AGENTS.md](AGENTS.md)）。
2. 更新 [00_pack_charter.json](00_pack_charter.json) 的 `"version"`（例如 `"0.9.1"`）。
3. 執行本地驗證：
   ```bash
   python3 tools/ci_check.py
   ```
4. 提交並打上版本 Tag 推送至 GitHub，即自動完成全平台發布：
   ```bash
   git add -A
   git commit -m "feat: release v0.9.1 ..."
   git tag v0.9.1
   git push origin main --follow-tags
   ```
