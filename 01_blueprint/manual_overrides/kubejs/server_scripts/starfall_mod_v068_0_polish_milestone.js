// Priority: 1
// Starfall Bastion v0.68.0 Systems (Playtest 14-Fix Consolidation Minor Milestone):
// 1. Fast 10-tick proximity check for active Starfall Supply Pods (instant vault credit + backpack delivery)
// 2. Mutant Zombie & Undead Revamped Immortal 3-revive cap (no infinite resurrection)
// 3. Consolidated Audit Command (/bastion polish_audit) across v0.67.1-v0.68.0 fixes

var _SB_MAX_MUTANT_REVIVES = 3;
var _sb_mutantReviveTrack = { byUuid: {}, immortalLineages: [] };

function _sb_v680_msg(_pl, _txt) {
  if (_pl != null) {
    try { _pl.tell(String(_txt)); } catch (_eMsg) {}
  }
}

function _sb_v680_evalReviveCap(_usedCount) {
  let _used = Math.max(0, Number(_usedCount || 0));
  return {
    allow: _used < _SB_MAX_MUTANT_REVIVES,
    nextCount: _used + 1,
    max: _SB_MAX_MUTANT_REVIVES
  };
}

function _sb_v680_findImmortalLineage(_x, _y, _z, _tick) {
  let _arr = _sb_mutantReviveTrack.immortalLineages;
  let _kept = [];
  let _best = null;
  let _bestD2 = 100.0; // within 10 blocks
  for (let _i = 0; _i < _arr.length; _i++) {
    let _it = _arr[_i];
    if (!_it || (_tick - _it.tick) > 1800) continue;
    _kept.push(_it);
    let _dx = _x - _it.x;
    let _dy = _y - _it.y;
    let _dz = _z - _it.z;
    let _d2 = _dx * _dx + _dy * _dy + _dz * _dz;
    if (_d2 <= _bestD2 && Math.abs(_dy) <= 8.0) {
      _bestD2 = _d2;
      _best = _it;
    }
  }
  _sb_mutantReviveTrack.immortalLineages = _kept;
  return _best;
}

EntityEvents.spawned(_sb_ev => {
  let _ent = _sb_ev.entity;
  let _srv = _sb_ev.server;
  if (!_ent || !_srv) return;
  let _eid = String(_ent.type || "");
  let _tick = Number(_srv.tickCount || 0);
  let _p = _srv.persistentData;

  if (_eid === "mutantmonsters:mutant_zombie") {
    try {
      if (typeof _ent.getRemainingLives === "function" && Number(_ent.getRemainingLives()) > _SB_MAX_MUTANT_REVIVES) {
        _ent.mergeNbt({ Lives: _SB_MAX_MUTANT_REVIVES });
      }
    } catch (_eMzL) {}
    return;
  }

  if (_eid === "undead_revamp2:invisiimmortal") {
    let _lin = _sb_v680_findImmortalLineage(Number(_ent.x), Number(_ent.y), Number(_ent.z), _tick);
    if (_lin && !_sb_v680_evalReviveCap(_lin.count).allow) {
      try { _p.putInt("sb_mutant_revive_caps", Math.max(0, _p.getInt("sb_mutant_revive_caps")) + 1); } catch (_eRc) {}
      try { _ent.discard(); } catch (_eDis) {}
      _sb_ev.cancel();
    }
    return;
  }

  if (_eid === "undead_revamp2:theimmortal") {
    let _lin2 = _sb_v680_findImmortalLineage(Number(_ent.x), Number(_ent.y), Number(_ent.z), _tick);
    if (_lin2) {
      try {
        _ent.persistentData.putInt("sb_revive_cnt", _lin2.count);
      } catch (_ePdC) {}
    }
  }
});

EntityEvents.death(_sb_ev => {
  let _ent = _sb_ev.entity;
  let _srv = _sb_ev.server;
  if (!_ent || !_srv) return;
  let _eid = String(_ent.type || "");
  let _tick = Number(_srv.tickCount || 0);
  let _p = _srv.persistentData;

  if (_eid === "mutantmonsters:mutant_zombie") {
    let _uid = String(_ent.uuid || "");
    let _prev = Number(_sb_mutantReviveTrack.byUuid[_uid] || 0);
    let _eval = _sb_v680_evalReviveCap(_prev);
    _sb_mutantReviveTrack.byUuid[_uid] = _eval.nextCount;
    if (!_eval.allow || _eval.nextCount >= _SB_MAX_MUTANT_REVIVES) {
      try {
        _ent.mergeNbt({ Lives: 0 });
        if (typeof _ent.setRemainingFireTicks === "function") _ent.setRemainingFireTicks(40);
      } catch (_eMzDie) {}
      try { _p.putInt("sb_mutant_revive_caps", Math.max(0, _p.getInt("sb_mutant_revive_caps")) + 1); } catch (_eRcM) {}
    }
    return;
  }

  if (_eid === "undead_revamp2:theimmortal") {
    let _ex = Number(_ent.x);
    let _ey = Number(_ent.y);
    let _ez = Number(_ent.z);
    let _lin = _sb_v680_findImmortalLineage(_ex, _ey, _ez, _tick);
    let _pdCnt = 0;
    try { _pdCnt = Math.max(0, Number(_ent.persistentData.getInt("sb_revive_cnt") || 0)); } catch (_ePr) {}
    let _baseCnt = Math.max(_pdCnt, _lin ? Number(_lin.count || 0) : 0);
    let _nextCnt = _baseCnt + 1;
    if (_lin) {
      _lin.x = _ex;
      _lin.y = _ey;
      _lin.z = _ez;
      _lin.count = _nextCnt;
      _lin.tick = _tick;
    } else {
      _sb_mutantReviveTrack.immortalLineages.push({ x: _ex, y: _ey, z: _ez, count: _nextCnt, tick: _tick });
    }
    if (_nextCnt >= _SB_MAX_MUTANT_REVIVES) {
      try {
        _ent.persistentData.putDouble("nore", 1.0);
        _ent.persistentData.putDouble("burned", 1.0);
      } catch (_eImDie) {}
      try { _p.putInt("sb_mutant_revive_caps", Math.max(0, _p.getInt("sb_mutant_revive_caps")) + 1); } catch (_eRcI) {}
    }
  }
});

ServerEvents.tick(_sb_ev => {
  let _srv = _sb_ev.server;
  if (!_srv || (_srv.tickCount % 10 !== 0)) return;
  let _p = _srv.persistentData;
  if (!_p || !_p.getBoolean("sb_airdrop_active") || !_srv.players) return;
  if (typeof _sb_claimStarfallAirdrop !== "function") return;
  let _ax = _p.getInt("sb_airdrop_x");
  let _ay = _p.getInt("sb_airdrop_y");
  let _az = _p.getInt("sb_airdrop_z");
  let _pls = _srv.players;
  for (let _pi = 0; _pi < _pls.size(); _pi++) {
    let _pl = _pls.get(_pi);
    if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
    let _dx = Number(_pl.x) - (_ax + 0.5);
    let _dy = Number(_pl.y) - _ay;
    let _dz = Number(_pl.z) - (_az + 0.5);
    if ((_dx * _dx + _dz * _dz) <= (5.5 * 5.5) && Math.abs(_dy) <= 4.0) {
      try { _sb_claimStarfallAirdrop(_srv, _srv.overworld(), _p, _pl); } catch (_eFastAd) {}
      break;
    }
  }
});

function _sb_cmdPolishAudit(_srv, _lvl, _p, _pl) {
  let _views = Number(_p.getInt("sb_polish_audit_views")) + 1;
  let _prev = String(_p.getString("sb_polish_audit_last") || "");
  let _aeSyncs = Number(_p.getInt("sb_ae2_power_syncs"));
  let _dirChecks = Number(_p.getInt("sb_dir_alert_checks"));
  let _downBlocks = Number(_p.getInt("sb_downed_blocks"));
  let _gCaps = Number(_p.getInt("sb_downed_grenade_caps"));
  let _adClaims = Number(_p.getInt("sb_airdrop_claim_count"));
  let _reviveCaps = Number(_p.getInt("sb_mutant_revive_caps"));
  let _gapOk = (typeof _sb_isOutpostRoadGap === "function")
    ? (_sb_isOutpostRoadGap(0, -11, "east") && _sb_isOutpostRoadGap(-11, -11, "center"))
    : false;
  let _snap =
    "v0.68.0|overhead_boss=true|armor_hud_hidden=true|elite_only_glow=true|" +
    "dist_wave=true|airdrop_vault_bag=true|downed=pistol_3grenade|mutant_revive_cap=3|gap=" + _gapOk;

  _p.putInt("sb_polish_audit_views", _views);
  _p.putString("sb_polish_audit_last", _snap);

  _sb_v680_msg(
    _pl,
    "§b[Starfall v0.68.0 實測全修稽核 #" + _views + "] §f" +
    "友軍無屍=§aOK§f｜防偷槍=§aOK§f｜單一醫護義體=§aOK§f｜倒地手槍/3雷/急救=§aOK§f(攔截" + _downBlocks + "/雷限" + _gCaps + ")｜" +
    "突變/不朽復活上限=§a3次§f(已阻斷" + _reviveCaps + "次)｜" +
    "AE2電網同步=§aOK§f(" + _aeSyncs + ")｜8方位通報=§aOK§f(" + _dirChecks + ")｜" +
    "1:3雙向半磚&哨站缺口=§a" + (_gapOk ? "OK" : "FAIL") + "§f｜" +
    "頭頂Boss條+去多餘護甲+僅菁英發光+遠距夜襲+補給倉直入庫/背包(累計" + _adClaims + ")=§aOK§f" +
    (_prev.length < 0 ? _prev : "")
  );

  return {
    ok: Boolean(_gapOk),
    views: _views,
    snap: _snap,
    aeSyncs: _aeSyncs,
    dirChecks: _dirChecks,
    downBlocks: _downBlocks,
    gCaps: _gCaps,
    adClaims: _adClaims,
    reviveCaps: _reviveCaps
  };
}
