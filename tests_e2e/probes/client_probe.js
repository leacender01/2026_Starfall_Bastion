let _e2e_tick = 0;
let _e2e_connectTriggered = false;
let _e2e_joinedOnce = false;
let _e2e_shotIdx = -1;
let _e2e_shotStage = 0;
let _e2e_shotWait = 0;
let _e2e_syncWait = 0;
let _e2e_joinTick = 0;
let _e2e_allShotsDone = false;
let _e2e_deathWait = 0;
let _e2e_finishWait = 0;
let _e2e_reconnectWait = 0;
let _e2e_prevX = 0;
let _e2e_prevZ = 0;

let _E2E_SHOTS = [
  // Cat 1: Base Upgrade Stages (Lv2 & Lv5)
  { id: "c1_lv2_bunker_true", hideGui: true, prep: "cat1_lv2", dualAngle: true },
  { id: "c1_lv5_overview_false", hideGui: false, prep: "cat1_lv5_hud" },
  // Cat 2: Gate & Wall Durability / HoloBuilder Preview
  { id: "c2_gate_wall_true", hideGui: true, prep: "cat2_gate_wall", dualAngle: true },
  { id: "c2_gate_hologram_false", hideGui: false, prep: "cat2_holo" },
  { id: "c2_damaged_ghost_false", hideGui: false, prep: "cat2_damaged_ghost" },
  // Cat 3: 5-Tier Miners & Warfront Outposts
  { id: "c3_miners_outposts_true", hideGui: true, prep: "cat3_miners", dualAngle: true },
  { id: "c3_outpost_capture_bar_false", hideGui: false, prep: "cat3_outpost_bar", dualAngle: true },
  // Cat 4: Warfront Bridges & Terrain/Cliff Junctions
  { id: "c4_bridge_cliff_npc_true", hideGui: true, prep: "cat4_cliff_npc", dualAngle: true },
  { id: "c4_bridge_warfront_false", hideGui: false, prep: "cat4_hud" },
  // Cat 5: HUD / Tactical Phone / Radial / Ammo Merchant UI
  { id: "c5_phone_item_inhand_true", hideGui: false, prep: "cat5_phone" },
  { id: "c5_hud_coin_marquee_false", hideGui: false, prep: "cat5_hud_marquee" },
  { id: "c5_radial_wheel_false", hideGui: false, prep: "cat5_radial" },
  { id: "c5_ammo_merchant_false", hideGui: false, prep: "cat5_merchant" },
  // Cat 6: Vehicles, Combat & Citadel Bossbar
  { id: "c6_vehicles_combat_true", hideGui: true, prep: "cat6_vehicles_combat", dualAngle: true },
  { id: "c6_citadel_bossbar_false", hideGui: false, prep: "cat6_citadel_hud", dualAngle: true }
];

function _e2e_sendCmd(_mc, _cmd) {
  if (_mc && _mc.player && _mc.player.connection) {
    _mc.player.connection.sendCommand(_cmd);
  }
}

function _e2e_clearChat(_mc) {
  try {
    if (_mc.gui) {
      if (typeof _mc.gui.getChat === "function" && _mc.gui.getChat()) {
        _mc.gui.getChat().clearMessages(true);
      } else if (_mc.gui.chat) {
        _mc.gui.chat.clearMessages(true);
      }
    }
  } catch (_eChat) {}
}

function _e2e_grabShot(_mc, _shotId) {
  _e2e_clearChat(_mc);
  let _Screenshot = Java.loadClass("net.minecraft.client.Screenshot");
  let _fname = _shotId + ".png";
  _Screenshot.grab(_mc.gameDirectory, _fname, _mc.getMainRenderTarget(), _msg => {});
  console.info("[E2E_CLI] SHOT_CAPTURED " + _fname);
}

function _e2e_prepareShot(_mc, _shot) {
  let _p = _shot.prep;
  if (_mc.player) {
    _e2e_prevX = Number(_mc.player.x);
    _e2e_prevZ = Number(_mc.player.z);
  }
  _mc.options.hideGui = Boolean(_shot.hideGui);
  _mc.setScreen(null);
  _e2e_clearChat(_mc);
  _e2e_sendCmd(_mc, "title @s clear");
  try {
    let _CT = Java.loadClass("net.minecraft.client.CameraType");
    _mc.options.setCameraType(_CT.FIRST_PERSON);
  } catch (_eCt) {}

  if (_p === "cat1_lv2") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 2");
    _e2e_sendCmd(_mc, "e2e_probe tp_vqa_cam leacender -12 24 22 145 38");
  } else if (_p === "cat1_lv5_hud") {
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 500");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 1 46 180 5");
  } else if (_p === "cat2_gate_wall") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 5000");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 68 10 14 -90 25");
    _e2e_sendCmd(_mc, "e2e_probe wall_preset leacender lv1_straight_7 8 0");
    _e2e_sendCmd(_mc, "e2e_probe wall_preset leacender lv2_gate_7 8 8");
    _e2e_sendCmd(_mc, "e2e_probe tp_vqa_cam leacender 0 13 -64 0 24");
  } else if (_p === "cat2_holo") {
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "bastion gate_test north 120");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 3 -64 0 18");
    _e2e_sendCmd(_mc, "item replace entity @s weapon.mainhand with minecraft:echo_shard[minecraft:custom_model_data=1801,minecraft:custom_data={sb_communicator:1b}]");
    try {
      if (_mc.player && _mc.player.inventory) _mc.player.inventory.selected = 0;
      let _Holo = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
      let _WP = Java.loadClass("com.starfall.bridge.StarfallWallPresets");
      let _presets = _WP.getByTier(2);
      if (_presets && _presets.size() > 0) {
        _Holo.activate(_presets.get(0));
      }
    } catch (_eH) {}
  } else if (_p === "cat2_damaged_ghost") {
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    try {
      let _HoloDg = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
      _HoloDg.deactivate();
    } catch (_eHd) {}
    _e2e_sendCmd(_mc, "bastion start");
    _e2e_sendCmd(_mc, "title @s clear");
    _e2e_sendCmd(_mc, "e2e_probe setup_damaged_ghost leacender");
  } else if (_p === "cat3_miners") {
    _e2e_sendCmd(_mc, "bastion repair confirm");
    _e2e_sendCmd(_mc, "gamemode spectator");
    try {
      let _Holo2 = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
      _Holo2.deactivate();
    } catch (_eH2) {}
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe miner_call leacender R1_N true");
    _e2e_sendCmd(_mc, "e2e_probe tp_miner leacender R1_N");
  } else if (_p === "cat3_outpost_bar") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect give @s minecraft:invisibility 30 0 true");
    _e2e_sendCmd(_mc, "effect give @s minecraft:slow_falling 8 0 true");
    _e2e_sendCmd(_mc, "e2e_probe tp_outpost leacender 4 2 8 180 14");
  } else if (_p === "cat4_cliff_npc") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "effect clear @s minecraft:invisibility");
    _e2e_sendCmd(_mc, "e2e_probe tp_bridge leacender 8 28 aerial");
  } else if (_p === "cat4_hud") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect give @s minecraft:invisibility 30 0 true");
    _e2e_sendCmd(_mc, "e2e_probe tp_bridge leacender 3 14 deck");
  } else if (_p === "cat5_phone") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect clear @s minecraft:invisibility");
    _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 1 8 180 5");
    _e2e_sendCmd(_mc, "item replace entity @s weapon.mainhand with minecraft:echo_shard[minecraft:custom_model_data=1801,minecraft:custom_data={sb_communicator:1b}]");
    try { if (_mc.player && _mc.player.inventory) _mc.player.inventory.selected = 0; } catch (_eInv) {}
  } else if (_p === "cat5_hud_marquee") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect clear @s minecraft:invisibility");
    if (_e2e_shotIdx === 0) {
      _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 500");
      _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 1 8 180 5");
    }
    _e2e_sendCmd(_mc, "bastion status");
  } else if (_p === "cat5_radial") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect clear @s minecraft:invisibility");
    if (_e2e_shotIdx === 0) {
      _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 500");
      _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 1 8 180 5");
    }
    try {
      let _Rad = Java.loadClass("com.starfall.bridge.client.StarfallRadialScreen");
      let _TM = Java.loadClass("com.starfall.bridge.client.StarfallRadialScreen$TriggerMode");
      let _scr = new _Rad(_TM.HOLD_R);
      try {
        let _f = _Rad.__javaObject__.getDeclaredField("executed");
        _f.setAccessible(true);
        _f.setBoolean(_scr, true);
      } catch (_eRef) {}
      _mc.setScreen(_scr);
    } catch (_eR) {}
  } else if (_p === "cat5_merchant") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect clear @s minecraft:invisibility");
    if (_e2e_shotIdx === 0) {
      _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 500");
      _e2e_sendCmd(_mc, "e2e_probe tp_rel leacender 0 1 8 180 5");
    }
    _e2e_sendCmd(_mc, "bastion shop qm_ammo");
  } else if (_p === "cat6_vehicles_combat") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "e2e_probe upgrade leacender vehicle");
    _e2e_sendCmd(_mc, "e2e_probe setup_vehicle_showcase leacender");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 14500");
    _e2e_sendCmd(_mc, "bastion triwave");
    _e2e_sendCmd(_mc, "e2e_probe tp_vqa_cam leacender 24 8 46 135 26");
  } else if (_p === "cat6_citadel_hud") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "effect give @s minecraft:invisibility 60 0 true");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe tp_citadel leacender 0 12 -26 0 18");
  }
  _e2e_sendCmd(_mc, "e2e_probe vqa_sync leacender " + (_e2e_shotIdx + 1));
}

ClientEvents.tick(_ev => {
  try {
    let _MC = Java.loadClass("net.minecraft.client.Minecraft");
    let _mc = _MC.getInstance();
    if (!_mc) return;
    _e2e_tick++;

    // Dismiss blocking disclaimers (Xaero / EC2) or DeathScreen automatically (after 25t so server party-wipe tick runs)
    if (_mc.screen != null) {
      let _cls = String(_mc.screen);
      if (_cls.indexOf("DisclaimerScreen") !== -1 || _cls.indexOf("EC2AnnouncementScreen") !== -1) {
        _mc.setScreen(null);
      } else if ((_cls.indexOf("DeathScreen") !== -1 && _mc.player) || (_mc.player && (!_mc.player.isAlive() || _mc.player.isDeadOrDying()))) {
        _e2e_deathWait++;
        if (_e2e_deathWait >= 25) {
          _e2e_deathWait = 0;
          _mc.player.respawn();
          _mc.setScreen(null);
        }
      } else {
        _e2e_deathWait = 0;
      }
    } else if (_mc.player && (!_mc.player.isAlive() || _mc.player.isDeadOrDying())) {
      _e2e_deathWait++;
      if (_e2e_deathWait >= 25) {
        _e2e_deathWait = 0;
        _mc.player.respawn();
        _mc.setScreen(null);
      }
    } else {
      _e2e_deathWait = 0;
    }

    // Fallback direct connect from TitleScreen/JoinMultiplayer, OR auto-reconnect from DisconnectedScreen
    if (!_mc.level && _mc.screen != null) {
      let _sCls = String(_mc.screen);
      if (!_e2e_connectTriggered && _e2e_tick > 80 && (_sCls.indexOf("TitleScreen") !== -1 || _sCls.indexOf("JoinMultiplayerScreen") !== -1)) {
        _e2e_connectTriggered = true;
        console.info("[E2E_CLI] Auto-connecting to " + _e2e_targetAddr);
        let _ConnectScreen = Java.loadClass("net.minecraft.client.gui.screens.ConnectScreen");
        let _ServerAddress = Java.loadClass("net.minecraft.client.multiplayer.resolver.ServerAddress");
        let _ServerData = Java.loadClass("net.minecraft.client.multiplayer.ServerData");
        let _ServerType = Java.loadClass("net.minecraft.client.multiplayer.ServerData$Type");
        let _addr = _ServerAddress.parseString(_e2e_targetAddr);
        let _sdata = new _ServerData("StarfallE2E", _e2e_targetAddr, _ServerType.OTHER);
        _ConnectScreen.startConnecting(_mc.screen, _mc, _addr, _sdata, false, null);
      } else if ((_e2e_joinedOnce || _e2e_connectTriggered || _e2e_tick > 80) && _sCls.indexOf("DisconnectedScreen") !== -1) {
        _e2e_reconnectWait++;
        if (_e2e_reconnectWait >= 120) {
          _e2e_reconnectWait = 0;
          console.info("[E2E_CLI] Reconnecting from DisconnectedScreen to " + _e2e_targetAddr);
          let _ConnectScreen2 = Java.loadClass("net.minecraft.client.gui.screens.ConnectScreen");
          let _ServerAddress2 = Java.loadClass("net.minecraft.client.multiplayer.resolver.ServerAddress");
          let _ServerData2 = Java.loadClass("net.minecraft.client.multiplayer.ServerData");
          let _ServerType2 = Java.loadClass("net.minecraft.client.multiplayer.ServerData$Type");
          let _addr2 = _ServerAddress2.parseString(_e2e_targetAddr);
          let _sdata2 = new _ServerData2("StarfallE2E", _e2e_targetAddr, _ServerType2.OTHER);
          _ConnectScreen2.startConnecting(_mc.screen, _mc, _addr2, _sdata2, false, null);
        }
      } else {
        _e2e_reconnectWait = 0;
      }
    } else {
      _e2e_reconnectWait = 0;
    }

    if (_mc.level && _mc.player) {
      if (!_e2e_joinedOnce) {
        _e2e_joinedOnce = true;
        _e2e_joinTick = 0;
        console.info("[E2E_CLI] JOINED_WORLD " + String(_mc.player.scoreboardName));
      }
      _e2e_joinTick++;
      if (!_e2e_captureEnabled || _e2e_allShotsDone) return;

      if (_e2e_shotIdx < 0) {
        // Wait 90 ticks (~4.5s) AFTER world join so visual_qa.py op + initial chunks/HUD finish
        if (_e2e_joinTick >= 90) {
          _e2e_shotIdx = 0;
          _e2e_shotStage = 0;
          _e2e_shotWait = 0;
          _e2e_syncWait = 0;
        }
        return;
      }

      if (_e2e_shotIdx >= _E2E_SHOTS.length) {
        if (typeof _E2E_SHOT_FILTER !== "undefined") {
          _e2e_allShotsDone = true;
          _mc.options.hideGui = false;
          _mc.setScreen(null);
          try {
            let _HoloEndF = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
            _HoloEndF.deactivate();
          } catch (_eHef) {}
          console.info("[E2E_CLI] ALL_SHOTS_COMPLETE " + _E2E_SHOTS.length);
          return;
        }
        _e2e_finishWait++;
        if (_e2e_finishWait === 1) {
          _mc.options.hideGui = false;
          _e2e_sendCmd(_mc, "bastion contract accept nest_clearout");
          try {
            let _PhoneScr = Java.loadClass("com.starfall.bridge.client.StarfallBastionControlScreen");
            _mc.setScreen(new _PhoneScr());
          } catch (_ePh) {}
        }
        if (_e2e_finishWait === 22) {
          _e2e_grabShot(_mc, "bonus_phone_v2");
        }
        if (_e2e_finishWait === 26) {
          try {
            let _HoloTab = Java.loadClass("com.crist.celestech.cliente.guia.HolotabletaScreen");
            _mc.setScreen(new _HoloTab());
          } catch (_eCt) {}
        }
        if (_e2e_finishWait === 46) {
          _e2e_grabShot(_mc, "bonus_celestech_os");
        }
        if (_e2e_finishWait < 60) return;
        _e2e_allShotsDone = true;
        _mc.options.hideGui = false;
        _mc.setScreen(null);
        try {
          let _HoloEnd = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
          _HoloEnd.deactivate();
        } catch (_eHe) {}
        console.info("[E2E_CLI] ALL_SHOTS_COMPLETE " + _E2E_SHOTS.length);
        return;
      }

      let _shot = _E2E_SHOTS[_e2e_shotIdx];
      if (_e2e_shotStage === 0) {
        _e2e_prepareShot(_mc, _shot);
        _e2e_shotStage = 1;
        _e2e_shotWait = 0;
        _e2e_syncWait = 0;
      } else if (_e2e_shotStage === 1) {
        let _synced = false;
        try {
          let _st35 = (_mc.player && _mc.player.inventory) ? _mc.player.inventory.getItem(35) : null;
          _synced = Boolean(_st35 && !_st35.isEmpty() && Number(_st35.getCount()) === (_e2e_shotIdx + 1));
        } catch (_eSy) {}
        if (!_synced && _e2e_syncWait < 900) {
          _e2e_syncWait++;
          if (_e2e_syncWait === 300 || _e2e_syncWait === 600) {
            _e2e_sendCmd(_mc, "e2e_probe vqa_sync leacender " + (_e2e_shotIdx + 1));
          }
          return;
        }
        _e2e_shotWait++;
        if (_shot.prep === "cat5_radial" && _e2e_shotWait === 14) {
          _e2e_prepareShot(_mc, _shot);
        }
        if (_shot.prep === "cat5_merchant" && (_e2e_shotWait === 12 || _e2e_shotWait === 30)) {
          let _curS = _mc.screen ? String(_mc.screen) : "";
          if (_curS.indexOf("StarfallBuyShopScreen") === -1) {
            _e2e_sendCmd(_mc, "bastion shop qm_ammo");
          }
        }
        if (_shot.prep === "cat2_holo" && _e2e_shotWait === 10) {
          try {
            let _HoloR = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
            let _WPR = Java.loadClass("com.starfall.bridge.StarfallWallPresets");
            let _pr = _WPR.getByTier(2);
            if (_pr && _pr.size() > 0) _HoloR.activate(_pr.get(0));
          } catch (_eHR) {}
        }
        let _isTpShot = (_shot.prep === "cat3_miners" || _shot.prep === "cat3_outpost_bar" || _shot.prep === "cat4_cliff_npc" || _shot.prep === "cat4_hud" || _shot.prep === "cat6_vehicles_combat" || _shot.prep === "cat6_citadel_hud");
        let _movedFar = _mc.player ? (Math.hypot(Number(_mc.player.x) - _e2e_prevX, Number(_mc.player.z) - _e2e_prevZ) > 8.0) : false;
        let _ready = _isTpShot ? ((_e2e_shotWait >= 30 && _movedFar) || _e2e_shotWait >= 50) : (_e2e_shotWait >= 20);
        if (_shot.prep === "cat5_merchant") {
          let _ms = _mc.screen ? String(_mc.screen) : "";
          if (_ms.indexOf("StarfallBuyShopScreen") !== -1 && _e2e_shotWait >= 8) {
            _ready = true;
          } else if (_e2e_shotWait < 80) {
            _ready = false;
          }
        }
        if (_e2e_shotWait >= 16 && _shot.prep !== "cat5_merchant") {
          _e2e_clearChat(_mc);
        }
        if (_ready) {
          let _scrName = _mc.screen ? String(_mc.screen) : "null";
          console.info("[E2E_CLI] SHOT_SCREEN " + _shot.id + " syncWait=" + _e2e_syncWait + " scr=" + _scrName);
          _e2e_grabShot(_mc, _shot.id);
          if (_shot.dualAngle && _mc.screen == null) {
            _e2e_sendCmd(_mc, "e2e_probe vqa_backup_elevate leacender");
            _e2e_shotStage = 2;
            _e2e_shotWait = 0;
          } else {
            _e2e_shotIdx++;
            _e2e_shotStage = 0;
            _e2e_shotWait = 0;
            _e2e_syncWait = 0;
          }
        }
      } else if (_e2e_shotStage === 2) {
        _e2e_shotWait++;
        if (_e2e_shotWait >= 6) {
          _e2e_clearChat(_mc);
        }
        if (_e2e_shotWait >= 10) {
          _e2e_grabShot(_mc, _shot.id + "__alt");
          _e2e_shotIdx++;
          _e2e_shotStage = 0;
          _e2e_shotWait = 0;
          _e2e_syncWait = 0;
        }
      }
    }
  } catch (_err) {
    console.warn("[E2E_CLI] Probe tick error: " + _err);
  }
});
