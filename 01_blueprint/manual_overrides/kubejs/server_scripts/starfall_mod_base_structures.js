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

function _sb_placeArchTemplateTile(_sb_srv, _sb_lvl, _sb_p, _tplKey, _wx, _wy, _wz, _rot, _tileIdx) {
  if (!_sb_srv || !_sb_lvl) return false;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man || !Array.isArray(_man.tiles) || _tileIdx < 0 || _tileIdx >= _man.tiles.length) return false;
  let _r = String(_rot || "none");
  let _sz = Array.isArray(_man.size) ? _man.size : [16, 12, 16];
  if (_tileIdx === 0 && !_sb_isBaseOwnedArchStamp(_tplKey, null)) {
    let _k0 = _sb_archRotateVec(0, 0, _r);
    let _k1 = _sb_archRotateVec(_sz[0] - 1, _sz[2] - 1, _r);
    if (_sb_isInsideHqFootprint(_sb_p, _wx + Math.min(_k0[0], _k1[0]), _wz + Math.min(_k0[1], _k1[1]), _wx + Math.max(_k0[0], _k1[0]), _wz + Math.max(_k0[1], _k1[1]), 4)) {
      console.warn("[StarfallBastion] hq_keepout refused wild structure " + _tplKey + " at " + _wx + "," + _wz);
      return false;
    }
  }
  let _t = _man.tiles[_tileIdx];
  if (!_t) return false;
  let _off = Array.isArray(_t.offset) ? _t.offset : [0, 0, 0];
  let _rotOff = _sb_archRotateVec(Number(_off[0] || 0), Number(_off[2] || 0), _r);
  let _tx = Math.floor(_wx + _rotOff[0]);
  let _ty = Math.floor(_wy + Number(_off[1] || 0));
  let _tz = Math.floor(_wz + _rotOff[1]);
  let _placedSync = false;
  try {
    let _sm = _sb_lvl.getStructureManager();
    let _RL = _sb_cls("net.minecraft.resources.ResourceLocation");
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _SPS = _sb_cls("net.minecraft.world.level.levelgen.structure.templatesystem.StructurePlaceSettings");
    let _RotCls = _sb_cls("net.minecraft.world.level.block.Rotation");
    let _rotEnum = (_r === "clockwise_90") ? _RotCls.CLOCKWISE_90
      : (_r === "180" ? _RotCls.CLOCKWISE_180
      : (_r === "counterclockwise_90" ? _RotCls.COUNTERCLOCKWISE_90 : _RotCls.NONE));
    if (_sm && _RL && _Pos && _SPS && _rotEnum) {
      let _opt = _sm.get(_RL.tryParse(String(_t.template)));
      if (_opt && _opt.isPresent()) {
        let _cfg = (new _SPS()).setRotation(_rotEnum).setIgnoreEntities(true);
        try {
          let _LS = _sb_cls("net.minecraft.world.level.levelgen.structure.templatesystem.LiquidSettings");
          if (_LS && typeof _cfg.setLiquidSettings === "function") {
            _cfg.setLiquidSettings(_LS.IGNORE_WATERLOGGING);
          }
        } catch (_eLs) {}
        let _pPos = new _Pos(_tx, _ty, _tz);
        _opt.get().placeInWorld(_sb_lvl, _pPos, _pPos, _cfg, _sb_lvl.getRandom(), 50);
        _placedSync = true;
      }
    }
  } catch (_ePlaceSync) {
    console.warn("[StarfallBastion] Synchronous structure tile place fallback (" + _t.template + "): " + _ePlaceSync);
  }
  if (!_placedSync) {
    _sb_srv.runCommandSilent("place template " + _t.template + " " + _tx + " " + _ty + " " + _tz + " " + _r + " none 1.0 0");
  }
  return true;
}

function _sb_finishArchTemplateDeco(_sb_lvl, _sb_p, _tplKey, _wx, _wy, _wz, _rot, _decoTag) {
  if (!_sb_lvl) return;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man) return;
  let _r = String(_rot || "none");
  let _sz = Array.isArray(_man.size) ? _man.size : [16, 12, 16];
  if (_decoTag && _sb_p && typeof _sb_registerArchDecoBoxes === "function" && Array.isArray(_man.deco_boxes)) {
    _sb_registerArchDecoBoxes(_sb_p, _decoTag, _man.deco_boxes, _wx, _wy, _wz, _r);
  }
  try {
    let _c0K = _sb_archRotateVec(0, 0, _r);
    let _c1K = _sb_archRotateVec(_sz[0] - 1, _sz[2] - 1, _r);
    let _BridgeK = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BridgeK && typeof _BridgeK.activateKineticDeco === "function") {
      _BridgeK.activateKineticDeco(
        _sb_lvl,
        _wx + Math.min(_c0K[0], _c1K[0]),
        _wy,
        _wz + Math.min(_c0K[1], _c1K[1]),
        _wx + Math.max(_c0K[0], _c1K[0]),
        _wy + Number(_sz[1] || 12),
        _wz + Math.max(_c0K[1], _c1K[1])
      );
    }
  } catch (_eKinAct) {}
}

function _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, _wx, _wy, _wz, _rot, _decoTag, _clearSky) {
  if (!_sb_srv || !_sb_lvl) return false;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man || !Array.isArray(_man.tiles) || _man.tiles.length === 0) return false;
  let _r = String(_rot || "none");
  let _sz = Array.isArray(_man.size) ? _man.size : [16, 12, 16];
  if (!_sb_isBaseOwnedArchStamp(_tplKey, _decoTag)) {
    let _k0 = _sb_archRotateVec(0, 0, _r);
    let _k1 = _sb_archRotateVec(_sz[0] - 1, _sz[2] - 1, _r);
    if (_sb_isInsideHqFootprint(_sb_p, _wx + Math.min(_k0[0], _k1[0]), _wz + Math.min(_k0[1], _k1[1]), _wx + Math.max(_k0[0], _k1[0]), _wz + Math.max(_k0[1], _k1[1]), 4)) {
      console.warn("[StarfallBastion] hq_keepout refused wild structure " + _tplKey + " (" + _decoTag + ") at " + _wx + "," + _wz);
      return false;
    }
  }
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
          try {
            let _LS = _sb_cls("net.minecraft.world.level.levelgen.structure.templatesystem.LiquidSettings");
            if (_LS && typeof _cfg.setLiquidSettings === "function") {
              _cfg.setLiquidSettings(_LS.IGNORE_WATERLOGGING);
            }
          } catch (_eLs) {}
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
  try {
    let _c0K = _sb_archRotateVec(0, 0, _r);
    let _c1K = _sb_archRotateVec(_sz[0] - 1, _sz[2] - 1, _r);
    let _BridgeK = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BridgeK && typeof _BridgeK.activateKineticDeco === "function") {
      _BridgeK.activateKineticDeco(
        _sb_lvl,
        _wx + Math.min(_c0K[0], _c1K[0]),
        _wy,
        _wz + Math.min(_c0K[1], _c1K[1]),
        _wx + Math.max(_c0K[0], _c1K[0]),
        _wy + Number(_sz[1] || 12),
        _wz + Math.max(_c0K[1], _c1K[1])
      );
    }
  } catch (_eKinAct) {}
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

function _sb_promoteMultiblockChunks(_sb_lvl, _bx, _by, _bz, _rad) {
  if (!_sb_lvl) return;
  let _HP = null;
  try { _HP = _sb_cls("com.starfall.bridge.StarfallServerHotpaths"); } catch (_eHpCls) {}
  let _cMinX = (_bx - _rad) >> 4;
  let _cMaxX = (_bx + _rad) >> 4;
  let _cMinZ = (_bz - _rad) >> 4;
  let _cMaxZ = (_bz + _rad) >> 4;
  for (let _cx = _cMinX; _cx <= _cMaxX; _cx++) {
    for (let _cz = _cMinZ; _cz <= _cMaxZ; _cz++) {
      try {
        if (typeof _sb_lvl.getChunk === "function") _sb_lvl.getChunk(_cx, _cz);
        if (_HP && typeof _HP.ensureWaveChunkAccessible === "function") {
          _HP.ensureWaveChunkAccessible(_sb_lvl, (_cx << 4) + 8, _by, (_cz << 4) + 8);
        } else if (typeof _sb_lvl.setChunkForced === "function") {
          _sb_lvl.setChunkForced(_cx, _cz, true);
        }
      } catch (_eChunk) {}
    }
  }
  try {
    let _PosCk = _sb_cls("net.minecraft.core.BlockPos");
    let _pCk = new _PosCk((_bx >> 4) << 4, _by, (_bz >> 4) << 4);
    if (typeof _sb_lvl.shouldTickBlocksAt === "function" && !_sb_lvl.shouldTickBlocksAt(_pCk)) {
      let _cs = _sb_lvl.getChunkSource();
      if (_cs && typeof _cs.tick === "function") {
        _cs.tick(() => true, false);
      }
    }
  } catch (_eTickPump) {}
}

function _sb_clearCelesTechModelVolume(_sb_lvl, _be, _bx, _by, _bz, _keepAbove) {
  if (!_sb_lvl || !_be || typeof _be.volumenModelo !== "function") return;
  try {
    let _BlocksV = _sb_cls("net.minecraft.world.level.block.Blocks");
    let _volList = _be.volumenModelo();
    if (!_volList) return;
    for (let _vi = 0; _vi < _volList.size(); _vi++) {
      let _vp = _volList.get(_vi);
      if (!_vp) continue;
      if (_vp.getX() === _bx && _vp.getY() === _by && _vp.getZ() === _bz) continue;
      if (_keepAbove && _vp.getX() === _bx && _vp.getY() === (_by + 1) && _vp.getZ() === _bz) continue;
      let _vst = _sb_lvl.getBlockState(_vp);
      if (_vst && !_vst.isAir()) {
        if (_vst.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _vp);
        _sb_lvl.setBlock(_vp, _BlocksV.AIR.defaultBlockState(), 50);
      }
    }
  } catch (_eVolClr) {}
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
    // Multibloque.cargada() requires level.shouldTickBlocksAt(chunkOrigin) === true synchronously.
    _sb_promoteMultiblockChunks(_sb_lvl, _bx, _by, _bz, _isReactor ? 16 : 8);

    if (!_isReactor) {
      let _upPos = new _Pos(_bx, _by + 1, _bz);
      let _upSt0 = _sb_lvl.getBlockState(_upPos);
      if (_upSt0 && !_upSt0.isAir()) {
        if (_upSt0.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _upPos);
        _sb_lvl.setBlock(_upPos, _Blocks.AIR.defaultBlockState(), 50);
      }
      let _beG0 = _sb_lvl.getBlockEntity(_pos);
      if (_beG0) {
        try { if (typeof _beG0.deshacer === "function") _beG0.deshacer(); } catch (_eDesG0) {}
        _sb_clearCelesTechModelVolume(_sb_lvl, _beG0, _bx, _by, _bz, true);
      }
      let _st = _sb_lvl.getBlockState(_pos);
      _st.getBlock().setPlacedBy(_sb_lvl, _pos, _st, null, _IS.EMPTY);
      let _beG = _sb_lvl.getBlockEntity(_pos);
      if (_beG && typeof _beG.isFormado === "function" && !_beG.isFormado()) {
        // Ensure (0,1,0) keeps celestech:machine_part (never overwrite with machine_structure_*)
        let _mpRl = _RL.tryParse("celestech:machine_part");
        if (_mpRl && _Reg.BLOCK.containsKey(_mpRl)) {
          _sb_lvl.setBlock(_upPos, _Reg.BLOCK.get(_mpRl).defaultBlockState(), 3);
        }
        _sb_clearCelesTechModelVolume(_sb_lvl, _beG, _bx, _by, _bz, true);
        _beG.comprobarEstructura();
        _beG.setChanged();
      }
      return Boolean(_beG && typeof _beG.isFormado === "function" ? _beG.isFormado() : true);
    }

    let _stR = _sb_lvl.getBlockState(_pos);
    let _beR = _sb_lvl.getBlockEntity(_pos);
    if (!_beR) return false;
    try { if (typeof _beR.deshacer === "function") _beR.deshacer(); } catch (_eDesR0) {}

    // Pre-clear reactor_plant decorative floor/trim blocks across the entire reactor + GeckoLib hitbox footprint
    let _boxR = 2;
    let _boxH = (Number(_lv || 4) >= 5) ? 5 : 3;
    for (let _dyC = 0; _dyC <= _boxH; _dyC++) {
      for (let _dxC = -_boxR; _dxC <= _boxR; _dxC++) {
        for (let _dzC = -_boxR; _dzC <= _boxR; _dzC++) {
          if (_dxC === 0 && _dyC === 0 && _dzC === 0) continue;
          let _cp = new _Pos(_bx + _dxC, _by + _dyC, _bz + _dzC);
          let _cst = _sb_lvl.getBlockState(_cp);
          if (_cst && !_cst.isAir()) {
            if (_cst.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _cp);
            _sb_lvl.setBlock(_cp, _Blocks.AIR.defaultBlockState(), 50);
          }
        }
      }
    }
    _sb_clearCelesTechModelVolume(_sb_lvl, _beR, _bx, _by, _bz, false);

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
    _sb_clearCelesTechModelVolume(_sb_lvl, _beR, _bx, _by, _bz, false);
    _beR = _sb_lvl.getBlockEntity(_pos) || _beR;
    _beR.comprobarEstructura();
    _beR.setChanged();
    let _formed = (typeof _beR.isFormado === "function") ? Boolean(_beR.isFormado()) : true;
    if (!_formed && typeof _beR.construirEstructuraParaPruebas === "function" && _wallBlk && _wallBlk !== _Blocks.AIR) {
      try {
        _beR.construirEstructuraParaPruebas(_wallBlk.defaultBlockState());
        _sb_clearCelesTechModelVolume(_sb_lvl, _beR, _bx, _by, _bz, false);
        _beR.comprobarEstructura();
        _beR.setChanged();
        _formed = Boolean(_beR.isFormado());
      } catch (_eReactForm) {}
    }
    if (!_formed) {
      try {
        let _srvMb = _sb_lvl.server;
        if (_srvMb && typeof _srvMb.scheduleInTicks === "function") {
          _srvMb.scheduleInTicks(2, () => {
            try {
              _sb_promoteMultiblockChunks(_sb_lvl, _bx, _by, _bz, 16);
              let _beLater = _sb_lvl.getBlockEntity(_pos);
              if (!_beLater) return;
              if (typeof _beLater.isFormado === "function" && _beLater.isFormado()) return;
              _sb_clearCelesTechModelVolume(_sb_lvl, _beLater, _bx, _by, _bz, false);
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

function _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, _cx, _cy, _cz, _decoTag) {
  if (!_sb_srv || !_sb_lvl) return null;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man || !Array.isArray(_man.tiles) || _man.tiles.length === 0) return null;
  let _off = Array.isArray(_man.stamp_offset_hq_rel)
    ? _man.stamp_offset_hq_rel
    : [0, -Math.floor(Number(_man.ground_y || 0)), 0];
  let _wx = Math.floor(Number(_cx) + Number(_off[0] || 0));
  let _wy = Math.floor((Number(_cy) - 1) + Number(_off[1] || 0));
  let _wz = Math.floor(Number(_cz) + Number(_off[2] || 0));
  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, _wx, _wy, _wz, "none", _decoTag, false);
  return _man;
}

function _sb_findManifestSocketWorldPos(_man, _cx, _cy, _cz, _nameSubstr, _fbDx, _fbDy, _fbDz) {
  let _deckBlkY = Math.floor(Number(_cy) - 1);
  if (_man && Array.isArray(_man.sockets)) {
    for (let _si = 0; _si < _man.sockets.length; _si++) {
      let _sk = _man.sockets[_si];
      if (_sk && String(_sk.name || "").indexOf(_nameSubstr) !== -1 && Array.isArray(_sk.hq_rel_pos) && _sk.hq_rel_pos.length >= 3) {
        return {
          x: Math.floor(Number(_cx) + Number(_sk.hq_rel_pos[0])),
          y: Math.floor(_deckBlkY + Number(_sk.hq_rel_pos[1])),
          z: Math.floor(Number(_cz) + Number(_sk.hq_rel_pos[2]))
        };
      }
    }
  }
  return {
    x: Math.floor(Number(_cx) + Number(_fbDx || 0)),
    y: Math.floor(Number(_cy) + Number(_fbDy || 0)),
    z: Math.floor(Number(_cz) + Number(_fbDz || 0))
  };
}

function _sb_discardManifestPatrolNpcsByGroup(_sb_lvl, _cx, _cy, _cz, _rad, _groupId) {
  if (!_sb_lvl || !_groupId) return 0;
  let _removed = 0;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _box = new _AABB(_cx - _rad, _cy - 32, _cz - _rad, _cx + _rad, _cy + 64, _cz + _rad);
    let _ents = _sb_lvl.getEntitiesWithin(_box);
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (_e && _e.persistentData && String(_e.persistentData.getString("sb_patrol_group") || "") === String(_groupId)) {
        _e.discard();
        _removed++;
      }
    }
  } catch (_eDiscP) {}
  return _removed;
}

function _sb_snapNpcWalkablePos(_sb_lvl, _wx, _wy, _wz) {
  let _fx0 = Number(_wx);
  let _fy0 = Number(_wy);
  let _fz0 = Number(_wz);
  let _bx0 = Math.floor(_fx0);
  let _by0 = Math.floor(_fy0);
  let _bz0 = Math.floor(_fz0);
  if (!_sb_lvl) return { x: _bx0 + 0.5, y: _by0, z: _bz0 + 0.5 };
  try {
    let _BPw = _sb_cls("net.minecraft.core.BlockPos");
    let _isAirId = function (_id) {
      return _id === "minecraft:air" || _id === "minecraft:cave_air" || _id === "minecraft:void_air";
    };
    let _isClearAndSupported = function (_tx, _ty, _tz) {
      let _pFoot = new _BPw(_tx, Math.floor(_ty + 0.1), _tz);
      let _pHead = new _BPw(_tx, Math.floor(_ty + 1.5), _tz);
      let _bsFoot = _sb_lvl.getBlockState(_pFoot);
      let _bsHead = _sb_lvl.getBlockState(_pHead);
      if ((_bsFoot && _bsFoot.isSuffocating(_sb_lvl, _pFoot)) || (_bsHead && _bsHead.isSuffocating(_sb_lvl, _pHead))) {
        return false;
      }
      for (let _sDy = 0; _sDy >= -2; _sDy--) {
        let _flId = String(_sb_lvl.getBlock(_tx, _ty + _sDy, _tz).id || "minecraft:air");
        if (!_isAirId(_flId)) return true;
      }
      return false;
    };
    if (_isClearAndSupported(_bx0, _by0, _bz0)) {
      return { x: _bx0 + 0.5, y: _by0, z: _bz0 + 0.5 };
    }
    let _dys = [0, 1, -1, 2];
    for (let _r = 0; _r <= 4; _r++) {
      for (let _di = 0; _di < _dys.length; _di++) {
        let _ty = _by0 + _dys[_di];
        for (let _dx = -_r; _dx <= _r; _dx++) {
          for (let _dz = -_r; _dz <= _r; _dz++) {
            if (Math.max(Math.abs(_dx), Math.abs(_dz)) !== _r) continue;
            if (_isClearAndSupported(_bx0 + _dx, _ty, _bz0 + _dz)) {
              return { x: _bx0 + _dx + 0.5, y: _ty, z: _bz0 + _dz + 0.5 };
            }
          }
        }
      }
    }
  } catch (_eSnapNpc) {}
  return { x: _bx0 + 0.5, y: _by0, z: _bz0 + 0.5 };
}

function _sb_spawnManifestPatrolNpcs(_sb_srv, _sb_lvl, _sb_p, _tplKey, _originX, _deckBlkY, _originZ, _mode, _groupId, _opOpt) {
  if (!_sb_lvl || !_tplKey) return 0;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man || !Array.isArray(_man.npc_anchors) || _man.npc_anchors.length === 0) return 0;
  let _radClr = (_mode === "hq_slot") ? 168 : ((_mode === "enemy_citadel") ? 64 : 40);
  _sb_discardManifestPatrolNpcsByGroup(_sb_lvl, _originX, _deckBlkY + 1, _originZ, _radClr, _groupId);

  let _Comp = _sb_cls("net.minecraft.network.chat.Component");
  let _Attr = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
  let _CB = null;
  try { _CB = _sb_cls("com.starfall.bridge.StarfallCombatBridge"); } catch (_eCbN) {}
  let _isEnemy = (_mode === "enemy_outpost" || _mode === "enemy_citadel");
  if (!_isEnemy && _sb_srv) {
    try {
      _sb_srv.runCommandSilent("scoreboard teams add sb_ambient_crew");
      _sb_srv.runCommandSilent("scoreboard teams modify sb_ambient_crew collisionRule never");
    } catch (_eTmP) {}
  }

  let _relField = (_mode === "hq_slot") ? "hq_rel_pos" : "center_rel_pos";
  let _eRoles = ["sb_role_rifleman", "sb_role_heavy", "sb_role_marksman", "sb_role_breacher", "sb_role_at"];
  let _spawned = 0;

  for (let _ni = 0; _ni < _man.npc_anchors.length; _ni++) {
    let _na = _man.npc_anchors[_ni];
    if (!_na) continue;
    let _rp = Array.isArray(_na[_relField]) ? _na[_relField] : (Array.isArray(_na.pos) ? _na.pos : null);
    if (!_rp || _rp.length < 3) continue;
    let _rawWx = Number(_originX) + Number(_rp[0]) + 0.5;
    let _rawWy = Number(_deckBlkY) + Number(_rp[1]);
    let _rawWz = Number(_originZ) + Number(_rp[2]) + 0.5;
    let _snSpawn = _sb_snapNpcWalkablePos(_sb_lvl, _rawWx, _rawWy, _rawWz);
    let _wx = _snSpawn.x;
    let _wy = _snSpawn.y;
    let _wz = _snSpawn.z;

    let _worldPath = [];
    if (Array.isArray(_na.patrol_path) && _na.patrol_path.length > 0) {
      for (let _pi = 0; _pi < _na.patrol_path.length; _pi++) {
        let _wp = _na.patrol_path[_pi];
        if (Array.isArray(_wp) && _wp.length >= 3) {
          let _snWp = _sb_snapNpcWalkablePos(
            _sb_lvl,
            Number(_originX) + Number(_wp[0]) + 0.5,
            Number(_deckBlkY) + Number(_wp[1]),
            Number(_originZ) + Number(_wp[2]) + 0.5
          );
          _worldPath.push([
            Math.round(_snWp.x * 100) / 100,
            Math.round(_snWp.y * 100) / 100,
            Math.round(_snWp.z * 100) / 100
          ]);
        }
      }
    }
    if (_worldPath.length === 0) _worldPath.push([_wx, _wy, _wz]);

    try {
      let _entTypeId = _isEnemy
        ? ((_ni % 3 === 0) ? "minecraft:vindicator" : "minecraft:pillager")
        : "easy_npc:humanoid";
      let _ent = _sb_lvl.createEntity(_entTypeId);
      if (!_ent) continue;
      let _mcYaw = (360.0 - (Number(_na.yaw || 0) % 360.0)) % 360.0;
      _ent.setPosition(_wx, _wy, _wz);
      try {
        _ent.setYRot(_mcYaw);
        _ent.setYHeadRot(_mcYaw);
      } catch (_eRotN) {}
      if (typeof _ent.setPersistenceRequired === "function") _ent.setPersistenceRequired();
      _ent.addTag("sb_manifest_patrol");
      _ent.persistentData.putString("sb_patrol_group", String(_groupId || _tplKey));
      _ent.persistentData.putString("sb_patrol_json", JSON.stringify({
        mode: String(_na.patrol_mode || "loop"),
        wps: _worldPath,
        stops: Array.isArray(_na.patrol_stops) ? _na.patrol_stops : [],
        idx: 0,
        dir: 1,
        waitUntil: 0
      }));

      let _dispName = String(_na.name || "駐地人員");
      let _roleStr = String(_na.role || "garrison_guard");
      if (_isEnemy) {
        _ent.addTag("sb_lane_enemy");
        _ent.addTag("sb_tactical_ai");
        _ent.addTag("sb_enemy_humanoid");
        if (_mode === "enemy_citadel") {
          _ent.addTag(_roleStr === "command" ? "sb_citadel_boss" : "sb_citadel_guard");
        } else {
          _ent.addTag("sb_cap_defender");
          if (_opOpt && _opOpt.lane) _ent.addTag("sb_lane_id_" + _opOpt.lane);
        }
        _ent.addTag(_eRoles[_ni % _eRoles.length]);
        _ent.setCustomName(_Comp.literal("§c[" + _dispName + "]"));
        _ent.setCustomNameVisible(true);
        let _tierE = Math.max(1, Number(_man.tier || (_opOpt && _opOpt.tier) || (_mode === "enemy_citadel" ? 5 : 2)));
        try {
          let _hpAttr = _ent.getAttribute(_Attr.MAX_HEALTH);
          if (_hpAttr) {
            let _hpVal = (_mode === "enemy_citadel" && _roleStr === "command") ? 240 : (26 + _tierE * 8);
            _hpAttr.setBaseValue(_hpVal);
            _ent.setHealth(_hpVal);
          }
          let _spdAttr = _ent.getAttribute(_Attr.MOVEMENT_SPEED);
          if (_spdAttr) _spdAttr.setBaseValue(0.245);
        } catch (_eAttrE) {}
        _ent.spawn();
        if (_CB) {
          try { _CB.ensureTacticalLoadout(_ent); } catch (_eLdE) {}
        }
      } else {
        _ent.addTag("sb_allies");
        let _isCombatSentry = (_roleStr === "garrison_guard" || _mode === "friendly_outpost");
        if (_isCombatSentry) {
          _ent.addTag("sb_base_guard");
          _ent.addTag("sb_tactical_ai");
          _ent.addTag(_eRoles[_ni % 3]);
        } else {
          _ent.setInvulnerable(true);
          _ent.setSilent(true);
          _ent.addTag("sb_ambient_crew");
          if (_roleStr === "command" || _roleStr === "armory" || _roleStr === "quartermaster" || _roleStr === "garage" || _roleStr === "tp_map") {
            _ent.addTag("sb_officer_npc");
            _ent.persistentData.putBoolean("sb_officer_npc", true);
            _ent.persistentData.putString("sb_bay_role", _roleStr);
          }
          _ent.persistentData.putBoolean("sb_ambient_crew", true);
        }
        _ent.setCustomName(_Comp.literal((_mode === "friendly_outpost" ? "§b[" : "§6[") + _dispName + "]"));
        _ent.setCustomNameVisible(true);
        try {
          let _spdF = _ent.getAttribute(_Attr.MOVEMENT_SPEED);
          if (_spdF) _spdF.setBaseValue(0.24);
        } catch (_eSpdF) {}
        _ent.spawn();
        if (_isCombatSentry && typeof _sb_ensureAlliesTeam === "function" && typeof _sb_equipFriendlySoldier === "function") {
          try {
            _sb_ensureAlliesTeam(_sb_srv, _sb_entityScoreKey(_ent));
            _sb_equipFriendlySoldier(_ent, Math.max(1, Number(_man.tier || 2)), null);
          } catch (_eEqF) {}
        } else if (_sb_srv) {
          try { _sb_srv.runCommandSilent("scoreboard teams join sb_ambient_crew " + _ent.stringUuid); } catch (_eJoinT) {}
        }
      }
      _spawned++;
    } catch (_eSpNpc) {}
  }
  return _spawned;
}

function _sb_tickManifestPatrolNpcs(_sb_srv, _sb_lvl, _sb_tick) {
  if (!_sb_srv || !_sb_lvl || (_sb_tick % 10) !== 3) return;
  if (!_sb_srv.players || _sb_srv.players.size() === 0) return;
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _Attr = _sb_cls("net.minecraft.world.entity.ai.attributes.Attributes");
    let _visited = {};
    for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
      let _pl = _sb_srv.players.get(_pi);
      if (!_pl || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _px = Number(_pl.x), _py = Number(_pl.y), _pz = Number(_pl.z);
      let _ents = _sb_lvl.getEntitiesWithin(new _AABB(_px - 96, _py - 28, _pz - 96, _px + 96, _py + 36, _pz + 96));
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e || !_e.isAlive() || !_e.tags || !_e.tags.contains("sb_manifest_patrol")) continue;
        let _uid = String(_e.stringUuid || _e.id);
        if (_visited[_uid]) continue;
        _visited[_uid] = true;

        // Yield 100% to tactical combat AI when engaging a target
        try {
          if (typeof _e.getTarget === "function") {
            let _tgt = _e.getTarget();
            if (_tgt && _tgt.isAlive()) continue;
          }
        } catch (_eTgt) {}

        // Clamp speed strictly to calm human walk speed (~0.24)
        try {
          let _sa = _e.getAttribute(_Attr.MOVEMENT_SPEED);
          if (_sa && Number(_sa.getBaseValue()) > 0.27) _sa.setBaseValue(0.24);
        } catch (_eClp) {}

        let _raw = _e.persistentData ? String(_e.persistentData.getString("sb_patrol_json") || "") : "";
        if (!_raw || _raw.charAt(0) !== "{") continue;
        let _st = JSON.parse(_raw);
        let _wps = _st.wps;
        if (!Array.isArray(_wps) || _wps.length === 0) continue;
        let _idx = Math.max(0, Math.min(_wps.length - 1, Number(_st.idx || 0)));
        let _wp = _wps[_idx];
        let _waitUntil = Number(_st.waitUntil || 0);

        if (_sb_tick < _waitUntil) {
          if (_st.lookYaw !== undefined && _st.lookYaw !== null) {
            let _mcLook = ((360.0 - (Number(_st.lookYaw) % 360.0)) % 360.0 + 360.0) % 360.0;
            try {
              let _radLk = _mcLook * Math.PI / 180.0;
              let _lx = Number(_e.x) - Math.sin(_radLk) * 8.0;
              let _lz = Number(_e.z) + Math.cos(_radLk) * 8.0;
              if (typeof _e.getLookControl === "function" && _e.getLookControl()) {
                _e.getLookControl().setLookAt(_lx, Number(_e.y) + 1.5, _lz);
              }
              if (!_st.lookApplied) {
                _e.setYRot(_mcLook);
                _e.setYHeadRot(_mcLook);
                if (typeof _e.setYBodyRot === "function") _e.setYBodyRot(_mcLook);
                _st.lookApplied = true;
                _e.persistentData.putString("sb_patrol_json", JSON.stringify(_st));
              }
            } catch (_eLk) {}
          }
          continue;
        }

        let _dx = Number(_wp[0]) - Number(_e.x);
        let _dy = Number(_wp[1]) - Number(_e.y);
        let _dz = Number(_wp[2]) - Number(_e.z);
        let _d2 = _dx * _dx + _dz * _dz;

        // Self-heal if any block change ever trapped this patrol NPC inside a suffocating block
        try {
          let _BPt = _sb_cls("net.minecraft.core.BlockPos");
          let _pfT = new _BPt(Math.floor(Number(_e.x)), Math.floor(Number(_e.y) + 0.1), Math.floor(Number(_e.z)));
          let _phT = new _BPt(Math.floor(Number(_e.x)), Math.floor(Number(_e.y) + 1.5), Math.floor(Number(_e.z)));
          let _bsfT = _sb_lvl.getBlockState(_pfT);
          let _bshT = _sb_lvl.getBlockState(_phT);
          if ((_bsfT && _bsfT.isSuffocating(_sb_lvl, _pfT)) || (_bshT && _bshT.isSuffocating(_sb_lvl, _phT))) {
            let _snT = _sb_snapNpcWalkablePos(_sb_lvl, Number(_e.x), Number(_e.y), Number(_e.z));
            _e.teleportTo(_snT.x, _snT.y, _snT.z);
            continue;
          }
        } catch (_eUnstick) {}

        // Guard against falling far off-route indoors
        if (Math.abs(_dy) > 6.0 || _d2 > 36 * 36) {
          let _snWpR = _sb_snapNpcWalkablePos(_sb_lvl, Number(_wp[0]), Number(_wp[1]), Number(_wp[2]));
          try { _e.teleportTo(_snWpR.x, _snWpR.y, _snWpR.z); } catch (_eTpR) {}
          continue;
        }

        if (_d2 <= 1.35) {
          let _stopWait = 12;
          let _lookY = null;
          if (Array.isArray(_st.stops)) {
            for (let _si = 0; _si < _st.stops.length; _si++) {
              let _sp = _st.stops[_si];
              if (_sp && Number(_sp.wp) === _idx) {
                _stopWait = Math.max(8, Math.round(Number(_sp.wait || 1.0) * 20));
                if (_sp.look_yaw !== undefined) _lookY = Number(_sp.look_yaw);
                break;
              }
            }
          }
          let _nextIdx = _idx;
          let _dir = Number(_st.dir || 1) >= 0 ? 1 : -1;
          if (_wps.length > 1) {
            if (_st.mode === "pingpong") {
              if (_idx + _dir >= _wps.length) _dir = -1;
              else if (_idx + _dir < 0) _dir = 1;
              _nextIdx = Math.max(0, Math.min(_wps.length - 1, _idx + _dir));
            } else {
              _nextIdx = (_idx + 1) % _wps.length;
            }
          }
          _st.idx = _nextIdx;
          _st.dir = _dir;
          _st.waitUntil = _sb_tick + _stopWait;
          _st.lookYaw = _lookY;
          _st.lookApplied = false;
          _e.persistentData.putString("sb_patrol_json", JSON.stringify(_st));
          try {
            if (typeof _e.getNavigation === "function" && _e.getNavigation()) _e.getNavigation().stop();
          } catch (_eNavS) {}
        } else {
          try {
            let _navM = (typeof _e.getNavigation === "function") ? _e.getNavigation() : null;
            if (_navM && (!_navM.isInProgress() || (_sb_tick % 40) === 3)) {
              _navM.moveTo(Number(_wp[0]), Number(_wp[1]), Number(_wp[2]), 0.85);
            }
          } catch (_eNavM) {}
        }
      }
    }
  } catch (_ePatTick) {}
}

function _sb_clearSlotVolumeForTemplate(_sb_lvl, _cx, _cy, _cz, _box, _man) {
  if (!_sb_lvl || !Array.isArray(_box) || _box.length < 4) return;
  let _groundY = (_man && isFinite(Number(_man.ground_y))) ? Math.max(0, Math.floor(Number(_man.ground_y))) : 0;
  let _minY = _cy - Math.max(16, _groundY + 2);
  let _subfloorY = _cy - 1;
  try {
    let _BrClr = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrClr && typeof _BrClr.clearVolumeSuppressDrops === "function") {
      _BrClr.clearVolumeSuppressDrops(_sb_lvl, _cx + _box[0], _minY, _cz + _box[1], _cx + _box[2], _cy + 54, _cz + _box[3], true, _subfloorY);
    }
  } catch (_eClrSlot) {}
}

function _sb_hotSwapMasterBaseSlot(_sb_srv, _sb_lvl, _sb_p, _slotId, _tier) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return null;
  let _slotMan = (typeof _SB_SLOT_MANIFEST === "object" && _SB_SLOT_MANIFEST && _SB_SLOT_MANIFEST.inner_slots)
    ? _SB_SLOT_MANIFEST.inner_slots[_slotId]
    : null;
  let _t = Math.max(0, Math.min(5, Math.floor(Number(_tier || 0))));
  let _tplKey = "base/" + _slotId + "_t" + _t;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man) return null;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _box = (_slotMan && Array.isArray(_slotMan.max_world_box_xz)) ? _slotMan.max_world_box_xz : (_man.world_box_xz || [-20, -20, 20, 20]);
  let _entry = Array.isArray(_man.entry_hq_rel) ? _man.entry_hq_rel : [0, 0];

  if (typeof _sb_relocateNpcsBeforeBuild === "function") {
    try {
      _sb_relocateNpcsBeforeBuild(
        _sb_lvl,
        _cx + _box[0] - 1, _cy - 16, _cz + _box[1] - 1,
        _cx + _box[2] + 1, _cy + 54, _cz + _box[3] + 1,
        { x: _cx + _entry[0] + 0.5, y: _cy + 1.0, z: _cz + _entry[1] + 0.5 }
      );
    } catch (_eRelSlot) {}
  }
  _sb_clearSlotVolumeForTemplate(_sb_lvl, _cx, _cy, _cz, _box, _man);

  _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, _cx, _cy, _cz, "base_" + _slotId);
  _sb_spawnManifestPatrolNpcs(_sb_srv, _sb_lvl, _sb_p, _tplKey, _cx, _cy - 1, _cz, "hq_slot", "hq_inner_" + _slotId);
  return _man;
}

function _sb_resolveOuterSlotTplKey(_sb_p, _slotId, _baseTier) {
  let _os = (typeof _SB_SLOT_MANIFEST === "object" && _SB_SLOT_MANIFEST && _SB_SLOT_MANIFEST.outer_slots)
    ? _SB_SLOT_MANIFEST.outer_slots[_slotId]
    : null;
  if (!_os || !_os.by_tier) return null;
  let _effStage = (_baseTier <= 2) ? "1" : ((_baseTier <= 4) ? "3" : "5");
  if (_slotId === "S2" && _sb_p && _sb_p.getBoolean("sb_mffs_shield_built")) {
    _effStage = (Number(_sb_p.getInt("sb_mffs_lv") || 1) >= 3 || _baseTier >= 5) ? "5" : "3";
  } else if (_slotId === "S1" && _sb_p && _sb_p.getBoolean("sb_ct_shipyard_built")) {
    _effStage = "5";
  } else if (_slotId === "S3" && _sb_p && Number(_sb_p.getInt("sb_ct_drone_lv") || 0) >= 1) {
    _effStage = (Number(_sb_p.getInt("sb_ct_drone_lv") || 1) >= 3 || _baseTier >= 5) ? "5" : "3";
  } else if (_slotId === "S4" && _sb_p && _sb_p.getBoolean("sb_ct_cannon_built")) {
    _effStage = "5";
  }
  return _os.by_tier[_effStage] || _os.by_tier["1"] || null;
}

function _sb_hotSwapOuterPadSlot(_sb_srv, _sb_lvl, _sb_p, _slotId, _baseTier) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return null;
  let _os = (typeof _SB_SLOT_MANIFEST === "object" && _SB_SLOT_MANIFEST && _SB_SLOT_MANIFEST.outer_slots)
    ? _SB_SLOT_MANIFEST.outer_slots[_slotId]
    : null;
  let _tplKey = _sb_resolveOuterSlotTplKey(_sb_p, _slotId, _baseTier);
  if (!_os || !_tplKey) return null;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _box = Array.isArray(_os.max_world_box_xz) ? _os.max_world_box_xz : [_os.center[0] - 11, _os.center[1] - 11, _os.center[0] + 11, _os.center[1] + 11];
  let _oManPre = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  _sb_clearSlotVolumeForTemplate(_sb_lvl, _cx, _cy, _cz, _box, _oManPre);
  let _man = _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, _cx, _cy, _cz, "base_outer_" + _slotId);
  _sb_spawnManifestPatrolNpcs(_sb_srv, _sb_lvl, _sb_p, _tplKey, _cx, _cy - 1, _cz, "hq_slot", "hq_outer_" + _slotId);
  return _man;
}

function _sb_buildPowerSubstationV2(_sb_srv, _sb_lvl, _sb_p, _sb_plv) {
  if (!_sb_lvl || !_sb_p) return false;
  let _lv = Math.max(1, Math.min(5, Number(_sb_plv || 1)));
  let _spec = _sb_getPowerSpec(_lv);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");

  let _px = _cx - 60;
  let _py = _cy;
  let _pz = _cz - 28;
  try {
    _sb_promoteMultiblockChunks(_sb_lvl, _px, _py, _pz, 16);
    let _PosOld = _sb_cls("net.minecraft.core.BlockPos");
    let _oldBe = _sb_lvl.getBlockEntity(new _PosOld(_px, _py, _pz));
    if (_oldBe && typeof _oldBe.deshacer === "function") {
      _oldBe.deshacer();
    }
  } catch (_eOldDes) {}
  let _man = _sb_hotSwapMasterBaseSlot(_sb_srv, _sb_lvl, _sb_p, "reactor_plant", _lv);
  let _coreBlk = (_lv >= 5)
    ? "celestech:penrose_engine"
    : ((_lv === 4) ? "celestech:dwarf_reactor" : "celestech:thermoelectric_generator");
  _sb_safeSetBlock(_sb_lvl, _px, _py - 1, _pz, (_lv >= 4) ? ("celestech:machine_structure_" + _lv) : "minecraft:magma_block", "minecraft:polished_deepslate");
  try {
    _sb_lvl.getBlock(_px, _py, _pz).set(_coreBlk, { facing: "south" });
  } catch (_eSetRCore) {
    _sb_safeSetBlock(_sb_lvl, _px, _py, _pz, _coreBlk, _spec.coreBlock);
  }
  if (_lv <= 3) {
    _sb_lvl.getBlock(_px, _py + 1, _pz).set("minecraft:air");
    _sb_activateCelesTechMultiblock(_sb_lvl, _px, _py, _pz, _lv, false);
  } else {
    // Lv4 dwarf reactor (3x4x3) / Lv5 penrose engine (5x6x5): build the machine_structure shell + validate
    _sb_activateCelesTechMultiblock(_sb_lvl, _px, _py, _pz, _lv, true);
  }

  let _conPos = _sb_findManifestSocketWorldPos(_man, _cx, _cy, _cz, "power_grid_emergency_console", -60, 0, -10);
  if (!_sb_setCreateProp(_sb_lvl, _conPos.x, _conPos.y, _conPos.z, "celestech:security_console", { facing: "south" })) _sb_safeSetBlock(_sb_lvl, _conPos.x, _conPos.y, _conPos.z, "celestech:security_console", "minecraft:lectern");
  if (!_sb_setCreateProp(_sb_lvl, _conPos.x, _conPos.y + 1, _conPos.z, "oritech:tech_button", { face: "floor", facing: "south" })) _sb_safeSetBlock(_sb_lvl, _conPos.x, _conPos.y + 1, _conPos.z, "oritech:tech_button", "minecraft:stone_button");
  _sb_p.putInt("sb_power_console_x", _conPos.x);
  _sb_p.putInt("sb_power_console_y", _conPos.y);
  _sb_p.putInt("sb_power_console_z", _conPos.z);

  if (typeof _sb_registerArchDecoBoxes === "function") {
    _sb_registerArchDecoBoxes(_sb_p, "power_plant", [[-3, -1, -3, 3, 4, 3]], _px, _py, _pz, "none");
  }

  try {
    let _rawZ = String(_sb_p.getString("sb_base_zones_json") || "{}");
    if (_rawZ && _rawZ.charAt(0) === "{") {
      let _zObj = JSON.parse(_rawZ);
      _zObj.power_grid_emergency_console = { x: _conPos.x, y: _conPos.y, z: _conPos.z };
      _sb_p.putString("sb_base_zones_json", JSON.stringify(_zObj));
    }
  } catch (_eUpdZ) {}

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
  _sb_clearPlayerBlockMarksInBox(_sb_p, _px - 10, _py - 4, _pz - 10, _px + 10, _py + 12, _pz + 10);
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
  void _k;
  return 148;
}

function _sb_getBasePolyProfile(_sb_p, _sb_wallR) {
  let _r = Math.max(132, Number(_sb_wallR || 148));
  let _verts = [
    [-86, -104],
    [86, -104],
    [132, -58],
    [132, 58],
    [86, 112],
    [-86, 112],
    [-132, 58],
    [-132, -58]
  ];
  return { r: _r, maxExtent: 148, verts: _verts };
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

// ---------------------------------------------------------------------------
// HQ Master Compound footprint keep-out: wild/field structures (flank POIs, outposts,
// tunnel portals, roundabout bunkers, citadel, sea platforms) may never land inside it.
// Box = Java grading area (cx-154..cx+154, cz-126..cz+134), same as setHqProtectionBounds.
// ---------------------------------------------------------------------------
var _SB_HQ_FOOTPRINT_REL = { x0: -154, x1: 154, z0: -126, z1: 134 };

function _sb_isInsideHqFootprintAt(_cx, _cz, _wx0, _wz0, _wx1, _wz1, _pad) {
  let _pd = Number(_pad || 0);
  let _ax0 = Math.min(Number(_wx0), Number(_wx1));
  let _ax1 = Math.max(Number(_wx0), Number(_wx1));
  let _az0 = Math.min(Number(_wz0), Number(_wz1));
  let _az1 = Math.max(Number(_wz0), Number(_wz1));
  let _cxN = Number(_cx);
  let _czN = Number(_cz);
  return !(
    _ax1 < _cxN + _SB_HQ_FOOTPRINT_REL.x0 - _pd ||
    _ax0 > _cxN + _SB_HQ_FOOTPRINT_REL.x1 + _pd ||
    _az1 < _czN + _SB_HQ_FOOTPRINT_REL.z0 - _pd ||
    _az0 > _czN + _SB_HQ_FOOTPRINT_REL.z1 + _pd
  );
}

function _sb_isInsideHqFootprint(_sb_p, _wx0, _wz0, _wx1, _wz1, _pad) {
  if (!_sb_p || !_sb_p.contains("sb_core_x") || !_sb_p.contains("sb_core_z")) return false;
  return _sb_isInsideHqFootprintAt(_sb_p.getInt("sb_core_x"), _sb_p.getInt("sb_core_z"), _wx0, _wz0, _wx1, _wz1, _pad);
}

function _sb_isBaseOwnedArchStamp(_tplKey, _decoTag) {
  let _t = String(_tplKey || "");
  let _d = String(_decoTag || "");
  if (_t.indexOf("base/") === 0 || _t.indexOf("parts/hq_") === 0 || _d.indexOf("base_") === 0 || _d.indexOf("hq_") === 0) return true;
  // Road infrastructure (tunnel portals, roundabout bunkers) starts at the gate departure plazas and has its own
  // HQ keep-out in the road planner; only genuinely wild structures are banned from the compound footprint.
  if (_t.indexOf("parts/road_") === 0 || _d.indexOf("road_portal_") === 0 || _d.indexOf("rb_") === 0) return true;
  return false;
}

function _sb_getInnerSlotSpecs(_sb_p, _tier) {
  let _coreLv = Math.max(1, Number(_sb_p.getInt("sb_core_lv") || 1));
  let _pwrLv = Math.max(0, Number(_sb_p.getInt("sb_power_lv") || 0));
  let _armLv = (_tier === 0) ? 0 : Math.max(1, Math.min(5, Math.max(_tier, _sb_getBaseSlotLv(_sb_p, "armory"))));
  let _medLv = Math.max(0, Math.min(5, Math.max(_tier, _sb_getBaseSlotLv(_sb_p, "medbay"))));
  let _hngLv = Math.max(0, Math.min(5, Math.max(_tier, _sb_getBaseSlotLv(_sb_p, "hangar"))));
  let _ae2Lv = Math.max(0, Math.min(5, Math.max(_tier, _sb_getBaseSlotLv(_sb_p, "b1_storage"))));
  let _brkLv = Math.max(0, Math.min(5, Math.max(_tier, _sb_getBaseSlotLv(_sb_p, "turret_net"))));
  let _cmdLv = Math.max(0, Math.min(5, Math.max(_tier, _coreLv - 1)));
  let _reaLv = Math.max(0, Math.min(5, (_pwrLv > 0) ? _pwrLv : _tier));
  return [
    ["command_hub", _cmdLv],
    ["arms_logistics", _armLv],
    ["reactor_plant", _reaLv],
    ["ae2_logistics_center", _ae2Lv],
    ["airpad_radar", _hngLv],
    ["field_hospital", _medLv],
    ["barracks_quarters", _brkLv]
  ];
}

function _sb_getGateStructT(_sb_p, _dir) {
  let _tier = Math.max(0, Math.min(5, Number(_sb_p.getInt("sb_wall_lv") || 0)));
  return (_sb_getDirGateLv(_sb_p, _dir) >= 3 || _tier >= 3) ? 2 : 1;
}

function _sb_rebuildGatePortalForDir(_sb_srv, _sb_lvl, _sb_p, _dir) {
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wlv = Math.max(1, _sb_p.getInt("sb_wall_lv"));
  let _r = _sb_getWallRadius(_wlv);
  let _specs = (typeof _sb_getGateSpecs === "function") ? _sb_getGateSpecs(_cx, _cy, _cz, _wlv, _sb_p) : [];
  for (let _si = 0; _si < _specs.length; _si++) {
    let _sp = _specs[_si];
    if (_sp.dir !== _dir) continue;
    let _hpKey = "sb_gate_hp_" + _dir;
    let _isBr = Boolean(_sb_p.contains(_hpKey) && _sb_p.getInt(_hpKey) <= 0);
    let _gy = (_sp.gy !== undefined) ? _sp.gy : _cy;
    _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _cx, _gy, _cz, _r, _sp, _sb_getDirGateLv(_sb_p, _dir), _isBr, false);
    if (typeof _sb_gateOpenMap === "object" && _sb_gateOpenMap) delete _sb_gateOpenMap[_r + "_" + _dir];
  }
}

// Walk the octagon wall centre-line (4-connected) and close every open column
// (joint seams between curtain/bastion/diagonal/gate modules, carved holes) up to
// the lower of the two neighbouring wall tops. Gate passages (|off| <= 4) are skipped
// because the blast-gate portal owns them. Returns filled block count, or -1 when a
// ring chunk is not loaded (caller may retry later).
function _sb_sealBasePerimeter(_sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p || !_sb_p.contains("sb_core_x")) return 0;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _verts = _sb_getBasePolyProfile(_sb_p, 148).verts;
  let _ring = [];
  let _seen = {};
  let _push = function (_x, _z) {
    let _k = _x + "," + _z;
    if (_seen[_k]) return;
    _seen[_k] = true;
    _ring.push([_x, _z]);
  };
  for (let _vi = 0; _vi < _verts.length; _vi++) {
    let _a = _verts[_vi];
    let _b = _verts[(_vi + 1) % _verts.length];
    let _x = _a[0];
    let _z = _a[1];
    _push(_x, _z);
    let _guard = 0;
    while ((_x !== _b[0] || _z !== _b[1]) && _guard++ < 1000) {
      let _ex = _b[0] - _x;
      let _ez = _b[1] - _z;
      if (Math.abs(_ex) >= Math.abs(_ez) && _ex !== 0) _x += (_ex > 0 ? 1 : -1);
      else _z += (_ez > 0 ? 1 : -1);
      _push(_x, _z);
    }
  }
  let _isGateCol = function (_dx, _dz) {
    if ((_dz === -104 || _dz === 112) && Math.abs(_dx) <= 4) return true;
    if (Math.abs(_dx) === 132 && Math.abs(_dz + 2) <= 4) return true;
    return false;
  };
  for (let _ci = 0; _ci < _ring.length; _ci += 8) {
    try {
      if (!_sb_lvl.hasChunk((_cx + _ring[_ci][0]) >> 4, (_cz + _ring[_ci][1]) >> 4)) return -1;
    } catch (_eHc) {}
  }
  let _pass = function (_x, _y, _z) {
    let _id = String(_sb_lvl.getBlock(_x, _y, _z).id || "minecraft:air");
    return _sb_isAirId(_id) || _sb_isReplaceable(_id);
  };
  let _n = _ring.length;
  let _gap = [];
  for (let _i = 0; _i < _n; _i++) {
    let _dx = _ring[_i][0];
    let _dz = _ring[_i][1];
    if (_isGateCol(_dx, _dz)) { _gap.push(false); continue; }
    let _wx = _cx + _dx;
    let _wz = _cz + _dz;
    let _p0 = _pass(_wx, _cy, _wz);
    let _p1 = _pass(_wx, _cy + 1, _wz);
    let _p2 = _pass(_wx, _cy + 2, _wz);
    _gap.push((_p0 && _p1) || (_p1 && _p2));
  }
  let _topCache = {};
  let _topOf = function (_i) {
    if (_topCache[_i] !== undefined) return _topCache[_i];
    let _wx = _cx + _ring[_i][0];
    let _wz = _cz + _ring[_i][1];
    let _top = 0;
    for (let _y = _cy + 24; _y >= _cy; _y--) {
      if (!_pass(_wx, _y, _wz)) { _top = _y - _cy + 1; break; }
    }
    _topCache[_i] = _top;
    return _top;
  };
  let _filled = 0;
  for (let _i = 0; _i < _n; _i++) {
    if (!_gap[_i]) continue;
    let _hL = -1;
    let _hR = -1;
    for (let _s = 1; _s <= 12; _s++) {
      let _j = (_i - _s + _n) % _n;
      if (!_gap[_j] && !_isGateCol(_ring[_j][0], _ring[_j][1])) { _hL = _topOf(_j); break; }
    }
    for (let _s2 = 1; _s2 <= 12; _s2++) {
      let _j2 = (_i + _s2) % _n;
      if (!_gap[_j2] && !_isGateCol(_ring[_j2][0], _ring[_j2][1])) { _hR = _topOf(_j2); break; }
    }
    let _dir = _sb_classifyPerimeterDir(_ring[_i][0], _ring[_i][1]);
    let _wlvD = _sb_getDirWallLv(_sb_p, _dir);
    let _h = (_wlvD >= 3) ? 10 : 5;
    if (_hL > 0 && _hR > 0) _h = Math.min(_hL, _hR);
    else if (_hL > 0) _h = _hL;
    else if (_hR > 0) _h = _hR;
    _h = Math.max(4, Math.min(12, _h));
    let _blk = _sb_getWallBlockForTier(Math.max(1, _wlvD));
    let _wx = _cx + _ring[_i][0];
    let _wz = _cz + _ring[_i][1];
    for (let _y = _cy; _y < _cy + _h; _y++) {
      if (_pass(_wx, _y, _wz)) {
        _sb_safeSetBlock(_sb_lvl, _wx, _y, _wz, _blk, "minecraft:polished_deepslate");
        _filled++;
      }
    }
  }
  // Pass 2: Seal 1-2 block structural seams offset from the centerline (e.g. curtain/bastion joints at z=107)
  let _hasWallCol = function (_x, _z) {
    if (_isGateCol(_x - _cx, _z - _cz)) return false;
    return !_pass(_x, _cy + 1, _z) && !_pass(_x, _cy + 2, _z) && !_pass(_x, _cy + 3, _z);
  };
  let _colTopH = function (_x, _z) {
    for (let _y = _cy + 16; _y >= _cy; _y--) {
      if (!_pass(_x, _y, _z)) return _y - _cy + 1;
    }
    return 0;
  };
  for (let _p2 = 0; _p2 < 4; _p2++) {
    let _p2Filled = 0;
    for (let _i = 0; _i < _n; _i++) {
      let _dx = _ring[_i][0];
      let _dz = _ring[_i][1];
      if (_isGateCol(_dx, _dz)) continue;
      let _prev = _ring[(_i - 1 + _n) % _n];
      let _next = _ring[(_i + 1) % _n];
      let _tx = _next[0] - _prev[0];
      let _tz = _next[1] - _prev[1];
      let _tlen = Math.hypot(_tx, _tz);
      if (_tlen < 0.1) continue;
      let _nx = -_tz / _tlen;
      let _nz = _tx / _tlen;
      let _dir = _sb_classifyPerimeterDir(_dx, _dz);
      let _wlvD = _sb_getDirWallLv(_sb_p, _dir);
      let _blk = _sb_getWallBlockForTier(Math.max(1, _wlvD));
      for (let _noff = -7; _noff <= 3; _noff++) {
        if (_noff === 0) continue;
        let _sx = _cx + Math.round(_dx + _nx * _noff);
        let _sz = _cz + Math.round(_dz + _nz * _noff);
        if (_isGateCol(_sx - _cx, _sz - _cz)) continue;
        if (!_pass(_sx, _cy + 1, _sz) || !_pass(_sx, _cy + 2, _sz)) continue;
        let _ux = Math.round(_tx / _tlen);
        let _uz = Math.round(_tz / _tlen);
        let _sandwichedX = (_hasWallCol(_sx - 1, _sz) || _hasWallCol(_sx - 2, _sz)) && (_hasWallCol(_sx + 1, _sz) || _hasWallCol(_sx + 2, _sz));
        let _sandwichedZ = (_hasWallCol(_sx, _sz - 1) || _hasWallCol(_sx, _sz - 2)) && (_hasWallCol(_sx, _sz + 1) || _hasWallCol(_sx, _sz + 2));
        let _sandwichedT = (_ux !== 0 || _uz !== 0) && _hasWallCol(_sx - _ux, _sz - _uz) && _hasWallCol(_sx + _ux, _sz + _uz);
        if (!_sandwichedX && !_sandwichedZ && !_sandwichedT) continue;
        let _hCap = Math.max(4, Math.min(12, Math.max(_colTopH(_sx - 1, _sz), _colTopH(_sx + 1, _sz), _colTopH(_sx, _sz - 1), _colTopH(_sx, _sz + 1))));
        for (let _y = _cy; _y < _cy + _hCap; _y++) {
          if (_pass(_sx, _y, _sz)) {
            _sb_safeSetBlock(_sb_lvl, _sx, _y, _sz, _blk, "minecraft:polished_deepslate");
            _filled++;
            _p2Filled++;
          }
        }
      }
    }
    if (_p2Filled === 0) break;
  }
  if (_filled > 0) console.info("[StarfallBastion] perimeter_seal filled=" + _filled + " ring=" + _n);
  return _filled;
}

// Re-stamp every current base template whose footprint intersects the given world box
// (used after purging a wild structure that intruded into the compound).
function _sb_restampBaseTemplatesInBox(_sb_srv, _sb_lvl, _sb_p, _bx0, _bz0, _bx1, _bz1) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _tier = Math.max(0, Math.min(5, Number(_sb_p.getInt("sb_wall_lv") || 0)));
  let _stamps = [["base/master_ground_deck", "base_ground_deck", ""]];
  let _inner = _sb_getInnerSlotSpecs(_sb_p, _tier);
  for (let _ii = 0; _ii < _inner.length; _ii++) {
    _stamps.push(["base/" + _inner[_ii][0] + "_t" + _inner[_ii][1], "base_" + _inner[_ii][0], ""]);
  }
  let _outerIds = ["S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7"];
  for (let _oi = 0; _oi < _outerIds.length; _oi++) {
    let _oKey = _sb_resolveOuterSlotTplKey(_sb_p, _outerIds[_oi], _tier);
    if (_oKey) _stamps.push([_oKey, "base_outer_" + _outerIds[_oi], ""]);
  }
  for (let _di = 0; _di < _SB_PERIM_DIRS.length; _di++) {
    let _d = _SB_PERIM_DIRS[_di];
    let _wT = (Math.max(1, _sb_getDirWallLv(_sb_p, _d)) >= 3) ? 2 : 1;
    _stamps.push(["base/wall_" + _d + "_t" + _wT, "base_wall_" + _d, ""]);
    _stamps.push(["base/gate_" + _d + "_t" + _sb_getGateStructT(_sb_p, _d), "base_gate_" + _d, _d]);
  }
  let _n = 0;
  let _gateDirs = {};
  for (let _si = 0; _si < _stamps.length; _si++) {
    let _key = _stamps[_si][0];
    let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_key] : null;
    if (!_man || !Array.isArray(_man.size)) continue;
    let _off = Array.isArray(_man.stamp_offset_hq_rel) ? _man.stamp_offset_hq_rel : [0, 0, 0];
    let _wx0 = _cx + Number(_off[0] || 0);
    let _wz0 = _cz + Number(_off[2] || 0);
    let _wx1 = _wx0 + Number(_man.size[0]) - 1;
    let _wz1 = _wz0 + Number(_man.size[2]) - 1;
    if (_wx1 < _bx0 || _wx0 > _bx1 || _wz1 < _bz0 || _wz0 > _bz1) continue;
    _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, _key, _cx, _cy, _cz, _stamps[_si][1]);
    if (_stamps[_si][2]) _gateDirs[_stamps[_si][2]] = true;
    _n++;
  }
  for (let _gd in _gateDirs) {
    _sb_rebuildGatePortalForDir(_sb_srv, _sb_lvl, _sb_p, _gd);
  }
  _sb_sealBasePerimeter(_sb_lvl, _sb_p);
  return _n;
}

function _sb_rebuildPerimeterSector(_sb_srv, _sb_lvl, _sb_p, _targetDir) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return 0;
  let _d = String(_targetDir || "north").toLowerCase();
  if (_SB_PERIM_DIRS.indexOf(_d) === -1) return 0;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _secWlv = Math.max(1, _sb_getDirWallLv(_sb_p, _d));
  let _structT = (_secWlv >= 3) ? 2 : 1;
  let _tplKey = "base/wall_" + _d + "_t" + _structT;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man) return 0;
  if (_structT === 1 && Array.isArray(_man.world_box_xz)) {
    try {
      let _BrW = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      if (_BrW && typeof _BrW.clearVolumeSuppressDrops === "function") {
        _BrW.clearVolumeSuppressDrops(_sb_lvl, _cx + _man.world_box_xz[0], _cy, _cz + _man.world_box_xz[1], _cx + _man.world_box_xz[2], _cy + 20, _cz + _man.world_box_xz[3], false, _cy - 1);
      }
    } catch (_eClrW) {}
  }
  _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, _cx, _cy, _cz, "base_wall_" + _d);
  // The wall world box contains the gatehouse box, so the clear above wipes the gate:
  // always restore the gatehouse + blast-gate portal and re-seal the ring joints.
  _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, "base/gate_" + _d + "_t" + _sb_getGateStructT(_sb_p, _d), _cx, _cy, _cz, "base_gate_" + _d);
  _sb_rebuildGatePortalForDir(_sb_srv, _sb_lvl, _sb_p, _d);
  _sb_sealBasePerimeter(_sb_lvl, _sb_p);
  return 1;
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
  let _gStructT = (_nextG >= 3) ? 2 : 1;
  _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, "base/gate_" + _d + "_t" + _gStructT, _cx, _cy, _cz, "base_gate_" + _d);
  for (let _si = 0; _si < _specs.length; _si++) {
    let _sp = _specs[_si];
    if (_sp.dir !== _d) continue;
    let _gy = (_sp.gy !== undefined) ? _sp.gy : _cy;
    let _isBr = _sb_p.contains(_hpKey) && _sb_p.getInt(_hpKey) <= 0;
    _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _cx, _gy, _cz, _r, _sp, _nextG, _isBr, false);
    delete _sb_gateOpenMap[_r + "_" + _d];
  }
  _sb_sealBasePerimeter(_sb_lvl, _sb_p);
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
      _sb_hotSwapMasterBaseSlot(_sb_srv, _sb_lvl, _sb_p, "ae2_logistics_center", Math.min(5, Math.max(_sb_p.getInt("sb_wall_lv"), _nxt + 1)));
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
      _sb_hotSwapOuterPadSlot(_sb_srv, _sb_lvl, _sb_p, "S2", Math.max(_sb_p.getInt("sb_wall_lv"), _nxt >= 3 ? 5 : 3));
    }
    return _okMf;
  }
  if (_id === "armory") {
    let _okAr = (typeof _sb_executeUpgrade === "function") ? Boolean(_sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "army_upgrade")) : false;
    if (!_sb_p.getBoolean("sb_gunsmith_unlocked") && typeof _sb_executeUpgrade === "function") _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "gunsmith");
    if (_nxt >= 3 && !_sb_p.getBoolean("sb_heavy_arms_unlocked") && typeof _sb_executeUpgrade === "function") _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "heavy_arms");
    _sb_p.putInt("sb_slot_lv_armory", _nxt);
    _sb_syncBaseSlotsJson(_sb_p);
    _sb_hotSwapMasterBaseSlot(_sb_srv, _sb_lvl, _sb_p, "arms_logistics", Math.min(5, Math.max(_sb_p.getInt("sb_wall_lv"), _nxt)));
    return _okAr || true;
  }
  if (_id === "medbay") {
    _sb_p.putInt("sb_slot_lv_medbay", _nxt);
    _sb_p.putBoolean("sb_early_med_tent", true);
    _sb_p.putInt("sb_early_med_lv", Math.max(_sb_p.getInt("sb_early_med_lv"), Math.min(3, _nxt)));
    if (_nxt >= 2 && !_sb_p.getBoolean("sb_medic_unlocked") && typeof _sb_executeUpgrade === "function") {
      _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "medic_trader");
    }
    _sb_syncBaseSlotsJson(_sb_p);
    _sb_hotSwapMasterBaseSlot(_sb_srv, _sb_lvl, _sb_p, "field_hospital", Math.min(5, Math.max(_sb_p.getInt("sb_wall_lv"), _nxt)));
    let _ze = _sb_getZoneAnchor(_sb_p, "zone_e_medbay_comms", 58, 0, 5);
    _sb_safeSetBlock(_sb_lvl, _ze.x + 2, _ze.y, _ze.z + 1, "celestech:implant_table_" + Math.min(5, _nxt), "minecraft:brewing_stand");
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.power_select master @a " + _ze.x + " " + _ze.y + " " + _ze.z + " 1.0 1.2");
    _sb_srv.tell("§a§l[野戰醫療艙槽位 Lv" + _nxt + "] §f" + _who + " 升級戰地醫院至 §eLv" + _nxt + "§f（配置 CelesTech 第 " + _nxt + " 階義體手術台與再生力場）！");
    return true;
  }
  if (_id === "hangar") {
    _sb_p.putInt("sb_slot_lv_hangar", _nxt);
    if (_nxt >= 1 && !_sb_p.getBoolean("sb_engineer_unlocked") && typeof _sb_executeUpgrade === "function") {
      _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "engineer");
    }
    if (_nxt >= 2 && !_sb_p.getBoolean("sb_vehicle_unlocked") && typeof _sb_executeUpgrade === "function") {
      _sb_executeUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, "vehicle");
    }
    _sb_syncBaseSlotsJson(_sb_p);
    _sb_hotSwapMasterBaseSlot(_sb_srv, _sb_lvl, _sb_p, "airpad_radar", Math.min(5, Math.max(_sb_p.getInt("sb_wall_lv"), _nxt)));
    let _zd = _sb_getZoneAnchor(_sb_p, "zone_d_hangar", -58, 0, 5);
    _sb_safeSetBlock(_sb_lvl, _zd.x - 2, _zd.y, _zd.z + 1, "automobility:auto_mechanic_table", "minecraft:crafting_table");
    _sb_safeSetBlock(_sb_lvl, _zd.x - 2, _zd.y, _zd.z + 2, "superbwarfare:charging_station", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _zd.x - 2, _zd.y, _zd.z + 3, "fcp:rearm_station", "superbwarfare:ammo_box");
    _sb_srv.runCommandSilent("playsound minecraft:block.anvil.use master @a " + _zd.x + " " + _zd.y + " " + _zd.z + " 1.0 1.1");
    _sb_srv.tell("§6§l[重裝載具機庫槽位 Lv" + _nxt + "] §f" + _who + " 升級載具機庫至 §eLv" + _nxt + "§f（整備工位、充電站與直升機雷達塔已就緒）！");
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
    _sb_hotSwapMasterBaseSlot(_sb_srv, _sb_lvl, _sb_p, "barracks_quarters", Math.min(5, Math.max(_sb_p.getInt("sb_wall_lv"), _nxt + 1)));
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

var _sb_autoBuildingDoorsOpen = {};

function _sb_tickAutoBuildingDoors(_sb_srv, _sb_overworld) {
  if (!_sb_srv || !_sb_overworld) return;
  let _nowTick = Number(_sb_srv.tickCount || 0);
  if ((_nowTick % 4) !== 0) return;
  let _players = _sb_srv.players;
  let _DoorBlock = null;
  try { _DoorBlock = _sb_cls("net.minecraft.world.level.block.DoorBlock"); } catch (_eDb) {}
  let _Pos = _sb_cls("net.minecraft.core.BlockPos");

  let _resolveDoorBottom = function (_bx, _by, _bz) {
    let _bid = String(_sb_overworld.getBlock(_bx, _by, _bz).id || "");
    if (_bid === "oritech:tech_door_hinge") {
      if (String(_sb_overworld.getBlock(_bx, _by - 1, _bz).id || "") === "oritech:tech_door") {
        return { x: _bx, y: _by - 1, z: _bz, id: "oritech:tech_door" };
      }
      return null;
    }
    if (_bid === "oritech:tech_door") {
      return { x: _bx, y: _by, z: _bz, id: _bid };
    }
    if (typeof _sb_isHandMetalDoorId === "function" && _sb_isHandMetalDoorId(_bid)) {
      if (_DoorBlock && _Pos) {
        try {
          let _st = _sb_overworld.getBlockState(new _Pos(_bx, _by, _bz));
          if (_st && _st.hasProperty(_DoorBlock.HALF)) {
            let _half = String(_st.getValue(_DoorBlock.HALF)).toUpperCase();
            if (_half === "UPPER") {
              let _lowId = String(_sb_overworld.getBlock(_bx, _by - 1, _bz).id || "");
              if (_lowId === _bid) return { x: _bx, y: _by - 1, z: _bz, id: _bid };
              return null;
            }
          }
        } catch (_eH) {}
      }
      return { x: _bx, y: _by, z: _bz, id: _bid };
    }
    return null;
  };

  let _nearAnyPlayer = function (_bx, _by, _bz, _rSq) {
    if (!_players) return false;
    for (let _pi = 0; _pi < _players.size(); _pi++) {
      let _pl = _players.get(_pi);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _dx = Number(_pl.x) - (_bx + 0.5);
      let _dy = Number(_pl.y) - _by;
      let _dz = Number(_pl.z) - (_bz + 0.5);
      if ((_dx * _dx + _dz * _dz) <= _rSq && Math.abs(_dy) <= 2.6) return true;
    }
    return false;
  };

  if (_players && typeof _sb_setTechDoorPanelOpen === "function") {
    for (let _pi = 0; _pi < _players.size(); _pi++) {
      let _pl = _players.get(_pi);
      if (!_pl || _pl.isSpectator() || String(_pl.level.dimension) !== "minecraft:overworld") continue;
      let _px = Math.floor(Number(_pl.x));
      let _py = Math.floor(Number(_pl.y));
      let _pz = Math.floor(Number(_pl.z));
      for (let _dx = -3; _dx <= 3; _dx++) {
        for (let _dz = -3; _dz <= 3; _dz++) {
          if ((_dx * _dx + _dz * _dz) > 11) continue;
          for (let _dy = -1; _dy <= 2; _dy++) {
            let _dInfo = _resolveDoorBottom(_px + _dx, _py + _dy, _pz + _dz);
            if (!_dInfo) continue;
            let _dk = _dInfo.x + "," + _dInfo.y + "," + _dInfo.z;
            if (!_sb_autoBuildingDoorsOpen[_dk]) {
              let _opened = _sb_setTechDoorPanelOpen(_sb_overworld, _dInfo.x, _dInfo.y, _dInfo.z, true);
              if (_opened) {
                _sb_srv.runCommandSilent("playsound minecraft:block.iron_door.open block @a " + _dInfo.x + " " + _dInfo.y + " " + _dInfo.z + " 0.45 1.1");
              }
            }
            _sb_autoBuildingDoorsOpen[_dk] = { x: _dInfo.x, y: _dInfo.y, z: _dInfo.z, closeAt: _nowTick + 24 };
          }
        }
      }
    }
  }

  let _dKeys = Object.keys(_sb_autoBuildingDoorsOpen);
  for (let _ki = 0; _ki < _dKeys.length; _ki++) {
    let _k = _dKeys[_ki];
    let _rec = _sb_autoBuildingDoorsOpen[_k];
    if (!_rec) { delete _sb_autoBuildingDoorsOpen[_k]; continue; }
    if (_nowTick < _rec.closeAt) continue;
    if (_nearAnyPlayer(_rec.x, _rec.y, _rec.z, 12.25)) {
      _rec.closeAt = _nowTick + 20;
      continue;
    }
    if (typeof _sb_setTechDoorPanelOpen === "function") {
      let _closed = _sb_setTechDoorPanelOpen(_sb_overworld, _rec.x, _rec.y, _rec.z, false);
      if (_closed) {
        _sb_srv.runCommandSilent("playsound minecraft:block.iron_door.close block @a " + _rec.x + " " + _rec.y + " " + _rec.z + " 0.45 0.95");
      }
    }
    delete _sb_autoBuildingDoorsOpen[_k];
  }
}

function _sb_tickAutoMilitaryGates(_sb_srv, _sb_overworld, _sb_p) {
  try { _sb_tickAutoBuildingDoors(_sb_srv, _sb_overworld); } catch (_eAutoDoors) {}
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
  let _LB = null;
  try { _LB = _sb_cls("com.starfall.bridge.StarfallLogisticsBridge"); } catch (_eLbGate) {}

  let _hasFriendlyNearGate = function (_gxCenter, _gyCenter, _gzCenter, _yTol, _threshSq, _boxPad) {
    if (_LB) {
      try {
        if (Boolean(_LB.isAnyConvoyNear(_sb_overworld, _gxCenter, _gyCenter, _gzCenter, 15.0, Math.max(_yTol + 1.5, 7.0)))) {
          return true;
        }
      } catch (_eLbNear) {}
    }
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
        let _isConvoy = Boolean(_e.tags && _e.tags.contains("sb_convoy_unit"));
        if (!_e.tags || (!_isConvoy && !_e.tags.contains("sb_base_guard") && !_e.tags.contains("sb_hired_guard") && !_e.tags.contains("sb_support_mech"))) continue;
        if (Math.abs(Number(_e.y) - _gyCenter) > (_isConvoy ? (_yTol + 1.5) : _yTol)) continue;
        let _effTSq = _isConvoy ? Math.max(_threshSq, 11.5 * 11.5) : _threshSq;
        let _edx = Number(_e.x) - _gxCenter;
        let _edz = Number(_e.z) - _gzCenter;
        if ((_edx * _edx + _edz * _edz) <= _effTSq) return true;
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
    let _shouldOpen = _hasFriendlyNearGate(_gx + 0.5, _gy, _gz + 0.5, 5.5, _threshSq, 14);
    let _centerBlkId = String(_sb_overworld.getBlock(_gx, _gy + 1, _gz).id || "");
    let _physOpen = (_centerBlkId === "minecraft:air");

    if (_shouldOpen !== _wasOpen || (_shouldOpen && !_physOpen) || (!_shouldOpen && _physOpen)) {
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
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_repaired = 0;
  let _gDirsRep = ["north", "south", "west", "east"];
  for (let _wi = 0; _wi < _gDirsRep.length; _wi++) {
    let _dName = _gDirsRep[_wi];
    _sb_rebuildPerimeterSector(_sb_srv, _sb_lvl, _sb_p, _dName);
    _sb_repaired++;
  }
  try {
    let _PB = _sb_cls("com.starfall.bridge.StarfallPlayerBlocksSavedData");
    if (_PB) {
      _sb_repaired += Number(_PB.repairNearbyDamagedBlocks(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 158, 400) || 0);
    }
    let _CB = _sb_cls("com.starfall.bridge.StarfallCorridorBridge");
    if (_CB) {
      _sb_repaired += Number(_CB.restoreDestroyedBlocksInBounds(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 158) || 0);
    }
  } catch (_eRepPb) {}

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
  if (_sb_wlv >= 1) {
    _sb_applyGateTierToAllWalls(_sb_srv, _sb_lvl, _sb_p, false);
    _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p);
  }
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
  void _cx; void _cy; void _cz;
  return _sb_buildBaseCompoundV2(_sb_srv, _sb_lvl, _sb_p, _effTier);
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

function _sb_isNaturalTerrainIntrusion(_bid) {
  let _s = String(_bid || "");
  if (!_s || _s === "minecraft:air" || _s === "minecraft:cave_air" || _s === "minecraft:void_air") return false;
  if (_s === "minecraft:dirt" || _s === "minecraft:coarse_dirt" || _s === "minecraft:grass_block" ||
      _s === "minecraft:podzol" || _s === "minecraft:mycelium" || _s === "minecraft:mud" ||
      _s === "minecraft:stone" || _s === "minecraft:cobblestone" || _s === "minecraft:andesite" ||
      _s === "minecraft:diorite" || _s === "minecraft:granite" || _s === "minecraft:gravel" ||
      _s === "minecraft:sand" || _s === "minecraft:clay" || _s === "minecraft:snow_block" ||
      _s === "minecraft:snow" || _s === "minecraft:tuff" || _s === "minecraft:calcite" ||
      _s === "minecraft:deepslate" || _s === "minecraft:netherrack" || _s === "minecraft:sculk") {
    return true;
  }
  if (_s.indexOf("_log") !== -1 || _s.indexOf("leaves") !== -1 || _s.indexOf("terracotta") !== -1 ||
      _s.indexOf("grass") !== -1 || _s.indexOf("fern") !== -1 || _s.indexOf("vine") !== -1 ||
      _s.indexOf("flower") !== -1 || _s.indexOf("bush") !== -1) {
    return true;
  }
  return false;
}

function _sb_getArchSlabRelY(_tplKey) {
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (_man && Array.isArray(_man.sockets)) {
    for (let _si = 0; _si < _man.sockets.length; _si++) {
      let _s = _man.sockets[_si];
      if (_s && Array.isArray(_s.pos) && (_s.socket_type === "road" || String(_s.name || "").indexOf("road") !== -1 || String(_s.name || "").indexOf("drive") !== -1)) {
        return Math.max(0, Math.floor(Number(_s.pos[1] || 0)));
      }
    }
  }
  return 0;
}

function _sb_stampBaseArchModel(_sb_srv, _sb_lvl, _sb_p, _tplKey, _minX, _deckY, _minZ, _rot, _decoTag) {
  let _slabRelY = _sb_getArchSlabRelY(_tplKey);
  let _wy = Math.floor(Number(_deckY)) - 1 - _slabRelY;
  return _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, Math.floor(Number(_minX)), _wy, Math.floor(Number(_minZ)), _rot || "none", _decoTag, false);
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
        _mp.set(_wx, _y0 - 1, _wz);
        let _flSt = _sb_lvl.getBlockState(_mp);
        if (_flSt.isAir()) {
          _sb_safeSetBlock(_sb_lvl, _wx, _y0 - 1, _wz, "minecraft:deepslate_tiles", "minecraft:polished_deepslate");
        }
        // Clear ONLY stray natural terrain/foliage inside 1F apron (never delete .nbt architecture!)
        for (let _wy = _y0; _wy <= _y0 + 2; _wy++) {
          _mp.set(_wx, _wy, _wz);
          let _st = _sb_lvl.getBlockState(_mp);
          if (_st.isAir()) continue;
          let _bid = String(_n.Reg.BLOCK.getKey(_st.getBlock()).toString());
          if (_sb_isNaturalTerrainIntrusion(_bid)) {
            if (_st.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _mp);
            _sb_lvl.setBlock(_mp, _n.AIR, 50);
            _cleared++;
          }
        }
      }
    }
    if (_z.doors && Array.isArray(_z.doors)) {
      for (let _di = 0; _di < _z.doors.length; _di++) {
        let _dr = _z.doors[_di];
        let _drx = Math.floor(Number(_dr.x));
        let _drz = Math.floor(Number(_dr.z));
        _sb_safeSetBlock(_sb_lvl, _drx, _y0 - 1, _drz, "minecraft:deepslate_tiles", "minecraft:polished_deepslate");
        for (let _dy = 0; _dy <= 2; _dy++) {
          _mp.set(_drx, _y0 + _dy, _drz);
          let _dst = _sb_lvl.getBlockState(_mp);
          if (!_dst.isAir()) {
            let _dbid = String(_n.Reg.BLOCK.getKey(_dst.getBlock()).toString());
            if (_dbid.indexOf("door") === -1 && _dbid !== "minecraft:sea_lantern" && _dbid !== "minecraft:light") {
              if (_dst.hasBlockEntity() && typeof _sb_clearBlockEntityAt === "function") _sb_clearBlockEntityAt(_sb_lvl, _mp);
              _sb_lvl.setBlock(_mp, _n.AIR, 50);
              _cleared++;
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
  let _r = _sb_getWallRadius(_tier); // 148m canonical octagonal Master Compound

  // Split into two halves: one 312x264 forceload (~340 chunks) exceeds vanilla's 256-chunk limit and silently fails.
  _sb_srv.runCommandSilent("forceload add " + (_cx - 156) + " " + (_cz - 128) + " " + (_cx + 156) + " " + (_cz + 3));
  _sb_srv.runCommandSilent("forceload add " + (_cx - 156) + " " + (_cz + 4) + " " + (_cx + 156) + " " + (_cz + 136));
  _sb_ensureBaseLayoutJson(_sb_p, _cx, _cy, _cz);
  let _msPrep = Date.now() - _tV2Start;

  // 1. Disassemble Create mechanisms & safely relocate friendly entities before stamping
  let _tDis = Date.now();
  try {
    let _Mech = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    if (_Mech && _AABB) {
      _Mech.disassembleAllInBounds(_sb_lvl, new _AABB(_cx - 160, _cy - 20, _cz - 134, _cx + 160, _cy + 58, _cz + 140));
    }
  } catch (_eDisHq) {}
  _sb_relocateFriendlyBeforeHqBuild(_sb_lvl, _cx, _cy, _cz, 154);
  let _msDis = Date.now() - _tDis;

  // 2. Compiled Java Octagonal Grading, Deep Sub-Foundation & 4 x 13m Gate Departure Plaza Skirts
  let _tGrade = Date.now();
  try {
    let _BrGrade = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_BrGrade && typeof _BrGrade.gradeOctagonalMasterCompound === "function") {
      _BrGrade.gradeOctagonalMasterCompound(_sb_lvl, _cx, _cy, _cz, _hqMode === "sea");
    }
  } catch (_eGrdM) {
    console.warn("[StarfallBastion] gradeOctagonalMasterCompound error: " + _eGrdM);
  }
  // Stamp canonical octagonal compound floor + Central Beacon Plaza + A* roads + 4 x 13m Gate Departure Plazas
  _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, "base/master_ground_deck", _cx, _cy, _cz, "base_ground_deck");
  let _msGrade = Date.now() - _tGrade;

  // 3. Stamp All 7 Permanent Inner-Ring Core Facilities (T0..T5) + Curated Indoor NPC Patrols
  let _tZones = Date.now();
  let _pwrLv = Math.max(0, Number(_sb_p.getInt("sb_power_lv") || 0));
  let _medLv = Math.max(0, Math.min(5, Math.max(_tier, _sb_getBaseSlotLv(_sb_p, "medbay"))));
  let _innerSpecs = _sb_getInnerSlotSpecs(_sb_p, _tier);
  let _innerMans = {};
  for (let _ii = 0; _ii < _innerSpecs.length; _ii++) {
    let _sId = _innerSpecs[_ii][0];
    let _sLv = _innerSpecs[_ii][1];
    let _tKey = "base/" + _sId + "_t" + _sLv;
    if (_tier >= 1) {
      let _sManDef = (typeof _SB_SLOT_MANIFEST === "object" && _SB_SLOT_MANIFEST && _SB_SLOT_MANIFEST.inner_slots) ? _SB_SLOT_MANIFEST.inner_slots[_sId] : null;
      let _tManPre = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tKey] : null;
      let _sBox = (_sManDef && Array.isArray(_sManDef.max_world_box_xz)) ? _sManDef.max_world_box_xz : (_tManPre && _tManPre.world_box_xz ? _tManPre.world_box_xz : null);
      if (_sBox) _sb_clearSlotVolumeForTemplate(_sb_lvl, _cx, _cy, _cz, _sBox, _tManPre);
    }
    _innerMans[_sId] = _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, _tKey, _cx, _cy, _cz, "base_" + _sId);
    _sb_spawnManifestPatrolNpcs(_sb_srv, _sb_lvl, _sb_p, _tKey, _cx, _cy - 1, _cz, "hq_slot", "hq_inner_" + _sId);
  }
  _sb_p.putBoolean("sb_master_npcs_active", true);

  // 4. Stamp All 8 Outer 21x21 Pad Slots (S0..S7: Early Decor Pads -> Mid/Late Outer Tech Megastructures)
  let _outerIds = ["S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7"];
  let _silos = [];
  for (let _oi = 0; _oi < _outerIds.length; _oi++) {
    let _oid = _outerIds[_oi];
    let _oKey = _sb_resolveOuterSlotTplKey(_sb_p, _oid, _tier);
    if (_oKey) {
      if (_tier >= 1) {
        let _osDef = (typeof _SB_SLOT_MANIFEST === "object" && _SB_SLOT_MANIFEST && _SB_SLOT_MANIFEST.outer_slots) ? _SB_SLOT_MANIFEST.outer_slots[_oid] : null;
        let _oManPre = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_oKey] : null;
        let _oBox = (_osDef && Array.isArray(_osDef.max_world_box_xz)) ? _osDef.max_world_box_xz : (_oManPre && _oManPre.world_box_xz ? _oManPre.world_box_xz : null);
        if (_oBox) _sb_clearSlotVolumeForTemplate(_sb_lvl, _cx, _cy, _cz, _oBox, _oManPre);
      }
      let _oMan = _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, _oKey, _cx, _cy, _cz, "base_outer_" + _oid);
      _sb_spawnManifestPatrolNpcs(_sb_srv, _sb_lvl, _sb_p, _oKey, _cx, _cy - 1, _cz, "hq_slot", "hq_outer_" + _oid);
      if (_oMan && _oMan.pad_id === "missile_silo" && Array.isArray(_oMan.center_hq_rel)) {
        _silos.push({ x: _cx + Number(_oMan.center_hq_rel[0]), y: _cy, z: _cz + Number(_oMan.center_hq_rel[1]) });
      }
    }
  }
  if (_silos.length === 0) {
    _silos.push({ x: _cx - 64, y: _cy, z: _cz - 72 });
    _silos.push({ x: _cx + 56, y: _cy, z: _cz + 72 });
  }

  // Central Command Beacon Plaza Monument & Starter Utility Stations (Open Sky Beam at (cx, cy, cz))
  _sb_buildCoreMonument(_sb_lvl, _cx, _cy, _cz);
  _sb_upgradeCoreMonument(_sb_lvl, _cx, _cy, _cz, _tier);
  if (!_sb_setCreateProp(_sb_lvl, _cx, _cy, _cz - 3, "starfall_bastion:sand_table", { facing: "south" })) _sb_safeSetBlock(_sb_lvl, _cx, _cy, _cz - 3, "starfall_bastion:sand_table", "minecraft:lectern");
  _sb_safeSetBlock(_sb_lvl, _cx - 5, _cy, _cz - 5, "minecraft:crafting_table", "minecraft:crafting_table");
  try {
    _sb_lvl.getBlock(_cx - 4, _cy, _cz - 5).set("minecraft:furnace", { facing: "south" });
    _sb_lvl.getBlock(_cx - 3, _cy, _cz - 5).set("minecraft:furnace", { facing: "south" });
    _sb_lvl.getBlock(_cx + 5, _cy, _cz - 5).set("minecraft:chest", { facing: "south" });
    _sb_lvl.getBlock(_cx + 4, _cy, _cz - 5).set("minecraft:chest", { facing: "south" });
  } catch (_ePlzProp) {}
  _sb_registerBaseFurnaceCoord(_sb_p, _cx - 4, _cy, _cz - 5);
  _sb_registerBaseFurnaceCoord(_sb_p, _cx - 3, _cy, _cz - 5);
  _sb_safeSetBlock(_sb_lvl, _cx + 5, _cy, _cz + 5, "minecraft:lectern", "minecraft:lectern");
  if (!_sb_setCreateProp(_sb_lvl, _cx + 3, _cy, _cz - 5, "celestech:security_console", { facing: "south" })) _sb_safeSetBlock(_sb_lvl, _cx + 3, _cy, _cz - 5, "celestech:security_console", "minecraft:lectern");

  // Service Apron Stations aligned cleanly outside each inner facility doorway (ZERO interior overwrite!)
  let _yA = _cy, _yB = _cy, _yC = _cy, _yD = _cy, _yE = _cy, _yV = _cy, _yHp = _cy;
  let _bx = _cx - 10, _bz = _cz + 13; // Arms & Logistics north entry plaza apron
  let _rx = _cx - 60, _rz = _cz - 8;  // Reactor Plant south entry plaza apron
  let _hx = _cx - 58, _hz = _cz + 5;  // Airpad & Radar north entry plaza apron
  let _mx = _cx + 58, _mz = _cz + 5;  // Field Hospital north entry plaza apron
  let _vx = _cx - 12, _vz = _cz + 2;  // Plaza Vault display
  let _hpx = _cx - 58, _hpz = _cz + 26;

  // Armory service apron stations (beds + smithing/TaCZ workbenches)
  let _bedIdsB = ["minecraft:red_bed", "minecraft:blue_bed", "minecraft:green_bed", "minecraft:yellow_bed"];
  for (let _bi = 0; _bi < _bedIdsB.length; _bi++) {
    try {
      let _bdx = _bx - 2 + _bi;
      _sb_lvl.getBlock(_bdx, _yB, _bz - 1).set(_bedIdsB[_bi], { facing: "north", part: "head" });
      _sb_lvl.getBlock(_bdx, _yB, _bz).set(_bedIdsB[_bi], { facing: "north", part: "foot" });
    } catch (_eBedB) {}
  }
  _sb_safeSetBlock(_sb_lvl, _bx - 2, _yB, _bz + 2, "minecraft:smithing_table", "minecraft:crafting_table");
  _sb_safeSetBlock(_sb_lvl, _bx - 1, _yB, _bz + 2, "minecraft:anvil", "minecraft:anvil");
  _sb_safeSetBlock(_sb_lvl, _bx, _yB, _bz + 2, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _bx + 2, _yB, _bz + 2, "minecraft:lectern", "minecraft:lectern");
  if (_sb_p.getBoolean("sb_heavy_arms_unlocked")) {
    _sb_srv.runCommandSilent("setblock " + (_bx - 2) + " " + _yB + " " + (_bz + 1) + ' tacz:workbench_c[facing=east,half=lower]{BlockId:"tacz:attachment_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_bx - 2) + " " + (_yB + 1) + " " + (_bz + 1) + ' tacz:workbench_c[facing=east,half=upper]{BlockId:"tacz:attachment_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_bx + 1) + " " + _yB + " " + (_bz + 2) + ' tacz:workbench_a[facing=north]{BlockId:"tacz:ammo_workbench"} replace');
  }

  // Reactor Plant core motor & emergency restart console socket
  let _pCoreX = _cx - 60, _pCoreY = _cy, _pCoreZ = _cz - 28;
  _sb_p.putInt("sb_power_x", _pCoreX);
  _sb_p.putInt("sb_power_y", _pCoreY);
  _sb_p.putInt("sb_power_z", _pCoreZ);
  if (_pwrLv >= 1) {
    let _pCoreId = (_pwrLv >= 5) ? "celestech:penrose_engine" : ((_pwrLv === 4) ? "celestech:dwarf_reactor" : "celestech:thermoelectric_generator");
    _sb_safeSetBlock(_sb_lvl, _pCoreX, _pCoreY - 1, _pCoreZ, (_pwrLv >= 4) ? ("celestech:machine_structure_" + _pwrLv) : "minecraft:magma_block", "minecraft:polished_deepslate");
    try { _sb_lvl.getBlock(_pCoreX, _pCoreY, _pCoreZ).set(_pCoreId, { facing: "south" }); } catch (_ePc) { _sb_safeSetBlock(_sb_lvl, _pCoreX, _pCoreY, _pCoreZ, _pCoreId, "minecraft:iron_block"); }
    // Form the CelesTech multiblock (was dropped when the compound moved to v2 NBT slots in 73dccc0)
    _sb_activateCelesTechMultiblock(_sb_lvl, _pCoreX, _pCoreY, _pCoreZ, _pwrLv, _pwrLv >= 4);
    _sb_p.putInt("sb_power_built_lv", _pwrLv);
  } else {
    _sb_safeSetBlock(_sb_lvl, _pCoreX, _pCoreY, _pCoreZ, "oritech:energite_block", "minecraft:redstone_block");
  }
  let _pConPos = _sb_findManifestSocketWorldPos(_innerMans.reactor_plant, _cx, _cy, _cz, "power_grid_emergency_console", -60, 0, -10);
  if (!_sb_setCreateProp(_sb_lvl, _pConPos.x, _pConPos.y, _pConPos.z, "celestech:security_console", { facing: "south" })) _sb_safeSetBlock(_sb_lvl, _pConPos.x, _pConPos.y, _pConPos.z, "celestech:security_console", "minecraft:lectern");
  if (!_sb_setCreateProp(_sb_lvl, _pConPos.x, _pConPos.y + 1, _pConPos.z, "oritech:tech_button", { face: "floor", facing: "south" })) _sb_safeSetBlock(_sb_lvl, _pConPos.x, _pConPos.y + 1, _pConPos.z, "oritech:tech_button", "minecraft:stone_button");
  _sb_p.putInt("sb_power_console_x", _pConPos.x);
  _sb_p.putInt("sb_power_console_y", _pConPos.y);
  _sb_p.putInt("sb_power_console_z", _pConPos.z);
  if (typeof _sb_registerArchDecoBoxes === "function") {
    _sb_registerArchDecoBoxes(_sb_p, "power_plant", [[-3, -1, -3, 3, 4, 3]], _pCoreX, _pCoreY, _pCoreZ, "none");
  }

  // Hangar & Field Hospital service apron stations
  _sb_safeSetBlock(_sb_lvl, _hx + 2, _yD, _hz - 2, "minecraft:lectern", "minecraft:lectern");
  _sb_safeSetBlock(_sb_lvl, _hx + 2, _yD, _hz - 1, "superbwarfare:ammo_box", "minecraft:barrel");
  if (_sb_p.getBoolean("sb_engineer_unlocked")) {
    _sb_srv.runCommandSilent("setblock " + (_hx + 1) + " " + _yD + " " + (_hz - 2) + ' tacz:workbench_b[facing=south,part=foot]{BlockId:"tacz_turrets:turret_workbench"} replace');
    _sb_srv.runCommandSilent("setblock " + (_hx + 2) + " " + _yD + " " + (_hz - 2) + ' tacz:workbench_b[facing=south,part=head]{BlockId:"tacz_turrets:turret_workbench"} replace');
  }
  if (_sb_p.getBoolean("sb_vehicle_unlocked")) {
    _sb_safeSetBlock(_sb_lvl, _hx - 2, _yD, _hz + 1, "automobility:auto_mechanic_table", "minecraft:crafting_table");
    _sb_safeSetBlock(_sb_lvl, _hx - 2, _yD, _hz + 2, "superbwarfare:charging_station", "minecraft:iron_block");
    _sb_safeSetBlock(_sb_lvl, _hx - 2, _yD, _hz + 3, "fcp:rearm_station", "superbwarfare:ammo_box");
  }
  _sb_safeSetBlock(_sb_lvl, _mx - 2, _yE, _mz + 2, "minecraft:brewing_stand", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _mx - 1, _yE, _mz + 2, "minecraft:barrel", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _mx - 2, _yE, _mz - 2, "minecraft:lectern", "minecraft:lectern");
  if (_medLv >= 1) {
    _sb_safeSetBlock(_sb_lvl, _mx + 2, _yE, _mz + 1, "celestech:implant_table_" + Math.min(5, _medLv), "minecraft:brewing_stand");
  }
  // Support slot lecterns at S6 (-96, -2) & S7 (+96, -2) entries and Barracks entry (0, +48)
  _sb_safeSetBlock(_sb_lvl, _cx - 95, _cy, _cz - 2, "minecraft:lectern", "minecraft:lectern");
  _sb_safeSetBlock(_sb_lvl, _cx + 95, _cy, _cz - 2, "minecraft:lectern", "minecraft:lectern");
  _sb_safeSetBlock(_sb_lvl, _cx + 2, _cy, _cz + 48, "minecraft:lectern", "minecraft:lectern");

  // Floating building hologram labels (matching Vault label style) for all 7 inner facilities + 8 outer pads
  try {
    _sb_srv.runCommandSilent("kill @e[type=minecraft:text_display,tag=sb_base_bldg_label]");
    let _bldgLabels = [
      { dx: 0,   dy: 18, dz: -2,  txt: "§b§l[指揮中心 HQ]" },
      { dx: 0,   dy: 16, dz: 62,  txt: "§e§l[兵營宿舍]" },
      { dx: -52, dy: 16, dz: -2,  txt: "§a§l[野戰醫院]" },
      { dx: 52,  dy: 16, dz: -2,  txt: "§d§l[AE2 物流中心]" },
      { dx: -52, dy: 16, dz: 52,  txt: "§6§l[軍工車間]" },
      { dx: 52,  dy: 16, dz: 52,  txt: "§c§l[反應爐電廠]" },
      { dx: 0,   dy: 18, dz: -56, txt: "§b§l[空勤雷達站]" },
      { dx: -96, dy: 10, dz: -50, txt: "§7[外環擴建坪 S0]" },
      { dx: 96,  dy: 10, dz: -50, txt: "§7[外環擴建坪 S1]" },
      { dx: -96, dy: 10, dz: 46,  txt: "§7[外環擴建坪 S2]" },
      { dx: 96,  dy: 10, dz: 46,  txt: "§7[外環擴建坪 S3]" },
      { dx: -52, dy: 10, dz: -76, txt: "§7[外環擴建坪 S4]" },
      { dx: 52,  dy: 10, dz: -76, txt: "§7[外環擴建坪 S5]" },
      { dx: -96, dy: 10, dz: -2,  txt: "§7[外環擴建坪 S6]" },
      { dx: 96,  dy: 10, dz: -2,  txt: "§7[外環擴建坪 S7]" }
    ];
    for (let _li = 0; _li < _bldgLabels.length; _li++) {
      let _lb = _bldgLabels[_li];
      let _lx = _cx + _lb.dx;
      let _ly = _cy + _lb.dy;
      let _lz = _cz + _lb.dz;
      _sb_srv.runCommandSilent(
        'summon minecraft:text_display ' + _lx + ' ' + _ly + ' ' + _lz +
        ' {Tags:["sb_base_bldg_label"],billboard:"center",see_through:1b,shadow:1b,background:1073741824,transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[2.2f,2.2f,2.2f]},text:\'{"text":"' + _lb.txt + '"}\'}'
      );
    }
  } catch (_eLbl) {}
  let _msZones = Date.now() - _tZones;

  // 5. Stamp Independent 4-Way Perimeter Wall Slices + 4 Fortress Gatehouses + Auto-Opening Blast Gate Portals
  let _tPerim = Date.now();
  let _poly = _sb_getBasePolyProfile(_sb_p, _r);
  let _worldPoly = [];
  for (let _vi = 0; _vi < _poly.verts.length; _vi++) {
    _worldPoly.push([_cx + _poly.verts[_vi][0], _cz + _poly.verts[_vi][1]]);
  }
  _sb_p.putString("sb_base_polygon_json", JSON.stringify(_worldPoly));

  let _gateSpecs = [
    { id: "gate_north", dir: "north", zh: "北副門", axis: "x", face: "north", facing: "north", gx: _cx,       gy: _cy, gz: _cz - 104, x: _cx,       y: _cy, z: _cz - 118, width: 9, departWidth: 13, ux: 0,  uz: -1 },
    { id: "gate_east",  dir: "east",  zh: "東門",   axis: "z", face: "east",  facing: "east",  gx: _cx + 132, gy: _cy, gz: _cz - 2,   x: _cx + 146, y: _cy, z: _cz - 2,   width: 9, departWidth: 13, ux: 1,  uz: 0  },
    { id: "gate_south", dir: "south", zh: "南主門", axis: "x", face: "south", facing: "south", gx: _cx,       gy: _cy, gz: _cz + 112, x: _cx,       y: _cy, z: _cz + 126, width: 9, departWidth: 13, ux: 0,  uz: 1  },
    { id: "gate_west",  dir: "west",  zh: "西門",   axis: "z", face: "west",  facing: "west",  gx: _cx - 132, gy: _cy, gz: _cz - 2,   x: _cx - 146, y: _cy, z: _cz - 2,   width: 9, departWidth: 13, ux: -1, uz: 0  }
  ];
  _sb_p.putString("sb_base_gates_json", JSON.stringify(_gateSpecs));

  for (let _diSync = 0; _diSync < _SB_PERIM_DIRS.length; _diSync++) {
    let _dn = _SB_PERIM_DIRS[_diSync];
    if (_tier >= 1) {
      let _prevDirW = _sb_p.contains("sb_wall_lv_" + _dn) ? _sb_p.getInt("sb_wall_lv_" + _dn) : 0;
      _sb_p.putInt("sb_wall_lv_" + _dn, Math.max(_prevDirW, _tier));
    }
    let _dirW = Math.max(1, _sb_getDirWallLv(_sb_p, _dn) || Math.max(1, _tier));
    let _dirG = Math.max(1, _sb_getDirGateLv(_sb_p, _dn));
    let _wStructT = (_dirW >= 3) ? 2 : 1;
    let _gStructT = (_dirG >= 3 || _tier >= 3) ? 2 : 1;
    _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, "base/gate_" + _dn + "_t" + _gStructT, _cx, _cy, _cz, "base_gate_" + _dn);
    _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, "base/wall_" + _dn + "_t" + _wStructT, _cx, _cy, _cz, "base_wall_" + _dn);
    _sb_stampMasterRelTemplate(_sb_srv, _sb_lvl, _sb_p, "base/gate_" + _dn + "_t" + _gStructT, _cx, _cy, _cz, "base_gate_" + _dn);
  }
  for (let _gi = 0; _gi < _gateSpecs.length; _gi++) {
    let _gs = _gateSpecs[_gi];
    let _hpKey = "sb_gate_hp_" + _gs.dir;
    let _isBr = Boolean(_sb_p.contains(_hpKey) && _sb_p.getInt(_hpKey) <= 0);
    let _gsDirLv = _sb_getDirGateLv(_sb_p, _gs.dir);
    _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _cx, _gs.gy, _cz, _r, _gs, _gsDirLv, _isBr, false);
  }
  // Close every module joint seam on the wall ring (replaces the old gate-jamb-only seal)
  _sb_sealBasePerimeter(_sb_lvl, _sb_p);
  let _msPerim = Date.now() - _tPerim;

  // 6. AE2 Logistics Center HQ Convoy Cargo Unload Dock socket
  let _tWalk = Date.now();
  let _dockPos = _sb_findManifestSocketWorldPos(_innerMans.ae2_logistics_center, _cx, _cy, _cz, "hq_cargo_unload_dock", 60, 0, -8);
  let _msWalk = Date.now() - _tWalk;

  // 7. Build B1 Bunker at T2+ (or preserve if already built)
  let _tVault = Date.now();
  if (_tier >= 2 || _sb_p.getBoolean("sb_b1_built")) {
    _sb_buildB1BunkerV2(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz);
    _sb_p.putBoolean("sb_b1_built", true);
  }

  let _zoneA = {
    slot: "zone_a_core", x: _cx, y: _yA, z: _cz,
    minX: _cx - 6, maxX: _cx + 6, minZ: _cz - 6, maxZ: _cz + 6,
    doorX: _cx, doorY: _yA, doorZ: _cz + 6, face: "south",
    doors: [
      { x: _cx, z: _cz - 6, face: "north" },
      { x: _cx, z: _cz + 6, face: "south" },
      { x: _cx - 6, z: _cz, face: "west" },
      { x: _cx + 6, z: _cz, face: "east" }
    ]
  };
  let _zoneB = {
    slot: "zone_b_armory", x: _bx, y: _yB, z: _bz,
    minX: _bx - 3, maxX: _bx + 3, minZ: _bz - 2, maxZ: _bz + 3,
    doorX: _bx + 3, doorY: _yB, doorZ: _bz, face: "east",
    doors: [{ x: _bx + 3, z: _bz, face: "east" }]
  };
  let _zoneC = {
    slot: "zone_c_reactor", x: _rx, y: _yC, z: _rz,
    minX: _rx - 4, maxX: _rx + 4, minZ: _rz - 2, maxZ: _rz + 3,
    doorX: _rx, doorY: _yC, doorZ: _rz + 3, face: "south",
    doors: [{ x: _rx, z: _rz + 3, face: "south" }]
  };
  let _zoneD = {
    slot: "zone_d_hangar", x: _hx, y: _yD, z: _hz,
    minX: _hx - 3, maxX: _hx + 3, minZ: _hz - 3, maxZ: _hz + 3,
    doorX: _hx + 3, doorY: _yD, doorZ: _hz, face: "east",
    doors: [{ x: _hx + 3, z: _hz, face: "east" }]
  };
  let _zoneE = {
    slot: "zone_e_medbay_comms", x: _mx, y: _yE, z: _mz,
    minX: _mx - 3, maxX: _mx + 3, minZ: _mz - 3, maxZ: _mz + 3,
    doorX: _mx - 3, doorY: _yE, doorZ: _mz, face: "west",
    doors: [{ x: _mx - 3, z: _mz, face: "west" }]
  };

  let _zonesObj = {
    zone_a_core: _zoneA,
    zone_b_armory: _zoneB,
    zone_c_reactor: _zoneC,
    zone_d_hangar: _zoneD,
    zone_e_medbay_comms: _zoneE,
    vault: { x: _vx, y: _yV, z: _vz, minX: _vx - 2, maxX: _vx + 2, minZ: _vz - 2, maxZ: _vz + 2 },
    b1_ae2: { x: _cx - 1, y: _cy - 6, z: _cz - 6, minX: _cx - 5, maxX: _cx + 2, minZ: _cz - 7, maxZ: _cz - 4 },
    b2_elevator: { x: _cx + 12, y: _cy, z: _cz - 2 },
    mffs_projector: { x: _cx + 24, y: _cy, z: _cz - 72 },
    helipad: { x: _hpx, y: _yHp, z: _hpz, minX: _hpx - 6, maxX: _hpx + 6, minZ: _hpz - 6, maxZ: _hpz + 6 },
    bay_command: { x: _cx, y: _yA, z: _cz - 9, minX: _cx - 21, maxX: _cx + 21, minZ: _cz - 46, maxZ: _cz - 8 },
    bay_armory: { x: _bx + 2, y: _yB, z: _bz, minX: _cx - 17, maxX: _cx + 17, minZ: _cz + 11, maxZ: _cz + 39 },
    bay_medbay: { x: _mx - 2, y: _yE, z: _mz, minX: _cx + 31, maxX: _cx + 85, minZ: _cz + 2, maxZ: _cz + 48 },
    bay_garage: { x: _hx + 2, y: _yD, z: _hz, minX: _cx - 85, maxX: _cx - 30, minZ: _cz + 2, maxZ: _cz + 42 },
    bay_teleport: { x: _cx + 60, y: _yC, z: _cz - 8, minX: _cx + 32, maxX: _cx + 88, minZ: _cz - 50, maxZ: _cz - 6 },
    npc_core_terminal: { x: _cx - 4, y: _yA, z: _cz + 4, face: "east" },
    npc_quartermaster: { x: _cx + 4, y: _yA, z: _cz - 4, face: "west" },
    npc_gunsmith: { x: _bx + 3, y: _yB, z: _bz + 2, face: "south" },
    npc_armorer: { x: _bx - 3, y: _yB, z: _bz + 2, face: "east" },
    npc_heavy_arms: { x: _bx - 3, y: _yB, z: _bz - 1, face: "east" },
    npc_engineer: { x: _hx + 1, y: _yD, z: _hz - 3, face: "west" },
    npc_vehicle_dealer: { x: _hx - 3, y: _yD, z: _hz + 2, face: "east" },
    npc_tech_trader: { x: _cx + 58, y: _yC, z: _cz - 8, face: "south" },
    npc_medic_trader: { x: _mx - 2, y: _yE, z: _mz + 1, face: "east" },
    ct_drone_hangar: { x: _cx + 64, y: _cy, z: _cz - 72 },
    ct_weather_shield: { x: _cx + 24, y: _cy + 6, z: _cz - 72 },
    ct_stellar_cannon: { x: _cx - 56, y: _cy, z: _cz + 72 },
    ct_shipyard: { x: _cx - 24, y: _cy, z: _cz - 72 },
    power_grid_emergency_console: { x: _pConPos.x, y: _pConPos.y, z: _pConPos.z },
    hq_cargo_unload_dock: { x: _dockPos.x, y: _cy, z: _dockPos.z, minX: _dockPos.x - 4, maxX: _dockPos.x + 4, minZ: _dockPos.z - 2, maxZ: _dockPos.z + 2 },
    silos: _silos
  };
  _sb_p.putString("sb_base_zones_json", JSON.stringify(_zonesObj));
  _sb_syncBaseSlotsJson(_sb_p);
  _sb_p.putInt("sb_base_outer_r", _r);
  _sb_p.putInt("sb_wall_lv", _tier);

  let _terraces = [
    { slot: "master_compound", terrace_y: _cy, minX: _cx - 146, maxX: _cx + 146, minZ: _cz - 118, maxZ: _cz + 126 }
  ];
  for (let _giT = 0; _giT < _gateSpecs.length; _giT++) {
    let _gtT = _gateSpecs[_giT];
    _terraces.push({
      slot: "gate_" + String(_gtT.dir),
      terrace_y: _cy,
      minX: _gtT.gx - 8,
      maxX: _gtT.gx + 8,
      minZ: _gtT.gz - 8,
      maxZ: _gtT.gz + 8
    });
  }
  _sb_p.putString("sb_base_terraces_json", JSON.stringify(_terraces));

  let _sallyNodes = [];
  for (let _si = 0; _si < _worldPoly.length; _si += 2) {
    let _vxS = _worldPoly[_si][0];
    let _vzS = _worldPoly[_si][1];
    let _odx = (_vxS >= _cx) ? 5 : -5;
    let _odz = (_vzS >= _cz) ? 5 : -5;
    _sallyNodes.push({
      id: "sally_" + _si,
      face: (_vzS < _cz) ? "north" : "south",
      x: _vxS, y: _cy, z: _vzS,
      outX: _vxS + _odx, outY: _cy, outZ: _vzS + _odz,
      oneWay: true
    });
  }
  _sb_p.putString("sb_sally_ports_json", JSON.stringify(_sallyNodes));

  let _hqWaypoints = [
    [_cx, _cy + 1, _cz + 3],
    [_cx, _cy + 1, _cz - 8],
    [_cx - 60, _cy + 1, _cz - 10],
    [_cx + 60, _cy + 1, _cz - 8],
    [_cx - 58, _cy + 1, _cz + 8],
    [_cx + 58, _cy + 1, _cz + 8],
    [_cx, _cy + 1, _cz + 48]
  ];
  let _wpObj = {};
  try {
    let _prevWp = String(_sb_p.getString("sb_patrol_waypoints_json") || "{}");
    if (_prevWp && _prevWp.charAt(0) === "{") _wpObj = JSON.parse(_prevWp) || {};
  } catch (_eWp) { _wpObj = {}; }
  _wpObj.hq = _hqWaypoints;
  _sb_p.putString("sb_patrol_waypoints_json", JSON.stringify(_wpObj));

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

  let _tInt = Date.now();
  _sb_clearAndVerify1FInterior(_sb_lvl, [_zoneA, _zoneB, _zoneC, _zoneD, _zoneE]);
  let _sweepRad = 168;
  _sb_sweepStrayBuildDrops(_sb_lvl, _cx, _cy, _cz, _sweepRad, true);
  let _msInt = Date.now() - _tInt;

  try {
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_Bridge) {
      _Bridge.setHqProtectionBounds(_cx - 154, _cy - 24, _cz - 126, _cx + 154, _cy + 128, _cz + 134);
    }
  } catch (_eHb) {}

  let _gDirsInit = ["north", "south", "east", "west"];
  for (let _gdi = 0; _gdi < _gDirsInit.length; _gdi++) {
    let _gdName = _gDirsInit[_gdi];
    let _gk = "sb_gate_hp_" + _gdName;
    if (!_sb_p.contains(_gk)) {
      _sb_p.putInt(_gk, _sb_getDirGateMaxHp(_sb_p, _gdName));
    }
  }
  if (_tier >= 1 && typeof _sb_syncAllGateHolograms === "function") {
    _sb_syncAllGateHolograms(_sb_srv, _sb_lvl, _sb_p);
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
  // Final ring seal after road resync / post-build hooks may have carved the wall line
  _sb_sealBasePerimeter(_sb_lvl, _sb_p);
  _sb_p.putInt("sb_wall_seal_ver", 1);
  _sb_sweepStrayBuildDrops(_sb_lvl, _cx, _cy, _cz, _sweepRad, true);
  // Release the build-time forceload (the compound must not stay permanently chunk-loaded)
  _sb_srv.runCommandSilent("forceload remove " + (_cx - 156) + " " + (_cz - 128) + " " + (_cx + 156) + " " + (_cz + 3));
  _sb_srv.runCommandSilent("forceload remove " + (_cx - 156) + " " + (_cz + 4) + " " + (_cx + 156) + " " + (_cz + 136));
  console.info("[StarfallBastion] hq_master_ms tier=" + _tier + " mode=" + _hqMode + " prep=" + _msPrep + " dis=" + _msDis + " grade=" + _msGrade + " zones=" + _msZones + " perim=" + _msPerim + " walk=" + _msWalk + " vault=" + _msVault + " int=" + _msInt + " roads=" + _msRoads + " post=" + _msPost + " total=" + (Date.now() - _tV2Start));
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
      let _srv = _ev ? _ev.server : null;
      let _p = _srv ? _srv.persistentData : null;
      let _tick = _srv ? Number(_srv.tickCount || 0) : 0;
      if (_p && (!_p.contains("sb_power_max_kw") || _p.getInt("sb_power_max_kw") < 250)) {
        _sb_syncBasePowerCapacity(_p, _tick);
      }
      if (_srv && (!_p || !_p.getBoolean("sb_empty_paused"))) {
        _sb_tickManifestPatrolNpcs(_srv, _srv.overworld(), _tick);
      }
    } catch (_eTkPwr) {}
  });
}

if (typeof _sb_registerM2Hooks === "function") {
  _sb_registerM2Hooks();
}
