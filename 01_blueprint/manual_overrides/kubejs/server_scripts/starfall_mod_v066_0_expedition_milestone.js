// Priority: 1
// Starfall Bastion v0.66.0 Systems (Expedition / Outpost Supply / Vehicle Combat Milestone):
// 1. Unified Warfront & Expedition Master (/bastion warfront_master [status|panel|deploy|force])
// 2. Unified Warfront & Logistics Audit (/bastion warfront_audit)

function _sb_v660_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v660_roleZh(_r) {
  let _s = String(_r || "vanguard").toLowerCase();
  if (_s === "vanguard") return "先鋒";
  if (_s === "medic") return "醫療";
  if (_s === "engineer") return "工兵";
  if (_s === "driver") return "駕駛";
  return _s;
}

function _sb_v660_dirZh(_d) {
  let _s = String(_d || "north").toLowerCase();
  if (_s === "north") return "北線";
  if (_s === "south") return "南線";
  if (_s === "east") return "東線";
  if (_s === "west") return "西線";
  return _s;
}

function _sb_v660_docZh(_d) {
  let _s = String(_d || "assault").toLowerCase();
  if (_s === "assault") return "突擊";
  if (_s === "escort") return "護航";
  if (_s === "recon") return "偵察";
  return _s;
}

function _sb_cmdWarfrontMaster(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_wfmaster_uses"));
  let _cdTick = Number(_p.getInt("sb_wfmaster_cd_tick"));
  let _role = String(_p.getString("sb_squad_role") || "vanguard");
  let _dir = String(_p.getString("sb_sroute_dir") || "north");
  let _doc = String(_p.getString("sb_veh_doc") || "assault");

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§6§l[前線戰區總控指揮 v0.66] §f職能=" + _sb_v660_roleZh(_role) + " §f走廊=" + _sb_v660_dirZh(_dir) + " §f準則=" + _sb_v660_docZh(_doc) + "\n", "color": "gold" },
        { "text": "[全軍出征部署] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion warfront_master deploy" } },
        { "text": "[遠征集結] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion exp_hub panel" } },
        { "text": "[據點補給] ", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion outpost_supply panel" } },
        { "text": "[載具整補] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion veh_hub panel" } },
        { "text": "[戰區總檢]", "color": "light_purple", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion warfront_audit" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, cdTick: _cdTick, role: _role, dir: _dir, doc: _doc, panel: true };
  }

  if (_m !== "deploy" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v660_msg(
      _pl,
      "§b[戰區總控指揮] §f部署次數=" + _uses + "｜冷卻=" + _cdSec + "s｜職能=" + _sb_v660_roleZh(_role) +
      "｜走廊=" + _sb_v660_dirZh(_dir) + "｜準則=" + _sb_v660_docZh(_doc)
    );
    return { ok: true, uses: _uses, cdTick: _cdTick, role: _role, dir: _dir, doc: _doc };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v660_msg(_pl, "§c[戰區總控指揮] §f戰區部署冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick, role: _role, dir: _dir, doc: _doc };
  }

  if (typeof _sb_cmdConvoyLog === "function") {
    try { _sb_cmdConvoyLog(_srv, _p, _pl); } catch (_eCl) {}
  }

  _uses += 1;
  let _newCd = _tick + 600;
  _p.putInt("sb_wfmaster_uses", _uses);
  _p.putInt("sb_wfmaster_cd_tick", _newCd);

  _sb_v660_msg(
    _pl,
    "§a[戰區總控指揮 #" + _uses + "] §f遠征小隊・前線補給・載具準則已整合部署｜職能=" + _sb_v660_roleZh(_role) +
    "｜線=" + _sb_v660_dirZh(_dir) + "｜準則=" + _sb_v660_docZh(_doc)
  );
  return { ok: true, uses: _uses, cdTick: _newCd, role: _role, dir: _dir, doc: _doc };
}

function _sb_cmdWarfrontAudit(_srv, _lvl, _p, _pl) {
  let _views = Number(_p.getInt("sb_wfaudit_views")) + 1;
  let _prev = String(_p.getString("sb_wfaudit_last") || "");
  let _role = String(_p.getString("sb_squad_role") || "vanguard");
  let _dir = String(_p.getString("sb_sroute_dir") || "north");
  let _doc = String(_p.getString("sb_veh_doc") || "assault");
  let _rallies = Number(_p.getInt("sb_exphub_rallies"));
  let _drops = Number(_p.getInt("sb_opsup_drops"));
  let _veh = Number(_p.getInt("sb_vehhub_uses"));

  let _snap = "role=" + _role + "|dir=" + _dir + "|doc=" + _doc + "|ops=" + (_rallies + _drops + _veh);
  _p.putInt("sb_wfaudit_views", _views);
  _p.putString("sb_wfaudit_last", _snap);

  _sb_v660_msg(
    _pl,
    "§b[戰區遠征稽核 #" + _views + "] §f職能=" + _sb_v660_roleZh(_role) + "｜補給線=" + _sb_v660_dirZh(_dir) + "｜準則=" + _sb_v660_docZh(_doc) +
    "｜累計行動(集/投/車)=" + _rallies + "/" + _drops + "/" + _veh + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap };
}
