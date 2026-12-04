r"""Static surface snapshot of KubeJS server_scripts for refactor equivalence checks.

Usage:
  python tools/snapshot_surface.py --out tests_e2e/artifacts/surface_before.json
  python tools/snapshot_surface.py --compare tests_e2e/artifacts/surface_before.json [--allow-removed tools/approved_removals.json]

The snapshot captures, across every server_scripts/*.js file:
  - top-level function names and top-level var/let/const names
  - multiset of Brigadier literal("...") nodes (the /bastion command tree)
  - set of sb_* persistent/state key string literals
  - multiset of KubeJS event registrations (ServerEvents.tick, BlockEvents.broken, ...)
  - set of `typeof _sb_x === "function"` cross-file guards

Compare mode fails (exit 1) when anything was added, or removed without being listed
in the approved-removals JSON. Pure file moves/merges therefore produce an empty diff.
"""

from __future__ import annotations

import argparse
from collections import Counter
import json
import os
from pathlib import Path
import re
import sys
from typing import Any

PACK_DIR = Path(__file__).resolve().parent.parent
SERVER_SCRIPTS_DIR = PACK_DIR / "01_blueprint" / "manual_overrides" / "kubejs" / "server_scripts"

RX_FUNC = re.compile(r"(?m)^function\s+([A-Za-z_$][\w$]*)\s*\(")
RX_TOPVAR = re.compile(r"(?m)^(?:var|let|const)\s+([A-Za-z_$][\w$]*)")
RX_LITERAL = re.compile(r"\.literal\(\s*\"([^\"]+)\"\s*\)")
RX_SB_KEY = re.compile(r"[\"'](sb_[A-Za-z0-9_]+)[\"']")
RX_EVENT = re.compile(
    r"\b(ServerEvents|PlayerEvents|BlockEvents|ItemEvents|EntityEvents|LevelEvents|NetworkEvents|LootJS|RecipeViewerEvents)\.(\w+)\("
)
RX_TYPEOF = re.compile(r"typeof\s+(_sb_[\w$]+)\s*===\s*\"function\"")


def win_long_path(p: str | os.PathLike[str]) -> str:
    raw = os.path.abspath(os.fspath(p))
    if os.name != "nt" or raw.startswith("\\\\?\\"):
        return raw
    if raw.startswith("\\\\"):
        return "\\\\?\\UNC\\" + raw[2:]
    return "\\\\?\\" + raw


def read_text(p: Path) -> str:
    with open(win_long_path(p), "r", encoding="utf-8") as fh:
        return fh.read()


def collect_surface(scripts_dir: Path = SERVER_SCRIPTS_DIR) -> dict[str, Any]:
    functions: dict[str, str] = {}
    topvars: dict[str, str] = {}
    literals: Counter[str] = Counter()
    sb_keys: set[str] = set()
    events: Counter[str] = Counter()
    typeof_guards: set[str] = set()
    files: list[str] = []

    for fp in sorted(scripts_dir.glob("*.js")):
        txt = read_text(fp)
        files.append(fp.name)
        for m in RX_FUNC.finditer(txt):
            functions[m.group(1)] = fp.name
        for m in RX_TOPVAR.finditer(txt):
            topvars[m.group(1)] = fp.name
        literals.update(m.group(1) for m in RX_LITERAL.finditer(txt))
        sb_keys.update(m.group(1) for m in RX_SB_KEY.finditer(txt))
        events.update(f"{m.group(1)}.{m.group(2)}" for m in RX_EVENT.finditer(txt))
        typeof_guards.update(m.group(1) for m in RX_TYPEOF.finditer(txt))

    return {
        "schema": 1,
        "files": files,
        "functions": dict(sorted(functions.items())),
        "topvars": dict(sorted(topvars.items())),
        "literals": dict(sorted(literals.items())),
        "sb_keys": sorted(sb_keys),
        "events": dict(sorted(events.items())),
        "typeof_guards": sorted(typeof_guards),
        "counts": {
            "files": len(files),
            "functions": len(functions),
            "topvars": len(topvars),
            "literal_nodes": int(sum(literals.values())),
            "sb_keys": len(sb_keys),
            "event_registrations": int(sum(events.values())),
            "typeof_guards": len(typeof_guards),
        },
    }


def _set_diff(before: list[str] | dict[str, Any], after: list[str] | dict[str, Any]) -> tuple[list[str], list[str]]:
    b = set(before.keys() if isinstance(before, dict) else before)
    a = set(after.keys() if isinstance(after, dict) else after)
    return sorted(a - b), sorted(b - a)


def _counter_diff(before: dict[str, int], after: dict[str, int]) -> tuple[dict[str, int], dict[str, int]]:
    added: dict[str, int] = {}
    removed: dict[str, int] = {}
    for k in sorted(set(before) | set(after)):
        d = int(after.get(k, 0)) - int(before.get(k, 0))
        if d > 0:
            added[k] = d
        elif d < 0:
            removed[k] = -d
    return added, removed


def compare(before: dict[str, Any], after: dict[str, Any], allowed: dict[str, Any]) -> dict[str, Any]:
    problems: list[str] = []
    report: dict[str, Any] = {}

    for key in ("functions", "topvars", "sb_keys", "typeof_guards"):
        added, removed = _set_diff(before[key], after[key])
        allow_rm = set(allowed.get(key, []))
        allow_add = set(allowed.get(f"{key}_added", []))
        bad_added = [x for x in added if x not in allow_add]
        bad_removed = [x for x in removed if x not in allow_rm]
        report[key] = {"added": added, "removed": removed, "unapproved_added": bad_added, "unapproved_removed": bad_removed}
        if bad_added:
            problems.append(f"{key}: unapproved additions {bad_added[:12]}")
        if bad_removed:
            problems.append(f"{key}: unapproved removals {bad_removed[:12]}")

    for key in ("literals", "events"):
        added, removed = _counter_diff(before[key], after[key])
        allow_rm = {k: int(v) for k, v in (allowed.get(key) or {}).items()}
        allow_add = {k: int(v) for k, v in (allowed.get(f"{key}_added") or {}).items()}
        bad_added = {k: v for k, v in added.items() if v > allow_add.get(k, 0)}
        bad_removed = {k: v for k, v in removed.items() if v > allow_rm.get(k, 0)}
        report[key] = {"added": added, "removed": removed, "unapproved_added": bad_added, "unapproved_removed": bad_removed}
        if bad_added:
            problems.append(f"{key}: unapproved additions {dict(list(bad_added.items())[:12])}")
        if bad_removed:
            problems.append(f"{key}: unapproved removals {dict(list(bad_removed.items())[:12])}")

    report["ok"] = not problems
    report["problems"] = problems
    report["counts_before"] = before.get("counts")
    report["counts_after"] = after.get("counts")
    return report


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default="", help="Write current surface snapshot JSON to this path")
    ap.add_argument("--compare", default="", help="Compare current surface against this snapshot JSON")
    ap.add_argument("--allow-removed", default="", help="Approved removals/additions JSON")
    ap.add_argument("--report", default="", help="Optional path for the compare report JSON")
    args = ap.parse_args(argv)

    cur = collect_surface()
    if args.out:
        out_p = Path(args.out)
        os.makedirs(win_long_path(out_p.parent), exist_ok=True)
        with open(win_long_path(out_p), "w", encoding="utf-8", newline="\n") as fh:
            json.dump(cur, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
        print(f"[OK] surface snapshot -> {out_p} counts={cur['counts']}")

    if args.compare:
        before = json.loads(read_text(Path(args.compare)))
        allowed: dict[str, Any] = {}
        if args.allow_removed:
            allowed = json.loads(read_text(Path(args.allow_removed)))
        rep = compare(before, cur, allowed)
        if args.report:
            with open(win_long_path(Path(args.report)), "w", encoding="utf-8", newline="\n") as fh:
                json.dump(rep, fh, ensure_ascii=False, indent=2)
                fh.write("\n")
        if rep["ok"]:
            print(f"[OK] surface equivalent (approved diffs only). before={rep['counts_before']} after={rep['counts_after']}")
            return 0
        print("[FAIL] surface drift detected:")
        for p in rep["problems"]:
            print("  - " + p)
        return 1

    if not args.out:
        print(json.dumps(cur["counts"], ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
