// Priority: 1
// Starfall Bastion v0.56.2 Systems:
// 1. Outpost Maintenance Auto-Fund (/bastion upkeep [status|on|off|run|force])
// 2. Tactical Supply Beacon (/bastion beacon [status|deploy|force])
// 3. Emergency War Chest (/bastion warchest [status|deposit|withdraw|force])
// 4. Weak-Point Diagnostic Radar (/bastion weakpoint)

var _SB_V562_CLS = {};

function _sb_v562_cls(_k, _name) {
  if (_SB_V562_CLS[_k] === undefined) {
    try {
      _SB_V562_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V562_CLS[_k] = null;
    }
  }
  return _SB_V562_CLS[_k];
}

function _sb_v562_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v562_econPay(_pl, _cost) {
  let _econ = _sb_v562_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_v562_econCredit(_pl, _amt) {
  let _econ = _sb_v562_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
  if (!_econ || _pl == null) return false;
  try {
    _econ.addBalance(_pl, _amt);
    _econ.sendHudSync(_pl);
    return true;
  } catch (_eCred) {
    return false;
  }
}

function _sb_runUpkeepRepair(_srv, _p, _pl, _force) {
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _gateKeys = [
    "sb_gate_hp_north",
    "sb_gate_hp_south",
    "sb_gate_hp_east",
    "sb_gate_hp_west"
  ];
  let _damagedGates = [];
  for (let _i = 0; _i < _gateKeys.length; _i++) {
    let _gk = _gateKeys[_i];
    let _ghp = Number(_p.getInt(_gk));
    if (_ghp < 96) {
      _damagedGates.push(_gk);
    }
  }
  let _powerDmg = Number(_p.getInt("sb_power_hp")) < 80;
  let _needCount = _damagedGates.length + (_powerDmg ? 1 : 0);
  let _runs = Number(_p.getInt("sb_upkeep_runs"));
  let _spent = Number(_p.getInt("sb_upkeep_spent"));

  if (_needCount <= 0) {
    _p.putInt("sb_upkeep_last_tick", _tick);
    return { ok: true, repaired: 0, cost: 0, runs: _runs, spent: _spent };
  }

  let _cost = _needCount * 25;
  if (!_force) {
    let _payer = _pl;
    if (_payer == null && _srv && _srv.players) {
      let _plist = _srv.players;
      for (let _j = 0; _j < _plist.size(); _j++) {
        let _cand = _plist.get(_j);
        let _econ = _sb_v562_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
        if (_econ && Number(_econ.getBalance(_cand)) >= _cost) {
          _payer = _cand;
          break;
        }
      }
    }
    let _paid = _sb_v562_econPay(_payer, _cost);
    if (!_paid.ok) {
      return { ok: false, repaired: 0, cost: _cost, runs: _runs, spent: _spent };
    }
  }

  for (let _g = 0; _g < _damagedGates.length; _g++) {
    _p.putInt(_damagedGates[_g], 120);
  }
  if (_powerDmg) {
    _p.putInt("sb_power_hp", 100);
  }

  _runs += 1;
  _spent += _cost;
  _p.putInt("sb_upkeep_runs", _runs);
  _p.putInt("sb_upkeep_spent", _spent);
  _p.putInt("sb_upkeep_last_tick", _tick);
  return { ok: true, repaired: _needCount, cost: _cost, runs: _runs, spent: _spent };
}

function _sb_tickUpkeep(_srv, _p, _tick) {
  if (!_p || _p.getBoolean("sb_paused")) return false;
  if (!_p.getBoolean("sb_upkeep_enabled")) return false;
  let _last = Number(_p.getInt("sb_upkeep_last_tick"));
  if ((_tick - _last) < 600) return false;
  let _res = _sb_runUpkeepRepair(_srv, _p, null, false);
  return Boolean(_res && _res.ok && _res.repaired > 0);
}

function _sb_cmdUpkeep(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _enabled = Boolean(_p.getBoolean("sb_upkeep_enabled"));
  let _runs = Number(_p.getInt("sb_upkeep_runs"));
  let _spent = Number(_p.getInt("sb_upkeep_spent"));

  if (_m === "on") {
    _enabled = true;
    _p.putBoolean("sb_upkeep_enabled", true);
    _sb_v562_msg(_pl, "§a[後勤維護] §f自動城門／電廠維護基金已 §a開啟§f（每次 25 銅/目標）。");
    return { ok: true, enabled: true, repaired: 0, runs: _runs, spent: _spent };
  }
  if (_m === "off") {
    _enabled = false;
    _p.putBoolean("sb_upkeep_enabled", false);
    _sb_v562_msg(_pl, "§e[後勤維護] §f自動維護基金已 §c關閉§f。");
    return { ok: true, enabled: false, repaired: 0, runs: _runs, spent: _spent };
  }
  if (_m === "run" || _m === "force") {
    let _res = _sb_runUpkeepRepair(_srv, _p, _pl, _m === "force");
    if (_res.ok) {
      _sb_v562_msg(
        _pl,
        "§a[後勤維護] §f已執行維護：修復 §e" + _res.repaired + "§f 項目標（花費 §6" + _res.cost + "§f 銅｜累計 " + _res.runs + " 次）。"
      );
    } else {
      _sb_v562_msg(_pl, "§c[後勤維護] §f銅幣不足或無可用付款玩家（需要 §6" + _res.cost + "§f 銅）。");
    }
    return { ok: _res.ok, enabled: _enabled, repaired: _res.repaired, runs: _res.runs, spent: _res.spent };
  }

  _sb_v562_msg(
    _pl,
    "§b[後勤維護] §f狀態=" + (_enabled ? "§aON" : "§7OFF") + "§f｜累計次數=§e" + _runs + "§f｜累計支出=§6" + _spent
  );
  return { ok: true, enabled: _enabled, repaired: 0, runs: _runs, spent: _spent };
}

function _sb_cmdBeacon(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_beacon_uses"));
  let _cdTick = Number(_p.getInt("sb_beacon_cd_tick"));

  if (_m !== "deploy" && _m !== "force") {
    let _rem = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v562_msg(_pl, "§b[戰術信標] §f累計部署=§e" + _uses + "§f｜冷卻剩餘=§e" + _rem + "s");
    return { ok: true, uses: _uses, buffed: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v562_msg(_pl, "§c[戰術信標] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, buffed: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v562_econPay(_pl, 40);
    if (!_paid.ok) {
      _sb_v562_msg(_pl, "§c[戰術信標] §f部署需要 §640§f 銅幣。");
      return { ok: false, uses: _uses, buffed: 0, cdTick: _cdTick };
    }
  }

  let _cx = _pl != null ? Number(_pl.x) : Number(_p.getInt("sb_core_x"));
  let _cy = _pl != null ? Number(_pl.y) : Number(_p.getInt("sb_core_y"));
  let _cz = _pl != null ? Number(_pl.z) : Number(_p.getInt("sb_core_z"));
  let _buffed = 0;

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      let _dx = Number(_pEnt.x) - _cx;
      let _dy = Number(_pEnt.y) - _cy;
      let _dz = Number(_pEnt.z) - _cz;
      if ((_dx * _dx + _dy * _dy + _dz * _dz) <= (48 * 48)) {
        try {
          _pEnt.potionEffects.add("minecraft:speed", 900, 0, false, true);
          _pEnt.potionEffects.add("minecraft:resistance", 900, 0, false, true);
          _pEnt.potionEffects.add("minecraft:night_vision", 900, 0, false, true);
          _buffed += 1;
        } catch (_eBuff) {}
      }
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_beacon_uses", _uses);
  _p.putInt("sb_beacon_cd_tick", _newCd);
  _sb_v562_msg(_pl, "§a[戰術信標] §f已在半徑 48 格部署 45 秒增益信標（受惠玩家 §e" + _buffed + "§f 名）。");
  return { ok: true, uses: _uses, buffed: _buffed, cdTick: _newCd };
}

function _sb_cmdWarchest(_srv, _p, _pl, _mode, _amount) {
  let _m = String(_mode || "status").toLowerCase();
  let _amt = Number(_amount || 0);
  if (_amt <= 0) _amt = 100;

  let _vault = Number(_p.getInt("sb_warchest_copper"));
  let _ops = Number(_p.getInt("sb_warchest_ops"));

  if (_m === "deposit" || _m === "force") {
    if (_m === "deposit") {
      let _paid = _sb_v562_econPay(_pl, _amt);
      if (!_paid.ok) {
        _sb_v562_msg(_pl, "§c[戰備金庫] §f個人銅幣不足 §6" + _amt + "§f，無法存入。");
        return { ok: false, vault: _vault, ops: _ops };
      }
    }
    _vault += _amt;
    _ops += 1;
    _p.putInt("sb_warchest_copper", _vault);
    _p.putInt("sb_warchest_ops", _ops);
    _sb_v562_msg(_pl, "§a[戰備金庫] §f已存入 §6" + _amt + "§f 銅幣（金庫餘額 §6" + _vault + "§f）。");
    return { ok: true, vault: _vault, ops: _ops };
  }

  if (_m === "withdraw") {
    if (_vault < _amt) {
      _sb_v562_msg(_pl, "§c[戰備金庫] §f金庫餘額不足（現有 §6" + _vault + "§f，欲提領 §6" + _amt + "§f）。");
      return { ok: false, vault: _vault, ops: _ops };
    }
    _vault -= _amt;
    _ops += 1;
    _p.putInt("sb_warchest_copper", _vault);
    _p.putInt("sb_warchest_ops", _ops);
    if (_pl != null) {
      _sb_v562_econCredit(_pl, _amt);
    }
    _sb_v562_msg(_pl, "§a[戰備金庫] §f已提領 §6" + _amt + "§f 銅幣（金庫剩餘 §6" + _vault + "§f）。");
    return { ok: true, vault: _vault, ops: _ops };
  }

  _sb_v562_msg(_pl, "§b[戰備金庫] §f當前庫存=§6" + _vault + "§f 銅｜異動次數=§e" + _ops);
  return { ok: true, vault: _vault, ops: _ops };
}

function _sb_cmdWeakpoint(_srv, _p, _pl) {
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(1, Number(_p.getInt("sb_core_max_hp")));
  let _powerHp = Number(_p.getInt("sb_power_hp"));

  let _targets = [
    { name: "core", hp: _coreHp, max: _coreMax },
    { name: "power", hp: _powerHp, max: 100 },
    { name: "gate_north", hp: Number(_p.getInt("sb_gate_hp_north")), max: 120 },
    { name: "gate_south", hp: Number(_p.getInt("sb_gate_hp_south")), max: 120 },
    { name: "gate_east", hp: Number(_p.getInt("sb_gate_hp_east")), max: 120 },
    { name: "gate_west", hp: Number(_p.getInt("sb_gate_hp_west")), max: 120 }
  ];

  let _worst = _targets[0];
  let _worstRatio = _worst.hp / Math.max(1, _worst.max);
  for (let _i = 1; _i < _targets.length; _i++) {
    let _t = _targets[_i];
    let _r = _t.hp / Math.max(1, _t.max);
    if (_r < _worstRatio) {
      _worst = _t;
      _worstRatio = _r;
    }
  }

  let _friendlyOutposts = 0;
  if (typeof _sb_buildWarfrontOutpostList === "function") {
    try {
      let _list = _sb_buildWarfrontOutpostList(_p);
      for (let _k = 0; _k < _list.length; _k++) {
        if (String(_list[_k].owner) === "friendly") {
          _friendlyOutposts += 1;
        }
      }
    } catch (_eWf) {}
  }

  let _pct = Math.max(0, Math.min(100, Math.round(_worstRatio * 100)));
  let _scans = Number(_p.getInt("sb_weakpoint_scans")) + 1;
  let _summary = _worst.name + ":" + _pct + "%";
  _p.putString("sb_weakpoint_last", _summary);
  _p.putInt("sb_weakpoint_scans", _scans);

  _sb_v562_msg(
    _pl,
    "§b[弱點雷達] §f最脆弱目標=§c" + _worst.name + " §f(§e" + _pct + "%§f)｜我方前線據點=§a" + _friendlyOutposts + "§f｜累計掃描=" + _scans
  );
  return {
    ok: true,
    target: _worst.name,
    pct: _pct,
    friendlyOutposts: _friendlyOutposts,
    scans: _scans
  };
}
