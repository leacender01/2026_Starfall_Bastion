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

/** Traditional Chinese label for tacz_turrets turret type ids. */
function _sb_turTypeZh(_t) {
  let _k = String(_t || "scrap").toLowerCase();
  let _m = { scrap: "廢鐵", modern: "現代", industrial: "工業", tactical: "戰術" };
  return _m[_k] || _k.toUpperCase();
}

/** Clear, category-specific explanation when a shop tab currently has zero offers. */
function _sb_emptyShopHint(_catKey, _p) {
  let _k = String(_catKey || "");
  let _wallLv = (_p && typeof _p.getInt === "function") ? Number(_p.getInt("sb_wall_lv")) : 0;
  let _gateLv = (_p && typeof _p.getInt === "function") ? Number(_p.getInt("sb_gate_lv")) : 0;
  if (_k === "core_gates") {
    if (_wallLv < 1) return "§f城門升級與修門要先有圍牆：請到司令官「§e核心擴建§f」分頁購買 §aLv1 戰術圍牆§f，這裡就會開放。";
    if (_gateLv >= 4) return "§f城門已升到最高 §aLv4§f；城門受損時這裡會出現修門選項。";
    return "§f下一階城門需要圍牆等級跟上：請先到「§e核心擴建§f」把圍牆升到 §aLv" + (_gateLv + 1) + "§f。";
  }
  if (_k === "core_expand") {
    return "§f核心與圍牆已全部升滿，或需要先升另一邊：§e核心等級不能超過圍牆、圍牆也要核心與城門跟上§f。";
  }
  return "§f這個分頁目前沒有可買項目：可能已全部解鎖，或需要更高的基地／商人等級。輸入 §b/bastion guide§f 查看解鎖條件。";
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
