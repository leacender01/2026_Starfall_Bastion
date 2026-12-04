// Priority: 1
// Starfall Bastion v0.65.1 Systems (Expedition / Outpost Supply / Vehicle Combat #1/3):
// 1. Multiplayer Expedition Rally Hub (/bastion exp_hub [status|panel|rally|force])
// 2. Squad Tactical Role Switcher (/bastion squad_role [status|vanguard|medic|engineer|driver])
// 3. In-World Hook: Shift+RightClick minecraft:lodestone -> opens Expedition Hub panel

function _sb_v651_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v651_roleZh(_r) {
  let _s = String(_r || "vanguard").toLowerCase();
  if (_s === "vanguard") return "先鋒";
  if (_s === "medic") return "醫療";
  if (_s === "engineer") return "工兵";
  if (_s === "driver") return "駕駛";
  return _s;
}

function _sb_v651_lastZh(_raw) {
  let _s = String(_raw || "");
  if (!_s) return "尚無紀錄";
  let _m = /^online=(\d+)\|role=([^|]+)\|r=(\d+)$/.exec(_s);
  if (_m) return "在線" + _m[1] + "人・" + _sb_v651_roleZh(_m[2]) + " 第" + _m[3] + "次";
  return _s;
}

function _sb_cmdExpeditionHub(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _rallies = Number(_p.getInt("sb_exphub_rallies"));
  let _cdTick = Number(_p.getInt("sb_exphub_cd_tick"));
  let _last = String(_p.getString("sb_exphub_last") || "");
  let _role = String(_p.getString("sb_squad_role") || "vanguard");
  let _online = (_srv && _srv.players) ? Number(_srv.players.size()) : 0;

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§b§l[多人遠征集結中樞 v0.65.1] §f在線=" + _online + "人 §f職能=§e" + _sb_v651_roleZh(_role) + "\n", "color": "aqua" },
        { "text": "[發出集結令] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion exp_hub rally" } },
        { "text": "[切換:先鋒] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion squad_role vanguard" } },
        { "text": "[切換:醫療] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion squad_role medic" } },
        { "text": "[切換:工兵] ", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion squad_role engineer" } },
        { "text": "[切換:駕駛]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion squad_role driver" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, rallies: _rallies, cdTick: _cdTick, last: _last, online: _online, panel: true };
  }

  if (_m !== "rally" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v651_msg(
      _pl,
      "§b[遠征集結中樞] §f集結次數=" + _rallies + "｜冷卻=" + _cdSec + "s｜職能=" + _sb_v651_roleZh(_role) +
      "｜在線=" + _online + "｜最近=" + _sb_v651_lastZh(_last)
    );
    return { ok: true, rallies: _rallies, cdTick: _cdTick, last: _last, online: _online };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v651_msg(_pl, "§c[遠征集結中樞] §f集結冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, rallies: _rallies, cdTick: _cdTick, last: _last };
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        let _member = _plist.get(_i);
        _member.potionEffects.add("minecraft:speed", 600, 0, false, true);
        _member.potionEffects.add("minecraft:night_vision", 600, 0, false, true);
      } catch (_eBf) {}
    }
  }

  _rallies += 1;
  let _newCd = _tick + 600;
  let _snap = "online=" + _online + "|role=" + _role + "|r=" + _rallies;
  _p.putInt("sb_exphub_rallies", _rallies);
  _p.putInt("sb_exphub_cd_tick", _newCd);
  _p.putString("sb_exphub_last", _snap);

  _sb_v651_msg(
    _pl,
    "§a[遠征集結令 #" + _rallies + "] §f全隊已獲 30 秒移動加速＋夜視｜職能=" + _sb_v651_roleZh(_role) + "｜參與=" + _online + " 人。"
  );
  return { ok: true, rallies: _rallies, cdTick: _newCd, last: _snap, online: _online };
}

function _sb_cmdSquadRole(_srv, _p, _pl, _mode) {
  let _cur = String(_p.getString("sb_squad_role") || "vanguard");
  let _changes = Number(_p.getInt("sb_squad_role_changes"));
  let _m = String(_mode || "status").toLowerCase();

  if (_m !== "vanguard" && _m !== "medic" && _m !== "engineer" && _m !== "driver") {
    _sb_v651_msg(_pl, "§b[遠征職能編組] §f目前=§e" + _sb_v651_roleZh(_cur) + "§f｜變更=" + _changes + "（可選：先鋒 vanguard｜醫療 medic｜工兵 engineer｜駕駛 driver）");
    return { ok: true, role: _cur, changes: _changes };
  }

  _changes += 1;
  _p.putString("sb_squad_role", _m);
  _p.putInt("sb_squad_role_changes", _changes);
  _sb_v651_msg(_pl, "§a[遠征職能編組] §f已切換職能為 §e" + _sb_v651_roleZh(_m) + "§f（累計變更 #" + _changes + "）。");
  return { ok: true, role: _m, changes: _changes };
}

BlockEvents.rightClicked("minecraft:lodestone", _sb_ev => {
  try {
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    if (!_srv || !_pl) return;
    if (String(_sb_ev.hand) !== "MAIN_HAND" || !_pl.isShiftKeyDown()) return;
    let _p = _srv.persistentData;
    let _clicks = Number(_p.getInt("sb_lodestone_clicks")) + 1;
    _p.putInt("sb_lodestone_clicks", _clicks);
    _sb_cmdExpeditionHub(_srv, _srv.overworld(), _p, _pl, "panel");
    _sb_ev.cancel();
  } catch (_eLdClk) {}
});
