// Priority: 1
// Starfall Bastion v0.70.1 Combat Revive Protection (Mode B Patch #1/3):
// Revive grace shield & medical drone shockwave knockback (_sb_applyReviveGrace)

function _sb_v070_1_cls(name) {
  try {
    return Java.loadClass(name);
  } catch (_e) {
    return null;
  }
}

function _sb_v070_1_ensureKeys(_p) {
  if (!_p) return;
  if (!_p.contains("sb_revive_grace_saves")) _p.putInt("sb_revive_grace_saves", 0);
}

function _sb_applyReviveGrace(_srv, _lvl, _p, _pl, _isDrone) {
  if (!_pl) return { ok: false, hp: 0, pushed: 0, saves: 0 };
  if (_p) _sb_v070_1_ensureKeys(_p);
  let _targetHp = Math.min(Number(_pl.getMaxHealth() || 20), 12.0);
  try {
    if (Number(_pl.getHealth()) < _targetHp) {
      _pl.setHealth(_targetHp);
    }
  } catch (_eHp) {}

  try {
    let _MEI = _sb_v070_1_cls("net.minecraft.world.effect.MobEffectInstance");
    let _ME = _sb_v070_1_cls("net.minecraft.world.effect.MobEffects");
    if (_MEI && _ME) {
      _pl.addEffect(new _MEI(_ME.DAMAGE_RESISTANCE, 100, 3, false, true));
      _pl.addEffect(new _MEI(_ME.ABSORPTION, 160, 1, false, true));
      _pl.addEffect(new _MEI(_ME.REGENERATION, 100, 1, false, true));
      _pl.addEffect(new _MEI(_ME.MOVEMENT_SPEED, 80, 0, false, true));
    }
  } catch (_eFx) {}

  let _pushed = 0;
  if (_isDrone && _lvl) {
    try {
      let _AABB = _sb_v070_1_cls("net.minecraft.world.phys.AABB");
      let _MobCls = _sb_v070_1_cls("net.minecraft.world.entity.Mob");
      let _EnemyCls = _sb_v070_1_cls("net.minecraft.world.entity.monster.Enemy");
      let _MEI = _sb_v070_1_cls("net.minecraft.world.effect.MobEffectInstance");
      let _ME = _sb_v070_1_cls("net.minecraft.world.effect.MobEffects");
      let _px = Number(_pl.x);
      let _py = Number(_pl.y);
      let _pz = Number(_pl.z);
      if (_AABB && _MobCls) {
        let _box = new _AABB(_px - 6.5, _py - 3.0, _pz - 6.5, _px + 6.5, _py + 4.0, _pz + 6.5);
        let _mobs = _lvl.getEntitiesOfClass(_MobCls, _box);
        if (_mobs) {
          for (let _mi = 0; _mi < _mobs.size(); _mi++) {
            let _mob = _mobs.get(_mi);
            if (!_mob || !_mob.isAlive()) continue;
            if (typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_mob)) {
              continue;
            }
            let _t = _mob.tags;
            if (_t && (
              _t.contains("sb_base_guard") ||
              _t.contains("sb_hired_guard") ||
              _t.contains("sb_lane_friendly") ||
              _t.contains("sb_ct_drone") ||
              _t.contains("sb_support_mech")
            )) {
              continue;
            }
            let _hostile = (typeof _sb_isHostileMob === "function")
              ? Boolean(_sb_isHostileMob(_mob))
              : Boolean(_EnemyCls && _EnemyCls.isInstance(_mob));
            if (!_hostile) continue;
            let _dx = Number(_mob.x) - _px;
            let _dz = Number(_mob.z) - _pz;
            let _d = Math.sqrt(_dx * _dx + _dz * _dz);
            let _nx = _d > 0.08 ? (_dx / _d) : 1.0;
            let _nz = _d > 0.08 ? (_dz / _d) : 0.0;
            try {
              _mob.setDeltaMovement(_nx * 0.65, 0.30, _nz * 0.65);
              _mob.hurtMarked = true;
            } catch (_ePush) {}
            try {
              if (_mob.getTarget && _mob.getTarget() == _pl) {
                _mob.setTarget(null);
              }
            } catch (_eTgt) {}
            if (_MEI && _ME) {
              try {
                _mob.addEffect(new _MEI(_ME.MOVEMENT_SLOWDOWN, 60, 1, false, true));
                _mob.addEffect(new _MEI(_ME.GLOWING, 60, 0, false, true));
              } catch (_eMobFx) {}
            }
            _pushed++;
          }
        }
      }
      if (_srv) {
        let _sx = Math.floor(_px);
        let _sy = Math.floor(_py + 1.0);
        let _sz = Math.floor(_pz);
        _srv.runCommandSilent("particle minecraft:totem_of_undying " + _sx + " " + _sy + " " + _sz + " 1.2 0.8 1.2 0.15 24 force");
        _srv.runCommandSilent("playsound minecraft:block.beacon.activate player @a " + _sx + " " + _sy + " " + _sz + " 0.85 1.35");
      }
    } catch (_eShock) {}
  }

  let _saves = 0;
  if (_p) {
    _saves = Number(_p.getInt("sb_revive_grace_saves")) + 1;
    _p.putInt("sb_revive_grace_saves", _saves);
  }
  return {
    ok: true,
    hp: Number(_pl.getHealth()),
    pushed: _pushed,
    saves: _saves
  };
}

function _sb_getV0701Summary() {
  return {
    version: "0.70.1",
    fixes: [
      "revive_grace_shield_shockwave",
      "citadel_artillery_shrinking_ring",
      "bulk_medkit_armorplate_shop"
    ]
  };
}
