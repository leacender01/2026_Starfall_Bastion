r"""Coverage gate: every server_scripts feature module must be exercised by the Full E2E.

Checks (exit 1 on any failure):
  1. every starfall_sys_*.js module has a `verify_<module>` entry in the probe's _E2E_DOMAIN_CHECKS
     table with at least one check, and every listed check id exists as a probe action
  2. tests_e2e/suites/tier1_features.py invokes every verify_<module> probe (Area K)
  3. the probe JS files pass `node --check` (skipped with a warning when node is unavailable)

Run: python tests_e2e/coverage_gate.py
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

E2E_DIR = Path(__file__).resolve().parent
PACK_DIR = E2E_DIR.parent
SS_DIR = PACK_DIR / "01_blueprint" / "manual_overrides" / "kubejs" / "server_scripts"
PROBE_SRV = E2E_DIR / "probes" / "server_probe.js"
PROBE_CLI = E2E_DIR / "probes" / "client_probe.js"
TIER1 = E2E_DIR / "suites" / "tier1_features.py"

RX_TABLE = re.compile(
    r"// ==== E2E_DOMAIN_CHECKS BEGIN[^\n]*\n\s*var _E2E_DOMAIN_CHECKS = (\{.*?\});\s*\n// ==== E2E_DOMAIN_CHECKS END",
    re.S,
)


def _node_check_batch(items: list[tuple[str, str]]) -> dict[str, str]:
    node = shutil.which("node")
    if not node and os.name == "nt":
        localappdata = os.environ.get("LOCALAPPDATA", "")
        for cand in (
            os.path.join(localappdata, "Programs", "nodejs", "node.exe") if localappdata else "",
            r"C:\Program Files\nodejs\node.exe",
        ):
            if cand and os.path.isfile(cand):
                node = cand
                break
    if not node:
        return {}
    vm_code = (
        "const vm=require('vm'),fs=require('fs');"
        "const items=JSON.parse(fs.readFileSync(0,'utf8'));"
        "const out={};"
        "for(const it of items){"
        "try{new vm.Script(it.code,{filename:it.name});out[it.name]='';}"
        "catch(e){out[it.name]=String((e&&e.stack)||e).slice(0,400);}"
        "}"
        "process.stdout.write(JSON.stringify(out));"
    )
    payload = [{"name": n, "code": c} for n, c in items]
    proc = subprocess.run(
        [node, "-e", vm_code],
        input=json.dumps(payload, ensure_ascii=False),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=30,
    )
    if proc.returncode != 0:
        return {items[0][0]: (proc.stderr or proc.stdout).strip()[:400]}
    return {str(k): str(v) for k, v in json.loads(proc.stdout or "{}").items() if v}


def run_gate() -> dict:
    errors: list[str] = []
    modules = sorted(p.name for p in SS_DIR.glob("starfall_sys_*.js"))
    probe_txt = PROBE_SRV.read_text(encoding="utf-8")
    m = RX_TABLE.search(probe_txt)
    table: dict[str, list[str]] = json.loads(m.group(1)) if m else {}
    if not m:
        errors.append("server_probe.js: _E2E_DOMAIN_CHECKS table markers not found")
    actions = set(re.findall(r'_action === "([a-z0-9_]+)"', probe_txt))
    tier1_txt = TIER1.read_text(encoding="utf-8")

    for mod in modules:
        key = "verify_" + mod[len("starfall_sys_"):-len(".js")]
        checks = table.get(key)
        if not checks:
            errors.append(f"{mod}: no checks registered under {key}")
            continue
        missing = [c for c in checks if c not in actions]
        if missing:
            errors.append(f"{key}: check ids without probe action: {missing}")
        if f'"{key}"' not in tier1_txt:
            errors.append(f"{key}: not invoked by tier1_features.py (Full E2E would not cover {mod})")
    stale = sorted(set(table) - {"verify_" + mod[len("starfall_sys_"):-len(".js")] for mod in modules})
    if stale:
        errors.append(f"_E2E_DOMAIN_CHECKS has entries for modules that no longer exist: {stale}")

    node_note = ""
    cli_txt = "let _e2e_targetAddr = '';\nlet _e2e_captureEnabled = false;\n" + PROBE_CLI.read_text(encoding="utf-8")
    syntax_errs = _node_check_batch([("server_probe.js", probe_txt), ("client_probe.js", cli_txt)])
    if shutil.which("node") is None and not syntax_errs:
        node_note = "node not found: probe syntax check skipped"
    for name, err in syntax_errs.items():
        if err:
            errors.append(f"{name}: node vm.Script check failed: {err}")

    return {
        "ok": not errors,
        "modules": len(modules),
        "domain_checks": sum(len(v) for v in table.values()),
        "errors": errors,
        "note": node_note,
    }


def main() -> int:
    res = run_gate()
    if res["ok"]:
        print(f"[OK] coverage gate: {res['modules']} modules covered by {res['domain_checks']} module checks in Full E2E {res['note']}".rstrip())
        return 0
    print("[FAIL] coverage gate:")
    for e in res["errors"]:
        print("  - " + e)
    return 1


if __name__ == "__main__":
    sys.exit(main())
