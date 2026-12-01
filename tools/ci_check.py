"""Standalone CI verification gate: AST undefined-symbol check, control chars & manifest check."""

from __future__ import annotations

import ast
import builtins
import json
import os
from pathlib import Path
import sys
from typing import Sequence

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from build_pack import build_pack  # noqa: E402
from economy_sim import run_economy_simulation  # noqa: E402
from utils import PACK_ROOT, configure_utf8_stdio, read_json_utf8, win_long_path  # noqa: E402


def _check_python_ast_file(py_path: Path) -> list[str]:
    src = py_path.read_text(encoding="utf-8")
    tree = ast.parse(src, filename=str(py_path))
    defined: set[str] = set(dir(builtins)) | {"__file__", "__name__", "__doc__", "__package__", "__spec__", "__annotations__"}
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            defined.add(node.name)
        elif isinstance(node, ast.Import):
            for alias in node.names:
                defined.add((alias.asname or alias.name.split(".")[0]))
        elif isinstance(node, ast.ImportFrom):
            for alias in node.names:
                if alias.name != "*":
                    defined.add(alias.asname or alias.name)
        elif isinstance(node, ast.Assign):
            for tgt in node.targets:
                if isinstance(tgt, ast.Name):
                    defined.add(tgt.id)
        elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
            defined.add(node.target.id)

    errors: list[str] = []
    # Check calls to bare top-level names inside module & functions where not shadowed by locals
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            local_names: set[str] = {a.arg for a in node.args.posonlyargs + node.args.args + node.args.kwonlyargs}
            if node.args.vararg:
                local_names.add(node.args.vararg.arg)
            if node.args.kwarg:
                local_names.add(node.args.kwarg.arg)
            for sub in ast.walk(node):
                if isinstance(sub, ast.Name) and isinstance(sub.ctx, ast.Store):
                    local_names.add(sub.id)
                elif isinstance(sub, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)) and sub is not node:
                    local_names.add(sub.name)
                elif isinstance(sub, ast.ExceptHandler) and sub.name:
                    local_names.add(sub.name)
                elif isinstance(sub, ast.comprehension) and isinstance(sub.target, ast.Name):
                    local_names.add(sub.target.id)
                elif isinstance(sub, ast.Import):
                    for a in sub.names:
                        local_names.add(a.asname or a.name.split(".")[0])
                elif isinstance(sub, ast.ImportFrom):
                    for a in sub.names:
                        local_names.add(a.asname or a.name)
            known = defined | local_names
            for sub in ast.walk(node):
                if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Name):
                    if sub.func.id not in known:
                        errors.append(f"{py_path.name}:{sub.lineno}: possibly undefined call '{sub.func.id}()'")
    return errors


def main(argv: Sequence[str] | None = None) -> int:
    configure_utf8_stdio()
    # 1. AST undefined-symbol scan on tools/*.py
    ast_errs: list[str] = []
    for py_file in sorted(TOOLS_DIR.glob("*.py")):
        ast_errs.extend(_check_python_ast_file(py_file))
    if ast_errs:
        raise RuntimeError(f"AST check errors: {ast_errs}")

    # 2. Control character scan on blueprint text files & tools scripts
    ctrl_errs: list[str] = []
    scan_roots = [PACK_ROOT / "01_blueprint", TOOLS_DIR]
    for root_dir in scan_roots:
        for fp in sorted(root_dir.rglob("*")):
            if not os.path.isfile(win_long_path(fp)):
                continue
            if fp.suffix.lower() not in {".js", ".json", ".snbt", ".py", ".ps1"}:
                continue
            raw = fp.read_text(encoding="utf-8")
            bad = [ord(c) for c in raw if ord(c) < 32 and c not in ("\n", "\r", "\t")]
            if bad:
                ctrl_errs.append(f"{fp}: control chars {bad[:5]}")
    if ctrl_errs:
        raise RuntimeError(f"Control character check failed: {ctrl_errs}")

    # 3. Validate mod_list.json & extras_list.json URLs + hashes
    mods = read_json_utf8(PACK_ROOT / "01_blueprint" / "mod_list.json").get("mods", [])
    assert mods, "Empty mod_list.json"
    for m in mods:
        assert m.get("filename"), f"Missing filename: {m}"
        assert m.get("sha1") or m.get("sha512"), f"Missing hash: {m}"
        if m.get("source") != "local":
            assert str(m.get("download_url", "")).startswith("https://"), f"Bad URL: {m}"

    extras_p = PACK_ROOT / "01_blueprint" / "extras_list.json"
    if os.path.isfile(win_long_path(extras_p)):
        for ex in read_json_utf8(extras_p).get("extras", []):
            assert ex.get("target") and str(ex.get("url", "")).startswith("https://"), f"Bad extra: {ex}"

    # 4. Run build_pack & economy_sim
    build_res = build_pack("2026_Starfall_Bastion")
    econ_res = run_economy_simulation("2026_Starfall_Bastion")
    if not econ_res.get("ok"):
        raise RuntimeError(f"Economy sim failed: {econ_res}")

    print(
        f"[OK] ci_check passed: ast_checked=all, mods={len(mods)}, "
        f"server_lint={build_res['server_lint']}, client_lint={build_res['client_lint']}, "
        f"soft_locks={len(econ_res.get('soft_locks', []))}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
