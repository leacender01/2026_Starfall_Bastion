"""Configuration, paths, protected targets, and v0.22.0 baseline registry."""

from __future__ import annotations

import json
import os
from pathlib import Path
import shutil
import subprocess
from typing import Any

TESTS_E2E_DIR: Path = Path(__file__).resolve().parent
PACK_DIR: Path = TESTS_E2E_DIR.parent
REPO_ROOT: Path = PACK_DIR.parent.parent

BLUEPRINT_DIR: Path = PACK_DIR / "01_blueprint"
SOURCE_SERVER_DIR: Path = PACK_DIR / "03_instance" / "server"
SOURCE_CLIENT_DIR: Path = PACK_DIR / "03_instance" / "client"
TOOLS_DIR: Path = PACK_DIR / "tools"

TMP_SERVER_DIR: Path = TESTS_E2E_DIR / "_tmp_server"
WORLD_SNAPSHOT_CACHE_DIR: Path = TESTS_E2E_DIR / "_world_snapshot_cache"
ARTIFACTS_DIR: Path = TESTS_E2E_DIR / "artifacts"
SCREENSHOTS_DIR: Path = ARTIFACTS_DIR / "screenshots"
E2E_REPORT_PATH: Path = ARTIFACTS_DIR / "e2e_report.json"
VISUAL_QA_REPORT_PATH: Path = ARTIFACTS_DIR / "visual_qa_report.json"

PRISM_EXE: Path = Path(r"C:\Users\User\AppData\Local\Programs\PrismLauncher\prismlauncher.exe")
PRISM_INSTANCE_NAME: str = "2026_Starfall_Bastion"
PRISM_INSTANCE_ROOT: Path = Path(r"C:\Users\User\AppData\Roaming\PrismLauncher\instances\2026_Starfall_Bastion")
PRISM_MINECRAFT_DIR: Path = PRISM_INSTANCE_ROOT / "minecraft"


def _resolve_java_21_exe() -> Path:
    env_java = os.environ.get("STARFALL_JAVA_21_EXE", "").strip()
    if env_java:
        return Path(env_java)
    if os.name == "nt":
        return Path(r"C:\Users\User\AppData\Local\Programs\EclipseAdoptium\jdk-21\bin\java.exe")
    posix_jdk21 = Path("/usr/lib/jvm/java-21-openjdk-amd64/bin/java")
    if posix_jdk21.is_file():
        return posix_jdk21
    which_java = shutil.which("java")
    return Path(which_java) if which_java else posix_jdk21


def _resolve_javap_21_exe(java_exe: Path) -> Path:
    cand = java_exe.parent / ("javap.exe" if os.name == "nt" else "javap")
    if cand.is_file():
        return cand
    which_javap = shutil.which("javap")
    return Path(which_javap) if which_javap else cand


JAVA_21_EXE: Path = _resolve_java_21_exe()
JAVAP_21_EXE: Path = _resolve_javap_21_exe(JAVA_21_EXE)
NEOFORGE_PLATFORM_ARGS_REL: str = (
    "@libraries/net/neoforged/neoforge/21.1.268/win_args.txt"
    if os.name == "nt"
    else "@libraries/net/neoforged/neoforge/21.1.268/unix_args.txt"
)
CLIENT_LOG_FALLBACK_PATH: Path = Path(
    os.environ.get(
        "STARFALL_CLIENT_LOG_PATH",
        str(PRISM_MINECRAFT_DIR / "logs" / "latest.log"),
    )
)

PROTECTED_LIVE_SERVER_DIR: Path = Path(r"D:\server")
PROTECTED_LIVE_PORT: int = 25565


def _detect_live_server_pids() -> frozenset[int]:
    """Detect the live D:\\server JVM + its parent cmd.exe dynamically (PIDs change on every restart).

    Sources: owner of TCP listen port 25565, its parent process, and any cmd.exe whose command line
    references D:\\server (run.bat) together with that cmd.exe's java children. Returns an empty set
    when nothing is running or detection fails; command-line heuristics in safety.py still apply.
    """
    if os.name != "nt":
        return frozenset()
    ps = (
        "$ErrorActionPreference = 'Continue'; "
        "$ids = New-Object System.Collections.Generic.List[int]; "
        f"$c = Get-NetTCPConnection -LocalPort {PROTECTED_LIVE_PORT} -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; "
        "if ($c) { $ids.Add([int]$c.OwningProcess); "
        "  $pp = (Get-CimInstance Win32_Process -Filter (\"ProcessId=\" + $c.OwningProcess)).ParentProcessId; "
        "  if ($pp) { $ids.Add([int]$pp) } }; "
        "$cmds = Get-CimInstance Win32_Process -Filter \"Name='cmd.exe'\" | Where-Object { $_.CommandLine -match '(?i)d:[\\\\/]server' }; "
        "foreach ($cm in $cmds) { $ids.Add([int]$cm.ProcessId); "
        "  Get-CimInstance Win32_Process -Filter (\"ParentProcessId=\" + $cm.ProcessId) | ForEach-Object { $ids.Add([int]$_.ProcessId) } }; "
        "($ids | Sort-Object -Unique) -join ','"
    )
    try:
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=20,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except (OSError, subprocess.SubprocessError):
        return frozenset()
    out: set[int] = set()
    for tok in proc.stdout.strip().split(","):
        tok = tok.strip()
        if tok.isdigit() and int(tok) > 0:
            out.add(int(tok))
    return frozenset(out)


# Computed once per process. Override for diagnostics with STARFALL_PROTECTED_PIDS="123,456".
_env_pids = os.environ.get("STARFALL_PROTECTED_PIDS", "").strip()
PROTECTED_PIDS: frozenset[int] = (
    frozenset(int(x) for x in _env_pids.split(",") if x.strip().isdigit())
    if _env_pids
    else _detect_live_server_pids()
)

TEST_SERVER_HOST: str = "127.0.0.1"
TEST_SERVER_PORT: int = 25577
TEST_RCON_HOST: str = "127.0.0.1"
TEST_RCON_PORT: int = 25587
TEST_RCON_PASSWORD: str = "starfall_e2e"
TEST_LEVEL_SEED: str = "20260101"
TEST_PLAYER_P1: str = "leacender"
TEST_PLAYER_P2: str = "_E2E_P2"
TEST_JVM_MARKER: str = "-Dstarfall.tests_e2e=1"

FAST_SERVER_PORT: int = 25578
FAST_RCON_PORT: int = 25588
FAST_TMP_DIR: Path = TESTS_E2E_DIR / "_tmp_fast_server"
FAST_STATE_PATH: Path = ARTIFACTS_DIR / "fast_daemon_state.json"
FAST_MAX_RELOADS: int = 10
# All server_scripts/*.js now rebind hooks idempotently across /reload; pass --force-cold when altering worldgen geometry.
HOT_RELOAD_DISALLOWED_SERVER_SCRIPTS: frozenset[str] = frozenset()


def get_next_patch_version() -> str:
    """Return a bump version strictly greater than current 00_pack_charter.json version."""
    charter_p = PACK_DIR / "00_pack_charter.json"
    ver = "0.45.0"
    try:
        data = json.loads(charter_p.read_text(encoding="utf-8"))
        ver = str(data.get("version") or "0.45.0").strip()
    except Exception:
        pass
    parts = ver.lstrip("vV").split(".")
    if len(parts) == 3 and all(p.isdigit() for p in parts):
        return f"{parts[0]}.{parts[1]}.{int(parts[2]) + 1}"
    return "0.99.1"

OLLAMA_BASE_URL: str = os.environ.get("STARFALL_OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_CHAT_URL: str = f"{OLLAMA_BASE_URL}/api/chat"
OLLAMA_TAGS_URL: str = f"{OLLAMA_BASE_URL}/api/tags"
VLM_MODEL: str = os.environ.get("STARFALL_VLM_MODEL", "qwen2.5vl:7b").strip() or "qwen2.5vl:7b"
VLM_CONCURRENCY: int = max(1, int(os.environ.get("STARFALL_VLM_CONCURRENCY", "1") or "1"))
VLM_MAX_WIDTH: int = max(0, int(os.environ.get("STARFALL_VLM_MAX_WIDTH", "1920") or "1920"))
GUARDRAIL_19_WAIT_SEC: float = 5.0

GUI_CLIENT_ONLY_CASES: frozenset[str] = frozenset(
    {
        "T1-C3",
        "T1-C4",
        "T1-D4",
        "T1-D5",
        "T1-D6",
        "T1-J3",
        "T2-A3",
        "T2-D5",
        "T2-H6",
        "T2-J1",
        "T2-J2",
        "T2-J6",
        "T3-P3",
        "T3-P5",
        "T3-P8",
        "T3-P9",
        "T3-P11",
        "S2",
    }
)

JUNCTION_DIRS: tuple[str, ...] = (
    "mods",
    "libraries",
    "tacz",
    "resourcepacks",
)

COPY_DIRS: tuple[str, ...] = (
    "config",
    "kubejs",
    "defaultconfigs",
    "datapacks",
    "easy_npc",
)

COPY_ROOT_FILES: tuple[str, ...] = (
    "eula.txt",
    "user_jvm_args.txt",
    "ops.json",
    "whitelist.json",
    "banned-ips.json",
    "banned-players.json",
    "usercache.json",
)

# Retired in v1.0.0: all 151 E2E cases pass with zero baseline exemptions.
KNOWN_BASELINE_V0220: dict[str, dict[str, Any]] = {}

VISUAL_QA_SHOTS: list[dict[str, Any]] = [
    {
        "id": "vqa2_01_base_overhead_panorama",
        "category": "base_overview",
        "hide_gui": True,
        "desc": "Main Base Direct Overhead Panorama (Y+95 straight down)",
        "expected_subject": (
            "Direct top-down overhead view of the Starfall Bastion sci-fi military base showing a non-grid "
            "staggered asymmetric multi-zone layout (Central Citadel, WNW Armory/Barracks, ENE Reactor, "
            "SE Vehicle Hangar, SW Medbay/Comms), chamfered polygonal perimeter walls, continuous sloped "
            "connecting ramps, and warfront roads cleanly meeting angled gate entrances "
            "(NO orthogonal '+' crossroad or symmetric square '田' grid)"
        ),
    },
    {
        "id": "vqa2_02_base_3d_buildings_ground",
        "category": "base_architecture",
        "hide_gui": True,
        "desc": "Multi-Layered 3D Functional Buildings & Terrain Grading",
        "expected_subject": (
            "Oblique eye-level/low-aerial view of multi-layered 3D sci-fi military buildings (Command Core, "
            "Barracks, Reactor, Hangar) with recessed vestibules, ribbed structural pillars, stepped roofs/antennae, "
            "solid retaining foundations grounded on terrain (not floating or buried), and <=1 block threshold-to-road "
            "transitions (NO flat matchboxes)"
        ),
    },
    {
        "id": "vqa2_03_base_1f_interior_clear",
        "category": "base_interior",
        "hide_gui": True,
        "desc": "Base 1F Interior Clearance",
        "expected_subject": (
            "Interior 1F view inside the Command Core / Barracks / Hangar showing a 100% clear walkable floor, "
            "unobstructed doorway, intact sci-fi furniture/terminals, and zero dirt/stone/terrain intrusion"
        ),
    },
    {
        "id": "vqa2_04_hud_full_open_overlap",
        "category": "hud_layout",
        "hide_gui": False,
        "desc": "HUD Full-Open Overlap Inspection (1080p)",
        "expected_subject": (
            "Full-open 1920x1080 in-game HUD with Top-Left Xaero Minimap, Left-Column Resource/Power card + "
            "Corridor chip + Onboarding bar, Top-Center BossBar + Ticker Marquee + Corridor Alert, Top-Right "
            "difficulty text, Middle-Right Scoreboard, and Bottom-Center Carry/Holo/ActionBar status pill ALL "
            "active simultaneously with ZERO panel or text overlaps"
        ),
    },
    {
        "id": "vqa2_05_outpost_upgraded_clean",
        "category": "outposts",
        "hide_gui": True,
        "desc": "Zero-Residue Upgraded Outpost (T1 -> T3/T4)",
        "expected_subject": (
            "Upgraded friendly warfront outpost (Lv3/Lv4) showing clean sci-fi military bunker/depot silhouette, "
            "smooth apron grading, zero old-tier leftover blocks outside footprint, and zero dropped ItemEntity "
            "clutter on the ground"
        ),
    },
    {
        "id": "vqa2_06_road_continuity_terrain",
        "category": "roads_terrain",
        "hide_gui": True,
        "desc": "Continuous Terrain-Conforming Road & Gate Junction",
        "expected_subject": (
            "Continuous military road/causeway with deepslate/concrete deck, hazard curbs, and 1-block slab ramps "
            "smoothly conforming to varied terrain elevation and connecting to a base gate or outpost junction with "
            "zero air gaps or vertical cliff breaks"
        ),
    },
    {
        "id": "vqa2_07_turret_pedestal_seat",
        "category": "emplacements",
        "hide_gui": True,
        "desc": "Fixed CBC Pedestal (yaw_controller + cannon_mount) & Native Breech Seat Emplacement",
        "expected_subject": (
            "Third-person view of player seated directly on the CBC autocannon breech native seat "
            "(PitchOrientedContraptionEntity, hands gripping breech handlebars, eye-level aligned with barrel) "
            "mounted atop fixed createbigcannons:yaw_controller + cannon_mount pedestal on polished_deepslate, "
            "with an adjacent fixed field artillery emplacement (NO wooden wheeled cannon_carriage, NO ground create:gray_seat)"
        ),
    },
    {
        "id": "vqa2_08_friendly_tactical_skins_anim",
        "category": "npc_visuals",
        "hide_gui": True,
        "desc": "Friendly Tactical Soldiers & Local Sci-Fi Skins",
        "expected_subject": (
            "Close-up of friendly Starfall tactical soldiers (rifleman, medic, heavy, anti-armor, marksman) "
            "holding TaCZ firearms in tactical poses wearing custom sci-fi armored tactical skins with helmets/visors "
            "and role colors (NO default vanilla Steve skins)"
        ),
    },
    {
        "id": "vqa2_09_downed_crawl_action",
        "category": "downed_crawl",
        "hide_gui": False,
        "desc": "Player Downed Crawl State & Non-Blocking HUD",
        "expected_subject": (
            "Third-person view of player in bleeding/downed state physically prone in SWIMMING crawl pose on the "
            "ground while the non-blocking downed tactical HUD prompt ([G] 呼叫醫護兵 / [X] 放棄) is visible "
            "without any modal screen blocking movement"
        ),
    },
    {
        "id": "vqa2_10_gui_bastion_control",
        "category": "terminal_guis",
        "hide_gui": False,
        "desc": "StarfallTacticalPhoneScreen CHIRAL-ECHO S21 Tactical Phone GUI",
        "expected_subject": (
            "Centered CHIRAL-ECHO Tactical Phone screen (StarfallTacticalPhoneScreen) with open frameless holographic "
            "3D point-cloud projection, isometric data pillars, 34x34 item shelves, and crisp Traditional Chinese labels "
            "inside viewport with zero overlapping cards or clipped text"
        ),
    },
    {
        "id": "vqa2_11_gui_outpost_terminal",
        "category": "terminal_guis",
        "hide_gui": False,
        "desc": "StarfallOutpostTerminalScreen Redesigned Outpost Panel",
        "expected_subject": (
            "Centered CelesTech OS Outpost Terminal screen (StarfallOutpostTerminalScreen) displaying outpost "
            "level, upkeep segmented gauge, sub-facility status (Ammo/Vehicle/Resupply), specialization branch, "
            "and categorized action cards with zero text/widget overlap"
        ),
    },
    {
        "id": "vqa2_12_gui_sand_table",
        "category": "terminal_guis",
        "hide_gui": False,
        "desc": "StarfallSandTableScreen 3x3 Base Command Terminal",
        "expected_subject": (
            "Centered CelesTech OS 3x3 Sand Table Command Terminal screen (StarfallSandTableScreen) showing clean "
            "tabbed overview/upgrades/logistics/ICBM dashboard with segmented gauges and zero overlapping labels"
        ),
    },
    {
        "id": "vqa2_13_gui_buy_shop",
        "category": "terminal_guis",
        "hide_gui": False,
        "desc": "StarfallBuyShopScreen CS-Style Quartermaster Buy Menu",
        "expected_subject": (
            "Centered dark gunmetal & amber-orange tactical CS-style Buy Menu (StarfallBuyShopScreen) showing "
            "[F1] auto-buy button, category tabs, 2-column scrollable item cards with framed icons/badges/prices, "
            "top copper balance & bag slot header, and compact virtual ammo strip with zero clipped cards or badges"
        ),
    },
    {
        "id": "vqa2_14_combat_wave_perimeter",
        "category": "combat_perimeter",
        "hide_gui": True,
        "desc": "Night Raid Wave at Outer Engagement Perimeter",
        "expected_subject": (
            "Night-time view of outer base perimeter showing enemy raid wave mobs spawning and advancing "
            "coherently outside the base perimeter walls (>= baseOuterR + 24m) toward fortified gates under "
            "floodlights without spawning inside walls or wall-stalling"
        ),
    },
    {
        "id": "vqa2_15_sandtable_phase0_contour",
        "category": "terminal_guis",
        "hide_gui": False,
        "desc": "StarfallSandTableScreen Phase 0 80x80 Contour Map & Deployment Controls",
        "expected_subject": (
            "Centered 3x3 Strategic Sand Table GUI (StarfallSandTableScreen) in Phase 0 showing a color-coded "
            "80x80 OCEAN_FLOOR_WG terrain & sea-level contour map, HQ land/sea placement mode, scale/difficulty "
            "selectors, T1/T2/T3 free reroll buttons, and confirm deployment controls with zero clipped text or overlap"
        ),
    },
    {
        "id": "vqa2_16_sandtable_phase1_radar",
        "category": "terminal_guis",
        "hide_gui": False,
        "desc": "StarfallSandTableScreen Phase 1 Live Warfront Radar",
        "expected_subject": (
            "Centered 3x3 Strategic Sand Table GUI (StarfallSandTableScreen) in Phase 1 showing the live tactical "
            "warfront radar with HQ, Citadel, outposts (including mining/ruin markers), road edges, damaged/severed "
            "route alerts, roundabouts, and convoy/spur markers with zero clipped labels or panel overlap"
        ),
    },
    {
        "id": "vqa2_17_switchback_and_tunnel_portal",
        "category": "roads_and_tunnels",
        "hide_gui": True,
        "desc": "S-Curve Switchback Road & Illuminated 9x6 Armored Tunnel Portal",
        "expected_subject": (
            "Elevated third-person view of a brutalist warfront road climbing smoothly via S-curve switchbacks into "
            "an illuminated 9-wide x 6-high reinforced deepslate road_tunnel_portal with ceiling/arch lights, clear "
            "unobstructed bore, and adjacent flank defense pad"
        ),
    },
    {
        "id": "vqa2_18_overpass_roundabout_bunker",
        "category": "roads_and_tunnels",
        "hide_gui": True,
        "desc": "Grade-Separated Road Overpass (dY >= 8m) & Roundabout Bunker",
        "expected_subject": (
            "Exterior shot showing a grade-separated elevated bridge overpass crossing cleanly above a lower wide "
            "warfront avenue (vertical clearance >= 8m, bridge piers clear of lower road deck) next to an octagonal "
            "road_roundabout_bunker with sea lantern beacon and sandbag firing slits"
        ),
    },
    {
        "id": "vqa2_19_offshore_sea_base_and_ladders",
        "category": "sea_bases",
        "hide_gui": True,
        "desc": "Offshore Steel Carrier/Platform & Sea-Bridge Rescue Ladders",
        "expected_subject": (
            "Offshore steel maritime military deck (hq_sea_carrier or outpost_sea_platform) anchored into the ocean "
            "by submerged deepslate/iron caisson pillars with a sea bridge and rescue ladders extending from waterline "
            "to deck with zero top guardrail overhang blocking boarding"
        ),
    },
    {
        "id": "vqa2_20_holo_spur_and_damaged_ghosts",
        "category": "tactical_spurs_and_repair",
        "hide_gui": True,
        "desc": "Create-Style Tactical Holo Spur Spline & DAMAGED Road Ghosts",
        "expected_subject": (
            "Warfront road junction showing a glowing cyan tactical holo spur spline smoothly branching from a main "
            "corridor alongside translucent amber/orange DAMAGED road-deck repair ghost markers on the surface"
        ),
    },
]
