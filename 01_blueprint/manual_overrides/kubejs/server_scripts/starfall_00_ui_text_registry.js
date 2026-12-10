// Decoupled server-side copywriting & tutorial registry reading from
// kubejs/assets/starfall_bastion/ui_content/{server_copywriting.json,tutorials_and_guides.json}

var _sb_uiCopyCache = { loaded: false, serverMap: {}, tutorialsMap: {} };

function _sb_flattenJsonIntoMap(_prefix, _obj, _outMap) {
  if (!_obj || typeof _obj !== "object") return;
  let _keys = Object.keys(_obj);
  for (let _i = 0; _i < _keys.length; _i++) {
    let _k = _keys[_i];
    if (_k.charAt(0) === "_") continue;
    let _full = _prefix ? (_prefix + "." + _k) : _k;
    let _v = _obj[_k];
    if (Array.isArray(_v)) {
      _outMap[_full] = _v;
    } else if (_v && typeof _v === "object") {
      _sb_flattenJsonIntoMap(_full, _v, _outMap);
    } else if (_v !== undefined && _v !== null) {
      _outMap[_full] = String(_v);
    }
  }
}

function _sb_reloadUiCopyCache(_force) {
  if (_sb_uiCopyCache.loaded && !_force) return;
  let _sMap = {};
  let _tMap = {};
  try {
    let _Helper = Java.loadClass("com.starfall.bridge.StarfallTextNormalizer");
    let _rawSc = String(_Helper.readUiContentFile("server_copywriting.json") || "");
    if (_rawSc) _sb_flattenJsonIntoMap("", JSON.parse(_rawSc), _sMap);
    let _rawTut = String(_Helper.readUiContentFile("tutorials_and_guides.json") || "");
    let _parsedTut = _rawTut ? JSON.parse(_rawTut) : null;
    if (_parsedTut && _parsedTut.server_tutorials) {
      _sb_flattenJsonIntoMap("server_tutorials", _parsedTut.server_tutorials, _tMap);
    }
  } catch (_eUiLoad) {
    console.warn("[StarfallBastion] UI copy load warn: " + _eUiLoad);
  }
  _sb_uiCopyCache.serverMap = _sMap;
  _sb_uiCopyCache.tutorialsMap = _tMap;
  _sb_uiCopyCache.loaded = true;
}

function _sb_formatPlaceholders(_tpl, _vars) {
  let _out = String(_tpl || "");
  if (Array.isArray(_vars)) {
    for (let _i = 0; _i < _vars.length; _i++) {
      _out = _out.split("{" + _i + "}").join(String(_vars[_i]));
    }
  }
  return _out;
}

function _sb_tr(_key, _fallback, _vars) {
  _sb_reloadUiCopyCache(false);
  let _raw = _sb_uiCopyCache.serverMap[_key];
  let _tpl = (_raw !== undefined && _raw !== null && typeof _raw === "string") ? _raw : String(_fallback || "");
  return _sb_formatPlaceholders(_tpl, _vars);
}

function _sb_tutorialLines(_key, _fallbackLines) {
  _sb_reloadUiCopyCache(false);
  let _arr = _sb_uiCopyCache.tutorialsMap[_key];
  return (Array.isArray(_arr) && _arr.length > 0) ? _arr : _fallbackLines;
}

function _sb_sendDecoupledLines(_target, _key, _fallbackLines, _vars) {
  let _lines = _sb_tutorialLines(_key, _fallbackLines);
  for (let _i = 0; _i < _lines.length; _i++) {
    let _line = _sb_formatPlaceholders(_lines[_i], _vars);
    if (typeof _sb_replyTarget === "function") {
      _sb_replyTarget(_target, _line);
    }
  }
}

ServerEvents.loaded(_evUi => {
  _sb_reloadUiCopyCache(true);
});
