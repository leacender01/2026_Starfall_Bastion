// Priority: 1
// Starfall Bastion v0.66.3 Systems (Core Repair Kit & Mid/Late Passive Regen #3/3):
// 1. Purchasable Core Repair Kit & In-World Core Beacon Right-Click Heal (/bastion core_kit [status|panel|buy|use|force])
// 2. Mid/Late-Game Passive Core Regeneration (Core Lv3+ / Power Lv2+) + /bastion core_regen

var _SB_V663_CLS = {};

function _sb_v663_cls(_k, _name) {
  if (_SB_V663_CLS[_k] === undefined) {
    try {
      _SB_V663_CLS[_k] = Java.loadClass(_name);
    } catch (_eCls) {
      _SB_V663_CLS[_k] = null;
    }
  }
  return _SB_V663_CLS[_k];
}

function _sb_v663_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v663_econPay(_pl, _cost) {
  let _econ = _sb_v663_cls("econ", "com.starfall.bridge.StarfallVirtualEconomy");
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

function _sb_v663_regenRate(_p) {
  let _cLv = Number(_p.getInt("sb_core_lv"));
  let _pLv = Number(_p.getInt("sb_power_lv"));
  if (_cLv >= 5 || _pLv >= 4) return 25;
  if (_cLv >= 4 || _pLv >= 3) return 16;
  if (_cLv >= 3 || _pLv >= 2) return 8;
  return 0;
}

function _sb_v663_giveKit(_srv, _pl) {
  if (!_pl) return false;
  try {
    let _DC = _sb_v663_cls("dc", "net.minecraft.core.component.DataComponents");
    let _CD = _sb_v663_cls("cd", "net.minecraft.world.item.component.CustomData");
    let _CT = _sb_v663_cls("ct", "net.minecraft.nbt.CompoundTag");
    if (_DC && _CD && _CT) {
      let _stack = Item.of("minecraft:iron_ingot", 1);
      let _ct = new _CT();
      _ct.putBoolean("sb_core_repair_kit", true);
      _stack.set(_DC.CUSTOM_DATA, _CD.of(_ct));
      _stack.set(_DC.CUSTOM_NAME, Component.literal("§a§l[核心維修包] (+250 核心HP)"));
      _pl.give(_stack);
      return true;
    }
  } catch (_eGk) {}
  if (_srv) {
    try {
      let _pname = String(_pl.scoreboardName);
      _srv.runCommandSilent(
        'give ' + _pname + ' minecraft:iron_ingot[minecraft:custom_name=\'{"text":"[核心維修包] (+250 核心HP)","color":"green","bold":true}\',minecraft:custom_data={sb_core_repair_kit:1b}] 1'
      );
      return true;
    } catch (_eFb) {}
  }
  return false;
}

function _sb_v663_isKitItem(_item) {
  if (!_item || _item.isEmpty() || String(_item.id) !== "minecraft:iron_ingot") return false;
  try {
    let _DC = _sb_v663_cls("dc", "net.minecraft.core.component.DataComponents");
    let _CD = _sb_v663_cls("cd", "net.minecraft.world.item.component.CustomData");
    if (!_DC || !_CD) return false;
    let _custom = _item.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
    return Boolean(_custom && _custom.copyTag().getBoolean("sb_core_repair_kit"));
  } catch (_eChk) {
    return false;
  }
}

function _sb_v663_consumeOneKit(_pl) {
  if (!_pl || !_pl.inventory) return false;
  try {
    let _inv = _pl.inventory;
    let _sz = _inv.getContainerSize();
    for (let _s = 0; _s < _sz; _s++) {
      let _st = _inv.getItem(_s);
      if (_sb_v663_isKitItem(_st)) {
        _st.shrink(1);
        return true;
      }
    }
  } catch (_eCs) {}
  return false;
}

function _sb_cmdCoreRepairKit(_srv, _lvl, _p, _pl, _mode) {
  let _m = String(_mode || "status").toLowerCase();
  let _tick = _srv ? Number(_srv.tickCount) : 0;
  let _buys = Number(_p.getInt("sb_core_kit_buys"));
  let _uses = Number(_p.getInt("sb_core_kit_uses"));
  let _cdTick = Number(_p.getInt("sb_core_kit_cd_tick"));
  let _coreHp = Number(_p.getInt("sb_core_hp"));
  let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
  let _rate = _sb_v663_regenRate(_p);

  if (_m === "panel" && _srv && _pl != null) {
    try {
      let _pname = String(_pl.scoreboardName);
      let _panel = [
        "",
        { "text": "§a§l[星殞核心修復中心 v0.66.3] §f核心=§e" + _coreHp + "/" + _coreMax + " §f自然回血=+" + _rate + "HP/10s\n", "color": "green" },
        { "text": "[購買核心維修包(80銅)] ", "color": "gold", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion core_kit buy" } },
        { "text": "[使用維修包(+250HP)] ", "color": "aqua", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion core_kit use" } },
        { "text": "[自然回血狀態]", "color": "yellow", "bold": true, "clickEvent": { "action": "run_command", "value": "/bastion core_regen" } }
      ];
      _srv.runCommandSilent("tellraw " + _pname + " " + JSON.stringify(_panel));
    } catch (_ePn) {}
    return { ok: true, buys: _buys, uses: _uses, coreHp: _coreHp, coreMax: _coreMax, panel: true };
  }

  if (_m === "buy") {
    let _paid = _sb_v663_econPay(_pl, 80);
    if (!_paid.ok) {
      _sb_v663_msg(_pl, "§c[核心維修包] §f購買維修包需 §680§f 銅幣。");
      return { ok: false, buys: _buys, uses: _uses, coreHp: _coreHp };
    }
    _sb_v663_giveKit(_srv, _pl);
    _buys += 1;
    _p.putInt("sb_core_kit_buys", _buys);
    _sb_v663_msg(_pl, "§a[核心維修包] §f已購入「[核心維修包]」x1（§6-80 銅§f），手持右鍵核心烽火台可立刻補血 +250 HP！");
    return { ok: true, buys: _buys, uses: _uses, coreHp: _coreHp };
  }

  if (_m !== "use" && _m !== "force") {
    let _cdSec = Math.max(0, Math.ceil((_cdTick - _tick) / 20));
    _sb_v663_msg(
      _pl,
      "§b[核心維修包] §f核心=" + _coreHp + "/" + _coreMax + "｜已購=" + _buys + "｜已用=" + _uses +
      "｜冷卻=" + _cdSec + "s｜中後期自癒=+" + _rate + "HP/10s"
    );
    return { ok: true, buys: _buys, uses: _uses, cdTick: _cdTick, coreHp: _coreHp, coreMax: _coreMax };
  }

  let _force = (_m === "force");
  if (!_force && _tick < _cdTick) {
    let _waitSec = Math.ceil((_cdTick - _tick) / 20);
    _sb_v663_msg(_pl, "§c[核心維修包] §f修復冷卻中（剩餘 §e" + _waitSec + "s§f）。");
    return { ok: false, buys: _buys, uses: _uses, cdTick: _cdTick, coreHp: _coreHp };
  }
  if (_coreHp >= _coreMax) {
    _sb_v663_msg(_pl, "§e[核心維修包] §f核心已處於滿血狀態 (" + _coreHp + "/" + _coreMax + ")，無需維修。");
    return { ok: false, buys: _buys, uses: _uses, cdTick: _cdTick, coreHp: _coreHp };
  }
  if (!_force) {
    let _consumed = _sb_v663_consumeOneKit(_pl);
    if (!_consumed) {
      let _paid = _sb_v663_econPay(_pl, 80);
      if (!_paid.ok) {
        _sb_v663_msg(_pl, "§c[核心維修包] §f背包無維修包，現場緊急撥款需 §680§f 銅幣。");
        return { ok: false, buys: _buys, uses: _uses, cdTick: _cdTick, coreHp: _coreHp };
      }
    }
  }

  let _newHp = Math.min(_coreMax, _coreHp + 250);
  let _healed = _newHp - _coreHp;
  _uses += 1;
  let _newCd = _tick + 300;
  _p.putInt("sb_core_hp", _newHp);
  _p.putInt("sb_core_kit_uses", _uses);
  _p.putInt("sb_core_kit_cd_tick", _newCd);

  _sb_v663_msg(
    _pl,
    "§a§l[核心維修成功 #" + _uses + "] §f核心恢復 §a+" + _healed + " HP§f（目前 §e" + _newHp + "/" + _coreMax + "§f）。"
  );
  return { ok: true, buys: _buys, uses: _uses, cdTick: _newCd, oldHp: _coreHp, newHp: _newHp, healed: _healed };
}

function _sb_cmdCoreRegen(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_core_regen_views")) + 1;
  let _prev = String(_p.getString("sb_core_regen_last") || "");
  let _rate = _sb_v663_regenRate(_p);
  let _tot = Number(_p.getInt("sb_core_regen_total"));
  let _cLv = Number(_p.getInt("sb_core_lv"));
  let _pLv = Number(_p.getInt("sb_power_lv"));

  let _snap = "rate=" + _rate + "|tot=" + _tot + "|clv=" + _cLv + "|plv=" + _pLv;
  _p.putInt("sb_core_regen_views", _views);
  _p.putString("sb_core_regen_last", _snap);

  _sb_v663_msg(
    _pl,
    "§b[核心自然回血 #" + _views + "] §f目前速率=§e+" + _rate + " HP/10s§f（核心Lv" + _cLv + "/電廠Lv" + _pLv +
    "；Core Lv3 或 Power Lv2 解鎖）｜累計自癒=" + _tot + " HP" + (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, rate: _rate, totalRegen: _tot, snap: _snap };
}

BlockEvents.rightClicked("minecraft:beacon", _sb_ev => {
  try {
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    let _blk = _sb_ev.block;
    let _item = _sb_ev.item;
    if (!_srv || !_pl || !_blk || !_item) return;
    if (String(_sb_ev.hand) !== "MAIN_HAND" || !_sb_v663_isKitItem(_item)) return;
    let _p = _srv.persistentData;
    let _cx = Number(_p.getInt("sb_core_x"));
    let _cy = Number(_p.getInt("sb_core_y"));
    let _cz = Number(_p.getInt("sb_core_z"));
    if (Number(_blk.x) !== _cx || Number(_blk.y) !== _cy || Number(_blk.z) !== _cz) return;

    let _coreHp = Number(_p.getInt("sb_core_hp"));
    let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
    if (_coreHp >= _coreMax) {
      _sb_v663_msg(_pl, "§e[核心維修包] §f核心已是滿血 (" + _coreHp + "/" + _coreMax + ")，未消耗維修包。");
      _sb_ev.cancel();
      return;
    }

    _item.shrink(1);
    let _newHp = Math.min(_coreMax, _coreHp + 250);
    let _uses = Number(_p.getInt("sb_core_kit_uses")) + 1;
    _p.putInt("sb_core_hp", _newHp);
    _p.putInt("sb_core_kit_uses", _uses);
    _srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.25");
    _srv.runCommandSilent("particle minecraft:happy_villager " + (_cx + 0.5) + " " + (_cy + 1.2) + " " + (_cz + 0.5) + " 0.4 0.5 0.4 0.05 16 force");
    _sb_v663_msg(_pl, "§a§l[核心維修包實機修復] §f核心 +" + (_newHp - _coreHp) + " HP → §e" + _newHp + "/" + _coreMax + "§f！");
    _sb_ev.cancel();
  } catch (_eKitUse) {}
});

ServerEvents.tick(_sb_ev => {
  try {
    let _srv = _sb_ev.server;
    if (!_srv) return;
    let _tick = Number(_srv.tickCount);
    if (_tick <= 0 || (_tick % 200) !== 80) return;
    let _p = _srv.persistentData;
    if (!_p.getBoolean("sb_started") || _p.getBoolean("sb_paused") || _p.getBoolean("sb_empty_paused") || _p.getBoolean("sb_victory")) return;
    let _coreHp = Number(_p.getInt("sb_core_hp"));
    let _coreMax = Math.max(100, Number(_p.getInt("sb_core_max_hp")));
    if (_coreHp <= 0 || _coreHp >= _coreMax) return;
    let _rate = _sb_v663_regenRate(_p);
    if (_rate <= 0) return;
    let _newHp = Math.min(_coreMax, _coreHp + _rate);
    let _delta = _newHp - _coreHp;
    if (_delta > 0) {
      _p.putInt("sb_core_hp", _newHp);
      _p.putInt("sb_core_regen_total", Number(_p.getInt("sb_core_regen_total")) + _delta);
    }
  } catch (_eRegenTk) {}
});
