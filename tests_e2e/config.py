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
        "T2-J1",
        "T2-J2",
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
    # Category 1: Base Upgrade Stages (Lv2 & Lv5)
    {
        "id": "c1_lv2_bunker_true",
        "category": "base_stages",
        "hide_gui": True,
        "desc": "Lv2 2F command HQ & B1 4-high bunker",
        "expected_subject": "Multi-building modern fortress compound with stone/concrete walls, HQ building, guard towers and glowing beacon (centered, not mostly empty grass)",
    },
    {
        "id": "c1_lv5_overview_false",
        "category": "base_stages",
        "hide_gui": False,
        "desc": "Lv5 fortress overview with HUD & Xaero minimap",
        "expected_subject": "Large multi-ring Lv5 fortress overview with separated 1080p HUD (minimap, bossbars, scoreboard, coin card, ticker)",
    },
    # Category 2: Gate & Wall Durability / HoloBuilder Preview
    {
        "id": "c2_gate_wall_true",
        "category": "gates_walls",
        "hide_gui": True,
        "desc": "Lv4 intact tech_door gate, spikes & wall presets",
        "expected_subject": "Tall dark deepslate fortified walls, iron spikes, and a centered metallic 3-wide military gate",
    },
    {
        "id": "c2_gate_hologram_false",
        "category": "gates_walls",
        "hide_gui": False,
        "desc": "Gate text_display HP hologram + HoloBuilder preview + HUD",
        "expected_subject": "A visible translucent blue/cyan 3D hologram wall blueprint preview projected in the world ahead of the player",
    },
    {
        "id": "c2_damaged_ghost_false",
        "category": "gates_walls",
        "hide_gui": False,
        "desc": "Translucent 3D block-model damaged ghost projection & HUD",
        "expected_subject": "Translucent orange/amber damaged wall repair ghost blocks in a wall gap with the bottom repair prompt pill",
    },
    # Category 3: 5-Tier Miners & Warfront Outposts
    {
        "id": "c3_miners_outposts_true",
        "category": "miners_outposts",
        "hide_gui": True,
        "desc": "5-tier dark_matter_collector miner rig & warfront outpost",
        "expected_subject": "A centered industrial ore drilling rig / dark_matter_collector machine and barrel array on a mining pad (NOT an empty grass hillside)",
    },
    {
        "id": "c3_outpost_capture_bar_false",
        "category": "miners_outposts",
        "hide_gui": False,
        "desc": "Enemy outpost capture bossbar + HUD",
        "expected_subject": "An enemy military outpost courtyard with defenders/sandbags and top capture progress bossbar (NOT blocked by a close-up single block and NO floating tree leaves)",
    },
    # Category 4: Warfront Bridges & Terrain/Cliff Junctions
    {
        "id": "c4_bridge_cliff_npc_true",
        "category": "bridges_terrain",
        "hide_gui": True,
        "desc": "Warfront procedural bridge, cliff junction & NPC traversal",
        "expected_subject": "A procedural military bridge/causeway with railings/lamps spanning terrain or water with NPCs visible (NOT an outpost courtyard or close-up block)",
    },
    {
        "id": "c4_bridge_warfront_false",
        "category": "bridges_terrain",
        "hide_gui": False,
        "desc": "Warfront crossing with Xaero minimap + HUD",
        "expected_subject": "A clear forward view along a military warfront bridge deck/highway with HUD (NOT face-first into a single concrete wall)",
    },
    # Category 5: HUD / Tactical Phone / Radial / Ammo Merchant UI
    {
        "id": "c5_phone_item_inhand_true",
        "category": "hud_ui",
        "hide_gui": False,
        "desc": "First-person tactical phone echo_shard in hand",
        "expected_subject": "The custom dark sci-fi tactical smartphone item visibly held in the player's right hand in first-person view",
    },
    {
        "id": "c5_hud_coin_marquee_false",
        "category": "hud_ui",
        "hide_gui": False,
        "desc": "StarfallHudClient coin card + StarfallTickerClient marquee",
        "expected_subject": "Bottom-left dark gunmetal/amber coin balance card, bottom-right industrial amber ticker marquee, and right-side Starfall scoreboard",
    },
    {
        "id": "c5_radial_wheel_false",
        "category": "hud_ui",
        "hide_gui": False,
        "desc": "StarfallRadialScreen 8-slice radial wheel (CelesTech theme)",
        "expected_subject": "Centered 8-slice Starfall dark gunmetal & amber-orange tactical radial wheel menu with clearly legible Traditional Chinese labels",
    },
    {
        "id": "c5_ammo_merchant_false",
        "category": "hud_ui",
        "hide_gui": False,
        "desc": "StarfallBuyShopScreen CelesTech-unified CS Buy Menu",
        "expected_subject": "Centered dark gunmetal & amber-orange tactical CS-style Buy Menu (StarfallBuyShopScreen) showing [F1] auto-buy button, category tabs, 2-column scrollable item cards with framed icons/badges/prices, top copper balance & free bag slot header, and compact virtual ammo strip at bottom",
    },
    # Category 6: Vehicles, Combat & Citadel Bossbar
    {
        "id": "c6_vehicles_combat_true",
        "category": "combat_vehicles",
        "hide_gui": True,
        "desc": "SE helipad, vehicles & night tri-domain combat",
        "expected_subject": "At least one military vehicle or aircraft (tank/APC/biplane) parked on or near the yellow-bordered H helipad at night",
    },
    {
        "id": "c6_citadel_bossbar_false",
        "category": "combat_vehicles",
        "hide_gui": False,
        "desc": "Enemy Citadel bossbar + HUD",
        "expected_subject": "The dark obsidian Enemy Citadel fortress and top red Citadel bossbars clearly visible (NOT blocked by a zombie/mob face)",
    },
]
