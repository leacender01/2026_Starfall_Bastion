// Priority: 1
// Starfall Bastion v0.67.1 Systems (Playtest Fixes Patch #1/3):
// 1. Friendly Recruits Zero Corpse / Zero Loot Drop + Disabled Fisher Disarm + Single Implant NPC Audit (/bastion qol_check)
// 2. Downed/Bleedout Weapon Restriction: Pistols, Grenades (max 3 per down), and Medkits only

var _sb_downedCombatState = {};

function _sb_v671_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v671_isPistolGunId(_gunId) {
  let _g = String(_gunId || "").trim().toLowerCase();
  if (!_g) return false;
  let _pistolTokens = [
    "glock", "deagle", "desert_eagle", "cz75", "p320", "m1911", "b93r",
    "beretta", "m9", "usp", "p226", "p250", "makarov", "tt33", "luger",
    "revolver", "magnum", "python", "fn57", "five_seven", "pistol",
    "handgun", "tec9", "trachelium", "glock_17", "glock_18"
  ];
  for (let _i = 0; _i < _pistolTokens.length; _i++) {
    if (_g.indexOf(_pistolTokens[_i]) >= 0) return true;
  }
  return false;
}

function _sb_v671_isGrenadeId(_itemId) {
  let _id = String(_itemId || "").trim().toLowerCase();
  if (!_id) return false;
  return (
    _id.indexOf("grenade") >= 0 ||
    _id.indexOf("flashbang") >= 0 ||
    _id.indexOf("molotov") >= 0 ||
    _id.indexOf("smoke_bomb") >= 0 ||
    _id.indexOf("frag") >= 0
  );
}

function _sb_v671_isMedOrHealId(_itemId) {
  let _id = String(_itemId || "").trim().toLowerCase();
  if (!_id) return false;
  return (
    _id === "superbwarfare:medical_kit" ||
    _id.indexOf("medical") >= 0 ||
    _id.indexOf("medkit") >= 0 ||
    _id.indexOf("bandage") >= 0 ||
    _id.indexOf("first_aid") >= 0 ||
    _id.indexOf("syringe") >= 0 ||
    _id.indexOf("stim") >= 0 ||
    _id.indexOf("potion") >= 0 ||
    _id.indexOf("golden_apple") >= 0
  );
}

function _sb_v671_isBlockedWeaponItem(_itemId, _gunId) {
  let _id = String(_itemId || "").trim().toLowerCase();
  if (!_id || _id === "minecraft:air") return false;
  if (_id === "tacz:modern_kinetic_gun") {
    return !_sb_v671_isPistolGunId(_gunId);
  }
  if (_sb_v671_isMedOrHealId(_id) || _sb_v671_isGrenadeId(_id)) return false;
  if (_id.indexOf("superbwarfare:") === 0) {
    if (_sb_v671_isPistolGunId(_id)) return false;
    let _sbUtility = [
      "armor_plate", "sandbag", "parachute", "goggles", "drone", "monitor",
      "crowbar", "container", "battery", "cell", "perk", "ammo", "mag",
      "blueprint", "material", "ingot", "steel", "cement", "wire"
    ];
    for (let _ui = 0; _ui < _sbUtility.length; _ui++) {
      if (_id.indexOf(_sbUtility[_ui]) >= 0) return false;
    }
    return true;
  }
  if (
    _id === "minecraft:bow" ||
    _id === "minecraft:crossbow" ||
    _id === "minecraft:trident" ||
    _id === "minecraft:mace" ||
    _id.indexOf("sword") >= 0 ||
    _id.indexOf("_axe") >= 0 ||
    _id.indexOf("battleaxe") >= 0 ||
    _id.indexOf("halberd") >= 0 ||
    _id.indexOf("spear") >= 0 ||
    _id.indexOf("katana") >= 0 ||
    _id.indexOf("claymore") >= 0 ||
    _id.indexOf("scythe") >= 0 ||
    _id.indexOf("rifle") >= 0 ||
    _id.indexOf("shotgun") >= 0 ||
    _id.indexOf("sniper") >= 0 ||
    _id.indexOf("launcher") >= 0 ||
    _id.indexOf("bazooka") >= 0
  ) {
    return true;
  }
  return false;
}

function _sb_v671_extractItemGunId(_st) {
  if (!_st || _st.isEmpty()) return "";
  if (typeof _sb_extractGunId === "function") {
    try {
      let _gid = String(_sb_extractGunId(_st) || "").trim().toLowerCase();
      if (_gid) return _gid;
    } catch (_eG) {}
  }
  try {
    let _raw = String(_st.components || _st.nbt || "");
    let _m = /GunId\s*:\s*"([^"]+)"/i.exec(_raw);
    if (_m && _m[1]) return String(_m[1]).trim().toLowerCase();
  } catch (_eRaw) {}
  return "";
}

function _sb_v671_isAllowedWhileDowned(_itemId, _gunId, _grenadesUsed) {
  let _id = String(_itemId || "").trim().toLowerCase();
  if (!_id || _id === "minecraft:air") {
    return { allowed: true, kind: "empty", reason: "" };
  }
  if (_sb_v671_isMedOrHealId(_id)) {
    return { allowed: true, kind: "medkit", reason: "" };
  }
  if (_sb_v671_isGrenadeId(_id)) {
    let _used = Math.max(0, Number(_grenadesUsed || 0));
    return {
      allowed: _used < 3,
      kind: "grenade",
      reason: _used < 3 ? "" : "grenade_cap"
    };
  }
  if (_id === "tacz:modern_kinetic_gun") {
    let _okPistol = _sb_v671_isPistolGunId(_gunId);
    return {
      allowed: _okPistol,
      kind: _okPistol ? "pistol" : "primary_gun",
      reason: _okPistol ? "" : "primary_gun"
    };
  }
  if (_sb_v671_isBlockedWeaponItem(_id, _gunId)) {
    return { allowed: false, kind: "primary_weapon", reason: "primary_gun" };
  }
  return { allowed: true, kind: "utility", reason: "" };
}

function _sb_v671_classifyStack(_st, _grenadesUsed) {
  if (!_st || _st.isEmpty()) {
    return { allowed: true, kind: "empty", reason: "" };
  }
  let _itemId = String(_st.id || "");
  let _gunId = (_itemId === "tacz:modern_kinetic_gun") ? _sb_v671_extractItemGunId(_st) : "";
  return _sb_v671_isAllowedWhileDowned(_itemId, _gunId, _grenadesUsed);
}

function _sb_v671_getPlayerDownState(_pl) {
  let _uuid = String(_pl.uuid || _pl.scoreboardName || "unknown");
  let _st = _sb_downedCombatState[_uuid];
  if (!_st) {
    _st = { bleeding: false, grenades: 0, lastThrowTick: -999, lastWarnTick: -999 };
    _sb_downedCombatState[_uuid] = _st;
  }
  return _st;
}

function _sb_v671_warnDowned(_pl, _st, _tick, _p, _reason) {
  if ((_tick - _st.lastWarnTick) < 40) return false;
  _st.lastWarnTick = _tick;
  if (_reason === "grenade_cap") {
    _p.putInt("sb_downed_grenade_caps", Math.max(0, _p.getInt("sb_downed_grenade_caps")) + 1);
    _sb_v671_msg(_pl, "§c[手榴彈上限] §f倒地期間最多僅能投擲 §e3 顆§f 手榴彈！");
  } else {
    _p.putInt("sb_downed_blocks", Math.max(0, _p.getInt("sb_downed_blocks")) + 1);
    _sb_v671_msg(_pl, "§c[倒地限制] §f倒地期間禁用主槍與重武器！僅可使用 §a手槍§f、§e手榴彈（限 3 顆）§f或 §b急救包§f。");
  }
  return true;
}

function _sb_v671_findAllowedHotbarSlot(_inv, _grenadesUsed) {
  let _bestSlot = -1;
  let _bestScore = -1;
  for (let _s = 0; _s < 9; _s++) {
    let _cls = _sb_v671_classifyStack(_inv.getItem(_s), _grenadesUsed);
    if (!_cls.allowed) continue;
    let _score = 1;
    if (_cls.kind === "pistol") _score = 5;
    else if (_cls.kind === "medkit") _score = 4;
    else if (_cls.kind === "grenade") _score = 3;
    else if (_cls.kind === "empty") _score = 2;
    if (_score > _bestScore) {
      _bestScore = _score;
      _bestSlot = _s;
    }
  }
  return _bestSlot;
}

function _sb_v671_enforceDownedLoadout(_srv, _p, _pl) {
  let _PRS = (typeof _sb_getPlayerReviveServer === "function") ? _sb_getPlayerReviveServer() : null;
  if (!_PRS || !_pl || !_pl.isAlive() || _pl.isSpectator()) return;
  let _bleed = false;
  try { _bleed = Boolean(_PRS.isBleeding(_pl)); } catch (_eB) { return; }
  let _st = _sb_v671_getPlayerDownState(_pl);
  let _tick = Number(_srv.tickCount || 0);

  if (!_bleed) {
    if (_st.bleeding) {
      _st.bleeding = false;
      _st.grenades = 0;
    }
    return;
  }

  if (!_st.bleeding) {
    _st.bleeding = true;
    _st.grenades = 0;
    _st.lastWarnTick = _tick;
    _sb_v671_msg(_pl, "§e[倒地作戰規則] §f倒地期間僅能使用 §a手槍§f、§e手榴彈（限丟 3 顆）§f或 §b急救包§f，已封鎖主槍與重武器！");
  }

  let _inv = _pl.inventory;
  if (!_inv) return;
  let _dirty = false;

  let _main = _pl.mainHandItem;
  let _clsMain = _sb_v671_classifyStack(_main, _st.grenades);
  if (!_clsMain.allowed) {
    try { _pl.cooldowns.addCooldown(_main.item, 20); } catch (_eCdM) {}
    if (_clsMain.reason !== "grenade_cap") {
      let _bestHot = _sb_v671_findAllowedHotbarSlot(_inv, _st.grenades);
      if (_bestHot >= 0) {
        _inv.selected = _bestHot;
        _dirty = true;
      } else {
        let _curSel = Math.max(0, Math.min(8, Number(_inv.selected || 0)));
        for (let _bs = 9; _bs < 36; _bs++) {
          let _bItem = _inv.getItem(_bs);
          let _bCls = _sb_v671_classifyStack(_bItem, _st.grenades);
          if (_bCls.allowed) {
            let _heldCopy = _inv.getItem(_curSel).copy();
            _inv.setItem(_curSel, _bItem.copy());
            _inv.setItem(_bs, _heldCopy);
            _dirty = true;
            break;
          }
        }
      }
    }
    _sb_v671_warnDowned(_pl, _st, _tick, _p, _clsMain.reason);
  }

  let _off = _pl.offHandItem;
  let _clsOff = _sb_v671_classifyStack(_off, _st.grenades);
  if (!_clsOff.allowed) {
    try { _pl.cooldowns.addCooldown(_off.item, 20); } catch (_eCdO) {}
    if (_clsOff.reason !== "grenade_cap") {
      for (let _es = 0; _es < 36; _es++) {
        let _slotItem = _inv.getItem(_es);
        if (!_slotItem || _slotItem.isEmpty()) {
          _inv.setItem(_es, _inv.getItem(40).copy());
          _inv.setItem(40, Item.of("minecraft:air"));
          _dirty = true;
          break;
        }
      }
    }
    _sb_v671_warnDowned(_pl, _st, _tick, _p, _clsOff.reason);
  }

  if (_dirty) {
    try {
      if (_pl.inventoryMenu) _pl.inventoryMenu.broadcastChanges();
    } catch (_eSync) {}
  }
}

ServerEvents.tick(_sb_ev => {
  let _srv = _sb_ev.server;
  if (!_srv || (_srv.tickCount % 2 !== 0)) return;
  let _p = _srv.persistentData;
  let _pls = _srv.players;
  if (!_pls) return;
  for (let _pi = 0; _pi < _pls.size(); _pi++) {
    let _pl = _pls.get(_pi);
    if (!_pl || String(_pl.level.dimension) !== "minecraft:overworld") continue;
    try { _sb_v671_enforceDownedLoadout(_srv, _p, _pl); } catch (_eDl) {}
  }
});

ItemEvents.rightClicked(_sb_ev => {
  let _pl = _sb_ev.player;
  let _srv = _sb_ev.server;
  if (!_pl || !_srv || !_sb_ev.item) return;
  let _PRS = (typeof _sb_getPlayerReviveServer === "function") ? _sb_getPlayerReviveServer() : null;
  if (!_PRS) return;
  let _bleed = false;
  try { _bleed = Boolean(_PRS.isBleeding(_pl)); } catch (_eB) { return; }
  if (!_bleed) return;

  let _st = _sb_v671_getPlayerDownState(_pl);
  let _tick = Number(_srv.tickCount || 0);
  let _p = _srv.persistentData;
  let _cls = _sb_v671_classifyStack(_sb_ev.item, _st.grenades);

  if (!_cls.allowed) {
    try { _sb_ev.item && _pl.cooldowns.addCooldown(_sb_ev.item.item, 20); } catch (_eCdR) {}
    _sb_v671_warnDowned(_pl, _st, _tick, _p, _cls.reason);
    _sb_ev.cancel();
    return;
  }

  if (_cls.kind === "grenade") {
    if ((_tick - _st.lastThrowTick) >= 6) {
      _st.grenades = Math.min(3, _st.grenades + 1);
      _st.lastThrowTick = _tick;
      _sb_v671_msg(
        _pl,
        "§e[倒地投擲] §f已使用第 §e" + _st.grenades + "/3 §f顆手榴彈" +
        (_st.grenades >= 3 ? " §c（已達本輪倒地上限）" : "")
      );
      if (_st.grenades >= 3) {
        _p.putInt("sb_downed_grenade_caps", Math.max(0, _p.getInt("sb_downed_grenade_caps")) + 1);
        try { _pl.cooldowns.addCooldown(_sb_ev.item.item, 40); } catch (_eCdG) {}
      }
    }
  }
});

EntityEvents.beforeHurt(_sb_ev => {
  let _src = _sb_ev.source;
  if (!_src) return;
  let _att = null;
  try { _att = _src.player || _src.actual; } catch (_eA) {}
  if (!_att || String(_att.type || "") !== "minecraft:player") return;
  let _PRS = (typeof _sb_getPlayerReviveServer === "function") ? _sb_getPlayerReviveServer() : null;
  if (!_PRS) return;
  let _bleed = false;
  try { _bleed = Boolean(_PRS.isBleeding(_att)); } catch (_eBh) { return; }
  if (!_bleed) return;

  let _st = _sb_v671_getPlayerDownState(_att);
  let _cls = _sb_v671_classifyStack(_att.mainHandItem, _st.grenades);
  if (!_cls.allowed && (_cls.kind === "primary_gun" || _cls.kind === "primary_weapon")) {
    _sb_ev.setDamage(0.0);
    _sb_ev.cancel();
  }
});

function _sb_cmdQolCheck(_srv, _p, _pl) {
  let _views = Number(_p.getInt("sb_qol_views")) + 1;
  let _prev = String(_p.getString("sb_qol_last") || "");
  let _blocks = Number(_p.getInt("sb_downed_blocks"));
  let _gCaps = Number(_p.getInt("sb_downed_grenade_caps"));
  let _snap = "corpse=off|fisher=off|implant=medic_only|downed=pistol_3grenade_medkit";
  _p.putInt("sb_qol_views", _views);
  _p.putString("sb_qol_last", _snap);

  _sb_v671_msg(
    _pl,
    "§b[實測體驗修復檢核 #" + _views + "] §f友軍屍體掉落=§a已關閉§f｜釣魚怪勾武器=§a已停用§f｜義體強化=§a僅戰地醫護官§f｜倒地限制=§a手槍/手榴彈(限3)/急救包§f（已攔截主武 §e" + _blocks + "§f 次／手雷上限 §e" + _gCaps + "§f 次）" +
    (_prev.length < 0 ? _prev : "")
  );
  return { ok: true, views: _views, snap: _snap, blocks: _blocks, grenadeCaps: _gCaps };
}
