// Priority: 1
// Starfall Bastion v0.68.2 Systems (Mode B Local Patch #2/3 - Base Facility Interactive UX):
// 1. Clickable Tempad Warp Panel (right-click tempad:timedoor_projector or /bastion tp_panel)
// 2. Rooftop Combat Drone Recall & Regroup (/bastion drone_regroup [status|regroup|force])
// 3. Non-creative Block Break Protection for key base facilities within 24 blocks of core

var _SB_V068_2_PROTECTED_BLOCKS = {
  "tempad:timedoor_projector": "Tempad 前線傳送儀",
  "celestech:drone_hangar": "CelesTech 無人機停機坪",
  "celestech:stellar_cannon": "CelesTech 星殞防空砲",
  "celestech:chip_bank": "CelesTech 晶片數據庫"
};

function _sb_v068_2_ensureKeys(_p) {
  if (!_p) return;
  if (!_p.contains("sb_tp_panel_opens")) _p.putInt("sb_tp_panel_opens", 0);
  if (!_p.contains("sb_drone_regroups")) _p.putInt("sb_drone_regroups", 0);
  if (!_p.contains("sb_drone_regroup_cd")) _p.putInt("sb_drone_regroup_cd", 0);
  if (!_p.contains("sb_facility_ux_last")) _p.putString("sb_facility_ux_last", "init");
}

function _sb_v068_2_dirLabel(_p, _tx, _tz, _lane) {
  if (typeof _sb_formatDirFromCore === "function") {
    return _sb_formatDirFromCore(_p, _tx, _tz, _lane || "");
  }
  let _cx = _p.getInt("sb_core_x");
  let _cz = _p.getInt("sb_core_z");
  return Math.round(Math.hypot(_tx - _cx, _tz - _cz)) + "m";
}

function _sb_v068_2_collectTpTargets(_p) {
  let _outposts = [];
  if (typeof _sb_buildWarfrontOutpostList === "function") {
    try {
      let _all = _sb_buildWarfrontOutpostList(_p);
      for (let _i = 0; _i < _all.length; _i++) {
        let _o = _all[_i];
        if (_o && _o.owner === "friendly") {
          let _idx1 = _outposts.length + 1;
          _outposts.push({
            idx1: _idx1,
            code: String(_o.code || ("OP" + _idx1)),
            x: Number(_o.x),
            z: Number(_o.z),
            lane: String(_o.lane || ""),
            dirLabel: _sb_v068_2_dirLabel(_p, Number(_o.x), Number(_o.z), String(_o.lane || ""))
          });
        }
      }
    } catch (_eOp) {}
  }

  let _miners = [];
  if (typeof _sb_getAllOreNodes === "function") {
    try {
      let _nodes = _sb_getAllOreNodes(_p);
      for (let _mi = 0; _mi < _nodes.length; _mi++) {
        let _nd = _nodes[_mi];
        let _lv = _p.getInt("sb_rig_lv_" + _nd.id);
        if (_lv > 0) {
          let _rx = _p.getInt("sb_rig_x_" + _nd.id);
          let _ry = _p.getInt("sb_rig_y_" + _nd.id);
          let _rz = _p.getInt("sb_rig_z_" + _nd.id);
          _miners.push({
            id: String(_nd.id),
            lv: _lv,
            x: _rx,
            y: _ry,
            z: _rz,
            dirLabel: _sb_v068_2_dirLabel(_p, _rx, _rz, "")
          });
        }
      }
    } catch (_eMn) {}
  }

  return { outposts: _outposts, miners: _miners };
}

function _sb_cmdTpPanel(_srv, _lvl, _p, _pl) {
  if (!_p) return { ok: false, err: "no_persistent_data" };
  _sb_v068_2_ensureKeys(_p);
  let _prevOpens = Number(_p.getInt("sb_tp_panel_opens"));
  let _prevLast = String(_p.getString("sb_facility_ux_last") || "");
  let _built = Boolean(_p.getInt("sb_tempad_built") > 0);
  if (!_built) {
    _p.putString("sb_facility_ux_last", "tp_panel_unbuilt");
    _sb_replyTarget(_pl || _srv, "§e[Tempad 傳送面板] §f尚未建置 Tempad 前線傳送儀，請先於科技樹或核心建置解鎖！");
    return {
      ok: false,
      built: false,
      opens: _prevOpens,
      prevLast: _prevLast,
      outposts: 0,
      miners: 0
    };
  }

  let _targets = _sb_v068_2_collectTpTargets(_p);
  let _nextOpens = _prevOpens + 1;
  let _lastStr = "tp_panel|outposts=" + _targets.outposts.length + "|miners=" + _targets.miners.length;
  _p.putInt("sb_tp_panel_opens", _nextOpens);
  _p.putString("sb_facility_ux_last", _lastStr);

  if (_srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "========== [Tempad 前線傳送面板] ==========\n", "color": "aqua", "bold": true },
        { "text": "點擊下方節點即可直接傳送（第 " + _nextOpens + " 次開啟）：\n", "color": "gray" },
        {
          "text": "[基地核心 (Core)] ",
          "color": "green",
          "bold": true,
          "clickEvent": { "action": "run_command", "value": "/bastion tp core" },
          "hoverEvent": { "action": "show_text", "contents": "傳送回基地核心廣場" }
        }
      ];

      for (let _oi = 0; _oi < _targets.outposts.length; _oi++) {
        let _o = _targets.outposts[_oi];
        _panel.push({ "text": "\n" });
        _panel.push({
          "text": "[前哨 " + _o.idx1 + ":" + _o.code + " · " + _o.dirLabel + "] ",
          "color": "yellow",
          "bold": true,
          "clickEvent": { "action": "run_command", "value": "/bastion tp outpost " + _o.idx1 },
          "hoverEvent": { "action": "show_text", "contents": "傳送至友軍前哨 " + _o.code + " (" + _o.x + ", " + _o.z + ")" }
        });
      }

      for (let _mi = 0; _mi < _targets.miners.length; _mi++) {
        let _m = _targets.miners[_mi];
        _panel.push({ "text": "\n" });
        _panel.push({
          "text": "[礦機 " + _m.id + " Lv" + _m.lv + " · " + _m.dirLabel + "] ",
          "color": "gold",
          "bold": true,
          "clickEvent": { "action": "run_command", "value": "/bastion tp miner " + _m.id },
          "hoverEvent": { "action": "show_text", "contents": "傳送至已架設礦機 " + _m.id + " (" + _m.x + ", " + _m.y + ", " + _m.z + ")" }
        });
      }

      if (_targets.outposts.length === 0 && _targets.miners.length === 0) {
        _panel.push({ "text": "\n（目前尚無友軍前哨或已架設礦機）", "color": "dark_gray" });
      }
      _panel.push({ "text": "\n=========================================", "color": "aqua" });
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_eTell) {
      _sb_replyTarget(_pl || _srv, "§b[Tempad 傳送面板] §f友軍前哨=" + _targets.outposts.length + "｜礦機=" + _targets.miners.length);
    }
  } else {
    _sb_replyTarget(_pl || _srv, "§b[Tempad 傳送面板] §f友軍前哨=" + _targets.outposts.length + "｜礦機=" + _targets.miners.length);
  }

  return {
    ok: true,
    built: true,
    opens: _nextOpens,
    outposts: _targets.outposts.length,
    miners: _targets.miners.length,
    last: _lastStr
  };
}

function _sb_cmdDroneRegroup(_srv, _lvl, _p, _pl, _mode) {
  if (!_p) return { ok: false, err: "no_persistent_data" };
  _sb_v068_2_ensureKeys(_p);
  let _m = String(_mode || "status").trim().toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _prevRegroups = Number(_p.getInt("sb_drone_regroups"));
  let _cdTick = Number(_p.getInt("sb_drone_regroup_cd"));
  let _prevLast = String(_p.getString("sb_facility_ux_last") || "");

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _hx = _cx - 9;
  let _hy = _cy + 9;
  let _hz = _cz - 11;
  let _targetY = _hy + 1.2;

  let _drones = [];
  let _strayCount = 0;
  let _levels = [];
  if (_lvl != null) {
    _levels.push(_lvl);
  } else if (_srv != null && _srv.allLevels) {
    let _itL = _srv.allLevels.iterator();
    while (_itL.hasNext()) {
      _levels.push(_itL.next());
    }
  }

  for (let _li = 0; _li < _levels.length; _li++) {
    let _scanLvl = _levels[_li];
    if (!_scanLvl || !_scanLvl.entities) continue;
    for (let _ei = 0; _ei < _scanLvl.entities.length; _ei++) {
      let _ent = _scanLvl.entities[_ei];
      if (_ent && _ent.isAlive() && _ent.tags && _ent.tags.contains("sb_ct_drone")) {
        _drones.push(_ent);
        let _dy = Math.abs(Number(_ent.y) - _targetY);
        let _dh = Math.hypot(Number(_ent.x) - (_hx + 0.5), Number(_ent.z) - (_hz + 0.5));
        if (_dy > 4.0 || _dh > 40.0) {
          _strayCount++;
        }
      }
    }
  }

  if (_m !== "regroup" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_replyTarget(
      _pl || _srv,
      "§b[天台無人機狀態] §f巡邏機群 §e" + _drones.length + "§f 架｜離隊/高空 §e" + _strayCount +
      "§f 架｜停機坪=(" + _hx + "," + _targetY.toFixed(1) + "," + _hz + ")｜累計整隊 §a" + _prevRegroups +
      "§f 次｜冷卻 §e" + _cdSec + "s§f（§a/bastion drone_regroup regroup§f）"
    );
    return {
      ok: true,
      mode: "status",
      total: _drones.length,
      stray: _strayCount,
      regroups: _prevRegroups,
      cdTick: _cdTick,
      prevLast: _prevLast
    };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_replyTarget(_pl || _srv, "§c[天台無人機整隊] §f冷卻中，請於 §e" + _waitSec + "s§f 後再試。");
    return {
      ok: false,
      mode: _m,
      cooldown: true,
      total: _drones.length,
      regroups: _prevRegroups,
      cdTick: _cdTick
    };
  }

  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _Vec3 = _sb_cls("net.minecraft.world.phys.Vec3");
  let _moved = 0;
  for (let _di = 0; _di < _drones.length; _di++) {
    let _dr = _drones[_di];
    let _ox = (_di % 3 - 1) * 0.8;
    let _oz = (Math.floor(_di / 3) % 3 - 1) * 0.8;
    let _rx = _hx + 0.5 + _ox;
    let _rz = _hz + 0.5 + _oz;
    try {
      if (_Pos && typeof _dr.setHangar === "function") _dr.setHangar(new _Pos(_hx, _hy, _hz));
      if (_Vec3 && typeof _dr.setOrigenPatrulla === "function") _dr.setOrigenPatrulla(new _Vec3(_hx + 0.5, _targetY, _hz + 0.5));
      if (typeof _dr.setPos === "function") _dr.setPos(_rx, _targetY, _rz);
      if (_Vec3 && typeof _dr.setDeltaMovement === "function") _dr.setDeltaMovement(new _Vec3(0, 0, 0));
      _moved++;
    } catch (_eMv) {}
  }

  let _nextRegroups = _prevRegroups + 1;
  let _nextCd = _force ? _cdTick : (_tick + 600);
  let _lastStr = "drone_regroup|moved=" + _moved + "|total=" + _drones.length + "|force=" + _force;
  _p.putInt("sb_drone_regroups", _nextRegroups);
  _p.putInt("sb_drone_regroup_cd", _nextCd);
  _p.putString("sb_facility_ux_last", _lastStr);

  _sb_replyTarget(
    _pl || _srv,
    "§a[天台無人機整隊] §f已將 §e" + _moved + "/" + _drones.length + "§f 架戰鬥無人機重新綁定並召回 2F 裝甲天台 (" + _hx + ", " + _targetY.toFixed(1) + ", " + _hz + ")！"
  );

  return {
    ok: true,
    mode: _m,
    moved: _moved,
    total: _drones.length,
    regroups: _nextRegroups,
    cdTick: _nextCd,
    last: _lastStr,
    hangar: [_hx, _targetY, _hz]
  };
}

BlockEvents.rightClicked("tempad:timedoor_projector", _ev => {
  let _lvl = _ev.level;
  if (!_lvl || _lvl.isClientSide()) return;
  let _srv = _lvl.server;
  let _p = _srv ? _srv.persistentData : null;
  if (!_p) return;
  let _pos = _ev.block.pos;
  let _tx = _p.getInt("sb_core_x") - 3;
  let _ty = _p.getInt("sb_core_y");
  let _tz = _p.getInt("sb_core_z") + 8;
  if (Math.abs(_pos.x - _tx) <= 2 && Math.abs(_pos.y - _ty) <= 3 && Math.abs(_pos.z - _tz) <= 2) {
    _ev.cancel();
    _sb_cmdTpPanel(_srv, _lvl, _p, _ev.player);
  }
});

BlockEvents.broken(_ev => {
  let _lvl = _ev.level;
  if (!_lvl || _lvl.isClientSide()) return;
  let _id = String(_ev.block.id || "");
  let _label = _SB_V068_2_PROTECTED_BLOCKS[_id];
  if (!_label) return;
  let _pl = _ev.player;
  if (_pl && typeof _pl.isCreative === "function" && _pl.isCreative()) return;
  let _srv = _lvl.server;
  let _p = _srv ? _srv.persistentData : null;
  if (!_p) return;
  let _pos = _ev.block.pos;
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  if (Math.abs(_pos.x - _cx) <= 24 && Math.abs(_pos.y - _cy) <= 24 && Math.abs(_pos.z - _cz) <= 24) {
    _ev.cancel();
    if (_pl != null) {
      try {
        _pl.tell("§c[基地設施保護] §f核心關鍵設施「§e" + _label + "§f」受防護鎖定，非創造模式無法拆毀！");
      } catch (_eMsgP) {}
    }
  }
});
