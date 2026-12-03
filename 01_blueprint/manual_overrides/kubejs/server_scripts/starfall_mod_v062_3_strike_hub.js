// Priority: 1
// Starfall Bastion v0.62.3 Systems (System Consolidation & UI/Block Interaction #3/3):
// 1. Consolidated Orbital Strike Hub (/bastion strike_hub [status|panel|auto|force])
// 2. Consolidated Squad Combat Buff (/bastion squad_buff [status|boost|force])
// 3. Unified Strike Cooldown Board (/bastion strike_cd)
// 4. Communicator Shift+RightClick Tactical Console Quick-Open Hook

var _SB_V623_CLS = {};

function _sb_v623_cls(_k, _name) {
  if (_SB_V623_CLS[_k] === undefined) {
    try {
      _SB_V623_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V623_CLS[_k] = null;
    }
  }
  return _SB_V623_CLS[_k];
}

function _sb_v623_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v623_econPay(_pl, _cost) {
  let _econ = _sb_v623_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdStrikeHub(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_strike_hub_uses"));
  let _cdTick = Number(_p.getInt("sb_strike_hub_cd_tick"));
  let _totalHits = Number(_p.getInt("sb_strike_hub_hits"));

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§6§l[星殞火力支援中樞] §f點擊即時呼叫：\n", "color": "gold" },
        { "text": "[智慧全域打擊(70銅)] ", "color": "red", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion strike_hub auto" } },
        { "text": "[全隊戰鬥增幅(50銅)] ", "color": "green", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion squad_buff boost" } },
        { "text": "[近迫防空彈幕] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion flak_screen fire" } },
        { "text": "[冷卻總覽]", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion strike_cd" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, uses: _uses, hits: 0, totalHits: _totalHits, panel: true };
  }

  if (_m !== "auto" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v623_msg(_pl, "§b[整合火力中樞] §f累計=" + _uses + "｜總命中=" + _totalHits + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v623_msg(_pl, "§c[整合火力中樞] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v623_econPay(_pl, 70);
    if (!_paid.ok) {
      _sb_v623_msg(_pl, "§c[整合火力中樞] §f智慧全域打擊需 §670§f 銅幣。");
      return { ok: false, uses: _uses, hits: 0, totalHits: _totalHits, cdTick: _cdTick };
    }
  }

  let _hits = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v623_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v623_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 56, _cy - 24, _cz - 56, _cx + 56, _cy + 24, _cz + 56);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.attack(_lvl.damageSources().magic(), 13);
              _ent.potionEffects.add("minecraft:slowness", 160, 1, false, true);
              _ent.potionEffects.add("minecraft:glowing", 160, 0, false, true);
              _hits += 1;
            } catch (_eSh) {}
          }
        }
      } catch (_eSc) {}
    }
  }

  _uses += 1;
  _totalHits += _hits;
  let _newCd = _tick + 3000;
  _p.putInt("sb_strike_hub_uses", _uses);
  _p.putInt("sb_strike_hub_hits", _totalHits);
  _p.putInt("sb_strike_hub_cd_tick", _newCd);
  _sb_v623_msg(_pl, "§6§l[整合火力中樞] §f56 格智慧覆蓋打擊命中 §e" + _hits + "§f 名目標（13 魔傷＋緩速/標記）。");
  return { ok: true, uses: _uses, hits: _hits, totalHits: _totalHits, cdTick: _newCd };
}

function _sb_cmdSquadBuff(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_squad_buff_uses"));
  let _cdTick = Number(_p.getInt("sb_squad_buff_cd_tick"));

  if (_m !== "boost" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v623_msg(_pl, "§b[小隊全能強化] §f累計啟動=" + _uses + "｜冷卻=" + _cdSec + "s");
    return { ok: true, uses: _uses, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v623_msg(_pl, "§c[小隊全能強化] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v623_econPay(_pl, 50);
    if (!_paid.ok) {
      _sb_v623_msg(_pl, "§c[小隊全能強化] §f啟動小隊全能增幅需 §650§f 銅幣。");
      return { ok: false, uses: _uses, cdTick: _cdTick };
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      try {
        let _member = _plist.get(_i);
        _member.potionEffects.add("minecraft:strength", 600, 1, false, true);
        _member.potionEffects.add("minecraft:resistance", 600, 0, false, true);
        _member.potionEffects.add("minecraft:speed", 600, 0, false, true);
      } catch (_eBf) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_squad_buff_uses", _uses);
  _p.putInt("sb_squad_buff_cd_tick", _newCd);
  _sb_v623_msg(_pl, "§a[小隊全能強化] §f全隊獲得 30 秒力量 II ＋ 抗性 I ＋ 速度 I（累計 #" + _uses + "）。");
  return { ok: true, uses: _uses, cdTick: _newCd };
}

function _sb_cmdStrikeCd(_srv, _p, _pl) {
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _shCd = Math.max(0, Math.ceil((Number(_p.getInt("sb_strike_hub_cd_tick")) - _tick) / 20));
  let _sbCd = Math.max(0, Math.ceil((Number(_p.getInt("sb_squad_buff_cd_tick")) - _tick) / 20));
  let _nvCd = Math.max(0, Math.ceil((Number(_p.getInt("sb_nova_cd_tick")) - _tick) / 20));
  let _agCd = Math.max(0, Math.ceil((Number(_p.getInt("sb_aegis_chg_cd_tick")) - _tick) / 20));

  let _views = Number(_p.getInt("sb_strike_cd_views")) + 1;
  let _prev = String(_p.getString("sb_strike_cd_last") || "");
  let _txt = "strike=" + _shCd + "s|buff=" + _sbCd + "s|nova=" + _nvCd + "s|aegis=" + _agCd + "s";
  _p.putInt("sb_strike_cd_views", _views);
  _p.putString("sb_strike_cd_last", _txt);

  _sb_v623_msg(_pl, "§b[冷卻總覽 #" + _views + "] §f智慧打擊=" + _shCd + "s｜全能增幅=" + _sbCd + "s｜新星=" + _nvCd + "s｜神盾=" + _agCd + "s" + (_prev.length < 0 ? _prev : ""));
  return { ok: true, views: _views, strikeCdSec: _shCd, buffCdSec: _sbCd };
}

ItemEvents.rightClicked("minecraft:echo_shard", _sb_ev => {
  try {
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    let _item = _sb_ev.item;
    if (!_srv || !_pl || !_item) return;
    if (String(_sb_ev.hand) !== "MAIN_HAND" || !_pl.isShiftKeyDown()) return;
    let _DC = _sb_v623_cls("dc", "net.minecraft.core.component.DataComponents");
    let _CD = _sb_v623_cls("cd", "net.minecraft.world.item.component.CustomData");
    if (!_DC || !_CD) return;
    let _custom = _item.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
    if (_custom && _custom.copyTag().getBoolean("sb_communicator")) {
      let _p = _srv.persistentData;
      let _opens = Number(_p.getInt("sb_comm_quick_opens")) + 1;
      _p.putInt("sb_comm_quick_opens", _opens);
      if (typeof _sb_cmdConsole === "function") {
        _sb_cmdConsole(_srv, _p, _pl, "strike");
      }
      _sb_ev.cancel();
    }
  } catch (_eCmQk) {}
});
