// Starfall Bastion Module: Category Shops & Merchant Inventory Guard
// Loaded alphabetically after starfall_bastion_core.js.

var _SB_SHOP_CLS_CACHE = {};
var _SB_SNBT_OFFER_CACHE = {};

function _sb_shopCls(_name) {
  if (typeof _sb_cls === "function") return _sb_cls(_name);
  if (!_SB_SHOP_CLS_CACHE[_name]) {
    _SB_SHOP_CLS_CACHE[_name] = Java.loadClass(_name);
  }
  return _SB_SHOP_CLS_CACHE[_name];
}

function _sb_getCategoryShop(_sb_p, _sb_cat, _sb_pl) {
  let _sb_key = String(_sb_cat || "").toLowerCase();
  let _sb_coreLv = Math.max(1, _sb_p.getInt("sb_core_lv"));
  let _sb_wallLv = Math.max(0, _sb_p.getInt("sb_wall_lv"));
  let _sb_gateLv = Math.max(1, _sb_p.getInt("sb_gate_lv"));
  let _sb_alv = Math.max(0, _sb_p.getInt("sb_armorer_lv"));

  if (_sb_key === "core_expand") {
    let _r = [];
    if (_sb_coreLv < 5 && _sb_wallLv >= _sb_coreLv) {
      let _hpSpec = {
        1: { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", rTag: "sb_refund_iron", hp: 2000 },
        2: { coin: "lightmanscurrency:coin_iron", cnt: 10, mat: "minecraft:redstone", matCnt: 20, matLbl: "紅石×20", rTag: "sb_refund_iron", hp: 3500 },
        3: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:nickel_ingot", matCnt: 16, matLbl: "鎳錠×16", rTag: "sb_refund_gold", hp: 5500 },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 3, mat: "oritech:platinum_ingot", matCnt: 16, matLbl: "鉑錠×16", rTag: "sb_refund_gold", hp: 8000 }
      }[_sb_coreLv] || { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", rTag: "sb_refund_iron", hp: 2000 };
      _r.push('{buy:{id:"' + _hpSpec.coin + '",count:' + _hpSpec.cnt + '},buyB:{id:"' + _hpSpec.mat + '",count:' + _hpSpec.matCnt + '},sell:{id:"minecraft:nether_star",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[核心升級 Lv' + (_sb_coreLv + 1) + '] 血量上限→' + _hpSpec.hp + ' HP (' + _hpSpec.matLbl + ')\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"core_hp",' + _hpSpec.rTag + ':' + _hpSpec.cnt + ',sb_refund_mat:"' + _hpSpec.mat + '",sb_refund_mat_cnt:' + _hpSpec.matCnt + ',sb_refund_mat_label:"' + _hpSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv < 5 && (_sb_wallLv <= 1 || (_sb_coreLv >= _sb_wallLv && _sb_gateLv >= _sb_wallLv))) {
      let _wSpec = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 2, mat: "minecraft:iron_ingot", matCnt: 8, matLbl: "鐵錠×8", rTag: "sb_refund_iron", label: "[基地建設 Lv1] 53x53戰術圍牆+4角樓+4座可修復城門 (鐵錠×8)" },
        1: { coin: "lightmanscurrency:coin_iron", cnt: 6, mat: "minecraft:iron_ingot", matCnt: 24, matLbl: "鐵錠×24", rTag: "sb_refund_iron", label: "[基地擴建 Lv2] 53x53深板岩牆+2F司令部+SW宿舍+B1地堡+4衛隊" },
        2: { coin: "lightmanscurrency:coin_iron", cnt: 14, mat: "mutantmonsters:creeper_shard", matCnt: 1, matLbl: "突變苦力怕碎片×1", rTag: "sb_refund_iron", label: "[基地擴建 Lv3] 73x73外城+尖刺+6衛隊(開重裝軍火・需T2核心)" },
        3: { coin: "lightmanscurrency:coin_gold", cnt: 3, mat: "mutantmonsters:endersoul_hand", matCnt: 1, matLbl: "終界魂手×1", rTag: "sb_refund_gold", label: "[基地擴建 Lv4] 97x97重裝要塞+13x13停機坪+8衛隊(需T3核心)" },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 5, mat: "mutantmonsters:mutant_skeleton_skull", matCnt: 1, matLbl: "突變骷髏頭骨×1", rTag: "sb_refund_gold", label: "[基地擴建 Lv5] 121x121終極要塞(4礦+4發射井+10禁衛・需T4核心)" }
      }[_sb_wallLv] || { coin: "lightmanscurrency:coin_iron", cnt: 6, mat: "minecraft:iron_ingot", matCnt: 24, matLbl: "鐵錠×24", rTag: "sb_refund_iron", label: "[基地擴建] 擴建要塞" };
      _r.push('{buy:{id:"' + _wSpec.coin + '",count:' + _wSpec.cnt + '},buyB:{id:"' + _wSpec.mat + '",count:' + _wSpec.matCnt + '},sell:{id:"minecraft:deepslate_bricks",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _wSpec.label + '\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"wall_gate",' + _wSpec.rTag + ':' + _wSpec.cnt + ',sb_refund_mat:"' + _wSpec.mat + '",sb_refund_mat_cnt:' + _wSpec.matCnt + ',sb_refund_mat_label:"' + _wSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _medLvS = Math.max(_sb_p.getInt("sb_early_med_lv"), _sb_p.getBoolean("sb_early_med_tent") ? 1 : 0);
    if (_medLvS < 3 && (_medLvS === 0 || _sb_wallLv >= (_medLvS + 1))) {
      let _mSpec = {
        0: { cnt: 2, mat: "minecraft:copper_ingot", matCnt: 6, matLbl: "銅錠×6", desc: "[T0建設] 戰地急救站 Lv1 (14m 再生I・銅×6)" },
        1: { cnt: 5, mat: "minecraft:copper_ingot", matCnt: 14, matLbl: "銅錠×14", desc: "[Lv2升級] 戰地急救站 Lv2 (20m 再生I+吸收・銅×14)" },
        2: { cnt: 8, mat: "minecraft:gold_ingot", matCnt: 8, matLbl: "金錠×8", desc: "[Lv3升級] 戰地急救站 Lv3 (28m 再生II+吸收・金×8)" }
      }[_medLvS];
      if (_mSpec) {
        _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:' + _mSpec.cnt + '},buyB:{id:"' + _mSpec.mat + '",count:' + _mSpec.matCnt + '},sell:{id:"minecraft:brewing_stand",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _mSpec.desc + '\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"early_med_tent",sb_refund_iron:' + _mSpec.cnt + ',sb_refund_mat:"' + _mSpec.mat + '",sb_refund_mat_cnt:' + _mSpec.matCnt + ',sb_refund_mat_label:"' + _mSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    let _radLvS = Math.max(_sb_p.getInt("sb_early_radar_lv"), _sb_p.getBoolean("sb_early_watch_radar") ? 1 : 0);
    if (_radLvS < 3 && (_radLvS === 0 || _sb_wallLv >= (_radLvS + 1))) {
      let _rSpec = {
        0: { cnt: 2, mat: "minecraft:iron_ingot", matCnt: 6, matLbl: "鐵錠×6", desc: "[T0建設] 前哨探照雷達塔 Lv1 (48m標記・鐵×6)" },
        1: { cnt: 5, mat: "minecraft:redstone", matCnt: 14, matLbl: "紅石×14", desc: "[Lv2升級] 前哨探照雷達塔 Lv2 (72m廣域標記・紅石×14)" },
        2: { cnt: 9, mat: "oritech:nickel_ingot", matCnt: 10, matLbl: "鎳錠×10", desc: "[Lv3升級] 前哨探照雷達塔 Lv3 (96m+緩速干擾・鎳×10)" }
      }[_radLvS];
      if (_rSpec) {
        _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:' + _rSpec.cnt + '},buyB:{id:"' + _rSpec.mat + '",count:' + _rSpec.matCnt + '},sell:{id:"minecraft:sea_lantern",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _rSpec.desc + '\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"early_watch_radar",sb_refund_iron:' + _rSpec.cnt + ',sb_refund_mat:"' + _rSpec.mat + '",sb_refund_mat_cnt:' + _rSpec.matCnt + ',sb_refund_mat_label:"' + _rSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    if (_sb_wallLv >= 1 && !_sb_p.getBoolean("sb_early_barbed_ring")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:iron_ingot",count:10},sell:{id:"superbwarfare:barbed_wire",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv1防線建設] 鐵絲網外圍拒馬陣 (四門兩翼・鐵×10)\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"early_barbed_ring",sb_refund_iron:3,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:10,sb_refund_mat_label:"鐵錠×10"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _abLvS = Math.max(_sb_p.getInt("sb_early_ammo_lv"), _sb_p.getBoolean("sb_early_ammo_bench") ? 1 : 0);
    if (_sb_wallLv >= 1 && _abLvS < 3) {
      let _abReq = (_abLvS === 0) ? 1 : ((_abLvS === 1) ? 2 : 4);
      if (_sb_wallLv >= _abReq) {
        let _abSpec = {
          0: { cnt: 3, mat: "minecraft:copper_ingot", matCnt: 10, matLbl: "銅錠×10", desc: "[Lv1建設] 彈藥整備作坊 Lv1 (每日9mm/5.56・銅×10)" },
          1: { cnt: 6, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", desc: "[Lv2升級] 彈藥整備作坊 Lv2 (增配7.62mm・鐵×16)" },
          2: { cnt: 10, mat: "oritech:nickel_ingot", matCnt: 12, matLbl: "鎳錠×12", desc: "[Lv3升級] 彈藥整備作坊 Lv3 (增配.338狙擊彈・鎳×12)" }
        }[_abLvS];
        if (_abSpec) {
          _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:' + _abSpec.cnt + '},buyB:{id:"' + _abSpec.mat + '",count:' + _abSpec.matCnt + '},sell:{id:"minecraft:smithing_table",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _abSpec.desc + '\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"early_ammo_bench",sb_refund_iron:' + _abSpec.cnt + ',sb_refund_mat:"' + _abSpec.mat + '",sb_refund_mat_cnt:' + _abSpec.matCnt + ',sb_refund_mat_label:"' + _abSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
        }
      }
    }
    if (_sb_wallLv >= 2 && !_sb_p.getBoolean("sb_ae2_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"minecraft:redstone",count:16},sell:{id:"minecraft:lodestone",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[B1設施 Lv2+] 解鎖預裝自供電 AE2 終端機房 (紅石×16)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"b1_ae2",sb_refund_iron:6,sb_refund_mat:"minecraft:redstone",sb_refund_mat_cnt:16,sb_refund_mat_label:"紅石×16"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _sb_pLv = Math.max(0, _sb_p.getInt("sb_power_lv"));
    if (_sb_pLv < 5 && _sb_wallLv >= (_sb_pLv + 1)) {
      let _pSpecShop = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 2, mat: "minecraft:copper_ingot", matCnt: 8, matLbl: "銅錠×8", rTag: "sb_refund_iron", title: "[建置電網 Lv1] 應急柴油發電站 100kW (開啟供電系統・銅×8)" },
        1: { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:copper_ingot", matCnt: 16, matLbl: "銅錠×16", rTag: "sb_refund_iron", title: "[電力升級 Lv2] 工業渦輪電廠 300kW (基地全體加速)" },
        2: { coin: "lightmanscurrency:coin_iron", cnt: 10, mat: "oritech:nickel_ingot", matCnt: 16, matLbl: "鎳錠×16", rTag: "sb_refund_iron", title: "[電力升級 Lv3] 裂變反應爐 800kW (全軍抗性I)" },
        3: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:platinum_ingot", matCnt: 12, matLbl: "鉑錠×12", rTag: "sb_refund_gold", title: "[電力升級 Lv4] 軌道聚變電網 2000kW (11×9廠房・迅捷I)" },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 4, mat: "oritech:platinum_ingot", matCnt: 20, matLbl: "鉑錠×20", rTag: "sb_refund_gold", title: "[電力升級 Lv5] 星核彭羅斯電網 5000kW (近身電擊+力量I)" }
      }[_sb_pLv] || { coin: "lightmanscurrency:coin_iron", cnt: 2, mat: "minecraft:copper_ingot", matCnt: 8, matLbl: "銅錠×8", rTag: "sb_refund_iron", title: "[電網建置/升級]" };
      _r.push('{buy:{id:"' + _pSpecShop.coin + '",count:' + _pSpecShop.cnt + '},buyB:{id:"' + _pSpecShop.mat + '",count:' + _pSpecShop.matCnt + '},sell:{id:"minecraft:redstone_block",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _pSpecShop.title + '\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"power_grid",' + _pSpecShop.rTag + ':' + _pSpecShop.cnt + ',sb_refund_mat:"' + _pSpecShop.mat + '",sb_refund_mat_cnt:' + _pSpecShop.matCnt + ',sb_refund_mat_label:"' + _pSpecShop.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _sb_armyLv = Math.max(1, _sb_p.getInt("sb_army_lv"));
    if (_sb_armyLv < 5 && _sb_wallLv >= _sb_armyLv) {
      let _aSpecShop = {
        1: { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", rTag: "sb_refund_iron", title: "[兵營軍備 Lv2] 每路3兵/波・換裝PASGT頭盔+IOTV防彈甲 (鐵×16)" },
        2: { coin: "lightmanscurrency:coin_iron", cnt: 8, mat: "oritech:nickel_ingot", matCnt: 10, matLbl: "鎳錠×10", rTag: "sb_refund_iron", title: "[兵營軍備 Lv3] 每路4兵/波・換裝鑽石胸甲+PASGT+連弩 (鎳×10)" },
        3: { coin: "lightmanscurrency:coin_gold", cnt: 1, mat: "oritech:platinum_ingot", matCnt: 10, matLbl: "鉑錠×10", rTag: "sb_refund_gold", title: "[兵營軍備 Lv4] 每路5兵/波・Oritech動力外骨骼+推線鐵傀儡 (鉑×10)" },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 3, mat: "oritech:platinum_ingot", matCnt: 16, matLbl: "鉑錠×16", rTag: "sb_refund_gold", title: "[兵營軍備 Lv5] 每路6兵/波・滿編地獄合金終極禁衛 (鉑×16)" }
      }[_sb_armyLv] || { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 16, matLbl: "鐵錠×16", rTag: "sb_refund_iron", title: "[兵營軍備升級]" };
      _r.push('{buy:{id:"' + _aSpecShop.coin + '",count:' + _aSpecShop.cnt + '},buyB:{id:"' + _aSpecShop.mat + '",count:' + _aSpecShop.matCnt + '},sell:{id:"minecraft:golden_sword",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _aSpecShop.title + '\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"army_upgrade",' + _aSpecShop.rTag + ':' + _aSpecShop.cnt + ',sb_refund_mat:"' + _aSpecShop.mat + '",sb_refund_mat_cnt:' + _aSpecShop.matCnt + ',sb_refund_mat_label:"' + _aSpecShop.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _ae2Lv = Math.max(_sb_p.getInt("sb_ae2_lv"), _sb_p.getBoolean("sb_ae2_unlocked") ? 1 : 0);
    let _sb_pLvC = Math.max(0, _sb_p.getInt("sb_power_lv"));
    if (_ae2Lv === 1 && _sb_wallLv >= 3 && _sb_pLvC >= 2) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:nickel_ingot",count:12},sell:{id:"ae2:quantum_link",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[AE2 Tier 2] 量子傳輸匯流網路＋4×256k 晶元 (礦機直傳B1倉庫・鎳×12)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"ae2_lv2",sb_refund_iron:8,sb_refund_mat:"oritech:nickel_ingot",sb_refund_mat_cnt:12,sb_refund_mat_label:"鎳錠×12"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else if (_ae2Lv === 2 && _sb_wallLv >= 4 && _sb_pLvC >= 3) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:platinum_ingot",count:12},sell:{id:"ae2:wireless_crafting_terminal",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[AE2 Tier 3] 無限量子倉儲＆全員無線合成終端 (10×256k・鉑×12)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"ae2_lv3",sb_refund_gold:2,sb_refund_mat:"oritech:platinum_ingot",sb_refund_mat_cnt:12,sb_refund_mat_label:"鉑錠×12"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _ctDroneLv = Math.max(0, _sb_p.getInt("sb_ct_drone_lv"));
    if (_ctDroneLv < 5 && _sb_wallLv >= 2 && _sb_pLvC >= 1) {
      let _canDrone = (_ctDroneLv < 3) || (_ctDroneLv === 3 && _sb_wallLv >= 3 && _sb_pLvC >= 2) || (_ctDroneLv === 4 && _sb_wallLv >= 4 && _sb_pLvC >= 3);
      if (_canDrone) {
        let _dSpec = {
          0: { coin: "lightmanscurrency:coin_iron", cnt: 4, mat: "minecraft:iron_ingot", matCnt: 12, matLbl: "鐵錠×12", rTag: "sb_refund_iron" },
          1: { coin: "lightmanscurrency:coin_iron", cnt: 8, mat: "minecraft:iron_ingot", matCnt: 20, matLbl: "鐵錠×20", rTag: "sb_refund_iron" },
          2: { coin: "lightmanscurrency:coin_iron", cnt: 12, mat: "oritech:nickel_ingot", matCnt: 12, matLbl: "鎳錠×12", rTag: "sb_refund_iron" },
          3: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:nickel_ingot", matCnt: 16, matLbl: "鎳錠×16", rTag: "sb_refund_gold" },
          4: { coin: "lightmanscurrency:coin_gold", cnt: 3, mat: "oritech:platinum_ingot", matCnt: 12, matLbl: "鉑錠×12", rTag: "sb_refund_gold" }
        }[_ctDroneLv];
        if (_dSpec) {
          _r.push('{buy:{id:"' + _dSpec.coin + '",count:' + _dSpec.cnt + '},buyB:{id:"' + _dSpec.mat + '",count:' + _dSpec.matCnt + '},sell:{id:"celestech:drone_hangar",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[CelesTech 無人機機庫 Lv' + (_ctDroneLv + 1) + '] 防空戰鬥無人機×' + ((_ctDroneLv + 1) * 2) + ' 巡航 (' + _dSpec.matLbl + ')\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"ct_drone_hangar",' + _dSpec.rTag + ':' + _dSpec.cnt + ',sb_refund_mat:"' + _dSpec.mat + '",sb_refund_mat_cnt:' + _dSpec.matCnt + ',sb_refund_mat_label:"' + _dSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
        }
      }
    }
    if (!_sb_p.getBoolean("sb_ct_weather_shield") && _sb_pLvC >= 1) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"minecraft:redstone",count:12},sell:{id:"celestech:weather_shield_chip",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[CelesTech 天氣護盾晶片] 基地 120m 全面免疫末日風暴／酸雨 (紅石×12)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"ct_weather_shield",sb_refund_iron:5,sb_refund_mat:"minecraft:redstone",sb_refund_mat_cnt:12,sb_refund_mat_label:"紅石×12"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (!_sb_p.getBoolean("sb_ct_cannon_built") && _sb_wallLv >= 4 && _sb_pLvC >= 3 && _ae2Lv >= 2 && _sb_p.getBoolean("sb_ct_shipyard_built")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"celestech:stellar_cannon",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[CelesTech 恆星軌道砲] 遠距轟炸摧毀敵方主堡護盾塔 (鉑×16)\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"ct_stellar_cannon",sb_refund_gold:3,sb_refund_mat:"oritech:platinum_ingot",sb_refund_mat_cnt:16,sb_refund_mat_label:"鉑×16"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (!_sb_p.getBoolean("sb_ct_shipyard_built") && _sb_wallLv >= 3 && _sb_pLvC >= 2 && _ae2Lv >= 1) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"minecraft:iron_ingot",count:16},sell:{id:"celestech:rocket_shipyard",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[CelesTech 太空船塢] 解鎖軌道礦產發射輸出合約 (鐵錠×16)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"ct_rocket_shipyard",sb_refund_iron:8,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:16,sb_refund_mat_label:"鐵錠×16"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _mffsLvS = _sb_p.getBoolean("sb_mffs_shield_built") ? Math.max(1, _sb_p.getInt("sb_mffs_lv")) : 0;
    if (_mffsLvS < 5 && _sb_wallLv >= 2 && _sb_pLvC >= 2) {
      let _mffsSpec = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 6, mat: "minecraft:redstone", matCnt: 12, matLbl: "紅石×12", rTag: "sb_refund_iron", hp: 2000 },
        1: { coin: "lightmanscurrency:coin_iron", cnt: 10, mat: "oritech:nickel_ingot", matCnt: 10, matLbl: "鎳錠×10", rTag: "sb_refund_iron", hp: 4000 },
        2: { coin: "lightmanscurrency:coin_gold", cnt: 1, mat: "oritech:nickel_ingot", matCnt: 16, matLbl: "鎳錠×16", rTag: "sb_refund_gold", hp: 7000 },
        3: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:platinum_ingot", matCnt: 12, matLbl: "鉑錠×12", rTag: "sb_refund_gold", hp: 11000 },
        4: { coin: "lightmanscurrency:coin_gold", cnt: 4, mat: "oritech:platinum_ingot", matCnt: 18, matLbl: "鉑錠×18", rTag: "sb_refund_gold", hp: 16000 }
      }[_mffsLvS];
      if (_mffsSpec && (_mffsLvS < 2 || _sb_wallLv >= Math.min(5, _mffsLvS + 1))) {
        _r.push('{buy:{id:"' + _mffsSpec.coin + '",count:' + _mffsSpec.cnt + '},buyB:{id:"' + _mffsSpec.mat + '",count:' + _mffsSpec.matCnt + '},sell:{id:"mffs:projector",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[MFFS 城門力場 Lv' + (_mffsLvS + 1) + '] ' + _mffsSpec.hp + 'HP 優先抗傷＋自動回充 (' + _mffsSpec.matLbl + ')\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"mffs_gate_shield",' + _mffsSpec.rTag + ':' + _mffsSpec.cnt + ',sb_refund_mat:"' + _mffsSpec.mat + '",sb_refund_mat_cnt:' + _mffsSpec.matCnt + ',sb_refund_mat_label:"' + _mffsSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    if (!_sb_p.getBoolean("sb_minefield_built") && _sb_wallLv >= 2) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:iron_ingot",count:8},sell:{id:"securitycraft:claymore",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[SecurityCraft 智慧雷區] 12組零誤傷外門自動反步兵雷 (鐵×8)\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"security_minefield",sb_refund_iron:4,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"鐵錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (!_sb_p.getBoolean("sb_tempad_built") && _sb_wallLv >= 2 && _sb_pLvC >= 1) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"minecraft:copper_ingot",count:12},sell:{id:"tempad:timedoor_projector",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Tempad 時間門網路] 核心/前哨/礦機瞬間調度傳送 (銅×12)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tempad_network",sb_refund_iron:6,sb_refund_mat:"minecraft:copper_ingot",sb_refund_mat_cnt:12,sb_refund_mat_label:"銅錠×12"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _empLvS = Math.max(0, _sb_p.getInt("sb_tech_emp_lv"));
    if (_empLvS < 3 && _sb_wallLv >= (_empLvS + 2) && _sb_pLvC >= (_empLvS + 1)) {
      let _empSpec = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 6, mat: "minecraft:redstone", matCnt: 16, matLbl: "紅石×16", rTag: "sb_refund_iron", title: "[EMP 電磁脈衝塔 Lv1] 34m 敵軍減速+虛弱+電傷 (紅石×16)" },
        1: { coin: "lightmanscurrency:coin_iron", cnt: 12, mat: "oritech:nickel_ingot", matCnt: 12, matLbl: "鎳錠×12", rTag: "sb_refund_iron", title: "[EMP 電磁脈衝塔 Lv2] 48m 強震盪電傷×2 (鎳×12)" },
        2: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:platinum_ingot", matCnt: 12, matLbl: "鉑錠×12", rTag: "sb_refund_gold", title: "[EMP 電磁脈衝塔 Lv3] 64m 廣域高壓EMP癱瘓 (鉑×12)" }
      }[_empLvS];
      if (_empSpec) {
        _r.push('{buy:{id:"' + _empSpec.coin + '",count:' + _empSpec.cnt + '},buyB:{id:"' + _empSpec.mat + '",count:' + _empSpec.matCnt + '},sell:{id:"minecraft:lightning_rod",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _empSpec.title + '\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tech_emp_tower",' + _empSpec.rTag + ':' + _empSpec.cnt + ',sb_refund_mat:"' + _empSpec.mat + '",sb_refund_mat_cnt:' + _empSpec.matCnt + ',sb_refund_mat_label:"' + _empSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    let _refLvS = Math.max(0, _sb_p.getInt("sb_tech_refinery_lv"));
    if (_refLvS < 3 && _sb_wallLv >= (_refLvS + 2) && _sb_pLvC >= (_refLvS + 1)) {
      let _refSpec = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 6, mat: "minecraft:iron_ingot", matCnt: 20, matLbl: "鐵錠×20", rTag: "sb_refund_iron", title: "[自動化工業精煉廠 Lv1] 粗礦自動轉錠 +25% (鐵×20)" },
        1: { coin: "lightmanscurrency:coin_iron", cnt: 12, mat: "oritech:nickel_ingot", matCnt: 12, matLbl: "鎳錠×12", rTag: "sb_refund_iron", title: "[自動化工業精煉廠 Lv2] 雙倍批處理 +50% 產出 (鎳×12)" },
        2: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:platinum_ingot", matCnt: 10, matLbl: "鉑錠×10", rTag: "sb_refund_gold", title: "[自動化工業精煉廠 Lv3] 極限精煉 +100% 雙倍金屬錠 (鉑×10)" }
      }[_refLvS];
      if (_refSpec) {
        _r.push('{buy:{id:"' + _refSpec.coin + '",count:' + _refSpec.cnt + '},buyB:{id:"' + _refSpec.mat + '",count:' + _refSpec.matCnt + '},sell:{id:"minecraft:blast_furnace",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _refSpec.title + '\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tech_refinery",' + _refSpec.rTag + ':' + _refSpec.cnt + ',sb_refund_mat:"' + _refSpec.mat + '",sb_refund_mat_cnt:' + _refSpec.matCnt + ',sb_refund_mat_label:"' + _refSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    let _bioLvS = Math.max(0, _sb_p.getInt("sb_tech_biodome_lv"));
    if (_bioLvS < 3 && _sb_wallLv >= (_bioLvS + 2) && _sb_pLvC >= (_bioLvS + 1)) {
      let _bioSpec = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 6, mat: "minecraft:gold_ingot", matCnt: 10, matLbl: "金錠×10", rTag: "sb_refund_iron", title: "[戰術生體穹頂 Lv1] 42m 全軍迅捷I+飽食力場 (金×10)" },
        1: { coin: "lightmanscurrency:coin_iron", cnt: 12, mat: "oritech:nickel_ingot", matCnt: 10, matLbl: "鎳錠×10", rTag: "sb_refund_iron", title: "[戰術生體穹頂 Lv2] 56m 增補抗性I+急迫I (鎳×10)" },
        2: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:platinum_ingot", matCnt: 12, matLbl: "鉑錠×12", rTag: "sb_refund_gold", title: "[戰術生體穹頂 Lv3] 72m 力量I+再生I複合強化 (鉑×12)" }
      }[_bioLvS];
      if (_bioSpec) {
        _r.push('{buy:{id:"' + _bioSpec.coin + '",count:' + _bioSpec.cnt + '},buyB:{id:"' + _bioSpec.mat + '",count:' + _bioSpec.matCnt + '},sell:{id:"minecraft:beacon",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _bioSpec.title + '\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tech_biodome",' + _bioSpec.rTag + ':' + _bioSpec.cnt + ',sb_refund_mat:"' + _bioSpec.mat + '",sb_refund_mat_cnt:' + _bioSpec.matCnt + ',sb_refund_mat_label:"' + _bioSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    let _artLvS = Math.max(0, _sb_p.getInt("sb_tech_artillery_lv"));
    if (_artLvS < 3 && _sb_wallLv >= (_artLvS + 3) && _sb_pLvC >= (_artLvS + 2)) {
      let _artSpec = {
        0: { coin: "lightmanscurrency:coin_iron", cnt: 12, mat: "oritech:nickel_ingot", matCnt: 14, matLbl: "鎳錠×14", rTag: "sb_refund_iron", title: "[火砲射控雷達 Lv1] 75m 外環自動迫擊砲齊射×1 (鎳×14)" },
        1: { coin: "lightmanscurrency:coin_gold", cnt: 2, mat: "oritech:platinum_ingot", matCnt: 12, matLbl: "鉑錠×12", rTag: "sb_refund_gold", title: "[火砲射控雷達 Lv2] 雙發重迫擊砲齊射×2 (鉑×12)" },
        2: { coin: "lightmanscurrency:coin_gold", cnt: 4, mat: "oritech:platinum_ingot", matCnt: 20, matLbl: "鉑錠×20", rTag: "sb_refund_gold", title: "[火砲射控雷達 Lv3] 終極三聯齊射 42傷精準打擊 (鉑×20)" }
      }[_artLvS];
      if (_artSpec) {
        _r.push('{buy:{id:"' + _artSpec.coin + '",count:' + _artSpec.cnt + '},buyB:{id:"' + _artSpec.mat + '",count:' + _artSpec.matCnt + '},sell:{id:"celestech:star_radar",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _artSpec.title + '\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tech_artillery",' + _artSpec.rTag + ':' + _artSpec.cnt + ',sb_refund_mat:"' + _artSpec.mat + '",sb_refund_mat_cnt:' + _artSpec.matCnt + ',sb_refund_mat_label:"' + _artSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    if (_sb_p.getBoolean("sb_ct_shipyard_built") || _sb_wallLv >= 3) {
      if (!_sb_p.getBoolean("sb_res_miner_double")) {
        _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"celestech:rocket_part",count:2},sell:{id:"celestech:rocket_part",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[軌道研發] 礦機雙倍產量協議 (產出×2・需火箭組件×2)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"res_miner_yield",sb_refund_iron:4,sb_refund_mat:"celestech:rocket_part",sb_refund_mat_cnt:2,sb_refund_mat_label:"火箭組件×2"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
      if (!_sb_p.getBoolean("sb_res_turret_overclock")) {
        _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"celestech:rocket_part",count:2},sell:{id:"celestech:telemetry_chip_1",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[軌道研發] 砲塔超頻演算 (傷害+35%+1目標・需火箭組件×2)\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"res_turret_overclock",sb_refund_iron:4,sb_refund_mat:"celestech:rocket_part",sb_refund_mat_cnt:2,sb_refund_mat_label:"火箭組件×2"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
      if (!_sb_p.getBoolean("sb_res_guard_augments")) {
        _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"celestech:rocket_part",count:2},sell:{id:"celestech:hyperadvanced_neural_visor",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[軌道研發] 衛隊神經強化 (友兵常駐抗性I+迅捷I・需組件×2)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"res_guard_augments",sb_refund_iron:4,sb_refund_mat:"celestech:rocket_part",sb_refund_mat_cnt:2,sb_refund_mat_label:"火箭組件×2"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    let _stShop = (typeof _sb_computeBaseStage === "function") ? _sb_computeBaseStage(_sb_p) : { stage: 1, name: "T0 營地", next: "" };
    let _stageCue = " (階段 " + _stShop.stage + "/10｜下一步: " + _stShop.next + ")";
    return { title: "§6§l[司令官] 核心擴建＆設施" + _stageCue, recipes: _r };
  }

  if (_sb_key === "core_gates") {
    let _r = [];
    if (_sb_wallLv >= 1) {
      if (_sb_gateLv < 4 && _sb_wallLv >= _sb_gateLv) {
        let _gSpec = {
          1: { cnt: 3, mat: "minecraft:iron_ingot", matCnt: 12, matLbl: "鐵錠×12", label: "[城門升級 Lv2] 全基地強化鐵門(含自動近距感應)" },
          2: { cnt: 6, mat: "oritech:nickel_ingot", matCnt: 8, matLbl: "鎳錠×8", label: "[城門升級 Lv3] 全基地 Oritech 科技滑動防爆門" },
          3: { cnt: 10, mat: "oritech:platinum_ingot", matCnt: 8, matLbl: "鉑錠×8", label: "[城門升級 Lv4] 重裝科技防爆門＋最外圍門側鐵尖刺" }
        }[_sb_gateLv] || { cnt: 3, mat: "minecraft:iron_ingot", matCnt: 12, matLbl: "鐵錠×12", label: "[城門升級]" };
        _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:' + _gSpec.cnt + '},buyB:{id:"' + _gSpec.mat + '",count:' + _gSpec.matCnt + '},sell:{id:"minecraft:iron_door",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _gSpec.label + '\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"gate_upgrade",sb_refund_iron:' + _gSpec.cnt + ',sb_refund_mat:"' + _gSpec.mat + '",sb_refund_mat_cnt:' + _gSpec.matCnt + ',sb_refund_mat_label:"' + _gSpec.matLbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
      _r.push('{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"minecraft:bricks",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[工程緊急修復] 一鍵修復破損城門與外圍城牆\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"repair_gates",sb_refund_copper:5}}},maxUses:9999,xp:0,rewardExp:0b}');
      _r.push('{buy:{id:"lightmanscurrency:coin_copper",count:1},sell:{id:"minecraft:anvil",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[全基地總修復] 四門＋電網＋破損方塊統一結算搶修\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"repair_all_base",sb_refund_copper:1}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    return { title: "§6§l[司令官] 城門階級＆緊急修門", recipes: _r };
  }

  if (_sb_key === "core_npcs") {
    let _r = [];
    let _gsLvN = Math.max(0, _sb_p.getInt("sb_gunsmith_lv"));
    if (_gsLvN === 0 && _sb_p.getBoolean("sb_gunsmith_unlocked")) _gsLvN = 1;
    if (_gsLvN === 0) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:iron_ingot",count:8},sell:{id:"minecraft:anvil",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[NPC解鎖] 戰術槍匠官 Lv1 (制式槍械/瞄具/回收賣槍・鐵×8)\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"gunsmith",sb_refund_iron:2,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"鐵錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else if (_gsLvN === 1 && _sb_wallLv >= 2) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"minecraft:iron_ingot",count:16},sell:{id:"minecraft:anvil",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv2升級] 戰術槍匠官→Lv2 (HK416/SCAR-L/MP5/消音倍鏡・鐵×16)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"gunsmith",sb_refund_iron:5,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:16,sb_refund_mat_label:"鐵錠×16"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else if (_gsLvN === 2 && _sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:nickel_ingot",count:8},sell:{id:"minecraft:anvil",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv4升級] 戰術槍匠官→Lv3 (AWP/AUG/SCAR-H/熱像鏡・鎳×8)\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"gunsmith",sb_refund_gold:1,sb_refund_mat:"oritech:nickel_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"鎳錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (!_sb_p.getBoolean("sb_tech_trader_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:8},sell:{id:"minecraft:blast_furnace",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[NPC解鎖] 科技物資商 (礦產收購/幣+礦代工・銅錠×8)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tech_trader",sb_refund_iron:2,sb_refund_mat:"minecraft:copper_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"銅錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 2 && !_sb_p.getBoolean("sb_engineer_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:redstone",count:8},sell:{id:"minecraft:smithing_table",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv2解鎖] 基地工程師＋砲塔台＆雷射礦機 (紅石×8)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"engineer",sb_refund_iron:4,sb_refund_mat:"minecraft:redstone",sb_refund_mat_cnt:8,sb_refund_mat_label:"紅石×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 2 && !_sb_p.getBoolean("sb_medic_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:copper_ingot",count:8},sell:{id:"minecraft:golden_apple",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv2解鎖] 戰地醫護官 (藥水/圖騰/背包・銅錠×8)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"medic_trader",sb_refund_iron:4,sb_refund_mat:"minecraft:copper_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"銅錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_alv === 0 && _sb_wallLv >= 2) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:iron_ingot",count:12},sell:{id:"minecraft:iron_chestplate",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv2解鎖] 防具商 Lv1 (鐵甲/PASGT/鑽甲＆噴射背包・鐵×12)\\",\\"color\\":\\"blue\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"armorer",sb_refund_iron:4,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:12,sb_refund_mat_label:"鐵錠×12"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else if (_sb_alv === 1 && _sb_wallLv >= 3) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"mutantmonsters:creeper_shard",count:1},sell:{id:"minecraft:diamond_chestplate",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv3升級] 防具商→Lv2 (外骨骼＆地獄合金・需突變碎片)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"armorer",sb_refund_iron:8,sb_refund_mat:"mutantmonsters:creeper_shard",sb_refund_mat_cnt:1,sb_refund_mat_label:"突變苦力怕碎片×1"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else if (_sb_alv === 2 && _sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"mutantmonsters:endersoul_hand",count:1},sell:{id:"minecraft:netherite_chestplate",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv4升級] 防具商→Lv3 (保護IV神裝＆終極鞘翅・需終界魂手)\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"armorer",sb_refund_gold:1,sb_refund_mat:"mutantmonsters:endersoul_hand",sb_refund_mat_cnt:1,sb_refund_mat_label:"終界魂手×1"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 2 && !_sb_p.getBoolean("sb_heavy_arms_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:iron_ingot",count:12},sell:{id:"minecraft:emerald",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv2解鎖] 重裝軍火官(步槍/RPG/配件/批發彈藥・鐵×12)\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"heavy_arms",sb_refund_iron:4,sb_refund_mat:"minecraft:iron_ingot",sb_refund_mat_cnt:12,sb_refund_mat_label:"鐵錠×12"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 4 && !_sb_p.getBoolean("sb_vehicle_unlocked")) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:platinum_ingot",count:8},sell:{id:"minecraft:minecart",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[Lv4解鎖] 軍武載具官＆停機坪 (戰車/戰機・鉑錠×8)\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"vehicle",sb_refund_gold:1,sb_refund_mat:"oritech:platinum_ingot",sb_refund_mat_cnt:8,sb_refund_mat_label:"鉑錠×8"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _npcCue = (_sb_wallLv < 2) ? " (Lv2圍牆解鎖工程/醫護/防具/重裝)" : "";
    return { title: "§e§l[司令官] 解鎖駐地軍官＆設施" + _npcCue, recipes: _r };
  }

  if (_sb_key === "core_ops") {
    let _pgTiers = _sb_getPersonalGuardTiers(_sb_pl);
    let _pgCounts = { shieldman: 0, crossbowman: 0, bowman: 0 };
    try {
      if (_sb_pl && _sb_pl.server) {
        _pgCounts = _sb_getPlayerHiredGuards(_sb_pl.server, _sb_pl.server.overworld(), _sb_pl).counts;
      }
    } catch (_eCntOp) {}
    let _pgTag = "防Lv" + _pgTiers.armorLv + "/武Lv" + _pgTiers.weaponLv;
    let _rOps = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:shield",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[招募隨從] 盾衛兵 (各上限2・目前 ' + _pgCounts.shieldman + '/2・' + _pgTag + ')\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_shieldman",sb_refund_iron:2}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:crossbow",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[招募隨從] 連弩兵 (各上限2・目前 ' + _pgCounts.crossbowman + '/2・' + _pgTag + ')\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_crossbowman",sb_refund_iron:2}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:bow",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[招募隨從] 弓箭手 (各上限2・目前 ' + _pgCounts.bowman + '/2・' + _pgTag + ')\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_bowman",sb_refund_iron:2}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    let _aSpecPg = _sb_getPersonalGuardUpgradeSpec("armor", _pgTiers.armorLv);
    if (_aSpecPg) {
      _rOps.push('{buy:{id:"' + _aSpecPg.coin + '",count:' + _aSpecPg.cnt + '},buyB:{id:"' + _aSpecPg.mat + '",count:' + _aSpecPg.matCnt + '},sell:{id:"' + _aSpecPg.item + '",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[個人衛隊防裝 Lv' + _pgTiers.armorLv + '→Lv' + _aSpecPg.nextLv + '] ' + _aSpecPg.desc + ' (' + _aSpecPg.matLabel + ')\\",\\"color\\":\\"blue\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_armor_up",' + _aSpecPg.rTag + ':' + _aSpecPg.cnt + ',sb_refund_mat:"' + _aSpecPg.mat + '",sb_refund_mat_cnt:' + _aSpecPg.matCnt + ',sb_refund_mat_label:"' + _aSpecPg.matLabel + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _wSpecPg = _sb_getPersonalGuardUpgradeSpec("weapon", _pgTiers.weaponLv);
    if (_wSpecPg) {
      _rOps.push('{buy:{id:"' + _wSpecPg.coin + '",count:' + _wSpecPg.cnt + '},buyB:{id:"' + _wSpecPg.mat + '",count:' + _wSpecPg.matCnt + '},sell:{id:"' + _wSpecPg.item + '",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[個人衛隊武器 Lv' + _pgTiers.weaponLv + '→Lv' + _wSpecPg.nextLv + '] ' + _wSpecPg.desc + ' (' + _wSpecPg.matLabel + ')\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"hire_weapon_up",' + _wSpecPg.rTag + ':' + _wSpecPg.cnt + ',sb_refund_mat:"' + _wSpecPg.mat + '",sb_refund_mat_cnt:' + _wSpecPg.matCnt + ',sb_refund_mat_label:"' + _wSpecPg.matLabel + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    _rOps.push(
      '{buy:{id:"lightmanscurrency:coin_copper",count:1},sell:{id:"minecraft:clock",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[測試快進] 推進至夜晚 (1銅幣・可連按跳天)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"skip_to_night"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:10},sell:{id:"lightmanscurrency:coin_iron",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"lightmanscurrency:coin_copper",count:10},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:10},sell:{id:"lightmanscurrency:coin_gold",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:1},sell:{id:"lightmanscurrency:coin_iron",count:10},maxUses:9999,xp:0,rewardExp:0b}'
    );
    return {
      title: "§d§l[司令官] 招募個人衛隊・防裝武器升級・換幣",
      recipes: _rOps
    };
  }

  if (_sb_key === "qm_ammo") {
    return {
      title: "§6§l[軍需官] 彈藥入庫＆手榴彈",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"tacz:ammo",count:64,components:{"minecraft:custom_data":{AmmoId:"tacz:9mm"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"tacz:ammo",count:64,components:{"minecraft:custom_data":{AmmoId:"tacz:45acp"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"tacz:ammo",count:64,components:{"minecraft:custom_data":{AmmoId:"tacz:556x45"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"tacz:ammo",count:48,components:{"minecraft:custom_data":{AmmoId:"tacz:12g"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"tacz:ammo",count:48,components:{"minecraft:custom_data":{AmmoId:"tacz:762x39"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"ballistix:grenadeshrapnel",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"ballistix:grenadeincendiary",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"minecraft:gunpowder",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"tacz:ammo",count:32,components:{"minecraft:custom_data":{AmmoId:"tacz:308"}}},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "qm_defense") {
    return {
      title: "§6§l[軍需官] 維修槌・防彈板・基礎砲塔・防線建材",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"starfall_bastion:repair_hammer",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:6},sell:{id:"superbwarfare:armor_plate",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz_turrets:scrap_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz_turrets:modern_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"spikyspikes:iron_spike",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:6},sell:{id:"superbwarfare:barbed_wire",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"superbwarfare:sandbag",count:16},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  let _gsShopLv = Math.max(1, _sb_p.getInt("sb_gunsmith_lv") || (_sb_p.getBoolean("sb_gunsmith_unlocked") ? 1 : 0));

  if (_sb_key === "gs_guns") {
    let _rg = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[配槍] Glock 17\\",\\"color\\":\\"gray\\"}","minecraft:custom_data":{GunId:"tacz:glock_17",GunCurrentAmmoCount:17,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[衝鋒] UMP45\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"tacz:ump45",GunCurrentAmmoCount:25,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_gsShopLv >= 2) {
      _rg.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[衝鋒 Lv2] HK MP5A5\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{GunId:"tacz:hk_mp5a5",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[衝鋒 Lv2] Vector .45\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{GunId:"tacz:vector45",GunCurrentAmmoCount:25,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_gsShopLv >= 3) {
      _rg.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[衝鋒 Lv3] FN P90\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"tacz:p90",GunCurrentAmmoCount:50,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    _rg.push(
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[霰彈] SPAS-12 (B鍵切泵動)\\",\\"color\\":\\"yellow\\"}","minecraft:custom_data":{GunId:"tacz:spas_12",GunCurrentAmmoCount:5,GunFireMode:"BURST",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
    );
    if (_gsShopLv >= 2) {
      _rg.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[霰彈 Lv2] AA-12 連發霰彈\\",\\"color\\":\\"yellow\\"}","minecraft:custom_data":{GunId:"tacz:aa12",GunCurrentAmmoCount:8,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    _rg.push(
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[步槍] M4A1 制式卡賓\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"tacz:m4a1",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[步槍] AK-47 突擊步槍\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"tacz:ak47",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
    );
    if (_gsShopLv >= 2) {
      _rg.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[步槍 Lv2] HK416D\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"tacz:hk416d",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[步槍 Lv2] SCAR-L\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"tacz:scar_l",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_gsShopLv >= 3) {
      _rg.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[步槍 Lv3] Steyr AUG\\",\\"color\\":\\"light_purple\\"}","minecraft:custom_data":{GunId:"tacz:aug",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[步槍 Lv3] SCAR-H\\",\\"color\\":\\"light_purple\\"}","minecraft:custom_data":{GunId:"tacz:scar_h",GunCurrentAmmoCount:20,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    _rg.push(
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[狙擊] M700 精準步槍\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"tacz:m700",GunCurrentAmmoCount:5,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
    );
    if (_gsShopLv >= 2) {
      _rg.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[狙擊 Lv2] SKS 戰術版\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"tacz:sks_tactical",GunCurrentAmmoCount:10,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_gsShopLv >= 3) {
      _rg.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[狙擊 Lv3] AI AWP\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"tacz:ai_awp",GunCurrentAmmoCount:5,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[機槍 Lv3] RPK 班用機槍\\",\\"color\\":\\"red\\"}","minecraft:custom_data":{GunId:"tacz:rpk",GunCurrentAmmoCount:45,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§e§l[戰術槍匠官 Lv" + _gsShopLv + "] 制式槍械（依槍種分類）", recipes: _rg };
  }

  if (_sb_key === "gs_dto") {
    let _rd = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 手槍] HK45 消音戰術手槍\\",\\"color\\":\\"gray\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:hk45_sup",GunCurrentAmmoCount:17,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 衝鋒] MP5K 緊湊衝鋒槍\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:mp5k",GunCurrentAmmoCount:15,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 霰彈] SPAS-15 戰術霰彈\\",\\"color\\":\\"yellow\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:spasi15",GunCurrentAmmoCount:5,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 步槍] G36C 卡賓步槍\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:g36c",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 步槍] AK SOPMOD 改\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:aksopmod",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_gsShopLv >= 2) {
      _rd.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 步槍 Lv2] G36C 突擊特裝版\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:g36c_commando",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 步槍 Lv2] SG552 突擊步槍\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:sg552",GunCurrentAmmoCount:15,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 步槍 Lv2] HK416 消音特戰版\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:hk416_sup",GunCurrentAmmoCount:30,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 步槍 Lv2] HK417 重火力戰鬥步槍\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:hk417",GunCurrentAmmoCount:20,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 狙擊 Lv2] Nova-6 精準步槍\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:nova6",GunCurrentAmmoCount:20,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_gsShopLv >= 3) {
      _rd.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 狙擊 Lv3] WA2000 戰術狙擊\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"daffas_arsenal:wawan2000",GunCurrentAmmoCount:6,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 機槍 Lv3] MG36 百發班用機槍\\",\\"color\\":\\"light_purple\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:g36",GunCurrentAmmoCount:100,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 機槍 Lv3] RPD 百發輕機槍\\",\\"color\\":\\"red\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:rpd",GunCurrentAmmoCount:100,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 機槍 Lv3] Pego-762 彈鼓機槍\\",\\"color\\":\\"light_purple\\"}","minecraft:custom_data":{GunId:"daffas_arsenal:pego762",GunCurrentAmmoCount:75,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 機槍 Lv3] Migraine-3 .308 重機槍\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"daffas_arsenal:migraine3",GunCurrentAmmoCount:100,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§b§l[戰術槍匠官 Lv" + _gsShopLv + "] DTO 特戰槍械（依槍種分類）", recipes: _rd };
  }

  if (_sb_key === "gs_sights" || _sb_key === "qm_sights") {
    let _rs = [
      '{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[1× 紅點瞄具] Coyote 反射鏡\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{AttachmentId:"tacz:sight_coyote"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:6},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[1× 全息瞄具] EOTech 552\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{AttachmentId:"tacz:sight_552"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[手槍紅點] ACRO P-2\\",\\"color\\":\\"gray\\"}","minecraft:custom_data":{AttachmentId:"tacz:sight_acro_pistol"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[DTO 紅點] 反射全息瞄具\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{AttachmentId:"daffas_arsenal:reflect_redot"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[2-3× 戰術倍鏡] QMK152 輕型倍鏡\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{AttachmentId:"tacz:scope_qmk152"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},buyB:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[4× 戰術倍鏡] ACOG TA31\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{AttachmentId:"tacz:scope_acog_ta31"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[1-6× 步槍倍鏡] LPVO 可變倍鏡\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{AttachmentId:"tacz:scope_lpvo_1_6"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[8× 狙擊倍鏡] 標準狙擊鏡\\",\\"color\\":\\"yellow\\"}","minecraft:custom_data":{AttachmentId:"tacz:scope_standard_8x"}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_gsShopLv >= 2) {
      _rs.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 DTO倍鏡] G36 戰術倍鏡\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{AttachmentId:"daffas_arsenal:scope_g36"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_gsShopLv >= 3) {
      _rs.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv3 熱成像] REAP-IR 熱感瞄具\\",\\"color\\":\\"light_purple\\"}","minecraft:custom_data":{AttachmentId:"tacz:scope_reap_ir"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv3 DTO狙鏡] WA2000 精密高倍鏡\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{AttachmentId:"daffas_arsenal:scope_wawan2000"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§e§l[戰術槍匠官 Lv" + _gsShopLv + "] 光學瞄具・倍鏡・熱感", recipes: _rs };
  }

  if (_sb_key === "gs_mods") {
    let _rm = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[輕型擴容] 手槍/衝鋒二階彈匣\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{AttachmentId:"tacz:light_extended_mag_2"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[霰彈擴容] 二階霰彈加長彈倉\\",\\"color\\":\\"yellow\\"}","minecraft:custom_data":{AttachmentId:"tacz:shotgun_extended_mag_2"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[輕型槍托] 機動戰術槍托\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{AttachmentId:"tacz:oem_stock_light"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:gun_smith_table",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_gsShopLv >= 2) {
      _rm.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 戰術消音] KAC QD 滅音器\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{AttachmentId:"tacz:muzzle_silencer_knight_qd"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 衝鋒消音] Phantom S1 滅音器\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{AttachmentId:"tacz:muzzle_silencer_phantom_s1"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 制退器] 三叉戟補償器\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{AttachmentId:"tacz:muzzle_compensator_trident"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 霰彈喉縮] 精準集束收口\\",\\"color\\":\\"yellow\\"}","minecraft:custom_data":{AttachmentId:"tacz:muzzle_choke_sg"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 握把] 軍用垂直握把\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{AttachmentId:"tacz:grip_vertical_military"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 雷射] PEQ-15 指示器\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{AttachmentId:"tacz:laser_peq15"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 DTO雷射] 戰術紅外雷射\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{AttachmentId:"daffas_arsenal:laser_regular"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 彈匣] 二階擴容彈匣\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{AttachmentId:"tacz:extended_mag_2"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv2 槍托] 戰術減震槍托\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{AttachmentId:"tacz:oem_stock_tactical"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_gsShopLv >= 3) {
      _rm.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv3 彈匣] 三階頂級擴容彈匣\\",\\"color\\":\\"light_purple\\"}","minecraft:custom_data":{AttachmentId:"tacz:extended_mag_3"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv3 輕彈匣] 手槍/衝鋒三階擴容\\",\\"color\\":\\"light_purple\\"}","minecraft:custom_data":{AttachmentId:"tacz:light_extended_mag_3"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv3 霰彈] 霰彈三階加長彈倉\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{AttachmentId:"tacz:shotgun_extended_mag_3"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv3 狙擊彈匣] 狙擊三階擴容\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{AttachmentId:"tacz:sniper_extended_mag_3"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[Lv3 重槍托] 穩控重型槍托\\",\\"color\\":\\"light_purple\\"}","minecraft:custom_data":{AttachmentId:"tacz:oem_stock_heavy"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§e§l[戰術槍匠官 Lv" + _gsShopLv + "] 槍口・擴容・握把・工作台", recipes: _rm };
  }

  if (_sb_key === "gs_sell") {
    let _rSell = [];
    if (_sb_pl && _sb_pl.inventory) {
      let _seenSell = {};
      let _scanSell = function (_st) {
        let _gid = _sb_extractGunId(_st);
        if (!_gid || _seenSell[_gid]) return;
        _seenSell[_gid] = true;
        let _refundC = _sb_getGunSellValueCopper(_gid);
        let _gName = String(_st.hoverName ? _st.hoverName.string : _gid).replace(/"/g, "").replace(/\\/g, "");
        _rSell.push('{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"minecraft:gold_ingot",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[回收售出] ' + _gName + ' (返還 ' + _refundC + ' 銅)\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_sell_gun:"' + _gid + '",sb_sell_refund:' + _refundC + ',sb_sell_name:"' + _gName + '"}}},maxUses:9999,xp:0,rewardExp:0b}');
      };
      for (let _s = 0; _s < 36; _s++) _scanSell(_sb_pl.inventory.getItem(_s));
      _scanSell(_sb_pl.inventory.getItem(40));
    }
    return { title: "§e§l[戰術槍匠官] 回收多餘槍械（60% 軍費折現）", recipes: _rSell };
  }

  if (_sb_key === "qm_tactical") {
    return {
      title: "§6§l[軍需官] 戰術呼叫・口糧・換幣",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:compass",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[呼叫器] 緊急空投補給信標\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_support:"supply"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[呼叫器] 精準空襲誘導彈\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_support:"airstrike"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:recovery_compass",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[呼叫器] 重裝機甲空降信標\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_support:"reinforce"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:6},sell:{id:"superbwarfare:m18_smoke_grenade",count:3,components:{"minecraft:custom_name":"{\\"text\\":\\"[煙霧掩護彈] M18 煙霧手榴彈 ×3\\",\\"color\\":\\"gray\\"}"}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:8},sell:{id:"superbwarfare:rgo_grenade",count:2,components:{"minecraft:custom_name":"{\\"text\\":\\"[戰術手雷] RGO 破片手榴彈 ×2\\",\\"color\\":\\"gold\\"}"}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:c4_bomb",count:4,components:{"minecraft:custom_name":"{\\"text\\":\\"[主堡爆破] C4 遙控炸藥 ×4 (可炸穿主堡牆/砲塔)\\",\\"color\\":\\"red\\",\\"bold\\":true}"}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:detonator",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[C4 引爆器] 遠距遙控引爆器\\",\\"color\\":\\"gold\\",\\"bold\\":true}"}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"minecraft:golden_carrot",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:golden_apple",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:10},sell:{id:"lightmanscurrency:coin_iron",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"lightmanscurrency:coin_copper",count:10},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:10},sell:{id:"lightmanscurrency:coin_gold",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:1},sell:{id:"lightmanscurrency:coin_iron",count:10},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "eng_mining") {
    return {
      title: "§a§l[工程師] 礦機・雷射供電・Pipez物流",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:iron_ingot",count:8},sell:{id:"oritech:deep_drill_block",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"oritech:laser_arm_block",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"oritech:target_designator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:6},sell:{id:"oritech:machine_core_2",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"celestech:thermoelectric_generator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"oritech:small_storage_block",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"pipez:energy_pipe",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"pipez:item_pipe",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"pipez:improved_upgrade",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "eng_fort") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"oritech:tech_door",count:2},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"oritech:hangar_door",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"securitycraft:keypad_door_item",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"securitycraft:reinforced_stone_bricks",count:32},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"securitycraft:reinforced_deepslate_bricks",count:32},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"securitycraft:security_camera",count:2},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"securitycraft:camera_monitor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:2},sell:{id:"minecraft:lightning_rod",count:4},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"mffs:coercion_deriver",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"mffs:fortron_capacitor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"mffs:projector",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"mffs:frequency_card",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"mffs:cube_mode",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"mffs:sphere_mode",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"mffs:scale_module",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§a§l[工程師] 防爆門・監控・MFFS力場", recipes: _r };
  }

  if (_sb_key === "eng_build") {
    return {
      title: "§a§l[工程師] 維修槌・置換藍圖工具・裝甲建材",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"starfall_bastion:repair_hammer",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"buildinggadgets2:gadget_exchanging",count:1,components:{"buildinggadgets2:forge_energy":500000}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"structurize:sceptergold",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"minecraft:deepslate_bricks",count:64},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"oritech:carbon_plating_block",count:32},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:dragon_teeth",count:16},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "ha_weapons") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[重火力] RPG-7 火箭筒\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"tacz:rpg7",GunCurrentAmmoCount:1,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[班用機槍] M249 SAW\\",\\"color\\":\\"gold\\"}","minecraft:custom_data":{GunId:"tacz:m249",GunCurrentAmmoCount:75,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[反器材狙擊] M107 .50BMG\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"tacz:m107",GunCurrentAmmoCount:10,GunFireMode:"SEMI",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 5) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[終極火力] M134 六管火神砲\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{GunId:"tacz:minigun",GunCurrentAmmoCount:100,GunFireMode:"AUTO",HasBulletInBarrel:1b}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    _r.push(
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:c4_bomb",count:8,components:{"minecraft:custom_name":"{\\"text\\":\\"[主堡爆破組] C4 遙控炸藥 ×8\\",\\"color\\":\\"red\\",\\"bold\\":true}"}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:detonator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"ballistix:grenadechemical",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"ballistix:grenadeattractive",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"ballistix:landmine",count:4},maxUses:9999,xp:0,rewardExp:0b}'
    );
    return { title: "§c§l[重裝軍火] 重武器・機槍・手榴彈", recipes: _r };
  }

  if (_sb_key === "ha_ammo") {
    return {
      title: "§c§l[重裝軍火] 軍規大批發彈藥＆火箭彈",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_copper",count:8},sell:{id:"tacz:ammo",count:192,components:{"minecraft:custom_data":{AmmoId:"tacz:556x45"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:ammo",count:128,components:{"minecraft:custom_data":{AmmoId:"tacz:762x39"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:ammo",count:64,components:{"minecraft:custom_data":{AmmoId:"tacz:308"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:ammo",count:32,components:{"minecraft:custom_data":{AmmoId:"tacz:30_06"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:ammo",count:24,components:{"minecraft:custom_data":{AmmoId:"tacz:338"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:ammo",count:24,components:{"minecraft:custom_data":{AmmoId:"tacz:50bmg"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:ammo",count:12,components:{"minecraft:custom_data":{AmmoId:"tacz:40mm"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:ammo",count:6,components:{"minecraft:custom_data":{AmmoId:"tacz:rpg_rocket"}}},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "ha_attachments") {
    return {
      title: "§c§l[重裝軍火] 戰術瞄具・消音・擴容彈匣",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:sight_coyote"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:scope_acog_ta31"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:scope_standard_8x"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:muzzle_silencer_knight_qd"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:muzzle_compensator_trident"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:grip_vertical_military"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:laser_peq15"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz:attachment",count:1,components:{"minecraft:custom_data":{AttachmentId:"tacz:extended_mag_3"}}},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "ha_turrets") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"minecraft:iron_ingot",count:4},sell:{id:"tacz_turrets:industrial_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tacz_turrets:tactical_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"tacz_turrets:laser_designator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ballistix:samturret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ballistix:ciwsturret",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"tacz_turrets:elite_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 5) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:platinum_ingot",count:6},sell:{id:"tacz_turrets:ultimate_turret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:6},sell:{id:"ballistix:laserturret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"oritech:platinum_ingot",count:8},sell:{id:"ballistix:railgunturret",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"ballistix:missiletier3",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ballistix:thermobaric",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"mutantmonsters:mutant_skeleton_skull",count:1},sell:{id:"ballistix:antimatter",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§c§l[重裝軍火] 哨戒砲塔・防空・戰略彈頭", recipes: _r };
  }

  if (_sb_key === "arm_iron") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:us_helmet_pasgt",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:us_chest_iotv",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:ru_helmet_6b47",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:ru_chest_6b43",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:6},sell:{id:"superbwarfare:armor_plate",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:knife",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:iron_leggings",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":2,"minecraft:unbreaking":2}}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:iron_boots",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":2,"minecraft:unbreaking":2}}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_alv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"minecraft:diamond_helmet",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":3,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"minecraft:diamond_chestplate",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":3,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"minecraft:diamond_leggings",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":3,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"minecraft:diamond_boots",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":3,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    } else {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"minecraft:diamond_helmet",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"minecraft:diamond_chestplate",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"minecraft:diamond_leggings",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"minecraft:diamond_boots",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§9§l[防具商] 鐵甲・防彈衣・鑽石護甲", recipes: _r };
  }

  if (_sb_key === "arm_netherite") {
    let _r = [];
    if (_sb_alv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"minecraft:netherite_helmet",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"minecraft:netherite_chestplate",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},sell:{id:"minecraft:netherite_leggings",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"minecraft:netherite_boots",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_alv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"minecraft:netherite_helmet",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3,"minecraft:mending":1}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:12},sell:{id:"minecraft:netherite_chestplate",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3,"minecraft:mending":1}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:10},sell:{id:"minecraft:netherite_leggings",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3,"minecraft:mending":1}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"minecraft:netherite_boots",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3,"minecraft:mending":1}}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§b§l[防具商] 地獄合金重甲 (Lv2+)", recipes: _r };
  }

  if (_sb_key === "arm_exo") {
    let _r = [];
    if (_sb_alv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"oritech:exo_helmet",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"oritech:exo_chestplate",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:3},sell:{id:"oritech:exo_leggings",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"oritech:exo_boots",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_alv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"oritech:exo_helmet",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"oritech:exo_chestplate",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:7},buyB:{id:"oritech:platinum_ingot",count:3},sell:{id:"oritech:exo_leggings",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"oritech:exo_boots",count:1,components:{"minecraft:enchantments":{levels:{"minecraft:protection":4,"minecraft:unbreaking":3}}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§6§l[防具商] Oritech 動力外骨骼 (Lv2+)", recipes: _r };
  }

  if (_sb_key === "arm_gadgets") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"celestech:neural_visor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:iron_ingot",count:6},sell:{id:"oritech:jetpack",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:parachute",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_alv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"celestech:advanced_neural_visor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"oritech:jetpack_elytra",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"superbwarfare:thermal_imaging_goggles",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_alv >= 3) {
      let _hasCtRes = _sb_p.getBoolean("sb_res_miner_double") || _sb_p.getBoolean("sb_res_turret_overclock") || _sb_p.getBoolean("sb_res_guard_augments");
      let _visorIron = _hasCtRes ? 3 : 5;
      let _visorPlat = _hasCtRes ? 1 : 3;
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:' + _visorIron + '},buyB:{id:"oritech:platinum_ingot",count:' + _visorPlat + '},sell:{id:"celestech:hyperadvanced_neural_visor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"oritech:exo_jetpack",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:platinum_ingot",count:6},sell:{id:"oritech:jetpack_exo_elytra",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§b§l[防具商] 噴射背包・降落傘・護目鏡", recipes: _r };
  }

  if (_sb_key === "tech_ores") {
    return {
      title: "§d§l[科技物資] 戰略礦產收購＆輔助礦物 (防跳關)",
      recipes: [
        '{buy:{id:"minecraft:iron_ingot",count:16},sell:{id:"lightmanscurrency:coin_iron",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"minecraft:copper_ingot",count:16},sell:{id:"lightmanscurrency:coin_iron",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"minecraft:redstone",count:16},sell:{id:"lightmanscurrency:coin_iron",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"oritech:nickel_ingot",count:8},sell:{id:"lightmanscurrency:coin_iron",count:3},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"oritech:platinum_ingot",count:4},sell:{id:"lightmanscurrency:coin_iron",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"celestech:steel_ingot",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:quartz",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"minecraft:obsidian",count:8},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "tech_parts") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:iron_ingot",count:4},sell:{id:"celestech:steel_ingot",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:iron_ingot",count:4},sell:{id:"celestech:steel_plate",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:4},sell:{id:"celestech:copper_coil",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"celestech:silicon",count:8},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:redstone",count:4},sell:{id:"celestech:basic_circuit",count:2},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"oritech:biosteel_ingot",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"oritech:fluxite",count:4},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"celestech:titanium_plate",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"celestech:advanced_analysis_chip",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_wallLv >= 4) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"celestech:iridium_plate",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:platinum_ingot",count:4},sell:{id:"celestech:solar_alloy_plate",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§d§l[科技物資] 幣＋礦代工：合金＆星際電路", recipes: _r };
  }

  if (_sb_key === "tech_ae2") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"ae2:charged_certus_quartz_crystal",count:8},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:4},sell:{id:"ae2:sky_stone_block",count:8},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"ae2:fluix_glass_cable",count:16},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ae2:crystal_resonance_generator",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ae2:item_storage_cell_64k",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:2},sell:{id:"minecraft:ender_pearl",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"tempad:timedoor_projector",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},buyB:{id:"minecraft:iron_ingot",count:2},sell:{id:"tempad:location_card",count:2},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},buyB:{id:"minecraft:copper_ingot",count:4},sell:{id:"tempad:chronon_cell",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tempad:chronomark",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"oritech:nickel_ingot",count:2},sell:{id:"tempad:time_steel",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tempad:tempad",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:copper_ingot",count:4},sell:{id:"tempad:card_wallet",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:redstone",count:4},sell:{id:"tempad:location_broadcaster",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_wallLv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ae2:controller",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"ae2:drive",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"minecraft:redstone",count:4},sell:{id:"ae2:crafting_terminal",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tempad:workstation",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"oritech:nickel_ingot",count:4},sell:{id:"tempad:metronome",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_wallLv >= 4) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"fluxnetworks:flux_plug",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"fluxnetworks:flux_point",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"oritech:platinum_ingot",count:2},sell:{id:"tempad:chronon_battery",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§d§l[科技物資] 幣＋礦代工：AE2・Flux・科幻傳送", recipes: _r };
  }

  if (_sb_key === "med_potions") {
    return {
      title: "§a§l[戰地醫護] 強化戰術藥水＆醫療包",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:strong_healing"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:strong_strength"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:long_night_vision"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:long_regeneration"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:long_swiftness"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"minecraft:potion",count:1,components:{"minecraft:potion_contents":{potion:"minecraft:long_fire_resistance"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"fcp:redbull",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:medical_kit",count:2},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "med_gear") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"minecraft:golden_carrot",count:16},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:medical_kit",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:armor_plate",count:16},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_copper",count:35},sell:{id:"minecraft:golden_apple",count:16},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"minecraft:golden_apple",count:32},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"minecraft:enchanted_golden_apple",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"minecraft:totem_of_undying",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"sophisticatedbackpacks:backpack",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[個人自動裝備] 基礎戰術背包 (入背槽)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"bp:backpack"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"sophisticatedbackpacks:iron_backpack",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[個人自動升級] 鐵製擴容背包 (保留原物)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"bp:iron_backpack"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"sophisticatedbackpacks:magnet_upgrade",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[自動裝入背包] 磁鐵吸物升級模組\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"bp_upg:magnet_upgrade"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"sophisticatedbackpacks:feeding_upgrade",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[自動裝入背包] 自動餵食升級 (倒地自動暫停)\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"bp_upg:feeding_upgrade"}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 3) {
      _r.push('{buy:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"sophisticatedbackpacks:diamond_backpack",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[個人自動升級] 鑽石大型背包 (保留原物)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"bp:diamond_backpack"}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    if (_sb_wallLv >= 4) {
      _r.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"sophisticatedbackpacks:netherite_backpack",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[個人自動升級] 地獄合金終極背包 (保留原物)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"bp:netherite_backpack"}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    return { title: "§a§l[戰地醫護] 大包裝金蘋果・個人自動背包升級", recipes: _r };
  }

  if (_sb_key.indexOf("outpost_spec_") === 0) {
    let _opIdxS = parseInt(_sb_key.substring(13), 10);
    if (isNaN(_opIdxS) || _opIdxS < 0) _opIdxS = 0;
    let _opsShop = (typeof _sb_buildWarfrontOutpostList === "function") ? _sb_buildWarfrontOutpostList(_sb_p) : [];
    let _opObj = null;
    for (let _oiS = 0; _oiS < _opsShop.length; _oiS++) {
      if (_opsShop[_oiS].idx === _opIdxS) { _opObj = _opsShop[_oiS]; break; }
    }
    if (!_opObj || _opObj.owner !== "friendly" || !_sb_p.getBoolean("sb_wf_built_" + _opIdxS)) {
      return { title: "§e[前哨站] 據點尚未奪還或未建成", recipes: [] };
    }
    let _mainLv = _sb_p.contains("sb_wf_main_lv_" + _opIdxS) ? Math.max(0, Math.min(4, _sb_p.getInt("sb_wf_main_lv_" + _opIdxS))) : 0;
    let _histMax = _sb_p.contains("sb_wf_max_lv_" + _opIdxS) ? _sb_p.getInt("sb_wf_max_lv_" + _opIdxS) : 0;
    let _gLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_garrison_lv_" + _opIdxS)));
    let _rLv = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_resupply_lv_" + _opIdxS)));
    let _curSp = String(_sb_p.getString("sb_wf_spec_" + _opIdxS) || "");
    let _fortified = Boolean(_sb_p.getBoolean("sb_wf_fortified_" + _opIdxS));
    let _gCostTbl = [
      { coin: "lightmanscurrency:coin_iron", cnt: 3, lbl: "3鐵幣(30銅)", bonus: "每波+1兵/上限+2/立即增援2兵" },
      { coin: "lightmanscurrency:coin_iron", cnt: 6, lbl: "6鐵幣(60銅)", bonus: "每波+2兵/上限+4/精銳盾弩增援2兵" },
      { coin: "lightmanscurrency:coin_gold", cnt: 1, lbl: "1金幣(100銅)", bonus: "每波+3兵/上限+6/增援2兵+專屬鐵傀儡" }
    ];
    let _rCostTbl = [
      { coin: "lightmanscurrency:coin_iron", cnt: 3, lbl: "3鐵幣(30銅)", bonus: "守衛Regen I+補箭/20s補彈+16(限128)+糧食" },
      { coin: "lightmanscurrency:coin_iron", cnt: 6, lbl: "6鐵幣(60銅)", bonus: "守衛Regen I+抗性I/12s補彈+24(限192)+防彈板" },
      { coin: "lightmanscurrency:coin_gold", cnt: 1, lbl: "1金幣(100銅)", bonus: "守衛Regen II/6s全口徑+32(限256)+修載具砲塔" }
    ];
    let _rOp = [];
    if (_mainLv >= 4) {
      _rOp.push('{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"minecraft:beacon",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[前哨主堡擴建] 已滿級 Lv4/4 (前線要塞・9格重坦閘口)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_main_cash:' + _opIdxS + '",sb_desc:"前哨主堡已達最高 Lv4/4：三座附屬建築＋雙砲塔＋9格重坦閘口",sb_prereq:"已滿級 Lv4/4"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else {
      let _nextM = _mainLv + 1;
      let _discM = (_nextM <= _histMax) ? 0.5 : 1.0;
      let _mTbl = [
        null,
        { cash: 40, cashRes: 20, m1: "minecraft:iron_ingot", c1: 16, reqWall: 1, desc: "Lv1 通用野戰前哨（解鎖附屬設施）" },
        { cash: 80, cashRes: 40, m1: "minecraft:iron_ingot", c1: 24, reqWall: 1, desc: "Lv2 強化戰術堡壘（解鎖 4 大專精改裝＋附屬建築）" },
        { cash: 140, cashRes: 70, m1: "celestech:steel_ingot", c1: 16, reqWall: 3, desc: "Lv3 重裝複合據點（需基地T3・雙CBC砲塔）" },
        { cash: 220, cashRes: 110, m1: "celestech:steel_ingot", c1: 24, reqWall: 4, desc: "Lv4 前線要塞（需基地T4・9格重坦閘口）" }
      ];
      let _ms = _mTbl[_nextM];
      let _mCashFe = Math.max(1, Math.round((_ms.cash * _discM) / 10));
      let _mResFe = Math.max(1, Math.round((_ms.cashRes * _discM) / 10));
      let _mResCnt = Math.max(4, Math.ceil(_ms.c1 * _discM));
      let _mDiscLbl = (_discM < 1.0) ? " [重建5折]" : "";
      let _mPrereq = (_ms.reqWall >= 3) ? ("前哨擴建｜需主基地 T" + _ms.reqWall) : "前哨主堡擴建";
      _rOp.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:' + _mCashFe + '},sell:{id:"minecraft:beacon",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[前哨主堡(現金) Lv' + _mainLv + '→Lv' + _nextM + ']' + _mDiscLbl + ' ' + _ms.desc + '\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_main_cash:' + _opIdxS + '",sb_desc:"目前 Lv' + _mainLv + '/4 → ' + _ms.desc + '",sb_prereq:"' + _mPrereq + '"}}},maxUses:1,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:' + _mResFe + '},buyB:{id:"' + _ms.m1 + '",count:' + _mResCnt + '},sell:{id:"minecraft:deepslate_bricks",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[前哨主堡(物資) Lv' + _mainLv + '→Lv' + _nextM + ']' + _mDiscLbl + ' 優惠改用軍工金屬\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_main_res:' + _opIdxS + '",sb_desc:"減半現金搭配 ' + _mResCnt + '×金屬擴建 → ' + _ms.desc + '",sb_prereq:"' + _mPrereq + '（物資方案）"}}},maxUses:1,xp:0,rewardExp:0b}'
      );
    }
    if (_gLv >= 3) {
      _rOp.push('{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"minecraft:shield",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[駐軍擴編] 已滿級 Lv3/3 (專屬重裝機兵協防)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_garrison:' + _opIdxS + '",sb_desc:"前哨駐軍已達最高 Lv3/3：每波 +3 兵、駐軍上限 +6、維持 1 台重裝鐵傀儡",sb_prereq:"已滿級 Lv3/3"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else {
      let _gc = _gCostTbl[_gLv];
      _rOp.push('{buy:{id:"' + _gc.coin + '",count:' + _gc.cnt + '},sell:{id:"minecraft:shield",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[駐軍擴編 Lv' + _gLv + '→Lv' + (_gLv + 1) + '] ' + _gc.bonus + '\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_garrison:' + _opIdxS + '",sb_desc:"目前 Lv' + _gLv + '/3 → 升級後 ' + _gc.bonus + '",sb_prereq:"前哨駐軍擴編｜費用 ' + _gc.lbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_rLv >= 3) {
      _rOp.push('{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"minecraft:chest",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[自動補給站] 已滿級 Lv3/3 (全口徑+載具砲塔維修)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_resupply:' + _opIdxS + '",sb_desc:"前哨自動補給已達最高 Lv3/3：20m 內自動補彈/防彈板/治療守衛並維修載具與砲塔",sb_prereq:"已滿級 Lv3/3"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else {
      let _rc = _rCostTbl[_rLv];
      _rOp.push('{buy:{id:"' + _rc.coin + '",count:' + _rc.cnt + '},sell:{id:"minecraft:chest",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[自動補給站 Lv' + _rLv + '→Lv' + (_rLv + 1) + '] 20m 自動補彈・回血・修甲\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_resupply:' + _opIdxS + '",sb_desc:"目前 Lv' + _rLv + '/3 → 升級後 ' + _rc.bonus + '",sb_prereq:"前哨自動補給｜費用 ' + _rc.lbl + '"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_mainLv >= 2) {
      _rOp.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"tacz_turrets:modern_turret",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + (_curSp === "bunker" ? "[已啟用] " : "[火力掩體] ") + '碳纖碉堡＋自動砲塔\\",\\"color\\":\\"' + (_curSp === "bunker" ? "green" : "red") + '\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_spec:' + _opIdxS + ':bunker",sb_desc:"於前哨構築碳纖鋼鐵碉堡、尖刺與自動供電砲塔",sb_prereq:"前哨四選一專精（目前：' + (_curSp || "未設定") + '）"}}},maxUses:1,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"mffs:projector",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + (_curSp === "medbay" ? "[已啟用] " : "[野戰醫護] ") + '回血防彈板＋戰車維修\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_spec:' + _opIdxS + ':medbay",sb_desc:"於前哨架設防護力場醫護棚：18m 持續回血、補防彈板並修補載具",sb_prereq:"前哨四選一專精（目前：' + (_curSp || "未設定") + '）"}}},maxUses:1,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"ae2:controller",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + (_curSp === "ae2_hub" ? "[已啟用] " : "[AE2前哨] ") + '直連時間門＋無限補彈\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_spec:' + _opIdxS + ':ae2_hub",sb_desc:"於前哨架設 AE2 合成終端與時間門傳送點，供電時 18m 自動量子補彈",sb_prereq:"前哨四選一專精（目前：' + (_curSp || "未設定") + '）"}}},maxUses:1,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"fcp:rearm_station",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + (_curSp === "motor_depot" ? "[已啟用] " : "[裝甲車庫] ") + '重裝補給站＋前線修車\\",\\"color\\":\\"' + (_curSp === "motor_depot" ? "green" : "gold") + '\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_spec:' + _opIdxS + ':motor_depot",sb_desc:"於前哨興建裝甲載具整備庫，加速前線戰車修理與重新裝填",sb_prereq:"前哨四選一專精（目前：' + (_curSp || "未設定") + '）"}}},maxUses:1,xp:0,rewardExp:0b}'
      );
    } else {
      _rOp.push(
        '{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"minecraft:barrier",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[前哨專精已鎖定] 需先將前哨主堡升至 Lv2 以上\\",\\"color\\":\\"gray\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_spec:' + _opIdxS + ':bunker",sb_desc:"Lv2 強化戰術堡壘以上才會解鎖 4 大專精建築改裝（火力掩體/野戰醫護/AE2/裝甲車庫）",sb_prereq:"需前哨 Lv2+（目前 Lv' + _mainLv + '）"}}},maxUses:1,xp:0,rewardExp:0b}'
      );
    }
    if (!_fortified) {
      _rOp.push('{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:steel_block",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[橋頭堡鋼鐵加固] 四角裝甲柱＋探照燈＋沙包牆\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_fortify:' + _opIdxS + '",sb_desc:"加固前哨四隅鋼鐵裝甲防禦塔、雙探照燈與外圍沙包掩體",sb_prereq:"一次性據點加固（3 鐵幣）"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    let _aLvS = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_ammo_lv_" + _opIdxS)));
    let _aStkS = Math.max(0, _sb_p.getInt("sb_wf_ammo_stock_" + _opIdxS));
    let _aMaxS = [0, 120, 220, 360][_aLvS] || 0;
    if (_aLvS >= 3) {
      _rOp.push('{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"superbwarfare:ammo_box",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[彈藥補給站] 已滿級 Lv3/3 (庫存 ' + _aStkS + '/' + _aMaxS + ')\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_ammo_upg_cash:' + _opIdxS + '",sb_desc:"儲備上限 360・每10s +8 庫存・自動補給槍彈與砲塔連發加成",sb_prereq:"已滿級 Lv3/3"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else {
      let _aCashTbl = [
        { coin: "lightmanscurrency:coin_iron", cnt: 3, m1: "minecraft:iron_ingot", c1: 16, m2: "minecraft:gunpowder", c2: 8, desc: "儲備120・解鎖現場買彈(現金/物資)" },
        { coin: "lightmanscurrency:coin_iron", cnt: 6, m1: "minecraft:iron_ingot", c1: 24, m2: "minecraft:gunpowder", c2: 16, desc: "儲備220・10s回4庫存・18m自動補槍彈" },
        { coin: "lightmanscurrency:coin_gold", cnt: 1, m1: "celestech:steel_ingot", c1: 16, m2: "minecraft:gunpowder", c2: 24, desc: "儲備360・10s回8庫存・重型砲彈＆砲塔加成" }
      ];
      let _ac = _aCashTbl[_aLvS];
      _rOp.push(
        '{buy:{id:"' + _ac.coin + '",count:' + _ac.cnt + '},sell:{id:"superbwarfare:ammo_box",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[彈藥站(現金) Lv' + _aLvS + '→Lv' + (_aLvS + 1) + '] ' + _ac.desc + '\\",\\"color\\":\\"gold\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_ammo_upg_cash:' + _opIdxS + '",sb_desc:"目前 Lv' + _aLvS + '/3（庫存 ' + _aStkS + '/' + _aMaxS + '）→ ' + _ac.desc + '",sb_prereq:"前哨彈藥分支（現金方案）"}}},maxUses:1,xp:0,rewardExp:0b}',
        '{buy:{id:"' + _ac.m1 + '",count:' + _ac.c1 + '},buyB:{id:"' + _ac.m2 + '",count:' + _ac.c2 + '},sell:{id:"tacz:ammo_box",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[彈藥站(物資) Lv' + _aLvS + '→Lv' + (_aLvS + 1) + '] 免幣改用鋼鐵火藥升級\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_ammo_upg_res:' + _opIdxS + '",sb_desc:"使用實體軍工材料升級前哨彈藥站 → ' + _ac.desc + '",sb_prereq:"前哨彈藥分支（物資方案）"}}},maxUses:1,xp:0,rewardExp:0b}'
      );
    }
    if (_aLvS >= 1) {
      _rOp.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"tacz:ammo_box",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[即時購彈(現金)] 庫存+120＆補滿手持槍彈\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_ammo_buy_cash:' + _opIdxS + '",sb_desc:"目前庫存 ' + _aStkS + '/' + _aMaxS + '；立即補滿儲備並補充實戰彈藥",sb_prereq:"彈藥站 Lv1+ 專屬（2 鐵幣）"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"minecraft:iron_ingot",count:8},buyB:{id:"minecraft:gunpowder",count:8},sell:{id:"tacz:ammo_box",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[即時購彈(物資)] 8鐵錠+8火藥換庫存+120\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_ammo_buy_res:' + _opIdxS + '",sb_desc:"以 8 鐵錠 + 8 火藥補充 +120 庫存並補滿手持槍彈",sb_prereq:"彈藥站 Lv1+ 專屬（物資方案）"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }

    let _vLvS = Math.max(0, Math.min(3, _sb_p.getInt("sb_wf_veh_depot_lv_" + _opIdxS)));
    let _vCdTickS = Math.max(0, _sb_p.getInt("sb_wf_veh_cd_" + _opIdxS));
    let _nowTickShOp = (_sb_pl && _sb_pl.server) ? Number(_sb_pl.server.tickCount) : 0;
    let _vCdSecS = Math.max(0, Math.ceil((_vCdTickS - _nowTickShOp) / 20));
    if (_vLvS >= 3) {
      _rOp.push('{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"fcp:rearm_station",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[載具維修塢] 已滿級 Lv3/3 (24m快修・重坦部署)\\",\\"color\\":\\"green\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_veh_upg:' + _opIdxS + '",sb_desc:"24m 雙倍快修(+20%/4s)＋FE充電＋8s自動補彈＋可部署重坦",sb_prereq:"已滿級 Lv3/3"}}},maxUses:1,xp:0,rewardExp:0b}');
    } else {
      let _vCostTbl = [
        { b1: "lightmanscurrency:coin_iron", c1: 4, b2: null, c2: 0, desc: "16m 自動修車(+10%/4s)＋FE充電(+15%/4s)" },
        { b1: "lightmanscurrency:coin_iron", c1: 8, b2: null, c2: 0, desc: "8s自動補滿載具彈藥＋解鎖輕型裝甲車部署" },
        { b1: "lightmanscurrency:coin_gold", c1: 1, b2: "lightmanscurrency:coin_iron", c2: 5, desc: "24m 雙倍快修(+20%/4s)＋解鎖重型坦克部署" }
      ];
      let _vc = _vCostTbl[_vLvS];
      let _vBuyB = _vc.b2 ? (',buyB:{id:"' + _vc.b2 + '",count:' + _vc.c2 + '}') : "";
      _rOp.push('{buy:{id:"' + _vc.b1 + '",count:' + _vc.c1 + '}' + _vBuyB + ',sell:{id:"fcp:rearm_station",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[載具維修塢 Lv' + _vLvS + '→Lv' + (_vLvS + 1) + '] ' + _vc.desc + '\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_veh_upg:' + _opIdxS + '",sb_desc:"目前 Lv' + _vLvS + '/3 → 升級後 ' + _vc.desc + '",sb_prereq:"前哨載具維修與整補分支"}}},maxUses:1,xp:0,rewardExp:0b}');
    }
    if (_vLvS >= 2) {
      _rOp.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[前線部署] LAV-150 輕型裝甲車' + (_vCdSecS > 0 ? " (冷卻" + _vCdSecS + "s)" : "") + '\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_veh_deploy_light:' + _opIdxS + '",sb_desc:"交付 LAV-150 裝甲車貨櫃（據點冷卻 180s）",sb_prereq:"載具維修塢 Lv2+ 專屬"}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    if (_vLvS >= 3) {
      _rOp.push('{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"lightmanscurrency:coin_iron",count:8},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[前線重裝] M1A2 重型主戰坦克' + (_vCdSecS > 0 ? " (冷卻" + _vCdSecS + "s)" : "") + '\\",\\"color\\":\\"red\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"outpost_veh_deploy_heavy:' + _opIdxS + '",sb_desc:"交付 M1A2 主戰坦克貨櫃（據點冷卻 180s）",sb_prereq:"載具維修塢 Lv3 專屬"}}},maxUses:9999,xp:0,rewardExp:0b}');
    }
    return { title: "§b§l[前哨建設 " + _opObj.code + " Lv" + _mainLv + "/4] 主堡・駐軍・彈藥・載具・專精", recipes: _rOp };
  }

  if (_sb_key === "med_implants" || _sb_key === "tech_implants") {
    let _rImp = [];
    let _ImpB = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    let _gIntI = function (k) { return _sb_pl ? Math.max(0, Number(_ImpB.getEntityInt(_sb_pl, k) || 0)) : 0; };
    let _impSpecs = [
      { key: "sb_imp_gun_dmg_lv", kind: "imp:gun_dmg", max: 5, icon: "celestech:implante_procesador_neural_3", fbIcon: "minecraft:blaze_powder", label: "[義體火力] 槍械傷害 +12%/階 (目前 +" + (_gIntI("sb_imp_gun_dmg_lv") * 12) + "%)", costs: [20, 40, 70, 110, 160], matFrom: 3, mat: "celestech:telemetry_chip_1", matLbl: "遙測晶片" },
      { key: "sb_imp_hp_lv", kind: "imp:max_hp", max: 5, icon: "celestech:implante_corazon_reforzado_3", fbIcon: "minecraft:golden_apple", label: "[強化心臟] 最大生命 +4 HP/階 (目前 +" + (_gIntI("sb_imp_hp_lv") * 4) + " HP)", costs: [18, 35, 60, 95, 140], matFrom: 4, mat: "celestech:telemetry_chip_1", matLbl: "遙測晶片" },
      { key: "sb_imp_armor_lv", kind: "imp:armor", max: 3, icon: "celestech:implante_placas_subdermicas_3", fbIcon: "minecraft:iron_chestplate", label: "[皮下裝甲] 受傷減免 8%/階 (目前 -" + (_gIntI("sb_imp_armor_lv") * 8) + "%)", costs: [25, 60, 120], matFrom: 2, mat: "celestech:steel_plate", matLbl: "鋼板" },
      { key: "sb_imp_speed_lv", kind: "imp:speed", max: 3, icon: "celestech:implante_servos_pierna_3", fbIcon: "minecraft:feather", label: "[伺服腿部] 移動速度 +6%/階 (目前 +" + (_gIntI("sb_imp_speed_lv") * 6) + "%)", costs: [20, 50, 100], matFrom: 2, mat: "celestech:telemetry_chip_1", matLbl: "遙測晶片" },
      { key: "sb_imp_crit_lv", kind: "imp:crit", max: 3, icon: "celestech:implante_reflejos_3", fbIcon: "minecraft:spyglass", label: "[神經瞄準] 槍械暴擊率 +10%/階・1.5×傷 (目前 " + (_gIntI("sb_imp_crit_lv") * 10) + "%)", costs: [30, 70, 130], matFrom: 2, mat: "celestech:telemetry_chip_1", matLbl: "遙測晶片" },
      { key: "sb_imp_vamp_lv", kind: "imp:vamp", max: 3, icon: "celestech:implante_nanomedicina_3", fbIcon: "minecraft:glistering_melon_slice", label: "[奈米吸血] 槍械命中回血 +0.5/階 (目前 +" + ((_gIntI("sb_imp_vamp_lv") * 0.5).toFixed(1)) + ")", costs: [35, 80, 150], matFrom: 2, mat: "celestech:rocket_part", matLbl: "火箭零件" }
    ];
    for (let _ii = 0; _ii < _impSpecs.length; _ii++) {
      let _sp = _impSpecs[_ii];
      let _cur = Math.min(_sp.max, _gIntI(_sp.key));
      let _iconSt = Item.of(_sp.icon, 1);
      let _useIcon = (_iconSt && !_iconSt.isEmpty()) ? _sp.icon : _sp.fbIcon;
      if (_cur >= _sp.max) {
        _rImp.push('{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"' + _useIcon + '",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _sp.label + ' [已滿級 Lv' + _cur + '/' + _sp.max + ']\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{sb_upgrade:"' + _sp.kind + '",sb_refund_copper:0}}},maxUses:1,xp:0,rewardExp:0b}');
      } else {
        let _costC = _sp.costs[_cur] || 50;
        let _matB = ((_cur + 1) >= _sp.matFrom) ? (',buyB:{id:"' + _sp.mat + '",count:1}') : "";
        let _matTxt = ((_cur + 1) >= _sp.matFrom) ? ("+" + _sp.matLbl) : "";
        _rImp.push('{buy:{id:"lightmanscurrency:coin_copper",count:' + _costC + '}' + _matB + ',sell:{id:"' + _useIcon + '",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _sp.label + ' →Lv' + (_cur + 1) + '/' + _sp.max + (_matTxt ? " (" + _matTxt + ")" : "") + '\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"' + _sp.kind + '",sb_refund_copper:' + _costC + '}}},maxUses:1,xp:0,rewardExp:0b}');
      }
    }
    return { title: "§b§l[CelesTech 義體強化] 槍械火力・生命・機動加乘（永久保留）", recipes: _rImp };
  }

  if (_sb_key.indexOf("tur_") === 0) {
    let _turParts = _sb_key.split("_");
    let _turSub = _turParts[1] || "guns";
    let _turEntId = parseInt(_turParts[_turParts.length - 1], 10);
    let _turEnt = null;
    let _turBridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
    try {
      if (_sb_pl && _sb_pl.server) {
        _turEnt = _sb_pl.server.overworld().getEntity(_turEntId);
      }
    } catch (_eTurLook) {}
    if (!_turEnt || !_turBridge.isPlayerTurret(_turEnt)) {
      return { title: "§c[砲塔系統] 找不到該砲塔實體或已回收", recipes: [] };
    }
    let _tType = String(_turBridge.getTurretTypeId(_turEnt) || "scrap").toLowerCase();
    let _curGun = String(_turBridge.getEntityStr(_turEnt, "sb_tur_gun_id") || "");
    let _dmgLv = Math.max(0, Math.min(5, Number(_turBridge.getEntityInt(_turEnt, "sb_tur_dmg_lv") || 0)));
    let _accLv = Math.max(0, Math.min(5, Number(_turBridge.getEntityInt(_turEnt, "sb_tur_acc_lv") || 0)));
    let _aimLv = Math.max(0, Math.min(5, Number(_turBridge.getEntityInt(_turEnt, "sb_tur_aim_lv") || 0)));
    let _rofLv = Math.max(0, Math.min(5, Number(_turBridge.getEntityInt(_turEnt, "sb_tur_rof_lv") || 0)));
    let _standby = Boolean(_turBridge.getEntityBool(_turEnt, "sb_tur_standby"));
    let _nowTickSh = (_sb_pl && _sb_pl.server) ? Number(_sb_pl.server.tickCount) : 0;
    let _pOn = (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_blackout_until") <= _nowTickSh);

    if (_turSub === "guns") {
      let _turGunsByType = {
        scrap: [
          { gunId: "tacz:glock_17", name: "Glock 17 手槍 (輕型)", reqWall: 0, cost: 8 },
          { gunId: "tacz:ump45", name: "UMP45 衝鋒槍 (連射)", reqWall: 0, cost: 15 },
          { gunId: "tacz:spas_12", name: "SPAS-12 霰彈槍 (近距壓制)", reqWall: 1, cost: 18 },
          { gunId: "tacz:hk_mp5a5", name: "HK MP5A5 衝鋒槍", reqWall: 2, cost: 25 }
        ],
        modern: [
          { gunId: "tacz:ump45", name: "UMP45 衝鋒槍", reqWall: 1, cost: 12 },
          { gunId: "tacz:m4a1", name: "M4A1 卡賓步槍", reqWall: 1, cost: 30 },
          { gunId: "tacz:ak47", name: "AK-47 突擊步槍", reqWall: 1, cost: 30 },
          { gunId: "tacz:hk416d", name: "HK416D 戰術步槍", reqWall: 2, cost: 45 },
          { gunId: "tacz:scar_l", name: "SCAR-L 突擊步槍", reqWall: 2, cost: 45 },
          { gunId: "tacz:aug", name: "Steyr AUG 無托步槍", reqWall: 3, cost: 60 }
        ],
        industrial: [
          { gunId: "tacz:spas_12", name: "SPAS-12 霰彈槍", reqWall: 2, cost: 15 },
          { gunId: "tacz:aa12", name: "AA-12 連發霰彈槍", reqWall: 2, cost: 50 },
          { gunId: "tacz:rpk", name: "RPK 班用機槍", reqWall: 3, cost: 70 },
          { gunId: "tacz:m249", name: "M249 輕機槍", reqWall: 4, cost: 90 }
        ],
        tactical: [
          { gunId: "tacz:sks_tactical", name: "SKS 戰術射手步槍", reqWall: 2, cost: 35 },
          { gunId: "tacz:m700", name: "M700 精準狙擊槍", reqWall: 2, cost: 45 },
          { gunId: "tacz:scar_h", name: "SCAR-H 重型戰鬥步槍", reqWall: 3, cost: 70 },
          { gunId: "tacz:ai_awp", name: "AI AWP 精密狙擊槍", reqWall: 4, cost: 90 },
          { gunId: "tacz:m107", name: "M107 反器材重狙", reqWall: 5, cost: 120 }
        ]
      };
      let _listG = _turGunsByType[_tType] || _turGunsByType.modern;
      let _rTG = [];
      for (let _gi = 0; _gi < _listG.length; _gi++) {
        let _gs = _listG[_gi];
        let _equipped = (_curGun === _gs.gunId);
        let _locked = (_sb_wallLv < _gs.reqWall);
        let _tagTxt = _equipped ? " [已裝配]" : (_locked ? (" [需基地Lv" + _gs.reqWall + "]") : " [無限彈]");
        let _clr = _equipped ? "green" : (_locked ? "red" : "aqua");
        _rTG.push('{buy:{id:"lightmanscurrency:coin_copper",count:' + (_equipped ? 0 : _gs.cost) + '},sell:{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[砲塔配槍] ' + _gs.name + _tagTxt + '\\",\\"color\\":\\"' + _clr + '\\"}","minecraft:custom_data":{GunId:"' + _gs.gunId + '",sb_upgrade:"tur:' + _turEntId + ':gun:' + _gs.gunId + ':' + _gs.reqWall + '"}}},maxUses:9999,xp:0,rewardExp:0b}');
      }
      return { title: "§b§l[" + ((typeof _sb_turTypeZh === "function") ? _sb_turTypeZh(_tType) : _tType.toUpperCase()) + " 砲塔] 選配無限彈藥主砲｜電網:" + (_pOn ? "§a供電中" : "§c斷電停機"), recipes: _rTG };
    }

    if (_turSub === "stats") {
      let _statCosts = [15, 30, 50, 80, 120];
      let _rTS = [
        { k: "dmg", lv: _dmgLv, icon: "minecraft:blaze_rod", nm: "[砲塔傷害 +20%/階] 目前×" + (1.0 + 0.2 * _dmgLv).toFixed(1) },
        { k: "acc", lv: _accLv, icon: "minecraft:spyglass", nm: "[砲塔精準校準] 目前 Lv" + _accLv + "/5" },
        { k: "aim", lv: _aimLv, icon: "minecraft:compass", nm: "[砲塔高速伺服(瞄速)] 目前 Lv" + _aimLv + "/5" },
        { k: "rof", lv: _rofLv, icon: "minecraft:repeater", nm: "[砲塔射速超頻] 目前 Lv" + _rofLv + "/5" }
      ];
      let _outS = [];
      for (let _si = 0; _si < _rTS.length; _si++) {
        let _s = _rTS[_si];
        let _maxed = (_s.lv >= 5);
        let _sc = _maxed ? 0 : _statCosts[_s.lv];
        _outS.push('{buy:{id:"lightmanscurrency:coin_copper",count:' + _sc + '},sell:{id:"' + _s.icon + '",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"' + _s.nm + (_maxed ? " [已滿級]" : " →Lv" + (_s.lv + 1)) + '\\",\\"color\\":\\"' + (_maxed ? "green" : "gold") + '\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tur:' + _turEntId + ':stat:' + _s.k + '"}}},maxUses:9999,xp:0,rewardExp:0b}');
      }
      if (_tType === "scrap") {
        _outS.push('{buy:{id:"lightmanscurrency:coin_copper",count:30},sell:{id:"tacz_turrets:modern_turret",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[座架升級] 廢鐵→制式突擊砲塔 (需基地Lv1)\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tur:' + _turEntId + ':chassis:modern:1"}}},maxUses:1,xp:0,rewardExp:0b}');
      } else if (_tType === "modern") {
        _outS.push('{buy:{id:"lightmanscurrency:coin_copper",count:55},sell:{id:"tacz_turrets:industrial_turret",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[座架改裝] 制式→重火力機槍砲塔 (需基地Lv2)\\",\\"color\\":\\"yellow\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tur:' + _turEntId + ':chassis:industrial:2"}}},maxUses:1,xp:0,rewardExp:0b}');
        _outS.push('{buy:{id:"lightmanscurrency:coin_copper",count:65},sell:{id:"tacz_turrets:tactical_turret",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[座架改裝] 制式→精準戰術狙擊塔 (需基地Lv2)\\",\\"color\\":\\"light_purple\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"tur:' + _turEntId + ':chassis:tactical:2"}}},maxUses:1,xp:0,rewardExp:0b}');
      }
      return { title: "§6§l[" + ((typeof _sb_turTypeZh === "function") ? _sb_turTypeZh(_tType) : _tType.toUpperCase()) + " 砲塔] 火力・準度・瞄速・射速＆座架升級", recipes: _outS };
    }

    // tur_ctrl
    let _eStored = 0;
    try { _eStored = Number(_turEnt.getEnergyStored()); } catch (_eEs) {}
    return {
      title: "§e§l[" + ((typeof _sb_turTypeZh === "function") ? _sb_turTypeZh(_tType) : _tType.toUpperCase()) + " 砲塔] 電量 " + _eStored + " FE｜" + (_standby ? "§e待機省電" : "§a自動警戒"),
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"minecraft:lever",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[切換模式] 當前：' + (_standby ? "待機省電" : "自動開火") + '（點擊切換）\\",\\"color\\":\\"aqua\\"}","minecraft:custom_data":{sb_upgrade:"tur:' + _turEntId + ':toggle"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"minecraft:iron_bars",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[工程修復] 立即恢復砲塔 100% 耐久\\",\\"color\\":\\"green\\"}","minecraft:custom_data":{sb_upgrade:"tur:' + _turEntId + ':repair"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:0},sell:{id:"tacz_turrets:' + _tType + '_turret",count:1,components:{"minecraft:custom_name":"{\\"text\\":\\"[安全打包回收] 取回砲塔（卸除內建槍械防刷）\\",\\"color\\":\\"yellow\\"}","minecraft:custom_data":{sb_upgrade:"tur:' + _turEntId + ':pickup"}}},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  if (_sb_key === "veh_ground") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:crowbar",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:iron_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:sodayo_pick_up_hmg"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:8},buyB:{id:"oritech:nickel_ingot",count:8},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:lav_150"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:nickel_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:bmp_2"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"oritech:nickel_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:lav_ad"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:nickel_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:puma_atgm"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:platinum_ingot",count:8},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:t72av"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:m_1a_2"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:ztz_99a"}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 5) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:leopard2a7v"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:5},buyB:{id:"oritech:platinum_ingot",count:20},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:himars"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§6§l[載具官] 裝甲戰車・主戰坦克・防空車", recipes: _r };
  }

  if (_sb_key === "veh_air") {
    let _r = [
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:drone",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:monitor",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"minecraft:iron_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:speedboat"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:nickel_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:ah_6"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"oritech:nickel_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:littlebird_armed"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"oritech:platinum_ingot",count:10},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:mi_28"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"oritech:platinum_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:a_10a"}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 5) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:ka52"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:5},buyB:{id:"oritech:platinum_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:j_16"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:6},buyB:{id:"oritech:platinum_ingot",count:24},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:ac_130h"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§6§l[載具官] 武裝直升機・戰機・無人機", recipes: _r };
  }

  if (_sb_key === "veh_heavy") {
    return {
      title: "§6§l[載具官] 充電維修・重砲・AP/飛彈軍械",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"starfall_bastion:repair_hammer",count:1,components:{"minecraft:enchantment_glint_override":1b,"minecraft:custom_name":"{\\"text\\":\\"[戰地快速整補] 附近 14m 載具滿血＋滿電\\",\\"color\\":\\"aqua\\",\\"bold\\":true}","minecraft:custom_data":{sb_upgrade:"vehicle_rearm",sb_refund_copper:20}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"starfall_bastion:repair_hammer",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:charging_station",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:large_battery_pack",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:vehicle_reset_kit",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},sell:{id:"fcp:rearm_station",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:mortar"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:1},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:tow"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:2},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:hpj_11"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"lightmanscurrency:coin_iron",count:5},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:mk_42"}}},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:4},sell:{id:"superbwarfare:small_shell_ap",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:3},sell:{id:"superbwarfare:small_shell_he",count:16},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:6},sell:{id:"superbwarfare:medium_shell_he",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:large_shell_ap",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:large_shell_he",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:8},sell:{id:"superbwarfare:small_rocket",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:medium_anti_ground_missile",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"superbwarfare:medium_anti_air_missile",count:4},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:large_anti_ground_missile",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:3},sell:{id:"superbwarfare:large_aerial_bomb",count:2},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_copper",count:5},sell:{id:"superbwarfare:mortar_shell",count:8},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"superbwarfare:heavy_ammo",count:32},maxUses:9999,xp:0,rewardExp:0b}'
      ]
    };
  }

  return null;
}

var _SB_COIN_COPPER_VAL = {
  "lightmanscurrency:coin_copper": 1,
  "lightmanscurrency:coin_iron": 10,
  "lightmanscurrency:coin_gold": 100,
  "lightmanscurrency:coin_emerald": 1000,
  "lightmanscurrency:coin_diamond": 10000,
  "lightmanscurrency:coin_netherite": 100000
};

var _SB_SHOP_TAB_GROUPS = {
  core: [
    { catId: "core_expand", label: "核心擴建" },
    { catId: "core_gates", label: "城門搶修" },
    { catId: "core_npcs", label: "解鎖設施" },
    { catId: "core_ops", label: "隨從招募" }
  ],
  qm: [
    { catId: "qm_ammo", label: "彈藥入庫" },
    { catId: "qm_defense", label: "防彈板建材" },
    { catId: "qm_tactical", label: "戰術偵察" }
  ],
  gs: [
    { catId: "gs_guns", label: "槍械軍火" },
    { catId: "gs_dto", label: "DTO軍火" },
    { catId: "gs_sights", label: "光學瞄具" },
    { catId: "gs_mods", label: "槍口配件" },
    { catId: "gs_sell", label: "回收賣槍" }
  ],
  eng: [
    { catId: "eng_mining", label: "開採礦機" },
    { catId: "eng_fort", label: "要塞防線" },
    { catId: "eng_build", label: "建築工具" }
  ],
  ha: [
    { catId: "ha_weapons", label: "重裝武器" },
    { catId: "ha_ammo", label: "高階彈藥" },
    { catId: "ha_turrets", label: "自動砲塔" }
  ],
  arm: [
    { catId: "arm_iron", label: "現代防甲" },
    { catId: "arm_netherite", label: "地獄合金" },
    { catId: "arm_exo", label: "動力外骨骼" },
    { catId: "arm_gadgets", label: "噴射護具" }
  ],
  tech: [
    { catId: "tech_ores", label: "礦產貿易" },
    { catId: "tech_parts", label: "電網元件" },
    { catId: "tech_ae2", label: "AE2 儲網" }
  ],
  med: [
    { catId: "med_potions", label: "戰地藥劑" },
    { catId: "med_gear", label: "圖騰背包" },
    { catId: "med_implants", label: "義體強化" }
  ],
  veh: [
    { catId: "veh_ground", label: "裝甲戰車" },
    { catId: "veh_air", label: "空軍戰機" },
    { catId: "veh_heavy", label: "重砲飛彈" }
  ]
};

function _sb_getShopTabsForCat(_sb_cat) {
  let _k = String(_sb_cat || "").toLowerCase();
  if (_k.indexOf("outpost_spec_") === 0) {
    return [{ catId: _k, label: "前哨專精改裝" }];
  }
  if (_k.indexOf("tur_") === 0) {
    let _tid = _k.split("_").pop();
    return [
      { catId: "tur_guns_" + _tid, label: "砲塔選槍" },
      { catId: "tur_stats_" + _tid, label: "火力強化" },
      { catId: "tur_ctrl_" + _tid, label: "火控維護" }
    ];
  }
  let _p = _k.split("_")[0];
  return _SB_SHOP_TAB_GROUPS[_p] || [{ catId: _k, label: "商品列表" }];
}

function _sb_sameMaterialOrAlias(_IS, _st, _target) {
  if (!_st || _st.isEmpty() || !_target || _target.isEmpty()) return false;
  if (_IS.isSameItemSameComponents(_st, _target)) return true;
  if (typeof _sb_canonicalPoolItemId !== "function") return false;
  let _idA = String(_st.id || "");
  let _idB = String(_target.id || "");
  if (!_idA || !_idB || _idA === _idB) return false;
  if (_sb_canonicalPoolItemId(_idA) !== _sb_canonicalPoolItemId(_idB)) return false;
  try {
    let _DC = _sb_shopCls("net.minecraft.core.component.DataComponents");
    if (_DC && _target.get(_DC.CUSTOM_NAME) != null) return false;
  } catch (_eAliasCmp) {}
  return true;
}

function _sb_countMatchingItem(_sb_pl, _sb_targetStack) {
  if (!_sb_pl || !_sb_pl.inventory || !_sb_targetStack || _sb_targetStack.isEmpty()) return 0;
  let _IS = _sb_cls("net.minecraft.world.item.ItemStack");
  let _inv = _sb_pl.inventory;
  let _sum = 0;
  for (let _s = 0; _s < 36; _s++) {
    let _st = _inv.getItem(_s);
    if (_sb_sameMaterialOrAlias(_IS, _st, _sb_targetStack)) {
      _sum += Number(_st.count);
    }
  }
  let _off = _inv.getItem(40);
  if (_sb_sameMaterialOrAlias(_IS, _off, _sb_targetStack)) {
    _sum += Number(_off.count);
  }
  try {
    let _srv = _sb_pl.server;
    if (_srv && typeof _sb_ae2CountItem === "function") {
      _sum += _sb_ae2CountItem(_srv.overworld(), _srv.persistentData, _sb_targetStack);
    }
    if (_srv && typeof _sb_sharedPoolCount === "function") {
      _sum += _sb_sharedPoolCount(_srv.overworld(), _srv.persistentData, String(_sb_targetStack.id || ""));
    }
  } catch (_eAeCntS) {}
  return _sum;
}

function _sb_consumeMatchingItem(_sb_pl, _sb_targetStack, _sb_needCount) {
  if (!_sb_pl || !_sb_pl.inventory || !_sb_targetStack || _sb_targetStack.isEmpty() || _sb_needCount <= 0) return true;
  if (_sb_countMatchingItem(_sb_pl, _sb_targetStack) < _sb_needCount) return false;
  let _IS = _sb_cls("net.minecraft.world.item.ItemStack");
  let _inv = _sb_pl.inventory;
  let _rem = _sb_needCount;
  for (let _s = 0; _s < 36 && _rem > 0; _s++) {
    let _st = _inv.getItem(_s);
    if (_sb_sameMaterialOrAlias(_IS, _st, _sb_targetStack)) {
      let _take = Math.min(_rem, Number(_st.count));
      _st.shrink(_take);
      _rem -= _take;
    }
  }
  if (_rem > 0) {
    let _off = _inv.getItem(40);
    if (_sb_sameMaterialOrAlias(_IS, _off, _sb_targetStack)) {
      let _takeO = Math.min(_rem, Number(_off.count));
      _off.shrink(_takeO);
      _rem -= _takeO;
    }
  }
  if (_rem > 0) {
    try {
      let _srv = _sb_pl.server;
      if (_srv && typeof _sb_ae2ConsumeItem === "function") {
        _rem -= _sb_ae2ConsumeItem(_srv.overworld(), _srv.persistentData, _sb_targetStack, _rem);
      }
      if (_rem > 0 && _srv && typeof _sb_sharedPoolConsume === "function") {
        _rem -= _sb_sharedPoolConsume(_srv.overworld(), _srv.persistentData, String(_sb_targetStack.id || ""), _rem);
      }
    } catch (_eAeConsS) {}
  }
  try { _sb_pl.inventoryMenu.broadcastChanges(); } catch (_eBc) {}
  return _rem <= 0;
}

function _sb_countCanFitItem(_sb_pl, _sb_templateStack) {
  if (!_sb_pl || !_sb_pl.inventory || !_sb_templateStack || _sb_templateStack.isEmpty()) return 0;
  let _IS = _sb_shopCls("net.minecraft.world.item.ItemStack");
  let _inv = _sb_pl.inventory;
  let _max = Math.max(1, Number(_sb_templateStack.maxStackSize || 64));
  let _cap = 0;
  for (let _s = 0; _s < 36; _s++) {
    let _st = _inv.getItem(_s);
    if (!_st || _st.isEmpty()) {
      _cap += _max;
    } else if (_IS.isSameItemSameComponents(_st, _sb_templateStack)) {
      _cap += Math.max(0, _max - Number(_st.count));
    }
  }
  return _cap;
}

function _sb_parseSingleItemStack(_sb_srv, _sb_itemTag) {
  let _IS = _sb_shopCls("net.minecraft.world.item.ItemStack");
  if (!_sb_itemTag) return _IS.EMPTY;
  try {
    let _st = _IS.parseOptional(_sb_srv.registryAccess(), _sb_itemTag);
    if (_st && !_st.isEmpty()) return _st;
  } catch (_eParse) {}
  try {
    let _id = String(_sb_itemTag.getString("id") || "");
    let _cnt = Math.max(1, Number(_sb_itemTag.getInt("count") || 1));
    if (_id) return Item.of(_id, _cnt);
  } catch (_eFb) {}
  return _IS.EMPTY;
}

function _sb_parseCachedRecipeTemplate(_sb_srv, _rawSnbt) {
  let _key = String(_rawSnbt || "");
  if (_SB_SNBT_OFFER_CACHE[_key]) return _SB_SNBT_OFFER_CACHE[_key];
  let _TagParser = _sb_shopCls("net.minecraft.nbt.TagParser");
  let _IS = _sb_shopCls("net.minecraft.world.item.ItemStack");
  let _DC = _sb_shopCls("net.minecraft.core.component.DataComponents");
  let _CD = _sb_shopCls("net.minecraft.world.item.component.CustomData");

  let _rTag = _TagParser.parseTag(_key);
  let _buyA = _rTag.contains("buy", 10) ? _rTag.getCompound("buy") : null;
  let _buyB = _rTag.contains("buyB", 10) ? _rTag.getCompound("buyB") : null;
  let _sellT = _rTag.contains("sell", 10) ? _rTag.getCompound("sell") : null;
  if (!_buyA || !_sellT) return null;

  let _sellStack = _sb_parseSingleItemStack(_sb_srv, _sellT);
  if (!_sellStack || _sellStack.isEmpty()) return null;

  let _copperCost = 0;
  let _buyMat1 = _IS.EMPTY;
  let _buyMat2 = _IS.EMPTY;
  let _consumeCostSide = function (_cTag) {
    if (!_cTag) return;
    let _id = String(_cTag.getString("id") || "");
    let _cnt = Math.max(0, Number(_cTag.getInt("count")));
    if (_cnt <= 0) return;
    if (_SB_COIN_COPPER_VAL[_id]) {
      _copperCost += _SB_COIN_COPPER_VAL[_id] * _cnt;
    } else {
      let _mSt = _sb_parseSingleItemStack(_sb_srv, _cTag);
      if (_mSt && !_mSt.isEmpty()) {
        if (_buyMat1.isEmpty()) _buyMat1 = _mSt;
        else if (_buyMat2.isEmpty()) _buyMat2 = _mSt;
      }
    }
  };
  _consumeCostSide(_buyA);
  _consumeCostSide(_buyB);

  let _sellId = String(_sellT.getString("id") || "");
  let _ammoId = "";
  let _upgradeKind = "";
  let _sellGunId = "";
  let _sellRefundCopper = 0;
  let _sellGunName = "";
  let _sbDesc = "";
  let _sbPrereq = "";
  let _gunIdCd = "";
  let _attIdCd = "";
  try {
    let _cd = _sellStack.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
    if (_cd) {
      let _cp = _cd.copyTag();
      if (_cp && _cp.contains("AmmoId")) _ammoId = String(_cp.getString("AmmoId"));
      if (_cp && _cp.contains("GunId")) _gunIdCd = String(_cp.getString("GunId"));
      if (_cp && _cp.contains("AttachmentId")) _attIdCd = String(_cp.getString("AttachmentId"));
      if (_cp && _cp.contains("sb_upgrade")) _upgradeKind = String(_cp.getString("sb_upgrade"));
      if (_cp && _cp.contains("sb_desc")) _sbDesc = String(_cp.getString("sb_desc"));
      if (_cp && _cp.contains("sb_prereq")) _sbPrereq = String(_cp.getString("sb_prereq"));
      if (_cp && _cp.contains("sb_sell_gun")) {
        _sellGunId = String(_cp.getString("sb_sell_gun"));
        _sellRefundCopper = Math.max(1, Number(_cp.getInt("sb_sell_refund") || 10));
        _sellGunName = String(_cp.getString("sb_sell_name") || _sellGunId);
      }
    }
  } catch (_eCd) {}

  let _isVirtualAmmo = (_sellId === "tacz:ammo" && _ammoId.length > 0);
  let _isSellGun = (_sellGunId.length > 0);
  let _isInstantUpgrade = (_upgradeKind.length > 0) || _isSellGun;

  let _dName = String(_sellStack.hoverName.string);
  if ((_isVirtualAmmo && _dName === "Ammo") || _dName.indexOf("tacz") !== -1) {
    _dName = _ammoId.replace("tacz:", "").toUpperCase() + " 虛擬彈藥";
  }
  if (_sellId === "superbwarfare:container") {
    try {
      let _be = _sellStack.getOrDefault(_DC.BLOCK_ENTITY_DATA, _CD.EMPTY);
      if (_be) {
        let _bt = _be.copyTag();
        if (_bt && _bt.contains("EntityType")) {
          let _etRaw = String(_bt.getString("EntityType"));
          let _etZh = (typeof _sb_zhItemName === "function") ? _sb_zhItemName(_etRaw) : _etRaw.replace("superbwarfare:", "").replace("fcp:", "").toUpperCase();
          _dName = "[載具貨櫃] " + _etZh;
        }
      }
    } catch (_eBe) {}
  }

  let _tpl = {
    displayName: _dName,
    sellStack: _sellStack,
    sellCount: Number(_sellStack.count),
    sellMaxStack: Math.max(1, Number(_sellStack.maxStackSize || 64)),
    sellId: _sellId,
    ammoId: _ammoId,
    gunId: _gunIdCd,
    attachmentId: _attIdCd,
    upgradeKind: _upgradeKind,
    sbDesc: _sbDesc,
    sbPrereq: _sbPrereq,
    copperCost: _copperCost,
    buyMat1: _buyMat1,
    buyMat2: _buyMat2,
    isVirtualAmmo: _isVirtualAmmo,
    isInstantUpgrade: _isInstantUpgrade,
    isSellGun: _isSellGun,
    sellGunId: _sellGunId,
    sellRefundCopper: _sellRefundCopper,
    sellGunName: _sellGunName
  };
  _SB_SNBT_OFFER_CACHE[_key] = _tpl;
  return _tpl;
}

function _sb_buildShopInvSnap(_sb_srv, _sb_pl) {
  let _IS = _sb_shopCls("net.minecraft.world.item.ItemStack");
  let _inv = _sb_pl ? _sb_pl.inventory : null;
  let _slots = [];
  let _freeSlots = 0;
  let _byId = {};
  let _canonFn = (typeof _sb_canonicalPoolItemId === "function") ? _sb_canonicalPoolItemId : function (_x) { return String(_x || ""); };
  if (_inv) {
    for (let _s = 0; _s < 36; _s++) {
      let _st = _inv.getItem(_s);
      if (!_st || _st.isEmpty()) {
        _freeSlots++;
      } else {
        let _id = String(_st.id);
        let _cid = _canonFn(_id);
        _slots.push({ id: _id, cid: _cid, st: _st, cnt: Number(_st.count) });
        _byId[_id] = (_byId[_id] || 0) + Number(_st.count);
        if (_cid !== _id) _byId[_cid] = (_byId[_cid] || 0) + Number(_st.count);
      }
    }
    let _off = _inv.getItem(40);
    if (_off && !_off.isEmpty()) {
      let _oid = String(_off.id);
      let _ocid = _canonFn(_oid);
      _slots.push({ id: _oid, cid: _ocid, st: _off, cnt: Number(_off.count), offhand: true });
      _byId[_oid] = (_byId[_oid] || 0) + Number(_off.count);
      if (_ocid !== _oid) _byId[_ocid] = (_byId[_ocid] || 0) + Number(_off.count);
    }
  }
  let _ae2MatCache = {};
  return {
    freeSlots: _freeSlots,
    countMatching: function (_target) {
      if (!_target || _target.isEmpty()) return 0;
      let _tid = String(_target.id);
      let _tcid = _canonFn(_tid);
      let _sum = 0;
      if (_byId[_tid] || _byId[_tcid]) {
        for (let _i = 0; _i < _slots.length; _i++) {
          if (_sb_sameMaterialOrAlias(_IS, _slots[_i].st, _target)) {
            _sum += _slots[_i].cnt;
          }
        }
      }
      if (!_ae2MatCache.hasOwnProperty(_tcid)) {
        let _ae = 0;
        try {
          if (_sb_srv && typeof _sb_ae2CountItem === "function") {
            _ae += _sb_ae2CountItem(_sb_srv.overworld(), _sb_srv.persistentData, _target);
          }
          if (_sb_srv && typeof _sb_sharedPoolCount === "function") {
            _ae += _sb_sharedPoolCount(_sb_srv.overworld(), _sb_srv.persistentData, _tid);
          }
        } catch (_eAeS) {}
        _ae2MatCache[_tcid] = _ae;
      }
      return _sum + _ae2MatCache[_tcid];
    },
    canFit: function (_target, _maxSt, _needCnt) {
      if (_freeSlots > 0) return true;
      let _tid = String(_target.id);
      if (!_byId[_tid]) return false;
      let _cap = 0;
      for (let _i = 0; _i < _slots.length; _i++) {
        let _e = _slots[_i];
        if (!_e.offhand && _e.id === _tid && _IS.isSameItemSameComponents(_e.st, _target)) {
          _cap += Math.max(0, _maxSt - _e.cnt);
          if (_cap >= _needCnt) return true;
        }
      }
      return _cap >= _needCnt;
    }
  };
}

function _sb_resolveOfferGuidance(_catKey, _tpl, _sb_p) {
  let _desc = String((_tpl && _tpl.sbDesc) || "").trim();
  let _prereq = String((_tpl && _tpl.sbPrereq) || "").trim();
  if (_desc && _prereq) return { description: _desc, prereqHint: _prereq };

  let _uk = String((_tpl && _tpl.upgradeKind) || "");
  let _cat = String(_catKey || "").toLowerCase();
  let _wallLv = (_sb_p && typeof _sb_p.getInt === "function") ? Number(_sb_p.getInt("sb_wall_lv")) : 0;
  let _coreLv = (_sb_p && typeof _sb_p.getInt === "function") ? Math.max(1, Number(_sb_p.getInt("sb_core_lv"))) : 1;
  let _gateLv = (_sb_p && typeof _sb_p.getInt === "function") ? Math.max(1, Number(_sb_p.getInt("sb_gate_lv"))) : 1;
  let _powerLv = (_sb_p && typeof _sb_p.getInt === "function") ? Number(_sb_p.getInt("sb_power_lv")) : 0;

  if (_uk) {
    let _uMap = {
      core_hp: { desc: "提升基地核心最大血量，確保耐受夜間破門與重型攻城傷害", prereq: "核心Lv不可超過圍牆Lv (目前核心Lv" + _coreLv + "/圍牆Lv" + _wallLv + ")" },
      wall_gate: { desc: "自動展開/擴建基地主結構、外牆防線、城門與基地衛兵編制", prereq: (_wallLv >= 2 ? ("需核心Lv" + _wallLv + "＋城門Lv" + _wallLv) : "無額外建築前置・基地主進度關鍵") },
      early_med_tent: { desc: "於基地建立戰地急救站：12m 內友方自動獲得生命再生", prereq: "T0 推薦優先建造・開局續戰" },
      early_watch_radar: { desc: "於基地建立探照雷達塔：48m 夜間自動標記來襲敵軍位置", prereq: "T0 推薦優先建造・強化夜戰預警" },
      early_barbed_ring: { desc: "於四門兩翼架設鐵絲網拒馬減速帶，延緩敵軍衝門", prereq: "需圍牆 Lv1・不阻擋車道通行" },
      early_ammo_bench: { desc: "於基地建立彈藥整備作坊：每日破曉自動配發戰備虛擬彈藥", prereq: "需圍牆 Lv1・長期省錢首選" },
      b1_ae2: { desc: "解鎖 B1 地下室自供電 AE2 終端機房，支援礦機入庫與商店直扣料", prereq: "需圍牆 Lv2・後續可升量子傳輸" },
      ae2_lv2: { desc: "礦機產出直接量子傳輸至 B1 AE2 倉儲並啟用前線量子補彈", prereq: "需圍牆 Lv3＋電網 Lv2" },
      ae2_lv3: { desc: "全員解鎖無線合成終端與 10×256k 超大容量倉儲網路", prereq: "需圍牆 Lv4＋電網 Lv3" },
      power_grid: { desc: "供電基地砲塔、AE2、雷射礦機並提供全軍戰術增益", prereq: "需圍牆 Lv" + (_powerLv + 1) + "（停電將導致砲塔停機）" },
      army_upgrade: { desc: "全面提升基地守衛與五路戰線士兵的裝備階級與出兵數量", prereq: "兵營階級不可超過圍牆 Lv" + _wallLv },
      ct_drone_hangar: { desc: "部署防空戰鬥無人機巡航基地上空，自動截擊來襲敵機與空投威脅", prereq: "需圍牆 Lv2＋電網 Lv1" },
      ct_weather_shield: { desc: "在基地 120m 範圍展開氣象護盾，免疫末日風暴與酸雨侵蝕", prereq: "需電網 Lv1" },
      ct_stellar_cannon: { desc: "建造恆星軌道砲，可遠距轟擊並摧毀敵方主堡護盾塔", prereq: "需圍牆 Lv3＋電網 Lv2" },
      ct_rocket_shipyard: { desc: "建造太空船塢以發射軌道礦產輸出合約換取高階遙測晶片", prereq: "需圍牆 Lv3＋電網 Lv2＋AE2" },
      mffs_gate_shield: { desc: "於基地四門展開 2000 HP 優先抗傷 MFFS 力場護盾並自動回充", prereq: "需圍牆 Lv2＋電網 Lv2" },
      security_minefield: { desc: "於外門周圍布設 12 組零誤傷智慧反步兵雷區", prereq: "需圍牆 Lv2" },
      tempad_network: { desc: "連結核心、前哨與礦機的 Tempad 時間門瞬間調度傳送網", prereq: "需圍牆 Lv2＋電網 Lv1" },
      res_miner_yield: { desc: "軌道研發：所有採礦機產出翻倍（×2）", prereq: "需太空船塢或圍牆 Lv3＋火箭組件×2" },
      res_turret_overclock: { desc: "軌道研發：全體砲塔傷害 +35% 且額外鎖定 +1 目標", prereq: "需太空船塢或圍牆 Lv3＋火箭組件×2" },
      res_guard_augments: { desc: "軌道研發：我方衛隊常駐抗性 I＋迅捷 I 強化", prereq: "需太空船塢或圍牆 Lv3＋火箭組件×2" },
      gate_upgrade: { desc: "全面強化基地四座城門耐打度、防爆能力與自動近距感應", prereq: "下一階需圍牆 Lv" + _gateLv },
      repair_gates: { desc: "立即修復破損城門與外圍受損圍牆方塊", prereq: "免材料快速搶修（5 銅）" },
      repair_all_base: { desc: "掃描並統一修復四門、電網與基地內所有破損結構", prereq: "免材料全基地總搶修（1 銅）" },
      gunsmith: { desc: "解鎖或升級戰術槍匠官，開放更高階槍械、瞄具與回收賣槍", prereq: "Lv2 需圍牆 Lv2・Lv3 需圍牆 Lv4" },
      tech_trader: { desc: "解鎖科技物資商：收購多餘礦石並代工 CelesTech/AE2 元件", prereq: "T0 即可解鎖・換幣與科技核心" },
      engineer: { desc: "解鎖基地工程師：販售挖礦機、供電設施、防爆建材與 MFFS", prereq: "需圍牆 Lv2" },
      medic_trader: { desc: "解鎖戰地醫護官：藥劑、復活圖騰、個人背包與 CelesTech 義體", prereq: "需圍牆 Lv2" },
      armorer: { desc: "解鎖或升級防具商，逐步開放現代防彈甲、地獄合金與動力外骨骼", prereq: "Lv1需圍牆Lv2・Lv2需圍牆Lv3・Lv3需圍牆Lv4" },
      heavy_arms: { desc: "解鎖重裝軍火官：批發重型槍械、RPG、C4 與哨戒砲塔", prereq: "需圍牆 Lv2" },
      vehicle: { desc: "解鎖軍武載具官與停機坪：裝甲戰車、武裝直升機與砲彈飛彈", prereq: "需圍牆 Lv4（Lv5 開頂級戰車/戰機）" },
      hire_shieldman: { desc: "招募 1 名個人隨從盾衛兵（前排抗傷・各兵種上限 2 名，總計 6 名）", prereq: "免佔基地人數・可用戰術手機切換指令" },
      hire_crossbowman: { desc: "招募 1 名個人隨從連弩兵（中距壓制・各兵種上限 2 名，總計 6 名）", prereq: "免佔基地人數・跟隨個人防裝/武器階級" },
      hire_bowman: { desc: "招募 1 名個人隨從弓箭手（遠距支援・各兵種上限 2 名，總計 6 名）", prereq: "免佔基地人數・跟隨個人防裝/武器階級" },
      hire_armor_up: { desc: "永久提升個人隨從衛隊防禦護甲階級（現有與新招士兵同步換裝）", prereq: "個人隨從專用強化" },
      hire_weapon_up: { desc: "永久提升個人隨從衛隊武器火力階級（現有與新招士兵同步換裝）", prereq: "個人隨從專用強化" },
      skip_to_night: { desc: "將時間推進至傍晚入夜以加速測試或提前迎戰夜晚波次", prereq: "消耗 1 銅幣・可連按快進" },
      vehicle_rearm: { desc: "立即修復 14m 內所有 Superb Warfare 載具滿血並充滿電量", prereq: "免工具快速戰地整補" }
    };
    if (_uMap[_uk]) {
      return { description: _desc || _uMap[_uk].desc, prereqHint: _prereq || _uMap[_uk].prereq };
    }
    if (_uk.indexOf("bp:") === 0) {
      return { description: _desc || "自動裝備或升級個人戰術背包至背部欄位（完整保留原背包內物品）", prereqHint: _prereq || "免手動拆裝・自動繼承物資" };
    }
    if (_uk.indexOf("bp_upg:") === 0) {
      return { description: _desc || "購買後直接嵌入你的個人戰術背包升級槽並立即生效", prereqHint: _prereq || "需已持有個人戰術背包" };
    }
    if (_uk.indexOf("imp:") === 0) {
      return { description: _desc || "CelesTech 永久神經/機體強化，死亡與重生後永久保留效果", prereqHint: _prereq || "高階需遙測晶片/鋼板/火箭組件" };
    }
    if (_uk.indexOf("tur:") === 0) {
      return { description: _desc || "即時套用於此座砲塔（換槍/強化火力/改裝座架/切換省電或回收）", prereqHint: _prereq || "砲塔需連接基地電網方能開火" };
    }
    if (_uk.indexOf("outpost_") === 0) {
      return { description: _desc || "強化此我方前哨站的駐軍、補給或專精設施", prereqHint: _prereq || "僅限已奪取的我方前哨使用" };
    }
  }

  if (_tpl && _tpl.isSellGun) {
    return {
      description: _desc || ("回收背包內的「" + _tpl.sellGunName + "」，按軍火原價 60% 退還銅幣至個人餘額"),
      prereqHint: _prereq || "點擊立即回收並入帳"
    };
  }
  if (_tpl && _tpl.isVirtualAmmo) {
    let _cal = String(_tpl.ammoId || "").replace("tacz:", "").toUpperCase();
    return {
      description: _desc || ("購買後直接存入虛擬彈藥庫（" + _cal + " 口徑），裝彈時自動優先消耗"),
      prereqHint: _prereq || "免佔背包格子・可按 [F1] 一鍵補滿"
    };
  }
  let _gunCalHint = function (_gid) {
    let _g = String(_gid || "").toLowerCase();
    if (_g.indexOf("glock") >= 0 || _g.indexOf("mp5") >= 0 || _g.indexOf("hk45") >= 0) return "適用口徑 9mm / .45ACP・同型號限持 1 把";
    if (_g.indexOf("ump45") >= 0 || _g.indexOf("vector45") >= 0) return "適用口徑 .45ACP・同型號限持 1 把";
    if (_g.indexOf("spas") >= 0 || _g.indexOf("aa12") >= 0) return "適用口徑 12G 霰彈・同型號限持 1 把";
    if (_g.indexOf("ak47") >= 0 || _g.indexOf("sks") >= 0 || _g.indexOf("rpk") >= 0 || _g.indexOf("aksopmod") >= 0 || _g.indexOf("rpd") >= 0 || _g.indexOf("pego762") >= 0) return "適用口徑 7.62×39mm・同型號限持 1 把";
    if (_g.indexOf("m700") >= 0 || _g.indexOf("ai_awp") >= 0 || _g.indexOf("scar_h") >= 0 || _g.indexOf("hk417") >= 0 || _g.indexOf("nova6") >= 0 || _g.indexOf("migraine3") >= 0 || _g.indexOf("wawan2000") >= 0) return "適用口徑 .308 Win・同型號限持 1 把";
    if (_g.indexOf("m107") >= 0) return "適用口徑 .50 BMG 反器材彈・同型號限持 1 把";
    if (_g.indexOf("rpg7") >= 0) return "適用 RPG 火箭彈・對重裝/主堡護盾極有效";
    if (_g.indexOf("p90") >= 0) return "適用口徑 5.7×28mm・50 發高速衝鋒槍";
    return "適用口徑 5.56×45mm・同型號限持 1 把";
  };

  if (_cat === "gs_guns" || _cat === "gs_dto" || _cat === "ha_weapons") {
    if (_tpl && _tpl.gunId) {
      return { description: _desc || "購入制式火器，可配合 [F1 一鍵補彈] 自動對應所需口徑", prereqHint: _prereq || _gunCalHint(_tpl.gunId) };
    }
    return { description: _desc || "爆破／戰術武器補給（C4 可炸穿敵方主堡護盾與牆體）", prereqHint: _prereq || "重火力對主堡與精英敵軍極有效" };
  }
  if (_cat === "gs_sights" || _cat === "gs_mods" || _cat === "qm_sights" || _cat === "ha_attachments") {
    return { description: _desc || "拿著槍枝按 [Z] 即可裝卸的戰術瞄具、消音器與擴容彈匣", prereqHint: _prereq || "支援 TaCZ / DTO 相容武器槽位" };
  }
  if (_cat.indexOf("arm_") === 0) {
    return { description: _desc || "穿戴型戰術防具／護具，提升生存率與戰場機動性", prereqHint: _prereq || (_cat === "arm_iron" ? "防具商 Lv2 解鎖地獄合金與外骨骼" : "進階防具・注意檢查所需金屬錠") };
  }
  if (_cat === "ha_turrets") {
    return { description: _desc || "部署於基地或前哨後右鍵即可配槍與升級火力（需基地電網供電）", prereqHint: _prereq || "高階彈頭與砲塔需基地圍牆 Lv4～Lv5" };
  }
  if (_cat.indexOf("veh_") === 0) {
    return { description: _desc || "裝甲載具貨櫃／彈藥／維修裝備，放置後右鍵展開載具", prereqHint: _prereq || "請預留空曠地坪展開，可用撬棍回收" };
  }
  if (_cat.indexOf("tech_") === 0) {
    return { description: _desc || "礦產換取銀幣或以硬幣＋礦錠代工高階科技/AE2/Tempad 元件", prereqHint: _prereq || "可用於基地擴建、載具與軌道研發" };
  }
  if (_cat.indexOf("eng_") === 0) {
    return { description: _desc || "自動化採礦、供電網路、防爆建材與 MFFS 力場防禦零件", prereqHint: _prereq || "建議搭配 [挖礦機] 與基地電網使用" };
  }
  if (_cat.indexOf("med_") === 0) {
    return { description: _desc || "戰地治療藥水、醫療包與復活圖騰，大幅降低倒地風險", prereqHint: _prereq || "戰鬥前建議常備醫療包與金蘋果" };
  }
  if (_cat.indexOf("qm_") === 0) {
    return { description: _desc || "戰場基礎防禦、呼叫支援信標、口糧與三階硬幣兌換", prereqHint: _prereq || "左鍵買 1 組・Shift+左鍵買 5 組" };
  }
  return { description: _desc || "", prereqHint: _prereq || "" };
}

function _sb_parseShopOffers(_sb_srv, _sb_p, _sb_pl, _sb_cat) {
  let _shop = _sb_getCategoryShop(_sb_p, _sb_cat, _sb_pl);
  if (!_shop || !_shop.recipes) return null;
  let _snap = _sb_buildShopInvSnap(_sb_srv, _sb_pl);
  let _parsed = [];

  for (let _i = 0; _i < _shop.recipes.length; _i++) {
    try {
      let _tpl = _sb_parseCachedRecipeTemplate(_sb_srv, _shop.recipes[_i]);
      if (!_tpl) continue;
      let _canFit = (_tpl.isVirtualAmmo || _tpl.isInstantUpgrade) ? true : _snap.canFit(_tpl.sellStack, _tpl.sellMaxStack, _tpl.sellCount);
      let _guide = _sb_resolveOfferGuidance(_sb_cat, _tpl, _sb_p);
      _parsed.push({
        index: _i,
        displayName: _tpl.displayName,
        sellStack: _tpl.sellStack.copy(),
        sellId: _tpl.sellId,
        ammoId: _tpl.ammoId,
        upgradeKind: _tpl.upgradeKind,
        description: _guide.description,
        prereqHint: _guide.prereqHint,
        copperCost: _tpl.copperCost,
        buyMat1: _tpl.buyMat1.isEmpty() ? _tpl.buyMat1 : _tpl.buyMat1.copy(),
        buyMat2: _tpl.buyMat2.isEmpty() ? _tpl.buyMat2 : _tpl.buyMat2.copy(),
        ownedMat1: _tpl.buyMat1.isEmpty() ? 0 : _snap.countMatching(_tpl.buyMat1),
        ownedMat2: _tpl.buyMat2.isEmpty() ? 0 : _snap.countMatching(_tpl.buyMat2),
        isVirtualAmmo: _tpl.isVirtualAmmo,
        isInstantUpgrade: _tpl.isInstantUpgrade,
        isSellGun: _tpl.isSellGun,
        sellGunId: _tpl.sellGunId,
        sellRefundCopper: _tpl.sellRefundCopper,
        sellGunName: _tpl.sellGunName,
        canFitBag: _canFit
      });
    } catch (_eRow) {}
  }

  return { title: String(_shop.title), freeSlots: _snap.freeSlots, offers: _parsed };
}

function _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_cat, _sb_fbMsg, _sb_fbErr, _sb_skipAbsorb) {
  if (!_sb_srv || !_sb_overworld || !_sb_pl) return false;
  let _catKey = String(_sb_cat || "").toLowerCase();
  let _VE = _sb_shopCls("com.starfall.bridge.StarfallVirtualEconomy");
  if (!_sb_skipAbsorb) _VE.absorbPlayerCoins(_sb_pl, false, false);
  let _catalog = _sb_parseShopOffers(_sb_srv, _sb_p, _sb_pl, _catKey);
  if (!_catalog) {
    _sb_pl.tell("§c[商店] 找不到商店分類：" + _catKey);
    return false;
  }
  let _emptyHint = "";
  if (_catalog.offers.length === 0) {
    _emptyHint = (typeof _sb_emptyShopHint === "function")
      ? String(_sb_emptyShopHint(_catKey, _sb_p, _sb_pl) || "")
      : "§f這個分頁目前沒有可買項目：可能已全部解鎖，或需要更高的基地／商人等級。輸入 §b/bastion guide§f 查看解鎖條件。";
    if (!_sb_fbMsg) {
      _sb_pl.tell("§e[商店] §f「" + _catalog.title + "§f」目前沒有可買項目。" + _emptyHint);
    }
  }
  try {
    let _Net = _sb_shopCls("com.starfall.bridge.StarfallHoloNetwork");
    let _AL = _sb_shopCls("java.util.ArrayList");

    let _tabsList = new _AL();
    let _tabs = _sb_getShopTabsForCat(_catKey);
    for (let _ti = 0; _ti < _tabs.length; _ti++) {
      _tabsList.add(_Net.makeShopTab(_tabs[_ti].catId, _tabs[_ti].label));
    }

    let _offersList = new _AL();
    for (let _oi = 0; _oi < _catalog.offers.length; _oi++) {
      let _o = _catalog.offers[_oi];
      _offersList.add(_Net.makeShopOffer(
        _o.index, _o.displayName, _o.sellStack, _o.copperCost,
        _o.buyMat1, _o.buyMat2, _o.ownedMat1, _o.ownedMat2,
        _o.isVirtualAmmo, _o.isInstantUpgrade, _o.canFitBag,
        String(_o.description || ""), String(_o.prereqHint || "")
      ));
    }

    let _pBal = Number(_VE.getBalance(_sb_pl));
    let _tBal = Number(_VE.getTeamTotalCopper(_sb_srv));
    let _free = Number(_catalog.freeSlots);
    if (_sb_pl.persistentData) {
      _sb_pl.persistentData.putString("sb_last_shop_cat", _catKey);
      _sb_pl.persistentData.putInt("sb_last_shop_offers", _catalog.offers.length);
    }
    _Net.sendShopCatalog(
      _sb_pl, _catKey, _catalog.title, _pBal, _tBal, _free,
      _tabsList, _offersList, String(_sb_fbMsg || ""), Boolean(_sb_fbErr), _emptyHint
    );
    _VE.sendHudSync(_sb_pl);
    return true;
  } catch (_eCsShop) {
    console.warn("[StarfallBastion] Open CS shop error (" + _catKey + "): " + _eCsShop);
    return false;
  }
}

function _sb_openLegacyMerchantShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_cat) {
  if (!_sb_srv || !_sb_overworld || !_sb_pl) return false;
  let _sb_shop = _sb_getCategoryShop(_sb_p, _sb_cat, _sb_pl);
  if (!_sb_shop || !_sb_shop.recipes || _sb_shop.recipes.length === 0) return false;
  _sb_warnMerchantLowSlots(_sb_pl, true);
  try {
    let _sb_TagParser = _sb_cls("net.minecraft.nbt.TagParser");
    let _sb_v = _sb_overworld.createEntity("minecraft:villager");
    if (!_sb_v) return false;
    let _sb_snbt = '{Offers:{Recipes:[' + _sb_shop.recipes.join(",") + ']}}';
    let _sb_tag = _sb_TagParser.parseTag(_sb_snbt);
    _sb_v.readAdditionalSaveData(_sb_tag);
    _sb_v.setTradingPlayer(_sb_pl);
    _sb_v.openTradingScreen(_sb_pl, Component.literal(_sb_shop.title), 5);
    return true;
  } catch (_eShop) {
    console.warn("[StarfallBastion] Open legacy shop error (" + _sb_cat + "): " + _eShop);
    return false;
  }
}

var _SB_GUN_SELL_VALUE_COPPER = {
  "tacz:glock_17": 6,
  "tacz:ump45": 12,
  "tacz:spas_12": 12,
  "tacz:m4a1": 18,
  "tacz:ak47": 18,
  "tacz:m700": 24,
  "tacz:hk_mp5a5": 18,
  "tacz:vector45": 24,
  "tacz:hk416d": 30,
  "tacz:scar_l": 30,
  "tacz:aa12": 30,
  "tacz:sks_tactical": 24,
  "tacz:aug": 36,
  "tacz:scar_h": 42,
  "tacz:p90": 36,
  "tacz:ai_awp": 48,
  "tacz:rpk": 42,
  "tacz:rpg7": 30,
  "tacz:m249": 36,
  "tacz:m107": 48,
  "tacz:minigun": 90
};

function _sb_getGunSellValueCopper(_sb_gunId) {
  let _k = String(_sb_gunId || "").trim().toLowerCase();
  return _SB_GUN_SELL_VALUE_COPPER[_k] || 10;
}

function _sb_extractGunId(_sb_st) {
  if (!_sb_st || _sb_st.isEmpty() || String(_sb_st.id) !== "tacz:modern_kinetic_gun") return "";
  try {
    let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
    let _cd = _sb_st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
    if (_cd) {
      let _gid = String(_cd.copyTag().getString("GunId") || "").trim().toLowerCase();
      if (_gid) return _gid;
    }
  } catch (_eGid) {}
  return "";
}

function _sb_playerHasGunId(_sb_pl, _sb_gunId) {
  if (!_sb_pl || !_sb_pl.inventory || !_sb_gunId) return false;
  let _inv = _sb_pl.inventory;
  for (let _s = 0; _s < 36; _s++) {
    if (_sb_extractGunId(_inv.getItem(_s)) === _sb_gunId) return true;
  }
  return _sb_extractGunId(_inv.getItem(40)) === _sb_gunId;
}

function _sb_buyShopOffer(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_cat, _sb_offerIdx, _sb_qty) {
  if (!_sb_srv || !_sb_overworld || !_sb_pl) return { ok: false, message: "伺服器或玩家無效" };
  let _catKey = String(_sb_cat || "").toLowerCase();
  let _shop = _sb_getCategoryShop(_sb_p, _catKey, _sb_pl);
  if (!_shop || !_shop.recipes) return { ok: false, message: "找不到商店分類：" + _catKey };

  let _wantIdx = Number(_sb_offerIdx);
  let _tpl = (_wantIdx >= 0 && _wantIdx < _shop.recipes.length) ? _sb_parseCachedRecipeTemplate(_sb_srv, _shop.recipes[_wantIdx]) : null;
  if (!_tpl) {
    _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, "§c品項已更動或解鎖，已刷新清單", true, false);
    return { ok: false, message: "品項已更動" };
  }
  let _offer = {
    index: _wantIdx,
    displayName: _tpl.displayName,
    sellStack: _tpl.sellStack.copy(),
    sellId: _tpl.sellId,
    ammoId: _tpl.ammoId,
    upgradeKind: _tpl.upgradeKind,
    copperCost: _tpl.copperCost,
    buyMat1: _tpl.buyMat1.isEmpty() ? _tpl.buyMat1 : _tpl.buyMat1.copy(),
    buyMat2: _tpl.buyMat2.isEmpty() ? _tpl.buyMat2 : _tpl.buyMat2.copy(),
    isVirtualAmmo: _tpl.isVirtualAmmo,
    isInstantUpgrade: _tpl.isInstantUpgrade,
    isSellGun: _tpl.isSellGun,
    sellGunId: _tpl.sellGunId,
    sellRefundCopper: _tpl.sellRefundCopper,
    sellGunName: _tpl.sellGunName
  };

  let _isGunOffer = (!_offer.isSellGun && !_offer.isInstantUpgrade && String(_offer.sellStack.id) === "tacz:modern_kinetic_gun");
  let _qty = (_offer.isInstantUpgrade || _isGunOffer) ? 1 : Math.max(1, Math.min(16, Math.floor(Number(_sb_qty || 1))));
  if (_isGunOffer) {
    let _buyGunId = _sb_extractGunId(_offer.sellStack);
    if (_buyGunId && _sb_playerHasGunId(_sb_pl, _buyGunId)) {
      let _dupMsg = "§c⚠ 每種型號槍械身上限持 1 把！你已持有「" + _offer.displayName + "」（未扣款）";
      _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _dupMsg, true, false);
      return { ok: false, message: _dupMsg };
    }
  }
  let _VE = _sb_shopCls("com.starfall.bridge.StarfallVirtualEconomy");
  _VE.absorbPlayerCoins(_sb_pl, false, false);

  let _totalCoins = _offer.copperCost * _qty;
  let _curCoins = Number(_VE.getBalance(_sb_pl));
  if (_curCoins < _totalCoins) {
    let _msg = "§c資金不足！需 " + String(_VE.formatCoins(_totalCoins)) + "（持有 " + String(_VE.formatCoins(_curCoins)) + "），未扣款";
    _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _msg, true, true);
    return { ok: false, message: _msg };
  }

  let _need1 = (!_offer.buyMat1.isEmpty()) ? Number(_offer.buyMat1.count) * _qty : 0;
  let _need2 = (!_offer.buyMat2.isEmpty()) ? Number(_offer.buyMat2.count) * _qty : 0;
  if (_need1 > 0 && _sb_countMatchingItem(_sb_pl, _offer.buyMat1) < _need1) {
    let _mMsg = "§e材料不足！需 " + String(_offer.buyMat1.hoverName.string) + " ×" + _need1 + "（未扣款）";
    _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _mMsg, true, true);
    return { ok: false, message: _mMsg };
  }
  if (_need2 > 0 && _sb_countMatchingItem(_sb_pl, _offer.buyMat2) < _need2) {
    let _mMsg2 = "§e材料不足！需 " + String(_offer.buyMat2.hoverName.string) + " ×" + _need2 + "（未扣款）";
    _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _mMsg2, true, true);
    return { ok: false, message: _mMsg2 };
  }

  if (!_offer.isVirtualAmmo && !_offer.isInstantUpgrade) {
    let _needUnits = Number(_offer.sellStack.count) * _qty;
    let _canFit = _sb_countCanFitItem(_sb_pl, _offer.sellStack);
    if (_canFit < _needUnits) {
      let _fullMsg = "§c⚠ 背包空間不足（目前 " + _sb_countFreeMainSlots(_sb_pl) + " 空位），未扣款！彈藥/升級則不佔背包";
      _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _fullMsg, true, true);
      return { ok: false, message: _fullMsg };
    }
  }

  // Deduct cost + materials only after all capacity checks pass
  if (_totalCoins > 0 && !_VE.deductBalance(_sb_pl, _totalCoins)) {
    let _fMsg = "§c扣款失敗（餘額不足）";
    _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _fMsg, true, true);
    return { ok: false, message: _fMsg };
  }
  if (_need1 > 0) _sb_consumeMatchingItem(_sb_pl, _offer.buyMat1, _need1);
  if (_need2 > 0) _sb_consumeMatchingItem(_sb_pl, _offer.buyMat2, _need2);

  let _okMsg = "";
  if (_offer.isSellGun) {
    let _removedGun = false;
    let _invS = _sb_pl.inventory;
    if (_invS) {
      let _tryTakeSlot = function (_sl) {
        let _stG = _invS.getItem(_sl);
        if (_sb_extractGunId(_stG) === _offer.sellGunId) {
          _invS.setItem(_sl, Item.of("minecraft:air"));
          return true;
        }
        return false;
      };
      for (let _sg = 0; _sg < 36 && !_removedGun; _sg++) {
        _removedGun = _tryTakeSlot(_sg);
      }
      if (!_removedGun) _removedGun = _tryTakeSlot(40);
    }
    if (!_removedGun) {
      let _noGunMsg = "§e[回收賣槍] §f背包內已無「" + _offer.sellGunName + "」";
      _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _noGunMsg, true, true);
      return { ok: false, message: _noGunMsg };
    }
    let _refC = Math.max(1, Number(_offer.sellRefundCopper || 10));
    _VE.addBalance(_sb_pl, _refC);
    try {
      _invS.setChanged();
      if (_sb_pl.inventoryMenu) _sb_pl.inventoryMenu.broadcastChanges();
      _sb_shopCls("com.starfall.bridge.StarfallVirtualAmmo").syncPlayer(_sb_pl);
    } catch (_eSellSync) {}
    _okMsg = "§a✔ 已回收「" + _offer.sellGunName + "」，入帳 §6+" + String(_VE.formatCoins(_refC)) + "§a！";
    _VE.sendHudSync(_sb_pl);
    _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _okMsg, false, true);
    return { ok: true, message: _okMsg, refundedCopper: _refC };
  }
  if (_offer.isVirtualAmmo) {
    let _VA = _sb_shopCls("com.starfall.bridge.StarfallVirtualAmmo");
    let _addRounds = Number(_offer.sellStack.count) * _qty;
    let _newTot = Number(_VA.addAmmo(_sb_pl, _offer.ammoId, _addRounds));
    _okMsg = "§a✔ 已直入虛擬彈藥庫：" + _offer.displayName + " +" + _addRounds + "（總計 " + _newTot + "・免佔格）";
  } else if (_offer.isInstantUpgrade) {
    let _dynRes = null;
    let _uOk = false;
    if (_offer.upgradeKind.indexOf("imp:") === 0 || _offer.upgradeKind.indexOf("tur:") === 0 || _offer.upgradeKind.indexOf("outpost_main_") === 0 || _offer.upgradeKind.indexOf("outpost_spec:") === 0 || _offer.upgradeKind.indexOf("outpost_garrison:") === 0 || _offer.upgradeKind.indexOf("outpost_resupply:") === 0 || _offer.upgradeKind.indexOf("outpost_fortify:") === 0 || _offer.upgradeKind.indexOf("outpost_ammo_") === 0 || _offer.upgradeKind.indexOf("outpost_veh_") === 0 || _offer.upgradeKind === "vehicle_rearm" || _offer.upgradeKind.indexOf("bp:") === 0 || _offer.upgradeKind.indexOf("bp_upg:") === 0) {
      _dynRes = _sb_executeDynamicUpgrade(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _offer.upgradeKind);
      _uOk = Boolean(_dynRes && _dynRes.ok);
    } else {
      _uOk = Boolean(_sb_executeUpgrade(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _offer.upgradeKind));
    }
    if (!_uOk) {
      if (_totalCoins > 0) _VE.addBalance(_sb_pl, _totalCoins);
      if (_need1 > 0) { let _rf1 = _offer.buyMat1.copy(); _rf1.setCount(_need1); _sb_pl.give(_rf1); }
      if (_need2 > 0) { let _rf2 = _offer.buyMat2.copy(); _rf2.setCount(_need2); _sb_pl.give(_rf2); }
      let _uErr = (_dynRes && _dynRes.message) ? _dynRes.message : "§c升級條件未達成或已達上限，已全額退還資金與材料";
      _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _uErr, true, true);
      return { ok: false, message: _uErr };
    }
    _okMsg = (_dynRes && _dynRes.message) ? _dynRes.message : ("§a✔ 戰術升級完成：" + _offer.displayName);
    if (_dynRes && _dynRes.closeAfter) {
      _VE.sendHudSync(_sb_pl);
      _sb_pl.tell(_okMsg);
      return { ok: true, message: _okMsg };
    }
  } else {
    let _remGive = Number(_offer.sellStack.count) * _qty;
    let _maxSt = Math.max(1, Number(_offer.sellStack.maxStackSize || 64));
    while (_remGive > 0) {
      let _chunkCnt = Math.min(_maxSt, _remGive);
      let _chunk = _offer.sellStack.copy();
      _chunk.setCount(_chunkCnt);
      _sb_pl.inventory.add(_chunk);
      _remGive -= _chunkCnt;
    }
    try {
      _sb_pl.inventory.setChanged();
      if (_sb_pl.inventoryMenu) _sb_pl.inventoryMenu.broadcastChanges();
      if (String(_offer.sellStack.id) === "tacz:modern_kinetic_gun") {
        _sb_shopCls("com.starfall.bridge.StarfallVirtualAmmo").syncPlayer(_sb_pl);
      }
    } catch (_eBg) {}
    _okMsg = "§a✔ 已購入 " + _offer.displayName + " ×" + (Number(_offer.sellStack.count) * _qty);
  }

  _VE.sendHudSync(_sb_pl);
  _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _catKey, _okMsg, false, true);
  return { ok: true, message: _okMsg };
}

function _sb_autoBuyLoadout(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _sb_returnCat) {
  if (!_sb_srv || !_sb_overworld || !_sb_pl) return { ok: false, spent: 0, ammoAdded: 0, platesAdded: 0, message: "伺服器或玩家無效" };
  let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
  let _VA = _sb_cls("com.starfall.bridge.StarfallVirtualAmmo");
  let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
  let _CD = _sb_cls("net.minecraft.world.item.component.CustomData");
  _VE.absorbPlayerCoins(_sb_pl, false, false);

  let _needed = {};
  let _inv = _sb_pl.inventory;
  if (_inv) {
    let _chkGun = function (_st) {
      if (!_st || _st.isEmpty() || String(_st.id) !== "tacz:modern_kinetic_gun") return;
      try {
        let _cd = _st.getOrDefault(_DC.CUSTOM_DATA, _CD.EMPTY);
        let _gid = _cd ? String(_cd.copyTag().getString("GunId") || "").toLowerCase() : "";
        if (!_gid) return;
        if (_gid.indexOf("glock") >= 0 || _gid.indexOf("mp5") >= 0 || _gid.indexOf("uzi") >= 0 || _gid.indexOf("p320") >= 0 || _gid.indexOf("apacoba") >= 0 || _gid.indexOf("harpa") >= 0 || _gid.indexOf("nova9") >= 0 || _gid.indexOf("p99") >= 0 || _gid.indexOf("welrod") >= 0) _needed["tacz:9mm"] = true;
        else if (_gid.indexOf("ump45") >= 0 || _gid.indexOf("m1911") >= 0 || _gid.indexOf("vector45") >= 0 || _gid.indexOf("hk45") >= 0 || _gid.indexOf("makten") >= 0) _needed["tacz:45acp"] = true;
        else if (_gid.indexOf("m4a1") >= 0 || _gid.indexOf("hk416") >= 0 || _gid.indexOf("scar_l") >= 0 || _gid.indexOf("m16") >= 0 || _gid.indexOf("aug") >= 0 || _gid.indexOf("m249") >= 0 || _gid.indexOf("g36") >= 0 || _gid.indexOf("sg55") >= 0 || _gid.indexOf("ss1") >= 0 || _gid.indexOf("sl8") >= 0 || _gid.indexOf("pegomc") >= 0 || _gid.indexOf("pegontmc") >= 0 || _gid.indexOf(":nova") >= 0) _needed["tacz:556x45"] = true;
        else if (_gid.indexOf("ak47") >= 0 || _gid.indexOf("sks") >= 0 || _gid.indexOf("type_81") >= 0 || _gid.indexOf("rpk") >= 0 || _gid.indexOf("aksopmod") >= 0 || _gid.indexOf("gerosa") >= 0 || _gid.indexOf(":rpd") >= 0 || _gid.indexOf("pego762") >= 0) _needed["tacz:762x39"] = true;
        else if (_gid.indexOf("spas") >= 0 || _gid.indexOf("db_") >= 0 || _gid.indexOf("aa12") >= 0 || _gid.indexOf("m870") >= 0 || _gid.indexOf("sgputer") >= 0) _needed["tacz:12g"] = true;
        else if (_gid.indexOf("m700") >= 0 || _gid.indexOf("ai_awp") >= 0 || _gid.indexOf("m107") >= 0 || _gid.indexOf("scar_h") >= 0 || _gid.indexOf("hk417") >= 0 || _gid.indexOf("migraine3") >= 0 || _gid.indexOf("nova6") >= 0 || _gid.indexOf("wawan2000") >= 0 || _gid.indexOf("scarha") >= 0 || _gid.indexOf("scarla") >= 0) _needed["tacz:308"] = true;
        else if (_gid.indexOf("p90") >= 0 || _gid.indexOf(":pego") >= 0) _needed["tacz:57x28"] = true;
      } catch (_eGunId) {}
    };
    for (let _s = 0; _s < 36; _s++) _chkGun(_inv.getItem(_s));
    _chkGun(_inv.getItem(40));
  }
  let _calibers = Object.keys(_needed);
  if (_calibers.length === 0) _calibers = ["tacz:9mm"];

  let _rateTable = {
    "tacz:9mm": { cost: 2, amt: 64 },
    "tacz:45acp": { cost: 2, amt: 64 },
    "tacz:556x45": { cost: 3, amt: 64 },
    "tacz:12g": { cost: 3, amt: 48 },
    "tacz:762x39": { cost: 4, amt: 48 },
    "tacz:308": { cost: 4, amt: 24 }
  };

  let _spent = 0;
  let _ammoAdded = 0;
  for (let _ci = 0; _ci < _calibers.length; _ci++) {
    let _cal = _calibers[_ci];
    let _spec = _rateTable[_cal] || { cost: 2, amt: 64 };
    let _guard = 0;
    while (Number(_VA.getAmmo(_sb_pl, _cal)) < 192 && _guard < 8) {
      _guard++;
      if (Number(_VE.getBalance(_sb_pl)) < _spec.cost) break;
      if (!_VE.deductBalance(_sb_pl, _spec.cost)) break;
      _VA.addAmmo(_sb_pl, _cal, _spec.amt);
      _spent += _spec.cost;
      _ammoAdded += _spec.amt;
    }
  }
  if (_ammoAdded > 0) _VA.syncPlayer(_sb_pl);

  let _platesAdded = 0;
  let _plateTmpl = Item.of("superbwarfare:armor_plate", 1);
  if (_plateTmpl && !_plateTmpl.isEmpty()) {
    let _curPlates = _sb_countMatchingItem(_sb_pl, _plateTmpl);
    let _needPlates = Math.max(0, 4 - _curPlates);
    let _canFit = Math.min(_needPlates, _sb_countCanFitItem(_sb_pl, _plateTmpl));
    for (let _pi = 0; _pi < _canFit; _pi++) {
      if (Number(_VE.getBalance(_sb_pl)) < 2) break;
      if (!_VE.deductBalance(_sb_pl, 2)) break;
      _sb_pl.inventory.add(Item.of("superbwarfare:armor_plate", 1));
      _spent += 2;
      _platesAdded++;
    }
    if (_platesAdded > 0) {
      try { _sb_pl.inventoryMenu.broadcastChanges(); } catch (_ePlBc) {}
    }
  }

  let _retCat = String(_sb_returnCat || "qm_ammo");
  let _msg;
  let _isErr = false;
  if (_spent > 0) {
    _msg = "§a✔ [F1 一鍵補滿] 已補充彈藥 +" + _ammoAdded + (_platesAdded > 0 ? ("・防彈板 +" + _platesAdded) : "") + "（花費 " + String(_VE.formatCoins(_spent)) + "）";
  } else if (Number(_VE.getBalance(_sb_pl)) < 2) {
    _msg = "§e[F1 一鍵補滿] 數位銅幣不足（至少需 2 銅）";
    _isErr = true;
  } else {
    _msg = "§a[F1 一鍵補滿] 彈藥（≥192）與防彈板（≥4 或背包無空位）皆已足夠";
  }
  _VE.sendHudSync(_sb_pl);
  _sb_openCategoryShop(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _retCat, _msg, _isErr);
  return { ok: true, spent: _spent, ammoAdded: _ammoAdded, platesAdded: _platesAdded, message: _msg };
}

var _sb_merchantWarnedMap = {};

function _sb_warnMerchantLowSlots(_sb_pl, _sb_force) {
  if (!_sb_pl) return false;
  try {
    let _uid = String(_sb_pl.uuid || _sb_pl.scoreboardName || "");
    let _free = _sb_countFreeMainSlots(_sb_pl);
    if (_free > 1) {
      if (_uid) delete _sb_merchantWarnedMap[_uid];
      return false;
    }
    let _VE = _sb_cls("com.starfall.bridge.StarfallVirtualEconomy");
    let _bal = Number(_VE.getBalance(_sb_pl));
    if (_bal <= 0) return false;
    if (!_sb_force && _uid && _sb_merchantWarnedMap[_uid]) return false;
    if (_uid) _sb_merchantWarnedMap[_uid] = true;
    _sb_pl.tell("§e[金庫提示] §f背包空位不足（需至少 2 格空位以取出虛擬硬幣交易），目前虛擬餘額 §b" + String(_VE.formatCoins(_bal)) + "§f，請清出空間後重開商店！");
    return true;
  } catch (_eMw) {
    return false;
  }
}

function _sb_tickMerchantInventoryGuard(_sb_srv) {
  if (!_sb_srv || !_sb_srv.players) return;
  try {
    let _MerchantMenu = _sb_shopCls("net.minecraft.world.inventory.MerchantMenu");
    for (let _pi = 0; _pi < _sb_srv.players.size(); _pi++) {
      let _pl = _sb_srv.players.get(_pi);
      if (!_pl) continue;
      let _uid = String(_pl.uuid || _pl.scoreboardName || "");
      if (_pl.containerMenu && (_pl.containerMenu instanceof _MerchantMenu)) {
        _sb_warnMerchantLowSlots(_pl, false);
      } else if (_uid && _sb_merchantWarnedMap[_uid]) {
        delete _sb_merchantWarnedMap[_uid];
      }
    }
  } catch (_eMg) {}
}

function _sb_executeDynamicUpgrade(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _sb_kind) {
  let _Bridge = _sb_cls("com.starfall.bridge.StarfallStructurizeBridge");
  if (!_sb_lvl || !_sb_p || !_sb_pl || !_sb_kind) return { ok: false, message: "§c無效升級參數" };

  if (_sb_kind === "vehicle_rearm") {
    if (typeof _sb_cmdVehicleRearm === "function") {
      let _rVr = _sb_cmdVehicleRearm(_sb_srv, _sb_lvl, _sb_p, _sb_pl, true);
      return { ok: Boolean(_rVr && _rVr.ok), message: String((_rVr && _rVr.message) || "§e附近 14m 內沒有 Superb Warfare 裝甲載具") };
    }
    return { ok: false, message: "§c載具戰地整補系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_main_cash:") === 0 || _sb_kind.indexOf("outpost_main_res:") === 0) {
    let _isResM = (_sb_kind.indexOf("outpost_main_res:") === 0);
    let _opIdxM = parseInt(_sb_kind.split(":")[1] || "0", 10);
    let _curLvM = _sb_p.contains("sb_wf_main_lv_" + _opIdxM) ? Math.max(0, Math.min(4, _sb_p.getInt("sb_wf_main_lv_" + _opIdxM))) : 0;
    let _wallLvM = Math.max(1, _sb_p.getInt("sb_wall_lv") || 1);
    if (_curLvM >= 4) {
      return { ok: false, closeAfter: false, message: "§a前哨主堡已達最高 Lv4/4 (前線要塞)！" };
    }
    if (_curLvM + 1 === 3 && _wallLvM < 3) {
      return { ok: false, closeAfter: false, message: "§c[門檻不足] 哨站升至 Lv3 需主基地達到 T3 (Lv3 圍牆)！" };
    }
    if (_curLvM + 1 === 4 && _wallLvM < 4) {
      return { ok: false, closeAfter: false, message: "§c[門檻不足] 哨站升至 Lv4 需主基地達到 T4 (Lv4 圍牆)！" };
    }
    if (typeof _sb_upgradeOutpostMain === "function") {
      let _rUm = _sb_upgradeOutpostMain(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdxM, _isResM ? "res" : "cash", true);
      return { ok: Boolean(_rUm && _rUm.ok), closeAfter: false, message: String((_rUm && _rUm.message) || "§c前哨主堡擴建失敗") };
    }
    return { ok: false, message: "§c前哨主堡擴建系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_spec:") === 0) {
    let _psO = _sb_kind.split(":");
    let _opIdxD = parseInt(_psO[1] || "0", 10);
    let _specName = _psO[2] || "bunker";
    let _curMainLvS = _sb_p.contains("sb_wf_main_lv_" + _opIdxD) ? _sb_p.getInt("sb_wf_main_lv_" + _opIdxD) : 0;
    if (_curMainLvS < 2) {
      return { ok: false, closeAfter: false, message: "§c[前哨等級不足] §f專精改裝需先將哨站主堡升級至 Lv2 以上（目前 Lv" + _curMainLvS + "）！" };
    }
    if (typeof _sb_applyOutpostSpec === "function") {
      let _rSp = _sb_applyOutpostSpec(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _specName, _opIdxD, true);
      return { ok: Boolean(_rSp && _rSp.ok), closeAfter: Boolean(_rSp && _rSp.ok), message: String((_rSp && _rSp.message) || "§c前哨專精套用失敗") };
    }
    return { ok: false, message: "§c前哨專精系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_garrison:") === 0) {
    let _opIdxG = parseInt(_sb_kind.substring(17) || "0", 10);
    if (typeof _sb_upgradeOutpostGarrison === "function") {
      let _rUg = _sb_upgradeOutpostGarrison(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdxG, true);
      return { ok: Boolean(_rUg && _rUg.ok), closeAfter: false, message: String((_rUg && _rUg.message) || "§c前哨駐軍擴編失敗") };
    }
    return { ok: false, message: "§c前哨駐軍擴編系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_resupply:") === 0) {
    let _opIdxR = parseInt(_sb_kind.substring(17) || "0", 10);
    if (typeof _sb_upgradeOutpostResupply === "function") {
      let _rUr = _sb_upgradeOutpostResupply(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdxR, true);
      return { ok: Boolean(_rUr && _rUr.ok), closeAfter: false, message: String((_rUr && _rUr.message) || "§c前哨自動補給站升級失敗") };
    }
    return { ok: false, message: "§c前哨自動補給系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_fortify:") === 0) {
    let _opIdxF = parseInt(_sb_kind.substring(16) || "0", 10);
    if (typeof _sb_cmdOutpostFortify === "function") {
      let _okFort = Boolean(_sb_cmdOutpostFortify(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdxF, true));
      return {
        ok: _okFort,
        closeAfter: false,
        message: _okFort ? "§a✔ 已完成橋頭堡鋼鐵加固！" : "§e此據點已完成橋頭堡加固或不符合條件"
      };
    }
    return { ok: false, message: "§c前哨橋頭堡系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_ammo_upg_cash:") === 0 || _sb_kind.indexOf("outpost_ammo_upg_res:") === 0) {
    let _isResA = (_sb_kind.indexOf("outpost_ammo_upg_res:") === 0);
    let _opIdxA = parseInt(_sb_kind.split(":")[1] || "0", 10);
    if (typeof _sb_upgradeOutpostAmmo === "function") {
      let _rUa = _sb_upgradeOutpostAmmo(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdxA, _isResA ? "res" : "cash", true);
      return { ok: Boolean(_rUa && _rUa.ok), closeAfter: false, message: String((_rUa && _rUa.message) || "§c前哨彈藥站升級失敗") };
    }
    return { ok: false, message: "§c前哨彈藥補給站系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_ammo_buy_cash:") === 0 || _sb_kind.indexOf("outpost_ammo_buy_res:") === 0) {
    let _isResAb = (_sb_kind.indexOf("outpost_ammo_buy_res:") === 0);
    let _opIdxAb = parseInt(_sb_kind.split(":")[1] || "0", 10);
    if (typeof _sb_buyOutpostAmmoStock === "function") {
      let _rBa = _sb_buyOutpostAmmoStock(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdxAb, _isResAb ? "res" : "cash", true);
      return { ok: Boolean(_rBa && _rBa.ok), closeAfter: false, message: String((_rBa && _rBa.message) || "§c前哨購彈失敗") };
    }
    return { ok: false, message: "§c前哨彈藥補給站系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_veh_upg:") === 0) {
    let _opIdxV = parseInt(_sb_kind.substring(16) || "0", 10);
    if (typeof _sb_upgradeOutpostVehDepot === "function") {
      let _rUv = _sb_upgradeOutpostVehDepot(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdxV, true);
      return { ok: Boolean(_rUv && _rUv.ok), closeAfter: false, message: String((_rUv && _rUv.message) || "§c前哨載具維修塢升級失敗") };
    }
    return { ok: false, message: "§c前哨載具維修塢系統尚未載入" };
  }

  if (_sb_kind.indexOf("outpost_veh_deploy_light:") === 0 || _sb_kind.indexOf("outpost_veh_deploy_heavy:") === 0) {
    let _isHeavyV = (_sb_kind.indexOf("outpost_veh_deploy_heavy:") === 0);
    let _opIdxVd = parseInt(_sb_kind.split(":")[1] || "0", 10);
    if (typeof _sb_deployOutpostVehicle === "function") {
      let _rDv = _sb_deployOutpostVehicle(_sb_srv, _sb_lvl, _sb_p, _sb_pl, _opIdxVd, _isHeavyV ? "heavy" : "light", true);
      return { ok: Boolean(_rDv && _rDv.ok), closeAfter: false, message: String((_rDv && _rDv.message) || "§c前哨載具部署失敗") };
    }
    return { ok: false, message: "§c前哨載具部署系統尚未載入" };
  }

  if (_sb_kind.indexOf("bp:") === 0) {
    let _bpBridge = _sb_cls("com.starfall.bridge.StarfallBackpackBridge");
    if (!_bpBridge) return { ok: false, message: "§c背包個人升級橋接尚未就緒" };
    let _itemPath = _sb_kind.substring(3);
    let _resBp = String(_bpBridge.equipOrUpgradeBackpack(_sb_pl, "sophisticatedbackpacks:" + _itemPath) || "");
    if (_resBp === "ALREADY_OWNED") {
      return { ok: false, message: "§e你已擁有同階或更高階背包（已全額退款）！" };
    }
    if (_resBp === "OK_UPGRADED" || _resBp === "OK_EQUIPPED") {
      return {
        ok: true,
        message: (_resBp === "OK_UPGRADED")
          ? "§a✔ 個人背包已升級並自動保留原物穿戴於背部槽！"
          : "§a✔ 個人戰術背包已自動穿戴於背部槽！"
      };
    }
    return { ok: false, message: "§c個人背包裝備失敗：" + _resBp };
  }

  if (_sb_kind.indexOf("bp_upg:") === 0) {
    let _bpBridgeU = _sb_cls("com.starfall.bridge.StarfallBackpackBridge");
    if (!_bpBridgeU) return { ok: false, message: "§c背包個人升級橋接尚未就緒" };
    let _upgPath = _sb_kind.substring(7);
    let _resUpg = String(_bpBridgeU.installBackpackUpgrade(_sb_pl, "sophisticatedbackpacks:" + _upgPath) || "");
    if (_resUpg === "NO_BACKPACK") {
      return { ok: false, message: "§c請先裝備或購買一個個人背包再安裝此模組（已全額退款）！" };
    }
    if (_resUpg === "ALREADY_INSTALLED") {
      return { ok: false, message: "§e你的個人背包已安裝此升級模組（已全額退款）！" };
    }
    if (_resUpg === "SLOTS_FULL") {
      return { ok: false, message: "§c個人背包升級槽已滿，請先升級高階背包（已全額退款）！" };
    }
    if (_resUpg === "OK_INSTALLED") {
      return { ok: true, message: "§a✔ 升級模組已自動嵌入你的個人背包並即時生效！" };
    }
    return { ok: false, message: "§c安裝背包升級失敗：" + _resUpg };
  }

  if (_sb_kind.indexOf("imp:") === 0) {
    let _ik = _sb_kind.substring(4);
    let _map = {
      gun_dmg: { key: "sb_imp_gun_dmg_lv", max: 5, label: "義體槍械火力" },
      max_hp: { key: "sb_imp_hp_lv", max: 5, label: "強化生命心臟" },
      armor: { key: "sb_imp_armor_lv", max: 3, label: "皮下抗傷裝甲" },
      speed: { key: "sb_imp_speed_lv", max: 3, label: "伺服機動腿部" },
      crit: { key: "sb_imp_crit_lv", max: 3, label: "神經暴擊瞄準" },
      vamp: { key: "sb_imp_vamp_lv", max: 3, label: "奈米戰場吸血" }
    };
    let _spec = _map[_ik];
    if (!_spec) return { ok: false, message: "§c未知義體項目" };
    let _cur = Math.max(0, Number(_Bridge.getEntityInt(_sb_pl, _spec.key) || 0));
    if (_cur >= _spec.max) return { ok: false, message: "§e" + _spec.label + " 已達最高階 Lv" + _spec.max };
    let _nxt = _cur + 1;
    _Bridge.setEntityInt(_sb_pl, _spec.key, _nxt);
    _Bridge.applyPlayerImplantAttributes(_sb_pl);
    if (_ik === "max_hp") {
      try { _sb_pl.setHealth(Math.min(Number(_sb_pl.getMaxHealth()), Number(_sb_pl.getHealth()) + 4.0)); } catch (_eHpHeal) {}
    }
    return { ok: true, level: _nxt, message: "§a✔ 「" + _spec.label + "」已強化至 §eLv" + _nxt + "/" + _spec.max + "§a（永久跨重生生效）！" };
  }

  if (_sb_kind.indexOf("tur:") === 0) {
    let _ps = _sb_kind.split(":");
    let _eid = parseInt(_ps[1], 10);
    let _act = _ps[2] || "";
    let _tur = _sb_lvl.getEntity(_eid);
    if (!_tur || !_Bridge.isPlayerTurret(_tur)) {
      return { ok: false, message: "§c找不到目標砲塔（可能已被摧毀或移除）" };
    }
    let _wallLv = Math.max(0, _sb_p.getInt("sb_wall_lv"));

    if (_act === "gun") {
      let _gunNs = _ps[3] + ":" + _ps[4];
      let _reqW = parseInt(_ps[5] || "0", 10);
      if (_wallLv < _reqW) {
        return { ok: false, message: "§c此砲塔武器需先完成 §e基地 Lv" + _reqW + "§c（已全額退款）！" };
      }
      if (String(_Bridge.getEntityStr(_tur, "sb_tur_gun_id") || "") === _gunNs) {
        return { ok: false, message: "§e砲塔已裝配此武器" };
      }
      let _accLv = Math.max(0, Number(_Bridge.getEntityInt(_tur, "sb_tur_acc_lv") || 0));
      if (_Bridge.configureTurretGun(_tur, _gunNs, _accLv)) {
        let _aimLv = Math.max(0, Number(_Bridge.getEntityInt(_tur, "sb_tur_aim_lv") || 0));
        let _rofLv = Math.max(0, Number(_Bridge.getEntityInt(_tur, "sb_tur_rof_lv") || 0));
        let _nowTickSh = (_sb_pl && _sb_pl.server) ? Number(_sb_pl.server.tickCount) : 0;
    let _pOn = (_sb_p.getInt("sb_power_lv") > 0 && _sb_p.getInt("sb_power_blackout_until") <= _nowTickSh);
        _Bridge.applyTurretUpgrades(_tur, _aimLv, _rofLv, _pOn ? 2000 : 0, !_pOn, Boolean(_Bridge.getEntityBool(_tur, "sb_tur_standby")));
        return { ok: true, message: "§a✔ 已為砲塔換裝「§b" + ((typeof _sb_zhItemName === "function") ? _sb_zhItemName(_gunNs) : _gunNs) + "§a」（無限彈藥已就緒）！" };
      }
      return { ok: false, message: "§c砲塔裝配槍械失敗" };
    }

    if (_act === "stat") {
      let _sk = _ps[3];
      let _sKey = "sb_tur_" + _sk + "_lv";
      let _curS = Math.max(0, Number(_Bridge.getEntityInt(_tur, _sKey) || 0));
      if (_curS >= 5) return { ok: false, message: "§e此砲塔模組已滿級 Lv5/5" };
      let _nxtS = _curS + 1;
      _Bridge.setEntityInt(_tur, _sKey, _nxtS);
      _Bridge.applyTurretUpgrades(
        _tur,
        Number(_Bridge.getEntityInt(_tur, "sb_tur_aim_lv") || 0),
        Number(_Bridge.getEntityInt(_tur, "sb_tur_rof_lv") || 0),
        0,
        false,
        Boolean(_Bridge.getEntityBool(_tur, "sb_tur_standby"))
      );
      let _sNames = { dmg: "傷害倍率", acc: "精準校準", aim: "高速伺服(瞄速)", rof: "射速超頻" };
      return { ok: true, message: "§a✔ 砲塔「" + (_sNames[_sk] || _sk) + "」已升至 §eLv" + _nxtS + "/5§a！" };
    }

    if (_act === "chassis") {
      let _toType = _ps[3] || "modern";
      let _reqWc = parseInt(_ps[4] || "1", 10);
      if (_wallLv < _reqWc) {
        return { ok: false, message: "§c座架升級需 §e基地 Lv" + _reqWc + "§c（已全額退款）！" };
      }
      if (_Bridge.setTurretChassisType(_tur, _toType)) {
        return { ok: true, message: "§a✔ 砲塔座架已升級為 §b" + _toType.toUpperCase() + "§a（已解鎖更高級槍械欄位）！" };
      }
      return { ok: false, message: "§c座架升級失敗" };
    }

    if (_act === "toggle") {
      let _nxtStb = !Boolean(_Bridge.getEntityBool(_tur, "sb_tur_standby"));
      _Bridge.setEntityBool(_tur, "sb_tur_standby", _nxtStb);
      _Bridge.applyTurretUpgrades(
        _tur,
        Number(_Bridge.getEntityInt(_tur, "sb_tur_aim_lv") || 0),
        Number(_Bridge.getEntityInt(_tur, "sb_tur_rof_lv") || 0),
        0,
        false,
        _nxtStb
      );
      return { ok: true, message: _nxtStb ? "§e砲塔已切換為「待機省電」模式" : "§a砲塔已恢復「自動警戒開火」模式" };
    }

    if (_act === "repair") {
      try {
        _tur.setHealth(Math.max(1.0, Number(_tur.getMaxHealth())));
        return { ok: true, message: "§a✔ 砲塔裝甲已完全修復至 100%" };
      } catch (_eRepT) {
        return { ok: false, message: "§c砲塔修復失敗" };
      }
    }

    if (_act === "pickup") {
      if (_Bridge.pickupTurretSafely(_tur, _sb_pl)) {
        return { ok: true, closeAfter: true, message: "§a✔ 已安全回收砲塔座架（內建槍械已卸除，不掉落多餘槍枝）" };
      }
      return { ok: false, message: "§c砲塔回收失敗" };
    }
  }
  return { ok: false, message: "§c未知動態升級指令" };
}

