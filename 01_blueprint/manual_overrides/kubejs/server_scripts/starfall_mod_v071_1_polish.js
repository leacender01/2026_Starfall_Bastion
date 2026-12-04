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
  "tacz:m107": "M107 反器材重狙",
  "tacz:vector45": "Vector .45 衝鋒槍",
  "tacz:p90": "FN P90 防衛衝鋒槍",
  "tacz:rpg7": "RPG-7 火箭筒",
  "tacz:minigun": "M134 六管火神砲",
  // Daffa's Arsenal (DTO) guns & attachments
  "daffas_arsenal:mp5k": "DTO MP5K 緊湊衝鋒槍",
  "daffas_arsenal:hk45_sup": "DTO HK45 消音戰術手槍",
  "daffas_arsenal:g36c": "DTO G36C 卡賓步槍",
  "daffas_arsenal:aksopmod": "DTO AK SOPMOD 改裝步槍",
  "daffas_arsenal:spasi15": "DTO SPAS-15 戰術霰彈槍",
  "daffas_arsenal:hk416_sup": "DTO HK416 消音特戰步槍",
  "daffas_arsenal:g36c_commando": "DTO G36C 突擊特裝版",
  "daffas_arsenal:sg552": "DTO SG552 突擊步槍",
  "daffas_arsenal:hk417": "DTO HK417 重火力戰鬥步槍",
  "daffas_arsenal:nova6": "DTO Nova-6 精準步槍",
  "daffas_arsenal:g36": "DTO MG36 百發班用機槍",
  "daffas_arsenal:rpd": "DTO RPD 百發輕機槍",
  "daffas_arsenal:migraine3": "DTO Migraine-3 .308 重機槍",
  "daffas_arsenal:pego762": "DTO Pego-762 彈鼓機槍",
  "daffas_arsenal:wawan2000": "DTO WA2000 戰術狙擊槍",
  "daffas_arsenal:reflect_redot": "DTO 反射全息紅點瞄具",
  "daffas_arsenal:scope_g36": "DTO G36 戰術倍鏡",
  "daffas_arsenal:laser_regular": "DTO 戰術紅外線雷射",
  "daffas_arsenal:scope_wawan2000": "DTO WA2000 精密高倍鏡",
  // Superb Warfare equipment, ordnance & vehicles
  "superbwarfare:armor_plate": "戰術防彈插板",
  "superbwarfare:barbed_wire": "鐵絲網拒馬",
  "superbwarfare:c4_bomb": "C4 遙控炸藥",
  "superbwarfare:charging_station": "載具充電站",
  "superbwarfare:crowbar": "戰術撬棍（拆解載具）",
  "superbwarfare:detonator": "C4 遠距引爆器",
  "superbwarfare:drone": "戰術偵察／爆破無人機",
  "superbwarfare:heavy_ammo": "重武器通用彈藥箱",
  "superbwarfare:knife": "戰術軍刀",
  "superbwarfare:large_aerial_bomb": "大型航空炸彈",
  "superbwarfare:large_anti_ground_missile": "大型對地飛彈",
  "superbwarfare:large_battery_pack": "大型載具電池組",
  "superbwarfare:large_shell_ap": "大型穿甲砲彈 (AP)",
  "superbwarfare:large_shell_he": "大型高爆砲彈 (HE)",
  "superbwarfare:m18_smoke_grenade": "M18 煙霧手榴彈",
  "superbwarfare:medical_kit": "戰術野戰醫療包",
  "superbwarfare:medium_anti_air_missile": "中型防空飛彈",
  "superbwarfare:medium_anti_ground_missile": "中型對地飛彈",
  "superbwarfare:medium_shell_he": "中型高爆砲彈 (HE)",
  "superbwarfare:monitor": "無人機操控終端",
  "superbwarfare:mortar_shell": "迫擊砲砲彈",
  "superbwarfare:parachute": "戰術降落傘",
  "superbwarfare:repair_tool": "載具維修扳手",
  "superbwarfare:rgo_grenade": "RGO 破片手榴彈",
  "superbwarfare:ru_chest_6b43": "俄軍 6B43 防彈背心",
  "superbwarfare:ru_helmet_6b47": "俄軍 6B47 戰術頭盔",
  "superbwarfare:sandbag": "防禦沙包",
  "superbwarfare:small_rocket": "小型火箭彈",
  "superbwarfare:small_shell_ap": "小型穿甲砲彈 (AP)",
  "superbwarfare:small_shell_he": "小型高爆砲彈 (HE)",
  "superbwarfare:thermal_imaging_goggles": "熱成像戰術護目鏡",
  "superbwarfare:us_chest_iotv": "美軍 IOTV 戰術防彈背心",
  "superbwarfare:us_helmet_pasgt": "美軍 PASGT 防彈頭盔",
  "superbwarfare:vehicle_reset_kit": "載具翻覆重置套件",
  "superbwarfare:sodayo_pick_up_hmg": "重機槍武裝皮卡",
  "superbwarfare:lav_150": "LAV-150 輪式裝甲車",
  "superbwarfare:bmp_2": "BMP-2 步兵戰車",
  "superbwarfare:lav_ad": "LAV-AD 防空裝甲車",
  "superbwarfare:m_1a_2": "M1A2 艾布蘭主戰坦克",
  "superbwarfare:ztz_99a": "ZTZ-99A 主戰坦克",
  "superbwarfare:speedboat": "武裝快艇",
  "superbwarfare:ah_6": "AH-6 小鳥武裝直升機",
  "superbwarfare:mi_28": "Mi-28 浩劫攻擊直升機",
  "superbwarfare:a_10a": "A-10A 雷霆攻擊機",
  "superbwarfare:j_16": "殲-16 多用途戰機",
  "superbwarfare:ac_130h": "AC-130H 空中砲艇",
  "superbwarfare:mortar": "陣地迫擊砲",
  "superbwarfare:tow": "TOW 反坦克飛彈發射架",
  "superbwarfare:hpj_11": "HPJ-11 近迫防空砲",
  "superbwarfare:mk_42": "MK-42 重型艦砲塔",
  // FCP vehicles & support
  "fcp:puma_atgm": "美洲獅反坦克飛彈步兵戰車",
  "fcp:t72av": "T-72AV 反應裝甲主戰坦克",
  "fcp:leopard2a7v": "豹2A7V 終極主戰坦克",
  "fcp:himars": "HIMARS 海馬斯多管火箭車",
  "fcp:littlebird_armed": "小鳥特戰武裝直升機",
  "fcp:ka52": "Ka-52 短吻鱷武裝直升機",
  "fcp:rearm_station": "野戰載具整補站",
  // CelesTech materials & tech modules
  "celestech:steel_ingot": "精煉鋼錠",
  "celestech:steel_plate": "高強度鋼板",
  "celestech:copper_coil": "高導銅線圈",
  "celestech:silicon": "工業矽晶",
  "celestech:basic_circuit": "基礎電子電路板",
  "celestech:titanium_plate": "航太鈦合金板",
  "celestech:advanced_analysis_chip": "高階分析晶片",
  "celestech:iridium_plate": "銥合金裝甲板",
  "celestech:solar_alloy_plate": "太陽能合金板",
  "celestech:telemetry_chip_1": "軌道遙測晶片",
  "celestech:rocket_part": "火箭推進組件",
  "celestech:neural_visor": "神經戰術護目鏡",
  "celestech:advanced_neural_visor": "進階神經護目鏡",
  "celestech:hyperadvanced_neural_visor": "終極神經戰術護目鏡",
  "celestech:drone_hangar": "防空戰鬥無人機機庫",
  "celestech:weather_shield_chip": "天氣護盾晶片",
  "celestech:stellar_cannon": "恆星軌道砲",
  "celestech:rocket_shipyard": "太空船塢模組",
  "celestech:thermoelectric_generator": "熱電溫差發電機"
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
function _sb_emptyShopHint(_catKey, _p, _pl) {
  let _k = String(_catKey || "").toLowerCase();
  let _wallLv = (_p && typeof _p.getInt === "function") ? Number(_p.getInt("sb_wall_lv")) : 0;
  let _coreLv = (_p && typeof _p.getInt === "function") ? Math.max(1, Number(_p.getInt("sb_core_lv"))) : 1;
  let _gateLv = (_p && typeof _p.getInt === "function") ? Math.max(1, Number(_p.getInt("sb_gate_lv"))) : 1;
  let _powerLv = (_p && typeof _p.getInt === "function") ? Number(_p.getInt("sb_power_lv")) : 0;
  let _armyLv = (_p && typeof _p.getInt === "function") ? Math.max(1, Number(_p.getInt("sb_army_lv"))) : 1;
  let _alv = (_p && typeof _p.getInt === "function") ? Number(_p.getInt("sb_armorer_lv")) : 0;

  if (_k === "core_gates") {
    if (_wallLv < 1) {
      return "§f城門升級與修門要先有圍牆：請先切換到 [1]「§e核心擴建§f」購買 §aLv1 戰術圍牆§f（需 2 鐵幣＋鐵錠×8），這裡就會開放。";
    }
    if (_gateLv >= 4) {
      return "§f城門已升至最高 §aLv4§f；當基地城門或圍牆受損時，這裡會出現緊急修門選項。";
    }
    return "§f下一階城門（Lv" + (_gateLv + 1) + "）需要圍牆先升至 §aLv" + _gateLv + "§f：請切換到 [1]「§e核心擴建§f」升級圍牆。";
  }

  if (_k === "core_expand") {
    if (_wallLv >= 5 && _coreLv >= 5 && _powerLv >= 5 && _armyLv >= 5) {
      return "§a基地核心、圍牆、電網與兵營已全部升至滿級 Lv5！可專注前哨擴編、軍備採購與攻略敵方主堡。";
    }
    if (_wallLv >= 2 && _wallLv < 5 && (_coreLv < _wallLv || _gateLv < _wallLv)) {
      return "§f升 §aLv" + (_wallLv + 1) + " 圍牆§f 前置未齊：需 §e核心 Lv" + _wallLv + "§f（目前 Lv" + _coreLv + "）與 §e城門 Lv" + _wallLv + "§f（目前 Lv" + _gateLv + "，請到 [2] 城門搶修升級）。";
    }
    return "§f目前可購買的擴建項目已全部完成，或需要先提升 §e圍牆／電網／城門§f 來解鎖下一階設施。輸入 §b/bastion guide§f 查看完整解鎖路徑。";
  }

  if (_k === "core_npcs") {
    if (_wallLv < 2) {
      return "§f其餘駐地軍官需 §aLv2 基地圍牆§f 才會開放解鎖（工程師／醫護官／防具商／重裝軍火官）；先在 [1] 核心擴建升到 Lv2 吧！";
    }
    if (_wallLv < 4) {
      return "§f目前階段的軍官皆已解鎖／升滿；把基地圍牆升到 §aLv4§f 將解鎖「§6軍武載具官§f」與槍匠／防具商 Lv3！";
    }
    return "§a所有駐地軍官與設施皆已解鎖並升至最高階！";
  }

  if (_k === "gs_sell") {
    return "§f背包與副手目前沒有可回收的 TaCZ / DTO 槍械。把多餘槍械放在身上主背包再切換至此分頁，即可 60% 軍費折現回收。";
  }

  if (_k === "arm_netherite") {
    if (_alv < 2) {
      return "§f地獄合金重甲需將 §e防具商升至 Lv2§f 才會開放：請先完成 §aLv3 基地圍牆§f，再到司令官 [3]「解鎖設施」用 8 鐵幣＋突變苦力怕碎片×1 升級防具商。";
    }
    return "§f目前防具商 Lv" + _alv + " 的地獄合金品項已無可顯示項目；升至 Lv3 可解鎖附魔滿配神裝。";
  }

  if (_k === "arm_exo") {
    if (_alv < 2) {
      return "§fOritech 動力外骨骼需將 §e防具商升至 Lv2§f 才會開放：請先完成 §aLv3 基地圍牆§f，再到司令官 [3]「解鎖設施」升級防具商。";
    }
    return "§f目前防具商 Lv" + _alv + " 的動力外骨骼品項已無可顯示項目；升至 Lv3 可解鎖高階附魔外骨骼。";
  }

  if (_k.indexOf("tur_guns_") === 0 || _k.indexOf("tur_stats_") === 0 || _k.indexOf("tur_ctrl_") === 0) {
    return "§f找不到對應的砲塔實體（可能已被摧毀或安全回收）。請重新架設砲塔並右鍵開啟管理面板。";
  }

  if (_k.indexOf("outpost_spec_") === 0) {
    return "§f此據點尚未奪還為我方前哨或尚未建成；請先清除據點周邊敵軍完成佔領，再右鍵前哨核心進行駐軍、補給與專精改裝。";
  }

  if (_k.indexOf("ha_") === 0) {
    return "§f重裝軍火分頁目前沒有更多可買項目；升級 §a基地圍牆至 Lv4/Lv5§f 可解鎖反器材重狙、六管火神砲與高階砲塔。";
  }

  if (_k.indexOf("veh_") === 0) {
    return "§f載具軍武分頁需 §a基地圍牆 Lv4§f 解鎖載具官，升至 §aLv5§f 還會額外開放重型主戰坦克與攻擊機！";
  }

  if (_k.indexOf("tech_") === 0) {
    return "§f科技物資分頁目前沒有可用項目；推進 §a圍牆 Lv2～Lv4§f 可解鎖 Tempad、AE2 控制器與 Flux 無線電網。";
  }

  if (_k.indexOf("eng_") === 0) {
    return "§f工程師高階防線（如 MFFS 力場）需 §a基地圍牆 Lv3§f 開放，請先升級基地圍牆。";
  }

  if (_k.indexOf("med_") === 0) {
    return "§f戰地醫護分頁（大型背包等）部分品項需 §a基地圍牆 Lv3～Lv4§f 開放。";
  }

  if (_k.indexOf("qm_") === 0) {
    return "§f軍需官目前沒有可買項目；請確認基地等級或輸入 §b/bastion guide§f 查看解鎖條件。";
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
