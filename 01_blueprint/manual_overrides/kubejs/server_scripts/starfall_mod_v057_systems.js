// Priority: 1
// Starfall Bastion v0.56.1 Systems:
// 1. Core Last-Stand Overcharge Cannon (/bastion last_stand [status|fire|force])
// 2. One-Click Tactical Macro Presets (/bastion macro <defense|assault|recovery> [force])
// 3. Auto-Broadcast Morning Battle Report (Dawn summary tick)
// 4. Auto-Emergency Core Aegis Valve (/bastion auto_aegis [status|on|off])

var _SB_V57_CLS = {};
function _sb_v57Cls(_n) {
  if (!_SB_V57_CLS[_n]) _SB_V57_CLS[_n] = _sb_cls(_n);
  return _SB_V57_CLS[_n];
}

// 1. Core Last-Stand Overcharge Cannon
function _sb_cmdLastStand(_srv, _lvl, _p, _pl, _sub) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _mode = String(_sub || "status").trim().toLowerCase();
  let _now = Number(_srv.tickCount);
  let _cd = _p.getInt("sb_laststand_cd_tick");
  let _cHp = _p.getInt("sb_core_hp");
  let _cMax = Math.max(100, _p.getInt("sb_core_max_hp"));

  if (_mode !== "fire" && _mode !== "force") {
    let _remS = (_cd > _now) ? Math.ceil((_cd - _now) / 20) : 0;
    _sb_replyTarget(
      _pl || _srv,
      "§6[核心決戰過載砲] §f觸發條件：核心生命<40%（目前 " +
        Math.round((_cHp * 100) / _cMax) +
        "%）§7| §f冷卻：" +
        (_remS > 0 ? "§e" + _remS + "秒" : "§a就緒") +
        " §7| §f累計釋放 §b" +
        _p.getInt("sb_laststand_uses") +
        " 次"
    );
    return { ok: true, remainingSec: _remS, uses: _p.getInt("sb_laststand_uses") };
  }

  let _force = (_mode === "force");
  if (!_force && _cd > _now) {
    let _waitS = Math.ceil((_cd - _now) / 20);
    if (_pl) _pl.tell("§c[核心決戰過載砲] §f冷卻中，尚餘 §e" + _waitS + " 秒§f。");
    return { ok: false, reason: "cooldown", remainingSec: _waitS };
  }
  if (!_force && (_cHp * 10) >= (_cMax * 4)) {
    if (_pl) _pl.tell("§c[核心決戰過載砲] §f核心生命低於 40% 時才允許釋放決戰過載砲。");
    return { ok: false, reason: "hp_above_threshold" };
  }

  let _cx = _p.getInt("sb_core_x");
  let _cy = _p.getInt("sb_core_y");
  let _cz = _p.getInt("sb_core_z");
  let _AABB = _sb_v57Cls("net.minecraft.world.phys.AABB");
  let _ents = _lvl.getEntitiesWithin(new _AABB(_cx - 64, _cy - 16, _cz - 64, _cx + 64, _cy + 36, _cz + 64));
  let _hits = 0;

  for (let _i = 0; _i < _ents.size(); _i++) {
    let _e = _ents.get(_i);
    if (!_e || !_e.isAlive()) continue;
    if (!_sb_isHostileEnemy(_e) || _sb_isFriendlyDefender(_e)) continue;
    let _dx = Number(_e.x) - _cx;
    let _dz = Number(_e.z) - _cz;
    let _len = Math.max(0.5, Math.hypot(_dx, _dz));
    try {
      _e.push((_dx / _len) * 2.4, 0.5, (_dz / _len) * 2.4);
      _e.attack(_lvl.damageSources().magic(), 24.0);
      _hits++;
    } catch (_eLsAtk) {}
  }

  let _heal = Math.max(50, Math.round(_cMax * 0.10));
  _p.putInt("sb_core_hp", Math.min(_cMax, _cHp + _heal));
  if (typeof _sb_updateCoreBossbar === "function") {
    try { _sb_updateCoreBossbar(_srv, _p); } catch (_eLsCb) {}
  }

  let _MobEffects = _sb_v57Cls("net.minecraft.world.effect.MobEffects");
  let _MobEffInst = _sb_v57Cls("net.minecraft.world.effect.MobEffectInstance");
  let _targets = _sb_collectV49Targets(_srv, _pl);
  for (let _ti = 0; _ti < _targets.length; _ti++) {
    try {
      _targets[_ti].addEffect(new _MobEffInst(_MobEffects.ABSORPTION, 400, 1, false, true));
      _targets[_ti].addEffect(new _MobEffInst(_MobEffects.REGENERATION, 400, 0, false, true));
    } catch (_eLsEff) {}
  }

  _srv.runCommandSilent("particle minecraft:end_rod " + (_cx + 0.5) + " " + (_cy + 3.0) + " " + (_cz + 0.5) + " 6.0 3.0 6.0 0.12 50");
  _srv.runCommandSilent("playsound minecraft:entity.ender_dragon.growl master @a " + _cx + " " + _cy + " " + _cz + " 1.2 1.1");

  _p.putInt("sb_laststand_cd_tick", _now + 6000);
  let _uses = _p.getInt("sb_laststand_uses") + 1;
  _p.putInt("sb_laststand_uses", _uses);
  _p.putInt("sb_laststand_hits", _p.getInt("sb_laststand_hits") + _hits);
  _srv.tell("§6§l[核心決戰過載砲轟擊 #" + _uses + "] §f全防線反擊震飛擊破 §c" + _hits + " 名§f敵軍，核心回復 §a+" + _heal + " HP§f！");
  return { ok: true, hits: _hits, uses: _uses, coreHealed: _heal };
}

// 2. One-Click Tactical Macro Presets
function _sb_cmdMacro(_srv, _lvl, _p, _pl, _preset, _force) {
  if (!_srv || !_lvl || !_p) return { ok: false, reason: "no_context" };
  let _pre = String(_preset || "defense").trim().toLowerCase();
  if (_pre !== "defense" && _pre !== "assault" && _pre !== "recovery") _pre = "defense";
  let _executed = 0;

  if (_pre === "defense") {
    if (typeof _sb_cmdOverdrive === "function") {
      let _r1 = _sb_cmdOverdrive(_srv, _lvl, _p, _pl, Boolean(_force));
      if (_r1 && _r1.ok) _executed++;
    }
    if (typeof _sb_cmdEmpDome === "function") {
      let _r2 = _sb_cmdEmpDome(_srv, _lvl, _p, _pl, Boolean(_force));
      if (_r2 && _r2.ok) _executed++;
    }
  } else if (_pre === "assault") {
    if (typeof _sb_cmdOverclock === "function") {
      let _r1 = _sb_cmdOverclock(_srv, _lvl, _p, _pl, Boolean(_force));
      if (_r1 && _r1.ok) _executed++;
    }
    if (typeof _sb_cmdFlare === "function") {
      let _r2 = _sb_cmdFlare(_srv, _lvl, _p, _pl, "strike", Boolean(_force));
      if (_r2 && _r2.ok) _executed++;
    }
  } else {
    if (typeof _sb_cmdMedevac === "function") {
      let _r1 = _sb_cmdMedevac(_srv, _lvl, _p, _pl, Boolean(_force));
      if (_r1 && _r1.ok) _executed++;
    }
    if (typeof _sb_cmdBunkerDrop === "function") {
      let _r2 = _sb_cmdBunkerDrop(_srv, _lvl, _p, _pl, Boolean(_force));
      if (_r2 && _r2.ok) _executed++;
    }
  }

  _p.putString("sb_macro_last", _pre);
  let _uses = _p.getInt("sb_macro_uses") + 1;
  _p.putInt("sb_macro_uses", _uses);
  _sb_replyTarget(_pl || _srv, "§b§l[一鍵戰術巨集 #" + _uses + "] §f執行「§e" + _pre + "§f」組合指令（成功觸發 §a" + _executed + "/2 §f項）！");
  return { ok: true, preset: _pre, executedCount: _executed, uses: _uses };
}

// 3. Auto-Broadcast Morning Battle Report
function _sb_tickMorningReport(_srv, _p, _dayNum, _tod, _isNight) {
  if (!_srv || !_p) return false;
  if (_isNight || _dayNum < 2 || _tod >= 12000) return false;
  if (!_p.getBoolean("sb_started") || _p.getBoolean("sb_paused")) return false;
  if (_p.getInt("sb_morning_report_day") === _dayNum) return false;

  _p.putInt("sb_morning_report_day", _dayNum);
  let _cnt = _p.getInt("sb_morning_reports") + 1;
  _p.putInt("sb_morning_reports", _cnt);

  let _cHp = _p.getInt("sb_core_hp");
  let _cMax = Math.max(1, _p.getInt("sb_core_max_hp"));
  let _pct = Math.round((_cHp * 100) / _cMax);
  let _ace = String(_p.getString("sb_ace_name") || "—");
  _srv.tell(
    "§6§l[Day " +
      _dayNum +
      " 晨間戰報] §f核心 §a" +
      _pct +
      "% §7| §f零破防夜 §b" +
      _p.getInt("sb_zero_breach_nights") +
      " §7| §f協同 Tier " +
      _p.getInt("sb_synergy_tier") +
      " §7| §f鑄造彈藥 " +
      _p.getInt("sb_foundry_9mm") +
      " §7| §f王牌 §e" +
      _ace
  );
  return true;
}

// 4. Auto-Emergency Core Aegis Valve
function _sb_cmdAutoAegis(_srv, _p, _pl, _sub) {
  let _mode = String(_sub || "status").trim().toLowerCase();
  if (_mode === "on") _p.putBoolean("sb_auto_aegis_enabled", true);
  else if (_mode === "off") _p.putBoolean("sb_auto_aegis_enabled", false);

  let _en = _p.getBoolean("sb_auto_aegis_enabled");
  let _tr = _p.getInt("sb_auto_aegis_triggers");
  _sb_replyTarget(_pl || _srv, "§b[核心自動神盾閥] §f狀態：" + (_en ? "§a開啟（核心<30%自動觸發神盾）" : "§7關閉") + " §7| §f累計自動觸發：§e" + _tr + " 次");
  return { ok: true, enabled: _en, triggers: _tr };
}

function _sb_tickAutoAegis(_srv, _lvl, _p, _now) {
  if (!_srv || !_lvl || !_p) return false;
  if (!_p.getBoolean("sb_auto_aegis_enabled") || _p.getBoolean("sb_paused")) return false;
  let _cHp = _p.getInt("sb_core_hp");
  let _cMax = Math.max(1, _p.getInt("sb_core_max_hp"));
  if (_cHp <= 0 || (_cHp * 10) >= (_cMax * 3)) return false;
  if (_p.getInt("sb_aegis_cd_tick") > _now) return false;

  if (typeof _sb_cmdAegis === "function") {
    let _res = _sb_cmdAegis(_srv, _lvl, _p, null, true);
    if (_res && _res.ok) {
      _p.putInt("sb_auto_aegis_triggers", _p.getInt("sb_auto_aegis_triggers") + 1);
      return true;
    }
  }
  return false;
}
