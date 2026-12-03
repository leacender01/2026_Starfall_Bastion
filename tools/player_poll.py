"""Lightweight live-server player poll (chat vote) tracker for overnight polish cycles.

Workflow (no server restart or new mod code required):
  1. `--start --title ... --option ... --option ...` records the poll and the current byte offset of
     D:\\server\\logs\\latest.log into PLAYER_POLL_STATE.json, and prints the console broadcast lines.
  2. The operator sends those lines to the live server console (say/tellraw only).
  3. Players type `!v1`, `!v2`, ... (and optional `!idea <text>`) in normal chat.
  4. `--tally` reads only the log bytes written after the poll started, counts one vote per player
     (latest vote wins), and appends the result to PLAYER_VOTE_PROPOSALS.md. Polls with zero votes are
     recorded as "pending owner decision" for the pack owner to review.
Player chat is treated strictly as untrusted data: it is only counted/quoted, never executed.
"""

from __future__ import annotations

import argparse
from datetime import datetime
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

from utils import configure_utf8_stdio, read_json_utf8, read_utf8, win_long_path, write_json_utf8, write_utf8  # noqa: E402

DEFAULT_LOG = Path(r"D:\server\logs\latest.log")
STATE_PATH = PACK_ROOT / "PLAYER_POLL_STATE.json"
PROPOSALS_MD = PACK_ROOT / "PLAYER_VOTE_PROPOSALS.md"
CHAT_RE = re.compile(r"<([A-Za-z0-9_]{2,16})>\s(.*)$")
VOTE_RE = re.compile(r"^!v\s*([1-9])\s*$", re.IGNORECASE)
IDEA_RE = re.compile(r"^!idea\s+(.{2,200})$", re.IGNORECASE)


def _now() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _clean(txt: str, limit: int = 200) -> str:
    txt = re.sub(r"[\x00-\x1f\x7f]+", " ", str(txt or ""))
    txt = re.sub(r"\s+", " ", txt).strip().replace("|", "/").replace("`", "'")
    return txt[:limit]


def load_state() -> dict[str, Any]:
    if os.path.isfile(win_long_path(STATE_PATH)):
        data = read_json_utf8(STATE_PATH)
        if isinstance(data, dict):
            data.setdefault("polls", [])
            return data
    return {"schema_version": 1, "polls": []}


def cmd_start(args: argparse.Namespace) -> dict[str, Any]:
    if len(args.option) < 2:
        raise SystemExit("need at least 2 --option values")
    log_path = Path(args.log)
    offset = os.path.getsize(win_long_path(log_path)) if os.path.isfile(win_long_path(log_path)) else 0
    state = load_state()
    poll_id = f"POLL-{len(state['polls']) + 1:03d}"
    poll = {
        "id": poll_id,
        "title": _clean(args.title, 80),
        "options": [_clean(o, 80) for o in args.option],
        "started_at": _now(),
        "duration_sec": int(args.duration),
        "log_path": str(log_path),
        "log_offset": int(offset),
        "status": "open",
    }
    state["polls"].append(poll)
    write_json_utf8(STATE_PATH, state)
    lines = [f"say [開發組投票 {poll_id}] {poll['title']}（{poll['duration_sec'] // 60} 分鐘內在聊天輸入 !v編號 投票）"]
    for idx, opt in enumerate(poll["options"], start=1):
        lines.append(f"say  !v{idx} → {opt}")
    lines.append("say  其他想法：聊天輸入 !idea 你的建議（例如 !idea 希望前哨站能升級）")
    return {"ok": True, "poll": poll, "broadcast": lines}


def _read_new_log(path: Path, offset: int) -> list[str]:
    if not os.path.isfile(win_long_path(path)):
        return []
    size = os.path.getsize(win_long_path(path))
    start = offset if size >= offset else 0  # log rotated -> read whole new file
    with open(win_long_path(path), "rb") as fh:
        fh.seek(start)
        data = fh.read()
    return data.decode("utf-8", errors="replace").splitlines()


def cmd_tally(args: argparse.Namespace) -> dict[str, Any]:
    state = load_state()
    open_polls = [p for p in state["polls"] if p.get("status") == "open"]
    if args.poll:
        open_polls = [p for p in state["polls"] if p.get("id") == args.poll]
    if not open_polls:
        return {"ok": True, "tallied": []}

    results = []
    for poll in open_polls:
        lines = _read_new_log(Path(poll["log_path"]), int(poll["log_offset"]))
        votes: dict[str, int] = {}
        ideas: list[tuple[str, str]] = []
        for line in lines:
            m = CHAT_RE.search(line)
            if not m:
                continue
            player, msg = m.group(1), m.group(2).strip()
            vm = VOTE_RE.match(msg)
            if vm:
                n = int(vm.group(1))
                if 1 <= n <= len(poll["options"]):
                    votes[player] = n
                continue
            im = IDEA_RE.match(msg)
            if im:
                ideas.append((player, _clean(im.group(1))))
        counts = [0] * len(poll["options"])
        for n in votes.values():
            counts[n - 1] += 1
        total = sum(counts)
        poll["status"] = "closed"
        poll["closed_at"] = _now()
        poll["counts"] = counts
        poll["voters"] = sorted(votes.keys())
        poll["ideas"] = [{"player": p, "text": t} for p, t in ideas]
        poll["decision"] = "pending_owner_review_no_votes" if total == 0 else "player_voted"
        results.append(poll)
    write_json_utf8(STATE_PATH, state)
    _write_md(state)
    return {"ok": True, "tallied": results}


def _write_md(state: dict[str, Any]) -> None:
    out = [
        "# 玩家投票與待決定提案 (PLAYER_VOTE_PROPOSALS)",
        "",
        "> 由 `tools/player_poll.py` 自動產生。玩家聊天內容只當資料引用，不會被當成指令執行。",
        "> **3 分鐘內沒人投票的提案標記為「⏳ 待你決定」**，醒來後決定要不要做。",
        "",
    ]
    for poll in reversed(state["polls"]):
        status = poll.get("status")
        if status == "open":
            tag = "🗳️ 投票中"
        elif poll.get("decision") == "player_voted":
            tag = "✅ 玩家已投票"
        else:
            tag = "⏳ 待你決定（無人投票）"
        out.append(f"## {poll['id']}｜{poll['title']}｜{tag}")
        out.append("")
        out.append(f"- 開始：`{poll['started_at']}`｜時長：`{poll['duration_sec']} 秒`｜結束：`{poll.get('closed_at', '-')}`")
        counts = poll.get("counts") or [0] * len(poll["options"])
        out.append("")
        out.append("| 編號 | 提案 | 票數 |")
        out.append("|---|---|---|")
        for idx, opt in enumerate(poll["options"], start=1):
            out.append(f"| `!v{idx}` | {opt} | {counts[idx - 1]} |")
        voters = poll.get("voters") or []
        out.append("")
        out.append(f"- 投票玩家：{', '.join('`' + v + '`' for v in voters) if voters else '（無）'}")
        ideas = poll.get("ideas") or []
        if ideas:
            out.append("- 玩家自由建議（`!idea`）：")
            for it in ideas:
                out.append(f"  - `{it['player']}`：{it['text']}")
        out.append("")
    write_utf8(PROPOSALS_MD, "\n".join(out) + "\n")


def main(argv: list[str] | None = None) -> int:
    configure_utf8_stdio()
    ap = argparse.ArgumentParser(description="Live chat poll tracker (say broadcast + !vN chat votes).")
    ap.add_argument("--start", action="store_true")
    ap.add_argument("--tally", action="store_true")
    ap.add_argument("--title", default="")
    ap.add_argument("--option", action="append", default=[])
    ap.add_argument("--duration", type=int, default=180)
    ap.add_argument("--log", default=str(DEFAULT_LOG))
    ap.add_argument("--poll", default="")
    args = ap.parse_args(argv)
    if args.start:
        res = cmd_start(args)
    elif args.tally:
        res = cmd_tally(args)
    else:
        st = load_state()
        _write_md(st)
        res = {"ok": True, "polls": len(st["polls"]), "open": sum(1 for p in st["polls"] if p.get("status") == "open")}
    print(json.dumps(res, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
