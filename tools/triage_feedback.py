"""Batch-freeze triage CLI for live player /bastion bug and /bastion idea JSONL inboxes."""

from __future__ import annotations

import argparse
from collections import OrderedDict
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import sys
from typing import Any

TOOLS_DIR = Path(__file__).resolve().parent
PACK_ROOT = TOOLS_DIR.parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from utils import configure_utf8_stdio, read_json_utf8, win_long_path, write_json_utf8, write_utf8  # noqa: E402

DEFAULT_INBOX_PATHS = [
    Path(r"D:\server\starfall_feedback_inbox.jsonl"),
]
STATE_PATH = PACK_ROOT / "FEEDBACK_TRIAGE_STATE.json"
LOG_MD_PATH = PACK_ROOT / "FEEDBACK_TRIAGE_LOG.md"

UNTRUSTED_PATTERNS = (
    re.compile(r"ignore\s+(all\s+)?previous", re.IGNORECASE),
    re.compile(r"<\||\|>|<SYSTEM|</?instructions", re.IGNORECASE),
    re.compile(r"\b(rm\s+-rf|powershell|cmd\.exe|del\s+/f|format\s+[a-z]:)\b", re.IGNORECASE),
    re.compile(r"system\s+prompt", re.IGNORECASE),
)
E2E_NOISE_PREFIXES = ("E2E_VERIFY_", "SMOKE_TEST_")


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _clean_text(raw: Any, limit: int = 280) -> str:
    txt = str(raw or "")
    txt = re.sub(r"[\x00-\x1f\x7f]+", " ", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    if len(txt) > limit:
        txt = txt[:limit]
    return txt


def _has_suspicious_pattern(msg: str) -> bool:
    return any(p.search(msg) for p in UNTRUSTED_PATTERNS)


def _norm_key(kind: str, msg: str) -> str:
    base = re.sub(r"[^0-9a-zA-Z\u4e00-\u9fff]+", "", msg.lower())
    return f"{kind}:{base[:120]}"


def load_state() -> dict[str, Any]:
    if os.path.isfile(win_long_path(STATE_PATH)):
        data = read_json_utf8(STATE_PATH)
        if isinstance(data, dict):
            data.setdefault("items", {})
            data.setdefault("batches", [])
            data.setdefault("active_batch", "")
            return data
    return {"schema_version": 1, "active_batch": "", "batches": [], "items": {}}


def save_state(state: dict[str, Any]) -> None:
    write_json_utf8(STATE_PATH, state)


def read_inboxes(inbox_paths: list[Path]) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for path in inbox_paths:
        if not os.path.isfile(win_long_path(path)):
            continue
        with open(win_long_path(path), "r", encoding="utf-8", errors="replace") as fh:
            for idx, line in enumerate(fh, start=1):
                s = line.strip()
                if not s:
                    continue
                try:
                    obj = json.loads(s)
                except json.JSONDecodeError:
                    continue
                if not isinstance(obj, dict):
                    continue
                fb_id = _clean_text(obj.get("id") or f"ROW-{idx}", 32)
                kind = "idea" if str(obj.get("kind", "")).lower() == "idea" else "bug"
                msg = _clean_text(obj.get("message", ""), 280)
                if not msg or msg.startswith(E2E_NOISE_PREFIXES):
                    continue
                player = _clean_text(obj.get("player", "Unknown"), 48)
                ver = _clean_text(obj.get("pack_version", "unknown"), 32)
                ts = _clean_text(obj.get("ts", ""), 40)
                day = int(obj.get("day", 0) or 0)
                pos = obj.get("pos", [0, 0, 0])
                records.append(
                    {
                        "id": fb_id,
                        "ts": ts,
                        "kind": kind,
                        "player": player,
                        "pack_version": ver,
                        "day": day,
                        "pos": pos if isinstance(pos, list) else [0, 0, 0],
                        "message": msg,
                        "flagged_untrusted": _has_suspicious_pattern(msg),
                        "source_file": str(path),
                    }
                )
    return records


def merge_with_state(records: list[dict[str, Any]], state: dict[str, Any]) -> list[dict[str, Any]]:
    items_state: dict[str, Any] = state.get("items", {})
    merged: list[dict[str, Any]] = []
    for rec in records:
        st = items_state.get(rec["id"], {})
        merged.append(
            {
                **rec,
                "status": str(st.get("status") or "new"),
                "batch": str(st.get("batch") or ""),
                "note": _clean_text(st.get("note") or "", 200),
                "updated_at": str(st.get("updated_at") or ""),
            }
        )
    return merged


def write_triage_log(merged: list[dict[str, Any]], state: dict[str, Any]) -> None:
    counts = {"new": 0, "frozen": 0, "fixed": 0, "deferred": 0, "ignored": 0}
    for it in merged:
        s = it["status"]
        counts[s] = counts.get(s, 0) + 1

    lines = [
        "# Starfall Bastion Live Feedback Triage Log",
        "",
        f"> Updated: `{_now_iso()}` | Active batch: `{state.get('active_batch') or 'none'}`",
        f"> Totals — new: `{counts.get('new', 0)}` | frozen: `{counts.get('frozen', 0)}` | fixed: `{counts.get('fixed', 0)}` | deferred: `{counts.get('deferred', 0)}` | ignored: `{counts.get('ignored', 0)}`",
        "",
        "## Items",
        "",
        "| ID | Kind | Status | Batch | Version / Day | Player | Message (Untrusted Data) | Note |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for it in merged:
        safe_msg = it["message"].replace("|", "/").replace("`", "'")
        if it["flagged_untrusted"]:
            safe_msg = "[FLAG:UNTRUSTED_PATTERN] " + safe_msg
        safe_note = it["note"].replace("|", "/")
        lines.append(
            f"| `{it['id']}` | `{it['kind']}` | `{it['status']}` | `{it['batch'] or '-'}` | `{it['pack_version']} / D{it['day']}` | `{it['player']}` | {safe_msg} | {safe_note} |"
        )
    lines.append("")
    write_utf8(LOG_MD_PATH, "\n".join(lines))


def cmd_status(merged: list[dict[str, Any]], state: dict[str, Any], inbox_paths: list[Path]) -> dict[str, Any]:
    new_bugs = [x for x in merged if x["status"] == "new" and x["kind"] == "bug"]
    new_ideas = [x for x in merged if x["status"] == "new" and x["kind"] == "idea"]
    frozen = [x for x in merged if x["status"] == "frozen"]
    fixed = [x for x in merged if x["status"] == "fixed"]
    deferred = [x for x in merged if x["status"] == "deferred"]
    return {
        "ok": True,
        "inboxes_checked": [str(p) for p in inbox_paths],
        "inboxes_present": [str(p) for p in inbox_paths if os.path.isfile(win_long_path(p))],
        "total_entries": len(merged),
        "new_bugs": len(new_bugs),
        "new_ideas": len(new_ideas),
        "frozen": len(frozen),
        "fixed": len(fixed),
        "deferred": len(deferred),
        "active_batch": state.get("active_batch", ""),
    }


def cmd_freeze(
    merged: list[dict[str, Any]],
    state: dict[str, Any],
    *,
    batch_id: str,
    max_bugs: int,
    max_ideas: int,
) -> dict[str, Any]:
    if not batch_id:
        batch_id = "batch_" + datetime.now(timezone.utc).strftime("%Y%m%d_%H%M")

    # Group deduplicated new items by normalized key, tracking duplicate IDs
    grouped: OrderedDict[str, list[dict[str, Any]]] = OrderedDict()
    for it in merged:
        if it["status"] != "new":
            continue
        k = _norm_key(it["kind"], it["message"])
        grouped.setdefault(k, []).append(it)

    bug_groups = [g for g in grouped.values() if g[0]["kind"] == "bug"]
    idea_groups = [g for g in grouped.values() if g[0]["kind"] == "idea"]
    # Higher duplicate vote count first, then earlier timestamp/ID
    bug_groups.sort(key=lambda g: (-len(g), g[0]["id"]))
    idea_groups.sort(key=lambda g: (-len(g), g[0]["id"]))

    picked_bugs = bug_groups[: max(0, max_bugs)]
    picked_ideas = idea_groups[: max(0, max_ideas)]

    now = _now_iso()
    items_state = state.setdefault("items", {})
    frozen_records: list[dict[str, Any]] = []

    for grp in picked_bugs + picked_ideas:
        votes = len(grp)
        for idx, item in enumerate(grp):
            items_state[item["id"]] = {
                "status": "frozen" if idx == 0 else "ignored",
                "batch": batch_id,
                "note": f"frozen ({votes} report(s))" if idx == 0 else f"duplicate of {grp[0]['id']}",
                "updated_at": now,
            }
        frozen_records.append(
            {
                "id": grp[0]["id"],
                "kind": grp[0]["kind"],
                "votes": votes,
                "player": grp[0]["player"],
                "pack_version": grp[0]["pack_version"],
                "day": grp[0]["day"],
                "pos": grp[0]["pos"],
                "message": grp[0]["message"],
                "flagged_untrusted": grp[0]["flagged_untrusted"],
            }
        )

    state["active_batch"] = batch_id
    state.setdefault("batches", []).append(
        {
            "batch_id": batch_id,
            "frozen_at": now,
            "bug_count": len(picked_bugs),
            "idea_count": len(picked_ideas),
            "ids": [r["id"] for r in frozen_records],
        }
    )
    save_state(state)
    updated_merged = merge_with_state([dict(x) for x in merged], state)
    write_triage_log(updated_merged, state)

    remaining_new = sum(1 for x in updated_merged if x["status"] == "new")
    return {
        "ok": True,
        "batch_id": batch_id,
        "frozen_count": len(frozen_records),
        "frozen_items": frozen_records,
        "remaining_new_deferred_to_next_batch": remaining_new,
    }


def cmd_mark(
    merged: list[dict[str, Any]],
    state: dict[str, Any],
    *,
    ids: list[str],
    set_status: str,
    note: str,
) -> dict[str, Any]:
    now = _now_iso()
    items_state = state.setdefault("items", {})
    updated_ids: list[str] = []
    for raw_id in ids:
        fb_id = raw_id.strip()
        if not fb_id:
            continue
        prev = items_state.get(fb_id, {})
        items_state[fb_id] = {
            "status": set_status,
            "batch": prev.get("batch") or state.get("active_batch", ""),
            "note": _clean_text(note, 200) or prev.get("note", ""),
            "updated_at": now,
        }
        updated_ids.append(fb_id)
    save_state(state)
    updated_merged = merge_with_state([dict(x) for x in merged], state)
    write_triage_log(updated_merged, state)
    return {"ok": True, "updated_ids": updated_ids, "status": set_status}


def main(argv: list[str] | None = None) -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Batch-freeze triage CLI for live /bastion bug and idea inbox.")
    parser.add_argument("--inbox", action="append", default=[], help="Additional inbox JSONL path(s) to scan.")
    parser.add_argument("--status", action="store_true", help="Print current inbox & triage summary (read-only).")
    parser.add_argument("--freeze", action="store_true", help="Freeze a capped batch of new reports for this cycle.")
    parser.add_argument("--batch", default="", help="Batch identifier when freezing (e.g. v0.71.1).")
    parser.add_argument("--max-bugs", type=int, default=5, help="Max deduplicated new bugs per batch (default 5).")
    parser.add_argument("--max-ideas", type=int, default=2, help="Max deduplicated new ideas per batch (default 2).")
    parser.add_argument("--mark", action="store_true", help="Update triage status for specified IDs.")
    parser.add_argument("--ids", default="", help="Comma-separated FB-xxxx IDs to mark.")
    parser.add_argument(
        "--set-status",
        choices=("new", "frozen", "fixed", "deferred", "ignored"),
        default="fixed",
        help="Target status for --mark.",
    )
    parser.add_argument("--note", default="", help="Short triage resolution note for --mark.")
    args = parser.parse_args(argv)

    inbox_paths = list(DEFAULT_INBOX_PATHS)
    for extra in args.inbox:
        p = Path(extra)
        if p not in inbox_paths:
            inbox_paths.append(p)

    state = load_state()
    records = read_inboxes(inbox_paths)
    merged = merge_with_state(records, state)

    if args.freeze:
        res = cmd_freeze(merged, state, batch_id=args.batch.strip(), max_bugs=args.max_bugs, max_ideas=args.max_ideas)
    elif args.mark:
        ids = [x for x in args.ids.split(",") if x.strip()]
        if not ids:
            print(json.dumps({"ok": False, "error": "No --ids specified for --mark"}, ensure_ascii=False))
            return 2
        res = cmd_mark(merged, state, ids=ids, set_status=args.set_status, note=args.note)
    else:
        res = cmd_status(merged, state, inbox_paths)

    print(f"[OK] triage_feedback: {json.dumps(res, ensure_ascii=False)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
