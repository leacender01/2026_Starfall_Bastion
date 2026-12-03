// Starfall Bastion Module: R3 Cloud Update Bridge & Restart Vote
// Loaded alphabetically after starfall_bastion_core.js.

var _sb_cachedBuildMeta = null;
function _sb_getBuildMeta() {
  if (_sb_cachedBuildMeta) return _sb_cachedBuildMeta;
  let _meta = {
    version: "0.22.1",
    github_repo: "leacender01/2026_Starfall_Bastion",
    manifest_url: "https://github.com/leacender01/2026_Starfall_Bastion/releases/latest/download/manifest.json",
    client_mods_fingerprint: "",
    client_fingerprint: ""
  };
  try {
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallUpdateBridge");
    let _raw = String(_Bridge.readBuildMetaJson() || "");
    if (_raw) {
      let _parsed = JSON.parse(_raw);
      if (_parsed && _parsed.version) _meta.version = String(_parsed.version);
      if (_parsed && _parsed.github_repo) _meta.github_repo = String(_parsed.github_repo);
      if (_parsed && _parsed.manifest_url) _meta.manifest_url = String(_parsed.manifest_url);
      if (_parsed && _parsed.client_mods_fingerprint) _meta.client_mods_fingerprint = String(_parsed.client_mods_fingerprint);
      if (_parsed && _parsed.client_fingerprint) _meta.client_fingerprint = String(_parsed.client_fingerprint);
    }
  } catch (_eMeta) {
    console.warn("[StarfallBastion] Build meta read warn: " + _eMeta);
  }
  _sb_cachedBuildMeta = _meta;
  return _meta;
}

function _sb_compareSemver(_a, _b) {
  let _pa = String(_a || "0.0.0").replace(/^v/i, "").split(".");
  let _pb = String(_b || "0.0.0").replace(/^v/i, "").split(".");
  let _len = Math.max(_pa.length, _pb.length);
  for (let _i = 0; _i < _len; _i++) {
    let _na = parseInt(_pa[_i] || "0", 10) || 0;
    let _nb = parseInt(_pb[_i] || "0", 10) || 0;
    if (_na < _nb) return -1;
    if (_na > _nb) return 1;
  }
  return 0;
}

var _sb_updateState = {
  checking: false,
  lastCheckTick: -9999,
  announcedVersion: "",
  hasUpdate: false,
  remoteVersion: "",
  clientNeed: "none",
  clientDesc: "",
  manualReqPlayer: "",
  votes: {},
  voteMode: "",
  countdownSec: -1,
  lastCountdownTick: 0
};

function _sb_checkCloudUpdateAsync(_sb_srv, _sb_reqName) {
  if (_sb_updateState.checking) return false;
  let _meta = _sb_getBuildMeta();
  _sb_updateState.checking = true;
  _sb_updateState.manualReqPlayer = _sb_reqName ? String(_sb_reqName) : "";
  try {
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallUpdateBridge");
    let _okSpawn = Boolean(_Bridge.startManifestCheckAsync(String(_meta.manifest_url)));
    if (!_okSpawn) {
      _sb_updateState.checking = false;
      return false;
    }
    return true;
  } catch (_eSpawn) {
    _sb_updateState.checking = false;
    console.warn("[StarfallBastion] Update check spawn error: " + _eSpawn);
    return false;
  }
}

function _sb_broadcastUpdateBanner(_sb_srv, _sb_targetPlayer) {
  if (!_sb_updateState.hasUpdate) return;
  let _meta = _sb_getBuildMeta();
  let _clientColor = (_sb_updateState.clientNeed === "required")
    ? "red"
    : ((_sb_updateState.clientNeed === "recommended") ? "yellow" : "green");
  let _msgObj = [
    "",
    { "text": "\n[星殞雲端更新] ", "color": "aqua", "bold": true },
    { "text": "偵測到新版本 ", "color": "white" },
    { "text": "v" + _meta.version + " -> v" + _sb_updateState.remoteVersion + "\n", "color": "gold", "bold": true },
    { "text": "客戶端狀態：", "color": "gray" },
    { "text": _sb_updateState.clientDesc + "\n", "color": _clientColor, "bold": true },
    { "text": "[同意更新並重啟(保留存檔)]", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion update confirm" }, "hoverEvent": { "action": "show_text", "contents": "全體線上玩家確認後，伺服器將存檔關閉並自動下載更新後重開；請同時同步更新客戶端！" } },
    { "text": "  " },
    { "text": "[同意更新＋重洗地圖]", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion update confirm_wipe" }, "hoverEvent": { "action": "show_text", "contents": "更新後清空 world/ 重新生成地圖再重開；請同時同步更新客戶端！" } },
    { "text": "  " },
    { "text": "[查看更新內容/同步客戶端]", "color": "aqua", "bold": true, "clickEvent": { "action": "open_url", "value": "https://github.com/" + _meta.github_repo + "/releases/latest" }, "hoverEvent": { "action": "show_text", "contents": "開啟最新 Release 說明，並可重開 Prism 自動同步或執行 Starfall_Bastion_Updater.zip 對齊客戶端至 v" + _sb_updateState.remoteVersion } },
    { "text": "  " },
    { "text": "[取消]", "color": "gray", "clickEvent": { "action": "run_command", "value": "/bastion update cancel" } }
  ];
  let _sel = _sb_targetPlayer ? String(_sb_targetPlayer.scoreboardName) : "@a";
  _sb_srv.runCommandSilent("tellraw " + _sel + " " + JSON.stringify(_msgObj));
}

function _sb_processUpdateState(_sb_srv, _sb_tick) {
  let _meta = _sb_getBuildMeta();
  if (_sb_tick === 200 || (_sb_tick > 200 && (_sb_tick - _sb_updateState.lastCheckTick) >= 6000)) {
    _sb_updateState.lastCheckTick = _sb_tick;
    _sb_checkCloudUpdateAsync(_sb_srv, "");
  }

  let _rawPoll = null;
  try {
    let _BridgeP = _sb_cls("com.starfall.bridge.StarfallUpdateBridge");
    _rawPoll = _BridgeP.pollManifestResult();
  } catch (_ePoll) {}

  if (_rawPoll !== null && _rawPoll !== undefined && String(_rawPoll) !== "") {
    let _rawStr = String(_rawPoll);
    let _res = { ok: false, version: "", clientModsFp: "", clientFp: "", err: "unknown" };
    if (_rawStr.startsWith("OK|")) {
      try {
        let _obj = JSON.parse(_rawStr.substring(3));
        _res = {
          ok: true,
          version: String((_obj && _obj.version) ? _obj.version : ""),
          clientModsFp: String((_obj && _obj.client_mods_fingerprint) ? _obj.client_mods_fingerprint : ""),
          clientFp: String((_obj && _obj.client_fingerprint) ? _obj.client_fingerprint : ""),
          err: ""
        };
      } catch (_eJp) {
        _res = { ok: false, version: "", clientModsFp: "", clientFp: "", err: String(_eJp) };
      }
    } else if (_rawStr.startsWith("ERR|")) {
      _res = { ok: false, version: "", clientModsFp: "", clientFp: "", err: _rawStr.substring(4) };
    }
    _sb_updateState.checking = false;
    let _reqName = _sb_updateState.manualReqPlayer;
    _sb_updateState.manualReqPlayer = "";
    let _reqPl = (_reqName && _reqName !== "__CONSOLE__") ? _sb_srv.playerList.getPlayerByName(_reqName) : null;

    if (!_res.ok) {
      if (_reqName) {
        _sb_replyTarget(_reqPl, "§c[雲端更新] §f檢查失敗：" + _res.err);
      }
    } else if (_sb_compareSemver(_meta.version, _res.version) < 0) {
      _sb_updateState.hasUpdate = true;
      _sb_updateState.remoteVersion = _res.version;
      _sb_updateState.clientNeed = "required";
      if (_res.clientModsFp && _meta.client_mods_fingerprint && _res.clientModsFp !== _meta.client_mods_fingerprint) {
        _sb_updateState.clientDesc = "必須同步客戶端至 v" + _res.version + "（模組有變動，請重開 Prism 自動同步或執行客戶端更新器以維持一致版本！）";
      } else {
        _sb_updateState.clientDesc = "必須同步客戶端至 v" + _res.version + "（請重開 Prism 自動同步或執行客戶端更新器，確保與伺服器版本完全一致！）";
      }
      if (_sb_updateState.announcedVersion !== _res.version || _reqName) {
        _sb_updateState.announcedVersion = _res.version;
        _sb_broadcastUpdateBanner(_sb_srv, _reqPl || null);
      }
    } else {
      _sb_updateState.hasUpdate = false;
      _sb_updateState.remoteVersion = String(_res.version || _meta.version || "");
      _sb_updateState.announcedVersion = "";
      _sb_updateState.clientNeed = "none";
      _sb_updateState.clientDesc = "";
      if (_reqName) {
        _sb_replyTarget(_reqPl, "§a[雲端更新] §f伺服器目前已是最新版 §ev" + _meta.version + "§f（雲端最新：v" + (_res.version || _meta.version) + "）。");
      }
    }
  }

  if (_sb_updateState.countdownSec >= 0 && (_sb_tick - _sb_updateState.lastCountdownTick) >= 20) {
    _sb_updateState.lastCountdownTick = _sb_tick;
    if (_sb_updateState.countdownSec === 0) {
      try {
        let _BridgeW = _sb_cls("com.starfall.bridge.StarfallUpdateBridge");
        _BridgeW.writePendingUpdateMarker((_sb_updateState.voteMode === "wipe"), "v" + (_sb_updateState.remoteVersion || "latest"));
      } catch (_eFlag) {
        console.error("[StarfallBastion] Pending update marker write error: " + _eFlag);
      }
      _sb_updateState.countdownSec = -1;
      _sb_srv.runCommandSilent("save-all");
      _sb_srv.tell("§a§l[伺服器自動更新] §f已存檔並關閉伺服器升級至 §ev" + (_sb_updateState.remoteVersion || "latest") + "§f！重啟期間請同步更新客戶端（重開 Prism 或執行更新器）以維持版本一致！");
      _sb_srv.runCommandSilent("stop");
    } else {
      if (_sb_updateState.countdownSec === 10 || _sb_updateState.countdownSec === 5 || _sb_updateState.countdownSec <= 3) {
        _sb_srv.tell("§e[伺服器重啟倒數] §f將於 §c" + _sb_updateState.countdownSec + " 秒§f 後自動更新並重開" + (_sb_updateState.voteMode === "wipe" ? "§6（含清空重建地圖）" : "§a（保留現有存檔）") + "...");
      }
      _sb_updateState.countdownSec--;
    }
  }
}

function _sb_cmdUpdate(_sb_srv, _sb_target, _sb_subInput) {
  let _sub = String(_sb_subInput || "check").trim().toLowerCase();
  if (_sub === "" || _sub === "check") {
    let _reqName = (_sb_target && _sb_target.scoreboardName) ? String(_sb_target.scoreboardName) : "__CONSOLE__";
    if (_sb_checkCloudUpdateAsync(_sb_srv, _reqName)) {
      _sb_replyTarget(_sb_target, "§b[雲端更新] §f正在檢查 GitHub 最新版本與客戶端相容性，請稍候 1～2 秒...");
    } else {
      _sb_replyTarget(_sb_target, "§e[雲端更新] §f正在進行版本檢查，請稍候。");
    }
    return;
  }

  if (_sub === "cancel") {
    if (_sb_target && _sb_target.scoreboardName && _sb_updateState.votes[String(_sb_target.scoreboardName)]) {
      delete _sb_updateState.votes[String(_sb_target.scoreboardName)];
    }
    if (_sb_updateState.countdownSec >= 0) {
      _sb_updateState.countdownSec = -1;
      _sb_updateState.votes = {};
      _sb_srv.tell("§e[更新投票] §f玩家已取消更新重啟倒數。");
    } else {
      _sb_replyTarget(_sb_target, "§7[更新投票] 已撤回你的重啟確認票。");
    }
    return;
  }

  if (_sub === "now" || _sub === "now_wipe") {
    _sb_updateState.voteMode = (_sub === "now_wipe") ? "wipe" : "keep";
    _sb_updateState.countdownSec = 5;
    _sb_updateState.lastCountdownTick = Number(_sb_srv.tickCount) - 20;
    _sb_srv.tell("§e§l[管理員觸發更新] §f將於 5 秒後執行更新並自動重啟" + (_sb_updateState.voteMode === "wipe" ? "（含重洗地圖）" : "（保留存檔）") + "！");
    return;
  }

  if (_sub === "confirm" || _sub === "confirm_wipe") {
    let _mode = (_sub === "confirm_wipe") ? "wipe" : "keep";
    if (!_sb_target || !_sb_target.scoreboardName) {
      _sb_cmdUpdate(_sb_srv, _sb_target, (_mode === "wipe") ? "now_wipe" : "now");
      return;
    }
    if (_sb_updateState.voteMode && _sb_updateState.voteMode !== _mode) {
      _sb_updateState.votes = {};
    }
    _sb_updateState.voteMode = _mode;
    let _pn = String(_sb_target.scoreboardName);
    _sb_updateState.votes[_pn] = true;
    let _totalOnline = Math.max(1, Number(_sb_srv.players.size()));
    let _voted = 0;
    let _plList = _sb_srv.players;
    for (let _i = 0; _i < _plList.size(); _i++) {
      let _op = _plList.get(_i);
      if (_op && _sb_updateState.votes[String(_op.scoreboardName)]) _voted++;
    }
    if (_voted >= _totalOnline) {
      _sb_updateState.countdownSec = 10;
      _sb_updateState.lastCountdownTick = Number(_sb_srv.tickCount) - 20;
      _sb_srv.tell("§a§l[全體同意更新] §f在線全體 (" + _voted + "/" + _totalOnline + ") 已確認！10 秒後存檔並自動更新重啟" + (_mode === "wipe" ? "§6（含重洗地圖）" : "§a（保留存檔）") + "！（輸入 §7/bastion update cancel§f 可取消）");
    } else {
      _sb_srv.tell("§b[更新確認投票] §f" + _pn + " 已同意更新重啟（進度 §e" + _voted + "/" + _totalOnline + "§f，其餘隊友請點擊上方按鈕或輸入 §a/bastion update " + _sub + "§f）。");
    }
    return;
  }

  _sb_replyTarget(_sb_target, "§c用法：/bastion update <check|confirm|confirm_wipe|cancel>");
}

