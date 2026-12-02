// One-time client keybind conflict cleaner (runs after player joins world, preserves later customizations)
let _sf_kbChecked = false;

ClientEvents.tick(_sf_ev => {
  if (_sf_kbChecked) return;
  try {
    let _sf_MC = Java.loadClass("net.minecraft.client.Minecraft");
    let _sf_mc = _sf_MC.getInstance();
    if (!_sf_mc || !_sf_mc.player || !_sf_mc.options) return;
    _sf_kbChecked = true;

    let _sf_markerPath = "config/starfall_keybinds_v6.json";
    let _sf_existing = null;
    try { _sf_existing = JsonIO.read(_sf_markerPath); } catch (_eRd) {}
    if (_sf_existing && _sf_existing.cleaned !== undefined) return;

    let _sf_Input = Java.loadClass("com.mojang.blaze3d.platform.InputConstants");
    let _sf_KeyMap = Java.loadClass("net.minecraft.client.KeyMapping");
    let _sf_targetMap = {
      "iris.keybind.reload": "key.keyboard.unknown",
      "iris.keybind.shaderPackSelection": "key.keyboard.unknown",
      "iris.keybind.toggleShaders": "key.keyboard.k",
      "key.kubejs.kubedex": "key.keyboard.unknown",
      "key.buildinggadgets2.settings_menu": "key.keyboard.g",
      "key.buildinggadgets2.range": "key.keyboard.unknown",
      "key.buildinggadgets2.anchor": "key.keyboard.unknown",
      "key.buildinggadgets2.undo": "key.keyboard.unknown",
      "key.oritech.augment_screen": "key.keyboard.p",
      "key.socialInteractions": "key.keyboard.unknown",
      "key.tacz.reload.desc": "key.keyboard.r",
      "key.tacz.fire_select.desc": "key.keyboard.x",
      "key.tacz.crawl.desc": "key.keyboard.c",
      "key.tacz.melee.desc": "key.keyboard.v",
      "key.tacz.zoom.desc": "key.keyboard.left.alt",
      "key.tacz.refit.desc": "key.keyboard.z",
      "key.tacz.inspect.desc": "key.keyboard.h",
      "key.tacz.interact.desc": "key.keyboard.f",
      "key.swapOffhand": "key.keyboard.o",
      "key.sophisticatedbackpacks.open_backpack": "key.keyboard.b",
      "key.sophisticatedbackpacks.inventory_interaction": "key.keyboard.unknown",
      "key.lightmanscurrency.open_wallet": "key.keyboard.left.bracket",
      "key.lightmanscurrency.portable_atm": "key.keyboard.unknown",
      "gui.xaero_open_map": "key.keyboard.m",
      "gui.xaero_minimap_settings": "key.keyboard.y",
      "gui.xaero_waypoints_key": "key.keyboard.u",
      "gui.xaero_new_waypoint": "key.keyboard.unknown",
      "gui.xaero_enlarge_map": "key.keyboard.unknown",
      "key.ftbchunks.map": "key.keyboard.unknown",
      "key.ftbchunks.minimap.zoomIn": "key.keyboard.unknown",
      "key.ftbchunks.minimap.zoomOut": "key.keyboard.unknown",
      "key.ftbchunks.toggle_minimap": "key.keyboard.unknown",
      "key.ftbchunks.add_waypoint": "key.keyboard.unknown",
      "key.ftbchunks.waypoint_manager": "key.keyboard.unknown",
      "key.recruits.command_screen_key": "key.keyboard.i",
      "key.recruits.map_screen_key": "key.keyboard.unknown",
      "key.recruits.team_screen_key": "key.keyboard.unknown",
      "key.curios.open.desc": "key.keyboard.unknown",
      "key.guideme.guide": "key.keyboard.unknown",
      "key.saveToolbarActivator": "key.keyboard.unknown",
      "key.loadToolbarActivator": "key.keyboard.unknown",
      "key.securitycraft.cameraEmitRedstone": "key.keyboard.unknown",
      "key.securitycraft.setDefaultViewingDirection": "key.keyboard.unknown",
      "key.superbwarfare.reload": "key.keyboard.unknown",
      "key.superbwarfare.fire_mode": "key.keyboard.unknown",
      "key.superbwarfare.interact": "key.keyboard.unknown",
      "key.superbwarfare.melee": "key.keyboard.unknown",
      "key.superbwarfare.edit_mode": "key.keyboard.unknown",
      "key.superbwarfare.config": "key.keyboard.unknown",
      "key.superbwarfare.breath": "key.keyboard.unknown",
      "key.superbwarfare.toggle_tactical_map": "key.keyboard.unknown",
      "key.celestech.ver": "key.keyboard.f9",
      "key.celestech.ver_mundo": "key.keyboard.f10",
      "key.celestech.visor_prospectar": "key.keyboard.unknown",
      "key.celestech.visor_alternar": "key.keyboard.unknown",
      "key.celestech.ensamblador_girar": "key.keyboard.unknown",
      "key.celestech.ensamblador_biblioteca": "key.keyboard.unknown",
      "key.celestech.implante_sobremarcha": "key.keyboard.j",
      "key.celestech.implante_bolsillo": "key.keyboard.unknown",
      "key.celestech.implante_impulso": "key.keyboard.unknown",
      "key.celestech.implante_modo": "key.keyboard.unknown",
      "key.corpse.death_history": "key.keyboard.unknown",
      "key.gd656killicon.open_scoreboard": "key.keyboard.unknown"
    };

    let _sf_mappings = _sf_mc.options.keyMappings;
    let _sf_changed = 0;
    for (let _i = 0; _i < _sf_mappings.length; _i++) {
      let _km = _sf_mappings[_i];
      let _name = String(_km.getName());
      if (_sf_targetMap.hasOwnProperty(_name)) {
        let _keyStr = _sf_targetMap[_name];
        let _keyObj = _sf_Input.getKey(_keyStr);
        _km.setKey(_keyObj);
        _sf_changed++;
      }
    }
    _sf_KeyMap.resetMapping();
    _sf_mc.options.save();

    JsonIO.write(_sf_markerPath, { cleaned: _sf_changed, version: 5 });

    let _sf_Comp = Java.loadClass("net.minecraft.network.chat.Component");
    _sf_mc.player.displayClientMessage(_sf_Comp.literal("§a[星殞按鍵最佳化] §f已調整拿槍互動為 §eF 鍵§f、換副手為 §bO 鍵§f，並解除光影 R/O、KubeJS、Oritech 與 Tab 衝突（共 " + _sf_changed + " 項）！"), false);
  } catch (_sf_e) {
    console.warn("[StarfallBastion] Keybind cleanup warning: " + _sf_e);
  }
});
