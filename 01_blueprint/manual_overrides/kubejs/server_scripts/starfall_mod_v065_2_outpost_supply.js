// Priority: 1
// Starfall Bastion v0.65.2 Systems (Expedition / Outpost Supply / Vehicle Combat #2/3):
// 1. Frontline Outpost Ammo & Armor Supply Drop (/bastion outpost_supply [status|panel|drop|force])
// 2. Active Supply Corridor Selector (/bastion supply_route [status|north|south|east|west])
// 3. Outpost Logistics Status Board (/bastion outpost_board)

var _SB_V652_CLS = {};

function _sb_v652_cls(_k, _name) {
  if (_SB_V652_CLS[_k] === undefined) {
    try {
      _SB_V652_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V652_CLS[_k] = null;
    }
  }
  return _SB_V652_CLS[_k];
}

function _sb_v652_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v652_dirZh(_d) {
  let _s = String(_d || "north").toLowerCase();
  if (_s === "north") return "北線";
  if (_s === "south") return "南線";
  if (_s === "east") return "東線";
  if (_s === "west") return "西線";
  return _s;
}

function _sb_v652_lastZh(_raw) {
  let _s = String(_raw || "");
  if (!_s) return "尚無紀錄";
  let _m = /^dir=([^|]+)\|drops=(\d+)$/.exec(_s);
  if (_m) return _sb_v652_dirZh(_m[1]) + " 第" + _m[2] + "次";
  return _s;
}

function _sb_v652_econPay(_pl, _cost) {
  let _econ = _sb_v652_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
  if (!_econ || _pl == null) return { ok: false, noEcon: true };
  try {
    let _bal = Number(_econ.getBalance(_pl));
    if (_bal < _cost) return { ok: false, bal: _bal };
    let _ok = Boolean(_econ.deductBalance(_pl, _cost));
    if (_ok) _econ.sendHudSync(_pl);
    return { ok: _ok, bal: _bal - (_ok ? _cost : 0) };
  } catch (_ePay) {
    return { ok: false, err: String(_ePay) };
  }
}

function _sb_cmdOutpostSupply(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _drops = Number(_p.getInt("sb_opsup_drops"));
  let _cdTick = Number(_p.getInt("sb_opsup_cd_tick"));
  let _last = String(_p.getString("sb_opsup_last") || "");
  let _dir = String(_p.getString("sb_sroute_dir") || "north");

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§6§l[前線據點補給線 v0.65.2] §f走廊=§e" + _sb_v652_dirZh(_dir) + " §f已投送=" + _drops + "\n", "color": "gold" },
        { "text": "[空投前線補彈(60銅)] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion outpost_supply drop" } },
        { "text": "[走廊:北] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion supply_route north" } },
        { "text": "[走廊:南] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion supply_route south" } },
        { "text": "[據點簡報] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion outpost_board" } },
        { "text": "[遠征集結]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion exp_hub panel" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, drops: _drops, cdTick: _cdTick, last: _last, dir: _dir, panel: true };
  }

  if (_m !== "drop" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v652_msg(
      _pl,
      "§b[前線據點補給] §f走廊=" + _sb_v652_dirZh(_dir) + "｜累計空投=" + _drops + "｜冷卻=" + _cdSec + "s｜最近=" + _sb_v652_lastZh(_last)
    );
    return { ok: true, drops: _drops, cdTick: _cdTick, last: _last, dir: _dir };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v652_msg(_pl, "§c[前線據點補給] §f空投冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, drops: _drops, cdTick: _cdTick, last: _last };
  }
  if (!_force) {
    let _paid = _sb_v652_econPay(_pl, 60);
    if (!_paid.ok) {
      _sb_v652_msg(_pl, "§c[前線據點補給] §f呼叫前線空投需 §660§f 銅幣。");
      return { ok: false, drops: _drops, cdTick: _cdTick, last: _last };
    }
  }

  if (_pl != null) {
    let _ammo = _sb_v652_cls("ammo", "com.starfall.bridge.StarfallVirtualAmmo");
    if (_ammo) {
      try {
        _ammo.addAmmo(_pl, "tacz:9mm", 64);
        _ammo.addAmmo(_pl, "tacz:556x45", 32);
        _ammo.syncPlayer(_pl);
      } catch (_eAm) {}
    }
    try {
      _pl.potionEffects.add("minecraft:absorption", 600, 0, false, true);
    } catch (_eAb) {}
  }

  _drops += 1;
  let _newCd = _tick + 600;
  let _snap = "dir=" + _dir + "|drops=" + _drops;
  _p.putInt("sb_opsup_drops", _drops);
  _p.putInt("sb_opsup_cd_tick", _newCd);
  _p.putString("sb_opsup_last", _snap);

  _sb_v652_msg(
    _pl,
    "§a[前線據點空投 #" + _drops + "] §f已向" + _sb_v652_dirZh(_dir) + "補發 9mm+64 / 5.56+32 ＋ 傷害吸收 I（30s）。"
  );
  return { ok: true, drops: _drops, cdTick: _newCd, last: _snap, dir: _dir };
}

function _sb_cmdSupplyRoute(_srv, _p, _pl, _mode) {
  let _cur = String(_p.getString("sb_sroute_dir") || "north");
  let _changes = Number(_p.getInt("sb_sroute_changes"));
  let _m = String(_mode || "status").toLowerCase();

  if (_m !== "north" && _m !== "south" && _m !== "east" && _m !== "west") {
    _sb_v652_msg(_pl, "§b[前線補給走廊] §f目前方向=§e" + _sb_v652_dirZh(_cur) + "§f｜切換=" + _changes + "（可選：北線 north｜南線 south｜東線 east｜西線 west）");
    return { ok: true, dir: _cur, changes: _changes };
  }

  _changes += 1;
  _p.putString("sb_sroute_dir", _m);
  _p.putInt("sb_sroute_changes", _changes);
  _sb_v652_msg(_pl, "§a[前線補給走廊] §f已指派主動補給方向為 §e" + _sb_v652_dirZh(_m) + "§f（累計調整 #" + _changes + "）。");
  return { ok: true, dir: _m, changes: _changes };
}

function _sb_cmdOutpostBoard(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_opboard_views")) + 1;
  let _prev = String(_p.getString("sb_opboard_last") || "");
  let _dir = String(_p.getString("sb_sroute_dir") || "north");
  let _drops = Number(_p.getInt("sb_opsup_drops"));
  let _claims = Number(_p.getInt("sb_airdrop_claim_count"));
  let _lode = Number(_p.getInt("sb_lodestone_clicks"));

  let _snap = "dir=" + _dir + "|drops=" + _drops + "|claims=" + _claims + "|lode=" + _lode;
  _p.putInt("sb_opboard_views", _views);
  _p.putString("sb_opboard_last", _snap);

  _sb_v652_msg(
    _pl,
    "§b[前線據點簡報 #" + _views + "] §f補給線=" + _sb_v652_dirZh(_dir) + "｜空投補給=" + _drops +
    "｜奪取空投艙=" + _claims + "｜磁石集結=" + _lode + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap };
}
