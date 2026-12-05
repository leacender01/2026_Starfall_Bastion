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
    client_fingerprint: "",
    server_cold_fingerprint: ""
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
      if (_parsed && _parsed.server_cold_fingerprint) _meta.server_cold_fingerprint = String(_parsed.server_cold_fingerprint);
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
  lastCountdownTick: 0,
  // Hot update (v0.75): "" | staging | countdown | deferred | applied
  hotPhase: "",
  hotVersion: "",
  hotCancelledVersion: "",
  hotCountdownSec: -1,
  hotLastTick: 0,
  hotFiles: 0,
  coldCancelledVersion: "",
  autoColdEmpty: false
};

var _SB_HOT_COUNTDOWN_SEC = 30;

function _sb_hotNightBlocked(_sb_srv) {
  // Defer hot updates while a night siege can be running (players online, not paused).
  try {
    let _p = _sb_srv.persistentData;
    if (_p.getBoolean("sb_paused") || _p.getBoolean("sb_empty_paused")) return false;
    return (Number(_sb_srv.overworld().dayTime()) % 24000) >= 12000;
  } catch (_eN) {
    return false;
  }
}

function _sb_hotFallbackToCold(_sb_srv, _sb_reason) {
  console.info("[StarfallBastion] Hot update not possible, using restart update: " + _sb_reason);
  _sb_updateState.hotPhase = "";
  _sb_updateState.hotCountdownSec = -1;
  if (_sb_updateState.hasUpdate) _sb_broadcastUpdateBanner(_sb_srv, null);
}

function _sb_tickHotUpdate(_sb_srv, _sb_tick) {
  let _st = _sb_updateState;
  if (_st.hotPhase === "staging") {
    let _raw = null;
    try { _raw = _sb_cls("com.starfall.bridge.StarfallUpdateBridge").pollHotResult(); } catch (_eHp) {}
    if (_raw === null || _raw === undefined || String(_raw) === "") return;
    let _s = String(_raw);
    if (!_s.startsWith("READY|")) {
      _sb_hotFallbackToCold(_sb_srv, _s);
      return;
    }
    let _sum = {};
    try { _sum = JSON.parse(_s.substring(6)); } catch (_eHj) {}
    _st.hotFiles = Number(_sum.writes || 0) + Number(_sum.deletes || 0);
    _st.hotPhase = "countdown";
    _st.hotCountdownSec = _SB_HOT_COUNTDOWN_SEC;
    _st.hotLastTick = _sb_tick;
    _sb_srv.runCommandSilent("tellraw @a " + JSON.stringify([
      "",
      { "text": "\n[星殞熱更新] ", "color": "aqua", "bold": true },
      { "text": "v" + _sb_getBuildMeta().version + " -> v" + _st.hotVersion, "color": "gold", "bold": true },
      { "text": " 只更動伺服器腳本/設定（" + _st.hotFiles + " 個檔案），" + _SB_HOT_COUNTDOWN_SEC + " 秒後自動套用，", "color": "white" },
      { "text": "不重啟、不影響存檔。\n", "color": "green" },
      { "text": "客戶端：", "color": "gray" },
      { "text": _st.clientDesc + "  ", "color": (_st.clientNeed === "none") ? "green" : "yellow" },
      { "text": "[取消本次熱更新]", "color": "gray", "clickEvent": { "action": "run_command", "value": "/bastion update cancel" } }
    ]));
    return;
  }
  if (_st.hotPhase !== "countdown" && _st.hotPhase !== "deferred") return;
  if ((_sb_tick - _st.hotLastTick) < 20) return;
  _st.hotLastTick = _sb_tick;
  let _night = _sb_hotNightBlocked(_sb_srv);
  if (_st.hotPhase === "deferred") {
    if (_night) return;
    _st.hotPhase = "countdown";
    _st.hotCountdownSec = _SB_HOT_COUNTDOWN_SEC;
    _sb_srv.tell("§b[星殞熱更新] §f天亮了，將於 §e" + _SB_HOT_COUNTDOWN_SEC + " 秒§f 後熱更新至 §ev" + _st.hotVersion + "§f（不重啟）。");
    return;
  }
  if (_night) {
    _st.hotPhase = "deferred";
    _sb_srv.tell("§e[星殞熱更新] §f夜襲進行中，熱更新 §ev" + _st.hotVersion + "§f 延後到白天自動套用。");
    return;
  }
  if (_st.hotCountdownSec > 0) {
    if (_st.hotCountdownSec === 10 || _st.hotCountdownSec <= 3) {
      _sb_srv.tell("§b[星殞熱更新] §f" + _st.hotCountdownSec + " 秒後套用 v" + _st.hotVersion + "（不重啟）...");
    }
    _st.hotCountdownSec--;
    return;
  }
  let _res = "";
  try {
    _res = String(_sb_cls("com.starfall.bridge.StarfallUpdateBridge").applyStagedHotUpdateAndReload() || "");
  } catch (_eHa) {
    _res = "ERR|" + _eHa;
  }
  if (_res.startsWith("OK|")) {
    _st.hotPhase = "applied";
    _sb_srv.runCommandSilent("save-all");
    _sb_srv.tell("§b[星殞熱更新] §f正在套用 v" + _st.hotVersion + " 並重新載入腳本（約數秒，可能短暫延遲）...");
  } else {
    _sb_srv.tell("§c[星殞熱更新] §f套用失敗（" + _res + "），改用重啟更新。");
    _sb_hotFallbackToCold(_sb_srv, _res);
  }
}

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

function _sb_shouldAutoColdUpdateEmpty(_sb_srv) {
  if (!_sb_srv) return false;
  if (!_sb_updateState.hasUpdate) return false;
  if (_sb_updateState.hotPhase !== "") return false;
  if (_sb_updateState.countdownSec >= 0) return false;
  if (_sb_updateState.coldCancelledVersion && _sb_updateState.coldCancelledVersion === _sb_updateState.remoteVersion) return false;
  if (Number(_sb_srv.players.size()) !== 0) return false;
  try {
    if (_sb_cls("com.starfall.bridge.StarfallUpdateBridge").isLocalhostAllowed()) return false;
  } catch (_eLh) {
    return false;
  }
  return true;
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
    let _res = { ok: false, version: "", clientModsFp: "", clientFp: "", coldFp: "", err: "unknown" };
    if (_rawStr.startsWith("OK|")) {
      try {
        let _obj = JSON.parse(_rawStr.substring(3));
        _res = {
          ok: true,
          version: String((_obj && _obj.version) ? _obj.version : ""),
          clientModsFp: String((_obj && _obj.client_mods_fingerprint) ? _obj.client_mods_fingerprint : ""),
          clientFp: String((_obj && _obj.client_fingerprint) ? _obj.client_fingerprint : ""),
          coldFp: String((_obj && _obj.server_cold_fingerprint) ? _obj.server_cold_fingerprint : ""),
          err: ""
        };
      } catch (_eJp) {
        _res = { ok: false, version: "", clientModsFp: "", clientFp: "", coldFp: "", err: String(_eJp) };
      }
    } else if (_rawStr.startsWith("ERR|")) {
      _res = { ok: false, version: "", clientModsFp: "", clientFp: "", coldFp: "", err: _rawStr.substring(4) };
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
      if (_res.clientFp && _meta.client_fingerprint && _res.clientFp === _meta.client_fingerprint) {
        _sb_updateState.clientNeed = "none";
        _sb_updateState.clientDesc = "客戶端不需更新（本版只改伺服器端）";
      } else if (_res.clientModsFp && _meta.client_mods_fingerprint && _res.clientModsFp !== _meta.client_mods_fingerprint) {
        _sb_updateState.clientNeed = "required";
        _sb_updateState.clientDesc = "必須同步客戶端至 v" + _res.version + "（模組有變動，請重開 Prism 自動同步或執行客戶端更新器以維持一致版本！）";
      } else {
        _sb_updateState.clientNeed = "recommended";
        _sb_updateState.clientDesc = "建議同步客戶端至 v" + _res.version + "（介面/語系資源有更新；重開 Prism 即自動同步）";
      }
      let _hotOk = false;
      try {
        _hotOk = Boolean(_res.coldFp) && Boolean(_meta.server_cold_fingerprint)
          && _res.coldFp === _meta.server_cold_fingerprint
          && _sb_updateState.hotCancelledVersion !== _res.version
          && !_sb_cls("com.starfall.bridge.StarfallUpdateBridge").isHotBlocked(String(_res.version));
      } catch (_eHb) { _hotOk = false; }
      if (_sb_updateState.hotPhase !== "" && _sb_updateState.hotVersion === _res.version) {
        if (_reqName) _sb_replyTarget(_reqPl, "§b[星殞熱更新] §fv" + _res.version + " 熱更新已在進行中（" + _sb_updateState.hotPhase + "）。");
      } else if (_hotOk && _sb_updateState.hotPhase === "") {
        let _spawned = false;
        try { _spawned = Boolean(_sb_cls("com.starfall.bridge.StarfallUpdateBridge").startHotStageAsync(String(_meta.manifest_url))); } catch (_eHs) {}
        if (_spawned) {
          _sb_updateState.hotPhase = "staging";
          _sb_updateState.hotVersion = _res.version;
          _sb_updateState.announcedVersion = _res.version;
          if (_reqName) _sb_replyTarget(_reqPl, "§b[星殞熱更新] §fv" + _res.version + " 可熱更新（不重啟），正在下載驗證...");
        } else if (_sb_updateState.announcedVersion !== _res.version || _reqName) {
          _sb_updateState.announcedVersion = _res.version;
          _sb_broadcastUpdateBanner(_sb_srv, _reqPl || null);
        }
      } else if (_sb_updateState.announcedVersion !== _res.version || _reqName) {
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

  _sb_tickHotUpdate(_sb_srv, _sb_tick);

  if (_sb_shouldAutoColdUpdateEmpty(_sb_srv)) {
    _sb_updateState.voteMode = "keep";
    _sb_updateState.countdownSec = 3;
    _sb_updateState.autoColdEmpty = true;
    _sb_updateState.lastCountdownTick = _sb_tick - 20;
    console.info("[StarfallBastion] 線上無玩家，立即執行冷更新 v" + _sb_updateState.remoteVersion + "（保留存檔、自動重啟套用）");
  }

  if (_sb_updateState.countdownSec >= 0 && (_sb_tick - _sb_updateState.lastCountdownTick) >= 20) {
    if (_sb_updateState.autoColdEmpty && Number(_sb_srv.players.size()) > 0) {
      _sb_updateState.autoColdEmpty = false;
      _sb_updateState.countdownSec = -1;
      _sb_updateState.voteMode = "";
      console.info("[StarfallBastion] 偵測到玩家進服，自動中止空服冷更新倒數，改由在線投票決定。");
      _sb_broadcastUpdateBanner(_sb_srv, null);
      return;
    }
    _sb_updateState.lastCountdownTick = _sb_tick;
    if (_sb_updateState.countdownSec === 0) {
      try {
        let _BridgeW = _sb_cls("com.starfall.bridge.StarfallUpdateBridge");
        _BridgeW.writePendingUpdateMarker((_sb_updateState.voteMode === "wipe"), "v" + (_sb_updateState.remoteVersion || "latest"));
      } catch (_eFlag) {
        console.error("[StarfallBastion] Pending update marker write error: " + _eFlag);
      }
      _sb_updateState.countdownSec = -1;
      _sb_updateState.autoColdEmpty = false;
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
    if (_sb_updateState.hotPhase === "countdown" || _sb_updateState.hotPhase === "deferred" || _sb_updateState.hotPhase === "staging") {
      _sb_updateState.hotCancelledVersion = _sb_updateState.hotVersion;
      _sb_updateState.hotPhase = "";
      _sb_updateState.hotCountdownSec = -1;
      _sb_srv.tell("§e[星殞熱更新] §f已取消本次熱更新 v" + _sb_updateState.hotVersion + "；之後可用 §a/bastion update confirm§f 以重啟方式更新。");
      _sb_broadcastUpdateBanner(_sb_srv, null);
      return;
    }
    if (_sb_target && _sb_target.scoreboardName && _sb_updateState.votes[String(_sb_target.scoreboardName)]) {
      delete _sb_updateState.votes[String(_sb_target.scoreboardName)];
    }
    if (_sb_updateState.countdownSec >= 0) {
      _sb_updateState.countdownSec = -1;
      _sb_updateState.autoColdEmpty = false;
      _sb_updateState.votes = {};
      if (_sb_updateState.hasUpdate && _sb_updateState.remoteVersion) {
        _sb_updateState.coldCancelledVersion = _sb_updateState.remoteVersion;
      }
      _sb_srv.tell("§e[更新投票] §f玩家已取消更新重啟倒數。");
    } else {
      _sb_updateState.autoColdEmpty = false;
      if (_sb_updateState.hasUpdate && _sb_updateState.remoteVersion) {
        _sb_updateState.coldCancelledVersion = _sb_updateState.remoteVersion;
      }
      _sb_replyTarget(_sb_target, "§7[更新投票] 已撤回你的重啟確認票。");
    }
    return;
  }

  if (_sub === "now" || _sub === "now_wipe") {
    _sb_updateState.autoColdEmpty = false;
    _sb_updateState.voteMode = (_sub === "now_wipe") ? "wipe" : "keep";
    _sb_updateState.countdownSec = 5;
    _sb_updateState.lastCountdownTick = Number(_sb_srv.tickCount) - 20;
    _sb_srv.tell("§e§l[管理員觸發更新] §f將於 5 秒後執行更新並自動重啟" + (_sb_updateState.voteMode === "wipe" ? "（含重洗地圖）" : "（保留存檔）") + "！");
    return;
  }

  if (_sub === "confirm" || _sub === "confirm_wipe") {
    _sb_updateState.autoColdEmpty = false;
    let _mode = (_sub === "confirm_wipe") ? "wipe" : "keep";
    if (!_sb_target || !_sb_target.scoreboardName) {
      _sb_cmdUpdate(_sb_srv, _sb_target, (_mode === "wipe") ? "now_wipe" : "now");
      return;
    }
    if (_mode === "wipe") {
      let _isOp = false;
      try { _isOp = Boolean(_sb_target.hasPermissions(2)); } catch (_eOp) {}
      if (!_isOp) {
        _sb_replyTarget(_sb_target, "§c[更新權限] §f僅管理員（OP）可觸發「更新＋重洗地圖」，一般玩家請使用 §a/bastion update confirm§f（保留存檔）。");
        return;
      }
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

