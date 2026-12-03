// Priority: 1
// Starfall Bastion v0.56.0 Systems:
// 1. Outpost Munitions Foundry (/bastion foundry [status|collect|force])
// 2. Dynamic Night Battlefield Modifiers (/bastion night_mod [status|roll])
// 3. Core Aegis Reactive Shockwave (triggers when Core is hit during active Aegis)
// 4. Live Nightly Battlefield Ace & Dawn Commendation (/bastion ace)

var _SB_V56_CLS = {};
function _sb_v56Cls(_n) {
  if (!_SB_V56_CLS[_n]) _SB_V56_CLS[_n] = _sb_cls(_n);
  return _SB_V56_CLS[_n];
}

// 1. Outpost Munitions Foundry
function _sb_tickMunitionsFoundry(_srv, _p) {
  if (!_srv || !_p) return;
  if (_p.getBoolean("sb_paused") || _p.getBoolean("sb_victory") || !_p.getBoolean("sb_started")) return;
  let _owned = Math.max(1, _p.getInt("sb_synergy_owned"));
  let _cur9 = _p.getInt("sb_foundry_9mm");
  let _cur5 = _p.getInt("sb_foundry_556");
  _p.putInt("sb_foundry_9mm", Math.min(600, _cur9 + _owned * 2));
  _p.putInt("sb_foundry_556", Math.min(300, _cur5 + _owned));
}

function _sb_cmdFoundry(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _cur9 = _p.getInt("sb_foundry_9mm");
  let _cur5 = _p.getInt("sb_foundry_556");

  if (_mode !== "collect" && _mode !== "force") {
    _sb_replyTarget(
      _pl || _srv,
      "§6[前哨彈藥鑄造廠] §f待領儲備：§e" +
        _cur9 +
        "/600 (9mm) §f＋ §e" +
        _cur5 +
        "/300 (5.56) §7| §f累計提領 §b" +
        _p.getInt("sb_foundry_collections") +
        " 次"
    );
    return { ok: true, stock9mm: _cur9, stock556: _cur5, collections: _p.getInt("sb_foundry_collections") };
  }

  let _give9 = _cur9;
  let _give5 = _cur5;
  if (_mode === "force" && _give9 <= 0 && _give5 <= 0) {
    _give9 = 60;
    _give5 = 30;
  }
  if (_give9 <= 0 && _give5 <= 0) {
    if (_pl) _pl.tell("§e[前哨彈藥鑄造廠] §f目前庫存為 0，請等待作戰期間自動生產。");
    return { ok: false, reason: "empty" };
  }

  let _VA = _sb_v56Cls("com.starfall.bridge.StarfallVirtualAmmo");
  let _VE = _sb_v56Cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      if (_give9 > 0) _VA.addAmmo(_tp, "tacz:9mm", _give9);
      if (_give5 > 0) _VA.addAmmo(_tp, "tacz:556x45", _give5);
      try { _VE.sendHudSync(_tp); } catch (_eFnH) {}
    } catch (_eFnA) {}
  }

  _p.putInt("sb_foundry_9mm", 0);
  _p.putInt("sb_foundry_556", 0);
  let _cols = _p.getInt("sb_foundry_collections") + 1;
  _p.putInt("sb_foundry_collections", _cols);
  _srv.tell("§a§l[前哨彈藥鑄造提領 #" + _cols + "] §f全隊領取鑄造彈藥：§e+" + _give9 + " 9mm、+" + _give5 + " 5.56§f！");
  return { ok: true, gave9mm: _give9, gave556: _give5, collections: _cols };
}

// 2. Dynamic Night Battlefield Modifiers
var _SB_NIGHT_MODS = ["overcharge_grid", "bounty_frenzy", "heavy_fog_ambush", "rapid_resupply"];
var _SB_NIGHT_MOD_ZH = {
  overcharge_grid: "電網過載護盾（MFFS 自動回充）",
  bounty_frenzy: "戰地懸賞狂熱（額外擊殺紅利）",
  heavy_fog_ambush: "濃霧突擊警戒（提高戰場壓力）",
  rapid_resupply: "快速後勤週期（加速戰術冷卻）"
};

function _sb_rollNightModifier(_srv, _p, _dayNum, _force) {
  if (!_srv || !_p) return { ok: false, reason: "no_context" };
  let _cnt = _p.getInt("sb_night_mod_count");
  let _idx = (_dayNum + _cnt) % _SB_NIGHT_MODS.length;
  let _kind = _SB_NIGHT_MODS[_idx];
  _p.putString("sb_night_mod_kind", _kind);
  _p.putInt("sb_night_mod_day", _dayNum);
  let _nextCnt = _cnt + 1;
  _p.putInt("sb_night_mod_count", _nextCnt);
  _srv.tell("§d§l[夜間戰場詞條 #" + _nextCnt + "] §fDay " + _dayNum + " 戰場特性：§e" + (_SB_NIGHT_MOD_ZH[_kind] || _kind) + "§f！");
  return { ok: true, kind: _kind, day: _dayNum, count: _nextCnt };
}

function _sb_tickNightModifier(_srv, _lvl, _p, _dayNum, _isNight) {
  if (!_srv || !_lvl || !_p) return;
  if (_p.getBoolean("sb_paused") || _p.getBoolean("sb_victory") || !_p.getBoolean("sb_started")) return;

  if (!_isNight) {
    let _aceName = String(_p.getString("sb_ace_name") || "");
    if (_dayNum >= 2 && _aceName.length > 0 && _p.getInt("sb_ace_last_day") !== _dayNum) {
      _p.putInt("sb_ace_last_day", _dayNum);
      _p.putInt("sb_ace_awards", _p.getInt("sb_ace_awards") + 1);
      _srv.tell("§6§l[昨日夜戰王牌表揚] §f榮譽授勳給 §e" + _aceName + "§f（累計王牌擊殺 §b" + _p.getInt("sb_ace_kills") + "§f）！");
    }
    return;
  }

  if (_dayNum >= 2 && _p.getInt("sb_night_mod_day") !== _dayNum) {
    _sb_rollNightModifier(_srv, _p, _dayNum, false);
  }

  let _kind = String(_p.getString("sb_night_mod_kind") || "");
  let _now = Number(_srv.tickCount);
  if (_kind === "overcharge_grid" && _p.getBoolean("sb_mffs_shield_built")) {
    let _curS = _p.getInt("sb_mffs_shield_hp");
    let _maxS = Math.max(100, _p.getInt("sb_mffs_shield_max_hp"));
    _p.putInt("sb_mffs_shield_hp", Math.min(_maxS, _curS + 15));
  } else if (_kind === "rapid_resupply") {
    let _od = _p.getInt("sb_overdrive_cd_tick");
    if (_od > _now) _p.putInt("sb_overdrive_cd_tick", Math.max(_now, _od - 20));
    let _fl = _p.getInt("sb_flare_cd_tick");
    if (_fl > _now) _p.putInt("sb_flare_cd_tick", Math.max(_now, _fl - 20));
  }
}

function _sb_cmdNightMod(_srv, _lvl, _p, _pl, _sub) {
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _dayNum = _lvl ? (Math.floor(Number(_lvl.dayTime()) / 24000) + 1) : 1;
  if (_mode === "roll") {
    return _sb_rollNightModifier(_srv, _p, _dayNum, true);
  }
  let _kind = String(_p.getString("sb_night_mod_kind") || "none");
  let _zh = _SB_NIGHT_MOD_ZH[_kind] || "尚未抽選";
  _sb_replyTarget(_pl || _srv, "§d[夜間戰場詞條] §f當前詞條：§e" + _zh + " §7(Day " + _p.getInt("sb_night_mod_day") + ", 累計 " + _p.getInt("sb_night_mod_count") + ")");
  return { ok: true, kind: _kind, day: _p.getInt("sb_night_mod_day") };
}

// 3. Core Aegis Reactive Shockwave
function _sb_onV056CoreDamaged(_srv, _lvl, _p) {
  if (!_srv || !_lvl || !_p) return { triggered: false, hits: 0 };
  let _now = Number(_srv.tickCount);
  if (_p.getInt("sb_aegis_until") <= _now) return { triggered: false, hits: 0 };
  if (_p.getInt("sb_aegis_reflect_cd") > _now) return { triggered: false, hits: 0 };

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v56Cls("net.minecraft.world.phys.AABB");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 14, _cy - 6, _cz - 14, _cx + 14, _cy + 14, _cz + 14));
  let _hits = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    let _dx = Number(_e.x) - _cx;
    let _dz = Number(_e.z) - _cz;
    let _len = Math.max(0.5, Math.hypot(_dx, _dz));
    try {
      _e.push((_dx / _len) * 1.4, 0.35, (_dz / _len) * 1.4);
      _e.attack(_lvl.damageSources().magic(), 8.0);
      _hits++;
    } catch (_eAeR) {}
  }

  _srv.runCommandSilent("particle minecraft:end_rod " + (_cx + 0.5) + " " + (_cy + 1.5) + " " + (_cz + 0.5) + " 2.5 1.2 2.5 0.08 24");
  _p.putInt("sb_aegis_reflect_cd", _now + 40);
  _p.putInt("sb_aegis_reflects", _p.getInt("sb_aegis_reflects") + 1);
  return { triggered: true, hits: _hits };
}

// 4. Live Nightly Battlefield Ace
function _sb_onV056PlayerKill(_srv, _p, _killer) {
  if (!_srv || !_p || !_killer) return;
  if (String(_killer.type || "") !== "minecraft:player") return;
  let _uk = (typeof _sb_v46PlayerKey === "function") ? _sb_v46PlayerKey(_killer) : String(_killer.uuid || "").replace(/-/g, "");
  if (!_uk) return;
  let _key = "sb_ace_pl_" + _uk;
  let _cnt = _p.getInt(_key) + 1;
  _p.putInt(_key, _cnt);
  if (_cnt > _p.getInt("sb_ace_kills")) {
    _p.putInt("sb_ace_kills", _cnt);
    _p.putString("sb_ace_name", String(_killer.scoreboardName || "Player"));
  }
}

function _sb_cmdAce(_srv, _lvl, _p, _pl) {
  let _name = String(_p.getString("sb_ace_name") || "尚未產生");
  let _kills = _p.getInt("sb_ace_kills");
  let _awards = _p.getInt("sb_ace_awards");
  _sb_replyTarget(_pl || _srv, "§6[夜戰王牌榜] §f目前領先：§e" + _name + " §7(最高擊殺 §b" + _kills + "§7)｜歷史授勳次數：§a" + _awards);
  return { ok: true, aceName: _name, aceKills: _kills, awards: _awards };
}
