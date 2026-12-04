// Priority: 1
// Starfall Bastion v0.68.3 Systems (Mode B Local Patch #3/3 - Tactical Readiness Brief & Active Airdrop Beacon Ping):
// 1. Unified Tactical Readiness Brief & Clickable Panel (/bastion brief [status|panel|auto_on|auto_off])
// 2. Dusk Pre-Wave Auto-Brief (ServerEvents.tick, 100-tick throttle, once/day at tod 11500..11950)
// 3. Active Airdrop Beacon Ping (/bastion airdrop_ping [status|ping|force]) with 200-tick cooldown & flare FX

function _sb_v068_3_ensureKeys(_p) {
  if (!_p) return;
  if (!_p.contains("sb_brief_views")) _p.putInt("sb_brief_views", 0);
  if (!_p.contains("sb_brief_last_day")) _p.putInt("sb_brief_last_day", 0);
  if (!_p.contains("sb_brief_auto_off")) _p.putInt("sb_brief_auto_off", 0);
  if (!_p.contains("sb_airdrop_pings")) _p.putInt("sb_airdrop_pings", 0);
  if (!_p.contains("sb_airdrop_ping_cd")) _p.putInt("sb_airdrop_ping_cd", 0);
  if (!_p.contains("sb_tactical_brief_last")) _p.putString("sb_tactical_brief_last", "init");
}

function _sb_v068_3_getDayAndTod(_lvl) {
  if (!_lvl) return { dayNum: 1, tod: 0 };
  let _raw = (typeof _lvl.dayTime === "function") ? _lvl.dayTime() : _lvl.dayTime;
  let _dayTime = Math.max(0, Number(_raw || 0));
  return {
    dayNum: Math.floor(_dayTime / 24000) + 1,
    tod: _dayTime % 24000
  };
}

function _sb_v068_3_collectReadiness(_srv, _lvl, _p) {
  let _dt = _sb_v068_3_getDayAndTod(_lvl);
  let _dayNum = _dt.dayNum;
  let _dirsRaw = [];
  if (typeof _sb_getNightAttackDirs === "function") {
    try {
      _dirsRaw = _sb_getNightAttackDirs(_p, _dayNum, _srv, false) || [];
    } catch (_eDir) {}
  }
  let _dirsZh = [];
  for (let _di = 0; _di < _dirsRaw.length; _di++) {
    let _d = String(_dirsRaw[_di] || "");
    let _zh = (typeof _sb_dirZh === "function") ? _sb_dirZh(_d) : _d;
    if (_zh) _dirsZh.push(_zh);
  }

  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _powerLv = Math.max(0, Number(_p.getInt("sb_power_lv")));
  let _blackout = Number(_p.getInt("sb_power_blackout_until")) > _tick;
  let _ae2Unlocked = Boolean(_p.getBoolean("sb_ae2_unlocked"));

  let _adActive = Boolean(_p.getBoolean("sb_airdrop_active"));
  let _ax = _p.getInt("sb_airdrop_x");
  let _ay = _p.getInt("sb_airdrop_y");
  let _az = _p.getInt("sb_airdrop_z");
  let _adDir = "";
  if (_adActive) {
    _adDir = (typeof _sb_formatDirFromCore === "function")
      ? _sb_formatDirFromCore(_p, _ax, _az, "outskirts")
      : ("(" + _ax + ", " + _ay + ", " + _az + ")");
  }

  let _droneCount = 0;
  let _scanLvl = _lvl || (_srv ? _srv.overworld() : null);
  if (_scanLvl && _scanLvl.entities) {
    for (let _ei = 0; _ei < _scanLvl.entities.length; _ei++) {
      let _ent = _scanLvl.entities[_ei];
      if (_ent && _ent.isAlive() && _ent.tags && _ent.tags.contains("sb_ct_drone")) {
        _droneCount++;
      }
    }
  }

  return {
    dayNum: _dayNum,
    tod: _dt.tod,
    dirsRaw: _dirsRaw,
    dirsZh: _dirsZh,
    powerLv: _powerLv,
    blackout: _blackout,
    ae2Unlocked: _ae2Unlocked,
    adActive: _adActive,
    adX: _ax,
    adY: _ay,
    adZ: _az,
    adDir: _adDir,
    droneCount: _droneCount
  };
}

function _sb_v068_3_sendPanel(_srv, _pl, _info, _views) {
  if (!_srv || _pl == null) return;
  try {
    let _pname = String(_pl.scoreboardName);
    let _dirTxt = _info.dirsZh.length > 0 ? _info.dirsZh.join("、") : "待鎖定";
    let _pwrTxt = _info.blackout ? ("Lv" + _info.powerLv + " (斷電修復中)") : ("Lv" + _info.powerLv + (_info.ae2Unlocked ? "+AE2" : ""));
    let _adTxt = _info.adActive ? (_info.adDir + " [" + _info.adX + "," + _info.adZ + "]") : "無待領空投";
    let _panel = [
      "",
      { "text": "========== [Day " + _info.dayNum + " 星殞戰備簡報 #" + _views + "] ==========\n", "color": "gold", "bold": true },
      { "text": "夜襲方向: " + _dirTxt + " | 電網: " + _pwrTxt + " | 無人機: " + _info.droneCount + "架\n", "color": "white" },
      { "text": "戰術空投: " + _adTxt + "\n", "color": _info.adActive ? "yellow" : "gray" },
      { "text": "[Tempad 傳送面板] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion tp_panel" } },
      { "text": "[召回天台無人機] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion drone_regroup regroup" } },
      { "text": "[重發空投信標] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion airdrop_ping ping" } },
      { "text": "[防禦中樞面板] ", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion defense_hub panel" } },
      { "text": "[AE2 庫存] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ae2 stock" } },
      { "text": "[全基地修復] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion repair all" } },
      { "text": "[AE2 供電檢查]", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion ae2_power" } },
      { "text": "\n==========================================", "color": "gold" }
    ];
    _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
  } catch (_eTell) {}
}

function _sb_cmdTacticalBrief(_srv, _lvl, _p, _pl, _mode) {
  if (!_p) return { ok: false, err: "no_persistent_data" };
  _sb_v068_3_ensureKeys(_p);
  let _m = String(_mode || "panel").trim().toLowerCase();
  let _prevViews = Number(_p.getInt("sb_brief_views"));
  let _lastDay = Number(_p.getInt("sb_brief_last_day"));
  let _prevAutoOff = Number(_p.getInt("sb_brief_auto_off"));
  let _prevLast = String(_p.getString("sb_tactical_brief_last") || "");

  if (_m === "auto_on" || _m === "auto_off") {
    let _offVal = (_m === "auto_off") ? 1 : 0;
    _p.putInt("sb_brief_auto_off", _offVal);
    _p.putString("sb_tactical_brief_last", "brief_toggle|auto_off=" + _offVal);
    _sb_replyTarget(_pl || _srv, "§b[黃昏戰備自動播報] §f已切換為：" + (_offVal > 0 ? "§c關閉（可隨時輸入 /bastion brief auto_on 重新開啟）" : "§a開啟（每日入夜前自動播報）"));
    return {
      ok: true,
      mode: _m,
      views: _prevViews,
      lastDay: _lastDay,
      autoOff: Boolean(_offVal > 0),
      prevAutoOff: Boolean(_prevAutoOff > 0),
      prevLast: _prevLast
    };
  }

  let _info = _sb_v068_3_collectReadiness(_srv, _lvl, _p);
  let _nextViews = _prevViews + 1;
  let _lastStr = "brief|day=" + _info.dayNum + "|dirs=" + _info.dirsRaw.join(",") + "|ad=" + (_info.adActive ? 1 : 0);
  _p.putInt("sb_brief_views", _nextViews);
  _p.putString("sb_tactical_brief_last", _lastStr);

  let _dirSummary = _info.dirsZh.length > 0 ? _info.dirsZh.join("、") : "待鎖定";
  let _pwrState = _info.blackout ? ("§c斷電中(Lv" + _info.powerLv + ")") : ("§aLv" + _info.powerLv + (_info.ae2Unlocked ? "+AE2" : ""));
  let _adSummary = _info.adActive ? ("§e" + _info.adDir) : "§7無";
  _sb_replyTarget(
    _pl || _srv,
    "§6[Day " + _info.dayNum + " 戰備簡報 #" + _nextViews + "] §f夜襲方位=§c" + _dirSummary +
    " §f| 電網=" + _pwrState + " §f| 天台無人機=§b" + _info.droneCount +
    "§f架 | 空投=" + _adSummary + " §7(自動播報=" + (_prevAutoOff > 0 ? "關" : "開") + ")"
  );

  if (_m === "panel" && _srv && _pl != null) {
    _sb_v068_3_sendPanel(_srv, _pl, _info, _nextViews);
  }

  return {
    ok: true,
    mode: _m,
    views: _nextViews,
    lastDay: _lastDay,
    autoOff: Boolean(_prevAutoOff > 0),
    dayNum: _info.dayNum,
    dirs: _info.dirsZh,
    powerLv: _info.powerLv,
    blackout: _info.blackout,
    adActive: _info.adActive,
    droneCount: _info.droneCount,
    last: _lastStr,
    prevLast: _prevLast
  };
}

function _sb_cmdAirdropPing(_srv, _lvl, _p, _pl, _mode) {
  if (!_p) return { ok: false, err: "no_persistent_data" };
  _sb_v068_3_ensureKeys(_p);
  let _m = String(_mode || "ping").trim().toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _prevPings = Number(_p.getInt("sb_airdrop_pings"));
  let _cdTick = Number(_p.getInt("sb_airdrop_ping_cd"));
  let _prevLast = String(_p.getString("sb_tactical_brief_last") || "");

  if (!_p.getBoolean("sb_airdrop_active")) {
    _sb_replyTarget(_pl || _srv, "§7[空投信標指引] §f目前場上尚無未領取之星殞補給艙。");
    return {
      ok: true,
      active: false,
      pinged: false,
      pings: _prevPings,
      cdTick: _cdTick,
      prevLast: _prevLast
    };
  }

  let _ax = _p.getInt("sb_airdrop_x");
  let _ay = _p.getInt("sb_airdrop_y");
  let _az = _p.getInt("sb_airdrop_z");
  let _dirTxt = (typeof _sb_formatDirFromCore === "function")
    ? _sb_formatDirFromCore(_p, _ax, _az, "outskirts")
    : ("(" + _ax + ", " + _ay + ", " + _az + ")");

  if (_m === "status") {
    _sb_replyTarget(_pl || _srv, "§e[空投信標狀態] §f待領取補給艙位於 §b" + _dirTxt + " §7[" + _ax + ", " + _ay + ", " + _az + "]§f（輸入 §a/bastion airdrop_ping ping§f 重發信標煙火）");
    return {
      ok: true,
      active: true,
      pinged: false,
      dirLabel: _dirTxt,
      pos: [_ax, _ay, _az],
      pings: _prevPings,
      cdTick: _cdTick
    };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_replyTarget(_pl || _srv, "§c[空投信標指引] §f信標冷卻中（剩餘 §e" + _waitSec + "s§f），位置：§b" + _dirTxt + " §7[" + _ax + ", " + _ay + ", " + _az + "]");
    return {
      ok: false,
      active: true,
      pinged: false,
      cooldown: true,
      pings: _prevPings,
      cdTick: _cdTick
    };
  }

  if (_srv && typeof _sb_spawnAirdropFlareFx === "function") {
    try {
      _sb_spawnAirdropFlareFx(_srv, _ax, _ay + 1, _az);
    } catch (_eFl) {}
  }

  let _nextPings = _prevPings + 1;
  let _nextCd = _force ? _cdTick : (_tick + 200);
  let _lastStr = "airdrop_ping|x=" + _ax + "|z=" + _az + "|force=" + _force;
  _p.putInt("sb_airdrop_pings", _nextPings);
  _p.putInt("sb_airdrop_ping_cd", _nextCd);
  _p.putString("sb_tactical_brief_last", _lastStr);

  _sb_replyTarget(
    _pl || _srv,
    "§6[空投信標已重發] §f補給艙位於 §e" + _dirTxt + " §7[" + _ax + ", " + _ay + ", " + _az + "]§f！已於目標上空點亮終界光束與煙柱指引。"
  );

  return {
    ok: true,
    active: true,
    pinged: true,
    dirLabel: _dirTxt,
    pos: [_ax, _ay, _az],
    pings: _nextPings,
    cdTick: _nextCd,
    last: _lastStr
  };
}

ServerEvents.tick(_ev => {
  let _srv = _ev.server;
  if (!_srv) return;
  let _tick = Number(_srv.tickCount || 0);
  if (_tick <= 0 || (_tick % 100) !== 0) return;

  let _p = _srv.persistentData;
  if (!_p || !_p.getBoolean("sb_started")) return;
  _sb_v068_3_ensureKeys(_p);
  if (_p.getInt("sb_brief_auto_off") > 0) return;

  let _ow = _srv.overworld();
  if (!_ow) return;
  let _dt = _sb_v068_3_getDayAndTod(_ow);
  if (_dt.tod < 11500 || _dt.tod > 11950) return;
  if (_p.getInt("sb_brief_last_day") >= _dt.dayNum) return;

  _p.putInt("sb_brief_last_day", _dt.dayNum);
  let _info = _sb_v068_3_collectReadiness(_srv, _ow, _p);
  let _nextViews = Number(_p.getInt("sb_brief_views")) + 1;
  _p.putInt("sb_brief_views", _nextViews);
  _p.putString("sb_tactical_brief_last", "dusk_auto|day=" + _info.dayNum + "|dirs=" + _info.dirsRaw.join(",") + "|ad=" + (_info.adActive ? 1 : 0));

  let _dirSummary = _info.dirsZh.length > 0 ? _info.dirsZh.join("、") : "待鎖定";
  let _sentDusk = false;
  try {
    _sentDusk = _sb_emitAlert(_srv, _p, "warn", "§6§l[黃昏戰備提醒｜Day " + _info.dayNum + "] §f夜色將近！今晚預計敵襲方向：§c" + _dirSummary + "§f｜電網 §eLv" + _info.powerLv + "§f｜天台無人機 §b" + _info.droneCount + "§f 架" + (_info.adActive ? ("｜§e尚有待領空投：" + _info.adDir) : ""));
  } catch (_eTellAll) {}

  if (_sentDusk && _srv.players) {
    let _pLen = (typeof _srv.players.size === "function") ? _srv.players.size() : Number(_srv.players.length || 0);
    for (let _pi = 0; _pi < _pLen; _pi++) {
      let _plD = (typeof _srv.players.get === "function") ? _srv.players.get(_pi) : _srv.players[_pi];
      if (_plD) _sb_v068_3_sendPanel(_srv, _plD, _info, _nextViews);
    }
  }
});
