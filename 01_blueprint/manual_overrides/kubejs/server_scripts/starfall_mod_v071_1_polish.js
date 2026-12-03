// Priority: 1
// Starfall Bastion v0.71.1 UX Polish: zero raw item-ID leaks in player-facing messages

const _SB_ZH_ITEM_NAMES = {
  // Orbital ore export candidates
  "minecraft:raw_iron": "粗鐵",
  "minecraft:iron_ingot": "鐵錠",
  "minecraft:coal": "煤炭",
  "minecraft:raw_copper": "粗銅",
  "oritech:raw_nickel": "粗鎳",
  "oritech:raw_platinum": "粗鉑",
  // Turret gun loadouts
  "tacz:glock_17": "Glock 17 手槍",
  "tacz:ump45": "UMP45 衝鋒槍",
  "tacz:spas_12": "SPAS-12 霰彈槍",
  "tacz:hk_mp5a5": "HK MP5A5 衝鋒槍",
  "tacz:m4a1": "M4A1 卡賓步槍",
  "tacz:ak47": "AK-47 突擊步槍",
  "tacz:hk416d": "HK416D 戰術步槍",
  "tacz:scar_l": "SCAR-L 突擊步槍",
  "tacz:aug": "Steyr AUG 無托步槍",
  "tacz:aa12": "AA-12 連發霰彈槍",
  "tacz:rpk": "RPK 班用機槍",
  "tacz:m249": "M249 輕機槍",
  "tacz:sks_tactical": "SKS 戰術射手步槍",
  "tacz:m700": "M700 精準狙擊槍",
  "tacz:scar_h": "SCAR-H 重型戰鬥步槍",
  "tacz:ai_awp": "AI AWP 精密狙擊槍",
  "tacz:m107": "M107 反器材重狙"
};

/** Return a Traditional Chinese display name for a registry/gun id; never returns a raw "ns:path" string. */
function _sb_zhItemName(_id) {
  let _key = String(_id || "").trim();
  if (_SB_ZH_ITEM_NAMES[_key]) return _SB_ZH_ITEM_NAMES[_key];
  let _path = _key.indexOf(":") >= 0 ? _key.substring(_key.indexOf(":") + 1) : _key;
  return _path.replace(/_/g, " ").toUpperCase();
}

/** Traditional Chinese label for a difficulty key (relaxed/standard/nightmare/apocalypse). */
function _sb_diffZh(_d) {
  let _k = String(_d || "standard").toLowerCase();
  let _m = { relaxed: "休閒", standard: "標準", nightmare: "惡夢", apocalypse: "末日" };
  return _m[_k] ? (_m[_k] + "（" + _k + "）") : _k;
}

function _sb_getV0711Summary() {
  return {
    version: "0.71.1",
    pillars: [
      "tw_lang_wave2",
      "zero_raw_id_messages",
      "accurate_hints"
    ]
  };
}
