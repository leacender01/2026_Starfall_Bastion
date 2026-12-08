// Sync Starfall Bastion multi-origin waypoints (Citadel, POIs, Ore Rings 1-3) onto Xaero's Minimap & World Map
var _SB_CW_CLS = {};
function _sb_cwCls(_n) {
  if (!_SB_CW_CLS[_n]) {
    _SB_CW_CLS[_n] = Java.loadClass(_n);
  }
  return _SB_CW_CLS[_n];
}

let _sb_cwState = {};
let _sb_cwKnownIds = {};
let _sb_cwPendingPurge = false;
let _sb_cwHasWorldSync = false;
let _sb_cwDirty = false;
let _sb_cwTick = 0;
let _sb_cwLastPrefVer = -1;

let _SB_CW_ALLOWED_ORIGINS = {
  "base": true,
  "warfront": true,
  "ore_inner": true,
  "citadel": true,
  "pois": true,
  "ore_r1": true,
  "ore_r2": true,
  "ore_r3": true
};

function _sb_cwReadInt(_tag, _key, _defVal) {
  try {
    if (_tag && typeof _tag.getInt === "function" && typeof _tag.contains === "function" && _tag.contains(_key)) {
      return Number(_tag.getInt(_key));
    }
    if (_tag && _tag[_key] !== undefined && _tag[_key] !== null) {
      return Number(_tag[_key]);
    }
  } catch (_e) {}
  return _defVal;
}

function _sb_cwReadBool(_tag, _key, _defVal) {
  try {
    if (_tag && typeof _tag.getBoolean === "function" && typeof _tag.contains === "function" && _tag.contains(_key)) {
      return Boolean(_tag.getBoolean(_key));
    }
    if (_tag && _tag[_key] !== undefined && _tag[_key] !== null) {
      return Boolean(_tag[_key]);
    }
  } catch (_e) {}
  return _defVal;
}

function _sb_cwReadStr(_tag, _key, _defVal) {
  try {
    if (_tag && typeof _tag.getString === "function" && typeof _tag.contains === "function" && _tag.contains(_key)) {
      let _s = String(_tag.getString(_key));
      return _s.length > 0 ? _s : _defVal;
    }
    if (_tag && _tag[_key] !== undefined && _tag[_key] !== null) {
      let _s2 = String(_tag[_key]);
      return _s2.length > 0 ? _s2 : _defVal;
    }
  } catch (_e) {}
  return _defVal;
}

function _sb_cwResolveColor(_WaypointColor, _colorName) {
  try {
    if (_colorName) {
      return _WaypointColor.valueOf(String(_colorName).toUpperCase());
    }
  } catch (_e) {}
  return _WaypointColor.WHITE;
}

function _sb_cwResolveVisibility(_WaypointVisibilityType, _visName) {
  try {
    if (_visName) {
      return _WaypointVisibilityType.valueOf(String(_visName).toUpperCase());
    }
  } catch (_e) {}
  return _WaypointVisibilityType.LOCAL;
}

function _sb_findOverworldContainer(_wm) {
  try {
    let _curWorld = _wm.getCurrentWorld();
    let _dimId = _curWorld ? _curWorld.getDimId() : null;
    if (_dimId && String(_dimId.location()) === "minecraft:overworld") {
      return _curWorld.getContainer();
    }
  } catch (_eCur) {}
  try {
    let _root = _wm.getAutoRootContainer();
    if (_root != null) {
      let _it = _root.getSubContainers().iterator();
      while (_it.hasNext()) {
        let _sc = _it.next();
        if (_sc == null) continue;
        let _eqDim = "";
        let _lastNode = "";
        try { _eqDim = String(_sc.getEquivalentDimId()); } catch (_eD) {}
        try { _lastNode = String(_sc.getLastNode()); } catch (_eN) {}
        if (_eqDim === "minecraft:overworld" || _lastNode === "dim%0") {
          return _sc;
        }
      }
    }
  } catch (_eRoot) {}
  return null;
}

function _sb_cwUpsertEntry(_raw) {
  if (!_raw) return;
  let _origin = _sb_cwReadStr(_raw, "origin", "");
  let _id = _sb_cwReadStr(_raw, "id", "");
  if (!_SB_CW_ALLOWED_ORIGINS[_origin] || !_id) return;

  if (!_sb_cwState[_origin]) {
    _sb_cwState[_origin] = {};
  }
  _sb_cwState[_origin][_id] = {
    origin: _origin,
    id: _id,
    x: Math.round(_sb_cwReadInt(_raw, "x", 0)),
    y: Math.round(_sb_cwReadInt(_raw, "y", 64)),
    z: Math.round(_sb_cwReadInt(_raw, "z", 0)),
    name: _sb_cwReadStr(_raw, "name", _id),
    symbol: _sb_cwReadStr(_raw, "symbol", "*").substring(0, 2),
    color: _sb_cwReadStr(_raw, "color", "WHITE"),
    vis: _sb_cwReadStr(_raw, "vis", "LOCAL"),
    active: _sb_cwReadBool(_raw, "active", true),
    tpCmd: _sb_cwReadStr(_raw, "tpCmd", "")
  };
}

function _sb_applyWorldWaypoints() {
  let _originKeys = Object.keys(_sb_cwState);
  if (_originKeys.length === 0 && !_sb_cwPendingPurge) return false;
  try {
    let _Minecraft = _sb_cwCls("net.minecraft.client.Minecraft");
    let _mc = _Minecraft.getInstance();
    if (!_mc || !_mc.level || !_mc.player) return false;

    let _BuiltInHudModules = _sb_cwCls("xaero.hud.minimap.BuiltInHudModules");
    let _session = _BuiltInHudModules.MINIMAP.getCurrentSession();
    if (!_session) return false;

    let _wm = _session.getWorldManager();
    if (!_wm) return false;

    let _owContainer = _sb_findOverworldContainer(_wm);
    if (!_owContainer) return false;

    let _tpManager = _owContainer.getThirdPartyWaypointManager();
    if (!_tpManager) return false;

    let _ResourceLocation = _sb_cwCls("net.minecraft.resources.ResourceLocation");
    let _Waypoint = _sb_cwCls("xaero.common.minimap.waypoints.Waypoint");
    let _WaypointColor = _sb_cwCls("xaero.hud.minimap.waypoint.WaypointColor");
    let _WaypointPurpose = _sb_cwCls("xaero.hud.minimap.waypoint.WaypointPurpose");
    let _WaypointVisibilityType = _sb_cwCls("xaero.common.minimap.waypoints.WaypointVisibilityType");

    let _showBase = true, _showFriendly = true, _showEnemy = true, _showOres = true, _showPois = true, _showDeath = false, _maxRange = 600;
    try {
      let _Prefs = _sb_cwCls("com.starfall.bridge.client.StarfallWaypointPrefs");
      if (_Prefs) {
        _showBase = Boolean(_Prefs.isShowBaseCitadel());
        _showFriendly = Boolean(_Prefs.isShowFriendlyOutposts());
        _showEnemy = Boolean(_Prefs.isShowEnemyOutposts());
        _showOres = Boolean(_Prefs.isShowOreNodes());
        _showPois = Boolean(_Prefs.isShowPois());
        _showDeath = Boolean(_Prefs.isShowDeathPoints());
        _maxRange = Number(_Prefs.getMaxRangeBlocks());
      }
    } catch (_ePrf) {}

    let _px = Number(_mc.player.x);
    let _pz = Number(_mc.player.z);
    let _changed = false;

    // Suppress/purge Xaero death waypoints whenever showDeath is false
    if (!_showDeath) {
      try {
        let _curW = _wm.getCurrentWorld();
        if (_curW) {
          let _wpSet = _curW.getCurrentWaypointSet();
          if (_wpSet && typeof _wpSet.getList === "function") {
            let _wList = _wpSet.getList();
            for (let _wi = _wList.size() - 1; _wi >= 0; _wi--) {
              let _itemW = _wList.get(_wi);
              if (_itemW && typeof _itemW.getPurpose === "function") {
                let _purp = _itemW.getPurpose();
                if (_purp && typeof _purp.isDeath === "function" && _purp.isDeath()) {
                  _wList.remove(_wi);
                  _changed = true;
                }
              }
            }
          }
        }
      } catch (_eDeathW) {}
    }

    let _allOrigins = Object.keys(_SB_CW_ALLOWED_ORIGINS);
    for (let _oi = 0; _oi < _allOrigins.length; _oi++) {
      let _origin = _allOrigins[_oi];
      let _entries = _sb_cwState[_origin] || {};
      let _originLoc = _ResourceLocation.fromNamespaceAndPath("starfall_bastion", _origin);
      let _tpWps = _tpManager.get(_originLoc);
      if (!_tpWps) continue;

      if (_sb_cwPendingPurge) {
        try {
          if (typeof _tpWps.clear === "function") {
            _tpWps.clear();
            _changed = true;
          }
        } catch (_eClrTp) {}
        if (_sb_cwKnownIds[_origin]) {
          let _oldIds = Object.keys(_sb_cwKnownIds[_origin]);
          for (let _oki = 0; _oki < _oldIds.length; _oki++) {
            let _oldId = _oldIds[_oki];
            if (!_entries[_oldId] && _tpWps.get(_oldId) != null) {
              _tpWps.remove(_oldId);
              _changed = true;
            }
          }
        }
      }

      if (!_sb_cwKnownIds[_origin]) _sb_cwKnownIds[_origin] = {};
      let _ids = Object.keys(_entries);
      for (let _ii = 0; _ii < _ids.length; _ii++) {
        let _id = _ids[_ii];
        _sb_cwKnownIds[_origin][_id] = true;
        let _entry = _entries[_id];
        if (!_entry) continue;

        let _catOk = true;
        if (_origin === "base" || _origin === "citadel") _catOk = _showBase;
        else if (_origin === "warfront") _catOk = (String(_entry.color || "").toUpperCase() === "GREEN") ? _showFriendly : _showEnemy;
        else if (_origin.indexOf("ore_") === 0) _catOk = _showOres;
        else if (_origin === "pois") _catOk = _showPois;

        let _rangeOk = (_maxRange <= 0 || _origin === "base") ? true : (Math.hypot(_entry.x - _px, _entry.z - _pz) <= _maxRange);
        let _wantShow = Boolean(_entry.active && _catOk && _rangeOk);

        let _cur = _tpWps.get(_id);
        if (_wantShow) {
          let _targetColor = _sb_cwResolveColor(_WaypointColor, _entry.color);
          let _targetVis = _sb_cwResolveVisibility(_WaypointVisibilityType, _entry.vis);

          if (
            _cur != null &&
            Number(_cur.getX()) === _entry.x &&
            Number(_cur.getY()) === _entry.y &&
            Number(_cur.getZ()) === _entry.z &&
            String(_cur.getName()) === _entry.name &&
            String(_cur.getSymbol()) === _entry.symbol &&
            _cur.getWaypointColor() === _targetColor &&
            _cur.getVisibility() === _targetVis &&
            !_cur.isDisabled()
          ) {
            continue;
          }

          let _wp = new _Waypoint(
            _entry.x,
            _entry.y,
            _entry.z,
            _entry.name,
            _entry.symbol,
            _targetColor,
            _WaypointPurpose.NORMAL,
            false,
            true
          );
          _wp.setVisibility(_targetVis);
          _tpWps.add(_id, _wp);
          _changed = true;
        } else {
          if (_cur != null) {
            _tpWps.remove(_id);
            _changed = true;
          }
        }
      }
    }
    if (_sb_cwPendingPurge) {
      _sb_cwKnownIds = {};
      for (let _ki2 = 0; _ki2 < _allOrigins.length; _ki2++) {
        let _ok2 = _allOrigins[_ki2];
        let _ent2 = _sb_cwState[_ok2];
        if (_ent2) {
          _sb_cwKnownIds[_ok2] = {};
          let _id2s = Object.keys(_ent2);
          for (let _ii2 = 0; _ii2 < _id2s.length; _ii2++) _sb_cwKnownIds[_ok2][_id2s[_ii2]] = true;
        }
      }
      _sb_cwPendingPurge = false;
    }

    if (_changed) {
      try {
        let _SupportMods = _sb_cwCls("xaero.map.mods.SupportMods");
        if (_SupportMods && _SupportMods.xaeroMinimap != null) {
          _SupportMods.xaeroMinimap.requestWaypointsRefresh();
        }
      } catch (_wmErr) {}
    }

    return true;
  } catch (_err) {
    return false;
  }
}

NetworkEvents.dataReceived("sb_world_waypoints", _ev => {
  try {
    let _data = _ev.data;
    if (!_data) return;

    let _replaceAll = _sb_cwReadBool(_data, "replace", false);
    if (_replaceAll) {
      _sb_cwState = {};
      _sb_cwPendingPurge = true;
      _sb_cwHasWorldSync = false;
    }

    let _list = null;
    if (typeof _data.getList === "function" && typeof _data.contains === "function" && _data.contains("waypoints")) {
      _list = _data.getList("waypoints", 10);
    } else if (_data.waypoints !== undefined && _data.waypoints !== null) {
      _list = _data.waypoints;
    }
    if (!_list && !_replaceAll) return;

    if (_replaceAll) {
      try {
        let _PrefsW = _sb_cwCls("com.starfall.bridge.client.StarfallWaypointPrefs");
        if (_PrefsW) _PrefsW.clearWaypoints();
      } catch (_eClrWp) {}
    }

    if (_list && typeof _list.size === "function" && typeof _list.getCompound === "function") {
      let _n = Number(_list.size());
      for (let _i = 0; _i < _n; _i++) {
        _sb_cwUpsertEntry(_list.getCompound(_i));
      }
    } else if (_list && typeof _list.length === "number") {
      for (let _j = 0; _j < _list.length; _j++) {
        _sb_cwUpsertEntry(_list[_j]);
      }
    }

    try {
      let _PrefsSync = _sb_cwCls("com.starfall.bridge.client.StarfallWaypointPrefs");
      if (_PrefsSync) {
        let _okList = Object.keys(_sb_cwState);
        for (let _oi = 0; _oi < _okList.length; _oi++) {
          let _oKey = _okList[_oi];
          let _grp = _sb_cwState[_oKey];
          if (!_grp) continue;
          let _ids = Object.keys(_grp);
          for (let _ii = 0; _ii < _ids.length; _ii++) {
            let _e = _grp[_ids[_ii]];
            if (!_e) continue;
            _PrefsSync.upsertWaypoint(
              String(_e.origin || ""),
              String(_e.id || ""),
              String(_e.name || _e.id || ""),
              String(_e.symbol || "*"),
              String(_e.color || "WHITE"),
              Math.round(Number(_e.x || 0)),
              Math.round(Number(_e.y || 64)),
              Math.round(Number(_e.z || 0)),
              Boolean(_e.active),
              String(_e.tpCmd || "")
            );
          }
        }
      }
    } catch (_eSyncPrefs) {}

    _sb_cwHasWorldSync = true;
    _sb_cwDirty = true;
  } catch (_eNet) {}
});

NetworkEvents.dataReceived("sb_open_tp_map", _ev => {
  try {
    let _TpScreen = _sb_cwCls("com.starfall.bridge.client.StarfallTpMapScreen");
    if (_TpScreen) _TpScreen.openScreen();
  } catch (_eOpenTp) {}
});

NetworkEvents.dataReceived("sb_citadel_waypoint", _ev => {
  try {
    let _data = _ev.data;
    if (!_data || _sb_cwHasWorldSync) return;
    _sb_cwUpsertEntry({
      origin: "citadel",
      id: "enemy_citadel",
      x: _sb_cwReadInt(_data, "x", 960),
      y: _sb_cwReadInt(_data, "y", 64),
      z: _sb_cwReadInt(_data, "z", 960),
      name: "敵方異變主堡 (AA警戒240m)",
      symbol: "敵",
      color: "RED",
      vis: "GLOBAL",
      active: _sb_cwReadBool(_data, "alive", true)
    });
    _sb_cwDirty = true;
  } catch (_eLegacy) {}
});

ClientEvents.tick(_ev => {
  try {
    let _Minecraft = _sb_cwCls("net.minecraft.client.Minecraft");
    let _mc = _Minecraft.getInstance();
    if (!_mc || !_mc.level) {
      _sb_cwState = {};
      _sb_cwHasWorldSync = false;
      _sb_cwDirty = false;
      return;
    }
    _sb_cwTick++;
    let _prefVer = 0;
    try {
      let _PrefsT = _sb_cwCls("com.starfall.bridge.client.StarfallWaypointPrefs");
      if (_PrefsT) _prefVer = Number(_PrefsT.getVersion());
    } catch (_ePV) {}
    if ((Object.keys(_sb_cwState).length > 0 || _sb_cwPendingPurge) && (_sb_cwDirty || (_prefVer !== _sb_cwLastPrefVer) || (_sb_cwTick % 200 === 0))) {
      if (_sb_applyWorldWaypoints()) {
        _sb_cwDirty = false;
        _sb_cwLastPrefVer = _prefVer;
      }
    }
  } catch (_eTick) {}
});
