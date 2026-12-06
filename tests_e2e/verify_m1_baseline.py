"""M1-Refresh Baseline Gate verification suite for Starfall Bastion 1.0 (v1.0.0).

Gaming-Safe Colab Cloud Offload Mode:
  - By default (--static-only or Colab guard), runs ONLY local CPU/disk static + CI checks
    and NEVER spawns a local Minecraft server JVM or local 4090 Ollama.
  - Runtime M1 probe (`m1_baseline_verify`) + Area K domain checks run on Google Colab via:
      tests_e2e/colab_parallel_runner.py --mode fast --probes all_domains,m1_baseline_verify --keep-warm
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
from typing import Any, Callable, Sequence
import zipfile

TESTS_ROOT = Path(__file__).resolve().parent
if str(TESTS_ROOT) not in sys.path:
    sys.path.insert(0, str(TESTS_ROOT))

from config import (
    ARTIFACTS_DIR,
    BLUEPRINT_DIR,
    JAVAP_21_EXE,
    PACK_DIR,
    REPO_ROOT,
    SOURCE_CLIENT_DIR,
    SOURCE_SERVER_DIR,
    TEST_PLAYER_P1,
    TEST_RCON_PORT,
    TEST_SERVER_PORT,
    TMP_SERVER_DIR,
    TOOLS_DIR,
)
from probe_bridge import PROBE_SRV_FILENAME, build_server_probe_js, run_probe
from safety import (
    ensure_dir,
    is_dir,
    is_file,
    read_json_utf8,
    read_text_utf8,
    run_static_gate,
    snapshot_d_server,
    verify_d_server_untouched,
    win_long_path,
    write_json_utf8,
)
from server_manager import IsolatedServerManager, ensure_clean_world_snapshot
from suites import wait_ticks

REMOVED_MOD_SLUGS: frozenset[str] = frozenset(
    {
        # Stage 1 initial 5
        "building-gadgets",
        "tempad",
        "structurize",
        "blockui",
        "domum-ornamentum",
        # M1-Refresh 20
        "sophisticated-backpacks",
        "sophisticated-core",
        "ftb-ultimine",
        "bridging-mod",
        "ftb-essentials",
        "ftb-quests-forge",
        "ftb-chunks-forge",
        "ftb-teams-forge",
        "ftb-library-forge",
        "abandoned-city-buildings",
        "recruits",
        "corpse",
        "lootr",
        "crafting-tweaks",
        "polymorph",
        "longer-days",
        "roadweaver",
        "in-control",
        "the-hordes",
        "atlas-lib",
    }
)

REMOVED_JAR_PREFIXES: tuple[str, ...] = (
    "buildinggadgets2",
    "tempad",
    "structurize",
    "blockui",
    "domum-ornamentum",
    "domum_ornamentum",
    "sophisticatedbackpacks",
    "sophisticatedcore",
    "ftb-ultimine",
    "ftbultimine",
    "bridgingmod",
    "ftb-essentials",
    "ftbessentials",
    "ftb-quests",
    "ftbquests",
    "ftb-chunks",
    "ftbchunks",
    "ftb-teams",
    "ftbteams",
    "ftb-library",
    "ftblibrary",
    "abandoned_city_buildings",
    "abandoned-city-buildings",
    "recruits",
    "corpse",
    "lootr",
    "craftingtweaks",
    "crafting-tweaks",
    "polymorph",
    "longerdays",
    "longer-days",
    "roadweaver",
    "incontrol",
    "in-control",
    "the-hordes",
    "hordes",
    "atlaslib",
    "atlas-lib",
)

COMMON_MIXINS_EXPECTED: tuple[str, ...] = (
    "MffsForceFieldBlockImplMixin",
    "SuperbWarfareVehicleMixin",
    "VehicleMotionUtilsMixin",
    "ReviveEventServerMixin",
    "BleedingMixin",
    "CreateObbNullGuardMixin",
    "MffsProjectorLightDeadlockMixin",
)

CLIENT_MIXINS_EXPECTED: tuple[str, ...] = (
    "ClientPreventGunClickMixin",
    "AimKeyMixin",
    "XaeroMinimapRendererMixin",
    "XaeroRadarRendererMixin",
    "XaeroWaypointTeleportMixin",
    "XaeroMinimapProcessorMixin",
    "XaeroWorldMapCaveTpMixin",
    "NeatHealthBarRendererMixin",
)


def _configure_utf8() -> None:
    for stream in (sys.stdout, sys.stderr):
        reconf = getattr(stream, "reconfigure", None)
        if callable(reconf):
            reconf(encoding="utf-8", errors="replace")


def _sha1_file(path: Path) -> str:
    h = hashlib.sha1()
    with open(win_long_path(path), "rb") as fh:
        while True:
            chunk = fh.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest().lower()


def _run_py_tool(script_path: Path, args: Sequence[str] = (), *, timeout: int = 180) -> tuple[bool, str]:
    if not is_file(script_path):
        return False, f"Missing tool script: {script_path}"
    proc = subprocess.run(
        [sys.executable, str(script_path), *args],
        cwd=str(PACK_DIR),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
    )
    tail = (proc.stdout + "\n" + proc.stderr).strip()[-600:]
    return proc.returncode == 0, f"rc={proc.returncode}; {tail}"


def _check_charter_and_docs() -> tuple[bool, str]:
    errs: list[str] = []
    charter_p = PACK_DIR / "00_pack_charter.json"
    if not is_file(charter_p):
        return False, "Missing 00_pack_charter.json"
    charter = read_json_utf8(charter_p)
    if charter.get("version") != "1.0.0":
        errs.append(f"00_pack_charter.json version={charter.get('version')!r} != '1.0.0'")
    if charter.get("is_released") is not False:
        errs.append(f"is_released={charter.get('is_released')!r} != False")
    if charter.get("mc_version") != "1.21.1" or charter.get("loader") != "neoforge":
        errs.append(f"mc/loader mismatch: {charter.get('mc_version')}/{charter.get('loader')}")

    charter_raw = read_text_utf8(charter_p)
    if "180" not in charter_raw:
        errs.append("00_pack_charter.json missing 180m corridor spec")
    if "精煉合金" not in charter_raw or "科技核心" not in charter_raw:
        errs.append("00_pack_charter.json missing 3-resource economy terms")

    gs = charter.get("gameplay_specs") or {}
    revive_spec = gs.get("revive_and_death") or {}
    if revive_spec.get("downed_timer_seconds") != 75:
        errs.append(f"downed_timer_seconds={revive_spec.get('downed_timer_seconds')!r} != 75")
    endgame_str = json.dumps(gs.get("building_defense_and_endgame") or {}, ensure_ascii=False)
    if "180" not in endgame_str:
        errs.append("building_defense_and_endgame missing 180s nuke holdout")
    prog_str = json.dumps(gs.get("progression_and_time") or {}, ensure_ascii=False)
    if "80" not in prog_str or "20" not in prog_str:
        errs.append("progression_and_time missing 80/20 threat scaling")

    pillars_str = json.dumps(charter.get("core_pillars", []), ensure_ascii=False)
    for legacy_claim in ("Building Gadgets", "Structurize", "Tempad", "112", "FTB Quests"):
        if legacy_claim.lower() in pillars_str.lower():
            errs.append(f"core_pillars still mentions legacy '{legacy_claim}'")

    # 1.0.0 version lock across neoforge.mods.toml, starfall_build_meta.json, watermark, CHANGELOG.md
    mods_toml_p = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "META-INF" / "neoforge.mods.toml"
    if not is_file(mods_toml_p):
        errs.append("Missing sidecar neoforge.mods.toml")
    else:
        mt_txt = read_text_utf8(mods_toml_p)
        if not re.search(r'version\s*=\s*["\']1\.0\.0["\']', mt_txt):
            errs.append("neoforge.mods.toml missing version='1.0.0'")
        if "easy_npc" not in mt_txt or "AFTER" not in mt_txt:
            errs.append("neoforge.mods.toml missing easy_npc ordering='AFTER'")

    srv_meta_p = SOURCE_SERVER_DIR / "config" / "starfall_build_meta.json"
    if not is_file(srv_meta_p):
        errs.append("Missing server starfall_build_meta.json")
    else:
        meta_j = read_json_utf8(srv_meta_p)
        if meta_j.get("version") != "1.0.0":
            errs.append(f"server starfall_build_meta.json version={meta_j.get('version')!r} != '1.0.0'")

    wm_p = SOURCE_CLIENT_DIR / "config" / "fancymenu" / "factory_watermark.txt"
    if not is_file(wm_p):
        errs.append("Missing 03_instance/client/config/fancymenu/factory_watermark.txt")
    else:
        wm_txt = read_text_utf8(wm_p)
        if "1.0.0" not in wm_txt:
            errs.append("factory_watermark.txt missing '1.0.0'")

    # FTB Quests chapters retired in M1-Refresh
    ch_dir = BLUEPRINT_DIR / "chapters"
    if is_dir(ch_dir):
        rem_ch = list(ch_dir.glob("ch*.json"))
        if rem_ch:
            errs.append(f"FTB Quests chapters still present in 01_blueprint/chapters: {[p.name for p in rem_ch]}")

    cl_p = PACK_DIR / "CHANGELOG.md"
    if not is_file(cl_p):
        errs.append("Missing CHANGELOG.md")
    else:
        cl_txt = read_text_utf8(cl_p)
        if "1.0.0" not in cl_txt:
            errs.append("CHANGELOG.md missing '1.0.0'")

    agents_p = PACK_DIR / "AGENTS.md"
    if not is_file(agents_p):
        errs.append("Missing AGENTS.md")
    else:
        agents_txt = read_text_utf8(agents_p)
        if "1.0.0" not in agents_txt and "v1.0.0" not in agents_txt:
            errs.append("AGENTS.md does not reference 1.0.0")

    skill_mc = REPO_ROOT / ".agent" / "skills" / "mc-factory-workflow" / "SKILL.md"
    if not is_file(skill_mc):
        errs.append("Missing mc-factory-workflow SKILL.md")
    else:
        skill_txt = read_text_utf8(skill_mc)
        if "colab_parallel_runner.py" not in skill_txt or "1.0.0" not in skill_txt:
            errs.append("mc-factory-workflow/SKILL.md missing Colab offload or 1.0.0 rules")

    skill_arch = REPO_ROOT / ".agent" / "skills" / "architect-theme-qa" / "SKILL.md"
    if not is_file(skill_arch):
        errs.append("Missing architect-theme-qa SKILL.md")
    else:
        if "colab_vlm_runner.py" not in read_text_utf8(skill_arch):
            errs.append("architect-theme-qa/SKILL.md missing colab_vlm_runner.py")

    return len(errs) == 0, "; ".join(errs) or "version=1.0.0 locked, ftbquests_retired, skills_colab_intact"


def _check_mod_list_and_jars() -> tuple[bool, str]:
    errs: list[str] = []
    ml_p = BLUEPRINT_DIR / "mod_list.json"
    if not is_file(ml_p):
        return False, "Missing 01_blueprint/mod_list.json"
    ml = read_json_utf8(ml_p)
    mods = ml.get("mods", [])
    total_notes = (ml.get("_notes") or {}).get("total_mods")
    if total_notes != 116 or len(mods) != 116:
        errs.append(f"total_mods={total_notes}, len(mods)={len(mods)} (expected 116)")

    slugs = {str(m.get("slug", "")).lower() for m in mods}
    found_banned = sorted(slugs & REMOVED_MOD_SLUGS)
    if found_banned:
        errs.append(f"removed slugs still in mod_list.json: {found_banned}")

    for req_slug in ("framedblocks", "lightmans-currency", "guideme", "rexs-city-craft", "balm"):
        if req_slug not in slugs:
            errs.append(f"required retained slug missing from mod_list.json: {req_slug}")

    sidecar_entry = next((m for m in mods if m.get("slug") == "starfall-structurize-bridge"), None)
    dist_jar = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
    if not is_file(dist_jar):
        errs.append("Missing sidecar dist jar")
        dist_sha1 = ""
    else:
        dist_sha1 = _sha1_file(dist_jar)
        if not sidecar_entry or str(sidecar_entry.get("sha1", "")).lower() != dist_sha1:
            errs.append("mod_list.json sidecar sha1 mismatch vs dist jar")

    expected_srv: set[str] = set()
    expected_cli: set[str] = set()
    for m in mods:
        fn = str(m.get("filename") or "")
        side = str(m.get("side") or "both").lower()
        if side in ("both", "server"):
            expected_srv.add(fn)
        if side in ("both", "client"):
            expected_cli.add(fn)

    for label, mods_dir, expected in (
        ("server", SOURCE_SERVER_DIR / "mods", expected_srv),
        ("client", SOURCE_CLIENT_DIR / "mods", expected_cli),
    ):
        if not is_dir(mods_dir):
            errs.append(f"Missing {label} mods dir")
            continue
        actual_jars = {p.name for p in mods_dir.glob("*.jar")}
        for jn in sorted(actual_jars):
            low = jn.lower()
            if low.startswith(REMOVED_JAR_PREFIXES):
                errs.append(f"{label} still has banned jar: {jn}")
        stale = sorted(actual_jars - expected)
        if stale:
            errs.append(f"{label} has stale jars not in mod_list.json: {stale[:5]}")
        sidecar_inst = mods_dir / dist_jar.name
        if not is_file(sidecar_inst):
            errs.append(f"{label} missing sidecar jar")
        elif dist_sha1 and _sha1_file(sidecar_inst) != dist_sha1:
            errs.append(f"{label} sidecar sha1 mismatch")

    return len(errs) == 0, "; ".join(errs) or f"mods=116, 25_removed_clean, sidecar_sha1={dist_sha1[:12]}"


def _check_sidecar_jar() -> tuple[bool, str]:
    errs: list[str] = []
    dist_jar = BLUEPRINT_DIR / "sidecars" / "starfall_structurize_bridge" / "dist" / "starfall_structurize_bridge-1.0.0.jar"
    if not is_file(dist_jar):
        return False, "Missing sidecar dist jar"

    with zipfile.ZipFile(win_long_path(dist_jar), "r") as zf:
        names = set(zf.namelist())
        if "META-INF/neoforge.mods.toml" not in names:
            errs.append("Missing META-INF/neoforge.mods.toml in jar")
        else:
            toml_txt = zf.read("META-INF/neoforge.mods.toml").decode("utf-8", errors="replace")
            if re.search(r'modId\s*=\s*["\']structurize["\']', toml_txt):
                errs.append("neoforge.mods.toml still declares structurize dependency")
            if not re.search(r'version\s*=\s*["\']1\.0\.0["\']', toml_txt):
                errs.append("jar neoforge.mods.toml missing version='1.0.0'")
            if "easy_npc" not in toml_txt or "AFTER" not in toml_txt:
                errs.append("jar neoforge.mods.toml missing easy_npc ordering='AFTER'")

        if "shouldersurfing_plugin.json" not in names:
            errs.append("Missing shouldersurfing_plugin.json at sidecar JAR root")
        else:
            sp_json = json.loads(zf.read("shouldersurfing_plugin.json").decode("utf-8", errors="replace"))
            eps = sp_json.get("entrypoints") or []
            if "com.starfall.bridge.client.StarfallShoulderPlugin" not in eps:
                errs.append(f"shouldersurfing_plugin.json unexpected entrypoints: {eps}")

        if "starfall_structurize_bridge.mixins.json" not in names:
            errs.append("Missing starfall_structurize_bridge.mixins.json")
        else:
            m_raw = zf.read("starfall_structurize_bridge.mixins.json").decode("utf-8", errors="replace")
            for bad in ("structurize", "buildinggadgets", "tempad", "recruits", "lootr", "sophisticated"):
                if bad in m_raw.lower():
                    errs.append(f"mixins.json references {bad}")
            m_cfg = json.loads(m_raw)
            common_list = set(m_cfg.get("mixins") or [])
            client_list = set(m_cfg.get("client") or [])
            for cm in COMMON_MIXINS_EXPECTED:
                if cm not in common_list:
                    errs.append(f"mixins.json missing common mixin '{cm}'")
            for clm in CLIENT_MIXINS_EXPECTED:
                if clm in common_list:
                    errs.append(f"Client-only mixin '{clm}' placed in common 'mixins' array!")
                if clm not in client_list:
                    errs.append(f"mixins.json missing client mixin '{clm}'")

        req_classes = (
            "com/starfall/bridge/StarfallHoloNetwork$OpenTerminalPayload.class",
            "com/starfall/bridge/StarfallHoloNetwork$TerminalActionPayload.class",
            "com/starfall/bridge/StarfallHoloNetwork$SyncCorridorTelemetryPayload.class",
            "com/starfall/bridge/StarfallHoloNetwork$SyncNpcVisualStatePayload.class",
            "com/starfall/bridge/StarfallHoloNetwork$NpcCalloutPayload.class",
            "com/starfall/bridge/StarfallHoloNetwork$SyncTelemetryPayload.class",
            "com/starfall/bridge/StarfallHoloNetwork$SyncCarryStatePayload.class",
            "com/starfall/bridge/StarfallHoloNetwork$SyncSpottedEntitiesPayload.class",
            "com/starfall/bridge/StarfallHoloNetwork$Ping3DPayload.class",
            "com/starfall/bridge/StarfallStructurizeBridge.class",
            "com/starfall/bridge/StarfallCbcTurretBridge.class",
            "com/starfall/bridge/StarfallTrashDropFilter.class",
            "com/starfall/bridge/StarfallCreateMechanismController.class",
            "com/starfall/bridge/StarfallBackpackBridge.class",
            "com/starfall/bridge/client/StarfallShoulderPlugin.class",
        )
        for rc in req_classes:
            if rc not in names:
                errs.append(f"Missing class in sidecar jar: {rc}")

        if "com/starfall/bridge/StarfallStructurizeBridge.class" in names:
            raw_bridge = zf.read("com/starfall/bridge/StarfallStructurizeBridge.class")
            if b"com/ldtteam/structurize" in raw_bridge:
                errs.append("StarfallStructurizeBridge.class still references com/ldtteam/structurize")
            if b"setInfiniteAmmo" in raw_bridge and is_file(JAVAP_21_EXE):
                jp_sb = subprocess.run(
                    [str(JAVAP_21_EXE), "-cp", str(dist_jar), "-c", "com.starfall.bridge.StarfallStructurizeBridge"],
                    capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=15
                )
                jp_lines = jp_sb.stdout.splitlines()
                for idx, line in enumerate(jp_lines):
                    if "setInfiniteAmmo" in line:
                        window = "\n".join(jp_lines[idx : idx + 20])
                        if re.search(r"iconst_1\s*\r?\n\s*\d+:\s*invokestatic\s+#\d+\s+//\s*Method\s+java/lang/Boolean\.valueOf", window):
                            errs.append("StarfallStructurizeBridge.class still calls setInfiniteAmmo(true)")
                            break

        if "com/starfall/bridge/StarfallCbcTurretBridge.class" in names:
            raw_cbc = zf.read("com/starfall/bridge/StarfallCbcTurretBridge.class")
            if b"buildinggadgets2" in raw_cbc:
                errs.append("StarfallCbcTurretBridge.class still references buildinggadgets2")

        if "com/starfall/bridge/StarfallTrashDropFilter.class" in names:
            raw_tdf = zf.read("com/starfall/bridge/StarfallTrashDropFilter.class")
            for jet in (b"a_10a", b"j_16", b"ac_130h"):
                if jet not in raw_tdf:
                    errs.append(f"StarfallTrashDropFilter.class missing jet filter token {jet.decode()}")

    if is_file(JAVAP_21_EXE):
        for cls_name, req_tok in (
            ("com.starfall.bridge.StarfallHoloNetwork", "SyncSpottedEntitiesPayload"),
            ("com.starfall.bridge.StarfallCreateMechanismController", "setWartimeLockdown"),
            ("com.starfall.bridge.StarfallCreateMechanismController", "triggerGantryCrane"),
            ("com.starfall.bridge.StarfallBackpackBridge", "equipClassRig"),
        ):
            proc = subprocess.run(
                [str(JAVAP_21_EXE), "-cp", str(dist_jar), cls_name],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=15,
            )
            if proc.returncode != 0 or req_tok not in proc.stdout:
                errs.append(f"javap {cls_name} missing {req_tok}")

    return len(errs) == 0, "; ".join(errs) or "mixins_split_ok, shouldersurfing_plugin_ok, expanded_seams_present"


def _check_removed_files_configs_emi_worldgen() -> tuple[bool, str]:
    errs: list[str] = []
    mo = BLUEPRINT_DIR / "manual_overrides"
    removed_paths = (
        mo / "config" / "structurize-server.toml",
        mo / "config" / "recruits-server.toml",
        mo / "config" / "hordes-common.toml",
        mo / "defaultconfigs" / "recruits-server.toml",
        mo / "blueprints",
        mo / "kubejs" / "client_scripts" / "starfall_clean_keybinds.js",
        mo / "resourcepacks" / "Factory_TW_Lang" / "assets" / "domum_ornamentum",
        PACK_DIR / "packwiz_site" / "mods" / "structurize.pw.toml",
        PACK_DIR / "packwiz_site" / "blueprints",
        SOURCE_SERVER_DIR / "config" / "ftbquests",
        SOURCE_CLIENT_DIR / "config" / "ftbquests",
    )
    for rp in removed_paths:
        if is_file(rp) or is_dir(rp):
            errs.append(f"Obsolete path still exists: {rp.relative_to(PACK_DIR)}")

    # Keybindings output check
    kb_out = SOURCE_CLIENT_DIR / "defaultoptions" / "keybindings.txt"
    kb_out_cfg = SOURCE_CLIENT_DIR / "config" / "defaultoptions" / "keybindings.txt"
    if not is_file(kb_out) and not is_file(kb_out_cfg):
        errs.append("Missing defaultoptions/keybindings.txt in 03_instance/client")

    # Config hardening checks
    pr_p = mo / "config" / "playerrevive.json"
    if is_file(pr_p):
        pr_txt = read_text_utf8(pr_p)
        if "1500" not in pr_txt or "hordes:infection" in pr_txt:
            errs.append("playerrevive.json missing 1500 bleedTime or still mentions hordes:infection")

    tur_p = mo / "config" / "tacz_turrets-server.toml"
    if is_file(tur_p) and "consumeAmmo = true" not in read_text_utf8(tur_p):
        errs.append("tacz_turrets-server.toml missing consumeAmmo = true")

    sbw_p = mo / "config" / "superbwarfare-server.toml"
    if is_file(sbw_p):
        sbw_txt = read_text_utf8(sbw_p)
        for req_line in ("repair_cooldown = -1", "vehicle_item_pickup = false", "collect_drops_by_crashing = false"):
            if req_line not in sbw_txt:
                errs.append(f"superbwarfare-server.toml missing '{req_line}'")

    bal_p = mo / "config" / "ballistix-common.toml"
    if not is_file(bal_p):
        errs.append("Missing config/ballistix-common.toml")

    easy_sec_p = mo / "config" / "easy_npc" / "security.cfg"
    if not is_file(easy_sec_p) or "OP_ONLY" not in read_text_utf8(easy_sec_p):
        errs.append("Missing config/easy_npc/security.cfg OP_ONLY")

    lc_cli_p = mo / "config" / "lightmanscurrency-client.txt"
    if is_file(lc_cli_p) and not re.search(r"notificationsInChat\s*=\s*false", read_text_utf8(lc_cli_p)):
        errs.append("lightmanscurrency-client.txt missing notificationsInChat = false")

    rules_p = mo / "defaultconfigs" / "starfall_rules.json"
    if not is_file(rules_p) or "1.0.0" not in read_text_utf8(rules_p):
        errs.append("defaultconfigs/starfall_rules.json missing or not 1.0.0")

    # Worldgen thin-crust & 5 biomes
    dim_p = mo / "kubejs" / "data" / "minecraft" / "dimension" / "overworld.json"
    noise_p = mo / "kubejs" / "data" / "minecraft" / "worldgen" / "noise_settings" / "overworld.json"
    if not is_file(dim_p) or not is_file(noise_p):
        errs.append("Missing thin-crust worldgen dimension/overworld.json or noise_settings/overworld.json")
    else:
        dim_txt = read_text_utf8(dim_p)
        if "minecraft:ocean" in dim_txt:
            errs.append("dimension/overworld.json still contains minecraft:ocean")

    # Curios class_rig slot registration
    curios_hits = list((mo / "kubejs" / "data").rglob("*class_rig*"))
    if not curios_hits:
        curios_txt = "\n".join(read_text_utf8(p) for p in (mo / "kubejs" / "data").rglob("*.json"))
        if "class_rig" not in curios_txt:
            errs.append("kubejs/data missing curios class_rig slot definition")

    # Curated EMI Codex & Recipe filters
    emi_files = [
        mo / "kubejs" / "client_scripts" / "starfall_hide_cbc.js",
        SOURCE_CLIENT_DIR / "kubejs" / "client_scripts" / "factory_tooltips_and_hide.js",
    ]
    emi_combined = "\n".join(read_text_utf8(p) for p in emi_files if is_file(p))
    for req_hide in ("@create", "@createbigcannons", "@mffs", "@easy_npc", "@framedblocks", "a_10a", "j_16", "ac_130h"):
        if req_hide not in emi_combined:
            errs.append(f"EMI hide scripts missing filter for '{req_hide}'")
    if "combat_drone" not in emi_combined or "surveillance_radar" not in emi_combined:
        errs.append("EMI allowlist missing celestech combat_drone/surveillance_radar")

    rec_filter_p = mo / "kubejs" / "server_scripts" / "starfall_recipe_filters.js"
    if not is_file(rec_filter_p):
        errs.append("Missing server_scripts/starfall_recipe_filters.js")
    else:
        rf_txt = read_text_utf8(rec_filter_p)
        for req_jet in ("a_10a", "j_16", "ac_130h", "ju_87", "kv_16", "tom_6"):
            if req_jet not in rf_txt:
                errs.append(f"starfall_recipe_filters.js missing jet recipe ban for '{req_jet}'")
        for req_fb in ("framed_wrench", "framed_hammer", "framed_blueprint"):
            if req_fb not in rf_txt and req_fb not in emi_combined:
                errs.append(f"framedblocks tool '{req_fb}' not sealed")

    # Items & assets check (18 items/blocks)
    items_js_p = mo / "kubejs" / "startup_scripts" / "starfall_items.js"
    if not is_file(items_js_p):
        errs.append("Missing startup_scripts/starfall_items.js")
    else:
        items_txt = read_text_utf8(items_js_p)
        for req_item in ("fort_frame", "tactical_phone", "timed_c4", "ration_can", "flare", "nvg_goggles"):
            if req_item not in items_txt:
                errs.append(f"starfall_items.js missing '{req_item}'")
        if "noCollision" not in items_txt or "maxStackSize(1)" not in items_txt:
            errs.append("starfall_items.js missing fort_frame .noCollision() or crate maxStackSize(1)")

    # clickEvent purge in M1-Refresh owned scripts
    for js_rel in ("starfall_bastion_core.js", "starfall_mod_update_bridge.js"):
        jp = mo / "kubejs" / "server_scripts" / js_rel
        if is_file(jp) and "clickEvent" in read_text_utf8(jp):
            errs.append(f"{js_rel} still contains clickEvent")

    # POI chests zero beacons
    chests_dir = mo / "kubejs" / "data" / "starfall_bastion" / "loot_table" / "chests"
    if is_dir(chests_dir):
        for pf in sorted(chests_dir.glob("poi_*.json")):
            pt = read_text_utf8(pf)
            if "airdrop_beacon" in pt or "artillery_beacon" in pt or '"minecraft:beacon"' in pt:
                errs.append(f"{pf.name} still contains beacon loot")

    # Architect engine catalog disable check for removed mods
    cat_idx_p = REPO_ROOT / "_architect_engine" / "catalogs" / "blocks" / "_index.json"
    if is_file(cat_idx_p):
        cat_txt = read_text_utf8(cat_idx_p).lower()
        for bad_mod in ('"structurize"', '"domum_ornamentum"', '"recruits"', '"lootr"'):
            if bad_mod in cat_txt:
                # Only warn/check if enabled != false; inspect parsed JSON
                cat_j = read_json_utf8(cat_idx_p)
                mods_map = cat_j.get("mods", cat_j) if isinstance(cat_j, dict) else {}
                if isinstance(mods_map, dict):
                    key = bad_mod.strip('"')
                    entry = mods_map.get(key)
                    if isinstance(entry, dict) and entry.get("enabled", True) is True:
                        errs.append(f"_architect_engine catalog _index.json still enables '{key}'")

    sym_pack = PACK_DIR / "SYMBOL_MAP.md"
    sym_truth = PACK_DIR / "02_truth_dump" / "SYMBOL_MAP.md"
    if not is_file(sym_pack) or not is_file(sym_truth):
        errs.append(f"Missing SYMBOL_MAP.md (pack={is_file(sym_pack)}, truth={is_file(sym_truth)})")

    return len(errs) == 0, "; ".join(errs) or "configs_worldgen_emi_curios_items_clean"


def _check_runtime_m1_gate(*, server_port: int, rcon_port: int, tmp_dir: Path) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    d_before = snapshot_d_server()
    ensure_clean_world_snapshot(tmp_dir=tmp_dir, server_port=server_port, rcon_port=rcon_port)
    srv = IsolatedServerManager(tmp_dir=tmp_dir, server_port=server_port, rcon_port=rcon_port)
    srv.stage_clone(
        clean_world=True,
        extra_server_scripts={PROBE_SRV_FILENAME: build_server_probe_js()},
    )
    try:
        srv.start(extra_jvm_flags=["-Dstarfall.update.allowLocalhost=true"])
        run_probe(srv, f"spawn_fake {TEST_PLAYER_P1}")
        wait_ticks(12)

        def rt_boot_logs() -> tuple[bool, str]:
            log_txt = srv.read_latest_log()
            load_m = re.search(
                r"Loaded (\d+)/(\d+) KubeJS server scripts in [\d.]+ s with (\d+) errors and (\d+) warnings",
                log_txt,
            )
            loaded_ok = bool(load_m) and load_m.group(1) == load_m.group(2) and load_m.group(3) == "0"
            own_errs: list[str] = []
            for ln in log_txt.splitlines():
                if "/ERROR]" not in ln and "/WARN]" not in ln:
                    continue
                low = ln.lower()
                if "builtinkubejsclientplugin does not load on server side" in low:
                    continue
                low_no_path = low.replace("2026_starfall_bastion", "")
                if ("[kubejs" in low_no_path) or ("starfall" in low_no_path and "e2e_probe" not in low_no_path) or ("com.starfall.bridge" in low_no_path):
                    own_errs.append(ln.strip()[:220])
            ok = loaded_ok and len(own_errs) == 0
            desc = load_m.group(0) if load_m else "kubejs_load_summary_missing"
            return ok, f"{desc}; own_errors={len(own_errs)} {own_errs[:2]}"

        def rt_m1_probe() -> tuple[bool, str]:
            run_probe(srv, "set_test_topo_seed 20260101", log_wait_sec=8.0)
            res = run_probe(srv, f"m1_baseline_verify {TEST_PLAYER_P1}", log_wait_sec=15.0)
            return bool(res.get("ok")), json.dumps(res, ensure_ascii=False)[:700]

        def rt_reload_clean() -> tuple[bool, str]:
            cur = srv.log_cursor()
            resp = srv.rcon_command("reload")
            matched = srv.wait_for_log(
                r"Loaded (\d+)/(\d+) KubeJS server scripts in [\d.]+ s with (\d+) errors",
                timeout=45.0,
                since_cursor=cur,
            )
            if not matched:
                return False, f"reload summary timeout (rcon={resp!r})"
            m = re.search(r"Loaded (\d+)/(\d+) KubeJS server scripts in [\d.]+ s with (\d+) errors", matched)
            ok = bool(m) and m.group(1) == m.group(2) and m.group(3) == "0"
            new_logs = srv.get_logs_since(cur)
            reload_errs = [
                ln.strip()[:200]
                for ln in new_logs
                if "/ERROR]" in ln and ("kubejs" in ln.lower() or "starfall" in ln.lower())
            ]
            ok = ok and len(reload_errs) == 0
            return ok, f"{matched.strip()}; reload_errs={len(reload_errs)}"

        for tid, desc, fn in (
            ("M1-RT-BOOT", "Isolated server boots with N/N KubeJS scripts and 0 own errors", rt_boot_logs),
            ("M1-RT-PROBE", "In-game M1-Refresh baseline probe", rt_m1_probe),
            ("M1-RT-RELOAD", "Hot /reload reloads N/N KubeJS scripts with 0 errors", rt_reload_clean),
        ):
            t0 = time.monotonic()
            try:
                ok, detail = fn()
            except Exception as exc:
                ok, detail = False, f"Unhandled exception: {exc}"
            results.append(
                {
                    "id": tid,
                    "desc": desc,
                    "ok": bool(ok),
                    "detail": detail,
                    "duration_sec": round(time.monotonic() - t0, 2),
                }
            )
    finally:
        srv.stop()

    d_after = verify_d_server_untouched(d_before)
    results.append(
        {
            "id": "M1-D-SERVER",
            "desc": "Live D:\\server remains 100% untouched after M1 runtime verification",
            "ok": bool(d_after["ok"]),
            "detail": json.dumps(d_after, ensure_ascii=False)[:400],
            "duration_sec": 0.0,
        }
    )
    return results


def main(argv: Sequence[str] | None = None) -> int:
    _configure_utf8()
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--static-only", action="store_true", help="Run only static/CI gates without booting NeoForge")
    ap.add_argument("--allow-local-jvm", action="store_true", help="Explicitly allow local JVM runtime boot (forbidden during Gaming-Safe Colab mode)")
    ap.add_argument("--port", type=int, default=TEST_SERVER_PORT)
    ap.add_argument("--rcon-port", type=int, default=TEST_RCON_PORT)
    ap.add_argument("--tmp-dir", default=str(TMP_SERVER_DIR))
    args = ap.parse_args(argv)

    if not args.static_only and not args.allow_local_jvm and os.name == "nt":
        print(
            "[ERROR] Local JVM boot blocked by Gaming-Safe Colab Cloud Offload policy. "
            "Pass --static-only locally and run runtime checks via "
            "tests_e2e/colab_parallel_runner.py --mode fast --probes all_domains,m1_baseline_verify --keep-warm",
            file=sys.stderr,
        )
        return 2

    t0 = time.monotonic()
    checks: list[dict[str, Any]] = []

    def add_check(cid: str, desc: str, fn: Callable[[], tuple[bool, str]]) -> None:
        ct0 = time.monotonic()
        try:
            ok, detail = fn()
        except Exception as exc:
            ok, detail = False, f"Exception: {exc}"
        rec = {
            "id": cid,
            "desc": desc,
            "ok": bool(ok),
            "detail": detail,
            "duration_sec": round(time.monotonic() - ct0, 2),
        }
        checks.append(rec)
        print(f"  [{'PASS' if ok else 'FAIL'}] {cid}: {desc} -> {detail}", flush=True)

    sg = run_static_gate()
    add_check("M1-TEST-AST", "tests_e2e static AST + control-char + py_compile gate", lambda: (bool(sg["ok"]), f"files={sg['files_checked']} errors={sg['errors']}"))
    add_check("M1-CHARTER", "1.0.0 version lock + charter specs + FTB Quests retired + skills", _check_charter_and_docs)
    add_check("M1-MODLIST", "mod_list.json 116 mods + 03_instance/*/mods cleanup + sidecar SHA1", _check_mod_list_and_jars)
    add_check("M1-SIDECAR", "Sidecar JAR mixins split + shouldersurfing_plugin + expanded seams", _check_sidecar_jar)
    add_check("M1-CONFIGS-EMI", "Configs, keybindings.txt, worldgen, curios, EMI, 18 items & clickEvent purge", _check_removed_files_configs_emi_worldgen)

    add_check("M1-PREFLIGHT", "tools/preflight_lint.py passes on manual_overrides", lambda: _run_py_tool(TOOLS_DIR / "preflight_lint.py", (str(BLUEPRINT_DIR / "manual_overrides"),)))
    add_check("M1-ECON-SIM", "tools/economy_sim.py passes", lambda: _run_py_tool(TOOLS_DIR / "economy_sim.py"))
    add_check("M1-COVERAGE", "tests_e2e/coverage_gate.py passes", lambda: _run_py_tool(TESTS_ROOT / "coverage_gate.py"))
    add_check("M1-CI-CHECK", "tools/ci_check.py passes", lambda: _run_py_tool(TOOLS_DIR / "ci_check.py", timeout=240))

    if not args.static_only:
        tmp_path = Path(args.tmp_dir)
        if not tmp_path.is_absolute():
            tmp_path = TESTS_ROOT / tmp_path
        rt_recs = _check_runtime_m1_gate(server_port=args.port, rcon_port=args.rcon_port, tmp_dir=tmp_path)
        for rec in rt_recs:
            checks.append(rec)
            print(f"  [{'PASS' if rec['ok'] else 'FAIL'}] {rec['id']}: {rec['desc']} -> {rec['detail']}", flush=True)

    overall_ok = all(c["ok"] for c in checks)
    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "ok": overall_ok,
        "elapsed_sec": round(time.monotonic() - t0, 2),
        "static_only": bool(args.static_only),
        "checks": checks,
    }
    ensure_dir(ARTIFACTS_DIR)
    write_json_utf8(ARTIFACTS_DIR / "m1_gate_report.json", report)
    print(f"[M1 GATE] ok={overall_ok} passed={sum(1 for c in checks if c['ok'])}/{len(checks)} elapsed={report['elapsed_sec']}s")
    return 0 if overall_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
