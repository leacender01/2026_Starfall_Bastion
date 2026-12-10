let _e2e_tick = 0;
let _e2e_joinedOnce = false;
let _e2e_shotIdx = -1;
let _e2e_shotStage = 0;
let _e2e_shotWait = 0;
let _e2e_syncWait = 0;
let _e2e_joinTick = 0;
let _e2e_allShotsDone = false;
let _e2e_deathWait = 0;
let _e2e_prevX = 0;
let _e2e_prevZ = 0;

// Slot-34 automated client test state (T2-J6 downed crawl & T2-H6 Scale 2/3 GUI/HUD bounds)
let _e2e_crawlActive = false;
let _e2e_crawlTicks = 0;
let _e2e_crawlScreenNullAll = true;
let _e2e_crawlPoseMatch = false;

let _e2e_uiBoundsActive = false;
let _e2e_uiBoundsStep = 0;
let _e2e_uiBoundsWait = 0;
let _e2e_uiBoundsMatchTicks = 0;
let _e2e_uiBoundsFailures = [];
let _e2e_uiBoundsHudFailures = [];
let _e2e_uiBoundsChecked = 0;
let _e2e_prevSig34 = 0;

let _E2E_SHOTS = [
  { id: "vqa2_01_base_overhead_panorama", hideGui: true, prep: "vqa2_overhead" },
  { id: "vqa2_02_base_3d_buildings_ground", hideGui: true, prep: "vqa2_buildings_ground", dualAngle: true },
  { id: "vqa2_03_base_1f_interior_clear", hideGui: true, prep: "vqa2_1f_interior", dualAngle: true },
  { id: "vqa2_04_hud_full_open_overlap", hideGui: false, prep: "vqa2_hud_full" },
  { id: "vqa2_05_outpost_upgraded_clean", hideGui: true, prep: "vqa2_outpost_clean", dualAngle: true },
  { id: "vqa2_06_road_continuity_terrain", hideGui: true, prep: "vqa2_road_terrain", dualAngle: true },
  { id: "vqa2_07_turret_pedestal_seat", hideGui: true, prep: "vqa2_turret_seat", dualAngle: true, thirdPerson: true },
  { id: "vqa2_08_friendly_tactical_skins_anim", hideGui: true, prep: "vqa2_squad_skins", dualAngle: true },
  { id: "vqa2_09_downed_crawl_action", hideGui: false, prep: "vqa2_downed_crawl", thirdPerson: true },
  { id: "vqa2_10_gui_bastion_control", hideGui: false, prep: "vqa2_gui_control", screenToken: "StarfallTacticalPhoneScreen" },
  { id: "vqa2_11_gui_outpost_terminal", hideGui: false, prep: "vqa2_gui_outpost", screenToken: "StarfallOutpostTerminalScreen" },
  { id: "vqa2_12_gui_sand_table", hideGui: false, prep: "vqa2_gui_sandtable", screenToken: "StarfallSandTableScreen" },
  { id: "vqa2_13_gui_buy_shop", hideGui: false, prep: "vqa2_gui_buyshop", screenToken: "StarfallBuyShopScreen" },
  { id: "vqa2_14_combat_wave_perimeter", hideGui: true, prep: "vqa2_combat_perimeter", dualAngle: true },
  { id: "vqa2_15_sandtable_phase0_contour", hideGui: false, prep: "vqa2_gui_sandtable_phase0", screenToken: "StarfallSandTableScreen" },
  { id: "vqa2_16_sandtable_phase1_radar", hideGui: false, prep: "vqa2_gui_sandtable_phase1", screenToken: "StarfallSandTableScreen" },
  { id: "vqa2_17_switchback_and_tunnel_portal", hideGui: true, prep: "vqa2_tunnel_portal", dualAngle: true },
  { id: "vqa2_18_overpass_roundabout_bunker", hideGui: true, prep: "vqa2_overpass_roundabout", dualAngle: true },
  { id: "vqa2_19_offshore_sea_base_and_ladders", hideGui: true, prep: "vqa2_sea_base", dualAngle: true },
  { id: "vqa2_20_holo_spur_and_damaged_ghosts", hideGui: true, prep: "vqa2_holo_spur_ghosts", dualAngle: true }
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

function _e2e_setGuiScale(_mc, _scale) {
  try {
    if (_mc && _mc.options && typeof _mc.options.guiScale === "function") {
      _mc.options.guiScale().set(Java.loadClass("java.lang.Integer").valueOf(_scale));
      if (typeof _mc.resizeDisplay === "function") _mc.resizeDisplay();
    }
  } catch (_eGs) {}
}

function _e2e_checkActiveScreenBounds(_mc, _label, _expectedTok) {
  let _errs = [];
  let _win = _mc.getWindow();
  let _sw = Number(_win.getGuiScaledWidth());
  let _sh = Number(_win.getGuiScaledHeight());
  let _scr = _mc.screen;
  if (!_scr) {
    _errs.push(_label + ":no_screen_open");
    return _errs;
  }
  if (_expectedTok && String(_scr).indexOf(_expectedTok) === -1) {
    _errs.push(_label + ":wrong_screen(" + String(_scr) + ")");
  }
  let _boxes = [];
  try {
    let _renderables = _scr.renderables;
    if (_renderables && typeof _renderables.iterator === "function") {
      let _it = _renderables.iterator();
      while (_it.hasNext()) {
        let _w = _it.next();
        if (!_w || typeof _w.getX !== "function") continue;
        if (typeof _w.visible !== "undefined" && !_w.visible) continue;
        let _wx = Number(_w.getX());
        let _wy = Number(_w.getY());
        let _ww = Number(_w.getWidth());
        let _wh = Number(_w.getHeight());
        if (_ww <= 0 || _wh <= 0) continue;
        if (_wx < 0 || _wy < 0 || (_wx + _ww) > _sw || (_wy + _wh) > _sh) {
          _errs.push(_label + ":oob(" + _wx + "," + _wy + "," + _ww + "x" + _wh + " in " + _sw + "x" + _sh + ")");
        }
        _boxes.push({ x: _wx, y: _wy, w: _ww, h: _wh });
      }
    }
  } catch (_eW) {
    _errs.push(_label + ":inspect_err:" + _eW);
  }
  for (let _i = 0; _i < _boxes.length; _i++) {
    for (let _j = _i + 1; _j < _boxes.length; _j++) {
      let _a = _boxes[_i], _b = _boxes[_j];
      let _ix = Math.max(0, Math.min(_a.x + _a.w, _b.x + _b.w) - Math.max(_a.x, _b.x));
      let _iy = Math.max(0, Math.min(_a.y + _a.h, _b.y + _b.h) - Math.max(_a.y, _b.y));
      let _area = _ix * _iy;
      if (_area > 0) {
        _errs.push(_label + ":widget_overlap(" + _ix + "x" + _iy + "@" + _a.x + "," + _a.y + " vs " + _b.x + "," + _b.y + ")");
      }
    }
  }
  try {
    let _ChiralBase = Java.loadClass("com.starfall.bridge.client.StarfallChiralBaseScreen");
    let _chiralAudit = String(_ChiralBase.auditScreenBounds(_scr, _sw, _sh) || "");
    if (_chiralAudit.length > 0) {
      let _parts = _chiralAudit.split(";");
      for (let _pi = 0; _pi < _parts.length; _pi++) {
        if (_parts[_pi]) _errs.push(_label + ":" + _parts[_pi]);
      }
    }
  } catch (_eCa) {
    _errs.push(_label + ":chiral_audit_err:" + _eCa);
  }
  return _errs;
}

function _e2e_checkHudPairwiseBounds(_mc, _scale) {
  let _errs = [];
  try {
    _e2e_setGuiScale(_mc, _scale);
    _mc.setScreen(null);
    _mc.options.hideGui = false;
    let _win = _mc.getWindow();
    let _sw = Number(_win.getGuiScaledWidth());
    let _sh = Number(_win.getGuiScaledHeight());
    let _font = _mc.font;
    let _Hud = Java.loadClass("com.starfall.bridge.client.StarfallHudClient");
    let _Tkr = Java.loadClass("com.starfall.bridge.client.StarfallTickerClient");

    let _boxes = [];
    // 1. Xaero Minimap (top-left, capped by STARFALL_MINIMAP_MAX_BOX = 144)
    _boxes.push({ name: "xaero_minimap", x: 6, y: 6, w: 144, h: 144 });
    // 2. Left Column (Power, Corridor, Onboarding)
    _boxes.push({ name: "left_power", x: 6, y: 166, w: 158, h: 44 });
    _boxes.push({ name: "left_corridor", x: 6, y: 214, w: 158, h: 14 });
    _boxes.push({ name: "left_onboarding", x: 6, y: 232, w: 158, h: 24 });
    // 3. Top-Center BossBar + Ticker + Corridor Alerts
    let _bossCnt = 1;
    let _bbW = 182;
    let _bbX = Math.floor((_sw - _bbW) / 2);
    let _bbH = _bossCnt * 19;
    _boxes.push({ name: "bossbar", x: _bbX, y: 12, w: _bbW, h: _bbH });

    let _tkW = Math.min(340, Math.max(180, Math.floor(_sw / 2)));
    let _tkH = 14;
    let _tkX = Math.floor((_sw - _tkW) / 2);
    let _tkY = Math.min(_sh - 60, 12 + _bossCnt * 19 + 4);
    _boxes.push({ name: "ticker", x: _tkX, y: _tkY, w: _tkW, h: _tkH });

    let _tkrBot = Number(_Tkr.getActiveBottomY(_mc));
    let _alY = Math.max(35, Math.max(_tkrBot, _tkY + _tkH) + 3);
    let _cAlW = Math.min(270, _sw - 24);
    let _cAlX = Math.floor((_sw - _cAlW) / 2);
    _boxes.push({ name: "corridor_convoy_alert", x: _cAlX, y: _alY, w: _cAlW, h: 18 });
    let _aaAlW = Math.min(220, _sw - 24);
    let _aaAlX = Math.floor((_sw - _aaAlW) / 2);
    _boxes.push({ name: "corridor_aa_alert", x: _aaAlX, y: _alY + 21, w: _aaAlW, h: 16 });

    // 4. ImprovedMobs TOPRIGHT (Gui X=6, Gui Y=6)
    let _imW = Math.max(72, _font ? Number(_font.width("Difficulty 250.0")) + 4 : 84);
    _boxes.push({ name: "improvedmobs_topright", x: _sw - 6 - _imW, y: 6, w: _imW, h: 12 });

    // 5. Vanilla Hotbar + ActionBar
    let _actW = Math.min(_sw - 24, 220);
    _boxes.push({ name: "vanilla_actionbar", x: Math.floor((_sw - _actW) / 2), y: _sh - 59, w: _actW, h: 10 });
    _boxes.push({ name: "vanilla_hotbar", x: Math.floor(_sw / 2) - 91, y: _sh - 22, w: 182, h: 22 });

    // 6. Bottom-Center Stack (Carry, DamagedGhost, HoloBuilder; plus DownedBanner check)
    let _carryBot = Number(_Hud.getCarryBannerBottomY(_mc, _sh));
    let _carryY = _carryBot - 18;
    let _carryDesW = Math.max(200, (_font ? Number(_font.width("§6§l[雙手搬運中] §f彈藥箱 §7｜ §a右鍵卡車裝車 §7/ §e潛行右鍵放下")) + 20 : 240));
    let _cB = _Hud.computeBottomCenterBounds(_sw, _carryY, _carryDesW);
    _boxes.push({ name: "carry_banner", x: Number(_cB[0]), y: _carryY, w: Number(_cB[1]), h: 18 });

    // Check active live bottomY chain for DamagedGhost + HoloBuilder (matching StarfallHudClient.java:254-280 stack offsets when carry+damaged+holo are active)
    let _dmgText = "§6[破損 1 處] §e120 §7| §aR 鍵搶修";
    let _desiredDw = Math.min(220, _font ? Number(_font.width(_dmgText)) + 18 : 220);
    let _dmgBot = _carryBot - 22;
    let _dmgY = _dmgBot - 16;
    let _dGB = _Hud.computeBottomCenterBounds(_sw, _dmgY, _desiredDw);
    _boxes.push({ name: "damaged_ghost", x: Number(_dGB[0]), y: _dmgY, w: Number(_dGB[1]), h: 16 });

    let _holoBot = _dmgBot - 20;
    let _l1 = "§b§l[全息工程框 0%] §f一級直牆 (7格) §7| §e120 精煉合金 §7| §a走廊內 42/180m §7| §a朝向 北 §7| §fY偏移 +0";
    let _l2 = "§a[右鍵] §f鋪設工程框   §e[R] §f轉90°   §b[Shift+滾輪] §f高低   §b[Ctrl+滾輪] §f遠近   §d[Tab] §f換藍圖   §7[完工後長按3s回收]";
    let _prelimTopY = _holoBot - ((_sw < 700) ? 28 : 32);
    let _maxAW = Number(_Hud.computeBottomCenterBounds(_sw, _prelimTopY, _sw)[1]);
    let _rawW = _font ? Math.max(Number(_font.width(_l1)), Number(_font.width(_l2))) : 420;
    let _ts = (_sw < 700) ? 0.78 : 1.0;
    if (Math.round(_rawW * _ts) + 20 > _maxAW) _ts = Math.max(0.56, (_maxAW - 20) / Math.max(1, _rawW));
    let _desiredHW = Math.min(_maxAW, Math.round(_rawW * _ts) + 20);
    let _hH = (_ts < 0.90) ? 28 : 32;
    let _hTop = _holoBot - _hH;
    let _hB = _Hud.computeBottomCenterBounds(_sw, _hTop, _desiredHW);
    _boxes.push({ name: "holo_builder", x: Number(_hB[0]), y: _hTop, w: Number(_hB[1]), h: _hH });

    // Also verify DownedBanner when downedActive (simulate its standalone height=24 above Carry)
    let _downBot = _carryBot - 22;
    let _downTop = _downBot - 24;
    let _dDesW = Math.max(220, (_font ? Number(_font.width("§c§l[重傷倒地爬行中] §f剩餘 75s  §7|  WASD 移動尋掩蔽")) + 20 : 250));
    let _dB = _Hud.computeBottomCenterBounds(_sw, _downTop, _dDesW);
    _boxes.push({ name: "downed_banner", x: Number(_dB[0]), y: _downTop, w: Number(_dB[1]), h: 24 });

    for (let _bi = 0; _bi < _boxes.length; _bi++) {
      let _b = _boxes[_bi];
      if (_b.x < 0 || _b.y < 0 || (_b.x + _b.w) > _sw || (_b.y + _b.h) > _sh) {
        _errs.push("hud@s" + _scale + ":oob(" + _b.name + ":" + _b.x + "," + _b.y + "," + _b.w + "x" + _b.h + " in " + _sw + "x" + _sh + ")");
      }
      for (let _bj = _bi + 1; _bj < _boxes.length; _bj++) {
        let _o = _boxes[_bj];
        // Note: downed_banner vs damaged_ghost/holo_builder are mutually exclusive modes unless downedActive shifts damaged_ghost up;
        // still check downed_banner against carry, left column, top stack, actionbar, minimap!
        if ((_b.name === "downed_banner" && (_o.name === "damaged_ghost" || _o.name === "holo_builder")) ||
            (_o.name === "downed_banner" && (_b.name === "damaged_ghost" || _b.name === "holo_builder"))) {
          continue;
        }
        let _ix = Math.max(0, Math.min(_b.x + _b.w, _o.x + _o.w) - Math.max(_b.x, _o.x));
        let _iy = Math.max(0, Math.min(_b.y + _b.h, _o.y + _o.h) - Math.max(_b.y, _o.y));
        if (_ix * _iy > 0) {
          _errs.push("hud@s" + _scale + ":overlap(" + _b.name + " vs " + _o.name + " " + _ix + "x" + _iy + ")");
        }
      }
    }
  } catch (_eHud) {
    _errs.push("hud@s" + _scale + ":err:" + _eHud);
  }
  return _errs;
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
  _e2e_sendCmd(_mc, "e2e_probe vqa2_cleanup_temp leacender");
  try {
    let _HoloOff = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
    _HoloOff.deactivate();
  } catch (_eHo) {}
  try {
    let _CT = Java.loadClass("net.minecraft.client.CameraType");
    _mc.options.setCameraType(_shot.thirdPerson ? _CT.THIRD_PERSON_BACK : _CT.FIRST_PERSON);
  } catch (_eCt) {}

  if (_p === "vqa2_overhead") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_overhead leacender");
  } else if (_p === "vqa2_buildings_ground") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "e2e_probe tp_vqa_cam leacender -42 22 40");
  } else if (_p === "vqa2_1f_interior") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_interior leacender");
  } else if (_p === "vqa2_hud_full") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 500");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_full_hud leacender");
    _e2e_sendCmd(_mc, "item replace entity @s weapon.mainhand with starfall_bastion:repair_hammer");
    _e2e_sendCmd(_mc, "item replace entity @s weapon.offhand with starfall_bastion:tactical_phone");
    try {
      if (_mc.player && _mc.player.inventory) _mc.player.inventory.selected = 0;
      let _Holo = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
      let _WP = Java.loadClass("com.starfall.bridge.StarfallWallPresets");
      let _presets = _WP.getByTier(2);
      if (_presets && _presets.size() > 0) _Holo.activate(_presets.get(0));
    } catch (_eH) {}
  } else if (_p === "vqa2_outpost_clean") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_upgraded_outpost leacender 0 3");
  } else if (_p === "vqa2_road_terrain") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe tp_bridge leacender 8 28 aerial");
  } else if (_p === "vqa2_turret_seat") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_turret_showcase leacender");
  } else if (_p === "vqa2_squad_skins") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_squad_skins leacender");
  } else if (_p === "vqa2_downed_crawl") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_downed_crawl leacender");
  } else if (_p === "vqa2_gui_control") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "effect give @s minecraft:resistance 600 4 true");
    _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 500");
    _e2e_sendCmd(_mc, "e2e_probe open_terminal leacender tactical_phone");
  } else if (_p === "vqa2_gui_outpost") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "e2e_probe open_terminal leacender outpost 0");
  } else if (_p === "vqa2_gui_sandtable") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "e2e_probe open_terminal leacender sand_table");
  } else if (_p === "vqa2_gui_buyshop") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "e2e_probe add_coins leacender 500");
    _e2e_sendCmd(_mc, "bastion shop qm_ammo");
  } else if (_p === "vqa2_combat_perimeter") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe vqa_ensure_lv leacender 5");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_combat_perimeter leacender");
  } else if (_p === "vqa2_gui_sandtable_phase0") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_sandtable_phase leacender 0");
    _e2e_sendCmd(_mc, "e2e_probe open_terminal leacender sand_table");
  } else if (_p === "vqa2_gui_sandtable_phase1") {
    _e2e_sendCmd(_mc, "gamemode survival");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_sandtable_phase leacender 1");
    _e2e_sendCmd(_mc, "e2e_probe open_terminal leacender sand_table");
  } else if (_p === "vqa2_tunnel_portal") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_tunnel_portal leacender");
  } else if (_p === "vqa2_overpass_roundabout") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe set_daytime 6000");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_overpass_roundabout leacender");
  } else if (_p === "vqa2_sea_base") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_sea_base leacender");
  } else if (_p === "vqa2_holo_spur_ghosts") {
    _e2e_sendCmd(_mc, "gamemode spectator");
    _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_holo_spur_ghosts leacender");
  }
  _e2e_sendCmd(_mc, "e2e_probe vqa_sync leacender " + (_e2e_shotIdx + 1));
}

ClientEvents.tick(_ev => {
  try {
    let _MC = Java.loadClass("net.minecraft.client.Minecraft");
    let _mc = _MC.getInstance();
    if (!_mc) return;
    _e2e_tick++;

    // Dismiss blocking disclaimers or DeathScreen automatically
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

    if (_mc.level && _mc.player) {
      if (!_e2e_joinedOnce) {
        _e2e_joinedOnce = true;
        _e2e_joinTick = 0;
        console.info("[E2E_CLI] JOINED_WORLD " + String(_mc.player.scoreboardName));
      }
      _e2e_joinTick++;

      // Slot-34 automated client test signals (T2-J6 & T2-H6)
      let _sig34 = 0;
      try {
        let _it34 = _mc.player.inventory ? _mc.player.inventory.getItem(34) : null;
        if (_it34 && !_it34.isEmpty()) _sig34 = Number(_it34.getCount());
      } catch (_eS34) {}

      if (_sig34 === 1 && _e2e_prevSig34 !== 1 && !_e2e_crawlActive) {
        _e2e_crawlActive = true;
        _e2e_crawlTicks = 0;
        _e2e_crawlScreenNullAll = (_mc.screen == null);
        _e2e_crawlPoseMatch = (String(_mc.player.getPose()).indexOf("SWIMMING") !== -1);
        _mc.options.keyUp.setDown(true);
      }
      if (_e2e_crawlActive) {
        _e2e_crawlTicks++;
        if (_mc.screen != null) _e2e_crawlScreenNullAll = false;
        if (String(_mc.player.getPose()).indexOf("SWIMMING") !== -1) _e2e_crawlPoseMatch = true;
        _mc.options.keyUp.setDown(true);
        if (_e2e_crawlTicks >= 65) {
          _mc.options.keyUp.setDown(false);
          _e2e_crawlActive = false;
          console.info(
            "[E2E_CLI] DOWNED_CRAWL_DONE screenNull=" + _e2e_crawlScreenNullAll +
            " pose=" + String(_mc.player.getPose()) + " sawSwimming=" + _e2e_crawlPoseMatch + " ticks=" + _e2e_crawlTicks
          );
        }
      }

      if (_sig34 === 2 && _e2e_prevSig34 !== 2 && !_e2e_uiBoundsActive) {
        _e2e_uiBoundsActive = true;
        _e2e_uiBoundsStep = -1;
        _e2e_uiBoundsWait = 0;
        _e2e_uiBoundsFailures = [];
        _e2e_uiBoundsHudFailures = [];
        _e2e_uiBoundsChecked = 0;
        _e2e_sendCmd(_mc, "e2e_probe vqa2_setup_full_hud leacender");
        _e2e_sendCmd(_mc, "item replace entity @s weapon.mainhand with starfall_bastion:repair_hammer");
        try {
          let _Holo2 = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
          let _WP2 = Java.loadClass("com.starfall.bridge.StarfallWallPresets");
          let _presets2 = _WP2.getByTier(2);
          if (_presets2 && _presets2.size() > 0) _Holo2.activate(_presets2.get(0));
        } catch (_eH2) {}
      }
      if (_e2e_uiBoundsActive) {
        let _uiScreenDefs = [
          { cmd: "e2e_probe open_terminal leacender command_hub", tok: "StarfallCommandHubScreen" },
          { cmd: "e2e_probe open_terminal leacender sand_table", tok: "StarfallSandTableScreen" },
          { cmd: "e2e_probe open_terminal leacender tp_map", tok: "StarfallTpMapScreen" },
          { cmd: "e2e_probe open_terminal leacender armory", tok: "StarfallArmoryClassScreen" },
          { cmd: "bastion shop qm_ammo", tok: "StarfallBuyShopScreen" },
          { cmd: "e2e_probe open_terminal leacender garage", tok: "StarfallGarageScreen" },
          { cmd: "e2e_probe open_terminal leacender power_grid", tok: "StarfallPowerGridScreen" },
          { cmd: "e2e_probe open_terminal leacender logistics_dock", tok: "StarfallLogisticsDockScreen" },
          { cmd: "e2e_probe open_terminal leacender cybernetics", tok: "StarfallCyberneticsScreen" },
          { cmd: "e2e_probe open_terminal leacender quartermaster", tok: "StarfallQuartermasterScreen" },
          { cmd: "e2e_probe open_terminal leacender barracks", tok: "StarfallBarracksOpsScreen" },
          { cmd: "e2e_probe open_terminal leacender cardinal_defense", tok: "StarfallCardinalDefenseScreen" },
          { cmd: "e2e_probe open_terminal leacender missile_silo", tok: "StarfallMissileSiloScreen" },
          { cmd: "e2e_probe open_terminal leacender orbital_shipyard", tok: "StarfallOrbitalShipyardScreen" },
          { cmd: "e2e_probe open_terminal leacender mffs_shield", tok: "StarfallMffsShieldScreen" },
          { cmd: "e2e_probe open_terminal leacender drone_radar", tok: "StarfallDroneRadarScreen" },
          { cmd: "e2e_probe open_terminal leacender stellar_cannon", tok: "StarfallStellarCannonScreen" },
          { cmd: "e2e_probe open_terminal leacender outer_support", tok: "StarfallOuterSupportPadScreen" },
          { cmd: "e2e_probe open_terminal leacender outpost 0", tok: "StarfallOutpostTerminalScreen" },
          { cmd: "e2e_probe open_terminal leacender mine_dock 0", tok: "StarfallMineOutpostDockScreen" },
          { cmd: "e2e_probe open_terminal leacender turret_ctrl", tok: "StarfallTurretControlScreen" },
          { cmd: "e2e_probe open_terminal leacender tactical_phone", tok: "StarfallTacticalPhoneScreen" },
          { openClient: "com.starfall.bridge.client.StarfallAirdropPickerScreen", tok: "StarfallAirdropPickerScreen" },
          { cmd: "e2e_probe open_terminal leacender radial", tok: "StarfallRadialScreen" },
          { openClient: "com.starfall.bridge.client.StarfallWallPickerScreen", tok: "StarfallWallPickerScreen" },
          { cmd: "e2e_probe open_terminal leacender esc_settings", tok: "StarfallEscSettingsScreen" },
          { cmd: "e2e_probe open_terminal leacender mvp", tok: "StarfallVictoryMvpScreen" }
        ];
        let _uiStages = [];
        for (let _si = 0; _si < _uiScreenDefs.length; _si++) {
          let _d = _uiScreenDefs[_si];
          _uiStages.push({ scale: 2, cmd: _d.cmd, openClient: _d.openClient, tok: _d.tok });
          _uiStages.push({ scale: 3, cmd: _d.cmd, openClient: _d.openClient, tok: _d.tok });
        }
        if (_e2e_uiBoundsStep < 0) {
          _e2e_uiBoundsWait++;
          if (_e2e_uiBoundsWait >= 10) {
            let _h2 = _e2e_checkHudPairwiseBounds(_mc, 2);
            let _h3 = _e2e_checkHudPairwiseBounds(_mc, 3);
            for (let _hi2 = 0; _hi2 < _h2.length; _hi2++) { _e2e_uiBoundsHudFailures.push(_h2[_hi2]); _e2e_uiBoundsFailures.push(_h2[_hi2]); }
            for (let _hi3 = 0; _hi3 < _h3.length; _hi3++) { _e2e_uiBoundsHudFailures.push(_h3[_hi3]); _e2e_uiBoundsFailures.push(_h3[_hi3]); }
            try { Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient").deactivate(); } catch (_eHd) {}
            _e2e_sendCmd(_mc, "e2e_probe vqa2_cleanup_temp leacender");
            _e2e_uiBoundsStep = 0;
            _e2e_uiBoundsWait = 0;
          }
        } else if (_e2e_uiBoundsStep < _uiStages.length) {
          let _st = _uiStages[_e2e_uiBoundsStep];
          if (_e2e_uiBoundsWait === 0) {
            _e2e_uiBoundsMatchTicks = 0;
            _e2e_setGuiScale(_mc, _st.scale);
            _mc.setScreen(null);
            if (_st.openClient) {
              try {
                let _SCls = Java.loadClass(_st.openClient);
                _mc.setScreen(new _SCls());
              } catch (_eOc) {
                _e2e_uiBoundsFailures.push(_st.tok + "@s" + _st.scale + ":open_err:" + _eOc);
              }
            } else {
              _e2e_sendCmd(_mc, _st.cmd);
            }
          }
          _e2e_uiBoundsWait++;
          let _curScr = _mc.screen ? String(_mc.screen) : "";
          if (_curScr.indexOf(_st.tok) !== -1) {
            _e2e_uiBoundsMatchTicks++;
          } else {
            _e2e_uiBoundsMatchTicks = 0;
            if (!_st.openClient && _e2e_uiBoundsWait === 20) {
              _e2e_sendCmd(_mc, _st.cmd);
            }
          }
          if (_e2e_uiBoundsMatchTicks >= 3 || _e2e_uiBoundsWait >= 60) {
            let _errs = _e2e_checkActiveScreenBounds(_mc, _st.tok + "@s" + _st.scale, _st.tok);
            for (let _ei = 0; _ei < _errs.length; _ei++) _e2e_uiBoundsFailures.push(_errs[_ei]);
            _e2e_uiBoundsChecked++;
            _e2e_uiBoundsStep++;
            _e2e_uiBoundsWait = 0;
            _e2e_uiBoundsMatchTicks = 0;
          }
        } else {
          // Verify StarfallTickerClient.getActiveBottomY + safe-zone HUD separation at Scale 2 & Scale 3
          try {
            let _Tkr = Java.loadClass("com.starfall.bridge.client.StarfallTickerClient");
            if (typeof _Tkr.getActiveBottomY !== "function") {
              _e2e_uiBoundsFailures.push("StarfallTickerClient.getActiveBottomY_missing");
            }
          } catch (_eTk) {
            _e2e_uiBoundsFailures.push("StarfallTickerClient_load_err");
          }
          _mc.setScreen(null);
          _e2e_setGuiScale(_mc, 2);
          _e2e_uiBoundsActive = false;
          let _hudOk = (_e2e_uiBoundsHudFailures.length === 0);
          let _uiOk = (_e2e_uiBoundsFailures.length === 0 && _e2e_uiBoundsChecked >= _uiStages.length && _hudOk);
          console.info(
            "[E2E_CLI] UI_BOUNDS_DONE ok=" + _uiOk + " hudOk=" + _hudOk + " checked=" + _e2e_uiBoundsChecked +
            " failures=" + JSON.stringify(_e2e_uiBoundsFailures)
          );
        }
      }
      _e2e_prevSig34 = _sig34;

      if (!_e2e_captureEnabled || _e2e_allShotsDone) return;

      if (_e2e_shotIdx < 0) {
        if (_e2e_joinTick >= 90) {
          _e2e_shotIdx = 0;
          _e2e_shotStage = 0;
          _e2e_shotWait = 0;
          _e2e_syncWait = 0;
        }
        return;
      }

      if (_e2e_shotIdx >= _E2E_SHOTS.length) {
        _e2e_allShotsDone = true;
        _mc.options.hideGui = false;
        _mc.setScreen(null);
        _e2e_sendCmd(_mc, "e2e_probe vqa2_cleanup_temp leacender");
        try {
          let _CTEnd = Java.loadClass("net.minecraft.client.CameraType");
          _mc.options.setCameraType(_CTEnd.FIRST_PERSON);
        } catch (_eCtEnd) {}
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
        if (_shot.prep === "vqa2_hud_full" && _e2e_shotWait === 10) {
          try {
            let _HoloR = Java.loadClass("com.starfall.bridge.client.StarfallHoloBuilderClient");
            let _WPR = Java.loadClass("com.starfall.bridge.StarfallWallPresets");
            let _pr = _WPR.getByTier(2);
            if (_pr && _pr.size() > 0) _HoloR.activate(_pr.get(0));
          } catch (_eHR) {}
        }
        if (_shot.screenToken && (_e2e_shotWait === 14 || _e2e_shotWait === 32)) {
          let _curS = _mc.screen ? String(_mc.screen) : "";
          if (_curS.indexOf(_shot.screenToken) === -1) {
            if (_shot.prep === "vqa2_gui_control") _e2e_sendCmd(_mc, "e2e_probe open_terminal leacender tactical_phone");
            else if (_shot.prep === "vqa2_gui_outpost") _e2e_sendCmd(_mc, "e2e_probe open_terminal leacender outpost 0");
            else if (_shot.prep === "vqa2_gui_sandtable") _e2e_sendCmd(_mc, "e2e_probe open_terminal leacender sand_table");
            else if (_shot.prep === "vqa2_gui_buyshop") _e2e_sendCmd(_mc, "bastion shop qm_ammo");
          }
        }
        let _isTpShot = (
          _shot.prep === "vqa2_overhead" ||
          _shot.prep === "vqa2_buildings_ground" ||
          _shot.prep === "vqa2_1f_interior" ||
          _shot.prep === "vqa2_outpost_clean" ||
          _shot.prep === "vqa2_road_terrain" ||
          _shot.prep === "vqa2_turret_seat" ||
          _shot.prep === "vqa2_squad_skins" ||
          _shot.prep === "vqa2_combat_perimeter" ||
          _shot.prep === "vqa2_overpass_roundabout" ||
          _shot.prep === "vqa2_tunnel_portal"
        );
        let _movedFar = _mc.player ? (Math.hypot(Number(_mc.player.x) - _e2e_prevX, Number(_mc.player.z) - _e2e_prevZ) > 8.0) : false;
        let _ready = _isTpShot ? ((_e2e_shotWait >= 30 && _movedFar) || _e2e_shotWait >= 50) : (_e2e_shotWait >= 24);
        if (_shot.screenToken) {
          let _ms = _mc.screen ? String(_mc.screen) : "";
          if (_ms.indexOf(_shot.screenToken) !== -1 && _e2e_shotWait >= 10) {
            _ready = true;
          } else if (_e2e_shotWait < 80) {
            _ready = false;
          }
        }
        if (_e2e_shotWait >= 16 && !_shot.screenToken) {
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
