"""Ephemeral opaque-box KubeJS server & client probe script generator (used ONLY in _tmp_server & temporary Prism runs)."""

from __future__ import annotations

import json
import time
from typing import Any, Optional

from pathlib import Path

from safety import is_file, read_json_utf8, read_text_utf8
from server_manager import IsolatedServerManager

PROBE_SRV_FILENAME = "_e2e_probe_srv.js"
PROBE_CLI_FILENAME = "_e2e_probe_cli.js"
PROBES_DIR = Path(__file__).resolve().parent / "probes"


def build_server_probe_js() -> str:
    """Return ephemeral server_scripts/_e2e_probe_srv.js (source: tests_e2e/probes/server_probe.js)."""
    return read_text_utf8(PROBES_DIR / "server_probe.js")


def build_client_probe_js(*, target_server: str = "127.0.0.1:25577", capture_visual_qa: bool = False) -> str:
    """Return ephemeral client_scripts/_e2e_probe_cli.js (source: tests_e2e/probes/client_probe.js)."""
    cap_flag = "true" if capture_visual_qa else "false"
    return (
        "// Ephemeral E2E client probe (auto-restored in finally)\n"
        f"let _e2e_targetAddr = {json.dumps(target_server)};\n"
        f"let _e2e_captureEnabled = {cap_flag};\n"
        + read_text_utf8(PROBES_DIR / "client_probe.js")
    )


def parse_probe_json(raw_text: str) -> dict[str, Any]:
    """Extract JSON payload from [E2E_JSON]{...} or [E2E_PROBE_RES] {...} output."""
    for marker in ("[E2E_JSON]", "[E2E_PROBE_RES]"):
        idx = raw_text.rfind(marker)
        if idx >= 0:
            candidate = raw_text[idx + len(marker) :].strip()
            line = candidate.splitlines()[0].strip()
            return dict(json.loads(line))
    raise ValueError(f"Probe JSON marker not found in output: {raw_text!r}")


def run_probe(server: IsolatedServerManager, subcmd: str, *, log_wait_sec: float = 4.0) -> dict[str, Any]:
    """Run `/e2e_probe <subcmd>` via RCON and parse the JSON response reliably."""
    cursor = server.log_cursor()
    resp = server.rcon_command(f"e2e_probe {subcmd}")
    if "[E2E_JSON]" in resp:
        return parse_probe_json(resp)
    # Fallback to server stdout [E2E_PROBE_RES]
    matched: Optional[str] = server.wait_for_log(r"\[E2E_PROBE_RES\]", timeout=log_wait_sec, since_cursor=cursor)
    if matched is not None:
        return parse_probe_json(matched)
    raise RuntimeError(f"e2e_probe '{subcmd}' returned no JSON marker (rcon={resp!r})")


def read_playerrevive_config(server: IsolatedServerManager) -> dict[str, Any]:
    """Read config/playerrevive.json from isolated _tmp_server safely."""
    pr_path = server.tmp_dir / "config" / "playerrevive.json"
    cfg = read_json_utf8(pr_path) if is_file(pr_path) else {}
    bleeding = cfg.get("bleeding", {}) if isinstance(cfg, dict) else {}
    revive = cfg.get("revive", {}) if isinstance(cfg, dict) else {}
    self_rev = revive.get("selfRevive", {}) if isinstance(revive, dict) else {}
    return {
        "selfReviveEnabled": bool(isinstance(self_rev, dict) and self_rev.get("enabled")),
        "bleedTime": int(bleeding.get("bleedTime", 0)) if isinstance(bleeding, dict) else 0,
    }


def check_rules_file_exists(server: IsolatedServerManager) -> bool:
    """Check whether config/starfall_rules.json or defaultconfigs/starfall_rules.json exists in _tmp_server."""
    return is_file(server.tmp_dir / "config" / "starfall_rules.json") or is_file(server.tmp_dir / "defaultconfigs" / "starfall_rules.json")


def get_local_build_version(server: IsolatedServerManager) -> str:
    """Read local starfall_build_meta.json version from isolated _tmp_server."""
    meta_p = server.tmp_dir / "config" / "starfall_build_meta.json"
    if not is_file(meta_p):
        return "0.22.0"
    data = read_json_utf8(meta_p)
    return str(data.get("version", "0.22.0")) if isinstance(data, dict) else "0.22.0"


def wait_until_update_idle(server: IsolatedServerManager, timeout_sec: float = 12.0) -> None:
    """Wait until StarfallUpdateBridge.isChecking() and _sb_updateState.checking are false without consuming RESULT."""
    deadline = time.monotonic() + timeout_sec
    while time.monotonic() < deadline:
        st = run_probe(server, "update_state")
        if (not bool(st.get("checking"))) and (not bool(st.get("scriptChecking"))):
            return
        time.sleep(0.4)
