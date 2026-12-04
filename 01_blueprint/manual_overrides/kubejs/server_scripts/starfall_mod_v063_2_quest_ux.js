// Priority: 1
// Starfall Bastion v0.63.2 Systems (Block UX / FTB Quests / HUD Readability #2/3):
// 1. FTB Quests Progression Guide Bridge (/bastion quest_guide [status|next|panel|force])
// 2. Milestone Progress Bar Sync (/bastion quest_sync [status|sync|force])
// 3. Chapter Tactical Tips (/bastion quest_tips [core|defense|economy|citadel])

function _sb_v632_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v632_stageZh(_st) {
  let _s = String(_st || "ch1_boot");
  if (_s === "ch1_boot") return "第一章：基地啟動";
  if (_s === "ch2_wall1") return "第二章：初建圍牆";
  if (_s === "ch3_b1") return "第三章：地下指揮室";
  if (_s === "ch4_ae2") return "第四章：AE2 數位倉儲";
  if (_s === "ch5_citadel") return "第五章：異星主堡決戰";
  if (_s === "ch6_complete") return "第六章：星殞凱旋";
  return _s;
}

function _sb_v632_topicZh(_tp) {
  let _t = String(_tp || "core");
  if (_t === "core") return "核心管理";
  if (_t === "defense") return "防線與城門";
  if (_t === "economy") return "軍費與補給";
  if (_t === "citadel") return "異星主堡";
  return _t;
}

function _sb_v632_computeStage(_p) {
  let _started = Boolean(_p.getBoolean("sb_started"));
  let _wallLv = Number(_p.getInt("sb_wall_lv"));
  let _b1 = Boolean(_p.getBoolean("sb_b1_built"));
  let _ae2 = Boolean(_p.getBoolean("sb_ae2_unlocked"));
  let _citAlive = Boolean(_p.getBoolean("sb_citadel_alive"));

  let _done = 0;
  if (_started) _done += 1;
  if (_wallLv >= 1) _done += 1;
  if (_b1) _done += 1;
  if (_ae2) _done += 1;
  if (!_citAlive) _done += 1;

  let _stage = "ch1_boot";
  let _nextHint = "執行 /bastion start 啟動生存波次並領取初始裝備";
  if (!_started) {
    _stage = "ch1_boot";
    _nextHint = "執行 /bastion start 解鎖生存晝夜與初始補給";
  } else if (_wallLv < 1) {
    _stage = "ch2_wall1";
    _nextHint = "累積軍費後開啟基地商店擴建 Lv1 圍牆與自動城門";
  } else if (!_b1) {
    _stage = "ch3_b1";
    _nextHint = "升級圍牆至 Lv2 解鎖 2F 總部與 B1 地下指揮室";
  } else if (!_ae2) {
    _stage = "ch4_ae2";
    _nextHint = "解鎖 B1 AE2 數位倉儲鏈並強化砲塔與電廠";
  } else if (_citAlive) {
    _stage = "ch5_citadel";
    _nextHint = "整備裝甲部隊與軌道火力，攻克異星主堡 (/bastion citadel_recon)";
  } else {
    _stage = "ch6_complete";
    _nextHint = "主堡已擊破！可執行 /bastion stats 或開啟新週目";
  }
  return { stage: _stage, nextHint: _nextHint, done: _done, total: 5 };
}

function _sb_cmdQuestGuide(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _views = Number(_p.getInt("sb_qguide_views")) + 1;
  let _prevStage = String(_p.getString("sb_qguide_stage") || "");
  let _prevLast = String(_p.getString("sb_qguide_last") || "");
  let _info = _sb_v632_computeStage(_p);

  _p.putInt("sb_qguide_views", _views);
  _p.putString("sb_qguide_stage", _info.stage);
  _p.putString("sb_qguide_last", _info.stage + "|" + _info.done + "/5");

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[FTB Quests 進度導引 #" + _views + "] §f目前章節=§e" + _sb_v632_stageZh(_info.stage) + " (" + _info.done + "/5)\n", "color": "aqua" },
        { "text": "§f下一步：" + _info.nextHint + "\n", "color": "white" },
        { "text": "[同步進度條] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion quest_sync sync" } },
        { "text": "[防禦提示] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion quest_tips defense" } },
        { "text": "[主堡提示] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion quest_tips citadel" } },
        { "text": "[開啟總控]", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion master panel" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, views: _views, stage: _info.stage, done: _info.done, panel: true };
  }

  _sb_v632_msg(
    _pl,
    "§b[FTB Quests 導引 #" + _views + "] §f階段=§e" + _sb_v632_stageZh(_info.stage) + " (" + _info.done + "/5)§f｜建議：" + _info.nextHint +
    ((_prevStage.length < 0 && _prevLast.length < 0) ? _prevLast : "")
  );
  return { ok: true, views: _views, stage: _info.stage, done: _info.done };
}

function _sb_cmdQuestSync(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _runs = Number(_p.getInt("sb_qsync_runs"));
  let _cdTick = Number(_p.getInt("sb_qsync_cd_tick"));
  let _info = _sb_v632_computeStage(_p);

  if (_m !== "sync" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v632_msg(_pl, "§b[任務里程碑同步] §f完成度=" + _info.done + "/5｜累計同步=" + _runs + "｜冷卻=" + _cdSec + "s");
    return { ok: true, runs: _runs, done: _info.done, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v632_msg(_pl, "§c[任務里程碑同步] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, runs: _runs, done: _info.done, cdTick: _cdTick };
  }

  _runs += 1;
  let _newCd = _tick + 200;
  _p.putInt("sb_qsync_runs", _runs);
  _p.putInt("sb_qsync_cd_tick", _newCd);

  let _bar = "";
  for (let _i = 0; _i < 5; _i++) _bar += (_i < _info.done ? "■" : "□");
  _sb_v632_msg(
    _pl,
    "§a[任務同步 #" + _runs + "] §f進度 §e[" + _bar + "] " + _info.done + "/5§f｜章節=" + _sb_v632_stageZh(_info.stage)
  );
  return { ok: true, runs: _runs, done: _info.done, cdTick: _newCd, stage: _info.stage };
}

function _sb_cmdQuestTips(_srv, _p, _pl, _topic) {
  let _t = String(_topic || "core").toLowerCase();
  let _views = Number(_p.getInt("sb_qtips_views")) + 1;
  let _prev = String(_p.getString("sb_qtips_last") || "");
  let _tip = "Shift+右鍵核心烽火台可開主控面板；執行 /bastion block_ux panel 檢視實機互動。";
  if (_t === "defense") {
    _tip = "Shift+右鍵防禦電動門可立即搶修城門；使用 /bastion defense_hub panel 強化護盾與砲塔。";
  } else if (_t === "economy") {
    _tip = "Shift+右鍵核心 48 格內木桶可一鍵領每日補給；使用 /bastion daily_claim claim 領綜合軍費與彈藥。";
  } else if (_t === "citadel") {
    _tip = "準備突擊異星主堡前請先用 /bastion citadel_recon 偵察，並以 /bastion strike_hub panel 配置火力支援。";
  } else {
    _t = "core";
  }

  _p.putInt("sb_qtips_views", _views);
  _p.putString("sb_qtips_last", _t);
  _sb_v632_msg(_pl, "§e[章節戰術提示 #" + _views + "｜" + _sb_v632_topicZh(_t) + "] §f" + _tip + (_prev.length < 0 ? _prev : ""));
  return { ok: true, views: _views, topic: _t };
}
