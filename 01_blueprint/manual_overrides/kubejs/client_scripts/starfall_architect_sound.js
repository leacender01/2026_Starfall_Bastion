// Starfall Bastion Client Sound Controller for System Architect Decorative Machinery
// Receives /bastion sound <mute|low|medium|full|status|0..100> config via "architect_sound_cfg"
// and smoothly attenuates, room-throttles, or mutes Create/decorative machine ambient audio
// (preserving 3D kinetic animations and keeping CBC cannon gunfire untouched).
// Priority: 1

let _SB_ARCH_SOUND_CFG = {
  mode: "low",
  volume: 0.20,
  muted: false,
  maxPerRoom: 2,
  boxes: [] // [{room_id, x0, y0, z0, x1, y1, z1}]
};
let _SB_ARCH_ROOM_SOUND_WINDOW = {};
let _SB_ARCH_INTERCEPT_LOG_COUNT = 0;

function _sb_archNbtStr(_tag, _key, _fb) {
  try {
    if (_tag && typeof _tag.contains === "function") {
      if (_tag.contains(_key)) return String(_tag.getString(_key));
      return _fb;
    }
    if (_tag && _tag[_key] !== undefined && _tag[_key] !== null) return String(_tag[_key]);
  } catch (_e) {}
  return _fb;
}

function _sb_archNbtNum(_tag, _key, _fb) {
  try {
    if (_tag && typeof _tag.contains === "function") {
      if (_tag.contains(_key)) return Number(_tag.getDouble(_key));
      return _fb;
    }
    if (_tag && _tag[_key] !== undefined && _tag[_key] !== null) return Number(_tag[_key]);
  } catch (_e) {}
  return _fb;
}

function _sb_archNbtInt(_tag, _key, _fb) {
  try {
    if (_tag && typeof _tag.contains === "function") {
      if (_tag.contains(_key)) return Number(_tag.getInt(_key));
      return _fb;
    }
    if (_tag && _tag[_key] !== undefined && _tag[_key] !== null) return Number(_tag[_key]);
  } catch (_e) {}
  return _fb;
}

function _sb_archNbtBool(_tag, _key, _fb) {
  try {
    if (_tag && typeof _tag.contains === "function") {
      if (_tag.contains(_key)) return Boolean(_tag.getBoolean(_key));
      return _fb;
    }
    if (_tag && _tag[_key] !== undefined && _tag[_key] !== null) return Boolean(_tag[_key]);
  } catch (_e) {}
  return _fb;
}

NetworkEvents.dataReceived("architect_sound_cfg", _ev => {
  try {
    let _data = _ev.data;
    if (!_data) return;
    _SB_ARCH_SOUND_CFG.mode = _sb_archNbtStr(_data, "mode", _SB_ARCH_SOUND_CFG.mode);
    let _volPct = _sb_archNbtInt(_data, "vol", -1);
    let _volFrac = _sb_archNbtNum(_data, "volume", -1.0);
    if (!isNaN(_volPct) && _volPct >= 0) {
      _SB_ARCH_SOUND_CFG.volume = Math.max(0.0, Math.min(1.0, _volPct / 100.0));
    } else if (!isNaN(_volFrac) && _volFrac >= 0.0) {
      _SB_ARCH_SOUND_CFG.volume = Math.max(0.0, Math.min(1.0, _volFrac));
    }
    _SB_ARCH_SOUND_CFG.muted = _sb_archNbtBool(
      _data,
      "muted",
      _SB_ARCH_SOUND_CFG.mode === "mute" || _SB_ARCH_SOUND_CFG.volume <= 0.001
    );
    let _mpr = _sb_archNbtInt(_data, "maxPerRoom", _SB_ARCH_SOUND_CFG.maxPerRoom);
    if (!isNaN(_mpr) && _mpr >= 1) {
      _SB_ARCH_SOUND_CFG.maxPerRoom = Math.floor(_mpr);
    }
    let _boxesRaw = _sb_archNbtStr(_data, "boxesJson", "");
    if (_boxesRaw && _boxesRaw.length >= 2) {
      let _parsed = JSON.parse(_boxesRaw);
      let _flat = [];
      if (Array.isArray(_parsed)) {
        _flat = _parsed;
      } else if (_parsed && typeof _parsed === "object") {
        let _keys = Object.keys(_parsed);
        for (let _ki = 0; _ki < _keys.length; _ki++) {
          let _k = _keys[_ki];
          let _arr = _parsed[_k];
          if (!Array.isArray(_arr)) continue;
          for (let _bi = 0; _bi < _arr.length; _bi++) {
            let _b = _arr[_bi];
            if (Array.isArray(_b) && _b.length >= 6) {
              _flat.push({ room_id: _k, x0: _b[0], y0: _b[1], z0: _b[2], x1: _b[3], y1: _b[4], z1: _b[5] });
            } else if (_b && typeof _b === "object") {
              _flat.push(_b);
            }
          }
        }
      }
      _SB_ARCH_SOUND_CFG.boxes = _flat;
    }
    _SB_ARCH_INTERCEPT_LOG_COUNT = 0;
  } catch (_errCfg) {
    console.warn("[StarfallArchSound] Failed to parse sound config: " + _errCfg);
  }
});

function _sb_archMatchDecoBox(_sx, _sy, _sz) {
  let _boxes = _SB_ARCH_SOUND_CFG.boxes || [];
  let _pad = 3.0;
  for (let _i = 0; _i < _boxes.length; _i++) {
    let _b = _boxes[_i];
    if (
      _sx >= (_b.x0 - _pad) && _sx <= (_b.x1 + _pad) &&
      _sy >= (_b.y0 - _pad) && _sy <= (_b.y1 + _pad) &&
      _sz >= (_b.z0 - _pad) && _sz <= (_b.z1 + _pad)
    ) {
      return _b;
    }
  }
  return null;
}

function _sb_archWrapTickableSound(_TickableCls, _origSound) {
  return new _TickableCls({
    getLocation: function () { return _origSound.getLocation(); },
    resolve: function (_sm) { return _origSound.resolve(_sm); },
    getSound: function () { return _origSound.getSound(); },
    getSource: function () { return _origSound.getSource(); },
    isLooping: function () { return _origSound.isLooping(); },
    isRelative: function () { return _origSound.isRelative(); },
    getDelay: function () { return _origSound.getDelay(); },
    getVolume: function () {
      if (_SB_ARCH_SOUND_CFG.muted || _SB_ARCH_SOUND_CFG.volume <= 0.001) return 0.0;
      let _base = 1.0;
      try { _base = Number(_origSound.getVolume()); } catch (_eV) { _base = 1.0; }
      if (isNaN(_base)) _base = 1.0;
      return Math.max(0.0, _base * _SB_ARCH_SOUND_CFG.volume);
    },
    getPitch: function () {
      try { return Number(_origSound.getPitch()); } catch (_eP) { return 1.0; }
    },
    getX: function () { return _origSound.getX(); },
    getY: function () { return _origSound.getY(); },
    getZ: function () { return _origSound.getZ(); },
    getAttenuation: function () { return _origSound.getAttenuation(); },
    canStartSilent: function () { return true; },
    canPlaySound: function () { return !_SB_ARCH_SOUND_CFG.muted && _origSound.canPlaySound(); },
    isStopped: function () { return _origSound.isStopped(); },
    tick: function () { _origSound.tick(); }
  });
}

try {
  let _SbArchTickableCls = Java.loadClass("net.minecraft.client.resources.sounds.TickableSoundInstance");
  let _SbArchSimpleSoundCls = Java.loadClass("net.minecraft.client.resources.sounds.SimpleSoundInstance");
  let _SbArchRandomCls = Java.loadClass("net.minecraft.util.RandomSource");
  let _SbArchMcCls = Java.loadClass("net.minecraft.client.Minecraft");

  if (typeof NativeEvents !== "undefined") {
    NativeEvents.onEvent("net.neoforged.neoforge.client.event.sound.PlaySoundEvent", _ev => {
    try {
      let _snd = _ev.getSound();
      if (!_snd) return;
      let _loc = String(_snd.getLocation());
      // Always control system Create decorative sounds (player Create is disabled), plus deco box Oritech/AE2 hums;
      // NEVER touch createbigcannons: gunfire.
      let _isCreate = (_loc.indexOf("create:") === 0);
      let _isRoomMachine = (
        _loc.indexOf("oritech:") === 0 ||
        _loc.indexOf("ae2:") === 0 ||
        _loc.indexOf("minecraft:block.blastfurnace") === 0 ||
        _loc.indexOf("minecraft:block.furnace") === 0
      );
      if (!_isCreate && !_isRoomMachine) return;

      let _sx = Number(_snd.getX());
      let _sy = Number(_snd.getY());
      let _sz = Number(_snd.getZ());
      let _box = _sb_archMatchDecoBox(_sx, _sy, _sz);
      if (!_isCreate && !_box) return;

      if (_SB_ARCH_SOUND_CFG.muted || _SB_ARCH_SOUND_CFG.volume <= 0.001) {
        _ev.setSound(null);
        return;
      }

      let _roomKey = _box ? String(_box.room_id || "deco_room") : "create_global";
      let _nowMs = Date.now();
      let _recent = (_SB_ARCH_ROOM_SOUND_WINDOW[_roomKey] || []).filter(_ts => (_nowMs - _ts) < 600);
      if (_recent.length >= _SB_ARCH_SOUND_CFG.maxPerRoom) {
        _ev.setSound(null);
        return;
      }
      _recent.push(_nowMs);
      _SB_ARCH_ROOM_SOUND_WINDOW[_roomKey] = _recent;

      if (_SB_ARCH_SOUND_CFG.volume < 0.99) {
        if (_snd instanceof _SbArchTickableCls) {
          try {
            _ev.setSound(_sb_archWrapTickableSound(_SbArchTickableCls, _snd));
            return;
          } catch (_wrapErr) {}
        }
        try {
          if (_snd.getSound() == null) {
            let _mc = _SbArchMcCls.getInstance();
            if (_mc && _mc.getSoundManager()) _snd.resolve(_mc.getSoundManager());
          }
        } catch (_resErr) {}

        let _baseVol = 1.0;
        let _pitch = 1.0;
        try {
          let _v = Number(_snd.getVolume());
          if (!isNaN(_v) && _v > 0) _baseVol = _v;
        } catch (_eBV) {}
        try {
          let _p = Number(_snd.getPitch());
          if (!isNaN(_p) && _p > 0) _pitch = _p;
        } catch (_eBP) {}

        let _scaledVol = Math.max(0.01, _baseVol * _SB_ARCH_SOUND_CFG.volume);
        let _inst = new _SbArchSimpleSoundCls(
          _snd.getLocation(),
          _snd.getSource(),
          _scaledVol,
          _pitch,
          _SbArchRandomCls.create(),
          false,
          _snd.getDelay(),
          _snd.getAttenuation(),
          _sx,
          _sy,
          _sz,
          _snd.isRelative()
        );
        _ev.setSound(_inst);
      }
    } catch (_innerErr) {
      if (_SB_ARCH_INTERCEPT_LOG_COUNT < 4) {
        _SB_ARCH_INTERCEPT_LOG_COUNT++;
        console.warn("[StarfallArchSound] PlaySoundEvent inner error: " + _innerErr);
      }
    }
    });
  }
} catch (_hookErr) {
  console.warn("[StarfallArchSound] NativeEvents PlaySoundEvent hook fallback: " + _hookErr);
}
