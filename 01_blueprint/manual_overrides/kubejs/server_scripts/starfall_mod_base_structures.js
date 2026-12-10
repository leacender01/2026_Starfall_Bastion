// Starfall Bastion Module: Unified Non-Grid Base Compound V2 (T0-Lv5), B1/AE2 & Power Substation
// Loaded alphabetically after starfall_bastion_core.js.

function _sb_setCreateProp(_sb_lvl, _x, _y, _z, _id, _props) {
  if (!_sb_lvl) return false;
  try {
    if (_props) _sb_lvl.getBlock(_x, _y, _z).set(_id, _props);
    else _sb_lvl.getBlock(_x, _y, _z).set(_id);
    return true;
  } catch (_eCr) {
    try {
      _sb_lvl.getBlock(_x, _y, _z).set(_id);
      return true;
    } catch (_eCr2) {
      return false;
    }
  }
}

function _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, _wx, _wy, _wz, _rot, _decoTag, _clearSky) {
  if (!_sb_srv || !_sb_lvl) return false;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man || !Array.isArray(_man.tiles) || _man.tiles.length === 0) return false;
  let _r = String(_rot || "none");
  let _sz = Array.isArray(_man.size) ? _man.size : [16, 12, 16];
  if (_clearSky) {
    let _c0 = _sb_archRotateVec(0, 0, _r);
    let _c1 = _sb_archRotateVec(_sz[0] - 1, _sz[2] - 1, _r);
    let _xMin = _wx + Math.min(_c0[0], _c1[0]);
    let _xMax = _wx + Math.max(_c0[0], _c1[0]);
    let _zMin = _wz + Math.min(_c0[1], _c1[1]);
    let _zMax = _wz + Math.max(_c0[1], _c1[1]);
    _sb_clearVolumeAir(_sb_lvl, _xMin, _xMax, _zMin, _zMax, _wy + 1, _wy + Math.min(14, Number(_sz[1] || 12) + 2));
  }
  let _sm = null;
  let _RL = null;
  let _Pos = null;
  let _SPS = null;
  let _rotEnum = null;
  try {
    _sm = _sb_lvl.getStructureManager();
    _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    _Pos = _sb_cls("net.minecraft.core.BlockPos");
    _SPS = _sb_cls("net.minecraft.world.level.levelgen.structure.templatesystem.StructurePlaceSettings");
    let _RotCls = _sb_cls("net.minecraft.world.level.block.Rotation");
    _rotEnum = (_r === "clockwise_90") ? _RotCls.CLOCKWISE_90
      : (_r === "180" ? _RotCls.CLOCKWISE_180
      : (_r === "counterclockwise_90" ? _RotCls.COUNTERCLOCKWISE_90 : _RotCls.NONE));
  } catch (_eInitSt) {
    _sm = null;
  }
  for (let _ti = 0; _ti < _man.tiles.length; _ti++) {
    let _t = _man.tiles[_ti];
    let _off = Array.isArray(_t.offset) ? _t.offset : [0, 0, 0];
    let _rotOff = _sb_archRotateVec(Number(_off[0] || 0), Number(_off[2] || 0), _r);
    let _tx = Math.floor(_wx + _rotOff[0]);
    let _ty = Math.floor(_wy + Number(_off[1] || 0));
    let _tz = Math.floor(_wz + _rotOff[1]);
    let _placedSync = false;
    if (_sm && _RL && _Pos && _SPS && _rotEnum) {
      try {
        let _opt = _sm.get(_RL.tryParse(String(_t.template)));
        if (_opt && _opt.isPresent()) {
          let _cfg = (new _SPS()).setRotation(_rotEnum).setIgnoreEntities(true);
          let _pPos = new _Pos(_tx, _ty, _tz);
          _opt.get().placeInWorld(_sb_lvl, _pPos, _pPos, _cfg, _sb_lvl.getRandom(), 50);
          _placedSync = true;
        }
      } catch (_ePlaceSync) {
        console.warn("[StarfallBastion] Synchronous structure place fallback (" + _t.template + "): " + _ePlaceSync);
      }
    }
    if (!_placedSync) {
      _sb_srv.runCommandSilent("place template " + _t.template + " " + _tx + " " + _ty + " " + _tz + " " + _r + " none 1.0 0");
    }
  }
  if (_decoTag && _sb_p && typeof _sb_registerArchDecoBoxes === "function" && Array.isArray(_man.deco_boxes)) {
    _sb_registerArchDecoBoxes(_sb_p, _decoTag, _man.deco_boxes, _wx, _wy, _wz, _r);
  }
  return true;
}

function _sb_ensureBaseLayoutJson(_sb_p, _cx, _cy, _cz) {
  if (!_sb_p) return { seed: 0, cx: _cx || 0, cy: _cy || 64, cz: _cz || 0, furnaces: [], districts: {} };
  let _lay = null;
  try {
    let _raw = String(_sb_p.getString("sb_base_layout_json") || "{}");
    if (_raw && _raw.charAt(0) === "{") _lay = JSON.parse(_raw);
  } catch (_eLay) {}
  if (!_lay || typeof _lay !== "object") _lay = {};
  if (!Number.isFinite(Number(_lay.seed))) {
    let _rel = _sb_p.contains("sb_relocate_count") ? _sb_p.getInt("sb_relocate_count") : 0;
    _lay.seed = Math.abs((Number(_cx || 0) * 73856093) ^ (Number(_cz || 0) * 19349663) ^ (_rel * 83492791)) & 0x7fffffff;
  }
  _lay.cx = Number(_cx !== undefined ? _cx : (_lay.cx || _sb_p.getInt("sb_core_x")));
  _lay.cy = Number(_cy !== undefined ? _cy : (_lay.cy || _sb_p.getInt("sb_core_y")));
  _lay.cz = Number(_cz !== undefined ? _cz : (_lay.cz || _sb_p.getInt("sb_core_z")));
  if (!Array.isArray(_lay.furnaces)) _lay.furnaces = [];
  if (!_lay.districts || typeof _lay.districts !== "object") {
    let _s = Number(_lay.seed || 0);
    _lay.districts = {
      variant: _s % 4,
      hqSign: (_s & 1) ? 1 : -1
    };
  }
  try { _sb_p.putString("sb_base_layout_json", JSON.stringify(_lay)); } catch (_ePutL) {}
  return _lay;
}

function _sb_registerBaseFurnaceCoord(_sb_p, _fx, _fy, _fz) {
  if (!_sb_p) return;
  let _lay = _sb_ensureBaseLayoutJson(_sb_p);
  let _x = Math.floor(Number(_fx)), _y = Math.floor(Number(_fy)), _z = Math.floor(Number(_fz));
  for (let _i = 0; _i < _lay.furnaces.length; _i++) {
    let _c = _lay.furnaces[_i];
    if (_c && _c[0] === _x && _c[1] === _y && _c[2] === _z) return;
  }
  _lay.furnaces.push([_x, _y, _z]);
  try { _sb_p.putString("sb_base_layout_json", JSON.stringify(_lay)); } catch (_ePutF) {}
}

function _sb_getZoneAnchor(_sb_p, _zoneKey, _fbDx, _fbDy, _fbDz) {
  let _cx = _sb_p ? _sb_p.getInt("sb_core_x") : 0;
  let _cy = _sb_p ? _sb_p.getInt("sb_core_y") : 64;
  let _cz = _sb_p ? _sb_p.getInt("sb_core_z") : 0;
  if (_sb_p && _sb_p.contains("sb_base_zones_json")) {
    try {
      let _raw = String(_sb_p.getString("sb_base_zones_json") || "");
      if (_raw && _raw.charAt(0) === "{") {
        let _obj = JSON.parse(_raw);
        let _z = _obj ? _obj[_zoneKey] : null;
        if (_z && typeof _z === "object" && _z.x !== undefined && _z.z !== undefined) {
          let _zx = Math.floor(Number(_z.x));
          let _zy = Math.floor(Number(_z.y !== undefined ? _z.y : _cy));
          let _zz = Math.floor(Number(_z.z));
          return {
            x: _zx,
            y: _zy,
            z: _zz,
            minX: _z.minX !== undefined ? Math.floor(Number(_z.minX)) : (_zx - 6),
            maxX: _z.maxX !== undefined ? Math.floor(Number(_z.maxX)) : (_zx + 6),
            minZ: _z.minZ !== undefined ? Math.floor(Number(_z.minZ)) : (_zz - 6),
            maxZ: _z.maxZ !== undefined ? Math.floor(Number(_z.maxZ)) : (_zz + 6),
            doorX: _z.doorX !== undefined ? Math.floor(Number(_z.doorX)) : _zx,
            doorY: _z.doorY !== undefined ? Math.floor(Number(_z.doorY)) : _zy,
            doorZ: _z.doorZ !== undefined ? Math.floor(Number(_z.doorZ)) : _zz,
            face: _z.face ? String(_z.face) : "south",
            silos: Array.isArray(_obj.silos) ? _obj.silos : []
          };
        }
      }
    } catch (_eZa) {}
  }
  let _fx = _cx + Math.floor(Number(_fbDx || 0));
  let _fy = _cy + Math.floor(Number(_fbDy || 0));
  let _fz = _cz + Math.floor(Number(_fbDz || 0));
  return {
    x: _fx,
    y: _fy,
    z: _fz,
    minX: _fx - 6,
    maxX: _fx + 6,
    minZ: _fz - 6,
    maxZ: _fz + 6,
    doorX: _fx,
    doorY: _fy,
    doorZ: _fz,
    face: "south",
    silos: []
  };
}

function _sb_activateCelesTechMultiblock(_sb_lvl, _x, _y, _z, _lv, _isReactor) {
  if (!_sb_lvl) return false;
  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _Reg = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _IS = _sb_cls("net.minecraft.world.item.ItemStack");
    let _BSP = _sb_cls("net.minecraft.world.level.block.state.properties.BlockStateProperties");
    let _Blocks = _sb_cls("net.minecraft.world.level.block.Blocks");
    let _bx = Math.floor(_x);
    let _by = Math.floor(_y);
    let _bz = Math.floor(_z);
    let _pos = new _Pos(_bx, _by, _bz);
    let _rad = _isReactor ? 4 : 1;
    let _cMinX = (_bx - _rad) >> 4;
    let _cMaxX = (_bx + _rad) >> 4;
    let _cMinZ = (_bz - _rad) >> 4;
    let _cMaxZ = (_bz + _rad) >> 4;
    for (let _cx = _cMinX; _cx <= _cMaxX; _cx++) {
      for (let _cz = _cMinZ; _cz <= _cMaxZ; _cz++) {
        try {
          if (typeof _sb_lvl.setChunkForced === "function") {
            _sb_lvl.setChunkForced(_cx, _cz, true);
          }
          if (typeof _sb_lvl.getChunk === "function") {
            _sb_lvl.getChunk(_cx, _cz);
          }
        } catch (_eChunk) {}
      }
    }
    if (!_isReactor) {
      _sb_lvl.getBlock(_pos.getX(), _pos.getY() + 1, _pos.getZ()).set("minecraft:air");
      let _st = _sb_lvl.getBlockState(_pos);
      _st.getBlock().setPlacedBy(_sb_lvl, _pos, _st, null, _IS.EMPTY);
      return true;
    }
    let _stR = _sb_lvl.getBlockState(_pos);
    let _beR = _sb_lvl.getBlockEntity(_pos);
    if (!_beR) return false;
    let _facingR = (_BSP && _stR.hasProperty(_BSP.HORIZONTAL_FACING))
      ? _stR.getValue(_BSP.HORIZONTAL_FACING)
      : _beR.frente();
    let _mbR = _beR.formaDeEstructura();
    let _structLv = Math.max(1, Math.min(5, Number(_lv || 4)));
    let _wallRl = _RL.tryParse("celestech:machine_structure_" + _structLv);
    let _wallBlk = (_wallRl && _Reg.BLOCK.containsKey(_wallRl)) ? _Reg.BLOCK.get(_wallRl) : null;
    if ((!_wallBlk || _wallBlk === _Blocks.AIR) && _RL) {
      let _fbRl = _RL.tryParse("celestech:machine_structure_4");
      if (_fbRl && _Reg.BLOCK.containsKey(_fbRl)) _wallBlk = _Reg.BLOCK.get(_fbRl);
    }
    if (_mbR && _wallBlk && _wallBlk !== _Blocks.AIR) {
      _mbR.construir(_sb_lvl, _pos, _facingR, _wallBlk.defaultBlockState());
    }
    try {
      if (typeof _beR.volumenModelo === "function") {
        let _volList = _beR.volumenModelo();
        if (_volList) {
          for (let _vi = 0; _vi < _volList.size(); _vi++) {
            let _vp = _volList.get(_vi);
            if (!_vp) continue;
            if (_vp.getX() === _bx && _vp.getY() === _by && _vp.getZ() === _bz) continue;
            let _vst = _sb_lvl.getBlockState(_vp);
            if (_vst && !_vst.isAir()) {
              if (_vst.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _vp);
              _sb_lvl.setBlock(_vp, _Blocks.AIR.defaultBlockState(), 50);
            }
          }
        }
      }
    } catch (_eVolClr) {}
    _beR.comprobarEstructura();
    _beR.setChanged();
    let _formed = (typeof _beR.isFormado === "function") ? Boolean(_beR.isFormado()) : true;
    if (!_formed) {
      try {
        let _srvMb = _sb_lvl.server;
        if (_srvMb && typeof _srvMb.scheduleInTicks === "function") {
          _srvMb.scheduleInTicks(2, () => {
            try {
              let _beLater = _sb_lvl.getBlockEntity(_pos);
              if (!_beLater) return;
              if (typeof _beLater.isFormado === "function" && _beLater.isFormado()) return;
              _beLater.comprobarEstructura();
              _beLater.setChanged();
            } catch (_eDeferredMb) {}
          });
        }
      } catch (_eSchedMb) {}
    }
    return _formed;
  } catch (_eCtMb) {
    console.warn("[StarfallBastion] CelesTech multiblock activation error: " + _eCtMb);
    return false;
  }
}

function _sb_buildPowerSubstationV2(_sb_srv, _sb_lvl, _sb_p, _sb_plv) {
  if (!_sb_lvl || !_sb_p) return false;
  let _lv = Math.max(1, Math.min(5, Number(_sb_plv || 1)));
  let _spec = _sb_getPowerSpec(_lv);
  let _zc = _sb_getZoneAnchor(_sb_p, "zone_c_reactor", 18, 0, -13);
  let _px = _zc.x;
  let _py = _zc.y;
  let _pz = _zc.z;

  if (_sb_srv) {
    _sb_srv.runCommandSilent("forceload add " + (_px - 8) + " " + (_pz - 8) + " " + (_px + 8) + " " + (_pz + 8));
  }

  let _rxLim = (_lv >= 4) ? 5 : 4;
  let _rzLim = (_lv >= 4) ? 4 : 3;
  _sb_gradeZonePadAndSkirt(_sb_lvl, _px - _rxLim - 1, _px + _rxLim + 1, _pz - _rzLim - 1, _pz + _rzLim + 1, _py, 10);

  if (_lv >= 4) {
    for (let _dx = -5; _dx <= 5; _dx++) {
      for (let _dz = -4; _dz <= 4; _dz++) {
        let _wx = _px + _dx;
        let _wz = _pz + _dz;
        let _isCorner = (Math.abs(_dx) === 5 && Math.abs(_dz) === 4);
        let _isEdge = (Math.abs(_dx) === 5 || Math.abs(_dz) === 4);
        _sb_safeSetBlock(_sb_lvl, _wx, _py - 1, _wz, _isEdge ? "securitycraft:reinforced_polished_blackstone_bricks" : ((Math.abs(_dz) <= 1 && Math.abs(_dx) <= 3) ? "minecraft:waxed_copper_grate" : "oritech:machine_plating_block"), "minecraft:polished_blackstone_bricks");
        if (_isCorner) {
          for (let _h = 0; _h <= 7; _h++) {
            _sb_safeSetBlock(_sb_lvl, _wx, _py + _h, _wz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
          }
        } else if (_isEdge) {
          let _isGate = (_dx === -5 && Math.abs(_dz) <= 1) || (_dz === 4 && Math.abs(_dx) <= 1);
          if (!_isGate) {
            let _isView = (Math.abs(_dx) <= 3 && Math.abs(_dz) === 4) || (_dx === 5 && Math.abs(_dz) <= 2);
            _sb_safeSetBlock(_sb_lvl, _wx, _py, _wz, "oritech:reactor_wall", "minecraft:polished_blackstone_bricks");
            for (let _hv = 1; _hv <= 3; _hv++) {
              _sb_safeSetBlock(_sb_lvl, _wx, _py + _hv, _wz, _isView ? "celestech:containment_glass" : "oritech:reactor_wall", "minecraft:tinted_glass");
            }
            for (let _hv2 = 4; _hv2 <= 5; _hv2++) {
              _sb_safeSetBlock(_sb_lvl, _wx, _py + _hv2, _wz, _isView ? "celestech:containment_glass" : "oritech:reactor_vent", "minecraft:tinted_glass");
            }
            _sb_safeSetBlock(_sb_lvl, _wx, _py + 6, _wz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
          } else {
            _sb_safeSetBlock(_sb_lvl, _wx, _py + 4, _wz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
            _sb_safeSetBlock(_sb_lvl, _wx, _py + 5, _wz, "oritech:reactor_vent", "minecraft:polished_deepslate");
            _sb_safeSetBlock(_sb_lvl, _wx, _py + 6, _wz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
          }
        }
        if (Math.abs(_dx) <= 4 && Math.abs(_dz) <= 3) {
          let _isSky = (Math.abs(_dx) <= 2 && Math.abs(_dz) <= 2);
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 7, _wz, _isSky ? "celestech:containment_glass" : "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        }
      }
    }
    let _subSpecs = [{ dx: -4, facing: "east" }, { dx: 4, facing: "west" }];
    for (let _ci = 0; _ci < _subSpecs.length; _ci++) {
      let _rcx = _px + _subSpecs[_ci].dx;
      _sb_safeSetBlock(_sb_lvl, _rcx, _py - 1, _pz, "celestech:machine_structure_" + _lv, "minecraft:polished_deepslate");
      try {
        _sb_lvl.getBlock(_rcx, _py, _pz).set("celestech:thermoelectric_generator", { facing: _subSpecs[_ci].facing });
      } catch (_eSubTg) {
        _sb_safeSetBlock(_sb_lvl, _rcx, _py, _pz, "celestech:thermoelectric_generator", "minecraft:iron_block");
      }
      _sb_lvl.getBlock(_rcx, _py + 1, _pz).set("minecraft:air");
      _sb_activateCelesTechMultiblock(_sb_lvl, _rcx, _py, _pz, _lv, false);
    }
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py, _pz, _lv >= 5 ? "celestech:superconductor_cable" : "celestech:solar_alloy_cable", "minecraft:copper_block");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py, _pz, _lv >= 5 ? "celestech:superconductor_cable" : "celestech:solar_alloy_cable", "minecraft:copper_block");
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py, _pz - 2, "celestech:containment_crystal", "minecraft:amethyst_block");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py, _pz + 2, "celestech:containment_crystal", "minecraft:amethyst_block");
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py, _pz + 2, _lv >= 5 ? "celestech:starlight_crystal" : "celestech:energy_bank", "minecraft:sea_lantern");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py, _pz - 2, _lv >= 5 ? "celestech:starlight_crystal" : "celestech:energy_bank", "minecraft:sea_lantern");

    _sb_safeSetBlock(_sb_lvl, _px, _py - 1, _pz, "celestech:machine_structure_" + _lv, "minecraft:netherite_block");
    let _coreIdR = _lv >= 5 ? "celestech:penrose_engine" : "celestech:dwarf_reactor";
    try {
      _sb_lvl.getBlock(_px, _py, _pz).set(_coreIdR, { facing: "east" });
    } catch (_eCoreR) {
      _sb_safeSetBlock(_sb_lvl, _px, _py, _pz, _coreIdR, _spec.coreBlock);
    }
    _sb_activateCelesTechMultiblock(_sb_lvl, _px, _py, _pz, _lv, true);

    _sb_safeSetBlock(_sb_lvl, _px - 3, _py + 8, _pz - 2, "celestech:solar_panel", "minecraft:daylight_detector");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py + 8, _pz - 2, "celestech:solar_panel", "minecraft:daylight_detector");
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py + 8, _pz + 2, "celestech:solar_panel", "minecraft:daylight_detector");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py + 8, _pz + 2, "celestech:solar_panel", "minecraft:daylight_detector");
    let _lampPos = [[-4, -3], [-4, 3], [4, -3], [4, 3]];
    for (let _li = 0; _li < _lampPos.length; _li++) {
      _sb_lvl.getBlock(_px + _lampPos[_li][0], _py + 2, _pz + _lampPos[_li][1]).set("minecraft:redstone_lamp", { lit: "true" });
    }
    _sb_lvl.getBlock(_px + 5, _py + 7, _pz).set("minecraft:lightning_rod");
    _sb_safeSetBlock(_sb_lvl, _px - 4, _py, _pz + 2, "celestech:security_console", "minecraft:lectern");
    _sb_safeSetBlock(_sb_lvl, _px - 4, _py + 1, _pz + 2, "oritech:tech_button", "minecraft:stone_button");
    _sb_p.putInt("sb_power_console_x", _px - 4);
    _sb_p.putInt("sb_power_console_y", _py);
    _sb_p.putInt("sb_power_console_z", _pz + 2);
    _sb_placeWallSign(_sb_srv, _sb_lvl, _px - 4, _py + 1, _pz - 2, "west", ["§b[CelesTech 反應爐大廳 Lv" + _lv + "]", "§e" + _spec.label, "§a出力: " + _spec.kw + " kW", "§7右鍵電網主控台緊急復電"]);
    if (typeof _sb_registerArchDecoBoxes === "function") {
      _sb_registerArchDecoBoxes(_sb_p, "power_plant", [[-5, -1, -4, 5, 8, 4]], _px, _py, _pz, "none");
    }
  } else {
    for (let _dx = -4; _dx <= 4; _dx++) {
      for (let _dz = -3; _dz <= 3; _dz++) {
        let _wx = _px + _dx;
        let _wz = _pz + _dz;
        let _isCorner = (Math.abs(_dx) === 4 && Math.abs(_dz) === 3);
        let _isEdge = (Math.abs(_dx) === 4 || Math.abs(_dz) === 3);
        let _isDoor = (_dx === -4 && Math.abs(_dz) <= 1) || (_dz === 3 && Math.abs(_dx) <= 1);
        _sb_safeSetBlock(_sb_lvl, _wx, _py - 1, _wz, _isEdge ? "oritech:machine_plating_block" : ((_dz === 0) ? "minecraft:waxed_copper_grate" : "minecraft:polished_deepslate"), "minecraft:polished_deepslate");
        if (_isCorner) {
          _sb_safeSetBlock(_sb_lvl, _wx, _py, _wz, "superbwarfare:steel_block", "minecraft:iron_block");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 1, _wz, "oritech:metal_girder_block", "minecraft:iron_bars");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 2, _wz, "oritech:metal_girder_block", "minecraft:iron_bars");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 3, _wz, "celestech:machine_structure_" + _lv, "minecraft:polished_deepslate");
        } else if (_isEdge && !_isDoor) {
          _sb_safeSetBlock(_sb_lvl, _wx, _py, _wz, "oritech:reactor_wall", "minecraft:polished_deepslate");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 1, _wz, (Math.abs(_dx) <= 2 || Math.abs(_dz) <= 1) ? "oritech:industrial_glass_block" : "oritech:reactor_wall", "minecraft:glass");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 2, _wz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 3, _wz, "oritech:carbon_plating_slab", "minecraft:deepslate_brick_slab");
        } else if (_isDoor) {
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 3, _wz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        }
        if (Math.abs(_dx) <= 3 && Math.abs(_dz) <= 2) {
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 4, _wz, (_dx === 0 && _dz === 0) ? "minecraft:sea_lantern" : "oritech:iron_plating_slab", "minecraft:deepslate_brick_slab");
        }
      }
    }
    _sb_lvl.getBlock(_px, _py - 1, _pz).set("minecraft:magma_block");
    try {
      _sb_lvl.getBlock(_px, _py, _pz).set("celestech:thermoelectric_generator", { facing: "south" });
    } catch (_eTgMain) {
      _sb_safeSetBlock(_sb_lvl, _px, _py, _pz, "celestech:thermoelectric_generator", "minecraft:iron_block");
    }
    _sb_lvl.getBlock(_px, _py + 1, _pz).set("minecraft:air");
    _sb_activateCelesTechMultiblock(_sb_lvl, _px, _py, _pz, _lv, false);
    if (_lv === 1) {
      try {
        _sb_lvl.getBlock(_px + 2, _py, _pz).set("celestech:thermoelectric_generator", { facing: "south" });
      } catch (_eTgAux) {
        _sb_safeSetBlock(_sb_lvl, _px + 2, _py, _pz, "celestech:thermoelectric_generator", "minecraft:copper_block");
      }
      _sb_lvl.getBlock(_px + 2, _py + 1, _pz).set("minecraft:air");
      _sb_activateCelesTechMultiblock(_sb_lvl, _px + 2, _py, _pz, _lv, false);
    } else {
      _sb_safeSetBlock(_sb_lvl, _px + 2, _py, _pz, "celestech:solar_panel", "minecraft:copper_block");
      _sb_lvl.getBlock(_px + 2, _py + 1, _pz).set("minecraft:sea_lantern");
    }
    _sb_safeSetBlock(_sb_lvl, _px - 2, _py, _pz, "celestech:energy_bank", "minecraft:iron_block");
    if (_lv >= 3) {
      _sb_safeSetBlock(_sb_lvl, _px - 2, _py + 1, _pz, "celestech:energy_bank", "minecraft:iron_block");
    }
    _sb_safeSetBlock(_sb_lvl, _px - 2, _py, _pz - 2, _lv >= 3 ? "celestech:solar_alloy_cable" : "celestech:steel_cable", "minecraft:copper_block");
    _sb_safeSetBlock(_sb_lvl, _px + 2, _py + 1, _pz - 2, "minecraft:lightning_rod", "minecraft:lightning_rod");
    if (_lv >= 2) {
      _sb_safeSetBlock(_sb_lvl, _px - 1, _py + 5, _pz - 1, "celestech:solar_panel", "minecraft:daylight_detector");
      _sb_safeSetBlock(_sb_lvl, _px + 1, _py + 5, _pz + 1, "celestech:solar_panel", "minecraft:daylight_detector");
    }
    if (_lv >= 3) {
      _sb_safeSetBlock(_sb_lvl, _px - 3, _py, _pz - 2, "celestech:containment_crystal", "minecraft:sea_lantern");
      _sb_safeSetBlock(_sb_lvl, _px - 1, _py + 5, _pz + 1, "celestech:solar_panel", "minecraft:daylight_detector");
      _sb_safeSetBlock(_sb_lvl, _px + 1, _py + 5, _pz - 1, "celestech:solar_panel", "minecraft:daylight_detector");
    }
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py, _pz + 2, "celestech:security_console", "minecraft:lectern");
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py + 1, _pz + 2, "oritech:tech_button", "minecraft:stone_button");
    _sb_p.putInt("sb_power_console_x", _px - 3);
    _sb_p.putInt("sb_power_console_y", _py);
    _sb_p.putInt("sb_power_console_z", _pz + 2);
    _sb_placeWallSign(_sb_srv, _sb_lvl, _px - 3, _py, _pz - 2, "west", ["§b[CelesTech 電廠 Lv" + _lv + "]", "§e" + _spec.label, "§a出力: " + _spec.kw + " kW", "§7右鍵電網主控台緊急復電"]);
    if (typeof _sb_registerArchDecoBoxes === "function") {
      _sb_registerArchDecoBoxes(_sb_p, "power_plant", [[-4, -1, -3, 4, 5, 3]], _px, _py, _pz, "none");
    }
  }

  _sb_p.putInt("sb_power_x", _px);
  _sb_p.putInt("sb_power_y", _py);
  _sb_p.putInt("sb_power_z", _pz);
  _sb_p.putInt("sb_power_lv", _lv);
  _sb_p.putInt("sb_slot_lv_power_grid", _lv);
  if (typeof _sb_syncBaseSlotsJson === "function") _sb_syncBaseSlotsJson(_sb_p);
  _sb_p.putInt("sb_power_built_lv", _lv);
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_setPowerLamps(_sb_lvl, _sb_p, true);
  _sb_clearPlayerBlockMarksInBox(_sb_p, _px - 6, _py - 3, _pz - 6, _px + 6, _py + 8, _pz + 6);
  _sb_syncBasePowerCapacity(_sb_p, 0);
  return true;
}

function _sb_syncBasePowerCapacity(_sb_p, _optTick) {
  if (!_sb_p) return { maxKw: 250, loadKw: 0, overloaded: false, isOnline: true };
  let _plv = Math.max(0, Number(_sb_p.getInt("sb_power_lv") || 0));
  let _builtLv = Math.max(0, Number(_sb_p.getInt("sb_power_built_lv") || 0));
  let _blkUntil = Number(_sb_p.getInt("sb_power_blackout_until") || 0);
  let _tick = Number(_optTick !== undefined ? _optTick : 0);
  let _isOnline = (_builtLv <= 0) || (_blkUntil === 0 || _tick >= _blkUntil);
  let _pSpecCap = (typeof _sb_getPowerSpec === "function") ? _sb_getPowerSpec(_plv) : { kw: 0 };
  let _maxKw = Math.max(250, Number(_pSpecCap.kw || 0) + (_builtLv > 0 ? 0 : 250));
  let _loadKw = Math.max(0, (_builtLv > 0 ? 15 : 0) + (_plv * 8));
  if (_sb_p.getBoolean("sb_mffs_shield_built")) _loadKw += 45;
  if (_sb_p.getBoolean("sb_b1_built")) _loadKw += 25;
  if (_sb_p.getBoolean("sb_vehicle_unlocked")) _loadKw += 35;
  if (_sb_p.getBoolean("sb_ct_shipyard_built")) _loadKw += 90;
  let _turCount = 0;
  try { _turCount = Math.max(0, _sb_p.getInt("sb_turret_lv")) * 12; } catch (_eTc) {}
  _loadKw += _turCount;
  let _isOverloaded = (_loadKw > _maxKw) || !_isOnline;
  _sb_p.putInt("sb_power_max_kw", _maxKw);
  _sb_p.putInt("sb_power_load_kw", _loadKw);
  _sb_p.putBoolean("sb_power_overloaded", _isOverloaded);
  return { maxKw: _maxKw, loadKw: _loadKw, overloaded: _isOverloaded, isOnline: _isOnline };
}

function _sb_repairPowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_pl) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _nowTick = Number(_sb_srv.tickCount || 0);
  let _wasDown = _sb_p.getInt("sb_power_blackout_until") > _nowTick || _sb_p.getInt("sb_power_blackout_until") > 0;
  if (_sb_p.getInt("sb_power_lv") <= 0 && !_wasDown) {
    if (_sb_pl) _sb_pl.tell("§e[基地電網 Lv0] §f尚未建置發電廠，請至基地控制台解鎖「Lv1 應急柴油發電站」！");
    return false;
  }
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_p.putBoolean("sb_ion_storm_active", false);
  if (_sb_p.getInt("sb_power_built_lv") > 0) {
    _sb_setPowerLamps(_sb_lvl, _sb_p, true);
  }
  _sb_syncBasePowerCapacity(_sb_p, _nowTick);
  if (typeof _sb_syncAllPlacedTurretsPowerAndStats === "function") {
    _sb_syncAllPlacedTurretsPowerAndStats(_sb_srv, _sb_lvl, _sb_p, _nowTick, true);
  }
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _px + " " + _py + " " + _pz + " 0.95 1.25");
  _sb_srv.runCommandSilent("particle minecraft:electric_spark " + (_px + 0.5) + " " + (_py + 1.2) + " " + (_pz + 0.5) + " 0.8 0.8 0.8 0.15 20 force");
  let _who = _sb_pl ? String(_sb_pl.scoreboardName) : "系統";
  let _spec = _sb_getPowerSpec(Math.max(1, _sb_p.getInt("sb_power_lv")));
  if (_wasDown) {
    _sb_srv.tell("§a§l[電網緊急重啟完成] §f" + _who + " 於電網主控台手動重啟了「§e" + _spec.label + " Lv" + _spec.lv + "§f」（" + _spec.kw + " kW），MFFS 護盾與防衛砲塔已提前恢復供電！");
  } else if (_sb_pl) {
    _sb_pl.tell("§b[基地電網 Lv" + _spec.lv + "] §f" + _spec.label + "（" + _spec.kw + " kW）| 狀態：§a正常供電中");
  }
  return true;
}

function _sb_tickBasePowerGrid(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_dayNum, _sb_isNight) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _blkUntil = _sb_p.getInt("sb_power_blackout_until");
  if (_blkUntil > 0 && _sb_tick >= _blkUntil) {
    _sb_p.putInt("sb_power_blackout_until", 0);
    _sb_p.putInt("sb_power_hp", 100);
    _sb_p.putBoolean("sb_ion_storm_active", false);
    if (_sb_p.getInt("sb_power_built_lv") > 0) {
      _sb_setPowerLamps(_sb_lvl, _sb_p, true);
    }
    _sb_srv.tell("§a§l[電網自動復電] §f離子電磁干擾消退，基地電網核心、MFFS 力場護盾與自動防衛砲塔已自動恢復供電！");
    _blkUntil = 0;
  }
  let _capInfo = _sb_syncBasePowerCapacity(_sb_p, _sb_tick);
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) {
    return;
  }

  let _plv = Math.max(0, _sb_p.getInt("sb_power_lv"));
  if (_plv <= 0) return;
  let _isOnline = (_blkUntil === 0 || _sb_tick >= _blkUntil);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));

  _capInfo = _sb_syncBasePowerCapacity(_sb_p, _sb_tick);
  let _maxKw = _capInfo.maxKw;
  let _loadKw = _capInfo.loadKw;
  let _feThrottle = (_loadKw > _maxKw) ? 0.40 : 1.0;
  if (_isOnline && (_loadKw > _maxKw) && (_sb_tick % 200) === 0 && !_sb_p.getBoolean("sb_paused")) {
    _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e[電網超載節流] §f基地負載 §c" + _loadKw + " kW §f超過電廠容量 §e" + _maxKw + " kW§f，供電已節流至 40%！請升級電廠。");
  }

  if (_isOnline) {
    try {
      let _BridgeFe = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _pSpecFe = _sb_getPowerSpec(_plv);
      let _pxFe = _sb_p.getInt("sb_power_x");
      let _pyFe = _sb_p.getInt("sb_power_y");
      let _pzFe = _sb_p.getInt("sb_power_z");
      _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _pxFe, _pyFe, _pzFe, 14, Math.max(100, Math.round(_pSpecFe.kw * 20 * _feThrottle)));
      if (_sb_p.getBoolean("sb_mffs_shield_built")) {
        let _mffsA = _sb_getZoneAnchor(_sb_p, "mffs_projector", 21, 0, -16);
        _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _mffsA.x, _mffsA.y, _mffsA.z, 5, Math.max(50, Math.round(_pSpecFe.kw * 10 * _feThrottle)));
      }
      if (_sb_p.getBoolean("sb_vehicle_unlocked")) {
        let _garA = _sb_getZoneAnchor(_sb_p, "zone_d_hangar", 17, 0, 15);
        _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _garA.x, _garA.y, _garA.z, 6, Math.max(50, Math.round(_pSpecFe.kw * 10 * _feThrottle)));
      }
    } catch (_eFePush) {}
  }

  if (_isOnline && (_sb_tick % 20) === 0) {
    let _pxV = _sb_p.getInt("sb_power_x");
    let _pyV = _sb_p.getInt("sb_power_y");
    let _pzV = _sb_p.getInt("sb_power_z");
    if (_plv >= 4) {
      _sb_srv.runCommandSilent("particle minecraft:end_rod " + (_pxV + 0.5) + " " + (_pyV + 1.8) + " " + (_pzV + 0.5) + " 1.6 0.9 1.1 0.02 10");
      _sb_srv.runCommandSilent("particle minecraft:soul_fire_flame " + (_pxV + 0.5) + " " + (_pyV + 1.2) + " " + (_pzV + 0.5) + " 2.0 0.6 0.8 0.02 8");
    } else {
      _sb_srv.runCommandSilent("particle minecraft:electric_spark " + (_pxV + 0.5) + " " + (_pyV + 1.4) + " " + (_pzV + 0.5) + " 1.0 0.6 0.8 0.04 6");
      _sb_srv.runCommandSilent("particle minecraft:flame " + (_pxV + 0.5) + " " + (_pyV + 0.8) + " " + (_pzV + 0.5) + " 0.4 0.3 0.4 0.01 4");
    }
  }

  if (_isOnline && _plv >= 2 && _sb_srv.players) {
    let _pxB = _sb_p.getInt("sb_power_x");
    let _pyB = _sb_p.getInt("sb_power_y");
    let _pzB = _sb_p.getInt("sb_power_z");
    let _pgDone = false;
    try {
      let _HPpg = _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
      if (_HPpg) {
        _HPpg.tickPowerPlantBuffsAndZap(_sb_srv, _sb_lvl, _cx, _cz, _wallR, _plv, _pxB, _pyB, _pzB);
        _pgDone = true;
      }
    } catch (_eJavaPg) {}
    if (!_pgDone) {
      let _MobEff = _sb_cls("net.minecraft.world.effect.MobEffectInstance");
      let _MobEffs = _sb_cls("net.minecraft.world.effect.MobEffects");
      let _range = _wallR + 14;
      for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
        let _pl = _sb_srv.players.get(_pi);
        if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
        if (Math.abs(Number(_pl.x) - _cx) <= _range && Math.abs(Number(_pl.z) - _cz) <= _range) {
          try { _pl.addEffect(new _MobEff(_MobEffs.DIG_SPEED, 100, (_plv >= 5 ? 1 : 0), true, false)); } catch (_eH) {}
          if (_plv >= 3) {
            try { _pl.addEffect(new _MobEff(_MobEffs.DAMAGE_RESISTANCE, 100, 0, true, false)); } catch (_eRes) {}
          }
          if (_plv >= 4) {
            try { _pl.addEffect(new _MobEff(_MobEffs.MOVEMENT_SPEED, 100, 0, true, false)); } catch (_eSpd) {}
          }
          if (_plv >= 5) {
            try { _pl.addEffect(new _MobEff(_MobEffs.DAMAGE_BOOST, 100, 0, true, false)); } catch (_eStr) {}
          }
        }
      }
      if (_plv >= 5) {
        let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
        let _zBox = new _AABB(_pxB - 4.5, _pyB - 1, _pzB - 4.5, _pxB + 4.5, _pyB + 4, _pzB + 4.5);
        let _zList = _sb_lvl.getEntitiesWithin(_zBox);
        for (let _zi = 0; _zi < _zList.size(); _zi++) {
          let _ze = _zList.get(_zi);
          if (_ze && _ze.isAlive() && _sb_isHostileEnemy(_ze) && !_sb_isFriendlyDefender(_ze)) {
            try { _ze.attack(_sb_lvl.damageSources().magic(), 4.0); } catch (_eZp) {}
          }
        }
      }
    }
  }
}

function _sb_repairFortressGates(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wallLv) {
  let _srv = _sb_lvl ? _sb_lvl.server : null;
  if (_srv && _srv.persistentData) {
    _sb_repairAllBaseDefenses(_srv, _sb_lvl, _srv.persistentData);
  }
}

function _sb_upgradeCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wlv) {
  if (!_sb_lvl) return;
  let _lv = Math.max(0, Math.min(5, Number(_sb_wlv || 0)));
  _sb_lvl.getBlock(_sb_cx, _sb_cy, _sb_cz).set("minecraft:beacon");
  if (_lv >= 2) {
    let _cOffs = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
    for (let _ci = 0; _ci < _cOffs.length; _ci++) {
      let _px = _sb_cx + _cOffs[_ci][0];
      let _pz = _sb_cz + _cOffs[_ci][1];
      _sb_safeSetBlock(_sb_lvl, _px, _sb_cy - 1, _pz, "oritech:machine_plating_block", "minecraft:polished_deepslate");
      _sb_safeSetBlock(_sb_lvl, _px, _sb_cy, _pz, _lv >= 4 ? "oritech:carbon_plating_block" : "oritech:metal_beam_block", "superbwarfare:steel_block");
      _sb_safeSetBlock(_sb_lvl, _px, _sb_cy + 1, _pz, "ae2:quartz_vibrant_glass", "minecraft:sea_lantern");
      if (_lv >= 4) {
        _sb_safeSetBlock(_sb_lvl, _px, _sb_cy + 2, _pz, "celestech:surveillance_beacon", "minecraft:sea_lantern");
      }
    }
  }
  if (_lv >= 3) {
    let _eOffs = [[-2, 0], [2, 0], [0, -2], [0, 2]];
    for (let _ei = 0; _ei < _eOffs.length; _ei++) {
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _eOffs[_ei][0], _sb_cy - 1, _sb_cz + _eOffs[_ei][1], "minecraft:waxed_copper_grate", "minecraft:polished_deepslate");
    }
  }
  if (_lv >= 5) {
    for (let _rx = -2; _rx <= 2; _rx++) {
      for (let _rz = -2; _rz <= 2; _rz++) {
        let _r = Math.max(Math.abs(_rx), Math.abs(_rz));
        if (_r !== 2) continue;
        let _isC = (Math.abs(_rx) === 2 && Math.abs(_rz) === 2);
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _rx, _sb_cy + 5, _sb_cz + _rz, _isC ? "oritech:energite_block" : "oritech:accelerator_ring", "oritech:carbon_plating_block");
        if (!_isC) {
          _sb_safeSetBlock(_sb_lvl, _sb_cx + _rx, _sb_cy + 6, _sb_cz + _rz, "celestech:containment_glass", "ae2:quartz_vibrant_glass");
        }
      }
    }
  }
}

function _sb_getWallRadius(_sb_wlv) {
  let _k = Math.max(0, Math.min(5, Number(_sb_wlv || 0)));
  return ({ 0: 24, 1: 32, 2: 40, 3: 50, 4: 60, 5: 70 })[_k] || 24;
}

function _sb_getBasePolyProfile(_sb_p, _sb_wallR) {
  let _r = Math.max(24, Number(_sb_wallR || 24));
  let _seed = 1337;
  if (_sb_p) {
    try {
      let _rawL = String(_sb_p.getString("sb_base_layout_json") || "{}");
      if (_rawL && _rawL.charAt(0) === "{") {
        let _objL = JSON.parse(_rawL);
        if (_objL && Number.isFinite(Number(_objL.seed))) _seed = Math.abs(Math.floor(Number(_objL.seed)));
      } else {
        let _cx = _sb_p.getInt("sb_core_x");
        let _cz = _sb_p.getInt("sb_core_z");
        let _rel = _sb_p.contains("sb_relocate_count") ? _sb_p.getInt("sb_relocate_count") : 0;
        _seed = Math.abs((_cx * 73856093) ^ (_cz * 19349663) ^ (_rel * 83492791)) & 0x7fffffff;
      }
    } catch (_ePolyS) {}
  }
  let _verts = [];
  let _baseAngles = [-Math.PI * 0.875, -Math.PI * 0.625, -Math.PI * 0.375, -Math.PI * 0.125, Math.PI * 0.125, Math.PI * 0.375, Math.PI * 0.625, Math.PI * 0.875];
  let _maxExt = _r;
  for (let _vi = 0; _vi < 8; _vi++) {
    let _h = Math.abs((_seed * (37 + _vi * 19)) ^ (_r * 131 + _vi * 977)) & 0x7fffffff;
    let _angJit = ((((_h % 100) / 100.0) - 0.5) * 0.10);
    let _radMult = (_vi % 2 === 0) ? (0.98 + ((_h >> 4) % 9) * 0.01) : (0.94 + ((_h >> 7) % 11) * 0.01);
    let _vr = Math.round(_r * _radMult);
    let _ang = _baseAngles[_vi] + _angJit;
    let _vx = Math.round(Math.cos(_ang) * _vr);
    let _vz = Math.round(Math.sin(_ang) * _vr);
    if (Math.abs(_vx) > _maxExt) _maxExt = Math.abs(_vx);
    if (Math.abs(_vz) > _maxExt) _maxExt = Math.abs(_vz);
    _verts.push([_vx, _vz]);
  }
  return { r: _r, maxExtent: _maxExt + 2, verts: _verts };
}

function _sb_isInsideBasePoly(_dx, _dz, _poly) {
  if (_poly && Array.isArray(_poly.verts) && _poly.verts.length >= 3) {
    return _sb_pointInPolygon2D(_dx, _dz, _poly.verts);
  }
  let _r = _poly ? Number(_poly.r || 24) : 24;
  return Math.abs(_dx) <= _r && Math.abs(_dz) <= _r;
}

function _sb_isOnBasePolyWall(_dx, _dz, _poly) {
  if (!_sb_isInsideBasePoly(_dx, _dz, _poly)) return false;
  for (let _ox = -1; _ox <= 1; _ox++) {
    for (let _oz = -1; _oz <= 1; _oz++) {
      if (_ox === 0 && _oz === 0) continue;
      if (!_sb_isInsideBasePoly(_dx + _ox, _dz + _oz, _poly)) return true;
    }
  }
  return false;
}

function _sb_isOnBasePolySpikeRing(_dx, _dz, _poly) {
  if (_sb_isInsideBasePoly(_dx, _dz, _poly)) return false;
  return (
    _sb_isInsideBasePoly(_dx - 1, _dz, _poly) ||
    _sb_isInsideBasePoly(_dx + 1, _dz, _poly) ||
    _sb_isInsideBasePoly(_dx, _dz - 1, _poly) ||
    _sb_isInsideBasePoly(_dx, _dz + 1, _poly)
  );
}

function _sb_getBasePolyCornerAnchors(_poly) {
  if (_poly && Array.isArray(_poly.verts) && _poly.verts.length >= 4) {
    return _poly.verts.slice(0);
  }
  let _r = _poly ? Number(_poly.r || 24) : 24;
  return [[-_r, -_r], [_r, -_r], [_r, _r], [-_r, _r]];
}

var _SB_PERIM_DIRS = ["north", "east", "south", "west"];
var _SB_PERIM_DIR_ZH = { north: "北向", east: "東向", south: "南向", west: "西向" };
var _SB_BASE_SLOT_DEFS = {
  power_grid:  { id: "power_grid",  zh: "電網核心",       zone: "zone_c_reactor",      arch: "reactor_plant",        maxLv: 5 },
  armory:      { id: "armory",      zh: "兵工廠＆軍械翼", zone: "zone_b_armory",       arch: "arms_logistics",       maxLv: 5 },
  medbay:      { id: "medbay",      zh: "野戰醫療艙",     zone: "zone_e_medbay_comms", arch: "field_hospital",       maxLv: 5 },
  hangar:      { id: "hangar",      zh: "重裝載具機庫",   zone: "zone_d_hangar",       arch: "airpad_radar",         maxLv: 5 },
  b1_storage:  { id: "b1_storage",  zh: "B1 中樞倉儲",    zone: "b1_ae2",              arch: "ae2_logistics_center", maxLv: 3 },
  mffs_shield: { id: "mffs_shield", zh: "MFFS 力場護盾",  zone: "mffs_projector",      arch: "reactor_plant",        maxLv: 5 },
  turret_net:  { id: "turret_net",  zh: "自動砲塔網",     zone: "zone_a_core",         arch: "command_hub",          maxLv: 3 }
};

function _sb_classifyPerimeterDir(_dx, _dz) {
  let _ang = Math.atan2(Number(_dz), Number(_dx));
  let _bearings = [
    { dir: "north", a: -1.65 },
    { dir: "east",  a:  0.14 },
    { dir: "south", a:  1.42 },
    { dir: "west",  a: -3.00 }
  ];
  let _bestDir = "north";
  let _bestDiff = 999.0;
  for (let _i = 0; _i < _bearings.length; _i++) {
    let _df = Math.abs(_ang - _bearings[_i].a);
    while (_df > Math.PI) _df = Math.abs(_df - Math.PI * 2.0);
    if (_df < _bestDiff) {
      _bestDiff = _df;
      _bestDir = _bearings[_i].dir;
    }
  }
  return _bestDir;
}

function _sb_getDirWallLv(_sb_p, _dir) {
  if (!_sb_p) return 0;
  let _baseW = Math.max(0, Math.min(5, Number(_sb_p.getInt("sb_wall_lv") || 0)));
  let _d = String(_dir || "north").toLowerCase();
  let _k = "sb_wall_lv_" + _d;
  if (_sb_p.contains(_k)) {
    return Math.max(_baseW > 0 ? 1 : 0, Math.min(5, Number(_sb_p.getInt(_k) || 0)));
  }
  return _baseW;
}

function _sb_getDirGateLv(_sb_p, _dir) {
  if (!_sb_p) return 1;
  let _baseG = Math.max(1, Math.min(4, Number(_sb_p.getInt("sb_gate_lv") || 1)));
  let _d = String(_dir || "north").toLowerCase();
  let _k = "sb_gate_lv_" + _d;
  if (_sb_p.contains(_k)) {
    return Math.max(1, Math.min(4, Number(_sb_p.getInt(_k) || _baseG)));
  }
  return _baseG;
}

function _sb_getDirGateMaxHp(_sb_p, _dir) {
  return _sb_getGateMaxHp(_sb_getDirGateLv(_sb_p, _dir));
}

function _sb_getDirBreachScale(_sb_p, _dir) {
  let _wlv = _sb_getDirWallLv(_sb_p, _dir);
  return ({ 0: 1.15, 1: 1.00, 2: 0.88, 3: 0.75, 4: 0.62, 5: 0.50 })[_wlv] || 1.00;
}

function _sb_getWallBlockForTier(_wlv) {
  let _lv = Math.max(0, Math.min(5, Number(_wlv || 0)));
  if (_lv >= 5) return "securitycraft:reinforced_polished_blackstone_bricks";
  if (_lv >= 3) return "securitycraft:reinforced_deepslate_bricks";
  if (_lv === 2) return "minecraft:deepslate_bricks";
  return "minecraft:polished_deepslate";
}

function _sb_rebuildPerimeterSector(_sb_srv, _sb_lvl, _sb_p, _targetDir) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  let _baseW = Math.max(0, _sb_p.getInt("sb_wall_lv"));
  if (_baseW <= 0) return 0;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _hqMode = _sb_p.contains("sb_hq_mode") ? String(_sb_p.getString("sb_hq_mode") || "plains").toLowerCase() : "plains";
  let _r = _sb_getWallRadius(_baseW);
  let _poly = _sb_getBasePolyProfile(_sb_p, _r);
  let _ext = _poly.maxExtent;
  let _gates = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _baseW, _sb_p) : [];
  let _secWlv = Math.max(1, _sb_getDirWallLv(_sb_p, _targetDir));
  let _wallBlk = _sb_getWallBlockForTier(_secWlv);
  let _wallTop = (_secWlv >= 4) ? 4 : 3;
  let _changed = 0;
  for (let _dx = -_ext; _dx <= _ext; _dx++) {
    for (let _dz = -_ext; _dz <= _ext; _dz++) {
      if (!_sb_isOnBasePolyWall(_dx, _dz, _poly)) continue;
      if (_sb_classifyPerimeterDir(_dx, _dz) !== _targetDir) continue;
      let _wx = _cx + _dx;
      let _wz = _cz + _dz;
      let _nearGate = false;
      for (let _gi = 0; _gi < _gates.length; _gi++) {
        if (Math.hypot(_wx - _gates[_gi].gx, _wz - _gates[_gi].gz) <= 3.1) { _nearGate = true; break; }
      }
      if (_nearGate) continue;
      let _wy = (_hqMode === "sea") ? _cy : _sb_queryBaseTerraceY(_sb_p, _wx, _wz, _cy);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _wy, _wz, true);
      _sb_safeSetBlock(_sb_lvl, _wx, _wy - 1, _wz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
      let _isRib = (Math.abs(_dx + _dz) % 6 === 0);
      for (let _h = 0; _h <= _wallTop - 1; _h++) {
        let _bId = (_isRib && _h >= 1) ? "superbwarfare:steel_block" : _wallBlk;
        _sb_safeSetBlock(_sb_lvl, _wx, _wy + _h, _wz, _bId, "minecraft:polished_deepslate");
      }
      let _cren = ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? _wallBlk : "oritech:carbon_plating_slab";
      _sb_safeSetBlock(_sb_lvl, _wx, _wy + _wallTop, _wz, _cren, "minecraft:deepslate_brick_slab");
      _changed++;
    }
  }
  if (_secWlv >= 2) {
    let _extS = _poly.maxExtent + 2;
    for (let _dxS = -_extS; _dxS <= _extS; _dxS++) {
      for (let _dzS = -_extS; _dzS <= _extS; _dzS++) {
        if (!_sb_isOnBasePolySpikeRing(_dxS, _dzS, _poly)) continue;
        if (_sb_classifyPerimeterDir(_dxS, _dzS) !== _targetDir) continue;
        let _wxS = _cx + _dxS;
        let _wzS = _cz + _dzS;
        let _nearG2 = false;
        for (let _gi2 = 0; _gi2 < _gates.length; _gi2++) {
          if (Math.hypot(_wxS - _gates[_gi2].gx, _wzS - _gates[_gi2].gz) <= 5.5) { _nearG2 = true; break; }
        }
        if (_nearG2) continue;
        let _syS = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _wxS, _wzS, _cy, 0);
        _sb_fillFoundationSkirt(_sb_lvl, _wxS, _syS, _wzS, false);
        if (_sb_isReplaceable(String(_sb_lvl.getBlock(_wxS, _syS - 1, _wzS).id))) {
          _sb_safeSetBlock(_sb_lvl, _wxS, _syS - 1, _wzS, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
        }
        let _sbk = _sb_lvl.getBlock(_wxS, _syS, _wzS);
        let _curSid = String(_sbk.id);
        if (_sb_isReplaceable(_curSid) || _curSid === "superbwarfare:barbed_wire") {
          _sbk.set(_secWlv >= 3 ? "spikyspikes:iron_spike" : "superbwarfare:barbed_wire");
        }
      }
    }
  }
  return _changed;
}

function _sb_upgradeDirectionalWall(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _dir) {
  let _d = String(_dir || "").toLowerCase();
  if (_SB_PERIM_DIRS.indexOf(_d) === -1) return false;
  let _curW = _sb_getDirWallLv(_sb_p, _d);
  if (_curW >= 5) {
    if (_sb_pl) _sb_pl.tell("§e[四向牆面] §f" + _SB_PERIM_DIR_ZH[_d] + "城牆已達最高階 Lv5（強化黑石防爆裝甲＋抗破障 50% 減傷）！");
    return false;
  }
  let _nextW = _curW + 1;
  if (_sb_p.getInt("sb_wall_lv") <= 0) {
    _sb_p.putInt("sb_wall_lv", 1);
    for (let _i = 0; _i < _SB_PERIM_DIRS.length; _i++) {
      let _od = _SB_PERIM_DIRS[_i];
      _sb_p.putInt("sb_wall_lv_" + _od, (_od === _d) ? _nextW : 1);
    }
    _sb_buildBaseCompoundV2(_sb_srv, _sb_lvl, _sb_p, 1);
  } else {
    _sb_p.putInt("sb_wall_lv_" + _d, _nextW);
    _sb_rebuildPerimeterSector(_sb_srv, _sb_lvl, _sb_p, _d);
  }
  if (typeof _sb_syncGateHologram === "function") _sb_syncGateHologram(_sb_srv, _sb_lvl, _sb_p, _d);
  let _who = (_sb_pl && _sb_pl.scoreboardName) ? String(_sb_pl.scoreboardName) : "系統";
  let _redPct = Math.round((1.0 - _sb_getDirBreachScale(_sb_p, _d)) * 100);
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _sb_p.getInt("sb_core_x") + " " + _sb_p.getInt("sb_core_y") + " " + _sb_p.getInt("sb_core_z") + " 1.0 1.05");
  _sb_srv.tell("§6§l[四向城牆獨立升級] §f" + _who + " 將「§e" + _SB_PERIM_DIR_ZH[_d] + "城牆§f」獨立強化至 §bLv" + _nextW + "§f（抗破障減傷 §a" + _redPct + "%§f）！");
  return true;
}

function _sb_upgradeDirectionalGate(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _dir) {
  let _d = String(_dir || "").toLowerCase();
  if (_SB_PERIM_DIRS.indexOf(_d) === -1) return false;
  if (_sb_p.getInt("sb_wall_lv") <= 0) {
    if (_sb_pl) _sb_pl.tell("§c[四向城門] §f請先建立至少 Lv1 外圍防線後再獨立升級防爆城門！");
    return false;
  }
  let _curG = _sb_getDirGateLv(_sb_p, _d);
  if (_curG >= 4) {
    if (_sb_pl) _sb_pl.tell("§e[四向城門] §f" + _SB_PERIM_DIR_ZH[_d] + "防爆城門已達最高階 Lv4（1400 HP＋門側尖刺）！");
    return false;
  }
  let _oldMax = _sb_getGateMaxHp(_curG);
  let _nextG = _curG + 1;
  let _newMax = _sb_getGateMaxHp(_nextG);
  _sb_p.putInt("sb_gate_lv_" + _d, _nextG);
  let _hpKey = "sb_gate_hp_" + _d;
  if (!_sb_p.contains(_hpKey)) {
    _sb_p.putInt(_hpKey, _newMax);
  } else if (_sb_p.getInt(_hpKey) === _oldMax) {
    _sb_p.putInt(_hpKey, _newMax);
  }
  let _minAllG = 4;
  for (let _i = 0; _i < _SB_PERIM_DIRS.length; _i++) {
    _minAllG = Math.min(_minAllG, _sb_getDirGateLv(_sb_p, _SB_PERIM_DIRS[_i]));
  }
  if (_minAllG > _sb_p.getInt("sb_gate_lv")) {
    _sb_p.putInt("sb_gate_lv", _minAllG);
  }
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wlv = Math.max(1, _sb_p.getInt("sb_wall_lv"));
  let _r = _sb_getWallRadius(_wlv);
  let _specs = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _sb_p) : [];
  for (let _si = 0; _si < _specs.length; _si++) {
    let _sp = _specs[_si];
    if (_sp.dir !== _d) continue;
    let _gy = (_sp.gy !== undefined) ? _sp.gy : _cy;
    let _isBr = _sb_p.contains(_hpKey) && _sb_p.getInt(_hpKey) <= 0;
    _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _cx, _gy, _cz, _r, _sp, _nextG, _isBr, false);
    if (_nextG >= 4) {
      let _ux = (_sp.dir === "east") ? 1 : (_sp.dir === "west" ? -1 : 0);
      let _uz = (_sp.dir === "south") ? 1 : (_sp.dir === "north" ? -1 : 0);
      let _px = (_sp.axis === "x") ? 1 : 0;
      let _pz = (_sp.axis === "z") ? 1 : 0;
      for (let _sd = -3; _sd <= 3; _sd += 6) {
        let _sx = _sp.gx + _px * _sd + _ux;
        let _sz = _sp.gz + _pz * _sd + _uz;
        _sb_fillFoundationSkirt(_sb_lvl, _sx, _gy, _sz, true);
        if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx, _gy - 1, _sz).id))) {
          _sb_safeSetBlock(_sb_lvl, _sx, _gy - 1, _sz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
        }
        let _sblk = _sb_lvl.getBlock(_sx, _gy, _sz);
        if (_sb_isReplaceable(String(_sblk.id))) _sblk.set("spikyspikes:iron_spike");
      }
    }
    delete _sb_gateOpenMap[_r + "_" + _d];
  }
  if (typeof _sb_syncGateHologram === "function") _sb_syncGateHologram(_sb_srv, _sb_lvl, _sb_p, _d);
  let _who = (_sb_pl && _sb_pl.scoreboardName) ? String(_sb_pl.scoreboardName) : "系統";
  _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _cx + " " + _cy + " " + _cz + " 1.0 1.2");
  _sb_srv.tell("§b§l[四向城門獨立升級] §f" + _who + " 將「§e" + _SB_PERIM_DIR_ZH[_d] + "防爆門§f」獨立換裝至 §bLv" + _nextG + "§f（耐久上限 §a" + _newMax + " HP§f）！");
  return true;
}

function _sb_getBaseSlotLv(_sb_p, _slotId) {
  if (!_sb_p) return 0;
  let _id = String(_slotId || "").toLowerCase();
  if (_id === "power_grid") return Math.max(0, Math.min(5, Number(_sb_p.getInt("sb_power_lv") || 0)));
  if (_id === "b1_storage") {
    let _ae = Math.max(Number(_sb_p.getInt("sb_ae2_lv") || 0), _sb_p.getBoolean("sb_ae2_unlocked") ? 1 : 0);
    return Math.max(0, Math.min(3, Math.max(_ae, Number(_sb_p.getInt("sb_slot_lv_b1_storage") || 0))));
  }
  if (_id === "mffs_shield") {
    let _mf = _sb_p.getBoolean("sb_mffs_shield_built") ? Math.max(1, Number(_sb_p.getInt("sb_mffs_lv") || 1)) : 0;
    return Math.max(0, Math.min(5, Math.max(_mf, Number(_sb_p.getInt("sb_slot_lv_mffs_shield") || 0))));
  }
  if (_id === "armory") {
    let _ar = Math.max(1, Number(_sb_p.getInt("sb_army_lv") || 1));
    return Math.max(1, Math.min(5, Math.max(_ar, Number(_sb_p.getInt("sb_slot_lv_armory") || 1))));
  }
  if (_id === "medbay") {
    let _md = Math.max(Number(_sb_p.getInt("sb_early_med_lv") || 0), _sb_p.getBoolean("sb_medic_unlocked") ? 2 : 0);
    return Math.max(0, Math.min(5, Math.max(_md, Number(_sb_p.getInt("sb_slot_lv_medbay") || 0))));
  }
  if (_id === "hangar") {
    let _hg = _sb_p.getBoolean("sb_vehicle_unlocked") ? 2 : (_sb_p.getBoolean("sb_engineer_unlocked") ? 1 : 0);
    return Math.max(0, Math.min(5, Math.max(_hg, Number(_sb_p.getInt("sb_slot_lv_hangar") || 0))));
  }
  if (_id === "turret_net") {
    let _tn = Math.max(Number(_sb_p.getInt("sb_turret_lv") || 0), Number(_sb_p.getInt("sb_tech_artillery_lv") || 0));
    return Math.max(0, Math.min(3, Math.max(_tn, Number(_sb_p.getInt("sb_slot_lv_turret_net") || 0))));
  }
  return 0;
}

function _sb_syncBaseSlotsJson(_sb_p) {
  if (!_sb_p) return {};
  let _out = {};
  let _keys = Object.keys(_SB_BASE_SLOT_DEFS);
  for (let _i = 0; _i < _keys.length; _i++) {
    let _k = _keys[_i];
    let _def = _SB_BASE_SLOT_DEFS[_k];
    let _lv = _sb_getBaseSlotLv(_sb_p, _k);
    _sb_p.putInt("sb_slot_lv_" + _k, _lv);
    _out[_k] = { id: _k, zh: _def.zh, lv: _lv, maxLv: _def.maxLv, zone: _def.zone, arch: _def.arch };
  }
  _sb_p.putString("sb_base_slots_json", JSON.stringify(_out));
  return _out;
}

function _sb_upgradeBaseSlot(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _slotId) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _id = String(_slotId || "").toLowerCase();
  let _def = _SB_BASE_SLOT_DEFS[_id];
  if (!_def) return false;
  let _cur = _sb_getBaseSlotLv(_sb_p, _id);
  if (_cur >= _def.maxLv) {
    if (_sb_pl) _sb_pl.tell("§e[設施槽位] §f「" + _def.zh + "」槽位已達最高等級 Lv" + _def.maxLv + "！");
    return false;
  }
  let _nxt = _cur + 1;
  let _who = (_sb_pl && _sb_pl.scoreboardName) ? String(_sb_pl.scoreboardName) : "系統";

  if (_id === "power_grid") {
    return (typeof _sb_executeUpgrade === "function") ? Boolean(_sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "power_grid")) : false;
  }
  if (_id === "b1_storage") {
    if (!_sb_p.getBoolean("sb_b1_built")) {
      _sb_buildB1BunkerV2(_sb_srv, _sb_lvl, _sb_p, _sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_y"), _sb_p.getInt("sb_core_z"));
      _sb_p.putBoolean("sb_b1_built", true);
    }
    let _aeKind = (_nxt === 1) ? "b1_ae2" : ((_nxt === 2) ? "ae2_lv2" : "ae2_lv3");
    let _okB1 = (typeof _sb_executeUpgrade === "function") ? Boolean(_sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _aeKind)) : false;
    if (_okB1) {
      _sb_p.putInt("sb_slot_lv_b1_storage", _nxt);
      _sb_syncBaseSlotsJson(_sb_p);
    }
    return _okB1;
  }
  if (_id === "mffs_shield") {
    if (_sb_p.getInt("sb_power_lv") < 1) {
      if (_sb_pl) _sb_pl.tell("§c[設施槽位] §f啟動「MFFS 力場護盾」槽位需先解鎖至少 §eLv1 電網核心§f！");
      return false;
    }
    let _okMf = (typeof _sb_buildMffsGateShield === "function") ? Boolean(_sb_buildMffsGateShield(_sb_srv, _sb_lvl, _sb_p, _sb_pl)) : false;
    if (_okMf) {
      _sb_p.putInt("sb_slot_lv_mffs_shield", _nxt);
      _sb_syncBaseSlotsJson(_sb_p);
    }
    return _okMf;
  }
  if (_id === "armory") {
    let _okAr = (typeof _sb_executeUpgrade === "function") ? Boolean(_sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "army_upgrade")) : false;
    if (!_sb_p.getBoolean("sb_gunsmith_unlocked") && typeof _sb_executeUpgrade === "function") _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "gunsmith");
    if (_nxt >= 3 && !_sb_p.getBoolean("sb_heavy_arms_unlocked") && typeof _sb_executeUpgrade === "function") _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "heavy_arms");
    _sb_p.putInt("sb_slot_lv_armory", _nxt);
    _sb_syncBaseSlotsJson(_sb_p);
    return _okAr || true;
  }
  if (_id === "medbay") {
    let _ze = _sb_getZoneAnchor(_sb_p, "zone_e_medbay_comms", -17, 0, 15);
    _sb_p.putInt("sb_slot_lv_medbay", _nxt);
    _sb_p.putBoolean("sb_early_med_tent", true);
    _sb_p.putInt("sb_early_med_lv", Math.max(_sb_p.getInt("sb_early_med_lv"), Math.min(3, _nxt)));
    _sb_safeSetBlock(_sb_lvl, _ze.x + 4, _ze.y, _ze.z + 2, "celestech:implant_table_" + Math.min(5, _nxt), "minecraft:brewing_stand");
    if (_nxt >= 2 && !_sb_p.getBoolean("sb_medic_unlocked") && typeof _sb_executeUpgrade === "function") {
      _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "medic_trader");
    }
    _sb_syncBaseSlotsJson(_sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + _ze.x + " " + _ze.y + " " + _ze.z + " 1.0 1.2");
    _sb_srv.tell("§a§l[野戰醫療艙槽位 Lv" + _nxt + "] §f" + _who + " 升級醫療艙至 §eLv" + _nxt + "§f（配置 CelesTech 第 " + _nxt + " 階義體手術台與再生力場）！");
    return true;
  }
  if (_id === "hangar") {
    let _zd = _sb_getZoneAnchor(_sb_p, "zone_d_hangar", 17, 0, 15);
    _sb_p.putInt("sb_slot_lv_hangar", _nxt);
    if (_nxt >= 1 && !_sb_p.getBoolean("sb_engineer_unlocked") && typeof _sb_executeUpgrade === "function") {
      _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "engineer");
    }
    if (_nxt >= 2 && !_sb_p.getBoolean("sb_vehicle_unlocked") && typeof _sb_executeUpgrade === "function") {
      _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "vehicle");
    }
    _sb_safeSetBlock(_sb_lvl, _zd.x - 5, _zd.y, _zd.z + 2, "automobility:auto_mechanic_table", "minecraft:crafting_table");
    _sb_safeSetBlock(_sb_lvl, _zd.x - 5, _zd.y, _zd.z + 3, "superbwarfare:charging_station", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _zd.x - 5, _zd.y, _zd.z + 4, "fcp:rearm_station", "superbwarfare:ammo_box");
    _sb_syncBaseSlotsJson(_sb_p);
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _zd.x + " " + _zd.y + " " + _zd.z + " 1.0 1.1");
    _sb_srv.tell("§6§l[重裝載具機庫槽位 Lv" + _nxt + "] §f" + _who + " 升級載具機庫至 §eLv" + _nxt + "§f（整備工位、充電站與南側車隊卸貨月台已就緒）！");
    return true;
  }
  if (_id === "turret_net") {
    if (_sb_p.getInt("sb_power_lv") < 1) {
      if (_sb_pl) _sb_pl.tell("§c[設施槽位] §f啟動「自動砲塔網」槽位需先解鎖至少 §eLv1 電網核心§f！");
      return false;
    }
    _sb_p.putInt("sb_slot_lv_turret_net", _nxt);
    _sb_p.putInt("sb_turret_lv", Math.max(_sb_p.getInt("sb_turret_lv"), _nxt));
    if (!_sb_p.getBoolean("sb_engineer_unlocked") && typeof _sb_executeUpgrade === "function") {
      _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "engineer");
    }
    if (typeof _sb_ensureBaseCbcTurrets === "function") {
      try { _sb_ensureBaseCbcTurrets(_sb_lvl, _sb_p); } catch (_eCbcSlot) {}
    }
    _sb_syncBasePowerCapacity(_sb_p, Number(_sb_srv.tickCount || 0));
    _sb_syncBaseSlotsJson(_sb_p);
    _sb_srv.tell("§c§l[自動砲塔網槽位 Lv" + _nxt + "] §f" + _who + " 升級基地自動防衛火網至 §eLv" + _nxt + "§f（連接電網供電，電網天災期間將暫時停機）！");
    return true;
  }
  return false;
}

function _sb_cmdBaseSlots(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _optSlot) {
  let _slots = _sb_syncBaseSlotsJson(_sb_p);
  if (_optSlot && _optSlot !== "status" && _optSlot !== "list") {
    return _sb_upgradeBaseSlot(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _optSlot);
  }
  let _parts = [];
  let _keys = Object.keys(_SB_BASE_SLOT_DEFS);
  for (let _i = 0; _i < _keys.length; _i++) {
    let _s = _slots[_keys[_i]];
    _parts.push("§e" + _s.zh + "§f=Lv" + _s.lv + "/" + _s.maxLv);
  }
  let _msg = "§b[主基地模組化設施槽位] §f" + _parts.join(" §7| ") + " §7(/bastion slot <槽位ID> 獨立解鎖升階)";
  if (_sb_pl && typeof _sb_pl.tell === "function") _sb_pl.tell(_msg);
  else _sb_srv.tell(_msg);
  return true;
}

function _sb_cmdDirectionalPerimeter(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _kind, _optDir) {
  if (_optDir && _optDir !== "status" && _optDir !== "list") {
    if (_kind === "gate") return _sb_upgradeDirectionalGate(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _optDir);
    return _sb_upgradeDirectionalWall(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _optDir);
  }
  let _parts = [];
  for (let _i = 0; _i < _SB_PERIM_DIRS.length; _i++) {
    let _d = _SB_PERIM_DIRS[_i];
    let _w = _sb_getDirWallLv(_sb_p, _d);
    let _g = _sb_getDirGateLv(_sb_p, _d);
    let _mhp = _sb_getDirGateMaxHp(_sb_p, _d);
    let _hp = _sb_p.contains("sb_gate_hp_" + _d) ? _sb_p.getInt("sb_gate_hp_" + _d) : _mhp;
    let _red = Math.round((1.0 - _sb_getDirBreachScale(_sb_p, _d)) * 100);
    _parts.push("§e" + _SB_PERIM_DIR_ZH[_d] + "§f:牆Lv" + _w + "(減傷" + _red + "%)/門Lv" + _g + "(" + _hp + "/" + _mhp + "HP)");
  }
  let _msg = "§6[四向牆面＆防爆城門狀態] §f" + _parts.join(" §7| ");
  if (_sb_pl && typeof _sb_pl.tell === "function") _sb_pl.tell(_msg);
  else _sb_srv.tell(_msg);
  return true;
}

function _sb_tickAutoMilitaryGates(_sb_srv, _sb_overworld, _sb_p) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  if (_sb_wlv <= 0 || !_sb_overworld) return;
  let _sb_players = _sb_srv.players;

  let _sb_nowTick = Number(_sb_srv.tickCount);
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _r = _sb_getWallRadius(_sb_wlv);
  let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
  let _HP = null;
  try { _HP = _sb_cls("com.starfall.bridge.StarfallServerHotpaths"); } catch (_eHpGate) {}

  let _hasFriendlyNearGate = function (_gxCenter, _gyCenter, _gzCenter, _yTol, _threshSq, _boxPad) {
    if (_HP) {
      try {
        return Boolean(_HP.hasFriendlyNearGate(_sb_overworld, _gxCenter, _gyCenter, _gzCenter, _yTol, _threshSq, _boxPad));
      } catch (_eHpNear) {}
    }
    if (_sb_players) {
      for (let _pi = 0; _pi < _sb_players.size(); _pi++) {
        let _pl = _sb_players.get(_pi);
        if (!_pl || _pl.isSpectator()) continue;
        if (String(_pl.level.dimension) !== "minecraft:overworld") continue;
        let _riding = false;
        try { _riding = Boolean(_pl.isPassenger && _pl.isPassenger()); } catch (_eRdg) {}
        let _effYTol = _riding ? (_yTol + 1.5) : _yTol;
        if (Math.abs(Number(_pl.y) - _gyCenter) > _effYTol) continue;
        let _effThreshSq = _riding ? Math.max(_threshSq, 11.5 * 11.5) : _threshSq;
        let _dx = Number(_pl.x) - _gxCenter;
        let _dz = Number(_pl.z) - _gzCenter;
        if ((_dx * _dx + _dz * _dz) <= _effThreshSq) return true;
      }
    }
    try {
      let _box = new _AABB(_gxCenter - _boxPad, _gyCenter - _yTol, _gzCenter - _boxPad, _gxCenter + _boxPad, _gyCenter + _yTol, _gzCenter + _boxPad);
      let _ents = _sb_overworld.getEntitiesWithin(_box);
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e || !_e.isAlive() || _e.isRemoved()) continue;
        if (_sb_isHostileEnemy(_e)) continue;
        if (!_e.tags || !(_e.tags.contains("sb_base_guard") || _e.tags.contains("sb_hired_guard") || _e.tags.contains("sb_support_mech"))) continue;
        if (Math.abs(Number(_e.y) - _gyCenter) > _yTol) continue;
        let _edx = Number(_e.x) - _gxCenter;
        let _edz = Number(_e.z) - _gzCenter;
        if ((_edx * _edx + _edz * _edz) <= _threshSq) return true;
      }
    } catch (_eGateEnt) {}
    return false;
  };

  let _specs = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _sb_wlv, _sb_p) : [];
  for (let _di = 0; _di < _specs.length; _di++) {
    let _d = _specs[_di];
    if (_sb_p.contains("sb_gate_hp_" + _d.dir) && _sb_p.getInt("sb_gate_hp_" + _d.dir) <= 0) continue;
    let _gx = _d.gx;
    let _gy = (_d.gy !== undefined) ? _d.gy : _sb_cy;
    let _gz = _d.gz;
    let _key = _r + "_" + _d.dir;

    if ((_sb_gateManualUntil[_key] || 0) > _sb_nowTick) continue;

    let _wasOpen = Boolean(_sb_gateOpenMap[_key]);
    let _threshSq = _wasOpen ? (6.4 * 6.4) : (5.2 * 5.2);
    let _shouldOpen = _hasFriendlyNearGate(_gx + 0.5, _gy, _gz + 0.5, 4.5, _threshSq, 12);

    if (_shouldOpen !== _wasOpen) {
      let _dGlvAuto = _sb_getDirGateLv(_sb_p, _d.dir);
      _sb_buildCardinalGatePortal(_sb_srv, _sb_overworld, _sb_p, _sb_cx, _gy, _sb_cz, _r, _d, _dGlvAuto, false, _shouldOpen);
      let _sndOpen = _shouldOpen ? "minecraft:block.piston.extend" : "minecraft:block.piston.contract";
      _sb_srv.runCommandSilent("playsound " + _sndOpen + " block @a " + _gx + " " + _gy + " " + _gz + " 0.75 " + (_shouldOpen ? "0.95" : "0.75"));
      _sb_gateOpenMap[_key] = _shouldOpen;
    }
  }
}

function _sb_applyGateTierToAllWalls(_sb_srv, _sb_lvl, _sb_p, _preserveBreached) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _r = _sb_getWallRadius(_sb_wlv);
  let _specs = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _sb_wlv, _sb_p) : [];
  for (let _di = 0; _di < _specs.length; _di++) {
    let _d = _specs[_di];
    let _dGlv = _sb_getDirGateLv(_sb_p, _d.dir);
    let _gy = (_d.gy !== undefined) ? _d.gy : _sb_cy;
    let _isBreached = Boolean(_preserveBreached) && _sb_p.contains("sb_gate_hp_" + _d.dir) && _sb_p.getInt("sb_gate_hp_" + _d.dir) <= 0;
    _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _gy, _sb_cz, _r, _d, _dGlv, _isBreached, false);
    if (_dGlv >= 4) {
      let _ux = (_d.dir === "east") ? 1 : (_d.dir === "west" ? -1 : 0);
      let _uz = (_d.dir === "south") ? 1 : (_d.dir === "north" ? -1 : 0);
      let _px = (_d.axis === "x") ? 1 : 0;
      let _pz = (_d.axis === "z") ? 1 : 0;
      for (let _sd = -3; _sd <= 3; _sd += 6) {
        let _sx = _d.gx + _px * _sd + _ux;
        let _sz = _d.gz + _pz * _sd + _uz;
        _sb_fillFoundationSkirt(_sb_lvl, _sx, _gy, _sz, true);
        if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx, _gy - 1, _sz).id))) {
          _sb_safeSetBlock(_sb_lvl, _sx, _gy - 1, _sz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
        }
        let _sblk = _sb_lvl.getBlock(_sx, _gy, _sz);
        if (_sb_isReplaceable(String(_sblk.id))) {
          _sblk.set("spikyspikes:iron_spike");
        }
      }
    }
  }
  _sb_gateOpenMap = {};
}

function _sb_repairAllBaseDefenses(_sb_srv, _sb_lvl, _sb_p) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return 0;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _sb_maxGateHp = _sb_getGateMaxHp(_sb_glv);
  let _sb_repaired = 0;
  let _r = _sb_getWallRadius(_sb_wlv);
  let _polyRep = _sb_getBasePolyProfile(_sb_p, _r);
  let _extRep = _polyRep.maxExtent;
  let _gates = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_sb_cx, _sb_cy, _sb_cz, _sb_wlv, _sb_p) : [];
  let _isNearGate = function (_wx, _wz) {
    for (let _gi = 0; _gi < _gates.length; _gi++) {
      if (Math.hypot(_wx - _gates[_gi].gx, _wz - _gates[_gi].gz) <= 3.5) return true;
    }
    return false;
  };
  let _wallBlk = (_sb_wlv >= 5)
    ? "securitycraft:reinforced_polished_blackstone_bricks"
    : ((_sb_wlv >= 3) ? "securitycraft:reinforced_deepslate_bricks" : ((_sb_wlv === 1) ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks"));
  let _wallTop = (_sb_wlv >= 4) ? 3 : 2;

  for (let _dx = -_extRep; _dx <= _extRep; _dx++) {
    for (let _dz = -_extRep; _dz <= _extRep; _dz++) {
      if (!_sb_isOnBasePolyWall(_dx, _dz, _polyRep)) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      if (_isNearGate(_wx, _wz)) continue;
      let _dWlvRep = Math.max(1, _sb_getDirWallLv(_sb_p, _sb_classifyPerimeterDir(_dx, _dz)));
      let _dWallBlkRep = _sb_getWallBlockForTier(_dWlvRep);
      let _dWallTopRep = (_dWlvRep >= 4) ? 3 : 2;
      let _baseY = _sb_queryBaseTerraceY(_sb_p, _wx, _wz, _sb_cy);
      for (let _wy = 0; _wy <= _dWallTopRep; _wy++) {
        let _wblk = _sb_lvl.getBlock(_wx, _baseY + _wy, _wz);
        let _bid = String(_wblk.id);
        if (_bid === "minecraft:air" || _bid === "minecraft:cave_air") {
          _wblk.set(_dWallBlkRep);
          _sb_repaired++;
        }
      }
    }
  }
  try {
    let _PB = _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData");
    if (_PB) {
      _sb_repaired += Number(_PB.repairNearbyDamagedBlocks(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _extRep + 10, 400) || 0);
    }
    let _CB = _sb_cls("com.starfall.bridge.StarfallCorridorBridge");
    if (_CB) {
      _sb_repaired += Number(_CB.restoreDestroyedBlocksInBounds(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _extRep + 10) || 0);
    }
  } catch (_eRepPb) {}

  let _gDirsRep = ["north", "south", "west", "east"];
  for (let _giR = 0; _giR < _gDirsRep.length; _giR++) {
    let _dirR = _gDirsRep[_giR];
    let _dirMaxHp = _sb_getDirGateMaxHp(_sb_p, _dirR);
    let _gK = "sb_gate_hp_" + _dirR;
    if (_sb_p.contains(_gK) && _sb_p.getInt(_gK) < _dirMaxHp) {
      _sb_p.putInt(_gK, _dirMaxHp);
      _sb_repaired++;
    } else if (!_sb_p.contains(_gK)) {
      _sb_p.putInt(_gK, _dirMaxHp);
    }
  }
  _sb_applyGateTierToAllWalls(_sb_srv, _sb_lvl, _sb_p, false);
  _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p);
  _sb_gateOpenMap = {};
  return _sb_repaired;
}

function _sb_placeOrPreserveBreachedGate(_sb_srv, _sb_lvl, _sb_p, _wx, _cy, _wz, _dFace, _wallBlk, _topDy, _capBlk, _glv) {
  let _hpKey = "sb_gate_hp_" + _dFace;
  let _isBreached = Boolean(_sb_p && _sb_p.contains(_hpKey) && _sb_p.getInt(_hpKey) <= 0);
  if (_isBreached) {
    _sb_lvl.getBlock(_wx, _cy + 1, _wz).set("minecraft:air");
    _sb_lvl.getBlock(_wx, _cy, _wz).set("minecraft:air");
    let _lintel = (_glv >= 4) ? "securitycraft:reinforced_deepslate_bricks" : _wallBlk;
    for (let _dy = 2; _dy <= _topDy; _dy++) {
      let _blk = (_dy === _topDy && _capBlk) ? _capBlk : _lintel;
      _sb_lvl.getBlock(_wx, _cy + _dy, _wz).set(_blk);
    }
  } else {
    _sb_placeMilitaryGate(_sb_srv, _sb_lvl, _wx, _cy, _wz, _dFace, _wallBlk, _topDy, _capBlk, _glv);
  }
}

function _sb_buildB1BunkerV2(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl) return;
  let _by = _sb_cy - 6;
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  for (let _dx = -8; _dx <= 8; _dx++) {
    for (let _dz = -8; _dz <= 10; _dz++) {
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isOuter = (Math.abs(_dx) === 8 || _dz === -8 || _dz === 10);
      let _floorBlk = _isOuter ? "ae2:sky_stone_brick" : ((Math.abs(_dx) === 7 || _dz === -7 || _dz === 9 || _dx === 0 || _dz === 0) ? "minecraft:polished_deepslate" : "oritech:machine_plating_block");
      _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy - 7, _wz, _floorBlk, "minecraft:deepslate_tiles");
      _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy - 8, _wz, "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
      for (let _dy = -6; _dy <= -3; _dy++) {
        let _isEastDoorB1 = (_dx === 8 && _dz >= 5 && _dz <= 7 && _dy >= -6 && _dy <= -4);
        if (_isOuter && !_isEastDoorB1) {
          let _isCol = (Math.abs(_dx) % 4 === 0 && Math.abs(_dz) % 4 === 0);
          _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + _dy, _wz, _isCol ? "oritech:carbon_plating_block" : "ae2:sky_stone_brick", "minecraft:deepslate_bricks");
        } else {
          _mp.set(_wx, _sb_cy + _dy, _wz);
          let _stB1 = _sb_lvl.getBlockState(_mp);
          if (_stB1.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _mp);
          _sb_lvl.setBlock(_mp, _n.AIR, 50);
        }
      }
      let _isLamp = ((_dx === -4 || _dx === 0 || _dx === 4) && (_dz === -4 || _dz === 0 || _dz === 4 || _dz === 8));
      _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy - 2, _wz, _isLamp ? "oritech:ceiling_light" : "minecraft:deepslate_bricks", "minecraft:sea_lantern");
    }
  }
  // Sub-surface stairwell annex strictly outside Zone A (dx = +9..+11, dz = +2..+8)
  for (let _dxA = 9; _dxA <= 11; _dxA++) {
    for (let _dzA = 2; _dzA <= 8; _dzA++) {
      let _wxA = _sb_cx + _dxA;
      let _wzA = _sb_cz + _dzA;
      let _isWallA = (_dxA === 11 || _dzA === 2 || _dzA === 8);
      _sb_safeSetBlock(_sb_lvl, _wxA, _sb_cy - 7, _wzA, "minecraft:deepslate_tiles", "minecraft:deepslate_bricks");
      _sb_safeSetBlock(_sb_lvl, _wxA, _sb_cy - 8, _wzA, "minecraft:deepslate_bricks", "minecraft:deepslate_bricks");
      for (let _dyA = -6; _dyA <= -2; _dyA++) {
        if (_isWallA) {
          _sb_safeSetBlock(_sb_lvl, _wxA, _sb_cy + _dyA, _wzA, "ae2:sky_stone_brick", "minecraft:deepslate_bricks");
        } else {
          _mp.set(_wxA, _sb_cy + _dyA, _wzA);
          let _stA1 = _sb_lvl.getBlockState(_mp);
          if (_stA1.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _mp);
          _sb_lvl.setBlock(_mp, _n.AIR, 50);
        }
      }
    }
  }
  // Stairwell tucked strictly outside Zone A at dx=+10, dz=+2..+7 under East surface hood (+9..+12)
  for (let _step = 0; _step < 6; _step++) {
    let _sz = _sb_cz + 2 + _step;
    let _sy = _sb_cy - 1 - _step;
    let _clrTop = (_step <= 4) ? (_sb_cy + 2) : (_sb_cy - 2);
    for (let _clr = _sy + 1; _clr <= _clrTop; _clr++) {
      _mp.set(_sb_cx + 10, _clr, _sz);
      let _stSt = _sb_lvl.getBlockState(_mp);
      if (_stSt.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _mp);
      _sb_lvl.setBlock(_mp, _n.AIR, 50);
    }
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 10) + " " + _sy + " " + _sz + " minecraft:polished_deepslate_stairs[facing=north]");
  }
  // West B1 Workshop (-7, by, -3..+4)
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 7, _by, _sb_cz - 3, "minecraft:crafting_table", "minecraft:crafting_table");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 7, _by, _sb_cz - 2, "minecraft:anvil", "minecraft:anvil");
  try {
    _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 1).set("minecraft:blast_furnace", { facing: "east" });
    _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz).set("minecraft:smoker", { facing: "east" });
  } catch (_eFurnB1) {}
  if (_sb_srv && _sb_srv.persistentData) {
    _sb_registerBaseFurnaceCoord(_sb_srv.persistentData, _sb_cx - 7, _by, _sb_cz - 1);
    _sb_registerBaseFurnaceCoord(_sb_srv.persistentData, _sb_cx - 7, _by, _sb_cz);
  }
  for (let _czOff = 1; _czOff <= 4; _czOff++) {
    try { _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz + _czOff).set("minecraft:chest", { facing: "east" }); } catch (_eChB1) {}
  }
  // Surface Hood at East courtyard (+9..+12, cy, +2..+8) — completely outside Zone A (cx +- 8)
  let _hx0 = _sb_cx + 9, _hx1 = _sb_cx + 12, _hz0 = _sb_cz + 2, _hz1 = _sb_cz + 8;
  _sb_clearVolumeAir(_sb_lvl, _hx0, _hx1, _hz0, _hz1, _sb_cy, _sb_cy + 4);
  for (let _hx = _hx0; _hx <= _hx1; _hx++) {
    for (let _hz = _hz0; _hz <= _hz1; _hz++) {
      let _isStairWell = (_hx === _sb_cx + 10 && _hz >= _sb_cz + 2 && _hz <= _sb_cz + 7);
      if (!_isStairWell) {
        _sb_safeSetBlock(_sb_lvl, _hx, _sb_cy - 1, _hz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
      }
      let _isSide = (_hx === _hx0 || _hx === _hx1 || _hz === _hz1);
      let _isFrontPillar = (_hz === _hz0 && _hx !== (_sb_cx + 10));
      if (_isSide || _isFrontPillar) {
        _sb_safeSetBlock(_sb_lvl, _hx, _sb_cy, _hz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _hx, _sb_cy + 1, _hz, (_hz >= _hz0 + 1 && _hz <= _hz1 - 1 && (_hx === _hx0 || _hx === _hx1)) ? "ae2:quartz_glass" : "oritech:iron_plating_block", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _hx, _sb_cy + 2, _hz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
      }
      _sb_safeSetBlock(_sb_lvl, _hx, _sb_cy + 3, _hz, (_hx === _sb_cx + 10 && (_hz === _sb_cz + 3 || _hz === _sb_cz + 6)) ? "oritech:ceiling_light" : "oritech:carbon_plating_slab", "minecraft:polished_deepslate_slab");
    }
  }
  _sb_safeSetBlock(_sb_lvl, _sb_cx + 10, _sb_cy + 2, _hz0, "oritech:iron_plating_block", "minecraft:polished_deepslate");
  _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 10, _sb_cy + 2, _hz0 - 1, "north", ["§e[B1 地下堡壘]", "§fAE2 終端機房", "§7工坊 / 儲藏倉庫", ""]);
}

function _sb_buildB1AE2Room(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  if (!_sb_p.getBoolean("sb_b1_built")) {
    _sb_buildB1BunkerV2(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz);
    _sb_p.putBoolean("sb_b1_built", true);
  }
  let _b1 = _sb_getZoneAnchor(_sb_p, "b1_ae2", -1, -6, -6);
  let _dx = _b1.x;
  let _by = _b1.y;
  let _bz = _b1.z;
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  for (let _ax = -4; _ax <= 2; _ax++) {
    for (let _az = 0; _az <= 2; _az++) {
      _sb_safeSetBlock(_sb_lvl, _dx + _ax, _by - 1, _bz + _az, "ae2:sky_stone_block", "minecraft:polished_deepslate");
      for (let _ay = 0; _ay <= 3; _ay++) {
        _mp.set(_dx + _ax, _by + _ay, _bz + _az);
        let _stAe = _sb_lvl.getBlockState(_mp);
        if (_stAe.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _mp);
        _sb_lvl.setBlock(_mp, _n.AIR, 50);
      }
    }
  }
  for (let _ay = 0; _ay <= 3; _ay++) {
    _sb_safeSetBlock(_sb_lvl, _dx - 4, _by + _ay, _bz, "ae2:quartz_glass", "minecraft:glass");
    _sb_safeSetBlock(_sb_lvl, _dx - 4, _by + _ay, _bz + 1, "ae2:quartz_glass", "minecraft:glass");
    _sb_safeSetBlock(_sb_lvl, _dx + 2, _by + _ay, _bz, "ae2:quartz_glass", "minecraft:glass");
    _sb_safeSetBlock(_sb_lvl, _dx + 2, _by + _ay, _bz + 1, "ae2:quartz_glass", "minecraft:glass");
  }
  for (let _ax2 = -3; _ax2 <= 1; _ax2++) {
    _sb_safeSetBlock(_sb_lvl, _dx + _ax2, _by + 3, _bz + 1, "ae2:quartz_glass", "minecraft:glass");
  }

  let _aePowered = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= Number(_sb_srv.tickCount));
  let _aeInitFeed = _aePowered
    ? "ae2:energy_acceptor"
    : "ae2:crystal_resonance_generator";
  _sb_safeSetBlock(_sb_lvl, _dx - 3, _by, _bz, _aeInitFeed, "ae2:energy_cell");
  _sb_safeSetBlock(_sb_lvl, _dx - 2, _by, _bz, "ae2:crystal_resonance_generator", "ae2:energy_cell");
  _sb_safeSetBlock(_sb_lvl, _dx - 1, _by, _bz, "ae2:controller", "ae2:fluix_block");
  _sb_safeSetBlock(_sb_lvl, _dx, _by, _bz, "ae2:drive", "ae2:fluix_block");
  _sb_safeSetBlock(_sb_lvl, _dx + 1, _by, _bz, "ae2:dense_energy_cell", "ae2:energy_cell");
  if (_aePowered) {
    try {
      let _BrAeInit = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      if (_BrAeInit) _BrAeInit.pushEnergyToAdjacent(_sb_lvl, _dx - 1, _by, _bz, 4, 80000);
    } catch (_eAeFe0) {}
  }

  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _Dir = _sb_cls("net.minecraft.core.Direction");
    let _PartHelper = _sb_cls("appeng.api.parts.PartHelper");
    let _AEParts = _sb_cls("appeng.core.definitions.AEParts");
    let _AEColor = _sb_cls("appeng.api.util.AEColor");

    _sb_ensureAe2DriveCells(_sb_lvl, _dx, _by, _bz, "ae2:item_storage_cell_64k", 4);

    let _cableItem = _AEParts.GLASS_CABLE.item(_AEColor.TRANSPARENT);
    let _termItem = _AEParts.CRAFTING_TERMINAL.asItem();
    _PartHelper.setPart(_sb_lvl, new _Pos(_dx - 1, _by, _bz + 1), null, null, _cableItem);
    _PartHelper.setPart(_sb_lvl, new _Pos(_dx - 1, _by + 1, _bz + 1), null, null, _cableItem);
    _PartHelper.setPart(_sb_lvl, new _Pos(_dx - 1, _by + 1, _bz + 1), _Dir.SOUTH, null, _termItem);
  } catch (_eAe) {
    console.warn("[StarfallBastion] AE2 setup warning: " + _eAe);
    return false;
  }
  if (typeof _sb_sweepStrayBuildDrops === "function") {
    _sb_sweepStrayBuildDrops(_sb_lvl, _dx, _by, _bz, 16, true);
  }
  _sb_p.putBoolean("sb_ae2_unlocked", true);
  return true;
}

function _sb_ensureAe2DriveCells(_sb_lvl, _dx, _dy, _dz, _cellId, _minCells) {
  if (!_sb_lvl) return 0;
  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _ItemStack = _sb_cls("net.minecraft.world.item.ItemStack");
    let _Reg = _sb_cls("net.minecraft.core.registries.BuiltInRegistries");
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _driveBe = _sb_lvl.getBlockEntity(new _Pos(_dx, _dy, _dz));
    if (!_driveBe || typeof _driveBe.getInternalInventory !== "function") return 0;
    let _inv = _driveBe.getInternalInventory();
    let _size = Number(_inv.size());
    let _filled = 0;
    for (let _s0 = 0; _s0 < _size; _s0++) {
      let _cur = _inv.getStackInSlot(_s0);
      if (_cur && !_cur.isEmpty()) _filled++;
    }
    let _want = Math.min(_size, Math.max(1, Number(_minCells || 4)));
    let _rl = _RL.tryParse(String(_cellId || "ae2:item_storage_cell_64k"));
    let _item = (_rl && _Reg.ITEM.containsKey(_rl)) ? _Reg.ITEM.get(_rl) : null;
    for (let _s = 0; _s < _size && _filled < _want; _s++) {
      let _ex = _inv.getStackInSlot(_s);
      if (_ex && !_ex.isEmpty()) continue;
      let _stk = _item ? (new _ItemStack(_item, 1)) : Item.of(String(_cellId || "ae2:item_storage_cell_64k"), 1);
      if (typeof _inv.setItemDirect === "function") {
        _inv.setItemDirect(_s, _stk);
      } else {
        _inv.insertItem(_s, _stk, false);
      }
      if (typeof _inv.sendChangeNotification === "function") {
        _inv.sendChangeNotification(_s);
      }
      _filled++;
    }
    if (typeof _driveBe.setChanged === "function") _driveBe.setChanged();
    if (typeof _driveBe.markForUpdate === "function") _driveBe.markForUpdate();
    let _verified = 0;
    for (let _sv = 0; _sv < _size; _sv++) {
      let _cv = _inv.getStackInSlot(_sv);
      if (_cv && !_cv.isEmpty()) _verified++;
    }
    return _verified;
  } catch (_eDc) {
    return 0;
  }
}

function _sb_selectHqSite3Mode(_sb_lvl, _originX, _originZ, _preferredMode) {
  let _ox = Math.floor(Number(_originX || 0));
  let _oz = Math.floor(Number(_originZ || 0));
  let _pref = String(_preferredMode || "auto").toLowerCase();
  let _Scanner = null;
  try { _Scanner = _sb_cls("com.starfall.bridge.StarfallNoiseScanner"); } catch (_eSc) {}

  let _fallbackY = 64;
  if (_Scanner && _sb_lvl) {
    try {
      let _colRaw = String(_Scanner.sampleColumnJson(_sb_lvl, _ox, _oz) || "");
      let _col0 = _colRaw ? JSON.parse(_colRaw) : null;
      if (_col0 && _col0.surfaceKind === 0) _fallbackY = Math.max(63, Math.min(180, Number(_col0.worldSurfaceY || 64)));
    } catch (_eC0) {}
  }

  let _cands = [];
  if (_Scanner && _sb_lvl) {
    try {
      let _rawC = String(_Scanner.findCandidateSitesJson(_sb_lvl, _ox, _oz, 0, 220, 24, _pref) || "[]");
      let _parsedC = JSON.parse(_rawC);
      if (Array.isArray(_parsedC)) _cands = _parsedC;
    } catch (_eCands) {}
  }

  // Fallback direct single-best query if candidate list empty
  if (_cands.length === 0 && _Scanner && _sb_lvl) {
    try {
      let _bestRaw = String(_Scanner.findBestSiteJson(_sb_lvl, _ox, _oz, 0, 220, 24, _pref) || "");
      let _bestObj = _bestRaw ? JSON.parse(_bestRaw) : null;
      if (_bestObj && _bestObj.x !== undefined) _cands.push(_bestObj);
    } catch (_eBest) {}
  }

  let _pick = null;
  if (_cands.length > 0) {
    if (_pref === "sea") {
      let _seaList = _cands.filter(function (c) { return c && (Number(c.surfaceKind) === 1 || Number(c.waterRatio || 0) >= 0.65); });
      if (_seaList.length > 0) {
        _seaList.sort(function (a, b) { return Number(b.waterRatio || 0) - Number(a.waterRatio || 0); });
        _pick = _seaList[0];
        _pick.mode = "sea";
      }
    } else if (_pref === "mountain") {
      let _mntList = _cands.filter(function (c) { return c && Number(c.surfaceKind) === 0 && Number(c.waterRatio || 0) < 0.25; });
      if (_mntList.length > 0) {
        _mntList.sort(function (a, b) { return Number(b.y || 64) - Number(a.y || 64); });
        _pick = _mntList[0];
        _pick.mode = "mountain";
      }
    }

    if (!_pick) {
      // Plains priority: flattest site (lowest variance) within same radius ring
      let _dryList = _cands.filter(function (c) { return c && Number(c.surfaceKind) === 0 && Number(c.waterRatio || 0) < 0.25; });
      if (_dryList.length > 0) {
        _dryList.sort(function (a, b) {
          let _ringA = Math.floor(Number(a.dist || 0) / 64);
          let _ringB = Math.floor(Number(b.dist || 0) / 64);
          if (_ringA !== _ringB) return _ringA - _ringB;
          let _va = Number(a.variance !== undefined ? a.variance : 99);
          let _vb = Number(b.variance !== undefined ? b.variance : 99);
          if (Math.abs(_va - _vb) > 0.25) return _va - _vb;
          return Number(a.dist || 0) - Number(b.dist || 0);
        });
        _pick = _dryList[0];
        if (!_pick.mode) _pick.mode = (Number(_pick.variance || 0) >= 4.5 || Number(_pick.y || 64) >= 92) ? "mountain" : "plains";
      } else if (_pref === "auto" || _pref === "sea") {
        let _seaAny = _cands.filter(function (c) { return c && (Number(c.surfaceKind) === 1 || Number(c.waterRatio || 0) >= 0.65); });
        if (_seaAny.length > 0) {
          _pick = _seaAny[0];
          _pick.mode = "sea";
        }
      }
      if (!_pick) _pick = _cands[0];
    }
  }

  if (!_pick) {
    return {
      x: _ox, y: _fallbackY, z: _oz,
      mode: (_pref === "sea" || _pref === "mountain") ? _pref : "plains",
      variance: 0, waterRatio: 0, seaLevel: 63
    };
  }

  let _mode = String(_pick.mode || "plains").toLowerCase();
  if (_mode !== "plains" && _mode !== "mountain" && _mode !== "sea") _mode = "plains";
  let _seaLv = Number(_pick.seaLevel || 63);
  let _y = (_mode === "sea")
    ? Math.max(_seaLv + 2, 65)
    : Math.max(_seaLv, Math.min(180, Math.round(Number(_pick.y || _fallbackY))));

  return {
    x: Math.round(Number(_pick.x || _ox)),
    y: _y,
    z: Math.round(Number(_pick.z || _oz)),
    mode: _mode,
    variance: Number(_pick.variance || 0),
    waterRatio: Number(_pick.waterRatio || 0),
    seaLevel: _seaLv
  };
}

function _sb_buildMountainRetainingTerraces(_sb_lvl, _cx, _cy, _cz, _r) {
  if (!_sb_lvl) return;
  let _Scanner = null;
  try { _Scanner = _sb_cls("com.starfall.bridge.StarfallNoiseScanner"); } catch (_eSc) {}
  let _outer = Math.max(24, Number(_r || 24)) + 4;
  for (let _dx = -_outer; _dx <= _outer; _dx++) {
    for (let _dz = -_outer; _dz <= _outer; _dz++) {
      let _d = Math.hypot(_dx, _dz);
      if (_d < _outer - 5 || _d > _outer) continue;
      let _wx = _cx + _dx;
      let _wz = _cz + _dz;
      let _surfY = _cy - 4;
      if (_Scanner) {
        try {
          let _col = JSON.parse(String(_Scanner.sampleColumnJson(_sb_lvl, _wx, _wz) || "{}"));
          if (_col && _col.worldSurfaceY !== undefined) _surfY = Math.round(Number(_col.worldSurfaceY));
        } catch (_eC) {}
      }
      if (_surfY < _cy - 2) {
        let _top = _cy - 1;
        let _bot = Math.max(_surfY - 2, _cy - 24);
        for (let _ry = _bot; _ry <= _top; _ry++) {
          let _isCap = (_ry === _top);
          _sb_safeSetBlock(_sb_lvl, _wx, _ry, _wz, _isCap ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks", "minecraft:deepslate");
        }
      }
    }
  }
}

function _sb_placeSeaCarrierFoundation(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _Scanner = null;
  try { _Scanner = _sb_cls("com.starfall.bridge.StarfallNoiseScanner"); } catch (_eSc) {}
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST["parts/hq_sea_carrier"] : null;
  let _crel = (_man && Array.isArray(_man.center_rel)) ? _man.center_rel : [14, 4, 14];
  let _ox = _cx - Number(_crel[0] || 14);
  let _oy = _cy - Number(_crel[1] || 4);
  let _oz = _cz - Number(_crel[2] || 14);

  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "parts/hq_sea_carrier", _ox, _oy, _oz, "none", "hq_sea_carrier", true);

  // Extend submerged braced caisson legs down to OCEAN_FLOOR_WG
  let _legOffsets = [-12, 0, 12];
  for (let _li = 0; _li < _legOffsets.length; _li++) {
    for (let _lj = 0; _lj < _legOffsets.length; _lj++) {
      if (_legOffsets[_li] === 0 && _legOffsets[_lj] === 0) continue;
      let _lx = _cx + _legOffsets[_li];
      let _lz = _cz + _legOffsets[_lj];
      let _floorY = _cy - 14;
      if (_Scanner) {
        try {
          let _colL = JSON.parse(String(_Scanner.sampleColumnJson(_sb_lvl, _lx, _lz) || "{}"));
          if (_colL && _colL.oceanFloorY !== undefined) _floorY = Math.max(30, Math.round(Number(_colL.oceanFloorY)) - 1);
        } catch (_eCl) {}
      }
      for (let _ly = _floorY; _ly <= _oy + 1; _ly++) {
        let _blkLeg = ((_ly - _floorY) % 4 === 0) ? "oritech:steel_block" : "minecraft:deepslate_bricks";
        _sb_safeSetBlock(_sb_lvl, _lx, _ly, _lz, _blkLeg, "minecraft:deepslate_bricks");
      }
    }
  }

  // Connect a shore causeway toward the nearest dry shore within 64m
  let _shoreAngle = 0;
  let _shoreDist = -1;
  if (_Scanner) {
    for (let _ai = 0; _ai < 8; _ai++) {
      let _ang = (_ai / 8) * Math.PI * 2;
      for (let _dist = 18; _dist <= 64; _dist += 6) {
        let _sx = Math.round(_cx + Math.cos(_ang) * _dist);
        let _sz = Math.round(_cz + Math.sin(_ang) * _dist);
        try {
          let _colS = JSON.parse(String(_Scanner.sampleColumnJson(_sb_lvl, _sx, _sz) || "{}"));
          if (_colS && Number(_colS.surfaceKind) === 0 && (_shoreDist < 0 || _dist < _shoreDist)) {
            _shoreDist = _dist;
            _shoreAngle = _ang;
            break;
          }
        } catch (_eSh) {}
      }
    }
  }
  if (_shoreDist > 16) {
    let _ux = Math.cos(_shoreAngle), _uz = Math.sin(_shoreAngle);
    let _px = -_uz, _pz = _ux;
    for (let _d = 15; _d <= _shoreDist + 4; _d++) {
      let _mx = _cx + _ux * _d, _mz = _cz + _uz * _d;
      for (let _w = -2; _w <= 2; _w++) {
        let _bx = Math.round(_mx + _px * _w), _bz = Math.round(_mz + _pz * _w);
        let _deckBlk = (Math.abs(_w) === 2) ? "minecraft:polished_deepslate" : "minecraft:gray_concrete";
        _sb_safeSetBlock(_sb_lvl, _bx, _cy - 1, _bz, _deckBlk, "minecraft:polished_deepslate");
        _sb_clearColumnAir(_sb_lvl, _bx, _bz, _cy, _cy + 4);
      }
      if (_d % 12 === 0 && _Scanner) {
        let _px0 = Math.round(_mx), _pz0 = Math.round(_mz);
        let _fY = _cy - 12;
        try {
          let _colP = JSON.parse(String(_Scanner.sampleColumnJson(_sb_lvl, _px0, _pz0) || "{}"));
          if (_colP && _colP.oceanFloorY !== undefined) _fY = Math.max(30, Math.round(Number(_colP.oceanFloorY)) - 1);
        } catch (_eCp) {}
        for (let _py = _fY; _py <= _cy - 2; _py++) {
          _sb_safeSetBlock(_sb_lvl, _px0, _py, _pz0, "minecraft:deepslate_bricks", "minecraft:deepslate");
        }
      }
    }
  }
}

function _sb_placeSeaRescueLadders(_sb_lvl, _cx, _cy, _cz) {
  if (!_sb_lvl) return;
  let _seaLv = 63;
  let _ladSpots = [
    { x: _cx + 2, z: _cz - 15, face: "north" },
    { x: _cx - 2, z: _cz + 15, face: "south" },
    { x: _cx + 15, z: _cz + 2, face: "east" },
    { x: _cx - 15, z: _cz - 2, face: "west" }
  ];
  for (let _lsi = 0; _lsi < _ladSpots.length; _lsi++) {
    let _ls = _ladSpots[_lsi];
    let _bx = _ls.x - (_ls.face === "east" ? 1 : (_ls.face === "west" ? -1 : 0));
    let _bz = _ls.z - (_ls.face === "south" ? 1 : (_ls.face === "north" ? -1 : 0));
    _sb_safeSetBlock(_sb_lvl, _ls.x, _cy, _ls.z, "minecraft:air", "minecraft:air");
    for (let _ly = _seaLv - 1; _ly < _cy; _ly++) {
      _sb_safeSetBlock(_sb_lvl, _bx, _ly, _bz, "minecraft:deepslate_bricks", "minecraft:deepslate");
      _sb_setCreateProp(_sb_lvl, _ls.x, _ly, _ls.z, "minecraft:ladder", { facing: _ls.face, waterlogged: (_ly <= _seaLv) });
    }
  }
}

function _sb_buildHqSeaCarrier(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz, _tier) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _effTier = Math.max(0, Math.min(5, Number(_tier !== undefined ? _tier : _sb_p.getInt("sb_wall_lv"))));
  if (_effTier >= 1) {
    return _sb_buildBaseCompoundV2(_sb_srv, _sb_lvl, _sb_p, _effTier);
  }
  let _rSea = _sb_getWallRadius(0);
  _sb_srv.runCommandSilent("forceload add " + (_cx - _rSea - 16) + " " + (_cz - _rSea - 16) + " " + (_cx + _rSea + 16) + " " + (_cz + _rSea + 16));
  _sb_ensureBaseLayoutJson(_sb_p, _cx, _cy, _cz);
  _sb_placeSeaCarrierFoundation(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz);

  // Starter Sand Table + Quartermaster terminal on carrier deck
  _sb_safeSetBlock(_sb_lvl, _cx, _cy, _cz - 3, "starfall_bastion:sand_table", "minecraft:lectern");
  _sb_setCreateProp(_sb_lvl, _cx + 4, _cy, _cz - 4, "minecraft:lectern", { facing: "west" });

  let _yA = _cy, _yB = _cy, _yC = _cy, _yD = _cy, _yE = _cy, _yV = _cy, _yHp = _cy;
  let _bx = _cx - 17, _bz = _cz - 14;
  let _rx = _cx + 18, _rz = _cz - 13;
  let _hx = _cx + 17, _hz = _cz + 15;
  let _mx = _cx - 17, _mz = _cz + 15;
  let _vx = _cx - 13, _vz = _cz + 1;
  let _hpx = _cx - 26, _hpz = _cz + 33;

  let _zoneA = {
    slot: "zone_a_core", x: _cx, y: _yA, z: _cz,
    minX: _cx - 8, maxX: _cx + 8, minZ: _cz - 8, maxZ: _cz + 8,
    doorX: _cx, doorY: _yA, doorZ: _cz + 8, face: "south",
    doors: [
      { x: _cx, z: _cz - 8, face: "north" },
      { x: _cx, z: _cz + 8, face: "south" },
      { x: _cx - 8, z: _cz, face: "west" },
      { x: _cx + 8, z: _cz, face: "east" }
    ]
  };
  let _zoneB = {
    slot: "zone_b_armory", x: _bx, y: _yB, z: _bz,
    minX: _bx - 6, maxX: _bx + 6, minZ: _bz - 5, maxZ: _bz + 5,
    doorX: _bx + 3, doorY: _yB, doorZ: _bz + 5, face: "south",
    doors: [{ x: _bx + 3, z: _bz + 5, face: "south" }]
  };
  let _zoneC = {
    slot: "zone_c_reactor", x: _rx, y: _yC, z: _rz,
    minX: _rx - 5, maxX: _rx + 5, minZ: _rz - 4, maxZ: _rz + 4,
    doorX: _rx - 5, doorY: _yC, doorZ: _rz, face: "west",
    doors: [{ x: _rx - 5, z: _rz, face: "west" }, { x: _rx, z: _rz + 4, face: "south" }]
  };
  let _zoneD = {
    slot: "zone_d_hangar", x: _hx, y: _yD, z: _hz,
    minX: _hx - 7, maxX: _hx + 7, minZ: _hz - 6, maxZ: _hz + 6,
    doorX: _hx - 7, doorY: _yD, doorZ: _hz, face: "west",
    doors: [{ x: _hx - 7, z: _hz, face: "west" }, { x: _hx, z: _hz + 6, face: "south" }]
  };
  let _zoneE = {
    slot: "zone_e_medbay_comms", x: _mx, y: _yE, z: _mz,
    minX: _mx - 6, maxX: _mx + 6, minZ: _mz - 5, maxZ: _mz + 5,
    doorX: _mx + 3, doorY: _yE, doorZ: _mz - 5, face: "north",
    doors: [{ x: _mx + 3, z: _mz - 5, face: "north" }]
  };

  let _zonesSea = {
    zone_a_core: _zoneA,
    zone_b_armory: _zoneB,
    zone_c_reactor: _zoneC,
    zone_d_hangar: _zoneD,
    zone_e_medbay_comms: _zoneE,
    vault: { x: _vx, y: _yV, z: _vz, minX: _vx - 2, maxX: _vx + 2, minZ: _vz - 2, maxZ: _vz + 2 },
    b1_ae2: { x: _cx - 1, y: _cy - 6, z: _cz - 6, minX: _cx - 5, maxX: _cx + 2, minZ: _cz - 7, maxZ: _cz - 4 },
    b2_elevator: { x: _cx + 10, y: _cy, z: _cz - 2 },
    mffs_projector: { x: _rx + 3, y: _yC, z: _rz - 2 },
    helipad: { x: _hpx, y: _yHp, z: _hpz, minX: _hpx - 6, maxX: _hpx + 6, minZ: _hpz - 6, maxZ: _hpz + 6 },
    bay_command: { x: _cx, y: _cy, z: _cz - 3, minX: _cx - 14, maxX: _cx + 14, minZ: _cz - 14, maxZ: _cz + 14 },
    bay_armory: { x: _bx + 3, y: _yB, z: _bz - 2, minX: _zoneB.minX, maxX: _zoneB.maxX, minZ: _zoneB.minZ, maxZ: _zoneB.maxZ },
    bay_medbay: { x: _mx - 2, y: _yE, z: _mz - 2, minX: _zoneE.minX, maxX: _zoneE.maxX, minZ: _zoneE.minZ, maxZ: _zoneE.maxZ },
    bay_garage: { x: _hx + 3, y: _yD, z: _hz - 2, minX: _zoneD.minX, maxX: _zoneD.maxX, minZ: _zoneD.minZ, maxZ: _zoneD.maxZ },
    bay_teleport: { x: _rx - 2, y: _yC, z: _rz + 2, minX: _zoneC.minX, maxX: _zoneC.maxX, minZ: _zoneC.minZ, maxZ: _zoneC.maxZ },
    npc_core_terminal: { x: _cx, y: _cy, z: _cz - 3, face: "south" },
    npc_quartermaster: { x: _cx + 4, y: _cy, z: _cz - 4, face: "west" },
    npc_gunsmith: { x: _bx + 2, y: _yB, z: _bz + 2, face: "south" },
    npc_armorer: { x: _bx - 2, y: _yB, z: _bz + 2, face: "east" },
    npc_heavy_arms: { x: _bx - 3, y: _yB, z: _bz - 1, face: "east" },
    npc_engineer: { x: _hx + 1, y: _yD, z: _hz - 3, face: "west" },
    npc_vehicle_dealer: { x: _hx - 3, y: _yD, z: _hz + 2, face: "east" },
    npc_tech_trader: { x: _rx - 2, y: _yC, z: _rz - 2, face: "south" },
    npc_medic_trader: { x: _mx - 2, y: _yE, z: _mz + 1, face: "east" },
    ct_drone_hangar: { x: _mx, y: _yE + 5, z: _mz },
    ct_weather_shield: { x: _cx, y: _yA + 5, z: _cz - 4 },
    ct_stellar_cannon: { x: _bx, y: _yB + 5, z: _bz },
    ct_shipyard: { x: _cx - 32, y: _yHp, z: _cz + 18 },
    silos: []
  };
  _sb_p.putString("sb_base_zones_json", JSON.stringify(_zonesSea));
  _sb_p.putInt("sb_base_outer_r", _rSea);
  _sb_p.putInt("sb_wall_lv", 0);

  _sb_p.putInt("sb_power_x", _rx);
  _sb_p.putInt("sb_power_y", _yC);
  _sb_p.putInt("sb_power_z", _rz);
  if (_sb_p.getInt("sb_power_lv") >= 1) {
    _sb_buildPowerSubstationV2(_sb_srv, _sb_lvl, _sb_p, _sb_p.getInt("sb_power_lv"));
    _sb_buildSlopedWalkway(_sb_lvl, _cx + 14, _cy, _cz - 4, _rx - 5, _yC, _rz, 1.45, "minecraft:polished_deepslate");
  }

  let _polySea = _sb_getBasePolyProfile(_sb_p, _rSea);
  let _worldPolySea = [];
  for (let _vi = 0; _vi < _polySea.verts.length; _vi++) {
    _worldPolySea.push([_cx + _polySea.verts[_vi][0], _cz + _polySea.verts[_vi][1]]);
  }
  _sb_p.putString("sb_base_polygon_json", JSON.stringify(_worldPolySea));

  let _gateBearingsSea = [
    { dir: "north", zh: "北棧道", angle: -1.65, face: "north", axis: "x" },
    { dir: "east",  zh: "東棧道", angle:  0.14, face: "east",  axis: "z" },
    { dir: "south", zh: "南棧道", angle:  1.42, face: "south", axis: "x" },
    { dir: "west",  zh: "西棧道", angle: -3.00, face: "west",  axis: "z" }
  ];
  let _gatesSea = [];
  for (let _gi = 0; _gi < _gateBearingsSea.length; _gi++) {
    let _gb = _gateBearingsSea[_gi];
    let _ux = Math.cos(_gb.angle), _uz = Math.sin(_gb.angle);
    let _bestR = _rSea;
    for (let _stepR = 18; _stepR <= _polySea.maxExtent; _stepR++) {
      if (!_sb_isInsideBasePoly(Math.round(_ux * _stepR), Math.round(_uz * _stepR), _polySea)) {
        _bestR = _stepR - 1;
        break;
      }
    }
    let _gx = _cx + Math.round(_ux * _bestR);
    let _gz = _cz + Math.round(_uz * _bestR);
    _gatesSea.push({
      id: "gate_" + _gb.dir,
      dir: _gb.dir,
      zh: _gb.zh,
      axis: _gb.axis,
      face: _gb.face,
      facing: _gb.face,
      gx: _gx,
      gy: _cy,
      gz: _gz,
      width: 5,
      ux: _ux,
      uz: _uz
    });
    _sb_buildSlopedWalkway(_sb_lvl, _cx + Math.round(_ux * 14), _cy, _cz + Math.round(_uz * 14), _gx, _cy, _gz, 1.85, "minecraft:polished_deepslate");
  }
  _sb_p.putString("sb_base_gates_json", JSON.stringify(_gatesSea));

  let _terracesSea = [
    { slot: "zone_a_core", terrace_y: _cy, minX: _cx - 14, maxX: _cx + 14, minZ: _cz - 14, maxZ: _cz + 14 },
    { slot: "zone_c_reactor", terrace_y: _yC, minX: _zoneC.minX, maxX: _zoneC.maxX, minZ: _zoneC.minZ, maxZ: _zoneC.maxZ }
  ];
  for (let _giT = 0; _giT < _gatesSea.length; _giT++) {
    let _gtT = _gatesSea[_giT];
    _terracesSea.push({
      slot: "gate_" + _gtT.dir,
      terrace_y: _cy,
      minX: _gtT.gx - 4,
      maxX: _gtT.gx + 4,
      minZ: _gtT.gz - 4,
      maxZ: _gtT.gz + 4
    });
  }
  _sb_p.putString("sb_base_terraces_json", JSON.stringify(_terracesSea));
  _sb_p.putString("sb_sally_ports_json", "[]");
  _sb_p.putString("sb_patrol_waypoints_json", JSON.stringify({
    hq: [[_cx, _cy + 1, _cz + 3], [_cx - 8, _cy + 1, _cz - 8], [_cx + 8, _cy + 1, _cz + 8]]
  }));

  if (typeof _sb_buildBaseVault === "function") {
    _sb_buildBaseVault(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz);
  }
  _sb_placeSeaRescueLadders(_sb_lvl, _cx, _cy, _cz);
  if (typeof _sb_registerArchDecoBoxes === "function") {
    _sb_registerArchDecoBoxes(_sb_p, "base_hq", [[-14, -4, -14, 14, 9, 14]], _cx, _cy, _cz, "none");
  }

  try {
    let _BridgeS = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BridgeS) {
      _BridgeS.setHqProtectionBounds(_cx - _rSea - 16, _cy - 24, _cz - _rSea - 16, _cx + _rSea + 16, _cy + 128, _cz + _rSea + 16);
    }
  } catch (_eHbS) {}

  if (typeof _SB_HOOKS === "object" && Array.isArray(_SB_HOOKS.postHqBuild)) {
    for (let _hi = 0; _hi < _SB_HOOKS.postHqBuild.length; _hi++) {
      try {
        _SB_HOOKS.postHqBuild[_hi](_sb_srv, _sb_lvl, _sb_p, 0, _rSea);
      } catch (_ePhbS) {}
    }
  }
  _sb_sweepStrayBuildDrops(_sb_lvl, _cx, _cy, _cz, Math.max(_rSea + 28, 72), true);
  return true;
}

function _sb_buildHelipadV2(_sb_lvl, _hx, _hy, _hz, _sb_p) {
  if (!_sb_lvl) return;
  _sb_gradeZonePadAndSkirt(_sb_lvl, _hx - 7, _hx + 7, _hz - 7, _hz + 7, _hy, 14);
  for (let _dx = -6; _dx <= 6; _dx++) {
    for (let _dz = -6; _dz <= 6; _dz++) {
      let _wx = _hx + _dx;
      let _wz = _hz + _dz;
      let _isBorder = (Math.abs(_dx) === 6 || Math.abs(_dz) === 6);
      let _isCornerLamp = (Math.abs(_dx) === 5 && Math.abs(_dz) === 5);
      let _isH = ((Math.abs(_dx) === 2 && Math.abs(_dz) <= 3) || (Math.abs(_dx) <= 1 && _dz === 0));
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _hy, _wz, _isBorder);
      let _padBlk = _isBorder ? "minecraft:yellow_concrete" : (_isCornerLamp ? "minecraft:sea_lantern" : (_isH ? "minecraft:white_concrete" : "minecraft:black_concrete"));
      _sb_safeSetBlock(_sb_lvl, _wx, _hy - 1, _wz, _padBlk, "minecraft:black_concrete");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _hy, _hy + 32);
    }
  }
  let _bcs = [[-6, -6], [6, -6], [-6, 6], [6, 6]];
  for (let _bi = 0; _bi < _bcs.length; _bi++) {
    _sb_safeSetBlock(_sb_lvl, _hx + _bcs[_bi][0], _hy, _hz + _bcs[_bi][1], "celestech:surveillance_beacon", "minecraft:sea_lantern");
  }
  let _hsrv = _sb_lvl.server || null;
  if (_hsrv) {
    _sb_setCreateProp(_sb_lvl, _hx + 7, _hy - 1, _hz - 6, "create:gearbox", { axis: "y" });
    _sb_setCreateProp(_sb_lvl, _hx + 7, _hy, _hz - 6, "create:shaft", { axis: "y" });
    _sb_setCreateProp(_sb_lvl, _hx + 7, _hy + 1, _hz - 6, "create:shaft", { axis: "y" });
    _sb_safeSetBlock(_sb_lvl, _hx + 7, _hy + 2, _hz - 6, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _hx + 7, _hy + 3, _hz - 6, "celestech:star_radar", "minecraft:sea_lantern");
    if (_hsrv.persistentData && typeof _sb_registerArchDecoBoxes === "function") {
      _sb_registerArchDecoBoxes(_hsrv.persistentData, "helipad_radar", [[7, -1, -6, 7, 3, -6]], _hx, _hy, _hz, "none");
    }
  }
}

var _sb_terraceQueryCache = { raw: "", boxes: [], wallMap: {} };

function _sb_queryBaseTerraceY(_sb_p, _wx, _wz, _fallbackY) {
  let _defY = Number(_fallbackY !== undefined ? _fallbackY : (_sb_p ? _sb_p.getInt("sb_core_y") : 64));
  if (!_sb_p) return _defY;
  try {
    let _raw = String(_sb_p.getString("sb_base_terraces_json") || "");
    if (_raw && _raw.charAt(0) === "[") {
      if (_raw !== _sb_terraceQueryCache.raw) {
        let _arr = JSON.parse(_raw);
        let _boxes = [];
        let _wmap = {};
        for (let _i = 0; _i < _arr.length; _i++) {
          let _z = _arr[_i];
          if (!_z) continue;
          if (_z.slot === "wall_band" && Number(_z.minZ) === Number(_z.maxZ)) {
            let _wzI = Math.round(Number(_z.minZ));
            let _tyI = Number(_z.terrace_y);
            let _xLo = Math.round(Number(_z.minX));
            let _xHi = Math.round(Number(_z.maxX));
            for (let _xi = _xLo; _xi <= _xHi; _xi++) {
              _wmap[_xi + "," + _wzI] = _tyI;
            }
          } else {
            _boxes.push(_z);
          }
        }
        _sb_terraceQueryCache = { raw: _raw, boxes: _boxes, wallMap: _wmap };
      }
      let _qBoxes = _sb_terraceQueryCache.boxes;
      for (let _bi = 0; _bi < _qBoxes.length; _bi++) {
        let _zb = _qBoxes[_bi];
        if (_wx >= _zb.minX && _wx <= _zb.maxX && _wz >= _zb.minZ && _wz <= _zb.maxZ) {
          return Number(_zb.terrace_y);
        }
      }
      let _wKey = Math.round(Number(_wx)) + "," + Math.round(Number(_wz));
      if (_sb_terraceQueryCache.wallMap[_wKey] !== undefined) {
        return Number(_sb_terraceQueryCache.wallMap[_wKey]);
      }
    }
  } catch (_eQt) {}
  return _defY;
}

function _sb_pointInPolygon2D(_px, _pz, _verts) {
  if (!Array.isArray(_verts) || _verts.length < 3) return false;
  let _inside = false;
  for (let _i = 0, _j = _verts.length - 1; _i < _verts.length; _j = _i++) {
    let _xi = Number(_verts[_i][0]), _zi = Number(_verts[_i][1]);
    let _xj = Number(_verts[_j][0]), _zj = Number(_verts[_j][1]);
    let _intersect = ((_zi > _pz) !== (_zj > _pz)) && (_px < ((_xj - _xi) * (_pz - _zi) / ((_zj - _zi) || 1e-6) + _xi));
    if (_intersect) _inside = !_inside;
  }
  return _inside;
}

function _sb_relocateFriendlyBeforeHqBuild(_sb_lvl, _cx, _cy, _cz, _radius) {
  if (!_sb_lvl) return;
  try {
    if (typeof _sb_relocateNpcsBeforeBuild === "function") {
      _sb_relocateNpcsBeforeBuild(_sb_lvl, _cx - _radius, _cy - 12, _cz - _radius, _cx + _radius, _cy + 42, _cz + _radius, { x: _cx + _radius + 4, y: _cy + 1, z: _cz + _radius + 4 });
      return;
    }
  } catch (_eRelCore) {}
}

// =========================================================================
// V2.0 Unified Non-Grid Base Compound Generator (T0 -> Lv5)
// =========================================================================

function _sb_sampleZonePadY(_sb_lvl, _zx, _zz, _cy, _bias) {
  if (!_sb_lvl) return _cy;
  let _vals = [];
  let _pts = [[0, 0], [-4, -4], [4, -4], [-4, 4], [4, 4]];
  for (let _i = 0; _i < _pts.length; _i++) {
    let _px = Math.floor(_zx + _pts[_i][0]);
    let _pz = Math.floor(_zz + _pts[_i][1]);
    if (typeof _sb_findNaturalSurfaceY === "function") {
      let _sy = Number(_sb_findNaturalSurfaceY(_sb_lvl, _px, _pz));
      if (isFinite(_sy) && _sy >= 48 && _sy <= 200) _vals.push(_sy);
    } else if (typeof _sb_sampleTerrainProfile === "function") {
      let _pr = _sb_sampleTerrainProfile(_sb_lvl, _px, _pz);
      if (_pr && !_pr.isWater && isFinite(Number(_pr.groundY))) _vals.push(Number(_pr.groundY));
    }
  }
  let _med = _cy;
  if (_vals.length > 0) {
    _vals.sort((a, b) => a - b);
    _med = Math.round(_vals[Math.floor(_vals.length / 2)]);
  }
  let _clamped = Math.max(_cy - 3, Math.min(_cy + 4, _med));
  if (_bias && Math.abs(_med - _cy) <= 1) {
    _clamped = Math.max(_cy - 2, Math.min(_cy + 3, _cy + _bias));
  }
  return _clamped;
}

function _sb_gradeZonePadAndSkirt(_sb_lvl, _minX, _maxX, _minZ, _maxZ, _padY, _clearH) {
  if (!_sb_lvl) return;
  let _n = _sb_nat();
  let _mp = _n.SHARED_MP || new _n.MBP();
  let _h = Math.max(8, Number(_clearH || 14));
  // 1. Clear overhang/foliage inside footprint + 3m apron
  for (let _wx = _minX - 3; _wx <= _maxX + 3; _wx++) {
    for (let _wz = _minZ - 3; _wz <= _maxZ + 3; _wz++) {
      let _inFoot = (_wx >= _minX && _wx <= _maxX && _wz >= _minZ && _wz <= _maxZ);
      let _distOut = _inFoot ? 0 : Math.max(0, Math.max(_minX - _wx, _wx - _maxX, _minZ - _wz, _wz - _maxZ));
      let _gradeTop = _padY + Math.floor(_distOut / 2);
      if (_inFoot) {
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _padY, _wz, _wx === _minX || _wx === _maxX || _wz === _minZ || _wz === _maxZ, null, _mp);
        _sb_safeSetBlock(_sb_lvl, _wx, _padY - 1, _wz, "minecraft:polished_deepslate", "minecraft:cobbled_deepslate");
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _padY, _padY + _h, _mp);
      } else {
        // 1:2 transition apron outside pad
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _gradeTop, _padY + _h + 4, _mp);
        let _prof = (typeof _sb_sampleTerrainProfile === "function") ? _sb_sampleTerrainProfile(_sb_lvl, _wx, _wz) : null;
        let _gy = (_prof && isFinite(Number(_prof.groundY))) ? Number(_prof.groundY) : _padY;
        if (_gy < _padY - _distOut) {
          let _fillTo = _padY - Math.ceil(_distOut / 2);
          _sb_fillFoundationSkirt(_sb_lvl, _wx, _fillTo + 1, _wz, false, null, _mp);
          _sb_safeSetBlock(_sb_lvl, _wx, _fillTo, _wz, _distOut === 1 ? "minecraft:polished_deepslate" : "minecraft:grass_block", "minecraft:dirt");
        }
      }
    }
  }
}

function _sb_buildSlopedWalkway(_sb_lvl, _x0, _y0, _z0, _x1, _y1, _z1, _halfW, _trimBlk, _guardFn) {
  if (!_sb_lvl) return;
  let _n = _sb_nat();
  let _mp = _n.SHARED_MP || new _n.MBP();
  let _dx = _x1 - _x0;
  let _dz = _z1 - _z0;
  let _len = Math.max(1, Math.ceil(Math.hypot(_dx, _dz)));
  let _hw = Number(_halfW || 1.35);
  let _curb = _trimBlk || "minecraft:polished_deepslate";
  let _prevY = Math.round(_y0);
  let _gradedCols = {};
  for (let _s = 0; _s <= _len; _s++) {
    let _t = _s / _len;
    let _fx = _x0 + _dx * _t;
    let _fz = _z0 + _dz * _t;
    let _wantY = Math.round(_y0 + (_y1 - _y0) * _t);
    let _deckY = Math.max(_prevY - 1, Math.min(_prevY + 1, _wantY));
    if (_s === _len) _deckY = Math.max(_prevY - 1, Math.min(_prevY + 1, Math.round(_y1)));
    let _stepUp = (_deckY > _prevY);
    let _stepDn = (_deckY < _prevY);
    let _rx = Math.round(_fx);
    let _rz = Math.round(_fz);
    let _scan = Math.ceil(_hw + 0.5);
    for (let _ox = -_scan; _ox <= _scan; _ox++) {
      for (let _oz = -_scan; _oz <= _scan; _oz++) {
        let _wx = _rx + _ox;
        let _wz = _rz + _oz;
        let _d = Math.hypot(_wx - _fx, _wz - _fz);
        if (_d > _hw) continue;
        if (_guardFn && _guardFn(_wx, _wz)) continue;
        let _isEdge = (_d >= (_hw - 0.55));
        let _ck = _wx + "," + _wz;
        let _prevCol = _gradedCols[_ck];
        if (!_prevCol || _prevCol.y !== _deckY || (!_isEdge && _prevCol.edge)) {
          _sb_fillFoundationSkirt(_sb_lvl, _wx, _deckY, _wz, _isEdge, null, _mp);
          _sb_safeSetBlock(_sb_lvl, _wx, _deckY - 1, _wz, _isEdge ? _curb : "minecraft:gray_concrete", "minecraft:polished_deepslate");
          _gradedCols[_ck] = { y: _deckY, edge: _isEdge };
        }
        if (_stepDn) {
          try { _sb_lvl.getBlock(_wx, _deckY, _wz).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eSlb) {}
          _sb_clearColumnAir(_sb_lvl, _wx, _wz, _deckY + 1, _deckY + 5, _mp);
        } else if (!_prevCol || _prevCol.y !== _deckY) {
          _sb_clearColumnAir(_sb_lvl, _wx, _wz, _deckY, _deckY + 5, _mp);
        }
      }
    }
    if (_stepUp && _s > 0) {
      let _pt = (_s - 1) / _len;
      let _pfx = _x0 + _dx * _pt;
      let _pfz = _z0 + _dz * _pt;
      let _prx = Math.round(_pfx);
      let _prz = Math.round(_pfz);
      for (let _ox2 = -_scan; _ox2 <= _scan; _ox2++) {
        for (let _oz2 = -_scan; _oz2 <= _scan; _oz2++) {
          let _wx2 = _prx + _ox2;
          let _wz2 = _prz + _oz2;
          if (_guardFn && _guardFn(_wx2, _wz2)) continue;
          if (Math.hypot(_wx2 - _pfx, _wz2 - _pfz) <= _hw) {
            try { _sb_lvl.getBlock(_wx2, _prevY, _wz2).set("minecraft:deepslate_tile_slab", { type: "bottom" }); } catch (_eSlb2) {}
          }
        }
      }
    }
    _prevY = _deckY;
  }
}

function _sb_isAllowed1FInteriorBlock(_bid) {
  let _s = String(_bid || "minecraft:air");
  if (_s === "minecraft:air" || _s === "minecraft:cave_air" || _s === "minecraft:void_air") return true;
  if (_s === "minecraft:beacon" || _s === "minecraft:chest" || _s === "minecraft:barrel" ||
      _s === "minecraft:crafting_table" || _s === "minecraft:furnace" || _s === "minecraft:blast_furnace" ||
      _s === "minecraft:smoker" || _s === "minecraft:anvil" || _s === "minecraft:cartography_table" ||
      _s === "minecraft:lectern" || _s === "minecraft:smithing_table" || _s === "minecraft:brewing_stand" ||
      _s === "minecraft:sea_lantern" || _s === "minecraft:lantern" || _s === "minecraft:iron_bars" ||
      _s === "minecraft:ladder" || _s === "minecraft:polished_deepslate_stairs" ||
      _s === "minecraft:iron_door" || _s === "minecraft:redstone_lamp" ||
      _s === "minecraft:red_bed" || _s === "minecraft:blue_bed" || _s === "minecraft:green_bed" || _s === "minecraft:yellow_bed") {
    return true;
  }
  if (_s.indexOf("tacz:") === 0 || _s.indexOf("celestech:") === 0 || _s.indexOf("oritech:") === 0 ||
      _s.indexOf("superbwarfare:") === 0 || _s.indexOf("ae2:") === 0 || _s.indexOf("automobility:") === 0 ||
      _s.indexOf("fcp:") === 0 || _s.indexOf("create:") === 0) {
    return true;
  }
  return false;
}

function _sb_clearAndVerify1FInterior(_sb_lvl, _zoneSpecs) {
  if (!_sb_lvl || !Array.isArray(_zoneSpecs)) return 0;
  let _n = _sb_nat();
  let _mp = new _n.MBP();
  let _cleared = 0;
  for (let _zi = 0; _zi < _zoneSpecs.length; _zi++) {
    let _z = _zoneSpecs[_zi];
    if (!_z) continue;
    let _y0 = Math.floor(_z.y);
    for (let _wx = _z.minX + 1; _wx <= _z.maxX - 1; _wx++) {
      for (let _wz = _z.minZ + 1; _wz <= _z.maxZ - 1; _wz++) {
        // Ensure floor tile is solid
        _mp.set(_wx, _y0 - 1, _wz);
        let _flSt = _sb_lvl.getBlockState(_mp);
        if (_flSt.isAir()) {
          _sb_safeSetBlock(_sb_lvl, _wx, _y0 - 1, _wz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
        }
        // Clear any stray terrain/foliage inside 1F (padY .. padY+2)
        for (let _wy = _y0; _wy <= _y0 + 2; _wy++) {
          _mp.set(_wx, _wy, _wz);
          let _st = _sb_lvl.getBlockState(_mp);
          if (_st.isAir()) continue;
          let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
          if (!_sb_isAllowed1FInteriorBlock(_bid)) {
            if (_st.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _mp);
            _sb_lvl.setBlock(_mp, _n.AIR, 50);
            _cleared++;
          }
        }
      }
    }
    // Clear doorway thresholds (3x3 opening around doorX, doorY, doorZ)
    if (_z.doors && Array.isArray(_z.doors)) {
      for (let _di = 0; _di < _z.doors.length; _di++) {
        let _dr = _z.doors[_di];
        for (let _ox = -1; _ox <= 1; _ox++) {
          for (let _oz = -1; _oz <= 1; _oz++) {
            let _dx = _dr.x + _ox;
            let _dz = _dr.z + _oz;
            _sb_safeSetBlock(_sb_lvl, _dx, _y0 - 1, _dz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
            if (_ox === 0 || _oz === 0) {
              for (let _dy = 0; _dy <= 2; _dy++) {
                _mp.set(_dx, _y0 + _dy, _dz);
                let _dst = _sb_lvl.getBlockState(_mp);
                if (!_dst.isAir()) {
                  let _dbid = String(_n.Reg.BLOCK.getKey(_dst.getBlock()).toString());
                  if (_dbid !== "minecraft:iron_door" && _dbid !== "minecraft:sea_lantern") {
                    if (_dst.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _mp);
                    _sb_lvl.setBlock(_mp, _n.AIR, 50);
                    _cleared++;
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  return _cleared;
}

function _sb_buildBaseCompoundV2(_sb_srv, _sb_lvl, _sb_p, _targetTier) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _tV2Start = Date.now();
  let _tier = Math.max(0, Math.min(5, Number(_targetTier !== undefined ? _targetTier : _sb_p.getInt("sb_wall_lv"))));
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _hqMode = _sb_p.contains("sb_hq_mode") ? String(_sb_p.getString("sb_hq_mode") || "plains").toLowerCase() : "plains";
  if (_hqMode === "sea" && _tier === 0) {
    return _sb_buildHqSeaCarrier(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz, 0);
  }
  let _r = _sb_getWallRadius(_tier);
  let _prevR = _sb_p.contains("sb_base_outer_r") ? Math.max(24, _sb_p.getInt("sb_base_outer_r")) : 24;
  let _glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _n = _sb_nat();
  let _mp = _n.SHARED_MP || new _n.MBP();

  _sb_srv.runCommandSilent("forceload add " + (_cx - _r - 16) + " " + (_cz - _r - 16) + " " + (_cx + _r + 16) + " " + (_cz + _r + 16));
  _sb_ensureBaseLayoutJson(_sb_p, _cx, _cy, _cz);
  let _msPrep = Date.now() - _tV2Start;

  // 1. Disassemble Create mechanisms & safely relocate friendly entities
  let _tDis = Date.now();
  try {
    let _Mech = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    if (_Mech && _AABB) {
      let _bSpan = Math.max(_prevR, _r) + 20;
      _Mech.disassembleAllInBounds(_sb_lvl, new _AABB(_cx - _bSpan, _cy - 16, _cz - _bSpan, _cx + _bSpan, _cy + 42, _cz + _bSpan));
    }
  } catch (_eDisHq) {}
  _sb_relocateFriendlyBeforeHqBuild(_sb_lvl, _cx, _cy, _cz, Math.max(_prevR, _r) + 10);
  if (_hqMode === "sea") {
    _sb_placeSeaCarrierFoundation(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz);
  }
  let _msDis = Date.now() - _tDis;

  // 2. Clean demolition of old perimeter walls/spikes/gatehouses inside max(prevR, r) using flag 50 (0 drops)
  let _tClr = Date.now();
  let _clrLim = Math.max(_prevR, _r) + 6;
  if (_tier >= 1) {
    let _oldPoly = _sb_getBasePolyProfile(_sb_p, _prevR);
    let _oldExt = _oldPoly.maxExtent + 4;
    for (let _dx = -_oldExt; _dx <= _oldExt; _dx++) {
      for (let _dz = -_oldExt; _dz <= _oldExt; _dz++) {
        let _wx = _cx + _dx;
        let _wz = _cz + _dz;
        let _onOldWall = _sb_isOnBasePolyWall(_dx, _dz, _oldPoly);
        let _onOldSpike = _sb_isOnBasePolySpikeRing(_dx, _dz, _oldPoly);
        if (_onOldWall || _onOldSpike) {
          _sb_clearColumnAir(_sb_lvl, _wx, _wz, _cy - 2, _cy + 14, _mp);
          if (_hqMode === "sea") {
            _sb_safeSetBlock(_sb_lvl, _wx, _cy - 1, _wz, "minecraft:air", "minecraft:air");
          } else {
            _sb_fillFoundationSkirt(_sb_lvl, _wx, _cy, _wz, false, null, _mp);
            _sb_safeSetBlock(_sb_lvl, _wx, _cy - 1, _wz, "minecraft:grass_block", "minecraft:dirt");
          }
        }
      }
    }
    if (_hqMode !== "sea") {
      _sb_clearFoliageApron(_sb_lvl, _cx, _cy, _cz, Math.max(20, _prevR - 2), _r + 4, _cy + 28);
    }
  } else {
    _sb_clearFoliageApron(_sb_lvl, _cx, _cy, _cz, 0, _r + 4, _cy + 28);
  }
  if (_hqMode === "mountain") {
    _sb_buildMountainRetainingTerraces(_sb_lvl, _cx, _cy, _cz, _r);
  }
  let _msClr = Date.now() - _tClr;

  // 3. Compute Zone A-E Specs with per-building local surface grading
  let _reuseZoneY = function (_key, _zx, _zz, _bias) {
    if (_hqMode === "sea") return _cy;
    if (_sb_p.contains("sb_base_zones_json")) {
      try {
        let _prevZ = JSON.parse(String(_sb_p.getString("sb_base_zones_json") || "{}"));
        if (_prevZ && _prevZ[_key] && Math.abs(Number(_prevZ[_key].x) - _zx) <= 6 && Math.abs(Number(_prevZ[_key].z) - _zz) <= 6) {
          let _py = Math.floor(Number(_prevZ[_key].y));
          if (Math.abs(_py - _cy) <= 4) return _py;
        }
      } catch (_eRz) {}
    }
    return _sb_sampleZonePadY(_sb_lvl, _zx, _zz, _cy, _bias);
  };

  let _yA = _cy;
  let _bx = _cx - 17, _bz = _cz - 14;
  let _yB = _reuseZoneY("zone_b_armory", _bx, _bz, 1);
  let _rx = _cx + 18, _rz = _cz - 13;
  let _yC = _reuseZoneY("zone_c_reactor", _rx, _rz, -1);
  let _hx = (_tier >= 4) ? (_cx + 21) : (_cx + 17);
  let _hz = (_tier >= 4) ? (_cz + 18) : (_cz + 15);
  let _yD = _reuseZoneY("zone_d_hangar", _hx, _hz, 0);
  let _mx = _cx - 17, _mz = _cz + 15;
  let _yE = _reuseZoneY("zone_e_medbay_comms", _mx, _mz, 1);
  let _vx = _cx - 13, _vz = _cz + 1;
  let _yV = _reuseZoneY("vault", _vx, _vz, 0);
  let _hpx = _cx - 26, _hpz = _cz + 33;
  let _yHp = _reuseZoneY("helipad", _hpx, _hpz, 0);

  let _zoneA = {
    slot: "zone_a_core", x: _cx, y: _yA, z: _cz,
    minX: _cx - 8, maxX: _cx + 8, minZ: _cz - 8, maxZ: _cz + 8,
    doorX: _cx, doorY: _yA, doorZ: _cz + 8, face: "south",
    doors: [
      { x: _cx, z: _cz - 8, face: "north" },
      { x: _cx, z: _cz + 8, face: "south" },
      { x: _cx - 8, z: _cz, face: "west" },
      { x: _cx + 8, z: _cz, face: "east" }
    ]
  };
  let _zoneB = {
    slot: "zone_b_armory", x: _bx, y: _yB, z: _bz,
    minX: _bx - 6, maxX: _bx + 6, minZ: _bz - 5, maxZ: _bz + 5,
    doorX: _bx + 3, doorY: _yB, doorZ: _bz + 5, face: "south",
    doors: [{ x: _bx + 3, z: _bz + 5, face: "south" }]
  };
  let _zoneC = {
    slot: "zone_c_reactor", x: _rx, y: _yC, z: _rz,
    minX: _rx - 5, maxX: _rx + 5, minZ: _rz - 4, maxZ: _rz + 4,
    doorX: _rx - 5, doorY: _yC, doorZ: _rz, face: "west",
    doors: [{ x: _rx - 5, z: _rz, face: "west" }, { x: _rx, z: _rz + 4, face: "south" }]
  };
  let _zoneD = {
    slot: "zone_d_hangar", x: _hx, y: _yD, z: _hz,
    minX: _hx - 7, maxX: _hx + 7, minZ: _hz - 6, maxZ: _hz + 6,
    doorX: _hx - 7, doorY: _yD, doorZ: _hz, face: "west",
    doors: [{ x: _hx - 7, z: _hz, face: "west" }, { x: _hx, z: _hz + 6, face: "south" }]
  };
  let _zoneE = {
    slot: "zone_e_medbay_comms", x: _mx, y: _yE, z: _mz,
    minX: _mx - 6, maxX: _mx + 6, minZ: _mz - 5, maxZ: _mz + 5,
    doorX: _mx + 3, doorY: _yE, doorZ: _mz - 5, face: "north",
    doors: [{ x: _mx + 3, z: _mz - 5, face: "north" }]
  };
  // Pre-seed zone anchors before Step 7 (_sb_buildPowerSubstationV2) so _sb_getZoneAnchor resolves exact current coordinates
  _sb_p.putString("sb_base_zones_json", JSON.stringify({
    zone_a_core: _zoneA,
    zone_b_armory: _zoneB,
    zone_c_reactor: _zoneC,
    zone_d_hangar: _zoneD,
    zone_e_medbay_comms: _zoneE,
    vault: { x: _vx, y: _yV, z: _vz, minX: _vx - 2, maxX: _vx + 2, minZ: _vz - 2, maxZ: _vz + 2 },
    helipad: { x: _hpx, y: _yHp, z: _hpz, minX: _hpx - 6, maxX: _hpx + 6, minZ: _hpz - 6, maxZ: _hpz + 6 }
  }));

  // 4. Grade pads & retaining skirts for all 5 Zones + Vault
  let _tGrade = Date.now();
  _sb_gradeZonePadAndSkirt(_sb_lvl, _zoneA.minX, _zoneA.maxX, _zoneA.minZ, _zoneA.maxZ, _yA, 16);
  _sb_gradeZonePadAndSkirt(_sb_lvl, _zoneB.minX, _zoneB.maxX, _zoneB.minZ, _zoneB.maxZ, _yB, 14);
  _sb_gradeZonePadAndSkirt(_sb_lvl, _zoneC.minX, _zoneC.maxX, _zoneC.minZ, _zoneC.maxZ, _yC, 14);
  _sb_gradeZonePadAndSkirt(_sb_lvl, _zoneD.minX, _zoneD.maxX, _zoneD.minZ, _zoneD.maxZ, _yD, 14);
  _sb_gradeZonePadAndSkirt(_sb_lvl, _zoneE.minX, _zoneE.maxX, _zoneE.minZ, _zoneE.maxZ, _yE, 14);
  let _msGrade = Date.now() - _tGrade;

  // 5. Build Zone A — Central Command Citadel (T0 open deck -> T1 armored bunker -> T2+ 2F War-Room & Balcony)
  let _tZones = Date.now();
  for (let _dx = -8; _dx <= 8; _dx++) {
    for (let _dz = -8; _dz <= 8; _dz++) {
      if ((Math.abs(_dx) + Math.abs(_dz)) > 13) continue;
      let _wx = _cx + _dx;
      let _wz = _cz + _dz;
      let _isEdge = (Math.abs(_dx) === 8 || Math.abs(_dz) === 8 || (Math.abs(_dx) + Math.abs(_dz)) === 13);
      let _isCorner = (Math.abs(_dx) === 8 && Math.abs(_dz) === 5) || (Math.abs(_dx) === 5 && Math.abs(_dz) === 8);
      let _isDoor = ((Math.abs(_dx) <= 1 && Math.abs(_dz) === 8) || (Math.abs(_dz) <= 1 && Math.abs(_dx) === 8));
      let _flBlk = _isEdge ? "minecraft:polished_deepslate" : ((Math.abs(_dx) <= 2 && Math.abs(_dz) <= 2) ? "oritech:machine_plating_block" : "minecraft:gray_concrete");
      _sb_safeSetBlock(_sb_lvl, _wx, _yA - 1, _wz, _flBlk, "minecraft:polished_deepslate");

      if (_tier === 0) {
        if (_isCorner) {
          for (let _py = 0; _py <= 3; _py++) {
            _sb_safeSetBlock(_sb_lvl, _wx, _yA + _py, _wz, _py === 3 ? "minecraft:sea_lantern" : "oritech:metal_beam_block", "superbwarfare:steel_block");
          }
        } else if (_isEdge && !_isDoor && ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0)) {
          _sb_safeSetBlock(_sb_lvl, _wx, _yA, _wz, "superbwarfare:sandbag", "minecraft:polished_deepslate");
        }
      } else {
        let _top1F = (_tier >= 2) ? 7 : 3;
        if (_isEdge) {
          for (let _y1 = 0; _y1 <= _top1F; _y1++) {
            if (_isDoor && (_y1 <= 2 || (_tier >= 2 && _y1 >= 5 && _y1 <= 6 && _dx === 8))) continue;
            if (_isCorner) {
              _sb_safeSetBlock(_sb_lvl, _wx, _yA + _y1, _wz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
            } else if (_y1 === 1 || (_tier >= 2 && _y1 === 6)) {
              let _isWin = (Math.abs(_dx) <= 4 && Math.abs(_dz) <= 4);
              _sb_safeSetBlock(_sb_lvl, _wx, _yA + _y1, _wz, _isWin ? "ae2:quartz_vibrant_glass" : "oritech:carbon_plating_block", "ae2:quartz_glass");
            } else {
              _sb_safeSetBlock(_sb_lvl, _wx, _yA + _y1, _wz, (_y1 === 0) ? "minecraft:polished_deepslate" : "oritech:iron_plating_block", "minecraft:polished_deepslate");
            }
          }
        }
        if (_tier >= 2) {
          // 2F floor at dy=4 (leave center 3x3 around beacon open/skylight & NW stairwell open)
          let _isStairHole = (_dx === -6 && _dz >= -5 && _dz <= -2);
          let _isBeaconShaft = (Math.abs(_dx) <= 1 && Math.abs(_dz) <= 1);
          if (!_isStairHole && !_isBeaconShaft) {
            _sb_safeSetBlock(_sb_lvl, _wx, _yA + 4, _wz, _isEdge ? "superbwarfare:steel_block" : "oritech:machine_plating_block", "minecraft:polished_deepslate");
          }
          // Roof at dy=8 (keep center 1x1 beacon shaft open!)
          if (!(_dx === 0 && _dz === 0)) {
            let _isRoofLamp = (Math.abs(_dx) === 4 && Math.abs(_dz) === 4);
            _sb_safeSetBlock(_sb_lvl, _wx, _yA + 8, _wz, _isRoofLamp ? "minecraft:sea_lantern" : (_isEdge ? "oritech:carbon_plating_slab" : "oritech:carbon_plating_block"), "minecraft:polished_deepslate");
          }
        } else {
          if (!(_dx === 0 && _dz === 0)) {
            let _isRfLamp1 = (Math.abs(_dx) === 4 && Math.abs(_dz) === 4);
            _sb_safeSetBlock(_sb_lvl, _wx, _yA + 4, _wz, _isRfLamp1 ? "minecraft:sea_lantern" : (_isEdge ? "oritech:iron_plating_slab" : "oritech:carbon_plating_block"), "minecraft:polished_deepslate");
          }
        }
      }
    }
  }
  // Core Monument & Beacon (beam 100% unobstructed)
  _sb_buildCoreMonument(_sb_lvl, _cx, _yA, _cz);
  _sb_upgradeCoreMonument(_sb_lvl, _cx, _yA, _cz, _tier);
  // 1F Citadel Utility Stations tucked along N/S inner pillars (keep >= 3m center walkways clear!)
  _sb_safeSetBlock(_sb_lvl, _cx - 5, _yA, _cz - 6, "minecraft:crafting_table", "minecraft:crafting_table");
  try {
    _sb_lvl.getBlock(_cx - 4, _yA, _cz - 6).set("minecraft:furnace", { facing: "south" });
    _sb_lvl.getBlock(_cx - 3, _yA, _cz - 6).set("minecraft:furnace", { facing: "south" });
    _sb_lvl.getBlock(_cx + 5, _yA, _cz - 6).set("minecraft:chest", { facing: "south" });
    _sb_lvl.getBlock(_cx + 4, _yA, _cz - 6).set("minecraft:chest", { facing: "south" });
  } catch (_eCitProp) {}
  _sb_registerBaseFurnaceCoord(_sb_p, _cx - 4, _yA, _cz - 6);
  _sb_registerBaseFurnaceCoord(_sb_p, _cx - 3, _yA, _cz - 6);
  // Command lectern in SE alcove
  _sb_safeSetBlock(_sb_lvl, _cx + 5, _yA, _cz + 5, "minecraft:lectern", "minecraft:lectern");

  if (_tier >= 2) {
    // 2F Interior Stairs along dx=-6, dz=-2..-5 climbing north
    for (let _st = 0; _st < 5; _st++) {
      let _stz = _cz - 1 - _st;
      for (let _u = 0; _u < _st; _u++) {
        _sb_safeSetBlock(_sb_lvl, _cx - 6, _yA + _u, _stz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
      }
      _sb_srv.runCommandSilent("setblock " + (_cx - 6) + " " + (_yA + _st) + " " + _stz + " minecraft:polished_deepslate_stairs[facing=north]");
    }
    // 2F War-Room 3x3 Holo Sand Table & consoles
    for (let _sx = 2; _sx <= 4; _sx++) {
      for (let _sz = -4; _sz <= -2; _sz++) {
        _sb_safeSetBlock(_sb_lvl, _cx + _sx, _yA + 5, _cz + _sz, (_sx === 3 && _sz === -3) ? "minecraft:beacon" : "minecraft:chiseled_deepslate", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _cx + _sx, _yA + 6, _cz + _sz, "minecraft:tinted_glass", "minecraft:glass");
      }
    }
    _sb_safeSetBlock(_sb_lvl, _cx + 3, _yA + 5, _cz + 3, "celestech:security_console", "minecraft:lectern");
    _sb_safeSetBlock(_sb_lvl, _cx + 4, _yA + 5, _cz + 3, "superbwarfare:monitor", "minecraft:barrel");
    _sb_setCreateProp(_sb_lvl, _cx - 5, _yA + 6, _cz + 5, "create:display_board", { facing: "east" });
    _sb_setCreateProp(_sb_lvl, _cx - 3, _yA + 9, _cz - 5, "create:gearbox", { axis: "y" });
    _sb_setCreateProp(_sb_lvl, _cx - 3, _yA + 8, _cz - 5, "create:encased_fan", { facing: "down" });
    // Cantilevered East Observation Balcony (dx=+9, dz=-3..+3)
    for (let _bz = -3; _bz <= 3; _bz++) {
      _sb_safeSetBlock(_sb_lvl, _cx + 9, _yA + 4, _cz + _bz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
      _sb_safeSetBlock(_sb_lvl, _cx + 9, _yA + 5, _cz + _bz, (Math.abs(_bz) === 3) ? "minecraft:sea_lantern" : "minecraft:iron_bars", "minecraft:iron_bars");
    }
    if (typeof _sb_registerArchDecoBoxes === "function") {
      _sb_registerArchDecoBoxes(_sb_p, "base_hq", [[-6, 5, -6, 5, 9, 5]], _cx, _yA, _cz, "none");
    }
  }

  // 6. Build Zone B — Armory & Barracks Wing
  for (let _dx = -6; _dx <= 6; _dx++) {
    for (let _dz = -5; _dz <= 5; _dz++) {
      let _wx = _bx + _dx;
      let _wz = _bz + _dz;
      let _isCorner = (Math.abs(_dx) === 6 && Math.abs(_dz) === 5);
      let _isEdge = (Math.abs(_dx) === 6 || Math.abs(_dz) === 5);
      let _isDoor = (_dz === 5 && _dx >= 2 && _dx <= 4);
      _sb_safeSetBlock(_sb_lvl, _wx, _yB - 1, _wz, _isEdge ? "minecraft:polished_deepslate" : "oritech:machine_plating_block", "minecraft:gray_concrete");
      if (_tier === 0) {
        if (_isCorner) {
          for (let _py = 0; _py <= 2; _py++) _sb_safeSetBlock(_sb_lvl, _wx, _yB + _py, _wz, "oritech:metal_beam_block", "minecraft:iron_bars");
        }
        _sb_safeSetBlock(_sb_lvl, _wx, _yB + 3, _wz, ((Math.abs(_dx + _dz)) % 2 === 0) ? "fcp:camo_net" : "oritech:iron_plating_slab", "minecraft:deepslate_tile_slab");
      } else {
        if (_isEdge) {
          for (let _y1 = 0; _y1 <= 3; _y1++) {
            if (_isDoor && _y1 <= 2) continue;
            if (_isCorner) {
              _sb_safeSetBlock(_sb_lvl, _wx, _yB + _y1, _wz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
            } else if (_y1 === 1 && (Math.abs(_dx) <= 3 || Math.abs(_dz) <= 2)) {
              _sb_safeSetBlock(_sb_lvl, _wx, _yB + _y1, _wz, "oritech:industrial_glass_block", "ae2:quartz_glass");
            } else {
              _sb_safeSetBlock(_sb_lvl, _wx, _yB + _y1, _wz, _y1 === 0 ? "minecraft:polished_deepslate" : "oritech:iron_plating_block", "minecraft:polished_deepslate");
            }
          }
        }
        let _isLampB = ((_dx === -3 || _dx === 3) && _dz === 0);
        _sb_safeSetBlock(_sb_lvl, _wx, _yB + 4, _wz, _isLampB ? "oritech:ceiling_light" : (_isEdge ? "oritech:carbon_plating_block" : "oritech:iron_plating_block"), "minecraft:polished_deepslate");
        if (_isEdge && ((_dx + _dz) % 2 === 0)) {
          _sb_safeSetBlock(_sb_lvl, _wx, _yB + 5, _wz, "oritech:carbon_plating_slab", "minecraft:deepslate_brick_slab");
        }
      }
    }
  }
  // 4 tactical bunks along north wall (bz - 4..-3) + Armory benches along west wall
  let _bedIdsB = ["minecraft:red_bed", "minecraft:blue_bed", "minecraft:green_bed", "minecraft:yellow_bed"];
  let _bedDxB = [-4, -2, 0, 2];
  for (let _bi = 0; _bi < _bedIdsB.length; _bi++) {
    try {
      _sb_lvl.getBlock(_bx + _bedDxB[_bi], _yB, _bz - 4).set(_bedIdsB[_bi], { facing: "north", part: "head" });
      _sb_lvl.getBlock(_bx + _bedDxB[_bi], _yB, _bz - 3).set(_bedIdsB[_bi], { facing: "north", part: "foot" });
    } catch (_eBedB) {}
  }
  _sb_safeSetBlock(_sb_lvl, _bx - 5, _yB, _bz + 1, "minecraft:smithing_table", "minecraft:crafting_table");
  _sb_safeSetBlock(_sb_lvl, _bx - 5, _yB, _bz + 2, "minecraft:anvil", "minecraft:anvil");
  _sb_safeSetBlock(_sb_lvl, _bx - 5, _yB, _bz + 3, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _bx + 5, _yB, _bz - 3, "minecraft:lectern", "minecraft:lectern");
  _sb_safeSetBlock(_sb_lvl, _bx + 5, _yB, _bz - 2, "minecraft:sea_lantern", "minecraft:sea_lantern");
  if (_sb_p.getBoolean("sb_heavy_arms_unlocked")) {
    _sb_srv.runCommandSilent("setblock " + (_bx - 5) + " " + _yB + " " + (_bz - 1) + ' tacz:workbench_c[facing=east,half=lower]{BlockId:"tacz:attachment_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_bx - 5) + " " + (_yB + 1) + " " + (_bz - 1) + ' tacz:workbench_c[facing=east,half=upper]{BlockId:"tacz:attachment_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_bx - 5) + " " + _yB + " " + _bz + ' tacz:workbench_a[facing=east]{BlockId:"tacz:ammo_workbench"} replace');
  }

  // 7. Build Zone C — Reactor & MFFS Substation
  _sb_p.putInt("sb_power_x", _rx);
  _sb_p.putInt("sb_power_y", _yC);
  _sb_p.putInt("sb_power_z", _rz);
  if (_sb_p.getInt("sb_power_lv") >= 1) {
    _sb_buildPowerSubstationV2(_sb_srv, _sb_lvl, _sb_p, _sb_p.getInt("sb_power_lv"));
  } else {
    for (let _dx = -5; _dx <= 5; _dx++) {
      for (let _dz = -4; _dz <= 4; _dz++) {
        let _wx = _rx + _dx;
        let _wz = _rz + _dz;
        let _isEdge = (Math.abs(_dx) === 5 || Math.abs(_dz) === 4);
        let _isCorner = (Math.abs(_dx) === 5 && Math.abs(_dz) === 4);
        let _isDoor = (_dx === -5 && Math.abs(_dz) <= 1) || (_dz === 4 && Math.abs(_dx) <= 1);
        _sb_safeSetBlock(_sb_lvl, _wx, _yC - 1, _wz, _isEdge ? "factory_blocks:hazard" : "minecraft:waxed_copper_grate", "minecraft:polished_deepslate");
        if (_isCorner) {
          _sb_safeSetBlock(_sb_lvl, _wx, _yC, _wz, "oritech:power_pole_block", "superbwarfare:steel_block");
          _sb_safeSetBlock(_sb_lvl, _wx, _yC + 1, _wz, "oritech:metal_girder_block", "minecraft:iron_bars");
          _sb_safeSetBlock(_sb_lvl, _wx, _yC + 2, _wz, "minecraft:sea_lantern", "minecraft:sea_lantern");
        } else if (_tier >= 1 && _isEdge && !_isDoor) {
          _sb_safeSetBlock(_sb_lvl, _wx, _yC, _wz, "oritech:machine_plating_block", "minecraft:polished_deepslate");
          _sb_safeSetBlock(_sb_lvl, _wx, _yC + 1, _wz, "oritech:industrial_glass_block", "minecraft:glass");
          _sb_safeSetBlock(_sb_lvl, _wx, _yC + 2, _wz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        }
      }
    }
    _sb_safeSetBlock(_sb_lvl, _rx, _yC, _rz, "oritech:energite_block", "minecraft:redstone_block");
    _sb_safeSetBlock(_sb_lvl, _rx, _yC + 1, _rz, "minecraft:sea_lantern", "minecraft:sea_lantern");
    _sb_safeSetBlock(_sb_lvl, _rx - 4, _yC, _rz + 2, "celestech:security_console", "minecraft:lectern");
    _sb_safeSetBlock(_sb_lvl, _rx - 4, _yC + 1, _rz + 2, "oritech:tech_button", "minecraft:stone_button");
    _sb_p.putInt("sb_power_console_x", _rx - 4);
    _sb_p.putInt("sb_power_console_y", _yC);
    _sb_p.putInt("sb_power_console_z", _rz + 2);
    if (typeof _sb_registerArchDecoBoxes === "function") {
      _sb_registerArchDecoBoxes(_sb_p, "power_plant", [[-5, -1, -4, 5, 4, 4]], _rx, _yC, _rz, "none");
    }
  }

  // 8. Build Zone D — Heavy Vehicle Hangar & Logistics Yard
  for (let _dx = -7; _dx <= 7; _dx++) {
    for (let _dz = -6; _dz <= 6; _dz++) {
      let _wx = _hx + _dx;
      let _wz = _hz + _dz;
      let _isCorner = (Math.abs(_dx) === 7 && Math.abs(_dz) === 6);
      let _isEdge = (Math.abs(_dx) === 7 || Math.abs(_dz) === 6);
      let _isWestGate = (_dx === -7 && Math.abs(_dz) <= 1);
      let _isSouthPortal = (_dz === 6 && Math.abs(_dx) <= 3);
      let _isHaz = (Math.abs(_dx) === 4 && Math.abs(_dz) <= 4);
      _sb_safeSetBlock(_sb_lvl, _wx, _yD - 1, _wz, _isEdge ? "minecraft:polished_blackstone_bricks" : (_isHaz ? "factory_blocks:hazard" : "minecraft:gray_concrete"), "minecraft:polished_deepslate");
      if (_tier === 0) {
        if (_isCorner) {
          for (let _py = 0; _py <= 3; _py++) _sb_safeSetBlock(_sb_lvl, _wx, _yD + _py, _wz, _py === 3 ? "minecraft:sea_lantern" : "oritech:metal_girder_block", "superbwarfare:steel_block");
        }
      } else {
        if (_isEdge) {
          for (let _y1 = 0; _y1 <= 4; _y1++) {
            if ((_isWestGate || _isSouthPortal) && _y1 <= 3) continue;
            if (_isCorner) {
              _sb_safeSetBlock(_sb_lvl, _wx, _yD + _y1, _wz, "superbwarfare:steel_block", "minecraft:polished_blackstone_bricks");
            } else if (_y1 === 2 && !_isWestGate && !_isSouthPortal) {
              _sb_safeSetBlock(_sb_lvl, _wx, _yD + _y1, _wz, "oritech:industrial_glass_block", "ae2:quartz_glass");
            } else {
              _sb_safeSetBlock(_sb_lvl, _wx, _yD + _y1, _wz, (_y1 === 4) ? "oritech:carbon_plating_block" : "oritech:machine_plating_block", "minecraft:polished_deepslate");
            }
          }
        }
        let _isLampD = ((_dx === -4 || _dx === 4) && (_dz === -3 || _dz === 3));
        _sb_safeSetBlock(_sb_lvl, _wx, _yD + 5, _wz, _isLampD ? "minecraft:sea_lantern" : (_isEdge ? "oritech:carbon_plating_slab" : "oritech:carbon_plating_block"), "minecraft:polished_blackstone_bricks");
      }
    }
  }
  _sb_safeSetBlock(_sb_lvl, _hx + 5, _yD, _hz - 4, "minecraft:lectern", "minecraft:lectern");
  _sb_safeSetBlock(_sb_lvl, _hx + 5, _yD, _hz - 3, "superbwarfare:ammo_box", "minecraft:barrel");
  if (_sb_p.getBoolean("sb_engineer_unlocked")) {
    _sb_srv.runCommandSilent("setblock " + (_hx + 3) + " " + _yD + " " + (_hz - 5) + ' tacz:workbench_b[facing=south,part=foot]{BlockId:"tacz_turrets:turret_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_hx + 4) + " " + _yD + " " + (_hz - 5) + ' tacz:workbench_b[facing=south,part=head]{BlockId:"tacz_turrets:turret_workbench"} replace');
  }
  if (_sb_p.getBoolean("sb_vehicle_unlocked")) {
    _sb_safeSetBlock(_sb_lvl, _hx - 5, _yD, _hz + 2, "automobility:auto_mechanic_table", "minecraft:crafting_table");
    _sb_safeSetBlock(_sb_lvl, _hx - 5, _yD, _hz + 3, "superbwarfare:charging_station", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _hx - 5, _yD, _hz + 4, "fcp:rearm_station", "superbwarfare:ammo_box");
  }

  // 9. Build Zone E — Medbay, Quartermaster & Comms/Radar Spire
  for (let _dx = -6; _dx <= 6; _dx++) {
    for (let _dz = -5; _dz <= 5; _dz++) {
      let _wx = _mx + _dx;
      let _wz = _mz + _dz;
      let _isCorner = (Math.abs(_dx) === 6 && Math.abs(_dz) === 5);
      let _isEdge = (Math.abs(_dx) === 6 || Math.abs(_dz) === 5);
      let _isDoor = (_dz === -5 && _dx >= 2 && _dx <= 4);
      _sb_safeSetBlock(_sb_lvl, _wx, _yE - 1, _wz, _isEdge ? "minecraft:red_concrete" : "minecraft:white_concrete", "minecraft:polished_deepslate");
      if (_tier >= 1) {
        if (_isEdge) {
          for (let _y1 = 0; _y1 <= 3; _y1++) {
            if (_isDoor && _y1 <= 2) continue;
            if (_isCorner) {
              _sb_safeSetBlock(_sb_lvl, _wx, _yE + _y1, _wz, "minecraft:red_concrete", "minecraft:polished_deepslate");
            } else if (_y1 === 1 && (Math.abs(_dx) <= 3 || Math.abs(_dz) <= 2)) {
              _sb_safeSetBlock(_sb_lvl, _wx, _yE + _y1, _wz, "ae2:quartz_glass", "minecraft:glass");
            } else {
              _sb_safeSetBlock(_sb_lvl, _wx, _yE + _y1, _wz, _y1 === 0 ? "minecraft:polished_deepslate" : "minecraft:white_concrete", "minecraft:polished_deepslate");
            }
          }
        }
        let _isLampE = (_dx === 0 && _dz === 0);
        _sb_safeSetBlock(_sb_lvl, _wx, _yE + 4, _wz, _isLampE ? "minecraft:sea_lantern" : (_isEdge ? "minecraft:red_concrete" : "oritech:iron_plating_block"), "minecraft:polished_deepslate");
      }
    }
  }
  _sb_safeSetBlock(_sb_lvl, _mx - 5, _yE, _mz + 3, "minecraft:brewing_stand", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _mx - 4, _yE, _mz + 3, "minecraft:barrel", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _mx - 5, _yE, _mz - 3, "minecraft:lectern", "minecraft:lectern");
  if (_sb_getBaseSlotLv(_sb_p, "medbay") >= 1) {
    _sb_safeSetBlock(_sb_lvl, _mx + 4, _yE, _mz + 2, "celestech:implant_table_" + Math.min(5, _sb_getBaseSlotLv(_sb_p, "medbay")), "minecraft:brewing_stand");
  }
  // Comms Spire atop SW corner of Zone E
  let _spireY = (_tier >= 1) ? (_yE + 5) : (_yE + 1);
  for (let _sy = 0; _sy <= 3; _sy++) {
    _sb_safeSetBlock(_sb_lvl, _mx - 5, _spireY + _sy, _mz + 4, _sy === 3 ? "celestech:star_radar" : "oritech:metal_beam_block", "minecraft:lightning_rod");
  }
  if (_tier >= 3 || _sb_p.getBoolean("sb_vehicle_unlocked")) {
    _sb_buildHelipadV2(_sb_lvl, _hpx, _yHp, _hpz, _sb_p);
  }
  let _msZones = Date.now() - _tZones;

  // 10. Build Irregular 8-Vertex Chamfered Polygonal Perimeter & Road-Aligned Gates
  let _tPerim = Date.now();
  let _poly = _sb_getBasePolyProfile(_sb_p, _r);
  let _worldPoly = [];
  for (let _vi = 0; _vi < _poly.verts.length; _vi++) {
    _worldPoly.push([_cx + _poly.verts[_vi][0], _cz + _poly.verts[_vi][1]]);
  }
  _sb_p.putString("sb_base_polygon_json", JSON.stringify(_worldPoly));

  // Road-aligned gate directions (asymmetric angles along the 8-vertex perimeter)
  let _gateBearings = [
    { dir: "north", zh: "北門", angle: -1.65, face: "north", axis: "x" },
    { dir: "east",  zh: "東門", angle:  0.14, face: "east",  axis: "z" },
    { dir: "south", zh: "南門", angle:  1.42, face: "south", axis: "x" },
    { dir: "west",  zh: "西門", angle: -3.00, face: "west",  axis: "z" }
  ];
  let _gateSpecs = [];
  for (let _gi = 0; _gi < _gateBearings.length; _gi++) {
    let _gb = _gateBearings[_gi];
    let _ux = Math.cos(_gb.angle);
    let _uz = Math.sin(_gb.angle);
    // March outward from (cx, cz) to find exact polygon perimeter intersection
    let _bestR = _r;
    for (let _stepR = Math.max(18, Math.floor(_r * 0.65)); _stepR <= _poly.maxExtent; _stepR++) {
      let _tx = Math.round(_ux * _stepR);
      let _tz = Math.round(_uz * _stepR);
      if (!_sb_isInsideBasePoly(_tx, _tz, _poly)) {
        _bestR = _stepR - 1;
        break;
      }
    }
    let _gx = _cx + Math.round(_ux * _bestR);
    let _gz = _cz + Math.round(_uz * _bestR);
    let _gy = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _gx, _gz, _cy, 0);
    _gateSpecs.push({
      id: "gate_" + _gb.dir,
      dir: _gb.dir,
      zh: _gb.zh,
      axis: _gb.axis,
      face: _gb.face,
      facing: _gb.face,
      gx: _gx,
      gy: _gy,
      gz: _gz,
      width: 5,
      ux: _ux,
      uz: _uz
    });
  }
  _sb_p.putString("sb_base_gates_json", JSON.stringify(_gateSpecs));

  let _isGateCol = function (_wx, _wz) {
    for (let _gi = 0; _gi < _gateSpecs.length; _gi++) {
      let _gs = _gateSpecs[_gi];
      if (Math.hypot(_wx - _gs.gx, _wz - _gs.gz) <= 3.1) return _gs;
    }
    return null;
  };

  let _isGatePortalGuard = function (_qx, _qz) {
    for (let _gi = 0; _gi < _gateSpecs.length; _gi++) {
      let _gs = _gateSpecs[_gi];
      if (!_gs) continue;
      if (_gs.axis === "x") {
        if (Math.abs(_qx - _gs.gx) <= 3 && Math.abs(_qz - _gs.gz) <= 1) return true;
      } else {
        if (Math.abs(_qz - _gs.gz) <= 3 && Math.abs(_qx - _gs.gx) <= 1) return true;
      }
    }
    return false;
  };

  let _wallElevRows = {};
  if (_tier === 0) {
    // T0: Open perimeter firing pits & floodlights at 8 vertices
    for (let _vi = 0; _vi < _worldPoly.length; _vi++) {
      let _vxP = _worldPoly[_vi][0];
      let _vzP = _worldPoly[_vi][1];
      let _vyP = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _vxP, _vzP, _cy, 0);
      if (!_wallElevRows[_vzP]) _wallElevRows[_vzP] = [];
      _wallElevRows[_vzP].push({ x: _vxP, y: _vyP });
      _sb_fillFoundationSkirt(_sb_lvl, _vxP, _vyP, _vzP, true);
      _sb_safeSetBlock(_sb_lvl, _vxP, _vyP - 1, _vzP, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
      _sb_safeSetBlock(_sb_lvl, _vxP, _vyP, _vzP, "oritech:metal_beam_block", "minecraft:polished_deepslate");
      _sb_safeSetBlock(_sb_lvl, _vxP, _vyP + 1, _vzP, "minecraft:sea_lantern", "minecraft:sea_lantern");
      for (let _sd = -1; _sd <= 1; _sd++) {
        _sb_safeSetBlock(_sb_lvl, _vxP + _sd, _vyP, _vzP + (_sd === 0 ? 1 : 0), "superbwarfare:sandbag", "minecraft:polished_deepslate");
      }
    }
  } else {
    // T1..T5: 4-Way directional irregular polygonal curtain wall + firing step catwalk + corner bastions
    for (let _diSync = 0; _diSync < _SB_PERIM_DIRS.length; _diSync++) {
      let _dnSync = _SB_PERIM_DIRS[_diSync];
      let _prevDirW = _sb_p.contains("sb_wall_lv_" + _dnSync) ? _sb_p.getInt("sb_wall_lv_" + _dnSync) : 0;
      _sb_p.putInt("sb_wall_lv_" + _dnSync, Math.max(_prevDirW, _tier));
    }
    let _ext = _poly.maxExtent;
    let _wallTop = (_tier >= 4) ? 4 : 3;
    for (let _dx = -_ext; _dx <= _ext; _dx++) {
      for (let _dz = -_ext; _dz <= _ext; _dz++) {
        if (!_sb_isOnBasePolyWall(_dx, _dz, _poly)) continue;
        let _wx = _cx + _dx;
        let _wz = _cz + _dz;
        let _hitG = _isGateCol(_wx, _wz);
        if (_hitG) continue;
        let _secWlv = Math.max(_tier, _sb_getDirWallLv(_sb_p, _sb_classifyPerimeterDir(_dx, _dz)));
        let _secWallBlk = _sb_getWallBlockForTier(_secWlv);
        let _secWallTop = (_secWlv >= 4) ? 4 : 3;
        let _wy = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _wx, _wz, _cy, 0);
        if (!_wallElevRows[_wz]) _wallElevRows[_wz] = [];
        _wallElevRows[_wz].push({ x: _wx, y: _wy });
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _wy, _wz, true);
        _sb_safeSetBlock(_sb_lvl, _wx, _wy - 1, _wz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
        let _isRib = (Math.abs(_dx + _dz) % 6 === 0);
        for (let _h = 0; _h <= _secWallTop - 1; _h++) {
          let _bId = (_isRib && _h >= 1) ? "superbwarfare:steel_block" : _secWallBlk;
          _sb_safeSetBlock(_sb_lvl, _wx, _wy + _h, _wz, _bId, "minecraft:polished_deepslate");
        }
        let _cren = ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? _secWallBlk : "oritech:carbon_plating_slab";
        _sb_safeSetBlock(_sb_lvl, _wx, _wy + _secWallTop, _wz, _cren, "minecraft:deepslate_brick_slab");
      }
    }
    // Outer spike / barbed wire ring per directional wall tier (T2+, strictly clear of gate cones!)
    let _extS = _poly.maxExtent + 2;
    for (let _dx = -_extS; _dx <= _extS; _dx++) {
      for (let _dz = -_extS; _dz <= _extS; _dz++) {
        if (!_sb_isOnBasePolySpikeRing(_dx, _dz, _poly)) continue;
        let _spDirW = Math.max(_tier, _sb_getDirWallLv(_sb_p, _sb_classifyPerimeterDir(_dx, _dz)));
        if (_spDirW < 2) continue;
        let _wx = _cx + _dx;
        let _wz = _cz + _dz;
        let _nearGate = false;
        for (let _gi = 0; _gi < _gateSpecs.length; _gi++) {
          if (Math.hypot(_wx - _gateSpecs[_gi].gx, _wz - _gateSpecs[_gi].gz) <= 5.5) { _nearGate = true; break; }
        }
        if (_nearGate) continue;
        let _sy = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _wx, _wz, _cy, 0);
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _sy, _wz, false);
        if (_sb_isReplaceable(String(_sb_lvl.getBlock(_wx, _sy - 1, _wz).id))) {
          _sb_safeSetBlock(_sb_lvl, _wx, _sy - 1, _wz, "minecraft:polished_deepslate", "minecraft:polished_deepslate");
        }
        let _sbk = _sb_lvl.getBlock(_wx, _sy, _wz);
        if (_sb_isReplaceable(String(_sbk.id))) {
          _sbk.set(_spDirW >= 3 ? "spikyspikes:iron_spike" : "superbwarfare:barbed_wire");
        }
      }
    }
    // 8 Corner Bastion Towers with climbing ladders
    for (let _vi = 0; _vi < _worldPoly.length; _vi++) {
      let _vxP = _worldPoly[_vi][0];
      let _vzP = _worldPoly[_vi][1];
      let _vyP = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _vxP, _vzP, _cy, 0);
      for (let _ox = -1; _ox <= 1; _ox++) {
        for (let _oz = -1; _oz <= 1; _oz++) {
          _sb_fillFoundationSkirt(_sb_lvl, _vxP + _ox, _vyP, _vzP + _oz, true);
          _sb_safeSetBlock(_sb_lvl, _vxP + _ox, _vyP + _wallTop, _vzP + _oz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        }
      }
      _sb_safeSetBlock(_sb_lvl, _vxP, _vyP + _wallTop + 1, _vzP, "superbwarfare:steel_block", "minecraft:polished_deepslate");
      _sb_safeSetBlock(_sb_lvl, _vxP, _vyP + _wallTop + 2, _vzP, "minecraft:sea_lantern", "minecraft:sea_lantern");
      let _inx = _vxP + (_vxP < _cx ? 2 : -2);
      let _inz = _vzP + (_vzP < _cz ? 2 : -2);
      let _colX = _vxP + (_vxP < _cx ? 1 : -1);
      let _faceLad = (_vxP < _cx) ? "east" : "west";
      for (let _ly = 0; _ly <= _wallTop; _ly++) {
        _sb_safeSetBlock(_sb_lvl, _colX, _vyP + _ly, _inz, "minecraft:polished_basalt", "minecraft:polished_deepslate");
        try { _sb_lvl.getBlock(_inx, _vyP + _ly, _inz).set("minecraft:ladder", { facing: _faceLad }); } catch (_eLadV) {}
      }
    }
    // 4 Road-Aligned Gate Portals + 6m Flared Exterior Causeway Ramps (2m clear of portal doors!)
    for (let _gi = 0; _gi < _gateSpecs.length; _gi++) {
      let _gs = _gateSpecs[_gi];
      let _hpKey = "sb_gate_hp_" + _gs.dir;
      let _isBr = Boolean(_sb_p.contains(_hpKey) && _sb_p.getInt(_hpKey) <= 0);
      let _gsDirLv = _sb_getDirGateLv(_sb_p, _gs.dir);
      _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _cx, _gs.gy, _cz, _r, _gs, _gsDirLv, _isBr, false);
      let _extStartX = Math.round(_gs.gx + _gs.ux * 2);
      let _extStartZ = Math.round(_gs.gz + _gs.uz * 2);
      let _outX = Math.round(_gs.gx + _gs.ux * 7);
      let _outZ = Math.round(_gs.gz + _gs.uz * 7);
      let _outY = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _outX, _outZ, _gs.gy, 0);
      _sb_buildSlopedWalkway(_sb_lvl, _extStartX, _gs.gy, _extStartZ, _outX, _outY, _outZ, 2.35, "minecraft:polished_deepslate", _isGatePortalGuard);
    }
  }

  let _msPerim = Date.now() - _tPerim;

  // 11. Non-Grid Staggered Walkway & 1:2 Sloped Ramp Network Connecting Zones A-E & Gates (never touching gate portals!)
  let _tWalk = Date.now();
  _sb_buildSlopedWalkway(_sb_lvl, _cx - 9, _yA, _cz, _vx + 3, _yV, _vz, 1.35, "minecraft:polished_deepslate");
  _sb_buildSlopedWalkway(_sb_lvl, _cx, _yA, _cz - 9, _bx + 3, _yB, _bz + 6, 1.45, "minecraft:polished_deepslate");
  _sb_buildSlopedWalkway(_sb_lvl, _cx, _yA, _cz - 9, _cx, _yA, _cz - 17, 1.45, "minecraft:polished_deepslate");
  // Zone A East door (_cx + 8, _cz) -> direct exterior spine & Zone C (West + South doors) / Zone D links
  _sb_buildSlopedWalkway(_sb_lvl, _cx + 9, _yA, _cz, _cx + 18, _yA, _cz, 1.45, "minecraft:polished_deepslate");
  _sb_buildSlopedWalkway(_sb_lvl, _cx + 9, _yA, _cz, _rx - 6, _yC, _rz, 1.45, "minecraft:polished_deepslate");
  _sb_buildSlopedWalkway(_sb_lvl, _rx, _yC, _rz + 5, _cx + 18, _yA, _cz, 1.45, "minecraft:polished_deepslate");
  _sb_buildSlopedWalkway(_sb_lvl, _cx + 14, _yA, _cz, _hx - 8, _yD, _hz, 1.65, "minecraft:polished_blackstone_bricks");
  // Zone A South door (_cx, _cz + 8) -> direct exterior spine & Zone E / Zone D links
  _sb_buildSlopedWalkway(_sb_lvl, _cx, _yA, _cz + 9, _cx, _yA, _cz + 18, 1.45, "minecraft:polished_deepslate");
  _sb_buildSlopedWalkway(_sb_lvl, _cx, _yA, _cz + 9, _mx + 3, _yE, _mz - 6, 1.45, "minecraft:polished_deepslate");
  _sb_buildSlopedWalkway(_sb_lvl, _cx, _yA, _cz + 15, _hx - 8, _yD, _hz, 1.65, "minecraft:polished_blackstone_bricks");
  // Outer angled links stopping 2m inside the 4 road-aligned gate portals
  _sb_buildSlopedWalkway(_sb_lvl, _bx + 4, _yB, _bz - 6, Math.round(_gateSpecs[0].gx - _gateSpecs[0].ux * 2), _gateSpecs[0].gy, Math.round(_gateSpecs[0].gz - _gateSpecs[0].uz * 2), 1.65, "minecraft:polished_deepslate", _isGatePortalGuard);
  _sb_buildSlopedWalkway(_sb_lvl, _rx + 6, _yC, _rz + 2, Math.round(_gateSpecs[1].gx - _gateSpecs[1].ux * 2), _gateSpecs[1].gy, Math.round(_gateSpecs[1].gz - _gateSpecs[1].uz * 2), 1.65, "minecraft:polished_deepslate", _isGatePortalGuard);
  _sb_buildSlopedWalkway(_sb_lvl, _hx, _yD, _hz + 7, Math.round(_gateSpecs[2].gx - _gateSpecs[2].ux * 2), _gateSpecs[2].gy, Math.round(_gateSpecs[2].gz - _gateSpecs[2].uz * 2), 1.85, "minecraft:polished_blackstone_bricks", _isGatePortalGuard);
  _sb_buildSlopedWalkway(_sb_lvl, _mx - 4, _yE, _mz - 6, Math.round(_gateSpecs[3].gx - _gateSpecs[3].ux * 2), _gateSpecs[3].gy, Math.round(_gateSpecs[3].gz - _gateSpecs[3].uz * 2), 1.65, "minecraft:polished_deepslate", _isGatePortalGuard);
  if (_tier >= 3 || _sb_p.getBoolean("sb_vehicle_unlocked")) {
    _sb_buildSlopedWalkway(_sb_lvl, _mx, _yE, _mz + 5, _hpx + 4, _yHp, _hpz - 5, 1.55, "minecraft:polished_deepslate");
  }
  // Unobstructed HQ Convoy Cargo Unload Dock flush outside Zone D Hangar South Portal
  for (let _ddx = -2; _ddx <= 2; _ddx++) {
    for (let _ddz = 7; _ddz <= 9; _ddz++) {
      let _dwx = _hx + _ddx;
      let _dwz = _hz + _ddz;
      let _isDockEdge = (Math.abs(_ddx) === 2 || _ddz === 9);
      _sb_fillFoundationSkirt(_sb_lvl, _dwx, _yD, _dwz, _isDockEdge, null, _mp);
      _sb_safeSetBlock(_sb_lvl, _dwx, _yD - 1, _dwz, _isDockEdge ? "factory_blocks:hazard" : "oritech:machine_plating_block", "minecraft:polished_blackstone_bricks");
      _sb_clearColumnAir(_sb_lvl, _dwx, _dwz, _yD, _yD + 4, _mp);
    }
  }
  let _msWalk = Date.now() - _tWalk;

  // 12. Build B1 Bunker at T2+ (or preserve if already built)
  let _tVault = Date.now();
  if (_tier >= 2 || _sb_p.getBoolean("sb_b1_built")) {
    _sb_buildB1BunkerV2(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz);
    _sb_p.putBoolean("sb_b1_built", true);
  }

  // 13. Persist sb_base_zones_json, sb_base_terraces_json, sb_base_outer_r, sb_sally_ports_json, sb_patrol_waypoints_json
  let _silos = [];
  if (_tier >= 5) {
    let _siloOffs = [[-46, -18], [46, -18], [-46, 18], [46, 18]];
    for (let _si = 0; _si < _siloOffs.length; _si++) {
      let _sx = _cx + _siloOffs[_si][0];
      let _sz = _cz + _siloOffs[_si][1];
      let _sy = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _sx, _sz, _cy, 0);
      _sb_gradeZonePadAndSkirt(_sb_lvl, _sx - 3, _sx + 3, _sz - 3, _sz + 3, _sy, 8);
      for (let _px = -3; _px <= 3; _px++) {
        for (let _pz = -3; _pz <= 3; _pz++) {
          let _rS = Math.max(Math.abs(_px), Math.abs(_pz));
          let _isB = (_rS === 2);
          let _isC = (Math.abs(_px) === 3 && Math.abs(_pz) === 3);
          let _isOut = (_rS === 3);
          let _blk = _isC ? "minecraft:sea_lantern" : (_isOut ? "oritech:reactor_vent" : (_isB ? (((_px + _pz) % 2 === 0) ? "minecraft:yellow_concrete" : "oritech:carbon_plating_block") : "oritech:machine_plating_block"));
          _sb_safeSetBlock(_sb_lvl, _sx + _px, _sy - 1, _sz + _pz, _blk, "minecraft:polished_deepslate");
        }
      }
      _silos.push({ x: _sx, y: _sy, z: _sz });
    }
  }

  let _zonesObj = {
    zone_a_core: _zoneA,
    zone_b_armory: _zoneB,
    zone_c_reactor: _zoneC,
    zone_d_hangar: _zoneD,
    zone_e_medbay_comms: _zoneE,
    vault: { x: _vx, y: _yV, z: _vz, minX: _vx - 2, maxX: _vx + 2, minZ: _vz - 2, maxZ: _vz + 2 },
    b1_ae2: { x: _cx - 1, y: _cy - 6, z: _cz - 6, minX: _cx - 5, maxX: _cx + 2, minZ: _cz - 7, maxZ: _cz - 4 },
    b2_elevator: { x: _cx + 10, y: _cy, z: _cz - 2 },
    mffs_projector: { x: _rx + 3, y: _yC, z: _rz - 2 },
    helipad: { x: _hpx, y: _yHp, z: _hpz, minX: _hpx - 6, maxX: _hpx + 6, minZ: _hpz - 6, maxZ: _hpz + 6 },
    bay_command: { x: _cx + 4, y: _yA, z: _cz + 4, minX: _zoneA.minX, maxX: _zoneA.maxX, minZ: _zoneA.minZ, maxZ: _zoneA.maxZ },
    bay_armory: { x: _bx + 3, y: _yB, z: _bz - 2, minX: _zoneB.minX, maxX: _zoneB.maxX, minZ: _zoneB.minZ, maxZ: _zoneB.maxZ },
    bay_medbay: { x: _mx - 2, y: _yE, z: _mz - 2, minX: _zoneE.minX, maxX: _zoneE.maxX, minZ: _zoneE.minZ, maxZ: _zoneE.maxZ },
    bay_garage: { x: _hx + 3, y: _yD, z: _hz - 2, minX: _zoneD.minX, maxX: _zoneD.maxX, minZ: _zoneD.minZ, maxZ: _zoneD.maxZ },
    bay_teleport: { x: _rx - 2, y: _yC, z: _rz + 2, minX: _zoneC.minX, maxX: _zoneC.maxX, minZ: _zoneC.minZ, maxZ: _zoneC.maxZ },
    npc_core_terminal: { x: _cx - 4, y: _yA, z: _cz + 4, face: "east" },
    npc_quartermaster: { x: _cx + 4, y: _yA, z: _cz - 4, face: "west" },
    npc_gunsmith: { x: _bx + 2, y: _yB, z: _bz + 2, face: "south" },
    npc_armorer: { x: _bx - 2, y: _yB, z: _bz + 2, face: "east" },
    npc_heavy_arms: { x: _bx - 3, y: _yB, z: _bz - 1, face: "east" },
    npc_engineer: { x: _hx + 1, y: _yD, z: _hz - 3, face: "west" },
    npc_vehicle_dealer: { x: _hx - 3, y: _yD, z: _hz + 2, face: "east" },
    npc_tech_trader: { x: _rx - 2, y: _yC, z: _rz - 2, face: "south" },
    npc_medic_trader: { x: _mx - 2, y: _yE, z: _mz + 1, face: "east" },
    ct_drone_hangar: { x: _mx, y: _yE + 5, z: _mz },
    ct_weather_shield: { x: _cx, y: (_tier >= 2 ? _yA + 9 : _yA + 5), z: _cz - 4 },
    ct_stellar_cannon: { x: _bx, y: _yB + 5, z: _bz },
    ct_shipyard: { x: _cx - 32, y: _yHp, z: _cz + 18 },
    power_grid_emergency_console: { x: _sb_p.getInt("sb_power_console_x") || (_rx - 3), y: _yC, z: _sb_p.getInt("sb_power_console_z") || (_rz + 2) },
    hq_cargo_unload_dock: { x: _hx, y: _yD, z: _hz + 8, minX: _hx - 2, maxX: _hx + 2, minZ: _hz + 7, maxZ: _hz + 9 },
    silos: _silos
  };
  _sb_p.putString("sb_base_zones_json", JSON.stringify(_zonesObj));
  _sb_syncBaseSlotsJson(_sb_p);
  _sb_p.putInt("sb_base_outer_r", _r);
  _sb_p.putInt("sb_wall_lv", _tier);

  let _terraces = [
    { slot: "zone_a_core", terrace_y: _yA, minX: _zoneA.minX, maxX: _zoneA.maxX, minZ: _zoneA.minZ, maxZ: _zoneA.maxZ },
    { slot: "zone_b_armory", terrace_y: _yB, minX: _zoneB.minX, maxX: _zoneB.maxX, minZ: _zoneB.minZ, maxZ: _zoneB.maxZ },
    { slot: "zone_c_reactor", terrace_y: _yC, minX: _zoneC.minX, maxX: _zoneC.maxX, minZ: _zoneC.minZ, maxZ: _zoneC.maxZ },
    { slot: "zone_d_hangar", terrace_y: _yD, minX: _zoneD.minX, maxX: _zoneD.maxX, minZ: _zoneD.minZ, maxZ: _zoneD.maxZ },
    { slot: "zone_e_medbay_comms", terrace_y: _yE, minX: _zoneE.minX, maxX: _zoneE.maxX, minZ: _zoneE.minZ, maxZ: _zoneE.maxZ }
  ];
  for (let _giT = 0; _giT < _gateSpecs.length; _giT++) {
    let _gtT = _gateSpecs[_giT];
    if (!_gtT) continue;
    let _gxT = Math.round(Number(_gtT.gx));
    let _gzT = Math.round(Number(_gtT.gz));
    let _gyT = Math.round(Number(_gtT.gy !== undefined ? _gtT.gy : _cy));
    _terraces.push({
      slot: "gate_" + String(_gtT.dir || _gtT.face || _giT),
      terrace_y: _gyT,
      minX: _gxT - 5,
      maxX: _gxT + 5,
      minZ: _gzT - 5,
      maxZ: _gzT + 5
    });
  }
  let _rowKeysT = Object.keys(_wallElevRows);
  for (let _rkI = 0; _rkI < _rowKeysT.length; _rkI++) {
    let _wzRow = Number(_rowKeysT[_rkI]);
    let _ptsRow = _wallElevRows[_rowKeysT[_rkI]];
    if (!Array.isArray(_ptsRow) || _ptsRow.length === 0) continue;
    _ptsRow.sort(function (a, b) { return a.x - b.x; });
    let _runStart = _ptsRow[0].x;
    let _runEnd = _ptsRow[0].x;
    let _runY = _ptsRow[0].y;
    for (let _piR = 1; _piR < _ptsRow.length; _piR++) {
      let _ptR = _ptsRow[_piR];
      if (_ptR.x <= _runEnd + 1 && _ptR.y === _runY) {
        if (_ptR.x > _runEnd) _runEnd = _ptR.x;
      } else {
        _terraces.push({ slot: "wall_band", terrace_y: _runY, minX: _runStart, maxX: _runEnd, minZ: _wzRow, maxZ: _wzRow });
        _runStart = _ptR.x;
        _runEnd = _ptR.x;
        _runY = _ptR.y;
      }
    }
    _terraces.push({ slot: "wall_band", terrace_y: _runY, minX: _runStart, maxX: _runEnd, minZ: _wzRow, maxZ: _wzRow });
  }
  _sb_p.putString("sb_base_terraces_json", JSON.stringify(_terraces));

  let _sallyNodes = [];
  for (let _si = 0; _si < _worldPoly.length; _si += 2) {
    let _vxS = _worldPoly[_si][0];
    let _vzS = _worldPoly[_si][1];
    let _syS = (_hqMode === "sea") ? _cy : _sb_sampleZonePadY(_sb_lvl, _vxS, _vzS, _cy, 0);
    let _odx = (_vxS >= _cx) ? 3 : -3;
    let _odz = (_vzS >= _cz) ? 3 : -3;
    _sallyNodes.push({
      id: "sally_" + _si,
      face: (_vzS < _cz) ? "north" : "south",
      x: _vxS, y: _syS, z: _vzS,
      outX: _vxS + _odx, outY: _syS, outZ: _vzS + _odz,
      oneWay: true
    });
  }
  _sb_p.putString("sb_sally_ports_json", JSON.stringify(_sallyNodes));

  let _hqWaypoints = [
    [_zoneA.x, _yA + 1, _zoneA.z + 3],
    [_zoneB.x, _yB + 1, _zoneB.z],
    [_zoneC.x, _yC + 1, _zoneC.z],
    [_zoneD.x, _yD + 1, _zoneD.z],
    [_zoneE.x, _yE + 1, _zoneE.z]
  ];
  let _wpObj = {};
  try {
    let _prevWp = String(_sb_p.getString("sb_patrol_waypoints_json") || "{}");
    if (_prevWp && _prevWp.charAt(0) === "{") _wpObj = JSON.parse(_prevWp) || {};
  } catch (_eWp) { _wpObj = {}; }
  _wpObj.hq = _hqWaypoints;
  _sb_p.putString("sb_patrol_waypoints_json", JSON.stringify(_wpObj));

  // 14. Build Base Vault & re-activate unlocked facilities in their graded Zone anchors
  if (typeof _sb_buildBaseVault === "function") {
    _sb_buildBaseVault(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz);
  }
  if (_sb_p.getBoolean("sb_ae2_unlocked")) {
    _sb_buildB1AE2Room(_sb_srv, _sb_lvl, _sb_p);
  }
  if (_hqMode === "sea") {
    _sb_placeSeaRescueLadders(_sb_lvl, _cx, _cy, _cz);
  }
  let _msVault = Date.now() - _tVault;

  // 15. Mandatory Post-Build 1F Interior Clearance Verification (100% passable 1F & doorways)
  let _tInt = Date.now();
  _sb_clearAndVerify1FInterior(_sb_lvl, [_zoneA, _zoneB, _zoneC, _zoneD, _zoneE]);
  let _sweepRad = Math.max(Math.max(_prevR || 0, _r) + 28, 72);
  _sb_sweepStrayBuildDrops(_sb_lvl, _cx, _cy, _cz, _sweepRad, true);
  let _msInt = Date.now() - _tInt;

  try {
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_Bridge) {
      _Bridge.setHqProtectionBounds(_cx - _r - 16, _cy - 24, _cz - _r - 16, _cx + _r + 16, _cy + 128, _cz + _r + 16);
    }
  } catch (_eHb) {}

  // Preserve existing damaged/breached gate HP across upgrades; only initialize missing keys
  if (_tier >= 1) {
    let _gDirsInit = ["north", "south", "east", "west"];
    for (let _gdi = 0; _gdi < _gDirsInit.length; _gdi++) {
      let _gdName = _gDirsInit[_gdi];
      let _gk = "sb_gate_hp_" + _gdName;
      if (!_sb_p.contains(_gk)) {
        _sb_p.putInt(_gk, _sb_getDirGateMaxHp(_sb_p, _gdName));
      }
    }
    if (typeof _sb_syncAllGateHolograms === "function") {
      _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p);
    }
  }
  _sb_gateOpenMap = {};
  let _tRoads = Date.now();
  let _wfPhaseNow = Number(_sb_p.getInt("sb_wf_phase") || 0);
  if (typeof _sb_resyncRoadsForEndpoint === "function" && _wfPhaseNow >= 1 && _sb_p.getBoolean("sb_wf_initial_built")) {
    _sb_resyncRoadsForEndpoint(_sb_lvl, _sb_p, "base", _r, 3, _cy, _sb_srv);
  }
  let _msRoads = Date.now() - _tRoads;
  let _tPost = Date.now();
  if (typeof _SB_HOOKS === "object" && Array.isArray(_SB_HOOKS.postHqBuild)) {
    for (let _hi = 0; _hi < _SB_HOOKS.postHqBuild.length; _hi++) {
      try {
        _SB_HOOKS.postHqBuild[_hi](_sb_srv, _sb_lvl, _sb_p, _tier, _r);
      } catch (_ePhb) {}
    }
  }
  let _msPost = Date.now() - _tPost;
  _sb_sweepStrayBuildDrops(_sb_lvl, _cx, _cy, _cz, _sweepRad, true);
  console.info("[StarfallBastion] hq_v2_ms tier=" + _tier + " mode=" + _hqMode + " prep=" + _msPrep + " dis=" + _msDis + " clear=" + _msClr + " grade=" + _msGrade + " zones=" + _msZones + " perim=" + _msPerim + " walk=" + _msWalk + " vault=" + _msVault + " int=" + _msInt + " roads=" + _msRoads + " post=" + _msPost + " total=" + (Date.now() - _tV2Start));
  return true;
}

ServerEvents.loaded(_sb_ev => {
  try {
    if (_sb_ev && _sb_ev.server && _sb_ev.server.persistentData) {
      _sb_syncBasePowerCapacity(_sb_ev.server.persistentData, 0);
    }
  } catch (_eLdPwr) {}
});

if (typeof _SB_HOOKS === "object" && _SB_HOOKS && Array.isArray(_SB_HOOKS.serverTick)) {
  _SB_HOOKS.serverTick.push(function (_ev) {
    try {
      let _p = _ev && _ev.server ? _ev.server.persistentData : null;
      if (_p && (!_p.contains("sb_power_max_kw") || _p.getInt("sb_power_max_kw") < 250)) {
        _sb_syncBasePowerCapacity(_p, Number(_ev.server.tickCount || 0));
      }
    } catch (_eTkPwr) {}
  });
}

if (typeof _sb_registerM2Hooks === "function") {
  _sb_registerM2Hooks();
}
