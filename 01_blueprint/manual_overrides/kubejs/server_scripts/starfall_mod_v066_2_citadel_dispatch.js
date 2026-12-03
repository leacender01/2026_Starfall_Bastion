// Priority: 1
// Starfall Bastion v0.66.2 Systems (Citadel Troop Dispatch & Guard Cap #2/3):
// 1. Periodic Alien Citadel Vanguard Dispatch (Day 3+) + /bastion citadel_dispatch [status|trigger|force]

var _SB_V662_CLS = {};

function _sb_v662_cls(_k, _name) {
  if (_SB_V662_CLS[_k] === undefined) {
    try {
      _SB_V662_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V662_CLS[_k] = null;
    }
  }
  return _SB_V662_CLS[_k];
}

function _sb_v662_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v662_countDispatch(_lvl, _cx, _cy, _cz, _rx, _rz) {
  if (!_lvl) return 0;
  let _AABB = _sb_v662_cls("aabb", "net.minecraft.world.phys.AABB");
  let _Monster = _sb_v662_cls("mob", "net.minecraft.world.entity.monster.Monster");
  if (!_AABB || !_Monster) return 0;
  try {
    let _minX = Math.min(_cx, _rx) - 96;
    let _maxX = Math.max(_cx, _rx) + 96;
    let _minZ = Math.min(_cz, _rz) - 96;
    let _maxZ = Math.max(_cz, _rz) + 96;
    let _box = new _AABB(_minX, -32, _minZ, _maxX, 256, _maxZ);
    let _ents = _lvl.getEntitiesOfClass(_Monster, _box);
    let _cnt = 0;
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (_e && _e.isAlive() && _e.tags && _e.tags.contains("sb_citadel_dispatch")) {
        _cnt += 1;
      }
    }
    return _cnt;
  } catch (_eCnt) {
    return 0;
  }
}

function _sb_cmdCitadelDispatch(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _dispatches = Number(_p.getInt("sb_cit_dispatches"));
  let _lastTick = Number(_p.getInt("sb_cit_disp_last_tick"));
  let _last = String(_p.getString("sb_cit_disp_last") || "");
  let _citAlive = Boolean(_p.getBoolean("sb_citadel_alive"));
  let _rx = Number(_p.getInt("sb_citadel_x"));
  let _ry = Number(_p.getInt("sb_citadel_y"));
  let _rz = Number(_p.getInt("sb_citadel_z"));
  let _cx = Number(_p.getInt("sb_core_x"));
  let _cy = Number(_p.getInt("sb_core_y"));
  let _cz = Number(_p.getInt("sb_core_z"));
  let _active = _sb_v662_countDispatch(_lvl, _cx, _cy, _cz, _rx, _rz);

  if (_m !== "trigger" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil(((_lastTick + 2400) - _tick) / 20));
    _sb_v662_msg(
      _pl,
      "§b[異星主堡派兵] §f主堡=" + (_citAlive ? "§c存活" : "§a已摧毀") +
      "｜場上派遣軍=" + _active + "/9｜累計波次=" + _dispatches +
      "｜下次約=" + _cdSec + "s｜最近=" + (_last || "none")
    );
    return { ok: true, dispatches: _dispatches, active: _active, citAlive: _citAlive, lastTick: _lastTick };
  }

  let _force = (_m === "force");
  if (!_force && !_citAlive) {
    _sb_v662_msg(_pl, "§e[異星主堡派兵] §f異星主堡已被擊破，不再派兵增援。");
    return { ok: false, dispatches: _dispatches, active: _active, citAlive: false };
  }
  if (!_force && _active >= 9) {
    _sb_v662_msg(_pl, "§e[異星主堡派兵] §f場上主堡派遣軍已達上限 (9/9)，暫緩出兵。");
    return { ok: false, dispatches: _dispatches, active: _active, citAlive: _citAlive };
  }

  let _spawned = 0;
  let _toSpawn = Math.min(3, Math.max(0, 9 - _active));
  if (_lvl != null && _toSpawn > 0) {
    let _types = ["minecraft:vindicator", "minecraft:pillager", "minecraft:zombie"];
    for (let _i = 0; _i < _toSpawn; _i++) {
      try {
        let _ent = _lvl.createEntity(_types[_i % _types.length]);
        if (_ent) {
          _ent.setPosition(_rx - 8 + _i * 2, _ry + 1.5, _rz - 8);
          _ent.addTag("sb_citadel_dispatch");
          _ent.addTag("sb_lane_enemy");
          _ent.addTag("sb_lane_id_center");
          _ent.spawn();
          _spawned += 1;
        }
      } catch (_eSp) {}
    }
  }

  _dispatches += 1;
  let _snap = "spawn=" + _spawned + "|act=" + (_active + _spawned);
  _p.putInt("sb_cit_dispatches", _dispatches);
  _p.putInt("sb_cit_disp_last_tick", _tick);
  _p.putString("sb_cit_disp_last", _snap);

  _sb_v662_msg(
    _pl,
    "§c[異星主堡派兵 #" + _dispatches + "] §f主堡派出 §e" + _spawned + "§f 名中路遠征援軍（場上=" + (_active + _spawned) + "/9）。"
  );
  return { ok: true, dispatches: _dispatches, spawned: _spawned, active: _active + _spawned, lastTick: _tick, last: _snap };
}

ServerEvents.tick(_sb_ev => {
  try {
    let _srv = _sb_ev.server;
    if (!_srv) return;
    let _tick = Number(_srv.tickCount);
    if (_tick <= 0 || (_tick % 2400) !== 120) return;
    let _p = _srv.persistentData;
    if (!_p.getBoolean("sb_started") || _p.getBoolean("sb_paused") || _p.getBoolean("sb_empty_paused") || _p.getBoolean("sb_victory")) return;
    if (!_p.getBoolean("sb_citadel_alive")) return;
    let _lvl = _srv.overworld();
    if (!_lvl) return;
    let _rawDt = (typeof _lvl.dayTime === "function") ? _lvl.dayTime() : _lvl.dayTime;
    let _dayNum = Math.max(1, Math.floor(Number(_rawDt || 0) / 24000) + 1);
    if (_dayNum < 3) return;
    let _lastTick = Number(_p.getInt("sb_cit_disp_last_tick"));
    if (_lastTick > 0 && (_tick - _lastTick) < 2000) return;
    _sb_cmdCitadelDispatch(_srv, _lvl, _p, null, "trigger");
  } catch (_eCitTk) {}
});
