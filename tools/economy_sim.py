"""Stage 3: Economy loop detection, tech-tree reachability, grind & loot/spawn audit."""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import sys
from typing import Any, Sequence

ENGINE_DIR = Path(__file__).resolve().parent
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from utils import (
    resolve_pack_dir,  # noqa: E402
    PACKS_DIR,
    configure_utf8_stdio,
    load_charter_and_verify_lock,
    read_json_utf8,
    win_long_path,
    write_json_utf8,
)


def _normalize_item_counts(raw: Any) -> dict[str, int]:
    """Normalize dict/list/string recipe item specs into {item_id: count}."""
    counts: dict[str, int] = {}
    if isinstance(raw, dict):
        for k, v in raw.items():
            counts[str(k)] = counts.get(str(k), 0) + max(1, int(v))
    elif isinstance(raw, list):
        for elem in raw:
            if isinstance(elem, str):
                counts[elem] = counts.get(elem, 0) + 1
            elif isinstance(elem, dict) and elem.get("item"):
                item_id = str(elem["item"])
                counts[item_id] = counts.get(item_id, 0) + max(1, int(elem.get("count", 1)))
    elif isinstance(raw, str) and raw.strip():
        counts[raw.strip()] = 1
    return counts


def _detect_infinite_loops(recipes: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Detect positive-gain cycles or uncraft/crush dupe loops in recipes."""
    loops: list[dict[str, Any]] = []
    edges: dict[str, list[tuple[str, float, str]]] = {}

    for idx, rec in enumerate(recipes):
        rec_id = str(rec.get("id") or f"recipe_{idx}")
        inputs = _normalize_item_counts(rec.get("inputs"))
        outputs = _normalize_item_counts(rec.get("outputs"))
        if not inputs or not outputs:
            continue

        # Direct self-duplication check
        for item_id, out_qty in outputs.items():
            if item_id in inputs and out_qty > inputs[item_id] and len(inputs) == 1:
                loops.append(
                    {
                        "type": "direct_dupe",
                        "recipe_id": rec_id,
                        "item": item_id,
                        "in_qty": inputs[item_id],
                        "out_qty": out_qty,
                    }
                )

        # Build ratio edges for single-input recipes (captures craft <-> uncraft/crush cycles)
        if len(inputs) == 1:
            in_item, in_qty = next(iter(inputs.items()))
            for out_item, out_qty in outputs.items():
                ratio = float(out_qty) / float(in_qty)
                edges.setdefault(in_item, []).append((out_item, ratio, rec_id))

    # DFS cycle gain detection
    for start_node in sorted(edges):
        stack: list[tuple[str, float, list[str], set[str]]] = [(start_node, 1.0, [], {start_node})]
        while stack:
            cur, gain, path_recs, visited = stack.pop()
            for nxt, ratio, rec_id in edges.get(cur, []):
                new_gain = gain * ratio
                if nxt == start_node:
                    if new_gain > 1.0 + 1e-9:
                        loops.append(
                            {
                                "type": "cycle_dupe",
                                "start_item": start_node,
                                "net_multiplier": round(new_gain, 4),
                                "recipes": path_recs + [rec_id],
                            }
                        )
                elif nxt not in visited and len(path_recs) < 8:
                    stack.append((nxt, new_gain, path_recs + [rec_id], visited | {nxt}))
    return loops


def _collect_quest_targets(pack_dir: Path) -> list[dict[str, Any]]:
    """Collect required quest task items across 01_blueprint/chapters/*.json."""
    chapters_dir = pack_dir / "01_blueprint" / "chapters"
    targets: list[dict[str, Any]] = []
    if not os.path.isdir(win_long_path(chapters_dir)):
        return targets
    for ch_file in sorted(chapters_dir.glob("*.json")):
        ch_data = read_json_utf8(ch_file)
        for quest in ch_data.get("quests", []):
            qid = str(quest.get("id") or quest.get("title") or ch_file.stem)
            for task in quest.get("tasks", []):
                if isinstance(task, dict) and task.get("item"):
                    targets.append(
                        {
                            "chapter": ch_file.name,
                            "quest_id": qid,
                            "item": str(task["item"]),
                            "count": max(1, int(task.get("count", 1))),
                        }
                    )
    return targets


def _compute_base_material_cost(
    item_id: str,
    base_items: set[str],
    recipes_by_output: dict[str, list[dict[str, Any]]],
    visiting: set[str],
) -> float:
    """Recursively estimate minimum base raw-material units required for 1 unit of item_id."""
    if item_id in base_items:
        return 1.0
    if item_id in visiting:
        return float("inf")
    producers = recipes_by_output.get(item_id, [])
    if not producers:
        return float("inf")
    best = float("inf")
    next_visiting = visiting | {item_id}
    for rec in producers:
        inputs = _normalize_item_counts(rec.get("inputs"))
        outputs = _normalize_item_counts(rec.get("outputs"))
        out_qty = max(1, outputs.get(item_id, 1))
        total_in = 0.0
        for in_item, in_qty in inputs.items():
            sub_cost = _compute_base_material_cost(in_item, base_items, recipes_by_output, next_visiting)
            if sub_cost == float("inf"):
                total_in = float("inf")
                break
            total_in += sub_cost * in_qty
        if total_in != float("inf"):
            best = min(best, total_in / out_qty)
    return best


def run_economy_simulation(pack_name: str) -> dict[str, Any]:
    """Run all Stage 3 economy, reachability, byproduct, and loot/spawn audits."""
    pack_dir = resolve_pack_dir(pack_name)
    charter = load_charter_and_verify_lock(pack_dir)
    blueprint_dir = pack_dir / "01_blueprint"

    ores_path = blueprint_dir / "ores.json"
    recipes_path = blueprint_dir / "recipes_override.json"
    loot_path = blueprint_dir / "loot_and_mobs.json"

    ores_data = read_json_utf8(ores_path) if os.path.isfile(win_long_path(ores_path)) else {}
    recipes_data = read_json_utf8(recipes_path) if os.path.isfile(win_long_path(recipes_path)) else {}
    loot_data = read_json_utf8(loot_path) if os.path.isfile(win_long_path(loot_path)) else {}

    base_items: set[str] = {str(x) for x in recipes_data.get("base_materials", [])}
    for ore in ores_data.get("ores", []):
        if isinstance(ore, dict):
            for k in ("item", "drop", "id"):
                if ore.get(k):
                    base_items.add(str(ore[k]))

    recipes: list[dict[str, Any]] = [
        r for r in recipes_data.get("recipes", []) if isinstance(r, dict)
    ]

    # 1. Infinite loop detection
    infinite_loops = _detect_infinite_loops(recipes)

    # 2. Tech-tree reachability (soft-lock detection)
    reachable: set[str] = set(base_items)
    recipes_by_output: dict[str, list[dict[str, Any]]] = {}
    all_consumed: set[str] = set()
    all_byproducts: set[str] = set()

    for rec in recipes:
        inputs = _normalize_item_counts(rec.get("inputs"))
        outputs = _normalize_item_counts(rec.get("outputs"))
        byproducts = _normalize_item_counts(rec.get("byproducts"))
        all_consumed.update(inputs.keys())
        all_byproducts.update(byproducts.keys())
        for out_item in outputs:
            recipes_by_output.setdefault(out_item, []).append(rec)

    changed = True
    while changed:
        changed = False
        for rec in recipes:
            inputs = _normalize_item_counts(rec.get("inputs"))
            outputs = _normalize_item_counts(rec.get("outputs"))
            byproducts = _normalize_item_counts(rec.get("byproducts"))
            if all(req in reachable for req in inputs):
                for out_item in list(outputs.keys()) + list(byproducts.keys()):
                    if out_item not in reachable:
                        reachable.add(out_item)
                        changed = True

    quest_targets = _collect_quest_targets(pack_dir)
    soft_locks: list[dict[str, Any]] = []
    grind_estimates: list[dict[str, Any]] = []
    for target in quest_targets:
        item_id = target["item"]
        if item_id not in reachable:
            soft_locks.append(target)
        else:
            unit_cost = _compute_base_material_cost(item_id, base_items, recipes_by_output, set())
            grind_estimates.append(
                {
                    "quest_id": target["quest_id"],
                    "item": item_id,
                    "count": target["count"],
                    "total_base_units": round(unit_cost * target["count"], 2)
                    if unit_cost != float("inf")
                    else None,
                }
            )

    # 3. Unused byproduct sinks
    quest_items = {t["item"] for t in quest_targets}
    unused_byproducts = sorted(all_byproducts - all_consumed - quest_items)

    # 4. Loot & spawn balance checks
    redlines = {str(x).lower() for x in charter.get("design_redlines", [])}
    loot_violations: list[dict[str, Any]] = []
    for table in loot_data.get("loot_tables", []):
        if not isinstance(table, dict):
            continue
        tier = str(table.get("tier", "")).lower()
        table_name = str(table.get("table", "unknown"))
        if tier in {"early", "starter", "village"}:
            for item in table.get("items", []):
                if not isinstance(item, dict):
                    continue
                item_tier = str(item.get("tier", "")).lower()
                item_id = str(item.get("id", ""))
                if item_tier in {"high", "endgame", "legendary"} or item_id.lower() in redlines:
                    loot_violations.append(
                        {"type": "overpowered_early_loot", "table": table_name, "item": item_id}
                    )

    for mob in loot_data.get("mobs", []):
        if not isinstance(mob, dict):
            continue
        if str(mob.get("zone", "")).lower() == "spawn":
            hp = float(mob.get("hp", 20))
            dmg = float(mob.get("damage", 4))
            weight = float(mob.get("weight", 10))
            if hp > 40 or dmg > 8 or weight > 100:
                loot_violations.append(
                    {
                        "type": "spawn_mob_overtuned",
                        "mob": str(mob.get("id", "unknown")),
                        "hp": hp,
                        "damage": dmg,
                        "weight": weight,
                    }
                )

    ok = (len(infinite_loops) == 0) and (len(soft_locks) == 0) and (len(loot_violations) == 0)
    report = {
        "ok": ok,
        "pack_name": pack_name,
        "base_material_count": len(base_items),
        "recipe_count": len(recipes),
        "quest_target_count": len(quest_targets),
        "infinite_loops": infinite_loops,
        "soft_locks": soft_locks,
        "unused_byproducts": unused_byproducts,
        "grind_estimates": grind_estimates,
        "loot_violations": loot_violations,
    }
    write_json_utf8(pack_dir / "02_truth_dump" / "economy_sim_report.json", report)
    return report


def main(argv: Sequence[str] | None = None) -> int:
    """CLI entry point for Stage 3 economy simulation."""
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Stage 3: Run economy, soft-lock & loot audits.")
    parser.add_argument("pack_name", nargs="?", default="2026_Starfall_Bastion", help="Target modpack name under packs/.")
    args = parser.parse_args(argv)

    try:
        report = run_economy_simulation(args.pack_name)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    status = "PASS" if report["ok"] else "FAIL"
    print(
        f"[{status}] economy_sim '{args.pack_name}': loops={len(report['infinite_loops'])}, "
        f"soft_locks={len(report['soft_locks'])}, loot_violations={len(report['loot_violations'])}, "
        f"unused_byproducts={len(report['unused_byproducts'])}"
    )
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
