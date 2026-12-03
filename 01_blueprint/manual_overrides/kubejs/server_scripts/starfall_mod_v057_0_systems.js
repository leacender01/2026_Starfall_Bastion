// Priority: 1
// Starfall Bastion v0.57.0 Systems:
// 1. Blood Moon Boss Telegraphing & Choreography (/bastion boss_cue [status|trigger|force])
// 2. Outpost Supply Convoy Dispatch (/bastion dispatch [status|send|force])
// 3. Strategic War-Room Summary (/bastion warroom)
// 4. Aegis Overpulse Shockwave (/bastion overpulse [status|fire|force])

var _SB_V570_CLS = {};

function _sb_v570_cls(_k, _name) {
  if (_SB_V570_CLS[_k] === undefined) {
    try {
      _SB_V570_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V570_CLS[_k] = null;
    }
  }
  return _SB_V570_CLS[_k];
}

function _sb_v570_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v570_econPay(_pl, _cost) {
  let _econ = _sb_v570_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdBossCue(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _stage = Number(_p.getInt("sb_boss_cue_stage"));
  let _count = Number(_p.getInt("sb_boss_cue_count"));

  if (_m !== "trigger" && _m !== "force") {
    _sb_v570_msg(_pl, "§5[血月首領預警] §f目前預警階段=§e" + _stage + "/3§f｜累計觸發=§c" + _count);
    return { ok: true, stage: _stage, count: _count };
  }

  let _nextStage = (_stage % 3) + 1;
  let _nextCount = _count + 1;
  _p.putInt("sb_boss_cue_stage", _nextStage);
  _p.putInt("sb_boss_cue_count", _nextCount);

  let _labels = [
    "高空重力掃描（防空網警示）",
    "前線破城重砲蓄能（城門緊戒）",
    "深紅核能脈衝臨界（全員就戰鬥位）"
  ];
  let _txt = "§4§l[血月演出階段 " + _nextStage + "/3] §e" + _labels[_nextStage - 1];
  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try { _plist.get(_i).tell(_txt); } catch (_eBroadcast) {}
    }
  }
  return { ok: true, stage: _nextStage, count: _nextCount };
}

function _sb_cmdDispatch(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _runs = Number(_p.getInt("sb_dispatch_runs"));
  let _cdTick = Number(_p.getInt("sb_dispatch_cd_tick"));

  if (_m !== "send" && _m !== "force") {
    let _rem = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v570_msg(_pl, "§b[補給車隊調度] §f累計派遣=§e" + _runs + "§f｜冷卻剩餘=§e" + _rem + "s");
    return { ok: true, runs: _runs, coreRestored: 0, friendlyOutposts: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v570_msg(_pl, "§c[補給車隊調度] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, runs: _runs, coreRestored: 0, friendlyOutposts: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v570_econPay(_pl, 60);
    if (!_paid.ok) {
      _sb_v570_msg(_pl, "§c[補給車隊調度] §f派遣車隊需要 §660§f 銅幣。");
      return { ok: false, runs: _runs, coreRestored: 0, friendlyOutposts: 0, cdTick: _cdTick };
    }
  }

  let _friendlyOutposts = 0;
  if (typeof _sb_buildWarfrontOutpostList === "function") {
    try {
      let _list = _sb_buildWarfrontOutpostList(_p);
      for (let _i = 0; _i < _list.length; _i++) {
        if (String(_list[_i].owner) === "friendly") {
          _friendlyOutposts += 1;
        }
      }
    } catch (_eWf) {}
  }

  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _heal = 15 * Math.max(1, _friendlyOutposts);
  let _newCoreHp = Math.min(_coreMax, _coreHp + _heal);
  let _coreRestored = Math.max(0, _newCoreHp - _coreHp);
  _p.putInt("sb_core_hp", _newCoreHp);

  let _gateKeys = [
    "sb_gate_hp_north",
    "sb_gate_hp_south",
    "sb_gate_hp_east",
    "sb_gate_hp_west"
  ];
  for (let _g = 0; _g < _gateKeys.length; _g++) {
    let _gk = _gateKeys[_g];
    let _ghp = Number(_p.getInt(_gk));
    _p.putInt(_gk, Math.min(120, _ghp + 20));
  }

  _runs += 1;
  let _newCd = _tick + 3000;
  _p.putInt("sb_dispatch_runs", _runs);
  _p.putInt("sb_dispatch_cd_tick", _newCd);
  _sb_v570_msg(
    _pl,
    "§a[補給車隊調度] §f已整合 §a" + _friendlyOutposts + "§f 處我方據點：核心修復 §a+" + _coreRestored + "§f、四向城門 §a+20§f。"
  );
  return {
    ok: true,
    runs: _runs,
    coreRestored: _coreRestored,
    friendlyOutposts: _friendlyOutposts,
    cdTick: _newCd
  };
}

function _sb_cmdWarroom(_srv, _p, _pl) {
  let _autoAegis = Boolean(_p.getBoolean("sb_auto_aegis_enabled"));
  let _upkeep = Boolean(_p.getBoolean("sb_upkeep_enabled"));
  let _warchest = Number(_p.getInt("sb_warchest_copper"));
  let _weakpoint = String(_p.getString("sb_weakpoint_last") || "unknown");
  let _ratingScore = Number(_p.getInt("sb_rating_last_score"));

  let _views = Number(_p.getInt("sb_warroom_views")) + 1;
  _p.putInt("sb_warroom_views", _views);

  _sb_v570_msg(
    _pl,
    "§6§l[戰情室總覽 #" + _views + "] §f神盾閥=" + (_autoAegis ? "§aON" : "§7OFF") +
    "§f｜維護=" + (_upkeep ? "§aON" : "§7OFF") +
    "§f｜金庫=§6" + _warchest +
    "§f｜評級=§e" + _ratingScore +
    "§f｜弱點=§c" + _weakpoint
  );
  return {
    ok: true,
    views: _views,
    warchest: _warchest,
    ratingScore: _ratingScore,
    weakpoint: _weakpoint
  };
}

function _sb_cmdOverpulse(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_overpulse_uses"));
  let _cdTick = Number(_p.getInt("sb_overpulse_cd_tick"));

  if (_m !== "fire" && _m !== "force") {
    let _rem = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v570_msg(_pl, "§b[神盾超脈衝] §f累計施放=§e" + _uses + "§f｜冷卻剩餘=§e" + _rem + "s");
    return { ok: true, uses: _uses, affected: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v570_msg(_pl, "§c[神盾超脈衝] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, affected: 0, cdTick: _cdTick };
  }
  let _aegisUntil = Number(_p.getInt("sb_aegis_until"));
  if (!_force && _aegisUntil <= _tick) {
    _sb_v570_msg(_pl, "§c[神盾超脈衝] §f需在核心 Aegis 護盾啟動期間才能釋放超脈衝。");
    return { ok: false, uses: _uses, affected: 0, cdTick: _cdTick };
  }

  let _affected = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v570_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v570_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 24, _cy - 16, _cz - 24, _cx + 24, _cy + 16, _cz + 24);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.potionEffects.add("minecraft:slowness", 160, 2, false, true);
              _ent.attack(_lvl.damageSources().magic(), 4);
              _affected += 1;
            } catch (_ePulse) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_overpulse_uses", _uses);
  _p.putInt("sb_overpulse_cd_tick", _newCd);
  _sb_v570_msg(_pl, "§b[神盾超脈衝] §f脈衝震波擊緩 §e" + _affected + "§f 名逼近敵軍並造成 4 點魔法傷害。");
  return { ok: true, uses: _uses, affected: _affected, cdTick: _newCd };
}
