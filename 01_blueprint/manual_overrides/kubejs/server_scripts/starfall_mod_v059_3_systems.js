// Priority: 1
// Starfall Bastion v0.59.3 Systems:
// 1. Core Arc Countermeasures (/bastion arc_net [status|fire|force])
// 2. Combat Trauma Kit (/bastion trauma_kit [status|use|force])
// 3. Daily Repair Credit (/bastion repair_credit [status|claim|force])
// 4. Bastion Readiness Index (/bastion readiness_idx)

var _SB_V593_CLS = {};

function _sb_v593_cls(_k, _name) {
  if (_SB_V593_CLS[_k] === undefined) {
    try {
      _SB_V593_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V593_CLS[_k] = null;
    }
  }
  return _SB_V593_CLS[_k];
}

function _sb_v593_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v593_econPay(_pl, _cost) {
  let _econ = _sb_v593_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdArcNet(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_arc_net_uses"));
  let _cdTick = Number(_p.getInt("sb_arc_net_cd_tick"));

  if (_m !== "fire" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v593_msg(_pl, "§b[核心電弧反制網] §f累計啟動=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, zapped: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v593_msg(_pl, "§c[核心電弧反制網] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, zapped: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v593_econPay(_pl, 40);
    if (!_paid.ok) {
      _sb_v593_msg(_pl, "§c[核心電弧反制網] §f啟動電弧反制需要 §640§f 銅幣。");
      return { ok: false, uses: _uses, zapped: 0, cdTick: _cdTick };
    }
  }

  let _zapped = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v593_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v593_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 32, _cy - 16, _cz - 32, _cx + 32, _cy + 16, _cz + 32);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _i = 0; _i < _ents.size(); _i++) {
          let _ent = _ents.get(_i);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.attack(_lvl.damageSources().magic(), 6);
              _ent.potionEffects.add("minecraft:glowing", 120, 0, false, true);
              _zapped += 1;
            } catch (_eZap) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_arc_net_uses", _uses);
  _p.putInt("sb_arc_net_cd_tick", _newCd);
  _sb_v593_msg(_pl, "§b[核心電弧反制網] §f電弧放電擊傷並標記 §e" + _zapped + "§f 名週界敵軍（6 魔傷）。");
  return { ok: true, uses: _uses, zapped: _zapped, cdTick: _newCd };
}

function _sb_cmdTraumaKit(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_trauma_kit_uses"));
  let _cdTick = Number(_p.getInt("sb_trauma_kit_cd_tick"));

  if (_m !== "use" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v593_msg(_pl, "§b[戰地創傷急救包] §f累計使用=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, healed: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v593_msg(_pl, "§c[戰地創傷急救包] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, healed: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v593_econPay(_pl, 35);
    if (!_paid.ok) {
      _sb_v593_msg(_pl, "§c[戰地創傷急救包] §f施用全隊急救需要 §635§f 銅幣。");
      return { ok: false, uses: _uses, healed: 0, cdTick: _cdTick };
    }
  }

  let _healed = 0;
  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _pEnt.potionEffects.add("minecraft:instant_health", 1, 0, false, true);
        _pEnt.potionEffects.add("minecraft:regeneration", 300, 1, false, true);
        _healed += 1;
      } catch (_eTk) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_trauma_kit_uses", _uses);
  _p.putInt("sb_trauma_kit_cd_tick", _newCd);
  _sb_v593_msg(_pl, "§a[戰地創傷急救包] §f已為 §e" + _healed + "§f 名隊員施放瞬間治療＋15 秒回復 II。");
  return { ok: true, uses: _uses, healed: _healed, cdTick: _newCd };
}

function _sb_cmdRepairCredit(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_repair_credit_last_day"));
  let _claims = Number(_p.getInt("sb_repair_credit_claims"));
  let _vault = Math.max(0, Number(_p.getInt("sb_warchest_copper")));

  if (_m !== "claim" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v593_msg(
      _pl,
      "§b[每日搶修補貼] §f第 " + _day + " 天=" + (_avail ? "§a可領取" : "§7已領取") +
      "§f｜金庫=§6" + _vault + "§f｜累計領取=" + _claims
    );
    return { ok: true, day: _day, claims: _claims, newVault: _vault };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v593_msg(_pl, "§e[每日搶修補貼] §f第 " + _day + " 天搶修補貼今日已領取過。");
    return { ok: false, day: _day, claims: _claims, newVault: _vault };
  }

  let _newVault = _vault + 35;
  _p.putInt("sb_warchest_copper", _newVault);
  let _gateKeys = [
    "sb_gate_hp_north",
    "sb_gate_hp_south",
    "sb_gate_hp_east",
    "sb_gate_hp_west"
  ];
  for (let _i = 0; _i < _gateKeys.length; _i++) {
    let _gk = _gateKeys[_i];
    _p.putInt(_gk, Math.min(120, Math.max(0, Number(_p.getInt(_gk))) + 10));
  }

  _claims += 1;
  _p.putInt("sb_repair_credit_last_day", _day);
  _p.putInt("sb_repair_credit_claims", _claims);
  _sb_v593_msg(_pl, "§a[每日搶修補貼] §f戰備金庫入帳 §6+35 銅幣§f（§6" + _newVault + "§f）且四向城門回復 §a+10 HP§f！");
  return { ok: true, day: _day, claims: _claims, newVault: _newVault };
}

function _sb_cmdReadinessIdx(_srv, _p, _pl) {
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _corePct = Math.min(1, Math.max(0, _coreHp / _coreMax));
  let _powerPct = Math.min(1, Math.max(0, Number(_p.getInt("sb_power_hp")) / 100));
  let _gateSum = (
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_north")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_south")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_east")))) +
    Math.max(0, Math.min(120, Number(_p.getInt("sb_gate_hp_west"))))
  );
  let _gatePct = Math.min(1, Math.max(0, _gateSum / 480));

  let _friendlyOutposts = 0;
  if (typeof _sb_buildWarfrontOutpostList === "function") {
    try {
      let _list = _sb_buildWarfrontOutpostList(_p);
      for (let _i = 0; _i < _list.length; _i++) {
        if (String(_list[_i].owner) === "friendly") _friendlyOutposts += 1;
      }
    } catch (_eWf) {}
  }

  let _warchestBonus = Math.min(15, Math.floor(Math.max(0, Number(_p.getInt("sb_warchest_copper"))) / 40));
  let _raw = _corePct * 30 + _powerPct * 25 + _gatePct * 20 + Math.min(10, _friendlyOutposts * 2) + _warchestBonus;
  let _index = Math.max(0, Math.min(100, Math.round(_raw)));

  let _checks = Number(_p.getInt("sb_ridx_checks")) + 1;
  _p.putString("sb_ridx_last", _index + "/100|op=" + _friendlyOutposts + "|wcB=" + _warchestBonus);
  _p.putInt("sb_ridx_checks", _checks);

  _sb_v593_msg(
    _pl,
    "§b[堡壘戰備指數 #" + _checks + "] §f綜合戰備=§e" + _index + "/100§f｜我方據點=§a" + _friendlyOutposts +
    "§f｜金庫加成=§6+" + _warchestBonus
  );
  return { ok: true, index: _index, checks: _checks };
}
