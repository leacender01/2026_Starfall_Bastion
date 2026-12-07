// Starfall Bastion Module: Base Camp T0, Lv1-Lv5 Fortifications, B1/AE2 & Power Plant Structures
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
          _opt.get().placeInWorld(_sb_lvl, _pPos, _pPos, _cfg, _sb_lvl.getRandom(), 2);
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

function _sb_buildHangarExitRoad(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_r) {
  if (!_sb_lvl) return;
  try {
    // 1. Interior tank approach corridor inside perimeter (dz = r - 6 .. r - 1, dx = 10..18)
    for (let _dzI = Math.max(20, _sb_r - 6); _dzI <= _sb_r - 1; _dzI++) {
      let _wzI = _sb_cz + _dzI;
      for (let _dxI = 10; _dxI <= 18; _dxI++) {
        let _wxI = _sb_cx + _dxI;
        let _isCurbI = (_dxI === 10 || _dxI === 18);
        let _isCenterI = (_dxI === 14 && (_dzI % 3 === 0));
        _sb_fillFoundationSkirt(_sb_lvl, _wxI, _sb_cy, _wzI, _isCurbI);
        _sb_safeSetBlock(_sb_lvl, _wxI, _sb_cy - 1, _wzI, _isCurbI ? "minecraft:polished_blackstone_bricks" : (_isCenterI ? "factory_blocks:hazard" : "minecraft:gray_concrete"), "minecraft:polished_deepslate");
        _sb_clearColumnAir(_sb_lvl, _wxI, _wzI, _sb_cy, _sb_cy + 7);
      }
    }
    // 2. Exterior 7-wide armored exit road + curbs running South to highway/plateau (max 56 blocks, <=1:2 slope)
    let _curY = _sb_cy;
    let _lastStep = -2;
    let _n = _sb_nat();
    let _mp = new _n.MBP();
    for (let _step = 1; _step <= 56; _step++) {
      let _wz = _sb_cz + _sb_r + _step;
      let _centerX = _sb_cx + 14;
      let _centerFloor = String(_sb_lvl.getBlock(_centerX, _curY - 1, _wz).id || "");
      let _centerFloorUp = String(_sb_lvl.getBlock(_centerX, _curY, _wz).id || "");
      if (_step >= 20 && (_centerFloor === "minecraft:gray_concrete" || _centerFloor === "factory_blocks:hazard" || _centerFloorUp === "minecraft:gray_concrete")) {
        break;
      }
      if (_step >= 6 && (_step - _lastStep) >= 2) {
        let _surf = _curY;
        try {
          let _p = _sb_sampleTerrainProfile(_sb_lvl, _centerX, _wz);
          _surf = _p && !_p.isWater ? Number(_p.groundY) : _curY;
        } catch (_ePrf) {}
        if (_surf > _curY + 1) { _curY++; _lastStep = _step; }
        else if (_surf < _curY - 1 && _curY > 63) { _curY--; _lastStep = _step; }
      }
      for (let _dx = 10; _dx <= 18; _dx++) {
        let _wx = _sb_cx + _dx;
        let _isCurb = (_dx === 10 || _dx === 18);
        let _isHazard = (_dx === 14 && (_step % 4 === 0));
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _curY, _wz, _isCurb);
        _sb_safeSetBlock(_sb_lvl, _wx, _curY - 1, _wz, _isCurb ? "minecraft:polished_blackstone_bricks" : (_isHazard ? "factory_blocks:hazard" : "minecraft:gray_concrete"), "minecraft:polished_deepslate");
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _curY, _curY + 7, _mp);
        if (_isCurb && (_step % 8 === 0)) {
          _sb_safeSetBlock(_sb_lvl, _wx, _curY, _wz, "minecraft:polished_blackstone_bricks", "minecraft:deepslate_bricks");
          _sb_safeSetBlock(_sb_lvl, _wx, _curY + 1, _wz, "minecraft:sea_lantern", "minecraft:glowstone");
        }
      }
    }
  } catch (_eHxr) {
    console.warn("[StarfallBastion] Hangar exit road error: " + _eHxr);
  }
}

function _sb_upgradeBasePerimeterArch(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz, _wlv, _r, _glv) {
  let _lv = Math.max(1, Math.min(5, Number(_wlv || 1)));
  // 1. Grounded octagonal corner bastions snapped to irregular polygon corner vertices (INNER ores safely at +-68)
  let _polyArch = _sb_getBasePolyProfile(_sb_p, _r);
  let _anchors = _sb_getBasePolyCornerAnchors(_polyArch);
  for (let _si = 0; _si < _anchors.length; _si++) {
    let _bx = _cx + _anchors[_si][0] - 4;
    let _bz = _cz + _anchors[_si][1] - 4;
    _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "base/wall_bastion_t" + _lv, _bx, _cy - 1, _bz, "none", "", true);
  }
  // 2. 7-tall Armored Cardinal Gatehouses framing the 5-wide military automatic gates
  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "base/wall_gate_t" + _lv, _cx - 5, _cy - 1, _cz - _r - 3, "none", "", true);
  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "base/wall_gate_t" + _lv, _cx - 5, _cy - 1, _cz + _r - 3, "none", "", true);
  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "base/wall_gate_t" + _lv, _cx - _r + 3, _cy - 1, _cz - 5, "clockwise_90", "", true);
  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "base/wall_gate_t" + _lv, _cx + _r + 3, _cy - 1, _cz - 5, "clockwise_90", "", true);
  // 3. Re-stamp 7x7 armored blast gate portals & retractable shutter leaves on all 4 cardinal gates
  let _dirs = [
    { face: "north", axis: "x", dx: 0, dz: -1 },
    { face: "south", axis: "x", dx: 0, dz: 1 },
    { face: "west", axis: "z", dx: -1, dz: 0 },
    { face: "east", axis: "z", dx: 1, dz: 0 }
  ];
  for (let _di = 0; _di < _dirs.length; _di++) {
    let _d = _dirs[_di];
    let _hpKeyP = "sb_gate_hp_" + _d.face;
    let _isBrP = Boolean(_sb_p && _sb_p.contains(_hpKeyP) && _sb_p.getInt(_hpKeyP) <= 0);
    _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _cx, _cy, _cz, _r, _d, _glv, _isBrP, false);
  }
  _sb_gateOpenMap = {};
  // 4. Two grounded 3-wide interior battlement staircases (South & East sectors, clear of roads/gates/rigs/helipad)
  let _runLen = (_lv <= 2) ? 6 : ((_lv === 3) ? 7 : 8);
  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "base/wall_stair_t" + _lv, _cx - 10, _cy - 1, _cz + _r - _runLen, "none", "", true);
  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "base/wall_stair_t" + _lv, _cx + _r - _runLen, _cy - 1, _cz - 8, "counterclockwise_90", "", true);
  _sb_ensureBaseLayoutJson(_sb_p, _cx, _cy, _cz);
  if (typeof _sb_resyncRoadsForEndpoint === "function") {
    _sb_resyncRoadsForEndpoint(_sb_lvl, _sb_p, "base", _r, 3, _cy, _sb_srv);
  }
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
    // Ensure all chunks touched by the multiblock footprint are loaded & block-ticking so Multibloque.cargada() succeeds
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
    // Clear any stray blocks inside TablaHitbox model volume (non-piezas cells) before comprobarEstructura()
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
              _sb_lvl.setBlock(_vp, _Blocks.AIR.defaultBlockState(), 3);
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
              let _ticking = (typeof _sb_lvl.shouldTickBlocksAt === "function") ? Boolean(_sb_lvl.shouldTickBlocksAt(_pos)) : true;
              let _laterFormed = (typeof _beLater.isFormado === "function") ? Boolean(_beLater.isFormado()) : true;
              if (_ticking && !_laterFormed) {
                console.warn("[StarfallBastion] CelesTech multiblock did not form at (" + _bx + "," + _by + "," + _bz + ") lv=" + _structLv);
              }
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

function _sb_buildBasePowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_plv) {
  if (!_sb_lvl || !_sb_p) return false;
  let _lv = Math.max(1, Math.min(5, Number(_sb_plv || 1)));
  let _spec = _sb_getPowerSpec(_lv);
  let _pos = _sb_getPowerPlantCenter(_sb_p, _lv);
  let _px = _pos.x;
  let _py = _pos.y;
  let _pz = _pos.z;
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");

  if (_lv >= 4) {
    if (_sb_srv) {
      _sb_srv.runCommandSilent("forceload add " + (_px - 8) + " " + (_pz - 8) + " " + (_px + 8) + " " + (_pz + 8));
    }
    // Convert legacy NE Lv1-3 generator hall (+14, -22) into a clean 5x5 NE Substation so no abandoned shell remains
    let _sx0 = _cx + 14;
    let _sz0 = _cz - 22;
    _sb_clearVolumeAir(_sb_lvl, _sx0 - 3, _sx0 + 3, _sz0 - 3, _sz0 + 3, _cy, _cy + 6);
    for (let _sdx = -2; _sdx <= 2; _sdx++) {
      for (let _sdz = -2; _sdz <= 2; _sdz++) {
        let _sc = (Math.abs(_sdx) === 2 && Math.abs(_sdz) === 2);
        let _se = (Math.abs(_sdx) === 2 || Math.abs(_sdz) === 2);
        _sb_fillFoundationSkirt(_sb_lvl, _sx0 + _sdx, _cy, _sz0 + _sdz, _sc);
        _sb_safeSetBlock(_sb_lvl, _sx0 + _sdx, _cy - 1, _sz0 + _sdz, _se ? "oritech:machine_plating_block" : "minecraft:waxed_copper_grate", "minecraft:polished_deepslate");
        if (_sc) {
          _sb_safeSetBlock(_sb_lvl, _sx0 + _sdx, _cy, _sz0 + _sdz, "oritech:power_pole_block", "superbwarfare:steel_block");
          _sb_safeSetBlock(_sb_lvl, _sx0 + _sdx, _cy + 1, _sz0 + _sdz, "oritech:metal_girder_block", "minecraft:iron_bars");
        } else if (_sdx === 0 || _sdz === 0) {
          _sb_safeSetBlock(_sb_lvl, _sx0 + _sdx, _cy, _sz0 + _sdz, "oritech:framed_energy_pipe", "minecraft:copper_block");
        }
      }
    }
    _sb_safeSetBlock(_sb_lvl, _sx0, _cy + 1, _sz0, "oritech:energite_block", "minecraft:redstone_block");
    _sb_safeSetBlock(_sb_lvl, _sx0, _cy + 2, _sz0, "minecraft:sea_lantern", "minecraft:sea_lantern");
    _sb_placeWallSign(_sb_srv, _sb_lvl, _sx0 - 2, _cy, _sz0, "west", ["§b[東北高壓變電站]", "§f主電網已遷至西北反應廳", "§e連接 MFFS 力場＆軍工區", "§a自動供電中"]);

    // 11x9 Grand Fusion Reactor Hall at NW Outer Ring (-39, -16), tall enough for 5x6x5 Penrose Engine
    _sb_clearVolumeAir(_sb_lvl, _px - 5, _px + 5, _pz - 4, _pz + 4, _py, _py + 10);
    for (let _dx = -5; _dx <= 5; _dx++) {
      for (let _dz = -4; _dz <= 4; _dz++) {
        let _wx = _px + _dx;
        let _wz = _pz + _dz;
        let _isCorner = (Math.abs(_dx) === 5 && Math.abs(_dz) === 4);
        let _isEdge = (Math.abs(_dx) === 5 || Math.abs(_dz) === 4);
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _py, _wz, _isEdge);
        _sb_safeSetBlock(_sb_lvl, _wx, _py - 1, _wz, _isEdge ? "securitycraft:reinforced_polished_blackstone_bricks" : ((Math.abs(_dz) <= 1 && Math.abs(_dx) <= 3) ? "minecraft:waxed_copper_grate" : "oritech:machine_plating_block"), "minecraft:polished_blackstone_bricks");
        if (_isCorner) {
          for (let _h = 0; _h <= 7; _h++) {
            _sb_safeSetBlock(_sb_lvl, _wx, _py + _h, _wz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
          }
        } else if (_isEdge) {
          let _isGate = (_dx === 5 && Math.abs(_dz) <= 1);
          if (!_isGate) {
            let _isView = (Math.abs(_dx) <= 3 && Math.abs(_dz) === 4) || (_dx === -5 && Math.abs(_dz) <= 2);
            _sb_safeSetBlock(_sb_lvl, _wx, _py, _wz, "oritech:reactor_wall", "minecraft:polished_blackstone_bricks");
            for (let _hv = 1; _hv <= 3; _hv++) {
              _sb_safeSetBlock(_sb_lvl, _wx, _py + _hv, _wz, _isView ? "celestech:containment_glass" : "oritech:reactor_wall", "minecraft:tinted_glass");
            }
            for (let _hv2 = 4; _hv2 <= 5; _hv2++) {
              _sb_safeSetBlock(_sb_lvl, _wx, _py + _hv2, _wz, _isView ? "celestech:containment_glass" : "oritech:reactor_vent", "minecraft:tinted_glass");
            }
            _sb_safeSetBlock(_sb_lvl, _wx, _py + 6, _wz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
          }
        }
        if (Math.abs(_dx) <= 4 && Math.abs(_dz) <= 3) {
          let _isSky = (Math.abs(_dx) <= 2 && Math.abs(_dz) <= 2);
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 7, _wz, _isSky ? "celestech:containment_glass" : "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        }
      }
    }
    // Dual CelesTech Thermoelectric Sub-cores at dx = -4 & +4 (keeping 5x6x5 center bay |dx|<=2,|dz|<=2 completely clear!)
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
    // Feed cables & crystals strictly outside central |dx|<=2 && |dz|<=2 multiblock volume
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py, _pz, _lv >= 5 ? "celestech:superconductor_cable" : "celestech:solar_alloy_cable", "minecraft:copper_block");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py, _pz, _lv >= 5 ? "celestech:superconductor_cable" : "celestech:solar_alloy_cable", "minecraft:copper_block");
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py, _pz - 2, "celestech:containment_crystal", "minecraft:amethyst_block");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py, _pz + 2, "celestech:containment_crystal", "minecraft:amethyst_block");
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py, _pz + 2, _lv >= 5 ? "celestech:starlight_crystal" : "celestech:energy_bank", "minecraft:sea_lantern");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py, _pz - 2, _lv >= 5 ? "celestech:starlight_crystal" : "celestech:energy_bank", "minecraft:sea_lantern");

    // Central Dwarf Reactor (Lv4, 3x4x3) / Penrose Engine (Lv5, 5x6x5) formed via Mod Multiblock.construir() + comprobarEstructura()
    _sb_safeSetBlock(_sb_lvl, _px, _py - 1, _pz, "celestech:machine_structure_" + _lv, "minecraft:netherite_block");
    let _coreIdR = _lv >= 5 ? "celestech:penrose_engine" : "celestech:dwarf_reactor";
    try {
      _sb_lvl.getBlock(_px, _py, _pz).set(_coreIdR, { facing: "east" });
    } catch (_eCoreR) {
      _sb_safeSetBlock(_sb_lvl, _px, _py, _pz, _coreIdR, _spec.coreBlock);
    }
    _sb_activateCelesTechMultiblock(_sb_lvl, _px, _py, _pz, _lv, true);

    // Roof solar panels above _py + 7 roof
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py + 8, _pz - 2, "celestech:solar_panel", "minecraft:daylight_detector");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py + 8, _pz - 2, "celestech:solar_panel", "minecraft:daylight_detector");
    _sb_safeSetBlock(_sb_lvl, _px - 3, _py + 8, _pz + 2, "celestech:solar_panel", "minecraft:daylight_detector");
    _sb_safeSetBlock(_sb_lvl, _px + 3, _py + 8, _pz + 2, "celestech:solar_panel", "minecraft:daylight_detector");
    // Outer corners only (+-4, +2, +-3) matching _sb_setPowerLamps without colliding with central multiblock
    let _lampPos = [[-4, -3], [-4, 3], [4, -3], [4, 3]];
    for (let _li = 0; _li < _lampPos.length; _li++) {
      _sb_lvl.getBlock(_px + _lampPos[_li][0], _py + 2, _pz + _lampPos[_li][1]).set("minecraft:redstone_lamp", { lit: "true" });
    }
    _sb_lvl.getBlock(_px + 5, _py + 7, _pz).set("minecraft:lightning_rod");
    _sb_placeWallSign(_sb_srv, _sb_lvl, _px + 4, _py + 1, _pz - 2, "east", ["§b[CelesTech 反應爐大廳 Lv" + _lv + "]", "§e" + _spec.label, "§a出力: " + _spec.kw + " kW", "§7右鍵核心搶修/查看"]);
    if (typeof _sb_registerArchDecoBoxes === "function") {
      _sb_registerArchDecoBoxes(_sb_p, "power_plant", [[-5, -1, -4, 5, 8, 4]], _px, _py, _pz, "none");
    }
  } else {
    // 7x5 Styled CelesTech Generator Hall at NE Inner Ring (+14, -22)
    _sb_clearVolumeAir(_sb_lvl, _px - 3, _px + 3, _pz - 2, _pz + 2, _py, _py + 6);
    for (let _dx = -3; _dx <= 3; _dx++) {
      for (let _dz = -2; _dz <= 2; _dz++) {
        let _wx = _px + _dx;
        let _wz = _pz + _dz;
        let _isCorner = (Math.abs(_dx) === 3 && Math.abs(_dz) === 2);
        let _isLampCorner = (Math.abs(_dx) === 2 && Math.abs(_dz) === 2);
        _sb_fillFoundationSkirt(_sb_lvl, _wx, _py, _wz, _isCorner || _isLampCorner);
        _sb_safeSetBlock(_sb_lvl, _wx, _py - 1, _wz, (Math.abs(_dx) === 3 || Math.abs(_dz) === 2) ? "oritech:machine_plating_block" : ((_dz === 0) ? "minecraft:waxed_copper_grate" : "minecraft:polished_deepslate"), "minecraft:polished_deepslate");
        if (_isCorner) {
          _sb_safeSetBlock(_sb_lvl, _wx, _py, _wz, "superbwarfare:steel_block", "minecraft:iron_block");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 1, _wz, "oritech:metal_girder_block", "minecraft:iron_bars");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 2, _wz, "oritech:metal_girder_block", "minecraft:iron_bars");
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 3, _wz, "celestech:machine_structure_" + _lv, "minecraft:polished_deepslate");
        } else if (Math.abs(_dx) <= 2 && Math.abs(_dz) <= 2) {
          _sb_safeSetBlock(_sb_lvl, _wx, _py + 3, _wz, (_dx === 0 && _dz === 0) ? "minecraft:sea_lantern" : "oritech:iron_plating_slab", "minecraft:deepslate_brick_slab");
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
        _sb_lvl.getBlock(_px + 1, _py, _pz).set("celestech:thermoelectric_generator", { facing: "south" });
      } catch (_eTgAux) {
        _sb_safeSetBlock(_sb_lvl, _px + 1, _py, _pz, "celestech:thermoelectric_generator", "minecraft:copper_block");
      }
      _sb_lvl.getBlock(_px + 1, _py + 1, _pz).set("minecraft:air");
      _sb_activateCelesTechMultiblock(_sb_lvl, _px + 1, _py, _pz, _lv, false);
    } else {
      _sb_safeSetBlock(_sb_lvl, _px + 1, _py, _pz, "celestech:solar_panel", "minecraft:copper_block");
      _sb_lvl.getBlock(_px + 2, _py + 1, _pz).set("minecraft:sea_lantern");
    }
    _sb_safeSetBlock(_sb_lvl, _px - 1, _py, _pz, "celestech:energy_bank", "minecraft:iron_block");
    if (_lv >= 3) {
      _sb_safeSetBlock(_sb_lvl, _px - 1, _py + 1, _pz, "celestech:energy_bank", "minecraft:iron_block");
    }
    _sb_safeSetBlock(_sb_lvl, _px - 1, _py, _pz - 1, _lv >= 3 ? "celestech:solar_alloy_cable" : "celestech:steel_cable", "minecraft:copper_block");
    _sb_safeSetBlock(_sb_lvl, _px + 1, _py + 1, _pz - 1, "minecraft:lightning_rod", "minecraft:lightning_rod");
    if (_lv >= 2) {
      _sb_safeSetBlock(_sb_lvl, _px + 2, _py, _pz, "celestech:steel_cable", "minecraft:copper_block");
      _sb_safeSetBlock(_sb_lvl, _px - 1, _py + 4, _pz - 1, "celestech:solar_panel", "minecraft:daylight_detector");
      _sb_safeSetBlock(_sb_lvl, _px + 1, _py + 4, _pz + 1, "celestech:solar_panel", "minecraft:daylight_detector");
    }
    if (_lv >= 3) {
      _sb_safeSetBlock(_sb_lvl, _px - 2, _py, _pz, "celestech:containment_crystal", "minecraft:sea_lantern");
      _sb_safeSetBlock(_sb_lvl, _px - 1, _py + 4, _pz + 1, "celestech:solar_panel", "minecraft:daylight_detector");
      _sb_safeSetBlock(_sb_lvl, _px + 1, _py + 4, _pz - 1, "celestech:solar_panel", "minecraft:daylight_detector");
    }
    _sb_placeWallSign(_sb_srv, _sb_lvl, _px - 2, _py, _pz, "west", ["§b[CelesTech 電廠 Lv" + _lv + "]", "§e" + _spec.label, "§a出力: " + _spec.kw + " kW", "§7右鍵核心搶修/查看"]);
    if (typeof _sb_registerArchDecoBoxes === "function") {
      _sb_registerArchDecoBoxes(_sb_p, "power_plant", [[-3, -1, -2, 3, 4, 2]], _px, _py, _pz, "none");
    }
  }

  _sb_p.putInt("sb_power_x", _px);
  _sb_p.putInt("sb_power_y", _py);
  _sb_p.putInt("sb_power_z", _pz);
  _sb_p.putInt("sb_power_lv", _lv);
  _sb_p.putInt("sb_power_built_lv", _lv);
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_setPowerLamps(_sb_lvl, _sb_p, true);
  _sb_clearPlayerBlockMarksInBox(_sb_p, _px - 5, _py - 3, _pz - 5, _px + 5, _py + 8, _pz + 5);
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
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) {
    if (_sb_pl) _sb_pl.tell("§e[基地電網 Lv0] §f尚未建置發電廠，請至司令官解鎖「Lv1 應急柴油發電站」！");
    return false;
  }
  let _wasDown = _sb_p.getInt("sb_power_blackout_until") > 0 || _sb_p.getInt("sb_power_hp") < 100;
  _sb_p.putInt("sb_power_hp", 100);
  _sb_p.putInt("sb_power_blackout_until", 0);
  _sb_p.putBoolean("sb_power_raid_active", false);
  _sb_setPowerLamps(_sb_lvl, _sb_p, true);
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  _sb_srv.runCommandSilent("playsound minecraft:block.beacon.activate master @a " + _px + " " + _py + " " + _pz + " 0.9 1.2");
  _sb_srv.runCommandSilent("particle minecraft:electric_spark " + (_px + 0.5) + " " + (_py + 1.2) + " " + (_pz + 0.5) + " 0.8 0.8 0.8 0.15 20 force");
  let _who = _sb_pl ? String(_sb_pl.scoreboardName) : "系統";
  let _spec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  if (_wasDown) {
    _sb_srv.tell("§a§l[發電廠搶修完成] §f" + _who + " 重新併網了「§e" + _spec.label + " Lv" + _spec.lv + "§f」（" + _spec.kw + " kW，HP 100%）！");
  } else if (_sb_pl) {
    _sb_pl.tell("§b[發電廠 Lv" + _spec.lv + "] §f" + _spec.label + "（" + _spec.kw + " kW）| 狀態：§a正常供電中 §7| §fHP：§a100/100");
  }
  return true;
}

function _sb_damagePowerPlant(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_attackerName) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) return;
  let _blkUntil = _sb_p.getInt("sb_power_blackout_until");
  if (_blkUntil > _sb_tick) return;
  let _spec = _sb_getPowerSpec(_sb_p.getInt("sb_power_lv"));
  let _dmg = Math.max(8, Math.round(20 * _spec.dmgScale));
  let _curHp = _sb_p.getInt("sb_power_hp");
  let _nhp = Math.max(0, _curHp - _dmg);
  _sb_p.putInt("sb_power_hp", _nhp);
  let _px = _sb_p.getInt("sb_power_x");
  let _py = _sb_p.getInt("sb_power_y");
  let _pz = _sb_p.getInt("sb_power_z");
  if (_nhp <= 0) {
    _sb_p.putInt("sb_power_blackout_until", _sb_tick + 800);
    _sb_p.putBoolean("sb_power_raid_active", false);
    _sb_setPowerLamps(_sb_lvl, _sb_p, false);
    _sb_srv.runCommandSilent("playsound minecraft:block.beacon.deactivate hostile @a " + _px + " " + _py + " " + _pz + " 1.0 0.7");
    _sb_srv.runCommandSilent("particle minecraft:large_smoke " + (_px + 0.5) + " " + (_py + 1.2) + " " + (_pz + 0.5) + " 0.9 0.9 0.9 0.05 24 force");
    _sb_playRadioAlert(_sb_srv, "power_blackout");
    _sb_emitAlert(_sb_srv, _sb_p, "crit", "§c§l[基地發電廠跳電！] §f" + _sb_attackerName + " 破壞了發電機組，全基地供電暫停 40 秒！（右鍵電廠主機或輪盤「搶修」可立即復電）");
  } else {
    let _lastA = _sb_p.getInt("sb_last_power_hit_alert");
    if (_lastA === 0 || (_sb_tick - _lastA) >= 120) {
      _sb_p.putInt("sb_last_power_hit_alert", _sb_tick);
      _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e[電廠受襲] §f敵軍正在破壞「" + _spec.label + "」(" + _px + ", " + _pz + ")！電廠剩餘 HP：§c" + _nhp + "/100§f！");
    }
  }
}

function _sb_tickBasePowerGrid(_sb_srv, _sb_lvl, _sb_p, _sb_tick, _sb_dayNum, _sb_isNight) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return;
  let _capInfo = _sb_syncBasePowerCapacity(_sb_p, _sb_tick);
  if (_sb_p.getInt("sb_power_lv") <= 0 || _sb_p.getInt("sb_power_built_lv") <= 0) {
    return;
  }
  let _blkUntil = _sb_p.getInt("sb_power_blackout_until");
  if (_blkUntil > 0 && _sb_tick >= _blkUntil) {
    _sb_p.putInt("sb_power_blackout_until", 0);
    _sb_p.putInt("sb_power_hp", 100);
    _sb_p.putBoolean("sb_power_raid_active", false);
    _sb_setPowerLamps(_sb_lvl, _sb_p, true);
    _sb_srv.tell("§a§l[電網自動復電] §f基地發電廠已重新併網恢復供電（HP 100%）！");
    _blkUntil = 0;
  }

  let _plv = Math.max(0, _sb_p.getInt("sb_power_lv"));
  if (_plv <= 0) return;
  let _isOnline = (_blkUntil === 0 || _sb_tick >= _blkUntil);
  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _wallR = _sb_getWallRadius(_sb_p.getInt("sb_wall_lv"));

  // Compute Base Power Capacity & Load (M2 Power Capacity Bar + Overload Throttling)
  _capInfo = _sb_syncBasePowerCapacity(_sb_p, _sb_tick);
  let _maxKw = _capInfo.maxKw;
  let _loadKw = _capInfo.loadKw;
  let _feThrottle = (_loadKw > _maxKw) ? 0.40 : 1.0;
  if (_isOnline && (_loadKw > _maxKw) && (_sb_tick % 200) === 0 && !_sb_p.getBoolean("sb_paused")) {
    _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e[電網超載節流] §f基地負載 §c" + _loadKw + " kW §f超過電廠容量 §e" + _maxKw + " kW§f，供電已節流至 40%！請升級電廠。");
  }

  // Idea 2: Real NeoForge Energy (FE) bus push from Power Plant to adjacent Oritech/MFFS/Flux devices
  if (_isOnline) {
    try {
      let _BridgeFe = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
      let _pSpecFe = _sb_getPowerSpec(_plv);
      let _pxFe = _sb_p.getInt("sb_power_x");
      let _pyFe = _sb_p.getInt("sb_power_y");
      let _pzFe = _sb_p.getInt("sb_power_z");
      _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _pxFe, _pyFe, _pzFe, 14, Math.max(100, Math.round(_pSpecFe.kw * 20 * _feThrottle)));
      if (_sb_p.getBoolean("sb_mffs_shield_built")) {
        _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _cx + 18, _cy, _cz - 16, 5, Math.max(50, Math.round(_pSpecFe.kw * 10 * _feThrottle)));
      }
      if (_sb_p.getBoolean("sb_vehicle_unlocked")) {
        _BridgeFe.pushEnergyToAdjacent(_sb_lvl, _cx + 22, _cy, _cz + 35, 6, Math.max(50, Math.round(_pSpecFe.kw * 10 * _feThrottle)));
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

  // HQ Saboteur Rule: ZERO internal saboteur spawns while ALL players are at the front.
  // Rare radar-alerted airborne sapper raids ONLY when >= 1 player stays at HQ.
  if (_sb_isNight && _sb_dayNum >= 2 && _sb_p.getInt("sb_power_raid_day") !== _sb_dayNum && !_sb_p.getBoolean("sb_paused")) {
    let _playersAtHq = 0;
    let _hqKeepRadius = _wallR + 28;
    if (_sb_srv.players) {
      for (let _hqi = 0; _hqi < _sb_srv.players.size(); _hqi++) {
        let _hqp = _sb_srv.players.get(_hqi);
        if (!_hqp || _hqp.isSpectator() || String(_hqp.level.dimension) !== "minecraft:overworld") continue;
        if (Math.hypot(Number(_hqp.x) - _cx, Number(_hqp.z) - _cz) <= _hqKeepRadius) {
          _playersAtHq++;
        }
      }
    }
    if (_playersAtHq >= 1) {
      _sb_p.putInt("sb_power_raid_day", _sb_dayNum);
      if (Math.random() < 0.14) {
        _sb_p.putBoolean("sb_power_raid_active", true);
        let _dirs = _sb_getNightAttackDirs(_sb_p, _sb_dayNum, _sb_srv, false);
        let _raidType = (_sb_dayNum >= 4) ? "undead_revamp2:thehunter" : "minecraft:zombie";
        let _raidCount = Math.min(4, Math.max(1, Math.round(2 * _sb_getPlayerMobScale(_sb_srv, _sb_p).capMult)));
        let _spawnedR = 0;
        for (let _ri = 0; _ri < _raidCount; _ri++) {
          let _rp = _sb_pickDirectionalCoord(_cx, _cz, Math.max(_wallR + 14, 34), Math.max(_wallR + 24, 46), _dirs);
          let _ry = _sb_findSurfaceY(_sb_lvl, _rp.x, _rp.z) + 1;
          if (_ry >= (_cy - 4) && _sb_spawnTriMob(_sb_lvl, _raidType, _rp.x, _ry, _rp.z, ["sb_power_saboteur", "sb_airborne_sapper", "sb_tri_mob"], _cx, _cy, _cz, null)) {
            _spawnedR++;
          }
        }
        if (_spawnedR > 0) {
          _sb_emitAlert(_sb_srv, _sb_p, "warn", "§e§l[雷達高空預警] §f留守基地玩家觸發防空警報！偵測到 §c" + _spawnedR + " 名敵方傘兵滲透工兵§f空降於外圍防線（" + _sb_p.getInt("sb_power_x") + ", " + _sb_p.getInt("sb_power_z") + "）！");
        }
      }
    } else {
      _sb_p.putBoolean("sb_power_raid_active", false);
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
    // Floating Stellar Accelerator Crown above core (keeps (0, 0..40, 0) beacon beam 100% clear)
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

function _sb_buildStarterCampT0(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  let _r0 = 26;
  // Clear tall grass & vegetation FIRST (top-down, flag 50) BEFORE replacing floor blocks so 0 stray seeds ever drop
  for (let _sb_dx = -_r0; _sb_dx <= _r0; _sb_dx++) {
    for (let _sb_dz = -_r0; _sb_dz <= _r0; _sb_dz++) {
      let _sb_wx = _sb_cx + _sb_dx;
      let _sb_wz = _sb_cz + _sb_dz;
      _sb_clearColumnAir(_sb_lvl, _sb_wx, _sb_wz, _sb_cy, _sb_cy + 28);
      let _isEdge = (Math.abs(_sb_dx) === _r0 || Math.abs(_sb_dz) === _r0);
      _sb_fillFoundationSkirt(_sb_lvl, _sb_wx, _sb_cy, _sb_wz, _isEdge);
      let _isHighway = (Math.abs(_sb_dx) <= 1 || Math.abs(_sb_dz) <= 1);
      let _isCurb = (Math.abs(_sb_dx) === 2 || Math.abs(_sb_dz) === 2);
      let _isDrain = ((Math.abs(_sb_dx) === 3 && Math.abs(_sb_dz) > 3 && Math.abs(_sb_dz) % 4 === 0) || (Math.abs(_sb_dz) === 3 && Math.abs(_sb_dx) > 3 && Math.abs(_sb_dx) % 4 === 0));
      if (Math.abs(_sb_dx) <= 1 && Math.abs(_sb_dz) <= 1) {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set("minecraft:iron_block");
      } else if (_isEdge || (!_isHighway && _isCurb)) {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set("minecraft:polished_deepslate");
      } else if (_isHighway) {
        _sb_lvl.getBlock(_sb_wx, _sb_cy - 1, _sb_wz).set("minecraft:gray_concrete");
      } else if (_isDrain) {
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy - 1, _sb_wz, "minecraft:waxed_copper_grate", "minecraft:polished_deepslate");
      } else {
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy - 1, _sb_wz, "minecraft:polished_tuff", "minecraft:light_gray_concrete");
      }
    }
  }

  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r0, _r0 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r0, "minecraft:polished_deepslate");
  // Grounded SE diagonal apron (+25..+29, +25..+29) linking T0 camp seamlessly to base_se road anchor (+29, +29)
  for (let _sd = 0; _sd <= 4; _sd++) {
    for (let _sp = -2; _sp <= 2; _sp++) {
      let _ax = _sb_cx + 25 + _sd + (_sp > 0 ? 0 : _sp);
      let _az = _sb_cz + 25 + _sd + (_sp < 0 ? 0 : -_sp);
      _sb_fillFoundationSkirt(_sb_lvl, _ax, _sb_cy, _az, Math.abs(_sp) === 2);
      _sb_safeSetBlock(_sb_lvl, _ax, _sb_cy - 1, _az, (Math.abs(_sp) === 2) ? "minecraft:polished_deepslate" : "minecraft:gray_concrete", "minecraft:polished_deepslate");
      _sb_clearColumnAir(_sb_lvl, _ax, _az, _sb_cy, _sb_cy + 8);
    }
  }
  _sb_upgradeCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 0);

  // Perimeter corner floodlights at open T0 pad corners (SE leaves (+26,+26) open for base_se diagonal apron)
  let _sb_t0Markers = [[-_r0, -_r0], [-_r0, _r0], [_r0, -_r0], [_r0, _r0 - 3], [_r0 - 3, _r0]];
  for (let _tm = 0; _tm < _sb_t0Markers.length; _tm++) {
    let _mx = _sb_cx + _sb_t0Markers[_tm][0];
    let _mz = _sb_cz + _sb_t0Markers[_tm][1];
    _sb_safeSetBlock(_sb_lvl, _mx, _sb_cy, _mz, "oritech:metal_beam_block", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _mx, _sb_cy + 1, _mz, "minecraft:sea_lantern", "minecraft:sea_lantern");
  }

  // Symmetrical steel-beam courtyard street lamps (clear of avenues, Base Vault, MFFS & Tempad)
  let _sb_streetLamps = [
    [_sb_cx - 4, _sb_cz - 19], [_sb_cx + 4, _sb_cz - 19],
    [_sb_cx - 4, _sb_cz + 20], [_sb_cx + 3, _sb_cz + 20],
    [_sb_cx + 19, _sb_cz - 4], [_sb_cx - 19, _sb_cz - 4]
  ];
  for (let _sl = 0; _sl < _sb_streetLamps.length; _sl++) {
    let _slx = _sb_streetLamps[_sl][0];
    let _slz = _sb_streetLamps[_sl][1];
    _sb_safeSetBlock(_sb_lvl, _slx, _sb_cy, _slz, "oritech:metal_beam_block", "minecraft:iron_bars");
    _sb_safeSetBlock(_sb_lvl, _slx, _sb_cy + 1, _slz, "oritech:metal_beam_block", "minecraft:iron_bars");
    _sb_safeSetBlock(_sb_lvl, _slx, _sb_cy + 2, _slz, "minecraft:sea_lantern", "minecraft:sea_lantern");
  }
  let _sb_fobAccents = [
    [_sb_cx + 22, _sb_cz - 5, "superbwarfare:sandbag", "minecraft:polished_deepslate"],
    [_sb_cx + 23, _sb_cz - 5, "superbwarfare:sandbag", "minecraft:polished_deepslate"],
    [_sb_cx + 23, _sb_cz - 4, "superbwarfare:ammo_box", "minecraft:barrel"],
    [_sb_cx - 22, _sb_cz - 5, "fcp:hesco_sand", "minecraft:polished_deepslate"],
    [_sb_cx - 23, _sb_cz - 5, "fcp:hesco_sand", "minecraft:polished_deepslate"],
    [_sb_cx + 22, _sb_cz + 5, "superbwarfare:ammo_box", "minecraft:barrel"],
    [_sb_cx + 23, _sb_cz + 5, "superbwarfare:sandbag", "minecraft:polished_deepslate"]
  ];
  for (let _fa = 0; _fa < _sb_fobAccents.length; _fa++) {
    _sb_safeSetBlock(_sb_lvl, _sb_fobAccents[_fa][0], _sb_cy, _sb_fobAccents[_fa][1], _sb_fobAccents[_fa][2], _sb_fobAccents[_fa][3]);
  }

  // Starter utility stations (aligned inside future Lv2 NW Command HQ 1F -21..-8, -21..-10)
  _sb_lvl.getBlock(_sb_cx - 19, _sb_cy, _sb_cz - 19).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 18, _sb_cy, _sb_cz - 19).set("minecraft:furnace", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 17, _sb_cy, _sb_cz - 19).set("minecraft:furnace", { facing: "south" });
  _sb_registerBaseFurnaceCoord(_sb_p, _sb_cx - 18, _sb_cy, _sb_cz - 19);
  _sb_registerBaseFurnaceCoord(_sb_p, _sb_cx - 17, _sb_cy, _sb_cz - 19);
  _sb_lvl.getBlock(_sb_cx - 19, _sb_cy, _sb_cz - 12).set("minecraft:chest", { facing: "north" });
  _sb_lvl.getBlock(_sb_cx - 18, _sb_cy, _sb_cz - 12).set("minecraft:chest", { facing: "north" });

  // Spacious SW Barracks camo-canopy 4-bed shelter (-23..-12, +17..+24)
  for (let _bx = -23; _bx <= -12; _bx++) {
    for (let _bz = 17; _bz <= 24; _bz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _bx, _sb_cy + 3, _sb_cz + _bz, ((Math.abs(_bx + _bz)) % 2 === 0) ? "fcp:camo_net" : "oritech:iron_plating_block", "minecraft:deepslate_tile_slab");
    }
  }
  let _sb_camoPosts = [[-23, 17], [-12, 17], [-23, 24], [-12, 24]];
  for (let _cp = 0; _cp < _sb_camoPosts.length; _cp++) {
    for (let _py = 0; _py <= 2; _py++) {
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _sb_camoPosts[_cp][0], _sb_cy + _py, _sb_cz + _sb_camoPosts[_cp][1], "oritech:metal_beam_block", "minecraft:iron_bars");
    }
  }
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 17, _sb_cy + 2, _sb_cz + 20, "minecraft:sea_lantern", "minecraft:sea_lantern");
  let _sb_bedIds = ["minecraft:red_bed", "minecraft:blue_bed", "minecraft:green_bed", "minecraft:yellow_bed"];
  let _sb_bedDxList = [-21, -19, -15, -13];
  for (let _bi = 0; _bi < _sb_bedIds.length; _bi++) {
    let _bwx = _sb_cx + _sb_bedDxList[_bi];
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 22).set(_sb_bedIds[_bi], { facing: "south", part: "foot" });
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 23).set(_sb_bedIds[_bi], { facing: "south", part: "head" });
  }

  _sb_buildBaseVault(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz);
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 32);
}

function _sb_buildFortressTier1Walls(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz) {
  let _r0 = 26;
  let _poly1 = _sb_getBasePolyProfile(_sb_p, _r0);
  let _ext1 = _poly1.maxExtent;
  // Pave & clear outward salient wing yards beyond ±r0
  for (let _sdx = -_ext1; _sdx <= _ext1; _sdx++) {
    for (let _sdz = -_ext1; _sdz <= _ext1; _sdz++) {
      if (Math.max(Math.abs(_sdx), Math.abs(_sdz)) <= _r0) continue;
      if (!_sb_isInsideBasePoly(_sdx, _sdz, _poly1)) continue;
      let _swx = _sb_cx + _sdx;
      let _swz = _sb_cz + _sdz;
      _sb_clearColumnAir(_sb_lvl, _swx, _swz, _sb_cy, _sb_cy + 16);
      _sb_fillFoundationSkirt(_sb_lvl, _swx, _sb_cy, _swz, _sb_isOnBasePolyWall(_sdx, _sdz, _poly1));
      _sb_safeSetBlock(_sb_lvl, _swx, _sb_cy - 1, _swz, _sb_isOnBasePolyWall(_sdx, _sdz, _poly1) ? "minecraft:polished_deepslate" : "minecraft:polished_tuff", "minecraft:polished_deepslate");
    }
  }
  // Irregular polygonal perimeter walls (Hesco + Iron Plating + Vertical Steel Girder Buttresses) & protruding gatehouses
  for (let _sb_dx = -_ext1; _sb_dx <= _ext1; _sb_dx++) {
    for (let _sb_dz = -_ext1; _sb_dz <= _ext1; _sb_dz++) {
      if (!_sb_isOnBasePolyWall(_sb_dx, _sb_dz, _poly1)) continue;
      let _sb_wx = _sb_cx + _sb_dx;
      let _sb_wz = _sb_cz + _sb_dz;
      let _sb_isGate = (Math.abs(_sb_dx) <= 2 && Math.abs(_sb_dz) === _r0) || (Math.abs(_sb_dz) <= 2 && Math.abs(_sb_dx) === _r0);
      if (_sb_isGate) {
        let _sb_gFace = (_sb_dz === -_r0) ? "north" : ((_sb_dz === _r0) ? "south" : ((_sb_dx === -_r0) ? "west" : "east"));
        _sb_lvl.getBlock(_sb_wx, _sb_cy, _sb_wz).set("minecraft:iron_door", { facing: _sb_gFace, half: "lower", hinge: "left", open: "false" });
        _sb_lvl.getBlock(_sb_wx, _sb_cy + 1, _sb_wz).set("minecraft:iron_door", { facing: _sb_gFace, half: "upper", hinge: "left", open: "false" });
        let _isHazardStripe = (Math.abs(_sb_dx + _sb_dz) % 2 === 0);
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 2, _sb_wz, _isHazardStripe ? "minecraft:yellow_concrete" : "oritech:carbon_plating_block", "minecraft:yellow_concrete");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 3, _sb_wz, "oritech:iron_plating_slab", "minecraft:deepslate_brick_slab");
      } else {
        let _isRib = (Math.abs(_sb_dx) % 6 === 0 || Math.abs(_sb_dz) % 6 === 0);
        _sb_lvl.getBlock(_sb_wx, _sb_cy, _sb_wz).set("minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 1, _sb_wz, _isRib ? "oritech:metal_girder_block" : "fcp:hesco_sand", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 2, _sb_wz, _isRib ? "superbwarfare:steel_block" : "oritech:iron_plating_block", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_wx, _sb_cy + 3, _sb_wz, ((Math.abs(_sb_dx) + Math.abs(_sb_dz)) % 2 === 0) ? "superbwarfare:sandbag" : "oritech:iron_plating_slab", "minecraft:deepslate_brick_slab");
      }
    }
  }

  // Protruding gatehouse cheek piers & arch beacons
  let _sb_gateArchPosts = [
    [_sb_cx - 3, _sb_cz - _r0], [_sb_cx + 3, _sb_cz - _r0],
    [_sb_cx - 3, _sb_cz + _r0], [_sb_cx + 3, _sb_cz + _r0],
    [_sb_cx - _r0, _sb_cz - 3], [_sb_cx - _r0, _sb_cz + 3],
    [_sb_cx + _r0, _sb_cz - 3], [_sb_cx + _r0, _sb_cz + 3]
  ];
  for (let _gp = 0; _gp < _sb_gateArchPosts.length; _gp++) {
    _sb_safeSetBlock(_sb_lvl, _sb_gateArchPosts[_gp][0], _sb_cy + 3, _sb_gateArchPosts[_gp][1], "superbwarfare:steel_block", "minecraft:polished_deepslate");
  }
  let _sb_gateLamps = [
    [_sb_cx, _sb_cy + 3, _sb_cz - (_r0 + 1)], [_sb_cx, _sb_cy + 3, _sb_cz + (_r0 + 1)],
    [_sb_cx - (_r0 + 1), _sb_cy + 3, _sb_cz], [_sb_cx + (_r0 + 1), _sb_cy + 3, _sb_cz]
  ];
  for (let _gl = 0; _gl < _sb_gateLamps.length; _gl++) {
    _sb_lvl.getBlock(_sb_gateLamps[_gl][0], _sb_gateLamps[_gl][1], _sb_gateLamps[_gl][2]).set("minecraft:sea_lantern");
  }

  // 4 corner 5x5 watchtower platforms anchored directly onto polygon chamfer vertices
  let _sb_anc1 = _sb_getBasePolyCornerAnchors(_poly1);
  for (let _sb_c = 0; _sb_c < _sb_anc1.length; _sb_c++) {
    let _ancX = _sb_anc1[_sb_c][0];
    let _ancZ = _sb_anc1[_sb_c][1];
    let _sb_sx = _ancX < 0 ? -1 : 1;
    let _sb_sz = _ancZ < 0 ? -1 : 1;
    for (let _sb_ox = 0; _sb_ox <= 4; _sb_ox++) {
      for (let _sb_oz = 0; _sb_oz <= 4; _sb_oz++) {
        let _isInnRim = (_sb_ox === 4 || _sb_oz === 4);
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _ancX - _sb_sx * _sb_ox, _sb_cy + 2, _sb_cz + _ancZ - _sb_sz * _sb_oz, "oritech:iron_plating_block", "minecraft:polished_deepslate");
        if (_isInnRim) {
          _sb_lvl.getBlock(_sb_cx + _ancX - _sb_sx * _sb_ox, _sb_cy + 3, _sb_cz + _ancZ - _sb_sz * _sb_oz).set("minecraft:iron_bars");
        }
      }
    }
    let _sb_lx = _sb_cx + _ancX;
    let _sb_lz = _sb_cz + _ancZ;
    _sb_safeSetBlock(_sb_lvl, _sb_lx, _sb_cy + 3, _sb_lz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_lx, _sb_cy + 4, _sb_lz).set("minecraft:sea_lantern");
  }

  let _sb_wallTorches = [
    [_sb_cx - 3, _sb_cy + 4, _sb_cz - _r0], [_sb_cx + 3, _sb_cy + 4, _sb_cz - _r0],
    [_sb_cx - 3, _sb_cy + 4, _sb_cz + _r0], [_sb_cx + 3, _sb_cy + 4, _sb_cz + _r0],
    [_sb_cx - _r0, _sb_cy + 4, _sb_cz - 3], [_sb_cx - _r0, _sb_cy + 4, _sb_cz + 3],
    [_sb_cx + _r0, _sb_cy + 4, _sb_cz - 3], [_sb_cx + _r0, _sb_cy + 4, _sb_cz + 3]
  ];
  for (let _sb_t = 0; _sb_t < _sb_wallTorches.length; _sb_t++) {
    let _sb_tp = _sb_wallTorches[_sb_t];
    _sb_lvl.getBlock(_sb_tp[0], _sb_tp[1], _sb_tp[2]).set("minecraft:sea_lantern");
  }

  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r0, 2, "minecraft:polished_basalt", _sb_p);
  _sb_upgradeBasePerimeterArch(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz, 1, _r0, 1);
  _sb_assembleHqCompound(_sb_srv, _sb_lvl, _sb_p, 1);
  _sb_upgradeCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 1);
  _sb_resetAllGateHp(_sb_srv, _sb_lvl, _sb_p);
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 48);
}

function _sb_buildFortressLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  let _sb_corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  let _sb_firstPos = "";
  for (let _sb_c = 0; _sb_c < _sb_corners.length; _sb_c++) {
    let _sb_sx = _sb_corners[_sb_c][0];
    let _sb_sz = _sb_corners[_sb_c][1];
    let _sb_colX = _sb_cx + _sb_sx * 24;
    let _sb_ladX = _sb_cx + _sb_sx * 23;
    let _sb_ladZ = _sb_cz + _sb_sz * 25;
    let _sb_facing = (_sb_sx === 1) ? "west" : "east";
    for (let _sb_dy = 0; _sb_dy <= 2; _sb_dy++) {
      _sb_lvl.getBlock(_sb_colX, _sb_cy + _sb_dy, _sb_ladZ).set("minecraft:polished_basalt");
      _sb_lvl.getBlock(_sb_ladX, _sb_cy + _sb_dy, _sb_ladZ).set("minecraft:ladder", { facing: _sb_facing });
    }
    if (_sb_c === 0) {
      _sb_firstPos = _sb_ladX + " " + _sb_cy + " " + _sb_ladZ;
    }
  }
  console.info("[StarfallBastion] Watchtower ladders built (sample=" + _sb_firstPos + ")");
}

function _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_wallR, _sb_topDy, _sb_pillarBlk, _sb_p) {
  let _poly = _sb_getBasePolyProfile(_sb_p, _sb_wallR);
  let _anchors = _sb_getBasePolyCornerAnchors(_poly);
  for (let _c = 0; _c < _anchors.length; _c++) {
    let _anc = _anchors[_c];
    let _sx = _anc[0] < 0 ? -1 : 1;
    let _sz = _anc[1] < 0 ? -1 : 1;
    let _colX = _sb_cx + _anc[0] - _sx * 2;
    let _ladX = _sb_cx + _anc[0] - _sx * 3;
    let _ladZ = _sb_cz + _anc[1] - _sz * 1;
    let _facing = (_sx === 1) ? "west" : "east";
    _sb_fillFoundationSkirt(_sb_lvl, _ladX, _sb_cy, _ladZ, false);
    if (_sb_isReplaceable(String(_sb_lvl.getBlock(_ladX, _sb_cy - 1, _ladZ).id))) {
      _sb_lvl.getBlock(_ladX, _sb_cy - 1, _ladZ).set("minecraft:polished_basalt");
    }
    for (let _dy = 0; _dy <= _sb_topDy + 1; _dy++) {
      _sb_lvl.getBlock(_ladX, _sb_cy + _dy, _ladZ).set("minecraft:air");
    }
    for (let _dy2 = 0; _dy2 <= _sb_topDy; _dy2++) {
      _sb_lvl.getBlock(_colX, _sb_cy + _dy2, _ladZ).set(_sb_pillarBlk);
      _sb_lvl.getBlock(_ladX, _sb_cy + _dy2, _ladZ).set("minecraft:ladder", { facing: _facing });
    }
  }
}

function _sb_getWallRadius(_sb_wlv) {
  return { 0: 26, 1: 26, 2: 26, 3: 36, 4: 48, 5: 60 }[_sb_wlv] || 26;
}

function _sb_getBasePolyProfile(_sb_p, _sb_wallR) {
  let _r = Math.max(26, Number(_sb_wallR || 26));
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
  let _sal = (_r <= 26) ? 3 : 4;
  // Seed-deterministic quadrant bevels & outward bastion salients (all interior buildings & ±r gates stay flush; maxExtent <= 64)
  let _quadDefs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  let _quads = [];
  for (let _qi = 0; _qi < 4; _qi++) {
    let _h = Math.abs((_seed * (31 + _qi * 17)) ^ (_r * 131 + _qi * 977)) & 0x7fffffff;
    let _sx = _quadDefs[_qi][0];
    let _sz = _quadDefs[_qi][1];
    let _mode = _h % 3;
    let _cut;
    if (_r <= 26) {
      if (_qi === 2) {
        // Preserve SW barracks (-23..-12, +17..+24) cleanly
        _mode = 0;
        _cut = 2;
      } else if (_qi === 3) {
        _cut = 6 + (_h % 3);
      } else {
        _cut = 5 + ((_h >> 3) % 3);
      }
    } else if (_r <= 36) {
      _cut = 7 + (_h % 5);
    } else if (_r <= 48) {
      _cut = 9 + (_h % 6);
    } else {
      _cut = 11 + (_h % 7);
    }
    let _cut2 = _cut + 1;
    // Pick asymmetric outward salient flanks on safe bands clear of gates (|off|<=8) & SE hangar
    let _flankX = ((_h >> 5) & 1) === 1;
    let _flankZ = ((_h >> 6) & 1) === 1;
    if (_qi === 0 && !_flankX && !_flankZ) _flankX = true;
    if (_qi === 3 && _r >= 48) _flankX = false; // SE horizontal face hosts Lv4/5 Hangar door
    _quads.push({ sx: _sx, sz: _sz, mode: _mode, cut: _cut, cut2: _cut2, flankX: _flankX, flankZ: _flankZ });
  }
  return { r: _r, sal: _sal, maxExtent: _r + _sal, quads: _quads };
}

function _sb_isInsideBasePoly(_dx, _dz, _poly) {
  let _r = _poly.r;
  let _sal = _poly.sal;
  let _ax = Math.abs(_dx);
  let _az = Math.abs(_dz);
  if (_ax > _r + _sal || _az > _r + _sal) return false;
  let _qi = (_dx >= 0 ? 1 : 0) + (_dz >= 0 ? 2 : 0);
  let _q = _poly.quads[_qi];

  // Effective outer X/Z limits with trapezoidal salient wings along safe flank bands
  let _limZ = _r;
  let _limX = _r;
  let _inCardinalGateBand = (_ax <= 8 || _az <= 8);
  let _inHangarBand = (_r >= 48 && _dz > 0 && _dx >= 7 && _dx <= 22);

  if (_q.flankX && !_inHangarBand && _ax >= 9 && _ax <= (_r - _q.cut - 3)) {
    let _taper = (_ax === 9 || _ax === (_r - _q.cut - 3)) ? Math.max(1, _sal - 1) : _sal;
    _limZ = _r + _taper;
  }
  if (_q.flankZ && _az >= 9 && _az <= (_r - _q.cut - 3)) {
    let _taperZ = (_az === 9 || _az === (_r - _q.cut - 3)) ? Math.max(1, _sal - 1) : _sal;
    _limX = _r + _taperZ;
  }
  if (_ax > _limX || _az > _limZ) return false;
  if (_inCardinalGateBand || _inHangarBand) return true;

  if (_q.mode === 1) {
    return (2 * _ax + _az) <= (3 * _r - _q.cut2);
  }
  if (_q.mode === 2) {
    return (_ax + 2 * _az) <= (3 * _r - _q.cut2);
  }
  return (_ax + _az) <= (2 * _r - _q.cut);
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
  let _defs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  let _out = [];
  for (let _i = 0; _i < _defs.length; _i++) {
    let _sx = _defs[_i][0];
    let _sz = _defs[_i][1];
    let _best = _poly.r;
    for (let _d = _poly.r; _d >= Math.floor(_poly.r * 0.5); _d--) {
      if (_sb_isInsideBasePoly(_sx * _d, _sz * _d, _poly)) {
        _best = _d;
        break;
      }
    }
    _out.push([_sx * _best, _sz * _best]);
  }
  return _out;
}

function _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_dzWall, _sb_wallId) {
  // M2: Retire oritech:hangar_door in favor of Create B2 Blast Door mechanism portal & steel frame
  try {
    let _wz = _sb_cz + _sb_dzWall;
    let _lintelId = _sb_wallId || "securitycraft:reinforced_deepslate_bricks";
    for (let _dx = 11; _dx <= 17; _dx++) {
      let _wx = _sb_cx + _dx;
      for (let _dy = 0; _dy <= 4; _dy++) {
        _sb_lvl.getBlock(_wx, _sb_cy + _dy, _wz).set("minecraft:air");
      }
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, true);
      _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy - 1, _wz, "superbwarfare:steel_block", "minecraft:polished_blackstone_bricks");
      _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 5, _wz, _lintelId, "minecraft:polished_blackstone_bricks");
      _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 6, _wz, "minecraft:polished_blackstone_bricks", "minecraft:polished_deepslate");
    }
    try {
      let _Mech = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
      if (_Mech) {
        let _portalId = "hq_blast_portal_" + _sb_dzWall;
        _Mech.disassembleRegionById(_sb_lvl, _portalId);
        _Mech.registerMechanismBox(_sb_lvl, _portalId, _Mech.KIND_B2_BLAST_DOOR,
          _sb_cx + 11, _sb_cy, _wz, _sb_cx + 17, _sb_cy + 4, _wz);
        _Mech.registerProximitySensor(_sb_lvl, _portalId, _Mech.KIND_B2_BLAST_DOOR,
          _sb_cx + 14.5, _sb_cy + 1.0, _wz + 0.5, 9.0, 20);
      }
    } catch (_eMechHd) {}
    _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 14, _sb_cy + 5, _wz - 1, "north", ["§6[7×4 B2 機械防爆門]", "§f重型裝甲車輛進出閘口", "§e動力感知自動升降", ""]);
    _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 14, _sb_cy + 5, _wz + 1, "south", ["§6[7×4 B2 機械防爆門]", "§f重型裝甲車輛進出閘口", "§e動力感知自動升降", ""]);
  } catch (_eHd) {
    console.warn("[StarfallBastion] B2 Blast portal placement warning: " + _eHd);
  }
}

function _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_oldR, _sb_p) {
  let _oldPoly = _sb_getBasePolyProfile(_sb_p, _sb_oldR);
  let _extO = _oldPoly.maxExtent + 2;
  let _isProtectedInterior = function (_dx, _dz) {
    if (typeof _sb_isInnerOrePad === "function" && _sb_isInnerOrePad(_dx, _dz)) return true;
    if (_sb_p && typeof _sb_isProtectedMinerRigCoord === "function" && _sb_isProtectedMinerRigCoord(_sb_p, _sb_cx + _dx, _sb_cz + _dz)) return true;
    // SW Barracks Lodge (-23..-12, +17..+24)
    if (_dx >= -23 && _dx <= -12 && _dz >= 17 && _dz <= 24) return true;
    // NW Command HQ + Observation Balcony (-21..-6, -21..-10)
    if (_dx >= -21 && _dx <= -6 && _dz >= -21 && _dz <= -10) return true;
    // NE Power Plant / Substation (+11..+17, -25..-19)
    if (_dx >= 11 && _dx <= 17 && _dz >= -25 && _dz <= -19) return true;
    // Tech Trader Booth (+14..+18, -9..-5)
    if (_dx >= 14 && _dx <= 18 && _dz >= -9 && _dz <= -5) return true;
    // NE Heavy Arms Hall (+27..+35, -18..-10)
    if (_dx >= 27 && _dx <= 35 && _dz >= -18 && _dz <= -10) return true;
    // SE Helipad + ATC Radar (+8..+21, +29..+41)
    if (_dx >= 8 && _dx <= 21 && _dz >= 29 && _dz <= 41) return true;
    // SE Vehicle Dealer Booth (+22..+30, +32..+38)
    if (_dx >= 22 && _dx <= 30 && _dz >= 32 && _dz <= 38) return true;
    // NW Grand Fusion Reactor Hall (-45..-33, -21..-11)
    if (_dx >= -45 && _dx <= -33 && _dz >= -21 && _dz <= -11) return true;
    // SW Orbital Launch Pad (-44..-34, +11..+21)
    if (_dx >= -44 && _dx <= -34 && _dz >= 11 && _dz <= 21) return true;
    return false;
  };
  let _curbBlk = (_sb_oldR >= 36) ? "minecraft:polished_blackstone_bricks" : "oritech:machine_plating_block";
  let _yardBlk = (_sb_oldR >= 36) ? "minecraft:gray_concrete" : "minecraft:deepslate_tiles";
  let _clearedMap = {};
  let _clearAndPaveCol = function (_dx, _dz, _topY) {
    let _k = _dx + "," + _dz;
    if (_clearedMap[_k]) return;
    _clearedMap[_k] = true;
    if (_isProtectedInterior(_dx, _dz)) return;
    let _wx = _sb_cx + _dx;
    let _wz = _sb_cz + _dz;
    for (let _wy = 0; _wy <= _topY; _wy++) {
      let _b = _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz);
      if (String(_b.id) !== "minecraft:air") _b.set("minecraft:air");
    }
    let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
    let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
    let _floorBlk = _isHighway ? "minecraft:gray_concrete" : (_isCurb ? _curbBlk : _yardBlk);
    _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy - 1, _wz, _floorBlk, "minecraft:gray_concrete");
  };

  // 1. Demolish entire old polygon wall, salient wings, spikes/barbed wire & old gate beacons
  for (let _dx = -_extO; _dx <= _extO; _dx++) {
    for (let _dz = -_extO; _dz <= _extO; _dz++) {
      let _r = Math.max(Math.abs(_dx), Math.abs(_dz));
      if (_sb_isOnBasePolyWall(_dx, _dz, _oldPoly)) {
        _clearAndPaveCol(_dx, _dz, 12);
        continue;
      }
      let _onSpike = _sb_isOnBasePolySpikeRing(_dx, _dz, _oldPoly);
      let _nearOld = (_r === _sb_oldR + 2 || _r === _sb_oldR + 1 || _r === _sb_oldR - 1);
      if (_onSpike || _nearOld) {
        let _blk = _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy, _sb_cz + _dz);
        let _bid = String(_blk.id);
        if (_bid === "spikyspikes:iron_spike" || _bid === "superbwarfare:barbed_wire") {
          _blk.set("minecraft:air");
        }
      }
    }
  }
  let _oldLamps = [
    [0, -(_sb_oldR + 1)], [0, _sb_oldR + 1],
    [-(_sb_oldR + 1), 0], [_sb_oldR + 1, 0]
  ];
  for (let _li = 0; _li < _oldLamps.length; _li++) {
    let _lx = _sb_cx + _oldLamps[_li][0];
    let _lz = _sb_cz + _oldLamps[_li][1];
    for (let _ly = 0; _ly <= 5; _ly++) {
      let _lb = _sb_lvl.getBlock(_lx, _sb_cy + _ly, _lz);
      if (String(_lb.id) !== "minecraft:air") _lb.set("minecraft:air");
    }
  }

  // 2. Demolish all 4 old corner bastions (9x10x9), 5x5 watchtower platforms & ladders
  let _oldAnc = _sb_getBasePolyCornerAnchors(_oldPoly);
  for (let _ci = 0; _ci < _oldAnc.length; _ci++) {
    let _ax = _oldAnc[_ci][0];
    let _az = _oldAnc[_ci][1];
    for (let _bx = _ax - 4; _bx <= _ax + 4; _bx++) {
      for (let _bz = _az - 4; _bz <= _az + 4; _bz++) {
        _clearAndPaveCol(_bx, _bz, 12);
      }
    }
  }

  // 3. Demolish all 4 old cardinal gatehouses (11x11x7) & cheek piers
  let _cardSign = [-1, 1];
  for (let _csi = 0; _csi < _cardSign.length; _csi++) {
    let _sgn = _cardSign[_csi];
    for (let _off = -6; _off <= 6; _off++) {
      for (let _dep = -4; _dep <= 4; _dep++) {
        _clearAndPaveCol(_off, _sgn * _sb_oldR + _dep, 12);
        _clearAndPaveCol(_sgn * _sb_oldR + _dep, _off, 12);
      }
    }
  }

  // 4. Demolish both old interior battlement staircases
  let _oldRun = (_sb_oldR <= 26) ? 6 : ((_sb_oldR <= 36) ? 7 : 8);
  for (let _sxS = -10; _sxS <= -7; _sxS++) {
    for (let _szS = _sb_oldR - _oldRun; _szS <= _sb_oldR; _szS++) {
      _clearAndPaveCol(_sxS, _szS, 10);
    }
  }
  for (let _sxE = _sb_oldR - _oldRun; _sxE <= _sb_oldR; _sxE++) {
    for (let _szE = -11; _szE <= -8; _szE++) {
      _clearAndPaveCol(_sxE, _szE, 10);
    }
  }

  // 5. Demolish old Lv4 SE Hangar Door & Gantry when expanding to Lv5 (oldR === 48)
  if (_sb_oldR === 48) {
    for (let _hx = 10; _hx <= 18; _hx++) {
      for (let _hz = 47; _hz <= 49; _hz++) {
        _clearAndPaveCol(_hx, _hz, 8);
      }
    }
  }

  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_oldR + 8);
}

function _sb_setHangarDoor5WideOpen(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_dzWall, _sb_openBool) {
  // Retired oritech:hangar_door toggling; Create B2 blast portal is controlled via StarfallCreateMechanismController
  return false;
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
  let _AABB = typeof _sb_cls === "function" ? _sb_cls("net.minecraft.world.phys.AABB") : _sb_cls("net.minecraft.world.phys.AABB");
  let _HP = null;
  try {
    _HP = typeof _sb_cls === "function" ? _sb_cls("com.starfall.bridge.StarfallServerHotpaths") : _sb_cls("com.starfall.bridge.StarfallServerHotpaths");
  } catch (_eHpGate) {}

  let _hasFriendlyNearGate = function (_gxCenter, _gzCenter, _yTol, _threshSq, _boxPad) {
    if (_HP) {
      try {
        return Boolean(_HP.hasFriendlyNearGate(_sb_overworld, _gxCenter, _sb_cy, _gzCenter, _yTol, _threshSq, _boxPad));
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
        if (Math.abs(Number(_pl.y) - _sb_cy) > _effYTol) continue;
        let _effThreshSq = _riding
          ? Math.max(_threshSq, _threshSq >= 60.0 ? (13.5 * 13.5) : (_threshSq >= 45.0 ? (11.5 * 11.5) : (_threshSq >= 30.0 ? (11.0 * 11.0) : (9.5 * 9.5))))
          : _threshSq;
        let _dx = Number(_pl.x) - _gxCenter;
        let _dz = Number(_pl.z) - _gzCenter;
        if ((_dx * _dx + _dz * _dz) <= _effThreshSq) return true;
      }
    }
    try {
      let _box = new _AABB(_gxCenter - _boxPad, _sb_cy - _yTol, _gzCenter - _boxPad, _gxCenter + _boxPad, _sb_cy + _yTol, _gzCenter + _boxPad);
      let _ents = _sb_overworld.getEntitiesWithin(_box);
      for (let _ei = 0; _ei < _ents.size(); _ei++) {
        let _e = _ents.get(_ei);
        if (!_e || !_e.isAlive() || _e.isRemoved()) continue;
        if (_sb_isHostileEnemy(_e)) continue;
        if (!_e.tags || !(_e.tags.contains("sb_base_guard") || _e.tags.contains("sb_hired_guard") || _e.tags.contains("sb_support_mech"))) continue;
        if (Math.abs(Number(_e.y) - _sb_cy) > _yTol) continue;
        let _edx = Number(_e.x) - _gxCenter;
        let _edz = Number(_e.z) - _gzCenter;
        if ((_edx * _edx + _edz * _edz) <= _threshSq) return true;
      }
    } catch (_eGateEnt) {}
    return false;
  };

  let _sb_dirs = [
    { face: "north", axis: "x", dx: 0, dz: -1 },
    { face: "south", axis: "x", dx: 0, dz: 1 },
    { face: "west", axis: "z", dx: -1, dz: 0 },
    { face: "east", axis: "z", dx: 1, dz: 0 }
  ];

  for (let _di = 0; _di < _sb_dirs.length; _di++) {
    let _d = _sb_dirs[_di];
    if (_sb_p.contains("sb_gate_hp_" + _d.face) && _sb_p.getInt("sb_gate_hp_" + _d.face) <= 0) continue;
    let _gx = _sb_cx + _d.dx * _r;
    let _gz = _sb_cz + _d.dz * _r;
    let _key = _r + "_" + _d.face;

    if (_HP) {
      try {
        _HP.cleanOrphanGateBlocks(_sb_overworld, _gx, _sb_cy, _gz, _d.axis === "x");
      } catch (_eCln) {}
    } else {
      for (let _offC = -2; _offC <= 2; _offC++) {
        let _bxC = _gx + (_d.axis === "x" ? _offC : 0);
        let _bzC = _gz + (_d.axis === "z" ? _offC : 0);
        let _botId = String(_sb_overworld.getBlock(_bxC, _sb_cy, _bzC).id);
        let _topId = String(_sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).id);
        if (_botId === "oritech:tech_door" && _topId === "minecraft:air") {
          _sb_overworld.getBlock(_bxC, _sb_cy, _bzC).set("minecraft:air");
        } else if (_topId === "oritech:tech_door_hinge" && _botId === "minecraft:air") {
          _sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).set("minecraft:air");
        } else if (_botId === "minecraft:iron_door" && _topId === "minecraft:air") {
          _sb_overworld.getBlock(_bxC, _sb_cy, _bzC).set("minecraft:air");
        } else if (_topId === "minecraft:iron_door" && _botId === "minecraft:air") {
          _sb_overworld.getBlock(_bxC, _sb_cy + 1, _bzC).set("minecraft:air");
        }
      }
    }

    // Auto-retrofit existing live worlds whose gate jambs (off = +-3) or overhead shutter (dy = 5) are still air
    let _jxCheck = _gx + (_d.axis === "x" ? -3 : 0);
    let _jzCheck = _gz + (_d.axis === "z" ? -3 : 0);
    let _jambMissing = (String(_sb_overworld.getBlock(_jxCheck, _sb_cy, _jzCheck).id) === "minecraft:air")
      || (String(_sb_overworld.getBlock(_gx, _sb_cy + 5, _gz).id) === "minecraft:air");
    let _wasOpen = Boolean(_sb_gateOpenMap[_key]);
    if (_jambMissing) {
      _sb_buildCardinalGatePortal(_sb_srv, _sb_overworld, _sb_p, _sb_cx, _sb_cy, _sb_cz, _r, _d, _sb_glv, false, _wasOpen);
      _sb_syncGateHologram(_sb_srv, _sb_overworld, _sb_p, _d.face);
    }

    if ((_sb_gateManualUntil[_key] || 0) > _sb_nowTick) continue;

    let _threshSq = _wasOpen ? (6.2 * 6.2) : (5.0 * 5.0);
    let _shouldOpen = _hasFriendlyNearGate(_gx + 0.5, _gz + 0.5, 4.5, _threshSq, 12);

    if (_shouldOpen !== _wasOpen) {
      _sb_buildCardinalGatePortal(_sb_srv, _sb_overworld, _sb_p, _sb_cx, _sb_cy, _sb_cz, _r, _d, _sb_glv, false, _shouldOpen);
      let _sndOpen = _shouldOpen ? "minecraft:block.piston.extend" : "minecraft:block.piston.contract";
      _sb_srv.runCommandSilent("playsound " + _sndOpen + " block @a " + _gx + " " + _sb_cy + " " + _gz + " 0.75 " + (_shouldOpen ? "0.95" : "0.75"));
      _sb_gateOpenMap[_key] = _shouldOpen;
    }
  }

  // M2: SE Blast Portal is handled by StarfallCreateMechanismController (KIND_B2_BLAST_DOOR); retired oritech:hangar_door auto-open.
}

function _sb_applyGateTierToAllWalls(_sb_srv, _sb_lvl, _sb_p, _preserveBreached) {
  let _sb_wlv = _sb_p.getInt("sb_wall_lv");
  if (_sb_wlv <= 0) return;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  let _sb_glv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _r = _sb_getWallRadius(_sb_wlv);
  let _wallBlk = (_sb_wlv >= 4)
    ? "securitycraft:reinforced_deepslate_bricks"
    : ((_sb_wlv === 1) ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks");
  let _topDy = (_sb_wlv >= 4) ? 4 : 3;
  let _capBlk = (_sb_wlv >= 4) ? "minecraft:polished_blackstone_bricks" : null;
  let _sb_dirs = [
    { face: "north", axis: "x", dx: 0, dz: -1 },
    { face: "south", axis: "x", dx: 0, dz: 1 },
    { face: "west", axis: "z", dx: -1, dz: 0 },
    { face: "east", axis: "z", dx: 1, dz: 0 }
  ];
  for (let _di = 0; _di < _sb_dirs.length; _di++) {
    let _d = _sb_dirs[_di];
    let _gx = _sb_cx + _d.dx * _r;
    let _gz = _sb_cz + _d.dz * _r;
    let _isBreached = Boolean(_preserveBreached) && _sb_p.contains("sb_gate_hp_" + _d.face) && _sb_p.getInt("sb_gate_hp_" + _d.face) <= 0;
    _sb_buildCardinalGatePortal(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz, _r, _d, _sb_glv, _isBreached, false);
    if (_sb_glv >= 4) {
      for (let _sd = -3; _sd <= 3; _sd++) {
        if (Math.abs(_sd) !== 3) continue;
        let _sx = _gx + (_d.axis === "x" ? _sd : 0) + _d.dx;
        let _sz = _gz + (_d.axis === "z" ? _sd : 0) + _d.dz;
        _sb_fillFoundationSkirt(_sb_lvl, _sx, _sb_cy, _sz, true);
        if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx, _sb_cy - 1, _sz).id))) {
          _sb_lvl.getBlock(_sx, _sb_cy - 1, _sz).set("minecraft:polished_deepslate");
        }
        let _sblk = _sb_lvl.getBlock(_sx, _sb_cy, _sz);
        if (_sb_isReplaceable(String(_sblk.id))) {
          _sblk.set("spikyspikes:iron_spike");
        }
      }
    }
  }
  if (_sb_wlv >= 4) {
    let _dzSync = (_sb_wlv >= 5) ? [48, 60] : [48];
    for (let _hsi = 0; _hsi < _dzSync.length; _hsi++) {
      _sb_setHangarDoor5WideOpen(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _dzSync[_hsi], false);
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
  let _wallBlk = (_sb_wlv >= 5)
    ? "securitycraft:reinforced_polished_blackstone_bricks"
    : ((_sb_wlv >= 3) ? "securitycraft:reinforced_deepslate_bricks" : ((_sb_wlv === 1) ? "minecraft:polished_deepslate" : "minecraft:deepslate_bricks"));
  let _wallTop = (_sb_wlv >= 4) ? 3 : 2;

  // M2: Repair along irregular polygon & stepped-terrace elevation instead of old square floating walls
  for (let _dx = -_extRep; _dx <= _extRep; _dx++) {
    for (let _dz = -_extRep; _dz <= _extRep; _dz++) {
      if (!_sb_isOnBasePolyWall(_dx, _dz, _polyRep)) continue;
      if (_sb_wlv >= 4 && _dz === _r && _dx >= 11 && _dx <= 17) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 3 && Math.abs(_dz) === _r) || (Math.abs(_dz) <= 3 && Math.abs(_dx) === _r);
      if (!_isGate) {
        let _baseY = _sb_queryBaseTerraceY(_sb_p, _wx, _wz, _sb_cy);
        for (let _wy = 0; _wy <= _wallTop; _wy++) {
          let _wblk = _sb_lvl.getBlock(_wx, _baseY + _wy, _wz);
          let _bid = String(_wblk.id);
          if (_bid === "minecraft:air" || _bid === "minecraft:cave_air") {
            _wblk.set(_wallBlk);
            _sb_repaired++;
          }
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
    let _gK = "sb_gate_hp_" + _gDirsRep[_giR];
    if (_sb_p.contains(_gK) && _sb_p.getInt(_gK) < _sb_maxGateHp) {
      _sb_p.putInt(_gK, _sb_maxGateHp);
      _sb_repaired++;
    } else if (!_sb_p.contains(_gK)) {
      _sb_p.putInt(_gK, _sb_maxGateHp);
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

function _sb_upgradeWallsAndDoors(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_targetLv, _sb_gateLv) {
  let _sb_wallId = (_sb_targetLv >= 3) ? "securitycraft:reinforced_deepslate_bricks" : "minecraft:deepslate_bricks";
  let _sb_slabId = "minecraft:deepslate_brick_slab";
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _sb_p = _sb_srv ? _sb_srv.persistentData : null;
  let _r0 = 26;
  let _poly2 = _sb_getBasePolyProfile(_sb_p, _r0);
  let _ext2 = _poly2.maxExtent;
  for (let _sdx = -_ext2; _sdx <= _ext2; _sdx++) {
    for (let _sdz = -_ext2; _sdz <= _ext2; _sdz++) {
      if (Math.max(Math.abs(_sdx), Math.abs(_sdz)) <= _r0) continue;
      if (!_sb_isInsideBasePoly(_sdx, _sdz, _poly2)) continue;
      let _swx = _sb_cx + _sdx;
      let _swz = _sb_cz + _sdz;
      _sb_clearColumnAir(_sb_lvl, _swx, _swz, _sb_cy, _sb_cy + 16);
      _sb_fillFoundationSkirt(_sb_lvl, _swx, _sb_cy, _swz, _sb_isOnBasePolyWall(_sdx, _sdz, _poly2));
      _sb_safeSetBlock(_sb_lvl, _swx, _sb_cy - 1, _swz, _sb_wallId, "minecraft:deepslate_bricks");
    }
  }
  for (let _dx = -_ext2; _dx <= _ext2; _dx++) {
    for (let _dz = -_ext2; _dz <= _ext2; _dz++) {
      if (!_sb_isOnBasePolyWall(_dx, _dz, _poly2)) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 3 && Math.abs(_dz) === _r0) || (Math.abs(_dz) <= 3 && Math.abs(_dx) === _r0);
      if (!_isGate) {
        for (let _wy = 0; _wy <= 2; _wy++) {
          _sb_lvl.getBlock(_wx, _sb_cy + _wy, _wz).set(_sb_wallId);
        }
        let _cren = ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? _sb_wallId : _sb_slabId;
        _sb_lvl.getBlock(_wx, _sb_cy + 3, _wz).set(_cren);
      }
    }
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r0, 3, _sb_wallId, _sb_p);
  _sb_upgradeBasePerimeterArch(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz, Math.max(1, Number(_sb_targetLv || 2)), _r0, _glv);
  _sb_assembleHqCompound(_sb_srv, _sb_lvl, _sb_p, Math.max(2, Number(_sb_targetLv || 2)));
}

function _sb_buildDecoratedRoomsAndSecondFloor(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  // 1. Spacious SW Barracks Lodge (-23..-12, 0..5, +17..+24) — 12x8 steel/armor dormitory
  _sb_clearVolumeAir(_sb_lvl, _sb_cx - 23, _sb_cx - 12, _sb_cz + 17, _sb_cz + 24, _sb_cy, _sb_cy + 6);
  for (let _dx = -23; _dx <= -12; _dx++) {
    for (let _dz = 17; _dz <= 24; _dz++) {
      let _isCorner = (_dx === -23 || _dx === -12) && (_dz === 17 || _dz === 24);
      let _isWall = (_dx === -23 || _dx === -12 || _dz === 17 || _dz === 24);
      for (let _y = 0; _y <= 2; _y++) {
        if (!_isWall) continue;
        if (_dz === 17 && (_dx === -18 || _dx === -17) && (_y === 0 || _y === 1)) continue;
        let _isWin = (_y === 1 && !_isCorner && ((_dz === 17 && (_dx === -21 || _dx === -14)) || (_dz === 24 && _dx >= -20 && _dx <= -15) || ((_dx === -23 || _dx === -12) && (_dz === 20 || _dz === 21))));
        let _blk = _isCorner ? "superbwarfare:steel_block" : (_isWin ? "ae2:quartz_glass" : "oritech:iron_plating_block");
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _dx, _sb_cy + _y, _sb_cz + _dz, _blk, "minecraft:polished_deepslate");
      }
      let _isRoofLamp = ((_dx === -20 || _dx === -15) && _dz === 20);
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _dx, _sb_cy + 3, _sb_cz + _dz, _isRoofLamp ? "oritech:ceiling_light" : (_isWall ? "oritech:carbon_plating_block" : "oritech:iron_plating_block"), "minecraft:polished_deepslate");
      if (_isWall) {
        let _roofFace = (_dz === 17) ? "south" : ((_dz === 24) ? "north" : ((_dx === -23) ? "east" : "west"));
        try {
          _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy + 4, _sb_cz + _dz).set("oritech:iron_plating_stairs", { facing: _roofFace, half: "bottom" });
        } catch (_eRfSt) {
          _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy + 4, _sb_cz + _dz).set("minecraft:deepslate_brick_slab", { type: "bottom" });
        }
      } else {
        _sb_lvl.getBlock(_sb_cx + _dx, _sb_cy - 1, _sb_cz + _dz).set((_dz <= 19) ? "minecraft:gray_concrete" : "oritech:machine_plating_block");
      }
    }
  }
  let _sb_bedIds = ["minecraft:red_bed", "minecraft:blue_bed", "minecraft:green_bed", "minecraft:yellow_bed"];
  let _sb_bedDxList = [-21, -19, -15, -13];
  for (let _bi = 0; _bi < _sb_bedIds.length; _bi++) {
    let _bwx = _sb_cx + _sb_bedDxList[_bi];
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 22).set(_sb_bedIds[_bi], { facing: "south", part: "foot" });
    _sb_lvl.getBlock(_bwx, _sb_cy, _sb_cz + 23).set(_sb_bedIds[_bi], { facing: "south", part: "head" });
  }
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 18) + " " + _sb_cy + " " + (_sb_cz + 17) + " minecraft:iron_door[facing=north,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 18) + " " + (_sb_cy + 1) + " " + (_sb_cz + 17) + " minecraft:iron_door[facing=north,half=upper,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 17) + " " + _sb_cy + " " + (_sb_cz + 17) + " minecraft:iron_door[facing=north,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 17) + " " + (_sb_cy + 1) + " " + (_sb_cz + 17) + " minecraft:iron_door[facing=north,half=upper,hinge=left,open=false]");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 20, _sb_cy, _sb_cz + 23, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 17, _sb_cy, _sb_cz + 23, "minecraft:sea_lantern", "minecraft:polished_deepslate");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 14, _sb_cy, _sb_cz + 23, "superbwarfare:ammo_box", "minecraft:barrel");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 22, _sb_cy, _sb_cz + 18, "minecraft:chest", { facing: "east" });

  // 2. Expanded Two-Floor NW Command HQ (-21..-8, 0..9, -21..-10) + Wide 2-Wide East Observation Balcony (-7..-6, -19..-11)
  _sb_clearVolumeAir(_sb_lvl, _sb_cx - 22, _sb_cx - 5, _sb_cz - 22, _sb_cz - 9, _sb_cy + 1, _sb_cy + 28);
  for (let _kx = -21; _kx <= -8; _kx++) {
    for (let _kz = -21; _kz <= -10; _kz++) {
      let _isCorner = (_kx === -21 || _kx === -8) && (_kz === -21 || _kz === -10);
      let _isEdge = (_kx === -21 || _kx === -8 || _kz === -21 || _kz === -10);
      if (_isEdge) {
        for (let _y1 = 0; _y1 <= 3; _y1++) {
          if (_kx === -8 && (_kz === -16 || _kz === -15) && _y1 <= 1) {
            _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz).set("minecraft:air");
          } else if (_y1 === 1 && !_isCorner && (((_kz === -21 || _kz === -10) && (_kx >= -18 && _kx <= -10 && _kx % 2 === 0)) || (_kx === -21 && (_kz === -18 || _kz === -16 || _kz === -14 || _kz === -12)))) {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz, "oritech:industrial_glass_block", "ae2:quartz_glass");
          } else {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y1, _sb_cz + _kz, _isCorner ? "superbwarfare:steel_block" : "oritech:iron_plating_block", "minecraft:polished_deepslate");
          }
        }
      } else {
        for (let _yc = 0; _yc <= 3; _yc++) {
          let _keep1F = (_yc === 0 && ((_kz === -19 && _kx >= -19 && _kx <= -17) || (_kz === -12 && (_kx === -19 || _kx === -18))));
          if (!_keep1F) _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _yc, _sb_cz + _kz).set("minecraft:air");
        }
      }
      // Wide interior stairs along West wall dx=-20, dz=-16..-13
      if (!(_kx === -20 && _kz >= -16 && _kz <= -13)) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + 4, _sb_cz + _kz, _isEdge ? "superbwarfare:steel_block" : "oritech:machine_plating_block", "minecraft:polished_deepslate");
      } else {
        _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + 4, _sb_cz + _kz).set("minecraft:air");
      }
      for (let _y2 = 5; _y2 <= 7; _y2++) {
        if (_isEdge) {
          if (_kx === -8 && (_kz === -16 || _kz === -15) && _y2 <= 6) {
            _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz).set("minecraft:air");
          } else if (!_isCorner && (_y2 === 5 || _y2 === 6) && !(_kx === -8 && _kz !== -16 && _kz !== -15 && _y2 === 5)) {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz, _y2 === 5 ? "oritech:carbon_plating_block" : "ae2:quartz_vibrant_glass", "ae2:quartz_glass");
          } else {
            _sb_safeSetBlock(_sb_lvl, _sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz, "superbwarfare:steel_block", "minecraft:polished_deepslate");
          }
        } else {
          _sb_lvl.getBlock(_sb_cx + _kx, _sb_cy + _y2, _sb_cz + _kz).set("minecraft:air");
        }
      }
    }
  }
  // 1F Double entrance doors + preserved crafting/furnaces/chests
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 8) + " " + _sb_cy + " " + (_sb_cz - 16) + " minecraft:iron_door[facing=east,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 8) + " " + (_sb_cy + 1) + " " + (_sb_cz - 16) + " minecraft:iron_door[facing=east,half=upper,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 8) + " " + _sb_cy + " " + (_sb_cz - 15) + " minecraft:iron_door[facing=east,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 8) + " " + (_sb_cy + 1) + " " + (_sb_cz - 15) + " minecraft:iron_door[facing=east,half=upper,hinge=right,open=false]");
  _sb_lvl.getBlock(_sb_cx - 19, _sb_cy, _sb_cz - 19).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 18, _sb_cy, _sb_cz - 19).set("minecraft:furnace", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 17, _sb_cy, _sb_cz - 19).set("minecraft:furnace", { facing: "south" });
  if (_sb_srv && _sb_srv.persistentData) {
    _sb_registerBaseFurnaceCoord(_sb_srv.persistentData, _sb_cx - 18, _sb_cy, _sb_cz - 19);
    _sb_registerBaseFurnaceCoord(_sb_srv.persistentData, _sb_cx - 17, _sb_cy, _sb_cz - 19);
  }
  if (String(_sb_lvl.getBlock(_sb_cx - 19, _sb_cy, _sb_cz - 12).id) !== "minecraft:chest") {
    _sb_lvl.getBlock(_sb_cx - 19, _sb_cy, _sb_cz - 12).set("minecraft:chest", { facing: "north" });
  }
  if (String(_sb_lvl.getBlock(_sb_cx - 18, _sb_cy, _sb_cz - 12).id) !== "minecraft:chest") {
    _sb_lvl.getBlock(_sb_cx - 18, _sb_cy, _sb_cz - 12).set("minecraft:chest", { facing: "north" });
  }
  for (let _st = 0; _st < 5; _st++) {
    let _stz = _sb_cz - 12 - _st;
    for (let _u = 0; _u < _st; _u++) {
      _sb_lvl.getBlock(_sb_cx - 20, _sb_cy + _u, _stz).set("minecraft:polished_deepslate");
    }
    _sb_srv.runCommandSilent("setblock " + (_sb_cx - 20) + " " + (_sb_cy + _st) + " " + _stz + " minecraft:polished_deepslate_stairs[facing=north]");
  }
  for (let _fz = -15; _fz <= -12; _fz++) {
    _sb_lvl.getBlock(_sb_cx - 19, _sb_cy + 5, _sb_cz + _fz).set("minecraft:iron_bars");
  }
  _sb_lvl.getBlock(_sb_cx - 20, _sb_cy + 5, _sb_cz - 12).set("minecraft:iron_bars");

  // Walkable 2-wide East Observation Balcony (dx=-7..-6, dz=-19..-11)
  for (let _bz = -19; _bz <= -11; _bz++) {
    _sb_safeSetBlock(_sb_lvl, _sb_cx - 7, _sb_cy + 4, _sb_cz + _bz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _sb_cx - 6, _sb_cy + 4, _sb_cz + _bz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx - 7, _sb_cy + 5, _sb_cz + _bz).set("minecraft:air");
    _sb_lvl.getBlock(_sb_cx - 7, _sb_cy + 6, _sb_cz + _bz).set("minecraft:air");
    _sb_lvl.getBlock(_sb_cx - 6, _sb_cy + 5, _sb_cz + _bz).set("minecraft:iron_bars");
  }
  _sb_lvl.getBlock(_sb_cx - 7, _sb_cy + 5, _sb_cz - 19).set("minecraft:iron_bars");
  _sb_lvl.getBlock(_sb_cx - 7, _sb_cy + 5, _sb_cz - 11).set("minecraft:iron_bars");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 6, _sb_cy + 6, _sb_cz - 19, "minecraft:sea_lantern", "minecraft:sea_lantern");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 6, _sb_cy + 6, _sb_cz - 11, "minecraft:sea_lantern", "minecraft:sea_lantern");

  // 2F Double Exit Iron Doors onto East Balcony
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 8) + " " + (_sb_cy + 5) + " " + (_sb_cz - 16) + " minecraft:iron_door[facing=east,half=lower,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 8) + " " + (_sb_cy + 6) + " " + (_sb_cz - 16) + " minecraft:iron_door[facing=east,half=upper,hinge=left,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 8) + " " + (_sb_cy + 5) + " " + (_sb_cz - 15) + " minecraft:iron_door[facing=east,half=lower,hinge=right,open=false]");
  _sb_srv.runCommandSilent("setblock " + (_sb_cx - 8) + " " + (_sb_cy + 6) + " " + (_sb_cz - 15) + " minecraft:iron_door[facing=east,half=upper,hinge=right,open=false]");

  // 2F War-Room Tactical Consoles & Lighting (verified SYMBOL_MAP IDs only)
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 5, _sb_cz - 15).set("minecraft:cartography_table");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 15, _sb_cy + 5, _sb_cz - 15, "celestech:security_console", "minecraft:lectern");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 13, _sb_cy + 5, _sb_cz - 15, "superbwarfare:monitor", "minecraft:barrel");
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 5, _sb_cz - 16).set("minecraft:polished_deepslate_stairs", { facing: "south" });
  _sb_lvl.getBlock(_sb_cx - 14, _sb_cy + 5, _sb_cz - 14).set("minecraft:polished_deepslate_stairs", { facing: "north" });
  _sb_lvl.getBlock(_sb_cx - 11, _sb_cy + 5, _sb_cz - 19).set("minecraft:barrel");
  _sb_lvl.getBlock(_sb_cx - 10, _sb_cy + 5, _sb_cz - 19).set("minecraft:lectern", { facing: "west" });
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 14, _sb_cy + 3, _sb_cz - 15, "oritech:ceiling_light", "minecraft:sea_lantern");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 13, _sb_cy + 7, _sb_cz - 15, "oritech:ceiling_light", "minecraft:sea_lantern");

  // Armored Tactical Roof (-21..-7, -21..-10) + Sloped Carbon Eaves + NW Radar Mast
  for (let _rx = -21; _rx <= -7; _rx++) {
    for (let _rz = -21; _rz <= -10; _rz++) {
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _rx, _sb_cy + 8, _sb_cz + _rz, (_rx === -14 && _rz === -15) ? "minecraft:sea_lantern" : "oritech:carbon_plating_block", "minecraft:polished_deepslate");
      if ((_rx === -21 || _rx === -7 || _rz === -21 || _rz === -10) && ((_rx + _rz) % 2 === 0)) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _rx, _sb_cy + 9, _sb_cz + _rz, "oritech:carbon_plating_slab", "minecraft:deepslate_brick_slab");
      }
    }
  }
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 20, _sb_cy + 9, _sb_cz - 20, "oritech:metal_beam_block", "minecraft:iron_bars");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 20, _sb_cy + 10, _sb_cz - 20, "oritech:metal_beam_block", "minecraft:iron_bars");
  _sb_safeSetBlock(_sb_lvl, _sb_cx - 20, _sb_cy + 11, _sb_cz - 20, "celestech:star_radar", "minecraft:lightning_rod");
  // Decorative Create tactical display board in 2F War-Room & kinetic exhaust fan on HQ roof (anti-cheese locked)
  _sb_setCreateProp(_sb_lvl, _sb_cx - 19, _sb_cy + 6, _sb_cz - 18, "create:display_board", { facing: "east" });
  _sb_setCreateProp(_sb_lvl, _sb_cx - 14, _sb_cy + 9, _sb_cz - 18, "create:creative_motor", { facing: "down" });
  _sb_setCreateProp(_sb_lvl, _sb_cx - 14, _sb_cy + 8, _sb_cz - 18, "create:encased_fan", { facing: "down" });
  if (_sb_srv.persistentData && typeof _sb_registerArchDecoBoxes === "function") {
    _sb_registerArchDecoBoxes(_sb_srv.persistentData, "base_hq", [[-20, 5, -20, -13, 9, -15]], _sb_cx, _sb_cy, _sb_cz, "none");
  }
  _sb_upgradeCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 2);
  _sb_sweepStrayBuildDrops(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 32);
}

function _sb_buildB1Bunker(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  if (!_sb_lvl) return;
  // B1 (-8..+8, -7..-2, -8..+11): subfloor cy-8, floor cy-7, feet cy-6, air cy-6..-3, ceil cy-2
  let _by = _sb_cy - 6;
  for (let _dx = -8; _dx <= 8; _dx++) {
    for (let _dz = -8; _dz <= 11; _dz++) {
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isOuter = (Math.abs(_dx) === 8 || _dz === -8 || _dz === 11);
      let _floorBlk = _isOuter ? "ae2:sky_stone_brick" : ((Math.abs(_dx) === 7 || _dz === -7 || _dz === 10 || _dx === 0 || _dz === 0) ? "minecraft:polished_deepslate" : "oritech:machine_plating_block");
      _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy - 7, _wz, _floorBlk, "minecraft:deepslate_tiles");
      _sb_lvl.getBlock(_wx, _sb_cy - 8, _wz).set("minecraft:deepslate_bricks");
      for (let _dy = -6; _dy <= -3; _dy++) {
        if (_isOuter) {
          let _isCol = (Math.abs(_dx) % 4 === 0 && Math.abs(_dz) % 4 === 0);
          _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + _dy, _wz, _isCol ? "oritech:carbon_plating_block" : "ae2:sky_stone_brick", "minecraft:deepslate_bricks");
        } else {
          _sb_lvl.getBlock(_wx, _sb_cy + _dy, _wz).set("minecraft:air");
        }
      }
      let _isStairOpen = (_dx === 6 && _dz >= 4 && _dz <= 8);
      if (!_isStairOpen) {
        let _isLamp = ((_dx === -4 || _dx === 0 || _dx === 4) && (_dz === -4 || _dz === 0 || _dz === 4 || _dz === 8));
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy - 2, _wz, _isLamp ? "oritech:ceiling_light" : "minecraft:deepslate_bricks", "minecraft:sea_lantern");
      }
    }
  }
  // Relocated stairwell completely clear of South Avenue curb (dx=+6, dz=+4..+9, landing dz=+10)
  for (let _step = 0; _step < 6; _step++) {
    let _sz = _sb_cz + 4 + _step;
    let _sy = _sb_cy - 1 - _step;
    let _clrTop = (_step <= 4) ? (_sb_cy + 2) : (_sb_cy - 3);
    for (let _clr = _sy + 1; _clr <= _clrTop; _clr++) {
      _sb_lvl.getBlock(_sb_cx + 6, _clr, _sz).set("minecraft:air");
    }
    _sb_srv.runCommandSilent("setblock " + (_sb_cx + 6) + " " + _sy + " " + _sz + " minecraft:polished_deepslate_stairs[facing=north]");
  }
  // Surface Stairwell Bunker Hood (dx=+4..+8, dz=+4..+10) with North entry (+6, 0..1, +3)
  _sb_clearVolumeAir(_sb_lvl, _sb_cx + 4, _sb_cx + 8, _sb_cz + 4, _sb_cz + 10, _sb_cy, _sb_cy + 4);
  for (let _hz = 4; _hz <= 10; _hz++) {
    for (let _hx = 4; _hx <= 8; _hx++) {
      let _isSide = (_hx === 4 || _hx === 8 || _hz === 10);
      let _isFrontPillar = (_hz === 4 && (_hx === 4 || _hx === 5 || _hx === 7 || _hx === 8));
      if (_isSide || _isFrontPillar) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _hx, _sb_cy, _sb_cz + _hz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _hx, _sb_cy + 1, _sb_cz + _hz, (_hz >= 5 && _hz <= 9 && (_hx === 4 || _hx === 8)) ? "ae2:quartz_glass" : "oritech:iron_plating_block", "minecraft:polished_deepslate");
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _hx, _sb_cy + 2, _sb_cz + _hz, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
      }
      _sb_safeSetBlock(_sb_lvl, _sb_cx + _hx, _sb_cy + 3, _sb_cz + _hz, (_hx === 6 && (_hz === 6 || _hz === 8)) ? "oritech:ceiling_light" : "oritech:carbon_plating_slab", "minecraft:polished_deepslate_slab");
    }
  }
  _sb_safeSetBlock(_sb_lvl, _sb_cx + 6, _sb_cy + 2, _sb_cz + 4, "oritech:iron_plating_block", "minecraft:polished_deepslate");
  _sb_placeWallSign(_sb_srv, _sb_lvl, _sb_cx + 6, _sb_cy + 2, _sb_cz + 3, "north", ["§e[B1 地下堡壘]", "§fAE2 終端機房", "§7工坊 / 儲藏倉庫", ""]);
  for (let _rz = 4; _rz <= 8; _rz++) {
    _sb_lvl.getBlock(_sb_cx + 5, _by, _sb_cz + _rz).set("minecraft:polished_deepslate_wall");
    _sb_lvl.getBlock(_sb_cx + 7, _by, _sb_cz + _rz).set("minecraft:polished_deepslate_wall");
  }
  _sb_lvl.getBlock(_sb_cx + 6, _by, _sb_cz + 3).set("minecraft:polished_deepslate_wall");
  // West B1 Workshop (-7, -6, -3..+4)
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 3).set("minecraft:crafting_table");
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 2).set("minecraft:anvil");
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz - 1).set("minecraft:blast_furnace", { facing: "east" });
  _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz).set("minecraft:smoker", { facing: "east" });
  if (_sb_srv && _sb_srv.persistentData) {
    _sb_registerBaseFurnaceCoord(_sb_srv.persistentData, _sb_cx - 7, _by, _sb_cz - 1);
    _sb_registerBaseFurnaceCoord(_sb_srv.persistentData, _sb_cx - 7, _by, _sb_cz);
  }
  for (let _czOff = 1; _czOff <= 4; _czOff++) {
    _sb_lvl.getBlock(_sb_cx - 7, _by, _sb_cz + _czOff).set("minecraft:chest", { facing: "east" });
  }
}

function _sb_buildB1AE2Room(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _sb_cx = _sb_p.getInt("sb_core_x");
  let _sb_cy = _sb_p.getInt("sb_core_y");
  let _sb_cz = _sb_p.getInt("sb_core_z");
  if (!_sb_p.getBoolean("sb_b1_built")) {
    _sb_buildB1Bunker(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz);
    _sb_p.putBoolean("sb_b1_built", true);
  }
  let _by = _sb_cy - 6;
  let _bz = _sb_cz - 7;
  for (let _ax = -5; _ax <= 1; _ax++) {
    for (let _az = 0; _az <= 2; _az++) {
      _sb_lvl.getBlock(_sb_cx + _ax, _by - 1, _bz + _az).set("ae2:sky_stone_block");
      for (let _ay = 0; _ay <= 3; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _ax, _by + _ay, _bz + _az).set("minecraft:air");
      }
    }
  }
  // Glass-framed AE2 Server Alcove side walls & top lintel
  for (let _ay = 0; _ay <= 3; _ay++) {
    _sb_lvl.getBlock(_sb_cx - 5, _by + _ay, _bz).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx - 5, _by + _ay, _bz + 1).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx + 1, _by + _ay, _bz).set("ae2:quartz_glass");
    _sb_lvl.getBlock(_sb_cx + 1, _by + _ay, _bz + 1).set("ae2:quartz_glass");
  }
  for (let _ax2 = -4; _ax2 <= 0; _ax2++) {
    _sb_lvl.getBlock(_sb_cx + _ax2, _by + 3, _bz + 1).set("ae2:quartz_glass");
  }

  let _aeInitFeed = (_sb_p.getInt("sb_power_lv") >= 1 && _sb_p.getInt("sb_power_blackout_until") <= Number(_sb_srv.tickCount))
    ? "ae2:creative_energy_cell"
    : "ae2:crystal_resonance_generator";
  _sb_lvl.getBlock(_sb_cx - 4, _by, _bz).set(_aeInitFeed);
  _sb_lvl.getBlock(_sb_cx - 3, _by, _bz).set("ae2:energy_cell");
  _sb_lvl.getBlock(_sb_cx - 2, _by, _bz).set("ae2:controller");
  _sb_lvl.getBlock(_sb_cx - 1, _by, _bz).set("ae2:drive");
  _sb_lvl.getBlock(_sb_cx, _by, _bz).set("ae2:dense_energy_cell");

  try {
    let _Pos = _sb_cls("net.minecraft.core.BlockPos");
    let _Dir = _sb_cls("net.minecraft.core.Direction");
    let _PartHelper = _sb_cls("appeng.api.parts.PartHelper");
    let _AEParts = _sb_cls("appeng.core.definitions.AEParts");
    let _AEColor = _sb_cls("appeng.api.util.AEColor");

    _sb_ensureAe2DriveCells(_sb_lvl, _sb_cx - 1, _by, _bz, "ae2:item_storage_cell_64k", 4);

    let _cableItem = _AEParts.GLASS_CABLE.item(_AEColor.TRANSPARENT);
    let _termItem = _AEParts.CRAFTING_TERMINAL.asItem();
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by, _bz + 1), null, null, _cableItem);
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by + 1, _bz + 1), null, null, _cableItem);
    _PartHelper.setPart(_sb_lvl, new _Pos(_sb_cx - 2, _by + 1, _bz + 1), _Dir.SOUTH, null, _termItem);
  } catch (_eAe) {
    console.warn("[StarfallBastion] AE2 setup warning: " + _eAe);
    return false;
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

function _sb_restoreProtectedInnerRigs(_sb_srv, _sb_lvl, _sb_p) {
  if (!_sb_lvl || !_sb_p || typeof _sb_getAllOreNodes !== "function" || typeof _sb_buildMiningRigStructure !== "function") return;
  try {
    let _nodes = _sb_getAllOreNodes(_sb_p);
    for (let _i = 0; _i < _nodes.length; _i++) {
      let _nd = _nodes[_i];
      if (!_nd || _nd.tier !== "inner") continue;
      let _lv = _sb_p.getInt("sb_rig_lv_" + _nd.id);
      if (_lv <= 0) continue;
      let _rx = _sb_p.getInt("sb_rig_x_" + _nd.id);
      let _ry = _sb_p.getInt("sb_rig_y_" + _nd.id);
      let _rz = _sb_p.getInt("sb_rig_z_" + _nd.id);
      _sb_buildMiningRigStructure(_sb_srv, _sb_lvl, _nd, _rx, _ry, _rz, _lv, true);
    }
  } catch (_eRir) {}
}

function _sb_buildOuterExpansion37x37(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _sb_p = _sb_srv ? _sb_srv.persistentData : null;
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 26, _sb_p);
  let _r3 = 36;
  let _prevPoly3 = _sb_getBasePolyProfile(_sb_p, 26);
  let _poly3 = _sb_getBasePolyProfile(_sb_p, _r3);
  let _ext3 = _poly3.maxExtent;
  for (let _dx = -_ext3; _dx <= _ext3; _dx++) {
    for (let _dz = -_ext3; _dz <= _ext3; _dz++) {
      if (!_sb_isInsideBasePoly(_dx, _dz, _poly3)) continue;
      if (_sb_isInsideBasePoly(_dx, _dz, _prevPoly3) && !(Math.max(Math.abs(_dx), Math.abs(_dz)) > 26 && _sb_isOnBasePolyWall(_dx, _dz, _prevPoly3))) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      if (_sb_isInnerOrePad(_dx, _dz) || _sb_isProtectedMinerRigCoord(_sb_p, _wx, _wz)) {
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy + 8, _sb_cy + 28);
        continue;
      }
      let _isEdge = _sb_isOnBasePolyWall(_dx, _dz, _poly3);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy - 1, _wz, (_isEdge || _isCurb) ? "oritech:machine_plating_block" : (_isHighway ? "minecraft:gray_concrete" : "minecraft:deepslate_tiles"), "minecraft:gray_concrete");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, _ext3 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, "minecraft:deepslate_tiles");
  for (let _dx = -_ext3; _dx <= _ext3; _dx++) {
    for (let _dz = -_ext3; _dz <= _ext3; _dz++) {
      if (!_sb_isOnBasePolyWall(_dx, _dz, _poly3)) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 2 && Math.abs(_dz) === _r3) || (Math.abs(_dz) <= 2 && Math.abs(_dx) === _r3);
      if (_isGate) {
        let _dFace = (_dz === -_r3) ? "north" : ((_dz === _r3) ? "south" : ((_dx === -_r3) ? "west" : "east"));
        _sb_placeOrPreserveBreachedGate(_sb_srv, _sb_lvl, _sb_p, _wx, _sb_cy, _wz, _dFace, "minecraft:deepslate_tiles", 4, "oritech:machine_plating_block", _glv);
      } else {
        let _isVent = (Math.abs(_dx) % 5 === 0 || Math.abs(_dz) % 5 === 0);
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy, _wz, "oritech:machine_plating_block", "minecraft:deepslate_tiles");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 1, _wz, "minecraft:deepslate_tiles", "minecraft:deepslate_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 2, _wz, _isVent ? "oritech:reactor_vent" : "minecraft:deepslate_tiles", "minecraft:deepslate_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 3, _wz, "oritech:machine_plating_block", "minecraft:deepslate_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 4, _wz, ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "securitycraft:electrified_iron_fence" : "oritech:machine_plating_slab", "minecraft:deepslate_brick_slab");
      }
    }
  }
  // Avenue steel archways at r=22
  let _archPos = [[-2, -22], [2, -22], [-2, 22], [2, 22], [-22, -2], [-22, 2], [22, -2], [22, 2]];
  for (let _ai = 0; _ai < _archPos.length; _ai++) {
    let _ax = _sb_cx + _archPos[_ai][0];
    let _az = _sb_cz + _archPos[_ai][1];
    _sb_safeSetBlock(_sb_lvl, _ax, _sb_cy, _az, "oritech:metal_beam_block", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _ax, _sb_cy + 1, _az, "oritech:metal_beam_block", "minecraft:iron_bars");
    _sb_safeSetBlock(_sb_lvl, _ax, _sb_cy + 2, _az, "minecraft:sea_lantern", "minecraft:sea_lantern");
  }
  let _sb_anc3 = _sb_getBasePolyCornerAnchors(_poly3);
  for (let _ci = 0; _ci < _sb_anc3.length; _ci++) {
    let _ancX = _sb_anc3[_ci][0];
    let _ancZ = _sb_anc3[_ci][1];
    let _sx = _ancX < 0 ? -1 : 1;
    let _sz = _ancZ < 0 ? -1 : 1;
    for (let _ox = 0; _ox <= 4; _ox++) {
      for (let _oz = 0; _oz <= 4; _oz++) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _ancX - _sx * _ox, _sb_cy + 3, _sb_cz + _ancZ - _sz * _oz, "oritech:machine_plating_block", "minecraft:deepslate_tiles");
        if (_ox === 4 || _oz === 4) {
          _sb_lvl.getBlock(_sb_cx + _ancX - _sx * _ox, _sb_cy + 4, _sb_cz + _ancZ - _sz * _oz).set("minecraft:iron_bars");
        }
      }
    }
    _sb_safeSetBlock(_sb_lvl, _sb_cx + _ancX, _sb_cy + 4, _sb_cz + _ancZ, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _ancX, _sb_cy + 5, _sb_cz + _ancZ).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r3, 3, "minecraft:deepslate_tiles", _sb_p);
  _sb_upgradeBasePerimeterArch(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz, 3, _r3, _glv);
  let _sr3 = _ext3 + 1;
  for (let _dx2 = -_sr3; _dx2 <= _sr3; _dx2++) {
    for (let _dz2 = -_sr3; _dz2 <= _sr3; _dz2++) {
      if (!_sb_isOnBasePolySpikeRing(_dx2, _dz2, _poly3)) continue;
      if (Math.abs(_dx2) <= 3 || Math.abs(_dz2) <= 3) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      if (_sb_isInnerOrePad(_dx2, _dz2) || _sb_isProtectedMinerRigCoord(_sb_p, _sx2, _sz2)) continue;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:polished_deepslate");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
  _sb_upgradeCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 3);
  _sb_assembleHqCompound(_sb_srv, _sb_lvl, _sb_p, 3);
  _sb_restoreProtectedInnerRigs(_sb_srv, _sb_lvl, _sb_p);
}

function _sb_buildHelipad13x13(_sb_lvl, _sb_cx, _sb_cy, _sb_cz) {
  for (let _dx = 8; _dx <= 20; _dx++) {
    for (let _dz = 29; _dz <= 41; _dz++) {
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isBorder = (_dx === 8 || _dx === 20 || _dz === 29 || _dz === 41);
      let _isCornerLamp = (_dx === 9 || _dx === 19) && (_dz === 30 || _dz === 40);
      let _isH = ((_dx === 12 || _dx === 16) && _dz >= 32 && _dz <= 38) || (_dx >= 13 && _dx <= 15 && _dz === 35);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isBorder);
      let _padBlk = _isBorder ? "minecraft:yellow_concrete" : (_isCornerLamp ? "minecraft:sea_lantern" : (_isH ? "minecraft:white_concrete" : "minecraft:black_concrete"));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set(_padBlk);
      for (let _ay = 0; _ay <= 40; _ay++) {
        let _b = _sb_lvl.getBlock(_wx, _sb_cy + _ay, _wz);
        if (String(_b.id) !== "minecraft:air") _b.set("minecraft:air");
      }
    }
  }
  // Approach guidance beacons at outer pad corners (within r=29..41 air clearance kept on pad)
  let _bcs = [[8, 29], [20, 29], [8, 41], [20, 41]];
  for (let _bi = 0; _bi < _bcs.length; _bi++) {
    _sb_safeSetBlock(_sb_lvl, _sb_cx + _bcs[_bi][0], _sb_cy, _sb_cz + _bcs[_bi][1], "celestech:surveillance_beacon", "minecraft:sea_lantern");
  }
  // Adjacent kinetic rotating ATC radar mast outside pad airspace (dx=21, dz=29)
  let _hsrv = _sb_lvl ? _sb_lvl.server : null;
  if (_hsrv) {
    _sb_setCreateProp(_sb_lvl, _sb_cx + 21, _sb_cy - 1, _sb_cz + 29, "create:creative_motor", { facing: "up" });
    _sb_setCreateProp(_sb_lvl, _sb_cx + 21, _sb_cy, _sb_cz + 29, "create:shaft", { axis: "y" });
    _sb_setCreateProp(_sb_lvl, _sb_cx + 21, _sb_cy + 1, _sb_cz + 29, "create:shaft", { axis: "y" });
    _sb_safeSetBlock(_sb_lvl, _sb_cx + 21, _sb_cy + 2, _sb_cz + 29, "oritech:carbon_plating_block", "minecraft:polished_deepslate");
    _sb_safeSetBlock(_sb_lvl, _sb_cx + 21, _sb_cy + 3, _sb_cz + 29, "celestech:star_radar", "minecraft:sea_lantern");
    if (_hsrv.persistentData && typeof _sb_registerArchDecoBoxes === "function") {
      _sb_registerArchDecoBoxes(_hsrv.persistentData, "helipad_radar", [[21, -1, 29, 21, 3, 29]], _sb_cx, _sb_cy, _sb_cz, "none");
    }
  }
}

function _sb_buildFortressTier4_47x47(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _sb_p = _sb_srv ? _sb_srv.persistentData : null;
  _sb_srv.runCommandSilent("forceload add " + (_sb_cx - 60) + " " + (_sb_cz - 60) + " " + (_sb_cx + 60) + " " + (_sb_cz + 60));
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 36, _sb_p);
  let _r4 = 48;
  let _prevPoly4 = _sb_getBasePolyProfile(_sb_p, 36);
  let _poly4 = _sb_getBasePolyProfile(_sb_p, _r4);
  let _ext4 = _poly4.maxExtent;
  for (let _dx = -_ext4; _dx <= _ext4; _dx++) {
    for (let _dz = -_ext4; _dz <= _ext4; _dz++) {
      if (!_sb_isInsideBasePoly(_dx, _dz, _poly4)) continue;
      if (_sb_isInsideBasePoly(_dx, _dz, _prevPoly4) && !(Math.max(Math.abs(_dx), Math.abs(_dz)) > 36 && _sb_isOnBasePolyWall(_dx, _dz, _prevPoly4))) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      if (_sb_isInnerOrePad(_dx, _dz) || _sb_isProtectedMinerRigCoord(_sb_p, _wx, _wz)) {
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy + 8, _sb_cy + 28);
        continue;
      }
      let _isEdge = _sb_isOnBasePolyWall(_dx, _dz, _poly4);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set((_isEdge || _isCurb) ? "minecraft:polished_blackstone_bricks" : "minecraft:gray_concrete");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, _ext4 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, "minecraft:polished_blackstone_bricks");
  for (let _dx = -_ext4; _dx <= _ext4; _dx++) {
    for (let _dz = -_ext4; _dz <= _ext4; _dz++) {
      if (!_sb_isOnBasePolyWall(_dx, _dz, _poly4)) continue;
      if (_dz === _r4 && _dx >= 11 && _dx <= 17) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 2 && Math.abs(_dz) === _r4) || (Math.abs(_dz) <= 2 && Math.abs(_dx) === _r4);
      if (_isGate) {
        let _dFace = (_dz === -_r4) ? "north" : ((_dz === _r4) ? "south" : ((_dx === -_r4) ? "west" : "east"));
        _sb_placeOrPreserveBreachedGate(_sb_srv, _sb_lvl, _sb_p, _wx, _sb_cy, _wz, _dFace, "securitycraft:reinforced_deepslate_bricks", 5, "oritech:carbon_plating_block", _glv);
      } else {
        let _isRib = (Math.abs(_dx) % 8 === 0 || Math.abs(_dz) % 8 === 0);
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy, _wz, "securitycraft:reinforced_deepslate_bricks", "minecraft:polished_blackstone_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 1, _wz, _isRib ? "oritech:carbon_plating_block" : "securitycraft:reinforced_deepslate_bricks", "minecraft:polished_blackstone_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 2, _wz, _isRib ? "ae2:quartz_vibrant_glass" : "securitycraft:reinforced_deepslate_bricks", "minecraft:polished_blackstone_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 3, _wz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 4, _wz, ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "oritech:carbon_plating_block" : "oritech:carbon_plating_slab", "minecraft:deepslate_brick_slab");
      }
    }
  }
  _sb_buildHelipad13x13(_sb_lvl, _sb_cx, _sb_cy, _sb_cz);
  for (let _step = 1; _step <= 5; _step++) {
    for (let _hx = 10; _hx <= 18; _hx++) {
      _sb_fillFoundationSkirt(_sb_lvl, _sb_cx + _hx, _sb_cy, _sb_cz + _r4 + _step, _hx === 10 || _hx === 18);
      _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy - 1, _sb_cz + _r4 + _step).set((_hx === 10 || _hx === 18) ? "minecraft:polished_blackstone_bricks" : "minecraft:gray_concrete");
      for (let _ay = 0; _ay <= 10; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + _ay, _sb_cz + _r4 + _step).set("minecraft:air");
      }
    }
  }
  _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, "securitycraft:reinforced_deepslate_bricks");
  // Gantry arch over 7x4 SE Hangar Door
  for (let _hy = 0; _hy <= 6; _hy++) {
    _sb_safeSetBlock(_sb_lvl, _sb_cx + 10, _sb_cy + _hy, _sb_cz + _r4, "oritech:metal_girder_block", "superbwarfare:steel_block");
    _sb_safeSetBlock(_sb_lvl, _sb_cx + 18, _sb_cy + _hy, _sb_cz + _r4, "oritech:metal_girder_block", "superbwarfare:steel_block");
  }
  _sb_buildHangarExitRoad(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4);
  let _sb_anc4 = _sb_getBasePolyCornerAnchors(_poly4);
  for (let _ci = 0; _ci < _sb_anc4.length; _ci++) {
    let _ancX = _sb_anc4[_ci][0];
    let _ancZ = _sb_anc4[_ci][1];
    let _sx = _ancX < 0 ? -1 : 1;
    let _sz = _ancZ < 0 ? -1 : 1;
    for (let _ox = 0; _ox <= 4; _ox++) {
      for (let _oz = 0; _oz <= 4; _oz++) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _ancX - _sx * _ox, _sb_cy + 3, _sb_cz + _ancZ - _sz * _oz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
        if (_ox === 4 || _oz === 4) {
          _sb_safeSetBlock(_sb_lvl, _sb_cx + _ancX - _sx * _ox, _sb_cy + 4, _sb_cz + _ancZ - _sz * _oz, "securitycraft:reinforced_iron_bars", "minecraft:iron_bars");
        }
      }
    }
    _sb_lvl.getBlock(_sb_cx + _ancX, _sb_cy + 4, _sb_cz + _ancZ).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _ancX, _sb_cy + 5, _sb_cz + _ancZ).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r4, 3, "minecraft:polished_blackstone_bricks", _sb_p);
  _sb_upgradeBasePerimeterArch(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz, 4, _r4, _glv);
  let _sr4 = _ext4 + 1;
  for (let _dx2 = -_sr4; _dx2 <= _sr4; _dx2++) {
    for (let _dz2 = -_sr4; _dz2 <= _sr4; _dz2++) {
      if (!_sb_isOnBasePolySpikeRing(_dx2, _dz2, _poly4)) continue;
      if (Math.abs(_dx2) <= 3 || Math.abs(_dz2) <= 3) continue;
      if (_dz2 >= _r4 && _dx2 >= 9 && _dx2 <= 19) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      if (_sb_isInnerOrePad(_dx2, _dz2) || _sb_isProtectedMinerRigCoord(_sb_p, _sx2, _sz2)) continue;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:polished_blackstone_bricks");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
  _sb_upgradeCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 4);
  _sb_assembleHqCompound(_sb_srv, _sb_lvl, _sb_p, 4);
  _sb_restoreProtectedInnerRigs(_sb_srv, _sb_lvl, _sb_p);
}

function _sb_buildFortressTier5_71x71(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _sb_gateLv) {
  let _glv = (_sb_gateLv !== undefined) ? _sb_gateLv : 1;
  let _sb_p = _sb_srv ? _sb_srv.persistentData : null;
  _sb_srv.runCommandSilent("forceload add " + (_sb_cx - 72) + " " + (_sb_cz - 72) + " " + (_sb_cx + 72) + " " + (_sb_cz + 72));
  _sb_openSupersededInnerWall(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 48, _sb_p);
  let _r5 = 60;
  let _prevPoly5 = _sb_getBasePolyProfile(_sb_p, 48);
  let _poly5 = _sb_getBasePolyProfile(_sb_p, _r5);
  let _ext5 = _poly5.maxExtent;
  for (let _dx = -_ext5; _dx <= _ext5; _dx++) {
    for (let _dz = -_ext5; _dz <= _ext5; _dz++) {
      if (!_sb_isInsideBasePoly(_dx, _dz, _poly5)) continue;
      if (_sb_isInsideBasePoly(_dx, _dz, _prevPoly5) && !(Math.max(Math.abs(_dx), Math.abs(_dz)) > 48 && _sb_isOnBasePolyWall(_dx, _dz, _prevPoly5))) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      if (_sb_isInnerOrePad(_dx, _dz) || _sb_isProtectedMinerRigCoord(_sb_p, _wx, _wz)) {
        _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy + 8, _sb_cy + 28);
        continue;
      }
      let _isEdge = _sb_isOnBasePolyWall(_dx, _dz, _poly5);
      _sb_fillFoundationSkirt(_sb_lvl, _wx, _sb_cy, _wz, _isEdge);
      let _isHighway = (Math.abs(_dx) <= 1 || Math.abs(_dz) <= 1);
      let _isCurb = (!_isHighway && (Math.abs(_dx) === 2 || Math.abs(_dz) === 2));
      _sb_lvl.getBlock(_wx, _sb_cy - 1, _wz).set((_isEdge || _isCurb) ? "minecraft:polished_blackstone_bricks" : "minecraft:gray_concrete");
      _sb_clearColumnAir(_sb_lvl, _wx, _wz, _sb_cy, _sb_cy + 28);
    }
  }
  _sb_clearFoliageApron(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, _ext5 + 5, _sb_cy + 28);
  _sb_buildGateCauseways(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, "minecraft:polished_blackstone_bricks");
  for (let _dx = -_ext5; _dx <= _ext5; _dx++) {
    for (let _dz = -_ext5; _dz <= _ext5; _dz++) {
      if (!_sb_isOnBasePolyWall(_dx, _dz, _poly5)) continue;
      if (_dz === _r5 && _dx >= 11 && _dx <= 17) continue;
      let _wx = _sb_cx + _dx;
      let _wz = _sb_cz + _dz;
      let _isGate = (Math.abs(_dx) <= 2 && Math.abs(_dz) === _r5) || (Math.abs(_dz) <= 2 && Math.abs(_dx) === _r5);
      if (_isGate) {
        let _dFace = (_dz === -_r5) ? "north" : ((_dz === _r5) ? "south" : ((_dx === -_r5) ? "west" : "east"));
        _sb_placeOrPreserveBreachedGate(_sb_srv, _sb_lvl, _sb_p, _wx, _sb_cy, _wz, _dFace, "securitycraft:reinforced_polished_blackstone_bricks", 5, "oritech:carbon_plating_block", _glv);
      } else {
        let _isNode = (Math.abs(_dx) % 10 === 0 || Math.abs(_dz) % 10 === 0);
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy, _wz, "securitycraft:reinforced_polished_blackstone_bricks", "minecraft:polished_blackstone_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 1, _wz, "oritech:carbon_plating_block", "securitycraft:reinforced_deepslate_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 2, _wz, _isNode ? "celestech:plasma_conduit" : "oritech:nickel_plating_block", "oritech:carbon_plating_block");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 3, _wz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
        _sb_safeSetBlock(_sb_lvl, _wx, _sb_cy + 4, _wz, ((Math.abs(_dx) + Math.abs(_dz)) % 2 === 0) ? "securitycraft:reinforced_polished_blackstone_bricks" : "oritech:carbon_plating_slab", "minecraft:deepslate_brick_slab");
      }
    }
  }
  for (let _step = 1; _step <= 5; _step++) {
    for (let _hx = 10; _hx <= 18; _hx++) {
      _sb_fillFoundationSkirt(_sb_lvl, _sb_cx + _hx, _sb_cy, _sb_cz + _r5 + _step, _hx === 10 || _hx === 18);
      _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy - 1, _sb_cz + _r5 + _step).set((_hx === 10 || _hx === 18) ? "minecraft:polished_blackstone_bricks" : "minecraft:gray_concrete");
      for (let _ay = 0; _ay <= 10; _ay++) {
        _sb_lvl.getBlock(_sb_cx + _hx, _sb_cy + _ay, _sb_cz + _r5 + _step).set("minecraft:air");
      }
    }
  }
  _sb_placeHangarDoor5Wide(_sb_srv, _sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, "securitycraft:reinforced_polished_blackstone_bricks");
  for (let _hy = 0; _hy <= 6; _hy++) {
    _sb_safeSetBlock(_sb_lvl, _sb_cx + 10, _sb_cy + _hy, _sb_cz + _r5, "oritech:metal_girder_block", "superbwarfare:steel_block");
    _sb_safeSetBlock(_sb_lvl, _sb_cx + 18, _sb_cy + _hy, _sb_cz + _r5, "oritech:metal_girder_block", "superbwarfare:steel_block");
  }
  _sb_buildHangarExitRoad(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5);
  // Avenue plasma conduit power pylons
  let _pylonCoords = [[-3, -44], [3, -44], [-3, 44], [3, 44], [-44, -3], [-44, 3], [44, -3], [44, 3]];
  for (let _pi = 0; _pi < _pylonCoords.length; _pi++) {
    let _pxp = _sb_cx + _pylonCoords[_pi][0];
    let _pzp = _sb_cz + _pylonCoords[_pi][1];
    _sb_safeSetBlock(_sb_lvl, _pxp, _sb_cy, _pzp, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
    _sb_safeSetBlock(_sb_lvl, _pxp, _sb_cy + 1, _pzp, "oritech:energite_block", "minecraft:redstone_block");
    _sb_safeSetBlock(_sb_lvl, _pxp, _sb_cy + 2, _pzp, "celestech:plasma_conduit", "minecraft:sea_lantern");
  }
  // 4 Fortified 7x7 Ballistix Silo Pads (+-54, +-16) with yellow/black hazard ring & exhaust vents
  let _siloCenters = [[-54, -16], [54, -16], [-54, 16], [54, 16]];
  for (let _si = 0; _si < _siloCenters.length; _si++) {
    let _scx = _sb_cx + _siloCenters[_si][0];
    let _scz = _sb_cz + _siloCenters[_si][1];
    for (let _px = -3; _px <= 3; _px++) {
      for (let _pz = -3; _pz <= 3; _pz++) {
        let _rS = Math.max(Math.abs(_px), Math.abs(_pz));
        let _isB = (_rS === 2);
        let _isC = (Math.abs(_px) === 3 && Math.abs(_pz) === 3);
        let _isOut = (_rS === 3);
        let _blk = _isC ? "minecraft:sea_lantern" : (_isOut ? "oritech:reactor_vent" : (_isB ? (((_px + _pz) % 2 === 0) ? "minecraft:yellow_concrete" : "oritech:carbon_plating_block") : "oritech:machine_plating_block"));
        _sb_safeSetBlock(_sb_lvl, _scx + _px, _sb_cy - 1, _scz + _pz, _blk, "minecraft:polished_deepslate");
        if (_isC) {
          _sb_safeSetBlock(_sb_lvl, _scx + _px, _sb_cy, _scz + _pz, "oritech:metal_girder_block", "minecraft:polished_blackstone_bricks");
          _sb_safeSetBlock(_sb_lvl, _scx + _px, _sb_cy + 1, _scz + _pz, "celestech:surveillance_beacon", "minecraft:sea_lantern");
        }
      }
    }
  }

  let _sb_anc5 = _sb_getBasePolyCornerAnchors(_poly5);
  for (let _ci = 0; _ci < _sb_anc5.length; _ci++) {
    let _ancX = _sb_anc5[_ci][0];
    let _ancZ = _sb_anc5[_ci][1];
    let _sx = _ancX < 0 ? -1 : 1;
    let _sz = _ancZ < 0 ? -1 : 1;
    for (let _ox = 0; _ox <= 4; _ox++) {
      for (let _oz = 0; _oz <= 4; _oz++) {
        _sb_safeSetBlock(_sb_lvl, _sb_cx + _ancX - _sx * _ox, _sb_cy + 3, _sb_cz + _ancZ - _sz * _oz, "oritech:carbon_plating_block", "minecraft:polished_blackstone_bricks");
        if (_ox === 4 || _oz === 4) {
          _sb_safeSetBlock(_sb_lvl, _sb_cx + _ancX - _sx * _ox, _sb_cy + 4, _sb_cz + _ancZ - _sz * _oz, "securitycraft:reinforced_iron_bars", "minecraft:iron_bars");
        }
      }
    }
    _sb_lvl.getBlock(_sb_cx + _ancX, _sb_cy + 4, _sb_cz + _ancZ).set("minecraft:polished_deepslate");
    _sb_lvl.getBlock(_sb_cx + _ancX, _sb_cy + 5, _sb_cz + _ancZ).set("minecraft:sea_lantern");
  }
  _sb_buildWallCornerLadders(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, _r5, 3, "minecraft:polished_blackstone_bricks", _sb_p);
  _sb_upgradeBasePerimeterArch(_sb_srv, _sb_lvl, _sb_p, _sb_cx, _sb_cy, _sb_cz, 5, _r5, _glv);
  let _sr5 = _ext5 + 1;
  for (let _dx2 = -_sr5; _dx2 <= _sr5; _dx2++) {
    for (let _dz2 = -_sr5; _dz2 <= _sr5; _dz2++) {
      if (!_sb_isOnBasePolySpikeRing(_dx2, _dz2, _poly5)) continue;
      if (Math.abs(_dx2) <= 3 || Math.abs(_dz2) <= 3) continue;
      if (_dz2 >= _r5 && _dx2 >= 9 && _dx2 <= 19) continue;
      let _sx2 = _sb_cx + _dx2;
      let _sz2 = _sb_cz + _dz2;
      if (_sb_isInnerOrePad(_dx2, _dz2) || _sb_isProtectedMinerRigCoord(_sb_p, _sx2, _sz2)) continue;
      _sb_fillFoundationSkirt(_sb_lvl, _sx2, _sb_cy, _sz2, true);
      if (_sb_isReplaceable(String(_sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).id))) {
        _sb_lvl.getBlock(_sx2, _sb_cy - 1, _sz2).set("minecraft:polished_blackstone_bricks");
      }
      let _sblk = _sb_lvl.getBlock(_sx2, _sb_cy, _sz2);
      if (_sb_isReplaceable(String(_sblk.id))) {
        _sblk.set("spikyspikes:iron_spike");
      }
    }
  }
  _sb_upgradeCoreMonument(_sb_lvl, _sb_cx, _sb_cy, _sb_cz, 5);
  _sb_assembleHqCompound(_sb_srv, _sb_lvl, _sb_p, 5);
  _sb_restoreProtectedInnerRigs(_sb_srv, _sb_lvl, _sb_p);
}

// =========================================================================
// M2: Irregular Stepped-Terrace Polygonal HQ Assembly & 3D Waypoints/Sally Ports
// =========================================================================

function _sb_queryBaseTerraceY(_sb_p, _wx, _wz, _fallbackY) {
  let _defY = Number(_fallbackY !== undefined ? _fallbackY : (_sb_p ? _sb_p.getInt("sb_core_y") : 64));
  if (!_sb_p) return _defY;
  try {
    let _raw = String(_sb_p.getString("sb_base_terraces_json") || "");
    if (_raw && _raw.charAt(0) === "[") {
      let _arr = JSON.parse(_raw);
      for (let _i = 0; _i < _arr.length; _i++) {
        let _z = _arr[_i];
        if (!_z) continue;
        if (_wx >= _z.minX && _wx <= _z.maxX && _wz >= _z.minZ && _wz <= _z.maxZ) {
          return Number(_z.terrace_y);
        }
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
      _sb_relocateNpcsBeforeBuild(_sb_lvl, _cx, _cy, _cz, _radius);
      return;
    }
  } catch (_eRelCore) {}
  try {
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    let _box = new _AABB(_cx - _radius, _cy - 12, _cz - _radius, _cx + _radius, _cy + 42, _cz + _radius);
    let _ents = _sb_lvl.getEntitiesWithin(_box);
    let _safeUntil = Number(_sb_lvl && _sb_lvl.server ? _sb_lvl.server.tickCount : 0) + 80;
    for (let _i = 0; _i < _ents.size(); _i++) {
      let _e = _ents.get(_i);
      if (!_e || !_e.isAlive()) continue;
      let _isFr = (_e.tags && (_e.tags.contains("sb_friendly_npc") || _e.tags.contains("sb_base_guard") || _e.tags.contains("sb_hired_guard") || _e.tags.contains("sb_worker")))
        || (typeof _sb_isFriendlyDefender === "function" && _sb_isFriendlyDefender(_e));
      if (!_isFr && _e.scoreboardName == null) continue;
      if (_e.persistentData) {
        _e.persistentData.putLong("sb_reloc_safe_until", _safeUntil);
      }
      if (_e.tags) _e.tags.add("sb_reloc_safe");
      let _ang = (_i * 0.87) % (Math.PI * 2);
      let _tx = _cx + Math.cos(_ang) * (_radius + 4);
      let _tz = _cz + Math.sin(_ang) * (_radius + 4);
      let _ty = (typeof _sb_findSurfaceY === "function") ? _sb_findSurfaceY(_sb_lvl, Math.floor(_tx), Math.floor(_tz)) : (_cy + 1);
      try { _e.teleportTo(_tx, _ty + 0.5, _tz); } catch (_eTp) {}
    }
  } catch (_eRelFb) {}
}

function _sb_stampFramedSlopedGeometry(_sb_lvl, _ox, _oy, _oz, _lv, _man) {
  if (!_sb_lvl || !_man) return;
  let _tierSlopeBlk = (_lv >= 4)
    ? "framedblocks:framed_prism"
    : ((_lv >= 2) ? "framedblocks:framed_slope" : "framedblocks:framed_half_slope");
  let _fallbackSlope = (_lv >= 4) ? "minecraft:polished_blackstone_stairs" : "minecraft:deepslate_brick_stairs";
  let _verts = Array.isArray(_man.polygon_vertices) ? _man.polygon_vertices : [];
  for (let _vi = 0; _vi < _verts.length; _vi++) {
    let _vx = Math.floor(_ox + Number(_verts[_vi][0] || 0));
    let _vz = Math.floor(_oz + Number(_verts[_vi][1] || 0));
    let _topY = _oy + 6 + (_lv >= 3 ? 2 : 0);
    _sb_safeSetBlock(_sb_lvl, _vx, _topY, _vz, _tierSlopeBlk, _fallbackSlope);
    if (_lv >= 3) {
      _sb_safeSetBlock(_sb_lvl, _vx, _topY + 1, _vz, "framedblocks:framed_corner_slope", _fallbackSlope);
    }
  }
}

function _sb_assembleHqCompound(_sb_srv, _sb_lvl, _sb_p, _targetLv) {
  if (!_sb_srv || !_sb_lvl || !_sb_p) return false;
  let _lv = Math.max(1, Math.min(5, Number(_targetLv || _sb_p.getInt("sb_wall_lv") || 1)));
  let _tplKey = "base/hq_compound_t" + _lv;
  let _man = (typeof _SB_ARCH_MANIFEST === "object" && _SB_ARCH_MANIFEST) ? _SB_ARCH_MANIFEST[_tplKey] : null;
  if (!_man) return false;

  let _cx = _sb_p.getInt("sb_core_x");
  let _cy = _sb_p.getInt("sb_core_y");
  let _cz = _sb_p.getInt("sb_core_z");
  let _cRel = Array.isArray(_man.center_rel) ? _man.center_rel : [43, 9, 35];
  let _sz = Array.isArray(_man.size) ? _man.size : [96, 48, 96];
  let _ox = Math.floor(_cx - Number(_cRel[0] || 0));
  let _oy = Math.floor(_cy - Number(_cRel[1] || 0));
  let _oz = Math.floor(_cz - Number(_cRel[2] || 0));
  let _halfSpan = Math.ceil(Math.max(_sz[0], _sz[2]) * 0.5) + 6;

  // 1. Disassemble any existing Create mechanisms inside HQ bounds & relocate NPCs before rebuild
  try {
    let _Mech = _sb_cls("com.starfall.bridge.StarfallCreateMechanismController");
    let _AABB = _sb_cls("net.minecraft.world.phys.AABB");
    if (_Mech && _AABB) {
      _Mech.disassembleAllInBounds(_sb_lvl, new _AABB(_ox - 8, _oy - 16, _oz - 8, _ox + _sz[0] + 8, _oy + _sz[1] + 20, _oz + _sz[2] + 8));
    }
  } catch (_eDisHq) {}
  _sb_relocateFriendlyBeforeHqBuild(_sb_lvl, _cx, _cy, _cz, _halfSpan);

  // 2. Place stepped irregular hq_compound_t1..t5 & skybridge_conduit_span + FramedBlocks slopes
  _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, _tplKey, _ox, _oy, _oz, "none", "hq_compound_t" + _lv, false);
  if (_SB_ARCH_MANIFEST["base/skybridge_conduit_span"]) {
    _sb_placeArchTemplate(_sb_srv, _sb_lvl, _sb_p, "base/skybridge_conduit_span", _cx - 7, _cy + 8, _cz - 3, "none", "hq_skybridge_t" + _lv, false);
  }
  _sb_stampFramedSlopedGeometry(_sb_lvl, _ox, _oy, _oz, _lv, _man);

  // 3. Persist polygonal vertices (sb_base_polygon_json) & terrace elevation zones (sb_base_terraces_json)
  let _worldPoly = [];
  if (Array.isArray(_man.polygon_vertices)) {
    for (let _vi = 0; _vi < _man.polygon_vertices.length; _vi++) {
      let _pv = _man.polygon_vertices[_vi];
      _worldPoly.push([Math.floor(_ox + Number(_pv[0] || 0)), Math.floor(_oz + Number(_pv[1] || 0))]);
    }
  }
  _sb_p.putString("sb_base_polygon_json", JSON.stringify(_worldPoly));

  let _worldTerraces = [];
  if (Array.isArray(_man.terrace_zones)) {
    for (let _ti = 0; _ti < _man.terrace_zones.length; _ti++) {
      let _tz = _man.terrace_zones[_ti];
      if (!_tz || !Array.isArray(_tz.origin) || !Array.isArray(_tz.size)) continue;
      let _tx0 = Math.floor(_ox + Number(_tz.origin[0] || 0));
      let _ty0 = Math.floor(_oy + Number(_tz.terrace_y !== undefined ? _tz.terrace_y : _tz.origin[1]));
      let _tz0 = Math.floor(_oz + Number(_tz.origin[2] || 0));
      _worldTerraces.push({
        slot: String(_tz.slot || ("terrace_" + _ti)),
        terrace_y: _ty0,
        minX: _tx0,
        maxX: _tx0 + Math.floor(Number(_tz.size[0] || 12)),
        minZ: _tz0,
        maxZ: _tz0 + Math.floor(Number(_tz.size[2] || 12))
      });
    }
  }
  _sb_p.putString("sb_base_terraces_json", JSON.stringify(_worldTerraces));

  // 4. Emit HQ 3D patrol waypoints (sb_patrol_waypoints_json.hq, >= 8m clear of gates) & one-way sally-port nodes
  let _rWall = _sb_getWallRadius(_lv);
  let _gatePosList = [
    [_cx, _cz - _rWall], [_cx, _cz + _rWall], [_cx - _rWall, _cz], [_cx + _rWall, _cz],
    [_cx + 14, _cz + _rWall]
  ];
  let _isClearOfGates = function (_wx, _wz) {
    for (let _gi = 0; _gi < _gatePosList.length; _gi++) {
      if (Math.hypot(_wx - _gatePosList[_gi][0], _wz - _gatePosList[_gi][1]) < 8.0) return false;
    }
    return true;
  };
  let _hqWaypoints = [];
  for (let _wi = 0; _wi < _worldTerraces.length; _wi++) {
    let _wt = _worldTerraces[_wi];
    let _wx = Math.floor((_wt.minX + _wt.maxX) * 0.5);
    let _wz = Math.floor((_wt.minZ + _wt.maxZ) * 0.5);
    if (_isClearOfGates(_wx, _wz)) {
      _hqWaypoints.push([_wx, _wt.terrace_y + 1, _wz]);
    }
  }
  for (let _pi = 0; _pi < _worldPoly.length; _pi++) {
    let _vx = _worldPoly[_pi][0];
    let _vz = _worldPoly[_pi][1];
    let _inX = Math.floor(_cx + (_vx - _cx) * 0.72);
    let _inZ = Math.floor(_cz + (_vz - _cz) * 0.72);
    if (_isClearOfGates(_inX, _inZ)) {
      _hqWaypoints.push([_inX, _sb_queryBaseTerraceY(_sb_p, _inX, _inZ, _cy) + 1, _inZ]);
    }
  }
  let _wpObj = {};
  try {
    let _prevWp = String(_sb_p.getString("sb_patrol_waypoints_json") || "{}");
    if (_prevWp && _prevWp.charAt(0) === "{") _wpObj = JSON.parse(_prevWp) || {};
  } catch (_eWp) { _wpObj = {}; }
  _wpObj.hq = _hqWaypoints;
  _sb_p.putString("sb_patrol_waypoints_json", JSON.stringify(_wpObj));

  let _sallyOffs = [
    { id: "sally_n", face: "north", dx: -9, dz: -_rWall, odx: 0, odz: -3 },
    { id: "sally_s", face: "south", dx: -9, dz: _rWall, odx: 0, odz: 3 },
    { id: "sally_w", face: "west", dx: -_rWall, dz: 9, odx: -3, odz: 0 },
    { id: "sally_e", face: "east", dx: _rWall, dz: -9, odx: 3, odz: 0 }
  ];
  let _sallyNodes = [];
  for (let _si = 0; _si < _sallyOffs.length; _si++) {
    let _sn = _sallyOffs[_si];
    let _sx = _cx + _sn.dx;
    let _sz = _cz + _sn.dz;
    let _sy = _sb_queryBaseTerraceY(_sb_p, _sx, _sz, _cy);
    _sallyNodes.push({
      id: _sn.id,
      face: _sn.face,
      x: _sx,
      y: _sy,
      z: _sz,
      outX: _sx + _sn.odx,
      outY: _sy,
      outZ: _sz + _sn.odz,
      oneWay: true
    });
  }
  _sb_p.putString("sb_sally_ports_json", JSON.stringify(_sallyNodes));

  // 5. Update HQ protection bounds & fire postHqBuild when invoked directly
  try {
    let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    if (_Bridge) {
      _Bridge.setHqProtectionBounds(_ox - 8, _oy - 16, _oz - 8, _ox + _sz[0] + 8, _oy + _sz[1] + 24, _oz + _sz[2] + 8);
    }
  } catch (_eHb) {}

  let _graceUntil = _sb_p.getInt("sb_wall_upgrade_grace_until");
  if (Number(_sb_srv.tickCount) >= _graceUntil && typeof _SB_HOOKS === "object" && Array.isArray(_SB_HOOKS.postHqBuild)) {
    for (let _hi = 0; _hi < _SB_HOOKS.postHqBuild.length; _hi++) {
      try {
        _SB_HOOKS.postHqBuild[_hi](_sb_srv, _sb_lvl, _sb_p, _lv, _sb_getWallRadius(_lv));
      } catch (_ePhb) {}
    }
  }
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

