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
      title: "§a§l[工程師] 維修槌・工兵工具・裝甲建材",
      recipes: [
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"starfall_bastion:repair_hammer",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"starfall_bastion:sapper_shovel",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:1},sell:{id:"starfall_bastion:sapper_axe",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:2},sell:{id:"starfall_bastion:foxhole_crate",count:1},maxUses:9999,xp:0,rewardExp:0b}',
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
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"minecraft:redstone",count:4},sell:{id:"minecraft:ender_pearl",count:4},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:2},buyB:{id:"starfall_bastion:refined_alloy_ingot",count:4},sell:{id:"celestech:telemetry_chip_1",count:1},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_iron",count:3},buyB:{id:"starfall_bastion:refined_alloy_ingot",count:6},sell:{id:"starfall_bastion:airdrop_beacon",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 2) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:4},buyB:{id:"starfall_bastion:refined_alloy_ingot",count:8},sell:{id:"celestech:security_console",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_wallLv >= 3) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_iron",count:5},buyB:{id:"starfall_bastion:refined_alloy_ingot",count:8},sell:{id:"starfall_bastion:artillery_beacon",count:1},maxUses:9999,xp:0,rewardExp:0b}',
        '{buy:{id:"lightmanscurrency:coin_iron",count:6},buyB:{id:"starfall_bastion:refined_alloy_crate",count:1},sell:{id:"celestech:rocket_part",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    if (_sb_wallLv >= 4) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_gold",count:1},buyB:{id:"starfall_bastion:refined_alloy_crate",count:1},sell:{id:"celestech:advanced_neural_visor",count:1},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§d§l[科技物資] 幣＋精煉合金：遙測・信標・護目鏡", recipes: _r };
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
      '{buy:{id:"lightmanscurrency:coin_iron",count:6},sell:{id:"minecraft:totem_of_undying",count:1},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    return { title: "§a§l[戰地醫護] 醫療包・防彈插板與軍需救急補給", recipes: _r };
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
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"starfall_bastion:refined_alloy_ingot",count:12},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:ah_6"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:2},buyB:{id:"starfall_bastion:refined_alloy_ingot",count:16},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:littlebird_armed"}}},maxUses:9999,xp:0,rewardExp:0b}',
      '{buy:{id:"lightmanscurrency:coin_gold",count:3},buyB:{id:"starfall_bastion:refined_alloy_crate",count:1},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"superbwarfare:mi_28"}}},maxUses:9999,xp:0,rewardExp:0b}'
    ];
    if (_sb_wallLv >= 5) {
      _r.push(
        '{buy:{id:"lightmanscurrency:coin_gold",count:4},buyB:{id:"starfall_bastion:refined_alloy_crate",count:2},sell:{id:"superbwarfare:container",count:1,components:{"minecraft:block_entity_data":{id:"superbwarfare:container",EntityType:"fcp:ka52"}}},maxUses:9999,xp:0,rewardExp:0b}'
      );
    }
    return { title: "§6§l[載具官] 武裝直升機・快艇・無人機", recipes: _r };
  }

  if (_sb_key === "veh_heavy") {
    return {
      title: "§6§l[載具官] 充電維修・重砲・AP/飛彈軍械",
      recipes: [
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
    { catId: "med_gear", label: "圖騰背包" }
  ],
  veh: [
    { catId: "veh_ground", label: "裝甲戰車" },
    { catId: "veh_air", label: "空軍戰機" },
    { catId: "veh_heavy", label: "重砲飛彈" }
  ]
};

function _sb_getShopTabsForCat(_sb_cat) {
  let _k = String(_sb_cat || "").toLowerCase();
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
      b1_ae2: { desc: "解鎖 B1 地下室 AE2 中樞倉儲機房，支援車隊卸貨入庫與基地升級／商店自動扣料", prereq: "需圍牆 Lv2・礦哨產出須經車隊陸運回基地" },
      ae2_lv2: { desc: "擴充 B1 中樞倉儲 8×256k 晶元並開放 B1 倉儲戰備彈藥空投配發（無遠端量子傳礦）", prereq: "需圍牆 Lv3＋電網 Lv2" },
      ae2_lv3: { desc: "全員解鎖基地無線合成終端與第二組 10×256k 超大容量中樞倉儲網路", prereq: "需圍牆 Lv4＋電網 Lv3" },
      power_grid: { desc: "供電基地砲塔、AE2、雷射礦機並提供全軍戰術增益", prereq: "需圍牆 Lv" + (_powerLv + 1) + "（停電將導致砲塔停機）" },
      army_upgrade: { desc: "全面提升基地守衛與五路戰線士兵的裝備階級與出兵數量", prereq: "兵營階級不可超過圍牆 Lv" + _wallLv },
      ct_drone_hangar: { desc: "部署防空戰鬥無人機巡航基地上空，自動截擊來襲敵機與空投威脅", prereq: "需圍牆 Lv2＋電網 Lv1" },
      ct_weather_shield: { desc: "在基地 120m 範圍展開氣象護盾，免疫末日風暴與酸雨侵蝕", prereq: "需電網 Lv1" },
      ct_stellar_cannon: { desc: "建造恆星軌道砲，可遠距轟擊並摧毀敵方主堡護盾塔", prereq: "需圍牆 Lv3＋電網 Lv2" },
      ct_rocket_shipyard: { desc: "建造太空船塢以發射軌道礦產輸出合約換取高階遙測晶片", prereq: "需圍牆 Lv3＋電網 Lv2＋AE2" },
      mffs_gate_shield: { desc: "於基地四門展開 2000 HP 優先抗傷 MFFS 力場護盾並自動回充", prereq: "需圍牆 Lv2＋電網 Lv2" },
      security_minefield: { desc: "於外門周圍布設 12 組零誤傷智慧反步兵雷區", prereq: "需圍牆 Lv2" },
      res_miner_yield: { desc: "軌道研發：所有已奪取礦點哨站鑽探加速且每箱精煉合金產量翻倍（×2）", prereq: "需太空船塢或圍牆 Lv3＋火箭組件×2" },
      res_turret_overclock: { desc: "軌道研發：全體砲塔傷害 +35% 且額外鎖定 +1 目標", prereq: "需太空船塢或圍牆 Lv3＋火箭組件×2" },
      res_guard_augments: { desc: "軌道研發：我方衛隊常駐抗性 I＋迅捷 I 強化", prereq: "需太空船塢或圍牆 Lv3＋火箭組件×2" },
      gate_upgrade: { desc: "全面強化基地四座城門耐打度、防爆能力與自動近距感應", prereq: "下一階需圍牆 Lv" + _gateLv },
      repair_gates: { desc: "立即修復破損城門與外圍受損圍牆方塊", prereq: "免材料快速搶修（5 銅）" },
      repair_all_base: { desc: "掃描並統一修復四門、電網與基地內所有破損結構", prereq: "免材料全基地總搶修（1 銅）" },
      gunsmith: { desc: "解鎖或升級戰術槍匠官，開放更高階槍械、瞄具與回收賣槍", prereq: "Lv2 需圍牆 Lv2・Lv3 需圍牆 Lv4" },
      tech_trader: { desc: "解鎖科技物資商：收購多餘礦石並代工 CelesTech/AE2 元件", prereq: "T0 即可解鎖・換幣與科技核心" },
      engineer: { desc: "解鎖基地工程師：販售供電設施、工業自動化零件、防爆建材與 MFFS", prereq: "需圍牆 Lv2" },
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
    if (_uk.indexOf("slot_upg:") === 0) {
      return { description: _desc || "獨立解鎖或升階此主基地設施槽位（免綁定外牆線性等級，由統一金庫與倉儲直接扣料）", prereqHint: _prereq || "模組化設施槽位・可依戰術自由優先投資" };
    }
    if (_uk.indexOf("wall_dir:") === 0) {
      return { description: _desc || "獨立強化該方位外牆裝甲材質、胸牆高度、外環尖刺拒馬與抗破障減傷倍率", prereqHint: _prereq || "東西南北四向牆面可各自獨立升級至 Lv5" };
    }
    if (_uk.indexOf("gate_dir:") === 0) {
      return { description: _desc || "獨立換裝該方位防爆城門結構、提升最大耐久上限並加裝門側防禦", prereqHint: _prereq || "東西南北四座城門可各自獨立升級至 Lv4" };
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
    return { description: _desc || "幣＋精煉合金換取戰術遙測晶片、信標與神經護目鏡", prereqHint: _prereq || "可用於基地擴建、載具與軌道研發" };
  }
  if (_cat.indexOf("eng_") === 0) {
    return { description: _desc || "工業供電網路、自動化零件、防爆建材與 MFFS 力場防禦組件", prereqHint: _prereq || "建議搭配礦點哨站陸運合金與基地電網使用" };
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
      : "§f這個分頁目前沒有可買項目：可能已全部解鎖，或需要更高的基地／軍需等級。請於 3×3 戰略沙盤查看解鎖條件。";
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
    _uOk = Boolean(_sb_executeUpgrade(_sb_srv, _sb_overworld, _sb_p, _sb_pl, _offer.upgradeKind));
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

function _sb_refillSmartAmmoAndPlates(_sb_srv, _sb_pl) {
  if (!_sb_srv || !_sb_pl) return { ok: false };
  let _ow = _sb_srv.overworld();
  let _p = _sb_srv.persistentData;
  let _res = _sb_autoBuyLoadout(_sb_srv, _ow, _p, _sb_pl, null);
  try {
    // Ensure equipped chestplate / armor plates carry unbreakable durability protection
    let _DC = _sb_cls("net.minecraft.core.component.DataComponents");
    let _UB = _sb_cls("net.minecraft.world.item.component.Unbreakable");
    let _chest = _sb_pl.getInventory().armor.get(2);
    if (_chest && !_chest.isEmpty() && _DC && _UB) {
      _chest.set(_DC.UNBREAKABLE, new _UB(true));
    }
  } catch (_eUb) {}
  return _res;
}


