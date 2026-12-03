// Priority: 1
// Starfall Bastion v0.69.0 Systems (Playtest Fixes Consolidation):
// 1. Periodic Chunk-Load Mob Pile Pruner (calls StarfallServerHotpaths.pruneChunkLoadedMobPiles every 100 ticks)
// 2. Mob Pile & Overhead Elite Name Audit Command (/bastion mob_audit [status|prune])

function _sb_v069_0_ensureKeys(_p) {
  if (!_p) return;
  if (!_p.contains("sb_chunk_pile_pruned")) _p.putInt("sb_chunk_pile_pruned", 0);
  if (!_p.contains("sb_mob_audit_views")) _p.putInt("sb_mob_audit_views", 0);
  if (!_p.contains("sb_playtest_fix_last")) _p.putString("sb_playtest_fix_last", "init");
}

function _sb_cmdMobAudit(_srv, _lvl, _p, _pl, _mode) {
  if (!_p) return { ok: false, err: "no_persistent_data" };
  _sb_v069_0_ensureKeys(_p);
  let _m = String(_mode || "status").trim().toLowerCase();
  let _prevPruned = Number(_p.getInt("sb_chunk_pile_pruned"));
  let _prevViews = Number(_p.getInt("sb_mob_audit_views"));
  let _prevLast = String(_p.getString("sb_playtest_fix_last") || "");

  let _Hot = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
  let _prunedNow = 0;
  let _sanitizerOk = false;
  let _scanLvl = _lvl || (_srv ? _srv.overworld() : null);

  if (_Hot) {
    try {
      let _sanOut = String(_Hot.sanitizeEliteBaseLabel("§d§l特感・§d§l特感・Smoker §f[40/40] §f[40/40]", "Smoker"));
      _sanitizerOk = (_sanOut === "Smoker");
    } catch (_eSan) {}
    if (_m === "prune" && _scanLvl) {
      try {
        _prunedNow = Math.max(0, Number(_Hot.pruneChunkLoadedMobPiles(_scanLvl, 10, 42, 42)));
      } catch (_ePr) {}
    }
  }

  let _totalPruned = _prevPruned + _prunedNow;
  let _nextViews = _prevViews + 1;
  let _lastStr = "v069_0|pruned=" + _prunedNow + "|total=" + _totalPruned;
  _p.putInt("sb_chunk_pile_pruned", _totalPruned);
  _p.putInt("sb_mob_audit_views", _nextViews);
  _p.putString("sb_playtest_fix_last", _lastStr);

  _sb_replyTarget(
    _pl || _srv,
    "§b[戰線怪物與血條稽核 v0.69.0] §f本次清理堆積=§e" + _prunedNow +
    "§f｜累計防堆積清理=§a" + _totalPruned +
    "§f｜血條淨化測試=" + (_sanitizerOk ? "§aPASS" : "§cFAIL") +
    " §7(第 " + _nextViews + " 次檢查)"
  );

  return {
    ok: true,
    mode: _m,
    prunedNow: _prunedNow,
    totalPruned: _totalPruned,
    views: _nextViews,
    sanitizerOk: _sanitizerOk,
    last: _lastStr,
    prevLast: _prevLast
  };
}

ServerEvents.tick(_ev => {
  let _srv = _ev.server;
  if (!_srv) return;
  let _tick = Number(_srv.tickCount || 0);
  if (_tick <= 0 || (_tick % 100) !== 0) return;
  let _p = _srv.persistentData;
  if (!_p) return;
  _sb_v069_0_ensureKeys(_p);
  let _ow = _srv.overworld();
  if (!_ow) return;
  let _Hot = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
  if (!_Hot) return;
  try {
    let _pruned = Math.max(0, Number(_Hot.pruneChunkLoadedMobPiles(_ow, 10, 42, 42)));
    if (_pruned > 0) {
      let _prev = Number(_p.getInt("sb_chunk_pile_pruned"));
      _p.putInt("sb_chunk_pile_pruned", _prev + _pruned);
      _p.putString("sb_playtest_fix_last", "tick_prune|pruned=" + _pruned + "|total=" + (_prev + _pruned));
    }
  } catch (_eTickPr) {}
  try {
    if (typeof _ow.getAllEntities === "function") {
      let _itG = _ow.getAllEntities().iterator();
      while (_itG.hasNext()) {
        let _entG = _itG.next();
        if (!_entG || !_entG.isAlive() || !_entG.tags || !_entG.tags.contains("sb_hired_guard")) continue;
        let _uNoDash = String(_entG.uuid || "").replace(/-/g, "");
        if (_uNoDash && _p.getBoolean("sb_hired_dead_" + _uNoDash)) {
          _entG.discard();
        }
      }
    }
  } catch (_eRetG) {}
});
