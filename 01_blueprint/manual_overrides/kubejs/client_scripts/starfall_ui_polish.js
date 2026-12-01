// Auto-dismiss Enhanced Celestials 2 promotional announcement modal on world join
ClientEvents.tick(_sf_ev => {
  try {
    let _sf_Minecraft = Java.loadClass("net.minecraft.client.Minecraft");
    let _sf_mc = _sf_Minecraft.getInstance();
    if (!_sf_mc) return;
    let _sf_scr = _sf_mc.screen;
    if (_sf_scr != null) {
      let _sf_desc = String(_sf_scr);
      let _sf_title = "";
      try {
        _sf_title = String(_sf_scr.getTitle().getString());
      } catch (_sf_t) {}
      if (_sf_desc.indexOf("EC2AnnouncementScreen") !== -1 || _sf_title.indexOf("Enhanced Celestials 2") !== -1) {
        _sf_mc.setScreen(null);
      }
    }
  } catch (_sf_err) {}
});
