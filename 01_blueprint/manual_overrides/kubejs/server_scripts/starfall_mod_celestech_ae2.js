// Starfall Bastion Module: CelesTech Core Pillar & 3-Tier Progressive AE2 Quantum Storage
// Loaded alphabetically after starfall_bastion_core.js.

function _sb_getAe2Level(_sb_p) {
  if (!_sb_p) return 0;
  let _lv = Math.max(0, _sb_p.getInt("sb_ae2_lv"));
  if (_lv === 0 && _sb_p.getBoolean("sb_ae2_unlocked")) return 1;
  return _lv;
}

function _sb_getB1MeStorages(_sb_lvl, _sb_p) {
  let _storages = [];
  if (!_sb_lvl || !_sb_p) return _storages;
  if (_sb_getAe2Level(_sb_p) < 1) return _storages;

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _by = _cy - 6;
  let _bz = _cz - 7;

  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _drivePositions = [
      new _Pos(_cx - 1, _by, _bz),
      new _Pos(_cx, _by + 1, _bz)
    ];

    // Prefer live AE2 Grid MEStorage ONLY when the Drive is powered & grid node is online
    for (let _di = 0; _di < _drivePositions.length; _di++) {
      let _be = _sb_lvl.getBlockEntity(_drivePositions[_di]);
      if (!_be) continue;
      try {
        let _powered = (typeof _be.isPowered === "function") ? Boolean(_be.isPowered()) : false;
        if (!_powered) continue;
        let _node = (typeof _be.getMainNode === "function") ? _be.getMainNode() : null;
        let _online = (_node && typeof _node.isOnline === "function") ? Boolean(_node.isOnline()) : false;
        if (!_online) continue;
        let _grid = (_node && typeof _node.getGrid === "function") ? _node.getGrid() : null;
        let _ss = (_grid && typeof _grid.getStorageService === "function") ? _grid.getStorageService() : null;
        let _meInv = (_ss && typeof _ss.getInventory === "function") ? _ss.getInventory() : null;
        if (_meInv != null) {
          _storages.push(_meInv);
          return _storages;
        }
      } catch (_eGrid) {}
    }
  } catch (_eMeSt) {}
  return _storages;
}

function _sb_getB1DirectCells(_sb_lvl, _sb_p) {
  let _cells = [];
  if (!_sb_lvl || !_sb_p) return _cells;
  if (_sb_getAe2Level(_sb_p) < 1) return _cells;

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _by = _cy - 6;
  let _bz = _cz - 7;

  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _StorageCells = _sb_cls("appeng.api.storage.StorageCells");
    let _drivePositions = [
      new _Pos(_cx - 1, _by, _bz),
      new _Pos(_cx, _by + 1, _bz)
    ];
    for (let _di = 0; _di < _drivePositions.length; _di++) {
      let _be = _sb_lvl.getBlockEntity(_drivePositions[_di]);
      if (!_be || typeof _be.getInternalInventory !== "function") continue;
      let _inv = _be.getInternalInventory();
      if (!_inv) continue;
      let _sz = Number(_inv.size());
      for (let _slot = 0; _slot < _sz; _slot++) {
        try {
          let _st = _inv.getStackInSlot(_slot);
          if (!_st || _st.isEmpty()) continue;
          let _cell = _StorageCells.getCellInventory(_st, null);
          if (_cell != null) {
            _cells.push({ cell: _cell, be: _be, inv: _inv, slot: _slot, stack: _st });
          }
        } catch (_eCell) {}
      }
    }
  } catch (_eDC) {}
  return _cells;
}

let _sb_aeItemKeyOfMethod = null;
function _sb_makeAeItemKey(_sb_stack) {
  if (!_sb_stack || _sb_stack.isEmpty()) return null;
  let _AEItemKey = _sb_cls("appeng.api.stacks.AEItemKey");
  try {
    if (!_sb_aeItemKeyOfMethod) {
      let _Cls = _sb_cls("java.lang.Class");
      let _AECls = _Cls.forName("appeng.api.stacks.AEItemKey");
      let _ISCls = _Cls.forName("net.minecraft.world.item.ItemStack");
      _sb_aeItemKeyOfMethod = _AECls.getMethod("of", [_ISCls]);
    }
    return _sb_aeItemKeyOfMethod.invoke(null, [_sb_stack]);
  } catch (_eRefl) {
    try {
      return _AEItemKey["of(net.minecraft.world.item.ItemStack)"](_sb_stack);
    } catch (_eBrk) {
      return _AEItemKey.of(_sb_stack.getItem());
    }
  }
}

var _SB_POOL_ITEM_ALIASES = {
  "celestech:nickel_ingot": "oritech:nickel_ingot",
  "celestech:steel_ingot": "oritech:steel_ingot",
  "superbwarfare:steel_ingot": "oritech:steel_ingot",
  "createbigcannons:steel_ingot": "oritech:steel_ingot",
  "mffs:steel_ingot": "oritech:steel_ingot",
  "celestech:pentlandite": "oritech:raw_nickel"
};

var _SB_VIRTUAL_MINERAL_NAMES = {
  "minecraft:iron_ingot": "鐵錠",
  "minecraft:copper_ingot": "銅錠",
  "minecraft:gold_ingot": "金錠",
  "minecraft:netherite_scrap": "獄髓碎片",
  "minecraft:netherite_ingot": "地獄合金錠",
  "minecraft:redstone": "紅石",
  "minecraft:diamond": "鑽石",
  "minecraft:emerald": "綠寶石",
  "minecraft:lapis_lazuli": "青金石",
  "minecraft:quartz": "下界石英",
  "minecraft:coal": "煤炭",
  "oritech:nickel_ingot": "鎳錠",
  "celestech:nickel_ingot": "鎳錠",
  "oritech:platinum_ingot": "鉑錠",
  "oritech:steel_ingot": "鋼錠",
  "celestech:steel_ingot": "鋼錠",
  "superbwarfare:steel_ingot": "鋼錠",
  "createbigcannons:steel_ingot": "鋼錠",
  "mffs:steel_ingot": "鋼錠",
  "createbigcannons:nethersteel_ingot": "地獄鋼錠",
  "oritech:electrum_ingot": "琥珀金錠",
  "oritech:adamant_ingot": "精金錠",
  "oritech:biosteel_ingot": "生鋼錠",
  "oritech:duratium_ingot": "耐久合金錠",
  "oritech:energite_ingot": "能晶錠",
  "oritech:prometheum_ingot": "鉕錠",
  "oritech:uranium_crystal": "鈾晶",
  "oritech:raw_uranium": "粗鈾",
  "celestech:titanium_ingot": "鈦錠",
  "celestech:lithium_ingot": "鋰錠",
  "celestech:invar_ingot": "殷鋼錠",
  "create:zinc_ingot": "鋅錠",
  "superbwarfare:tungsten_ingot": "鎢錠",
  "superbwarfare:silver_ingot": "銀錠",
  "superbwarfare:lead_ingot": "鉛錠"
};

function _sb_canonicalPoolItemId(_itemId) {
  let _raw = String(_itemId || "");
  return _SB_POOL_ITEM_ALIASES[_raw] || _raw;
}

function _sb_sharedPoolLoad(_sb_p) {
  if (!_sb_p) return {};
  try {
    let _raw = String(_sb_p.getString("sb_shared_pool_json") || "");
    if (_raw && _raw.charAt(0) === "{") {
      let _obj = JSON.parse(_raw);
      if (_obj && typeof _obj === "object") {
        let _norm = {};
        for (let _k in _obj) {
          let _v = Math.floor(Number(_obj[_k] || 0));
          if (_v <= 0) continue;
          let _ck = _sb_canonicalPoolItemId(_k);
          _norm[_ck] = (_norm[_ck] || 0) + _v;
        }
        return _norm;
      }
    }
  } catch (_eSpl) {}
  return {};
}

function _sb_sharedPoolSave(_sb_p, _map) {
  if (!_sb_p) return;
  let _clean = {};
  for (let _k in _map) {
    let _v = Math.floor(Number(_map[_k] || 0));
    if (_v > 0) {
      let _ck = _sb_canonicalPoolItemId(_k);
      _clean[_ck] = (_clean[_ck] || 0) + _v;
    }
  }
  try {
    _sb_p.putString("sb_shared_pool_json", JSON.stringify(_clean));
  } catch (_eSps) {}
}

function _sb_sharedPoolDrainToAe2(_sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p || !_sb_p.getBoolean("sb_ae2_unlocked")) return 0;
  let _map = _sb_sharedPoolLoad(_sb_p);
  let _moved = 0;
  let _dirty = false;
  for (let _id in _map) {
    let _cnt = Math.floor(Number(_map[_id] || 0));
    if (_cnt <= 0) continue;
    let _ins = _sb_ae2InsertItem(_sb_lvl, _sb_p, _id, _cnt);
    if (_ins > 0) {
      _map[_id] = Math.max(0, _cnt - _ins);
      _moved += _ins;
      _dirty = true;
    }
  }
  if (_dirty) _sb_sharedPoolSave(_sb_p, _map);
  return _moved;
}

function _sb_notifyPublicPoolChanged(_sb_srv, _sb_lvl, _sb_p) {
  try {
    let _srv = _sb_srv || ((_sb_lvl && typeof _sb_lvl.getServer === "function") ? _sb_lvl.getServer() : null);
    if (!_srv) return;
    try {
      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      _VE.broadcastHudSync(_srv);
    } catch (_eVeB) {}
    if (typeof _sb_updateBaseVaultDisplay === "function" && _sb_lvl && _sb_p) {
      _sb_updateBaseVaultDisplay(_srv, _sb_lvl, _sb_p, false);
    }
  } catch (_ePoolN) {}
}

function _sb_formatPublicResourcesLines(_sb_lvl, _sb_p) {
  let _map = _sb_sharedPoolLoad(_sb_p);
  let _ae2On = Boolean(_sb_lvl && _sb_p && _sb_p.getBoolean("sb_ae2_unlocked"));
  let _specs = [
    { id: "minecraft:iron_ingot", lbl: "鐵", col: "§f" },
    { id: "minecraft:copper_ingot", lbl: "銅", col: "§6" },
    { id: "minecraft:gold_ingot", lbl: "金", col: "§e" },
    { id: "minecraft:redstone", lbl: "紅石", col: "§c" },
    { id: "minecraft:diamond", lbl: "鑽", col: "§b" },
    { id: "oritech:nickel_ingot", lbl: "鎳", col: "§b" },
    { id: "oritech:platinum_ingot", lbl: "鉑", col: "§d" },
    { id: "oritech:steel_ingot", lbl: "鋼", col: "§7" },
    { id: "minecraft:netherite_ingot", lbl: "獄髓", col: "§5" }
  ];
  let _extraSpecs = [
    { id: "minecraft:coal", lbl: "煤", col: "§8" },
    { id: "minecraft:lapis_lazuli", lbl: "青金", col: "§9" },
    { id: "minecraft:quartz", lbl: "石英", col: "§f" },
    { id: "minecraft:emerald", lbl: "綠寶", col: "§a" },
    { id: "oritech:uranium_crystal", lbl: "鈾", col: "§a" },
    { id: "oritech:raw_uranium", lbl: "粗鈾", col: "§2" },
    { id: "celestech:titanium_ingot", lbl: "鈦", col: "§b" },
    { id: "celestech:lithium_ingot", lbl: "鋰", col: "§d" },
    { id: "create:zinc_ingot", lbl: "鋅", col: "§a" },
    { id: "superbwarfare:tungsten_ingot", lbl: "鎢", col: "§7" },
    { id: "superbwarfare:silver_ingot", lbl: "銀", col: "§f" },
    { id: "superbwarfare:lead_ingot", lbl: "鉛", col: "§8" },
    { id: "celestech:invar_ingot", lbl: "殷鋼", col: "§7" },
    { id: "oritech:electrum_ingot", lbl: "琥珀金", col: "§e" },
    { id: "minecraft:netherite_scrap", lbl: "獄碎", col: "§5" }
  ];
  let _allSpecs = _specs.concat(_extraSpecs);
  let _cntMap = {};
  let _sigParts = [];
  let _total = 0;
  for (let _i = 0; _i < _allSpecs.length; _i++) {
    let _sp = _allSpecs[_i];
    let _c = Math.max(0, Math.floor(Number(_map[_sp.id] || 0)));
    if (_ae2On && typeof _sb_ae2CountItem === "function") {
      try {
        let _probe = Item.of(_sp.id, 1);
        if (_probe && !_probe.isEmpty()) _c += Number(_sb_ae2CountItem(_sb_lvl, _sb_p, _probe) || 0);
      } catch (_eAc) {}
    }
    _cntMap[_sp.id] = _c;
    if (_c > 0) {
      _total += _c;
      _sigParts.push(_sp.lbl + ":" + _c);
    }
  }
  for (let _k in _map) {
    let _extra = Math.max(0, Math.floor(Number(_map[_k] || 0)));
    if (_extra > 0 && !_cntMap.hasOwnProperty(_k)) {
      _total += _extra;
      _sigParts.push(_k + ":" + _extra);
    }
  }
  let _line1 = "§b公共礦產：§f鐵 " + (_cntMap["minecraft:iron_ingot"] > 0 ? "§e" : "§7") + _cntMap["minecraft:iron_ingot"]
    + " §7| §f銅 " + (_cntMap["minecraft:copper_ingot"] > 0 ? "§6" : "§7") + _cntMap["minecraft:copper_ingot"]
    + " §7| §f金 " + (_cntMap["minecraft:gold_ingot"] > 0 ? "§e" : "§7") + _cntMap["minecraft:gold_ingot"]
    + " §7| §f紅石 " + (_cntMap["minecraft:redstone"] > 0 ? "§c" : "§7") + _cntMap["minecraft:redstone"]
    + " §7| §f鑽 " + (_cntMap["minecraft:diamond"] > 0 ? "§b" : "§7") + _cntMap["minecraft:diamond"];
  let _line2 = "§f鎳 " + (_cntMap["oritech:nickel_ingot"] > 0 ? "§b" : "§7") + _cntMap["oritech:nickel_ingot"]
    + " §7| §f鉑 " + (_cntMap["oritech:platinum_ingot"] > 0 ? "§d" : "§7") + _cntMap["oritech:platinum_ingot"]
    + " §7| §f鋼 " + (_cntMap["oritech:steel_ingot"] > 0 ? "§f" : "§7") + _cntMap["oritech:steel_ingot"]
    + " §7| §f獄髓 " + (_cntMap["minecraft:netherite_ingot"] > 0 ? "§5" : "§7") + _cntMap["minecraft:netherite_ingot"];
  let _extraLineParts = [];
  for (let _ei = 0; _ei < _extraSpecs.length; _ei++) {
    let _esp = _extraSpecs[_ei];
    let _ev = _cntMap[_esp.id] || 0;
    if (_ev > 0) _extraLineParts.push("§f" + _esp.lbl + " " + _esp.col + _ev);
  }
  let _extraLines = [];
  for (let _eli = 0; _eli < _extraLineParts.length; _eli += 6) {
    let _chunk = _extraLineParts.slice(_eli, _eli + 6).join(" §7| ");
    _extraLines.push((_eli === 0 ? "§7其它：" : "§7      ") + _chunk);
  }
  let _line3 = _extraLines.length > 0 ? _extraLines[0] : "";
  let _compactParts = [];
  for (let _j = 0; _j < _allSpecs.length; _j++) {
    let _sp2 = _allSpecs[_j];
    let _v2 = _cntMap[_sp2.id] || 0;
    if (_v2 > 0) _compactParts.push("§f" + _sp2.lbl + " " + _sp2.col + _v2);
  }
  let _compact = _compactParts.length > 0 ? _compactParts.join(" §7| ") : "§7暫無存量";
  return { sig: _sigParts.join(","), line1: _line1, line2: _line2, line3: _line3, extraLines: _extraLines, compact: _compact, totalItems: _total };
}

function _sb_sharedPoolInsert(_sb_srv, _sb_lvl, _sb_p, _sb_itemId, _sb_count) {
  let _cid = _sb_canonicalPoolItemId(_sb_itemId);
  if (!_sb_lvl || !_sb_p || !_cid || Number(_sb_count || 0) <= 0) return 0;
  let _cnt = Math.floor(Number(_sb_count));
  if (_sb_p.getBoolean("sb_ae2_unlocked")) {
    _sb_sharedPoolDrainToAe2(_sb_lvl, _sb_p);
    let _insAe = _sb_ae2InsertItem(_sb_lvl, _sb_p, _cid, _cnt);
    if (_insAe >= _cnt) {
      _sb_notifyPublicPoolChanged(_sb_srv, _sb_lvl, _sb_p);
      return _insAe;
    }
    let _rem = _cnt - _insAe;
    let _map0 = _sb_sharedPoolLoad(_sb_p);
    _map0[_cid] = Math.floor(Number(_map0[_cid] || 0)) + _rem;
    _sb_sharedPoolSave(_sb_p, _map0);
    _sb_notifyPublicPoolChanged(_sb_srv, _sb_lvl, _sb_p);
    return _cnt;
  }
  let _map = _sb_sharedPoolLoad(_sb_p);
  _map[_cid] = Math.floor(Number(_map[_cid] || 0)) + _cnt;
  _sb_sharedPoolSave(_sb_p, _map);
  _sb_notifyPublicPoolChanged(_sb_srv, _sb_lvl, _sb_p);
  return _cnt;
}

function _sb_sharedPoolCount(_sb_lvl, _sb_p, _sb_itemId) {
  let _cid = _sb_canonicalPoolItemId(_sb_itemId);
  if (!_sb_p || !_cid) return 0;
  let _map = _sb_sharedPoolLoad(_sb_p);
  return Math.max(0, Math.floor(Number(_map[_cid] || 0)));
}

function _sb_sharedPoolConsume(_sb_lvl, _sb_p, _sb_itemId, _sb_need) {
  let _cid = _sb_canonicalPoolItemId(_sb_itemId);
  if (!_sb_p || !_cid || Number(_sb_need || 0) <= 0) return 0;
  let _need = Math.floor(Number(_sb_need));
  let _map = _sb_sharedPoolLoad(_sb_p);
  let _have = Math.max(0, Math.floor(Number(_map[_cid] || 0)));
  if (_have <= 0) return 0;
  let _take = Math.min(_have, _need);
  _map[_cid] = _have - _take;
  _sb_sharedPoolSave(_sb_p, _map);
  _sb_notifyPublicPoolChanged(null, _sb_lvl, _sb_p);
  return _take;
}

function _sb_ae2InsertItem(_sb_lvl, _sb_p, _sb_itemId, _sb_count) {
  if (!_sb_lvl || !_sb_p || !_sb_itemId || Number(_sb_count || 0) <= 0) return 0;
  let _storages = _sb_getB1MeStorages(_sb_lvl, _sb_p);
  let _cells = _sb_getB1DirectCells(_sb_lvl, _sb_p);
  if (_storages.length === 0 && _cells.length === 0) {
    console.warn("[StarfallBastion] AE2 insert returned 0 for " + _sb_itemId + " (lv=" + _sb_getAe2Level(_sb_p) + ", gridStorages=0, directCells=0)");
    return 0;
  }
  let _rem = Math.floor(Number(_sb_count));
  let _insertedTotal = 0;
  try {
    let _Actionable = _sb_cls("appeng.api.config.Actionable");
    let _IActionSource = _sb_cls("appeng.api.networking.security.IActionSource");
    let _stack = Item.of(String(_sb_itemId), 1);
    if (!_stack || _stack.isEmpty()) return 0;
    let _key = _sb_makeAeItemKey(_stack);
    if (!_key) return 0;
    let _src = _IActionSource.empty();
    for (let _si = 0; _si < _storages.length && _rem > 0; _si++) {
      let _ins = Number(_storages[_si].insert(_key, _rem, _Actionable.MODULATE, _src));
      if (_ins > 0) {
        _insertedTotal += _ins;
        _rem -= _ins;
      }
    }
    if (_rem > 0) {
      for (let _ci = 0; _ci < _cells.length && _rem > 0; _ci++) {
        let _entry = _cells[_ci];
        let _insC = Number(_entry.cell.insert(_key, _rem, _Actionable.MODULATE, _src));
        if (_insC > 0) {
          _entry.cell.persist();
          _entry.inv.sendChangeNotification(_entry.slot);
          _entry.be.setChanged();
          _insertedTotal += _insC;
          _rem -= _insC;
        }
      }
    }
  } catch (_eAeIns) {
    console.warn("[StarfallBastion] AE2 insert warn (" + _sb_itemId + "): " + _eAeIns);
  }
  if (_insertedTotal === 0) {
    console.warn("[StarfallBastion] AE2 insert returned 0 for " + _sb_itemId + " (lv=" + _sb_getAe2Level(_sb_p) + ", gridStorages=" + _storages.length + ", directCells=" + _cells.length + ")");
  }
  return _insertedTotal;
}

function _sb_ae2CountItem(_sb_lvl, _sb_p, _sb_targetStack) {
  if (!_sb_lvl || !_sb_p || !_sb_targetStack || _sb_targetStack.isEmpty()) return 0;
  let _storages = _sb_getB1MeStorages(_sb_lvl, _sb_p);
  let _total = 0;
  try {
    let _Actionable = _sb_cls("appeng.api.config.Actionable");
    let _IActionSource = _sb_cls("appeng.api.networking.security.IActionSource");
    let _key = _sb_makeAeItemKey(_sb_targetStack);
    if (!_key) return 0;
    let _src = _IActionSource.empty();
    for (let _si = 0; _si < _storages.length; _si++) {
      _total += Number(_storages[_si].extract(_key, 1000000, _Actionable.SIMULATE, _src));
    }
    if (_total > 0) return _total;
    let _cells = _sb_getB1DirectCells(_sb_lvl, _sb_p);
    for (let _ci = 0; _ci < _cells.length; _ci++) {
      _total += Number(_cells[_ci].cell.extract(_key, 1000000, _Actionable.SIMULATE, _src));
    }
  } catch (_eAeCnt) {}
  return _total;
}

function _sb_ae2ConsumeItem(_sb_lvl, _sb_p, _sb_targetStack, _sb_needCount) {
  if (!_sb_lvl || !_sb_p || !_sb_targetStack || _sb_targetStack.isEmpty() || _sb_needCount <= 0) return 0;
  let _storages = _sb_getB1MeStorages(_sb_lvl, _sb_p);
  let _rem = Math.floor(Number(_sb_needCount));
  let _taken = 0;
  try {
    let _Actionable = _sb_cls("appeng.api.config.Actionable");
    let _IActionSource = _sb_cls("appeng.api.networking.security.IActionSource");
    let _key = _sb_makeAeItemKey(_sb_targetStack);
    if (!_key) return 0;
    let _src = _IActionSource.empty();
    for (let _si = 0; _si < _storages.length && _rem > 0; _si++) {
      let _got = Number(_storages[_si].extract(_key, _rem, _Actionable.MODULATE, _src));
      if (_got > 0) {
        _taken += _got;
        _rem -= _got;
      }
    }
    if (_rem > 0) {
      let _cells = _sb_getB1DirectCells(_sb_lvl, _sb_p);
      for (let _ci = 0; _ci < _cells.length && _rem > 0; _ci++) {
        let _entry = _cells[_ci];
        let _gotC = Number(_entry.cell.extract(_key, _rem, _Actionable.MODULATE, _src));
        if (_gotC > 0) {
          _entry.cell.persist();
          _entry.inv.sendChangeNotification(_entry.slot);
          _entry.be.setChanged();
          _taken += _gotC;
          _rem -= _gotC;
        }
      }
    }
  } catch (_eAeCons) {}
  return _taken;
}

function _sb_upgradeAe2Tier(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_targetTier) {
  let _curLv = _sb_getAe2Level(_sb_p);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _by = _cy - 6;
  let _bz = _cz - 7;
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");

  if (_sb_targetTier === 1) {
    if (_curLv >= 1) return false;
    let _ok = _sb_buildB1AE2Room(_sb_srv, _sb_lvl, _sb_p);
    if (!_ok) return false;
    _sb_p.putInt("sb_ae2_lv", 1);
    _sb_p.putBoolean("sb_ae2_unlocked", true);
    return true;
  }

  if (_sb_targetTier === 2) {
    if (_curLv < 1) {
      if (_sb_pl) _sb_pl.tell("§c[AE2 階級] §f需先解鎖「B1 AE2 本地終端機房 （第 1 階）」！");
      return false;
    }
    if (_curLv >= 2) {
      if (_sb_pl) _sb_pl.tell("§e[AE2 階級] §f已啟用 AE2 第 2 階（礦機量子匯流傳輸）。");
      return false;
    }
    // Mount Quantum Ring & Link above B1 AE2 Controller + fill primary Drive slots 4..7 with 256k cells
    _sb_safeSetBlock(_sb_lvl, _cx - 2, _by + 1, _bz, "ae2:quantum_ring", "ae2:fluix_block");
    _sb_safeSetBlock(_sb_lvl, _cx - 2, _by + 2, _bz, "ae2:quantum_link", "ae2:controller");
    _sb_safeSetBlock(_sb_lvl, _cx - 1, _by + 1, _bz, "ae2:quantum_ring", "ae2:fluix_block");
    try {
      if (typeof _sb_ensureAe2DriveCells === "function") {
        _sb_ensureAe2DriveCells(_sb_lvl, _cx - 1, _by, _bz, "ae2:item_storage_cell_256k", 8);
      }
    } catch (_eAe2Up) {}
    _sb_p.putInt("sb_ae2_lv", 2);
    _sb_p.putBoolean("sb_ae2_unlocked", true);
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + _cx + " " + _by + " " + _bz + " 1.0 1.25");
    _sb_srv.tell("§d§l[AE2 量子網路・第 2 階上線！] §f已擴充 4 顆 256k 晶元並打通「§b野外礦機量子傳輸匯流§f」！此後所有礦機產物將直接量子傳送進 B1 AE2 核心（停電時自動退回礦桶）；CS 商店升級亦可直接扣除倉庫內材料！");
    return true;
  }

  if (_sb_targetTier === 3) {
    if (_curLv < 2) {
      if (_sb_pl) _sb_pl.tell("§c[AE2 階級] §f需先解鎖「AE2 量子匯流網路 （第 2 階）」！");
      return false;
    }
    if (_curLv >= 3) {
      if (_sb_pl) _sb_pl.tell("§e[AE2 階級] §f已達最終階 AE2 第 3 階（無限量子倉儲＋無線存取）。");
      return false;
    }
    // Second ME Drive + Creative Energy Cell + Wireless Access Point + grant Wireless Crafting Terminal
    _sb_safeSetBlock(_sb_lvl, _cx, _by + 1, _bz, "ae2:drive", "ae2:drive");
    _sb_safeSetBlock(_sb_lvl, _cx - 3, _by + 1, _bz, "ae2:creative_energy_cell", "ae2:dense_energy_cell");
    _sb_safeSetBlock(_sb_lvl, _cx - 4, _by + 1, _bz, "ae2:wireless_access_point", "ae2:controller");
    try {
      if (typeof _sb_ensureAe2DriveCells === "function") {
        _sb_ensureAe2DriveCells(_sb_lvl, _cx, _by + 1, _bz, "ae2:item_storage_cell_256k", 10);
      }
      let _wap = _sb_lvl.getBlockEntity(new _Pos(_cx - 4, _by + 1, _bz));
      if (_wap && typeof _wap.getInternalInventory === "function") {
        _wap.getInternalInventory().insertItem(0, Item.of("ae2:wireless_booster", 64), false);
      }
    } catch (_eAe3) {}
    let _pls = _sb_srv.players;
    for (let _pi = 0; _pi < _pls.size(); _pi++) {
      let _plP = _pls.get(_pi);
      if (_plP && _plP.inventory && _plP.inventory.find("ae2:wireless_crafting_terminal") === -1) {
        _plP.give(Item.of("ae2:wireless_crafting_terminal", 1));
      }
    }
    _sb_p.putInt("sb_ae2_lv", 3);
    _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _cx + " " + _by + " " + _bz + " 1.0 1.25");
    _sb_srv.tell("§d§l[AE2 無限量子倉儲・第 3 階落成！] §fB1 第二組海量驅動器（10×256k）＋無線存取點已上線，全隊均獲發 §b[無線合成終端]§f！基地所有擴建與礦脈實現全自動無痛互聯！");
    return true;
  }
  return false;
}

function _sb_spawnFriendlyCombatDrones(_sb_srv, _sb_lvl, _sb_p, _sb_ownerPl, _sb_targetCount) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _hx = _cx - 12;
  let _hy = _cy + 9;
  let _hz = _cz - 14;

  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _box = new _AABB(_cx - 96, _cy - 24, _cz - 96, _cx + 96, _cy + 48, _cz + 96);
  let _ents = _sb_lvl.getEntitiesWithin(_box);
  let _aliveDrones = 0;
  for (let _ei = 0; _ei < _ents.size(); _ei++) {
    let _e = _ents.get(_ei);
    if (_e && _e.isAlive() && _e.tags && _e.tags.contains("sb_ct_drone")) {
      _aliveDrones++;
    }
  }
  let _toSpawn = Math.max(0, _sb_targetCount - _aliveDrones);
  if (_toSpawn === 0) return _aliveDrones;

  let _Pos = _sb_cls("net.minecraft.core.BlockPos");
  let _Vec3 = _sb_cls("net.minecraft.world.phys.Vec3");
  let _ownerUuid = (_sb_ownerPl && _sb_ownerPl.uuid) ? _sb_ownerPl.uuid : _sb_cls("java.util.UUID").fromString("8d7a9c10-5b4e-4f20-9a11-57a4fa110001");

  for (let _si = 0; _si < _toSpawn; _si++) {
    let _dr = _sb_lvl.createEntity("celestech:combat_drone");
    if (!_dr) break;
    let _ang = ((_aliveDrones + _si) / Math.max(1, _sb_targetCount)) * Math.PI * 2.0;
    let _sx = _hx + Math.cos(_ang) * 1.6;
    let _sy = _hy + 1.2;
    let _sz = _hz + Math.sin(_ang) * 1.6;
    _dr.setPos(_sx, _sy, _sz);
    try { _dr.setPersistenceRequired(); } catch (_eP) {}
    _dr.addTag("sb_ct_drone");
    _dr.addTag("sb_base_guard");
    try {
      if (typeof _dr.setPropietario === "function") _dr.setPropietario(_ownerUuid);
      if (typeof _dr.setHangar === "function") _dr.setHangar(new _Pos(_hx, _hy, _hz));
      if (typeof _dr.setOrigenPatrulla === "function") _dr.setOrigenPatrulla(new _Vec3(_hx + 0.5, _hy + 2.5, _hz + 0.5));
      if (typeof _dr.setDespegueAutomatico === "function") _dr.setDespegueAutomatico(true);
      if (typeof _dr.setIaActiva === "function") _dr.setIaActiva(true);
    } catch (_eDrApi) {}
    _dr.spawn();
    _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_dr));
    _aliveDrones++;
  }
  return _aliveDrones;
}

function _sb_upgradeCelesTechDroneHangar(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  let _wlv = _sb_p.getInt("sb_wall_lv");
  let _plv = _sb_p.getInt("sb_power_lv");
  let _curLv = Math.max(0, _sb_p.getInt("sb_ct_drone_lv"));
  if (_wlv < 2 || _plv < 1) {
    if (_sb_pl) _sb_pl.tell("§c[科技解鎖門檻] §f部署 CelesTech 無人機機庫需先建成 §eLv2 基地＋Lv1 電網§f！");
    return false;
  }
  if (_curLv >= 5) {
    if (_sb_pl) _sb_pl.tell("§e[CelesTech 機庫] §f戰鬥無人機機庫已達最高階 Lv5（10 架防空巡航無人機）。");
    return false;
  }
  let _nextLv = _curLv + 1;
  if (_nextLv === 4 && (_wlv < 3 || _plv < 2)) {
    if (_sb_pl) _sb_pl.tell("§c[科技解鎖門檻] §f升級機庫 Lv4 需先建成 §eLv3 基地＋Lv2 電網§f！");
    return false;
  }
  if (_nextLv >= 5 && (_wlv < 4 || _plv < 3)) {
    if (_sb_pl) _sb_pl.tell("§c[科技解鎖門檻] §f升級機庫 Lv5 需先建成 §eLv4 基地＋Lv3 反應爐電網§f！");
    return false;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _hx = _cx - 12;
  let _hy = _cy + 9;
  let _hz = _cz - 14;

  // Build 5x5 CelesTech Drone Hangar landing pad atop 2F HQ roof (-21..-8, +8, -21..-10)
  for (let _dx = -2; _dx <= 2; _dx++) {
    for (let _dz = -2; _dz <= 2; _dz++) {
      let _isCorner = (Math.abs(_dx) === 2 && Math.abs(_dz) === 2);
      _sb_safeSetBlock(_sb_lvl, _hx + _dx, _hy - 1, _hz + _dz, _isCorner ? "minecraft:sea_lantern" : ((Math.abs(_dx) <= 1 && Math.abs(_dz) <= 1) ? "celestech:stellar_casing_2" : "oritech:machine_plating_block"), "minecraft:polished_deepslate");
      for (let _dy = 0; _dy <= 2; _dy++) {
        _sb_lvl.getBlock(_hx + _dx, _hy + _dy, _hz + _dz).set("minecraft:air");
      }
    }
  }
  _sb_safeSetBlock(_sb_lvl, _hx, _hy, _hz, "celestech:drone_hangar", "minecraft:iron_block");
  _sb_safeSetBlock(_sb_lvl, _hx + 1, _hy, _hz, "celestech:star_radar", "minecraft:lightning_rod");

  _sb_p.putInt("sb_ct_drone_lv", _nextLv);
  let _cnt = _sb_spawnFriendlyCombatDrones(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _nextLv * 2);
  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _hx + " " + _hy + " " + _hz + " 1.0 1.15");
  _sb_srv.tell("§6§l[CelesTech 無人機機庫 Lv" + _nextLv + " 上線] §f已於司令部二樓天台 (-12, +9, -14) 架設「§e無人機機庫§f」＋出動 §a" + _cnt + " 架戰鬥無人機§f 自動巡航基地制空圈！");
  return true;
}

function _sb_unlockCelesTechWeatherShield(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (_sb_p.getInt("sb_power_lv") < 1) {
    if (_sb_pl) _sb_pl.tell("§c[電力限制] §f啟動 CelesTech 天氣護盾晶片系統需先建成 §eLv1 電網§f！");
    return false;
  }
  if (_sb_p.getBoolean("sb_ct_weather_shield")) {
    if (_sb_pl) _sb_pl.tell("§e[CelesTech 氣象護盾] §f天氣護盾晶片穩態矩陣已上線！");
    return false;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wlvNow = _sb_p.getInt("sb_wall_lv");
  if (_wlvNow >= 2) {
    for (let _cyAir = 9; _cyAir <= 12; _cyAir++) {
      _sb_lvl.getBlock(_cx - 10, _cy + _cyAir, _cz - 19).set("minecraft:air");
    }
    _sb_safeSetBlock(_sb_lvl, _cx - 10, _cy + 8, _cz - 19, "celestech:stellar_casing_2", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _cx - 10, _cy + 9, _cz - 19, "celestech:chip_bank", "minecraft:beacon");
    _sb_safeSetBlock(_sb_lvl, _cx - 10, _cy + 10, _cz - 19, "celestech:star_radar", "minecraft:lightning_rod");
  } else {
    for (let _cyAir1 = 0; _cyAir1 <= 4; _cyAir1++) {
      _sb_lvl.getBlock(_cx - 10, _cy + _cyAir1, _cz - 23).set("minecraft:air");
    }
    _sb_safeSetBlock(_sb_lvl, _cx - 10, _cy, _cz - 23, "superbwarfare:steel_block", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _cx - 10, _cy + 1, _cz - 23, "celestech:chip_bank", "minecraft:beacon");
    _sb_safeSetBlock(_sb_lvl, _cx - 10, _cy + 2, _cz - 23, "celestech:star_radar", "minecraft:lightning_rod");
  }
  _sb_p.putBoolean("sb_ct_weather_shield", true);
  try { _sb_lvl.setWeatherParameters(24000, 0, false, false); } catch (_eWsClr) {}
  _sb_p.putString("sb_weather_state", "calm");
  _sb_p.putInt("sb_weather_end_tick", 0);
  _sb_p.putString("sb_weather_plan_kind", "");
  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.4");
  _sb_srv.tell("§6§l[CelesTech 天氣護盾晶片系統上線！] §f基地 120m 內自動張開末世氣象護盾：只要電網未斷電，將自動消散風雨並讓全隊 §a全面免疫「濃霧致盲、旋風捲飛、高壓落雷、酸雨腐蝕」§f！");
  return true;
}

function _sb_buildCelesTechStellarCannon(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  let _wlv = _sb_p.getInt("sb_wall_lv");
  let _plv = _sb_p.getInt("sb_power_lv");
  if (_wlv < 4 || _plv < 3) {
    if (_sb_pl) _sb_pl.tell("§c[科技解鎖門檻] §f建造 CelesTech 恆星軌道砲需 §eLv4 重裝要塞＋Lv3 裂變反應爐電網§f！");
    return false;
  }
  if (_sb_p.getBoolean("sb_ct_cannon_built")) {
    if (_sb_pl) _sb_pl.tell("§e[CelesTech 恆星砲] §f恆星軌道砲陣地已部署完成！可用戰術手機或 `/bastion stellar_strike` 發射軌道打擊。");
    return false;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _sx = _cx - 18;
  let _sy = _cy + 9;
  let _sz = _cz - 12;

  for (let _dx = -1; _dx <= 1; _dx++) {
    for (let _dz = -1; _dz <= 1; _dz++) {
      _sb_safeSetBlock(_sb_lvl, _sx + _dx, _sy - 1, _sz + _dz, "celestech:stellar_casing_3", "minecraft:obsidian");
      for (let _dy = 0; _dy <= 3; _dy++) {
        _sb_lvl.getBlock(_sx + _dx, _sy + _dy, _sz + _dz).set("minecraft:air");
      }
    }
  }
  _sb_safeSetBlock(_sb_lvl, _sx, _sy, _sz, "celestech:stellar_cannon", "minecraft:crying_obsidian");
  _sb_p.putBoolean("sb_ct_cannon_built", true);
  _sb_p.putInt("sb_ct_cannon_cd_tick", 0);
  _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _sx + " " + _sy + " " + _sz + " 1.0 0.85");
  _sb_srv.tell("§6§l[CelesTech 恆星軌道砲落成！] §f已於司令部西翼屋頂 (-18, +9, -12) 建成 §e恆星軌道砲§f！隨時可於戰術手機 3.0 按下「§6恆星砲軌道打擊§f」遠距摧毀敵方主堡護盾雷射塔！");
  return true;
}

function _sb_fireStellarCannonStrike(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_bypassCd) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, message: "伺服器無效" };
  if (!_sb_p.getBoolean("sb_ct_cannon_built")) {
    let _msgNb = "§c[恆星軌道砲] §f尚未建造 CelesTech 恆星砲！請先於司令官擴建商店解鎖「恆星軌道砲」。";
    if (_sb_pl) _sb_pl.tell(_msgNb);
    return { ok: false, message: _msgNb };
  }
  if (!_sb_bypassCd && typeof _sb_hasFriendlyCitadelLink === "function" && !_sb_hasFriendlyCitadelLink(_sb_p)) {
    let _msgLink = "§c[恆星軌道砲] §f敵方主堡戰線封鎖中！請先佔領至少一條由基地直達敵方主堡的據點連線再發動軌道轟擊。";
    if (_sb_pl) _sb_pl.tell(_msgLink);
    return { ok: false, message: _msgLink };
  }
  let _nowTick = Number(_sb_srv.tickCount);
  if (_sb_p.getInt("sb_power_blackout_until") > _nowTick) {
    let _msgBo = "§c[恆星軌道砲] §f基地電網斷電搶修中，無法充能恆星砲！";
    if (_sb_pl) _sb_pl.tell(_msgBo);
    return { ok: false, message: _msgBo };
  }
  let _cdTick = _sb_p.getInt("sb_ct_cannon_cd_tick");
  if (!_sb_bypassCd && _nowTick < _cdTick) {
    let _remSec = Math.ceil((_cdTick - _nowTick) / 20);
    let _msgCd = "§e[恆星軌道砲冷卻中] §f主砲重新蓄能尚需 §b" + _remSec + " 秒§f。";
    if (_sb_pl) _sb_pl.tell(_msgCd);
    return { ok: false, message: _msgCd };
  }

  // Firing cost: require 2 celestech:rocket_part OR 400 copper (4 gold coins) unless test bypass
  let _overcharged = false;
  let _paidCost = false;
  try {
    let _rpSt = Item.of("celestech:rocket_part", 1);
    if (_rpSt && !_rpSt.isEmpty()) {
      let _ae2Have = _sb_ae2CountItem(_sb_lvl, _sb_p, _rpSt);
      let _bagHave = 0;
      if (_sb_pl && _sb_pl.inventory) {
        let _invRp = _sb_pl.inventory;
        for (let _ri = 0; _ri < _invRp.getContainerSize(); _ri++) {
          let _rSt = _invRp.getItem(_ri);
          if (_rSt && !_rSt.isEmpty() && String(_rSt.id || "") === "celestech:rocket_part") {
            _bagHave += Number(_rSt.count || 0);
          }
        }
      }
      if ((_ae2Have + _bagHave) >= 2) {
        let _remNeed = 2;
        if (_ae2Have > 0) _remNeed -= _sb_ae2ConsumeItem(_sb_lvl, _sb_p, _rpSt, Math.min(_remNeed, _ae2Have));
        if (_remNeed > 0 && _sb_pl && _sb_pl.inventory) {
          let _invRp2 = _sb_pl.inventory;
          for (let _ri2 = 0; _ri2 < _invRp2.getContainerSize() && _remNeed > 0; _ri2++) {
            let _rSt2 = _invRp2.getItem(_ri2);
            if (_rSt2 && !_rSt2.isEmpty() && String(_rSt2.id || "") === "celestech:rocket_part") {
              let _take = Math.min(_remNeed, Number(_rSt2.count || 0));
              _rSt2.shrink(_take);
              _remNeed -= _take;
            }
          }
          try { _sb_pl.inventoryMenu.broadcastChanges(); } catch (_eRpBc) {}
        }
        _overcharged = true;
        _paidCost = true;
      }
    }
  } catch (_eOcRp) {}
  if (!_paidCost && !_sb_bypassCd) {
    let _canPay = false;
    try {
      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      if (_sb_pl && Number(_VE.getTotalBalance(_sb_pl)) >= 400) {
        _canPay = Boolean(_VE.spend(_sb_pl, 400));
      } else if (Number(_VE.getTeamTotalCopper(_sb_srv)) >= 400) {
        _canPay = Boolean(_VE.spendTeam(_sb_srv, 400));
      }
    } catch (_eVeSt) {}
    if (!_canPay) {
      let _msgNoPay = "§c[恆星軌道砲] §f發射高能軌道光束需消耗 §d火箭零件×2 §f或 §64 金幣§f！";
      if (_sb_pl) _sb_pl.tell(_msgNoPay);
      return { ok: false, message: _msgNoPay };
    }
  }

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _sx = _cx - 18;
  let _sy = _cy + 9;
  let _sz = _cz - 12;

  // Ensure enemy Citadel exists before computing target pylon
  if (!_sb_p.getBoolean("sb_citadel_built") && typeof _sb_ensureCitadel === "function") {
    _sb_ensureCitadel(_sb_srv, _sb_lvl, _sb_p);
  }
  let _rx = _sb_p.getInt("sb_citadel_x");
  let _ry = _sb_p.getInt("sb_citadel_y");
  let _rz = _sb_p.getInt("sb_citadel_z");

  // Skyward beam from Stellar Cannon mount
  for (let _bi = 0; _bi <= 16; _bi++) {
    _sb_srv.runCommandSilent("particle minecraft:flame " + (_sx + 0.5) + " " + (_sy + 1.5 + _bi * 1.4) + " " + (_sz + 0.5) + " 0.25 0.25 0.25 0.02 6 force");
  }
  _sb_srv.runCommandSilent("playsound minecraft:entity.ender_dragon.growl master @a " + _sx + " " + _sy + " " + _sz + " 1.0 1.4");

  let _mask = _sb_p.getInt("sb_citadel_turret_dead_mask");
  let _pylonHp = { "6": 2, "7": 2, "8": 2, "9": 2 };
  try {
    let _rawHpJ = String(_sb_p.getString("sb_citadel_pylon_hp_json") || "");
    if (_rawHpJ && _rawHpJ.charAt(0) === "{") {
      let _parsedHp = JSON.parse(_rawHpJ);
      if (_parsedHp) _pylonHp = _parsedHp;
    }
  } catch (_ePhp) {}

  let _target = null;
  if (typeof _SB_CITADEL_TURRETS !== "undefined") {
    for (let _ti = 0; _ti < _SB_CITADEL_TURRETS.length; _ti++) {
      let _t = _SB_CITADEL_TURRETS[_ti];
      if (_t.kind === "laser_pylon" && (_mask & (1 << _t.bit)) === 0) {
        _target = _t;
        break;
      }
    }
  }

  let _tx = _rx;
  let _ty = _ry + 4;
  let _tz = _rz;
  let _hitLabel = "敵方主堡中心守軍陣地（信標受核心裝甲保護，需親手突入破壞）";
  let _pylonBrokenNow = false;
  if (_target) {
    _tx = _rx + _target.dx;
    _ty = _ry + _target.dy;
    _tz = _rz + _target.dz;
    let _bitKey = String(_target.bit);
    let _curLayers = Math.max(1, Number(_pylonHp[_bitKey] !== undefined ? _pylonHp[_bitKey] : 2));
    _curLayers--;
    _pylonHp[_bitKey] = _curLayers;
    _sb_p.putString("sb_citadel_pylon_hp_json", JSON.stringify(_pylonHp));
    _sb_srv.runCommandSilent("forceload add " + (_tx - 16) + " " + (_tz - 16) + " " + (_tx + 16) + " " + (_tz + 16));
    if (_curLayers <= 0) {
      _sb_lvl.getBlock(_tx, _ty, _tz).set("minecraft:air");
      _mask = _mask | (1 << _target.bit);
      _sb_p.putInt("sb_citadel_turret_dead_mask", _mask);
      _pylonBrokenNow = true;
      _hitLabel = _target.name + "（已擊毀）";
    } else {
      _hitLabel = _target.name + "（護盾削弱至 " + _curLayers + "/2 層）";
    }
  } else {
    _sb_srv.runCommandSilent("forceload add " + (_tx - 16) + " " + (_tz - 16) + " " + (_tx + 16) + " " + (_tz + 16));
  }

  let _blastPow = _overcharged ? 5.0 : 2.5;
  let _aoeDmg = _overcharged ? 55.0 : 35.0;
  let _cdTicks = _overcharged ? 2160 : 3600;

  // Impact visual & area blast on Citadel target (never breaks citadel beacon)
  try { _sb_lvl.explode(null, _tx + 0.5, _ty + 0.5, _tz + 0.5, _blastPow, false, "none"); } catch (_eStExp) {}
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _hitBox = new _AABB(_tx - (_overcharged ? 14 : 10), _ty - 6, _tz - (_overcharged ? 14 : 10), _tx + (_overcharged ? 14 : 10), _ty + 10, _tz + (_overcharged ? 14 : 10));
    let _hitEnts = _sb_lvl.getEntitiesWithin(_hitBox);
    for (let _hi = 0; _hi < _hitEnts.size(); _hi++) {
      let _he = _hitEnts.get(_hi);
      if (_he && _he.isAlive() && _sb_isHostileEnemy(_he) && !_sb_isFriendlyDefender(_he)) {
        _he.attack(_sb_lvl.damageSources().magic(), _aoeDmg);
      }
    }
  } catch (_eHitDmg) {}
  _sb_srv.runCommandSilent("forceload remove " + (_tx - 16) + " " + (_tz - 16) + " " + (_tx + 16) + " " + (_tz + 16));

  let _strikes = _sb_p.getInt("sb_ct_cannon_strikes") + 1;
  _sb_p.putInt("sb_ct_cannon_strikes", _strikes);
  _sb_p.putInt("sb_ct_cannon_cd_tick", _nowTick + _cdTicks);
  let _remPylons = (typeof _sb_countIntactShieldPylons === "function") ? _sb_countIntactShieldPylons(_sb_p, _sb_lvl) : 0;
  let _msgOk = _overcharged
    ? ("§d§l[CelesTech 超載恆星砲命中！] §f消耗 §d火箭零件×2§f 發射極能光束摧毀「§c" + _hitLabel + "§f」（範圍 §e55§f 傷害｜冷卻減免 40%｜剩餘護盾塔 §e" + _remPylons + "/4§f）！")
    : ("§6§l[CelesTech 恆星軌道砲命中！] §f高能光束精準摧毀「§c" + _hitLabel + "§f」（剩餘主堡護盾塔：§e" + _remPylons + "/4§f｜累計轟炸 " + _strikes + " 次）！");
  _sb_srv.tell(_msgOk);
  return { ok: true, overcharged: _overcharged, hit: _hitLabel, remainingPylons: _remPylons, strikes: _strikes, message: _msgOk };
}

function _sb_getPlayerVisorTier(_sb_pl) {
  if (!_sb_pl || !_sb_pl.inventory) return 0;
  let _best = 0;
  let _chk = function (_st) {
    if (!_st || _st.isEmpty()) return;
    let _id = String(_st.id || "");
    if (_id === "celestech:hyperadvanced_neural_visor") _best = Math.max(_best, 3);
    else if (_id === "celestech:advanced_neural_visor") _best = Math.max(_best, 2);
    else if (_id === "celestech:neural_visor") _best = Math.max(_best, 1);
  };
  try {
    let _EqSlot = _sb_cls("net.minecraft.world.entity.EquipmentSlot");
    _chk(_sb_pl.getItemBySlot(_EqSlot.HEAD));
  } catch (_eEq) {}
  for (let _s = 0; _s < 9; _s++) _chk(_sb_pl.inventory.getItem(_s));
  return _best;
}

function _sb_tickCelesTechSystems(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;
  let _nowTick = Number(_sb_srv.tickCount);
  let _blackout = (_sb_p.getInt("sb_power_blackout_until") > _nowTick);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");

  // 0. Drain pre-AE2 shared pool ingots into ME once AE2 is online
  if (_sb_p.getBoolean("sb_ae2_unlocked") && (_sb_tick % 100 === 0)) {
    try { _sb_sharedPoolDrainToAe2(_sb_lvl, _sb_p); } catch (_eDrn) {}
  }

  // 1. Maintain Drone Hangar patrol wing & assign hostile targets within perimeter
  let _droneLv = _sb_p.getInt("sb_ct_drone_lv");
  if (_droneLv >= 1 && !_blackout && (_sb_tick % 120 === 0)) {
    let _pls = _sb_srv.players;
    let _owner = (_pls && _pls.size() > 0) ? _pls.get(0) : null;
    _sb_spawnFriendlyCombatDrones(_sb_srv, _sb_lvl, _sb_p, _owner, _droneLv * 2);

    try {
      let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
      let _box = new _AABB(_cx - 88, _cy - 16, _cz - 88, _cx + 88, _cy + 40, _cz + 88);
      let _ents = _sb_lvl.getEntitiesWithin(_box);
      let _drones = [];
      let _enemies = [];
      for (let _i = 0; _i < _ents.size(); _i++) {
        let _e = _ents.get(_i);
        if (!_e || !_e.isAlive()) continue;
        if (_e.tags && _e.tags.contains("sb_ct_drone")) _drones.push(_e);
        else if (_sb_isHostileEnemy(_e) && !_sb_isFriendlyDefender(_e)) _enemies.push(_e);
      }
      for (let _di = 0; _di < _drones.length && _enemies.length > 0; _di++) {
        let _dr = _drones[_di];
        let _tgt = _enemies[_di % _enemies.length];
        try {
          if (typeof _dr.setObjetivoCombate === "function") _dr.setObjetivoCombate(_tgt);
          if (typeof _dr.setTarget === "function") _dr.setTarget(_tgt);
        } catch (_eDT) {}
      }
    } catch (_eDScan) {}
  }

  // 2. CelesTech Neural Visor tactical recon (Night Vision + hostile tactical Glowing pulse)
  if (_sb_tick % 40 === 0 && _sb_srv.players) {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _plsV = _sb_srv.players;
    for (let _pi = 0; _pi < _plsV.size(); _pi++) {
      let _plV = _plsV.get(_pi);
      if (!_plV || _plV.isSpectator()) continue;
      let _vTier = _sb_getPlayerVisorTier(_plV);
      if (_vTier >= 1) {
        let _visorDone = false;
        try {
          _sb_cls("com.starfall.bridge.StarfallServerHotpaths").applyVisorRecon(_sb_lvl, _plV, _vTier);
          _visorDone = true;
        } catch (_eVisHot) {}
        if (!_visorDone) {
          let _pnV = String(_plV.scoreboardName);
          _sb_srv.runCommandSilent("effect give " + _pnV + " minecraft:night_vision 15 0 true");
          if (_vTier >= 2) {
            let _rad = (_vTier >= 3) ? 72 : 48;
            try {
              let _vBox = new _AABB(
                Number(_plV.x) - _rad, Number(_plV.y) - 24, Number(_plV.z) - _rad,
                Number(_plV.x) + _rad, Number(_plV.y) + 28, Number(_plV.z) + _rad
              );
              let _vEnts = _sb_lvl.getEntitiesWithin(_vBox);
              for (let _vi = 0; _vi < _vEnts.size(); _vi++) {
                let _ve = _vEnts.get(_vi);
                if (_ve && _ve.isAlive() && _sb_isHostileEnemy(_ve) && !_sb_isFriendlyDefender(_ve)) {
                  _ve.glowing = true;
                }
              }
            } catch (_eVScan) {}
          }
        }
      }
    }
  }

  // 3. Weather Shield emitter visual shimmer & 120m Fire/Damage Resistance aura
  if (_sb_p.getBoolean("sb_ct_weather_shield") && !_blackout && (_sb_tick % 40 === 0)) {
    if (typeof _sb_applyWeatherShieldAura === "function") {
      _sb_applyWeatherShieldAura(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz);
    }
    let _wSt = String(_sb_p.getString("sb_weather_state") || "calm");
    let _wsLv = _sb_p.getInt("sb_wall_lv");
    let _wsX = _cx - 9.5;
    let _wsY = (_wsLv >= 2) ? (_cy + 10.2) : (_cy + 2.2);
    let _wsZ = (_wsLv >= 2) ? (_cz - 18.5) : (_cz - 22.5);
    if (_wSt !== "calm") {
      let _shOk = false;
      try {
        _shOk = Boolean(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").spawnParticleRing(_sb_lvl, "minecraft:electric_spark", _wsX, _wsY, _wsZ, 1.5, 12));
      } catch (_eShHot) {}
      if (!_shOk) {
        _sb_srv.runCommandSilent("particle minecraft:electric_spark " + _wsX + " " + _wsY + " " + _wsZ + " 1.5 0.6 1.5 0.08 16 force");
      }
    } else if (_sb_tick % 80 === 0) {
      _sb_srv.runCommandSilent("particle minecraft:end_rod " + _wsX + " " + _wsY + " " + _wsZ + " 0.35 0.45 0.35 0.02 4 force");
    }
  }

  // 3.5 Guard Neural Augments Research aura (Resistance I + Speed I on friendly defenders)
  if (_sb_p.getBoolean("sb_res_guard_augments") && (_sb_tick % 40 === 0)) {
    let _aurDone = false;
    try {
      _sb_cls("com.starfall.bridge.StarfallServerHotpaths").applyGuardAugmentAura(_sb_lvl, _cx, _cy, _cz);
      _aurDone = true;
    } catch (_eGAurHot) {}
    if (!_aurDone) {
      try {
        let _AABB_G = _sb_cls("net.minecraft.world.phys.AABB");
        let _gBox = new _AABB_G(_cx - 96, _cy - 16, _cz - 96, _cx + 96, _cy + 32, _cz + 96);
        let _gEnts = _sb_lvl.getEntitiesWithin(_gBox);
        for (let _gi = 0; _gi < _gEnts.size(); _gi++) {
          let _ge = _gEnts.get(_gi);
          if (!_ge || !_ge.isAlive() || !_ge.tags) continue;
          if (_ge.tags.contains("sb_base_guard") || _ge.tags.contains("sb_hired_guard") || _ge.tags.contains("sb_lane_friendly")) {
            try {
              let _uidG = String(_ge.uuid);
              _sb_srv.runCommandSilent("effect give " + _uidG + " minecraft:resistance 5 0 true");
              _sb_srv.runCommandSilent("effect give " + _uidG + " minecraft:speed 5 0 true");
            } catch (_eGfx) {}
          }
        }
      } catch (_eGScan) {}
    }
  }

  // 4. Point M: Daytime Starfall Tactical Supply Airdrop spawn & proximity auto-claim
  let _todDayTime = Number(_sb_lvl.dayTime());
  let _dayNow = Math.floor(_todDayTime / 24000) + 1;
  let _todRem = _todDayTime % 24000;
  if (_todRem >= 2000 && _todRem <= 8500 && !_sb_p.getBoolean("sb_airdrop_active") && _sb_p.getInt("sb_airdrop_day") < _dayNow && (_sb_tick % 160 === 0)) {
    _sb_spawnStarfallAirdrop(_sb_srv, _sb_lvl, _sb_p, false);
  }
  if (_sb_p.getBoolean("sb_airdrop_active") && _sb_srv.players) {
    let _ax = _sb_p.getInt("sb_airdrop_x");
    let _ay = _sb_p.getInt("sb_airdrop_y");
    let _az = _sb_p.getInt("sb_airdrop_z");
    if (_sb_tick % 120 === 0 && typeof _sb_spawnAirdropFlareFx === "function") {
      _sb_spawnAirdropFlareFx(_sb_srv, _ax, _ay, _az);
    }
    let _plsAd = _sb_srv.players;
    for (let _ai = 0; _ai < _plsAd.size(); _ai++) {
      let _plAd = _plsAd.get(_ai);
      if (!_plAd || _plAd.isSpectator()) continue;
      let _dxA = Number(_plAd.x) - (_ax + 0.5);
      let _dyA = Number(_plAd.y) - _ay;
      let _dzA = Number(_plAd.z) - (_az + 0.5);
      if ((_dxA * _dxA + _dzA * _dzA) <= (5.5 * 5.5) && Math.abs(_dyA) <= 4.0) {
        _sb_claimStarfallAirdrop(_sb_srv, _sb_lvl, _sb_p, _plAd);
        break;
      }
    }
  }

  // 5. Proposal B: Auto Orbital Ore Export every 3600t (3 min) when Shipyard + AE2 Lv2+ holds >=32 ingots
  let _ae2LvTick = _sb_getAe2Level(_sb_p);
  let _ctBlackout = (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_blackout_until") > Number(_sb_srv.tickCount));
  if (_sb_p.getBoolean("sb_ct_shipyard_built") && _ae2LvTick >= 2 && !_ctBlackout && (_sb_tick % 3600 === 0)) {
    try {
      let _autoCands = ["minecraft:raw_iron", "minecraft:iron_ingot", "minecraft:raw_copper", "minecraft:raw_gold"];
      for (let _aci = 0; _aci < _autoCands.length; _aci++) {
        let _ast = Item.of(_autoCands[_aci], 1);
        if (_ast && !_ast.isEmpty() && _sb_ae2CountItem(_sb_lvl, _sb_p, _ast) >= 32) {
          _sb_launchOrbitalOreExport(_sb_srv, _sb_lvl, _sb_p, null);
          break;
        }
      }
    } catch (_eAutoOrb) {}
  }

  // 6. Proposal B: AE2 Lv2+ Quantum Perimeter Virtual Ammo Auto-Topup (within 64m of base every 120t)
  if (_ae2LvTick >= 2 && !_ctBlackout && (_sb_tick % 120 === 0) && _sb_srv.players) {
    try {
      let _VA_Q = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
      let _qPls = _sb_srv.players;
      for (let _qi = 0; _qi < _qPls.size(); _qi++) {
        let _qpl = _qPls.get(_qi);
        if (!_qpl || !_qpl.isAlive() || _qpl.isSpectator() || String(_qpl.level.dimension) !== "minecraft:overworld") continue;
        let _qd2 = Math.pow(Number(_qpl.x) - _cx, 2) + Math.pow(Number(_qpl.z) - _cz, 2);
        if (_qd2 > (64 * 64)) continue;
        let _cals = _sb_resolvePlayerGunCalibers(_qpl);
        let _cal = _cals[0] || "tacz:9mm";
        let _curV = Number(_VA_Q.getAmmo(_qpl, _cal));
        if (_curV >= 192) continue;
        let _paid = (_ae2LvTick >= 3);
        if (!_paid) {
          let _ironSt = Item.of("minecraft:iron_ingot", 1);
          if (_ironSt && !_ironSt.isEmpty() && _sb_ae2ConsumeItem(_sb_lvl, _sb_p, _ironSt, 1) > 0) {
            _paid = true;
          }
        }
        if (_paid) {
          let _grant = Math.min(16, 192 - _curV);
          _VA_Q.addAmmo(_qpl, _cal, _grant);
          _VA_Q.syncPlayer(_qpl);
        }
      }
    } catch (_eQAmmo) {}
  }
}

function _sb_resolvePlayerGunCalibers(_sb_pl) {
  let _found = {};
  if (!_sb_pl || !_sb_pl.inventory) return ["tacz:9mm"];
  try {
    let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
    let _inv = _sb_pl.inventory;
    let _scan = function (_st) {
      if (!_st || _st.isEmpty() || String(_st.id || "") !== "tacz:modern_kinetic_gun") return;
      try {
        let _cd = _st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
        let _gid = _cd ? String(_cd.copyTag().getString("GunId") || "").toLowerCase() : "";
        if (!_gid) return;
        if (_gid.indexOf("glock") >= 0 || _gid.indexOf("mp5") >= 0 || _gid.indexOf("uzi") >= 0 || _gid.indexOf("p320") >= 0) _found["tacz:9mm"] = true;
        else if (_gid.indexOf("ump45") >= 0 || _gid.indexOf("m1911") >= 0 || _gid.indexOf("vector45") >= 0) _found["tacz:45acp"] = true;
        else if (_gid.indexOf("m4a1") >= 0 || _gid.indexOf("hk416") >= 0 || _gid.indexOf("scar_l") >= 0 || _gid.indexOf("m16") >= 0 || _gid.indexOf("aug") >= 0 || _gid.indexOf("m249") >= 0) _found["tacz:556x45"] = true;
        else if (_gid.indexOf("ak47") >= 0 || _gid.indexOf("sks") >= 0 || _gid.indexOf("type_81") >= 0 || _gid.indexOf("rpk") >= 0) _found["tacz:762x39"] = true;
        else if (_gid.indexOf("spas") >= 0 || _gid.indexOf("db_") >= 0 || _gid.indexOf("aa12") >= 0 || _gid.indexOf("m870") >= 0) _found["tacz:12g"] = true;
        else if (_gid.indexOf("m700") >= 0 || _gid.indexOf("ai_awp") >= 0 || _gid.indexOf("m107") >= 0 || _gid.indexOf("scar_h") >= 0) _found["tacz:308"] = true;
        else if (_gid.indexOf("p90") >= 0) _found["tacz:57x28"] = true;
      } catch (_eGidQ) {}
    };
    _scan(_inv.getItem(Number(_inv.selected || 0)));
    for (let _s = 0; _s < 36; _s++) _scan(_inv.getItem(_s));
    _scan(_inv.getItem(40));
  } catch (_eRc) {}
  let _keys = Object.keys(_found);
  return (_keys.length > 0) ? _keys : ["tacz:9mm"];
}

function _sb_ae2FrontlineResupply(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _bypassCd) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_pl) return { ok: false, error: "missing_context", message: "§c[AE2 量子補給] §f缺少目標玩家" };
  let _ae2Lv = _sb_getAe2Level(_sb_p);
  if (_ae2Lv < 2) {
    let _msgLv = "§c[AE2 量子補給] §f需先解鎖 §bB1 AE2 倉儲核心 Lv2+§f 方可啟用前線量子傳送補給！";
    _sb_pl.tell(_msgLv);
    return { ok: false, error: "ae2_lv2_required", message: _msgLv };
  }
  if (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_blackout_until") > Number(_sb_srv.tickCount)) {
    let _msgBo = "§c[AE2 量子補給] §f基地目前停電中，無法啟動 AE2 物質重組陣列！";
    _sb_pl.tell(_msgBo);
    return { ok: false, error: "blackout", message: _msgBo };
  }
  let _nowT = Number(_sb_lvl.gameTime || _sb_srv.overworld().gameTime || 0);
  let _cdKey = "sb_ae2_resupply_cd_" + String(_sb_pl.uuid);
  if (!_bypassCd && _sb_p.contains(_cdKey)) {
    let _until = Number(_sb_p.getInt(_cdKey));
    if (_nowT < _until) {
      let _remS = Math.max(1, Math.ceil((_until - _nowT) / 20));
      let _msgCd = "§e[AE2 量子補給] §f冷卻充能中（剩餘 §c" + _remS + "§f 秒）。";
      _sb_pl.tell(_msgCd);
      return { ok: false, error: "cooldown", remainingSec: _remS, message: _msgCd };
    }
  }
  _sb_p.putInt(_cdKey, _nowT + 1200);

  let _VA_R = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
  let _cals = _sb_resolvePlayerGunCalibers(_sb_pl);
  let _cal = _cals[0] || "tacz:9mm";
  _VA_R.addAmmo(_sb_pl, _cal, 64);
  _VA_R.syncPlayer(_sb_pl);

  let _platesAdded = 0;
  try {
    let _plSt = Item.of("superbwarfare:armor_plate", 2);
    if (_plSt && !_plSt.isEmpty()) {
      _sb_pl.give(_plSt);
      _platesAdded = 2;
    }
  } catch (_ePlR) {}
  let _foodAdded = 0;
  try {
    let _fdSt = Item.of("minecraft:cooked_beef", 4);
    if (_fdSt && !_fdSt.isEmpty()) {
      _sb_pl.give(_fdSt);
      _foodAdded = 4;
    }
  } catch (_eFdR) {}

  try {
    let _px = Number(_sb_pl.x), _py = Number(_sb_pl.y) + 1.0, _pz = Number(_sb_pl.z);
    _sb_srv.runCommandSilent("particle minecraft:reverse_portal " + _px + " " + _py + " " + _pz + " 0.6 0.8 0.6 0.05 24 force");
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _px + " " + _py + " " + _pz + " 0.75 1.3");
  } catch (_eFxR) {}

  let _msgOk = "§b§l[AE2 量子補給傳送完成！] §f已傳送 §a" + _cal.replace("tacz:", "").toUpperCase() + " +64 虛擬彈藥§f、§e插板×" + _platesAdded + "§f、§6熟牛排×" + _foodAdded + "§f（冷卻 60s）！";
  _sb_pl.tell(_msgOk);
  return { ok: true, ae2Level: _ae2Lv, ammoCaliber: _cal, ammoAdded: 64, platesAdded: _platesAdded, foodAdded: _foodAdded, message: _msgOk };
}

function _sb_buildCelesTechRocketShipyard(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  if (_sb_p.getBoolean("sb_ct_shipyard_built")) {
    if (_sb_pl) _sb_pl.tell("§e[CelesTech 太空船塢] §f軌道發射台已建成，可直接執行 §b/bastion orbital_export§f。");
    return false;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _px = _cx - 39;
  let _pz = _cz + 16;

  // 9x9 SW Orbital Launch Pad & Gantry at (-39, 0, +16)
  for (let _dx = -4; _dx <= 4; _dx++) {
    for (let _dz = -4; _dz <= 4; _dz++) {
      let _wx = _px + _dx;
      let _wz = _pz + _dz;
      if (typeof _sb_fillFoundationSkirt === "function") _sb_fillFoundationSkirt(_sb_lvl, _wx, _cy, _wz, false);
      let _isEdge = (Math.abs(_dx) === 4 || Math.abs(_dz) === 4);
      let _isCorner = (Math.abs(_dx) === 4 && Math.abs(_dz) === 4);
      _sb_safeSetBlock(_sb_lvl, _wx, _cy - 1, _wz, _isCorner ? "minecraft:sea_lantern" : (_isEdge ? "oritech:carbon_plating_block" : "oritech:machine_plating_block"), "minecraft:polished_deepslate");
      for (let _dy = 0; _dy <= 6; _dy++) {
        _sb_lvl.getBlock(_wx, _cy + _dy, _wz).set("minecraft:air");
      }
      if (_isCorner) {
        for (let _py = 0; _py <= 4; _py++) {
          _sb_safeSetBlock(_sb_lvl, _wx, _cy + _py, _wz, "oritech:metal_beam_block", "minecraft:polished_basalt");
        }
        _sb_safeSetBlock(_sb_lvl, _wx, _cy + 5, _wz, "minecraft:sea_lantern", "minecraft:glowstone");
      }
    }
  }
  _sb_safeSetBlock(_sb_lvl, _px, _cy, _pz, "celestech:rocket_shipyard", "oritech:machine_core_4");
  _sb_safeSetBlock(_sb_lvl, _px - 1, _cy, _pz, "celestech:cargo_bay_module", "minecraft:iron_block");
  _sb_safeSetBlock(_sb_lvl, _px + 1, _cy, _pz, "celestech:surveillance_radar", "minecraft:iron_block");
  _sb_p.putBoolean("sb_ct_shipyard_built", true);
  _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _px + " " + _cy + " " + _pz + " 1.0 1.15");
  _sb_srv.tell("§b§l[CelesTech 太空船塢落成！] §f已於基地西南外城平台 (-39, +16) 架設 9×9 軌道發射場！使用 §e/bastion orbital_export§f 或戰術手機 [MVP 戰報] 頁即可將盈餘礦石射向軌道換取軍費與火箭組件！");
  if (typeof _sb_pushTelemetryAll === "function") _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return true;
}

function _sb_launchOrbitalOreExport(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  if (!_sb_p.getBoolean("sb_ct_shipyard_built")) {
    let _msgNo = "§c[太空船塢] §f請先於核心擴建商店解鎖「CelesTech 太空船塢」！";
    if (_sb_pl) _sb_pl.tell(_msgNo);
    return { ok: false, error: "not_built", message: _msgNo };
  }
  let _nowTick = Number(_sb_srv.tickCount);
  let _cdTick = _sb_p.getInt("sb_ct_orbital_cd_tick");
  if (!_sb_force && _cdTick > _nowTick) {
    let _remS = Math.ceil((_cdTick - _nowTick) / 20);
    let _msgCd = "§e[軌道貨運發射台] §f燃料加注冷卻中（剩餘 §c" + _remS + " 秒§f）";
    if (_sb_pl) _sb_pl.tell(_msgCd);
    return { ok: false, error: "cooldown", cooldownSec: _remS, message: _msgCd };
  }
  let _targetPl = _sb_pl;
  if (!_targetPl && _sb_srv.players && _sb_srv.players.size() > 0) {
    _targetPl = _sb_srv.players.get(0);
  }
  let _candidates = [
    "minecraft:raw_iron",
    "minecraft:iron_ingot",
    "minecraft:coal",
    "minecraft:raw_copper",
    "oritech:raw_nickel",
    "oritech:raw_platinum"
  ];
  let _need = 32;
  let _pickedId = "";
  let _pickedAe2 = 0;
  let _pickedBag = 0;
  for (let _ci = 0; _ci < _candidates.length; _ci++) {
    let _cid = _candidates[_ci];
    let _st = Item.of(_cid, 1);
    if (!_st || _st.isEmpty()) continue;
    let _inAe2 = _sb_ae2CountItem(_sb_lvl, _sb_p, _st);
    let _inBag = (_targetPl && _targetPl.inventory) ? Number(_targetPl.inventory.count(_cid)) : 0;
    if ((_inAe2 + _inBag) >= _need) {
      _pickedId = _cid;
      _pickedAe2 = _inAe2;
      _pickedBag = _inBag;
      break;
    }
  }
  if (!_pickedId) {
    let _msgOre = "§c[軌道礦運] §fAE2 倉庫與隨身背包中任一種礦物/金屬錠不足 §e32 個§f（支援粗鐵/鐵錠/煤/粗銅/鎳/鉑）。";
    if (_sb_pl) _sb_pl.tell(_msgOre);
    return { ok: false, error: "insufficient_ore", message: _msgOre };
  }

  let _takeFromAe2 = Math.min(_need, _pickedAe2);
  let _remNeed = _need;
  if (_takeFromAe2 > 0) {
    _remNeed -= _sb_ae2ConsumeItem(_sb_lvl, _sb_p, Item.of(_pickedId, 1), _takeFromAe2);
  }
  if (_remNeed > 0 && _targetPl && _targetPl.inventory) {
    let _inv = _targetPl.inventory;
    for (let _s = 0; _s < _inv.getContainerSize() && _remNeed > 0; _s++) {
      let _slotSt = _inv.getItem(_s);
      if (_slotSt && !_slotSt.isEmpty() && String(_slotSt.id || "") === _pickedId) {
        let _dec = Math.min(_remNeed, Number(_slotSt.count));
        _slotSt.shrink(_dec);
        _remNeed -= _dec;
      }
    }
    try { _targetPl.inventoryMenu.broadcastChanges(); } catch (_eObBc) {}
  }

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _px = _cx - 39;
  let _pz = _cz + 16;
  if (typeof _sb_spawnAirdropFlareFx === "function") {
    _sb_spawnAirdropFlareFx(_sb_srv, _px, _cy + 1, _pz);
  }
  _sb_srv.runCommandSilent("playsound minecraft:entity.firework_rocket.launch master @a " + _px + " " + _cy + " " + _pz + " 1.0 0.85");

  let _exports = _sb_p.getInt("sb_ct_orbital_exports") + 1;
  _sb_p.putInt("sb_ct_orbital_exports", _exports);
  _sb_p.putInt("sb_ct_orbital_cd_tick", _nowTick + 600);

  let _ae2Lv = _sb_getAe2Level(_sb_p);
  let _reward = (_ae2Lv >= 3) ? 180 : 120;
  let _chipAe2 = false;
  let _partAe2 = false;
  try {
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    if (_targetPl) {
      _VE.addBalance(_targetPl, _reward);
      _VE.sendHudSync(_targetPl);
    }
    // Every launch generates +1 celestech:telemetry_chip_1 -> AE2 first, fallback player inventory
    if (_sb_ae2InsertItem(_sb_lvl, _sb_p, "celestech:telemetry_chip_1", 1) > 0) {
      _chipAe2 = true;
    } else if (_targetPl) {
      let _chipFb = Item.of("celestech:telemetry_chip_1", 1);
      if (_chipFb && !_chipFb.isEmpty()) _targetPl.give(_chipFb);
    }
    // Every 2nd launch also generates +1 celestech:rocket_part -> AE2 first, fallback player inventory
    if (_exports % 2 === 0) {
      if (_sb_ae2InsertItem(_sb_lvl, _sb_p, "celestech:rocket_part", 1) > 0) {
        _partAe2 = true;
      } else if (_targetPl) {
        let _bonusPart = Item.of("celestech:rocket_part", 1);
        if (_bonusPart && !_bonusPart.isEmpty()) _targetPl.give(_bonusPart);
      }
    }
  } catch (_eObRew) {}

  let _msgOk = "§b§l[CelesTech 軌道礦運升空！] §f第 §e#" + _exports + "§f 次發射滿載 §a" + ((typeof _sb_zhItemName === "function") ? _sb_zhItemName(_pickedId) : _pickedId) + "×32§f，入帳軍費 §6+" + _reward + " 銅§f ＋ §b遙測晶片×1" + (_chipAe2 ? "(入AE2)" : "") + "§f" + ((_exports % 2 === 0) ? (" ＋ §d火箭模組×1" + (_partAe2 ? "(入AE2)" : "") + "§f！") : "！");
  _sb_srv.tell(_msgOk);
  if (typeof _sb_pushTelemetryAll === "function") _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return { ok: true, exported: 32, oreId: _pickedId, rewardCopper: _reward, totalExports: _exports, bonusChipAe2Inserted: _chipAe2, bonusPartAe2Inserted: _partAe2, message: _msgOk };
}

function _sb_spawnStarfallAirdrop(_sb_srv, _sb_lvl, _sb_p, _sb_force) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { ok: false, error: "missing_context" };
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _dayNow = Math.floor(Number(_sb_lvl.dayTime()) / 24000) + 1;
  let _ax = _cx + 52;
  let _az = _cz + 8;
  let _ay = _cy + 2;

  for (let _tryIdx = 0; _tryIdx < 8; _tryIdx++) {
    let _ang = ((_dayNow * 1.7 + _tryIdx * 0.78) % (Math.PI * 2));
    let _dist = 48 + ((_tryIdx * 7 + _dayNow * 5) % 24);
    let _tx = Math.round(_cx + Math.cos(_ang) * _dist);
    let _tz = Math.round(_cz + Math.sin(_ang) * _dist);
    let _ty = (typeof _sb_findSurfaceY === "function")
      ? Math.floor(Number(_sb_findSurfaceY(_sb_lvl, _tx, _tz)))
      : _cy;
    if (!isFinite(_ty) || _ty < 48) _ty = _cy;
    let _groundId = String(_sb_lvl.getBlock(_tx, _ty - 1, _tz).id || "");
    if (_groundId.indexOf("water") === -1 && _groundId.indexOf("lava") === -1) {
      _ax = _tx;
      _ay = _ty;
      _az = _tz;
      break;
    }
  }
  if (_tryIdxFallbackCheck(_sb_lvl, _ax, _ay, _az)) {
    _ay = _cy + 2;
  }

  for (let _px = -1; _px <= 1; _px++) {
    for (let _pz = -1; _pz <= 1; _pz++) {
      _sb_lvl.getBlock(_ax + _px, _ay - 1, _az + _pz).set("minecraft:iron_block");
      for (let _py = 0; _py <= 2; _py++) {
        _sb_lvl.getBlock(_ax + _px, _ay + _py, _az + _pz).set("minecraft:air");
      }
    }
  }
  _sb_lvl.getBlock(_ax, _ay, _az).set("minecraft:barrel", { facing: "up" });
  _sb_safeSetBlock(_sb_lvl, _ax, _ay + 1, _az, "celestech:star_radar", "minecraft:beacon");
  _sb_p.putBoolean("sb_airdrop_active", true);
  _sb_p.putInt("sb_airdrop_x", _ax);
  _sb_p.putInt("sb_airdrop_y", _ay);
  _sb_p.putInt("sb_airdrop_z", _az);
  _sb_p.putInt("sb_airdrop_day", _dayNow);

  if (typeof _sb_spawnAirdropFlareFx === "function") {
    _sb_spawnAirdropFlareFx(_sb_srv, _ax, _ay + 1, _az);
  }
  let _adDirTxt = (typeof _sb_formatDirFromCore === "function")
    ? _sb_formatDirFromCore(_sb_p, _ax, _az, "outskirts")
    : ("(" + _ax + ", " + _ay + ", " + _az + ")");
  _sb_srv.tell("§6§l[點子 M｜星殞戰術空投艙] §f白晝信標空投補給已墜落於 §e" + _adDirTxt + " §7[" + _ax + ", " + _ay + ", " + _az + "]§f！靠近或右鍵補給艙立即入庫 §6+60 銅幣・+96 9mm・防彈板×2・醫療包×1・鐵錠×8（直入背包）§f！");
  if (typeof _sb_pushTelemetryAll === "function") _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return { ok: true, x: _ax, y: _ay, z: _az, day: _dayNow };
}

function _tryIdxFallbackCheck(_lvl, _x, _y, _z) {
  let _id = String(_lvl.getBlock(_x, _y - 1, _z).id || "");
  return _id.indexOf("water") !== -1 || _id.indexOf("lava") !== -1;
}

function _sb_claimStarfallAirdrop(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p || !_sb_pl) return { ok: false, error: "missing_context" };
  if (!_sb_p.getBoolean("sb_airdrop_active")) {
    return { ok: false, error: "no_active_airdrop" };
  }
  let _ax = _sb_p.getInt("sb_airdrop_x");
  let _ay = _sb_p.getInt("sb_airdrop_y");
  let _az = _sb_p.getInt("sb_airdrop_z");
  _sb_lvl.getBlock(_ax, _ay + 1, _az).set("minecraft:air");
  _sb_lvl.getBlock(_ax, _ay, _az).set("minecraft:air");
  _sb_p.putBoolean("sb_airdrop_active", false);
  let _claims = _sb_p.getInt("sb_airdrop_claim_count") + 1;
  _sb_p.putInt("sb_airdrop_claim_count", _claims);

  try {
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    let _VA = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
    _VE.addBalance(_sb_pl, 60);
    _VE.broadcastHudSync(_sb_srv);
    _VE.sendHudSync(_sb_pl);
    _VA.addAmmo(_sb_pl, "tacz:9mm", 96);
    _VA.syncPlayer(_sb_pl);
  } catch (_eAdRw) {}
  if (typeof _sb_updateBaseVaultDisplay === "function") {
    try { _sb_updateBaseVaultDisplay(_sb_srv, _sb_lvl, _sb_p, true); } catch (_eAdVlt) {}
  }
  try {
    _sb_pl.give(Item.of("superbwarfare:armor_plate", 2));
    _sb_pl.give(Item.of("superbwarfare:medical_kit", 1));
    _sb_pl.give(Item.of("minecraft:iron_ingot", 8));
  } catch (_eAdIt) {}

  if (typeof _sb_addMvpStat === "function") {
    _sb_addMvpStat(_sb_p, "sb_mvp_captures_json", String(_sb_pl.scoreboardName), 1);
  }
  _sb_srv.runCommandSilent("playsound minecraft:entity.player.levelup master @a " + _ax + " " + _ay + " " + _az + " 1.0 1.2");
  let _msgCl = "§a§l[空投補給成功奪取！] §f" + String(_sb_pl.scoreboardName) + " 回收星殞補給艙（§6+60 銅幣已入庫・9mm+96・防彈板×2・醫療包×1・鐵錠×8 直入背包§f｜累計 §e" + _claims + "§f 次）！";
  _sb_srv.tell(_msgCl);
  if (typeof _sb_pushTelemetryAll === "function") _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return { ok: true, player: String(_sb_pl.scoreboardName), claimCount: _claims, message: _msgCl };
}

function _sb_handleAirdropBlockRightClick(_sb_ev) {
  try {
    let _srv = _sb_ev.server;
    let _pl = _sb_ev.player;
    let _blk = _sb_ev.block;
    if (!_srv || !_pl || !_blk) return;
    let _p = _srv.persistentData;
    if (!_p || !_p.getBoolean("sb_airdrop_active")) return;
    let _ax = _p.getInt("sb_airdrop_x");
    let _ay = _p.getInt("sb_airdrop_y");
    let _az = _p.getInt("sb_airdrop_z");
    if (Number(_blk.x) === _ax && Number(_blk.z) === _az && (Number(_blk.y) === _ay || Number(_blk.y) === (_ay + 1))) {
      _sb_ev.cancel();
      _sb_claimStarfallAirdrop(_srv, _sb_ev.level, _p, _pl);
    }
  } catch (_eAdClk) {}
}

BlockEvents.rightClicked("minecraft:barrel", _sb_handleAirdropBlockRightClick);
BlockEvents.rightClicked("celestech:star_radar", _sb_handleAirdropBlockRightClick);
BlockEvents.rightClicked("minecraft:beacon", _sb_handleAirdropBlockRightClick);
