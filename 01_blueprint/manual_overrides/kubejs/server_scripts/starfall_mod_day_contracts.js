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
      let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
      let _pl = _sb_srv.players.get(0);
      _VE.addBalance(_pl, _sb_coins);
      _VE.sendHudSync(_pl);
      _pl.give(Item.of("starfall_bastion:refined_alloy_ingot", 4));
      _pl.give(Item.of("celestech:telemetry_chip_1", 2));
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
  _sb_srv.tell("§a§l[動態戰線事件完成！] §f" + _sb_desc + "，獎勵 §e" + _sb_coins + " 信用幣＋精煉合金×4＋科技遙測晶片×2§f！（累計完成 " + _sb_p.getInt("sb_contract_completed") + " 次）");
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
}

function _sb_failContract(_sb_srv, _sb_lvl, _sb_p, _sb_reason) {
  _sb_p.putBoolean("sb_contract_active", false);
  _sb_p.putString("sb_contract_type", "");
  _sb_p.putInt("sb_contract_timer", 0);
  _sb_p.putInt("sb_contract_progress", 0);
  _sb_p.putInt("sb_contract_goal", 0);
  _sb_cleanupContractEntities(_sb_lvl);
  // Zero failure penalty: clean quiet wind-down
  _sb_srv.tell("§7[動態戰線事件結束（無懲罰）] §f" + _sb_reason);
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
        "§b[動態戰線事件] §f目前無進行中事件（累計完成 §a" + _sb_p.getInt("sb_contract_completed") +
        "§f 次・失敗零懲罰）。可使用 §e/bastion contract accept convoy_intercept§f（裝甲攔截）、§eblackbox_rescue§f（黑盒子救援）或 §eradar_jammer§f（摧毀干擾塔）！"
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
    let _reqKind = String(_sb_kind || "convoy_intercept").trim().toLowerCase();
    if (_reqKind === "armored_push") _reqKind = "convoy_intercept";
    if (_reqKind === "nest_clearout") _reqKind = "radar_jammer";
    if (_reqKind === "convoy_escort") _reqKind = "blackbox_rescue";
    if (_reqKind !== "convoy_intercept" && _reqKind !== "blackbox_rescue" && _reqKind !== "radar_jammer") {
      _reqKind = "convoy_intercept";
    }
    _sb_cleanupContractEntities(_sb_lvl);

    let _cx = _sb_p.getInt("sb_core_x");
    let _cz = _sb_p.getInt("sb_core_z");

    if (_reqKind === "convoy_intercept") {
      let _ax = _cx + 115;
      let _az = _cz + 85;
      _sb_srv.runCommandSilent("forceload add " + (_ax - 32) + " " + (_az - 32) + " " + (_ax + 32) + " " + (_az + 32));
      let _ay = _sb_findNaturalSurfaceY(_sb_lvl, _ax, _az, -999);
      let _spawnedA = 0;
      let _rolesA = ["sb_role_rifleman", "sb_role_heavy", "sb_role_at", "sb_role_rifleman", "sb_role_marksman", "sb_role_breacher"];
      for (let _ai = 0; _ai < 6; _ai++) {
        let _amx = _ax + ((_ai % 3) - 1) * 3;
        let _amz = _az + Math.floor(_ai / 3) * 3;
        let _amy = _sb_findNaturalSurfaceY(_sb_lvl, _amx, _amz, -999);
        let _amob = _sb_lvl.createEntity((_ai % 3 === 0) ? "minecraft:vindicator" : "minecraft:pillager");
        if (_amob) {
          _amob.setPosition(_amx + 0.5, _amy + 1.0, _amz + 0.5);
          _amob.addTag("sb_contract_target");
          _amob.addTag("sb_lane_enemy");
          _amob.addTag("sb_tactical_ai");
          _amob.addTag("sb_enemy_humanoid");
          _amob.addTag(_rolesA[_ai % _rolesA.length]);
          _amob.setCustomName(Component.literal("§6[裝甲攔截] 敵軍護衛分隊"));
          _amob.setCustomNameVisible(true);
          _amob.spawn();
          try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_amob); } catch (_eTlA) {}
          _spawnedA++;
        }
      }
      _sb_p.putBoolean("sb_contract_active", true);
      _sb_p.putString("sb_contract_type", "convoy_intercept");
      _sb_p.putInt("sb_contract_timer", 220);
      _sb_p.putInt("sb_contract_progress", 0);
      _sb_p.putInt("sb_contract_goal", Math.max(1, _spawnedA));
      _sb_p.putInt("sb_contract_x", _ax);
      _sb_p.putInt("sb_contract_y", _ay);
      _sb_p.putInt("sb_contract_z", _az);
      _sb_srv.tell("§6§l[動態事件：攔截敵軍裝甲運輸隊] §f座標 (" + _ax + ", " + _ay + ", " + _az + ") 發現 " + _spawnedA + " 名敵軍機械化護衛隊！殲滅即可奪取科技核心與裝甲補給（放棄/超時無懲罰）！");
      _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
      return true;
    }

    if (_reqKind === "radar_jammer") {
      let _nx = _cx + 125;
      let _nz = _cz - 54;
      _sb_srv.runCommandSilent("forceload add " + (_nx - 32) + " " + (_nz - 32) + " " + (_nx + 32) + " " + (_nz + 32));
      let _ny = _sb_findNaturalSurfaceY(_sb_lvl, _nx, _nz, -999);
      try {
        _sb_lvl.getBlock(_nx, _ny, _nz).set("minecraft:crying_obsidian");
        _sb_lvl.getBlock(_nx, _ny + 1, _nz).set("minecraft:redstone_block");
      } catch (_eJamBlk) {}
      let _spawned = 0;
      let _rolesR = ["sb_role_heavy", "sb_role_rifleman", "sb_role_marksman", "sb_role_at", "sb_role_breacher"];
      for (let _i = 0; _i < 5; _i++) {
        let _mx = _nx + ((_i % 3) - 1) * 3;
        let _mz = _nz + Math.floor(_i / 3) * 3;
        let _my = _sb_findNaturalSurfaceY(_sb_lvl, _mx, _mz, -999);
        let _mob = _sb_lvl.createEntity((_i % 3 === 0) ? "minecraft:vindicator" : "minecraft:pillager");
        if (_mob) {
          _mob.setPosition(_mx + 0.5, _my + 1.0, _mz + 0.5);
          _mob.addTag("sb_contract_target");
          _mob.addTag("sb_lane_enemy");
          _mob.addTag("sb_tactical_ai");
          _mob.addTag("sb_enemy_humanoid");
          _mob.addTag(_rolesR[_i % _rolesR.length]);
          _mob.setCustomName(Component.literal("§c[干擾塔守衛] 敵軍電子戰小隊"));
          _mob.setCustomNameVisible(true);
          _mob.spawn();
          try { _sb_cls("com.starfall.bridge.StarfallCombatBridge").ensureTacticalLoadout(_mob); } catch (_eTlR) {}
          _spawned++;
        }
      }
      _sb_p.putBoolean("sb_contract_active", true);
      _sb_p.putString("sb_contract_type", "radar_jammer");
      _sb_p.putInt("sb_contract_timer", 210);
      _sb_p.putInt("sb_contract_progress", 0);
      _sb_p.putInt("sb_contract_goal", Math.max(1, _spawned));
      _sb_p.putInt("sb_contract_x", _nx);
      _sb_p.putInt("sb_contract_y", _ny);
      _sb_p.putInt("sb_contract_z", _nz);
      _sb_srv.tell("§6§l[動態事件：摧毀敵軍干擾雷達塔] §f外圍 (" + _nx + ", " + _ny + ", " + _nz + ") 豎起高功率干擾塔並駐守 " + _spawned + " 名敵兵，肅清守衛即可解除干擾並獲科技晶片！");
      _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
      return true;
    }

    // blackbox_rescue
    let _bx = _cx + 135;
    let _bz = _cz + 110;
    let _by = _sb_findNaturalSurfaceY(_sb_lvl, _bx, _bz, -999);
    _sb_srv.runCommandSilent("forceload add " + (_bx - 32) + " " + (_bz - 32) + " " + (_bx + 32) + " " + (_bz + 32));
    try {
      _sb_lvl.getBlock(_bx, _by, _bz).set("minecraft:beacon");
    } catch (_eBbBlk) {}
    _sb_p.putBoolean("sb_contract_active", true);
    _sb_p.putString("sb_contract_type", "blackbox_rescue");
    _sb_p.putInt("sb_contract_timer", 200);
    _sb_p.putInt("sb_contract_progress", 0);
    _sb_p.putInt("sb_contract_goal", 100);
    _sb_p.putInt("sb_contract_x", _bx);
    _sb_p.putInt("sb_contract_y", _by);
    _sb_p.putInt("sb_contract_z", _bz);
    _sb_srv.tell("§6§l[動態事件：墜毀直升機黑盒子救援] §f墜機點 (" + _bx + ", " + _by + ", " + _bz + ") 發出遇險訊號！接近殘骸 8m 內完成黑盒子讀取（失敗無懲罰）！");
    _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
    return true;
  }

  _sb_replyTarget(_sb_pl || _sb_srv, "§c用法：/bastion contract <status|accept [convoy_intercept|blackbox_rescue|radar_jammer]|abandon>");
  return false;
}

function _sb_onContractTargetDeath(_sb_srv, _sb_lvl, _sb_p, _sb_ent) {
  if (!_sb_srv || !_sb_p || !_sb_ent || !_sb_ent.tags) return false;
  if (!_sb_ent.tags.contains("sb_contract_target")) return false;
  if (!_sb_p.getBoolean("sb_contract_active")) return true;
  let _ctypeD = String(_sb_p.getString("sb_contract_type") || "");
  if (_ctypeD !== "convoy_intercept" && _ctypeD !== "radar_jammer" && _ctypeD !== "nest_clearout" && _ctypeD !== "armored_push") return true;
  let _goal = Math.max(1, _sb_p.getInt("sb_contract_goal"));
  let _prog = Math.min(_goal, _sb_p.getInt("sb_contract_progress") + 1);
  _sb_p.putInt("sb_contract_progress", _prog);
  if (_prog >= _goal) {
    if (_ctypeD === "convoy_intercept" || _ctypeD === "armored_push") {
      _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 260, "敵軍裝甲車隊已攔截殲滅", true);
    } else {
      _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 230, "敵方雷達干擾塔已爆破瓦解", false);
    }
  } else {
    _sb_srv.tell("§b[戰線事件進度] §f已消滅 §e" + _prog + " / " + _goal + "§f 名敵軍單位。");
  }
  return true;
}

function _sb_tickDayContracts(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_tod, _sb_dayNum) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_afk_paused") || _sb_p.getBoolean("sb_victory")) return;

  let _active = _sb_p.getBoolean("sb_contract_active");
  if (!_active) {
    if (_sb_tod < 12000 && _sb_p.getInt("sb_contract_offered_day") !== _sb_dayNum) {
      _sb_p.putInt("sb_contract_offered_day", _sb_dayNum);
      if (_sb_dayNum >= 2) {
        _sb_srv.tell("§b[動態戰線事件開放] §f整備期間可使用 §e/bastion contract accept convoy_intercept§f、§eblackbox_rescue§f 或 §eradar_jammer§f 獲取精煉合金與科技晶片（不接取或超時零懲罰）！");
      }
    }
    return;
  }

  let _ctype = String(_sb_p.getString("sb_contract_type") || "");
  if (_sb_tod >= 12000) {
    _sb_failContract(_sb_srv, _sb_lvl, _sb_p, "夜幕降臨，動態事件「" + _ctype + "」自動撤收。");
    return;
  }

  let _timer = Math.max(0, _sb_p.getInt("sb_contract_timer") - 2);
  _sb_p.putInt("sb_contract_timer", _timer);
  if (_timer <= 0) {
    _sb_failContract(_sb_srv, _sb_lvl, _sb_p, "動態事件「" + _ctype + "」行動窗口結束。");
    return;
  }

  let _tx = _sb_p.getInt("sb_contract_x");
  let _ty = _sb_p.getInt("sb_contract_y");
  let _tz = _sb_p.getInt("sb_contract_z");

  if (_ctype === "convoy_intercept" || _ctype === "radar_jammer" || _ctype === "nest_clearout" || _ctype === "armored_push") {
    let _goal = Math.max(1, _sb_p.getInt("sb_contract_goal"));
    let _prog = _sb_p.getInt("sb_contract_progress");
    if (_prog >= _goal) {
      if (_ctype === "convoy_intercept" || _ctype === "armored_push") {
        _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 260, "敵軍裝甲車隊已攔截殲滅", true);
      } else {
        _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 230, "敵方雷達干擾塔已爆破瓦解", false);
      }
    }
    return;
  }

  if (_ctype === "blackbox_rescue" || _ctype === "convoy_escort") {
    let _nearPlayer = false;
    if (_sb_srv.players) {
      for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
        let _pl = _sb_srv.players.get(_pi);
        if (_pl && _pl.isAlive() && !_pl.isSpectator()) {
          if (Math.hypot(Number(_pl.x) - (_tx + 0.5), Number(_pl.z) - (_tz + 0.5)) <= 10.0) {
            _nearPlayer = true;
            break;
          }
        }
      }
    }
    if (_nearPlayer) {
      let _pct = Math.min(100, _sb_p.getInt("sb_contract_progress") + 20);
      _sb_p.putInt("sb_contract_progress", _pct);
      _sb_srv.runCommandSilent("particle minecraft:flame " + (_tx + 0.5) + " " + (_ty + 1.5) + " " + (_tz + 0.5) + " 0.4 0.8 0.4 0.02 6 force");
      if (_pct >= 100) {
        try { _sb_lvl.getBlock(_tx, _ty, _tz).set("minecraft:air"); } catch (_eClrBb) {}
        _sb_grantContractReward(_sb_srv, _sb_lvl, _sb_p, 240, "墜毀直升機黑盒子已成功解密回收", true);
      }
    }
  }
}
