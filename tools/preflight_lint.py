"""Guardrail #6: 1-second static pre-flight syntax lint for JS, JSON, and SNBT."""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
from typing import Any, Sequence

ENGINE_DIR = Path(__file__).resolve().parent
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from utils import (  # noqa: E402
    PACKS_DIR,
    configure_utf8_stdio,
    find_node_exe,
    read_utf8,
    win_long_path,
)

_CREATE_NO_WINDOW: int = getattr(subprocess, "CREATE_NO_WINDOW", 0)


def check_snbt_syntax(text: str) -> list[str]:
    """Validate balanced {}, [], and quotes in SNBT while ignoring escaped chars/comments."""
    errors: list[str] = []
    stack: list[tuple[str, int]] = []
    in_quote: str | None = None
    escaped = False
    line_num = 1
    i = 0
    n = len(text)
    pairs = {"{": "}", "[": "]"}
    closing = {"}": "{", "]": "["}

    while i < n:
        ch = text[i]
        if ch == "\n":
            if in_quote is not None:
                errors.append(f"Line {line_num}: unterminated string literal {in_quote}")
                in_quote = None
            escaped = False
            line_num += 1
            i += 1
            continue

        if in_quote is not None:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            i += 1
            continue

        # Skip line comments outside quotes
        if ch == "#" or (ch == "/" and i + 1 < n and text[i + 1] == "/"):
            while i < n and text[i] != "\n":
                i += 1
            continue

        if ch in ('"', "'"):
            in_quote = ch
        elif ch in pairs:
            stack.append((ch, line_num))
        elif ch in closing:
            if not stack or stack[-1][0] != closing[ch]:
                errors.append(f"Line {line_num}: unexpected closing '{ch}'")
            else:
                stack.pop()
        i += 1

    if in_quote is not None:
        errors.append(f"Line {line_num}: unterminated string literal {in_quote}")
    for opener, open_line in stack:
        errors.append(f"Line {open_line}: unclosed '{opener}'")
    return errors


def lint_single_file(file_path: Path, base_dir: Path | None = None) -> tuple[str | None, str | None]:
    """Lint a single .js, .json, or .snbt file, returning (kind, error_or_none)."""
    suffix = file_path.suffix.lower()
    rel = str(file_path.relative_to(base_dir)) if base_dir else str(file_path)

    if suffix == ".js":
        node_exe = find_node_exe()
        if not node_exe:
            return "js", f"{rel}: node.exe not found for JS syntax check"
        proc = subprocess.run(
            [node_exe, "--check", str(file_path)],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
            creationflags=_CREATE_NO_WINDOW,
        )
        if proc.returncode != 0:
            detail = (proc.stderr or proc.stdout).strip()
            return "js", f"{rel}: {detail}"
        return "js", None

    if suffix == ".json":
        try:
            json.loads(read_utf8(file_path))
        except Exception as exc:
            return "json", f"{rel}: invalid JSON ({exc})"
        return "json", None

    if suffix == ".snbt":
        snbt_errs = check_snbt_syntax(read_utf8(file_path))
        if snbt_errs:
            return "snbt", f"{rel}: {'; '.join(snbt_errs)}"
        return "snbt", None

    return None, None


def lint_directory(target_dir: Path) -> dict[str, Any]:
    """Lint all .js, .json, and .snbt files under target_dir."""
    abs_dir = Path(os.path.abspath(os.fspath(target_dir)))
    if not os.path.isdir(win_long_path(abs_dir)):
        raise FileNotFoundError(f"Lint target directory does not exist: {abs_dir}")

    errors: list[str] = []
    checked = {"js": 0, "json": 0, "snbt": 0}

    for file_path in sorted(abs_dir.rglob("*")):
        if not os.path.isfile(win_long_path(file_path)):
            continue
        kind, err = lint_single_file(file_path, base_dir=abs_dir)
        if kind is not None:
            checked[kind] += 1
        if err is not None:
            errors.append(err)

    return {
        "ok": len(errors) == 0,
        "target": str(abs_dir),
        "checked": checked,
        "errors": errors,
    }


def main(argv: Sequence[str] | None = None) -> int:
    """CLI entry point for static pre-flight linting."""
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Pre-flight lint for JS, JSON, and SNBT.")
    parser.add_argument("target", help="Pack name under packs/ or explicit directory path.")
    args = parser.parse_args(argv)

    candidate = Path(args.target)
    if os.path.isdir(win_long_path(candidate)):
        target_dir = candidate
    else:
        target_dir = PACKS_DIR / args.target / "03_instance"

    try:
        res = lint_directory(target_dir)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    status = "PASS" if res["ok"] else "FAIL"
    print(f"[{status}] preflight_lint checked={res['checked']} errors={len(res['errors'])}")
    for err in res["errors"]:
        print(f"  - {err}", file=sys.stderr)
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
