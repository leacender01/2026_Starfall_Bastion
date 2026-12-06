// Starfall Bastion v1.0.0 Recipe Blockade & Aesthetic Filtering (M1.3)
// Keeps modern steel/reinforced doors, lights, and FramedBlocks structural blocks,
// seals Create/CBC/RPL/AE2/BridgeMaker, FramedBlocks anti-tamper tools, fixed-wing jets,
// and non-allowlisted Oritech/CelesTech industrial blocks.

ServerEvents.recipes(_rf_ev => {
  try {
    let _rf_patterns = [
      /^mcwdoors:.*(japanese|paper|barn|cottage|western|mystic|nether|bamboo|tropical|swamp|whispering|four_panel|classic_door|beach_door)/,
      /^mcwdoors:wooden_portcullis$/,
      /^mcwlights:.*(framed_torch|candle_holder|chandelier|ceiling_fan_light|soul_classic_street_lamp|soul_double_street_lamp)/
    ];
    for (let _rf_i = 0; _rf_i < _rf_patterns.length; _rf_i++) {
      _rf_ev.remove({ output: _rf_patterns[_rf_i] });
    }

    // R6: System-only Create / CBC / RPL / BridgeMaker player crafting blockade
    _rf_ev.remove({ mod: "create" });
    _rf_ev.remove({ mod: "createbigcannons" });
    _rf_ev.remove({ mod: "ritchiesprojectilelib" });
    _rf_ev.remove({ mod: "bridge_maker" });
    _rf_ev.remove({ output: /^create:/ });
    _rf_ev.remove({ output: /^createbigcannons:/ });
    _rf_ev.remove({ output: /^ritchiesprojectilelib:/ });
    _rf_ev.remove({ output: /^bridge_maker:/ });

    // M1.3: Seal AE2 & non-allowlisted Oritech / CelesTech / MFFS / EasyNPC recipes
    _rf_ev.remove({ mod: "ae2" });
    _rf_ev.remove({ mod: "easy_npc" });
    _rf_ev.remove({ output: /^ae2:/ });
    _rf_ev.remove({ output: /^mffs:(?!projector$|coercion_deriver$|fortron_capacitor$|frequency_card$|blank_card$|scale_module$|speed_module$|capacity_module$|dome_module$).*/ });
    _rf_ev.remove({ output: /^oritech:(?!exo_|iron_plating_block$|carbon_plating_block$).*/ });
    _rf_ev.remove({ output: /^celestech:(?!combat_drone$|holotablet$|drone_hangar$|neural_visor$|advanced_neural_visor$|surveillance_radar$|security_console$|telemetry_chip_1$|rocket_part$).*/ });

    // M1.2 / M1.3 / Stage-1: Seal fixed-wing airplanes & FramedBlocks tampering tools
    _rf_ev.remove({ id: /^superbwarfare:.*(a_10a|j_16|ac_130h|ju_87|kv_16|tom_6)/ });
    _rf_ev.remove({ output: /^superbwarfare:(a_10a|j_16|ac_130h|ju_87|kv_16|tom_6)$/ });
    _rf_ev.remove({ output: /^framedblocks:(framed_wrench|framed_screwdriver|framed_hammer|framed_key|framed_blueprint)$/ });
  } catch (_rf_e) {
    console.warn("[StarfallBastion] Recipe filter warning: " + _rf_e);
  }
});
