// Priority: 1
// Starfall Bastion v0.58.0 Systems:
// 1. Blood Moon Siren & Illumination Barrage (/bastion siren [status|sound|force])
// 2. Field Med-Tent Pulse (/bastion medtent [status|deploy|force])
// 3. Outpost Tax Collect (/bastion tax [status|collect|force])
// 4. Bastion Full Sitrep (/bastion sitrep)

var _SB_V580_CLS = {};

function _sb_v580_cls(_k, _name) {
  if (_SB_V580_CLS[_k] === undefined) {
    try {
      _SB_V580_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V580_CLS[_k] = null;
    }
  }
  return _SB_V580_CLS[_k];
}

function _sb_v580_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v580_econPay(_pl, _cost) {
  let _econ = _sb_v580_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_cmdSiren(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_siren_uses"));
  let _cdTick = Number(_p.getInt("sb_siren_cd_tick"));

  if (_m !== "sound" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v580_msg(_pl, "§b[全城警報與照明彈] §f累計拉響=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, lit: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v580_msg(_pl, "§c[全城警報與照明彈] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, lit: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v580_econPay(_pl, 25);
    if (!_paid.ok) {
      _sb_v580_msg(_pl, "§c[全城警報與照明彈] §f拉響防空警報需要 §625§f 銅幣。");
      return { ok: false, uses: _uses, lit: 0, cdTick: _cdTick };
    }
  }

  if (_srv && _srv.players) {
    let _plist = _srv.players;
    for (let _i = 0; _i < _plist.size(); _i++) {
      let _pEnt = _plist.get(_i);
      try {
        _pEnt.tell("§c§l[星殞警報] §e全週界夜視照明彈已升空！敵軍輪廓標記中！");
        _pEnt.potionEffects.add("minecraft:night_vision", 600, 0, false, true);
      } catch (_ePl) {}
    }
  }

  let _lit = 0;
  if (_lvl != null) {
    let _aabbCls = _sb_v580_cls("aabb", "net.minecraft.world.phys.AABB");
    let _mobCls = _sb_v580_cls("mob", "net.minecraft.world.entity.monster.Monster");
    if (_aabbCls && _mobCls) {
      try {
        let _cx = Number(_p.getInt("sb_core_x"));
        let _cy = Number(_p.getInt("sb_core_y"));
        let _cz = Number(_p.getInt("sb_core_z"));
        let _box = new _aabbCls(_cx - 48, _cy - 24, _cz - 48, _cx + 48, _cy + 24, _cz + 48);
        let _ents = _lvl.getEntitiesOfClass(_mobCls, _box);
        for (let _j = 0; _j < _ents.size(); _j++) {
          let _ent = _ents.get(_j);
          if (_ent && _ent.isAlive()) {
            try {
              _ent.potionEffects.add("minecraft:glowing", 300, 0, false, true);
              _lit += 1;
            } catch (_eGlow) {}
          }
        }
      } catch (_eScan) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 1800;
  _p.putInt("sb_siren_uses", _uses);
  _p.putInt("sb_siren_cd_tick", _newCd);
  return { ok: true, uses: _uses, lit: _lit, cdTick: _newCd };
}

function _sb_cmdMedtent(_srv, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _uses = Number(_p.getInt("sb_medtent_uses"));
  let _cdTick = Number(_p.getInt("sb_medtent_cd_tick"));

  if (_m !== "deploy" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v580_msg(_pl, "§b[野戰醫療帳篷] §f累計展開=§e" + _uses + "§f｜冷卻剩餘=§e" + _cdSec + "s");
    return { ok: true, uses: _uses, healed: 0, cdTick: _cdTick };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v580_msg(_pl, "§c[野戰醫療帳篷] §f冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, uses: _uses, healed: 0, cdTick: _cdTick };
  }
  if (!_force) {
    let _paid = _sb_v580_econPay(_pl, 40);
    if (!_paid.ok) {
      _sb_v580_msg(_pl, "§c[野戰醫療帳篷] §f展開全隊醫療脈衝需要 §640§f 銅幣。");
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
        _pEnt.potionEffects.add("minecraft:absorption", 400, 1, false, true);
        _healed += 1;
      } catch (_eHeal) {}
    }
  }

  _uses += 1;
  let _newCd = _tick + 2400;
  _p.putInt("sb_medtent_uses", _uses);
  _p.putInt("sb_medtent_cd_tick", _newCd);
  _sb_v580_msg(_pl, "§a[野戰醫療帳篷] §f已為 §e" + _healed + "§f 名隊員施放即時治療與 20 秒傷害吸收 II。");
  return { ok: true, uses: _uses, healed: _healed, cdTick: _newCd };
}

function _sb_cmdTax(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _rawDayTime = _lvl != null ? (typeof _lvl.dayTime === "function" ? _lvl.dayTime() : _lvl.dayTime) : 0;
  let _day = Math.floor(Number(_rawDayTime || 0) / 24000) + 1;
  let _lastDay = Number(_p.getInt("sb_tax_last_day"));
  let _totalCopper = Number(_p.getInt("sb_tax_total_copper"));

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
  let _payout = Math.max(1, _friendlyOutposts) * 20;

  if (_m !== "collect" && _m !== "force") {
    let _avail = (_lastDay !== _day);
    _sb_v580_msg(
      _pl,
      "§b[前線據點稅收] §f第 " + _day + " 天=" + (_avail ? "§a可徵收" : "§7已徵收") +
      "§f（預估 §6+" + _payout + " 銅§f）｜累計徵收=§6" + _totalCopper
    );
    return { ok: true, day: _day, payout: _payout, totalCopper: _totalCopper, available: _avail };
  }

  let _force = (_m === "force");
  if (!_force && _lastDay === _day) {
    _sb_v580_msg(_pl, "§e[前線據點稅收] §f第 " + _day + " 天前線稅收今日已徵收過。");
    return { ok: false, day: _day, payout: 0, totalCopper: _totalCopper };
  }

  if (_pl != null) {
    let _econ = _sb_v580_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
    if (_econ) {
      try {
        _econ.addBalance(_pl, _payout);
        _econ.sendHudSync(_pl);
      } catch (_eCred) {}
    }
  }

  _totalCopper += _payout;
  _p.putInt("sb_tax_last_day", _day);
  _p.putInt("sb_tax_total_copper", _totalCopper);
  _sb_v580_msg(
    _pl,
    "§a[前線據點稅收] §f整合 §a" + _friendlyOutposts + "§f 處我方據點入帳 §6+" + _payout + " 銅幣§f（累計 §6" + _totalCopper + "§f）。"
  );
  return { ok: true, day: _day, payout: _payout, totalCopper: _totalCopper };
}

function _sb_cmdSitrep(_srv, _p, _pl) {
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(1, Number(_p.getInt("sb_core_max_hp")));
  let _powerHp = Number(_p.getInt("sb_power_hp"));
  let _warchest = Number(_p.getInt("sb_warchest_copper"));
  let _rating = Number(_p.getInt("sb_rating_last_score"));
  let _ver = "0.58.0";
  if (typeof _sb_getBuildMeta === "function") {
    try {
      let _m = _sb_getBuildMeta();
      if (_m && _m.version) _ver = String(_m.version);
    } catch (_eBm) {}
  }

  let _views = Number(_p.getInt("sb_sitrep_views")) + 1;
  let _last = "v" + _ver + "|core=" + _coreHp + "/" + _coreMax + "|pwr=" + _powerHp + "|wc=" + _warchest + "|rt=" + _rating;
  _p.putString("sb_sitrep_last", _last);
  _p.putInt("sb_sitrep_views", _views);

  _sb_v580_msg(
    _pl,
    "§6§l[星殞總戰報 v" + _ver + " #" + _views + "] §f核心=§a" + _coreHp + "/" + _coreMax +
    "§f｜電廠=§e" + _powerHp + "%§f｜金庫=§6" + _warchest + "§f｜評級=§b" + _rating
  );
  return {
    ok: true,
    views: _views,
    coreHp: _coreHp,
    powerHp: _powerHp,
    version: _ver
  };
}
