// Priority: 1
// Starfall Bastion v0.65.3 Systems (Expedition / Outpost Supply / Vehicle Combat #3/3):
// 1. Vehicle Crew Combat Readiness Hub (/bastion veh_hub [status|panel|tune|force])
// 2. Armored Convoy Tactical Doctrine (/bastion veh_doctrine [status|assault|escort|recon])
// 3. Convoy & Expedition Operations Log (/bastion convoy_log)

var _SB_V653_CLS = {};

function _sb_v653_cls(_k, _name) {
  if (_SB_V653_CLS[_k] === undefined) {
    try {
      _SB_V653_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V653_CLS[_k] = null;
    }
  }
  return _SB_V653_CLS[_k];
}

function _sb_v653_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v653_docZh(_d) {
  let _s = String(_d || "assault").toLowerCase();
  if (_s === "assault") return "突擊";
  if (_s === "escort") return "護航";
  if (_s === "recon") return "偵察";
  return _s;
}

function _sb_v653_lastZh(_raw) {
  let _s = String(_raw || "");
  if (!_s) return "尚無紀錄";
  let _m = /^doc=([^|]+)\|uses=(\d+)$/.exec(_s);
  if (_m) return _sb_v653_docZh(_m[1]) + " 第" + _m[2] + "次";
  return _s;
}

function _sb_v653_econPay(_pl, _cost) {
  let _econ = _sb_v653_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdVehHub(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_vehhub_uses"));
  let _cdTick = Number(_p.getInt("sb_vehhub_cd_tick"));
  let _last = String(_p.getString("sb_vehhub_last") || "");
  let _doc = String(_p.getString("sb_veh_doc") || "assault");

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§6§l[載具作戰整補中樞 v0.65.3] §f準則=§e" + _sb_v653_docZh(_doc) + " §f整備=" + _uses + "\n", "color": "gold" },
        { "text": "[車組抗火夜視(55銅)] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion veh_hub tune" } },
        { "text": "[準則:突擊] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion veh_doctrine assault" } },
        { "text": "[準則:護航] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion veh_doctrine escort" } },
        { "text": "[準則:偵察] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion veh_doctrine recon" } },
        { "text": "[車隊日誌]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion convoy_log" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, cdTick: _cdTick, last: _last, doc: _doc, panel: true };
  }

  if (_m !== "tune" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v653_msg(
      _pl,
      "§b[載具作戰中樞] §f準則=" + _sb_v653_docZh(_doc) + "｜整備次數=" + _uses + "｜冷卻=" + _cdSec + "s｜最近=" + _sb_v653_lastZh(_last)
    );
    return { ok: true, uses: _uses, cdTick: _cdTick, last: _last, doc: _doc };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v653_msg(_pl, "§c[載具作戰中樞] §f整補冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick, last: _last };
  }
  if (!_force) {
    let _paid = _sb_v653_econPay(_pl, 55);
    if (!_paid.ok) {
      _sb_v653_msg(_pl, "§c[載具作戰中樞] §f車組作戰整補需 §655§f 銅幣。");
      return { ok: false, uses: _uses, cdTick: _cdTick, last: _last };
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        let _member = _plist.get(_i);
        _member.potionEffects.add("minecraft:fire_resistance", 900, 0, false, true);
        _member.potionEffects.add("minecraft:night_vision", 900, 0, false, true);
      } catch (_eBf) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 600;
  let _snap = "doc=" + _doc + "|uses=" + _uses;
  _p.putInt("sb_vehhub_uses", _uses);
  _p.putInt("sb_vehhub_cd_tick", _newCd);
  _p.putString("sb_vehhub_last", _snap);

  _sb_v653_msg(
    _pl,
    "§a[載具作戰整補 #" + _uses + "] §f全車組獲得 45 秒防火＋夜視協同｜準則=" + _sb_v653_docZh(_doc) + "。"
  );
  return { ok: true, uses: _uses, cdTick: _newCd, last: _snap, doc: _doc };
}

function _sb_cmdVehDoctrine(_srv, _p, _pl, _mode) {
  let _cur = String(_p.getString("sb_veh_doc") || "assault");
  let _changes = Number(_p.getInt("sb_veh_doc_changes"));
  let _m = String(_mode || "status").toLowerCase();

  if (_m !== "assault" && _m !== "escort" && _m !== "recon") {
    _sb_v653_msg(_pl, "§b[裝甲車隊準則] §f目前=§e" + _sb_v653_docZh(_cur) + "§f｜切換=" + _changes + "（可選：突擊 assault｜護航 escort｜偵察 recon）");
    return { ok: true, doc: _cur, changes: _changes };
  }

  _changes += 1;
  _p.putString("sb_veh_doc", _m);
  _p.putInt("sb_veh_doc_changes", _changes);
  _sb_v653_msg(_pl, "§a[裝甲車隊準則] §f已切換為 §e" + _sb_v653_docZh(_m) + "§f（累計變更 #" + _changes + "）。");
  return { ok: true, doc: _m, changes: _changes };
}

function _sb_cmdConvoyLog(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_convoy_views")) + 1;
  let _prev = String(_p.getString("sb_convoy_last") || "");
  let _doc = String(_p.getString("sb_veh_doc") || "assault");
  let _vehUses = Number(_p.getInt("sb_vehhub_uses"));
  let _opDrops = Number(_p.getInt("sb_opsup_drops"));
  let _rallies = Number(_p.getInt("sb_exphub_rallies"));

  let _snap = "doc=" + _doc + "|veh=" + _vehUses + "|drop=" + _opDrops + "|rally=" + _rallies;
  _p.putInt("sb_convoy_views", _views);
  _p.putString("sb_convoy_last", _snap);

  _sb_v653_msg(
    _pl,
    "§b[車隊與遠征日誌 #" + _views + "] §f準則=" + _sb_v653_docZh(_doc) + "｜載具整備=" + _vehUses +
    "｜前線空投=" + _opDrops + "｜遠征集結=" + _rallies + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap };
}
