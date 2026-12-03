// Starfall Bastion Module: v0.32.0 Systems (Points T, U, W, X)
// Loaded alphabetically after starfall_bastion_core.js (uses shared core helpers & Rhino global scope).
// Design Redline #5: MFFS shields and SecurityCraft smart minefields strictly NEVER damage players or friendly units.

function _sb_buildMffsGateShield(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  _sb_ensureDefaults(_sb_p);
  if (_sb_p.getBoolean("sb_mffs_shield_built")) {
    if (_sb_pl) _sb_pl.tell("§b[MFFS 能量護盾] §f城門能量力場陣列已建成！");
    return false;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _px = _cx + 11;
  let _pz = _cz - 8;

  try {
    _sb_srv.runCommandSilent("forceload add " + (_px - 8) + " " + (_pz - 8) + " " + (_px + 8) + " " + (_pz + 8));
    for (let _dx = -1; _dx <= 2; _dx++) {
      for (let _dz = -2; _dz <= 1; _dz++) {
        _sb_lvl.getBlock(_px + _dx, _cy - 1, _pz + _dz).set("minecraft:polished_deepslate");
        _sb_lvl.getBlock(_px + _dx, _cy, _pz + _dz).set("minecraft:air");
        _sb_lvl.getBlock(_px + _dx, _cy + 1, _pz + _dz).set("minecraft:air");
        _sb_lvl.getBlock(_px + _dx, _cy + 2, _pz + _dz).set("minecraft:air");
      }
    }
    _sb_lvl.getBlock(_px, _cy - 1, _pz).set("minecraft:sea_lantern");
    _sb_safeSetBlock(_sb_lvl, _px, _cy, _pz, "mffs:projector", "minecraft:beacon");
    _sb_safeSetBlock(_sb_lvl, _px + 1, _cy, _pz, "mffs:fortron_capacitor", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _px, _cy, _pz - 1, "mffs:coercion_deriver", "minecraft:copper_block");
  } catch (_eMffsB) {
    console.warn("[StarfallBastion] MFFS shield build error: " + _eMffsB);
  }

  _sb_p.putBoolean("sb_mffs_shield_built", true);
  _sb_p.putInt("sb_mffs_shield_max_hp", 2000);
  _sb_p.putInt("sb_mffs_shield_hp", 2000);
  _sb_p.putInt("sb_mffs_shield_absorbed", 0);

  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _px + " " + _cy + " " + _pz + " 1.2 1.15");
  _sb_srv.runCommandSilent("particle minecraft:soul_fire_flame " + (_px + 0.5) + " " + (_cy + 1.2) + " " + (_pz + 0.5) + " 1.2 0.8 1.2 0.05 24 force");
  _sb_srv.tell("§b§l[MFFS 力場護盾系統上線！] §f已在基地東北陣列 (" + _px + ", " + _cy + ", " + _pz + ") 部署 MFFS 投影機＋電容陣列！有電時護盾將優先吸收 §e2000 HP§f 城門傷害並自動回充！");
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return true;
}

function _sb_absorbGateDamageWithMffs(_sb_srv, _sb_lvl, _sb_p, _sb_spec, _sb_dmg, _sb_tick) {
  let _dmg = Math.max(1, Math.round(Number(_sb_dmg || 1)));
  if (!_sb_srv || !_sb_lvl || !_sb_p) return { remainingDmg: _dmg, absorbed: 0 };
  if (!_sb_p.getBoolean("sb_mffs_shield_built")) return { remainingDmg: _dmg, absorbed: 0 };
  if (_sb_p.getInt("sb_power_lv") < 1 || _sb_p.getInt("sb_power_blackout_until") > _sb_tick) {
    return { remainingDmg: _dmg, absorbed: 0 };
  }
  let _curShield = Math.max(0, _sb_p.getInt("sb_mffs_shield_hp"));
  if (_curShield <= 0) return { remainingDmg: _dmg, absorbed: 0 };

  let _absorbed = Math.min(_curShield, _dmg);
  let _rem = _dmg - _absorbed;
  let _newShield = _curShield - _absorbed;
  _sb_p.putInt("sb_mffs_shield_hp", _newShield);
  _sb_p.putInt("sb_mffs_shield_absorbed", _sb_p.getInt("sb_mffs_shield_absorbed") + _absorbed);

  if (_sb_spec) {
    let _cy = _sb_p.getInt("sb_core_y");
    _sb_srv.runCommandSilent("playsound minecraft:block.amethyst_block.chime hostile @a " + _sb_spec.gx + " " + (_cy + 1) + " " + _sb_spec.gz + " 0.85 1.35");
    _sb_srv.runCommandSilent("particle minecraft:soul_fire_flame " + (_sb_spec.gx + 0.5) + " " + (_cy + 1.5) + " " + (_sb_spec.gz + 0.5) + " 0.8 0.8 0.8 0.04 12");
    _sb_srv.runCommandSilent("particle minecraft:electric_spark " + (_sb_spec.gx + 0.5) + " " + (_cy + 1.5) + " " + (_sb_spec.gz + 0.5) + " 0.8 0.6 0.8 0.06 10");
  }
  if (_newShield <= 0) {
    _sb_srv.tell("§c§l[MFFS 力場過載] §fMFFS 能量護盾已耗盡歸零，城門實體將開始承受傷害（保持供電可逐步回充）！");
  }
  return { remainingDmg: _rem, absorbed: _absorbed };
}

function _sb_loadMinefieldNodes(_sb_p) {
  try {
    let _raw = String(_sb_p.getString("sb_minefield_json") || "[]");
    let _arr = JSON.parse(_raw);
    return Array.isArray(_arr) ? _arr : [];
  } catch (_eMfL) {
    return [];
  }
}

function _sb_saveMinefieldNodes(_sb_p, _nodes) {
  try {
    _sb_p.putString("sb_minefield_json", JSON.stringify(Array.isArray(_nodes) ? _nodes : []));
  } catch (_eMfS) {}
}

function _sb_buildSecurityMinefield(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  _sb_ensureDefaults(_sb_p);
  if (_sb_p.getBoolean("sb_minefield_built")) {
    if (_sb_pl) _sb_pl.tell("§6[SecurityCraft 智慧雷區] §f四門外圍智慧雷區已經完成部署！");
    return false;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wlv = Math.max(2, _sb_p.getInt("sb_wall_lv"));
  let _wallR = _sb_getWallRadius(_wlv);
  let _specs = _sb_getGateSpecs(_cx, _cy, _cz, _wlv);
  let _nodes = [];

  for (let _si = 0; _si < _specs.length; _si++) {
    let _sp = _specs[_si];
    // Mount SecurityCraft perimeter alarm beacon on gate shoulder (never harmful to players)
    try {
      let _ax = _sp.gx + (_sp.axis === "x" ? 2 : 0);
      let _az = _sp.gz + (_sp.axis === "z" ? 2 : 0);
      _sb_safeSetBlock(_sb_lvl, _ax, _cy + 2, _az, "securitycraft:alarm", "minecraft:redstone_lamp");
    } catch (_eAlm) {}

    let _outDx = (_sp.dir === "east") ? 1 : (_sp.dir === "west" ? -1 : 0);
    let _outDz = (_sp.dir === "south") ? 1 : (_sp.dir === "north" ? -1 : 0);
    let _perpOffs = [-3, 0, 3];
    for (let _pi = 0; _pi < _perpOffs.length; _pi++) {
      let _po = _perpOffs[_pi];
      let _mx = _cx + _outDx * (_wallR + 5) + (_sp.axis === "x" ? _po : 0);
      let _mz = _cz + _outDz * (_wallR + 5) + (_sp.axis === "z" ? _po : 0);
      let _my = _sb_findSurfaceY(_sb_lvl, _mx, _mz);
      if (isNaN(_my) || _my < -60) _my = _cy;
      try {
        _sb_safeSetBlock(_sb_lvl, _mx, _my - 1, _mz, "securitycraft:reinforced_iron_block", "minecraft:iron_block");
        _sb_safeSetBlock(_sb_lvl, _mx, _my, _mz, "securitycraft:portable_radar", "minecraft:heavy_weighted_pressure_plate");
        _sb_lvl.getBlock(_mx, _my + 1, _mz).set("minecraft:air");
      } catch (_eRadar) {}
      _nodes.push({ x: _mx, y: _my, z: _mz, dir: _sp.dir, rearmTick: 0 });
    }
  }

  _sb_saveMinefieldNodes(_sb_p, _nodes);
  _sb_p.putBoolean("sb_minefield_built", true);
  _sb_p.putInt("sb_minefield_kills", 0);

  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.place master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.25");
  _sb_srv.tell("§6§l[SecurityCraft 零誤傷智慧雷區部署完成！] §f已於四方城門外 5 格架設 §e" + _nodes.length + " 組敵我識別感應地雷＋警報燈§f，僅鎖定敵對感染者觸發（100% 免疫隊友／衛兵／載具），觸發後自動裝填！");
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return true;
}

function _sb_tickMffsAndMinefield(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _powerOnline = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= _sb_tick);
  let _paused = _sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory");

  // 1. MFFS force-field shield recharge when powered
  if (_sb_p.getBoolean("sb_mffs_shield_built") && _powerOnline && !_paused) {
    let _maxS = Math.max(100, _sb_p.getInt("sb_mffs_shield_max_hp"));
    let _curS = Math.max(0, _sb_p.getInt("sb_mffs_shield_hp"));
    if (_curS < _maxS) {
      let _nextS = Math.min(_maxS, _curS + 100);
      _sb_p.putInt("sb_mffs_shield_hp", _nextS);
    }
  }

  // 2. Hostile-only SecurityCraft smart minefield scan
  if (_sb_p.getBoolean("sb_minefield_built") && !_paused) {
    let _nodes = _sb_loadMinefieldNodes(_sb_p);
    if (_nodes.length === 0) return;
    let _dirty = false;
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _rearmDelay = _powerOnline ? 600 : 1200;

    for (let _i = 0; _i < _nodes.length; _i++) {
      let _nd = _nodes[_i];
      if (!_nd || Number(_nd.rearmTick || 0) > _sb_tick) continue;
      let _hotMineDone = false;
      try {
        let _killsHot = Number(_sb_cls("com.starfall.bridge.StarfallServerHotpaths").triggerMineAt(_sb_lvl, Number(_nd.x), Number(_nd.y), Number(_nd.z), 18.0));
        _hotMineDone = true;
        if (_killsHot < 0) continue;
        if (_killsHot > 0) {
          _sb_p.putInt("sb_minefield_kills", _sb_p.getInt("sb_minefield_kills") + _killsHot);
        }
        _nd.rearmTick = _sb_tick + _rearmDelay;
        _dirty = true;
        _sb_srv.runCommandSilent("playsound minecraft:entity.generic.explode hostile @a " + _nd.x + " " + _nd.y + " " + _nd.z + " 0.9 1.2");
        continue;
      } catch (_eHotMine) {}
      if (_hotMineDone) continue;
      try {
        let _trigBox = new _AABB(_nd.x - 2.3, _nd.y - 1.0, _nd.z - 2.3, _nd.x + 3.3, _nd.y + 3.0, _nd.z + 3.3);
        let _trigEnts = _sb_lvl.getEntitiesWithin(_trigBox);
        let _hasHostile = false;
        for (let _ti = 0; _ti < _trigEnts.size(); _ti++) {
          let _e = _trigEnts.get(_ti);
          if (!_e || !_e.isAlive()) continue;
          let _et = String(_e.type || "");
          if (_et === "minecraft:player" || _et.indexOf("superbwarfare:") === 0 || _sb_isFriendlyDefender(_e)) continue;
          if (_sb_isHostileEnemy(_e)) {
            _hasHostile = true;
            break;
          }
        }
        if (!_hasHostile) continue;

        let _blastBox = new _AABB(_nd.x - 4.0, _nd.y - 1.5, _nd.z - 4.0, _nd.x + 5.0, _nd.y + 4.0, _nd.z + 5.0);
        let _blastEnts = _sb_lvl.getEntitiesWithin(_blastBox);
        let _src = _sb_lvl.damageSources().generic();
        let _killsHere = 0;
        for (let _bi = 0; _bi < _blastEnts.size(); _bi++) {
          let _be = _blastEnts.get(_bi);
          if (!_be || !_be.isAlive()) continue;
          let _bet = String(_be.type || "");
          if (_bet === "minecraft:player" || _bet.indexOf("superbwarfare:") === 0 || _sb_isFriendlyDefender(_be)) continue;
          if (!_sb_isHostileEnemy(_be)) continue;
          try {
            _be.attack(_src, 18.0);
            if (!_be.isAlive() || Number(_be.getHealth()) <= 0) _killsHere++;
          } catch (_eMk) {}
        }
        if (_killsHere > 0) {
          _sb_p.putInt("sb_minefield_kills", _sb_p.getInt("sb_minefield_kills") + _killsHere);
        }
        _nd.rearmTick = _sb_tick + _rearmDelay;
        _dirty = true;
        _sb_srv.runCommandSilent("playsound minecraft:entity.generic.explode hostile @a " + _nd.x + " " + _nd.y + " " + _nd.z + " 0.9 1.2");
        _sb_srv.runCommandSilent("particle minecraft:explosion " + (_nd.x + 0.5) + " " + (_nd.y + 0.8) + " " + (_nd.z + 0.5) + " 0.6 0.4 0.6 0.05 4");
        _sb_srv.runCommandSilent("particle minecraft:flame " + (_nd.x + 0.5) + " " + (_nd.y + 0.5) + " " + (_nd.z + 0.5) + " 1.4 0.5 1.4 0.08 16");
      } catch (_eNodeScan) {}
    }
    if (_dirty) {
      _sb_saveMinefieldNodes(_sb_p, _nodes);
    }
  }
}

function _sb_buildTempadNetwork(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  _sb_ensureDefaults(_sb_p);
  if (_sb_p.getBoolean("sb_tempad_built")) {
    if (_sb_pl) _sb_pl.tell("§b[Tempad 前線傳送網] §f時間門傳送陣列已建成！輸入 §e/bastion tp list§f 查看可傳送節點。");
    return false;
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _tx = _cx - 3;
  let _tz = _cz + 8;

  try {
    _sb_srv.runCommandSilent("forceload add " + (_tx - 8) + " " + (_tz - 8) + " " + (_tx + 8) + " " + (_tz + 8));
    for (let _dx = -1; _dx <= 1; _dx++) {
      for (let _dz = -1; _dz <= 1; _dz++) {
        _sb_lvl.getBlock(_tx + _dx, _cy - 1, _tz + _dz).set((_dx === 0 && _dz === 0) ? "minecraft:sea_lantern" : "minecraft:polished_deepslate");
        _sb_lvl.getBlock(_tx + _dx, _cy, _tz + _dz).set("minecraft:air");
        _sb_lvl.getBlock(_tx + _dx, _cy + 1, _tz + _dz).set("minecraft:air");
      }
    }
    _sb_safeSetBlock(_sb_lvl, _tx, _cy, _tz, "tempad:timedoor_projector", "minecraft:lodestone");
    _sb_safeSetBlock(_sb_lvl, _tx + 1, _cy, _tz, "tempad:workstation", "minecraft:crafting_table");
    _sb_safeSetBlock(_sb_lvl, _tx, _cy, _tz + 1, "tempad:chronomark", "minecraft:end_rod");
  } catch (_eTmpB) {
    console.warn("[StarfallBastion] Tempad build error: " + _eTmpB);
  }

  _sb_p.putBoolean("sb_tempad_built", true);
  _sb_p.putInt("sb_tempad_uses", 0);

  _sb_srv.runCommandSilent("playsound minecraft:block.portal.trigger master @a " + _tx + " " + _cy + " " + _tz + " 1.0 1.2");
  _sb_srv.runCommandSilent("particle minecraft:portal " + (_tx + 0.5) + " " + (_cy + 1.0) + " " + (_tz + 0.5) + " 1.0 1.0 1.0 0.2 30 force");
  _sb_srv.tell("§b§l[Tempad 前線時間門網路啟用！] §f已於基地西南廣場 (" + _tx + ", " + _cy + ", " + _tz + ") 建立時間門信標！全員可使用 §e/bastion tp <core|outpost|miner|list>§f 瞬間調度！緊急回防 §ecore§f 還會額外治療 2 顆心！");
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return true;
}

function _sb_cmdTempadTp(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_mode, _sb_targetArg, _sb_bypassCd) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  _sb_ensureDefaults(_sb_p);
  if (!_sb_p.getBoolean("sb_tempad_built")) {
    _sb_replyTarget(_sb_pl || _sb_srv, "§e[Tempad 前線傳送] §f尚未建設時間門網路！請至司令官 [核心擴建] 購買「Tempad 前線時間門網路」。");
    return false;
  }

  let _mode = String(_sb_mode || "list").trim().toLowerCase();
  let _arg = String(_sb_targetArg || "").trim().toLowerCase();
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");

  let _friendlyOutposts = [];
  try {
    let _allOutposts = _sb_buildWarfrontOutpostList(_sb_p);
    for (let _oi = 0; _oi < _allOutposts.length; _oi++) {
      if (_allOutposts[_oi].owner === "friendly") {
        _friendlyOutposts.push(_allOutposts[_oi]);
      }
    }
  } catch (_eOutL) {}

  let _deployedMiners = [];
  try {
    let _nodesM = _sb_getAllOreNodes(_sb_p);
    for (let _mi = 0; _mi < _nodesM.length; _mi++) {
      let _ndM = _nodesM[_mi];
      if (_sb_p.getInt("sb_rig_lv_" + _ndM.id) > 0) {
        _deployedMiners.push({
          id: String(_ndM.id),
          label: String(_ndM.label || _ndM.id),
          lv: _sb_p.getInt("sb_rig_lv_" + _ndM.id),
          x: _sb_p.getInt("sb_rig_x_" + _ndM.id),
          y: _sb_p.getInt("sb_rig_y_" + _ndM.id),
          z: _sb_p.getInt("sb_rig_z_" + _ndM.id)
        });
      }
    }
  } catch (_eMinL) {}

  if (_mode === "" || _mode === "list" || _mode === "status") {
    let _oNames = [];
    for (let _i = 0; _i < _friendlyOutposts.length; _i++) {
      let _fo = _friendlyOutposts[_i];
      let _dirTag = (typeof _sb_formatDirFromCore === "function")
        ? ("[" + _sb_formatDirFromCore(_sb_p, _fo.x, _fo.z, _fo.lane || "") + "]")
        : "";
      _oNames.push((_i + 1) + ":" + _fo.code + _dirTag);
    }
    let _mNames = [];
    for (let _j = 0; _j < _deployedMiners.length; _j++) {
      _mNames.push(_deployedMiners[_j].id + "(Lv" + _deployedMiners[_j].lv + ")");
    }
    _sb_replyTarget(
      _sb_pl || _sb_srv,
      "§b[Tempad 前線傳送節點] §f累計傳送 §e" + _sb_p.getInt("sb_tempad_uses") + "§f 次 | " +
      "§a/bastion tp core§f (回核心) | " +
      "§a/bastion tp outpost [編號]§f (友軍前哨: " + (_oNames.length > 0 ? _oNames.join(", ") : "無") + ") | " +
      "§a/bastion tp miner [礦點ID]§f (已架礦機: " + (_mNames.length > 0 ? _mNames.join(", ") : "無") + ") | " +
      "§a/bastion tp_panel§f (可點擊傳送面板)"
    );
    return true;
  }

  let _pl = _sb_pl;
  if (!_pl && _sb_srv.players && _sb_srv.players.size() > 0) {
    _pl = _sb_srv.players.get(0);
  }
  if (!_pl) {
    _sb_replyTarget(_sb_srv, "§c[Tempad] 需由線上玩家執行傳送。");
    return false;
  }

  let _tickNow = Number(_sb_srv.tickCount);
  if (_mode !== "core" && _sb_p.getInt("sb_power_blackout_until") > _tickNow) {
    _sb_replyTarget(_pl, "§c[Tempad] 發電廠停電癱瘓中，無法向前線投影時間門！（緊急回防 /bastion tp core 仍可使用）");
    return false;
  }

  if (!_sb_bypassCd && _pl.persistentData) {
    let _lastTp = _pl.persistentData.getInt("sb_tempad_cd_tick");
    if (_lastTp > 0 && (_tickNow - _lastTp) < 200) {
      let _waitSec = Math.max(1, Math.ceil((200 - (_tickNow - _lastTp)) / 20));
      _sb_replyTarget(_pl, "§e[Tempad 冷卻中] §f時間門充能需再等待 §e" + _waitSec + " 秒§f。");
      return false;
    }
  }

  let _destX = _cx + 0.5;
  let _destY = _cy + 1.0;
  let _destZ = _cz + 0.5;
  let _destLabel = "堡壘核心 (" + _cx + ", " + _cy + ", " + _cz + ")";

  if (_mode === "core") {
    try {
      let _curH = Number(_pl.getHealth());
      let _maxH = Number(_pl.getMaxHealth());
      _pl.setHealth(Math.min(_maxH, _curH + 4.0));
      _sb_srv.runCommandSilent("effect clear " + String(_pl.scoreboardName) + " minecraft:slowness");
      _sb_srv.runCommandSilent("effect clear " + String(_pl.scoreboardName) + " minecraft:blindness");
    } catch (_eHealC) {}
  } else if (_mode === "outpost") {
    if (_friendlyOutposts.length === 0) {
      _sb_replyTarget(_pl, "§c[Tempad] 目前沒有友方控制的前哨站可供傳送！");
      return false;
    }
    let _pickO = _friendlyOutposts[_friendlyOutposts.length - 1];
    if (_arg !== "") {
      let _numIdx = parseInt(_arg, 10);
      if (!isNaN(_numIdx) && _numIdx >= 1 && _numIdx <= _friendlyOutposts.length) {
        _pickO = _friendlyOutposts[_numIdx - 1];
      } else {
        for (let _oi2 = 0; _oi2 < _friendlyOutposts.length; _oi2++) {
          let _candO = _friendlyOutposts[_oi2];
          if (String(_candO.id).toLowerCase() === _arg || String(_candO.code).toLowerCase().indexOf(_arg) >= 0) {
            _pickO = _candO;
            break;
          }
        }
      }
    }
    let _oy = _sb_findSurfaceY(_sb_lvl, _pickO.x, _pickO.z);
    if (isNaN(_oy) || _oy < -60) _oy = _cy;
    _destX = _pickO.x + 0.5;
    _destY = _oy + 1.2;
    _destZ = _pickO.z + 0.5;
    _destLabel = _pickO.name + " (" + _pickO.x + ", " + _oy + ", " + _pickO.z + ")";
  } else if (_mode === "miner") {
    if (_deployedMiners.length === 0) {
      _sb_replyTarget(_pl, "§c[Tempad] 尚未呼叫任何露天鑽礦機！");
      return false;
    }
    let _pickM = _deployedMiners[0];
    if (_arg !== "") {
      for (let _mi2 = 0; _mi2 < _deployedMiners.length; _mi2++) {
        if (_deployedMiners[_mi2].id.toLowerCase() === _arg) {
          _pickM = _deployedMiners[_mi2];
          break;
        }
      }
    }
    _destX = _pickM.x + 0.5;
    _destY = _pickM.y + 1.5;
    _destZ = _pickM.z + 2.5;
    _destLabel = "礦點 " + _pickM.id + " (" + _pickM.x + ", " + _pickM.y + ", " + _pickM.z + ")";
  } else {
    _sb_replyTarget(_pl, "§c用法：/bastion tp <list|core|outpost [編號]|miner [礦點ID]>");
    return false;
  }

  let _fromX = Number(_pl.x);
  let _fromY = Number(_pl.y);
  let _fromZ = Number(_pl.z);
  _sb_srv.runCommandSilent("particle minecraft:portal " + _fromX.toFixed(1) + " " + (_fromY + 1.0).toFixed(1) + " " + _fromZ.toFixed(1) + " 0.6 0.9 0.6 0.2 25");
  try {
    _pl.teleportTo(_sb_lvl, _destX, _destY, _destZ, Number(_pl.yaw || 0), Number(_pl.pitch || 0));
  } catch (_eTp1) {
    try {
      _pl.teleportTo(_destX, _destY, _destZ);
    } catch (_eTp2) {
      _sb_srv.runCommandSilent("tp " + String(_pl.scoreboardName) + " " + _destX.toFixed(2) + " " + _destY.toFixed(2) + " " + _destZ.toFixed(2));
    }
  }
  if (_pl.persistentData) {
    _pl.persistentData.putInt("sb_tempad_cd_tick", _tickNow);
  }
  _sb_p.putInt("sb_tempad_uses", _sb_p.getInt("sb_tempad_uses") + 1);
  _sb_srv.runCommandSilent("playsound minecraft:entity.enderman.teleport player @a " + _destX.toFixed(1) + " " + _destY.toFixed(1) + " " + _destZ.toFixed(1) + " 1.0 1.1");
  _sb_srv.runCommandSilent("particle minecraft:portal " + _destX.toFixed(1) + " " + (_destY + 0.5).toFixed(1) + " " + _destZ.toFixed(1) + " 0.6 0.9 0.6 0.2 30");
  _sb_replyTarget(_pl, "§b[Tempad 時間門躍遷] §f已傳送至 §e" + _destLabel + "§f！");
  return true;
}

function _sb_tickHelipadService(_sb_srv, _sb_lvl, _sb_p, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  if (_sb_p.getBoolean("sb_paused") || _sb_p.getBoolean("sb_empty_paused") || _sb_p.getBoolean("sb_victory")) return 0;
  if (_sb_p.getInt("sb_wall_lv") < 4 && !_sb_p.getBoolean("sb_vehicle_unlocked")) return 0;
  if (_sb_p.getInt("sb_power_lv") < 1 || _sb_p.getInt("sb_power_blackout_until") > _sb_tick) return 0;

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  // Exact center of _sb_buildHelipad13x13 (_dx 8..20, _dz 29..41)
  let _hx = _cx + 14;
  let _hz = _cz + 35;
  try {
    let _HPhp = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
    let _hpRes = _HPhp.tickHelipadService(_sb_lvl, _hx, _cy, _hz, Number(_sb_tick));
    if (_hpRes && _hpRes.length >= 2) {
      let _reps = Number(_hpRes[0]);
      if (_reps > 0) {
        _sb_p.putInt("sb_helipad_repairs", _sb_p.getInt("sb_helipad_repairs") + _reps);
      }
      return _reps;
    }
  } catch (_eJavaHp) {}
  let _actions = 0;

  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _padBox = new _AABB(_hx - 9, _cy - 2, _hz - 9, _hx + 9, _cy + 10, _hz + 9);
    let _ents = _sb_lvl.getEntitiesWithin(_padBox);
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (!_e || !_e.isAlive()) continue;
      let _et = String(_e.type || "");
      if (_et.indexOf("superbwarfare:") === 0 && typeof _e.getMaxHealth === "function") {
        let _didSvc = false;
        try {
          let _curH = Number(_e.getHealth());
          let _maxH = Number(_e.getMaxHealth());
          if (_maxH > 0 && _curH > 0 && _curH < _maxH) {
            let _step = Math.max(5.0, _maxH * 0.15);
            if (typeof _e.heal === "function") _e.heal(_step);
            else _e.setHealth(Math.min(_maxH, _curH + _step));
            if (typeof _e.setRepairCoolDown === "function") _e.setRepairCoolDown(0);
            _didSvc = true;
          }
        } catch (_eVehHp) {}
        try {
          if (typeof _e.hasEnergyStorage === "function" && _e.hasEnergyStorage() && typeof _e.getEnergy === "function" && typeof _e.getMaxEnergy === "function") {
            let _curE = Number(_e.getEnergy());
            let _maxE = Number(_e.getMaxEnergy());
            if (_maxE > 0 && _curE < _maxE) {
              _e.setEnergy(_maxE);
              _didSvc = true;
            }
          }
        } catch (_eVehEn) {}
        if (_didSvc) {
          _actions++;
          _sb_p.putInt("sb_helipad_repairs", _sb_p.getInt("sb_helipad_repairs") + 1);
          _sb_srv.runCommandSilent("particle minecraft:happy_villager " + Number(_e.x).toFixed(1) + " " + (Number(_e.y) + 1.2).toFixed(1) + " " + Number(_e.z).toFixed(1) + " 1.0 0.6 1.0 0.05 12");
          _sb_srv.runCommandSilent("particle minecraft:electric_spark " + Number(_e.x).toFixed(1) + " " + (Number(_e.y) + 1.2).toFixed(1) + " " + Number(_e.z).toFixed(1) + " 1.0 0.6 1.0 0.05 8");
          _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use block @a " + Number(_e.x).toFixed(1) + " " + Number(_e.y).toFixed(1) + " " + Number(_e.z).toFixed(1) + " 0.45 1.5");
        }
      } else if (_et === "minecraft:player") {
        try {
          let _lastRearm = (_e.persistentData) ? _e.persistentData.getInt("sb_helipad_rearm_tick") : 0;
          if (_lastRearm === 0 || (_sb_tick - _lastRearm) >= 200) {
            let _VA = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
            let _cur9 = Number(_VA.getAmmo(_e, "tacz:9mm"));
            if (_cur9 < 192) {
              _VA.addAmmo(_e, "tacz:9mm", 16);
              _VA.syncPlayer(_e);
              if (_e.persistentData) _e.persistentData.putInt("sb_helipad_rearm_tick", _sb_tick);
              _e.tell("§a[停機坪整補] §f自動補給 §e+16 發 9mm 虛擬彈藥§f！");
            }
          }
        } catch (_ePlRearm) {}
      }
    }
  } catch (_eHPad) {}
  return _actions;
}

let _SB_RESEARCH_SPECS = {
  miner_yield: {
    sbKey: "sb_res_miner_double",
    upgradeKey: "res_miner_yield",
    costParts: 2,
    title: "礦機雙倍產量協議",
    desc: "全域所有露天鑽礦機每次採集產量 ×2"
  },
  turret_overclock: {
    sbKey: "sb_res_turret_overclock",
    upgradeKey: "res_turret_overclock",
    costParts: 2,
    title: "砲塔超頻演算",
    desc: "基地自動化砲塔傷害 +35% 且每次額外齊射 +1 目標"
  },
  guard_augments: {
    sbKey: "sb_res_guard_augments",
    upgradeKey: "res_guard_augments",
    costParts: 2,
    title: "衛隊神經強化",
    desc: "所有友軍衛兵／基地守衛常駐抗性 I + 迅捷 I"
  }
};

function _sb_cmdResearch(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_key, _sb_skipConsume) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  _sb_ensureDefaults(_sb_p);
  let _rk = String(_sb_key || "list").trim().toLowerCase();
  if (_rk === "res_miner_yield") _rk = "miner_yield";
  if (_rk === "res_turret_overclock") _rk = "turret_overclock";
  if (_rk === "res_guard_augments") _rk = "guard_augments";

  if (_rk === "" || _rk === "list" || _rk === "status") {
    let _parts = 0;
    let _chips = 0;
    if (_sb_pl) {
      let _pStack = Item.of("celestech:rocket_part", 1);
      let _cStack = Item.of("celestech:telemetry_chip_1", 1);
      _parts = _sb_countMatchingItem(_sb_pl, _pStack);
      _chips = _sb_countMatchingItem(_sb_pl, _cStack);
    }
    let _lines = [];
    let _ids = ["miner_yield", "turret_overclock", "guard_augments"];
    for (let _i = 0; _i < _ids.length; _i++) {
      let _id = _ids[_i];
      let _sp = _SB_RESEARCH_SPECS[_id];
      let _done = _sb_p.getBoolean(_sp.sbKey);
      _lines.push((_done ? "§a[已解鎖]" : "§e[需2火箭組件]") + " §f" + _id + " (" + _sp.title + ")");
    }
    _sb_replyTarget(
      _sb_pl || _sb_srv,
      "§b[CelesTech 軌道全域研發] §f持有火箭組件=§e" + _parts + "§f / 遙測晶片=§e" + _chips + "§f\n" +
      _lines.join(" §7| ") + "\n§7用法：/bastion research <miner_yield|turret_overclock|guard_augments>"
    );
    return true;
  }

  let _spec = _SB_RESEARCH_SPECS[_rk];
  if (!_spec) {
    _sb_replyTarget(_sb_pl || _sb_srv, "§c用法：/bastion research <list|miner_yield|turret_overclock|guard_augments>");
    return false;
  }
  if (_sb_p.getBoolean(_spec.sbKey)) {
    _sb_replyTarget(_sb_pl || _sb_srv, "§a[CelesTech 研發] §f「" + _spec.title + "」已經完成解鎖！");
    return false;
  }

  if (!_sb_skipConsume) {
    if (!_sb_pl) {
      _sb_replyTarget(_sb_srv, "§c[CelesTech 研發] 需由線上玩家支付火箭組件解鎖。");
      return false;
    }
    let _partStack = Item.of("celestech:rocket_part", 1);
    let _chipStack = Item.of("celestech:telemetry_chip_1", 1);
    let _need = _spec.costParts;
    if (_sb_countMatchingItem(_sb_pl, _partStack) >= _need) {
      _sb_consumeMatchingItem(_sb_pl, _partStack, _need);
    } else if (_sb_countMatchingItem(_sb_pl, _chipStack) >= _need) {
      _sb_consumeMatchingItem(_sb_pl, _chipStack, _need);
    } else {
      _sb_replyTarget(_sb_pl, "§e[材料不足] §f解鎖「" + _spec.title + "」需 §bcelestech:rocket_part ×" + _need + "§f 或 §btelemetry_chip_1 ×" + _need + "§f（請先用太空船塢輸出礦產取得組件）！");
      return false;
    }
  }

  _sb_p.putBoolean(_spec.sbKey, true);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  _sb_srv.runCommandSilent("playsound minecraft:ui.toast.challenge_complete master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.2");
  _sb_srv.tell("§b§l[CelesTech 全域研發突破！] §f已解鎖 §e「" + _spec.title + "」§f — " + _spec.desc + "！（防具商高階神經護目鏡同步折價優惠！）");
  _sb_pushTelemetryAll(_sb_srv, _sb_lvl, _sb_p);
  return true;
}
