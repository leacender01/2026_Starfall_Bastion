// Aesthetic filtering for v0.23.0 modern post-apocalyptic consistency.
// Keeps modern steel/reinforced doors & modern street/ceiling lights while hiding medieval/wooden variants.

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
    // R6: System-only Create / CBC / RPL player crafting blockade
    _rf_ev.remove({ mod: "create" });
    _rf_ev.remove({ mod: "createbigcannons" });
    _rf_ev.remove({ mod: "ritchiesprojectilelib" });
    _rf_ev.remove({ output: /^create:/ });
    _rf_ev.remove({ output: /^createbigcannons:/ });
    _rf_ev.remove({ output: /^ritchiesprojectilelib:/ });
  } catch (_rf_e) {
    console.warn("[StarfallBastion] Recipe filter warning: " + _rf_e);
  }
});
