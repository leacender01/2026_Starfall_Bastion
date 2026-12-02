// Starfall Bastion Module: Daytime Dynamic Optional Side-Quests (Idea A)
// Loaded alphabetically after starfall_bastion_core.js (uses shared core helpers & Rhino global scope).

function _sb_cleanupContractEntities(_sb_lvl) {
  if (!_sb_lvl) return;
  try {
    let _ents = _sb_lvl.getAllEntities();
    let _it = _ents.iterator();
    let _toDiscard = [];
    while (_it.hasNext()) {
      let _e = _it.next();
      if (_e && _e.tags && (_e.tags.contains("sb_contract_convoy") || _e.tags.contains("sb_contract_target"))) {
        _toDiscard.push(_e);
      }
    }
    for (let _i = 0; _i < _toDiscard.length; _i++) {
      try { _toDiscard[_i].discard(); } catch (_ed) {}
    }
  } catch (_ec) {}
}

function _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, _sb_coins, _sb_desc, _sb_bonusArmored) {
  try {
    if (_sb_srv.players && _sb_srv.players.size() > 0) {
      let _VE = Java.loadClass("com.starfall.bridge.StarfallVirtualEconomy");
      let _pl = _sb_srv.players.get(0);
      _VE.addBalance(_pl, _sb_coins);
      _VE.sendHudSync(_pl);
      _pl.give(Item.of("minecraft:iron_ingot", 8));
      _pl.give(Item.of("minecraft:gold_ingot", 4));
      if (_sb_bonusArmored) {
        _pl.give(Item.of("superbwarfare:ammo_box", 1));
        _pl.give(Item.of("superbwarfare:armor_plate", 2));
      }
    }
  } catch (_eRw) {}
  _sb_p.putInt("sb_contract_completed", _sb_p.getInt("sb_contract_completed") + 1);
  _sb_p.putBoolean("sb_contract_active", false);
  _sb_p.putString("sb_contract_type", "");
  _sb_p.putInt("sb_contract_timer", 0);
  _sb_p.putInt("sb_contract_progress", 0);
  _sb_p.putInt("sb_contract_goal", 0);
  _sb_cleanupContractEntities(_sb_lvl);
  _sb_playRadioAlert(_sb_srv, "resupply");
  _sb_srv.tell("§a§l[日間合約完成！] §f" + _sb_desc + "，獎勵 §e" + _sb_coins + " 銅＋軍工合金補給§f！（累計完成 " + _sb_p.getInt("sb_contract_completed") + " 次）");
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
}

function _sb_failContract(_sb_srv, _sb_lvl, _sb_p, _sb_reason) {
  _sb_p.putBoolean("sb_contract_active", false);
  _sb_p.putString("sb_contract_type", "");
  _sb_p.putInt("sb_contract_timer", 0);
  _sb_p.putInt("sb_contract_progress", 0);
  _sb_p.putInt("sb_contract_goal", 0);
  _sb_cleanupContractEntities(_sb_lvl);
  _sb_srv.tell("§e[日間合約中止] §f" + _sb_reason);
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
}

function _sb_cmdContract(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_sub, _sb_kind) {
  _sb_ensureDefaults(_sb_p);
  let _sub = String(_sb_sub || "status").trim().toLowerCase();
  let _active = _sb_p.getBoolean("sb_contract_active");
  let _ctype = String(_sb_p.getString("sb_contract_type") || "");
  let _tod = Number(_sb_lvl.dayTime()) % 24000;

  if (_sub === "status") {
    if (_active) {
      _sb_replyTarget(
        _sb_pl || _sb_srv,
        "§b[日間合約進行中] §f類型=§e" + _ctype +
        "§f | 進度=§a" + _sb_p.getInt("sb_contract_progress") + "/" + _sb_p.getInt("sb_contract_goal") +
        "§f | 剩餘時間=§e" + _sb_p.getInt("sb_contract_timer") + "s" +
        "§f | 目標=(" + _sb_p.getInt("sb_contract_x") + ", " + _sb_p.getInt("sb_contract_z") + ")" +
        " | 累計完成=" + _sb_p.getInt("sb_contract_completed")
      );
    } else {
      _sb_replyTarget(
        _sb_pl || _sb_srv,
        "§b[日間支線合約] §f目前無進行中合約（累計完成 §a" + _sb_p.getInt("sb_contract_completed") +
        "§f 次）。白天可使用 §e/bastion contract accept nest_clearout§f（清剿）、§econvoy_escort§f（護送）或 §earmored_push§f（裝甲突擊）！"
      );
    }
    return true;
  }

  if (_sub === "abandon" || _sub === "cancel") {
    if (!_active) {
      _sb_replyTarget(_sb_pl || _sb_srv, "§7[日間合約] 目前沒有進行中的合約。");
      return false;
    }
    _sb_failContract(_sb_srv, _sb_lvl, _sb_p, "玩家已主動放棄「" + _ctype + "」合約。");
    return true;
  }

  if (_sub === "accept") {
    if (_active) {
      _sb_replyTarget(_sb_pl || _sb_srv, "§c[日間合約] 目前已有進行中的合約（" + _ctype + "），請先完成或使用 abandon 放棄。");
      return false;
    }
    if (_tod >= 12000) {
      _sb_replyTarget(_sb_pl || _sb_srv, "§c[日間合約] 夜戰期間無法承接日間支線合約，請於白天整治期接取。");
      return false;
    }
    let _reqKind = String(_sb_kind || "nest_clearout").trim().toLowerCase();
    if (_reqKind !== "convoy_escort" && _reqKind !== "nest_clearout" && _reqKind !== "armored_push") {
      _reqKind = "nest_clearout";
    }
    _sb_cleanupContractEntities(_sb_lvl);

    let _cx = _sb_p.getInt("sb_core_x");
    let _cz = _sb_p.getInt("sb_core_z");
    let _wallR = _sb_getWallRadius(Math.max(1, _sb_p.getInt("sb_wall_lv")));

    if (_reqKind === "armored_push") {
      let _ax = _cx + 96;
      let _az = _cz + 96;
      _sb_srv.runCommandSilent("forceload add " + (_ax - 32) + " " + (_az - 32) + " " + (_ax + 32) + " " + (_az + 32));
      let _ay = _sb_findNaturalSurfaceY(_sb_lvl, _ax, _az, -999);
      let _spawnedA = 0;
      for (let _ai = 0; _ai < 6; _ai++) {
        let _amx = _ax + ((_ai % 3) - 1) * 3;
        let _amz = _az + Math.floor(_ai / 3) * 3;
        let _amy = _sb_findNaturalSurfaceY(_sb_lvl, _amx, _amz, -999);
        let _amob = _sb_lvl.createEntity("minecraft:husk");
        if (_amob) {
          _amob.setPosition(_amx + 0.5, _amy + 1.0, _amz + 0.5);
          _amob.addTag("sb_contract_target");
          _amob.setCustomName(Component.literal("§6[裝甲合約] 重裝突擊體"));
          _amob.setCustomNameVisible(true);
          try {
            if (typeof _amob.setItemSlot === "function") {
              let _ES = Java.loadClass("net.minecraft.world.entity.EquipmentSlot");
              _amob.setItemSlot(_ES.HEAD, Item.of("minecraft:iron_helmet", 1));
              _amob.setItemSlot(_ES.CHEST, Item.of("minecraft:iron_chestplate", 1));
              _amob.setItemSlot(_ES.MAINHAND, Item.of("minecraft:iron_sword", 1));
            }
          } catch (_eArmEq) {}
          _amob.spawn();
          _spawnedA++;
        }
      }
      _sb_p.putBoolean("sb_contract_active", true);
      _sb_p.putString("sb_contract_type", "armored_push");
      _sb_p.putInt("sb_contract_timer", 200);
      _sb_p.putInt("sb_contract_progress", 0);
      _sb_p.putInt("sb_contract_goal", Math.max(1, _spawnedA));
      _sb_p.putInt("sb_contract_x", _ax);
      _sb_p.putInt("sb_contract_y", _ay);
      _sb_p.putInt("sb_contract_z", _az);
      _sb_srv.tell("§6§l[日間合約啟動：裝甲戰線突擊] §f戰線推進區 (" + _ax + ", " + _ay + ", " + _az + ") 發現 " + _spawnedA + " 名重裝突擊體，駕駛載具或正面突擊清除即可獲彈藥箱與護甲板！");
      _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
      return true;
    }

    if (_reqKind === "nest_clearout") {
      let _nx = _cx + 108;
      let _nz = _cz - 36;
      _sb_srv.runCommandSilent("forceload add " + (_nx - 32) + " " + (_nz - 32) + " " + (_nx + 32) + " " + (_nz + 32));
      let _ny = _sb_findNaturalSurfaceY(_sb_lvl, _nx, _nz, -999);
      let _spawned = 0;
      for (let _i = 0; _i < 5; _i++) {
        let _mx = _nx + ((_i % 3) - 1) * 2;
        let _mz = _nz + Math.floor(_i / 3) * 2;
        let _my = _sb_findNaturalSurfaceY(_sb_lvl, _mx, _mz, -999);
        let _mob = _sb_lvl.createEntity("minecraft:husk");
        if (_mob) {
          _mob.setPosition(_mx + 0.5, _my + 1.0, _mz + 0.5);
          _mob.addTag("sb_contract_target");
          _mob.setCustomName(Component.literal("§c[合約目標] 突變巢穴守衛"));
          _mob.setCustomNameVisible(true);
          _mob.spawn();
          _spawned++;
        }
      }
      _sb_p.putBoolean("sb_contract_active", true);
      _sb_p.putString("sb_contract_type", "nest_clearout");
      _sb_p.putInt("sb_contract_timer", 180);
      _sb_p.putInt("sb_contract_progress", 0);
      _sb_p.putInt("sb_contract_goal", Math.max(1, _spawned));
      _sb_p.putInt("sb_contract_x", _nx);
      _sb_p.putInt("sb_contract_y", _ny);
      _sb_p.putInt("sb_contract_z", _nz);
      _sb_srv.tell("§6§l[日間合約啟動：清剿前線巢穴] §f已於外圍 (" + _nx + ", " + _ny + ", " + _nz + ") 偵測到 " + _spawned + " 名突變巢穴守衛，請於 180 秒內清除！");
      _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
      return true;
    }

    // convoy_escort
    let _cy = _sb_p.getInt("sb_core_y");
    let _sx = _cx + 8;
    let _sz = _cz + 8;
    let _sy = _cy + 1;
    let _dx = _cx + 128;
    let _dz = _cz + 128;
    let _dy = _sb_findNaturalSurfaceY(_sb_lvl, _dx, _dz, -999);
    _sb_srv.runCommandSilent("forceload add " + (_sx - 32) + " " + (_sz - 32) + " " + (_sx + 32) + " " + (_sz + 32));
    _sb_srv.runCommandSilent("forceload add " + (_dx - 32) + " " + (_dz - 32) + " " + (_dx + 32) + " " + (_dz + 32));
    let _golem = _sb_lvl.createEntity("minecraft:iron_golem");
    if (_golem) {
      _golem.setPosition(_sx + 0.5, _sy, _sz + 0.5);
      _golem.addTag("sb_contract_convoy");
      if (typeof _golem.setPersistenceRequired === "function") _golem.setPersistenceRequired();
      try { _golem.setPlayerCreated(true); } catch (_ePc) {}
      _golem.setCustomName(Component.literal("§b[星殞補給車隊] 重裝護衛"));
      _golem.setCustomNameVisible(true);
      _golem.spawn();
      try { _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_golem)); } catch (_eTm) {}
    }
    _sb_p.putBoolean("sb_contract_active", true);
    _sb_p.putString("sb_contract_type", "convoy_escort");
    _sb_p.putInt("sb_contract_timer", 180);
    _sb_p.putInt("sb_contract_progress", 0);
    _sb_p.putInt("sb_contract_goal", 100);
    _sb_p.putInt("sb_contract_x", _dx);
    _sb_p.putInt("sb_contract_y", _dy);
    _sb_p.putInt("sb_contract_z", _dz);
    _sb_srv.tell("§6§l[日間合約啟動：前線補給護送] §f重裝護衛車隊已於 (" + _sx + ", " + _sz + ") 出發，目標戰線橋樑端 (" + _dx + ", " + _dz + ")！");
    _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
    return true;
  }

  _sb_replyTarget(_sb_pl || _sb_srv, "§c用法：/bastion contract <status|accept [nest_clearout|convoy_escort|armored_push]|abandon>");
  return false;
}

function _sb_onContractTargetDeath(_sb_srv, _sb_lvl, _sb_p, _sb_ent) {
  if (!_sb_srv || !_sb_p || !_sb_ent || !_sb_ent.tags) return false;
  if (!_sb_ent.tags.contains("sb_contract_target")) return false;
  if (!_sb_p.getBoolean("sb_contract_active")) return true;
  let _ctypeD = String(_sb_p.getString("sb_contract_type") || "");
  if (_ctypeD !== "nest_clearout" && _ctypeD !== "armored_push") return true;
  let _goal = Math.max(1, _sb_p.getInt("sb_contract_goal"));
  let _prog = Math.min(_goal, _sb_p.getInt("sb_contract_progress") + 1);
  _sb_p.putInt("sb_contract_progress", _prog);
  if (_prog >= _goal) {
    if (_ctypeD === "armored_push") {
      _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 260, "裝甲突擊合約完成，重甲敵群已肅清", true);
    } else {
      _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 220, "外圍突變巢穴已全數肅清", false);
    }
  } else {
    _sb_srv.tell("§b[合約進度] §f已消滅 §e" + _prog + " / " + _goal + "§f 名目標。");
  }
  return true;
}

function _sb_tickDayContracts(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_tod, _sb_dayNum) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return;

  let _active = _sb_p.getBoolean("sb_contract_active");
  if (!_active) {
    if (_sb_tod < 12000 && _sb_p.getInt("sb_contract_offered_day") !== _sb_dayNum) {
      _sb_p.putInt("sb_contract_offered_day", _sb_dayNum);
      if (_sb_dayNum >= 2) {
        _sb_srv.tell("§b[日間戰術合約開放] §f白天整備期間可輸入 §e/bastion contract accept nest_clearout§f、§econvoy_escort§f 或 §earmored_push§f 賺取額外補給幣與軍備！");
      }
    }
    return;
  }

  let _ctype = String(_sb_p.getString("sb_contract_type") || "");
  if (_sb_tod >= 12000) {
    _sb_failContract(_sb_srv, _sb_lvl, _sb_p, "夜幕降臨，日間合約「" + _ctype + "」已結束。");
    return;
  }

  let _timer = Math.max(0, _sb_p.getInt("sb_contract_timer") - 2);
  _sb_p.putInt("sb_contract_timer", _timer);
  if (_timer <= 0) {
    _sb_failContract(_sb_srv, _sb_lvl, _sb_p, "合約時限屆滿（「" + _ctype + "」）。");
    return;
  }

  let _tx = _sb_p.getInt("sb_contract_x");
  let _ty = _sb_p.getInt("sb_contract_y");
  let _tz = _sb_p.getInt("sb_contract_z");

  if (_ctype === "nest_clearout" || _ctype === "armored_push") {
    let _goal = Math.max(1, _sb_p.getInt("sb_contract_goal"));
    let _prog = _sb_p.getInt("sb_contract_progress");
    if (_prog >= _goal) {
      if (_ctype === "armored_push") {
        _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 260, "裝甲突擊合約完成，重甲敵群已肅清", true);
      } else {
        _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 220, "外圍突變巢穴已全數肅清", false);
      }
    }
    return;
  }

  if (_ctype === "convoy_escort") {
    let _convoy = null;
    let _entsC = _sb_lvl.getAllEntities();
    let _itC = _entsC.iterator();
    while (_itC.hasNext()) {
      let _eC = _itC.next();
      if (_eC && _eC.isAlive() && _eC.tags && _eC.tags.contains("sb_contract_convoy")) {
        _convoy = _eC;
        break;
      }
    }
    if (!_convoy) {
      _sb_failContract(_sb_srv, _sb_lvl, _sb_p, "護送目標已陣亡，車隊未能抵達前線。");
      return;
    }
    let _dist = Math.hypot(_tx + 0.5 - Number(_convoy.x), _tz + 0.5 - Number(_convoy.z));
    let _pct = Math.max(0, Math.min(100, Math.round((1.0 - Math.min(120.0, _dist) / 120.0) * 100)));
    _sb_p.putInt("sb_contract_progress", _pct);
    try {
      if (_convoy.navigation) {
        _convoy.navigation.moveTo(_tx + 0.5, _ty + 1.0, _tz + 0.5, 1.15);
      }
    } catch (_eNav) {}
    if (_dist <= 18.0 || _pct >= 100) {
      _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 180, "重裝補給車隊已安全通過戰線橋樑");
    }
  }
}
