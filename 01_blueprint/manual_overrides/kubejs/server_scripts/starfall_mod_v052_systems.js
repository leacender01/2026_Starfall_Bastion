// Priority: 1
// Starfall Bastion v0.52.0 Systems:
// 1. Outpost Automated Defense Turret Relay (/bastion turret_relay [status|fire|force])
// 2. Cybernetic Implant Overclock Burst (/bastion overclock [force])
// 3. Field Engineer Instant Fortify (/bastion bunker_drop [force])
// 4. Base Logistics & Economy Snapshot (/bastion logistics)

var _SB_V52_CLS = {};
function _sb_v52Cls(_n) {
  if (!_SB_V52_CLS[_n]) _SB_V52_CLS[_n] = _sb_cls(_n);
  return _SB_V52_CLS[_n];
}

// 1. Outpost Automated Defense Turret Relay
function _sb_cmdTurretRelay(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_relay_cd_tick");

  if (_mode !== "fire" && _mode !== "force") {
    let _remS = (_cd > _now) ? Math.ceil((_cd - _now) / 20) : 0;
    _sb_replyTarget(
      _pl || _srv,
      "§b[前哨防禦砲塔中繼] §f冷卻：" +
        (_remS > 0 ? "§e" + _remS + "秒" : "§a就緒") +
        " §7| §f累計齊射 §b" +
        _p.getInt("sb_relay_volleys") +
        " 次（命中 " +
        _p.getInt("sb_relay_hits") +
        " 敵）"
    );
    return { ok: true, remainingSec: _remS };
  }

  let _force = (_mode === "force");
  if (!_force && _cd > _now) {
    let _waitS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[前哨砲塔中繼] §f冷卻中，尚餘 §e" + _waitS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _waitS };
  }

  let _cost = 30;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "前哨砲塔中繼");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _AABB = _sb_v52Cls("net.minecraft.world.phys.AABB");
  let _ops = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_p) : [];
  let _cy = _p.getInt("sb_core_y");
  let _outpostsFired = 0;
  let _hits = 0;

  for (let _oi = 0; _oi < _ops.length && _outpostsFired < 4; _oi++) {
    let _op = _ops[_oi];
    if (String(_op.owner || "") !== "friendly") continue;
    let _ox = Math.floor(Number(_op.x));
    let _oz = Math.floor(Number(_op.z));
    if (!_lvl.hasChunk(_ox >> 4, _oz >> 4)) continue;
    let _oy = _p.getInt("sb_wf_y_" + _op.idx) || _cy;
    let _ents = _lvl.getEntitiesWithin(new _AABB(_ox - 32, _oy - 12, _oz - 32, _ox + 32, _oy + 24, _oz + 32));
    let _opHits = 0;
    for (let _ei = 0; _ei < _ents.size() && _opHits < 4; _ei++) {
      let _e = _ents.get(_ei);
      if (!_e || !_e.isAlive()) continue;
      if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
      try {
        _e.attack(_lvl.damageSources().magic(), 10.0);
        _srv.runCommandSilent(
          "particle minecraft:electric_spark " +
            Number(_e.x).toFixed(1) +
            " " +
            (Number(_e.y) + 1.0).toFixed(1) +
            " " +
            Number(_e.z).toFixed(1) +
            " 0.4 0.6 0.4 0.06 10"
        );
        _opHits++;
        _hits++;
      } catch (_eTrAtk) {}
    }
    _outpostsFired++;
  }

  _p.putInt("sb_relay_cd_tick", _now + 800);
  let _volleys = _p.getInt("sb_relay_volleys") + 1;
  _p.putInt("sb_relay_volleys", _volleys);
  _p.putInt("sb_relay_hits", _p.getInt("sb_relay_hits") + _hits);
  _srv.tell("§b§l[前哨砲塔中繼齊射 #" + _volleys + "] §f聯動 §e" + _outpostsFired + " 座§f已載入友軍前哨火力網，擊傷 §c" + _hits + " 名§f敵軍！");
  return { ok: true, outpostsFired: _outpostsFired, hits: _hits, volleys: _volleys, cost: _chg.paid };
}

// 2. Cybernetic Implant Overclock Burst
function _sb_cmdOverclock(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_overclock_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[義體超頻爆發] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 65;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "義體超頻爆發");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _MobEffects = _sb_v52Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v52Cls("net.minecraft.world.effect.MobEffectInstance");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  let _recips = 0;

  for (let _ti = 0; _ti < _targets.length; _ti++) {
    let _tp = _targets[_ti];
    try {
      _tp.addEffect(new _MobEffInst(_MobEffects.MOVEMENT_SPEED, 500, 1, false, true));
      _tp.addEffect(new _MobEffInst(_MobEffects.DIG_SPEED, 500, 1, false, true));
      _tp.addEffect(new _MobEffInst(_MobEffects.DAMAGE_BOOST, 500, 0, false, true));
      _tp.addEffect(new _MobEffInst(_MobEffects.NIGHT_VISION, 500, 0, false, false));
      _recips++;
    } catch (_eOcEff) {}
  }

  _p.putInt("sb_overclock_cd_tick", _now + 2400);
  let _uses = _p.getInt("sb_overclock_uses") + 1;
  _p.putInt("sb_overclock_uses", _uses);
  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  _srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.45");
  _srv.tell("§d§l[義體超頻爆發 #" + _uses + "] §f全隊 §b" + _recips + " 名§f戰士獲得 25 秒 速度II / 急迫II / 力量I / 夜視（消耗 §e" + _chg.paid + " 銅幣§f）！");
  return { ok: true, recipients: _recips, uses: _uses, cost: _chg.paid };
}

// 3. Field Engineer Instant Fortify
function _sb_cmdBunkerDrop(_srv, _lvl, _p, _pl, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_bunker_drop_cd_tick");
  if (!_force && _cd > _now) {
    let _remS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[戰地工程搶修] §f冷卻中，尚餘 §e" + _remS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _remS };
  }

  let _cost = 45;
  let _chg = _sb_chargeV47Coins(_srv, _pl, _cost, _force, "戰地工程搶修");
  if (!_chg.ok) return { ok: false, reason: "insufficient_coins", balance: _chg.balance || 0 };

  let _gateHealed = 0;
  let _wlv = _p.getInt("sb_wall_lv");
  let _glv = Math.max(1, _p.getInt("sb_gate_lv"));
  if (_wlv > 0 && typeof _sb_getGateMaxHp === "function") {
    let _maxG = _sb_getGateMaxHp(_glv);
    let _healG = Math.max(10, Math.round(_maxG * 0.15));
    let _dirs = ["north", "south", "east", "west"];
    for (let _di = 0; _di < _dirs.length; _di++) {
      let _hk = "sb_gate_hp_" + _dirs[_di];
      let _cur = _p.contains(_hk) ? _p.getInt(_hk) : _maxG;
      if (_cur > 0 && _cur < _maxG) {
        let _nxt = Math.min(_maxG, _cur + _healG);
        _gateHealed += (_nxt - _cur);
        _p.putInt(_hk, _nxt);
      }
    }
    if (typeof _sb_syncAllGateHolograms === "function") {
      try { _sb_syncAllGateHolograms(_srv, _lvl, _p); } catch (_eHg52) {}
    }
  }

  let _mffsHealed = 0;
  if (_p.getBoolean("sb_mffs_shield_built")) {
    let _mCur = _p.getInt("sb_mffs_shield_hp");
    let _mMax = Math.max(100, _p.getInt("sb_mffs_shield_max_hp"));
    let _mNxt = Math.min(_mMax, _mCur + 200);
    _mffsHealed = Math.max(0, _mNxt - _mCur);
    _p.putInt("sb_mffs_shield_hp", _mNxt);
  }

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v52Cls("net.minecraft.world.phys.AABB");
  let _MobEffects = _sb_v52Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v52Cls("net.minecraft.world.effect.MobEffectInstance");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 48, _cy - 12, _cz - 48, _cx + 48, _cy + 24, _cz + 48));
  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive() || !_sb_isFriendlyDefender(_e)) continue;
    try {
      _e.addEffect(new _MobEffInst(_MobEffects.DAMAGE_RESISTANCE, 300, 0, false, false));
    } catch (_eDefR) {}
  }

  _p.putInt("sb_bunker_drop_cd_tick", _now + 1800);
  let _drops = _p.getInt("sb_bunker_drops") + 1;
  _p.putInt("sb_bunker_drops", _drops);
  _srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.25");
  _srv.tell("§a§l[戰地工程搶修完成 #" + _drops + "] §f城門搶修 §a+" + _gateHealed + " HP§f、MFFS 充能 §b+" + _mffsHealed + "§f，防線守衛抗性提升 15 秒！");
  return { ok: true, gateHealed: _gateHealed, mffsHealed: _mffsHealed, drops: _drops, cost: _chg.paid };
}

// 4. Base Logistics & Economy Snapshot
function _sb_cmdLogistics(_srv, _lvl, _p, _pl) {
  let _VE = _sb_v52Cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _teamCopper = Number(_VE.getTeamTotalCopper(_srv));
  let _checks = _p.getInt("sb_logistics_checks") + 1;
  _p.putInt("sb_logistics_checks", _checks);
  _sb_replyTarget(
    _pl || _srv,
    "§e[基地後勤總覽 #" +
      _checks +
      "] §f團隊總銅幣：§6" +
      _teamCopper +
      " §7| §f友軍前哨：§b" +
      _p.getInt("sb_synergy_owned") +
      " §7| §f運輸班次：§b" +
      _p.getInt("sb_shuttle_runs") +
      " §7| §f分紅池：§e" +
      _p.getInt("sb_dividend_pool") +
      " §7| §fAE2 Lv" +
      _p.getInt("sb_ae2_lv") +
      " / 砲塔 Lv" +
      _p.getInt("sb_turret_lv")
  );
  return { ok: true, teamCopper: _teamCopper, checks: _checks };
}
