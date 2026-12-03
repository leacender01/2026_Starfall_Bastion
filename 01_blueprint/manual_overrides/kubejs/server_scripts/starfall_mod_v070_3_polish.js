// Priority: 1
// Starfall Bastion v0.70.3 UX Polish & Live Feedback Inbox (Mode B Patch #3/3)

function _sb_getV0703Summary() {
  return {
    version: "0.70.3",
    pillars: [
      "tw_lang_wave1",
      "warfront_road_smoothness",
      "zero_raw_id_hints",
      "intuitive_shop_progression",
      "player_feedback_inbox"
    ]
  };
}

/**
 * Write a live player bug report or idea suggestion into GAMEDIR/starfall_feedback_inbox.jsonl
 * via StarfallFeedbackBridge (append-only, outside world/, 30s per-player cooldown).
 */
function _sb_cmdSubmitFeedback(_srv, _lvl, _p, _pl, _kind, _rawMsg, _bypassCd) {
  let _normKind = (String(_kind || "bug").toLowerCase() === "idea") ? "idea" : "bug";
  let _msg = String(_rawMsg || "").trim();
  let _reply = (_txt) => {
    if (typeof _sb_replyTarget === "function") {
      _sb_replyTarget(_pl, _txt);
    } else if (_pl && typeof _pl.tell === "function") {
      _pl.tell(_txt);
    } else if (_srv) {
      console.info("[Feedback] " + _txt);
    }
  };

  if (_msg.length < 2) {
    _reply("§c[回報太短] §f請至少輸入 2 個字元說明遇到的問題或點子建議。");
    return { ok: false, err: "TOO_SHORT" };
  }

  try {
    let _FeedbackBridge = (typeof _sb_cls === "function")
      ? _sb_cls("com.starfall.bridge.StarfallFeedbackBridge")
      : Java.loadClass("com.starfall.bridge.StarfallFeedbackBridge");
    let _ver = String((_sb_getV0703Summary && _sb_getV0703Summary().version) || "0.70.3");
    let _ow = _lvl || (_srv && _srv.overworld ? _srv.overworld() : null);
    let _day = (_ow && typeof _ow.dayTime === "function") ? Math.max(1, Math.floor(Number(_ow.dayTime()) / 24000) + 1) : 1;
    let _px = _pl ? Math.floor(Number(_pl.x || 0)) : 0;
    let _py = _pl ? Math.floor(Number(_pl.y || 0)) : 0;
    let _pz = _pl ? Math.floor(Number(_pl.z || 0)) : 0;

    let _res = String(_FeedbackBridge.submitFeedback(
      _pl || null,
      _normKind,
      _msg,
      _ver,
      _day,
      _px,
      _py,
      _pz,
      Boolean(_bypassCd)
    ));

    if (_res.indexOf("OK:") === 0) {
      let _fbId = _res.substring(3);
      let _tagLabel = (_normKind === "idea") ? "點子建議" : "問題回報";
      _reply("§a[已收錄 " + _fbId + "] §f你的" + _tagLabel + "已寫入正式服排程信箱，將於下個評估批次凍結審核並排入修正！");
      return {
        ok: true,
        id: _fbId,
        kind: _normKind,
        inboxPath: String(_FeedbackBridge.getInboxPathString())
      };
    }
    if (_res === "ERR:TOO_SHORT") {
      _reply("§c[回報太短] §f請至少輸入 2 個字元說明問題或點子。");
      return { ok: false, err: "TOO_SHORT" };
    }
    if (_res.indexOf("ERR:COOLDOWN:") === 0) {
      let _sec = _res.substring("ERR:COOLDOWN:".length);
      _reply("§e[提交過於頻繁] §f請稍候 §b" + _sec + " 秒§f 後再提交下一則回報。");
      return { ok: false, err: _res };
    }
    _reply("§c[回報寫入失敗] §f" + _res);
    return { ok: false, err: _res };
  } catch (_fbErr) {
    _reply("§c[回報系統例外] §f" + String(_fbErr));
    return { ok: false, err: String(_fbErr) };
  }
}
